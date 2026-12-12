'use strict';
// PoE2 reward overlay: a label next to each row the main process read off the screen. Click-through.
const box = document.getElementById('rw');
const chime = new Audio('sounds/chime.mp3');
window.poe.on('rewards2:show', ({ blocks, chime: ring }) => {
  box.replaceChildren(...blocks.flatMap((b) => b.rows.map((r) => {
    const d = document.createElement('div');
    d.className = `rw-label rw-${b.kind}${r.best ? ' rw-best' : ''}${r.unsure ? ' rw-unsure' : ''}`;
    d.style.left = `${r.left}px`;
    d.style.top = `${r.top}px`;
    d.textContent = r.best ? `★ ${r.label}` : r.label;
    return d;
  })));
  if (ring) { chime.currentTime = 0; chime.play().catch(() => {}); }
});
