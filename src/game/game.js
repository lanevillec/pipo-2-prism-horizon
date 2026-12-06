import * as THREE from 'three';
import { CONST } from '../constants.js';
import { FxLayer } from '../pixel/fx.js';
import { PPU, computeInternalSize, applyOblique, aimCamera, snapTarget, screenY } from '../pixel/view.js';
import {
  createPixelShadow, createLandingMarker, createPlumbDot, createArcDot, createLockCorner, applySnap,
  tickSharedSprites,
} from '../pixel/sprites.js';
import { drawHorizonBackdrop, drawOpenBackdrop } from '../pixel/backdrop.js';
import { progressMethods } from './progress.js';
import { stageMethods } from './stage.js';
import { playerMethods } from './player.js';
import { depthAidsMethods } from './depthAids.js';
import { powersMethods } from './powers.js';
import { propsMethods } from './props.js';
import { enemiesMethods } from './enemies.js';
import { effectsMethods } from './effects.js';

// Rows of game pixels to aim for at each "Pixels" setting
const TARGET_ROWS = { auto: 270, high: 340, eco: 216 };

export class Game {
  constructor(mountEl, input, audio, ui) {
    this.mountEl = mountEl;
    this.input = input;
    this.audio = audio;
    this.ui = ui;

    this.mode = 'title'; // title | map | playing | dialogue | modal | paused | victory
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
    this.realm = 'sunpetal';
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
    // Pipo is at an altar until this time (see isAtAltar)
    this.altarUntil = 0;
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
    this.boss = null;
    this.channels = { a: false, b: false };
    this.latchedChannels = { a: false, b: false };
    this.relicsTotal = 0;
    this.relicsGot = 0;
    this.checkpointPos = null;
    this.reviveUsed = false;
    this.dewStreak = 0;
    this.portalLockedByBoss = false;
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

  startNewGame() {
    this.progress = this._createFreshProgress();
    this._followHues();
    this._rebuildPlayerRig();
    this.loadStage(0, true);
    this.saveGame();
  }

  continueGame() {
    this.progress = this._loadSave();
    this._followHues();
    this._rebuildPlayerRig();
    this.stageIndex = this.progress.currentStage;
    this.openMap();
  }

  /** The portal: the stage is cleared, and Pipo goes back to the map to choose where next. */
  finishStage() {
    const changed = this._clearStage(this.stageIndex);
    this.openMap(changed);
  }

  /** The world map; `changed` shows Pipo's new form on it. */
  openMap(changed = false) {
    this.mode = 'map';
    this.input.clearAll();
    this.ui.el.pauseModal.classList.add('hidden');
    this.ui.showMap(changed);
  }

  /** From the map into a stage. */
  playStage(index) {
    this.ui.hideMap();
    this.loadStage(index, true);
  }

  returnToTitle() {
    this.saveGame();
    this.mode = 'title';
    this.input.clearAll();
    this._buildTitleDiorama();
    this.ui.showTitle(this.hasSave());
  }

  _onGlobalKey(code) {
    if (this.mode === 'dialogue') {
      if (code === 'Space' || code === 'Enter' || code === 'KeyJ') this.ui.advanceDialogue();
      return;
    }
    if (code === 'KeyM') {
      this.ui.toggleMute();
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
    // Closing it goes back to where it was opened from: the map or play
    this.modalFrom = this.mode === 'map' ? 'map' : 'playing';
    this.mode = 'modal';
    this.input.clearAll();
    this.ui.el.evoModal.classList.remove('hidden');
    this.ui.prepareEvoModalOpen();
    this.ui.updateTouchVisibility();
  }

  toggleEvoModal() {
    if (this.mode === 'modal') this.closeModals();
    else if (this.mode === 'playing' || this.mode === 'paused' || this.mode === 'map') {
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
      this.ui.updateTouchVisibility();
    }
  }

  closeModals() {
    this.ui.el.evoModal.classList.add('hidden');
    this.ui.el.pauseModal.classList.add('hidden');
    this.mode = this.mode === 'modal' ? this.modalFrom : 'playing';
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

  update(dt) {
    const clampedDt = Math.min(dt, 0.05);
    this.time += clampedDt;

    for (const anim of this.animatedScenery) anim.update(this.time);
    if (this.water) this.water.update(this.time);

    // The map covers the screen: nothing behind it moves or needs drawing
    if (this.mode === 'map') return;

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
      if (this.boss) this.boss.animate(this.time);
      this._updateVfx(clampedDt);
    }

    this.input.endFrame();
    this._renderFrame();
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
    const key = `${this.realm}|${Math.round(camPx * 0.5)}|${horizon}|${Math.floor(this.time * 15)}`;
    if (key === this._bgKey) return;
    this._bgKey = key;
    if (this.seaY != null) drawHorizonBackdrop(ctx, this.realm, camPx, this.time, W, H, horizon);
    else drawOpenBackdrop(ctx, this.realm, camPx, this.time, W, H);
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
    if (this.boss?.active) {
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

// The rest of the game's methods live in src/game/, one file per concern
Object.assign(
  Game.prototype,
  progressMethods,
  stageMethods,
  playerMethods,
  depthAidsMethods,
  powersMethods,
  propsMethods,
  enemiesMethods,
  effectsMethods,
);
