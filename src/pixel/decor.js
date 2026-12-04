import * as THREE from 'three';
import { PPU } from './view.js';
import { px } from './pixelArt.js';
import { ART_BIOMES, shade, hash2 } from './palette.js';
import { sharedSprite, uprightGeo, wrapSnapped, makeCanvasTex, spriteMaterial } from './sprites.js';

// Scenery sprites. All of it is non-colliding dressing: tall pieces go along the back edge of an
// island so they never hide the lane Pipo is playing in.

function drawRoundTree(ctx, v, P) {
  px(ctx, 13, 30, 6, 16, P.trunkD);
  px(ctx, 14, 30, 3, 16, P.trunk);
  px(ctx, 11, 44, 10, 2, P.trunkD);
  px(ctx, 8, 2, 16, 30, P.out);
  px(ctx, 4, 6, 24, 22, P.out);
  px(ctx, 2, 10, 28, 14, P.out);
  px(ctx, 9, 3, 14, 28, P.leafD);
  px(ctx, 5, 7, 22, 20, P.leafD);
  px(ctx, 3, 11, 26, 12, P.leafD);
  px(ctx, 9, 3, 13, 18, P.leaf);
  px(ctx, 5, 7, 18, 14, P.leaf);
  px(ctx, 3, 11, 14, 8, P.leaf);
  px(ctx, 10, 5, 8, 3, P.leafHi);
  px(ctx, 6, 9, 6, 3, P.leafHi);
  px(ctx, 18, 10, 4, 2, P.leafHi);
  px(ctx, 8, 15, 3, 2, P.leafHi);
  if (v % 2 === 1) {
    px(ctx, 20, 8, 2, 2, P.blossom);
    px(ctx, 7, 18, 2, 2, P.blossom);
    px(ctx, 15, 22, 2, 2, P.blossom);
    px(ctx, 24, 16, 2, 2, P.blossom);
    px(ctx, 12, 12, 2, 2, P.blossom);
  }
}

function drawPine(ctx, v, P) {
  px(ctx, 8, 30, 4, 8, P.trunkD);
  px(ctx, 9, 30, 2, 8, P.trunk);
  const tiers = [[1, 22, 18, 9], [3, 13, 14, 10], [5, 5, 10, 9], [8, 1, 4, 5]];
  for (const [x, y, w, h] of tiers) px(ctx, x, y, w, h, P.out);
  for (const [x, y, w, h] of tiers) px(ctx, x + 1, y + 1, w - 2, h - 2, P.leafD);
  for (const [x, y, w, h] of tiers) px(ctx, x + 1, y + 1, Math.ceil((w - 2) * 0.55), h - 4, P.leaf);
  px(ctx, 6, 7, 3, 2, P.leafHi);
  px(ctx, 4, 15, 4, 2, P.leafHi);
  px(ctx, 2, 24, 5, 2, P.leafHi);
}

function drawBush(ctx, v, P) {
  px(ctx, 2, 3, 14, 8, P.out);
  px(ctx, 0, 5, 18, 6, P.out);
  px(ctx, 5, 1, 8, 3, P.out);
  px(ctx, 3, 4, 12, 6, P.leafD);
  px(ctx, 1, 6, 16, 4, P.leafD);
  px(ctx, 6, 2, 6, 3, P.leaf);
  px(ctx, 3, 4, 9, 4, P.leaf);
  px(ctx, 5, 3, 4, 1, P.leafHi);
  if (v % 2 === 0) {
    px(ctx, 11, 6, 2, 2, P.blossom);
    px(ctx, 4, 7, 2, 2, P.blossom);
  }
}

function drawFlowers(ctx, v, P) {
  const heads = ['#ffd452', '#ff96c5', '#ffffff', '#c57dff'];
  const a = heads[v % 4];
  const b2 = heads[(v + 1) % 4];
  px(ctx, 2, 4, 1, 4, P.leaf);
  px(ctx, 6, 3, 1, 5, P.leaf);
  px(ctx, 1, 2, 3, 2, a);
  px(ctx, 2, 3, 1, 1, '#fff5cc');
  px(ctx, 5, 1, 3, 2, b2);
  if (v % 3 === 0) px(ctx, 4, 6, 1, 2, P.leafHi);
}

function drawTuft(ctx, v, P) {
  px(ctx, 1, 2, 1, 4, P.leafHi);
  px(ctx, 3, 1, 1, 5, P.leaf);
  px(ctx, 5, 3, 1, 3, P.leafHi);
  if (v % 2 === 0) px(ctx, 6, 2, 1, 4, P.leaf);
}

function drawSignpost(ctx) {
  px(ctx, 8, 6, 3, 14, '#33241b');
  px(ctx, 9, 6, 1, 14, '#69513f');
  px(ctx, 1, 2, 15, 8, '#33241b');
  px(ctx, 2, 3, 13, 6, '#b87d56');
  px(ctx, 2, 3, 13, 1, '#d9a077');
  px(ctx, 15, 4, 2, 4, '#33241b');
  px(ctx, 16, 5, 2, 2, '#b87d56');
  px(ctx, 5, 5, 6, 2, '#33241b');
  px(ctx, 10, 4, 1, 4, '#33241b');
  px(ctx, 11, 5, 1, 2, '#33241b');
}

function drawWindmill(ctx, time) {
  // Tower
  px(ctx, 13, 24, 18, 36, '#1a2038');
  px(ctx, 14, 25, 16, 35, '#c8bfe0');
  px(ctx, 24, 25, 6, 35, '#9c92b0');
  px(ctx, 14, 25, 2, 35, '#e6defa');
  for (let y = 33; y < 58; y += 9) px(ctx, 14, y, 16, 1, '#9c92b0');
  // Roof
  px(ctx, 11, 18, 22, 7, '#3d0f24');
  px(ctx, 14, 13, 16, 6, '#3d0f24');
  px(ctx, 12, 19, 20, 5, '#d9386b');
  px(ctx, 15, 14, 14, 5, '#ff5775');
  px(ctx, 16, 15, 6, 1, '#ff96b0');
  // Door and window
  px(ctx, 19, 49, 6, 11, '#33241b');
  px(ctx, 20, 50, 4, 10, '#69513f');
  px(ctx, 20, 36, 4, 5, '#1d3663');
  px(ctx, 20, 36, 2, 2, '#6ab4c9');
  // Sails: alternate between a plus and a cross
  const cx = 22;
  const cy = 22;
  const sail = '#fff5cc';
  const frame = '#b87d56';
  if (Math.floor(time * 3) % 2 === 0) {
    px(ctx, cx - 18, cy - 2, 36, 4, frame);
    px(ctx, cx - 2, cy - 18, 4, 36, frame);
    px(ctx, cx - 18, cy - 1, 13, 4, sail);
    px(ctx, cx + 5, cy - 3, 13, 4, sail);
    px(ctx, cx - 3, cy - 18, 4, 13, sail);
    px(ctx, cx - 1, cy + 5, 4, 13, sail);
  } else {
    for (let i = -13; i <= 13; i++) {
      px(ctx, cx + i - 1, cy + i - 1, 3, 3, frame);
      px(ctx, cx + i - 1, cy - i - 1, 3, 3, frame);
    }
    for (let i = 5; i <= 13; i++) {
      px(ctx, cx + i, cy + i - 2, 3, 3, sail);
      px(ctx, cx - i - 2, cy - i, 3, 3, sail);
      px(ctx, cx + i - 2, cy - i - 2, 3, 3, sail);
      px(ctx, cx - i, cy + i, 3, 3, sail);
    }
  }
  px(ctx, cx - 2, cy - 2, 5, 5, '#ffd452');
  px(ctx, cx - 1, cy - 1, 2, 2, '#ffffff');
}

function drawButterfly(ctx, time, col) {
  const open = Math.floor(time * 9) % 2 === 0;
  px(ctx, 3, 2, 2, 3, '#1a0b1e');
  if (open) {
    px(ctx, 0, 1, 3, 4, col);
    px(ctx, 5, 1, 3, 4, col);
    px(ctx, 1, 2, 1, 1, '#ffffff');
    px(ctx, 6, 2, 1, 1, '#ffffff');
  } else {
    px(ctx, 2, 1, 1, 4, col);
    px(ctx, 5, 1, 1, 4, col);
  }
}

// Stand-ins for the realms the meadow art does not suit; these get their own pass later.
function drawCrystal(ctx, v, P) {
  px(ctx, 3, 4, 6, 14, P.out);
  px(ctx, 5, 1, 2, 4, P.out);
  px(ctx, 4, 5, 4, 12, P.leaf);
  px(ctx, 4, 5, 2, 12, P.leafHi);
  px(ctx, 5, 2, 1, 3, '#ffffff');
  if (v % 2 === 0) {
    px(ctx, 8, 10, 4, 8, P.out);
    px(ctx, 9, 11, 2, 6, P.leaf);
  }
}

function drawPillar(ctx, v, P) {
  const h = v % 2 === 0 ? 24 : 16;
  const top = 26 - h;
  px(ctx, 2, top, 10, h, P.out);
  px(ctx, 3, top + 1, 8, h - 1, P.leaf);
  px(ctx, 3, top + 1, 2, h - 1, P.leafHi);
  px(ctx, 8, top + 1, 3, h - 1, P.leafD);
  px(ctx, 1, top - 2, 12, 3, P.out);
  px(ctx, 2, top - 1, 10, 1, P.leafHi);
  px(ctx, 1, 24, 12, 2, P.out);
  if (v % 2 === 1) px(ctx, 5, top + 5, 2, 2, P.blossom);
}

function drawGlowShroom(ctx, v, P) {
  px(ctx, 5, 8, 4, 8, P.out);
  px(ctx, 6, 8, 2, 8, '#ffe8f8');
  px(ctx, 1, 3, 12, 6, P.out);
  px(ctx, 3, 1, 8, 3, P.out);
  px(ctx, 2, 4, 10, 4, P.leaf);
  px(ctx, 4, 2, 6, 3, P.leafHi);
  px(ctx, 4, 5, 2, 2, P.blossom);
  px(ctx, 9, 4, 2, 2, P.blossom);
}

// --- Realm pieces -----------------------------------------------------------------------------

function drawRubble(ctx, v, P) {
  px(ctx, 1, 4, 7, 4, P.out);
  px(ctx, 2, 5, 5, 2, P.trunk);
  px(ctx, 2, 5, 3, 1, P.leafHi);
  px(ctx, 7, 2, 6, 6, P.out);
  px(ctx, 8, 3, 4, 4, P.trunk);
  px(ctx, 8, 3, 2, 1, P.leafHi);
  if (v % 2) {
    px(ctx, 4, 1, 4, 4, P.out);
    px(ctx, 5, 2, 2, 2, P.leaf);
  }
}

function drawUrn(ctx, v, P) {
  px(ctx, 3, 0, 4, 2, P.out);
  px(ctx, 2, 2, 6, 2, P.out);
  px(ctx, 1, 4, 8, 6, P.out);
  px(ctx, 2, 10, 6, 2, P.out);
  px(ctx, 3, 1, 2, 2, '#b98a5a');
  px(ctx, 2, 4, 6, 6, '#b98a5a');
  px(ctx, 2, 4, 2, 6, '#e0b684');
  px(ctx, 2, 6, 6, 1, P.blossom);
  if (v % 2) px(ctx, 6, 3, 3, 4, P.out);
}

function drawBrokenArch(ctx, v, P) {
  px(ctx, 2, 6, 7, 24, P.out);
  px(ctx, 3, 7, 5, 23, P.leaf);
  px(ctx, 3, 7, 2, 23, P.leafHi);
  px(ctx, 1, 4, 9, 3, P.out);
  px(ctx, 2, 5, 7, 1, P.leafHi);
  px(ctx, 8, 2, 10, 5, P.out);
  px(ctx, 9, 3, 8, 3, P.leaf);
  px(ctx, 9, 3, 8, 1, P.leafHi);
  px(ctx, 16, 4, 5, 5, P.out);
  px(ctx, 17, 5, 3, 3, P.leaf);
  px(ctx, 21, 16, 7, 14, P.out);
  px(ctx, 22, 17, 5, 13, P.leaf);
  px(ctx, 22, 17, 2, 13, P.leafHi);
  px(ctx, 21, 14, 4, 3, P.out);
  px(ctx, 22, 15, 2, 2, P.leaf);
  if (v % 2) px(ctx, 24, 21, 2, 2, P.blossom);
  px(ctx, 4, 10, 1, 5, '#5fae6a');
  px(ctx, 5, 13, 1, 3, '#5fae6a');
}

function drawSnowPine(ctx) {
  px(ctx, 8, 30, 4, 8, '#1b2442');
  px(ctx, 9, 30, 2, 8, '#4a3f52');
  const tiers = [[3, 22, 14, 8], [5, 15, 10, 8], [7, 9, 6, 7], [9, 4, 2, 6]];
  for (const [x, y, w, h] of tiers) px(ctx, x - 1, y - 1, w + 2, h + 2, '#0b1a33');
  for (const [x, y, w, h] of tiers) {
    px(ctx, x, y, w, h, '#1d5a70');
    px(ctx, x, y + 2, 2, h - 2, '#2c7f96');
    px(ctx, x, y, w, 2, '#e6fbff');
    px(ctx, x + w - 2, y + 2, 1, 1, '#e6fbff');
  }
}

function spire(ctx, v, out, c, hi, d) {
  px(ctx, 5, 6, 7, 24, out);
  px(ctx, 7, 2, 3, 5, out);
  px(ctx, 6, 7, 5, 22, c);
  px(ctx, 6, 7, 2, 22, hi);
  px(ctx, 10, 7, 1, 22, d);
  px(ctx, 8, 3, 1, 4, hi);
  px(ctx, 1, 16, 5, 14, out);
  px(ctx, 2, 13, 3, 4, out);
  px(ctx, 2, 17, 3, 12, c);
  px(ctx, 2, 17, 1, 12, hi);
  px(ctx, 3, 14, 1, 3, hi);
  if (v % 2 === 0) {
    px(ctx, 11, 19, 5, 11, out);
    px(ctx, 12, 17, 3, 3, out);
    px(ctx, 12, 20, 3, 9, c);
    px(ctx, 14, 20, 1, 9, d);
    px(ctx, 13, 18, 1, 2, hi);
  }
}
const drawIceSpire = (ctx, v, P) => spire(ctx, v, P.out, '#58b8f0', '#c8f4ff', '#2a6fb5');
const drawPrismSpire = (ctx, v, P) => spire(ctx, v, P.out, '#ffd452', '#fff5c8', '#c49035');

function drawSnowdrift(ctx) {
  px(ctx, 1, 2, 12, 3, '#bfe8ff');
  px(ctx, 3, 0, 7, 2, '#e6fbff');
  px(ctx, 2, 1, 10, 1, '#ffffff');
}

function drawFrostBud(ctx) {
  px(ctx, 3, 4, 1, 4, '#6ac8e8');
  px(ctx, 2, 1, 3, 3, '#e6fbff');
  px(ctx, 1, 2, 5, 1, '#a8f2ff');
  px(ctx, 3, 2, 1, 1, '#78f5ff');
}

function drawCloudPuff(ctx) {
  px(ctx, 1, 3, 14, 4, '#ffffffc0');
  px(ctx, 4, 1, 8, 3, '#ffffffe0');
  px(ctx, 3, 6, 10, 1, '#f0d8c0');
}

function drawBanner(ctx, v, P) {
  px(ctx, 4, 2, 3, 28, P.out);
  px(ctx, 5, 2, 1, 27, '#d8c890');
  px(ctx, 4, 0, 3, 3, '#ffd452');
  const c = v % 2 ? P.blossom : '#ffd452';
  px(ctx, 7, 4, 5, 10, c);
  px(ctx, 7, 14, 2, 3, c);
  px(ctx, 10, 14, 2, 3, c);
  px(ctx, 7, 4, 5, 1, '#ffffff88');
  px(ctx, 9, 7, 1, 4, P.out);
}

function drawBrazier(ctx, v, P, time) {
  const f = Math.floor(time * 8 + v) % 3;
  px(ctx, 3, 4 - (f % 2), 6, 6, '#ff6a2a');
  px(ctx, 4, 2 + (f % 2), 4, 6, '#ffd452');
  px(ctx, 5, 5, 2, 3, '#fff5c8');
  px(ctx, 2 + f * 3, 0, 1, 1, '#ffd452');
  px(ctx, 1, 9, 10, 4, P.out);
  px(ctx, 2, 10, 8, 2, '#6a5670');
  px(ctx, 2, 10, 8, 1, '#9a84a0');
  px(ctx, 5, 13, 2, 6, P.out);
  px(ctx, 3, 18, 6, 2, P.out);
}

function drawCinder(ctx, v) {
  px(ctx, 1, 2, 8, 4, '#150a12');
  px(ctx, 2, 1, 5, 2, '#150a12');
  px(ctx, 2, 3, 6, 2, '#3a2030');
  px(ctx, 3, 2, 3, 1, '#4a2a3e');
  px(ctx, 3 + (v % 2) * 2, 3, 2, 1, '#ff6a2a');
  px(ctx, 6, 4, 1, 1, '#ffd452');
}

function drawCrack(ctx) {
  px(ctx, 0, 2, 4, 1, '#150a12');
  px(ctx, 3, 3, 4, 1, '#150a12');
  px(ctx, 6, 2, 3, 1, '#150a12');
  px(ctx, 8, 1, 3, 1, '#150a12');
  px(ctx, 4, 3, 2, 1, '#ff6a2a');
  px(ctx, 9, 1, 1, 1, '#ffd452');
}

function drawRune(ctx, v) {
  px(ctx, 1, 1, 8, 2, '#c4903566');
  px(ctx, 3, 0, 4, 4, '#ffe07d88');
  px(ctx, 4 + (v % 2), 1, 2, 2, '#ffffff');
}

function drawLanternPost(ctx, v) {
  px(ctx, 4, 5, 3, 21, '#1a0d2e');
  px(ctx, 5, 6, 1, 19, '#5a3a8c');
  px(ctx, 4, 4, 8, 2, '#1a0d2e');
  px(ctx, 2, 24, 7, 2, '#1a0d2e');
  const c = v % 2 ? '#ff70c8' : '#5effc8';
  px(ctx, 6, 5, 6, 9, c + '33');
  px(ctx, 8, 6, 4, 7, '#1a0d2e');
  px(ctx, 9, 7, 2, 5, c);
  px(ctx, 9, 8, 1, 2, '#ffffff');
}

function drawBellflower(ctx, v) {
  px(ctx, 4, 4, 1, 6, '#3a8a6a');
  const c = v % 2 ? '#5effc8' : '#ff9ce0';
  px(ctx, 2, 1, 5, 4, c);
  px(ctx, 3, 2, 2, 2, '#ffe8f8');
  px(ctx, 4, 5, 1, 1, '#ffffff');
}

function decorPalette(artKey) {
  const b = ART_BIOMES[artKey];
  if (artKey === 'meadow') {
    return { out: '#0d2b2e', leafD: '#1f6b5a', leaf: '#2d8a68', leafHi: '#49c469', trunk: '#69513f', trunkD: '#33241b', blossom: '#ff96c5' };
  }
  return {
    out: shade(b.tileDark, 0.7),
    leafD: shade(b.tileTop, 0.6),
    leaf: shade(b.tileTop, 0.85),
    leafHi: b.tileTopHi,
    trunk: b.tileMain,
    trunkD: b.tileDark,
    blossom: b.accent,
  };
}

const DECOR = {
  tree: { w: 32, h: 46, ax: 16, ay: 45, draw: drawRoundTree, variants: 2 },
  pine: { w: 20, h: 38, ax: 10, ay: 37, draw: drawPine, variants: 1 },
  bush: { w: 18, h: 11, ax: 9, ay: 11, draw: drawBush, variants: 2 },
  flowers: { w: 8, h: 8, ax: 4, ay: 8, draw: drawFlowers, variants: 4 },
  tuft: { w: 8, h: 6, ax: 4, ay: 6, draw: drawTuft, variants: 2 },
  crystal: { w: 12, h: 18, ax: 6, ay: 18, draw: drawCrystal, variants: 2 },
  pillar: { w: 14, h: 26, ax: 7, ay: 26, draw: drawPillar, variants: 2 },
  glowshroom: { w: 14, h: 16, ax: 7, ay: 16, draw: drawGlowShroom, variants: 2 },
  rubble: { w: 14, h: 8, ax: 7, ay: 8, draw: drawRubble, variants: 2 },
  urn: { w: 10, h: 12, ax: 5, ay: 12, draw: drawUrn, variants: 2 },
  brokenArch: { w: 30, h: 30, ax: 15, ay: 30, draw: drawBrokenArch, variants: 2 },
  snowPine: { w: 20, h: 38, ax: 10, ay: 38, draw: drawSnowPine, variants: 1 },
  iceSpire: { w: 16, h: 30, ax: 8, ay: 30, draw: drawIceSpire, variants: 2 },
  prismSpire: { w: 16, h: 30, ax: 8, ay: 30, draw: drawPrismSpire, variants: 2 },
  snowdrift: { w: 14, h: 5, ax: 7, ay: 5, draw: drawSnowdrift, variants: 1 },
  frostBud: { w: 8, h: 8, ax: 4, ay: 8, draw: drawFrostBud, variants: 1 },
  cloudPuff: { w: 16, h: 7, ax: 8, ay: 7, draw: drawCloudPuff, variants: 1 },
  banner: { w: 12, h: 30, ax: 5, ay: 30, draw: drawBanner, variants: 2 },
  brazier: { w: 12, h: 20, ax: 6, ay: 20, draw: drawBrazier, variants: 2, animated: true },
  cinder: { w: 10, h: 6, ax: 5, ay: 6, draw: drawCinder, variants: 2 },
  crack: { w: 12, h: 5, ax: 6, ay: 5, draw: drawCrack, variants: 1 },
  rune: { w: 10, h: 4, ax: 5, ay: 4, draw: drawRune, variants: 2 },
  lanternPost: { w: 12, h: 26, ax: 5, ay: 26, draw: drawLanternPost, variants: 2 },
  bellflower: { w: 8, h: 10, ax: 4, ay: 10, draw: drawBellflower, variants: 2 },
};

// What grows where: [tall pieces for the back edge, small pieces for anywhere]
const DECOR_SETS = {
  meadow: { tall: ['tree', 'pine', 'tree', 'bush'], small: ['flowers', 'tuft', 'flowers', 'tuft', 'bush'] },
  ruins: { tall: ['pillar', 'brokenArch', 'pillar', 'bush'], small: ['tuft', 'flowers', 'rubble', 'tuft', 'flowers', 'tuft', 'urn'] },
  caverns: { tall: ['iceSpire', 'snowPine', 'iceSpire', 'snowPine'], small: ['snowdrift', 'frostBud', 'snowdrift', 'tuft'] },
  sky: { tall: ['pillar', 'tree', 'banner', 'bush'], small: ['flowers', 'tuft', 'cloudPuff', 'flowers'] },
  starbloom: { tall: ['glowshroom', 'tree', 'lanternPost', 'glowshroom'], small: ['glowshroom', 'flowers', 'tuft', 'bellflower'] },
  citadel: { tall: ['pillar', 'brazier', 'banner', 'brazier'], small: ['cinder', 'crack', 'cinder', 'rubble'] },
  sanctum: { tall: ['pillar', 'prismSpire', 'brazier'], small: ['rune', 'rune', 'cinder'] },
};

export function buildDecor(kind, artKey, variant = 0) {
  const spec = DECOR[kind];
  if (!spec) return null;
  const v = variant % spec.variants;
  const P = decorPalette(artKey);
  const s = sharedSprite(`decor|${kind}|${artKey}|${v}`, spec.w, spec.h, (ctx, time) => spec.draw(ctx, v, P, time || 0), !!spec.animated);
  return wrapSnapped(new THREE.Mesh(uprightGeo(spec.w, spec.h, spec.ax, spec.ay), s.mat));
}

/**
 * Dresses the top of an island: a few tall pieces along the back edge, small ones scattered.
 * `avoid` is a list of {x, z} points (props, enemies, landmarks) to keep clear of.
 */
export function scatterIslandDecor(parent, blk, artKey, avoid = []) {
  if ((blk.kind !== 'island' && blk.kind !== 'ice') || blk.w < 4 || blk.d < 4) return;
  const set = DECOR_SETS[artKey] || DECOR_SETS.meadow;
  const top = blk.y + blk.h / 2;
  const clear = (x, z, r) => avoid.every((a) => Math.hypot(a.x - x, a.z - z) > r);
  const place = (kind, x, z, i) => {
    const m = buildDecor(kind, artKey, i);
    if (!m) return;
    m.position.set(x, top, z);
    parent.add(m);
  };

  // Tall pieces keep their distance from each other so trees never stack up
  const placed = [];
  const tallCount = Math.floor(blk.w / 4.2);
  for (let i = 0; i < tallCount; i++) {
    const x = blk.x - blk.w / 2 + 1.1 + hash2(blk.x, i, 1) * (blk.w - 2.2);
    const z = blk.z - blk.d / 2 + 0.45 + hash2(blk.x, i, 2) * 0.9;
    if (!clear(x, z, 1.3) || placed.some((q) => Math.abs(q - x) < 2.3)) continue;
    placed.push(x);
    place(set.tall[Math.floor(hash2(blk.x, i, 3) * set.tall.length)], x, z, i);
  }
  // Big arenas get thinner dressing, so a boss fight is not played on a cluttered floor
  const area = blk.w * blk.d;
  const smallCount = Math.min(18, Math.round(area / (area > 150 ? 16 : 7)));
  for (let i = 0; i < smallCount; i++) {
    const x = blk.x - blk.w / 2 + 0.5 + hash2(blk.z + 9, i, 4) * (blk.w - 1);
    const z = blk.z - blk.d / 2 + 0.5 + hash2(blk.z + 9, i, 5) * (blk.d - 0.9);
    if (clear(x, z, 0.7)) place(set.small[Math.floor(hash2(blk.z + 9, i, 6) * set.small.length)], x, z, i);
  }
}

/**
 * Hand-placed landmarks from the level data. Returns { object, update? } or null for kinds
 * that have no pixel version yet.
 */
export function buildLandmark(cfg, artKey, seaY) {
  if (cfg.kind === 'signpost') {
    const s = sharedSprite('decor|signpost', 18, 20, (ctx) => drawSignpost(ctx), false);
    const object = wrapSnapped(new THREE.Mesh(uprightGeo(18, 20, 9, 20), s.mat));
    object.position.set(cfg.x, cfg.y, cfg.z);
    return { object };
  }
  if (cfg.kind === 'windmill') {
    const s = sharedSprite('decor|windmill', 44, 60, (ctx, time) => drawWindmill(ctx, time), true);
    const object = wrapSnapped(new THREE.Mesh(uprightGeo(44, 60, 22, 59), s.mat));
    object.position.set(cfg.x, cfg.y, cfg.z);
    return { object };
  }
  if (cfg.kind === 'butterfly') {
    const col = cfg.color || '#ffe55c';
    const s = sharedSprite(`decor|butterfly|${col}`, 8, 6, (ctx, time) => drawButterfly(ctx, time, col), true);
    const object = wrapSnapped(new THREE.Mesh(uprightGeo(8, 6, 4, 3), s.mat));
    const phase = hash2(cfg.x, cfg.z) * 6;
    const update = (time) => {
      const a = time * 0.9 + phase;
      object.position.set(cfg.x + Math.cos(a) * 1.4, cfg.y + Math.sin(a * 2.1) * 0.45, cfg.z + Math.sin(a * 0.8) * 1.1);
    };
    update(0);
    return { object, update, moving: true };
  }
  if (cfg.kind === 'waterfall') {
    // Spills over the front lip of an island and down to the water (or a fixed drop in the sky)
    const wPx = Math.max(8, Math.round((cfg.width || 2) * PPU));
    const drop = seaY != null ? cfg.y - seaY : cfg.height || 6;
    const hPx = Math.max(8, Math.round(drop * PPU) + 2);
    const c = makeCanvasTex(wPx, hPx);
    const mat = spriteMaterial(c.tex);
    mat.userData.ownsMap = true;
    const object = wrapSnapped(new THREE.Mesh(uprightGeo(wPx, hPx, wPx / 2, 0), mat));
    object.position.set(cfg.x, cfg.y, cfg.z + 0.02);
    let last = -1;
    const update = (time) => {
      const step = Math.floor(time * 14);
      if (step === last) return;
      last = step;
      const { ctx } = c;
      ctx.clearRect(0, 0, wPx, hPx);
      px(ctx, 1, 0, wPx - 2, hPx, '#55d6f5cc');
      px(ctx, 0, 0, wPx, 3, '#d8fcff');
      for (let x = 2; x < wPx - 2; x += 4) {
        const off = (step * 3 + x * 5) % 14;
        for (let y = off - 14; y < hPx; y += 14) px(ctx, x, y, 1, 6, '#d8fcffcc');
        px(ctx, x + 2, (off * 2) % hPx, 1, 4, '#8fe9ff');
      }
      const f = step % 2;
      px(ctx, 0, hPx - 4, wPx, 4, '#d8fcffcc');
      px(ctx, 1 + f, hPx - 6, 3, 2, '#ffffff');
      px(ctx, wPx - 5 - f, hPx - 5, 3, 2, '#ffffff');
      c.tex.needsUpdate = true;
    };
    update(0);
    return { object, update };
  }
  return null;
}
