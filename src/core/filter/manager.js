'use strict';
/**
 * Local filter changes that survive filter updates.
 *
 * You keep using your normal filter (NeverSink, FilterBlade export, your own...).
 * The helper never edits it. Instead it writes "<name> (helper).filter" next to it:
 *
 *   [header]                                 <- what was generated and when
 *   [your override rules]                    <- Show/Hide blocks, first match wins
 *   [economy tiers from poe.ninja]           <- optional, rebuilt from cached prices
 *   [the original filter, untouched]
 *
 * When the base filter changes on disk (you re-downloaded it), the helper file is
 * rebuilt automatically, so your tweaks are never lost. Select the "(helper)" filter
 * once in Options > Game > Item Filter. After changes, the game reloads it on zone
 * change, or press the "Reload" button next to the filter dropdown.
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { parse, renderBlock, serialize, blocks } = require('./parser');
const { applyTierPatch, tierView, HIDDEN_TIER, HIDE } = require('./tiers');
const { withStrictness, levelFor } = require('./strictness');
const R2 = require('./ranks2');
const { BASES, GROUPS } = require('../base-data');
const cluster = require('../cluster');

// heist and ritual bases are shown by the filter's own settings, so base ranks leave them alone
const NOT_RANKED_GROUPS = new Set(['heist', 'ritual', 'flasks']); // flasks and jewels too: their own filter sections show them
const RANKED_NAMES = [...new Set([...Object.values(BASES).flatMap((o) => Object.values(o).flat()), ...GROUPS.filter((g) => !NOT_RANKED_GROUPS.has(g.id)).flatMap((g) => Object.values(g.columns).flat())])];
const MATRIX_NAMES = [...new Set([...Object.values(BASES).flatMap((o) => Object.values(o).flat()), ...GROUPS.flatMap((g) => Object.values(g.columns).flat())])];
// fractured bases have their own palette: the best bases loud, good ones clear, the rest hidden
const FRACTURED_TOP_STYLE = { fontSize: 45, text: [255, 255, 255, 255], border: [255, 214, 150, 255], background: [150, 86, 22, 255], sound: { id: 1, volume: 300 }, beam: { color: 'Orange' }, icon: { size: 0, color: 'Brown', shape: 'Star' } };
const FRACTURED_STYLE = { fontSize: 40, text: [255, 255, 255, 255], border: [210, 178, 135, 255], background: [86, 52, 20, 235], icon: { size: 1, color: 'Brown', shape: 'Diamond' } };

const HELPER_SUFFIX = ' (helper)';
const MARK = '#### POE-HELPER';

// game: 'poe1' (My Games/Path of Exile) or 'poe2' (My Games/Path of Exile 2)
function candidateFilterDirs(game = 'poe1') {
  const home = os.homedir();
  const folder = game === 'poe2' ? 'Path of Exile 2' : 'Path of Exile';
  const steamId = game === 'poe2' ? '2694490' : '238960';
  const docs = ['Documents', path.join('OneDrive', 'Documents'), path.join('OneDrive', 'Dokumentumok'), 'Dokumentumok'];
  const dirs = docs.map((d) => path.join(home, d, 'My Games', folder));
  // Steam Proton (Linux / Steam Deck)
  dirs.push(path.join(home, '.steam', 'steam', 'steamapps', 'compatdata', steamId, 'pfx', 'drive_c', 'users', 'steamuser', 'Documents', 'My Games', folder));
  dirs.push(path.join(home, '.local', 'share', 'Steam', 'steamapps', 'compatdata', steamId, 'pfx', 'drive_c', 'users', 'steamuser', 'Documents', 'My Games', folder));
  return dirs;
}

function detectFilterDir(game = 'poe1') {
  return candidateFilterDirs(game).find((d) => {
    try { return fs.statSync(d).isDirectory(); } catch { return false; }
  }) || null;
}

/** "#name:3.29 Leg Start" from the header PoE writes into synced (online) filters. */
function onlineFilterName(file) {
  try {
    const fd = fs.openSync(file, 'r');
    const buf = Buffer.alloc(1024);
    fs.readSync(fd, buf, 0, 1024, 0);
    fs.closeSync(fd);
    const head = buf.toString('utf8');
    if (!head.startsWith('#Online Item Filter')) return null;
    return (/^#name:(.*)$/m.exec(head)?.[1] || 'Online filter').trim();
  } catch {
    return null;
  }
}

/**
 * Local .filter files, plus filters FilterBlade synced to your PoE account. The game keeps
 * those in "OnlineFilters/" (no extension) and overwrites them whenever they update.
 */
function listFilters(dir) {
  if (!dir) return [];
  const out = [];
  try {
    for (const f of fs.readdirSync(dir)) {
      if (!f.toLowerCase().endsWith('.filter') || f.includes(HELPER_SUFFIX)) continue;
      const st = fs.statSync(path.join(dir, f));
      out.push({ name: f, display: f.replace(/\.filter$/i, ''), path: path.join(dir, f), size: st.size, mtime: st.mtimeMs, online: false });
    }
  } catch { /* no folder */ }
  try {
    const od = path.join(dir, 'OnlineFilters');
    for (const f of fs.readdirSync(od)) {
      const full = path.join(od, f);
      const st = fs.statSync(full);
      if (!st.isFile()) continue;
      const nm = onlineFilterName(full);
      if (!nm) continue;
      out.push({ name: `OnlineFilters/${f}`, display: `${nm} (synced from FilterBlade)`, path: full, size: st.size, mtime: st.mtimeMs, online: true });
    }
  } catch { /* no online filters */ }
  return out.sort((a, b) => b.mtime - a.mtime);
}

function safeFileName(s) {
  return String(s).replace(/[<>:"/\\|?*\x00-\x1f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Online filter';
}

function helperPathFor(basePath) {
  // Synced filters: write the copy next to your local filters, named after the online filter.
  if (path.basename(path.dirname(basePath)) === 'OnlineFilters') {
    const nm = onlineFilterName(basePath) || path.basename(basePath);
    return path.join(path.dirname(path.dirname(basePath)), safeFileName(nm) + HELPER_SUFFIX + '.filter');
  }
  const ext = path.extname(basePath);
  return path.join(path.dirname(basePath), path.basename(basePath, ext) + HELPER_SUFFIX + ext);
}

// ---------- Drop sounds ("tinks") ----------
// Original sounds shipped with the app (src/renderer/sounds). On write they are copied to
// "<filter folder>/poehelper-sounds/" because CustomAlertSound paths are relative to that folder.
const SOUND_SUBDIR = 'poehelper-sounds';
const SOUNDS = [
  { id: 'divine-tink', name: 'Divine tink', note: 'bright bell, for top drops' },
  { id: 'chime', name: 'Chime', note: 'two rising notes' },
  { id: 'sparkle', name: 'Sparkle', note: 'quick four-note run' },
  { id: 'coin', name: 'Coin', note: 'short metallic clink' },
  { id: 'soft-bell', name: 'Soft bell', note: 'gentle, for common drops' },
  { id: 'deep-gong', name: 'Deep gong', note: 'low and heavy' },
];

/**
 * Sound choice -> style fields.
 *   'none' | '' -> no sound
 *   'game:6'    -> PlayAlertSound 6 (built-in game sound, can only be heard in game)
 *   'chime'     -> CustomAlertSound "poehelper-sounds/chime.mp3"
 */
function soundStyle(choice, volume = 300) {
  if (!choice || choice === 'none') return {};
  const m = /^game:(\d{1,2})$/.exec(choice);
  if (m) return { sound: { id: Number(m[1]), volume } };
  if (SOUNDS.some((s) => s.id === choice)) return { customSound: `${SOUND_SUBDIR}/${choice}.mp3`, ...(volume !== 300 ? { customVolume: volume } : {}) };
  return {};
}

/** Inverse of soundStyle, for the UI. */
function soundChoiceOf(style = {}) {
  if (style.customSound) {
    const m = new RegExp(`^${SOUND_SUBDIR}/(.+)\\.mp3$`).exec(style.customSound);
    return m ? m[1] : 'custom';
  }
  if (style.sound?.id) return `game:${style.sound.id}`;
  return 'none';
}

// ---------- Economy tiers ----------

const TIER_LOOKS = {
  top: { fontSize: 45, text: [255, 0, 0, 255], border: [255, 0, 0, 255], background: [255, 255, 255, 255], beam: { color: 'Red' }, icon: { size: 0, color: 'Red', shape: 'Star' } },
  high: { fontSize: 42, text: [0, 0, 0, 255], border: [0, 0, 0, 255], background: [240, 140, 0, 255], beam: { color: 'Orange' }, icon: { size: 1, color: 'Orange', shape: 'Diamond' } },
  mid: { fontSize: 38, text: [0, 0, 0, 255], border: [0, 0, 0, 255], background: [255, 220, 120, 230], beam: { color: 'Yellow', temp: true }, icon: { size: 2, color: 'Yellow', shape: 'Circle' } },
  multi: { fontSize: 40, text: [175, 96, 37, 255], border: [175, 96, 37, 255], background: [60, 30, 10, 255], beam: { color: 'Brown', temp: true }, icon: { size: 1, color: 'Brown', shape: 'Pentagon' } },
};
// the game's own alert sounds, as FilterBlade uses them: 6 the Divine sound, 1 and 2 for good drops, 4 a lighter one
const DEFAULT_TIER_SOUNDS = { top: 'game:6', high: 'game:1', mid: 'game:2', multi: 'game:4' };

function tierStyle(tier, sounds = {}) {
  return { ...TIER_LOOKS[tier], ...soundStyle(sounds[tier] ?? DEFAULT_TIER_SOUNDS[tier]) };
}
// Back-compat export used by quickRule and tests
const TIER_STYLES = Object.fromEntries(Object.keys(TIER_LOOKS).map((k) => [k, tierStyle(k)]));

/**
 * @param prices { DivinationCard:[{name,chaos}], Currency:[...], Scarab:[...], unique lines by category... }
 * @param t thresholds { top:100, high:20, mid:5, hideDivBelow:null, sounds:{top,high,mid,multi} }
 */
function economyRules(prices, t = {}) {
  const top = t.top ?? 100;
  const high = t.high ?? 20;
  const mid = t.mid ?? 5;
  const TS = { top: tierStyle('top', t.sounds), high: tierStyle('high', t.sounds), mid: tierStyle('mid', t.sounds), multi: tierStyle('multi', t.sounds) };
  const rules = [];
  const bucket = (lines, minV, maxV) => [...new Set(lines.filter((l) => l.chaos >= minV && (maxV == null || l.chaos < maxV)).map((l) => l.name))].sort();

  const add = (label, action, conds, style) => {
    if (conds.some((c) => c.values && !c.values.length)) return;
    const tier = style === TS.top ? 'top' : style === TS.high ? 'high' : style === TS.mid ? 'mid' : style === TS.multi ? 'multi' : 'hide';
    rules.push({ action, label, conditions: conds, style, generated: true, tier });
  };

  // Divination cards
  const div = prices.DivinationCard || [];
  add(`Economy: divination cards >= ${top}c`, 'Show', [{ keyword: 'Class', op: '==', values: ['Divination Cards'] }, { keyword: 'BaseType', op: '==', values: bucket(div, top) }], TS.top);
  add(`Economy: divination cards ${high}-${top}c`, 'Show', [{ keyword: 'Class', op: '==', values: ['Divination Cards'] }, { keyword: 'BaseType', op: '==', values: bucket(div, high, top) }], TS.high);
  add(`Economy: divination cards ${mid}-${high}c`, 'Show', [{ keyword: 'Class', op: '==', values: ['Divination Cards'] }, { keyword: 'BaseType', op: '==', values: bucket(div, mid, high) }], TS.mid);
  if (t.hideDivBelow) {
    add(`Economy: hide divination cards < ${t.hideDivBelow}c`, 'Hide', [{ keyword: 'Class', op: '==', values: ['Divination Cards'] }, { keyword: 'BaseType', op: '==', values: bucket(div, 0, t.hideDivBelow) }], { disableDropSound: true });
  }

  // Stackable currency-like things
  const stack = ['Currency', 'Fragment', 'Scarab', 'Fossil', 'Oil', 'Essence', 'Resonator', 'DeliriumOrb', 'Omen', 'Tattoo', 'Runegraft']
    .flatMap((k) => prices[k] || [])
    .filter((l) => l.name !== 'Chaos Orb');
  add(`Economy: currency-like >= ${top}c`, 'Show', [{ keyword: 'BaseType', op: '==', values: bucket(stack, top) }], TS.top);
  add(`Economy: currency-like ${high}-${top}c`, 'Show', [{ keyword: 'BaseType', op: '==', values: bucket(stack, high, top) }], TS.high);

  // Uniques by base: if EVERY unique on a base is valuable, highlight hard;
  // if only SOME are, use the "multi" style (worth picking up and identifying).
  const uniques = ['UniqueWeapon', 'UniqueArmour', 'UniqueAccessory', 'UniqueJewel', 'UniqueFlask'].flatMap((k) => prices[k] || []).filter((l) => !l.links && l.baseType && (l.listingCount ?? 10) >= 3);
  const byBase = new Map();
  for (const u of uniques) {
    const e = byBase.get(u.baseType) || { min: Infinity, max: 0 };
    e.min = Math.min(e.min, u.chaos);
    e.max = Math.max(e.max, u.chaos);
    byBase.set(u.baseType, e);
  }
  const allTop = [...byBase].filter(([, e]) => e.min >= top).map(([b]) => b).sort();
  const allHigh = [...byBase].filter(([, e]) => e.min >= high && e.min < top).map(([b]) => b).sort();
  const someTop = [...byBase].filter(([, e]) => e.min < high && e.max >= top).map(([b]) => b).sort();
  const uniq = { keyword: 'Rarity', op: '==', values: ['Unique'] };
  add(`Economy: uniques (every unique on base >= ${top}c)`, 'Show', [uniq, { keyword: 'BaseType', op: '==', values: allTop }], TS.top);
  add(`Economy: uniques (every unique on base >= ${high}c)`, 'Show', [uniq, { keyword: 'BaseType', op: '==', values: allHigh }], TS.high);
  add(`Economy: uniques (some unique on base >= ${top}c)`, 'Show', [uniq, { keyword: 'BaseType', op: '==', values: someTop }], TS.multi);

  return rules;
}

/** Override rule made from a price-check click ("hide this base", "highlight this"). */
/**
 * Rule made from a price-check click.
 * opts.rarities: ['Normal','Magic','Rare'] to cover (default: Highlight = this rarity, Hide = this rarity and below)
 * opts.ilvlMin / opts.ilvlMax: item level range (optional)
 */
function quickRule(kind, item, opts = {}) {
  const base = item.baseType || item.typeLine;
  const conds = [];
  if (item.itemClass) conds.push({ keyword: 'Class', op: '==', values: [item.itemClass] });
  if (base) conds.push({ keyword: 'BaseType', op: '==', values: [base] });
  const ORDER = ['Normal', 'Magic', 'Rare'];
  const plain = ORDER.includes(item.rarity);
  let rarities = Array.isArray(opts.rarities) ? opts.rarities.filter((r) => [...ORDER, 'Unique'].includes(r)) : null;
  if (!rarities) {
    if (item.rarity === 'Unique') rarities = ['Unique'];
    else if (plain) rarities = kind === 'hide' ? ORDER.slice(0, ORDER.indexOf(item.rarity) + 1) : [item.rarity];
    else rarities = [];
  }
  if (rarities.length && rarities.length < 4) conds.push({ keyword: 'Rarity', op: '==', values: rarities });
  const min = Number(opts.ilvlMin) || null;
  const max = Number(opts.ilvlMax) || null;
  if (min) conds.push({ keyword: 'ItemLevel', op: '>=', values: [String(min)] });
  if (max) conds.push({ keyword: 'ItemLevel', op: '<=', values: [String(max)] });
  const rw = rarities.length && rarities.length < 4 && item.rarity !== 'Unique' && plain ? rarities.map((r) => r.toLowerCase()).join('/') + ' ' : '';
  const lv = min && max ? `, ilvl ${min}-${max}` : min ? `, ilvl ${min}+` : max ? `, ilvl up to ${max}` : '';
  const id = `r_${Date.now()}`;
  if (kind === 'hide') return { id, enabled: true, action: 'Hide', label: `Hide ${rw}${base}${lv}`, conditions: conds, style: { disableDropSound: true } };
  return { id, enabled: true, action: 'Show', label: `Highlight ${rw}${base}${lv}`, conditions: conds, style: { ...TIER_STYLES.high } };
}

function buildHelperFilter({ baseText, overrides = [], economy = [], header = {} }) {
  const eol = baseText.includes('\r\n') ? '\r\n' : '\n';
  // If the base is itself a helper output (user selected wrong file), strip our section.
  const startIdx = baseText.indexOf(`${MARK} START`);
  const endIdx = baseText.indexOf(`${MARK} END`);
  let original = baseText;
  if (startIdx >= 0 && endIdx > startIdx) original = baseText.slice(baseText.indexOf('\n', endIdx) + 1);

  const parts = [];
  parts.push(`${MARK} START — generated ${new Date(header.at || Date.now()).toISOString()}`);
  parts.push(`# Base filter: ${header.baseName || 'unknown'}`);
  parts.push(`# ${overrides.filter((r) => r.enabled !== false).length} local override(s), ${economy.length} economy rule(s). Edit them in PoE Helper, not here.`);
  parts.push('');
  for (const r of overrides) {
    if (r.enabled === false) continue;
    parts.push(renderBlock(r, eol), '');
  }
  for (const r of economy) parts.push(renderBlock(r, eol), '');
  parts.push(`${MARK} END`);
  return parts.join(eol) + eol + original;
}

// ---- My bases: bases you collect (from the price check or typed in), with item level ranges ----
const MY_BASES_STYLE = { fontSize: 40, text: [255, 255, 255, 255], border: [90, 220, 255, 255], background: [20, 85, 105, 255], sound: { id: 2, volume: 300 }, beam: { color: 'Cyan', temp: true }, icon: { size: 1, color: 'Cyan', shape: 'Diamond' } };
const RARITY_ORDER = ['Normal', 'Magic', 'Rare'];
/** One "My bases" entry -> a Show block placed above everything else in the (helper) filter. */
function myBaseRule(e, style = MY_BASES_STYLE) {
  const rarities = RARITY_ORDER.filter((r) => (e.rarities || RARITY_ORDER).includes(r));
  const lo = Number(e.ilvlMin) || null;
  const hi = Number(e.ilvlMax) || null;
  const lv = lo && hi ? ` ilvl ${lo}-${hi}` : lo ? ` ilvl ${lo}+` : hi ? ` ilvl up to ${hi}` : '';
  const conditions = [
    // never catches uniques: only the rarities you picked
    { keyword: 'Rarity', values: rarities.length ? rarities : RARITY_ORDER },
    ...(lo ? [{ keyword: 'ItemLevel', op: '>=', values: [String(lo)] }] : []),
    ...(hi ? [{ keyword: 'ItemLevel', op: '<=', values: [String(hi)] }] : []),
    { keyword: 'BaseType', op: '==', values: [e.base] },
  ];
  // cluster jewels: how many passives the enchant adds
  const pLo = Number(e.passivesMin) || null;
  const pHi = Number(e.passivesMax) || null;
  if (pLo) conditions.push({ keyword: 'EnchantmentPassiveNum', op: '>=', values: [String(pLo)] });
  if (pHi) conditions.push({ keyword: 'EnchantmentPassiveNum', op: '<=', values: [String(pHi)] });
  const pv = pLo && pHi ? (pLo === pHi ? `, ${pLo} passives` : `, ${pLo}-${pHi} passives`) : pLo ? `, ${pLo}+ passives` : pHi ? `, up to ${pHi} passives` : '';
  const hide = e.action === 'Hide';
  const label = `${e.group === 'cluster' ? 'Cluster jewels' : 'My bases'}: ${hide ? 'hide ' : ''}${e.base}${lv}${pv}`;
  return { id: e.id, enabled: e.enabled !== false, action: hide ? 'Hide' : 'Show', label, conditions, style: hide ? { disableDropSound: true } : e.style || style, group: e.group || 'mybases' };
}

/**
 * NeverSink shows fractured (and synthesised) items in their own tiers near the top of the filter,
 * so a base you hid still drops with a label when it's fractured. With the switch on, the bases you
 * hid yourself (moved to your hidden tier, or in a tier you switched to Hide) get a Hide block for
 * their fractured / synthesised copies above the whole filter. Never uniques.
 */
function hiddenBaseRules(baseText, patch, { fractured = false, synthesised = false } = {}) {
  if (!fractured && !synthesised) return [];
  const bases = new Set();
  for (const [k, to] of Object.entries(patch.moves || {})) if (to === HIDE || to === HIDDEN_TIER) bases.add(k.split('\t')[1]);
  const hiddenTiers = Object.entries(patch.actions || {}).filter(([, a]) => a === 'Hide').map(([k]) => k);
  if (hiddenTiers.length) {
    let view = null;
    try { view = tierView(baseText, patch); } catch { view = null; }
    for (const t of view?.types || []) for (const tier of t.tiers) {
      if (hiddenTiers.includes(`${t.type}|${tier.tier}`) && !/^uniques/.test(t.type)) for (const b of tier.bases) bases.add(b);
    }
  }
  if (!bases.size) return [];
  const list = [...bases].sort();
  const rule = (kw, word) => ({
    id: `hidden-${word}`, enabled: true, action: 'Hide', group: 'hiddenbases',
    label: `Bases you hid: also when ${word}`,
    conditions: [{ keyword: 'Rarity', values: ['Normal', 'Magic', 'Rare'] }, { keyword: kw, values: ['True'] }, { keyword: 'BaseType', op: '==', values: list }],
    style: { disableDropSound: true },
  });
  return [...(fractured ? [rule('FracturedItem', 'fractured')] : []), ...(synthesised ? [rule('SynthesisedItem', 'synthesised')] : [])];
}

/**
 * The base visibility matrix ("which bases do I want to see"), written above the whole filter:
 *  - fractured: "show" highlights fractured copies of the base, "hide" hides them
 *  - visible:   "hide" hides plain copies (not fractured, synthesised, influenced, mirrored,
 *               corrupted or 6-socket ones, and never uniques), by default only in maps
 * state: { "Vaal Regalia": { vis: 'hide', frac: 'show' } }
 */
// ---------- base ranks: one rank per base (S best, C lowest and the default), and per kind of drop
// the lowest rank you still want to see. "Rares: S only, Fractured: B and up" hides a B-rank Vaal
// Regalia as a plain rare but shows it fractured.
const RANKS = ['S', 'A', 'B', 'C', 'D']; // D: untiered, the lowest and the default
const RANK_LOOKS = {
  S: { fontSize: 45, text: [255, 255, 255, 255], border: [255, 255, 255, 255], background: [30, 110, 200, 255], sound: { id: 1, volume: 300 }, beam: { color: 'Blue' }, icon: { size: 0, color: 'Blue', shape: 'Star' } },
  A: { fontSize: 42, text: [20, 30, 10, 255], border: [20, 30, 10, 255], background: [140, 200, 40, 255], sound: { id: 2, volume: 300 }, beam: { color: 'Green', temp: true }, icon: { size: 1, color: 'Green', shape: 'Diamond' } },
  B: { fontSize: 38, text: [40, 30, 0, 255], border: [40, 30, 0, 255], background: [250, 200, 60, 240], icon: { size: 2, color: 'Yellow', shape: 'Circle' } },
  C: { fontSize: 36, text: [30, 15, 0, 255], border: [30, 15, 0, 255], background: [230, 130, 40, 230], icon: { size: 2, color: 'Orange', shape: 'Triangle' } },
  D: { fontSize: 32, text: [255, 220, 210, 255], border: [180, 40, 40, 255], background: [120, 25, 25, 220] },
};
const NO_FLAGS = [{ keyword: 'Mirrored', values: ['False'] }, { keyword: 'Corrupted', values: ['False'] }];
const RANK_KINDS = [ // in the order the page lists them; synthesised items are left to the filter
  { id: 'rares', name: 'Rares', about: 'Plain rares (not fractured, synthesised or influenced). They keep your filter\'s look; ranks below your choice are hidden. Fated rares count as their base', filterLook: true, conditions: [{ keyword: 'Rarity', values: ['Rare'] }, { keyword: 'FracturedItem', values: ['False'] }, { keyword: 'SynthesisedItem', values: ['False'] }, { keyword: 'HasInfluence', values: ['None'] }, ...NO_FLAGS] },
  { id: 'crafting', name: 'High ilvl bases', about: 'Normal and magic items of a high item level. They keep your filter\'s look; ranks below your choice are hidden', ilvl: true, filterLook: true, conditions: [{ keyword: 'Rarity', values: ['Normal', 'Magic'] }, { keyword: 'FracturedItem', values: ['False'] }, { keyword: 'SynthesisedItem', values: ['False'] }, { keyword: 'HasInfluence', values: ['None'] }, ...NO_FLAGS] },
  { id: 'fractured', name: 'Fractured', about: 'Any fractured item of the base', conditions: [{ keyword: 'Rarity', values: ['Normal', 'Magic', 'Rare'] }, { keyword: 'FracturedItem', values: ['True'] }] },
  { id: 'influenced', name: 'Influenced', about: 'Shaper, Elder and Conqueror bases', conditions: [{ keyword: 'Rarity', values: ['Normal', 'Magic', 'Rare'] }, { keyword: 'HasInfluence', values: ['Shaper', 'Elder', 'Crusader', 'Hunter', 'Redeemer', 'Warlord'] }, { keyword: 'FracturedItem', values: ['False'] }, { keyword: 'SynthesisedItem', values: ['False'] }] },
  // identified rares with a veiled mod (Betrayal): "Veiled" prefixes and "of the Veil" suffixes, Vagan's Veiled too
  { id: 'veiled', name: 'Veiled', about: 'Identified rares with a veiled mod', conditions: [{ keyword: 'Rarity', values: ['Rare'] }, { keyword: 'Identified', values: ['True'] }, { keyword: 'HasExplicitMod', values: ['Veil'] }, { keyword: 'FracturedItem', values: ['False'] }, { keyword: 'HasInfluence', values: ['None'] }] },
];
const rankOf = (ranks, base) => (RANKS.includes(ranks?.[base]) ? ranks[base] : 'D');
// Unidentified item tier (3.30): per rank, the lowest unid item tier shown. tiers: { S: 2, A: 3, ... };
// a rank left out isn't shown by tier. Only used when you choose it (the filter's own tier rules are then off).
const UNID_TIERS = [1, 2, 3, 4, 5];
function unidTierRules(ranks = {}, tiers = {}, bases = []) {
  const out = [];
  for (const r of RANKS) {
    const t = Math.round(Number(tiers?.[r]));
    if (!UNID_TIERS.includes(t)) continue;
    const list = bases.filter((b) => rankOf(ranks, b) === r).sort();
    if (!list.length) continue;
    out.push({ id: `rank-unidtier-${r}`, enabled: true, action: 'Show', group: 'ranks', label: `Base ranks: unidentified item tier ${t}+, rank ${r}`,
      conditions: [{ keyword: 'Identified', values: ['False'] }, { keyword: 'UnidentifiedItemTier', op: '>=', values: [String(t)] }, { keyword: 'ItemLevel', op: '>=', values: ['68'] },
        { keyword: 'Rarity', values: ['Normal', 'Magic', 'Rare'] }, { keyword: 'AreaLevel', op: '>=', values: ['68'] }, { keyword: 'BaseType', op: '==', values: list }],
      style: RANK_LOOKS[r] });
  }
  return out;
}
/**
 * FilterBlade's own "High Unid-ItemTier bases" rules, set by your base ranks, keeping FilterBlade's looks.
 * They are a grid: "$tier->t4r2" = item tier 4 and up, base row 2. Your S bases go into row 1, A into
 * row 2, B into row 3; each row shows from the lowest item tier you pick for that rank (blocks below it
 * are switched off). C and D bases have no row: FilterBlade's "any base" rules (any2..any5) take them,
 * from the lowest tier you pick for C. tiers: { S: 2, A: 3, B: 4, C: 5 } (missing = not shown).
 */
const UNID_ROW = { S: 1, A: 2, B: 3 };
function rankUnidTiers(text, ranks = {}, tiers = {}, names = []) {
  const known = new Set(names);
  const rowBases = { 1: [], 2: [], 3: [] };
  for (const b of names) { const row = UNID_ROW[rankOf(ranks, b)]; if (row) rowBases[row].push(b); }
  const lines = text.split(/\r?\n/);
  const head = (l) => /^#?\s*(Show|Hide|Minimal)\b/.test(l);
  const lowest = {};
  for (let i = 0; i < lines.length; i += 1) {
    const m = /^#?\s*(?:Show|Hide|Minimal)\b.*\$type->gear->tiered\s+\$tier->(?:t(\d)r(\d)|any(\d))\b/.exec(lines[i]);
    if (!m) continue;
    let end = i + 1;
    while (end < lines.length && lines[end].trim() !== '' && !head(lines[end])) end += 1;
    // the block's own tier condition decides (FilterBlade's names don't always match it: "any3" is tier 2+)
    const cond = lines.slice(i + 1, end).map((l) => /UnidentifiedItemTier\s*>=?\s*(\d)/.exec(l)).find(Boolean);
    const tier = cond ? Number(cond[1]) : Number(m[1] || m[3]);
    let on;
    if (m[2]) {
      const row = Number(m[2]);
      const rank = Object.keys(UNID_ROW).find((r) => UNID_ROW[r] === row);
      const min = rank ? Number(tiers[rank]) : NaN;
      // the row's bases: yours by rank, plus any the ranking doesn't cover that FilterBlade put there
      const bl = lines.slice(i + 1, end).findIndex((l) => /^#?\s*BaseType\b/.test(l));
      const keep = bl >= 0 ? [...lines[i + 1 + bl].matchAll(/"([^"]+)"/g)].map((x) => x[1]).filter((b) => !known.has(b)) : [];
      const list = [...new Set([...(rowBases[row] || []), ...keep])].sort();
      if (bl >= 0) lines[i + 1 + bl] = list.length ? `\tBaseType == ${list.map((b) => `"${b}"`).join(' ')}` : '\tBaseType == "PoE Helper: no bases of this rank"';
      on = !!rank && Number.isFinite(min) && tier >= min && list.length > 0;
    } else {
      const min = Number(tiers.C);
      on = Number.isFinite(min) && tier >= min;
    }
    for (let k = i; k < end; k += 1) {
      const bare = lines[k].startsWith('#') ? lines[k].slice(1) : lines[k];
      lines[k] = on ? bare : `#${bare}`;
    }
    // remember each row's lowest switched-on rule: FilterBlade has none for Tier 1, so that rule takes it
    const rowKey = m[2] ? `r${m[2]}` : 'any';
    const want = m[2] ? Number(tiers[Object.keys(UNID_ROW).find((r) => UNID_ROW[r] === Number(m[2]))]) : Number(tiers.C);
    if (on && cond) {
      if (!lowest[rowKey] || tier < lowest[rowKey].tier) lowest[rowKey] = { tier, want, spans: [[i, end]] };
      else if (tier === lowest[rowKey].tier) lowest[rowKey].spans.push([i, end]);
    }
    i = end - 1;
  }
  for (const x of Object.values(lowest)) {
    if (!(x.want < x.tier)) continue;
    for (const [a, b] of x.spans) for (let k = a; k < b; k += 1) lines[k] = lines[k].replace(/(UnidentifiedItemTier\s*>=?\s*)\d/, `$1${x.want}`);
  }
  return lines.join('\n');
}

/**
 * The item tier rules ($type->gear->tiered) only for the rarities you pick (["Rare"] = no white or blue items
 * through them). None picked switches the rules off.
 */
function unidTierRarities(text, rarities = []) {
  const keep = ['Normal', 'Magic', 'Rare'].filter((r) => rarities.includes(r));
  const lines = text.split(/\r?\n/);
  const head = (l) => /^#?\s*(Show|Hide|Minimal)\b/.test(l);
  for (let i = 0; i < lines.length; i += 1) {
    if (!/^#?\s*(?:Show|Hide|Minimal)\b.*\$type->gear->tiered\b/.test(lines[i])) continue;
    let end = i + 1;
    while (end < lines.length && lines[end].trim() !== '' && !head(lines[end])) end += 1;
    for (let k = i + 1; k < end; k += 1) {
      const m = /^(#?\s*)Rarity\s+(?:==\s+)?(.*)$/.exec(lines[k]);
      if (!m) continue;
      const had = m[2].split(/\s+/).filter(Boolean);
      const now = had.filter((r) => keep.includes(r));
      if (now.length === had.length) break;
      if (!now.length) { for (let j = i; j < end; j += 1) if (!lines[j].startsWith('#')) lines[j] = `#${lines[j]}`; break; }
      lines[k] = `${m[1]}Rarity ${now.join(' ')}`;
      break;
    }
    i = end - 1;
  }
  return lines.join('\n');
}

/**
 * Memory Strand gear (FilterBlade [0903]): rows t1 / t2 / t3 (each with a "high" twin for many strands) and
 * "any". With your ranks: t1 = rank S bases, t2 = A, t3 = B, any = every base. mins: { S: 15, A: 20, B: 60,
 * C: 'off' } is the fewest strands shown per row ('off' hides the row; a missing rank keeps FilterBlade's
 * choice). The "high" rule keeps its louder look from its own number up.
 */
const STRAND_ROW = { 1: 'S', 2: 'A', 3: 'B' };
function rankStrandTiers(text, ranks = {}, mins = {}, names = []) {
  const known = new Set(names);
  const rowBases = { 1: [], 2: [], 3: [] };
  for (const b of names) { const r = rankOf(ranks, b); const row = Object.keys(STRAND_ROW).find((k) => STRAND_ROW[k] === r); if (row) rowBases[row].push(b); }
  const lines = text.split(/\r?\n/);
  const head = (l) => /^#?\s*(Show|Hide|Minimal)\b/.test(l);
  for (let i = 0; i < lines.length; i += 1) {
    const m = /^#?\s*(?:Show|Hide|Minimal)\b.*\$type->gear->memorystrand\s+\$tier->(?:t(\d)|(any))(high)?\b/.exec(lines[i]);
    if (!m) continue;
    let end = i + 1;
    while (end < lines.length && lines[end].trim() !== '' && !head(lines[end])) end += 1;
    const rank = m[1] ? STRAND_ROW[m[1]] : 'C';
    if (m[1]) {
      const bl = lines.slice(i + 1, end).findIndex((l) => /^#?\s*BaseType\b/.test(l));
      const keep = bl >= 0 ? [...lines[i + 1 + bl].matchAll(/"([^"]+)"/g)].map((x) => x[1]).filter((b) => !known.has(b)) : [];
      const list = [...new Set([...(rowBases[m[1]] || []), ...keep])].sort();
      if (bl >= 0) lines[i + 1 + bl] = `${lines[i + 1 + bl].startsWith('#') ? '#' : ''}\tBaseType == ${list.length ? list.map((b) => `"${b}"`).join(' ') : '"PoE Helper: no bases of this rank"'}`;
    }
    const want = mins[rank];
    if (want !== undefined && want !== null) {
      const n = Number(want);
      const on = want !== 'off' && Number.isFinite(n) && n >= 1;
      for (let k = i; k < end; k += 1) {
        let bare = lines[k].startsWith('#') ? lines[k].slice(1) : lines[k];
        if (on) bare = bare.replace(/(MemoryStrands\s*>=?\s*)(\d+)/, (x, a, v) => `${a}${m[3] ? Math.max(Number(v), n) : n}`);
        lines[k] = on ? bare : `#${bare}`;
      }
    }
    i = end - 1;
  }
  return lines.join('\n');
}

/**
 * Minimap icons by kind of item: the tier designer gives Tier N the same colours in every category, so
 * the icon's shape says what dropped (currency a circle, gear a diamond, cards a kite...). Colour and
 * size stay as the tier has them; nothing is shown or hidden differently. Campaign rules keep theirs.
 */
const ICON_SHAPES = [
  [/^currency->(stacked|deadmansulphur|harvest)/, 'Hexagon'],
  [/^(leveling|decorators|hidelayer|event|questlike)/, null],
  [/^gold/, 'Cross'], // the game's own gold icon shape; easy to tell from currency
  [/^(currency|artefact|expedition|corpses|runesgrafts|enshrouded)/, 'Circle'],
  [/^divination/, 'Kite'],
  [/^uniques->maps/, 'Square'],
  [/^uniques/, 'Star'],
  [/^gems/, 'Triangle'],
  [/^(maps|fragments|mapenchantments|miscmapitems|exoticmap|charts|viscera|heisttarget)/, 'Square'],
  [/^jewels/, 'Pentagon'],
  [/^(exoticbases|crafting|rr|gear|magicid|rareid|rare|influenced|exoticmods|exotic|endgameflasks|endgametinctures|socketslinks|endgamergb|chancing|normalcraft|animatedweapons|rareblendid|corruptedid|heist|anyremaining)/, 'Diamond'],
];
function iconShapeOf(type) {
  for (const [re, shape] of ICON_SHAPES) if (re.test(type)) return shape;
  return null;
}
function categoryIconShapes(text) {
  const lines = text.split(/(\r?\n)/); // keeps the line ends
  let shape = null;
  for (let i = 0; i < lines.length; i += 2) {
    const l = lines[i];
    if (/^#?\s*(Show|Hide|Minimal)\b/.test(l)) {
      const m = /^Show\b.*\$type->(\S+)/.exec(l);
      shape = m ? iconShapeOf(m[1]) : null;
      continue;
    }
    if (shape && /^\s+MinimapIcon\s+\d+\s+\w+\s+\w+/.test(l)) lines[i] = l.replace(/^(\s+MinimapIcon\s+\d+\s+\w+\s+)\w+/, `$1${shape}`);
  }
  return lines.join('');
}

/**
 * Lifeforce and scrolls keep their own colour in every theme: FilterBlade tiers Vivid (yellow), Primal (blue) and Wild
 * (red here) together by stack size. Each lifeforce tier is split in one block per colour, with the
 * tier's look (size, border, sound) and the lifeforce's colour for background, beam and minimap icon.
 */
const LIFEFORCE = [
  { base: 'Vivid Crystallised Lifeforce', bg: '230 180 20', text: '0 0 0', game: 'Yellow' },
  { base: 'Primal Crystallised Lifeforce', bg: '40 110 230', text: '255 255 255', game: 'Blue' },
  { base: 'Wild Crystallised Lifeforce', bg: '200 30 30', text: '255 255 255', game: 'Red' },
  // scrolls too: Portal blue, Wisdom dark red, in every rule that holds only scrolls
  { base: 'Portal Scroll', bg: '20 27 219', text: '255 255 255', border: '255 255 255', size: 45, game: 'Blue' },
  { base: 'Scroll of Wisdom', bg: '107 20 11', text: '255 255 255', border: '255 255 255', size: 45, game: 'Red' },
];
/** The look an item list always gets (one Portal Scroll colour, say), or null when it has none or mixes. */
function fixedLookOf(bases = []) {
  const hits = LIFEFORCE.filter((c) => bases.includes(c.base));
  if (hits.length !== 1) return null;
  const c = hits[0];
  const rgb = (v) => [...v.split(' ').map(Number), 255];
  return { base: c.base, background: rgb(c.bg), text: rgb(c.text), ...(c.border ? { border: rgb(c.border) } : {}), ...(c.size ? { fontSize: c.size } : {}), beam: c.game, game: c.game };
}
function colourLifeforce(text) {
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(/\r?\n/);
  const head = (l) => /^#?\s*(Show|Hide|Minimal)\b/.test(l);
  const out = [];
  for (let i = 0; i < lines.length; i += 1) {
    if (!/^Show\b.*\$type->/.test(lines[i])) { out.push(lines[i]); continue; }
    let end = i + 1;
    while (end < lines.length && lines[end].trim() !== '' && !head(lines[end])) end += 1;
    const block = lines.slice(i, end);
    const bl = block.findIndex((l) => /^\s*BaseType\b/.test(l));
    const listed = bl >= 0 ? [...block[bl].matchAll(/"([^"]+)"/g)].map((x) => x[1]) : [];
    // in every rule that shows them, whatever else it holds: they get a copy of the rule of their own
    // (same conditions, so nothing is shown or hidden differently), placed before it
    const colours = bl >= 0 && /==/.test(block[bl]) ? LIFEFORCE.filter((c) => listed.includes(c.base)) : [];
    if (!colours.length) { out.push(...block); i = end - 1; continue; }
    const rest = listed.filter((b) => !colours.some((c) => c.base === b));
    const ind = (block[1] || '\t').match(/^\s*/)[0] || '\t';
    for (const c of colours) {
      const nb = block.map((l, k) => {
        if (k === bl) return `${ind}BaseType == "${c.base}"`;
        if (/^\s*SetBackgroundColor\b/.test(l)) return `${ind}SetBackgroundColor ${c.bg} 255`;
        if (/^\s*SetTextColor\b/.test(l)) return `${ind}SetTextColor ${c.text} 255`;
        if (c.border && /^\s*SetBorderColor\b/.test(l)) return `${ind}SetBorderColor ${c.border} 255`;
        if (c.size && /^\s*SetFontSize\b/.test(l)) return `${ind}SetFontSize ${c.size}`;
        if (/^\s*PlayEffect\b/.test(l)) return l.replace(/PlayEffect\s+\w+/, `PlayEffect ${c.game}`);
        if (/^\s*MinimapIcon\b/.test(l)) return l.replace(/(MinimapIcon\s+\d+\s+)\w+/, `$1${c.game}`);
        return l;
      });
      if (!nb.some((l) => /^\s*SetBackgroundColor\b/.test(l))) nb.push(`${ind}SetBackgroundColor ${c.bg} 255`);
      if (!nb.some((l) => /^\s*SetTextColor\b/.test(l))) nb.push(`${ind}SetTextColor ${c.text} 255`);
      if (c.border && !nb.some((l) => /^\s*SetBorderColor\b/.test(l))) nb.push(`${ind}SetBorderColor ${c.border} 255`);
      out.push(...nb, '');
    }
    if (rest.length) out.push(...block.map((l, k) => (k === bl ? `${ind}BaseType == ${rest.map((b) => `"${b}"`).join(' ')}` : l)), '');
    if (out[out.length - 1] === '' && lines[end] === '') out.pop();
    i = end - 1;
  }
  return out.join(eol);
}

/**
 * Fated rares ("Fated True") follow the rank of their base, like any rare of it: FilterBlade's fated
 * tiers get your S bases (Tier 1) and A bases (Tier 2); other ranks fall to the plain rare tiers.
 * Bases the ranking doesn't cover stay where FilterBlade put them.
 */
const FATED_RANK = { t1f: 'S', t2f: 'A' };
function rankFatedTiers(text, ranks = {}, names = []) {
  const known = new Set(names);
  const lines = text.split(/\r?\n/);
  const head = (l) => /^#?\s*(Show|Hide|Minimal)\b/.test(l);
  for (let i = 0; i < lines.length; i += 1) {
    const m = /^#?\s*(?:Show|Hide|Minimal)\b.*\$type->rr(?:->amuring|->belts)?\s+\$tier->(t1f|t2f)\b/.exec(lines[i]);
    if (!m) continue;
    let end = i + 1;
    while (end < lines.length && lines[end].trim() !== '' && !head(lines[end])) end += 1;
    const bl = lines.slice(i + 1, end).findIndex((l) => /^#?\s*BaseType\b/.test(l));
    if (bl >= 0) {
      const line = lines[i + 1 + bl];
      const off = line.startsWith('#');
      const listed = [...line.matchAll(/"([^"]+)"/g)].map((x) => x[1]);
      // the block's class decides which bases can be in it (rings and amulets, belts, or gear)
      const cls = lines.slice(i + 1, end).find((l) => /^#?\s*Class\b/.test(l));
      const fits = (b) => !cls || listed.includes(b) || BASE_CLASS_OK(cls, b);
      const mine = names.filter((b) => rankOf(ranks, b) === FATED_RANK[m[1]] && fits(b));
      const list = [...new Set([...mine, ...listed.filter((b) => !known.has(b))])].sort();
      lines[i + 1 + bl] = `${off ? '#' : ''}\tBaseType == ${list.length ? list.map((b) => `"${b}"`).join(' ') : '"PoE Helper: no bases of this rank"'}`;
    }
    i = end - 1;
  }
  return lines.join('\n');
}
// a base fits a fated block for rings and amulets / belts only when it is one (by name)
function BASE_CLASS_OK(clsLine, b) {
  if (/"Amulets"|"Rings"/.test(clsLine)) return /(Amulet|Ring|Talisman)$/.test(b);
  if (/"Belts"/.test(clsLine)) return /(Belt|Sash|Vise|Stygian)/.test(b);
  return !/(Amulet|Ring|Talisman|Belt|Sash|Vise)$/.test(b);
}

/** Switches off the filter's own "High Unid-ItemTier bases" rules by base and by class (Base ranks decides those). */
function disableUnidTiers(text) {
  const lines = text.split(/\r?\n/);
  const head = (l) => /^#?\s*(Show|Hide|Minimal)\b/.test(l);
  for (let i = 0; i < lines.length; i += 1) {
    if (!/^(Show|Hide|Minimal)\b.*\$type->gear->tiered\s+\$tier->(t\d+r\d+|any\d+)\b/.test(lines[i])) continue;
    let k = i;
    for (; k < lines.length && lines[k].trim() !== ''; k += 1) { if (k > i && head(lines[k])) break; lines[k] = '#' + lines[k]; }
    i = k - 1;
  }
  return lines.join('\n');
}

/**
 * ranks: { base: 'S' | 'A' | 'B' | 'C' | 'D' } (missing = D); kinds: { fractured: 'B', rares: 'S', ... } where the
 * value is the lowest rank still shown, 'none' hides them all, and 'off' (or missing) leaves the kind to
 * your filter. bases: every base the ranking covers.
 */
/**
 * Moves that sort ranked bases into FilterBlade's rare tiers ("$type->rr $tier->t1".."t4"): S Tier 1,
 * A Tier 2, B Tier 3, C Tier 4, D out of the rare tiers (FilterBlade's later rules decide). Only tiers
 * the filter has with a base list are used.
 */
/** Where a base sits on the Base ranks page: "Energy Shield, Boots" or "Wands". */
function rankGroupOf(base) {
  for (const [cls, byDef] of Object.entries(BASES)) for (const [def, list] of Object.entries(byDef)) if (list.includes(base)) {
    const d = (require('../base-data').DEFENCES || []).find((x) => x.id === def);
    return `${d ? d.name : def}, ${cls}`;
  }
  for (const g of GROUPS) for (const [col, list] of Object.entries(g.columns)) if (list.includes(base)) return col;
  return null;
}

const RANK_RARE_TIER = { S: 't1', A: 't2', B: 't3', C: 't4' };
function rareTierMoves(baseText, ranks, names) {
  const have = new Set();
  const re = /^#?\s*Show[^\n]*\$type->rr \$tier->(t[1-4])\b[^\n]*\n((?:#?[ \t]+[^\n]*\n)+)/gm;
  let m;
  while ((m = re.exec(String(baseText || '').replace(/\r/g, '')))) if (/BaseType/.test(m[2])) have.add(m[1]);
  if (!have.size) return {};
  const out = {};
  for (const b of names) {
    const tier = RANK_RARE_TIER[ranks[b] || 'D'];
    out[`rr\t${b}`] = tier ? (have.has(tier) ? tier : null) : '__folded__';
    if (out[`rr\t${b}`] == null) delete out[`rr\t${b}`];
  }
  return out;
}

/**
 * Influenced and fractured drops your ranks show take the look of the filter's own influenced / fractured rules
 * (Loot filter → Rare looks), not the rank colours: an influenced D rank base still looks influenced.
 */
function kindLooksOf(text) {
  const out = {};
  try {
    const types = tierView(text, {}).types;
    const first = (type) => { const t = types.find((x) => x.type === type); const tier = t && (t.tiers.find((x) => !x.off && x.action !== 'Hide' && x.style && Object.keys(x.style).length)); return tier ? tier.style : null; };
    const inf = first('influenced->all');
    const frac = first('exotic->fractured');
    if (inf) out.influenced = inf;
    if (frac) out.fractured = frac;
    const veil = first('rare->exotic->veiled');
    if (veil) out.veiled = veil;
  } catch { /* rank colours */ }
  return out;
}

function rankRules(ranks = {}, kinds = {}, bases = [], { mapsOnly = true, craftIlvl = 82, ilvls = {}, unidTiers = false, strands = false, kindLooks = {} } = {}) {
  const out = [];
  const endgame = [{ keyword: 'AreaLevel', op: '>=', values: ['68'] }];
  const area = mapsOnly ? endgame : [];
  const sockets = [{ keyword: 'Sockets', op: '<', values: ['6'] }];
  for (const k of RANK_KINDS) {
    const min = kinds?.[k.id];
    if (!min || min === 'off') continue;
    // the item level a kind starts at (crafting bases: 82 unless you change it; others: any)
    const lv = Math.round(Number(ilvls?.[k.id] ?? (k.ilvl ? craftIlvl || 82 : 1)));
    const conds = [...k.conditions, ...(lv > 1 ? [{ keyword: 'ItemLevel', op: '>=', values: [String(Math.min(100, lv))] }] : [])];
    const keep = min === 'none' ? [] : RANKS.slice(0, RANKS.indexOf(min) + 1);
    for (const r of keep) {
      const list = bases.filter((b) => rankOf(ranks, b) === r).sort();
      // the rank looks are for maps only: in the campaign bases keep FilterBlade's own look
      // rares keep FilterBlade's own tiers and looks: the rank only decides what is hidden
      // lookRarity: only these rarities get the rank look (magic high ilvl bases keep the filter's look)
      const showConds = k.lookRarity ? conds.map((c) => (c.keyword === 'Rarity' ? { ...c, values: k.lookRarity } : c)) : conds;
      if (list.length && !k.filterLook) out.push({ id: `rank-${k.id}-${r}`, enabled: true, action: 'Show', group: 'ranks', label: `Base ranks: ${k.name.toLowerCase()}, rank ${r}`, conditions: [...showConds, ...endgame, { keyword: 'BaseType', op: '==', values: list }], style: kindLooks[k.id] || RANK_LOOKS[r] });
    }
    const drop = bases.filter((b) => !keep.includes(rankOf(ranks, b))).sort();
    // 3.30: unidentified drops are decided by the unid item tiers (Base ranks → Unid item tier), so the
    // rank only hides identified ones; before, this hid every unidentified rare of a lower rank, even at Tier 5
    // Memory Strand gear is left to its own rules (Base ranks → Memory Strands)
    const idOnly = [...(unidTiers ? [{ keyword: 'Identified', values: ['True'] }] : []), ...(strands ? [{ keyword: 'MemoryStrands', op: '<', values: ['1'] }] : [])];
    // fated rares (3.30) keep their rank whether identified or not: an unidentified fated rare of a lower rank
    // is hidden too (the unid item tiers are for ordinary drops)
    // a fated rare can be influenced too (the game shows the influence icon on it): it still counts as its base, so
    // the influence condition of plain rares is left out here
    if (drop.length && k.id === 'rares' && unidTiers) out.push({ id: 'rank-rares-fated-hide', enabled: true, action: 'Hide', group: 'ranks', label: `Base ranks: fated rares below ${min === 'none' ? 'any rank' : `rank ${min}`}`, conditions: [...conds.filter((c) => c.keyword !== 'HasInfluence'), { keyword: 'Fated', values: ['True'] }, ...area, ...sockets, { keyword: 'BaseType', op: '==', values: drop }], style: { disableDropSound: true } });
    // unidentified rares no item tier rule takes (no tier: "Unidentified", not "Unidentified (Tier 3)"): the Untiered
    // choice hides their lower ranks too. The game has no condition for "no tier" ("UnidentifiedItemTier < 1" matched
    // nothing), so this block goes right after FilterBlade's item tier blocks, where only those are left
    // the same for magic and normal high ilvl bases: the High ilvl bases choice hides their untiered lower ranks
    if (drop.length && k.id === 'crafting' && unidTiers) out.push({ id: 'rank-crafting-untiered-hide', enabled: true, action: 'Hide', group: 'ranks', label: `Base ranks: unidentified high ilvl bases without an item tier below ${min === 'none' ? 'any rank' : `rank ${min}`}`, conditions: [...conds, { keyword: 'Identified', values: ['False'] }, ...area, ...sockets, { keyword: 'BaseType', op: '==', values: drop }], style: { disableDropSound: true }, afterItemTiers: true });
    if (drop.length && k.id === 'rares' && unidTiers) out.push({ id: 'rank-rares-untiered-hide', enabled: true, action: 'Hide', group: 'ranks', label: `Base ranks: unidentified rares without an item tier below ${min === 'none' ? 'any rank' : `rank ${min}`}`, conditions: [...conds, { keyword: 'Identified', values: ['False'] }, ...area, ...sockets, { keyword: 'BaseType', op: '==', values: drop }], style: { disableDropSound: true }, afterItemTiers: true });
    if (drop.length) out.push({ id: `rank-${k.id}-hide`, enabled: true, action: 'Hide', group: 'ranks', label: `Base ranks: ${k.name.toLowerCase()} below ${min === 'none' ? 'any rank' : `rank ${min}`}${unidTiers ? ' (identified)' : ''}`, conditions: [...conds, ...idOnly, ...area, ...sockets, { keyword: 'BaseType', op: '==', values: drop }], style: { disableDropSound: true } });
  }
  return out;
}

/**
 * Item types you don't want while levelling: their normal and magic drops (and rares, if you say so)
 * are hidden in the campaign (area level up to `untilLevel`, 67 by default). Linked items can stay.
 * o: { classes: ['Claws', ...], rares: false, untilLevel: 67, keepLinks: 4 }
 */
const CAMPAIGN_CLASSES = ['Claws', 'Daggers', 'Rune Daggers', 'Wands', 'One Hand Swords', 'Thrusting One Hand Swords', 'One Hand Axes', 'One Hand Maces', 'Sceptres',
  'Bows', 'Staves', 'Warstaves', 'Two Hand Swords', 'Two Hand Axes', 'Two Hand Maces', 'Quivers', 'Shields', 'Body Armours', 'Helmets', 'Gloves', 'Boots', 'Rings', 'Amulets', 'Belts'];
/**
 * "Show all currency" (league start): every currency rule of the filter shows, with its own look. Hidden
 * tiers become Show and tiers FilterBlade switched off for your strictness are switched on.
 */
// 3.30: some fragments (Divine Vessel…) drop as "Stackable Currency" now, but FilterBlade's fragment rules
// still ask for "Map Fragments", so they fell through to "everything else". Their rules take that class too
// (the BaseType list keeps them to those items).
function fragmentsAsCurrency(text) {
  // only rules that name their items: a catch-all fragment rule must not take every currency
  return text.replace(/^(?:Show|Hide|Minimal)\b[^\n]*\$type->fragments\b[^\n]*\r?\n(?:[ \t]+[^\n]*(?:\r?\n|$))*/gm, (block) => {
    if (!/^[ \t]+BaseType\b/m.test(block)) return block;
    return block.replace(/^([ \t]+Class\s+(?:==\s+)?)([^\r\n]*)/m, (m, head, list) => (/"Stackable Currency"/.test(list) || !/"Map Fragments"/.test(list) ? m : `${head}${list} "Stackable Currency"`));
  });
}

function showAllCurrency(text, keepHidden = new Set()) {
  const lines = text.split(/\r?\n/);
  // tiers you hid yourself stay hidden (this only undoes the filter's own hiding)
  const mine = (l) => { const m = /\$type->(\S+)\s+\$tier->(\S+)/.exec(l); return m && keepHidden.has(`${m[1]}|${m[2]}`); };
  const isHead = (l) => /^#?\s*(Show|Hide|Minimal)\b/.test(l);
  const currency = (l) => /\$type->currency(->|\s|$)/.test(l) || /\$type->currency\b/.test(l);
  for (let i = 0; i < lines.length; i += 1) {
    if (!isHead(lines[i]) || !currency(lines[i]) || mine(lines[i])) continue;
    const off = /^#/.test(lines[i]);
    // a switched-off block with no item list is an empty tier (Big stacks Tier 6…): switched on, it would
    // show every stack of currency in its look, so it stays off
    if (off) {
      let e = i + 1;
      for (; e < lines.length && lines[e].trim() !== '' && !isHead(lines[e]); e += 1);
      if (!lines.slice(i + 1, e).some((l) => /^#?\s*BaseType\b/.test(l))) { i = e - 1; continue; }
    }
    let k = i;
    for (; k < lines.length && lines[k].trim() !== ''; k += 1) {
      if (k > i && isHead(lines[k])) break;
      if (off) lines[k] = lines[k].replace(/^#/, '');
    }
    lines[i] = lines[i].replace(/^(\s*)Hide\b/, '$1Show').replace(/^(\s*)Minimal\b/, '$1Show');
    i = k - 1;
  }
  return lines.join('\n');
}

/** Regular maps you don't want to see: white ones, yellow ones, below Tier 16. Blighted maps and
 *  uniques aren't touched. o: { white, yellow, below16 }. */
/**
 * Text size steps on top of every look: { all: -4, currency: 2, uniques: 0, … } (font size points; the game
 * takes 1 to 45). A rule's category is its "$type->" group; your own rules follow "all" only.
 */
/**
 * Magic items in the game's magic blue (Rare looks → Game colours): FilterBlade's gear rules take "Rarity Normal
 * Magic Rare" in one block, so magic drops looked like rares. A Magic-only copy in blue goes right before each such
 * block (first match wins), its strength from the block's item tier like the rare yellow.
 */
const MAGIC_STEPS = [
  { text: '10 10 40 255', border: '255 255 255 255', bg: '136 136 255 255', icon: '0 Blue Circle' },
  { text: '150 150 255 255', border: '150 150 255 255', bg: '16 16 56 255', icon: '1 Blue Circle' },
  { text: '130 130 230 255', border: '60 60 130 255', bg: '10 10 32 240', icon: '2 Blue Circle' },
  { text: '120 120 200 255', border: null, bg: '6 6 16 220', icon: null },
];
const MAGIC_TYPES = /\$type->(gear->tiered|gear->memorystrand|crafting->[a-z0-9]+)\b/i;
function magicStep(head) {
  const m = /\$tier->t(\d)r(\d)\b/.exec(head);
  if (!m) return 2;
  const s = Math.min(1, ({ 1: 1, 2: 0.7, 3: 0.4 }[m[2]] ?? 0.4) * (0.55 + Number(m[1]) * 0.09));
  return s > 0.85 ? 0 : s > 0.55 ? 1 : s > 0.35 ? 2 : 3;
}
function magicBlue(text) {
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(/\r?\n/);
  const out = [];
  for (let i = 0; i < lines.length;) {
    if (!/^Show\b/.test(lines[i]) || !MAGIC_TYPES.test(lines[i])) { out.push(lines[i]); i++; continue; }
    let j = i + 1;
    while (j < lines.length && /^\s+\S/.test(lines[j])) j++;
    const block = lines.slice(i, j);
    const r = block.findIndex((l) => /^\s+Rarity\b/.test(l));
    const rar = r > 0 ? block[r].trim().split(/\s+/).slice(1) : [];
    if (r > 0 && rar.includes('Magic') && !rar.some((x) => /[<>=]/.test(x))) {
      const st = MAGIC_STEPS[magicStep(block[0])];
      const ind = (block[1].match(/^\s+/) || ['\t'])[0];
      const body = block.slice(1).filter((l) => !/^\s+(SetTextColor|SetBorderColor|SetBackgroundColor|MinimapIcon)\b/.test(l)).map((l) => (/^\s+Rarity\b/.test(l) ? `${ind}Rarity Magic` : /^\s+PlayEffect\s+(?!None)/.test(l) ? l.replace(/PlayEffect\s+\w+/, 'PlayEffect Blue') : l));
      out.push(block[0].replace(/^Show\s*#?\s*/, 'Show # Magic in blue: '), ...body, `${ind}SetTextColor ${st.text}`, ...(st.border ? [`${ind}SetBorderColor ${st.border}`] : []), `${ind}SetBackgroundColor ${st.bg}`, ...(st.icon ? [`${ind}MinimapIcon ${st.icon}`] : []), '');
    }
    out.push(...block);
    i = j;
  }
  return out.join(eol);
}

const SIZE_MIN = 12;
function adjustSizes(text, adj = {}) {
  const all = Number(adj.all) || 0;
  let group = null;
  return text.split(/(\r?\n)/).map((l) => {
    if (/^#?\s*(Show|Hide|Minimal)\b/.test(l)) { group = (/\$type->([a-z0-9]+)/i.exec(l) || [])[1] || null; return l; }
    const m = /^(\s+SetFontSize\s+)(\d+)(.*)$/.exec(l);
    if (!m) return l;
    const d = all + (group ? Number(adj[group]) || 0 : 0);
    if (!d) return l;
    return `${m[1]}${Math.max(SIZE_MIN, Math.min(45, Number(m[2]) + d))}${m[3]}`;
  }).join('');
}

/**
 * Voices: the only unique Large Cluster Jewel, so every unique (unidentified too) on that base is Voices. It goes to
 * the top unique tier (its look and its tink), out of whatever tier FilterBlade had it in.
 */
const TOP_UNIQUE_BASES = ['Large Cluster Jewel'];
function voicesTop(text) {
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(/\r?\n/);
  let top = -1;
  let moved = false;
  for (let i = 0; i < lines.length; i++) {
    if (!/^(Show|Hide)\b.*\$type->uniques \$tier->(\w+)/.test(lines[i])) continue;
    const isTop = /^Show\b.*\$type->uniques \$tier->t1\b/.test(lines[i]);
    for (let j = i + 1; j < lines.length && /^\s+\S/.test(lines[j]); j++) {
      if (!/^\s+BaseType\b/.test(lines[j])) continue;
      if (isTop && top < 0) { top = j; continue; }
      const kept = lines[j].replace(new RegExp(` "(${TOP_UNIQUE_BASES.join('|')})"`, 'g'), '');
      if (kept !== lines[j]) { lines[j] = /BaseType\s*(==)?\s*$/.test(kept) ? `#${lines[j]}` : kept; moved = true; }
    }
  }
  if (top < 0 || !moved) return text; // a filter that doesn't tier it by base: left as it is
  for (const b of TOP_UNIQUE_BASES) if (!lines[top].includes(`"${b}"`)) lines[top] += ` "${b}"`;
  return lines.join(eol);
}

/**
 * Unique collection: FilterBlade hides cheap unique tiers by base ("hideable2: Elegant Sword…"). A base with a
 * unique you don't have yet is taken out of those Hide blocks and shown with the same look, right before them.
 */
function showMissingUniques(text, bases = []) {
  if (!bases.length) return text;
  const want = new Set(bases);
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(/\r?\n/);
  const out = [];
  for (let i = 0; i < lines.length;) {
    if (!/^Hide\b.*\$type->uniques\b/.test(lines[i]) || /poehelper/.test(lines[i])) { out.push(lines[i]); i++; continue; }
    let j = i + 1;
    while (j < lines.length && /^\s+\S/.test(lines[j])) j++;
    const block = lines.slice(i, j);
    const b = block.findIndex((l) => /^\s+BaseType\b/.test(l));
    const names = b > 0 ? (block[b].match(/"[^"]+"/g) || []).map((x) => x.slice(1, -1)) : [];
    const show = names.filter((n) => want.has(n));
    if (!show.length) { out.push(...block); i = j; continue; }
    const ind = (block[b].match(/^\s+/) || ['\t'])[0];
    const op = /^\s+BaseType\s+==/.test(block[b]) ? '== ' : '';
    const q = (list) => list.map((n) => `"${n}"`).join(' ');
    out.push(block[0].replace(/^Hide\s*#?\s*/, 'Show # Uniques: one you don\'t have yet, '), ...block.slice(1).filter((l) => !/^\s+DisableDropSound\b/.test(l)).map((l, k) => (k + 1 === b ? `${ind}BaseType ${op}${q(show)}` : l)), '');
    const keep = names.filter((n) => !want.has(n));
    if (keep.length) out.push(...block.map((l, k) => (k === b ? `${ind}BaseType ${op}${q(keep)}` : l)));
    else out.push(...block.map((l) => `#${l}`));
    i = j;
  }
  return out.join(eol);
}

/** Unique collection: bases where you own every unique and none is worth much are hidden (not Foulborn or Replica ones). */
function collectedRules(bases = [], { poe2 = false } = {}) {
  if (!bases.length) return [];
  // Foulborn and Replica are PoE1 words: a PoE2 filter with them doesn't load
  const p1 = poe2 ? [] : [{ keyword: 'Foulborn', values: ['False'] }, { keyword: 'Replica', values: ['False'] }];
  return [{ id: 'uniques-collected', enabled: true, action: 'Hide', group: 'uniques', label: 'Uniques: every one collected, all cheap',
    conditions: [{ keyword: 'Rarity', values: ['Unique'] }, ...p1, { keyword: 'BaseType', op: '==', values: [...bases].sort() }],
    style: { disableDropSound: true } }];
}

function mapHideRules(o = {}) {
  const out = [];
  const base = [{ keyword: 'Class', op: '==', values: ['Maps'] }, { keyword: 'BlightedMap', values: ['False'] }, { keyword: 'UberBlightedMap', values: ['False'] }];
  // white maps are Tier 1-5, yellow Tier 6-10, red Tier 11-16 (the map's tier, not its rarity)
  const anyRarity = { keyword: 'Rarity', values: ['Normal', 'Magic', 'Rare'] };
  const band = (id, label, lo, hi) => ({ id, enabled: true, action: 'Hide', group: 'maps', label, conditions: [anyRarity, { keyword: 'MapTier', op: '>=', values: [String(lo)] }, { keyword: 'MapTier', op: '<=', values: [String(hi)] }, ...base], style: { disableDropSound: true } });
  if (o.white) out.push(band('maps-hide-white', 'Maps: white maps (Tier 1-5) hidden', 1, 5));
  if (o.yellow) out.push(band('maps-hide-yellow', 'Maps: yellow maps (Tier 6-10) hidden', 6, 10));
  if (o.below16) out.push({ id: 'maps-hide-below16', enabled: true, action: 'Hide', group: 'maps', label: 'Maps: below Tier 16 hidden', conditions: [anyRarity, { keyword: 'MapTier', op: '<', values: ['16'] }, ...base], style: { disableDropSound: true } });
  return out;
}

function campaignHideRules(o = {}) {
  const until = Math.max(1, Math.min(83, Math.round(Number(o.untilLevel) || 67)));
  const out = [];
  const classes = (o.classes || []).filter((c) => CAMPAIGN_CLASSES.includes(c));
  // rapiers (thrusting swords) go with one-hand swords
  if (classes.includes('One Hand Swords') && !classes.includes('Thrusting One Hand Swords')) classes.push('Thrusting One Hand Swords');
  if (!classes.length) return out;
  const links = Math.round(Number(o.keepLinks));
  const conds = [{ keyword: 'Rarity', values: o.rares ? ['Normal', 'Magic', 'Rare'] : ['Normal', 'Magic'] },
    { keyword: 'AreaLevel', op: '<=', values: [String(until)] },
    ...(links >= 2 && links <= 6 ? [{ keyword: 'LinkedSockets', op: '<', values: [String(links)] }] : []),
    { keyword: 'Class', op: '==', values: classes }];
  out.push({ id: 'campaign-hide', enabled: true, action: 'Hide', group: 'campaign', label: 'Campaign: item types you hid', conditions: conds, style: { disableDropSound: true } });
  return out;
}

function matrixRules(state = {}, { mapsOnly = true, keepIlvl = null } = {}) {
  const ranked = new Set(RANKED_NAMES); // heist and ritual bases: left to the filter
  const pick = (f) => Object.entries(state || {}).filter(([n, v]) => n && v && ranked.has(n) && f(v)).map(([n]) => n).sort();
  const fracTop = pick((v) => v.frac === 'top');
  const fracShow = pick((v) => v.frac === 'show');
  const fracHide = pick((v) => v.frac === 'hide');
  const hide = pick((v) => v.vis === 'hide');
  const plain = { keyword: 'Rarity', values: ['Normal', 'Magic', 'Rare'] };
  const out = [];
  if (fracTop.length) out.push({ id: 'matrix-frac-top', enabled: true, action: 'Show', group: 'matrix', label: 'Base visibility: the best fractured bases', conditions: [plain, { keyword: 'FracturedItem', values: ['True'] }, { keyword: 'BaseType', op: '==', values: fracTop }], style: FRACTURED_TOP_STYLE });
  if (fracShow.length) out.push({ id: 'matrix-frac-show', enabled: true, action: 'Show', group: 'matrix', label: 'Base visibility: fractured bases you want', conditions: [plain, { keyword: 'FracturedItem', values: ['True'] }, { keyword: 'BaseType', op: '==', values: fracShow }], style: FRACTURED_STYLE });
  if (fracHide.length) out.push({ id: 'matrix-frac-hide', enabled: true, action: 'Hide', group: 'matrix', label: 'Base visibility: hide fractured', conditions: [plain, { keyword: 'FracturedItem', values: ['True'] }, { keyword: 'BaseType', op: '==', values: fracHide }], style: { disableDropSound: true } });
  if (hide.length) {
    const conds = [plain,
      { keyword: 'FracturedItem', values: ['False'] }, { keyword: 'SynthesisedItem', values: ['False'] },
      { keyword: 'HasInfluence', values: ['None'] }, { keyword: 'Mirrored', values: ['False'] }, { keyword: 'Corrupted', values: ['False'] },
      { keyword: 'Sockets', op: '<', values: ['6'] }];
    if (mapsOnly) conds.push({ keyword: 'AreaLevel', op: '>=', values: ['68'] });
    if (Number(keepIlvl) > 0) conds.push({ keyword: 'ItemLevel', op: '<', values: [String(Math.round(Number(keepIlvl)))] });
    conds.push({ keyword: 'BaseType', op: '==', values: hide });
    out.push({ id: 'matrix-hide', enabled: true, action: 'Hide', group: 'matrix', label: 'Base visibility: bases you hid', conditions: conds, style: { disableDropSound: true } });
  }
  return out;
}

/** Lower-case letters and digits only: "Gemcutters Mercy" and "Gemcutter's Mercy" compare equal. */
const nameKey = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');

/**
 * The game refuses to load a filter if a single BaseType value matches no item
 * ("No base types found exactly matching ..."). Every name we write therefore has to be
 * one the game knows: anything in your FilterBlade filter (switched-off tiers included),
 * or a name poe.ninja gave us verbatim. A near miss ("Gemcutters Mercy") is corrected
 * to the real spelling; anything else is left out instead of breaking the filter.
 */
function nameChecker(baseText, verified = []) {
  const exact = new Set();
  for (const m of baseText.matchAll(/^#?[ \t]*BaseType\b[^"\r\n]*(.*)$/gm)) for (const q of m[1].matchAll(/"([^"]+)"/g)) exact.add(q[1]);
  for (const n of verified) if (n) exact.add(n);
  const byKey = new Map([...exact].map((n) => [nameKey(n), n]));
  const dropped = new Set();
  const fix = (v) => {
    if (exact.has(v)) return v;
    const hit = byKey.get(nameKey(v));
    if (hit) return hit;
    dropped.add(v);
    return null;
  };
  return { fix, dropped, known: exact };
}

/** Copy of a rule with every BaseType value checked; null when nothing valid is left to match. */
/** Put blocks right after the filter's last item tier block ("UnidentifiedItemTier >= N"); without one, they're left out. */
/**
 * FilterBlade's identified mod rules ([[0600]] to [[1100]]: identified items with great mods) sit below the
 * Base ranks hide rules, which would hide a great identified item on a low-rank base. Copies of their Show
 * blocks go right above the first "(identified)" Base ranks hide, so those items keep showing.
 */
const ID_MOD_LOOK = ['\tSetFontSize 45', '\tSetTextColor 20 16 0 255', '\tSetBorderColor 40 120 255 255', '\tSetBackgroundColor 255 216 74 255', '\tPlayEffect Blue', '\tMinimapIcon 0 Blue Star'];
function idModsFirst(text) {
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(/\r?\n/);
  const lastIdx = (re) => { let k = -1; for (let i = 0; i < lines.length; i++) if (re.test(lines[i])) k = i; return k; };
  const from = lastIdx(/^#.*\[\[0600\]\]/);
  const to = lastIdx(/^#.*\[\[1200\]\]/);
  const at = lines.findIndex((l) => /^Hide # Base ranks: .*\(identified\)/.test(l));
  if (from < 0 || to <= from || at < 0 || at > from) return text;
  const blocks = [];
  for (let i = from; i < to; i++) {
    if (!/^Show\b/.test(lines[i])) continue;
    const b = ['Show # PoE Helper: FilterBlade\'s identified mod rule, above Base ranks'];
    let j = i + 1;
    // their own look (FilterBlade's sound stays): game rare yellow with a blue border, blue beam and blue star
    while (j < to && lines[j].trim() !== '' && !/^(Show|Hide|Minimal)\b/.test(lines[j])) {
      if (!/^\s*#?\s*(SetFontSize|SetTextColor|SetBorderColor|SetBackgroundColor|PlayEffect|MinimapIcon)\b/.test(lines[j])) b.push(lines[j]);
      j++;
    }
    // veiled items (Syndicate drops) are left to Base ranks → Veiled: the game matched some of these rules on
    // a Syndicate member's fresh drop but not once you dropped it yourself
    b.push('\tHasExplicitMod =0 "Veil"');
    b.push(...ID_MOD_LOOK);
    // only rules for identified items by their mods (the same sections also hold quality, item tier and
    // Memory Strand rules, which Base ranks decide)
    // veiled-only rules (Betrayal drops with a veiled mod) are left to Base ranks → Veiled
    const modLines = b.filter((l) => /^\s*HasExplicitMod\b/.test(l));
    const veilOnly = modLines.length && modLines.every((l) => (l.match(/"[^"]+"/g) || []).every((n) => /^"(Veil|Veiled|of the Veil)"$/.test(n)));
    if (b.some((l) => /^\s*Identified\s+True\b/.test(l)) && !veilOnly) blocks.push(b.join(eol));
    i = j - 1;
  }
  if (!blocks.length) return text;
  return [...lines.slice(0, at), '# PoE Helper: identified items with great mods keep showing (FilterBlade\'s identified mod rules)', '', blocks.join(eol + eol), '', ...lines.slice(at)].join(eol);
}

function insertAfterItemTiers(text, rules) {
  if (!rules.length) return text;
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(/\r?\n/);
  let last = -1;
  for (let i = 0; i < lines.length; i++) if (/^\s*UnidentifiedItemTier\b/.test(lines[i])) last = i;
  if (last < 0) return text;
  let end = last + 1;
  while (end < lines.length && !/^\s*(Show|Hide|Minimal)\b/.test(lines[end])) end++;
  const block = rules.map((r) => renderBlock(r, eol)).join(eol + eol);
  return [...lines.slice(0, end), block, '', ...lines.slice(end)].join(eol);
}

function cleanRule(rule, fix) {
  let empty = false;
  const conditions = (rule.conditions || []).map((c) => {
    if (c.keyword !== 'BaseType') return c;
    const values = [...new Set((c.values || []).map(fix).filter(Boolean))];
    if (!values.length) empty = true;
    return { ...c, values };
  });
  return empty ? null : { ...rule, conditions };
}

/**
 * Last line of defence before the file reaches the game: every active BaseType value must be a
 * name the game knows. Unknown values are removed; a block left with none is commented out.
 */
function finalCheck(text, fix, log = () => {}) {
  const doc = parse(text);
  let changed = 0;
  for (const b of blocks(doc)) {
    if (b.disabled) continue;
    for (const l of b.lines) {
      if (l.keyword !== 'BaseType' || !l.values?.length) continue;
      const ok = l.values.filter((v) => fix(v) === v);
      if (ok.length === l.values.length) continue;
      changed++;
      if (!ok.length) { b.disabled = true; break; }
      const ind = /^[ \t]*/.exec(l.raw)[0];
      const cr = l.raw.endsWith('\r') ? '\r' : '';
      l.values = ok;
      l.raw = `${ind}BaseType${l.op ? ' ' + l.op : ''} ${ok.map((v) => `"${v}"`).join(' ')}${cr}`;
    }
  }
  if (!changed) return text;
  log('final check fixed BaseType lines', changed);
  return serialize(doc);
}

class FilterManager {
  constructor({ store, soundsDir = null, userSoundsDir = null, log = () => {} }) {
    this.store = store; // JsonStore: filterDir, baseFilter, overrides[], economy{enabled, thresholds}
    this.soundsDir = soundsDir;
    this.userSoundsDir = userSoundsDir; // sounds you dropped into the app ("my-*.mp3|wav|ogg")
    this.log = log;
    this.watcher = null;
    this.lastEconomy = [];
    this.verifiedNames = new Set(); // exact names from poe.ninja, filled in by the services
    this.lastDropped = [];
  }

  dir() {
    return this.store.get('filterDir') || detectFilterDir(this.game());
  }

  /** 'poe2' when the app is set to Path of Exile 2: its own folder, and only the PoE2-safe parts of the build. */
  game() {
    return this.store.get('game') === 'poe2' ? 'poe2' : 'poe1';
  }

  list() {
    return listFilters(this.dir());
  }

  /** Where the chosen filter should be, whether or not the file is still there. */
  chosenPath() {
    const name = this.store.get('baseFilter');
    if (!name) return null;
    return path.isAbsolute(name) ? name : path.join(this.dir() || '', name);
  }

  /**
   * The chosen filter's path, or null if none is chosen or the file is gone.
   * When the game re-downloads a synced filter it can get a new file name in OnlineFilters;
   * then the filter with the same name (as FilterBlade calls it) is picked up automatically.
   */
  basePath() {
    const p = this.chosenPath();
    if (!p) return null;
    if (fs.existsSync(p)) {
      if (!this._nameNoted || this._nameNoted !== p) {
        const nm = onlineFilterName(p) || path.basename(p).replace(/\.filter$/i, '');
        if (nm && nm !== this.store.get('baseFilterName')) this.store.set('baseFilterName', nm);
        this._nameNoted = p;
      }
      return p;
    }
    const found = this.findReplacement();
    if (!found) return null;
    this.log('chosen filter moved', this.store.get('baseFilter'), '->', found.name);
    this.store.set('baseFilter', found.name);
    this.store.set('baseFilterName', String(found.display).replace(/ \(synced from FilterBlade\)$/, ''));
    this._nameNoted = found.path;
    this.lastSwitch = { from: path.basename(p), to: found.display, at: Date.now() };
    return found.path;
  }

  /** A filter in the folder with the same name as the one that disappeared. */
  findReplacement() {
    const helper = this.store.get('lastWrite')?.target;
    const wanted = this.store.get('baseFilterName') || (helper ? path.basename(helper).replace(new RegExp(`${HELPER_SUFFIX.replace(/[()]/g, '\\$&')}\\.filter$`), '') : null);
    const key = (x) => String(x).toLowerCase().replace(/ \(synced from filterblade\)$/, '').trim();
    const all = this.list();
    const byName = wanted ? all.find((f) => key(f.display) === key(wanted)) : null;
    if (byName) return byName;
    // renamed on FilterBlade too: if the old one was synced and there is exactly one synced filter now, it's that one
    const wasOnline = /^OnlineFilters[\\/]/.test(String(this.store.get('baseFilter') || ''));
    const online = all.filter((f) => f.online);
    return wasOnline && online.length === 1 ? online[0] : null;
  }

  /** Name of the chosen filter if its file is gone and nothing could replace it. */
  missing() {
    const p = this.chosenPath();
    if (!p || this.basePath()) return null;
    return { file: path.basename(p), name: this.store.get('baseFilterName') || null };
  }

  readBase() {
    const p = this.basePath();
    if (!p) {
      const m = this.chosenPath() ? this.missing() : null;
      throw new Error(m ? `Your filter${m.name ? ` "${m.name}"` : ''} isn't in the filter folder any more. Choose it again on the Loot filter page.` : 'Choose your base filter on the Loot filter page first.');
    }
    return fs.readFileSync(p, 'utf8');
  }

  overrides() {
    return this.store.get('overrides') || [];
  }

  saveOverrides(list) {
    this.store.set('overrides', list);
  }

  addOverride(rule) {
    const list = this.overrides();
    list.unshift(rule);
    this.saveOverrides(list);
    return rule;
  }

  setEconomy(rules) {
    this.lastEconomy = rules;
  }

  /** Writes "<base> (helper).filter". Returns its path. */
  write() {
    // many writes in a row freeze the app (each one rebuilds the whole filter): log who asked, once a minute
    const now = Date.now();
    this.recentWrites = (this.recentWrites || []).filter((t) => now - t < 10000);
    this.recentWrites.push(now);
    if (this.recentWrites.length >= 6 && now - (this.burstLogged || 0) > 60000) {
      this.burstLogged = now;
      const from = (new Error().stack || '').split('\n').slice(2, 7).map((l) => l.trim().replace(/^at /, '').replace(/\(.*[\\/]/, '(')).join(' < ');
      this.log('filter written', this.recentWrites.length, 'times in 10 s, from:', from);
    }
    const t0 = now;
    try { return this.writeNow(); } finally {
      const ms = Date.now() - t0;
      if (ms > 1500) this.log('filter write took', ms, 'ms');
    }
  }

  writeNow() {
    if (this.game() === 'poe2') return this.writeNow2();
    const base = this.basePath();
    const patch0 = this.store.get('tierPatch') || {};
    const baseText = this.readBase();
    const check = nameChecker(baseText, [...this.verifiedNames, ...MATRIX_NAMES, ...cluster.SIZES.map((z) => z.base)]);
    // names you added with "Add anyway" are written as typed: you asked for exactly that
    const forced = new Set(this.store.get('forcedNames') || []);
    const fix = (v) => (forced.has(v) ? v : check.fix(v));
    const moves = {};
    for (const [k, to] of Object.entries(patch0.moves || {})) {
      const [type, b] = k.split('\t');
      const ok = fix(b);
      if (ok) moves[`${type}\t${ok}`] = to;
    }
    // Rares on your ranked bases go into FilterBlade's own rare tiers by your rank (S Tier 1, A Tier 2,
    // B Tier 3, C Tier 4, D out of them), so they keep FilterBlade's looks; your own moves win.
    if (this.store.get('rankRareTiers') !== false) {
      for (const [k, to] of Object.entries(rareTierMoves(baseText, this.store.get('baseRanks') || {}, RANKED_NAMES))) if (!(k in moves)) moves[k] = to;
    }
    // the strictness you picked in the app goes under your own tier changes
    const patch = withStrictness(baseText, { ...patch0, moves }, levelFor(this.store.get('strictness'), baseText, base));
    // Your tier moves and tier looks are applied to a fresh copy of the base filter every time.
    let text = applyTierPatch(baseText, patch);
    if (this.store.get('showAllCurrency')) text = showAllCurrency(text, new Set(Object.entries(patch.actions || {}).filter(([, a]) => a === 'Hide').map(([k]) => k)));
    text = fragmentsAsCurrency(text);
    text = colourLifeforce(text);
    if (this.store.get('categoryIcons2') !== false) text = categoryIconShapes(text);
    if (this.store.get('rankRareTiers') !== false) text = rankFatedTiers(text, this.store.get('baseRanks') || {}, RANKED_NAMES);
    // unidentified items by item tier: FilterBlade's own rules, with your ranks and lowest tiers
    // which rarities the item tier rules take (FilterBlade: normal, magic and rare)
    const unidRar = this.store.get('rankUnidRarity');
    if (Array.isArray(unidRar) && unidRar.length < 3) text = unidTierRarities(text, unidRar);
    const unidTiers = this.store.get('rankUnidTier');
    if (unidTiers) text = rankUnidTiers(text, this.store.get('baseRanks') || {}, unidTiers, RANKED_NAMES);
    const strands = this.store.get('rankStrands');
    if (strands) text = rankStrandTiers(text, this.store.get('baseRanks') || {}, strands, RANKED_NAMES);
    // Synced filters start with metadata the game keeps for online filters; the local copy doesn't need it.
    if (text.startsWith('#Online Item Filter')) text = text.replace(/^(#(Online Item Filter|[a-zA-Z]+:[^\n]*)\r?\n)+/, '');
    const eco = (this.store.get('economy')?.enabled ? this.lastEconomy : []).map((r) => cleanRule(r, fix)).filter(Boolean);
    const myBases = (this.store.get('myBases') || []).filter((e) => e.enabled !== false && e.base).map((e) => myBaseRule(e, this.store.get('myBasesStyle') || MY_BASES_STYLE));
    const hidden = hiddenBaseRules(baseText, patch, { fractured: !!this.store.get('hideFractured'), synthesised: !!this.store.get('hideSynthesised') });
    // My bases first (what you collect always shows), then your rules, then hiding fractured copies of hidden bases
    const matrix = matrixRules(this.store.get('baseMatrix') || {}, this.store.get('baseMatrixOpts') || {});
    const ranked = rankRules(this.store.get('baseRanks') || {}, this.store.get('rankKinds') || {}, RANKED_NAMES, { mapsOnly: (this.store.get('baseMatrixOpts') || {}).mapsOnly !== false, craftIlvl: this.store.get('rankCraftIlvl') || 82, ilvls: this.store.get('rankIlvl') || {}, unidTiers: /^\s*UnidentifiedItemTier\b/m.test(text), strands: /^\s*MemoryStrands\b/m.test(text), kindLooks: kindLooksOf(text) });
    const unid = []; // (unidentified item tiers are FilterBlade's own rules now, see rankUnidTiers)
    // the price rule's choices, under your own clicks
    const clusterState = { ...((this.store.get('clusterAuto') || {}).on ? this.store.get('clusterAutoCells') || {} : {}), ...(this.store.get('clusterGrid') || {}) };
    let clusterBlocks = [];
    if (Object.keys(clusterState).length) {
      // your choices in the Cluster jewels table look like your Tier designer design (top: Tier 1, good: Tier 2)
      let looks = {};
      try { const dl = require('./designer').clusterLooks((k) => this.store.get(k)); looks = Object.fromEntries(cluster.SIZES.map((z) => [z.id, { ...dl }])); } catch { looks = {}; }
      // the basic look: FilterBlade's own cluster jewel look for that size
      if (Object.values(clusterState).includes('basic')) {
        try {
          const bl = cluster.basicLooks(tierView(baseText, patch).types.find((t) => t.type === 'jewels->cluster'));
          for (const z of cluster.SIZES) if (bl[z.id]) looks[z.id] = { ...(looks[z.id] || {}), basic: bl[z.id] };
        } catch { /* default look */ }
      }
      clusterBlocks = cluster.clusterRules(clusterState, looks);
    }
    // Talismans: your own tiers for the beast talisman bases
    let talismanBlocks = [];
    if (Object.keys(this.store.get('talismans') || {}).length || this.store.get('talismanRest')) {
      try {
        const tal = require('../talismans');
        const dl = require('./designer').clusterLooks((k) => this.store.get(k));
        talismanBlocks = tal.talismanRules(this.store.get('talismans') || {}, { rest: !!this.store.get('talismanRest'), all: tal.talismanBases(baseText), looks: dl });
      } catch (e) { this.log?.('talismans', e.message); }
    }
    // cluster jewel choices first: they're the most specific (enchantment + passives + item level)
    // base ranks come before base visibility: they're the finer choice (per kind of drop)
    const campaign = [...campaignHideRules(this.store.get('campaignHide') || {}), ...mapHideRules(this.store.get('mapHide') || {}), ...collectedRules(this.store.get('collectedHideBases') || [])];
    const afterTiers = ranked.filter((r) => r.afterItemTiers).map((r) => cleanRule(r, fix)).filter(Boolean);
    const overrides = [...clusterBlocks, ...talismanBlocks, ...myBases, ...this.overrides(), ...campaign, ...hidden, ...unid, ...ranked.filter((r) => !r.afterItemTiers), ...matrix].map((r) => cleanRule(r, fix)).filter(Boolean);
    this.lastDropped = [...check.dropped].filter((v) => !forced.has(v));
    // logged when the list changes, not on every write (the same names came back each hour)
    const droppedKey = this.lastDropped.join('\u0001');
    if (this.lastDropped.length && droppedKey !== this.lastDroppedLogged) this.log('left out unknown item names', this.lastDropped.join(', '));
    this.lastDroppedLogged = droppedKey;
    let out = finalCheck(insertAfterItemTiers(buildHelperFilter({ baseText: text, overrides, economy: eco, header: { baseName: onlineFilterName(base) || path.basename(base) } }), afterTiers), fix, this.log);
    // Tier designer → Text size: bigger or smaller for everything, or one category, on top of the theme
    out = voicesTop(out);
    out = idModsFirst(out);
    out = showMissingUniques(out, this.store.get('collectMissingBases') || []);
    if ((this.store.get('rareStyle') || 'yellow') === 'yellow') out = magicBlue(out);
    const sizes = this.store.get('sizeAdjust');
    if (sizes && Object.values(sizes).some((v) => Number(v))) out = adjustSizes(out, sizes);
    const target = helperPathFor(base);
    const tmp = target + '.tmp';
    fs.writeFileSync(tmp, out, 'utf8');
    fs.renameSync(tmp, target);
    this.copySounds(path.dirname(target), [...overrides, ...eco, ...Object.values(patch.styles || {}).map((style) => ({ style }))]);
    this.store.set('lastWrite', { at: Date.now(), target, leftOut: this.lastDropped.slice(0, 50) });
    return target;
  }

  /**
   * Path of Exile 2: your tier moves, looks and actions, the strictness, your own rules and My bases, on a fresh
   * copy of the filter. None of the PoE1-only parts (base ranks, cluster jewels, talismans, campaign hiding…):
   * their item names are PoE1's, and the game refuses a filter with names it doesn't know.
   */
  writeNow2() {
    const base = this.basePath();
    const patch0 = this.store.get('tierPatch') || {};
    const baseText = this.readBase();
    // the game's own base list counts as known: Base ranks name bases the filter never names
    const check = nameChecker(baseText, [...this.verifiedNames2 || [], ...require('../poe2/bases2.json').bases.map((b) => b[0])]);
    const forced = new Set(this.store.get('forcedNames') || []);
    const fix = (v) => (forced.has(v) ? v : check.fix(v));
    const moves = {};
    for (const [k, to] of Object.entries(patch0.moves || {})) {
      const [type, b] = k.split('\t');
      const ok = fix(b);
      if (ok) moves[`${type}\t${ok}`] = to;
    }
    const patch = withStrictness(baseText, { ...patch0, moves }, levelFor(this.store.get('strictness'), baseText, base));
    let text = applyTierPatch(baseText, patch);
    if (this.store.get('showAllCurrency')) text = showAllCurrency(text, new Set(Object.entries(patch.actions || {}).filter(([, a]) => a === 'Hide').map(([k]) => k)));
    if (text.startsWith('#Online Item Filter')) text = text.replace(/^(#(Online Item Filter|[a-zA-Z]+:[^\n]*)\r?\n)+/, '');
    // Base ranks by rarity: your lowest rank per kind of drop, and the item tier rules per rank
    const unid2 = this.store.get('rankUnidTier2');
    if (unid2) text = R2.unidTiers2(text, unid2);
    const kinds2 = this.store.get('rankKinds2') || {};
    let rank2 = { top: [], shows: { normalMagic: [], rare: [] }, afterTiers: [] };
    if (Object.keys(kinds2).length) {
      const types = tierView(text, {}).types;
      const filterLook = R2.looksOf2(types);
      const ownLooks = this.store.get('rankLooks2') || {}; // { 'Rare:A': style }: your look for a rank and rarity, else the filter's
      rank2 = R2.rankRules2(R2.ranksOf2(text, require('../poe2/bases2.json').bases, types), (part, rarity, hi, rank) => ownLooks[`${rarity}:${rank}`] || filterLook(part, rarity, hi, rank),
        { kinds: kinds2, ilvls: this.store.get('rankIlvl2') || {}, hiIlvl: this.store.get('rankHiIlvl2') || 82, unidTiers: unid2, protect: R2.protectedOf2(types) });
    }
    const clean = (list) => list.map((r) => cleanRule(r, fix)).filter(Boolean);
    const topShows = []; // when the filter has no hide layer to put them before
    for (const [key, re] of [['normalMagic', /\$type->hidelayer\s+\$tier->normalmagicendgame\b/], ['rare', /\$type->hidelayer\s+\$tier->raresendgame\b/]]) {
      const at = R2.insertBefore(text, re, clean(rank2.shows[key]));
      if (at === false) topShows.push(...rank2.shows[key]); else text = at;
    }
    const myBases = (this.store.get('myBases') || []).filter((e) => e.enabled !== false && e.base).map((e) => myBaseRule(e, this.store.get('myBasesStyle') || MY_BASES_STYLE));
    const hidden = hiddenBaseRules(baseText, patch, {});
    const collected = collectedRules(this.store.get('collectedHideBases') || [], { poe2: true });
    // Base prices (Normal items): the tiers shown for normal and rare items, and a hide for the rest in maps; above the
    // Base ranks rules but under your own rules and hides. Special, chancing and valuable bases are never hidden.
    const price2 = require('../poe2/base-prices2').priceRules2(require('../poe2/bases2.json').bases, require('../poe2/base-prices2.json'),
      { moves: this.store.get('priceMoves2') || {}, looks: this.store.get('priceLooks2') || {}, show: this.store.get('basePrices2Show'), hide: this.store.get('basePrices2Hide'),
        protect: R2.protectedOf2(tierView(text, {}).types) });
    const overrides = clean([...myBases, ...this.overrides(), ...collected, ...hidden, ...price2, ...rank2.top, ...topShows]);
    this.lastDropped = [...check.dropped].filter((v) => !forced.has(v));
    const droppedKey = this.lastDropped.join('\u0001');
    if (this.lastDropped.length && droppedKey !== this.lastDroppedLogged) this.log('left out unknown item names', this.lastDropped.join(', '));
    this.lastDroppedLogged = droppedKey;
    let out = finalCheck(insertAfterItemTiers(buildHelperFilter({ baseText: text, overrides, economy: [], header: { baseName: onlineFilterName(base) || path.basename(base) } }), clean(rank2.afterTiers)), fix, this.log);
    out = showMissingUniques(out, this.store.get('collectMissingBases') || []);
    const sizes = this.store.get('sizeAdjust');
    if (sizes && Object.values(sizes).some((v) => Number(v))) out = adjustSizes(out, sizes);
    const target = helperPathFor(base);
    const tmp = target + '.tmp';
    fs.writeFileSync(tmp, out, 'utf8');
    fs.renameSync(tmp, target);
    this.copySounds(path.dirname(target), [...overrides, ...Object.values(patch.styles || {}).map((style) => ({ style }))]);
    this.store.set('lastWrite', { at: Date.now(), target, leftOut: this.lastDropped.slice(0, 50) });
    return target;
  }

  /** Copy the app's tink files the rules use into "<filter folder>/poehelper-sounds/". */
  copySounds(filterDir, rules) {
    if (!this.soundsDir) return;
    const used = new Set(rules.filter((r) => r.enabled !== false).map((r) => r.style?.customSound).filter((s) => s && s.startsWith(SOUND_SUBDIR + '/')));
    if (!used.size) return;
    const dest = path.join(filterDir, SOUND_SUBDIR);
    fs.mkdirSync(dest, { recursive: true });
    for (const rel of used) {
      const file = path.basename(rel);
      const src = /^my-/.test(file) && this.userSoundsDir ? path.join(this.userSoundsDir, file) : path.join(this.soundsDir, file);
      const dst = path.join(dest, file);
      try {
        if (!fs.existsSync(dst) || fs.statSync(dst).size !== fs.statSync(src).size) fs.copyFileSync(src, dst);
      } catch (e) {
        this.log('sound copy failed', file, e.message);
      }
    }
  }

  parsedBase() {
    return parse(this.readBase());
  }

  /** Parsed helper output if it exists, else the base. Used by the explainer. */
  /** The text of the filter the game reads (your helper version, else the FilterBlade file). */
  activeText() {
    const base = this.basePath();
    if (!base) return null;
    const helper = helperPathFor(base);
    return fs.readFileSync(fs.existsSync(helper) ? helper : base, 'utf8');
  }

  parsedActive() {
    const text = this.activeText();
    return text == null ? null : parse(text);
  }

  /** Rebuild the helper filter whenever the base file changes (e.g. FilterBlade re-download). */
  /**
   * Rebuild the "(helper)" copy when your filter changes. The folder is watched rather than the
   * file, because the game replaces synced filters (sometimes under a new file name).
   */
  watch(onRebuilt) {
    this.unwatch();
    const base = this.basePath();
    if (!base) return;
    const dir = path.dirname(base);
    let t = null;
    let lastMtime = (() => { try { return fs.statSync(base).mtimeMs; } catch { return 0; } })();
    try {
      this.watcher = fs.watch(dir, () => {
        clearTimeout(t);
        t = setTimeout(() => {
          const now = this.basePath(); // may switch to the new file of the same filter
          if (!now) return;
          let m = 0;
          try { m = fs.statSync(now).mtimeMs; } catch { return; }
          if (m === lastMtime && now === base) return; // something else in the folder changed
          lastMtime = m;
          try { onRebuilt?.(this.write()); } catch (e) { this.log('rebuild failed', e.message); }
          if (now !== base) this.watch(onRebuilt);
        }, 1500);
      });
    } catch (e) { this.log('watch failed', e.message); }
  }

  unwatch() {
    this.watcher?.close();
    this.watcher = null;
  }
}

module.exports = { idModsFirst, voicesTop, showMissingUniques, magicBlue, insertAfterItemTiers, adjustSizes, collectedRules, unidTierRarities, rankStrandTiers, fragmentsAsCurrency, mapHideRules, fixedLookOf, categoryIconShapes, iconShapeOf, colourLifeforce, rankFatedTiers, rankUnidTiers, rankGroupOf, RANKED_NAMES, rareTierMoves, unidTierRules, disableUnidTiers, UNID_TIERS, showAllCurrency, campaignHideRules, CAMPAIGN_CLASSES, matrixRules, MATRIX_NAMES, RANKED_NAMES, NOT_RANKED_GROUPS, FRACTURED_STYLE, FRACTURED_TOP_STYLE, hiddenBaseRules, rankRules, RANKS, RANK_LOOKS, RANK_KINDS, myBaseRule, MY_BASES_STYLE, nameChecker, cleanRule, nameKey, onlineFilterName, FilterManager, buildHelperFilter, economyRules, quickRule, detectFilterDir, candidateFilterDirs, listFilters, helperPathFor, TIER_STYLES, TIER_LOOKS, DEFAULT_TIER_SOUNDS, SOUNDS, SOUND_SUBDIR, soundStyle, soundChoiceOf, MARK };
