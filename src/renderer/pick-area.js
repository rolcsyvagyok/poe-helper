'use strict';
// Drag a box over the game; Esc or a right click cancels.
const kind = new URLSearchParams(location.search).get('kind');
const what = { prices: 'the reward list (just the item names)', rumours: 'the Island Rumours list', chime: 'the ritual tribute counter (the 3/4 numbers)' }[kind] || 'the area';
document.getElementById('hint').textContent = `Drag a box over ${what}. Esc cancels.`;
const box = document.getElementById('box');
let start = null;
const rect = (e) => ({ x: Math.min(start.x, e.clientX), y: Math.min(start.y, e.clientY), width: Math.abs(e.clientX - start.x), height: Math.abs(e.clientY - start.y) });
const done = (r) => window.poe.call('rewards2:picked', r);
addEventListener('mousedown', (e) => { if (e.button === 2) return done(null); start = { x: e.clientX, y: e.clientY }; box.hidden = false; });
addEventListener('mousemove', (e) => {
  if (!start) return;
  const r = rect(e);
  Object.assign(box.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.width}px`, height: `${r.height}px` });
});
addEventListener('mouseup', (e) => { if (start) done(rect(e)); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') done(null); });
