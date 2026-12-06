// Dev tool: checks that every stage can actually be finished.
//
// It drives the real game (same physics, same collision, same gates) as the starting form,
// which has one jump and the Pulse, and floods outward from the spawn point: from every spot it
// can stand on it tries walking and jumping in eight directions, steering in mid-air after a
// mushroom or boost ring, kicking off kick walls, and pulsing. Gates open only when their real trigger is reached.
//
// Run it from the browser console on the dev server:
//   const audit = await import('/src/dev/routeAudit.js');
//   console.table(await audit.auditAll(window.__PIPO2_GAME__));
//
// Limits: it assumes a crate can be pushed to a plate once both have been reached at the same
// height, it skips enemies and boss fights, and "not reached" for a pickup only means the flood
// did not happen to fly through it.
import { LEVELS } from '../levels/index.js';
import { CONST } from '../constants.js';
import { seeded } from './trace.js';

const { GEYSER_ERUPT } = CONST;

const DT = 1 / 60;
const CELL = 1.25;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.707, 0.707], [0.707, -0.707], [-0.707, 0.707], [-0.707, -0.707]];
const STEERS = [...DIRS, [0, 0]];

const breathe = () =>
  new Promise((resolve) => {
    const ch = new MessageChannel();
    ch.port1.onmessage = () => resolve();
    ch.port2.postMessage(0);
  });

export async function auditStage(game, index, { budgetMs = 45000, lockGates = false } = {}) {
  const g = game;
  const lvl = LEVELS[index];
  const noop = () => {};
  let died = false;
  let reached = false;

  // Swap out everything cosmetic or persistent; all of it is put back at the end
  const keep = {
    progress: g.progress, stageIndex: g.stageIndex, mode: g.mode,
    time: g.time, random: Math.random,
    update: g.update, render: g._renderFrame, save: g.saveGame, toast: g.showToast, burst: g.spawnBurst,
    wave: g.spawnShockwave, popup: g.spawnPopup, shot: g.spawnEnemyProjectile,
    respawn: g._respawnAtCheckpoint, load: g.loadStage, hurt: g.damagePlayer,
    sprite: g._drawPlayerSprite, shadow: g._updateDropShadow,
    play: g.audio.play, music: g.audio.playMusic,
    hud: g.ui.updateHud, uiToast: g.ui.showToast, dialogue: g.ui.startDialogue,
  };
  g.saveGame = noop;
  g.audio.play = noop;
  g.audio.playMusic = noop;
  g.ui.showToast = noop;
  g.ui.startDialogue = noop;
  g.progress = g._createFreshProgress();
  g._rebuildPlayerRig();
  g.time = 0;
  Math.random = seeded(5000 + index);
  keep.load.call(g, index, false);
  g.mode = 'playing';

  // A run is reproducible: the same code and stage always visit the same number of spots.
  // For that the clock and the dice start from the same place every time (set above, before
  // the stage loads), and the page's own frame loop, which keeps calling update() whenever the
  // audit pauses for breath, is ignored: the world only moves when the audit steps it.
  g.update = noop;
  g._renderFrame = noop;
  g.showToast = noop;
  g.spawnBurst = noop;
  g.spawnShockwave = noop;
  g.spawnPopup = noop;
  g.spawnEnemyProjectile = noop;
  g._drawPlayerSprite = noop;
  g._updateDropShadow = noop;
  g.ui.updateHud = noop;
  g._respawnAtCheckpoint = () => { died = true; };
  g._returnToSafeSpot = () => { died = true; };
  g._updateDepthAids = noop;
  g._updateWallFade = noop;
  g._updateDeckShadows = noop;
  g.damagePlayer = () => { died = true; };
  g.loadStage = () => { reached = true; };
  g.water = null;
  g.animatedScenery = [];
  for (const e of g.enemies) e.dead = true;
  const bossCfg = lvl.boss || null;
  if (g.boss) {
    g.boss.removeFromScene(g.scene);
    g.boss = null;
  }
  g.portalLockedByBoss = false;

  // With lockGates the puzzles are never solved, so reaching the exit means a gate can be skipped
  if (lockGates) g.relicsTotal = 99;
  // Crates are frozen too: just walking into one can slide it into its plate's pull, which
  // opens the gate fairly and would hide whether the gate itself can be skipped
  if (lockGates) g._updateCrates = noop;
  else delete g._updateCrates;

  const p = g.player;
  const input = g.input;
  const hasPortal = lvl.entities.some((e) => e.type === 'portal');
  const movers = g.blocks.filter((b) => b.kind === 'moving');
  const shardsTotal = g.props.filter((q) => q.type === 'shard').length;

  const setDir = (d) => { input.joyX = d[0]; input.joyZ = d[1]; };
  const stepWorld = () => { keep.update.call(g, DT); };

  function standingOn() {
    for (let i = 0; i < g.blocks.length; i++) {
      const b = g.blocks[i];
      if (!g._isBlockSolid(b, false)) continue;
      if (Math.abs(b.curY + b.h / 2 - p.y) > 0.03) continue;
      if (Math.abs(p.x - b.curX) < b.w / 2 + 0.46 && Math.abs(p.z - b.curZ) < b.d / 2 + 0.46) return i;
    }
    return -1;
  }

  function place(node) {
    const b = g.blocks[node.bi];
    p.x = b.curX + node.ox;
    p.z = b.curZ + node.oz;
    p.y = b.curY + b.h / 2;
    p.vx = 0; p.vy = 0; p.vz = 0;
    p.onGround = true;
    p.coyote = 0.16;
    p.jumpBuf = 0;
    p.jumpsLeft = 1;
    p.dashTimer = 0;
    p.slamActive = false;
    p.launched = false;
    p.edgeT = 0;
    died = false;
    for (const blk of g.blocks) {
      if (blk.kind === 'crumble') { blk.crumbleState = 'solid'; blk.crumbleTimer = 0; }
    }
    // Every geyser is three frames from erupting: a player can always wait for one, so each
    // attempt starts as if they had, and a replay of the same attempt sees the same eruption
    for (const q of g.props) {
      if (q.type === 'geyser') { q.offset = GEYSER_ERUPT - 0.05 - g.time; q.erupting = false; }
    }
  }

  // One attempt: returns the frame a mushroom or ring launched Pipo (or -1) and whether it ended standing
  function attempt(node, dir, jump, steer, steerAt) {
    place(node);
    setDir(dir);
    if (jump) { input.actionJustPressed.jump = true; input.actionHeld.jump = true; }
    let launchedAt = -1;
    let ok = false;
    let limit = jump ? 170 : 16;
    let kicks = 0;
    let onWall = 0;
    for (let f = 0; f < limit; f++) {
      if (steer && f === steerAt) setDir(steer);
      stepWorld();
      if (died || reached) break;
      // Against a kick wall in the air: kick off it, away from the wall (up to six in a row)
      onWall = !p.onGround && p.wallT > 0 ? onWall + 1 : 0;
      if (jump && onWall >= 3 && kicks < 6) {
        input.actionJustPressed.jump = true;
        setDir([p.wallSide, 0]);
        kicks++;
        onWall = 0;
        limit += 60;
      }
      if (p.launched && launchedAt < 0) launchedAt = f;
      if (p.launched || !p.onGround) continue;
      if (jump && f > 4) { ok = true; break; }
      if (!jump && launchedAt >= 0) { ok = true; break; }
    }
    // A walk that ended teetering on a ledge (the edge hold): keep the stick held, as a player
    // who means to drop off would, until Pipo goes over
    if (!jump && !died && !reached && p.onGround && p.edgeT > 0) {
      for (let f = 0; f < 30 && p.onGround && !died && !reached; f++) stepWorld();
    }
    if (!jump && !died && p.onGround) ok = true;
    // A walk that ran off an edge or into a launcher: let it play out
    if (!jump && !died && !reached && !p.onGround) {
      for (let f = 0; f < 170 && !died && !reached; f++) {
        stepWorld();
        if (p.launched && launchedAt < 0) launchedAt = 16 + f;
        if (p.onGround && !p.launched) { ok = true; break; }
      }
    }
    setDir([0, 0]);
    input.actionHeld.jump = false;
    if (ok && !died && !reached) {
      for (let f = 0; f < 5; f++) stepWorld();
      ok = !died && p.onGround;
    }
    return { ok: ok && !died, launchedAt };
  }

  const seen = new Map();
  const queue = [];
  let current = null;
  let last = null;
  let furthestX = -Infinity;

  function record() {
    const bi = standingOn();
    if (bi < 0) return;
    const b = g.blocks[bi];
    const ox = p.x - b.curX;
    const oz = p.z - b.curZ;
    const key = `${bi}:${Math.round(ox / CELL)}:${Math.round(oz / CELL)}`;
    if (seen.has(key)) return;
    const node = { bi, ox, oz, x: p.x, y: p.y, z: p.z, from: current };
    seen.set(key, node);
    queue.push(node);
    last = node;
    furthestX = Math.max(furthestX, p.x);
    touch(node);
    if (atBoss(node)) { reached = true; current = node; }
  }

  const crateSeen = new Set();
  const plateSeen = new Set();
  const notes = new Set();

  // What standing here lets Pipo do: pulse switches, find crates and plates
  function touch(node) {
    p.x = node.x; p.y = node.y; p.z = node.z;
    if (lockGates) return;
    g._doPulse(true);
    g.crates.forEach((c, i) => {
      if (!c.locked && Math.hypot(c.x - node.x, c.z - node.z) < 2.2 && Math.abs(c.y - node.y) < 0.8) crateSeen.add(i);
    });
    g.props.forEach((q, i) => {
      if (q.type === 'plate' && Math.hypot(q.x - node.x, q.z - node.z) < 2.2 && Math.abs(q.y - node.y) < 0.8) plateSeen.add(i);
    });
    for (const pi of plateSeen) {
      const plate = g.props[pi];
      if (g.latchedChannels[plate.channel]) continue;
      for (const ci of crateSeen) {
        const c = g.crates[ci];
        if (c.locked) continue;
        if (Math.abs(c.y - plate.y) > 0.4) { notes.add(`crate and plate ${plate.channel} are at different heights`); continue; }
        c.x = plate.x; c.z = plate.z; c.y = plate.y; c.vx = 0; c.vz = 0;
        break;
      }
    }
  }

  function atBoss(node) {
    return bossCfg && !hasPortal && Math.hypot(node.x - bossCfg.center[0], node.z - bossCfg.center[2]) < (bossCfg.radius || 7.5);
  }

  const worldSig = () =>
    `${g.latchedChannels.a}|${g.latchedChannels.b}|${g.relicsGot}|${g.blocks.filter((b) => b.broken || b.open).length}`;

  function expand(node) {
    const nearMover = movers.some((m) => Math.abs(m.baseX - node.x) < 18 && Math.abs(m.baseZ - node.z) < 18);
    const phases = nearMover ? 5 : 1;
    for (let ph = 0; ph < phases && !reached; ph++) {
      if (ph > 0) for (let f = 0; f < 70; f++) g._updateBlocks(DT);
      for (const jump of [false, true]) {
        for (const dir of DIRS) {
          const r = attempt(node, dir, jump, null, 0);
          if (reached) return;
          if (r.ok) record();
          if (r.launchedAt >= 0) {
            for (const steer of STEERS) {
              const r2 = attempt(node, dir, jump, steer, r.launchedAt + 1);
              if (reached) return;
              if (r2.ok) record();
            }
          }
        }
      }
    }
  }

  // Start at the spawn point and let Pipo drop onto the ground
  const [sx, sy, sz] = lvl.spawn;
  p.x = sx; p.y = sy; p.z = sz;
  for (let f = 0; f < 60 && !p.onGround; f++) stepWorld();
  record();

  const started = performance.now();
  let lastBreath = started;
  let sig = worldSig();
  let timedOut = false;
  while (!reached) {
    if (!queue.length) {
      // A gate may have opened since these spots were explored: go round again
      for (let f = 0; f < 90; f++) stepWorld();
      const now = worldSig();
      if (now === sig) break;
      sig = now;
      queue.push(...seen.values());
    }
    current = queue.shift();
    expand(current);
    const t = performance.now();
    if (t - started > budgetMs) { timedOut = true; break; }
    if (t - lastBreath > 250) { await breathe(); lastBreath = performance.now(); }
  }

  const closed = g.blocks.filter((b) => b.kind.startsWith('gate_') && !b.open);
  const closedGates = closed.map((b) => `${b.kind}@x${+b.baseX.toFixed(1)}`);
  // If the exit was reached with a gate still shut, say where the route slipped past it
  const bypass = [];
  if (reached && closed.length) {
    const path = [];
    for (let n = current; n; n = n.from) path.unshift(n);
    path.push({ x: p.x, y: p.y, z: p.z });
    if (last && last.from === current) path.push(last);
    const fmt = (n) => `(${n.x.toFixed(1)}, ${n.y.toFixed(1)}, ${n.z.toFixed(1)})`;
    for (const gate of closed) {
      const i = path.findIndex((n) => n.x > gate.baseX + 0.6);
      if (i > 0) bypass.push(`${gate.kind}: ${fmt(path[i - 1])} -> ${fmt(path[i])}`);
    }
  }
  const result = {
    stage: lvl.name,
    finish: reached ? 'yes' : timedOut ? 'TIMED OUT' : 'NO',
    spots: seen.size,
    furthestX: +furthestX.toFixed(1),
    stageEndX: +Math.max(...lvl.blocks.map((b) => b.x + b.w / 2)).toFixed(1),
    closedGates: closedGates.join(' ') || '-',
    relics: `${g.relicsGot}/${g.relicsTotal}`,
    shards: `${g.props.filter((q) => q.type === 'shard' && q.collected).length}/${shardsTotal}`,
    notes: [...notes].join('; ') || '-',
    bypass: bypass.join('; ') || '-',
    seconds: +((performance.now() - started) / 1000).toFixed(1),
  };

  // Put the game back exactly as it was
  g.time = keep.time; Math.random = keep.random;
  g.update = keep.update; g._renderFrame = keep.render; g.saveGame = keep.save; g.showToast = keep.toast;
  g.spawnBurst = keep.burst; g.spawnShockwave = keep.wave; g.spawnPopup = keep.popup;
  g.spawnEnemyProjectile = keep.shot; g._respawnAtCheckpoint = keep.respawn; g.loadStage = keep.load;
  g.damagePlayer = keep.hurt; g._drawPlayerSprite = keep.sprite; g._updateDropShadow = keep.shadow;
  delete g._returnToSafeSpot; delete g._updateDepthAids; delete g._updateWallFade; delete g._updateDeckShadows;
  g.audio.play = keep.play; g.audio.playMusic = keep.music;
  g.ui.updateHud = keep.hud; g.ui.showToast = keep.uiToast; g.ui.startDialogue = keep.dialogue;
  setDir([0, 0]);
  g.progress = keep.progress;
  g.stageIndex = keep.stageIndex;
  g._rebuildPlayerRig();
  g.mode = 'title';
  g._buildTitleDiorama();
  g.ui.showTitle(g.hasSave());
  return result;
}

export async function auditAll(game, opts = {}) {
  const out = [];
  for (let i = 0; i < LEVELS.length; i++) {
    out.push(await auditStage(game, i, opts));
    window.__routeAudit = out;
  }
  return out;
}
