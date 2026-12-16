const test = require('node:test');
const assert = require('node:assert');
const P = require('../src/core/poe2/base-prices2');

test('price tiers: by middle price, unknown when not priced or none listed', () => {
  assert.strictEqual(P.priceTier2([90, 52, 96]), 'A');
  assert.strictEqual(P.priceTier2([50, 40, 10]), 'A');
  assert.strictEqual(P.priceTier2([26, 7, 79]), 'B');
  assert.strictEqual(P.priceTier2([13, 7, 80]), 'C');
  assert.strictEqual(P.priceTier2([6.5, 6.5, 99]), 'D');
  assert.strictEqual(P.priceTier2([0, 0, 0]), 'U');
  assert.strictEqual(P.priceTier2(undefined), 'U');
});

test('price tiers: endgame bases only, each item level apart', () => {
  const bases = [['Vile Robe', 'Body Armours', 'es', 80], ['Ruby Ring', 'Rings', '', 1], ['Simple Robe', 'Body Armours', 'es', 1]];
  const data = { rows: { 'Vile Robe': { i82: [90, 52, 96] } } };
  const i82 = P.priceTiers2(bases, data, 'i82');
  assert.deepStrictEqual(i82.map((r) => [r.name, r.tier]), [['Vile Robe', 'A'], ['Ruby Ring', 'U']]);
  assert.ok(P.priceTiers2(bases, data, 'i80').every((r) => r.tier === 'U' && !r.priced));
});
