'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { drawData, plain } = require('../src/core/poe2/tree2');

// a tiny tree in GGG's export shape: a class start, two passives on one circle, one renamed for the class, an ascendancy
const data = {
  classes: [{ name: 'Shadow', overridePairs: { 2: 900 }, ascendancies: [{ id: 'Shadow2', name: 'Infiltrator' }] }],
  skillOverrides: { 900: { name: 'Nimble Hands', stats: ['8% increased [SkillSpeed|Skill Speed]'] } },
  groups: { 1: { x: 0, y: 0 } },
  nodes: {
    1: { skill: 1, name: 'SIX', classStartIndex: [0], group: 1, orbit: 0, x: 0, y: 0, out: ['2', '10'], in: [] },
    2: { skill: 2, name: 'Flow Like Water', isNotable: true, group: 1, orbit: 2, x: 100, y: 0, out: ['3'], in: ['1'] },
    3: { skill: 3, name: 'Attack Damage', group: 1, orbit: 2, x: 0, y: 100, out: [], in: ['2'] },
    4: { skill: 4, name: 'Mastery', isMastery: true, group: 1, orbit: 0, x: 5, y: 5, out: [], in: [] },
    10: { skill: 10, name: 'Infiltrator', ascendancyId: 'Shadow2', isAscendancyStart: true, group: 1, orbit: 0, x: 900, y: 900, out: ['11'], in: ['1'] },
    11: { skill: 11, name: 'Expert Planning', ascendancyId: 'Shadow2', isNotable: true, group: 1, orbit: 0, x: 900, y: 1000, out: [], in: ['10'] },
    12: { skill: 12, name: 'Other', ascendancyId: 'Shadow1', group: 1, orbit: 0, x: 0, y: 0, out: [], in: [] },
  },
};

test('tree2: class renames, arcs, ascendancy in the middle', () => {
  const { main } = drawData(data, 'Shadow', 'Infiltrator');
  assert.strictEqual(main.start, 1);
  assert.deepStrictEqual(main.nodes.map((n) => n.id).sort((x, y) => x - y), [1, 2, 3, 10, 11]);
  const n2 = main.nodes.find((n) => n.id === 2);
  assert.strictEqual(n2.name, 'Nimble Hands');
  assert.deepStrictEqual(n2.stats, ['8% increased Skill Speed']);
  assert.ok(main.edges.find((e) => e.a === 2 && e.b === 3).arc, 'same circle: an arc');
  assert.ok(!main.edges.some((e) => e.b === 10), 'no line from the start into the ascendancy');
  assert.ok(main.edges.some((e) => e.a === 10 && e.b === 11), 'the ascendancy keeps its own links');
  assert.strictEqual(main.ascStart, 10);
  // moved to the middle: its box (900..900, 900..1000) centred on 0,0 and shrunk
  const a10 = main.nodes.find((n) => n.id === 10);
  const a11 = main.nodes.find((n) => n.id === 11);
  assert.ok(a10.asc && a11.asc);
  assert.strictEqual(a10.x, 0);
  assert.ok(Math.abs(a10.y + a11.y) < 1e-9 && a11.y > 0 && a11.y < 50);
  assert.throws(() => drawData(data, 'Nobody', ''));
  assert.strictEqual(plain('[Attack] and [A|B]'), 'Attack and B');
});

test('tree2: sprite sheets by kind, icons on passives', () => {
  const { sheetsFrom } = require('../src/core/poe2/tree2');
  const s = sheetsFrom({ frames: { 'notableActive:Art/a.png': { frame: { x: 1, y: 2, w: 3, h: 4 } }, 'normalActive:Art/b.png': { frame: { x: 0, y: 0, w: 34, h: 34 } }, odd: {} } }, 'data:x');
  assert.deepStrictEqual(Object.keys(s).sort(), ['normalActive', 'notableActive']);
  assert.deepStrictEqual(s.notableActive, { url: 'data:x', coords: { 'Art/a.png': { x: 1, y: 2, w: 3, h: 4 } } });
  const d = JSON.parse(JSON.stringify(data));
  d.nodes[2].icon = 'Art/base.png'; data.skillOverrides[900].icon = undefined;
  assert.strictEqual(drawData(d, 'Shadow', 'Infiltrator').main.nodes.find((n) => n.id === 2).icon, 'Art/base.png');
});

test('tree2: a frame for each kind of passive', () => {
  const { frameOf } = require('../src/core/poe2/tree2');
  assert.deepStrictEqual(frameOf({}), ['PSSkillFrame', 'PSSkillFrameActive']);
  assert.deepStrictEqual(frameOf({ isNotable: true }), ['NotableFrameUnallocated', 'NotableFrameAllocated']);
  assert.deepStrictEqual(frameOf({ isNotable: true, ascendancyId: 'Shadow2' }), ['AscendancyFrameNotableUnallocated', 'AscendancyFrameNotableAllocated']);
  assert.deepStrictEqual(frameOf({ isKeystone: true }), ['KeystoneFrameUnallocated', 'KeystoneFrameAllocated']);
  assert.deepStrictEqual(frameOf({ isAscendancyStart: true, ascendancyId: 'Shadow2' })[0], 'AscendancyStartNode');
});

test('tree2: the class painting for the ascendancy, else the class', () => {
  const { backgroundOf } = require('../src/core/poe2/tree2');
  const json = { frames: { 'classShadow:Class0': { frame: { x: 0, y: 0, w: 1500, h: 1500 } }, 'classShadow:Class1': { frame: { x: 1500, y: 0, w: 1500, h: 1500 } } } };
  const b = backgroundOf(data, 'Shadow', 'Infiltrator', json, 'data:x');
  assert.deepStrictEqual(b, { url: 'data:x', sx: 1500, sy: 0, sw: 1500, sh: 1500, x: -1500, y: -1500, w: 3000, h: 3000 });
  assert.strictEqual(backgroundOf(data, 'Shadow', 'Nobody', json, 'u').sx, 0);
  assert.strictEqual(backgroundOf(data, 'Shadow', 'Infiltrator', {}, 'u'), null);
});
