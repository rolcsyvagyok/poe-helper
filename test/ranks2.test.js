'use strict';
const test = require('node:test');
const assert = require('node:assert');
const R2 = require('../src/core/filter/ranks2');

const FILTER = [
  'Show # %D5 $type->rr $tier->t1_top',
  '\tItemLevel >= 82', '\tRarity Rare', '\tBaseType == "Vile Robe"', '\tSetFontSize 45', '',
  'Show # %D5 $type->rr $tier->t1_other',
  '\tRarity Rare', '\tBaseType == "Vile Robe"', '\tSetFontSize 40', '',
  '#Show # %D5 $type->rr $tier->t2_other',
  '#\tRarity Rare', '#\tBaseType == "Altar Robe"', '#\tSetFontSize 36', '',
  'Show # %D5 $type->ut->rare $tier->gear3a',
  '\tUnidentifiedItemTier >= 3', '\tRarity Rare', '\tBaseType == "Vile Robe"', '',
  'Show # %D5 $type->ut->rare $tier->gear5b',
  '\tUnidentifiedItemTier >= 5', '\tRarity Rare', '\tBaseType == "Altar Robe"', '',
  'Hide # %D5 $type->hidelayer $tier->normalmagicendgame',
  '\tRarity Normal Magic', '',
].join('\n');
const BASES = [['Vile Robe', 'Body Armours'], ['Altar Robe', 'Body Armours'], ['Silk Robe', 'Body Armours'], ['Gold Ring', 'Rings']];

test('ranks2: ranks come from the rare rank rules, other bases are untiered', () => {
  const r = R2.ranksOf2(FILTER, BASES);
  assert.deepEqual(r, { gear: { 'Vile Robe': 'A', 'Altar Robe': 'B', 'Silk Robe': 'U' }, jewellery: { 'Gold Ring': 'U' } });
});

test('ranks2: lower ranks are hidden, kept ranks show with the filter look, high item level first', () => {
  const ranks = R2.ranksOf2(FILTER, BASES);
  const looks = R2.looksOf2(require('../src/core/filter/tiers').tierView(FILTER, {}).types);
  const out = R2.rankRules2(ranks, looks, { kinds: { rare: 'A', rare82: 'all' }, hiIlvl: 82 });
  const hide = out.top.find((x) => x.id === 'rank2-rare-gear-hide');
  assert.deepEqual(hide.conditions.find((c) => c.keyword === 'BaseType').values, ['Altar Robe', 'Silk Robe']);
  // the plain row leaves item level 82+ to its own row
  assert.ok(hide.conditions.some((c) => c.keyword === 'ItemLevel' && c.op === '<' && c.values[0] === '82'));
  assert.ok(!out.top.some((x) => x.id === 'rank2-rare82-gear-hide')); // "all": nothing hidden
  assert.equal(out.shows.rare[0].id.startsWith('rank2-rare82-'), true);
  assert.equal(out.shows.rare.find((x) => x.id === 'rank2-rare82-gear-A').style.fontSize, 45); // t1_top's look
  assert.equal(out.shows.rare.find((x) => x.id === 'rank2-rare-gear-A').style.fontSize, 40); // t1_other's look
  assert.equal(out.shows.rare.find((x) => x.id === 'rank2-rare82-gear-U').style.fontSize, 36); // untiered: the lowest rank's look
});

test('ranks2: with item tiers by rank, the hide takes identified items and unidentified ones go after the tier rules', () => {
  const ranks = R2.ranksOf2(FILTER, BASES);
  const out = R2.rankRules2(ranks, () => ({}), { kinds: { magic: 'B', normal: 'B' }, unidTiers: { A: 3 } });
  assert.ok(out.top.find((x) => x.id === 'rank2-magic-gear-hide').conditions.some((c) => c.keyword === 'Identified' && c.values[0] === 'True'));
  assert.ok(!out.top.find((x) => x.id === 'rank2-normal-gear-hide').conditions.some((c) => c.keyword === 'Identified'));
  assert.ok(out.afterTiers.some((x) => x.id === 'rank2-magic-gear-unid-hide'));
});

test('ranks2: the item tier rules switch per rank', () => {
  const text = R2.unidTiers2(FILTER, { A: 4, B: 5 });
  assert.match(text, /^#Show # %D5 \$type->ut->rare \$tier->gear3a/m); // tier 3 < A's 4: off
  assert.match(text, /^Show # %D5 \$type->ut->rare \$tier->gear5b/m); // tier 5 >= B's 5: on
});

test('ranks2: shows go right before the hide layer', () => {
  const rule = { id: 'x', action: 'Show', conditions: [{ keyword: 'Rarity', values: ['Normal'] }], style: {} };
  const text = R2.insertBefore(FILTER, /\$type->hidelayer\s+\$tier->normalmagicendgame\b/, [rule]);
  assert.ok(text.indexOf('Rarity Normal\n') < text.indexOf('$type->hidelayer'));
  assert.equal(R2.insertBefore(FILTER, /nothing-like-this/, [rule]), false);
});

test('ranks2: a rank never hides what the filter shows for its own reasons', () => {
  const ranks = R2.ranksOf2(FILTER, BASES);
  const out = R2.rankRules2(ranks, () => ({}), { kinds: { normal: 'A' }, protect: new Set(['Silk Robe']) });
  const hide = out.top.find((x) => x.id === 'rank2-normal-gear-hide');
  assert.deepEqual(hide.conditions.find((c) => c.keyword === 'BaseType').values, ['Altar Robe']);
  assert.ok(hide.conditions.some((c) => c.keyword === 'Quality' && c.op === '<'));
  assert.ok(hide.conditions.some((c) => c.keyword === 'Sockets' && c.op === '<'));
});
