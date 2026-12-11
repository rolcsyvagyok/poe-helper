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

/** The area level a Client.txt line says the game made ("Generating level 34 area \"G3_3\" ..."), or null. */
function areaLevelFromLine(line) {
  const m = /Generating level (\d+) area "/.exec(line);
  return m ? Number(m[1]) : null;
}
/** A character's new level from a Client.txt line (": Name (Class) is now level 30"), or null. */
function charLevelFromLine(line) {
  const m = /: (\S+) \([^)]+\) is now level (\d+)\s*$/.exec(line);
  return m ? { name: m[1], level: Number(m[2]) } : null;
}
/**
 * Experience you get from an area's monsters, as a share (1 = full): no penalty within the safe range,
 * 3 + level/16 levels either way, then less the further off you are.
 * PoE2's formula as measured by GuyThatDies (mobalytics.gg/poe-2/profile/guythatdies/guides/how-to-campaign-exp):
 * PoE1's with the power 1.3 instead of 1.5. shortcut: measured up to level 65; past that it is only close.
 */
function xpShare(charLevel, areaLevel) {
  const safe = 3 + Math.floor(charLevel / 16);
  const off = Math.max(0, Math.abs(charLevel - areaLevel) - safe);
  const share = Math.pow((charLevel + 5) / (charLevel + 5 + Math.pow(off, 2.5)), 1.3);
  return { safe, share: Math.max(0.01, share) };
}

module.exports = { ZONES, SOURCE: DATA.source, zoneFromLine, areaLevelFromLine, charLevelFromLine, xpShare, findZone, norm };
