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
import { LEVELS } from '../levels3d.js';
import { EVOLUTIONS } from '../evolutions.js';

/** A small seeded generator (mulberry32). */
function seeded(seed) {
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

/** One fingerprint per stage. The game's cosmetic and persistent hooks are stubbed first. */
export function traceAll(game, frames = 360) {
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
  const out = {};
  LEVELS.forEach((lvl, i) => { out[lvl.name.slice(0, 3)] = traceStage(g, i, frames); });
  return out;
}
