// Base ranks → Normal items (PoE2): normal endgame bases ranked by their trade price, one ranking per item level band;
// you can move any base by hand (moves) and give each tier your own look (looks).
// Data: base-prices2.json, built by scripts/build-base-prices2.js from a trade run.
const JEWEL = ['Amulets', 'Rings', 'Belts'];
// lowest middle price (chaos) for each tier; under the last one is C. 1 chaos is the market floor, so B is "sells above the floor".
const TIERS2 = [['S', 10], ['A', 5], ['B', 2]];
// fewer listings than this: a thin market whose asking prices are often fake, so at most B
const FEW2 = 15;
const PRICE_TIERS2 = ['S', 'A', 'B', 'C'];
const LEVELS2 = [['i82', 'Item level 82+'], ['i80', 'Item level 80–81']];

/** The tier of one price row [median, cheapest, listed] in chaos: 'U' when not priced yet or none are listed. */
function priceTier2(p) {
  if (!p || !p[2]) return 'U';
  for (const [t, min] of TIERS2) if (p[0] >= min && (p[2] >= FEW2 || t === 'B')) return t;
  return 'C';
}

// every base of these classes counts: jewellery, and sceptres (none drops at 65+, and each grants its own skill)
const ALL_OF = [...JEWEL, 'Sceptres'];
/** Endgame bases (drop level 65+, all jewellery and sceptres): the bases Normal items and Rare ranks list. [DNT] bases are unreleased. */
const endgame2 = (b) => !b[0].startsWith('[') && (ALL_OF.includes(b[1]) || (b[3] || 0) >= 65);

// shown by default: S at item level 80-81, S and A at 82+ (everything else normal or rare is hidden in maps)
const DEFAULT_SHOW2 = { i82: ['S', 'A'], i80: ['S'] };
/** The tiers shown at one item level band, from settings.basePrices2Show ({ i82: ['S', 'A'], i80: [] }); anything else
 * (unset, or the old true/false and single list) is the default. */
const shownTiers2 = (v, level) => {
  const list = v && typeof v === 'object' && !Array.isArray(v) && Array.isArray(v[level]) ? v[level] : DEFAULT_SHOW2[level] || [];
  return Object.keys(LOOKS2).filter((t) => list.includes(t));
};
/** settings.basePrices2Show for every band, defaults filled in. */
const showAll2 = (v) => Object.fromEntries(LEVELS2.map(([l]) => [l, shownTiers2(v, l)]));

/** Every endgame base (drop level 65+, all jewellery) with its price and tier at one item level ('i82' or 'i80'); moves: { base: tier } you set by hand. */
function priceTiers2(bases, data, level, moves = {}) {
  const rows = data?.rows || {};
  return bases.filter(endgame2).map((b) => {
    const p = rows[b[0]]?.[level];
    const moved = PRICE_TIERS2.includes(moves[b[0]]);
    return { name: b[0], cls: b[1], def: b[2] || '', jewel: JEWEL.includes(b[1]), tier: moved ? moves[b[0]] : priceTier2(p), moved, priceTier: priceTier2(p), median: p ? p[0] : null, cheapest: p ? p[1] : null, listed: p ? p[2] : null, priced: !!p };
  }).sort((a, b) => (b.median || 0) - (a.median || 0) || a.name.localeCompare(b.name));
}

// filter looks per tier (C is left to the filter). White text and a square map icon say "normal item"; the frame and icon colour say the tier.
const LOOKS2 = {
  S: { fontSize: 45, text: [255, 255, 255, 255], border: [255, 255, 255, 255], background: [110, 40, 150, 255], sound: { id: 2, volume: 300 }, beam: { color: 'Purple', temp: true }, icon: { size: 0, color: 'Purple', shape: 'Square' } },
  A: { fontSize: 40, text: [255, 255, 255, 255], border: [69, 176, 240, 255], background: [20, 60, 110, 255], beam: { color: 'Blue', temp: true }, icon: { size: 1, color: 'Blue', shape: 'Square' } },
  B: { fontSize: 36, text: [220, 220, 220, 255], border: [220, 220, 220, 255], background: [45, 45, 45, 230], icon: { size: 2, color: 'White', shape: 'Square' } },
};
const BANDS2 = { i82: [['>=', '82']], i80: [['>=', '80'], ['<=', '81']] };

const RARE_TEXT = [255, 255, 119, 255]; // a rare keeps the tier's frame and background, with the game's rare yellow text
// high quality or many sockets: never hidden by the catch-all (as Base ranks does)
const NOT_EXCEPTIONAL = [{ keyword: 'Quality', op: '<', values: ['21'] }, { keyword: 'Sockets', op: '<', values: ['2'] }];

/**
 * Normal items decides normal and rare items: the shown tiers per item level band (normal and rare, not corrupted),
 * then, unless s.hide is false, one hide for every other normal or rare equipment base in maps (area 65+).
 * s: { moves: { i82: { base: tier } }, looks: { S: style }, show: basePrices2Show, hide: basePrices2Hide, protect: Set of bases never hidden }
 */
function priceRules2(bases, data, s = {}) {
  const out = [];
  for (const [level, label] of LEVELS2) {
    const rows = priceTiers2(bases, data, level, s.moves?.[level]);
    for (const t of shownTiers2(s.show, level)) {
      const list = rows.filter((r) => r.tier === t).map((r) => r.name).sort();
      if (!list.length) continue;
      const look = s.looks?.[t] || LOOKS2[t];
      for (const rarity of ['Normal', 'Rare']) {
        out.push({ id: `price2-${level}-${t}${rarity === 'Rare' ? '-rare' : ''}`, enabled: true, action: 'Show', group: 'prices2', label: `Base prices: ${rarity.toLowerCase()} ${label.toLowerCase()}, tier ${t}`,
          conditions: [{ keyword: 'Rarity', values: [rarity] }, { keyword: 'Corrupted', values: ['False'] },
            ...BANDS2[level].map(([op, v]) => ({ keyword: 'ItemLevel', op, values: [v] })), { keyword: 'BaseType', op: '==', values: list }],
          style: rarity === 'Rare' ? { ...look, text: RARE_TEXT } : look });
      }
    }
  }
  if (s.hide !== false) {
    const all = [...new Set(bases.filter((b) => !b[0].startsWith('[') && !s.protect?.has(b[0])).map((b) => b[0]))].sort();
    if (all.length) out.push({ id: 'price2-hide', enabled: true, action: 'Hide', group: 'prices2', label: 'Base prices: other normal and rare bases in maps',
      conditions: [{ keyword: 'Rarity', values: ['Normal', 'Rare'] }, { keyword: 'AreaLevel', op: '>=', values: ['65'] }, { keyword: 'Mirrored', values: ['False'] }, { keyword: 'Corrupted', values: ['False'] },
        ...NOT_EXCEPTIONAL, { keyword: 'BaseType', op: '==', values: all }], style: { disableDropSound: true } });
  }
  return out;
}

module.exports = { PRICE_TIERS2, TIERS2, FEW2, LEVELS2, LOOKS2, DEFAULT_SHOW2, endgame2, shownTiers2, showAll2, priceRules2, priceTier2, priceTiers2 };
