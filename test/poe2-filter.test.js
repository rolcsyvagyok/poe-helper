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
  // Base ranks: the kinds of drop show their tiers, the rest is hidden in maps
  assert.match(out, /Show # Base ranks: normal item level 82\+, tier S\r?\n\tRarity Normal\r?\n\tCorrupted False\r?\n\tMirrored False\r?\n\tItemLevel >= 82\r?\n\tBaseType == [^\n]*"Greatsword"/);
  assert.match(out, /Hide # Base ranks: every other normal, magic and rare base in maps\r?\n\tRarity Normal Magic Rare\r?\n\tAreaLevel >= 65/);
  assert.ok(out.indexOf('tiered rare item level 82+, tier S') < out.indexOf('Base ranks: rare item level 82+, tier S'));
  // your own look for a kind, and a kind that shows nothing
  Object.assign(st, { baseLooks2: { 'normal:i82': { fontSize: 33, text: [1, 2, 3, 255] } }, baseMin2: { 'rare:i82': 'none' } });
  const own = fs.readFileSync(m.write(), 'utf8');
  assert.match(own, /normal item level 82\+, tier A\r?\n(\t[^\n]*\n)*?\tSetFontSize 40\r?\n\tSetTextColor 1 2 3 255/);
  assert.doesNotMatch(own, /Base ranks: rare item level 82\+/);
});

test('poe.ninja lists that price PoE2 filter categories', () => {
  assert.deepEqual(listsForType2('currency->omen'), ['Ritual', 'Fragments']);
  assert.deepEqual(listsForType2('currency'), ['Currency', 'Expedition', 'Abyss', 'Verisium', 'Fragments']);
  assert.deepEqual(listsForType2('currency->leveling'), ['Currency']);
  assert.ok(listsForType2('uniques').includes('UniqueArmours'));
  assert.ok(!listsForType2('uniques').includes('PrecursorTablets'), 'normal tablets are not uniques');
  assert.ok(listsForType2('fragments->generic').includes('PrecursorTablets'), 'tablets are priced with the fragments');
  assert.deepEqual(listsForType2('uniques->special'), []);
  assert.deepEqual(listsForType2('xenotiering'), ['Forgemarks']);
  assert.deepEqual(listsForType2('waystones'), []);
});

test('PoE2 poe.ninja rows are in exalted', async () => {
  const fetchImpl = async (url) => ({ ok: true, json: async () => (/type=Currency/.test(url)
    ? { core: { primary: 'divine', rates: { exalted: 400 }, items: [{ id: 'divine', name: 'Divine Orb' }, { id: 'regal', name: 'Regal Orb' }] }, lines: [{ id: 'regal', primaryValue: 0.001, volumePrimaryValue: 50 }] }
    : { lines: [{ name: 'Headhunter', baseType: 'Heavy Belt', exaltedValue: 9000, listingCount: 3 }] }) });
  const n = createNinja2({ fetchImpl });
  const cur = await n.rows('L', 'Currency');
  assert.deepEqual(cur, [{ name: 'Regal Orb', baseType: null, chaos: 0.4, listingCount: 50000 }]);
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

test('PoE2: FilterBlade\'s unique colours are set up once, and a tier you styled keeps your look', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ph-p2u-'));
  const fdir = path.join(dir, 'poe2');
  fs.mkdirSync(fdir);
  const U = (tier, bases) => `Show # $type->uniques $tier->${tier}\n  Rarity Unique\n  BaseType == ${bases.map((b) => `"${b}"`).join(' ')}\n  SetFontSize 45\n  PlayAlertSound 6 300\n`;
  fs.writeFileSync(path.join(fdir, 'Mine.filter'), `${P2}\n${U('t1', ['Golden Charm', 'Runic Fork'])}\n${U('t2', ['Viper Cap', 'Glass Shank'])}\n${U('multispecialhigh', ['Heavy Belt', 'Gold Ring'])}\n`);
  const svc = createServices({ dataDir: path.join(dir, 'data'), secrets: { encrypt: (x) => x, decrypt: () => null }, fetchImpl: async () => ({ ok: false }), log: () => {} });
  svc.switchGameFilter('poe1', 'poe2'); svc.settings.set('game', 'poe2');
  const mine = { text: [1, 2, 3, 255], background: [4, 5, 6, 255] };
  svc.settings.patch({ filterDir: fdir, baseFilter: 'Mine.filter', tierPatch: { styles: { 'uniques|t2': mine } } });
  svc.tierViewNow();
  const st = svc.settings.get('tierPatch').styles;
  assert.deepEqual(st['uniques|t1'].background, [255, 255, 255, 255], 'S: white');
  assert.equal(st['uniques|t1'].fontSize, 45, 'the filter\'s size stays');
  assert.deepEqual(st['uniques|t1'].icon, { size: 1, shape: 'Star', color: 'Red' });
  assert.deepEqual(st['uniques|multispecialhigh'].icon.color, 'Blue');
  assert.deepEqual(st['uniques|t2'], mine, 'your own look wins');
  assert.equal(svc.settings.get('uniqueLooks2Done'), true);
  assert.deepEqual(st['uniques|multispecialhigh'].background, [175, 96, 37, 255], 'multi-bases: the unique brown');
  // the light orange it was before 3.0.6 turns brown, the rest of the look stays
  const old = { ...st['uniques|multispecialhigh'], background: [234, 178, 90, 255] };
  svc.settings.set('tierPatch', { styles: { ...st, 'uniques|multispecialhigh': old } });
  svc.tierViewNow();
  assert.deepEqual(svc.settings.get('tierPatch').styles['uniques|multispecialhigh'], st['uniques|multispecialhigh']);
  // once: changing it back later isn't undone
  svc.settings.set('tierPatch', { styles: {} });
  svc.tierViewNow();
  assert.deepEqual(svc.settings.get('tierPatch').styles, {});
});

test('PoE2: a design leaves the uniques alone, and ones it painted before get their unique look back once', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ph-p2s-'));
  const fdir = path.join(dir, 'poe2');
  fs.mkdirSync(fdir);
  const red = '  SetTextColor 188 96 37 255\n  SetBorderColor 188 96 37 255\n  SetBackgroundColor 53 13 13 255\n';
  const U = (tier, cond) => `Show # $type->uniques $tier->${tier}\n  Rarity Unique\n  ${cond}\n${red}\n`;
  fs.writeFileSync(path.join(fdir, 'Mine.filter'), P2 + '\n' + U('loreweaverecipe', 'Class == "Rings"') + U('corrupteduniques', 'Corrupted True') + U('t3', 'BaseType == "Gold Ring"') + U('t3boss', 'BaseType == "Fine Belt"') + U('t3b', 'BaseType == "Felt Cap"'));
  const svc = createServices({ dataDir: path.join(dir, 'data'), secrets: { encrypt: (x) => x, decrypt: () => null }, fetchImpl: async () => ({ ok: false }), log: () => {} });
  svc.switchGameFilter('poe1', 'poe2'); svc.settings.set('game', 'poe2');
  const levels = svc.designerState().draft.levels;
  const { text, border, background } = levels[3];
  const mine = { text: [1, 2, 3, 255], background: [4, 5, 6, 255] };
  svc.settings.patch({ filterDir: fdir, baseFilter: 'Mine.filter', tierPatch: { styles: { 'uniques|loreweaverecipe': { text, border, background }, 'uniques|corrupteduniques': mine, 'uniques|t3': { text, border, background } } } });
  svc.tierViewNow();
  let st = svc.settings.get('tierPatch').styles;
  assert.equal(st['uniques|loreweaverecipe'], undefined, 'the design\'s colours are off');
  assert.deepEqual(st['uniques|corrupteduniques'], mine, 'your own look stays');
  assert.deepEqual(st['uniques|t3'].background, [53, 13, 13, 255], 'B+C: the unique look is back');
  svc.designerApply({ levels });
  st = svc.settings.get('tierPatch').styles;
  assert.deepEqual(st['uniques|t3'].background, [53, 13, 13, 255], 'and a design leaves it alone');
  assert.equal(st['uniques|loreweaverecipe'], undefined, 'and leaves unique rings alone');
  assert.match(fs.readFileSync(svc.filters.write(), 'utf8'), /\$tier->loreweaverecipe[^\n]*\n(\s+\S[^\n]*\n)*?\s+SetBackgroundColor 53 13 13 255/);
});

test('PoE2 item descriptions: plain text, no generic socketable line', () => {
  const { descriptions } = require('../scripts/build-descriptions2');
  const d = descriptions({
    a: { name: 'Orb of Alchemy', item_class: 'StackableCurrency', properties: { description: 'Upgrades a [ItemRarity|Normal] or [ItemRarity|Magic] item to a [ItemRarity|Rare] item' } },
    b: { name: 'Some Soul Core', item_class: 'SoulCore', properties: { description: 'Place into an empty [Augment] Socket in a Weapon' } },
    c: { name: 'Omen of X', item_class: 'Omen', properties: { description: 'While this item is active\nprevent loss' } },
  });
  assert.deepEqual(d, { 'Omen of X': 'While this item is active prevent loss', 'Orb of Alchemy': 'Upgrades a Normal or Magic item to a Rare item' });
  const all = require('../src/core/poe2/descriptions2.json');
  assert.match(all['Divine Orb'], /numeric values/);
});

test('PoE2 tier prices: a Chaos Orb is exactly 1c and an Exalted Orb exactly 1 ex, though poe.ninja\'s rates are rounded', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ph-p2r-'));
  const cur = { core: { primary: 'divine', rates: { exalted: 260.7, chaos: 19.15 }, items: [{ id: 'chaos', name: 'Chaos Orb' }, { id: 'greater-chaos-orb', name: 'Greater Chaos Orb' }, { id: 'exalted', name: 'Exalted Orb' }, { id: 'divine', name: 'Divine Orb' }] },
    lines: [{ id: 'exalted', primaryValue: 0.003835 }, { id: 'chaos', primaryValue: 0.05221 }, { id: 'greater-chaos-orb', primaryValue: 0.1498 }, { id: 'divine', primaryValue: 1 }] };
  const fetchImpl = async (url) => ({ ok: true, json: async () => (/type=Currency/.test(url) ? cur : { lines: [] }) });
  const svc = createServices({ dataDir: dir, secrets: { encrypt: (x) => x, decrypt: () => null }, fetchImpl, log: () => {} });
  svc.settings.set('game', 'poe2');
  svc.settings.set('league2', 'L');
  const d = await svc.poe2.tierPriceData('currency');
  const of = (n) => Object.values(d.data).flat().find((r) => r.name === n).chaos;
  assert.equal(of('Chaos Orb'), 1);
  assert.equal(of('Greater Chaos Orb'), 3, 'always 3 Chaos Orbs, not poe.ninja\'s price');
  const t = require('../src/core/poe2/rewards').priceTable([cur]);
  assert.equal(t.get('greater chaos orb'), 3 * t.get('chaos orb'), 'the Expedition price check too');
  assert.equal(of('Exalted Orb'), require('../src/main/poe2').exact(1 / d.chaosEx));
  assert.equal(of('Divine Orb'), d.divine);
});

test('PoE2: tier prices saved at the old defaults become the new ones once, your own prices stay', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ph-p2d-'));
  const mk = () => createServices({ dataDir: dir, secrets: { encrypt: (x) => x, decrypt: () => null }, fetchImpl: async () => ({ ok: false }), log: () => {} });
  const categories = { currency: { thresholds: { s: '1 div', a: '5c', b: '1c', c: '0.2c', d: '0.1c' } }, 'currency->omen': { thresholds: { s: '2 div', d: '0.1c' } }, uniques: { thresholds: { t1: '1 div', t2: '5c', t3: '1c', hideable: '0.2c' } } };
  fs.writeFileSync(path.join(dir, 'settings.json'), JSON.stringify({ game: 'poe2', priceReview: { categories } }));
  let c = mk().settings.get('priceReview').categories;
  assert.deepEqual(c.currency.thresholds, { s: '1 div', a: '0.5 div', b: '0.3 div', c: '1c', d: '1 ex' });
  assert.deepEqual(c['currency->omen'].thresholds, { s: '2 div', d: '0.1c' });
  assert.deepEqual(c.uniques.thresholds, { t1: '1 div', t2: '0.5 div', t3: '1c', hideable: '1 ex' });
  // typed back later: kept
  const svc = mk();
  svc.settings.get('priceReview').categories.currency.thresholds.d = '0.1c';
  svc.settings.save();
  c = mk().settings.get('priceReview').categories;
  assert.equal(c.currency.thresholds.d, '0.1c');
});

test('PoE2 exchange lists: listingCount is how many were sold, not their worth in divines', async () => {
  const cur = { core: { primary: 'divine', rates: { exalted: 260 }, items: [{ id: 'oak', name: 'Idol of Oak' }, { id: 'pcr', name: 'Perfect Charging Rune' }] },
    lines: [{ id: 'oak', primaryValue: 0.04, volumePrimaryValue: 1.28 }, { id: 'pcr', primaryValue: 1.67, volumePrimaryValue: 1.67 }] };
  const n = createNinja2({ fetchImpl: async () => ({ ok: true, json: async () => cur }) });
  const r = await n.rows('L', 'Idols');
  assert.deepEqual(r.map((x) => x.listingCount), [32, 1]);
});

test('PoE2 tier prices: a list shared by categories gives each only its own items', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ph-p2o-'));
  const L = { Currency: ['Chaos Orb'], Fragments: ['Shattered Triskelion', 'Head of the King', 'Origin Core', 'Azmeri Reliquary Key'], Expedition: ['Void Flux', 'Thaumaturgic Flux (Level 20)', 'Expedition Logbook'], Abyss: ['Ancient Rib', "Kurgal's Gaze"] };
  const fetchImpl = async (url) => {
    const names = L[/type=(\w+)/.exec(url)?.[1]] || [];
    const id = (n) => (n === 'Chaos Orb' ? 'chaos' : n);
    return { ok: true, json: async () => ({ core: { primary: 'exalted' }, items: names.map((name) => ({ id: id(name), name })), lines: names.map((n) => ({ id: id(n), primaryValue: 10, volumePrimaryValue: 1000 })) }) };
  };
  const svc = createServices({ dataDir: dir, secrets: { encrypt: (x) => x, decrypt: () => null }, fetchImpl, log: () => {} });
  svc.settings.set('game', 'poe2');
  svc.settings.set('league2', 'L');
  const of = async (type) => Object.values((await svc.poe2.tierPriceData(type)).data).flat().map((r) => r.name);
  assert.deepEqual(await of('currency'), ['Chaos Orb', 'Void Flux', 'Thaumaturgic Flux (Level 20)', 'Ancient Rib', 'Shattered Triskelion']);
  assert.deepEqual(await of('currency->omen'), ['Head of the King']);
  assert.deepEqual(await of('sockets->general'), ["Kurgal's Gaze"]);
  assert.ok((await of('fragments->generic')).includes('Origin Core'), 'fragments keep the whole list');
});

test('each game keeps its own theme, and Breach and Conquerors never show in PoE1, nor the removed Atlas', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ph-look-'));
  const svc = createServices({ dataDir: dir, secrets: { encrypt: (x) => x, decrypt: () => null }, log: () => {} });
  const to = (from, g) => { svc.switchGameFilter(from, g); svc.settings.set('game', g); return svc.settings.get('uiTheme'); };
  svc.settings.set('uiTheme', 'abyss');
  assert.equal(to('poe1', 'poe2'), 'abyss', 'nothing picked there yet: the look stays');
  svc.settings.set('uiTheme', 'breach');
  assert.equal(to('poe2', 'poe1'), 'abyss');
  assert.equal(to('poe1', 'poe2'), 'breach');
  const shared = svc.exportAppSettings();
  svc.settings.set('gameFilters', {});
  assert.equal(to('poe2', 'poe1'), 'midnight', 'no PoE1 look known: the default, not Breach');
  svc.importAppSettings(shared);
  assert.equal(svc.settings.get('uiTheme'), 'midnight');
  svc.settings.set('gameFilters', {});
  svc.settings.set('game', 'poe2');
  svc.settings.set('uiTheme', 'conquerors');
  assert.equal(to('poe2', 'poe1'), 'midnight');
  svc.settings.set('uiTheme', 'atlas');
  svc.settings.set('gameFilters', { poe2: { uiTheme: 'atlas' } });
  const again = createServices({ dataDir: dir, secrets: { encrypt: (x) => x, decrypt: () => null }, log: () => {} });
  assert.equal(again.settings.get('uiTheme'), 'midnight');
  assert.equal(again.settings.get('gameFilters').poe2.uiTheme, undefined);
});

test('PoE2 chancing bases: green once, the two belts in by default, and above Base ranks when white', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ph-p2c-'));
  const fdir = path.join(dir, 'poe2');
  fs.mkdirSync(fdir);
  const C = (tier, base) => `Show # $type->chancing $tier->${tier}\n  Rarity Normal\n  BaseType == "${base}"\n  SetBackgroundColor 9 9 9 255\n\n`;
  fs.writeFileSync(path.join(fdir, 'Mine.filter'), P2 + '\n' + C('chancea', 'Heavy Belt') + C('chanceany', 'Silver Charm'));
  const svc = createServices({ dataDir: path.join(dir, 'data'), secrets: { encrypt: (x) => x, decrypt: () => null }, fetchImpl: async () => ({ ok: false }), log: () => {} });
  svc.switchGameFilter('poe1', 'poe2'); svc.settings.set('game', 'poe2');
  const levels = svc.designerState().draft.levels;
  const { text, border, background } = levels[3];
  const mine = { text: [1, 2, 3, 255], background: [4, 5, 6, 255] };
  svc.settings.patch({ filterDir: fdir, baseFilter: 'Mine.filter', tierPatch: { styles: { 'chancing|chancea': { text, border, background }, 'chancing|chanceany': mine } } });
  const bases = () => svc.tierViewNow().types.find((t) => t.type === 'chancing').tiers.find((t) => t.tier === 'chancea').bases;
  assert.deepEqual([...bases()].sort(), ['Heavy Belt', 'Utility Belt']);
  svc.designerApply({ levels });
  const st = svc.settings.get('tierPatch').styles;
  assert.deepEqual(st['chancing|chancea'].background, [0, 50, 0, 255], 'green, and a design leaves it alone');
  assert.deepEqual(st['chancing|chanceany'], mine, 'your own look stays');
  // moved out by hand: not put back
  svc.moveBases('chancing', ['Utility Belt'], 'chanceany');
  assert.deepEqual(bases(), ['Heavy Belt']);
  // whatever its tier on Base ranks, a white one hits the chance rule; a rare one still goes by its tier
  svc.settings.patch({ priceMoves2: { i82: { 'Heavy Belt': 'S' } } });
  const f = require('../src/core/filter/parser').parse(fs.readFileSync(svc.filters.write(), 'utf8'));
  const hit = (rarity) => require('../src/core/filter/matcher').explain(f, { rarity, baseType: 'Heavy Belt', typeLine: 'Heavy Belt', itemClass: 'Belts', itemLevel: 82, flags: {} });
  assert.match(hit('Normal').comment, /chancing/);
  assert.match(hit('Rare').comment, /Base ranks: rare/);
});

test('poe2: the Ritual option switches its own line in the game config and nothing else', () => {
  const { CONFIG, ritualFilter, setRitualFilter } = require('../src/core/poe2/ritual-filter');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ritual-'));
  assert.equal(ritualFilter(null), null);
  assert.equal(ritualFilter(dir), null);
  assert.throws(() => setRitualFilter(dir, true), /Start the game once/);
  const ini = (v) => Buffer.from(`\ufeff[UI]\r\nitem_filter=Szűrő.filter\r\napply_item_filter_to_ritual=${v}\r\nx=1\r\n`, 'utf8');
  fs.writeFileSync(path.join(dir, CONFIG), ini(false));
  assert.equal(ritualFilter(dir), false);
  setRitualFilter(dir, true);
  assert.deepEqual(fs.readFileSync(path.join(dir, CONFIG)), ini(true));
  assert.equal(ritualFilter(dir), true);
  fs.rmSync(dir, { recursive: true });
});
