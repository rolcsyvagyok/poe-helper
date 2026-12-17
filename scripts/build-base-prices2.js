// Builds src/core/poe2/base-prices2.json from a base pricing run (prices.json: normal items on the PoE2 trade site).
// node scripts/build-base-prices2.js <prices.json> [YYYY-MM-DD]
const fs = require('fs');
const path = require('path');
const src = process.argv[2];
if (!src) { console.error('usage: node scripts/build-base-prices2.js <prices.json> [date]'); process.exit(1); }
const run = JSON.parse(fs.readFileSync(src, 'utf8'));
const median = (a) => (a.length ? a.slice().sort((x, y) => x - y)[Math.floor((a.length - 1) / 2)] : null);
// one item level's result: [middle price of the 10 cheapest, cheapest, listings] in chaos; [0, 0, 0] when none are listed
const chaos = (ex) => Math.round((ex / run.chaosEx) * 10) / 10; // the run converts every price to exalted
const pack = (r) => {
  if (!r || r.unknown || r.error) return undefined;
  if (!r.total || !r.ex?.length) return [0, 0, 0];
  return [chaos(median(r.ex)), chaos(Math.min(...r.ex)), r.total];
};
const rows = {};
for (const [name, r] of Object.entries(run.rows || {})) {
  const row = { i82: pack(r.i82), i80: pack(r.i80) };
  if (row.i82 || row.i80) rows[name] = row;
}
const out = { date: process.argv[3] || new Date().toISOString().slice(0, 10), divineEx: run.divineEx, chaosEx: run.chaosEx, rows };
const file = path.join(__dirname, '..', 'src', 'core', 'poe2', 'base-prices2.json');
fs.writeFileSync(file, `${JSON.stringify(out)}\n`);
console.log(`${Object.keys(rows).length} bases written to ${file}`);
