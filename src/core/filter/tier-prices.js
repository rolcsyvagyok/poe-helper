'use strict';
/**
 * Live prices for FilterBlade tiers. FilterBlade tiers by price when the filter is generated;
 * prices drift afterwards. This compares each base's current poe.ninja price with the
 * typical price of its tier and suggests moves when an item clearly belongs elsewhere.
 */

const { norm, trendOf, isBigChange } = require('../ninja');

const UNIQUE_CATS = ['UniqueWeapon', 'UniqueArmour', 'UniqueAccessory', 'UniqueFlask', 'UniqueJewel', 'UniqueRelic', 'UniqueTincture'];

/** Which poe.ninja categories price a FilterBlade category. Empty = no prices for it. */
function categoriesForType(type) {
  const [g, ...rest] = type.split('->');
  const sub = rest.join('->');
  if (g === 'divination') return ['DivinationCard'];
  if (g === 'fragments') return sub.includes('scarabs') ? ['Scarab', 'AllflameEmber'] : ['Fragment', 'Invitation', 'Memory'];
  if (g === 'uniques') return sub === 'maps' ? ['UniqueMap'] : sub ? [] : UNIQUE_CATS;
  if (g === 'runesgrafts') return ['Runegraft'];
  if (g === 'vials') return ['Vial'];
  if (g === 'mapenchantments') return ['AllflameEmber'];
  if (g === 'corpses') return ['Corpse'];
  if (g === 'currency') {
    const map = { fossil: ['Fossil'], oil: ['Oil'], essence: ['Essence'], deliriumorbs: ['DeliriumOrb'], 'trial->omen': ['Omen'], 'trial->tattoo': ['Tattoo'], ducats: ['Ducat'], 'splinter->simulacrum': ['Fragment'] };
    if (map[sub]) return map[sub];
    if (/splinter/.test(sub)) return ['Fragment', 'Currency'];
    return ['Currency', 'Artifact', 'Astrolabe', 'EnshroudingCrystal', 'DjinnCoin', 'AllflameEmber'];
  }
  return [];
}

/** a unique's text for the hover card, when the list has it */
const itemText = (l) => (l.explicit || l.implicit ? { implicit: l.implicit || [], explicit: l.explicit || [], flavour: l.flavour || null, level: l.level || null } : {});

/** base name -> { chaos, max?, listings } from parsed poe.ninja categories.
 *  noDrop: unique names that can't drop (The Taming in PoE2): listed on the base, but its price doesn't count.
 *  boss: unique names only bosses drop. A base with only those is a boss base (`boss: true`); on a base that also
 *  has uniques any monster drops, they are listed but don't count (a map's Diamond is never Megalomaniac). */
function priceIndex(type, catData, { noDrop = null, boss = null } = {}) {
  const out = new Map();
  const isUniques = type.split('->')[0] === 'uniques' && !type.includes('->');
  const common = new Set(); // bases with a unique any monster drops
  if (isUniques && boss) for (const lines of Object.values(catData)) for (const l of lines || []) if (l.baseType && !boss.has(l.name) && !noDrop?.has(l.name)) common.add(norm(l.baseType));
  for (const [list, lines] of Object.entries(catData)) {
    for (const l of lines || []) {
      if (isUniques) {
        // Uniques are tiered by base type: the cheapest unique on a base decides how safe it is to show.
        if (!l.baseType || l.links) continue;
        const k = norm(l.baseType);
        const e = out.get(k) || { chaos: Infinity, max: 0, maxSure: 0, listings: 0, names: [], versions: [] };
        if (/jewel/i.test(list)) e.jewel = true; // poe.ninja's unique jewel list: worth a lot unidentified
        const isBoss = !!boss?.has(l.name);
        if (isBoss && !common.has(k)) e.boss = true;
        // a boss unique on a common base: not its price, but a boss can drop it, so it keeps the base shown (bossBest)
        if (isBoss && common.has(k)) e.bossBest = Math.max(e.bossBest || 0, l.chaos);
        if (noDrop?.has(l.name) || (isBoss && common.has(k))) {
          e.versions.push({ ...itemText(l), name: l.name, variant: l.variant || null, chaos: l.chaos, listings: l.listingCount ?? null, ...(isBoss ? { boss: true } : { noDrop: true }) });
          out.set(k, e);
          continue;
        }
        e.chaos = Math.min(e.chaos, l.chaos);
        e.max = Math.max(e.max, l.chaos);
        // a price from a handful of listings (a 3-listing Foulborn roll at 800c) doesn't make a base valuable
        if ((l.listingCount ?? 0) >= SURE_LISTINGS) e.maxSure = Math.max(e.maxSure, l.chaos);
        e.listings += l.listingCount || 0;
        if (e.names.length < 4) e.names.push(l.name);
        e.versions.push({ ...itemText(l), name: l.name, variant: l.variant || null, chaos: l.chaos, listings: l.listingCount ?? null, ...(isBoss ? { boss: true } : {}) });
        out.set(k, e);
      } else {
        const k = norm(l.name);
        const prev = out.get(k);
        if (!prev || (l.listingCount ?? l.volume ?? 0) > (prev.listings ?? 0)) {
          const trend = trendOf(l.sparkline, l.chaos);
          out.set(k, { name: l.name, chaos: l.chaos, listings: l.listingCount ?? l.volume ?? null, ...(trend ? { trend, big: isBigChange(trend) } : {}) });
        }
      }
    }
  }
  // each base's versions, most valuable first (shown on the Loot filter page and in the price check)
  if (isUniques) for (const e of out.values()) e.versions = e.versions.sort((a, b) => b.chaos - a.chaos);
  return out;
}

const SURE_LISTINGS = 5;
// "High variety" unique tiers hold bases where one version is worth a lot even if the usual one isn't.
// They are never filled by the cheapest price; a base stays while a version is worth at least this much.
// Boss drops (t3boss) too: a boss base stays while one of its uniques is worth 3c, else it moves by price.
const VARIETY_FLOOR = { multispecialhigh: 20, multispecial: 5, t3boss: 3 };
const VARIETY = /^(multi|t3boss|exdust|earlyleague)/;
// how far apart a base's uniques must be in price for the multi-bases tier, and for the top multi-bases tier
const SPREAD = 10;
const SPREAD_HUGE = 100;

const median = (xs) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/**
 * @param typeView one entry of tierView().types
 * @param index    priceIndex() result
 * @returns {{prices, tiers: {key: {median, priced}}, suggestions: [{base, from, to, chaos, typicalFrom, typicalTo}]}}
 */
function analyse(typeView, index, { factor = 3 } = {}) {
  const prices = {};
  const tiers = {};
  const ranked = []; // normal, movable tiers with a typical price
  for (const t of typeView.tiers) {
    const vals = [];
    for (const b of t.bases) {
      const p = index.get(norm(b));
      if (p && Number.isFinite(p.chaos)) {
        prices[b] = p;
        if (!t.special) vals.push(p.chaos);
      }
    }
    const med = median(vals);
    tiers[t.key] = { median: med, priced: vals.length, total: t.bases.length };
    if (t.hasBaseList && !t.special && !t.generated && !t.own && !VARIETY.test(t.tier) && med != null && vals.length >= 2) ranked.push({ tier: t.tier, key: t.key, median: med, action: t.action });
  }
  const suggestions = [];
  if (ranked.length >= 2) {
    for (const t of typeView.tiers) {
      if (!t.hasBaseList || t.special || t.generated || t.own || VARIETY.test(t.tier)) continue;
      const own = tiers[t.key]?.median;
      for (const b of t.bases) {
        const p = prices[b];
        if (!p || own == null || p.listings === 0) continue;
        // closest tier by price ratio
        const best = ranked.reduce((a, r) => (Math.abs(Math.log((p.chaos + 0.1) / (r.median + 0.1))) < Math.abs(Math.log((p.chaos + 0.1) / (a.median + 0.1))) ? r : a));
        const off = (p.chaos + 0.1) / (own + 0.1);
        if (best.tier !== t.tier && (off >= factor || off <= 1 / factor)) {
          suggestions.push({ base: b, from: t.tier, to: best.tier, chaos: p.chaos, typicalFrom: own, typicalTo: best.median, direction: off > 1 ? 'up' : 'down', toAction: best.action });
        }
      }
    }
  }
  suggestions.sort((a, b) => Math.abs(Math.log((b.chaos + 0.1) / (b.typicalFrom + 0.1))) - Math.abs(Math.log((a.chaos + 0.1) / (a.typicalFrom + 0.1))));

  // Colour per item: how well its price fits the tier it's in.
  //   good: within 2x of the tier's typical price   warn: 2-3x off   bad: more than 3x off
  //   none: no price, or a special/catch-all tier that isn't a price band
  const fit = {};
  const counts = { good: 0, warn: 0, bad: 0, none: 0 };
  for (const t of typeView.tiers) {
    const med = tiers[t.key]?.median;
    const band = t.hasBaseList && !t.special && !t.generated && !t.own && !VARIETY.test(t.tier) && med != null && tiers[t.key].priced >= 2;
    const floor = VARIETY_FLOOR[t.tier];
    for (const b of t.bases) {
      const p = prices[b];
      let level = 'none';
      let dir = null;
      // High variety: fits while one version (5+ listed) is worth the tier
      if (floor != null && p) {
        const top = p.maxSure ?? p.max ?? p.chaos;
        level = top >= floor ? 'good' : top >= floor / 2 ? 'warn' : 'bad';
        dir = top >= floor ? null : 'down';
      }
      if (band && p) {
        const r = (p.chaos + 0.1) / (med + 0.1);
        const off = Math.max(r, 1 / r);
        level = off <= 2 ? 'good' : off <= 3 ? 'warn' : 'bad';
        dir = r > 1 ? 'up' : 'down';
      }
      fit[`${t.tier}\t${b}`] = { level, dir };
      counts[level]++;
    }
  }
  return { prices, tiers, suggestions, fit, counts };
}

// Tiers that must never be auto-tiered into: new/unknown items, exceptions, catch-alls.
const NOT_TARGET = /^(tnew|new|ex|restex|rest$|hide$|exhide|multi|t3boss|earlyleague)/i;

/**
 * Auto-tier plan for one FilterBlade category.
 *
 * Each eligible tier gets a price floor ("from X chaos"). Suggested floors sit halfway (geometric
 * mean) between neighbouring tiers' typical prices; `cfg.thresholds[tier]` overrides them. An item
 * goes to the highest tier whose floor it reaches, but only moves if it's clearly outside its
 * current tier's range (`margin`), so prices hovering at a boundary don't shuffle items back and forth.
 *
 * Like FilterBlade's "Apply currency" table, each tier can be left out (`include[tier] = false`):
 * an excluded tier is never filled and its items stay where they are. `rest` says what happens to
 * items cheaper than the lowest included tier: 'keep' (stay where they are) or 'hide'.
 *
 * @param typeView  one entry of tierView().types
 * @param index     priceIndex() result
 * @param cfg { thresholds?: {tier: chaos}, include?: {tier: bool}, rest?: 'keep'|'hide', minListings = 5, margin = 1.5, includeNew = false, knownNames? }
 */
const HIDE_TARGET = '__hide__';
/** an item with what the hover shows: price, listings, the week's change, and (uniques) every unique on the base */
const hoverOf = (name, p, chaos = p.chaos) => ({ name, chaos, listings: p.listings ?? null, change: p.trend?.change ?? null, versions: p.versions || undefined });

function autoTierPlan(typeView, index, cfg = {}) {
  const minListings = cfg.minListings ?? 5;
  const margin = Math.max(1, cfg.margin ?? 1.5);
  const user = cfg.thresholds || {};
  const include = cfg.include || {};
  const hideRest = cfg.rest === 'hide';
  const a = analyse(typeView, index, { factor: Infinity });
  const userOf = (t) => (user[t.tier] !== '' && user[t.tier] != null && Number.isFinite(+user[t.tier]) ? +user[t.tier] : null);
  // Single-item tiers (NeverSink's "twisdom", "scrollfragments", ...) are purpose-built, not price bands,
  // unless the tier has a price set: moves can leave a price tier with one item or none, and it's still filled.
  // Switched-off tiers are skipped too (an item moved there would fall through to later rules), unless they're
  // only off because they're empty (fillable).
  // Your own tiers ("Giga") are yours: never filled by prices, and what you put there stays.
  const eligible = typeView.tiers.filter((t) => t.hasBaseList && !t.special && !t.generated && !t.own && (!t.off || t.fillable) && !NOT_TARGET.test(t.tier) && (t.bases.length > 1 || userOf(t) != null));
  // examples: the tier's priciest items now, so you can see what each tier holds
  const examplesOf = (t) => t.bases.filter((b) => a.prices[b]).sort((x, y) => a.prices[y].chaos - a.prices[x].chaos).slice(0, 6).map((b) => hoverOf(b, a.prices[b]));
  const rows = eligible.map((t) => ({ tier: t.tier, key: t.key, action: t.action, median: a.tiers[t.key]?.median ?? null, user: userOf(t), included: include[t.tier] !== false, examples: examplesOf(t) }));
  // Keep the filter's own order (FilterBlade lists tiers from most to least valuable). Typical prices
  // are clamped so each tier sits below the one above it, even if some of its items have drifted.
  const placed = rows.filter((t) => t.included && (t.median != null || t.user != null));
  let cap = Infinity;
  for (const t of placed) {
    t.typical = Math.min(t.median ?? t.user, cap / 1.5);
    cap = t.typical;
  }
  for (let i = 0; i < placed.length; i++) {
    const next = placed[i + 1];
    placed[i].suggested = next ? Math.round(Math.sqrt(Math.max(placed[i].typical, 0.01) * Math.max(next.typical, 0.01)) * 100) / 100
      : hideRest ? Math.round(placed[i].typical / 2 * 100) / 100 : 0;
  }
  let prevMin = Infinity;
  for (let i = 0; i < placed.length; i++) {
    const last = i === placed.length - 1;
    placed[i].min = Math.min(placed[i].user ?? (last && !hideRest ? 0 : placed[i].suggested), prevMin);
    prevMin = placed[i].min;
  }
  const lowest = placed[placed.length - 1];
  const hideTier = { tier: HIDE_TARGET, action: 'Hide' };
  const targetFor = (p) => placed.find((t) => p >= t.min) || (hideRest ? hideTier : lowest);
  const generated = typeView.tiers.find((t) => t.generated);
  const rangeOf = (tier) => {
    if (generated && tier === generated.tier) return hideRest && lowest ? { lo: 0, hi: lowest.min } : null;
    const i = placed.findIndex((t) => t.tier === tier);
    if (i < 0) return null;
    return { lo: placed[i].min, hi: i === 0 ? Infinity : placed[i - 1].min };
  };

  // uniques: NeverSink's tier for bases with a cheap and a pricey unique (Heavy Belt: Headhunter)
  const tierNamed = (name) => typeView.tiers.find((x) => x.tier === name && x.hasBaseList && !x.off);
  const bestOf = (p) => p.maxSure ?? 0; // a version's price only counts with enough listings
  const moves = [];
  const skipped = { fewListings: [], unpriced: 0 };
  const seen = new Set();
  if (placed.length >= (hideRest ? 1 : 2)) {
    for (const t of typeView.tiers) {
      if (!t.hasBaseList || t.special || (t.generated && !hideRest)) continue;
      for (const b of t.bases) {
        if (seen.has(b)) continue;
        seen.add(b);
        const p = index.get(norm(b));
        if (!p || !Number.isFinite(p.chaos)) { skipped.unpriced++; continue; }
        if (p.listings != null && p.listings < minListings) { skipped.fewListings.push(b); continue; }
        // unique jewels are worth a lot unidentified: always the top tier
        if (p.jewel && placed[0]) {
          if (t.tier !== placed[0].tier) moves.push({ base: b, from: t.tier, to: placed[0].tier, toAction: placed[0].action, chaos: p.chaos, best: bestOf(p), listings: p.listings ?? null, direction: 'jewel', trend: p.trend || null, big: !!p.big });
          continue;
        }
        // only bosses drop its uniques: the boss drop tier
        // or a boss can drop a unique worth 3c+ on it, and its other uniques would put it in a hidden tier or one under 3c
        const own = targetFor(bestOf(p) || p.chaos);
        const ownLow = !own || own.action === 'Hide' || !(own.min >= VARIETY_FLOOR.t3boss);
        const bossTier = (p.boss || ((p.bossBest || 0) >= VARIETY_FLOOR.t3boss && ownLow)) && tierNamed('t3boss');
        if (bossTier) {
          if (t.tier !== bossTier.tier) moves.push({ base: b, from: t.tier, to: bossTier.tier, toAction: bossTier.action, chaos: p.chaos, best: bestOf(p) || p.chaos, listings: p.listings ?? null, direction: 'boss', variety: true, trend: p.trend || null, big: !!p.big });
          continue;
        }
        // Uniques (dropped unidentified, so the base can be any of them): its most valuable unique decides the tier,
        // unless its uniques differ a lot in price: 10x apart -> multi-bases; 100x and the best worth the top tier ->
        // top multi-bases (Headhunter, Mageblood). Bases in those two tiers are sorted again the same way.
        const top = placed[0];
        // in a multi tier, or in boss drops while its other uniques put it in a shown tier of 3c+ (Shrine Sceptre): sorted again
        const multi = /^multispecial/.test(t.tier) || (t.tier === 't3boss' && !ownLow);
        if (p.versions?.length && top && (multi || !VARIETY.test(t.tier))) {
          const best = bestOf(p) || p.chaos;
          // chase uniques (Gnashing Sash, Headhunter) are rare, so few listed: any listing counts for the spread
          const chase = Math.max(best, p.max || 0);
          const ratio = chase / Math.max(p.chaos, 0.01);
          const high = tierNamed('multispecialhigh');
          const low = tierNamed('multispecial');
          let want = null;
          let direction = 'multi';
          const allTop = p.chaos >= top.min; // every unique on it is worth the top tier: just the top tier
          if (!allTop && high && ratio >= SPREAD_HUGE && chase >= top.min) want = high;
          else if (!allTop && low && ratio >= SPREAD && chase >= VARIETY_FLOOR.multispecial) want = low;
          else {
            const r = rangeOf(t.tier);
            if (!r && !multi) continue; // a tier prices don't fill (excluded, new): yours
            if (r && best >= r.lo / margin && best < r.hi * margin) continue; // close enough to its own tier
            want = targetFor(best);
            if (multi) { // leaving a multi tier: back where FilterBlade had it, else a shown tier (never hidden by this)
              const back = cfg.movedFrom?.[b];
              const shown = placed.filter((x) => x.action !== 'Hide');
              want = (back && !VARIETY.test(back) && typeView.tiers.find((x) => x.tier === back)) || shown.find((x) => best >= x.min) || shown[shown.length - 1];
            }
            const lowShown = placed.filter((x) => x.action !== 'Hide').pop();
            if (cfg.alwaysShow?.has(b) && want?.action === 'Hide' && lowShown) want = lowShown;
            direction = r && best >= r.hi ? 'up' : 'down';
          }
          if (!want || want.tier === t.tier || (t.generated && want === hideTier)) continue;
          if ((t.action === 'Hide' || t.generated) && want.action === 'Hide') continue; // hidden -> hidden: nothing changes in game
          moves.push({ base: b, from: t.tier, to: want.tier, toAction: want.action, chaos: p.chaos, best, listings: p.listings ?? null, direction, variety: direction === 'multi', trend: p.trend || null, big: !!p.big });
          continue;
        }
        // High variety: keep the base while one of its versions is worth the tier; else back to where
        // FilterBlade had it (when you or a review moved it here), or where its price puts it
        const floor = VARIETY_FLOOR[t.tier];
        if (floor != null) {
          if ((p.maxSure ?? p.max ?? 0) >= floor) continue;
          const back = cfg.movedFrom?.[b];
          const home = back && !VARIETY.test(back) ? typeView.tiers.find((x) => x.tier === back) : null;
          // not moved by anyone: the shown tier its price fits (never hidden by this)
          const shown = placed.filter((x) => x.action !== 'Hide');
          // out of boss drops, hidden too only when its boss unique is one nobody farms (Temporalis on Silk Robe):
          // every other boss drop base goes to a shown tier
          const boss = t.tier === 't3boss' && p.versions?.some((v) => v.noDrop) && !p.versions.some((v) => v.boss);
          const target = home || (boss ? targetFor(p.maxSure || p.chaos) : shown.find((x) => p.chaos >= x.min) || shown[shown.length - 1]);
          if (!target || target.tier === t.tier || (target === hideTier && !boss)) continue;
          moves.push({ base: b, from: t.tier, to: target.tier, toAction: target.action, chaos: p.chaos, best: p.maxSure ?? p.max ?? null, listings: p.listings ?? null, direction: 'down', variety: true, trend: p.trend || null, big: !!p.big });
          continue;
        }
        if (VARIETY.test(t.tier)) continue; // other variety tiers (boss drops, early league…) stay as they are
        let target = targetFor(p.chaos);
        // "always show": it moves with its price, but never into a hidden tier: the lowest shown tier at most
        const keep = cfg.alwaysShow?.has(b);
        const lowShown = placed.filter((x) => x.action !== 'Hide').pop();
        if (keep && target?.action === 'Hide' && lowShown) target = lowShown;
        if (!target || target.tier === t.tier || (t.generated && target === hideTier)) continue;
        const r = rangeOf(t.tier);
        // current tier isn't an auto-tier target (excluded, or e.g. "tnew"): leave it to the user
        if (!r) continue;
        // hidden -> hidden changes nothing you'd see in game: skip the noise
        if ((t.action === 'Hide' || t.generated) && target.action === 'Hide') continue;
        // what your filter hides stays hidden, but in PoE2 (cfg.showRisen) an item in a hidden price tier shows again once it's
        // worth a shown tier's set price. What you hid yourself (the app's own hidden tier) always stays hidden
        const risen = cfg.showRisen && !t.generated && target.user != null && p.chaos >= target.min;
        if (t.action === 'Hide' && target.action !== 'Hide' && !keep && !risen) continue;
        if (!(keep && t.action === 'Hide') && p.chaos >= r.lo / margin && p.chaos < r.hi * margin) continue; // close enough to its own tier
        moves.push({ base: b, from: t.tier, to: target.tier, toAction: target.action, chaos: p.chaos, listings: p.listings ?? null, direction: p.chaos >= r.hi ? 'up' : 'down', trend: p.trend || null, big: !!p.big });
      }
    }
    if (cfg.includeNew) {
      for (const [k, p] of index) {
        const name = p.name || null;
        if (!name || seen.has(name) || (cfg.knownNames && cfg.knownNames.has(k))) continue;
        if (!Number.isFinite(p.chaos) || (p.listings != null && p.listings < minListings)) continue;
        const target = targetFor(p.chaos);
        if (target && target !== hideTier) moves.push({ base: name, from: null, to: target.tier, toAction: target.action, chaos: p.chaos, listings: p.listings ?? null, direction: 'new', trend: p.trend || null, big: !!p.big });
      }
    }
  }
  moves.sort((x, y) => y.chaos - x.chaos);
  for (const m of moves) { const p = index.get(norm(m.base)); if (p?.versions) m.versions = p.versions; }
  const byTier = new Map(placed.map((t) => [t.tier, t]));
  return {
    // every row of the table, placed or not, in filter order
    tiers: rows.map((r) => {
      const pl = byTier.get(r.tier);
      return { tier: r.tier, key: r.key, action: r.action, median: r.median, included: r.included, examples: r.examples, custom: r.user != null, typical: pl?.typical ?? null, suggested: pl?.suggested ?? null, min: pl?.min ?? null };
    }),
    rest: hideRest ? 'hide' : 'keep',
    // the multi-unique tiers: never priced by their cheapest unique; a base stays while one version is worth the floor
    variety: typeView.tiers.filter((t) => VARIETY_FLOOR[t.tier] != null && t.hasBaseList && !t.off).map((t) => ({
      tier: t.tier, action: t.action, floor: VARIETY_FLOOR[t.tier],
      examples: t.bases.filter((b) => index.get(norm(b))).map((b) => { const p = index.get(norm(b)); return hoverOf(b, p, p.maxSure ?? p.max); }).filter((x) => Number.isFinite(x.chaos)).sort((x, y) => y.chaos - x.chaos),
    })),
    moves,
    skipped: { fewListings: skipped.fewListings.length, fewListingsNames: skipped.fewListings.slice(0, 20), unpriced: skipped.unpriced },
    prices: a.prices,
  };
}

module.exports = { VARIETY_FLOOR, SURE_LISTINGS, categoriesForType, priceIndex, analyse, autoTierPlan, median, NOT_TARGET };
