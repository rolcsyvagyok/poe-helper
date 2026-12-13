'use strict';
/* PoE2 Expedition price check: finds the Runeshape Combinations and Island Rumours panels (or reads an area you
   marked) with Windows' own OCR about once a second while Path of Exile 2 is in front, and shows next to them
   reward prices (poe.ninja) and Island Rumour ratings (the community sheet). */
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { BrowserWindow, screen } = require('electron');
const R = require('../core/poe2/rewards');
const foreground = require('./foreground');
const { onMouse } = require('./keys');

const RUMOUR_CSV = 'https://docs.google.com/spreadsheets/d/16YU8mSS7TdLPdmOunVjiPn_NrKVGfcnMkuMQDy8jgZA/export?format=csv&gid=0';
const TICK = 1000;
const PRELOAD = path.join(__dirname, '..', 'preload.js');

function createRewards2({ services, log = () => {} }) {
  // both on unless switched off in Settings
  const conf = () => ({ prices: true, rumours: true, ...(services.settings.get('rewards2') || {}) });
  // prices and rumours find their panel by itself when no area is marked
  const on = () => services.settings.get('game') === 'poe2' && process.platform === 'win32' && !!(conf().prices || conf().rumours);

  // ---------- OCR: one PowerShell process, one request at a time ----------
  let ps = null; let buf = ''; const waiting = [];
  function ocrProc() {
    if (ps) return ps;
    // read through Node (works inside the app's asar), handed to PowerShell as an encoded command
    const script = fs.readFileSync(path.join(__dirname, 'ocr.ps1'), 'utf8');
    ps = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', Buffer.from(script, 'utf16le').toString('base64')], { windowsHide: true });
    ps.stdout.setEncoding('utf8');
    ps.stdout.on('data', (d) => {
      buf += d;
      let i;
      while ((i = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
        if (!line) continue;
        // an answer that can't be read still answers its request, so the queue stays in step
        let j; try { j = JSON.parse(line); } catch { j = { lines: [] }; }
        if (j.ready) continue;
        if (j.error && !waiting.length) log('rewards2 ocr', j.error);
        waiting.shift()?.(j);
      }
    });
    ps.stderr.on('data', (d) => log('rewards2 ocr', String(d).slice(0, 300)));
    ps.on('exit', () => { ps = null; buf = ''; while (waiting.length) waiting.shift()({ error: 'OCR stopped' }); });
    return ps;
  }
  function ocr(area) {
    return new Promise((resolve) => {
      const p = ocrProc();
      const t = setTimeout(() => { log('rewards2 ocr', 'timed out'); p.kill(); }, 15000);
      waiting.push((j) => { clearTimeout(t); resolve(j.lines || []); });
      p.stdin.write(`${JSON.stringify({ x: area.x, y: area.y, w: area.w, h: area.h, scale: area.scale || (area.h < 120 ? 3 : 2) })}\n`);
    });
  }

  // ---------- data ----------
  let table = null; let tableAt = 0; let divineEx = null; let icons = {};
  async function prices() {
    if (table && Date.now() - tableAt < 10 * 60 * 1000) return table;
    const league = await services.poe2.getLeague();
    const lists = await Promise.all(R.REWARD_LISTS.map((t) => services.poe2.ninja2.exchange(league, t).catch((e) => { log('rewards2 prices', t, e.message); return null; })));
    table = R.priceTable(lists); tableAt = Date.now(); for (const [k, v] of gemFound) if (Date.now() - v.at < 60 * 60 * 1000) table.set(k, v.ex); icons = R.currencyIcons(lists);
    divineEx = await services.poe2.ninja2.divineInEx(league).catch(() => null);
    return table;
  }
  // "Skill Level 20: X", "Skill: X" and "Support: X" rows: the X gem, searched on the trade site (cached an hour there).
  // One search at a time, and only when the trade site has room now: queued in the app's one GGG queue they held up
  // your own price checks for minutes. The row shows "…" until its price is in, then the overlay is read again.
  const gemAsked = new Map(); // key -> when asked
  const gemWaiting = []; const gemPending = new Set(); let gemBusy = false; let gemTimer = null;
  function gemPump() {
    if (gemBusy || gemTimer || !gemWaiting.length) return;
    const lim = services.ggg2.limiter;
    const wait = Math.max(lim.waitTime('trade-search'), lim.waitTime('trade-fetch'));
    if (wait > 0) { gemTimer = setTimeout(() => { gemTimer = null; gemPump(); }, wait + 200); return; }
    const { key, type, level } = gemWaiting.shift();
    gemBusy = true;
    services.poe2.gemPrice(type, level).then((ex) => {
      if (ex != null) { gemFound.set(key, { ex, at: Date.now() }); table?.set(key, ex); }
    }).catch((e) => { log('rewards2 gem', type, e.message); gemAsked.set(key, Date.now() - 4 * 60 * 1000); }) // tried again in a minute
      .finally(() => { gemBusy = false; gemPending.delete(key); setTimeout(tick, 0); gemPump(); });
  }
  async function gemPrices(lines) {
    const t = await prices();
    let names = null;
    for (const l of lines) {
      const g = R.runeGem(l.text);
      const key = g?.key;
      if (!g || t.has(key) || gemPending.has(key) || Date.now() - (gemAsked.get(key) || 0) < 5 * 60 * 1000) continue;
      gemAsked.set(key, Date.now());
      names = names || (await services.poe2.gemNames().catch(() => []));
      // OCR slips: the trade site's own gem name, closest by letters
      const type = names.find((n) => R.norm(n) === g.type) || names.find((n) => R.norm(n) === R.closest(g.type, names.map(R.norm), 0.8));
      if (!type) { log('rewards2 gem not on trade', g.type); continue; }
      const had = await services.poe2.gemPrice(type, g.level, { cachedOnly: true }).catch(() => undefined);
      if (had !== undefined) { if (had != null) { gemFound.set(key, { ex: had, at: Date.now() }); t.set(key, had); } continue; }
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
    const any = payload.blocks.some((b) => b.rows.length);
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
  async function search(kinds) {
    if (!kinds.length || Date.now() - lastSearch < 2000) return;
    lastSearch = Date.now();
    const rect = foreground.poeRect();
    if (!rect) return;
    // the whole game window at its own size: about half a second, so only every 2 seconds and only while looking
    const lines = await ocr({ x: rect.x, y: rect.y, w: rect.width, h: rect.height, scale: 1 });
    for (const k of kinds) {
      const f = R.findList(lines, R.TITLES[k]);
      if (!f) continue;
      const t = f.title; const x = Math.min(f.x, t.x); const y = t.y - t.h / 2;
      found[k] = { x: rect.x + x, y: rect.y + y, w: Math.max(f.x + f.w, t.x + t.w) - x, h: f.y + f.h - y };
    }
  }
  // read a found panel with its title. No title: the panel closed or moved (the rumour panel opens wherever you
  // click on the Atlas), so the labels go at once and the window is searched again. Without this, item labels
  // on the ground where the panel was would be priced.
  async function readPanel(k) {
    const a = found[k]; const lines = await ocr(a); const f = R.findList(lines, R.TITLES[k]);
    if (!f) { found[k] = null; lastSearch = 0; return null; }
    const list = lines.filter((l) => l.y >= f.y && l.y < f.y + f.h).map((l) => ({ ...l, x: l.x - f.x, y: l.y - f.y }));
    // the panel's left side: its title or list, and a gap about two titles high for the frame round it
    return { area: { x: a.x + f.x, y: a.y + f.y, w: f.w, h: f.h }, lines: list, left: a.x + Math.min(f.x, f.title.x) - f.title.h * 2 };
  }
  async function tick() {
    if (busy) { again = true; return; }
    busy = true;
    try {
      if (!on()) { stop(); return; }
      if (foreground.poeInFront() === false) { send({ blocks: [] }); return; }
      const c = conf();
      await search(['prices', 'rumours'].filter((k) => c[k] && !found[k]));
      const blocks = []; let display = null;
      for (const k of ['prices', 'rumours']) {
        const p = c[k] && found[k] ? await readPanel(k) : null;
        if (!p) continue;
        display = display || screen.getDisplayNearestPoint(screen.screenToDipPoint({ x: p.area.x, y: p.area.y }));
        if (k === 'prices') await gemPrices(p.lines);
        const rows = k === 'prices' ? R.priceRows(p.lines, await prices(), divineEx, c.unit === 'chaos' ? 'chaos' : 'ex') : R.rumourRows(p.lines, await rumourList());
        for (const r of rows) if (gemPending.has(r.name)) r.label = '…';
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
  const onClick = (kind) => { if (kind === 'down' && win && !win.isDestroyed() && win.isVisible()) setTimeout(tick, 250); };
  function apply() {
    if (on()) {
      if (!timer) timer = setInterval(tick, TICK);
      if (!unMouse) unMouse = onMouse(onClick);
    } else stop();
  }
  function stop() {
    clearInterval(timer); timer = null;
    unMouse?.(); unMouse = null;
    if (win && !win.isDestroyed()) win.hide();
    ps?.kill();
  }

  function set(patch) {
    const c = conf();
    const clean = Object.fromEntries(['prices', 'rumours'].filter((k) => k in (patch || {})).map((k) => [k, !!patch[k]]));
    if (patch && 'unit' in patch) clean.unit = patch.unit === 'chaos' ? 'chaos' : 'ex';
    services.settings.set('rewards2', { ...c, ...clean });
    apply();
    return services.settings.get('rewards2');
  }

  return { apply, stop, set, tick };
}

module.exports = { createRewards2 };
