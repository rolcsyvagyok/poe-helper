'use strict';
/* Regex: search strings to paste in the game's stash (or map device) search box. Categories on the
   left; for now "Map mods": skip maps with mods you can't run, keep ones with mods you like, and ask
   for quantity, pack size and the rest. The string is built in the main process (core/regex/maps.js). */
(() => {
  const { h, mount, toast, call } = window.UI;
  const R = { cat: null, view: null, viewKey: '', filter: '', show: 'all' };

  const CATS = [
    { id: 'waystones2', name: 'Waystones', art: 'Waystone (Tier 15)', icon: 'map', game: 'poe2' },
    { id: 'tablets', name: 'Tablet mods', art: 'Precursor Tablet', icon: 'map', game: 'poe2' },
    { id: 'strategies', name: 'Strategies', art: 'Precursor Tablet', icon: 'leaf', game: 'poe2', sub: true },
    { id: 'gear2', name: 'Gear', art: 'Exalted Orb', icon: 'drop', game: 'poe2' },
    { id: 'maps', name: 'Map mods', art: '*Map16', icon: 'map' }, // a tier 16 map's picture
    { id: 'items', name: 'Magic item mods', art: 'Orb of Alteration', icon: 'drop' },
    { id: 'flasks', name: 'Flasks', art: 'Divine Life Flask', icon: 'flask' },
    { id: 'campaign', name: 'Campaign items', art: 'Scroll of Wisdom', icon: 'leaf' },
    { id: 'gems', name: 'Gems', art: 'Gemcutter\'s Prism', icon: 'hex' },
    { id: 'beasts', name: 'Beasts', art: 'Bestiary Orb', icon: 'leaf' },
  ];
  // the category pictures come from poe.ninja's item art (web.poecdn.com), loaded once
  let artAsked = false;
  function loadArt() {
    if (artAsked) return;
    artAsked = true;
    call('art:icons', CATS.map((c) => c.art)).then((map) => {
      if (!map || !Object.keys(map).length) return;
      window.UI.setArt(map);
      document.querySelectorAll('#page-regex .rx-cat').forEach((b) => {
        const cat = CATS.find((c) => c.id === b.dataset.cat);
        if (cat) b.querySelector('.fb-cat-ic')?.replaceChildren(window.UI.icon(`art:${cat.art}`, { size: 26, fallback: cat.icon }));
      });
    }).catch(() => { artAsked = false; });
  }

  // influenced and blighted maps are skipped unless you say otherwise
  const SKIP_TYPES = { shaper: 'avoid', elder: 'avoid', conqueror: 'avoid', originator: 'avoid', blighted: 'avoid', ravaged: 'avoid' };
  const blank = () => ({ kind: 'regular', nightmare: false, avoid: [], want: [], numbers: {}, numbersAny: false, quality: {}, qualityAny: false, mapTypes: { ...SKIP_TYPES }, rarity: {}, corrupted: null, unidentified: null, custom: '' });
  // the search is always what you set up: every wanted mod and every number must be there
  const choices = () => ({ ...blank(), ...(S.settings?.regexMaps || {}), wantAll: true });

  let saveTimer = null;
  async function update(c, { redraw = false } = {}) {
    S.settings.regexMaps = c;
    clearTimeout(saveTimer);
    const r = await call('regex:mapBuild', c);
    drawOutput(r);
    if (redraw) renderRegexPage();
  }

  // ---------- the output bar ----------
  const out = { box: null, count: null, notes: null, parts: null, last: null };
  function drawOutput(r) {
    out.last = r;
    if (!out.box) return;
    out.box.textContent = r.regex || 'Pick mods or numbers below.';
    out.box.classList.toggle('empty', !r.regex);
    out.count.textContent = `${r.length} / ${r.max}`;
    out.count.className = 'rx-count' + (r.length > r.max ? ' over' : r.length > r.max * 0.85 ? ' near' : '');
    mount(out.notes, r.notes.map((n) => h('div', { class: 'small warn' }, n)));
    mount(out.parts, r.parts.map((p) => h('span', { class: 'rx-part', title: p.text }, h('b', {}, p.label), ' ', h('code', {}, p.text))));
  }
  async function copy() {
    const t = out.last?.regex;
    if (!t) return toast('Nothing to copy yet.', true);
    await call('clipboard:write', t);
    toast(out.last.length > out.last.max ? `Copied, but it's ${out.last.length} characters: the game cuts it at ${out.last.max}` : 'Copied. Paste it in the stash search with Ctrl+V');
  }

  // three-way choice: either / want / skip
  // every minimum must be reached, or any one of them is enough
  function allAny(any, onPick) {
    return h('div', { class: 'rx-seg sm', role: 'radiogroup', 'aria-label': 'Reach all or any one' },
      [[false, 'Reach all'], [true, 'Any one']].map(([val, l]) => h('button', { type: 'button', role: 'radio', 'aria-checked': any === val ? 'true' : 'false', class: any === val ? 'on' : '', title: val ? 'A map reaching any one of these minimums is found' : 'A map must reach every minimum you typed', onclick: () => onPick(val) }, l)));
  }
  function tri(label, value, onPick, { want = 'Want', avoid = 'Skip' } = {}) {
    const opt = (v, text) => h('button', { type: 'button', class: 'rx-tri-b' + ((value || null) === v ? ' on' : '') + (v ? ` ${v}` : ''), 'aria-pressed': (value || null) === v ? 'true' : 'false', onclick: () => onPick(v) }, text);
    return h('div', { class: 'rx-tri', role: 'group', 'aria-label': label }, h('span', { class: 'rx-tri-l' }, label), opt(null, 'Either'), opt('want', want), opt('avoid', avoid));
  }
  const num = (label, value, onSet) => {
    const i = h('input', { type: 'number', min: 0, max: 999, value: value ?? '', placeholder: '–', 'aria-label': `${label}, at least` });
    i.addEventListener('input', () => onSet(i.value === '' ? null : Math.max(0, Math.min(999, Math.round(+i.value)))));
    return h('label', { class: 'rx-num' }, h('span', {}, label), h('span', { class: 'row', style: { gap: '4px', flexWrap: 'nowrap' } }, i, h('span', { class: 'faint' }, '%+')));
  };

  async function renderMaps(main) {
    const c = choices();
    const key = `${c.kind}|${c.nightmare ? 1 : 0}`;
    if (R.viewKey !== key) { R.view = await call('regex:mapView', { kind: c.kind, nightmare: c.nightmare }); R.viewKey = key; }
    const v = R.view;
    const presets = (S.settings.regexPresets || []).filter((p) => p.kind === 'maps');

    out.box = h('code', { class: 'rx-out', tabindex: 0, title: 'Click to copy', onclick: copy });
    out.count = h('span', { class: 'rx-count' });
    out.notes = h('div', { class: 'stack', style: { gap: '2px' } });
    out.parts = h('div', { class: 'rx-parts' });

    // the saved search you loaded stays picked, so you can change it and save it again under its name
    if (R.preset && !presets.some((p) => p.name === R.preset)) R.preset = null;
    const presetSel = h('select', { 'aria-label': 'Saved searches', onchange: (e) => {
      const p = presets.find((x) => x.name === e.target.value);
      R.preset = p ? p.name : null;
      if (p) { update({ ...blank(), ...p.choices }, { redraw: true }); toast(`"${p.name}" loaded`); } else renderRegexPage();
    } }, h('option', { value: '' }, presets.length ? 'Saved searches…' : 'No saved searches yet'), presets.map((p) => h('option', { value: p.name, selected: R.preset === p.name }, p.name)));
    // the app's windows have no prompt() box, so a new name is typed in a field next to the button
    const nameIn = h('input', { placeholder: 'New name, e.g. Juicy T16 no reflect', style: { width: '220px' }, 'aria-label': 'Name for a new saved search', onkeydown: (e) => { if (e.key === 'Enter') saveNew(); } });
    const save = async (name) => {
      S.settings.regexPresets = await call('regex:savePreset', { name, kind: 'maps', choices: choices() });
      R.preset = name;
      renderRegexPage();
    };
    const saveNew = async () => {
      const name = nameIn.value.trim();
      if (!name) { nameIn.focus(); return toast('Type a name for the new search first.', true); }
      if (presets.some((p) => p.name === name) && !confirm(`"${name}" exists. Replace it with these choices?`)) return;
      await save(name);
      toast(`Saved as "${name}"`);
    };
    const updatePreset = async () => {
      if (!R.preset) return;
      await save(R.preset);
      toast(`"${R.preset}" updated`);
    };
    const delPreset = async () => {
      const name = R.preset;
      if (!name) return toast('Pick a saved search first.', true);
      if (!confirm(`Delete the saved search "${name}"?`)) return;
      S.settings.regexPresets = await call('regex:deletePreset', { name, kind: 'maps' });
      R.preset = null;
      renderRegexPage();
    };

    const set = (patch, redraw = false) => update({ ...choices(), ...patch }, { redraw });
    const setIn = (k, sub, val, redraw = false) => { const cur = choices(); set({ [k]: { ...(cur[k] || {}), [sub]: val } }, redraw); };

    // ---------- mods ----------
    // choices for mods this kind of map doesn't have are kept (for when you switch back) but not counted
    const listed = new Set(v.mods.map((m) => m.id));
    const avoid = new Set(c.avoid);
    const want = new Set(c.want);
    const stateOf = (id) => (avoid.has(id) ? 'avoid' : want.has(id) ? 'want' : null);
    const put = (id, s) => {
      avoid.delete(id); want.delete(id);
      if (s === 'avoid') avoid.add(id); else if (s === 'want') want.add(id);
    };
    const commit = () => set({ avoid: [...avoid], want: [...want] });
    const rows = new Map();
    const rowClass = (id) => 'rx-mod' + (stateOf(id) ? ` ${stateOf(id)}` : '');
    const redrawRow = (id) => { const el = rows.get(id); if (el) { el.className = rowClass(id); el.querySelector('.rx-mod-s').textContent = stateOf(id) === 'avoid' ? 'Skip' : stateOf(id) === 'want' ? 'Want' : ''; } drawCounts(); };
    const flip = (id, s) => { put(id, stateOf(id) === s ? null : s); redrawRow(id); commit(); };

    const q = R.filter.trim().toLowerCase();
    const shown = v.mods.filter((m) => (!q || m.lines.join(' ').toLowerCase().includes(q) || (m.name || '').toLowerCase().includes(q))
      && (R.show === 'all' || stateOf(m.id) === R.show || (R.show === 'none' && !stateOf(m.id))));
    // favourites: only a place at the top of the list (they're not skipped or wanted by it)
    const favs = new Set(S.settings.regexFavMods || []);
    const toggleFav = async (id) => {
      if (favs.has(id)) favs.delete(id); else favs.add(id);
      S.settings.regexFavMods = [...favs];
      await call('settings:set', { regexFavMods: S.settings.regexFavMods }).catch(() => {});
      renderRegexPage();
    };
    const favShown = shown.filter((m) => favs.has(m.id));
    const restShown = shown.filter((m) => !favs.has(m.id));
    const modRow = (m) => {
      const star = h('button', { type: 'button', class: 'rx-star' + (favs.has(m.id) ? ' on' : ''), 'aria-pressed': favs.has(m.id) ? 'true' : 'false', title: favs.has(m.id) ? 'Remove from favourites' : 'Favourite: keep it at the top of the list', 'aria-label': 'Favourite', onclick: () => toggleFav(m.id) }, favs.has(m.id) ? '★' : '☆');
      const el = h('button', {
        type: 'button', class: rowClass(m.id),
        title: `Left click: skip maps with this mod. Right click: want it.${m.piece ? `\nSearch piece: "${m.piece}"` : '\nThis mod\'s text is part of another mod, so the search also matches that one.'}`,
        onclick: () => flip(m.id, 'avoid'),
        oncontextmenu: (e) => { e.preventDefault(); flip(m.id, 'want'); },
      },
      h('span', { class: 'rx-mod-t' }, m.lines.map((l) => h('span', {}, l.replace(/#/g, '#')))),
      h('span', { class: 'rx-mod-m' },
        m.nightmareOnly ? h('span', { class: 'rx-badge nm', title: 'Originator mod (Originator-influenced maps)' }, 'Orig') : null,
        m.affix ? h('span', { class: 'rx-badge ' + (m.affix === 'prefix' ? 'pre' : 'suf'), title: `${m.affix === 'prefix' ? 'Prefix' : 'Suffix'}${m.name ? ` "${m.name}"` : ''}` }, m.affix === 'prefix' ? 'P' : 'S') : null,
        h('span', { class: 'rx-mod-s' }, stateOf(m.id) === 'avoid' ? 'Skip' : stateOf(m.id) === 'want' ? 'Want' : '')));
      rows.set(m.id, el);
      return h('div', { class: 'rx-mod-row' }, star, el);
    };
    const counts = h('span', { class: 'small muted' });
    function drawCounts() { mount(counts, `${[...avoid].filter((id) => listed.has(id)).length} skipped · ${[...want].filter((id) => listed.has(id)).length} wanted`); }
    drawCounts();
    const search = h('input', { type: 'search', placeholder: 'Find a mod, e.g. reflect, curse, regenerate', value: R.filter, style: { flex: 1, minWidth: '220px' }, 'aria-label': 'Find a mod' });
    search.addEventListener('input', () => { R.filter = search.value; const pos = search.selectionStart; renderRegexPage().then(() => { const s = document.querySelector('#page-regex input[type=search]'); if (s) { s.focus(); s.setSelectionRange(pos, pos); } }); });
    const showSel = h('select', { 'aria-label': 'Show', onchange: (e) => { R.show = e.target.value; renderRegexPage(); } },
      [['all', 'All mods'], ['avoid', 'Skipped'], ['want', 'Wanted'], ['none', 'Not picked']].map(([val, l]) => h('option', { value: val, selected: R.show === val }, l)));

    // ---------- buy them: the same choices as a trade site search ----------
    const tr = { tier16: true, eightMods: false, ...(S.settings.regexTrade || {}) };
    const flag = (key, label, title, disabled) => h('button', {
      type: 'button', class: 'rx-flag' + (tr[key] && !disabled ? ' on' : ''), 'aria-pressed': tr[key] && !disabled ? 'true' : 'false', title, disabled,
      onclick: () => { S.settings.regexTrade = { ...tr, [key]: !tr[key] }; call('settings:set', { regexTrade: S.settings.regexTrade }).catch(() => {}); renderRegexPage(); },
    }, label);
    const tradeNote = h('div', { class: 'stack', style: { gap: '2px' } });
    const tradeBtn = h('button', { class: 'primary sm', onclick: async () => {
      tradeBtn.disabled = true;
      try {
        const r = await call('regex:mapTrade', { choices: choices(), tier16: !!tr.tier16, eightMods: !!tr.eightMods });
        toast(`${r.total} maps found. The trade site opened in your browser.`);
        mount(tradeNote, r.notes.map((n) => h('div', { class: 'small muted' }, n)));
      } catch { /* toast shown */ } finally { tradeBtn.disabled = false; }
    } }, 'Search the trade site');
    const tradeBox = h('div', { class: 'panel rx-trade' },
      h('div', { class: 'row', style: { gap: '10px' } },
        h('b', {}, 'Buy maps like these'),
        c.kind === 't17' ? h('span', { class: 'rx-flag on', title: 'Nightmare maps are tier 17 on the trade site' }, 'Nightmare (tier 17)') : flag('tier16', 'Tier 16', 'Only tier 16 maps (off: any tier)'),
        flag('eightMods', '8 mods', 'Only maps with 8 mods (fully rolled). The trade site counts mods; the stash search can\'t, so this is for the trade search only'),
        tradeBtn,
        h('span', { class: 'small faint' }, `${({ securable: 'Instant buyout', online: 'Sellers online', onlineleague: 'Sellers online in the league', any: 'Every listing' })[S.settings.tradeStatus || 'securable'] || 'Instant buyout'}, cheapest first. Uses your skipped and wanted mods, ${c.kind === 't17' ? '' : 'map type, '}item quantity, item rarity, pack size, more maps / currency / scarabs / divination cards, ${c.kind === 't17' ? '' : 'the map\'s rarity, '}corrupted and identified.`)),
      tradeNote);

    mount(main,
      h('div', { class: 'panel rx-outbar' },
        h('div', { class: 'row', style: { gap: '10px', flexWrap: 'nowrap', alignItems: 'stretch' } },
          out.box,
          h('div', { class: 'stack', style: { gap: '6px', alignItems: 'flex-end' } }, h('button', { class: 'primary', onclick: copy }, 'Copy'), out.count)),
        out.parts, out.notes,
        h('div', { class: 'row small', style: { gap: '8px', marginTop: '4px' } },
          presetSel,
          R.preset ? h('button', { class: 'sm primary', title: `Save the choices on this page into "${R.preset}"`, onclick: updatePreset }, `Update "${R.preset}"`) : null,
          R.preset ? h('button', { class: 'sm quiet', onclick: delPreset }, 'Delete') : null,
          h('span', { class: 'faint' }, '·'), nameIn, h('button', { class: 'sm', onclick: saveNew }, 'Save as new'),
          h('span', { class: 'spacer' }),
          h('button', { class: 'sm quiet', onclick: () => { if (confirm('Clear every choice on this page?')) update({ ...blank(), kind: c.kind, nightmare: c.nightmare }, { redraw: true }); } }, 'Clear all'))),

      tradeBox,
      h('div', { class: 'panel rx-opts' },
        h('div', { class: 'row', style: { gap: '14px' } },
          h('div', { class: 'rx-seg', role: 'radiogroup', 'aria-label': 'Maps' },
            [['regular', 'Regular maps'], ['t17', 'Nightmare maps']].map(([val, l]) => h('button', { type: 'button', role: 'radio', 'aria-checked': c.kind === val ? 'true' : 'false', class: c.kind === val ? 'on' : '', onclick: () => set({ kind: val }, true) }, l))),
          c.kind === 'regular' ? toggle(!!c.nightmare, (val) => set({ nightmare: val }, true), 'Show Originator mods') : null,
          h('span', { class: 'small faint' }, 'The search only knows the mods of the maps you pick here, so the pieces stay short.')),
        h('div', { class: 'rx-grid' },
          h('div', { class: 'rx-box' }, h('div', { class: 'rx-box-h' }, h('b', {}, 'Numbers'), h('span', { class: 'small faint' }, 'at least'), h('span', { class: 'spacer' }), allAny(!!c.numbersAny, (val) => set({ numbersAny: val }, true))),
            h('div', { class: 'rx-nums' }, v.numbers.map((n) => num(n.label, c.numbers?.[n.id], (val) => setIn('numbers', n.id, val))))),
          c.kind === 't17' ? null : h('div', { class: 'rx-box' }, h('div', { class: 'rx-box-h' }, h('b', {}, 'Quality'), h('span', { class: 'small faint' }, 'at least'), h('span', { class: 'spacer' }), allAny(!!c.qualityAny, (val) => set({ qualityAny: val }, true))),
            h('div', { class: 'rx-nums' }, v.quality.map((n) => num(n.label.replace(/^Quality \((.+)\)$/, (_, x) => x[0].toUpperCase() + x.slice(1)), c.quality?.[n.id], (val) => setIn('quality', n.id, val))))),
          h('div', { class: 'rx-box' }, h('div', { class: 'rx-box-h' }, h('b', {}, 'Map')),
            c.kind === 't17' ? null : h('div', { class: 'small faint' }, 'Map types are for the trade search; the map stash already keeps them apart.'),
            // nightmare maps are always rare and never influenced: only corrupted and identified apply
            c.kind === 't17' ? null : v.mapTypes.map((t) => tri(t.label, c.mapTypes?.[t.id], (val) => setIn('mapTypes', t.id, val, true))),
            c.kind === 't17' ? null : h('div', { class: 'rx-sep', role: 'separator' }),
            c.kind === 't17' ? null : ['normal', 'magic', 'rare'].map((r) => tri(r[0].toUpperCase() + r.slice(1), c.rarity?.[r], (val) => setIn('rarity', r, val, true))),
            tri('Corrupted', c.corrupted, (val) => set({ corrupted: val }, true)),
            tri('Unidentified', c.unidentified, (val) => set({ unidentified: val }, true))),
        ),
        h('div', { class: 'row small', style: { gap: '10px' } },
          h('label', { class: 'row', style: { gap: '6px', flex: 1 } }, 'Your own text', (() => { const i = h('input', { value: c.custom || '', placeholder: 'added as it is, e.g. "!delirium"', style: { flex: 1 } }); i.addEventListener('input', () => set({ custom: i.value })); return i; })()))),

      h('div', { class: 'row', style: { gap: '10px', margin: '14px 0 8px' } },
        h('h2', { style: { margin: 0 } }, 'Map mods'), counts,
        h('span', { class: 'small faint' }, 'Left click: skip maps with it. Right click: want it. Click again to undo.'),
        h('span', { class: 'spacer' }), search, showSel,
        toggle(!!S.settings.regexGroupAffix, (val) => { S.settings.regexGroupAffix = val; call('settings:set', { regexGroupAffix: val }).catch(() => {}); renderRegexPage(); }, 'Prefixes / suffixes apart')),
      favShown.length ? h('div', { class: 'rx-list-h' }, `Favourites (${favShown.length})`) : null,
      favShown.length ? h('div', { class: 'rx-list' }, favShown.map(modRow)) : null,
      ...(S.settings.regexGroupAffix && restShown.length
        ? [['prefix', 'Prefixes'], ['suffix', 'Suffixes'], [null, 'Other']].flatMap(([a, l]) => { const g = restShown.filter((m) => (a ? m.affix === a : m.affix !== 'prefix' && m.affix !== 'suffix')); return g.length ? [h('div', { class: 'rx-list-h' }, `${l} (${g.length})`), h('div', { class: 'rx-list' }, g.map(modRow))] : []; })
        : [favShown.length && restShown.length ? h('div', { class: 'rx-list-h' }, 'All the others') : null,
          restShown.length ? h('div', { class: 'rx-list' }, restShown.map(modRow)) : (favShown.length ? null : h('div', { class: 'panel small muted' }, 'No mod matches that.'))]));

    drawOutput(await call('regex:mapBuild', c));
  }

  // ---------- item mods: magic items by their mod names ("Searing … of Success"), for rolling with alterations ----------
  // the same page does Flasks: every flask kind, every tier, and how the ticked mods combine
  const isFlasks = () => R.cat === 'flasks';
  const itemKey = () => (isFlasks() ? 'regexFlasks' : 'regexItems');
  const itemDefaults = { type: '', variant: null, picks: {} };
  const itemChoices = () => {
    const c = { ...itemDefaults, ...(isFlasks() ? { type: 'LifeFlask', mode: 'ps' } : {}), ...(S.settings?.[itemKey()] || {}) };
    if (c.picks && Object.values(c.picks).some((v) => !Array.isArray(v))) c.picks = {};
    if (isFlasks()) { c.flasks = true; c.allTiers = true; }
    return c;
  };
  async function setItems(patch, redraw = true) {
    S.settings[itemKey()] = { ...itemChoices(), ...patch };
    R.itemOut = await call('regex:itemBuild', S.settings[itemKey()]);
    if (redraw) renderRegexPage(); else drawItemOut();
  }
  const io = { box: null, count: null, parts: null, notes: null };
  function drawItemOut() {
    const r = R.itemOut;
    if (!r || !io.box) return;
    io.box.textContent = r.regex || 'Tick the mods you want below.';
    io.box.classList.toggle('empty', !r.regex);
    io.count.textContent = `${r.length} / ${r.max}`;
    io.count.className = 'rx-count' + (r.length > r.max ? ' over' : r.length > r.max * 0.85 ? ' near' : '');
    mount(io.parts, r.parts.map((p) => h('span', { class: 'rx-part', title: p.names.join(', ') }, h('b', {}, p.label), ' ', h('code', {}, p.text))));
    mount(io.notes, r.notes.length ? h('div', { class: 'small warn', title: r.notes.join('\n') }, r.notes.join(' · ')) : null);
  }
  // "+(91-100) to maximum Energy Shield / …" -> "+91–100"
  const amountOf = (text) => { const m = /[+-]?\(?-?[\d.]+(?:-[\d.]+)?\)?%?/.exec(String(text).split(' / ')[0]); return m ? m[0].replace(/[()]/g, '').replace(/(\d)-(\d)/, '$1–$2') : text; };
  // the item type list in parts: armour, jewellery, weapons…
  const typeOptions = (types, cur) => {
    const groups = [];
    for (const t of types) { let g = groups.find((x) => x.name === t.group); if (!g) groups.push(g = { name: t.group, list: [] }); g.list.push(t); }
    return groups.map((g) => h('optgroup', { label: g.name }, g.list.map((t) => h('option', { value: t.id, selected: t.id === cur }, t.name))));
  };
  async function renderItems(main) {
    if (!R.itemTypes) R.itemTypes = await call('regex:itemBases');
    const F = isFlasks();
    const types = R.itemTypes.filter((t) => (F ? /Flask$/.test(t.id) : !/Flask$/.test(t.id)));
    const c = itemChoices();
    const type = types.find((t) => t.id === (c.type === 'Thrusting One Hand Sword' ? 'One Hand Sword' : c.type)) || null;
    const variant = type?.variants ? (type.variants.find((v) => v.id === c.variant) || type.variants[0]) : null;
    const viewKey = JSON.stringify([R.cat, c.type, variant?.id || null]);
    if (type && R.itemViewKey !== viewKey) { R.itemView = await call('regex:itemView', { type: c.type, variant: variant?.id || null, allTiers: F }); R.itemViewKey = viewKey; R.itemOut = null; }
    const v = type ? R.itemView : null;
    if (!R.itemOut || R.itemOutCat !== R.cat) { R.itemOut = await call('regex:itemBuild', c); R.itemOutCat = R.cat; }
    const presetKind = F ? 'flasks' : 'items';
    const presets = (S.settings.regexPresets || []).filter((p) => p.kind === presetKind);

    const typeSel = h('select', { 'aria-label': 'Item type', onchange: (e) => setItems({ type: e.target.value, variant: null, picks: {} }) },
      F ? null : h('option', { value: '' }, 'Pick an item type…'), typeOptions(types, c.type === 'Thrusting One Hand Sword' ? 'One Hand Sword' : c.type));
    const varSel = type?.variants ? h('select', { 'aria-label': type.variants[0].id.endsWith('_armour') ? 'Defence' : 'Base', onchange: (e) => setItems({ variant: e.target.value, picks: {} }) },
      type.variants.map((x) => h('option', { value: x.id, selected: x.id === variant.id }, x.name))) : null;

    io.box = h('code', { class: 'rx-out', tabindex: 0, title: 'Click to copy', onclick: () => copyItem() });
    io.count = h('span', { class: 'rx-count' });
    io.parts = h('div', { class: 'rx-parts' });
    io.notes = h('div', { class: 'rx-notes' });
    const copyItem = async () => {
      const t = R.itemOut?.regex;
      if (!t) return toast('Nothing to copy yet.', true);
      await call('clipboard:write', t);
      toast('Copied. Paste it in the stash search: the item lights up when it rolls what you ticked');
    };

    // saved searches (favourites), like the map ones
    if (R.itemPreset && !presets.some((p) => p.name === R.itemPreset)) R.itemPreset = null;
    const presetSel = h('select', { 'aria-label': 'Saved searches', onchange: (e) => {
      const p = presets.find((x) => x.name === e.target.value);
      R.itemPreset = p ? p.name : null;
      if (p) { setItems({ ...itemDefaults, ...p.choices }); toast(`"${p.name}" loaded`); } else renderRegexPage();
    } }, h('option', { value: '' }, presets.length ? 'Saved searches…' : 'No saved searches yet'), presets.map((p) => h('option', { value: p.name, selected: R.itemPreset === p.name }, p.name)));
    const nameIn = h('input', { placeholder: 'New name, e.g. Spell wand T1', style: { width: '200px' }, 'aria-label': 'Name for a new saved search', onkeydown: (e) => { if (e.key === 'Enter') saveNew(); } });
    const save = async (name) => { S.settings.regexPresets = await call('regex:savePreset', { name, kind: presetKind, choices: itemChoices() }); R.itemPreset = name; renderRegexPage(); };
    const saveNew = async () => {
      const name = nameIn.value.trim();
      if (!name) { nameIn.focus(); return toast('Type a name for the new search first.', true); }
      if (presets.some((p) => p.name === name) && !confirm(`"${name}" exists. Replace it with these choices?`)) return;
      await save(name); toast(`Saved as "${name}"`);
    };
    const delPreset = async () => {
      const name = R.itemPreset;
      if (!name || !confirm(`Delete the saved search "${name}"?`)) return;
      S.settings.regexPresets = await call('regex:deletePreset', { name, kind: presetKind });
      R.itemPreset = null; renderRegexPage();
    };

    const picks = c.picks || {};
    const q = (R.itemFilter || '').trim().toLowerCase();
    // ticking a tier ticks the better ones too (T2 means "T2 or better"); unticking it unticks the worse ones
    // the page isn't rebuilt on a tick (that made it jump): the row and the search update in place
    const flipTier = (f, tier, rowEl) => {
      const now = itemChoices().picks || {};
      const cur = new Set(now[f.key] || []);
      const next = cur.has(tier) ? [...cur].filter((t) => t < tier) : f.tiers.map((t) => t.tier).filter((t) => t <= tier);
      const np = { ...now };
      if (next.length) np[f.key] = next.sort(); else delete np[f.key];
      rowEl.classList.toggle('want', next.length > 0);
      rowEl.querySelectorAll('.rx-tick').forEach((lab) => { const on = next.includes(Number(lab.dataset.tier)); lab.classList.toggle('on', on); lab.querySelector('input').checked = on; });
      if (countEl) countEl.textContent = `${Object.keys(np).length} ticked`;
      setItems({ picks: np }, false);
    };
    let countEl = null;
    const famRow = (f) => {
      const on = new Set(picks[f.key] || []);
      const rowEl = h('div', { class: 'rx-mod rx-imod' + (on.size ? ' want' : '') });
      mount(rowEl,
        h('span', { class: 'rx-mod-t' }, f.text.map((l) => h('span', {}, l))),
        h('span', { class: 'rx-tiers' }, f.tiers.map((t) => h('label', { class: 'rx-tick' + (on.has(t.tier) ? ' on' : ''), 'data-tier': t.tier, title: `${t.name}: ${t.text} · level ${t.lvl}` },
          h('input', { type: 'checkbox', checked: on.has(t.tier), onchange: (e) => { e.preventDefault(); flipTier(f, t.tier, rowEl); } }),
          h('b', {}, `T${t.tier}`), h('span', { class: 'rx-tick-n' }, amountOf(t.text))))));
      return rowEl;
    };
    const shown = (v?.families || []).filter((f) => !q || f.text.join(' ').toLowerCase().includes(q) || f.tiers.some((t) => (t.name || '').toLowerCase().includes(q)));
    const col = (aff, title) => { const l = shown.filter((f) => f.aff === aff); return h('div', { class: 'rx-col' }, h('div', { class: 'rx-col-h' }, `${title} (${l.length})`), l.map(famRow)); };
    const search = h('input', { type: 'search', placeholder: 'Find a mod or a name, e.g. life, Searing', value: R.itemFilter || '', style: { flex: 1, minWidth: '220px' }, 'aria-label': 'Find a mod' });
    search.addEventListener('input', () => { R.itemFilter = search.value; const pos = search.selectionStart; renderRegexPage().then(() => { const s = document.querySelector('#page-regex input[type=search]'); if (s) { s.focus(); s.setSelectionRange(pos, pos); } }); });

    mount(main,
      h('div', { class: 'panel rx-outbar' },
        h('div', { class: 'row', style: { gap: '10px', flexWrap: 'nowrap', alignItems: 'stretch' } }, io.box,
          h('div', { class: 'stack', style: { gap: '6px', alignItems: 'flex-end' } }, h('button', { class: 'primary', onclick: copyItem }, 'Copy'), io.count)),
        io.parts, io.notes,
        h('div', { class: 'row small', style: { gap: '8px', marginTop: '4px' } },
          presetSel,
          R.itemPreset ? h('button', { class: 'sm primary', onclick: async () => { await save(R.itemPreset); toast(`"${R.itemPreset}" updated`); } }, `Update "${R.itemPreset}"`) : null,
          R.itemPreset ? h('button', { class: 'sm quiet', onclick: delPreset }, 'Delete') : null,
          h('span', { class: 'faint' }, '·'), nameIn, h('button', { class: 'sm', onclick: saveNew }, 'Save as new'),
          h('span', { class: 'spacer' }),
          Object.keys(picks).length ? h('button', { class: 'sm quiet', onclick: () => setItems({ picks: {} }) }, 'Clear mods') : null)),
      h('div', { class: 'panel rx-opts' },
        h('div', { class: 'row', style: { gap: '12px' } }, typeSel, varSel,
          v ? h('span', { class: 'small faint' }, `Mods of ${type.name.toLowerCase()}${variant && type.variants[0].id.endsWith('_armour') ? ` (${variant.name.toLowerCase()})` : ''}, like ${v.base}.`) : null),
        F ? h('div', { class: 'row', style: { gap: '10px' } }, h('span', { class: 'small muted' }, 'Match'),
          h('div', { class: 'rx-seg', role: 'radiogroup', 'aria-label': 'How the ticked mods combine' }, [['ps', 'A prefix and a suffix'], ['any', 'Any one'], ['all', 'Every one']].map(([val, l]) => h('button', { type: 'button', role: 'radio', 'aria-checked': (c.mode || 'all') === val ? 'true' : 'false', class: (c.mode || 'all') === val ? 'on' : '', onclick: () => setItems({ mode: val }) }, l)))) : null,
        h('div', { class: 'small faint' }, F ? 'A magic flask\'s name has its mods\' names in it ("Experimenter\'s Diamond Flask of the Rainbow"), so the search looks for those. Tick the tiers you\'d keep (a tier\'s level is the item level it needs). "A prefix and a suffix": one of your prefixes and one of your suffixes; "Any one": a flask with any of them.'
          : 'For magic items: a magic item\'s name has its mods\' names in it ("Searing Goat\'s Horn of Success"), so the search looks for those. Tick the tiers of each mod you want (T1 to T4); the item must have every mod you tick.')),
      v ? h('div', { class: 'row', style: { gap: '10px', margin: '14px 0 8px' } },
        h('h2', { style: { margin: 0 } }, 'Mods'),
        (countEl = h('span', { class: 'small muted' }, `${Object.keys(picks).length} ticked`)),
        h('span', { class: 'spacer' }), search) : h('div', { class: 'panel small muted', style: { marginTop: '14px' } }, 'Pick an item type to see its mods.'),
      v ? h('div', { class: 'rx-cols' }, col('prefix', 'Prefixes'), col('suffix', 'Suffixes')) : null);
    drawItemOut();
  }

  // ---------- campaign items: any rarity, every tier, by the mods' own text (vendors and drops while levelling) ----------
  const campDefaults = { type: '', variant: null, picks: {}, mode: 'any' };
  const campChoices = () => { const c = { ...campDefaults, ...(S.settings?.regexCampaign || {}) }; if (Object.values(c.picks || {}).some((v) => Array.isArray(v))) c.picks = {}; return c; };
  const co = { box: null, count: null, parts: null, notes: null, picked: null };
  function drawCampOut() {
    const o = R.campOut;
    if (!o || !co.box) return;
    co.box.textContent = o.regex || 'Pick the mods you want below.';
    co.box.classList.toggle('empty', !o.regex);
    co.count.textContent = `${o.length} / ${o.max}`;
    co.count.className = 'rx-count' + (o.length > o.max ? ' over' : '');
    mount(co.parts, o.parts.map((p) => h('span', { class: 'rx-part', title: p.text }, h('b', {}, p.label), ' ', h('code', {}, p.text))));
    mount(co.notes, o.notes.length ? h('div', { class: 'small warn', title: o.notes.join('\n') }, o.notes.join(' · ')) : null);
    if (co.picked) co.picked.textContent = `${Object.keys(campChoices().picks || {}).length} picked`;
  }
  async function setCamp(patch, redraw = true) {
    S.settings.regexCampaign = { ...campChoices(), ...patch };
    R.campOut = await call('regex:campaignBuild', S.settings.regexCampaign);
    if (redraw) renderRegexPage(); else drawCampOut();
  }
  async function renderCampaign(main) {
    if (!R.itemTypes) R.itemTypes = await call('regex:itemBases');
    const c = campChoices();
    const type = R.itemTypes.find((t) => t.id === c.type) || null;
    const variant = type?.variants ? (type.variants.find((v) => v.id === c.variant) || type.variants[0]) : null;
    const key = JSON.stringify([c.type, variant?.id || null]);
    if (type && R.campKey !== key) { R.campView = await call('regex:campaignView', { type: c.type, variant: variant?.id || null }); R.campKey = key; R.campOut = null; }
    const v = type ? R.campView : null;
    if (!R.campOut) R.campOut = await call('regex:campaignBuild', c);
    const o = R.campOut;
    const presets = (S.settings.regexPresets || []).filter((p) => p.kind === 'campaign');
    const picks = c.picks || {};

    const typeSel = h('select', { 'aria-label': 'Item type', onchange: (e) => setCamp({ type: e.target.value, variant: null, picks: {} }) },
      h('option', { value: '' }, 'Pick an item type…'), typeOptions(R.itemTypes, c.type));
    const varSel = type?.variants ? h('select', { 'aria-label': type.variants[0].id.endsWith('_armour') ? 'Defence' : 'Base', onchange: (e) => setCamp({ variant: e.target.value, picks: {} }) },
      type.variants.map((x) => h('option', { value: x.id, selected: x.id === variant.id }, x.name))) : null;
    const copyIt = async () => { const cur = R.campOut; if (!cur?.regex) return toast('Nothing to copy yet.', true); await call('clipboard:write', cur.regex); toast('Copied. Paste it in a vendor\'s or the stash search with Ctrl+V'); };
    const seg = h('div', { class: 'rx-seg', role: 'radiogroup', 'aria-label': 'Match' },
      [['any', 'Any one of them'], ['all', 'All of them']].map(([val, l]) => h('button', { type: 'button', role: 'radio', 'aria-checked': c.mode === val ? 'true' : 'false', class: c.mode === val ? 'on' : '', onclick: () => setCamp({ mode: val }) }, l)));

    if (R.campPreset && !presets.some((p) => p.name === R.campPreset)) R.campPreset = null;
    const presetSel = h('select', { 'aria-label': 'Saved searches', onchange: (e) => { const p = presets.find((x) => x.name === e.target.value); R.campPreset = p ? p.name : null; if (p) { setCamp({ ...campDefaults, ...p.choices }); toast(`"${p.name}" loaded`); } else renderRegexPage(); } },
      h('option', { value: '' }, presets.length ? 'Saved searches…' : 'No saved searches yet'), presets.map((p) => h('option', { value: p.name, selected: R.campPreset === p.name }, p.name)));
    const nameIn = h('input', { placeholder: 'New name, e.g. Act 2 boots', style: { width: '190px' }, 'aria-label': 'Name for a new saved search', onkeydown: (e) => { if (e.key === 'Enter') saveNew(); } });
    const save = async (name) => { S.settings.regexPresets = await call('regex:savePreset', { name, kind: 'campaign', choices: campChoices() }); R.campPreset = name; renderRegexPage(); };
    const saveNew = async () => { const name = nameIn.value.trim(); if (!name) { nameIn.focus(); return toast('Type a name for the new search first.', true); } if (presets.some((p) => p.name === name) && !confirm(`"${name}" exists. Replace it with these choices?`)) return; await save(name); toast(`Saved as "${name}"`); };

    const q = (R.campFilter || '').trim().toLowerCase();
    // a pick updates its row and the search in place (rebuilding the page made it jump)
    const pickTier = (f, value, rowEl, sel) => {
      const np = { ...(campChoices().picks || {}) };
      if (value === 'off') delete np[f.key]; else np[f.key] = Number(value);
      rowEl.classList.toggle('want', value !== 'off');
      sel.value = value === 'off' ? 'off' : String(Number(value));
      setCamp({ picks: np }, false);
    };
    const row = (f) => {
      const picked = f.key in picks;
      const t = Number(picks[f.key]) || 0;
      let rowEl = null;
      const sel = h('select', { class: 'rx-tier', 'aria-label': `Tier for ${f.text[0]}`, onclick: (e) => e.stopPropagation(), onchange: (e) => pickTier(f, e.target.value, rowEl, sel) }, h('option', { value: 'off', selected: !picked }, '–'), h('option', { value: 0, selected: picked && !t }, 'Any tier'),
      f.tiers.slice(0, -1).map((x) => h('option', { value: x.tier, selected: picked && t === x.tier }, `T${x.tier} or better (${amountOf(x.text)}+)`)));
      rowEl = h('div', { class: 'rx-mod' + (picked ? ' want' : ''), role: 'button', tabindex: 0, title: f.tiers.map((x) => `T${x.tier}  ${x.text}  ·  level ${x.lvl}`).join('\n'),
        onclick: () => pickTier(f, f.key in (campChoices().picks || {}) ? 'off' : 0, rowEl, sel),
        onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } } },
      h('span', { class: 'rx-mod-t' }, f.text.map((l) => h('span', {}, l))),
      h('span', { class: 'rx-mod-m' }, h('span', { class: 'small faint' }, `${f.tiers.length} tier${f.tiers.length === 1 ? '' : 's'}`), sel));
      return rowEl;
    };
    const shown = (v?.families || []).filter((f) => !f.influence && (!q || f.text.join(' ').toLowerCase().includes(q)));
    const col = (aff, title) => { const l = shown.filter((f) => f.aff === aff); return h('div', { class: 'rx-col' }, h('div', { class: 'rx-col-h' }, `${title} (${l.length})`), l.map(row)); };
    const search = h('input', { type: 'search', placeholder: 'Find a mod, e.g. movement, life, resistance', value: R.campFilter || '', style: { flex: 1, minWidth: '220px' }, 'aria-label': 'Find a mod' });
    search.addEventListener('input', () => { R.campFilter = search.value; const pos = search.selectionStart; renderRegexPage().then(() => { const s = document.querySelector('#page-regex input[type=search]'); if (s) { s.focus(); s.setSelectionRange(pos, pos); } }); });

    mount(main,
      h('div', { class: 'panel rx-outbar' },
        h('div', { class: 'row', style: { gap: '10px', flexWrap: 'nowrap', alignItems: 'stretch' } },
          (co.box = h('code', { class: 'rx-out', tabindex: 0, title: 'Click to copy', onclick: copyIt })),
          h('div', { class: 'stack', style: { gap: '6px', alignItems: 'flex-end' } }, h('button', { class: 'primary', onclick: copyIt }, 'Copy'),
            (co.count = h('span', { class: 'rx-count' })))),
        (co.parts = h('div', { class: 'rx-parts' })),
        (co.notes = h('div', { class: 'rx-notes' })),
        h('div', { class: 'row small', style: { gap: '8px', marginTop: '4px' } }, presetSel,
          R.campPreset ? h('button', { class: 'sm primary', onclick: async () => { await save(R.campPreset); toast(`"${R.campPreset}" updated`); } }, `Update "${R.campPreset}"`) : null,
          R.campPreset ? h('button', { class: 'sm quiet', onclick: async () => { if (!confirm(`Delete the saved search "${R.campPreset}"?`)) return; S.settings.regexPresets = await call('regex:deletePreset', { name: R.campPreset, kind: 'campaign' }); R.campPreset = null; renderRegexPage(); } }, 'Delete') : null,
          h('span', { class: 'faint' }, '·'), nameIn, h('button', { class: 'sm', onclick: saveNew }, 'Save as new'),
          h('span', { class: 'spacer' }), Object.keys(picks).length ? h('button', { class: 'sm quiet', onclick: () => setCamp({ picks: {} }) }, 'Clear mods') : null)),
      h('div', { class: 'panel rx-opts' },
        h('div', { class: 'row', style: { gap: '12px' } }, typeSel, varSel, seg),
        h('div', { class: 'small faint' }, 'While levelling: find items with the mods you want at vendors or in your stash, any rarity (normal, magic, rare). The search looks for the mods\' text, every tier unless you pick a minimum ("T3 or better" asks for at least T3\'s lowest roll).')),
      v ? h('div', { class: 'row', style: { gap: '10px', margin: '14px 0 8px' } }, h('h2', { style: { margin: 0 } }, 'Mods'), (co.picked = h('span', { class: 'small muted' }, `${Object.keys(picks).length} picked`)), h('span', { class: 'spacer' }), search)
        : h('div', { class: 'panel small muted', style: { marginTop: '14px' } }, 'Pick an item type to see its mods.'),
      v ? h('div', { class: 'rx-cols' }, col('prefix', 'Prefixes'), col('suffix', 'Suffixes')) : null);
    drawCampOut();
  }

  // ---------- gems: every gem in the game, for vendors (Lilly, the act vendors) and your stash ----------
  const CLASSES = ['Marauder', 'Duelist', 'Ranger', 'Shadow', 'Witch', 'Templar', 'Scion'];
  // where a gem can be had first: bought from a vendor (Nessa, Yeena, Clarissa, Siosa, Lilly…) or a quest reward,
  // for one class (an empty class list means every class)
  const forClass = (list, cls) => (list || []).filter((e) => !cls || !e.classes.length || e.classes.includes(cls));
  const firstBuy = (g, cls) => forClass(g.buy, cls)[0] || null;
  const firstReward = (g, cls) => forClass(g.reward, cls)[0] || null;
  const whereText = (g, cls) => {
    const lines = [];
    const r = forClass(g.reward, cls);
    if (r.length) lines.push(`Quest reward: act ${r[0].act}, ${r[0].quest} (${r[0].npc})${cls ? '' : `, ${r[0].classes.join(', ') || 'every class'}`}`);
    const b = forClass(g.buy, cls);
    for (const e of b.slice(0, 3)) lines.push(`Sold by ${e.npc} (act ${e.act}) after ${e.quest}${cls || !e.classes.length ? (e.classes.length ? '' : ', every class') : `: ${e.classes.join(', ')}`}`);
    if (!r.length && !b.length) lines.push(cls ? `Not sold to a ${cls} in the campaign` : 'Not sold or given in the campaign (drops, Lilly can\'t sell it)');
    return lines.join('\n');
  };
  const GEM_COLOURS = [['r', 'Strength (red)'], ['g', 'Dexterity (green)'], ['b', 'Intelligence (blue)'], ['w', 'White']];
  // each act has its own picks (a search for Nessa, one for Yeena…); "All gems" keeps its own too
  const GEM_TABS = [[0, 'All gems'], [1, 'Act 1'], [2, 'Act 2'], [3, 'Act 3'], [4, 'Act 4'], [6, 'Act 6+']];
  const gemTab = () => (R.gemFilter?.byAct ?? S.settings?.regexGems?.tab ?? 0);
  const gemStore = () => ({ picks: [], acts: {}, ...(S.settings?.regexGems || {}) });
  const gemPicks = () => { const st = gemStore(); const t = gemTab(); return new Set(t ? st.acts?.[t] || [] : st.picks || []); };
  const go = { box: null, notes: null, count: null };
  async function setGems(set) {
    const st = gemStore();
    const t = gemTab();
    S.settings.regexGems = t ? { ...st, tab: t, acts: { ...(st.acts || {}), [t]: [...set] } } : { ...st, tab: 0, picks: [...set] };
    R.gemOut = await call('regex:gemBuild', { picks: [...set], store: S.settings.regexGems });
    drawGemOut();
  }
  function drawGemOut() {
    const o = R.gemOut;
    if (!o || !go.box) return;
    const copy = async (s, i) => { await call('clipboard:write', s.text); toast(o.strings.length > 1 ? `Copied search ${i + 1} of ${o.strings.length}` : 'Copied. Paste it in the vendor or stash search with Ctrl+V'); };
    mount(go.box, o.strings.length ? o.strings.map((s, i) => h('div', { class: 'row', style: { gap: '10px', flexWrap: 'nowrap', alignItems: 'stretch' } },
      h('code', { class: 'rx-out', tabindex: 0, title: 'Click to copy', onclick: () => copy(s, i) }, s.text),
      h('div', { class: 'stack', style: { gap: '6px', alignItems: 'flex-end' } }, h('button', { class: 'primary', onclick: () => copy(s, i) }, o.strings.length > 1 ? `Copy ${i + 1}` : 'Copy'),
        h('span', { class: 'rx-count' }, `${s.text.length} / ${o.max} · ${s.count}`)))) : h('code', { class: 'rx-out empty' }, 'Click the gems you want below.'));
    if (go.count) go.count.textContent = `${o.count} picked`;
    // the act tabs show how many gems each has picked
    document.querySelectorAll('#page-regex [data-gemtab]').forEach((b) => { const v = Number(b.dataset.gemtab); const st = gemStore(); const n = (v ? st.acts?.[v] : st.picks)?.length || 0; b.textContent = n ? `${b.dataset.label} (${n})` : b.dataset.label; });
  }
  async function renderGems(main) {
    if (!R.gemView) R.gemView = await call('regex:gemView');
    const f = R.gemFilter = R.gemFilter || { q: '', colours: [], kind: 'all', trans: true, vaal: true, awakened: true, picked: false, cls: S.settings?.regexGemClass || '', byAct: Number(S.settings?.regexGems?.tab) || 0 };
    if (!R.gemOut) R.gemOut = await call('regex:gemBuild', { picks: [...gemPicks()], store: gemStore() });
    const picks = gemPicks();
    // "Picked" view: every gem you picked on this tab, whatever the other filters say
    const shownOf = () => (f.picked ? R.gemView.gems.filter((g) => picks.has(g.name)) : R.gemView.gems.filter((g) => (!f.q || g.name.toLowerCase().includes(f.q.toLowerCase()) || g.tags.some((t) => t === f.q.toLowerCase()))
      && (!f.colours.length || f.colours.includes(g.c)) && (f.kind === 'all' || (f.kind === 'support') === g.support)
      && (f.trans || !g.trans) && (f.vaal || !g.vaal) && (f.awakened || !g.awakened)
      && (!f.byAct || [firstBuy(g, f.cls), firstReward(g, f.cls)].some((e) => e && e.act <= f.byAct))));
    const shown = shownOf();
    const chip = (g) => {
      const el = h('button', { type: 'button', class: `rx-gem c-${g.c}` + (picks.has(g.name) ? ' on' : ''), 'aria-pressed': picks.has(g.name) ? 'true' : 'false',
        title: `${g.name}${g.trans ? ` (transfigured ${g.trans})` : ''}\n${whereText(g, f.cls)}${g.tags.length ? `\n${g.tags.join(', ')}` : ''}\nSearch piece: ${g.piece}`,
        onclick: async () => { const s = gemPicks(); if (s.has(g.name)) s.delete(g.name); else s.add(g.name); el.classList.toggle('on', s.has(g.name)); el.setAttribute('aria-pressed', s.has(g.name) ? 'true' : 'false'); await setGems(s); if (f.picked) re(); } },
      g.name);
      return el;
    };
    const re = () => renderRegexPage();
    const flag = (key, label) => h('button', { type: 'button', class: 'rx-flag' + (f[key] ? ' on' : ''), 'aria-pressed': f[key] ? 'true' : 'false', onclick: () => { f[key] = !f[key]; re(); } }, label);
    const search = h('input', { type: 'search', placeholder: 'Find a gem or a tag, e.g. fire, minion, Cyclone', value: f.q, style: { flex: 1, minWidth: '220px' }, 'aria-label': 'Find a gem' });
    search.addEventListener('input', () => { f.q = search.value; const pos = search.selectionStart; re().then(() => { const s = document.querySelector('#page-regex input[type=search]'); if (s) { s.focus(); s.setSelectionRange(pos, pos); } }); });
    go.box = h('div', { class: 'stack', style: { gap: '8px' } });
    go.count = h('span', { class: 'small muted' });
    // skill gems and supports side by side, each in parts by where your class can first get the gem
    const whereKey = (g) => {
      const b = firstBuy(g, f.cls);
      if (b) return { order: b.act * 10 + (b.npc === 'Siosa' ? 1 : 0), label: `Act ${b.act} · ${b.npc}` };
      const r = firstReward(g, f.cls);
      if (r) return { order: 90 + r.act / 100, label: 'Quest rewards only' };
      return { order: 99, label: g.trans ? 'Transfigured (drops, not sold)' : g.vaal ? 'Vaal gems (drops, not sold)' : g.awakened ? 'Awakened (drops, not sold)' : 'Not sold in the campaign' };
    };
    const sectionsOf = (list) => {
      const m = new Map();
      for (const g of list) { const k = whereKey(g); if (!m.has(k.label)) m.set(k.label, { ...k, list: [] }); m.get(k.label).list.push(g); }
      return [...m.values()].sort((a, b) => a.order - b.order || a.label.localeCompare(b.label));
    };
    // a search for one part only (e.g. the supports Yeena sells), from the gems picked in it; nothing is changed
    const copyPart = async (sec) => {
      const now = gemPicks();
      const mine = sec.list.filter((g) => now.has(g.name));
      if (!mine.length) return toast(`Nothing picked in ${sec.label} yet.`, true);
      const parts = [];
      let cur = [];
      for (const g of mine) { if (cur.length && [...cur, g.piece].join('|').length + 2 > 250) { parts.push(cur); cur = []; } cur.push(g.piece); }
      parts.push(cur);
      const text = `"${parts[0].join('|')}"`;
      await call('clipboard:write', text);
      toast(parts.length > 1 ? `Copied the first ${parts[0].length} of ${mine.length} (they don't fit in one search); untick some to copy the rest` : `Copied ${mine.length} gem${mine.length === 1 ? '' : 's'} from ${sec.label}`);
    };
    const column = (title, list) => h('div', { class: 'rx-gemcol' }, h('div', { class: 'rx-col-h' }, `${title} (${list.length})`),
      list.length ? sectionsOf(list).map((sec) => h('div', { class: 'rx-gemsec' },
        h('div', { class: 'rx-gemsec-h' }, h('span', {}, sec.label), h('span', { class: 'faint' }, String(sec.list.length)),
          h('button', { class: 'sm', title: `Copy a search for just the gems you picked in ${sec.label} (your picks stay as they are)`, onclick: () => copyPart(sec) }, 'Copy search'),
          h('button', { class: 'sm quiet', title: `Pick every gem in ${sec.label}`, onclick: () => { const s = gemPicks(); sec.list.forEach((g) => s.add(g.name)); setGems(s); re(); } }, 'Pick all')),
        h('div', { class: 'rx-gems' }, sec.list.map(chip)))) : h('div', { class: 'small muted' }, 'None match.'));
    const groups = shown.length ? [1] : [];
    // saved gem searches, each act its own list ("Act 1 · Witch spells", "Act 3 · links"…)
    const kind = `gems-${f.byAct || 0}`;
    const tabName = (GEM_TABS.find(([v]) => v === f.byAct) || GEM_TABS[0])[1];
    const presets = (S.settings.regexPresets || []).filter((p) => p.kind === kind);
    R.gemPreset = R.gemPreset || {};
    if (R.gemPreset[kind] && !presets.some((p) => p.name === R.gemPreset[kind])) R.gemPreset[kind] = null;
    const cur = R.gemPreset[kind];
    const presetSel = h('select', { 'aria-label': `Saved gem searches for ${tabName}`, onchange: async (e) => {
      const p = presets.find((x) => x.name === e.target.value);
      R.gemPreset[kind] = p ? p.name : null;
      if (p) { if (p.choices?.cls != null) { f.cls = p.choices.cls; S.settings.regexGemClass = f.cls; call('settings:set', { regexGemClass: f.cls }).catch(() => {}); } await setGems(new Set(p.choices?.picks || [])); toast(`"${p.name}" loaded`); }
      re();
    } }, h('option', { value: '' }, presets.length ? `Saved ${tabName} searches…` : `No saved ${tabName} searches yet`), presets.map((p) => h('option', { value: p.name, selected: cur === p.name }, `${p.name} (${(p.choices?.picks || []).length})`)));
    const nameIn = h('input', { placeholder: `New name, e.g. ${f.byAct ? `${tabName} ${f.cls || 'gems'}` : 'My gems'}`, style: { width: '190px' }, 'aria-label': 'Name for a new saved gem search', onkeydown: (e) => { if (e.key === 'Enter') saveNew(); } });
    const save = async (name) => { S.settings.regexPresets = await call('regex:savePreset', { name, kind, choices: { picks: [...gemPicks()], cls: f.cls, act: f.byAct || 0 } }); R.gemPreset[kind] = name; re(); };
    const saveNew = async () => {
      const name = nameIn.value.trim();
      if (!name) { nameIn.focus(); return toast('Type a name for the new search first.', true); }
      if (!gemPicks().size) return toast('Pick some gems first.', true);
      if (presets.some((p) => p.name === name) && !confirm(`"${name}" exists. Replace it with these gems?`)) return;
      await save(name); toast(`Saved as "${name}" under ${tabName}`);
    };
    mount(main,
      h('div', { class: 'panel rx-outbar' }, go.box,
        h('div', { class: 'row small', style: { gap: '8px' } }, go.count, h('span', { class: 'faint' }, 'For vendors and your stash. More gems than fit in one search (250 characters) give several searches.'),
          h('span', { class: 'spacer' }), picks.size ? h('button', { class: 'sm quiet', onclick: () => { setGems(new Set()); re(); } }, 'Clear') : null),
        h('div', { class: 'row small', style: { gap: '8px' } }, presetSel,
          cur ? h('button', { class: 'sm primary', title: `Save the picked gems into "${cur}"`, onclick: async () => { await save(cur); toast(`"${cur}" updated`); } }, `Update "${cur}"`) : null,
          cur ? h('button', { class: 'sm quiet', onclick: async () => { if (!confirm(`Delete the saved search "${cur}"?`)) return; S.settings.regexPresets = await call('regex:deletePreset', { name: cur, kind }); R.gemPreset[kind] = null; re(); } }, 'Delete') : null,
          h('span', { class: 'faint' }, '·'), nameIn, h('button', { class: 'sm', onclick: saveNew }, 'Save as new'))),
      h('div', { class: 'panel rx-opts' },
        h('div', { class: 'row', style: { gap: '10px' } },
          h('div', { class: 'rx-seg', role: 'tablist', 'aria-label': 'Act' }, GEM_TABS.map(([v, l]) => {
            const n = v ? (gemStore().acts?.[v] || []).length : (gemStore().picks || []).length;
            return h('button', { type: 'button', role: 'tab', 'data-gemtab': v, 'data-label': l, 'aria-selected': f.byAct === v ? 'true' : 'false', class: f.byAct === v ? 'on' : '',
              title: v ? `The gems your class can have by act ${v}${v === 6 ? ' (Lilly Roth sells nearly all of them)' : ''}, with their own picks` : 'Every gem, with its own picks',
              onclick: async () => { f.byAct = v; const st = gemStore(); S.settings.regexGems = { ...st, tab: v }; R.gemOut = await call('regex:gemBuild', { picks: [...gemPicks()], store: S.settings.regexGems }); re(); } }, n ? `${l} (${n})` : l);
          })),
          h('div', { class: 'rx-seg', role: 'radiogroup', 'aria-label': 'Show' },
            h('button', { type: 'button', role: 'radio', 'aria-checked': f.picked ? 'false' : 'true', class: f.picked ? '' : 'on', onclick: () => { f.picked = false; re(); } }, 'Every gem'),
            h('button', { type: 'button', role: 'radio', 'aria-checked': f.picked ? 'true' : 'false', class: f.picked ? 'on' : '', title: 'Only the gems you picked on this tab', onclick: () => { f.picked = true; re(); } }, `Picked (${picks.size})`)),
          // the act before this one (Act 6+ -> Act 4): its picks can be added here
          (() => {
            const i = GEM_TABS.findIndex(([v]) => v === f.byAct);
            const prev = i > 1 ? GEM_TABS[i - 1] : null;
            if (!prev) return null;
            const from = gemStore().acts?.[prev[0]] || [];
            return h('button', { class: 'sm', disabled: !from.length, title: from.length ? `Add the ${from.length} gems picked in ${prev[1]} to this act (the ones you picked here stay)` : `Nothing picked in ${prev[1]} yet`,
              onclick: async () => { const s = gemPicks(); const before = s.size; from.forEach((n) => s.add(n)); await setGems(s); toast(`${s.size - before} gems copied from ${prev[1]}`); re(); } },
            `Copy picks from ${prev[1]}${from.length ? ` (${from.length})` : ''}`);
          })(),
          h('span', { class: 'small faint' }, 'Each act keeps its own picks: one search for Nessa, one for Yeena…')),
        h('div', { class: 'row', style: { gap: '8px' } },
          GEM_COLOURS.map(([c, l]) => h('button', { type: 'button', class: `rx-flag rx-gc c-${c}` + (f.colours.includes(c) ? ' on' : ''), title: l, onclick: () => { f.colours = f.colours.includes(c) ? f.colours.filter((x) => x !== c) : [...f.colours, c]; re(); } }, l.split(' ')[0])),
          h('span', { class: 'faint' }, '·'),
          h('div', { class: 'rx-seg' }, [['all', 'All'], ['skill', 'Skill gems'], ['support', 'Supports']].map(([k, l]) => h('button', { type: 'button', class: f.kind === k ? 'on' : '', onclick: () => { f.kind = k; re(); } }, l))),
          flag('trans', 'Transfigured'), flag('vaal', 'Vaal'), flag('awakened', 'Awakened')),
        h('div', { class: 'row', style: { gap: '10px' } },
          h('label', { class: 'row small', style: { gap: '6px' } }, 'Your class', h('select', { 'aria-label': 'Your class', onchange: (e) => { f.cls = e.target.value; S.settings.regexGemClass = f.cls; call('settings:set', { regexGemClass: f.cls }).catch(() => {}); re(); } },
            h('option', { value: '' }, 'Any class'), CLASSES.map((c) => h('option', { value: c, selected: f.cls === c }, c)))),

          h('span', { class: 'small faint' }, 'The gems are in parts by the first vendor that sells them to your class; hover a gem for its quest reward and every vendor.')),
        h('div', { class: 'row', style: { gap: '8px' } }, search,
          h('button', { class: 'sm', title: 'Pick every gem the filters show', onclick: () => { const s = gemPicks(); shown.forEach((g) => s.add(g.name)); setGems(s); re(); } }, `Pick all ${shown.length} shown`),
          h('button', { class: 'sm quiet', onclick: () => { const s = gemPicks(); shown.forEach((g) => s.delete(g.name)); setGems(s); re(); } }, 'Unpick shown'))),
      groups.length ? h('div', { class: 'rx-gemcols' }, f.kind !== 'support' ? column('Skill gems', shown.filter((g) => !g.support)) : null, f.kind !== 'skill' ? column('Support gems', shown.filter((g) => g.support)) : null)
        : h('div', { class: 'panel small muted' }, 'No gem matches that.'));
    drawGemOut();
  }

  // ---------- beasts: which captured beasts to find in the Bestiary or the stash ----------
  const beastDefaults = { minChaos: 10, maxChaos: null, family: '', group: '', skip: [], pick: [] };
  const beastChoices = () => ({ ...beastDefaults, ...(S.settings?.regexBeasts || {}) });
  async function setBeasts(patch) {
    S.settings.regexBeasts = { ...beastChoices(), ...patch };
    R.beastOut = await call('regex:beastBuild', S.settings.regexBeasts);
    renderRegexPage();
  }
  async function renderBeasts(main) {
    if (!R.beastView || Date.now() - (R.beastAt || 0) > 15 * 60 * 1000) {
      mount(main, h('div', { class: 'panel small muted' }, 'Loading beast prices from poe.ninja…'));
      R.beastView = await call('regex:beastView');
      R.beastAt = Date.now();
      R.beastOut = null;
    }
    const v = R.beastView;
    const c = beastChoices();
    if (!R.beastOut) R.beastOut = await call('regex:beastBuild', c);
    const o = R.beastOut;
    const inSearch = new Set(o.chosen);
    const skip = new Set(c.skip || []);
    const pick = new Set(c.pick || []);

    const copyStr = async (s, i) => {
      await call('clipboard:write', s.text);
      toast(o.strings.length > 1 ? `Copied search ${i + 1} of ${o.strings.length}. Paste it with Ctrl+V` : 'Copied. Paste it in the Bestiary or stash search with Ctrl+V');
    };
    const outs = o.strings.length
      ? o.strings.map((s, i) => h('div', { class: 'row', style: { gap: '10px', flexWrap: 'nowrap', alignItems: 'stretch' } },
        h('code', { class: 'rx-out', tabindex: 0, title: 'Click to copy', onclick: () => copyStr(s, i) }, s.text),
        h('div', { class: 'stack', style: { gap: '6px', alignItems: 'flex-end' } },
          h('button', { class: 'primary', onclick: () => copyStr(s, i) }, o.strings.length > 1 ? `Copy ${i + 1}` : 'Copy'),
          h('span', { class: 'rx-count' }, `${s.text.length} / ${o.max} · ${s.count} beasts`))))
      : [h('code', { class: 'rx-out empty' }, 'No beast fits these choices.')];

    const num = (label, key) => {
      const i = h('input', { type: 'number', min: 0, max: 99999, value: c[key] ?? '', placeholder: '–', style: { width: '72px' }, 'aria-label': label });
      i.addEventListener('change', () => setBeasts({ [key]: i.value === '' ? null : Math.max(0, Number(i.value)) }));
      return h('label', { class: 'row', style: { gap: '6px' } }, label, i, h('span', { class: 'faint' }, 'c'));
    };
    const sel = (label, key, list) => h('select', { 'aria-label': label, onchange: (e) => setBeasts({ [key]: e.target.value }) },
      h('option', { value: '' }, `Every ${label.toLowerCase()}`), list.map((x) => h('option', { value: x, selected: c[key] === x }, x)));

    const q = (R.beastFilter || '').trim().toLowerCase();
    const shown = v.beasts.filter((b) => !q || `${b.name} ${b.family} ${b.group} ${b.recipe}`.toLowerCase().includes(q))
      .filter((b) => R.beastShow !== 'in' || inSearch.has(b.name));
    const flip = (b) => {
      const sk = new Set(skip); const pk = new Set(pick);
      if (inSearch.has(b.name)) { if (pk.has(b.name)) pk.delete(b.name); else sk.add(b.name); }
      else if (sk.has(b.name)) sk.delete(b.name);
      else pk.add(b.name);
      setBeasts({ skip: [...sk], pick: [...pk] });
    };
    const row = (b) => h('button', {
      type: 'button', class: 'rx-beast' + (inSearch.has(b.name) ? ' on' : '') + (skip.has(b.name) ? ' off' : ''),
      title: `${inSearch.has(b.name) ? 'In the search. Click to leave it out.' : skip.has(b.name) ? 'Left out by you. Click to let your choices decide again.' : 'Click to add it to the search.'}\nSearch piece: ${b.piece}${b.recipe ? `\n\n${b.recipe.split('; ').join('\n')}` : ''}`,
      onclick: () => flip(b),
    },
    h('span', { class: 'rx-beast-n red' }, b.name),
    h('span', { class: 'small faint rx-beast-f' }, `${b.family} · ${b.group}`),
    h('code', { class: 'rx-beast-p' }, b.piece),
    h('span', { class: 'rx-beast-c' }, b.chaos != null ? `${b.chaos}c` : '–'),
    h('span', { class: 'rx-mod-s' }, pick.has(b.name) ? 'Added' : skip.has(b.name) ? 'Left out' : inSearch.has(b.name) ? 'In' : ''));

    const search = h('input', { type: 'search', placeholder: 'Find a beast, family or recipe, e.g. Fenumal, imprint', value: R.beastFilter || '', style: { flex: 1, minWidth: '240px' }, 'aria-label': 'Find a beast' });
    search.addEventListener('input', () => { R.beastFilter = search.value; const pos = search.selectionStart; renderRegexPage().then(() => { const s = document.querySelector('#page-regex input[type=search]'); if (s) { s.focus(); s.setSelectionRange(pos, pos); } }); });

    mount(main,
      h('div', { class: 'panel rx-outbar' }, outs,
        h('div', { class: 'small muted' }, `${o.count} beasts, most valuable first.${o.strings.length > 1 ? ' They don\'t fit in one search, so copy them one after another.' : ''} Works in the Bestiary's captured beasts and on itemised beasts in your stash.`),
        v.note ? h('div', { class: 'small warn' }, v.note) : null),
      h('div', { class: 'panel rx-opts' },
        h('div', { class: 'row', style: { gap: '16px' } },
          num('Worth at least', 'minChaos'), num('at most', 'maxChaos'),
          sel('Family', 'family', v.families), sel('Group', 'group', v.groups),
          h('span', { class: 'spacer' }),
          (skip.size || pick.size) ? h('button', { class: 'sm quiet', onclick: () => setBeasts({ skip: [], pick: [] }) }, `Undo ${skip.size + pick.size} hand pick${skip.size + pick.size === 1 ? '' : 's'}`) : null,
          h('button', { class: 'sm quiet', onclick: () => { if (confirm('Go back to the default beast choices?')) setBeasts({ ...beastDefaults }); } }, 'Reset')),
        h('div', { class: 'small faint' }, v.priced ? 'Prices from poe.ninja. A price limit leaves out beasts with 5 or fewer listings (price fixing) and beasts without a price.' : 'No prices yet, so price limits leave every beast out; empty them to search by family or group.')),
      h('div', { class: 'row', style: { gap: '10px', margin: '14px 0 8px' } },
        h('h2', { style: { margin: 0 } }, 'Beasts'),
        h('span', { class: 'small faint' }, 'Click a beast to add it or leave it out, whatever the choices above say.'),
        h('span', { class: 'spacer' }), search,
        h('select', { 'aria-label': 'Show', onchange: (e) => { R.beastShow = e.target.value; renderRegexPage(); } },
          [['all', 'All beasts'], ['in', 'In the search']].map(([val, l]) => h('option', { value: val, selected: (R.beastShow || 'all') === val }, l)))),
      shown.length ? h('div', { class: 'rx-beasts' }, shown.map(row)) : h('div', { class: 'panel small muted' }, 'No beast matches that.'));
  }

  // ---------- PoE2 tablet mods: which Precursor tablets to keep, by their mods, with how good each mod is ----------
  // a tier list: S worth rolling for, A OK, B skip; each mod's line has its own lowest-roll box
  const RATING = {
    good: { tier: 'S', head: 'Worth rolling for', note: 'More monsters, rares or loot' },
    ok: { tier: 'A', head: 'OK', note: 'Some value, not what tablets are rolled for' },
    bad: { tier: 'B', head: 'Skip', note: 'Adds little: most players skip them' },
  };
  // each tablet's button is its league's Atlas icon (as the theme buttons); Overseer has the map boss one, any tablet a plain drawn one
  const TABLET_ICON = { irradiated: 'Irradiated', breach: 'Breach', delirium: 'Delirium', expedition: 'Expedition', ritual: 'Ritual', abyss: 'Abyss', overseer: 'MapBoss', temple: 'Incursion' };
  // four small tablets, for "any tablet"
  const ANY_ICON = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><g fill="#c9cdd8"><rect x="11" y="11" width="8" height="8" rx="2"/><rect x="21" y="11" width="8" height="8" rx="2"/><rect x="11" y="21" width="8" height="8" rx="2"/><rect x="21" y="21" width="8" height="8" rx="2"/></g></svg>')}`;
  const tabletIcon = (id) => ({ backgroundImage: `url("${TABLET_ICON[id] ? `${window.UI.ATLAS_ICON}${TABLET_ICON[id]}.webp` : ANY_ICON}"), linear-gradient(135deg, #2a2a33 50%, #44444f 50%)` });
  const tabletChoices = () => ({ tablet: 'any', want: [], skip: [], min: {}, max: {}, all: false, ...(S.settings?.regexTablets || {}) });
  const tabletLabel = (v, id) => (id === 'any' ? 'Any' : v.tablets.find((t) => t.id === id)?.label || id);
  // one league icon per tablet, one picked: the tablet of Tablet mods, the filter of Strategies
  const tabletBar = (v, on, title, pick) => h('div', { class: 'tb-mech', role: 'radiogroup', 'aria-label': 'Tablet' }, v.tablets.map((t) => h('button', {
    type: 'button', role: 'radio', class: 'tb-mech-b' + (on === t.id ? ' on' : ''), 'aria-checked': on === t.id ? 'true' : 'false', title: title(t), onclick: () => pick(t.id),
  }, h('span', { class: 'league-ic', style: tabletIcon(t.id) }), h('span', { class: 'tb-mech-n' }, tabletLabel(v, t.id)))));
  const plain = (m) => (m.range ? m.text.replace('#', `${m.range[0]}–${m.range[1]}`) : m.text);
  // a mod's text with its roll range picked out: "Monsters have 10–15% increased Effectiveness"
  const modText = (m, cls = 'tb-txt') => {
    if (!m.range) return h('span', { class: cls }, m.text);
    const [a, b] = m.text.split(/#(.*)/s);
    return h('span', { class: cls }, a, h('b', { class: 'tb-rng' }, `${m.range[0]}–${m.range[1]}`), b);
  };
  async function saveTablets(n, listed) {
    S.settings.regexTablets = n;
    R.tabletOut = await call('regex:tabletBuild', { ...n, want: n.want.filter((id) => listed.has(id)), skip: n.skip.filter((id) => listed.has(id)) });
  }
  const listedFor = (v, tablet) => new Set(v.mods.filter((m) => m.tablet === 'any' || m.tablet === tablet).map((m) => m.id));

  async function renderTablets(main) {
    if (!R.tabletView) R.tabletView = await call('regex:tabletView');
    const v = R.tabletView;
    const c = tabletChoices();
    // mods of the picked tablet, then the ones every tablet rolls; picks for other tablets are kept, not searched
    // (with Temple picked, rated as on a Temple tablet)
    const mods = c.tablet === 'temple' ? v.mods.map((m) => ({ ...m, rating: m.templeRating })) : v.mods;
    const own = mods.filter((m) => m.tablet === c.tablet && c.tablet !== 'any');
    const common = mods.filter((m) => m.tablet === 'any');
    const listed = listedFor(v, c.tablet);
    const byId = new Map(mods.map((m) => [m.id, m]));
    const want = new Set(c.want); const skip = new Set(c.skip);
    const set = async (patch) => { await saveTablets({ ...tabletChoices(), ...patch }, listed); renderRegexPage(); };
    if (!R.tabletOut) await saveTablets(c, listed);
    const o = R.tabletOut;
    const put = (id, side, on) => {
      const w = new Set(want); const s = new Set(skip);
      const was = side === 'want' ? w.has(id) : s.has(id);
      w.delete(id); s.delete(id);
      if (on ?? !was) (side === 'want' ? w : s).add(id);
      set({ want: [...w], skip: [...s] });
    };
    const pickAll = (rating, side) => {
      const w = new Set(want); const s = new Set(skip);
      for (const id of listed) if (byId.get(id).rating === rating) { w.delete(id); s.delete(id); (side === 'want' ? w : s).add(id); }
      set({ want: [...w], skip: [...s] });
    };
    const searched = (ids) => ids.filter((id) => listed.has(id));
    const trade = async () => {
      const r = await call('regex:tabletTrade', { ...c, want: searched(c.want), skip: searched(c.skip) });
      toast(r.missing ? `Opened the trade site. ${r.missing} mod${r.missing === 1 ? ' is' : 's are'} not on it yet, so left out.` : 'Opened the trade site with these mods.');
    };
    const copyIt = async () => {
      await call('clipboard:write', o.regex);
      toast(o.length > o.max ? `Copied, but it's ${o.length} characters: the game cuts it at ${o.max}` : 'Copied. Paste it in the stash search with Ctrl+V');
    };

    // ---- the tablet picker: one league icon each ----
    const picker = tabletBar(v, c.tablet, (t) => (t.id === 'any' ? 'Any tablet: only the mods every tablet rolls' : t.id === 'irradiated' ? 'Irradiated tablet: it has no mods of its own, only the ones every tablet rolls' : `${t.label} tablet: its own mods and the ones every tablet rolls`),
      (id) => { R.tabletOut = null; set({ tablet: id }); });

    // ---- the search: what to paste, and the trade site ----
    const nw = searched(c.want).length; const ns = searched(c.skip).length;
    const bar = h('div', { class: 'panel tb-bar' },
      h('div', { class: 'tb-bar-top' },
        h('code', { class: 'tb-out', tabindex: 0, title: 'Click to copy', onclick: copyIt, onkeydown: (e) => { if (e.key === 'Enter') copyIt(); } }, o.regex),
        h('button', { class: 'primary', onclick: copyIt }, 'Copy'),
        h('button', { title: 'Open the trade site with the same search, cheapest first', onclick: trade }, 'Trade search')),
      o.notes.map((n) => h('div', { class: 'small warn' }, n)),
      h('div', { class: 'tb-bar-row' },
        h('span', { class: 'small muted' }, nw || ns ? `Want ${nw}, skip ${ns}. Always 10 uses left.` : 'Tick the mods you want; press Not on mods to skip. Always 10 uses left.'),
        nw > 1 ? h('div', { class: 'rx-seg sm', role: 'radiogroup', 'aria-label': 'Wanted mods' },
          [[false, 'Any one'], [true, 'All of them']].map(([val, l]) => h('button', { type: 'button', role: 'radio', 'aria-checked': c.all === val ? 'true' : 'false', class: c.all === val ? 'on' : '', onclick: () => set({ all: val }) }, l))) : null,
        h('span', { class: 'spacer' }),
        h('button', { class: 'sm', title: 'Want every S tier mod', onclick: () => pickAll('good', 'want') }, '+ All S'),
        h('button', { class: 'sm', title: 'Skip every B tier mod', onclick: () => pickAll('bad', 'skip') }, '− Not all B'),
        nw || ns ? h('button', { class: 'sm quiet', onclick: () => set({ want: [], skip: [], min: {}, max: {} }) }, 'Clear') : null,
        h('span', { class: 'rx-count' + (o.length > o.max ? ' over' : o.length > o.max * 0.85 ? ' near' : '') }, `${o.length} / ${o.max}`)));

    // ---- a mod, as a trade search line: tick to want, min – max in their own columns, Not to skip ----
    const rollBox = (m, key) => {
      const i = h('input', { type: 'number', min: 0, max: 999, value: c[key]?.[m.id] ?? '', placeholder: key, title: `${key === 'min' ? 'Lowest' : 'Highest'} roll you want (${m.range[0]}–${m.range[1]}). Empty: any.`, 'aria-label': `${key === 'min' ? 'Lowest' : 'Highest'} roll for ${plain(m)}` });
      i.addEventListener('change', () => {
        const n = i.value === '' ? null : Math.max(0, Math.min(999, Math.round(+i.value)));
        const vals = { ...(c[key] || {}) };
        if (n) vals[m.id] = n; else delete vals[m.id];
        // a roll means you want the mod
        const w = new Set(want); const sk = new Set(skip);
        if (n) { w.add(m.id); sk.delete(m.id); }
        set({ [key]: vals, want: [...w], skip: [...sk] });
      });
      return i;
    };
    const row = (m) => {
      const st = skip.has(m.id) ? 'skip' : want.has(m.id) ? 'want' : '';
      return h('div', { class: `tb-row ${st}`, title: `${RATING[m.rating].note}.\n${m.affix === 'prefix' ? 'Prefix' : 'Suffix'}${m.name ? ` "${m.name}"` : ''}` },
        h('label', { class: 'tb-row-main' },
          h('input', { type: 'checkbox', checked: st === 'want', 'aria-label': `Want ${plain(m)}`, onchange: (e) => put(m.id, 'want', e.target.checked) }),
          modText(m)),
        m.range ? rollBox(m, 'min') : h('span'),
        h('span', { class: 'tb-dash' }, m.range ? '–' : ''),
        m.range ? rollBox(m, 'max') : h('span'),
        h('button', { type: 'button', class: 'tb-not', 'aria-pressed': st === 'skip' ? 'true' : 'false', title: 'Not: skip tablets with this mod', onclick: () => put(m.id, 'skip') }, 'Not'));
    };
    const tiers = (title, icon, list) => h('div', { class: 'panel tb-block' },
      h('div', { class: 'tb-block-h' }, h('span', { class: 'league-ic', style: tabletIcon(icon) }), h('b', {}, title), h('span', { class: 'faint' }, `${list.length} mods`)),
      ['good', 'ok', 'bad'].map((r) => {
        const mods = list.filter((m) => m.rating === r);
        return mods.length ? h('div', { class: `tb-tier t-${r}` },
          h('div', { class: 'tb-tile', title: RATING[r].note }, h('b', {}, RATING[r].tier), h('span', {}, RATING[r].head)),
          h('div', { class: 'tb-rows' }, mods.map(row))) : null;
      }));
    mount(main, picker, bar,
      own.length ? tiers(`${tabletLabel(v, c.tablet)} tablet`, c.tablet, own) : null,
      tiers('Every tablet', 'any', common),
      h('p', { class: 'small faint' }, 'Ratings follow what creators use (see Strategies); your build decides in the end.'));
  }

  // ---------- PoE2 tablet strategies: creators' 1.0 setups by content: tablets, master, link; each tablet can fill the Tablet mods search ----------
  async function renderStrategies(main) {
    if (!R.tabletView) R.tabletView = await call('regex:tabletView');
    const v = R.tabletView;
    const st = v.strategies;
    const byId = new Map(v.mods.map((m) => [m.id, m]));
    const use = async (s, t) => {
      R.tabletOut = null;
      await saveTablets({ ...tabletChoices(), tablet: t.tablet, want: t.want, skip: [], min: {}, max: {}, all: false }, listedFor(v, t.tablet));
      R.cat = 'tablets';
      renderRegexPage();
      toast(`"${s.name}" is set up in Tablet mods.`);
    };
    const srcLink = (i) => {
      const x = st.sources[i];
      return h('a', { href: x.url, target: '_blank', rel: 'noopener', title: x.url }, `${x.by}: ${x.title}`, h('span', { class: 'faint' }, ` (${x.date})`));
    };
    const line = (label, text) => (text ? h('div', { class: 'tst-line' }, h('span', { class: 'tst-l' }, label), h('span', {}, text)) : null);
    const tabletName = (t) => t.unique || t.label || `${tabletLabel(v, t.tablet)} tablet${t.n > 1 ? 's' : ''}`;
    const tabletRow = (s, t) => h('div', { class: 'tst-tab' },
      h('span', { class: 'league-ic', style: tabletIcon(t.tablet) }),
      h('div', { class: 'tst-title' },
        h('span', {}, h('b', {}, `${t.n}× ${tabletName(t)}`), t.unique ? h('span', { class: 'tb-chip' }, `Unique ${tabletLabel(v, t.tablet)} tablet`) : null),
        t.want.length ? h('div', { class: 'tst-mods' }, t.want.map((id) => h('span', { class: 'tst-mod' }, modText(byId.get(id), 'tst-mod-t')))) : null,
        t.note ? h('span', { class: 'small muted' }, t.note) : null),
      t.want.length ? h('button', { class: 'quiet sm', title: 'Pick this tablet and these mods in Tablet mods', onclick: () => use(s, t) }, 'Use these mods') : null);
    const card = (s) => h('article', { class: 'panel tst-card' },
      h('div', { class: 'tst-title' }, h('span', {}, h('b', {}, s.name), h('span', { class: 'tb-chip' }, `${s.budget} budget`)), h('span', { class: 'small muted' }, s.how)),
      s.tablets.map((t) => tabletRow(s, t)),
      line('Master', s.master
        ? [h('b', { title: st.masters[s.master.name] }, s.master.name), s.master.passives ? `: ${s.master.passives.join(', ')}` : '', s.master.note ? h('span', { class: 'muted' }, `. ${s.master.note}`) : null]
        : h('span', { class: 'muted' }, "The creator doesn't name one.")),
      line('Waystones', s.waystones), line('Atlas', s.atlas), line('Where', s.where),
      s.warn ? h('div', { class: 'tst-warn' }, h('b', {}, '! '), s.warn) : null,
      line('Source', s.src.map((i) => h('div', {}, srcLink(i)))));
    // the filter: setups for that mechanic, and the others that use its tablet
    const on = R.stTablet || 'any';
    const shown = st.strategies.filter((s) => on === 'any' || s.icon === on || s.tablets.some((t) => t.tablet === on));
    mount(main,
      tabletBar(v, on, (t) => (t.id === 'any' ? 'Every setup' : `Setups for ${t.label}, or with ${/^[AEIO]/.test(t.label) ? 'an' : 'a'} ${t.label} tablet`), (id) => { R.stTablet = id; renderRegexPage(); }),
      [...new Set(shown.map((s) => s.content))].map((c) => {
        const list = shown.filter((s) => s.content === c);
        return h('section', {}, h('h3', { class: 'tst-h' }, h('span', { class: 'league-ic', style: tabletIcon(list[0].icon) }), c), list.map(card));
      }),
      h('section', { class: 'panel tst-notes' },
        h('b', {}, 'The three masters'),
        h('ul', {}, Object.entries(st.masters).map(([n, text]) => h('li', {}, h('b', {}, n), `: ${text}`))),
        h('b', {}, 'Good to know in 1.0'),
        h('ul', {}, st.notes.map((n) => h('li', {}, n.text, ' ', h('span', { class: 'small' }, srcLink(n.src)))))),
      h('p', { class: 'small faint' }, `From content creators' 1.0 videos and guides, checked ${st.checked}. Prices and loot change during the league. No 1.0 setup was found for Azmeri Spirits, Essences or Strongboxes alone.`));
  }

  // ---------- shared by the PoE2 pages: the output bar with Copy, saved searches and a clear button ----------
  function outBar(o, { kind, choices, load, clear, copied, empty }) {
    const presets = (S.settings.regexPresets || []).filter((p) => p.kind === kind);
    const box = h('code', { class: 'rx-out' + (o.regex ? '' : ' empty'), tabindex: 0, title: 'Click to copy', onclick: () => doCopy() }, o.regex || empty);
    const doCopy = async () => {
      if (!o.regex) return toast('Nothing to copy yet.', true);
      await call('clipboard:write', o.regex);
      toast(o.length > o.max ? `Copied, but it's ${o.length} characters: the game cuts it at ${o.max}` : copied);
    };
    R.presets = R.presets || {};
    if (R.presets[kind] && !presets.some((p) => p.name === R.presets[kind])) R.presets[kind] = null;
    const cur = R.presets[kind];
    const presetSel = h('select', { 'aria-label': 'Saved searches', onchange: (e) => {
      const p = presets.find((x) => x.name === e.target.value);
      R.presets[kind] = p ? p.name : null;
      if (p) { load(p.choices); toast(`"${p.name}" loaded`); } else renderRegexPage();
    } }, h('option', { value: '' }, presets.length ? 'Saved searches…' : 'No saved searches yet'), presets.map((p) => h('option', { value: p.name, selected: cur === p.name }, p.name)));
    const save = async (name) => { S.settings.regexPresets = await call('regex:savePreset', { name, kind, choices: choices() }); R.presets[kind] = name; renderRegexPage(); };
    const nameIn = h('input', { placeholder: 'New name', style: { width: '180px' }, 'aria-label': 'Name for a new saved search', onkeydown: (e) => { if (e.key === 'Enter') saveNew(); } });
    const saveNew = async () => {
      const name = nameIn.value.trim();
      if (!name) { nameIn.focus(); return toast('Type a name for the new search first.', true); }
      if (presets.some((p) => p.name === name) && !confirm(`"${name}" exists. Replace it with these choices?`)) return;
      await save(name); toast(`Saved as "${name}"`);
    };
    const count = h('span', { class: 'rx-count' + (o.length > o.max ? ' over' : o.length > o.max * 0.85 ? ' near' : '') }, `${o.length} / ${o.max}`);
    return h('div', { class: 'panel rx-outbar' },
      h('div', { class: 'row', style: { gap: '10px', flexWrap: 'nowrap', alignItems: 'stretch' } }, box,
        h('div', { class: 'stack', style: { gap: '6px', alignItems: 'flex-end' } }, h('button', { class: 'primary', onclick: doCopy }, 'Copy'), count)),
      h('div', { class: 'rx-parts' }, o.parts.map((p) => h('span', { class: 'rx-part', title: p.text }, h('b', {}, p.label), ' ', h('code', {}, p.text)))),
      h('div', { class: 'stack', style: { gap: '2px' } }, o.notes.map((n) => h('div', { class: 'small warn' }, n))),
      h('div', { class: 'row small', style: { gap: '8px', marginTop: '4px' } },
        presetSel,
        cur ? h('button', { class: 'sm primary', onclick: async () => { await save(cur); toast(`"${cur}" updated`); } }, `Update "${cur}"`) : null,
        cur ? h('button', { class: 'sm quiet', onclick: async () => { if (!confirm(`Delete the saved search "${cur}"?`)) return; S.settings.regexPresets = await call('regex:deletePreset', { name: cur, kind }); R.presets[kind] = null; renderRegexPage(); } }, 'Delete') : null,
        h('span', { class: 'faint' }, '·'), nameIn, h('button', { class: 'sm', onclick: saveNew }, 'Save as new'),
        h('span', { class: 'spacer' }),
        h('button', { class: 'sm quiet', onclick: () => { if (confirm('Clear every choice on this page?')) clear(); } }, 'Clear all')));
  }
  const findBox = (key, placeholder) => {
    const s = h('input', { type: 'search', placeholder, value: R[key] || '', style: { flex: 1, minWidth: '220px' }, 'aria-label': 'Find a mod' });
    s.addEventListener('input', () => { R[key] = s.value; const pos = s.selectionStart; renderRegexPage().then(() => { const x = document.querySelector('#page-regex input[type=search]'); if (x) { x.focus(); x.setSelectionRange(pos, pos); } }); });
    return s;
  };
  const seg = (label, cur, opts, onPick) => h('div', { class: 'rx-seg sm', role: 'radiogroup', 'aria-label': label },
    opts.map(([val, l, title]) => h('button', { type: 'button', role: 'radio', 'aria-checked': cur === val ? 'true' : 'false', class: cur === val ? 'on' : '', title, onclick: () => onPick(val) }, l)));

  // ---------- PoE2 waystones: skip mods you can't run, want ones you like, a tier and the header's numbers ----------
  const wsBlank = () => ({ avoid: [], want: [], wantAll: false, numbers: {}, numbersAny: false, tierMin: null, tierMax: null, rarity: {}, corrupted: null, delirious: null, unidentified: null, custom: '' });
  const wsChoices = () => ({ ...wsBlank(), ...(S.settings?.regexWaystones2 || {}) });
  async function setWs(patch, redraw = true) {
    S.settings.regexWaystones2 = { ...wsChoices(), ...patch };
    R.wsOut = await call('regex:waystoneBuild', S.settings.regexWaystones2);
    if (redraw) renderRegexPage();
  }
  async function renderWaystones(main) {
    if (!R.wsView) R.wsView = await call('regex:waystoneView');
    const v = R.wsView;
    const c = wsChoices();
    if (!R.wsOut) R.wsOut = await call('regex:waystoneBuild', c);
    const avoid = new Set(c.avoid); const want = new Set(c.want);
    const stateOf = (id) => (avoid.has(id) ? 'avoid' : want.has(id) ? 'want' : null);
    const flip = (id, s) => {
      const was = stateOf(id);
      avoid.delete(id); want.delete(id);
      if (was !== s) (s === 'avoid' ? avoid : want).add(id);
      setWs({ avoid: [...avoid], want: [...want] });
    };
    const q = (R.wsFilter || '').trim().toLowerCase();
    const shown = v.mods.filter((m) => (!q || m.lines.join(' ').toLowerCase().includes(q) || (m.name || '').toLowerCase().includes(q))
      && (R.wsShow === 'avoid' || R.wsShow === 'want' ? stateOf(m.id) === R.wsShow : true));
    const modRow = (m) => h('button', {
      type: 'button', class: 'rx-mod' + (stateOf(m.id) ? ` ${stateOf(m.id)}` : ''),
      title: `Left click: skip waystones with this mod. Right click: want it.${m.piece ? `\nSearch piece: "${m.piece}"` : '\nIts text is all part of another mod, so it can\'t be searched on its own.'}`,
      onclick: () => flip(m.id, 'avoid'), oncontextmenu: (e) => { e.preventDefault(); flip(m.id, 'want'); },
    },
    h('span', { class: 'rx-mod-t' }, m.lines.map((l) => h('span', {}, l))),
    h('span', { class: 'rx-mod-m' },
      m.desecrated ? h('span', { class: 'rx-badge nm', title: 'Abyssal: added by desecrating the waystone' }, 'Abyssal') : null,
      h('span', { class: 'rx-badge ' + (m.affix === 'prefix' ? 'pre' : 'suf'), title: `${m.affix === 'prefix' ? 'Prefix' : 'Suffix'}${m.name ? ` "${m.name}"` : ''}` }, m.affix === 'prefix' ? 'P' : 'S'),
      h('span', { class: 'rx-mod-s' }, stateOf(m.id) === 'avoid' ? '− Skip' : stateOf(m.id) === 'want' ? '+ Want' : '')));
    const tierIn = (label, key) => {
      const i = h('input', { type: 'number', min: 1, max: v.tierMax, value: c[key] ?? '', placeholder: '–', style: { width: '56px' }, 'aria-label': label });
      i.addEventListener('change', () => setWs({ [key]: i.value === '' ? null : Math.max(1, Math.min(v.tierMax, Math.round(+i.value))) }));
      return h('label', { class: 'row', style: { gap: '4px' } }, h('span', { class: 'small muted' }, label), i);
    };
    const list = (title, mods) => (mods.length ? [h('div', { class: 'rx-list-h' }, `${title} (${mods.length})`), h('div', { class: 'rx-list' }, mods.map(modRow))] : []);
    mount(main,
      outBar(R.wsOut, { kind: 'waystones2', choices: wsChoices, load: (x) => setWs({ ...wsBlank(), ...x }), clear: () => setWs(wsBlank()), copied: 'Copied. Paste it in the stash or map device search with Ctrl+V', empty: 'Pick mods, a tier or numbers below.' }),
      h('div', { class: 'panel rx-opts' },
        h('div', { class: 'rx-grid' },
          h('div', { class: 'rx-box' }, h('div', { class: 'rx-box-h' }, h('b', {}, 'Numbers'), h('span', { class: 'small faint' }, 'at least'), h('span', { class: 'spacer' }), allAny(!!c.numbersAny, (val) => setWs({ numbersAny: val }))),
            h('div', { class: 'rx-nums' }, v.numbers.map((n) => num(n.label, c.numbers?.[n.id], (val) => setWs({ numbers: { ...wsChoices().numbers, [n.id]: val } }, false))))),
          h('div', { class: 'rx-box' }, h('div', { class: 'rx-box-h' }, h('b', {}, 'Waystone')),
            h('div', { class: 'row', style: { gap: '12px' } }, tierIn('Tier from', 'tierMin'), tierIn('to', 'tierMax')),
            h('div', { class: 'rx-sep', role: 'separator' }),
            ['normal', 'magic', 'rare'].map((r) => tri(r[0].toUpperCase() + r.slice(1), c.rarity?.[r], (val) => setWs({ rarity: { ...wsChoices().rarity, [r]: val } }))),
            tri('Corrupted', c.corrupted, (val) => setWs({ corrupted: val })),
            tri('Delirious', c.delirious, (val) => setWs({ delirious: val }), { want: 'Want', avoid: 'Skip' }),
            tri('Unidentified', c.unidentified, (val) => setWs({ unidentified: val })))),
        h('div', { class: 'row small', style: { gap: '10px' } },
          h('label', { class: 'row', style: { gap: '6px', flex: 1 } }, 'Your own text', (() => { const i = h('input', { value: c.custom || '', placeholder: 'added as it is', style: { flex: 1 } }); i.addEventListener('change', () => setWs({ custom: i.value })); return i; })()))),
      h('div', { class: 'row', style: { gap: '10px', margin: '14px 0 8px' } },
        h('h2', { style: { margin: 0 } }, 'Waystone mods'),
        h('span', { class: 'small muted' }, `${[...avoid].length} skipped · ${[...want].length} wanted`),
        seg('Wanted mods', !!c.wantAll, [[false, 'Any one', 'A waystone with any of your wanted mods'], [true, 'Every one', 'A waystone with all of your wanted mods']], (val) => setWs({ wantAll: val })),
        h('span', { class: 'small faint' }, 'Left click: skip. Right click: want. Click again to undo.'),
        h('span', { class: 'spacer' }), findBox('wsFilter', 'Find a mod, e.g. curse, resist, abyss'),
        h('select', { 'aria-label': 'Show', onchange: (e) => { R.wsShow = e.target.value; renderRegexPage(); } }, [['all', 'All mods'], ['avoid', 'Skipped'], ['want', 'Wanted']].map(([val, l]) => h('option', { value: val, selected: (R.wsShow || 'all') === val }, l)))),
      ...list('Prefixes', shown.filter((m) => m.affix === 'prefix' && !m.desecrated)),
      ...list('Suffixes', shown.filter((m) => m.affix === 'suffix' && !m.desecrated)),
      ...list('Abyssal (desecrated)', shown.filter((m) => m.desecrated)),
      shown.length ? null : h('div', { class: 'panel small muted' }, 'No mod matches that.'));
  }

  // ---------- PoE2 gear: an item type, the mods you want and the lowest tier you'd keep, by the mods' text ----------
  const gearBlank = () => ({ type: '', variant: null, ilvl: null, picks: {}, mode: 'any', rarity: null, custom: '' });
  const gearChoices = () => ({ ...gearBlank(), ...(S.settings?.regexGear2 || {}) });
  async function setGear(patch, redraw = true) {
    S.settings.regexGear2 = { ...gearChoices(), ...patch };
    R.gearOut = await call('regex:gearBuild', S.settings.regexGear2);
    if (redraw) renderRegexPage();
  }
  async function renderGear(main) {
    if (!R.gearTypes) R.gearTypes = await call('regex:gearTypes');
    const c = gearChoices();
    const type = R.gearTypes.find((t) => t.id === c.type) || null;
    const variant = type?.variants ? (type.variants.find((x) => x.id === c.variant) || type.variants[0]) : null;
    const key = JSON.stringify([c.type, variant?.id || null, c.ilvl || null]);
    if (type && R.gearKey !== key) { R.gearView = await call('regex:gearView', { type: c.type, variant: variant?.id || null, ilvl: c.ilvl }); R.gearKey = key; R.gearOut = null; }
    const v = type ? R.gearView : null;
    if (!R.gearOut) R.gearOut = await call('regex:gearBuild', c);
    const picks = c.picks || {};
    const typeSel = h('select', { 'aria-label': 'Item type', onchange: (e) => setGear({ type: e.target.value, variant: null, picks: {} }) },
      h('option', { value: '' }, 'Pick an item type…'), typeOptions(R.gearTypes, c.type));
    const varSel = type?.variants ? h('select', { 'aria-label': type.variants[0].id.endsWith('_armour') ? 'Defence' : 'Base', onchange: (e) => setGear({ variant: e.target.value, picks: {} }) },
      type.variants.map((x) => h('option', { value: x.id, selected: x.id === variant.id }, x.name))) : null;
    const ilvlIn = h('input', { type: 'number', min: 1, max: 100, value: c.ilvl ?? '', placeholder: 'any', style: { width: '64px' }, 'aria-label': 'Item level' });
    ilvlIn.addEventListener('change', () => setGear({ ilvl: ilvlIn.value === '' ? null : Math.max(1, Math.min(100, Math.round(+ilvlIn.value))) }));
    // a tier means "this tier or better"; the same tier again unticks the mod; "Any" is any tier
    const pick = (f, tier) => {
      const np = { ...gearChoices().picks };
      if (f.key in np && Number(np[f.key]) === tier) delete np[f.key]; else np[f.key] = tier;
      setGear({ picks: np });
    };
    const famRow = (f) => {
      const on = f.key in picks; const at = Number(picks[f.key]) || 0;
      return h('div', { class: 'rx-mod rx-imod' + (on ? ' want' : '') },
        h('span', { class: 'rx-mod-t' }, f.text.map((l) => h('span', {}, l)), f.desecrated ? h('span', { class: 'rx-badge nm', title: 'Desecrated: from an Abyssal bone' }, 'Desecrated') : null),
        h('span', { class: 'rx-tiers' },
          h('label', { class: 'rx-tick' + (on && !at ? ' on' : ''), title: 'Any tier' }, h('input', { type: 'checkbox', checked: on && !at, onchange: () => pick(f, 0) }), h('b', {}, 'Any')),
          f.tiers.length > 1 ? f.tiers.map((t) => h('label', { class: 'rx-tick' + (on && at && t.tier <= at ? ' on' : ''), title: `T${t.tier} or better. ${t.name ? `${t.name}: ` : ''}${t.text} · item level ${t.lvl}` },
            h('input', { type: 'checkbox', checked: on && at && t.tier <= at, onchange: () => pick(f, t.tier) }),
            h('b', {}, `T${t.tier}`), h('span', { class: 'rx-tick-n' }, amountOf(t.text)))) : null));
    };
    const q = (R.gearFilter || '').trim().toLowerCase();
    const shown = (v?.families || []).filter((f) => !q || f.text.join(' ').toLowerCase().includes(q) || f.tiers.some((t) => (t.name || '').toLowerCase().includes(q)));
    const col = (aff, title) => { const l = shown.filter((f) => f.aff === aff); return h('div', { class: 'rx-col' }, h('div', { class: 'rx-col-h' }, `${title} (${l.length})`), l.map(famRow)); };
    mount(main,
      outBar(R.gearOut, { kind: 'gear2', choices: gearChoices, load: (x) => setGear({ ...gearBlank(), ...x }), clear: () => setGear({ ...gearBlank(), type: c.type, variant: c.variant }), copied: 'Copied. Paste it in the stash search: the items with what you ticked light up', empty: 'Pick an item type and tick the mods you want.' }),
      h('div', { class: 'panel rx-opts' },
        h('div', { class: 'row', style: { gap: '12px' } }, typeSel, varSel,
          h('label', { class: 'row', style: { gap: '4px' } }, h('span', { class: 'small muted' }, 'Item level'), ilvlIn),
          v ? h('span', { class: 'small faint' }, `Mods ${type.name.toLowerCase()}${variant && type.variants[0].id.endsWith('_armour') ? ` (${variant.name.toLowerCase()})` : ''} can roll${c.ilvl ? ` at item level ${c.ilvl}` : ''}, like ${v.base.name}.`) : null),
        h('div', { class: 'row', style: { gap: '10px' } },
          h('span', { class: 'small muted' }, 'Match'),
          seg('How the ticked mods combine', c.mode || 'any', [['any', 'Any one', 'An item with any of the ticked mods'], ['all', 'Every one', 'An item with all of the ticked mods'], ['ps', 'A prefix and a suffix', 'One of your prefixes and one of your suffixes']], (val) => setGear({ mode: val })),
          h('span', { class: 'small muted' }, 'Rarity'),
          seg('Rarity', c.rarity || null, [[null, 'Any'], ['magic', 'Magic'], ['rare', 'Rare']], (val) => setGear({ rarity: val })),
          h('label', { class: 'row', style: { gap: '6px', flex: 1 } }, h('span', { class: 'small muted' }, 'Your own text'), (() => { const i = h('input', { value: c.custom || '', placeholder: 'added as it is', style: { flex: 1 } }); i.addEventListener('change', () => setGear({ custom: i.value })); return i; })())),
        h('div', { class: 'small faint' }, 'Searches the mods\' own text, so it works on magic and rare items. A tier means that tier or better (T1 is the best); "Any" takes every tier. The item level hides the tiers it can\'t roll.')),
      v ? h('div', { class: 'row', style: { gap: '10px', margin: '14px 0 8px' } },
        h('h2', { style: { margin: 0 } }, 'Mods'), h('span', { class: 'small muted' }, `${Object.keys(picks).length} ticked`),
        Object.keys(picks).length ? h('button', { class: 'sm quiet', onclick: () => setGear({ picks: {} }) }, 'Clear mods') : null,
        h('span', { class: 'spacer' }), findBox('gearFilter', 'Find a mod, e.g. life, resistance, spirit'))
        : h('div', { class: 'panel small muted', style: { marginTop: '14px' } }, 'Pick an item type to see its mods.'),
      v ? h('div', { class: 'rx-cols' }, col('prefix', 'Prefixes'), col('suffix', 'Suffixes')) : null);
  }

  async function renderRegexPageNow() {
    loadArt();
    const el = document.getElementById('page-regex');
    const main = h('div', { class: 'rx-main' });
    // waystones, tablets and gear are PoE2's; the other lists are PoE1's
    const cats = CATS.filter((cat) => (cat.game || 'poe1') === (S.settings?.game === 'poe2' ? 'poe2' : 'poe1'));
    if (!cats.some((cat) => cat.id === R.cat)) R.cat = cats[0].id;
    const nav = h('aside', { class: 'rx-nav' }, cats.map((cat) => h('button', { class: 'fb-cat-main rx-cat' + (cat.sub ? ' sub' : '') + (R.cat === cat.id ? ' current' : ''), 'data-cat': cat.id, onclick: () => { R.cat = cat.id; renderRegexPage(); } },
      h('span', { class: 'fb-cat-ic' }, window.UI.icon(`art:${cat.art}`, { size: 26, fallback: cat.icon })), h('span', { class: 'n' }, cat.name))));
    if (R.cat === 'waystones2') await renderWaystones(main);
    else if (R.cat === 'gear2') await renderGear(main);
    else if (R.cat === 'tablets') await renderTablets(main);
    else if (R.cat === 'strategies') await renderStrategies(main);
    else if (R.cat === 'maps') await renderMaps(main);
    else if (R.cat === 'beasts') await renderBeasts(main);
    else if (R.cat === 'items' || R.cat === 'flasks') await renderItems(main);
    else if (R.cat === 'campaign') await renderCampaign(main);
    else if (R.cat === 'gems') await renderGems(main);
    mount(el,
      S.settings?.game === 'poe2'
        ? pageHead('Regex', 'Search strings for your stash and map device: waystones, Precursor tablets and gear. Pick what you want, copy, and paste it in game with Ctrl+V.')
        : pageHead('Regex', 'Search strings for the game\'s search boxes (stash, map device, vendors). Pick what you want, copy, and paste it in game with Ctrl+V.'),
      h('div', { class: 'rx' }, nav, main));
  }
  function renderRegexPage() { return window.UI.keepScroll(() => renderRegexPageNow()); }

  window.RegexView = { renderRegexPage };
})();
