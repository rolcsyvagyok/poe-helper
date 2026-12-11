'use strict';
/**
 * PoE2 campaign guide: the route (campaign2.json, built by scripts/build-campaign2.js from domistae's
 * MIT-licensed PoE2 leveling guide) and where you are on it, from the zones Client.txt says you enter:
 *   2026/12/11 20:00:00 123 abc [INFO Client 456] [SCENE] Set Source [The Riverbank]
 * (older builds and PoE1 also write ": You have entered The Riverbank.").
 * The route visits some zones more than once (towns, returns), so a zone is a position in the route.
 */
const DATA = require('./campaign2.json');

const ZONES = DATA.zones;
const norm = (s) => String(s || '').trim().toLowerCase().replace(/^the\s+/, '');

const SCENE = /\[SCENE\] Set Source \[([^\]]+)\]/;
const ENTERED = /: You have entered (.+?)\.\s*$/;
/** The zone name a Client.txt line says you entered, or null. */
function zoneFromLine(line) {
  const m = SCENE.exec(line) || ENTERED.exec(line);
  if (!m) return null;
  const name = m[1].trim();
  return /^\((null|unknown)\)$/i.test(name) ? null : name;
}

/**
 * Your new position after entering `name` while at `from`; -1 keeps you where you are.
 * Still the same zone: stay. A town only counts when it is the route's next stop (a portal to town to
 * sell mid-zone doesn't skip ahead). Any other zone: its next visit ahead, else the latest one behind.
 */
function findZone(name, from = 0) {
  const n = norm(name);
  const hits = ZONES.map((z, i) => (norm(z.zone) === n ? i : -1)).filter((i) => i >= 0);
  if (!hits.length) return -1;
  if (hits.includes(from)) return from;
  if (ZONES[hits[0]].town) return hits.includes(from + 1) ? from + 1 : -1;
  return hits.find((i) => i > from) ?? hits.filter((i) => i < from).pop();
}

module.exports = { ZONES, SOURCE: DATA.source, zoneFromLine, findZone, norm };
