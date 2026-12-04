import * as THREE from 'three';
import { PPU, TOP_PPU, SIDE_PPU } from './view.js';
import { px, drawTile, drawEntity } from './pixelArt.js';
import { ART_BIOMES, TILES, shade, hash2 } from './palette.js';
import { makeCanvasTex, wrapSnapped } from './sprites.js';

const HEADROOM = 5; // transparent rows above a grassy front face, for sprouts poking over the lip
const GATE_COL = { gate_a: '#4de8ff', gate_b: '#ffd452', gate_key: '#ff5775' };

function faceMaterial(tex, translucent = false) {
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    toneMapped: false,
    alphaTest: translucent ? 0 : 0.5,
    transparent: translucent,
    opacity: translucent ? 0.62 : 1,
    depthWrite: !translucent,
  });
  mat.userData.ownsMap = true;
  return mat;
}

/**
 * Assembles the three faces the oblique camera can see (front, top, left) from canvases.
 * Sizes are whole pixels, so every face maps 1:1 onto the screen.
 * Returns a snapped group whose origin is the box centre (or bottom centre with originBottom).
 */
export function assembleBox({ wPx, hPx, dz, front, top, left, head = 0, ext = 0, leftExt = 0, translucent = false, originBottom = false }) {
  const W = wPx / PPU;
  const H = hPx / PPU;
  const inner = new THREE.Group();
  const lift = originBottom ? H / 2 : 0;

  const frontH = (head + hPx + ext) / PPU;
  const fm = new THREE.Mesh(new THREE.PlaneGeometry(W, frontH), faceMaterial(front.tex, translucent));
  fm.position.set(0, lift + H / 2 + head / PPU - frontH / 2, dz / 2);
  inner.add(fm);

  const tg = new THREE.PlaneGeometry(W, dz);
  tg.rotateX(-Math.PI / 2);
  const tm = new THREE.Mesh(tg, faceMaterial(top.tex, translucent));
  tm.position.set(0, lift + H / 2, 0);
  inner.add(tm);

  const leftH = (hPx + leftExt) / PPU;
  const lg = new THREE.PlaneGeometry(dz, leftH);
  lg.rotateY(-Math.PI / 2);
  const lm = new THREE.Mesh(lg, faceMaterial(left.tex, translucent));
  lm.position.set(-W / 2, lift + H / 2 - leftH / 2, 0);
  inner.add(lm);

  // Snap on the top-left-front corner: every other corner is a whole number of pixels away.
  return wrapSnapped(inner, -W / 2, lift + H / 2, dz / 2);
}

// Dressed stone for walls and boulders, so barriers read as built things rather than terrain
const STONE = {
  meadow: { main: '#8f8ba6', dark: '#67627f', hi: '#c6c3da', mortar: '#474260' },
};

function stoneOf(artKey) {
  if (STONE[artKey]) return STONE[artKey];
  const b = ART_BIOMES[artKey];
  return { main: shade(b.tileMain, 1.5), dark: shade(b.tileMain, 1.1), hi: shade(b.tileMain, 1.95), mortar: b.tileDark };
}

function paintBricks(ctx, w, h, st, brickW, shadeF) {
  const main = shade(st.main, shadeF);
  const dark = shade(st.dark, shadeF);
  const mortar = shade(st.mortar, shadeF);
  px(ctx, 0, 0, w, h, main);
  for (let y = 0, row = 0; y < h; y += 8, row++) {
    px(ctx, 0, y + 7, w, 1, mortar);
    px(ctx, 0, y + 6, w, 1, dark);
    for (let x = row % 2 === 0 ? 0 : -brickW / 2; x < w; x += brickW) {
      px(ctx, x + brickW - 1, y, 1, 7, mortar);
      px(ctx, x, y, brickW - 1, 1, shade(st.hi, shadeF * 0.92));
    }
  }
}

function tileRows(ctx, wPx, totalPx, artKey, pick) {
  const cols = Math.ceil(wPx / 16);
  const rows = Math.ceil(totalPx / 16);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) drawTile(ctx, pick(r), c, r, artKey, 0, {}, false);
  }
}

function drawWaterline(ctx, wPx, y, b) {
  if (!b.water) return;
  px(ctx, 0, y - 3, wPx, 3, '#00000033');
  for (let x = 0; x < wPx; x += 7) px(ctx, x + 1, y - 1, 4, 1, b.water.foam);
}

function paintFront(kind, wPx, hPx, ext, artKey, cfg, seaRow) {
  const b = ART_BIOMES[artKey];
  const grassy = kind === 'island';
  const head = grassy ? HEADROOM : 0;
  const total = hPx + ext;
  const c = makeCanvasTex(wPx, head + total);
  const { ctx } = c;
  ctx.translate(0, head);

  if (kind === 'island') {
    tileRows(ctx, wPx, total, artKey, (r) => (r === 0 ? TILES.TOP_GRASS : TILES.SOLID));
  } else if (kind === 'ice') {
    tileRows(ctx, wPx, total, artKey, (r) => (r === 0 ? TILES.ICE : TILES.SOLID));
  } else if (kind === 'solid_wall') {
    const st = stoneOf(artKey);
    paintBricks(ctx, wPx, total, st, 16, 1);
    px(ctx, 0, 0, wPx, 2, st.hi);
    px(ctx, 0, 0, 1, total, st.hi);
  } else if (kind === 'kick') {
    // Kick wall: a sprung panel, chevrons pointing the way up
    px(ctx, 0, 0, wPx, total, '#14323f');
    px(ctx, 1, 0, wPx - 2, total, '#1f5d6e');
    const cx = Math.floor(wPx / 2);
    for (let y = 6; y < total - 6; y += 14) {
      for (let k = 0; k < 5; k++) {
        px(ctx, cx - 1 - k, y + k, 2, 2, '#7dffd8');
        px(ctx, cx - 1 + k, y + k, 2, 2, '#7dffd8');
      }
    }
    px(ctx, 0, 0, wPx, 2, '#b6fff0');
    px(ctx, 0, 0, 1, total, '#3fe0c5');
    px(ctx, wPx - 1, 0, 1, total, '#0d2430');
  } else if (kind === 'cracked') {
    tileRows(ctx, wPx, total, artKey, () => TILES.CRACKED);
  } else if (kind === 'crumble') {
    px(ctx, 0, 0, wPx, hPx, '#85705d');
    px(ctx, 1, 1, wPx - 2, 4, '#b59b82');
    for (let x = 4; x < wPx - 2; x += 9) px(ctx, x, 4, 2, hPx - 5, '#3b2e24');
    px(ctx, 0, hPx - 1, wPx, 1, '#3b2e24');
  } else if (kind === 'phantom') {
    tileRows(ctx, wPx, total, artKey, () => TILES.PHANTOM_WALL);
  } else if (kind === 'hazard') {
    const lava = artKey === 'citadel' || artKey === 'sanctum';
    px(ctx, 0, 0, wPx, total, lava ? '#e63946' : '#8f2de2');
    px(ctx, 0, 0, wPx, 3, lava ? '#ffba08' : '#e07aff');
  } else if (kind === 'moving') {
    px(ctx, 0, 0, wPx, hPx, '#42578a');
    px(ctx, 0, 0, wPx, 3, '#7ceeff');
    px(ctx, 2, hPx - 2, wPx - 4, 2, '#1f2b47');
    for (let x = 6; x < wPx - 4; x += 12) px(ctx, x, 5, 2, 2, '#ffd452');
  } else if (kind === 'platform') {
    const p = b.plank;
    px(ctx, 0, 0, wPx, hPx, p.main);
    px(ctx, 0, 0, wPx, 2, p.hi);
    px(ctx, 0, hPx - 2, wPx, 2, p.dark);
    for (let x = 0; x < wPx; x += 16) {
      px(ctx, x, 2, 1, hPx - 4, p.dark);
      px(ctx, x + 3, 4, 1, 1, p.dot);
      px(ctx, x + 12, 4, 1, 1, p.dot);
    }
    // Stilts down into the water on the two front corners
    if (ext > 0) {
      for (const x of [2, wPx - 5]) {
        px(ctx, x, hPx, 3, ext, p.dark);
        px(ctx, x, hPx, 1, ext, p.main);
      }
    }
  } else if (kind.startsWith('gate_')) {
    const col = GATE_COL[kind] || '#4de8ff';
    px(ctx, 0, 0, wPx, hPx, '#1a2038');
    px(ctx, 3, 0, wPx - 6, hPx, col);
    px(ctx, Math.floor(wPx / 2) - 1, 0, 2, hPx, '#ffffff');
    for (let y = 14; y < hPx; y += 24) px(ctx, 0, y, wPx, 2, '#0d1221');
  }

  if (kind === 'island' || kind === 'ice' || kind === 'solid_wall') {
    px(ctx, wPx - 1, grassy ? 4 : 0, 1, total, kind === 'solid_wall' ? stoneOf(artKey).mortar : shade(b.tileDark, 0.8));
    if (seaRow != null) drawWaterline(ctx, wPx, seaRow, b);
    else if (kind !== 'solid_wall') {
      // Floating island: nibble a ragged underside out of the bottom rows
      for (let x = 0; x < wPx; x += 4) {
        const cut = Math.floor(hash2(x, cfg.x, cfg.z) * 11);
        ctx.clearRect(x, total - cut, 4, cut);
      }
    }
  }
  c.tex.needsUpdate = true;
  return { ...c, head };
}

function paintTop(kind, wPx, dPx, artKey, cfg) {
  const b = ART_BIOMES[artKey];
  const c = makeCanvasTex(wPx, dPx);
  const { ctx } = c;
  const speck = (n, col, w = 2) => {
    for (let i = 0; i < n; i++) {
      px(ctx, Math.floor(hash2(i, cfg.x, 1) * (wPx - w)), Math.floor(hash2(i, cfg.z + 3, 2) * (dPx - 1)), w, 1, col);
    }
  };

  if (kind === 'island') {
    // Faint 16x8 checker gives the top a tiled, readable sense of depth
    const a = b.tileTop;
    const a2 = shade(b.tileTop, 0.93);
    for (let y = 0; y < dPx; y += 8) {
      for (let x = 0; x < wPx; x += 16) px(ctx, x, y, 16, 8, ((x / 16 + y / 8) & 1) === 0 ? a : a2);
    }
    const area = (wPx * dPx) / 256;
    speck(Math.round(area * 1.6), b.tileTopHi);
    speck(Math.round(area * 1.1), shade(b.tileTop, 0.78));
    px(ctx, 0, 0, wPx, 1, shade(b.tileTop, 0.7));
    px(ctx, 0, 0, 1, dPx, shade(b.tileTop, 0.78));
    px(ctx, wPx - 1, 0, 1, dPx, shade(b.tileTop, 0.7));
    px(ctx, 0, dPx - 1, wPx, 1, b.tileTopHi);
  } else if (kind === 'ice') {
    px(ctx, 0, 0, wPx, dPx, '#a6f4ff');
    speck(Math.round((wPx * dPx) / 160), '#ffffff', 4);
    speck(Math.round((wPx * dPx) / 220), '#5cc8ff', 3);
    px(ctx, 0, 0, wPx, 1, '#5cc8ff');
    px(ctx, 0, dPx - 1, wPx, 1, '#ffffff');
  } else if (kind === 'platform') {
    const p = b.plank;
    px(ctx, 0, 0, wPx, dPx, p.hi);
    for (let x = 0; x < wPx; x += 8) px(ctx, x, 0, 1, dPx, p.main);
    px(ctx, 0, 0, wPx, 1, p.dark);
    px(ctx, 0, dPx - 1, wPx, 1, shade(p.hi, 1.12));
  } else if (kind === 'moving') {
    px(ctx, 0, 0, wPx, dPx, '#42578a');
    px(ctx, 2, 1, wPx - 4, dPx - 2, '#7ceeff');
    px(ctx, 4, 2, wPx - 8, dPx - 4, '#5cc8ff');
    for (let x = 8; x < wPx - 6; x += 12) px(ctx, x, Math.floor(dPx / 2) - 1, 3, 2, '#ffd452');
  } else if (kind === 'crumble') {
    px(ctx, 0, 0, wPx, dPx, '#b59b82');
    speck(Math.round((wPx * dPx) / 90), '#3b2e24', 3);
    px(ctx, 0, 0, wPx, 1, '#85705d');
  } else if (kind === 'kick') {
    px(ctx, 0, 0, wPx, dPx, '#3fe0c5');
    px(ctx, 2, 1, wPx - 4, dPx - 2, '#7dffd8');
    px(ctx, 0, 0, wPx, 1, '#1f5d6e');
    px(ctx, 0, dPx - 1, wPx, 1, '#b6fff0');
  } else if (kind === 'cracked') {
    px(ctx, 0, 0, wPx, dPx, '#997c68');
    speck(Math.round((wPx * dPx) / 60), '#2b1e18', 3);
    px(ctx, 1, 1, wPx - 2, 1, '#ffe14d');
  } else if (kind === 'phantom') {
    px(ctx, 0, 0, wPx, dPx, '#d8b8ff');
    px(ctx, 1, 1, wPx - 2, dPx - 2, '#8c4dff');
  } else if (kind === 'hazard') {
    const lava = artKey === 'citadel' || artKey === 'sanctum';
    px(ctx, 0, 0, wPx, dPx, lava ? '#ffba08' : '#e07aff');
    speck(Math.round((wPx * dPx) / 70), lava ? '#e63946' : '#8f2de2', 4);
    speck(Math.round((wPx * dPx) / 140), '#ffffff', 2);
  } else if (kind.startsWith('gate_')) {
    const col = GATE_COL[kind] || '#4de8ff';
    px(ctx, 0, 0, wPx, dPx, '#1a2038');
    px(ctx, 2, 1, wPx - 4, dPx - 2, col);
    px(ctx, Math.floor(wPx / 2) - 1, 1, 2, dPx - 2, '#ffffff');
  } else {
    // solid_wall and anything unknown: a stone cap
    const st = stoneOf(artKey);
    px(ctx, 0, 0, wPx, dPx, st.hi);
    for (let y = 3; y < dPx; y += 4) px(ctx, 1, y, wPx - 2, 1, st.main);
    px(ctx, 0, 0, wPx, 1, st.main);
    px(ctx, 0, 0, 1, dPx, st.dark);
    px(ctx, wPx - 1, 0, 1, dPx, st.main);
  }
  c.tex.needsUpdate = true;
  return c;
}

function paintLeft(kind, sPx, hPx, ext, artKey, seaRow) {
  const b = ART_BIOMES[artKey];
  const total = hPx + ext;
  const c = makeCanvasTex(sPx, total);
  const { ctx } = c;

  if (kind === 'island' || kind === 'ice' || kind === 'solid_wall') {
    if (kind === 'solid_wall') {
      paintBricks(ctx, sPx, total, stoneOf(artKey), 8, 0.78);
    } else {
      px(ctx, 0, 0, sPx, total, shade(b.tileMain, 0.72));
      for (let y = 9; y < total; y += 8) px(ctx, 0, y, sPx, 1, shade(b.tileDark, 0.85));
    }
    if (kind === 'island') {
      px(ctx, 0, 0, sPx, 4, shade(b.tileTop, 0.7));
      px(ctx, 0, 0, sPx, 1, shade(b.tileTop, 0.85));
    } else if (kind === 'ice') {
      px(ctx, 0, 0, sPx, 4, '#5cc8ff');
    } else {
      px(ctx, 0, 0, sPx, 1, stoneOf(artKey).main);
    }
    if (seaRow != null) drawWaterline(ctx, sPx, seaRow, b);
  } else if (kind === 'kick') {
    px(ctx, 0, 0, sPx, total, '#17485a');
    const cx = Math.floor(sPx / 2);
    for (let y = 6; y < total - 6; y += 14) {
      for (let k = 0; k < 4; k++) {
        px(ctx, cx - 1 - k, y + k, 2, 2, '#5fd9c0');
        px(ctx, cx - 1 + k, y + k, 2, 2, '#5fd9c0');
      }
    }
    px(ctx, 0, 0, sPx, 1, '#b6fff0');
    px(ctx, sPx - 1, 0, 1, total, '#0d2430');
  } else if (kind.startsWith('gate_')) {
    const col = GATE_COL[kind] || '#4de8ff';
    px(ctx, 0, 0, sPx, hPx, '#1a2038');
    for (let x = 2; x < sPx - 1; x += 5) {
      px(ctx, x, 0, 2, hPx, col);
      px(ctx, x, 0, 1, hPx, '#ffffff');
    }
    for (let y = 14; y < hPx; y += 24) px(ctx, 0, y, sPx, 2, '#0d1221');
    px(ctx, 0, 0, sPx, 2, shade(col, 0.6));
  } else {
    const base =
      kind === 'platform' ? b.plank.dark :
      kind === 'moving' ? '#2c3b63' :
      kind === 'crumble' ? '#5e4f41' :
      kind === 'cracked' ? '#5e4c40' :
      kind === 'phantom' ? '#6a3acc' :
      kind === 'hazard' ? (artKey === 'citadel' || artKey === 'sanctum' ? '#a3212e' : '#5f1aa0') :
      shade(b.tileMain, 0.72);
    px(ctx, 0, 0, sPx, hPx, base);
    px(ctx, 0, 0, sPx, 1, shade(base, 1.35));
  }
  c.tex.needsUpdate = true;
  return c;
}

/**
 * Builds a level block as pixel art. `seaY` is the water surface in realms that have one; islands,
 * walls and platform stilts are drawn down to it so nothing appears to hover over the water.
 */
export function buildPixelBlock(cfg, artKey, seaY = null) {
  const { w, h, d, kind } = cfg;
  const wPx = Math.max(2, Math.round(w * PPU));
  const hPx = Math.max(2, Math.round(h * PPU));
  const dz = Math.max(0.25, Math.round(d * 4) / 4);
  const dPx = dz * TOP_PPU;
  const sPx = dz * SIDE_PPU;

  // How many extra pixel rows are needed to reach (and dip 2px under) the water
  let ext = 0;
  let seaRow = null;
  const reachesSea = seaY != null && !cfg.decor && (kind === 'island' || kind === 'ice' || kind === 'solid_wall' || kind === 'platform');
  if (reachesSea) {
    const bottom = cfg.y - h / 2;
    const gap = Math.round((bottom - seaY) * PPU);
    if (gap > -hPx) {
      ext = Math.max(0, gap + 2);
      seaRow = hPx + gap;
    }
  }
  const leftExt = kind === 'platform' ? 0 : ext;

  const front = paintFront(kind, wPx, hPx, ext, artKey, cfg, kind === 'platform' ? null : seaRow);
  const top = paintTop(kind, wPx, dPx, artKey, cfg);
  const left = paintLeft(kind, sPx, hPx, leftExt, artKey, kind === 'platform' ? null : seaRow);

  return assembleBox({
    wPx, hPx, dz, front, top, left,
    head: front.head, ext, leftExt,
    translucent: kind === 'phantom',
  });
}

/** Pushable rune crate: a real box, so it reads correctly from the front, top and side. */
export function buildPixelCrate() {
  const S = 20;
  const front = makeCanvasTex(S, S);
  drawEntity(front.ctx, { type: 'crate', x: 0, y: 0, w: S, h: S }, 0);
  px(front.ctx, 8, 8, 4, 4, '#ffd452');
  px(front.ctx, 9, 9, 2, 2, '#fff5cc');
  front.tex.needsUpdate = true;

  const top = makeCanvasTex(S, 10);
  px(top.ctx, 0, 0, S, 10, '#4a3222');
  px(top.ctx, 1, 1, S - 2, 8, '#c9976f');
  px(top.ctx, 2, 2, S - 4, 6, '#b98761');
  px(top.ctx, 9, 1, 2, 8, '#8c6142');
  top.tex.needsUpdate = true;

  const left = makeCanvasTex(5, S);
  px(left.ctx, 0, 0, 5, S, '#4a3222');
  px(left.ctx, 1, 1, 3, S - 2, '#6e4a32');
  px(left.ctx, 1, 9, 3, 2, '#4a3222');
  left.tex.needsUpdate = true;

  return assembleBox({ wPx: S, hPx: S, dz: 1.25, front, top, left, originBottom: true });
}

/**
 * Water that fills a ground-level realm between its islands. Falling in costs a heart.
 * Returns { mesh, update(time) }.
 */
export function buildWater(artKey, minX, maxX, seaY, zFar, zNear) {
  const b = ART_BIOMES[artKey];
  if (!b.water) return null;
  const TW = 32;
  const TH = 16;
  const c = makeCanvasTex(TW, TH);
  c.tex.wrapS = THREE.RepeatWrapping;
  c.tex.wrapT = THREE.RepeatWrapping;

  const lenX = Math.ceil((maxX - minX) / 2) * 2;
  const lenZ = Math.ceil((zNear - zFar) / 2) * 2;
  c.tex.repeat.set((lenX * PPU) / TW, (lenZ * TOP_PPU) / TH);

  const geo = new THREE.PlaneGeometry(lenX, lenZ);
  geo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshBasicMaterial({ map: c.tex, toneMapped: false });
  mat.userData.ownsMap = true;
  const mesh = wrapSnapped(new THREE.Mesh(geo, mat));
  mesh.position.set(Math.round((minX + maxX) / 2), seaY, Math.round((zFar + zNear) / 2));

  let lastStep = -1;
  const update = (time) => {
    const step = Math.floor(time * 5);
    if (step === lastStep) return;
    lastStep = step;
    const { ctx } = c;
    px(ctx, 0, 0, TW, TH, b.water.deep);
    for (let i = 0; i < 6; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const x = (((i * 13 + step * dir) % TW) + TW) % TW;
      const y = (i * 5 + 2) % TH;
      px(ctx, x, y, 7, 1, b.water.mid);
      px(ctx, x - TW, y, 7, 1, b.water.mid);
    }
    const g = step % 4;
    px(ctx, 6 + g * 2, 4, 2, 1, b.water.glint);
    px(ctx, 22 - g, 11, 2, 1, b.water.glint);
    if (g === 0) px(ctx, 15, 7, 1, 1, b.water.foam);
    c.tex.needsUpdate = true;
  };
  update(0);
  return { mesh, update, farZ: mesh.position.z - lenZ / 2 };
}
