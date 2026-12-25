'use strict';
/**
 * PoE2 gear search: pick an item type, tick the mods you want and the lowest tier you'd keep, and get a string for
 * the stash search (it lights up the items that hit while you craft or sort a tab). Which mods a type can roll comes
 * from the game data (item-mods2.json, built by scripts/build-item-mods2.js); the search pieces are worked out by
 * PoE1's termFor (core/regex/items.js): the shortest piece of a mod's line, with its number when you ask for a tier,
 * that no other mod the type rolls, no implicit, base name or header line has.
 */
const DATA = require('./item-mods2.json');
const { termFor, template } = require('../regex/items');

const MAX = 250;
// lines a PoE2 item shows that aren't its mods; a piece must not match them ("#" is any number)
const NOISE = ['item class: #', 'rarity: normal', 'rarity: magic', 'rarity: rare', 'quality: +#%', 'armour: #', 'evasion rating: #', 'energy shield: #', 'runic ward: #',
  'block chance: #%', 'physical damage: #-#', 'fire damage: #-#', 'cold damage: #-#', 'lightning damage: #-#', 'chaos damage: #-#', 'elemental damage: #-#',
  'critical hit chance: #.#%', 'attacks per second: #.#', 'reload time: #.#', 'spirit: #', 'requires: level #', 'requirements:', 'level: #', 'str: #', 'dex: #', 'int: #',
  'sockets: ', 'item level: #', 'corrupted', 'mirrored', 'unidentified', 'fractured item', 'sanctified', 'grants skill: level # ', 'note: ',
  'lasts #.# seconds', 'consumes # of # charges on use', 'currently has # charges', 'recovers # life over #.# seconds', 'recovers # mana over #.# seconds',
  'right click to drink. can only hold charges while in belt. refills as you kill monsters.', 'used when ', 'can only hold charges while in belt. refills as you kill monsters.',
  'place into an allocated jewel socket on the passive skill tree. right click to remove from the socket.'];

const lc = (s) => String(s).toLowerCase();
const baseByName = new Map(DATA.bases.map((b) => [b.name, b]));
function canRoll(mod, tags) {
  for (const [tag, w] of mod.w) if (tags.has(tag)) return w > 0;
  return false;
}

/** Every mod a base can roll, as families (one per mod text and side, its tiers best first, only those the item level allows). */
function families(o = {}) {
  const base = baseByName.get(o.base);
  if (!base) return null;
  const tags = new Set(base.tags);
  const ilvl = Number(o.ilvl) > 0 ? Number(o.ilvl) : 100;
  const fam = new Map();
  for (const m of DATA.mods) {
    if ((m.dom !== base.dom && m.dom !== 'desecrated') || !canRoll(m, tags)) continue;
    const lines = m.text.split('\n').map((l) => l.trim()).filter(Boolean);
    const t = lines.map(template);
    const des = m.dom === 'desecrated';
    const key = `${m.aff}|${des ? 'd|' : ''}${t.map((x) => x.tpl).join(' / ')}`;
    if (!fam.has(key)) fam.set(key, { key, aff: m.aff === 'p' ? 'prefix' : 'suffix', desecrated: des, tpl: t.map((x) => x.tpl), show: lines.map((l) => l.replace(/\((-?[\d.]+)-(-?[\d.]+)\)/g, '#').replace(/\d+(\.\d+)?/g, '#')), tags: m.tags || [], tiers: [] });
    fam.get(key).tiers.push({ name: m.name, lvl: m.lvl, text: lines.join(' / '), first: t[0].first, ok: m.lvl <= ilvl });
  }
  const list = [...fam.values()];
  for (const f of list) {
    f.tiers.sort((a, b) => b.lvl - a.lvl || (b.first?.max ?? 0) - (a.first?.max ?? 0));
    f.tiers.forEach((t, i) => { t.tier = i + 1; });
    f.tiers = f.tiers.filter((t) => t.ok).map(({ ok, ...t }) => t);
  }
  return { base, families: list.filter((f) => f.tiers.length) };
}

// ---------- item types: every base of one class (and, for armour, one defence) rolls the same mods ----------
const DEFENCES = [
  ['str_armour', 'Armour'], ['dex_armour', 'Evasion'], ['int_armour', 'Energy Shield'],
  ['str_dex_armour', 'Armour / Evasion'], ['str_int_armour', 'Armour / Energy Shield'], ['dex_int_armour', 'Evasion / Energy Shield'], ['str_dex_int_armour', 'Armour / Evasion / Energy Shield'],
];
const BY_BASE = new Set(['Jewel', 'UtilityFlask']); // these differ base by base
const TYPES = [
  ['Body Armour', 'Body Armours', 'Armour'], ['Helmet', 'Helmets', 'Armour'], ['Gloves', 'Gloves', 'Armour'], ['Boots', 'Boots', 'Armour'],
  ['TowerShield', 'Tower Shields', 'Off-hand'], ['Targe', 'Targes', 'Off-hand'], ['CrestShield', 'Crest Shields', 'Off-hand'], ['Buckler', 'Bucklers', 'Off-hand'], ['Focus', 'Foci', 'Off-hand'], ['Quiver', 'Quivers', 'Off-hand'],
  ['Amulet', 'Amulets', 'Jewellery'], ['Ring', 'Rings', 'Jewellery'], ['Belt', 'Belts', 'Jewellery'],
  ['One Hand Mace', 'One Hand Maces', 'One-handed weapons'], ['One Hand Sword', 'One Hand Swords', 'One-handed weapons'], ['One Hand Axe', 'One Hand Axes', 'One-handed weapons'], ['Flail', 'Flails', 'One-handed weapons'],
  ['Spear', 'Spears', 'One-handed weapons'], ['Claw', 'Claws', 'One-handed weapons'], ['Dagger', 'Daggers', 'One-handed weapons'], ['Sceptre', 'Sceptres', 'One-handed weapons'], ['Wand', 'Wands', 'One-handed weapons'],
  ['Two Hand Mace', 'Two Hand Maces', 'Two-handed weapons'], ['Two Hand Sword', 'Two Hand Swords', 'Two-handed weapons'], ['Two Hand Axe', 'Two Hand Axes', 'Two-handed weapons'], ['Warstaff', 'Quarterstaves', 'Two-handed weapons'],
  ['Bow', 'Bows', 'Two-handed weapons'], ['Crossbow', 'Crossbows', 'Two-handed weapons'], ['Staff', 'Staves', 'Two-handed weapons'], ['Talisman', 'Talismans', 'Two-handed weapons'], ['TrapTool', 'Traps', 'Two-handed weapons'],
  ['LifeFlask', 'Life Flasks', 'Flasks and charms'], ['ManaFlask', 'Mana Flasks', 'Flasks and charms'], ['UtilityFlask', 'Charms', 'Flasks and charms'], ['Jewel', 'Jewels', 'Jewels'],
];

// league and event versions of a base (Runemastered Vaal Tower Shield): the plain one is the one to show
const SPECIAL = /^(Runemastered|Runeforged|Runefather's) /;
let typesCache = null;
/** [{ id, name, group, base (the class's usual base) or variants: [{ id, name, base }] }] */
function itemTypes() {
  if (typesCache) return typesCache;
  const out = [];
  // the usual base of a kind: the highest one with the most common tags (league and one-off bases roll differently)
  const key = (x) => x.tags.filter((t) => !/_basetype$|^not_for_sale$|^default$|^runeforged$/.test(t)).sort().join(',');
  const best = (list) => {
    const count = new Map();
    for (const x of list) count.set(key(x), (count.get(key(x)) || 0) + 1);
    const common = [...count].sort((a, b) => b[1] - a[1])[0][0];
    const mine = list.filter((x) => key(x) === common);
    return mine.filter((x) => !SPECIAL.test(x.name)).sort((a, b) => b.lvl - a.lvl)[0] || mine.sort((a, b) => b.lvl - a.lvl)[0];
  };
  for (const [cls, name, group] of TYPES) {
    const bases = DATA.bases.filter((b) => b.cls === cls);
    if (!bases.length) continue;
    let variants = null;
    if (BY_BASE.has(cls)) variants = bases.filter((b) => !(b.tags || []).includes('not_for_sale') || cls !== 'Jewel').map((b) => ({ id: b.name, name: b.name, base: b.name }));
    else if (new Set(bases.flatMap((b) => b.tags).filter((t) => DEFENCES.some(([d]) => d === t))).size > 1) {
      variants = DEFENCES.map(([t, n]) => { const list = bases.filter((b) => b.tags.includes(t)); return list.length ? { id: t, name: n, base: best(list).name } : null; }).filter(Boolean);
    }
    out.push({ id: cls, name, group, base: variants ? null : best(bases).name, variants });
  }
  typesCache = out;
  return out;
}
function baseFor(o = {}) {
  const t = itemTypes().find((x) => x.id === o.type);
  if (!t) return null;
  if (!t.variants) return t.base;
  return (t.variants.find((v) => v.id === o.variant) || t.variants[0]).base;
}

/** Base names of a class and every implicit line its bases have: they're on the item too. */
function extraLines(base) {
  const same = DATA.bases.filter((b) => b.cls === base.cls);
  return [...same.map((b) => lc(b.name)), ...new Set(same.flatMap((b) => b.imp || []).flatMap((t) => t.split('\n')).map((l) => template(l).tpl))];
}

/** The page's list: { type, variant, base, families: [{ key, aff, desecrated, text, tags, tiers: [{ tier, lvl, name, text }] }] } */
function gearView(o = {}) {
  const base = baseFor(o);
  const r = base && families({ base, ilvl: o.ilvl });
  if (!r) return null;
  return {
    type: o.type, variant: o.variant || null, base: { name: r.base.name, cls: r.base.cls, lvl: r.base.lvl }, ilvl: Number(o.ilvl) > 0 ? Number(o.ilvl) : null,
    families: r.families.map((f) => ({ key: f.key, aff: f.aff, desecrated: f.desecrated, text: f.show, tags: f.tags, tiers: f.tiers.map((t) => ({ tier: t.tier, lvl: t.lvl, name: t.name, text: t.text })) }))
      .sort((a, b) => (a.aff === b.aff ? 0 : a.aff === 'prefix' ? -1 : 1) || (a.desecrated ? 1 : 0) - (b.desecrated ? 1 : 0) || a.text[0].localeCompare(b.text[0])),
  };
}

const quote = (s) => `"${s}"`;
/**
 * choices: { type, variant, ilvl, picks: { familyKey: lowest tier you'd keep (0 = any tier) }, mode: 'any' | 'all' | 'ps', rarity: 'magic' | 'rare' | null, custom }
 * any: one of the mods; all: every one; ps: one of the prefixes and one of the suffixes.
 * -> { regex, length, max, parts: [{ key, aff, label, text }], notes }
 */
function buildGearRegex(choices = {}) {
  const base = baseFor(choices);
  const r = base && families({ base, ilvl: choices.ilvl });
  if (!r) return { regex: '', length: 0, max: MAX, parts: [], notes: ['Pick an item type first.'] };
  const picks = choices.picks || {};
  const notes = [];
  const parts = [];
  const extra = [...NOISE, ...extraLines(r.base)];
  for (const f of r.families) {
    if (!(f.key in picks)) continue;
    const want = Number(picks[f.key]) || 0;
    const tier = want ? f.tiers.find((t) => t.tier === want) || f.tiers[f.tiers.length - 1] : null;
    // the lowest tier you'd keep sets the minimum; any tier (or the worst one) needs none
    const worst = f.tiers[f.tiers.length - 1];
    const min = tier && tier !== worst && tier.first ? tier.first.min : null;
    if (tier && tier !== worst && f.tiers.some((t) => t.first && !Number.isInteger(t.first.min))) notes.push(`"${f.show[0]}" has decimals, so it matches every tier.`);
    // a rolled decimal ("0.17 charges"): any number there, dot and all
    const decimal = f.tiers.some((t) => /\d\.\d/.test(t.text.split(' / ')[0]));
    // an implicit word for word the same ("+# to Dexterity" on Jade Amulets) can't be told apart: the piece is kept
    // free of every other line, and found on such bases too
    const same = extra.includes(f.tpl[0]);
    if (same) notes.push(`"${f.show[0]}" is also an implicit on some bases, so those light up too.`);
    const text = termFor(f, r.families, min, same ? extra.filter((l) => l !== f.tpl[0]) : extra);
    parts.push({ key: f.key, aff: f.aff, label: f.show[0] + (tier && tier !== worst ? ` (T${tier.tier}+)` : ''), text: decimal ? text.replace(/\\d\+/g, '[\\d.]+') : text });
  }
  const mode = choices.mode || 'any';
  let terms = [];
  if (!parts.length) terms = [];
  else if (mode === 'all') terms = parts.map((p) => p.text);
  else if (mode === 'ps') {
    const pre = parts.filter((p) => p.aff === 'prefix').map((p) => p.text);
    const suf = parts.filter((p) => p.aff === 'suffix').map((p) => p.text);
    if (!pre.length || !suf.length) notes.push('Pick at least one prefix and one suffix for "A prefix and a suffix".');
    terms = [pre.join('|'), suf.join('|')].filter(Boolean);
  } else terms = [parts.map((p) => p.text).join('|')];
  const out = terms.map(quote);
  if (choices.rarity === 'magic' || choices.rarity === 'rare') out.unshift(quote(`rity: ${choices.rarity}`));
  const custom = String(choices.custom || '').trim();
  if (custom) out.push(custom);
  const regex = out.join(' ');
  if (regex.length > MAX) notes.unshift(`${regex.length} characters: the game takes ${MAX}. Pick fewer mods.`);
  if (mode === 'all' && parts.filter((p) => p.aff === 'prefix').length > 3) notes.push('An item has 3 prefixes at most: with more ticked, "Every one" can\'t match.');
  if (mode === 'all' && parts.filter((p) => p.aff === 'suffix').length > 3) notes.push('An item has 3 suffixes at most: with more ticked, "Every one" can\'t match.');
  return { regex, length: regex.length, max: MAX, parts, notes };
}

module.exports = { itemTypes, gearView, buildGearRegex, families, baseFor, NOISE, MAX };
