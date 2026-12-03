import { ELEMENTS } from '../evolutions.js';

// The element kit: everything that makes a blob read as its element at a glance. Pipo and Vex
// are both dressed from it, so a Flame Vex facing a Water Pipo speak the same visual language.
//
// Each element paints three layers around the plain body:
//   back  - what stands behind the body (flame mane, wings, ice spikes, petals, ...)
//   mark  - what is worn on the body itself (belly glow, rock plates, star specks, ...)
//   front - headgear, then the loose motes that drift around it (embers, snow, sparks, ...)
// All of it grows with the form's tier (1-5).

function px(ctx, x, y, w, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

const hsh = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

const GOLD = '#ffd452';

function line(ctx, x0, y0, x1, y1, c, w = 1) {
  const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
  for (let i = 0; i <= n; i++) px(ctx, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, w, w, c);
}

function plus(ctx, x, y, c, big) {
  px(ctx, x, y, 1, 1, c);
  if (big) {
    px(ctx, x - 1, y, 3, 1, c);
    px(ctx, x, y - 1, 1, 3, c);
  }
}

/** Jagged lightning from one point to another; `seed` picks the kinks. */
export function bolt(ctx, x0, y0, x1, y1, seed, c, core) {
  const segs = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 4));
  let px0 = x0;
  let py0 = y0;
  for (let i = 1; i <= segs; i++) {
    const f = i / segs;
    const jx = i === segs ? 0 : (hsh(seed + i * 3.1) - 0.5) * 5;
    const jy = i === segs ? 0 : (hsh(seed + i * 5.7) - 0.5) * 5;
    const nx = x0 + (x1 - x0) * f + jx;
    const ny = y0 + (y1 - y0) * f + jy;
    line(ctx, px0, py0, nx, ny, c, 1);
    px0 = nx;
    py0 = ny;
  }
  if (core) px(ctx, x1 - 1, y1 - 1, 2, 2, core);
}

/** Feathered (or bat) wings: stacked rows that shorten downward, with a raised tip. */
function wings(ctx, g, t, main, tip, size, pairs, bat) {
  const flap = Math.round(Math.sin(t * 10) * 2);
  for (let p = 0; p < pairs; p++) {
    const yBase = g.top + 2 + p * 5 + (p % 2 ? -flap : flap);
    const len = size - p * 2;
    for (const s of [-1, 1]) {
      for (let r = 0; r < 4; r++) {
        const l = Math.max(2, len - r * 2);
        const x = s < 0 ? g.left - l : g.right;
        px(ctx, x, yBase + r * 2, l, 2, r === 0 ? tip : main);
        if (bat && r > 0) px(ctx, s < 0 ? x : x + l - 1, yBase + r * 2 + 1, 1, 2, tip);
      }
      px(ctx, s < 0 ? g.left - len - 1 : g.right + len - 1, yBase - 2, 2, 3, tip);
    }
  }
}

/** Dots travelling an ellipse round the body; `half` picks the part behind (-1) or in front (1). */
function orbit(ctx, g, t, half, count, rx, ry, tilt, speed, draw) {
  const my = g.top + g.bh * 0.55;
  for (let i = 0; i < count; i++) {
    const a = t * speed + (i * Math.PI * 2) / count;
    const sn = Math.sin(a);
    if ((sn < 0 ? -1 : 1) !== half) continue;
    draw(g.cx + Math.cos(a) * rx, my + sn * ry + Math.cos(a) * tilt, i);
  }
}

const KIT = {
  // ----------------------------------------------------------------------------------- FLAME
  flame: {
    back(ctx, g, T, t, e) {
      const n = g.bw + 6;
      for (let i = 0; i < n; i += 2) {
        const edge = Math.abs(i - n / 2 + 1) / (n / 2);
        const base = (4 + T * 1.7) * (1 - edge * 0.6);
        const hgt = Math.max(1, Math.round(base + Math.sin(t * 9 + i * 1.7) * 1.6 + Math.sin(t * 15 + i * 0.6)));
        const y0 = g.top + 3 + Math.round(edge * 5);
        const x = g.left - 3 + i;
        px(ctx, x, y0 - hgt, 2, hgt + 3, e.lo);
        if (hgt > 2) px(ctx, x, y0 - hgt + 2, 2, hgt + 1, e.c);
        if (hgt > 5) px(ctx, x, y0 - hgt + 5, 2, hgt - 2, e.hi);
      }
      if (T >= 3) {
        // Phoenix wings: three licking feathers a side
        for (const s of [-1, 1]) {
          for (let k = 0; k < 3; k++) {
            const len = 4 + T - k * 2 + Math.round(Math.sin(t * 11 + k * 2 + s));
            const wy = g.top + 3 + k * 3 + Math.round(Math.sin(t * 8 + k));
            const wx = s < 0 ? g.left - len : g.right;
            px(ctx, wx, wy, len, 2, k === 0 ? e.hi : e.c);
            px(ctx, s < 0 ? wx - 1 : wx + len - 1, wy - 1, 2, 2, e.lo);
          }
        }
      }
    },
    mark(ctx, g, T, t, e) {
      // Heat rises through the body: a glowing base and hot flecks
      px(ctx, g.left + 2, g.bottom - 3, g.bw - 4, 2, e.hi + '99');
      px(ctx, g.left + 4, g.bottom - 2, g.bw - 8, 1, e.alt + 'cc');
      const k = Math.floor(t * 8);
      px(ctx, g.left + 2 + (k % 3), g.bottom - 5, 1, 1, e.hi);
      px(ctx, g.right - 4 - (k % 2), g.bottom - 6, 1, 1, e.hi);
    },
    crown(ctx, g, T, t, e, ty) {
      const f = Math.floor(t * 12) % 2;
      const s = T >= 4 ? 3 : T >= 2 ? 2 : 1;
      px(ctx, g.cx - 2 - s, ty - 2, 4 + s * 2, 3, e.lo);
      px(ctx, g.cx - 1 - s + f, ty - 3 - s, 2 + s * 2, 3 + s, e.c);
      px(ctx, g.cx - 1 + (1 - f), ty - 4 - s * 2, 2, 3 + s, e.hi);
      px(ctx, g.cx - 1 + f, ty - 2, 2, 2, e.alt);
    },
    motes(ctx, g, n, t, e) {
      for (let i = 0; i < n; i++) {
        const ph = (t * (0.7 + hsh(i) * 0.5) + hsh(i + 9)) % 1;
        if (ph > 0.85) continue;
        const x = g.left - 4 + hsh(i + 3) * (g.bw + 8) + Math.sin(t * 4 + i) * 1.5;
        const y = g.bottom - 3 - ph * (g.bh + 12);
        px(ctx, x, y, i % 3 === 0 ? 2 : 1, i % 3 === 0 ? 2 : 1, ph < 0.4 ? e.hi : e.c);
      }
    },
  },

  // ----------------------------------------------------------------------------------- WATER
  water: {
    back(ctx, g, T, t, e) {
      // Twin fountain jets arcing out and falling back
      const n = 5 + T;
      for (const s of [-1, 1]) {
        for (let k = 0; k < n; k++) {
          const wob = Math.sin(t * 6 + k * 0.9 + s) * 0.8;
          const x = (s < 0 ? g.left + 1 : g.right - 3) + s * k * 1.3;
          const y = g.top + 4 - k * 2.2 + k * k * 0.36 + wob;
          const w = k < n - 3 ? 3 : 2;
          px(ctx, x, y, w, 3, k > n - 3 ? e.hi : e.c);
          px(ctx, x, y, w, 1, k % 2 ? e.hi : e.alt);
        }
      }
      if (T >= 3) {
        orbit(ctx, g, t, -1, 4 + T, g.bw * 0.5 + 6, 3, 2, 3.2, (x, y, i) => {
          px(ctx, x - 1, y - 1, 2, 2, i % 2 ? e.hi : e.c);
        });
      }
    },
    mark(ctx, g, T, t, e) {
      // The body is a vessel: a lighter waterline sloshes across it
      for (let x = g.left + 2; x < g.right - 2; x++) {
        const y = g.top + 3 + Math.round(Math.sin(t * 4 + x * 0.8));
        px(ctx, x, y, 1, 1, e.alt + 'dd');
        px(ctx, x, g.top + 1, 1, y - g.top - 1, '#ffffff33');
      }
      const by = g.bottom - 3 - (Math.floor(t * 6) % 5);
      px(ctx, g.left + 4, by, 1, 1, e.alt);
      px(ctx, g.right - 5, by + 2, 1, 1, e.alt);
    },
    crown(ctx, g, T, t, e, ty) {
      // Fin ears
      for (const s of [-1, 1]) {
        const x = s < 0 ? g.left - 3 : g.right;
        px(ctx, x, g.top + 3, 3, 5, e.c);
        px(ctx, s < 0 ? x : x + 2, g.top + 2, 1, 7, e.hi);
        px(ctx, s < 0 ? x + 2 : x, g.top + 4, 1, 3, e.lo);
      }
      if (T >= 3) {
        // Sea-gold trident behind the crest
        const h = T >= 4 ? 7 : 5;
        px(ctx, g.cx - 1, ty - h - 2, 2, h + 2, GOLD);
        px(ctx, g.cx - 5, ty - h, 2, 3, GOLD);
        px(ctx, g.cx + 3, ty - h, 2, 3, GOLD);
        px(ctx, g.cx - 5, ty - h + 2, 10, 1, GOLD);
      }
      // A wave that curls over the brow
      px(ctx, g.cx - 4, ty - 2, 8, 3, e.c);
      px(ctx, g.cx - 2, ty - 4, 6, 2, e.c);
      px(ctx, g.cx + 1, ty - 5, 4, 1, e.alt);
      px(ctx, g.cx + 4, ty - 4, 2, 2, e.alt);
      px(ctx, g.cx - 4, ty - 2, 3, 1, e.hi);
    },
    motes(ctx, g, n, t, e) {
      for (let i = 0; i < n; i++) {
        const ph = (t * (0.5 + hsh(i) * 0.4) + hsh(i + 5)) % 1;
        const side = i % 2 ? g.right + 2 + hsh(i) * 4 : g.left - 4 - hsh(i) * 4;
        const y = g.bottom - 2 - ph * (g.bh + 8);
        if (ph > 0.9) { plus(ctx, side, y, e.alt, true); continue; }
        px(ctx, side, y, 2, 2, e.hi);
        px(ctx, side, y, 1, 1, e.alt);
      }
    },
    front(ctx, g, T, t, e) {
      if (T >= 3) {
        orbit(ctx, g, t, 1, 4 + T, g.bw * 0.5 + 6, 3, 2, 3.2, (x, y, i) => {
          px(ctx, x - 1, y - 1, 2, 2, i % 2 ? e.hi : e.c);
          px(ctx, x - 1, y - 1, 1, 1, e.alt);
        });
      }
    },
  },

  // ----------------------------------------------------------------------------------- FROST
  frost: {
    back(ctx, g, T, t, e) {
      const angs = T >= 4 ? [-72, -48, -24, 0, 24, 48, 72] : T >= 2 ? [-60, -30, 0, 30, 60] : [-40, 0, 40];
      const glint = Math.floor(t * 3) % angs.length;
      angs.forEach((deg, i) => {
        const a = (deg * Math.PI) / 180;
        const len = 5 + T * 1.6 + (i % 2 ? -2 : 0);
        for (let d = 0; d < len; d++) {
          const x = g.cx + Math.sin(a) * (g.bw * 0.34 + d);
          const y = g.top + 5 - Math.cos(a) * (d + 3);
          const w = d < len * 0.45 ? 3 : d < len - 2 ? 2 : 1;
          px(ctx, x - w / 2, y, w, 2, d < 2 ? e.lo : d > len - 3 || i === glint ? e.hi : e.c);
        }
      });
    },
    mark(ctx, g, T, t, e) {
      // Cut-ice facets and a rimed hem
      line(ctx, g.left + 3, g.top + 6, g.left + 6, g.top + 3, e.hi);
      line(ctx, g.right - 5, g.bottom - 4, g.right - 3, g.bottom - 7, e.hi + 'cc');
      for (let x = g.left + 2; x < g.right - 2; x += 2) px(ctx, x, g.bottom - 2, 1, 1, e.hi);
      px(ctx, g.right - 6, g.top + 2, 3, 1, e.alt + 'aa');
    },
    crown(ctx, g, T, t, e, ty) {
      const s = T >= 4 ? 2 : T >= 2 ? 1 : 0;
      px(ctx, g.cx - 4 - s, ty - 1, 8 + s * 2, 2, e.c);
      px(ctx, g.cx - 1, ty - 6 - s * 2, 2, 6 + s * 2, e.hi);
      px(ctx, g.cx - 4 - s, ty - 4 - s, 2, 4 + s, e.alt);
      px(ctx, g.cx + 2 + s, ty - 4 - s, 2, 4 + s, e.alt);
      px(ctx, g.cx - 4 - s, ty - 4 - s, 1, 1, e.hi);
      px(ctx, g.cx + 3 + s, ty - 4 - s, 1, 1, e.hi);
      if (T >= 3) px(ctx, g.cx - 1, ty - 1, 2, 2, e.lo);
    },
    motes(ctx, g, n, t, e) {
      for (let i = 0; i < n; i++) {
        const ph = (t * (0.28 + hsh(i) * 0.2) + hsh(i + 2)) % 1;
        const x = g.left - 6 + hsh(i + 7) * (g.bw + 12) + Math.sin(t * 2 + i * 2) * 2;
        const y = g.top - 8 + ph * (g.bh + 12);
        plus(ctx, x, y, i % 2 ? e.hi : e.alt, i % 3 === 0);
      }
      const k = Math.floor(t * 5);
      if (hsh(k) > 0.5) plus(ctx, g.left - 5 + hsh(k + 1) * (g.bw + 10), g.top - 4 + hsh(k + 2) * (g.bh + 2), e.hi, true);
    },
  },

  // ----------------------------------------------------------------------------------- BLOOM
  bloom: {
    back(ctx, g, T, t, e) {
      const my = g.top + g.bh * 0.5;
      const petal = (deg, r, size, col, inner) => {
        const a = (deg * Math.PI) / 180 + Math.sin(t * 2 + deg) * 0.05;
        const x = g.cx + Math.cos(a) * (g.bw * 0.5 + r);
        const y = my + Math.sin(a) * (g.bh * 0.5 + r);
        px(ctx, x - size / 2, y - size / 2 + 1, size, size - 2, col);
        px(ctx, x - size / 2 + 1, y - size / 2, size - 2, size, col);
        px(ctx, x - 1, y - 1, 2, 2, inner);
      };
      // Leaves cradle the base
      for (const s of [-1, 1]) {
        const x = s < 0 ? g.left - 4 : g.right - 1;
        px(ctx, x, g.bottom - 5, 5, 3, e.lo);
        px(ctx, x + (s < 0 ? 0 : 2), g.bottom - 6, 3, 1, e.lo);
        px(ctx, x + 1, g.bottom - 4, 3, 1, '#8dffa8');
      }
      if (T >= 4) for (const d of [-145, -108, -72, -35]) petal(d, 4, 7, e.hi, e.c);
      const ring = T >= 2 ? [-170, -128, -90, -52, -10] : [-135, -90, -45];
      const size = T >= 3 ? 7 : 6;
      for (const d of ring) petal(d, 1, size, e.c, e.hi);
    },
    mark(ctx, g, T, t, e) {
      // Leaf collar
      for (let x = g.left + 2; x < g.right - 3; x += 3) {
        px(ctx, x, g.bottom - 3, 2, 2, e.lo);
        px(ctx, x, g.bottom - 3, 1, 1, '#8dffa8');
      }
    },
    crown(ctx, g, T, t, e, ty) {
      const flower = (x, y, big) => {
        const r = big ? 2 : 1;
        px(ctx, x - r - 1, y - 1, r * 2 + 2, 2, e.hi);
        px(ctx, x - 1, y - r - 1, 2, r * 2 + 2, e.hi);
        if (big) {
          px(ctx, x - 2, y - 2, 4, 4, e.c);
          px(ctx, x - 3, y - 1, 6, 2, e.hi);
          px(ctx, x - 1, y - 3, 2, 6, e.hi);
        }
        px(ctx, x - 1, y - 1, 2, 2, e.alt);
      };
      if (T >= 4) {
        flower(g.cx - 6, ty, false);
        flower(g.cx + 6, ty, false);
      }
      if (T >= 2) {
        px(ctx, g.cx - 5, ty - 1, 2, 2, e.lo);
        px(ctx, g.cx + 3, ty - 1, 2, 2, e.lo);
      }
      flower(g.cx, ty - 3, T >= 2);
    },
    motes(ctx, g, n, t, e) {
      for (let i = 0; i < n; i++) {
        const ph = (t * (0.3 + hsh(i) * 0.2) + hsh(i + 4)) % 1;
        const x = g.left - 6 + hsh(i + 1) * (g.bw + 14) + Math.sin(t * 3 + i * 1.7) * 3 - ph * 5;
        const y = g.top - 6 + ph * (g.bh + 10);
        px(ctx, x, y, 2, 1, i % 2 ? e.c : e.hi);
        if (Math.floor(t * 6 + i) % 2) px(ctx, x + 1, y + 1, 1, 1, e.c);
      }
    },
    front(ctx, g, T, t, e) {
      if (T >= 3) {
        // A butterfly keeps it company
        const bx = g.cx + Math.sin(t * 2.4) * (g.bw * 0.5 + 6);
        const by = g.top - 2 + Math.cos(t * 3.1) * 4;
        const open = Math.floor(t * 10) % 2;
        px(ctx, bx - (open ? 2 : 1), by, open ? 5 : 3, 2, e.alt);
        px(ctx, bx, by, 1, 3, '#3a2a4a');
      }
    },
  },

  // ----------------------------------------------------------------------------------- TERRA
  terra: {
    back(ctx, g, T, t, e) {
      // Stone spires with amber tips rise behind the shoulders
      const cols = T >= 4 ? [[-4, 9], [-1, 6], [2, 11]] : T >= 2 ? [[-3, 7], [0, 5]] : [[-3, 5]];
      for (const s of [-1, 1]) {
        for (const [off, h0] of cols) {
          const h = h0 + T;
          const x = s < 0 ? g.left + off - 1 : g.right - off - 2;
          const y = g.top + 6 - h;
          px(ctx, x, y + 2, 3, h + 2, e.lo);
          px(ctx, x + (s < 0 ? 0 : 2), y + 2, 1, h + 2, e.alt);
          px(ctx, x, y, 3, 3, e.c);
          px(ctx, x + 1, y - 1, 1, 2, e.hi);
        }
      }
      if (T >= 3) {
        orbit(ctx, g, t, -1, T >= 5 ? 5 : 3, g.bw * 0.5 + 7, 4, 0, 1.4, (x, y) => {
          px(ctx, x - 2, y - 1 + Math.sin(t * 3 + x) * 1, 4, 3, e.lo);
          px(ctx, x - 1, y - 2, 2, 1, e.alt);
        });
      }
    },
    mark(ctx, g, T, t, e) {
      // Rock plating with cracks, and an amber heart-stone
      px(ctx, g.left + 2, g.top + 1, 5, 3, e.lo + 'cc');
      px(ctx, g.right - 6, g.top + 2, 4, 2, e.lo + 'cc');
      px(ctx, g.left + 1, g.bottom - 6, 4, 3, e.lo + 'cc');
      px(ctx, g.right - 6, g.bottom - 5, 5, 3, e.lo + 'cc');
      px(ctx, g.left + 2, g.top + 1, 5, 1, e.alt);
      px(ctx, g.right - 6, g.bottom - 5, 5, 1, e.alt);
      line(ctx, g.left + 6, g.top + 4, g.left + 4, g.top + 6, '#2a2433');
      px(ctx, g.cx - 1, g.bottom - 5, 2, 3, e.hi);
      px(ctx, g.cx - 2, g.bottom - 4, 4, 1, e.hi);
      px(ctx, g.cx - 1, g.bottom - 5, 1, 1, '#ffffff');
    },
    crown(ctx, g, T, t, e, ty) {
      // Pauldrons
      for (const s of [-1, 1]) {
        const x = s < 0 ? g.left - 3 : g.right - 1;
        px(ctx, x, g.top + 5, 4, 5, e.lo);
        px(ctx, x, g.top + 5, 4, 1, T >= 3 ? GOLD : e.alt);
        px(ctx, x + 1, g.top + 3, 2, 2, e.c);
      }
      const s = T >= 4 ? 1 : 0;
      px(ctx, g.cx - 5, ty - 2, 10, 3, e.lo);
      px(ctx, g.cx - 5, ty - 2, 10, 1, e.alt);
      px(ctx, g.cx - 4, ty - 4 - s, 3, 3 + s, e.c);
      px(ctx, g.cx + 1, ty - 4 - s, 3, 3 + s, e.c);
      px(ctx, g.cx - 1, ty - 6 - s * 2, 2, 5 + s * 2, e.hi);
      px(ctx, g.cx - 1, ty - 6 - s * 2, 1, 2, '#ffffff');
    },
    motes(ctx, g, n, t, e) {
      for (let i = 0; i < n; i++) {
        const side = i % 2 ? g.right + 2 + hsh(i) * 5 : g.left - 4 - hsh(i) * 5;
        const y = g.bottom - 3 - Math.abs(Math.sin(t * 1.6 + i * 1.3)) * (5 + hsh(i) * 6);
        px(ctx, side, y, 2, 2, i % 3 === 0 ? e.hi : e.lo);
        px(ctx, side, y, 1, 1, e.alt);
      }
    },
    front(ctx, g, T, t, e) {
      if (T >= 3) {
        orbit(ctx, g, t, 1, T >= 5 ? 5 : 3, g.bw * 0.5 + 7, 4, 0, 1.4, (x, y) => {
          px(ctx, x - 2, y - 1 + Math.sin(t * 3 + x) * 1, 4, 3, e.lo);
          px(ctx, x - 2, y - 1 + Math.sin(t * 3 + x) * 1, 4, 1, e.alt);
          px(ctx, x - 1, y, 1, 1, e.hi);
        });
      }
    },
  },

  // ------------------------------------------------------------------------------------ WIND
  wind: {
    back(ctx, g, T, t, e) {
      wings(ctx, g, t, e.alt, e.hi, 6 + T, T >= 3 ? 2 : 1, false);
      orbit(ctx, g, t, -1, 5, g.bw * 0.5 + 5, 4, 3, 5.5, (x, y) => px(ctx, x - 1, y, 3, 1, e.hi + 'cc'));
      if (T >= 4) orbit(ctx, g, t + 1, -1, 5, g.bw * 0.5 + 8, 5, -4, 4.2, (x, y) => px(ctx, x - 2, y, 4, 1, e.c));
    },
    mark(ctx, g, T, t, e) {
      // A breeze curl
      const x = g.right - 7;
      const y = g.bottom - 7;
      px(ctx, x + 1, y, 3, 1, e.hi + 'dd');
      px(ctx, x + 4, y + 1, 1, 2, e.hi + 'dd');
      px(ctx, x + 2, y + 3, 2, 1, e.hi + 'dd');
      px(ctx, x, y + 1, 1, 3, e.hi + 'dd');
      px(ctx, x + 1, y + 4, 4, 1, e.hi + 'dd');
    },
    crown(ctx, g, T, t, e, ty) {
      // A cloud tuft, with a feather from tier 2
      if (T >= 2) {
        const h = T >= 4 ? 7 : 5;
        px(ctx, g.cx + 2, ty - h - 2, 2, h, e.c);
        px(ctx, g.cx + 3, ty - h - 3, 2, 3, e.hi);
        px(ctx, g.cx + 1, ty - h, 1, 3, e.lo);
      }
      px(ctx, g.cx - 5, ty - 2, 10, 3, e.hi);
      px(ctx, g.cx - 3, ty - 4, 6, 2, e.hi);
      px(ctx, g.cx - 5, ty, 10, 1, e.alt);
      px(ctx, g.cx - 6, ty - 1, 1, 2, e.hi);
      px(ctx, g.cx + 5, ty - 1, 1, 2, e.hi);
    },
    motes(ctx, g, n, t, e) {
      for (let i = 0; i < n; i++) {
        const ph = (t * (1.1 + hsh(i) * 0.8) + hsh(i + 6)) % 1;
        const x = g.left - 10 + ph * (g.bw + 20);
        const y = g.top - 2 + hsh(i + 2) * (g.bh + 2) + Math.sin(ph * 6 + i) * 2;
        px(ctx, x, y, 4, 1, (i % 2 ? e.hi : e.c) + (ph > 0.7 ? '66' : 'cc'));
      }
    },
    front(ctx, g, T, t, e) {
      orbit(ctx, g, t, 1, 5, g.bw * 0.5 + 5, 4, 3, 5.5, (x, y) => px(ctx, x - 1, y, 3, 1, e.hi));
      if (T >= 4) orbit(ctx, g, t + 1, 1, 5, g.bw * 0.5 + 8, 5, -4, 4.2, (x, y) => px(ctx, x - 2, y, 4, 1, e.c));
    },
  },

  // ------------------------------------------------------------------------------------ VOLT
  volt: {
    back(ctx, g, T, t, e) {
      const my = g.top + g.bh * 0.5;
      const n = 2 + T;
      for (let i = 0; i < n; i++) {
        const seed = i * 7 + Math.floor(t * 13 + i * 3.3);
        if (hsh(seed) < 0.4) continue;
        const a = hsh(seed + 1) * Math.PI * 2;
        const r0 = g.bw * 0.42;
        const r1 = g.bw * 0.5 + 5 + T * 1.4 + hsh(seed + 2) * 4;
        bolt(ctx, g.cx + Math.cos(a) * r0, my + Math.sin(a) * r0 * 0.8, g.cx + Math.cos(a) * r1, my + Math.sin(a) * r1 * 0.8, seed, i % 2 ? e.c : e.hi, e.hi);
      }
      if (T >= 4) {
        // A crackling ring
        const k = Math.floor(t * 10);
        for (let i = 0; i < 6; i++) {
          if (hsh(k + i * 2.3) < 0.45) continue;
          const a0 = (i / 6) * Math.PI * 2 + t;
          const a1 = a0 + Math.PI / 3;
          const r = g.bw * 0.5 + 8;
          bolt(ctx, g.cx + Math.cos(a0) * r, my + Math.sin(a0) * r * 0.7, g.cx + Math.cos(a1) * r, my + Math.sin(a1) * r * 0.7, k + i, e.alt);
        }
      }
    },
    mark(ctx, g, T, t, e) {
      const c = Math.floor(t * 9) % 3 === 0 ? e.alt : e.hi;
      px(ctx, g.right - 5, g.top + 2, 2, 1, c);
      px(ctx, g.right - 6, g.top + 3, 2, 1, c);
      px(ctx, g.right - 5, g.top + 4, 2, 1, c);
      px(ctx, g.left + 3, g.bottom - 5, 2, 1, c);
      px(ctx, g.left + 4, g.bottom - 4, 2, 1, c);
    },
    crown(ctx, g, T, t, e, ty) {
      const z = Math.floor(t * 10) % 2;
      const tall = T >= 4 ? 1 : 0;
      for (const s of [-1, 1]) {
        const x = g.cx + s * 4 - 1;
        px(ctx, x, ty - 3, 2, 3, e.lo);
        px(ctx, x + s, ty - 5, 2, 3, e.c);
        px(ctx, x, ty - 7, 2, 3, e.c);
        if (tall) px(ctx, x + s, ty - 9, 2, 3, e.c);
        px(ctx, x + (tall ? s : 0) + (z ? s : 0), ty - 9 - tall * 2, 2, 2, e.hi);
      }
      if (T >= 2) {
        px(ctx, g.cx - 3, ty - 2, 6, 2, GOLD);
        px(ctx, g.cx - 1, ty - 4, 2, 2, e.hi);
      }
    },
    motes(ctx, g, n, t, e) {
      const k = Math.floor(t * 12);
      for (let i = 0; i < n; i++) {
        const s = k + i * 17;
        if (hsh(s) < 0.45) continue;
        const x = g.left - 6 + hsh(s + 1) * (g.bw + 12);
        const y = g.top - 6 + hsh(s + 2) * (g.bh + 8);
        plus(ctx, x, y, i % 2 ? e.hi : e.alt, hsh(s + 3) > 0.5);
      }
    },
  },

  // ---------------------------------------------------------------------------------- ASTRAL
  astral: {
    back(ctx, g, T, t, e) {
      if (T >= 2) {
        // Crescent moon rising behind the head
        const x = g.right - 4;
        const y = g.top - 7 - (T >= 4 ? 2 : 0) + Math.round(Math.sin(t * 1.5));
        const rows = [[2, 4], [1, 3], [0, 2], [0, 2], [0, 2], [1, 3], [2, 4]];
        rows.forEach(([o, w], r) => px(ctx, x + 6 - o - w + 1, y + r, w, 1, e.hi));
        px(ctx, x + 3, y, 3, 1, '#ffffff');
      }
      if (T >= 4) {
        orbit(ctx, g, t, -1, 14, g.bw * 0.5 + 8, 3, 4, 1.2, (x, y, i) => px(ctx, x, y, 2, 1, i % 3 ? e.c : e.alt));
      }
      orbit(ctx, g, t, -1, T >= 3 ? 3 : 2, g.bw * 0.5 + 5, 4, -2, 2.6, (x, y) => plus(ctx, x, y, e.hi, true));
    },
    mark(ctx, g, T, t, e) {
      // A body full of night sky
      px(ctx, g.left + 2, g.bottom - 5, g.bw - 4, 3, e.lo + '66');
      const spots = [[3, 2], [g.bw - 5, 3], [4, g.bh - 5], [g.bw - 4, g.bh - 4], [Math.floor(g.bw / 2), 1], [g.bw - 7, g.bh - 6]];
      spots.forEach(([ox, oy], i) => {
        const on = Math.sin(t * 3 + i * 2.1) > -0.2;
        if (on) px(ctx, g.left + ox, g.top + oy, 1, 1, i % 2 ? e.hi : '#ffffff');
      });
    },
    crown(ctx, g, T, t, e, ty) {
      if (T >= 3) {
        px(ctx, g.cx - 5, ty - 1, 10, 2, GOLD);
        px(ctx, g.cx - 5, ty - 2, 1, 1, GOLD);
        px(ctx, g.cx + 4, ty - 2, 1, 1, GOLD);
      } else {
        px(ctx, g.cx - 4, ty - 1, 8, 1, e.hi);
      }
      // A four-point star floats over the brow
      const y = ty - 6 - (T >= 4 ? 1 : 0) + Math.round(Math.sin(t * 3));
      const r = T >= 4 ? 3 : 2;
      px(ctx, g.cx - r, y, r * 2, 1, e.hi);
      px(ctx, g.cx - 1, y - r + 1, 1, r * 2 - 1, e.hi);
      px(ctx, g.cx - 1, y - 1, 1, 3, '#ffffff');
      px(ctx, g.cx - 2, y, 3, 1, '#ffffff');
    },
    motes(ctx, g, n, t, e) {
      for (let i = 0; i < n + 1; i++) {
        const tw = Math.sin(t * 2.2 + i * 2.4);
        if (tw < 0) continue;
        const a = hsh(i + 1) * Math.PI * 2;
        const r = g.bw * 0.5 + 5 + hsh(i + 2) * 6;
        plus(ctx, g.cx + Math.cos(a) * r, g.top + g.bh * 0.4 + Math.sin(a) * r * 0.8, i % 2 ? e.alt : e.hi, tw > 0.7);
      }
    },
    front(ctx, g, T, t, e) {
      if (T >= 4) {
        orbit(ctx, g, t, 1, 14, g.bw * 0.5 + 8, 3, 4, 1.2, (x, y, i) => px(ctx, x, y, 2, 1, i % 3 ? e.c : e.alt));
      }
      orbit(ctx, g, t, 1, T >= 3 ? 3 : 2, g.bw * 0.5 + 5, 4, -2, 2.6, (x, y) => {
        plus(ctx, x, y, e.hi, true);
        px(ctx, x, y, 1, 1, '#ffffff');
      });
    },
  },

  // ------------------------------------------------------------------------------------ HOLY
  holy: {
    back(ctx, g, T, t, e) {
      if (T >= 2) {
        // Slow-turning sunburst
        const n = 8;
        for (let i = 0; i < n; i++) {
          const a = t * 0.6 + (i / n) * Math.PI * 2;
          const r0 = g.bw * 0.5 + 2;
          const r1 = r0 + 4 + T + (i % 2 ? 0 : 3);
          for (let d = r0; d < r1; d += 2) {
            px(ctx, g.cx + Math.cos(a) * d, g.top + g.bh * 0.4 + Math.sin(a) * d * 0.85, 1, 1, i % 2 ? e.c + 'cc' : e.hi + 'cc');
          }
        }
      }
      wings(ctx, g, t, '#fff7d6', e.c, 6 + T, T >= 5 ? 3 : T >= 3 ? 2 : 1, false);
    },
    mark(ctx, g, T, t, e) {
      px(ctx, g.left + 2, g.bottom - 3, g.bw - 4, 1, e.c);
      px(ctx, g.left + 3, g.bottom - 5, g.bw - 6, 1, e.c + '88');
      px(ctx, g.cx - 1, g.bottom - 4, 2, 2, e.alt);
    },
    crown(ctx, g, T, t, e, ty) {
      if (T >= 3) {
        px(ctx, g.cx - 4, ty - 2, 8, 2, e.c);
        px(ctx, g.cx - 4, ty - 4, 2, 2, e.c);
        px(ctx, g.cx - 1, ty - 5, 2, 3, e.c);
        px(ctx, g.cx + 2, ty - 4, 2, 2, e.c);
        px(ctx, g.cx - 1, ty - 2, 2, 1, e.alt);
      }
      // Halo: a true ring you can see through
      const w = T >= 4 ? 12 : 10;
      const y = ty - (T >= 3 ? 9 : 6) + Math.round(Math.sin(t * 5));
      px(ctx, g.cx - w / 2 + 1, y, w - 2, 1, e.hi);
      px(ctx, g.cx - w / 2, y + 1, 2, 1, e.c);
      px(ctx, g.cx + w / 2 - 2, y + 1, 2, 1, e.c);
      px(ctx, g.cx - w / 2 + 1, y + 2, w - 2, 1, e.c);
    },
    motes(ctx, g, n, t, e) {
      for (let i = 0; i < n; i++) {
        const ph = (t * (0.35 + hsh(i) * 0.2) + hsh(i + 8)) % 1;
        const x = g.left - 6 + hsh(i + 5) * (g.bw + 12);
        const y = g.bottom - 2 - ph * (g.bh + 12);
        plus(ctx, x, y, i % 3 === 0 ? e.alt : i % 2 ? e.hi : e.c, ph > 0.3 && ph < 0.7);
      }
    },
  },

  // ---------------------------------------------------------------------------------- SHADOW
  shadow: {
    back(ctx, g, T, t, e) {
      if (T >= 4) {
        // Eclipse: a black sun with a burning rim
        const r = T >= 5 ? 9 : 8;
        const cy = g.top - 2;
        for (let y = -r; y <= r; y += 1) {
          const half = Math.sqrt(r * r - y * y);
          px(ctx, g.cx - half, cy + y, half * 2, 1, '#0a0410');
        }
        for (let i = 0; i < 20; i++) {
          const a = (i / 20) * Math.PI * 2 + t * 0.8;
          if (hsh(i + Math.floor(t * 6)) < 0.3) continue;
          px(ctx, g.cx + Math.cos(a) * (r + 1), cy + Math.sin(a) * (r + 1), 2, 2, i % 3 ? e.hi : '#ffb347');
        }
      }
      // Smoke coils upward
      const n = 3 + T;
      for (let i = 0; i < n; i++) {
        const ph = (t * (0.5 + hsh(i) * 0.3) + hsh(i + 3)) % 1;
        const x = g.left - 3 + hsh(i + 6) * (g.bw + 4) + Math.sin(t * 3 + i + ph * 5) * 2;
        const y = g.top + 5 - ph * (9 + T * 2);
        const s = ph < 0.35 ? 3 : ph < 0.7 ? 2 : 1;
        px(ctx, x, y, s, s, (i % 2 ? e.c : e.lo) + (ph > 0.7 ? '88' : 'ee'));
      }
      if (T >= 2) wings(ctx, g, t, '#2a0d3d', e.hi, 6 + T, T >= 5 ? 2 : 1, true);
    },
    mark(ctx, g, T, t, e) {
      // A ragged hem and a crack of ember light
      for (let x = g.left + 2; x < g.right - 3; x += 4) px(ctx, x, g.bottom - 3, 2, 2, e.lo + 'cc');
      const glow = Math.sin(t * 4) > 0 ? e.hi : '#ff6e8c';
      px(ctx, g.left + 3, g.bottom - 7, 1, 2, glow);
      px(ctx, g.left + 4, g.bottom - 6, 2, 1, glow);
      px(ctx, g.left + 5, g.bottom - 5, 1, 2, glow);
    },
    crown(ctx, g, T, t, e, ty) {
      const s = T >= 4 ? 2 : T >= 2 ? 1 : 0;
      for (const d of [-1, 1]) {
        const x = d < 0 ? g.left + 2 : g.right - 4;
        px(ctx, x, ty - 3, 2, 4, e.hi);
        px(ctx, x - d, ty - 5 - s, 2, 3 + s, e.hi);
        px(ctx, x - d * 2, ty - 6 - s * 2, 2, 2 + s, '#ff6e8c');
      }
      if (T >= 3) {
        px(ctx, g.cx - 2, ty - 3, 4, 3, e.alt);
        px(ctx, g.cx - 1, ty - 5, 2, 2, '#ffe64d');
        px(ctx, g.cx - 1, ty - 2, 2, 1, '#1c0a2e');
      }
    },
    motes(ctx, g, n, t, e) {
      for (let i = 0; i < n; i++) {
        const ph = (t * (0.6 + hsh(i) * 0.4) + hsh(i + 1)) % 1;
        const x = g.left - 5 + hsh(i + 4) * (g.bw + 10) + Math.sin(t * 5 + i) * 1.5;
        const y = g.bottom - 2 - ph * (g.bh + 9);
        px(ctx, x, y, 1, ph < 0.5 ? 2 : 1, i % 3 === 0 ? e.alt : e.hi);
      }
    },
  },
};

const tierOf = (tier) => Math.max(1, Math.min(5, tier || 1));

export function hasElementKit(el) {
  return !!KIT[el];
}

/** Behind the body. */
export function drawElementBack(ctx, el, g, tier, time) {
  const k = KIT[el];
  if (k) k.back(ctx, g, tierOf(tier), time, ELEMENTS[el]);
}

/** On the body, under the face. */
export function drawElementMark(ctx, el, g, tier, time) {
  const k = KIT[el];
  if (k) k.mark(ctx, g, tierOf(tier), time, ELEMENTS[el]);
}

/**
 * Headgear and drifting motes. A tier-5 form wears a gold apex band under its element's crown;
 * `secondary` adds a few motes of a second element for forms bred from two paths.
 */
export function drawElementFront(ctx, el, g, tier, time, opts = {}) {
  const k = KIT[el];
  if (!k) return;
  const T = tierOf(tier);
  const e = ELEMENTS[el];
  let ty = g.top;
  if (T >= 5 && !opts.noApex) {
    const gem = opts.accent || e.c;
    px(ctx, g.cx - 6, ty - 3, 12, 3, GOLD);
    px(ctx, g.cx - 6, ty - 5, 2, 2, '#fff5cc');
    px(ctx, g.cx + 4, ty - 5, 2, 2, '#fff5cc');
    px(ctx, g.cx - 6, ty - 1, 12, 1, '#c98a1f');
    px(ctx, g.cx - 1, ty - 2, 2, 2, gem);
    ty -= 3;
  }
  k.crown(ctx, g, T, time, e, ty);
  if (k.front) k.front(ctx, g, T, time, e);
  k.motes(ctx, g, 2 + T, time, e);
  const sec = opts.secondary && KIT[opts.secondary];
  if (sec) sec.motes(ctx, g, 2 + Math.floor(T / 2), time + 3.7, ELEMENTS[opts.secondary]);
}
