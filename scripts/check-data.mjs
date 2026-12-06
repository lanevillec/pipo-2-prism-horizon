// Checks the game's data without a browser: stages, shard positions, gates, evolutions, songs.
// Run with `npm run check:data` (add `-- --table` for the stage table, `-- --update-shards`
// after deliberately adding or moving shards). Exits non-zero if anything is wrong.
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LEVELS, GATE_PORCH, gateLedges, moverOffset } from '../src/levels/index.js';
import { PROPS } from '../src/game/props.js';
import { CONST } from '../src/constants.js';
import { EVOLUTIONS, ELEMENTS, TIER_PERKS, UPGRADES, getVexForm } from '../src/evolutions.js';
import { SOUNDTRACKS } from '../src/audio/songs.js';
import { prepareSong } from '../src/audio/arrange.js';
import { words } from '../src/audio/notes.js';
import { SFX } from '../src/audio/sfx.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = new Set(process.argv.slice(2));
const problems = [];
const bad = (text) => problems.push(text);

// --- Stages --------------------------------------------------------------------------------------
const ENTITY_TYPES = new Set([...Object.keys(PROPS), 'enemy', 'crate']);
const BLOCK_KINDS = new Set(['island', 'ice', 'platform', 'moving', 'crumble', 'hazard', 'cracked', 'phantom', 'kick', 'solid_wall', 'gate_a', 'gate_b', 'gate_key']);
const rows = [];
const GIVEN = new Set(LEVELS.map((l) => l.hue).filter(Boolean));
LEVELS.forEach((lvl, i) => {
  const tag = lvl.name.slice(0, 3);
  const count = (type) => lvl.entities.filter((e) => e.type === type).length;
  const kind = (k) => lvl.blocks.filter((b) => b.kind === k).length;
  if (lvl.id !== i) bad(`${tag}: id ${lvl.id} is not its place in the list (${i})`);
  if (!CONST.REALMS[lvl.realm]) bad(`${tag}: unknown realm '${lvl.realm}'`);
  for (const e of lvl.entities) if (!ENTITY_TYPES.has(e.type)) bad(`${tag}: entity type '${e.type}' has no entry in src/game/props.js`);
  for (const b of lvl.blocks) if (!BLOCK_KINDS.has(b.kind)) bad(`${tag}: unknown block kind '${b.kind}'`);
  for (const e of lvl.entities) if (![e.x, e.y, e.z].every(Number.isFinite)) bad(`${tag}: a ${e.type} has no proper position`);
  const gates = new Set(lvl.blocks.filter((b) => b.kind.startsWith('gate_')).map((b) => b.kind));
  const channels = new Set(lvl.entities.filter((e) => e.channel).map((e) => e.channel));
  if (gates.has('gate_a') && !channels.has('a')) bad(`${tag}: gate_a has nothing on channel 'a' to open it`);
  if (gates.has('gate_b') && !channels.has('b')) bad(`${tag}: gate_b has nothing on channel 'b' to open it`);
  if (gates.has('gate_key') && count('relic') === 0) bad(`${tag}: a relic gate but no relics`);
  if (count('plate') > count('crate')) bad(`${tag}: ${count('plate')} plates but ${count('crate')} crates`);
  // Re-attuning, upgrades and perks happen only at altars, so every stage has one
  if (count('altar') === 0) bad(`${tag}: no altar`);
  // A stage's hue is the essence its first clear gives (the Citadel gives none)
  if (lvl.hue && !ELEMENTS[lvl.hue]) bad(`${tag}: unknown hue '${lvl.hue}'`);
  if (!lvl.hue && !['citadel', 'summit'].includes(lvl.realm)) bad(`${tag}: no hue`);
  // An Element Bridge must answer to a hue some stage gives, or it can never be woken
  for (const r of lvl.entities.filter((e) => e.type === 'resonator')) {
    if (!r.elements.some((el) => GIVEN.has(el))) bad(`${tag}: its Element Bridge wakes for ${r.elements.join(', ')}, and no stage gives any of those`);
  }
  if (count('portal') === 0 && !lvl.boss) bad(`${tag}: no portal and no boss, so no way to finish`);
  if (count('cache') !== count('resonator')) bad(`${tag}: ${count('cache')} caches but ${count('resonator')} resonators`);
  for (const r of gateLedges(lvl)) {
    if (r.porch < GATE_PORCH - 0.05) bad(`${tag}: only ${r.porch.toFixed(2)} of open ground past the ${r.gate.kind} at x ${r.gate.x.toFixed(1)} (needs ${GATE_PORCH})`);
  }
  rows.push(`${tag} ${lvl.name.slice(5).padEnd(24)} ${lvl.realm.padEnd(9)} blocks ${String(lvl.blocks.length).padStart(2)}  shards ${count('shard')}  relics ${count('relic')}  crates ${count('crate')}`
    + `  gates ${gates.size}  enemies ${String(count('enemy')).padStart(2)}  moving ${kind('moving')}  crumble ${kind('crumble')}${lvl.course ? '  air course' : ''}${lvl.boss ? `  boss ${lvl.boss.kind}` : ''}`);
});

// --- Moving platforms ----------------------------------------------------------------------------
// A platform's run must stop at the edge of the island it docks with. One that carries on
// slides inside it, which reads as a collision bug. (Up to 0.1 is allowed: it hides the seam.)
const STEPS = 64;
const placeAt = (b, i) => {
  if (b.kind !== 'moving') return b;
  const [ox, oy, oz] = moverOffset(b, (i / STEPS) * Math.PI * 2);
  return { x: b.x + ox, y: b.y + oy, z: b.z + oz };
};
for (const lvl of LEVELS) {
  lvl.blocks.forEach((m, mi) => {
    if (m.kind !== 'moving') return;
    lvl.blocks.forEach((o, oi) => {
      // Two movers are tried at every pair of points in their cycles, and reported once
      if (oi === mi || (o.kind === 'moving' && oi < mi)) return;
      let deepest = 0;
      for (let i = 0; i < STEPS; i++) {
        const pm = placeAt(m, i);
        for (let j = 0; j < (o.kind === 'moving' ? STEPS : 1); j++) {
          const po = placeAt(o, j);
          deepest = Math.max(deepest, Math.min(
            (m.w + o.w) / 2 - Math.abs(pm.x - po.x),
            (m.h + o.h) / 2 - Math.abs(pm.y - po.y),
            (m.d + o.d) / 2 - Math.abs(pm.z - po.z),
          ));
        }
      }
      if (deepest > 0.1) bad(`${lvl.name.slice(0, 3)}: the moving platform at x ${m.x} slides ${deepest.toFixed(2)} into the ${o.kind} at x ${o.x.toFixed(1)}: shorten its run`);
    });
  });
}

// --- Shard positions -----------------------------------------------------------------------------
// A found shard is saved as "<stage>:<its index in the stage's entities>". Moving a shard to a
// different index would hand players a shard they already hold, or hide one they found.
const shardFile = path.join(ROOT, 'scripts', 'shard-index.json');
const shardsNow = {};
for (const lvl of LEVELS) shardsNow[lvl.id] = lvl.entities.map((e, i) => (e.type === 'shard' ? i : -1)).filter((i) => i >= 0);
if (args.has('--update-shards') || !existsSync(shardFile)) {
  writeFileSync(shardFile, JSON.stringify(shardsNow, null, 0).replace(/\],/g, '],\n ') + '\n');
  console.log('shard positions recorded in scripts/shard-index.json');
} else {
  const recorded = JSON.parse(readFileSync(shardFile, 'utf8'));
  for (const lvl of LEVELS) {
    const was = (recorded[lvl.id] || []).join(',');
    const now = shardsNow[lvl.id].join(',');
    if (was !== now) bad(`${lvl.name.slice(0, 3)}: shards moved in the entity list (${was || 'none'} -> ${now || 'none'}). Put new entities after the old ones, or run with --update-shards if saves may be broken`);
  }
}

// --- Evolutions ----------------------------------------------------------------------------------
const evos = Object.values(EVOLUTIONS);
for (const [key, e] of Object.entries(EVOLUTIONS)) {
  if (key !== e.id) bad(`evolution '${key}' has id '${e.id}'`);
  for (const stage of [0, 5, 11, 17]) {
    let ok = false;
    try { ok = !!getVexForm(e.id, stage).name; } catch { ok = false; }
    if (!ok) bad(`no rival form for '${e.id}' at stage ${stage}`);
  }
}

// --- Music and sound effects ---------------------------------------------------------------------
for (const [name, raw] of Object.entries(SOUNDTRACKS)) {
  const steps = raw.lead.length;
  if (steps % 16) bad(`song '${name}': the melody is ${steps} steps, not a whole number of two-bar phrases`);
  if (raw.chords && words(raw.chords).length !== steps / 4) bad(`song '${name}': ${words(raw.chords).length} chord names for ${steps / 4} half bars`);
  if (raw.arp && raw.arp.length !== steps) bad(`song '${name}': the arpeggio is ${raw.arp.length} steps but the melody is ${steps}`);
  if (!raw.chords && !raw.arp) bad(`song '${name}': neither chords nor an arpeggio to read them from`);
  const song = prepareSong({ ...raw });
  if (song.harmony.some((c) => !c)) bad(`song '${name}': a half bar has no chord`);
  for (const [pat, per] of [['bassSteps', 16], ['seqSteps', 16], ['keysSteps', 8], ['kit', 8]]) {
    if (song[pat].length % per) bad(`song '${name}': ${pat} is ${song[pat].length} long, not a whole number of bars (${per} a bar)`);
  }
}
for (const [key, realm] of Object.entries(CONST.REALMS)) if (!SOUNDTRACKS[realm.music]) bad(`realm '${key}' plays an unknown song '${realm.music}'`);

let source = '';
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (name.endsWith('.js')) source += readFileSync(p, 'utf8');
  }
})(path.join(ROOT, 'src'));
for (const m of source.matchAll(/audio\.play\('(\w+)'\)/g)) if (!SFX[m[1]]) bad(`a sound effect '${m[1]}' is played but not in src/audio/sfx.js`);
for (const m of source.matchAll(/playMusic\('(\w+)'\)/g)) if (!SOUNDTRACKS[m[1]]) bad(`a song '${m[1]}' is played but not in src/audio/songs.js`);

// --- Report --------------------------------------------------------------------------------------
if (args.has('--table')) console.log(rows.join('\n') + '\n');
const shardTotal = Object.values(shardsNow).reduce((n, l) => n + l.length, 0);
console.log(`check:data  ${LEVELS.length} stages, ${shardTotal} stage shards, ${evos.length} evolutions (${Object.values(TIER_PERKS).flat().length} perks, ${UPGRADES.length} upgrades), `
  + `${Object.keys(SOUNDTRACKS).length} songs, ${Object.keys(SFX).length} sound effects`);
if (problems.length) {
  console.log(`\nPROBLEMS (${problems.length})`);
  for (const p of problems) console.log('  ' + p);
  process.exit(1);
}
console.log('all good');
