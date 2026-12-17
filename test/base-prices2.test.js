const test = require('node:test');
const assert = require('node:assert');
const P = require('../src/core/poe2/base-prices2');

test('price tiers: by middle price in chaos, few listings at most B, not priced or none listed is C', () => {
  assert.strictEqual(P.priceTier2([42, 30, 123]), 'S');
  assert.strictEqual(P.priceTier2([10, 8, 15]), 'S');
  assert.strictEqual(P.priceTier2([7, 6, 64]), 'A');
  assert.strictEqual(P.priceTier2([2, 1, 80]), 'B');
  assert.strictEqual(P.priceTier2([1, 1, 99]), 'C');
  assert.strictEqual(P.priceTier2([368, 200, 6]), 'B');
  assert.strictEqual(P.priceTier2([1.5, 1, 4]), 'C');
  assert.strictEqual(P.priceTier2([0, 0, 0]), 'C');
  assert.strictEqual(P.priceTier2(undefined), 'C');
});

test('price tiers: endgame bases only, each item level apart, bases you moved win', () => {
  const bases = [['Vile Robe', 'Body Armours', 'es', 80], ['Ruby Ring', 'Rings', '', 1], ['Simple Robe', 'Body Armours', 'es', 1]];
  const data = { rows: { 'Vile Robe': { i82: [13.8, 8, 96] } } };
  assert.deepStrictEqual(P.priceTiers2(bases, data, 'i82').map((r) => [r.name, r.tier]), [['Vile Robe', 'S'], ['Ruby Ring', 'C']]);
  assert.ok(P.priceTiers2(bases, data, 'i80').every((r) => r.tier === 'C' && !r.priced));
  const t = P.priceTiers2(bases, data, 'i82', { 'Ruby Ring': 'A', 'Vile Robe': 'bogus' });
  assert.deepStrictEqual(t.map((r) => [r.name, r.tier, r.moved, r.priceTier]), [['Vile Robe', 'S', false, 'S'], ['Ruby Ring', 'A', true, 'C']]);
});

test('endgame bases: every sceptre counts (none drops at 65+)', () => {
  const all = [['Hallowed Sceptre', 'Sceptres', null, 61], ['Rattling Sceptre', 'Sceptres', null, 1], ['Visceral Quiver', 'Quivers', null, 61], ['Rusted Sword', 'One Hand Swords', '', 1], ['Vaal Sword', 'One Hand Swords', '', 70], ['[DNT] Sword', 'One Hand Swords', '', 80]];
  assert.deepStrictEqual(all.filter(P.endgame2).map((b) => b[0]), ['Hallowed Sceptre', 'Rattling Sceptre', 'Vaal Sword']);
});

test('kinds of drop: lowest tier shown per kind and item level, defaults filled in', () => {
  const m = P.mins2({ 'rare:i82': 'C', 'magic:i80': 'none', 'normal:i82': 'bogus' });
  assert.deepStrictEqual([m['rare:i82'], m['magic:i80'], m['normal:i82'], m['tiered:i82'], m['normal:i80']], ['C', 'none', 'A', 'B', 'S']);
  assert.strictEqual(Object.keys(m).length, 8);
  assert.deepStrictEqual([P.keptTiers2('S'), P.keptTiers2('B'), P.keptTiers2('none')], [['S'], ['S', 'A', 'B'], []]);
});

test('looks: one per kind, the tier sets size, beam and icon', () => {
  const s = P.lookOf2({}, 'rare:i82', 'S'); const c = P.lookOf2({}, 'rare:i80', 'C');
  assert.deepStrictEqual([s.fontSize, s.beam.color, s.icon.size, s.icon.shape, s.text], [45, 'Yellow', 0, 'Diamond', [255, 255, 119, 255]]);
  assert.deepStrictEqual([c.fontSize, c.beam, c.icon, c.background[3]], [32, null, null, 170]);
  const own = { fontSize: 20, text: [1, 2, 3, 255], icon: { size: 2, color: 'Red', shape: 'Star' } };
  const mine = P.lookOf2({ 'magic:i82': own }, 'magic:i82', 'A');
  assert.deepStrictEqual([mine.fontSize, mine.text, mine.icon], [40, [1, 2, 3, 255], { size: 1, color: 'Red', shape: 'Star' }]);
});

test('rules: tiered rares first, the tiers each kind keeps, then one hide for the rest in maps', () => {
  const bases = [['Greatsword', 'Two Hand Swords', '', 80], ['Khanda', 'Two Hand Swords', '', 78], ['Simple Robe', 'Body Armours', 'es', 70], ['Gold Ring', 'Rings', '', 1]];
  const data = { rows: { Greatsword: { i82: [42, 30, 123], i80: [12, 10, 155] }, Khanda: { i82: [7, 6, 234] } } };
  const min = Object.fromEntries(P.KEYS2.map((k) => [k, 'none']));
  const rules = P.baseRules2(bases, data, { min: { ...min, 'tiered:i82': 'A', 'normal:i82': 'S', 'rare:i80': 'S' }, protect: new Set(['Gold Ring']) });
  assert.deepStrictEqual(rules.map((r) => [r.id, r.action, r.conditions.at(-1).values]), [
    ['base2-tiered-i82-S', 'Show', ['Greatsword']], ['base2-tiered-i82-A', 'Show', ['Khanda']], ['base2-normal-i82-S', 'Show', ['Greatsword']],
    ['base2-rare-i80-S', 'Show', ['Greatsword']], ['base2-hide', 'Hide', ['Greatsword', 'Khanda', 'Simple Robe']]]);
  const tiered = rules[0].conditions.map((c) => [c.keyword, c.op, c.values.join(' ')]);
  assert.ok(tiered.some(([k, op, v]) => k === 'UnidentifiedItemTier' && op === '>=' && v === '1') && tiered.some(([k, , v]) => k === 'Identified' && v === 'False'));
  assert.deepStrictEqual(rules[3].conditions.filter((c) => c.keyword === 'ItemLevel').map((c) => c.op + c.values[0]), ['>=80', '<=81']);
  const hide = rules[4].conditions.map((c) => [c.keyword, c.values.join(' ')]);
  assert.deepStrictEqual(hide.slice(0, 2), [['Rarity', 'Normal Magic Rare'], ['AreaLevel', '65']]);
  assert.ok(hide.some(([k]) => k === 'Quality') && hide.some(([k]) => k === 'Sockets'));
});
