'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { waystoneView, buildWaystoneRegex, tierPiece, STATIC_TEXT } = require('../src/core/poe2/waystone-regex2');
const { itemTypes, gearView, buildGearRegex, NOISE } = require('../src/core/poe2/items-regex2');
const WAYSTONE_MODS = require('../src/core/poe2/waystone-mods2.json');

// the stash search: every quoted term must match some line of the item, "!" one must match none, case-insensitive
function stashMatch(regex, text) {
  const lines = text.toLowerCase().split('\n');
  const terms = regex.match(/"[^"]*"|\S+/g) || [];
  return terms.every((t) => {
    let s = t.replace(/^"|"$/g, '');
    const not = s.startsWith('!');
    if (not) s = s.slice(1);
    const re = new RegExp(s, 'i');
    const hit = lines.some((l) => re.test(l));
    return not ? !hit : hit;
  });
}
const rolled = (line) => line.toLowerCase().replace(/#/g, '23');

// ---------- waystones ----------
test('every waystone mod has a piece that finds only its own lines', () => {
  const { mods } = waystoneView();
  const bonus = WAYSTONE_MODS.flatMap((m) => m.bonus.map(rolled));
  for (const m of mods) {
    assert.ok(m.piece, `no piece for ${m.lines.join(' / ')}`);
    const re = new RegExp(m.piece);
    assert.ok(m.lines.some((l) => re.test(rolled(l))), `"${m.piece}" misses its own mod ${m.lines[0]}`);
    for (const o of mods) if (o !== m) assert.ok(!o.lines.some((l) => re.test(rolled(l))) || m.lines.every((l) => o.lines.includes(l)), `"${m.piece}" for "${m.lines[0]}" also finds "${o.lines[0]}"`);
    for (const l of [...bonus, ...STATIC_TEXT.map(rolled)]) assert.ok(!re.test(l), `"${m.piece}" is in "${l}"`);
    for (const o of mods) if (o.name) assert.ok(!re.test(o.name.toLowerCase()), `"${m.piece}" is in the name ${o.name}`);
  }
});

test('waystone search on a real waystone: skips, wants, numbers, tier, rarity, corrupted', () => {
  // the copy with Ctrl+Alt+C adds { Prefix Modifier … (Tier: 1) } lines; the stash search sees the plain text
  const ws = fs.readFileSync(path.join(__dirname, 'fixtures', 'poe2', 'waystone.txt'), 'utf8').replace(/^\{.*\}$/gm, '');
  const { mods } = waystoneView();
  const id = (re) => mods.find((m) => re.test(m.lines.join(' / '))).id;
  const fire = id(/Extra Fire/); const cold = id(/Extra Cold/); const evasive = id(/are Evasive/); const curse = id(/Temporal Chains/);
  assert.ok(stashMatch(buildWaystoneRegex({ want: [fire] }).regex, ws), 'it has the fire mod');
  assert.ok(!stashMatch(buildWaystoneRegex({ want: [cold] }).regex, ws), 'no cold mod');
  assert.ok(stashMatch(buildWaystoneRegex({ want: [cold, evasive] }).regex, ws), 'any one');
  assert.ok(!stashMatch(buildWaystoneRegex({ want: [cold, evasive], wantAll: true }).regex, ws), 'every one');
  assert.ok(!stashMatch(buildWaystoneRegex({ avoid: [fire] }).regex, ws), 'skipped for its fire mod');
  assert.ok(stashMatch(buildWaystoneRegex({ avoid: [curse] }).regex, ws), 'no curse on it');
  assert.ok(stashMatch(buildWaystoneRegex({ numbers: { rarity: 26, pack: 20, drop: 100, effectiveness: 40 } }).regex, ws));
  assert.ok(!stashMatch(buildWaystoneRegex({ numbers: { rarity: 27 } }).regex, ws));
  assert.ok(stashMatch(buildWaystoneRegex({ numbers: { rarity: 90, pack: 22 }, numbersAny: true }).regex, ws));
  assert.ok(stashMatch(buildWaystoneRegex({ tierMin: 15 }).regex, ws) && stashMatch(buildWaystoneRegex({ tierMin: 14, tierMax: 15 }).regex, ws));
  assert.ok(!stashMatch(buildWaystoneRegex({ tierMin: 16 }).regex, ws) && !stashMatch(buildWaystoneRegex({ tierMax: 14 }).regex, ws));
  assert.ok(stashMatch(buildWaystoneRegex({ rarity: { rare: 'want' }, corrupted: 'want' }).regex, ws));
  assert.ok(!stashMatch(buildWaystoneRegex({ rarity: { rare: 'avoid' } }).regex, ws) && !stashMatch(buildWaystoneRegex({ corrupted: 'avoid' }).regex, ws));
});

test('waystone tiers as a regex, also from a header line', () => {
  assert.strictEqual(tierPiece(1, 16), null);
  const re = new RegExp(tierPiece(10, 16));
  for (let t = 1; t <= 16; t++) {
    assert.strictEqual(re.test(`waystone (tier ${t})`), t >= 10, `tier ${t}`);
    assert.strictEqual(re.test(`waystone tier: ${t}`), t >= 10, `tier: ${t}`);
  }
});

test('waystone search: the notes say when it is too long or cannot match', () => {
  const { mods } = waystoneView();
  const long = buildWaystoneRegex({ avoid: mods.map((m) => m.id) });
  assert.ok(long.length > 250 && /characters/.test(long.notes[0]));
  assert.ok(buildWaystoneRegex({ want: [mods[0].id], unidentified: 'want' }).notes.some((n) => /Unidentified/.test(n)));
});

// ---------- gear ----------
test('every PoE2 item type lists mods, and every mod piece finds its own line and no other mod of that type', () => {
  for (const t of itemTypes()) {
    for (const v of t.variants || [{ id: null }]) {
      const view = gearView({ type: t.id, variant: v.id });
      assert.ok(view && view.families.length > 5, `${t.id} ${v.id}: no mods`);
      const lines = view.families.flatMap((f) => f.tiers.map((x) => ({ f, line: x.text.split(' / ')[0].replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, '$2').toLowerCase() })));
      for (const f of view.families) {
        const { parts } = buildGearRegex({ type: t.id, variant: v.id, picks: { [f.key]: 0 } });
        const re = new RegExp(parts[0].text, 'i');
        assert.ok(lines.some((x) => x.f === f && re.test(x.line)), `${t.id}: "${parts[0].text}" misses ${f.text[0]}`);
        const other = lines.find((x) => x.f !== f && x.f.text[0] !== f.text[0] && !x.f.text.includes(f.text[0]) && re.test(x.line));
        assert.ok(!other, `${t.id}: "${parts[0].text}" for "${f.text[0]}" also finds "${other?.line}"`);
        for (const n of NOISE) assert.ok(!re.test(rolled(n)), `${t.id}: "${parts[0].text}" is in "${n}"`);
      }
    }
  }
});

test('a tier: the piece asks for the number of that tier or more', () => {
  const view = gearView({ type: 'Boots', variant: 'int_armour', ilvl: 82 });
  const ms = view.families.find((f) => f.text[0] === '#% increased Movement Speed');
  const t2 = ms.tiers.find((t) => t.tier === 2);
  const min = Number(/\((\d+)-/.exec(t2.text)?.[1] ?? /(\d+)%/.exec(t2.text)[1]);
  const r = buildGearRegex({ type: 'Boots', variant: 'int_armour', ilvl: 82, picks: { [ms.key]: 2 } });
  const re = new RegExp(r.parts[0].text, 'i');
  assert.ok(re.test(`${min}% increased movement speed`) && re.test(`${min + 5}% increased movement speed`));
  assert.ok(!re.test(`${min - 1}% increased movement speed`));
  assert.match(r.parts[0].label, /\(T2\+\)/);
});

test('gear search on real items: any one, every one, a prefix and a suffix, rarity', () => {
  const boots = fs.readFileSync(path.join(__dirname, 'fixtures', 'poe2', 'boots.txt'), 'utf8').replace(/^\{.*\}$/gm, '');
  const view = gearView({ type: 'Boots', variant: 'int_armour', ilvl: 82 });
  const key = (txt) => view.families.find((f) => f.text[0] === txt && !f.desecrated).key;
  const ms = key('#% increased Movement Speed'); const fire = key('+#% to Fire Resistance'); const cold = key('+#% to Cold Resistance'); const life = key('+# to maximum Life');
  const o = { type: 'Boots', variant: 'int_armour', ilvl: 82 };
  assert.ok(stashMatch(buildGearRegex({ ...o, picks: { [ms]: 0, [fire]: 0 }, mode: 'all' }).regex, boots));
  assert.ok(!stashMatch(buildGearRegex({ ...o, picks: { [ms]: 0, [cold]: 0 }, mode: 'all' }).regex, boots));
  assert.ok(stashMatch(buildGearRegex({ ...o, picks: { [life]: 0, [cold]: 0, [fire]: 0 } }).regex, boots));
  assert.ok(stashMatch(buildGearRegex({ ...o, picks: { [ms]: 0, [life]: 0, [fire]: 0, [cold]: 0 }, mode: 'ps' }).regex, boots));
  assert.ok(!stashMatch(buildGearRegex({ ...o, picks: { [life]: 0, [fire]: 0 }, mode: 'ps' }).regex, boots));
  assert.ok(stashMatch(buildGearRegex({ ...o, picks: { [fire]: 0 }, rarity: 'rare' }).regex, boots));
  assert.ok(!stashMatch(buildGearRegex({ ...o, picks: { [fire]: 0 }, rarity: 'magic' }).regex, boots));
  // the item level hides tiers it can't roll
  const low = gearView({ ...o, ilvl: 20 }).families.find((f) => f.key === ms);
  assert.ok(low.tiers.length < view.families.find((f) => f.key === ms).tiers.length);
});

test('gear search: decimals match any number, and notes for too many prefixes', () => {
  const belt = gearView({ type: 'Belt' }).families.find((f) => /charges per Second/i.test(f.text[0]));
  if (belt) assert.ok(new RegExp(buildGearRegex({ type: 'Belt', picks: { [belt.key]: 0 } }).parts[0].text, 'i').test('flasks gain 0.17 charges per second'));
  const pre = gearView({ type: 'Ring' }).families.filter((f) => f.aff === 'prefix' && !f.desecrated).slice(0, 4);
  const r = buildGearRegex({ type: 'Ring', picks: Object.fromEntries(pre.map((f) => [f.key, 0])), mode: 'all' });
  assert.ok(r.notes.some((n) => /3 prefixes/.test(n)));
  assert.deepStrictEqual(buildGearRegex({}).notes, ['Pick an item type first.']);
});
