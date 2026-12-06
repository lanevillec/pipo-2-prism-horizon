// The world map, painted in pixel art: one landscape climbing from Sunpetal Forest to the Prism
// Citadel. Each realm is painted as its stages look and shades into its neighbours; every realm
// Pipo cannot reach yet lies under cloud. Painted once each time the map opens (a few tens of ms).
//
// How it is built, in order: which realm owns each pixel (the nearest centre, its border warped
// by noise and dithered so neighbours blend), that realm's ground, the roads between stops, the
// scenery scattered over each realm, then the clouds.

export const MAP_W = 400;
export const MAP_H = 800;

// --- Noise ---------------------------------------------------------------------------------------
const hash = (x, y, seed) => {
  let h = (x * 374761393 + y * 668265263 + seed * 982451653) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
// One random lattice (256 x 256, wrapping), made on first use and kept: hashing the same corners
// for every pixel was most of the painting's time. A seed shifts where it is read. Coordinates
// are never negative here, so `| 0` floors them and `& 255` wraps them.
let lattice = null;
function valueNoise(x0, y0, seed) {
  if (!lattice) {
    lattice = new Float32Array(256 * 256);
    for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) lattice[(j << 8) + i] = hash(i, j, 1);
  }
  const l = lattice;
  const x = x0 + seed * 37.3;
  const y = y0 + seed * 19.7;
  const xi = x | 0;
  const yi = y | 0;
  const fx = x - xi;
  const fy = y - yi;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const i0 = xi & 255;
  const i1 = (xi + 1) & 255;
  const j0 = (yi & 255) << 8;
  const j1 = ((yi + 1) & 255) << 8;
  const a = l[j0 + i0];
  const b = l[j0 + i1];
  const c = l[j1 + i0];
  const d = l[j1 + i1];
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
/** Rolling noise in 0..1, broad shapes with a little grain. */
const fbm = (x, y, seed) => valueNoise(x / 34, y / 34, seed) * 0.55 + valueNoise(x / 13, y / 13, seed + 1) * 0.3 + valueNoise(x / 5, y / 5, seed + 2) * 0.15;
// The ordered-dither threshold for a pixel, so blends read as pixel art, not blur
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const dither = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b.at(i) - v) * t));

// --- The ground of each realm ----------------------------------------------------------------------
// Each returns the colour of the ground at (x, y). `n` is that realm's own noise there.
const C = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, rgb(v)]));
const SUN = C({ grass: '#58cf5c', grassHi: '#b2f26c', grassLo: '#3fae78', moss: '#2f8f62', sand: '#f0d896', shallow: '#48d2d2', water: '#2a9cd8', deep: '#1a7fc2', glint: '#e6fdff', petal: '#ff8cc6', gold: '#ffe14d' });
const LAG = C({ deep: '#2a3a80', water: '#4058a8', ripple: '#6a8ed0', glint: '#ffdcae', stone: '#aba2dc', stoneHi: '#e4dbff', stoneLo: '#716b92', seam: '#484268', moss: '#6ac0a0' });
const ICE = C({ snow: '#eef6ff', snowLo: '#cfe2fb', shade: '#a9c6f0', ice: '#5c92e4', iceHi: '#9ee2ff', crack: '#2c4c94', glint: '#ffffff' });
const MOON = C({ floor: '#2a1a46', floorHi: '#3d2668', moss: '#48326c', petal: '#ff7ad0', petalHi: '#ffcaf0', mint: '#5effc8', pond: '#38208c', pondHi: '#5c3cba' });
const SKY = C({ high: '#4c66b0', mid: '#8a8cc8', low: '#f0b68b', cloud: '#fbf6ff', cloudLo: '#d6d2f2', cloudShade: '#a8a6dc', turf: '#ffd870', turfHi: '#fff7c4', rock: '#8c7ea4', rockLo: '#5c5076' });
const CIT = C({ rock: '#281a30', rockHi: '#42304c', vein: '#ac3c5e', veinHi: '#f26480', lava: '#ff8a3c', lavaHi: '#ffd452', ash: '#1a1020' });

const GROUND = {
  sunpetal(x, y, n) {
    const lake = fbm(x, y, 71);
    if (lake > 0.7) {
      if (hash(x, y, 5) < 0.012) return SUN.glint;
      return lake > 0.76 ? SUN.deep : lake > 0.725 ? SUN.water : SUN.shallow;
    }
    if (lake > 0.68) return SUN.sand;
    if (hash(x, y, 9) < 0.004) return hash(x, y, 10) < 0.5 ? SUN.petal : SUN.gold;
    if (n < 0.36) return SUN.moss;
    if (n < 0.45) return dither(x, y) < (0.45 - n) * 10 ? SUN.grassLo : SUN.grass;
    if (n > 0.62) return dither(x, y) < (n - 0.62) * 8 ? SUN.grassHi : SUN.grass;
    return SUN.grass;
  },
  sunken(x, y, n) {
    if (n > 0.57) {
      // Terraces of the drowned temple: broad flagstones, mossy at the joints, lit from above
      const row = Math.floor(y / 7);
      const joint = y % 7 === 0 || (x + row * 6) % 13 === 0;
      if (joint) return hash(x, y, 3) < 0.25 ? LAG.moss : LAG.stoneLo;
      if (y % 7 === 1) return LAG.stoneHi;
      return n > 0.65 && dither(x, y) < 0.5 ? LAG.stoneHi : LAG.stone;
    }
    // The terrace's edge, then a band of shallow water lapping it
    if (n > 0.55) return LAG.seam;
    if (n > 0.52) return (x + y) % 3 === 0 ? LAG.ripple : LAG.water;
    if (hash(x, y, 4) < 0.006) return LAG.glint;
    const ripple = (y + Math.round(Math.sin(x / 7 + y / 23) * 2)) % 7 === 0;
    return ripple ? LAG.ripple : n < 0.4 ? LAG.deep : LAG.water;
  },
  glacier(x, y, n) {
    const sheet = fbm(x, y, 53);
    if (sheet > 0.6) {
      const crack = Math.abs(fbm(x * 1.6, y * 1.6, 54) - 0.5) < 0.012;
      if (crack) return ICE.crack;
      if (hash(x, y, 6) < 0.01) return ICE.glint;
      return sheet > 0.66 ? ICE.iceHi : ICE.ice;
    }
    if (hash(x, y, 7) < 0.005) return ICE.glint;
    if (n < 0.4) return dither(x, y) < (0.4 - n) * 6 ? ICE.shade : ICE.snowLo;
    return n > 0.6 ? ICE.snow : dither(x, y) < 0.5 ? ICE.snow : ICE.snowLo;
  },
  moonbloom(x, y, n) {
    const pond = fbm(x, y, 91);
    if (pond > 0.71) return (y + Math.round(Math.sin(x / 5) * 1.5)) % 5 === 0 ? MOON.pondHi : MOON.pond;
    const glow = hash(x, y, 11);
    if (glow < 0.006) return MOON.petal;
    if (glow < 0.008) return MOON.mint;
    if (n > 0.6) return dither(x, y) < (n - 0.6) * 6 ? MOON.moss : MOON.floorHi;
    return n < 0.42 ? MOON.floor : MOON.floorHi;
  },
  nimbus(x, y, n) {
    // Open sky: dusk at the bottom of the realm, deep blue above; clouds and drifting islands
    const isle = fbm(x, y, 33);
    if (isle > 0.7) return isle > 0.735 ? (hash(x, y, 2) < 0.08 ? SKY.turfHi : SKY.turf) : SKY.rock;
    if (n > 0.58) return n > 0.64 ? SKY.cloud : dither(x, y) < 0.5 ? SKY.cloud : SKY.cloudLo;
    if (n > 0.55) return SKY.cloudShade;
    const t = (valueNoise(x / 60, y / 90, 34) + (y % 160) / 400) % 1;
    return t > 0.66 ? SKY.low : dither(x, y) < t * 1.5 ? SKY.mid : SKY.high;
  },
  citadel(x, y, n) {
    const lava = fbm(x, y, 61);
    if (lava > 0.72) return lava > 0.76 && hash(x, y, 8) < 0.5 ? CIT.lavaHi : CIT.lava;
    const vein = Math.abs(fbm(x * 1.4, y * 1.4, 62) - 0.5);
    if (vein < 0.012) return CIT.veinHi;
    if (vein < 0.022) return CIT.vein;
    if (n < 0.38) return CIT.ash;
    return dither(x, y) < (n - 0.38) * 3 ? CIT.rockHi : CIT.rock;
  },
};
// Realms still under cloud for good (not yet built) get a plain ground for the blend at their edge
const PLAIN = rgb('#5c6a8c');
const plainGround = () => PLAIN;

// --- Scenery ---------------------------------------------------------------------------------------
// Each realm scatters small drawings over its ground. `draw(px, x, y, r)` paints one at (x, y),
// its foot on that point; `r` is a fixed random number for variety. `every` is the spacing.
const TREE = C({ trunk: '#6a4028', leaf: '#2f9f4e', leafHi: '#6ad85c', leafLo: '#1f6f40', shadow: '#2a6a40' });
const BLOSSOM = C({ trunk: '#3a2050', leaf: '#da4aa2', leafHi: '#ffa2e2', leafLo: '#922c6a', glow: '#5effc8' });
const PINE = C({ trunk: '#4a3a3a', leaf: '#1f5a6a', leafLo: '#163e52', snow: '#ffffff' });
const STONE = C({ hi: '#e4dbff', mid: '#aba2dc', lo: '#716b92', dark: '#3a3460' });
const TOWER = C({ wall: '#42304c', wallLo: '#281a30', window: '#ff5775', roof: '#ac3c5e', gold: '#ffd452' });

function disc(px, cx, cy, r, color) {
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r + r * 0.6) px(cx + dx, cy + dy, color);
}
function rect(px, x, y, w, h, color) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) px(x + i, y + j, color);
}

const SCENERY = {
  sunpetal: { every: 9, density: 0.62, draw(px, x, y, r) {
    if (fbm(x, y, 3) < 0.5 && r < 0.6) {
      // Wildflowers in the meadow
      px(x, y, SUN.petal); px(x + 2, y - 1, SUN.gold); px(x - 2, y - 1, SUN.grassHi);
      return;
    }
    const s = r < 0.8 ? 4 : 5;
    rect(px, x - 1, y - 2, 2, 3, TREE.trunk);
    disc(px, x + 1, y + 1, s - 1, TREE.shadow);
    disc(px, x, y - s - 1, s, TREE.leafLo);
    disc(px, x - 1, y - s - 2, s - 1, TREE.leaf);
    disc(px, x - 2, y - s - 3, Math.max(1, s - 3), TREE.leafHi);
  } },
  sunken: { every: 13, density: 0.42, draw(px, x, y, r, n) {
    if (n < 0.55) {
      // Lily pads on the water
      disc(px, x, y, 2, rgb('#3e9a6a'));
      px(x + 1, y - 1, rgb('#ff9ad0'));
      return;
    }
    // A broken column on the terrace, some taller than others
    if (r < 0.6) return;
    const h = 3 + Math.floor(r * 6);
    rect(px, x - 2, y - h, 4, h, STONE.mid);
    rect(px, x - 2, y - h, 1, h, STONE.hi);
    rect(px, x + 1, y - h, 1, h, STONE.lo);
    rect(px, x - 3, y - h - 1, 6, 1, STONE.hi);
    rect(px, x - 3, y, 6, 1, STONE.dark);
  } },
  glacier: { every: 10, density: 0.55, draw(px, x, y, r) {
    if (r < 0.35) {
      // An ice crystal
      for (let i = 0; i < 6; i++) { px(x, y - i, ICE.iceHi); if (i > 1 && i < 5) { px(x - 1, y - i, ICE.ice); px(x + 1, y - i, ICE.glint); } }
      return;
    }
    // A pine in the snow
    rect(px, x, y - 1, 1, 2, PINE.trunk);
    for (let i = 0; i < 4; i++) {
      const w = 1 + i;
      rect(px, x - w, y - 2 - (3 - i) * 2, w * 2 + 1, 2, i % 2 ? PINE.leaf : PINE.leafLo);
      px(x - w, y - 2 - (3 - i) * 2, PINE.snow);
    }
    px(x, y - 10, PINE.snow);
  } },
  moonbloom: { every: 10, density: 0.66, draw(px, x, y, r) {
    if (r < 0.3) {
      // A glowing mushroom
      rect(px, x, y - 2, 1, 3, rgb('#d8fff4'));
      rect(px, x - 2, y - 4, 5, 2, BLOSSOM.glow);
      px(x - 1, y - 5, rgb('#d8fff4'));
      return;
    }
    // A blossom tree, lanterns of petals
    rect(px, x - 1, y - 4, 2, 5, BLOSSOM.trunk);
    disc(px, x, y - 8, 5, BLOSSOM.leafLo);
    disc(px, x - 1, y - 9, 4, BLOSSOM.leaf);
    disc(px, x - 2, y - 10, 2, BLOSSOM.leafHi);
    if (r > 0.7) px(x + 3, y - 6, BLOSSOM.glow);
  } },
  nimbus: { every: 14, density: 0.45, draw(px, x, y, r) {
    // A small floating isle with a tuft of green, or a puff of cloud
    if (r < 0.5) {
      disc(px, x, y - 2, 3, SKY.cloud);
      disc(px, x + 3, y - 1, 2, SKY.cloud);
      rect(px, x - 3, y, 8, 1, SKY.cloudShade);
      return;
    }
    rect(px, x - 4, y - 2, 9, 2, SKY.turf);
    rect(px, x - 4, y - 2, 9, 1, SKY.turfHi);
    rect(px, x - 3, y, 7, 2, SKY.rock);
    rect(px, x - 1, y + 2, 3, 2, SKY.rockLo);
    disc(px, x + 1, y - 5, 2, TREE.leaf);
  } },
  citadel: { every: 13, density: 0.5, draw(px, x, y, r) {
    if (r < 0.4) {
      // A brazier
      rect(px, x - 1, y - 2, 3, 3, TOWER.wallLo);
      px(x, y - 3, CIT.lava); px(x, y - 4, CIT.lavaHi);
      return;
    }
    // A dark spire with lit windows
    const h = 8 + Math.floor(r * 10);
    rect(px, x - 2, y - h, 5, h, TOWER.wall);
    rect(px, x + 1, y - h, 2, h, TOWER.wallLo);
    for (let i = 3; i < h - 2; i += 4) px(x, y - h + i, TOWER.window);
    for (let i = 0; i < 4; i++) rect(px, x - 2 + i, y - h - 4 + i, 5 - i * 2 > 0 ? 5 - i * 2 : 1, 1, TOWER.roof);
    px(x, y - h - 4, TOWER.gold);
  } },
};

// Landmarks: one picture of each realm's own place, near the stage it belongs to
function windmill(px, x, y) {
  rect(px, x - 3, y - 12, 6, 12, rgb('#e4dcf0'));
  rect(px, x + 1, y - 12, 2, 12, rgb('#b8aed0'));
  rect(px, x - 4, y - 14, 8, 2, rgb('#d8385c'));
  rect(px, x - 1, y - 4, 2, 4, rgb('#6a4028'));
  const hub = [x, y - 10];
  for (let i = -6; i <= 6; i++) {
    px(hub.at(0) + i, hub.at(1) + i, rgb('#fff4d8'));
    px(hub.at(0) + i, hub.at(1) - i, rgb('#fff4d8'));
  }
  px(hub.at(0), hub.at(1), rgb('#ffd452'));
}
function hive(px, x, y) {
  for (let i = 0; i < 5; i++) rect(px, x - 4 + i % 2, y - 3 - i * 2, 8 - (i % 2) * 2, 2, i % 2 ? rgb('#ffd452') : rgb('#e0a020'));
  rect(px, x - 1, y - 3, 2, 3, rgb('#3a2414'));
}
function arch(px, x, y) {
  rect(px, x - 7, y - 12, 3, 12, STONE.mid);
  rect(px, x + 4, y - 12, 3, 12, STONE.lo);
  rect(px, x - 8, y - 15, 16, 3, STONE.hi);
  rect(px, x - 8, y - 12, 16, 1, STONE.dark);
}
function observatory(px, x, y) {
  rect(px, x - 6, y - 6, 12, 6, rgb('#ecdfc2'));
  disc(px, x, y - 7, 5, rgb('#8a8cc8'));
  disc(px, x - 1, y - 8, 3, rgb('#c5b8ff'));
  rect(px, x + 1, y - 13, 1, 4, rgb('#fff7c4'));
  rect(px, x - 6, y - 1, 12, 1, rgb('#b6a684'));
}
function prism(px, x, y) {
  // The Prism Core atop the summit: a crystal in every hue, with a halo
  const hues = ['#ff5a2e', '#ffe14d', '#58cf5c', '#4de8ff', '#2f9bff', '#b07dff', '#ff7ad0'].map(rgb);
  for (let r = 16; r > 11; r--) for (let a = 0; a < 64; a++) {
    if ((a + r) % 3) continue;
    px(Math.round(x + Math.cos(a / 10.2) * r), Math.round(y - 14 + Math.sin(a / 10.2) * r * 0.8), rgb('#ffe9a8'));
  }
  for (let j = 0; j < 22; j++) {
    const w = j < 11 ? j : 22 - j;
    for (let i = -w; i <= w; i++) px(x + i, y - 25 + j, hues.at(Math.floor(((i + w) / (2 * w + 1)) * hues.length)));
  }
  rect(px, x - 6, y - 2, 13, 3, TOWER.wall);
}
const LANDMARKS = { sunpetal: [[0, windmill], [2, hive]], sunken: [[1, arch]], nimbus: [[1, observatory]], citadel: [[2, prism]] };

// --- The painting ----------------------------------------------------------------------------------
// Clouds: billows from broad noise, banded light to dark, rimmed with light on top and shaded below
const CLOUD = ['#8e96d6', '#b4bae8', '#d4d8f6', '#eef0ff', '#ffffff'].map(rgb);
const cloudDensity = (x, y) => valueNoise(x / 42, y / 26, 131) * 0.62 + valueNoise(x / 17, y / 11, 132) * 0.38;

/**
 * Paints the map into `canvas`. `realms` are the realms with their centres `{ key, x, y, built }`;
 * `seen(key)` says which are out of the clouds; `stops` are the stages' places `{ x, y, realm }`
 * in each realm's order; `roads` are `{ from, to, walked }` between places.
 */
export function paintWorldMap(canvas, { realms, seen, stops, roads }) {
  canvas.width = MAP_W;
  canvas.height = MAP_H;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(MAP_W, MAP_H);
  const data = img.data;
  const owner = new Int8Array(MAP_W * MAP_H);
  const fog = new Float32Array(MAP_W * MAP_H); // above 0: cloud; the further above, the thicker
  const keep = new Uint8Array(MAP_W * MAP_H); // pixels scenery must leave clear (roads, stops)
  const px = (x, y, c) => {
    if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return;
    const i = (y * MAP_W + x) * 4;
    data[i] = c[0];
    data[i + 1] = c[1];
    data[i + 2] = c[2];
    data[i + 3] = 255;
  };
  // Darkens what is already painted at a pixel: roads and plazas shade the land they cross
  const shade = (x, y, t) => {
    if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return;
    const i = (y * MAP_W + x) * 4;
    px(x, y, mix([data[i], data[i + 1], data[i + 2]], [26, 16, 40], t));
  };
  const isSeen = realms.map((r) => seen(r.key));

  // 1. Which realm owns each pixel (built realms reach further than ones still to come), how deep
  //    in cloud it lies, and the ground where the cloud is not certain to cover it
  //    Worked out on a grid of 2 x 2 blocks (the borders are warped and dithered anyway); each
  //    pixel then picks between its block's two nearest realms by its dither
  const BLEND = 22;
  const BW = MAP_W / 2;
  const BH = MAP_H / 2;
  const nearA = new Int8Array(BW * BH);
  const nearB = new Int8Array(BW * BH);
  const blend = new Float32Array(BW * BH);
  for (let by = 0; by < BH; by++) {
    for (let bx = 0; bx < BW; bx++) {
      const x = bx * 2 + 1;
      const y = by * 2 + 1;
      const wx = x + (valueNoise(x / 34, y / 34, 101) * 0.7 + valueNoise(x / 13, y / 13, 103) * 0.3 - 0.5) * 48;
      const wy = y + (valueNoise(x / 34, y / 34, 102) * 0.7 + valueNoise(x / 13, y / 13, 104) * 0.3 - 0.5) * 40;
      let a = -1;
      let b = -1;
      let da = Infinity;
      let db = Infinity;
      let dSeen = Infinity;
      let dHidden = Infinity;
      for (let i = 0; i < realms.length; i++) {
        const r = realms[i];
        const ex = wx - r.x;
        const ey = (wy - r.y) * 1.25;
        const d = Math.sqrt(ex * ex + ey * ey) * (r.built ? 0.72 : 1.45);
        if (d < da) { db = da; b = a; da = d; a = i; } else if (d < db) { db = d; b = i; }
        if (isSeen[i]) dSeen = Math.min(dSeen, d);
        else dHidden = Math.min(dHidden, d);
      }
      const k = by * BW + bx;
      nearA[k] = a;
      nearB[k] = b;
      blend[k] = (db - da) / BLEND;
      const f = (dSeen - dHidden) / 34;
      fog[(y - 1) * MAP_W + x - 1] = f;
      fog[(y - 1) * MAP_W + x] = f;
      fog[y * MAP_W + x - 1] = f;
      fog[y * MAP_W + x] = f;
    }
  }
  const grounds = realms.map((r) => GROUND[r.key] || plainGround);
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const k = (y >> 1) * BW + (x >> 1);
      const t = blend[k];
      const i = t < 1 && dither(x, y) > 0.5 + t / 2 ? nearB[k] : nearA[k];
      const at = y * MAP_W + x;
      owner[at] = i;
      if (fog[at] < 0.7) px(x, y, grounds[i](x, y, fbm(x, y, i * 13 + 7)));
    }
  }
  const ownerAt = (x, y) => (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H ? -1 : owner[y * MAP_W + x]);
  const clearOfCloud = (x, y) => x >= 0 && y >= 0 && x < MAP_W && y < MAP_H && fog[y * MAP_W + x] < -0.15;

  // 2. Roads between the stops: a worn track, bright once walked, plainer ahead
  const road = (a, b, walked) => {
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const bend = (hash(Math.round(a.x), Math.round(b.y), 17) - 0.5) * 0.4 * len;
    const nx = -(b.y - a.y) / len;
    const ny = (b.x - a.x) / len;
    const cx = (a.x + b.x) / 2 + nx * bend;
    const cy = (a.y + b.y) / 2 + ny * bend;
    const steps = Math.ceil(len * 1.5);
    const bed = walked ? rgb('#f4e2a8') : rgb('#d8cdb0');
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const x = Math.round((1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * cx + t * t * b.x);
      const y = Math.round((1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * cy + t * t * b.y);
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
        if (x + dx >= 0 && y + dy >= 0 && x + dx < MAP_W && y + dy < MAP_H) keep[(y + dy) * MAP_W + x + dx] = 1;
      }
      if (s % 2 === 0) { shade(x - 1, y + 1, 0.3); shade(x + 1, y + 1, 0.3); }
      // Ahead of Pipo the road is only stepping stones
      if (walked || s % 5 < 3) { px(x, y, bed); px(x + 1, y, bed); }
      if (walked && s % 7 < 2) px(x, y, rgb('#fffbe6'));
    }
  };
  for (const { from, to, walked } of roads) road(from, to, walked);

  // Each stop stands on a little plaza
  for (const s of stops) {
    for (let dy = -9; dy <= 9; dy++) for (let dx = -12; dx <= 12; dx++) {
      const e = (dx / 12) ** 2 + (dy / 8) ** 2;
      if (e > 1) continue;
      const x = s.x + dx;
      const y = s.y + dy + 2;
      keep[y * MAP_W + x] = 1;
      if (e > 0.72) shade(x, y, 0.45);
      else px(x, y, e > 0.5 && dy < 0 ? rgb('#fff2c8') : (x + y) % 4 === 0 ? rgb('#d8c890') : rgb('#efe2b0'));
    }
  }

  // 3. Scenery, scattered on a jittered grid, clear of roads, stops and cloud, each realm its own
  realms.forEach((r, i) => {
    const kit = SCENERY[r.key];
    if (!kit || !isSeen.at(i)) return;
    for (let gy = 0; gy < MAP_H; gy += kit.every) {
      for (let gx = 0; gx < MAP_W; gx += kit.every) {
        const x = gx + Math.floor(hash(gx, gy, i + 40) * kit.every);
        const y = gy + Math.floor(hash(gx, gy, i + 41) * kit.every);
        if (ownerAt(x, y) !== i || hash(gx, gy, i + 42) > kit.density) continue;
        if (ownerAt(x - 6, y) !== i || ownerAt(x + 6, y) !== i || ownerAt(x, y - 12) !== i) continue;
        if (!clearOfCloud(x, y) || !clearOfCloud(x, y - 12)) continue;
        let clear = true;
        for (let dy = -12; dy <= 2 && clear; dy += 2) for (let dx = -6; dx <= 6; dx += 2) if (keep[(y + dy) * MAP_W + x + dx]) clear = false;
        if (!clear) continue;
        kit.draw(px, x, y, hash(gx, gy, i + 43), fbm(x, y, i * 13 + 7));
      }
    }
    for (const [n, draw] of LANDMARKS[r.key] || []) {
      const s = stops.filter((st) => st.realm === r.key).at(n);
      if (s) draw(px, s.x + (n === 2 ? 0 : 20), s.y + (n === 2 ? -12 : -8));
    }
  });

  // 4. Clouds over every realm not yet reached. A pixel is cloud where the billows' density plus
  //    its depth in fog passes a line, so the edge is a bank of billows the land emerges from;
  //    tops catch the light, undersides darken, and the land just outside lies in their shadow
  const density = new Float32Array(MAP_W * MAP_H);
  const coverage = new Float32Array(MAP_W * MAP_H);
  for (let at = 0; at < MAP_W * MAP_H; at++) {
    if (fog[at] < -0.75) continue;
    const x = at % MAP_W;
    const y = (at - x) / MAP_W;
    density[at] = cloudDensity(x, y);
    coverage[at] = density[at] + fog[at] * 0.9;
  }
  const cover = (x, y) => (y < 0 || y >= MAP_H ? 1 : coverage[y * MAP_W + x]);
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const f = fog[y * MAP_W + x];
      if (f < -0.6) continue;
      const c = cover(x, y);
      if (c < 0.5) {
        // Cloud shadow on the land at the edge
        if (c > 0.4 && dither(x, y) < (c - 0.4) * 6) {
          const i = (y * MAP_W + x) * 4;
          px(x, y, mix([data[i], data[i + 1], data[i + 2]], rgb('#2a2060'), 0.35));
        }
        continue;
      }
      const d = density[y * MAP_W + x];
      let band = d > 0.66 ? 4 : d > 0.56 ? 3 : d > 0.47 ? 2 : d > 0.38 ? 1 : 0;
      if (cover(x, y - 3) < 0.5) band = Math.min(4, band + 2);
      else if (cover(x, y + 4) < 0.5) band = Math.max(0, band - 1);
      else if (dither(x, y) < 0.25 && band < 4 && d > 0.6) band += 1;
      px(x, y, CLOUD.at(band));
    }
  }

  // 5. A soft vignette: the sides fall away to deep violet, in dithered steps
  const edge = rgb('#20184a');
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const d = Math.min(x, MAP_W - 1 - x) / 26;
      if (d >= 1 || dither(x, y) <= d) continue;
      const i = (y * MAP_W + x) * 4;
      px(x, y, mix([data[i], data[i + 1], data[i + 2]], edge, 0.45));
    }
  }

  ctx.putImageData(img, 0, 0);
}
