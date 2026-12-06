// Building a stage from its level data (blocks, entities, scenery, the title diorama) and moving its blocks each frame.
// These are methods of Game3D (see game3d.js): `this` is the game.
import { CONST } from '../constants.js';
import { LEVELS } from '../levels/index.js';
import { disposeGroup } from '../gpuPool.js';
import { Boss3D } from './boss3d.js';
import { getStageIntroDialogue } from '../story.js';
import { PPU } from '../pixel/view.js';
import { artKeyFor } from '../pixel/palette.js';
import {
  buildEnemySprite, buildPropSprite, createPixelShadow, buildBridgeGhost, releaseSharedSprites,
} from '../pixel/sprites.js';
import { buildPixelBlock, buildPixelCrate, buildWater } from '../pixel/blocks.js';
import { scatterIslandDecor, buildLandmark } from '../pixel/decor.js';

// Realms whose islands stand in water. The others float over open sky.
const WATER_REALMS = new Set(['sunpetal', 'sunken', 'glacier', 'moonbloom']);
const SEA_Y = -1.5;

// Health of the tougher and frailer enemies before stage scaling; the rest have 5
const ENEMY_HP = { beetle: 10, popper: 6, golem_mini: 12, crystal_crab: 7, wisp_foe: 3 };

export const stageMethods = {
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
  },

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
  },

  _addLandmark(cfg) {
    if (cfg.kind === 'arch') {
      this._addArch(cfg);
      return;
    }
    const lm = buildLandmark(cfg, this.artKey, this.seaY);
    if (!lm) return;
    this.worldGroup.add(lm.object);
    if (lm.update) this.animatedScenery.push(lm);
  },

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
  },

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
  },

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
  },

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
        const hpBase = ENEMY_HP[eCfg.kind] || 5;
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
  },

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
  },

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
  },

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
  },

  _isBlockSolid(b, ignorePhantom = false) {
    if (b.broken || b.open || b.passable) return false;
    if (b.kind === 'hazard') return false;
    if (b.kind === 'crumble' && b.crumbleState === 'gone') return false;
    if (b.kind === 'phantom' && ignorePhantom) return false;
    return true;
  },

  _shatterBlock(b) {
    if (b.broken) return;
    b.broken = true;
    b.mesh.visible = false;
    this.audio.play('slam');
    this.spawnBurst(b.curX, b.curY, b.curZ, '#ffb866', 18);
    this.screenShake = Math.max(this.screenShake, 0.22);
  },
};
