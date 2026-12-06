// Dev harness: runs the browser-side checks from the address bar, on the dev server only.
//   http://127.0.0.1:4175/?dev=routes            every stage can be finished (slow: about an hour)
//   http://127.0.0.1:4175/?dev=routes&stages=3-5 just those stages (ranges and lists: 0-2,7)
//   http://127.0.0.1:4175/?dev=locks             no gate can be skipped
//   http://127.0.0.1:4175/?dev=courses           every air course reaches its crown
//   http://127.0.0.1:4175/?dev=gates             open ground past every gate
//   http://127.0.0.1:4175/?dev=audio             every track's level, balance and clipping
//   http://127.0.0.1:4175/?dev=perf              time per frame in every stage
//   http://127.0.0.1:4175/?dev=quick             gates, courses and audio in one go
// Fingerprints, for proving a refactor changed nothing: run with &save=1 before the change to
// record them, and without it afterwards to compare.
//   http://127.0.0.1:4175/?dev=trace             how each stage plays
//   http://127.0.0.1:4175/?dev=powers            what every evolution's buttons do
//   http://127.0.0.1:4175/?dev=pixels            what each stage looks like
//   http://127.0.0.1:4175/?dev=ui                how every screen of the interface is styled
//   http://127.0.0.1:4175/?dev=prints            all four, one page load each
// Options: &budget=900 (seconds per stage for routes and locks), &frames=360 (per part for trace).
// And for a look at one place:  ?dev=at&stage=3&x=40&y=6&z=0  (&evo=spark, &foes=1)
// Results appear in the panel, in `window.__dev`, and in localStorage under `pipo2-dev-<name>`
// (so another tab on the same port can read them). See docs/testing.md.
import { LEVELS } from '../levels/index.js';
import { CONST } from '../constants.js';

const state = { name: '', rows: [], failures: [], done: false, error: null, finishedAt: '' };
window.__dev = state;

let panel = null;
function say(line) {
  if (!panel) {
    panel = document.createElement('pre');
    panel.style.cssText = 'position:fixed;left:8px;top:8px;z-index:99999;margin:0;padding:10px 12px;max-width:92vw;max-height:92vh;overflow:auto;'
      + 'background:#0d1036ee;color:#d8f6ff;font:12px/1.45 ui-monospace,Consolas,monospace;border-radius:10px;white-space:pre-wrap';
    document.body.appendChild(panel);
  }
  panel.textContent += line + '\n';
  panel.scrollTop = panel.scrollHeight;
}

function stageList(spec) {
  if (!spec) return LEVELS.map((_, i) => i);
  const out = [];
  for (const part of spec.split(',')) {
    const [a, b] = part.split('-').map(Number);
    for (let i = a; i <= (Number.isFinite(b) ? b : a); i++) if (LEVELS[i]) out.push(i);
  }
  return out;
}

const tag = (i) => LEVELS[i].name.slice(0, 3);
const hasGates = (i) => LEVELS[i].blocks.some((b) => b.kind.startsWith('gate_'));
function row(key, ok, text, data) {
  state.rows.push({ key, ok, ...data });
  if (!ok) state.failures.push(key);
  say(`${ok ? 'ok  ' : 'FAIL'} ${key}  ${text}`);
  localStorage.setItem(`pipo2-dev-${state.name}`, JSON.stringify(state));
}

/** Records a set of fingerprints (&save=1), or compares it with the set recorded earlier. */
function fingerprint(kind, now, q) {
  const KEY = `pipo2-dev-${kind}-record`;
  const count = Object.keys(now).length;
  if (q.get('save')) {
    localStorage.setItem(KEY, JSON.stringify(now));
    row(kind, true, `recorded ${count} fingerprints`, { now });
    return;
  }
  const before = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (!before) { row(kind, false, 'nothing recorded to compare with: run it with &save=1 before the change', { now }); return; }
  const changed = Object.keys(now).filter((k) => now[k] !== before[k]);
  for (const k of changed) row(`${kind} ${k}`, false, `${before[k]} -> ${now[k]}`, {});
  if (!changed.length) row(kind, true, `all ${count} fingerprints match the record`, {});
}

const CHECKS = {
  async routes(game, q) {
    const { auditStage } = await import('./routeAudit.js');
    const budgetMs = (Number(q.get('budget')) || 900) * 1000;
    for (const i of stageList(q.get('stages'))) {
      say(`... ${tag(i)} walking the stage`);
      const r = await auditStage(game, i, { budgetMs });
      row(`route ${tag(i)}`, r.finish === 'yes', `${r.finish} in ${r.seconds}s, relics ${r.relics}, shards ${r.shards}${r.notes === '-' ? '' : ', ' + r.notes}`, r);
    }
  },
  // With every gate held shut, the exit must be out of reach wherever the stage has a gate.
  // 40 seconds a stage is a smoke test; &budget=900 lets the flood run until it has nowhere left to go.
  async locks(game, q) {
    const { auditStage } = await import('./routeAudit.js');
    for (const i of stageList(q.get('stages'))) {
      if (!hasGates(i)) continue;
      const r = await auditStage(game, i, { budgetMs: (Number(q.get('budget')) || 40) * 1000, lockGates: true });
      row(`lock ${tag(i)}`, r.finish !== 'yes', r.finish === 'yes' ? `exit reached past ${r.closedGates}: ${r.bypass}` : `${r.finish === 'NO' ? 'nowhere left to go' : 'out of time'} at x ${r.furthestX}, before ${r.closedGates}`, r);
    }
  },
  async courses(game) {
    const { checkAll } = await import('./courseCheck.js');
    const render = game._renderFrame;
    game._renderFrame = () => {};
    for (const r of checkAll(game)) row(`course ${r.stage.slice(0, 3)}${r.lazy ? ' (slow thumb)' : ''}`, r.crown, `${r.reached}: ${r.notes}`, r);
    game._renderFrame = render;
  },
  async gates() {
    const { checkGates } = await import('./gateCheck.js');
    const bad = checkGates();
    for (const b of bad) row(`gate ${b.stage.slice(0, 3)} ${b.gate}`, false, `only ${b.porch} of open ground past x ${b.x}`, b);
    if (!bad.length) row('gates', true, 'every gate has its open ground', {});
  },
  async audio(game, q) {
    const { renderTrack, renderEffect } = await import('./audioCheck.js');
    const { SFX } = await import('../audio/sfx.js');
    const { SOUNDTRACKS } = await import('../audio/songs.js');
    for (const name of Object.keys(SOUNDTRACKS)) {
      const r = await renderTrack(name, 18);
      const ok = r.clipped === 0 && r.peakDb < -12 && r.rmsDb > -36 && r.rmsDb < -29;
      row(`audio ${name}`, ok, `rms ${r.rmsDb} dB, peak ${r.peakDb} dB, clipped ${r.clipped}, bass share ${r.bassShare}`, r);
    }
    // Every sound effect must reach the output, and (compared with a record) sound as it did
    const prints = {};
    const quiet = [];
    for (const name of Object.keys(SFX)) {
      const r = await renderEffect(name);
      prints[name] = r.print;
      if (r.peakDb < -60 || r.peakDb > -3) quiet.push(`${name} ${r.peakDb} dB`);
    }
    row('effects', !quiet.length, quiet.length ? `out of range: ${quiet.join(', ')}` : `all ${Object.keys(SFX).length} sound effects are audible`, {});
    if (q.get('save') || localStorage.getItem('pipo2-dev-effects-record')) fingerprint('effects', prints, q);
  },
  // The three fingerprints: how each stage plays, what each evolution's buttons do, what is drawn
  async trace(game, q) {
    const { traceAll } = await import('./trace.js');
    fingerprint('trace', traceAll(game, Number(q.get('frames')) || 360), q);
  },
  async powers(game, q) {
    const { tracePowers } = await import('./trace.js');
    fingerprint('powers', tracePowers(game), q);
  },
  async pixels(game, q) {
    const { tracePixels } = await import('./trace.js');
    fingerprint('pixels', tracePixels(game), q);
  },
  // The interface: every element's style on every screen, recorded per window size
  async ui(game, q) {
    const { traceUi, compareUi, saveUiRecord, loadUiRecord } = await import('./uiTrace.js');
    const size = `${innerWidth}x${innerHeight}`;
    if (q.get('save')) {
      const shot = traceUi(game);
      await saveUiRecord(shot);
      row('ui', true, `recorded ${Object.keys(shot.screens).length} screens at ${size}`, {});
      return;
    }
    const before = await loadUiRecord();
    if (!before) { row('ui', false, `nothing recorded at ${size}: run it with &save=1 before the change`, {}); return; }
    const lines = compareUi(before, traceUi(game, before.props));
    lines.slice(0, 40).forEach((line, i) => row(`ui ${i + 1}`, false, line, {}));
    if (lines.length > 40) row('ui more', false, `... and ${lines.length - 40} more differences`, {});
    if (!lines.length) row('ui', true, `all ${Object.keys(before.screens).length} screens match the record at ${size}`, {});
  },
  // How long a frame takes in each stage: the game logic alone, then with drawing. On a desktop
  // both should be far under the 16.7 ms a 60 Hz frame allows; a phone is several times slower.
  // The limits are for a desktop: with a phone several times slower, 4 ms of logic and 10 ms a
  // frame here still leave room inside its 16.7 ms. The numbers matter more than the verdict.
  async perf(game, q) {
    const { timeStage } = await import('./trace.js');
    for (const i of stageList(q.get('stages'))) {
      const r = timeStage(game, i);
      row(`perf ${tag(i)}`, r.updateMs < 4 && r.frameMs < 10, `logic ${r.updateMs} ms, whole frame ${r.frameMs} ms, ${r.blocks} blocks, ${r.props} pieces, ${r.drawCalls} draw calls`, r);
    }
  },
  // Not a check: loads a stage with Pipo standing at a spot, to look at or screenshot.
  //   ?dev=at&stage=3&x=40&y=6&z=0   (&evo=spark picks a form, &foes=1 keeps the enemies)
  async at(game, q) {
    const { EVOLUTIONS } = await import('../evolutions.js');
    const num = (key, fallback) => (q.get(key) === null ? fallback : Number(q.get(key)));
    if (EVOLUTIONS[q.get('evo')]) {
      game.progress.evoId = q.get('evo');
      game.progress.level = 40;
      game._rebuildPlayerRig();
    }
    game.loadStage(num('stage', 0), false);
    if (!q.get('foes')) for (const e of game.enemies) { e.dead = true; e.mesh.visible = false; e.shadow.visible = false; }
    const p = game.player;
    p.x = num('x', p.x); p.y = num('y', p.y); p.z = num('z', p.z);
    p.vx = 0; p.vy = 0; p.vz = 0;
    game.camLook.set(p.x + 2, p.y * 0.85 + 2.8, p.z * 0.6);
    row('at', true, `${LEVELS[game.stageIndex].name} at (${p.x}, ${p.y}, ${p.z})`, {});
    if (panel) panel.style.opacity = '0.35';
  },
  async quick(game, q) {
    await CHECKS.gates(game, q);
    await CHECKS.courses(game, q);
    await CHECKS.audio(game, q);
  },
};

// A fingerprint needs a freshly loaded page (what one run leaves behind changes the next), so
// this group is a chain of page loads. The last page lists how each one went.
const CHAINS = { prints: ['trace', 'powers', 'pixels', 'ui'] };

export async function run(game, name) {
  const q = new URLSearchParams(location.search);
  const goTo = (next, then, ran) => {
    q.set('dev', next);
    q.set('then', then.join(','));
    q.set('ran', ran.join(','));
    location.search = q.toString();
  };
  if (CHAINS[name]) { goTo(CHAINS[name][0], CHAINS[name].slice(1), []); return; }
  state.name = name;
  const check = CHECKS[name];
  if (!check) { say(`unknown check '${name}'. Try: ${Object.keys(CHECKS).join(', ')}`); return; }
  // A port with a save game on it is someone's play session: the checks never write the save,
  // but they do reload stages under it, so they run on a clean port unless forced
  if (localStorage.getItem(CONST.SAVE_KEY) && !q.get('force')) {
    say('This address has a save game. Run the checks on the test port instead (npm run dev:test), or add &force=1 to run here.');
    return;
  }
  say(`dev check: ${name}`);
  // Nothing a check does may reach the save or the speakers
  game.saveGame = () => {};
  if (!game.audio.muted) game.audio.toggleMute();
  game.ui.startDialogue = (lines, done) => { if (done) done(); };
  if (game.mode === 'title') game.startNewGame();
  try {
    await check(game, q);
  } catch (e) {
    state.error = String((e && e.stack) || e);
    say('ERROR ' + state.error);
  }
  state.done = true;
  state.finishedAt = new Date().toLocaleTimeString();
  localStorage.setItem(`pipo2-dev-${name}`, JSON.stringify(state));
  if (q.has('ran')) {
    const list = (s) => (q.get(s) || '').split(',').filter(Boolean);
    const ran = [...list('ran'), name];
    const then = list('then');
    if (then.length) { goTo(then[0], then.slice(1), ran); return; }
    state.chain = {};
    for (const n of ran) {
      const r = JSON.parse(localStorage.getItem(`pipo2-dev-${n}`));
      state.chain[n] = r.error ? 'error' : r.failures.length;
      say(`${n}: ${r.error ? 'stopped on an error' : r.failures.length ? `${r.failures.length} failed` : 'all passed'}`);
    }
  }
  say(state.error ? 'stopped on an error' : state.failures.length ? `DONE: ${state.failures.length} failed` : 'DONE: all passed');
  say('Reload without ?dev= to play.');
}
