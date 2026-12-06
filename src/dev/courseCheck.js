// Dev tool: plays every air course with the real physics, as the base form, the way a player
// would (climb between the kick walls, board the wheel platform, hop to the bubble, land on the
// perch, take the Sky Crown). From the console on the dev server:
//   const c = await import('/src/dev/courseCheck.js'); console.table(c.checkAll(window.__PIPO2_GAME__))
// `lazy` waits a quarter of a second on each wall before kicking, like a slow thumb.
// It reloads stages and drops the save hook, so reload the page afterwards.
import { LEVELS } from '../levels/index.js';

export function runCourse(game, s, lazy = false) {
  const g = game;
  const lvl = LEVELS[s];
  // The course's own tall wall (a stage may have other kick walls on its main route)
  const k = lvl.blocks.find((b) => b.kind === 'kick' && Math.abs(b.x - (lvl.course[0] + 0.5)) < 0.1);
  const x0 = k.x + 2.2;
  const z = k.z;
  const T = k.y - k.h / 2;
  g.ui.startDialogue = () => {};
  g.loadStage(s, false);
  g.mode = 'playing';
  g.damagePlayer = () => {};
  g.saveGame = () => {};
  const p = g.player;
  for (const e of g.enemies) e.dead = true;
  for (let f = 0; f < 30; f++) g.update(1 / 60);
  p.x = x0; p.y = T; p.z = z;
  p.vx = p.vy = p.vz = 0;

  const orb = g.blocks.find((b) => b.orbit && Math.abs(b.baseX - (x0 + 9.5)) < 0.1);
  const inp = g.input;
  const log = [];
  let phase = 'climb';
  let kicks = 0;
  let wait = 0;
  const steer = (tx, gain = 1.5) => {
    const d = tx - p.x;
    inp.joyX = Math.abs(d) < 0.12 ? 0 : Math.max(-1, Math.min(1, d * gain));
  };
  const onWheel = () => p.onGround && Math.abs(p.y - (orb.curY + 0.35)) < 0.15;

  for (let f = 0; f < 3600; f++) {
    inp.joyZ = 0;
    inp.actionHeld.jump = false;
    if (phase === 'climb') {
      if (p.onGround && p.y > T + 5.0) {
        phase = 'ledge';
        log.push(`ledge after ${kicks} kicks`);
        continue;
      }
      if (p.onGround) {
        inp.joyX = 1;
        if (Math.abs(p.x - x0) < 1.3) inp.actionJustPressed.jump = true;
        inp.actionHeld.jump = true;
      } else if (p.wallT > 0) {
        wait++;
        if (wait > (lazy ? 14 : 2)) {
          inp.actionJustPressed.jump = true;
          inp.joyX = p.wallSide;
          kicks++;
          wait = 0;
        }
      } else {
        wait = 0;
        inp.actionHeld.jump = true;
      }
    } else if (phase === 'ledge') {
      steer(x0 + 5.4, 2);
      if (Math.abs(p.x - (x0 + 5.4)) < 0.3 && orb.curX < orb.baseX - 2.0 && p.onGround) {
        inp.actionJustPressed.jump = true;
        phase = 'board';
      }
    } else if (phase === 'board') {
      steer(orb.curX);
      inp.actionHeld.jump = p.y < orb.curY + 1.2;
      if (onWheel()) {
        phase = 'ride';
        log.push('on the wheel');
      }
    } else if (phase === 'ride') {
      steer(orb.curX);
      if (orb.curX > orb.baseX + 1.9 && orb.curY > orb.baseY - 0.3) phase = 'leap';
    } else if (phase === 'leap') {
      inp.joyX = 1;
      inp.actionHeld.jump = true;
      if (p.onGround && p.x > orb.curX + 0.6 && p.y < T + 7.6) inp.actionJustPressed.jump = true;
      if (p.onGround && p.y > T + 7.9) {
        phase = 'perch';
        log.push(`perch at +${(p.x - x0).toFixed(1)}`);
      }
    } else if (phase === 'perch') {
      steer(x0 + 19.5, 1);
      if (g.progress.crowns[s]) {
        phase = 'crown';
        break;
      }
      if (Math.abs(p.x - (x0 + 19.5)) < 0.3 && p.onGround) inp.actionJustPressed.jump = true;
    }
    g.update(1 / 60);
    if (p.y < T - 4) {
      log.push(`fell during ${phase} at +${(p.x - x0).toFixed(1)}`);
      break;
    }
    if (phase !== 'climb' && phase !== 'perch' && p.onGround && p.y < T + 3.5 && !onWheel()) {
      log.push(`dropped to the ground during ${phase} at +${(p.x - x0).toFixed(1)}`);
      break;
    }
  }
  inp.joyX = 0;
  const crown = !!g.progress.crowns[s];
  delete g.progress.crowns[s];
  if (crown) g.progress.skillPoints--;
  return { stage: lvl.name, lazy, crown, reached: phase, kicks, notes: log.join(', ') };
}

export function checkAll(game) {
  const out = [];
  LEVELS.forEach((lvl, s) => {
    if (!lvl.course) return;
    out.push(runCourse(game, s, false), runCourse(game, s, true));
  });
  return out;
}
