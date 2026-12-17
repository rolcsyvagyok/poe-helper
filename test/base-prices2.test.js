const test = require('node:test');
const assert = require('node:assert');
const P = require('../src/core/poe2/base-prices2');

test('price tiers: by middle price in chaos, few listings at most B, unknown when not priced or none listed', () => {
  assert.strictEqual(P.priceTier2([42, 30, 123]), 'S');
  assert.strictEqual(P.priceTier2([10, 8, 15]), 'S');
  assert.strictEqual(P.priceTier2([7, 6, 64]), 'A');
  assert.strictEqual(P.priceTier2([2, 1, 80]), 'B');
  assert.strictEqual(P.priceTier2([1, 1, 99]), 'C');
  assert.strictEqual(P.priceTier2([368, 200, 6]), 'B');
  assert.strictEqual(P.priceTier2([1.5, 1, 4]), 'C');
  assert.strictEqual(P.priceTier2([0, 0, 0]), 'U');
  assert.strictEqual(P.priceTier2(undefined), 'U');
});

test('price tiers: endgame bases only, each item level apart', () => {
  const bases = [['Vile Robe', 'Body Armours', 'es', 80], ['Ruby Ring', 'Rings', '', 1], ['Simple Robe', 'Body Armours', 'es', 1]];
  const data = { rows: { 'Vile Robe': { i82: [13.8, 8, 96] } } };
  const i82 = P.priceTiers2(bases, data, 'i82');
  assert.deepStrictEqual(i82.map((r) => [r.name, r.tier]), [['Vile Robe', 'S'], ['Ruby Ring', 'U']]);
  assert.ok(P.priceTiers2(bases, data, 'i80').every((r) => r.tier === 'U' && !r.priced));
});

test('price rules: S, A and B normal bases per item level band, C left to the filter', () => {
  const bases = [['Greatsword', 'Two Hand Swords', '', 80], ['Khanda', 'Two Hand Swords', '', 78], ['Simple Robe', 'Body Armours', 'es', 70]];
  const data = { rows: { Greatsword: { i82: [42, 30, 123], i80: [1, 1, 2155] }, Khanda: { i82: [4, 3, 234], i80: [3, 2, 1596] }, 'Simple Robe': { i82: [1, 1, 99] } } };
  const rules = P.priceRules2(bases, data);
  assert.deepStrictEqual(rules.map((r) => [r.id, r.conditions.at(-1).values]), [['price2-i82-S', ['Greatsword']], ['price2-i82-B', ['Khanda']], ['price2-i80-B', ['Khanda']]]);
  const i80 = rules[2].conditions;
  assert.deepStrictEqual(i80.slice(0, 4).map((c) => [c.keyword, c.op, c.values[0]]), [['Rarity', undefined, 'Normal'], ['Corrupted', undefined, 'False'], ['ItemLevel', '>=', '80'], ['ItemLevel', '<=', '81']]);
  assert.strictEqual(rules[0].style.icon.shape, 'Square');
});

test('price ranks: bases you moved by hand and your own looks win', () => {
  const bases = [['Greatsword', 'Two Hand Swords', '', 80], ['Khanda', 'Two Hand Swords', '', 78]];
  const data = { rows: { Greatsword: { i82: [42, 30, 123] }, Khanda: { i82: [4, 3, 234] } } };
  const t = P.priceTiers2(bases, data, 'i82', { Khanda: 'S', Greatsword: 'bogus' });
  assert.deepStrictEqual(t.map((r) => [r.name, r.tier, r.moved, r.priceTier]), [['Greatsword', 'S', false, 'S'], ['Khanda', 'S', true, 'B']]);
  const own = { fontSize: 30, text: [1, 2, 3, 255] };
  const rules = P.priceRules2(bases, data, { moves: { i82: { Greatsword: 'C' } }, looks: { B: own } });
  assert.deepStrictEqual(rules.map((r) => [r.id, r.conditions.at(-1).values, r.style]), [['price2-i82-B', ['Khanda'], own]]);
});
