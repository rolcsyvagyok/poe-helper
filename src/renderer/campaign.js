'use strict';
/* PoE2 campaign guide: what to do in the zone you are in (followed from Client.txt), in a small
   always-on-top window (hotkey) and the whole route on the Campaign page of the main window. */
(() => {
  const { h, mount, call, toast } = window.UI;
  const norm = (s) => String(s || '').trim().toLowerCase().replace(/^the\s+/, '');
  // a sign as well as a colour on each reward (colour-blind safe)
  const REWARD_SIGN = { gem: '◆', stat: '▲', perm: '▲', asc: '★', choice: '★' };
  const NOTE_LABEL = { tip: 'Tip', warn: '⚠ Careful', cue: 'Look for' };

  const reward = (r) => h('span', { class: `camp-reward k-${r.kind}` }, `${REWARD_SIGN[r.kind] || '•'} ${r.t}`);
  const step = (s) => h('div', { class: 'camp-step' + (s.opt ? ' opt' : '') },
    h('span', { class: 'camp-mark', title: s.opt ? 'Optional' : null, 'aria-label': s.opt ? 'Optional' : null }, s.opt ? '◇' : '•'),
    h('span', {}, s.t, ' ', (s.rewards || []).map(reward)));
  const note = (n) => h('div', { class: `camp-note k-${n.kind}` }, h('b', {}, `${NOTE_LABEL[n.kind]}: `), n.t);
  const lvl = (z) => (z?.lvl ? ` · Lvl ${z.lvl}` : '');

  const followNote = (st) => (st.following ? null : h('div', { class: 'small faint camp-warn' },
    st.file ? 'Not following your zones: switch Settings → game to Path of Exile 2.' : 'Client.txt not found: set it in Settings → Campaign guide so the guide follows you.'));

  /** The in-game window: this zone's steps, then the next zone. */
  function drawOverlay(root, st) {
    const z = st.zones[st.at];
    const next = st.zones[st.at + 1];
    const elsewhere = st.here && norm(st.here) !== norm(z.zone);
    mount(root,
      h('div', { class: 'lab-head drag' },
        h('b', {}, `Act ${z.act} · ${z.zone}`), h('span', { class: 'small muted' }, lvl(z).replace(' · ', '')),
        h('span', { class: 'spacer' }),
        h('button', { class: 'sm quiet nodrag', title: 'Back one zone', 'aria-label': 'Back one zone', disabled: st.at <= 0, onclick: () => call('campaign:goto', st.at - 1) }, '‹'),
        h('button', { class: 'sm quiet nodrag', title: 'On one zone', 'aria-label': 'On one zone', disabled: !next, onclick: () => call('campaign:goto', st.at + 1) }, '›'),
        h('input', { class: 'nodrag lab-op', type: 'range', min: 30, max: 100, value: Math.round(st.opacity * 100), title: 'See-through', 'aria-label': 'Opacity', oninput: (e) => call('campaign:opacity', e.target.value / 100) }),
        h('button', { class: 'sm quiet nodrag', title: 'Hide (Esc)', 'aria-label': 'Hide', onclick: () => call('campaign:hide') }, '✕')),
      h('div', { class: 'camp-body' },
        elsewhere ? h('div', { class: 'small muted' }, `You're in ${st.here}. When you go back:`) : null,
        z.steps.map(step),
        z.notes.map(note),
        h('div', { class: 'small muted camp-next' }, next ? `Next: ${next.zone}${lvl(next)}` : 'End of the guide'),
        followNote(st)));
  }

  /** The Campaign page: every act; zones you passed are greyed, click a zone to move there. */
  function drawPage(root, st, s) {
    const hk = window.Hotkey ? window.Hotkey.label(s.hotkeyCampaign) : s.hotkeyCampaign;
    const acts = [...new Set(st.zones.map((z) => z.act))];
    mount(root,
      window.pageHead('Campaign', 'What to do in each zone, with the rewards worth getting. It follows the zones you enter (from Client.txt) and shows the zone you are in over the game.',
        h('span', { class: 'small muted' }, s.hotkeyCampaign ? `In game: press ${hk}` : 'Set a hotkey in Settings to show it in game'),
        h('button', { class: 'primary sm', onclick: () => call('campaign:show') }, 'Show in game overlay'),
        h('button', { class: 'sm quiet', onclick: async () => { await call('campaign:reset'); toast('Back to the start of Act 1'); } }, 'Start over')),
      followNote(st),
      h('p', { class: 'small faint' }, '◇ optional · ◆ gem · ▲ permanent bonus. Click a zone if the guide is in the wrong place.'),
      acts.map((a) => h('section', { class: 'panel camp-act' },
        h('h2', {}, `Act ${a}`),
        st.zones.map((z, i) => (z.act !== a ? null : h('div', { class: 'camp-zone' + (i === st.at ? ' here' : i < st.at ? ' past' : '') },
          h('button', { class: 'quiet camp-zone-name', title: 'Move the guide here', onclick: () => call('campaign:goto', i) },
            i === st.at ? '▶ ' : i < st.at ? '✓ ' : '', z.zone, h('span', { class: 'small faint' }, z.town ? ' · town' : lvl(z))),
          h('div', { class: 'camp-steps' }, z.steps.map(step), z.notes.map(note))))))),
      h('p', { class: 'small faint' }, `Route: ${st.source}. Written for Acts 1–4 before the 1.0 release; Acts 5 and 6 come when the guide adds them.`));
  }

  let off = null;
  async function renderCampaignPage() {
    const page = document.getElementById('page-campaign');
    const [st, s] = await Promise.all([call('campaign:get'), call('state:get').then((r) => r.settings)]);
    drawPage(page, st, s);
    page.querySelector('.camp-zone.here')?.scrollIntoView({ block: 'center' });
    off?.();
    off = window.poe.on('campaign:changed', (w) => { Object.assign(st, w); if (page.classList.contains('active')) window.UI.keepScroll(() => drawPage(page, st, s)); });
  }

  window.CampaignView = { renderCampaignPage };
  if (document.body.classList.contains('campwin')) {
    const root = document.getElementById('camp');
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') call('campaign:hide'); });
    call('state:get').then((r) => window.UI.applyTheme(r.settings.uiTheme)).catch(() => {});
    call('campaign:get').then((st) => {
      drawOverlay(root, st);
      window.poe.on('campaign:changed', (w) => drawOverlay(root, Object.assign(st, w)));
    });
  }
})();
