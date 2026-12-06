// Draws the app icons from the game's own pixel art and writes them to public/ as PNGs.
// Phones need PNG icons for a home-screen app (iOS ignores SVG there). Run by hand after
// changing the art:  node scripts/make-icons.mjs
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { drawPipo } from '../src/pixel/pixelArt.js';
import { REALM_ART } from '../src/pixel/palette.js';

const GRID = 32; // the icon is authored on a 32x32 pixel grid and scaled up without smoothing

// --- A tiny stand-in for the 2D canvas: the sprite code only ever fills rectangles ------------
function makeSurface(size) {
  const data = new Float64Array(size * size * 3);
  let alpha = 1;
  let clip = null; // a mask of the pixels drawing is limited to, or null for everywhere
  let path = [];
  const stack = [];
  const parse = (c) => {
    const h = c.replace('#', '');
    const n = (i) => parseInt(h.slice(i, i + 2), 16);
    return [n(0), n(2), n(4), h.length >= 8 ? n(6) / 255 : 1];
  };
  const ctx = {
    fillStyle: '#000000',
    filter: 'none',
    strokeStyle: '#000000',
    lineWidth: 1,
    get globalAlpha() { return alpha; },
    set globalAlpha(v) { alpha = v; },
    save() { stack.push({ alpha, clip }); },
    restore() { if (stack.length) ({ alpha, clip } = stack.pop()); },
    // Clipping, for the marks a form wears on its body: the path is only ever a set of rectangles
    beginPath() { path = []; },
    rect(x, y, w, h) { path.push([x, y, w, h]); },
    clip() {
      const mask = new Uint8Array(size * size);
      for (const [x, y, w, h] of path) {
        for (let yy = Math.max(0, y); yy < Math.min(size, y + h); yy++) {
          for (let xx = Math.max(0, x); xx < Math.min(size, x + w); xx++) {
            if (!clip || clip[yy * size + xx]) mask[yy * size + xx] = 1;
          }
        }
      }
      clip = mask;
    },
    fillRect(x, y, w, h) {
      const [r, g, b, a0] = parse(this.fillStyle);
      const a = a0 * alpha;
      for (let yy = Math.max(0, y); yy < Math.min(size, y + h); yy++) {
        for (let xx = Math.max(0, x); xx < Math.min(size, x + w); xx++) {
          if (clip && !clip[yy * size + xx]) continue;
          const i = (yy * size + xx) * 3;
          data[i] = data[i] * (1 - a) + r * a;
          data[i + 1] = data[i + 1] * (1 - a) + g * a;
          data[i + 2] = data[i + 2] * (1 - a) + b * a;
        }
      }
    },
    clearRect() {}, strokeRect() {}, moveTo() {}, lineTo() {}, stroke() {},
  };
  return { ctx, data };
}

const px = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };

function paintIcon() {
  const { ctx, data } = makeSurface(GRID);
  const b = REALM_ART.sunpetal;

  // Sky in the game's three bands (no dithered seams: at icon size they read as battlements)
  px(ctx, 0, 0, GRID, 9, b.skyTop);
  px(ctx, 0, 9, GRID, 8, b.skyMid);
  px(ctx, 0, 17, GRID, 9, b.skyBot);
  // Sun and a cloud
  px(ctx, 22, 3, 6, 6, '#fff6c955');
  px(ctx, 23, 4, 4, 4, '#fff2b8');
  px(ctx, 23, 4, 2, 1, '#ffffff');
  px(ctx, 3, 5, 8, 2, '#ffffffc8');
  px(ctx, 5, 4, 4, 1, '#ffffffc8');
  // Far hills
  px(ctx, 0, 21, 11, 5, b.hillFar);
  px(ctx, 2, 19, 6, 2, b.hillFar);
  px(ctx, 20, 20, 12, 6, b.hillFar);
  px(ctx, 23, 18, 6, 2, b.hillFar);
  // The island Pipo stands on
  px(ctx, 0, 25, GRID, 2, b.tileTopHi);
  px(ctx, 0, 27, GRID, 2, b.tileTop);
  px(ctx, 0, 29, GRID, 3, b.tileMain);
  for (let x = 1; x < GRID; x += 5) px(ctx, x, 30, 2, 1, b.tileDark);
  for (let x = 3; x < GRID; x += 7) px(ctx, x, 26, 1, 1, '#ffffff');

  // Pipo, in the base Droplet form, at the larger body size
  drawPipo(ctx, 6, 9, 20, 17, {
    evoId: 'droplet', facing: 1, squashX: 1, squashY: 1, onGround: true,
    invuln: 0, flash: 0, dashTimer: 0, phaseTimer: 0, shieldTimer: 0,
  }, 0.4);

  // A prism shard glinting beside him: the thing the whole game is about collecting
  px(ctx, 27, 13, 1, 5, '#e6a8ff');
  px(ctx, 26, 14, 3, 3, '#c880ff');
  px(ctx, 27, 14, 1, 2, '#ffffff');
  return data;
}

// --- PNG writer ------------------------------------------------------------------------------
const CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, body) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(body.length, 0);
  head.write(type, 4, 'ascii');
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), body])), 0);
  return Buffer.concat([head, body, tail]);
}
function writePng(file, grid, size) {
  const raw = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) {
    const row = y * (size * 3 + 1);
    const gy = Math.min(GRID - 1, Math.floor((y * GRID) / size));
    for (let x = 0; x < size; x++) {
      const gx = Math.min(GRID - 1, Math.floor((x * GRID) / size));
      const s = (gy * GRID + gx) * 3;
      raw[row + 1 + x * 3] = Math.round(grid[s]);
      raw[row + 2 + x * 3] = Math.round(grid[s + 1]);
      raw[row + 3 + x * 3] = Math.round(grid[s + 2]);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: RGB (opaque, as iOS wants for home-screen icons)
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
  fs.writeFileSync(file, png);
  console.log(`${path.basename(file)}  ${size}x${size}  ${png.length} bytes`);
}

const grid = paintIcon();
const out = path.resolve('public');
writePng(path.join(out, 'icon-192.png'), grid, 192);
writePng(path.join(out, 'icon-512.png'), grid, 512);
writePng(path.join(out, 'apple-touch-icon.png'), grid, 180);
