'use strict';
// PoE2: the rune stats only Socket-bound augments give (Kolr's Hunt: "Can roll Marksman modifiers"). They can't be taken
// out, so the price check ticks them. A stat an ordinary rune gives too is left out: the item doesn't say which it is.
// node scripts/build-socket-bound2.js <poe2db.tw/us/Augment saved as html> <trade2/data/stats json>
const fs = require('fs');
const path = require('path');
const { statKey } = require('../src/core/poe2/trade2');

const html = fs.readFileSync(process.argv[2], 'utf8');
let stats = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
if (stats.data) stats = stats.data; // the app's own cached copy
// the site's wording and poe2db's: "for 8 seconds" / "for # second", "less" / "more"
const plain = (t) => statKey(t).replace(/\b(second|modifier)s\b/g, '$1').replace(/\bless\b/g, 'more').replace(/\s+/g, ' ');
const runes = new Map(stats.result.find((g) => g.id === 'rune').entries.map((e) => [plain(e.text), statKey(e.text)]));
const text = (x) => x.replace(/<br\s*\/?>/g, '\n').replace(/<[^>]+>/g, '').replace(/&#0?39;/g, '\'').replace(/&amp;/g, '&').trim();
/** The trade stats in "Gloves: 40% increased Fire Damage, Flammability Magnitude is doubled" (a stat can hold a comma itself) */
function statsOf(line) {
  const parts = line.replace(/^[^:]{2,60}:\s*/, '').split(/,\s+/);
  const out = [];
  for (let i = 0; i < parts.length; i++) for (let j = parts.length; j > i; j--) {
    const k = runes.get(plain(parts.slice(i, j).join(', ')));
    if (k) { out.push(k); i = j - 1; break; }
  }
  return out;
}
const bound = new Map();
const free = new Set();
for (const card of html.split('<div class="col">').slice(1)) {
  const name = /<a class="whiteitem[^>]*>([^<]+)<\/a>/.exec(card)?.[1];
  const found = [...card.matchAll(/<div class="implicitMod">(.*?)<\/div>/gs)].flatMap((m) => statsOf(text(m[1])));
  if (!name) continue;
  if (/Socket-bound/i.test(card)) bound.set(name, found); else for (const k of found) free.add(k);
}
if (!bound.size || !free.size) throw new Error('No augments found: has the page changed?');
const keys = [...new Set([...bound.values()].flat())].filter((k) => !free.has(k)).sort();
for (const [name, found] of bound) if (!found.some((k) => keys.includes(k))) console.log('not told apart:', name);
fs.writeFileSync(path.join(__dirname, '..', 'src', 'core', 'poe2', 'socket-bound2.json'), `${JSON.stringify(keys, null, 1)}\n`);
console.log(`${bound.size} Socket-bound augments, ${keys.length} stats`);
