'use strict';
// PoE2 builds from Maxroll: a build guide (maxroll.gg/poe2/build-guides/<slug>) names its planner in the page,
// and the planner (maxroll.gg/poe2/planner/<id>) is plain JSON from planners.maxroll.gg.

const { richText } = require('./mobalytics');

const PROFILE_URL = (id) => `https://planners.maxroll.gg/profiles/load/poe2/${id}`;
const DATA_URL = 'https://assets-ng.maxroll.gg/poe2planner/game/data.min.json';

/** A pasted link -> { url, planner } (planner: the id when the link is a planner), or null. */
function buildUrl(text) {
  let u;
  try { u = new URL(String(text || '').trim()); } catch { return null; }
  if (u.protocol !== 'https:' || !/^(www\.)?maxroll\.gg$/.test(u.hostname)) return null;
  let m = u.pathname.match(/^\/poe2\/planner\/([a-z0-9]+)\/?$/i);
  if (m) return { url: `https://maxroll.gg/poe2/planner/${m[1]}`, planner: m[1] };
  m = u.pathname.match(/^\/poe2\/build-guides\/([a-z0-9-]+)\/?$/i);
  return m ? { url: `https://maxroll.gg/poe2/build-guides/${m[1]}`, planner: null } : null;
}

/** A guide page's HTML -> its planner id: the one the page names most (others are related builds). */
function plannerIn(html) {
  const n = {};
  for (const m of String(html).matchAll(/data-poe2-profile=\\?"([a-z0-9]+)/gi)) n[m[1]] = (n[m[1]] || 0) + 1;
  return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || null;
}

/** Maxroll's game data (26 MB) -> only what a build needs: gem names by id, class and ascendancy names. */
function gameData(dm) {
  const gems = {};
  for (const [id, it] of Object.entries(dm?.items || {})) if (/Gem/.test(it.item_class || '') && it.name) gems[id] = it.name;
  const classes = {};
  for (const [id, c] of Object.entries(dm?.characters || {})) {
    classes[id] = { name: c.name, asc: Object.fromEntries(Object.entries(c.ascendancies || {}).map(([k, a]) => [k, a.name])) };
  }
  return { gems, classes };
}

// a passive plan's history, replayed: a number takes that passive, { add, remove } is a respec
function replay(history) {
  const taken = [];
  for (const h of history || []) {
    for (const n of typeof h === 'object' && h ? h.remove || [] : []) { const i = taken.indexOf(n); if (i >= 0) taken.splice(i, 1); }
    for (const n of typeof h === 'object' && h ? h.add || [] : [h]) if (Number.isInteger(n) && !taken.includes(n)) taken.push(n);
  }
  return taken;
}

const gemIds = (raw) => (raw?.data?.profiles || []).flatMap((p) => (p.skills?.steps || []).flatMap((s) => (s.skills || []).flatMap((k) => (k.gems || []).map((g) => g.id))));

/**
 * The planner's JSON (data already parsed) -> a build in the Builds page's shape.
 * data: gameData(); tree: GGG's PoE2 tree export (to tell ascendancy passives apart and name the notables).
 */
function fromPlanner(raw, data, tree, url) {
  const d = raw?.data;
  const profiles = (d?.profiles || []).filter((p) => String(p.hidden) !== 'true');
  if (!profiles.length) throw new Error('No build found in that Maxroll planner.');
  const cls = data.classes[profiles[0].class];
  if (!cls) throw new Error('That Maxroll build has a class the app doesn\'t know yet.');
  const ascName = cls.asc[profiles[0].ascendancy] || null;
  // Spectre's name is "Spectre: {0}", {0} being the monster picked in the planner
  const gem = (id) => (data.gems[id] || '').replace(/:\s*\{\d+\}$/, '') || String(id).split('/').pop().replace(/^(Skill|Support)Gem/, '').replace(/([a-z])([A-Z])/g, '$1 $2');
  const nodeOf = (id) => tree.nodes[id] || tree.nodes[String(id)];
  const minLv = (x) => Number(x?.buildMetadata?.minLevel) || 1;
  const bands = [];
  for (const p of profiles) {
    const variants = (p.passives?.variants || []).slice().sort((a, b) => minLv(a) - minLv(b));
    const steps = (p.skills?.steps || []).length ? p.skills.steps : [{ name: p.name, skills: [], buildMetadata: p.buildMetadata }];
    const notes = Object.values(p.widgetNotes || {}).flatMap((n) => richText(n));
    steps.forEach((s, i) => {
      const from = Math.max(minLv(s), i ? 1 : minLv(p));
      // the tree for this step: the last passive plan already reached at its level
      const v = variants.filter((x) => minLv(x) <= from).pop() || variants[0];
      const hist = replay(v?.history).filter((n) => nodeOf(n));
      const asc = hist.filter((n) => nodeOf(n).ascendancyId);
      bands.push({
        name: String(s.name || p.name).trim(),
        from, to: null, tree: hist.filter((n) => !nodeOf(n).ascendancyId), sets: [[], []], asc,
        notables: hist.filter((n) => !nodeOf(n).ascendancyId && nodeOf(n).isNotable).map((n) => nodeOf(n).name),
        ascOrder: asc.filter((n) => nodeOf(n).isNotable).map((n) => nodeOf(n).name),
        gems: (s.skills || []).map((k) => (k.gems || []).map((g) => gem(g.id))).filter((g) => g.length).map(([a, ...b]) => [a, b]),
        notes: i ? [] : notes,
      });
    });
  }
  bands.sort((a, b) => a.from - b.from);
  bands.forEach((b, i) => { b.to = i < bands.length - 1 ? Math.max(b.from, bands[i + 1].from - 1) : 100; });
  const first = profiles[0];
  return {
    id: `maxroll-${raw.id || 'build'}`.toLowerCase().replace(/[^a-z0-9-]/g, '-'), imported: true,
    category: bands[0].from <= 10 ? 'levelling' : 'other',
    name: String(raw.name || first.name).trim(), author: d.author?.contentCreator || raw.user?.name || 'Maxroll', source: url || null,
    endgame: null, regex: null, className: cls.name, ascendancyName: ascName, setNames: null,
    ascendancy: [...new Set(bands.flatMap((b) => b.ascOrder))],
    gear: richText(first.widgetNotes?.equipment),
    pobCode: null,
    bands: bands.map(({ ascOrder: _, ...b }) => b),
  };
}

module.exports = { PROFILE_URL, DATA_URL, buildUrl, plannerIn, gameData, gemIds, replay, fromPlanner };
