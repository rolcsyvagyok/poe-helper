'use strict';
// The Temple builder over the game's console: a numbered tile for each dealt card, the same number beside the card,
// and what to do now. Click-through; src/main/temple2.js reads the console and sends what to show.
const root = document.getElementById('t2');
const GOALS = { best: 'Best for my temple', rush: 'Atziri rush', juice: 'Juice the temple' };
function el(cls, p, ...kids) {
  const e = document.createElement('div');
  e.className = cls; e.append(...kids);
  if (p) { e.style.left = `${p.x}px`; e.style.top = `${p.y}px`; }
  return e;
}
const b = (text) => { const e = document.createElement('b'); e.textContent = text; return e; };
let last = '';
window.poe.on('temple2:show', (d) => {
  const id = JSON.stringify(d);
  if (id === last) return;
  last = id;
  root.style.setProperty('--k', d.k);
  // steps with the same reason share a line
  const why = [];
  d.steps.forEach((s, i) => { const w = why.find((x) => x.why === s.why); if (w) w.n.push(i + 1); else why.push({ why: s.why, n: [i + 1], name: s.name }); });
  const skipped = d.cards.some((c) => c.n === '–');
  root.replaceChildren(
    ...d.road.map((t) => el('t2-tile road', t)),
    ...d.unknown.map((t) => el('t2-tile ask', t, b('?'))),
    ...d.steps.map((s, i) => (s.after ? el('t2-tile wait', s, `after ${s.after}`, b(i + 1)) : el('t2-tile', s, b(i + 1)))),
    ...d.cards.map((c) => el(c.n === '–' || d.steps[c.n - 1]?.after ? 't2-card skip' : c.n === 'KEY' ? 't2-card key' : 't2-card', c, c.n)),
    ...(d.key ? [el('t2-tile', d.key, b('KEY'))] : []),
    ...d.medals.map((m) => el(m.tag === 'SAVE' ? 't2-tag save' : 't2-tag', m, m.tag)),
    ...d.medals.filter((m) => m.on).map((m) => el('t2-tag on', m.on, m.tag)),
    el('t2-box', d.box, b(GOALS[d.goal] || ''), el('', null, d.key ? 'Put the Royal Access Chamber on the tile marked KEY.' : d.now), d.key ? el('t2-why', null, b('KEY: '), d.key.why) : '',
      ...why.map((w) => el('t2-why', null, b(w.n.length > 1 ? `${w.n.join(', ')}: ` : `${w.n[0]} ${w.name}: `), w.why)),
      ...d.medals.filter((m) => m.why).map((m) => el('t2-why medal', null, b(`${m.tag} ${m.name}: `), m.why)).filter((e, i, list) => list.findIndex((o) => o.textContent === e.textContent) === i),
      d.guard ? el('t2-why guard', null, d.guard) : '',
      skipped ? el('t2-why', null, '– : no good tile, leave that card.') : '',
      d.unknown.length ? el('t2-why', null, '? : not recognised. Pick the room on the Temple builder page.') : ''));
});
// the room pictures as pixels (the main process can't open webp): [[name, base64]] -> [[name, { w, h, data }]]
window.pixels = (list) => Promise.all(list.map(async ([name, b64]) => {
  const img = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]));
  const x = new OffscreenCanvas(img.width, img.height).getContext('2d');
  x.drawImage(img, 0, 0);
  let s = '';
  for (const v of x.getImageData(0, 0, img.width, img.height).data) s += String.fromCharCode(v);
  return [name, { w: img.width, h: img.height, data: btoa(s) }];
}));
