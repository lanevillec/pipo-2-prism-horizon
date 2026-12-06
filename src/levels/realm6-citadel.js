// AREA 6: PRISM CITADEL & HORIZON SUMMIT (Stages 6-1 to 6-3) — 7 Bonus Shards
import { isl, plat, mov, gateBarrier, dewLine } from './builders.js';

export const REALM_6 = [
  {
    id: 15, name: '6-1: Obsidian Causeway', realm: 'citadel',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Brave the molten channels and fortified gates of Prism Citadel!',
    blocks: [
      isl(0, 0, 0, 8.2, 8.0),
      plat(9.2, -0.4, 0, 7.2, 6.0, 'hazard'),
      mov(8.2, 0.8, 0, 4.0, 4.0, 4.75, 0.4, 0, 2.8),
      isl(20.6, 1.4, 0, 11.4, 9.4),
      ...gateBarrier(25.8, 1.4, 0, 4.8, 'gate_a', 4.7, 5.2),
      plat(32.2, 2.0, -2.0, 4.0, 4.0, 'crumble'),
      plat(37.6, 2.6, 2.0, 4.0, 4.0, 'crumble'),
      isl(46.8, 2.8, 0, 11.4, 9.4),
      plat(46.8, 6.2, -5.6, 5.2, 4.2),
      ...gateBarrier(52.0, 2.8, 0, 4.8, 'gate_b', 4.7, 5.2),
      isl(60.2, 2.8, 0, 9.2, 8.4),
    ],
    entities: [
      ...dewLine(2, 0, 0, 18.5, 1.4, 0, 5),
      { type: 'enemy', kind: 'beetle', x: 20.6, y: 1.4, z: 2.0, range: 2.8 },
      // Pure Crate + Plate puzzle (no bypass conduit!)
      { type: 'crate', x: 19.4, y: 1.4, z: 2.2 },
      { type: 'plate', x: 23.4, y: 1.4, z: 2.2, channel: 'a' },
      { type: 'checkpoint', x: 24.0, y: 1.4, z: -2.0 },
      { type: 'shard', x: 20.6, y: 2.6, z: -3.6 },
      { type: 'enemy', kind: 'popper', x: 45.8, y: 2.8, z: 2.6, range: 2.0 },
      { type: 'enemy', kind: 'wisp_foe', x: 47.6, y: 2.8, z: 0, range: 2.6 },
      { type: 'bounce', x: 44.5, y: 2.8, z: -3.0 },
      { type: 'switch', x: 46.8, y: 6.2, z: -5.6, channel: 'b' },
      { type: 'shard', x: 48.5, y: 7.3, z: -5.6 },
      { type: 'berry', x: 43.2, y: 3.6, z: 2.8 },
      { type: 'shard', x: 58.6, y: 4.0, z: 2.6 },
      { type: 'portal', x: 63.2, y: 2.8, z: 0 },
      // Rest, upgrades and (after a guardian) evolving before the portal
      { type: 'altar', x: 59.7, y: 2.8, z: 2.6 },
    ],
  },

  {
    id: 16, name: '6-2: Horizon Ascent', realm: 'citadel',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Ascend the final citadel gauntlet, unlock your Tier 5 Prism Apex form, and step into the Summit!',
    blocks: [
      isl(0, 0, 0, 8.2, 8.0),
      isl(13.5, 2.2, -2.0, 9.4, 8.4),
      plat(21.8, 3.2, 0, 4.0, 4.0, 'crumble'),
      isl(30.2, 4.0, 2.0, 10.6, 9.4),
      mov(39.4, 4.2, 0, 4.5, 4.5, 4.9, 2.0, -2.0, 2.7),
      isl(52.2, 6.2, -1.0, 11.4, 10.0),
    ],
    entities: [
      { type: 'boost_ring', x: 6.2, y: 2.0, z: -0.8, vx: 12.5, vy: 9.2, vz: -1.8 },
      ...dewLine(8, 2.4, -1.0, 14, 2.2, -2.0, 4),
      { type: 'enemy', kind: 'beetle', x: 13.8, y: 2.2, z: -2.0, range: 2.8 },
      { type: 'shard', x: 13.5, y: 3.4, z: -5.0 },
      { type: 'checkpoint', x: 28.0, y: 4.0, z: 2.0 },
      { type: 'enemy', kind: 'popper', x: 31.0, y: 4.0, z: 4.4, range: 2.0 },
      { type: 'enemy', kind: 'wisp_foe', x: 32.0, y: 4, z: -0.5, range: 2.6 },
      { type: 'berry', x: 29.0, y: 4.8, z: -1.6 },
      { type: 'shard', x: 31.0, y: 5.2, z: 5.4 },
      { type: 'shard', x: 50.0, y: 7.4, z: -4.2 },
      { type: 'shard', x: 50.0, y: 7.4, z: 2.6 },
      { type: 'altar', x: 51.6, y: 6.2, z: 3.0 },
      { type: 'portal', x: 55.8, y: 6.2, z: -1.0 },
    ],
  },

  {
    id: 17, name: '6-3: The Prism Horizon', realm: 'summit',
    spawn: [-9, 0.2, 0], voidY: -10,
    hint: 'FINAL SHOWDOWN! Dodge Vex’s opposite-element Signature Attacks & strike glowing Aether Pylons to stun Vex!',
    blocks: [
      // Grand Circular-Feel Prism Summit Arena!
      isl(0, 0, 0, 24, 20, 3.2),
      // 4 elevated corner perches for dramatic 3D dodging!
      plat(-8, 2.2, -7.5, 4.2, 4.2),
      plat(8, 2.2, -7.5, 4.2, 4.2),
      plat(-8, 2.2, 7.5, 4.2, 4.2),
      plat(8, 2.2, 7.5, 4.2, 4.2),
    ],
    entities: [
      { type: 'pylon', x: -7.5, y: 0, z: -6.0 },
      { type: 'pylon', x: 7.5, y: 0, z: -6.0 },
      { type: 'pylon', x: -7.5, y: 0, z: 6.0 },
      { type: 'pylon', x: 7.5, y: 0, z: 6.0 },
      { type: 'berry', x: 0, y: 0.9, z: -8.0 },
      { type: 'berry', x: 0, y: 0.9, z: 8.0 },
      { type: 'altar', x: -10.5, y: 0, z: 0 },
    ],
    landmarks: [
      { kind: 'arch', x: -11.2, y: 0, z: 0, span: 6.2, height: 4.8 },
      { kind: 'arch', x: 11.2, y: 0, z: 0, span: 6.2, height: 4.8 },
      { kind: 'waterfall', x: 0, y: 0, z: 9.8, width: 3.2, height: 9.0 },
    ],
    boss: { kind: 'vex_final', x: 7.5, y: 0.8, z: 0, center: [0, 0, 0], radius: 10.5 },
  },
];
