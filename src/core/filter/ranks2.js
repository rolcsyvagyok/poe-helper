'use strict';
/**
 * PoE2 base ranks by rarity (Loot filter → Endgame Rares & Crafting → Base ranks).
 * The ranks are the filter's own Control Tiering (rare rank rules t1-t4 = A-D, everything else Untiered).
 * Per kind of drop (normal, magic, rare, and the same at a high item level) you pick the lowest rank shown:
 * lower ranks are hidden (rules on top), kept ranks show with the filter's own look for that rank (rules
 * placed just before the filter's hide layers, so its own rules for them still come first).
 * The item tier row switches the filter's own "by item tier" rules per rank.
 */
const { tierView } = require('./tiers');
const { renderBlock } = require('./parser');

const RANKS2 = ['A', 'B', 'C', 'D', 'U']; // U: untiered
const MINS2 = ['A', 'B', 'C', 'D', 'all', 'none'];
const KINDS2 = [
  { id: 'normal', name: 'Normal', rarity: 'Normal' },
  { id: 'magic', name: 'Magic', rarity: 'Magic' },
  { id: 'rare', name: 'Rare', rarity: 'Rare' },
  { id: 'normal82', name: 'Normal', rarity: 'Normal', hi: true },
  { id: 'magic82', name: 'Magic', rarity: 'Magic', hi: true },
  { id: 'rare82', name: 'Rare', rarity: 'Rare', hi: true },
];
const UNID_TIERS2 = [2, 3, 4, 5];
const JEWEL = new Set(['Amulets', 'Rings', 'Belts']);
const PARTS = { gear: 'rr', jewellery: 'rr->jewellery' };

/** { gear: { base: 'A'..'D'|'U' }, jewellery: {...} } from the (patched) filter text and the game's base list. */
function ranksOf2(text, bases = [], types = tierView(text, {}).types) {
  const out = { gear: {}, jewellery: {} };
  for (const [part, type] of Object.entries(PARTS)) {
    for (const y of types.find((t) => t.type === type)?.tiers || []) {
      const n = +(/^t(\d)/.exec(y.tier) || [])[1];
      if (n >= 1 && n <= 4) for (const b of y.bases) out[part][b] = out[part][b] || 'ABCD'[n - 1];
    }
  }
  for (const [name, cls] of bases) {
    const part = JEWEL.has(cls) ? 'jewellery' : 'gear';
    out[part][name] = out[part][name] || 'U';
  }
  return out;
}

/** The filter's own look for a rank: the rule that shows that rank (a lower rank's when it has none). */
function looksOf2(types) {
  const tiersOf = (type) => types.find((t) => t.type === type)?.tiers || [];
  const pick = (type, res) => { for (const re of res) { const y = tiersOf(type).find((x) => re.test(x.tier)); if (y) return y.style || {}; } return null; };
  const one = (part, rarity, hi, n) => {
    if (rarity === 'Rare') return part === 'gear' ? pick('rr', hi ? [new RegExp(`^t${n}_top$`), new RegExp(`^t${n}_`)] : [new RegExp(`^t${n}_other$`), new RegExp(`^t${n}_`)])
      : pick(hi ? 'rr->jewelleryeg' : 'rr->jewellery', [new RegExp(`^t${n}$`)]);
    return part === 'gear' ? pick('endgame->normalcraft->any', hi ? [new RegExp(`^t${n}ideallevel$`)] : [new RegExp(`^t${n}(onlevel)?$`)])
      : pick('endgame->jewellery', [new RegExp(`^jt${n}${hi ? 'ideallevel' : ''}$`)]);
  };
  return (part, rarity, hi, rank) => {
    for (let n = Math.min(4, RANKS2.indexOf(rank) + 1); n >= 1; n -= 1) { const s = one(part, rarity, hi, n); if (s) return s; }
    return {};
  };
}

// what the filter shows for its own reasons is never hidden by a rank: special and Breach bases, valuable crafting bases, chancing bases
const PROTECT_TYPES = ['exoticbases', 'endgame->normalcraft->economy', 'chancing'];
function protectedOf2(types) {
  const out = new Set();
  for (const t of types) if (PROTECT_TYPES.includes(t.type)) for (const y of t.tiers) if (!y.off && y.action !== 'Hide') for (const b of y.bases) out.add(b);
  return out;
}
// and items the filter calls exceptional: high quality or many sockets
const NOT_EXCEPTIONAL = [{ keyword: 'Quality', op: '<', values: ['21'] }, { keyword: 'Sockets', op: '<', values: ['2'] }];

const keptRanks = (min) => (min === 'none' ? [] : min === 'all' ? RANKS2 : RANKS2.slice(0, RANKS2.indexOf(min) + 1));

/**
 * The rules for your choices. s: { kinds: {normal: 'B', rare82: 'all', ...}, ilvls: {normal: 70}, hiIlvl: 82, unidTiers: {A: 3, ...}|null, protect: Set of bases never hidden }.
 * Returns { top: [hide rules], shows: { normalMagic: [], rare: [] }, afterTiers: [hide rules] }.
 */
function rankRules2(ranks, looks, s = {}) {
  const kinds = s.kinds || {};
  const hiIlvl = Math.max(1, Math.min(100, Math.round(Number(s.hiIlvl) || 82)));
  const byTier = !!s.unidTiers;
  const out = { top: [], shows: { normalMagic: [], rare: [] }, afterTiers: [] };
  const base = [{ keyword: 'AreaLevel', op: '>=', values: ['65'] }, { keyword: 'Mirrored', values: ['False'] }, { keyword: 'Corrupted', values: ['False'] }];
  for (const k of KINDS2) {
    const min = kinds[k.id];
    if (!MINS2.includes(min)) continue; // filter decides
    const lv = k.hi ? hiIlvl : Math.round(Number(s.ilvls?.[k.id]) || 1);
    const hiOn = !k.hi && MINS2.includes(kinds[`${k.id}82`]); // the 82+ row takes those items
    const conds = [{ keyword: 'Rarity', values: [k.rarity] },
      ...(lv > 1 ? [{ keyword: 'ItemLevel', op: '>=', values: [String(lv)] }] : []),
      ...(hiOn ? [{ keyword: 'ItemLevel', op: '<', values: [String(hiIlvl)] }] : []), ...base];
    const keep = keptRanks(min);
    const what = `${k.name.toLowerCase()}${k.hi ? ` item level ${hiIlvl}+` : lv > 1 ? ` item level ${lv}+` : ''}`;
    for (const [part, byBase] of Object.entries(ranks)) {
      const listOf = (r) => Object.keys(byBase).filter((b) => byBase[b] === r).sort();
      const drop = Object.keys(byBase).filter((b) => !keep.includes(byBase[b]) && !s.protect?.has(b)).sort();
      const unid = byTier && k.rarity !== 'Normal';
      if (drop.length) {
        out.top.push({ id: `rank2-${k.id}-${part}-hide`, enabled: true, action: 'Hide', group: 'ranks', label: `Base ranks: ${what} ${part} below ${min === 'none' ? 'any rank' : `rank ${min}`}${unid ? ' (identified)' : ''}`,
          conditions: [...conds, ...(unid ? [{ keyword: 'Identified', values: ['True'] }] : []), ...NOT_EXCEPTIONAL, { keyword: 'BaseType', op: '==', values: drop }], style: { disableDropSound: true } });
        // unidentified ones the item tier rules didn't take
        if (unid) out.afterTiers.push({ id: `rank2-${k.id}-${part}-unid-hide`, enabled: true, action: 'Hide', group: 'ranks', label: `Base ranks: unidentified ${what} ${part} below ${min === 'none' ? 'any rank' : `rank ${min}`}`,
          conditions: [...conds, { keyword: 'Identified', values: ['False'] }, ...NOT_EXCEPTIONAL, { keyword: 'BaseType', op: '==', values: drop }], style: { disableDropSound: true } });
      }
      for (const r of keep) {
        const list = listOf(r);
        if (!list.length) continue;
        (k.rarity === 'Rare' ? out.shows.rare : out.shows.normalMagic).push({ id: `rank2-${k.id}-${part}-${r}`, enabled: true, action: 'Show', group: 'ranks',
          label: `Base ranks: ${what} ${part}, ${r === 'U' ? 'untiered' : `rank ${r}`}`, conditions: [...conds, { keyword: 'BaseType', op: '==', values: list }], style: looks(part, k.rarity, !!k.hi, r) });
      }
    }
  }
  // high item level first: the plain rows leave those items to them anyway
  for (const key of ['normalMagic', 'rare']) out.shows[key].sort((a, b) => /82-/.test(b.id) - /82-/.test(a.id));
  return out;
}

const head = (l) => /^#?\s*(Show|Hide|Minimal)\b/.test(l);

/** The filter's "by item tier" rules (ut->rare, ut->magic) per rank: on from the lowest tier you pick for it. tiers: { A: 3, B: 4, C: 5, D: 5 } (D: D and untiered). */
function unidTiers2(text, tiers = {}) {
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const m = /^#?\s*(?:Show|Hide|Minimal)\b.*\$type->ut->(?:rare|magic)\s+\$tier->(?:(?:gear|j)\d([abc])|anyremaining\d)\b/.exec(lines[i]);
    if (!m) continue;
    let end = i + 1;
    while (end < lines.length && lines[end].trim() !== '' && !head(lines[end])) end += 1;
    const cond = lines.slice(i + 1, end).map((l) => /UnidentifiedItemTier\s*>=?\s*(\d)/.exec(l)).find(Boolean);
    const min = Number(tiers[m[1] ? m[1].toUpperCase() : 'D']);
    const on = !!cond && Number.isFinite(min) && min > 0 && Number(cond[1]) >= min;
    for (let k = i; k < end; k += 1) {
      const bare = lines[k].replace(/^#/, '');
      lines[k] = on ? bare : `#${bare}`;
    }
    i = end - 1;
  }
  return lines.join(text.includes('\r\n') ? '\r\n' : '\n');
}

/** Put rules right before the first block of the filter whose header matches re; false if there is none. */
function insertBefore(text, re, rules) {
  if (!rules.length) return text;
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(/\r?\n/);
  const at = lines.findIndex((l) => head(l) && re.test(l));
  if (at < 0) return false;
  return [...lines.slice(0, at), '# PoE Helper: base ranks (kept ranks, with the filter\'s look)', rules.map((r) => renderBlock(r, eol)).join(eol + eol), '', ...lines.slice(at)].join(eol);
}

module.exports = { RANKS2, MINS2, KINDS2, UNID_TIERS2, ranksOf2, looksOf2, protectedOf2, rankRules2, unidTiers2, insertBefore };
