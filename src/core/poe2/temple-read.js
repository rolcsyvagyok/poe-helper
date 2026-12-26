'use strict';
/* PoE2: reads the Temple Console off a picture of the game: which room is on every tile and which cards were dealt.
   The console is drawn at the middle of the window and its cards at the left edge, everything sized by the window's
   height (measured at 2560x1440). Rooms are told apart by comparing with the game's own room pictures, in grey: a
   room not connected to the entrance is drawn without colour. Pure logic: pixels in, { tiles, hand } out. */
const { TILES, xy } = require('../../renderer/temple-plan');

// room picture (its name on the picture server) -> the planner's kind
const ICONS = {
  Garrison: 'garrison', ViperLegionBarracks: 'garrison', TranscendentBarracks: 'garrison', Commander: 'commander', Armoury: 'armoury',
  Smithy: 'smithy', GolemWorks: 'golem', Generator: 'generator', ViperSpymaster: 'spymaster', Synthflesh: 'synthflesh', FleshSurgeon: 'surgeon',
  AlchemyLab: 'alchemy', Thaumaturge: 'thaumaturge', Corruption: 'corruption', SacrificialChamber: 'sacrificial', Vault: 'vault',
  Architect: 'architect', AccessChamber: 'key', RewardCurrency: 'reward', RewardGem: 'reward', RewardSocketable: 'reward', RewardTablet: 'reward',
  RewardUnique: 'reward', RewardExtract: 'reward', BiomeWater: 'reward', BiomeMountain: 'reward', BiomeGrass: 'reward', BiomeForest: 'reward',
  BiomeSwamp: 'reward', BiomeDesert: 'reward',
};
// medallion picture -> what it is
const MEDALS = {
  PreventDeletionOfRoom: 'lock', LevelUpRoom: 'upgrade', IncreaseMaxTokens: 'crystals', IncreaseMaxMedallions: 'capacity', RerollRemainingRewardRoom: 'reroll',
  ExtraRewardRoom: 'reward', RerollRewardRoom: 'rewardReroll', RandomWaystoneModifier: 'modifier',
};
const STEP = [69.2, 59.7]; // half a tile across and down
const TITLE = { x: -240, y: 8, w: 480, h: 72 }; // round "Temple Console", x from the middle
// Windows' reader takes the ornament beside the last letters for part of them: "CONSOLË", "CONSOLĚ("
const isTitle = (text) => /temple\s*conso/i.test(text);
const DRAWN = 0.9; // and how big the console draws them
const SURE = 0.6; // how alike a picture has to be (1 = the same), and how far ahead of the next room
const AHEAD = 0.08;

/** A tile's middle in the picture. */
function tileAt(t, img) {
  const k = img.h / 1440; const [c, r] = xy(t);
  return [img.w / 2 + (c - r) * STEP[0] * k, (218 + (c + r) * STEP[1]) * k];
}
// the medallions at the right edge: two columns of three, the right one first
const medalAt = (i, img) => [img.w - (i < 3 ? 80 : 224) * img.h / 1440, (731 + 144 * (i % 3)) * img.h / 1440];
const cardAt = (i, img) => [377 * img.h / 1440, (338 + 144 * i) * img.h / 1440];

/** The pixel at x, y as [r, g, b]. img.data is BGRA. */
function px(img, x, y) {
  const i = (Math.round(y) * img.w + Math.round(x)) * 4;
  return [img.data[i + 2] || 0, img.data[i + 1] || 0, img.data[i] || 0];
}
const grey = ([r, g, b]) => 0.3 * r + 0.59 * g + 0.11 * b;
// how golden or brown a place is: the frames and paths are, the bare board and the stones aren't
const warm = ([r, , b]) => r - b;
/** The brightness between pixels (the pictures are drawn smaller than they are). */
function soft(img, x, y) {
  const x0 = Math.floor(x); const y0 = Math.floor(y); const fx = x - x0; const fy = y - y0;
  const g = (dx, dy) => grey(px(img, x0 + dx, y0 + dy));
  return (g(0, 0) * (1 - fx) + g(1, 0) * fx) * (1 - fy) + (g(0, 1) * (1 - fx) + g(1, 1) * fx) * fy;
}
/** The mean colour of a small square. */
function mean(img, x, y, half) {
  const s = [0, 0, 0]; let n = 0;
  for (let dy = -half; dy <= half; dy++) for (let dx = -half; dx <= half; dx++) { px(img, x + dx, y + dy).forEach((v, i) => { s[i] += v; }); n++; }
  return s.map((v) => v / n);
}

// a room picture cut down to the solid points that get compared: [dx, dy, grey]
const N = 3;
function template({ w, h, data }) { // data: RGBA
  const pts = [];
  for (let y = 1; y < h; y += N) for (let x = 1; x < w; x += N) {
    const i = (y * w + x) * 4;
    if (data[i + 3] > 200) pts.push([x - w / 2, y - h / 2, grey([data[i], data[i + 1], data[i + 2]])]);
  }
  return pts;
}
function alike(img, x, y, k, pts) {
  let a = 0, b = 0, aa = 0, bb = 0, ab = 0;
  for (const [dx, dy, v] of pts) { const s = soft(img, x + dx * k, y + dy * k); a += v; b += s; aa += v * v; bb += s * s; ab += v * s; }
  const n = pts.length; const va = aa - a * a / n; const vb = bb - b * b / n;
  return va > 0 && vb > n * 4 ? (ab - a * b / n) / Math.sqrt(va * vb) : 0;
}
/** The room at a place: its kind, or 'unknown' when no picture is alike enough. */
function match(img, x, y, templates) {
  const k = img.h / 1440;
  const at = (pts, dx, dy) => alike(img, x + dx * k, y + dy * k, k * DRAWN, pts);
  const rough = Object.entries(templates).filter(([icon]) => ICONS[icon]).map(([icon, pts]) => [Math.max(at(pts, 0, 0), at(pts, 0, -2), at(pts, -1, -1)), icon]).sort((a, b) => b[0] - a[0]).slice(0, 5);
  const fine = rough.map(([, icon]) => {
    let score = 0;
    for (let dy = -3; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) score = Math.max(score, at(templates[icon], dx, dy));
    return { icon, kind: ICONS[icon], score };
  }).sort((a, b) => b.score - a.score);
  const other = fine.find((f) => f.kind !== fine[0].kind);
  const sure = fine[0].score >= SURE && fine[0].score - (other?.score || 0) >= AHEAD;
  return { ...fine[0], other, kind: sure ? fine[0].kind : 'unknown' };
}

/** A room's golden frame round a place: at least 3 of its 4 corners. */
function framed(img, x, y) {
  const k = img.h / 1440;
  return [[-54, 0], [54, 0], [0, -46], [0, 46]].filter(([cx, cy]) => {
    let top = 0;
    for (let d = -4; d <= 4; d += 2) for (let e = -4; e <= 4; e += 2) top = Math.max(top, warm(mean(img, x + (cx + d) * k, y + (cy + e) * k, 1)));
    return top > 22;
  }).length >= 3;
}
/** Is there a picture in the frame? Rooms measure 42 to 60, a bare tile about 2. */
function busy(img, x, y) {
  const k = img.h / 1440; const v = [];
  for (let dy = -20; dy <= 20; dy += 2) for (let dx = -20; dx <= 20; dx += 2) v.push(grey(px(img, x + dx * k, y + dy * k)));
  const m = v.reduce((a, b) => a + b, 0) / v.length;
  return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length) > 20;
}
const brown = (img, x, y) => { const m = mean(img, x, y, Math.max(1, Math.round(4 * img.h / 1440))); return warm(m) >= 5 && m[0] > 15 && m[1] < m[0]; };

/** The medallion at a place: 'lock', 'room:commander', …, 'unknown', or null for an empty place. */
function medal(img, x, y, templates) {
  const k = img.h / 1440;
  const best = Object.keys(MEDALS).filter((n) => templates[n]).map((n) => {
    let score = 0;
    for (let dy = 10; dy <= 14; dy++) for (let dx = -2; dx <= 2; dx++) score = Math.max(score, alike(img, x + dx * k, y + dy * k, k * DRAWN, templates[n])); // their pictures have a stand, so the middle is lower
    return [score, MEDALS[n]];
  }).sort((a, b) => b[0] - a[0])[0];
  if (best?.[0] >= 0.85) return best[1];
  if (!framed(img, x, y) || !busy(img, x, y)) return best?.[0] >= 0.7 ? best[1] : null;
  const { kind } = match(img, x, y, templates);
  return kind === 'unknown' ? kind : `room:${kind}`;
}

/** A path with the sides it opens on: where its floor runs out to the tile's edge. */
function pathAt(img, x, y) {
  const k = img.h / 1440;
  return `path-${[['N', 22, -19], ['E', 22, 19], ['S', -22, 19], ['W', -22, -19]].filter(([, dx, dy]) => brown(img, x + dx * k, y + dy * k)).map(([d]) => d).join('')}`;
}

/** What the console shows: { tiles: { E9: 'path-NESW', … }, hand: ['vault', 'path-WE', null, …] } (hand: the six card places from the top down),
    medals: ['lock', 'room:commander', null, …] (six places) }.
    lit: the tiles that light up while you hold a card, empty with none in hand. */
function readConsole(img, templates) {
  const tiles = {}; const hand = []; const lit = [];
  for (const t of TILES) {
    const [x, y] = tileAt(t, img);
    if (framed(img, x, y)) {
      if (!busy(img, x, y)) { lit.push(t); continue; }
      tiles[t] = match(img, x, y, templates).kind;
    } else if (brown(img, x, y)) tiles[t] = pathAt(img, x, y);
  }
  for (let i = 0; i < 6; i++) {
    const [x, y] = cardAt(i, img);
    if (framed(img, x, y)) { hand.push(match(img, x, y, templates).kind); continue; }
    if (!brown(img, x, y)) { hand.push(null); continue; }
    hand.push(pathAt(img, x, y));
  }
  const medals = [0, 1, 2, 3, 4, 5].map((i) => medal(img, ...medalAt(i, img), templates));
  return { tiles, hand, medals, lit };
}

module.exports = { ICONS, MEDALS, medalAt, TITLE, isTitle, tileAt, cardAt, template, match, framed, brown, readConsole };
