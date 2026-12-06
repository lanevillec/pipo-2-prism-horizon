// The rules in src/world.js and the form lines they read. Run with `npm test`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAP, realmOf, guardiansBeaten, realmOpen, stageOpen, hueCounts, formOf, TIER_AT } from '../src/world.js';
import { EVOLUTIONS, ELEMENTS, LINES, pairWord } from '../src/evolutions.js';
import { LEVELS } from '../src/levels/index.js';

test('every element has a line of five forms, one per tier', () => {
  assert.deepEqual(Object.keys(LINES).sort(), Object.keys(ELEMENTS).sort());
  for (const [el, line] of Object.entries(LINES)) {
    assert.equal(line.length, 5, el);
    line.forEach((id, i) => {
      assert.equal(EVOLUTIONS[id].branch, el, id);
      assert.equal(EVOLUTIONS[id].tier, i + 1, id);
    });
  }
  const inLines = new Set(Object.values(LINES).flat());
  assert.deepEqual(Object.keys(EVOLUTIONS).filter((id) => !inLines.has(id)), ['droplet']);
});

test('every pair of hues has a hybrid word, the same in either order', () => {
  const els = Object.keys(ELEMENTS);
  const words = new Set();
  for (const a of els) for (const b of els) {
    if (a === b) continue;
    assert.ok(pairWord(a, b), `${a}+${b}`);
    assert.equal(pairWord(a, b), pairWord(b, a));
    words.add(pairWord(a, b));
  }
  assert.equal(words.size, 45, 'each pair has its own word');
});

test('every stage stands in exactly one realm on the map', () => {
  const placed = Object.values(MAP).flatMap((r) => r.stages).sort((a, b) => a - b);
  assert.deepEqual(placed, LEVELS.map((l) => l.id));
  for (const r of Object.values(MAP)) for (const to of [...r.exits, ...r.secrets]) assert.ok(MAP[to], to);
  assert.equal(realmOf(4), 'sunken');
});

test('a new journey opens only the first stage', () => {
  assert.equal(stageOpen(0, []), true);
  assert.equal(stageOpen(1, []), false);
  assert.equal(stageOpen(3, []), false);
});

test('a beaten guardian opens its exits, and only those that are built', () => {
  const realm1 = [0, 1, 2];
  assert.equal(guardiansBeaten(realm1), 1);
  assert.equal(realmOpen('sunken', realm1), true);
  assert.equal(realmOpen('gale', realm1), false, 'not built yet');
  assert.equal(stageOpen(3, realm1), true);
  assert.equal(stageOpen(6, realm1), false);
  const toGlacier = [...realm1, 3, 4, 5, 6, 7, 8];
  assert.equal(realmOpen('moonbloom', toGlacier), true);
  assert.equal(realmOpen('nimbus', toGlacier), true);
  assert.equal(realmOpen('citadel', toGlacier), false);
  assert.equal(realmOpen('citadel', [...toGlacier, 9, 10, 11]), true);
  assert.equal(guardiansBeaten([...toGlacier, 9, 10, 11]), 4);
});

test('a cleared stage stays open, so it can be replayed', () => {
  assert.equal(stageOpen(0, [0, 1, 2, 3]), true);
  assert.equal(stageOpen(1, [0, 1, 2, 3]), true);
});

test('Pipo starts as Droplet and takes the line of his first hue', () => {
  assert.equal(formOf([], null).id, 'droplet');
  const f = formOf([0], null);
  assert.equal(f.lead, LEVELS[0].hue);
  assert.equal(f.tier, 1);
  assert.equal(f.id, LINES[LEVELS[0].hue][0]);
  assert.equal(f.partner, null);
});

test('the tier follows the total of essences', () => {
  const all = LEVELS.filter((l) => l.hue).map((l) => l.id);
  TIER_AT.forEach((n, i) => {
    assert.equal(formOf(all.slice(0, n), null).tier, i + 1);
    if (n > 1) assert.equal(formOf(all.slice(0, n - 1), null).tier, i);
  });
});

test('the strongest hue leads, a tie goes to the newest, a second hue with two essences partners', () => {
  // stages 3 and 4 are water, 0 and 2 bloom, 1 terra
  assert.equal(formOf([0, 3], null).lead, 'water', 'tie: newest leads');
  const f = formOf([0, 1, 2, 3, 4, 6], null);
  assert.deepEqual(hueCounts([0, 1, 2, 3, 4, 6]), { bloom: 2, terra: 1, water: 2, frost: 1 });
  assert.equal(f.lead, 'water');
  assert.equal(f.partner, 'bloom');
  assert.equal(f.tier, 3);
});

test('an altar choice leads while it is held', () => {
  const cleared = [0, 1, 2, 3, 4, 6];
  assert.equal(formOf(cleared, { lead: 'terra', partner: null }).lead, 'terra');
  assert.equal(formOf(cleared, { lead: 'terra', partner: 'water' }).partner, 'water');
  assert.equal(formOf(cleared, { lead: 'frost', partner: 'terra' }).partner, 'water', 'one essence cannot partner');
  assert.equal(formOf(cleared, { lead: 'flame', partner: null }).lead, 'water', 'not held: the strongest leads');
});

test('a replay adds no essence', () => {
  assert.deepEqual(formOf([0, 1, 2], null), formOf([0, 1, 2], null));
  assert.deepEqual(hueCounts([0, 1]), { bloom: 1, terra: 1 });
});
