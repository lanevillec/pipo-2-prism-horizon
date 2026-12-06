// Dev tool: a fingerprint of how the game plays, for proving that a refactor changed nothing.
//
// For each stage it seeds the random numbers, picks an evolved form, and plays a fixed script
// of stick movements and button presses for a few hundred frames from three places along the
// stage, with the real physics, enemies, powers and bosses. Everything that happens is folded
// into one number per stage. Same code, same numbers: record them before a refactor, compare
// after (see docs/testing.md). Any intended change to movement, levels, enemies or powers
// changes the numbers, so this is for refactors only.
//   const t = await import('/src/dev/trace.js'); t.traceAll(window.__PIPO2_GAME__)
// It reloads stages and stubs the save, so reload the page afterwards.
import { LEVELS } from '../levels/index.js';
import { EVOLUTIONS } from '../evolutions.js';

/** A small seeded generator (mulberry32). */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const EVO_IDS = Object.keys(EVOLUTIONS);

export function traceStage(game, index, frames = 360) {
  const g = game;
  const lvl = LEVELS[index];
  const realRandom = Math.random;
  Math.random = seeded(1000 + index);
  const press = seeded(77 + index);
  let hash = 0x811c9dc5;
  const fold = (v) => {
    hash ^= Math.round(v * 1000) | 0;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  };

  try {
    g.progress = g._createFreshProgress();
    g.progress.evoId = EVO_IDS[(index * 5 + 3) % EVO_IDS.length];
    g.progress.level = 40;
    g.time = 0;
    g._rebuildPlayerRig();
    g.loadStage(index, false);
    const input = g.input;
    const p = g.player;
    const ground = lvl.blocks.filter((b) => b.kind === 'island' || b.kind === 'ice');
    const endX = Math.max(...lvl.blocks.map((b) => b.x + b.w / 2));

    for (const part of [0, 0.4, 0.75]) {
      if (part > 0) {
        // Drop in on the ground nearest this far along the stage
        const want = endX * part;
        const b = ground.reduce((best, c) => (Math.abs(c.x - want) < Math.abs(best.x - want) ? c : best), ground[0]);
        p.x = b.x; p.y = b.y + b.h / 2 + 0.5; p.z = b.z;
        p.vx = 0; p.vy = 0; p.vz = 0;
      }
      p.hp = g.getMaxHp();
      p.energy = g.getMaxEnergy();
      for (let f = 0; f < frames; f++) {
        if (f % 24 === 0) {
          const r = press();
          input.joyX = r < 0.7 ? 1 : r < 0.85 ? -1 : 0;
          input.joyZ = press() < 0.4 ? press() * 2 - 1 : 0;
        }
        if (press() < 0.06) { input.actionJustPressed.jump = true; input.actionHeld.jump = true; }
        if (press() < 0.1) input.actionHeld.jump = false;
        if (press() < 0.03) input.actionJustPressed.pulse = true;
        if (press() < 0.02) input.actionJustPressed.power = true;
        if (press() < 0.01) input.actionJustPressed.apex = true;
        g.mode = 'playing';
        g.update(1 / 60);
        fold(p.x); fold(p.y); fold(p.z); fold(p.hp); fold(p.energy);
        if (f % 10 === 0) {
          for (const e of g.enemies) { fold(e.x); fold(e.z); fold(e.hp || 0); }
          for (const c of g.crates) { fold(c.x); fold(c.z); }
          fold(g.projectiles.length); fold(g.enemyProjectiles.length); fold(g.particles.length);
          fold(g.progress.xp); fold(g.progress.dewdrops); fold(g.stageIndex);
          if (g.boss) fold(g.boss.hp || 0);
        }
      }
    }
    input.clearAll();
  } finally {
    Math.random = realRandom;
  }
  return hash.toString(16).padStart(8, '0');
}

/** Stubs everything cosmetic or persistent, so a trace touches neither the save nor the speakers. */
function quiet(game) {
  const g = game;
  const noop = () => {};
  g.saveGame = noop;
  g._renderFrame = noop;
  g.spawnPopup = noop;
  g.audio.play = noop;
  g.audio.playMusic = noop;
  g.ui.updateHud = noop;
  g.ui.showToast = noop;
  g.ui.startDialogue = (lines, done) => { if (done) done(); };
}

/** One fingerprint per stage. */
export function traceAll(game, frames = 360) {
  quiet(game);
  const out = {};
  LEVELS.forEach((lvl, i) => { out[lvl.name.slice(0, 3)] = traceStage(game, i, frames); });
  return out;
}

/**
 * One fingerprint per evolution: its button labels, then the Power, the Apex Skill and the
 * Pulse cast on the ground and in the air beside the first enemies of a stage.
 */
export function tracePowers(game, stage = 1) {
  const g = game;
  quiet(g);
  const out = {};
  const realRandom = Math.random;
  for (const id of EVO_IDS) {
    Math.random = seeded(4242);
    let hash = 0x811c9dc5;
    const fold = (v) => {
      hash ^= Math.round(v * 1000) | 0;
      hash = Math.imul(hash, 0x01000193) >>> 0;
    };
    try {
      g.progress = g._createFreshProgress();
      g.progress.evoId = id;
      g.progress.level = 40;
      g.time = 0;
      g._rebuildPlayerRig();
      g.loadStage(stage, false);
      const input = g.input;
      const p = g.player;
      for (const s of [g.getPowerLabel(), g.getApexLabel(), g.getPowerShortLabel(), g.getApexShortLabel()]) {
        for (let i = 0; i < s.length; i++) fold(s.charCodeAt(i));
      }
      fold(g.hasEvoPower() ? 1 : 0); fold(g.hasApexSkill() ? 1 : 0);
      // Stand Pipo next to the nearest enemy, so the casts have something to hit
      const foe = g.enemies.slice().sort((a, b) => a.x - b.x)[0];
      if (foe) { p.x = foe.x - 2.5; p.y = foe.y + 0.2; p.z = foe.z; }
      input.joyX = 1;
      for (let f = 0; f < 200; f++) {
        if (f === 6 || f === 120) input.actionJustPressed.power = true;
        if (f === 50 || f === 160) input.actionJustPressed.apex = true;
        if (f === 90) input.actionJustPressed.pulse = true;
        if (f === 110) { input.actionJustPressed.jump = true; input.actionHeld.jump = true; }
        if (f === 30) input.joyX = 0;
        g.mode = 'playing';
        g.hitStop = 0;
        p.energy = g.getMaxEnergy();
        g.update(1 / 60);
        fold(p.x); fold(p.y); fold(p.z); fold(p.hp); fold(p.vy);
        fold(p.dashTimer); fold(p.phaseTimer); fold(p.aegisTimer); fold(p.powerCd); fold(p.apexCd);
        for (const e of g.enemies) { fold(e.x); fold(e.z); fold(e.hp || 0); fold(e.dead ? 1 : 0); }
        for (const s of g.projectiles) { fold(s.x); fold(s.y); fold(s.z); }
        fold(g.projectiles.length); fold(g.particles.length); fold(g.shockwaves.length); fold(g.strikes.length);
        fold(g.screenShake); fold(g.progress.xp);
      }
      input.clearAll();
    } finally {
      Math.random = realRandom;
    }
    out[id] = hash.toString(16).padStart(8, '0');
  }
  return out;
}

/** Times one stage: milliseconds per frame for the game logic alone, and for logic plus drawing. */
export function timeStage(game, index) {
  const g = game;
  quiet(g);
  const realRandom = Math.random;
  Math.random = seeded(300 + index);
  try {
    g.progress = g._createFreshProgress();
    g.time = 0;
    g._rebuildPlayerRig();
    g.loadStage(index, false);
    const p = g.player;
    const run = (frames) => {
      const t0 = performance.now();
      for (let f = 0; f < frames; f++) {
        g.mode = 'playing';
        g.hitStop = 0;
        p.hp = g.getMaxHp();
        g.input.joyX = f % 90 < 60 ? 1 : -1;
        if (f % 40 === 0) { g.input.actionJustPressed.jump = true; g.input.actionHeld.jump = true; }
        if (f % 55 === 0) g.input.actionJustPressed.pulse = true;
        g.update(1 / 60);
      }
      return (performance.now() - t0) / frames;
    };
    run(60);
    const updateMs = run(600);
    delete g._renderFrame;
    run(20);
    const frameMs = run(240);
    const drawCalls = g.renderer.info.render.calls;
    g._renderFrame = () => {};
    g.input.clearAll();
    return { updateMs: +updateMs.toFixed(3), frameMs: +frameMs.toFixed(3), blocks: g.blocks.length, props: g.props.length, drawCalls };
  } finally {
    Math.random = realRandom;
  }
}

/**
 * One fingerprint per stage of what is drawn: the stage is loaded, played for a moment at three
 * places, and the rendered pixels (world and backdrop) are folded into a number. Catches changes
 * to art, palettes, sprites and scenery. The numbers depend on the window size, so record and
 * compare in the same tab without resizing it.
 */
export function tracePixels(game) {
  const g = game;
  quiet(g);
  const out = {};
  const realRandom = Math.random;
  const gl = g.renderer.getContext();
  LEVELS.forEach((lvl, index) => {
    Math.random = seeded(900 + index);
    let hash = 0x811c9dc5;
    const foldBytes = (bytes) => {
      for (let i = 0; i < bytes.length; i += 1) {
        hash ^= bytes[i];
        hash = Math.imul(hash, 0x01000193) >>> 0;
      }
    };
    try {
      g.progress = g._createFreshProgress();
      g.progress.evoId = EVO_IDS[(index * 7 + 1) % EVO_IDS.length];
      g.time = 0;
      g._rebuildPlayerRig();
      g.loadStage(index, false);
      const p = g.player;
      const ground = lvl.blocks.filter((b) => b.kind === 'island' || b.kind === 'ice');
      const endX = Math.max(...lvl.blocks.map((b) => b.x + b.w / 2));
      for (const part of [0, 0.35, 0.7]) {
        if (part > 0) {
          const want = endX * part;
          const b = ground.reduce((best, c) => (Math.abs(c.x - want) < Math.abs(best.x - want) ? c : best), ground[0]);
          p.x = b.x; p.y = b.y + b.h / 2 + 0.5; p.z = b.z;
          p.vx = 0; p.vy = 0; p.vz = 0;
          g.camLook.set(p.x + 2, p.y * 0.85 + 2.8, p.z * 0.6);
        }
        p.hp = g.getMaxHp();
        for (let f = 0; f < 24; f++) { g.mode = 'playing'; g.update(1 / 60); }
        // Draw one real frame and read it straight back
        delete g._renderFrame;
        g._renderFrame();
        const w = gl.drawingBufferWidth;
        const h = gl.drawingBufferHeight;
        const px = new Uint8Array(w * h * 4);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
        foldBytes(px);
        foldBytes(g.bgCtx.getImageData(0, 0, g.bgCanvas.width, g.bgCanvas.height).data);
        g._renderFrame = () => {};
      }
    } finally {
      Math.random = realRandom;
    }
    out[lvl.name.slice(0, 3)] = hash.toString(16).padStart(8, '0');
  });
  return out;
}
