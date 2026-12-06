// AREA 2: SUNKEN LAGOON (Stages 2-1 to 2-3) — 8 Shards
// The realm's own pieces are the geyser, which throws Pipo 4.7 up (ledges it serves sit 3.6
// above it, their edge about 2 from its middle), and the aqueduct: a straight raised run whose
// every other span crumbles. One crate in the whole realm, in 2-1.
import { isl, plat, wall, gateBarrier, dewLine } from './builders.js';

export const REALM_2 = [
  {
    id: 3, name: '2-1: Aqueduct Walk', realm: 'sunken', hue: 'water',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Geysers throw you skyward! Ride one up to the old Aqueduct, run its crumbling spans, and strike the Conduit with [J] Pulse!',
    blocks: [
      isl(0, 0, 0, 8.4, 8.0),
      isl(11.2, 0.8, -1.5, 9.5, 8.2),
      plat(11.2, -0.8, 4.6, 7.2, 4.0, 'hazard'),
      // Crate courtyard (Gate A); past the gate, the geyser at the foot of the aqueduct
      isl(26.7, 1.4, 0, 16.8, 9.4),
      wall(23.2, 1.4, 0.2, 1.4, 1.6, 2.4, 'solid_wall'),
      ...gateBarrier(28.8, 1.4, 0, 4.8, 'gate_a'),
      // The aqueduct: one straight run high over the water, every other span ready to fall
      { ...plat(37.4, 5.0, 0, 3.6, 3.8), bridge: true },
      { ...plat(41.0, 5.0, 0, 3.6, 3.8, 'crumble'), bridge: true },
      { ...plat(44.4, 5.0, 0, 3.2, 3.8), bridge: true },
      { ...plat(47.8, 5.0, 0, 3.6, 3.8, 'crumble'), bridge: true },
      // Conduit court (Gate B): a geyser up to the balcony where the conduit stands
      isl(57.575, 1.8, 0, 13.65, 9.6),
      plat(57.0, 5.4, -2.6, 4.4, 3.2),
      ...gateBarrier(60.6, 1.8, 0, 4.8, 'gate_b'),
      // A geyser on its own rock throws Pipo up to the temple terrace
      isl(69.0, 2.0, 0, 3.4, 3.8),
      isl(77.3, 5.6, 0, 10.0, 8.6),
    ],
    entities: [
      ...dewLine(2, 0, 0, 11, 0.8, -1.5, 5),
      { type: 'enemy', kind: 'popper', x: 9.0, y: 0.8, z: -3.4, range: 1.6 },
      { type: 'enemy', kind: 'hopper', x: 10.0, y: 0.8, z: 1.2, range: 2.2 },
      // The first geyser has nothing at stake: it just throws Pipo up to this shard
      // (at the back of the island, clear of the air course that crosses over the front)
      { type: 'shard', x: 13.6, y: 5.3, z: -3.8 },
      { type: 'enemy', kind: 'golem_mini', x: 22.0, y: 1.4, z: 2.8, range: 2.5 },
      // The stage's one crate: push it onto the plate to open Gate A
      { type: 'crate', x: 22.2, y: 1.4, z: 2.4 },
      { type: 'plate', x: 26.2, y: 1.4, z: 2.4, channel: 'a' },
      { type: 'checkpoint', x: 26.8, y: 1.4, z: -1.6 },
      { type: 'berry', x: 44.4, y: 5.8, z: 0 },
      { type: 'enemy', kind: 'beetle', x: 57.2, y: 1.8, z: 1.8, range: 2.6 },
      { type: 'enemy', kind: 'popper', x: 56.0, y: 1.8, z: 3.6, range: 1.6 },
      { type: 'checkpoint', x: 52.2, y: 1.8, z: 1.4 },
      { type: 'conduit', x: 57.4, y: 5.4, z: -2.6, channel: 'b' },
      { type: 'shard', x: 58.6, y: 6.5, z: -2.6 },
      { type: 'shard', x: 77.0, y: 6.7, z: 2.8 },
      { type: 'portal', x: 80.4, y: 5.6, z: 0 },
      // (added after the rest so saved shard pickups keep their places)
      { type: 'geyser', x: 13.6, y: 0.8, z: -3.8 },
      { type: 'dew', x: 13.6, y: 3.0, z: -3.8 },
      { type: 'dew', x: 13.6, y: 4.1, z: -3.8 },
      { type: 'geyser', x: 33.4, y: 1.4, z: 0, offset: 0.9 },
      { type: 'dew', x: 33.4, y: 3.8, z: 0 },
      { type: 'dew', x: 34.6, y: 5.6, z: 0 },
      ...dewLine(37.0, 5.0, 0, 48.6, 5.0, 0, 6),
      { type: 'geyser', x: 52.8, y: 1.8, z: -2.6, offset: 1.7 },
      { type: 'dew', x: 52.8, y: 4.2, z: -2.6 },
      { type: 'dew', x: 54.0, y: 6.0, z: -2.6 },
      { type: 'geyser', x: 69.0, y: 2.0, z: 0, offset: 0.4 },
      { type: 'dew', x: 69.0, y: 4.4, z: 0 },
      { type: 'dew', x: 70.4, y: 6.2, z: 0 },
      { type: 'dew', x: 72.4, y: 6.6, z: 0 },
      { type: 'checkpoint', x: 74.2, y: 5.6, z: -1.8 },
      // Rest, upgrades and (after a guardian) evolving before the portal
      { type: 'altar', x: 76.9, y: 5.6, z: 2.6 },
    ],
    landmarks: [
      { kind: 'arch', x: 3.4, y: 0, z: 0, span: 4.4, height: 3.6 },
      { kind: 'waterfall', x: 11.2, y: 0.8, z: 2.6, width: 2.6, height: 6.5 },
      { kind: 'arch', x: 28.8, y: 1.4, z: 0, span: 4.8, height: 3.8 },
      { kind: 'arch', x: 60.6, y: 1.8, z: 0, span: 4.8, height: 3.8 },
    ],
  },

  {
    id: 4, name: '2-2: Vault of Echoes', realm: 'sunken', hue: 'water',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Two Horizon Relics unseal the vault: one up a geyser, one behind a cracked wall. Then climb the Geyser Stair to the switch!',
    blocks: [
      isl(0, 0, 0, 8.2, 8.0),
      isl(11.2, 0.8, 0, 10.5, 9.2),
      // Relic perch 1, one geyser throw up
      plat(11.9, 4.4, -2.8, 5.0, 3.0),
      isl(24.5, 1.6, 2.0, 9.8, 9.2),
      wall(24.5, 1.6, 5.2, 3.8, 3.0, 1.0, 'cracked'),
      // The Geyser Stair: two throws, one from the ledge the other lands on, up to the switch (Gate A)
      // (the top ledge is long: both throws can be flown in one go with the stick held right)
      isl(42.3, 2.2, 0, 21.1, 9.4),
      plat(38.8, 5.8, -2.6, 3.6, 3.2),
      plat(44.7, 9.4, -2.6, 6.6, 3.2),
      ...gateBarrier(49.0, 2.2, 0, 5.0, 'gate_a'),
      isl(63.74, 2.2, 0, 13.78, 9.0),
      // A phantom wall: solid to most forms, thin air to one that can phase
      wall(61.6, 2.2, -3.0, 0.8, 3.4, 2.6, 'phantom'),
      ...gateBarrier(66.8, 2.2, 0, 5.0, 'gate_key'),
      isl(75.03, 2.2, 0, 8.8, 8.2),
    ],
    entities: [
      ...dewLine(2, 0, 0, 10, 0.8, 0, 4),
      { type: 'geyser', x: 7.6, y: 0.8, z: -2.8 },
      { type: 'relic', x: 12.4, y: 5.5, z: -2.8 },
      { type: 'shard', x: 11.9, y: 1.9, z: -2.8 },
      { type: 'enemy', kind: 'golem_mini', x: 12.8, y: 0.8, z: 2.2, range: 2.4 },
      { type: 'checkpoint', x: 21.5, y: 1.6, z: 2.0 },
      { type: 'enemy', kind: 'popper', x: 25.5, y: 1.6, z: 0.2, range: 1.8 },
      { type: 'relic', x: 24.5, y: 2.7, z: 5.8 },
      { type: 'shard', x: 27.5, y: 2.7, z: 2.0 },
      { type: 'boost_ring', x: 30.2, y: 3.4, z: 1.0, vx: 11, vy: 8, vz: -2 },
      { type: 'enemy', kind: 'beetle', x: 41.6, y: 2.2, z: 1.8, range: 2.6 },
      { type: 'geyser', x: 35.2, y: 2.2, z: -2.6, offset: 0.6 },
      { type: 'geyser', x: 39.4, y: 5.8, z: -2.6, offset: 2.3 },
      { type: 'berry', x: 36.2, y: 3.0, z: 3.2 },
      { type: 'checkpoint', x: 58.6, y: 2.2, z: 0.6 },
      { type: 'enemy', kind: 'jelly', x: 62.6, y: 3.6, z: 1.2, range: 2.6 },
      { type: 'shard', x: 63.2, y: 3.3, z: -3.0 },
      { type: 'altar', x: 74.3, y: 2.2, z: 2.5 },
      { type: 'portal', x: 77.7, y: 2.2, z: 0 },
      // (added after the rest so saved shard pickups keep their places)
      { type: 'dew', x: 7.6, y: 3.2, z: -2.8 },
      { type: 'dew', x: 8.8, y: 5.0, z: -2.8 },
      { type: 'dew', x: 35.2, y: 4.6, z: -2.6 },
      { type: 'dew', x: 36.4, y: 6.4, z: -2.6 },
      { type: 'dew', x: 39.4, y: 8.2, z: -2.6 },
      { type: 'dew', x: 40.6, y: 10.0, z: -2.6 },
      { type: 'switch', x: 46.6, y: 9.4, z: -2.6, channel: 'a' },
      { type: 'checkpoint', x: 33.6, y: 2.2, z: 1.6 },
    ],
    landmarks: [
      { kind: 'arch', x: 49.0, y: 2.2, z: 0, span: 5.0, height: 3.8 },
      { kind: 'arch', x: 66.8, y: 2.2, z: 0, span: 5.0, height: 3.8 },
    ],
  },

  {
    id: 5, name: '2-3: Obelisk Courtyard', realm: 'sunken', hue: 'bloom',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'One last geyser, one last crumbling span: opposite-element Vex is waiting in the Obelisk Courtyard for Rival Clash I!',
    blocks: [
      isl(0, 0, 0, 8.0, 7.2),
      // Ruin pillars, in one straight line
      plat(8.2, 1.0, 0, 3.8, 3.8),
      plat(13.6, 1.6, 0, 3.6, 3.8, 'crumble'),
      isl(23.2, 2.2, 0, 9.6, 8.6),
      // The last of the aqueduct: up by geyser, across before it falls, and down into the arena
      { ...plat(30.4, 5.8, 0, 4.0, 3.8), bridge: true },
      { ...plat(34.2, 5.8, 0, 3.6, 3.8, 'crumble'), bridge: true },
      // Rival Clash I Arena!
      isl(46.5, 2.2, 0, 18.0, 15.5),
    ],
    entities: [
      ...dewLine(2, 0, 0, 15, 1.8, 0, 6),
      { type: 'enemy', kind: 'jelly', x: 10.9, y: 3.2, z: 1.8, range: 2.2 },
      { type: 'enemy', kind: 'golem_mini', x: 21.6, y: 2.2, z: 2.0, range: 2.4 },
      { type: 'shard', x: 23.2, y: 3.3, z: -3.2 },
      { type: 'berry', x: 30.4, y: 6.6, z: 0 },
      { type: 'checkpoint', x: 24.0, y: 2.2, z: 2.8 },
      { type: 'altar', x: 39.8, y: 2.2, z: 5.6 },
      { type: 'shard', x: 46.5, y: 3.3, z: -5.8 },
      { type: 'portal', x: 53.8, y: 2.2, z: 0, lockedByBoss: true },
      // (added after the rest so saved shard pickups keep their places)
      { type: 'geyser', x: 26.4, y: 2.2, z: 0, offset: 0.3 },
      { type: 'dew', x: 26.4, y: 4.6, z: 0 },
      { type: 'dew', x: 27.6, y: 6.4, z: 0 },
      ...dewLine(31.6, 5.8, 0, 35.4, 5.8, 0, 3),
    ],
    landmarks: [
      { kind: 'arch', x: 38.2, y: 2.2, z: 0, span: 5.4, height: 4.2 },
      { kind: 'waterfall', x: 46.5, y: 2.2, z: 7.6, width: 2.6, height: 7.5 },
    ],
    boss: { kind: 'vex_mid1', x: 48.5, y: 3.2, z: 0, center: [46.5, 2.2, 0], radius: 7.5 },
  },
];
