'use strict';
// PoE2 reward overlay: a price column against the panel's right edge, one label per row the main process read off the
// screen, with the Exalted / Divine Orb picture for "ex" / "div". Rows worth little are faded, rows worth a lot
// take the app theme's accent, the best row (and every random
// reward) is filled with the theme's button colour, with a line under its reward. Click-through.
const box = document.getElementById('rw');
function label(text, icons, size) {
  const out = [];
  for (const part of String(text).split(/( ex\b| div\b| chaos\b| mirror\b|\bheadhunter\b)/)) {
    const unit = part.trim();
    if (['ex', 'div', 'chaos', 'mirror', 'headhunter'].includes(unit) && icons?.[unit]) {
      const img = document.createElement('img');
      img.src = icons[unit]; img.alt = unit; img.className = 'rw-cur';
      img.style.width = img.style.height = `${Math.round(size * 1.1)}px`;
      if (unit === 'headhunter') img.style.width = `${Math.round(size * 2.2)}px`; // a belt is twice as wide as tall
      out.push(img);
    } else if (part) out.push(document.createTextNode(part));
  }
  return out;
}
const span = (cls, ...kids) => { const s = document.createElement('span'); s.className = cls; s.append(...kids); return s; };
// the Currency Exchange bar: three rates, "1 [dearer] = N [cheaper]", above the window's title, and how old they are
const NAMES = { div: 'Divine Orb', ex: 'Exalted Orb', chaos: 'Chaos Orb' };
const ago = (t) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'now' : m < 60 ? `${m}m` : `${Math.round(m / 60)}h`; };
let cardShown = false;
function orb(unit, icons, px) {
  if (!icons?.[unit]) return span('xc-unit', unit);
  const img = document.createElement('img');
  img.src = icons[unit]; img.alt = NAMES[unit]; img.className = 'xc-orb';
  img.style.width = img.style.height = `${px}px`;
  return img;
}
function exchangeCard(card, icons) {
  const fs = Math.max(15, Math.min(20, Math.round(card.size * 0.7)));
  const stack = document.createElement('div');
  stack.className = cardShown ? 'xc-stack' : 'xc-stack xc-in';
  stack.style.fontSize = `${fs}px`;
  const d = document.createElement('div');
  d.className = 'xc';
  const px = Math.round(fs * 1.6);
  card.rates.forEach((r, i) => {
    if (i) d.append(span('xc-sep'));
    d.append(span('xc-pair', span('xc-one', '1'), orb(r.from, icons, px), span('xc-eq', '='), span('xc-n', r.text), orb(r.to, icons, px)));
  });
  // the league and how old the prices are: "CoW · 12m"
  const tag = [card.league, card.savedAt ? ago(card.savedAt) : ''].filter(Boolean).join(' · ');
  if (tag) d.append(span('xc-age', tag));
  stack.append(d);
  // the item line's room is always kept (empty and invisible until an item is read), so the rate bar above it never
  // moves when the line comes or goes
  stack.append(card.deal ? dealLine(card.deal, icons, px) : ghostLine(icons, px));
  return stack;
}
function ghostLine(icons, px) {
  const d = document.createElement('div');
  d.className = 'xc xc-deal xc-ghost';
  // as tall as a line with the item's picture, so the rates don't move when it comes
  const pic = span('xc-thing'); pic.style.width = pic.style.height = `${Math.round(px * 1.15)}px`;
  d.append(pic, span('xc-pair', orb('ex', icons, px), span('xc-n', '0')));
  return d;
}
// the item picked in the exchange: what one costs in each payment seen, each also in exalted, the cheapest ticked
// ("✓ cheapest") and the others marked by how much dearer ("+1.5%"); one payment seen: a hint to pick another.
// Selling (an orb under "I Want"): what one brings in each currency, the most ticked ("✓ most"), the others "−3%".
function dealLine(deal, icons, px) {
  const d = document.createElement('div');
  d.className = 'xc xc-deal';
  // the item's picture; its name as text only when no picture is known
  if (deal.icon) {
    const img = document.createElement('img');
    img.src = deal.icon; img.alt = deal.item; img.className = 'xc-orb xc-thing';
    img.style.width = img.style.height = `${Math.round(px * 1.15)}px`;
    d.append(img);
    if (deal.sell) d.append(span('xc-item', 'sells for'));
  } else d.append(span('xc-item', deal.sell ? `${deal.item} sells for` : deal.item));
  const small = Math.round(px * 0.75);
  deal.rows.forEach((r) => {
    d.append(span('xc-sep'));
    const pair = span(r.best ? 'xc-pair xc-best' : 'xc-pair', orb(r.unit, icons, px), span('xc-n', r.per));
    if (r.unit !== 'ex') pair.append(span('xc-eq', '≈'), span('xc-ex', r.ex), orb('ex', icons, small));
    if (r.best) pair.append(span('xc-verdict', deal.sell ? '✓ most' : '✓ cheapest'));
    else if (deal.rows.length > 1) pair.append(span('xc-more', deal.sell ? `−${r.more}%` : `+${r.more}%`));
    d.append(pair);
  });
  if (deal.rows.length === 1) d.append(span('xc-hint', deal.sell ? 'pick another “I Want” to compare' : 'pick another “I Have” to compare'));
  return d;
}
// the bars centred just above the window's title (rates on top, the item's line under them); no room there (title near
// the top of the screen): under the item row, never over the title or the names (the app reads them from the screen)
function placeCard(d, card) {
  const w = d.offsetWidth; const h = d.offsetHeight; const gap = Math.round(card.size * 0.45);
  const above = card.top - gap - h;
  const top = above >= 4 || card.under == null ? Math.max(4, above) : card.under;
  d.style.left = `${Math.round(Math.max(4, Math.min(window.innerWidth - w - 4, card.cx - w / 2)))}px`;
  d.style.top = `${Math.round(Math.min(window.innerHeight - h - 4, top))}px`;
}
window.poe.on('rewards2:show', ({ blocks, icons }) => {
  const nodes = []; let card = null;
  for (const b of blocks) if (b.card) { card = { node: exchangeCard(b.card, icons), data: b.card }; nodes.push(card.node); }
  cardShown = !!card;
  for (const b of blocks) {
    for (const r of b.rows) {
      const size = r.size || 22;
      const fs = Math.max(12, Math.round(size * 0.4));
      const d = document.createElement('div');
      d.className = ['rw-label', `rw-${b.kind}`, r.best && 'rw-best', r.tier && `rw-${r.tier}`, r.unsure && 'rw-unsure', r.waiting && 'rw-waiting'].filter(Boolean).join(' ');
      Object.assign(d.style, { left: `${r.left}px`, top: `${r.top}px`, minHeight: `${Math.round(size * 0.62)}px`, fontSize: `${fs}px` });
      // "31 ex (10 ex each)": the total, and the price of one small under it
      const cut = r.label.indexOf(' (');
      const mark = '';
      // a gem priced from the trade site: a small "trade" in front of the price, on the same line
      const src = r.trade && !r.unsure && !r.waiting ? [span('rw-src', 'trade')] : [];
      // a rumour: its grade as a badge, then the map and its mods
      if (b.kind === 'rumours') {
        d.append(span('rw-main', ...(r.grade ? [span('rw-grade', r.grade)] : []), span('rw-rest', r.rest)));
        if (r.note) d.append(span('rw-note', r.note));
      } else d.append(span('rw-main', ...src, ...(mark ? [span('rw-mark', mark)] : []), ...label(cut < 0 ? r.label : r.label.slice(0, cut), icons, fs)));
      if (cut >= 0 && b.kind !== 'rumours') d.append(span('rw-each', ...label(r.label.slice(cut + 2).replace(/\)$/, ''), icons, Math.round(fs * 0.7))));
      d.dataset.block = b.kind; d.dataset.leftEdge = r.leftEdge ?? '';
      nodes.push(d);
      if (r.frame) {
        const f = document.createElement('div');
        f.className = 'rw-frame';
        Object.assign(f.style, { left: `${r.frame.left}px`, top: `${r.frame.top}px`, width: `${r.frame.width}px` });
        nodes.push(f);
      }
    }
  }
  box.replaceChildren(...nodes);
  if (card) placeCard(card.node, card.data);
  // one column: every price label in a list as wide as the widest, numbers right-aligned
  for (const kind of new Set(blocks.map((b) => b.kind))) {
    const ls = [...box.querySelectorAll(`.rw-label[data-block=${kind}]`)];
    if (kind === 'prices') {
      const wide = Math.max(0, ...ls.map((d) => d.getBoundingClientRect().width));
      for (const d of ls) d.style.width = `${Math.ceil(wide)}px`;
    }
    // a list near the right edge of the screen: all its labels go on the left of the panel instead
    if (!ls.some((d) => d.getBoundingClientRect().right > window.innerWidth - 4)) continue;
    for (const d of ls) if (d.dataset.leftEdge !== '') d.style.left = `${Math.max(4, Number(d.dataset.leftEdge) - d.offsetWidth)}px`;
  }
});
