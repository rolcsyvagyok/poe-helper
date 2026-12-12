'use strict';
/* PoE2 campaign guide: what to do in the zone you are in (followed from Client.txt), in a small
   always-on-top window (hotkey) and the whole route on the Campaign page of the main window. */
(() => {
  const { h, mount, call, toast } = window.UI;
  const norm = (s) => String(s || '').trim().toLowerCase().replace(/^the\s+/, '');
  // a sign as well as a colour on each reward (colour-blind safe)
  const REWARD_SIGN = { gem: '◆', stat: '▲', perm: '▲', asc: '★', choice: '★' };
  const NOTE_LABEL = { tip: 'Tip', cue: 'Look for' };
  // compact: only what you must do or would miss; travel ("Enter X", "TP to town") is what "Next:" already says
  const travel = (s) => !s.rewards && !s.t.includes('→') && /^(TP|Enter|Travel|Take waypoint|Walk)\b/i.test(s.t);
  // optional steps only for a lasting reward (a gem, a stat, an ascendancy point), not for a charm or a chest
  const needed = (s) => !travel(s) && (!s.opt || (s.rewards || []).some((r) => r.kind !== 'optional'));

  const reward = (r) => h('span', { class: `camp-reward k-${r.kind}` }, `${REWARD_SIGN[r.kind] || '•'} ${r.t}`);
  const step = (s) => h('div', { class: 'camp-step' + (s.opt ? ' opt' : '') },
    h('span', { class: 'camp-mark', title: s.opt ? 'Optional' : null, 'aria-label': s.opt ? 'Optional' : null }, s.opt ? '◇' : '•'),
    h('span', {}, s.t, ' ', (s.rewards || []).map(reward)));
  const note = (n) => h('div', { class: `camp-note k-${n.kind}` }, h('b', {}, `${NOTE_LABEL[n.kind]}: `), n.t);
  const lvl = (z) => (z?.lvl ? ` · Lvl ${z.lvl}` : '');

  const followNote = (st) => (st.following ? null : h('div', { class: 'small faint camp-warn' },
    st.file ? 'Not following your zones: switch Settings → game to Path of Exile 2.' : 'Client.txt not found: set it in Settings → Campaign guide so the guide follows you.'));

  // your level against the area's: the badge (like the game's own experience rule) and a warning when it costs experience
  function levelInfo(st) {
    if (!st.charLvl || !st.areaLvl || !st.xp) return { badge: null, warn: null };
    const d = st.charLvl - st.areaLvl;
    const pct = Math.round(st.xp.share * 100);
    const full = pct >= 100;
    const text = d > 0 ? '+' + d : d < 0 ? '−' + -d : '±0';
    const tip = `You ${st.charLvl}, monsters ${st.areaLvl}. Full experience within ${st.xp.safe} levels either way. ${full ? 'You get full experience.' : `You get ${pct}% experience.`}`;
    return {
      badge: h('span', { class: 'cb-lv ' + (full ? 'ok' : 'bad'), title: tip, 'aria-label': tip }, full ? text : '⚠ ' + text),
      warn: full ? null : h('div', { class: 'cb-warn', role: 'status' }, '⚠ ', d < 0
        ? `Under-levelled by ${-d}: you lose ${100 - pct}% experience here. Level up first, or go back a zone.`
        : `Over-levelled by ${d}: you lose ${100 - pct}% experience here. Move on.`),
    };
  }

  /** The in-game panel: where you are, your level against the area's, what to do, the next zone. */
  function drawOverlay(root, st) {
    const z = st.zones[st.at];
    const next = st.zones[st.at + 1];
    const elsewhere = st.here && norm(st.here) !== norm(z.zone);
    const steps = st.compact ? z.steps.filter(needed) : z.steps;
    const lv = levelInfo(st);
    const btn = (label, title, onclick, extra = {}) => h('button', { class: 'sm quiet', title, 'aria-label': title, onclick, ...extra }, label);
    mount(root,
      // the title bar is the zone: folded, it is all there is (double-click it, or ▾ / ▸)
      h('div', { class: 'cb-title drag', ondblclick: () => call('campaign:fold', !st.folded) },
        h('button', { class: 'sm quiet nodrag cb-fold', title: st.folded ? 'Unfold' : 'Fold to this line', 'aria-label': st.folded ? 'Unfold the guide' : 'Fold the guide', 'aria-expanded': String(!st.folded), onclick: () => call('campaign:fold', !st.folded) }, st.folded ? '▸' : '▾'),
        h('b', { class: 'cb-zone', title: z.zone }, z.zone), lv.badge,
        h('div', { class: 'cb-ctrl nodrag' },
          btn('‹', 'Back one zone', () => call('campaign:goto', st.at - 1), { disabled: st.at <= 0 }),
          btn('›', 'On one zone', () => call('campaign:goto', st.at + 1), { disabled: !next }),
          btn(st.compact ? '☰' : '–', st.compact ? 'Show every step, tips and visual cues' : 'Only what you need', () => call('campaign:compact', !st.compact), { 'aria-pressed': String(!st.compact) }),
          h('input', { class: 'lab-op', type: 'range', min: 30, max: 100, value: Math.round(st.opacity * 100), title: 'See-through', 'aria-label': 'Opacity', oninput: (e) => call('campaign:opacity', e.target.value / 100) }),
          btn('✕', 'Hide (Esc)', () => call('campaign:hide')))),
      st.folded ? null : h('div', { class: 'cb-body' },
        h('div', { class: 'small muted' }, [`Act ${z.act}`, st.areaLvl ? `Monster level ${st.areaLvl}` : z.lvl ? `Lvl ${z.lvl}` : null].filter(Boolean).join(' · ')),
        elsewhere ? h('div', { class: 'small muted' }, `In ${st.here} · then:`) : null,
        h('div', { class: 'cb-steps' }, steps.length ? steps.map(step) : h('span', { class: 'small muted' }, 'Nothing to do here: go on.')),
        st.compact || !z.notes.length ? null : h('div', { class: 'cb-notes' }, z.notes.map(note)),
        h('div', { class: 'cb-next small muted' }, next ? ['Next: ', h('b', {}, next.zone)] : 'End of the guide')),
      st.folded ? null : followNote(st));
    requestAnimationFrame(() => call('campaign:fit', Math.ceil(root.scrollHeight)).catch(() => {}));
  }

  /** The separate warning window: only there while the area costs you experience. */
  function drawXp(root, st) {
    const lv = levelInfo(st);
    mount(root, h('div', { class: 'xp-panel drag' },
      lv.warn || h('div', { class: 'small muted' }, 'Full experience here.'),
      h('button', { class: 'sm quiet nodrag', title: 'Hide until your level or the area changes', 'aria-label': 'Hide', onclick: () => call('campaign:xpHide') }, '✕')));
    requestAnimationFrame(() => call('campaign:xpFit', Math.ceil(root.scrollHeight)).catch(() => {}));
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
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') call(new URLSearchParams(location.search).get('view') === 'xp' ? 'campaign:xpHide' : 'campaign:hide'); });
    call('state:get').then((r) => window.UI.applyTheme(r.settings.uiTheme)).catch(() => {});
    const draw = new URLSearchParams(location.search).get('view') === 'xp' ? drawXp : drawOverlay;
    call('campaign:get').then((st) => {
      draw(root, st);
      window.poe.on('campaign:changed', (w) => draw(root, Object.assign(st, w)));
    });
  }
})();
