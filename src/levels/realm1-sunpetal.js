// AREA 1: SUNPETAL FOREST (Stages 1-1 to 1-3) — 6 Shards + 3 from the guardian (Tier 1 needs 2, so it can be earned in 1-1)
import { isl, plat, wall, mov, gateBarrier, dewLine, dewArc } from './builders.js';

export const REALM_1 = [
  {
    id: 0, area: 1, name: '1-1: Breeze Terrace', biome: 'sunpetal',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Move, Jump [Space], and Pulse [J]! Push the Rune Crate onto the Plate ([R] resets crates) & unlock both Forest Gates!',
    blocks: [
      isl(0, 0, 0, 9.5, 8.5),
      // Secret Sunpetal starter perch behind spawn for curious explorers!
      plat(-2.0, 2.2, -7.2, 4.2, 3.8),
      isl(10.8, 0.8, 0, 8.0, 7.6),
      plat(17.8, 2.0, -1.6, 4.4, 4.4),
      isl(26.0, 1.4, 0, 10.5, 9.5),
      // High bonus shelf reachable via Bounce Mushroom!
      plat(26.0, 5.2, -5.6, 5.4, 4.0),
      // Stepping bridge + Enclosed Crate Puzzle Courtyard (Gate A)
      plat(32.5, 1.4, 0, 2.8, 3.6, 'platform'),
      isl(40.25, 1.4, 0, 13.0, 9.5),
      // Low corner boulder obstacle so you maneuver the Rune Crate around it!
      wall(39.0, 1.4, -0.3, 1.5, 1.5, 2.2, 'solid_wall'),
      ...gateBarrier(44.8, 1.4, 0, 4.8, 'gate_a'),
      // Second glade: a wheel ferry over the water, then a kick-wall climb to the switch (Gate B)
      // (it comes up from below at the near bank and sets down from above at the far one)
      { ...mov(48.75, 1.6, 0, 2.4, 3.4, 0, 0, 0, 2.2), orbit: [0.85, -0.6], phase: Math.PI },
      isl(56.5, 1.8, 0, 11.5, 9.6),
      wall(52.6, 1.8, -2.6, 1.0, 7.4, 3.0, 'kick'),
      wall(57.0, 1.8, -2.6, 1.0, 4.2, 3.0, 'kick'),
      plat(59.1, 6.0, -2.6, 3.2, 3.0),
      ...gateBarrier(61.8, 1.8, 0, 4.8, 'gate_b'),
      // Altar & Portal Sanctuary
      isl(69.0, 1.8, 0, 10.0, 8.8),
    ],
    entities: [
      { type: 'bounce', x: -1.8, y: 0, z: -2.8 },
      { type: 'shard', x: -2.0, y: 3.2, z: -7.2 },
      ...dewArc(3.2, 0, 0, 7.6, 0.8, 0, 1.6, 4),
      ...dewArc(13.8, 0.8, 0, 17.8, 2.0, -1.6, 1.8, 4),
      { type: 'boost_ring', x: 14.4, y: 2.8, z: -0.8, vx: 11, vy: 8.5, vz: 0 },
      { type: 'enemy', kind: 'slime', x: 11.2, y: 0.8, z: 1.2, range: 2.4 },
      { type: 'enemy', kind: 'hopper', x: 25.0, y: 1.4, z: 2.2, range: 2.6 },
      { type: 'bounce', x: 26.0, y: 1.4, z: -2.6 },
      ...dewLine(24.0, 5.2, -5.6, 28.0, 5.2, -5.6, 4),
      { type: 'berry', x: 23.5, y: 2.2, z: 2.8 },
      { type: 'enemy', kind: 'slime', x: 27.5, y: 1.4, z: -0.6, range: 2.4 },
      { type: 'checkpoint', x: 30.0, y: 1.4, z: 0 },
      // True Crate + Pressure Plate puzzle (no bypass switch!)
      { type: 'crate', x: 38.2, y: 1.4, z: -2.4 },
      { type: 'plate', x: 42.2, y: 1.4, z: -2.4, channel: 'a' },
      { type: 'enemy', kind: 'slime', x: 40.8, y: 1.4, z: 2.4, range: 2.2 },
      // Second courtyard: kick up between the two walls to the switch that opens Gate B
      { type: 'checkpoint', x: 52.2, y: 1.8, z: 1.2 },
      { type: 'enemy', kind: 'hopper', x: 56.4, y: 1.8, z: 2.2, range: 2.4 },
      { type: 'enemy', kind: 'popper', x: 59.0, y: 1.8, z: 3.0, range: 1.6 },
      { type: 'dew', x: 54.8, y: 4.0, z: -2.6 },
      { type: 'switch', x: 59.0, y: 6.0, z: -2.6, channel: 'b' },
      { type: 'shard', x: 60.1, y: 7.1, z: -2.6 },
      { type: 'berry', x: 54.5, y: 2.6, z: 3.2 },
      { type: 'altar', x: 68.5, y: 1.8, z: 2.6, tier: 1 },
      { type: 'portal', x: 72.2, y: 1.8, z: 0 },
    ],
    landmarks: [
      { kind: 'signpost', x: 3.2, y: 0, z: -2.6 },
      { kind: 'windmill', x: -3.2, y: 0, z: -3.2, rotY: 0.3 },
      { kind: 'waterfall', x: 10.8, y: 0.8, z: 3.8, width: 2.0, height: 7.5 },
      { kind: 'arch', x: 21.4, y: 1.4, z: 0, span: 4.2, height: 3.2 },
      { kind: 'waterfall', x: 26.0, y: 1.4, z: 4.7, width: 2.2, height: 7.5 },
      { kind: 'arch', x: 44.8, y: 1.4, z: 0, span: 4.8, height: 3.6 },
      { kind: 'arch', x: 61.8, y: 1.8, z: 0, span: 4.8, height: 3.6 },
      { kind: 'windmill', x: 71.5, y: 1.8, z: -3.2, rotY: -0.4 },
    ],
  },

  {
    id: 1, area: 1, name: '1-2: Petal Stepping-Stones', biome: 'sunpetal',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Ride the Sky-Raft, hop the Bounce Bubbles, and gather 2 Horizon Relics to unseal the Sunpetal Gate!',
    blocks: [
      isl(0, 0, 0, 8.2, 7.2),
      isl(9.8, 1.0, -2.5, 6.8, 6.2),
      isl(18.5, 2.2, 1.2, 7.5, 6.8),
      mov(25.8, 2.2, 1.0, 4.2, 4.2, 6.0, 0, -2.0, 2.3),
      isl(36.2, 2.2, -1.0, 10.5, 9.2),
      // Relic perch 1, up a stair of three Bounce Bubbles
      plat(40.2, 6.9, -4.2, 4.0, 3.0),
      // Cracked wall guarding a shard
      wall(40.2, 2.2, 2.5, 1.2, 3.0, 3.2, 'cracked'),
      // Open water crossed on a line of Bounce Bubbles, then the Beetle courtyard before the gate
      isl(56.8, 2.2, -1.0, 11.5, 9.2),
      ...gateBarrier(62.2, 2.2, -1.0, 4.8, 'gate_key'),
      isl(69.2, 2.2, -1.0, 9.2, 8.2),
    ],
    entities: [
      ...dewLine(2, 0, 0, 9.5, 1.0, -2.2, 4),
      ...dewLine(11.5, 1.2, -2.0, 18.5, 2.2, 1.2, 4),
      { type: 'enemy', kind: 'hopper', x: 10.2, y: 1.0, z: -2.5, range: 2.2 },
      { type: 'enemy', kind: 'bumble', x: 18.5, y: 2.2, z: 1.2, range: 2.4 },
      { type: 'shard', x: 18.5, y: 3.3, z: -1.6 },
      { type: 'checkpoint', x: 33.0, y: 2.2, z: -1.0 },
      { type: 'bubble', x: 33.4, y: 4.6, z: -4.2 },
      { type: 'relic', x: 40.2, y: 8.0, z: -4.2 },
      ...dewLine(34.4, 6.9, -4.2, 38.2, 8.9, -4.2, 3),
      { type: 'enemy', kind: 'popper', x: 37.4, y: 2.2, z: 0.2, range: 1.4 },
      { type: 'enemy', kind: 'hopper', x: 36.0, y: 2.2, z: 1.2, range: 2.5 },
      { type: 'shard', x: 40.9, y: 3.3, z: 2.5 },
      { type: 'berry', x: 34.0, y: 3.0, z: 2.6 },
      // Second courtyard: Beetle guards Relic 2!
      { type: 'checkpoint', x: 52.8, y: 2.2, z: -1.0 },
      { type: 'enemy', kind: 'beetle', x: 56.8, y: 2.2, z: -0.6, range: 2.8 },
      { type: 'enemy', kind: 'slime', x: 58.5, y: 2.2, z: -3.2, range: 2.0 },
      { type: 'relic', x: 58.8, y: 3.3, z: 2.6 },
      { type: 'altar', x: 69.0, y: 2.2, z: 2.2, tier: 1 },
      { type: 'portal', x: 72.4, y: 2.2, z: -1.0 },
      // (added after the rest so saved shard pickups keep their places)
      { type: 'bubble', x: 35.3, y: 5.6, z: -4.2 },
      { type: 'bubble', x: 37.2, y: 6.6, z: -4.2 },
      { type: 'bubble', x: 46.35, y: 3.7, z: 0 },
    ],
    landmarks: [
      { kind: 'signpost', x: 2.8, y: 0, z: -2.2 },
      { kind: 'waterfall', x: 9.8, y: 1.0, z: 0.6, width: 1.8, height: 7.0 },
      { kind: 'windmill', x: 71.4, y: 2.2, z: -3.4, rotY: 0.2 },
      { kind: 'arch', x: 62.2, y: 2.2, z: -1.0, span: 4.8, height: 3.6 },
    ],
  },

  {
    id: 2, area: 1, name: '1-3: Honeycrown Glade', biome: 'sunpetal',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Cross the Crumble Logs, unlock the Glade Gate, ride the Wheel, and face Queen Buzzy II in the Honeycrown Amphitheater!',
    blocks: [
      isl(0, 0, 0, 8.2, 7.2),
      plat(7.6, 0.3, 0, 3.2, 3.6, 'crumble'),
      plat(12.0, 0.7, -1.2, 3.2, 3.6, 'crumble'),
      isl(19.8, 1.0, 0, 12.1, 8.6),
      ...gateBarrier(24.0, 1.0, 0, 4.8, 'gate_a'),
      // A wheel ferry over Honey Creek
      { ...mov(28.875, 1.2, 0, 2.8, 3.4, 0, 0, 0, 2.2), orbit: [1.675, -0.8], phase: Math.PI },
      isl(35.0, 1.4, 0, 6.2, 6.6),
      // Boss Amphitheater!
      isl(49.5, 1.0, 0, 18.0, 15.5),
    ],
    entities: [
      ...dewLine(2, 0, 0, 17, 1.0, 0, 6),
      { type: 'enemy', kind: 'bumble', x: 17.5, y: 1, z: -2.2, range: 2.2 },
      { type: 'enemy', kind: 'hopper', x: 20.5, y: 1.0, z: 2.2, range: 2.4 },
      { type: 'crate', x: 17.8, y: 1.0, z: -2.0 },
      { type: 'plate', x: 21.8, y: 1.0, z: -2.0, channel: 'a' },
      { type: 'shard', x: 19.0, y: 2.2, z: -3.4 },
      { type: 'berry', x: 34.5, y: 2.2, z: -2.2 },
      { type: 'checkpoint', x: 35.2, y: 1.4, z: 0 },
      { type: 'boost_ring', x: 39.2, y: 2.6, z: 0, vx: 12, vy: 8.2, vz: 0 },
      { type: 'shard', x: 49.5, y: 2.2, z: -5.8 },
      { type: 'altar', x: 43.2, y: 1.0, z: 5.5, tier: 1 },
      { type: 'portal', x: 56.8, y: 1.0, z: 0, lockedByBoss: true },
    ],
    landmarks: [
      { kind: 'signpost', x: 2.8, y: 0, z: -2.4 },
      { kind: 'waterfall', x: 19.0, y: 1.0, z: 4.3, width: 2.2, height: 7.5 },
      { kind: 'arch', x: 24.0, y: 1.0, z: 0, span: 4.8, height: 3.6 },
      { kind: 'arch', x: 41.2, y: 1.0, z: 0, span: 5.2, height: 4.0 },
      { kind: 'windmill', x: 56.2, y: 1.0, z: -6.0, rotY: -0.4 },
    ],
    boss: { kind: 'queen_buzzy', x: 51.5, y: 2.2, z: 0, center: [49.5, 1.0, 0], radius: 7.5 },
  },
];
