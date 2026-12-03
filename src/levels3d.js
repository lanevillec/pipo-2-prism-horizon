// 6 New 3D Sequel Realms — 18 Handcrafted Floating-Island Stages!
export const AREAS = [
  { id: 1, name: 'Area 1: Sunpetal Isles', biome: 'sunpetal', color: '#4ed978' },
  { id: 2, name: 'Area 2: Sunken Temple Ruins', biome: 'sunken', color: '#ffd452' },
  { id: 3, name: 'Area 3: Frostprism Glacier', biome: 'glacier', color: '#7be3ff' },
  { id: 4, name: 'Area 4: Nimbus Archipelago', biome: 'nimbus', color: '#c57dff' },
  { id: 5, name: 'Area 5: Moonbloom Canopy', biome: 'moonbloom', color: '#ff78cb' },
  { id: 6, name: 'Area 6: Prism Citadel & Horizon', biome: 'citadel', color: '#ff6e8a' },
];

// Compact builders to keep all 18 stages clean, readable, and mathematically jump-verified!
const isl = (x, y, z, w, d, h = 2.6, kind = 'island') => ({ x, y: y - h / 2, z, w, h, d, kind });
const plat = (x, y, z, w, d, kind = 'platform') => ({ x, y: y - 0.35, z, w, h: 0.7, d, kind });
const wall = (x, y, z, w, h, d, kind = 'cracked') => ({ x, y: y + h / 2, z, w, h, d, kind });
const mov = (x, y, z, w, d, dx, dy, dz, speed = 2.4) => ({ x, y: y - 0.35, z, w, h: 0.7, d, kind: 'moving', dx, dy, dz, speed });
const dewLine = (x1, y1, z1, x2, y2, z2, count = 4) => {
  const out = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : i / (count - 1);
    out.push({ type: 'dew', x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t + 0.75, z: z1 + (z2 - z1) * t });
  }
  return out;
};
const dewArc = (x1, y1, z1, x2, y2, z2, peak = 2.0, count = 5) => {
  const out = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const arc = Math.sin(t * Math.PI) * peak;
    out.push({ type: 'dew', x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t + 0.8 + arc, z: z1 + (z2 - z1) * t });
  }
  return out;
};

export const LEVELS = [
  // ===========================================================================
  // AREA 1: SUNPETAL ISLES (Stages 1-1 to 1-3)
  // ===========================================================================
  {
    id: 0, area: 1, name: '1-1: Breeze Terrace', biome: 'sunpetal',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Move in 3D, Jump [Space], and Squish Pulse [J]! Push the Rune Crate onto the Plate & reach the Evolution Altar!',
    blocks: [
      isl(0, 0, 0, 9.5, 8.5),
      // Secret Sunpetal starter perch behind spawn for curious explorers!
      plat(-2.0, 2.2, -7.2, 4.2, 3.8),
      isl(10.5, 0.8, 0, 7.5, 7.5),
      plat(17.2, 2.0, -1.5, 4.4, 4.4),
      isl(25, 1.4, 0, 10.5, 9.5),
      // High bonus shelf reachable via Bounce Mushroom!
      plat(25, 5.2, -5.5, 5.4, 4.0),
      // Stepping bridge + Puzzle Plaza
      plat(31.5, 1.4, 0, 2.8, 3.6, 'platform'),
      isl(38, 1.4, 0, 11, 9.5),
      wall(43.2, 1.4, 0, 0.9, 3.4, 5.8, 'gate_a'),
      // Altar & Portal Sanctuary
      isl(49.5, 1.4, 0, 9.5, 8.5),
    ],
    entities: [
      { type: 'bounce', x: -1.8, y: 0, z: -2.8 },
      { type: 'shard', x: -2.0, y: 3.2, z: -7.2 },
      ...dewArc(3.2, 0, 0, 7.6, 0.8, 0, 1.6, 4),
      ...dewArc(13.2, 0.8, 0, 17.2, 2.0, -1.5, 1.8, 4),
      { type: 'boost_ring', x: 14.0, y: 2.8, z: -0.7, vx: 11, vy: 8.5, vz: 0 },
      { type: 'enemy', kind: 'slime', x: 10.8, y: 0.8, z: 1.2, range: 2.2 },
      { type: 'bounce', x: 25, y: 1.4, z: -2.6 },
      { type: 'shard', x: 25, y: 6.2, z: -5.5 },
      ...dewLine(23, 5.2, -5.5, 27, 5.2, -5.5, 3),
      { type: 'berry', x: 23.5, y: 2.2, z: 2.6 },
      { type: 'enemy', kind: 'slime', x: 26.5, y: 1.4, z: 1.2, range: 2.5 },
      { type: 'checkpoint', x: 29, y: 1.4, z: 0 },
      // Crate + Pressure Plate + Alternate Switch puzzle
      { type: 'crate', x: 36.2, y: 1.4, z: -1.8 },
      { type: 'plate', x: 40.5, y: 1.4, z: -1.8, channel: 'a' },
      { type: 'switch', x: 38, y: 1.4, z: 3.4, channel: 'a' },
      { type: 'shard', x: 38, y: 2.4, z: -3.4 },
      { type: 'shard', x: 47.5, y: 2.4, z: -2.6 },
      { type: 'altar', x: 49.0, y: 1.4, z: 2.4, tier: 1 },
      { type: 'portal', x: 52.0, y: 1.4, z: 0 },
    ],
    landmarks: [
      { kind: 'signpost', x: 3.2, y: 0, z: -2.6 },
      { kind: 'windmill', x: -3.2, y: 0, z: -3.2, rotY: 0.3 },
      { kind: 'waterfall', x: 10.5, y: 0.8, z: 3.7, width: 2.0, height: 7.5 },
      { kind: 'arch', x: 20.6, y: 1.4, z: 0, span: 4.2, height: 3.2 },
      { kind: 'waterfall', x: 25.0, y: 1.4, z: 4.7, width: 2.2, height: 7.5 },
      { kind: 'arch', x: 45.2, y: 1.4, z: 0, span: 4.4, height: 3.4 },
      { kind: 'windmill', x: 52.2, y: 1.4, z: -3.2, rotY: -0.4 },
    ],
  },

  {
    id: 1, area: 1, name: '1-2: Petal Stepping-Stones', biome: 'sunpetal',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Hop across the floating Sunpetal terraces, ride the Sky-Raft, and grab the Horizon Relic to unlock the Portal Gate!',
    blocks: [
      isl(0, 0, 0, 8, 7),
      isl(9.5, 1.0, -2.5, 6.5, 6),
      isl(18, 2.2, 1.0, 7, 6.5),
      mov(25, 2.2, 1.0, 4.2, 4.2, 5.5, 0, -2.0, 2.2),
      isl(35, 2.2, -1.0, 10, 9),
      // Side Relic Isle
      plat(35, 3.6, -8.5, 5.5, 5),
      // Cracked wall shortcut for bonus Shard
      wall(38.5, 2.2, 2.4, 1.2, 2.8, 3.2, 'cracked'),
      isl(46.5, 2.2, -1.0, 9, 8),
      wall(45.5, 2.2, -1.0, 0.9, 3.6, 5.5, 'gate_key'),
    ],
    entities: [
      ...dewLine(2, 0, 0, 9, 1.0, -2.2, 4),
      ...dewLine(11, 1.2, -2.0, 18, 2.2, 1.0, 4),
      { type: 'enemy', kind: 'hopper', x: 10, y: 1.0, z: -2.5, range: 2.0 },
      { type: 'enemy', kind: 'slime', x: 18, y: 2.2, z: 1.2, range: 2.4 },
      { type: 'shard', x: 18, y: 3.3, z: -1.4 },
      { type: 'checkpoint', x: 32, y: 2.2, z: -1.0 },
      { type: 'bounce', x: 35, y: 2.2, z: -4.2 },
      { type: 'relic', x: 35, y: 4.7, z: -8.5 },
      ...dewLine(33.5, 3.6, -8.5, 36.5, 3.6, -8.5, 3),
      { type: 'enemy', kind: 'hopper', x: 35.5, y: 2.2, z: 0.8, range: 2.5 },
      { type: 'shard', x: 40.5, y: 3.2, z: 2.4 },
      { type: 'berry', x: 33, y: 3.0, z: 2.4 },
      { type: 'altar', x: 48, y: 2.2, z: 2.0, tier: 1 },
      { type: 'portal', x: 49.5, y: 2.2, z: -1.0 },
    ],
    landmarks: [
      { kind: 'signpost', x: 2.8, y: 0, z: -2.2 },
      { kind: 'waterfall', x: 9.5, y: 1.0, z: 0.5, width: 1.8, height: 7.0 },
      { kind: 'arch', x: 31.0, y: 2.2, z: -1.0, span: 4.2, height: 3.2 },
      { kind: 'windmill', x: 38.5, y: 2.2, z: -4.4, rotY: 0.2 },
    ],
  },

  {
    id: 2, area: 1, name: '1-3: Honeycrown Glade', biome: 'sunpetal',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Dash across the Crumble Logs and face Queen Buzzy II in the Honeycrown Amphitheater!',
    blocks: [
      isl(0, 0, 0, 8, 7),
      plat(7.5, 0.2, 0, 3.2, 3.6, 'crumble'),
      plat(11.8, 0.6, 0, 3.2, 3.6, 'crumble'),
      isl(18, 1.0, 0, 9, 8),
      // Spring boost over creek
      plat(26, 2.2, -1.5, 3.5, 3.5, 'crumble'),
      // Boss Amphitheater!
      isl(38, 1.0, 0, 17, 15),
    ],
    entities: [
      ...dewLine(2, 0, 0, 17, 1.0, 0, 6),
      { type: 'enemy', kind: 'slime', x: 17.5, y: 1.0, z: -1.8, range: 2.2 },
      { type: 'enemy', kind: 'hopper', x: 19, y: 1.0, z: 2.0, range: 2.2 },
      { type: 'shard', x: 18, y: 2.2, z: 0 },
      { type: 'berry', x: 20.5, y: 1.8, z: -2.4 },
      { type: 'checkpoint', x: 21.5, y: 1.0, z: 0 },
      { type: 'boost_ring', x: 24, y: 2.4, z: -0.6, vx: 12, vy: 8.5, vz: 0 },
      { type: 'shard', x: 38, y: 2.2, z: -5.5 },
      { type: 'altar', x: 32, y: 1.0, z: 5.5, tier: 1 },
      { type: 'portal', x: 45, y: 1.0, z: 0, lockedByBoss: true },
    ],
    landmarks: [
      { kind: 'signpost', x: 2.8, y: 0, z: -2.4 },
      { kind: 'waterfall', x: 18, y: 1.0, z: 4.0, width: 2.2, height: 7.5 },
      { kind: 'arch', x: 30.2, y: 1.0, z: 0, span: 5.2, height: 4.0 },
      { kind: 'windmill', x: 44.5, y: 1.0, z: -5.8, rotY: -0.4 },
    ],
    boss: { kind: 'queen_buzzy', x: 40, y: 2.2, z: 0, center: [38, 1.0, 0], radius: 7.2 },
  },

  // ===========================================================================
  // AREA 2: SUNKEN TEMPLE RUINS (Stages 2-1 to 2-3)
  // ===========================================================================
  {
    id: 3, area: 2, name: '2-1: Aqueduct Walk', biome: 'sunken',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Energize Temple Conduits or push Sandstone Crates to lower the Rune Barriers!',
    blocks: [
      isl(0, 0, 0, 8, 8),
      isl(11, 0.8, -1.5, 9, 8),
      // Hazard channel below bridge
      plat(11, -0.8, 4.5, 7, 4, 'hazard'),
      isl(23, 1.4, 0, 10, 9),
      wall(27.5, 1.4, 0, 0.9, 3.6, 5.5, 'gate_a'),
      mov(31.5, 1.4, 0, 4.2, 4.2, 5.5, 0, 0, 2.5),
      isl(42.5, 1.8, 0, 11, 9),
      wall(47.2, 1.8, 0, 0.9, 3.6, 5.5, 'gate_b'),
      isl(53, 1.8, 0, 8, 8),
    ],
    entities: [
      ...dewLine(2, 0, 0, 11, 0.8, -1.5, 5),
      { type: 'enemy', kind: 'popper', x: 12.5, y: 0.8, z: -2.5, range: 1.5 },
      { type: 'shard', x: 11, y: 2.0, z: -4.2 },
      { type: 'enemy', kind: 'slime', x: 22, y: 1.4, z: 2.2, range: 2.5 },
      { type: 'crate', x: 21, y: 1.4, z: -2.0 },
      { type: 'plate', x: 25, y: 1.4, z: -2.0, channel: 'a' },
      { type: 'conduit', x: 24, y: 1.4, z: 3.0, channel: 'a' },
      { type: 'checkpoint', x: 26, y: 1.4, z: 0 },
      { type: 'berry', x: 39.5, y: 2.6, z: 3.0 },
      { type: 'enemy', kind: 'beetle', x: 42.5, y: 1.8, z: 0.5, range: 2.8 },
      { type: 'switch', x: 43, y: 1.8, z: -3.4, channel: 'b' },
      { type: 'conduit', x: 43, y: 1.8, z: 3.4, channel: 'b' },
      { type: 'shard', x: 42.5, y: 3.0, z: -3.4 },
      { type: 'shard', x: 52, y: 2.8, z: 2.6 },
      { type: 'portal', x: 55.5, y: 1.8, z: 0 },
    ],
    landmarks: [
      { kind: 'arch', x: 3.4, y: 0, z: 0, span: 4.4, height: 3.6 },
      { kind: 'waterfall', x: 11, y: 0.8, z: 2.6, width: 2.6, height: 6.5 },
      { kind: 'arch', x: 18.8, y: 1.4, z: 0, span: 4.4, height: 3.6 },
      { kind: 'arch', x: 49.5, y: 1.8, z: 0, span: 4.4, height: 3.6 },
    ],
  },

  {
    id: 4, area: 2, name: '2-2: Vault of Echoes', biome: 'sunken',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Phase through Phantom Walls or bounce over the Vault arches to collect 2 Horizon Relics!',
    blocks: [
      isl(0, 0, 0, 8, 8),
      isl(11, 0.8, 0, 10, 9),
      // Phantom wall guarding a fast shortcut to Relic 1!
      wall(11, 0.8, -2.5, 4.5, 3.2, 0.8, 'phantom'),
      plat(11, 3.8, -5.5, 5, 4),
      isl(24, 1.6, 2.0, 9, 9),
      wall(24, 1.6, 5.2, 3.6, 2.8, 1.0, 'cracked'),
      isl(36, 2.2, 0, 11, 9),
      wall(41.2, 2.2, 0, 0.9, 3.6, 6.0, 'gate_key'),
      isl(47, 2.2, 0, 8, 8),
    ],
    entities: [
      ...dewLine(2, 0, 0, 10, 0.8, 0, 4),
      { type: 'bounce', x: 7.8, y: 0.8, z: -2.8 },
      { type: 'relic', x: 11, y: 4.8, z: -5.5 },
      { type: 'shard', x: 11, y: 1.8, z: -4.0 },
      { type: 'enemy', kind: 'hopper', x: 12.5, y: 0.8, z: 2.2, range: 2.4 },
      { type: 'checkpoint', x: 21, y: 1.6, z: 2.0 },
      { type: 'enemy', kind: 'popper', x: 25, y: 1.6, z: 0.2, range: 1.8 },
      { type: 'relic', x: 24, y: 2.7, z: 5.8 },
      { type: 'shard', x: 27, y: 2.7, z: 2.0 },
      { type: 'boost_ring', x: 29.5, y: 3.4, z: 1.0, vx: 11, vy: 8, vz: -2 },
      { type: 'enemy', kind: 'beetle', x: 36, y: 2.2, z: -1.2, range: 2.8 },
      { type: 'berry', x: 35, y: 3.0, z: 3.2 },
      { type: 'shard', x: 38, y: 3.2, z: -3.2 },
      { type: 'altar', x: 46, y: 2.2, z: 2.4, tier: 2 },
      { type: 'portal', x: 49.5, y: 2.2, z: 0 },
    ],
  },

  {
    id: 5, area: 2, name: '2-3: Obelisk Courtyard', biome: 'sunken',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Cross the Ruin Pillars—Opposite-Element Vex awaits at the Obelisk Courtyard for Rival Clash I!',
    blocks: [
      isl(0, 0, 0, 8, 7),
      plat(8.5, 1.0, -2.0, 4.2, 4.2),
      plat(15.0, 2.0, 1.8, 4.2, 4.2),
      isl(23, 2.2, 0, 8, 8),
      // Rival Clash I Arena!
      isl(39, 2.2, 0, 17, 15),
    ],
    entities: [
      ...dewLine(2, 0, 0, 15, 2.0, 1.8, 6),
      { type: 'enemy', kind: 'jelly', x: 11.5, y: 2.5, z: -0.2, range: 2.4 },
      { type: 'shard', x: 23, y: 3.3, z: -2.8 },
      { type: 'berry', x: 23, y: 3.0, z: 2.8 },
      { type: 'checkpoint', x: 25.5, y: 2.2, z: 0 },
      { type: 'altar', x: 32.5, y: 2.2, z: 5.5, tier: 2 },
      { type: 'shard', x: 39, y: 3.3, z: -5.5 },
      { type: 'portal', x: 46, y: 2.2, z: 0, lockedByBoss: true },
    ],
    landmarks: [
      { kind: 'arch', x: 31.2, y: 2.2, z: 0, span: 5.4, height: 4.2 },
      { kind: 'waterfall', x: 39, y: 2.2, z: 7.4, width: 2.6, height: 7.5 },
    ],
    boss: { kind: 'vex_mid1', x: 41, y: 3.2, z: 0, center: [39, 2.2, 0], radius: 7.2 },
  },

  // ===========================================================================
  // AREA 3: FROSTPRISM GLACIER (Stages 3-1 to 3-3)
  // ===========================================================================
  {
    id: 6, area: 3, name: '3-1: Shimmering Drift', biome: 'glacier',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Watch your footing on slippery Glacier Ice! Bounce crystals launch you to hidden Shards.',
    blocks: [
      isl(0, 0, 0, 8, 8),
      isl(11, 0.6, 0, 10, 8, 2.4, 'ice'),
      plat(20, 1.6, -2.5, 4.5, 4.5, 'ice'),
      isl(29, 1.8, 0, 11, 9, 2.4, 'ice'),
      plat(29, 5.4, -5.5, 5, 4),
      isl(42, 2.2, 0, 10, 8),
      wall(46.2, 2.2, 0, 0.9, 3.6, 5.5, 'gate_a'),
      isl(52, 2.2, 0, 8, 8),
    ],
    entities: [
      ...dewLine(2, 0, 0, 14, 0.6, 0, 5),
      { type: 'enemy', kind: 'jelly', x: 11, y: 2.0, z: -2.0, range: 2.6 },
      { type: 'enemy', kind: 'hopper', x: 13, y: 0.6, z: 2.2, range: 2.5 },
      { type: 'bounce', x: 29, y: 1.8, z: -2.8 },
      { type: 'shard', x: 29, y: 6.4, z: -5.5 },
      { type: 'checkpoint', x: 27, y: 1.8, z: 1.8 },
      { type: 'enemy', kind: 'slime', x: 31, y: 1.8, z: 1.4, range: 2.5 },
      { type: 'crate', x: 40, y: 2.2, z: -1.8 },
      { type: 'plate', x: 44, y: 2.2, z: -1.8, channel: 'a' },
      { type: 'switch', x: 42, y: 2.2, z: 2.8, channel: 'a' },
      { type: 'shard', x: 42, y: 3.3, z: 2.8 },
      { type: 'berry', x: 39, y: 3.0, z: 2.8 },
      { type: 'shard', x: 51, y: 3.3, z: -2.4 },
      { type: 'portal', x: 54.5, y: 2.2, z: 0 },
    ],
    landmarks: [
      { kind: 'arch', x: 6.2, y: 0.6, z: 0, span: 4.4, height: 3.5 },
      { kind: 'waterfall', x: 11, y: 0.6, z: 4.0, width: 2.0, height: 7.0 },
      { kind: 'arch', x: 48.2, y: 2.2, z: 0, span: 4.4, height: 3.5 },
    ],
  },

  {
    id: 7, area: 3, name: '3-2: Prism Bridge', biome: 'glacier',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Cross crumbling glacier spans and moving crystal lifts to claim the Glacier Relics!',
    blocks: [
      isl(0, 0, 0, 8, 7),
      plat(7.8, 0.6, 0, 3.6, 3.8, 'crumble'),
      plat(12.8, 1.2, 0, 3.6, 3.8, 'crumble'),
      isl(20, 1.6, 0, 10, 9, 2.4, 'ice'),
      mov(28, 1.6, -2.0, 4.2, 4.2, 0, 3.0, -5.0, 2.3),
      plat(28, 4.6, -9.5, 5.5, 4.5),
      mov(29, 1.6, 2.0, 4.5, 4.2, 7.0, 0.6, 0, 2.4),
      isl(42, 2.2, 1.0, 10, 9),
      wall(46.5, 2.2, 1.0, 0.9, 3.6, 5.5, 'gate_key'),
      isl(52.5, 2.2, 1.0, 8, 8),
    ],
    entities: [
      ...dewLine(2, 0, 0, 18, 1.6, 0, 6),
      { type: 'enemy', kind: 'jelly', x: 19, y: 3.0, z: -2.2, range: 2.8 },
      { type: 'enemy', kind: 'beetle', x: 21, y: 1.6, z: 2.0, range: 2.5 },
      { type: 'checkpoint', x: 22.5, y: 1.6, z: 0 },
      { type: 'relic', x: 28, y: 5.7, z: -9.5 },
      { type: 'shard', x: 26.5, y: 5.7, z: -9.5 },
      { type: 'enemy', kind: 'popper', x: 41.5, y: 2.2, z: -2.0, range: 1.8 },
      { type: 'shard', x: 43, y: 3.3, z: 3.6 },
      { type: 'berry', x: 39.5, y: 3.0, z: 3.5 },
      { type: 'altar', x: 51.5, y: 2.2, z: 3.4, tier: 3 },
      { type: 'portal', x: 55, y: 2.2, z: 1.0 },
    ],
  },

  {
    id: 8, area: 3, name: '3-3: Geode Amphitheater', biome: 'glacier',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Skate into the Geode Amphitheater and out-dance King Clack, Prism Shell Sovereign!',
    blocks: [
      isl(0, 0, 0, 8, 7),
      isl(11, 0.8, 0, 8, 7, 2.4, 'ice'),
      plat(18.5, 1.6, 0, 4, 4, 'crumble'),
      // King Clack Arena!
      isl(32, 1.6, 0, 18, 16, 2.6, 'ice'),
    ],
    entities: [
      ...dewLine(2, 0, 0, 16, 1.4, 0, 5),
      { type: 'enemy', kind: 'jelly', x: 11, y: 2.2, z: 0, range: 2.5 },
      { type: 'shard', x: 11, y: 2.0, z: -2.4 },
      { type: 'berry', x: 13.5, y: 1.6, z: 2.4 },
      { type: 'checkpoint', x: 14, y: 0.8, z: 0 },
      { type: 'altar', x: 25.5, y: 1.6, z: 5.8, tier: 3 },
      { type: 'shard', x: 32, y: 2.8, z: -6.0 },
      { type: 'portal', x: 39.5, y: 1.6, z: 0, lockedByBoss: true },
    ],
    landmarks: [
      { kind: 'arch', x: 23.4, y: 1.6, z: 0, span: 5.4, height: 4.2 },
      { kind: 'waterfall', x: 32, y: 1.6, z: 8.0, width: 2.6, height: 7.8 },
    ],
    boss: { kind: 'king_clack', x: 34, y: 2.0, z: 0, center: [32, 1.6, 0], radius: 7.6 },
  },

  // ===========================================================================
  // AREA 4: NIMBUS ARCHIPELAGO (Stages 4-1 to 4-3)
  // ===========================================================================
  {
    id: 9, area: 4, name: '4-1: Cloudwalk Causeway', biome: 'nimbus',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Soar through Golden Boost Rings across the sunset sky-islands!',
    blocks: [
      isl(0, 0, 0, 8, 8),
      isl(14, 2.0, -2.0, 8, 7),
      isl(28, 3.8, 2.0, 9, 8),
      plat(36, 4.8, 0, 4.2, 4.2, 'crumble'),
      isl(45, 4.8, 0, 10, 9),
      wall(49.5, 4.8, 0, 0.9, 3.6, 5.5, 'gate_a'),
      isl(55.5, 4.8, 0, 8, 8),
    ],
    entities: [
      { type: 'boost_ring', x: 6.5, y: 2.0, z: -0.8, vx: 13, vy: 9.5, vz: -1.8 },
      ...dewLine(8, 2.5, -1.0, 14, 2.0, -2.0, 4),
      { type: 'enemy', kind: 'popper', x: 15, y: 2.0, z: -2.0, range: 2.0 },
      { type: 'shard', x: 14, y: 3.2, z: -4.4 },
      { type: 'boost_ring', x: 20.5, y: 3.8, z: 0, vx: 13, vy: 9.5, vz: 2.8 },
      { type: 'checkpoint', x: 27, y: 3.8, z: 2.0 },
      { type: 'enemy', kind: 'hopper', x: 29, y: 3.8, z: 1.5, range: 2.8 },
      { type: 'shard', x: 28, y: 5.0, z: 4.8 },
      { type: 'berry', x: 42, y: 5.6, z: 3.0 },
      { type: 'enemy', kind: 'jelly', x: 45, y: 6.2, z: -1.5, range: 2.8 },
      { type: 'switch', x: 45.5, y: 4.8, z: -3.2, channel: 'a' },
      { type: 'conduit', x: 45.5, y: 4.8, z: 3.2, channel: 'a' },
      { type: 'shard', x: 54, y: 6.0, z: -2.4 },
      { type: 'portal', x: 58, y: 4.8, z: 0 },
    ],
    landmarks: [
      { kind: 'windmill', x: -2.8, y: 0, z: -2.8, rotY: 0.3 },
      { kind: 'arch', x: 14, y: 2.0, z: -2.0, span: 4.2, height: 3.5 },
      { kind: 'windmill', x: 49.5, y: 4.8, z: -3.4, rotY: -0.3 },
    ],
  },

  {
    id: 10, area: 4, name: '4-2: Astral Observatory', biome: 'nimbus',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Ascend the floating Observatory tiers, unlock the Dual Gates, and reach the Grand Tier 4 Altar!',
    blocks: [
      isl(0, 0, 0, 9, 8),
      mov(8.5, 0.4, 0, 4.2, 4.2, 5.5, 2.4, 0, 2.5),
      isl(20, 2.8, 0, 11, 10),
      // Upper balcony with Relic!
      plat(20, 6.2, -6.5, 6, 4.5),
      wall(25, 2.8, 0, 0.9, 3.6, 6.0, 'gate_key'),
      isl(33, 3.4, 0, 10, 9),
      wall(37.5, 3.4, 0, 0.9, 3.6, 5.5, 'gate_a'),
      isl(44, 3.8, 0, 9, 8),
    ],
    entities: [
      ...dewLine(2, 0, 0, 18, 2.8, 0, 5),
      { type: 'bounce', x: 20, y: 2.8, z: -3.4 },
      { type: 'relic', x: 20, y: 7.3, z: -6.5 },
      { type: 'shard', x: 18, y: 7.3, z: -6.5 },
      { type: 'enemy', kind: 'beetle', x: 20, y: 2.8, z: 2.0, range: 2.8 },
      { type: 'checkpoint', x: 22.5, y: 2.8, z: 0 },
      { type: 'crate', x: 31, y: 3.4, z: -2.0 },
      { type: 'plate', x: 35, y: 3.4, z: -2.0, channel: 'a' },
      { type: 'enemy', kind: 'popper', x: 33.5, y: 3.4, z: 2.6, range: 2.0 },
      { type: 'shard', x: 33, y: 4.5, z: 3.2 },
      { type: 'berry', x: 31, y: 4.2, z: 3.0 },
      { type: 'shard', x: 43, y: 5.0, z: -2.6 },
      { type: 'altar', x: 43.5, y: 3.8, z: 2.5, tier: 4 },
      { type: 'portal', x: 47, y: 3.8, z: 0 },
    ],
  },

  {
    id: 11, area: 4, name: '4-3: Skycrown Arena', biome: 'nimbus',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Soar up to Skycrown Peak—Vex awaits for Rival Clash II!',
    blocks: [
      isl(0, 0, 0, 8, 7),
      isl(14, 2.2, 0, 8, 8),
      // Rival Clash II Arena!
      isl(32, 3.0, 0, 18, 16),
    ],
    entities: [
      { type: 'boost_ring', x: 6.5, y: 2.0, z: 0, vx: 13, vy: 9.5, vz: 0 },
      ...dewLine(8, 2.4, 0, 15, 2.2, 0, 4),
      { type: 'enemy', kind: 'jelly', x: 14, y: 3.8, z: -1.8, range: 2.4 },
      { type: 'berry', x: 15, y: 3.0, z: 2.5 },
      { type: 'checkpoint', x: 16.5, y: 2.2, z: 0 },
      { type: 'boost_ring', x: 20.5, y: 3.8, z: 0, vx: 12, vy: 8.5, vz: 0 },
      { type: 'altar', x: 25.5, y: 3.0, z: 5.8, tier: 4 },
      { type: 'shard', x: 32, y: 4.2, z: -6.0 },
      { type: 'portal', x: 39.5, y: 3.0, z: 0, lockedByBoss: true },
    ],
    boss: { kind: 'vex_mid2', x: 34, y: 4.0, z: 0, center: [32, 3.0, 0], radius: 7.6 },
  },

  // ===========================================================================
  // AREA 5: MOONBLOOM CANOPY (Stages 5-1 to 5-3)
  // ===========================================================================
  {
    id: 12, area: 5, name: '5-1: Lantern Boughs', biome: 'moonbloom',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Bounce along glowing twilight toadstools through the bioluminescent sky-canopy!',
    blocks: [
      isl(0, 0, 0, 8, 8),
      isl(11, 1.4, -2.0, 8, 7),
      isl(22, 3.4, 1.5, 9, 8),
      plat(31, 4.2, 0, 4, 4, 'crumble'),
      isl(40, 4.2, 0, 11, 9),
      wall(45, 4.2, 0, 0.9, 3.6, 5.5, 'gate_a'),
      isl(51, 4.2, 0, 8, 8),
    ],
    entities: [
      ...dewLine(2, 0, 0, 12, 1.4, -2.0, 5),
      { type: 'bounce', x: 13.5, y: 1.4, z: -0.5 },
      { type: 'enemy', kind: 'hopper', x: 11, y: 1.4, z: -2.4, range: 2.2 },
      { type: 'shard', x: 11, y: 2.6, z: -4.2 },
      { type: 'enemy', kind: 'beetle', x: 22, y: 3.4, z: 1.5, range: 2.8 },
      { type: 'checkpoint', x: 24.5, y: 3.4, z: 0.5 },
      { type: 'shard', x: 22, y: 4.6, z: 4.5 },
      { type: 'berry', x: 37, y: 5.0, z: 3.2 },
      { type: 'enemy', kind: 'jelly', x: 40, y: 5.8, z: -1.5, range: 2.8 },
      { type: 'enemy', kind: 'popper', x: 42, y: 4.2, z: 2.6, range: 1.8 },
      { type: 'switch', x: 40.5, y: 4.2, z: -3.2, channel: 'a' },
      { type: 'shard', x: 49.5, y: 5.4, z: -2.5 },
      { type: 'portal', x: 53.5, y: 4.2, z: 0 },
    ],
    landmarks: [
      { kind: 'arch', x: 3.4, y: 0, z: 0, span: 4.2, height: 3.4 },
      { kind: 'waterfall', x: 22, y: 3.4, z: 5.4, width: 2.2, height: 8.0 },
      { kind: 'arch', x: 47.4, y: 4.2, z: 0, span: 4.4, height: 3.6 },
    ],
  },

  {
    id: 13, area: 5, name: '5-2: Starpetal Spire', biome: 'moonbloom',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Climb the spiral Starpetal islands and unlock the Canopy Seal with 2 Relics!',
    blocks: [
      isl(0, 0, 0, 8, 8),
      isl(11, 1.5, -3.0, 8, 7),
      isl(21, 3.2, -5.0, 8, 7),
      mov(28, 3.2, -2.0, 4.4, 4.4, 0, 1.5, 5.5, 2.5),
      isl(29, 4.8, 7.0, 9, 8),
      isl(41, 4.8, 3.0, 11, 9),
      wall(46, 4.8, 3.0, 0.9, 3.6, 5.5, 'gate_key'),
      isl(52, 4.8, 3.0, 8, 8),
    ],
    entities: [
      ...dewLine(2, 0, 0, 21, 3.2, -5.0, 6),
      { type: 'enemy', kind: 'popper', x: 11, y: 1.5, z: -3.0, range: 2.0 },
      { type: 'relic', x: 21, y: 4.4, z: -7.0 },
      { type: 'shard', x: 23, y: 4.4, z: -3.0 },
      { type: 'checkpoint', x: 26, y: 4.8, z: 7.0 },
      { type: 'enemy', kind: 'beetle', x: 29, y: 4.8, z: 7.0, range: 2.6 },
      { type: 'relic', x: 31.5, y: 5.9, z: 9.2 },
      { type: 'shard', x: 29, y: 5.9, z: 4.5 },
      { type: 'boost_ring', x: 35, y: 6.2, z: 5.0, vx: 11, vy: 7.5, vz: -3.5 },
      { type: 'enemy', kind: 'jelly', x: 41, y: 6.4, z: 2.5, range: 2.8 },
      { type: 'berry', x: 39, y: 5.6, z: 6.2 },
      { type: 'shard', x: 50.5, y: 6.0, z: 0.5 },
      { type: 'altar', x: 51, y: 4.8, z: 5.5, tier: 5 },
      { type: 'portal', x: 54.5, y: 4.8, z: 3.0 },
    ],
  },

  {
    id: 14, area: 5, name: '5-3: Lumina Pavilion', biome: 'moonbloom',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Dance with Empress Lumina, Starwing Sovereign, to open the path to Prism Citadel!',
    blocks: [
      isl(0, 0, 0, 8, 7),
      plat(9, 1.0, 0, 4.2, 4.2, 'crumble'),
      isl(18, 1.8, 0, 8, 8),
      // Empress Lumina Arena!
      isl(35, 2.2, 0, 18, 16),
    ],
    entities: [
      ...dewLine(2, 0, 0, 18, 1.8, 0, 5),
      { type: 'enemy', kind: 'hopper', x: 18, y: 1.8, z: -2.0, range: 2.4 },
      { type: 'berry', x: 18, y: 2.6, z: 2.6 },
      { type: 'checkpoint', x: 20.5, y: 1.8, z: 0 },
      { type: 'boost_ring', x: 23.5, y: 3.2, z: 0, vx: 11, vy: 8, vz: 0 },
      { type: 'altar', x: 28.5, y: 2.2, z: 5.8, tier: 5 },
      { type: 'shard', x: 35, y: 3.4, z: -6.0 },
      { type: 'portal', x: 42.5, y: 2.2, z: 0, lockedByBoss: true },
    ],
    landmarks: [
      { kind: 'arch', x: 26.4, y: 2.2, z: 0, span: 5.4, height: 4.2 },
    ],
    boss: { kind: 'empress_lumina', x: 37, y: 4.0, z: 0, center: [35, 2.2, 0], radius: 7.6 },
  },

  // ===========================================================================
  // AREA 6: PRISM CITADEL & HORIZON SUMMIT (Stages 6-1 to 6-3)
  // ===========================================================================
  {
    id: 15, area: 6, name: '6-1: Obsidian Causeway', biome: 'citadel',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Brave the molten channels and fortified gates of Prism Citadel!',
    blocks: [
      isl(0, 0, 0, 8, 8),
      plat(9, -0.4, 0, 7, 6, 'hazard'),
      mov(8, 0.8, 0, 4.0, 4.0, 6.0, 0.4, 0, 2.7),
      isl(20, 1.4, 0, 11, 9),
      wall(25, 1.4, 0, 0.9, 3.6, 5.5, 'gate_a'),
      plat(31, 2.0, -2.0, 4, 4, 'crumble'),
      plat(36, 2.6, 2.0, 4, 4, 'crumble'),
      isl(45, 2.8, 0, 11, 9),
      wall(50, 2.8, 0, 0.9, 3.6, 5.5, 'gate_b'),
      isl(56, 2.8, 0, 8, 8),
    ],
    entities: [
      ...dewLine(2, 0, 0, 18, 1.4, 0, 5),
      { type: 'enemy', kind: 'beetle', x: 20, y: 1.4, z: 2.0, range: 2.8 },
      { type: 'crate', x: 18, y: 1.4, z: -2.2 },
      { type: 'plate', x: 22.5, y: 1.4, z: -2.2, channel: 'a' },
      { type: 'conduit', x: 22, y: 1.4, z: 3.0, channel: 'a' },
      { type: 'checkpoint', x: 23.5, y: 1.4, z: 0 },
      { type: 'shard', x: 20, y: 2.6, z: -3.5 },
      { type: 'enemy', kind: 'popper', x: 44, y: 2.8, z: -2.5, range: 2.0 },
      { type: 'enemy', kind: 'jelly', x: 46, y: 4.4, z: 1.5, range: 2.6 },
      { type: 'switch', x: 45.5, y: 2.8, z: 3.2, channel: 'b' },
      { type: 'berry', x: 42.5, y: 3.6, z: -2.8 },
      { type: 'shard', x: 54.5, y: 4.0, z: 2.4 },
      { type: 'portal', x: 58.5, y: 2.8, z: 0 },
    ],
  },

  {
    id: 16, area: 6, name: '6-2: Horizon Ascent', biome: 'citadel',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Ascend the final citadel gauntlet, unlock your Tier 5 Prism Apex form, and step into the Summit!',
    blocks: [
      isl(0, 0, 0, 8, 8),
      isl(13, 2.2, -2.0, 9, 8),
      plat(21, 3.2, 0, 4, 4, 'crumble'),
      isl(29, 4.0, 2.0, 10, 9),
      mov(38, 4.2, 0, 4.5, 4.5, 6.0, 2.0, -2.0, 2.6),
      isl(50, 6.2, -1.0, 11, 10),
    ],
    entities: [
      { type: 'boost_ring', x: 6.2, y: 2.0, z: -0.8, vx: 12.5, vy: 9.2, vz: -1.8 },
      ...dewLine(8, 2.4, -1.0, 14, 2.2, -2.0, 4),
      { type: 'enemy', kind: 'beetle', x: 13.5, y: 2.2, z: -2.0, range: 2.8 },
      { type: 'shard', x: 13, y: 3.4, z: -4.8 },
      { type: 'checkpoint', x: 27, y: 4.0, z: 2.0 },
      { type: 'enemy', kind: 'popper', x: 30, y: 4.0, z: 4.2, range: 2.0 },
      { type: 'enemy', kind: 'jelly', x: 31, y: 5.5, z: -0.5, range: 2.6 },
      { type: 'berry', x: 28, y: 4.8, z: -1.5 },
      { type: 'shard', x: 30, y: 5.2, z: 5.2 },
      { type: 'shard', x: 48, y: 7.4, z: -4.0 },
      { type: 'shard', x: 48, y: 7.4, z: 2.4 },
      { type: 'altar', x: 49.5, y: 6.2, z: 2.8, tier: 5 },
      { type: 'portal', x: 53.5, y: 6.2, z: -1.0 },
    ],
  },

  {
    id: 17, area: 6, name: '6-3: The Prism Horizon', biome: 'summit',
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
      { type: 'altar', x: -10.5, y: 0, z: 0, tier: 5 },
    ],
    landmarks: [
      { kind: 'arch', x: -11.2, y: 0, z: 0, span: 6.2, height: 4.8 },
      { kind: 'arch', x: 11.2, y: 0, z: 0, span: 6.2, height: 4.8 },
      { kind: 'waterfall', x: 0, y: 0, z: 9.8, width: 3.2, height: 9.0 },
    ],
    boss: { kind: 'vex_final', x: 7.5, y: 0.8, z: 0, center: [0, 0, 0], radius: 10.5 },
  },
];
