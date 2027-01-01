'use strict';
/* In-game price check overlay. Network calls only happen on explicit clicks
   (trade search). Everything else is already computed from the local cache. */

const { h, mount, fmt, chaosDiv, ago, toast, call, dropLabel, soundButton, normalizeStyle } = window.UI;
const root = document.getElementById('ov');
let current = null;

function fit() {
  requestAnimationFrame(() => {
    // the body scrolls once the window reaches its maximum height, so ask for its full height
    const body = root.querySelector('.ov-body');
    const extra = body ? (body.scrollHeight - body.clientHeight) * (body.currentCSSZoom || 1) : 0;
    window.poe.call('overlay:resize', root.getBoundingClientRect().height + extra + 15).catch(() => {});
  });
}

function close() {
  window.poe.call('overlay:hide').catch(() => {});
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') close();
  // Enter searches (from a min / max box or anywhere outside a button or a list)
  if (e.key === 'Enter' && !e.repeat && !/^(BUTTON|SELECT|TEXTAREA)$/.test(e.target?.tagName || '')) {
    const go = root.querySelector('.tp-go button.primary');
    if (go && !go.disabled) { e.preventDefault(); go.click(); }
  }
});

/** The search's price in the header (an unidentified unique): typical, from the listings. */
window.OverlayTradePrice = (l, divine) => {
  const el = document.querySelector('.ov-hprice[data-trade-price]');
  if (!el) return;
  const v = l?.median ?? l?.min;
  mount(el, v != null ? h('span', { class: 'big' }, window.UI.money(v, divine)) : h('span', { class: 'big faint' }, '–'),
    h('span', { class: 'ov-conf' }, v != null ? `unidentified, ${l.total ?? l.prices?.length ?? 0} listed` : 'none listed unidentified'));
};

/** An unidentified unique jewel's picture until you pick which one it is: a unique of that base you chose */
const UNID_JEWEL_PIC = { 'Crimson Jewel': 'The Red Dream', 'Viridian Jewel': 'The Green Nightmare', 'Cobalt Jewel': 'Apex Mode', 'Prismatic Jewel': "Emperor's Mastery", 'Timeless Jewel': 'Lethal Pride', 'Small Cluster Jewel': 'Natural Affinity' };

/** Top of the overlay: the item drawn the way your filter draws it on the ground. */
function header(item, filterHit, br = null, facts = [], priceEl = null) { // eslint-disable-line no-param-reassign
  const name = item ? (item.rarity === 'Unique' || item.rarity === 'Rare' ? item.name : item.typeLine) : current?.wrongGame ? 'Wrong game' : 'Price check';
  // an unidentified item whose tier the copy doesn't show: drawn with the best look it can get
  const shownAtSomeTier = item?.unidTier == null && filterHit?.byTier?.find((x) => x.action === 'Show');
  if (shownAtSomeTier && filterHit.action === 'Hide') filterHit = { ...filterHit, action: 'Show', style: shownAtSomeTier.style };
  const hidden = filterHit?.action === 'Hide';
  // the header is the drag handle (frameless window); buttons inside it stay clickable
  // the item's picture: a unique by its name, gear by its base, everything else by its name
  const pic = !item ? null : item.rarity === 'Unique' && !item.flags?.unidentified ? window.UI.itemPic(item.name, { size: 48, hint: 'Unique' })
    : ['Rare', 'Magic', 'Normal'].includes(item.rarity) && /armour|weapon|bow|wand|staff|sword|axe|mace|claw|dagger|sceptre|shield|quiver|helmet|glove|boot|bodyarmour|body armour|ring|amulet|belt|jewel|flask|tincture/i.test(item.itemClass || '') ? window.UI.itemPic(item.baseType || item.typeLine, { size: 48, hint: 'BaseType' })
      : item.rarity === 'Unique' && UNID_JEWEL_PIC[item.baseType || item.typeLine] ? window.UI.itemPic(UNID_JEWEL_PIC[item.baseType || item.typeLine], { size: 48, hint: 'Unique' })
      : item.rarity === 'Unique' ? window.UI.itemPic(item.baseType || item.typeLine, { size: 48, hint: 'BaseType' }) : window.UI.itemPic(item.typeLine, { size: 48 });
  if (pic) pic.classList.add('ov-pic');
  // the name on a line of its own, across the whole window (never cut short); under it the picture, the facts
  // in one wrapping row, and the price on the right
  return h('div', { class: 'ground ov-ground ov-head ov-drag', title: 'Drag to move. The next popup opens where you leave it.' },
    h('div', { class: 'ov-name' }, dropLabel(name, filterHit?.style, { rarity: item?.rarity, scale: 0.85, hidden }), filterHit ? soundButton(normalizeStyle(filterHit.style).sound) : null),
    h('div', { class: 'ov-head-tools' }, pinButton(),
      h('button', { class: 'ov-x', title: 'Close (Esc)', 'aria-label': 'Close', onclick: close }, '✕')),
    pic || h('span'),
    (br || facts.length) ? h('div', { class: 'ov-headline' }, rankBadge(item, br),
      // with the badge (it says the tier and "Unidentified") the facts skip that part
      (br ? facts.filter((f) => !/^(unidentified|rare$|magic$|normal$)/.test(f.t)) : facts).map(factChip)) : h('span'),
    priceEl || h('span'));
}

/** A header fact. One that is part of the search is a button: click it to tick or untick that line of the search. */
function factChip(f) {
  if (!f.k) return h('span', { class: 'ov-fact' }, f.t);
  return h('button', { class: 'ov-fact ov-fact-btn', 'data-k': f.k, 'aria-pressed': 'false', title: 'Click to search for this (click again to stop)', onclick: (e) => {
    e.stopPropagation();
    const box = document.querySelector('.ov-trade');
    if (!box?._tick) return;
    box._tick(f.k);
    syncFacts();
  } }, f.t);
}
/** Marks the header facts that are ticked in the search (✓ and filled). */
function syncFacts() {
  const box = document.querySelector('.ov-trade');
  for (const b of document.querySelectorAll('.ov-fact-btn')) {
    const st = box?._isOn ? box._isOn(b.dataset.k) : null;
    b.classList.toggle('static', st === null); // not part of this search
    b.classList.toggle('on', !!st);
    b.setAttribute('aria-pressed', st ? 'true' : 'false');
  }
}

/** Your base rank as a badge in its rank colours, and the item tier ("Tier 5 - Unidentified", "Untiered - Normal item"). */
function rankBadge(item, br) {
  if (!item || !br) return null;
  const rgb = (a) => (a ? `rgb(${a[0]},${a[1]},${a[2]})` : '');
  const lk = br.look || {};
  const bg = lk.background || [80, 80, 80];
  const light = (a) => 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2] > 90;
  const tier = item.unidTier ?? 0;
  // PoE2: the base's tier on Base ranks (S-C), in the look this kind of drop gets; hidden ones say so
  if (br.poe2) {
    const what2 = `${br.kind}${tier ? `, item tier ${tier}` : ''}${br.shown ? '' : ' · hidden'}`;
    return h('span', { class: 'ov-rank', title: `${br.base} is tier ${br.rank} on Base ranks. ${br.shown ? 'Your filter shows' : 'Your filter hides'} this kind of drop (${br.kind.toLowerCase()}) at tier ${br.rank}.` },
      h('span', { class: 'ov-rank-box', style: { background: rgb(bg), color: rgb(lk.text), borderColor: rgb(lk.border) } }, br.rank),
      h('span', { class: 'ov-rank-tier', style: { color: light(bg) ? rgb(bg) : rgb(lk.text) } }, `Tier ${br.rank} - ${what2}`));
  }
  const what = item.flags?.unidentified ? 'Unidentified' : `${item.rarity} item`;
  const unidNote = br.unid?.min != null ? ` Unidentified rank ${br.rank} shows from Tier ${br.unid.min} up.` : '';
  const rareNote = br.rareTier ? ` Rares of it go into the filter's rare Tier ${br.rareTier.tier.replace(/^t/, '')}${br.rareTier.state === 'Off' ? ' (switched off at your strictness)' : ''}.` : '';
  return h('span', { class: 'ov-rank', title: `Base rank ${br.rank} for ${br.base}${br.group ? ` (${br.group})` : ''}.${unidNote}${rareNote}` },
    h('span', { class: 'ov-rank-box', style: { background: rgb(bg), color: rgb(lk.text), borderColor: rgb(lk.border) } }, br.rank),
    h('span', { class: 'ov-rank-tier', style: { color: light(bg) ? rgb(bg) : rgb(lk.text) } }, `${tier ? `Tier ${tier}` : 'Untiered'} - ${what}`));
}

/** PoE2 Alt+E: the base's tier on Base ranks, with buttons to move it; a search's price says which tier it would be. */
function baseTierBox(p) {
  const box = h('div', { class: 'ov-block ov-btier' });
  const TIERS = ['S', 'A', 'B', 'C'];
  let hint = null;
  // the same rule as the price tiers: middle price in chaos, at most B with few listings
  const tierOf = (chaos, n) => { for (const [t, min] of p.baseRank.tiers) if (chaos >= min && (n >= p.baseRank.few || t === 'B')) return t; return 'C'; };
  const draw = () => {
    const br = p.baseRank;
    mount(box, h('div', { class: 't' }, `Base tier of ${br.base}`),
      h('div', { class: 'ov-actions', role: 'group', 'aria-label': 'Move to tier' }, TIERS.map((t) => h('button', {
        class: `sm${t === br.rank ? ' primary' : ''}${hint && t === hint.tier && t !== br.rank ? ' ov-btier-hint' : ''}`, 'aria-pressed': t === br.rank ? 'true' : 'false',
        title: t === br.rank ? 'Its tier now' : `Move ${br.base} to tier ${t}`,
        onclick: () => t !== br.rank && move(t),
      }, t === br.rank ? `✓ ${t}` : hint && t === hint.tier ? `→ ${t}` : t)),
      br.moved ? h('button', { class: 'quiet sm', title: `Back to tier ${br.priceTier}, ${br.top ? 'as one of the best bases of its armour type' : 'from its price'}`, onclick: () => move(null) }, br.top ? 'Default' : 'By price') : null),
      hint ? h('div', { class: 'small ' + (hint.tier === br.rank ? 'muted' : '') }, `This search: typical ${hint.ex} ex ≈ ${hint.chaos} chaos, ${hint.n} listed, so tier ${hint.tier}${hint.tier === br.rank ? ', as it is.' : '. Press → to move it.'}`)
        : h('div', { class: 'small muted' }, br.top ? `${br.moved ? 'Moved by you; it' : 'It'} is one of the best bases of its armour type: tier S by default.` : br.moved ? `Moved by you; its price says tier ${br.priceTier}.` : 'From its trade price as a normal item, item level 82+. Search to compare.'));
  };
  const move = async (tier) => {
    try {
      const br = await call('prices2:move', { base: p.baseRank.base, tier, item: p.item });
      if (br) { p.baseRank = br; current.baseRank = br; previewLook(null); }
      toast(tier ? `${p.baseRank.base}: tier ${tier}` : `${p.baseRank.base}: back to tier ${p.baseRank.rank}`);
    } catch (e) { toast(e.message); }
    draw();
  };
  window.OverlayTradeResult = (l) => {
    if (!box.isConnected || l?.median == null || !p.baseRank.chaosEx) return;
    const chaos = Math.round((l.median / p.baseRank.chaosEx) * 10) / 10;
    hint = { ex: Math.round(l.median * 10) / 10, chaos, n: l.total || 0, tier: tierOf(chaos, l.total || 0) };
    draw();
  };
  draw();
  return box;
}

function collectionBlock(c) {
  const box = h('div', { class: 'ov-block ov-collect' });
  const p2 = document.body.dataset.game === 'poe2';
  const cur = p2 ? 'ex' : 'c';
  const draw = (col) => {
    const all = col.uniques.every((u) => u.have);
    const cheap = col.uniques.every((u) => u.chaos <= col.max);
    mount(box, h('div', { class: 't' }, 'My collection'),
      h('div', { class: 'ov-list' }, col.uniques.map((u) => h('label', { class: 'li check', title: u.have ? 'You have it. Untick if not.' : 'Tick when you have it' },
        h('input', { type: 'checkbox', checked: u.have, onchange: async (e) => { const r = await call('collection:set', { name: u.name, have: e.target.checked, base: col.base }); if (r.base) draw({ ...r.base, own: col.own }); } }),
        h('span', { style: { fontWeight: u.name === col.own ? 700 : 400 } }, u.name, u.name === col.own ? h('span', { class: 'faint' }, ' (this one)') : null),
        h('span', { class: 'spacer' }), h('span', { class: u.chaos > col.max ? '' : 'muted' }, chaosDiv(u.chaos, null))))),
      h('div', { class: 'small ' + (col.hidden ? '' : 'faint') }, col.hidden ? `✓ You have every unique on ${col.base} and none is worth more than ${col.max}${cur}, so your filter hides it${p2 ? '' : ' (Foulborn and Replica ones still show)'}.`
        : all && !cheap ? `You have them all, but one is worth more than ${col.max}${cur}, so it still shows.`
          : `When you have every unique on ${col.base} and none is worth more than ${col.max}${cur}, your filter hides it.`));
  };
  draw(c);
  return box;
}

let kept = false;
function pinButton() {
  const b = h('button', { class: 'ov-pin' + (kept ? ' on' : ''), 'aria-pressed': kept ? 'true' : 'false', title: kept ? 'Stays open until Esc or ✕. Click to let it close when you click somewhere else.' : 'Keep this popup open', onclick: () => window.poe.call('overlay:keep', !kept).catch(() => {}) }, '📌');
  return b;
}
window.poe.on('overlay:kept', (on) => {
  kept = !!on;
  const b = root.querySelector('.ov-pin');
  if (b) { b.classList.toggle('on', kept); b.setAttribute('aria-pressed', kept ? 'true' : 'false'); }
});

// PoB's colour codes, with its gain green and loss red as the app's colour-blind safe blue and orange
const POB_COLOURS = ['#000000', '#ff0000', '#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff', '#ffffff', '#b3b3b3', '#666666'];
const CB_SAFE = { '#33ff77': '#6cb4ff', '#dd0022': '#ff8a3d', '#00ff00': '#6cb4ff', '#ff0000': '#ff8a3d' };
function pobText(str) {
  const out = [];
  let colour = null;
  let last = 0;
  let m;
  const re = /\^x([0-9a-fA-F]{6})|\^(\d)/g;
  const text = String(str ?? '');
  const push = (t) => { if (t) out.push(colour && colour !== '#ffffff' ? h('span', { style: { color: colour } }, t) : t); };
  while ((m = re.exec(text))) {
    push(text.slice(last, m.index));
    colour = m[1] ? `#${m[1]}` : POB_COLOURS[Number(m[2])];
    colour = CB_SAFE[String(colour).toLowerCase()] || colour;
    last = re.lastIndex;
  }
  push(text.slice(last));
  return out;
}
// the quick compare shows only what the item does to your damage and your effective HP
const KEEP_ROW = /Average Damage|Effective Hit Pool/i;
const DPS_ROW = /\b(Full DPS|Combined DPS|Total DPS|Hit DPS)\b/i; // builds with no Average Damage line (damage over time)
function pobSection(pb) {
  // a new snapshot of your character from pathofexile.com, then this item compared again
  const snap = h('button', { class: 'quiet sm', title: 'Takes a new snapshot of your character (your gear now) and compares this item again', onclick: async () => {
    if (!current?.text) return;
    snap.disabled = true; snap.textContent = 'Snapshot…';
    let here = pobSection({ loading: true, build: pb.build });
    slot.replaceWith(here); fit();
    let next;
    try { next = await call('overlay:snapshotCompare', current.text); } catch (e) { next = { error: String(e?.message || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''), build: pb.build }; }
    if (current) current = { ...current, pob: next };
    const done = pobSection(next);
    here.replaceWith(done); here = done; fit();
  } }, 'New snapshot');
  const slot = h('div');
  const box = h('div', { class: 'ov-block ov-pob' }, h('div', { class: 't row', style: { gap: '6px' } }, h('span', {}, 'With your build', pb.build ? h('span', { class: 'faint' }, ` (${pb.build})`) : null), h('span', { class: 'spacer' }), pb.loading ? null : snap));
  slot.append(box);
  if (pb.loading) { box.append(h('div', { class: 'small muted' }, h('span', { class: 'spin' }), ' Path of Building is working it out…')); return slot; }
  if (pb.error || pb.r?.error) { box.append(h('div', { class: 'small warn' }, pb.error || pb.r.error)); return slot; }
  const lines = pb.r?.lines || [];
  const first = lines.findIndex((l) => /will give you/.test(l.text || ''));
  const cmp = first >= 0 ? lines.slice(first).filter((l) => !/^\^x80A080Tip:/.test(l.text || '')) : [];
  if (!cmp.length) { box.append(h('div', { class: 'small muted' }, 'This item doesn\'t fit any slot of this build, or changes nothing.')); return slot; }
  const plain = (t) => String(t || '').replace(/\^x[0-9A-Fa-f]{6}|\^\d/g, '');
  const head = cmp.filter((l) => !l.sep && /will give you/.test(l.text || ''));
  const rows = cmp.filter((l) => !l.sep && !/will give you/.test(l.text || ''));
  const keep = rows.some((l) => /Average Damage/i.test(plain(l.text))) ? rows.filter((l) => KEEP_ROW.test(plain(l.text)))
    : rows.filter((l) => KEEP_ROW.test(plain(l.text)) || DPS_ROW.test(plain(l.text))).slice(0, 2);
  for (const l of cmp) {
    if (l.sep) continue;
    if (head.includes(l)) box.append(h('div', { class: 'ov-pob-head' }, String(l.text).split('\n').map((t) => h('div', {}, pobText(t)))));
    else if (keep.includes(l)) box.append(h('div', { class: 'ov-pob-row' }, pobText(l.text)));
  }
  if (!keep.length) box.append(h('div', { class: 'small muted' }, 'No change to your damage or effective HP.'));
  return slot;
}

function render(p) {
  current = p;
  // Path of Exile 2 prices in exalted and divine orbs
  window.UI.setUnits(p.units || null);
  document.body.dataset.game = p.game || 'poe1';
  if (p.loading) {
    mount(root, header(null), h('div', { class: 'ov-body' }, h('div', { class: 'muted' }, h('span', { class: 'spin' }), ' Pricing')));
    return fit();
  }
  if (p.wrongGame) {
    const [open, set] = p.wrongGame === 'poe2' ? ['2', '1'] : ['1', '2'];
    mount(root, header(null), h('div', { class: 'ov-body' },
      h('div', { class: 'warn' }, `⚠ You're playing Path of Exile ${open}, but PoE Helper is set to PoE${set}. Price checks and overlays won't work until you switch.`),
      h('button', { style: { marginTop: '8px' }, onclick: () => call('game:switch', p.wrongGame) }, `Switch to PoE${open}`)));
    return fit();
  }
  if (p.error && !p.item) {
    mount(root, header(null), h('div', { class: 'ov-body' }, h('div', { class: 'muted' }, p.error)));
    return fit();
  }
  const { item, price, filterHit, filterWhere } = p;
  const divine = price?.divine;
  const facts = [];
  // gear: say its rarity, since the filter treats a magic Amethyst Ring very differently from a rare one
  const gearRarity = ['Normal', 'Magic', 'Rare'].includes(item.rarity) && !/Currency|Gem|Map|Card|Fragment|Incubator|Contract|Blueprint|Viscera/i.test(item.itemClass || '') ? item.rarity.toLowerCase() : null;
  // only what matters for the price; a fact with k ticks that part of the search when clicked
  const fact = (t, k = null) => facts.push({ t, k });
  // a magic item's search is for magic ones: its chip ticks that (click it for rares too)
  if (gearRarity) fact(gearRarity, gearRarity === 'magic' ? 'magicOnly' : null);
  if (item.typeLine && item.name && item.name !== item.typeLine) fact(item.typeLine, 'base');
  else if (gearRarity === 'magic' && item.baseType && item.baseType !== item.typeLine) fact(item.baseType, 'base');
  if (item.itemLevel) fact(`item level ${item.itemLevel}`, 'ilvl');
  if (item.gemLevel) fact(`level ${item.gemLevel}${item.quality ? `, ${item.quality}% quality` : ''}`, 'gemLevel');
  if (item.sockets?.links >= 5) fact(`${item.sockets.links}-link`, 'links');
  if (item.mapTier) fact(`tier ${item.mapTier}`, 'mapTier');
  for (const inf of item.influences || []) fact(inf, `infl:${inf}`);
  const F = item.flags || {};
  // Foulborn is part of the search (click it to search any of the unique, Foulborn or not)
  for (const [k, word] of [['fractured', 'fractured'], ['synthesised', 'synthesised'], ['foulborn', 'Foulborn'], ['vestigial', 'vestigial'], ['mirrored', 'mirrored'], ['split', 'split']]) if (F[k]) fact(word, k === 'foulborn' && item.rarity === 'Unique' ? 'foulborn' : null);
  if (F.unidentified) fact(item.unidTier != null ? `unidentified, item tier ${item.unidTier}` : 'unidentified', 'unid');
  if (F.corrupted) fact(F.twiceCorrupted ? 'twice corrupted' : 'corrupted', 'corrupted');

  const body = h('div', { class: 'ov-body' });
  // the facts sit in the header next to the rank badge (rare, item level 85, Hunter…)
  current.facts = facts;
  // a weapon's own DPS (its damage times attacks per second, as the game shows them)
  if (p.weapon) {
    const w = p.weapon;
    body.append(h('div', { class: 'ov-dps' },
      h('span', {}, h('b', {}, String(w.phys)), ' physical DPS'),
      h('span', {}, h('b', {}, String(w.ele)), ' elemental DPS'),
      w.chaos ? h('span', {}, h('b', {}, String(w.chaos)), ' chaos DPS') : null,
      h('span', {}, h('b', {}, String(w.total)), ' total DPS'),
      h('span', { class: 'faint' }, `${w.aps} attacks per second`)));
  }

  // --- price ---
  // rares and magic items: poe.ninja's base price says nothing about the mods, so it isn't shown; Search prices them
  const modPriced = ['Magic', 'Rare'].includes(item.rarity) && gearRarity;
  let priceEl = null;
  const unidU = item.rarity === 'Unique' && item.flags?.unidentified;
  // an unidentified unique: poe.ninja prices identified ones only. Its price is what unidentified ones are listed for
  // (the search below puts it top right); when its base has one unique (Voices), each identified version is listed
  if (unidU) {
    const ms = price?.matches || [];
    if (ms.length > 1 && new Set(ms.map((m) => m.name)).size === 1) {
      const label = (m) => m.variant || (m.name === 'Voices' ? '1 passive' : 'other');
      const order = (m) => (/(\d+)/.exec(label(m)) ? Number(/(\d+)/.exec(label(m))[1]) : 99);
      body.append(h('div', { class: 'ov-block' }, h('div', { class: 't' }, `Identified ${ms[0].name}, by version`),
        h('div', { class: 'ov-list' }, [...ms].sort((a, b) => order(a) - order(b)).map((m) => h('div', { class: 'li' },
          h('span', { class: 'muted', title: m.listingCount != null ? `${m.listingCount} listed` : '' }, label(m), m.listingCount != null && m.listingCount < 5 ? h('span', { class: 'faint' }, ` · only ${m.listingCount} listed`) : null),
          h('span', { class: 'spacer' }), h('span', {}, chaosDiv(m.chaos, divine)))))));
    }
    priceEl = h('div', { class: 'ov-hprice', 'data-trade-price': '1', title: 'What unidentified ones are listed for (the search below)' },
      h('span', { class: 'big faint' }, '…'), h('span', { class: 'ov-conf' }, 'unidentified'));
  } else if (price?.found && !modPriced) {
    const conf = { high: ['good', 'Plenty of listings', '●'], medium: ['warn', 'Some listings', '◐'], low: ['bad', 'Few listings', '○'], range: ['warn', 'Versions differ', '◐'], exchange: ['warn', 'Bulk exchange', '◐'] }[price.confidence] || ['', '', ''];
    // the price is the hero: big, in the header, with how sure it is under it
    // (no poe.ninja price yet: the bulk exchange's fair price, the 3rd cheapest seller online)
    const src = price.source === 'exchange' ? `Bulk exchange: the 3rd cheapest of ${price.sellers} sellers online, ${Math.max(1, Math.round((Date.now() - price.exchangeAt) / 60000))} min ago. poe.ninja has no price for it yet.` : divine && price.chaos >= divine ? `${fmt(price.chaos)} ${p.units?.smallName || 'chaos'} on poe.ninja` : 'poe.ninja price';
    priceEl = h('div', { class: 'ov-hprice', title: src },
      h('span', { class: 'big' }, window.UI.money(price.chaos, divine)),
      conf[1] ? h('span', { class: `ov-conf ${conf[0]}` }, h('span', { 'aria-hidden': 'true' }, conf[2]), ` ${conf[1]}`) : null);
    if (price.stackSize > 1) body.append(h('div', { class: 'small' }, `Your stack of ${price.stackSize} is worth `, h('b', {}, chaosDiv(price.totalChaos, divine))));
    if (price.range && !(item.rarity === 'Unique' && item.flags?.unidentified)) body.append(h('div', { class: 'small muted' }, item.flags?.unidentified ? `Uniques on this base sell for ${fmt(price.range[0])} to ${fmt(price.range[1])} ${p.units?.smallName || 'chaos'}. Identify it to know which one it is.` : `Versions of this unique sell for ${fmt(price.range[0])} to ${fmt(price.range[1])} ${p.units?.smallName || 'chaos'}. Check the mods.`));
    // an unidentified unique: every unique on its base, most valuable first (thin listings marked)
    const unidUnique = item.rarity === 'Unique' && item.flags?.unidentified;
    if (price.matches?.length > 1 && !unidUnique && !/Map$/i.test(price.category || '')) { // maps: the tier decides, the list only repeats it
      body.append(h('div', { class: 'ov-block' }, h('div', { class: 't' }, unidUnique ? 'Uniques on this base, most valuable first' : 'Close matches'),
        h('div', { class: 'ov-list' }, price.matches.slice(0, unidUnique ? 8 : 4).map((m) => h('div', { class: 'li' },
          h('span', { class: 'muted', title: m.listingCount != null ? `${m.listingCount} listed` : '' }, unidUnique ? `${m.name}${m.variant ? ` (${m.variant})` : ''}${m.links ? `, ${m.links}-link` : ''}${m.listingCount != null && m.listingCount < 5 ? ` · only ${m.listingCount} listed` : ''}` : [m.variant, m.links ? `${m.links}-link` : null, m.gemLevel ? `${m.gemLevel}/${m.gemQuality || 0}%` : null, m.corrupted ? 'corrupted' : null, m.levelRequired && price.category === 'BaseType' ? `ilvl ${m.levelRequired}+` : null].filter(Boolean).join(', ') || m.name),
          h('span', { class: 'spacer' }),
          h('span', {}, chaosDiv(m.chaos, divine)))))));
    }
  } else if (price && !p.warrant && !modPriced && p.kind !== 'rare' && p.kind !== 'magic' && !(item.rarity === 'Unique' && item.flags?.unidentified)) {
    body.append(h('div', { class: 'muted' }, 'poe.ninja has no price for this item.'));
  }
  // (the "prices from N min ago" line is gone: it said little and took space)

  // --- filter ---
  // which rule decides it, and where that rule is in your filter (the tier block below says it when it can move the base)
  const whereText = filterWhere ? (filterWhere.tier ? `${filterWhere.text}, ${window.TierNames.tierName({ tier: filterWhere.tier.tier, type: filterWhere.tier.type, customName: filterWhere.tier.name })}` : filterWhere.text) : null;
  // gear (white, magic, rare): no filter text; the header's look, rank badge and tier say it
  const gearItem = ['Normal', 'Magic', 'Rare'].includes(item.rarity) && !!gearRarity;
  const filterNote = h('div', { class: 'ov-filter-note' });
  if (gearItem) { /* nothing */ } else if (filterHit?.byTier && item.unidTier == null) {
    // unidentified, and the game's copy doesn't say the item tier: what the filter does at each tier
    function what(c) { return /gear->tiered/.test(c) ? 'Unid item tiers' : /hidelayer/.test(c) ? 'Hide layer' : /\$type->rr\b/.test(c) ? 'Rares by base' : (/\$type->(\S+)/.exec(c || '') || [])[1] || 'a rule'; }
    const groups = [];
    for (const x of filterHit.byTier) {
      const last = groups[groups.length - 1];
      if (last && last.action === x.action) { last.tiers.push(x.tier); last.whats.add(what(x.comment)); } else groups.push({ ...x, tiers: [x.tier], whats: new Set([what(x.comment)]) });
    }
    const span = (t) => (t.length === 5 ? 'Every tier' : t.length === 1 ? `Tier ${t[0]}` : t[0] === 5 ? `Tier ${t[t.length - 1]} and up` : `Tier ${t[t.length - 1]}–${t[0]}`);
    filterNote.append(h('div', { class: 'small muted' }, 'The game\'s copy doesn\'t show the item tier, so your filter decides by it: ',
      groups.map((g, i) => h('span', {}, i ? '; ' : '', h('b', {}, span(g.tiers)), ` ${g.action === 'Hide' ? 'hidden' : 'shown'} (${[...g.whats].join(', ')})`)), '. The label on the ground says the tier.'));
  }

  // your base rank: the badge in the header (its tooltip has the details)

  // --- unique collection: tick the uniques you own; a base where you own every one and all are cheap is hidden ---
  // (not for jewels: a jewel base has dozens of uniques; tick them on the My collection page)
  if (p.collection?.uniques?.length && !/jewel/i.test(item.itemClass || '')) body.append(collectionBlock(p.collection));

  // --- Path of Building: what this item does to your build (the compare hotkey only) ---
  if (p.pob) body.append(pobSection(p.pob));

  // --- actions ---
  const tradeBox = h('div', { class: 'ov-block ov-trade', style: { display: 'none' } });
  tradeBox.addEventListener('change', () => syncFacts());
  // an unidentified (or white) item decided by the item tier rules: those are set on Base ranks, so the
  // "move to another tier" controls (for identified rares) don't apply to it
  const byUnidTier = /gear->(tiered|memorystrand)/.test(filterHit?.comment || '') || (item.unidTier == null && filterHit?.byTier?.some((x) => /gear->tiered/.test(x.comment || '')));
  const ti = byUnidTier && p.baseRank ? null : p.tierInfo;
  // the same names as on the Loot filter page
  const nameOf = (type, o) => window.TierNames.tierName({ tier: o.tier, type, customName: o.name });
  const tierLabel = (t, type = ti?.type) => nameOf(type, (ti?.options || []).find((o) => o.tier === t) || { tier: t });
  const stateNote = (o) => (o.state === 'Off' ? ' (off)' : o.action === 'Hide' ? ' (hidden)' : '');
  let tierControls = null;
  if (ti && !ti.notListed) {
    // FilterBlade tiers: hide the base or move it to another tier of its category
    const rows = [h('div', { class: 't' }, `In your filter: ${ti.label}, ${tierLabel(ti.tier)}`)];
    if (ti.hiddenByYou) {
      rows[0].textContent = `In your filter: ${ti.label}, hidden by you`;
      rows.push(h('div', { class: 'small muted' }, 'You hid this. Pick a tier to show it again; the first one is where your filter had it.'));
    }
    if (ti.byCondition) {
      rows[0].textContent = `In your filter: ${ti.label}, ${nameOf(ti.type, ti)}`;
      rows.push(h('div', { class: 'small muted' }, `This tier takes items by ${ti.conditions.length ? ti.conditions.map(readableCondition).join(' and ') : 'their properties'}, not by name, so there is nothing to move. Change its look on the Loot filter page in the app.`),
        h('div', { class: 'ov-actions' },
          h('button', { onclick: () => setTierShown(ti, ti.state === 'Hide' ? 'Show' : 'Hide') }, ti.state === 'Hide' ? 'Show this tier' : 'Hide this tier')));
    }
    if (ti.state === 'Off') {
      rows.push(h('div', { class: 'small muted' }, 'FilterBlade switched this tier off for your strictness, so the game skips it and the item falls through to a later rule.'),
        h('div', { class: 'ov-actions' }, h('button', { class: 'primary', onclick: () => switchOn(ti) }, `Switch ${tierLabel(ti.tier)} on`)));
    }
    if (ti.options.length && ti.state !== 'Off') {
      const opts = ti.options.map((o) => h('option', { value: o.tier, selected: o.tier === ti.tier }, `${nameOf(ti.type, o)}${o.original ? ' (where your filter had it)' : ''}${stateNote(o)}`));
      const sel = h('select', { 'aria-label': 'Move to tier' }, opts);
      // picking a tier shows its look at the top, so you see what it will look like on the ground
      sel.addEventListener('change', () => previewLook(ti.options.find((o) => o.tier === sel.value)));
      rows.push(h('div', { class: 'ov-actions' }, sel, h('button', { onclick: () => moveTier(ti.type, ti.base, sel.value, ti.options.find((o) => o.tier === sel.value)) }, ti.hiddenByYou ? 'Show here' : 'Move'), ti.hiddenByYou ? null : h('button', { onclick: () => moveTier(ti.type, ti.base, '__hide__') }, 'Hide')));
      // each tier's typical price, like the tier list in the app ("Tier 2, typically 1 div")
      call('tiers:prices', ti.type).then((pr) => {
        if (!pr?.tiers) return;
        ti.options.forEach((o, i) => {
          const med = pr.tiers[o.key || `${ti.type}|${o.tier}`]?.median;
          if (med != null) opts[i].textContent = `${nameOf(ti.type, o)}, typically ${chaosDiv(med, pr.divine)}${o.original ? ' (where your filter had it)' : ''}${stateNote(o)}`;
        });
      }).catch(() => {});
    }
    tierControls = h('div', { class: 'ov-block' }, rows);
  }
  // not in any tier that is on: put it into one
  if (ti?.candidates?.length) {
    const sel = h('select', { 'aria-label': 'Category and tier' }, ti.candidates.map((c) => h('optgroup', { label: c.label }, c.tiers.map((o) => h('option', { value: `${c.type}\t${o.tier}` }, `${c.label}: ${nameOf(c.type, o)}${stateNote(o)}`)))));
    sel.addEventListener('change', () => { const [type, tier] = sel.value.split('\t'); previewLook(ti.candidates.find((c) => c.type === type)?.tiers.find((o) => o.tier === tier)); });
    const add = h('div', { class: 'ov-block' },
      h('div', { class: 't' }, ti.notListed ? `${ti.base} isn't in any tier of your filter. Put it into` : 'Or put it into a tier that is on'),
      h('div', { class: 'ov-actions' }, sel, h('button', { class: ti.notListed ? 'primary' : '', onclick: () => { const [type, tier] = sel.value.split('\t'); moveTier(type, ti.base, tier, ti.candidates.find((c) => c.type === type)?.tiers.find((o) => o.tier === tier)); } }, 'Add')));
    tierControls = tierControls ? h('div', { class: 'stack', style: { gap: '10px' } }, tierControls, add) : add;
  }
  const inTier = ti && !ti.notListed;
  // "Show in app": the tier the base is in, else the part of the Loot filter page whose rule decides the item
  // gear with a base rank: Base ranks, with the base marked
  // a cluster jewel opens the Cluster jewels price table, at its row
  const goto = p.cluster ? { page: 'filters', special: 'clustergrid', cluster: p.cluster } : p.baseRank ? { page: 'filters', special: 'basematrix', base: p.baseRank.base } : inTier ? { page: 'filters', type: ti.type, key: ti.key, tier: ti.tier, base: ti.base } : filterWhere?.goto ? { ...filterWhere.goto, base: item.baseType || item.typeLine } : null;
  const gear = ['Normal', 'Magic', 'Rare'].includes(item.rarity) && !!(item.baseType || item.typeLine) && !['currency', 'divination', 'gem', 'map', 'fragment'].includes(p.kind);
  const actions = h('div', { class: 'ov-actions' },
    gear ? h('button', { class: 'quiet sm', title: 'Add this base to My bases in your filter, for the item levels you choose', onclick: () => openMyBase(quickBox) }, '+ My bases') : null,
    gear ? h('button', { class: 'quiet sm', title: 'Open Crafting with this item: what can still roll on it, and how likely', onclick: () => call('app:show', { goto: { page: 'craft', text: item.raw } }) }, 'Craft') : null,
    inTier ? null : h('button', { class: 'quiet sm', title: 'Choose rarities and item levels, then hide', onclick: () => openQuick('hide', quickBox) }, 'Hide…'),
  );
  // the loot filter in one line: shown or hidden, by what; "Change" opens the tier controls
  const hiddenNow = filterHit?.action === 'Hide';
  const where = gearItem && p.baseRank ? `Base ranks, ${p.baseRank.poe2 ? 'tier' : 'rank'} ${p.baseRank.rank || '–'}` : whereText;
  const changeBox = tierControls && !gearItem ? h('div', { class: 'ov-change', hidden: true }, tierControls) : null;
  const strip = h('div', { class: 'ov-filter' + (hiddenNow ? ' hidden' : '') },
    h('span', { class: 'ov-filter-ico', 'aria-hidden': 'true' }, window.UI.icon(hiddenNow ? 'eyeoff' : 'eye', { size: 16 })),
    h('span', { class: 'ov-filter-t', title: filterHit?.line ? `Line ${filterHit.line} of your filter` : '' }, h('b', {}, hiddenNow ? 'Hidden' : filterHit ? 'Shown' : 'No rule'), where ? ` · ${where}` : ''),
    h('span', { class: 'spacer' }),
    changeBox ? h('button', { class: 'quiet sm', 'aria-expanded': 'false', onclick: (e) => { changeBox.hidden = !changeBox.hidden; e.currentTarget.setAttribute('aria-expanded', String(!changeBox.hidden)); e.currentTarget.textContent = changeBox.hidden ? 'Change' : 'Close'; fit(); } }, 'Change') : null,
    h('button', { class: 'quiet sm ov-goto', title: p.cluster ? 'Open the Cluster jewels price table at this jewel' : p.baseRank ? `Open Base ranks with ${p.baseRank.base} marked` : inTier ? `Open the app at ${ti.label}, ${tierLabel(ti.tier)} with ${ti.base} picked` : goto ? `Open the app at ${whereText}` : 'Open the app',
      onclick: () => call('app:show', goto ? { goto } : null) }, goto ? 'Show in loot filter' : 'Open app'));
  if (changeBox && ti?.state === 'Off') changeBox.hidden = false;
  const quickBox = h('div', { class: 'ov-block', style: { display: 'none' } });
  // currency, fragments, cards…: the live bulk exchange
  const bulkBox = h('div', { class: 'ov-block' });
  if (p.bulk) { if (p.autoBulk) bulkSection(bulkBox); else mount(bulkBox, h('button', { class: 'sm', onclick: () => bulkSection(bulkBox) }, 'Check the live exchange')); }
  body.append(...(p.bulk ? [bulkBox] : []));
  // the mods and the search first; "Show in loot filter" and the other buttons at the bottom
  // the loot filter line last: the price and the search come first
  // Path of Exile 2: whether your filter shows it (with "Show in loot filter") first, always in sight; then the search
  if (p.game === 'poe2') body.append(...(filterHit ? [strip] : []), tradeBox, ...(p.baseRank?.poe2 ? [baseTierBox(p)] : []));
  else body.append(tradeBox, strip, ...(filterNote.childNodes.length ? [filterNote] : []), ...(changeBox ? [changeBox] : []), actions, quickBox);
  // the mod picker opens right away for anything sold on the trade site; only "Search" asks GGG
  if (p.warrant) openMerc(tradeBox, p.warrant);
  else if (p.tradeable) openTrade(tradeBox);

  root.dataset.rarity = String(item.rarity || '').toLowerCase();
  mount(root, header(item, filterHit, p.baseRank, facts, priceEl), body);
  fit();
}

/** Draw the item at the top with a tier's look (o: an option from tierInfo, with its style). */
function previewLook(o) {
  const head = root.querySelector('.ov-ground');
  if (!head || !current) return;
  const hit = o ? { action: o.action === 'Hide' || o.state === 'Hide' ? 'Hide' : 'Show', style: o.style || {} } : current.filterHit;
  head.replaceWith(header(current.item, hit, current.baseRank, current.facts));
  syncFacts();
}

async function moveTier(type, base, to, option) {
  try {
    // a base read from the game's item text is a real name (a magic item's base is only our reading)
    const r = await call('tiers:move', { type, bases: [base], to, force: current.item?.rarity !== 'Magic' });
    if (r?.leftOut?.includes(base)) return toast(`${base} wasn't added: the game doesn't know that name.`);
    if (to === '__hide__') { toast(`${base} is now hidden. Zone or reload the filter in game.`); return close(); }
    // stay open with the item drawn in its new tier's look
    if (option) { previewLook(option); current.filterHit = { ...(current.filterHit || {}), action: option.action === 'Hide' ? 'Hide' : 'Show', style: option.style || {} }; }
    const where = root.querySelector('.ov-block .t');
    if (where && option) where.textContent = `In your filter: ${current.tierInfo?.label || ''}, ${window.TierNames.tierName({ tier: to, type, customName: option.name })}`;
    toast(`${base} moved. Zone or reload the filter in game.`);
  } catch { /* toast shown */ }
}

/** "MapTier >= 16" -> "map tier 16 or higher" */
function readableCondition(c) {
  // NeverSink's "any mod" trick: HasExplicitMod >=8 "a" "e" "i" "o" "u" "y" = 8 or more mods
  const many = /^HasExplicitMod\s*>=\s*(\d+)\s+"a" "e" "i" "o" "u" "y"/.exec(c);
  if (many) return `${many[1]} or more mods`;
  const flag = /^(Corrupted|Identified|Mirrored|FracturedItem|SynthesisedItem|AnyEnchantment|HasImplicitMod)\s+(True|False)$/.exec(c);
  if (flag) {
    const word = { Corrupted: 'corrupted', Identified: 'identified', Mirrored: 'mirrored', FracturedItem: 'fractured', SynthesisedItem: 'synthesised', AnyEnchantment: 'enchanted', HasImplicitMod: 'with implicit mods' }[flag[1]];
    return flag[2] === 'True' ? word : `not ${word}`;
  }
  const m = /^(\w+)\s*(>=|<=|==|=|>|<)?\s*(.+)$/.exec(c);
  if (!m) return c;
  const what = { MapTier: 'map tier', ItemLevel: 'item level', AreaLevel: 'area level', Quality: 'quality', StackSize: 'stack size', GemLevel: 'gem level', DropLevel: 'drop level', Sockets: 'sockets', LinkedSockets: 'linked sockets' }[m[1]]
    || m[1].replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
  const v = m[3].replace(/"/g, '');
  return { '>=': `${what} ${v} or higher`, '<=': `${what} ${v} or lower`, '>': `${what} above ${v}`, '<': `${what} below ${v}` }[m[2]] || `${what} ${v}`;
}

async function setTierShown(ti, action) {
  try {
    await call('tiers:action', { key: ti.key, action });
    toast(`${ti.label}, ${window.TierNames.tierName({ tier: ti.tier, type: ti.type })}: ${action === 'Hide' ? 'hidden' : 'shown'}. Zone or reload the filter in game.`);
    close();
  } catch { /* toast shown */ }
}

async function switchOn(ti) {
  try {
    await call('tiers:action', { key: ti.key, action: 'Show' });
    toast(`${ti.label}: tier switched on. Zone or reload the filter in game.`);
    close();
  } catch { /* toast shown */ }
}

/** "+ My bases": this base, from item level X (default: this item's), for the rarities you tick. */
function openMyBase(box) {
  const item = current.item;
  const base = item.baseType || item.typeLine;
  const ORDER = ['Normal', 'Magic', 'Rare'];
  const boxes = Object.fromEntries(ORDER.map((r) => [r, h('input', { type: 'checkbox', checked: true })]));
  const min = h('input', { type: 'number', min: 1, max: 100, value: item.itemLevel || '', placeholder: 'Any', style: { width: '64px' }, 'aria-label': 'Lowest item level' });
  const max = h('input', { type: 'number', min: 1, max: 100, placeholder: 'Any', style: { width: '64px' }, 'aria-label': 'Highest item level' });
  const save = h('button', { class: 'primary' }, `Add ${base}`);
  save.onclick = async () => {
    const rarities = ORDER.filter((r) => boxes[r].checked);
    if (!rarities.length) return toast('Tick at least one rarity.');
    try {
      await call('bases:add', { text: current.text, ilvlMin: min.value || null, ilvlMax: max.value || null, rarities });
      toast(`${base} added to My bases. Zone or reload the filter in game.`);
      box.style.display = 'none';
      fit();
    } catch { /* toast */ }
  };
  box.style.display = '';
  mount(box,
    h('div', { class: 't' }, `Add ${base} to My bases`),
    h('div', { class: 'row small', style: { gap: '8px' } },
      h('span', { class: 'muted' }, 'Item level'), min, h('span', { class: 'muted' }, 'to'), max,
      h('button', { class: 'quiet sm', onclick: () => { min.value = 82; } }, '82+'),
      h('button', { class: 'quiet sm', onclick: () => { min.value = 86; } }, '86+')),
    h('div', { class: 'row', style: { gap: '12px' } }, ORDER.map((r) => h('label', { class: `check small r-${r}` }, boxes[r], r))),
    h('div', { class: 'small faint' }, 'Shown above all your other tiers with the My bases look. Edit it under Loot filter → My bases.'),
    h('div', { class: 'row' }, save, h('button', { class: 'quiet', onclick: () => { box.style.display = 'none'; fit(); } }, 'Cancel')));
  fit();
  min.focus();
}

/** Hide / Highlight form: which rarities and which item levels the rule covers. */
function openQuick(kind, box) {
  const item = current.item;
  const base = item.baseType || item.typeLine;
  const ORDER = ['Normal', 'Magic', 'Rare'];
  const unique = item.rarity === 'Unique';
  const plain = ORDER.includes(item.rarity);
  const defaults = !plain ? [] : kind === 'hide' ? ORDER.slice(0, ORDER.indexOf(item.rarity) + 1) : [item.rarity];
  const boxes = Object.fromEntries(ORDER.map((r) => [r, h('input', { type: 'checkbox', checked: defaults.includes(r) })]));
  const min = h('input', { type: 'number', min: 1, max: 100, placeholder: 'Any', style: { width: '64px' } });
  const max = h('input', { type: 'number', min: 1, max: 100, placeholder: 'Any', style: { width: '64px' } });
  const save = h('button', { class: 'primary' });
  const label = () => {
    const picked = ORDER.filter((r) => boxes[r].checked);
    const rw = plain && picked.length && picked.length < 3 ? picked.map((r) => r.toLowerCase()).join('/') + ' ' : plain && picked.length === 3 ? 'all ' : '';
    const lv = min.value && max.value ? ` ${min.value}-${max.value}` : min.value ? ` ${min.value}+` : max.value ? ` up to ${max.value}` : '';
    save.textContent = `${kind === 'hide' ? 'Hide' : 'Highlight'} ${rw}${base}${lv ? ', ilvl' + lv : ''}`;
    save.disabled = plain && !picked.length;
  };
  [...Object.values(boxes), min, max].forEach((x) => x.addEventListener('input', label));
  save.onclick = async () => {
    const opts = { rarities: unique ? ['Unique'] : plain ? ORDER.filter((r) => boxes[r].checked) : null, ilvlMin: min.value || null, ilvlMax: max.value || null };
    try {
      const r = await call('filter:quick', { kind, text: current.text, opts });
      toast(r.target ? `"${r.rule.label}" saved. Zone or reload the filter in game.` : `"${r.rule.label}" saved. Pick your filter in the app to use it.`);
      box.style.display = 'none';
      fit();
    } catch { /* toast */ }
  };
  label();
  box.style.display = '';
  mount(box,
    h('div', { class: 't' }, kind === 'hide' ? `Hide ${base} for` : `Highlight ${base} for`),
    plain ? h('div', { class: 'row', style: { gap: '12px' } }, ORDER.map((r) => h('label', { class: `check small r-${r}` }, boxes[r], r))) : null,
    h('div', { class: 'row small', style: { gap: '8px' } },
      h('span', { class: 'muted' }, 'Item level'), min, h('span', { class: 'muted' }, 'to'), max,
      item.itemLevel ? h('button', { class: 'quiet sm', onclick: () => { min.value = item.itemLevel; label(); } }, `From ${item.itemLevel} (this one)`) : null),
    h('div', { class: 'row' }, save, h('button', { class: 'quiet', onclick: () => { box.style.display = 'none'; fit(); } }, 'Cancel')));
  fit();
  min.focus();
}

async function quick(kind) {
  try {
    const r = await call('filter:quick', { kind, text: current.text });
    toast(r.target ? `${r.rule.label}: saved. Zone or reload the filter in game.` : `${r.rule.label}: saved. Pick a base filter in the app to write it.`);
  } catch { /* toast shown */ }
}

const STATUS_TXT = { online: '● online', afk: '◑ AFK', offline: '○ offline' };
const agoShort = (iso) => { const t = Date.parse(iso || ''); if (!Number.isFinite(t)) return ''; const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 60 ? `${m}m` : m < 2880 ? `${Math.round(m / 60)}h` : `${Math.round(m / 1440)}d`; };
const each = (x) => (x >= 100 ? Math.round(x) : x >= 10 ? Math.round(x * 10) / 10 : Math.round(x * 100) / 100);

/** The live bulk exchange for this item: sellers' prices for one, paid in chaos or divines (1 request). */
async function bulkSection(box) {
  mount(box, h('div', { class: 'small muted' }, h('span', { class: 'spin' }), ' Asking the trade site\'s bulk exchange…'));
  fit();
  let r;
  try { r = await call('trade:bulk', { text: current.text }); } catch (e) {
    mount(box, h('div', { class: 'small muted' }, String(e?.message || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, '')));
    return fit();
  }
  if (!r) { box.style.display = 'none'; return fit(); }
  // the currencies sellers want: chaos and divine (PoE1), exalted and divine (PoE2)
  const [cur1, cur2] = r.currencies || ['chaos', 'divine'];
  let tab = r[cur1]?.length ? cur1 : cur2;
  const list = h('div', { class: 'tp-listings' });
  const tabs = h('div', { class: 'row', style: { gap: '4px' } });
  const draw = () => {
    mount(tabs, [cur1, cur2].map((c) => h('button', { class: 'sm' + (tab === c ? ' primary' : ''), disabled: !r[c].length, onclick: () => { tab = c; draw(); } }, `Pay ${c} (${r[c].length})`)));
    mount(list, r[tab].length ? r[tab].map((x) => h('div', { class: 'tp-li' + (x.mine ? ' mine' : '') },
      h('span', { class: 'tp-price' }, `${each(x.each)} ${tab}`, h('span', { class: 'faint' }, ' each')),
      h('span', { class: 'faint', title: `Pays ${x.pay} ${tab} for ${x.get}` }, `${x.pay}:${x.get}`),
      h('span', { class: 'faint tp-ago' }, agoShort(x.indexed)),
      h('span', { class: 'spacer' }),
      h('span', { class: 'faint' }, `stock ${x.stock ?? '?'}`),
      x.mine ? h('span', { class: 'tp-you' }, 'You') : h('span', { class: 'faint tp-seller' }, x.seller || ''),
      h('span', { class: `tp-st ${x.status}` }, STATUS_TXT[x.status] || ''))) : h('div', { class: 'small muted' }, 'Nobody sells it for this currency right now.'));
    fit();
  };
  const best = (c) => (r[c][0] ? `${each(r[c][0].each)} ${c}` : null);
  // poe.ninja has no price: the exchange's fair price (it's kept, so the next check and WealthyExile use it)
  const fair = !current?.price?.chaos && r.estimate ? h('div', { class: 'small' }, 'Fair price: ', h('b', {}, `${each(r.estimate.chaos)} chaos each`), h('span', { class: 'faint' }, ` (the 3rd cheapest of ${r.estimate.sellers} sellers online; poe.ninja has no price yet)`)) : null;
  mount(box, fair,
    h('div', { class: 'row', style: { gap: '8px' } }, h('span', { class: 't' }, 'Live exchange'),
      h('span', { class: 'small' }, [best(cur1), best(cur2)].filter(Boolean).map((t) => `from ${t}`).join(' · ') || 'no sellers online'),
      h('span', { class: 'spacer' }), h('button', { class: 'sm', onclick: () => call('shell:open', r.url) }, 'Open on trade site')),
    tabs, list, h('div', { class: 'small faint' }, 'Sellers online now, cheapest first; 1 trade request, none again within 3 minutes.'));
  draw();
}

async function openMerc(box) {
  box.style.display = '';
  await window.MercPanel.mount(box, { text: current.text, onFit: fit });
}

async function openTrade(box) {
  box.style.display = '';
  await window.TradePanel.mount(box, { text: current.text, divine: current.price?.divine, onFit: fit });
  syncFacts();
}

// your recordings of the game's drop sounds, so ▶ works for "Game sound N" here too
let gameSoundsLoaded = false;
// the comparison arrives after the price: shown in the same popup
window.poe.on('overlay:pob', (pb) => {
  if (!current || !current.pob) return;
  current = { ...current, pob: pb };
  render(current);
});
window.poe.on('overlay:show', (p) => {
  // its size (Settings): CSS zoom, as Electron's zoom would change every window of the app
  root.style.zoom = p?.scale || 1;
  root.style.setProperty('--ov-scale', p?.scale || 1);
  if (!gameSoundsLoaded) {
    gameSoundsLoaded = true;
    window.poe.call('state:get').then((st) => { window.UI.applyTheme(st?.settings?.uiTheme); window.UI.setGameSounds(window.UI.gameSoundMap(st?.settings)); }).catch(() => { gameSoundsLoaded = false; });
  }
  render(p);
});
