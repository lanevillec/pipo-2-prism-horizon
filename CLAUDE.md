# Pipo 2: Prism Horizon

A pixel-diorama platformer (Three.js + Vite, plain ES modules, no framework). All art and sound
are generated in code. It is played mostly on a phone, from the Netlify deploy of `main`.

Read before working:

- [docs/architecture.md](docs/architecture.md): where everything is and how a frame runs
- [docs/how-to.md](docs/how-to.md): recipes for stages, stage pieces, powers, music, art
- [docs/testing.md](docs/testing.md): every check, when to run it, how to read it

## Commands

```bash
npm run dev         # play locally on port 4174
npm run dev:test    # the test port, 4175: run all browser checks here
npm run check       # static code check + data check (fast; run after every change)
npm run build       # what Netlify runs
```

Browser checks are addresses on the test port: `?dev=gates`, `?dev=courses`, `?dev=routes`,
`?dev=locks`, `?dev=audio`, `?dev=perf`, and the fingerprints `?dev=trace`, `?dev=powers`,
`?dev=pixels`, `?dev=ui` (all four at once: `?dev=prints`). See docs/testing.md.

## Rules

- **Never run a check, start a new game or clear storage on port 4174.** That address holds a
  real save. Use 4175 (and 4176 for a frozen copy during long audits).
- **Level, physics or collision changes are verified on all 18 stages**: `?dev=routes`,
  `?dev=locks`, `?dev=courses`, `?dev=gates`. Not just the stage that was edited.
- **Shards must keep their index in a stage's `entities`** (saves refer to it). Append new
  entities; never insert before a shard. `npm run check:data` enforces this.
- **Every gate keeps 3 units of open ground past it** (`GATE_PORCH`). No hidden jumps.
- **Nothing on a required route may need an evolution.** The route audit plays the base form.
- **A refactor is proven with the fingerprints** (record before, compare after), not by eye.
  Data files are proven by comparing what they export before and after.
- **Music stays straight-time** (no swing or dotted rhythms), warm, one song per realm. The
  sound effects are liked as they are; `?dev=audio` checks they still sound, sample for sample.
- **One word per idea.** A realm is a `realm` everywhere (`CONST.REALMS`, `REALM_ART`, a
  stage's `realm`); things that come in kinds are tables with one entry each (`POWERS`,
  `PROPS`, `ENEMIES`, `BOSSES`, `SFX`). Add to the table; do not add a branch on the kind.
- **No guards for what cannot happen.** A fallback for a value every caller supplies hides the
  real shape of the data (and once hid a bug). If a value can be missing, say when.
- **The bar for anything in play is a phone**: readable landings, forgiving edges, thumb-sized
  controls. Prefer platforming over crate puzzles.
- Do not recreate another game's characters, levels, art or music.

## Working agreements

- Finished, verified work is committed and pushed to `main` (no force-push). The deploy is how
  it gets played.
- Say what was verified and how, and what was not (music can be measured here but not heard).
- Keep `npm run check` at zero errors, zero unused, zero notes.

## Environment notes

- Windows with Git Bash. Bash heredocs in the agent harness collapse `\\` to `\`: write any
  script containing regexes or backslashes with the file-writing tool, not a heredoc.
- Vite reloads the page when anything under `src/` changes, which kills a running browser
  check. For long audits serve a frozen git worktree on another port (docs/testing.md).
- When driving Chrome, keep waits to batches of eight ten-second waits or fewer, and read
  results from `window.__dev` or `localStorage['pipo2-dev-<name>']`.
