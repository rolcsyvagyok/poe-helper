'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');

test('every theme is full size and solid; only colours differ', () => {
  const D = require('../src/core/filter/designer');
  const themes = [...D.PRESETS, D.randomTheme(() => 0.42)];
  for (const t of themes) for (const [lv, st] of Object.entries(t.levels)) {
    assert.equal(st.fontSize, 45, `${t.id} ${lv}`);
    for (const k of ['text', 'border', 'background']) if (st[k]) assert.equal(st[k][3], 255, `${t.id} ${lv} ${k}`);
  }
  assert.deepEqual(D.fullLook({ fontSize: 30, text: [1, 2, 3, 120], background: [0, 0, 0, 170] }, 45), { fontSize: 45, text: [1, 2, 3, 255], background: [0, 0, 0, 255] });
  assert.equal(D.fullLook({ text: [1, 2, 3, 255] }).fontSize, 45);
});

test('stacked currency takes only the design colours', () => {
  const D = require('../src/core/filter/designer');
  const view = { types: [{ type: 'currency->stackedthree', tiers: [{ key: 'currency->stackedthree|t3', tier: 't3', conditions: ['StackSize >= 3', 'Class == "Stackable Currency"'], style: { fontSize: 40, text: [0, 0, 0, 255], sound: { id: 2, volume: 300 }, beam: { color: 'Yellow' } } }] }] };
  const styles = {};
  assert.equal(D.stackedColours(view, styles, { 3: { fontSize: 45, text: [1, 2, 3, 200], background: [9, 9, 9, 100], beam: { color: 'Red' } } }), 1);
  assert.deepEqual(styles['currency->stackedthree|t3'], { fontSize: 40, text: [1, 2, 3, 255], background: [9, 9, 9, 255], sound: { id: 2, volume: 300 }, beam: { color: 'Yellow' } });
});

test('items drawn in a tier colour of the filter take that tier colour from the design', () => {
  const D = require('../src/core/filter/designer');
  const orange = { text: [255, 255, 255, 255], border: [255, 255, 255, 255], background: [240, 90, 35, 255] };
  const tiers = ['t2a', 't2b', 't2c'].map((tier) => ({ key: `currency|${tier}`, tier, action: 'Show', style: orange, conditions: [] }));
  const odd = { key: 'currency|special', tier: 'special', action: 'Show', special: true, style: { ...orange, background: [238, 92, 30, 255], fontSize: 40, sound: { id: 3, volume: 300 } }, conditions: ['StackSize >= 2'] };
  const other = { key: 'currency|other', tier: 'other', action: 'Show', style: { text: [0, 240, 190, 255] }, conditions: [] };
  const view = { types: [{ type: 'currency', tiers: [...tiers, odd, other] }] };
  const styles = {};
  assert.equal(D.paletteColours(view, styles, { 2: { text: [1, 1, 1, 255], border: [2, 2, 2, 255], background: [3, 3, 3, 255] } }), 1);
  assert.deepEqual(styles['currency|special'], { text: [1, 1, 1, 255], border: [2, 2, 2, 255], background: [3, 3, 3, 255], fontSize: 40, sound: { id: 3, volume: 300 } });
  assert.equal(styles['currency|other'], undefined);
});

test('rares follow the design by kind: the best unidentified tier gets level 2, not level 5', () => {
  const D = require('../src/core/filter/designer');
  assert.equal(D.rareLevel('gear->tiered', 't5r1'), 2);
  assert.equal(D.rareLevel('gear->tiered', 't2r3'), 5);
  assert.equal(D.rareLevel('rr', 't1f'), 6); assert.equal(D.rareRank('rr', 't1f'), 'S'); // Tier 0 sits below every item tier; its rank is the border
  const view = { types: [{ type: 'gear->tiered', tiers: [{ tier: 't5r1', key: 'a' }] }, { type: 'decorators->rareeg', tiers: [{ tier: 'largerares', key: 'b' }] }] };
  const t = D.targetsFor(view);
  assert.deepEqual(t.map((x) => [x.key, x.level]), [['a', 2]]);
});

test('text size steps: everything and per category, kept between 12 and 45', () => {
  const M = require('../src/core/filter/manager');
  const src = 'Show # $type->currency $tier->t1\n\tSetFontSize 45\n\nShow # $type->uniques $tier->t1\n\tSetFontSize 40\n\nShow # My bases: x\n\tSetFontSize 30\n';
  const out = M.adjustSizes(src, { all: -4, uniques: 8 });
  assert.match(out, /currency \$tier->t1\n\tSetFontSize 41/);
  assert.match(out, /uniques \$tier->t1\n\tSetFontSize 44/);
  assert.match(out, /My bases: x\n\tSetFontSize 26/);
  assert.match(M.adjustSizes(src, { all: -40 }), /SetFontSize 12/);
});

test('Tier 0 rank S keeps the quiet look with a gold border, below item tier 2', () => {
  const levels = { 5: { text: [1, 1, 1, 255], background: [9, 9, 9, 255], border: [5, 5, 5, 255], icon: { size: 1, color: 'Blue', shape: 'Star' } }, 6: { text: [2, 2, 2, 255], background: [0, 0, 0, 255], border: [3, 3, 3, 255] } };
  const D = require('../src/core/filter/designer');
  const s = D.lookFor({ level: 6, rank: 'S' }, levels);
  assert.deepEqual(s.background, [0, 0, 0, 255]);
  assert.deepEqual(s.border, [255, 200, 90, 255]);
  assert.equal(s.icon.shape, 'Star');
  assert.deepEqual(D.lookFor({ level: 6, rank: 'C' }, levels).border, [3, 3, 3, 255]);
});

test('a tier keeps the size and the sound you picked for it, Tier 1 too', () => {
  const D = require('../src/core/filter/designer');
  const tink = 'poehelper-sounds/divine-tink.mp3';
  const levels = D.lockTier1({ ...D.PRESETS[0].levels, 1: { ...D.PRESETS[0].levels[1], fontSize: 36 }, 2: { ...D.PRESETS[0].levels[2], fontSize: 30, customSound: tink }, 3: { ...D.PRESETS[0].levels[3], customSound: 'poehelper-sounds/my-loud.mp3' } });
  assert.equal(levels[1].fontSize, 36);
  assert.equal(levels[2].customSound, tink);
  const view = { types: [{ type: 'currency', tiers: [{ key: 'c|t1', tier: 't1' }, { key: 'c|t2', tier: 't2' }, { key: 'c|t3', tier: 't3' }] }] };
  const s = D.applyDesign(view, {}, levels).patch.styles;
  assert.equal(s['c|t1'].fontSize, 36);
  assert.equal(s['c|t2'].fontSize, 30);
  assert.equal(s['c|t2'].customSound, tink);
  assert.equal(s['c|t2'].sound, undefined);
  assert.equal(s['c|t3'].customSound, 'poehelper-sounds/my-loud.mp3');
  assert.equal(D.fullLevels(levels)[2].fontSize, 30, 'a saved design keeps its sizes');
});
