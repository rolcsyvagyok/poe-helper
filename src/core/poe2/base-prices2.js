// Base ranks (PoE2): every endgame base gets a tier, S, A, B or C, from its trade price as a normal item, the best bases of each armour type always S (one per item
// level band; you can move any base by hand). Eight kinds of drop (normal, magic, rare, tiered rare, at item level 80-81
// and 82+) each show the tiers you pick with their own look; every other normal, magic or rare base is hidden in maps.
// Data: base-prices2.json, built by scripts/build-base-prices2.js from a trade run.
const JEWEL = ['Amulets', 'Rings', 'Belts'];
// lowest middle price (chaos) for each tier; under the last one is C. 1 chaos is the market floor, so B is "sells above the floor".
const TIERS2 = [['S', 10], ['A', 5], ['B', 2]];
// fewer listings than this: a thin market whose asking prices are often fake, so at most B
const FEW2 = 15;
const PRICE_TIERS2 = ['S', 'A', 'B', 'C'];
const LEVELS2 = [['i82', 'Item level 82+'], ['i80', 'Item level 80–81']];
// one tier per base for both bands: its price at item level 82+ (and your moves there)
const TIER_LEVEL2 = 'i82';
const BANDS2 = { i82: [['>=', '82']], i80: [['>=', '80'], ['<=', '81']] };

/** The tier of one price row [median, cheapest, listed] in chaos; not priced or none listed is C. */
function priceTier2(p) {
  if (!p || !p[2]) return 'C';
  for (const [t, min] of TIERS2) if (p[0] >= min && (p[2] >= FEW2 || t === 'B')) return t;
  return 'C';
}

// every base of these classes counts: jewellery, and sceptres (none drops at 65+, and each grants its own skill)
const ALL_OF = [...JEWEL, 'Sceptres'];
/** Endgame bases (drop level 65+, all jewellery and sceptres). [DNT] bases are unreleased. */
const endgame2 = (b) => !b[0].startsWith('[') && (ALL_OF.includes(b[1]) || (b[3] || 0) >= 65);

// the best bases of each armour type (the owner's rule: the one with the highest level requirement, 80, and the body armour
// with the highest defence) are tier S whatever their price; the all-attribute bases stop at 65 and go by price
const ARMOUR = ['Body Armours', 'Helmets', 'Gloves', 'Boots', 'Crest Shields', 'Tower Shields', 'Targes', 'Bucklers', 'Foci'];
const MOST_DEFENCE = new Set(['Abyssal Cuirass', 'Slipstrike Vest', 'Vile Robe', 'Death Mail', 'Zenith Vestments', 'Assassin Garb']); // checked against bases2.json by the tests
const topArmour2 = (b) => ARMOUR.includes(b[1]) && ((b[3] || 0) >= 80 || MOST_DEFENCE.has(b[0]));

/** Every endgame base with its price and tier at one item level ('i82' or 'i80'); moves: { base: tier } you set by hand. */
function priceTiers2(bases, data, level, moves = {}) {
  const rows = data?.rows || {};
  return bases.filter(endgame2).map((b) => {
    const p = rows[b[0]]?.[level];
    const moved = PRICE_TIERS2.includes(moves[b[0]]);
    const top = topArmour2(b);
    const own = top ? 'S' : priceTier2(p);
    return { name: b[0], cls: b[1], def: b[2] || '', jewel: JEWEL.includes(b[1]), tier: moved ? moves[b[0]] : own, moved, top, priceTier: own, median: p ? p[0] : null, cheapest: p ? p[1] : null, listed: p ? p[2] : null, priced: !!p };
  }).sort((a, b) => (b.median || 0) - (a.median || 0) || a.name.localeCompare(b.name));
}

// ---------- the eight kinds of drop ----------
// a tiered rare is an unidentified rare that shows an item tier ("Imperial Greathelm (Tier 2)"); one with no tier on
// its label counts as tier 1 for the game, so the rule starts at 2
const CATS2 = [
  { id: 'normal', name: 'Normal', rarity: 'Normal' },
  { id: 'magic', name: 'Magic', rarity: 'Magic' },
  { id: 'rare', name: 'Rare', rarity: 'Rare' },
  { id: 'tiered', name: 'Tiered rare', rarity: 'Rare', tiered: true },
];
const KEYS2 = LEVELS2.flatMap(([l]) => CATS2.map((c) => `${c.id}:${l}`));
// the lowest item tier a tiered rare needs, per item level band (settings.baseTierFrom2); a lower one counts as a plain rare
const FROMS2 = [2, 3, 4, 5];
const tierFrom2 = (v) => Object.fromEntries(LEVELS2.map(([l]) => [l, FROMS2.includes(v?.[l]) ? v[l] : 2]));
const MINS2 = ['S', 'A', 'B', 'C', 'none']; // the lowest tier shown
const DEFAULT_MIN2 = { 'normal:i80': 'S', 'magic:i80': 'S', 'rare:i80': 'S', 'tiered:i80': 'A', 'normal:i82': 'A', 'magic:i82': 'A', 'rare:i82': 'A', 'tiered:i82': 'B' };
/** The lowest tier shown for every kind, from settings.baseMin2, defaults filled in. */
const mins2 = (v) => Object.fromEntries(KEYS2.map((k) => [k, MINS2.includes(v?.[k]) ? v[k] : DEFAULT_MIN2[k]]));
const keptTiers2 = (min) => (min === 'none' ? [] : PRICE_TIERS2.slice(0, PRICE_TIERS2.indexOf(min) + 1));

// default look per kind: the rarity's text colour; tiered rares an orange frame. 82+ is solid with a diamond icon,
// 80-81 see-through with a circle, so the two read apart by shape too (colour-blind safe).
const ORANGE2 = [255, 140, 0, 255];
const COLOURS2 = {
  normal: { text: [255, 255, 255, 255], border: [200, 200, 200, 255], background: [35, 35, 35], icon: 'White' },
  magic: { text: [136, 136, 255, 255], border: [136, 136, 255, 255], background: [20, 20, 70], icon: 'Blue' },
  rare: { text: [255, 255, 119, 255], border: [255, 255, 119, 255], background: [55, 45, 0], icon: 'Yellow' },
  tiered: { text: [255, 255, 119, 255], border: [255, 255, 119, 255], background: [100, 45, 0], icon: 'Orange' },
};
function defaultLook2(key) {
  const [cat, level] = key.split(':');
  const c = COLOURS2[cat];
  // 82+: an orange frame on every kind; 80-81 the rarity's own frame. Tiered rares keep their orange background.
  return { fontSize: 36, text: c.text, border: level === 'i82' ? ORANGE2 : c.border, background: [...c.background, level === 'i82' ? 245 : 170], icon: { size: 1, color: c.icon, shape: level === 'i82' ? 'Diamond' : 'Circle' } };
}
/** One kind's look (yours, or the default) for one tier: S biggest with a beam and a sound, then smaller; C no icon. */
function lookOf2(looks, key, tier) {
  const base = looks?.[key] || defaultLook2(key);
  const icon = base.icon ? { ...base.icon, size: { S: 0, A: 1, B: 2 }[tier] } : null;
  return {
    ...base, fontSize: { S: 45, A: 40, B: 36, C: 32 }[tier],
    ...(tier === 'S' ? { beam: { color: base.icon?.color || 'White', temp: true }, sound: base.sound || { id: 2, volume: 300 } } : { beam: null }),
    icon: tier === 'C' ? null : icon,
  };
}

// high quality or many sockets: never hidden
const NOT_EXCEPTIONAL = [{ keyword: 'Quality', op: '<', values: ['21'] }, { keyword: 'Sockets', op: '<', values: ['2'] }];

/**
 * The filter rules: per item level band and kind (tiered rares first, so the plain rare rule takes the rest), the tiers
 * shown; then one hide for every other normal, magic or rare base in maps (area 65+). Corrupted and mirrored items,
 * quality 21+, 2+ sockets and s.protect (the filter's special and chancing bases) are left to the filter.
 * White chancing bases (s.chance: Set) get no tier rule, so the filter's chance look shows on them.
 * s: { moves: { i82: { base: tier } }, min: baseMin2, tierFrom: baseTierFrom2, looks: baseLooks2, protect: Set, special: Set (left out entirely), quality: baseQuality2 { on, style } }
 */
function baseRules2(bases, data, s = {}) {
  const out = [];
  const min = mins2(s.min);
  const from = tierFrom2(s.tierFrom);
  const rows = priceTiers2(bases, data, TIER_LEVEL2, s.moves?.[TIER_LEVEL2]).filter((r) => !s.special?.has(r.name));
  for (const [level, label] of LEVELS2) {
    for (const c of [CATS2[3], CATS2[0], CATS2[1], CATS2[2]]) {
      const key = `${c.id}:${level}`;
      for (const t of keptTiers2(min[key])) {
        const list = rows.filter((r) => r.tier === t && !(c.id === 'normal' && s.chance?.has(r.name))).map((r) => r.name).sort();
        if (!list.length) continue;
        out.push({ id: `base2-${c.id}-${level}-${t}`, enabled: true, action: 'Show', group: 'prices2', label: `Base ranks: ${c.name.toLowerCase()} ${label.toLowerCase()}, tier ${t}`,
          conditions: [{ keyword: 'Rarity', values: [c.rarity] }, { keyword: 'Corrupted', values: ['False'] }, { keyword: 'Mirrored', values: ['False'] },
            ...(c.tiered ? [{ keyword: 'Identified', values: ['False'] }, { keyword: 'UnidentifiedItemTier', op: '>=', values: [String(from[level])] }] : []),
            ...BANDS2[level].map(([op, v]) => ({ keyword: 'ItemLevel', op, values: [v] })), { keyword: 'BaseType', op: '==', values: list }],
          style: lookOf2(s.looks, key, t) });
      }
    }
  }
  const all = [...new Set(bases.filter((b) => !b[0].startsWith('[') && !s.protect?.has(b[0]) && !s.special?.has(b[0])).map((b) => b[0]))].sort();
  // items with quality (1-20; 21+ is the filter's high quality rule): shown with their own look, after the tiers
  const q = quality2(s.quality);
  if (all.length && q.on) out.push({ id: 'base2-quality', enabled: true, action: 'Show', group: 'prices2', label: 'Base ranks: items with quality',
    conditions: [{ keyword: 'Rarity', values: ['Normal', 'Magic', 'Rare'] }, { keyword: 'AreaLevel', op: '>=', values: ['65'] }, { keyword: 'Mirrored', values: ['False'] }, { keyword: 'Corrupted', values: ['False'] },
      { keyword: 'Quality', op: '>=', values: ['1'] }, ...NOT_EXCEPTIONAL, { keyword: 'BaseType', op: '==', values: all }], style: q.style });
  if (all.length) out.push({ id: 'base2-hide', enabled: true, action: 'Hide', group: 'prices2', label: 'Base ranks: every other normal, magic and rare base in maps',
    conditions: [{ keyword: 'Rarity', values: ['Normal', 'Magic', 'Rare'] }, { keyword: 'AreaLevel', op: '>=', values: ['65'] }, { keyword: 'Mirrored', values: ['False'] }, { keyword: 'Corrupted', values: ['False'] },
      // with items with quality shown, the hide is for quality 0 only
      { keyword: 'Quality', op: '<', values: [q.on ? '1' : '21'] }, NOT_EXCEPTIONAL[1], { keyword: 'BaseType', op: '==', values: all }], style: { disableDropSound: true } });
  return out;
}

/** Items with quality: on unless turned off; your look or the default (the game's rarity colour, a blue frame). */
const QUALITY_LOOK2 = { fontSize: 36, border: [90, 170, 255], background: [15, 30, 50, 230], icon: { size: 2, color: 'Blue', shape: 'Square' } };
const quality2 = (q) => ({ on: q?.on !== false, style: q?.style || QUALITY_LOOK2, own: !!q?.style });
/** Which kind of drop an item is ('tiered:i82'), or null: not normal/magic/rare, or under item level 80. */
function kindOf2(item, from = null) {
  const level = item?.itemLevel >= 82 ? 'i82' : item?.itemLevel >= 80 ? 'i80' : null;
  const cat = item?.rarity === 'Rare' && item.flags?.unidentified && item.unidTier >= tierFrom2(from)[level] ? 'tiered' : CATS2.find((c) => !c.tiered && c.rarity === item?.rarity)?.id;
  return level && cat ? `${cat}:${level}` : null;
}
module.exports = { TIER_LEVEL2, kindOf2, quality2, QUALITY_LOOK2, PRICE_TIERS2, TIERS2, FEW2, LEVELS2, CATS2, KEYS2, MINS2, FROMS2, tierFrom2, DEFAULT_MIN2, endgame2, mins2, keptTiers2, defaultLook2, lookOf2, baseRules2, priceTier2, priceTiers2 };
