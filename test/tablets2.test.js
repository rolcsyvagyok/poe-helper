'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { tabletView, buildTabletRegex } = require('../src/core/poe2/tablet-regex2');

// a mod line as the game shows it: the rolls are numbers
const shown = (m) => m.text.replace(/#/g, '23').toLowerCase();
const finds = (piece, line) => new RegExp(piece).test(line);

test('every tablet mod has a piece that finds only its own text', () => {
  const { mods } = tabletView();
  for (const m of mods) {
    assert.ok(m.piece, `no piece for ${m.text}`);
    const hits = mods.filter((o) => finds(m.piece, shown(o))).map((o) => o.text);
    assert.deepStrictEqual([...new Set(hits)], [m.text], `"${m.piece}" for "${m.text}"`);
    for (const o of mods) if (o.name) assert.ok(!finds(m.piece, o.name.toLowerCase()), `"${m.piece}" is in the name ${o.name}`);
  }
});

test('the search: skips with !, wants as one or-term or one term each', () => {
  const { mods } = tabletView();
  const [a, b, c] = mods;
  const any = buildTabletRegex({ want: [a.id, b.id], skip: [c.id] });
  assert.strictEqual(any.regex, `"!${c.piece}" "${a.piece}|${b.piece}"`);
  const all = buildTabletRegex({ want: [a.id, b.id], all: true });
  assert.strictEqual(all.regex, `"${a.piece}" "${b.piece}"`);
  assert.strictEqual(buildTabletRegex({ want: [a.id], skip: [a.id] }).regex, `"!${a.piece}"`);
  assert.strictEqual(buildTabletRegex({}).regex, '');
});

test('every mod is rated good, ok or bad', () => {
  for (const m of tabletView().mods) assert.ok(['good', 'ok', 'bad'].includes(m.rating));
});
