// Short builders the stage files are written with. Heights are given as the height of the top
// surface Pipo stands on (walls: of their foot); each returns the block or entities to place.
//   isl(x, top, z, width, depth, height = 2.6, kind = 'island')   solid ground
//   plat(x, top, z, width, depth, kind = 'platform')              a thin deck Pipo can jump up through
//   wall(x, foot, z, width, height, depth, kind = 'cracked')      a standing block
//   mov(x, top, z, width, depth, dx, dy, dz, speed)               a deck that slides to and fro
//   gateBarrier(x, ground, z, gateDepth, 'gate_a' | 'gate_b' | 'gate_key')   a gate walled on both sides
//   dewLine(x1, y1, z1, x2, y2, z2, count)   dewArc(..., peak, count)        rows of dewdrops

export const isl = (x, y, z, w, d, h = 2.6, kind = 'island') => ({ x, y: y - h / 2, z, w, h, d, kind });
export const plat = (x, y, z, w, d, kind = 'platform') => ({ x, y: y - 0.35, z, w, h: 0.7, d, kind });
export const wall = (x, y, z, w, h, d, kind = 'cracked') => ({ x, y: y + h / 2, z, w, h, d, kind });
export const mov = (x, y, z, w, d, dx, dy, dz, speed = 2.4) => ({ x, y: y - 0.35, z, w, h: 0.7, d, kind: 'moving', dx, dy, dz, speed });

/**
 * How far a moving block is from where it was placed, at point `t` of its cycle: `[x, y, z]`.
 * A wheel platform (`orbit`) goes round in one depth lane; the others slide out by
 * (dx, dy, dz) and back. A run must end at the edge of what it docks with, not inside it
 * (`npm run check:data` measures every run).
 */
export const moverOffset = (b, t) => {
  if (b.orbit) return [Math.cos(t) * b.orbit[0], Math.sin(t) * b.orbit[1], 0];
  const s = (Math.sin(t) + 1) * 0.5;
  return [(b.dx || 0) * s, (b.dy || 0) * s, (b.dz || 0) * s];
};

/**
 * A gate with a wall on each side of it, out to `flankSpan` in depth, so the only way on is
 * through the gate. `barrier` makes all three impossible to get over, however high Pipo bounces.
 */
export const gateBarrier = (x, y, z, gateD, kind, flankSpan = 8.5, gateH = 5.0) => {
  const out = [{ ...wall(x, y, z, 0.9, gateH, gateD, kind), barrier: true }];
  // The walls stand a little taller than the gate
  const wallTop = y + gateH + 0.45;
  const wallH = Math.max(gateH + 0.45, wallTop - y);
  const wallCenterY = y + wallH / 2;

  const northStart = z - gateD / 2;
  const northD = Math.max(1.2, northStart - (-flankSpan));
  const southStart = z + gateD / 2;
  const southD = Math.max(1.2, flankSpan - southStart);

  out.push({ x, y: wallCenterY, z: northStart - northD / 2, w: 1.25, h: wallH, d: northD, kind: 'solid_wall', barrier: true, side: -1 });
  out.push({ x, y: wallCenterY, z: southStart + southD / 2, w: 1.25, h: wallH, d: southD, kind: 'solid_wall', barrier: true, side: 1 });
  return out;
};

export const dewLine = (x1, y1, z1, x2, y2, z2, count = 4) => {
  const out = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0 : i / (count - 1);
    out.push({ type: 'dew', x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t + 0.75, z: z1 + (z2 - z1) * t });
  }
  return out;
};
export const dewArc = (x1, y1, z1, x2, y2, z2, peak = 2.0, count = 5) => {
  const out = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const arc = Math.sin(t * Math.PI) * peak;
    out.push({ type: 'dew', x: x1 + (x2 - x1) * t, y: y1 + (y2 - y1) * t + 0.8 + arc, z: z1 + (z2 - z1) * t });
  }
  return out;
};
