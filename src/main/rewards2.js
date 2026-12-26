'use strict';
/* PoE2 Expedition price check: finds the Runeshape Combinations and Island Rumours panels (or reads an area you
   marked) with Windows' own OCR about once a second while Path of Exile 2 is in front, and shows next to them
   reward prices (poe.ninja) and Island Rumour ratings (the community sheet). Also the Currency Exchange: a small card
   with the Divine / Exalted / Chaos rates above its title. */
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { BrowserWindow, screen } = require('electron');
const R = require('../core/poe2/rewards');
const foreground = require('./foreground');
const { onMouse } = require('./keys');

const RUMOUR_CSV = 'https://docs.google.com/spreadsheets/d/16YU8mSS7TdLPdmOunVjiPn_NrKVGfcnMkuMQDy8jgZA/export?format=csv&gid=0';
const TICK = 1000; // a panel is up: read it again every second
const LOOK = 300; // no panel up: look for one this often (a quick read of where it was last time)
const PRELOAD = path.join(__dirname, '..', 'preload.js');

function createRewards2({ services, log = () => {} }) {
  // all on unless switched off in Settings
  const KINDS = ['prices', 'rumours', 'exchange'];
  const conf = () => ({ prices: true, rumours: true, exchange: true, ...(services.settings.get('rewards2') || {}) });
  const on = () => services.settings.get('game') === 'poe2' && process.platform === 'win32' && KINDS.some((k) => conf()[k]);
  const titleOf = (lines, k) => R.findTitle(lines, R.TITLES[k], { strict: !!R.STRICT[k] });

  // ---------- OCR: PowerShell processes, one request at a time each ----------
  // two lanes: 'quick' for the panels and their title strips, 'search' for the whole game window (about half a
  // second), so a quick check never waits behind a search
  const lanes = {};
  function ocrProc(lane = 'quick') {
    const L = lanes[lane] || (lanes[lane] = { ps: null, buf: '', waiting: [] });
    if (L.ps) return L;
    // read through Node (works inside the app's asar), handed to PowerShell as an encoded command
    const script = fs.readFileSync(path.join(__dirname, 'ocr.ps1'), 'utf8');
    const ps = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', Buffer.from(script, 'utf16le').toString('base64')], { windowsHide: true });
    L.ps = ps;
    ps.stdout.setEncoding('utf8');
    ps.stdout.on('data', (d) => {
      L.buf += d;
      let i;
      while ((i = L.buf.indexOf('\n')) >= 0) {
        const line = L.buf.slice(0, i).trim(); L.buf = L.buf.slice(i + 1);
        if (!line) continue;
        // an answer that can't be read still answers its request, so the queue stays in step
        let j; try { j = JSON.parse(line); } catch { j = { lines: [] }; }
        if (j.ready) continue;
        if (j.error) logOnce('ocr', 'rewards2 ocr error', j.error);
        L.waiting.shift()?.(j);
      }
    });
    ps.stderr.on('data', (d) => log('rewards2 ocr', String(d).slice(0, 300)));
    ps.on('exit', () => { if (L.ps === ps) { L.ps = null; L.buf = ''; } while (L.waiting.length) L.waiting.shift()({ error: 'OCR stopped' }); });
    return L;
  }
  // the same message at most once a minute (a panel is read every second)
  const logged = new Map();
  function logOnce(key, ...args) { if (Date.now() - (logged.get(key) || 0) > 60000) { logged.set(key, Date.now()); log(...args); } }
  function ocr(area, lane = 'quick') {
    return new Promise((resolve) => {
      const L = ocrProc(lane); const p = L.ps;
      const t = setTimeout(() => { log('rewards2 ocr', 'timed out'); p.kill(); }, 15000);
      // an error answers with no lines, and says so on the list (lines.error)
      L.waiting.push((j) => { clearTimeout(t); const out = j.lines || []; if (j.error) out.error = j.error; resolve(out); });
      p.stdin.write(`${JSON.stringify({ x: area.x, y: area.y, w: area.w, h: area.h, scale: area.scale || (area.h < 120 ? 3 : 2), words: !!area.words, invert: !!area.invert })}\n`);
    });
  }
  const killOcr = () => { for (const L of Object.values(lanes)) L.ps?.kill(); };

  // ---------- data ----------
  // poe.ninja's lists are saved on disk and asked for again at most once an hour, in the background: a panel is
  // always priced from what is saved, so it never waits on poe.ninja (only the very first time, with nothing saved).
  const HOUR = 60 * 60 * 1000;
  let table = null; let checkedAt = 0; let divineEx = null; let icons = {}; let images = new Map(); let loading = null; let tableLeague = null; let leagueNow = null; let leagueAt = 0;
  function build(lists, league) {
    const t = R.priceTable(lists);
    for (const [k, v] of gemFound) if (v.ex != null) t.set(k, v.ex);
    table = t; icons = R.currencyIcons(lists); images = R.imageTable(lists); tableLeague = league;
    const d = services.poe2.ninja2.divineFrom(lists[R.REWARD_LISTS.indexOf('Currency')]);
    if (d) divineEx = d;
  }
  // straight from disk, however old: shown at once, while newer lists load
  async function fromSaved() {
    const league = await services.poe2.getLeague();
    const saved = R.REWARD_LISTS.map((t) => services.poe2.ninja2.savedExchange(league, t));
    if (!saved.some(Boolean)) return;
    build(saved.map((x) => x?.data || null), league);
    // the oldest list sets when to ask again (a list never saved: now)
    checkedAt = Math.min(...saved.map((x) => x?.savedAt || 0));
  }
  function loadPrices() {
    loading = loading || (async () => {
      const league = await services.poe2.getLeague();
      // lists saved within the hour come from disk; only older ones are asked of poe.ninja
      const lists = await Promise.all(R.REWARD_LISTS.map((t) => services.poe2.ninja2.exchange(league, t).catch((e) => { log('rewards2 prices', t, e.message); return null; })));
      build(lists, league); checkedAt = Date.now();
      return table;
    })().finally(() => { loading = null; });
    return loading;
  }
  async function prices() {
    // another league picked in Settings (or a new league started): that league's prices, at once. With prices up,
    // the league is checked in the background (at most every 5 seconds), so a slow league list never holds a panel up.
    if (table) {
      if (Date.now() - leagueAt > 5000) { leagueAt = Date.now(); services.poe2.getLeague().then((l) => { leagueNow = l; }).catch(() => {}); }
      if (leagueNow && leagueNow !== tableLeague) { table = null; divineEx = null; gemFound.clear(); gemAsked.clear(); }
    }
    if (!table) await fromSaved().catch((e) => log('rewards2 saved prices', e.message));
    if (!table) return loadPrices();
    if (Date.now() - checkedAt >= HOUR) loadPrices().catch((e) => log('rewards2 prices', e.message));
    return table;
  }
  // "Skill Level 20: X", "Skill: X" and "Support: X" rows: the X gem, searched on the trade site. A price found is
  // saved and shown at once from then on (for 3 days); after 6 hours it is searched again in the background, and the
  // old price stays up meanwhile. Only a gem never searched shows "…" until its price is in.
  // One search at a time, and only when the trade site has room now: queued in the app's one GGG queue they held up
  // your own price checks for minutes. The overlay is read again when a price comes in.
  const GEM_FRESH = 6 * HOUR; const GEM_KEEP = 3 * 24 * HOUR;
  const gemAsked = new Map(); // key -> when asked
  const gemWaiting = []; const gemPending = new Set(); const gemLooking = new Set(); // looking: its name or saved price
  let gemBusy = false; let gemTimer = null;
  function gemPump() {
    if (gemBusy || gemTimer || !gemWaiting.length) return;
    const lim = services.ggg2.limiter;
    const wait = Math.max(lim.waitTime('trade-search'), lim.waitTime('trade-fetch'));
    if (wait > 0) { gemTimer = setTimeout(() => { gemTimer = null; gemPump(); }, wait + 200); return; }
    const { key, type, level } = gemWaiting.shift();
    gemBusy = true;
    services.poe2.gemPrice(type, level).then((ex) => {
      gemFound.set(key, { ex, at: Date.now() });
      if (ex != null) table?.set(key, ex);
    }).catch((e) => { log('rewards2 gem', type, e.message); gemAsked.set(key, Date.now() - 4 * 60 * 1000); }) // tried again in a minute
      .finally(() => { gemBusy = false; gemPending.delete(key); setTimeout(tick, 0); gemPump(); });
  }
  let gemNameList = null;
  const gemNameLoad = () => services.poe2.gemNames().then((n) => { if (n?.length) gemNameList = n; return n || []; }).catch(() => []);
  async function gemPrices(lines) {
    const t = await prices();
    for (const l of lines) {
      const g = R.runeGem(l.text);
      const key = g?.key;
      if (!g || gemPending.has(key)) continue;
      // a lineage gem is on poe.ninja's saved list: no trade search
      if (t.has(g.type)) { t.set(key, t.get(g.type)); continue; }
      const known = gemFound.get(key);
      if (known && Date.now() - known.at < GEM_FRESH) continue;
      if (Date.now() - (gemAsked.get(key) || 0) < 5 * 60 * 1000) continue;
      gemAsked.set(key, Date.now()); gemLooking.add(key);
      const names = gemNameList || (await gemNameLoad());
      // OCR slips: the trade site's own gem name, closest by letters
      const type = names.find((n) => R.norm(n) === g.type) || names.find((n) => R.norm(n) === R.closest(g.type, names.map(R.norm), 0.8));
      if (!type) { log('rewards2 gem not on trade', g.type); gemLooking.delete(key); continue; }
      const had = await services.poe2.gemSaved(type, g.level).catch(() => null);
      gemLooking.delete(key);
      if (had && Date.now() - had.at < GEM_KEEP) {
        gemFound.set(key, had);
        if (had.ex != null) t.set(key, had.ex);
        if (Date.now() - had.at < GEM_FRESH) continue;
      }
      // never searched, or older than 6 hours: searched in the background
      gemPending.add(key); gemWaiting.push({ key, type, level: g.level });
    }
    gemPump();
  }
  const gemFound = new Map();
  let rumours = null;
  async function rumourList() {
    if (rumours) return rumours;
    const c = services.cache;
    if (!c.isFresh('rumours2', 24 * 60 * 60 * 1000)) {
      try {
        const r = await fetch(RUMOUR_CSV, { redirect: 'follow' });
        const list = r.ok ? R.parseRumourCsv(await r.text()) : [];
        if (list.length) c.set('rumours2', list);
      } catch (e) { log('rewards2 rumours', e.message); }
    }
    rumours = R.withGuide(c.get('rumours2')?.data || []);
    return rumours;
  }

  // ---------- the overlay: click-through, over the whole screen the game is on ----------
  let win = null;
  function overlay(display) {
    if (!win || win.isDestroyed()) {
      win = new BrowserWindow({
        ...display.bounds, frame: false, transparent: true, resizable: false, focusable: false, skipTaskbar: true, alwaysOnTop: true, show: false, hasShadow: false,
        title: 'PoE Helper rewards', webPreferences: { preload: PRELOAD, contextIsolation: true, nodeIntegration: false, sandbox: true },
      });
      win.setAlwaysOnTop(true, 'screen-saver');
      win.setIgnoreMouseEvents(true);
      win.loadFile(path.join(__dirname, '..', 'renderer', 'rewards2.html'));
    } else if (JSON.stringify(win.getBounds()) !== JSON.stringify(display.bounds)) win.setBounds(display.bounds);
    return win;
  }
  function send(payload) {
    const any = payload.blocks.some((b) => b.rows.length || b.card);
    if (!any) { if (win && !win.isDestroyed() && win.isVisible()) win.hide(); return; }
    const w = overlay(payload.display);
    const go = () => { w.webContents.send('rewards2:show', { blocks: payload.blocks, icons }); if (!w.isVisible()) w.showInactive(); };
    if (w.webContents.isLoading()) w.webContents.once('did-finish-load', go); else go();
  }
  // a row's place on the overlay: next to the area's right edge, at the row's height, as tall as a row
  // (physical px -> the window's DIP). The best row also gets a frame round it in the list.
  // lines: every line read in the list (priced or not), for the height of a row
  function place(area, display, rows, left = area.x, lines = rows) {
    const k = display.scaleFactor || 1;
    const size = R.rowPitch(lines) / k;
    const dip = (x, y) => { const p = screen.screenToDipPoint({ x, y }); return { x: p.x - display.bounds.x, y: p.y - display.bounds.y }; };
    return rows.map((r) => {
      const p = dip(area.x + area.w + 6, area.y + r.y + (r.h || 0) / 2);
      const l = dip(left, area.y + r.y + (r.h || 0) / 2);
      // the best row: a line under its reward text
      const f = dip(area.x + (r.x || 0), area.y + r.y + (r.h || 0) + 3);
      const fr = dip(area.x + (r.x || 0) + (r.w || 0), 0);
      return { left: p.x, leftEdge: l.x, top: p.y, size, frame: r.best ? { left: f.x, top: f.y, width: fr.x - f.x } : null, label: r.label, grade: r.grade, rest: r.rest, note: r.note, best: !!r.best, tier: r.tier || '', trade: !!r.trade, unsure: r.label === '?', waiting: r.label === '…' };
    });
  }

  // ---------- the loop ----------
  let timer = null; let busy = false; let again = false; let unMouse = null;
  // panels found by their title: { prices, rumours } -> the box round the title and the list under it
  const found = {}; let lastSearch = 0;
  // where each panel was last found (game window pixels, per window size), kept in settings: { prices, rumours }
  const spots = { ...(conf().spots || {}) };
  function keepSpot(k, spot) {
    if (JSON.stringify(spots[k]) === JSON.stringify(spot)) return;
    spots[k] = spot;
    services.settings.set('rewards2', { ...(services.settings.get('rewards2') || {}), spots: { ...spots } });
  }
  // runs beside the quick checks (its own OCR process); when it finds a panel, the panel is read at once
  // just after a click it looks twice as often, as a click is what opens a panel
  let searching = false; let clickAt = 0;
  function searchSoon(kinds) {
    if (searching || !kinds.length || Date.now() - lastSearch < (Date.now() - clickAt < 3000 ? 1000 : 2000)) return;
    searching = true;
    search(kinds).then((hit) => { if (hit) setTimeout(tick, 0); }).catch((e) => log('rewards2 search', e.message)).finally(() => { searching = false; });
  }
  async function search(kinds) {
    lastSearch = Date.now();
    const rect = foreground.poeRect();
    if (!rect) return false;
    // the whole game window at its own size: about half a second, so only every 2 seconds and only while looking
    const lines = await ocr({ x: rect.x, y: rect.y, w: rect.width, h: rect.height, scale: 1 }, 'search');
    let hit = false;
    for (const k of kinds) {
      // found meanwhile by a quick check, or switched off
      if (found[k] || !conf()[k]) continue;
      if (k === 'exchange') {
        const t = titleOf(lines, k);
        if (!t) continue;
        const s = R.panelSpot(t, t, rect);
        found[k] = { x: rect.x + s.title.x, y: rect.y + s.title.y, w: s.title.w, h: s.title.h };
        keepSpot(k, s); hit = true;
        continue;
      }
      const f = R.findList(lines, R.TITLES[k]);
      if (!f) continue;
      const t = f.title; const x = Math.min(f.x, t.x); const y = t.y - t.h / 2;
      const box = { x, y, w: Math.max(f.x + f.w, t.x + t.w) - x, h: f.y + f.h - y };
      found[k] = { x: rect.x + box.x, y: rect.y + box.y, w: box.w, h: box.h };
      keepSpot(k, R.panelSpot(box, t, rect)); hit = true;
    }
    return hit;
  }
  // a panel opened where it was last time? Only the strip round its title is read (a few hundredths of a second),
  // so this can run several times a second; the whole window is still searched every 2 seconds.
  async function probe(k) {
    const rect = foreground.poeRect(); const s = spots[k];
    if (!rect || !s || s.size !== `${rect.width}x${rect.height}`) return;
    const lines = await ocr({ x: rect.x + s.title.x, y: rect.y + s.title.y, w: s.title.w, h: s.title.h });
    if (!titleOf(lines, k)) return;
    // the exchange needs only its title: the strip just read
    const a = k === 'exchange' ? s.title : s.panel;
    found[k] = { x: rect.x + a.x, y: rect.y + a.y, w: a.w, h: a.h, probed: true };
  }
  // a title seen at the old spot whose list then couldn't be read: the whole window is searched before trying it again
  const probeMiss = {};
  // read a found panel with its title. No title: the panel closed or moved (the rumour panel opens wherever you
  // click on the Atlas), so the labels go at once and the window is searched again. Without this, item labels
  // on the ground where the panel was would be priced.
  async function readPanel(k) {
    const a = found[k]; const lines = await ocr(a); const f = R.findList(lines, R.TITLES[k]);
    if (!f) { if (a.probed) probeMiss[k] = Date.now(); found[k] = null; lastSearch = 0; return null; }
    a.probed = false; // read once: a later miss is the panel closing, not a wrong spot
    const list = lines.filter((l) => l.y >= f.y && l.y < f.y + f.h).map((l) => ({ ...l, x: l.x - f.x, y: l.y - f.y }));
    // the panel's left side: its title or list, and a gap about two titles high for the frame round it
    return { area: { x: a.x + f.x, y: a.y + f.y, w: f.w, h: f.h }, lines: list, left: a.x + Math.min(f.x, f.title.x) - f.title.h * 2 };
  }
  // the Currency Exchange is still open: its title still there (a quick read of the strip round it) -> the title's box
  async function readTitle(k) {
    const a = found[k]; const t = titleOf(await ocr(a), k);
    if (!t) { found[k] = null; lastSearch = 0; return null; }
    return { x: a.x + t.x, y: a.y + t.y, w: t.w, h: t.h || 16 };
  }
  // the Currency Exchange open: its header (title, Market Ratio and the item row, under the title) read in one go, with
  // word boxes, once its title is known; the title strip alone while it isn't (or the window moved). -> { title, row }
  let exTitle = null;
  // steady while the window is open: OCR's boxes wobble by a few pixels from read to read and now and then miss a
  // word, so a title within half a letter of the last one keeps the last one (the bars stay put), one missed read is
  // not a close (the window counts as gone after two in a row), and the item's row stays up through a few seconds of
  // misreads (a new item read replaces it at once)
  const ROW_HOLD = 6000; let exMiss = 0; let lastRow = null; let lastRowAt = 0;
  function steady(prev, next) {
    if (!prev || !next) return next;
    const h = prev.h || 16;
    const close = Math.abs(next.x + next.w / 2 - (prev.x + prev.w / 2)) < h && Math.abs(next.y - prev.y) < h / 2 && Math.abs(next.w - prev.w) < prev.w * 0.15;
    return close ? prev : next;
  }
  const heldRow = () => (lastRow && Date.now() - lastRowAt < ROW_HOLD ? lastRow : null);
  // exSure: the header was seen with the window's own parts (Market Ratio, I Want / I Have), so "Currency Exchange" is
  // the window and not the NPC's dialog option; nothing shows until then
  let exSure = false; let exSeenAt = 0; let exSureAt = 0; let wordsOff = false;
  async function readExchange() {
    const rect = foreground.poeRect();
    if (!exTitle) {
      const t = await readTitle('exchange');
      if (!t || !rect) return null;
      exTitle = t;
    }
    if (rect) {
      const t = exTitle; const W = Math.max(t.w, t.h * 10);
      const x0 = Math.max(rect.x, Math.round(t.x + t.w / 2 - W * 1.75)); const y0 = Math.max(rect.y, Math.round(t.y - t.h / 2));
      const x1 = Math.min(rect.x + rect.width, Math.round(t.x + t.w / 2 + W * 1.75)); const y1 = Math.min(rect.y + rect.height, Math.round(t.y + t.h + W * 0.65));
      const a = { x: x0, y: y0, w: x1 - x0, h: y1 - y0, scale: 2, words: !wordsOff };
      let lines = await ocr(a);
      // word boxes failed on this PC: the same area as plain lines (and plain lines from now on, one read not two)
      if (lines.error && a.words) { lines = await ocr({ ...a, words: false }); if (!lines.error) wordsOff = true; }
      // OCR itself failed: nothing learnt, the bar stays as it was
      if (lines.error) return exSure ? { title: exTitle, row: heldRow() } : null;
      // the title itself only: "Market Ratio" sits lower, and the names read by position from it would be cut off
      // ("ment" for Orb of Annulment). Without the title the window's other parts keep the bar where it was.
      const f = R.findTitle(lines, ['currency exchange'], { strict: true });
      if (f && R.exchangeWindow(lines)) {
        exMiss = 0; exSure = true; exSeenAt = exSureAt = Date.now();
        exTitle = steady(exTitle, { x: a.x + f.x, y: a.y + f.y, w: f.w, h: f.h || 16 });
        const row = await exchangeRow(lines, f, rect);
        if (row) { lastRow = row; lastRowAt = Date.now(); }
        // the window is up but no price could be read: what OCR saw goes to the log (at most once a minute), to look
        // at when a player reports it (only the window's own text: item and currency names, numbers)
        else logOnce('row', 'rewards2 exchange row not read', JSON.stringify(lines.map((l) => l.text)));
        return { title: exTitle, row: row || heldRow() };
      }
      // the NPC's dialog option (or chat), not the window: nothing shown, the title checked again next time
      if (!exSure) return null;
      // still open with its title unread: the currency picker over the header (a click on I Want / I Have; for up to
      // 30 s, so orb labels on the ground can't hold it up), or the title missed but the window's own parts read
      if (f || R.exchangeWindow(lines) || (R.exchangePicker(lines) && Date.now() - exSureAt < 30000)) { exMiss = 0; exSeenAt = Date.now(); return { title: exTitle, row: heldRow() }; }
      // nothing of the window: gone only after two reads in a row and over a second and a half (a click reads again
      // after a quarter second, so two quick misses alone are not a close)
      if (++exMiss < 2 || Date.now() - exSeenAt < 1500) return { title: exTitle, row: heldRow() };
      logOnce('head', 'rewards2 exchange header without its title', JSON.stringify(lines.map((l) => l.text)), JSON.stringify(a));
    }
    // closed or moved: the title is looked for again from its strip next time
    return null;
  }
  // the item, the payment and the Market Ratio (the market's price, not the row's ratio, which follows the amounts you
  // typed). Names: the row read whole when OCR got it, else by where they sit (a long name wraps over two lines).
  // Ratio: from the header when OCR read it, else from its own crop at 4x (Windows OCR skips small numbers in a big
  // picture), else the row's.
  async function exchangeRow(lines, f, rect) {
    const whole = R.readExchangeRow(lines.filter((l) => l !== f));
    const blank = (t) => (/click to select|select currency/i.test(t || '') ? '' : (t || ''));
    const read = whole ? { want: whole.want, have: whole.have } : R.readExchangeNames(lines, f);
    const names = { want: blank(read.want), have: blank(read.have) };
    const L = R.exchangeLayout(exTitle);
    const crop = (b, scale = 4, invert = false) => {
      const x0 = Math.max(rect.x, b.x); const y0 = Math.max(rect.y, b.y);
      return { x: x0, y: y0, w: Math.min(rect.x + rect.width, b.x + b.w) - x0, h: Math.min(rect.y + rect.height, b.y + b.h) - y0, scale, invert };
    };
    // a name the big read missed (a bright gem icon beside it throws the reader off): its box read up close
    const seen = [];
    for (const side of ['want', 'have']) {
      if (names[side]) continue;
      const got = await ocr(crop(side === 'want' ? L.wantName : L.haveName, 3));
      seen.push(`${side}: ${JSON.stringify(got.map((l) => l.text))}`);
      names[side] = R.boxName(got);
    }
    // an orb on one side: buying the item with it, or selling the item for it
    if (!names.want || !names.have || !(R.payUnit(names.have) || R.payUnit(names.want))) {
      if (seen.length) logOnce('names', 'rewards2 exchange names not read', JSON.stringify(names), seen.join(' '));
      return null;
    }
    const inBox = (l, b) => { const mx = l.x + l.w / 2; const my = l.y + (l.h || 0) / 2; return mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h; };
    let r = R.readRatio(lines.filter((l) => inBox(l, R.exchangeLayout(f).ratio)));
    // the same pair read in the last 3 s: its ratio again, without the extra crop reads (each a whole OCR pass)
    const same = lastRatio && lastRatio.want === names.want && lastRatio.have === names.have && Date.now() - lastRatio.at < RATIO_KEEP;
    if (!r && same) return { ...names, a: lastRatio.a, b: lastRatio.b };
    // the Market Ratio up close; if that reads nothing, once more in black on white with more contrast; then the
    // row's ratio (the amounts you typed) the same two ways
    const tries = [];
    for (const [box, inv] of [[L.ratio, false], [L.ratio, true], [null, null], [L.rowRatio, false], [L.rowRatio, true]]) {
      if (r) break;
      if (!box) { if (whole) r = { a: whole.a, b: whole.b }; continue; }
      const got = await ocr(crop(box, 4, inv));
      tries.push(JSON.stringify(got.map((l) => l.text)));
      r = R.readRatio(got);
    }
    if (!r) { logOnce('ratio', 'rewards2 exchange ratio not read', names.want, names.have, tries.join(' ')); return null; }
    lastRatio = { ...names, a: r.a, b: r.b, at: Date.now() };
    return { ...names, a: r.a, b: r.b };
  }
  const RATIO_KEEP = 3000; let lastRatio = null;
  // what one of each item cost in each payment seen (kept 15 minutes), and the orbs' own rates seen in the exchange
  // (Chaos for Exalted and so on), which beat poe.ninja's for the comparison
  const DEAL_KEEP = 15 * 60 * 1000; const deals = new Map(); const live = new Map();
  function notePrice(row, table) {
    const p = R.rowPrice(row);
    if (!p) return null;
    // buying and selling the same item are kept apart; the name read this time snaps to the item it is (OCR reads a
    // name a little differently from second to second, and each currency's price must land on the same item)
    const pre = `${p.mode}:`;
    const mine = [...deals.entries()].filter(([k]) => k.startsWith(pre));
    const seen = mine.map(([k]) => k.slice(pre.length));
    // newest first: the item you are looking at
    const recent = mine.sort((a, b) => Math.max(...Object.values(b[1].units).map((u) => u.at)) - Math.max(...Object.values(a[1].units).map((u) => u.at))).map(([k]) => k.slice(pre.length));
    const key = `${pre}${R.itemKey(p.item, [...seen, ...(table ? table.keys() : [])], recent)}`;
    // a deal first read without the item's numbers joins it once the full name is read
    if (!deals.has(key) && /\d/.test(key)) {
      const short = `${pre}${R.itemWords(key.slice(pre.length))}`;
      if (short !== key && deals.has(short)) { deals.set(key, deals.get(short)); deals.delete(short); }
    }
    const d = deals.get(key) || { name: p.item, mode: p.mode, units: {} };
    d.units[p.unit] = { per: p.per, at: Date.now() }; d.name = p.item; deals.set(key, d);
    const wantUnit = R.payUnit(row.want);
    if (wantUnit && wantUnit !== p.unit) live.set(`${wantUnit}>${p.unit}`, { per: p.per, at: Date.now() });
    return d;
  }
  // an orb in exalted: from the exchange itself when seen in the last 15 minutes, else poe.ninja
  function orbEx(unit, fallback) {
    const fresh = (k) => { const v = live.get(k); return v && Date.now() - v.at < DEAL_KEEP ? v.per : null; };
    const direct = fresh(`${unit}>ex`); if (direct) return { v: direct, live: true };
    const back = fresh(`ex>${unit}`); if (back) return { v: 1 / back, live: true };
    return { v: fallback, live: false };
  }
  let iconOf = {};
  function dealOf(d, table) {
    if (!d) return null;
    const chaos = orbEx('chaos', Number(table?.get('chaos orb')) || null); const div = orbEx('div', divineEx);
    const prices = Object.fromEntries(Object.entries(d.units).filter(([, v]) => Date.now() - v.at < DEAL_KEEP).map(([u, v]) => [u, v.per]));
    const rows = R.payCompare(prices, { chaos: chaos.v, div: div.v }, { sell: d.mode === 'sell' });
    if (!rows.length) return null;
    // the item's picture, looked up once per item (the fuzzy match goes through every saved name)
    if (iconOf.name !== d.name || iconOf.images !== images) iconOf = { name: d.name, images, icon: R.imageFor(images, d.name) };
    return { item: d.name, icon: iconOf.icon, sell: d.mode === 'sell', live: chaos.live || div.live, rows: rows.map((r) => ({ unit: r.unit, per: R.fmtRate(r.per), ex: R.fmtRate(r.ex), best: r.best, more: r.more < 10 ? Math.round(r.more * 10) / 10 : Math.round(r.more) })) };
  }
  // the card: centred above the title (physical px -> the window's DIP); the renderer moves it beside the title when
  // there is no room above. Rates from the saved poe.ninja Currency list, with how old it is.
  async function exchangeCard(t, display, row) {
    const k = display.scaleFactor || 1;
    const dip = (x, y) => { const p = screen.screenToDipPoint({ x, y }); return { x: p.x - display.bounds.x, y: p.y - display.bounds.y }; };
    const top = dip(t.x + t.w / 2, t.y); const right = dip(t.x + t.w, t.y + t.h / 2);
    // under the item row (over the trade list, never read): where the bars go when there is no room above the title,
    // as the screen reader would see them over the title and lose it
    const L = R.exchangeLayout(t); const under = dip(L.cx, L.cy + 0.68 * L.W);
    const table = await prices();
    const rates = R.exchangeRates(table, divineEx);
    if (!rates.length) return null;
    // the item picked and what it costs in the payment picked; with the others seen for it, which is cheapest
    const deal = row ? dealOf(notePrice(row, table), table) : null;
    const league = tableLeague;
    const saved = league ? services.poe2.ninja2.savedExchange(league, 'Currency') : null;
    freshCurrency(league, saved?.savedAt || 0);
    return { cx: top.x, top: top.y, under: under.y, right: right.x, mid: right.y, size: t.h / k, rates, savedAt: saved?.savedAt || null, league: R.leagueTag(league), deal };
  }
  // the exchange is open: currency moves fast, so its rates are asked of poe.ninja again when older than 15 minutes
  // (one request, only while the exchange is used); the bar shows the new rates as soon as they are in
  const CURRENCY_FRESH = 15 * 60 * 1000; let currencyAsked = 0;
  function freshCurrency(league, savedAt) {
    if (!league || Date.now() - savedAt < CURRENCY_FRESH || Date.now() - currencyAsked < CURRENCY_FRESH) return;
    currencyAsked = Date.now();
    services.poe2.ninja2.exchange(league, 'Currency', { maxAge: CURRENCY_FRESH })
      .then(() => fromSaved()).then(() => setTimeout(tick, 0))
      .catch((e) => log('rewards2 currency', e.message));
  }
  let lastRun = 0;
  async function tick() {
    if (busy) { again = true; return; }
    busy = true; lastRun = Date.now();
    try {
      if (!on()) { stop(); return; }
      if (foreground.poeInFront() === false) { send({ blocks: [] }); return; }
      const c = conf();
      const want = KINDS.filter((k) => c[k] && !found[k]);
      for (const k of want) if (Date.now() - (probeMiss[k] || 0) > 1000) await probe(k);
      searchSoon(want.filter((k) => !found[k]));
      const blocks = []; let display = null;
      const ex = c.exchange && found.exchange ? await readExchange() : null;
      if (!ex) { exTitle = null; lastRow = null; exMiss = 0; exSure = false; }
      if (ex) {
        const t = ex.title;
        display = screen.getDisplayNearestPoint(screen.screenToDipPoint({ x: t.x, y: t.y }));
        const card = await exchangeCard(t, display, ex.row);
        if (card) blocks.push({ kind: 'exchange', rows: [], card });
      }
      for (const k of ['prices', 'rumours']) {
        const p = c[k] && found[k] ? await readPanel(k) : null;
        if (!p) continue;
        display = display || screen.getDisplayNearestPoint(screen.screenToDipPoint({ x: p.area.x, y: p.area.y }));
        // the gem list or the league can need a request: the other rows don't wait for it, the gems follow
        if (k === 'prices') {
          let late = false;
          const gems = gemPrices(p.lines).catch((e) => log('rewards2 gems', e.message)).then(() => { if (late) setTimeout(tick, 0); });
          await Promise.race([gems, new Promise((r) => { setTimeout(() => { late = true; r(); }, 150); })]);
        }
        const rows = k === 'prices' ? R.priceRows(p.lines, await prices(), divineEx, c.unit === 'chaos' ? 'chaos' : 'ex') : R.rumourRows(p.lines, await rumourList());
        // a gem being searched shows "…" only when it has no saved price to show meanwhile
        for (const r of rows) if ((gemPending.has(r.name) || gemLooking.has(r.name)) && !table?.has(r.name)) r.label = '…';
        blocks.push({ kind: k, rows: place(p.area, display, rows, p.left, p.lines) });
      }
      send({ blocks, display });
    } catch (e) { log('rewards2', e.message); } finally {
      busy = false;
      if (again) { again = false; setTimeout(tick, 0); }
    }
  }
  // a click often closes the panel (or clicks away from it): read again at once instead of on the next second,
  // so the prices don't stay up after it. Not hidden on the click itself, so clicks inside the panel don't blink.
  const onClick = (kind) => { if (kind === 'down') clickAt = Date.now(); if (kind === 'down' && win && !win.isDestroyed() && win.isVisible()) setTimeout(tick, 250); };
  // every LOOK ms: while a panel is up, it is read again only once a TICK; while none is, its old spot is checked
  const poll = () => {
    if (busy) return;
    if (win && !win.isDestroyed() && win.isVisible() && Date.now() - lastRun < TICK) return;
    tick();
  };
  // everything the first panel needs is got ready now, not when the panel opens: the OCR process (PowerShell takes
  // a second or two to start), prices, rumours and the overlay window
  function warm() {
    try { ocrProc('quick'); ocrProc('search'); } catch (e) { log('rewards2 ocr', e.message); }
    const c = conf();
    if (c.prices || c.exchange) prices().catch((e) => log('rewards2 prices', e.message));
    if (c.prices) gemNameLoad();
    if (c.rumours) rumourList().catch((e) => log('rewards2 rumours', e.message));
    try { overlay(screen.getPrimaryDisplay()); } catch (e) { log('rewards2 overlay', e.message); }
  }
  function apply() {
    if (on()) {
      if (!timer) { timer = setInterval(poll, LOOK); warm(); }
      if (!unMouse) unMouse = onMouse(onClick);
    } else stop();
  }
  function stop() {
    clearInterval(timer); timer = null;
    unMouse?.(); unMouse = null;
    if (win && !win.isDestroyed()) win.hide();
    killOcr();
  }

  function set(patch) {
    const c = conf();
    const clean = Object.fromEntries(KINDS.filter((k) => k in (patch || {})).map((k) => [k, !!patch[k]]));
    if (patch && 'unit' in patch) clean.unit = patch.unit === 'chaos' ? 'chaos' : 'ex';
    services.settings.set('rewards2', { ...c, ...clean });
    apply();
    return services.settings.get('rewards2');
  }

  return { apply, stop, set, tick, ocr };
}

module.exports = { createRewards2 };
