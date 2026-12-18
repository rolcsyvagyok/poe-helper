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

// ---------- Midnight: a full moon over pine hills ----------
function pine(x, y, h) {
  let d = '';
  for (let i = 0; i < 4; i++) { const t = i / 4, w = h * (0.1 + 0.16 * t), top = y - h + h * 0.8 * t; d += `M${n(x)} ${n(top)}L${n(x + w)} ${n(top + h * 0.34)}L${n(x - w)} ${n(top + h * 0.34)}Z`; }
  return d;
}
const pines = (args, count, lo, hi) => { let d = ''; for (let i = 0; i < count; i++) { const x = R(0, 1600); d += pine(x, hillY(...args, x) + 4, R(lo, hi)); } return d; };
const mBack = [300, 26, 230, 1.1], mMid = [345, 20, 180, 3.6], mFront = [382, 12, 140, 0.4];
const midnightLand = land(`<radialGradient id='g'><stop offset='.45' stop-color='#9fb6e0' stop-opacity='.5'/><stop offset='1' stop-color='#9fb6e0' stop-opacity='0'/></radialGradient><circle cx='1240' cy='190' r='188' fill='url(#g)'/>`
  + `<circle cx='1240' cy='190' r='92' fill='#dbe5f7'/><g fill='#b9c6de'><circle cx='1208' cy='160' r='20'/><circle cx='1262' cy='204' r='27'/><circle cx='1222' cy='226' r='11'/><circle cx='1280' cy='146' r='10'/><circle cx='1180' cy='204' r='9'/></g>`
  + `<g fill='#8fa3c8' opacity='.22'><rect x='980' y='206' width='420' height='7' rx='3'/><rect x='1130' y='228' width='380' height='10' rx='5'/><rect x='1060' y='176' width='200' height='5' rx='2'/></g>`
  + P(hill(...mBack), '#1b2333') + P(pines(mBack, 60, 16, 34), '#1b2333') + P(hill(...mMid), '#111722') + P(pines(mMid, 46, 34, 62), '#111722')
  + P(hill(...mFront), '#07090e') + P(pines(mFront, 26, 60, 120), '#07090e'));
const midnightSky = stars(1000, 600, 60, '#dfe8fb', 1.4);

// ---------- Atlas: a star chart ----------
const ring = (cx, cy, r, w, o, dash) => `<circle cx='${cx}' cy='${cy}' r='${r}' stroke-width='${w}' opacity='${o}'${dash ? ` stroke-dasharray='${dash}'` : ''}/>`;
function ticks(cx, cy, r, count, len, big) {
  let d = '';
  for (let i = 0; i < count; i++) { const a = i / count * Math.PI * 2, l = i % big ? len : len * 2.2; d += `M${n(cx + Math.cos(a) * r)} ${n(cy + Math.sin(a) * r)}L${n(cx + Math.cos(a) * (r - l))} ${n(cy + Math.sin(a) * (r - l))}`; }
  return `<path d='${d}'/>`;
}
function rose(cx, cy, r) {
  let a = '', b = '';
  for (let i = 0; i < 8; i++) {
    const t = i * Math.PI / 4 - Math.PI / 2, l = i % 2 ? r * 0.55 : r, q = r * 0.13;
    const at = (ang, len) => `${n(cx + Math.cos(ang) * len)} ${n(cy + Math.sin(ang) * len)}`;
    a += `M${cx} ${cy}L${at(t, l)}L${at(t + Math.PI / 4, q)}Z`;
    b += `M${cx} ${cy}L${at(t, l)}L${at(t - Math.PI / 4, q)}Z`;
  }
  return P(a, '#9bd6f7', "opacity='.75'") + P(b, '#2f6f9c', "opacity='.9'");
}
function atlasChart() {
  const cx = 1230, cy = 330, nodes = [];
  let d = '', dots = '';
  for (let i = 0; i < 20; i++) nodes.push([60 + i * 46 + R(-14, 14), 300 - Math.sin(i / 3.2) * 46 + R(-26, 26)]);
  nodes.forEach(([x, y], i) => {
    if (i) d += `M${n(nodes[i - 1][0])} ${n(nodes[i - 1][1])}L${n(x)} ${n(y)}`;
    if (i % 4 === 2) { const b = [x + R(20, 50), y + R(36, 66)]; d += `M${n(x)} ${n(y)}L${n(b[0])} ${n(b[1])}`; dots += `<circle cx='${n(b[0])}' cy='${n(b[1])}' r='4'/>`; }
    dots += i % 5 === 3 ? `<path d='M${n(x)} ${n(y - 9)}l8 9l-8 9l-8 -9Z'/>` : `<circle cx='${n(x)}' cy='${n(y)}' r='${n(R(3.5, 6))}'/>`;
  });
  const orbit = (deg, o) => `<ellipse cx='${cx}' cy='${cy}' rx='262' ry='92' opacity='${o}' transform='rotate(${deg} ${cx} ${cy})'/>`;
  const planet = (r, a, size, fill) => `<circle cx='${n(cx + r * Math.cos(a))}' cy='${n(cy + r * Math.sin(a))}' r='${size}' fill='${fill}'/>`;
  return land(`<g fill='none' stroke='#6fb7e6'>${ring(cx, cy, 285, 1.5, 0.55)}${ring(cx, cy, 262, 1, 0.4)}${ring(cx, cy, 190, 1, 0.45, '3 7')}${ring(cx, cy, 120, 1.5, 0.5)}`
    + `<g opacity='.5'>${ticks(cx, cy, 285, 144, 8, 6)}${ticks(cx, cy, 120, 48, 5, 4)}</g>${orbit(-24, 0.35)}${orbit(38, 0.3)}<path d='${d}' stroke-width='1.5' stroke-dasharray='5 6' opacity='.6'/></g>`
    + `${rose(cx, cy, 104)}<g fill='#0d1a28' stroke='#9bd6f7' stroke-width='1.6' opacity='.85'>${dots}</g>${planet(190, -2.2, 9, '#d9ecfb')}${planet(285, -1.1, 6, '#9bd6f7')}`);
}
function atlasSky() {
  const signs = [[[90, 120], [150, 90], [214, 118], [262, 80], [330, 104]], [[560, 250], [604, 190], [672, 214], [650, 290], [560, 250]], [[820, 70], [876, 112], [930, 92], [980, 150], [940, 210]], [[300, 400], [366, 440], [430, 410], [470, 470]]];
  let s = signs.flat().map((p) => `<circle cx='${p[0]}' cy='${p[1]}' r='2.6'/>`).join('');
  for (let i = 0; i < 60; i++) s += `<circle cx='${n(R(0, 1100))}' cy='${n(R(0, 560))}' r='${n(R(0.5, 1.3))}' opacity='${n(R(0.3, 0.7))}'/>`;
  return tile(1100, 560, `<path d='${signs.map((c) => 'M' + c.map((p) => p.join(' ')).join('L')).join('')}' fill='none' stroke='#6fb7e6' opacity='.3'/><g fill='#cfe9fb'>${s}</g>`);
}
const atlasLine = tile(32, 120, "<path d='M16 0V120' stroke='#6fb7e6' stroke-width='2' stroke-dasharray='4 6'/><path d='M16 48l9 12l-9 12l-9 -12Z' fill='#0b1622' stroke='#9bd6f7' stroke-width='2'/><circle cx='16' cy='60' r='2.5' fill='#d9ecfb'/><circle cx='16' cy='0' r='4' fill='#6fb7e6'/><circle cx='16' cy='120' r='4' fill='#6fb7e6'/>");

// ---------- Hideout: lanterns and a campfire ----------
const lantern = (x, len, s) => `<path d='M${x} 0V${len}' stroke='#3d2c18' stroke-width='3' stroke-dasharray='7 3'/><g transform='translate(${x} ${len}) scale(${s})'><circle cy='26' r='120' fill='url(#l)'/><path d='M-11 8h22l5 34h-32Z' fill='#ffcf7a'/><path d='M-3 36q-6 -12 3 -22q9 10 3 22Z' fill='#fff3d0'/><path d='M-14 8l14 -13l14 13ZM-19 42h38v6h-38ZM-1.5 8h3v34h-3Z' fill='#2a1c0e'/></g>`;
const lamps = svg(1600, 300, `<radialGradient id='l'><stop offset='0' stop-color='#ffb34d' stop-opacity='.55'/><stop offset='1' stop-color='#ffb34d' stop-opacity='0'/></radialGradient>${lantern(560, 40, 1)}${lantern(1010, 78, 1.25)}${lantern(1490, 52, 1.1)}`, "preserveAspectRatio='xMidYMin slice'");
const crate = (x, y, s) => `<path d='M${x} ${y - s}h${s}v${s}h${-s}Z' fill='#33210f'/><path d='M${x + 4} ${y - s + 4}h${s - 8}v${s - 8}h${8 - s}ZL${x + s - 4} ${y - 4}M${x + s - 4} ${y - s + 4}L${x + 4} ${y - 4}' fill='none' stroke='#6b4a24' stroke-width='3'/>`;
const barrel = (x, y, s) => `<path d='M${x} ${n(y - s * 1.3)}q${s / 2} -7 ${s} 0q${n(s * 0.18)} ${n(s * 0.65)} 0 ${n(s * 1.3)}h${-s}q${n(-s * 0.18)} ${n(-s * 0.65)} 0 ${n(-s * 1.3)}Z' fill='#33210f'/><path d='M${x - 4} ${n(y - s * 0.95)}h${s + 8}M${x - 4} ${n(y - s * 0.35)}h${s + 8}' stroke='#8a6330' stroke-width='3'/>`;
const tent = (x, y, w, h) => P(`M${x} ${y}L${x + w * 0.5} ${y - h}L${x + w} ${y}Z`, '#20150b') + P(`M${n(x + w * 0.36)} ${y}L${x + w * 0.5} ${y - h}L${n(x + w * 0.6)} ${y}Z`, '#5c3712') + `<path d='M${x + w * 0.5} ${y - h}l-6 -14M${x + w * 0.5} ${y - h}l8 -14' stroke='#20150b' stroke-width='4'/>`;
const fire = (x, y) => `<g transform='translate(${x} ${y})'><circle cy='-20' r='230' fill='url(#f)'/><path d='M-30 0q-14 -34 8 -56q2 18 12 20q-6 -34 16 -60q0 32 16 44q8 -8 6 -22q22 34 4 74Z' fill='#e8731c'/><path d='M-18 0q-6 -24 12 -42q4 14 10 12q16 14 8 30Z' fill='#ffd06a'/><path d='M-46 -4l88 12M46 -4l-88 12' stroke='#2a1a0b' stroke-width='11' stroke-linecap='round'/></g>`;
const hideoutLand = land(`<radialGradient id='f'><stop offset='0' stop-color='#ff9a3d' stop-opacity='.65'/><stop offset='1' stop-color='#ff7a1d' stop-opacity='0'/></radialGradient>${P(hill(318, 10, 210, 2), '#1a120a')}${tent(1370, 356, 210, 138)}${tent(330, 350, 170, 106)}${fire(1180, 362)}${P(hill(370, 5, 160, 1), '#100b06')}${crate(930, 372, 46)}${crate(982, 374, 34)}${crate(946, 326, 30)}${barrel(1300, 378, 36)}${barrel(600, 376, 34)}${crate(650, 376, 40)}`);
const embers = stars(700, 620, 34, '#ffb45c', 1.8);
const chain = tile(32, 48, "<g fill='none' stroke='#9a773f' stroke-width='3.4'><ellipse cx='16' cy='24' rx='6' ry='13'/><path d='M16 0V14M16 34V48' stroke='#d0a455' stroke-width='5' stroke-linecap='round'/><path d='M11.5 19q1 -6 4.500 -6' stroke='#f0d49a' stroke-width='1.500'/></g>");

// ---------- Vaal: pyramids under a blood eclipse ----------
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

// ---------- Dark: slate mountains in mist and rain ----------
function mountains(base, hi, step) {
  let p = `M0 400L0 ${base}`, caps = '', x = 0;
  while (x < 1640) {
    const w = R(step * 0.7, step * 1.4), h = R(hi * 0.5, hi), px = x + w * R(0.4, 0.6);
    p += `L${n(px)} ${n(base - h)}L${n(x + w)} ${n(base - R(0, hi * 0.18))}`;
    const L = (px - x) * 0.24, Rr = (x + w - px) * 0.2, cy = h * 0.2;
    caps += `M${n(px)} ${n(base - h)}l${n(Rr)} ${n(cy)}l${n(-Rr * 0.5)} ${n(-cy * 0.2)}l${n(-Rr * 0.5)} ${n(cy * 0.5)}l${n(-L * 0.5)} ${n(-cy * 0.4)}l${n(-L * 0.45)} ${n(cy * 0.3)}Z`;
    x += w;
  }
  return [`${p}L1640 400Z`, caps];
}
function darkLand() {
  const [a, snow] = mountains(290, 210, 330), [b] = mountains(330, 130, 240), [c] = mountains(376, 80, 170);
  const mist = (y, h, o) => `<path d='M0 ${y}H1600V${y + h}H0Z' fill='url(#m)' opacity='${o}'/>`;
  return land(`<linearGradient id='m' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#aab6c8' stop-opacity='0'/><stop offset='1' stop-color='#aab6c8' stop-opacity='.3'/></linearGradient>${P(a, '#3a4250')}${P(snow, '#8d99ab', "opacity='.7'")}${mist(160, 240, 1)}${P(b, '#2b313c')}${mist(240, 160, 0.8)}${P(c, '#1d2129')}${mist(330, 70, 0.4)}`);
}
function rain() {
  let d = '';
  for (let i = 0; i < 46; i++) { const l = R(14, 34); d += `M${n(R(0, 600))} ${n(R(0, 600))}l${n(-l * 0.22)} ${n(l)}`; }
  return tile(600, 600, `<path d='${d}' stroke='#b7c3d6' stroke-width='1' opacity='.22'/>`);
}

// ---------- the themes ----------
const LOOKS = {
  midnight: {
    'pic-y': '30%', ink: '#0a0c12', surface: '#12151d', raised: '#1c212c', line: '#303848', 'line-soft': '#222835', text: '#f3f5fa', muted: '#a3abbb', faint: '#7d8698', accent: '#8fb8ff', 'accent-ink': '#0a1326', head: '#f5f8ff',
    'btn-bg': 'linear-gradient(#222836, #191e29)', 'btn-hover-bg': 'linear-gradient(#2c3446, #212735)', 'btn-line': '#394357', 'btn-hover-line': '#8fb8ff', 'btn-text': '#eef2fb',
    'pri-bg': 'linear-gradient(#3561b3, #274a8d)', 'pri-hover-bg': 'linear-gradient(#3f6fc9, #2e56a2)', 'pri-line': '#8fb8ff', 'pri-text': '#ffffff',
    'pill-bg': '#1f2635', 'pill-text': '#cfdaf0', 'pill-line': '#394357', 'panel-bg': 'linear-gradient(#141822f5, #10131bf5)', 'panel-line': '#272e3d', 'panel-shadow': 'inset 0 1px 0 #cfdcff1f, 0 10px 30px #00000059',
    'r-panel': '14px', 'r-ctl': '9px', 'rail-bg': 'linear-gradient(#07080df2, #0a0d15f2)', 'nav-on': 'linear-gradient(90deg, #2b4a86, #1c2b49)', 'nav-glow': '0 0 16px #8fb8ff26, inset 0 0 0 1px #8fb8ff40', 'nav-r': '9px',
    'h-font': '650 25px/1.2 var(--ui)', 'h-space': '-.01em', 'h-fill': 'linear-gradient(90deg, #ffffff, #b9cdf5)', 'name-glow': '0 0 16px #8fb8ff66',
    divider: 'linear-gradient(transparent, #dfe9ff 30%, #8fb8ff 70%, transparent) center / 2px 100% no-repeat', 'divider-glow': '0 0 7px #8fb8ff', thumb: 'linear-gradient(#56648a, #2f3a55)', glow: '#8fb8ff',
    land: midnightLand, sky: 'linear-gradient(#07080d, #0c111d 45%, #1a2740)',
    backdrop: `var(--land) bottom center / 100% 52% no-repeat, ${midnightSky} top left, var(--sky)`,
  },
  atlas: {
    'pic-y': '68%', ink: '#08111b', surface: '#0f1d2b', raised: '#18303f', line: '#2f5a7c', 'line-soft': '#1f3d56', text: '#e4eff8', muted: '#9db8cc', faint: '#7595ab', accent: '#7cd0f5', 'accent-ink': '#06202e', head: '#d9f0fd',
    'btn-bg': 'linear-gradient(#173248, #102437)', 'btn-hover-bg': 'linear-gradient(#1f435f, #163049)', 'btn-line': '#34678c', 'btn-hover-line': '#9bd6f7', 'btn-text': '#def1fd',
    'pri-bg': 'linear-gradient(#1b729d, #14587c)', 'pri-hover-bg': 'linear-gradient(#2080b0, #196a94)', 'pri-line': '#9bd6f7', 'pri-text': '#ffffff',
    'pill-bg': '#153048', 'pill-text': '#bfe4f9', 'pill-line': '#34678c', 'panel-bg': 'linear-gradient(#0f2031f5, #0b1826f5)', 'panel-line': '#2a5271', 'panel-shadow': 'inset 0 0 0 3px #0b1826, inset 0 0 0 4px #6fb7e626, 0 10px 28px #00060d66',
    'r-panel': '4px', 'r-ctl': '3px', 'rail-bg': 'linear-gradient(#060d15f2, #091726f2)', 'nav-on': 'linear-gradient(90deg, #1d6e98, #123a55)', 'nav-glow': 'inset 0 0 0 1px #9bd6f780, inset 0 0 0 3px #0b182680', 'nav-r': '3px',
    'h-font': '400 29px/1.2 var(--item)', 'h-space': '.05em', 'h-fill': 'linear-gradient(90deg, #f2fbff, #7cd0f5)', 'name-glow': '0 0 14px #6fb7e699',
    divider: `${atlasLine} top center / 32px 120px repeat-y`, 'divider-glow': '0 0 4px #6fb7e6', thumb: 'linear-gradient(#9bd6f7, #2c6c9a)', glow: '#6fb7e6',
    land: atlasChart(), sky: 'linear-gradient(#071019, #0b1c2d 50%, #143b57)',
    backdrop: `var(--land) bottom center / 100% 56% no-repeat, ${atlasSky()} top left, linear-gradient(#ffffff05 1px, transparent 1px) 0 0 / 100% 70px, linear-gradient(90deg, #ffffff05 1px, transparent 1px) 0 0 / 70px 100%, var(--sky)`,
  },
  hideout: {
    'pic-y': '92%', ink: '#0f0a06', surface: '#1b130b', raised: '#2c1f12', line: '#6b4d2a', 'line-soft': '#43301b', text: '#f1e6d0', muted: '#bfa982', faint: '#998360', accent: '#ffc163', 'accent-ink': '#241302', head: '#f7d694',
    'btn-bg': 'linear-gradient(#3b2a17, #271b0e)', 'btn-hover-bg': 'linear-gradient(#4d371e, #342413)', 'btn-line': '#80602f', 'btn-hover-line': '#ffc163', 'btn-text': '#f7e4bd',
    'pri-bg': 'linear-gradient(#9a5c16, #74420d)', 'pri-hover-bg': 'linear-gradient(#ad6a1c, #875012)', 'pri-line': '#ffc163', 'pri-text': '#fff6e2',
    'pill-bg': '#3a2812', 'pill-text': '#f3cf8d', 'pill-line': '#80602f', 'panel-bg': 'linear-gradient(#21170df5, #171008f5)', 'panel-line': '#5c4325', 'panel-shadow': 'inset 0 2px 0 #c79a4b40, inset 0 -2px 0 #00000066, 0 10px 26px #00000073',
    'r-panel': '7px', 'r-ctl': '6px', 'rail-bg': 'linear-gradient(#0b0704f2, #1a1008f2)', 'nav-on': 'linear-gradient(90deg, #8a5416, #4a2e10)', 'nav-glow': 'inset 0 1px 0 #ffd48a66, 0 0 16px #ff9a3d33', 'nav-r': '6px',
    'h-font': '700 28px/1.2 "Palatino Linotype", "Book Antiqua", Georgia, serif', 'h-space': '0', 'h-fill': 'linear-gradient(#ffe9bd, #d99a45)', 'name-glow': '0 0 16px #ff9a3d88',
    divider: `${chain} top center / 32px 48px repeat-y`, 'divider-glow': '0 2px 2px #000', thumb: 'linear-gradient(#c79a4b, #6b4a1c)', glow: '#ffa23d',
    land: hideoutLand, sky: 'linear-gradient(#150d07, #24160b 55%, #3a210e)',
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
    'pic-y': '50%', ink: '#14171d', surface: '#1f242d', raised: '#2b323e', line: '#454f60', 'line-soft': '#333b48', text: '#eceff4', muted: '#a9b3c2', faint: '#8691a2', accent: '#a9c4ee', 'accent-ink': '#12203a', head: '#e6ecf5',
    'btn-bg': '#2d3541', 'btn-hover-bg': '#38424f', 'btn-line': '#4a5566', 'btn-hover-line': '#a9c4ee', 'btn-text': '#eceff4',
    'pri-bg': '#4a6690', 'pri-hover-bg': '#5675a4', 'pri-line': '#a9c4ee', 'pri-text': '#ffffff',
    'pill-bg': '#303947', 'pill-text': '#d3dceb', 'pill-line': '#4a5566', 'panel-bg': '#1f242df5', 'panel-line': '#394250', 'panel-shadow': '0 8px 24px #0000004d',
    'r-panel': '10px', 'r-ctl': '7px', 'rail-bg': '#171a20f2', 'nav-on': '#364154', 'nav-glow': 'inset 3px 0 0 #a9c4ee', 'nav-r': '7px',
    'h-font': '400 27px/1.2 Bahnschrift, "Segoe UI Variable Display", "Segoe UI", sans-serif', 'h-space': '.01em', 'h-fill': 'linear-gradient(#f3f6fb, #c2cede)', 'name-glow': '0 1px 0 #000',
    divider: 'linear-gradient(#6b788c, #6b788c) 13px 0 / 1px 100% no-repeat, linear-gradient(#454f60, #454f60) 17px 0 / 1px 100% no-repeat', 'divider-glow': '0 0 0 transparent', thumb: '#566276', glow: '#a9c4ee',
    land: darkLand(), sky: 'linear-gradient(#171b22, #262d38 50%, #4a5566)',
    backdrop: `${rain()} top left, var(--land) bottom center / 100% 56% no-repeat, var(--sky)`,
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
${H} .ov .ov-ground { background: linear-gradient(90deg, color-mix(in srgb, var(--ink) 88%, transparent) 30%, color-mix(in srgb, var(--ink) 25%, transparent) 72%, transparent), var(--land) bottom center / 100% 100% no-repeat, var(--sky); border-bottom-color: var(--line); }
${H} .ov .ov-x { color: var(--text); text-shadow: 0 0 4px var(--ink), 0 1px 3px var(--ink); }
/* the Overview's painting, shaded behind the title in the theme's own dark */
${H} .ov-hero.with-bg { border-color: var(--line); border-radius: var(--r-panel); }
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
