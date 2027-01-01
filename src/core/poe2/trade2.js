'use strict';
/* Path of Exile 2 price check: reads a copied PoE2 item, matches its mods to the trade site's stat list
   (GET /api/trade2/data/stats) and builds the trade search (POST /api/trade2/search/poe2/{league}).
   The rows it returns have the same shape as the PoE1 trade panel's, so the same panel draws them.
   How the search starts (which mods are ticked, totals, a stat listed twice searched as "any of them") follows
   Exiled Exchange 2 and Sidekick (both MIT), written here from scratch. */

const { parseItem } = require('../item-parser');
const { emptyAffix } = require('../price-filters');

// item class (as the game copies it) -> the trade site's category
const CATEGORY = {
  Amulets: 'accessory.amulet', Rings: 'accessory.ring', Belts: 'accessory.belt',
  'Body Armours': 'armour.chest', Boots: 'armour.boots', Gloves: 'armour.gloves', Helmets: 'armour.helmet',
  Shields: 'armour.shield', Bucklers: 'armour.buckler', Foci: 'armour.focus', Quivers: 'armour.quiver',
  Bows: 'weapon.bow', Crossbows: 'weapon.crossbow', Traps: 'weapon.trap', Wands: 'weapon.wand', Staves: 'weapon.staff', Quarterstaves: 'weapon.warstaff',
  Sceptres: 'weapon.sceptre', Spears: 'weapon.spear', Flails: 'weapon.flail', Talismans: 'weapon.talisman', Claws: 'weapon.claw',
  Daggers: 'weapon.dagger', 'One Hand Axes': 'weapon.oneaxe', 'One Hand Maces': 'weapon.onemace', 'One Hand Swords': 'weapon.onesword',
  'Two Hand Axes': 'weapon.twoaxe', 'Two Hand Maces': 'weapon.twomace', 'Two Hand Swords': 'weapon.twosword', 'Fishing Rods': 'weapon.rod',
  Jewels: 'jewel', 'Life Flasks': 'flask.life', 'Mana Flasks': 'flask.mana', Charms: 'flask.charm', Relics: 'sanctum.relic',
  Waystones: 'map.waystone', Tablet: 'map.tablet', Tablets: 'map.tablet', 'Map Fragments': 'map.fragment', Logbooks: 'map.logbook', 'Expedition Logbooks': 'map.logbook',
  'Pinnacle Keys': 'map.bosskey', Breachstones: 'map.breachstone', 'Skill Gems': 'gem.activegem', 'Support Gems': 'gem.supportgem', 'Meta Gems': 'gem.metagem',
  Omen: 'currency.omen', Omens: 'currency.omen', 'Soul Cores': 'currency.soulcore', Runes: 'currency.rune', Idols: 'currency.idol', Augment: 'currency.socketable',
};
const WEAPON = /^weapon\./;
const ARMOUR = /^armour\.(chest|boots|gloves|helmet|shield|buckler|focus)$/;

// lines that describe the item, not mods
const NOT_A_MOD = /^(Creates (a|an) |Upgrades (a|an) |Place (this item|into)|Right click|Can only be (equipped|used)|Currently has \d|Lasts \d|Consumes \d|You cannot use this item|Used automatically|Travel to|Can be used|Shift click|Socket-bound|Bind |Unidentified|Corrupted|Mirrored|Sanctified|Twice Corrupted|Note:|Requires )/i;

const norm = (s) => String(s || '').toLowerCase().replace(/[’']/g, '\'').replace(/\s+/g, ' ').trim();

/** Read a PoE2 item copy. bases: the trade site's base names (for a magic item's base), optional. */
function parseItem2(text, { bases = null } = {}) {
  // the warning a character that can't use the item gets is not part of the item
  text = String(text || '').replace(/^You cannot use this item\. Its stats will be ignored\r?\n(--------\r?\n)?/m, '');
  const item = parseItem(text);
  if (!item) return null;
  item.game = 'poe2';
  // mods the game marks: runes and soul cores in sockets, desecrated mods
  // the skill the item grants ("Grants Skill: Level 14 Wolf Pack", its own section): searched as a skill stat
  const kinds = { rune: [], desecrated: [], skill: item.properties?.['Grants Skill'] ? [`Grants Skill: ${item.properties['Grants Skill']}`] : [] };
  for (const g of Object.keys(item.mods || {})) {
    const keep = [];
    const keepMeta = [];
    (item.mods[g] || []).forEach((line, i) => {
      const t = String(line).trim();
      if (/\s\(rune\)$/i.test(t)) { kinds.rune.push(t.replace(/\s\(rune\)$/i, '')); return; }
      if (/^Grants Skill: Level \d/i.test(t)) { kinds.skill.push(t); return; }
      if (/\s\(desecrated\)$/i.test(t)) { kinds.desecrated.push(t.replace(/\s\(desecrated\)$/i, '')); return; }
      if (g === 'explicit' && (NOT_A_MOD.test(t) || /[.!?"”]$/.test(t) || /^".*/.test(t) || /\(augmented\)/.test(t))) return;
      keep.push(line);
      keepMeta.push(item.modMeta?.[g]?.[i] || null);
    });
    item.mods[g] = keep;
    if (item.modMeta) item.modMeta[g] = keepMeta;
  }
  item.mods.rune = kinds.rune;
  item.mods.desecrated = [...kinds.desecrated];
  item.mods.skill = kinds.skill;
  // an advanced copy's "{ Desecrated Prefix Modifier … }": the lines under it are desecrated mods too
  const desecratedN = new Set();
  {
    let n = 0, inDes = false;
    for (const raw of String(text).split(/\r?\n/)) {
      const l = raw.trim();
      if (/^\{.*\}$/.test(l)) { if (/Modifier/.test(l)) { n++; inDes = /\bDesecrated\b/i.test(l); } continue; }
      if (l === '--------') inDes = false;
      if (inDes) desecratedN.add(n);
    }
  }
  if (desecratedN.size && item.modMeta?.explicit) {
    const stay = [], stayMeta = [];
    item.modMeta.desecrated = item.mods.desecrated.map(() => null);
    item.mods.explicit.forEach((l, i) => {
      const m = item.modMeta.explicit[i];
      if (m && desecratedN.has(m.n)) { item.mods.desecrated.push(l); item.modMeta.desecrated.push(m); } else { stay.push(l); stayMeta.push(m); }
    });
    item.mods.explicit = stay; item.modMeta.explicit = stayMeta;
  }
  // "Exceptional Hexed Blade": the trade site only knows the base name
  // (an unidentified unique's name line is its base too: "Exceptional Fine Belt" is a Fine Belt's uniques)
  const unidUnique = item.rarity === 'Unique' && /^Unidentified$/m.test(text);
  if ((item.rarity === 'Normal' || unidUnique) && /^Exceptional /.test(item.typeLine || '')) {
    item.typeLine = item.baseType = item.typeLine.slice('Exceptional '.length);
    if (unidUnique) item.name = item.typeLine;
  }
  // a magic item's base: the longest base name in its name ("Chalybeous Ashen Staff of the Augur" -> Ashen Staff)
  // the trade site's list, and our own bases2.json for new bases the list doesn't have yet
  if (item.rarity === 'Magic') {
    const tl = item.typeLine || '';
    const hit = [...(bases || []), ...require('./bases2.json').bases.map((b) => b[0])].filter((b) => tl.includes(b)).sort((a, b) => b.length - a.length)[0];
    if (hit) item.baseType = hit;
    item.baseKnown = !!(hit && bases?.includes(hit));
  }
  const props = item.properties || {};
  const num = (v) => { const m = /(-?\d+(?:\.\d+)?)/.exec(String(v ?? '')); return m ? Number(m[1]) : null; };
  // rune sockets ("Sockets: S S")
  const sockRaw = item.sockets?.raw || '';
  item.runeSockets = /^[S\s]+$/.test(sockRaw.trim()) && sockRaw.trim() ? sockRaw.trim().split(/\s+/).length : null;
  item.gemSockets = /^[GRBW\s]+$/.test(sockRaw.trim()) && sockRaw.trim() && /Gem/.test(item.rarity || '') ? sockRaw.trim().split(/\s+/).length : null;
  item.spirit = num(props.Spirit);
  item.waystoneTier = num(props['Waystone Tier']) ?? num(/\(Tier (\d+)\)/.exec(item.typeLine || '')?.[1]);
  item.areaLevel = num(props['Area Level']);
  item.gemLevel = /Gem/.test(item.rarity || '') ? (num(props.Level) ?? item.gemLevel) : null; // the parser reads "Level:" itself
  item.uncutLevel = num(/^Uncut .* \(Level (\d+)\)$/.exec(item.typeLine || '')?.[1]);
  item.flags = item.flags || {};
  if (/^Sanctified$/m.test(text)) item.flags.sanctified = true;
  if (/^Twice Corrupted$/m.test(text)) item.flags.twiceCorrupted = true;
  if (/^Unidentified$/m.test(text)) item.flags.unidentified = true;
  // waystones: "Waystone (Tier 15)" is listed as plain "Waystone (Tier 15)" on the trade site? No: the base is the
  // tier's own name; the tier goes in its own filter
  item.category = CATEGORY[item.itemClass] || null;
  return item;
}

// weapons: damage and DPS ("Elemental Damage: 20-31 (fire), 2-91 (lightning)")
function weaponDps2(item) {
  const p = item.properties || {};
  const avg = (s) => { let t = 0; for (const m of String(s || '').matchAll(/(\d+)-(\d+)/g)) t += (Number(m[1]) + Number(m[2])) / 2; return t; };
  const aps = Number(/([\d.]+)/.exec(p['Attacks per Second'] || '')?.[1]) || 0;
  if (!aps) return null;
  const phys = avg(p['Physical Damage']);
  const ele = avg(p['Elemental Damage']) + avg(p['Fire Damage']) + avg(p['Cold Damage']) + avg(p['Lightning Damage']);
  const chaos = avg(p['Chaos Damage']);
  const r = (x) => Math.round(x * 10) / 10;
  return { pdps: r(phys * aps), edps: r(ele * aps), cdps: r(chaos * aps), dps: r((phys + ele + chaos) * aps), aps };
}

// the most physical DPS the weapon can reach: 20% quality and an Iron Rune (18%) in every socket it can have.
// PoE2 weapon quality is its own multiplier: (base + flat) × (1 + increased%) × (1 + quality%).
const IRON_RUNE = 18;
let baseExtras;
function maxPhys2(item, pdps) {
  if (!pdps) return null;
  const incOf = (lines) => (lines || []).reduce((t, l) => t + (Number(/^(\d+)% increased Physical Damage$/i.exec(String(l).trim())?.[1]) || 0), 0);
  const m = item.mods || {};
  const inc = incOf([...(m.explicit || []), ...(m.crafted || []), ...(m.fractured || []), ...(m.desecrated || [])]);
  const runeNow = incOf(m.rune), q = item.quality || 0;
  const { sockets, qMax } = craftRoom(item);
  const now = (1 + (inc + runeNow) / 100) * (1 + q / 100);
  const best = (1 + (inc + sockets * IRON_RUNE) / 100) * (1 + qMax / 100);
  return { pdps: Math.floor(pdps / now * best), runes: sockets, quality: qMax };
}
// the most rune sockets and quality the item can have; a corrupted item keeps what it has
function craftRoom(item) {
  const q = item.quality || 0, corrupted = !!item.flags?.corrupted;
  // sockets: 2 on two-handed weapons and body armours, 1 on the rest, more on a few bases
  if (!baseExtras) baseExtras = new Map(require('./bases2.json').bases.map((b) => [b[0], { two: /TwoHandWeapons|BodyArmours/.test(b[4] || ''), lines: b[6] || [] }]));
  const b = baseExtras.get(item.baseType);
  const lines = (b?.lines || []).join('\n');
  let sockets = Number(/Has (\d+) Sockets/.exec(lines)?.[1]) || ((b ? b.two : /^(Two Hand|Bows|Crossbows|Quarterstaves|Staves|Traps|Body Armours)/.test(item.itemClass || '')) ? 2 : 1);
  if (/\+1 to maximum Sockets/.test(lines)) sockets++;
  sockets = corrupted ? item.runeSockets || 0 : Math.max(sockets, item.runeSockets || 0);
  return { sockets, qMax: corrupted ? q : Math.max(q, 20) };
}
// the same for armour, evasion or energy shield: on armour an Iron Rune gives 18% increased Armour, Evasion and Energy Shield
const DEF_WORD = { ar: 'armour', ev: 'evasion', es: 'energy shield' };
function maxDef2(item, key, value) {
  if (!value) return null;
  const incOf = (lines) => (lines || []).reduce((t, l) => {
    const x = /^(\d+)% increased (Armour|Evasion Rating|Energy Shield|Armour and Evasion|Armour and Energy Shield|Evasion and Energy Shield|Armour, Evasion and Energy Shield)$/i.exec(String(l).trim());
    return t + (x && x[2].toLowerCase().includes(DEF_WORD[key]) ? Number(x[1]) : 0);
  }, 0);
  const m = item.mods || {};
  const inc = incOf([...(m.explicit || []), ...(m.crafted || []), ...(m.fractured || []), ...(m.desecrated || [])]);
  const runeNow = incOf(m.rune), q = item.quality || 0;
  const { sockets, qMax } = craftRoom(item);
  const now = (1 + (inc + runeNow) / 100) * (1 + q / 100);
  const best = (1 + (inc + sockets * IRON_RUNE) / 100) * (1 + qMax / 100);
  return { value: Math.floor(value / now * best), runes: sockets, quality: qMax };
}

// ---------- stats ----------
// a mod line as a template: numbers become "#", the numbers kept ("+42% to Fire Resistance" -> "#% to fire resistance", [42])
function templateOf(line) {
  const values = [];
  const t = String(line).replace(/[+]?(-?\d+(?:\.\d+)?)/g, (m, n) => { values.push(Number(n)); return '#'; });
  return { t: norm(t), values };
}
const SWAPS = [['reduced', 'increased'], ['less', 'more'], ['increased', 'reduced'], ['more', 'less'], ['slower', 'faster']];

// "Has 2 Charm Slots" and "Has # Charm Slot": both kept without a plural s
const one = (t) => t.replace(/\b(\w{3,}?)(?:ies)\b/g, '$1y').replace(/\b(\w{3,}?[^s])s\b/g, '$1');
// the last try: numbers, "a" and "an" left out ("Expeditions contain 2 buried Strongboxes" is trade's "… contain 1 buried Strongbox",
// "The first 2 unearthed Runic Monsters will be Rare Monsters" its "The first unearthed Runic Monster will be a Rare Monster")
const loose = (t) => '~' + one(t.replace(/[+-]?\d+(?:\.\d+)?/g, '#')).replace(/\b(\w+x)e\b/g, '$1').split(' ').filter((w) => !['#', 'a', 'an'].includes(w)).join(' ');

// a stat only for one kind of item: "Recover #% of maximum Mana on Kill (Jewel)" next to the plain one
const SCOPE = /\s*\((jewel|charm|flask|tablets|weapons|armour)\)\s*$/i;
const SCOPE_FITS = { jewel: (c) => /^jewel/.test(c), charm: (c) => c === 'flask.charm', flask: (c) => /^flask\.(life|mana)$/.test(c), tablets: (c) => c === 'map.tablet', weapons: (c) => WEAPON.test(c), armour: (c) => ARMOUR.test(c) };
/** true: the stat is for this kind of item; false: for another kind; null: for any item */
function scopeFits(text, category) {
  const m = SCOPE.exec(String(text));
  return m ? SCOPE_FITS[m[1].toLowerCase()](String(category || '')) : null;
}

/** stats (the trade site's list) -> { group -> Map(template -> [entries]) } */
function indexStats(stats) {
  const idx = {};
  for (const g of stats?.result || []) {
    for (const e of g.entries || []) {
      const group = String(e.id).split('.')[0];
      // a tablet's implicit: the item has "N uses remaining" on a line of its own (searched as a total)
      const plain = norm(String(e.text).replace(/\s*\n# uses? remaining$/i, '').replace(/\s*\((local|global)\)\s*$/i, '').replace(/ in Map \(Gold Piles\)$/i, ' in Map').replace(SCOPE, '').replace(/[+]#/g, '#'));
      (idx[group] ||= new Map());
      // "spawn an additional Rare Monster" on trade, "spawn 2 additional Rare Monsters" on the item
      const more = plain.replace(/\ban additional\b/, '# additional');
      // a stat of two fixed lines is two lines on the item ("Can only be applied to Precursor Tower Maps" / "Completing the Tower…")
      const lines = /\n/.test(e.text) && !/#/.test(e.text) ? String(e.text).split('\n').map(norm) : [];
      for (const key of new Set([plain, one(plain), one(more), loose(plain), ...lines])) {
        const list = idx[group].get(key) || [];
        if (!list.includes(e)) list.push(e);
        idx[group].set(key, list);
      }
    }
  }
  return idx;
}

/** The trade stat(s) for a mod line in a group, with its value: { ids, statText, value, negate } or null */
function matchLine(idx, group, line, category = '') {
  const map = idx[group] || idx.explicit;
  if (!map) return null;
  const { t, values } = templateOf(line);
  const get = (tt) => map.get(tt) || map.get(one(tt));
  let hit = get(t), neg = false;
  if (!hit) for (const [a, b] of SWAPS) { const tt = t.replace(new RegExp(`\\b${a}\\b`), b); if (tt !== t && get(tt)) { hit = get(tt); neg = true; break; } }
  // a line with no number ("Cannot be Stunned") or a fixed number in the stat ("1 Added Passive Skill…")
  if (!hit) hit = get(norm(line));
  let at = null; // a loose match: the item's numbers where the stat has "#"
  if (!hit && map.get(loose(t))) {
    const nums = (s) => String(s).match(/#|[+-]?\d+(?:\.\d+)?/g) || [];
    const own = nums(line).map(Number);
    // "per 10 Dexterity" is not "per 20 Dexterity": the stats whose fixed numbers are the item's, if any
    const fixed = (e) => nums(e.text).filter((x) => x !== '#').map(Number);
    const same = map.get(loose(t)).filter((e) => fixed(e).every((x) => own.includes(x)));
    hit = same.length ? same : map.get(loose(t));
    const st = nums(hit[0].text);
    if (st.length === own.length && st.includes('#')) at = own[st.indexOf('#')];
  }
  if (!hit) return null;
  // the stat for this kind of item if the site has one, else the plain one
  const fit = hit.filter((e) => scopeFits(e.text, category) === true);
  const any = hit.filter((e) => scopeFits(e.text, category) === null);
  hit = fit.length ? fit : any.length ? any : hit;
  const value = at != null ? at : values.length ? (values.length >= 2 && /adds # to #/.test(t) ? (values[0] + values[1]) / 2 : values[0]) : null;
  return { ids: [...new Set(hit.map((e) => e.id))], statText: hit[0].text, value: value == null ? null : (neg ? -value : value), negate: neg };
}

// ---------- totals (pseudo) ----------
const RES = { fire: 'pseudo.pseudo_total_fire_resistance', cold: 'pseudo.pseudo_total_cold_resistance', lightning: 'pseudo.pseudo_total_lightning_resistance', chaos: 'pseudo.pseudo_total_chaos_resistance' };
function resistParts(line) {
  const m = /^[+]?(-?\d+)% to (.+?) Resistances?$/i.exec(String(line).trim());
  if (!m) return null;
  const v = Number(m[1]);
  const what = m[2].toLowerCase();
  if (/^all elemental$/.test(what)) return { fire: v, cold: v, lightning: v };
  if (/^maximum/.test(what)) return null;
  const out = {};
  for (const k of ['fire', 'cold', 'lightning', 'chaos']) if (new RegExp(`\\b${k}\\b`).test(what)) out[k] = v;
  return Object.keys(out).length ? out : null;
}

/**
 * The search the popup starts with: every mod as a row (tick, min, max) at the item's own value, totals, and the item's
 * properties. A normal item is searched as a crafting base: the same base and item level.
 */
function prepareSearch2(stats, item) {
  const r = searchAt(stats, item);
  const gear = !!item.category && (WEAPON.test(item.category) || /^armour|^accessory|^jewel|^flask/.test(item.category));
  if (!gear || item.rarity !== 'Normal') return r;
  for (const m of r.mods) { m.enabled = !m.unmatched && (m.bound || (m.group === 'fractured' && !m.fracOnly) || /^pseudo\.pseudo_number_of_empty_/.test(m.id || '')); if (m.enabled) m.hidden = false; }
  const { props } = r;
  if (props.base) props.base.on = true;
  if (props.ilvl) props.ilvl.on = true;
  if (props.quality) props.quality.on = (item.quality || 0) > 20;
  if (props.dps) { props.dps.on = false; for (const k of Object.values(props.dps.kinds)) k.on = false; }
  for (const d of props.defence || []) d.on = false;
  return r;
}

let rareStats = null;
let boundStats = null;
/** A stat line as a template to compare game and trade texts: "[Chaos|chaos] Damage", "+(10-19)", "(Local)" left out */
function statKey(text) {
  return String(text).replace(/\[[^\]|]*\|([^\]]*)\]/g, '$1').replace(/\[([^\]]*)\]/g, '$1').replace(/\s*\(local\)$/i, '')
    .replace(/[+-]?(\(-?[\d.]+--?[\d.]+\)|-?\d+(\.\d+)?|#)/g, '#').toLowerCase().trim();
}

function searchAt(stats, item) {
  const idx = indexStats(stats);
  const unique = item.rarity === 'Unique';
  const gear = !!item.category && (WEAPON.test(item.category) || /^armour|^accessory|^jewel|^flask/.test(item.category));
  const weapon = WEAPON.test(item.category || '');
  const armour = ARMOUR.test(item.category || '');
  // whole numbers stay whole ("+3 to Level of…" starts at 2, not 2.7)
  const cut = (v) => Math.round(v * 100) / 100; // the item's own value
  const minOf = (v) => (v == null || v < 0 ? null : cut(v));
  const maxOf = (v) => (v == null || v >= 0 ? null : cut(v));
  const rows = [];
  const GROUPS = [['enchant', 'enchant'], ['implicit', 'implicit'], ['rune', 'rune'], ['fractured', 'fractured'], ['explicit', 'explicit'], ['desecrated', 'desecrated'], ['crafted', 'crafted'], ['skill', 'skill']];
  for (const [kind, group] of GROUPS) {
    (item.mods?.[kind] || []).forEach((line, i) => {
      const meta = item.modMeta?.[kind]?.[i] || null;
      // a waystone's and a tablet's mods are its explicit mods; sanctum relics list theirs as "sanctum"
      const own = matchLine(idx, group, line, item.category);
      // a fractured mod is searched as the plain mod (the trade site's explicit stat counts both), and as fractured only
      // when you switch its row to that (fracOnly); one the site only knows as fractured is left for you to tick
      const frac = group === 'fractured' && own?.ids.every((id) => id.startsWith('fractured.')) ? own.ids : null;
      const any = group === 'fractured' ? matchLine(idx, 'explicit', line, item.category) : null;
      const hit = any || own || (item.category === 'sanctum.relic' ? matchLine(idx, 'sanctum', line) : null);
      if (!hit) { rows.push({ id: null, ids: [], text: line, type: group, group, enabled: false, unmatched: true, meta }); return; }
      rows.push({ id: hit.ids[0], ids: hit.ids, text: line, statText: hit.statText, value: hit.value, display: hit.value, negate: hit.negate, min: minOf(hit.value), max: maxOf(hit.value), type: group, group, enabled: false, meta, ...(frac ? (any ? { fracIds: frac, fracOnly: false } : { fracOnly: true }) : {}) });
    });
  }
  // the second line of a two-line stat is the same search
  // (its first line can be shared by a few stats: the second line says which)
  for (let i = rows.length - 1; i > 0; i--) if (rows[i].id && (rows[i - 1].ids || []).includes(rows[i].id) && /\n/.test(rows[i].statText || '')) { rows[i - 1] = { ...rows[i], text: `${rows[i - 1].text} / ${rows[i].text}` }; rows.splice(i, 1); }
  // desecrated mods are prefixes and suffixes like the rest: listed with them, marked, and searched as any such mod
  // ("+80 to maximum Life" finds every life roll, not only desecrated ones)
  for (const r of rows) if (r.group === 'desecrated') {
    const hit = r.unmatched ? null : matchLine(idx, 'explicit', r.text, item.category);
    if (hit) Object.assign(r, { id: hit.ids[0], ids: hit.ids, statText: hit.statText });
    r.group = 'explicit'; r.desecrated = true; r.text = `${r.text} (desecrated)`;
  }
  // a tablet's uses left
  for (const r of rows) if (r.unmatched && /^(\d+) uses? remaining$/i.test(r.text)) {
    const v = Number(/^(\d+)/.exec(r.text)[1]);
    Object.assign(r, { id: 'pseudo.pseudo_number_of_uses_remaining', ids: ['pseudo.pseudo_number_of_uses_remaining'], statText: '# uses remaining (Tablets)', value: v, display: v, min: v, max: null, unmatched: false, group: 'pseudo' });
  }
  // what to tick: a rare's or magic item's own mods (not runes, not its enchants); a unique is found by its name
  for (const r of rows) {
    if (r.unmatched) continue;
    // uniques are found by name; a waystone by its tier (its mods are what makes it harder, not what sells it)
    if (unique || item.category === 'map.waystone') { r.enabled = false; continue; }
    // (a unique's rolls that vary are ticked below)
    // (attribute requirements and light radius don't set a price)
    if (r.fracOnly) continue;
    if (['explicit', 'fractured', 'desecrated'].includes(r.group) && !/attribute requirements|light radius|^# to accuracy rating$/i.test(r.statText || '')) r.enabled = true;
    if (r.group === 'implicit' && !gear) r.enabled = true;
    // a granted skill (a minion amulet's Wolf Pack) makes the item, unless a mod already names it ("Grants Skill: Purity of Ice")
    if (r.group === 'skill' && !rows.some((o) => o.group !== 'skill' && /^Grants Skill: /.test(o.text))) r.enabled = true;
    // enchantments on gear (corruption enchants, anoints) start ticked, as on PoE1
    if (r.group === 'enchant' && gear && !/^flask/.test(item.category || '')) r.enabled = true;
  }
  // a unique's rolls that vary set its price (as on PoE1): up to 3 ticked; a perfect roll at its value,
  // the lowest roll there is left unticked (it narrows nothing)
  if (unique) {
    const rolled = rows.filter((r) => !r.unmatched && r.group === 'explicit' && (r.meta?.rolls || []).some((x) => x.min !== x.max));
    // a stat no rare can roll is always ticked; the rest fill up to 3, the best rolls (by place in their range) first
    if (!rareStats) rareStats = new Set(require('./rare-stats2.json'));
    const only = rolled.filter((r) => !rareStats.has(statKey(r.statText || '')));
    const place = (r) => { const x = r.meta.rolls[0]; const p = (x.value - x.min) / (x.max - x.min); return r.negate ? 1 - p : p; };
    const rest = rolled.filter((r) => !only.includes(r)).sort((a, b) => place(b) - place(a)).slice(0, Math.max(0, 3 - only.length));
    for (const r of [...only, ...rest]) {
      const x = r.meta.rolls[0];
      const best = r.negate ? x.value <= Math.min(x.min, x.max) : x.value >= Math.max(x.min, x.max);
      const worst = r.negate ? x.value >= Math.max(x.min, x.max) : x.value <= Math.min(x.min, x.max);
      r.enabled = !worst;
      if (best && r.min != null) r.min = r.display;
    }
  }
  // a tablet: its uses left always count; a unique tablet's own mods are what it is (they rarely show a range)
  if (item.category === 'map.tablet') for (const r of rows) {
    if (r.id === 'pseudo.pseudo_number_of_uses_remaining' || (unique && !r.unmatched && r.group === 'explicit')) r.enabled = true;
  }
  // any other tablet: only the mods rated Good on the Tablet mods page; with none of those, its OK ones (never the bad)
  if (item.category === 'map.tablet') {
    const { rateLine } = require('./tablet-regex2');
    // each mod's rating is its badge in the popup (S, A or B, as on that page), in place of the game's own mod tier
    for (const r of rows) if (['explicit', 'fractured'].includes(r.group)) r.rating = rateLine(r.text.replace(/ \(desecrated\)$/, ''), /Temple Tablet/.test(item.baseType || item.typeLine || ''));
    const own = unique ? [] : rows.filter((r) => r.enabled && ['explicit', 'fractured'].includes(r.group));
    const best = own.some((r) => r.rating === 'good') ? 'good' : 'ok';
    for (const r of own) r.enabled = (r.rating || 'ok') === best;
  }
  // totals: resistances and life, as Exiled Exchange 2 does; the lines that make them are then left unticked
  const pseudo = [];
  if (!unique) {
    const res = { fire: 0, cold: 0, lightning: 0, chaos: 0 };
    const resRows = [];
    let life = 0; const lifeRows = [];
    let mana = 0; const manaRows = [];
    for (const r of rows) {
      if (r.unmatched || !['explicit', 'implicit', 'fractured', 'desecrated', 'rune', 'crafted', 'enchant'].includes(r.group)) continue;
      const rp = resistParts(r.text);
      if (rp) { for (const k of Object.keys(rp)) res[k] += rp[k]; resRows.push(r); continue; }
      const lm = /^[+]?(\d+) to maximum (Life|Mana)$/i.exec(r.text.trim());
      if (lm && !(armour && /Local/i.test(r.statText || ''))) { if (/life/i.test(lm[2])) { life += Number(lm[1]); lifeRows.push(r); } else { mana += Number(lm[1]); manaRows.push(r); } }
    }
    const ele = res.fire + res.cold + res.lightning;
    const total = (id, text, v, from, on) => {
      if (!stats || !v) return;
      pseudo.push({ id, ids: [id], text, statText: text.replace(/[+]?\d+/, '#'), value: v, display: v, min: minOf(v), max: null, type: 'pseudo', group: 'pseudo', enabled: on, sources: from });
      if (on) for (const r of from) r.enabled = false;
    };
    if (resRows.length >= 2 || (resRows.length && gear)) {
      total('pseudo.pseudo_total_elemental_resistance', `+${ele}% total Elemental Resistance`, ele, resRows.filter((r) => !/chaos/i.test(r.text) || /fire|cold|lightning/i.test(r.text)), ele > 0);
      // one chaos line is searched as itself; a total only when lines add up
      const chaosRows = resRows.filter((r) => /chaos/i.test(r.text));
      if (chaosRows.length >= 2) total(RES.chaos, `+${res.chaos}% total to Chaos Resistance`, res.chaos, chaosRows, true);
    }
    // attributes: each one's total and all of them together ("+10 to Intelligence" + "+6 to Dexterity" = 16)
    const attr = { strength: 0, dexterity: 0, intelligence: 0 };
    const attrRows = [];
    for (const r of rows) {
      if (r.unmatched || !['explicit', 'implicit', 'fractured', 'desecrated', 'rune', 'crafted', 'enchant'].includes(r.group)) continue;
      const m = /^[+]?(\d+) to (all Attributes|Strength|Dexterity|Intelligence)(?: and (Strength|Dexterity|Intelligence))?$/i.exec(r.text.trim());
      if (!m) continue;
      const names = /^all/i.test(m[2]) ? Object.keys(attr) : [m[2], m[3]].filter(Boolean).map((x) => x.toLowerCase());
      for (const k of names) attr[k] += Number(m[1]);
      attrRows.push(r);
    }
    if (attrRows.length) {
      for (const k of Object.keys(attr)) if (attr[k]) total(`pseudo.pseudo_total_${k}`, `+${attr[k]} total to ${k[0].toUpperCase() + k.slice(1)}`, attr[k], attrRows, false);
      const all = attr.strength + attr.dexterity + attr.intelligence;
      if (Object.values(attr).filter(Boolean).length > 1) total('pseudo.pseudo_total_attributes', `+${all} total to Attributes`, all, attrRows, false);
    }
    if (lifeRows.length) total('pseudo.pseudo_total_life', `+${life} total maximum Life`, life, lifeRows, true);
    if (manaRows.length > 1) total('pseudo.pseudo_total_mana', `+${mana} total maximum Mana`, mana, manaRows, true);
    // item rarity rolls as a prefix and as a suffix: the trade site's explicit stat is the two added up (fractured or not).
    // The implicit is a stat of its own there, ticked along with them
    const isRarity = (r) => !r.unmatched && /^\d+% increased Rarity of Items found( \(desecrated\))?$/i.test(r.text.trim());
    const rarity = rows.filter((r) => isRarity(r) && ['explicit', 'fractured'].includes(r.group));
    if (rarity.length) for (const r of rows) if (r.group === 'implicit' && isRarity(r)) r.enabled = true;
    const rarityId = rarity.find((r) => !r.fracOnly)?.id;
    if (rarity.length > 1 && rarityId) {
      const v = rarity.reduce((n, r) => n + r.value, 0);
      total(rarityId, `${v}% increased Rarity of Items found (prefix + suffix)`, v, rarity, true);
    }
    // energy shield (global only: an armour's own ES is its defence filter) and movement speed, as Exiled Exchange 2 does
    for (const [id, re, text] of [
      ['pseudo.pseudo_total_energy_shield', /^[+]?(\d+) to maximum Energy Shield$/i, (v) => `+${v} total maximum Energy Shield`],
      ['pseudo.pseudo_increased_energy_shield', /^(\d+)% increased maximum Energy Shield$/i, (v) => `${v}% total increased maximum Energy Shield`],
      ['pseudo.pseudo_increased_movement_speed', /^(\d+)% increased Movement Speed$/i, (v) => `${v}% increased Movement Speed`],
    ]) {
      let v = 0; const from = [];
      for (const r of rows) {
        if (r.unmatched || !['explicit', 'implicit', 'fractured', 'desecrated', 'rune', 'crafted', 'enchant'].includes(r.group) || (armour && /Local/i.test(r.statText || ''))) continue;
        const m = re.exec(r.text.trim());
        if (m) { v += Number(m[1]); from.push(r); }
      }
      if (from.length) total(id, text(v), v, from, true);
    }
  }
  // open prefixes and suffixes: searchable as "at least this many empty" (unticked to start), as on PoE1.
  // desecrated mods take a slot too; one not yet revealed has no side, so then nothing is counted
  const des = item.modMeta?.desecrated || [];
  const open = item.category === 'map.waystone' || des.some((m) => !m) ? null : emptyAffix({ ...item, modMeta: { ...item.modMeta, explicit: [...(item.modMeta?.explicit || []), ...des] } });
  for (const side of ['prefix', 'suffix']) {
    const n = open?.[side];
    if (!n) continue;
    const id = `pseudo.pseudo_number_of_empty_${side}_mods`;
    pseudo.push({ id, ids: [id], text: n === 1 ? `Has an open ${side}` : `${n} open ${side}es`, statText: `# Empty ${side === 'prefix' ? 'Prefix' : 'Suffix'} Modifiers`, value: n, display: n, min: n, max: null, negate: false, type: 'pseudo', group: 'pseudo', enabled: false });
  }
  // ---------- properties ----------
  const props = { corrupted: item.flags?.corrupted ? 'yes' : 'no', identified: item.flags?.unidentified ? 'no' : 'any', mirrored: item.flags?.mirrored ? 'yes' : 'no' };
  // an unidentified unique's name line is its base: which unique it is, you pick (tradePrepare in main/poe2.js)
  if (unique && !item.flags?.unidentified) props.uniqueName = item.name;
  if (item.flags?.twiceCorrupted) props.twiceCorrupted = true;
  if (item.flags?.sanctified) props.sanctified = 'yes';
  // 82 and over is the same for every mod (the highest any mod needs), so it isn't searched higher
  if (item.itemLevel != null && item.rarity !== 'Gem') props.ilvl = { on: !unique && ['Normal', 'Magic'].includes(item.rarity) && gear, min: gear ? Math.min(item.itemLevel, 82) : item.itemLevel, max: null, show: true };
  if (item.quality != null && item.quality > 0) props.quality = { on: /Gem/.test(item.rarity || ''), min: item.quality, max: null, show: true };
  // a gem with no quality yet: the row is there to search for one with quality
  else if (/Gem/.test(item.rarity || '')) props.quality = { on: false, min: 0, max: null, show: true };
  if (item.runeSockets) props.runeSockets = { on: true, min: item.runeSockets, max: null, show: true };
  if (item.gemLevel != null) props.gemLevel = { on: true, min: item.gemLevel, max: null, show: true };
  if (item.gemSockets) props.gemSockets = { on: true, min: item.gemSockets, max: null, show: true };
  if (item.waystoneTier != null && item.category === 'map.waystone') props.mapTier = { on: true, min: item.waystoneTier, max: item.waystoneTier, show: true };
  if (item.areaLevel != null && /tablet|fragment|logbook/.test(item.category || '')) props.areaLevel = { on: false, min: item.areaLevel, max: null, show: true };
  if (item.spirit != null && gear) props.spirit = { on: false, min: item.spirit, max: null, show: true };
  // the base, for rares and magic items: same base or any base of this kind
  // (a jewel's base decides what it can roll: ticked for rare jewels too)
  if (!unique && item.baseType && gear) props.base = { value: item.baseType, on: item.rarity !== 'Rare' || !!(weapon || armour) || /^jewel/.test(item.category || ''), canChange: true };
  // one that isn't fractured is compared with ones that aren't (they cost more as crafting bases); a fractured one with any:
  // most searches don't care, and "fractured only" is yours to pick, for the item or for one mod
  if (!unique && gear && ['Magic', 'Rare'].includes(item.rarity)) props.fracturedState = item.flags?.fractured ? 'any' : 'no';
  // a magic item is compared with magic ones (untick for rares of the base too), as on PoE1
  if (item.rarity === 'Magic' && item.category) props.magicOnly = { show: true, on: true };
  if (item.rarity === 'Normal' && (gear || item.category === 'map.tablet')) props.normalOnly = { show: true, on: true };
  // weapons: their own DPS; their local damage and attack speed mods are counted in it
  const dps = weapon ? weaponDps2(item) : null;
  if (dps && !unique) {
    const goodPhys = dps.pdps > 0, goodEle = dps.edps > 0;
    props.dps = { show: true, values: { phys: dps.pdps, ele: dps.edps, total: dps.dps }, kinds: {
      ...(goodPhys ? { phys: { on: goodPhys && dps.pdps >= dps.edps, min: Math.floor(dps.pdps) } } : {}),
      ...(goodEle ? { ele: { on: goodEle && dps.edps > dps.pdps, min: Math.floor(dps.edps) } } : {}),
      total: { on: false, min: Math.floor(dps.dps) } } };
    props.dps.on = Object.values(props.dps.kinds).some((k) => k.on);
    const best = maxPhys2(item, dps.pdps);
    if (best && best.pdps > dps.pdps + 0.5) {
      Object.assign(props.dps.values, { physMax: best.pdps, physMaxRunes: best.runes, physMaxQ: best.quality });
      props.dps.kinds.physMax = { on: false, min: best.pdps }; // what it could be crafted to: searched only when ticked
    }
    // the weapon's own critical hit chance and attack speed (with its mods counted in), not ticked to start
    const pn = (k) => Number(/([\d.]+)/.exec((item.properties || {})[k] || '')?.[1]) || null;
    const crit = pn('Critical Hit Chance');
    if (crit) props.crit = { on: false, min: crit, max: null, show: true };
    if (dps.aps) props.aps = { on: false, min: dps.aps, max: null, show: true };
    for (const r of rows) if (/^adds # to # (physical|fire|cold|lightning|chaos) damage$|^#% increased physical damage$|^#% increased attack speed$/i.test(String(r.statText || '').replace(/\s*\(local\)$/i, ''))) { r.enabled = false; r.hidden = r.group !== 'fractured'; }
  }
  // armour: its own armour / evasion / energy shield; the local defence mods are counted in them
  if (armour && !unique) {
    const p = item.properties || {};
    const d = [];
    const n = (k) => Number(/(\d+)/.exec(p[k] || '')?.[1]) || 0;
    for (const [k, id, label] of [['Armour', 'ar', 'Armour'], ['Evasion Rating', 'ev', 'Evasion'], ['Energy Shield', 'es', 'Energy Shield']]) {
      const v = n(k);
      if (v) d.push({ key: id, label, value: v, note: '', on: true, min: Math.floor(v) });
    }
    // what each could be crafted to: searched only when ticked
    for (const x of [...d]) {
      const best = maxDef2(item, x.key, x.value);
      if (best && best.value > x.value) d.push({ key: x.key, label: `Crafted max ${x.label}`, value: best.value, note: ` (${best.quality}% quality${best.runes ? `, ${best.runes} Iron Rune${best.runes > 1 ? 's' : ''}` : ''})`, on: false, min: best.value, crafted: true });
    }
    if (d.length) {
      props.defence2 = d;
      props.defence = d.map((x) => ({ ...x }));
      for (const r of rows) if (/^#% increased (armour|evasion rating|energy shield|armour and evasion|armour and energy shield|evasion and energy shield|armour, evasion and energy shield)$|^# to (armour|evasion rating|maximum energy shield)$/i.test(String(r.statText || '').replace(/\s*\(local\)$/i, '')) && ['explicit', 'fractured', 'desecrated'].includes(r.group)) { r.enabled = false; r.hidden = true; }
    }
  }
  // waystones: pack size, item rarity, drop chance, monster effectiveness and rare monsters (unticked: the tier is what counts)
  if (item.category === 'map.waystone') {
    const pv = (k) => Number(/([\d.]+)/.exec((item.properties || {})[k] || '')?.[1]) || 0;
    props.mapStats = [['map_packsize', 'Pack Size'], ['map_iir', 'Item Rarity'], ['map_bonus', 'Waystone Drop Chance'], ['map_magic_monsters', 'Monster Effectiveness'], ['map_rare_monsters', 'Rare Monsters']]
      .map(([key, label]) => ({ key, label, value: pv(label), on: false, min: pv(label) })).filter((d) => d.value);
  }
  // flasks and charms: the exact base, their top-tier mods (tier 1-2), no totals, any item level, as on PoE1
  let pseudoKept = pseudo;
  if (/^flask/.test(item.category || '') && !unique) {
    if (props.base) props.base.on = true;
    if (props.ilvl) props.ilvl.on = false;
    pseudoKept = pseudo.filter((m) => /^pseudo\.pseudo_number_of_empty_/.test(m.id));
    for (const r of rows) if (!r.unmatched && ['explicit', 'fractured'].includes(r.group) && !r.fracOnly) r.enabled = item.advanced ? r.meta?.tier != null && r.meta.tier <= 2 : true;
  }
  // overquality (more than 20%): the base and the quality are the price, nothing else
  if (!unique && gear && (item.quality || 0) > 20) {
    for (const m of [...pseudoKept, ...rows]) m.enabled = false;
    if (props.base) props.base.on = true;
    props.quality = { on: true, min: item.quality, max: null, show: true };
    if (props.ilvl) props.ilvl.on = false;
    if (props.dps) { props.dps.on = false; for (const k of Object.values(props.dps.kinds || {})) k.on = false; }
    for (const d of props.defence || []) d.on = false;
  }
  // a Socket-bound rune (Kolr's Hunt) can't be taken out: it's part of the item, whatever else is ticked
  if (!boundStats) boundStats = new Set(require('./socket-bound2.json'));
  for (const r of rows) if (r.group === 'rune' && !r.unmatched && boundStats.has(statKey(r.statText))) { r.bound = true; r.enabled = true; }
  const mods = [...pseudoKept, ...rows];
  return { mods, props, kind: unique ? 'unique' : String(item.rarity || '').toLowerCase() };
}

/** The trade search for the rows and properties as they are now (what you ticked and typed). */
function buildQuery2(item, mods, props = {}, { status = 'securable' } = {}) {
  const q = { status: { option: status }, stats: [], filters: {} };
  const set = (group, key, val) => { ((q.filters[group] ||= { filters: {} }).filters)[key] = val; };
  if (props.uniqueName && item.rarity === 'Unique') { q.name = props.uniqueName; q.type = item.baseType || item.typeLine; }
  else if (props.base?.canChange) { if (props.base.on) q.type = props.base.value; }
  else if (item.rarity !== 'Rare' && item.rarity !== 'Magic') q.type = item.typeLine || item.baseType;
  else if (item.baseType) q.type = item.baseType;
  if (item.category) set('type_filters', 'category', { option: item.category });
  if (item.rarity === 'Unique') set('type_filters', 'rarity', { option: 'unique' });
  else if (item.rarity === 'Magic' && item.category) set('type_filters', 'rarity', { option: props.magicOnly?.on === false ? 'nonunique' : 'magic' });
  else if (item.rarity === 'Normal' && item.category) set('type_filters', 'rarity', { option: props.normalOnly?.on === false || !props.normalOnly ? 'nonunique' : 'normal' });
  else if (item.rarity === 'Rare' && item.category) set('type_filters', 'rarity', { option: 'nonunique' });
  const range = (p) => ({ ...(p.min != null ? { min: p.min } : {}), ...(p.max != null ? { max: p.max } : {}) });
  if (props.ilvl?.on) set('type_filters', 'ilvl', range(props.ilvl));
  if (props.quality?.on) set('type_filters', 'quality', range(props.quality));
  // every socket: the site's other filter (rune_sockets, "Augmentable Sockets") leaves out those with a Socket-bound rune
  if (props.runeSockets?.on) set('equipment_filters', 'total_augment_sockets', range(props.runeSockets));
  if (props.spirit?.on) set('equipment_filters', 'spirit', range(props.spirit));
  if (props.crit?.on) set('equipment_filters', 'crit', range(props.crit));
  if (props.aps?.on) set('equipment_filters', 'aps', range(props.aps));
  if (props.gemLevel?.on) set('misc_filters', 'gem_level', range(props.gemLevel));
  if (props.gemSockets?.on) set('misc_filters', 'gem_sockets', range(props.gemSockets));
  if (props.mapTier?.on) set('map_filters', 'map_tier', range(props.mapTier));
  if (props.areaLevel?.on) set('misc_filters', 'area_level', range(props.areaLevel));
  if (props.dps?.kinds) {
    const k = props.dps.kinds;
    const pdps = [k.phys, k.physMax].filter((x) => x?.on).map((x) => Number(x.min) || 0);
    if (pdps.length) set('equipment_filters', 'pdps', { min: Math.max(...pdps) });
    if (k.ele?.on) set('equipment_filters', 'edps', { min: k.ele.min });
    if (k.total?.on) set('equipment_filters', 'dps', { min: k.total.min });
  }
  // two rows for one defence (its own and crafted max): the higher one wins
  for (const d of props.defence || []) if (d.on) set('equipment_filters', d.key, { min: Math.max(Number(d.min) || 0, q.filters.equipment_filters?.filters[d.key]?.min || 0) });
  if (props.corrupted === 'yes') set('misc_filters', 'corrupted', { option: 'true' });
  if (props.corrupted === 'no') set('misc_filters', 'corrupted', { option: 'false' });
  if (props.identified === 'yes') set('misc_filters', 'identified', { option: 'true' });
  if (props.identified === 'no') set('misc_filters', 'identified', { option: 'false' });
  if (props.mirrored === 'yes') set('misc_filters', 'mirrored', { option: 'true' });
  if (props.mirrored === 'no') set('misc_filters', 'mirrored', { option: 'false' });
  if (props.fracturedState === 'yes') set('misc_filters', 'fractured_item', { option: 'true' });
  if (props.fracturedState === 'no') set('misc_filters', 'fractured_item', { option: 'false' });
  for (const d of props.mapStats || []) if (d.on) set('map_filters', d.key, { min: d.min });
  if (props.sanctified === 'yes') set('misc_filters', 'sanctified', { option: 'true' });
  if (props.sanctified === 'no') set('misc_filters', 'sanctified', { option: 'false' });
  set('trade_filters', 'collapse', { option: 'true' });
  const and = { type: 'and', filters: [] };
  const counts = [];
  for (const m of mods) {
    if (!m.enabled || m.unmatched || !(m.ids?.length || m.id)) continue;
    const value = { ...(m.min != null ? { min: m.min } : {}), ...(m.max != null ? { max: m.max } : {}) };
    const ids = m.fracOnly && m.fracIds ? m.fracIds : m.ids?.length ? m.ids : [m.id];
    // a stat the site lists twice (a local and a global "+# to Spirit"): either one
    if (ids.length === 1) and.filters.push({ id: ids[0], value, disabled: false });
    else counts.push({ type: 'count', value: { min: 1 }, filters: ids.map((id) => ({ id, value, disabled: false })) });
  }
  q.stats = [and, ...counts];
  return { query: q, sort: { price: 'asc' } };
}

/** The trade site's base names from GET /api/trade2/data/items (for magic items' bases) */
function baseNames(items) {
  const out = new Set();
  for (const g of items?.result || []) for (const e of g.entries || []) if (e.type && !e.name) out.add(e.type);
  return [...out];
}

module.exports = { statKey, parseItem2, prepareSearch2, buildQuery2, indexStats, matchLine, weaponDps2, baseNames, CATEGORY };

/** The cheapest listings, priced in Exalted Orbs ("chaos" in the rows, so the trade panel draws them as it does). */
function summarizeListings2(fetchJson, { divineEx = null, chaosEx = null, me = '' } = {}) {
  const rows = [];
  const vals = [];
  for (const r of fetchJson?.result || []) {
    const p = r?.listing?.price;
    if (!p) continue;
    const per = { exalted: 1, exalt: 1, divine: divineEx, chaos: chaosEx }[p.currency];
    const ex = per ? p.amount * per : null;
    const acc = r.listing.account || {};
    const status = r.listing.fee != null || /securable/.test(r.listing.method || '') ? 'merchant' : acc.online ? (acc.online.status === 'afk' ? 'afk' : 'online') : 'offline';
    const x = { amount: p.amount, currency: p.currency === 'exalted' ? 'ex' : p.currency === 'divine' ? 'div' : p.currency, chaos: ex, seller: acc.name, indexed: r.listing.indexed, status, mine: !!me && acc.name === me, times: 1, whisper: typeof r.listing.whisper === 'string' ? r.listing.whisper.slice(0, 400) : null };
    if (ex != null) vals.push(ex);
    const same = rows.findIndex((y) => y.seller === x.seller && y.amount === x.amount && y.currency === x.currency);
    if (same >= 0 && status !== 'merchant') rows[same].times += 1; else rows.push(x);
  }
  vals.sort((a, b) => a - b);
  return { prices: rows, min: vals[0] ?? null, median: vals.length ? vals[Math.floor(vals.length / 2)] : null, count: vals.length };
}

/** The bulk exchange's query and answer for PoE2: paid in exalted or divine orbs. */
function exchangeQuery2(tag, { status = 'online' } = {}) {
  return { engine: 'new', query: { status: { option: status === 'any' ? 'any' : 'online' }, have: ['exalted', 'divine'], want: [tag] }, sort: { have: 'asc' } };
}
function exchangeListings2(json, { me = '' } = {}) {
  const out = { exalted: [], divine: [] };
  for (const r of Object.values(json?.result || {})) {
    const offers = r?.listing?.offers || [];
    if (offers.length !== 1) continue;
    const o = offers[0];
    const cur = o.exchange?.currency;
    if (!out[cur] || !(o.item?.amount > 0)) continue;
    const acc = r.listing.account || {};
    if (out[cur].some((x) => x.seller === acc.name)) continue;
    out[cur].push({ each: Math.round((o.exchange.amount / o.item.amount) * 10000) / 10000, pay: o.exchange.amount, get: o.item.amount, stock: o.item.stock, seller: acc.name, status: acc.online ? (acc.online.status === 'afk' ? 'afk' : 'online') : 'offline', indexed: r.listing.indexed, mine: !!me && acc.name === me });
  }
  for (const k of Object.keys(out)) out[k] = out[k].sort((a, b) => a.each - b.each).slice(0, 20);
  return out;
}

module.exports.summarizeListings2 = summarizeListings2;
module.exports.exchangeQuery2 = exchangeQuery2;
module.exports.exchangeListings2 = exchangeListings2;
