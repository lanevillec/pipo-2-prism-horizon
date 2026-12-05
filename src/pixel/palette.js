// Palettes and tile legend for the pixel-art layer. The tile legend is carried over from Pipo:
// Primordial Evolution; the colours are Pipo 2's own: brighter and more saturated, with shadows
// that lean cool and highlights that lean warm.
//   sky    top-to-horizon colour stops for realms that stand in water ([fraction, colour])
//   water  deep (near the camera) > mid > far (at the horizon), shallow (the shelf round an island)
export const TILE = 16;
export const BG_WIDTH = 480;
export const BG_HEIGHT = 270;

export const TILES = {
  EMPTY: '.',
  SOLID: '#',
  TOP_GRASS: '=',
  PLATFORM: '-',
  SPIKE: '^',
  CEILING_SPIKE: 'v',
  BOUNCE: 'B',
  CRACKED: 'X',
  HARD_ROCK: 'O',
  PHANTOM_WALL: 'P',
  GATE_A: '1',
  GATE_B: '2',
  GATE_C: '3',
  GATE_KEY: 'G',
  CRUMBLE: 'C',
  WATER_HAZARD: '~',
  ICE: 'I',
};

// Each Pipo 2 realm reuses the art set of its Pipo 1 counterpart.
const REALM_TO_ART = {
  sunpetal: 'meadow',
  sunken: 'ruins',
  glacier: 'caverns',
  nimbus: 'sky',
  moonbloom: 'starbloom',
  citadel: 'citadel',
  summit: 'sanctum',
};

export function artKeyFor(biomeKey) {
  return REALM_TO_ART[biomeKey] || 'meadow';
}

export const ART_BIOMES = {
  meadow: {
    // Sunpetal Isles: a lagoon at midday. Azure sky warming to cream at the horizon, turquoise
    // shallows, spring-green turf over warm red earth
    skyTop: '#2a78d0', skyMid: '#58b0ea', skyBot: '#cdf1ea',
    sky: [[0, '#2a78d0'], [0.34, '#4a9fe6'], [0.6, '#86d0f2'], [0.82, '#c6eeec'], [1, '#fff0c4']],
    hillFar: '#74bccc', hillNear: '#3fae78',
    tileMain: '#8a583c', tileDark: '#5c3828', tileTop: '#58cf5c', tileTopHi: '#b2f26c',
    accent: '#4de8ff',
    water: { deep: '#1a7fc2', mid: '#2a9cd8', far: '#8ad8ea', shallow: '#48d2d2', glint: '#e6fdff', foam: '#ffffff' },
    plank: { main: '#b27a48', hi: '#e0aa6c', dark: '#744828', dot: '#3a2414' },
  },
  ruins: {
    // Sunken Ruins: golden hour. Violet stone lit coral from a low sun, indigo water
    skyTop: '#2a2462', skyMid: '#6a4290', skyBot: '#f08e78',
    sky: [[0, '#2a2462'], [0.3, '#58398a'], [0.55, '#a4568e'], [0.78, '#ec8878'], [1, '#ffd28c']],
    hillFar: '#6a4f8a', hillNear: '#3a2a5c',
    tileMain: '#716b92', tileDark: '#484268', tileTop: '#aba2dc', tileTopHi: '#e4dbff',
    accent: '#ffd452',
    water: { deep: '#2a3a80', mid: '#4058a8', far: '#d48aa0', shallow: '#6a8ed0', glint: '#ffdcae', foam: '#fff2e0' },
    plank: { main: '#8c82b4', hi: '#d8cef4', dark: '#585082', dot: '#ffd452' },
  },
  caverns: {
    // Crystal Glacier: a clear polar night under the aurora
    skyTop: '#0b1238', skyMid: '#1a3478', skyBot: '#4a86cc',
    sky: [[0, '#0b1238'], [0.36, '#152a68'], [0.64, '#22499c'], [0.86, '#3e7ac8'], [1, '#86c8ea']],
    hillFar: '#101836', hillNear: '#16244f',
    tileMain: '#34487e', tileDark: '#202c54', tileTop: '#5c92e4', tileTopHi: '#9ee2ff',
    accent: '#78f5ff',
    water: { deep: '#12367c', mid: '#1f54aa', far: '#62aae2', shallow: '#3e8cd8', glint: '#9ef6ff', foam: '#f0fdff' },
    plank: { main: '#3f88dc', hi: '#aef4ff', dark: '#275ea2', dot: '#78f5ff' },
  },
  sky: {
    skyTop: '#1c2a63', skyMid: '#4c66b0', skyBot: '#f0b68b',
    hillFar: '#394f8f', hillNear: '#586ca8',
    tileMain: '#8c7ea4', tileDark: '#5c5076', tileTop: '#ffd870', tileTopHi: '#fff7c4',
    accent: '#c57dff',
    water: null,
    plank: { main: '#ecdfc2', hi: '#fffaea', dark: '#b6a684', dot: '#ffd452' },
  },
  starbloom: {
    // Moonbloom Grove: magenta dusk over violet water, lit mint and rose from below
    skyTop: '#160c38', skyMid: '#3a2274', skyBot: '#b0429c',
    sky: [[0, '#160c38'], [0.34, '#34206e'], [0.6, '#6a2f90'], [0.84, '#a8409c'], [1, '#ea6aa8']],
    hillFar: '#231347', hillNear: '#331b5e',
    tileMain: '#48326c', tileDark: '#2a1a46', tileTop: '#ff7ad0', tileTopHi: '#ffcaf0',
    accent: '#5effc8',
    water: { deep: '#22145a', mid: '#38208c', far: '#a84a9e', shallow: '#5c3cba', glint: '#6effd0', foam: '#d8fff4' },
    plank: { main: '#da4aa2', hi: '#ffa2e2', dark: '#922c6a', dot: '#5effc8' },
  },
  citadel: {
    skyTop: '#160917', skyMid: '#36132b', skyBot: '#732436',
    hillFar: '#210d1e', hillNear: '#301124',
    tileMain: '#42304c', tileDark: '#281a30', tileTop: '#ac3c5e', tileTopHi: '#f26480',
    accent: '#ff5775',
    water: null,
    plank: { main: '#3e2440', hi: '#ffd452', dark: '#261a2c', dot: '#ff5775' },
  },
  sanctum: {
    skyTop: '#090614', skyMid: '#241038', skyBot: '#5e1a4a',
    hillFar: '#160b29', hillNear: '#26123d',
    tileMain: '#423258', tileDark: '#281c3c', tileTop: '#cc9838', tileTopHi: '#ffe486',
    accent: '#ffd452',
    water: null,
    plank: { main: '#3e2440', hi: '#ffd452', dark: '#281c3c', dot: '#ff5775' },
  },
};

/** Scales a #rrggbb colour's brightness (f < 1 darkens, f > 1 lightens). */
export function shade(hex, f) {
  const n = parseInt(hex.slice(1, 7), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  const r = c((n >> 16) & 255);
  const g = c((n >> 8) & 255);
  const b = c(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

/** Blends two #rrggbb colours (t = 0 gives a, t = 1 gives b). */
export function mixHex(a, b, t) {
  const pa = parseInt(a.slice(1, 7), 16);
  const pb = parseInt(b.slice(1, 7), 16);
  const ch = (s) => Math.round(((pa >> s) & 255) + (((pb >> s) & 255) - ((pa >> s) & 255)) * t);
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`;
}

const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/**
 * Paints a top-to-bottom gradient through `stops` ([fraction, colour]) into a w x h canvas using
 * only the stop colours, ordered-dithered between neighbours: smooth from a distance, pure pixel
 * art up close. Each pair of stops is first split into `sub` steps of blended colour, so the
 * two colours dithered together are always close. Returns the canvas.
 */
export function ditherGradient(canvas, w, h, given, sub = 3) {
  const stops = [];
  for (let i = 0; i < given.length; i++) {
    stops.push(given[i]);
    if (i + 1 === given.length) break;
    for (let k = 1; k < sub; k++) {
      const f = k / sub;
      stops.push([given[i][0] + (given[i + 1][0] - given[i][0]) * f, mixHex(given[i][1], given[i + 1][1], f)]);
    }
  }
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(w, h);
  const rgb = stops.map(([, c]) => {
    const n = parseInt(c.slice(1, 7), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  });
  let seg = 0;
  for (let y = 0; y < h; y++) {
    const t = h > 1 ? y / (h - 1) : 0;
    while (seg < stops.length - 2 && t > stops[seg + 1][0]) seg++;
    const t0 = stops[seg][0];
    const t1 = stops[Math.min(stops.length - 1, seg + 1)][0];
    const f = t1 > t0 ? Math.max(0, Math.min(1, (t - t0) / (t1 - t0))) : 0;
    const a = rgb[seg];
    const b = rgb[Math.min(rgb.length - 1, seg + 1)];
    for (let x = 0; x < w; x++) {
      const c = f * 16 > BAYER4[(y & 3) * 4 + (x & 3)] + 0.5 ? b : a;
      const i = (y * w + x) * 4;
      img.data[i] = c[0];
      img.data[i + 1] = c[1];
      img.data[i + 2] = c[2];
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/** Small deterministic hash in [0, 1) so decoration is stable between visits. */
export function hash2(a, b, c = 0) {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return s - Math.floor(s);
}
