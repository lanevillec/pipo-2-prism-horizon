// 6 New 3D Sequel Realms — 18 Handcrafted 3D Stages with Enclosed Puzzles & Earned Pacing!
export const AREAS = [
  { id: 1, name: 'Area 1: Sunpetal Forest', biome: 'sunpetal', color: '#4ed978' },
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

/**
 * Enclosed 3D Gate Barrier: builds a tall glowing puzzle gate flanked on both sides by solid
 * biome walls anchored deep into the ground (-0.6) and rising too tall to double-jump over,
 * so players must genuinely solve the 3D puzzle instead of walking or hopping around!
 */
const gateBarrier = (x, y, z, gateD, kind, flankSpan = 8.5, gateH = 5.0) => {
  // `barrier` makes the gate and its walls impossible to get over, however high Pipo bounces
  const out = [{ ...wall(x, y, z, 0.9, gateH, gateD, kind), barrier: true }];
  const baseBot = flankSpan >= 10 ? -0.6 : y;
  const wallTop = y + gateH + 0.45;
  const wallH = Math.max(gateH + 0.45, wallTop - baseBot);
  const wallCenterY = baseBot + wallH / 2;

  const northStart = z - gateD / 2;
  const northD = Math.max(1.2, northStart - (-flankSpan));
  const southStart = z + gateD / 2;
  const southD = Math.max(1.2, flankSpan - southStart);

  out.push({ x, y: wallCenterY, z: northStart - northD / 2, w: 1.25, h: wallH, d: northD, kind: 'solid_wall', barrier: true, side: -1 });
  out.push({ x, y: wallCenterY, z: southStart + southD / 2, w: 1.25, h: wallH, d: southD, kind: 'solid_wall', barrier: true, side: 1 });
  return out;
};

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

// --- Element routes ----------------------------------------------------------------------------
// Every stage but the last has one optional side route: a sleeping Element Bridge out to an
// islet holding a Prism Cache. Bridge and islet are only outlines until a form of the right
// element wakes them at the resonator (its pips show which), so the form Pipo took decides
// which caches a run can reach. Each realm's three stages between them answer to all ten.
const ROUTE_GAP = 6.2;
const ROUTE_SETS = {
  A: ['flame', 'frost', 'shadow', 'wind'],
  B: ['holy', 'volt', 'astral', 'terra'],
};
// stage index -> [x, ground height, z of the island edge it leaves from, side (-1 back, 1 front), elements]
const ROUTES = {
  0: [36.6, 1.4, -4.75, -1, ROUTE_SETS.A],
  1: [20.4, 2.2, -2.2, -1, ROUTE_SETS.B],
  2: [15.4, 1.0, -4.3, -1, ['water', 'bloom', 'flame', 'holy']],
  3: [23.8, 1.4, -4.7, -1, ROUTE_SETS.A],
  4: [34.6, 2.2, -4.7, -1, ROUTE_SETS.B],
  5: [25.6, 2.2, -4.3, -1, ['water', 'bloom', 'frost', 'volt']],
  6: [40.4, 2.2, -4.5, -1, ROUTE_SETS.A],
  7: [40.5, 2.2, -3.7, -1, ROUTE_SETS.B],
  8: [25.4, 1.6, -3.9, -1, ['water', 'bloom', 'shadow', 'astral']],
  9: [31.4, 3.8, -2.2, -1, ROUTE_SETS.A],
  10: [32.3, 3.4, -4.7, -1, ROUTE_SETS.B],
  11: [12.3, 2.2, -4.1, -1, ['water', 'bloom', 'wind', 'terra']],
  12: [41.2, 4.2, -4.7, -1, ROUTE_SETS.A],
  13: [39.6, 4.8, -1.7, -1, ROUTE_SETS.B],
  14: [16.3, 1.8, -4.1, -1, ['water', 'bloom', 'flame', 'volt']],
  15: [20.6, 1.4, 4.7, 1, ['flame', 'frost', 'shadow', 'wind', 'water']],
  16: [15.8, 2.2, -6.2, -1, ['holy', 'volt', 'astral', 'terra', 'bloom']],
};
function addElementRoute(lvl, [x, top, edge, side, elements]) {
  const far = edge + side * ROUTE_GAP;
  lvl.blocks.push(
    { ...plat(x, top, edge + (side * ROUTE_GAP) / 2, 2.4, ROUTE_GAP), passable: true, route: true },
    { ...isl(x, top, far + side * 2.5, 5, 5), passable: true, route: true }
  );
  // Appended after the stage's own entities, so saved shard pickups keep their indices
  lvl.entities.push(
    { type: 'resonator', x: x - 2.0, y: top, z: edge - side * 0.9, elements },
    { type: 'cache', x, y: top, z: far + side * 2.9 }
  );
}

export const LEVELS = [
  // ===========================================================================
  // AREA 1: SUNPETAL FOREST (Stages 1-1 to 1-3) — 6 Shards + 3 from the guardian (Tier 1 needs 2, so it can be earned in 1-1)
  // ===========================================================================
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

  // ===========================================================================
  // AREA 2: SUNKEN TEMPLE RUINS (Stages 2-1 to 2-3) — 8 Shards Total (Tier 2 needs 8)
  // The realm's own pieces are the geyser, which throws Pipo 4.7 up (ledges it serves sit 3.6
  // above it, their edge about 2 from its middle), and the aqueduct: a straight raised run whose
  // every other span crumbles. One crate in the whole realm, in 2-1.
  // ===========================================================================
  {
    id: 3, area: 2, name: '2-1: Aqueduct Walk', biome: 'sunken',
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
    ],
    landmarks: [
      { kind: 'arch', x: 3.4, y: 0, z: 0, span: 4.4, height: 3.6 },
      { kind: 'waterfall', x: 11.2, y: 0.8, z: 2.6, width: 2.6, height: 6.5 },
      { kind: 'arch', x: 28.8, y: 1.4, z: 0, span: 4.8, height: 3.8 },
      { kind: 'arch', x: 60.6, y: 1.8, z: 0, span: 4.8, height: 3.8 },
    ],
  },

  {
    id: 4, area: 2, name: '2-2: Vault of Echoes', biome: 'sunken',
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
      { type: 'altar', x: 74.3, y: 2.2, z: 2.5, tier: 2 },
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
    id: 5, area: 2, name: '2-3: Obelisk Courtyard', biome: 'sunken',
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
      { type: 'altar', x: 39.8, y: 2.2, z: 5.6, tier: 2 },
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

  // ===========================================================================
  // AREA 3: FROSTPRISM GLACIER (Stages 3-1 to 3-3) — 10 Shards Total (Tier 3 needs 10)
  // ===========================================================================
  {
    id: 6, area: 3, name: '3-1: Shimmering Drift', biome: 'glacier',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Keep your footing on slippery Glacier Ice! Lock the Frost Plate with a Rune Crate and hit the Glacier Switch!',
    blocks: [
      isl(0, 0, 0, 8.2, 8.0),
      isl(11.2, 0.6, 0, 10.4, 8.2, 2.4, 'ice'),
      plat(20.4, 1.6, -2.5, 4.6, 4.6, 'ice'),
      isl(29.8, 1.8, 0, 11.2, 9.2, 2.4, 'ice'),
      plat(29.8, 5.4, -5.6, 5.2, 4.2),
      isl(43.2, 2.2, 0, 11.2, 9.0, 2.4, 'ice'),
      ...gateBarrier(48.4, 2.2, 0, 4.8, 'gate_a'),
      // Second Glacier Plaza with elevated Switch & Gate B!
      isl(58.5, 2.2, 0, 11.0, 9.2, 2.4, 'ice'),
      plat(58.5, 5.6, 5.4, 5.2, 4.2),
      ...gateBarrier(63.6, 2.2, 0, 4.8, 'gate_b'),
      isl(70.8, 2.2, 0, 8.8, 8.2),
    ],
    entities: [
      ...dewLine(2, 0, 0, 14, 0.6, 0, 5),
      { type: 'enemy', kind: 'jelly', x: 11.2, y: 2.0, z: -2.0, range: 2.6 },
      { type: 'enemy', kind: 'hopper', x: 13.4, y: 0.6, z: 2.2, range: 2.5 },
      { type: 'shard', x: 11.2, y: 1.8, z: 2.8 },
      { type: 'bounce', x: 29.8, y: 1.8, z: -2.8 },
      { type: 'shard', x: 29.8, y: 6.5, z: -5.6 },
      { type: 'checkpoint', x: 27.6, y: 1.8, z: 1.8 },
      { type: 'enemy', kind: 'crystal_crab', x: 31.6, y: 1.8, z: 1.4, range: 2.5 },
      // Pure Ice Crate + Plate puzzle (no bypass switch!)
      { type: 'crate', x: 41.8, y: 2.2, z: 2.0 },
      { type: 'plate', x: 45.8, y: 2.2, z: 2.0, channel: 'a' },
      { type: 'enemy', kind: 'beetle', x: 43.2, y: 2.2, z: 0.2, range: 2.6 },
      { type: 'berry', x: 39.8, y: 3.0, z: 2.8 },
      // Glacier Balcony Switch Courtyard
      { type: 'checkpoint', x: 54.4, y: 2.2, z: 0 },
      { type: 'enemy', kind: 'popper', x: 59.0, y: 2.2, z: -2.6, range: 1.8 },
      { type: 'bounce', x: 56.2, y: 2.2, z: 3.2 },
      { type: 'switch', x: 58.5, y: 5.6, z: 5.4, channel: 'b' },
      { type: 'shard', x: 60.2, y: 6.7, z: 5.4 },
      { type: 'shard', x: 69.5, y: 3.3, z: -2.6 },
      { type: 'portal', x: 73.6, y: 2.2, z: 0 },
    ],
    landmarks: [
      { kind: 'arch', x: 6.2, y: 0.6, z: 0, span: 4.4, height: 3.5 },
      { kind: 'waterfall', x: 11.2, y: 0.6, z: 4.1, width: 2.0, height: 7.0 },
      { kind: 'arch', x: 48.4, y: 2.2, z: 0, span: 4.8, height: 3.8 },
      { kind: 'arch', x: 63.6, y: 2.2, z: 0, span: 4.8, height: 3.8 },
    ],
  },

  {
    id: 7, area: 3, name: '3-2: Prism Bridge', biome: 'glacier',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Cross crumbling glacier spans and moving crystal lifts to claim 2 Glacier Relics!',
    blocks: [
      isl(0, 0, 0, 8.0, 7.2),
      plat(7.8, 0.6, 0, 3.6, 3.8, 'crumble'),
      plat(12.8, 1.2, 0, 3.6, 3.8, 'crumble'),
      isl(20.4, 1.6, 0, 10.5, 9.2, 2.4, 'ice'),
      mov(28.5, 1.6, -2.0, 4.2, 4.2, 0, 3.0, -5.0, 2.3),
      plat(28.5, 4.6, -9.6, 5.5, 4.5),
      mov(29.8, 1.6, 2.0, 4.5, 4.2, 7.5, 0.6, 0, 2.4),
      isl(43.2, 2.2, 1.0, 11.0, 9.4),
      plat(43.2, 5.2, 6.8, 5.2, 4.2),
      ...gateBarrier(48.4, 2.2, 1.0, 4.8, 'gate_key'),
      plat(53.4, 2.2, 1.0, 3.6, 3.8, 'crumble'),
      isl(61.5, 2.2, 1.0, 9.5, 8.6),
    ],
    entities: [
      ...dewLine(2, 0, 0, 18, 1.6, 0, 6),
      { type: 'enemy', kind: 'jelly', x: 19.2, y: 3.0, z: -2.2, range: 2.8 },
      { type: 'enemy', kind: 'crystal_crab', x: 21.4, y: 1.6, z: 2.2, range: 2.6 },
      { type: 'checkpoint', x: 23.0, y: 1.6, z: 0 },
      { type: 'relic', x: 28.5, y: 5.7, z: -9.6 },
      { type: 'shard', x: 26.8, y: 5.7, z: -9.6 },
      { type: 'enemy', kind: 'popper', x: 42.5, y: 2.2, z: -2.2, range: 1.8 },
      { type: 'bounce', x: 43.2, y: 2.2, z: 3.8 },
      { type: 'relic', x: 43.2, y: 6.3, z: 6.8 },
      { type: 'shard', x: 45.0, y: 3.3, z: -2.8 },
      { type: 'berry', x: 40.2, y: 3.0, z: 3.6 },
      { type: 'shard', x: 59.5, y: 3.3, z: -2.4 },
      { type: 'altar', x: 60.5, y: 2.2, z: 3.8, tier: 3 },
      { type: 'portal', x: 64.6, y: 2.2, z: 1.0 },
    ],
    landmarks: [
      { kind: 'arch', x: 48.4, y: 2.2, z: 1.0, span: 4.8, height: 3.8 },
    ],
  },

  {
    id: 8, area: 3, name: '3-3: Geode Amphitheater', biome: 'glacier',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Skate into the Geode Amphitheater and out-dance King Clack, Prism Shell Sovereign!',
    blocks: [
      isl(0, 0, 0, 8.0, 7.2),
      isl(11.4, 0.8, 0, 9.0, 7.6, 2.4, 'ice'),
      plat(19.6, 1.4, -1.6, 3.8, 3.8, 'crumble'),
      isl(27.5, 1.6, 0, 8.2, 7.8, 2.4, 'ice'),
      // King Clack Arena!
      isl(43.5, 1.6, 0, 18.5, 16.0, 2.6, 'ice'),
    ],
    entities: [
      ...dewLine(2, 0, 0, 16, 1.4, 0, 5),
      { type: 'enemy', kind: 'crystal_crab', x: 11.4, y: 0.8, z: 0, range: 2.6 },
      { type: 'enemy', kind: 'popper', x: 27.5, y: 1.6, z: -2.4, range: 1.8 },
      { type: 'shard', x: 11.4, y: 2.0, z: -2.8 },
      { type: 'shard', x: 27.5, y: 2.8, z: 2.8 },
      { type: 'berry', x: 28.5, y: 2.4, z: -2.6 },
      { type: 'checkpoint', x: 30.2, y: 1.6, z: 0 },
      { type: 'altar', x: 36.8, y: 1.6, z: 5.8, tier: 3 },
      { type: 'shard', x: 43.5, y: 2.8, z: -6.2 },
      { type: 'portal', x: 51.2, y: 1.6, z: 0, lockedByBoss: true },
    ],
    landmarks: [
      { kind: 'arch', x: 35.0, y: 1.6, z: 0, span: 5.4, height: 4.2 },
      { kind: 'waterfall', x: 43.5, y: 1.6, z: 8.0, width: 2.6, height: 7.8 },
    ],
    boss: { kind: 'king_clack', x: 45.5, y: 2.0, z: 0, center: [43.5, 1.6, 0], radius: 7.8 },
  },

  // ===========================================================================
  // AREA 4: NIMBUS ARCHIPELAGO (Stages 4-1 to 4-3) — 10 Shards Total (Tier 4 needs 10)
  // ===========================================================================
  {
    id: 9, area: 4, name: '4-1: Cloudwalk Causeway', biome: 'nimbus',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Soar through Golden Boost Rings across the sunset sky-islands and unlock the Sky-Arch Gate!',
    blocks: [
      isl(0, 0, 0, 8.2, 8.0),
      isl(14.5, 2.0, -2.0, 8.5, 7.4),
      isl(29.0, 3.8, 2.0, 9.5, 8.4),
      plat(37.4, 4.8, 0, 4.2, 4.2, 'crumble'),
      isl(46.8, 4.8, 0, 11.0, 9.2),
      ...gateBarrier(51.8, 4.8, 0, 4.8, 'gate_a', 4.6, 5.2),
      plat(57.5, 5.2, 0, 4.0, 4.0, 'crumble'),
      isl(65.5, 5.4, 0, 9.0, 8.4),
    ],
    entities: [
      { type: 'boost_ring', x: 6.5, y: 2.0, z: -0.8, vx: 13, vy: 9.5, vz: -1.8 },
      ...dewLine(8, 2.5, -1.0, 14.5, 2.0, -2.0, 4),
      { type: 'enemy', kind: 'popper', x: 15.5, y: 2.0, z: -2.0, range: 2.0 },
      { type: 'shard', x: 14.5, y: 3.2, z: -4.6 },
      { type: 'boost_ring', x: 21.2, y: 3.8, z: 0, vx: 13, vy: 9.5, vz: 2.8 },
      { type: 'checkpoint', x: 27.8, y: 3.8, z: 2.0 },
      { type: 'enemy', kind: 'drone', x: 29.8, y: 3.8, z: 1.5, range: 2.8 },
      { type: 'shard', x: 29.0, y: 5.0, z: 4.8 },
      { type: 'berry', x: 43.5, y: 5.6, z: 3.0 },
      { type: 'enemy', kind: 'jelly', x: 46.8, y: 6.4, z: -1.5, range: 2.8 },
      { type: 'crate', x: 45.0, y: 4.8, z: 2.4 },
      { type: 'plate', x: 49.0, y: 4.8, z: 2.4, channel: 'a' },
      { type: 'shard', x: 46.8, y: 6.0, z: 3.6 },
      { type: 'shard', x: 64.0, y: 6.6, z: -2.6 },
      { type: 'portal', x: 68.4, y: 5.4, z: 0 },
    ],
    landmarks: [
      { kind: 'windmill', x: -2.8, y: 0, z: -2.8, rotY: 0.3 },
      { kind: 'arch', x: 14.5, y: 2.0, z: -2.0, span: 4.2, height: 3.5 },
      { kind: 'windmill', x: 51.8, y: 4.8, z: -3.4, rotY: -0.3 },
    ],
  },

  {
    id: 10, area: 4, name: '4-2: Astral Observatory', biome: 'nimbus',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Ascend the floating Observatory tiers, unlock the Dual Gates, and reach the Grand Tier 4 Altar!',
    blocks: [
      isl(0, 0, 0, 9.0, 8.0),
      mov(8.8, 0.4, 0, 4.2, 4.2, 6.0, 2.4, 0, 2.6),
      isl(20.8, 2.8, 0, 11.2, 10.0),
      // Upper balcony with Relic!
      plat(20.8, 6.2, -6.6, 6.0, 4.6),
      ...gateBarrier(26.0, 2.8, 0, 5.0, 'gate_key', 5.0, 5.2),
      isl(35.0, 3.4, 0, 11.0, 9.4),
      ...gateBarrier(40.0, 3.4, 0, 4.8, 'gate_a', 4.7, 5.2),
      plat(45.8, 3.8, 0, 4.0, 4.0, 'crumble'),
      isl(53.5, 4.2, 0, 9.6, 8.6),
    ],
    entities: [
      ...dewLine(2, 0, 0, 18.5, 2.8, 0, 5),
      { type: 'bounce', x: 20.8, y: 2.8, z: -3.4 },
      { type: 'relic', x: 20.8, y: 7.3, z: -6.6 },
      { type: 'shard', x: 18.8, y: 7.3, z: -6.6 },
      { type: 'enemy', kind: 'beetle', x: 20.8, y: 2.8, z: 2.2, range: 2.8 },
      { type: 'checkpoint', x: 23.4, y: 2.8, z: 0 },
      { type: 'crate', x: 33.4, y: 3.4, z: 2.2 },
      { type: 'plate', x: 37.4, y: 3.4, z: 2.2, channel: 'a' },
      { type: 'enemy', kind: 'drone', x: 35.5, y: 3.4, z: -2.8, range: 2.0 },
      { type: 'shard', x: 35.0, y: 4.5, z: 3.4 },
      { type: 'berry', x: 32.5, y: 4.2, z: 3.0 },
      { type: 'shard', x: 52.0, y: 5.4, z: -2.8 },
      { type: 'altar', x: 53.0, y: 4.2, z: 2.6, tier: 4 },
      { type: 'portal', x: 56.6, y: 4.2, z: 0 },
    ],
  },

  {
    id: 11, area: 4, name: '4-3: Skycrown Arena', biome: 'nimbus',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Soar up to Skycrown Peak—Vex awaits for Rival Clash II!',
    blocks: [
      isl(0, 0, 0, 8.0, 7.2),
      isl(14.5, 2.2, 0, 8.6, 8.2),
      plat(23.2, 2.8, 0, 4.0, 4.0, 'crumble'),
      // Rival Clash II Arena!
      isl(38.5, 3.0, 0, 18.5, 16.0),
    ],
    entities: [
      { type: 'boost_ring', x: 6.5, y: 2.0, z: 0, vx: 13, vy: 9.5, vz: 0 },
      ...dewLine(8, 2.4, 0, 15, 2.2, 0, 4),
      { type: 'enemy', kind: 'drone', x: 14.5, y: 2.2, z: -1.8, range: 2.6 },
      { type: 'shard', x: 14.5, y: 3.4, z: 2.8 },
      { type: 'berry', x: 16.2, y: 3.0, z: -2.4 },
      { type: 'checkpoint', x: 17.5, y: 2.2, z: 0 },
      { type: 'boost_ring', x: 26.8, y: 4.2, z: 0, vx: 12, vy: 8.5, vz: 0 },
      { type: 'altar', x: 31.8, y: 3.0, z: 5.8, tier: 4 },
      { type: 'shard', x: 38.5, y: 4.2, z: -6.2 },
      { type: 'shard', x: 43.0, y: 4.2, z: 5.8 },
      { type: 'portal', x: 46.2, y: 3.0, z: 0, lockedByBoss: true },
    ],
    boss: { kind: 'vex_mid2', x: 40.5, y: 4.0, z: 0, center: [38.5, 3.0, 0], radius: 7.8 },
  },

  // ===========================================================================
  // AREA 5: MOONBLOOM CANOPY (Stages 5-1 to 5-3) — 10 Shards Total (Tier 5 needs 10)
  // ===========================================================================
  {
    id: 12, area: 5, name: '5-1: Lantern Boughs', biome: 'moonbloom',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Bounce along glowing twilight toadstools, lock the Moonbloom Plate, and strike the Canopy Switch!',
    blocks: [
      isl(0, 0, 0, 8.2, 8.0),
      isl(11.4, 1.4, -2.0, 8.4, 7.4),
      isl(22.8, 3.4, 1.5, 9.5, 8.4),
      plat(31.8, 4.2, 0, 4.0, 4.0, 'crumble'),
      isl(41.2, 4.2, 0, 11.4, 9.4),
      ...gateBarrier(46.4, 4.2, 0, 4.8, 'gate_a'),
      isl(56.4, 4.2, 0, 11.0, 9.2),
      plat(56.4, 7.6, -5.6, 5.2, 4.2),
      ...gateBarrier(61.5, 4.2, 0, 4.8, 'gate_b'),
      isl(68.8, 4.2, 0, 8.8, 8.2),
    ],
    entities: [
      ...dewLine(2, 0, 0, 12, 1.4, -2.0, 5),
      { type: 'bounce', x: 13.8, y: 1.4, z: -0.5 },
      { type: 'enemy', kind: 'hopper', x: 11.4, y: 1.4, z: -2.4, range: 2.2 },
      { type: 'shard', x: 11.4, y: 2.6, z: -4.4 },
      { type: 'enemy', kind: 'beetle', x: 22.8, y: 3.4, z: 1.5, range: 2.8 },
      { type: 'checkpoint', x: 25.4, y: 3.4, z: 0.5 },
      { type: 'shard', x: 22.8, y: 4.6, z: 4.6 },
      { type: 'berry', x: 38.0, y: 5.0, z: 3.2 },
      { type: 'enemy', kind: 'moth', x: 41.2, y: 4.2, z: -1.5, range: 2.8 },
      { type: 'crate', x: 39.8, y: 4.2, z: 2.2 },
      { type: 'plate', x: 43.8, y: 4.2, z: 2.2, channel: 'a' },
      { type: 'checkpoint', x: 52.6, y: 4.2, z: 0 },
      { type: 'enemy', kind: 'popper', x: 58.2, y: 4.2, z: 2.8, range: 1.8 },
      { type: 'bounce', x: 54.0, y: 4.2, z: -3.2 },
      { type: 'switch', x: 56.4, y: 7.6, z: -5.6, channel: 'b' },
      { type: 'shard', x: 58.0, y: 8.7, z: -5.6 },
      { type: 'shard', x: 67.2, y: 5.4, z: -2.6 },
      { type: 'portal', x: 71.6, y: 4.2, z: 0 },
    ],
    landmarks: [
      { kind: 'arch', x: 3.4, y: 0, z: 0, span: 4.2, height: 3.4 },
      { kind: 'waterfall', x: 22.8, y: 3.4, z: 5.4, width: 2.2, height: 8.0 },
      { kind: 'arch', x: 46.4, y: 4.2, z: 0, span: 4.8, height: 3.8 },
      { kind: 'arch', x: 61.5, y: 4.2, z: 0, span: 4.8, height: 3.8 },
    ],
  },

  {
    id: 13, area: 5, name: '5-2: Starpetal Spire', biome: 'moonbloom',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Climb the spiral Starpetal terraces and unlock the Canopy Seal with 2 Relics!',
    blocks: [
      isl(0, 0, 0, 8.2, 8.0),
      isl(11.4, 1.5, -3.0, 8.4, 7.2),
      isl(21.8, 3.2, -5.0, 8.6, 7.4),
      mov(29.0, 3.2, -2.0, 4.4, 4.4, 0, 1.5, 5.5, 2.5),
      isl(30.0, 4.8, 7.0, 9.4, 8.4),
      isl(42.5, 4.8, 3.0, 11.4, 9.4),
      ...gateBarrier(47.8, 4.8, 3.0, 4.8, 'gate_key'),
      plat(53.2, 4.8, 3.0, 3.8, 3.8, 'crumble'),
      isl(61.5, 4.8, 3.0, 9.0, 8.4),
    ],
    entities: [
      ...dewLine(2, 0, 0, 21.8, 3.2, -5.0, 6),
      { type: 'enemy', kind: 'popper', x: 11.4, y: 1.5, z: -3.0, range: 2.0 },
      { type: 'relic', x: 21.8, y: 4.4, z: -7.2 },
      { type: 'shard', x: 23.6, y: 4.4, z: -3.0 },
      { type: 'checkpoint', x: 27.0, y: 4.8, z: 7.0 },
      { type: 'enemy', kind: 'beetle', x: 30.0, y: 4.8, z: 7.0, range: 2.8 },
      { type: 'relic', x: 32.5, y: 5.9, z: 9.4 },
      { type: 'shard', x: 30.0, y: 5.9, z: 4.4 },
      { type: 'boost_ring', x: 36.2, y: 6.2, z: 5.0, vx: 11, vy: 7.5, vz: -3.5 },
      { type: 'enemy', kind: 'moth', x: 42.5, y: 4.8, z: 2.5, range: 2.8 },
      { type: 'berry', x: 40.2, y: 5.6, z: 6.4 },
      { type: 'shard', x: 60.0, y: 6.0, z: 0.4 },
      { type: 'altar', x: 60.8, y: 4.8, z: 5.6, tier: 5 },
      { type: 'portal', x: 64.4, y: 4.8, z: 3.0 },
    ],
    landmarks: [
      { kind: 'arch', x: 47.8, y: 4.8, z: 3.0, span: 4.8, height: 3.8 },
    ],
  },

  {
    id: 14, area: 5, name: '5-3: Lumina Pavilion', biome: 'moonbloom',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Dance with Empress Lumina, Starwing Sovereign, to open the path to Prism Citadel!',
    blocks: [
      isl(0, 0, 0, 8.0, 7.2),
      plat(9.2, 1.0, 0, 4.2, 4.2, 'crumble'),
      isl(18.5, 1.8, 0, 9.0, 8.2),
      plat(26.8, 2.0, 0, 3.8, 3.8, 'crumble'),
      // Empress Lumina Arena!
      isl(41.5, 2.2, 0, 18.5, 16.0),
    ],
    entities: [
      ...dewLine(2, 0, 0, 18.5, 1.8, 0, 5),
      { type: 'enemy', kind: 'hopper', x: 18.5, y: 1.8, z: -2.0, range: 2.4 },
      { type: 'enemy', kind: 'moth', x: 19.5, y: 1.8, z: 2.2, range: 2.2 },
      { type: 'shard', x: 18.5, y: 3.0, z: 3.0 },
      { type: 'berry', x: 20.5, y: 2.6, z: -2.6 },
      { type: 'checkpoint', x: 21.5, y: 1.8, z: 0 },
      { type: 'boost_ring', x: 29.8, y: 3.4, z: 0, vx: 11, vy: 8, vz: 0 },
      { type: 'altar', x: 35.0, y: 2.2, z: 5.8, tier: 5 },
      { type: 'shard', x: 41.5, y: 3.4, z: -6.2 },
      { type: 'shard', x: 45.8, y: 3.4, z: 5.8 },
      { type: 'portal', x: 49.2, y: 2.2, z: 0, lockedByBoss: true },
    ],
    landmarks: [
      { kind: 'arch', x: 33.0, y: 2.2, z: 0, span: 5.4, height: 4.2 },
    ],
    boss: { kind: 'empress_lumina', x: 43.5, y: 4.0, z: 0, center: [41.5, 2.2, 0], radius: 7.8 },
  },

  // ===========================================================================
  // AREA 6: PRISM CITADEL & HORIZON SUMMIT (Stages 6-1 to 6-3) — 7 Bonus Shards
  // ===========================================================================
  {
    id: 15, area: 6, name: '6-1: Obsidian Causeway', biome: 'citadel',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Brave the molten channels and fortified gates of Prism Citadel!',
    blocks: [
      isl(0, 0, 0, 8.2, 8.0),
      plat(9.2, -0.4, 0, 7.2, 6.0, 'hazard'),
      mov(8.2, 0.8, 0, 4.0, 4.0, 6.2, 0.4, 0, 2.8),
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
    ],
  },

  {
    id: 16, area: 6, name: '6-2: Horizon Ascent', biome: 'citadel',
    spawn: [0, 0.2, 0], voidY: -10,
    hint: 'Ascend the final citadel gauntlet, unlock your Tier 5 Prism Apex form, and step into the Summit!',
    blocks: [
      isl(0, 0, 0, 8.2, 8.0),
      isl(13.5, 2.2, -2.0, 9.4, 8.4),
      plat(21.8, 3.2, 0, 4.0, 4.0, 'crumble'),
      isl(30.2, 4.0, 2.0, 10.6, 9.4),
      mov(39.4, 4.2, 0, 4.5, 4.5, 6.5, 2.0, -2.0, 2.7),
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
      { type: 'altar', x: 51.6, y: 6.2, z: 3.0, tier: 5 },
      { type: 'portal', x: 55.8, y: 6.2, z: -1.0 },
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

for (const [index, route] of Object.entries(ROUTES)) addElementRoute(LEVELS[index], route);

// --- Realm mechanics ---------------------------------------------------------------------------
// Each later realm has a mechanic of its own, set beside the main route so it rewards a detour
// without ever being needed to finish: geysers in the Ruins, updrafts in Nimbus, blinking
// petals in Moonbloom, flame vents in the Citadel. Appended after the stage's own entities so
// saved shard pickups keep their indices.
const dewColumn = (x, y, z, n = 3, from = 2.4, gap = 1.1) =>
  Array.from({ length: n }, (_, i) => ({ type: 'dew', x, y: y + from + i * gap, z }));
const updraft = (x, y, z) => [{ type: 'updraft', x, y, z }, ...dewColumn(x, y, z, 4, 2.2, 1.4)];
const vent = (x, y, z, offset = 0) => ({ type: 'vent', x, y, z, offset });
const petal = (x, y, z, blinkOffset) => ({ ...plat(x, y, z, 2.4, 2.4), blink: true, blinkOffset });

const REALM_EXTRAS = {
  9: { entities: [...updraft(17.2, 2.0, -1.8), ...updraft(48.6, 4.8, -3.4)] },
  10: { entities: [...updraft(2.8, 0, -2.4), ...updraft(50.4, 4.2, 2.9)] },
  12: {
    blocks: [petal(20.4, 3.4, -5.1, 0), petal(20.4, 3.9, -8.7, 1.6)],
    entities: [{ type: 'dew', x: 20.4, y: 4.15, z: -5.1 }, { type: 'berry', x: 20.4, y: 4.7, z: -8.7 }],
  },
  13: {
    blocks: [petal(44, 4.8, 10.1, 0), petal(44, 5.3, 13.7, 1.6)],
    entities: [{ type: 'dew', x: 44, y: 5.55, z: 10.1 }, { type: 'berry', x: 44, y: 6.1, z: 13.7 }],
  },
  15: { entities: [vent(16.6, 1.4, 0.6), vent(22.0, 1.4, -0.2, 1.6), vent(42.6, 2.8, 0.2), vent(49.8, 2.8, 0.4, 1.6), vent(59.4, 2.8, -0.6, 0.8)] },
  16: { entities: [vent(11.0, 2.2, -1.0), vent(16.4, 2.2, -2.6, 1.6), vent(33.6, 4.0, 1.6, 0.8), vent(48.4, 6.2, -1.2)] },
};
// --- Air courses -------------------------------------------------------------------------------
// One per realm, from the first island of a stage: two kick walls to climb between, a wheel
// platform to ride, a bounce bubble up to a high perch, and a Sky Crown on it. Every piece sits
// in one depth lane, so the whole course is steered left and right only.
// stage index -> [x of the middle of the climb, ground height, depth lane]
const AIR_COURSES = {
  0: [-0.8, 0, 2.3],
  3: [0.2, 0, 2.0],
  6: [-0.1, 0, -2.0],
  9: [-0.6, 0, 2.2],
  13: [-0.1, 0, -2.0],
  15: [-1.3, 0, -2.0],
};
function addAirCourse(lvl, [x, T, z]) {
  const dew = (dx, dy) => ({ type: 'dew', x: x + dx, y: T + dy, z });
  lvl.blocks.push(
    wall(x - 2.2, T, z, 1.0, 8.8, 3.0, 'kick'),
    wall(x + 2.2, T, z, 1.0, 5.2, 3.0, 'kick'),
    plat(x + 4.3, T + 5.2, z, 3.2, 3.0),
    { ...mov(x + 9.5, T + 5.9, z, 2.6, 2.8, 0, 0, 0, 2.4), orbit: [2.2, 1.3], phase: Math.PI },
    plat(x + 19.5, T + 8.0, z, 4.0, 3.0)
  );
  lvl.course = [x - 2.7, x + 21.5];
  lvl.entities.push(
    dew(0.9, 1.8), dew(-0.9, 3.9), dew(0.9, 6.0), dew(4.6, 6.0),
    dew(9.5, 7.6), dew(12.4, 7.4),
    // (high enough that a full jump off the wheel flies into it, not over it)
    { type: 'bubble', x: x + 15.2, y: T + 7.5, z },
    dew(15.6, 10.0), dew(18.2, 8.8), dew(20.8, 8.8),
    { type: 'crown', x: x + 19.5, y: T + 9.0, z }
  );
}
for (const [index, course] of Object.entries(AIR_COURSES)) addAirCourse(LEVELS[index], course);

// --- Sky lines ---------------------------------------------------------------------------------
// Over every wide gap on the main route hangs a line of bounce bubbles with dew along the arc:
// a high road for anyone who would rather stay in the air than take the bridge below. Each
// line runs straight along x, in the lane of the gate before it if there is one, so it is
// flown by holding one direction.
function addSkyLines(lvl) {
  const isles = lvl.blocks
    .filter((b) => (b.kind === 'island' || b.kind === 'ice') && !b.route)
    .sort((a, b) => a.x - b.x);
  for (let i = 0; i + 1 < isles.length; i++) {
    const A = isles[i];
    const B = isles[i + 1];
    const from = A.x + A.w / 2;
    const to = B.x - B.w / 2;
    if (to - from < 3.5) continue;
    // An air course already is the high road over the gaps it crosses
    if (lvl.course && from > lvl.course[0] && from < lvl.course[1]) continue;
    // A wheel ferry already carries Pipo over, and a bubble above it would pluck him off it
    const yA0 = A.y + A.h / 2;
    if (lvl.blocks.some((b) => b.orbit && b.x > from && b.x < to && Math.abs(b.y - yA0) < 2.5)) continue;
    // Nor under a raised bridge (the Ruins' aqueduct): a bounce there ends against its underside
    if (lvl.blocks.some((b) => b.bridge && b.x > from && b.x < to)) continue;
    const z0 = Math.max(A.z - A.d / 2, B.z - B.d / 2) + 1.2;
    const z1 = Math.min(A.z + A.d / 2, B.z + B.d / 2) - 1.2;
    if (z1 < z0) continue;
    const gate = lvl.blocks.find((b) => b.kind.startsWith('gate_') && from - b.x > -0.6 && from - b.x < GATE_PORCH + 1.6);
    const z = Math.max(z0, Math.min(z1, gate ? gate.z : 0));
    const yA = A.y + A.h / 2;
    const yB = B.y + B.h / 2;
    const first = from + 2.4;
    const last = to - 2.2;
    const single = last - first < 2.5;
    const yStart = yA + 1.5;
    const yEnd = Math.max(yStart, yB + 1.1);
    const n = single ? 1 : Math.max(2, Math.round((last - first) / 5.2) + 1, Math.ceil((yEnd - yStart) / 1.3) + 1);
    for (let k = 0; k < n; k++) {
      const t = single ? 0.5 : k / (n - 1);
      const x = single ? (from + to) / 2 : first + (last - first) * t;
      const y = single ? Math.max(yA, yB) + 1.5 : yStart + (yEnd - yStart) * t;
      lvl.entities.push({ type: 'bubble', x, y, z }, { type: 'dew', x: x + 0.4, y: y + 2.6, z });
    }
  }
}

for (const [index, extra] of Object.entries(REALM_EXTRAS)) {
  LEVELS[index].blocks.push(...(extra.blocks || []));
  LEVELS[index].entities.push(...(extra.entities || []));
}
// --- Gate porches ------------------------------------------------------------------------------
// A gate's walls stand five and a half units tall, and in this view a wall that tall covers the
// ground for 2.75 past it. A ledge inside that strip cannot be seen from the side Pipo walks in
// from, so nothing may start there. A small level gap behind a gate is closed. Anything else (a
// real jump, a ferry, a crumbling plate) is moved out, with everything east of it, until
// GATE_PORCH of open ground lies between the wall and the ledge: every jump keeps the length it
// was built with, and it now starts where it can be seen.
export const GATE_PORCH = 3.0;
const GATE_WALL_HALF = 0.625;
const isGround = (b) => (b.kind === 'island' || b.kind === 'ice') && !b.route;

/** How much open ground lies past each gate before the first ledge (the dev check reads this). */
export function gateLedges(lvl) {
  return lvl.blocks.filter((b) => b.kind.startsWith('gate_')).sort((a, b) => a.x - b.x).map((gate) => {
    const base = gate.y - gate.h / 2;
    // The run of level ground the gate stands on, followed east through any islands joined to it
    let under = lvl.blocks.find((b) => isGround(b) && Math.abs(b.y + b.h / 2 - base) < 0.05
      && Math.abs(gate.x - b.x) <= b.w / 2 + 0.7 && Math.abs(gate.z - b.z) <= b.d / 2);
    if (!under) return { gate, under: null, edge: gate.x, porch: 0, next: null, gap: Infinity };
    const eastOf = (edge) => lvl.blocks
      .filter((b) => isGround(b) && b.x - b.w / 2 >= edge - 0.02 && Math.abs(gate.z - b.z) <= b.d / 2)
      .sort((a, b) => a.x - a.w / 2 - (b.x - b.w / 2))[0] || null;
    let edge = under.x + under.w / 2;
    let next = eastOf(edge);
    while (next && next.x - next.w / 2 - edge < 0.05 && Math.abs(next.y + next.h / 2 - base) < 0.05) {
      under = next;
      edge = under.x + under.w / 2;
      next = eastOf(edge);
    }
    return { gate, under, edge, porch: edge - (gate.x + GATE_WALL_HALF), next, gap: next ? next.x - next.w / 2 - edge : Infinity };
  });
}

function addGatePorches(lvl) {
  const count = lvl.blocks.filter((b) => b.kind.startsWith('gate_')).length;
  for (let i = 0; i < count; i++) {
    const { gate, under, edge, porch, next, gap } = gateLedges(lvl)[i];
    const need = GATE_PORCH - porch;
    if (!under || need <= 0.05) continue;
    const base = gate.y - gate.h / 2;
    if (next && gap <= 2.6 && Math.abs(next.y + next.h / 2 - base) < 0.05) {
      next.x -= gap / 2;
      next.w += gap;
      continue;
    }
    const line = gate.x + GATE_WALL_HALF + 0.05;
    for (const b of lvl.blocks) if (b !== under && b.x > line) b.x += need;
    for (const e of lvl.entities) if (e.x > line) e.x += need;
    for (const m of lvl.landmarks || []) if (m.x > line) m.x += need;
    if (lvl.boss && lvl.boss.x > line) {
      lvl.boss.x += need;
      lvl.boss.center[0] += need;
    }
    under.x += need / 2;
    under.w += need;
  }
}
for (const lvl of LEVELS) addGatePorches(lvl);

for (const lvl of LEVELS) addSkyLines(lvl);
