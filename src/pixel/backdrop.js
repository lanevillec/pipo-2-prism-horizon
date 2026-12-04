import { px, drawBackground } from './pixelArt.js';
import { ART_BIOMES, BG_HEIGHT } from './palette.js';

// Backdrop for realms whose islands stand in water. The 3D water plane ends at a horizon line
// part-way up the screen; the sky, sun, clouds and parallax hills are painted to sit on it.

function forParallax(camX, W, spacing, speed, fn) {
  const scroll = camX * speed;
  const start = Math.floor(scroll / spacing) - 1;
  const end = Math.ceil((scroll + W) / spacing) + 1;
  for (let i = start; i <= end; i++) {
    fn(Math.round(i * spacing - scroll), i, ((i % 1000) + 1000) % 1000);
  }
}

// The sky is laid out against a fixed reference horizon. When the camera rises or falls the
// real horizon moves on screen; the hills ride it, but the sun and clouds only drift a little,
// which is what makes them feel far away.
const SKY_DRIFT = 0.25;

function drawSky(ctx, b, W, horizon) {
  const top = Math.max(0, horizon - 62);
  const mid = Math.max(top, horizon - 24);
  px(ctx, 0, 0, W, top, b.skyTop);
  px(ctx, 0, top, W, mid - top, b.skyMid);
  px(ctx, 0, mid, W, horizon - mid, b.skyBot);
  // Checker-dithered seams keep the bands from reading as hard stripes
  for (let x = 0; x < W; x += 2) {
    px(ctx, x, top - 1, 1, 1, b.skyMid);
    px(ctx, x + 1, top, 1, 1, b.skyTop);
    px(ctx, x, top - 3, 1, 1, b.skyMid);
    px(ctx, x + 1, top + 2, 1, 1, b.skyTop);
    px(ctx, x, mid - 1, 1, 1, b.skyBot);
    px(ctx, x + 1, mid, 1, 1, b.skyMid);
    px(ctx, x, mid - 3, 1, 1, b.skyBot);
    px(ctx, x + 1, mid + 2, 1, 1, b.skyMid);
  }
}

// The banded sky is hundreds of single-pixel fills; it is painted once and kept until the
// horizon moves or the view is resized.
let skyCache = null;

function drawSkyCached(ctx, b, W, horizon, artKey) {
  const key = `${artKey}|${W}|${horizon}`;
  if (!skyCache || skyCache.key !== key) {
    const canvas = (skyCache && skyCache.canvas) || document.createElement('canvas');
    canvas.width = W;
    canvas.height = horizon;
    drawSky(canvas.getContext('2d'), b, W, horizon);
    skyCache = { key, canvas };
  }
  ctx.drawImage(skyCache.canvas, 0, 0);
}

function drawClouds(ctx, camX, time, W, drift, col, colHi) {
  const span = W + 120;
  const count = Math.ceil(span / 96);
  for (let i = 0; i < count; i++) {
    const x = Math.round((((i * 96 + time * 5 - camX * 0.08) % span) + span) % span) - 60;
    const y = 6 + ((i * 37) % 44) + drift;
    const w = 30 + ((i * 13) % 22);
    px(ctx, x, y + 4, w, 6, col);
    px(ctx, x + 5, y, w - 14, 5, colHi);
    px(ctx, x + w - 12, y + 2, 9, 3, colHi);
  }
}

function meadow(ctx, b, camX, time, W, horizon, drift) {
  // Sun
  const sx = Math.round(W * 0.8 - Math.max(-12, Math.min(48, camX * 0.02)));
  const sy = 26 + drift;
  px(ctx, sx - 15, sy - 15, 30, 30, '#fff6c922');
  px(ctx, sx - 12, sy - 12, 24, 24, '#fff6c933');
  px(ctx, sx - 9, sy - 9, 18, 18, '#fff2b8');
  px(ctx, sx - 7, sy - 7, 8, 5, '#ffffff');
  drawClouds(ctx, camX, time, W, drift, '#ffffffa0', '#ffffffd0');

  // Far hills, some with a thread of waterfall
  forParallax(camX, W, 86, 0.12, (hx, i, seed) => {
    const hh = 26 + ((seed * 31) % 22);
    px(ctx, hx, horizon - hh, 88, hh, b.hillFar);
    px(ctx, hx + 12, horizon - hh - 8, 62, 8, b.hillFar);
    px(ctx, hx + 24, horizon - hh - 13, 38, 5, b.hillFar);
    if (seed % 3 === 0) {
      const shift = Math.floor(time * 12) % 5;
      px(ctx, hx + 44, horizon - hh - 4, 4, hh + 4, '#55d6f566');
      px(ctx, hx + 45, horizon - hh + shift, 1, 6, '#d8fcff99');
      px(ctx, hx + 46, horizon - hh + 10 + shift, 1, 6, '#d8fcff77');
    }
  });
  // Near hills with pines
  forParallax(camX, W, 60, 0.24, (hx, i, seed) => {
    const hh = 9 + ((seed * 19) % 12);
    px(ctx, hx, horizon - hh, 62, hh, b.hillNear);
    px(ctx, hx + 8, horizon - hh - 4, 44, 4, b.hillNear);
    const tx = hx + 22 + (seed % 3) * 6;
    const ty = horizon - hh - 4;
    px(ctx, tx + 3, ty - 3, 2, 4, '#2d5a4a');
    px(ctx, tx, ty - 9, 8, 6, '#1f6b5a');
    px(ctx, tx + 1, ty - 14, 6, 5, '#267a62');
    px(ctx, tx + 3, ty - 17, 2, 3, '#2d8a68');
    if (seed % 2 === 0) {
      px(ctx, tx + 17, ty - 2, 2, 3, '#2d5a4a');
      px(ctx, tx + 15, ty - 7, 6, 5, '#1f6b5a');
      px(ctx, tx + 17, ty - 10, 2, 3, '#267a62');
    }
  });
  // Haze where the hills meet the water
  px(ctx, 0, horizon - 2, W, 2, '#ffffff30');
}

const sway = (camX) => Math.max(-12, Math.min(48, camX * 0.02));

function stars(ctx, W, horizon, time, drift, col, n) {
  const span = Math.max(8, horizon - 30);
  for (let i = 0; i < n; i++) {
    const x = (i * 73 + 11) % W;
    const y = ((i * 41) % span) + Math.round(drift * 0.5);
    if (y < 1 || y > horizon - 12) continue;
    const on = Math.sin(time * 2.2 + i * 1.7) > 0.1;
    px(ctx, x, y, 1, 1, on ? '#ffffff' : col);
    if (on && i % 5 === 0) {
      px(ctx, x - 1, y, 3, 1, col);
      px(ctx, x, y - 1, 1, 3, col);
    }
  }
}

function disc(ctx, cx, cy, r, col) {
  for (let y = -r; y <= r; y++) {
    const a = Math.round(Math.sqrt(r * r - y * y));
    px(ctx, cx - a, cy + y, a * 2 + 1, 1, col);
  }
}

/** Stepped triangle standing on `base`, with an optional lit cap. */
function peak(ctx, cx, base, half, h, col, cap) {
  for (let r = 0; r < h; r += 2) {
    const w = Math.max(1, Math.round(half * (1 - r / h)));
    px(ctx, cx - w, base - r - 2, w * 2, 2, col);
    if (cap && r > h * 0.6) px(ctx, cx - w, base - r - 2, Math.max(1, Math.round(w * 0.9)), 2, cap);
  }
}

// Sunken Ruins at dusk: a broken aqueduct on the far shore, toppled colonnades nearer in
function ruins(ctx, b, camX, time, W, horizon, drift) {
  stars(ctx, W, horizon, time, drift, '#c8bfe0', 18);
  const sx = Math.round(W * 0.76 - sway(camX));
  const sy = 30 + drift;
  px(ctx, sx - 16, sy - 16, 32, 32, '#ffd9a81c');
  px(ctx, sx - 13, sy - 13, 26, 26, '#ffd9a830');
  px(ctx, sx - 10, sy - 10, 20, 20, '#ffe6c4');
  px(ctx, sx - 8, sy - 8, 7, 4, '#ffffff');
  px(ctx, sx + 2, sy + 1, 4, 3, '#f0c9a0');
  px(ctx, sx - 5, sy + 4, 3, 2, '#f0c9a0');
  drawClouds(ctx, camX, time, W, drift + 10, '#e8a0b040', '#ffc8b860');

  const far = '#5b4a78';
  const farHi = '#7a6796';
  forParallax(camX, W, 40, 0.1, (hx, i, seed) => {
    const top = horizon - 38;
    const broken = seed % 5 === 3;
    const cut = broken ? 12 : 0;
    px(ctx, hx, top + cut, 8, 38 - cut, far);
    px(ctx, hx, top + cut, 2, 38 - cut, farHi);
    if (broken) {
      px(ctx, hx + 3, top + 8, 3, 4, far);
      return;
    }
    if ((seed + 1) % 5 === 3) {
      // The channel ends here: what is left of the water still spills off it
      px(ctx, hx, top - 4, 16, 5, far);
      px(ctx, hx, top - 4, 16, 1, farHi);
      const f = Math.floor(time * 12) % 6;
      px(ctx, hx + 16, top - 2, 2, 40, '#b9a8e855');
      px(ctx, hx + 16, top + f * 5, 1, 4, '#e6dcffaa');
      return;
    }
    px(ctx, hx, top - 4, 48, 5, far);
    px(ctx, hx, top - 4, 48, 1, farHi);
    px(ctx, hx + 8, top + 1, 4, 3, far);
    px(ctx, hx + 36, top + 1, 4, 3, far);
    px(ctx, hx + 8, top + 4, 2, 3, far);
    px(ctx, hx + 38, top + 4, 2, 3, far);
  });

  const near = '#2b2244';
  const nearHi = '#43365f';
  forParallax(camX, W, 66, 0.22, (hx, i, seed) => {
    const hh = 6 + ((seed * 19) % 7);
    px(ctx, hx, horizon - hh, 60, hh, near);
    px(ctx, hx + 6, horizon - hh - 3, 40, 3, near);
    px(ctx, hx + 6, horizon - hh - 3, 40, 1, nearHi);
    const cx = hx + 14 + (seed % 3) * 5;
    const base = horizon - hh - 3;
    if (seed % 3 === 0) {
      // Obelisk, its runes still lit
      px(ctx, cx, base - 22, 7, 22, near);
      px(ctx, cx + 1, base - 25, 5, 3, near);
      px(ctx, cx + 2, base - 27, 3, 2, near);
      px(ctx, cx, base - 22, 1, 22, nearHi);
      const glow = Math.sin(time * 2 + i) > 0 ? '#ffd452' : '#ffd45288';
      px(ctx, cx + 3, base - 18, 1, 3, glow);
      px(ctx, cx + 2, base - 13, 3, 1, glow);
      px(ctx, cx + 3, base - 10, 1, 4, glow);
    } else {
      px(ctx, cx, base - 16, 5, 16, near);
      px(ctx, cx - 1, base - 18, 7, 2, near);
      px(ctx, cx, base - 16, 1, 16, nearHi);
      px(ctx, cx + 12, base - 9, 5, 9, near);
      px(ctx, cx + 12, base - 10, 3, 1, near);
      if (seed % 2 === 0) {
        px(ctx, cx + 24, base - 13, 5, 13, near);
        px(ctx, cx + 34, base - 13, 5, 13, near);
        px(ctx, cx + 22, base - 16, 19, 3, near);
        px(ctx, cx + 22, base - 16, 19, 1, nearHi);
      }
    }
  });
  px(ctx, 0, horizon - 2, W, 2, '#ffd9a826');
}

// Crystal Glacier by night: aurora over an ice range, bergs and crystal spires on the water
function glacier(ctx, b, camX, time, W, horizon, drift) {
  stars(ctx, W, horizon, time, drift, '#78d2ff', 30);
  for (let x = 0; x < W; x += 2) {
    const y = 14 + drift + Math.round(Math.sin(x * 0.021 + time * 0.25) * 9 + Math.sin(x * 0.057 - time * 0.4) * 4);
    const len = 10 + Math.round((Math.sin(x * 0.09 + time * 0.8) + 1) * 7);
    const head = Math.round(len * 0.4);
    px(ctx, x, y, 2, 2, '#b8fff0aa');
    px(ctx, x, y + 2, 2, head, '#5effc855');
    px(ctx, x, y + 2 + head, 2, len - head, x % 4 === 0 ? '#5effc826' : '#a878ff26');
  }
  const sx = Math.round(W * 0.2 - sway(camX) * 0.5);
  const sy = 24 + drift;
  px(ctx, sx - 9, sy - 9, 18, 18, '#e6fbff22');
  px(ctx, sx - 6, sy - 6, 12, 12, '#e6fbff');
  px(ctx, sx - 4, sy - 4, 4, 3, '#ffffff');

  forParallax(camX, W, 70, 0.1, (hx, i, seed) => {
    const h = 30 + ((seed * 31) % 20);
    peak(ctx, hx + 58, horizon, 22, Math.round(h * 0.62), '#1a3166', '#a8dcff');
    peak(ctx, hx + 30, horizon, 34, h, '#1f3a73', '#cfefff');
  });
  forParallax(camX, W, 58, 0.22, (hx, i, seed) => {
    const w = 22 + ((seed * 13) % 16);
    const h = 6 + ((seed * 7) % 7);
    px(ctx, hx, horizon - h, w, h, '#3f78c0');
    px(ctx, hx + 2, horizon - h - 3, w - 8, 3, '#3f78c0');
    px(ctx, hx + w - 5, horizon - h + 1, 5, h - 1, '#2a5a9e');
    px(ctx, hx, horizon - h, w, 1, '#d8f6ff');
    px(ctx, hx + 2, horizon - h - 3, w - 8, 1, '#ffffff');
    if (seed % 2 === 0) {
      const cx = hx + w + 9;
      const ch = 14 + ((seed * 11) % 12);
      px(ctx, cx - 2, horizon - ch, 5, ch, '#2c5fb0');
      px(ctx, cx - 1, horizon - ch - 4, 3, 4, '#2c5fb0');
      px(ctx, cx, horizon - ch - 6, 1, 2, '#78f5ff');
      px(ctx, cx - 2, horizon - ch, 1, ch, '#78f5ff');
      if (Math.sin(time * 3 + i) > 0.6) px(ctx, cx - 1, horizon - ch + 3, 1, 1, '#ffffff');
    }
  });
  px(ctx, 0, horizon - 2, W, 2, '#78f5ff22');
}

// Moonbloom Grove: a crescent moon over giant mushroom trees and lantern flowers
function moonbloom(ctx, b, camX, time, W, horizon, drift) {
  stars(ctx, W, horizon, time, drift, '#ffc2ea', 34);
  const sx = Math.round(W * 0.74 - sway(camX));
  const sy = 28 + drift;
  disc(ctx, sx, sy, 18, '#ff70c818');
  disc(ctx, sx, sy, 14, '#ff70c82a');
  // Crescent: a disc with a second disc cut out of its upper right, drawn row by row
  for (let y = -10; y <= 10; y++) {
    const a = Math.round(Math.sqrt(100 - y * y));
    const iy = y + 3;
    const cut = Math.abs(iy) < 9 ? Math.round(5 - Math.sqrt(81 - iy * iy)) : a;
    const right = Math.min(a, cut);
    if (right > -a) px(ctx, sx - a, sy + y, right + a, 1, y > 5 ? '#ffc2ea' : '#ffe8f8');
  }
  px(ctx, sx - 8, sy - 2, 2, 4, '#ffffff');

  forParallax(camX, W, 78, 0.1, (hx, i, seed) => {
    const col = '#43226e';
    const hi = '#6a3a9c';
    const on = Math.sin(time * 1.5 + i * 2) > 0;
    const tree = (cx, h, s) => {
      const top = horizon - h;
      px(ctx, cx - s, top, s * 2 + 1, h, col);
      px(ctx, cx - 9 * s, top - 3 * s, 18 * s + 1, 3 * s + 1, col);
      px(ctx, cx - 6 * s, top - 6 * s, 12 * s + 1, 3 * s, col);
      px(ctx, cx - 3 * s, top - 7 * s - 1, 6 * s + 1, s + 1, col);
      px(ctx, cx - 6 * s, top - 6 * s, 12 * s + 1, 1, hi);
      px(ctx, cx - 3 * s, top - 7 * s - 1, 6 * s + 1, 1, hi);
      px(ctx, cx - 6 * s, top - 2 * s, 2, 2, on ? '#ff9ce0' : '#ff70c888');
      px(ctx, cx + 2 * s, top - 4 * s, 2, 2, '#ffc2ea');
      px(ctx, cx + 5 * s, top - 2 * s, 2, 2, on ? '#5effc8' : '#5effc888');
    };
    tree(hx + 30, 28 + ((seed * 29) % 18), 2);
    if (seed % 2 === 0) tree(hx + 62, 14 + ((seed * 7) % 8), 1);
  });
  forParallax(camX, W, 56, 0.22, (hx, i, seed) => {
    const hh = 8 + ((seed * 19) % 9);
    const col = '#1e0f3d';
    px(ctx, hx, horizon - hh, 58, hh, col);
    px(ctx, hx + 8, horizon - hh - 4, 40, 4, col);
    px(ctx, hx + 18, horizon - hh - 6, 20, 2, col);
    const tx = hx + 14 + (seed % 4) * 7;
    const ty = horizon - hh - 4;
    const glow = seed % 2 ? '#ff70c8' : '#5effc8';
    px(ctx, tx, ty - 8, 1, 8, '#3a1f66');
    if (Math.sin(time * 2 + i * 1.3) > 0) px(ctx, tx - 2, ty - 13, 5, 6, glow + '33');
    px(ctx, tx - 1, ty - 12, 3, 4, glow);
    px(ctx, tx, ty - 11, 1, 1, '#ffffff');
    px(ctx, tx + 9, ty - 5, 1, 5, '#3a1f66');
    px(ctx, tx + 8, ty - 7, 2, 2, seed % 2 ? '#5effc8' : '#ff70c8');
  });
  // Spores drifting up off the water
  const rise = Math.max(20, horizon * 0.6);
  for (let i = 0; i < 14; i++) {
    const x = (((i * 61 + time * (4 + (i % 3)) - camX * 0.05) % W) + W) % W;
    const y = horizon - 6 - ((i * 23 + time * (5 + (i % 4))) % rise);
    px(ctx, x, y, 1, 1, i % 2 ? '#5effc8' : '#ffc2ea');
  }
  px(ctx, 0, horizon - 2, W, 2, '#ff70c822');
}

const PAINTERS = { meadow, ruins, caverns: glacier, starbloom: moonbloom };

// ------------------------------------------------------------------- realms with no water
// These fill the whole view: the islands float in open sky, so there is no horizon to stand on.

const openSky = { key: null, canvas: null };

/** Vertical colour bands with dithered seams, painted once per view size. stops: [fraction, colour]. */
function drawBands(ctx, key, W, H, stops) {
  if (openSky.key !== key) {
    const canvas = openSky.canvas || document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const c = canvas.getContext('2d');
    for (let i = 0; i < stops.length; i++) {
      const y0 = Math.round(stops[i][0] * H);
      const y1 = i + 1 < stops.length ? Math.round(stops[i + 1][0] * H) : H;
      px(c, 0, y0, W, y1 - y0, stops[i][1]);
    }
    for (let i = 1; i < stops.length; i++) {
      const y = Math.round(stops[i][0] * H);
      const above = stops[i - 1][1];
      const below = stops[i][1];
      for (let x = 0; x < W; x += 2) {
        px(c, x, y - 1, 1, 1, below);
        px(c, x + 1, y, 1, 1, above);
        px(c, x, y - 3, 1, 1, below);
        px(c, x + 1, y + 2, 1, 1, above);
        if (x % 4 === 0) {
          px(c, x, y - 5, 1, 1, below);
          px(c, x + 2, y + 4, 1, 1, above);
        }
      }
    }
    openSky.key = key;
    openSky.canvas = canvas;
  }
  ctx.drawImage(openSky.canvas, 0, 0);
}

/** A bank of cloud whose top sits at `y` and which fills everything below it. */
function cloudBank(ctx, camX, time, W, H, y, spacing, speed, col, hi, drift) {
  forParallax(camX + time * drift, W, spacing, speed, (hx, i, seed) => {
    const top = y - ((seed * 7) % 6);
    px(ctx, hx, top, spacing + 2, H - top, col);
    px(ctx, hx + 6, top - 4, spacing - 16, 4, col);
    px(ctx, hx + 14, top - 7, spacing - 34, 3, col);
    px(ctx, hx, top, 6, 1, hi);
    px(ctx, hx + spacing - 10, top, 12, 1, hi);
    px(ctx, hx + 6, top - 4, spacing - 16, 1, hi);
    px(ctx, hx + 14, top - 7, spacing - 34, 1, hi);
  });
}

// Nimbus Heights at sunset: tiny far islands over a sea of cloud
function nimbus(ctx, b, camX, time, W, H) {
  drawBands(ctx, `sky|${W}|${H}`, W, H, [
    [0, '#1c2a63'], [0.2, '#34488f'], [0.4, '#6a6fb8'], [0.56, '#b584b0'], [0.7, '#f0a585'], [0.84, '#ffd6a0'],
  ]);
  for (let i = 0; i < 20; i++) {
    const on = Math.sin(time * 2.2 + i * 1.7) > 0.1;
    px(ctx, (i * 73 + 11) % W, (i * 41) % Math.round(H * 0.22), 1, 1, on ? '#ffffff' : '#9fb4ff');
  }
  const sx = Math.round(W * 0.74 - sway(camX));
  const sy = Math.round(H * 0.6);
  disc(ctx, sx, sy, 24, '#fff0ad22');
  disc(ctx, sx, sy, 18, '#fff0ad44');
  disc(ctx, sx, sy, 13, '#fff3c4');
  px(ctx, sx - 40, sy - 2, 80, 1, '#fff0ad33');
  px(ctx, sx - 34, sy + 3, 68, 1, '#fff0ad55');
  px(ctx, sx - 26, sy + 7, 52, 1, '#fff0ad44');
  drawClouds(ctx, camX, time, W, Math.round(H * 0.08), '#c9a8d860', '#f2c8d890');

  forParallax(camX, W, 150, 0.06, (hx, i, seed) => {
    const y = Math.round(H * (0.34 + ((seed * 13) % 10) / 60));
    const col = '#5a5fa6';
    px(ctx, hx, y, 34, 4, col);
    px(ctx, hx + 4, y + 4, 26, 4, col);
    px(ctx, hx + 10, y + 8, 14, 4, col);
    px(ctx, hx + 14, y + 12, 6, 3, col);
    px(ctx, hx, y, 34, 1, '#8f8fd0');
    px(ctx, hx + 10, y - 6, 10, 6, col);
    px(ctx, hx + 12, y - 8, 6, 2, col);
    px(ctx, hx + 14, y - 10, 2, 2, '#ffd452');
    if (seed % 2 === 0) {
      const f = Math.floor(time * 10) % 4;
      px(ctx, hx + 28, y + 2, 1, 30, '#d8fcff55');
      px(ctx, hx + 28, y + 4 + f * 6, 1, 3, '#ffffffaa');
    }
  });
  cloudBank(ctx, camX, time, W, H, Math.round(H * 0.74), 64, 0.05, '#e79a9a', '#f7b8a8', 20);
  cloudBank(ctx, camX, time, W, H, Math.round(H * 0.84), 78, 0.1, '#f5c3a0', '#ffe0b8', 30);
  cloudBank(ctx, camX, time, W, H, Math.round(H * 0.93), 92, 0.18, '#ffe9cf', '#ffffff', 40);
}

function eclipse(ctx, sx, sy) {
  disc(ctx, sx, sy, 22, '#ff426822');
  disc(ctx, sx, sy, 17, '#ff42684d');
  disc(ctx, sx, sy, 14, '#ffd452');
  disc(ctx, sx, sy, 11, '#14061c');
  px(ctx, sx - 12, sy - 9, 4, 3, '#fff5c8');
}

// Prism Citadel: the fortress skyline under an eclipse, lit from below by lava
function citadel(ctx, b, camX, time, W, H) {
  drawBands(ctx, `citadel|${W}|${H}`, W, H, [
    [0, '#120713'], [0.25, '#26101f'], [0.48, '#48172d'], [0.68, '#7a2536'], [0.86, '#b8402e'],
  ]);
  eclipse(ctx, Math.round(W * 0.76 - sway(camX)), Math.round(H * 0.2));

  forParallax(camX, W, 58, 0.08, (hx, i, seed) => {
    const h = Math.round(H * 0.28) + ((seed * 37) % Math.round(H * 0.2));
    const top = H - h;
    const col = '#2a0f22';
    px(ctx, hx + 32, top + 30 + (seed % 3) * 6, 28, h, '#230c1d');
    px(ctx, hx + 10, top, 22, h, col);
    px(ctx, hx + 8, top - 3, 26, 3, col);
    for (let k = 0; k < 4; k++) px(ctx, hx + 8 + k * 7, top - 6, 4, 3, col);
    if (seed % 3 === 0) {
      px(ctx, hx + 18, top - 22, 6, 16, col);
      px(ctx, hx + 19, top - 27, 4, 5, col);
      px(ctx, hx + 20, top - 31, 2, 4, col);
    }
    const lit = Math.sin(time * 1.5 + i * 2.3) > -0.3;
    px(ctx, hx + 15, top + 8, 2, 4, lit ? '#ff5775' : '#7a2536');
    px(ctx, hx + 24, top + 16, 2, 4, '#ff8a4a');
    px(ctx, hx + 15, top + 28, 2, 4, '#ff5775aa');
  });
  forParallax(camX, W, 44, 0.2, (hx, i, seed) => {
    const h = Math.round(H * 0.1) + ((seed * 23) % Math.round(H * 0.08));
    peak(ctx, hx + 34, H, 10, Math.round(h * 0.6), '#1d0a18', null);
    peak(ctx, hx + 14, H, 14, h, '#170814', null);
    px(ctx, hx + 14, H - h, 1, 3, '#ff8a4a');
  });
  px(ctx, 0, H - 10, W, 10, '#ff6a2a33');
  px(ctx, 0, H - 4, W, 4, '#ff8a4a55');
  const rise = Math.round(H * 0.7);
  for (let i = 0; i < 22; i++) {
    const x = (((i * 53 + Math.sin(time * 0.7 + i) * 10 - camX * 0.1) % W) + W) % W;
    const y = H - ((i * 31 + time * (10 + (i % 5) * 3)) % rise);
    px(ctx, x, y, 1, 1, i % 3 === 0 ? '#ffd452' : '#ff6a2a');
  }
}

const PRISM = ['#ff5a2e', '#ffe14d', '#7dffd8', '#2f9bff', '#c57dff'];

// The Prism Horizon: shafts of prism light, drifting shards, the eclipse overhead
function sanctum(ctx, b, camX, time, W, H) {
  drawBands(ctx, `sanctum|${W}|${H}`, W, H, [
    [0, '#07040f'], [0.3, '#150a26'], [0.55, '#2c1242'], [0.75, '#571a4c'], [0.9, '#8a2c50'],
  ]);
  const span = Math.round(H * 0.7);
  for (let i = 0; i < 46; i++) {
    const x = (i * 73 + 11) % W;
    const y = (i * 41) % span;
    const on = Math.sin(time * 2.2 + i * 1.7) > 0.1;
    px(ctx, x, y, 1, 1, on ? '#ffffff' : '#c49035');
    if (on && i % 6 === 0) {
      px(ctx, x - 1, y, 3, 1, '#ffe07d');
      px(ctx, x, y - 1, 1, 3, '#ffe07d');
    }
  }
  forParallax(camX, W, 96, 0.05, (hx, i, seed) => {
    const c = PRISM[seed % 5];
    const w = 6 + (seed % 5);
    const top = Math.round(H * (0.18 + ((seed * 7) % 10) / 50));
    px(ctx, hx + 20, top, w, H - top, c + (Math.sin(time * 1.2 + i * 1.9) > 0 ? '16' : '0d'));
    px(ctx, hx + 20 + Math.floor(w / 2), top + 10, 1, H - top - 10, c + '2a');
  });
  const sx = Math.round(W * 0.76 - sway(camX));
  const sy = Math.round(H * 0.2);
  eclipse(ctx, sx, sy);
  for (let r = 0; r < 8; r++) {
    const a = time * 0.8 + (r * Math.PI * 2) / 8;
    px(ctx, sx + Math.cos(a) * 28 - 1, sy + Math.sin(a) * 28 - 1, 2, 2, '#ffd452cc');
  }
  forParallax(camX, W, 120, 0.1, (hx, i, seed) => {
    const cy = Math.round(H * (0.3 + ((seed * 11) % 12) / 40) + Math.sin(time * 0.8 + i) * 3);
    const c = PRISM[(seed + 2) % 5];
    for (let r = -6; r <= 6; r++) {
      const w = Math.floor((6 - Math.abs(r)) / 2);
      px(ctx, hx + 40 - w, cy + r, w * 2 + 1, 1, c + (r < 0 ? 'dd' : '99'));
    }
    px(ctx, hx + 39, cy - 3, 1, 3, '#ffffff');
  });
  cloudBank(ctx, camX, time, W, H, Math.round(H * 0.86), 78, 0.1, '#1f0d33', '#c49035', 20);
  cloudBank(ctx, camX, time, W, H, Math.round(H * 0.94), 92, 0.18, '#140821', '#ffe07d', 30);
}

const OPEN_PAINTERS = { sky: nimbus, citadel, sanctum };

/** Full-view backdrop for a realm with no water. Returns false if it has no painter of its own. */
export function drawOpenBackdrop(ctx, artKey, camX, time, W, H) {
  const paint = OPEN_PAINTERS[artKey];
  if (!paint) return false;
  paint(ctx, ART_BIOMES[artKey], camX, time, W, H);
  return true;
}

/**
 * Realms that have not had their own diorama backdrop painted yet reuse the original
 * full-height one, sunk so its lower hills sit on the horizon.
 */
function fallback(ctx, artKey, camX, time, W, horizon) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, horizon);
  ctx.clip();
  ctx.translate(0, horizon + 36 - BG_HEIGHT);
  drawBackground(ctx, artKey, camX, 0, time, W);
  ctx.restore();
}

export function drawHorizonBackdrop(ctx, artKey, camX, time, W, H, horizon) {
  const b = ART_BIOMES[artKey] || ART_BIOMES.meadow;
  const hz = Math.max(0, Math.min(H, horizon));
  if (hz > 0) {
    drawSkyCached(ctx, b, W, hz, artKey);
    const drift = Math.round((hz - H * 0.36) * SKY_DRIFT);
    const paint = PAINTERS[artKey];
    if (paint) paint(ctx, b, camX, time, W, hz, drift);
    else fallback(ctx, artKey, camX, time, W, hz);
  }
  // Anything below the horizon is covered by the water plane; fill it so no gap can ever show
  if (b.water && hz < H) px(ctx, 0, hz, W, H - hz, b.water.deep);
}
