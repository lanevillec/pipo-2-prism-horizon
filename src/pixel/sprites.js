import * as THREE from 'three';
import { PPU, TOP_PPU, snapDelta } from './view.js';
import { px, pipoSize, drawPipo, drawVex, drawGuardian, drawEntity, drawEnemy } from './pixelArt.js';
import { EVOLUTIONS, ELEMENTS } from '../evolutions.js';

// ---------------------------------------------------------------------------------------------
// Low-level helpers: canvas textures, pixel-exact quads, and pixel snapping
// ---------------------------------------------------------------------------------------------

export function makeCanvasTex(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  return { canvas, ctx, tex };
}

export function spriteMaterial(tex, opts = {}) {
  return new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.03,
    toneMapped: false,
    ...opts,
  });
}

const geoCache = new Map();

/** Upright quad of w x h pixels whose origin is the pixel (ax, ay), measured from the top-left. */
export function uprightGeo(w, h, ax, ay) {
  const key = `u${w}_${h}_${ax}_${ay}`;
  let g = geoCache.get(key);
  if (!g) {
    g = new THREE.PlaneGeometry(w / PPU, h / PPU);
    g.translate((w / 2 - ax) / PPU, (ay - h / 2) / PPU, 0);
    g.userData.shared = true;
    geoCache.set(key, g);
  }
  return g;
}

/** Quad lying on the ground: w pixels wide, d pixels deep (at TOP_PPU per unit), centred. */
export function flatGeo(w, d) {
  const key = `f${w}_${d}`;
  let g = geoCache.get(key);
  if (!g) {
    g = new THREE.PlaneGeometry(w / PPU, d / TOP_PPU);
    g.rotateX(-Math.PI / 2);
    g.userData.shared = true;
    geoCache.set(key, g);
  }
  return g;
}

/**
 * Wraps a mesh in a group the game can position freely. `applySnap` then nudges the inner mesh
 * so its artwork lands on whole screen pixels wherever the group currently is.
 */
export function wrapSnapped(inner, refX = 0, refY = 0, refZ = 0, lift = null) {
  const outer = new THREE.Group();
  outer.add(inner);
  outer.userData.snap = { inner, refX, refY, refZ, lift };
  if (lift != null) inner.position.y = lift;
  return outer;
}

const _d = { x: 0, y: 0 };

export function applySnap(outer) {
  const s = outer.userData.snap;
  if (!s) return;
  const p = outer.position;
  snapDelta(p.x + s.refX, p.y + s.refY, p.z + s.refZ, _d);
  s.inner.position.x = _d.x;
  if (s.lift != null) {
    // Flat decals lie on a surface: only ever snap them upward, or they sink into it and vanish
    s.inner.position.y = (_d.y < 0 ? _d.y + 1 / PPU : _d.y) + s.lift;
  } else {
    s.inner.position.y = _d.y;
  }
}

// ---------------------------------------------------------------------------------------------
// Shared sprites: one canvas per (type, state, variant), redrawn once a frame, used by any
// number of props. Keeps a stage full of dewdrops down to a handful of tiny texture uploads.
// ---------------------------------------------------------------------------------------------

const sharedReg = new Map();

export function sharedSprite(key, w, h, draw, animated = true) {
  let s = sharedReg.get(key);
  if (!s) {
    const c = makeCanvasTex(w, h);
    c.tex.userData.shared = true;
    const mat = spriteMaterial(c.tex);
    mat.userData.shared = true;
    s = { ...c, mat, draw, animated, used: false, w, h };
    sharedReg.set(key, s);
    draw(c.ctx, 0);
    c.tex.needsUpdate = true;
  }
  s.used = true;
  return s;
}

/** Call when a stage is torn down so sprites it no longer shows stop being redrawn. */
export function releaseSharedSprites() {
  for (const s of sharedReg.values()) s.used = false;
}

// Sprite animation runs at a pixel-art frame rate, not the display's. Every redraw is a texture
// upload, which is cheap on a desktop and expensive on a phone, so sprites step ANIM_HZ times a
// second and take turns doing it instead of all uploading on every frame.
const ANIM_HZ = 20;

export function tickSharedSprites(time) {
  let i = 0;
  for (const s of sharedReg.values()) {
    if (!s.used || !s.animated) continue;
    const step = Math.floor(time * ANIM_HZ + (i++ % 3) / 3);
    if (step === s.step) continue;
    s.step = step;
    s.ctx.clearRect(0, 0, s.w, s.h);
    s.draw(s.ctx, time);
    s.tex.needsUpdate = true;
  }
}

// ---------------------------------------------------------------------------------------------
// Characters: Pipo, Vex and the area guardians
// ---------------------------------------------------------------------------------------------

const RIG_W = 72;
const RIG_H = 72;
const RIG_AX = 36;
const RIG_AY = 61;

/**
 * The white flash of a hit: washes what is already drawn towards white. (A canvas `filter`
 * does the same but costs several milliseconds a frame, which showed as a stutter on phones.)
 */
function whiten(ctx, w, h) {
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';
}

function makeRig(drawFn, withGhost = false) {
  const { ctx, tex } = makeCanvasTex(RIG_W, RIG_H);
  const mat = spriteMaterial(tex);
  mat.userData.ownsMap = true;
  let mesh = new THREE.Mesh(uprightGeo(RIG_W, RIG_H, RIG_AX, RIG_AY), mat);
  let ghostMat = null;
  if (withGhost) {
    // A dark silhouette drawn only where something nearer hides the sprite, so the player can
    // always be found behind walls and trees
    ghostMat = new THREE.MeshBasicMaterial({
      map: tex, color: '#0b1020', transparent: true, opacity: 0.5, alphaTest: 0.5,
      depthFunc: THREE.GreaterDepth, depthWrite: false, toneMapped: false,
    });
    const ghost = new THREE.Mesh(mesh.geometry, ghostMat);
    ghost.renderOrder = 999;
    const pair = new THREE.Group();
    pair.add(mesh, ghost);
    mesh = pair;
  }
  const root = wrapSnapped(mesh);
  const state = {
    facing: 1, squashX: 1, squashY: 1, onGround: false,
    invuln: 0, phaseTimer: 0, dashTimer: 0, shieldTimer: 0,
    flash: 0, telegraph: 0, phase: 1,
  };
  return {
    root,
    state,
    /** Redraws the sprite. `changes` is merged into the rig's state first. */
    update(time, changes) {
      if (changes) Object.assign(state, changes);
      ctx.clearRect(0, 0, RIG_W, RIG_H);
      drawFn(ctx, state, time);
      if (state.flash > 0) whiten(ctx, RIG_W, RIG_H);
      tex.needsUpdate = true;
    },
    dispose() {
      tex.dispose();
      mat.dispose();
      if (ghostMat) ghostMat.dispose();
    },
  };
}

/** Pipo (any of the 62 forms) or Vex, drawn with the original game's per-form pixel art. */
export function buildBlobSprite(form, isVex = false, scaleMult = 1) {
  if (isVex) {
    const big = scaleMult >= 1.5;
    const w = big ? 24 : 18;
    const h = big ? 22 : 16;
    return makeRig((ctx, state, time) => drawVex(ctx, RIG_AX - w / 2, RIG_AY - h, w, h, form, state, time));
  }
  const rig = makeRig((ctx, state, time) => {
    const evo = EVOLUTIONS[state.evoId] || form;
    const [w, h] = pipoSize(evo.tier, evo.branch);
    drawPipo(ctx, RIG_AX - w / 2, RIG_AY - h, w, h, state, time);
  }, true);
  rig.state.evoId = form.id;
  return rig;
}

export function buildGuardianSprite(kind) {
  const w = kind === 'queen_buzzy' ? 28 : 30;
  const h = kind === 'queen_buzzy' ? 26 : 28;
  return makeRig((ctx, state, time) => drawGuardian(ctx, RIG_AX - w / 2, RIG_AY - h, w, h, kind, state, time));
}

// ---------------------------------------------------------------------------------------------
// Enemies
// ---------------------------------------------------------------------------------------------

const ENEMY_SIZE = {
  slime: [14, 12],
  hopper: [14, 12],
  beetle: [16, 14],
  popper: [14, 14],
  jelly: [14, 14],
  bumble: [14, 12],
  golem_mini: [16, 14],
  crystal_crab: [16, 13],
  drone: [14, 12],
  moth: [14, 12],
  wisp_foe: [14, 12],
};

export function buildEnemySprite(kind) {
  const W = 32;
  const H = 32;
  const AX = 16;
  const AY = 26;
  const [w, h] = ENEMY_SIZE[kind] || [14, 12];
  const { ctx, tex } = makeCanvasTex(W, H);
  const mat = spriteMaterial(tex);
  mat.userData.ownsMap = true;
  const root = wrapSnapped(new THREE.Mesh(uprightGeo(W, H, AX, AY), mat));
  const ent = { type: 'enemy', kind, x: AX - w / 2, y: AY - h, w, h, vx: 1, vy: 0, flash: 0, shootCd: 9, hp: 1, maxHp: 1 };
  const phase = Math.random() * 6;

  /** `e` is the game's enemy record; `vyPx` is its vertical speed in pixels/s, positive = falling. */
  let lastKey = '';
  root.userData.update = (time, e, vyPx = 0) => {
    mat.color.set(e.chill > 0 ? '#9fe8ff' : '#ffffff');
    // Only redraw (and re-upload) when the picture would actually differ
    const key = `${Math.floor((time + phase) * ANIM_HZ)}|${e.flash > 0 ? 1 : 0}|${e.faceX || 1}|${Math.round(vyPx / 24)}|${e.hp}|${e.shootCd > 1.5 ? 9 : Math.floor(e.shootCd * 10)}`;
    if (key === lastKey) return;
    lastKey = key;
    ent.flash = e.flash;
    ent.shootCd = e.shootCd;
    ent.hp = e.hp;
    ent.maxHp = e.maxHp;
    ent.vx = e.faceX || 1;
    ent.vy = vyPx;
    ctx.clearRect(0, 0, W, H);
    drawEnemy(ctx, ent, time + phase);
    if (e.flash > 0) whiten(ctx, W, H);
    tex.needsUpdate = true;
  };
  root.userData.update(0, { flash: 0, shootCd: 9, hp: 1, maxHp: 1, chill: 0 });
  return root;
}

// ---------------------------------------------------------------------------------------------
// Props (pickups, switches, altars, portals, ...)
// ---------------------------------------------------------------------------------------------

function drawMushroom(ctx, time, squished) {
  const bob = squished ? 3 : Math.sin(time * 5) > 0.6 ? 1 : 0;
  // Stem
  px(ctx, 8, 11, 8, 11, '#2b1e2e');
  px(ctx, 9, 11, 6, 11, '#f2e8cf');
  px(ctx, 10, 11, 2, 11, '#ffffff');
  // Cap (outline, body, top highlight, spots)
  px(ctx, 1, 6 + bob, 22, 8, '#3d0f24');
  px(ctx, 4, 3 + bob, 16, 4, '#3d0f24');
  px(ctx, 2, 7 + bob, 20, 6, '#ff4d79');
  px(ctx, 5, 4 + bob, 14, 4, '#ff7aa0');
  px(ctx, 6, 5 + bob, 5, 1, '#ffb3c7');
  px(ctx, 5, 8 + bob, 3, 3, '#fff5cc');
  px(ctx, 14, 6 + bob, 3, 2, '#fff5cc');
  px(ctx, 18, 10 + bob, 2, 2, '#fff5cc');
}

function drawBoostRing(ctx, time) {
  const pulse = Math.floor(time * 10) % 2;
  const gold = '#ffd452';
  const hi = '#ffe880';
  px(ctx, 4, 6, 8, 18, pulse ? '#ffd45238' : '#4de8ff38');
  px(ctx, 5, 1, 6, 2, gold);
  px(ctx, 5, 27, 6, 2, gold);
  px(ctx, 3, 3, 2, 3, gold);
  px(ctx, 11, 3, 2, 3, gold);
  px(ctx, 3, 24, 2, 3, gold);
  px(ctx, 11, 24, 2, 3, gold);
  px(ctx, 1, 6, 2, 18, hi);
  px(ctx, 13, 6, 2, 18, gold);
  px(ctx, 7, 13 + (pulse ? 1 : 0), 2, 4, '#ffffff');
}

function drawPlate(ctx, col, pressed, locked) {
  px(ctx, 2, 1, 28, 14, '#1a2038');
  px(ctx, 1, 3, 30, 10, '#1a2038');
  px(ctx, 4, 3, 24, 10, '#2a334d');
  const inset = pressed || locked ? 1 : 0;
  px(ctx, 6, 4 + inset, 20, 8 - inset, col);
  px(ctx, 8, 3 + inset, 16, 10 - inset, col);
  px(ctx, 9, 5 + inset, 8, 1, '#ffffff88');
  if (locked) px(ctx, 13, 6, 6, 4, '#ffffff');
}

// Realm mechanics: geyser basin (Ruins), updraft column (Nimbus), flame vent (Citadel)
function drawGeyser(ctx, time, rumble) {
  px(ctx, 4, 1, 20, 12, '#2a2748');
  px(ctx, 1, 4, 26, 6, '#2a2748');
  px(ctx, 5, 2, 18, 10, '#9c92b0');
  px(ctx, 2, 5, 24, 4, '#9c92b0');
  px(ctx, 7, 3, 14, 8, '#2f9bff');
  px(ctx, 4, 5, 20, 4, '#2f9bff');
  px(ctx, 9, 4, 6, 1, '#9aeaff');
  const f = Math.floor(time * (rumble ? 14 : 4)) % 3;
  px(ctx, 8 + f * 4, 6, 2, 2, '#e6fbff');
  px(ctx, 16 - f * 3, 8, 2, 1, '#e6fbff');
  if (rumble) px(ctx, 12, 5 - (f % 2), 4, 3, '#ffffff');
}

function drawUpdraft(ctx, time) {
  px(ctx, 4, 0, 16, 96, '#ffffff10');
  for (let i = 0; i < 7; i++) {
    const x = 3 + ((i * 7) % 18);
    const y = 96 - ((time * (46 + i * 9) + i * 31) % 104);
    px(ctx, x, y, 1, 9, '#ffffff99');
    px(ctx, x, y + 9, 1, 5, '#ffffff44');
  }
  const s = Math.floor(time * 10) % 4;
  px(ctx, 2 + s, 92, 6, 1, '#ffffffaa');
  px(ctx, 14 - s, 94, 7, 1, '#ffffff77');
}

/** Sky Crown: the prize at the top of an air course. */
function drawCrown(ctx, time) {
  const y = 5 + Math.round(Math.sin(time * 3) * 1.5);
  const flap = Math.floor(time * 5) % 2;
  // Wings
  px(ctx, 1, y + 5 - flap, 4, 2, '#e6fbff');
  px(ctx, 0, y + 3 - flap * 2, 3, 2, '#ffffff');
  px(ctx, 19, y + 5 - flap, 4, 2, '#e6fbff');
  px(ctx, 21, y + 3 - flap * 2, 3, 2, '#ffffff');
  // Band and points
  px(ctx, 5, y + 6, 14, 6, '#7a4a12');
  px(ctx, 6, y + 6, 12, 5, '#ffc93c');
  px(ctx, 6, y + 10, 12, 1, '#d98a1f');
  for (const x of [6, 11, 16]) {
    px(ctx, x, y + 2, 2, 5, '#ffc93c');
    px(ctx, x, y + 1, 2, 1, '#fff29e');
  }
  px(ctx, 8, y + 5, 3, 1, '#ffc93c');
  px(ctx, 13, y + 5, 3, 1, '#ffc93c');
  px(ctx, 6, y + 6, 12, 1, '#fff29e');
  // Gems
  px(ctx, 11, y + 8, 2, 2, '#7dffd8');
  px(ctx, 7, y + 8, 1, 1, '#ff8cd9');
  px(ctx, 16, y + 8, 1, 1, '#2f9bff');
  const f = Math.floor(time * 6) % 4;
  px(ctx, 5 + f * 4, y - 1 + (f % 2), 1, 1, '#ffffff');
}

/** Bounce bubble: a soap-film orb hanging in the air. */
function drawBubble(ctx, time) {
  const bob = Math.round(Math.sin(time * 3) * 1.2);
  const y = 2 + bob;
  px(ctx, 5, y, 8, 14, '#2f9bff55');
  px(ctx, 3, y + 2, 12, 10, '#2f9bff55');
  px(ctx, 2, y + 4, 14, 6, '#2f9bff55');
  // Rim
  px(ctx, 5, y, 8, 1, '#e6fbff');
  px(ctx, 5, y + 13, 8, 1, '#9aeaff');
  px(ctx, 3, y + 1, 2, 1, '#e6fbff');
  px(ctx, 13, y + 1, 2, 1, '#e6fbff');
  px(ctx, 2, y + 2, 1, 2, '#e6fbff');
  px(ctx, 15, y + 2, 1, 2, '#e6fbff');
  px(ctx, 1, y + 4, 1, 6, '#e6fbff');
  px(ctx, 16, y + 4, 1, 6, '#9aeaff');
  px(ctx, 2, y + 10, 1, 2, '#9aeaff');
  px(ctx, 15, y + 10, 1, 2, '#9aeaff');
  px(ctx, 3, y + 12, 2, 1, '#9aeaff');
  px(ctx, 13, y + 12, 2, 1, '#9aeaff');
  // Shine, and a rainbow glint that drifts round
  px(ctx, 5, y + 3, 3, 2, '#ffffff');
  px(ctx, 4, y + 5, 1, 2, '#ffffff');
  const g = Math.floor(time * 4) % 3;
  px(ctx, 11, y + 8 + g, 2, 1, ['#ff8cd9', '#ffe14d', '#7dffd8'][g]);
}

function drawVent(ctx, time) {
  px(ctx, 3, 1, 18, 10, '#150a12');
  px(ctx, 1, 3, 22, 6, '#150a12');
  px(ctx, 4, 2, 16, 8, '#3a2030');
  px(ctx, 2, 4, 20, 4, '#3a2030');
  const glow = Math.floor(time * 6) % 2 ? '#ff6a2a' : '#ff8a4a';
  for (let i = 0; i < 4; i++) px(ctx, 5 + i * 4, 3, 2, 6, glow);
  px(ctx, 9, 5, 6, 2, '#ffd452');
}

const chanCol = (ch) => (ch === 'a' ? '#4de8ff' : '#ffd452');

/** Stone plinth at the head of an Element Bridge. Its pips are the elements that can wake it. */
function drawResonator(ctx, time, elements, awake) {
  const n = elements.length;
  // Plinth
  px(ctx, 3, 18, 22, 14, '#1a2038');
  px(ctx, 4, 19, 20, 12, '#5b6384');
  px(ctx, 4, 19, 20, 2, '#8a92b5');
  px(ctx, 4, 29, 20, 2, '#3d4463');
  px(ctx, 6, 22, 16, 6, '#1a2038');
  // Element pips
  const step = n > 4 ? 3 : 4;
  const x0 = 14 - Math.floor((n * step - 1) / 2);
  elements.forEach((el, i) => {
    const e = ELEMENTS[el];
    px(ctx, x0 + i * step, 23, step - 1, 4, e.c);
    px(ctx, x0 + i * step, 23, step - 1, 1, e.hi);
  });
  // Prism crystal: dull until an element it answers to wakes it
  const bob = awake ? Math.round(Math.sin(time * 4) * 1.5) : 0;
  const hue = awake ? ELEMENTS[elements[Math.floor(time * 3) % n]].c : '#7c84a6';
  px(ctx, 11, 4 + bob, 6, 12, '#1a2038');
  px(ctx, 9, 7 + bob, 10, 6, '#1a2038');
  px(ctx, 12, 5 + bob, 4, 10, hue);
  px(ctx, 10, 8 + bob, 8, 4, hue);
  px(ctx, 12, 6 + bob, 2, 4, awake ? '#ffffff' : '#b9c0dc');
  if (awake) {
    const f = Math.floor(time * 8) % 4;
    px(ctx, 5 + f, 3 + f, 1, 1, '#ffffff');
    px(ctx, 21 - f, 6 + f, 1, 1, '#fff29e');
    px(ctx, 14, 0 + (f % 2), 1, 2, '#ffffff');
  }
}

/** The reward at the far end of an Element Bridge: chained shut until the bridge is awake. */
function drawCache(ctx, time, ready) {
  const bob = ready ? Math.round(Math.sin(time * 3.5) * 1.5) : 0;
  const y = 6 + bob;
  px(ctx, 2, y + 3, 16, 10, '#1a2038');
  px(ctx, 4, y, 12, 4, '#1a2038');
  const body = ready ? '#b07dff' : '#4a5173';
  const lid = ready ? '#e6a8ff' : '#6a7196';
  px(ctx, 3, y + 5, 14, 7, body);
  px(ctx, 5, y + 1, 10, 4, lid);
  px(ctx, 3, y + 4, 14, 2, lid);
  px(ctx, 9, y + 5, 2, 4, ready ? '#fff29e' : '#2a2f4a');
  px(ctx, 5, y + 2, 4, 1, ready ? '#ffffff' : '#9aa1c2');
  if (ready) {
    const cols = ['#ff5a2e', '#ffe14d', '#7dffd8', '#2f9bff', '#ff8cd9'];
    for (let i = 0; i < 4; i++) {
      const t = (time * 1.4 + i * 0.25) % 1;
      px(ctx, 3 + i * 4 + (i % 2), y - 1 - Math.round(t * 6), 1, 2, cols[(i + Math.floor(time * 2)) % cols.length]);
    }
  } else {
    // Chains
    px(ctx, 2, y + 7, 16, 1, '#9aa1c2');
    px(ctx, 9, y + 3, 2, 10, '#9aa1c2');
    px(ctx, 9, y + 7, 2, 1, '#ffffff');
  }
}

// Each spec: canvas size (w, h), origin pixel (ax, ay), and make(state, cfg, variant) which
// returns the draw function for one shared sprite.
const viaEntity = (template, mutate) => (state, cfg, v) => {
  const ent = { ...template, channel: cfg.channel };
  if (mutate) mutate(ent, state);
  ent.x += v * 16; // shifts each variant's bob phase; the translate below cancels the offset
  return (ctx, time) => {
    ctx.save();
    ctx.translate(-v * 16, 0);
    drawEntity(ctx, ent, time);
    ctx.restore();
  };
};

const PROP_SPECS = {
  dew: { w: 16, h: 16, ax: 8, ay: 8, variants: 4, make: viaEntity({ type: 'dew', x: 3, y: 2 }) },
  shard: { w: 16, h: 20, ax: 8, ay: 10, variants: 3, make: viaEntity({ type: 'shard', x: 2, y: 4 }) },
  berry: { w: 16, h: 16, ax: 8, ay: 9, make: viaEntity({ type: 'berry', x: 2, y: 3 }) },
  relic: { w: 16, h: 20, ax: 8, ay: 10, make: viaEntity({ type: 'relic', x: 1, y: 3 }) },
  checkpoint: {
    w: 16, h: 24, ax: 8, ay: 23,
    make: viaEntity({ type: 'checkpoint', x: 0, y: 7 }, (ent, state) => { ent.active = state === 'on'; }),
  },
  switch: {
    w: 16, h: 18, ax: 8, ay: 17, perChannel: true,
    make: viaEntity({ type: 'switch', x: 0, y: 1 }, (ent, state) => { ent.active = state === 'on'; }),
  },
  conduit: {
    w: 16, h: 20, ax: 8, ay: 19,
    make: viaEntity({ type: 'conduit', x: 0, y: 3 }, (ent, state) => { ent.active = state === 'on'; }),
  },
  pylon: {
    w: 16, h: 20, ax: 8, ay: 19, initial: 'on',
    make: viaEntity({ type: 'conduit', x: 0, y: 3 }, (ent, state) => { ent.active = state === 'on'; }),
  },
  altar: { w: 24, h: 40, ax: 12, ay: 39, make: viaEntity({ type: 'altar', x: 0, y: 11 }) },
  geyser: { w: 28, h: 14, flat: true, make: (state) => (ctx, time) => drawGeyser(ctx, time, state === 'rumble') },
  updraft: { w: 24, h: 96, ax: 12, ay: 95, make: () => (ctx, time) => drawUpdraft(ctx, time) },
  vent: { w: 24, h: 12, flat: true, make: () => (ctx, time) => drawVent(ctx, time) },
  bubble: { w: 18, h: 20, ax: 9, ay: 10, make: () => (ctx, time) => drawBubble(ctx, time) },
  crown: { w: 24, h: 20, ax: 12, ay: 11, make: () => (ctx, time) => drawCrown(ctx, time) },
  resonator: {
    w: 28, h: 32, ax: 14, ay: 31, keyOf: (cfg) => cfg.elements.join(','),
    make: (state, cfg) => (ctx, time) => drawResonator(ctx, time, cfg.elements, state === 'on'),
  },
  cache: {
    w: 20, h: 22, ax: 10, ay: 21, initial: 'sealed',
    make: (state) => (ctx, time) => drawCache(ctx, time, state === 'ready'),
  },
  portal: {
    w: 24, h: 40, ax: 12, ay: 39, initial: 'open',
    make: viaEntity({ type: 'portal', x: 0, y: 11 }, (ent, state) => { ent.open = state === 'open'; }),
  },
  bounce: {
    w: 24, h: 22, ax: 12, ay: 22,
    make: (state) => (ctx, time) => drawMushroom(ctx, time, state === 'squish'),
  },
  boost_ring: { w: 16, h: 30, ax: 8, ay: 15, make: () => (ctx, time) => drawBoostRing(ctx, time) },
  plate: {
    w: 32, h: 16, flat: true, perChannel: true, still: true,
    make: (state, cfg) => (ctx) =>
      drawPlate(
        ctx,
        state === 'locked' ? '#4be88c' : state === 'held' ? '#fff2b8' : chanCol(cfg.channel),
        state === 'held',
        state === 'locked'
      ),
  },
};

/**
 * Builds a prop as a pixel sprite. The returned group carries `userData.setState(name)` for
 * props whose look changes (switches, checkpoints, plates, portals, mushrooms).
 */
export function buildPropSprite(type, cfg = {}, index = 0) {
  const spec = PROP_SPECS[type];
  if (!spec) return null;
  const variant = spec.variants ? index % spec.variants : 0;
  const chanKey = spec.keyOf ? spec.keyOf(cfg) : spec.perChannel ? cfg.channel || '-' : '-';
  const get = (state) =>
    sharedSprite(
      `prop|${type}|${state}|${chanKey}|${variant}`,
      spec.w,
      spec.h,
      spec.make(state, cfg, variant),
      !spec.still
    );

  let state = spec.initial || 'off';
  const geo = spec.flat ? flatGeo(spec.w, spec.h) : uprightGeo(spec.w, spec.h, spec.ax, spec.ay);
  const mesh = new THREE.Mesh(geo, get(state).mat);
  const root = wrapSnapped(mesh, 0, 0, 0, spec.flat ? 0.02 : null);
  root.userData.setState = (next) => {
    if (next === state) return;
    state = next;
    mesh.material = get(state).mat;
  };
  return root;
}

// ---------------------------------------------------------------------------------------------
// Drop shadows, projectiles, particles
// ---------------------------------------------------------------------------------------------

/** Soft pixel blob that sits flat on whatever is under an entity, so jumps read clearly. */
export function createPixelShadow(radius = 0.52) {
  const w = Math.max(8, Math.round((radius * 2 * PPU) / 4) * 4);
  const d = w / 2;
  const s = sharedSprite(
    `shadow|${w}`,
    w,
    d,
    (ctx) => {
      ctx.fillStyle = 'rgba(6, 10, 26, 0.42)';
      for (let y = 0; y < d; y++) {
        for (let x = 0; x < w; x++) {
          const nx = (x + 0.5 - w / 2) / (w / 2);
          const ny = (y + 0.5 - d / 2) / (d / 2);
          if (nx * nx + ny * ny <= 1) ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    false
  );
  const mesh = new THREE.Mesh(flatGeo(w, d), s.mat);
  mesh.renderOrder = -1;
  return wrapSnapped(mesh, 0, 0, 0, 0.01);
}

/** Shimmering outline of an Element Bridge (or its islet) that has not been woken yet. */
export function buildBridgeGhost(w, d) {
  const wPx = Math.max(8, Math.round(w * PPU));
  const dPx = Math.max(8, Math.round(d * TOP_PPU));
  const s = sharedSprite(`bridgeGhost|${wPx}|${dPx}`, wPx, dPx, (ctx, time) => {
    const shift = Math.floor(time * 6);
    const cols = ['#ffffff', '#9aeaff', '#e6a8ff', '#fff29e'];
    for (let i = 0; i < wPx; i += 2) {
      const c = cols[Math.floor((i + shift) / 4) % cols.length];
      ctx.fillStyle = c;
      ctx.fillRect(i, 0, 1, 1);
      ctx.fillRect(i, dPx - 1, 1, 1);
    }
    for (let j = 0; j < dPx; j += 2) {
      ctx.fillStyle = cols[Math.floor((j + shift) / 4) % cols.length];
      ctx.fillRect(0, j, 1, 1);
      ctx.fillRect(wPx - 1, j, 1, 1);
    }
    // Faint planks drifting toward the far end
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    for (let j = (shift % 6) + 2; j < dPx - 2; j += 6) ctx.fillRect(3, j, wPx - 6, 1);
  });
  const mesh = new THREE.Mesh(flatGeo(wPx, dPx), s.mat);
  return wrapSnapped(mesh, 0, 0, 0, 0.02);
}

/**
 * Bright ring on the spot an airborne Pipo is going to come down on. The `danger` one is red
 * with a cross through it, for a jump that is heading into the water or onto a hazard.
 */
export function createLandingMarker(danger = false) {
  const w = 32;
  const d = 16;
  const s = sharedSprite(danger ? 'landingMiss' : 'landing', w, d, (ctx, time) => {
    // A thick ring that breathes in and out, dark-edged so it shows on grass, stone and water
    const beat = Math.floor(time * 6) % 3;
    const inner = [0.5, 0.42, 0.34][beat];
    const main = danger ? '#ff4d6a' : '#ffe14d';
    for (let y = 0; y < d; y++) {
      for (let x = 0; x < w; x++) {
        const nx = (x + 0.5 - w / 2) / (w / 2);
        const ny = (y + 0.5 - d / 2) / (d / 2);
        const r2 = nx * nx + ny * ny;
        if (r2 > 1) continue;
        const cross = danger && Math.abs(Math.abs(nx) - Math.abs(ny)) < 0.22 && r2 < 0.36;
        const dot = !danger && r2 < 0.035;
        if (r2 < inner && !cross && !dot) continue;
        const edge = r2 > 0.86 || (r2 < inner + 0.07 && !cross && !dot);
        ctx.fillStyle = edge ? 'rgba(13, 18, 33, 0.8)' : (x + y) % 2 ? '#ffffff' : main;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
  const mesh = new THREE.Mesh(flatGeo(w, d), s.mat);
  mesh.renderOrder = -1;
  const outer = wrapSnapped(mesh, 0, 0, 0, 0.012);
  // Stage changes release every shared sprite; this keeps the marker's blink running
  outer.userData.keepAlive = () => { s.used = true; };
  return outer;
}

/**
 * One corner of the frame that closes on the platform an airborne Pipo is going to land on: the
 * ring says where, the frame says "that one, and you have it". `corner` is 0-3: far-west,
 * far-east, near-west, near-east. Place it with its centre LOCK_INSET in from the corner.
 */
export const LOCK_INSET = { x: 5 / PPU, z: 3.5 / TOP_PPU };
export function createLockCorner(corner) {
  const w = 10;
  const d = 7;
  const s = sharedSprite(`lockCorner${corner}`, w, d, (ctx, time) => {
    ctx.save();
    if (corner % 2) { ctx.translate(w, 0); ctx.scale(-1, 1); }
    if (corner >= 2) { ctx.translate(0, d); ctx.scale(1, -1); }
    ctx.fillStyle = 'rgba(13, 18, 33, 0.85)';
    ctx.fillRect(0, 0, w, 4);
    ctx.fillRect(0, 0, 4, d);
    ctx.fillStyle = Math.floor(time * 6) % 2 ? '#ffffff' : '#ffe14d';
    ctx.fillRect(1, 1, w - 2, 2);
    ctx.fillRect(1, 1, 2, d - 2);
    ctx.restore();
  });
  const mesh = new THREE.Mesh(flatGeo(w, d), s.mat);
  mesh.renderOrder = -1;
  const outer = wrapSnapped(mesh, 0, 0, 0, 0.014);
  outer.userData.keepAlive = () => { s.used = true; };
  return outer;
}

const DECK_SHADOW_GEO = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
DECK_SHADOW_GEO.userData.shared = true;
const DECK_SHADOW_MAT = new THREE.MeshBasicMaterial({
  color: '#060a1a', transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false,
});
DECK_SHADOW_MAT.userData.shared = true;

/** Flat patch of shade that a floating deck throws on what is under it; scale it to size. */
export function createDeckShadow() {
  const mesh = new THREE.Mesh(DECK_SHADOW_GEO, DECK_SHADOW_MAT);
  mesh.renderOrder = -2;
  mesh.visible = false;
  return mesh;
}

/** One dot of the arc that traces an airborne Pipo's path to his landing ring. */
export function createArcDot() {
  const make = (key, col) => sharedSprite(key, 4, 4, (ctx) => {
    ctx.fillStyle = 'rgba(13, 18, 33, 0.75)';
    ctx.fillRect(1, 0, 2, 4);
    ctx.fillRect(0, 1, 4, 2);
    ctx.fillStyle = col;
    ctx.fillRect(1, 1, 2, 2);
  }, false);
  const safe = make('arcDot', '#fff6b8');
  const miss = make('arcDotMiss', '#ff6f86');
  const mesh = new THREE.Mesh(uprightGeo(4, 4, 2, 2), safe.mat);
  const outer = wrapSnapped(mesh);
  outer.userData.setDanger = (danger) => { mesh.material = danger ? miss.mat : safe.mat; };
  return outer;
}

/** One dot of the dotted line that ties a high-up Pipo to the ground straight below him. */
export function createPlumbDot() {
  const s = sharedSprite('plumb', 2, 2, (ctx) => {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.fillRect(0, 0, 2, 2);
  }, false);
  return wrapSnapped(new THREE.Mesh(uprightGeo(2, 2, 1, 1), s.mat));
}

export function buildProjectileSprite(color) {
  const s = sharedSprite(`proj|${color}`, 12, 12, (ctx) => {
    px(ctx, 3, 1, 6, 10, '#1a0b1e');
    px(ctx, 1, 3, 10, 6, '#1a0b1e');
    px(ctx, 3, 2, 6, 8, color);
    px(ctx, 2, 3, 8, 6, color);
    px(ctx, 4, 4, 3, 3, '#ffffff');
  });
  return wrapSnapped(new THREE.Mesh(uprightGeo(12, 12, 6, 6), s.mat));
}

const PARTICLE_GEO = new THREE.PlaneGeometry(2 / PPU, 2 / PPU);
PARTICLE_GEO.userData.shared = true;

export function particleGeometry() {
  return PARTICLE_GEO;
}
