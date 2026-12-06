// The world map and the rules of Pipo's journey: which realms connect, which stages are open, and
// which form the hues of the stages he has cleared make him. Plain data and functions (no page, no
// game), tested in Node with `npm test`.
import { LEVELS } from './levels/index.js';
import { LINES } from './evolutions.js';

/**
 * The realms on the map, from the start up to the summit. `layer` is how far up the map a realm
 * sits and `x` how far across (0 to 100). `stages` are its stages in order, the last one holding
 * its guardian; a realm with none is still to be built and shows on the map, closed. `exits` are
 * the realms its guardian opens; `secrets` are reached by a hidden exit inside one of its stages.
 */
export const MAP = {
  sunpetal: { name: 'Sunpetal Forest', layer: 1, x: 50, stages: [0, 1, 2], exits: ['sunken', 'gale'], secrets: ['ember'] },
  ember: { name: 'Ember Hollow', layer: 2, x: 20, stages: [], exits: ['quarry'], secrets: ['umbral'] },
  sunken: { name: 'Sunken Lagoon', layer: 2, x: 50, stages: [3, 4, 5], exits: ['glacier', 'quarry'], secrets: [] },
  gale: { name: 'Gale Peaks', layer: 2, x: 80, stages: [], exits: ['mesa', 'glacier'], secrets: [] },
  umbral: { name: 'Umbral Deep', layer: 2.5, x: 4, stages: [], exits: [], secrets: [], hidden: true },
  quarry: { name: 'Crystal Quarry', layer: 3, x: 20, stages: [], exits: ['moonbloom'], secrets: ['umbral'] },
  glacier: { name: 'Frostprism Glacier', layer: 3, x: 50, stages: [6, 7, 8], exits: ['moonbloom', 'nimbus'], secrets: [] },
  mesa: { name: 'Thunder Mesa', layer: 3, x: 80, stages: [], exits: ['nimbus'], secrets: ['dawn'] },
  dawn: { name: 'Dawn Sanctum', layer: 3.5, x: 96, stages: [], exits: [], secrets: [], hidden: true },
  moonbloom: { name: 'Moonbloom Canopy', layer: 4, x: 35, stages: [12, 13, 14], exits: ['citadel'], secrets: [] },
  nimbus: { name: 'Nimbus Archipelago', layer: 4, x: 65, stages: [9, 10, 11], exits: ['citadel'], secrets: ['dawn'] },
  citadel: { name: 'Prism Citadel', layer: 5, x: 50, stages: [15, 16, 17], exits: [], secrets: [] },
};
const START = 'sunpetal';
const SUMMIT = 'citadel';

/** The realm a stage belongs to. */
export function realmOf(stage) {
  return Object.keys(MAP).find((key) => MAP[key].stages.includes(stage));
}

/** True once a realm's guardian (its last stage) has been beaten. */
function guardianBeaten(key, cleared) {
  const { stages } = MAP[key];
  return stages.length > 0 && cleared.includes(stages.at(-1));
}

/** Guardians beaten so far; each one teaches a base skill. The summit's is the last fight. */
export function guardiansBeaten(cleared) {
  return Object.keys(MAP).filter((key) => key !== SUMMIT && guardianBeaten(key, cleared)).length;
}

/** A realm is open once a beaten guardian's exit leads to it (the start always is). */
export function realmOpen(key, cleared) {
  if (!MAP[key].stages.length) return false;
  if (key === START) return true;
  return Object.keys(MAP).some((from) => MAP[from].exits.includes(key) && guardianBeaten(from, cleared));
}

/** A stage is open when its realm is, and the stage before it in the realm has been cleared. */
export function stageOpen(stage, cleared) {
  const key = realmOf(stage);
  const { stages } = MAP[key];
  const at = stages.indexOf(stage);
  return realmOpen(key, cleared) && (at === 0 || cleared.includes(stages.at(at - 1)));
}

/** Essences held: how many cleared stages gave each hue. */
export function hueCounts(cleared) {
  const counts = {};
  for (const stage of cleared) {
    const { hue } = LEVELS[stage];
    if (hue) counts[hue] = (counts[hue] || 0) + 1;
  }
  return counts;
}

/** Held hues, strongest first; a tie goes to the hue gained most recently. */
export function strongestHues(cleared) {
  const counts = hueCounts(cleared);
  const last = {};
  cleared.forEach((stage, n) => {
    if (LEVELS[stage].hue) last[LEVELS[stage].hue] = n;
  });
  return Object.keys(counts).sort((a, b) => counts[b] - counts[a] || last[b] - last[a]);
}

// The total of essences at which each tier begins
export const TIER_AT = [1, 3, 6, 9, 12];

/**
 * Pipo's form: the line of his lead hue at the tier his essences reach, and a partner hue once a
 * second one has two essences. `attune` is the lead and partner chosen at an altar, or null to
 * follow the strongest; a choice that is no longer held falls back to the strongest.
 */
export function formOf(cleared, attune) {
  const counts = hueCounts(cleared);
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
  const tier = TIER_AT.filter((n) => total >= n).length;
  if (tier === 0) return { id: 'droplet', lead: null, partner: null, tier: 0 };
  const order = strongestHues(cleared);
  const lead = attune && counts[attune.lead] ? attune.lead : order[0];
  const canPartner = (hue) => hue !== lead && counts[hue] >= 2;
  const partner = attune && attune.partner && canPartner(attune.partner) ? attune.partner : order.find(canPartner) || null;
  return { id: LINES[lead].at(tier - 1), lead, partner, tier };
}
