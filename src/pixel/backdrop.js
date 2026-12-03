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
    if (artKey === 'meadow') meadow(ctx, b, camX, time, W, hz, drift);
    else fallback(ctx, artKey, camX, time, W, hz);
  }
  // Anything below the horizon is covered by the water plane; fill it so no gap can ever show
  if (b.water && hz < H) px(ctx, 0, hz, W, H - hz, b.water.deep);
}
