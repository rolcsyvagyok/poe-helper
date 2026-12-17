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

/** Every endgame base (drop level 65+, all jewellery) with its price and tier at one item level ('i82' or 'i80'); moves: { base: tier } you set by hand. */
function priceTiers2(bases, data, level, moves = {}) {
  const rows = data?.rows || {};
  // [DNT] bases are unreleased
  return bases.filter((b) => !b[0].startsWith('[') && (JEWEL.includes(b[1]) || (b[3] || 0) >= 65)).map((b) => {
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

/** Show rules for normal (not corrupted) bases in S, A or B, one per tier and item level band. s: { moves: { i82: { base: tier } }, looks: { S: style } } */
function priceRules2(bases, data, s = {}) {
  const out = [];
  for (const [level, label] of LEVELS2) {
    const rows = priceTiers2(bases, data, level, s.moves?.[level]);
    for (const t of Object.keys(LOOKS2)) {
      const list = rows.filter((r) => r.tier === t).map((r) => r.name).sort();
      if (!list.length) continue;
      out.push({ id: `price2-${level}-${t}`, enabled: true, action: 'Show', group: 'prices2', label: `Base prices: normal ${label.toLowerCase()}, tier ${t}`,
        conditions: [{ keyword: 'Rarity', values: ['Normal'] }, { keyword: 'Corrupted', values: ['False'] },
          ...BANDS2[level].map(([op, v]) => ({ keyword: 'ItemLevel', op, values: [v] })), { keyword: 'BaseType', op: '==', values: list }],
        style: s.looks?.[t] || LOOKS2[t] });
    }
  }
  return out;
}

module.exports = { PRICE_TIERS2, TIERS2, FEW2, LEVELS2, LOOKS2, priceRules2, priceTier2, priceTiers2 };
