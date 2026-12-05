import * as THREE from 'three';
import { CONST } from './constants.js';
import { EVOLUTIONS, ELEMENTS, UPGRADES, xpForLevel } from './evolutions.js';
import { hintText } from './hints.js';
import { FxLayer, buildElementShot, particleMotion, particleColors, fxPalette } from './pixel/fx.js';
import { LEVELS } from './levels3d.js';
import { getBasicMat, disposeGroup } from './gpuPool.js';
import { Boss3D } from './boss3d.js';
import { getStageIntroDialogue, getBossDialogue, getFinalPhaseDialogue } from './story.js';
import { PPU, KY, computeInternalSize, applyOblique, aimCamera, snapTarget, screenY } from './pixel/view.js';
import { artKeyFor, ART_BIOMES, BG_HEIGHT } from './pixel/palette.js';
import { drawBackground } from './pixel/pixelArt.js';
import {
  buildBlobSprite, buildEnemySprite, buildPropSprite, createPixelShadow, buildProjectileSprite,
  createLandingMarker, createPlumbDot, createArcDot, createLockCorner, LOCK_INSET, createDeckShadow, buildBridgeGhost,
  particleGeometry, applySnap, tickSharedSprites, releaseSharedSprites,
} from './pixel/sprites.js';
import { buildPixelBlock, buildPixelCrate, buildWater } from './pixel/blocks.js';
import { scatterIslandDecor, buildLandmark } from './pixel/decor.js';
import { drawHorizonBackdrop, drawOpenBackdrop } from './pixel/backdrop.js';

const PARTICLE_GEO = particleGeometry();

// Plank decks, lifts and crumbling logs are thin: Pipo lands on them but passes through from
// below and from the side, so a deck overhead never blocks a jump.
const isDeck = (b) => b.kind === 'platform' || b.kind === 'moving' || b.kind === 'crumble';

// Realms whose islands stand in water. The others float over open sky.
const WATER_REALMS = new Set(['sunpetal', 'sunken', 'glacier', 'moonbloom']);
const SEA_Y = -1.5;
// Rows of game pixels to aim for at each "Pixels" setting
const TARGET_ROWS = { auto: 270, high: 340, eco: 216 };

export class Game3D {
  constructor(mountEl, input, audio, ui) {
    this.mountEl = mountEl;
    this.input = input;
    this.audio = audio;
    this.ui = ui;

    this.mode = 'title'; // title | playing | dialogue | modal | paused | victory
    this.time = 0;
    this.stageIndex = 0;
    this.quality = 'auto'; // auto | high | eco
    this.progress = this._loadSave() || this._createFreshProgress();

    // Three.js Renderer
    // Pixel pipeline: the scene renders at roughly 270 rows and is scaled up by a whole number
    // of device pixels. Nothing is lit or anti-aliased; all shading is painted into the art.
    this.bgCanvas = document.createElement('canvas');
    this.bgCtx = this.bgCanvas.getContext('2d');
    mountEl.appendChild(this.bgCanvas);

    this.renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x000000, 0);
    mountEl.appendChild(this.renderer.domElement);
    this.internalW = 480;
    this.internalH = 270;

    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-15, 15, 8.4, -8.4, 1, 120);
    this.artKey = 'meadow';
    this.seaY = null;

    // Floating 3D-projected popup layer (+Dew, +Shard, DMG, CRIT!, LEVEL UP!)
    this.popupLayer = document.getElementById('popup-layer');
    this.popups = [];
    this._projVec = new THREE.Vector3();
    this.footstepCd = 0;

    // World Containers
    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);
    this.vfxGroup = new THREE.Group();
    this.scene.add(this.vfxGroup);
    this.fx = new FxLayer(this.vfxGroup);
    this.hitStop = 0;
    this.flashAmt = 0;
    this.flashEl = null;

    // Runtime stage entities
    this.blocks = [];
    this.props = [];
    this.crates = [];
    this.enemies = [];
    this.projectiles = [];
    this.enemyProjectiles = [];
    this.strikes = [];
    this.particles = [];
    this.shockwaves = [];
    this.animatedScenery = [];
    this.water = null;
    this.currentBiomeKey = 'sunpetal';
    this.boss = null;
    this.channels = { a: false, b: false };
    this.latchedChannels = { a: false, b: false };
    this.relicsTotal = 0;
    this.relicsGot = 0;
    this.checkpointPos = null;
    this.reviveUsed = false;
    this.dewStreak = 0;
    this.portalLockedByBoss = false;
    this.voidY = -10;
    this.killY = -10;
    this.horizonZ = -14;

    // Camera state: the point the view is centred on, eased toward the player
    this.camLook = new THREE.Vector3(0, 1, 0);
    this.camFloorY = 0;
    this._camSnap = { x: 0, y: 0, z: 0 };
    this.screenShake = 0;

    // Player runtime state & sprite
    this.player = this._createPlayerState(0, 1, 0);
    this.playerRig = null;
    this.playerShadow = createPixelShadow(CONST.PLAYER_RADIUS);
    this.scene.add(this.playerShadow);
    // Depth aids: a ring where an airborne Pipo will land, tied to him by a dotted line
    this.landMarker = createLandingMarker();
    this.missMarker = createLandingMarker(true);
    this.plumbDots = Array.from({ length: 10 }, () => createPlumbDot());
    this.arcDots = Array.from({ length: 12 }, () => createArcDot());
    this.lockCorners = [0, 1, 2, 3].map((i) => createLockCorner(i));
    this._lockBlock = null;
    this._lockT = 0;
    this._arc = new Float32Array(40 * 3);
    this.deckShadows = [];
    this._nearBlocks = [];
    this._nearLifts = [];
    this._land = { x: 0, y: 0, z: 0, t: 0, n: 0, danger: false, block: null };
    for (const aid of [this.landMarker, this.missMarker, ...this.plumbDots, ...this.arcDots, ...this.lockCorners]) {
      aid.visible = false;
      this.scene.add(aid);
    }
    this._rebuildPlayerRig();

    // Global keyboard shortcuts
    this.input.onGlobalKey = (code) => this._onGlobalKey(code);

    this.resize();
    window.addEventListener('resize', () => this.resize());
    this._buildTitleDiorama();
  }

  _createFreshProgress() {
    return {
      evoId: 'droplet',
      level: 1,
      xp: 0,
      dewdrops: 0,
      shards: 0,
      totalShards: 0,
      skillPoints: 0,
      upgrades: { vitality: 0, aether: 0, spring: 0, power: 0, fortune: 0, ward: 0 },
      tierPerks: { 1: null, 2: null, 3: null, 4: null, 5: null },
      maxUnlockedStage: 0,
      currentStage: 0,
      // Aether Shards are one-time finds: which stage shards and guardian rewards are banked
      foundShards: {},
      bossShards: {},
      // Prism Caches opened, by stage: each pays its skill point once
      caches: {},
      crowns: {},
      playSeconds: 0,
      difficulty: 'standard',
      seenStageIntros: {},
    };
  }

  _loadSave() {
    try {
      const raw = localStorage.getItem(CONST.SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.level !== 'number') return null;
      return Object.assign(this._createFreshProgress(), parsed);
    } catch {
      return null;
    }
  }

  hasSave() {
    return !!this._loadSave();
  }

  saveGame() {
    try {
      this.progress.currentStage = this.stageIndex;
      localStorage.setItem(CONST.SAVE_KEY, JSON.stringify(this.progress));
    } catch {}
  }

  isHeroic() {
    return this.progress.difficulty === 'heroic';
  }

  toggleDifficulty() {
    this.progress.difficulty = this.isHeroic() ? 'standard' : 'heroic';
    this.saveGame();
  }

  cycleQuality() {
    this.quality = this.quality === 'auto' ? 'high' : this.quality === 'high' ? 'eco' : 'auto';
    this.resize();
    return this.quality;
  }

  resize() {
    const w = this.mountEl.clientWidth || window.innerWidth;
    const h = this.mountEl.clientHeight || window.innerHeight;
    const rows = TARGET_ROWS[this.quality] || 270;
    const dpr = window.devicePixelRatio || 1;
    // Phones: the same art has to be read on a screen a fraction of the size, so show a little
    // less of the world and draw it larger. Held upright, the width decides instead of the height.
    const compact = Math.min(w, h) < 540;
    const size = compact
      ? computeInternalSize(w, h, dpr, rows * 0.8, w < h ? rows * 1.2 : undefined)
      : computeInternalSize(w, h, dpr, rows);
    this._bgKey = null;
    this.internalW = size.w;
    this.internalH = size.h;

    this.renderer.setPixelRatio(1);
    this.renderer.setSize(size.w, size.h, false);
    this.bgCanvas.width = size.w;
    this.bgCanvas.height = size.h;
    this.bgCtx.imageSmoothingEnabled = false;
    for (const el of [this.bgCanvas, this.renderer.domElement]) {
      el.style.width = `${size.cssW}px`;
      el.style.height = `${size.cssH}px`;
    }
    applyOblique(this.camera, size.w, size.h);
  }

  getEvo() {
    return EVOLUTIONS[this.progress.evoId] || EVOLUTIONS.droplet;
  }

  hasPerk(perkId) {
    return Object.values(this.progress.tierPerks || {}).includes(perkId);
  }

  getMaxHp() {
    const evo = this.getEvo();
    return 5 + (evo.bonuses.hp || 0) + (this.progress.upgrades.vitality || 0);
  }

  getMaxEnergy() {
    return 100 + (this.progress.upgrades.aether || 0) * 15;
  }

  getBaseDamage() {
    const evo = this.getEvo();
    return 3 + (evo.bonuses.dmg || 0) + Math.ceil((this.progress.upgrades.power || 0) * 0.75);
  }

  getMoveSpeed() {
    const evo = this.getEvo();
    const spr = 1 + (this.progress.upgrades.spring || 0) * 0.03;
    const perk = this.hasPerk('swift_dew') ? 1.12 : 1;
    return (CONST.MOVE_SPEED + (evo.bonuses.speed || 0) * 0.14) * spr * perk;
  }

  getJumpVel() {
    const evo = this.getEvo();
    const spr = 1 + (this.progress.upgrades.spring || 0) * 0.025;
    const perk = this.hasPerk('sticky_grip') ? 1.1 : 1;
    return (CONST.JUMP_VEL + (evo.bonuses.jump || 0) * 0.14) * spr * perk;
  }

  hasEvoPower() {
    const a = this.getEvo().abilities;
    return !!(a.voltDash || a.crystalSlam || a.phaseBlink || a.cryoLance || a.nectarPop || a.aquaWave || a.galeGust || a.cometDash || a.holySmite || a.shadowRend);
  }

  hasApexSkill() {
    const a = this.getEvo().abilities;
    return !!(a.arcBolt || a.aegisShell || a.starNova || a.blizzardRing || a.sunburstBloom || a.maelstrom || a.tempestBlades || a.solarFlare || a.sanctuaryWave || a.abyssalRift);
  }

  getPowerLabel() {
    const a = this.getEvo().abilities;
    if (a.shadowRend) return 'Shadow Rend';
    if (a.holySmite) return 'Radiant Smite';
    if (a.cometDash) return 'Comet Dash';
    if (a.voltDash) return 'Volt Dash';
    if (a.crystalSlam) return a.quakeSlam ? 'Quake Slam' : 'Crystal Slam';
    if (a.phaseBlink) return 'Phase Blink';
    if (a.cryoLance) return 'Cryo Lance';
    if (a.nectarPop) return 'Nectar Pop';
    if (a.aquaWave) return 'Aqua Wave';
    if (a.galeGust) return 'Updraft Gust';
    return 'Power';
  }

  getApexLabel() {
    const a = this.getEvo().abilities;
    if (a.abyssalRift) return 'Abyssal Rift';
    if (a.sanctuaryWave) return 'Sanctuary';
    if (a.solarFlare) return 'Solar Flare';
    if (a.tripleBolt) return 'Triple Arc';
    if (a.arcBolt) return 'Arc Bolt';
    if (a.aegisShell) return 'Aegis Shell';
    if (a.starNova) return 'Star Nova';
    if (a.blizzardRing) return 'Blizzard';
    if (a.sunburstBloom) return 'Sunburst';
    if (a.maelstrom) return 'Maelstrom';
    if (a.tempestBlades) return 'Tempest';
    return 'Apex';
  }

  getPowerShortLabel() {
    const a = this.getEvo().abilities;
    if (a.shadowRend) return 'REND';
    if (a.holySmite) return 'SMITE';
    if (a.cometDash) return 'COMET';
    if (a.voltDash) return 'DASH';
    if (a.crystalSlam) return 'SLAM';
    if (a.phaseBlink) return 'BLINK';
    if (a.cryoLance) return 'LANCE';
    if (a.nectarPop) return 'POP';
    if (a.aquaWave) return 'WAVE';
    if (a.galeGust) return 'GUST';
    return 'POWER';
  }

  getApexShortLabel() {
    const a = this.getEvo().abilities;
    if (a.abyssalRift) return 'RIFT';
    if (a.sanctuaryWave) return 'SANCT';
    if (a.solarFlare) return 'FLARE';
    if (a.tripleBolt) return '3xBOLT';
    if (a.arcBolt) return 'BOLT';
    if (a.aegisShell) return 'AEGIS';
    if (a.starNova) return 'NOVA';
    if (a.blizzardRing) return 'FROST';
    if (a.sunburstBloom) return 'BLOOM';
    if (a.maelstrom) return 'VORTEX';
    if (a.tempestBlades) return 'STORM';
    return 'APEX';
  }

  resetCrates() {
    for (const c of this.crates) {
      if (c.locked) continue;
      c.x = c.homeX;
      c.y = c.homeY + 0.2;
      c.z = c.homeZ;
      c.vx = 0;
      c.vy = 0;
      c.vz = 0;
      c.mesh.position.set(c.x, c.y, c.z);
      this.spawnBurst(c.x, c.y + 0.6, c.z, '#ffd452', 8);
    }
    this.audio.play('switch');
  }

  canEvolveTo(targetId) {
    const cur = this.getEvo();
    const target = EVOLUTIONS[targetId];
    if (!target || target.id === cur.id) return false;
    if (!target.parents.includes(cur.id)) return false;
    if (this.progress.maxUnlockedStage < (target.unlockStage || 0)) return false;
    return this.progress.level >= target.reqLevel && this.progress.shards >= target.costShards;
  }

  hasAvailableEvolution() {
    return Object.keys(EVOLUTIONS).some((id) => this.canEvolveTo(id));
  }

  hasAvailablePerk() {
    const tier = this.getEvo().tier;
    for (let t = 1; t <= tier; t++) {
      if (!this.progress.tierPerks[t]) return true;
    }
    return false;
  }

  evolveTo(targetId) {
    if (!this.canEvolveTo(targetId)) return false;
    const target = EVOLUTIONS[targetId];
    this.progress.shards -= target.costShards;
    this.progress.evoId = target.id;
    this.player.hp = this.getMaxHp();
    this.player.energy = this.getMaxEnergy();
    this._rebuildPlayerRig();
    this.audio.play('evolve');
    // The new element announces itself
    const el = this.getElement();
    const pl = this.player;
    this.fx.pillar(el, pl.x, pl.y, pl.z - 0.05, { life: 0.9 });
    this.fx.burst(el, pl.x, pl.y + 0.8, pl.z, { size: 96, life: 0.55 });
    this.spawnShockwave(pl.x, pl.y + 0.05, pl.z, target.body, 4.5, false, el);
    this.spawnBurst(pl.x, pl.y + 0.8, pl.z, target.accent, 30, el);
    this.flashScreen(fxPalette(el).hi, 0.4);
    this.screenShake = Math.max(this.screenShake, 0.3);
    this.showToast(`Evolved into ${target.name}! Check Tier Perks & Rival Vex!`);
    this.saveGame();
    return true;
  }

  /** Skill Points the next rank of a skill costs: 1, 2, 3, then 4, so a skill takes ten to max. */
  getUpgradeCost(upgId) {
    return (this.progress.upgrades[upgId] || 0) + 1;
  }

  hasAffordableUpgrade() {
    return UPGRADES.some((u) => (this.progress.upgrades[u.id] || 0) < u.maxRank && this.getUpgradeCost(u.id) <= this.progress.skillPoints);
  }

  buyUpgrade(upgId) {
    const u = UPGRADES.find((x) => x.id === upgId);
    if (!u) return false;
    const rank = this.progress.upgrades[upgId] || 0;
    const cost = this.getUpgradeCost(upgId);
    if (rank >= u.maxRank || this.progress.skillPoints < cost) return false;
    this.progress.skillPoints -= cost;
    this.progress.upgrades[upgId] = rank + 1;
    if (upgId === 'vitality') this.player.hp = Math.min(this.getMaxHp(), this.player.hp + 1);
    this.audio.play('levelUp');
    this.saveGame();
    return true;
  }

  _createPlayerState(x, y, z) {
    return {
      x, y, z,
      vx: 0, vy: 0, vz: 0,
      yaw: Math.PI / 2,
      onGround: false,
      onIce: false,
      coyote: 0,
      jumpBuf: 0,
      jumpsLeft: 1,
      hp: this.getMaxHp(),
      energy: this.getMaxEnergy(),
      invuln: 0,
      flash: 0,
      squashX: 1,
      squashY: 1,
      pulseCd: 0,
      powerCd: 0,
      apexCd: 0,
      dashTimer: 0,
      dashDx: 1,
      dashDz: 0,
      phaseTimer: 0,
      slamActive: false,
      aegisTimer: 0,
      poiseCd: 0,
      regenTimer: 0,
      castCount: 0,
    };
  }

  _rebuildPlayerRig() {
    if (this.playerRig) {
      this.scene.remove(this.playerRig.root);
      this.playerRig.dispose();
    }
    this.playerRig = buildBlobSprite(this.getEvo(), false, 1.0);
    this.playerRig.root.position.set(this.player.x, this.player.y, this.player.z);
    this.playerRig.update(this.time, { facing: 1 });
    this.scene.add(this.playerRig.root);
  }

  _clearWorld() {
    disposeGroup(this.worldGroup);
    this.fx.clear();
    disposeGroup(this.vfxGroup);
    releaseSharedSprites();
    this.water = null;
    for (const pop of this.popups) pop.el.remove();
    this.popups = [];
    if (this.boss) {
      this.boss.removeFromScene(this.scene);
      this.boss = null;
    }
    this.blocks = [];
    this.props = [];
    this.crates = [];
    this.enemies = [];
    this.projectiles = [];
    this.enemyProjectiles = [];
    this.strikes = [];
    this.particles = [];
    this.shockwaves = [];
    this.animatedScenery = [];
  }

  /** Picks the realm's art set and, in water realms, floods the space between the islands. */
  _applyBiomeAtmosphere(biomeKey, stageBlocks = []) {
    this.currentBiomeKey = biomeKey;
    this.artKey = artKeyFor(biomeKey);
    this._bgKey = null;
    this.seaY = WATER_REALMS.has(biomeKey) ? SEA_Y : null;

    let minX = -8;
    let maxX = 8;
    let minZ = -6;
    for (const b of stageBlocks) {
      minX = Math.min(minX, b.x - b.w / 2);
      maxX = Math.max(maxX, b.x + b.w / 2);
      minZ = Math.min(minZ, b.z - b.d / 2);
    }
    // World depth at which the painted background's horizon sits
    this.horizonZ = Math.min(-12, minZ - 4);

    if (this.seaY != null) {
      this.water = buildWater(this.artKey, minX - 44, maxX + 44, this.seaY, this.horizonZ, 30);
      if (this.water) {
        this.worldGroup.add(this.water.mesh);
        this.horizonZ = this.water.farZ;
      }
    }
  }

  _addLandmark(cfg) {
    if (cfg.kind === 'arch') {
      this._addArch(cfg);
      return;
    }
    const lm = buildLandmark(cfg, this.artKey, this.seaY);
    if (!lm) return;
    this.worldGroup.add(lm.object);
    if (lm.update) this.animatedScenery.push(lm);
  }

  /** A stone arch across the path: two solid pillars and a lintel. Gates already have walls. */
  _addArch(cfg) {
    if (this.blocks.some((b) => b.kind.startsWith('gate_') && Math.abs(b.baseX - cfg.x) < 1.5)) return;
    const half = (cfg.span || 4) / 2 + 0.375;
    const h = cfg.height || 3.2;
    // Only build it where both feet land on solid ground
    const grounded = (z) => this.blocks.some((b) =>
      !b.decor && Math.abs(b.baseY + b.h / 2 - cfg.y) < 0.3 &&
      Math.abs(cfg.x - b.baseX) < b.w / 2 - 0.3 && Math.abs(z - b.baseZ) < b.d / 2 - 0.3);
    if (!grounded(cfg.z - half) || !grounded(cfg.z + half)) return;
    const pillar = { x: cfg.x, y: cfg.y + h / 2, w: 0.75, h, d: 0.75, kind: 'solid_wall', decor: true };
    this._addBlock({ ...pillar, z: cfg.z - half });
    this._addBlock({ ...pillar, z: cfg.z + half });
    // The lintel is scenery: Pipo can jump through the archway without bumping their head
    this._addBlock({
      x: cfg.x, y: cfg.y + h + 0.25, z: cfg.z, w: 1.0, h: 0.5, d: half * 2 + 1.0,
      kind: 'solid_wall', decor: true, passable: true,
    });
  }

  _buildTitleDiorama() {
    this._clearWorld();
    const island = { x: 0, y: -1.3, z: 0, w: 12, h: 2.6, d: 8, kind: 'island' };
    this._applyBiomeAtmosphere('sunpetal', [island]);
    this._addBlock(island);

    const marks = [
      { kind: 'windmill', x: -3.6, y: 0, z: -2.4 },
      { kind: 'signpost', x: 4.0, y: 0, z: 2.2 },
      { kind: 'butterfly', x: -1.2, y: 1.6, z: 1.0, color: '#ff9ce6' },
      { kind: 'butterfly', x: 2.4, y: 1.9, z: -0.8, color: '#ffe55c' },
    ];
    for (const lm of marks) this._addLandmark(lm);

    const props = [
      ['altar', 3.4, 0, -1.4],
      ['shard', -0.8, 1.7, -2.2],
      ['bounce', 1.8, 0, 2.0],
    ];
    for (const [type, x, y, z] of props) {
      const m = buildPropSprite(type);
      m.position.set(x, y, z);
      this.worldGroup.add(m);
    }
    scatterIslandDecor(this.worldGroup, island, this.artKey, [
      ...marks,
      ...props.map(([, x, , z]) => ({ x, z })),
      { x: 0.4, z: -1.4 },
    ]);

    this.player.x = 0.4;
    this.player.y = 0;
    this.player.z = -1.4;
    this.playerRig.root.position.set(0.4, 0, -1.4);
    this.playerShadow.visible = true;
    this.playerShadow.scale.setScalar(1);
    this.playerShadow.position.set(0.4, 0.03, -1.4);
    this._frameTitle();
    this.audio.playMusic('title');
  }

  /** Centres the title island in the space above the title card, whatever the window shape. */
  _frameTitle() {
    const card = document.querySelector('#title-screen .title-card');
    const cardCss = (card && card.offsetHeight) || 330;
    const cssPerPx = (parseFloat(this.renderer.domElement.style.height) || this.internalH) / this.internalH;
    const freeRows = Math.max(40, this.internalH - (cardCss + 30) / cssPerPx);
    // The island and its windmill are centred a little above y = 0. In a short window the card
    // overlaps the island's front edge instead of pushing the windmill off the top.
    const centred = 0.4 - (this.internalH - freeRows) / (2 * PPU);
    const keepTopVisible = (84 - this.internalH / 2) / PPU;
    this.camLook.set(0, Math.max(centred, keepTopVisible), 0);
  }

  startNewGame() {
    this.progress = this._createFreshProgress();
    this.saveGame();
    this._rebuildPlayerRig();
    this.loadStage(0, true);
  }

  continueGame() {
    const saved = this._loadSave();
    if (saved) this.progress = saved;
    this._rebuildPlayerRig();
    this.loadStage(this.progress.currentStage || 0, false);
  }

  returnToTitle() {
    this.saveGame();
    this.mode = 'title';
    this.input.clearAll();
    this._buildTitleDiorama();
    this.ui.showTitle(this.hasSave());
  }

  loadStage(index, showIntro = true) {
    // The new stage is built under a curtain that lifts at once, so the swap is never seen
    const wipe = this.ui && this.ui.el && this.ui.el.stageWipe;
    if (wipe) {
      wipe.classList.remove('run');
      void wipe.offsetWidth;
      wipe.classList.add('run');
    }
    const lvl = LEVELS[index] || LEVELS[0];
    this.stageIndex = lvl.id;
    this.progress.maxUnlockedStage = Math.max(this.progress.maxUnlockedStage, this.stageIndex);
    this.voidY = lvl.voidY ?? -10;

    this._clearWorld();
    const biome = CONST.BIOMES[lvl.biome] || CONST.BIOMES.sunpetal;
    this._applyBiomeAtmosphere(lvl.biome, lvl.blocks);

    // Falling into the water (or off a sky island) costs a heart and puts Pipo back on the ledge
    this.killY = this.seaY != null ? this.seaY - 0.45 : this.voidY;

    // Build all blocks: islands, platforms, walls, gates
    for (const bCfg of lvl.blocks) this._addBlock(bCfg);
    this._buildDeckShadows();

    // Hand-placed landmarks, plus a few butterflies in the gentler realms
    const landmarks = (lvl.landmarks || []).slice();
    if (lvl.biome === 'sunpetal' || lvl.biome === 'moonbloom' || lvl.biome === 'nimbus') {
      const cols = lvl.biome === 'moonbloom' ? ['#5effc8', '#ff8cd9'] : ['#ffe55c', '#ff9ce6', '#78f5ff'];
      for (let i = 0; i < 4; i++) {
        landmarks.push({
          kind: 'butterfly',
          x: 4 + i * 12,
          y: 2.6 + (i % 2) * 1.1,
          z: i % 2 === 0 ? -2.2 : 2.2,
          color: cols[i % cols.length],
        });
      }
    }
    for (const lm of landmarks) this._addLandmark(lm);

    // Dress the island tops, keeping clear of anything the player interacts with
    const avoid = [...lvl.entities, ...landmarks, { x: lvl.spawn[0], z: lvl.spawn[2] }];
    for (const bCfg of lvl.blocks) if (!bCfg.route) scatterIslandDecor(this.worldGroup, bCfg, this.artKey, avoid);

    // Build entities
    this.channels = { a: false, b: false };
    this.latchedChannels = { a: false, b: false };
    this.relicsTotal = 0;
    this.relicsGot = 0;
    this.portalLockedByBoss = false;
    this.reviveUsed = false;
    this.dewStreak = 0;

    let propIndex = 0;
    for (let ei = 0; ei < lvl.entities.length; ei++) {
      let eCfg = lvl.entities[ei];
      // A shard already banked leaves a dewdrop in its place, so replaying a stage cannot farm them
      const shardKey = eCfg.type === 'shard' ? `${this.stageIndex}:${ei}` : null;
      if (shardKey && this.progress.foundShards[shardKey]) eCfg = { ...eCfg, type: 'dew' };
      if (eCfg.type === 'cache' && this.progress.caches[this.stageIndex]) continue;
      if (eCfg.type === 'crown' && this.progress.crowns[this.stageIndex]) continue;
      if (eCfg.type === 'enemy') {
        const mesh = buildEnemySprite(eCfg.kind);
        const shadow = createPixelShadow(0.5);
        mesh.position.set(eCfg.x, eCfg.y, eCfg.z);
        shadow.position.set(eCfg.x, eCfg.y + 0.03, eCfg.z);
        this.worldGroup.add(mesh);
        this.worldGroup.add(shadow);
        const hpBase = { beetle: 10, popper: 6, golem_mini: 12, crystal_crab: 7, wisp_foe: 3 }[eCfg.kind] || 5;
        const hp = Math.round((hpBase + Math.floor(this.stageIndex * 0.45)) * (this.isHeroic() ? 1.3 : 1));
        this.enemies.push({
          kind: eCfg.kind,
          mesh, shadow,
          homeX: eCfg.x, homeY: eCfg.y, homeZ: eCfg.z,
          x: eCfg.x, y: eCfg.y, z: eCfg.z,
          vx: 0, vy: 0, vz: 0,
          range: eCfg.range || 2.4,
          phase: Math.random() * Math.PI * 2,
          hp, maxHp: hp,
          flash: 0, chill: 0, shootCd: 1.5 + Math.random(),
          // Used by the enemies that do more than patrol
          state: 'idle', timer: 0, walk: Math.random() * 6, ox: 0, oz: 0, sx: 0, sz: 0, tx: 0, tz: 0,
          faceX: -1,
          dead: false,
        });
      } else if (eCfg.type === 'crate') {
        const mesh = buildPixelCrate();
        mesh.position.set(eCfg.x, eCfg.y, eCfg.z);
        this.worldGroup.add(mesh);
        this.crates.push({
          mesh,
          homeX: eCfg.x, homeY: eCfg.y, homeZ: eCfg.z,
          x: eCfg.x, y: eCfg.y, z: eCfg.z,
          vx: 0, vy: 0, vz: 0,
          half: 0.625,
          size: 1.25,
        });
      } else {
        const mesh = buildPropSprite(eCfg.type, eCfg, propIndex++);
        if (!mesh) continue;
        mesh.position.set(eCfg.x, eCfg.y, eCfg.z);
        this.worldGroup.add(mesh);
        if (eCfg.type === 'relic') this.relicsTotal++;
        if (eCfg.type === 'portal' && eCfg.lockedByBoss) {
          this.portalLockedByBoss = true;
          mesh.userData.setState('locked');
        }
        // Floating pickups cast a small shadow, so it is clear which depth lane they hang over
        let shadow = null;
        if (eCfg.type === 'dew' || eCfg.type === 'shard' || eCfg.type === 'relic' || eCfg.type === 'berry' || eCfg.type === 'bubble' || eCfg.type === 'crown') {
          const ground = this._groundBelow(eCfg.x, eCfg.y, eCfg.z, true) ?? this.seaY;
          if (ground != null && eCfg.y - ground > 0.3) {
            shadow = createPixelShadow(0.25);
            shadow.position.set(eCfg.x, ground + 0.03, eCfg.z);
            this.worldGroup.add(shadow);
          }
        }
        this.props.push({
          ...eCfg,
          shardKey: eCfg.type === 'shard' ? shardKey : null,
          mesh,
          shadow,
          baseY: eCfg.y,
          collected: false,
          active: false,
          cooldown: 0,
          squish: 0,
        });
      }
    }

    // Build Boss if present
    if (lvl.boss) {
      this.boss = new Boss3D(lvl.boss, this.progress.evoId, this.stageIndex, this.isHeroic());
      this.boss.addToScene(this.scene);
    }

    // Spawn Pipo
    const [sx, sy, sz] = lvl.spawn;
    this.checkpointPos = { x: sx, y: sy, z: sz };
    this.player = this._createPlayerState(sx, sy, sz);
    this.camFloorY = sy;
    this.camLook.set(sx + 2, sy * 0.85 + 2.8, sz * 0.6);
    this.playerRig.root.position.set(sx, sy, sz);

    this.mode = 'playing';
    this.ui.showPlaying();
    this.ui.updateHud();
    this.audio.playMusic(biome.music);
    this.saveGame();

    // Trigger Story Intro if first time in this Area/Boss stage!
    const intro = showIntro && !this.progress.seenStageIntros[this.stageIndex]
      ? getStageIntroDialogue(this.stageIndex, this.progress.evoId)
      : null;

    if (intro) {
      this.progress.seenStageIntros[this.stageIndex] = true;
      this.saveGame();
      this.ui.startDialogue(intro, () => {
        this._showStageHint(lvl.hint);
        if (this.stageIndex === 17 && this.boss) {
          this.boss.active = true;
          this.audio.playMusic('boss');
        }
      });
    } else {
      this._showStageHint(lvl.hint);
      if (this.stageIndex === 17 && this.boss) {
        this.boss.active = true;
        this.audio.playMusic('boss');
      }
    }
  }

  _addBlock(cfg) {
    const { x, y, z } = cfg;
    const group = buildPixelBlock(cfg, this.artKey, this.seaY);
    group.position.set(x, y, z);
    this.worldGroup.add(group);

    // An Element Bridge and its islet start as shimmering outlines that cannot be stood on
    let ghost = null;
    if (cfg.route || cfg.blink) {
      // (a blinking petal shows the same outline while it is away)
      group.visible = !cfg.route;
      ghost = buildBridgeGhost(cfg.w, cfg.d);
      ghost.visible = !!cfg.route;
      ghost.position.set(x, y + cfg.h / 2, z);
      this.worldGroup.add(ghost);
    }

    this.blocks.push({
      ...cfg,
      ghost,
      mesh: group,
      baseX: x, baseY: y, baseZ: z,
      curX: x, curY: y, curZ: z,
      prevX: x, prevY: y, prevZ: z,
      moveT: cfg.phase || 0,
      broken: false,
      open: false,
      crumbleState: 'solid', // solid | shaking | gone
      crumbleTimer: 0,
    });
  }

  // ===== MODALS & SHORTCUTS =====
  _onGlobalKey(code) {
    if (this.mode === 'dialogue') {
      if (code === 'Space' || code === 'Enter' || code === 'KeyJ') this.ui.advanceDialogue();
      return;
    }
    if (code === 'KeyM') {
      const m = this.audio.toggleMute();
      this.ui.el.btnMute.textContent = m ? 'SFX: OFF' : 'SFX: ON';
      this.ui.el.btnToggleMutePause.textContent = hintText(m ? 'Audio: OFF [M]' : 'Audio: ON [M]');
      return;
    }
    if (this.mode === 'title' || this.mode === 'victory') return;

    if (code === 'KeyE') {
      this.toggleEvoModal();
    } else if (code === 'Escape') {
      if (this.mode === 'modal' || this.mode === 'paused') this.closeModals();
      else this.togglePauseModal();
    } else if (code === 'KeyR' && this.mode === 'playing') {
      this.loadStage(this.stageIndex, false);
    }
  }

  openEvoModal() {
    this.mode = 'modal';
    this.input.clearAll();
    this.ui.el.evoModal.classList.remove('hidden');
    this.ui.prepareEvoModalOpen();
    this.ui.updateTouchVisibility();
  }

  toggleEvoModal() {
    if (this.mode === 'modal') this.closeModals();
    else if (this.mode === 'playing' || this.mode === 'paused') {
      this.ui.el.pauseModal.classList.add('hidden');
      this.openEvoModal();
    }
  }

  togglePauseModal() {
    if (this.mode === 'paused') {
      this.closeModals();
    } else if (this.mode === 'playing') {
      this.mode = 'paused';
      this.input.clearAll();
      this.ui.el.pauseModal.classList.remove('hidden');
      this.ui.renderStageSelect();
      this.ui.updateTouchVisibility();
    }
  }

  closeModals() {
    this.ui.el.evoModal.classList.add('hidden');
    this.ui.el.pauseModal.classList.add('hidden');
    this.mode = 'playing';
    this.ui.updateTouchVisibility();
    this.ui.updateHud();
  }

  /** The stage's opening hint: brief, and gone as soon as Pipo is on his way. */
  _showStageHint(text) {
    if (!text) return;
    this.ui.showToast(text, 2800);
    this._hint = { text, x: this.player.x, z: this.player.z, t: 0 };
  }

  showToast(text, ms = 3200) {
    this.ui.showToast(text, ms);
  }

  // ===== VFX & PROJECTILES =====
  spawnPopup(x, y, z, text, color = '#ffe875') {
    if (!this.popupLayer) return;
    const el = document.createElement('div');
    el.className = 'world-popup';
    el.textContent = hintText(text);
    el.style.color = color;
    this.popupLayer.appendChild(el);
    this.popups.push({ el, x, y, z, vy: 2.0, life: 0.85, maxLife: 0.85 });
  }

  /** The element Pipo's powers are drawn in: the current form's path, or plain dew before evolving. */
  getElement() {
    const b = this.getEvo().branch;
    return ELEMENTS[b] ? b : 'base';
  }

  /**
   * Loose particles. Give an element and they take its colours and move the way it does
   * (embers rise, snow drifts, rock drops); without one they are plain sparks of `color`.
   */
  spawnBurst(x, y, z, color = '#4de8ff', count = 12, el = null) {
    const cols = el ? particleColors(el, color) : null;
    const mo = el ? particleMotion(el) : null;
    const plain = el ? null : getBasicMat(color);
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(PARTICLE_GEO, plain || getBasicMat(cols[i % cols.length]));
      mesh.position.set(x, y, z);
      const a = Math.random() * Math.PI * 2;
      this.vfxGroup.add(mesh);
      if (mo) {
        const spd = mo[2] * (0.35 + Math.random());
        const life = mo[3] * (0.6 + Math.random() * 0.6);
        this.particles.push({
          mesh, g: mo[0], life, maxLife: life,
          vx: Math.cos(a) * spd,
          vy: mo[1] * (0.4 + Math.random() * 1.4),
          vz: Math.sin(a) * spd,
        });
      } else {
        const spd = 2.2 + Math.random() * 5.2;
        this.particles.push({
          mesh, g: 14,
          vx: Math.cos(a) * spd,
          vy: 2.5 + Math.random() * 5.5,
          vz: Math.sin(a) * spd,
          life: 0.35 + Math.random() * 0.3,
          maxLife: 0.65,
        });
      }
    }
  }

  /** A ring racing out across the ground. One that hurts the player travels at a steady, readable speed. */
  spawnShockwave(x, y, z, color, maxRadius, hurtsPlayer = false, el = null) {
    const life = hurtsPlayer ? 0.62 : 0.48;
    this.fx.ring(el, x, y, z, maxRadius, { color, life, linear: hurtsPlayer });
    this.shockwaves.push({ x, y, z, r: 0, maxR: maxRadius, hurtsPlayer, hitPlayer: false, life, maxLife: life });
  }

  /** Brief tint over the whole screen for the biggest moments. */
  flashScreen(color, amount = 0.3) {
    if (!this.flashEl) {
      this.flashEl = document.createElement('div');
      this.flashEl.style.cssText = 'position:absolute;inset:0;pointer-events:none;opacity:0;z-index:2;';
      this.mountEl.appendChild(this.flashEl);
    }
    this.flashEl.style.background = color;
    this.flashAmt = Math.max(this.flashAmt, amount);
  }

  spawnPlayerProjectile(x, y, z, vx, vy, vz, color, dmg, opts = {}) {
    const el = opts.el || this.getElement();
    const mesh = buildElementShot(el, color, false);
    mesh.position.set(x, y, z);
    this.vfxGroup.add(mesh);
    this.projectiles.push({
      mesh, x, y, z, vx, vy, vz, color, dmg, el, trail: 0,
      radius: opts.radius || 0.35,
      life: opts.life || 1.6,
      homing: !!opts.homing,
      gravity: opts.gravity || 0,
      chill: !!opts.chill || this.hasPerk('frostbite_chill'),
      chargesConduit: !!opts.chargesConduit,
      splits: !!opts.splits,
      // Wind cuts through: a piercing shot carries on after a hit. With a `hitSet` (shared by
      // every shot of one cast) each enemy is struck once; without one, as often as STORM_TICK
      pierce: !!opts.pierce,
      hitSet: opts.hitSet || null,
      slow: opts.slow || 0,
      // A storm cyclone circles Pipo instead of flying off: { a, spin, t }
      orbit: opts.orbit || null,
    });
  }

  spawnEnemyProjectile(x, y, z, vx, vy, vz, color, radius = 0.34, el = null) {
    const mesh = el ? buildElementShot(el, color, true) : buildProjectileSprite(color, true);
    mesh.position.set(x, y, z);
    this.vfxGroup.add(mesh);
    // A shot's shadow shows which depth lane it is flying down
    const shadow = createPixelShadow(0.25);
    shadow.visible = false;
    this.vfxGroup.add(shadow);
    this.enemyProjectiles.push({ mesh, shadow, x, y, z, vx, vy, vz, color, radius, el, trail: 0, life: 2.8 });
  }

  /**
   * A telegraphed ground strike: a warning ring closes over `delay` seconds, then the element
   * erupts there and hurts Pipo if he is still standing in it.
   */
  spawnStrike(x, y, z, radius, delay, el, color) {
    this.fx.warn(el, x, y + 0.06, z, radius, { color, life: delay });
    this.strikes.push({ x, y, z, radius, t: delay, el, color });
  }

  _updateStrikes(dt) {
    const p = this.player;
    for (let i = this.strikes.length - 1; i >= 0; i--) {
      const s = this.strikes[i];
      s.t -= dt;
      if (s.t > 0) continue;
      this.strikes.splice(i, 1);
      this.fx.pillar(s.el || 'holy', s.x, s.y, s.z, { life: 0.5 });
      this.spawnBurst(s.x, s.y + 0.4, s.z, s.color, 6, s.el);
      if (Math.hypot(p.x - s.x, p.z - s.z) < s.radius + 0.2 && Math.abs(p.y - s.y) < 1.5) {
        this.damagePlayer(1, (p.x - s.x) * 2.5, (p.z - s.z) * 2.5);
      }
    }
  }

  // ===== GAIN XP / RESOURCES / DAMAGE =====
  gainXp(amount) {
    const hadEvo = this.hasAvailableEvolution();
    const mult = 1 + (this.progress.upgrades.fortune || 0) * 0.12;
    this.progress.xp += Math.round(amount * mult);
    let leveled = false;
    while (this.progress.xp >= xpForLevel(this.progress.level)) {
      this.progress.xp -= xpForLevel(this.progress.level);
      this.progress.level++;
      this.progress.skillPoints++;
      this.player.hp = this.getMaxHp();
      this.player.energy = this.getMaxEnergy();
      leveled = true;
    }
    if (leveled) {
      this.audio.play('levelUp');
      this.spawnBurst(this.player.x, this.player.y + 1, this.player.z, '#ffd452', 22);
      this.spawnPopup(this.player.x, this.player.y + 1.8, this.player.z, `★ LEVEL ${this.progress.level}!`, '#ffe875');
      this.showToast(`LEVEL UP! Lv ${this.progress.level} (+1 Skill Point) — Press [E] to Upgrade!`);
      this.saveGame();
    }
    if (!hadEvo && this.hasAvailableEvolution()) {
      this.spawnPopup(this.player.x, this.player.y + 2.3, this.player.z, '★ NEW FORM READY! [E]', '#ffe866');
      this.showToast('★ NEW EVOLUTION UNLOCKED! Tap ★ EVOLVE READY! (or press [E])!', 4800);
    }
  }

  gainEnergy(amount) {
    const aethMult = 1 + (this.progress.upgrades.aether || 0) * 0.15 + (this.hasPerk('harmonic_flow') ? 0.35 : 0);
    this.player.energy = Math.min(this.getMaxEnergy(), this.player.energy + amount * aethMult);
  }

  spendEnergy(baseCost) {
    this.player.castCount++;
    if (this.hasPerk('starlight_surge') && this.player.castCount % 3 === 0) return true;
    const cost = Math.max(4, Math.round(baseCost * (1 - (this.progress.upgrades.ward || 0) * 0.1)));
    if (this.player.energy < cost) return false;
    this.player.energy -= cost;
    return true;
  }

  rollDamage(mult = 1, isBoss = false) {
    let d = Math.round(this.getBaseDamage() * mult);
    if (isBoss && this.hasPerk('crown_radiance')) d = Math.round(d * 1.3);
    if ((this.progress.upgrades.power || 0) >= 4 && Math.random() < 0.2) d *= 2;
    return Math.max(1, d);
  }

  damagePlayer(amount = 1, knockX = 0, knockZ = 0) {
    const p = this.player;
    if (p.invuln > 0 || p.aegisTimer > 0 || p.phaseTimer > 0) return;

    // Titan Poise auto-barrier!
    if (this.hasPerk('titan_poise') && p.poiseCd <= 0) {
      p.poiseCd = 14;
      p.invuln = 0.8;
      this.spawnShockwave(p.x, p.y + 0.5, p.z, '#78f5ff', 3.2, false);
      this.audio.play('switch');
      this.showToast('Titan Poise absorbed the hit!');
      return;
    }

    p.hp = Math.max(0, p.hp - amount);
    const invBonus = (this.progress.upgrades.ward || 0) * 0.15
      + ((this.progress.upgrades.vitality || 0) >= 2 ? 0.35 : 0)
      + (this.hasPerk('phase_step') ? 0.6 : 0);
    p.invuln = 1.05 + invBonus;
    p.flash = 0.28;
    p.vy = 7.5;
    p.vx = knockX;
    p.vz = knockZ;
    this.screenShake = Math.max(this.screenShake, 0.28);
    this.audio.play('hurt');
    this.spawnBurst(p.x, p.y + 0.6, p.z, '#ff5285', 14);

    if ((this.progress.upgrades.ward || 0) >= 4) {
      this._doPulse(true);
    }

    if (p.hp <= 0) {
      if ((this.progress.upgrades.vitality || 0) >= 4 && !this.reviveUsed) {
        this.reviveUsed = true;
        p.hp = Math.max(2, Math.ceil(this.getMaxHp() * 0.5));
        p.invuln = 2.0;
        this.spawnBurst(p.x, p.y + 0.8, p.z, '#5effc8', 24);
        this.showToast('★ Dew Revival saved Pipo!');
      } else {
        this._respawnAtCheckpoint(true);
      }
    }
  }

  /**
   * A wall kick or bubble bounce without touching the ground in between is a link in an air
   * chain. Every link after the first pays energy, and a dewdrop the first time this wall or
   * bubble is part of a chain on this visit (so a line cannot be farmed).
   */
  _payAirChain(piece, x, y, z, color) {
    const p = this.player;
    p.airChain = (p.airChain || 0) + 1;
    if (p.airChain < 2) return;
    this.gainEnergy(5);
    let bonus = '';
    if (piece && !piece.chainPaid) {
      piece.chainPaid = true;
      this.progress.dewdrops++;
      this.gainXp(10);
      bonus = ' +1';
    }
    this.spawnPopup(x, y, z, `AIR x${p.airChain}!${bonus}`, color);
  }

  /** After a fall that did not knock Pipo out: back onto the last firm ground he stood on. */
  _returnToSafeSpot() {
    const p = this.player;
    const s = p.safe;
    if (!s || !this._isBlockSolid(s.block, false)) {
      this._respawnAtCheckpoint(false);
      return;
    }
    this._respawned = true;
    // The step in from the edge must not put him inside something that stands there
    const blocked = this.blocks.some((b) => b !== s.block && !isDeck(b) && this._isBlockSolid(b, false)
      && this._overlapsBlock(s.x, s.y + 0.3, s.z, CONST.PLAYER_RADIUS, b));
    p.x = blocked ? s.rawX : s.x;
    p.y = s.y + 0.6;
    p.z = blocked ? s.rawZ : s.z;
    p.vx = 0;
    p.vy = 0;
    p.vz = 0;
    p.dashTimer = 0;
    p.slamActive = false;
    p.invuln = 1.6;
    this.spawnBurst(p.x, p.y + 0.4, p.z, '#d8fcff', 12);
  }

  /** `revive` refills HP and energy (used after a knockout); a plain fall keeps what Pipo had. */
  _respawnAtCheckpoint(revive = false) {
    const cp = this.checkpointPos || { x: 0, y: 1, z: 0 };
    const p = this.player;
    this._respawned = true;
    p.x = cp.x;
    p.y = cp.y + 0.8;
    p.z = cp.z;
    p.vx = 0;
    p.vy = 0;
    p.vz = 0;
    p.dashTimer = 0;
    p.slamActive = false;
    if (revive) {
      p.hp = this.getMaxHp();
      p.energy = this.getMaxEnergy();
    }
    p.invuln = 1.5;
    this.showToast(revive ? 'Respawned at Checkpoint!' : 'Back to the Checkpoint!');
  }

  // ===== MAIN UPDATE LOOP =====
  update(dt) {
    const clampedDt = Math.min(dt, 0.05);
    this.time += clampedDt;

    for (const anim of this.animatedScenery) anim.update(this.time);
    if (this.water) this.water.update(this.time);

    if (this.mode === 'title') {
      this.playerRig.update(this.time, {
        facing: 1, squashX: 1, squashY: 1, onGround: true,
        invuln: 0, flash: 0, dashTimer: 0, phaseTimer: 0, shieldTimer: 0,
      });
      this._frameTitle();
      this._renderFrame();
      return;
    }

    if (this.mode === 'playing' && this.hitStop > 0) {
      // A few frozen frames on a heavy hit; input is kept for the frame play resumes
      this.hitStop -= dt;
      this._renderFrame();
      return;
    }

    if (this.mode === 'playing') {
      this.progress.playSeconds += clampedDt;
      this._updateBlocks(clampedDt);
      this._updatePlayer(clampedDt);
      this._updateCrates(clampedDt);
      this._updateProps(clampedDt);
      this._updateEnemies(clampedDt);
      this._updateBoss(clampedDt);
      this._updateStrikes(clampedDt);
      this._updateProjectiles(clampedDt);
      this._updateVfx(clampedDt);
      this._updateCamera(clampedDt);
      this.ui.updateHud();
    } else {
      // Keep sprites breathing during dialogue and menus
      this._drawPlayerSprite();
      for (const e of this.enemies) if (!e.dead) e.mesh.userData.update(this.time, e, 0);
      if (this.boss) this.boss.idle(this.time);
      this._updateVfx(clampedDt);
    }

    this.input.endFrame();
    this._renderFrame();
  }

  _drawPlayerSprite() {
    const p = this.player;
    this.playerRig.update(this.time, {
      facing: p.facing || 1,
      squashX: p.squashX,
      squashY: p.squashY,
      onGround: p.onGround,
      invuln: p.invuln,
      flash: p.flash,
      dashTimer: Math.max(0, p.dashTimer),
      phaseTimer: p.phaseTimer,
      shieldTimer: p.aegisTimer,
    });
  }

  /** Snaps the view and everything in it to whole pixels, paints the backdrop, then renders. */
  _renderFrame() {
    tickSharedSprites(this.time);

    let lx = this.camLook.x;
    let ly = this.camLook.y;
    if (this.screenShake > 0.01) {
      const amp = Math.min(4, Math.round(this.screenShake * 6)) / PPU;
      lx += Math.round(Math.random() * 2 - 1) * amp;
      ly += Math.round(Math.random() * 2 - 1) * amp;
    }
    const t = snapTarget(lx, ly, this.camLook.z, this._camSnap);
    aimCamera(this.camera, t.x, t.y, t.z);

    applySnap(this.playerRig.root);
    applySnap(this.playerShadow);
    if (this.landMarker.visible) applySnap(this.landMarker);
    if (this.missMarker.visible) applySnap(this.missMarker);
    this.landMarker.userData.keepAlive();
    this.missMarker.userData.keepAlive();
    for (const dot of this.plumbDots) if (dot.visible) applySnap(dot);
    for (const dot of this.arcDots) if (dot.visible) applySnap(dot);
    for (const c of this.lockCorners) {
      if (c.visible) applySnap(c);
      c.userData.keepAlive();
    }
    for (const group of [this.worldGroup, this.vfxGroup]) {
      for (const child of group.children) if (child.userData.snap) applySnap(child);
    }
    if (this.boss) this.boss.snap();

    this._drawBackdrop(t);
    this.renderer.render(this.scene, this.camera);
  }

  _drawBackdrop(t) {
    const ctx = this.bgCtx;
    const W = this.internalW;
    const H = this.internalH;
    const camPx = PPU * t.x;
    // Screen row of the far edge of the water: the painted hills stand on it
    const horizon = this.seaY != null ? Math.round(H / 2 - (screenY(this.seaY, this.horizonZ) - screenY(t.y, t.z))) : 0;
    // The backdrop only changes when the view scrolls or its own slow animation steps on, so
    // most frames can keep the last painting
    const key = `${this.artKey}|${Math.round(camPx * 0.5)}|${horizon}|${Math.floor(this.time * 15)}`;
    if (key === this._bgKey) return;
    this._bgKey = key;
    if (this.seaY != null) {
      drawHorizonBackdrop(ctx, this.artKey, camPx, this.time, W, H, horizon);
    } else if (!drawOpenBackdrop(ctx, this.artKey, camPx, this.time, W, H)) {
      // No painter of its own: the original full-height backdrop, pinned to the bottom of the view
      const b = ART_BIOMES[this.artKey] || ART_BIOMES.meadow;
      ctx.fillStyle = b.skyTop;
      ctx.fillRect(0, 0, W, H);
      ctx.save();
      ctx.translate(0, H - BG_HEIGHT);
      drawBackground(ctx, this.artKey, camPx, 0, this.time, W);
      ctx.restore();
    }
  }

  _updateBlocks(dt) {
    const featherfoot = (this.progress.upgrades.spring || 0) >= 4 ? 1.5 : 1.0;

    for (const b of this.blocks) {
      b.prevX = b.curX;
      b.prevY = b.curY;
      b.prevZ = b.curZ;

      if (b.kind === 'moving') {
        b.moveT += dt * (b.speed || 2.2) * 0.45;
        this._placeMover(b, b.moveT);
        b.mesh.position.set(b.curX, b.curY, b.curZ);
      } else if (b.blink) {
        // Moonbloom petals: there for a while, flicker a warning, then gone
        const t = (this.time + (b.blinkOffset || 0)) % 5;
        const solid = t < 3.2;
        b.passable = !solid;
        b.mesh.visible = solid && (t < 2.5 || Math.floor(this.time * 12) % 2 === 0);
        b.ghost.visible = !solid;
      } else if (b.kind === 'crumble') {
        if (b.crumbleState === 'shaking') {
          b.crumbleTimer -= dt;
          b.mesh.position.x = b.baseX + (Math.random() - 0.5) * 0.14;
          if (b.crumbleTimer <= 0) {
            b.crumbleState = 'gone';
            b.crumbleTimer = 2.8;
            b.mesh.visible = false;
            this.spawnBurst(b.curX, b.curY + 0.3, b.curZ, '#e8b974', 8);
          }
        } else if (b.crumbleState === 'gone') {
          b.crumbleTimer -= dt;
          if (b.crumbleTimer <= 0) {
            b.crumbleState = 'solid';
            b.mesh.visible = true;
            b.mesh.position.x = b.baseX;
          }
        }
      } else if (b.kind.startsWith('gate_')) {
        const shouldOpen =
          (b.kind === 'gate_a' && (this.channels.a || this.latchedChannels.a)) ||
          (b.kind === 'gate_b' && (this.channels.b || this.latchedChannels.b)) ||
          (b.kind === 'gate_key' && this.relicsGot >= this.relicsTotal && this.relicsTotal > 0);
        if (shouldOpen && !b.open) {
          b.open = true;
          this.audio.play('gateOpen');
          this.spawnBurst(b.curX, b.curY, b.curZ, '#4de8ff', 14);
          this.showToast('Gate Opened!');
        } else if (!shouldOpen && b.open) {
          b.open = false;
        }
        const targetY = b.open ? b.baseY - b.h - 0.5 : b.baseY;
        b.curY += (targetY - b.curY) * Math.min(1, dt * 6);
        b.mesh.position.y = b.curY;
        b.mesh.visible = !b.open || Math.abs(b.curY - targetY) > 0.1;
      }

      if (b.kind === 'crumble' && b.crumbleState === 'solid') {
        b.featherMult = featherfoot;
      }
    }
    this._updateDeckShadows(false);
  }

  /** Where a moving platform is at point `t` of its cycle. */
  _placeMover(b, t) {
    if (b.orbit) {
      // Wheel platform: round and round in one depth lane
      b.curX = b.baseX + Math.cos(t) * b.orbit[0];
      b.curY = b.baseY + Math.sin(t) * b.orbit[1];
    } else {
      const s = (Math.sin(t) + 1) * 0.5;
      b.curX = b.baseX + (b.dx || 0) * s;
      b.curY = b.baseY + (b.dy || 0) * s;
      b.curZ = b.baseZ + (b.dz || 0) * s;
    }
  }

  /**
   * Floating decks shade whatever is under them. In this view "higher up" and "further back"
   * look the same, and the patch of shade is what tells them apart.
   */
  _buildDeckShadows() {
    this.deckShadows = [];
    const grounds = this.blocks.filter((g) => !g.route && !g.blink && !g.barrier && !g.decor
      && g.kind !== 'hazard' && g.kind !== 'moving' && g.kind !== 'crumble' && g.kind !== 'cracked'
      && !g.kind.startsWith('gate_'));
    const add = () => {
      const mesh = createDeckShadow();
      this.worldGroup.add(mesh);
      return mesh;
    };
    for (const b of this.blocks) {
      if (!isDeck(b) || b.route || b.blink || b.decor) continue;
      // Everything the deck passes over on its travel
      let x0 = b.baseX - b.w / 2;
      let x1 = b.baseX + b.w / 2;
      let z0 = b.baseZ - b.d / 2;
      let z1 = b.baseZ + b.d / 2;
      if (b.orbit) {
        x0 -= b.orbit[0];
        x1 += b.orbit[0];
      } else if (b.kind === 'moving') {
        x0 += Math.min(0, b.dx || 0);
        x1 += Math.max(0, b.dx || 0);
        z0 += Math.min(0, b.dz || 0);
        z1 += Math.max(0, b.dz || 0);
      }
      const parts = [];
      for (const g of grounds) {
        if (g === b) continue;
        if (g.baseX + g.w / 2 <= x0 || g.baseX - g.w / 2 >= x1 || g.baseZ + g.d / 2 <= z0 || g.baseZ - g.d / 2 >= z1) continue;
        parts.push({ g, top: g.baseY + g.h / 2, mesh: add() });
      }
      if (this.seaY != null) parts.push({ g: null, top: this.seaY, mesh: add() });
      if (parts.length) this.deckShadows.push({ b, parts });
    }
    this._updateDeckShadows(true);
  }

  _updateDeckShadows(all) {
    for (const e of this.deckShadows) {
      const b = e.b;
      if (!all && b.kind === 'platform') continue;
      const there = !(b.kind === 'crumble' && b.crumbleState === 'gone');
      const bottom = b.curY - b.h / 2;
      for (const part of e.parts) {
        const g = part.g;
        let x0 = b.curX - b.w / 2;
        let x1 = b.curX + b.w / 2;
        let z0 = b.curZ - b.d / 2;
        let z1 = b.curZ + b.d / 2;
        if (g) {
          x0 = Math.max(x0, g.baseX - g.w / 2);
          x1 = Math.min(x1, g.baseX + g.w / 2);
          z0 = Math.max(z0, g.baseZ - g.d / 2);
          z1 = Math.min(z1, g.baseZ + g.d / 2);
        }
        const m = part.mesh;
        m.visible = there && bottom - part.top >= 0.5 && x1 - x0 > 0.15 && z1 - z0 > 0.15;
        if (m.visible) {
          m.position.set((x0 + x1) / 2, part.top + 0.03, (z0 + z1) / 2);
          m.scale.set(x1 - x0, 1, z1 - z0);
        }
      }
    }
  }

  _isBlockSolid(b, ignorePhantom = false) {
    if (b.broken || b.open || b.passable) return false;
    if (b.kind === 'hazard') return false;
    if (b.kind === 'crumble' && b.crumbleState === 'gone') return false;
    if (b.kind === 'phantom' && ignorePhantom) return false;
    return true;
  }

  _updatePlayer(realDt) {
    const p = this.player;
    const evo = this.getEvo();
    const ab = evo.abilities;
    // Movement runs on Pipo's own, slower clock (see PLAYER_PACE); cooldowns, shields and
    // recharge keep real time
    const dt = realDt * CONST.PLAYER_PACE;

    p.invuln = Math.max(0, p.invuln - realDt);
    p.flash = Math.max(0, p.flash - realDt);
    p.pulseCd = Math.max(0, p.pulseCd - realDt);
    p.powerCd = Math.max(0, p.powerCd - realDt);
    p.apexCd = Math.max(0, p.apexCd - realDt);
    p.coyote = Math.max(0, p.coyote - dt);
    p.jumpBuf = Math.max(0, p.jumpBuf - dt);
    p.phaseTimer = Math.max(0, p.phaseTimer - dt);
    p.aegisTimer = Math.max(0, p.aegisTimer - realDt);
    p.poiseCd = Math.max(0, p.poiseCd - realDt);

    // Passive Regen on Tier 3+ forms
    if (ab.regen && p.hp < this.getMaxHp()) {
      p.regenTimer += realDt;
      if (p.regenTimer >= 18) {
        p.regenTimer = 0;
        p.hp = Math.min(this.getMaxHp(), p.hp + 1);
        this.spawnBurst(p.x, p.y + 0.8, p.z, '#5effb4', 10);
      }
    }

    // Gentle passive energy recharge
    p.energy = Math.min(this.getMaxEnergy(), p.energy + realDt * 5.2);

    // The view is fixed, so stick directions map straight onto the world: right is +x, up is away
    const mv = this.input.getMoveVector();
    const moveX = mv.x;
    const moveZ = mv.z;
    if (Math.abs(moveX) > 0.2) p.facing = moveX > 0 ? 1 : -1;

    const maxSpd = this.getMoveSpeed();

    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      if (p.dashTimer <= 0) this.fx.burst(this.getElement(), p.x, p.y + 0.5, p.z, { size: 48, life: 0.3 });
      p.vx = p.dashDx * (maxSpd * 2.35);
      p.vz = p.dashDz * (maxSpd * 2.35);
      p.vy = Math.max(0, p.vy * 0.8);
    } else if (p.slamActive) {
      p.vx *= 0.9;
      p.vz *= 0.9;
      p.vy = -22;
    } else if (p.kickLock > 0) {
      // Just kicked off a wall: the kick carries him for a moment before the stick takes over
      p.kickLock -= dt;
    } else {
      const accel = p.onGround ? (p.onIce ? 18 : CONST.GROUND_ACCEL) : CONST.AIR_ACCEL;
      const fric = p.onGround ? (p.onIce ? CONST.ICE_FRICTION : CONST.FRICTION) : 6.0;

      if (mv.mag > 0.05) {
        // Ease toward the stick's speed, but never slower than a firm push, so a start or a
        // turn-around is felt at once instead of building up (ice stays slippery)
        const gapX = moveX * maxSpd - p.vx;
        const gapZ = moveZ * maxSpd - p.vz;
        const gap = Math.hypot(gapX, gapZ);
        if (gap > 1e-4) {
          const push = p.onGround ? (p.onIce ? 0 : accel * 1.5) : accel;
          const step = Math.min(gap, Math.max(gap * dt * (accel / maxSpd), push * dt));
          p.vx += (gapX / gap) * step;
          p.vz += (gapZ / gap) * step;
        }
        const targetYaw = Math.atan2(moveX, moveZ);
        let dYaw = targetYaw - p.yaw;
        while (dYaw > Math.PI) dYaw -= Math.PI * 2;
        while (dYaw < -Math.PI) dYaw += Math.PI * 2;
        p.yaw += dYaw * Math.min(1, dt * 14);
      } else {
        const sp = Math.hypot(p.vx, p.vz);
        if (sp > 0.01) {
          const drop = Math.min(sp, fric * dt);
          p.vx -= (p.vx / sp) * drop;
          p.vz -= (p.vz / sp) * drop;
        }
      }
    }

    // Jump buffering & Multi-Jump & Float Glide!
    if (this.input.consumeAction('jump')) {
      p.jumpBuf = CONST.JUMP_BUFFER;
    }

    const maxJumps = ab.maxJumps || 1;
    if (p.jumpBuf > 0) {
      if (p.coyote > 0) {
        p.vy = this.getJumpVel();
        p.onGround = false;
        p.coyote = 0;
        p.jumpBuf = 0;
        p.jumpsLeft = maxJumps - 1;
        p.squashX = 0.74;
        p.squashY = 1.32;
        this.audio.play('jump');
        this.spawnBurst(p.x, p.y + 0.1, p.z, evo.hi || '#ffffff', 6 + evo.tier * 2, evo.tier >= 2 ? this.getElement() : null);
      } else if (p.wallT > 0 && !p.onGround) {
        // Wall kick: up and away from the wall, full height however briefly the button is pressed
        p.vy = this.getJumpVel();
        p.vx = p.wallSide * maxSpd * 1.05;
        p.vz *= 0.4;
        p.kickLock = 0.2;
        p.wallT = 0;
        p.jumpBuf = 0;
        p.launched = true;
        p.facing = p.wallSide;
        p.squashX = 0.72;
        p.squashY = 1.34;
        this.audio.play('doubleJump');
        this.spawnBurst(p.x - p.wallSide * 0.5, p.y + 0.5, p.z, '#7dffd8', 9);
        this._payAirChain(p.wallBlock, p.x, p.y + 1.6, p.z, '#7dffd8');
      } else if (p.jumpsLeft > 0) {
        p.vy = this.getJumpVel() * 0.94;
        p.jumpsLeft--;
        p.jumpBuf = 0;
        p.squashX = 0.78;
        p.squashY = 1.28;
        this.audio.play('doubleJump');
        this.spawnBurst(p.x, p.y + 0.1, p.z, evo.accent || '#8cf2ff', 9);
      }
    }

    // Variable jump height & Feather Glide
    const canGlide = ab.glide || this.hasPerk('feather_glide');
    let grav = CONST.GRAVITY;
    if (p.vy <= 0 || p.onGround) p.launched = false;
    if (p.vy > 0 && !this.input.isHeld('jump') && !p.slamActive && !p.launched) {
      grav *= 1.55;
    }
    if (p.vy < 0 && canGlide && this.input.isHeld('jump') && !p.slamActive) {
      grav *= 0.28;
      p.vy = Math.max(p.vy, -3.4);
    }

    if (p.dashTimer <= 0 && !p.slamActive) {
      p.vy = Math.max(-CONST.MAX_FALL, p.vy - grav * dt);
    }

    // Actions: Squish Pulse, Evo Power, Apex Skill!
    const cdMult = (this.progress.upgrades.aether || 0) >= 4 ? 0.85 : 1;
    if (this.input.consumeAction('pulse') && p.pulseCd <= 0) {
      p.pulseCd = 0.42 * cdMult;
      this._doPulse(false);
    }
    if (this.input.consumeAction('power') && p.powerCd <= 0 && this.hasEvoPower()) {
      this._doEvoPower(cdMult);
    }
    if (this.input.consumeAction('apex') && p.apexCd <= 0 && this.hasApexSkill()) {
      this._doApexSkill(cdMult);
    }

    // Move & Collide in 3D!
    const ignorePhantom = p.phaseTimer > 0;
    const prevY = p.y;
    const r = CONST.PLAYER_RADIUS;

    // Depth is the hard axis to judge in this view: a fall that would miss a ledge by a whisker
    // in depth is eased onto it, unless the stick is steering away from it
    if (!p.onGround && p.vy < 0 && !p.slamActive && p.dashTimer <= 0) {
      for (const b of this.blocks) {
        if (b.barrier || b.kind === 'hazard' || !this._isBlockSolid(b, ignorePhantom)) continue;
        const top = b.curY + b.h / 2;
        if (top > p.y + 0.05 || top < p.y - 2.2) continue;
        if (Math.abs(p.x - b.curX) > b.w / 2 + r * 0.5) continue;
        const dz = p.z - b.curZ;
        const miss = Math.abs(dz) - (b.d / 2 + r * 0.85);
        if (miss <= 0 || miss > 0.4) continue;
        const away = Math.sign(dz);
        if (mv.z * away > 0.3) continue;
        p.z -= away * Math.min(miss + 0.04, 2.6 * dt);
        break;
      }
    }

    // Horizontal X + Z
    const startX = p.x;
    p.x += p.vx * dt;
    for (const b of this.blocks) {
      if (!this._isBlockSolid(b, ignorePhantom)) continue;
      if (this._overlapsBlock(p.x, p.y, p.z, r, b)) {
        // Allow smooth step-up onto small ledges
        const top = b.curY + b.h / 2;
        if (!b.barrier && top - p.y <= 0.24 && p.vy <= 1) {
          p.y = top;
        } else if (isDeck(b) && !(p.onGround && top - p.y <= 1.0 && !this._overlapsBlock(startX, p.y, p.z, r, b))) {
          // Decks only stop Pipo from above: walk under them, jump up through them. The one
          // exception is a deck no higher than his head that he walks into along the ground:
          // that is a kerb to hop onto, not something to slip beneath (and off the ledge)
          continue;
        } else {
          if (b.kind === 'cracked' && p.dashTimer > 0) {
            this._shatterBlock(b);
            continue;
          }
          // Out through the face Pipo was nearer when the frame began: the one he walked into,
          // or, if a moving platform carried him inside, the one he can step back out of.
          // (Going by his direction of travel instead could throw him out of the far side.)
          const side = startX < b.curX ? -1 : 1;
          p.x = b.curX + side * (b.w / 2 + r);
          if (p.vx * side < 0) p.vx = 0;
        }
      }
    }

    const startZ = p.z;
    p.z += p.vz * dt;
    for (const b of this.blocks) {
      if (!this._isBlockSolid(b, ignorePhantom)) continue;
      if (this._overlapsBlock(p.x, p.y, p.z, r, b)) {
        const top = b.curY + b.h / 2;
        if (!b.barrier && top - p.y <= 0.24 && p.vy <= 1) {
          p.y = top;
        } else if (isDeck(b) && !(p.onGround && top - p.y <= 1.0 && !this._overlapsBlock(p.x, p.y, startZ, r, b))) {
          continue;
        } else {
          if (b.kind === 'cracked' && p.dashTimer > 0) {
            this._shatterBlock(b);
            continue;
          }
          // A gate's flank wall only ends at the gateway; anything else, the nearer face
          const side = b.side ? -b.side : startZ < b.curZ ? -1 : 1;
          p.z = b.curZ + side * (b.d / 2 + r);
          if (p.vz * side < 0) p.vz = 0;
        }
      }
    }

    // Locked crates stay snapped firmly onto their pressure plates!
    for (const c of this.crates) {
      if (c.locked) continue;
      const dx = p.x - c.x;
      const dz = p.z - c.z;
      const minD = r + c.half;
      if (Math.abs(dx) < minD && Math.abs(dz) < minD && Math.abs(p.y - c.y) < 1.1) {
        if (Math.abs(dx) > Math.abs(dz)) {
          const s = dx > 0 ? 1 : -1;
          c.vx -= s * 4.5;
          p.x = c.x + s * minD;
        } else {
          const s = dz > 0 ? 1 : -1;
          c.vz -= s * 4.5;
          p.z = c.z + s * minD;
        }
      }
    }

    // Gate barriers are absolute: whatever shoved Pipo this frame (a crate, a knock, a gate
    // closing on him), he ends it on the side of the wall he started on
    for (const b of this.blocks) {
      if (!b.barrier || !this._isBlockSolid(b, ignorePhantom)) continue;
      if (this._overlapsBlock(p.x, p.y, p.z, r, b)) {
        const side = startX < b.curX ? -1 : 1;
        p.x = b.curX + side * (b.w / 2 + r);
        if (p.vx * side < 0) p.vx = 0;
      }
    }

    // Edge hold: about to run off a ledge with only a long fall beyond it, Pipo teeters on the
    // brink for a moment instead. A stick still held after that walks him off, and a jump from
    // the brink leaves at full speed, so nothing deliberate is taken away.
    if (p.onGround && p.vy <= 0 && p.dashTimer <= 0 && !p.slamActive && (p.x !== startX || p.z !== startZ)
      && !this._hasFooting(p.x, p.y, p.z, r) && this._overLongDrop(p.x, p.y, p.z, p.x - startX, p.z - startZ)) {
      if ((p.edgeT || 0) < CONST.EDGE_HOLD) {
        if (!p.edgeT) {
          p.squashX = 1.14;
          p.squashY = 0.9;
          this.spawnBurst(p.x, p.y + 0.1, p.z, '#ffffff', 3);
        }
        p.edgeT = (p.edgeT || 0) + dt;
        // Slide along the brink if one axis on its own keeps him on it
        if (this._hasFooting(startX, p.y, p.z, r)) p.x = startX;
        else if (this._hasFooting(p.x, p.y, startZ, r)) p.z = startZ;
        else {
          p.x = startX;
          p.z = startZ;
        }
      }
    } else if (!p.onGround) {
      p.edgeT = 0;
    } else if (p.edgeT > 0) {
      p.edgeT = Math.max(0, p.edgeT - dt);
    }

    // Kick walls: in the air against one, Pipo slides down it slowly and a jump springs him
    // off it (handled with the other jumps above)
    p.wallT = Math.max(0, (p.wallT || 0) - dt);
    if (!p.onGround && p.dashTimer <= 0 && !p.slamActive) {
      for (const b of this.blocks) {
        if (b.kind !== 'kick') continue;
        if (p.y >= b.curY + b.h / 2 - 0.05 || p.y + CONST.PLAYER_HEIGHT <= b.curY - b.h / 2) continue;
        if (Math.abs(p.z - b.curZ) > b.d / 2 + r * 0.9) continue;
        const side = p.x < b.curX ? -1 : 1;
        if (Math.abs(p.x - (b.curX + side * (b.w / 2 + r))) > 0.1) continue;
        p.wallT = 0.14;
        p.wallSide = side;
        p.wallBlock = b;
        if (p.vy < -2.6) p.vy = -2.6;
        if (!this._kickHint) {
          this._kickHint = true;
          this.showToast('Kick Wall! Jump again while touching it to spring off.', 3600);
        }
      }
    }

    // Vertical Y
    p.y += p.vy * dt;
    const wasOnGround = p.onGround;
    p.onGround = false;
    p.onIce = false;
    let standingBlock = null;

    for (const b of this.blocks) {
      if (b.kind === 'hazard') {
        if (this._overlapsBlock(p.x, p.y, p.z, r, b)) {
          this.damagePlayer(1, -p.vx * 0.4, -p.vz * 0.4);
          p.vy = 11.5;
        }
        continue;
      }
      if (!this._isBlockSolid(b, ignorePhantom)) continue;
      if (this._overlapsBlock(p.x, p.y, p.z, r, b)) {
        const top = b.curY + b.h / 2;
        const bot = b.curY - b.h / 2;
        if (b.barrier) continue;
        if (p.vy <= 0 && prevY >= top - 0.35) {
          p.y = top;
          if (!wasOnGround && p.vy < -5) {
            p.squashX = 1.28;
            p.squashY = 0.72;
            if (p.slamActive) this._finishSlam();
            else if (evo.tier >= 3 && p.vy < -9) {
              // The higher forms come down with weight: a ring of their element rolls out
              this.spawnShockwave(p.x, top + 0.05, p.z, evo.accent, 1.1 + evo.tier * 0.25, false, this.getElement());
              if (evo.tier >= 4) this.screenShake = Math.max(this.screenShake, 0.06);
            }
          }
          p.vy = 0;
          p.onGround = true;
          p.coyote = CONST.COYOTE_TIME;
          p.jumpsLeft = maxJumps;
          standingBlock = b;
          if (b.kind === 'ice') p.onIce = true;
          if (b.kind === 'crumble' && b.crumbleState === 'solid') {
            b.crumbleState = 'shaking';
            b.crumbleTimer = 0.75 * (b.featherMult || 1);
          }
        } else if (!isDeck(b) && p.vy > 0 && prevY + CONST.PLAYER_HEIGHT <= bot + 0.35) {
          p.y = bot - CONST.PLAYER_HEIGHT;
          p.vy = 0;
        }
      }
    }

    // Remember firm ground (not a lift, a crumbling log or a blinking petal), a step in from
    // its edge: this is where a fall puts Pipo back
    if (standingBlock && !standingBlock.blink && (standingBlock.kind !== 'moving' && standingBlock.kind !== 'crumble' && standingBlock.kind !== 'cracked')) {
      const b = standingBlock;
      const inX = Math.max(0, b.w / 2 - 0.8);
      const inZ = Math.max(0, b.d / 2 - 0.8);
      const s = p.safe || (p.safe = { x: 0, y: 0, z: 0, rawX: 0, rawZ: 0, block: null });
      s.rawX = p.x;
      s.rawZ = p.z;
      s.x = Math.max(b.curX - inX, Math.min(b.curX + inX, p.x));
      s.z = Math.max(b.curZ - inZ, Math.min(b.curZ + inZ, p.z));
      s.y = b.curY + b.h / 2;
      s.block = b;
    }

    // Carry Pipo with moving platforms!
    if (standingBlock && standingBlock.kind === 'moving') {
      p.x += standingBlock.curX - standingBlock.prevX;
      p.y += standingBlock.curY - standingBlock.prevY;
      p.z += standingBlock.curZ - standingBlock.prevZ;
    }

    // Missing a jump: a splash (or a long fall) costs one heart
    if (p.y < this.killY) {
      p.slamActive = false;
      if (this.seaY != null) {
        this.spawnBurst(p.x, this.seaY + 0.2, p.z, '#d8fcff', 14);
        this.audio.play('hurt');
      }
      p.invuln = 0;
      this._respawned = false;
      this.damagePlayer(1);
      // A knockout has already sent Pipo back to the checkpoint (with a full heal); otherwise
      // the fall costs its heart and he is set down where he last stood on firm ground
      if (!this._respawned) this._returnToSafeSpot();
    }

    // Relax squash & stretch
    p.squashX += (1 - p.squashX) * Math.min(1, dt * 11);
    p.squashY += (1 - p.squashY) * Math.min(1, dt * 11);

    // Update sprite & drop shadow
    this.playerRig.root.position.set(p.x, p.y, p.z);
    this._drawPlayerSprite();

    // Elemental Footstep Dust & Sparkle Trails as Pipo runs or dashes!
    this.footstepCd = Math.max(0, this.footstepCd - dt);
    const moveSpd = Math.hypot(p.vx, p.vz);
    if ((p.onGround && moveSpd > 3.2 && this.footstepCd <= 0) || (p.dashTimer > 0 && this.footstepCd <= 0)) {
      this.footstepCd = p.dashTimer > 0 ? 0.045 : 0.17;
      if (p.dashTimer > 0) {
        // Afterimages and a wake of the element
        this.fx.ghost(p.x, p.y, p.z, evo.body);
        this.spawnBurst(p.x, p.y + 0.4, p.z, evo.accent, 3, this.getElement());
      } else if (evo.tier >= 2) {
        // Evolved forms leave their element in their footsteps
        this.spawnBurst(p.x, p.y + 0.12, p.z, evo.accent, 2 + (evo.tier >> 1), this.getElement());
      } else {
        this.spawnBurst(p.x, p.y + 0.12, p.z, evo.hi || '#e8fcff', 2);
      }
    }

    if (this._hint) {
      this._hint.t += realDt;
      if (this._hint.t > 3) this._hint = null;
      else if (this._hint.t > 1.1 && Math.hypot(p.x - this._hint.x, p.z - this._hint.z) > 2.5) {
        this.ui.hideToast(this._hint.text);
        this._hint = null;
      }
    }

    this._updateDropShadow(this.playerShadow, p.x, p.y, p.z);
    this._updateDepthAids(dt);
    this._updateWallFade(dt);
  }

  /** Whether something solid is under Pipo's feet at (x, y, z), by the same reach a landing uses. */
  _hasFooting(x, y, z, r) {
    for (const b of this.blocks) {
      if (b.barrier || b.kind === 'hazard' || !this._isBlockSolid(b, false)) continue;
      const top = b.curY + b.h / 2;
      if (top > y + 0.25 || top < y - 0.35) continue;
      if (Math.abs(x - b.curX) < b.w / 2 + r * 0.85 && Math.abs(z - b.curZ) < b.d / 2 + r * 0.85) return true;
    }
    return false;
  }

  /** True when stepping off at (x, z) heading (dx, dz) meets no ground within a short drop. */
  _overLongDrop(x, y, z, dx, dz) {
    const len = Math.hypot(dx, dz) || 1;
    for (const ahead of [0, 0.7, 1.4]) {
      const g = this._groundBelow(x + (dx / len) * ahead, y, z + (dz / len) * ahead);
      if (g != null && y - g <= 2.4) return false;
    }
    return true;
  }

  /** Top of the highest solid block at or below y under (x, z); null over open air or the sea. */
  _groundBelow(x, y, z, staticOnly = false) {
    let best = null;
    for (const b of this.blocks) {
      if (!this._isBlockSolid(b, false)) continue;
      if (staticOnly && (b.kind === 'moving' || b.kind === 'crumble')) continue;
      const top = b.curY + b.h / 2;
      if (top <= y + 0.15 && Math.abs(x - b.curX) <= b.w / 2 + 0.1 && Math.abs(z - b.curZ) <= b.d / 2 + 0.1) {
        if (best == null || top > best) best = top;
      }
    }
    return best;
  }

  /**
   * Tall walls go see-through while they hide Pipo, and gate walls also while they hide the
   * ground just past the door he is walking up to. In this view a wall of height h covers the
   * ground up to h/2 to its right and 2h behind it, which is exactly where a ledge would be.
   */
  _updateWallFade(dt) {
    const p = this.player;
    for (const b of this.blocks) {
      if ((b.kind !== 'solid_wall' && b.kind !== 'cracked' && b.kind !== 'kick') || b.broken || b.decor) continue;
      const tall = b.curY + b.h / 2 - p.y;
      let hide = false;
      if (tall > 1.3) {
        const ya = Math.max(0, (b.curZ - b.d / 2 - p.z) / 2);
        const yb = Math.min(tall, (b.curZ + b.d / 2 - p.z) / 2);
        if (yb >= ya) {
          const lo = p.x - 1.2 - 0.5 * yb;
          const hi = p.x + (b.barrier ? 3.2 : 0.5) - 0.5 * ya;
          hide = hi >= b.curX - b.w / 2 && lo <= b.curX + b.w / 2;
        }
      }
      const now = b.fade || 0;
      const target = hide ? 1 : 0;
      if (now === target) continue;
      b.fade = now + Math.sign(target - now) * Math.min(Math.abs(target - now), dt * 6);
      if (!b.mats) {
        b.mats = [];
        b.mesh.traverse((o) => { if (o.material) b.mats.push(o.material); });
      }
      for (const m of b.mats) {
        m.transparent = b.fade > 0;
        m.depthWrite = b.fade <= 0;
        m.opacity = 1 - 0.72 * b.fade;
        m.alphaTest = b.fade > 0 ? 0.05 : 0.5;
      }
    }
  }

  /**
   * In the air, a ring marks the spot Pipo is heading for (gold on solid ground or a bounce
   * bubble, red with a cross for the water or a hazard), and a dotted line ties him to his
   * shadow straight below.
   */
  _updateDepthAids(dt) {
    const p = this.player;
    const air = !p.onGround && this.mode === 'playing';
    p.airT = air ? (p.airT || 0) + dt : 0;
    // (over open water the line runs down to his shadow on the sea)
    const ground = air ? this._groundBelow(p.x, p.y, p.z) ?? this.seaY ?? null : null;
    const height = ground == null ? 0 : p.y - ground;
    const dots = height > 0.7 ? Math.min(this.plumbDots.length, Math.floor((height - 0.4) / 0.5)) : 0;
    for (let i = 0; i < this.plumbDots.length; i++) {
      const dot = this.plumbDots[i];
      dot.visible = i < dots;
      if (dot.visible) dot.position.set(p.x, ground + 0.35 + i * 0.5, p.z);
    }

    const land = air && p.airT > 0.07 ? this._predictLanding() : null;
    const show = !!land && land.t > 0.1;
    this.landMarker.visible = show && !land.danger;
    this.missMarker.visible = show && land.danger;
    if (show) (land.danger ? this.missMarker : this.landMarker).position.set(land.x, land.y + 0.03, land.z);

    // The path there, as a dotted arc: it is what ties a point in the air to a point on the
    // ground in this view. Dots are spread evenly along it and stop short of the ring.
    const n = show ? land.n : 0;
    const every = Math.max(1, Math.ceil(n / this.arcDots.length));
    for (let i = 0; i < this.arcDots.length; i++) {
      const dot = this.arcDots[i];
      const k = (i + 1) * every - 1;
      dot.visible = k < n - 1;
      if (!dot.visible) continue;
      dot.userData.setDanger(land.danger);
      dot.position.set(this._arc[k * 3], this._arc[k * 3 + 1], this._arc[k * 3 + 2]);
    }

    // Lock-on: when the landing is a platform (anything small enough to miss), a frame snaps
    // shut on its corners. No frame means no landing there, whatever the view suggests.
    const tb = show && !land.danger ? land.block : null;
    const framed = !!tb && tb.w <= CONST.LOCK_MAX_SIZE && tb.d <= CONST.LOCK_MAX_SIZE;
    if (tb !== this._lockBlock) {
      this._lockBlock = tb;
      this._lockT = 0;
    } else {
      this._lockT += dt;
    }
    const open = Math.max(0, 0.5 - this._lockT * 5);
    for (let i = 0; i < 4; i++) {
      const c = this.lockCorners[i];
      c.visible = framed;
      if (!framed) continue;
      const sx = i % 2 ? 1 : -1;
      const sz = i >= 2 ? 1 : -1;
      c.position.set(
        tb.curX + sx * (tb.w / 2 - LOCK_INSET.x + open),
        tb.curY + tb.h / 2 + 0.03,
        tb.curZ + sz * (tb.d / 2 - LOCK_INSET.z + open),
      );
    }
  }

  /**
   * Where Pipo comes down if the stick and the jump button stay as they are: the same steps the
   * real movement takes, run ahead of time (moving platforms included). Null when the arc ends
   * in open air with nothing to mark.
   */
  _predictLanding() {
    const p = this.player;
    if (p.dashTimer > 0 || p.slamActive) return null;
    const mv = this.input.getMoveVector();
    const held = this.input.isHeld('jump');
    const maxSpd = this.getMoveSpeed();
    const ab = this.getEvo().abilities;
    const canGlide = ab.glide || this.hasPerk('feather_glide');
    const r = CONST.PLAYER_RADIUS;
    const reach = Math.max(maxSpd, Math.hypot(p.vx, p.vz)) * 2.6 + 3;
    const near = this._nearBlocks;
    const lifts = this._nearLifts;
    near.length = 0;
    lifts.length = 0;
    for (const b of this.blocks) {
      if (Math.abs(b.curX - p.x) > b.w / 2 + reach + (b.kind === 'moving' ? 6 : 0)) continue;
      if (b.kind !== 'hazard' && !this._isBlockSolid(b, false)) continue;
      near.push(b);
    }
    // Things that catch Pipo in mid-air and throw him on
    for (const pr of this.props) {
      if (pr.collected || Math.abs(pr.x - p.x) > reach) continue;
      if (((pr.type === 'bubble' || pr.type === 'boost_ring') && pr.cooldown <= 0) || pr.type === 'updraft' || pr.type === 'bounce') lifts.push(pr);
    }

    const out = this._land;
    const dt = 1 / 60;
    let { x, y, z, vx, vy, vz } = p;
    let launched = !!p.launched;
    let kickLock = p.kickLock || 0;
    let found = false;
    out.danger = false;
    out.block = null;
    out.n = 0;

    sim: for (let i = 0; i < 160; i++) {
      out.t = i * dt;
      if (i % 4 === 3 && out.n < 40) {
        this._arc[out.n * 3] = x;
        this._arc[out.n * 3 + 1] = y + 0.5;
        this._arc[out.n * 3 + 2] = z;
        out.n++;
      }
      // (the world runs on real time while Pipo's steps are on his own slower clock)
      for (const b of near) if (b.kind === 'moving') this._placeMover(b, b.moveT + (((i + 1) * dt) / CONST.PLAYER_PACE) * (b.speed || 2.2) * 0.45);

      if (kickLock > 0) {
        kickLock -= dt;
      } else if (mv.mag > 0.05) {
        const gapX = mv.x * maxSpd - vx;
        const gapZ = mv.z * maxSpd - vz;
        const gap = Math.hypot(gapX, gapZ);
        if (gap > 1e-4) {
          const step = Math.min(gap, Math.max(gap * dt * (CONST.AIR_ACCEL / maxSpd), CONST.AIR_ACCEL * dt));
          vx += (gapX / gap) * step;
          vz += (gapZ / gap) * step;
        }
      } else {
        const sp = Math.hypot(vx, vz);
        if (sp > 0.01) {
          const drop = Math.min(sp, 6.0 * dt);
          vx -= (vx / sp) * drop;
          vz -= (vz / sp) * drop;
        }
      }

      let grav = CONST.GRAVITY;
      if (vy <= 0) launched = false;
      if (vy > 0 && !held && !launched) grav *= 1.55;
      if (vy < 0 && canGlide && held) {
        grav *= 0.28;
        vy = Math.max(vy, -3.4);
      }
      vy = Math.max(-CONST.MAX_FALL, vy - grav * dt);

      // The near-miss nudge in depth, as in the real movement
      if (vy < 0) {
        for (const b of near) {
          if (b.barrier || b.kind === 'hazard') continue;
          const top = b.curY + b.h / 2;
          if (top > y + 0.05 || top < y - 2.2) continue;
          if (Math.abs(x - b.curX) > b.w / 2 + r * 0.5) continue;
          const dz = z - b.curZ;
          const miss = Math.abs(dz) - (b.d / 2 + r * 0.85);
          if (miss <= 0 || miss > 0.4) continue;
          const away = Math.sign(dz);
          if (mv.z * away > 0.3) continue;
          z -= away * Math.min(miss + 0.04, 2.6 * dt);
          break;
        }
      }

      const prevY = y;
      const startX = x;
      x += vx * dt;
      for (const b of near) {
        if (b.kind === 'hazard' || Math.abs(x - b.curX) > b.w / 2 + 0.6) continue;
        if (!this._overlapsBlock(x, y, z, r, b)) continue;
        const top = b.curY + b.h / 2;
        if (!b.barrier && top - y <= 0.24 && vy <= 1) {
          y = top;
        } else if (!isDeck(b)) {
          const side = startX < b.curX ? -1 : 1;
          x = b.curX + side * (b.w / 2 + r);
          if (vx * side < 0) vx = 0;
        }
      }
      const startZ = z;
      z += vz * dt;
      for (const b of near) {
        if (b.kind === 'hazard' || Math.abs(x - b.curX) > b.w / 2 + 0.6) continue;
        if (!this._overlapsBlock(x, y, z, r, b)) continue;
        const top = b.curY + b.h / 2;
        if (!b.barrier && top - y <= 0.24 && vy <= 1) {
          y = top;
        } else if (!isDeck(b)) {
          const side = b.side ? -b.side : startZ < b.curZ ? -1 : 1;
          z = b.curZ + side * (b.d / 2 + r);
          if (vz * side < 0) vz = 0;
        }
      }

      y += vy * dt;
      for (const b of near) {
        if (Math.abs(x - b.curX) > b.w / 2 + 0.6 || !this._overlapsBlock(x, y, z, r, b)) continue;
        const top = b.curY + b.h / 2;
        if (b.kind === 'hazard') {
          out.x = x; out.y = top; out.z = z; out.danger = true;
          found = true;
          break sim;
        }
        if (b.barrier) continue;
        if (vy <= 0 && prevY >= top - 0.35) {
          out.x = x; out.y = top; out.z = z;
          out.block = b;
          found = true;
          break sim;
        }
        if (!isDeck(b) && vy > 0 && prevY + CONST.PLAYER_HEIGHT <= b.curY - b.h / 2 + 0.35) {
          y = b.curY - b.h / 2 - CONST.PLAYER_HEIGHT;
          vy = 0;
        }
      }

      for (const pr of lifts) {
        const dx = x - pr.x;
        const dz = z - pr.z;
        const dy = y + 0.5 - pr.y;
        const hit = pr.type === 'bubble' ? Math.hypot(dx, dz * 0.75) < 1.25 && dy > -1.8 && dy < 1.4
          : pr.type === 'boost_ring' ? Math.hypot(dx, dy, dz) < 1.65
          : pr.type === 'bounce' ? Math.hypot(dx, dz) < 1.15 && Math.abs(y - pr.y) < 1.5 && vy <= 2
          : Math.hypot(dx, dz) < 1.25 && y > pr.y - 0.3 && y < pr.y + 5.6;
        if (hit) {
          out.x = pr.x; out.z = pr.z;
          out.y = pr.type === 'bubble' || pr.type === 'boost_ring' ? pr.y - 0.5 : pr.y;
          found = true;
          break sim;
        }
      }

      if (y < this.killY) {
        if (this.seaY != null) {
          out.x = x; out.y = this.seaY; out.z = z; out.danger = true;
          found = true;
        }
        break;
      }
    }
    for (const b of near) if (b.kind === 'moving') this._placeMover(b, b.moveT);
    return found ? out : null;
  }

  _overlapsBlock(x, y, z, r, b) {
    const hw = b.w / 2 + r * 0.85;
    const hd = b.d / 2 + r * 0.85;
    // Gate barriers block all the way up: a puzzle gate is never something to bounce over
    const top = b.curY + b.h / 2 + (b.barrier ? 40 : 0);
    const bot = b.curY - b.h / 2;
    // ...and its flanking walls carry on past the island's edge, so it cannot be jumped around
    const dz = z - b.curZ;
    const inZ = b.side ? (b.side < 0 ? dz < hd : dz > -hd) : Math.abs(dz) < hd;
    return (
      Math.abs(x - b.curX) < hw &&
      inZ &&
      y < top &&
      y + CONST.PLAYER_HEIGHT > bot
    );
  }

  _updateDropShadow(shadow, x, y, z) {
    let bestY = this.seaY != null ? this.seaY : -999;
    for (const b of this.blocks) {
      if (!this._isBlockSolid(b, false)) continue;
      const top = b.curY + b.h / 2;
      if (top <= y + 0.15 && Math.abs(x - b.curX) <= b.w / 2 + 0.1 && Math.abs(z - b.curZ) <= b.d / 2 + 0.1) {
        if (top > bestY) bestY = top;
      }
    }
    if (bestY > -500 && y >= bestY - 0.2) {
      shadow.visible = true;
      shadow.position.set(x, bestY + 0.03, z);
      // Shrinks in whole steps with height so the pixels stay crisp
      const dist = Math.max(0, y - bestY);
      shadow.scale.setScalar(dist > 3.2 ? 0.5 : dist > 1.2 ? 0.75 : 1);
    } else {
      shadow.visible = false;
    }
  }

  _shatterBlock(b) {
    if (b.broken) return;
    b.broken = true;
    b.mesh.visible = false;
    this.audio.play('slam');
    this.spawnBurst(b.curX, b.curY, b.curZ, '#ffb866', 18);
    this.screenShake = Math.max(this.screenShake, 0.22);
  }

  // ===== ABILITIES =====
  _doPulse(isFree = false) {
    const p = this.player;
    const evo = this.getEvo();
    const radius = 3.1 * ((this.progress.upgrades.power || 0) >= 2 ? 1.25 : 1) * (this.hasPerk('twin_pulse') ? 1.25 : 1);
    // A higher form's Pulse is a bigger blast: it reaches further against enemies (switches,
    // crates and cracked blocks keep the plain radius, so no puzzle can be pulsed from afar)
    const tier = evo.tier || 0;
    const blast = radius * (1 + tier * 0.09);
    p.squashX = 1.35;
    p.squashY = 0.72;
    if (!isFree) this.audio.play('pulse');
    const el = this.getElement();
    this.spawnShockwave(p.x, p.y + 0.05, p.z, evo.accent || '#4de8ff', blast, false, el);
    this.fx.burst(el, p.x, p.y + 0.5, p.z, { size: 48 + tier * 10, life: 0.3 + tier * 0.03 });
    this.spawnBurst(p.x, p.y + 0.4, p.z, evo.accent, 8 + tier * 3, el);
    if (tier >= 3 && !isFree) this.screenShake = Math.max(this.screenShake, 0.05 + tier * 0.03);

    // Push unlocked crates smoothly!
    for (const c of this.crates) {
      if (c.locked) continue;
      const dx = c.x - p.x;
      const dz = c.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d < radius + 0.8 && Math.abs(c.y - p.y) < 1.5) {
        const nx = d > 0.01 ? dx / d : Math.sin(p.yaw);
        const nz = d > 0.01 ? dz / d : Math.cos(p.yaw);
        c.vx += nx * 11;
        c.vz += nz * 11;
        if (!c.nudge) c.nudge = { x: c.x, z: c.z, t: 0.5 };
      }
    }

    // Break cracked blocks!
    for (const b of this.blocks) {
      if (b.kind === 'cracked' && !b.broken) {
        const d = Math.hypot(b.curX - p.x, b.curZ - p.z);
        if (d < radius + Math.max(b.w, b.d) * 0.5 && Math.abs(b.curY - p.y) < 2.2) {
          this._shatterBlock(b);
        }
      }
    }

    // Activate switches, conduits, and boss pylons!
    for (const pr of this.props) {
      const d = Math.hypot(pr.x - p.x, pr.z - p.z);
      if (d < radius + 0.9 && Math.abs(pr.y - p.y) < 2.2) {
        if (pr.type === 'switch' || pr.type === 'conduit') this._activateProp(pr);
        if (pr.type === 'resonator' && !pr.active) this._tryResonator(pr);
        if (pr.type === 'pylon' && pr.cooldown <= 0) this._activatePylon(pr);
      }
    }

    // Damage enemies!
    const dmg = this.rollDamage(this.hasPerk('twin_pulse') ? 1.25 : 1.0, false);
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (Math.hypot(e.x - p.x, e.z - p.z) < blast + 0.5 && Math.abs(e.y - p.y) < 1.8) {
        this._hitEnemy(e, dmg);
        if (this.hasPerk('siphon_spark')) this.gainEnergy(6);
      }
    }

    // Damage boss!
    if (this.boss && this.boss.active && !this.boss.defeated) {
      if (Math.hypot(this.boss.x - p.x, this.boss.z - p.z) < radius + this.boss.radius && Math.abs(this.boss.y - p.y) < 2.4) {
        this.boss.takeDamage(this.rollDamage(1.0, true), this);
        if (this.hasPerk('siphon_spark')) this.gainEnergy(6);
      }
    }

    // Mirror Shell reflects enemy projectiles!
    if (this.hasPerk('mirror_shell')) {
      for (const ep of this.enemyProjectiles) {
        if (Math.hypot(ep.x - p.x, ep.z - p.z) < radius + 0.6) {
          ep.life = 0;
          this.spawnPlayerProjectile(ep.x, ep.y, ep.z, -ep.vx * 1.4, 0, -ep.vz * 1.4, '#78f5ff', this.rollDamage(1.2, true), { homing: true });
        }
      }
    }
  }

  _doEvoPower(cdMult) {
    const p = this.player;
    const evo = this.getEvo();
    const ab = evo.abilities;
    if (!this.spendEnergy(16)) {
      this.showToast('Not enough Energy!');
      return;
    }

    const fx = Math.sin(p.yaw);
    const fz = Math.cos(p.yaw);
    p.powerCd = 0.72 * cdMult;
    const el = this.getElement();
    p.squashX = 1.25;
    p.squashY = 0.8;

    if (ab.shadowRend || ab.voltDash || ab.cometDash) {
      p.dashTimer = 0.24;
      p.dashDx = fx;
      p.dashDz = fz;
      if (ab.phaseBlink || ab.shadowRend) p.phaseTimer = 0.34;
      this.audio.play('dash');
      this.fx.burst(el, p.x, p.y + 0.5, p.z, { life: 0.34 });
      this.spawnShockwave(p.x, p.y + 0.05, p.z, evo.accent, 2.4, false, el);
      this.spawnBurst(p.x, p.y + 0.5, p.z, evo.accent, 14, el);

      if (ab.shadowRend) {
        this.spawnPlayerProjectile(p.x, p.y + 0.6, p.z, fx * 15, 0, fz * 15, '#ff3868', this.rollDamage(1.4, true), { homing: true });
        this.gainEnergy(10);
      } else if (ab.cometDash) {
        for (let i = -1; i <= 1; i++) {
          const a = p.yaw + i * 0.35;
          this.spawnPlayerProjectile(p.x, p.y + 0.6, p.z, Math.sin(a) * 11, 4.5, Math.cos(a) * 11, '#ff7e38', this.rollDamage(1.0), { gravity: 16, chargesConduit: true });
        }
      } else {
        // Volt Dash charges nearby conduits!
        this.spawnPlayerProjectile(p.x, p.y + 0.6, p.z, fx * 14, 0, fz * 14, '#ffe14d', this.rollDamage(1.2), { chargesConduit: true, life: 0.45 });
      }
    } else if (ab.crystalSlam) {
      if (p.onGround) {
        p.vy = 11.5;
        p.onGround = false;
      }
      p.slamActive = true;
      this.audio.play('dash');
      this.spawnShockwave(p.x, p.y + 0.05, p.z, evo.accent, 2.0, false, el);
      this.spawnBurst(p.x, p.y + 0.3, p.z, evo.accent, 10, el);
    } else if (ab.phaseBlink) {
      p.phaseTimer = 0.42;
      p.dashTimer = 0.16;
      p.dashDx = fx;
      p.dashDz = fz;
      this.audio.play('dash');
      this.fx.burst(el, p.x, p.y + 0.5, p.z, { life: 0.34 });
      this.spawnBurst(p.x, p.y + 0.5, p.z, '#c57dff', 14, el);
    } else if (ab.cryoLance) {
      this.audio.play('shoot');
      this.fx.burst(el, p.x + fx * 0.9, p.y + 0.65, p.z + fz * 0.9, { size: 48, life: 0.28 });
      this.spawnBurst(p.x + fx * 0.6, p.y + 0.6, p.z + fz * 0.6, '#8cf2ff', 10, el);
      this.spawnPlayerProjectile(p.x + fx * 0.6, p.y + 0.65, p.z + fz * 0.6, fx * 16, 0, fz * 16, '#8cf2ff', this.rollDamage(1.35, true), { chill: true, splits: true });
    } else if (ab.nectarPop) {
      p.vy = this.getJumpVel() * 1.18;
      p.onGround = false;
      this.audio.play('bounce');
      this.fx.pillar(el, p.x, p.y, p.z - 0.05, { life: 0.75 });
      this.spawnBurst(p.x, p.y + 0.3, p.z, '#ff96c5', 18, el);
      this.spawnShockwave(p.x, p.y + 0.05, p.z, '#ff96c5', 3.4, false, el);
    } else if (ab.aquaWave) {
      this.audio.play('pulse');
      this.fx.burst(el, p.x + fx * 0.9, p.y + 0.5, p.z + fz * 0.9, { size: 48, life: 0.3 });
      this.spawnShockwave(p.x, p.y + 0.05, p.z, '#33b8ff', 2.2, false, el);
      this.spawnBurst(p.x + fx * 0.6, p.y + 0.5, p.z + fz * 0.6, '#33b8ff', 12, el);
      this.spawnPlayerProjectile(p.x + fx * 0.6, p.y + 0.5, p.z + fz * 0.6, fx * 13, 0, fz * 13, '#33b8ff', this.rollDamage(1.25), { radius: 0.55 });
      p.vx += fx * 5;
      p.vz += fz * 5;
    } else if (ab.galeGust) {
      // A fan of wind tears out ahead of Pipo along the ground, cutting through everything in
      // its path, while the updraft under him throws him skyward
      const gy = p.y + 0.6;
      const struck = new Set();
      for (const s of [-0.34, 0, 0.34]) {
        const a = p.yaw + s;
        this.spawnPlayerProjectile(p.x + Math.sin(a) * 0.5, gy, p.z + Math.cos(a) * 0.5, Math.sin(a) * 15, 0, Math.cos(a) * 15, '#8cf2ff',
          this.rollDamage(1.3, true), { radius: 0.8, life: 0.6, pierce: true, hitSet: struck, slow: 2.0 });
      }
      for (let i = 1; i <= 3; i++) {
        this.fx.pillar(el, p.x + fx * i * 2.6, p.y, p.z + fz * i * 2.6, { life: 0.5, delay: 0.03 + i * 0.07 });
      }
      p.vy = this.getJumpVel() * 1.15;
      p.onGround = false;
      this.audio.play('bounce');
      this.fx.pillar(el, p.x, p.y, p.z - 0.05, { life: 0.7 });
      this.spawnBurst(p.x, p.y + 0.4, p.z, '#8cf2ff', 16, el);
      this.spawnShockwave(p.x, p.y + 0.05, p.z, '#8cf2ff', 4.2, false, el);
      // Clear nearby enemy projectiles!
      for (const ep of this.enemyProjectiles) {
        if (Math.hypot(ep.x - p.x, ep.z - p.z) < 5.0) ep.life = 0;
      }
    } else if (ab.holySmite) {
      this.audio.play('pylon');
      const tx = p.x + fx * 4.2;
      const tz = p.z + fz * 4.2;
      this.fx.pillar(el, tx, p.y, tz, { life: 0.75 });
      this.spawnShockwave(tx, p.y + 0.05, tz, '#ffe866', 3.6, false, el);
      this.spawnBurst(tx, p.y + 1.2, tz, '#fff6c4', 18, el);
      this.screenShake = Math.max(this.screenShake, 0.2);
      this.hitStop = 0.04;
      let hit = false;
      for (const e of this.enemies) {
        if (!e.dead && Math.hypot(e.x - tx, e.z - tz) < 3.6) {
          this._hitEnemy(e, this.rollDamage(1.5));
          hit = true;
        }
      }
      if (this.boss && this.boss.active && Math.hypot(this.boss.x - tx, this.boss.z - tz) < 3.6 + this.boss.radius) {
        this.boss.takeDamage(this.rollDamage(1.5, true), this);
        hit = true;
      }
      if (hit) this.gainEnergy(10);
    }
  }

  _finishSlam() {
    const p = this.player;
    p.slamActive = false;
    const evo = this.getEvo();
    const rad = evo.abilities.quakeSlam ? 5.2 : 3.8;
    this.audio.play('slam');
    const el = this.getElement();
    const big = !!evo.abilities.quakeSlam;
    this.screenShake = Math.max(this.screenShake, big ? 0.5 : 0.36);
    this.hitStop = big ? 0.09 : 0.06;
    this.spawnShockwave(p.x, p.y + 0.05, p.z, evo.accent || '#ffb84d', rad, false, el);
    this.fx.burst(el, p.x, p.y + 0.5, p.z, { size: 96, life: 0.4 });
    // The ground answers: strikes erupt in a ring around the impact
    const n = big ? 8 : 5;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.4;
      this.fx.pillar(el, p.x + Math.cos(a) * rad * 0.55, p.y, p.z + Math.sin(a) * rad * 0.55, { life: 0.7, delay: 0.03 + i * 0.025 });
    }
    this.spawnBurst(p.x, p.y + 0.2, p.z, evo.body, 24, el);

    for (const b of this.blocks) {
      if (b.kind === 'cracked' && !b.broken && Math.hypot(b.curX - p.x, b.curZ - p.z) < rad + 1.0) {
        this._shatterBlock(b);
      }
    }
    for (const e of this.enemies) {
      if (!e.dead && Math.hypot(e.x - p.x, e.z - p.z) < rad) {
        this._hitEnemy(e, this.rollDamage(1.65));
      }
    }
    if (this.boss && this.boss.active && Math.hypot(this.boss.x - p.x, this.boss.z - p.z) < rad + this.boss.radius) {
      this.boss.takeDamage(this.rollDamage(1.65, true), this);
    }
  }

  _doApexSkill(cdMult) {
    const p = this.player;
    const evo = this.getEvo();
    const ab = evo.abilities;
    if (!this.spendEnergy(28)) {
      this.showToast('Not enough Energy for Apex Skill!');
      return;
    }
    p.apexCd = 1.6 * cdMult;
    const fx = Math.sin(p.yaw);
    const fz = Math.cos(p.yaw);

    // Every Apex Skill opens the same way: the world holds its breath, then the element erupts
    const el = this.getElement();
    const pal = fxPalette(el);
    this.hitStop = 0.1;
    this.flashScreen(pal.hi, 0.34);
    this.screenShake = Math.max(this.screenShake, 0.42);
    p.squashX = 0.72;
    p.squashY = 1.38;
    this.fx.burst(el, p.x, p.y + 0.7, p.z, { size: 96, life: 0.5 });
    this.spawnShockwave(p.x, p.y + 0.05, p.z, evo.accent, 6.2, false, el);
    this.spawnBurst(p.x, p.y + 0.7, p.z, evo.accent, 28, el);
    const crown = (count, radius, delay0 = 0.05) => {
      for (let i = 0; i < count; i++) {
        const a = p.yaw + (i / count) * Math.PI * 2;
        this.fx.pillar(el, p.x + Math.sin(a) * radius, p.y, p.z + Math.cos(a) * radius, { life: 0.8, delay: delay0 + i * 0.03 });
      }
    };

    if (ab.aegisShell) {
      p.aegisTimer = 4.2;
      this.audio.play('evolve');
      crown(6, 1.7);
    } else if (ab.sanctuaryWave) {
      p.hp = Math.min(this.getMaxHp(), p.hp + 1);
      this.audio.play('evolve');
      crown(5, 2.6);
      crown(7, 5.2, 0.22);
      for (const ep of this.enemyProjectiles) ep.life = 0;
      this.strikes.length = 0;
      for (const e of this.enemies) {
        if (!e.dead && Math.hypot(e.x - p.x, e.z - p.z) < 6.0) this._hitEnemy(e, this.rollDamage(1.5));
      }
      if (this.boss && this.boss.active && Math.hypot(this.boss.x - p.x, this.boss.z - p.z) < 6.5) {
        this.boss.takeDamage(this.rollDamage(1.6, true), this);
      }
    } else if (ab.sunburstBloom) {
      p.hp = Math.min(this.getMaxHp(), p.hp + 1);
      this.audio.play('berry');
      crown(5, 2.4);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        this.spawnPlayerProjectile(p.x, p.y + 0.8, p.z, Math.sin(a) * 11, 0, Math.cos(a) * 11, '#ff96d5', this.rollDamage(1.15, true), { homing: true });
      }
    } else if (ab.starNova) {
      this.audio.play('shoot');
      crown(5, 2.8);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        this.spawnPlayerProjectile(p.x, p.y + 0.8, p.z, Math.sin(a) * 12, 0, Math.cos(a) * 12, '#c57dff', this.rollDamage(1.25, true), { homing: true });
      }
    } else if (ab.abyssalRift) {
      this.audio.play('bossRoar');
      crown(6, 2.6);
      for (let i = 0; i < 6; i++) {
        const a = p.yaw + (i / 6) * Math.PI * 2;
        this.spawnPlayerProjectile(p.x, p.y + 0.8, p.z, Math.sin(a) * 13, 0, Math.cos(a) * 13, '#ff2e63', this.rollDamage(1.35, true), { homing: true });
      }
    } else if (ab.arcBolt || ab.tripleBolt) {
      this.audio.play('shoot');
      crown(5, 2.2);
      // Lightning walks out ahead of the bolts
      for (let i = 1; i <= 4; i++) {
        this.fx.pillar(el, p.x + fx * i * 1.9, p.y, p.z + fz * i * 1.9, { life: 0.55, delay: 0.04 + i * 0.05 });
      }
      const spread = ab.tripleBolt ? [-0.28, 0, 0.28] : [0];
      for (const s of spread) {
        const a = p.yaw + s;
        this.spawnPlayerProjectile(p.x, p.y + 0.7, p.z, Math.sin(a) * 18, 0, Math.cos(a) * 18, '#ffe14d', this.rollDamage(1.45, true), { chargesConduit: true });
      }
    } else if (ab.tempestBlades) {
      // The storm stays with Pipo: cyclones circle him, sweeping in and out, and everything they
      // touch is cut again and again until they blow out. Enemy shots that meet one are gone.
      this.audio.play('shoot');
      crown(6, 2.6);
      const count = evo.tier >= 4 ? 5 : 4;
      for (let i = 0; i < count; i++) {
        this.spawnPlayerProjectile(p.x, p.y + 0.7, p.z, 0, 0, 0, '#8cf2d8', this.rollDamage(0.7, true), {
          radius: 0.75, life: CONST.STORM_TIME, pierce: true,
          orbit: { a: p.yaw + (i / count) * Math.PI * 2, spin: 5.2, t: 0 },
        });
      }
    } else if (ab.blizzardRing || ab.maelstrom || ab.solarFlare) {
      this.audio.play('shoot');
      crown(8, 3.0);
      const count = 8;
      const col = ab.blizzardRing ? '#8cf2ff' : ab.maelstrom ? '#33b8ff' : '#ff6e42';
      for (let i = 0; i < count; i++) {
        const a = p.yaw + (i / count) * Math.PI * 2;
        this.spawnPlayerProjectile(p.x, p.y + 0.75, p.z, Math.sin(a) * 12, 0, Math.cos(a) * 12, col, this.rollDamage(1.2, true), { chill: !!ab.blizzardRing });
      }
    } else {
      this.spawnPlayerProjectile(p.x, p.y + 0.7, p.z, fx * 15, 0, fz * 15, evo.accent, this.rollDamage(1.4, true), { homing: true });
    }
  }

  // ===== CRATES, PROPS, ENEMIES, BOSS =====
  _updateCrates(dt) {
    for (const c of this.crates) {
      if (c.locked) {
        c.mesh.position.set(c.x, c.y, c.z);
        continue;
      }
      c.vx *= Math.max(0, 1 - dt * 8);
      c.vz *= Math.max(0, 1 - dt * 8);
      c.vy -= 24 * dt;

      // A crate that gets near its plate is drawn the rest of the way, so lining it up by eye
      // in depth is never what the puzzle is about
      for (const pr of this.props) {
        if (pr.type !== 'plate' || Math.abs(c.y - pr.y) > 0.95) continue;
        const px = pr.x - c.x;
        const pz = pr.z - c.z;
        const pd = Math.hypot(px, pz);
        if (pd < 3.0 && pd > 0.01) {
          const pull = (pd < 1.7 ? 30 : 16) * dt;
          c.vx += (px / pd) * pull;
          c.vz += (pz / pd) * pull;
        }
      }

      // Crates are solid: they stop at walls and ledges instead of sliding through them
      const blocked = (x, z) => {
        for (const b of this.blocks) {
          if (!this._isBlockSolid(b, false)) continue;
          const top = b.curY + b.h / 2;
          const bot = b.curY - b.h / 2;
          if (top - c.y <= 0.2 || bot >= c.y + c.size) continue;
          if (Math.abs(x - b.curX) < b.w / 2 + c.half && Math.abs(z - b.curZ) < b.d / 2 + c.half) return true;
        }
        return false;
      };
      const nx = c.x + c.vx * dt;
      if (blocked(nx, c.z)) c.vx = 0;
      else c.x = nx;
      const nz = c.z + c.vz * dt;
      if (blocked(c.x, nz)) c.vz = 0;
      else c.z = nz;

      const prevY = c.y;
      c.y += c.vy * dt;
      for (const b of this.blocks) {
        if (!this._isBlockSolid(b, false)) continue;
        const top = b.curY + b.h / 2;
        if (Math.abs(c.x - b.curX) < b.w / 2 + c.half * 0.7 && Math.abs(c.z - b.curZ) < b.d / 2 + c.half * 0.7) {
          if (c.vy <= 0 && c.y <= top && prevY >= top - 0.3) {
            c.y = top;
            c.vy = 0;
          }
        }
      }

      // Pulsed but wedged (in a corner, against a wall): it hops back to where it started
      if (c.nudge) {
        c.nudge.t -= dt;
        if (c.nudge.t <= 0) {
          const moved = Math.hypot(c.x - c.nudge.x, c.z - c.nudge.z);
          c.nudge = null;
          if (moved < 0.35) {
            this.spawnBurst(c.x, c.y + 0.5, c.z, '#ffd452', 10);
            c.x = c.homeX;
            c.y = c.homeY + 0.4;
            c.z = c.homeZ;
            c.vx = 0;
            c.vy = 0;
            c.vz = 0;
            this.spawnBurst(c.x, c.y + 0.5, c.z, '#ffd452', 10);
            this.audio.play('switch');
            this.showToast('The stuck crate hopped back to its spot.');
          }
        }
      }

      // Pushed into the water or off the edge: it reappears where it started
      if (c.y < this.killY - 0.4) {
        if (this.seaY != null) this.spawnBurst(c.x, this.seaY + 0.2, c.z, '#d8fcff', 10);
        c.x = c.homeX;
        c.y = c.homeY + 0.6;
        c.z = c.homeZ;
        c.vx = 0;
        c.vy = 0;
        c.vz = 0;
        this.spawnBurst(c.x, c.y + 0.5, c.z, '#ffd452', 10);
        this.showToast('The crate drifted back to its spot.');
      }
      c.mesh.position.set(c.x, c.y, c.z);
    }
  }

  /** An Element Bridge wakes only for a form of one of its elements (a hybrid's second element counts). */
  _tryResonator(pr) {
    const evo = this.getEvo();
    const el = pr.elements.find((e) => e === evo.branch || e === evo.secondary);
    if (!el) {
      if (pr.cooldown > 0) return;
      pr.cooldown = 3.5;
      const names = pr.elements.map((e) => ELEMENTS[e].name);
      const list = `${names.slice(0, -1).join(', ')} or ${names[names.length - 1]}`;
      this.audio.play('switch');
      this.showToast(
        evo.branch === 'base'
          ? `A sleeping Element Bridge. It wakes for ${list}: evolve, then come back!`
          : `This Element Bridge wakes only for ${list}.`,
        4200
      );
      return;
    }
    pr.active = true;
    pr.mesh.userData.setState('on');
    for (const b of this.blocks) {
      if (!b.route) continue;
      b.passable = false;
      b.mesh.visible = true;
      if (b.ghost) b.ghost.visible = false;
      // The bridge arrives plank by plank, in the element that woke it; the islet in one burst
      const top = b.curY + b.h / 2;
      if (b.kind !== 'platform') {
        this.fx.ring(el, b.curX, top + 0.05, b.curZ, 3.2, { delay: 0.4, life: 0.6 });
        this.fx.burst(el, b.curX, top + 0.8, b.curZ, { size: 96, delay: 0.4, life: 0.5 });
        continue;
      }
      const steps = 5;
      for (let i = 0; i < steps; i++) {
        const z = b.curZ + (i / (steps - 1) - 0.5) * (b.d - 1) * Math.sign(b.curZ - pr.z || 1);
        this.fx.pillar(el, b.curX, top, z, { delay: i * 0.09, life: 0.55 });
        this.fx.burst(el, b.curX, top + 0.4, z, { size: 48, delay: i * 0.09 + 0.05 });
      }
    }
    for (const q of this.props) {
      if (q.type !== 'cache') continue;
      q.ready = true;
      q.mesh.userData.setState('ready');
    }
    this.audio.play('relic');
    this.screenShake = Math.max(this.screenShake, 0.3);
    this.flashScreen(ELEMENTS[el].c, 0.3);
    this.spawnShockwave(pr.x, pr.y + 0.05, pr.z, ELEMENTS[el].c, 3.4, false, el);
    this.spawnPopup(pr.x, pr.y + 2.3, pr.z, 'BRIDGE AWAKE!', ELEMENTS[el].hi);
    this.showToast(`Your ${ELEMENTS[el].name} form woke the Element Bridge!`);
  }

  _activateProp(pr) {
    if (pr.active) return;
    pr.active = true;
    if (pr.channel) {
      this.channels[pr.channel] = true;
      this.latchedChannels[pr.channel] = true;
    }
    pr.mesh.userData.setState('on');
    this.audio.play('switch');
    this.spawnBurst(pr.x, pr.y + 0.8, pr.z, '#5effb4', 12);
    if (pr.channel) this.spawnPopup(pr.x, pr.y + 1.6, pr.z, 'GATE OPEN!', '#5effb4');
  }

  _activatePylon(pr) {
    pr.cooldown = 12;
    pr.mesh.userData.setState('off');
    if (this.boss && this.boss.active && !this.boss.defeated) {
      this.boss.stun(3.8, this);
    }
  }

  /** Geysers and flame vents run on a fixed cycle (offset so neighbours differ); updrafts just blow. */
  _tickRealmProp(pr, dt) {
    const p = this.player;
    if (Math.abs(p.x - pr.x) > 16) return;
    const flat = Math.hypot(p.x - pr.x, p.z - pr.z);

    if (pr.type === 'updraft') {
      // Carries Pipo up the column and tosses him out of the top
      if (flat < 1.25 && p.y > pr.y - 0.3 && p.y < pr.y + 5.6) {
        p.vy = Math.min(8.5, p.vy + 75 * dt);
        p.launched = true;
        if (p.vy > 0) p.onGround = false;
        p.jumpsLeft = this.getEvo().abilities.maxJumps || 1;
      }
      return;
    }

    pr.clock = (pr.clock ?? (pr.offset || 0)) + dt;
    if (pr.type === 'vent') {
      if (pr.clock >= 3.2) {
        pr.clock = 0;
        this.spawnStrike(pr.x, pr.y, pr.z, 1.1, 0.75, 'flame', '#ff6a2a');
      }
      return;
    }

    // Geyser: rest, rumble, then a column of water that throws Pipo skyward
    const t = (this.time + (pr.offset || 0)) % CONST.GEYSER_PERIOD;
    pr.mesh.userData.setState(t > CONST.GEYSER_RUMBLE && t < CONST.GEYSER_ERUPT ? 'rumble' : 'off');
    const erupting = t >= CONST.GEYSER_ERUPT;
    if (erupting && !pr.erupting) {
      this.fx.pillar('water', pr.x, pr.y, pr.z, { life: 0.8 });
      this.spawnBurst(pr.x, pr.y + 0.4, pr.z, '#9aeaff', 8, 'water');
    }
    pr.erupting = erupting;
    if (erupting && flat < 1.0 && Math.abs(p.y - pr.y) < 1.4 && p.vy <= 2) {
      p.vy = 16.5;
      p.launched = true;
      p.onGround = false;
      p.jumpsLeft = this.getEvo().abilities.maxJumps || 1;
      p.squashX = 0.7;
      p.squashY = 1.4;
      this.audio.play('bounce');
    }
  }

  _updateProps(dt) {
    const p = this.player;
    const evo = this.getEvo();
    const magDist = 1.4 + (evo.abilities.dewMagnet ? 2.4 : 0) + ((this.progress.upgrades.fortune || 0) >= 2 ? 1.5 : 0);

    if (p.onGround) p.airChain = 0;

    // Reset live pressure-plate channels each tick (latchedChannels keeps switches/conduits open)
    this.channels.a = false;
    this.channels.b = false;

    for (const pr of this.props) {
      if (pr.collected) {
        if (pr.shadow) pr.shadow.visible = false;
        continue;
      }

      // State-driven sprite changes (the sprites animate themselves)
      if (pr.type === 'portal') {
        pr.mesh.userData.setState(this.portalLockedByBoss ? 'locked' : 'open');
      } else if (pr.type === 'geyser' || pr.type === 'updraft' || pr.type === 'vent') {
        this._tickRealmProp(pr, dt);
      } else if (pr.type === 'bubble') {
        // A popped bubble is gone for a moment, then swells back
        pr.mesh.visible = pr.cooldown <= 0;
      } else if (pr.type === 'bounce') {
        pr.squish = Math.max(0, pr.squish - dt * 3.8);
        pr.mesh.userData.setState(pr.squish > 0.45 ? 'squish' : 'off');
      } else if (pr.type === 'pylon' && pr.cooldown > 0) {
        pr.cooldown -= dt;
        if (pr.cooldown <= 0) pr.mesh.userData.setState('on');
      }

      const dx = p.x - pr.x;
      const dy = (p.y + 0.5) - pr.y;
      const dz = p.z - pr.z;
      const dist = Math.hypot(dx, dy, dz);
      // Pickups are forgiving in depth, the axis that is hardest to line up by eye
      const reach = Math.hypot(dx, dy, dz * 0.7);

      // Dewdrop magnet pull!
      if (pr.type === 'dew' && dist < magDist && dist > 0.1) {
        if (pr.shadow) pr.shadow.visible = false;
        pr.x += (dx / dist) * dt * 11;
        pr.baseY += (dy / dist) * dt * 11;
        pr.z += (dz / dist) * dt * 11;
        pr.mesh.position.set(pr.x, pr.baseY, pr.z);
      }

      if (pr.type === 'dew' && reach < 1.05) {
        pr.collected = true;
        pr.mesh.visible = false;
        this.progress.dewdrops++;
        this.dewStreak++;
        this.gainXp(20);
        this.gainEnergy(8 + ((this.progress.upgrades.aether || 0) >= 2 ? 8 : 0));
        if (this.hasPerk('bloom_mend') && this.dewStreak % 5 === 0) {
          p.hp = Math.min(this.getMaxHp(), p.hp + 1);
        }
        this.audio.play('dew');
        this.spawnBurst(pr.x, pr.y, pr.z, '#5ef2ff', 5);
      } else if (pr.type === 'shard' && reach < 1.25) {
        const hadEvo = this.hasAvailableEvolution();
        pr.collected = true;
        pr.mesh.visible = false;
        this.progress.shards++;
        this.progress.totalShards++;
        if (pr.shardKey) this.progress.foundShards[pr.shardKey] = 1;
        this.gainXp(60);
        this.gainEnergy(25);
        this.audio.play('shard');
        this.spawnBurst(pr.x, pr.y, pr.z, '#d678ff', 14);
        this.spawnPopup(pr.x, pr.y + 0.9, pr.z, '+1 SHARD ★', '#e6a8ff');
        if (!hadEvo && this.hasAvailableEvolution()) {
          this.showToast('★ NEW EVOLUTION UNLOCKED! Tap ★ EVOLVE READY! (or press [E])!', 4800);
        } else {
          this.showToast(`+1 Aether Shard! (${this.progress.shards} Shards)`);
        }
      } else if (pr.type === 'berry' && reach < 1.15) {
        pr.collected = true;
        pr.mesh.visible = false;
        p.hp = Math.min(this.getMaxHp(), p.hp + 2);
        this.gainEnergy(20);
        this.audio.play('berry');
        this.spawnBurst(pr.x, pr.y, pr.z, '#ff5285', 10);
      } else if (pr.type === 'relic' && reach < 1.3) {
        pr.collected = true;
        pr.mesh.visible = false;
        this.relicsGot++;
        this.gainXp(85);
        this.audio.play('relic');
        this.spawnBurst(pr.x, pr.y, pr.z, '#ffe566', 18);
        this.showToast(`Horizon Relic ${this.relicsGot}/${this.relicsTotal} collected!`);
      } else if (pr.type === 'switch' && !pr.active && Math.hypot(dx, dz) < 1.35 && Math.abs(dy) < 1.3) {
        // Levers flip when Pipo bumps into them, as well as from a Pulse at range
        this._activateProp(pr);
      } else if (pr.type === 'checkpoint' && !pr.active && dist < 1.7) {
        pr.active = true;
        this.checkpointPos = { x: pr.x, y: pr.y, z: pr.z };
        pr.mesh.userData.setState('on');
        this.audio.play('switch');
        this.spawnBurst(pr.x, pr.y + 1.2, pr.z, '#5effb4', 12);
        this.showToast('Checkpoint Reached!');
      } else if (pr.type === 'bubble' && pr.cooldown <= 0 && Math.hypot(dx, dz * 0.75) < 1.25 && dy > -1.8 && dy < 1.4) {
        // Bounce bubble: pops under Pipo and throws him on, from whichever side he reaches it.
        // The catch is tall and deep on purpose, so a line of them can be flown at any speed.
        p.vy = 12.5;
        p.launched = true;
        p.onGround = false;
        p.jumpsLeft = evo.abilities.maxJumps || 1;
        p.squashX = 0.75;
        p.squashY = 1.3;
        pr.cooldown = 1.4;
        this.audio.play('bounce');
        this.spawnBurst(pr.x, pr.y, pr.z, '#9aeaff', 10);
        this.gainEnergy(3);
        this._payAirChain(pr, pr.x, pr.y + 1.2, pr.z, '#9aeaff');
      } else if (pr.type === 'bounce' && Math.hypot(dx, dz) < 1.15 && Math.abs(p.y - pr.y) < 1.5 && p.vy <= 2) {
        const bMult = this.hasPerk('sticky_grip') ? 1.12 : 1;
        p.vy = CONST.BOUNCE_VEL * bMult;
        p.launched = true;
        p.onGround = false;
        p.jumpsLeft = evo.abilities.maxJumps || 1;
        p.squashX = 0.7;
        p.squashY = 1.4;
        pr.squish = 1.0;
        this.audio.play('bounce');
        this.spawnBurst(pr.x, pr.y + 1.1, pr.z, '#ff78cb', 10);
      } else if (pr.type === 'boost_ring' && dist < 1.65 && pr.cooldown <= 0) {
        pr.cooldown = 0.6;
        p.vx = pr.vx ?? 12;
        p.vy = pr.vy ?? 9;
        p.vz = pr.vz ?? 0;
        p.launched = true;
        p.onGround = false;
        p.jumpsLeft = evo.abilities.maxJumps || 1;
        this.audio.play('bounce');
        this.spawnShockwave(pr.x, pr.y, pr.z, '#ffd452', 2.8, false);
      } else if (pr.type === 'plate') {
        // TRUE 3D PUZZLE RULE: Stepping on a Plate with Pipo only holds it down temporarily —
        // you MUST push a heavy Rune Crate onto the Plate to lock it permanently open!
        const playerOn = Math.hypot(dx, dz) < 1.05 && Math.abs(p.y - pr.y) < 0.85;
        let crateOn = false;
        for (const c of this.crates) {
          if (Math.hypot(c.x - pr.x, c.z - pr.z) < 1.15 && Math.abs(c.y - pr.y) < 0.95) {
            crateOn = true;
            if (!c.locked) {
              c.locked = true;
              c.x = pr.x;
              c.z = pr.z;
              c.vx = 0;
              c.vz = 0;
              c.mesh.position.set(c.x, c.y, c.z);
              this.audio.play('switch');
              this.spawnBurst(pr.x, pr.y + 0.8, pr.z, '#5effb4', 16);
              this.spawnPopup(pr.x, pr.y + 1.5, pr.z, 'PLATE LOCKED!', '#5effb4');
            }
            break;
          }
        }
        if (crateOn && pr.channel) {
          this.channels[pr.channel] = true;
          this.latchedChannels[pr.channel] = true;
          pr.mesh.userData.setState('locked');
        } else if (playerOn && pr.channel) {
          this.channels[pr.channel] = true;
          pr.mesh.userData.setState('held');
          if (pr.cooldown <= 0 && !this.latchedChannels[pr.channel]) {
            pr.cooldown = 3.5;
            this.showToast('Push a heavy Rune Crate onto this Plate to lock the Gate open!');
          }
        } else if (!this.latchedChannels[pr.channel]) {
          pr.mesh.userData.setState('off');
        }
      } else if (pr.type === 'resonator' && !pr.active && Math.hypot(dx, dz) < 1.4 && Math.abs(dy) < 1.3) {
        this._tryResonator(pr);
      } else if (pr.type === 'crown' && reach < 1.3) {
        pr.collected = true;
        pr.mesh.visible = false;
        this.progress.crowns[this.stageIndex] = 1;
        this.progress.skillPoints++;
        this.gainXp(120);
        p.hp = this.getMaxHp();
        this.audio.play('shard');
        this.spawnBurst(pr.x, pr.y, pr.z, '#ffc93c', 24);
        this.fx.burst(this.getElement(), pr.x, pr.y, pr.z, { size: 64 });
        this.spawnPopup(pr.x, pr.y + 1.0, pr.z, '+1 SKILL POINT ★', '#fff29e');
        this.showToast(`Sky Crown! Air course cleared: +1 Skill Point (${Object.keys(this.progress.crowns).length} of 6 found)`, 4200);
        this.saveGame();
      } else if (pr.type === 'cache' && reach < 1.35) {
        if (pr.ready) {
          pr.collected = true;
          pr.mesh.visible = false;
          this.progress.caches[this.stageIndex] = 1;
          this.progress.skillPoints++;
          this.gainXp(100);
          this.gainEnergy(40);
          this.audio.play('shard');
          this.spawnBurst(pr.x, pr.y + 0.6, pr.z, '#e6a8ff', 22);
          this.fx.burst(this.getElement(), pr.x, pr.y + 0.8, pr.z, { size: 64 });
          this.spawnPopup(pr.x, pr.y + 1.6, pr.z, '+1 SKILL POINT ★', '#fff29e');
          this.showToast(`Prism Cache opened! +1 Skill Point (${Object.keys(this.progress.caches).length} of 17 found)`, 4200);
          this.saveGame();
        } else if (pr.cooldown <= 0) {
          pr.cooldown = 3.5;
          this.showToast('A sealed Prism Cache. Wake the Element Bridge at its resonator to open it.');
        }
      } else if (pr.type === 'altar' && dist < 1.8 && !pr.active) {
        // A rest stop before the portal or the guardian: hearts and energy refilled, once a visit
        pr.active = true;
        const hurt = p.hp < this.getMaxHp();
        p.hp = this.getMaxHp();
        p.energy = this.getMaxEnergy();
        if (hurt) {
          this.audio.play('berry');
          this.spawnBurst(pr.x, pr.y + 1.4, pr.z, '#ff8cb0', 14);
          this.spawnPopup(pr.x, pr.y + 2.4, pr.z, '♥ RESTORED', '#ff8cb0');
        }
        if (this.hasAvailableEvolution()) this.showToast('Evolution Altar Resonating! Press [E] or tap Evolve!');
        else if (hurt) this.showToast('The altar restores your hearts and energy.');
      } else if (pr.type === 'portal' && dist < 1.85) {
        if (this.portalLockedByBoss) {
          if (pr.cooldown <= 0) {
            pr.cooldown = 2.0;
            this.showToast('Defeat the Guardian to unlock the Horizon Portal!');
          }
        } else {
          this.audio.play('portal');
          this.saveGame();
          const next = Math.min(LEVELS.length - 1, this.stageIndex + 1);
          this.loadStage(next, true);
          return;
        }
      }

      if (pr.cooldown > 0 && pr.type !== 'pylon') pr.cooldown -= dt;
    }
  }

  /** May this piercing shot strike this target now? Once a cast, or once every STORM_TICK. */
  _pierceHit(pr, target) {
    if (pr.hitSet) {
      if (pr.hitSet.has(target)) return false;
      pr.hitSet.add(target);
      return true;
    }
    if ((target.stormAt || 0) > this.time) return false;
    target.stormAt = this.time + CONST.STORM_TICK;
    return true;
  }

  _hitEnemy(e, dmg) {
    if (e.dead) return;
    e.hp -= dmg;
    e.flash = 0.18;
    this.audio.play('hitEnemy');
    const hitEl = this.getElement();
    this.fx.burst(hitEl, e.x, e.y + 0.6, e.z + 0.05, { size: 48, life: 0.26 });
    this.spawnBurst(e.x, e.y + 0.6, e.z, '#ffd452', 8, hitEl);
    this.spawnPopup(e.x, e.y + 1.2, e.z, `-${dmg}`, '#ffe566');

    if (e.hp <= 0) {
      e.dead = true;
      e.mesh.visible = false;
      e.shadow.visible = false;
      this.gainXp(45);
      this.gainEnergy(14);
      if ((this.progress.upgrades.fortune || 0) >= 4) {
        this.progress.dewdrops += 2;
      }
      this.spawnBurst(e.x, e.y + 0.6, e.z, '#ff85d4', 16);
      // An ember wisp goes out with a bang: get clear of where it fell
      if (e.kind === 'wisp_foe') this.spawnStrike(e.x, e.homeY, e.z, 1.3, 0.65, 'flame', '#ff7a45');

      // Volt Chain perk arcs to nearest living foe!
      if (this.hasPerk('volt_chain')) {
        let best = null;
        let bestD = 7.0;
        for (const o of this.enemies) {
          if (o.dead || o === e) continue;
          const d = Math.hypot(o.x - e.x, o.z - e.z);
          if (d < bestD) { bestD = d; best = o; }
        }
        if (best) this._hitEnemy(best, Math.ceil(dmg * 0.7));
      }
    }
  }

  /** Eases a hovering enemy toward Pipo while he is near its patch, on a leash from its home. */
  _drift(e, dt, sense, leash, speed) {
    const p = this.player;
    const near = Math.hypot(p.x - e.homeX, p.z - e.homeZ) < sense && Math.abs(p.y - e.homeY) < 3;
    let tx = near ? p.x - e.homeX : Math.sin(e.phase) * e.range * 0.5;
    let tz = near ? p.z - e.homeZ : Math.cos(e.phase * 0.7) * e.range * 0.4;
    const tl = Math.hypot(tx, tz);
    if (tl > leash) {
      tx *= leash / tl;
      tz *= leash / tl;
    }
    const gx = tx - e.ox;
    const gz = tz - e.oz;
    const gl = Math.hypot(gx, gz);
    if (gl > 0.001) {
      const step = Math.min(gl, (near ? speed : speed * 0.5) * dt);
      e.ox += (gx / gl) * step;
      e.oz += (gz / gl) * step;
    }
    e.x = e.homeX + e.ox;
    e.z = e.homeZ + e.oz;
    if (Math.abs(gx) > 0.05) e.faceX = gx > 0 ? 1 : -1;
  }

  _updateEnemies(dt) {
    const p = this.player;
    for (const e of this.enemies) {
      if (e.dead) continue;
      e.flash = Math.max(0, e.flash - dt);
      e.chill = Math.max(0, e.chill - dt);
      const slow = e.chill > 0 ? 0.55 : 1.0;

      e.phase += dt * (e.kind === 'hopper' ? 2.8 : 1.85) * slow;
      if (e.kind === 'jelly') {
        e.x = e.homeX + Math.cos(e.phase) * e.range;
        e.y = e.homeY + Math.sin(e.phase * 1.8) * 0.75;
        e.z = e.homeZ + Math.sin(e.phase) * (e.range * 0.65);
      } else if (e.kind === 'popper') {
        e.faceX = p.x >= e.x ? 1 : -1;
        e.shootCd -= dt * slow;
        const dP = Math.hypot(p.x - e.x, p.z - e.z);
        if (e.shootCd <= 0 && dP < 15.5) {
          e.shootCd = this.isHeroic() ? 1.5 : 2.05;
          const a = Math.atan2(p.x - e.x, p.z - e.z);
          this.spawnEnemyProjectile(e.x, e.y + 0.65, e.z, Math.sin(a) * 8.4, 0, Math.cos(a) * 8.4, '#c57dff', 0.3);
          this.audio.play('shoot');
        }
      } else if (e.kind === 'bumble') {
        // Sunpetal: bumbles after Pipo while he is near, slowly enough to walk away from
        this._drift(e, dt * slow, 6, e.range + 0.5, 2.4);
        e.y = e.homeY + 0.35 + Math.sin(e.phase * 3) * 0.15;
      } else if (e.kind === 'wisp_foe') {
        // Citadel: a fast ember that hunts Pipo, and bursts where it is put out
        this._drift(e, dt * slow, e.range + 5, e.range + 2, 4.2);
        e.y = e.homeY + 0.3 + Math.sin(e.phase * 4) * 0.12;
      } else if (e.kind === 'crystal_crab') {
        // Glacier: scuttles across the lane in quick bursts, pausing at each end
        e.x = e.homeX;
        e.z = e.homeZ + Math.max(-1, Math.min(1, Math.sin(e.phase * 1.3) * 2.6)) * e.range;
        e.faceX = p.x >= e.x ? 1 : -1;
      } else if (e.kind === 'golem_mini') {
        // Ruins: plods along, then stamps out a ring that has to be jumped
        e.shootCd -= dt * slow;
        if (e.state === 'windup') {
          e.timer -= dt;
          e.y = e.homeY + Math.sin((1 - Math.max(0, e.timer) / 0.55) * Math.PI) * 0.7;
          if (e.timer <= 0) {
            e.state = 'idle';
            e.y = e.homeY;
            this.audio.play('slam');
            this.screenShake = Math.max(this.screenShake, 0.18);
            this.spawnShockwave(e.x, e.homeY + 0.12, e.z, '#ffd452', 3.6, true, 'terra');
          }
        } else {
          e.walk += dt * 0.8 * slow;
          e.x = e.homeX + Math.sin(e.walk) * e.range;
          e.z = e.homeZ + Math.cos(e.walk * 0.7) * (e.range * 0.4);
          e.faceX = Math.cos(e.walk) >= 0 ? 1 : -1;
          if (e.shootCd <= 0 && Math.hypot(p.x - e.x, p.z - e.z) < 7 && Math.abs(p.y - e.homeY) < 3) {
            e.shootCd = this.isHeroic() ? 2.6 : 3.4;
            e.state = 'windup';
            e.timer = 0.55;
            this.spawnPopup(e.x, e.y + 1.5, e.z, '!', '#ffd452');
          }
        }
      } else if (e.kind === 'drone') {
        // Nimbus: hovers out of reach, then dives at the spot Pipo was standing on
        const hoverY = e.homeY + 2.3;
        e.timer -= dt * slow;
        if (e.state === 'lock') {
          e.x = e.sx + (Math.random() - 0.5) * 0.1;
          if (e.timer <= 0) { e.state = 'dive'; e.timer = 0.32; }
        } else if (e.state === 'dive') {
          const k = 1 - Math.max(0, e.timer) / 0.32;
          e.x = e.sx + (e.tx - e.sx) * k;
          e.z = e.sz + (e.tz - e.sz) * k;
          e.y = hoverY + (e.homeY - hoverY) * k;
          if (e.timer <= 0) {
            e.state = 'grounded';
            e.timer = 0.9;
            this.spawnBurst(e.x, e.homeY + 0.2, e.z, '#ffd452', 6);
          }
        } else if (e.state === 'grounded') {
          e.y = e.homeY;
          if (e.timer <= 0) { e.state = 'rise'; e.timer = 0.8; e.sx = e.x; e.sz = e.z; }
        } else if (e.state === 'rise') {
          const k = 1 - Math.max(0, e.timer) / 0.8;
          e.x = e.sx + (e.homeX - e.sx) * k;
          e.z = e.sz + (e.homeZ - e.sz) * k;
          e.y = e.homeY + (hoverY - e.homeY) * k;
          if (e.timer <= 0) { e.state = 'idle'; e.shootCd = 1.4; e.walk = 0; }
        } else {
          e.walk += dt * 1.5 * slow;
          e.x = e.homeX + Math.sin(e.walk) * e.range * 0.6;
          e.z = e.homeZ;
          e.y = hoverY + Math.sin(e.walk * 2.3) * 0.2;
          e.shootCd -= dt * slow;
          const ddx = p.x - e.homeX;
          const ddz = p.z - e.homeZ;
          const dl = Math.hypot(ddx, ddz);
          if (e.shootCd <= 0 && dl < e.range + 2.5 && Math.abs(p.y - e.homeY) < 2.5) {
            const cl = dl > e.range + 1 ? (e.range + 1) / dl : 1;
            e.state = 'lock';
            e.timer = 0.5;
            e.sx = e.x;
            e.sz = e.z;
            e.tx = e.homeX + ddx * cl;
            e.tz = e.homeZ + ddz * cl;
            this.fx.warn(null, e.tx, e.homeY + 0.06, e.tz, 0.9, { color: '#ffd452', life: 0.82 });
          }
        }
        e.faceX = p.x >= e.x ? 1 : -1;
      } else if (e.kind === 'moth') {
        // Moonbloom: flutters a figure of eight, shedding slow spores to weave between
        e.x = e.homeX + Math.sin(e.phase) * e.range;
        e.z = e.homeZ + Math.sin(e.phase * 2) * (e.range * 0.5);
        e.y = e.homeY + 1.0 + Math.sin(e.phase * 2.6) * 0.3;
        e.faceX = Math.cos(e.phase) >= 0 ? 1 : -1;
        e.shootCd -= dt * slow;
        if (e.shootCd <= 0 && Math.hypot(p.x - e.x, p.z - e.z) < 10) {
          e.shootCd = this.isHeroic() ? 2.4 : 3.2;
          for (let i = 0; i < 4; i++) {
            const a = e.phase + (i * Math.PI) / 2;
            this.spawnEnemyProjectile(e.x, e.homeY + 0.6, e.z, Math.sin(a) * 3.4, 0, Math.cos(a) * 3.4, '#5effc8', 0.28);
          }
          this.audio.play('shoot');
        }
      } else {
        e.x = e.homeX + Math.sin(e.phase) * e.range;
        e.z = e.homeZ + Math.cos(e.phase * 0.7) * (e.range * 0.5);
        if (e.kind === 'hopper') {
          e.y = e.homeY + Math.abs(Math.sin(e.phase * 2.2)) * 1.45;
        }
        e.faceX = Math.cos(e.phase) >= 0 ? 1 : -1;
      }
      if (e.kind === 'jelly') e.faceX = -Math.sin(e.phase) >= 0 ? 1 : -1;

      const riseSpeed = (e.y - e.mesh.position.y) / Math.max(dt, 0.001);
      e.mesh.position.set(e.x, e.y, e.z);
      e.shadow.position.set(e.x, e.homeY + 0.03, e.z);
      e.mesh.userData.update(this.time, e, -riseSpeed * PPU);

      // Player vs Enemy collision (Stomp, Armored Beetle check, Dash hit, or Damage!)
      const dx = p.x - e.x;
      const dz = p.z - e.z;
      const hd = Math.hypot(dx, dz);
      if (hd < 1.05 && Math.abs(p.y - e.y) < 1.1) {
        if (p.vy < -1.0 && p.y > e.y + 0.35) {
          const bounceBoost = this.hasPerk('bouncy_stomp') ? 1.18 : 1.0;
          p.vy = this.getJumpVel() * 0.92 * bounceBoost;
          p.jumpsLeft = this.getEvo().abilities.maxJumps || 1;
          if (e.kind === 'beetle') {
            this.audio.play('switch');
            this.spawnPopup(e.x, e.y + 1.2, e.z, 'ARMORED!', '#a6bce0');
            this._hitEnemy(e, 1);
          } else {
            this._hitEnemy(e, this.rollDamage(1.15));
          }
          if (this.hasPerk('siphon_spark')) this.gainEnergy(6);
          if ((this.progress.upgrades.spring || 0) >= 2 || this.hasPerk('bouncy_stomp')) {
            this.spawnShockwave(e.x, e.y + 0.2, e.z, '#ffd452', 2.8, false);
          }
        } else if (p.dashTimer > 0) {
          this._hitEnemy(e, this.rollDamage(1.4));
        } else {
          const nx = hd > 0.01 ? dx / hd : 1;
          const nz = hd > 0.01 ? dz / hd : 0;
          this.damagePlayer(1, nx * 8, nz * 8);
        }
      }
    }
  }

  _updateBoss(dt) {
    if (!this.boss) return;
    const p = this.player;

    // Trigger boss fight when Pipo enters arena!
    if (!this.boss.active && !this.boss.defeated) {
      const d = Math.hypot(p.x - this.boss.centerX, p.z - this.boss.centerZ);
      if (d < this.boss.arenaRadius + 1.2) {
        this.boss.active = true;
        this.audio.playMusic('boss');
        const dlg = getBossDialogue(this.boss.kind, 'start', this.progress.evoId, this.stageIndex);
        if (dlg) this.ui.startDialogue(dlg);
      }
    }

    this.boss.update(dt, this.time, this);

    if (this.boss.active && !this.boss.defeated) {
      const dx = p.x - this.boss.x;
      const dz = p.z - this.boss.z;
      const hd = Math.hypot(dx, dz);
      const hitR = this.boss.radius + CONST.PLAYER_RADIUS;
      if (hd < hitR && Math.abs(p.y - this.boss.y) < 1.65) {
        if (p.vy < -1.0 && p.y > this.boss.y + 0.6) {
          p.vy = this.getJumpVel() * 0.95;
          p.jumpsLeft = this.getEvo().abilities.maxJumps || 1;
          this.boss.takeDamage(this.rollDamage(1.2, true), this);
          if (this.hasPerk('siphon_spark')) this.gainEnergy(6);
        } else if (p.dashTimer > 0) {
          this.boss.takeDamage(this.rollDamage(1.35, true), this);
        } else if (this.boss.state !== 'stunned') {
          const nx = hd > 0.01 ? dx / hd : 1;
          const nz = hd > 0.01 ? dz / hd : 0;
          this.damagePlayer(1, nx * 9, nz * 9);
        }
      }
    }
  }

  onFinalBossPhase(phase) {
    const dlg = getFinalPhaseDialogue(phase, this.progress.evoId);
    if (dlg) this.ui.startDialogue(dlg);
  }

  onBossDefeated(boss) {
    this.portalLockedByBoss = false;
    if (!this.progress.bossShards[this.stageIndex]) {
      this.progress.bossShards[this.stageIndex] = 1;
      this.progress.shards += 3;
      this.progress.totalShards += 3;
      this.spawnPopup(boss.x, boss.y + 2.4, boss.z, '+3 SHARDS ★', '#e6a8ff');
    }
    this.gainXp(180);
    this.saveGame();

    if (boss.isFinal) {
      const dlg = getFinalPhaseDialogue(4, this.progress.evoId);
      this.ui.startDialogue(dlg, () => {
        this.mode = 'victory';
        this.ui.showVictory();
      });
    } else {
      const dlg = getBossDialogue(boss.kind, 'victory', this.progress.evoId, this.stageIndex);
      this.ui.startDialogue(dlg, () => {
        this.showToast('Portal Unlocked! +3 Royal Aether Shards!');
      });
    }
  }

  _updateProjectiles(dt) {
    const p = this.player;

    // Player projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      if (pr.gravity) pr.vy -= pr.gravity * dt;

      if (pr.homing) {
        let tx = null;
        let ty = null;
        let tz = null;
        let bestD = 14;
        if (this.boss && this.boss.active && !this.boss.defeated) {
          const d = Math.hypot(this.boss.x - pr.x, this.boss.z - pr.z);
          if (d < bestD) { bestD = d; tx = this.boss.x; ty = this.boss.y + 0.9; tz = this.boss.z; }
        }
        for (const e of this.enemies) {
          if (e.dead) continue;
          const d = Math.hypot(e.x - pr.x, e.z - pr.z);
          if (d < bestD) { bestD = d; tx = e.x; ty = e.y + 0.6; tz = e.z; }
        }
        if (tx !== null) {
          const spd = Math.hypot(pr.vx, pr.vz) || 12;
          const dx = tx - pr.x;
          const dy = ty - pr.y;
          const dz = tz - pr.z;
          const len = Math.hypot(dx, dy, dz) || 1;
          pr.vx += ((dx / len) * spd - pr.vx) * Math.min(1, dt * 6);
          pr.vy += ((dy / len) * spd - pr.vy) * Math.min(1, dt * 6);
          pr.vz += ((dz / len) * spd - pr.vz) * Math.min(1, dt * 6);
        }
      }

      if (pr.orbit) {
        const o = pr.orbit;
        const pl = this.player;
        o.t += dt;
        o.a += o.spin * dt;
        // Out fast, then breathing between 1.7 and 3.5 so the ring sweeps the ground around him
        const rad = Math.min(1, o.t / 0.25) * (2.6 - Math.sin(o.t * 3.1) * 0.9);
        pr.x = pl.x + Math.sin(o.a) * rad;
        pr.y = pl.y + 0.7;
        pr.z = pl.z + Math.cos(o.a) * rad;
        for (const ep of this.enemyProjectiles) {
          if (Math.hypot(ep.x - pr.x, ep.z - pr.z) < 1.0 && Math.abs(ep.y - pr.y) < 1.6) ep.life = 0;
        }
      } else {
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        pr.z += pr.vz * dt;
      }
      pr.mesh.position.set(pr.x, pr.y, pr.z);
      pr.trail -= dt;
      if (pr.trail <= 0) {
        pr.trail = 0.045;
        this.spawnBurst(pr.x, pr.y, pr.z, pr.color, 1, pr.el);
      }

      let hit = false;
      // Trigger switches / conduits / pylons!
      for (const wp of this.props) {
        if (pr.orbit) break;
        if (Math.hypot(wp.x - pr.x, wp.z - pr.z) < 1.2 && Math.abs(wp.y + 0.8 - pr.y) < 1.5) {
          if (wp.type === 'switch' || (wp.type === 'conduit' && pr.chargesConduit)) {
            this._activateProp(wp);
            hit = true;
          } else if (wp.type === 'pylon' && wp.cooldown <= 0) {
            this._activatePylon(wp);
            hit = true;
          }
        }
      }

      // Hit enemies
      for (const e of this.enemies) {
        if (e.dead) continue;
        if (Math.hypot(e.x - pr.x, e.z - pr.z) < pr.radius + 0.7 && Math.abs(e.y + 0.5 - pr.y) < (pr.orbit ? 2.4 : 1.2)) {
          if (pr.pierce && !this._pierceHit(pr, e)) continue;
          if (pr.chill) e.chill = 3.0;
          else if (pr.slow) e.chill = Math.max(e.chill, pr.slow);
          this._hitEnemy(e, pr.dmg);
          if (pr.pierce) continue;
          hit = true;
          break;
        }
      }

      // Hit boss
      if (!hit && this.boss && this.boss.active && !this.boss.defeated) {
        if (Math.hypot(this.boss.x - pr.x, this.boss.z - pr.z) < pr.radius + this.boss.radius && Math.abs(this.boss.y + 0.9 - pr.y) < (pr.orbit ? 2.6 : 1.8)) {
          if (!pr.pierce) {
            this.boss.takeDamage(pr.dmg, this);
            hit = true;
          } else if (this._pierceHit(pr, this.boss)) {
            this.boss.takeDamage(pr.dmg, this);
          }
        }
      }

      if (hit || pr.life <= 0) {
        this.fx.burst(pr.el, pr.x, pr.y, pr.z, { size: hit ? 64 : 48, life: hit ? 0.32 : 0.22 });
        if (hit && pr.splits) {
          for (const s of [-0.5, 0.5]) {
            const a = Math.atan2(pr.vx, pr.vz) + s;
            this.spawnPlayerProjectile(pr.x, pr.y, pr.z, Math.sin(a) * 11, 0, Math.cos(a) * 11, pr.color, Math.ceil(pr.dmg * 0.6), { life: 0.6 });
          }
        }
        this.vfxGroup.remove(pr.mesh);
        this.projectiles.splice(i, 1);
      }
    }

    // Enemy projectiles
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const ep = this.enemyProjectiles[i];
      ep.life -= dt;
      ep.x += ep.vx * dt;
      ep.y += ep.vy * dt;
      ep.z += ep.vz * dt;
      ep.mesh.position.set(ep.x, ep.y, ep.z);
      if (ep.shadow) this._updateDropShadow(ep.shadow, ep.x, ep.y, ep.z);
      if (ep.el) {
        ep.trail -= dt;
        if (ep.trail <= 0) {
          ep.trail = 0.07;
          this.spawnBurst(ep.x, ep.y, ep.z, ep.color, 1, ep.el);
        }
      }

      const d = Math.hypot(ep.x - p.x, ep.z - p.z);
      if (d < ep.radius + CONST.PLAYER_RADIUS && Math.abs(ep.y - (p.y + 0.55)) < 1.0) {
        if (p.aegisTimer > 0) {
          ep.life = 0;
          this.spawnPlayerProjectile(ep.x, ep.y, ep.z, -ep.vx * 1.3, 0, -ep.vz * 1.3, '#ffd452', this.rollDamage(1.3, true), { homing: true });
        } else {
          this.damagePlayer(1, ep.vx * 0.4, ep.vz * 0.4);
          ep.life = 0;
        }
      }

      if (ep.life <= 0) {
        this.vfxGroup.remove(ep.mesh);
        if (ep.shadow) this.vfxGroup.remove(ep.shadow);
        this.enemyProjectiles.splice(i, 1);
      }
    }
  }

  _updateVfx(dt) {
    const p = this.player;
    this.fx.update(dt, this.time);
    if (this.flashEl) {
      this.flashAmt = Math.max(0, this.flashAmt - dt * 1.8);
      this.flashEl.style.opacity = this.flashAmt.toFixed(2);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.vy -= pt.g * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      // Chunky 2px sparks that shrink to 1px before vanishing
      pt.mesh.scale.setScalar(pt.life / pt.maxLife > 0.4 ? 1 : 0.5);
      if (pt.life <= 0) {
        this.vfxGroup.remove(pt.mesh);
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      const prog = 1 - sw.life / sw.maxLife;
      sw.r = prog * sw.maxR;

      // Jumpable boss shockwave ring!
      if (sw.hurtsPlayer && !sw.hitPlayer) {
        const d = Math.hypot(p.x - sw.x, p.z - sw.z);
        if (Math.abs(d - sw.r) < 0.7 && Math.abs(p.y - sw.y) < 0.85) {
          sw.hitPlayer = true;
          this.damagePlayer(1);
        }
      }

      if (sw.life <= 0) this.shockwaves.splice(i, 1);
    }

    // Update screen-projected floating 3D popups
    const vw = this.mountEl.clientWidth || window.innerWidth;
    const vh = this.mountEl.clientHeight || window.innerHeight;
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.life -= dt;
      pop.y += pop.vy * dt;
      pop.vy *= 0.94;
      if (pop.life <= 0) {
        pop.el.remove();
        this.popups.splice(i, 1);
        continue;
      }
      this._projVec.set(pop.x, pop.y, pop.z).project(this.camera);
      if (this._projVec.z < 1) {
        const sx = (this._projVec.x * 0.5 + 0.5) * vw;
        const sy = (-this._projVec.y * 0.5 + 0.5) * vh;
        pop.el.style.left = `${sx.toFixed(1)}px`;
        pop.el.style.top = `${sy.toFixed(1)}px`;
        pop.el.style.opacity = `${Math.min(1, (pop.life / pop.maxLife) * 1.4).toFixed(2)}`;
      }
    }
  }

  _updateCamera(dt) {
    const p = this.player;
    // Lead a little in the direction of travel; follow depth only partly so the view stays calm
    let targetX = p.x + p.vx * 0.22;
    // Height follows the ground Pipo last stood on, so a normal jump leaves the view (and the
    // horizon behind it) perfectly still. It only moves for a real change of height.
    if (p.onGround) this.camFloorY = p.y;
    else if (p.y > this.camFloorY + 3.0) this.camFloorY = p.y - 3.0;
    else if (p.y < this.camFloorY - 2.5) this.camFloorY = p.y + 2.5;
    const floorY = this.seaY != null ? Math.max(this.camFloorY, this.seaY) : this.camFloorY;
    let targetY = floorY * 0.85 + 2.8;
    let targetZ = p.z * 0.6;

    // Frame the whole arena during a boss fight
    if (this.boss && this.boss.active && !this.boss.defeated) {
      targetX = p.x * 0.5 + this.boss.centerX * 0.5;
      targetY = this.boss.floorY + 2.4;
      targetZ = this.boss.centerZ * 0.7 + p.z * 0.15;
    }

    const kx = 1 - Math.exp(-dt * 7);
    const ky = 1 - Math.exp(-dt * 3.2);
    this.camLook.x += (targetX - this.camLook.x) * kx;
    this.camLook.y += (targetY - this.camLook.y) * ky;
    this.camLook.z += (targetZ - this.camLook.z) * ky;

    this.screenShake = Math.max(0, this.screenShake - dt * 1.4);
  }
}
