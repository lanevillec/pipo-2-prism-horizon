import { EVOLUTIONS, getVexForm } from './evolutions.js';

function drawStar(ctx, x, y, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rad = i % 2 === 0 ? r : r * 0.36;
    const px = x + Math.cos(a) * rad;
    const py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawWings(ctx, cx, cy, s, style, col1, col2, pairs = 1) {
  ctx.save();
  for (let p = 0; p < pairs; p++) {
    const yOff = (p - (pairs - 1) * 0.5) * s * 0.22;
    const wScale = 1 - p * 0.14;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(cx + side * s * 0.26, cy + yOff);
      ctx.scale(side * wScale, wScale);
      if (style === 'angel') {
        for (let f = 0; f < 3; f++) {
          ctx.fillStyle = f === 0 ? col1 : col2;
          ctx.beginPath();
          ctx.ellipse(s * (0.26 + f * 0.08), -s * 0.1 + f * s * 0.12, s * (0.28 - f * 0.04), s * 0.1, -0.35 + f * 0.24, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.6)';
          ctx.lineWidth = Math.max(1, s * 0.025);
          ctx.stroke();
        }
      } else {
        // Bat / shadow wing
        ctx.fillStyle = col1;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(s * 0.3, -s * 0.36, s * 0.55, -s * 0.18);
        ctx.quadraticCurveTo(s * 0.42, s * 0.02, s * 0.46, s * 0.18);
        ctx.quadraticCurveTo(s * 0.24, s * 0.08, s * 0.18, s * 0.22);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = col2;
        ctx.lineWidth = Math.max(1.2, s * 0.035);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
  ctx.restore();
}

/**
 * Draws a richly shaded, glossy toy-3D portrait of any Pipo evolution or Opposite-Element Vex!
 */
export function drawBlobAvatar(canvas, form, isVex = false) {
  if (!canvas || !form) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const s = Math.min(w, h);
  const cx = w * 0.5;
  const cy = h * 0.58;
  const branch = isVex ? (form.visual || 'shadow') : (form.branch || 'base');
  const tier = form.tier || 0;

  ctx.clearRect(0, 0, w, h);

  // Rich atmospheric backdrop glow
  const bg = ctx.createRadialGradient(cx, cy * 0.88, s * 0.08, cx, cy, s * 0.65);
  bg.addColorStop(0, form.accent || '#4de8ff');
  bg.addColorStop(0.45, '#19264d');
  bg.addColorStop(1, '#091024');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle background aura ring for Tier 2+
  if (tier >= 2) {
    ctx.strokeStyle = form.accent || '#ffd452';
    ctx.globalAlpha = 0.28 + tier * 0.06;
    ctx.lineWidth = Math.max(1.5, s * 0.028);
    ctx.beginPath();
    ctx.arc(cx, cy - s * 0.03, s * 0.39, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Back wings for Holy, Shadow, Wind T2+, Flame T3+
  if (branch === 'holy') {
    const pairs = tier >= 5 ? 3 : tier >= 3 ? 2 : 1;
    drawWings(ctx, cx, cy - s * 0.02, s * 0.85, 'angel', '#fffef0', '#ffd452', pairs);
  } else if (branch === 'shadow' && tier >= 1) {
    const pairs = tier >= 4 ? 2 : 1;
    drawWings(ctx, cx, cy - s * 0.02, s * 0.85, 'bat', '#2a0947', form.accent || '#ff2e63', pairs);
  } else if (branch === 'wind' && tier >= 2) {
    drawWings(ctx, cx, cy - s * 0.02, s * 0.82, 'angel', '#e6fff8', '#5effd8', 1);
  } else if (branch === 'flame' && tier >= 3) {
    drawWings(ctx, cx, cy - s * 0.02, s * 0.84, 'angel', '#ff7838', '#ffe45c', 1);
  }

  // Astral back ring
  if (branch === 'astral') {
    ctx.save();
    ctx.translate(cx, cy + s * 0.02);
    ctx.rotate(-0.28);
    ctx.strokeStyle = form.accent || '#82f5ff';
    ctx.lineWidth = Math.max(2, s * 0.045);
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.41, s * 0.14, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Cute plush droplet body!
  const rX = s * 0.29;
  const rY = s * 0.26;
  const bodyGrad = ctx.createRadialGradient(cx - rX * 0.32, cy - rY * 0.42, s * 0.04, cx, cy + rY * 0.1, rX * 1.35);
  bodyGrad.addColorStop(0, form.hi || '#ffffff');
  bodyGrad.addColorStop(0.32, form.body || '#4de8ff');
  bodyGrad.addColorStop(1, form.shade || '#155c99');

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx, cy - rY * 1.12);
  ctx.bezierCurveTo(cx + rX * 0.92, cy - rY * 1.02, cx + rX * 1.12, cy + rY * 0.15, cx + rX * 0.95, cy + rY * 0.72);
  ctx.bezierCurveTo(cx + rX * 0.75, cy + rY * 1.12, cx - rX * 0.75, cy + rY * 1.12, cx - rX * 0.95, cy + rY * 0.72);
  ctx.bezierCurveTo(cx - rX * 1.12, cy + rY * 0.15, cx - rX * 0.92, cy - rY * 1.02, cx, cy - rY * 1.12);
  ctx.closePath();
  ctx.fillStyle = bodyGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.42)';
  ctx.lineWidth = Math.max(1.2, s * 0.022);
  ctx.stroke();

  // Candy glossy highlight
  ctx.fillStyle = 'rgba(255,255,255,0.52)';
  ctx.beginPath();
  ctx.ellipse(cx - rX * 0.38, cy - rY * 0.48, rX * 0.24, rY * 0.12, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Element Headgear / Crest!
  const topY = cy - rY * 1.06;
  if (branch === 'base') {
    ctx.fillStyle = form.hi || '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx, topY - s * 0.12);
    ctx.quadraticCurveTo(cx + s * 0.08, topY + s * 0.02, cx, topY + s * 0.04);
    ctx.quadraticCurveTo(cx - s * 0.08, topY + s * 0.02, cx, topY - s * 0.12);
    ctx.fill();
  } else if (branch === 'volt') {
    ctx.fillStyle = form.accent || '#ffe14d';
    for (const [dx, rot, hM] of [[-0.14, -0.4, 0.16], [0, 0, 0.21], [0.14, 0.4, 0.16]]) {
      ctx.save();
      ctx.translate(cx + dx * s, topY + s * 0.02);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.moveTo(0, -hM * s);
      ctx.lineTo(s * 0.06, 0);
      ctx.lineTo(-s * 0.06, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else if (branch === 'terra') {
    // Granite horns + amber center quartz
    ctx.fillStyle = form.shade || '#4b556b';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + side * s * 0.22, topY - s * 0.1);
      ctx.lineTo(cx + side * s * 0.27, topY + s * 0.1);
      ctx.lineTo(cx + side * s * 0.08, topY + s * 0.04);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = form.accent || '#ffb84d';
    ctx.beginPath();
    ctx.moveTo(cx, topY - s * 0.18);
    ctx.lineTo(cx + s * 0.08, topY + s * 0.02);
    ctx.lineTo(cx, topY + s * 0.08);
    ctx.lineTo(cx - s * 0.08, topY + s * 0.02);
    ctx.closePath();
    ctx.fill();
  } else if (branch === 'frost') {
    ctx.fillStyle = '#ffffff';
    for (let i = -2; i <= 2; i++) {
      const hM = 0.17 - Math.abs(i) * 0.03;
      ctx.beginPath();
      ctx.moveTo(cx + i * s * 0.075, topY - hM * s);
      ctx.lineTo(cx + i * s * 0.075 + s * 0.038, topY + s * 0.04);
      ctx.lineTo(cx + i * s * 0.075 - s * 0.038, topY + s * 0.04);
      ctx.closePath();
      ctx.fill();
    }
  } else if (branch === 'bloom') {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.fillStyle = form.hi || '#ffe8f3';
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * s * 0.09, topY - s * 0.03 + Math.sin(a) * s * 0.07, s * 0.065, s * 0.045, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = form.accent || '#ffd452';
    ctx.beginPath();
    ctx.arc(cx, topY - s * 0.03, s * 0.048, 0, Math.PI * 2);
    ctx.fill();
  } else if (branch === 'water') {
    ctx.fillStyle = form.accent || '#6effe8';
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.03, topY - s * 0.16);
    ctx.quadraticCurveTo(cx + s * 0.14, topY - s * 0.08, cx + s * 0.08, topY + s * 0.06);
    ctx.lineTo(cx - s * 0.08, topY + s * 0.05);
    ctx.closePath();
    ctx.fill();
    // Cute bubbles
    ctx.fillStyle = 'rgba(200, 250, 255, 0.85)';
    ctx.beginPath(); ctx.arc(cx + s * 0.34, cy - s * 0.2, s * 0.045, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx - s * 0.33, cy - s * 0.14, s * 0.035, 0, Math.PI * 2); ctx.fill();
  } else if (branch === 'wind') {
    ctx.fillStyle = '#ffffff';
    for (const [dx, dy, rad] of [[-0.09, 0, 0.075], [0, -0.04, 0.09], [0.09, 0, 0.075]]) {
      ctx.beginPath();
      ctx.arc(cx + dx * s, topY + dy * s, rad * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (branch === 'flame') {
    ctx.fillStyle = '#ff5722';
    ctx.beginPath();
    ctx.moveTo(cx, topY - s * 0.21);
    ctx.quadraticCurveTo(cx + s * 0.16, topY - s * 0.04, cx + s * 0.1, topY + s * 0.06);
    ctx.lineTo(cx - s * 0.1, topY + s * 0.06);
    ctx.quadraticCurveTo(cx - s * 0.16, topY - s * 0.04, cx, topY - s * 0.21);
    ctx.fill();
    ctx.fillStyle = '#ffe55c';
    ctx.beginPath();
    ctx.moveTo(cx, topY - s * 0.13);
    ctx.quadraticCurveTo(cx + s * 0.08, topY, cx, topY + s * 0.05);
    ctx.quadraticCurveTo(cx - s * 0.08, topY, cx, topY - s * 0.13);
    ctx.fill();
  } else if (branch === 'holy') {
    ctx.strokeStyle = '#ffe866';
    ctx.lineWidth = Math.max(2.5, s * 0.05);
    ctx.beginPath();
    ctx.ellipse(cx, topY - s * 0.1, s * 0.2, s * 0.065, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (branch === 'shadow') {
    ctx.fillStyle = '#1b062e';
    ctx.strokeStyle = form.accent || '#ff2e63';
    ctx.lineWidth = Math.max(1.2, s * 0.025);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + side * s * 0.1, topY + s * 0.04);
      ctx.quadraticCurveTo(cx + side * s * 0.28, topY - s * 0.04, cx + side * s * 0.24, topY - s * 0.2);
      ctx.quadraticCurveTo(cx + side * s * 0.14, topY - s * 0.08, cx + side * s * 0.18, topY + s * 0.06);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Tier 3-5 Floating Royal Crown!
  if (tier >= 3) {
    const crY = topY - (branch === 'holy' ? s * 0.2 : s * 0.16);
    ctx.fillStyle = branch === 'shadow' ? '#ff3868' : '#ffd452';
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.13, crY + s * 0.06);
    ctx.lineTo(cx - s * 0.15, crY - s * 0.06);
    ctx.lineTo(cx - s * 0.05, crY);
    ctx.lineTo(cx, crY - s * 0.09);
    ctx.lineTo(cx + s * 0.05, crY);
    ctx.lineTo(cx + s * 0.15, crY - s * 0.06);
    ctx.lineTo(cx + s * 0.13, crY + s * 0.06);
    ctx.closePath();
    ctx.fill();
  }

  // Expressive Eyes + Catchlights + Blush/Brows + Mouth!
  const eyeY = cy - rY * 0.05;
  for (const side of [-1, 1]) {
    const ex = cx + side * rX * 0.36;
    ctx.fillStyle = form.eye || '#0e1b33';
    ctx.beginPath();
    ctx.ellipse(ex, eyeY, rX * 0.15, rY * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Catchlights
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - rX * 0.045, eyeY - rY * 0.08, rX * 0.065, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ex + rX * 0.04, eyeY + rY * 0.07, rX * 0.03, 0, Math.PI * 2);
    ctx.fill();

    if (isVex) {
      ctx.strokeStyle = form.shade || '#140821';
      ctx.lineWidth = Math.max(2, s * 0.04);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - side * rX * 0.16, eyeY - rY * 0.18);
      ctx.lineTo(ex + side * rX * 0.18, eyeY - rY * 0.34);
      ctx.stroke();
    } else {
      ctx.fillStyle = branch === 'shadow' ? 'rgba(255, 56, 104, 0.55)' : 'rgba(255, 126, 194, 0.6)';
      ctx.beginPath();
      ctx.ellipse(ex + side * rX * 0.2, eyeY + rY * 0.22, rX * 0.14, rY * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Cute smile or Vex smirk
  ctx.strokeStyle = (isVex || branch === 'shadow') && branch !== 'holy' ? (form.eye || '#ffe866') : '#121d38';
  ctx.lineWidth = Math.max(1.8, s * 0.035);
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (isVex) {
    ctx.moveTo(cx - rX * 0.16, eyeY + rY * 0.34);
    ctx.quadraticCurveTo(cx + rX * 0.04, eyeY + rY * 0.42, cx + rX * 0.22, eyeY + rY * 0.24);
  } else {
    ctx.arc(cx, eyeY + rY * 0.22, rX * 0.16, 0.15 * Math.PI, 0.85 * Math.PI);
  }
  ctx.stroke();

  // Astral front ring + sparkles!
  if (branch === 'astral') {
    ctx.save();
    ctx.translate(cx, cy + s * 0.02);
    ctx.rotate(-0.28);
    ctx.strokeStyle = form.accent || '#82f5ff';
    ctx.lineWidth = Math.max(2, s * 0.045);
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.41, s * 0.14, 0, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
    drawStar(ctx, cx + s * 0.34, cy - s * 0.28, s * 0.075, '#ffffff');
    drawStar(ctx, cx - s * 0.34, cy + s * 0.24, s * 0.06, '#ffd452');
  } else if (tier >= 2) {
    drawStar(ctx, cx + s * 0.34, cy - s * 0.3, s * 0.06, form.accent || '#ffd452');
  }
}

export function drawSpeakerPortrait(canvas, speaker, evoId, stageIndex = 0) {
  if (!canvas) return;
  if (speaker === 'pipo') {
    drawBlobAvatar(canvas, EVOLUTIONS[evoId] || EVOLUTIONS.droplet, false);
    return;
  }
  if (speaker === 'vex') {
    drawBlobAvatar(canvas, getVexForm(evoId, stageIndex), true);
    return;
  }

  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const s = Math.min(w, h);
  const cx = w * 0.5;
  const cy = h * 0.54;
  ctx.clearRect(0, 0, w, h);

  if (speaker === 'elder') {
    const bg = ctx.createRadialGradient(cx, cy, s * 0.06, cx, cy, s * 0.6);
    bg.addColorStop(0, '#ffe875');
    bg.addColorStop(0.5, '#3b2478');
    bg.addColorStop(1, '#0c1026');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    // Floating Prism Crystal!
    ctx.strokeStyle = '#78f5ff';
    ctx.lineWidth = s * 0.035;
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.34, 0, Math.PI * 2);
    ctx.stroke();
    const cg = ctx.createLinearGradient(cx - s * 0.2, cy - s * 0.3, cx + s * 0.2, cy + s * 0.3);
    cg.addColorStop(0, '#ffffff');
    cg.addColorStop(0.45, '#ffd452');
    cg.addColorStop(1, '#ff7ec2');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(cx, cy - s * 0.34);
    ctx.lineTo(cx + s * 0.22, cy);
    ctx.lineTo(cx, cy + s * 0.32);
    ctx.lineTo(cx - s * 0.22, cy);
    ctx.closePath();
    ctx.fill();
    drawStar(ctx, cx, cy, s * 0.14, '#ffffff');
  } else if (speaker === 'queen_buzzy') {
    ctx.fillStyle = '#291c42';
    ctx.fillRect(0, 0, w, h);
    drawWings(ctx, cx, cy - s * 0.08, s * 0.85, 'angel', '#e6faff', '#8cf2ff', 1);
    ctx.fillStyle = '#ffd84a';
    ctx.beginPath();
    ctx.ellipse(cx, cy + s * 0.05, s * 0.31, s * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    // Bumble stripes
    ctx.fillStyle = '#24142e';
    ctx.fillRect(cx - s * 0.28, cy + s * 0.08, s * 0.56, s * 0.07);
    // Crown
    ctx.fillStyle = '#ffe870';
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.14, cy - s * 0.18);
    ctx.lineTo(cx - s * 0.16, cy - s * 0.34);
    ctx.lineTo(cx, cy - s * 0.26);
    ctx.lineTo(cx + s * 0.16, cy - s * 0.34);
    ctx.lineTo(cx + s * 0.14, cy - s * 0.18);
    ctx.closePath();
    ctx.fill();
    // Eyes
    ctx.fillStyle = '#140c24';
    ctx.beginPath(); ctx.arc(cx - s * 0.11, cy - s * 0.02, s * 0.055, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + s * 0.11, cy - s * 0.02, s * 0.055, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(cx - s * 0.125, cy - s * 0.04, s * 0.02, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + s * 0.095, cy - s * 0.04, s * 0.02, 0, Math.PI * 2); ctx.fill();
  } else if (speaker === 'king_clack') {
    ctx.fillStyle = '#10244d';
    ctx.fillRect(0, 0, w, h);
    // Claws
    ctx.fillStyle = '#78f5ff';
    ctx.beginPath(); ctx.arc(cx - s * 0.32, cy + s * 0.02, s * 0.14, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + s * 0.32, cy + s * 0.02, s * 0.14, 0, Math.PI * 2); ctx.fill();
    // Shell
    ctx.fillStyle = '#3cc8ff';
    ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.08, s * 0.32, s * 0.24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd452';
    ctx.beginPath();
    ctx.moveTo(cx, cy - s * 0.34);
    ctx.lineTo(cx + s * 0.14, cy - s * 0.12);
    ctx.lineTo(cx - s * 0.14, cy - s * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0c1836';
    ctx.beginPath(); ctx.arc(cx - s * 0.11, cy + s * 0.02, s * 0.05, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + s * 0.11, cy + s * 0.02, s * 0.05, 0, Math.PI * 2); ctx.fill();
  } else {
    // empress_lumina
    ctx.fillStyle = '#241042';
    ctx.fillRect(0, 0, w, h);
    drawWings(ctx, cx, cy, s * 0.9, 'angel', '#ff78cb', '#5effd8', 2);
    ctx.fillStyle = '#ff9ce6';
    ctx.beginPath(); ctx.ellipse(cx, cy + s * 0.06, s * 0.25, s * 0.24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5effd8';
    ctx.lineWidth = s * 0.04;
    ctx.beginPath(); ctx.ellipse(cx, cy - s * 0.24, s * 0.18, s * 0.06, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#1b0a33';
    ctx.beginPath(); ctx.arc(cx - s * 0.09, cy + s * 0.04, s * 0.048, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + s * 0.09, cy + s * 0.04, s * 0.048, 0, Math.PI * 2); ctx.fill();
  }
}

export function drawVictoryDuo(canvas, evo, vex) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, '#16285c');
  grad.addColorStop(0.5, '#3b2478');
  grad.addColorStop(1, '#5e1f54');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Rainbow Prism Arc
  const cols = ['#ff5e8a', '#ffd452', '#5effb4', '#4de8ff', '#c57dff'];
  cols.forEach((c, i) => {
    ctx.strokeStyle = c;
    ctx.lineWidth = 4;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.95, h * 0.78 - i * 6, Math.PI, Math.PI * 2);
    ctx.stroke();
  });
  ctx.globalAlpha = 1;

  // Draw Pipo on left & Vex on right via temp mini canvases
  const c1 = document.createElement('canvas');
  c1.width = 96; c1.height = 96;
  drawBlobAvatar(c1, evo, false);
  const c2 = document.createElement('canvas');
  c2.width = 96; c2.height = 96;
  drawBlobAvatar(c2, vex, true);

  ctx.save();
  ctx.beginPath(); ctx.arc(w * 0.3, h * 0.56, 38, 0, Math.PI * 2); ctx.clip();
  ctx.drawImage(c1, w * 0.3 - 42, h * 0.56 - 42, 84, 84);
  ctx.restore();

  ctx.save();
  ctx.beginPath(); ctx.arc(w * 0.7, h * 0.56, 38, 0, Math.PI * 2); ctx.clip();
  ctx.drawImage(c2, w * 0.7 - 42, h * 0.56 - 42, 84, 84);
  ctx.restore();

  ctx.strokeStyle = '#ffd452';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(w * 0.3, h * 0.56, 38, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(w * 0.7, h * 0.56, 38, 0, Math.PI * 2); ctx.stroke();
}
