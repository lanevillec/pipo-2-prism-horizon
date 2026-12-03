// Palettes and tile legend for the pixel-art layer (carried over from Pipo: Primordial Evolution).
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
    // Brighter than the original game's dawn meadow: Sunpetal is a sunny daytime realm
    skyTop: '#2f6db5', skyMid: '#57a5dc', skyBot: '#aee6f0',
    hillFar: '#4a8fa6', hillNear: '#2c8767',
    tileMain: '#4d3a2c', tileDark: '#33241b', tileTop: '#49c469', tileTopHi: '#85f08b',
    accent: '#4de8ff',
    water: { deep: '#2877b3', mid: '#3a92cc', glint: '#c4f4ff', foam: '#f0feff' },
    plank: { main: '#8c5a3c', hi: '#b87d56', dark: '#5c3d29', dot: '#261a14' },
  },
  ruins: {
    skyTop: '#241e3d', skyMid: '#483b6e', skyBot: '#946d87',
    hillFar: '#2e2647', hillNear: '#3b3054',
    tileMain: '#635d73', tileDark: '#413c4f', tileTop: '#9c92b0', tileTopHi: '#c8bfe0',
    accent: '#ffd452',
    water: { deep: '#2a2748', mid: '#3d3966', glint: '#b9a8e8', foam: '#e6dcff' },
    plank: { main: '#7c7391', hi: '#c8bfe0', dark: '#524b66', dot: '#ffd452' },
  },
  caverns: {
    skyTop: '#0b1026', skyMid: '#152047', skyBot: '#1d3663',
    hillFar: '#101836', hillNear: '#16244f',
    tileMain: '#2b3961', tileDark: '#1b2442', tileTop: '#4a7cc7', tileTopHi: '#78d2ff',
    accent: '#78f5ff',
    water: { deep: '#102a57', mid: '#1b4285', glint: '#78f5ff', foam: '#e6fbff' },
    plank: { main: '#3b82d6', hi: '#a8f2ff', dark: '#255a9c', dot: '#78f5ff' },
  },
  sky: {
    skyTop: '#1c2a63', skyMid: '#4c66b0', skyBot: '#f0b68b',
    hillFar: '#394f8f', hillNear: '#586ca8',
    tileMain: '#80758c', tileDark: '#52495e', tileTop: '#f5d27a', tileTopHi: '#fff3b8',
    accent: '#c57dff',
    water: null,
    plank: { main: '#e8dcc0', hi: '#fff8e6', dark: '#b3a380', dot: '#ffd452' },
  },
  starbloom: {
    skyTop: '#140c30', skyMid: '#301a5c', skyBot: '#6e2d78',
    hillFar: '#231347', hillNear: '#331b5e',
    tileMain: '#3e2954', tileDark: '#261738', tileTop: '#ff70c8', tileTopHi: '#ffc2ea',
    accent: '#5effc8',
    water: { deep: '#1d1147', mid: '#2e1b6b', glint: '#5effc8', foam: '#c9fff0' },
    plank: { main: '#d6459e', hi: '#ff9ce0', dark: '#8f2a68', dot: '#5effc8' },
  },
  citadel: {
    skyTop: '#160917', skyMid: '#36132b', skyBot: '#732436',
    hillFar: '#210d1e', hillNear: '#301124',
    tileMain: '#382a3d', tileDark: '#211726', tileTop: '#8f3554', tileTopHi: '#db5879',
    accent: '#ff5775',
    water: null,
    plank: { main: '#382038', hi: '#ffd452', dark: '#211726', dot: '#ff5775' },
  },
  sanctum: {
    skyTop: '#090614', skyMid: '#241038', skyBot: '#5e1a4a',
    hillFar: '#160b29', hillNear: '#26123d',
    tileMain: '#3b2d52', tileDark: '#231936', tileTop: '#c49035', tileTopHi: '#ffe07d',
    accent: '#ffd452',
    water: null,
    plank: { main: '#382038', hi: '#ffd452', dark: '#231936', dot: '#ff5775' },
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

/** Small deterministic hash in [0, 1) so decoration is stable between visits. */
export function hash2(a, b, c = 0) {
  const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return s - Math.floor(s);
}
