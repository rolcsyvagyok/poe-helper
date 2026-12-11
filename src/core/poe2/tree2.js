'use strict';
/* PoE2's passive tree from GGG's export (github.com/grindinggear/poe2-skilltree-export), in the shape the
   Atlas page's tree viewer draws: { nodes, edges, start, points }. One class at a time, because a class
   renames the passives next to its start (overridePairs). */

// "[Skill Speed|Skill Speed]" -> "Skill Speed", "[Attack]" -> "Attack"
const plain = (s) => String(s).replace(/\[([^\]|]*\|)?([^\]]*)\]/g, '$2');

// the frame drawn round a passive: [not taken, taken] names in the export's assets/frame.json
function frameOf(n) {
  if (n.isAscendancyStart) return ['AscendancyStartNode', 'AscendancyStartNode'];
  const pair = (base) => [base + 'Unallocated', base + 'Allocated'];
  if (n.isKeystone) return pair('KeystoneFrame');
  if (n.isNotable) return pair(n.ascendancyId ? 'AscendancyFrameNotable' : n.isBlighted ? 'BlightedNotableFrame' : 'NotableFrame');
  if (n.ascendancyId) return pair('AscendancyFrameNormal');
  if (n.isJewelSocket) return pair('JewelFrame');
  return ['PSSkillFrame', 'PSSkillFrameActive'];
}

const ASC_SCALE = 0.85; // the ascendancy is about 2600 tall; the class starts round the middle are 2900 apart

const kindOf = (n) => (n.isMastery ? 'mastery' : n.isKeystone ? 'keystone' : n.isNotable ? 'notable' : 'normal');

/**
 * data: GGG's data.json; className: e.g. 'Shadow'; ascendancy: e.g. 'Infiltrator'.
 * -> { main: T }, T = { nodes, edges, start, ascStart, points }. The ascendancy is moved into the empty middle
 * of the tree (as in the game; the export keeps it off to one side), its passives marked asc: true.
 */
function drawData(data, className, ascendancy) {
  const ci = data.classes.findIndex((c) => c.name === className);
  if (ci < 0) throw new Error(`No class ${className} in the tree`);
  const cls = data.classes[ci];
  const ascId = (cls.ascendancies || []).find((a) => a.name === ascendancy)?.id || null;
  const over = cls.overridePairs || {};
  const nodes = new Map();
  for (const [key, n] of Object.entries(data.nodes)) {
    if (n.x == null || n.isMastery) continue;
    if (n.ascendancyId && n.ascendancyId !== ascId) continue;
    const o = over[key] != null ? data.skillOverrides[over[key]] : null;
    const src = o || n;
    nodes.set(Number(key), {
      id: Number(key), name: src.name || '', kind: kindOf(n), x: n.x, y: n.y, group: n.group,
      cat: n.ascendancyId ? ascendancy : 'Passive tree', stats: (src.stats || []).map(plain),
      reminder: [], variants: [], icon: src.icon || n.icon || null, frame: frameOf(n), asc: !!n.ascendancyId, ascStart: !!n.isAscendancyStart,
    });
  }
  // the ascendancy, centred on the tree's middle and shrunk a little to fit inside the ring of class starts
  const ascAll = [...nodes.values()].filter((n) => n.asc);
  const box = (k) => (ascAll.length ? (Math.min(...ascAll.map((n) => n[k])) + Math.max(...ascAll.map((n) => n[k]))) / 2 : 0);
  const [ax, ay] = [box('x'), box('y')];
  const K = ASC_SCALE;
  for (const n of ascAll) { n.x = (n.x - ax) * K; n.y = (n.y - ay) * K; }
  const centre = (g, asc) => (asc ? { x: (g.x - ax) * K, y: (g.y - ay) * K } : g);
  const start = Object.values(data.nodes).find((n) => (n.classStartIndex || []).includes(ci))?.skill;
  const edges = [];
  for (const [key, n] of Object.entries(data.nodes)) {
    const A = nodes.get(Number(key));
    if (!A || n.hideConnection) continue;
    for (const to of n.out || []) {
      const B = nodes.get(Number(to));
      if (!B || A.asc !== B.asc || data.nodes[to].hideConnection) continue; // the class start's link to the ascendancy has no line
      const e = { a: A.id, b: B.id };
      const g = data.groups[n.group] && centre(data.groups[n.group], A.asc);
      if (A.group === B.group && n.orbit > 0 && n.orbit === data.nodes[to].orbit && g) {
        // on the group's circle: an arc, the short way round (canvas angles: from +x, clockwise)
        const a1 = Math.atan2(A.y - g.y, A.x - g.x);
        let d = Math.atan2(B.y - g.y, B.x - g.x) - a1;
        while (d > Math.PI) d -= 2 * Math.PI;
        while (d < -Math.PI) d += 2 * Math.PI;
        e.arc = { cx: g.x, cy: g.y, r: Math.hypot(A.x - g.x, A.y - g.y), a1, a2: a1 + d };
      }
      // shortcut: links between groups are straight lines; the game bends some (connections[].orbit), draw those if it looks off
      edges.push(e);
    }
  }
  return { main: { nodes: [...nodes.values()], edges, start, ascStart: ascAll.find((n) => n.ascStart)?.id ?? null, points: 123, sheets: {} } };
}

/** The export's sprite sheet (assets/skills.json + its picture as a data: URL) -> { normalActive: { url, coords: { icon: {x,y,w,h} } }, … } */
function sheetsFrom(json, url) {
  const out = {};
  for (const [key, f] of Object.entries(json?.frames || {})) {
    const i = key.indexOf(':');
    if (i < 0 || !f?.frame) continue;
    const kind = key.slice(0, i);
    (out[kind] ||= { url, coords: {} }).coords[key.slice(i + 1)] = f.frame;
  }
  return out;
}

/**
 * The class painting in the middle of the tree (assets/background-<class>.json): Class0 is the class, ClassN its
 * Nth ascendancy. -> { url, sx, sy, sw, sh, x, y, w, h } in tree units, or null.
 */
function backgroundOf(data, className, ascendancy, json, url) {
  const cls = data.classes.find((c) => c.name === className);
  const n = (cls?.ascendancies || []).findIndex((a) => a.name === ascendancy) + 1;
  const f = json?.frames?.[`class${className}:Class${n}`]?.frame || json?.frames?.[`class${className}:Class0`]?.frame;
  if (!f) return null;
  // shortcut: centred on the tree's middle at the sprites' half size; the class's image_offset is left out, use it if the art sits wrong
  return { url, sx: f.x, sy: f.y, sw: f.w, sh: f.h, x: -f.w, y: -f.h, w: f.w * 2, h: f.h * 2 };
}

/** What Path of Building PoE2 calls a class and ascendancy: { classIndex, ascId } (e.g. 4, 'Shadow2'). */
function classIds(data, className, ascendancy) {
  const classIndex = data.classes.findIndex((c) => c.name === className);
  if (classIndex < 0) throw new Error(`No class ${className} in the tree`);
  const ascId = (data.classes[classIndex].ascendancies || []).find((a) => a.name === ascendancy)?.id || '';
  return { classIndex, ascId };
}

module.exports = { classIds, drawData, plain, sheetsFrom, frameOf, backgroundOf };
