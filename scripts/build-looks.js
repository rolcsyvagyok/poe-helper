'use strict';
// Writes src/renderer/looks.css: the themes of the main window and the Alt+E window (each a scene, a menu divider, its own shapes and
// headings), on top of Midnight's layout in styles.css. All art is drawn here, no game assets.
// node scripts/build-looks.js
const fs = require('fs');
const path = require('path');

let seed = 7;
const R = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };
const n = (x) => Math.round(x * 10) / 10;
const svg = (w, h, body, attrs = '') => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}' ${attrs}>${body}</svg>`)
  .replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%3A/g, ':').replace(/%2F/g, '/').replace(/%27/g, "'").replace(/%2C/g, ',')}")`;
const tile = (w, h, body) => svg(w, h, body, `width='${w}' height='${h}'`);
const land = (body) => svg(1600, 400, body, "preserveAspectRatio='xMidYMax slice'");
const P = (d, fill, more = '') => `<path fill='${fill}' d='${d}' ${more}/>`;

// ---------- shared shapes ----------
function taper(pts, w0, w1) {
  const L = [], Q = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[Math.max(0, i - 1)], q = pts[Math.min(pts.length - 1, i + 1)];
    const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * i / (pts.length - 1)) / 2;
    L.push([pts[i][0] - dy / l * w, pts[i][1] + dx / l * w]);
    Q.unshift([pts[i][0] + dy / l * w, pts[i][1] - dx / l * w]);
  }
  return 'M' + [...L, ...Q].map((p) => `${n(p[0])} ${n(p[1])}`).join('L') + 'Z';
}
function ridge(y, amp, step) {
  let p = `M0 400L0 ${y}`;
  for (let x = 0; x <= 1600; x += R(step * 0.5, step * 1.4)) p += `L${n(x)} ${n(y - R(0, amp) * (R(0, 1) > 0.8 ? 1.8 : 1))}`;
  return `${p}L1600 ${y}L1600 400Z`;
}
const hillY = (y, amp, len, ph, x) => y - amp * (Math.sin(x / len + ph) + 0.5 * Math.sin(x / len * 2.3 + ph * 2));
const hill = (...a) => { let p = 'M0 400'; for (let x = 0; x <= 1600; x += 20) p += `L${x} ${n(hillY(...a, x))}`; return `${p}L1600 400Z`; };
const stars = (w, h, count, color, max = 1.7) => {
  let s = '';
  for (let i = 0; i < count; i++) s += `<circle cx='${n(R(0, w))}' cy='${n(R(0, h))}' r='${n(R(0.5, max))}' opacity='${n(R(0.2, 0.8))}'/>`;
  return tile(w, h, `<g fill='${color}'>${s}</g>`);
};

// ---------- Breach: hands on the horizon, a torn rift ----------
function hand(x, base, h, lean, s) {
  const top = base - h, wx = x + lean, arm = [];
  for (let i = 0; i <= 5; i++) { const t = i / 5; arm.push([x + lean * t * t + Math.sin(t * 3) * s * 3, base - h * t]); }
  let d = taper(arm, s * 15, s * 7.5) + taper([[wx, top + s * 3], [wx + lean * 0.04, top - s * 6], [wx + lean * 0.06, top - s * 13]], s * 9, s * 14);
  const dir = lean >= 0 ? 1 : -1;
  [[-1.05, 0.8], [-0.5, 1.2], [-0.08, 1.32], [0.34, 1.2], [0.95, 0.78]].forEach(([a, len], i) => {
    const L = s * 17 * len;
    let ang = -Math.PI / 2 + a * 0.75 + dir * 0.12, cx = wx + (i - 2) * s * 3, cy = top - s * 11;
    const p = [[cx, cy]];
    for (let k = 0; k < 3; k++) { cx += Math.cos(ang) * L / 3; cy += Math.sin(ang) * L / 3; p.push([cx, cy]); ang += (i < 2 ? 1 : i > 2 ? -1 : dir * 0.5) * 0.42; }
    d += taper(p, s * 4, s * 1.2);
  });
  return d;
}
const hands = (list, base) => list.map(([x, h, l, s]) => hand(x, base, h, l, s)).join('');
const breachLand = land(
  P(hands([[470, 120, 14, 1.5], [690, 92, -18, 1.2], [905, 150, 20, 1.8], [1120, 100, -14, 1.3], [1330, 135, 16, 1.6], [1520, 105, -20, 1.4]], 330), '#7a1f7d', "opacity='.75'") + P(ridge(330, 26, 46), '#7a1f7d')
  + P(hands([[330, 105, 20, 2.1], [590, 80, -22, 1.8], [1010, 90, 24, 1.9], [1235, 150, -28, 2.7], [1450, 95, 20, 2.1]], 385), '#2a0a3d') + P(ridge(384, 20, 38), '#2a0a3d'));
const breachSky = stars(900, 520, 70, '#ffc4ee');
const mid = [], W = [];
for (let y = 0; y <= 1000; y += R(22, 50)) { mid.push([20 + R(-7, 7), y]); W.push(R(0.6, 1) * (R(0, 1) > 0.7 ? 9 : 3.2)); }
mid.push([20, 1000]); W.push(2);
const tear = (k) => 'M' + mid.map((p, i) => `${n(p[0] - W[i] * k)} ${n(p[1])}`).join('L') + 'L' + mid.map((p, i) => `${n(p[0] + W[i] * k)} ${n(p[1] + 6)}`).reverse().join('L') + 'Z';
const rift = svg(40, 1000, P(tear(1.7), '#6d1c8f') + P(tear(1), '#e23fae') + P(tear(0.35), '#ffd0f1'), "preserveAspectRatio='none'");

// ---------- Ritual (id midnight): a moonlit wood, something antlered on the hill (the standing stones are in the Overview picture) ----------
// plain rune-like marks, each in a 10 x 16 box
const RUNES = ['M2 0V16M2 2L9 7L2 11', 'M5 0V16M0 5L5 0L10 5', 'M2 0V16M2 4L9 0M2 10L9 6', 'M0 0L10 16M10 0L0 16', 'M5 0V16M0 11L5 16L10 11M1 6H9', 'M2 16V0L9 6L2 9L9 16'];
const runes = (x, y, s, list, gap = 22) => `<g transform='translate(${x} ${y}) scale(${s})'>${list.map((k, i) => `<path d='${RUNES[k]}' transform='translate(0 ${i * gap})'/>`).join('')}</g>`;
function pine(x, y, h) {
  let d = '';
  for (let i = 0; i < 4; i++) { const t = i / 4, w = h * (0.1 + 0.16 * t), top = y - h + h * 0.8 * t; d += `M${n(x)} ${n(top)}L${n(x + w)} ${n(top + h * 0.34)}L${n(x - w)} ${n(top + h * 0.34)}Z`; }
  return d;
}
/** Pines along a hill; none between clear[0] and clear[1]. */
const pines = (args, count, lo, hi, clear = [0, 0]) => { let d = ''; for (let i = 0; i < count; i++) { const x = R(0, 1600), h = R(lo, hi); if (x < clear[0] || x > clear[1]) d += pine(x, hillY(...args, x) + 4, h); } return d; };
/** A rough standing stone, broken at the top. */
const stone = (x, base, w, h, lean) => `M${n(x - w / 2)} ${base}L${n(x - w * 0.46 + lean * 0.6)} ${n(base - h * 0.6)}L${n(x - w * 0.36 + lean)} ${n(base - h * 0.93)}L${n(x + lean)} ${n(base - h)}L${n(x + w * 0.4 + lean)} ${n(base - h * 0.86)}L${n(x + w * 0.47 + lean * 0.5)} ${n(base - h * 0.45)}L${n(x + w / 2)} ${base}Z`;
const stones = (list) => list.map((s) => stone(...s)).join('');
/** The antlered one: a long cloak, a narrow head, branching antlers. */
function king(x, y, h) {
  let d = `M${n(x - h * 0.2)} ${y}Q${n(x - h * 0.1)} ${n(y - h * 0.3)} ${n(x - h * 0.1)} ${n(y - h * 0.42)}Q${n(x - h * 0.07)} ${n(y - h * 0.5)} ${n(x - h * 0.02)} ${n(y - h * 0.5)}L${n(x - h * 0.035)} ${n(y - h * 0.57)}L${x} ${n(y - h * 0.62)}L${n(x + h * 0.035)} ${n(y - h * 0.57)}L${n(x + h * 0.02)} ${n(y - h * 0.5)}Q${n(x + h * 0.07)} ${n(y - h * 0.5)} ${n(x + h * 0.1)} ${n(y - h * 0.42)}Q${n(x + h * 0.1)} ${n(y - h * 0.3)} ${n(x + h * 0.2)} ${y}Z`;
  for (const s of [-1, 1]) {
    const at = (a, b) => [x + s * h * a, y - h * b];
    d += taper([at(0.015, 0.6), at(0.07, 0.67), at(0.15, 0.7), at(0.2, 0.78), at(0.2, 0.9), at(0.16, 1)], h * 0.028, 1);
    for (const t of [[[0.07, 0.67], [0.07, 0.75], [0.05, 0.82]], [[0.15, 0.7], [0.13, 0.79], [0.1, 0.87]], [[0.2, 0.78], [0.26, 0.83], [0.28, 0.91]], [[0.15, 0.7], [0.22, 0.7], [0.27, 0.74]]]) d += taper(t.map((p) => at(...p)), h * 0.018, 0.8);
  }
  return d;
}
const mBack = [300, 26, 230, 1.1], mMid = [345, 20, 180, 3.6], mFront = [388, 8, 140, 0.4];
const ritualLand = land(`<radialGradient id='g'><stop offset='.4' stop-color='#9fb6e0' stop-opacity='.45'/><stop offset='1' stop-color='#9fb6e0' stop-opacity='0'/></radialGradient><radialGradient id='r'><stop offset='0' stop-color='#a9c8ff' stop-opacity='.75'/><stop offset='1' stop-color='#6f9cf0' stop-opacity='0'/></radialGradient><linearGradient id='p' x1='0' y1='1' x2='0' y2='0'><stop offset='0' stop-color='#b9d2ff' stop-opacity='.6'/><stop offset='1' stop-color='#8fb8ff' stop-opacity='0'/></linearGradient>`
  + `<g transform='translate(-40)'><circle cx='1330' cy='130' r='130' fill='url(#g)'/><circle cx='1330' cy='130' r='66' fill='#d5e0f3'/><g fill='#b3c1da' opacity='.55'><path d='M1296 96q30 -14 44 8q-6 26 -30 22q-22 -8 -14 -30Z'/><path d='M1334 142q26 -8 38 12q-8 24 -30 20q-18 -12 -8 -32Z'/><circle cx='1300' cy='152' r='8'/></g></g>`
  + P(hill(...mBack), '#1b2333') + P(pines(mBack, 60, 16, 34), '#1b2333') + P(hill(...mMid), '#111722') + P(pines(mMid, 46, 34, 62, [930, 1430]), '#111722')
  + `<ellipse cx='1180' cy='352' rx='330' ry='70' fill='url(#r)' opacity='.55'/>` + P(king(1290, 366, 218), '#06090f', "stroke='#8fb8ff' stroke-opacity='.35' stroke-width='1.500'") + `<g fill='#e6f0ff'><circle cx='1284' cy='247' r='2.600'/><circle cx='1296' cy='247' r='2.600'/></g>`
  + `<g fill='none' stroke='#a9c8ff' stroke-width='2'>${[[980, 352, 0], [1068, 362, 3], [1500, 356, 5]].map(([x, y, k]) => runes(x - 5, y - 52, 1, [k])).join('')}</g>`
  + P(hill(...mFront), '#07090e') + P(pines(mFront, 30, 60, 120, [900, 1460]), '#07090e'));
const ritualSky = stars(1000, 600, 60, '#dfe8fb', 1.4);
const runeLine = tile(32, 144, `<path d='M16 0V44M16 72V116M16 140V144' stroke='#8fb8ff' stroke-width='2' opacity='.75'/><g fill='none' stroke='#dfe9ff' stroke-width='2.200'>${runes(11, 50, 1, [0])}${runes(11, 120, 1, [2])}</g>`);

// ---------- Expedition (id hideout): a dig camp at dusk ----------
const lantern = (x, len, s) => `<path d='M${x} 0V${len}' stroke='#3d2c18' stroke-width='3' stroke-dasharray='7 3'/><g transform='translate(${x} ${len}) scale(${s})'><circle cy='26' r='120' fill='url(#l)'/><path d='M-11 8h22l5 34h-32Z' fill='#ffcf7a'/><path d='M-3 36q-6 -12 3 -22q9 10 3 22Z' fill='#fff3d0'/><path d='M-14 8l14 -13l14 13ZM-19 42h38v6h-38ZM-1.5 8h3v34h-3Z' fill='#2a1c0e'/></g>`;
const lamps = svg(1600, 300, `<radialGradient id='l'><stop offset='0' stop-color='#ffb34d' stop-opacity='.55'/><stop offset='1' stop-color='#ffb34d' stop-opacity='0'/></radialGradient>${lantern(560, 40, 1)}${lantern(1010, 78, 1.25)}${lantern(1490, 52, 1.1)}`, "preserveAspectRatio='xMidYMin slice'");
const crate = (x, y, s) => `<path d='M${x} ${y - s}h${s}v${s}h${-s}Z' fill='#33210f'/><path d='M${x + 4} ${y - s + 4}h${s - 8}v${s - 8}h${8 - s}ZL${x + s - 4} ${y - 4}M${x + s - 4} ${y - s + 4}L${x + 4} ${y - 4}' fill='none' stroke='#6b4a24' stroke-width='3'/>`;
/** A powder keg with a burning fuse. */
const keg = (x, y, s) => `<path d='M${x} ${n(y - s * 1.3)}q${s / 2} -7 ${s} 0q${n(s * 0.18)} ${n(s * 0.65)} 0 ${n(s * 1.3)}h${-s}q${n(-s * 0.18)} ${n(-s * 0.65)} 0 ${n(-s * 1.3)}Z' fill='#4a2a10'/><path d='M${x - 4} ${n(y - s * 1.02)}h${s + 8}M${x - 4} ${n(y - s * 0.28)}h${s + 8}' stroke='#c08a3e' stroke-width='3'/><path d='M${n(x + s * 0.32)} ${n(y - s * 0.82)}l${n(s * 0.36)} ${n(s * 0.34)}m0 ${n(-s * 0.34)}l${n(-s * 0.36)} ${n(s * 0.34)}' stroke='#ffc163' stroke-width='3'/><path d='M${x + s / 2} ${n(y - s * 1.38)}q2 -14 14 -15' fill='none' stroke='#c9b48a' stroke-width='2.500'/><circle cx='${x + s / 2 + 15}' cy='${n(y - s * 1.38 - 15)}' r='13' fill='url(#f)'/><circle cx='${x + s / 2 + 15}' cy='${n(y - s * 1.38 - 15)}' r='3' fill='#fff0c0'/>`;
/** A pole with a torn pennant, marking where to blow the ground up. */
const marker = (x, y, h) => `<path d='M${x} ${y}V${y - h}' stroke='#20150b' stroke-width='4'/><path d='M${x} ${y - h}l34 7l-12 7l10 8l-32 4Z' fill='#c8742a'/>`;
const tent = (x, y, w, h) => P(`M${x} ${y}L${x + w * 0.5} ${y - h}L${x + w} ${y}Z`, '#20150b') + P(`M${n(x + w * 0.36)} ${y}L${x + w * 0.5} ${y - h}L${n(x + w * 0.6)} ${y}Z`, '#5c3712') + `<path d='M${x + w * 0.5} ${y - h}l-6 -14M${x + w * 0.5} ${y - h}l8 -14' stroke='#20150b' stroke-width='4'/>`;
const fire = (x, y) => `<g transform='translate(${x} ${y})'><circle cy='-20' r='230' fill='url(#f)'/><path d='M-30 0q-14 -34 8 -56q2 18 12 20q-6 -34 16 -60q0 32 16 44q8 -8 6 -22q22 34 4 74Z' fill='#e8731c'/><path d='M-18 0q-6 -24 12 -42q4 14 10 12q16 14 8 30Z' fill='#ffd06a'/><path d='M-46 -4l88 12M46 -4l-88 12' stroke='#2a1a0b' stroke-width='11' stroke-linecap='round'/></g>`;
// the ship that brought them, drawn up on the shore (the rune stone is in the Overview picture)
const ship = `<circle cx='1130' cy='250' r='190' fill='url(#f)' opacity='.5'/><path d='M1130 330V96' stroke='#191007' stroke-width='9'/>${P('M1006 118H1254Q1236 190 1250 262Q1130 288 1010 262Q1024 190 1006 118Z', '#7a4416')}${P('M1047 118Q1058 190 1050 270L1090 275Q1098 190 1088 118ZM1170 118Q1162 190 1168 275L1208 270Q1202 190 1212 118Z', '#4a260c')}<path d='M996 116H1264' stroke='#191007' stroke-width='7' stroke-linecap='round'/><path d='M1130 98L918 314M1130 98L1344 314' stroke='#191007' stroke-width='2'/>`
  + P('M884 246Q868 222 890 208Q912 202 914 222Q908 214 900 218Q892 228 908 246Q930 300 990 312H1270Q1330 300 1352 246Q1360 222 1378 214Q1376 236 1370 262Q1352 340 1290 372H970Q908 342 884 246Z', '#1d120a') + `<path d='M916 286Q940 322 990 332H1270Q1322 322 1346 286M934 318Q956 346 1000 352H1262Q1306 346 1328 318' fill='none' stroke='#8a6330' stroke-width='2' opacity='.7'/>` + [960, 1015, 1070, 1125, 1180, 1235, 1290].map((x, i) => `<circle cx='${x}' cy='${n(318 - Math.abs(i - 3) * -1 - (i % 6 ? 0 : 8))}' r='19' fill='${i % 2 ? '#a85f20' : '#5c3712'}' stroke='#191007' stroke-width='3'/><circle cx='${x}' cy='${n(318 - Math.abs(i - 3) * -1 - (i % 6 ? 0 : 8))}' r='5' fill='#c79a4b'/>`).join('');
const expeditionLand = land(`<radialGradient id='f'><stop offset='0' stop-color='#ff9a3d' stop-opacity='.65'/><stop offset='1' stop-color='#ff7a1d' stop-opacity='0'/></radialGradient>${P(hill(318, 10, 210, 2), '#1a120a')}${tent(1440, 356, 210, 138)}${tent(330, 350, 170, 106)}${marker(760, 352, 92)}${marker(560, 350, 70)}${ship}${fire(1460, 372)}${P(hill(374, 5, 160, 1), '#100b06')}${keg(1282, 386, 36)}${keg(1052, 386, 34)}${keg(700, 378, 34)}${crate(640, 380, 42)}${keg(1006, 388, 30)}`);
const embers = stars(700, 620, 34, '#ffb45c', 1.8);
const chain = tile(32, 48, "<g fill='none' stroke='#9a773f' stroke-width='3.4'><ellipse cx='16' cy='24' rx='6' ry='13'/><path d='M16 0V14M16 34V48' stroke='#d0a455' stroke-width='5' stroke-linecap='round'/><path d='M11.5 19q1 -6 4.500 -6' stroke='#f0d49a' stroke-width='1.500'/></g>");

// ---------- Incursion (id vaal): pyramids under a blood eclipse ----------
// (its own seed, so changing the scenes above leaves the rest as they are)
seed = 2059346912;
function pyramid(x, base, w, h, steps, fill, light) {
  let d = '';
  for (let i = 0; i < steps; i++) { const half = w / 2 * (1 - i / steps * 0.82); d += `M${n(x - half)} ${base}V${n(base - h * (i + 1) / steps)}H${n(x + half)}V${base}Z`; }
  const top = base - h, tw = w * 0.1;
  return P(`${d}M${n(x - tw)} ${n(top)}v${n(-h * 0.13)}h${n(tw * 2)}v${n(h * 0.13)}ZM${n(x - tw * 1.25)} ${n(top - h * 0.17)}h${n(tw * 2.5)}v${n(h * 0.04)}h${n(-tw * 2.5)}Z`, fill)
    + P(`M${n(x - tw * 0.35)} ${n(top)}v${n(-h * 0.085)}h${n(tw * 0.7)}v${n(h * 0.085)}Z`, light)
    + P(`M${n(x - w * 0.045)} ${base}L${n(x - w * 0.03)} ${n(top)}h${n(w * 0.06)}L${n(x + w * 0.045)} ${base}Z`, light, "opacity='.13'");
}
function rays(cx, cy) {
  let d = '';
  for (let i = 0; i < 40; i++) {
    const a = i / 40 * Math.PI * 2 + R(-0.05, 0.05), l = R(95, 150), at = (ang, r) => `${n(cx + Math.cos(ang) * r)} ${n(cy + Math.sin(ang) * r)}`;
    d += `M${at(a - 0.022, 74)}L${at(a, l)}L${at(a + 0.022, 74)}Z`;
  }
  return P(d, '#ff5a3c', "opacity='.4'");
}
const vaalLand = land(`<radialGradient id='c'><stop offset='.48' stop-color='#ff4a2e' stop-opacity='.9'/><stop offset='.65' stop-color='#d01f1f' stop-opacity='.4'/><stop offset='1' stop-color='#a31d24' stop-opacity='0'/></radialGradient><circle cx='1140' cy='160' r='158' fill='url(#c)'/>${rays(1140, 160)}<circle cx='1140' cy='160' r='74' fill='#120405' stroke='#ffb08a' stroke-width='3'/>`
  + pyramid(560, 340, 330, 120, 6, '#4a1014', '#ff7a4a') + pyramid(1480, 340, 360, 110, 6, '#4a1014', '#ff7a4a') + pyramid(830, 346, 220, 76, 5, '#4a1014', '#ff7a4a') + P(ridge(344, 10, 40), '#4a1014')
  + pyramid(1140, 384, 600, 165, 8, '#1c0608', '#ff5a3c') + pyramid(360, 384, 300, 104, 6, '#1c0608', '#ff5a3c') + P(ridge(382, 12, 30), '#1c0608'));
const ash = stars(800, 600, 40, '#ff8a70', 1.5);
const glyph = tile(32, 64, "<path d='M4 0V64M28 0V64' stroke='#6a1a1e' stroke-width='2'/><path d='M10 0V12H22V24H14V32M22 32V44H10V64' fill='none' stroke='#f04a3e' stroke-width='3'/><path d='M14 32H22' stroke='#f04a3e' stroke-width='3'/>");

// ---------- Delirium (id dark): a dead wood in the fog, hung with splinters of mirror ----------
/** A splinter of mirror: a shimmering face (gradient s0, s1 or s2) and a dark one. */
function splinter(x, y, s, turn, k = 0) {
  return `<g transform='translate(${n(x)} ${n(y)}) rotate(${n(turn)}) scale(${n(s)})'><path d='M0 -10L5 -1L1 11L-4 2Z' fill='#3b4468'/><path d='M0 -10L5 -1L-4 2Z' fill='url(#s${k})'/></g>`;
}
const shimmer = [['#f4fdff', '#7fe0ee'], ['#f5f0ff', '#a48cf5'], ['#dffcff', '#8f9bf7']].map(([a, b], i) => `<linearGradient id='s${i}' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${a}'/><stop offset='1' stop-color='${b}'/></linearGradient>`).join('');
function deliriumLand() {
  seed = 2084806829;
  const mist = (y, h, o) => `<path d='M0 ${y}H1600V${y + h}H0Z' fill='url(#m)' opacity='${o}'/>`;
  const bare = (x, y, h, dir) => { // a bare tree: a trunk and crooked branches
    let d = taper([[x, y], [x + dir * h * 0.06, y - h * 0.4], [x - dir * h * 0.02, y - h * 0.72], [x + dir * h * 0.08, y - h]], h * 0.085, 1);
    for (const [t, l, up] of [[0.4, 0.42, 0.28], [0.52, -0.36, 0.26], [0.66, 0.3, 0.22], [0.76, -0.24, 0.2], [0.86, 0.16, 0.1]]) { const bx = x + dir * h * 0.03, by = y - h * t; d += taper([[bx, by], [bx + dir * l * h * 0.5, by - up * h * 0.3], [bx + dir * l * h * 0.75, by - up * h * 0.9], [bx + dir * l * h, by - up * h]], h * 0.035, 0.8); }
    return d;
  };
  const ghost = (x, y, h) => `M${n(x - h * 0.15)} ${y}L${n(x - h * 0.13)} ${n(y - h * 0.62)}Q${n(x - h * 0.11)} ${n(y - h * 0.78)} ${n(x - h * 0.05)} ${n(y - h * 0.8)}Q${n(x - h * 0.09)} ${n(y - h)} ${x} ${y - h}Q${n(x + h * 0.09)} ${n(y - h)} ${n(x + h * 0.05)} ${n(y - h * 0.8)}Q${n(x + h * 0.11)} ${n(y - h * 0.78)} ${n(x + h * 0.13)} ${n(y - h * 0.62)}L${n(x + h * 0.15)} ${y}Z`;
  const ghosts = [[1010, 338, 100], [1090, 332, 76], [1300, 338, 112], [1390, 332, 78], [700, 338, 92], [430, 336, 74]];
  const eyes = ghosts.map(([x, y, h]) => `<circle cx='${n(x - h * 0.03)}' cy='${n(y - h * 0.9)}' r='${n(h * 0.018)}'/><circle cx='${n(x + h * 0.03)}' cy='${n(y - h * 0.9)}' r='${n(h * 0.018)}'/>`).join('');
  let bits = '';
  for (let i = 0; i < 34; i++) bits += splinter(R(700, 1590), R(40, 300), R(0.5, 2.2), R(0, 360), i % 3);
  // the big ones stand in the ground
  const stuck = [[880, 398, 7.5, 14], [936, 400, 4.6, -22], [1190, 402, 9.5, -10], [1252, 402, 5.6, 24], [1476, 400, 8, 12], [560, 400, 5.4, -14]].map(([x, y, s, a], i) => splinter(x, y - s * 6, s, a, i % 3)).join('');
  return land(`${shimmer}<linearGradient id='m' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#b9c3f2' stop-opacity='0'/><stop offset='1' stop-color='#b9c3f2' stop-opacity='.34'/></linearGradient><radialGradient id='h'><stop offset='0' stop-color='#c9f4ff' stop-opacity='.75'/><stop offset='.4' stop-color='#8f9bf7' stop-opacity='.35'/><stop offset='1' stop-color='#8f7bf0' stop-opacity='0'/></radialGradient>`
    + `<ellipse cx='1180' cy='290' rx='560' ry='285' fill='url(#h)'/>`
    + P(hill(304, 16, 260, 0.6), '#39426a') + P(bare(820, 312, 190, 1) + bare(1190, 306, 230, -1) + bare(1500, 306, 210, -1) + bare(560, 306, 170, 1) + bare(330, 306, 150, -1), '#39426a') + mist(150, 250, 1)
    + P(ghosts.map((g) => ghost(...g)).join(''), '#222945') + `<g fill='#dffcff'>${eyes}</g>` + P(hill(336, 10, 190, 2.2), '#222945') + mist(250, 150, 0.8) + bits
    + P(bare(960, 388, 270, 1) + bare(1560, 396, 300, -1) + bare(90, 400, 220, 1), '#10142a') + P(hill(376, 8, 150, 1.4), '#10142a') + stuck + mist(340, 60, 0.35));
}
function shardSky() {
  let s = '';
  for (let i = 0; i < 22; i++) s += splinter(R(20, 880), R(20, 680), R(0.25, 0.7), R(0, 360), i % 3);
  return tile(900, 700, `${shimmer}<g opacity='.5'>${s}</g>`);
}
const crackLine = tile(32, 180, "<linearGradient id='c' x1='0' y1='0' x2='0' y2='180' gradientUnits='userSpaceOnUse'><stop offset='0' stop-color='#8fe6f2'/><stop offset='.5' stop-color='#b9a5ff'/><stop offset='1' stop-color='#8fe6f2'/></linearGradient><g fill='none' stroke-linejoin='bevel'><path d='M16 0L13 22L19 40L11 66L20 88L15 110L21 132L12 156L16 180M19 40L29 52M11 66L2 76M20 88L30 94M15 110L4 122M21 132L28 146' stroke='#10142a' stroke-width='5'/><path d='M16 0L13 22L19 40L11 66L20 88L15 110L21 132L12 156L16 180' stroke='url(#c)' stroke-width='2.400'/><path d='M19 40L29 52M11 66L2 76M20 88L30 94M15 110L4 122M21 132L28 146' stroke='url(#c)' stroke-width='1.300' opacity='.75'/></g>");

// ---------- Abyss: a glowing chasm between claws of rock ----------
/** A claw of rock that bends over towards its tip. */
function claw(x, base, h, bend, w) {
  const p = [];
  for (let i = 0; i <= 7; i++) { const t = i / 7; p.push([x + bend * t * t, base - h * Math.sin(t * 1.45)]); }
  return taper(p, w, 1);
}
/** A crack in the ground, winding from far (narrow) to near (wide). */
function crack(x0, y0, x1, y1, w, steps) {
  const l = [], r = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, y = y0 + (y1 - y0) * t * t, x = x0 + (x1 - x0) * t + (i ? R(-0.12, 0.12) * w * t : 0), half = w / 2 * (0.04 + t * t);
    l.push([x - half * R(0.8, 1.2), y]); r.unshift([x + half * R(0.8, 1.2), y]);
  }
  return 'M' + [...l, ...r].map((p) => `${n(p[0])} ${n(p[1])}`).join('L') + 'Z';
}
function abyssLand() {
  seed = 2016045003;
  const claws = (list) => list.map((c) => claw(...c)).join('');
  const main = crack(1120, 322, 1090, 402, 330, 14);
  const side = crack(720, 346, 560, 402, 70, 7) + crack(1390, 344, 1500, 402, 80, 7) + crack(300, 356, 220, 402, 44, 6);
  const eyes = [[842, 300], [905, 312], [1268, 298], [1322, 310], [452, 316], [1545, 306]].map(([x, y]) => `<path d='M${x} ${y}l9 5l-6 1ZM${x + 23} ${y}l-9 5l6 1Z'/>`).join('');
  return land(`<radialGradient id='a'><stop offset='0' stop-color='#5dffc0' stop-opacity='.6'/><stop offset='.4' stop-color='#1fae86' stop-opacity='.28'/><stop offset='1' stop-color='#1fae86' stop-opacity='0'/></radialGradient>`
    + `<linearGradient id='b' x1='0' y1='1' x2='0' y2='0'><stop offset='0' stop-color='#7dffcf' stop-opacity='.5'/><stop offset='.8' stop-color='#2fd3a0' stop-opacity='0'/></linearGradient>`
    + `<linearGradient id='d' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#e4fff3'/><stop offset='.45' stop-color='#4ff0b4'/><stop offset='1' stop-color='#0c6b52'/></linearGradient>`
    + `<ellipse cx='1120' cy='330' rx='520' ry='250' fill='url(#a)'/>`
    + P('M1096 330L1010 20H1070L1112 330ZM1112 330L1100 0H1160L1126 330ZM1128 330L1200 40H1270L1144 330Z', 'url(#b)')
    + P(claws([[250, 340, 120, 40, 34], [520, 340, 90, -34, 28], [700, 335, 150, 60, 40], [1420, 335, 170, -70, 44], [1560, 340, 110, -40, 32]]), '#0f3f36', "opacity='.8'") + P(ridge(322, 24, 44), '#0f3f36')
    + P(claws([[905, 350, 250, 130, 46], [850, 352, 160, 90, 34], [1330, 350, 230, -120, 46], [1392, 352, 140, -74, 32], [420, 356, 130, 56, 34], [80, 356, 170, 70, 42]]), '#071d1a') + P(ridge(336, 9, 36), '#071d1a')
    + `<g fill='#8dffd6'>${eyes}</g>` + P(main + side, 'url(#d)', "stroke='#2fd3a0' stroke-width='5' stroke-opacity='.4' stroke-linejoin='round'")
    + P(claws([[960, 408, 120, 60, 44], [1262, 408, 135, -64, 46], [640, 410, 90, -40, 36], [1580, 410, 130, -50, 48]]), '#030c0b'));
}
const maw = tile(32, 36, "<path d='M16 0V36' stroke='#0a2a23' stroke-width='13'/><path d='M16 0V36' stroke='#3fe0ac' stroke-width='3'/><path d='M2 1Q17 2 21 12Q12 9 2 12ZM30 19Q15 20 11 30Q20 27 30 30Z' fill='#c9d8c4' stroke='#071d1a' stroke-width='1.500'/><path d='M2 0V36M30 0V36' stroke='#0f3f36' stroke-width='4'/>");

// ---------- Conquerors (PoE2): a lake of blood, painted by scripts/overview-art ----------
// black wrought iron with blood running down its groove; every so often a pointed boss holds a drop of it like a jewel, and leaks
const iron = tile(32, 176, "<defs><linearGradient id='i' x1='0' y1='0' x2='1' y2='0'><stop offset='0' stop-color='#080405'/><stop offset='.22' stop-color='#59474a'/><stop offset='.4' stop-color='#1d1214'/><stop offset='.75' stop-color='#120a0c'/><stop offset='1' stop-color='#30211f'/></linearGradient><linearGradient id='b' x1='0' y1='0' x2='1' y2='0'><stop offset='0' stop-color='#2c0006'/><stop offset='.4' stop-color='#a00a1b'/><stop offset='1' stop-color='#3a0008'/></linearGradient><radialGradient id='j' cx='.38' cy='.3' r='.8'><stop offset='0' stop-color='#d61b30'/><stop offset='.5' stop-color='#7a0412'/><stop offset='1' stop-color='#240005'/></radialGradient></defs>"
  + "<path d='M11 0H21V176H11Z' fill='url(#i)'/><path d='M14.300 0H17.700V176H14.300Z' fill='url(#b)'/>"
  + "<path d='M16 42Q18.500 76 30 88Q18.500 100 16 134Q13.500 100 2 88Q13.500 76 16 42Z' fill='#0d0708' stroke='#6a5053' stroke-width='1'/><path d='M16 60Q17.500 80 24.500 88Q17.500 96 16 116Q14.500 96 7.500 88Q14.500 80 16 60Z' fill='none' stroke='#3a2729' stroke-width='1'/>"
  + "<path d='M16 72Q21.500 82 21.500 90A5.500 6.500 0 0 1 10.500 90Q10.500 82 16 72Z' fill='url(#j)' stroke='#080304' stroke-width='1'/><path d='M13.300 88Q13.300 84 15 81' fill='none' stroke='#ff9aa0' stroke-width='1.100' stroke-linecap='round'/>"
  + "<path d='M14.600 96Q14.800 118 14.500 140Q13 146 13.600 149A2.600 2.600 0 0 0 18.600 149Q19 146 17.500 140Q17 118 17.400 96Z' fill='#8c0717'/><path d='M15.200 104V146' stroke='#e0525c' stroke-width='.7' stroke-linecap='round'/>"
  + "<path d='M8 0H24L21 5H11ZM8 176H24L21 171H11Z' fill='#231719' stroke='#59474a' stroke-width='.8'/>");

// ---------- the themes ----------
const LOOKS = {
  midnight: {
    'pic-y': '30%', ink: '#0a0c12', surface: '#12151d', raised: '#1c212c', line: '#303848', 'line-soft': '#222835', text: '#f3f5fa', muted: '#a3abbb', faint: '#7d8698', accent: '#8fb8ff', 'accent-ink': '#0a1326', head: '#f5f8ff',
    'btn-bg': 'linear-gradient(#222836, #191e29)', 'btn-hover-bg': 'linear-gradient(#2c3446, #212735)', 'btn-line': '#394357', 'btn-hover-line': '#8fb8ff', 'btn-text': '#eef2fb',
    'pri-bg': 'linear-gradient(#3561b3, #274a8d)', 'pri-hover-bg': 'linear-gradient(#3f6fc9, #2e56a2)', 'pri-line': '#8fb8ff', 'pri-text': '#ffffff',
    'pill-bg': '#1f2635', 'pill-text': '#cfdaf0', 'pill-line': '#394357', 'panel-bg': 'linear-gradient(#141822f5, #10131bf5)', 'panel-line': '#272e3d', 'panel-shadow': 'inset 0 1px 0 #cfdcff1f, 0 10px 30px #00000059',
    'r-panel': '14px', 'r-ctl': '9px', 'rail-bg': 'linear-gradient(#07080df2, #0a0d15f2)', 'nav-on': 'linear-gradient(90deg, #2b4a86, #1c2b49)', 'nav-glow': '0 0 16px #8fb8ff26, inset 0 0 0 1px #8fb8ff40', 'nav-r': '9px',
    'h-font': '400 29px/1.2 var(--item)', 'h-space': '.03em', 'h-fill': 'linear-gradient(90deg, #ffffff, #b9cdf5)', 'name-glow': '0 0 16px #8fb8ff66',
    divider: `${runeLine} top center / 32px 144px repeat-y`, 'divider-glow': '0 0 7px #8fb8ff', thumb: 'linear-gradient(#56648a, #2f3a55)', glow: '#8fb8ff',
    land: ritualLand, sky: 'linear-gradient(#07080d, #0c111d 45%, #1a2740)',
    backdrop: `var(--land) bottom center / 100% 52% no-repeat, ${ritualSky} top left, var(--sky)`,
  },
  hideout: {
    'pic-y': '92%', ink: '#0f0a06', surface: '#1b130b', raised: '#2c1f12', line: '#6b4d2a', 'line-soft': '#43301b', text: '#f1e6d0', muted: '#bfa982', faint: '#998360', accent: '#ffc163', 'accent-ink': '#241302', head: '#f7d694',
    'btn-bg': 'linear-gradient(#3b2a17, #271b0e)', 'btn-hover-bg': 'linear-gradient(#4d371e, #342413)', 'btn-line': '#80602f', 'btn-hover-line': '#ffc163', 'btn-text': '#f7e4bd',
    'pri-bg': 'linear-gradient(#9a5c16, #74420d)', 'pri-hover-bg': 'linear-gradient(#ad6a1c, #875012)', 'pri-line': '#ffc163', 'pri-text': '#fff6e2',
    'pill-bg': '#3a2812', 'pill-text': '#f3cf8d', 'pill-line': '#80602f', 'panel-bg': 'linear-gradient(#21170df5, #171008f5)', 'panel-line': '#5c4325', 'panel-shadow': 'inset 0 2px 0 #c79a4b40, inset 0 -2px 0 #00000066, 0 10px 26px #00000073',
    'r-panel': '7px', 'r-ctl': '6px', 'rail-bg': 'linear-gradient(#0b0704f2, #1a1008f2)', 'nav-on': 'linear-gradient(90deg, #8a5416, #4a2e10)', 'nav-glow': 'inset 0 1px 0 #ffd48a66, 0 0 16px #ff9a3d33', 'nav-r': '6px',
    'h-font': '700 28px/1.2 "Palatino Linotype", "Book Antiqua", Georgia, serif', 'h-space': '0', 'h-fill': 'linear-gradient(#ffe9bd, #d99a45)', 'name-glow': '0 0 16px #ff9a3d88',
    divider: `${chain} top center / 32px 48px repeat-y`, 'divider-glow': '0 2px 2px #000', thumb: 'linear-gradient(#c79a4b, #6b4a1c)', glow: '#ffa23d',
    land: expeditionLand, sky: 'linear-gradient(#150d07, #24160b 55%, #3a210e)',
    backdrop: `${lamps} top center / 100% 34% no-repeat, var(--land) bottom center / 100% 54% no-repeat, ${embers} bottom right, radial-gradient(70% 55% at 74% 100%, #a8521a99, transparent), repeating-linear-gradient(90deg, #00000000 0 118px, #00000038 118px 121px), var(--sky)`,
  },
  vaal: {
    'pic-y': '70%', ink: '#100506', surface: '#1f0b0d', raised: '#331316', line: '#7a2a2d', 'line-soft': '#4d1b1e', text: '#f7e6e2', muted: '#cfa39d', faint: '#a97a75', accent: '#ff7a63', 'accent-ink': '#2a0605', head: '#ffc4b0',
    'btn-bg': 'linear-gradient(#42171a, #2c0f12)', 'btn-hover-bg': 'linear-gradient(#561e22, #3a1417)', 'btn-line': '#8f3436', 'btn-hover-line': '#ff7a63', 'btn-text': '#ffe2da',
    'pri-bg': 'linear-gradient(#b3241f, #7a1014)', 'pri-hover-bg': 'linear-gradient(#c92e28, #8d1519)', 'pri-line': '#ff8a6a', 'pri-text': '#fff3ee',
    'pill-bg': '#42151a', 'pill-text': '#ffbcab', 'pill-line': '#8f3436', 'panel-bg': 'linear-gradient(#260d10f5, #1a080af5)', 'panel-line': '#672326', 'panel-shadow': 'inset 3px 0 0 #b3241f99, 0 10px 28px #08010266',
    'r-panel': '0px', 'r-ctl': '0px', 'rail-bg': 'linear-gradient(#0c0304f2, #220809f2)', 'nav-on': 'linear-gradient(90deg, #b3241f, #5a1014)', 'nav-glow': 'inset 0 0 0 1px #ff8a6a59', 'nav-r': '0px',
    'h-font': '400 29px/1.2 var(--item)', 'h-space': '.09em', 'h-fill': 'linear-gradient(#ffe0d0, #ff6a4a)', 'name-glow': '0 0 16px #e04b4b99',
    divider: `${glyph} top center / 32px 64px repeat-y`, 'divider-glow': '0 0 6px #e0302a', thumb: 'linear-gradient(#e04b4b, #7a1014)', glow: '#ff4a2e',
    land: vaalLand, sky: 'linear-gradient(#0e0405, #2c090c 45%, #6a1414 85%, #8a1e14)',
    backdrop: `var(--land) bottom center / 100% 60% no-repeat, ${ash} top left, var(--sky)`,
  },
  breach: {
    'pic-y': '35%', ink: '#16071f', surface: '#240f37', raised: '#351a4f', line: '#70398f', 'line-soft': '#4b2666', text: '#f8eefc', muted: '#c9aeda', faint: '#a98bbd', accent: '#ff85d2', 'accent-ink': '#2a0a2a', head: '#ffd3f1',
    'btn-bg': 'linear-gradient(#41205f, #331849)', 'btn-hover-bg': 'linear-gradient(#56297b, #42205e)', 'btn-line': '#7d429d', 'btn-hover-line': '#ff85d2', 'btn-text': '#fbeffd',
    'pri-bg': 'linear-gradient(100deg, #7d28b0, #c92b90)', 'pri-hover-bg': 'linear-gradient(100deg, #8f33c6, #d6359c)', 'pri-line': '#ff9edb', 'pri-text': '#ffffff',
    'pill-bg': '#43205f', 'pill-text': '#f3d8fb', 'pill-line': '#7d429d', 'panel-bg': 'linear-gradient(#2a1240f2, #210d33f2)', 'panel-line': '#5c2f7a', 'panel-shadow': 'inset 0 1px 0 #ff9edb40, 0 10px 30px #0d021666',
    'r-panel': '12px', 'r-ctl': '8px', 'rail-bg': 'linear-gradient(#12041cf0, #1c0830f0 55%, #340f4af0)', 'nav-on': 'linear-gradient(90deg, #7d28b0, #c92b90 70%, #ff85d2)', 'nav-glow': '0 0 18px #e23fae66', 'nav-r': '8px',
    'h-font': '400 30px/1.2 var(--item)', 'h-space': '.02em', 'h-fill': 'linear-gradient(90deg, #fff0fa, #ff9edb 55%, #c99bff)', 'name-glow': '0 0 16px #ff5fc4aa',
    divider: `${rift} center / 100% 100% no-repeat`, 'divider-glow': '0 0 7px #ff4fbe', thumb: 'linear-gradient(#8f33c6, #e0409f)', glow: '#ff6cc6',
    land: breachLand, sky: 'radial-gradient(90% 60% at 62% 100%, #ff6fc1 0%, #d83a9d 26%, #a62a9455 55%, transparent 78%), linear-gradient(#190828 0%, #341050 38%, #6b1c7c 72%, #b5308f 100%)',
    backdrop: `var(--land) bottom center / 100% 46% no-repeat, ${breachSky} top left, var(--sky)`,
  },
  dark: {
    'pic-y': '30%', ink: '#0c0f1e', surface: '#171b30', raised: '#242a47', line: '#4a5386', 'line-soft': '#2f3659', text: '#f0f3ff', muted: '#b1b9dc', faint: '#8a93bb', accent: '#9be4f5', 'accent-ink': '#0c1a30', head: '#e9edff',
    'btn-bg': 'linear-gradient(#2a3153, #1d223c)', 'btn-hover-bg': 'linear-gradient(#383f6b, #272d4e)', 'btn-line': '#545e96', 'btn-hover-line': '#9be4f5', 'btn-text': '#f0f3ff',
    'pri-bg': 'linear-gradient(100deg, #24698c, #6650c4)', 'pri-hover-bg': 'linear-gradient(100deg, #2b7aa2, #755ed6)', 'pri-line': '#b9ecfa', 'pri-text': '#ffffff',
    'pill-bg': '#2b3156', 'pill-text': '#d6dcff', 'pill-line': '#545e96', 'panel-bg': 'linear-gradient(#1a1f37f5, #13172af5)', 'panel-line': '#3d4674', 'panel-shadow': 'inset 0 1px 0 #cdefff40, 0 10px 28px #05071466',
    'r-panel': '12px 3px 12px 3px', 'r-ctl': '6px', 'rail-bg': 'linear-gradient(#090b17f2, #121630f2 60%, #202650f2)', 'nav-on': 'linear-gradient(90deg, #24698c, #5b48b4)', 'nav-glow': 'inset 0 0 0 1px #b9ecfa4d, 0 0 16px #8f7bf040', 'nav-r': '10px 2px 10px 2px',
    'h-font': '400 29px/1.2 var(--item)', 'h-space': '.03em', 'h-fill': 'linear-gradient(90deg, #f2fdff, #8fe6f2 45%, #b9a5ff)', 'name-glow': '0 0 16px #9f8bffaa',
    divider: `${crackLine} top center / 32px 180px repeat-y`, 'divider-glow': '0 0 6px #9f8bff', thumb: 'linear-gradient(#7fd6ea, #6a56c8)', glow: '#a5a0ff',
    land: deliriumLand(), sky: 'linear-gradient(#0a0c18, #171c38 45%, #39406f 85%, #5a61a0)',
    backdrop: `${shardSky()} top left, var(--land) bottom center / 100% 60% no-repeat, var(--sky)`,
  },
  abyss: {
    'pic-y': '28%', ink: '#040d0c', surface: '#0a1a18', raised: '#122a26', line: '#2a5a4f', 'line-soft': '#193b35', text: '#e6f2ea', muted: '#a0bdb0', faint: '#78998c', accent: '#5fe8b8', 'accent-ink': '#03201a', head: '#dff5e2',
    'btn-bg': 'linear-gradient(#17332e, #0e221f)', 'btn-hover-bg': 'linear-gradient(#1f443c, #14302a)', 'btn-line': '#34695c', 'btn-hover-line': '#5fe8b8', 'btn-text': '#e0f5ea',
    'pri-bg': 'linear-gradient(#137a60, #0c5646)', 'pri-hover-bg': 'linear-gradient(#17866a, #0f6652)', 'pri-line': '#6ff0c2', 'pri-text': '#ffffff',
    'pill-bg': '#14332d', 'pill-text': '#b9ecd6', 'pill-line': '#34695c', 'panel-bg': 'linear-gradient(#0b1d1af5, #071412f5)', 'panel-line': '#24504a', 'panel-shadow': 'inset 0 -2px 0 #2fd3a040, inset 0 1px 0 #d8f0dc1a, 0 10px 28px #00080766',
    'r-panel': '3px 16px 3px 16px', 'r-ctl': '5px', 'rail-bg': 'linear-gradient(#030a09f2, #061512f2 60%, #0b2d26f2)', 'nav-on': 'linear-gradient(90deg, #0f6b55, #0c3a31)', 'nav-glow': 'inset 0 0 0 1px #5fe8b84d, 0 0 16px #2fd3a033', 'nav-r': '2px 12px 2px 12px',
    'h-font': '400 29px/1.2 var(--item)', 'h-space': '.04em', 'h-fill': 'linear-gradient(#f1f5e4, #5fe8b8)', 'name-glow': '0 0 16px #2fd3a099',
    divider: `${maw} top center / 32px 36px repeat-y`, 'divider-glow': '0 0 6px #2fd3a0', thumb: 'linear-gradient(#4fc9a0, #125444)', glow: '#3fe0ac',
    land: abyssLand(), sky: 'linear-gradient(#030807, #071714 45%, #0e352d)',
    backdrop: `var(--land) bottom center / 100% 58% no-repeat, ${stars(760, 620, 38, '#7dffcf', 1.5)} top left, var(--sky)`,
  },
  conquerors: {
    'pic-y': '30%', ink: '#0a0204', surface: '#16060a', raised: '#270b11', line: '#681a26', 'line-soft': '#40101a', text: '#f6eaec', muted: '#c8a5ae', faint: '#a27c87', accent: '#ff7088', 'accent-ink': '#2a0410', head: '#f4dfe1',
    'btn-bg': 'linear-gradient(#300c13, #1c060b)', 'btn-hover-bg': 'linear-gradient(#45111b, #2a0910)', 'btn-line': '#7d1f2d', 'btn-hover-line': '#e6d9dd', 'btn-text': '#f8e6e9',
    'pri-bg': 'linear-gradient(#a40b1c, #56040e)', 'pri-hover-bg': 'linear-gradient(#bd1025, #6c0613)', 'pri-line': '#e6d9dd', 'pri-text': '#ffffff',
    'pill-bg': '#3a1220', 'pill-text': '#f7c6cf', 'pill-line': '#7a2c44', 'panel-bg': 'linear-gradient(#1b070cf7, #0f0306f7)', 'panel-line': '#571420', 'panel-shadow': 'inset 0 1px 0 #e6d9dd4d, 0 10px 28px #06010399',
    'r-panel': '2px 2px 14px 14px', 'r-ctl': '4px', 'rail-bg': 'linear-gradient(#080104f2, #14040bf2 60%, #30050df2)', 'nav-on': 'linear-gradient(90deg, #9c0a1a, #40040c)', 'nav-glow': 'inset 0 0 0 1px #e6d9dd40, 0 0 16px #e0284a40', 'nav-r': '2px 2px 10px 10px',
    'h-font': '400 29px/1.2 var(--item)', 'h-space': '.05em', 'h-fill': 'linear-gradient(#ffffff 30%, #ef8b9a)', 'name-glow': '0 0 16px #e0284aaa',
    divider: `${iron} top center / 32px 176px repeat-y`, 'divider-glow': '0 0 5px #8c0717', thumb: 'linear-gradient(#8c0717, #35040c)', glow: '#b3122a',
    land: "url('../../assets/scene-conquerors.jpg')", 'land-fit': 'cover', sky: 'linear-gradient(#070104, #4a0c14)',
    backdrop: 'var(--land) center / cover no-repeat, var(--sky)',
  },
};

const H = 'html[data-ui-theme][data-look]';
const vars = Object.entries(LOOKS).map(([id, v]) => `html[data-ui-theme][data-look="${id}"], .tp-sw[data-look="${id}"] {\n${Object.entries(v).map(([k, x]) => `  --${k}: ${x};`).join('\n')}\n}`).join('\n');
const css = `/* Made by scripts/build-looks.js: change it there and run it again. */
${vars}
${H} body:not(.overlay) { background: var(--backdrop); background-attachment: fixed; }
${H} .main { background: none; }
${H} .app { position: relative; }
${H} .rail { z-index: 3; overflow-y: auto; scrollbar-width: none; background: var(--rail-bg); border-right: 0; }
${H} .app::after { content: ""; position: absolute; z-index: 4; left: 208px; top: 0; bottom: 0; width: 32px; pointer-events: none; background: var(--divider); filter: drop-shadow(var(--divider-glow)); }
${H} .rail .name { color: var(--head); text-shadow: var(--name-glow), 0 1px 0 #000; }
${H} .rail nav button { border-radius: var(--nav-r); }
${H} .rail nav button:hover { background: var(--raised); }
${H} .rail nav button.active { background: var(--nav-on); color: #fff; box-shadow: var(--nav-glow); }
${H} .rail nav button.active .nav-ic { color: #fff; }
${H} .game-switch button.on { background: var(--pri-bg); color: var(--pri-text); box-shadow: inset 0 0 0 1px var(--pri-line); }
${H} h1 { font: var(--h-font); letter-spacing: var(--h-space); color: transparent; text-shadow: none; background: var(--h-fill); -webkit-background-clip: text; background-clip: text; }
${H} input, ${H} textarea { background: color-mix(in srgb, var(--ink) 85%, transparent); border-color: var(--line); }
${H} select { background-color: var(--raised); border-color: var(--line); }
${H} ::-webkit-scrollbar-thumb { background: var(--thumb); border-color: var(--surface); }
${H} ::selection { background: var(--accent); color: var(--accent-ink); }
/* the Overview's shortcuts are buttons: a raised edge, an arrow, they lift on hover and go down when pressed */
${H} .ov-card { position: relative; padding-right: 44px; background: var(--btn-bg); border-color: var(--btn-line); box-shadow: inset 0 1px 0 #ffffff1f, 0 3px 0 color-mix(in srgb, var(--btn-line) 60%, #000), 0 8px 16px #0006; transition: transform .15s ease-out, box-shadow .15s ease-out, border-color .15s; }
${H} .ov-card::after { content: "→" / ""; position: absolute; right: 16px; top: 50%; translate: 0 -50%; font-size: 18px; color: var(--accent); opacity: .6; transition: transform .15s ease-out, opacity .15s; }
${H} .ov-card:hover { transform: translateY(-3px); background: var(--btn-hover-bg); border-color: var(--btn-hover-line); box-shadow: inset 0 1px 0 #ffffff2e, 0 6px 0 color-mix(in srgb, var(--btn-line) 60%, #000), 0 14px 24px #0007, 0 0 18px color-mix(in srgb, var(--glow) 35%, transparent); }
${H} .ov-card:hover::after { transform: translateX(4px); opacity: 1; }
${H} .ov-card:active { transform: translateY(2px); box-shadow: inset 0 2px 6px #0007, 0 1px 0 color-mix(in srgb, var(--btn-line) 60%, #000); transition-duration: .05s; }
${H} .switch input:checked + i { background: var(--pri-bg); box-shadow: inset 0 0 0 1px var(--pri-line); }
${H} .switch input:checked + i::after { background: #fff; }
/* the Alt+E window: the item lies in the theme's scene, shaded behind the text (the top line stays the item's rarity) */
${H} .ov { border-left-color: var(--line); border-right-color: var(--line); border-bottom-color: var(--line); background: var(--panel-bg); }
${H} .ov .ov-ground { background: linear-gradient(90deg, color-mix(in srgb, var(--ink) 88%, transparent) 30%, color-mix(in srgb, var(--ink) 25%, transparent) 72%, transparent), var(--land) bottom center / var(--land-fit, 100% 100%) no-repeat, var(--sky); border-bottom-color: var(--line); }
${H} .ov .ov-x { color: var(--text); text-shadow: 0 0 4px var(--ink), 0 1px 3px var(--ink); }
/* the Overview's painting, shaded behind the title in the theme's own dark */
/* smaller than the page, in the middle, in a frame: it must not melt into the same colours behind it */
${H} .ov-hero.with-bg { width: max(70%, min(100%, 860px)); box-sizing: border-box; min-height: clamp(300px, 15.5vw, 48vh); margin-inline: auto; border: 2px solid var(--accent); border-radius: var(--r-panel); box-shadow: 0 0 0 6px var(--ink), 0 0 0 7px var(--line), 0 0 44px color-mix(in srgb, var(--glow) 45%, transparent), 0 20px 50px #000c; }
${H} .ov-hero.shipped { background-position: 60% var(--pic-y); }
${H} .ov-hero.with-bg::before { background: linear-gradient(90deg, color-mix(in srgb, var(--ink) 85%, transparent), color-mix(in srgb, var(--ink) 50%, transparent) 38%, transparent 64%), linear-gradient(0deg, color-mix(in srgb, var(--ink) 60%, transparent), transparent 50%); }
/* text straight on the scene (no panel behind it) */
${H} .section-head h2, ${H} .section-head p, ${H} .page-head p, ${H} .fb-sec-title { color: var(--text); text-shadow: 0 0 4px var(--ink), 0 1px 3px var(--ink); }
/* a page fades in, and a soft glow drifts out from its menu button (app.js adds .look-glow for the length of the
   animation); only transform and opacity move, so it stays smooth while the page is being built */
${H} .page.active { animation: lookOpen .5s ease-out; }
@keyframes lookOpen { from { opacity: 0; } }
.look-glow { --g: var(--glow); position: fixed; z-index: 2; left: 214px; top: var(--glow-y, 0); width: 100vmax; height: 100vmax; margin: -50vmax; border-radius: 50%; background: radial-gradient(closest-side, transparent 30%, color-mix(in srgb, var(--g) 12%, transparent) 52%, color-mix(in srgb, var(--g) 28%, transparent) 70%, color-mix(in srgb, var(--g) 12%, transparent) 86%, transparent); pointer-events: none; will-change: transform, opacity; animation: lookGlow 1s cubic-bezier(.25, .6, .35, 1) both; }
@keyframes lookGlow { from { transform: scale(.05); opacity: 0; } 25% { opacity: .8; } to { transform: scale(2.4); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { ${H} .page.active { animation: none; } ${H} .ov-card, ${H} .ov-card::after { transition: none; } .look-glow { display: none; } }
/* the theme picker shows each theme's own scene */
.theme-pick .tp-sw[data-look] { position: relative; display: block; height: 92px; border-radius: 6px; background: var(--backdrop); overflow: hidden; }
.theme-pick .tp-sw[data-look] i { position: absolute; inset: 0 auto 0 0; width: 22%; background: var(--rail-bg); border-right: 2px solid var(--accent); }
.theme-pick .tp-sw[data-look] b { position: absolute; left: 28%; top: 10px; display: block; padding: 0; background: none; font: var(--h-font); font-size: 18px; letter-spacing: var(--h-space); color: var(--head); text-shadow: 0 1px 3px #000; }
`;
fs.writeFileSync(path.join(__dirname, '..', 'src', 'renderer', 'looks.css'), css);
console.log('looks.css', Math.round(css.length / 1024), 'KB');
