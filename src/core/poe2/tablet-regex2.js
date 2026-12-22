'use strict';
/**
 * PoE2 Precursor tablet search strings: "tablets with these mods, not those", for the stash search box
 * (up to 250 characters, case-insensitive; "!" is not, "|" is or, quoted terms separated by spaces must all match).
 * Each mod gets the shortest piece of its own text that no other tablet mod, mod name or tablet line contains.
 * Mods come from tablet-mods2.json (scripts/build-tablet-mods2.js); how good each is, below.
 */
const MODS = require('./tablet-mods2.json');

const MAX = 250;
// Irradiated has no mods of its own: it rolls only the ones every tablet does
const TABLETS = [['any', 'Every tablet'], ['irradiated', 'Irradiated'], ['breach', 'Breach'], ['delirium', 'Delirium'], ['expedition', 'Expedition'], ['ritual', 'Ritual'], ['abyss', 'Abyss'], ['overseer', 'Overseer'], ['temple', 'Temple']];
// by mod group (the same for every roll of a mod), or by id where a group has two mods. The 1.0 setups in tablet-strategies2.json overrule, and none of the mods they want is bad: extra rares from Abysses
// are a trap (a map caps at 2-3), Abyssal Modifiers and Hiveblood are wanted. From the guides (Monster Effectiveness, Rarity, extra modifier,
// rare monsters on top) and what each mod adds (5-7% pack size is small next to 10-15% Effectiveness: OK): more monsters or loot is good, small side content is ok, little or nothing is bad.
const GOOD = new Set([
  'MapMonsterEffectiveness', 'MapDroppedItemRarityIncrease', 'MapRarePackIncrease', 'MapMonsterRarityIncrease', 'MapDroppedMapsIncrease', 'MapAdditionalModifier',
  'BreachHivebloodQuantity', 'BreachWombgiftQuantity', 'BreachAdditionalRares', 'BreachRareMonsterPotency', 'BreachMonsterQuantity',
  'ExpeditionLogbookIncrease', 'ExpeditionRunicMonsters', 'ExpeditionIncreasedMonsterRarity', 'ExpeditionChanceForVerisiumRemnant', 'ExpeditionChanceForTwinnedElites',
  'DeliriumMonsterSplinterIncrease', 'DeliriumFogDissipationDelay', 'DeliriumFogPersistence', 'DeliriumPackSizeIncrease', 'DeliriumBossChance',
  'RitualTributeIncrease', 'RitualAdditionalReroll', 'RitualOmenChance',
  'MapBossWaystoneChance', 'MapBossRarity', 'MapBossQuantity',
  'AbyssMonsterIncrease', 'AbyssExtraModifiers', 'AbyssEnhancedMonstersPerChasm', 'AbyssDepthsChance', 'AbyssAdditionalChance', 'AbyssIncreasedRewards', 'Abyss4AdditionalChance', 'AbyssExtraTickets',
  'IncursionTokenChance',
  // what sells, from BawLoch's tablet crafting guide (maxroll.gg/poe2/currency/tablet-farming-strategy); the Rogue Exile by id: only the certain one, not the % chance
  'TowerAdditionalExile1', 'RitualRerollCostIncrease', 'RitualDeferCostIncrease', 'DeliriumDoodadsIncrease', 'DeliriumAdditionalShardsChance', 'Expedition2RunicModPassoverChance',
]);
const BAD = new Set([
  'MapAdditionalChests',
  'ExpeditionAdditionalSentinels', 'RitualDeferSpeed',
  'RitualRareMonsters', // its text is the Magic one: GGG's group names for the two are swapped
]);
const rating = (m) => (GOOD.has(m.group) || GOOD.has(m.id) ? 'good' : BAD.has(m.group) ? 'bad' : 'ok');
// on a Temple tablet only the additional Crystal is good (the owner's rule): the mods every tablet rolls are OK at most there
const templeRating = (m) => (rating(m) === 'good' && m.group !== 'IncursionTokenChance' ? 'ok' : rating(m));

// one wording for every roll: "an additional Rare Monster" and "2 additional Rare Monsters" are the same mod
const modKey = (t) => t.toLowerCase().replace(/\ban additional\b/g, '# additional').replace(/\d+(\.\d+)?/g, '#').replace(/s\b/g, '').trim();
let ratings = null;
/** A mod line from a tablet's text (temple: it is a Temple tablet) -> 'good' | 'ok' | 'bad'; null: not in the list. */
function rateLine(line, temple = false) {
  if (!ratings) ratings = new Map(MODS.map((m) => [modKey(m.text), m]));
  const m = ratings.get(modKey(line));
  return m ? (temple ? templeRating : rating)(m) : null;
}

// text a tablet shows besides its mods; a piece must not be found in it
const STATIC_TEXT = [
  'item class: tablet', 'rarity: normal', 'rarity: magic', 'rarity: rare', 'rarity: unique', 'item level: ', 'uses remaining', 'use remaining', 'corrupted', 'unidentified',
  'can be used in a personal map device to add modifiers to a map.',
  'adds irradiated to a map', 'adds an otherworldy breach to a map', 'adds a kalguuran expedition to a map', 'adds a mirror of delirium to a map',
  'adds ritual altars to a map', 'empowers the map boss of a map', 'adds abysses to a map', 'adds vaal beacons to a map',
  'precursor tablet', 'breach', 'expedition', 'delirium', 'ritual', 'overseer', 'abyss', 'irradiated', 'temple',
];
const lower = (s) => s.toLowerCase();

let pieces = null;
// shortcut: a rare tablet's made-up name could hold a piece by chance; check names too if a search ever finds wrong tablets
function piecesById() {
  if (pieces) return pieces;
  pieces = new Map();
  const names = MODS.map((m) => lower(m.name)).filter(Boolean);
  for (const m of MODS) {
    const t = lower(m.text);
    const others = MODS.filter((o) => o.text !== m.text).map((o) => lower(o.text));
    const free = [...others, ...names, ...STATIC_TEXT];
    let best = null;
    for (let len = 3; len <= t.length && !best; len++) {
      for (let i = 0; i + len <= t.length && !best; i++) {
        const s = t.slice(i, i + len);
        if (!/^[a-z][a-z ,']*[a-z]$/.test(s)) continue; // no numbers ("#" rolls), no spaces at the ends
        if (s.replace(/[^a-z]/g, '').length < 4) continue; // "d g" would turn up in rare tablets' names
        const end = i + len === t.length;
        if (!free.some((o) => o.includes(s))) best = s;
        // the end of its line: "spirit$" finds "… Azmeri Spirit" but not "… Azmeri Spirits"
        else if (end && !free.some((o) => o.endsWith(s))) best = `${s}$`;
        else if (i === 0 && !free.some((o) => o.startsWith(s))) best = `^${s}`;
      }
    }
    pieces.set(m.id, best);
  }
  return pieces;
}

const STRATEGIES = require('./tablet-strategies2.json');
// a strategy's mods, by group (or by id, where a group has two mods) -> the mod ids its tablet (or every tablet) rolls
const idsOf = (groups, tablet) => groups.flatMap((g) => MODS.filter((m) => (m.group === g || m.id === g) && (m.tablet === tablet || m.tablet === 'any')).map((m) => m.id));

/** Every tablet mod with its rating and search piece, and the creators' strategies, for the page. */
function tabletView() {
  const p = piecesById();
  const strategies = { ...STRATEGIES, strategies: STRATEGIES.strategies.map((x) => ({ ...x, tablets: x.tablets.map((t) => ({ ...t, want: idsOf(t.mods || [], t.tablet) })) })) };
  return { tablets: TABLETS.map(([id, label]) => ({ id, label })), max: MAX, mods: MODS.map((m) => ({ ...m, rating: rating(m), templeRating: templeRating(m), piece: p.get(m.id) })), strategies };
}

const quote = (s) => `"${s}"`;
const esc = (s) => s.replace(/[+.()|[\]?*\\^$]/g, '\\$&');
// a fresh tablet: every search asks for all 10 uses
const USES = '10 uses';
// rolls and fixed numbers both read as "#" when telling mods apart
const shape = (t) => lower(t).replace(/\d+/g, '#');
/**
 * A mod at a roll of at least n: the number, then the shortest text after it no other mod has after a number
 * ("12% increased Effectiveness" -> (1[2-9]|[2-9]\d|\d{3})% increased e); a mod with nothing after the number its own
 * also takes the text before it. null: the mod has no roll.
 */
function numberPiece(m, n, top) {
  const t = lower(m.text);
  const at = t.indexOf('#');
  if (at < 0) return null;
  const others = MODS.filter((o) => o.text !== m.text).map((o) => shape(o.text));
  const free = (s) => !others.some((o) => o.includes(s));
  const before = t.slice(0, at);
  const after = t.slice(at + 1);
  let lit = null;
  for (let k = 0; k <= before.length && !lit; k++) {
    for (let len = 1; len <= after.length && !lit; len++) {
      const s = after.slice(0, len);
      if (/\s$/.test(s) || !/[a-z]/.test(s)) continue;
      if (free(`${before.slice(before.length - k)}#${s}`)) lit = [before.slice(before.length - k), s];
    }
    // the whole line: the end of it tells "Strongbox" from "Strongboxes"
    if (!lit && k === before.length && !others.some((o) => o === shape(t))) lit = [`^${before}`, `${after}$`];
  }
  if (!lit) return null;
  const { atLeast } = require('../regex/maps');
  const [pre, post] = lit;
  const num = (top > 0 ? between(Math.max(1, n || Math.min(m.range?.[0] || 1, top)), top) : atLeast(n)) || '\\d+';
  return `${pre.startsWith('^') ? `^${esc(pre.slice(1))}` : esc(pre)}${num}${post.endsWith('$') ? `${esc(post.slice(0, -1))}$` : esc(post)}`;
}

/** lo..hi as a regex: 12..25 -> (1[2-9]|2[0-5]); a whole ten folds to \d. Rolls are small, so the list stays short. */
function between(lo, hi) {
  lo = Math.floor(lo); hi = Math.floor(hi);
  if (!(lo > 0) || hi < lo) return '';
  const groups = new Map();
  for (let n = lo; n <= hi; n++) {
    const t = String(n); const k = t.slice(0, -1);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(+t.slice(-1));
  }
  const alts = [...groups].map(([k, d]) => k + (d.length === 10 ? '\\d' : d.length === 1 ? d[0] : `[${d[0]}-${d[d.length - 1]}]`));
  return alts.length === 1 ? alts[0] : `(${alts.join('|')})`;
}

/**
 * The search for { tablet: 'irradiated' adds its name, want: [mod ids], skip: [mod ids], min: { mod id: lowest roll }, max: { mod id: highest roll }, all: every wanted mod must be there
 * (else any one) }, always with 10 uses left -> { regex, length, max, parts: [{ label, text }], notes }
 */
function buildTabletRegex(o = {}) {
  const p = piecesById();
  const min = o.min || {}; const max = o.max || {};
  const skip = [...new Set(o.skip || [])].filter((id) => p.get(id));
  const want = [...new Set(o.want || [])].filter((id) => p.get(id) && !skip.includes(id));
  const pieceOf = (id) => {
    const m = MODS.find((x) => x.id === id);
    return ((min[id] > 0 || max[id] > 0) && m && numberPiece(m, min[id], max[id])) || p.get(id);
  };
  const piecesOf = (ids, withMin) => [...new Set(ids.map((id) => (withMin ? pieceOf(id) : p.get(id))))];
  const parts = [{ label: 'Uses', text: quote(USES) }];
  // every tablet rolls an Irradiated one's mods, so its name has to be in the search
  if (o.tablet === 'irradiated') parts.push({ label: 'Tablet', text: quote('irradiated') });
  if (skip.length) parts.push({ label: 'Not', text: quote(`!${piecesOf(skip).join('|')}`) });
  if (want.length && o.all) for (const s of piecesOf(want, true)) parts.push({ label: 'Has', text: quote(s) });
  else if (want.length) parts.push({ label: 'Has any of', text: quote(piecesOf(want, true).join('|')) });
  const regex = parts.map((x) => x.text).join(' ');
  const notes = [];
  if (regex.length > MAX) notes.push(`${regex.length} characters: the game takes ${MAX}. Pick fewer mods.`);
  const none = [...(o.want || []), ...(o.skip || [])].filter((id) => MODS.some((m) => m.id === id) && !p.get(id));
  if (none.length) notes.push(`${none.length} mod${none.length === 1 ? ' has' : 's have'} no text of its own to search for, so ${none.length === 1 ? 'it is' : 'they are'} left out.`);
  return { regex, length: regex.length, max: MAX, parts, notes };
}

/**
 * The same choices as a trade site search (PoE2 trade stats from ggg2.tradeStats()): the tablet's base (any tablet: the
 * category only), 10 uses left, the wanted mods at their lowest rolls (any one: a count of 1, else all), none of the
 * skipped ones; cheapest first. -> { query, missing: mod ids the site has no stat for }
 */
function tabletTradeQuery(o = {}, stats, status = 'securable') {
  const { indexStats, matchLine } = require('./trade2');
  const idx = indexStats(stats);
  const missing = [];
  const min = o.min || {}; const max = o.max || {};
  const ids = (list, withMin) => [...new Set(list)].map((id) => {
    const m = MODS.find((x) => x.id === id);
    const hit = m && matchLine(idx, 'explicit', m.text.replace(/#/g, '1'), 'map.tablet');
    if (!hit) { if (m) missing.push(id); return null; }
    const lo = withMin && min[id] > 0 ? min[id] : null;
    const hi = withMin && max[id] > 0 ? max[id] : null;
    // "costs 25% reduced Tribute" is "-25% increased" on the site
    const value = hit.negate ? { ...(hi ? { min: -hi } : {}), ...(lo ? { max: -lo } : {}) } : { ...(lo ? { min: lo } : {}), ...(hi ? { max: hi } : {}) };
    return { id: hit.ids[0], ...(lo || hi ? { value } : {}) };
  }).filter(Boolean);
  const skip = ids(o.skip || []);
  const want = ids((o.want || []).filter((id) => !(o.skip || []).includes(id)), true);
  const stat = [{ type: 'and', filters: [{ id: 'pseudo.pseudo_number_of_uses_remaining', value: { min: 10 } }] }];
  if (want.length) stat.push(o.all ? { type: 'and', filters: want } : { type: 'count', value: { min: 1 }, filters: want });
  if (skip.length) stat.push({ type: 'not', filters: skip });
  const label = TABLETS.find(([id]) => id === o.tablet && id !== 'any')?.[1];
  const query = { status: { option: status }, ...(label ? { type: `${label} Tablet` } : {}), stats: stat, filters: { type_filters: { filters: { category: { option: 'map.tablet' } } } } };
  return { query: { query, sort: { price: 'asc' } }, missing };
}

module.exports = { rateLine, tabletView, buildTabletRegex, tabletTradeQuery, numberPiece, MAX };
