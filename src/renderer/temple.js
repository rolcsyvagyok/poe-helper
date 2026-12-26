'use strict';
/* PoE2 Temple builder page: your temple's console, and where each card goes for the goal you picked.
   The rules and layouts are in temple-plan.js. */
(() => {
  const { h, mount, call, toast } = window.UI;
  const T = window.TemplePlan;
  const GOALS = {
    best: {
      name: 'Best for my temple', title: 'The most loot from the temple and cards you have',
      steps: [
        'Open the Temple Console in game and the app reads your temple and cards. By hand: pick a room, click its tile.',
        'The numbers, here and on the console, show where to place your cards, in order.',
        'Place them in game. The board follows while the console is open.',
        'After the run, open the console again: the rooms the temple took are gone here too.',
        "Leave the Architect and Atziri alone while you build: beating either costs far more rooms.",
      ],
      note: "It weighs what each room gives at its tier: item rarity, monster packs and rare monsters count most, that part is this app's own judgement. Medallions, sacrifices and tier 4 aren't counted.",
      src: [["poe2wiki: Atziri's Temple (room rules)", "https://www.poe2wiki.net/wiki/Atziri's_Temple"], ['poe2db: room tiers', 'https://poe2db.tw/us/Atziris_Temple']],
    },
    rush: {
      name: 'Atziri rush', title: 'The shortest way to the Architect, then to Atziri',
      steps: [
        'Path to the Architect. Closing the temple takes about 1 room in 10, but only loose ones: dead ends and rooms in a loop. So leftover rooms go on the end of your road and as separate dead ends, never touching the road twice.',
        'Defeat him (temple level 75 or higher) and place the Royal Access Chamber (key room). His console only offers a few tiles: take the one that needs the fewest cards to reach your road, not the one nearest Atziri.',
        'Path to Atziri, and connect the key room last: the run that reaches it uses it up.',
        'In that run, finish the key room first, then kill Atziri.',
        'Open the console again to see where the Architect moved, and start again.',
      ],
      src: [["poe2wiki: Atziri's Temple (destabilisation)", "https://www.poe2wiki.net/wiki/Atziri's_Temple#Destabilisation"], ['sulozor: temple mechanics', 'https://sulozor.github.io/#/mechanics'], ['Masterer Mitch: My Atziri Temple Boss Rush Strategy (28 Oct 2026, patch 0.5)', 'https://www.youtube.com/watch?v=t2y0eWFI9z0']],
    },
    juice: {
      name: 'Juice the temple', title: 'A long chain of rooms: rare monsters and chests worth more',
      steps: [
        'Kill Atziri once this league before you start (use Atziri rush). It takes about 24 hours to finish, so start early.',
        'Build the dashed road, then defeat the Architect until he is on F4.',
        'Place smithies and golem works along the edge. The temple takes the road beside them bit by bit; that is what you want. A Sacrifice card can remove a road\'s last tile too.',
        'Fill the inside where the road was. Room medallions help most at the corners.',
        'Every run, put spare cards left of the entrance as bait. Collect 6 medallions, then leave: loot only comes once it is done.',
        'Watch the video before the last rooms: finishing is the hard part.',
      ],
      src: [["Fubgun: The Snake Temple is back (25 Dec 2026, patch 1.0), RsFearless's layout", 'https://www.youtube.com/watch?v=8alzbHmejF0'],
        ['Fubgun: written guide', 'https://docs.google.com/document/d/e/2PACX-1vTYeJK9R82UbHkMOjNj_J5xdP4KfgzohI6MuC17fPCozKKtuyn4h8_uGTCot9XhCgxoQ6qQV9I3tSg6/pub']],
    },
  };
  const STEP = 100 / 18; // half a tile, in % of the board: 9 + 9 half tiles across
  let card = 'path'; // the picked card, or 'remove'
  const saved = () => ({ goal: 'best', tiles: {}, hand: [], medals: [], ...(S.settings.temple2 || {}) });
  // the last hand worked out: a big one takes up to half a second, and picking a card draws the page again
  let worked = { id: '', out: null };
  function handPlan(goal, tiles, hand) {
    const id = JSON.stringify([goal, tiles, hand, saved().medals]);
    if (worked.id !== id) worked = { id, out: T.planAll(goal, tiles, hand, saved().medals) };
    return worked.out;
  }

  async function save(patch) {
    S.settings.temple2 = { ...saved(), ...patch };
    window.UI.keepScroll(draw);
    try { await call('settings:set', { temple2: S.settings.temple2 }); } catch (e) { toast(e.message, true); }
  }

  function put(tile, kind) {
    const tiles = { ...saved().tiles };
    // a temple has one of each of these
    if (['architect', 'key'].includes(kind)) for (const t of Object.keys(tiles)) if (tiles[t] === kind) delete tiles[t];
    if (kind === 'remove') delete tiles[tile]; else tiles[tile] = kind;
    save({ tiles });
  }

  function draw() {
    const page = document.getElementById('page-temple');
    const { goal, tiles, hand } = saved();
    const g = GOALS[goal];
    if (goal !== 'rush' && card === 'key') card = 'path';
    const p = T.plan(goal, tiles);
    const on = T.reached(tiles);
    const dealt = hand.length ? handPlan(goal, tiles, hand) : null;
    const medals = dealt ? dealt.medals.map((x, i) => [saved().medals[i], x]).filter(([, x]) => x) : [];
    const without = (kinds) => { const x = [...hand]; for (const k of kinds) if (x.includes(k)) x.splice(x.indexOf(k), 1); return x; };
    const place = (steps) => save({ tiles: { ...tiles, ...Object.fromEntries(steps.map((x) => [x.tile, x.kind])) }, hand: without(steps.map((x) => x.kind)) });
    const s = card === 'remove' ? { spots: [], why: 'Click the tiles the temple took.' } : T.suggest(goal, tiles, card);
    const kinds = Object.keys(T.ROOMS).filter((k) => k !== 'unknown' && (k !== 'key' || goal === 'rush'));

    const tile = (t) => {
      const [c, r] = T.xy(t);
      const kind = tiles[t];
      // a dealt hand: its cards numbered in order; else the three best tiles for the picked card
      const step = dealt?.steps.find((x) => x.tile === t);
      const rank = dealt ? dealt.steps.indexOf(step) + 1 : s.spots.indexOf(t) + 1;
      const ghost = (step && T.base(step.kind)) || p.ghosts[t];
      const off = kind && !['architect', 'key', 'reward'].includes(kind) && !on.has(t);
      const says = kind ? T.ROOMS[T.base(kind)][0] + (off ? ', not connected to the entrance' : '') : ghost ? `empty, planned: ${T.ROOMS[ghost][0]}` : 'empty';
      return h('button', {
        class: ['tp-tile', kind && 'full', kind && `k-${T.base(kind)}`, off && 'off', !kind && ghost && 'ghost', rank && 'spot', (step || rank === 1) && 'best'].filter(Boolean).join(' '),
        style: { left: `${(c - r + 8) * STEP}%`, top: `${(c + r) * STEP}%` }, 'data-tile': t,
        title: `${t}: ${says}`, 'aria-label': `${t}: ${says}${step ? `, place card ${rank} here` : rank ? `, choice ${rank} for this card` : ''}`,
        onclick: () => (step ? place([step]) : put(t, card)), oncontextmenu: (e) => { e.preventDefault(); put(t, 'remove'); },
      }, rank ? h('b', { class: 'tp-rank' }, rank === 1 && !dealt ? '★' : rank) : null,
      h('span', {}, kind ? T.ROOMS[T.base(kind)][0] : ghost ? T.ROOMS[ghost][0] : t));
    };
    const pick = (k, name, sub) => h('div', { class: 'tp-pick' }, h('button', { class: 'tp-card' + (card === k ? ' on' : ''), 'aria-pressed': String(card === k), onclick: () => { card = k; window.UI.keepScroll(draw); } }, h('b', {}, name), sub && sub !== name ? h('span', { class: 'small muted' }, sub) : null),
    ['architect', 'reward', 'remove'].includes(k) ? null : h('button', { class: 'sm quiet tp-add', title: `I was dealt this card: ${name}`, 'aria-label': `Add ${name} to the cards you were dealt`, disabled: hand.length >= 12, onclick: () => save({ hand: [...hand, k] }) }, '+'));
    const row = (k, n, text) => h('li', {}, h('b', { class: 'tp-n' }, n), h('span', {}, h('b', {}, T.ROOMS[T.base(k)][0]), text), h('button', { class: 'sm quiet', title: 'Take this card off the list', 'aria-label': `Take ${T.ROOMS[T.base(k)][0]} off the list`, onclick: () => save({ hand: without([k]) }) }, '✕'));

    const focus = document.activeElement?.dataset?.tile;
    mount(page,
      window.pageHead('Temple builder', 'Pick a goal, then open the Temple Console in game: numbers on it show where each card goes, in order. The app reads your temple and cards from the screen; you can also set them here by hand.',
        h('div', { class: 'rx-seg', role: 'radiogroup', 'aria-label': 'Goal' }, Object.entries(GOALS).map(([id, x]) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(goal === id), class: goal === id ? 'on' : '', title: x.title, onclick: () => save({ goal: id }) }, x.name))),
        h('button', { class: 'sm quiet', disabled: !Object.keys(tiles).length, onclick: () => { if (confirm('Remove every room from this page? Your temple in game stays as it is.')) save({ tiles: {}, hand: [] }); } }, 'Clear')),
      h('label', { class: 'row tp-over' }, h('input', { type: 'checkbox', checked: saved().overlay !== false, onchange: (e) => save({ overlay: e.target.checked }) }),
        h('span', {}, 'Show it over the game while the Temple Console is open')),
      h('div', { class: 'panel tp-now', role: 'status' }, h('b', {}, 'Now: '), p.now, goal === 'best' && !dealt ? ' Add the cards you were dealt to see where they go.' : null,
        Object.values(tiles).includes('unknown') ? ' Rooms marked ? could not be recognised: pick the room on the left, then click its tile.' : null),
      dealt ? h('div', { class: 'panel tp-hand' },
        h('div', { class: 'row' }, h('h2', {}, `Your cards (${hand.length})`), h('span', { class: 'spacer' }),
          h('button', { class: 'sm primary', disabled: !dealt.steps.length, onclick: () => place(dealt.steps) }, 'I placed them'),
          h('button', { class: 'sm quiet', onclick: () => save({ hand: [] }) }, 'Clear cards')),
        h('ol', {}, dealt.steps.map((x, i) => row(x.kind, i + 1, ` on ${x.tile}. ${x.why}`)),
          dealt.left.map((k) => row(k, '–', ': no good tile, leave it unplaced.'))),
        medals.length ? h('p', { class: 'small' }, h('b', {}, 'Medallions: '), medals.map(([m, x], i) => [i ? ' ' : '', `${T.MEDALS[m]?.[0] || T.ROOMS[m.slice(5)][0]} ${x.tile ? `${x.tag === 'LOCK' ? 'on' : 'for'} ${x.tile}` : x.tag === 'USE' ? 'use now' : 'save'}: ${x.why}`])) : null,
        dealt.guard ? h('p', { class: 'small' }, dealt.guard) : null) : null,
      h('div', { class: 'tp-cols' },
        h('div', { class: 'panel tp-side' }, h('h2', {}, 'Rooms'),
          h('p', { class: 'small muted' }, 'Click a room, then its tile. Press + for a card you were dealt.'),
          h('div', { class: 'tp-cards' }, kinds.map((k) => pick(k, ...T.ROOMS[k])), pick('remove', '✕ Remove', 'Rooms you lost')),
          dealt ? null : h('p', { class: 'small', role: 'status' }, card !== 'remove' && card !== 'architect' && card !== 'reward' && !s.spots.length ? "No good tile for this card: leave it unplaced." : s.why),
          card === 'path' || hand.some((k) => T.base(k) === 'path') ? h('p', { class: 'small faint' }, 'A path card can\'t be turned: one of its exits has to meet an opening of a path already placed. The side of a straight path takes rooms only.') : null),
        h('div', { class: 'panel tp-boardwrap' }, h('div', { class: 'tp-board' },
          h('div', { class: 'tp-tile tp-atziri', style: { left: `${13 * STEP}%`, top: `${3 * STEP}%` } }, h('span', {}, 'Atziri')),
          h('div', { class: 'tp-tile start', style: { left: `${3 * STEP}%`, top: `${13 * STEP}%` } }, h('span', {}, 'Entrance')),
          T.TILES.map(tile)))),
      h('div', { class: 'panel tp-steps' }, h('h2', {}, g.name), h('ol', {}, g.steps.map((x) => h('li', {}, x))), g.note ? h('p', { class: 'small muted' }, g.note) : null,
        h('p', { class: 'small muted' }, 'Source: ', g.src.map(([name, url], i) => [i ? ' · ' : '', h('a', { href: url, target: '_blank', rel: 'noopener' }, name)])),
        h('p', { class: 'small faint' }, 'Checked 26 Dec 2026. The game has the last word: it only lets you place a card on a green tile.')));
    if (focus) page.querySelector(`[data-tile="${focus}"]`)?.focus({ preventScroll: true });
  }

  // the app read the open console: this page follows it
  window.poe?.on?.('temple2:read', (t) => { S.settings.temple2 = t; if (document.getElementById('page-temple')?.childElementCount) window.UI.keepScroll(draw); });
  window.TempleView = { render: async () => draw() };
})();
