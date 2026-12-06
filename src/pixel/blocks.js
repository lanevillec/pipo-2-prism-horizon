import * as THREE from 'three';
import { PPU, TOP_PPU, SIDE_PPU } from './view.js';
import { px, drawEntity } from './pixelArt.js';
import { ART_BIOMES, shade, hash2, mixHex, ditherGradient } from './palette.js';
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
function assembleBox({ wPx, hPx, dz, front, top, left, head = 0, ext = 0, leftExt = 0, translucent = false, originBottom = false }) {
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

/** One 16px square of a block face: soil with the realm's texture, turf, ice, cracked rock or phantom. */
function paintTile(ctx, kind, tx, ty, artKey) {
  const b = ART_BIOMES[artKey];
  const x = tx * 16;
  const y = ty * 16;

  if (kind === 'soil' || kind === 'turf') {
    px(ctx, x, y, 16, 16, b.tileMain);
    // Bespoke pixel block texture per Area!
    if (artKey === 'ruins') {
      // Carved ancient temple stone masonry with recessed mortar!
      px(ctx, x, y + 7, 16, 1, b.tileDark);
      px(ctx, x, y + 15, 16, 1, b.tileDark);
      px(ctx, x + (ty % 2 === 0 ? 7 : 3), y, 1, 8, b.tileDark);
      px(ctx, x + (ty % 2 === 0 ? 12 : 10), y + 8, 1, 8, b.tileDark);
      if ((tx + ty) % 5 === 0) px(ctx, x + 2, y + 9, 4, 2, '#ffd45244'); // faded gold carving
    } else if (artKey === 'caverns') {
      // Faceted dark basalt + sparkling gem flecks!
      px(ctx, x, y + 16 - 2, 16, 2, b.tileDark);
      px(ctx, x + 16 - 2, y, 2, 16, b.tileDark);
      px(ctx, x + 2, y + 5, 5, 4, '#212d52');
      if ((tx * 7 + ty * 3) % 4 === 0) {
        px(ctx, x + 9, y + 7, 3, 2, '#78f5ff99');
        px(ctx, x + 10, y + 7, 1, 1, '#ffffff');
      } else if ((tx + ty) % 5 === 0) {
        px(ctx, x + 4, y + 10, 2, 2, '#c57dff88');
      }
    } else if (artKey === 'sky') {
      // Gleaming fluted marble temple blocks with soft pillars!
      px(ctx, x + 3, y, 2, 16, '#998da8');
      px(ctx, x + 10, y, 2, 16, '#998da8');
      px(ctx, x, y + 16 - 2, 16, 2, b.tileDark);
      px(ctx, x + 1, y + 1, 1, 16 - 3, '#c4b8d6');
    } else if (artKey === 'starbloom') {
      // Twisted dark forest bark + glowing neon mint/rose mycelium veins!
      px(ctx, x, y + 16 - 2, 16, 2, b.tileDark);
      px(ctx, x + 4, y + 2, 2, 12, b.tileDark);
      px(ctx, x + 11, y + 4, 2, 10, b.tileDark);
      if ((tx + ty) % 3 === 0) {
        px(ctx, x + 6, y + 6, 4, 1, '#5effc888');
        px(ctx, x + 9, y + 7, 1, 4, '#5effc888');
      }
    } else if (artKey === 'citadel' || artKey === 'sanctum') {
      // Forged obsidian plates + pulsing molten lava/gold seams!
      px(ctx, x, y + 16 - 1, 16, 1, b.tileDark);
      px(ctx, x + 16 - 1, y, 1, 16, b.tileDark);
      px(ctx, x + 2, y + 2, 16 - 4, 16 - 4, '#2c1e33');
      if ((tx * 5 + ty * 3) % 4 === 0) {
        const lavaCol = artKey === 'sanctum' ? '#ffd45277' : '#ff4d4d77';
        px(ctx, x + 4, y + 7, 8, 1, lavaCol);
        px(ctx, x + 8, y + 4, 1, 6, lavaCol);
      }
    } else {
      // Meadow: soft earthen soil with speckled pebbles!
      px(ctx, x, y + 16 - 2, 16, 2, b.tileDark);
      px(ctx, x + 16 - 2, y, 2, 16, b.tileDark);
      if ((tx + ty) % 2 === 0) {
        px(ctx, x + 3, y + 6, 4, 3, b.tileDark);
        px(ctx, x + 10, y + 10, 3, 2, '#a8704c');
        px(ctx, x + 10, y + 10, 2, 1, '#c48a60');
      } else {
        px(ctx, x + 8, y + 6, 4, 3, b.tileDark);
        px(ctx, x + 2, y + 11, 3, 2, '#a8704c');
        px(ctx, x + 2, y + 11, 2, 1, '#c48a60');
      }
    }

    if (kind === 'turf') {
      px(ctx, x, y, 16, 4, b.tileTop);
      px(ctx, x, y, 16, 2, b.tileTopHi);
      if (artKey === 'sky' || artKey === 'sanctum') {
        // Ornate golden balustrade notches along top trim!
        px(ctx, x + 3, y + 4, 3, 2, '#d99e26');
        px(ctx, x + 10, y + 4, 3, 2, '#d99e26');
      } else {
        px(ctx, x + 2, y + 4, 3, 2, b.tileTop);
        px(ctx, x + 10, y + 4, 4, 2, b.tileTop);
      }

      // Animated tiny pixel surface foliage / crystal shoots / embers!
      const hash = (tx * 31 + ty * 17) % 11;
      if (hash < 4) {
        const sway = Math.round(Math.sin(tx * 0.7) * 0.6);
        const gx = x + 3 + hash * 3;
        if (artKey === 'meadow') {
          px(ctx, gx + sway, y - 2, 1, 2, b.tileTopHi);
          px(ctx, gx + 2, y - 3, 1, 3, b.tileTop);
          if (hash === 1) px(ctx, gx + 2, y - 4, 2, 1, '#ffd452');
          if (hash === 3) px(ctx, gx + 1, y - 4, 2, 1, '#ff96c5');
        } else if (artKey === 'caverns') {
          px(ctx, gx, y - 3, 2, 3, '#78f5ffaa');
          px(ctx, gx, y - 4, 1, 1, '#ffffff');
        } else if (artKey === 'starbloom') {
          px(ctx, gx + 1, y - 2, 1, 2, '#ffc2ea');
          px(ctx, gx, y - 4, 3, 2, hash % 2 === 0 ? '#5effc8' : '#ff70c8');
        } else if (artKey === 'citadel' || artKey === 'sanctum') {
          px(ctx, gx, y - 2, 2, 2, hash === 0 ? '#ffd452aa' : '#ff5775aa');
        } else {
          px(ctx, gx + sway, y - 2, 2, 2, b.tileTopHi);
        }
      }
    }
    return;
  }

  if (kind === 'cracked') {
    px(ctx, x, y, 16, 16, '#7a6354');
    px(ctx, x + 1, y + 1, 16 - 2, 16 - 2, '#997c68');
    // Crack lines
    px(ctx, x + 4, y + 2, 2, 5, '#2b1e18');
    px(ctx, x + 6, y + 6, 4, 2, '#2b1e18');
    px(ctx, x + 9, y + 8, 2, 5, '#2b1e18');
    px(ctx, x + 3, y + 10, 5, 2, '#ffe14d');
    return;
  }

  if (kind === 'phantom') {
    const pulse = Math.sin(ty) * 0.25 + 0.65;
    ctx.save();
    ctx.globalAlpha = pulse;
    px(ctx, x + 1, y, 16 - 2, 16, '#8c4dff');
    px(ctx, x + 4, y, 16 - 8, 16, '#d8b8ff');
    px(ctx, x + 6, y + ((ty * 5) % 12), 4, 3, '#ffffff');
    ctx.restore();
    return;
  }

  if (kind === 'ice') {
    // Shimmering Glacier Ice Floor (Crystal Caverns!)
    px(ctx, x, y, 16, 16, '#2b6cb8');
    px(ctx, x, y, 16, 4, '#a6f4ff');
    px(ctx, x, y + 4, 16, 3, '#5cc8ff');
    px(ctx, x + 2, y + 1, 5, 1, '#ffffff');
    px(ctx, x + 10, y + 2, 4, 1, '#ffffff');
    px(ctx, x + 3, y + 8, 4, 2, '#78e6ff88');
    px(ctx, x + 10, y + 11, 3, 2, '#1a3f7a');
    return;
  }
}

function tileRows(ctx, wPx, totalPx, artKey, pick) {
  const cols = Math.ceil(wPx / 16);
  const rows = Math.ceil(totalPx / 16);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) paintTile(ctx, pick(r), c, r, artKey);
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
    tileRows(ctx, wPx, total, artKey, (r) => (r === 0 ? 'turf' : 'soil'));
  } else if (kind === 'ice') {
    tileRows(ctx, wPx, total, artKey, (r) => (r === 0 ? 'ice' : 'soil'));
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
    tileRows(ctx, wPx, total, artKey, () => 'cracked');
  } else if (kind === 'crumble') {
    px(ctx, 0, 0, wPx, hPx, '#85705d');
    px(ctx, 1, 1, wPx - 2, 4, '#b59b82');
    for (let x = 4; x < wPx - 2; x += 9) px(ctx, x, 4, 2, hPx - 5, '#3b2e24');
    px(ctx, 0, hPx - 1, wPx, 1, '#3b2e24');
  } else if (kind === 'phantom') {
    tileRows(ctx, wPx, total, artKey, () => 'phantom');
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

  if (kind === 'island' || kind === 'ice') {
    // The cliff is lit from above: a bright band under the turf, deepening shade below it
    const body = total - 4;
    px(ctx, 0, 4, wPx, 1, '#0a082030');
    px(ctx, 0, 5, wPx, 3, '#ffffff14');
    for (let y = 4 + Math.round(body * 0.45); y < total; y++) {
      const f = (y - 4 - body * 0.45) / (body * 0.55);
      const a = f < 0.34 ? '14' : f < 0.67 ? '26' : '38';
      // (the steps are dithered into each other on alternate pixels)
      const edge = Math.abs(f - 0.34) < 0.03 || Math.abs(f - 0.67) < 0.03;
      if (edge) for (let x = y & 1; x < wPx; x += 2) px(ctx, x, y, 1, 1, '#0a0820' + a);
      else px(ctx, 0, y, wPx, 1, '#0a0820' + a);
    }
    if (grassy) {
      // Turf hangs over the lip in uneven tongues rather than a ruled edge
      for (let x = 0; x < wPx; ) {
        const r = hash2(x, cfg.x, 7);
        const w = 2 + Math.floor(r * 4);
        const len = 1 + Math.floor(hash2(x, cfg.z, 9) * 4);
        px(ctx, x, 4, w, len, b.tileTop);
        px(ctx, x, 4 + len, w, 1, shade(b.tileTop, 0.72));
        x += w + 1 + Math.floor(r * 3);
      }
      px(ctx, 0, 0, wPx, 1, mixHex(b.tileTopHi, '#ffffff', 0.35));
    }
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
    // A 16x8 checker gives the top a tiled, readable sense of depth: faint on living ground,
    // firmer on built floors
    const living = artKey === 'meadow' || artKey === 'starbloom';
    const a = b.tileTop;
    const a2 = shade(b.tileTop, living ? 0.955 : 0.93);
    for (let y = 0; y < dPx; y += 8) {
      for (let x = 0; x < wPx; x += 16) px(ctx, x, y, 16, 8, ((x / 16 + y / 8) & 1) === 0 ? a : a2);
    }
    const area = (wPx * dPx) / 256;
    const at = (i, k, span) => Math.floor(hash2(i, cfg.x + k, cfg.z + k * 3) * Math.max(1, span));
    if (living) {
      // Soft patches of sun and shade, then tufts
      const sun = mixHex(a, b.tileTopHi, 0.4);
      const dim = shade(a, 0.88);
      for (let i = 0; i < Math.round(area * 1.1); i++) {
        const w = 6 + at(i, 5, 9);
        const x = at(i, 1, wPx - w);
        const y = at(i, 2, dPx - 3);
        const col = i % 3 === 0 ? dim : sun;
        px(ctx, x + 1, y, w - 2, 1, col);
        px(ctx, x, y + 1, w, 1, col);
        px(ctx, x + 2, y + 2, w - 4, 1, col);
      }
      for (let i = 0; i < Math.round(area * 1.5); i++) {
        const x = at(i, 11, wPx - 3);
        const y = at(i, 12, dPx - 2);
        px(ctx, x, y, 1, 2, b.tileTopHi);
        px(ctx, x + 2, y + 1, 1, 1, b.tileTopHi);
        px(ctx, x + 1, y + 1, 1, 1, shade(a, 0.74));
      }
    } else {
      speck(Math.round(area * 1.6), b.tileTopHi);
    }
    speck(Math.round(area * 0.8), shade(b.tileTop, 0.78));
    // Rim: shaded at the back and sides, catching the light along the front lip
    px(ctx, 0, 0, wPx, 1, shade(b.tileTop, 0.7));
    px(ctx, 0, 1, wPx, 1, shade(b.tileTop, 0.88));
    px(ctx, 0, 0, 1, dPx, shade(b.tileTop, 0.78));
    px(ctx, wPx - 1, 0, 1, dPx, shade(b.tileTop, 0.7));
    px(ctx, 0, dPx - 2, wPx, 1, mixHex(a, b.tileTopHi, 0.6));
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
    if (kind !== 'solid_wall') {
      for (let y = Math.round(total * 0.5); y < total; y++) px(ctx, 0, y, sPx, 1, y > total * 0.78 ? '#0a082030' : '#0a082018');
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

  const box = assembleBox({
    wPx, hPx, dz, front, top, left,
    head: front.head, ext, leftExt,
    translucent: kind === 'phantom',
  });
  if (seaRow != null && (kind === 'island' || kind === 'ice')) {
    const shelf = buildShallows(wPx, dPx, dz, artKey, cfg);
    if (shelf) {
      // (a pixel above the sea: the block and the sea are each snapped to the pixel grid on
      // their own, so anything closer could end up under it)
      shelf.position.y = seaY - cfg.y + 0.07;
      box.userData.snap.inner.add(shelf);
    }
  }
  return box;
}

const SHELF = 16; // how far the shallows reach out from an island, in pixels of x

/**
 * The pale shelf of shallow water round an island that stands in the sea: a flat sheet at the
 * waterline, a little larger than the island, its outer edge dithered away into the deep.
 */
function buildShallows(wPx, dPx, dz, artKey, cfg) {
  const w = ART_BIOMES[artKey].water;
  if (!w || !w.shallow) return null;
  const mz = SHELF / 2; // the same reach in depth, in top-face pixels
  const W = wPx + SHELF * 2;
  const D = dPx + mz * 2;
  const c = makeCanvasTex(W, D);
  const { ctx } = c;
  const pale = mixHex(w.shallow, w.foam, 0.3);
  px(ctx, 0, 0, W, D, w.shallow);
  // A paler band hugging the shore
  px(ctx, SHELF - 4, mz - 2, wPx + 8, dPx + 4, pale);
  px(ctx, SHELF - 2, mz - 1, wPx + 4, dPx + 2, mixHex(w.shallow, w.foam, 0.55));
  // Outer edge: ragged, then dithered, so it melts into the open water
  const hole = (x, y) => ctx.clearRect(x, y, 1, 1);
  for (let y = 0; y < D; y++) {
    for (let x = 0; x < W; x++) {
      const ex = Math.min(x, W - 1 - x) / 2; // in the same units as depth pixels
      const ey = Math.min(y, D - 1 - y);
      const corner = ex < 4 && ey < 4 ? Math.hypot(4 - ex, 4 - ey) - 4 : -1;
      const edge = Math.min(ex, ey) - Math.max(0, corner) - hash2(Math.floor(x / 6), Math.floor(y / 3), cfg.x) * 1.6;
      if (edge < 0.6) hole(x, y);
      else if (edge < 2.2 && ((x + y) & 1) === 0) hole(x, y);
      else if (edge < 3.4 && (x & 3) === 0 && (y & 1) === 0) hole(x, y);
    }
  }
  c.tex.needsUpdate = true;
  const geo = new THREE.PlaneGeometry(W / PPU, dz + (mz * 2) / TOP_PPU);
  geo.rotateX(-Math.PI / 2);
  // Drawn straight after the sea and without writing depth, so it only ever tints the water:
  // shadows, rings and anything else at the waterline still draw over it
  const mat = faceMaterial(c.tex);
  mat.depthWrite = false;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -6;
  return mesh;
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
  const wc = b.water;
  const lenX = Math.ceil((maxX - minX) / 2) * 2;
  const lenZ = Math.ceil((zNear - zFar) / 2) * 2;
  const geo = new THREE.PlaneGeometry(lenX, lenZ);
  geo.rotateX(-Math.PI / 2);

  // The sea itself: pale and hazy at the horizon, deepening toward the camera. A dithered
  // gradient four pixels wide, repeated along x.
  const base = makeCanvasTex(4, lenZ * TOP_PPU);
  const far = wc.far || wc.mid;
  ditherGradient(base.canvas, 4, lenZ * TOP_PPU, [
    [0, far], [0.07, mixHex(far, wc.mid, 0.55)], [0.2, wc.mid], [0.52, wc.deep], [1, shade(wc.deep, 0.9)],
  ]);
  base.tex.wrapS = THREE.RepeatWrapping;
  base.tex.repeat.set((lenX * PPU) / 4, 1);
  base.tex.needsUpdate = true;
  const baseMat = new THREE.MeshBasicMaterial({ map: base.tex, toneMapped: false });
  baseMat.userData.ownsMap = true;
  const sea = new THREE.Mesh(geo, baseMat);
  sea.renderOrder = -8;

  // Over it, a clear sheet carrying only the moving light: long slow swell lines and glints
  const TW = 128;
  const TH = 64;
  const c = makeCanvasTex(TW, TH);
  c.tex.wrapS = THREE.RepeatWrapping;
  c.tex.wrapT = THREE.RepeatWrapping;
  c.tex.repeat.set((lenX * PPU) / TW, (lenZ * TOP_PPU) / TH);
  const mat = new THREE.MeshBasicMaterial({ map: c.tex, toneMapped: false, transparent: true, depthWrite: false });
  mat.userData.ownsMap = true;
  const light = new THREE.Mesh(geo, mat);
  light.position.y = 0.008;
  light.renderOrder = -5;

  const inner = new THREE.Group();
  inner.add(sea, light);
  const mesh = wrapSnapped(inner);
  mesh.position.set(Math.round((minX + maxX) / 2), seaY, Math.round((zFar + zNear) / 2));

  const SWELLS = 30;
  let lastStep = -1;
  const update = (time) => {
    const step = Math.floor(time * 4);
    if (step === lastStep) return;
    lastStep = step;
    const { ctx } = c;
    ctx.clearRect(0, 0, TW, TH);
    for (let i = 0; i < SWELLS; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const speed = 1 + (i % 3 === 0 ? 1 : 0);
      const x = (((i * 37 + step * dir * speed) % TW) + TW) % TW;
      const y = (i * 15 + 3 + (i % 4) * 2) % TH;
      const len = 7 + ((i * 5) % 9);
      for (const ox of [0, -TW]) {
        px(ctx, x + ox, y, len, 1, '#ffffff2c');
        px(ctx, x + ox + 2, y, len - 5, 1, '#ffffff26');
      }
    }
    // Glints: each one holds for a beat, flares into a small cross, and moves on
    for (let i = 0; i < 7; i++) {
      const ph = (step + i * 3) % 12;
      if (ph > 4) continue;
      const k = Math.floor((step + i * 3) / 12);
      const gx = Math.floor(hash2(i, k, 1) * (TW - 4)) + 2;
      const gy = Math.floor(hash2(i, k, 2) * (TH - 4)) + 2;
      px(ctx, gx, gy, 2, 1, wc.glint);
      if (ph === 2) {
        px(ctx, gx - 1, gy, 4, 1, wc.glint + 'aa');
        px(ctx, gx, gy - 1, 1, 3, wc.foam);
      }
    }
    c.tex.needsUpdate = true;
  };
  update(0);
  return { mesh, update, farZ: mesh.position.z - lenZ / 2 };
}
