'use strict';
const test = require('node:test');
const assert = require('node:assert');
const R2 = require('../src/core/filter/ranks2');
const { tierView } = require('../src/core/filter/tiers');

test('ranks2: the filter\'s special, valuable and chancing bases are protected, hidden ones are not', () => {
  const FILTER = [
    'Show # %D5 $type->chancing $tier->t1', '\tBaseType == "Silk Robe"', '',
    'Hide # %D5 $type->chancing $tier->t2', '\tBaseType == "Altar Robe"', '',
    'Show # %D5 $type->rr $tier->t1_other', '\tRarity Rare', '\tBaseType == "Vile Robe"', '',
  ].join('\n');
  assert.deepEqual([...R2.protectedOf2(tierView(FILTER, {}).types)], ['Silk Robe']);
});

test('specialOf2: every base in the special bases, shown or not', () => {
  const { specialOf2 } = require('../src/core/filter/ranks2');
  const types = [{ type: 'exoticbases', tiers: [{ bases: ['Absent Amulet'], action: 'Show' }, { bases: ['Biostatic Ring'], action: 'Hide' }] }, { type: 'chancing', tiers: [{ bases: ['Heavy Belt'] }] }];
  assert.deepEqual([...specialOf2(types)].sort(), ['Absent Amulet', 'Biostatic Ring']);
});
