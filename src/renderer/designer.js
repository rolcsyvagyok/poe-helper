/* Tier designer: design Tier 1-6 once, preview them as a loot pile, apply to every category.
   Uses app.js helpers (S, refreshState, pageHead, toggle). */
(() => {
'use strict';
const { h, mount, toast, call, dropLabel, soundButton, playSound, GAME_COLOURS } = window.UI;

const COLOURS = Object.keys(GAME_COLOURS);
const SHAPES = ['Star', 'Circle', 'Diamond', 'Hexagon', 'Square', 'Triangle', 'Cross', 'Moon', 'Raindrop', 'Kite', 'Pentagon', 'UpsideDownHouse'];
// the preview's items: taken from your own currency tiers when the designer opens (designer:state samples)
let SAMPLE = { giga: 'Mirror of Kalandra', 1: 'Divine Orb', 2: 'Exalted Orb', 3: 'Chaos Orb', 4: 'Orb of Alchemy', 5: 'Orb of Fusing', 6: 'Orb of Transmutation' };
const LEVEL_NOTE = { 1: 'Best drops', 2: 'Very valuable', 3: 'Valuable', 4: 'Worth picking up', 5: 'Low value', 6: 'Lowest shown' };
// where each sample sits in the loot pile preview (percent of the stage)
const PILE = { giga: [52, 6], 1: [22, 16], 2: [8, 34], 3: [56, 40], 4: [22, 62], 5: [62, 72], 6: [10, 84] };

const D = { state: null, levels: null, level: 1, presetId: null, lock: true, groups: null, saveTimer: null };
const clone = (o) => JSON.parse(JSON.stringify(o || {}));

function persist() {
  clearTimeout(D.saveTimer);
  D.saveTimer = setTimeout(() => call('designer:draft', { levels: D.levels, presetId: D.presetId, lockTier1: D.lock, groups: D.groups }).catch(() => {}), 400);
}

// the theme sounds (same as the app's core/filter/designer.js): Tier 2 game sound 1, Tiers 3-6 game sound 2,
// on tiers that have no sound of their own and weren't set to "No sound"
const LEVEL_SOUNDS = { 2: 1, 3: 2, 4: 2, 5: 2, 6: 2 };
function themeSounds(levels) {
  for (const [k, id] of Object.entries(LEVEL_SOUNDS)) {
    const st = levels?.[k];
    if (!st || st.noSound || st.customSound || (st.sound?.id && !st.keepSound)) continue;
    delete st.keepSound;
    st.sound = { id, volume: 300 };
  }
  return levels;
}

function soundOf(st) {
  const id = window.UI.soundIdFromPath(st?.customSound);
  if (id) return id;
  if (st?.sound?.id) return `game:${st.sound.id}`;
  return 'none';
}

/** Tier 1 is always white: white label, white beam, white star, FilterBlade's Divine sound; the border follows the text colour. */
function lockT1() {
  const t1 = D.levels[1] || {};
  D.levels[1] = { ...t1, background: [255, 255, 255, 255], border: [...(t1.text || [220, 0, 0]).slice(0, 3), 255], sound: { id: 6, volume: 300 }, beam: { color: 'White' }, icon: { size: 0, color: 'White', shape: 'Star' } };
  delete D.levels[1].customSound;
}

function renderDesigner() { return window.UI.keepScroll(() => renderDesignerNow()); }
async function renderDesignerNow() {
  await refreshState();
  D.state = await call('designer:state');
  if (D.state.samples) SAMPLE = D.state.samples;
  if (!D.levels) {
    D.levels = themeSounds(clone(D.state.draft.levels));
    D.presetId = D.state.draft.presetId;
    D.lock = true; // Tier 1 always keeps the white look (that's how FilterBlade marks the top drops)
    D.groups = D.state.draft.groups;
  }
  draw();
}

// redraws keep where you are on the page (changing a sound or a colour used to jump to the top)
function draw() {
  const main = document.querySelector('.main');
  const top = main ? main.scrollTop : 0;
  const page = document.getElementById('page-designer');
  if (page) page.style.minHeight = `${page.offsetHeight}px`;
  drawNow();
  if (main) main.scrollTop = top;
  if (page) requestAnimationFrame(() => { page.style.minHeight = ''; });
}

// your changes go into the filter by themselves, a moment after you stop changing things
function applySoon(delay = 700) {
  clearTimeout(D.applyTimer);
  if (!D.state?.hasFilter) return;
  D.applyTimer = setTimeout(async () => {
    try {
      const r = await call('designer:apply', { levels: D.levels, groups: null, lockTier1: D.lock });
      D.state = await call('designer:state');
  if (D.state.samples) SAMPLE = D.state.samples;
      toast(`Restyled ${r.count} tiers in ${r.categories} categories. Zone or reload the filter in game.`);
      draw();
    } catch { /* toast shown */ }
  }, delay);
}

function drawNow() {
  const el = document.getElementById('page-designer');
  if (D.lock) lockT1();
  mount(el,
    pageHead('Tier designer', 'Pick a theme or design how Tier 1 to Tier 6 look; it goes into every category of your filter at once.'),
    !D.state.hasFilter || !D.state.groups?.length ? h('div', { class: 'panel row', style: { borderColor: 'var(--warn)', marginBottom: '16px' } },
      h('span', { style: { flex: 1 } }, D.state.missing
        ? `Your filter${D.state.missing.name ? ` "${D.state.missing.name}"` : ''} isn't in the filter folder any more (the game may have saved it under a new name when it synced). Pick it again on the Loot filter page and its tiers show up here.`
        : !D.state.hasFilter ? 'Choose your FilterBlade filter on the Loot filter page first; the designer works on its tiers.'
          : S.settings?.game === 'poe2' ? 'Your filter has no tiers named S to E, so there is nothing for a design to restyle.' : 'Your filter has no tiers named Tier 1 to Tier 6, so there is nothing for a design to restyle.'),
      h('button', { class: 'primary sm', onclick: () => document.querySelector('button[data-page="filters"]')?.click() }, 'Open Loot filter')) : null,
    gallery(),
    h('section', { class: 'section' },
      h('div', { class: 'section-head' }, h('h2', {}, 'Design'), h('p', {}, 'Click a drop in the preview or a tier below to edit it.'), h('span', { class: 'spacer' }), h('span', { class: 'small muted' }, 'Every tier is solid: pick the colours and size.')),
      h('div', { class: 'dz' }, pile(), editor())),
    sizeSection(),
    h('section', { class: 'section' },
      h('div', { class: 'section-head' }, h('h2', {}, 'Game sound previews'), h('p', {}, 'Your filter uses the game\'s built-in drop sounds (Game sound 1 to 16). PoE Helper makes preview copies from the Path of Exile install on this PC, so every ▶ plays the real sound; nothing from the game comes with the app. It reads them again by itself after a game patch. Previews only: the filter keeps the real in-game sound.')),
      h('div', { class: 'panel' }, window.gameSoundRows ? window.gameSoundRows(S.settings, () => renderDesigner()) : null)),
    applyBar());
}

// ---------------------------------------------------------------- text size, on top of the theme
// Every drop smaller or bigger with a click, or one category (currency, uniques…) on its own.
function sizeSection() {
  const adj = S.settings.sizeAdjust || {};
  const save = async (key, v) => {
    S.settings.sizeAdjust = await call('designer:sizes', { [key]: v });
    toast(`Text size saved${D.state?.hasFilter ? '. Zone or reload the filter in game' : ''}`);
    draw();
  };
  const STEP = 4;
  // one compact control: − value +
  const stepper = (key, label) => {
    const v = Number(adj[key]) || 0;
    return h('div', { class: 'sz-step', role: 'group', 'aria-label': `${label} text size` },
      h('button', { 'aria-label': `${label}: smaller`, title: 'Smaller', onclick: () => save(key, v - STEP) }, '−'),
      h('span', { class: 'sz-val' + (v ? ' on' : '') }, v > 0 ? `+${v}` : v < 0 ? `−${-v}` : '0'),
      h('button', { 'aria-label': `${label}: bigger`, title: 'Bigger', onclick: () => save(key, v + STEP) }, '+'));
  };
  const groups = (D.state?.groups || []).slice().sort((a, b) => a.label.localeCompare(b.label));
  const changed = groups.filter((g) => Number(adj[g.id]) || D.sizeOpen === g.id);
  const add = h('select', { 'aria-label': 'Change one category', onchange: (e) => { if (e.target.value) { D.sizeOpen = e.target.value; draw(); } } },
    h('option', { value: '' }, 'Change one category…'),
    groups.filter((g) => !changed.includes(g)).map((g) => h('option', { value: g.id }, g.label)));
  return h('section', { class: 'section' },
    h('div', { class: 'section-head' }, h('h2', {}, 'Text size'), h('p', {}, 'Smaller or bigger drops on top of your theme, 4 points a click. The game\'s biggest size is 45.')),
    h('div', { class: 'panel sz-panel' },
      h('div', { class: 'sz-row' }, h('b', { class: 'sz-name' }, 'Everything'), stepper('all', 'Everything'),
        adj.all ? h('button', { class: 'quiet sm', onclick: () => save('all', 0) }, 'Reset') : null),
      changed.length ? h('div', { class: 'sz-list' }, changed.map((g) => h('div', { class: 'sz-row' },
        h('span', { class: 'sz-name' }, g.label), stepper(g.id, g.label),
        h('button', { class: 'quiet sm', title: `Back to the same as everything`, onclick: () => { if (D.sizeOpen === g.id) D.sizeOpen = null; save(g.id, 0); } }, '×')))) : null,
      h('div', { class: 'sz-row' }, add, h('span', { class: 'small faint' }, 'A category\'s own change adds to Everything.'))));
}

// ---------------------------------------------------------------- theme gallery
// Giga (Mirror level, above Tier 1) is Tier 1 reversed: its text colour as the background, gold text.
// The same rule as the app's filter writer (designer.gigaLook), so the preview matches the game.
function gigaOf(levels) {
  const base = ((levels?.[1] || {}).text || [220, 0, 0]).slice(0, 3);
  const [r, g, b] = base;
  const beam = Math.max(r, g, b) - Math.min(r, g, b) < 40 ? 'White' : r > 150 && g > 150 ? 'Yellow' : r >= g && r >= b ? (g > 90 ? 'Orange' : b > 100 ? 'Pink' : 'Red') : g >= r && g >= b ? (b > 150 ? 'Cyan' : 'Green') : r > 80 ? 'Purple' : 'Blue';
  return { fontSize: 45, text: [255, 215, 0, 255], border: [255, 215, 0, 255], background: [...base, 255], sound: { id: 6, volume: 300 }, beam: { color: beam }, icon: { size: 0, color: beam, shape: 'Star' } };
}

// PoE2's NeverSink tiers are S to E: Tier 1 is S, Tier 6 is E
const lvName = (lv) => (S.settings?.game === 'poe2' ? `Tier ${lv} (${'SABCDE'[lv - 1] || lv})` : `Tier ${lv}`);

function miniPreview(levels) {
  return h('div', { class: 'ground dz-mini' },
    S.settings?.game === 'poe2' ? null : dropLabel(SAMPLE.giga, gigaOf(levels), { scale: 0.52, rarity: 'Currency' }),
    [1, 2, 3].map((lv) => dropLabel(SAMPLE[lv], levels[lv], { scale: 0.52, rarity: 'Currency' })));
}

// "Random": a new colour palette each press, used straight away; Save as theme keeps one you like
function randomCard() {
  const roll = async () => {
    try {
      const t = await call('designer:random');
      D.random = t;
      D.levels = themeSounds(clone(t.levels)); D.presetId = 'random'; D.level = 1; D.groups = null;
      persist(); draw(); applySoon(0);
    } catch { /* toast shown */ }
  };
  return h('div', { class: 'dz-card dz-random' + (D.presetId === 'random' ? ' active' : '') },
    D.random ? miniPreview(D.random.levels) : h('div', { class: 'ground dz-mini dz-dice', 'aria-hidden': 'true' }, '🎲'),
    h('div', { class: 'dz-card-body' },
      h('div', { class: 'row', style: { gap: '8px' } }, h('b', {}, 'Random'), D.presetId === 'random' ? h('span', { class: 'pill good' }, 'In use') : null),
      h('p', { class: 'small muted' }, 'A new colour palette every time. Like one? Save it as a theme at the bottom.'),
      h('div', { class: 'row', style: { marginTop: '6px' } }, h('button', { class: 'primary sm', onclick: roll }, D.random ? 'Roll again' : 'Roll a palette'))));
}

function gallery() {
  const card = (t, own) => h('div', { class: 'dz-card' + (D.presetId === t.id ? ' active' : '') },
    miniPreview(t.levels),
    h('div', { class: 'dz-card-body' },
      h('div', { class: 'row', style: { gap: '8px' } }, h('b', {}, t.name), D.presetId === t.id ? h('span', { class: 'pill good' }, 'In use') : null),
      t.description ? h('p', { class: 'small muted' }, t.description) : null,
      h('div', { class: 'row', style: { marginTop: '6px' } },
        h('button', { class: D.presetId === t.id ? 'sm' : 'primary sm', onclick: () => { D.levels = themeSounds(clone(t.levels)); D.presetId = t.id; D.level = 1; D.groups = null; persist(); draw(); applySoon(0); } }, D.presetId === t.id ? 'Use it again' : 'Use this theme'),
        own ? h('button', { class: 'danger sm', onclick: async () => { await call('designer:deleteTheme', t.id); D.state = await call('designer:state'); draw(); } }, 'Delete') : null)));
  return h('section', { class: 'section', style: { marginTop: 0 } },
    h('div', { class: 'section-head' }, h('h2', {}, 'Themes'), h('p', {}, 'Every theme keeps Tier 1 as a white label with FilterBlade\'s Divine sound. Tier 2 plays game sound 1 and Tiers 3 to 6 game sound 2, unless you pick another sound for a tier.' + (S.settings?.game === 'poe2' ? '' : ' Your Giga tier (Mirror level) takes the reverse: Tier 1\'s colour as the background with gold text.'))),
    h('div', { class: 'dz-gallery' }, randomCard(), D.state.presets.map((t) => card(t, false)), D.state.themes.map((t) => card(t, true))));
}

// ---------------------------------------------------------------- loot pile preview
function pile() {
  const stage = h('div', { class: 'ground dz-pile', role: 'group', 'aria-label': 'Preview of all tiers on the ground' },
    // Giga (Mirror level) is a PoE1 tier: not in Path of Exile 2
    S.settings?.game === 'poe2' ? null : h('div', { class: 'dz-drop', style: { left: PILE.giga[0] + '%', top: PILE.giga[1] + '%', cursor: 'default' }, title: 'Giga: follows Tier 1, reversed' }, dropLabel(SAMPLE.giga, gigaOf(D.levels), { rarity: 'Currency', scale: 0.82 })),
    [6, 5, 4, 3, 2, 1].map((lv) => {
      const [x, y] = PILE[lv];
      const st = D.levels[lv] || {};
      return h('button', {
        class: 'dz-drop' + (D.level === lv ? ' selected' : ''),
        style: { left: x + '%', top: y + '%' },
        title: `Tier ${lv}: click to edit`,
        onclick: () => { D.level = lv; draw(); if (soundOf(st) !== 'none') playSound(soundOf(st)); },
      }, dropLabel(SAMPLE[lv], st, { rarity: 'Currency', scale: 0.82 }));
    }));
  const tabs = h('div', { class: 'dz-levels' }, [1, 2, 3, 4, 5, 6].map((lv) => h('button', {
    class: D.level === lv ? 'active' : '',
    onclick: () => { D.level = lv; draw(); },
  }, h('span', { class: 'n' }, lvName(lv)), h('span', { class: 'd' }, LEVEL_NOTE[lv]))));
  return h('div', { class: 'stack', style: { gap: '10px' } }, stage, tabs);
}

// ---------------------------------------------------------------- level editor
function editor() {
  const lv = D.level;
  const st = D.levels[lv] = D.levels[lv] || { fontSize: 45, text: [200, 200, 200, 255] };
  const locked = D.lock && lv === 1;
  const changed = () => { D.presetId = null; persist(); draw(); applySoon(); };
  const hex = (a) => '#' + (a || [0, 0, 0]).slice(0, 3).map((n) => Math.max(0, Math.min(255, +n || 0)).toString(16).padStart(2, '0')).join('');
  const fromHex = (v, alpha) => [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16), alpha];

  function colour(label, key, optional, disabled) {
    const on = h('input', { type: 'checkbox', checked: !!st[key], disabled: disabled || !optional, onchange: (e) => { if (e.target.checked) st[key] = st[key] || [255, 255, 255, 255]; else delete st[key]; changed(); } });
    const col = h('input', { type: 'color', value: hex(st[key] || [255, 255, 255]), disabled, 'aria-label': `${label} colour`, onchange: (e) => { st[key] = fromHex(e.target.value, 255); changed(); } });
    // quick swatches for fast picking
    const sw = ['#ffffff', '#000000', '#ff2a2a', '#ff9a1f', '#ffd426', '#3ddc6b', '#38d6f2', '#4f7dff', '#b062ff', '#ff79b8'].map((c) => h('button', { class: 'dz-sw', disabled, title: c, style: { background: c }, 'aria-label': `${label} ${c}`, onclick: () => { st[key] = fromHex(c, 255); changed(); } }));
    return h('div', { class: 'dz-row' + (disabled ? ' locked' : '') },
      h('label', { class: 'check' }, optional ? on : null, h('span', {}, label)),
      h('div', { class: 'stack', style: { gap: '6px' } }, h('div', { class: 'row', style: { gap: '8px' } }, col), h('div', { class: 'row', style: { gap: '4px' } }, sw)));
  }


  const cur = soundOf(st);
  const soundSel = h('select', { disabled: locked, 'aria-label': 'Drop sound', onchange: (e) => {
    delete st.customSound; delete st.customVolume; delete st.sound; delete st.keepSound; delete st.noSound;
    const v = e.target.value;
    if (v === 'none') st.noSound = true; // stays silent (the theme sounds don't fill it in)
    if (v.startsWith('game:')) st.sound = { id: +v.slice(5), volume: 300 };
    else if (v !== 'none') st.customSound = window.UI.soundPath(v);
    playSound(v);
    changed();
  } },
  h('option', { value: 'none', selected: cur === 'none' }, 'No sound'),
  h('optgroup', { label: 'PoE Helper tinks' }, (S.sounds || []).filter((x) => !x.user).map((x) => h('option', { value: x.id, selected: cur === x.id }, `${x.name}, ${x.note}`))),
  (S.sounds || []).some((x) => x.user) ? h('optgroup', { label: 'Your sounds' }, S.sounds.filter((x) => x.user).map((x) => h('option', { value: x.id, selected: cur === x.id }, x.name))) : null,
  h('optgroup', { label: 'Game sounds (heard in game only)' }, Array.from({ length: 16 }, (_, i) => h('option', { value: `game:${i + 1}`, selected: cur === `game:${i + 1}` }, `Game sound ${i + 1}`))));
  const vol = h('input', { type: 'range', min: 0, max: 300, value: st.sound?.volume ?? st.customVolume ?? 300, style: { width: '140px' }, 'aria-label': 'Volume', onchange: (e) => { if (st.sound) st.sound.volume = +e.target.value; else if (st.customSound) st.customVolume = +e.target.value; persist(); applySoon(); } });

  // a tier's own text size (Tier 1's too); Text size below still adds to it
  const sizeVal = h('b', { class: 'sz-val on' }, String(st.fontSize || 45));
  const size = h('input', { type: 'range', min: 18, max: 45, value: st.fontSize || 45, style: { width: '140px' }, 'aria-label': `${lvName(lv)} text size`,
    oninput: (e) => { sizeVal.textContent = e.target.value; }, onchange: (e) => { st.fontSize = +e.target.value; changed(); } });

  const beam = h('select', { disabled: locked, 'aria-label': 'Light beam', onchange: (e) => { if (e.target.value) st.beam = { color: e.target.value, temp: !!st.beam?.temp }; else delete st.beam; changed(); } },
    h('option', { value: '' }, 'No beam'), COLOURS.map((c) => h('option', { value: c, selected: st.beam?.color === c }, `${c} beam`)));
  const temp = h('input', { type: 'checkbox', checked: !!st.beam?.temp, disabled: locked || !st.beam, onchange: (e) => { if (st.beam) { st.beam.temp = e.target.checked; changed(); } } });
  const iconC = h('select', { disabled: locked, 'aria-label': 'Minimap icon colour', onchange: (e) => { if (e.target.value) st.icon = { size: st.icon?.size ?? 1, shape: st.icon?.shape || 'Circle', color: e.target.value }; else delete st.icon; changed(); } },
    h('option', { value: '' }, 'No minimap icon'), COLOURS.map((c) => h('option', { value: c, selected: st.icon?.color === c }, c)));
  const iconS = h('select', { disabled: locked || !st.icon, 'aria-label': 'Minimap icon shape', onchange: (e) => { st.icon.shape = e.target.value; changed(); } },
    SHAPES.map((x) => h('option', { value: x, selected: st.icon?.shape === x }, x === 'UpsideDownHouse' ? 'House' : x)));
  const iconZ = h('select', { disabled: locked || !st.icon, 'aria-label': 'Minimap icon size', onchange: (e) => { st.icon.size = +e.target.value; changed(); } },
    [[0, 'Large'], [1, 'Medium'], [2, 'Small']].map(([v, l]) => h('option', { value: v, selected: (st.icon?.size ?? 1) === v }, l)));

  return h('div', { class: 'panel dz-editor' },
    h('div', { class: 'row' },
      h('h2', { style: { margin: 0 } }, lvName(lv)), h('span', { class: 'small muted' }, LEVEL_NOTE[lv]),
      h('span', { class: 'spacer' }),
      null),
    locked ? h('p', { class: 'small muted' }, 'Tier 1 stays a white label with a white beam and a white star, and keeps FilterBlade\'s own sound. You can still change its text colour, or switch the lock off.') : null,
    h('div', { class: 'ground stage', style: { minHeight: '110px', padding: '22px' } },
      h('div', { class: 'row', style: { gap: '10px' } }, dropLabel(SAMPLE[lv], st, { rarity: 'Currency' }), soundButton(soundOf(st)))),
    h('div', { class: 'dz-row' }, h('span', {}, 'Size'), h('div', { class: 'row' }, size, sizeVal, h('span', { class: 'small faint' }, '45 is the game\'s biggest'))),
    colour('Text', 'text', false, false),
    colour('Border', 'border', true, locked),
    colour('Background', 'background', true, locked),
    h('div', { class: 'dz-row' + (locked ? ' locked' : '') }, h('span', {}, 'Sound'), h('div', { class: 'stack', style: { gap: '6px' } }, h('div', { class: 'row' }, soundSel, soundButton(cur !== 'none' && !cur.startsWith('game:') ? cur : null)),
      locked ? null : window.UI.soundDropZone((snd) => {
        S.sounds = [...(S.sounds || []).filter((x) => x.id !== snd.id), snd];
        delete st.sound; delete st.customVolume;
        st.customSound = window.UI.soundPath(snd.id);
        playSound(snd.id);
        changed();
      }))),
    h('div', { class: 'dz-row' }, h('span', {}, 'Volume'), h('div', { class: 'row' }, vol)),
    h('div', { class: 'dz-row' + (locked ? ' locked' : '') }, h('span', {}, 'Beam'), h('div', { class: 'row' }, beam, h('label', { class: 'check small' }, temp, 'Only when it drops'))),
    h('div', { class: 'dz-row' + (locked ? ' locked' : '') }, h('span', {}, 'Minimap'), h('div', { class: 'row' }, iconC, iconS, iconZ,
      h('span', { class: 'small faint' }, 'In the game the shape follows the kind of item: currency circle, gold cross, stacks hexagon, gear diamond, gems triangle, maps and fragments square, cards kite, uniques star, jewels pentagon.'))),
    h('div', { class: 'row', style: { marginTop: '6px' } },
      lv > 1 ? h('button', { class: 'quiet sm', onclick: () => { D.levels[lv] = clone(D.levels[lv - 1]); changed(); } }, `Copy Tier ${lv - 1}`) : null,
      h('span', { class: 'spacer' }),
      lv < 6 ? h('button', { class: 'sm', onclick: () => { D.level = lv + 1; draw(); } }, `Next: Tier ${lv + 1}`) : null));
}

// ---------------------------------------------------------------- apply
function applyBar() {
  const name = h('input', { placeholder: 'Name your design', style: { width: '200px' } });
  return h('section', { class: 'section' },
    h('div', { class: 'section-head' }, h('h2', {}, 'In your filter'), h('p', {}, !D.state.hasFilter
      ? 'Choose your filter on the Loot filter page first.'
      : 'A theme you pick, and every change you make here, restyles Tier 1 to Tier 6 in every category of your filter by itself. Special cases and catch-all tiers keep their look.')),
    h('div', { class: 'panel row' },
      D.state.canUndo ? h('button', { onclick: async () => { clearTimeout(D.applyTimer); await call('designer:undo'); toast('Put the previous looks back'); D.state = await call('designer:state'); draw(); } }, 'Undo last change') : null,
      h('span', { class: 'spacer' }),
      name,
      h('button', { onclick: async () => { const t = await call('designer:saveTheme', { name: name.value.trim() || 'My design', levels: D.levels }); D.presetId = t.id; toast(`Saved "${t.name}"`); D.state = await call('designer:state'); persist(); draw(); } }, 'Save as theme')));
}

window.renderDesigner = renderDesigner;
})();
