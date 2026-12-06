import { px, pipoSize, drawPipo, drawVex, drawPortrait } from './pixel/pixelArt.js';

// HUD avatars, dialogue portraits and the victory card. Everything is drawn at its native pixel
// size on a scratch canvas and then enlarged by a whole number, so UI art matches the game art.

const scratch = document.createElement('canvas');
const sctx = scratch.getContext('2d');

function begin(w, h) {
  scratch.width = w;
  scratch.height = h;
  sctx.imageSmoothingEnabled = false;
  sctx.clearRect(0, 0, w, h);
  return sctx;
}

function blit(canvas, w, h, sx = 0, sy = 0) {
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const scale = Math.max(1, Math.floor(Math.min(canvas.width / w, canvas.height / h)));
  const dx = Math.floor((canvas.width - w * scale) / 2);
  const dy = Math.floor((canvas.height - h * scale) / 2);
  ctx.drawImage(scratch, sx, sy, w, h, dx, dy, w * scale, h * scale);
}

const now = () => performance.now() / 1000;
const PIPO_STATE = { facing: 1, onGround: true, invuln: 0, phaseTimer: 0, dashTimer: 0, shieldTimer: 0, squashX: 1, squashY: 1 };

export function drawBlobAvatar(canvas, form, isVex = false) {
  if (!canvas || !form) return;
  // Drawn on a 48px tile so wings, crowns and auras have room. Small canvases (the HUD) show
  // the middle of it; larger ones show all of it.
  const S = 48;
  const ctx = begin(S, S);
  const t = now();
  if (isVex) {
    drawVex(ctx, 15, 24, 18, 16, form, { facing: -1, phase: 1, squashX: 1, squashY: 1 }, t);
  } else {
    const [w, h] = pipoSize(form.tier, form.branch);
    drawPipo(ctx, 24 - w / 2, 40 - h, w, h, { ...PIPO_STATE, evoId: form.id, partner: form.partner }, t);
  }
  if (canvas.width < S * 2) blit(canvas, 32, 32, 8, 12);
  else blit(canvas, S, S);
}

export function drawSpeakerPortrait(canvas, speaker, evoId, stageIndex = 0) {
  if (!canvas) return;
  const S = 48;
  begin(S, S);
  drawPortrait(scratch, speaker, evoId, stageIndex);
  blit(canvas, S, S);
}

export function drawVictoryDuo(canvas, evo, vex) {
  if (!canvas) return;
  const W = 130;
  const H = 55;
  const ctx = begin(W, H);
  const t = now();
  // Ground line and a few sparkles
  px(ctx, 14, 44, W - 28, 2, '#7c95cc');
  px(ctx, 14, 46, W - 28, 1, '#2a334d');
  const sparks = [[22, 12], [48, 6], [66, 16], [84, 5], [108, 13], [62, 30]];
  sparks.forEach(([x, y], i) => {
    const on = Math.sin(t * 3 + i * 1.9) > 0;
    px(ctx, x, y, on ? 2 : 1, on ? 2 : 1, i % 2 ? '#ffd452' : '#ffffff');
  });
  const [pw, ph] = pipoSize(evo.tier, evo.branch);
  drawPipo(ctx, 42 - pw / 2, 44 - ph, pw, ph, { ...PIPO_STATE, evoId: evo.id, partner: evo.partner }, t);
  if (vex) drawVex(ctx, 78, 28, 18, 16, vex, { facing: -1, phase: 1, squashX: 1, squashY: 1 }, t);
  // A little heart between the two rivals
  px(ctx, 61, 24, 2, 2, '#ff5775');
  px(ctx, 65, 24, 2, 2, '#ff5775');
  px(ctx, 61, 26, 6, 2, '#ff5775');
  px(ctx, 63, 28, 2, 2, '#ff5775');
  blit(canvas, W, H);
}
