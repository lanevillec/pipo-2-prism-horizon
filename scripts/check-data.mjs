// Checks the game's data without a browser: stages, shard positions, gates, evolutions, songs.
// Run with `npm run check:data` (add `-- --table` for the stage table, `-- --update-shards`
// after deliberately adding or moving shards). Exits non-zero if anything is wrong.
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LEVELS, AREAS, GATE_PORCH, gateLedges } from '../src/levels/index.js';
import { PROPS } from '../src/game/props.js';
import { CONST } from '../src/constants.js';
import { EVOLUTIONS, TIER_PERKS, UPGRADES, getVexForm } from '../src/evolutions.js';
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
LEVELS.forEach((lvl, i) => {
  const tag = lvl.name.slice(0, 3);
  const count = (type) => lvl.entities.filter((e) => e.type === type).length;
  const kind = (k) => lvl.blocks.filter((b) => b.kind === k).length;
  if (lvl.id !== i) bad(`${tag}: id ${lvl.id} is not its place in the list (${i})`);
  if (!CONST.BIOMES[lvl.biome]) bad(`${tag}: unknown biome '${lvl.biome}'`);
  if (!AREAS.some((a) => a.id === lvl.area)) bad(`${tag}: unknown area ${lvl.area}`);
  for (const e of lvl.entities) if (!ENTITY_TYPES.has(e.type)) bad(`${tag}: entity type '${e.type}' has no entry in src/game/props.js`);
  for (const b of lvl.blocks) if (!BLOCK_KINDS.has(b.kind)) bad(`${tag}: unknown block kind '${b.kind}'`);
  for (const e of lvl.entities) if (![e.x, e.y, e.z].every(Number.isFinite)) bad(`${tag}: a ${e.type} has no proper position`);
  const gates = new Set(lvl.blocks.filter((b) => b.kind.startsWith('gate_')).map((b) => b.kind));
  const channels = new Set(lvl.entities.filter((e) => e.channel).map((e) => e.channel));
  if (gates.has('gate_a') && !channels.has('a')) bad(`${tag}: gate_a has nothing on channel 'a' to open it`);
  if (gates.has('gate_b') && !channels.has('b')) bad(`${tag}: gate_b has nothing on channel 'b' to open it`);
  if (gates.has('gate_key') && count('relic') === 0) bad(`${tag}: a relic gate but no relics`);
  if (count('plate') > count('crate')) bad(`${tag}: ${count('plate')} plates but ${count('crate')} crates`);
  if (count('portal') === 0 && !lvl.boss) bad(`${tag}: no portal and no boss, so no way to finish`);
  if (count('cache') !== count('resonator')) bad(`${tag}: ${count('cache')} caches but ${count('resonator')} resonators`);
  for (const r of gateLedges(lvl)) {
    if (r.porch < GATE_PORCH - 0.05) bad(`${tag}: only ${r.porch.toFixed(2)} of open ground past the ${r.gate.kind} at x ${r.gate.x.toFixed(1)} (needs ${GATE_PORCH})`);
  }
  rows.push(`${tag} ${lvl.name.slice(5).padEnd(24)} ${lvl.biome.padEnd(9)} blocks ${String(lvl.blocks.length).padStart(2)}  shards ${count('shard')}  relics ${count('relic')}  crates ${count('crate')}`
    + `  gates ${gates.size}  enemies ${String(count('enemy')).padStart(2)}  moving ${kind('moving')}  crumble ${kind('crumble')}${lvl.course ? '  air course' : ''}${lvl.boss ? `  boss ${lvl.boss.kind}` : ''}`);
});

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
  for (const p of e.parents || []) if (!EVOLUTIONS[p]) bad(`evolution '${e.id}' has an unknown parent '${p}'`);
  if (e.tier > 0 && !(e.parents || []).length) bad(`evolution '${e.id}' cannot be reached: no parents`);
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
for (const [key, biome] of Object.entries(CONST.BIOMES)) if (!SOUNDTRACKS[biome.music]) bad(`biome '${key}' plays an unknown song '${biome.music}'`);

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
