'use strict';
/**
 * PoE2 waystone search strings for the stash or map device search box (up to 250 characters, case-insensitive;
 * "!" is not, "|" is or, quoted terms separated by spaces must all match): skip waystones with mods you can't run,
 * keep ones with mods you want, and ask for a tier and the header's numbers (Item Rarity, Pack Size, Monster
 * Effectiveness, Waystone Drop Chance).
 * Each mod gets the shortest piece of its own text that no other waystone mod, mod name, header line or the lines a
 * mod adds to the header (more Waystones, Rarity, Pack size…) contains. Mods: waystone-mods2.json
 * (scripts/build-waystone-mods2.js).
 */
const MODS = require('./waystone-mods2.json');

const MAX = 250;
const lower = (s) => s.toLowerCase();

// text a waystone shows besides its mods; a piece must not be found in it
const STATIC_TEXT = [
  'item class: waystones', 'rarity: normal', 'rarity: magic', 'rarity: rare', 'rarity: unique', 'waystone (tier #)', 'waystone tier: #', 'revives available: #',
  'item rarity: +#%', 'pack size: +#%', 'monster effectiveness: +#%', 'waystone drop chance: +#%', 'magic monsters: +#%', 'rare monsters: +#%',
  'item level: #', 'corrupted', 'unidentified', 'mirrored', 'note: ', 'can be used in a map device, allowing you to enter a map. waystones can only be used once.',
  // an instilled (Delirium) waystone's line and what it adds
  'players in area are #% delirious', '#% increased number of magic monsters', '#% increased pack size', '#% increased rarity of items found in this area',
  '#% increased number of rare monsters', '#% increased waystones found in area', '#% increased tablets found in area', '#% increased stack size of simulacrum splinters found in area',
  'rare monsters have a #% surpassing chance to have an additional modifier', 'unique monsters have # additional rare modifier',
];
const NUMBERS = [
  { id: 'rarity', label: 'Item Rarity', prefix: 'rity: \\+' },
  { id: 'pack', label: 'Pack Size', prefix: 'ize: \\+' },
  { id: 'effectiveness', label: 'Monster Effectiveness', prefix: 'ness: \\+' },
  { id: 'drop', label: 'Waystone Drop Chance', prefix: 'nce: \\+' },
];

let pieces = null;
/**
 * mod id -> its search piece: the shortest part of one of its lines (letters, spaces, commas and apostrophes, 4 letters
 * at least so a rare waystone's made-up name can't hold it) that nothing else on a waystone has; at the end of the
 * line with "$" or at its start with "^" when that is what tells it apart. null: its text is all in another mod's.
 */
function piecesById() {
  if (pieces) return pieces;
  pieces = new Map();
  const names = [...new Set(MODS.map((m) => lower(m.name)).filter(Boolean))];
  const bonus = [...new Set(MODS.flatMap((m) => m.bonus.map(lower)))];
  for (const m of MODS) {
    const mine = m.lines.map(lower);
    const others = MODS.filter((o) => o !== m).flatMap((o) => o.lines.map(lower)).filter((t) => !mine.includes(t));
    const free = [...others, ...bonus, ...names, ...STATIC_TEXT];
    let best = null;
    for (const t of mine) {
      for (let len = 4; len <= t.length && (!best || len < best.length); len++) {
        let hit = null;
        for (let i = 0; i + len <= t.length && !hit; i++) {
          const s = t.slice(i, i + len);
          if (!/^[a-z][a-z ,']*[a-z]$/.test(s)) continue; // no numbers (rolls), no spaces at the ends
          if (s.replace(/[^a-z]/g, '').length < 4) continue;
          // a piece across a space starts at a word ("s are" could be the end of any word)
          if (s.includes(' ') && i > 0 && /[a-z]/.test(t[i - 1])) continue;
          if (!free.some((o) => o.includes(s))) hit = s;
          else if (i + len === t.length && !free.some((o) => o.endsWith(s))) hit = `${s}$`;
          else if (i === 0 && !free.some((o) => o.startsWith(s))) hit = `^${s}`;
        }
        if (hit) best = hit;
      }
    }
    pieces.set(m.id, best);
  }
  return pieces;
}

/** "at least n" as a regex: 80 -> ([89]\d|\d{3}) (numbers on items have no leading zeros) */
const { atLeast } = require('../regex/maps');

/** lo..hi as a regex for small whole numbers: 14..16 -> 1[4-6] */
function between(lo, hi) {
  lo = Math.floor(lo); hi = Math.floor(hi);
  if (!(lo > 0) || hi < lo) return '';
  const groups = new Map();
  for (let n = lo; n <= hi; n++) {
    const t = String(n); const k = t.slice(0, -1);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(+t.slice(-1));
  }
  const alts = [...groups].map(([k, d]) => k + (d.length === 10 ? '\\d' : d.length === 1 ? d[0] : d.length === 2 ? `[${d[0]}${d[1]}]` : `[${d[0]}-${d[d.length - 1]}]`));
  return alts.length === 1 ? alts[0] : `(${alts.join('|')})`;
}
const TIER_MAX = 16;
/** waystones of tier lo..hi: "Waystone (Tier 15)" and a header's "Waystone Tier: 15" both match */
function tierPiece(lo, hi) {
  const a = Math.max(1, Math.floor(Number(lo) || 1));
  const b = Math.min(TIER_MAX, Math.floor(Number(hi) || TIER_MAX));
  if (b < a || (a === 1 && b === TIER_MAX)) return null;
  return `tier:? ${between(a, b)}(\\)|$)`;
}

const quote = (s) => `"${s}"`;

/**
 * The search string for { avoid: [mod ids], want: [mod ids], wantAll: every wanted mod (else any one), numbers: { rarity, pack,
 * effectiveness, drop }, numbersAny, tierMin, tierMax, rarity: { normal, magic, rare: 'want'|'avoid' }, corrupted, delirious,
 * unidentified: 'want'|'avoid', custom } -> { regex, length, max, parts: [{ label, text }], notes }
 */
function buildWaystoneRegex(o = {}) {
  const p = piecesById();
  const byId = new Map(MODS.map((m) => [m.id, m]));
  const label = (id) => byId.get(id)?.lines.join(' / ') || id;
  const avoid = [...new Set(o.avoid || [])].filter((id) => byId.has(id));
  const want = [...new Set(o.want || [])].filter((id) => byId.has(id) && !avoid.includes(id));
  const parts = [];
  const notes = [];
  const none = [...avoid, ...want].filter((id) => !p.get(id));
  const own = (ids) => [...new Set(ids.map((id) => p.get(id)).filter(Boolean))];

  const tier = tierPiece(o.tierMin, o.tierMax);
  if (tier) parts.push({ label: `Tier ${Math.max(1, Number(o.tierMin) || 1)}-${Math.min(TIER_MAX, Number(o.tierMax) || TIER_MAX)}`, text: quote(tier) });
  if (own(avoid).length) parts.push({ label: 'Skip waystones with', text: quote(`!${own(avoid).join('|')}`) });
  if (own(want).length) {
    if (o.wantAll) parts.push({ label: 'Must have all of', text: own(want).map(quote).join(' ') });
    else parts.push({ label: 'Must have one of', text: quote(own(want).join('|')) });
  }
  const nums = NUMBERS.map((n) => ({ n, r: atLeast(o.numbers?.[n.id]) })).filter((x) => x.r);
  if (nums.length) {
    if (o.numbersAny && nums.length > 1) parts.push({ label: 'At least one of', text: quote(nums.map((x) => `${x.n.prefix}${x.r}%`).join('|')) });
    else for (const x of nums) parts.push({ label: `${x.n.label} ${o.numbers[x.n.id]}%+`, text: quote(`${x.n.prefix}${x.r}%`) });
  }
  const RAR = { normal: 'n', magic: 'm', rare: 'r' };
  for (const side of ['want', 'avoid']) {
    const r = Object.keys(RAR).filter((k) => o.rarity?.[k] === side);
    if (!r.length) continue;
    const inner = r.length === 1 ? RAR[r[0]] : `(${r.map((k) => RAR[k]).join('|')})`;
    parts.push({ label: side === 'want' ? `Rarity: ${r.join(' or ')}` : `Not ${r.join(' or ')}`, text: quote(`${side === 'avoid' ? '!' : ''}rity: ${inner}`) });
  }
  if (o.corrupted === 'want') parts.push({ label: 'Corrupted', text: 'corrupted' });
  if (o.corrupted === 'avoid') parts.push({ label: 'Not corrupted', text: '!corrupted' });
  if (o.delirious === 'want') parts.push({ label: 'Delirious', text: 'delirious' });
  if (o.delirious === 'avoid') parts.push({ label: 'Not delirious', text: '!delirious' });
  if (o.unidentified === 'want') parts.push({ label: 'Unidentified', text: 'unidentified' });
  if (o.unidentified === 'avoid') parts.push({ label: 'Identified', text: '!unidentified' });
  if (o.custom && String(o.custom).trim()) parts.push({ label: 'Your own', text: String(o.custom).trim() });

  const regex = parts.map((x) => x.text).join(' ');
  if (regex.length > MAX) notes.unshift(`${regex.length} characters: the game takes ${MAX}. Pick fewer mods or drop a number.`);
  if (want.length && o.unidentified === 'want') notes.push('Unidentified waystones hide their mods, so wanted mods never match them.');
  if (none.length) notes.push(`No text of its own to search for, so left out: ${none.map(label).join('; ')}.`);
  return { regex, length: regex.length, max: MAX, parts, notes };
}

/** What the page lists: { mods: [{ id, lines, affix, name, desecrated, piece }], numbers, tierMax, max } */
function waystoneView() {
  const p = piecesById();
  return {
    mods: MODS.map((m) => ({ id: m.id, lines: m.lines, affix: m.affix, name: m.name, desecrated: !!m.desecrated, range: m.range, piece: p.get(m.id) })),
    numbers: NUMBERS.map(({ id, label }) => ({ id, label })), tierMax: TIER_MAX, max: MAX,
  };
}

module.exports = { buildWaystoneRegex, waystoneView, tierPiece, between, STATIC_TEXT, MAX };
