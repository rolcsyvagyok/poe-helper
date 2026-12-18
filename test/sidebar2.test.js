'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { LEAVES2, LEAF2, PRICED2, splitByName, wsHidden } = require('../src/renderer/sidebar2');

const tier = (tierId, bases) => ({ tier: tierId, hasBaseList: true, bases });
const type = (t, tiers) => ({ type: t, key: t, label: t, tiers });
/** the page (leaf label, with its section) each base ends up on */
function pageOf(pages, base) {
  const p = pages.find((x) => x.tiers.some((y) => y.bases.includes(base)));
  if (!p) return null;
  const l = LEAF2.get(p.key);
  return l ? `${l.section ? `${l.section}: ` : ''}${l.label}` : p.key;
}

test('sidebar2: every leaf has a type and its own key', () => {
  assert.ok(LEAVES2.length > 50);
  for (const l of LEAVES2) assert.ok(l.type && l.label, `leaf ${l.label}`);
  assert.equal(new Set(LEAVES2.map((l) => l.key)).size, LEAVES2.length);
});

test('sidebar2: league mechanics take their items off Currency, Omens and Socketables', () => {
  const pages = splitByName([
    type('currency', [tier('s', ['Divine Orb', 'Perfect Flux', 'Vaal Cultivation Orb', 'Ancient Collarbone']), tier('a', ["Architect's Orb", 'Liquid Verisium', 'Runic Alloy', "Kopec's Orb of Sacrifice", 'Vaal Armourer\'s Infuser'])]),
    type('currency->omen', [tier('s', ['Omen of Light', 'Omen of Whittling', "Medved's Saga", 'Omen of Dextral Necromancy'])]),
    type('currency->splinter', [tier('t1', ['Breach Splinter', 'Simulacrum Splinter'])]),
    type('sockets->general', [tier('s', ["Guatelitzi's Thesis", 'Atziri\'s Soul Core of Alacrity', 'Glacial Rune'])]),
  ]);
  const want = {
    'Divine Orb': 'Currency',
    'Perfect Flux': 'Expedition: Fluxes',
    'Runic Alloy': 'Expedition: Alloys',
    'Liquid Verisium': 'Expedition: Liquid and Exceptional Verisium',
    "Medved's Saga": 'Expedition: Sagas',
    'Ancient Collarbone': 'Abyss: Bones',
    'Omen of Light': 'Abyss: Omens',
    'Omen of Dextral Necromancy': 'Abyss: Omens',
    'Omen of Whittling': 'Ritual: Omens',
    'Vaal Cultivation Orb': 'Temple: Temple Currency',
    "Architect's Orb": 'Temple: Temple Currency',
    "Kopec's Orb of Sacrifice": 'Temple: Temple Currency',
    "Vaal Armourer's Infuser": 'Temple: Temple Currency',
    "Guatelitzi's Thesis": 'Temple: Soul Cores',
    "Atziri's Soul Core of Alacrity": 'Temple: Soul Cores',
    'Glacial Rune': 'Runes and other socketables',
    'Breach Splinter': 'Breach: Breach Splinters',
    'Simulacrum Splinter': 'Delirium: Simulacrum Splinters',
  };
  for (const [base, page] of Object.entries(want)) assert.equal(pageOf(pages, base), page, base);
  // every base is on exactly one page, and the splinters have no page of their own left
  for (const base of Object.keys(want)) assert.equal(pages.filter((p) => p.tiers.some((y) => y.bases.includes(base))).length, 1, base);
  assert.ok(!pages.some((p) => p.key === 'currency->splinter'));
});

test('sidebar2: waystone hide marks the tier rules under the chosen tier', () => {
  const ws = (...conditions) => ({ type: 'waystones', conditions });
  assert.equal(wsHidden(ws('WaystoneTier 14'), 15), 'all');
  assert.equal(wsHidden(ws('WaystoneTier 15'), 15), null);
  assert.equal(wsHidden(ws('WaystoneTier >= 15'), 15), null);
  assert.equal(wsHidden(ws('WaystoneTier >= 12', 'WaystoneTier <= 14'), 13), 'some');
  assert.equal(wsHidden(ws('WaystoneTier >= 12', 'WaystoneTier <= 14'), 15), 'all');
  assert.equal(wsHidden(ws('WaystoneTier 14'), 0), null);
  assert.equal(wsHidden({ type: 'currency', conditions: ['WaystoneTier 1'] }, 15), null);
});

test('sidebar2: priced categories are the ones the price review prices', () => {
  for (const t of ['currency', 'currency->omen', 'currency->catalysts', 'sockets->general', 'fragments->generic', 'uniques']) assert.ok(PRICED2.test(t), t);
  for (const t of ['xenotiering', 'verisium', 'currency->splinter', 'legacytemp', 'waystones']) assert.ok(!PRICED2.test(t), t);
});

test('sidebar2: Chancing bases is under Bases', () => {
  assert.equal(LEAF2.get('chancing').cat, 'rares');
});
