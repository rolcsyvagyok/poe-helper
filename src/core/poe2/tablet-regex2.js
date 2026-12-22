'use strict';
/**
 * PoE2 Precursor tablet search strings: "tablets with these mods, not those", for the stash search box
 * (up to 250 characters, case-insensitive; "!" is not, "|" is or, quoted terms separated by spaces must all match).
 * Each mod gets the shortest piece of its own text that no other tablet mod, mod name or tablet line contains.
 * Mods come from tablet-mods2.json (scripts/build-tablet-mods2.js); how good each is, below.
 */
const MODS = require('./tablet-mods2.json');

const MAX = 250;
const TABLETS = [['any', 'Every tablet'], ['breach', 'Breach'], ['delirium', 'Delirium'], ['expedition', 'Expedition'], ['ritual', 'Ritual'], ['abyss', 'Abyss'], ['overseer', 'Overseer'], ['temple', 'Temple']];
// by mod group (the same for every roll of a mod). From the guides (Monster Effectiveness, Rarity, extra modifier,
// rare monsters on top) and what each mod adds: more monsters or loot is good, small side content is ok, little or nothing is bad.
const GOOD = new Set([
  'MapMonsterEffectiveness', 'MapDroppedItemRarityIncrease', 'MapPackSizeIncrease', 'MapRarePackIncrease', 'MapMonsterRarityIncrease', 'MapDroppedMapsIncrease', 'MapAdditionalModifier',
  'BreachWombgiftQuantity', 'BreachAdditionalRares', 'BreachRareMonsterPotency', 'BreachMonsterQuantity',
  'ExpeditionLogbookIncrease', 'ExpeditionRunicMonsters', 'ExpeditionIncreasedMonsterRarity', 'ExpeditionChanceForVerisiumRemnant', 'ExpeditionChanceForTwinnedElites',
  'DeliriumMonsterSplinterIncrease', 'DeliriumFogDissipationDelay', 'DeliriumFogPersistence', 'DeliriumPackSizeIncrease', 'DeliriumBossChance',
  'RitualTributeIncrease', 'RitualAdditionalReroll', 'RitualOmenChance',
  'MapBossWaystoneChance', 'MapBossRarity', 'MapBossQuantity',
  'AbyssMonsterIncrease', 'AbyssRareMonsterIncrease', 'AbyssEnhancedMonstersPerChasm', 'AbyssDepthsChance', 'AbyssAdditionalChance', 'AbyssIncreasedRewards', 'Abyss4AdditionalChance', 'AbyssExtraTickets',
  'IncursionTokenChance', 'IncursionRareChestChance',
]);
const BAD = new Set([
  'MapDroppedGoldIncrease', 'MapAdditionalChests', 'MapAdditionalExile', 'MapAdditionalStoneCircle', 'MapAdditionalUniqueMonsterModifier',
  'ExpeditionAdditionalSentinels', 'RitualDeferSpeed',
  'RitualRareMonsters', // its text is the Magic one: GGG's group names for the two are swapped
]);
const rating = (m) => (GOOD.has(m.group) ? 'good' : BAD.has(m.group) ? 'bad' : 'ok');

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

/** Every tablet mod with its rating and search piece, for the page. */
function tabletView() {
  const p = piecesById();
  return { tablets: TABLETS.map(([id, label]) => ({ id, label })), max: MAX, mods: MODS.map((m) => ({ ...m, rating: rating(m), piece: p.get(m.id) })) };
}

const quote = (s) => `"${s}"`;
/**
 * The search for { want: [mod ids], skip: [mod ids], all: every wanted mod must be there (else any one) }
 * -> { regex, length, max, parts: [{ label, text }], notes }
 */
function buildTabletRegex(o = {}) {
  const p = piecesById();
  const skip = [...new Set(o.skip || [])].filter((id) => p.get(id));
  const want = [...new Set(o.want || [])].filter((id) => p.get(id) && !skip.includes(id));
  const piecesOf = (ids) => [...new Set(ids.map((id) => p.get(id)))];
  const parts = [];
  if (skip.length) parts.push({ label: 'Not', text: quote(`!${piecesOf(skip).join('|')}`) });
  if (want.length && o.all) for (const s of piecesOf(want)) parts.push({ label: 'Has', text: quote(s) });
  else if (want.length) parts.push({ label: 'Has any of', text: quote(piecesOf(want).join('|')) });
  const regex = parts.map((x) => x.text).join(' ');
  const notes = [];
  if (regex.length > MAX) notes.push(`${regex.length} characters: the game takes ${MAX}. Pick fewer mods.`);
  const none = [...(o.want || []), ...(o.skip || [])].filter((id) => MODS.some((m) => m.id === id) && !p.get(id));
  if (none.length) notes.push(`${none.length} mod${none.length === 1 ? ' has' : 's have'} no text of its own to search for, so ${none.length === 1 ? 'it is' : 'they are'} left out.`);
  return { regex, length: regex.length, max: MAX, parts, notes };
}

module.exports = { tabletView, buildTabletRegex, MAX };
