'use strict';
// PoE2 reward overlay: a label next to each row the main process read off the screen, as tall as the row, with
// the Exalted / Divine Orb picture for "ex" / "div". The best row is filled and framed in the list. Click-through.
// The price part of every label has the same width, so the first currency pictures sit in one column; "(… each)" sticks out.
const box = document.getElementById('rw');
const chime = new Audio('sounds/chime.mp3');
function label(text, icons, size) {
  const out = [];
  for (const part of String(text).split(/( ex\b| div\b| chaos\b)/)) {
    const unit = part.trim();
    if (['ex', 'div', 'chaos'].includes(unit) && icons?.[unit]) {
      const img = document.createElement('img');
      img.src = icons[unit]; img.alt = unit; img.className = 'rw-cur';
      img.style.width = img.style.height = `${Math.round(size * 1.05)}px`;
      out.push(img);
    } else if (part) out.push(document.createTextNode(part));
  }
  return out;
}
window.poe.on('rewards2:show', ({ blocks, chime: ring, icons }) => {
  const nodes = [];
  for (const b of blocks) {
    for (const r of b.rows) {
      const fs = Math.max(12, Math.round((r.size || 22) * 0.5));
      const d = document.createElement('div');
      d.className = `rw-label rw-${b.kind}${r.best ? ' rw-best' : ''}${r.unsure ? ' rw-unsure' : ''}`;
      Object.assign(d.style, { left: `${r.left}px`, top: `${r.top}px`, height: `${Math.round((r.size || 22) * 0.82)}px`, fontSize: `${fs}px` });
      const cut = r.label.indexOf(' (');
      const main = document.createElement('span');
      main.className = 'rw-main';
      main.append(...(r.best ? [document.createTextNode('★ ')] : []), ...label(cut < 0 ? r.label : r.label.slice(0, cut), icons, fs));
      d.append(main, ...(cut < 0 ? [] : label(r.label.slice(cut), icons, fs)));
      if (b.kind === 'prices') d.dataset.block = 'prices';
      nodes.push(d);
      if (r.frame) {
        const f = document.createElement('div');
        f.className = 'rw-frame';
        Object.assign(f.style, { left: `${r.frame.left}px`, top: `${r.top}px`, width: `${r.frame.width}px`, height: `${Math.round((r.size || 22) * 0.92)}px` });
        nodes.push(f);
      }
    }
  }
  box.replaceChildren(...nodes);
  const mains = [...box.querySelectorAll('[data-block=prices] .rw-main')];
  const wide = Math.max(0, ...mains.map((m) => m.getBoundingClientRect().width));
  for (const m of mains) m.style.minWidth = `${Math.ceil(wide)}px`;
  if (ring) { chime.currentTime = 0; chime.play().catch(() => {}); }
});
