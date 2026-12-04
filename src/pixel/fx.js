import * as THREE from 'three';
import { makeCanvasTex, spriteMaterial, uprightGeo, flatGeo, wrapSnapped, sharedSprite } from './sprites.js';
import { PPU, TOP_PPU } from './view.js';
import { shade } from './palette.js';
import { ELEMENTS } from '../evolutions.js';
import { bolt } from './elementArt.js';

// Elemental power effects. Every power is assembled from four hand-animated pixel pieces, each
// painted differently for each of the ten elements:
//   ring   - a shockwave lying on the ground
//   burst  - an impact that blooms outward in mid-air
//   pillar - a tall strike that erupts from the ground (flame column, geyser, ice spires, ...)
//   shot   - a projectile
// plus loose particles that behave like their element (embers rise, snow drifts, rock drops).

const BASE = { c: '#4de8ff', hi: '#d8fcff', lo: '#1ba3cc', alt: '#ffffff' };

/** The palette for an element, or one built around any colour for things that have no element. */
export function fxPalette(el, color) {
  if (ELEMENTS[el]) return ELEMENTS[el];
  if (color) return { c: color, hi: '#ffffff', lo: shade(color, 0.55), alt: '#ffffff' };
  return BASE;
}

function R(ctx, x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
}

const hsh = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const eo = (k) => 1 - (1 - k) * (1 - k);
const clamp01 = (v) => Math.max(0, Math.min(1, v));

function disc(ctx, cx, cy, r, c) {
  for (let y = -Math.floor(r); y <= r; y++) {
    const h = Math.sqrt(Math.max(0, r * r - y * y));
    R(ctx, cx - h, cy + y, h * 2, 1, c);
  }
}

function plus(ctx, x, y, c, big) {
  R(ctx, x, y, 1, 1, c);
  if (big) {
    R(ctx, x - 1, y, 3, 1, c);
    R(ctx, x, y - 1, 1, 3, c);
  }
}

function seg(ctx, x0, y0, x1, y1, c, w = 1) {
  const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let i = 0; i <= n; i++) R(ctx, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, w, w, c);
}

// ------------------------------------------------------------------------------------- RINGS
// Drawn on a quad lying on the ground, so the canvas is twice as wide as it is tall.

/** Danger marker: the whole outline shows at once, then fills from the middle as the strike nears. */
function drawWarn(ctx, k, t, W, H, e) {
  const cx = W / 2;
  const cy = H / 2;
  const rx = W / 2 - 6;
  const ry = H / 2 - 4;
  const blink = Math.floor(t * (k > 0.6 ? 16 : 8)) % 2;
  // Fill grows toward the edge
  const f = Math.min(1, k * 1.05);
  for (let y = -ry * f; y <= ry * f; y += 2) {
    const h = rx * f * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry * f * f || 1)));
    R(ctx, cx - h, cy + y, h * 2, 1, e.c + (blink ? '77' : '4d'));
  }
  // Outline
  const n = Math.max(12, Math.ceil((Math.PI * 2 * rx) / 2));
  for (let i = 0; i < n; i++) {
    if ((i + Math.floor(t * 10)) % 4 === 3) continue;
    const a = (i / n) * Math.PI * 2;
    R(ctx, cx + Math.cos(a) * rx - 0.5, cy + Math.sin(a) * ry - 0.5, 2, 2, blink ? '#ffffff' : e.hi);
  }
}

function drawRing(ctx, k, t, W, H, e, el, lin) {
  const cx = W / 2;
  const cy = H / 2;
  const r = lin ? k : eo(k);
  const rx = (W / 2 - 6) * r;
  const ry = (H / 2 - 4) * r;
  const dying = k > 0.6;
  const n = Math.max(10, Math.ceil((Math.PI * 2 * Math.max(4, rx)) / 2.2));
  const frame = Math.floor(t * 14);

  if (el === 'shadow' && k < 0.7) {
    // The ground itself goes dark inside the ring
    for (let y = -ry; y <= ry; y += 1) {
      const h = rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry || 1)));
      R(ctx, cx - h, cy + y, h * 2, 1, '#0a0410' + (k < 0.4 ? '99' : '55'));
    }
  }
  if (el === 'terra' && k < 0.8) {
    // Cracks run out from the point of impact
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.3;
      bolt(ctx, cx, cy, cx + Math.cos(a) * rx * 0.85, cy + Math.sin(a) * ry * 0.85, i * 9, '#2a2433');
    }
  }

  if (k < 0.3 && el !== 'shadow') {
    for (let y = -ry; y <= ry; y += 2) {
      const h = rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry || 1)));
      R(ctx, cx - h, cy + y, h * 2, 1, e.hi + (k < 0.12 ? '66' : '33'));
    }
  }

  for (let i = 0; i < n; i++) {
    if (dying && (i + frame) % 2) continue;
    if (k > 0.85 && i % 3) continue;
    let a = (i / n) * Math.PI * 2;
    let j = 0;
    if (el === 'volt') j = (hsh(i + frame * 7) - 0.5) * 7;
    else if (el === 'flame') j = (hsh(i + frame * 3) - 0.5) * 3;
    else if (el === 'terra') j = (hsh(i) - 0.5) * 3;
    if (el === 'wind') {
      // Two spiral arms sweeping round instead of a closed ring
      a += t * 9;
      if ((i / n) % 0.5 > 0.36) continue;
      j = -((i / n) % 0.5) * 10;
    }
    const x = cx + Math.cos(a) * (rx + j);
    const y = cy + Math.sin(a) * (ry + j * 0.5);
    if (el === 'terra') {
      R(ctx, x - 2, y - 1, 4, 3, e.lo);
      R(ctx, x - 2, y - 1, 4, 1, e.alt);
    } else {
      R(ctx, x - 2, y - 1, 4, 3, e.c);
      R(ctx, x - 2, y - 1, 3, 1, e.hi);
      if (!dying) R(ctx, x - 1, y + 2, 3, 1, e.lo);
    }
    if (!dying && el !== 'wind') R(ctx, cx + Math.cos(a) * rx * 0.86, cy + Math.sin(a) * ry * 0.86, 2, 1, e.c + 'aa');
    if (el === 'water' && k > 0.15) {
      // A second ripple follows the first
      R(ctx, cx + Math.cos(a) * rx * 0.62, cy + Math.sin(a) * ry * 0.62, 2, 1, i % 2 ? e.hi : e.alt);
    }
  }

  // Ornaments riding the ring
  const m = el === 'holy' ? 12 : 8;
  for (let i = 0; i < m; i++) {
    const a = (i / m) * Math.PI * 2 + (el === 'bloom' ? t * 1.5 : 0);
    const x = cx + Math.cos(a) * rx;
    const y = cy + Math.sin(a) * ry;
    if (k > 0.9) break;
    if (el === 'flame') {
      const h = 3 + Math.round(hsh(i + frame) * 4);
      R(ctx, x - 1, y - h, 3, h, e.c);
      R(ctx, x, y - h + 2, 1, Math.max(1, h - 2), e.hi);
    } else if (el === 'frost') {
      seg(ctx, x, y, x + Math.cos(a) * 5, y + Math.sin(a) * 3 - 3, e.hi);
      plus(ctx, x + Math.cos(a) * 5, y + Math.sin(a) * 3 - 3, e.alt, true);
    } else if (el === 'bloom') {
      R(ctx, x - 2, y - 1, 4, 2, e.c);
      R(ctx, x - 1, y - 2, 2, 4, e.hi);
      R(ctx, x - 1, y - 1, 1, 1, e.alt);
    } else if (el === 'astral') {
      if ((i + frame) % 3) plus(ctx, x, y - 1, i % 2 ? e.hi : e.alt, true);
    } else if (el === 'holy') {
      seg(ctx, x, y, x + Math.cos(a) * 6, y + Math.sin(a) * 3, e.hi);
    } else if (el === 'shadow') {
      R(ctx, x - 1, y - 2 - (frame % 3), 2, 2, e.hi);
    } else if (el === 'volt') {
      if (hsh(i + frame) > 0.5) bolt(ctx, x, y, x + Math.cos(a) * 7, y + Math.sin(a) * 4 - 3, i + frame, e.alt, e.hi);
    } else if (el === 'water') {
      R(ctx, x - 1, y - 2 - Math.round(Math.sin(k * Math.PI) * 4), 2, 2, e.alt);
    }
  }
}

// ------------------------------------------------------------------------------------ BURSTS

function drawBurst(ctx, k, t, W, H, e, el) {
  const cx = W / 2;
  const cy = H / 2;
  const r = 3 + eo(k) * (W / 2 - 9);
  if (k < 0.3) {
    disc(ctx, cx, cy, r * 0.85, el === 'shadow' ? '#0a0410' : e.c);
    disc(ctx, cx, cy, r * 0.55, el === 'shadow' ? e.c : e.hi);
    if (el !== 'shadow') disc(ctx, cx, cy, r * 0.25, '#ffffff');
  } else {
    const n = Math.ceil(r * 2.4);
    for (let i = 0; i < n; i++) {
      if (k > 0.6 && (i + Math.floor(t * 14)) % 2) continue;
      const a = (i / n) * Math.PI * 2;
      R(ctx, cx + Math.cos(a) * r * 0.8 - 1, cy + Math.sin(a) * r * 0.8 - 1, 2, 2, i % 2 ? e.c : e.hi);
    }
  }
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + hsh(i) * 0.5 + (el === 'wind' ? k * 3 : 0);
    const d = r * (0.75 + hsh(i + 3) * 0.45);
    const x = cx + Math.cos(a) * d;
    let y = cy + Math.sin(a) * d;
    if (k > 0.8 && i % 2) continue;
    if (el === 'flame') {
      y -= k * 8;
      R(ctx, x - 1, y - 1, 3, 3, e.c);
      R(ctx, x, y - 2, 1, 2, e.hi);
    } else if (el === 'water' || el === 'base') {
      y += k * k * 14;
      R(ctx, x, y, 2, 3, e.c);
      R(ctx, x, y, 1, 1, e.alt);
    } else if (el === 'frost') {
      seg(ctx, cx + Math.cos(a) * d * 0.6, cy + Math.sin(a) * d * 0.6, x, y, i % 2 ? e.hi : e.c);
      plus(ctx, x, y, e.hi, true);
    } else if (el === 'bloom') {
      y += k * 6 + Math.sin(t * 8 + i) * 1.5;
      R(ctx, x - 1, y, 3, 2, i % 2 ? e.c : e.hi);
      R(ctx, x, y - 1, 1, 1, e.c);
    } else if (el === 'terra') {
      y += k * k * 18;
      R(ctx, x - 1, y - 1, 3, 3, e.lo);
      R(ctx, x - 1, y - 1, 3, 1, i % 3 ? e.alt : e.hi);
    } else if (el === 'wind') {
      R(ctx, x - 2, y, 5, 1, e.hi);
      R(ctx, x + Math.sin(a) * 2, y - Math.cos(a) * 2, 3, 1, e.c);
    } else if (el === 'volt') {
      bolt(ctx, cx + Math.cos(a) * d * 0.35, cy + Math.sin(a) * d * 0.35, x, y, i + Math.floor(t * 20), i % 2 ? e.hi : e.c, e.hi);
    } else if (el === 'astral') {
      plus(ctx, x, y, i % 2 ? e.hi : e.alt, true);
      R(ctx, x, y, 1, 1, '#ffffff');
    } else if (el === 'holy') {
      seg(ctx, cx + Math.cos(a) * d * 0.5, cy + Math.sin(a) * d * 0.5, x, y, i % 2 ? e.hi : e.c);
    } else if (el === 'shadow') {
      y -= k * 5;
      R(ctx, x - 1, y - 1, 3, 3, e.lo);
      R(ctx, x, y, 1, 1, e.hi);
    } else {
      R(ctx, x - 1, y - 1, 2, 2, i % 2 ? e.c : e.hi);
    }
  }
  if (el === 'holy' || el === 'astral') {
    // A four-point flare through the middle
    const L = (W / 2 - 4) * Math.sin(Math.min(1, k * 1.6) * Math.PI);
    R(ctx, cx - L, cy, L * 2, 1, e.hi);
    R(ctx, cx, cy - L, 1, L * 2, e.hi);
    R(ctx, cx - L * 0.4, cy - 1, L * 0.8, 3, '#ffffff');
    R(ctx, cx - 1, cy - L * 0.4, 3, L * 0.8, '#ffffff');
  }
}

// ----------------------------------------------------------------------------------- PILLARS
// 48 x 96, standing on the bottom-centre of the canvas.

function spikes(ctx, k, W, H, list, lo, mid, hi) {
  const bx = W / 2;
  const by = H - 4;
  const grow = eo(Math.min(1, k / 0.16));
  const gone = k > 0.7 ? (k - 0.7) / 0.3 : 0;
  for (const [ox, hh, ww, lean] of list) {
    const h = hh * grow;
    for (let y = 0; y < h; y++) {
      const f = y / h;
      const w = Math.max(1, ww * (1 - f));
      const x = bx + ox + lean * y;
      if (gone && hsh(ox * 3 + y) < gone * 1.25) continue;
      const fall = gone * gone * 14 * hsh(y + ox);
      R(ctx, x - w, by - y + fall, w * 2, 1, mid);
      R(ctx, x - w, by - y + fall, Math.max(1, w * 0.6), 1, hi);
      R(ctx, x + w * 0.4, by - y + fall, Math.max(1, w * 0.6), 1, lo);
    }
  }
}

const PILLAR = {
  flame(ctx, k, t, W, H, e) {
    const grow = Math.min(1, k / 0.22);
    const die = k > 0.7 ? (1 - k) / 0.3 : 1;
    const hgt = (H - 10) * eo(grow);
    const base = 11 * die + 2;
    const bx = W / 2;
    const by = H - 4;
    for (let y = 0; y < hgt; y += 2) {
      const f = y / hgt;
      const wob = Math.sin(t * 14 + y * 0.35) * 2.5 * f + Math.sin(t * 23 + y * 0.8) * f;
      const w = base * Math.pow(1 - f, 0.7) + 1;
      R(ctx, bx - w + wob, by - y, w * 2, 2, e.lo);
      if (w > 3) R(ctx, bx - w * 0.7 + wob, by - y, w * 1.4, 2, e.c);
      if (w > 5) R(ctx, bx - w * 0.42 + wob * 0.6, by - y, w * 0.84, 2, e.hi);
      if (w > 8) R(ctx, bx - w * 0.16, by - y, w * 0.32 + 1, 2, e.alt);
    }
    for (let i = 0; i < 9; i++) {
      const ph = (k * 1.7 + hsh(i)) % 1;
      R(ctx, bx + (hsh(i + 5) - 0.5) * 34, by - ph * hgt * 1.05, 2, 2, i % 2 ? e.hi : e.c);
    }
  },

  water(ctx, k, t, W, H, e) {
    const up = Math.sin(Math.min(1, k / 0.85) * Math.PI);
    const hgt = (H - 18) * Math.pow(up, 0.6);
    const bx = W / 2;
    const by = H - 4;
    for (let y = 0; y < hgt; y += 2) {
      const f = y / Math.max(1, hgt);
      const w = 5 + Math.sin(t * 10 + y * 0.5) * 1.2 + (f > 0.8 ? (f - 0.8) * 32 : 0) + (f < 0.12 ? (0.12 - f) * 40 : 0);
      R(ctx, bx - w, by - y, w * 2, 2, e.c);
      R(ctx, bx - w + 1, by - y, 2, 2, e.hi);
      R(ctx, bx + w * 0.3, by - y, 2, 2, e.lo);
      if ((y + Math.floor(t * 30)) % 6 === 0) R(ctx, bx - 1, by - y, 2, 2, e.alt);
    }
    if (hgt > 4) {
      R(ctx, bx - 9, by - hgt - 3, 18, 4, e.alt);
      R(ctx, bx - 6, by - hgt - 5, 12, 2, e.hi);
    }
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i - 4.5) * 0.28;
      const d = k * 50;
      const x = bx + Math.cos(a) * d * 0.9;
      const y = by - (H - 18) * 0.8 + Math.sin(a) * d + k * k * 70;
      if (y < by && k > 0.15) R(ctx, x, y, 2, 3, i % 2 ? e.hi : e.c);
    }
  },

  frost(ctx, k, t, W, H, e) {
    spikes(ctx, k, W, H, [[-18, 30, 4, -0.25], [17, 34, 4, 0.22], [-10, 54, 5, -0.12], [10, 60, 5, 0.1], [0, 84, 7, 0]], e.lo, e.c, e.hi);
    for (let i = 0; i < 8; i++) {
      if (Math.sin(t * 9 + i * 2.3) < 0.2) continue;
      plus(ctx, W / 2 + (hsh(i) - 0.5) * 40, H - 10 - hsh(i + 4) * 78 + k * 10, i % 2 ? e.hi : e.alt, true);
    }
  },

  terra(ctx, k, t, W, H, e) {
    spikes(ctx, k, W, H, [[-13, 42, 7, -0.1], [13, 46, 7, 0.08], [0, 66, 10, 0.02]], '#3e4152', e.lo, e.alt);
    const grow = eo(Math.min(1, k / 0.16));
    if (k < 0.7) {
      // Amber veins
      for (let i = 0; i < 6; i++) R(ctx, W / 2 - 4 + hsh(i) * 8, H - 8 - hsh(i + 2) * 52 * grow, 2, 3, i % 2 ? e.hi : e.c);
    }
    // Dust billows at the base
    for (let i = 0; i < 6; i++) {
      const d = 6 + k * 20;
      disc(ctx, W / 2 + (i - 2.5) * d * 0.38, H - 5 - hsh(i) * 4 - k * 6, Math.max(1, 4 * (1 - k)), e.alt + '99');
    }
  },

  bloom(ctx, k, t, W, H, e) {
    const bx = W / 2;
    const by = H - 4;
    const h = 56 * eo(Math.min(1, k / 0.3));
    let tx = bx;
    for (let y = 0; y < h; y++) {
      tx = bx + Math.sin(y * 0.14) * 4;
      R(ctx, tx - 1, by - y, 3, 1, e.lo);
      R(ctx, tx - 1, by - y, 1, 1, '#8dffa8');
      if (y % 12 === 6) {
        const s = (y / 12) % 2 < 1 ? -1 : 1;
        R(ctx, s < 0 ? tx - 7 : tx + 2, by - y - 1, 6, 3, e.lo);
        R(ctx, s < 0 ? tx - 6 : tx + 3, by - y - 1, 4, 1, '#8dffa8');
      }
    }
    const open = clamp01((k - 0.22) / 0.22);
    if (open > 0) {
      const fall = k > 0.7 ? (k - 0.7) / 0.3 : 0;
      const fy = by - h;
      for (let ring = 0; ring < 2; ring++) {
        const n = ring ? 6 : 8;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + ring * 0.4 + t * 0.6;
          const d = (ring ? 5 : 10) * open + fall * 16;
          const pr = (ring ? 3 : 4) * open * (1 - fall * 0.6);
          disc(ctx, tx + Math.cos(a) * d, fy + Math.sin(a) * d + fall * fall * 22, pr, ring ? e.hi : e.c);
        }
      }
      disc(ctx, tx, fy, 3 * open, e.alt);
    }
  },

  wind(ctx, k, t, W, H, e) {
    const bx = W / 2;
    const by = H - 4;
    const hgt = (H - 12) * eo(Math.min(1, k / 0.2));
    const thin = k > 0.7 ? (k - 0.7) / 0.3 : 0;
    for (let y = 0; y < hgt; y += 2) {
      if (thin && hsh(y) < thin) continue;
      const f = y / (H - 12);
      const w = 3 + f * 17;
      const xo = Math.sin(t * 12 + y * 0.22) * (2 + f * 5);
      R(ctx, bx - w + xo, by - y, w * 2, 2, e.alt + '77');
      if (y % 4 === 0) R(ctx, bx - w + xo, by - y, w * 2, 1, e.hi);
      R(ctx, bx - w + xo, by - y, 2, 2, e.lo);
      R(ctx, bx - w * 0.6 + xo, by - y - 1, w, 1, e.c);
      const dash = ((t * 60 + y * 5) % (w * 2)) - w;
      R(ctx, bx + dash + xo, by - y - 1, 4, 2, '#ffffff');
    }
    for (let i = 0; i < 6; i++) {
      const a = t * 10 + i;
      R(ctx, bx + Math.cos(a) * (10 + i * 2), by - ((k * 90 + i * 17) % (H - 12)), 2, 1, e.lo);
    }
  },

  volt(ctx, k, t, W, H, e) {
    const bx = W / 2;
    const by = H - 4;
    const frame = Math.floor(t * 30);
    if (k < 0.65) {
      for (let b = 0; b < 3; b++) {
        const seed = frame * 3 + b;
        const sx = bx + (hsh(seed) - 0.5) * 26;
        bolt(ctx, sx + 1, 0, bx + 1, by, seed, e.c);
        bolt(ctx, sx, 0, bx, by, seed, b ? e.alt : e.hi);
        if (!b) bolt(ctx, sx - 1, 0, bx - 1, by, seed, '#ffffff');
      }
      disc(ctx, bx, by - 2, 9 * (1 - k), e.hi);
      disc(ctx, bx, by - 2, 5 * (1 - k), '#ffffff');
    }
    for (let i = 0; i < 8; i++) {
      const s = frame + i * 13;
      if (hsh(s) < 0.4 + k * 0.4) continue;
      const a = hsh(s + 1) * Math.PI;
      const d = 6 + hsh(s + 2) * 16;
      bolt(ctx, bx, by - 2, bx + Math.cos(a) * d, by - 2 - Math.sin(a) * d, s, i % 2 ? e.hi : e.alt, e.hi);
    }
  },

  astral(ctx, k, t, W, H, e) {
    const bx = W / 2;
    const by = H - 6;
    if (k < 0.28) {
      // A star falls
      const y = (by - 4) * (k / 0.28);
      R(ctx, bx - 1, Math.max(0, y - 34), 2, Math.min(34, y), e.c + 'aa');
      R(ctx, bx, Math.max(0, y - 20), 1, Math.min(20, y), e.hi);
      disc(ctx, bx, y, 3, e.hi);
      disc(ctx, bx, y, 1.5, '#ffffff');
    } else {
      const kk = (k - 0.28) / 0.72;
      const L = 32 * Math.sin(Math.min(1, kk * 1.4) * Math.PI * 0.5) * (1 - kk * kk);
      const cy = by - 10;
      R(ctx, bx - L, cy, L * 2, 1, e.hi);
      R(ctx, bx, cy - L * 1.4, 1, L * 2.8, e.hi);
      R(ctx, bx - L * 0.5, cy - 1, L, 3, '#ffffff');
      R(ctx, bx - 1, cy - L * 0.7, 3, L * 1.4, '#ffffff');
      for (const s of [-1, 1]) {
        seg(ctx, bx, cy, bx + s * L * 0.55, cy - L * 0.55, e.alt);
        seg(ctx, bx, cy, bx + s * L * 0.55, cy + L * 0.3, e.c);
      }
      disc(ctx, bx, cy, 4 * (1 - kk), '#ffffff');
      for (let i = 0; i < 10; i++) {
        if (Math.sin(t * 10 + i * 2) < 0) continue;
        const a = hsh(i) * Math.PI * 2;
        const d = 8 + kk * 26 * hsh(i + 3);
        plus(ctx, bx + Math.cos(a) * d, cy + Math.sin(a) * d * 1.4, i % 2 ? e.hi : e.alt, i % 3 === 0);
      }
    }
  },

  holy(ctx, k, t, W, H, e) {
    const bx = W / 2;
    const by = H - 4;
    const wide = k < 0.14 ? k / 0.14 : k > 0.7 ? (1 - k) / 0.3 : 1;
    const w = 9 * wide + Math.sin(t * 30) * 0.6;
    R(ctx, bx - w, 0, w * 2, by, e.c + '44');
    R(ctx, bx - w * 0.6, 0, w * 1.2, by, e.hi + '77');
    R(ctx, bx - w * 0.22, 0, w * 0.44 + 1, by, '#ffffffdd');
    for (let y = 0; y < by; y += 2) {
      R(ctx, bx - w - 1, y, 1, 1, e.c);
      R(ctx, bx + w, y + 1, 1, 1, e.c);
    }
    R(ctx, bx - w - 7, by - 2, (w + 7) * 2, 3, e.hi);
    R(ctx, bx - w - 3, by - 4, (w + 3) * 2, 2, '#ffffff');
    for (let i = 0; i < 9; i++) {
      const ph = (k * 1.4 + hsh(i)) % 1;
      plus(ctx, bx + (hsh(i + 2) - 0.5) * 38, by - ph * (H - 10), i % 3 === 0 ? e.alt : e.hi, ph > 0.2 && ph < 0.8);
    }
  },

  shadow(ctx, k, t, W, H, e) {
    const bx = W / 2;
    const by = H - 4;
    const open = Math.sin(k * Math.PI);
    const frame = Math.floor(t * 12);
    for (let y = 8; y < by; y++) {
      const f = (y - 8) / (by - 8);
      const half = open * 9 * Math.sin(f * Math.PI) + hsh(y + frame) * 2 * open;
      if (half < 0.6) continue;
      R(ctx, bx - half - 1, y, 2, 1, e.hi);
      R(ctx, bx + half - 1, y, 2, 1, e.hi);
      R(ctx, bx - half + 1, y, Math.max(1, half * 2 - 2), 1, '#0a0410');
      if (half > 4 && (y + frame) % 5 === 0) R(ctx, bx - half * 0.4, y, half * 0.8, 1, e.c);
    }
    if (open > 0.6) {
      // Something looks back
      R(ctx, bx - 5, H * 0.42, 3, 2, e.hi);
      R(ctx, bx + 2, H * 0.42, 3, 2, e.hi);
      R(ctx, bx - 4, H * 0.42, 1, 1, '#ffe64d');
      R(ctx, bx + 3, H * 0.42, 1, 1, '#ffe64d');
    }
    for (let i = 0; i < 5; i++) {
      const y0 = 18 + i * 14;
      const s = i % 2 ? 1 : -1;
      const reach = open * (10 + hsh(i) * 10);
      bolt(ctx, bx, y0, bx + s * reach, y0 - 6 + Math.sin(t * 9 + i) * 5, i + frame, i % 2 ? e.c : e.alt);
    }
  },
};
PILLAR.base = PILLAR.water;

// ------------------------------------------------------------------------------------- SHOTS
// 16 x 16, centred. Hostile shots get a dark rim so they never read as friendly.

function drawShot(ctx, t, el, e, hostile) {
  const c = 8;
  const f = Math.floor(t * 12);
  if (hostile) disc(ctx, c, c, 6.5, '#12081c');
  if (el === 'flame') {
    disc(ctx, c, c, 5, e.lo);
    disc(ctx, c, c, 4, e.c);
    disc(ctx, c, c, 2.4, e.hi);
    R(ctx, c - 1, c - 1, 2, 2, e.alt);
    R(ctx, c - 3 + (f % 3) * 2, c - 7, 2, 3, e.c);
    R(ctx, c + 3 - (f % 2) * 5, c - 6, 1, 2, e.hi);
  } else if (el === 'water' || el === 'base') {
    disc(ctx, c, c, 5, e.lo);
    disc(ctx, c, c, 4, e.c);
    R(ctx, c - 3, c - 3, 3, 2, e.alt);
    R(ctx, c - 3 + (f % 4), c + 2, 4, 1, e.hi);
    R(ctx, c + 2, c - 6 - (f % 2), 2, 2, e.hi);
  } else if (el === 'frost') {
    R(ctx, c - 1, c - 7, 2, 14, e.hi);
    R(ctx, c - 7, c - 1, 14, 2, e.hi);
    seg(ctx, c - 4, c - 4, c + 4, c + 4, e.c);
    seg(ctx, c - 4, c + 4, c + 4, c - 4, e.c);
    disc(ctx, c, c, 2.5, e.alt);
    R(ctx, c - 1, c - 1, 2, 2, '#ffffff');
    if (f % 2) plus(ctx, c + 5, c - 5, '#ffffff', true);
  } else if (el === 'bloom') {
    const a0 = f * 0.4;
    for (let i = 0; i < 5; i++) {
      const a = a0 + (i / 5) * Math.PI * 2;
      disc(ctx, c + Math.cos(a) * 4, c + Math.sin(a) * 4, 2.4, i % 2 ? e.c : e.hi);
    }
    disc(ctx, c, c, 2, e.alt);
  } else if (el === 'terra') {
    disc(ctx, c, c, 5.5, '#3e4152');
    disc(ctx, c, c, 4.5, e.lo);
    R(ctx, c - 3, c - 4, 5, 2, e.alt);
    const a = f * 0.5;
    R(ctx, c + Math.cos(a) * 2 - 1, c + Math.sin(a) * 2 - 1, 3, 3, e.hi);
    seg(ctx, c - 3, c + 1, c, c + 4, '#2a2433');
  } else if (el === 'wind') {
    const a0 = f * 0.9;
    for (let arm = 0; arm < 2; arm++) {
      for (let i = 0; i < 7; i++) {
        const a = a0 + arm * Math.PI + i * 0.32;
        const r = 1.5 + i * 0.8;
        R(ctx, c + Math.cos(a) * r - 1, c + Math.sin(a) * r, 2, 2, i > 4 ? e.c : e.hi);
      }
    }
    R(ctx, c - 1, c - 1, 2, 2, '#ffffff');
  } else if (el === 'volt') {
    disc(ctx, c, c, 3.5, e.c);
    disc(ctx, c, c, 2, '#ffffff');
    for (let i = 0; i < 4; i++) {
      const a = hsh(f * 4 + i) * Math.PI * 2;
      bolt(ctx, c, c, c + Math.cos(a) * 7, c + Math.sin(a) * 7, f + i, i % 2 ? e.alt : e.hi);
    }
  } else if (el === 'astral') {
    const L = 6 + (f % 2);
    R(ctx, c - L, c, L * 2 + 1, 1, e.hi);
    R(ctx, c, c - L, 1, L * 2 + 1, e.hi);
    disc(ctx, c, c, 2.6, e.c);
    disc(ctx, c, c, 1.5, '#ffffff');
    const a = t * 6;
    plus(ctx, c + Math.cos(a) * 6, c + Math.sin(a) * 4, e.alt, false);
  } else if (el === 'holy') {
    R(ctx, c - 1, c - 7, 3, 14, e.c);
    R(ctx, c - 5, c - 3, 11, 3, e.c);
    R(ctx, c, c - 6, 1, 12, e.hi);
    R(ctx, c - 4, c - 2, 9, 1, e.hi);
    R(ctx, c - 1, c - 3, 3, 3, '#ffffff');
    if (f % 2) plus(ctx, c - 5, c + 5, e.alt, true);
  } else if (el === 'shadow') {
    disc(ctx, c, c, 5.5, e.hi);
    disc(ctx, c, c, 4.5, '#0a0410');
    disc(ctx, c, c, 2.5, e.c);
    R(ctx, c - 1, c - 1, 2, 2, '#ffe64d');
    R(ctx, c - 6 + (f % 3), c + 5, 2, 2, e.c);
    R(ctx, c + 4 - (f % 2), c - 7, 2, 2, e.lo);
  } else {
    disc(ctx, c, c, 5, e.lo);
    disc(ctx, c, c, 4, e.c);
    disc(ctx, c, c, 2, e.hi);
  }
}

/** A projectile sprite. Shots of one kind share a single animated canvas. */
export function buildElementShot(el, color, hostile) {
  const known = !!ELEMENTS[el] || el === 'base';
  const key = `shot_${known ? el : color}_${hostile ? 'h' : 'p'}`;
  const e = fxPalette(known ? el : null, color);
  const s = sharedSprite(key, 16, 16, (ctx, t) => drawShot(ctx, t, known ? el : 'plain', e, hostile), true);
  return wrapSnapped(new THREE.Mesh(uprightGeo(16, 16, 8, 8), s.mat));
}

// --------------------------------------------------------------------------------- PARTICLES
// How loose particles of each element move: [gravity, upward kick, sideways speed, lifetime]

const MOTION = {
  base: [14, 4, 4, 0.5],
  flame: [-7, 1.5, 2.6, 0.6],
  water: [17, 5, 3.8, 0.55],
  frost: [3.5, 1.2, 2.6, 0.9],
  bloom: [3, 2, 2.4, 1.0],
  terra: [24, 6, 3.6, 0.6],
  wind: [0, 0.6, 7.5, 0.35],
  volt: [0, 0, 9, 0.2],
  astral: [-1.5, 0.6, 2.2, 0.9],
  holy: [-5, 1, 1.8, 0.8],
  shadow: [-4, 0.5, 2, 0.8],
};

export function particleMotion(el) {
  return MOTION[el] || MOTION.base;
}

export function particleColors(el, color) {
  const e = fxPalette(el, color);
  return [e.hi, e.c, e.c, e.alt, e.lo];
}

// ------------------------------------------------------------------------------------- LAYER

export class FxLayer {
  constructor(group) {
    this.group = group;
    this.items = [];
  }

  _add(mesh, w, h, c, life, delay, draw, x, y, z, lift) {
    const root = wrapSnapped(mesh, 0, 0, 0, lift);
    root.position.set(x, y, z);
    root.visible = delay <= 0;
    this.group.add(root);
    const item = { root, mesh, w, h, ctx: c.ctx, tex: c.tex, life, maxLife: life, delay, draw, follow: null };
    this.items.push(item);
    return item;
  }

  /** Ground shockwave of the given world radius. */
  ring(el, x, y, z, radius, opts = {}) {
    const e = fxPalette(el, opts.color);
    const w = Math.max(16, Math.ceil(radius * 2 * PPU) + 16);
    const h = Math.max(12, Math.ceil(radius * 2 * TOP_PPU) + 16);
    const c = makeCanvasTex(w, h);
    const mat = spriteMaterial(c.tex, { depthWrite: false });
    const mesh = new THREE.Mesh(flatGeo(w, h), mat);
    const style = ELEMENTS[el] ? el : 'plain';
    return this._add(mesh, w, h, c, opts.life || 0.5, opts.delay || 0, (ctx, k, t) => drawRing(ctx, k, t, w, h, e, style, !!opts.linear), x, y, z, 0.04);
  }

  /** Marks the ground a strike is about to hit: world radius, lasting until it lands. */
  warn(el, x, y, z, radius, opts = {}) {
    const e = fxPalette(el, opts.color);
    const w = Math.max(16, Math.ceil(radius * 2 * PPU) + 12);
    const h = Math.max(12, Math.ceil(radius * 2 * TOP_PPU) + 8);
    const c = makeCanvasTex(w, h);
    const mat = spriteMaterial(c.tex, { depthWrite: false });
    const mesh = new THREE.Mesh(flatGeo(w, h), mat);
    return this._add(mesh, w, h, c, opts.life || 0.6, opts.delay || 0, (ctx, k, t) => drawWarn(ctx, k, t, w, h, e), x, y, z, 0.04);
  }

  /** Mid-air impact. `size` is the canvas edge in pixels (64 is a normal hit, 96 a big one). */
  burst(el, x, y, z, opts = {}) {
    const e = fxPalette(el, opts.color);
    const s = opts.size || 64;
    const c = makeCanvasTex(s, s);
    const mat = spriteMaterial(c.tex, { depthWrite: false });
    const mesh = new THREE.Mesh(uprightGeo(s, s, s / 2, s / 2), mat);
    const style = ELEMENTS[el] ? el : el === 'base' ? 'base' : 'plain';
    return this._add(mesh, s, s, c, opts.life || 0.38, opts.delay || 0, (ctx, k, t) => drawBurst(ctx, k, t, s, s, e, style), x, y, z, null);
  }

  /** A tall strike erupting from the ground at (x, y, z). */
  pillar(el, x, y, z, opts = {}) {
    const e = fxPalette(el, opts.color);
    const W = 48;
    const H = 96;
    const c = makeCanvasTex(W, H);
    const mat = spriteMaterial(c.tex, { depthWrite: false });
    const mesh = new THREE.Mesh(uprightGeo(W, H, W / 2, H - 4), mat);
    const fn = PILLAR[el] || PILLAR.base;
    return this._add(mesh, W, H, c, opts.life || 0.7, opts.delay || 0, (ctx, k, t) => fn(ctx, k, t, W, H, e), x, y, z, null);
  }

  /** A fading silhouette left behind by a dash. */
  ghost(x, y, z, color, w = 16, h = 14) {
    const W = 24;
    const H = 20;
    const c = makeCanvasTex(W, H);
    const mat = spriteMaterial(c.tex, { depthWrite: false });
    const mesh = new THREE.Mesh(uprightGeo(W, H, W / 2, H - 1), mat);
    return this._add(mesh, W, H, c, 0.26, 0, (ctx, k) => {
      const a = k < 0.33 ? 'cc' : k < 0.66 ? '88' : '44';
      const l = W / 2 - w / 2;
      const tp = H - 1 - h;
      R(ctx, l + 2, tp, w - 4, h, color + a);
      R(ctx, l, tp + 3, w, h - 4, color + a);
      R(ctx, l + 3, tp + 2, 3, 2, '#ffffff' + a);
    }, x, y, z, null);
  }

  update(dt, time) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      if (it.delay > 0) {
        it.delay -= dt;
        if (it.delay > 0) continue;
        it.root.visible = true;
      }
      it.life -= dt;
      if (it.life <= 0) {
        this._remove(it);
        this.items.splice(i, 1);
        continue;
      }
      if (it.follow) it.root.position.set(it.follow.x, it.follow.y + (it.followY || 0), it.follow.z);
      it.ctx.clearRect(0, 0, it.w, it.h);
      it.draw(it.ctx, 1 - it.life / it.maxLife, time);
      it.tex.needsUpdate = true;
    }
  }

  _remove(it) {
    this.group.remove(it.root);
    it.tex.dispose();
    it.mesh.material.dispose();
  }

  clear() {
    for (const it of this.items) this._remove(it);
    this.items.length = 0;
  }
}
