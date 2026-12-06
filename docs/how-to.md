# How to change things

Recipes for the changes this game gets most often. Each says where the code is, the rules that
are easy to break, and what to run afterwards. The checks themselves are described in
[testing.md](testing.md); the layout of the code in [architecture.md](architecture.md).

## Change or add a stage

Stages live in `src/levels/`, three to a realm file. A stage is a plain object:

```js
{
  id: 4, name: '2-2: Vault of Echoes', realm: 'sunken',   // a key of CONST.REALMS
  spawn: [0, 0.2, 0], voidY: -10,
  hint: 'Shown when the stage starts.',
  blocks: [ isl(0, 0, 0, 8.2, 8.0), plat(11.9, 4.4, -2.8, 5.0, 3.0), ...gateBarrier(49, 2.2, 0, 5, 'gate_a') ],
  entities: [ { type: 'geyser', x: 7.6, y: 0.8, z: -2.8 }, { type: 'portal', x: 77.7, y: 2.2, z: 0 } ],
  landmarks: [ { kind: 'arch', x: 49, y: 2.2, z: 0, span: 5, height: 3.8 } ],   // scenery only
  boss: { kind: 'king_clack', x: 30, y: 1.6, z: 0, center: [30, 1.6, 0], radius: 8 },   // boss stages only
}
```

x runs along the stage, y is up, z is depth (negative is further away). The builders in
`builders.js` take the height of the **top surface**, which is the number that matters for
jumps: `isl(x, top, z, width, depth)` is solid ground, `plat(...)` a thin deck Pipo can jump up
through, `wall(x, foot, z, width, height, depth, kind)` a standing block, `mov(...)` a sliding
deck. `gateBarrier` returns a gate plus the walls either side of it, so spread it with `...`.

Block kinds: `island`, `ice`, `platform`, `moving`, `crumble`, `hazard`, `cracked` (a Pulse
breaks it), `phantom` (only a phasing form passes), `kick` (a wall to kick off), `solid_wall`,
and the gates `gate_a`, `gate_b` (opened by a switch, plate or conduit with `channel: 'a'` or
`'b'`) and `gate_key` (opened by collecting every relic in the stage). Useful flags on a block:
`bridge: true` (no bubble line is hung under it), `orbit: [rx, ry]` (it rides a wheel).

Entity types are the keys of `PROPS` in `src/game/props.js`, plus `enemy` (with `kind` and
`range`) and `crate`.

Numbers to build with (the starting form, from `constants.js`): a full jump rises about 2.5
and carries about 6 units along at a run; a bounce bubble throws Pipo about 2.7 up, a geyser
4.7 (the ledges it serves sit 3.6 above it), a bounce mushroom about 5.5. He runs 7.4 units a
second. Measure a new jump with the route audit rather than trusting arithmetic.

### The rules

**Shards keep their place in `entities`.** A found shard is saved as
`"<stage>:<index in entities>"`. If a shard ends up at a different index, players who found it
get it offered again, or lose one they never took. So: add new entities at the **end** of the
list (the stage files do this under a "added after the rest" comment), never insert or delete
before a shard, and replace an entity you no longer want with something harmless (a dewdrop)
rather than removing it. `npm run check:data` fails if a shard has moved. When a move is
deliberate (a new stage, or a shard added at the end), run `npm run check:data -- --update-shards`
and commit `scripts/shard-index.json`.

**Three units of open ground past every gate.** A gate's walls hide the ground for 2.75 units
behind them, and a jump that starts where it cannot be seen is unfair. `passes.js` enforces this
when the level list is built: it closes small gaps and shifts everything east of a gate until
the ground is there. So a jump placed right after a gate will not stay where it was written;
give the gate its porch yourself and the layout stays as written. `?dev=gates` and `check:data`
verify it.

**Nothing required may need an evolution.** The route audit plays the starting form. Optional
routes (Element Bridges, phantom walls, high shards) are where forms pay off.

**The required route is about jumping.** Crate puzzles are hard to read in this view; keep them
to one short beat. Jumps that matter run along x, in one depth lane, and land on ground the
player can see.

### What is generated

`passes.js` adds, after the hand-placed content and in this order: the Element Bridge side route
of each stage (`ELEMENT_ROUTES`), the six air courses (`AIR_COURSES`), each realm's extra pieces
(`REALM_EXTRAS`), the gate porches, and a line of bounce bubbles over every wide gap on the main
route. To move or retune one of those, edit its table there, not the stage.

### Afterwards

`npm run check`, then on the test port `?dev=gates`, `?dev=routes&stages=N` and
`?dev=locks&stages=N` for the stage. If the change touched a builder, `passes.js`, or anything
shared, run the audit on all stages. Then play it, at phone size.

## Add a new stage piece

Everything interactive that is not a block, an enemy or a crate is a "prop": pickups, switches,
launchers, the portal. Each realm's signature piece is one.

1. **Behaviour.** Add an entry to `PROPS` in `src/game/props.js`, keyed by the type name:

   ```js
   spring: {
     update(g, pr, { p, evo, dx, dz }) {         // every frame; c has p, evo, dt, dx, dy, dz, dist, reach, magDist
       if (Math.hypot(dx, dz) >= 1.1 || p.vy > 2) return;
       p.vy = 14;
       launch(p, evo);                            // marks the throw so jumps come back
       pr.cooldown = 0.5;                         // counted down for you
       g.audio.play('bounce');
     },
     pulse(g, pr) { ... },                        // optional: a Pulse reached it
     shot(g, pr, shot) { ...; return true; },     // optional: a shot reached it (true = shot is spent)
     rested(g, pr) { ... },                       // optional: its cooldown just ran out
   },
   ```

   `pr` is the live piece: the fields from the level data plus `mesh`, `active`, `collected`,
   `cooldown`. `collect(pr)` takes a pickup out of the stage. `reach` is the distance to Pipo
   with depth counted for less (pickups are forgiving in z); `magDist` is how far his dew magnet
   pulls. An `update` that loads another stage returns `STOP`, as the portal does.
2. **Looks.** Add an entry to `PROP_SPECS` in `src/pixel/sprites.js` (size, anchor, and a draw
   function; states such as `'on'` or `'rumble'` are set with `pr.mesh.userData.setState`), and
   the drawing itself beside the others.
3. **Landing prediction.** If it catches Pipo in mid-air and throws him on (as bubbles, boost
   rings, updrafts and mushrooms do), add it to the "lifts" in `_predictLanding`
   (`src/game/depthAids.js`) so the landing ring shows where he will really come down.
4. **The route audit.** If it runs on a timer, reset it in `place()` in
   `src/dev/routeAudit.js` the way geysers are, so the audit meets it at its best moment.
5. Place it in a stage, then run the stage checks above.

A timed piece should read the shared clock (`g.time + (pr.offset || 0)`) rather than keep its
own, so a row of them never drifts out of rhythm.

## Add or change a Power or Apex Skill

All in `src/game/powers.js`. A form gets a power by having its ability flag set in
`src/evolutions.js`; the table entry says what the power is:

```js
{
  id: 'cryoLance', label: 'Cryo Lance', short: 'LANCE',     // short is the touch button's text
  cast(g, { p, evo, ab, el, fx, fz }) {                     // fx, fz: the way Pipo faces
    g.audio.play('shoot');
    g.fx.burst(el, p.x + fx * 0.9, p.y + 0.65, p.z + fz * 0.9, { size: 48, life: 0.28 });
    g.spawnPlayerProjectile(p.x, p.y + 0.65, p.z, fx * 16, 0, fz * 16, '#8cf2ff',
      g.rollDamage(1.35, true), { chill: true, splits: true });
  },
},
```

- **Order is priority.** A form with several power flags gets the first entry that matches.
- Energy (16 for a Power, 28 for an Apex Skill) and the cooldown are handled before `cast`.
  An Apex Skill's shared opening (freeze, flash, shake) has already played, and its cast also
  receives `crown(count, radius)` for a ring of pillars.
- A new flag also needs a default in `ab()` at the top of `evolutions.js`.
- Building blocks: `g.spawnPlayerProjectile(x, y, z, vx, vy, vz, colour, damage, opts)` with
  `opts` of `homing`, `gravity`, `radius`, `life`, `chill`, `splits`, `pierce` (+ `hitSet`),
  `slow`, `chargesConduit`, `orbit`; `g.fx.burst / pillar / ring(el, x, y, z, ...)` for the
  element's art; `g.spawnShockwave`, `g.spawnBurst`; `g._hitEnemy(e, dmg)` and
  `g.boss.takeDamage(dmg, g)` for direct hits; `g.rollDamage(multiplier, isBoss)`.
- The landing of a slam is `_finishSlam`; the Pulse is `_doPulse`.

Afterwards: play it against enemies and a boss, on a phone if it changes movement. `?dev=powers`
(recorded before, compared after) lists exactly which forms changed, which catches accidents.

## Add or change a form

Pipo has no evolution menu: his form follows from the stages he has cleared. Each stage has a
`hue` (an element); its first clear gives one essence of it. The strongest hue leads, a second hue
with two essences makes him a hybrid, and the total sets his tier (1, 3, 6, 9, 12). The rules are
`formOf` and its neighbours in `src/world.js`, tested by `npm test`.

`EVOLUTIONS` in `src/evolutions.js` holds one entry per form: its `tier`, `branch` (element),
colours, `abilities` and stat `bonuses`. `LINES` lists each element's five forms, tier 1 to 5;
`PAIR_WORDS` names the 45 hybrids ("Glacier" for water and frost). The ceiling on a tier's bonuses
is in `TIER_PACING`. The body shape comes from the element and tier (`src/pixel/blobBody.js`),
what it wears from `src/pixel/elementArt.js`, and a hybrid's partner hue adds its motes. Vex's
answer is worked out by `getVexForm`. `/dev/forms.html` shows the whole family.

## Add a realm to the map

`MAP` in `src/world.js`: a realm's name, where it sits (`layer` up the map, `x` across), its
`stages` in order (the last holds its guardian), the realms its guardian opens (`exits`) and the
ones a hidden exit reaches (`secrets`). A realm with no stages yet shows as uncharted. Give each
new stage a `hue`, and an altar before its portal (`npm run check:data` asks for both).

## Add an enemy

- Health and behaviour: one entry in `ENEMIES` in `src/game/enemies.js`:

  ```js
  hopper: {
    hp: 5,                       // before stage and difficulty scaling
    rate: 2.8,                   // optional: how fast its clock `e.phase` runs (1.85 if left out)
    move(g, e, dt, slow) {       // every frame; slow is 0.55 while it is chilled, else 1
      patrol(e);                 // back and forth around its home spot, within e.range
      e.y = e.homeY + Math.abs(Math.sin(e.phase * 2.2)) * 1.45;
    },
    // optional: armoured: true (a stomp only chips it), fell(g, e) (what happens where it falls)
  },
  ```

  `move` sets `e.x`, `e.y`, `e.z` and `e.faceX`; shots are `g.spawnEnemyProjectile(...)`, and
  `e.state`, `e.timer` and `e.shootCd` are there for kinds with more than one mood.
- Size: `ENEMY_SIZE` in `src/pixel/sprites.js`. Drawing: `drawEnemy` in `src/pixel/pixelArt.js`.
- Place it: `{ type: 'enemy', kind: 'beetle', x, y, z, range: 2.6 }`.

A boss is an entry in `BOSSES` in `src/game/boss.js` (health, size, name, colour) plus its
attacks in that file; Vex's signature attacks are the `SIGNATURES` table there, one per element.

## Music and sound

A track is one entry in `SOUNDTRACKS` (`src/audio/songs.js`); the format is described at the top
of that file. A realm plays the track named in `CONST.REALMS` (`src/constants.js`).

House style, from the feedback so far: **straight rhythms** (no swing, no dotted figures), a
steady kick with the clap dead on two and four (the title and Glacier tracks thin the kick
out), a warm tape sound, and a different song
for each realm that still belongs to one family. Sunpetal carries the main theme.

To write one: the melody (`lead`) on a grid of eighth notes, `chords` as one name per half bar
(`.` holds), then patterns for bass, synth line, keys and drums. `npm run check:data` checks that
everything fits its bars. `?dev=audio` checks levels; `soloLevels` shows the balance of the
parts (see testing.md). Then listen: the measurements cannot tell you whether it is good.

A sound effect is one entry in `SFX` (`src/audio/sfx.js`), played with `audio.play('name')`.
The effects are liked as they are; add, do not retune. `?dev=audio` renders every effect and
compares it, sample for sample, with the recorded one, so an accidental change shows.

## Colours, art and the look of a realm

- A realm's colours: `REALM_ART` in `src/pixel/palette.js`, under the realm's key. Skies and
  horizons: `src/pixel/backdrop.js`.
- Blocks, the tiles they are painted with (`paintTile`) and the sea: `src/pixel/blocks.js`. Island scenery and landmarks: `src/pixel/decor.js`.
- Whether a realm stands in water or floats in the sky: `water` in `CONST.REALMS`.
- Pipo's bodies: `src/pixel/blobBody.js`; element dress: `src/pixel/elementArt.js`.
- Everything is drawn with whole-pixel rectangles (`px(ctx, x, y, w, h, colour)`). Most sprites
  repaint only when their picture changes, 20 times a second at most, because uploading a
  texture is costly on a phone. Pipo, Vex and the guardians repaint every frame.
- The app icons are drawn from the game's own art: `npm run icons` rewrites `public/*.png`.

`?dev=at&stage=N&x=..&y=..&z=..` puts Pipo at a spot for a look. `?dev=pixels` (recorded before,
compared after) lists which stages a change to the art actually touched.

## The interface

Markup is static in `index.html`; `src/ui.js` fills it in and `src/style.css` styles it. The
theme's colours and fonts are variables at the top of the stylesheet, and each selector has
one rule: change the look of a thing where it is defined, not by overriding it further down.
`?dev=ui` (recorded before, compared after) lists every element whose style or position a
change moved, on every screen; see testing.md for checking it at phone sizes. Text shown to the player
is written once with keyboard tags (`[J]`, `[K/X]`); `src/hints.js` removes them for touch
players, so write the tags and let it do that. Dialogue is in `src/story.js`.

Touch layout and readability on a small phone are the bar for anything on screen during play.

## Ship it

`main` deploys to Netlify (`npm run build`, publishing `dist/`). The service worker's cache name
is stamped at build time (`scripts/stamp-sw.mjs`, which fails the build if it cannot), so a new
deploy replaces the old one on players' devices. Before pushing: `npm run check`, `npm run build`, and the browser checks that
match the change.
