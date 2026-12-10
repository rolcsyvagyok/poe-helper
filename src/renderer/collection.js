'use strict';
/* My collection: every unique that drops, with its picture. Click one to mark that you have it.
   When you have every unique on a base and none is worth much, your filter hides that base
   (the same list as the price check's "My collection"). */
(function () {
  const { h, mount, toast, call } = window.UI;
  const C = { show: 'all', q: '', sort: 'group', data: null, open: {}, tab: null };

  // prices: chaos in PoE1, exalted in PoE2
  const unit = () => (C.data?.game === 'poe2' ? 'ex' : 'c');
  // no price: not on poe.ninja (or between leagues)
  const fmt = (c) => (!c ? '–' : `${c >= 10 ? Math.round(c) : Math.round(c * 10) / 10}${unit()}`);

  async function render() {
    const el = document.getElementById('page-collection');
    if (!C.data) mount(el, h('div', { class: 'skeleton panel', role: 'status', 'aria-label': 'Loading the uniques from poe.ninja' }, h('i'), h('i'), h('i')));
    try { C.data = await call('collection:list'); } catch { mount(el, h('div', { class: 'panel' }, 'Could not load the uniques. Check your connection and try again.')); return; }
    draw();
  }

  async function toggle(u) {
    const r = await call('collection:set', { name: u.name, have: !u.have });
    u.have = !u.have;
    const hidden = new Set(r.hidden || []);
    for (const x of C.data.uniques) x.hiddenBase = hidden.has(x.base);
    C.data.hiddenBases = r.hidden || [];
    draw();
  }

  async function fromStash(e) {
    const btn = e.currentTarget;
    btn.disabled = true; btn.textContent = 'Asking PoE Ladder…';
    try {
      const r = await call('collection:fromStash');
      if (r.note) {
        toast(r.note);
        if (r.notJoined || r.ladders) C.ladderHelp = true;
      } else {
        C.ladderHelp = false;
        const hid = C.data?.on === false ? '' : ` · ${r.hidden?.length || 0} collected cheap base${(r.hidden?.length || 0) === 1 ? '' : 's'} hidden in your filter`;
        toast((r.added.length ? `${r.added.length} new unique${r.added.length === 1 ? '' : 's'} ticked (${r.found} in your Unique tab)` : `All ${r.found} uniques in your Unique tab were already ticked`) + hid);
      }
      await render();
    } catch (err) {
      toast(`Could not reach PoE Ladder: ${err.message}`);
      btn.disabled = false; btn.textContent = 'Tick from my Unique stash tab';
    }
  }

  function draw() {
    const el = document.getElementById('page-collection');
    const d = C.data;
    const all = d.uniques;
    const have = all.filter((u) => u.have).length;
    const q = C.q.trim().toLowerCase();
    const list = all.filter((u) => (!C.tab || u.tab === C.tab) && (C.show === 'all' || (C.show === 'have' ? u.have : !u.have)) && (!q || u.name.toLowerCase().includes(q) || u.base.toLowerCase().includes(q)));
    // like the game's Unique stash tab: one group per item category, in its order
    const order = d.tabs || [];
    const groups = new Map(order.map((t) => [t, []]));
    for (const u of list) { const g = u.tab || u.group; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(u); }
    for (const [g, us] of [...groups]) if (!us.length) groups.delete(g);
    // the progress tiles: each category's picture (its most valuable unique) and how much of it you have
    const tiles = h('div', { class: 'col-tiles' }, order.map((t) => {
      const inTab = all.filter((u) => u.tab === t);
      if (!inTab.length) return null;
      const got = inTab.filter((u) => u.have).length;
      const p = Math.floor((got / inTab.length) * 100);
      const pic = [...inTab].sort((a, b) => b.chaos - a.chaos).find((u) => u.icon);
      return h('button', { class: 'col-tile' + (C.tab === t ? ' on' : '') + (got === inTab.length ? ' done' : ''), 'aria-pressed': C.tab === t ? 'true' : 'false', title: `${t}: ${got} of ${inTab.length}. Click to show only ${t.toLowerCase()}${C.tab === t ? ' (click again for all)' : ''}`, onclick: () => { C.tab = C.tab === t ? null : t; draw(); } },
        h('span', { class: 'col-tile-pic' }, pic ? h('img', { src: pic.icon, alt: '', loading: 'lazy' }) : h('span', { class: 'col-tile-txt' }, t.slice(0, 3))),
        h('span', { class: 'col-tile-pct' }, got === inTab.length ? `✓ ${p}%` : `${p}%`));
    }));
    const sorter = C.sort === 'price' ? (a, b) => b.chaos - a.chaos : C.sort === 'base' ? (a, b) => a.base.localeCompare(b.base) || a.name.localeCompare(b.name) : (a, b) => a.name.localeCompare(b.name);
    const seg = (key, opts) => h('div', { class: 'fb-vis', role: 'group' }, opts.map(([v, l]) => h('button', { class: C[key] === v ? 'on' : '', 'aria-pressed': C[key] === v ? 'true' : 'false', onclick: () => { C[key] = v; draw(); } }, l)));
    const search = h('input', { type: 'search', placeholder: 'Find a unique or base', value: C.q, style: { width: '240px' } });
    search.addEventListener('input', () => { C.q = search.value; clearTimeout(C.t); C.t = setTimeout(() => { draw(); const s = document.querySelector('#page-collection input[type=search]'); if (s) { s.focus(); s.setSelectionRange(s.value.length, s.value.length); } }, 200); });
    const max = h('input', { type: 'number', min: 0, step: 1, value: d.max, style: { width: '64px' }, 'aria-label': 'Hide a fully collected base when every unique on it is worth at most' });
    max.addEventListener('change', async () => { const r = await call('collection:set', { max: max.value }); d.max = r.max; const hid = new Set(r.hidden); for (const x of all) x.hiddenBase = hid.has(x.base); d.hiddenBases = r.hidden; toast(`${r.hidden.length} collected bases hidden`); draw(); });
    const pct = all.length ? Math.round((have / all.length) * 100) : 0;

    const card = (u) => h('button', { class: 'col-card' + (u.have ? ' have' : ''), 'aria-pressed': u.have ? 'true' : 'false', title: `${u.name} (${u.base})\n${fmt(u.chaos)} on poe.ninja\n${u.have ? 'You have it. Click if you don\'t.' : 'Click when you have it.'}${u.hiddenBase ? `\nEvery unique on ${u.base} is collected and cheap: hidden in your filter.` : ''}`, onclick: () => toggle(u) },
      h('span', { class: 'col-check', 'aria-hidden': 'true' }, u.have ? '☑' : '☐'),
      h('span', { class: 'col-pic' }, u.icon ? h('img', { src: u.icon, alt: '', loading: 'lazy' }) : null, u.have ? h('span', { class: 'col-tick', 'aria-hidden': 'true' }, '✓') : null),
      h('span', { class: 'col-name' }, u.name),
      h('span', { class: 'col-base' }, u.base, u.hiddenBase ? h('span', { class: 'col-hid', title: 'Hidden in your filter' }, ' · hidden') : null),
      h('span', { class: 'col-price' }, fmt(u.chaos)));

    const p2 = d.game === 'poe2';
    const hk = S.settings?.hotkeyPrice || 'Alt+E';
    mount(el,
      window.pageHead && p2 ? window.pageHead('My collection (PoE2)', `Every PoE2 unique on poe.ninja. The game doesn't let apps read your PoE2 stash, so you tick them yourself: hover a unique in game, press ${hk} and tick it in the price check. Or click it here. When you have every unique on a base and none is worth much, your loot filter hides that base.`)
        : window.pageHead ? window.pageHead('My collection', 'Every unique that drops. Click the ones you have. When you have every unique on a base and none is worth much, your filter hides that base (Foulborn and Replica ones still show; Replicas don\'t count towards hiding a base).') : h('h1', {}, 'My collection'),
      h('div', { class: 'panel col-top' },
        tiles,
        C.ladderHelp ? h('div', { class: 'small', style: { padding: '8px 10px', border: '1px dashed var(--line, #ffffff33)', borderRadius: '6px' } },
          h('b', {}, 'One-time setup: '), 'GGG only shows your Unique tab to sites it approved. Join PoE Ladder with your Path of Exile account and its league ladder, then press the button again (new uniques can take a while to show up there). ',
          h('button', { class: 'quiet sm', onclick: () => call('shell:open', 'https://poeladder.com/getting-started') }, 'Open PoE Ladder')) : null,
        h('div', { class: 'col-progress' }, h('b', {}, `${have} of ${all.length}`), h('span', { class: 'muted' }, ` uniques (${pct}%)`),
          h('div', { class: 'col-bar', role: 'progressbar', 'aria-valuenow': String(pct), 'aria-valuemin': '0', 'aria-valuemax': '100' }, h('span', { style: { width: `${pct}%` } }))),
        h('div', { class: 'row small', style: { gap: '10px', flexWrap: 'wrap' } },
          seg('show', [['all', 'All'], ['missing', 'Missing'], ['have', 'Have']]),
          h('span', { class: 'muted' }, 'Sort'), seg('sort', [['group', 'Name'], ['base', 'Base'], ['price', 'Price']]),
          search,
          p2 ? null : h('button', { class: 'sm', title: 'Reads your Unique stash tab through PoE Ladder (poeladder.com) and ticks every unique in it. It never unticks one. GGG only shows that tab to approved sites, so you join PoE Ladder once with your Path of Exile account.', onclick: fromStash }, 'Tick from my Unique stash tab'),
          // checked again by itself every few hours
          p2 ? null : h('label', { class: 'row small', style: { gap: '6px' }, title: 'Ticks new uniques from your Unique stash tab by itself (through PoE Ladder, not GGG). It never unticks one.' },
            h('span', { class: 'muted' }, 'Check'),
            h('select', { 'aria-label': 'Check the Unique stash tab', onchange: async (e) => { await call('settings:set', { collectAutoHours: Number(e.target.value) }); S.settings.collectAutoHours = Number(e.target.value); toast(Number(e.target.value) ? `Your Unique tab is checked every ${e.target.value} hour${e.target.value === '1' ? '' : 's'}` : 'Your Unique tab is only checked when you press the button'); } },
              [[0, 'Only when I press it'], [1, 'Every hour'], [3, 'Every 3 hours'], [6, 'Every 6 hours'], [12, 'Every 12 hours'], [24, 'Once a day']].map(([v, l]) => h('option', { value: v, selected: Number(S.settings?.collectAutoHours ?? 3) === v }, l)))),
          h('span', { class: 'spacer' }),
          h('label', { class: 'check', title: 'A base where you have every unique and none is worth more than the limit is hidden in your filter' },
            h('input', { type: 'checkbox', checked: d.on, onchange: async (e) => { const r = await call('collection:set', { on: e.target.checked }); d.on = r.on; const hid = new Set(r.hidden); for (const x of all) x.hiddenBase = hid.has(x.base); d.hiddenBases = r.hidden; toast(r.on ? `Collected cheap bases are removed from your filter (${r.hidden.length})` : 'Collected bases show again'); draw(); } }),
            h('b', {}, 'Remove not valuable from loot filter')),
          d.on ? [h('span', {}, 'when every unique on the base is worth at most'), max, h('span', {}, unit())] : null,
          !d.on ? null : h('span', { class: 'faint', title: d.hiddenBases.join('\n') }, d.hiddenBases.length ? `${d.hiddenBases.length} base${d.hiddenBases.length === 1 ? '' : 's'} hidden` : 'none hidden yet'))),
      list.length ? [...groups].map(([g, us]) => {
        const got = all.filter((u) => (u.tab || u.group) === g && u.have).length;
        const tot = all.filter((u) => (u.tab || u.group) === g).length;
        const LIMIT = 120;
        const open = C.open[g] || !!q;
        const shown = us.sort(sorter);
        return h('section', { class: 'section' },
          h('div', { class: 'section-head' }, h('h2', {}, g), h('span', { class: 'muted small' }, `${got} of ${tot}`)),
          h('div', { class: 'col-grid' }, (open ? shown : shown.slice(0, LIMIT)).map(card)),
          !open && shown.length > LIMIT ? h('button', { class: 'quiet sm', style: { marginTop: '8px' }, onclick: () => { C.open[g] = true; draw(); } }, `Show all ${shown.length}`) : null);
      }) : h('div', { class: 'panel empty' }, C.show === 'have' ? 'Nothing ticked yet. Click a unique when you have it.' : 'No unique matches.'));
  }

  window.CollectionView = { render };
})();
