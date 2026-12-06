// Dev tool: no ledge may sit in the strip a gate's walls hide (see "Gate porches" in levels/passes.js).
// Lists every gate with less open ground past it than GATE_PORCH; an empty list is a pass.
//   const c = await import('/src/dev/gateCheck.js'); console.table(c.checkGates())
import { LEVELS, GATE_PORCH, gateLedges } from '../levels/index.js';

export function checkGates() {
  const out = [];
  LEVELS.forEach((lvl) => {
    for (const r of gateLedges(lvl)) {
      if (r.porch < GATE_PORCH - 0.05) out.push({ stage: lvl.name, gate: r.gate.kind, x: +r.gate.x.toFixed(1), porch: +r.porch.toFixed(2) });
    }
  });
  return out;
}
