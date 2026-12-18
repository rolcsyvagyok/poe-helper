'use strict';
/**
 * Tier designer: one look per tier *level* (Tier 1..6), applied to every category's tiers.
 *
 * FilterBlade/NeverSink tier names carry the level: "t1", "t1exalted", "t2divine", "t3boss", "t4c".
 * A design maps level -> style; applying it writes those styles into the tier patch for every
 * matching tier (normal tiers only; special cases, "new" tiers and your hidden-by-you tier keep
 * their own look). Tier 1 is locked to a white label with FilterBlade's Divine sound (game sound 6) unless you unlock it.
 */

const LEVELS = [1, 2, 3, 4, 5, 6];
const TINK = 'poehelper-sounds/divine-tink.mp3';
// the designs keep each tier's own FilterBlade sound (the game's alert sounds); the app adds none of its own
const sound = () => ({ keepSound: true });
const game = (id, volume = 300) => ({ sound: { id, volume } });

// Tier 1 keeps FilterBlade's own top-currency sound: the game's alert sound 6 (the Divine drop sound).
// It is part of the game, so the filter only names its number; there is no file to copy.
const TIER1_SOUND = { id: 6, volume: 300 };
/** Tier 1 in every theme: white label, white beam, white star, FilterBlade's Divine sound. Only the text colour varies. */
function tier1(textRgb, size = 45) {
  return { fontSize: size, text: [...textRgb, 255], border: [...textRgb, 255], background: [255, 255, 255, 255], sound: { ...TIER1_SOUND }, beam: { color: 'White' }, icon: { size: 0, color: 'White', shape: 'Star' } };
}

/**
 * The Giga tier (mirror-level items, above Tier 1): the reverse of Tier 1, so a Mirror never looks like a
 * Divine. The theme's Tier 1 text colour becomes the background, with gold text and border, the biggest
 * text, a beam and star in that colour and its own sound.
 */
const BEAM_OF = (rgb) => {
  const [r, g, b] = rgb;
  if (Math.max(r, g, b) - Math.min(r, g, b) < 40) return 'White';
  if (r > 150 && g > 150) return 'Yellow';
  if (r >= g && r >= b) return g > 90 ? 'Orange' : b > 100 ? 'Pink' : 'Red';
  if (g >= r && g >= b) return b > 150 ? 'Cyan' : 'Green';
  return r > 80 ? 'Purple' : 'Blue';
};
function gigaLook(t1 = {}) {
  const base = (t1.text || [220, 0, 0]).slice(0, 3);
  const beam = BEAM_OF(base);
  return { fontSize: 45, text: [255, 215, 0, 255], border: [255, 215, 0, 255], background: [...base, 255], sound: { id: 6, volume: 300 }, beam: { color: beam }, icon: { size: 0, color: beam, shape: 'Star' } };
}

/**
 * Every look the designer makes is fully solid. The themes are full size (45, the game's biggest); a size you
 * set for a tier yourself stays (size: force one size, as the themes do).
 */
const FULL_SIZE = 45;
function fullLook(st, size) {
  if (!st || typeof st !== 'object') return st;
  const out = { ...st, fontSize: size || Math.max(1, Math.min(FULL_SIZE, Number(st.fontSize) || FULL_SIZE)) };
  for (const k of ['text', 'border', 'background']) if (Array.isArray(out[k])) out[k] = [...out[k].slice(0, 3), 255];
  return out;
}

const PRESETS = [
  {
    id: 'classic', name: 'Classic', description: 'Warm reds and oranges, close to NeverSink\'s default.',
    levels: {
      1: tier1([220, 0, 0]),
      2: { fontSize: 44, text: [255, 255, 255, 255], border: [255, 255, 255, 255], background: [220, 40, 20, 255], ...sound('chime'), beam: { color: 'Red' }, icon: { size: 0, color: 'Red', shape: 'Diamond' } },
      3: { fontSize: 42, text: [0, 0, 0, 255], border: [0, 0, 0, 255], background: [250, 150, 30, 255], ...sound('sparkle'), beam: { color: 'Orange' }, icon: { size: 1, color: 'Orange', shape: 'Circle' } },
      4: { fontSize: 38, text: [0, 0, 0, 255], border: [0, 0, 0, 255], background: [235, 200, 120, 240], ...sound('soft-bell'), beam: { color: 'Yellow', temp: true }, icon: { size: 2, color: 'Yellow', shape: 'Circle' } },
      5: { fontSize: 34, text: [230, 200, 140, 255], border: [120, 90, 50, 255], background: [30, 22, 14, 230] },
      6: { fontSize: 30, text: [170, 150, 120, 255], background: [0, 0, 0, 180] },
    },
  },
  {
    id: 'violet', name: 'Midnight violet', description: 'Royal purples with lavender borders.',
    levels: {
      1: tier1([112, 52, 180]),
      2: { fontSize: 45, text: [255, 255, 255, 255], border: [250, 198, 255, 255], background: [112, 52, 180, 255], ...sound('chime'), beam: { color: 'Purple' }, icon: { size: 0, color: 'Purple', shape: 'Star' } },
      3: { fontSize: 42, text: [250, 198, 255, 255], border: [190, 120, 255, 255], background: [60, 20, 100, 255], ...sound('sparkle'), beam: { color: 'Purple', temp: true }, icon: { size: 1, color: 'Purple', shape: 'Diamond' } },
      4: { fontSize: 38, text: [220, 190, 255, 255], border: [110, 70, 160, 255], background: [35, 15, 60, 240], ...sound('soft-bell'), icon: { size: 2, color: 'Pink', shape: 'Circle' } },
      5: { fontSize: 34, text: [190, 170, 220, 255], border: [70, 50, 100, 255], background: [20, 10, 35, 220] },
      6: { fontSize: 30, text: [150, 140, 170, 255], background: [0, 0, 0, 170] },
    },
  },
  {
    id: 'ocean', name: 'Deep ocean', description: 'Cool blues and teals, easy on the eyes.',
    levels: {
      1: tier1([0, 90, 200]),
      2: { fontSize: 44, text: [255, 255, 255, 255], border: [150, 230, 255, 255], background: [0, 110, 210, 255], ...sound('chime'), beam: { color: 'Blue' }, icon: { size: 0, color: 'Blue', shape: 'Raindrop' } },
      3: { fontSize: 42, text: [0, 30, 40, 255], border: [0, 60, 80, 255], background: [60, 210, 230, 255], ...sound('sparkle'), beam: { color: 'Cyan', temp: true }, icon: { size: 1, color: 'Cyan', shape: 'Hexagon' } },
      4: { fontSize: 38, text: [170, 235, 255, 255], border: [40, 120, 160, 255], background: [10, 40, 70, 240], ...sound('soft-bell'), icon: { size: 2, color: 'Cyan', shape: 'Circle' } },
      5: { fontSize: 34, text: [150, 200, 220, 255], border: [30, 70, 90, 255], background: [5, 20, 35, 220] },
      6: { fontSize: 30, text: [130, 160, 175, 255], background: [0, 0, 0, 170] },
    },
  },
  {
    id: 'ember', name: 'Ember', description: 'Fire and gold, loud and unmissable.',
    levels: {
      1: tier1([200, 60, 0]),
      2: { fontSize: 45, text: [255, 240, 200, 255], border: [255, 200, 0, 255], background: [170, 20, 0, 255], ...sound('chime'), beam: { color: 'Orange' }, icon: { size: 0, color: 'Orange', shape: 'Star' } },
      3: { fontSize: 42, text: [40, 10, 0, 255], border: [120, 40, 0, 255], background: [255, 190, 0, 255], ...sound('coin'), beam: { color: 'Yellow', temp: true }, icon: { size: 1, color: 'Yellow', shape: 'Triangle' } },
      4: { fontSize: 38, text: [255, 210, 150, 255], border: [180, 80, 20, 255], background: [70, 20, 5, 240], ...sound('soft-bell'), icon: { size: 2, color: 'Orange', shape: 'Circle' } },
      5: { fontSize: 34, text: [230, 170, 120, 255], border: [110, 50, 20, 255], background: [35, 12, 5, 220] },
      6: { fontSize: 30, text: [170, 130, 100, 255], background: [0, 0, 0, 170] },
    },
  },
  {
    id: 'verdant', name: 'Verdant', description: 'Fresh greens with gold accents.',
    levels: {
      1: tier1([0, 130, 50]),
      2: { fontSize: 44, text: [255, 255, 255, 255], border: [200, 255, 170, 255], background: [20, 140, 60, 255], ...sound('chime'), beam: { color: 'Green' }, icon: { size: 0, color: 'Green', shape: 'Kite' } },
      3: { fontSize: 42, text: [10, 40, 10, 255], border: [30, 80, 20, 255], background: [150, 230, 90, 255], ...sound('sparkle'), beam: { color: 'Green', temp: true }, icon: { size: 1, color: 'Green', shape: 'Pentagon' } },
      4: { fontSize: 38, text: [200, 240, 170, 255], border: [70, 130, 50, 255], background: [20, 50, 20, 240], ...sound('soft-bell'), icon: { size: 2, color: 'Yellow', shape: 'Circle' } },
      5: { fontSize: 34, text: [170, 210, 150, 255], border: [50, 90, 40, 255], background: [10, 28, 10, 220] },
      6: { fontSize: 30, text: [140, 165, 130, 255], background: [0, 0, 0, 170] },
    },
  },
  {
    id: 'mono', name: 'Monochrome', description: 'Black, white and greys. Maximum contrast, minimum noise.',
    levels: {
      1: tier1([0, 0, 0]),
      2: { fontSize: 44, text: [0, 0, 0, 255], border: [0, 0, 0, 255], background: [200, 200, 200, 255], ...sound('chime'), beam: { color: 'Grey' }, icon: { size: 0, color: 'Grey', shape: 'Diamond' } },
      3: { fontSize: 42, text: [255, 255, 255, 255], border: [255, 255, 255, 255], background: [80, 80, 80, 255], ...sound('coin'), icon: { size: 1, color: 'Grey', shape: 'Square' } },
      4: { fontSize: 38, text: [230, 230, 230, 255], border: [120, 120, 120, 255], background: [30, 30, 30, 240], ...game(2, 150) },
      5: { fontSize: 34, text: [180, 180, 180, 255], border: [60, 60, 60, 255], background: [15, 15, 15, 220] },
      6: { fontSize: 30, text: [140, 140, 140, 255], background: [0, 0, 0, 170] },
    },
  },
];

/**
 * Every tier keeps FilterBlade's own sound for it (Currency Tier 1 the Divine sound 6, uniques 3, maps 4 and 5,
 * and so on): a design changes the look, not the sound. A sound file you added yourself stays.
 */
function withFilterSound(st) {
  if (!st) return st;
  const own = st.customSound && !/^poehelper-sounds\//.test(st.customSound);
  if (own) return st;
  const { sound: _s, customSound: _c, customVolume: _v, ...rest } = st;
  return { ...rest, keepSound: true };
}

/**
 * The sound every theme gives each tier level: Tier 1 keeps FilterBlade's own (the Divine sound 6),
 * Tier 2 the game's alert sound 1, Tiers 3 to 6 sound 2. A sound you picked for a tier yourself stays.
 */
const LEVEL_SOUNDS = { 2: 1, 3: 2, 4: 2, 5: 2, 6: 2 };
function withLevelSound(st, level) {
  if (!st) return st;
  const id = LEVEL_SOUNDS[level];
  if (!id) return withFilterSound(st);
  // a sound you picked (a PoE Helper tink, your own file, a game sound) or "No sound" stays
  if (st.customSound || st.noSound || (st.sound?.id && !st.keepSound)) return st;
  const { sound: _s, customSound: _c, customVolume: _v, keepSound: _k, ...rest } = st;
  return { ...rest, sound: { id, volume: 300 } };
}

/** "t1", "t1exalted", "t3boss", "t4c" -> number; "restex", "tnew", "twisdom" -> null.
 *  NeverSink's PoE2 filter names its tiers S, A, B, C, D, E: Tier 1 to 6. */
const LETTER_LEVELS = { s: 1, a: 2, b: 3, c: 4, d: 5, e: 6 };
function tierLevel(tierName) {
  const n = String(tierName || '');
  if (LETTER_LEVELS[n.toLowerCase()] && n.length === 1) return LETTER_LEVELS[n.toLowerCase()];
  const m = /^t(\d)(?!\d)/i.exec(n);
  return m ? Number(m[1]) : null;
}

/** Tier 1 is always the white look with FilterBlade's Divine sound; its text colour (the border too) and size are yours. */
function lockTier1(levels) {
  const t1 = levels?.[1] || {};
  // Tiers 2-6 without a sound of their own get the theme sounds (Tier 2: game sound 1, Tiers 3-6: 2)
  levels = Object.fromEntries(Object.entries(levels || {}).map(([k, st]) => [k, LEVEL_SOUNDS[k] ? withLevelSound(st, Number(k)) : st]));
  return { ...levels, 1: { ...tier1((t1.text || [220, 0, 0]).slice(0, 3), fullLook(t1).fontSize), ...(t1.customVolume ? { customVolume: t1.customVolume } : {}) } };
}

/**
 * Which tiers a design applies to.
 * @param view    tierView() result
 * @param groups  top-level category names to include (e.g. ['currency','divination']); null = all
 */
/**
 * Rares and gear (Loot filter → Rare looks): which design level each kind gets. Their FilterBlade names don't
 * say the level ("t5r1" is the best unidentified tier, not level 5), so they're mapped here. Tier 1 (white)
 * stays for the top currency; the best rares start at level 2.
 */
const RARE_LEVELS = [
  [/^gear->tiered$/, /^t5r\d$/, 2], [/^gear->tiered$/, /^t4r\d$/, 3], [/^gear->tiered$/, /^t3r\d$/, 4], [/^gear->tiered$/, /^t2r\d$/, 5],
  [/^gear->tiered$/, /^(any\d|specialclasses)$/, 6], [/^gear->(tiered|memorystrand)$/, /^stranded/, 2],
  // Tier 0 (rares without an item tier) sit below every item tier: the quiet "any base" look, and the rank of
  // the base shows only in the border (S gold, A silver, B grey); a higher item tier always looks more expensive
  [/^rr(->|$)/, /^t1f?$/, 6, 'S'], [/^rr(->|$)/, /^t2f?$/, 6, 'A'], [/^rr(->|$)/, /^t3$/, 6, 'B'], [/^rr(->|$)/, /^t[45]$/, 6, 'C'],
  [/^gear->memorystrand$/, /^(t\dhigh|anyhigh)$/, 2], [/^gear->memorystrand$/, /^(t\d|any)$/, 3],
  [/^influenced/, /./, 3], [/^exotic->fractured$/, /./, 3], [/^rare->exotic->veiled$/, /./, 4], [/^rare->(exarch|eater)$/, /./, 4],
  [/^exoticbases$/, /./, 4], [/^(rareid|rareblendid|corruptedid|magicid)$/, /./, 4],
  [/^crafting->(qualityperfection|generalgear)$/, /./, 5], [/^exotic->(corruptions|enchanted|crucible|sockets)$/, /./, 5],
  [/^(6l|socketslinks)$/, /./, 5], [/^chancing$/, /./, 5],
  // cluster jewels by enchantment (the Cluster jewels price table): top is Tier 1, good is Tier 2
  [/^jewels->clustereco$/, /_t1$/, 1], [/^jewels->clustereco$/, /_t2$/, 2],
  // cluster jewels by size (what the table falls back to): best passive counts Tier 3, high item level Tier 4, the rest Tier 5
  [/^jewels->cluster$/, /^optimal/, 3], [/^jewels->cluster$/, /^high/, 4], [/^jewels->cluster$/, /^(large|medium|small)$/, 5],
];
const NO_DESIGN = /^decorators(->|$)/; // FilterBlade's size highlights: only their own look
function rareLevel(type, tier) {
  const hit = RARE_LEVELS.find(([tr, xr]) => tr.test(type) && xr.test(tier));
  return hit ? hit[2] : undefined;
}
function rareRank(type, tier) {
  const hit = RARE_LEVELS.find(([tr, xr]) => tr.test(type) && xr.test(tier));
  return hit?.[3] || null;
}
const RANK_BORDER = { S: [255, 200, 90], A: [200, 208, 222], B: [125, 130, 142] };
/** A design level's look for one target: Tier 0 ranks keep the level's look with their rank's border (and S/A the
 *  next level's minimap icon, so the best bases are still found on the map). */
/** 6-socket items (vendor recipe): FilterBlade's white look in every design, so they never pass for a rare or currency */
const SIX_SOCKET_LOOK = { fontSize: FULL_SIZE, text: [255, 255, 255, 255], border: [255, 255, 255, 255], background: [155, 138, 138, 255], sound: { id: 2, volume: 300 }, beam: { color: 'Grey' }, icon: { size: 2, color: 'Grey', shape: 'Hexagon' } };
const isSixSockets = (t) => /^socketslinks$/.test(t.type || '') && /^6sockets/.test(t.tier || '');

function lookFor(t, levels, { rareStyle = 'yellow' } = {}) {
  if (isSixSockets(t)) return JSON.parse(JSON.stringify(SIX_SOCKET_LOOK));
  const st = levels[t.level];
  if (!st) return null;
  if (rareStyle === 'yellow') { const y = rareYellowLook(t, levels); if (y) return y; }
  const out = fullLook(withLevelSound(JSON.parse(JSON.stringify(st)), t.level));
  if (t.rank && RANK_BORDER[t.rank]) {
    out.border = [...RANK_BORDER[t.rank], 255];
    const up = levels[t.level - 1];
    if ((t.rank === 'S' || t.rank === 'A') && up?.icon && !out.icon) out.icon = { ...up.icon, size: 2 };
  }
  return out;
}

/**
 * Rare looks → "Game rare yellow": unidentified tiered rares (FilterBlade "t5r1": item tier 5, rank 1) and untiered
 * rares (Tier 0 ranks S/A/B/C) in the game's rare yellow, so they never look like currency or fragments. The base rank
 * sets how strong the yellow is, the item tier makes it louder; untiered ones are a step quieter than Tier 1.
 * Size and sound stay the design level's. Other rare kinds (influenced, fractured…) keep the theme.
 */
const RARE_YELLOW = [255, 216, 74];
const YELLOW_STEPS = [
  { background: [...RARE_YELLOW, 255], text: [20, 16, 0, 255], border: [255, 255, 255, 255], icon: { size: 0, color: 'Yellow', shape: 'Diamond' } },
  { background: [48, 40, 6, 255], text: [...RARE_YELLOW, 255], border: [...RARE_YELLOW, 255], icon: { size: 1, color: 'Yellow', shape: 'Diamond' } },
  { background: [24, 20, 4, 240], text: [236, 206, 96, 255], border: [120, 100, 30, 255], icon: { size: 2, color: 'Yellow', shape: 'Diamond' } },
  { background: [10, 9, 4, 220], text: [190, 170, 100, 255] },
];
const RANK_STRENGTH = { 1: 1, 2: 0.7, 3: 0.4, S: 1, A: 0.7, B: 0.4, C: 0.25 };
/** null when the target isn't a plain (tiered or untiered) rare */
function rareYellowStep(t) {
  let tier = null;
  let rank = null;
  const m = /^t(\d)r(\d)$/.exec(t.tier || '');
  if (/^gear->tiered$/.test(t.type) && m) { tier = Number(m[1]); rank = Number(m[2]); }
  else if (/^gear->tiered$/.test(t.type) && /^(any\d|specialclasses)$/.test(t.tier || '')) { tier = 1; rank = 2; }
  else if (/^rr(->|$)/.test(t.type) && t.rank) { tier = 0; rank = t.rank; }
  else return null;
  const s = Math.min(1, (RANK_STRENGTH[rank] ?? 0.4) * (tier ? 0.55 + tier * 0.09 : 0.45));
  return { step: s > 0.85 ? 0 : s > 0.55 ? 1 : s > 0.35 ? 2 : 3, beam: tier >= 4 && s > 0.55 };
}
function rareYellowLook(t, levels) {
  const y = rareYellowStep(t);
  const st = levels[t.level];
  if (!y || !st) return null;
  const base = fullLook(withLevelSound(JSON.parse(JSON.stringify(st)), t.level));
  const look = { ...base, ...JSON.parse(JSON.stringify(YELLOW_STEPS[y.step])) };
  if (!YELLOW_STEPS[y.step].border) delete look.border;
  if (!YELLOW_STEPS[y.step].icon) delete look.icon;
  if (y.beam) look.beam = { color: 'Yellow', ...(y.step ? { temp: true } : {}) }; else delete look.beam;
  return look;
}

// PoE2 uniques and chancing bases have looks of their own (UNIQUE_LOOKS2, CHANCE_LOOK2 in services.js): a design never colours them
const ownLooks = (view, type) => view.game === 'poe2' && /^(uniques|chancing)(->|$)/.test(type);
function targetsFor(view, groups = null) {
  const out = [];
  for (const t of view.types) {
    const g = t.type.split('->')[0];
    if (groups && !groups.includes(g)) continue;
    if (NO_DESIGN.test(t.type) || ownLooks(view, t.type)) continue;
    for (const tier of t.tiers) {
      if (tier.generated) continue;
      const rl = rareLevel(t.type, tier.tier);
      if (tier.special && rl === undefined) continue;
      const level = rl !== undefined ? rl : tierLevel(tier.tier);
      if (!level || !LEVELS.includes(level)) continue;
      out.push({ key: tier.key, type: t.type, tier: tier.tier, level, rank: rareRank(t.type, tier.tier) });
    }
  }
  return out;
}

/** Returns a new patch with the design's styles written into every target tier. */
function applyDesign(view, patch, levels, { groups = null, origView = null, rareStyle = 'yellow' } = {}) {
  const styles = { ...(patch.styles || {}) };
  const targets = targetsFor(view, groups);
  let count = 0;
  for (const t of targets) {
    const look = lookFor(t, levels, { rareStyle });
    if (!look) continue;
    styles[t.key] = look;
    count++;
  }
  count += stackedColours(view, styles, levels);
  if (origView) count += paletteColours(origView, styles, levels);
  return { patch: { ...patch, moves: { ...(patch.moves || {}) }, styles }, count, categories: new Set(targets.map((t) => t.type)).size };
}

/**
 * Stacked currency (Tier 1-7 by stack size) takes the design's colours only: text, border and
 * background of the same tier level (Tier 7 uses Tier 6's). Size, sound, beam and icon stay as the
 * filter has them. Writes into `styles`; returns how many tiers it coloured.
 */
function stackedColours(view, styles, levels) {
  let n = 0;
  for (const t of view.types) {
    if (!/->stacked/.test(t.type)) continue;
    for (const tier of t.tiers) {
      if (tier.generated || !(tier.conditions || []).every((c) => /^(Class|Rarity|StackSize)\b/.test(c))) continue;
      const level = Math.min(6, tierLevel(tier.tier) || 0);
      const look = levels?.[level];
      if (!level || !look) continue;
      const own = styles[tier.key] || tier.style || {};
      const next = { ...own };
      for (const k of ['text', 'border', 'background']) { if (look[k]) next[k] = [...look[k].slice(0, 3), 255]; else delete next[k]; }
      if (!own.sound && !own.customSound) next.keepSound = true; // the filter's own sound lines stay
      styles[tier.key] = next;
      n++;
    }
  }
  return n;
}

// ---------- themes made from two hues (the extra presets and "Random") ----------
function hsl(h, sat, lig, a = 255) {
  const S = sat / 100, L = lig / 100;
  const k = (n) => (n + h / 30) % 12;
  const f = (n) => L - S * Math.min(L, 1 - L) * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255), a];
}
/** The game's beam / minimap colour closest to a hue. */
function gameColour(h, sat = 80) {
  if (sat < 15) return 'White';
  const x = ((h % 360) + 360) % 360;
  return x < 15 ? 'Red' : x < 40 ? 'Orange' : x < 65 ? 'Yellow' : x < 160 ? 'Green' : x < 200 ? 'Cyan' : x < 255 ? 'Blue' : x < 300 ? 'Purple' : x < 340 ? 'Pink' : 'Red';
}
const SHAPES = ['Star', 'Diamond', 'Hexagon', 'Circle', 'Triangle', 'Square', 'Pentagon', 'Moon', 'Raindrop', 'Kite', 'Cross'];
/**
 * A full theme from a main hue and an accent hue: Tier 1 white (as every theme), Tier 2 the main colour,
 * Tier 3 the accent, then darker and quieter steps of the main colour.
 */
function paletteTheme({ id, name, description, hue, accent = hue + 30, sat = 85, shapes = ['Star', 'Diamond', 'Circle'] }) {
  const c1 = gameColour(hue, sat), c2 = gameColour(accent, sat);
  return {
    id, name, description,
    levels: {
      1: tier1(hsl(hue, Math.min(100, sat + 10), 38).slice(0, 3)),
      2: { fontSize: 45, text: [255, 255, 255, 255], border: hsl(hue, 100, 86), background: hsl(hue, sat, 42), ...sound('chime'), beam: { color: c1 }, icon: { size: 0, color: c1, shape: shapes[0] } },
      3: { fontSize: 42, text: hsl(accent, 80, 10), border: hsl(accent, 90, 22), background: hsl(accent, sat, 58), ...sound('sparkle'), beam: { color: c2, temp: true }, icon: { size: 1, color: c2, shape: shapes[1] } },
      4: { fontSize: 38, text: hsl(hue, 80, 82), border: hsl(hue, 55, 40), background: hsl(hue, 60, 14, 240), ...sound('soft-bell'), icon: { size: 2, color: c1, shape: shapes[2] } },
      5: { fontSize: 34, text: hsl(hue, 35, 72), border: hsl(hue, 30, 26), background: hsl(hue, 40, 8, 220) },
      6: { fontSize: 30, text: hsl(hue, 10, 62), background: [0, 0, 0, 170] },
    },
  };
}
PRESETS.push(
  paletteTheme({ id: 'rose', name: 'Rose gold', description: 'Soft pinks with warm gold.', hue: 335, accent: 40, sat: 70, shapes: ['Kite', 'Star', 'Circle'] }),
  paletteTheme({ id: 'emerald', name: 'Emerald', description: 'Deep greens and jade.', hue: 145, accent: 170, sat: 75, shapes: ['Diamond', 'Hexagon', 'Circle'] }),
  paletteTheme({ id: 'arctic', name: 'Arctic', description: 'Ice blue and frost white, very clean.', hue: 198, accent: 185, sat: 60, shapes: ['Raindrop', 'Diamond', 'Circle'] }),
  paletteTheme({ id: 'toxic', name: 'Toxic', description: 'Acid green and yellow, impossible to miss.', hue: 95, accent: 60, sat: 95, shapes: ['Cross', 'Triangle', 'Circle'] }),
  paletteTheme({ id: 'royal', name: 'Royal gold', description: 'Gold and amber, rich and warm.', hue: 42, accent: 25, sat: 90, shapes: ['Star', 'Pentagon', 'Circle'] }),
  paletteTheme({ id: 'crimson', name: 'Crimson night', description: 'Blood red with dusky purple.', hue: 355, accent: 285, sat: 80, shapes: ['Moon', 'Diamond', 'Circle'] }),
  paletteTheme({ id: 'sunset', name: 'Sunset', description: 'Orange to magenta, like the evening sky.', hue: 18, accent: 320, sat: 85, shapes: ['Star', 'Kite', 'Circle'] }),
  paletteTheme({ id: 'bubblegum', name: 'Bubblegum', description: 'Hot pink with soft lilac, sweet and bright.', hue: 325, accent: 295, sat: 92, shapes: ['Star', 'Kite', 'Circle'] }),
  paletteTheme({ id: 'cyber', name: 'Cyber', description: 'Electric cyan with hot pink.', hue: 185, accent: 315, sat: 95, shapes: ['Hexagon', 'Square', 'Circle'] }),
);

/** "Random": a fresh pair of hues and shapes each time. rnd lets tests pick the numbers. */
function randomTheme(rnd = Math.random) {
  const hue = Math.floor(rnd() * 360);
  const accent = (hue + 30 + Math.floor(rnd() * 300)) % 360;
  const pick = () => SHAPES[Math.floor(rnd() * SHAPES.length)];
  const t = paletteTheme({ id: 'random', name: 'Random', description: 'A random colour palette.', hue, accent, sat: 65 + Math.floor(rnd() * 35), shapes: [pick(), pick(), 'Circle'] });
  t.levels.giga = gigaLook(t.levels[1]);
  t.levels = fullLevels(t.levels, FULL_SIZE);
  return t;
}

function fullLevels(levels, size) {
  return Object.fromEntries(Object.entries(levels || {}).map(([k, st]) => [k, fullLook(st, size)]));
}
for (const p of PRESETS) { p.levels.giga = gigaLook(p.levels[1]); p.levels = fullLevels(p.levels, FULL_SIZE); }

/**
 * Other items that look like one of the filter's tier levels (a special case drawn in Tier 2's orange,
 * say) take that level's colours from your design, so nothing keeps FilterBlade's old palette.
 * origView: the tier view of the filter as FilterBlade made it (its own colours). The palette is
 * learnt from the design's own tiers there: each colour set used by at least 3 of them belongs to
 * the level most of them have. Only colours change; size, sound, beam and icon stay.
 */
const COLOUR_KEYS = ['text', 'border', 'background'];
const near = (a, b) => (!a && !b) || (a && b && Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) <= 40);
function paletteColours(origView, styles, levels) {
  const targets = targetsFor(origView);
  const targetKeys = new Set(targets.map((t) => t.key));
  const byKey = new Map(origView.types.flatMap((t) => t.tiers.map((x) => [x.key, x])));
  const votes = new Map(); // colour set -> { style, levels: {level: n}, n }
  const sig = (st) => COLOUR_KEYS.map((k) => (st?.[k] ? st[k].slice(0, 3).join(',') : '-')).join('/');
  for (const t of targets) {
    const x = byKey.get(t.key);
    if (!x || x.action !== 'Show' || x.off) continue;
    const k = sig(x.style);
    if (k === '-/-/-') continue;
    const v = votes.get(k) || { style: x.style, levels: {}, n: 0 };
    v.levels[t.level] = (v.levels[t.level] || 0) + 1;
    v.n++;
    votes.set(k, v);
  }
  const palette = [...votes.values()].filter((v) => v.n >= 3).map((v) => ({ style: v.style, level: Number(Object.entries(v.levels).sort((a, b) => b[1] - a[1])[0][0]) }));
  let n = 0;
  for (const t of origView.types) {
    if (/->stacked/.test(t.type) || ownLooks(origView, t.type)) continue; // stackedColours does the stacked ones
    for (const x of t.tiers) {
      if (targetKeys.has(x.key) || x.generated || x.own || x.action !== 'Show' || x.off) continue;
      const hit = palette.find((p) => COLOUR_KEYS.every((k) => near(p.style[k], x.style?.[k])));
      const look = hit && levels?.[hit.level];
      if (!look) continue;
      const own = styles[x.key] || x.style || {};
      const next = { ...own };
      for (const k of COLOUR_KEYS) { if (look[k]) next[k] = [...look[k].slice(0, 3), 255]; else delete next[k]; }
      if (!own.sound && !own.customSound) next.keepSound = true;
      styles[x.key] = next;
      n++;
    }
  }
  return n;
}

/** The looks of your current Tier designer design, by level (1 white … 6), from the settings */
function currentLevels(get) {
  const d = get('designer') || {};
  const preset = PRESETS.find((p) => p.id === (d.presetId || 'classic')) || PRESETS[0];
  return lockTier1(fullLevels(d.levels || preset.levels));
}
/** The Cluster jewels table's two looks (top, good) in your design */
function clusterLooks(get) {
  const lv = currentLevels(get);
  const look = (n) => (lv[n] ? fullLook(withLevelSound(JSON.parse(JSON.stringify(lv[n])), n)) : null);
  return { t1: look(1), t2: look(2) };
}

// the item a preview shows for each tier: from your own currency tiers, the best-known one in each
const WELL_KNOWN = ['Mirror of Kalandra', 'Divine Orb', 'Exalted Orb', 'Chaos Orb', 'Orb of Annulment', 'Vaal Orb', 'Regal Orb', 'Orb of Alchemy',
  'Orb of Scouring', 'Gemcutter\'s Prism', 'Orb of Fusing', 'Chromatic Orb', 'Jeweller\'s Orb', 'Orb of Alteration', 'Orb of Chance', 'Blessed Orb',
  'Orb of Regret', 'Orb of Transmutation', 'Orb of Augmentation', 'Armourer\'s Scrap', 'Blacksmith\'s Whetstone', 'Portal Scroll', 'Scroll of Wisdom',
  // Path of Exile 2
  'Perfect Exalted Orb', 'Greater Exalted Orb', 'Perfect Chaos Orb', 'Greater Chaos Orb', 'Artificer\'s Orb', 'Lesser Jeweller\'s Orb', 'Greater Orb of Transmutation'];
const DEFAULT_SAMPLES = { giga: 'Mirror of Kalandra', 1: 'Divine Orb', 2: 'Exalted Orb', 3: 'Chaos Orb', 4: 'Orb of Alchemy', 5: 'Orb of Fusing', 6: 'Orb of Transmutation' };
/** view: the filter's tier view -> { giga, 1, …, 6 }: an item from each of your currency tiers (a tier with none keeps the default). */
function sampleItems(view) {
  const cur = view?.types?.find((t) => t.type === 'currency');
  if (!cur) return { ...DEFAULT_SAMPLES };
  const rank = (b) => { const i = WELL_KNOWN.indexOf(b); return i < 0 ? 999 : i; };
  const best = (bases) => [...bases].sort((a, b) => rank(a) - rank(b))[0];
  const out = {}; const used = new Set();
  const take = (lv, bases) => { const left = bases.filter((b) => !used.has(b)); const b = left.length ? best(left) : null; if (b) { out[lv] = b; used.add(b); } };
  const giga = cur.tiers.find((t) => /^giga$/i.test(t.customName || '') && t.bases?.length);
  if (giga) take('giga', giga.bases);
  for (const lv of [1, 2, 3, 4, 5, 6]) {
    const bases = cur.tiers.filter((t) => !t.special && !t.generated && tierLevel(t.tier) === lv && !/^giga$/i.test(t.customName || '')).flatMap((t) => t.bases || []);
    take(lv, bases);
  }
  for (const [k, v] of Object.entries(DEFAULT_SAMPLES)) if (!out[k]) out[k] = used.has(v) ? (k === 'giga' ? 'Giga item' : `Tier ${k} item`) : v;
  return out;
}

module.exports = { sampleItems, currentLevels, clusterLooks, SIX_SOCKET_LOOK, isSixSockets, rareYellowStep, rareYellowLook, RARE_YELLOW, RARE_LEVELS, rareLevel, rareRank, lookFor, paletteColours, stackedColours, fullLook, fullLevels, FULL_SIZE, withLevelSound, LEVEL_SOUNDS, withFilterSound, randomTheme, paletteTheme, gameColour, gigaLook, PRESETS, LEVELS, TINK, TIER1_SOUND, tierLevel, lockTier1, targetsFor, applyDesign, tier1 };
