// Everything in a stage that is generated rather than hand-placed: the Element Bridge side
// routes, each realm's extra pieces, the air courses, the bubble lines over wide gaps, and the
// open ground kept past every gate. `finishLevels` runs them over the stages as written.
import { isl, plat, wall, mov } from './builders.js';

/** Main-route ground: an island or an ice field, not a side route's islet. */
const isGround = (b) => (b.kind === 'island' || b.kind === 'ice') && !b.route;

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
const ELEMENT_ROUTES = {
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

// --- Sky lines ---------------------------------------------------------------------------------
// Over every wide gap on the main route hangs a line of bounce bubbles with dew along the arc:
// a high road for anyone who would rather stay in the air than take the bridge below. Each
// line runs straight along x, in the lane of the gate before it if there is one, so it is
// flown by holding one direction.
function addSkyLines(lvl) {
  const isles = lvl.blocks.filter(isGround).sort((a, b) => a.x - b.x);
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

// --- Gate porches ------------------------------------------------------------------------------
// A gate's walls stand about five and a half units tall, and in this view a wall that tall
// covers the ground for 2.75 past it. A ledge inside that strip cannot be seen from the side Pipo walks in
// from, so nothing may start there. A small level gap behind a gate is closed. Anything else (a
// real jump, a ferry, a crumbling plate) is moved out, with everything east of it, until
// GATE_PORCH of open ground lies between the wall and the ledge: every jump keeps the length it
// was built with, and it now starts where it can be seen.
export const GATE_PORCH = 3.0;
const GATE_WALL_HALF = 0.625;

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
    const { gate, under, porch, next, gap } = gateLedges(lvl)[i];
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

/**
 * Runs every pass over the hand-placed stages, in this order. The order matters twice over:
 * each pass appends its entities after the stage's own, so a saved shard keeps its place in
 * the list (shards are saved by stage and position in `entities`), and the gate porches must
 * move things before the sky lines measure the gaps.
 */
export function finishLevels(levels) {
  for (const [index, route] of Object.entries(ELEMENT_ROUTES)) addElementRoute(levels[index], route);
  for (const [index, course] of Object.entries(AIR_COURSES)) addAirCourse(levels[index], course);
  for (const [index, extra] of Object.entries(REALM_EXTRAS)) {
    levels[index].blocks.push(...(extra.blocks || []));
    levels[index].entities.push(...(extra.entities || []));
  }
  for (const lvl of levels) addGatePorches(lvl);
  for (const lvl of levels) addSkyLines(lvl);
  return levels;
}
