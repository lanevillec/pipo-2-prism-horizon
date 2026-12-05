// Dev harness: runs the browser-side checks from the address bar, on the dev server only.
//   http://127.0.0.1:4175/?dev=routes            every stage can be finished (slow: about an hour)
//   http://127.0.0.1:4175/?dev=routes&stages=3-5 just those stages (ranges and lists: 0-2,7)
//   http://127.0.0.1:4175/?dev=locks             no gate can be skipped
//   http://127.0.0.1:4175/?dev=courses           every air course reaches its crown
//   http://127.0.0.1:4175/?dev=gates             open ground past every gate
//   http://127.0.0.1:4175/?dev=audio             every track's level, balance and clipping
//   http://127.0.0.1:4175/?dev=trace             play fingerprints; &save=1 records them,
//                                                 a later run compares against the record
//   http://127.0.0.1:4175/?dev=quick             gates, courses, trace and audio in one go
// Options: &budget=900 (seconds per stage for routes), &frames=360 (per part for trace).
// Results appear in the panel, in `window.__dev`, and in localStorage under `pipo2-dev-<name>`
// (so another tab on the same port can read them). See docs/testing.md.
import { LEVELS } from '../levels3d.js';
import { CONST } from '../constants.js';

const state = { name: '', rows: [], failures: [], done: false, error: null };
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
  // With every gate held shut, the exit must be out of reach wherever the stage has a gate
  async locks(game, q) {
    const { auditStage } = await import('./routeAudit.js');
    for (const i of stageList(q.get('stages'))) {
      if (!hasGates(i)) continue;
      const r = await auditStage(game, i, { budgetMs: 40000, lockGates: true });
      row(`lock ${tag(i)}`, r.finish !== 'yes', r.finish === 'yes' ? `exit reached past ${r.closedGates}: ${r.bypass}` : `stopped at x ${r.furthestX}, before ${r.closedGates}`, r);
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
  async audio() {
    const { renderTrack } = await import('./audioCheck.js');
    const { SOUNDTRACKS } = await import('../audio.js');
    for (const name of Object.keys(SOUNDTRACKS)) {
      const r = await renderTrack(name, 18);
      const ok = r.clipped === 0 && r.peakDb < -12 && r.rmsDb > -36 && r.rmsDb < -29;
      row(`audio ${name}`, ok, `rms ${r.rmsDb} dB, peak ${r.peakDb} dB, clipped ${r.clipped}, bass share ${r.bassShare}`, r);
    }
  },
  async trace(game, q) {
    const { traceAll } = await import('./trace.js');
    const now = traceAll(game, Number(q.get('frames')) || 360);
    const KEY = 'pipo2-dev-trace-record';
    if (q.get('save')) {
      localStorage.setItem(KEY, JSON.stringify(now));
      row('trace', true, `recorded ${Object.keys(now).length} stage fingerprints`, { now });
      return;
    }
    const before = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (!before) { row('trace', true, `no record to compare with (add &save=1 first): ${JSON.stringify(now)}`, { now }); return; }
    for (const k of Object.keys(now)) row(`trace ${k}`, now[k] === before[k], now[k] === before[k] ? now[k] : `${before[k]} -> ${now[k]}`, {});
  },
  async quick(game, q) {
    await CHECKS.gates(game, q);
    await CHECKS.courses(game, q);
    await CHECKS.trace(game, q);
    await CHECKS.audio(game, q);
  },
};

export async function run(game, name) {
  const q = new URLSearchParams(location.search);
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
  localStorage.setItem(`pipo2-dev-${name}`, JSON.stringify(state));
  say(state.error ? 'stopped on an error' : state.failures.length ? `DONE: ${state.failures.length} failed` : 'DONE: all passed');
  say('Reload without ?dev= to play.');
}
