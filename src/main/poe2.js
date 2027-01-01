'use strict';
/* Path of Exile 2: the price check only. The same popup and trade panel as PoE1; here the item is read as a PoE2
   item, priced from poe.ninja's PoE2 lists, and searched on the PoE2 trade site (/trade2). GGG requests are the
   same few as for PoE1: the stat and item lists (cached a week), and a search only when you press Search. */

const T2 = require('../core/poe2/trade2');
const { createNinja2 } = require('../core/poe2/ninja2');

function createPoe2({ ggg2, settings, cache, fetchImpl, userAgent, log = () => {}, filterInfo = null, baseRank = null, collectionFor = null }) {
  const ninja2 = createNinja2({ fetchImpl, cache, userAgent, log });

  // ---------- league ----------
  // the trade site's PoE2 leagues; yours from Settings, else the running challenge league (not Standard / Hardcore)
  async function leagues() {
    try { return (await ggg2.leagues()).map((l) => ({ id: l.id, text: l.text || l.id })); } catch (e) { log('poe2 leagues', e.message); return []; }
  }
  async function getLeague() {
    const own = settings.get('league2');
    if (own) return own;
    const list = await leagues();
    const pick = list.find((l) => !/^(standard|hardcore)$|\bhc\b|hardcore|ssf|solo/i.test(l.id)) || list[0];
    return pick?.id || 'Standard';
  }

  // ---------- items ----------
  let basesCache = null, basesRetryAt = 0;
  async function bases(opts) {
    if (basesCache && !opts) return basesCache;
    try { basesCache = T2.baseNames(await ggg2.tradeItems(opts)); } catch (e) { log('poe2 item list', e.message); basesCache = basesCache || []; }
    return basesCache;
  }
  async function readItem(text) {
    let item = T2.parseItem2(text, { bases: await bases() });
    // a magic item whose base the list doesn't know may be a new base: a list over a day old is fetched again (once an hour at most)
    if (item?.rarity === 'Magic' && !item.baseKnown && Date.now() - basesRetryAt > 60 * 60 * 1000) {
      basesRetryAt = Date.now();
      item = T2.parseItem2(text, { bases: await bases({ maxAge: 24 * 60 * 60 * 1000 }) });
    }
    return item;
  }
  // currency and other stackables (by item class, not the name: "Runeforged Sekhema Sandals" are boots)
  const isStackable = (item) => item.rarity === 'Currency' || /^(Stackable Currency|Socketable|Omen|Omens|Essences?|Map Fragments|Soul Cores?|Runes?|Idols?|Uncut .* Gems|Catalysts?|Splinters?|Augment)$/i.test(item.itemClass || '');

  // ---------- the popup ----------
  async function priceText(text) {
    const item = await readItem(text);
    if (!item) return { error: 'Clipboard does not contain a Path of Exile 2 item.' };
    const league = await getLeague();
    let p = null;
    try { p = await ninja2.price(item, league); } catch (e) { log('poe2 price', e.message); }
    const stack = item.stack?.current || 1;
    const divine = p?.divineInEx || (await ninja2.divineInEx(league).catch(() => null));
    const price = p ? { found: true, chaos: round(p.ex), divine, confidence: p.versions > 1 ? 'range' : p.listings != null && p.listings < 5 ? 'low' : 'high', stackSize: stack, totalChaos: round(p.ex * stack), range: p.high != null ? [round(p.ex), round(p.high)] : null, source: 'poe.ninja' } : { found: false, divine };
    const stackable = isStackable(item) && item.rarity !== 'Unique';
    const kind = item.rarity === 'Unique' ? 'unique' : stackable ? 'currency' : String(item.rarity || '').toLowerCase();
    const tradeable = !stackable;
    const weapon = /^weapon\./.test(item.category || '') ? T2.weaponDps2(item) : null;
    const entry = { at: Date.now(), name: item.name !== item.typeLine && item.name ? `${item.name} ${item.typeLine}` : item.typeLine, kind, chaos: price.chaos ?? null, total: price.totalChaos ?? null, game: 'poe2' };
    settings.set('history2', [entry, ...(settings.get('history2') || [])].slice(0, 100));
    return {
      game: 'poe2', units: { small: 'ex', big: 'div', smallName: 'exalted' },
      item, price, kind, tradeable, bulk: stackable, autoBulk: stackable && !p,
      weapon: weapon ? { phys: weapon.pdps, ele: weapon.edps, chaos: weapon.cdps, total: weapon.dps, aps: weapon.aps } : null,
      ...(filterInfo ? filterInfo(item) : { filterHit: null, filterWhere: null }), tierInfo: null, baseRank: baseRank ? baseRank(item) : null,
      // My collection: tick the uniques on this base you have (Alt+E is the only way in PoE2: no stash reading)
      collection: item.rarity === 'Unique' && item.baseType && collectionFor ? await collectionFor(item.baseType).then((c) => c && { ...c, own: item.name && item.name !== item.typeLine ? item.name : null }).catch(() => null) : null,
    };
  }

  // ---------- the trade panel ----------
  let statsRetryAt = 0;
  async function tradePrepare(text) {
    const item = await readItem(text);
    if (!item) throw new Error('Not an item.');
    let stats = await ggg2.tradeStats();
    let r = T2.prepareSearch2(stats, item);
    // a mod the list doesn't know may be new: a list over a day old is fetched again (once an hour at most)
    if (r.mods.some((m) => m.unmatched) && Date.now() - statsRetryAt > 60 * 60 * 1000) {
      statsRetryAt = Date.now();
      const fresh = await ggg2.tradeStats({ maxAge: 24 * 60 * 60 * 1000 }).catch(() => stats);
      if (fresh !== stats) { stats = fresh; r = T2.prepareSearch2(stats, item); }
    }
    for (const m of r.mods) if (m.unmatched) log(`poe2 ${m.group} not matched`, JSON.stringify(m.text));
    // an unidentified unique: which uniques its base can be (as in PoE1). One: that's it; more: you pick
    let uniqueChoices = null;
    if (item.rarity === 'Unique' && item.flags?.unidentified) {
      try {
        uniqueChoices = require('../core/trade').uniqueNames(await ggg2.tradeItems(), item.baseType || item.typeLine);
        if (uniqueChoices.length === 1) r.props.uniqueName = uniqueChoices[0];
      } catch (e) { log('poe2 unique choices', e.message); }
    }
    // a gem poe.ninja doesn't price (skill gems, new supports such as Scouring Flame) is searched at once too
    const gemOffNinja = item.rarity === 'Gem' && !(await ninja2.price(item, await getLeague()).catch(() => null));
    const autoSearch = settings.get('tradeAutoSearch') !== false && ((item.rarity === 'Unique' && (!item.flags?.unidentified || !!r.props.uniqueName)) || gemOffNinja);
    return { mods: r.mods, props: r.props, kind: r.kind, autoSearch, uniqueChoices, status: settings.get('tradeStatus') || 'securable', game: 'poe2' };
  }
  async function rates(league) {
    const divineEx = await ninja2.divineInEx(league).catch(() => null);
    let chaosEx = null;
    try {
      const list = await ninja2.exchange(league, 'Currency');
      const core = list?.core || {};
      const r = Number(core.rates?.chaos), e = Number(core.rates?.exalted);
      if (r > 0) chaosEx = core.primary === 'exalted' ? 1 / r : e > 0 ? e / r : null;
    } catch { /* no chaos rate */ }
    return { divineEx, chaosEx };
  }
  function query(item, mods, props, opts) {
    return T2.buildQuery2(item, mods || [], props || {}, { status: opts?.status || settings.get('tradeStatus') || 'securable' });
  }
  async function tradeSiteUrl({ text, mods, props = null, opts = {} }) {
    const item = await readItem(text);
    if (!item) throw new Error('Not an item.');
    const league = await getLeague();
    const q = query(item, mods, props, opts);
    return `https://www.pathofexile.com/trade2/search/poe2/${encodeURIComponent(league)}?q=${encodeURIComponent(JSON.stringify({ query: q.query, sort: q.sort }))}`;
  }
  async function tradeSearch({ text, mods, props = null, opts = {} }) {
    const item = await readItem(text);
    if (!item) throw new Error('Not an item.');
    const league = await getLeague();
    const q = query(item, mods, props, opts);
    const res = await ggg2.tradeSearch(league, q, { login: true, maxWaitMs: 10000 }).catch((e) => {
      if (/Unknown item base type/i.test(e.message)) throw new Error(`The trade site doesn't list ${item.typeLine || 'this item'}.`);
      throw e;
    });
    const out = { url: ggg2.tradeUrl(league, res.id), total: res.total ?? res.result?.length ?? 0, listings: null };
    if ((opts.fetchListings ?? settings.get('tradeFetchListings') ?? true) && res.result?.length) {
      const first = await ggg2.tradeFetch(res.id, res.result.slice(0, 10));
      out.listings = T2.summarizeListings2(first, { ...(await rates(league)), me: settings.get('accountName') || '' });
    }
    return out;
  }
  async function tradeBulk({ text, status } = {}) {
    const item = await readItem(text);
    if (!item) throw new Error('Not an item.');
    const name = item.typeLine || item.baseType || item.name;
    const tag = require('../core/price-filters').exchangeTag(await ggg2.tradeStatic(), name);
    if (!tag) return null;
    const league = await getLeague();
    const res = await ggg2.tradeExchange(league, T2.exchangeQuery2(tag, { status }), { maxWaitMs: 10000 });
    const rows = T2.exchangeListings2(res, { me: settings.get('accountName') || '' });
    return { tag, total: res.total ?? Object.keys(res.result || {}).length, url: ggg2.exchangeUrl(league, res.id), currencies: ['exalted', 'divine'], ...rows };
  }

  // ---------- Expedition price check: a skill gem at one level, from the trade site (poe.ninja has no PoE2 gem list) ----------
  let gemNamesCache = null;
  async function gemNames() {
    if (!gemNamesCache) gemNamesCache = ((await ggg2.tradeItems())?.result || []).filter((g) => g.id === 'gem').flatMap((g) => (g.entries || []).map((e) => e.type)).filter(Boolean);
    return gemNamesCache;
  }
  /** The median of the 10 cheapest listings in exalted (level null: any level), or null when none; kept an hour. Background searches:
      they wait their turn in the rate limit instead of failing. */
  /** A gem's price as last searched, however old: { ex, at } or null (never searched in this league). */
  async function gemSaved(type, level) {
    const e = cache.get(`gem2_${await getLeague()}_${type}_${level}`);
    return e ? { ex: e.data, at: e.savedAt || 0 } : null;
  }
  async function gemPrice(type, level, { cachedOnly = false } = {}) {
    const league = await getLeague();
    const key = `gem2_${league}_${type}_${level}`;
    if (cache.isFresh(key, 60 * 60 * 1000)) return cache.get(key).data;
    if (cachedOnly) return undefined;
    // only exalted or divine prices: the cheapest are often in Orbs of Chance, which can't be turned into exalted
    const q = { query: { type, status: { option: settings.get('tradeStatus') || 'securable' },
      filters: { ...(level ? { misc_filters: { filters: { gem_level: { min: level, max: level } } } } : {}), trade_filters: { filters: { price: { option: 'exalted_divine' } } } } }, sort: { price: 'asc' } };
    const res = await ggg2.tradeSearch(league, q);
    const ex = res.result?.length ? T2.summarizeListings2(await ggg2.tradeFetch(res.id, res.result.slice(0, 10), { interactive: false }), await rates(league)).median : null;
    cache.set(key, ex);
    return ex;
  }

  // ---------- the Loot filter page: a category's poe.ninja prices (in exalted) ----------
  async function tierPriceData(type) {
    const { listsForType2 } = require('../core/poe2/ninja2');
    const lists = listsForType2(type);
    if (!lists.length) return null;
    const league = await getLeague();
    // the loot filter prices PoE2 in chaos: poe.ninja's exalted values over a Chaos Orb's worth in exalted
    const chaosEx = await ninja2.chaosInEx(league).catch(() => null);
    if (!(chaosEx > 0)) throw new Error('poe.ninja has no Chaos Orb price for PoE2 right now.');
    const data = {};
    for (const l of lists) {
      const own = OWN_ROWS2[type]?.[l];
      try { data[l] = (await ninja2.rows(league, l)).filter((r) => !own || own.test(r.name)).map((r) => ({ ...r, chaos: exact(r.chaos / chaosEx) })); } catch (e) { log('poe2 tier prices', l, e.message); }
    }
    const div = await ninja2.divineInEx(league).catch(() => null);
    return { league, data, divine: div > 0 ? exact(div / chaosEx) : null, chaosEx };
  }

  // item pictures for PoE2 (its Divine Orb, not PoE1's): only GGG's image server
  async function art(names = []) {
    const plain = [];
    let uniques = false;
    for (const raw of names) {
      const [n, hint] = String(raw).split('\t');
      if (!n || n.startsWith('*')) continue;
      if (/^Unique/i.test(hint || '')) uniques = true;
      plain.push(n);
    }
    if (!plain.length) return {};
    // gear bases aren't on poe.ninja: their art path from bases2.json, on poe2db's image server (GGG's own needs a hash)
    const art = new Map(require('../core/poe2/bases2.json').bases.map((b) => [b[0], b[4]]));
    art.set('Sanguar Resin', '2DItems/Currency/ConquerorsofWraeclast/SanguarResin'); // League mechanics' Conquerors heading
    art.set('Bloodvial of Komaki', '2DItems/Currency/ConquerorsofWraeclast/KaruiBossBloodVial'); // the League mechanics category
    art.set('Headhunter', '2DItems/Belts/Uniques/Headhunter'); // the Uniques category: not on poe.ninja's currency lists
    art.set('Waystone (Tier 15)', '2DItems/Maps/EndgameMaps/EndgameMap15'); // the Waystones category
    const db = (n) => (/^2DItems\/[\w/]+$/.test(art.get(n) || '') ? `https://cdn.poe2db.tw/image/Art/${art.get(n)}.webp` : null);
    // poe.ninja is only asked for names poe2db can't give (each name it misses means a look through every list)
    const m = Object.fromEntries(plain.filter(db).map((n) => [n, db(n)]));
    const ask = plain.filter((n) => !m[n]);
    if (ask.length) Object.assign(m, await ninja2.art(await getLeague(), ask, { uniques }).catch(() => ({})));
    // GGG's image server, poe.ninja's own (where its PoE2 lists point now), or poe2db's for bases
    return Object.fromEntries(Object.entries(m).filter(([, u]) => /^https:\/\/(web\.poecdn\.com|assets\.poe\.ninja|cdn\.poe2db\.tw)\//.test(u || '')));
  }

  return { art, tierPriceData, priceText, tradePrepare, tradeSiteUrl, tradeSearch, tradeBulk, getLeague, leagues, ninja2, gemNames, gemPrice, gemSaved };
}

// lists a category shares with others: only these names are its own (the rest, like keys and logbooks, have their own rules)
const OWN_ROWS2 = {
  currency: { Fragments: /^Shattered Triskelion$/, Expedition: /\bFlux\b/, Abyss: /^(?!.*Gaze$)/ },
  'currency->omen': { Fragments: /^Head of the King$/ },
  'sockets->general': { Abyss: /Gaze$/ },
};
// no floating-point dust: 2.9999999999999996c would miss a "3c" tier
const exact = (x) => Number(x.toPrecision(12));
const round = (x) => (x == null ? null : x >= 10 ? Math.round(x * 10) / 10 : Math.round(x * 100) / 100);

module.exports = { createPoe2, exact };
