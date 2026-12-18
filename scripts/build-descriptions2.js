'use strict';
// PoE2: what each currency-like item does (Auto-tiering's hover). Plain text from the RePoE PoE2 export.
// Run: node scripts/build-descriptions2.js <base_items.json>  (from https://repoe-fork.github.io/poe2/) after a patch.
const fs = require('fs');
const path = require('path');

/** "[ItemRarity|Rare] item" -> "Rare item"; "[Augment] Socket" -> "Augment Socket" */
const plain = (s) => String(s).replace(/\[([^\]|]*\|)?([^\]]*)\]/g, '$2').replace(/\s*\n\s*/g, ' ').trim();

function descriptions(baseItems) {
  const out = {};
  for (const x of Object.values(baseItems)) {
    const d = x.properties?.description;
    if (!d || !x.name || x.release_state === 'unreleased' || x.item_class === 'Microtransaction') continue;
    // every socketable says the same "Place into an empty Socket…": it tells nothing about the item
    if (/^Place into an empty/i.test(d)) continue;
    if (!(x.name in out)) out[x.name] = plain(d);
  }
  return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
}

if (require.main === module) {
  const file = process.argv[2];
  if (!file) { console.error('Usage: node scripts/build-descriptions2.js <base_items.json>'); process.exit(1); }
  const out = descriptions(JSON.parse(fs.readFileSync(file, 'utf8')));
  fs.writeFileSync(path.join(__dirname, '../src/core/poe2/descriptions2.json'), JSON.stringify(out, null, 0) + '\n');
  console.log(`${Object.keys(out).length} descriptions`);
}
module.exports = { descriptions, plain };
