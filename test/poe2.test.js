'use strict';
// Path of Exile 2 price check: reading PoE2 items, matching mods to the trade2 stat list, the search, prices.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const T2 = require('../src/core/poe2/trade2');
const { createNinja2 } = require('../src/core/poe2/ninja2');

const fx = (n) => fs.readFileSync(path.join(__dirname, 'fixtures', 'poe2', `${n}.txt`), 'utf8');
// a few entries in the shape of GET /api/trade2/data/stats
const E = (id, text) => ({ id, text, type: id.split('.')[0] });
const STATS = { result: [
  { id: 'pseudo', entries: [E('pseudo.pseudo_total_elemental_resistance', '+#% total Elemental Resistance'), E('pseudo.pseudo_total_life', '+# total maximum Life')] },
  { id: 'explicit', entries: [
    E('explicit.stat_phys', '#% increased Physical Damage'), E('explicit.stat_addphys', 'Adds # to # Physical Damage'), E('explicit.stat_addcold', 'Adds # to # Cold Damage'),
    E('explicit.stat_attr', '#% increased Attribute Requirements'), E('explicit.stat_proj', '# to Level of all Projectile Skills'), E('explicit.stat_leech', 'Leeches #% of Physical Damage as Mana'),
    E('explicit.stat_ms', '#% increased Movement Speed'), E('explicit.stat_es', '#% increased Energy Shield'), E('explicit.stat_fes', '# to maximum Energy Shield (Local)'), E('explicit.stat_fes2', '# to maximum Energy Shield'),
    E('explicit.stat_fire', '#% to Fire Resistance'), E('explicit.stat_light', '#% to Lightning Resistance'), E('explicit.stat_mana', '# to maximum Mana'), E('explicit.stat_int', '# to Intelligence'),
    E('explicit.stat_spirit1', '# to Spirit'), E('explicit.stat_spirit2', '# to Spirit'),
    E('explicit.stat_manakill_jewel', 'Recover #% of maximum Mana on Kill (Jewel)'), E('explicit.stat_manakill', 'Recover #% of maximum Mana on Kill')] },
  { id: 'desecrated', entries: [E('desecrated.stat_fes', '# to maximum Energy Shield (Local)')] },
  { id: 'rune', entries: [E('rune.stat_phys', '#% increased Physical Damage'), E('rune.stat_ms', '#% increased Movement Speed'), E('rune.stat_aees', '#% increased Armour, Evasion and Energy Shield')] },
  { id: 'crafted', entries: [E('crafted.stat_spirit', '# to Spirit')] },
] };

test('poe2: a rare bow, its runes, DPS and the mods that start ticked', () => {
  const it = T2.parseItem2(fx('bow'));
  assert.equal(it.category, 'weapon.bow');
  assert.deepEqual(it.mods.rune, ['40% increased Physical Damage']);
  assert.equal(it.runeSockets, 2);
  assert.deepEqual(T2.weaponDps2(it), { pdps: 279.6, edps: 68.4, cdps: 0, dps: 348, aps: 1.2 });
  const r = T2.prepareSearch2(STATS, it);
  const on = r.mods.filter((m) => m.enabled).map((m) => m.text);
  assert.deepEqual(on, ['+3 to Level of all Projectile Skills', 'Leeches 4.02% of Physical Damage as Mana']);
  const proj = r.mods.find((m) => /Projectile/.test(m.text));
  assert.equal(proj.min, 2); // whole numbers stay whole
  const attr = r.mods.find((m) => /Attribute/.test(m.text));
  assert.deepEqual([attr.value, attr.max], [-35, -31]); // reduced: searched as at most -31% increased
  assert.ok(r.props.dps.kinds.phys.on);
  const q = T2.buildQuery2(it, r.mods, r.props).query;
  assert.equal(q.type, 'Expert Composite Bow');
  assert.deepEqual(q.filters.type_filters.filters.category, { option: 'weapon.bow' });
  assert.deepEqual(q.filters.equipment_filters.filters.pdps, { min: 251 });
  assert.deepEqual(q.stats[0].filters.map((f) => f.id), ['explicit.stat_proj', 'explicit.stat_leech']);
});

test('poe2: boots with a desecrated mod, totals and a stat listed twice', () => {
  const it = T2.parseItem2(fx('boots'));
  assert.deepEqual(it.mods.desecrated, ['+47 to maximum Energy Shield']);
  const r = T2.prepareSearch2(STATS, it);
  const total = r.mods.find((m) => m.id === 'pseudo.pseudo_total_elemental_resistance');
  assert.equal(total.value, 63);
  assert.ok(total.enabled);
  const spirit = r.mods.find((m) => /Spirit/.test(m.text));
  assert.equal(spirit.group, 'crafted');
  const des = r.mods.find((m) => m.desecrated);
  assert.equal(des.ids[0], 'explicit.stat_fes'); // searched as any such mod, not desecrated only
  assert.ok(des.hidden); // counted in the energy shield
  assert.deepEqual(r.props.defence.map((d) => [d.key, d.value]), [['es', 203]]);
  // "+# to Spirit" is listed twice: the search takes either
  const two = T2.prepareSearch2(STATS, { ...it, mods: { explicit: ['+20 to Spirit'] }, modMeta: {} });
  const row = two.mods.find((m) => /Spirit/.test(m.text));
  assert.equal(row.ids.length, 2);
  row.enabled = true;
  const q = T2.buildQuery2(it, [row], {}).query;
  assert.equal(q.stats[1].type, 'count');
  assert.equal(q.stats[1].filters.length, 2);
});

test('poe2: a magic item\'s base, a waystone and a unique', () => {
  const staff = T2.parseItem2(fx('staff'), { bases: ['Ashen Staff', 'Staff'] });
  assert.equal(staff.baseType, 'Ashen Staff');
  const way = T2.parseItem2(fx('waystone'));
  assert.equal(way.waystoneTier, 15);
  const rw = T2.prepareSearch2(STATS, way);
  assert.deepEqual([rw.props.mapTier.min, rw.props.mapTier.max, rw.props.corrupted], [15, 15, 'yes']);
  assert.ok(rw.mods.every((m) => !m.enabled));
  const hh = T2.parseItem2(fx('headhunter'));
  const rh = T2.prepareSearch2(STATS, hh);
  const q = T2.buildQuery2(hh, rh.mods, rh.props).query;
  assert.deepEqual([q.name, q.type], ['Headhunter', 'Heavy Belt']);
  assert.deepEqual(q.filters.type_filters.filters.rarity, { option: 'unique' });
});

test('poe2: poe.ninja prices in exalted orbs', async () => {
  const lists = {
    Currency: { core: { primary: 'divine', rates: { exalted: 140 }, items: [{ id: 'divine', name: 'Divine Orb' }, { id: 'annul', name: 'Orb of Annulment' }] }, lines: [{ id: 'annul', primaryValue: 0.05 }] },
    UniqueAccessories: { lines: [{ name: 'Headhunter', baseType: 'Heavy Belt', exaltedValue: 4200, listingCount: 30 }] },
  };
  const fetchImpl = async (url) => ({ ok: true, json: async () => lists[/type=(\w+)/.exec(url)[1]] || { lines: [] } });
  const n = createNinja2({ fetchImpl, cache: null });
  assert.equal(await n.divineInEx('L'), 140);
  const annul = await n.price({ rarity: 'Currency', itemClass: 'Stackable Currency', typeLine: 'Orb of Annulment' }, 'L');
  assert.equal(annul.ex, 7);
  const hh = await n.price({ rarity: 'Unique', name: 'Headhunter', baseType: 'Heavy Belt', itemClass: 'Belts', flags: {} }, 'L');
  assert.equal(hh.ex, 4200);
});

test('poe2: unique lists priced in divine (primaryValue, no exaltedValue)', async () => {
  const core = { primary: 'divine', rates: { exalted: 250 } };
  const lists = { Currency: { core, lines: [] }, UniqueCharms: { core, lines: [{ name: 'Rite of Passage', baseType: 'Golden Charm', primaryValue: 116, listingCount: 221,
    levelRequired: 22, flavourText: 'Old words', explicitModifiers: [{ text: '+20% to [Fire|Fire Resistance]' }, { text: 'Gain [Onslaught]' }] }] } };
  const fetchImpl = async (url) => ({ ok: true, json: async () => lists[/type=(\w+)/.exec(url)[1]] || { lines: [] } });
  const n = createNinja2({ fetchImpl, cache: null });
  const row = (await n.rows('L', 'UniqueCharms'))[0];
  assert.equal(row.chaos, 29000, '116 divine is 29000 exalted, not 116');
  assert.deepEqual([row.explicit, row.level, row.flavour], [['+20% to Fire Resistance', 'Gain Onslaught'], 22, 'Old words'], 'the mods for the hover card, plain text');
  const p = await n.price({ rarity: 'Unique', name: 'Rite of Passage', baseType: 'Golden Charm', itemClass: 'Charms', flags: {} }, 'L');
  assert.equal(p.ex, 29000);
});

test('poe2: listings in exalted orbs', () => {
  const r = T2.summarizeListings2({ result: [
    { listing: { price: { amount: 2, currency: 'divine' }, account: { name: 'a' } } },
    { listing: { price: { amount: 50, currency: 'exalted' }, account: { name: 'b', online: {} } } },
  ] }, { divineEx: 140 });
  assert.deepEqual([r.min, r.prices[0].currency, r.prices[1].currency], [50, 'div', 'ex']);
});

test('poe2 trade: traps are weapons; attribute totals; Crafting base / Quick price / Broad', () => {
  const S = { result: [...STATS.result, { id: 'fractured', entries: [E('fractured.stat_phys', '#% increased Physical Damage')] },
    { id: 'explicit', entries: [E('explicit.stat_dex', '# to Dexterity'), E('explicit.stat_acc', '# to Accuracy Rating')] }] };
  const text = ['Item Class: Traps', 'Rarity: Rare', 'Gale Material', 'Urn Trap', '--------', 'Physical Damage: 22-41', 'Attacks per Second: 1.84', '--------',
    'Item Level: 17', '--------', '91% increased Physical Damage (fractured)', '+10 to Intelligence', '+6 to Dexterity', '+22 to Accuracy Rating'].join('\n');
  const it = T2.parseItem2(text);
  assert.strictEqual(it.category, 'weapon.trap');
  const r = T2.prepareSearch2(S, it, { tolerance: 0 });
  assert.strictEqual(r.presets.active, 'quick');
  assert.strictEqual(r.mods, r.presets.quick.mods);
  const on = (P) => P.mods.filter((m) => m.enabled).map((m) => m.text);
  assert.deepStrictEqual(on(r.presets.quick), ['+10 to Intelligence', '+6 to Dexterity']);
  assert.strictEqual(r.presets.quick.props.dps.kinds.phys.on, true);
  assert.strictEqual(r.presets.broad.mods.find((m) => m.text === '+10 to Intelligence').min, 9);
  assert.deepStrictEqual(on(r.presets.base), ['91% increased Physical Damage']);
  assert.ok(!r.presets.base.mods.find((m) => m.enabled).hidden);
  assert.deepStrictEqual([r.presets.base.props.ilvl.on, r.presets.base.props.dps.on], [true, false]);
  assert.deepStrictEqual(r.mods.filter((m) => m.group === 'pseudo').map((m) => [m.id, m.value, m.enabled]), [
    ['pseudo.pseudo_total_dexterity', 6, false], ['pseudo.pseudo_total_intelligence', 10, false], ['pseudo.pseudo_total_attributes', 16, false]]);
  // the fractured mod again, fractured or not (the explicit stat), never ticked to start
  const any = r.mods.find((m) => m.fracAny);
  assert.deepStrictEqual([any.id, any.text, any.enabled, !!any.hidden], ['explicit.stat_phys', '91% increased Physical Damage', false, false]);
  assert.strictEqual(r.presets.base.mods.find((m) => m.fracAny).enabled, false);
  // the weapon's own crit and attack speed, searched when ticked
  assert.deepStrictEqual([r.props.aps.min, r.props.aps.on], [1.84, false]);
  const q = T2.buildQuery2(it, r.mods, { ...r.props, aps: { ...r.props.aps, on: true } });
  assert.deepStrictEqual(q.query.filters.equipment_filters.filters.aps, { min: 1.84 });
  // a unique has nothing to choose
  assert.strictEqual(T2.prepareSearch2(S, { ...it, rarity: 'Unique' }).presets, null);
});

test('a phys weapon shows its most physical DPS: 20% quality and an Iron Rune in each socket', () => {
  const raw = T2.prepareSearch2([], T2.parseItem2(fx('trap-rare'))).props.dps.values;
  assert.equal(raw.phys, 259.3);
  assert.equal(raw.physMax, 361);
  // its own row, unticked; ticked it searches that physical DPS
  const it = T2.parseItem2(fx('trap-rare'));
  const r = T2.prepareSearch2([], it);
  assert.deepStrictEqual(r.props.dps.kinds.physMax, { on: false, min: 361 });
  r.props.dps.kinds.physMax.on = true;
  assert.deepStrictEqual(T2.buildQuery2(it, r.mods, r.props).query.filters.equipment_filters.filters.pdps, { min: 361 });

  assert.equal(raw.physMaxRunes, 2);
  // already Q20 with two 18% runes: nothing more to get
  assert.equal(T2.prepareSearch2([], T2.parseItem2(fx('trap-finished'))).props.dps.values.physMax, undefined);
});

test('armour shows its most energy shield: 20% quality and an Iron Rune in each socket', () => {
  const it = T2.parseItem2(fx('helmet-es-rare'));
  const r = T2.prepareSearch2([], it);
  const max = r.props.defence.find((d) => d.crafted);
  assert.deepStrictEqual([max.key, max.value, max.on, max.note], ['es', 415, false, ' (20% quality, 1 Iron Rune)']);
  // ticked, it searches the higher of the two energy shield numbers
  max.on = true;
  assert.deepStrictEqual(T2.buildQuery2(it, r.mods, r.props).query.filters.equipment_filters.filters.es, { min: 415 });
});

test('armour and evasion get their crafted max too: a body armour has 2 sockets', () => {
  const it = T2.parseItem2(fx('body-arev-rare'));
  const max = T2.prepareSearch2([], it).props.defence.filter((d) => d.crafted).map((d) => [d.key, d.value, d.note]);
  // now ×1.68 (50% + 18% rune) ×1.1 (Q10); best ×1.86 (50% + 2 × 18%) ×1.2 (Q20)
  assert.deepStrictEqual(max, [['ar', 184, ' (20% quality, 2 Iron Runes)'], ['ev', 117, ' (20% quality, 2 Iron Runes)']]);
});

test('a magic item on a base the trade list lacks still finds its base (Balanced Longsword, not Longsword)', () => {
  const it = T2.parseItem2(fx('sword-magic'), { bases: ['Ornate Longsword'] });
  assert.deepStrictEqual([it.baseType, it.baseKnown], ['Balanced Longsword', false]);
  const r = T2.prepareSearch2([], it);
  assert.equal(T2.buildQuery2(it, r.mods, r.props).query.type, 'Balanced Longsword');
});

test('a magic item searches magic items, with its mods', () => {
  const item = T2.parseItem2(fx('amulet-magic'));
  const s = T2.prepareSearch2([], item);
  assert.equal(s.presets.active, 'quick');
  assert.deepEqual(T2.buildQuery2(item, s.mods, s.props).query.filters.type_filters.filters.rarity, { option: 'magic' });
});

test('poe2: a jewel mod searches the site\'s (Jewel) stat, other items the plain one', () => {
  const ids = (category) => T2.prepareSearch2(STATS, { category, rarity: 'Rare', mods: { explicit: ['Recover 1% of maximum Mana on Kill'] }, modMeta: {} }).mods.find((m) => /Mana on Kill/.test(m.text)).ids;
  assert.deepEqual(ids('jewel'), ['explicit.stat_manakill_jewel']);
  assert.deepEqual(ids('accessory.ring'), ['explicit.stat_manakill']);
});

test('poe2: an Exceptional white base searches the plain base name', () => {
  const it = T2.parseItem2('Item Class: Daggers\nRarity: Normal\nExceptional Hexed Blade\n--------\nPhysical Damage: 20-42\n--------\nSockets: S S \n--------\nItem Level: 79\n');
  assert.equal(it.baseType, 'Hexed Blade');
  const s = T2.prepareSearch2(STATS, it);
  assert.equal(T2.buildQuery2(it, s.mods, s.props).query.type, 'Hexed Blade');
});

test('poe2: a saved poe.ninja list is read however old, without asking poe.ninja', async () => {
  const store = new Map();
  const cache = { get: (k) => store.get(k) || null, isFresh: (k, ms) => store.has(k) && Date.now() - store.get(k).savedAt < ms, set: (k, data) => store.set(k, { savedAt: Date.now(), data }) };
  let asked = 0;
  const n = createNinja2({ fetchImpl: async () => { asked++; return { ok: true, json: async () => ({ lines: [] }) }; }, cache });
  assert.equal(n.savedExchange('L', 'Currency'), null);
  const list = { core: { primary: 'exalted', items: [{ id: 'divine', name: 'Divine Orb' }] }, lines: [{ id: 'divine', primaryValue: 150 }] };
  store.set('ninja2_ex_L_Currency', { savedAt: Date.now() - 5 * 60 * 60 * 1000, data: list }); // 5 hours old
  const s = n.savedExchange('L', 'Currency');
  assert.equal(s.data, list); assert.ok(Date.now() - s.savedAt > 4 * 60 * 60 * 1000);
  assert.equal(n.divineFrom(s.data), 150);
  assert.equal(asked, 0);
  assert.equal(n.divineFrom({ core: { primary: 'divine', rates: { exalted: 140 } } }), 140);
  // a Chaos Orb in exalted, for pricing the loot filter in chaos
  assert.equal(n.chaosFrom({ core: { primary: 'divine', rates: { exalted: 210, chaos: 25 } } }), 8.4);
  assert.equal(n.chaosFrom({ core: { primary: 'exalted' }, lines: [{ id: 'chaos', primaryValue: 7 }] }), 7);
  assert.equal(n.chaosFrom({ core: { primary: 'exalted', rates: { chaos: 0.125 } } }), 8);
});

test('poe2: energy shield and movement speed totals, sanctified', () => {
  const it = { category: 'armour.boots', rarity: 'Rare', baseType: 'Silk Slippers', flags: { sanctified: true },
    mods: { implicit: [], explicit: ['30% increased Movement Speed', '+40 to maximum Energy Shield'], rune: ['5% increased Movement Speed'] }, modMeta: {} };
  const s = T2.prepareSearch2(STATS, it);
  const ms = s.mods.find((m) => m.id === 'pseudo.pseudo_increased_movement_speed');
  assert.equal(ms.value, 35);
  assert.ok(ms.enabled);
  // the boots' own ES is local: their Energy Shield filter, not a total
  assert.ok(!s.mods.some((m) => m.id === 'pseudo.pseudo_total_energy_shield'));
  assert.equal(s.props.sanctified, 'yes');
  const q = T2.buildQuery2(it, s.mods, s.props).query;
  assert.deepEqual(q.filters.misc_filters.filters.sanctified, { option: 'true' });
  // an amulet's ES is global
  const am = T2.prepareSearch2(STATS, { category: 'accessory.amulet', rarity: 'Rare', mods: { explicit: ['+25 to maximum Energy Shield'] }, modMeta: {} });
  assert.equal(am.mods.find((m) => m.id === 'pseudo.pseudo_total_energy_shield')?.value, 25);
});

test('poe2: an unidentified unique is searched by its base, then as the unique you pick', () => {
  const text = 'Item Class: Rings\nRarity: Unique\nPrismatic Ring\n--------\nRequires: Level 35\n--------\nItem Level: 80\n--------\nUnidentified\n';
  const it = T2.parseItem2(text);
  assert.ok(it.flags.unidentified);
  const r = T2.prepareSearch2(STATS, it);
  assert.equal(r.props.uniqueName, undefined); // its name line is the base, not a unique's name
  let q = T2.buildQuery2(it, r.mods, r.props).query;
  assert.equal(q.name, undefined);
  assert.equal(q.type, 'Prismatic Ring');
  assert.deepEqual(q.filters.type_filters.filters.rarity, { option: 'unique' });
  assert.deepEqual(q.filters.misc_filters.filters.identified, { option: 'false' });
  const items = { result: [{ id: 'accessory', entries: [{ type: 'Prismatic Ring' }, { name: 'Snakepit', type: 'Prismatic Ring', flags: { unique: true } }, { name: 'Ventor\'s Gamble', type: 'Gold Ring', flags: { unique: true } }] }] };
  assert.deepEqual(require('../src/core/trade').uniqueNames(items, it.baseType || it.typeLine), ['Snakepit']);
  q = T2.buildQuery2(it, r.mods, { ...r.props, uniqueName: 'Snakepit' }).query;
  assert.deepEqual([q.name, q.type], ['Snakepit', 'Prismatic Ring']);
});

test('poe2: a unique ticks its rolls that vary, a perfect roll at its value', () => {
  const stats = { result: [{ id: 'explicit', entries: [{ id: 'explicit.stat_448592698', text: '+# to Level of all Summon Spectre Skills', type: 'explicit' }] }] };
  const text = ['Item Class: Jewels', 'Rarity: Unique', 'Prism of Belief', 'Diamond', '--------', 'Limited to: 1', '--------', 'Item Level: 76', '--------',
    '{ Unique Modifier }', '+2(1-2) to Level of all Summon Spectre Skills', '--------', 'Corrupted'].join('\n');
  const lvl = (t) => T2.prepareSearch2(stats, T2.parseItem2(t)).mods.find((m) => /Spectre/.test(m.text));
  assert.deepEqual([lvl(text).enabled, lvl(text).min], [true, 2]);
  assert.equal(lvl(text.replace('+2(1-2)', '+1(1-2)')).enabled, false); // the lowest roll narrows nothing
});

test('poe2: a unique with more than 3 rolls ticks its 3 best', () => {
  const E = (id, text) => ({ id, text, type: 'explicit' });
  const stats = { result: [{ id: 'explicit', entries: [E('explicit.ms', '#% increased Movement Speed'), E('explicit.es', '#% increased Energy Shield'),
    E('explicit.life', '# to maximum Life'), E('explicit.mana', '# to maximum Mana'), E('explicit.res', '#% increased Reservation Efficiency of Skills which create Undead Minions')] }] };
  const text = ['Item Class: Boots', 'Rarity: Unique', 'Bones of Ullr', 'Lattice Sandals', '--------', 'Item Level: 80', '--------',
    '{ Unique Modifier }', '12(5-15)% increased Movement Speed', '{ Unique Modifier }', '50(40-60)% increased Energy Shield',
    '{ Unique Modifier }', '+27(20-40) to maximum Life', '{ Unique Modifier }', '+35(20-40) to maximum Mana',
    '{ Unique Modifier }', '28(20-30)% increased Reservation Efficiency of Skills which create Undead Minions'].join('\n');
  const on = T2.prepareSearch2(stats, T2.parseItem2(text)).mods.filter((m) => m.enabled).map((m) => m.text.match(/Movement|Shield|Life|Mana|Reservation/)[0]);
  assert.deepEqual(on.sort(), ['Mana', 'Movement', 'Reservation']);
  // a stat no rare can roll is ticked even with a poor roll; the other two slots go to the best rolls
  const low = T2.prepareSearch2(stats, T2.parseItem2(text.replace('28(20-30)', '22(20-30)'))).mods.filter((m) => m.enabled).map((m) => m.text.match(/Movement|Shield|Life|Mana|Reservation/)[0]);
  assert.deepEqual(low.sort(), ['Mana', 'Movement', 'Reservation']);
});
test('poe2: a magic item searches magic ones, or rares too when unticked', () => {
  const it = T2.parseItem2(fx('sword-magic'));
  const r = T2.prepareSearch2({ result: [] }, it);
  assert.deepEqual(r.props.magicOnly, { show: true, on: true });
  assert.ok(['base', 'quick', 'broad'].every((k) => r.presets[k].props.magicOnly));
  const rarity = (props) => T2.buildQuery2(it, r.mods, props).query.filters.type_filters.filters.rarity.option;
  assert.equal(rarity(r.props), 'magic');
  assert.equal(rarity({ ...r.props, magicOnly: { show: true, on: false } }), 'nonunique');
});
test('poe2: a normal item searches normal ones, or any rarity when unticked', () => {
  const it = T2.parseItem2(fx('sword-magic').replace(/Rarity: Magic\r?\nFlaring Balanced Longsword of the Desperate/, 'Rarity: Normal\nBalanced Longsword'));
  const r = T2.prepareSearch2({ result: [] }, it);
  assert.deepEqual(r.props.normalOnly, { show: true, on: true });
  const rarity = (props) => T2.buildQuery2(it, r.mods, props).query.filters.type_filters.filters.rarity.option;
  assert.equal(rarity(r.props), 'normal');
  assert.equal(rarity({ ...r.props, normalOnly: { show: true, on: false } }), 'nonunique');
});

test('poe2: a rare with an open prefix can be searched by it, desecrated mods taking their slot', () => {
  const text = ['Item Class: Boots', 'Rarity: Rare', 'Plague Span', 'Elaborate Sandals', '--------', 'Item Level: 62', '--------',
    '{ Prefix Modifier "Dauntless" (Tier: 3) — Energy Shield }', '70(68-79)% increased Energy Shield',
    '{ Prefix Modifier "Blazing" (Tier: 1) — Energy Shield }', '+58(48-60) to maximum Energy Shield',
    '{ Suffix Modifier "of the Drake" (Tier: 6) — Elemental, Fire, Resistance }', '+16(16-20)% to Fire Resistance',
    '{ Suffix Modifier "of the Yeti" (Tier: 5) — Elemental, Cold, Resistance }', '+24(21-25)% to Cold Resistance'].join('\n');
  const open = (t) => T2.prepareSearch2({ result: [] }, T2.parseItem2(t)).mods.filter((m) => /empty/.test(m.id || '')).map((m) => [m.id.split('_')[4], m.min, m.enabled]);
  assert.deepEqual(open(text), [['prefix', 1, false], ['suffix', 1, false]]);
  const des = text + '\n{ Desecrated Prefix Modifier "Hale" (Tier: 1) — Life }\n+30(20-40) to maximum Life';
  assert.deepEqual(open(des), [['suffix', 1, false]]);
});

test('poe2: price check rules from PoE1 (jewel base, fractured, item level cap, enchants, waystones, charms, overquality)', () => {
  const E = (id, text, type = 'explicit') => ({ id, text, type });
  const stats = { result: [{ id: 'explicit', entries: [E('explicit.melee', '#% increased Melee Damage'), E('explicit.fire', '+#% to Fire Resistance'), E('explicit.life', '+# to maximum Life'),
    E('explicit.lifeuse', 'Recover # Life when Used'), E('explicit.dur', '#% increased Duration')] }, { id: 'enchant', entries: [E('enchant.minion', '+# to Level of all Minion Skills', 'enchant')] }] };
  const prep = (lines) => { const it = T2.parseItem2(lines.join('\n')); return { it, r: T2.prepareSearch2(stats, it) }; };
  const q = (it, r) => T2.buildQuery2(it, r.mods, r.props).query.filters;
  // a rare jewel: its base is ticked; item level 84 is searched as 82 (no mod needs more)
  let { it, r } = prep(['Item Class: Jewels', 'Rarity: Rare', 'Dread Eye', 'Ruby', '--------', 'Item Level: 84', '--------', '{ Prefix Modifier "Fierce" (Tier: 2) }', '15(13-15)% increased Melee Damage']);
  assert.equal(r.props.base.on, true);
  assert.equal(r.props.ilvl.min, 82);
  assert.deepEqual(q(it, r).misc_filters.filters.fractured_item, { option: 'false' });
  // a fractured item is compared with fractured ones
  ({ it, r } = prep(['Item Class: Jewels', 'Rarity: Rare', 'Dread Eye', 'Ruby', '--------', 'Item Level: 84', '--------', '15% increased Melee Damage (fractured)', '--------', 'Fractured Item']));
  assert.equal(r.props.fracturedState, 'yes');
  assert.deepEqual(q(it, r).misc_filters.filters.fractured_item, { option: 'true' });
  // an enchantment on gear starts ticked
  ({ it, r } = prep(['Item Class: Amulets', 'Rarity: Rare', 'Grim Torc', 'Gold Amulet', '--------', 'Item Level: 80', '--------', '+1 to Level of all Minion Skills (enchant)', '--------', '{ Prefix Modifier "Hale" (Tier: 1) }', '+30(20-40) to maximum Life']));
  assert.equal(r.mods.find((m) => m.group === 'enchant').enabled, true);
  // a charm: the exact base, its tier 1-2 mods only, no totals, any item level
  ({ it, r } = prep(['Item Class: Charms', 'Rarity: Magic', 'Thawing Charm of the Wilds', '--------', 'Item Level: 81', '--------',
    '{ Prefix Modifier "Healthy" (Tier: 1) }', 'Recover 30(25-30) Life when Used', '{ Suffix Modifier "of the Wilds" (Tier: 4) }', '20(18-22)% increased Duration']));
  assert.deepEqual(r.mods.filter((m) => m.enabled).map((m) => m.id), ['explicit.lifeuse']);
  assert.ok(!r.mods.some((m) => m.group === 'pseudo' && !/empty/.test(m.id)));
  assert.deepEqual([r.props.base.on, r.props.ilvl.on], [true, false]);
  // overquality: the base and the quality, nothing else
  const sword = fx('sword-magic').replace('Item Level: 81', 'Quality: +28% (augmented)\n--------\nItem Level: 81');
  it = T2.parseItem2(sword); r = T2.prepareSearch2(stats, it);
  assert.ok(!r.mods.some((m) => m.enabled));
  assert.deepEqual(q(it, r).type_filters.filters.quality, { min: 28 });
  assert.equal(r.props.base.on, true);
  assert.equal(r.presets.base.props.quality.on, true);
  // a waystone: pack size, rarity, drop chance and effectiveness, unticked; ticked ones are searched
  it = T2.parseItem2(fx('waystone')); r = T2.prepareSearch2(stats, it);
  assert.deepEqual(r.props.mapStats.map((d) => [d.key, d.min, d.on]), [['map_packsize', 22, false], ['map_iir', 26, false], ['map_bonus', 100, false], ['map_magic_monsters', 42, false]]);
  r.props.mapStats[2].on = true;
  assert.deepEqual(q(it, r).map_filters.filters.map_bonus, { min: 100 });
});

test('poe2: the crafting-base search ticks open prefixes and suffixes', () => {
  const it = T2.parseItem2(['Item Class: Boots', 'Rarity: Rare', 'Plague Span', 'Elaborate Sandals', '--------', 'Item Level: 62', '--------',
    '{ Prefix Modifier "Blazing" (Tier: 1) — Energy Shield }', '+58(48-60) to maximum Energy Shield'].join('\n'));
  const base = T2.prepareSearch2({ result: [] }, it).presets.base;
  assert.deepEqual(base.mods.filter((m) => m.enabled).map((m) => m.id), ['pseudo.pseudo_number_of_empty_prefix_mods', 'pseudo.pseudo_number_of_empty_suffix_mods']);
});

test('poe2: a tablet ticks its uses left; a unique tablet ticks its own mods', () => {
  const S = { result: [{ id: 'explicit', entries: [E('explicit.stat_boss', 'Map Bosses have # additional Modifier')] }] };
  const r = T2.prepareSearch2(S, T2.parseItem2(fx('tablet-unique')));
  const on = Object.fromEntries(r.mods.map((m) => [m.text, m.enabled]));
  assert.equal(on['5 uses remaining'], true);
  assert.equal(on['Map Bosses have 1 additional Modifier'], true);
  assert.equal(on['Empowers the Map Boss of a Map'], false);
});

test('a mod section with "Grants Skill: …" under Ctrl+Alt+C headers is read as mods, not properties', () => {
  const it = T2.parseItem2(fx('belt-grants-skill'));
  assert.deepEqual(it.mods.fractured, ['Grants Skill: Purity of Ice']);
  assert.deepEqual(it.mods.crafted, ["Minions' Strikes have Melee Splash"]);
  assert.equal(it.mods.explicit.length, 3);
  assert.equal(it.mods.desecrated.length, 1);
});

test('a breach amulet: the "Fractured Crafted" mod is fractured, the granted skill is a ticked skill stat', () => {
  const it = T2.parseItem2(fx('amulet-breach-skill'));
  assert.deepEqual(it.mods.fractured, ['+20% to Maximum Quality']);
  assert.deepEqual(it.mods.crafted, []);
  assert.deepEqual(it.mods.skill, ['Grants Skill: Level 14 Wolf Pack']);
  const idx = T2.indexStats({ result: [{ entries: [{ id: 'skill.wolf_pack', text: 'Grants Skill: Level # Wolf Pack' }] }] });
  assert.deepEqual(T2.matchLine(idx, 'skill', it.mods.skill[0]).ids, ['skill.wolf_pack']);
});

test('a Breach tablet: "spawn 2 additional Rare Monsters" and the implicit match the trade site\'s wording', () => {
  const it = T2.parseItem2(['Item Class: Tablet', 'Rarity: Rare', 'Transcendental Summons', 'Breach Tablet', '--------', 'Item Level: 72', '--------',
    '{ Implicit Modifier }', 'Adds an Otherworldy Breach to a Map', '10 uses remaining', '--------',
    '{ Suffix Modifier "of the Invasion" (Tier: 1) }', 'Unstable Breaches in Map spawn 2(1-2) additional Rare Monsters when Stabilised'].join('\n'));
  const S = { result: [
    { id: 'implicit', entries: [{ id: 'implicit.stat_2219129443', text: 'Adds an Otherworldy Breach to a Map \n# use remaining' }] },
    { id: 'explicit', entries: [{ id: 'explicit.stat_3762913035', text: 'Unstable Breaches in Map spawn an additional Rare Monster when Stabilised' }] },
  ] };
  const { mods } = T2.prepareSearch2(S, it);
  assert.ok(mods.some((m) => m.id === 'implicit.stat_2219129443'));
  const rare = mods.find((m) => m.id === 'explicit.stat_3762913035');
  assert.equal(rare?.value, 2);
});

test('Ventor\'s Gamble: a roll range with a plus sign "+26(-40-+40)%" is read', () => {
  const it = T2.parseItem2(['Item Class: Rings', 'Rarity: Unique', "Ventor's Gamble", 'Gold Ring', '--------', 'Item Level: 81', '--------',
    '{ Unique Modifier — Elemental, Fire, Resistance }', '+26(-40-+40)% to Fire Resistance',
    '{ Unique Modifier — Elemental, Cold, Resistance }', '-28(-40-+40)% to Cold Resistance'].join('\n'));
  assert.deepEqual(it.mods.explicit, ['+26% to Fire Resistance', '-28% to Cold Resistance']);
  const S = { result: [{ id: 'explicit', entries: [{ id: 'explicit.stat_3372524247', text: '+#% to Fire Resistance' }, { id: 'explicit.stat_4220027924', text: '+#% to Cold Resistance' }] }] };
  const { mods } = T2.prepareSearch2(S, it);
  assert.ok(mods.find((m) => m.id === 'explicit.stat_3372524247'));
  assert.ok(mods.find((m) => m.id === 'explicit.stat_4220027924'));
});

test('tablet mods worded differently on trade: counts, "slower", "(Gold Piles)", fixed numbers, two-line stats', () => {
  const S = { result: [{ id: 'explicit', entries: [
    { id: 'explicit.stat_181823691', text: 'Expeditions contain 1 buried Strongbox in Map' },
    { id: 'explicit.stat_3963944561', text: 'The first unearthed Runic Monster will be a Rare Monster in Map' },
    { id: 'explicit.stat_3350944114', text: 'Delirium Fog in Map dissipates #% faster' },
    { id: 'explicit.stat_1276056105', text: '#% increased Gold found in Map (Gold Piles)' },
    { id: 'explicit.stat_1133965702', text: '#% increased Gold found in this Area' },
    { id: 'explicit.stat_664606484', text: 'Abyssal Monsters have #% increased Effectiveness for each closed Pit, up to 100%' },
    { id: 'explicit.stat_3764198549', text: 'Every 3 seconds, Consume a nearby Corpse to Recover #% of maximum Life' },
    { id: 'explicit.stat_889691035', text: '#% increased Attack Speed per 10 Dexterity' },
    { id: 'explicit.stat_720908147', text: '#% increased Attack Speed per 20 Dexterity' },
    { id: 'explicit.stat_3418590244', text: 'Can only be applied to Precursor Tower Maps\nCompleting the Tower makes all nearby Maps accessible' },
  ] }] };
  const idx = T2.indexStats(S);
  const m = (line) => T2.matchLine(idx, 'explicit', line, 'map.tablet');
  assert.deepEqual([m('Expeditions contain 2 buried Strongboxes in Map').ids, m('Expeditions contain 2 buried Strongboxes in Map').value], [['explicit.stat_181823691'], 2]);
  assert.deepEqual(m('The first 2 unearthed Runic Monsters will be Rare Monsters in Map').ids, ['explicit.stat_3963944561']);
  assert.deepEqual([m('Delirium Fog in Map dissipates 20% slower').value, m('Delirium Fog in Map dissipates 20% slower').negate], [-20, true]);
  assert.deepEqual(m('35% increased Gold found in Map').ids, ['explicit.stat_1276056105']);
  assert.deepEqual(m('35% increased Gold found in this Area').ids, ['explicit.stat_1133965702']);
  assert.equal(m('Abyssal Monsters have 12% increased Effectiveness for each closed Pit, up to 100%').value, 12);
  assert.equal(m('Every 3 seconds, Consume a nearby Corpse to Recover 20% of maximum Life').value, 20);
  assert.deepEqual(m('1% increased Attack Speed per 20 Dexterity').ids, ['explicit.stat_720908147']);
  const it = { rarity: 'Rare', category: 'map.tablet', mods: { explicit: ['Can only be applied to Precursor Tower Maps', 'Completing the Tower makes all nearby Maps accessible'] } };
  const rows = T2.prepareSearch2(S, it).mods.filter((r) => r.id === 'explicit.stat_3418590244');
  assert.equal(rows.length, 1);
});

test('a skill gem with "Spell, Repeatable" tags: its level is searched, and a quality row is there at 0%', () => {
  const it = T2.parseItem2(['Item Class: Skill Gems', 'Rarity: Gem', 'Powered by Verisium', '--------', 'Spell, Repeatable', 'Level: 17', 'Cost: 124 Ward',
    'Cast Time: 0.70s', '--------', 'Requires: Level 72', '--------', 'Sockets: G G ', '--------', 'Generates 3 Verisium Infusions'].join('\n'));
  assert.equal(it.gemLevel, 17);
  const { props } = T2.prepareSearch2({ result: [] }, it);
  assert.deepEqual([props.gemLevel.on, props.gemLevel.min], [true, 17]);
  assert.deepEqual([props.quality.on, props.quality.min], [false, 0]);
});

test('an unidentified unique on an "Exceptional" base is searched by its plain base (Darkness Enthroned on a Fine Belt)', () => {
  const it = T2.parseItem2(['Item Class: Belts', 'Rarity: Unique', 'Exceptional Fine Belt', '--------', 'Sockets: S S ', '--------', 'Item Level: 83', '--------',
    '{ Implicit Modifier }', 'Has 2(1-2) Charm Slots', '--------', 'Unidentified'].join('\n'));
  assert.deepEqual([it.name, it.baseType], ['Fine Belt', 'Fine Belt']);
});
