// The game's 18 stages: six realms of three, written by hand in the realm files and finished
// by the generated passes (passes.js). To add or change a stage see docs/how-to.md.
import { REALM_1 } from './realm1-sunpetal.js';
import { REALM_2 } from './realm2-sunken.js';
import { REALM_3 } from './realm3-glacier.js';
import { REALM_4 } from './realm4-nimbus.js';
import { REALM_5 } from './realm5-moonbloom.js';
import { REALM_6 } from './realm6-citadel.js';
import { finishLevels } from './passes.js';

export { GATE_PORCH, gateLedges } from './passes.js';

export const AREAS = [
  { id: 1, name: 'Area 1: Sunpetal Forest', biome: 'sunpetal', color: '#4ed978' },
  { id: 2, name: 'Area 2: Sunken Temple Ruins', biome: 'sunken', color: '#ffd452' },
  { id: 3, name: 'Area 3: Frostprism Glacier', biome: 'glacier', color: '#7be3ff' },
  { id: 4, name: 'Area 4: Nimbus Archipelago', biome: 'nimbus', color: '#c57dff' },
  { id: 5, name: 'Area 5: Moonbloom Canopy', biome: 'moonbloom', color: '#ff78cb' },
  { id: 6, name: 'Area 6: Prism Citadel & Horizon', biome: 'citadel', color: '#ff6e8a' },
];

/** Every stage in play order; a stage's `id` is its index here. */
export const LEVELS = finishLevels([
  ...REALM_1,
  ...REALM_2,
  ...REALM_3,
  ...REALM_4,
  ...REALM_5,
  ...REALM_6,
]);
