// Pixel-art drawing routines carried over from Pipo: Primordial Evolution.
// Everything is drawn with 1px-aligned filled rectangles on a 2D canvas, on a 16px tile grid.
import { EVOLUTIONS, ELEMENTS, getVexForm } from '../evolutions.js';
import { bodySize, hoverOf, buildOf, drawBody, clipToBody, drawAuraRing } from './blobBody.js';
import { drawElementBack, drawElementMark, drawElementFront } from './elementArt.js';
import { ART_BIOMES as BIOMES, TILE, TILES, BG_WIDTH as WIDTH, BG_HEIGHT as HEIGHT } from './palette.js';

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function drawBackground(ctx, biomeKey, camX, camY, time, viewW) {
  const b = BIOMES[biomeKey] || BIOMES.meadow;
  const W = viewW || (ctx.canvas && ctx.canvas.width) || WIDTH;
  // Pixel-banded sky gradient
  const bands = 6;
  const bandH = Math.ceil(HEIGHT / bands);
  for (let i = 0; i < bands; i++) {
    const t = i / (bands - 1);
    ctx.fillStyle = t < 0.45 ? b.skyTop : t < 0.8 ? b.skyMid : b.skyBot;
    ctx.fillRect(0, i * bandH, W, bandH);
  }

  // Twinkling stars / floating spores
  const starCount = Math.ceil((W / WIDTH) * 28);
  for (let i = 0; i < starCount; i++) {
    const sx = ((i * 73 + Math.floor(-camX * 0.08)) % W + W) % W;
    const sy = (i * 41) % (HEIGHT * 0.62);
    const blink = Math.sin(time * 2.5 + i * 1.7) > 0.2;
    if (biomeKey === 'meadow' && sy > 90) continue;
    px(ctx, sx, sy, blink ? 2 : 1, blink ? 2 : 1, i % 3 === 0 ? b.accent : '#ffffff88');
  }

  // Helper: continuous world-indexed parallax (each landmark keeps its permanent ID so nothing EVER pops or jumps!)
  function forParallax(spacing, speed, fn) {
    const scroll = camX * speed;
    const start = Math.floor(scroll / spacing) - 1;
    const end = Math.ceil((scroll + W) / spacing) + 1;
    for (let wIdx = start; wIdx <= end; wIdx++) {
      const x = Math.round(wIdx * spacing - scroll);
      const seed = ((wIdx % 1000) + 1000) % 1000;
      fn(x, wIdx, seed);
    }
  }

  // Moon / Sun / Eclipse Orb / Astronomical Rings (clamped smoothly — never wraps!)
  const orbX = Math.round(W * 0.78 - Math.max(-12, Math.min(64, camX * 0.03)));
  const orbY = 44;
  if (biomeKey === 'sanctum' || biomeKey === 'citadel') {
    px(ctx, orbX - 20, orbY - 20, 40, 40, '#ff426844');
    px(ctx, orbX - 15, orbY - 15, 30, 30, '#ffd452');
    px(ctx, orbX - 12, orbY - 12, 24, 24, '#14061c');
    if (biomeKey === 'sanctum') {
      for (let r = 0; r < 8; r++) {
        const a = time * 0.8 + (r * Math.PI * 2) / 8;
        px(ctx, orbX + Math.cos(a) * 26 - 1, orbY + Math.sin(a) * 26 - 1, 3, 3, '#ffd452aa');
      }
    }
  } else if (biomeKey === 'caverns') {
    // Deep Cavern Roof + Multi-Layered Jagged Stalactites + Glowing Crystal Veins
    px(ctx, 0, 0, W, 14, '#080c1f');
    forParallax(48, 0.14, (cx, wIdx, seed) => {
      const sh = 14 + ((seed * 19) % 22);
      px(ctx, cx, 10, 12, sh, '#16244f');
      px(ctx, cx + 3, 10 + sh, 6, 8, '#1f3673');
      px(ctx, cx + 5, 10 + sh + 8, 2, 5, '#78f5ff99');
      if (seed % 2 === 0) {
        px(ctx, cx + 4, 14, 2, Math.floor(sh * 0.7), '#c57dff88');
      }
    });
  } else if (biomeKey === 'sky') {
    // Golden Sun + Astronomical Brass Observatory Rings!
    px(ctx, orbX - 18, orbY - 18, 36, 36, '#ffe89928');
    px(ctx, orbX - 11, orbY - 11, 22, 22, '#fff0ad');
    px(ctx, orbX - 24, orbY - 1, 48, 2, '#ffd45255');
    px(ctx, orbX - 1, orbY - 22, 2, 44, '#ffd45244');
  } else if (biomeKey === 'starbloom') {
    // Dreamy Crescent Star-Moon!
    px(ctx, orbX - 14, orbY - 14, 28, 28, '#ff70c826');
    px(ctx, orbX - 10, orbY - 10, 20, 20, '#ffe8f8');
    px(ctx, orbX - 5, orbY - 12, 16, 16, b.skyTop);
  } else {
    px(ctx, orbX - 16, orbY - 16, 32, 32, '#ffffff22');
    px(ctx, orbX - 10, orbY - 10, 20, 20, biomeKey === 'ruins' ? '#ffd9a8' : '#e6fbff');
  }

  // ===== BESPOKE FAR & NEAR PARALLAX LANDMARKS PER BIOME =====
  if (biomeKey === 'meadow') {
    // Rolling dawn hills + shimmering pixel waterfalls!
    forParallax(90, 0.16, (hx, wIdx, seed) => {
      const hh = 74 + ((seed * 31) % 34);
      px(ctx, hx, HEIGHT - hh, 92, hh, b.hillFar);
      px(ctx, hx + 14, HEIGHT - hh - 14, 64, 14, b.hillFar);
      px(ctx, hx + 26, HEIGHT - hh - 22, 40, 8, b.hillFar);
      if (seed % 3 === 0) {
        const wfShift = Math.floor(time * 16) % 6;
        px(ctx, hx + 42, HEIGHT - hh - 8, 8, hh + 8, '#55d6f555');
        px(ctx, hx + 44, HEIGHT - hh - 4 + wfShift, 2, 10, '#d8fcff88');
        px(ctx, hx + 47, HEIGHT - hh + 12 + wfShift, 2, 12, '#d8fcff66');
      }
    });
    // Near hills + cute pixel pine trees!
    forParallax(64, 0.34, (hx, wIdx, seed) => {
      const hh = 36 + ((seed * 19) % 20);
      px(ctx, hx, HEIGHT - hh, 66, hh, b.hillNear);
      px(ctx, hx + 10, HEIGHT - hh - 6, 46, 6, b.hillNear);
      const tx = hx + 26;
      const ty = HEIGHT - hh - 6;
      px(ctx, tx + 4, ty - 6, 4, 8, '#2d473b');
      px(ctx, tx, ty - 14, 12, 8, '#174f48');
      px(ctx, tx + 2, ty - 20, 8, 6, '#1f6b5a');
      px(ctx, tx + 4, ty - 24, 4, 4, '#2d8a68');
    });
  } else if (biomeKey === 'ruins') {
    // Ancient broken aqueduct arches & glowing runic obelisks!
    forParallax(76, 0.18, (hx, wIdx, seed) => {
      const hh = 82 + ((seed * 23) % 24);
      px(ctx, hx, HEIGHT - hh, 14, hh, b.hillFar);
      px(ctx, hx + 14, HEIGHT - hh, 48, 12, b.hillFar);
      px(ctx, hx + 14, HEIGHT - hh + 12, 8, 8, b.hillFar);
      px(ctx, hx + 54, HEIGHT - hh + 12, 8, 8, b.hillFar);
      px(ctx, hx + 62, HEIGHT - hh, 14, hh, b.hillFar);
      if (seed % 2 === 0) {
        px(ctx, hx + 32, HEIGHT - hh - 34, 12, 34, '#362c54');
        px(ctx, hx + 35, HEIGHT - hh - 40, 6, 6, '#362c54');
        const glow = Math.sin(time * 3 + wIdx) > 0 ? '#ffd452aa' : '#ffd45244';
        px(ctx, hx + 37, HEIGHT - hh - 26, 2, 10, glow);
      }
    });
    forParallax(68, 0.35, (hx, wIdx, seed) => {
      const hh = 38 + ((seed * 17) % 18);
      px(ctx, hx, HEIGHT - hh, 70, hh, b.hillNear);
      px(ctx, hx + 16, HEIGHT - hh - 22, 10, 22, b.hillNear);
      px(ctx, hx + 14, HEIGHT - hh - 24, 14, 3, '#524473');
    });
  } else if (biomeKey === 'caverns') {
    // Giant glowing crystal spires rising from cavern mist!
    forParallax(72, 0.2, (hx, wIdx, seed) => {
      const ch = 64 + ((seed * 29) % 44);
      const col = seed % 2 === 0 ? '#224c8c' : '#4a2978';
      const hiCol = seed % 2 === 0 ? '#78f5ff66' : '#e08cff66';
      px(ctx, hx + 16, HEIGHT - ch, 16, ch, col);
      px(ctx, hx + 20, HEIGHT - ch - 12, 8, 12, col);
      px(ctx, hx + 23, HEIGHT - ch - 18, 2, 6, hiCol);
      px(ctx, hx + 18, HEIGHT - ch + 4, 3, ch - 8, hiCol);
      px(ctx, hx + 34, HEIGHT - Math.floor(ch * 0.65), 10, Math.floor(ch * 0.65), b.hillNear);
    });
    px(ctx, 0, HEIGHT - 34, W, 34, '#24589c28');
  } else if (biomeKey === 'sky') {
    // Floating sky islands with waterfalls + golden observatory domes!
    forParallax(110, 0.16, (ix, wIdx, seed) => {
      const iy = 128 + ((seed * 29) % 36);
      const bob = Math.round(Math.sin(time * 1.4 + wIdx) * 2);
      px(ctx, ix + 8, iy + bob, 48, 8, '#f5d27a88');
      px(ctx, ix + 12, iy + 8 + bob, 40, 12, b.hillFar);
      px(ctx, ix + 20, iy + 20 + bob, 24, 10, b.hillFar);
      px(ctx, ix + 28, iy + 30 + bob, 8, 8, b.hillFar);
      if (seed % 2 === 0) {
        px(ctx, ix + 22, iy - 12 + bob, 20, 12, '#697ec2');
        px(ctx, ix + 26, iy - 17 + bob, 12, 5, '#ffd452aa');
      } else {
        px(ctx, ix + 38, iy + 8 + bob, 4, 46, '#b8f0ff44');
      }
    });
    forParallax(56, 0.32, (cx) => {
      px(ctx, cx, HEIGHT - 30, 60, 30, '#ffe3cf44');
      px(ctx, cx + 10, HEIGHT - 38, 38, 12, '#fff5e655');
    });
  } else if (biomeKey === 'starbloom') {
    // Colossal fairy-trees, swaying glowing lanterns, & giant neon mushrooms!
    forParallax(96, 0.18, (tx, wIdx) => {
      px(ctx, tx + 24, 34, 18, HEIGHT - 34, b.hillFar);
      px(ctx, tx + 4, 24, 64, 24, b.hillFar);
      px(ctx, tx + 16, 12, 40, 16, '#2b1652');
      const sway = Math.round(Math.sin(time * 2.2 + wIdx) * 2);
      px(ctx, tx + 52, 48, 1, 18, '#9b72ff88');
      px(ctx, tx + 49 + sway, 66, 7, 9, '#5effc855');
      px(ctx, tx + 51 + sway, 68, 3, 5, '#5effc8');
      px(ctx, tx + 52 + sway, 69, 1, 2, '#ffffff');
    });
    forParallax(76, 0.36, (mx, wIdx, seed) => {
      const mh = 42 + ((seed * 19) % 24);
      px(ctx, mx + 22, HEIGHT - mh + 12, 10, mh - 12, '#3d2266');
      px(ctx, mx + 8, HEIGHT - mh + 4, 38, 12, '#5c247a');
      px(ctx, mx + 14, HEIGHT - mh, 26, 6, '#ff70c866');
      px(ctx, mx + 18, HEIGHT - mh + 6, 4, 3, '#5effc888');
      px(ctx, mx + 32, HEIGHT - mh + 7, 3, 3, '#ffc2ea88');
    });
  } else {
    // Area 6 Citadel & Sanctum: Jagged fortress spires + glowing cathedral lancet windows!
    forParallax(80, 0.18, (sx, wIdx, seed) => {
      const sh = 92 + ((seed * 31) % 44);
      px(ctx, sx + 14, HEIGHT - sh, 32, sh, b.hillFar);
      px(ctx, sx + 22, HEIGHT - sh - 22, 16, 22, b.hillFar);
      px(ctx, sx + 28, HEIGHT - sh - 34, 4, 12, '#521b38');
      const winCol = biomeKey === 'sanctum' ? '#ffd45288' : '#ff426888';
      px(ctx, sx + 27, HEIGHT - sh + 16, 6, 22, winCol);
      px(ctx, sx + 29, HEIGHT - sh + 12, 2, 4, '#fff2b8aa');
    });
    forParallax(64, 0.35, (bx, wIdx, seed) => {
      const bh = 36 + ((seed * 17) % 18);
      px(ctx, bx, HEIGHT - bh, 66, bh, b.hillNear);
      px(ctx, bx + 4, HEIGHT - bh - 6, 12, 6, b.hillNear);
      px(ctx, bx + 26, HEIGHT - bh - 6, 12, 6, b.hillNear);
      px(ctx, bx + 48, HEIGHT - bh - 6, 12, 6, b.hillNear);
    });
  }

  // Floating biome ambience
  if (biomeKey === 'sky' || biomeKey === 'meadow') {
    const clCount = Math.ceil((W + 80) / 110) + 1;
    for (let i = 0; i < clCount; i++) {
      const cx = ((i * 110 + time * 8 - camX * 0.14) % (W + 80) + W + 80) % (W + 80) - 40;
      const cy = 24 + (i % 3) * 26;
      px(ctx, cx, cy, 34, 8, '#ffffff38');
      px(ctx, cx + 6, cy - 5, 20, 5, '#ffffff48');
    }
  } else if (biomeKey === 'starbloom') {
    const petCount = Math.ceil((W / WIDTH) * 16);
    for (let i = 0; i < petCount; i++) {
      const pxX = ((i * 61 + time * 11 + Math.sin(time * 2 + i) * 10 - camX * 0.25) % W + W) % W;
      const pxY = ((i * 37 + time * 14) % (HEIGHT - 30));
      px(ctx, pxX, pxY, 3, 2, i % 2 === 0 ? '#ff9ee0cc' : '#5effc8cc');
    }
  } else if (biomeKey === 'citadel' || biomeKey === 'sanctum') {
    const emCount = Math.ceil((W / WIDTH) * 16);
    for (let i = 0; i < emCount; i++) {
      const ex = ((i * 53 + Math.sin(time + i) * 14 - camX * 0.2) % W + W) % W;
      const ey = ((HEIGHT - ((time * 22 + i * 31) % HEIGHT)) + HEIGHT) % HEIGHT;
      px(ctx, ex, ey, 2, 2, i % 2 === 0 ? '#ff6b4a' : '#ffd452');
    }
  }

  // Soft ambient drifting light motes / fireflies for atmospheric depth!
  const moteCount = Math.ceil((W / WIDTH) * 10);
  for (let i = 0; i < moteCount; i++) {
    const mx = ((i * 97 + Math.sin(time * 0.8 + i * 2.1) * 18 - camX * 0.45) % W + W) % W;
    const my = 50 + ((i * 59 + Math.cos(time * 1.1 + i) * 14) % (HEIGHT - 95));
    const pulse = Math.sin(time * 3 + i * 1.9);
    if (pulse > -0.2) {
      px(ctx, mx, my, 2, 2, b.accent + '66');
      if (pulse > 0.5) px(ctx, mx, my, 1, 1, '#ffffffcc');
    }
  }

  // Seamless ground extension below HEIGHT when mobile landscape adds an underground touch-control band
  const canvasH = (ctx.canvas && ctx.canvas.height) || HEIGHT;
  if (canvasH > HEIGHT) {
    px(ctx, 0, HEIGHT, W, canvasH - HEIGHT, b.hillNear || b.tileDark);
  }
}

function drawTile(ctx, ch, tx, ty, biomeKey, time, channels, keysDone) {
  const b = BIOMES[biomeKey] || BIOMES.meadow;
  const x = tx * TILE;
  const y = ty * TILE;

  if (ch === TILES.SOLID || ch === TILES.TOP_GRASS) {
    px(ctx, x, y, TILE, TILE, b.tileMain);
    // Bespoke pixel block texture per Area!
    if (biomeKey === 'ruins') {
      // Carved ancient temple stone masonry with recessed mortar!
      px(ctx, x, y + 7, TILE, 1, b.tileDark);
      px(ctx, x, y + 15, TILE, 1, b.tileDark);
      px(ctx, x + (ty % 2 === 0 ? 7 : 3), y, 1, 8, b.tileDark);
      px(ctx, x + (ty % 2 === 0 ? 12 : 10), y + 8, 1, 8, b.tileDark);
      if ((tx + ty) % 5 === 0) px(ctx, x + 2, y + 9, 4, 2, '#ffd45244'); // faded gold carving
    } else if (biomeKey === 'caverns') {
      // Faceted dark basalt + sparkling gem flecks!
      px(ctx, x, y + TILE - 2, TILE, 2, b.tileDark);
      px(ctx, x + TILE - 2, y, 2, TILE, b.tileDark);
      px(ctx, x + 2, y + 5, 5, 4, '#212d52');
      if ((tx * 7 + ty * 3) % 4 === 0) {
        px(ctx, x + 9, y + 7, 3, 2, '#78f5ff99');
        px(ctx, x + 10, y + 7, 1, 1, '#ffffff');
      } else if ((tx + ty) % 5 === 0) {
        px(ctx, x + 4, y + 10, 2, 2, '#c57dff88');
      }
    } else if (biomeKey === 'sky') {
      // Gleaming fluted marble temple blocks with soft pillars!
      px(ctx, x + 3, y, 2, TILE, '#998da8');
      px(ctx, x + 10, y, 2, TILE, '#998da8');
      px(ctx, x, y + TILE - 2, TILE, 2, b.tileDark);
      px(ctx, x + 1, y + 1, 1, TILE - 3, '#c4b8d6');
    } else if (biomeKey === 'starbloom') {
      // Twisted dark forest bark + glowing neon mint/rose mycelium veins!
      px(ctx, x, y + TILE - 2, TILE, 2, b.tileDark);
      px(ctx, x + 4, y + 2, 2, 12, b.tileDark);
      px(ctx, x + 11, y + 4, 2, 10, b.tileDark);
      if ((tx + ty) % 3 === 0) {
        px(ctx, x + 6, y + 6, 4, 1, '#5effc888');
        px(ctx, x + 9, y + 7, 1, 4, '#5effc888');
      }
    } else if (biomeKey === 'citadel' || biomeKey === 'sanctum') {
      // Forged obsidian plates + pulsing molten lava/gold seams!
      px(ctx, x, y + TILE - 1, TILE, 1, b.tileDark);
      px(ctx, x + TILE - 1, y, 1, TILE, b.tileDark);
      px(ctx, x + 2, y + 2, TILE - 4, TILE - 4, '#2c1e33');
      if ((tx * 5 + ty * 3) % 4 === 0) {
        const lavaCol = biomeKey === 'sanctum' ? '#ffd45277' : '#ff4d4d77';
        px(ctx, x + 4, y + 7, 8, 1, lavaCol);
        px(ctx, x + 8, y + 4, 1, 6, lavaCol);
      }
    } else {
      // Meadow: soft earthen soil with speckled pebbles!
      px(ctx, x, y + TILE - 2, TILE, 2, b.tileDark);
      px(ctx, x + TILE - 2, y, 2, TILE, b.tileDark);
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

    if (ch === TILES.TOP_GRASS) {
      px(ctx, x, y, TILE, 4, b.tileTop);
      px(ctx, x, y, TILE, 2, b.tileTopHi);
      if (biomeKey === 'sky' || biomeKey === 'sanctum') {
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
        const sway = Math.round(Math.sin(time * 3 + tx * 0.7) * 0.6);
        const gx = x + 3 + hash * 3;
        if (biomeKey === 'meadow') {
          px(ctx, gx + sway, y - 2, 1, 2, b.tileTopHi);
          px(ctx, gx + 2, y - 3, 1, 3, b.tileTop);
          if (hash === 1) px(ctx, gx + 2, y - 4, 2, 1, '#ffd452');
          if (hash === 3) px(ctx, gx + 1, y - 4, 2, 1, '#ff96c5');
        } else if (biomeKey === 'caverns') {
          px(ctx, gx, y - 3, 2, 3, '#78f5ffaa');
          px(ctx, gx, y - 4, 1, 1, '#ffffff');
        } else if (biomeKey === 'starbloom') {
          px(ctx, gx + 1, y - 2, 1, 2, '#ffc2ea');
          px(ctx, gx, y - 4, 3, 2, hash % 2 === 0 ? '#5effc8' : '#ff70c8');
        } else if (biomeKey === 'citadel' || biomeKey === 'sanctum') {
          px(ctx, gx, y - 2, 2, 2, hash === 0 ? '#ffd452aa' : '#ff5775aa');
        } else {
          px(ctx, gx + sway, y - 2, 2, 2, b.tileTopHi);
        }
      }
    }
    return;
  }

  if (ch === TILES.PLATFORM) {
    // Bespoke one-way platform art per Area!
    if (biomeKey === 'meadow') {
      // Rustic wooden plank bridge + iron nails + hanging leaf!
      px(ctx, x, y, TILE, 5, '#8c5a3c');
      px(ctx, x, y, TILE, 2, '#b87d56');
      px(ctx, x + 2, y + 2, 1, 1, '#261a14');
      px(ctx, x + 13, y + 2, 1, 1, '#261a14');
      if (tx % 2 === 0) px(ctx, x + 6, y + 5, 3, 3, '#49c469');
    } else if (biomeKey === 'ruins') {
      // Carved stone lintel with golden diamond inlay!
      px(ctx, x, y, TILE, 5, '#7c7391');
      px(ctx, x, y, TILE, 2, '#c8bfe0');
      px(ctx, x + 7, y + 2, 2, 2, '#ffd452');
    } else if (biomeKey === 'caverns') {
      // Translucent glowing crystal slab!
      px(ctx, x, y, TILE, 5, '#3b82d6');
      px(ctx, x, y, TILE, 2, '#a8f2ff');
      px(ctx, x + 3, y + 5, 2, 2, '#78f5ff88');
      px(ctx, x + 11, y + 5, 2, 2, '#c57dff88');
    } else if (biomeKey === 'sky') {
      // Fluffy golden-trimmed cloud ledge!
      px(ctx, x, y, TILE, 4, '#fff8e6');
      px(ctx, x + 2, y + 4, 5, 2, '#ffd452aa');
      px(ctx, x + 9, y + 4, 5, 2, '#ffe8b8');
    } else if (biomeKey === 'starbloom') {
      // Glowing bioluminescent mushroom-shelf cap!
      px(ctx, x, y, TILE, 5, '#d6459e');
      px(ctx, x, y, TILE, 2, '#ff9ce0');
      px(ctx, x + 3, y + 2, 2, 2, '#5effc8');
      px(ctx, x + 11, y + 2, 2, 2, '#fff0fa');
    } else {
      // Forged obsidian-and-gold grate bridge!
      px(ctx, x, y, TILE, 5, '#382038');
      px(ctx, x, y, TILE, 2, '#ffd452');
      px(ctx, x + 4, y + 3, 2, 2, '#ff5775');
      px(ctx, x + 10, y + 3, 2, 2, '#ff5775');
    }
    return;
  }

  if (ch === TILES.SPIKE) {
    // Three crisp pixel spikes
    for (let i = 0; i < 3; i++) {
      const sx = x + 1 + i * 5;
      px(ctx, sx + 1, y + 6, 2, 10, '#cfd8eb');
      px(ctx, sx, y + 10, 4, 6, '#8f9bb8');
      px(ctx, sx + 1, y + 4, 1, 2, '#ffffff');
    }
    px(ctx, x, y + 14, TILE, 2, '#414b66');
    return;
  }

  if (ch === TILES.CEILING_SPIKE) {
    // Hanging stalactite / thorn spikes along ceiling!
    const tipCol = biomeKey === 'citadel' || biomeKey === 'sanctum' ? '#ff5775' : biomeKey === 'starbloom' ? '#ff70c8' : '#78f5ff';
    px(ctx, x, y, TILE, 2, '#2d3752');
    for (let i = 0; i < 3; i++) {
      const sx = x + 1 + i * 5;
      px(ctx, sx, y + 2, 4, 5, '#687699');
      px(ctx, sx + 1, y + 7, 2, 4, tipCol);
      px(ctx, sx + 1, y + 11, 1, 2, '#ffffff');
    }
    return;
  }

  if (ch === TILES.WATER_HAZARD) {
    const wave = Math.round(Math.sin(time * 5 + tx) * 1.5);
    const isLava = biomeKey === 'citadel' || biomeKey === 'sanctum';
    px(ctx, x, y + 4 + wave, TILE, TILE - 4 - wave, isLava ? '#e63946' : '#8f2de2');
    px(ctx, x, y + 4 + wave, TILE, 3, isLava ? '#ffba08' : '#e07aff');
    return;
  }

  if (ch === TILES.BOUNCE) {
    // Cute bouncy pixel mushroom!
    const bob = Math.sin(time * 5 + tx) > 0.6 ? 1 : 0;
    px(ctx, x + 5, y + 9, 6, 7, '#f2e8cf');
    px(ctx, x + 6, y + 9, 2, 7, '#ffffff');
    px(ctx, x + 1, y + 4 + bob, 14, 6, '#ff4d79');
    px(ctx, x + 3, y + 2 + bob, 10, 3, '#ff7aa0');
    px(ctx, x + 3, y + 5 + bob, 2, 2, '#fff5cc');
    px(ctx, x + 10, y + 4 + bob, 2, 2, '#fff5cc');
    return;
  }

  if (ch === TILES.CRACKED) {
    px(ctx, x, y, TILE, TILE, '#7a6354');
    px(ctx, x + 1, y + 1, TILE - 2, TILE - 2, '#997c68');
    // Crack lines
    px(ctx, x + 4, y + 2, 2, 5, '#2b1e18');
    px(ctx, x + 6, y + 6, 4, 2, '#2b1e18');
    px(ctx, x + 9, y + 8, 2, 5, '#2b1e18');
    px(ctx, x + 3, y + 10, 5, 2, '#ffe14d');
    return;
  }

  if (ch === TILES.HARD_ROCK) {
    px(ctx, x, y, TILE, TILE, '#33423b');
    px(ctx, x + 1, y + 1, TILE - 2, TILE - 2, '#476156');
    px(ctx, x + 3, y + 4, 3, 6, '#4be88c');
    px(ctx, x + 6, y + 7, 6, 2, '#1d2924');
    px(ctx, x + 10, y + 3, 2, 8, '#1d2924');
    return;
  }

  if (ch === TILES.PHANTOM_WALL) {
    const pulse = Math.sin(time * 4 + ty) * 0.25 + 0.65;
    ctx.save();
    ctx.globalAlpha = pulse;
    px(ctx, x + 1, y, TILE - 2, TILE, '#8c4dff');
    px(ctx, x + 4, y, TILE - 8, TILE, '#d8b8ff');
    px(ctx, x + 6, y + ((Math.floor(time * 24) + ty * 5) % 12), 4, 3, '#ffffff');
    ctx.restore();
    return;
  }

  if (ch === TILES.GATE_A || ch === TILES.GATE_B || ch === TILES.GATE_C || ch === TILES.GATE_KEY) {
    const open =
      (ch === TILES.GATE_A && channels.a) ||
      (ch === TILES.GATE_B && channels.b) ||
      (ch === TILES.GATE_C && channels.c) ||
      (ch === TILES.GATE_KEY && keysDone);
    if (open) {
      // Subtle open frame outline
      px(ctx, x + 1, y, 2, TILE, '#ffffff22');
      px(ctx, x + TILE - 3, y, 2, TILE, '#ffffff22');
      return;
    }
    const col =
      ch === TILES.GATE_A
        ? '#4de8ff'
        : ch === TILES.GATE_B
        ? '#ffd452'
        : ch === TILES.GATE_C
        ? '#5effc8'
        : '#ff5775';
    px(ctx, x + 2, y, TILE - 4, TILE, '#1a2038');
    px(ctx, x + 5, y, 6, TILE, col);
    px(ctx, x + 7, y, 2, TILE, '#ffffff');
    return;
  }

  if (ch === TILES.CRUMBLE) {
    px(ctx, x, y, TILE, 10, '#85705d');
    px(ctx, x + 1, y + 1, TILE - 2, 4, '#b59b82');
    px(ctx, x + 4, y + 4, 2, 5, '#3b2e24');
    px(ctx, x + 10, y + 3, 2, 6, '#3b2e24');
    return;
  }

  if (ch === TILES.ICE) {
    // Shimmering Glacier Ice Floor (Crystal Caverns!)
    px(ctx, x, y, TILE, TILE, '#2b6cb8');
    px(ctx, x, y, TILE, 4, '#a6f4ff');
    px(ctx, x, y + 4, TILE, 3, '#5cc8ff');
    px(ctx, x + 2, y + 1, 5, 1, '#ffffff');
    px(ctx, x + 10, y + 2, 4, 1, '#ffffff');
    px(ctx, x + 3, y + 8, 4, 2, '#78e6ff88');
    px(ctx, x + 10, y + 11, 3, 2, '#1a3f7a');
    return;
  }
}

// Draws Pipo in any of his forms. The body's shape comes from the form's element and its size
// from its tier (blobBody.js); the element kit dresses it (elementArt.js).
function pipoSize(tier, el) {
  return bodySize(tier, el);
}

function drawPipo(ctx, x, y, w, h, state, time) {
  const evo = EVOLUTIONS[state.evoId] || EVOLUTIONS.droplet;
  const el = evo.branch;
  const tier = evo.tier;
  const kit = ELEMENTS[el];
  const cx = Math.round(x + w / 2);
  const ground = Math.round(y + h);
  // Light, airy and high-tier forms float off the ground
  const hover = hoverOf(tier, el, time);
  const bottom = ground - hover;

  // Squash & stretch
  const sx = state.squashX || 1;
  const sy = state.squashY || 1;
  const bw = Math.round(w * sx);
  const bh = Math.round(h * sy);
  const left = Math.round(cx - bw / 2);
  const top = Math.round(bottom - bh);
  const g = { cx, left, right: left + bw, top, bottom, bw, bh };

  ctx.save();
  if (state.invuln > 0 && Math.floor(time * 20) % 2 === 0) {
    ctx.globalAlpha = 0.45;
  }
  if (state.phaseTimer > 0) {
    ctx.globalAlpha = 0.55;
  }

  // Ground shadow (smaller under a form that floats)
  if (state.onGround) {
    const inset = hover ? 4 : 2;
    px(ctx, left + inset, ground - 1, bw - inset * 2, 2, '#00000044');
  }
  if (kit) drawAuraRing(ctx, cx, ground, bw / 2, tier, kit.c, kit.hi, time);

  drawElementBack(ctx, el, g, tier, time);

  const mask = drawBody(ctx, el, left, top, bw, bh, {
    body: evo.body, shade: evo.shade, hi: evo.hi, glow: kit ? kit.hi : evo.hi,
  }, time, state.facing >= 0 ? 1 : -1, tier);

  // What the element wears on the body follows the body's shape
  ctx.save();
  clipToBody(ctx, mask, left, top, bw, bh);
  drawElementMark(ctx, el, g, tier, time);
  ctx.restore();
  drawElementFront(ctx, el, g, tier, time, { secondary: evo.secondary, accent: evo.accent });

  if (tier >= 5) {
    // Apex forms are circled by twin stars
    for (let i = 0; i < 2; i++) {
      const ang = time * 4.5 + i * Math.PI;
      const ox = cx + Math.round(Math.cos(ang) * (bw * 0.5 + 6));
      const oy = top + 3 + Math.round(Math.sin(ang) * 4);
      px(ctx, ox - 1, oy, 3, 1, i === 0 ? evo.accent : '#ffd452');
      px(ctx, ox, oy - 1, 1, 3, '#ffffff');
    }
  }

  // The face. It grows up with the form: round and wide-eyed at first, then larger eyes that
  // take on the form's accent colour, and from tier 4 a set brow over eyes that glow.
  const dir = state.facing >= 0 ? 1 : -1;
  const ew = bw >= 22 ? 3 : 2;
  const eh = tier >= 4 ? 4 : 3;
  const eyeOffset = dir * 2;
  const blinking = Math.sin(time * 1.4) > 0.96;
  const ey = top + Math.round(bh * buildOf(el).face) - 1;
  const e1x = cx - 2 - ew + eyeOffset;
  const e2x = cx + 2 + eyeOffset;

  [e1x, e2x].forEach((ex, i) => {
    if (blinking) {
      px(ctx, ex, ey + 1, ew, 1, evo.eye);
      return;
    }
    // From tier 4 the inner top corner is cut away: the same eye, set and sure of itself
    const inner = i === 0 ? ex + ew - 1 : ex;
    const outer = i === 0 ? ex : ex + ew - 1;
    px(ctx, ex, ey, ew, eh, evo.eye);
    if (tier >= 3) px(ctx, ex, ey + eh - 1, ew, 1, evo.accent);
    px(ctx, outer, ey, 1, 1, '#ffffff');
    if (tier >= 4) {
      px(ctx, inner, ey, 1, 1, evo.body);
      px(ctx, outer, ey - 1, ew - 1, 1, evo.eye);
    }
  });

  // Rosy cheeks and a small mouth
  px(ctx, e1x - 2, ey + eh, 2, 1, '#ff7aa8cc');
  px(ctx, e2x + ew, ey + eh, 2, 1, '#ff7aa8cc');
  px(ctx, cx - 1 + eyeOffset, ey + eh, 2, 1, evo.eye);

  // Crystal Shield ring
  if (state.shieldTimer > 0) {
    // Aegis: a faceted amber shell with four gems turning around it
    const r = Math.round(bw * 0.5) + 5;
    const my = top + Math.round(bh * 0.5);
    const spin = Math.floor(time * 10);
    for (let i = 0; i < 24; i++) {
      if ((i + spin) % 3 === 0) continue;
      const a = (i / 24) * Math.PI * 2;
      px(ctx, Math.round(cx + Math.cos(a) * r), Math.round(my + Math.sin(a) * (r - 2)), 2, 2, i % 2 ? '#ffd452' : '#fff5cc');
    }
    for (let i = 0; i < 4; i++) {
      const a = time * 3 + (i * Math.PI) / 2;
      const gx = Math.round(cx + Math.cos(a) * (r + 2));
      const gy = Math.round(my + Math.sin(a) * 4);
      px(ctx, gx - 1, gy - 2, 3, 4, '#ffcf6b');
      px(ctx, gx, gy - 2, 1, 2, '#ffffff');
    }
  }

  ctx.restore();
}

// Vex, the rival who always takes the element opposite Pipo's. Dressed from the same element
// kit as Pipo, over a darker body with sharp rival eyes.
function drawVex(ctx, x, y, w, h, vexForm, opts, time) {
  const cx = Math.round(x + w / 2);
  const bottom = Math.round(y + h);
  const sx = (opts && opts.squashX) || 1;
  const sy = (opts && opts.squashY) || 1;
  const bw = Math.round(w * sx);
  const bh = Math.round(h * sy);
  const left = Math.round(cx - bw / 2);
  const top = Math.round(bottom - bh);
  const phase = (opts && opts.phase) || 1;
  const facing = (opts && opts.facing) || -1;
  const visual = vexForm.visual || 'shadow';
  const isHolyVex = visual === 'holy';
  const g = { cx, left, right: left + bw, top, bottom, bw, bh };
  // The fight's later phases push the element harder
  const kitTier = Math.min(5, Math.max(1, vexForm.tier || 1) + (phase - 1));

  ctx.save();
  if (opts && opts.flash > 0) {
    ctx.filter = 'brightness(2.4)';
  }

  // Telegraph charge warning ring before signature opposite-element attack!
  if (opts && opts.telegraph > 0) {
    const pulse = 3 + Math.round(Math.sin(time * 28) * 2);
    ctx.strokeStyle = isHolyVex ? '#ffe570' : vexForm.accent;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(left - pulse, top - pulse, bw + pulse * 2, bh + pulse * 2);
  }

  drawElementBack(ctx, visual, g, kitTier, time);

  // The same body his element gives Pipo, in Vex's darker colours
  const outline = isHolyVex ? '#4a3310' : '#08040d';
  const mask = drawBody(ctx, visual, left, top, bw, bh, {
    body: vexForm.body, shade: vexForm.shade, hi: vexForm.hi, glow: vexForm.accent,
  }, time, facing >= 0 ? 1 : -1, kitTier);
  ctx.save();
  clipToBody(ctx, mask, left, top, bw, bh);
  drawElementMark(ctx, visual, g, kitTier, time);
  ctx.restore();
  drawElementFront(ctx, visual, g, kitTier, time, { accent: vexForm.accent });

  // Rival eyes (noble dawn eyes for Holy Vex, sharp rival eyes for others!)
  const ey = top + Math.round(bh * buildOf(visual).face) - 1;
  const dir = facing >= 0 ? 1 : -1;
  const e1x = cx - 5 + dir * 2;
  const e2x = cx + 2 + dir * 2;
  // Slanted brows
  px(ctx, e1x, ey - 2, 2, 1, outline);
  px(ctx, e1x + 1, ey - 1, 3, 1, outline);
  px(ctx, e2x + 1, ey - 2, 2, 1, outline);
  px(ctx, e2x - 1, ey - 1, 3, 1, outline);
  px(ctx, e1x, ey, 3, 3, vexForm.eye);
  px(ctx, e2x, ey, 3, 3, vexForm.eye);
  px(ctx, e1x + 1, ey + 1, 1, 1, isHolyVex ? '#7cf7ff' : '#ff2a55');
  px(ctx, e2x + 1, ey + 1, 1, 1, isHolyVex ? '#7cf7ff' : '#ff2a55');

  // Phase 3 cosmic core crack
  if (phase >= 3) {
    px(ctx, cx - 2, top + Math.floor(bh * 0.65), 4, 3, '#ffd452');
    px(ctx, cx - 1, top + Math.floor(bh * 0.65) + 1, 2, 1, '#ffffff');
  }

  ctx.restore();
}

function drawEntity(ctx, ent, time) {
  const x = Math.round(ent.x);
  const y = Math.round(ent.y);

  if (ent.type === 'dew') {
    const bob = Math.round(Math.sin(time * 5 + ent.x * 0.1) * 2);
    px(ctx, x + 4, y + 2 + bob, 2, 2, '#d8fcff');
    px(ctx, x + 3, y + 4 + bob, 4, 4, '#4de8ff');
    px(ctx, x + 4, y + 8 + bob, 2, 1, '#1ba3cc');
    return;
  }

  if (ent.type === 'shard') {
    const bob = Math.round(Math.sin(time * 4 + ent.x * 0.08) * 2.5);
    // Soft halo behind Aether Shard so it shines clearly on mobile
    px(ctx, x + 2, y + 1 + bob, 8, 10, '#c57dff38');
    px(ctx, x + 5, y + 0 + bob, 2, 12, '#c57dff');
    px(ctx, x + 3, y + 3 + bob, 6, 6, '#e2b8ff');
    px(ctx, x + 5, y + 2 + bob, 2, 4, '#ffffff');
    if (Math.floor(time * 6 + ent.x) % 2 === 0) {
      px(ctx, x + 1, y + 2 + bob, 1, 1, '#ffffff');
      px(ctx, x + 10, y + 8 + bob, 1, 1, '#4de8ff');
    }
    return;
  }

  if (ent.type === 'berry') {
    const bob = Math.round(Math.sin(time * 4 + ent.y) * 1.5);
    px(ctx, x + 4, y + 2 + bob, 4, 2, '#4be88c');
    px(ctx, x + 3, y + 4 + bob, 6, 6, '#ff4d73');
    px(ctx, x + 4, y + 5 + bob, 2, 2, '#ffd1dc');
    return;
  }

  if (ent.type === 'relic') {
    const bob = Math.round(Math.sin(time * 4.5) * 2);
    px(ctx, x + 2, y + 2 + bob, 10, 10, '#ffd45255');
    px(ctx, x + 4, y + 3 + bob, 6, 8, '#ffd452');
    px(ctx, x + 6, y + 5 + bob, 2, 4, '#ffffff');
    px(ctx, x + 3, y + 6 + bob, 8, 2, '#ff9f1c');
    return;
  }

  if (ent.type === 'crate') {
    px(ctx, x, y, ent.w, ent.h, '#4a3222');
    px(ctx, x + 1, y + 1, ent.w - 2, ent.h - 2, '#8c6142');
    px(ctx, x + 2, y + 2, ent.w - 4, ent.h - 4, '#a67653');
    px(ctx, x + 2, y + 2, ent.w - 4, 2, '#c9976f');
    // Cross brace
    px(ctx, x + 3, y + 6, ent.w - 6, 2, '#5c3d29');
    px(ctx, x + 6, y + 3, 2, ent.h - 6, '#5c3d29');
    return;
  }

  if (ent.type === 'plate') {
    const col = ent.locked ? '#4be88c' : ent.channel === 'a' ? '#4de8ff' : '#ffd452';
    px(ctx, x, y + 12, ent.w, 4, '#2a334d');
    px(ctx, x + 2, y + (ent.pressed || ent.locked ? 11 : 8), ent.w - 4, ent.pressed || ent.locked ? 2 : 4, col);
    if (ent.locked) {
      px(ctx, x + 5, y + 9, 6, 2, '#ffffff');
    }
    return;
  }

  if (ent.type === 'checkpoint') {
    const lit = !!ent.active;
    px(ctx, x + 5, y + 12, 6, 4, '#36415e');
    px(ctx, x + 7, y + 4, 2, 8, '#6e82b5');
    const bob = lit ? Math.round(Math.sin(time * 5) * 1.5) : 0;
    if (lit) px(ctx, x + 3, y - 2 + bob, 10, 10, '#4be88c44');
    px(ctx, x + 5, y + bob, 6, 6, lit ? '#4be88c' : '#6c7a9c');
    px(ctx, x + 7, y + 2 + bob, 2, 2, lit ? '#ffffff' : '#9eb0d6');
    return;
  }

  if (ent.type === 'switch') {
    const col = ent.channel === 'a' ? '#4de8ff' : '#ffd452';
    px(ctx, x + 2, y + 12, 12, 4, '#36415e');
    px(ctx, x + 6, y + 4, 4, 8, ent.active ? col : '#7582a3');
    px(ctx, x + 5, y + 2, 6, 4, ent.active ? '#ffffff' : col);
    return;
  }

  if (ent.type === 'conduit') {
    // Tesla Volt Conduit Pylon
    px(ctx, x + 3, y + 12, 10, 4, '#2e3a59');
    px(ctx, x + 5, y + 4, 6, 8, '#536899');
    const glow = ent.active ? '#ffe14d' : '#4de8ff66';
    px(ctx, x + 4, y, 8, 5, glow);
    if (ent.active) {
      const spark = Math.floor(time * 16) % 2;
      px(ctx, x + 2 + spark * 2, y - 2, 2, 2, '#ffffff');
      px(ctx, x + 11 - spark * 2, y + 1, 2, 2, '#4de8ff');
    }
    return;
  }

  if (ent.type === 'altar') {
    // Glowing Primordial Evolution Altar with radiant pillar & floating chevron!
    px(ctx, x + 6, y - 8, 12, 34, '#4de8ff1c');
    px(ctx, x + 1, y + 22, 22, 6, '#3c4970');
    px(ctx, x + 4, y + 16, 16, 6, '#586ba3');
    const bob = Math.round(Math.sin(time * 4) * 2);
    px(ctx, x + 6, y + 2 + bob, 12, 12, '#4de8ff44');
    px(ctx, x + 9, y + 5 + bob, 6, 6, '#ffd452');
    px(ctx, x + 11, y + 7 + bob, 2, 2, '#ffffff');
    // Floating indicator chevron above altar
    px(ctx, x + 9, y - 6 - bob, 6, 2, '#ffd452');
    px(ctx, x + 11, y - 4 - bob, 2, 2, '#fff5cc');
    return;
  }

  if (ent.type === 'portal') {
    const locked = !ent.open;
    const col = locked ? '#6b5378' : '#4de8ff';
    const inner = locked ? '#251a30' : '#c57dff';
    if (!locked) px(ctx, x, y - 2, 24, 30, '#4de8ff24');
    px(ctx, x + 2, y, 20, 28, '#283354');
    px(ctx, x + 4, y + 2, 16, 24, col);
    px(ctx, x + 6, y + 4, 12, 20, inner);
    if (!locked) {
      const swirl = Math.round(Math.sin(time * 8) * 3);
      px(ctx, x + 10 + swirl, y + 10, 4, 8, '#ffffff');
      const arrowBob = Math.round(Math.sin(time * 5) * 2);
      px(ctx, x + 9, y - 8 + arrowBob, 6, 2, '#4de8ff');
      px(ctx, x + 11, y - 6 + arrowBob, 2, 2, '#ffffff');
    }
    return;
  }

  if (ent.type === 'moving_platform') {
    px(ctx, x, y, ent.w, ent.h, '#42578a');
    px(ctx, x, y, ent.w, 3, '#7ceeff');
    px(ctx, x + 2, y + ent.h - 2, ent.w - 4, 2, '#1f2b47');
    return;
  }

  if (ent.type === 'updraft') {
    // Shimmering Sky Thermal Wind Geyser (Cloudspire & Meadows!)
    const h = ent.h || 72;
    px(ctx, x + 2, y, ent.w - 4, h, '#8cf2ff1c');
    // Base breeze grate
    px(ctx, x + 1, y + h - 4, ent.w - 2, 4, '#5e78ab');
    px(ctx, x + 3, y + h - 5, ent.w - 6, 2, '#b8ffea');
    // Rising animated wind ribbons!
    for (let i = 0; i < 4; i++) {
      const prog = ((time * 58 + i * (h / 4)) % h);
      const ry = Math.round(y + h - prog);
      const sway = Math.round(Math.sin(time * 6 + i * 2) * 3);
      px(ctx, x + 5 + sway, ry, 2, 7, i % 2 === 0 ? '#ffffffaa' : '#8cf2ffbb');
      px(ctx, x + ent.w - 7 - sway, ry + 3, 2, 5, '#b8ffeaaa');
    }
    return;
  }

  if (ent.type === 'warp_pad') {
    // Ancient Runic / Crystal Teleport Pad (Whispering Ruins & Crystal Caverns!)
    const col = ent.color || '#4de8ff';
    const bob = Math.round(Math.sin(time * 6 + ent.x) * 2);
    px(ctx, x + 1, y + 12, 14, 4, '#2a334d');
    px(ctx, x + 3, y + 10, 10, 2, col);
    px(ctx, x + 3, y + 2, 10, 10, col + '33');
    px(ctx, x + 6, y + 4 + bob, 4, 4, col);
    px(ctx, x + 7, y + 5 + bob, 2, 2, '#ffffff');
    return;
  }

  if (ent.type === 'star_lamp') {
    // Musical Starbloom Lantern Bell (Starbloom Forest!)
    const lit = !!ent.active;
    const sway = Math.round(Math.sin(time * 3 + ent.x * 0.1) * 1.5);
    px(ctx, x + 7, y - 6, 2, 8, '#8d6bd6');
    if (lit) px(ctx, x + 1 + sway, y + 1, 14, 14, '#5effc844');
    px(ctx, x + 4 + sway, y + 2, 8, 3, '#ffd452');
    px(ctx, x + 3 + sway, y + 5, 10, 8, lit ? '#5effc8' : '#ff70c8');
    px(ctx, x + 6 + sway, y + 7, 4, 4, lit ? '#ffffff' : '#ffe8f8');
    return;
  }

  if (ent.type === 'boost_ring') {
    // Golden Sky-Ring / Sunburst Hoop (Meadows & Cloudspire!)
    const pulse = Math.floor(time * 10) % 2;
    px(ctx, x + 2, y, 12, 2, '#ffd452');
    px(ctx, x + 2, y + 14, 12, 2, '#ffd452');
    px(ctx, x, y + 2, 2, 12, '#ffe880');
    px(ctx, x + 14, y + 2, 2, 12, '#ffe880');
    px(ctx, x + 3, y + 3, 10, 10, pulse ? '#ffd45238' : '#4de8ff38');
    px(ctx, x + 6, y + 6, 4, 4, '#ffffff');
    return;
  }

  if (ent.type === 'magma_geyser') {
    // Rhythmic Obsidian Magma Vent (Obsidian Spire!)
    const h = ent.h || 56;
    const baseY = y + h;
    // Volcanic vent rim
    px(ctx, x, baseY - 5, 16, 5, '#3b2438');
    px(ctx, x + 2, baseY - 6, 12, 2, '#ff6e42');
    if (ent.phaseState === 'warn') {
      // Clear bubbling telegraph before eruption!
      const b = Math.floor(time * 18) % 3;
      px(ctx, x + 3, baseY - 10 - b * 2, 3, 3, '#ffe14d');
      px(ctx, x + 10, baseY - 12 + b, 3, 3, '#ff6e42');
      px(ctx, x + 6, baseY - 8 - b, 4, 3, '#ffffff');
    } else if (ent.phaseState === 'erupt') {
      const flick = Math.floor(time * 24) % 2;
      px(ctx, x + 2, y, 12, h - 5, '#ff4238bb');
      px(ctx, x + 4 + flick, y + 2, 8 - flick * 2, h - 7, '#ff9a38');
      px(ctx, x + 6, y + 4, 4, h - 9, '#fff5b8');
    }
    return;
  }

  if (ent.type === 'enemy') {
    drawEnemy(ctx, ent, time);
    return;
  }
}

function drawEnemy(ctx, e, time) {
  const x = Math.round(e.x);
  const y = Math.round(e.y);
  ctx.save();
  if (e.flash > 0) ctx.filter = 'brightness(2.5)';

  if (e.kind === 'slime') {
    const squish = Math.round(Math.sin(time * 7 + e.x * 0.05) * 1.2);
    px(ctx, x + 1, y + 3 - squish, e.w - 2, e.h - 3 + squish, '#1a0b1e');
    px(ctx, x + 2, y + 4 - squish, e.w - 4, e.h - 5 + squish, '#d9386b');
    px(ctx, x + 3, y + 5 - squish, 3, 2, '#ff8cb0');
    px(ctx, x + 4, y + 7, 2, 2, '#ffe066');
    px(ctx, x + 9, y + 7, 2, 2, '#ffe066');
  } else if (e.kind === 'hopper') {
    // Cute bouncy coral-mint frog-blob!
    const stretch = e.vy < -20 ? 2 : e.vy > 20 ? -1 : 0;
    px(ctx, x + 1, y + 2 - stretch, e.w - 2, e.h - 2 + stretch, '#10241e');
    px(ctx, x + 2, y + 3 - stretch, e.w - 4, e.h - 4 + stretch, '#3de39c');
    px(ctx, x + 3, y + 1 - stretch, 3, 3, '#a8ffd8');
    px(ctx, x + e.w - 6, y + 1 - stretch, 3, 3, '#a8ffd8');
    px(ctx, x + 4, y + 2 - stretch, 1, 2, '#10241e');
    px(ctx, x + e.w - 5, y + 2 - stretch, 1, 2, '#10241e');
    px(ctx, x + 3, y + 7, e.w - 6, 3, '#ff8a6b');
  } else if (e.kind === 'beetle') {
    px(ctx, x, y + 2, e.w, e.h - 2, '#1e1633');
    px(ctx, x + 1, y + 3, e.w - 2, e.h - 5, e.spikyTop ? '#732258' : '#5b3cc4');
    px(ctx, x + 3, y + 1, e.w - 6, 3, e.spikyTop ? '#ff5775' : '#78f5ff'); // crystal shell
    if (e.spikyTop) {
      // Sharp crimson dorsal spikes — visually signals: don't head-stomp, use Pulse/Powers!
      px(ctx, x + 3, y - 2, 2, 3, '#ff5775');
      px(ctx, x + 7, y - 3, 2, 4, '#ffd452');
      px(ctx, x + 11, y - 2, 2, 3, '#ff5775');
    }
    px(ctx, x + (e.vx >= 0 ? e.w - 5 : 2), y + 6, 3, 2, '#ff5775');
  } else if (e.kind === 'popper') {
    // Cute stationary pixel spore-blossom!
    const puff = e.shootCd < 0.35 ? 1 : 0;
    px(ctx, x + 3, y + 10, 8, 4, '#245e3d');
    px(ctx, x + 2 - puff, y + 3 - puff, 10 + puff * 2, 8 + puff, '#33123d');
    px(ctx, x + 3 - puff, y + 4 - puff, 8 + puff * 2, 6 + puff, '#e8569c');
    px(ctx, x + 5, y + 2 - puff, 4, 3, '#ffd452');
    px(ctx, x + 4, y + 6, 2, 2, '#ffffff');
    px(ctx, x + 8, y + 6, 2, 2, '#ffffff');
  } else if (e.kind === 'jelly') {
    // Glowing floating electric shock-jelly!
    const pulse = Math.round(Math.sin(time * 9 + e.x) * 1.5);
    px(ctx, x + 1, y + 1, e.w - 2, 8, '#171033');
    px(ctx, x + 2, y + 2, e.w - 4, 6, '#5cf2ff');
    px(ctx, x + 4, y + 3, 4, 2, '#ffffff');
    px(ctx, x + 3, y + 9, 2, 4 + pulse, '#c57dff');
    px(ctx, x + 7, y + 9, 2, 5 - pulse, '#ffd452');
    px(ctx, x + 10, y + 9, 2, 4 + pulse, '#c57dff');
  } else if (e.kind === 'wisp_foe') {
    // Zippy star-ember wisp!
    const flick = Math.floor(time * 14) % 2;
    px(ctx, x + 1, y + 2, e.w - 2, e.h - 3, '#ff577566');
    px(ctx, x + 3, y + 3, e.w - 6, e.h - 5, '#ff7a45');
    px(ctx, x + 5, y + 1 + flick, 4, 4, '#ffd452');
    px(ctx, x + 4, y + 6, 2, 2, '#ffffff');
    px(ctx, x + 8, y + 6, 2, 2, '#ffffff');
  } else if (e.kind === 'bumble') {
    // Cute chubby golden-striped pixel Bumble-Puff (Dewdrop Meadows!)
    const flap = Math.floor(time * 24) % 2;
    px(ctx, x + 3, y - 2 + flap, 4, 3, '#ffffffcc');
    px(ctx, x + 8, y - 2 + (1 - flap), 4, 3, '#ffffffcc');
    px(ctx, x + 1, y + 2, 12, 10, '#1f160d');
    px(ctx, x + 2, y + 3, 10, 8, '#ffd447');
    px(ctx, x + 5, y + 3, 2, 8, '#2b1e10');
    px(ctx, x + 9, y + 3, 2, 8, '#2b1e10');
    const eyeX = e.vx >= 0 ? x + 10 : x + 3;
    px(ctx, eyeX, y + 5, 2, 2, '#140c08');
    px(ctx, eyeX, y + 5, 1, 1, '#ffffff');
  } else if (e.kind === 'golem_mini') {
    // Cute grumpy ancient Ruin Pebble block-golem (Whispering Ruins!)
    px(ctx, x, y + 1, 16, 13, '#2b243d');
    px(ctx, x + 1, y + 2, 14, 11, '#786e91');
    px(ctx, x + 2, y + 2, 12, 3, '#a89ec4');
    px(ctx, x + 6, y + 3, 4, 3, '#ffd452'); // glowing forehead rune!
    px(ctx, x + 3, y + 8, 3, 2, '#ffd452');
    px(ctx, x + 10, y + 8, 3, 2, '#ffd452');
  } else if (e.kind === 'crystal_crab') {
    // Sparkly cyan-violet Gem Snipper crab-blob (Crystal Caverns!)
    const scut = Math.floor(time * 16) % 2;
    px(ctx, x, y + 5, 16, 8, '#161b3d');
    px(ctx, x + 1, y + 6, 14, 6, '#38b6ff');
    px(ctx, x + 4, y + 2, 8, 5, '#c57dff'); // gem shell
    px(ctx, x + 6, y + 1, 4, 3, '#ffffff');
    px(ctx, x - 1, y + 8 + scut, 3, 3, '#78f5ff');
    px(ctx, x + 14, y + 8 + (1 - scut), 3, 3, '#78f5ff');
    px(ctx, x + 4, y + 8, 2, 2, '#140e29');
    px(ctx, x + 10, y + 8, 2, 2, '#140e29');
  } else if (e.kind === 'moth') {
    // Glowing pastel Starbloom Fairy Moth (Starbloom Forest!)
    const flap = Math.round(Math.sin(time * 16 + e.x) * 3);
    px(ctx, x - 4, y + 2 + flap, 6, 6, '#ff7ec4');
    px(ctx, x - 3, y + 3 + flap, 3, 3, '#5effc8');
    px(ctx, x + 12, y + 2 + flap, 6, 6, '#ff7ec4');
    px(ctx, x + 14, y + 3 + flap, 3, 3, '#5effc8');
    px(ctx, x + 3, y + 3, 8, 8, '#3e1e66');
    px(ctx, x + 4, y + 5, 2, 2, '#ffe14d');
    px(ctx, x + 8, y + 5, 2, 2, '#ffe14d');
  } else if (e.kind === 'bat' || e.kind === 'drone') {
    const flap = Math.round(Math.sin(time * 14 + e.x) * 3);
    const bodyCol = e.kind === 'drone' ? '#c99334' : '#732982';
    px(ctx, x - 4, y + 3 + flap, 5, 3, bodyCol);
    px(ctx, x + e.w - 1, y + 3 + flap, 5, 3, bodyCol);
    px(ctx, x + 2, y + 2, e.w - 4, e.h - 4, bodyCol);
    px(ctx, x + 4, y + 5, 2, 2, '#ff4d73');
    px(ctx, x + e.w - 6, y + 5, 2, 2, '#ff4d73');
  }

  // Mini HP bar if damaged
  if (e.hp < e.maxHp) {
    px(ctx, x, y - 4, e.w, 2, '#1a0b16');
    px(ctx, x, y - 4, Math.max(1, Math.round((e.hp / e.maxHp) * e.w)), 2, '#ff4d73');
  }
  ctx.restore();
}

// Draws adorable bespoke pixel-art Area Guardian Bosses!
function drawGuardian(ctx, x, y, w, h, kind, state, time) {
  const cx = Math.round(x + w / 2);
  const rx = Math.round(x);
  const ry = Math.round(y);
  ctx.save();
  if (state.flash > 0) ctx.filter = 'brightness(2.4)';

  // Telegraph aura ring before signature attack!
  if (state.telegraph > 0) {
    const glowCol = kind === 'queen_buzzy' ? '#ffd44777' : kind === 'king_clack' ? '#78f5ff77' : '#ff7ec477';
    px(ctx, rx - 4, ry - 4, w + 8, h + 8, glowCol);
  }

  if (kind === 'queen_buzzy') {
    // Adorable giant crowned Meadow Bumble-Queen!
    const flap = Math.floor(time * 24) % 2;
    px(ctx, rx + 2, ry - 6 + flap * 2, 9, 6, '#ffffffdd');
    px(ctx, rx + w - 11, ry - 6 + (1 - flap) * 2, 9, 6, '#ffffffdd');
    // Body
    px(ctx, rx + 1, ry + 2, w - 2, h - 3, '#1f160d');
    px(ctx, rx + 2, ry + 3, w - 4, h - 5, '#ffd447');
    px(ctx, rx + 4, ry + 4, w - 8, 3, '#fff5b8');
    // Cute dark stripes
    px(ctx, rx + 8, ry + 3, 3, h - 5, '#2b1e10');
    px(ctx, rx + 15, ry + 3, 3, h - 5, '#2b1e10');
    // Tiny Royal Crown on top!
    px(ctx, cx - 5, ry - 2, 10, 4, '#ffb703');
    px(ctx, cx - 5, ry - 4, 2, 2, '#fff5b8');
    px(ctx, cx - 1, ry - 5, 2, 3, '#ff5775');
    px(ctx, cx + 3, ry - 4, 2, 2, '#fff5b8');
    // Rosy cheeks & cute eyes
    const ex = state.facing < 0 ? rx + 4 : rx + w - 11;
    px(ctx, ex, ry + 9, 2, 3, '#140c08');
    px(ctx, ex + 5, ry + 9, 2, 3, '#140c08');
    px(ctx, ex, ry + 9, 1, 1, '#ffffff');
    px(ctx, ex + 5, ry + 9, 1, 1, '#ffffff');
    px(ctx, ex - 1, ry + 13, 2, 1, '#ff7aa0');
    px(ctx, ex + 6, ry + 13, 2, 1, '#ff7aa0');
  } else if (kind === 'king_clack') {
    // Giant sparkling Crystal Geode Crab-King!
    const scut = Math.floor(time * 14) % 2;
    // Giant snapping crystal claws
    px(ctx, rx - 5, ry + 8 + scut * 2, 7, 7, '#5cc8ff');
    px(ctx, rx - 4, ry + 6 + scut * 2, 4, 3, '#ffffff');
    px(ctx, rx + w - 2, ry + 8 + (1 - scut) * 2, 7, 7, '#5cc8ff');
    px(ctx, rx + w, ry + 6 + (1 - scut) * 2, 4, 3, '#ffffff');
    // Shell & Geode Crystal Crown
    px(ctx, rx + 1, ry + 5, w - 2, h - 6, '#14193d');
    px(ctx, rx + 2, ry + 6, w - 4, h - 8, '#38b6ff');
    px(ctx, rx + 5, ry + 1, w - 10, 7, '#9f5cff');
    px(ctx, cx - 5, ry - 3, 10, 5, '#c57dff');
    px(ctx, cx - 2, ry - 6, 4, 5, '#78f5ff');
    px(ctx, cx - 1, ry - 5, 2, 2, '#ffffff');
    // Eyes
    px(ctx, cx - 6, ry + 10, 3, 3, '#ffd452');
    px(ctx, cx + 3, ry + 10, 3, 3, '#ffd452');
    px(ctx, cx - 5, ry + 11, 1, 2, '#140c29');
    px(ctx, cx + 4, ry + 11, 1, 2, '#140c29');
    // Scuttling legs
    px(ctx, rx + 3, ry + h - 2 + scut, 4, 2, '#2b6cb8');
    px(ctx, rx + w - 7, ry + h - 2 + (1 - scut), 4, 2, '#2b6cb8');
  } else {
    // Ethereal giant pastel Starbloom Moth-Empress (Empress Lumina)!
    const flap = Math.round(Math.sin(time * 14) * 4);
    // Giant glowing pastel wings!
    px(ctx, rx - 10, ry + 1 + flap, 13, 13, '#ff7ec4');
    px(ctx, rx - 8, ry + 3 + flap, 8, 8, '#ffbae4');
    px(ctx, rx - 6, ry + 5 + flap, 4, 4, '#5effc8');
    px(ctx, rx + w - 3, ry + 1 + flap, 13, 13, '#ff7ec4');
    px(ctx, rx + w, ry + 3 + flap, 8, 8, '#ffbae4');
    px(ctx, rx + w + 2, ry + 5 + flap, 4, 4, '#5effc8');
    // Fluffy luminous body
    px(ctx, cx - 6, ry + 2, 12, h - 4, '#3e1e66');
    px(ctx, cx - 5, ry + 3, 10, h - 6, '#7038a8');
    // Glowing lantern antennae!
    px(ctx, cx - 4, ry - 4, 2, 6, '#ffd452');
    px(ctx, cx + 2, ry - 4, 2, 6, '#ffd452');
    px(ctx, cx - 5, ry - 6, 4, 3, '#5effc8');
    px(ctx, cx + 1, ry - 6, 4, 3, '#5effc8');
    // Sweet glowing eyes
    px(ctx, cx - 4, ry + 8, 3, 3, '#ffe14d');
    px(ctx, cx + 1, ry + 8, 3, 3, '#ffe14d');
    px(ctx, cx - 3, ry + 8, 1, 1, '#ffffff');
    px(ctx, cx + 2, ry + 8, 1, 1, '#ffffff');
  }
  ctx.restore();
}

function drawPortrait(canvas, speaker, evoId, stageIndex) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Subtle pixel backdrop
  ctx.fillStyle = speaker === 'vex' ? '#1c0b24' : speaker === 'elder' ? '#122630' : '#0f1c33';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const t = typeof performance !== 'undefined' ? performance.now() / 1000 : Date.now() / 1000;
  if (speaker === 'pipo') {
    drawPipo(ctx, 10, 14, 28, 24, { evoId, facing: 1, onGround: true, invuln: 0, phaseTimer: 0, dashTimer: 0, shieldTimer: 0 }, t);
  } else if (speaker === 'vex') {
    const vf = getVexForm(evoId, stageIndex);
    drawVex(ctx, 9, 13, 30, 26, vf, { facing: -1, phase: stageIndex >= 5 ? 2 : 1 }, t);
  } else if (speaker === 'queen_buzzy' || speaker === 'king_clack' || speaker === 'empress_lumina') {
    drawGuardian(ctx, 11, 14, 26, 22, speaker, { facing: -1, flash: 0, telegraph: 0 }, t);
  } else {
    // Ancient Primordial Catalyst Spirit
    const bob = Math.round(Math.sin(t * 3) * 2);
    px(ctx, 14, 10 + bob, 20, 24, '#ffd45244');
    px(ctx, 18, 12 + bob, 12, 20, '#ffd452');
    px(ctx, 21, 15 + bob, 6, 10, '#ffffff');
  }
}

// Bespoke cute pixel-art renderer for every elemental projectile & special effect!
function drawProjectile(ctx, pr, time) {
  const x = Math.round(pr.x);
  const y = Math.round(pr.y);
  const w = pr.w;
  const h = pr.h;
  const dir = pr.vx >= 0 ? 1 : -1;
  const k = pr.kind;

  if (k === 'bolt') {
    // Jagged animated golden lightning zigzag!
    const zig = Math.floor(time * 24) % 2;
    px(ctx, x, y + 2 - zig, 4, 2, '#ffe14d');
    px(ctx, x + 3, y + 1 + zig, 4, 2, '#ffffff');
    px(ctx, x + 6, y + 2 - zig, 4, 2, '#4de8ff');
    return;
  }

  if (k === 'ice' || k === 'orbit_ice') {
    if (k === 'orbit_ice') {
      // Spinning pixel snowflake crystal!
      const cx = x + Math.floor(w / 2);
      const cy = y + Math.floor(h / 2);
      px(ctx, cx - 3, cy - 1, 7, 2, '#8cf2ff');
      px(ctx, cx - 1, cy - 3, 2, 7, '#8cf2ff');
      px(ctx, cx - 1, cy - 1, 2, 2, '#ffffff');
      if (Math.floor(time * 12) % 2 === 0) {
        px(ctx, cx - 2, cy - 2, 1, 1, '#ffffff');
        px(ctx, cx + 2, cy + 2, 1, 1, '#ffffff');
      }
    } else {
      // Sharp diamond icicle spear!
      px(ctx, x + (dir > 0 ? 0 : 2), y + 1, w - 2, h - 2, '#5cc8ff');
      px(ctx, x + (dir > 0 ? w - 3 : 0), y + 2, 3, h - 4, '#ffffff');
      px(ctx, x + 2, y + 2, Math.max(2, w - 5), 2, '#e6fcff');
    }
    return;
  }

  if (k === 'water') {
    // Rolling curling pixel ocean wave with white seafoam crest!
    const bob = Math.floor(time * 16) % 2;
    px(ctx, x, y + 4, w, h - 4, '#1888e8');
    px(ctx, x + (dir > 0 ? 2 : 0), y + 2 - bob, w - 2, h - 4, '#38d4ff');
    px(ctx, x + (dir > 0 ? w - 5 : 1), y + 1 - bob, 4, 3, '#ffffff');
    px(ctx, x + 2, y + h - 3, w - 4, 2, '#75ffea');
    return;
  }

  if (k === 'bubble') {
    // Glossy bouncy pixel bubble!
    px(ctx, x + 1, y, w - 2, h, '#28a8ff');
    px(ctx, x, y + 1, w, h - 2, '#28a8ff');
    px(ctx, x + 1, y + 1, w - 2, h - 2, '#6ce8ff');
    px(ctx, x + 2, y + 2, 2, 2, '#ffffff');
    return;
  }

  if (k === 'wind') {
    // Spinning crescent gale boomerang sickle!
    const spin = Math.floor(time * 20) % 2;
    px(ctx, x + 1, y + 1, w - 2, h - 2, '#75f7d8');
    if (spin === 0) {
      px(ctx, x + (dir > 0 ? 4 : 0), y, w - 4, 2, '#ffffff');
      px(ctx, x + (dir > 0 ? 4 : 0), y + h - 2, w - 4, 2, '#ffffff');
    } else {
      px(ctx, x + 2, y, w - 4, 2, '#e6fff8');
      px(ctx, x + 2, y + h - 2, w - 4, 2, '#e6fff8');
    }
    return;
  }

  if (k === 'fire' || k === 'meteor') {
    // Animated blazing pixel fireball / meteor!
    const fl = Math.floor(time * 18) % 2;
    px(ctx, x, y + 1, w, h - 2, '#e83824');
    px(ctx, x + 1, y, w - 2, h, '#ff7033');
    px(ctx, x + 2, y + 2 - fl, Math.max(3, w - 4), Math.max(3, h - 4), '#ffe14d');
    px(ctx, x + 3, y + 2, 2, 2, '#ffffff');
    return;
  }

  if (k === 'petal') {
    // Cute fluttering pink sakura blossom petal!
    const flut = Math.floor(time * 14 + x) % 2;
    px(ctx, x + 1, y + flut, w - 2, h - 2, '#ff7ec4');
    px(ctx, x + 2, y + 1 + flut, Math.max(2, w - 4), Math.max(2, h - 4), '#ffe6f7');
    px(ctx, x + Math.floor(w / 2), y + Math.floor(h / 2), 2, 2, '#ffe14d');
    return;
  }

  if (k === 'star' || k === 'homing') {
    // Twinkling 4-point pixel star!
    const cx = x + Math.floor(w / 2);
    const cy = y + Math.floor(h / 2);
    const col = pr.color || '#c57dff';
    px(ctx, cx - 3, cy - 1, 7, 2, col);
    px(ctx, cx - 1, cy - 3, 2, 7, col);
    px(ctx, cx - 1, cy - 1, 2, 2, '#ffffff');
    return;
  }

  if (k === 'wave') {
    // Erupting faceted seismic granite spire!
    px(ctx, x + 1, y + 3, w - 2, h - 3, '#555d73');
    px(ctx, x + 2, y + 1, w - 4, h - 2, pr.color || '#9fa8ba');
    px(ctx, x + Math.floor(w / 2) - 1, y, 2, 3, '#ffe14d');
    return;
  }

  if (k === 'holy') {
    // Radiant golden winged light-spear!
    px(ctx, x, y + 2, w, 3, '#ffd452');
    px(ctx, x + 2, y + 1, w - 4, 5, '#fff6cc');
    px(ctx, x + (dir > 0 ? w - 3 : 0), y + 2, 3, 3, '#ffffff');
    return;
  }

  if (k === 'shadow' || k === 'shadow_homing') {
    // Spinning dark crimson-violet crescent shadow-scythe!
    const spin = Math.floor(time * 22) % 2;
    px(ctx, x + 1, y + 1, w - 2, h - 2, '#2a094d');
    px(ctx, x + (spin ? 0 : 2), y, w - 2, 3, '#ff2957');
    px(ctx, x + (spin ? 2 : 0), y + h - 3, w - 2, 3, '#c880ff');
    px(ctx, x + Math.floor(w / 2) - 1, y + Math.floor(h / 2) - 1, 2, 2, '#ffe84d');
    return;
  }

  // Fallback
  px(ctx, x, y, w, h, pr.color || '#4de8ff');
  px(ctx, x + 2, y + 1, Math.max(2, w - 4), Math.max(2, h - 2), '#ffffff');
}

// Draws bespoke elemental special effects: Chain Lightning arcs, Sky Sunbeam Pillars, & Hovering Shadow Rifts!
function drawSpecialEffect(ctx, fx, time) {
  if (fx.kind === 'lightning') {
    ctx.save();
    ctx.strokeStyle = '#ffe14d';
    ctx.lineWidth = 2;
    ctx.globalAlpha = Math.max(0, fx.life * 4.5);
    ctx.beginPath();
    ctx.moveTo(Math.round(fx.x1), Math.round(fx.y1));
    const mx = (fx.x1 + fx.x2) / 2 + (Math.floor(time * 40) % 2 === 0 ? 5 : -5);
    const my = (fx.y1 + fx.y2) / 2 - 4;
    ctx.lineTo(Math.round(mx), Math.round(my));
    ctx.lineTo(Math.round(fx.x2), Math.round(fx.y2));
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  } else if (fx.kind === 'pillar') {
    // Radiant golden Holy Smite beam from the sky!
    const alpha = Math.min(1, fx.life * 3.5);
    ctx.save();
    ctx.globalAlpha = alpha;
    const w = Math.max(4, Math.round(fx.w * alpha));
    px(ctx, fx.x - w / 2 - 3, fx.yTop, w + 6, fx.yBot - fx.yTop, '#ffe57055');
    px(ctx, fx.x - w / 2, fx.yTop, w, fx.yBot - fx.yTop, '#ffd452');
    px(ctx, fx.x - Math.max(1, Math.floor(w / 4)), fx.yTop, Math.max(2, Math.floor(w / 2)), fx.yBot - fx.yTop, '#ffffff');
    // Halo burst at impact point
    px(ctx, fx.x - 10, fx.yBot - 4, 20, 4, '#fff6cc');
    ctx.restore();
  } else if (fx.kind === 'rift') {
    // Hovering dark Abyssal Rift portal firing shadow-scythes!
    const rx = Math.round(fx.x);
    const ry = Math.round(fx.y);
    const pulse = Math.round(Math.sin(time * 18) * 2);
    px(ctx, rx - 7 - pulse, ry - 9, 14 + pulse * 2, 18, '#ff295755');
    px(ctx, rx - 5, ry - 7, 10, 14, '#24073d');
    px(ctx, rx - 3, ry - 5, 6, 10, '#ff2957');
    px(ctx, rx - 1, ry - 3, 2, 6, '#ffe84d');
  }
}

export {
  px,
  pipoSize,
  drawBackground,
  drawTile,
  drawPipo,
  drawVex,
  drawGuardian,
  drawEntity,
  drawEnemy,
  drawPortrait,
  drawProjectile,
  drawSpecialEffect,
};
