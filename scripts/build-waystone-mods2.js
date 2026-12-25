'use strict';
/**
 * Builds src/core/poe2/waystone-mods2.json: every Path of Exile 2 waystone prefix and suffix that can roll, one per
 * mod group (the tiers of a mod read the same, only the numbers change), and the Abyssal ones desecrating adds.
 * From RePoE's PoE2 export (github.com/repoe-fork/poe2, data/mods.json). Run it after a game patch:
 *   node scripts/build-waystone-mods2.js <path to mods.json>
 * A waystone mod's own text is its first line(s); the lines with what it adds (more Waystones, Rarity, Pack size,
 * Effectiveness, Magic and Rare Monsters) are not listed under the mod in game: they are summed in the waystone's
 * header ("Item Rarity: +26%"). They are kept as `bonus`, so a search piece never matches them.
 */
const fs = require('fs');
const path = require('path');

const file = process.argv[2];
if (!file) { console.error('Usage: node scripts/build-waystone-mods2.js <mods.json>'); process.exit(1); }
const mods = JSON.parse(fs.readFileSync(file, 'utf8'));
const shown = (t) => String(t).replace(/\r/g, '').replace(/\[([^\]|]+)\|([^\]]+)\]/g, '$2').replace(/\[([^\]]+)\]/g, '$1');
const BONUS = /(more|increased) Waystones found in Area$|more Rarity of Items found in this Area$|more Pack size$|more Effectiveness$|more Magic and Rare Monsters$|chance of Monster Modifiers$/;
// rolls as the game shows them: "(5-9)%" -> "#%"
const hash = (t) => t.replace(/\(-?[\d.]+--?[\d.]+\)/g, '#').replace(/\s+/g, ' ').trim();

const byGroup = new Map();
for (const [id, m] of Object.entries(mods)) {
  if (!['prefix', 'suffix'].includes(m.generation_type) || !m.text) continue;
  const w = (m.spawn_weights || []).filter((s) => s.weight > 0);
  const desecrated = m.domain === 'desecrated' && w.some((s) => s.tag === 'map');
  if (!(m.domain === 'area' && w.length) && !desecrated) continue;
  const lines = shown(m.text).split('\n').map((l) => l.trim()).filter(Boolean);
  const own = lines.filter((l) => !BONUS.test(l));
  const bonus = lines.filter((l) => BONUS.test(l));
  // the lowest and highest roll of the first number, over every tier ("(4-3)%" is 3-4)
  const r = /\((-?[\d.]+)-(-?[\d.]+)\)/.exec(own[0] || '');
  const lo = r ? Math.min(Math.abs(+r[1]), Math.abs(+r[2])) : null;
  const hi = r ? Math.max(Math.abs(+r[1]), Math.abs(+r[2])) : null;
  const key = `${m.groups?.[0] || id}|${hash(own.join('\n'))}`;
  const prev = byGroup.get(key);
  if (prev) {
    if (lo != null) prev.range = [Math.min(prev.range[0], lo), Math.max(prev.range[1], hi)];
    continue;
  }
  byGroup.set(key, { id, group: m.groups?.[0] || id, affix: m.generation_type, name: m.name || '', lines: own.map(hash), bonus: bonus.map(hash), range: lo != null ? [lo, hi] : null, ...(desecrated ? { desecrated: true } : {}) });
}
const out = [...byGroup.values()].sort((a, b) => (a.desecrated ? 1 : 0) - (b.desecrated ? 1 : 0) || a.affix.localeCompare(b.affix) || a.lines[0].localeCompare(b.lines[0]));
const dest = path.join(__dirname, '..', 'src', 'core', 'poe2', 'waystone-mods2.json');
fs.writeFileSync(dest, JSON.stringify(out, null, 1));
console.log(`${out.length} waystone mods (${out.filter((m) => m.desecrated).length} desecrated) -> ${dest}`);
