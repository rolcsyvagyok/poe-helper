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
  assert.strictEqual(any.regex, `"10 uses" "!${c.piece}" "${a.piece}|${b.piece}"`);
  const all = buildTabletRegex({ want: [a.id, b.id], all: true });
  assert.strictEqual(all.regex, `"10 uses" "${a.piece}" "${b.piece}"`);
  assert.strictEqual(buildTabletRegex({ want: [a.id], skip: [a.id] }).regex, `"10 uses" "!${a.piece}"`);
  assert.strictEqual(buildTabletRegex({}).regex, '"10 uses"');
});

test('every mod is rated good, ok or bad', () => {
  for (const m of tabletView().mods) assert.ok(['good', 'ok', 'bad'].includes(m.rating));
  assert.deepEqual(tabletView().mods.filter((m) => (m.tablet === 'temple' || m.tablet === 'any') && m.templeRating === 'good').map((m) => m.group), ['IncursionTokenChance'], 'Temple: only the additional Crystal');
  // one group, two mods: the certain Rogue Exile is wanted, the % chance of one is only OK
  const of = (id) => tabletView().mods.find((m) => m.id === id).rating;
  assert.deepEqual([of('TowerAdditionalExile1'), of('TowerAdditionalExileChance')], ['good', 'ok']);
});

test('the trade search: the base, wanted mods as a count or all, skipped as not', () => {
  const { tabletTradeQuery } = require('../src/core/poe2/tablet-regex2');
  const { mods } = tabletView();
  const eff = mods.find((m) => m.group === 'MapMonsterEffectiveness');
  const gold = mods.find((m) => m.group === 'MapDroppedGoldIncrease');
  const womb = mods.find((m) => m.group === 'BreachWombgiftQuantity');
  const stats = { result: [{ id: 'explicit', entries: [
    { id: 'explicit.stat_eff', text: eff.text, type: 'explicit' },
    { id: 'explicit.stat_gold', text: gold.text, type: 'explicit' },
  ] }] };
  const { query, missing } = tabletTradeQuery({ tablet: 'breach', want: [eff.id, womb.id], skip: [gold.id], min: { [eff.id]: 12, [gold.id]: 30 } }, stats);
  assert.strictEqual(query.query.type, 'Breach Tablet');
  assert.strictEqual(query.query.filters.type_filters.filters.category.option, 'map.tablet');
  assert.deepStrictEqual(query.query.stats, [
    { type: 'and', filters: [{ id: 'pseudo.pseudo_number_of_uses_remaining', value: { min: 10 } }] },
    { type: 'count', value: { min: 1 }, filters: [{ id: 'explicit.stat_eff', value: { min: 12 } }] },
    { type: 'not', filters: [{ id: 'explicit.stat_gold' }] },
  ]);
  assert.deepStrictEqual(missing, [womb.id]); // not in this stat list
  const all = tabletTradeQuery({ tablet: 'any', want: [eff.id], all: true }, stats).query.query;
  assert.strictEqual(all.type, undefined);
  assert.deepStrictEqual(all.stats[1], { type: 'and', filters: [{ id: 'explicit.stat_eff' }] });
});

test('a lowest roll: the number search finds its own mod at that roll or more, never lower, never another mod', () => {
  const { numberPiece } = require('../src/core/poe2/tablet-regex2');
  const { mods } = tabletView();
  // a line as the game shows it: the first number is v, any other one 1
  const line = (m, v) => m.text.replace('#', String(v)).replace(/#/g, '1').toLowerCase();
  for (const m of mods.filter((x) => x.range)) {
    const [lo, hi] = m.range;
    const n = Math.ceil((lo + hi) / 2);
    const re = new RegExp(numberPiece(m, n), 'i');
    assert.ok(re.test(line(m, hi)), `${m.text} at ${hi}: ${re}`);
    assert.ok(re.test(line(m, n)), `${m.text} at ${n}`);
    if (lo < n) assert.ok(!re.test(line(m, n - 1)), `${m.text} at ${n - 1}: ${re}`);
    for (const o of mods) if (o.text !== m.text) for (const v of [o.range?.[1] ?? 1, 999]) assert.ok(!re.test(line(o, v)), `${re} finds ${o.text}`);
  }
});

test('the stash search puts a wanted mod at its lowest roll', () => {
  const { mods } = tabletView();
  const eff = mods.find((m) => m.group === 'MapMonsterEffectiveness');
  const r = buildTabletRegex({ want: [eff.id], min: { [eff.id]: 13 } });
  assert.match(r.regex, /^"10 uses" "/);
  assert.ok(new RegExp(r.parts[1].text.slice(1, -1), 'i').test('monsters have 14% increased effectiveness'));
  assert.ok(!new RegExp(r.parts[1].text.slice(1, -1), 'i').test('monsters have 12% increased effectiveness'));
});

test('Irradiated: only the mods every tablet rolls, its name in the search and its base on the trade site', () => {
  const { tabletTradeQuery } = require('../src/core/poe2/tablet-regex2');
  const { tablets, mods } = tabletView();
  assert.ok(tablets.some((t) => t.id === 'irradiated'));
  assert.ok(!mods.some((m) => m.tablet === 'irradiated'));
  const eff = mods.find((m) => m.group === 'MapMonsterEffectiveness');
  assert.strictEqual(buildTabletRegex({ tablet: 'irradiated', want: [eff.id] }).regex, `"10 uses" "irradiated" "${eff.piece}"`);
  assert.ok(!buildTabletRegex({ tablet: 'breach', want: [eff.id] }).regex.includes('irradiated'));
  assert.strictEqual(tabletTradeQuery({ tablet: 'irradiated', want: [eff.id] }, { result: [] }).query.query.type, 'Irradiated Tablet');
});

test('every strategy names tablets, mods they roll (none rated bad), a known master and a source link', () => {
  const { strategies, mods, tablets } = tabletView();
  const byId = new Map(mods.map((m) => [m.id, m]));
  for (const s of strategies.strategies) {
    const n = s.tablets.reduce((sum, t) => sum + t.n, 0);
    assert.ok(n === 3 || n === 4, `${s.name}: ${n} tablets`);
    for (const t of s.tablets) {
      assert.ok(tablets.some((x) => x.id === t.tablet), `${s.name}: ${t.tablet}`);
      assert.ok(t.unique || t.want.length, `${s.name}: a tablet with no mods`);
      assert.strictEqual(t.want.length, (t.mods || []).length, `${s.name}: a mod its tablet can't roll, or a group with two mods`);
      for (const id of t.want) assert.notStrictEqual(byId.get(id).rating, 'bad', `${s.name}: ${id}`);
    }
    if (s.master) assert.ok(strategies.masters[s.master.name], `${s.name}: ${s.master.name}`);
    assert.ok(s.src.length);
    for (const i of s.src) assert.match(strategies.sources[i].url, /^https:\/\//, `${s.name}: source ${i}`);
  }
  for (const n of strategies.notes) assert.ok(strategies.sources[n.src]);
});

test('the app opens every strategy source link', () => {
  const main = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'src', 'main', 'main.js'), 'utf8');
  const allowed = new RegExp(/&& \/(\(\^\|.+\)\$)\/\.test\(u\.hostname\)/.exec(main)[1]);
  for (const s of tabletView().strategies.sources) assert.ok(allowed.test(new URL(s.url).hostname), s.url);
});

test('a roll range: the number search finds min to max of its own mod and nothing outside', () => {
  const { numberPiece } = require('../src/core/poe2/tablet-regex2');
  const { mods } = tabletView();
  const line = (m, v) => m.text.replace('#', String(v)).replace(/#/g, '1').toLowerCase();
  for (const m of mods.filter((x) => x.range && x.range[1] - x.range[0] >= 2)) {
    const [lo, hi] = m.range;
    const a = lo + 1; const b = hi - 1;
    const re = new RegExp(numberPiece(m, a, b), 'i');
    for (let v = lo; v <= hi; v++) assert.strictEqual(re.test(line(m, v)), v >= a && v <= b, `${m.text} at ${v}: ${re}`);
    // a max alone: from the lowest roll up to it
    const top = new RegExp(numberPiece(m, null, b), 'i');
    assert.ok(top.test(line(m, lo)) && !top.test(line(m, hi)), `${m.text} up to ${b}: ${top}`);
  }
});

test('the trade search takes min and max', () => {
  const { mods } = tabletView();
  const eff = mods.find((m) => m.group === 'MapMonsterEffectiveness');
  const stats = { result: [{ id: 'explicit', entries: [{ id: 'explicit.stat_eff', text: eff.text, type: 'explicit' }] }] };
  const { tabletTradeQuery } = require('../src/core/poe2/tablet-regex2');
  const { query } = tabletTradeQuery({ want: [eff.id], min: { [eff.id]: 11 }, max: { [eff.id]: 13 } }, stats);
  assert.deepStrictEqual(query.query.stats[1].filters[0].value, { min: 11, max: 13 });
});
