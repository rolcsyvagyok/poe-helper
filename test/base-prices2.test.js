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
  const bases = [['Bound Robe', 'Body Armours', 'es', 65], ['Ruby Ring', 'Rings', '', 1], ['Simple Robe', 'Body Armours', 'es', 1]];
  const data = { rows: { 'Bound Robe': { i82: [13.8, 8, 96] } } };
  assert.deepStrictEqual(P.priceTiers2(bases, data, 'i82').map((r) => [r.name, r.tier]), [['Bound Robe', 'S'], ['Ruby Ring', 'C']]);
  assert.ok(P.priceTiers2(bases, data, 'i80').every((r) => r.tier === 'C' && !r.priced));
  const t = P.priceTiers2(bases, data, 'i82', { 'Ruby Ring': 'A', 'Bound Robe': 'bogus' });
  assert.deepStrictEqual(t.map((r) => [r.name, r.tier, r.moved, r.priceTier]), [['Bound Robe', 'S', false, 'S'], ['Ruby Ring', 'A', true, 'C']]);
});

test('the best bases of every armour type are tier S whatever their price; you can still move them', () => {
  const bases = require('../src/core/poe2/bases2.json').bases;
  const data = require('../src/core/poe2/base-prices2.json');
  const tops = P.priceTiers2(bases, data, 'i82').filter((r) => r.top);
  assert.equal(tops.length, 35);
  assert.equal(new Set(tops.map((r) => r.cls + r.def)).size, 29, 'every armour type has one');
  // no base of any of these types has more defence than its best S base: a patch that changes this fails here
  const defence = (name) => bases.find((b) => b[0] === name)[5].reduce((n, l) => n + Number(/^(?:Armour|Evasion Rating|Energy Shield): (\d+)/.exec(l)?.[1] || 0), 0);
  for (const k of new Set(tops.map((r) => r.cls + r.def))) {
    const best = Math.max(...tops.filter((r) => r.cls + r.def === k).map((r) => defence(r.name)));
    for (const b of bases) if (b[1] + (b[2] || '') === k && P.endgame2(b)) assert.ok(defence(b[0]) <= best, b[0]);
  }
  assert.ok(tops.every((r) => r.tier === 'S'));
  assert.ok(tops.some((r) => r.name === 'Thane Mail') && tops.some((r) => r.name === 'Desert Buckler'));
  const row = (moves) => P.priceTiers2(bases, data, 'i82', moves).find((r) => r.name === 'Thane Mail');
  assert.deepEqual([row({ 'Thane Mail': 'B' }).tier, row({ 'Thane Mail': 'B' }).priceTier], ['B', 'S']);
  const other = P.priceTiers2(bases, data, 'i82').find((r) => r.name === 'Shrouded Mail');
  assert.deepEqual([other.top, other.tier], [false, 'C']);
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
    ['base2-rare-i80-S', 'Show', ['Greatsword']], ['base2-quality', 'Show', ['Greatsword', 'Khanda', 'Simple Robe']], ['base2-hide', 'Hide', ['Greatsword', 'Khanda', 'Simple Robe']]]);
  const tiered = rules[0].conditions.map((c) => [c.keyword, c.op, c.values.join(' ')]);
  assert.ok(tiered.some(([k, op, v]) => k === 'UnidentifiedItemTier' && op === '>=' && v === '2') && tiered.some(([k, , v]) => k === 'Identified' && v === 'False'));
  assert.deepStrictEqual(rules[3].conditions.filter((c) => c.keyword === 'ItemLevel').map((c) => c.op + c.values[0]), ['>=80', '<=81']);
  const hide = rules[5].conditions.map((c) => [c.keyword, c.values.join(' ')]);
  assert.deepStrictEqual(hide.slice(0, 2), [['Rarity', 'Normal Magic Rare'], ['AreaLevel', '65']]);
  assert.ok(hide.some(([k]) => k === 'Quality') && hide.some(([k]) => k === 'Sockets'));
});

test('kindOf2: which kind of drop an item is', () => {
  const { kindOf2 } = require('../src/core/poe2/base-prices2');
  assert.equal(kindOf2({ rarity: 'Rare', itemLevel: 80, flags: { unidentified: true }, unidTier: 2 }), 'tiered:i80');
  assert.equal(kindOf2({ rarity: 'Rare', itemLevel: 82, flags: { unidentified: true } }), 'rare:i82');
  assert.equal(kindOf2({ rarity: 'Rare', itemLevel: 80, flags: { unidentified: true }, unidTier: 1 }), 'rare:i80');
  assert.equal(kindOf2({ rarity: 'Normal', itemLevel: 81, flags: {} }), 'normal:i80');
  assert.equal(kindOf2({ rarity: 'Magic', itemLevel: 79 }), null);
  assert.equal(kindOf2({ rarity: 'Unique', itemLevel: 84 }), null);
});

test('baseRules2: items with quality shown with their own look unless turned off', () => {
  const bases = require('../src/core/poe2/bases2.json').bases;
  const data = require('../src/core/poe2/base-prices2.json');
  const ids = (s) => P.baseRules2(bases, data, s).map((r) => r.id);
  const hideQ = (s) => P.baseRules2(bases, data, s).find((r) => r.id === 'base2-hide').conditions.find((c) => c.keyword === 'Quality').values[0];
  assert.deepEqual(ids({}).slice(-2), ['base2-quality', 'base2-hide']);
  assert.equal(hideQ({}), '1');
  assert.ok(!ids({ quality: { on: false } }).includes('base2-quality'));
  assert.equal(hideQ({ quality: { on: false } }), '21');
  const own = { fontSize: 40, text: [1, 2, 3] };
  assert.deepEqual(P.baseRules2(bases, data, { quality: { style: own } }).find((r) => r.id === 'base2-quality').style, own);
});

test('baseRules2: one tier per base, its 82+ price, for both item level bands', () => {
  const bases = [['Khanda', 'Two Hand Swords', '', 78]];
  const data = { rows: { Khanda: { i82: [7, 6, 234], i80: [1, 1, 300] } } };
  const min = Object.fromEntries(P.KEYS2.map((k) => [k, 'none']));
  const ids = P.baseRules2(bases, data, { min: { ...min, 'rare:i80': 'A', 'rare:i82': 'A' } }).map((r) => r.id);
  assert.ok(ids.includes('base2-rare-i80-A') && ids.includes('base2-rare-i82-A'));
  assert.deepEqual(P.defaultLook2('normal:i82').border, [255, 140, 0, 255]);
});

test('baseRules2: special bases are left out, neither shown nor hidden', () => {
  const bases = [['Greatsword', 'Two Hand Swords', '', 80], ['Biostatic Ring', 'Rings', '', 1]];
  const data = { rows: { Greatsword: { i82: [42, 30, 123] }, 'Biostatic Ring': { i82: [50, 40, 100] } } };
  const rules = P.baseRules2(bases, data, { special: new Set(['Biostatic Ring']) });
  assert.ok(rules.every((r) => !r.conditions.at(-1).values.includes('Biostatic Ring')));
});

test('baseRules2: tiered rares from the item tier you pick, per item level band', () => {
  const bases = [['Greatsword', 'Two Hand Swords', '', 80]];
  const data = { rows: { Greatsword: { i82: [42, 30, 123] } } };
  const from = (tierFrom) => P.baseRules2(bases, data, { tierFrom }).filter((r) => r.id.startsWith('base2-tiered')).map((r) => r.id.slice(13, 16) + r.conditions.find((c) => c.keyword === 'UnidentifiedItemTier').values[0]);
  assert.deepEqual(from(undefined), ['i822', 'i802']);
  assert.deepEqual(from({ i82: 4, i80: 5 }), ['i824', 'i805']);
  assert.deepEqual(from({ i82: 1, i80: 'x' }), ['i822', 'i802'], 'anything else: 2');
  const it = { rarity: 'Rare', itemLevel: 82, flags: { unidentified: true }, unidTier: 3 };
  assert.equal(P.kindOf2(it, { i82: 3 }), 'tiered:i82');
  assert.equal(P.kindOf2(it, { i82: 4 }), 'rare:i82', 'a lower item tier counts as a plain rare');
});
