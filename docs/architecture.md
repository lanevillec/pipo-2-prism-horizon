# How the code is laid out

Pipo 2 is a platformer drawn as a pixel-art diorama. The world is 3D (Three.js): blocks have
width, height and depth, and Pipo moves in all three. It is shown through a fixed oblique camera
with no lighting, so every surface is hand-drawn pixel art at a whole-number scale. Everything
you see and hear is generated in code. There are no image or sound files.

There is no framework and no build step beyond Vite. Plain ES modules, one dependency (`three`).

## The map

```
index.html            the page: canvas mount, HUD, menus, touch controls (all static markup)
src/main.js           start-up: builds input, audio, UI and the game, runs the frame loop
src/constants.js      physics numbers, timings, the realm list
src/evolutions.js     the 64 forms, the ten elements, upgrades, perks, the rival's forms
src/story.js          all dialogue
src/input.js          keyboard + touch stick and buttons -> one move vector and four actions
src/ui.js             everything in the DOM: HUD, toasts, dialogue, evolve and pause menus
src/hints.js          strips keyboard tags from on-screen text for touch players
src/avatars.js        HUD portraits and the victory card
src/gpuPool.js        shared materials, and disposal when a stage unloads
src/style.css         the UI theme (colours and fonts are variables at the top)

src/game/             the game itself: one class, Game3D, split by concern
  game3d.js             construction, the frame loop, drawing, camera, menus and shortcuts
  progress.js           the save file; stats, evolving, upgrades, experience, energy
  stage.js              builds a stage from level data; moves its blocks each frame
  player.js             Pipo: movement, jumping, collision, damage, respawning
  depthAids.js          drop shadows, landing ring and arc, lock-on frame, see-through walls
  powers.js             the POWERS and APEX_SKILLS tables; Pulse, Power, slam, Apex
  props.js              the PROPS table (every stage piece) and the crates
  enemies.js            enemies and the hand-off to the boss
  effects.js            shots, strikes, particles, shockwaves, popups
  boss3d.js             the guardians and Vex
  shared.js             small definitions more than one file needs

src/levels/           the 18 stages
  builders.js           isl(), plat(), wall(), mov(), gateBarrier(), dewLine(), dewArc()
  realm1-sunpetal.js .. realm6-citadel.js     three hand-placed stages each
  passes.js             generated content: side routes, air courses, bubble lines, gate porches
  index.js              LEVELS (all stages, finished) and AREAS

src/audio/            the synthesizer (Web Audio)
  songs.js              the soundtrack as written: melody, chords, patterns per track
  arrange.js            turns a written song into the band's parts
  engine.js             the mixer, the tape chain, the scheduler and the instruments
  sfx.js                the sound effects, by name
  notes.js              note names and pitch helpers

src/pixel/            the art
  view.js               the oblique projection and pixel snapping
  palette.js            ART_BIOMES: each realm's colours; dithering and colour helpers
  pixelArt.js           drawing routines: Pipo, Vex, guardians, enemies, pickups, tiles
  blobBody.js           the body shape of each element and tier
  elementArt.js         what each element wears (crests, wings, auras)
  sprites.js            turns drawings into Three.js sprites; PROP_SPECS, enemy sizes
  blocks.js             blocks, crates and the sea
  decor.js              scenery scattered on islands; landmarks
  backdrop.js           skies and horizons
  fx.js                 element effects: bursts, pillars, rings, shots

src/dev/              checks that run in the browser on the dev server (never shipped)
scripts/              checks and tools that run in Node
docs/                 this folder
dev/forms.html        a sheet of every form of Pipo and Vex
```

## How the game class is put together

`Game3D` is one object holding all the state of a run: `player`, `blocks`, `props`, `crates`,
`enemies`, `projectiles`, `boss`, `progress` (the save), `mode`, `time`. Its hundred or so methods
are grouped into the files of `src/game/`. Each file exports an object of methods
(`playerMethods`, `stageMethods`, ...), and the last lines of `game3d.js` install them all on the
class. Inside any of them `this` is the game, exactly as if they were written in one class body.

So to find where something happens, find the file for the concern and search for the method.
To add a method, put it in the file it belongs to. A new file needs one import and one line in
the `Object.assign` at the bottom of `game3d.js`.

Two parts are tables rather than methods, because they are what grows:

- `POWERS` and `APEX_SKILLS` in `powers.js`: one entry per power (its ability flag, its button
  labels, what casting it does).
- `PROPS` in `props.js`: one entry per stage piece (what it does each frame, when pulsed, when
  shot, when its cooldown ends).

## One frame

`main.js` calls `game.update(dt)` on every animation frame. In play it runs, in this order:

1. `_updateBlocks` moves lifts and wheels, crumbles and reforms decks, opens gates.
2. `_updatePlayer` reads input, moves Pipo, resolves collisions, fires the buttons, and updates
   the depth aids and Pipo's sprite.
3. `_updateCrates`, `_updateProps`, `_updateEnemies`, `_updateBoss`.
4. `_updateStrikes`, `_updateProjectiles`, `_updateVfx`.
5. `_updateCamera`, then the HUD.
6. `_renderFrame` snaps everything to whole pixels, paints the backdrop, renders.

`dt` is clamped to 0.05 s. Pipo's own movement runs at `CONST.PLAYER_PACE` (0.86) of real time,
so jumps cover the same ground as at full speed but leave more time to steer.

`game.mode` is one of `title`, `playing`, `dialogue`, `modal`, `paused`, `victory`. Only
`playing` advances the world.

## The view

Set in `pixel/view.js`. Anything facing the camera is drawn at `PPU` = 16 pixels per world unit;
depth (z) is drawn at `TOP_PPU` = 8, half scale, sheared up the screen. Consequences that matter
when building levels:

- x runs left to right along the stage, y is up, z is depth. Negative z is further away.
- A wall hides the ground behind it for half its height. A gate's walls are 5.5 tall and hide
  2.75 units, which is why every gate keeps 3 units of open ground past it (`GATE_PORCH`).
- Depth is the hardest axis to judge by eye. Pickups are forgiving in z, required jumps mostly
  run along x, and the depth aids exist to make landings readable.

The scene renders at about 270 rows and is scaled up by a whole number of device pixels
(`resize()` in `game3d.js`; the "Pixels" setting picks 216, 270 or 340 rows).

## Level data

A stage is a plain object: `id`, `area`, `name`, `biome`, `spawn`, `hint`, `blocks`, `entities`,
and optionally `landmarks` and `boss`. Blocks and entities are plain objects too, mostly made
with the builders. `passes.js` then appends the generated parts. `stage.js` turns the result
into live objects in `loadStage`. The details and the rules are in [how-to.md](how-to.md).

## The save

One JSON object in `localStorage` under `CONST.SAVE_KEY`, created by `_createFreshProgress` in
`progress.js`. New fields get their default from that function when an older save is loaded.
Found shards are recorded as `"<stage>:<index in the stage's entities>"`, which is why shard
positions in the entity lists must not shift (see how-to).

## Performance, measured

`?dev=perf` on the dev server times every stage. On the development laptop (December 2026):
game logic 1.0 to 1.7 ms a frame (2.5 in the final fight), a whole frame with drawing 3.5 to
5.7 ms, 70 to 150 draw calls. A 60 Hz frame allows 16.7 ms; a phone is several times slower.

Where the logic time goes in a typical stage: repainting Pipo's sprite every frame (about
0.5 ms: stage pieces and enemies step at 20 pictures a second, Pipo is redrawn at 60),
predicting the landing while airborne (about 0.3 ms), everything else together under 0.3 ms.
If a phone ever struggles, those two are the places to look.
