# Testing

There are no unit tests. The game is checked by tools that drive the real thing: the same
physics, collision, gates and audio graph the player gets. This page lists them, when to run
which, and how to read the results.

## Two rules first

1. **Never test on the port someone is playing on.** `npm run dev` serves port 4174, and a save
   game lives in that address's browser storage. Checks reload stages and start new games, so
   they run on their own port: `npm run dev:test` serves `http://127.0.0.1:4175`. Browser
   storage is separate per port, so nothing a check does there can touch a real save. The dev
   harness refuses to run on an address that holds a save unless `&force=1` is added.
2. **A level or physics change is checked on every stage, not just the one edited.** A change to
   jump height, a collision rule or a shared piece moves things in all 18.

## What to run when

| You changed | Run |
| --- | --- |
| Anything | `npm run check`, `npm run build` |
| A refactor that should change nothing | the fingerprints, before and after (`?dev=prints`) |
| A stage's layout | `?dev=gates`, `?dev=routes&stages=N`, `?dev=locks&stages=N` |
| Physics, collision, a shared stage piece, the generated passes | `?dev=routes` and `?dev=locks` on all stages, `?dev=courses` |
| An air course or its pieces | `?dev=courses` |
| Music, a sound effect or the audio engine | `?dev=audio`, then listen |
| The interface, its markup or its stylesheet | `?dev=ui`, at the desktop size and the phone sizes |
| A power or form | play it; `?dev=powers` shows which forms changed |
| The map's rules or how forms follow from hues | `npm test` |
| Art, palettes, sprites | look at it (`?dev=at`); `?dev=pixels` shows which stages changed |
| Anything that might cost frame time | `?dev=perf` |

## Checks that run in Node

```bash
npm run check        # all three of the below
npm test             # the rules of the map and of Pipo's form (test/*.test.mjs, Node's test runner)
npm run check:code   # undefined names, imports of things that do not exist, unused code and styles
npm run check:data   # stages, gate porches, shard positions, evolutions, songs, sound names
npm run build        # the production build Netlify runs
```

`check:code` (`scripts/check-code.mjs`) parses every file in `src/`. Its errors are real bugs: a
name that is used but never defined throws the first time that line runs, which for a rarely
used branch can be weeks later. It also lists unused imports and variables, exports nothing
imports, methods nothing calls, and style rules for classes that appear nowhere. The baseline is
zero of each, so anything it prints is new. (In `src/dev` an export nothing imports is not
reported: those are the functions meant to be called from the console.)

`check:data` (`scripts/check-data.mjs`) imports the level, evolution and song data and checks
what can be checked without playing: every gate has a trigger, every entity type has a
behaviour, every gate has its open ground, every song's patterns fit its bars, every sound name
that is played exists. `npm run check:data -- --table` prints a table of all stages.

It also guards the save file. A found shard is saved by its position in the stage's entity
list, and `scripts/shard-index.json` records those positions. If a shard's position shifts, the
check fails. See "Shards" in [how-to.md](how-to.md).

## Checks that run in the browser

Start the test server (`npm run dev:test`) and open one of these. A panel shows progress and
results; the same results are in `window.__dev` and in `localStorage` under `pipo2-dev-<name>`.

| Address (after `http://127.0.0.1:4175/`) | What it checks | Time |
| --- | --- | --- |
| `?dev=gates` | 3 units of open ground past every gate | instant |
| `?dev=courses` | every air course can be flown to its crown, with fast and slow thumbs | 10 s |
| `?dev=routes` | every stage can be finished by the starting form | about an hour (40 min split over two tabs) |
| `?dev=locks` | no gate can be skipped (a 40 s smoke test per stage; see below) | 6 min |
| `?dev=audio` | every track's level, peak and clipping; every sound effect against its record | several minutes |
| `?dev=quick` | `gates`, `courses` and `audio` in one go | several minutes |
| `?dev=perf` | milliseconds per frame in every stage (limits: 4 ms logic, 10 ms a frame, on a desktop) | 20 s |
| `?dev=trace`, `?dev=powers`, `?dev=pixels`, `?dev=ui` | fingerprints (below) | 10 to 30 s each |
| `?dev=prints` | all four fingerprints, one page load each | 90 s |
| `?dev=at&stage=3&x=40&y=6&z=0` | not a check: puts Pipo at a spot to look at | |

Options: `&stages=3-5` or `&stages=0,6,9` limits `routes`, `locks` and `perf`;
`&budget=1800` gives each stage that many seconds in `routes` (900 if not given) and `locks`
(40 if not given); `&frames=360` sets how long each part of `trace` plays; `?dev=at` also takes
`&evo=spark` (the form to stand there as) and `&foes=1` (keep the enemies).

The harness is `src/dev/harness.js`. It only exists on the dev server; the production build
leaves it out.

### Fingerprints: proving a refactor changed nothing

Four checks record what the game does and compare it later. Three play fixed scripts with
seeded random numbers and fold everything that happens into one number per stage or form; the
fourth reads the interface. Same code, same record.

- `?dev=trace`: each stage, played for about 18 seconds of button mashing from three places,
  with enemies, powers and bosses. Positions, health, shots and experience are folded in.
- `?dev=powers`: each of the 51 forms casts its Power, Apex Skill and Pulse, on the ground and
  in the air, next to enemies. Button labels are folded in too.
- `?dev=pixels`: each stage drawn at three places, every pixel folded in.
- `?dev=ui`: every screen of the interface (title, play, dialogue, the map, the four tabs of the Pipo
  screen, pause, victory, each with touch controls on and off), with every
  element's position, text and computed style. A difference is listed by screen, element and
  property. The record is kept per window size.

To use them: open each with `&save=1` before the change (it records), make the change, then
open `?dev=prints`, which runs all four one after another and ends with a line for each. Any
stage, form or element that differs is listed. Record and compare in the same tab without
resizing it, because `pixels` and `ui` depend on window size. Each fingerprint needs a freshly
loaded page (what one run leaves behind changes the next), which is why `prints` is a chain of
page loads and not one script.

The interface has layouts for small screens that a desktop window never shows. To record or
compare `ui` at a phone size without resizing the window (which would spoil the `pixels`
record), load the check in a frame of that size from the console of the test tab:

```js
const f = document.createElement('iframe');
f.style.cssText = 'position:fixed;left:0;top:0;width:844px;height:390px;border:0;z-index:99999';
f.src = '/?dev=ui&force=1';          // add &save=1 to record
document.body.appendChild(f);        // when f.contentWindow.__dev.done, read its panel; f.remove()
```

The sizes used so far: 844x390 (a phone held sideways), 390x844 (upright) and 700x500.

The sound effects have a record too: `?dev=audio&save=1` stores a fingerprint of every
effect's samples, and `?dev=audio` compares against it from then on.

They are for refactors. A deliberate change to movement, a stage, a power or the art is supposed
to change them; then they are still useful for seeing exactly which stages or forms were
touched.

### The route audit

`src/dev/routeAudit.js` answers "can this stage be finished?" by flooding outward from the spawn
point with the real game. From every spot Pipo can stand on it tries walking and jumping in
eight directions, steering in mid-air after a launch, kicking off kick walls and pulsing. Gates
open only when their real trigger is reached. It plays the starting form (one jump, the Pulse),
so a pass means no evolution is ever required.

Reading a row: `finish` must be `yes`. `spots` (in the row's data in `window.__dev`, not in the
printed line) is how many places it stood on, and it is reproducible: the audit starts every stage from the same clock and the same random seed, so the
same code and level data always give the same number, in any tab and any order. A changed
number means reachability changed. `relics` and `shards` say how many it happened to
collect. A shard it missed is not a failure: the flood only reports what it flew through, and
some shards are meant for evolved forms. It skips enemies and bosses, and it assumes a crate can be pushed onto a plate once both have been
reached at the same height.

`?dev=locks` runs the same flood with the puzzles left unsolved: Pipo never pulses, the crates
are frozen and relics never count. (A lever he can walk into still flips, as it does in play.)
It passes when the exit is **not** reached in any stage that has a gate. A failure names the gate that was
skipped and the two spots the route passed between. By default it gives each stage 40 seconds,
which on the slow stages ends before the flood has even reached the first gate (the row says
how far it got). That is a smoke test. After changing a stage's layout run
`?dev=locks&stages=N&budget=1800`: the flood then runs until it has nowhere left to go, and the
row should say so, with its furthest point about a unit short of the first unsolved gate. That
proves that gate; test a later one by hand (stand past the earlier ones with `?dev=at` and try
to get by). The thorough pass over all twelve gated stages takes about 40 minutes in two tabs;
the slowest stage (5-2) needs 11 minutes.

Practical notes, learned the slow way:

- **Time.** Most stages take 15 s to 5 min. The slow ones are 1-1 and 2-1 (about 10 min each)
  and 4-1 and 6-1 (about 7 min). Give them room: `&budget=1800`. A stage that reports
  `TIMED OUT` has not failed, it has not finished; run it again with a larger budget.
- **Two tabs.** Two tabs on the same port run side by side at full speed. Split the list
  between them with the slow stages spread out, for example
  `?dev=routes&stages=0,6,1,2,4,5,7,8&budget=1800` and
  `?dev=routes&stages=3,15,9,10,11,12,13,14,16,17&budget=1800`.
- **Do not edit `src/` while it runs.** Vite reloads the page on any change and the audit is
  gone. To keep working during a long audit, run it from a frozen copy:

  ```bash
  git commit -am "wip"                       # the copy is taken from a commit
  git worktree add --detach ../pipo-audit HEAD
  # Windows: link node_modules instead of installing again
  cmd //c "mklink /J ..\pipo-audit\node_modules node_modules"
  (cd ../pipo-audit && npx vite --host 127.0.0.1 --port 4176 --strictPort)
  # ... open http://127.0.0.1:4176/?dev=routes ...
  # afterwards: stop the server, then
  cmd //c "rmdir ..\pipo-audit\node_modules"
  git worktree remove --force ../pipo-audit
  ```
- **Geysers.** The audit starts every attempt with each geyser a moment from erupting, as a
  player who waited for it would find it. A new timed piece needs the same treatment in
  `place()` in `routeAudit.js`, or the flood will only ever meet it at one point of its cycle.

### Air courses

`?dev=courses` (`src/dev/courseCheck.js`) flies each of the six air courses the way a player
does: climb between the kick walls, board the wheel, leap to the bubble, land on the perch, take
the crown. It flies each twice, once kicking at once and once waiting a quarter of a second on
each wall like a slow thumb. All 12 runs must end with the crown.

### Audio

`?dev=audio` renders 18 seconds of every track offline through the real mixer
(`src/dev/audioCheck.js`) and measures it. It passes when nothing clips, the peak is under
-12 dB and the level is between -36 and -29 dB RMS. It then renders each of the 24 sound
effects the same way: each must be audible (a peak between -60 and -3 dB) and, once recorded,
identical to its record. That second half exists because the effects once went silent for a
whole round of music work: their output was left unconnected and the error was swallowed. As of December 2026 the nine tracks sit
between -31.3 and -33.3 dB RMS with peaks under -16.5 dB.

For mixing, from the console on the test port:

```js
const a = await import('/src/dev/audioCheck.js');
await a.renderTrack('sunken', 30);            // level, peak, clipping, bass share, width, five bands
await a.soloLevels('sunken', 20);             // the level of each part alone:
                                              // lead, seq, keys, pad, bass, kit, perc
```

Offline rendering is slow, so start it and come back. Measurements say whether a mix is
balanced and safe. They do not say whether it sounds good: listen before shipping music.

To check the live scheduler, click the page so audio starts, switch tracks with
`__PIPO2_GAME__.audio.playMusic('glacier')`, and watch the console. The scheduler swallows
errors inside a `try`, so wrap `_scheduleStep` to count them when hunting a bug.

### Poking at one mechanic

For a single piece (does this geyser throw Pipo onto that ledge?) drive the game from the
console on the test port:

```js
const g = __PIPO2_GAME__;
g.saveGame = () => {}; g.ui.startDialogue = (l, done) => done && done();
g.loadStage(3, false);
const step = Object.getPrototypeOf(g).update.bind(g);
g.update = () => {};                 // take the frame loop's hands off
g._renderFrame = () => {};
Object.assign(g.player, { x: 13.6, y: 0.8, z: -3.8, vx: 0, vy: 0, vz: 0 });
g.input.joyX = 1;                    // hold right
for (let f = 0; f < 240; f++) { g.mode = 'playing'; step(1 / 60); }
[g.player.x, g.player.y, g.player.z, g.player.onGround];
```

Reload the page afterwards. To look rather than measure, use `?dev=at` and take a screenshot.

`dev/forms.html` (open `/dev/forms.html` on the dev server) shows every form of Pipo and Vex on
one sheet, for art work.

## The last full run

5 December 2026, after the simplification pass (enemy and boss tables, the player update split
into steps, one rule per selector in the stylesheet, dead code out): `check` clean; all four
fingerprints identical before and after every step; level, evolution and story data identical;
all 24 sound effects sample for sample the same on the old and new engine; nine tracks in
range; 12 of 12 air courses; gates clean; every stage `yes` in the route audit; the lock pass
clean on the 12 stages with gates at its default 40 seconds (its run to exhaustion, below, is
from earlier the same day, before the pass); `perf` at 0.9 to 1.4 ms of logic a frame.

Seconds and shards collected per stage in that audit, for comparison next time. The audit is
reproducible now, so a different shard count means reachability changed (6-1 collected 2 of 3
in the run before it was made reproducible):

| | -1 | -2 | -3 |
| --- | --- | --- | --- |
| Realm 1 | 491 s, 2/2 | 174 s, 2/2 | 13 s, 2/2 |
| Realm 2 | 556 s, 2/3 | 57 s, 3/3 | 50 s, 2/2 |
| Realm 3 | 291 s, 4/4 | 206 s, 2/3 | 17 s, 3/3 |
| Realm 4 | 398 s, 3/4 | 261 s, 2/3 | 15 s, 2/3 |
| Realm 5 | 68 s, 4/4 | 294 s, 2/3 | 22 s, 2/3 |
| Realm 6 | 389 s, 3/3 | 162 s, 3/4 | boss arena |

The thorough lock pass, with the reproducible audit (so these `spots` are a baseline): where
the flood ran out of places, the gate that stopped it, and the spots it stood on.

| Stage | Stopped at x | Gate | Spots | Seconds |
| --- | --- | --- | --- | --- |
| 1-1 | 43.9 | A at 44.8 | 504 | 393 |
| 1-2 | 61.3 | relic gate at 62.2 | 403 | 453 |
| 1-3 | 23.1 | A at 24.0 | 186 | 54 |
| 2-1 | 27.9 | A at 28.8 | 325 | 461 |
| 2-2 | 65.8 | relic gate at 66.8 (A opens from its lever) | 589 | 286 |
| 3-1 | 47.4 | A at 48.4 | 469 | 228 |
| 3-2 | 47.4 | relic gate at 48.4 | 399 | 476 |
| 4-1 | 50.9 | A at 51.8 | 407 | 367 |
| 4-2 | 25.1 | relic gate at 26.0 | 219 | 423 |
| 5-1 | 45.5 | A at 46.4 | 360 | 44 |
| 5-2 | 46.9 | relic gate at 47.8 | 475 | 663 |
| 6-1 | 24.8 | A at 25.8 | 248 | 298 |

One thing that run taught: before the audit was made reproducible, the page's own frame loop
nudged the world between its steps, and the same code could collect 3 of 3 shards in 2-1 on
one run and 2 of 3 on the next. Old and new code were compared with the frame loop held off
and gave identical results.
