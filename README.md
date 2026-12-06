# Pipo 2: Prism Horizon

A pixel-diorama platformer with branching evolutions, the sequel to *Pipo: Primordial
Evolution*. Built with Three.js and Vite for phones, tablets and desktop, installable as a
home-screen app that works offline. All of its art and sound is generated in code.

## The game

- **18 stages across six realms** (Sunpetal Isles, Sunken Temple Ruins, Frostprism Glacier,
  Nimbus Archipelago, Moonbloom Canopy, the Prism Citadel) and a final summit.
- **A 3D world drawn as pixel art.** Blocks have depth and Pipo moves in all three directions,
  seen through a fixed oblique camera. A landing ring, a jump arc and a lock-on frame make jumps
  readable on a small screen.
- **A world map that branches.** Choose the next realm; every stage gives its hue, and Pipo
  becomes what the lands he crossed make him: ten elements, five tiers, a hybrid for every pair.
  Go back any time for the hues and secrets a first route skipped.
- **Vex, the rival**, who always evolves into the opposite element of whatever Pipo becomes.
- **A guardian or a clash with Vex** at the end of each realm, and a three-phase final fight.
- **A soundtrack per realm**, synthesized live: warm, straight-time techno through a tape chain.
- **Touch first**: a floating thumbstick and four action buttons; keyboard on desktop.

## Run it

```bash
npm install
npm run dev
```

Then open `http://localhost:4174`.

## Build

```bash
npm run build
```

The site is published from `dist/` (see `netlify.toml`).

## Working on it

```bash
npm run check       # static code check and data check
npm run dev:test    # a second dev server on port 4175 for the browser checks
```

- [docs/architecture.md](docs/architecture.md): how the code is laid out
- [docs/how-to.md](docs/how-to.md): changing stages, stage pieces, powers, music and art
- [docs/testing.md](docs/testing.md): the checks and how to run them
