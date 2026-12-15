'use strict';
/**
 * Builds src/core/poe2/rare-stats2.json: every PoE2 stat line a rare can roll (prefixes, suffixes, essences,
 * desecrated mods), as "#" templates. A unique's line not in it is unique-only, and is ticked in the price check.
 * From RePoE's PoE2 export (https://repoe-fork.github.io/poe2/mods.json). Run it after a game patch:
 *   node scripts/build-rare-stats2.js <path to mods.json>
 */
const fs = require('fs');
const path = require('path');
const { statKey } = require('../src/core/poe2/trade2');

const file = process.argv[2];
if (!file) { console.error('Usage: node scripts/build-rare-stats2.js <mods.json>'); process.exit(1); }
const mods = JSON.parse(fs.readFileSync(file, 'utf8'));
const keys = new Set();
for (const m of Object.values(mods)) {
  if (!['prefix', 'suffix', 'essence'].includes(m.generation_type) || !['item', 'flask', 'misc', 'desecrated'].includes(m.domain)) continue;
  for (const line of String(m.text || '').split(/\r?\n/)) if (line.trim()) keys.add(statKey(line));
}
const out = path.join(__dirname, '..', 'src', 'core', 'poe2', 'rare-stats2.json');
fs.writeFileSync(out, JSON.stringify([...keys].sort()));
console.log(`${keys.size} stat lines -> ${out}`);
