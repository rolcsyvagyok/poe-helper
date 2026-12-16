// Base prices (PoE2, beta): normal endgame bases ranked by their trade price, one ranking per item level band.
// Data: base-prices2.json, built by scripts/build-base-prices2.js from a trade run.
const JEWEL = ['Amulets', 'Rings', 'Belts'];
// lowest middle price (exalted) for each tier; under the last one is D
const TIERS2 = [['A', 50], ['B', 20], ['C', 10]];
const LEVELS2 = [['i82', 'Item level 82+'], ['i80', 'Item level 80–81']];

/** The tier of one price row [median, cheapest, listed]: 'U' when not priced yet or none are listed. */
function priceTier2(p) {
  if (!p || !p[2]) return 'U';
  for (const [t, min] of TIERS2) if (p[0] >= min) return t;
  return 'D';
}

/** Every endgame base (drop level 65+, all jewellery) with its price and tier at one item level ('i82' or 'i80'). */
function priceTiers2(bases, data, level) {
  const rows = data?.rows || {};
  // [DNT] bases are unreleased
  return bases.filter((b) => !b[0].startsWith('[') && (JEWEL.includes(b[1]) || (b[3] || 0) >= 65)).map((b) => {
    const p = rows[b[0]]?.[level];
    return { name: b[0], cls: b[1], jewel: JEWEL.includes(b[1]), tier: priceTier2(p), median: p ? p[0] : null, cheapest: p ? p[1] : null, listed: p ? p[2] : null, priced: !!p };
  }).sort((a, b) => (b.median || 0) - (a.median || 0) || a.name.localeCompare(b.name));
}

module.exports = { TIERS2, LEVELS2, priceTier2, priceTiers2 };
