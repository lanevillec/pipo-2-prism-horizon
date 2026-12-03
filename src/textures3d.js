import * as THREE from 'three';

const cache = new Map();

function makeCanvasTex(key, size, drawFn, repeatX = 1, repeatY = 1) {
  const fullKey = `${key}_${repeatX.toFixed(1)}_${repeatY.toFixed(1)}`;
  if (cache.has(fullKey)) return cache.get(fullKey);

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  cache.set(fullKey, tex);
  return tex;
}

// Seeded PRNG so procedural painterly textures tile seamlessly with zero grid stripes!
function rng(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function tileDraw(ctx, s, x, y, draw) {
  for (let ox = -1; ox <= 1; ox++) {
    for (let oy = -1; oy <= 1; oy++) {
      draw(x + ox * s, y + oy * s);
    }
  }
}

export function getBiomeTopTexture(biomeKey, biome, rx = 1, ry = 1) {
  return makeCanvasTex(`top_v2_${biomeKey}`, 256, (ctx, s) => {
    const r = rng(biomeKey.length * 913 + 77);
    ctx.fillStyle = biome.groundTop;
    ctx.fillRect(0, 0, s, s);

    if (biomeKey === 'sunpetal') {
      // Soft painterly sun-dappled meadow patches (no grid stripes!)
      for (let i = 0; i < 34; i++) {
        const x = r() * s;
        const y = r() * s;
        const rad = 14 + r() * 28;
        const col = r() > 0.45 ? 'rgba(165, 255, 140, 0.22)' : 'rgba(28, 128, 66, 0.16)';
        tileDraw(ctx, s, x, y, (tx, ty) => {
          const g = ctx.createRadialGradient(tx, ty, 2, tx, ty, rad);
          g.addColorStop(0, col);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(tx, ty, rad, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      // Organic curved grass-blade tufts
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      for (let i = 0; i < 42; i++) {
        const x = r() * s;
        const y = r() * s;
        const h = 6 + r() * 7;
        ctx.strokeStyle = r() > 0.5 ? 'rgba(210, 255, 175, 0.35)' : 'rgba(22, 108, 52, 0.28)';
        tileDraw(ctx, s, x, y, (tx, ty) => {
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.quadraticCurveTo(tx - 3, ty - h * 0.6, tx - 5, ty - h);
          ctx.moveTo(tx + 2, ty);
          ctx.quadraticCurveTo(tx + 4, ty - h * 0.5, tx + 6, ty - h * 0.85);
          ctx.stroke();
        });
      }
      // Delicate scattered daisies & clover blossoms
      const fCols = ['#fff9d6', '#ffa6d8', '#ffffff', '#94f5ff'];
      for (let i = 0; i < 14; i++) {
        const x = r() * s;
        const y = r() * s;
        const c = fCols[i % fCols.length];
        tileDraw(ctx, s, x, y, (tx, ty) => {
          ctx.fillStyle = c;
          for (let p = 0; p < 5; p++) {
            const a = (p / 5) * Math.PI * 2;
            ctx.beginPath();
            ctx.arc(tx + Math.cos(a) * 3.2, ty + Math.sin(a) * 3.2, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#ffd452';
          ctx.beginPath();
          ctx.arc(tx, ty, 2.0, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    } else if (biomeKey === 'sunken') {
      // Warm hand-carved sandstone pavers + golden temple runes + soft moss!
      for (let y = 0; y < s; y += 64) {
        for (let x = 0; x < s; x += 64) {
          ctx.fillStyle = (x + y) % 128 === 0 ? 'rgba(255, 240, 200, 0.14)' : 'rgba(54, 40, 74, 0.12)';
          ctx.fillRect(x + 3, y + 3, 58, 58);
          ctx.strokeStyle = 'rgba(64, 48, 76, 0.36)';
          ctx.lineWidth = 3;
          ctx.strokeRect(x + 2, y + 2, 60, 60);
          if ((x + y) % 128 === 0) {
            ctx.strokeStyle = 'rgba(255, 218, 94, 0.55)';
            ctx.lineWidth = 2;
            ctx.strokeRect(x + 14, y + 14, 36, 36);
            ctx.beginPath();
            ctx.arc(x + 32, y + 32, 8, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }
      for (let i = 0; i < 16; i++) {
        const x = r() * s;
        const y = r() * s;
        tileDraw(ctx, s, x, y, (tx, ty) => {
          ctx.fillStyle = 'rgba(84, 212, 128, 0.28)';
          ctx.beginPath();
          ctx.arc(tx, ty, 7 + r() * 8, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    } else if (biomeKey === 'glacier') {
      // Luminous translucent glacier facets + sparkle stars!
      for (let i = 0; i < 18; i++) {
        const x = r() * s;
        const y = r() * s;
        const w = 24 + r() * 34;
        tileDraw(ctx, s, x, y, (tx, ty) => {
          ctx.fillStyle = r() > 0.5 ? 'rgba(255, 255, 255, 0.24)' : 'rgba(42, 130, 212, 0.18)';
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(tx + w, ty + 10);
          ctx.lineTo(tx + w * 0.5, ty + w * 0.8);
          ctx.closePath();
          ctx.fill();
        });
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 10; i++) {
        const x = r() * s;
        const y = r() * s;
        ctx.beginPath();
        ctx.moveTo(x - 16, y - 6);
        ctx.lineTo(x + 18, y + 10);
        ctx.stroke();
      }
    } else if (biomeKey === 'nimbus') {
      // Sunlit cloud-temple marble tiles + golden sun filigree!
      for (let y = 0; y < s; y += 64) {
        for (let x = 0; x < s; x += 64) {
          ctx.strokeStyle = 'rgba(255, 208, 86, 0.55)';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(x + 4, y + 4, 56, 56);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
          ctx.beginPath();
          ctx.arc(x + 32, y + 32, 14, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (biomeKey === 'moonbloom') {
      // Velvety twilight meadow + glowing cyan/gold fairy rings!
      for (let i = 0; i < 24; i++) {
        const x = r() * s;
        const y = r() * s;
        tileDraw(ctx, s, x, y, (tx, ty) => {
          const g = ctx.createRadialGradient(tx, ty, 2, tx, ty, 22);
          g.addColorStop(0, 'rgba(38, 12, 68, 0.28)');
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(tx, ty, 22, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      for (let i = 0; i < 18; i++) {
        const x = r() * s;
        const y = r() * s;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(94, 255, 200, 0.72)' : 'rgba(255, 230, 130, 0.72)';
        ctx.beginPath();
        ctx.arc(x, y, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Prism Citadel / Horizon Summit — geometric royal gold/prism diamond inlays!
      for (let y = 0; y < s; y += 64) {
        for (let x = 0; x < s; x += 64) {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
          ctx.beginPath();
          ctx.moveTo(x + 32, y + 4);
          ctx.lineTo(x + 60, y + 32);
          ctx.lineTo(x + 32, y + 60);
          ctx.lineTo(x + 4, y + 32);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = biomeKey === 'summit' ? 'rgba(120, 245, 255, 0.62)' : 'rgba(255, 212, 82, 0.52)';
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }
      }
    }
  }, rx, ry);
}

export function getBiomeSideTexture(biomeKey, biome, rx = 1, ry = 1) {
  return makeCanvasTex(`side_v2_${biomeKey}`, 256, (ctx, s) => {
    const r = rng(biomeKey.length * 419 + 13);
    // Warm sunlit top-to-shadowed bottom cliff gradient!
    const grad = ctx.createLinearGradient(0, 0, 0, s);
    grad.addColorStop(0, biome.groundSide);
    grad.addColorStop(1, new THREE.Color(biome.groundSide).multiplyScalar(0.72).getStyle());
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);

    // Sculpted rounded river-stones & earthy strata
    for (let y = 0; y < s; y += 42) {
      const off = ((y / 42) % 2) * 32;
      for (let x = -32; x < s + 32; x += 64) {
        ctx.fillStyle = r() > 0.5 ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.14)';
        ctx.beginPath();
        ctx.roundRect(x + off + 4, y + 4, 56, 34, 10);
        ctx.fill();
      }
    }
    if (biomeKey === 'glacier' || biomeKey === 'moonbloom' || biomeKey === 'citadel' || biomeKey === 'summit') {
      ctx.strokeStyle = biome.groundAccent;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 3;
      for (let i = 0; i < 6; i++) {
        const x = (i * 47 + 20) % s;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 16, s * 0.5);
        ctx.lineTo(x - 6, s);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }, rx, ry);
}

export function getWaterfallTexture() {
  return makeCanvasTex('waterfall_foam', 256, (ctx, s) => {
    const g = ctx.createLinearGradient(0, 0, s, 0);
    g.addColorStop(0, '#a8fbff');
    g.addColorStop(0.25, '#4ee8ff');
    g.addColorStop(0.5, '#9cfaff');
    g.addColorStop(0.75, '#4ee8ff');
    g.addColorStop(1, '#a8fbff');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);

    // Sparkling frothy white streaks!
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    for (let i = 0; i < 28; i++) {
      const x = (i * 37 + 11) % s;
      const y = (i * 61 + 7) % s;
      const h = 28 + (i % 4) * 18;
      ctx.beginPath();
      ctx.roundRect(x, y, 7, h, 4);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (let i = 0; i < 20; i++) {
      ctx.beginPath();
      ctx.arc((i * 53) % s, (i * 89) % s, 3.5 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
  }, 1, 2);
}

export function getSpecialBlockTexture(kind) {
  return makeCanvasTex(`spec_v2_${kind}`, 256, (ctx, s) => {
    if (kind === 'crate') {
      ctx.fillStyle = '#cf8c42';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#6e3d12';
      ctx.lineWidth = 16;
      ctx.strokeRect(8, 8, s - 16, s - 16);
      ctx.lineWidth = 5;
      for (let y = 54; y < s - 30; y += 48) {
        ctx.beginPath();
        ctx.moveTo(16, y);
        ctx.lineTo(s - 16, y);
        ctx.stroke();
      }
      ctx.strokeStyle = '#ffe566';
      ctx.fillStyle = 'rgba(255, 224, 102, 0.42)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(s / 2, 44);
      ctx.lineTo(s - 44, s / 2);
      ctx.lineTo(s / 2, s - 44);
      ctx.lineTo(44, s / 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (kind === 'cracked') {
      ctx.fillStyle = '#756664';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#ffb84d';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(28, 12); ctx.lineTo(122, 112); ctx.lineTo(226, 68);
      ctx.moveTo(122, 112); ctx.lineTo(76, 226);
      ctx.moveTo(122, 112); ctx.lineTo(214, 232);
      ctx.stroke();
    } else if (kind === 'crumble') {
      ctx.fillStyle = '#d9a159';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#6b4214';
      ctx.lineWidth = 6;
      for (let x = 0; x < s; x += 42) ctx.strokeRect(x + 2, 4, 38, s - 8);
      ctx.strokeStyle = '#ffe38c';
      ctx.lineWidth = 3;
      ctx.strokeRect(6, 6, s - 12, s - 12);
    } else if (kind === 'phantom') {
      ctx.fillStyle = '#5c26a8';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#e6bdff';
      ctx.lineWidth = 5;
      for (let r = 24; r < 110; r += 26) {
        ctx.beginPath();
        ctx.arc(s / 2, s / 2, r, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (kind === 'hazard') {
      ctx.fillStyle = '#1b85c9';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 5;
      for (let y = 24; y < s; y += 44) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(s * 0.3, y - 16, s * 0.7, y + 16, s, y);
        ctx.stroke();
      }
    }
  });
}

/**
 * Richly Illustrated 2048x512 Painted Storybook Panorama Backdrop for every Biome!
 * Joins smoothly to the 3D terrain & trees like Kirby / Ori / Studio Ghibli concept art.
 */
export function getPaintedPanoramaTexture(biomeKey, biome) {
  const key = `pano_v1_${biomeKey}`;
  if (cache.has(key)) return cache.get(key);

  const W = 2048;
  const H = 512;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const r = rng(biomeKey.length * 1337 + 42);

  // 1. Rich Multi-Stop Painterly Sky Gradient
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0.0, biome.skyTop);
  sky.addColorStop(0.42, biome.skyMid);
  sky.addColorStop(0.76, biome.skyBot);
  sky.addColorStop(1.0, biome.groundTop);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  const isNight = biomeKey === 'glacier' || biomeKey === 'moonbloom' || biomeKey === 'citadel' || biomeKey === 'summit';

  // 2. Radiant Painted Sun / Moon + Diagonal Sunbeams OR Starry Sky + Aurora!
  if (isNight) {
    // Twinkling painted starfield
    for (let i = 0; i < 160; i++) {
      const sx = r() * W;
      const sy = r() * H * 0.55;
      const sr = 0.8 + r() * 2.2;
      ctx.fillStyle = `rgba(255, 255, 255, ${(0.35 + r() * 0.65).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
    // Luminous painted Crescent/Full Moon
    const mx = W * 0.68;
    const my = H * 0.24;
    const mg = ctx.createRadialGradient(mx, my, 10, mx, my, 115);
    mg.addColorStop(0, '#ffffff');
    mg.addColorStop(0.3, biome.groundAccent);
    mg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.arc(mx, my, 115, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5fdff';
    ctx.beginPath();
    ctx.arc(mx, my, 32, 0, Math.PI * 2);
    ctx.fill();

    // Sweeping Painted Aurora Ribbons (Glacier & Moonbloom & Summit!)
    const aurCols = biomeKey === 'citadel'
      ? ['rgba(255, 92, 130, 0.28)', 'rgba(255, 212, 82, 0.2)']
      : ['rgba(94, 255, 200, 0.32)', 'rgba(130, 232, 255, 0.26)', 'rgba(197, 125, 255, 0.24)'];
    aurCols.forEach((col, aIdx) => {
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = 28 + aIdx * 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let x = 0; x <= W; x += 48) {
        const y = H * (0.2 + aIdx * 0.06) + Math.sin(x * 0.006 + aIdx * 1.4) * 34 + Math.cos(x * 0.013) * 14;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    });
  } else {
    // Warm Radiant Storybook Sun + Soft Diagonal God-Rays!
    const sx = W * 0.62;
    const sy = H * 0.25;
    const sg = ctx.createRadialGradient(sx, sy, 12, sx, sy, 170);
    sg.addColorStop(0, '#fffef0');
    sg.addColorStop(0.22, 'rgba(255, 240, 165, 0.85)');
    sg.addColorStop(0.55, 'rgba(255, 224, 150, 0.28)');
    sg.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sx, sy, 170, 0, Math.PI * 2);
    ctx.fill();

    // Diagonal golden sunbeams slanting across the valley!
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const bx = W * (0.22 + i * 0.13);
      const grad = ctx.createLinearGradient(bx, 0, bx - 120, H * 0.9);
      grad.addColorStop(0, 'rgba(255, 248, 200, 0.18)');
      grad.addColorStop(1, 'rgba(255, 248, 200, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + 70, 0);
      ctx.lineTo(bx - 130, H);
      ctx.lineTo(bx - 210, H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 3. Soft Watercolor Painted Cumulus Clouds (fluffy sunlit tops, pastel undersides!)
  const drawPaintedCloud = (cx, cy, sc) => {
    const puffs = [[-36, 6, 26], [-12, -8, 34], [20, -4, 30], [46, 8, 22], [4, 12, 26]];
    ctx.fillStyle = isNight ? 'rgba(170, 200, 255, 0.16)' : 'rgba(255, 255, 255, 0.84)';
    for (const [ox, oy, rad] of puffs) {
      ctx.beginPath();
      ctx.arc(cx + ox * sc, cy + oy * sc, rad * sc, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = isNight ? 'rgba(80, 100, 170, 0.14)' : 'rgba(170, 215, 245, 0.28)';
    ctx.beginPath();
    ctx.ellipse(cx + 4 * sc, cy + 16 * sc, 64 * sc, 13 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  for (let i = 0; i < 14; i++) {
    drawPaintedCloud(i * 155 + r() * 70, H * (0.14 + r() * 0.24), 0.75 + r() * 0.8);
  }

  // 4. Distant Misty Painted Mountain Range (soft atmospheric perspective!)
  const drawMountainLayer = (baseY, amp, colTop, colBot, snowCap = false, jagged = false) => {
    const mg = ctx.createLinearGradient(0, baseY - amp, 0, H);
    mg.addColorStop(0, colTop);
    mg.addColorStop(1, colBot);
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.moveTo(0, H);
    const pts = [];
    for (let x = 0; x <= W; x += 32) {
      const wave = jagged
        ? Math.abs(Math.sin(x * 0.0055 + baseY)) * amp + Math.abs(Math.cos(x * 0.013)) * amp * 0.35
        : (Math.sin(x * 0.0045 + baseY) * 0.5 + 0.5) * amp + Math.sin(x * 0.011) * amp * 0.24;
      const y = baseY - wave;
      pts.push([x, y]);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    if (snowCap) {
      ctx.fillStyle = 'rgba(242, 252, 255, 0.75)';
      for (let i = 1; i < pts.length - 1; i++) {
        const [px, py] = pts[i];
        if (py < pts[i - 1][1] && py < pts[i + 1][1] && py < baseY - amp * 0.58) {
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px + 28, py + 30);
          ctx.lineTo(px + 10, py + 24);
          ctx.lineTo(px, py + 34);
          ctx.lineTo(px - 12, py + 24);
          ctx.lineTo(px - 28, py + 30);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
  };

  if (biomeKey === 'sunpetal') {
    drawMountainLayer(H * 0.64, 110, '#6aa6c9', '#94d6e8', true, true);
    drawMountainLayer(H * 0.74, 68, '#46a875', '#2c7858', false, false);
    drawMountainLayer(H * 0.84, 44, '#3ab868', '#236e45', false, false);
  } else if (biomeKey === 'sunken') {
    drawMountainLayer(H * 0.64, 100, '#6e5c94', '#a87d99', false, true);
    drawMountainLayer(H * 0.76, 62, '#8c7278', '#544663', false, false);
    // Painted distant temple aqueduct arches & silhouettes!
    ctx.fillStyle = '#5c4b6e';
    for (let x = 80; x < W; x += 260) {
      ctx.fillRect(x, H * 0.58, 170, 14);
      for (let p = 0; p < 3; p++) ctx.fillRect(x + 12 + p * 68, H * 0.58, 18, 95);
    }
    drawMountainLayer(H * 0.86, 36, '#528f66', '#2e5e4a', false, false);
  } else if (biomeKey === 'glacier') {
    drawMountainLayer(H * 0.66, 130, '#3a6ba8', '#1b3566', true, true);
    drawMountainLayer(H * 0.78, 72, '#2d5c94', '#17325e', true, true);
    drawMountainLayer(H * 0.87, 38, '#5ebce0', '#2b6da3', false, false);
  } else if (biomeKey === 'nimbus') {
    // Painted sunlit sky-palace spires & giant glowing cloud banks!
    drawMountainLayer(H * 0.78, 55, '#ffe0cc', '#ffd1ba', false, false);
    for (let i = 0; i < 18; i++) {
      drawPaintedCloud(i * 120 + 20, H * (0.76 + r() * 0.14), 1.3 + r() * 0.9);
    }
    // Distant golden sky-spires
    ctx.fillStyle = 'rgba(255, 240, 210, 0.65)';
    for (let x = 160; x < W; x += 380) {
      ctx.beginPath();
      ctx.moveTo(x, H * 0.44);
      ctx.lineTo(x + 22, H * 0.74);
      ctx.lineTo(x - 22, H * 0.74);
      ctx.closePath();
      ctx.fill();
    }
  } else if (biomeKey === 'moonbloom') {
    drawMountainLayer(H * 0.68, 95, '#3b1e6e', '#1e0e40', false, false);
    drawMountainLayer(H * 0.8, 58, '#592478', '#28104a', false, false);
    // Colossal glowing painted twilight mushroom silhouettes!
    for (let x = 60; x < W; x += 150) {
      const mh = 55 + r() * 60;
      const my = H * 0.88 - mh;
      ctx.fillStyle = '#361557';
      ctx.fillRect(x - 7, my + 12, 14, mh + 30);
      ctx.fillStyle = r() > 0.5 ? '#c452b8' : '#4ad6c8';
      ctx.beginPath();
      ctx.arc(x, my + 18, 28 + r() * 18, Math.PI, Math.PI * 2);
      ctx.fill();
    }
  } else {
    drawMountainLayer(H * 0.64, 125, '#4d1936', '#210b1c', false, true);
    drawMountainLayer(H * 0.78, 68, '#6e203e', '#260d21', false, true);
    // Distant Gothic Prism Citadel Spires!
    ctx.fillStyle = '#240c21';
    for (let x = 120; x < W; x += 240) {
      ctx.beginPath();
      ctx.moveTo(x, H * 0.4);
      ctx.lineTo(x + 26, H * 0.85);
      ctx.lineTo(x - 26, H * 0.85);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 5. Lush Painted Foreground Tree-Line & Blossoms along the lower horizon so 3D trees blend seamlessly!
  if (biomeKey === 'sunpetal' || biomeKey === 'sunken' || biomeKey === 'glacier' || biomeKey === 'moonbloom') {
    for (let x = 0; x < W; x += 26) {
      const th = 32 + r() * 44;
      const ty = H * 0.88 - th * 0.4;
      if (biomeKey === 'glacier') {
        ctx.fillStyle = r() > 0.5 ? '#1f5e6e' : '#2a7a85';
        ctx.beginPath();
        ctx.moveTo(x, ty - th * 0.7);
        ctx.lineTo(x + 20, H * 0.96);
        ctx.lineTo(x - 20, H * 0.96);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(235, 252, 255, 0.75)';
        ctx.beginPath();
        ctx.moveTo(x, ty - th * 0.7);
        ctx.lineTo(x + 8, ty - th * 0.35);
        ctx.lineTo(x - 8, ty - th * 0.35);
        ctx.closePath();
        ctx.fill();
      } else {
        const treeCols = biomeKey === 'moonbloom'
          ? ['#6e2b8f', '#8c3ba6', '#3ca69c']
          : ['#2e8f52', '#3aa85e', '#4ec46e', '#287a48'];
        ctx.fillStyle = treeCols[Math.floor(r() * treeCols.length)];
        ctx.beginPath();
        ctx.arc(x, ty, 22 + r() * 16, 0, Math.PI * 2);
        ctx.fill();
        // Tiny painted sunlit highlight & blossoms on painted treetops!
        ctx.fillStyle = biomeKey === 'moonbloom' ? 'rgba(94, 255, 200, 0.5)' : 'rgba(180, 255, 160, 0.32)';
        ctx.beginPath();
        ctx.arc(x - 5, ty - 7, 10 + r() * 6, 0, Math.PI * 2);
        ctx.fill();
        if (biomeKey === 'sunpetal' && r() > 0.62) {
          ctx.fillStyle = r() > 0.5 ? '#ff9cd4' : '#ffe875';
          ctx.beginPath();
          ctx.arc(x + 4, ty - 4, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  // 6. Soft Horizon Mist Veil so the 3D ground fades into the painted panorama like magic!
  const mist = ctx.createLinearGradient(0, H * 0.72, 0, H);
  mist.addColorStop(0, 'rgba(255,255,255,0)');
  mist.addColorStop(0.55, isNight ? 'rgba(60, 40, 110, 0.25)' : 'rgba(220, 248, 255, 0.28)');
  mist.addColorStop(1, biome.groundTop);
  ctx.fillStyle = mist;
  ctx.fillRect(0, H * 0.72, W, H * 0.28);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  cache.set(key, tex);
  return tex;
}

/**
 * Deeper, softly dappled outer biome floor texture so the playable sunlit trail &
 * clearings pop cleanly without clashing tile scales!
 */
export function getOuterGroundTexture(biomeKey, biome, rx = 18, ry = 14) {
  return makeCanvasTex(`outer_v1_${biomeKey}`, 256, (ctx, s) => {
    const r = rng(biomeKey.length * 733 + 19);
    const base = new THREE.Color(biome.groundTop).multiplyScalar(biomeKey === 'sunpetal' ? 0.78 : 0.8);
    ctx.fillStyle = base.getStyle();
    ctx.fillRect(0, 0, s, s);

    // Soft painterly shaded woodland/snow/stone dapples (no competing foreground flowers!)
    for (let i = 0; i < 28; i++) {
      const x = r() * s;
      const y = r() * s;
      const rad = 18 + r() * 36;
      const col = r() > 0.5 ? 'rgba(255, 255, 255, 0.08)' : 'rgba(8, 24, 18, 0.14)';
      tileDraw(ctx, s, x, y, (tx, ty) => {
        const g = ctx.createRadialGradient(tx, ty, 3, tx, ty, rad);
        g.addColorStop(0, col);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(tx, ty, rad, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }, rx, ry);
}
