'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { CATEGORIES, bandFor, changes } = require('../src/renderer/builds2');
const BUILD = CATEGORIES.find((c) => c.id === 'levelling').builds[0];

test('builds: levelling, band for a level', () => {
  assert.strictEqual(bandFor(1, BUILD), 0);
  assert.strictEqual(bandFor(14, BUILD), 1);
  assert.strictEqual(bandFor(15, BUILD), 2);
  assert.strictEqual(bandFor(60, BUILD), BUILD.bands.length - 1);
});

test('builds: levelling, what changes between bands', () => {
  assert.ok(changes(0, BUILD).gems.every((g) => !g.isNew), 'nothing is "new" in the first band');
  const c = changes(1, BUILD);
  assert.ok(c.gems.find((g) => g.skill === 'Concussive Trap').isNew);
  assert.deepStrictEqual(c.droppedSkills, ['Viper Strike']);
  const last = changes(BUILD.bands.length - 1, BUILD);
  assert.ok(last.droppedSkills.includes('Concussive Trap'));
  assert.deepStrictEqual(last.gems.find((g) => g.skill === 'Freezing Trap').dropped, ['Deep Freeze']);
});

test('builds: levelling, new passives per band', () => {
  const { changes, allNodes } = require('../src/renderer/builds2');
  assert.deepStrictEqual(changes(0, BUILD).newNodes, []);
  const c = changes(1, BUILD);
  assert.ok(c.newNodes.length > 0 && c.newNodes.every((id) => !allNodes(BUILD.bands[0]).includes(id)));
  assert.deepStrictEqual(changes(3, BUILD).newAsc, [56451, 38263]);
});

test('builds: levelling, passives that move to a weapon set', () => {
  const { changes } = require('../src/renderer/builds2');
  const m = changes(2, BUILD).moved;
  assert.ok(m.some((x) => x.id === 36931 && x.set === 1), 'Concussive Attack moves to set 1 at lvl 15');
  assert.deepStrictEqual(changes(3, BUILD).moved, []);
});

test('builds: levelling, the order to take passives, notable by notable', () => {
  const { takeOrder } = require('../src/renderer/builds2');
  // start 1 - 2 - 3(notable A) ; 2 - 4 - 5(notable B); 6 is not in the band
  const edges = [[1, 2], [2, 3], [2, 4], [4, 5], [1, 6], [6, 5]].map(([a, b]) => ({ a, b }));
  assert.deepStrictEqual(takeOrder(edges, 1, [2, 3, 4, 5], [3, 5]), [[2, 3], [4, 5]]);
  assert.deepStrictEqual(takeOrder(edges, 1, [2, 3], [3, 5]), [[2, 3], []], 'out of reach: nothing');
});

test('builds: every gem of every build says what it does', () => {
  const { CATEGORIES, GEM_INFO } = require('../src/renderer/builds2');
  const missing = [];
  for (const c of CATEGORIES) for (const b of c.builds) for (const band of b.bands) for (const [skill, sup] of band.gems) for (const g of [skill, ...sup]) if (!GEM_INFO[g]) missing.push(g);
  assert.deepStrictEqual([...new Set(missing)], []);
});
