'use strict';
/**
 * Builds src/core/poe2/tablet-mods2.json: every PoE2 Precursor tablet prefix and suffix that can roll, as the
 * game shows it ("#" for the rolled numbers), and which tablet it rolls on ('any' = every tablet).
 * From RePoE's PoE2 export (https://repoe-fork.github.io/poe2/mods.json). Run it after a game patch:
 *   node scripts/build-tablet-mods2.js <path to mods.json>
 */
const fs = require('fs');
const path = require('path');

const file = process.argv[2];
if (!file) { console.error('Usage: node scripts/build-tablet-mods2.js <mods.json>'); process.exit(1); }
const mods = JSON.parse(fs.readFileSync(file, 'utf8'));
const TABLET = { default: 'any', tower_augment_breach: 'breach', tower_augment_expedition: 'expedition', tower_augment_delirium: 'delirium', tower_augment_ritual: 'ritual', tower_augment_map_boss: 'overseer', tower_augment_abyss: 'abyss', tower_augment_incursion: 'temple' };
// "[Rarity|Rare] Monsters" -> "Rare Monsters", "(10-15)%" -> "#%"
const clean = (t) => String(t).replace(/\[([^\]|]*\|)?([^\]]*)\]/g, '$2').replace(/\(-?[\d.]+--?[\d.]+\)/g, '#').replace(/\s+/g, ' ').trim();
const out = [];
for (const [id, m] of Object.entries(mods)) {
  if (m.domain !== 'tablet' || !['prefix', 'suffix'].includes(m.generation_type)) continue;
  const spawn = (m.spawn_weights || []).find((s) => s.weight > 0 && TABLET[s.tag]);
  if (!spawn) continue; // weight 0: switched off, never rolls
  const s = m.stats[0] || {};
  out.push({ id, group: m.groups[0], affix: m.generation_type, name: m.name || '', text: clean(m.text), tablet: TABLET[spawn.tag], range: s.min === s.max ? null : [Math.min(s.min, s.max), Math.max(s.min, s.max)] });
}
const dest = path.join(__dirname, '..', 'src', 'core', 'poe2', 'tablet-mods2.json');
fs.writeFileSync(dest, JSON.stringify(out, null, 1));
console.log(`${out.length} tablet mods -> ${dest}`);
