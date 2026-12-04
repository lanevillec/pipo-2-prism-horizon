// The bodies of Pipo's forms. Every element has its own silhouette (a flame is a teardrop, frost
// a cut gem, terra a chipped boulder, shadow a tattered ghost, ...) and every tier is a size up
// from the one before, so an evolution changes what Pipo is on screen, not just what he wears.
//
// A body is rasterised into a mask from a small shape function, then lit from the upper left:
// rim light, a specular spot, a shaded underside and a tinted outline. The element kit
// (elementArt.js) dresses the result.

const DARK = '#0d1221';

const rgbCache = new Map();
function rgb(hex) {
  let c = rgbCache.get(hex);
  if (!c) {
    c = [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
    rgbCache.set(hex, c);
  }
  return c;
}

const mixCache = new Map();
/** Blend of two #rrggbb colours; t = 0 is all `a`, 1 is all `b`. */
export function mix(a, b, t) {
  const key = a + b + t;
  let out = mixCache.get(key);
  if (!out) {
    const A = rgb(a);
    const B = rgb(b);
    out = '#' + [0, 1, 2].map((i) => Math.round(A[i] + (B[i] - A[i]) * t).toString(16).padStart(2, '0')).join('');
    mixCache.set(key, out);
  }
  return out;
}

// Body size by tier (width, height in pixels). Collision never changes; this is all show.
const TIER_SIZE = [[16, 14], [18, 15], [20, 17], [22, 19], [24, 21], [26, 23]];

// Per element: how the proportions differ from the plain blob, where the face sits (as a
// fraction of the height), and from which tier the form floats off the ground.
const BUILD = {
  base: { dw: 0, dh: 0, face: 0.44, hover: 9 },
  flame: { dw: -2, dh: 2, face: 0.56, hover: 4 },
  water: { dw: 0, dh: 0, face: 0.48, hover: 5 },
  frost: { dw: -2, dh: 1, face: 0.46, hover: 4 },
  bloom: { dw: 0, dh: 0, face: 0.42, hover: 5 },
  terra: { dw: 2, dh: -1, face: 0.42, hover: 9 },
  wind: { dw: 2, dh: -1, face: 0.54, hover: 1 },
  volt: { dw: 0, dh: 1, face: 0.52, hover: 4 },
  astral: { dw: -2, dh: 0, face: 0.44, hover: 1 },
  holy: { dw: -2, dh: 1, face: 0.52, hover: 3 },
  shadow: { dw: 0, dh: 1, face: 0.4, hover: 2 },
};

export function buildOf(el) {
  return BUILD[el] || BUILD.base;
}

export function bodySize(tier, el) {
  const [w, h] = TIER_SIZE[Math.max(0, Math.min(5, tier | 0))];
  const b = buildOf(el);
  return [w + b.dw, h + b.dh];
}

/** Pixels a form floats above the ground (with a slow bob), 0 for forms that stand on it. */
export function hoverOf(tier, el, time) {
  const b = buildOf(el);
  if (tier < b.hover) return 0;
  return 2 + (tier >= 5 ? 1 : 0) + Math.round(Math.sin(time * 2.6) * 1);
}

// ---------------------------------------------------------------------------------------------
// Shapes: inside(x, y) in pixels, x across 0..w, y down 0..h, sampled at pixel centres
// ---------------------------------------------------------------------------------------------

function rbox(x, y, w, h, rt, rb) {
  const r = y < h / 2 ? rt : rb;
  const cx = Math.min(Math.max(x, r), w - r);
  const cy = y < h / 2 ? Math.max(y, r) : Math.min(y, h - r);
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
}

const ell = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;

const SHAPES = {
  base: (x, y, w, h) => rbox(x, y, w, h, h * 0.42, h * 0.27),

  // A teardrop of fire: round at the foot, drawn up to a tip that leans as it flickers
  flame(x, y, w, h, t) {
    const r = w / 2;
    const cy = h - r * 0.86;
    if (y >= cy) return ell(x, y, w / 2, cy, r, r);
    const f = y / cy;
    const lean = Math.sin(t * 7) * 1.4 * (1 - f) ** 1.6;
    return Math.abs(x - (w / 2 + lean)) <= r * f ** 0.72;
  },

  // A full drop of water with a curl at its crest
  water(x, y, w, h, t, face) {
    if (ell(x, y, w / 2, h * 0.56, w / 2, h * 0.47)) return true;
    return ell(x, y, w / 2 - face * w * 0.1, h * 0.14, w * 0.17, h * 0.15);
  },

  // A cut gem: straight flanks, bevelled shoulders and foot
  frost(x, y, w, h) {
    const f = y / h;
    const k = f < 0.3 ? 0.52 + (f / 0.3) * 0.48 : f > 0.8 ? 1 - ((f - 0.8) / 0.2) * 0.3 : 1;
    return Math.abs(x - w / 2) <= (w / 2) * k;
  },

  // A bulb standing on a skirt of three petals
  bloom(x, y, w, h) {
    if (ell(x, y, w / 2, h * 0.48, w / 2, h * 0.48)) return true;
    if (y < h * 0.48 || Math.abs(x - w / 2) > w / 2 - 1) return false;
    return y <= h - 2.4 * (1 - Math.abs(Math.sin((3 * Math.PI * x) / w)));
  },

  // A boulder: squared off, a corner knocked away, a notch in its side
  terra(x, y, w, h) {
    if (!rbox(x, y, w, h, 2.6, 1.6)) return false;
    if (x + y < w * 0.26) return false;
    if (w - x + y < w * 0.13) return false;
    if (x > w - 1.5 && y > h * 0.46 && y < h * 0.6) return false;
    return true;
  },

  // A cloud: three billows over a flat belly
  wind(x, y, w, h) {
    return ell(x, y, w / 2, h * 0.64, w / 2, h * 0.38)
      || ell(x, y, w * 0.3, h * 0.42, h * 0.33, h * 0.33)
      || ell(x, y, w * 0.57, h * 0.34, h * 0.36, h * 0.35)
      || ell(x, y, w * 0.8, h * 0.52, h * 0.27, h * 0.27);
  },

  // A charged blob whose top stands up in three spikes
  volt(x, y, w, h) {
    if (y >= 4 && rbox(x, y - 4, w, h - 4, (h - 4) * 0.34, (h - 4) * 0.3)) return true;
    for (const [c, tall] of [[0.22, 4], [0.5, 6], [0.78, 4]]) {
      const top = 6 - tall;
      if (y >= top && y < 8 && Math.abs(x - (w * c + (6 - y) * 0.3)) <= ((y - top + 0.7) / tall) * w * 0.15) return true;
    }
    return false;
  },

  // A perfect orb
  astral: (x, y, w, h) => ell(x, y, w / 2, h / 2, w / 2, h / 2),

  // An egg: slender above, full below
  holy(x, y, w, h) {
    const cy = h * 0.62;
    return ell(x, y, w / 2, cy, w / 2, y < cy ? cy : h - cy);
  },

  // A ghost whose hem hangs in waving tatters
  shadow(x, y, w, h, t) {
    const r = w / 2;
    if (y < r) return ell(x, y, w / 2, r, r, r * 0.96);
    if (Math.abs(x - w / 2) > r) return false;
    return y <= h - 2.6 * Math.abs(Math.sin(Math.PI * ((x / w) * 3 + t * 1.3)));
  },
};

let scratch = new Uint8Array(0);

/**
 * Draws the lit body of a form into the box (left, top, w, h) and returns its mask, row by row
 * (`mask[y * w + x]`), valid until the next call. `c` holds the form's colours: body, shade, hi,
 * and `glow` for the bright contour of the highest tiers.
 */
export function drawBody(ctx, el, left, top, w, h, c, time, facing = 1, tier = 0) {
  const shape = SHAPES[el] || SHAPES.base;
  if (scratch.length < w * h) scratch = new Uint8Array(w * h);
  const m = scratch;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) m[y * w + x] = shape(x + 0.5, y + 0.5, w, h, time, facing) ? 1 : 0;
  }
  const at = (x, y) => x >= 0 && y >= 0 && x < w && y < h && m[y * w + x] === 1;

  const outline = mix(c.shade, DARK, 0.72);
  const rim = mix(c.body, c.hi, 0.62);
  const deep = mix(c.shade, DARK, 0.3);
  const belly = mix(c.body, c.hi, 0.28);
  const put = (x, y, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(left + x, top + y, 1, 1);
  };

  // Outline: every empty pixel that touches the body
  for (let y = -1; y <= h; y++) {
    for (let x = -1; x <= w; x++) {
      if (!at(x, y) && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1))) put(x, y, outline);
    }
  }
  // Apex and near-apex forms carry a second, bright contour: a body with power in it
  if (tier >= 4) {
    const glow = c.glow || c.hi;
    for (let y = -2; y <= h + 1; y++) {
      for (let x = -2; x <= w + 1; x++) {
        if (at(x, y) || at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)) continue;
        const near = at(x - 2, y) || at(x + 2, y) || at(x, y - 2) || at(x, y + 2) || at(x - 1, y - 1) || at(x + 1, y - 1) || at(x - 1, y + 1) || at(x + 1, y + 1);
        if (near && (tier >= 5 || (x + y + Math.floor(time * 6)) % 2 === 0)) put(x, y, glow);
      }
    }
  }

  const bx = w / 2;
  const by = h * 0.68;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!m[y * w + x]) continue;
      const u = (x + 0.5 - w / 2) / (w / 2);
      const v = (y + 0.5) / h;
      // Light falls from the upper left
      const lit = (0.5 - v) * 1.15 - u * 0.4;
      const openUL = !at(x - 1, y) || !at(x, y - 1);
      const openDR = !at(x + 1, y) || !at(x, y + 1);
      let col = c.body;
      if (((x + 0.5 - bx) / (w * 0.3)) ** 2 + ((y + 0.5 - by) / (h * 0.2)) ** 2 <= 1) col = belly;
      if (lit < -0.5 || (lit < -0.4 && (x + y) % 2 === 0)) col = c.shade;
      if (openDR && lit < 0.1) col = lit < -0.3 ? deep : c.shade;
      if (openUL && lit > 0.05) col = rim;
      put(x, y, col);
    }
  }

  // Specular spot, upper left
  const sx = Math.round(w * 0.24);
  const sy = Math.round(h * (el === 'flame' || el === 'holy' ? 0.36 : 0.2));
  for (const [dx, dy] of [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [0, 2]]) {
    if (at(sx + dx, sy + dy) && at(sx + dx - 1, sy + dy) && at(sx + dx, sy + dy - 1)) put(sx + dx, sy + dy, dx + dy < 2 ? '#ffffff' : c.hi);
  }
  return m;
}

/** Limits drawing to the body just drawn, so marks worn on it follow its shape. */
export function clipToBody(ctx, mask, left, top, w, h) {
  ctx.beginPath();
  for (let y = 0; y < h; y++) {
    let x0 = -1;
    for (let x = 0; x <= w; x++) {
      const on = x < w && mask[y * w + x] === 1;
      if (on && x0 < 0) x0 = x;
      if (!on && x0 >= 0) {
        ctx.rect(left + x0, top + y, x - x0, 1);
        x0 = -1;
      }
    }
  }
  ctx.clip();
}

/** A ring of power turning on the ground under a tier 3+ form. */
export function drawAuraRing(ctx, cx, groundY, halfW, tier, col, hi, time) {
  if (tier < 3) return;
  const rx = halfW + 2 + tier;
  const ry = Math.min(6, Math.max(2, Math.round(rx * 0.3)));
  const n = 28 + tier * 4;
  const spin = time * (1.2 + tier * 0.3);
  for (let i = 0; i < n; i++) {
    // Dashes with gaps, so the ring visibly turns
    if (Math.floor((i / n) * (tier + 3) * 2 + spin) % 2) continue;
    const a = (i / n) * Math.PI * 2;
    ctx.fillStyle = i % 3 === 0 ? hi : col;
    ctx.fillRect(Math.round(cx + Math.cos(a) * rx), Math.round(groundY + Math.sin(a) * ry), 1, 1);
  }
  if (tier >= 5) {
    for (let i = 0; i < 4; i++) {
      const a = -spin * 0.7 + (i * Math.PI) / 2;
      const x = Math.round(cx + Math.cos(a) * (rx + 3));
      const y = Math.round(groundY + Math.sin(a) * (ry + 1));
      ctx.fillStyle = hi;
      ctx.fillRect(x - 1, y, 3, 1);
      ctx.fillRect(x, y - 1, 1, 3);
    }
  }
}
