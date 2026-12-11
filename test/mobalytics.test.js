'use strict';
const test = require('node:test');
const assert = require('node:assert');
const M = require('../src/core/poe2/mobalytics');
const C = require('../src/core/pob-code');

// a page's data in the shape EXTRACT_JS returns, like the Shadow trapper guide
const rich = (lines) => ({ value: { root: { type: 'root', children: lines.map((l) => ({ type: 'paragraph', children: [].concat(l) })) } } });
const t = (text) => ({ type: 'text', text });
const doc = {
  name: '[1.0] Test Guide', author: 'Someone',
  tags: [{ group: 'class', name: 'Shadow' }, { group: 'ascendancy', name: 'Infiltrator' }, { group: 'patch', name: '1.0' }],
  pobCode: null,
  variants: [{ id: 'default-variant', title: 'lvl 1-5', widgets: ['e1', 'g1', 'p1'] }, { id: '1', title: 'lvl  6+', widgets: ['e2', 'g2', 'p2'] }],
  widgets: [
    { id: 'e1', type: 'Poe2DocumentUgWidgetEquipmentV1', notes: ['Boots with movement speed.'] },
    { id: 'g1', type: 'Poe2DocumentUgWidgetSkillGemsV1', notes: ['Use Shroud.'] },
    { id: 'p1', type: 'Poe2DocumentUgWidgetPassiveTreeV1', notes: ['Take Dexterity.'] },
    { id: 'g2', type: 'Poe2DocumentUgWidgetSkillGemsV1', notes: ['Now traps.'] },
  ],
  builds: [
    { id: 'default-variant', skillGems: { gems: [{ activeSkill: { name: 'Shroud' }, subSkills: [] }, { activeSkill: { name: 'Freezing Trap' }, subSkills: [{ gemSlug: 'ice-bite-i' }] }] },
      passiveTree: { mainTree: { selectedSlugs: ['node-1', 'node-2'], priorityList: [{ name: 'Nimble Hands' }] }, set1Tree: { selectedSlugs: [] }, set2Tree: { selectedSlugs: [] }, ascendancyTree: { selectedSlugs: ['node-9'], priorityList: [{ name: 'Expert Planning' }] } } },
    { id: '1', skillGems: { gems: [{ activeSkill: { name: 'Freezing Trap' }, subSkills: [{ gemSlug: 'ice-bite-i' }, { gemSlug: 'rearm-ii' }] }] },
      passiveTree: { mainTree: { selectedSlugs: ['node-1', 'node-2', 'node-3'], priorityList: [{ name: 'Nimble Hands' }, { name: 'Weak Points' }] }, set1Tree: { selectedSlugs: ['node-4'] }, set2Tree: { selectedSlugs: ['node-5'] }, ascendancyTree: { selectedSlugs: ['node-9'], priorityList: [{ name: 'Expert Planning' }] } } },
  ],
};

test('mobalytics: only PoE2 build links', () => {
  assert.strictEqual(M.buildUrl(' https://mobalytics.gg/poe-2/builds/some-guide?x=1#y '), 'https://mobalytics.gg/poe-2/builds/some-guide');
  assert.strictEqual(M.buildUrl('https://mobalytics.gg/poe/builds/x'), null);
  assert.strictEqual(M.buildUrl('https://mobalytics.gg.evil.com/poe-2/builds/x'), null);
  assert.strictEqual(M.buildUrl('http://mobalytics.gg/poe-2/builds/x'), null);
  assert.strictEqual(M.buildUrl('nonsense'), null);
  assert.doesNotThrow(() => new Function(M.EXTRACT_JS), 'the page script is valid JavaScript');
});

test('mobalytics: rich text and level titles', () => {
  const r = rich([[t('Early '), { type: 'static-data-widget', label: 'Brutality I' }, { type: 'linebreak' }, t('then  more')], [t('  ')], [t('Last.')]]);
  assert.deepStrictEqual(M.richText(r), ['Early Brutality I', 'then more', 'Last.']);
  assert.deepStrictEqual(M.levels('lvl  15-30'), [15, 30]);
  assert.deepStrictEqual(M.levels('lvl 52+'), [52, 100]);
  assert.strictEqual(M.levels('Endgame'), null);
});

test('mobalytics: a page becomes a build', () => {
  const b = M.fromDoc(doc, 'https://mobalytics.gg/poe-2/builds/test-guide');
  assert.strictEqual(b.id, 'moba-test-guide');
  assert.strictEqual(b.category, 'levelling');
  assert.deepStrictEqual([b.className, b.ascendancyName, b.author], ['Shadow', 'Infiltrator', 'Someone']);
  assert.deepStrictEqual(b.bands.map((x) => [x.name, x.from, x.to]), [['Lvl 1-5', 1, 5], ['Lvl 6+', 6, 100]]);
  assert.deepStrictEqual(b.bands[1].gems, [['Freezing Trap', ['Ice Bite I', 'Rearm II']]]);
  assert.deepStrictEqual(b.bands[1].sets, [[4], [5]]);
  assert.deepStrictEqual(b.bands[0].notes, ['Use Shroud.', 'Take Dexterity.']);
  assert.deepStrictEqual(b.gear, ['Boots with movement speed.']);
  assert.deepStrictEqual(b.ascendancy, ['Expert Planning']);
  // no levels in the titles: other builds, parts one after the other
  const o = M.fromDoc({ ...doc, variants: doc.variants.map((v, i) => ({ ...v, title: ['Budget', 'Endgame'][i] })) }, '');
  assert.strictEqual(o.category, 'other');
  assert.deepStrictEqual(o.bands.map((x) => [x.from, x.to]), [[1, 1], [2, 100]]);
  assert.throws(() => M.fromDoc({ ...doc, tags: [] }), /no class/);
  assert.throws(() => M.fromDoc(null), /No build/);
});

test('mobalytics: a build becomes a Path of Building PoE2 code', () => {
  const b = M.fromDoc(doc, 'https://mobalytics.gg/poe-2/builds/test-guide');
  b.name = 'A & B <guide>';
  const xml = M.toPobXml(b, { classIndex: 4, ascId: 'Shadow2', treeVersion: '0_6' });
  const back = C.decode(C.encode(xml));
  assert.strictEqual(back, xml);
  assert.match(xml, /<PathOfBuilding2>/);
  assert.match(xml, /<Spec title="Lvl 6\+" treeVersion="0_6" classId="4" ascendClassId="0" classInternalId="4" ascendancyInternalId="Shadow2"[^>]* nodes="1,2,3,9"/);
  assert.match(xml, /<WeaponSet1 nodes="4"\/>/);
  assert.match(xml, /<Tree activeSpec="2">/);
  assert.match(xml, /<Gem nameSpec="Rearm II"/);
  assert.match(xml, /A &amp; B &lt;guide&gt;/);
  assert.deepStrictEqual(C.infoFromXml(xml), { level: 6, className: 'Shadow', ascendancy: 'Infiltrator', skill: 'Shroud' });
});

test('mobalytics: gem names become their page slugs', () => {
  assert.strictEqual(M.gemSlug("Ruzhan's Trap"), 'ruzhans-trap');
  assert.strictEqual(M.gemSlug('Ice Bite I'), 'ice-bite-i');
  assert.strictEqual(M.gemSlug('  Herald of Ice '), 'herald-of-ice');
  assert.doesNotThrow(() => new Function('return ' + M.gemsJs(['a', "b'c"])), 'the gem page script is valid JavaScript');
});

test('mobalytics: PoB2 builds carry its build format, or PoB2 reads only the level', () => {
  const b = M.fromDoc(doc, 'https://mobalytics.gg/poe-2/builds/test-guide');
  assert.match(M.toPobXml(b, { classIndex: 4, ascId: 'Shadow2' }), /<Build targetVersion="0_1" level=/);
  assert.match(M.toPobXml(b, { classIndex: 4, ascId: 'Shadow2', targetVersion: '0_2' }), /<Build targetVersion="0_2"/);
  const lua = 'legacyTargetVersion = "0_0"\nliveTargetVersion = "0_1"\ntreeVersionList = { "0_1", "0_5", "1_0", }\n';
  assert.deepStrictEqual(M.pobVersionsFrom(lua), { treeVersion: '1_0', targetVersion: '0_1' });
  assert.deepStrictEqual(M.pobVersionsFrom(''), { treeVersion: null });
});

test('mobalytics: a part Mobalytics left empty is skipped', () => {
  const empty = { id: 'e', skillGems: { gems: [] }, passiveTree: { mainTree: { selectedSlugs: [] }, set1Tree: { selectedSlugs: [] }, set2Tree: { selectedSlugs: [] }, ascendancyTree: { selectedSlugs: [] } } };
  const d = { ...doc, variants: [{ id: 'e', title: 'Default', widgets: [] }, ...doc.variants], builds: [empty, ...doc.builds] };
  assert.deepStrictEqual(M.fromDoc(d, '').bands.map((b) => b.name), ['Lvl 1-5', 'Lvl 6+']);
  // all empty: kept, so there is something to show
  assert.strictEqual(M.fromDoc({ ...doc, variants: [{ id: 'e', title: 'Default', widgets: [] }], builds: [empty] }, '').bands.length, 1);
});
