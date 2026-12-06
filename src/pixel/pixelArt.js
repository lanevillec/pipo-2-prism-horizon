// Pixel-art drawing routines carried over from Pipo: Primordial Evolution.
// Everything is drawn with 1px-aligned filled rectangles on a 2D canvas, on a 16px tile grid.
import { EVOLUTIONS, ELEMENTS, getVexForm } from '../evolutions.js';
import { bodySize, hoverOf, buildOf, drawBody, clipToBody, drawAuraRing } from './blobBody.js';
import { drawElementBack, drawElementMark, drawElementFront } from './elementArt.js';

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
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
    px(ctx, x + 1, y + 3, e.w - 2, e.h - 5, '#5b3cc4');
    px(ctx, x + 3, y + 1, e.w - 6, 3, '#78f5ff'); // crystal shell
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
  } else if (e.kind === 'drone') {
    const flap = Math.round(Math.sin(time * 14 + e.x) * 3);
    const bodyCol = '#c99334';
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

export {
  px,
  pipoSize,
  drawPipo,
  drawVex,
  drawGuardian,
  drawEntity,
  drawEnemy,
  drawPortrait,
};
