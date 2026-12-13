'use strict';
// PoE2 reward overlay: a label next to each row the main process read off the screen, as tall as the row, with
// the Exalted / Divine Orb picture for "ex" / "div". The best row is filled and framed in the list. Click-through.
const box = document.getElementById('rw');
const chime = new Audio('sounds/chime.mp3');
function label(text, icons, size) {
  const out = [];
  for (const part of String(text).split(/( ex\b| div\b)/)) {
    const unit = part.trim();
    if ((unit === 'ex' || unit === 'div') && icons?.[unit]) {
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
      d.append(...(r.best ? [document.createTextNode('★ ')] : []), ...label(r.label, icons, fs));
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
  if (ring) { chime.currentTime = 0; chime.play().catch(() => {}); }
});
