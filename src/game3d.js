import * as THREE from 'three';
import { CONST } from './constants.js';
import { EVOLUTIONS, UPGRADES, xpForLevel } from './evolutions.js';
import { LEVELS } from './levels3d.js';
import { buildBlobCharacter, buildEnemyModel, buildPropModel, createDropShadow } from './models3d.js';
import { getBiomeTopTexture, getBiomeSideTexture, getSpecialBlockTexture } from './textures3d.js';
import { buildWhimsicalIsland, buildLandmarkProp, buildBiomeWorldBackdrop, makeRoundedSlab } from './scenery3d.js';
import { getBasicMat, getStdMat, disposeGroup } from './gpuPool.js';
import { Boss3D } from './boss3d.js';
import { getStageIntroDialogue, getBossDialogue, getFinalPhaseDialogue } from './story.js';

const PARTICLE_GEO = new THREE.SphereGeometry(0.14, 6, 6);
PARTICLE_GEO.userData.shared = true;
const RING_GEO = new THREE.RingGeometry(0.75, 1.0, 28);
RING_GEO.userData.shared = true;
const PROJ_PLAYER_GEO = new THREE.OctahedronGeometry(0.32, 0);
PROJ_PLAYER_GEO.userData.shared = true;
const PROJ_ENEMY_GEO = new THREE.SphereGeometry(0.34, 10, 8);
PROJ_ENEMY_GEO.userData.shared = true;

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
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    mountEl.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(48, 16 / 9, 0.2, 220);

    // Lighting
    this.hemiLight = new THREE.HemisphereLight('#b5e4ff', '#31446b', 1.15);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#fff7dc', 1.45);
    this.sunLight.position.set(16, 28, 18);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 90;
    const sc = 24;
    this.sunLight.shadow.camera.left = -sc;
    this.sunLight.shadow.camera.right = sc;
    this.sunLight.shadow.camera.top = sc;
    this.sunLight.shadow.camera.bottom = -sc;
    this.sunLight.shadow.bias = -0.001;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Warm studio rim-fill light so shadows on Pipo & islands stay soft, luminous, and toy-like!
    this.rimLight = new THREE.DirectionalLight('#ffd6f0', 0.55);
    this.rimLight.position.set(-18, 12, -16);
    this.scene.add(this.rimLight);

    // Floating 3D-projected popup layer (+Dew, +Shard, DMG, CRIT!, LEVEL UP!)
    this.popupLayer = document.getElementById('popup-layer');
    this.popups = [];
    this._projVec = new THREE.Vector3();
    this.footstepCd = 0;

    // Sky Dome Gradient
    this.skyUniforms = {
      topColor: { value: new THREE.Color('#1c569e') },
      midColor: { value: new THREE.Color('#4da6e8') },
      botColor: { value: new THREE.Color('#b6f2ff') },
    };
    const skyGeo = new THREE.SphereGeometry(140, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: this.skyUniforms,
      vertexShader: `
        varying vec3 vPos;
        void main() {
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 botColor;
        varying vec3 vPos;
        void main() {
          float h = normalize(vPos).y;
          vec3 col = h >= 0.0
            ? mix(midColor, topColor, pow(clamp(h, 0.0, 1.0), 0.72))
            : mix(midColor, botColor, clamp(-h * 2.2, 0.0, 1.0));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.skyMesh = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyMesh);

    // World Containers
    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);
    this.vfxGroup = new THREE.Group();
    this.scene.add(this.vfxGroup);

    // Runtime stage entities
    this.blocks = [];
    this.props = [];
    this.crates = [];
    this.enemies = [];
    this.projectiles = [];
    this.enemyProjectiles = [];
    this.particles = [];
    this.shockwaves = [];
    this.clouds = [];
    this.ambientMotes = [];
    this.animatedScenery = [];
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

    // Camera state
    this.camPos = new THREE.Vector3(0, 9, 13);
    this.camLook = new THREE.Vector3(0, 1, 0);
    this.camYaw = 0; // Gentle auto-camera yaw (0 = looking from +Z toward -Z, course flows +X!)
    this.screenShake = 0;

    // Player runtime state & 3D Rig
    this.player = this._createPlayerState(0, 1, 0);
    this.playerRig = null;
    this.playerShadow = createDropShadow(CONST.PLAYER_RADIUS, '#4de8ff');
    this.scene.add(this.playerShadow);
    this.aegisMesh = null;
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
    const aspect = w / Math.max(1, h);
    const maxDpr = this.quality === 'eco' ? 1.2 : this.quality === 'high' ? 2.0 : (Math.min(w, h) < 760 ? 1.5 : 2.0);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    this.renderer.setSize(w, h, false);
    this.renderer.shadowMap.enabled = this.quality !== 'eco';
    // Portrait-adaptive FOV: widens smoothly on narrow phone screens so horizontal platforming stays generous!
    this.camera.fov = aspect < 1 ? Math.min(64, 48 + (1 - aspect) * 32) : 48;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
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
    if (a.tempestBlades) return 'BLADES';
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
    this.spawnBurst(this.player.x, this.player.y + 0.8, this.player.z, target.accent, 28);
    this.spawnShockwave(this.player.x, this.player.y + 0.2, this.player.z, target.body, 4.5, false);
    this.showToast(`Evolved into ${target.name}! Check Tier Perks & Rival Vex!`);
    this.saveGame();
    return true;
  }

  buyUpgrade(upgId) {
    const u = UPGRADES.find((x) => x.id === upgId);
    if (!u || this.progress.skillPoints <= 0) return false;
    const rank = this.progress.upgrades[upgId] || 0;
    if (rank >= u.maxRank) return false;
    this.progress.skillPoints -= 1;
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
    }
    const evo = this.getEvo();
    this.playerRig = buildBlobCharacter(evo, false, 1.0);
    this.playerRig.root.position.set(this.player.x, this.player.y, this.player.z);
    this.scene.add(this.playerRig.root);

    // Optional Aegis Shield dome
    const aegisMat = new THREE.MeshBasicMaterial({
      color: evo.accent || '#78f5ff',
      wireframe: true,
      transparent: true,
      opacity: 0.45,
    });
    this.aegisMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 1), aegisMat);
    this.aegisMesh.position.y = 0.55;
    this.aegisMesh.visible = false;
    this.playerRig.root.add(this.aegisMesh);

    if (this.playerShadow?.userData?.ringMat) {
      this.playerShadow.userData.ringMat.color.set(evo.body || '#4de8ff');
    }
  }

  _clearWorld() {
    disposeGroup(this.worldGroup);
    disposeGroup(this.vfxGroup);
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
    this.particles = [];
    this.shockwaves = [];
    this.clouds = [];
    this.ambientMotes = [];
    this.animatedScenery = [];
  }

  _applyBiomeAtmosphere(biomeKey, stageBlocks = []) {
    this.currentBiomeKey = biomeKey;
    const b = CONST.BIOMES[biomeKey] || CONST.BIOMES.sunpetal;
    this.skyUniforms.topColor.value.set(b.skyTop);
    this.skyUniforms.midColor.value.set(b.skyMid);
    this.skyUniforms.botColor.value.set(b.skyBot);
    // Soft horizon mist blends distant instanced trees seamlessly into the 2048px painted panorama!
    this.scene.fog = new THREE.FogExp2(b.fogColor, 0.0085);
    this.hemiLight.color.set(b.ambientColor);
    this.sunLight.color.set(b.sunColor);

    // LUSH GROUND-LEVEL LIVING BIOME + 2048px HAND-PAINTED STORYBOOK PANORAMA BACKDROP!
    this.worldGroup.add(buildBiomeWorldBackdrop(biomeKey, b, this.animatedScenery, stageBlocks));

    // Plush low mist/clouds hovering softly in Nimbus Archipelago (the sky-cloud realm!)
    if (biomeKey === 'nimbus') {
      const cloudMat = new THREE.MeshStandardMaterial({
        color: b.skyBot,
        emissive: b.skyMid,
        emissiveIntensity: 0.18,
        roughness: 0.9,
        transparent: true,
        opacity: 0.85,
      });
      const puffGeo = new THREE.SphereGeometry(2.6, 10, 8);
      for (let i = 0; i < 20; i++) {
        const cg = new THREE.Group();
        for (let p = 0; p < 3; p++) {
          const m = new THREE.Mesh(puffGeo, cloudMat);
          m.scale.set(1.4 - p * 0.2, 0.55, 1.15);
          m.position.set((p - 1) * 2.2, p === 1 ? 0.5 : 0, (p % 2) * 0.6);
          cg.add(m);
        }
        cg.position.set(-16 + i * 6.8 + (Math.random() - 0.5) * 4, -6.5 - Math.random() * 3.0, -24 + Math.random() * 44);
        this.worldGroup.add(cg);
        this.clouds.push({ mesh: cg, baseX: cg.position.x, speed: 0.4 + Math.random() * 0.5 });
      }
    }

    // Floating Biome Ambient Sparkles (sun-pollen / snow / fireflies / embers!)
    const moteMat = new THREE.MeshBasicMaterial({ color: b.particles || '#ffe77a', transparent: true, opacity: 0.78 });
    const moteGeo = new THREE.OctahedronGeometry(0.11, 0);
    for (let i = 0; i < 36; i++) {
      const m = new THREE.Mesh(moteGeo, moteMat);
      const bx = -8 + Math.random() * 72;
      const by = 0.8 + Math.random() * 9.5;
      const bz = -12 + Math.random() * 24;
      m.position.set(bx, by, bz);
      this.worldGroup.add(m);
      this.ambientMotes.push({
        mesh: m,
        bx, by, bz,
        phase: Math.random() * Math.PI * 2,
        fall: biomeKey === 'glacier',
        rise: biomeKey === 'citadel' || biomeKey === 'summit',
      });
    }
  }

  _buildTitleDiorama() {
    this._clearWorld();
    const b = CONST.BIOMES.sunpetal;
    const dioramaBlocks = [
      { x: 0, y: -1.4, z: 0, w: 9.5, h: 2.8, d: 9.0, kind: 'island' },
    ];
    this._applyBiomeAtmosphere('sunpetal', dioramaBlocks);
    this._addBlock(dioramaBlocks[0], b);

    const titleMarks = [
      { kind: 'windmill', x: -3.4, y: 0, z: -2.8, rotY: 0.4 },
      { kind: 'butterfly', x: -1.6, y: 1.6, z: 1.2, color: '#ff9ce6' },
      { kind: 'butterfly', x: 2.0, y: 1.9, z: -0.6, color: '#ffe55c' },
      { kind: 'signpost', x: -2.6, y: 0, z: 2.2, rotY: 0.4 },
    ];
    for (const lm of titleMarks) {
      this.worldGroup.add(buildLandmarkProp(lm, b, this.animatedScenery));
    }

    const altar = buildPropModel('altar');
    altar.position.set(2.9, 0, -2.0);
    this.worldGroup.add(altar);
    const shard = buildPropModel('shard');
    shard.position.set(-1.6, 1.4, -2.2);
    this.worldGroup.add(shard);
    const bounce = buildPropModel('bounce');
    bounce.position.set(2.8, 0, 2.0);
    this.worldGroup.add(bounce);

    this.player.x = 0;
    this.player.y = 0;
    this.player.z = 0.7;
    this.player.yaw = 0.25;
    this.playerRig.root.position.set(0, 0, 0.7);
    this.playerShadow.position.set(0, 0.04, 0.7);
    this.audio.playMusic('title');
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
    const lvl = LEVELS[index] || LEVELS[0];
    this.stageIndex = lvl.id;
    this.progress.maxUnlockedStage = Math.max(this.progress.maxUnlockedStage, this.stageIndex);
    this.voidY = lvl.voidY ?? -10;

    this._clearWorld();
    const biome = CONST.BIOMES[lvl.biome] || CONST.BIOMES.sunpetal;
    this._applyBiomeAtmosphere(lvl.biome, lvl.blocks);

    // Determine whether this stage is a continuous Ground-Level Biome or a Sky-Island Biome!
    this.isGroundBiome = (lvl.biome === 'sunpetal' || lvl.biome === 'sunken' || lvl.biome === 'glacier' || lvl.biome === 'moonbloom');
    // Compute gentle natural forest clearing bounds for Ground-Level Biomes
    let minX = -6, maxX = 60, minZ = -8.5, maxZ = 8.5;
    for (const b of lvl.blocks) {
      if (b.kind === 'solid_wall') continue;
      minX = Math.min(minX, b.x - b.w / 2 - 2.5);
      maxX = Math.max(maxX, b.x + b.w / 2 + 2.5);
      minZ = Math.min(minZ, b.z - b.d / 2 - 1.5);
      maxZ = Math.max(maxZ, b.z + b.d / 2 + 1.5);
    }
    this.groundBounds = { minX, maxX, minZ, maxZ };

    // Build all 3D blocks/islands/gates
    for (const bCfg of lvl.blocks) {
      this._addBlock(bCfg, biome);
    }

    // Build handcrafted architectural Landmarks (arches, waterfalls, windmills, signposts, butterflies!)
    if (lvl.landmarks) {
      for (const lm of lvl.landmarks) {
        this.worldGroup.add(buildLandmarkProp(lm, biome, this.animatedScenery));
      }
    }
    // Always add a few cheerful biome butterflies/fireflies fluttering around the course!
    if (lvl.biome === 'sunpetal' || lvl.biome === 'moonbloom' || lvl.biome === 'nimbus') {
      const bfCols = lvl.biome === 'moonbloom' ? ['#5effc8', '#ff8cd9'] : ['#ffe55c', '#ff9ce6', '#78f5ff'];
      for (let i = 0; i < 4; i++) {
        this.worldGroup.add(buildLandmarkProp({
          kind: 'butterfly',
          x: 4 + i * 12,
          y: 2.6 + (i % 2) * 1.1,
          z: (i % 2 === 0 ? -2.2 : 2.2),
          color: bfCols[i % bfCols.length],
        }, biome, this.animatedScenery));
      }
    }

    // Build entities
    this.channels = { a: false, b: false };
    this.latchedChannels = { a: false, b: false };
    this.relicsTotal = 0;
    this.relicsGot = 0;
    this.portalLockedByBoss = false;
    this.reviveUsed = false;
    this.dewStreak = 0;

    for (const eCfg of lvl.entities) {
      if (eCfg.type === 'enemy') {
        const mesh = buildEnemyModel(eCfg.kind);
        const shadow = createDropShadow(0.55, '#ff6b98');
        mesh.position.set(eCfg.x, eCfg.y, eCfg.z);
        shadow.position.set(eCfg.x, eCfg.y + 0.03, eCfg.z);
        this.worldGroup.add(mesh);
        this.worldGroup.add(shadow);
        const hpBase = eCfg.kind === 'beetle' ? 10 : eCfg.kind === 'popper' ? 6 : 5;
        this.enemies.push({
          kind: eCfg.kind,
          mesh, shadow,
          homeX: eCfg.x, homeY: eCfg.y, homeZ: eCfg.z,
          x: eCfg.x, y: eCfg.y, z: eCfg.z,
          vx: 0, vy: 0, vz: 0,
          range: eCfg.range || 2.4,
          phase: Math.random() * Math.PI * 2,
          hp: Math.round((hpBase + Math.floor(this.stageIndex * 0.45)) * (this.isHeroic() ? 1.3 : 1)),
          flash: 0, chill: 0, shootCd: 1.5 + Math.random(),
          dead: false,
        });
      } else if (eCfg.type === 'crate') {
        const mesh = buildPropModel('crate');
        mesh.position.set(eCfg.x, eCfg.y, eCfg.z);
        this.worldGroup.add(mesh);
        this.crates.push({
          mesh,
          homeX: eCfg.x, homeY: eCfg.y, homeZ: eCfg.z,
          x: eCfg.x, y: eCfg.y, z: eCfg.z,
          vx: 0, vy: 0, vz: 0,
          half: 0.625,
        });
      } else {
        const mesh = buildPropModel(eCfg.type, biome.groundAccent);
        mesh.position.set(eCfg.x, eCfg.y, eCfg.z);
        // Orient Boost Rings along launch trajectory & End-of-Level Portals perpendicular to the incoming trail!
        if (eCfg.type === 'boost_ring') {
          const bvx = eCfg.vx ?? 12;
          const bvy = eCfg.vy ?? 8.5;
          const bvz = eCfg.vz ?? 0;
          const hSpeed = Math.hypot(bvx, bvz) || 1;
          mesh.rotation.order = 'YXZ';
          mesh.rotation.y = Math.atan2(bvx, bvz);
          mesh.rotation.x = -Math.atan2(bvy * 0.25, hSpeed);
        } else if (eCfg.type === 'portal') {
          mesh.rotation.y = eCfg.rotY ?? Math.PI / 2;
        }
        this.worldGroup.add(mesh);
        if (eCfg.type === 'relic') this.relicsTotal++;
        if (eCfg.type === 'portal' && eCfg.lockedByBoss) this.portalLockedByBoss = true;
        this.props.push({
          ...eCfg,
          mesh,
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
    this.camYaw = 0;
    this.camPos.set(sx - 2, sy + 9, sz + 13);
    this.camLook.set(sx, sy + 1, sz);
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
        if (lvl.hint) this.ui.showToast(lvl.hint, 4500);
        if (this.stageIndex === 17 && this.boss) {
          this.boss.active = true;
          this.audio.playMusic('boss');
        }
      });
    } else {
      if (lvl.hint) this.ui.showToast(lvl.hint, 4000);
      if (this.stageIndex === 17 && this.boss) {
        this.boss.active = true;
        this.audio.playMusic('boss');
      }
    }
  }

  _addBlock(cfg, biome) {
    let group = new THREE.Group();
    const { x, y, z, w, h, d, kind } = cfg;

    if (kind === 'island' || kind === 'ice') {
      // Organic Kirby / Mario 3D World–style rounded beveled floating island!
      group = buildWhimsicalIsland(cfg, this.currentBiomeKey, biome, this.animatedScenery);
    } else if (kind === 'platform' || kind === 'moving') {
      const sideTex = getBiomeTopTexture(this.currentBiomeKey, biome, 3.4, 3.4);
      const mat = new THREE.MeshStandardMaterial({
        map: sideTex,
        color: biome.platformColor,
        roughness: 0.35,
        metalness: 0.08,
      });
      const rCorner = Math.min(0.75, Math.min(w, d) * 0.24);
      const mesh = new THREE.Mesh(makeRoundedSlab(w, h, d, rCorner, 0.12), mat);
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      group.add(mesh);
      // Warm rim underside on floating platforms & golden trim on moving sky-rafts!
      const rim = new THREE.Mesh(
        makeRoundedSlab(w * 0.92, 0.24, d * 0.92, rCorner * 0.85, 0.06),
        new THREE.MeshStandardMaterial({
          color: kind === 'moving' ? '#ffd452' : biome.groundSide,
          emissive: kind === 'moving' ? '#b57b10' : '#000000',
          emissiveIntensity: kind === 'moving' ? 0.45 : 0,
          roughness: 0.55,
        })
      );
      rim.position.y = -h / 2 - 0.08;
      group.add(rim);

      // Grounded wooden/stone support stilts under static elevated platforms (only down to y = 0!)
      if (kind === 'platform' && (this.currentBiomeKey === 'sunpetal' || this.currentBiomeKey === 'sunken' || this.currentBiomeKey === 'glacier' || this.currentBiomeKey === 'moonbloom')) {
        const postH = Math.max(1.2, (y + h / 2) + 0.4);
        const postMat = new THREE.MeshStandardMaterial({ color: biome.groundSide, roughness: 0.78 });
        const postGeo = new THREE.CylinderGeometry(0.22, 0.28, postH, 8);
        const insetX = Math.max(0.4, w * 0.34);
        const insetZ = Math.max(0.4, d * 0.34);
        for (const [px, pz] of [[-insetX, -insetZ], [insetX, -insetZ], [-insetX, insetZ], [insetX, insetZ]]) {
          const post = new THREE.Mesh(postGeo, postMat);
          post.position.set(px, -postH / 2 - h / 2 + 0.15, pz);
          group.add(post);
        }
      }
    } else if (kind === 'crumble') {
      const mat = new THREE.MeshStandardMaterial({
        map: getSpecialBlockTexture('crumble'),
        emissive: '#6e3d10',
        emissiveIntensity: 0.15,
        roughness: 0.62,
      });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.receiveShadow = true;
      group.add(mesh);
    } else if (kind === 'hazard') {
      const mat = new THREE.MeshStandardMaterial({
        map: getSpecialBlockTexture('hazard'),
        color: biome.hazardColor,
        emissive: biome.hazardEmissive,
        emissiveIntensity: 0.72,
        roughness: 0.15,
        transparent: true,
        opacity: 0.88,
      });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      group.add(mesh);
    } else if (kind === 'cracked') {
      const mat = new THREE.MeshStandardMaterial({
        map: getSpecialBlockTexture('cracked'),
        emissive: '#ff8533',
        emissiveIntensity: 0.25,
        roughness: 0.7,
      });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      mesh.castShadow = true;
      group.add(mesh);
    } else if (kind === 'phantom') {
      const mat = new THREE.MeshStandardMaterial({
        map: getSpecialBlockTexture('phantom'),
        emissive: '#7832d9',
        emissiveIntensity: 0.62,
        transparent: true,
        opacity: 0.52,
        roughness: 0.15,
      });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      group.add(mesh);
    } else if (kind === 'solid_wall') {
      // Solid natural stone / temple / glacier barrier wall flanking puzzle gates so gates cannot be walked around!
      const wallTex = getBiomeSideTexture(this.currentBiomeKey, biome, Math.max(1, d * 0.45), Math.max(1, h * 0.45));
      const mat = new THREE.MeshStandardMaterial({
        map: wallTex,
        color: '#ffffff',
        roughness: 0.72,
      });
      const mesh = new THREE.Mesh(makeRoundedSlab(w, h, d, Math.min(0.42, Math.min(w, d) * 0.35), 0.08), mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      const cap = new THREE.Mesh(
        makeRoundedSlab(w + 0.16, 0.3, d + 0.16, Math.min(0.42, Math.min(w, d) * 0.35), 0.06),
        new THREE.MeshStandardMaterial({ color: biome.groundTop, roughness: 0.55 })
      );
      cap.position.y = h / 2 - 0.1;
      group.add(cap);
    } else if (kind.startsWith('gate_')) {
      const col = kind === 'gate_key' ? '#ffd452' : kind === 'gate_b' ? '#ff6b98' : '#4de8ff';
      const mat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.65,
        transparent: true,
        opacity: 0.72,
        roughness: 0.15,
      });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      group.add(mesh);
      // Glowing rune bars across the gate face so it reads instantly as a locked puzzle barrier!
      const barMat = new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: col,
        emissiveIntensity: 0.9,
        roughness: 0.2,
      });
      const barGeo = new THREE.BoxGeometry(w + 0.12, 0.14, d + 0.04);
      for (const frac of [-0.26, 0, 0.26]) {
        const bar = new THREE.Mesh(barGeo, barMat);
        bar.position.y = h * frac;
        group.add(bar);
      }
    }

    group.position.set(x, y, z);
    this.worldGroup.add(group);

    this.blocks.push({
      ...cfg,
      mesh: group,
      baseX: x, baseY: y, baseZ: z,
      curX: x, curY: y, curZ: z,
      prevX: x, prevY: y, prevZ: z,
      moveT: 0,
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
      this.ui.el.btnToggleMutePause.textContent = m ? 'Audio: OFF [M]' : 'Audio: ON [M]';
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

  showToast(text, ms = 3200) {
    this.ui.showToast(text, ms);
  }

  // ===== VFX & PROJECTILES =====
  spawnPopup(x, y, z, text, color = '#ffe875') {
    if (!this.popupLayer) return;
    const el = document.createElement('div');
    el.className = 'world-popup';
    el.textContent = text;
    el.style.color = color;
    this.popupLayer.appendChild(el);
    this.popups.push({ el, x, y, z, vy: 2.0, life: 0.85, maxLife: 0.85 });
  }

  spawnBurst(x, y, z, color = '#4de8ff', count = 12) {
    const mat = getBasicMat(color);
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(PARTICLE_GEO, mat);
      mesh.position.set(x, y, z);
      const a = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 5.2;
      this.vfxGroup.add(mesh);
      this.particles.push({
        mesh,
        vx: Math.cos(a) * spd,
        vy: 2.5 + Math.random() * 5.5,
        vz: Math.sin(a) * spd,
        life: 0.35 + Math.random() * 0.3,
        maxLife: 0.65,
      });
    }
  }

  spawnShockwave(x, y, z, color, maxRadius, hurtsPlayer = false) {
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(RING_GEO, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(0.3);
    this.vfxGroup.add(mesh);
    this.shockwaves.push({
      mesh, x, y, z,
      r: 0.3,
      maxR: maxRadius,
      hurtsPlayer,
      hitPlayer: false,
      life: 0.48,
      maxLife: 0.48,
    });
  }

  spawnPlayerProjectile(x, y, z, vx, vy, vz, color, dmg, opts = {}) {
    const mesh = new THREE.Mesh(PROJ_PLAYER_GEO, getStdMat(color, 0.15, 0.1, color, 0.85));
    const s = (opts.radius || 0.32) / 0.32;
    mesh.scale.setScalar(s);
    mesh.position.set(x, y, z);
    this.vfxGroup.add(mesh);
    this.projectiles.push({
      mesh, x, y, z, vx, vy, vz, color, dmg,
      radius: opts.radius || 0.35,
      life: opts.life || 1.6,
      homing: !!opts.homing,
      gravity: opts.gravity || 0,
      chill: !!opts.chill || this.hasPerk('frostbite_chill'),
      chargesConduit: !!opts.chargesConduit,
      splits: !!opts.splits,
    });
  }

  spawnEnemyProjectile(x, y, z, vx, vy, vz, color, radius = 0.34) {
    const mesh = new THREE.Mesh(PROJ_ENEMY_GEO, getStdMat(color, 0.15, 0.1, color, 0.85));
    mesh.scale.setScalar(radius / 0.34);
    mesh.position.set(x, y, z);
    this.vfxGroup.add(mesh);
    this.enemyProjectiles.push({ mesh, x, y, z, vx, vy, vz, color, radius, life: 2.8 });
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
        this._respawnAtCheckpoint();
      }
    }
  }

  _respawnAtCheckpoint() {
    const cp = this.checkpointPos || { x: 0, y: 1, z: 0 };
    this.player.x = cp.x;
    this.player.y = cp.y + 0.8;
    this.player.z = cp.z;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.vz = 0;
    this.player.hp = this.getMaxHp();
    this.player.energy = this.getMaxEnergy();
    this.player.invuln = 1.5;
    this.showToast('Respawned at Checkpoint!');
  }

  // ===== MAIN UPDATE LOOP =====
  update(dt) {
    const clampedDt = Math.min(dt, 0.05);
    this.time += clampedDt;

    // Drift background clouds & biome ambient sparkles!
    for (const c of this.clouds) {
      c.mesh.position.x = c.baseX + Math.sin(this.time * 0.12 * c.speed) * 4.5;
    }
    for (const m of this.ambientMotes) {
      m.mesh.rotation.y += clampedDt * 2.1;
      if (m.fall) {
        m.by -= clampedDt * 1.4;
        if (m.by < -1) m.by = 10.5;
        m.mesh.position.set(m.bx + Math.sin(this.time + m.phase) * 0.8, m.by, m.bz);
      } else if (m.rise) {
        m.by += clampedDt * 1.1;
        if (m.by > 11) m.by = 0.2;
        m.mesh.position.set(m.bx + Math.cos(this.time + m.phase) * 0.6, m.by, m.bz);
      } else {
        m.mesh.position.set(
          m.bx + Math.sin(this.time * 0.7 + m.phase) * 1.1,
          m.by + Math.cos(this.time * 1.1 + m.phase) * 0.55,
          m.bz + Math.sin(this.time * 0.5 + m.phase) * 0.7
        );
      }
    }

    // Animate whimsical scenery (swaying trees, spinning windmills, waterfall mist, fluttering butterflies!)
    for (const anim of this.animatedScenery) {
      if (anim.type === 'sway') {
        anim.mesh.rotation.z = Math.sin(this.time * 1.4 + anim.phase) * 0.045;
      } else if (anim.type === 'spinZ') {
        anim.mesh.rotation.z -= clampedDt * (anim.speed || 1.1);
      } else if (anim.type === 'waterfall') {
        anim.mesh.scale.setScalar(0.92 + Math.sin(this.time * 5.2 + anim.phase) * 0.12);
        anim.sheet.material.opacity = 0.74 + Math.sin(this.time * 8 + anim.phase) * 0.08;
        if (anim.tex) anim.tex.offset.y += clampedDt * 1.45;
      } else if (anim.type === 'cloudDrift') {
        anim.mesh.position.x = anim.baseX + Math.sin(this.time * 0.14 * anim.speed) * 5.0;
      } else if (anim.type === 'butterfly') {
        const a = this.time * 1.1 + anim.phase;
        const flap = Math.sin(this.time * 16 + anim.phase) * 0.85;
        anim.lw.rotation.y = flap;
        anim.rw.rotation.y = -flap;
        anim.mesh.position.set(
          Math.cos(a) * 1.3,
          Math.sin(a * 2.1) * 0.45,
          Math.sin(a * 0.8) * 1.1
        );
        anim.mesh.rotation.y = -a;
      }
    }

    if (this.mode === 'title') {
      this.playerRig.updateAnim(clampedDt, this.time, 1, 1, 0, false);
      const a = this.time * 0.28;
      this.camera.position.set(Math.sin(a) * 9.5, 4.1 + Math.sin(this.time * 0.7) * 0.35, Math.cos(a) * 9.5);
      this.camera.lookAt(0, -0.4, 0);
      this.renderer.render(this.scene, this.camera);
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
      this._updateProjectiles(clampedDt);
      this._updateVfx(clampedDt);
      this._updateCamera(clampedDt);
      this.ui.updateHud();
    } else {
      // Gentle idle animation during dialogue/modal
      this.playerRig.updateAnim(clampedDt, this.time, 1, 1, 0, false);
      this._updateVfx(clampedDt);
    }

    this.input.endFrame();
    this.renderer.render(this.scene, this.camera);
  }

  _updateBlocks(dt) {
    const featherfoot = (this.progress.upgrades.spring || 0) >= 4 ? 1.5 : 1.0;

    for (const b of this.blocks) {
      b.prevX = b.curX;
      b.prevY = b.curY;
      b.prevZ = b.curZ;

      if (b.kind === 'moving') {
        b.moveT += dt * (b.speed || 2.2) * 0.45;
        const s = (Math.sin(b.moveT) + 1) * 0.5;
        b.curX = b.baseX + (b.dx || 0) * s;
        b.curY = b.baseY + (b.dy || 0) * s;
        b.curZ = b.baseZ + (b.dz || 0) * s;
        b.mesh.position.set(b.curX, b.curY, b.curZ);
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
  }

  _isBlockSolid(b, ignorePhantom = false) {
    if (b.broken || b.open) return false;
    if (b.kind === 'hazard') return false;
    if (b.kind === 'crumble' && b.crumbleState === 'gone') return false;
    if (b.kind === 'phantom' && ignorePhantom) return false;
    return true;
  }

  _updatePlayer(dt) {
    const p = this.player;
    const evo = this.getEvo();
    const ab = evo.abilities;

    p.invuln = Math.max(0, p.invuln - dt);
    p.flash = Math.max(0, p.flash - dt);
    p.pulseCd = Math.max(0, p.pulseCd - dt);
    p.powerCd = Math.max(0, p.powerCd - dt);
    p.apexCd = Math.max(0, p.apexCd - dt);
    p.coyote = Math.max(0, p.coyote - dt);
    p.jumpBuf = Math.max(0, p.jumpBuf - dt);
    p.phaseTimer = Math.max(0, p.phaseTimer - dt);
    p.aegisTimer = Math.max(0, p.aegisTimer - dt);
    p.poiseCd = Math.max(0, p.poiseCd - dt);

    // Passive Regen on Tier 3+ forms
    if (ab.regen && p.hp < this.getMaxHp()) {
      p.regenTimer += dt;
      if (p.regenTimer >= 18) {
        p.regenTimer = 0;
        p.hp = Math.min(this.getMaxHp(), p.hp + 1);
        this.spawnBurst(p.x, p.y + 0.8, p.z, '#5effb4', 10);
      }
    }

    // Gentle passive energy recharge
    p.energy = Math.min(this.getMaxEnergy(), p.energy + dt * 5.2);

    // Camera yaw subtle nudge (Q/O)
    const camNudge = this.input.getCameraNudge();
    if (camNudge !== 0) {
      this.camYaw = Math.max(-0.55, Math.min(0.55, this.camYaw + camNudge * dt * 1.3));
    }

    // Input movement rotated by camera yaw
    const mv = this.input.getMoveVector();
    const cosY = Math.cos(this.camYaw);
    const sinY = Math.sin(this.camYaw);
    const moveX = mv.x * cosY + mv.z * sinY;
    const moveZ = -mv.x * sinY + mv.z * cosY;

    const maxSpd = this.getMoveSpeed();

    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      p.vx = p.dashDx * (maxSpd * 2.35);
      p.vz = p.dashDz * (maxSpd * 2.35);
      p.vy = Math.max(0, p.vy * 0.8);
    } else if (p.slamActive) {
      p.vx *= 0.9;
      p.vz *= 0.9;
      p.vy = -22;
    } else {
      const accel = p.onGround ? (p.onIce ? 18 : CONST.GROUND_ACCEL) : CONST.AIR_ACCEL;
      const fric = p.onGround ? (p.onIce ? CONST.ICE_FRICTION : CONST.FRICTION) : 6.0;

      if (mv.mag > 0.05) {
        p.vx += (moveX * maxSpd - p.vx) * Math.min(1, dt * (accel / maxSpd));
        p.vz += (moveZ * maxSpd - p.vz) * Math.min(1, dt * (accel / maxSpd));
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
        this.spawnBurst(p.x, p.y + 0.1, p.z, evo.hi || '#ffffff', 6);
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
    if (p.vy > 0 && !this.input.isHeld('jump') && !p.slamActive) {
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

    // Horizontal X + Z
    p.x += p.vx * dt;
    for (const b of this.blocks) {
      if (!this._isBlockSolid(b, ignorePhantom)) continue;
      if (this._overlapsBlock(p.x, p.y, p.z, r, b)) {
        // Allow smooth step-up onto small ledges
        const top = b.curY + b.h / 2;
        if (top - p.y <= 0.24 && p.vy <= 1) {
          p.y = top;
        } else {
          if (b.kind === 'cracked' && p.dashTimer > 0) {
            this._shatterBlock(b);
            continue;
          }
          if (p.vx > 0) p.x = b.curX - b.w / 2 - r;
          else if (p.vx < 0) p.x = b.curX + b.w / 2 + r;
          p.vx = 0;
        }
      }
    }

    p.z += p.vz * dt;
    for (const b of this.blocks) {
      if (!this._isBlockSolid(b, ignorePhantom)) continue;
      if (this._overlapsBlock(p.x, p.y, p.z, r, b)) {
        const top = b.curY + b.h / 2;
        if (top - p.y <= 0.24 && p.vy <= 1) {
          p.y = top;
        } else {
          if (b.kind === 'cracked' && p.dashTimer > 0) {
            this._shatterBlock(b);
            continue;
          }
          if (p.vz > 0) p.z = b.curZ - b.d / 2 - r;
          else if (p.vz < 0) p.z = b.curZ + b.d / 2 + r;
          p.vz = 0;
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
        if (p.vy <= 0 && prevY >= top - 0.35) {
          p.y = top;
          if (!wasOnGround && p.vy < -5) {
            p.squashX = 1.28;
            p.squashY = 0.72;
            if (p.slamActive) this._finishSlam();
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
        } else if (p.vy > 0 && prevY + CONST.PLAYER_HEIGHT <= bot + 0.35) {
          p.y = bot - CONST.PLAYER_HEIGHT;
          p.vy = 0;
        }
      }
    }

    // Carry Pipo with moving platforms!
    if (standingBlock && standingBlock.kind === 'moving') {
      p.x += standingBlock.curX - standingBlock.prevX;
      p.y += standingBlock.curY - standingBlock.prevY;
      p.z += standingBlock.curZ - standingBlock.prevZ;
    }

    // Seamless Ground-Level Terrain Floor (y = 0) & natural forest-edge bounds for Ground Biomes!
    if (this.isGroundBiome) {
      if (p.y <= 0) {
        p.y = 0;
        if (!wasOnGround && p.vy < -5) {
          p.squashX = 1.28;
          p.squashY = 0.72;
          if (p.slamActive) this._finishSlam();
        }
        p.vy = 0;
        p.onGround = true;
        p.coyote = CONST.COYOTE_TIME;
        p.jumpsLeft = maxJumps;
      }
      if (this.groundBounds) {
        p.x = Math.max(this.groundBounds.minX, Math.min(this.groundBounds.maxX, p.x));
        p.z = Math.max(this.groundBounds.minZ, Math.min(this.groundBounds.maxZ, p.z));
      }
    }

    // Void fall recovery (for Sky-Island biomes: Nimbus, Citadel, Summit)
    if (p.y < this.voidY) {
      p.slamActive = false;
      this.damagePlayer(1);
      if (p.hp > 0) this._respawnAtCheckpoint();
    }

    // Relax squash & stretch
    p.squashX += (1 - p.squashX) * Math.min(1, dt * 11);
    p.squashY += (1 - p.squashY) * Math.min(1, dt * 11);

    // Update 3D Rig & Drop Shadow!
    this.playerRig.root.position.set(p.x, p.y, p.z);
    this.playerRig.root.rotation.y = p.yaw;
    this.playerRig.setFlash(p.flash > 0 || (p.invuln > 0 && Math.floor(this.time * 18) % 2 === 0));
    this.playerRig.updateAnim(dt, this.time, p.squashX, p.squashY, Math.hypot(p.vx, p.vz), !p.onGround);

    if (this.aegisMesh) {
      this.aegisMesh.visible = p.aegisTimer > 0;
      if (p.aegisTimer > 0) this.aegisMesh.rotation.y += dt * 3;
    }

    // Elemental Footstep Dust & Sparkle Trails as Pipo runs or dashes!
    this.footstepCd = Math.max(0, this.footstepCd - dt);
    const moveSpd = Math.hypot(p.vx, p.vz);
    if ((p.onGround && moveSpd > 3.2 && this.footstepCd <= 0) || (p.dashTimer > 0 && this.footstepCd <= 0)) {
      this.footstepCd = p.dashTimer > 0 ? 0.045 : 0.17;
      const trailCol = p.dashTimer > 0 ? (evo.accent || '#ffd452') : (evo.hi || '#e8fcff');
      this.spawnBurst(p.x, p.y + 0.12, p.z, trailCol, p.dashTimer > 0 ? 4 : 2);
    }

    this._updateDropShadow(this.playerShadow, p.x, p.y, p.z);
  }

  _overlapsBlock(x, y, z, r, b) {
    const hw = b.w / 2 + r * 0.85;
    const hd = b.d / 2 + r * 0.85;
    const top = b.curY + b.h / 2;
    const bot = b.curY - b.h / 2;
    return (
      Math.abs(x - b.curX) < hw &&
      Math.abs(z - b.curZ) < hd &&
      y < top &&
      y + CONST.PLAYER_HEIGHT > bot
    );
  }

  _updateDropShadow(shadow, x, y, z) {
    let bestY = this.isGroundBiome ? 0 : -999;
    for (const b of this.blocks) {
      if (!this._isBlockSolid(b, false)) continue;
      const top = b.curY + b.h / 2;
      if (top <= y + 0.15 && Math.abs(x - b.curX) <= b.w / 2 + 0.25 && Math.abs(z - b.curZ) <= b.d / 2 + 0.25) {
        if (top > bestY) bestY = top;
      }
    }
    if (bestY > -500) {
      shadow.visible = true;
      shadow.position.set(x, bestY + 0.04, z);
      const dist = Math.max(0, y - bestY);
      const scale = Math.max(0.45, 1 - dist * 0.075);
      shadow.scale.setScalar(scale);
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
    p.squashX = 1.35;
    p.squashY = 0.72;
    if (!isFree) this.audio.play('pulse');
    this.spawnShockwave(p.x, p.y + 0.35, p.z, evo.accent || '#4de8ff', radius, false);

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
        if (pr.type === 'pylon' && pr.cooldown <= 0) this._activatePylon(pr);
      }
    }

    // Damage enemies!
    const dmg = this.rollDamage(this.hasPerk('twin_pulse') ? 1.25 : 1.0, false);
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (Math.hypot(e.x - p.x, e.z - p.z) < radius + 0.5 && Math.abs(e.y - p.y) < 1.8) {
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

    if (ab.shadowRend || ab.voltDash || ab.cometDash) {
      p.dashTimer = 0.24;
      p.dashDx = fx;
      p.dashDz = fz;
      if (ab.phaseBlink || ab.shadowRend) p.phaseTimer = 0.34;
      this.audio.play('dash');
      this.spawnBurst(p.x, p.y + 0.5, p.z, evo.accent, 14);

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
    } else if (ab.phaseBlink) {
      p.phaseTimer = 0.42;
      p.dashTimer = 0.16;
      p.dashDx = fx;
      p.dashDz = fz;
      this.audio.play('dash');
      this.spawnBurst(p.x, p.y + 0.5, p.z, '#c57dff', 14);
    } else if (ab.cryoLance) {
      this.audio.play('shoot');
      this.spawnPlayerProjectile(p.x + fx * 0.6, p.y + 0.65, p.z + fz * 0.6, fx * 16, 0, fz * 16, '#8cf2ff', this.rollDamage(1.35, true), { chill: true, splits: true });
    } else if (ab.nectarPop) {
      p.vy = this.getJumpVel() * 1.18;
      p.onGround = false;
      this.audio.play('bounce');
      this.spawnBurst(p.x, p.y + 0.3, p.z, '#ff96c5', 16);
      this.spawnShockwave(p.x, p.y + 0.25, p.z, '#ff96c5', 3.4, false);
    } else if (ab.aquaWave) {
      this.audio.play('pulse');
      this.spawnPlayerProjectile(p.x + fx * 0.6, p.y + 0.5, p.z + fz * 0.6, fx * 13, 0, fz * 13, '#33b8ff', this.rollDamage(1.25), { radius: 0.55 });
      p.vx += fx * 5;
      p.vz += fz * 5;
    } else if (ab.galeGust) {
      p.vy = this.getJumpVel() * 1.15;
      p.onGround = false;
      this.audio.play('bounce');
      this.spawnShockwave(p.x, p.y + 0.3, p.z, '#8cf2ff', 4.2, false);
      // Clear nearby enemy projectiles!
      for (const ep of this.enemyProjectiles) {
        if (Math.hypot(ep.x - p.x, ep.z - p.z) < 5.0) ep.life = 0;
      }
    } else if (ab.holySmite) {
      this.audio.play('pylon');
      const tx = p.x + fx * 4.2;
      const tz = p.z + fz * 4.2;
      this.spawnShockwave(tx, p.y + 0.2, tz, '#ffe866', 3.6, false);
      this.spawnBurst(tx, p.y + 1.8, tz, '#fff6c4', 18);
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
    this.screenShake = Math.max(this.screenShake, 0.32);
    this.spawnShockwave(p.x, p.y + 0.15, p.z, evo.accent || '#ffb84d', rad, false);
    this.spawnBurst(p.x, p.y + 0.2, p.z, evo.body, 16);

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

    if (ab.aegisShell) {
      p.aegisTimer = 4.2;
      this.audio.play('evolve');
      this.spawnShockwave(p.x, p.y + 0.4, p.z, '#ffd452', 3.5, false);
    } else if (ab.sanctuaryWave) {
      p.hp = Math.min(this.getMaxHp(), p.hp + 1);
      this.audio.play('evolve');
      this.spawnShockwave(p.x, p.y + 0.3, p.z, '#ffe866', 6.0, false);
      for (const ep of this.enemyProjectiles) ep.life = 0;
      for (const e of this.enemies) {
        if (!e.dead && Math.hypot(e.x - p.x, e.z - p.z) < 6.0) this._hitEnemy(e, this.rollDamage(1.5));
      }
      if (this.boss && this.boss.active && Math.hypot(this.boss.x - p.x, this.boss.z - p.z) < 6.5) {
        this.boss.takeDamage(this.rollDamage(1.6, true), this);
      }
    } else if (ab.sunburstBloom) {
      p.hp = Math.min(this.getMaxHp(), p.hp + 1);
      this.audio.play('berry');
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        this.spawnPlayerProjectile(p.x, p.y + 0.8, p.z, Math.sin(a) * 11, 0, Math.cos(a) * 11, '#ff96d5', this.rollDamage(1.15, true), { homing: true });
      }
    } else if (ab.starNova) {
      this.audio.play('shoot');
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        this.spawnPlayerProjectile(p.x, p.y + 0.8, p.z, Math.sin(a) * 12, 0, Math.cos(a) * 12, '#c57dff', this.rollDamage(1.25, true), { homing: true });
      }
    } else if (ab.abyssalRift) {
      this.audio.play('bossRoar');
      for (let i = 0; i < 6; i++) {
        const a = p.yaw + (i / 6) * Math.PI * 2;
        this.spawnPlayerProjectile(p.x, p.y + 0.8, p.z, Math.sin(a) * 13, 0, Math.cos(a) * 13, '#ff2e63', this.rollDamage(1.35, true), { homing: true });
      }
    } else if (ab.arcBolt || ab.tripleBolt) {
      this.audio.play('shoot');
      const spread = ab.tripleBolt ? [-0.28, 0, 0.28] : [0];
      for (const s of spread) {
        const a = p.yaw + s;
        this.spawnPlayerProjectile(p.x, p.y + 0.7, p.z, Math.sin(a) * 18, 0, Math.cos(a) * 18, '#ffe14d', this.rollDamage(1.45, true), { chargesConduit: true });
      }
    } else if (ab.blizzardRing || ab.maelstrom || ab.solarFlare || ab.tempestBlades) {
      this.audio.play('shoot');
      const count = 8;
      const col = ab.blizzardRing ? '#8cf2ff' : ab.maelstrom ? '#33b8ff' : ab.solarFlare ? '#ff6e42' : '#8cf2d8';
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
      c.vx *= Math.max(0, 1 - dt * 8);
      c.vz *= Math.max(0, 1 - dt * 8);
      c.vy -= 24 * dt;

      c.x += c.vx * dt;
      c.z += c.vz * dt;
      c.y += c.vy * dt;

      for (const b of this.blocks) {
        if (!this._isBlockSolid(b, false)) continue;
        const top = b.curY + b.h / 2;
        if (Math.abs(c.x - b.curX) < b.w / 2 + c.half * 0.7 && Math.abs(c.z - b.curZ) < b.d / 2 + c.half * 0.7) {
          if (c.y <= top && c.y >= top - 0.8) {
            c.y = top;
            c.vy = 0;
          }
        }
      }
      c.mesh.position.set(c.x, c.y, c.z);
    }
  }

  _activateProp(pr) {
    if (pr.active) return;
    pr.active = true;
    if (pr.channel) {
      this.channels[pr.channel] = true;
      this.latchedChannels[pr.channel] = true;
    }
    const g = pr.mesh.getObjectByName('gem') || pr.mesh.getObjectByName('orb') || pr.mesh.getObjectByName('pad');
    if (g?.material) {
      g.material.color.set('#5effb4');
      g.material.emissive.set('#5effb4');
    }
    this.audio.play('switch');
    this.spawnBurst(pr.x, pr.y + 0.8, pr.z, '#5effb4', 12);
  }

  _activatePylon(pr) {
    pr.cooldown = 12;
    const orb = pr.mesh.getObjectByName('orb');
    if (orb?.material) {
      orb.material.color.set('#445073');
      orb.material.emissive.set('#222a42');
    }
    if (this.boss && this.boss.active && !this.boss.defeated) {
      this.boss.stun(3.8, this);
    }
  }

  _updateProps(dt) {
    const p = this.player;
    const evo = this.getEvo();
    const magDist = 1.4 + (evo.abilities.dewMagnet ? 2.4 : 0) + ((this.progress.upgrades.fortune || 0) >= 2 ? 1.5 : 0);

    // Reset live pressure-plate channels each tick (latchedChannels keeps switches/conduits open)
    this.channels.a = false;
    this.channels.b = false;

    for (const pr of this.props) {
      if (pr.collected) continue;

      // Idle 3D animations
      if (pr.type === 'dew' || pr.type === 'shard' || pr.type === 'berry' || pr.type === 'relic') {
        pr.mesh.rotation.y += dt * 2.2;
        pr.mesh.position.y = pr.baseY + Math.sin(this.time * 3.5 + pr.x) * 0.18;
      } else if (pr.type === 'altar') {
        const sp = pr.mesh.getObjectByName('spin');
        if (sp) sp.rotation.y += dt * 1.8;
      } else if (pr.type === 'portal') {
        const sw = pr.mesh.getObjectByName('swirl');
        if (sw) {
          sw.rotation.z += dt * 2.4;
          sw.material.opacity = this.portalLockedByBoss ? 0.14 : 0.65;
        }
      } else if (pr.type === 'boost_ring') {
        const inner = pr.mesh.getObjectByName('inner');
        if (inner) inner.scale.setScalar(0.95 + Math.sin(this.time * 6 + pr.x) * 0.08);
      } else if (pr.type === 'bounce' && pr.squish > 0) {
        pr.squish = Math.max(0, pr.squish - dt * 3.8);
        const s = Math.sin(pr.squish * Math.PI * 2.5) * pr.squish * 0.32;
        pr.mesh.scale.set(1 + s, 1 - s * 1.1, 1 + s);
      } else if (pr.type === 'pylon' && pr.cooldown > 0) {
        pr.cooldown -= dt;
        if (pr.cooldown <= 0) {
          const orb = pr.mesh.getObjectByName('orb');
          if (orb?.material) {
            orb.material.color.set('#5ef2ff');
            orb.material.emissive.set('#5ef2ff');
          }
        }
      }

      const dx = p.x - pr.x;
      const dy = (p.y + 0.5) - pr.y;
      const dz = p.z - pr.z;
      const dist = Math.hypot(dx, dy, dz);

      // Dewdrop magnet pull!
      if (pr.type === 'dew' && dist < magDist && dist > 0.1) {
        pr.x += (dx / dist) * dt * 11;
        pr.baseY += (dy / dist) * dt * 11;
        pr.z += (dz / dist) * dt * 11;
        pr.mesh.position.set(pr.x, pr.baseY, pr.z);
      }

      if (pr.type === 'dew' && dist < 1.05) {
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
      } else if (pr.type === 'shard' && dist < 1.25) {
        const hadEvo = this.hasAvailableEvolution();
        pr.collected = true;
        pr.mesh.visible = false;
        this.progress.shards++;
        this.progress.totalShards++;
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
      } else if (pr.type === 'berry' && dist < 1.15) {
        pr.collected = true;
        pr.mesh.visible = false;
        p.hp = Math.min(this.getMaxHp(), p.hp + 2);
        this.gainEnergy(20);
        this.audio.play('berry');
        this.spawnBurst(pr.x, pr.y, pr.z, '#ff5285', 10);
      } else if (pr.type === 'relic' && dist < 1.3) {
        pr.collected = true;
        pr.mesh.visible = false;
        this.relicsGot++;
        this.gainXp(85);
        this.audio.play('relic');
        this.spawnBurst(pr.x, pr.y, pr.z, '#ffe566', 18);
        this.showToast(`Horizon Relic ${this.relicsGot}/${this.relicsTotal} collected!`);
      } else if (pr.type === 'checkpoint' && !pr.active && dist < 1.7) {
        pr.active = true;
        this.checkpointPos = { x: pr.x, y: pr.y, z: pr.z };
        const orb = pr.mesh.getObjectByName('orb');
        if (orb?.material) {
          orb.material.color.set('#5effb4');
          orb.material.emissive.set('#5effb4');
        }
        this.audio.play('switch');
        this.spawnBurst(pr.x, pr.y + 2, pr.z, '#5effb4', 12);
        this.showToast('Checkpoint Reached!');
      } else if (pr.type === 'bounce' && Math.hypot(dx, dz) < 1.15 && Math.abs(p.y - pr.y) < 1.5 && p.vy <= 2) {
        const bMult = this.hasPerk('sticky_grip') ? 1.12 : 1;
        p.vy = CONST.BOUNCE_VEL * bMult;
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
        const pad = pr.mesh.getObjectByName('pad');
        if (crateOn && pr.channel) {
          this.channels[pr.channel] = true;
          this.latchedChannels[pr.channel] = true;
          if (pad?.material) {
            pad.material.color.set('#5effb4');
            pad.material.emissive.set('#5effb4');
          }
        } else if (playerOn && pr.channel) {
          this.channels[pr.channel] = true;
          if (pad?.material) {
            pad.material.color.set('#ffd452');
            pad.material.emissive.set('#ffd452');
          }
          if (pr.cooldown <= 0 && !this.latchedChannels[pr.channel]) {
            pr.cooldown = 3.5;
            this.showToast('Push a heavy Rune Crate onto this Plate to lock the Gate open!');
          }
        } else if (!this.latchedChannels[pr.channel] && pad?.material) {
          pad.material.color.set('#ff6b8b');
          pad.material.emissive.set('#ff6b8b');
        }
      } else if (pr.type === 'altar' && dist < 1.8 && !pr.active && this.hasAvailableEvolution()) {
        pr.active = true;
        this.showToast('Evolution Altar Resonating! Press [E] or tap Evolve!');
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

  _hitEnemy(e, dmg) {
    if (e.dead) return;
    e.hp -= dmg;
    e.flash = 0.18;
    this.audio.play('hitEnemy');
    this.spawnBurst(e.x, e.y + 0.6, e.z, '#ffd452', 8);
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
        e.mesh.rotation.y = Math.atan2(p.x - e.x, p.z - e.z);
        e.shootCd -= dt * slow;
        const dP = Math.hypot(p.x - e.x, p.z - e.z);
        if (e.shootCd <= 0 && dP < 15.5) {
          e.shootCd = this.isHeroic() ? 1.5 : 2.05;
          const a = Math.atan2(p.x - e.x, p.z - e.z);
          this.spawnEnemyProjectile(e.x, e.y + 0.65, e.z, Math.sin(a) * 8.4, 0, Math.cos(a) * 8.4, '#c57dff', 0.3);
          this.audio.play('shoot');
        }
      } else {
        e.x = e.homeX + Math.sin(e.phase) * e.range;
        e.z = e.homeZ + Math.cos(e.phase * 0.7) * (e.range * 0.5);
        if (e.kind === 'hopper') {
          e.y = e.homeY + Math.abs(Math.sin(e.phase * 2.2)) * 1.45;
        }
        e.mesh.rotation.y = Math.atan2(Math.cos(e.phase), -Math.sin(e.phase * 0.7));
      }

      e.mesh.position.set(e.x, e.y, e.z);
      e.shadow.position.set(e.x, e.homeY + 0.04, e.z);
      if (e.mesh.userData?.mat) {
        e.mesh.userData.mat.color.set(e.flash > 0 ? '#ffffff' : e.chill > 0 ? '#8cf2ff' : e.mesh.userData.baseColor);
      }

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
    this.progress.shards += 3;
    this.progress.totalShards += 3;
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

      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      pr.z += pr.vz * dt;
      pr.mesh.position.set(pr.x, pr.y, pr.z);
      pr.mesh.rotation.y += dt * 8;

      let hit = false;
      // Trigger switches / conduits / pylons!
      for (const wp of this.props) {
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
        if (Math.hypot(e.x - pr.x, e.z - pr.z) < pr.radius + 0.7 && Math.abs(e.y + 0.5 - pr.y) < 1.2) {
          if (pr.chill) e.chill = 3.0;
          this._hitEnemy(e, pr.dmg);
          hit = true;
          break;
        }
      }

      // Hit boss
      if (!hit && this.boss && this.boss.active && !this.boss.defeated) {
        if (Math.hypot(this.boss.x - pr.x, this.boss.z - pr.z) < pr.radius + this.boss.radius && Math.abs(this.boss.y + 0.9 - pr.y) < 1.8) {
          this.boss.takeDamage(pr.dmg, this);
          hit = true;
        }
      }

      if (hit || pr.life <= 0) {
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
        this.enemyProjectiles.splice(i, 1);
      }
    }
  }

  _updateVfx(dt) {
    const p = this.player;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      pt.vy -= 14 * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      const s = Math.max(0.01, pt.life / pt.maxLife);
      pt.mesh.scale.setScalar(s);
      if (pt.life <= 0) {
        this.vfxGroup.remove(pt.mesh);
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      const prog = 1 - sw.life / sw.maxLife;
      sw.r = 0.3 + prog * sw.maxR;
      sw.mesh.scale.setScalar(sw.r);
      sw.mesh.material.opacity = Math.max(0, (1 - prog) * 0.85);

      // Jumpable boss shockwave ring!
      if (sw.hurtsPlayer && !sw.hitPlayer) {
        const d = Math.hypot(p.x - sw.x, p.z - sw.z);
        if (Math.abs(d - sw.r) < 0.7 && Math.abs(p.y - sw.y) < 0.85) {
          sw.hitPlayer = true;
          this.damagePlayer(1);
        }
      }

      if (sw.life <= 0) {
        sw.mesh.material.dispose();
        this.vfxGroup.remove(sw.mesh);
        this.shockwaves.splice(i, 1);
      }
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
    let targetX = p.x + p.vx * 0.24;
    let targetY = p.y + 1.85;
    let targetZ = p.z + p.vz * 0.16;
    let camDist = 13.6;
    let camHeight = 5.6;

    // Smart Arena Framing during active Boss Fights!
    if (this.boss && this.boss.active && !this.boss.defeated) {
      targetX = p.x * 0.55 + this.boss.centerX * 0.45;
      targetY = this.boss.floorY + 2.0;
      targetZ = p.z * 0.55 + this.boss.centerZ * 0.45;
      camDist = 16.5;
      camHeight = 8.2;
    }

    const desiredPos = new THREE.Vector3(
      targetX + Math.sin(this.camYaw) * camDist,
      targetY + camHeight,
      targetZ + Math.cos(this.camYaw) * camDist
    );
    const desiredLook = new THREE.Vector3(targetX, targetY, targetZ);

    const smooth = 1 - Math.exp(-dt * 6.5);
    this.camPos.lerp(desiredPos, smooth);
    this.camLook.lerp(desiredLook, smooth);

    this.screenShake = Math.max(0, this.screenShake - dt * 1.4);
    const sx = (Math.random() - 0.5) * this.screenShake;
    const sy = (Math.random() - 0.5) * this.screenShake;

    this.camera.position.set(this.camPos.x + sx, this.camPos.y + sy, this.camPos.z);
    this.camera.lookAt(this.camLook);

    // Keep shadow frustum & sky dome centered around Pipo!
    this.skyMesh.position.copy(this.camera.position);
    this.sunLight.position.set(p.x + 14, p.y + 24, p.z + 16);
    this.sunLight.target.position.set(p.x, p.y, p.z);
  }
}
