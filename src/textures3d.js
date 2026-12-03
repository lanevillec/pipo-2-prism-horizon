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
