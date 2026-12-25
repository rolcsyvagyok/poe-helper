'use strict';
/**
 * Builds src/core/poe2/item-mods2.json: every Path of Exile 2 base you can roll (gear, flasks, charms, jewels) and
 * every prefix and suffix that can roll on them, for the Regex page's Gear list (core/poe2/items-regex2.js).
 * From RePoE's PoE2 export (github.com/repoe-fork/poe2, files data/mods.json and data/base_items.json). Run it after
 * a game patch:
 *   node scripts/build-item-mods2.js <RePoE poe2 data folder>
 * Same shape as PoE1's item-mods.json (scripts/build-item-mods.js), so the same search-piece code works on it.
 */
const fs = require('fs');
const path = require('path');

const dir = process.argv[2];
if (!dir) { console.error('Usage: node scripts/build-item-mods2.js <RePoE poe2 data folder>'); process.exit(1); }
const read = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
const mods = read('mods.json');
const bases = read('base_items.json');
let version = '';
try { version = fs.readFileSync(path.join(dir, '..', 'version.txt'), 'utf8').trim(); } catch { /* none */ }

const DOMAINS = ['item', 'flask', 'misc'];
const SKIP_CLASSES = new Set(['HiddenItem', 'FishingRod']);
// "[Rarity|Rare] Monsters" -> "Rare Monsters", "[Attack]" -> "Attack": the text the game shows
const shown = (t) => String(t).replace(/\r/g, '').replace(/\[([^\]|]+)\|([^\]]+)\]/g, '$2').replace(/\[([^\]]+)\]/g, '$1')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

const baseList = [];
for (const b of Object.values(bases)) {
  if (b.release_state !== 'released' || !DOMAINS.includes(b.domain) || SKIP_CLASSES.has(b.item_class) || !b.name) continue;
  if (/^\[DNT\]/.test(b.name)) continue; // "do not translate": placeholders that never drop
  // its implicit lines are on the item too, so a search piece must not match them
  const imp = (b.implicits || []).map((id) => mods[id]?.text).filter(Boolean).map(shown);
  baseList.push({ name: b.name, cls: b.item_class, dom: b.domain, lvl: b.drop_level || 1, tags: b.tags, ...(imp.length ? { imp } : {}) });
}
baseList.sort((a, b) => a.cls.localeCompare(b.cls) || a.lvl - b.lvl || a.name.localeCompare(b.name));

const modList = [];
for (const [id, m] of Object.entries(mods)) {
  if (!['prefix', 'suffix'].includes(m.generation_type) || !m.text) continue;
  // desecrated mods (Abyssal bones) roll on gear and jewels by the same base tags; the waystone ones are in waystone-mods2.json
  const desecrated = m.domain === 'desecrated';
  if (!DOMAINS.includes(m.domain) && !desecrated) continue;
  const w = (m.spawn_weights || []).map((x) => [x.tag, x.weight]);
  if (!w.some(([, n]) => n > 0)) continue; // weight 0 everywhere: switched off, never rolls
  if (desecrated && w.some(([t, n]) => n > 0 && t === 'map')) continue;
  const tags = (m.implicit_tags || []).filter((t) => t !== 'default');
  modList.push({ id, aff: m.generation_type[0], dom: desecrated ? 'desecrated' : m.domain, type: m.type, name: m.name || '', lvl: m.required_level || 1, text: shown(m.text), w,
    ...(tags.length ? { tags } : {}), ...(m.groups?.length ? { grp: m.groups[0] } : {}) });
}

const out = path.join(__dirname, '..', 'src', 'core', 'poe2', 'item-mods2.json');
fs.writeFileSync(out, JSON.stringify({ source: 'Path of Exile 2 game data (RePoE export)', version, bases: baseList, mods: modList }));
console.log(`${baseList.length} bases, ${modList.length} mods -> ${out} (${Math.round(fs.statSync(out).size / 1024)} KB)`);
