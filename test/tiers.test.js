'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('./fixtures');
const { parse, serialize } = require('../src/core/filter/parser');
const { explain } = require('../src/core/filter/matcher');
const { parseItem } = require('../src/core/item-parser');
const T = require('../src/core/filter/tiers');

const card = (name) => `Item Class: Divination Cards\nRarity: Divination Card\n${name}\n--------\nStack Size: 1/8`;
const cur = (name) => `Item Class: Stackable Currency\nRarity: Currency\n${name}\n--------\nStack Size: 1/20`;

test('reads NeverSink tiers with bases and styles', () => {
  const types = T.extractTiers(parse(F.nsFilter));
  assert.deepEqual(types.map((t) => t.type), ['currency', 'divination', 'uniques']);
  const c = types[0];
  assert.deepEqual(c.tiers.map((t) => t.tier), ['t1', 't2', 't4', 't6']);
  assert.deepEqual(c.tiers[0].bases, ['Divine Orb', 'Mirror of Kalandra', 'Mirror Shard']);
  assert.equal(c.tiers[0].style.sound.id, 6);
  assert.deepEqual(c.tiers[0].style.icon, { size: 0, color: 'Red', shape: 'Star' });
  assert.equal(c.tiers[3].action, 'Hide');
  const restex = types[1].tiers.find((t) => t.tier === 'restex');
  assert.equal(restex.hasBaseList, false, 'catch-all tiers are not move targets');
  assert.equal(types[1].tiers[0].style.customSound, '1maybevaluable.mp3');
});

test('empty patch reproduces the filter byte for byte', () => {
  assert.equal(T.applyTierPatch(F.nsFilter, {}), F.nsFilter);
});

test('moving a base between tiers changes what the game does with it', () => {
  let p = T.withMove({}, 'currency', 'Chaos Orb', 't1');
  const out = T.applyTierPatch(F.nsFilter, p);
  const r = explain(parse(out), parseItem(cur('Chaos Orb')));
  assert.match(r.comment, /\$tier->t1/);
  // and it's gone from t4
  const t4 = T.extractTiers(parse(out))[0].tiers.find((t) => t.tier === 't4');
  assert.ok(!t4.bases.includes('Chaos Orb'));
  // Hide tier -> show tier
  p = T.withMove(p, 'currency', 'Portal Scroll', 't4');
  const r2 = explain(parse(T.applyTierPatch(F.nsFilter, p)), parseItem(cur('Portal Scroll')));
  assert.equal(r2.action, 'Show');
});

test('hiding a base inserts a scoped hide block before its old tier', () => {
  const p = T.withMove({}, 'divination', 'Rain of Chaos', T.HIDE);
  const out = T.applyTierPatch(F.nsFilter, p);
  assert.equal(explain(parse(out), parseItem(card('Rain of Chaos'))).action, 'Hide');
  assert.equal(explain(parse(out), parseItem(card('The Carrion Crow'))).action, 'Show', 'other cards in the tier unaffected');
  // the hide block keeps the tier's other conditions (Class), so it can't hide unrelated items
  assert.match(out, /Hide # \$type->divination \$tier->poehelper-hidden.*\n\tClass == "Divination Cards"\n\tBaseType == "Rain of Chaos"/);
  // and shows up as a tier in the view
  const v = T.tierView(F.nsFilter, p);
  const hidden = v.types[1].tiers.find((t) => t.tier === T.HIDDEN_TIER);
  assert.deepEqual(hidden.bases, ['Rain of Chaos']);
  assert.equal(v.moved['divination\tRain of Chaos'], 't5');
});

test('moving the last base out of a tier never leaves an empty BaseType line', () => {
  let p = T.withMove({}, 'currency', 'Exalted Orb', 't1');
  p = T.withMove(p, 'currency', 'Orb of Annulment', 't1');
  const out = T.applyTierPatch(F.nsFilter, p);
  assert.doesNotMatch(out, /BaseType ==\s*$/m);
  assert.equal(explain(parse(out), parseItem(cur('Exalted Orb'))).comment.includes('t1'), true);
});

test('restyling a tier replaces only style lines, keeps conditions and Continue', () => {
  const style = { fontSize: 42, text: [10, 20, 30, 255], background: [200, 0, 200, 255], customSound: 'poehelper-sounds/chime.mp3', beam: { color: 'Purple' }, icon: { size: 1, color: 'Purple', shape: 'Moon' } };
  const p = T.withStyle({}, 'currency|t2', style);
  const out = T.applyTierPatch(F.nsFilter, p);
  const t2 = T.extractTiers(parse(out))[0].tiers.find((t) => t.tier === 't2');
  assert.deepEqual(t2.style.text, [10, 20, 30, 255]);
  assert.equal(t2.style.customSound, 'poehelper-sounds/chime.mp3');
  assert.equal(t2.style.sound, undefined, 'old PlayAlertSound removed');
  assert.equal(t2.style.border, undefined, 'border removed when not set');
  assert.deepEqual(t2.bases, ['Exalted Orb', 'Orb of Annulment']);
  assert.equal(serialize(parse(out)), out);
  // other tiers untouched
  assert.equal(T.extractTiers(parse(out))[0].tiers[0].style.sound.id, 6);
});

test('themes carry styles between filters by type|tier', () => {
  const v = T.tierView(F.nsFilter, T.withStyle({}, 'uniques|t1', { fontSize: 40, text: [1, 2, 3, 255] }));
  const theme = T.themeFromView(v);
  assert.deepEqual(theme['uniques|t1'].text, [1, 2, 3, 255]);
  assert.ok(theme['currency|t1']);
  assert.deepEqual(T.locateBase(v.types, 'Vaal Regalia'), { type: 'uniques', tier: 't1', key: 'uniques|t1' });
});

// ---- lessons from a real FilterBlade "Uber Plus Strict" online filter ----
const fs = require('fs');
const os = require('os');
const path = require('path');
const { listFilters, helperPathFor, FilterManager } = require('../src/core/filter/manager');
const { JsonStore } = require('../src/core/cache');

const ONLINE_HEAD = '#Online Item Filter\n#name:3.29 Leg Start\n#version:3.29.3\n#realm:pc\n';
const realish = ONLINE_HEAD + [
  '#===================',
  'Show # %D8 $type->gear->memorystrand $tier->strandedveiled',
  '\tMemoryStrands >= 60',
  '\tHasExplicitMod "Veiled"',
  '\tSetFontSize 40',
  '',
  'Show # %D3 $type->currency $tier->t1exalted',
  '\tClass == "Stackable Currency"',
  '\tBaseType == "Divine Orb" "Mirror of Kalandra"',
  '\tSetFontSize 45',
  '',
  'Show # $type->divination $tier->excustomstack',
  '\tStackSize >= 3',
  '\tClass == "Divination Cards"',
  '\tBaseType == "The Fortunate"',
  '',
  'Show # $type->uniques $tier->foulborn',
  '\tFoulborn True',
  '\tRarity Unique',
  '',
  'Show # $type->uniques $tier->3xabyss',
  '\tSockets >= AAA',
  '\tRarity Unique',
  '\tBaseType == "Carnal Armour"',
  '',
  'Show # $type->uniques $tier->t1',
  '\tRarity Unique',
  '\tBaseType == "Glorious Plate"',
  '',
].join('\r\n') + '\r\n';

test('mixed LF/CRLF online filters round-trip exactly, edits keep each line ending', () => {
  assert.equal(serialize(parse(realish)), realish);
  assert.equal(T.applyTierPatch(realish, {}), realish);
  const out = T.applyTierPatch(realish, T.withMove({}, 'currency', 'Divine Orb', T.HIDE));
  const lines = out.split('\n');
  assert.equal(lines.slice(0, 4).every((l) => !l.endsWith('\r')), true, 'header stays LF');
  assert.equal(lines.slice(4, -1).every((l) => l.endsWith('\r')), true, 'body stays CRLF, including inserted lines');
});

test('rare properties the clipboard lacks are assumed absent, not present', () => {
  const doc = parse(realish);
  const divine = explain(doc, parseItem(cur('Divine Orb')));
  assert.match(divine.comment, /t1exalted/, 'memory strand block must not catch currency');
  const kaom = explain(doc, parseItem(F.unique));
  assert.match(kaom.comment, /\$tier->t1/, 'Foulborn/abyss blocks must not catch a normal unique');
  const fortunate3 = explain(doc, parseItem(card('The Fortunate').replace('1/8', '3/8')));
  assert.match(fortunate3.comment, /excustomstack/);
});

test('exception tiers are flagged special so bases never move into them', () => {
  const types = T.extractTiers(parse(realish));
  const div = types.find((t) => t.type === 'divination');
  assert.equal(div.tiers[0].special, true);
  const u = types.find((t) => t.type === 'uniques');
  assert.equal(u.tiers.find((t) => t.tier === 't1').special, false);
  assert.equal(u.tiers.find((t) => t.tier === '3xabyss').special, true);
});

test('finds FilterBlade-synced online filters and writes the copy next to local filters', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'poeh-online-'));
  fs.mkdirSync(path.join(dir, 'OnlineFilters'));
  fs.writeFileSync(path.join(dir, 'OnlineFilters', 'go8d2vcE'), realish);
  fs.writeFileSync(path.join(dir, 'Local.filter'), F.nsFilter);
  const files = listFilters(dir);
  const online = files.find((f) => f.online);
  assert.equal(online.display, '3.29 Leg Start (synced from FilterBlade)');
  assert.equal(online.name, 'OnlineFilters/go8d2vcE');
  assert.equal(helperPathFor(online.path), path.join(dir, '3.29 Leg Start (helper).filter'));
  const store = new JsonStore(path.join(dir, 's.json'), {});
  store.patch({ filterDir: dir, baseFilter: online.name, tierPatch: T.withMove({}, 'currency', 'Mirror of Kalandra', T.HIDE) });
  const target = new FilterManager({ store }).write();
  const out = fs.readFileSync(target, 'utf8');
  assert.doesNotMatch(out, /^#Online Item Filter/m, 'online metadata stripped from the local copy');
  assert.match(out, /\$tier->poehelper-hidden/);
  assert.equal(fs.readFileSync(path.join(dir, 'OnlineFilters', 'go8d2vcE'), 'utf8'), realish, 'online file untouched');
});

const TP = require('../src/core/filter/tier-prices');
test('tier prices: flags items whose current price belongs to another tier', () => {
  const view = { type: 'fragments->scarabs', tiers: [
    { key: 's|t1', tier: 't1', action: 'Show', hasBaseList: true, special: false, generated: false, bases: ['A', 'B', 'Crashed'] },
    { key: 's|t3stackedex', tier: 't3stackedex', action: 'Show', hasBaseList: true, special: true, generated: false, bases: ['A', 'Cheap1'] },
    { key: 's|t4', tier: 't4', action: 'Show', hasBaseList: true, special: false, generated: false, bases: ['M1', 'M2'] },
    { key: 's|t5', tier: 't5', action: 'Hide', hasBaseList: true, special: false, generated: false, bases: ['Cheap1', 'Cheap2', 'Spiked'] },
  ] };
  const lines = [['A', 60], ['B', 40], ['Crashed', 0.5], ['M1', 5], ['M2', 7], ['Cheap1', 0.3], ['Cheap2', 0.5], ['Spiked', 45]].map(([name, chaos]) => ({ name, chaos, listingCount: 50 }));
  const idx = TP.priceIndex('fragments->scarabs', { Scarab: lines });
  const r = TP.analyse(view, idx);
  assert.equal(r.tiers['s|t1'].median, 40);
  assert.equal(r.tiers['s|t3stackedex'].median, null, 'special tiers are not used as yardsticks');
  const byBase = Object.fromEntries(r.suggestions.map((x) => [x.base, x]));
  assert.equal(byBase.Spiked.to, 't1');
  assert.equal(byBase.Spiked.direction, 'up');
  assert.equal(byBase.Crashed.to, 't5');
  assert.equal(byBase.A, undefined, 'items priced like their tier are left alone');
  assert.deepEqual(TP.categoriesForType('fragments->scarabs'), ['Scarab', 'AllflameEmber']);
  assert.deepEqual(TP.categoriesForType('decorators->rareeg'), []);
});

test('tier prices: uniques are priced by base, cheapest unique decides', () => {
  const idx = TP.priceIndex('uniques', { UniqueArmour: [{ name: 'X', baseType: 'Simple Robe', chaos: 300 }, { name: 'Y', baseType: 'Simple Robe', chaos: 1 }, { name: 'Z', baseType: 'Simple Robe', chaos: 900, links: 6 }] });
  assert.deepEqual([idx.get('simple robe').chaos, idx.get('simple robe').max], [1, 300]);
});

test('auto-tier plan: suggested floors, user floors, hysteresis, few listings, never into special/new tiers', () => {
  const view = { type: 'fragments->scarabs', tiers: [
    { key: 's|t1', tier: 't1', action: 'Show', hasBaseList: true, special: false, generated: false, bases: ['A', 'B', 'Crashed', 'Edge'] },
    { key: 's|tnew', tier: 'tnew', action: 'Hide', hasBaseList: true, special: false, generated: false, bases: ['NewThing'] },
    { key: 's|t3stackedex', tier: 't3stackedex', action: 'Show', hasBaseList: true, special: true, generated: false, bases: ['A'] },
    { key: 's|t4', tier: 't4', action: 'Show', hasBaseList: true, special: false, generated: false, bases: ['M1', 'M2'] },
    { key: 's|t5', tier: 't5', action: 'Hide', hasBaseList: true, special: false, generated: false, bases: ['Cheap1', 'Cheap2', 'Cheap3', 'Cheap4', 'Spiked', 'Thin'] },
  ] };
  const L = (name, chaos, listingCount = 50) => ({ name, chaos, listingCount });
  const lines = [L('A', 60), L('B', 40), L('Crashed', 0.5), L('Edge', 2.5), L('NewThing', 90), L('M1', 5), L('M2', 7), L('Cheap1', 0.3), L('Cheap2', 0.5), L('Cheap3', 0.4), L('Cheap4', 0.6), L('Spiked', 45), L('Thin', 80, 2), L('Unlisted', 30)];
  const idx = TP.priceIndex('fragments->scarabs', { Scarab: lines });
  const plan = TP.autoTierPlan(view, idx, {});
  assert.deepEqual(plan.tiers.map((t) => t.tier), ['t1', 't4', 't5'], 'special and "new" tiers are not targets');
  assert.deepEqual(plan.tiers[0].examples.map((x) => x.name), ['A', 'B', 'Edge', 'Crashed'], 'examples: the tier\'s priciest items first');
  assert.equal(plan.tiers[0].min, Math.round(Math.sqrt(21.25 * 6) * 100) / 100, 'halfway between typical t1 (21.25c) and t4 (6c)');
  const m = Object.fromEntries(plan.moves.map((x) => [x.base, x.to]));
  assert.equal(m.Spiked, undefined, 'hidden by the filter: stays hidden, whatever its price');
  assert.equal(m.Crashed, 't5');
  assert.equal(m.NewThing, undefined, 'items in the "new" tier are left to the user');
  assert.equal(m.Thin, undefined, 'few listings: skipped');
  assert.equal(plan.skipped.fewListings, 1);
  assert.equal(m.Edge, 't4', '2.5c is far below the t1 floor, and inside t4');
  // user floors override suggestions
  const strict = TP.autoTierPlan(view, idx, { thresholds: { t1: 50 }, margin: 1 });
  const s2 = Object.fromEntries(strict.moves.map((x) => [x.base, x.to]));
  assert.equal(s2.B, 't4', 'B (40c) falls below a 50c floor');
  assert.equal(strict.tiers[0].custom, true);
  // optional: tier items the filter doesn't list yet
  const withNew = TP.autoTierPlan(view, idx, { includeNew: true });
  assert.equal(withNew.moves.find((x) => x.base === 'Unlisted').to, 't1');
});

test('auto-tier skips hidden-to-hidden moves and single-item tiers', () => {
  const view = { type: 'currency', tiers: [
    { key: 'c|t1', tier: 't1', action: 'Show', hasBaseList: true, special: false, generated: false, bases: ['Div', 'Mir'] },
    { key: 'c|t4', tier: 't4', action: 'Show', hasBaseList: true, special: false, generated: false, bases: ['Chaos', 'Alch'] },
    { key: 'c|t6', tier: 't6', action: 'Hide', hasBaseList: true, special: false, generated: false, bases: ['Bauble', 'Chrome', 'Blessed'] },
    { key: 'c|t8', tier: 't8', action: 'Hide', hasBaseList: true, special: false, generated: false, bases: ['Trans', 'Aug'] },
    { key: 'c|twisdom', tier: 'twisdom', action: 'Hide', hasBaseList: true, special: false, generated: false, bases: ['Wisdom'] },
  ] };
  const L = (name, chaos) => ({ name, chaos, listingCount: 100 });
  const idx = TP.priceIndex('currency', { Currency: [L('Div', 200), L('Mir', 9000), L('Chaos', 1), L('Alch', 0.8), L('Bauble', 0.1), L('Chrome', 0.12), L('Blessed', 0.001), L('Trans', 0.005), L('Aug', 0.004), L('Wisdom', 0.0001)] });
  const plan = TP.autoTierPlan(view, idx, {});
  assert.ok(!plan.tiers.some((t) => t.tier === 'twisdom'), 'single-item tier is not a price band');
  assert.equal(plan.moves.find((m) => m.base === 'Blessed'), undefined, 'hidden t6 -> hidden t8 is skipped');
  assert.equal(plan.moves.find((m) => m.base === 'Wisdom'), undefined);
});

test('auto-tier: "always show" items move with their price but never below the lowest shown tier', () => {
  const view = { type: 'currency', tiers: [
    { key: 'c|t1', tier: 't1', action: 'Show', hasBaseList: true, special: false, generated: false, bases: ['Div', 'Mir'] },
    { key: 'c|t4', tier: 't4', action: 'Show', hasBaseList: true, special: false, generated: false, bases: ['Chaos', 'Alch', 'Fallen'] },
    { key: 'c|t6', tier: 't6', action: 'Hide', hasBaseList: true, special: false, generated: false, bases: ['Bauble', 'Chrome', 'Kept'] },
  ] };
  const L = (name, chaos) => ({ name, chaos, listingCount: 100 });
  const idx = TP.priceIndex('currency', { Currency: [L('Div', 200), L('Mir', 9000), L('Chaos', 1), L('Alch', 0.8), L('Fallen', 0.01), L('Bauble', 0.1), L('Chrome', 0.12), L('Kept', 0.1)] });
  const plan = (keep) => Object.fromEntries(TP.autoTierPlan(view, idx, { rest: 'hide', alwaysShow: new Set(keep) }).moves.map((x) => [x.base, x.to]));
  assert.ok(plan([]).Fallen, 'a cheap item is hidden');
  assert.equal(plan(['Fallen']).Fallen, undefined, 'kept: the lowest shown tier is as low as it goes (it is there already)');
  assert.equal(plan(['Kept']).Kept, 't4', 'kept and hidden now: back to the lowest shown tier');
  assert.equal(plan(['Mir']).Mir, undefined, 'still moves up and down within the shown tiers (Mir stays in t1)');
});

const D = require('../src/core/filter/designer');
test('designer: tier levels, presets keep Tier 1 white with FilterBlade Divine sound, apply to every category', () => {
  assert.equal(D.tierLevel('t1exalted'), 1);
  assert.equal(D.tierLevel('t3boss'), 3);
  assert.equal(D.tierLevel('t4c'), 4);
  assert.equal(D.tierLevel('t12'), null);
  assert.equal(D.tierLevel('restex'), null);
  assert.equal(D.tierLevel('tnew'), null);
  for (const p of D.PRESETS) {
    const t1 = p.levels[1];
    assert.deepEqual(t1.background, [255, 255, 255, 255], `${p.name}: Tier 1 background is white`);
    assert.deepEqual(t1.sound, { id: 6, volume: 300 }, `${p.name}: Tier 1 plays game sound 6`);
    assert.equal(t1.beam.color, 'White');
  }
  // the lock repairs a design that drifted
  const locked = D.lockTier1({ 1: { text: [10, 20, 30, 255], background: [0, 0, 0, 255], sound: { id: 3 } }, 2: { fontSize: 40 } });
  assert.deepEqual(locked[1].background, [255, 255, 255, 255]);
  assert.deepEqual(locked[1].text, [10, 20, 30, 255], 'text colour kept');
  assert.deepEqual(locked[1].border, [10, 20, 30, 255], 'the border follows the text colour');
  assert.deepEqual(locked[1].sound, D.TIER1_SOUND);
  assert.equal(locked[2].fontSize, 40);

  const view = T.tierView(F.nsFilter, {});
  const { patch, count } = D.applyDesign(view, {}, D.PRESETS[1].levels);
  // currency t1,t2,t4,t6 + divination t1,t5 + uniques t1,t3 = 8 levelled tiers (restex skipped)
  assert.equal(count, 8);
  const out = T.applyTierPatch(F.nsFilter, patch);
  const cur = T.extractTiers(parse(out))[0].tiers;
  assert.deepEqual(cur[0].style.background, [255, 255, 255, 255]);
  assert.equal(cur[0].style.sound.id, 6);
  assert.deepEqual(cur[1].style.background, [112, 52, 180, 255]);
  // scoped to one category
  const only = D.applyDesign(view, {}, D.PRESETS[0].levels, { groups: ['divination'] });
  assert.equal(only.count, 2);
});

test('hide or show a whole tier; switches survive other edits; typed items move into a tier', () => {
  const card = (n) => `Item Class: Divination Cards\nRarity: Divination Card\n${n}\n--------\nStack Size: 1/8`;
  const cur = (n) => `Item Class: Stackable Currency\nRarity: Currency\n${n}\n--------\nStack Size: 1/20`;
  // hide the divination Tier 1: no sound/beam/icon left, items hidden
  let p = T.withAction({}, 'divination|t1', 'Hide');
  let out = T.applyTierPatch(F.nsFilter, p);
  const apo = explain(parse(out), parseItem(card('The Apothecary')));
  assert.equal(apo.action, 'Hide');
  const block = out.split('\n\n').find((b) => b.includes('$type->divination $tier->t1'));
  assert.match(block, /^Hide /);
  assert.doesNotMatch(block, /CustomAlertSound|PlayEffect|MinimapIcon/);
  assert.match(block, /DisableDropSound/);
  // show a tier the filter hides
  p = T.withAction(p, 'currency|t6', 'Show');
  out = T.applyTierPatch(F.nsFilter, p);
  assert.equal(explain(parse(out), parseItem(cur('Portal Scroll'))).action, 'Show');
  // other edits keep the switches
  p = T.withStyle(p, 'currency|t2', { fontSize: 40, text: [1, 1, 1, 255] });
  p = T.withMove(p, 'currency', 'Chaos Orb', 't1');
  assert.deepEqual(p.actions, { 'divination|t1': 'Hide', 'currency|t6': 'Show' });
  const { patch: designed } = D.applyDesign(T.tierView(F.nsFilter, p), p, D.PRESETS[0].levels);
  assert.deepEqual(designed.actions, p.actions, 'applying a design keeps tier switches');
  // switching back removes the change
  assert.deepEqual(T.withAction(p, 'currency|t6', null).actions, { 'divination|t1': 'Hide' });
  // typed item the filter doesn't list yet goes into the tier
  out = T.applyTierPatch(F.nsFilter, T.withMove({}, 'currency', 'Vivid Crystallised Lifeforce', 't4'));
  assert.match(explain(parse(out), parseItem(cur('Vivid Crystallised Lifeforce'))).comment, /\$tier->t4/);
  // typed item that's in another tier leaves it
  out = T.applyTierPatch(F.nsFilter, T.withMove({}, 'currency', 'Exalted Orb', 't4'));
  const t2 = T.extractTiers(parse(out))[0].tiers.find((t) => t.tier === 't2');
  assert.ok(!t2.bases.includes('Exalted Orb'));
  assert.equal(serialize(parse(out)), out);
});

test('price colours: good / a bit off / wrong tier / no price', () => {
  const view = { type: 's', tiers: [
    { key: 's|t1', tier: 't1', action: 'Show', hasBaseList: true, special: false, generated: false, bases: ['A', 'B', 'C', 'D', 'Crashed'] },
    { key: 's|t5', tier: 't5', action: 'Hide', hasBaseList: true, special: false, generated: false, bases: ['X', 'Y', 'Spiked', 'Unknown'] },
    { key: 's|t3stackedex', tier: 't3stackedex', action: 'Show', hasBaseList: true, special: true, generated: false, bases: ['A'] },
  ] };
  const L = (name, chaos) => ({ name, chaos, listingCount: 50 });
  const idx = TP.priceIndex('s', { Scarab: [L('A', 50), L('B', 40), L('C', 100), L('D', 45), L('Crashed', 1), L('X', 0.3), L('Y', 0.4), L('Spiked', 60)] });
  const r = TP.analyse(view, idx);
  const f = (tier, b) => r.fit[`${tier}\t${b}`].level;
  assert.equal(f('t1', 'A'), 'good');
  assert.equal(f('t1', 'C'), 'warn', '100c in a ~50c tier is a bit off');
  assert.equal(f('t1', 'Crashed'), 'bad');
  assert.equal(f('t5', 'Spiked'), 'bad');
  assert.equal(r.fit['t5\tSpiked'].dir, 'up');
  assert.equal(f('t5', 'Unknown'), 'none', 'no price');
  assert.equal(f('t3stackedex', 'A'), 'none', 'special tiers are not price bands');
  assert.equal(r.counts.bad, 2);
});

test('filter never gets a BaseType the game would reject', () => {
  const { nameChecker, cleanRule } = require('../src/core/filter/manager');
  const base = 'Show # $type->currency $tier->t1\n\tBaseType == "Gemcutter\'s Prism" "Divine Orb"\n\n#Show # $type->currency $tier->t9\n#\tBaseType == "Gemcutter\'s Mercy"\n';
  const c = nameChecker(base, ['Mirror of Kalandra']);
  const r = cleanRule({ action: 'Show', conditions: [{ keyword: 'BaseType', op: '==', values: ['Gemcutters Mercy', 'Fake Orb', 'Mirror of Kalandra'] }] }, c.fix);
  assert.deepEqual(r.conditions[0].values, ["Gemcutter's Mercy", 'Mirror of Kalandra']);
  assert.deepEqual([...c.dropped], ['Fake Orb']);
  assert.equal(cleanRule({ action: 'Show', conditions: [{ keyword: 'BaseType', values: ['Mageblood'] }] }, c.fix), null);
});

test('switched-off FilterBlade tiers round-trip and can be switched on', () => {
  const { parse, serialize } = require('../src/core/filter/parser');
  const T = require('../src/core/filter/tiers');
  const text = 'Show # $type->flasks $tier->t1\n\tBaseType == "Gold Flask"\n\n#Show # # $type->flasks $tier->t2\n#\tItemLevel >= 85\n#\tBaseType == "Quicksilver Flask"\n#\tSetFontSize 45\n\nHide # $type->hidelayer $tier->all\n\tClass == "Utility Flasks"\n';
  assert.equal(serialize(parse(text)), text);
  const v = T.tierView(text, {});
  const t2 = v.types.find((t) => t.type === 'flasks').tiers.find((t) => t.tier === 't2');
  assert.equal(t2.state, 'Off');
  const on = T.applyTierPatch(text, { actions: { 'flasks|t2': 'Show' } });
  assert.match(on, /^Show # # \$type->flasks \$tier->t2\n\tItemLevel >= 85\n/m);
  const off = T.applyTierPatch(text, { actions: { 'flasks|t1': 'Off' } });
  assert.match(off, /^#Show # \$type->flasks \$tier->t1\n#\tBaseType == "Gold Flask"/m);
});

test('auto-tier table: excluded tiers stay put, "anything less valuable" can be hidden', () => {
  const { autoTierPlan } = require('../src/core/filter/tier-prices');
  const view = { type: 'x', tiers: [
    { tier: 't1', key: 'x|t1', action: 'Show', hasBaseList: true, bases: ['A', 'B'], conditions: [] },
    { tier: 't2', key: 'x|t2', action: 'Show', hasBaseList: true, bases: ['C', 'D'], conditions: [] },
    { tier: 't3', key: 'x|t3', action: 'Show', hasBaseList: true, bases: ['E', 'F'], conditions: [] },
  ] };
  const idx = new Map(Object.entries({ a: 100, b: 90, c: 10, d: 0.5, e: 1, f: 1 }).map(([k, v]) => [k, { chaos: v, name: k.toUpperCase() }]));
  const base = autoTierPlan(view, idx, { thresholds: { t1: 50, t2: 5, t3: 0 }, margin: 1 });
  assert.ok(base.moves.some((m) => m.base === 'D' && m.to === 't3'));
  const excl = autoTierPlan(view, idx, { thresholds: { t1: 50, t3: 0 }, include: { t2: false }, margin: 1 });
  assert.ok(!excl.moves.some((m) => m.base === 'D'), 'items in an excluded tier stay');
  assert.ok(!excl.moves.some((m) => m.to === 't2'), 'excluded tier is never filled');
  assert.equal(excl.tiers.find((t) => t.tier === 't2').included, false);
  const hide = autoTierPlan(view, idx, { thresholds: { t1: 50, t2: 5, t3: 2 }, rest: 'hide', margin: 1 });
  assert.deepEqual(hide.moves.filter((m) => m.to === '__hide__').map((m) => m.base).sort(), ['D', 'E', 'F']);
});

test('a tier emptied by moves never writes its placeholder for the game to choke on', () => {
  const T = require('../src/core/filter/tiers');
  const text = 'Show # $type->fragments->stacked $tier->t3\n\tStackSize >= 3\n\tBaseType == "Divine Vessel"\n\tSetFontSize 40\n\nShow # $type->fragments->stacked $tier->t4\n\tBaseType == "Sacrifice at Dawn"\n\tSetFontSize 30\n';
  const cases = [
    { moves: { 'fragments->stacked\tDivine Vessel': 't4' } },
    { moves: { 'fragments->stacked\tDivine Vessel': 't4' }, actions: { 'fragments->stacked|t3': 'Show' } },
    { moves: { 'fragments->stacked\tDivine Vessel': '__hide__' }, actions: { 'fragments->stacked|t3': 'Hide' } },
  ];
  for (const patch of cases) {
    const out = T.applyTierPatch(text, patch);
    for (const line of out.split('\n')) if (!line.startsWith('#')) assert.ok(!line.includes('PoE Helper: moved'), line);
    const t3 = T.tierView(text, patch).types[0].tiers.find((t) => t.tier === 't3');
    assert.notEqual(t3.state, 'Off', 'emptied tier is not shown as switched off');
  }
});

test('your own tier: copies a look, sits above it, takes items, and can be deleted', () => {
  const T = require('../src/core/filter/tiers');
  const text = 'Show # $type->currency $tier->t1exalted\n\tClass == "Stackable Currency"\n\tBaseType == "Divine Orb" "Mirror of Kalandra"\n\tSetFontSize 45\n\nShow # $type->currency $tier->t2divine\n\tBaseType == "Chaos Orb"\n\tSetFontSize 40\n';
  let [p, tier] = T.withNewTier({}, { type: 'currency', name: 'Giga', copyFrom: 't1exalted' });
  assert.equal(tier, 'poehelper-giga');
  const empty = T.applyTierPatch(text, p);
  for (const l of empty.split('\n')) if (!l.startsWith('#')) assert.ok(!l.includes('PoE Helper: moved'));
  p = T.withMove(p, 'currency', 'Mirror of Kalandra', tier);
  const out = T.applyTierPatch(text, p);
  assert.ok(out.indexOf('$tier->poehelper-giga') < out.indexOf('$tier->t1exalted'), 'placed above Tier 1');
  assert.match(out, /poehelper-giga[^\n]*\n\tClass == "Stackable Currency"\n\tBaseType == "Mirror of Kalandra"\n\tSetFontSize 45/);
  const v = T.tierView(text, p).types[0].tiers;
  assert.equal(v[0].customName, 'Giga');
  assert.deepEqual(v[1].bases, ['Divine Orb']);
  const back = T.withoutNewTier(p, 'currency', tier);
  assert.equal(back.newTiers.length, 0);
  assert.equal(Object.keys(back.moves).length, 0);
});

test('My bases: one rule per base with item level range and rarities, never uniques', () => {
  const { myBaseRule } = require('../src/core/filter/manager');
  const r = myBaseRule({ id: 'b1', base: 'Goliath Greaves', ilvlMin: 82, ilvlMax: null, rarities: ['Rare', 'Normal'] });
  assert.equal(r.action, 'Show');
  assert.equal(r.label, 'My bases: Goliath Greaves ilvl 82+');
  assert.deepEqual(r.conditions[0], { keyword: 'Rarity', values: ['Normal', 'Rare'] });
  assert.deepEqual(r.conditions[1], { keyword: 'ItemLevel', op: '>=', values: ['82'] });
  assert.deepEqual(r.conditions.at(-1), { keyword: 'BaseType', op: '==', values: ['Goliath Greaves'] });
});

test('poe.ninja sparkline becomes a 7-day price history; doubling or halving is a big change', () => {
  const { trendOf, isBigChange } = require('../src/core/ninja');
  const t = trendOf({ totalChange: 100, data: [10, 20, 40, 60, 80, 90, 100] }, 20, 8 * 86400000);
  assert.equal(t.change, 100);
  assert.equal(t.old, 10);
  assert.equal(t.points.length, 8);
  assert.equal(t.points[0].chaos, 10);
  assert.equal(t.points.at(-1).chaos, 20);
  assert.equal(t.points.at(-1).ts, 8 * 86400000);
  assert.ok(isBigChange(t));
  assert.ok(!isBigChange(trendOf({ totalChange: 40, data: [40] }, 20)));
  assert.ok(isBigChange(trendOf({ totalChange: -60, data: [-60] }, 20)));
  assert.ok(!isBigChange(trendOf({ totalChange: 300, data: [300] }, 0.2)), 'cheap items are noise');
  const gaps = trendOf({ totalChange: -4.76, data: [0, -32.54, -32.54, -4.76, null, null, null] }, 93, 10 * 86400000);
  assert.equal(gaps.points.at(-1).ts, 10 * 86400000, 'the last value present is today');
  assert.equal(trendOf(null, 5), null);
});

test('hidden bases get Hide blocks for their fractured and synthesised copies when switched on', () => {
  const { hiddenBaseRules } = require('../src/core/filter/manager');
  const { HIDDEN_TIER } = require('../src/core/filter/tiers');
  const patch = { moves: { [`rings\tIron Ring`]: HIDDEN_TIER, [`rings\tGold Ring`]: 't1' } };
  assert.deepEqual(hiddenBaseRules('', patch), []);
  const rules = hiddenBaseRules('', patch, { fractured: true, synthesised: true });
  assert.equal(rules.length, 2);
  assert.equal(rules[0].action, 'Hide');
  const kw = (r, k) => r.conditions.find((c) => c.keyword === k);
  assert.deepEqual(kw(rules[0], 'FracturedItem').values, ['True']);
  assert.deepEqual(kw(rules[1], 'SynthesisedItem').values, ['True']);
  assert.deepEqual(kw(rules[0], 'BaseType').values, ['Iron Ring']);
  assert.ok(!kw(rules[0], 'Rarity').values.includes('Unique'));
});

test('a tier FilterBlade emptied can take items again, and stays out of the game while empty', () => {
  const T = require('../src/core/filter/tiers');
  const src = [
    '#Show # $type->currency->essence $tier->t1',
    '#\tClass == "Stackable Currency"',
    '#\tSetFontSize 45',
    '',
    'Show # $type->currency->essence $tier->t2',
    '\tClass == "Stackable Currency"',
    '\tBaseType == "Essence of Delirium" "Essence of Horror"',
    '\tSetFontSize 40',
    '',
  ].join('\n');
  const view = T.tierView(src, {});
  const t1 = view.types[0].tiers.find((x) => x.tier === 't1');
  assert.equal(t1.hasBaseList, true, 'Tier 1 takes items');
  assert.equal(t1.off, true, 'still Off in FilterBlade');
  assert.deepEqual(t1.bases, []);
  const out = T.applyTierPatch(src, { moves: { 'currency->essence\tEssence of Horror': 't1' }, actions: { 'currency->essence|t1': 'Show' } });
  assert.match(out, /Show # \$type->currency->essence \$tier->t1[^\n]*\n\tClass == "Stackable Currency"\n\tBaseType == "Essence of Horror"/);
  const empty = T.applyTierPatch(src, { actions: { 'currency->essence|t1': 'Show' } });
  assert.match(empty, /#Show # \$type->currency->essence \$tier->t1/, 'switched on but empty: still commented out, never catches everything');
});

test('a tier\'s item level, quality, rarity and bases can be changed, FilterBlade style', () => {
  const T = require('../src/core/filter/tiers');
  const src = [
    'Show # $type->endgametinctures $tier->t1',
    '\tClass == "Tinctures"',
    '\tQuality >= 26',
    '\tItemLevel >= 82',
    '\tRarity Normal Magic',
    '\tSetFontSize 45',
    '',
  ].join('\n');
  const t = T.tierView(src, {}).types[0].tiers[0];
  assert.equal(t.implied.length, 10, 'stands for every tincture');
  assert.deepEqual(t.numbers.ItemLevel, { op: '>=', value: 82 });
  assert.equal(t.numbers.AreaLevel, null);
  let p = T.withCondition({}, 'endgametinctures|t1', 'ItemLevel', { op: '>=', value: 84 });
  p = T.withCondition(p, 'endgametinctures|t1', 'Quality', 'any');
  p = T.withCondition(p, 'endgametinctures|t1', 'AreaLevel', { op: '>=', value: 68 });
  p = T.withCondition(p, 'endgametinctures|t1', 'Rarity', ['Magic']);
  p = T.withCondition(p, 'endgametinctures|t1', 'exclude', ['Oakbranch Tincture']);
  const out = T.applyTierPatch(src, p);
  assert.match(out, /ItemLevel >= 84/);
  assert.match(out, /AreaLevel >= 68/);
  assert.doesNotMatch(out, /Quality/);
  assert.match(out, /Rarity Magic\n/);
  assert.match(out, /BaseType == "Rosethorn Tincture"[^\n]*"Blood Sap Tincture" "Sporebloom Tincture"\n/);
  assert.doesNotMatch(out, /Oakbranch/);
  const back = T.tierView(src, p).types[0].tiers[0];
  assert.equal(back.bases.length, 9);
});

test('area level: campaign tiers change their upper bound, the lower one stays', () => {
  const T = require('../src/core/filter/tiers');
  const src = ['Show # $type->leveling->flasks->life $tier->t1', '\tAreaLevel >= 2', '\tAreaLevel <= 67', '\tClass == "Life Flasks"', '\tBaseType == "Small Life Flask"', '\tSetFontSize 40', ''].join('\n');
  const t = T.tierView(src, {}).types[0].tiers[0];
  assert.equal(t.campaign, true);
  assert.deepEqual(t.numbers.AreaLevel, { op: '<=', value: 67 });
  const out = T.applyTierPatch(src, T.withCondition({}, 'leveling->flasks->life|t1', 'AreaLevel', { op: '<=', value: 40 }));
  assert.match(out, /AreaLevel >= 2\n/);
  assert.match(out, /AreaLevel <= 40\n/);
  const end = T.tierView(['Show # $type->endgameflasks $tier->utility85', '\tAreaLevel >= 68', '\tItemLevel >= 85', '\tClass == "Utility Flasks"', '\tSetFontSize 40', ''].join('\n'), {}).types[0].tiers[0];
  assert.equal(end.campaign, false, 'an endgame tier has no area level slider');
});

test('stacked supplies fold into Small stacks, and their own blocks are commented out', () => {
  const T = require('../src/core/filter/tiers');
  const txt = [
    'Show # $type->currency->stackedsupplieshigh $tier->t3', '\tStackSize >= 3', '\tClass == "Stackable Currency"', '\tBaseType == "Orb of Transmutation"', '\tSetFontSize 40', '',
    'Show # $type->currency->stackedsupplieslow $tier->t3', '\tStackSize >= 3', '\tClass == "Stackable Currency"', '\tBaseType == "Orb of Augmentation"', '\tSetFontSize 40', '',
    'Show # $type->currency->stackedthree $tier->t5', '\tStackSize >= 3', '\tClass == "Stackable Currency"', '\tBaseType == "Orb of Alchemy"', '\tSetFontSize 40', '',
    'Show # $type->currency->stackedthree $tier->t6', '\tStackSize >= 3', '\tClass == "Stackable Currency"', '\tBaseType == "Armourer\'s Scrap"', '\tSetFontSize 40', '',
  ].join('\n');
  const out = T.applyTierPatch(txt, {});
  assert.match(out, /BaseType == "Armourer's Scrap" "Orb of Transmutation" "Orb of Augmentation"/);
  for (const l of out.split('\n').filter((x) => /stackedsupplies/.test(x))) assert.ok(l.startsWith('#'), 'the supply blocks are off: ' + l);
  assert.ok(!/^\s*BaseType == "PoE Helper/m.test(out), 'no placeholder base reaches the game');
});

test('unidentified item tier: rules per rank and the filter\'s own tier rules switched off', () => {
  const { unidTierRules, disableUnidTiers } = require('../src/core/filter/manager');
  const rules = unidTierRules({ 'Vaal Regalia': 'S', 'Titan Plate': 'B' }, { S: 2, B: 4 }, ['Vaal Regalia', 'Titan Plate', 'Iron Ring']);
  assert.equal(rules.length, 2);
  assert.deepEqual(rules[0].conditions.find((c) => c.keyword === 'BaseType').values, ['Vaal Regalia']);
  assert.equal(rules[1].conditions.find((c) => c.keyword === 'UnidentifiedItemTier').values[0], '4');
  const text = 'Show # $type->gear->tiered $tier->t5r1 !x\n\tUnidentifiedItemTier >= 5\n\tBaseType == "Vaal Regalia"\n\nShow # $type->gear->tiered $tier->strandedfractured\n\tFracturedItem True\n\nShow # $type->gear->tiered $tier->any3\n\tClass == "Boots"\n';
  const out = disableUnidTiers(text);
  assert.match(out, /^#Show # \$type->gear->tiered \$tier->t5r1/m);
  assert.match(out, /^#\tBaseType == "Vaal Regalia"/m);
  assert.match(out, /^Show # \$type->gear->tiered \$tier->strandedfractured/m);
  assert.match(out, /^#Show # \$type->gear->tiered \$tier->any3/m);
});

test('theme sounds: Tier 2 game sound 1, Tiers 3-6 sound 2, Tier 1 keeps FilterBlade\'s, own files stay', () => {
  const D = require('../src/core/filter/designer');
  assert.deepEqual(D.withLevelSound({ fontSize: 40, keepSound: true }, 2), { fontSize: 40, sound: { id: 1, volume: 300 } });
  assert.deepEqual(D.withLevelSound({ fontSize: 30 }, 6).sound, { id: 2, volume: 300 });
  assert.equal(D.withLevelSound({ sound: { id: 6, volume: 300 } }, 1).keepSound, true);
  const own = { customSound: 'my-loud.mp3' };
  assert.equal(D.withLevelSound(own, 3), own);
  const view = { types: [{ type: 'currency', tiers: [{ key: 'currency|t1', tier: 't1' }, { key: 'currency|t2', tier: 't2' }, { key: 'currency|t5', tier: 't5' }] }] };
  const r = D.applyDesign(view, {}, D.lockTier1(D.PRESETS[0].levels));
  assert.equal(r.patch.styles['currency|t1'].keepSound, true);
  assert.equal(r.patch.styles['currency|t2'].sound.id, 1);
  assert.equal(r.patch.styles['currency|t5'].sound.id, 2);
});

const MINI = [
  'Show # $type->uniques $tier->extabula',
  '\tLinkedSockets 6',
  '\tRarity Unique',
  '\tBaseType == "Simple Robe"',
  '\tSetFontSize 45',
  '',
  'Show # $type->uniques $tier->t1',
  '\tRarity Unique',
  '\tBaseType == "Heavy Belt" "Leather Belt"',
  '\tSetFontSize 45',
  '',
  'Show # $type->uniques $tier->t3',
  '\tRarity Unique',
  '\tBaseType == "Simple Robe" "Iron Ring"',
  '\tSetFontSize 40',
  '',
  '#Show # $type->currency->ducats $tier->t2',
  '#\tClass == "Stackable Currency"',
  '#\tSetFontSize 45',
  '',
  'Show # $type->currency->ducats $tier->t3',
  '\tClass == "Stackable Currency"',
  '\tBaseType == "Katakohi\'s Ducat" "Tzamoto\'s Ducat"',
  '\tSetFontSize 40',
  '',
].join('\n');

test('a move keeps the base in exception blocks (6-link Tabula) when it has a plain tier', () => {
  const out = T.applyTierPatch(MINI, { moves: { 'uniques\tSimple Robe': 't1' } });
  assert.match(out, /extabula\n\tLinkedSockets 6\n\tRarity Unique\n\tBaseType == "Simple Robe"/);
  assert.match(out, /BaseType == "Heavy Belt" "Leather Belt" "Simple Robe"/);
  assert.match(out, /BaseType == "Iron Ring"/);
});

test('moving a base into a tier FilterBlade left empty switches that tier on', () => {
  const out = T.applyTierPatch(MINI, { moves: { "currency->ducats\tKatakohi's Ducat": 't2' } });
  assert.match(out, /^Show # \$type->currency->ducats \$tier->t2\n\tClass == "Stackable Currency"\n\tBaseType == "Katakohi's Ducat"/m);
  // switched off by you: stays off
  const off = T.applyTierPatch(MINI, { moves: { "currency->ducats\tKatakohi's Ducat": 't2' }, actions: { 'currency->ducats|t2': 'Off' } });
  assert.match(off, /^#Show # \$type->currency->ducats \$tier->t2/m);
});

test('PoE2: an empty S tier takes items, by hand and by price', () => {
  const { autoTierPlan } = require('../src/core/filter/tier-prices');
  const src = ['#Show # $type->xenotiering $tier->s', '#\tSetFontSize 45', '', 'Show # $type->xenotiering $tier->a', '\tBaseType == "Undying Hide" "Mark of Silas"', '\tSetFontSize 40', ''].join('\n');
  const key = 'xenotiering\tUndying Hide';
  assert.match(T.applyTierPatch(src, { moves: { [key]: 's' } }), /^Show # \$type->xenotiering \$tier->s\n\tBaseType == "Undying Hide"\n/m);
  assert.match(T.applyTierPatch(src, {}), /^#Show # \$type->xenotiering \$tier->s/m); // empty: stays out of the game
  const plan = (patch) => autoTierPlan(T.tierView(src, patch).types[0], new Map([['undying hide', { chaos: 80, listings: 50 }]]), { thresholds: { s: 20, a: 10 } }).moves;
  assert.deepEqual(plan({}).map((m) => [m.base, m.to]), [['Undying Hide', 's']]);
  assert.deepEqual(plan({ actions: { 'xenotiering|s': 'Off' } }), []); // switched off by you: left alone
});

test('the price review never fills your own tiers', () => {
  const { autoTierPlan } = require('../src/core/filter/tier-prices');
  const [p, tid] = T.withNewTier({}, { type: 'uniques', name: 'Giga', copyFrom: 't1', before: 't1' });
  p.moves = { 'uniques\tLeather Belt': tid };
  const view = T.tierView(MINI, p).types.find((t) => t.type === 'uniques');
  assert.ok(view.tiers.find((t) => t.tier === tid).own);
  const index = new Map([['heavy belt', { chaos: 500, listings: 50 }], ['leather belt', { chaos: 1, listings: 50 }], ['iron ring', { chaos: 400, listings: 50 }], ['simple robe', { chaos: 1, listings: 50 }]]);
  const plan = autoTierPlan(view, index, {});
  assert.ok(plan.moves.every((m) => m.to !== tid && m.base !== 'Leather Belt'));
  assert.ok(plan.tiers.every((t) => t.tier !== tid));
});

test('a switched-on tier without a base list (any Heist gear) stays a catch-all', () => {
  const src = 'Show # $type->heist->gear $tier->t1\n\tClass == "Heist Gear"\n\tBaseType == "Foo"\n\tSetFontSize 45\n\nShow # $type->heist->gear $tier->t3any\n\tRarity Normal Magic Rare\n\tClass == "Heist Gear"\n\tSetFontSize 40\n';
  const out = T.applyTierPatch(src, { moves: { 'heist->gear\tFoo': 't1' } });
  assert.match(out, /^Show # \$type->heist->gear \$tier->t3any\n\tRarity Normal Magic Rare\n\tClass == "Heist Gear"\n\tSetFontSize 40/m);
});

test('3.30: fragment rules with a base list also take "Stackable Currency" (Divine Vessel), catch-alls stay as they are', () => {
  const M = require('../src/core/filter/manager');
  const src = 'Show # $type->fragments $tier->t3 !x\n\tClass == "Map Fragments" "Misc Map Items"\n\tBaseType == "Divine Vessel"\n\tSetFontSize 45\n\nShow # $type->fragments $tier->restex !y\n\tClass == "Map Fragments"\n\tSetFontSize 45\n';
  const out = M.fragmentsAsCurrency(src);
  assert.match(out, /"Misc Map Items" "Stackable Currency"\n\tBaseType == "Divine Vessel"/);
  assert.match(out, /restex !y\n\tClass == "Map Fragments"\n/);
});

test('3.30: with unidentified item tiers, base rank hiding only takes identified rares', () => {
  const M = require('../src/core/filter/manager');
  const hide = (o) => M.rankRules({ 'Vaal Regalia': 'S' }, { rares: 'A' }, ['Vaal Regalia', 'Silk Robe'], o).find((r) => r.action === 'Hide' && !['rank-rares-fated-hide', 'rank-rares-untiered-hide'].includes(r.id));
  assert.ok(hide({ unidTiers: true }).conditions.some((c) => c.keyword === 'Identified' && c.values[0] === 'True'));
  assert.ok(!hide({}).conditions.some((c) => c.keyword === 'Identified'));
});

test('DropLevel is read from the base (Martyr Boots 78, Headman\'s Sword 57)', () => {
  const { explain } = require('../src/core/filter/matcher');
  const P = require('../src/core/filter/parser');
  const { parseItem } = require('../src/core/item-parser');
  const doc = P.parse('Hide # low\n\tDropLevel < 75\n\tRarity Rare\n\nShow # rest\n\tRarity Rare\n');
  const item = (b, c) => parseItem(`Item Class: ${c}\nRarity: Rare\nFoo Bar\n${b}\n--------\nItem Level: 85\n`);
  assert.equal(explain(doc, item('Martyr Boots', 'Boots')).comment, 'rest');
  assert.equal(explain(doc, item("Headman's Sword", 'Two Hand Swords')).comment, 'low');
});

test('Memory Strands by rank: rows get your rank bases, numbers and on/off', () => {
  const M = require('../src/core/filter/manager');
  const src = [
    'Show # %D8 $type->gear->memorystrand $tier->t1high !x', '\tMemoryStrands >= 60', '\tBaseType == "Old S"', '\tSetFontSize 45', '',
    'Show # %D6 $type->gear->memorystrand $tier->t1 !x', '\tMemoryStrands >= 15', '\tBaseType == "Old S"', '\tSetFontSize 45', '',
    '#Show # %D2 $type->gear->memorystrand $tier->t3 !x', '#\tMemoryStrands >= 25', '#\tBaseType == "Silk Robe"', '#\tSetFontSize 45', '',
    '#Show # %D2 $type->gear->memorystrand $tier->any !x', '#\tMemoryStrands >= 1', '#\tSetFontSize 45', ''].join('\n');
  const out = M.rankStrandTiers(src, { 'Vaal Regalia': 'S', 'Silk Robe': 'B' }, { S: 30, B: 10, C: 'off' }, ['Vaal Regalia', 'Silk Robe', 'Old S']);
  assert.match(out, /t1high !x\n\tMemoryStrands >= 60\n\tBaseType == "Vaal Regalia"/);
  assert.match(out, /\$tier->t1 !x\n\tMemoryStrands >= 30\n\tBaseType == "Vaal Regalia"/);
  assert.match(out, /^Show # %D2 \$type->gear->memorystrand \$tier->t3 !x\n\tMemoryStrands >= 10\n\tBaseType == "Silk Robe"/m);
  assert.match(out, /^#Show # %D2 \$type->gear->memorystrand \$tier->any/m);
});

test('High variety uniques: a base stays only while one version (5+ listed) is worth it; otherwise it goes back to FilterBlade\'s tier', () => {
  const TP = require('../src/core/filter/tier-prices');
  const tier = (t, bases, action = 'Show') => ({ tier: t, key: `uniques|${t}`, bases, hasBaseList: true, action });
  const view = { type: 'uniques', tiers: [tier('t1', ['A1', 'A2']), tier('t2', ['B1', 'B2']), tier('multispecialhigh', ['Short Bow', 'Cloth Belt', 'Reaver Helmet']), tier('t3', ['C1', 'C2']), tier('hideable', ['D1', 'D2'], 'Hide')] };
  const L = (name, baseType, chaos, listingCount) => ({ name, baseType, chaos, listingCount });
  const idx = TP.priceIndex('uniques', { UniqueWeapon: [
    L('a', 'A1', 500, 50), L('a', 'A2', 400, 50), L('b', 'B1', 60, 50), L('b', 'B2', 50, 50), L('c', 'C1', 2, 50), L('c', 'C2', 1, 50), L('d', 'D1', 1, 50), L('d', 'D2', 1, 50),
    L('Quill Rain', 'Short Bow', 1, 2000), L('Foulborn Quill Rain', 'Short Bow', 800, 3),
    L('Headhunter', 'Cloth Belt', 1255, 40), L('Perseverance', 'Cloth Belt', 1, 900),
    L('Blood Price', 'Reaver Helmet', 1, 1500),
  ] });
  const plan = TP.autoTierPlan(view, idx, { movedFrom: { 'Reaver Helmet': 'hideable' } });
  const by = Object.fromEntries(plan.moves.map((m) => [m.base, m.to]));
  assert.equal(by['Cloth Belt'], undefined); // Headhunter keeps it
  assert.equal(by['Reaver Helmet'], 'hideable'); // back where FilterBlade had it
  assert.equal(by['Short Bow'], undefined); // an 800c chase unique, even with 3 listings, keeps it there
  assert.ok(!plan.moves.some((m) => m.to === 'multispecialhigh'));
  assert.equal(idx.get('short bow').versions[0].name, 'Foulborn Quill Rain');
});

test('item tier rules for chosen rarities only', () => {
  const M = require('../src/core/filter/manager');
  const src = 'Show # $type->gear->tiered $tier->t5r1 !x\n\tUnidentifiedItemTier >= 5\n\tRarity Normal Magic Rare\n\tSetFontSize 45\n\nShow # $type->other $tier->t1\n\tRarity Normal Magic Rare\n';
  const out = M.unidTierRarities(src, ['Rare']);
  assert.match(out, /t5r1 !x\n\tUnidentifiedItemTier >= 5\n\tRarity Rare\n/);
  assert.match(out, /\$type->other \$tier->t1\n\tRarity Normal Magic Rare/);
  assert.match(M.unidTierRarities(src, []), /^#Show # \$type->gear->tiered/m);
});

test('unique collection: bases you fully own and that are cheap get one hide rule (Foulborn and Replica still show)', () => {
  const M = require('../src/core/filter/manager');
  assert.deepEqual(M.collectedRules([]), []);
  const [r] = M.collectedRules(['Vanguard Belt']);
  assert.equal(r.action, 'Hide');
  assert.ok(r.conditions.some((c) => c.keyword === 'Foulborn' && c.values[0] === 'False'));
  assert.ok(r.conditions.some((c) => c.keyword === 'BaseType' && c.values.includes('Vanguard Belt')));
});

test('3.30: fated rares below the rare rank are hidden, identified or not', () => {
  const M = require('../src/core/filter/manager');
  const { explain } = require('../src/core/filter/matcher');
  const P = require('../src/core/filter/parser');
  const { parseItem } = require('../src/core/item-parser');
  const rules = M.rankRules({ 'Vaal Regalia': 'S' }, { rares: 'A' }, ['Vaal Regalia', 'Silk Robe'], { unidTiers: true });
  const fated = rules.find((r) => r.id === 'rank-rares-fated-hide');
  assert.ok(fated && fated.conditions.some((c) => c.keyword === 'Fated') && fated.conditions.find((c) => c.keyword === 'BaseType').values.includes('Silk Robe'));
  const doc = P.parse('Hide # fated\n\tFated True\n\tBaseType == "Silk Robe"\n\nShow # rest\n');
  const item = (fl) => parseItem(`Item Class: Body Armours\nRarity: Rare\nFoo Bar\nSilk Robe\n--------\nItem Level: 85\n--------\nUnidentified\n${fl}`);
  assert.equal(explain(doc, item('--------\nFated Item\n')).comment, 'fated');
  assert.equal(explain(doc, item('')).comment, 'rest');
  // an influenced fated rare is hidden too (the game shows them with the influence icon)
  assert.ok(!fated.conditions.some((c) => c.keyword === 'HasInfluence'));
  const full = P.parse(`${P.renderBlock({ action: 'Hide', label: 'fated', conditions: fated.conditions })}\n\nShow # rest\n`);
  assert.equal(explain(full, parseItem('Item Class: Gloves\nRarity: Rare\nFoo Bar\nSilk Robe\n--------\nItem Level: 85\n--------\nUnidentified\n--------\nCrusader Item\n--------\nFated Item\n')).comment, 'fated');
});

test('Rare looks "Game rare yellow": plain rares turn yellow by rank and item tier, other rares keep the theme', () => {
  const D = require('../src/core/filter/designer');
  const lv = D.lockTier1(D.fullLevels(D.PRESETS[0].levels));
  const best = D.lookFor({ type: 'gear->tiered', tier: 't5r1', level: 2 }, lv);
  assert.deepEqual(best.background.slice(0, 3), D.RARE_YELLOW);
  assert.equal(best.icon.shape, 'Diamond');
  const untieredS = D.lookFor({ type: 'rr->amuring', tier: 't1', level: 6, rank: 'S' }, lv);
  assert.deepEqual(untieredS.text.slice(0, 3), [236, 206, 96]);
  assert.notDeepEqual(D.lookFor({ type: 'influenced', tier: 't1', level: 3 }, lv).background.slice(0, 3), D.RARE_YELLOW);
  // "My theme's colours" leaves them on the theme
  assert.notDeepEqual(D.lookFor({ type: 'gear->tiered', tier: 't5r1', level: 2 }, lv, { rareStyle: 'theme' }).background.slice(0, 3), D.RARE_YELLOW);
});

test('6-socket items keep FilterBlade\'s white look in every design', () => {
  const D = require('../src/core/filter/designer');
  for (const p of D.PRESETS) {
    const lv = D.lockTier1(D.fullLevels(p.levels));
    for (const tier of ['6sockets', '6sockets4h']) assert.deepEqual(D.lookFor({ type: 'socketslinks', tier, level: 5 }, lv).background, [155, 138, 138, 255]);
  }
});

test('magic items get a blue copy of FilterBlade\'s shared gear rules', () => {
  const Mg = require('../src/core/filter/manager');
  const src = 'Show # %D8 $type->gear->tiered $tier->t5r1 !exotics_t1\n\tUnidentifiedItemTier >= 5\n\tRarity Normal Magic Rare\n\tBaseType == "Vaal Regalia"\n\tSetTextColor 20 16 0 255\n\tSetBackgroundColor 255 216 74 255\n\tPlayEffect Yellow\n\tMinimapIcon 0 Yellow Diamond\n\nShow # $type->currency $tier->t1\n\tClass "Currency"\n';
  const out = Mg.magicBlue(src);
  const blue = out.indexOf('Magic in blue');
  assert.ok(blue >= 0 && blue < out.indexOf('Show # %D8'));
  assert.match(out, /Rarity Magic\n[\s\S]*PlayEffect Blue[\s\S]*SetBackgroundColor 136 136 255 255[\s\S]*MinimapIcon 0 Blue Circle/);
  assert.equal((out.match(/Magic in blue/g) || []).length, 1);
  // a rare-only block is left alone
  assert.equal(Mg.magicBlue(src.replace('Normal Magic Rare', 'Rare')), src.replace('Normal Magic Rare', 'Rare'));
});

test('a base with a unique you don\'t have is shown out of FilterBlade\'s hidden unique tiers', () => {
  const Mg = require('../src/core/filter/manager');
  const src = 'Hide # %H3 $type->uniques $tier->hideable2 !uniques_c\n\tRarity Unique\n\tBaseType == "Elegant Ringmail" "Elegant Sword"\n\tSetFontSize 36\n\tDisableDropSound\n\nShow # rest\n\tRarity Unique\n';
  const out = Mg.showMissingUniques(src, ['Elegant Sword']);
  assert.match(out, /^Show # Uniques: one you don't have yet[^\n]*\n\tRarity Unique\n\tBaseType == "Elegant Sword"\n\tSetFontSize 36\n/);
  assert.match(out, /Hide # %H3[^\n]*\n\tRarity Unique\n\tBaseType == "Elegant Ringmail"\n/);
  assert.equal(Mg.showMissingUniques(src, []), src);
  // every base missing: the Hide block is switched off
  assert.match(Mg.showMissingUniques(src, ['Elegant Sword', 'Elegant Ringmail']), /#Hide # %H3/);
  // a tier you hid yourself stays hidden, missing uniques or not
  assert.equal(Mg.showMissingUniques(src, ['Elegant Sword'], new Set(['uniques|hideable2'])), src);
});

test('Voices (the only unique Large Cluster Jewel) goes to the top unique tier', () => {
  const Mg = require('../src/core/filter/manager');
  const src = 'Show # $type->uniques $tier->t1 !apex\n\tRarity Unique\n\tBaseType == "Fishing Rod"\n\tPlayAlertSound 6 300\n\nShow # %H8 $type->uniques $tier->t2 !a\n\tRarity Unique\n\tBaseType == "Heavy Belt" "Large Cluster Jewel"\n\nHide # $type->uniques $tier->hideable\n\tRarity Unique\n\tBaseType == "Large Cluster Jewel"\n';
  const out = Mg.voicesTop(src);
  assert.match(out, /tier->t1[^\n]*\n\tRarity Unique\n\tBaseType == "Fishing Rod" "Large Cluster Jewel"\n/);
  assert.match(out, /tier->t2[^\n]*\n\tRarity Unique\n\tBaseType == "Heavy Belt"\n/);
  assert.match(out, /#\tBaseType == "Large Cluster Jewel"/);
});

test('cluster jewel tiers follow the Tier designer design', () => {
  const D = require('../src/core/filter/designer');
  assert.equal(D.rareLevel('jewels->clustereco', 'n4_i84_t1'), 1);
  assert.equal(D.rareLevel('jewels->clustereco', 'n12_i75_t2'), 2);
  assert.equal(D.rareLevel('jewels->cluster', 'optimalhighlarge'), 3);
  assert.equal(D.rareLevel('jewels->cluster', 'highsmall'), 4);
  assert.equal(D.rareLevel('jewels->cluster', 'large'), 5);
  const L = D.clusterLooks((k) => ({ designer: { presetId: D.PRESETS[0].id } })[k]);
  const lv = D.currentLevels((k) => ({ designer: { presetId: D.PRESETS[0].id } })[k]);
  assert.deepEqual(L.t2.background, lv[2].background);
});

test('identified items with great mods keep showing above the Base ranks hide', () => {
  const { idModsFirst } = require('../src/core/filter/manager');
  const t = ['# [[0600]] IDENTIFIED MOD FILTERING', 'Hide # Base ranks: rares below any rank (identified)', '\tRarity Rare', '', '# [[0600]] IDENTIFIED MOD FILTERING - COMBINATIONS', 'Show # $type->rareid $tier->x', '\tIdentified True', '\tHasExplicitMod "Merciless"', '\tSetFontSize 45', '', 'Show # $type->rareid $tier->quality', '\tQuality >= 28', '', '# [[1200]] Exotic Item Classes', 'Show', '\tClass "Fishing Rods"', ''].join('\n');
  const o = idModsFirst(t);
  const hide = o.indexOf('Hide # Base ranks');
  const copy = o.indexOf('HasExplicitMod "Merciless"');
  assert.ok(copy > 0 && copy < hide);
  assert.ok(!o.slice(0, hide).includes('Fishing Rods'));
});

test('only identified mod rules are copied, not quality or Memory Strand rules', () => {
  const { idModsFirst } = require('../src/core/filter/manager');
  const t = ['Hide # Base ranks: rares below any rank (identified)', '\tRarity Rare', '', '# [[0600]] IDENTIFIED', 'Show # a', '\tIdentified True', '\tHasExplicitMod "Merciless"', '', 'Show # b', '\tMemoryStrands >= 1', '\tRarity Rare', '', '# [[1200]] Exotic', ''].join('\n');
  const o = idModsFirst(t);
  const head = o.slice(0, o.indexOf('Hide # Base ranks'));
  assert.ok(head.includes('Merciless'));
  assert.ok(!head.includes('MemoryStrands'));
});

test('veiled-only identified rules are left to Base ranks', () => {
  const { idModsFirst } = require('../src/core/filter/manager');
  const t = ['Hide # Base ranks: veiled below rank S (identified)', '\tRarity Rare', '', '# [[0600]] IDENTIFIED', 'Show # duoveil', '\tIdentified True', '\tHasExplicitMod "Veiled"', '\tHasExplicitMod "of the Veil"', '', 'Show # inc', '\tIdentified True', '\tHasExplicitMod "Matatl\'s"', '', '# [[1200]] Exotic', ''].join('\n');
  const head = idModsFirst(t).split('Hide # Base ranks')[0];
  assert.ok(head.includes("Matatl's"));
  assert.ok(!head.includes('"of the Veil"'));
});

test('showing every currency tier keeps the tiers you hid yourself hidden', () => {
  const { showAllCurrency } = require('../src/core/filter/manager');
  const t = ['Hide # $type->currency->trial->omen $tier->t4', '\tBaseType == "Omen of Return"', '', 'Hide # $type->currency $tier->t6', '\tBaseType == "Orb of Transmutation"', ''].join('\n');
  const o = showAllCurrency(t, new Set(['currency->trial->omen|t4']));
  assert.ok(/^Hide # \$type->currency->trial->omen/m.test(o));
  assert.ok(/^Show # \$type->currency \$tier->t6/m.test(o));
});

test('copied identified mod rules leave veiled items to Base ranks', () => {
  const { idModsFirst } = require('../src/core/filter/manager');
  const t = ['Hide # Base ranks: rares below any rank (identified)', '\tRarity Rare', '', '# [[0600]] IDENTIFIED', 'Show # a', '\tIdentified True', '\tHasExplicitMod "Merciless"', '', '# [[1200]] Exotic', ''].join('\n');
  const head = idModsFirst(t).split('Hide # Base ranks')[0];
  assert.ok(head.includes('HasExplicitMod =0 "Veil"'));
});

test('Show all currency leaves an empty switched-off tier off (it would show every stack)', () => {
  const { showAllCurrency } = require('../src/core/filter/manager');
  const text = [
    '#Show # %DS3 $type->currency->stackedsix $tier->t6 !currency_e',
    '#\tStackSize >= 6',
    '#\tClass == "Stackable Currency"',
    '#\tSetFontSize 45',
    '',
    '#Show # $type->currency $tier->t5 !currency_e',
    '#\tClass == "Stackable Currency"',
    '#\tBaseType == "Orb of Transmutation"',
    '',
    'Hide # $type->currency->oil $tier->t5 !currency_e',
    '\tClass == "Stackable Currency"',
    '\tBaseType == "Clear Oil"',
  ].join('\n');
  const out = showAllCurrency(text).split('\n');
  assert.match(out[0], /^#Show/); // empty tier: stays off
  assert.match(out[1], /^#\tStackSize/);
  assert.match(out[5], /^Show/); // a tier with items: on
  assert.match(out[7], /^\tBaseType/);
  assert.match(out[9], /^Show/);
});

test('many filter writes in a row are logged once, with where they came from', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'poeh-burst-'));
  fs.writeFileSync(path.join(dir, 'Local.filter'), F.nsFilter);
  const store = new JsonStore(path.join(dir, 's.json'), {});
  store.patch({ filterDir: dir, baseFilter: 'Local.filter' });
  const lines = [];
  const m = new FilterManager({ store, log: (...a) => lines.push(a.join(' ')) });
  for (let i = 0; i < 8; i++) m.write();
  const burst = lines.filter((l) => l.startsWith('filter written'));
  assert.equal(burst.length, 1);
  assert.match(burst[0], /6 times in 10 s, from: .*tiers\.test\.js/);
  assert.doesNotMatch(burst[0], /[\\/]tmp[\\/]|home/);
});

test('a rank move fills every sibling rule of that rank, untiered fills none', () => {
  const src = [
    'Show # $type->rr $tier->t1_top', '\tItemLevel >= 82', '\tBaseType == "Vile Robe"', '',
    'Show # $type->rr $tier->t1_other', '\tBaseType == "Vile Robe"', '',
    'Show # $type->rr $tier->t2_top', '\tItemLevel >= 82', '\tBaseType == "Feathered Raiment"', '',
    'Show # $type->rr $tier->t2_other', '\tBaseType == "Feathered Raiment"', ''].join('\n');
  const up = T.applyTierPatch(src, { moves: { 'rr\tFeathered Raiment': 't1' } });
  assert.equal((up.match(/"Feathered Raiment"/g) || []).length, 2);
  assert.match(up, /t1_top\n\tItemLevel >= 82\n\tBaseType == "Vile Robe" "Feathered Raiment"/);
  const out = T.applyTierPatch(src, { moves: { 'rr\tVile Robe': 'untiered' } });
  assert.doesNotMatch(out, /Vile Robe/);
});

test('a move to "a|b" puts the base in exactly those rules (copies of a rank)', () => {
  const src = [
    'Show # $type->ut->rare $tier->gear5a', '\tBaseType == "Vile Robe"', '',
    'Show # $type->ut->rare $tier->gear4a', '\tBaseType == "Vile Robe"', '',
    'Show # $type->ut->rare $tier->gear5b', '\tBaseType == "Feathered Raiment"', ''].join('\n');
  const out = T.applyTierPatch(src, { moves: { 'ut->rare\tFeathered Raiment': 'gear5a|gear4a' } });
  assert.equal((out.match(/"Feathered Raiment"/g) || []).length, 2);
  assert.match(out, /#Show # \$type->ut->rare \$tier->gear5b/); // emptied, so switched off
});

test('auto-tier plan, uniques: the most valuable unique decides; far apart in price -> the multi tiers', () => {
  const T = (tier, bases, action = 'Show') => ({ key: `u|${tier}`, tier, action, hasBaseList: true, special: false, generated: false, bases });
  const view = { type: 'uniques', tiers: [T('t1', ['Gold A', 'Gold B', 'Mixed']), T('multispecialhigh', ['Heavy Belt', 'Belt Two', 'All Gold']), T('multispecial', []), T('t2', ['Mid A', 'Mid B', 'Ring Two']), T('t3', ['Low A', 'Low B', 'Rising']), T('t3boss', ['Silk Robe', 'Boss Cheap'])] };
  const U = (name, baseType, chaos, listingCount = 50) => ({ name, baseType, chaos, listingCount });
  const idx = TP.priceIndex('uniques', { UniqueX: [U('g1', 'Gold A', 300), U('g2', 'Gold B', 250), U('m1', 'Mixed', 1), U('m2', 'Mixed', 400),
    U('Headhunter', 'Heavy Belt', 5000), U('Waistgate', 'Heavy Belt', 0.5), U('b1', 'Belt Two', 0.5), U('b2', 'Belt Two', 1), U('ag1', 'All Gold', 30000), U('ag2', 'All Gold', 250),
    U('a1', 'Mid A', 30), U('a2', 'Mid B', 25), U('l1', 'Low A', 1), U('l2', 'Low B', 2),
    U('up1', 'Rising', 300), U('up2', 'Rising', 100), U('Gnashing Sash', 'Low B', 547 * 250, 3), U('r1', 'Ring Two', 30), U('r2', 'Ring Two', 0.01),
    U('Temporalis', 'Silk Robe', 30000, 22), U('Cloak of Flame', 'Silk Robe', 2), U('bc1', 'Boss Cheap', 2), U('bc2', 'Boss Cheap', 1)] }, { noDrop: new Set(['Temporalis']) });
  const plan = TP.autoTierPlan(view, idx, {});
  const m = Object.fromEntries(plan.moves.map((x) => [x.base, x]));
  assert.equal(m['Heavy Belt'], undefined, 'Headhunter vs 0.5c: a huge spread, so it stays in the top multi tier');
  assert.equal(m['Belt Two']?.to, 't3', 'close in price: it leaves the multi tier by its best unique');
  assert.equal(m['All Gold']?.to, 't1', 'far apart, but even the cheapest is worth the top tier: the top tier');
  assert.deepEqual([m.Mixed?.to, m.Mixed?.direction], ['multispecialhigh', 'multi'], '400c vs 1c: a huge spread');
  assert.deepEqual([m.Rising?.to, m.Rising?.direction, m.Rising?.best], ['t1', 'up', 300], 'close in price: the best decides');
  assert.deepEqual([m['Low B']?.to, m['Low B']?.best], ['multispecialhigh', 2], 'a chase unique with 3 listings still counts for the spread, not for the price');
  assert.deepEqual([m['Ring Two']?.to, m['Ring Two']?.direction], ['multispecial', 'multi'], '30c vs 0.01c: far apart, but the best is under the top tier');
  assert.equal(m['Silk Robe']?.to, 't3', 'Temporalis isn\'t counted (only Zarokh drops it): out of boss drops by Cloak of Flame\'s price');
  assert.equal(m['Boss Cheap']?.to, 't3', 'boss drops: even its best unique is cheap, so it moves by price');
});

test('auto-tier plan, uniques: unique jewels always go to the top tier; a unique that can\'t drop doesn\'t count', () => {
  const T = (tier, bases) => ({ key: `u|${tier}`, tier, action: 'Show', hasBaseList: true, special: false, generated: false, bases });
  const view = { type: 'uniques', tiers: [T('t1', ['Gold A', 'Gold B', 'Prismatic Ring']), T('t2', ['Mid A', 'Mid B']), T('t3', ['Low A', 'Low B', 'Emerald'])] };
  const U = (name, baseType, chaos, listingCount = 50) => ({ name, baseType, chaos, listingCount });
  const idx = TP.priceIndex('uniques', {
    UniqueArmours: [U('g1', 'Gold A', 300), U('g2', 'Gold B', 250), U('a1', 'Mid A', 30), U('a2', 'Mid B', 25), U('l1', 'Low A', 1), U('l2', 'Low B', 2),
      U('The Taming', 'Prismatic Ring', 400), U('Gifts from Above', 'Prismatic Ring', 0.5)],
    UniqueJewels: [U('Cheap Gem', 'Emerald', 1)],
  }, { noDrop: new Set(['The Taming']) });
  const pr = idx.get('prismatic ring');
  assert.deepEqual([pr.chaos, pr.maxSure, pr.versions.find((v) => v.name === 'The Taming').noDrop], [0.5, 0.5, true], 'The Taming is listed, not counted');
  const m = Object.fromEntries(TP.autoTierPlan(view, idx, {}).moves.map((x) => [x.base, x]));
  assert.deepEqual([m.Emerald?.to, m.Emerald?.direction], ['t1', 'jewel'], 'a 1c unique jewel: top tier anyway');
  assert.equal(m['Prismatic Ring']?.to, 't3', 'priced by Gifts from Above alone');
});

test('auto-tier plan, uniques: only bosses drop it -> the boss drop tier; a boss unique on a common base does not count', () => {
  const T = (tier, bases) => ({ key: `u|${tier}`, tier, action: 'Show', hasBaseList: true, special: false, generated: false, bases });
  const view = { type: 'uniques', tiers: [T('t1', ['Gold A', 'Gold B']), T('t2', ['Mid A', 'Mid B', 'Shrine Sceptre']), T('t3', ['Low A', 'Low B', 'Abyssal Signet', 'Common Ring']), T('t3boss', ['Old Boss', 'Amber Amulet', 'Back Sceptre'])] };
  const U = (name, baseType, chaos, listingCount = 50) => ({ name, baseType, chaos, listingCount });
  const idx = TP.priceIndex('uniques', { UniqueX: [U('g1', 'Gold A', 300), U('g2', 'Gold B', 250), U('a1', 'Mid A', 30), U('a2', 'Mid B', 25), U('l1', 'Low A', 1), U('l2', 'Low B', 2),
    U('Grip of Kulemak', 'Abyssal Signet', 0.01), U('Boss Ring', 'Common Ring', 400), U('Plain Ring', 'Common Ring', 1.5), U('Old', 'Old Boss', 2), U("Xoph's Blood", 'Amber Amulet', 36), U('Carnage Heart', 'Amber Amulet', 0.8), U('Revered Resin', 'Amber Amulet', 0.06), U('Sacred Flame', 'Shrine Sceptre', 19.6), U('Guiding Palm', 'Shrine Sceptre', 11), U('Guiding Palm Mind', 'Shrine Sceptre', 9.4), U('Boss Palm', 'Back Sceptre', 19.6), U('Palm A', 'Back Sceptre', 11), U('Palm B', 'Back Sceptre', 9.4)] },
  { boss: new Set(['Grip of Kulemak', 'Boss Ring', "Xoph's Blood", 'Sacred Flame', 'Boss Palm']) });
  assert.deepEqual([idx.get('abyssal signet').boss, idx.get('common ring').boss, idx.get('common ring').maxSure], [true, undefined, 1.5]);
  const m = Object.fromEntries(TP.autoTierPlan(view, idx, {}).moves.map((x) => [x.base, x]));
  assert.deepEqual([m['Abyssal Signet']?.to, m['Abyssal Signet']?.direction], ['t3boss', 'boss']);
  assert.deepEqual([m['Common Ring']?.to, m['Common Ring']?.direction], ['t3boss', 'boss'], 'a boss can drop the 400c one on it: boss drops');
  assert.equal(m['Shrine Sceptre'], undefined, 'its common uniques are all A tier: it stays there');
  assert.equal(m['Back Sceptre']?.to, 't2', 'already in boss drops, but its common uniques are A tier: back to A');
  assert.equal(m['Amber Amulet'], undefined, 'Xoph\'s Blood (36c, a boss drop) keeps it in boss drops, not hidden by its 0.8c ones');
});

test('auto-tier: a tier with a price set is still filled when moves left it empty or with one item', () => {
  const { autoTierPlan } = require('../src/core/filter/tier-prices');
  const T = (tier, bases) => ({ tier, key: `x|${tier}`, action: 'Show', hasBaseList: true, bases, conditions: [] });
  const view = { type: 'x', tiers: [T('a', []), T('b', ['B']), T('one', ['Wisdom']), T('c', ['C', 'D', 'E'])] };
  const idx = new Map(Object.entries({ b: 6, wisdom: 3, c: 12, d: 7, e: 2 }).map(([k, v]) => [k, { chaos: v, name: k }]));
  const p = autoTierPlan(view, idx, { thresholds: { a: 10, b: 5, c: 1 }, margin: 1 });
  assert.deepEqual(p.moves.map((m) => `${m.base}>${m.to}`), ['C>a', 'D>b']);
  assert.ok(!p.tiers.some((t) => t.tier === 'one'), 'a one-item tier without a price stays its own');
});

test('auto-tier in PoE2: an item in a hidden price tier shows again when its price reaches a shown tier', () => {
  const { autoTierPlan } = require('../src/core/filter/tier-prices');
  const T = (tier, action, bases, more) => ({ tier, key: `x|${tier}`, action, hasBaseList: true, bases, conditions: [], ...more });
  const view = { type: 'x', tiers: [T('c', 'Show', ['A', 'B']), T('d', 'Show', ['C', 'D']), T('e', 'Hide', ['Risen', 'Cheap', 'Rare']), T('poehelper-hidden', 'Hide', ['Mine'], { generated: true })] };
  const idx = new Map(Object.entries({ a: 2, b: 2, c: 0.5, d: 0.5, risen: 0.2, cheap: 0.05, rare: 5, mine: 5 }).map(([k, v]) => [k, { chaos: v, name: k, listings: k === 'rare' ? 1 : 50 }]));
  const cfg = { thresholds: { c: 1, d: 0.1 }, margin: 1 };
  assert.deepEqual(autoTierPlan(view, idx, { ...cfg, showRisen: true }).moves.map((m) => `${m.base}>${m.to}`), ['Risen>d'], 'not the cheap one, the few sold one or the one you hid');
  assert.deepEqual(autoTierPlan(view, idx, cfg).moves, [], 'PoE1: hidden stays hidden');
});

test('designer: a sound you picked for a tier reaches the filter (your own file, or one of the app\'s tinks)', () => {
  const D = require('../src/core/filter/designer');
  const { applyTierPatch } = require('../src/core/filter/tiers');
  // sounds you add are saved as poehelper-sounds/my-<name>.<ext>, the app's tinks as poehelper-sounds/<name>.mp3
  const mine = { fontSize: 45, text: [255, 240, 200, 255], customSound: 'poehelper-sounds/my-meowl-louder-1.mp3', customVolume: 250 };
  const tink = { fontSize: 42, customSound: 'poehelper-sounds/chime.mp3' };
  assert.equal(D.withLevelSound(mine, 2), mine);
  assert.equal(D.withLevelSound(tink, 3), tink);
  assert.equal(D.withFilterSound(mine), mine);
  // a tier with no sound of its own still gets the theme's game sound; "No sound" stays silent
  assert.deepEqual(D.withLevelSound({ fontSize: 38, keepSound: true }, 4).sound, { id: 2, volume: 300 });
  assert.equal(D.withLevelSound({ noSound: true }, 4).sound, undefined);
  // through the whole design to the filter text (a PoE2 filter: tiers S, A, B...)
  const view = { types: [{ type: 'currency', tiers: [{ key: 'currency|a', tier: 'a' }, { key: 'currency|b', tier: 'b' }] }] };
  const levels = D.lockTier1({ ...D.PRESETS[0].levels, 2: { ...D.PRESETS[0].levels[2], ...mine } });
  const r = D.applyDesign(view, {}, levels);
  assert.equal(r.patch.styles['currency|a'].customSound, 'poehelper-sounds/my-meowl-louder-1.mp3');
  const base = ['Show # $type->currency $tier->a', '\tBaseType == "Orb of Annulment"', '\tSetFontSize 40', '\tPlayAlertSound 1 300', '',
    'Show # $type->currency $tier->b', '\tBaseType == "Chaos Orb"', '\tSetFontSize 38', '\tPlayAlertSound 2 300', ''].join('\n');
  const out = applyTierPatch(base, r.patch);
  const tierA = out.split(/\n(?=Show)/).find((b) => /\$tier->a\b/.test(b));
  assert.match(tierA, /CustomAlertSound "poehelper-sounds\/my-meowl-louder-1\.mp3" 250/);
  assert.doesNotMatch(tierA, /PlayAlertSound/);
  // tier B had no sound picked: the theme's game sound 2
  assert.match(out.split(/\n(?=Show)/).find((b) => /\$tier->b\b/.test(b)), /PlayAlertSound 2 300/);
});
