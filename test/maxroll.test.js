'use strict';
const test = require('node:test');
const assert = require('node:assert');
const M = require('../src/core/poe2/maxroll');

test('maxroll: links', () => {
  assert.deepStrictEqual(M.buildUrl('https://maxroll.gg/poe2/build-guides/minion-army-guide'), { url: 'https://maxroll.gg/poe2/build-guides/minion-army-guide', planner: null });
  assert.deepStrictEqual(M.buildUrl(' https://maxroll.gg/poe2/planner/bi99mf0q/ '), { url: 'https://maxroll.gg/poe2/planner/bi99mf0q', planner: 'bi99mf0q' });
  assert.strictEqual(M.buildUrl('http://maxroll.gg/poe2/planner/x'), null);
  assert.strictEqual(M.buildUrl('https://maxroll.gg.evil.com/poe2/planner/x'), null);
  assert.strictEqual(M.buildUrl('https://maxroll.gg/poe/build-guides/x'), null);
  assert.strictEqual(M.plannerIn('<a data-poe2-profile="aa"></a><b data-poe2-profile="bb"><i data-poe2-profile=\\"bb\\">'), 'bb');
});

test('maxroll: respecs in the passive history are replayed', () => {
  assert.deepStrictEqual(M.replay([1, 2, 3, { add: [4, 2], remove: [1] }, {}, 5]), [2, 3, 4, 5]);
});

test('maxroll: planner -> build', () => {
  const tree = { nodes: { 1: { name: 'a' }, 2: { name: 'Big', isNotable: true }, 3: { name: 'Asc', isNotable: true, ascendancyId: 'Monk3' }, 4: { name: 'b' } } };
  const data = { gems: { 'G/SkillGemA': 'Skill A', 'G/SupportGemB': 'Support B', 'G/SkillGemSpectre': 'Spectre: {0}' }, classes: { DexIntFourb: { name: 'Monk', asc: { Monk3: 'Acolyte of Chayula' } } } };
  const step = (name, lv, gems) => ({ name, buildMetadata: { minLevel: lv }, skills: [{ gems: gems.map((id) => ({ id })) }] });
  const raw = { id: 'abc', name: 'Test build', data: { author: { contentCreator: 'someone' }, profiles: [
    { name: 'Campaign', class: 'DexIntFourb', ascendancy: 'Monk3', buildMetadata: { minLevel: 1 },
      skills: { steps: [step('Act 1', 1, ['G/SkillGemA']), step('Act 2', 15, ['G/SkillGemA', 'G/SupportGemB'])] },
      passives: { variants: [{ name: 'c', history: [1, 2, 99], buildMetadata: { minLevel: 1 } }] }, widgetNotes: {} },
    { name: 'Hidden', hidden: 'true', class: 'DexIntFourb', skills: { steps: [] }, passives: { variants: [] } },
    { name: 'Endgame', class: 'DexIntFourb', ascendancy: 'Monk3', buildMetadata: { minLevel: 60 },
      skills: { steps: [step('Maps', 65, ['G/SkillGemSpectre', 'G/SupportGemNew'])] },
      passives: { variants: [{ name: 'e', history: [1, 2, { add: [3, 4], remove: [1] }], buildMetadata: { minLevel: 60 } }] } },
  ] } };
  const b = M.fromPlanner(raw, data, tree, 'https://maxroll.gg/poe2/planner/abc');
  assert.strictEqual(b.id, 'maxroll-abc');
  assert.strictEqual(b.category, 'levelling');
  assert.deepStrictEqual([b.className, b.ascendancyName, b.author], ['Monk', 'Acolyte of Chayula', 'someone']);
  assert.deepStrictEqual(b.bands.map((x) => [x.name, x.from, x.to]), [['Act 1', 1, 14], ['Act 2', 15, 64], ['Maps', 65, 100]]);
  assert.deepStrictEqual(b.bands[1].gems, [['Skill A', ['Support B']]]);
  assert.deepStrictEqual(b.bands[0].tree, [1, 2]); // 99 isn't in the tree
  assert.deepStrictEqual([b.bands[2].tree, b.bands[2].asc, b.bands[2].notables], [[2, 4], [3], ['Big']]);
  assert.deepStrictEqual(b.bands[2].gems, [['Spectre', ['New']]]); // unknown gem: named from its id
  assert.deepStrictEqual(b.ascendancy, ['Asc']);
  assert.ok(require('../src/core/poe2/mobalytics').toPobXml(b, { classIndex: 10, ascId: 'Monk3' }).includes('nameSpec="Spectre: {0}"')); // PoB2's own name
  assert.throws(() => M.fromPlanner({ data: { profiles: [] } }, data, tree), /No build/);
});
