'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { BUILD, bandFor, changes } = require('../src/renderer/levelling2');

test('levelling: band for a level', () => {
  assert.strictEqual(bandFor(1), 0);
  assert.strictEqual(bandFor(14), 1);
  assert.strictEqual(bandFor(15), 2);
  assert.strictEqual(bandFor(60), BUILD.bands.length - 1);
});

test('levelling: what changes between bands', () => {
  assert.ok(changes(0).gems.every((g) => !g.isNew), 'nothing is "new" in the first band');
  const c = changes(1);
  assert.ok(c.gems.find((g) => g.skill === 'Concussive Trap').isNew);
  assert.deepStrictEqual(c.droppedSkills, ['Viper Strike']);
  const last = changes(BUILD.bands.length - 1);
  assert.ok(last.droppedSkills.includes('Concussive Trap'));
  assert.deepStrictEqual(last.gems.find((g) => g.skill === 'Freezing Trap').dropped, ['Deep Freeze']);
});

test('levelling: new passives per band', () => {
  const { changes, allNodes } = require('../src/renderer/levelling2');
  assert.deepStrictEqual(changes(0).newNodes, []);
  const c = changes(1);
  assert.ok(c.newNodes.length > 0 && c.newNodes.every((id) => !allNodes(BUILD.bands[0]).includes(id)));
  assert.deepStrictEqual(changes(3).newAsc, [56451, 38263]);
});

test('levelling: passives that move to a weapon set', () => {
  const { changes } = require('../src/renderer/levelling2');
  const m = changes(2).moved;
  assert.ok(m.some((x) => x.id === 36931 && x.set === 1), 'Concussive Attack moves to set 1 at lvl 15');
  assert.deepStrictEqual(changes(3).moved, []);
});
