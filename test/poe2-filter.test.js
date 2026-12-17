'use strict';
// Path of Exile 2 loot filter: its own folder, strictness data, a lean build, and its own setup apart from PoE1's.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const strictness = require('../src/core/filter/strictness');
const { FilterManager, candidateFilterDirs } = require('../src/core/filter/manager');
const { listsForType2, createNinja2 } = require('../src/core/poe2/ninja2');
const { createServices } = require('../src/main/services');

// a tiny NeverSink-style PoE2 filter (made up here, not anyone's real filter)
const P2 = [
  '# NeverSink\'s Indepth Loot Filter - for Path of Exile 2',
  '# VERSION:  0.10.4',
  '# TYPE:     1-REGULAR',
  '',
  'Show # $type->currency $tier->a',
  '  Class == "Stackable Currency"',
  '  BaseType == "Divine Orb" "Perfect Exalted Orb"',
  '  SetFontSize 45',
  '',
  'Show # $type->currency $tier->c',
  '  Class == "Stackable Currency"',
  '  BaseType == "Orb of Augmentation" "Regal Orb"',
  '  SetFontSize 40',
  '',
  'Show # $type->gold $tier->any',
  '  BaseType == "Gold"',
  '',
].join('\n');

test('PoE2 filters are told apart by their header, and use their own strictness tiers', () => {
  assert.equal(strictness.isPoe2Filter(P2), true);
  assert.equal(strictness.isPoe2Filter('# NeverSink\'s Indepth Loot Filter\n# TYPE: 1-REGULAR'), false);
  // gold is hidden from Very Strict on in NeverSink's PoE2 filter; PoE1 has no gold tier like that
  const a = strictness.strictnessActions(P2, 4);
  assert.equal(a['gold|any'], 'Hide');
  assert.ok(!('gold|any' in strictness.strictnessActions(P2.replace('for Path of Exile 2', ''), 4)));
});

test('the PoE2 filter folder is My Games/Path of Exile 2', () => {
  assert.ok(candidateFilterDirs('poe2').every((d) => /Path of Exile 2$/.test(d)));
  assert.ok(candidateFilterDirs('poe1').every((d) => /Path of Exile$/.test(d)));
});

test('a PoE2 filter is written with your moves and strictness, and none of the PoE1 rules', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ph-p2f-'));
  fs.writeFileSync(path.join(dir, 'NeverSink PoE2.filter'), P2);
  const st = { game: 'poe2', filterDir: dir, baseFilter: 'NeverSink PoE2.filter', tierPatch: { moves: { 'currency\tRegal Orb': 'a' } }, strictness: { 'NeverSink PoE2': 4 }, baseRanks: { 'Vaal Regalia': 'S' }, campaignHide: { Wands: true } };
  const m = new FilterManager({ store: { get: (k) => st[k], set: (k, v) => { st[k] = v; } } });
  const out = fs.readFileSync(m.write(), 'utf8');
  assert.match(out, /BaseType == "Divine Orb" "Perfect Exalted Orb" "Regal Orb"/);
  assert.match(out, /Hide # \$type->gold \$tier->any/);
  assert.doesNotMatch(out, /Vaal Regalia|Class[^\n]*Wand/);
  // Base prices: valuable normal bases shown, unless turned off
  assert.match(out, /Show # Base prices: normal item level 82\+, tier S\r?\n\tRarity Normal\r?\n\tCorrupted False\r?\n\tItemLevel >= 82\r?\n\tBaseType == [^\n]*"Greatsword"/);
  // your own looks: a price tier, and a rank of Show by rarity
  Object.assign(st, { priceLooks2: { S: { fontSize: 33, text: [1, 2, 3, 255] } }, rankKinds2: { rare: 'all' }, rankLooks2: { 'Rare:U': { fontSize: 31, text: [4, 5, 6, 255] } } });
  const own = fs.readFileSync(m.write(), 'utf8');
  assert.match(own, /tier S\r?\n(\t[^\n]*\n)*?\tSetFontSize 33\r?\n\tSetTextColor 1 2 3 255/);
  assert.match(own, /Show # Base ranks: rare [^\n]*untiered\r?\n(\t[^\n]*\n)*?\tSetFontSize 31\r?\n\tSetTextColor 4 5 6 255/);
  // the rest is hidden in maps under the shows; with no tier ticked and the hide off, nothing of it is written
  assert.match(own, /Hide # Base prices: other normal and rare bases in maps\r?\n\tRarity Normal Rare\r?\n\tAreaLevel >= 65/);
  Object.assign(st, { basePrices2Show: { i82: [], i80: [] }, basePrices2Hide: false });
  assert.doesNotMatch(fs.readFileSync(m.write(), 'utf8'), /Base prices:/);
});

test('poe.ninja lists that price PoE2 filter categories', () => {
  assert.deepEqual(listsForType2('currency->omen'), ['Ritual']);
  assert.deepEqual(listsForType2('currency'), ['Currency']);
  assert.ok(listsForType2('uniques').includes('UniqueArmours'));
  assert.deepEqual(listsForType2('uniques->special'), []);
  assert.deepEqual(listsForType2('waystones'), []);
});

test('PoE2 poe.ninja rows are in exalted', async () => {
  const fetchImpl = async (url) => ({ ok: true, json: async () => (/type=Currency/.test(url)
    ? { core: { primary: 'divine', rates: { exalted: 400 }, items: [{ id: 'divine', name: 'Divine Orb' }, { id: 'regal', name: 'Regal Orb' }] }, lines: [{ id: 'regal', primaryValue: 0.001, volumePrimaryValue: 50 }] }
    : { lines: [{ name: 'Headhunter', baseType: 'Heavy Belt', exaltedValue: 9000, listingCount: 3 }] }) });
  const n = createNinja2({ fetchImpl });
  const cur = await n.rows('L', 'Currency');
  assert.deepEqual(cur, [{ name: 'Regal Orb', baseType: null, chaos: 0.4, listingCount: 50 }]);
  const un = await n.rows('L', 'UniqueAccessories');
  assert.equal(un[0].chaos, 9000);
  assert.equal(un[0].baseType, 'Heavy Belt');
});

test('switching the game parks one game\'s filter setup and brings back the other\'s', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ph-p2s-'));
  const svc = createServices({ dataDir: path.join(dir, 'data'), secrets: { encrypt: (x) => x, decrypt: (x) => x }, fetchImpl: async () => ({ ok: false, status: 500, json: async () => ({}) }), log: () => {} });
  svc.settings.set('filterDir', path.join(dir, 'poe1'));
  svc.settings.set('baseFilter', 'Mine.filter');
  svc.settings.set('tierPatch', { moves: { 'currency\tChaos Orb': '__hide__' } });
  svc.settings.set('designer', { look: 1 });
  svc.settings.set('priceReviewLog', [{ at: 1, auto: true, moves: [{ type: 'cluster', base: 'Large Cluster Jewel' }] }]);
  svc.switchGameFilter('poe1', 'poe2'); svc.settings.set('game', 'poe2');
  assert.deepEqual(svc.settings.get('priceReviewLog'), []); // PoE1's price updates aren't shown in PoE2
  // PoE2 starts clean: its own folder (found by itself), no filter, no PoE1 moves, bases or Giga tiers
  assert.equal(svc.settings.get('filterDir'), '');
  assert.equal(svc.settings.get('baseFilter'), '');
  assert.deepEqual(svc.settings.get('tierPatch'), { moves: {}, styles: {}, actions: {} });
  assert.deepEqual(svc.settings.get('baseRanks'), {});
  assert.equal(svc.settings.get('gigaDone'), true);
  // each game has its own chat macros
  svc.settings.set('chatMacros', [{ key: 'F1', text: '/hideout', send: true }]);
  svc.settings.set('baseFilter', 'PoE2.filter');
  svc.switchGameFilter('poe2', 'poe1'); svc.settings.set('game', 'poe1');
  assert.equal(svc.settings.get('baseFilter'), 'Mine.filter');
  assert.equal(svc.settings.get('filterDir'), path.join(dir, 'poe1'));
  assert.deepEqual(svc.settings.get('tierPatch'), { moves: { 'currency\tChaos Orb': '__hide__' } });
  assert.deepEqual(svc.settings.get('designer'), { look: 1 });
  assert.equal(svc.settings.get('chatMacros')[0].text, '/exit');
  assert.equal(svc.settings.get('priceReviewLog')[0].moves[0].type, 'cluster');
  svc.switchGameFilter('poe1', 'poe2');
  assert.equal(svc.settings.get('baseFilter'), 'PoE2.filter');
  assert.equal(svc.settings.get('chatMacros')[0].text, '/hideout');
});

test('the Tier designer restyles PoE2 tiers S to E as Tier 1 to 6', () => {
  const designer = require('../src/core/filter/designer');
  const { tierView } = require('../src/core/filter/tiers');
  assert.equal(designer.tierLevel('s'), 1);
  assert.equal(designer.tierLevel('e'), 6);
  assert.equal(designer.tierLevel('exhide'), null);
  assert.equal(designer.tierLevel('t3'), 3);
  const view = tierView(P2);
  const targets = designer.targetsFor(view);
  assert.deepEqual(targets.map((t) => [t.tier, t.level]), [['a', 2], ['c', 4]]);
  const levels = designer.lockTier1(designer.fullLevels(designer.PRESETS[0].levels));
  const r = designer.applyDesign(view, {}, levels);
  assert.ok(r.patch.styles['currency|a'] && r.patch.styles['currency|c']);
});

test('PoE2 item pictures come from PoE2\'s own poe.ninja lists', async () => {
  const asked = [];
  const fetchImpl = async (url) => { asked.push(url); return { ok: true, json: async () => (/type=Currency/.test(url)
    ? { core: { items: [{ id: 'divine', name: 'Divine Orb', image: '/gen/image/poe2-divine.png' }] }, lines: [] }
    : { lines: [{ name: 'Headhunter', icon: 'https://web.poecdn.com/gen/image/hh2.png' }] }) }; };
  const n = createNinja2({ fetchImpl });
  assert.deepEqual(await n.art('L', ['Divine Orb']), { 'Divine Orb': 'https://web.poecdn.com/gen/image/poe2-divine.png' });
  assert.ok(asked.every((u) => u.includes('/poe2/')));
  const u = await n.art('L', ['Headhunter'], { uniques: true });
  assert.equal(u.Headhunter, 'https://web.poecdn.com/gen/image/hh2.png');
});

test('What to farm in PoE2: league mechanics from poe.ninja\'s PoE2 lists, in exalted, with the 7-day change', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ph-p2farm-'));
  const asked = [];
  const fetchImpl = async (url) => {
    asked.push(url);
    const type = /type=(\w+)/.exec(url)?.[1];
    const body = type === 'Currency' ? { core: { primary: 'divine', rates: { exalted: 200 }, items: [{ id: 'divine', name: 'Divine Orb' }] }, lines: [] }
      : type === 'Ritual' ? { core: { primary: 'exalted' }, items: [{ id: 'omen-light', name: 'Omen of Light', image: '/gen/omen.png' }, { id: 'omen-amel', name: 'Omen of Amelioration', image: '/gen/omen2.png' }],
        lines: [{ id: 'omen-light', primaryValue: 300, volumePrimaryValue: 40, sparkline: { totalChange: 50, data: [0, 10, 20, 30, 40, 45, 50] } }, { id: 'omen-amel', primaryValue: 20, volumePrimaryValue: 100, sparkline: { totalChange: -10, data: [0, -5, -10] } }] }
        : { lines: [] };
    return { ok: true, json: async () => body };
  };
  const svc = createServices({ dataDir: path.join(dir, 'data'), secrets: { encrypt: (x) => x, decrypt: (x) => x }, fetchImpl, log: () => {} });
  svc.settings.set('game', 'poe2');
  svc.settings.set('league2', 'Dawn');
  const d = await svc.farmDashboard();
  assert.equal(d.league, 'Dawn');
  assert.equal(d.divine, 200);
  const ritual = d.groups.find((g) => g.name === 'Ritual');
  assert.ok(ritual && ritual.count === 2);
  assert.equal(ritual.top[0].name, 'Omen of Light');
  assert.equal(ritual.top[0].chaos, 300);
  assert.equal(ritual.top[0].change, 50);
  assert.equal(ritual.icon, 'https://web.poecdn.com/gen/omen2.png');
  assert.ok(asked.every((u) => u.includes('/poe2/')), 'only PoE2 lists');
  const g = await svc.farmGroup(ritual.id);
  assert.equal(g.items.length, 2);
});

test('PoE2: the "not in your filter" list and the add-item names come from PoE2 sources only', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ph-p2u-'));
  const fdir = path.join(dir, 'poe2');
  fs.mkdirSync(fdir);
  fs.writeFileSync(path.join(fdir, 'Mine.filter'), P2);
  const urls = [];
  const fetchImpl = async (url) => { urls.push(String(url)); return { ok: true, status: 200, headers: new Map(), json: async () => ({ lines: [], items: [], result: [] }) }; };
  const svc = createServices({ dataDir: path.join(dir, 'data'), secrets: { encrypt: (x) => x, decrypt: () => null }, fetchImpl, log: () => {} });
  svc.switchGameFilter('poe1', 'poe2'); svc.settings.set('game', 'poe2');
  svc.settings.patch({ filterDir: fdir, baseFilter: 'Mine.filter' });
  await svc.unlistedItems('currency');
  const names = await svc.tierSuggest('currency');
  assert.ok(names.includes('Divine Orb'), 'the filter\'s own names');
  const poe1 = urls.filter((u) => (/poe\.ninja/.test(u) && !/\/poe2\//.test(u)) || /\/api\/trade\//.test(u));
  assert.deepEqual(poe1, [], 'no PoE1 poe.ninja or trade lists in PoE2');
});

test('PoE2 collection: a unique ticked with the price check takes its base out of the PoE2 filter, with PoE2 words only', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ph-p2c-'));
  const fdir = path.join(dir, 'poe2');
  fs.mkdirSync(fdir);
  fs.writeFileSync(path.join(fdir, 'Mine.filter'), `${P2}\nShow # $type->uniques $tier->t3\n  Rarity Unique\n  BaseType == "Fine Coat"\n`);
  const urls = [];
  const fetchImpl = async (url) => {
    urls.push(String(url));
    const lines = /type=UniqueArmours/.test(url) ? [{ name: 'Coat of Tests', baseType: 'Fine Coat', exaltedValue: 1, icon: '/i.png' }] : [];
    // GGG's PoE2 item list: the uniques that exist (names and bases)
    const result = String(url).includes('trade2/data/items') ? [{ id: 'armour', label: 'Armour', entries: [{ type: 'Fine Coat', name: 'Coat of Tests', flags: { unique: true } }, { type: 'Fine Coat' }] }] : [];
    return { ok: true, status: 200, headers: new Map(), json: async () => ({ lines, items: [], result }) };
  };
  const svc = createServices({ dataDir: path.join(dir, 'data'), secrets: { encrypt: (x) => x, decrypt: () => null }, fetchImpl, log: () => {} });
  svc.switchGameFilter('poe1', 'poe2'); svc.settings.set('game', 'poe2');
  svc.settings.patch({ filterDir: fdir, baseFilter: 'Mine.filter', league2: 'Test' });
  const list = await svc.collectionList();
  assert.deepEqual(list.uniques.map((u) => [u.name, u.base, u.chaos]), [['Coat of Tests', 'Fine Coat', 1]]);
  const r = await svc.setCollected({ name: 'Coat of Tests', have: true, base: 'Fine Coat' });
  assert.deepEqual(r.hidden, ['Fine Coat']);
  assert.equal(r.base.uniques[0].have, true, 'the price check shows it ticked');
  const out = fs.readFileSync(svc.filters.write(), 'utf8');
  assert.match(out, /^Hide\b[^\n]*\n(\s+\S[^\n]*\n)*?\s+BaseType == "Fine Coat"/m, 'the base is hidden');
  assert.doesNotMatch(out, /Foulborn|Replica/, 'no PoE1-only conditions');
  assert.deepEqual(urls.filter((u) => /poe\.ninja/.test(u) && !/\/poe2\//.test(u)), [], 'no PoE1 lists');
});
