'use strict';
/* PoE2 reward overlay: reads the areas you marked on screen with Windows' own OCR about once a second while
   Path of Exile 2 is in front, and shows next to them: reward prices (poe.ninja), Island Rumour ratings
   (the community sheet), and a chime when the ritual tribute counter fills. */
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { BrowserWindow, screen } = require('electron');
const R = require('../core/poe2/rewards');
const foreground = require('./foreground');

const RUMOUR_CSV = 'https://docs.google.com/spreadsheets/d/16YU8mSS7TdLPdmOunVjiPn_NrKVGfcnMkuMQDy8jgZA/export?format=csv&gid=0';
const TICK = 1000;
const PRELOAD = path.join(__dirname, '..', 'preload.js');

function createRewards2({ services, log = () => {} }) {
  const conf = () => services.settings.get('rewards2') || {};
  // prices and rumours find their panel by itself when no area is marked; the chime needs its area marked
  const on = () => services.settings.get('game') === 'poe2' && process.platform === 'win32' && (conf().prices || conf().rumours || (conf().chime && conf().areas?.chime));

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
    table = R.priceTable(lists); tableAt = Date.now(); icons = R.currencyIcons(lists);
    divineEx = await services.poe2.ninja2.divineInEx(league).catch(() => null);
    return table;
  }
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
    rumours = c.get('rumours2')?.data || [];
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
    const any = payload.blocks.some((b) => b.rows.length) || payload.chime;
    if (!any) { if (win && !win.isDestroyed() && win.isVisible()) win.hide(); return; }
    const w = overlay(payload.display);
    const go = () => { w.webContents.send('rewards2:show', { blocks: payload.blocks, chime: payload.chime, icons }); if (!w.isVisible()) w.showInactive(); };
    if (w.webContents.isLoading()) w.webContents.once('did-finish-load', go); else go();
  }
  // a row's place on the overlay: next to the area's right edge, at the row's height, as tall as a row
  // (physical px -> the window's DIP). The best row also gets a frame round it in the list.
  function place(area, display, rows) {
    const k = display.scaleFactor || 1;
    const size = R.rowPitch(rows) / k;
    const dip = (x, y) => { const p = screen.screenToDipPoint({ x, y }); return { x: p.x - display.bounds.x, y: p.y - display.bounds.y }; };
    return rows.map((r) => {
      const p = dip(area.x + area.w + 6, area.y + r.y + (r.h || 0) / 2);
      const f = dip(area.x + (r.x || 0) - 8, area.y + r.y + (r.h || 0) / 2);
      return { left: p.x, top: p.y, size, frame: r.best ? { left: f.x, width: p.x - f.x - 4 } : null, label: r.label, best: !!r.best, unsure: r.label === '?' };
    });
  }

  // ---------- the loop ----------
  let timer = null; let busy = false; const chime = R.chimeState();
  // panels found by their title: { prices, rumours } -> area; let go after a few reads with nothing in them
  const found = {}; const misses = {}; let lastSearch = 0;
  async function search(kinds) {
    if (!kinds.length || Date.now() - lastSearch < 2000) return;
    lastSearch = Date.now();
    const rect = foreground.poeRect();
    if (!rect) return;
    // the whole game window at its own size: about half a second, so only every 2 seconds and only while looking
    const lines = await ocr({ x: rect.x, y: rect.y, w: rect.width, h: rect.height, scale: 1 });
    for (const k of kinds) {
      const f = R.findList(lines, R.TITLES[k]);
      if (f) { found[k] = { x: rect.x + f.x, y: rect.y + f.y, w: f.w, h: f.h }; misses[k] = 0; }
    }
  }
  // the rumour panel opens wherever you click on the Atlas: when it isn't where it was, look again at once
  const seen = (k, rows) => {
    if (!found[k] || (k !== 'rumours' && conf().areas?.[k])) return;
    misses[k] = rows.length ? 0 : (misses[k] || 0) + 1;
    if (misses[k] >= (k === 'rumours' ? 1 : 3)) { found[k] = null; lastSearch = 0; }
  };
  async function tick() {
    if (busy) return;
    busy = true;
    try {
      if (!on()) { stop(); return; }
      if (foreground.poeInFront() === false) { send({ blocks: [] }); return; }
      const c = conf();
      // the rumour panel moves, so it is never a marked area
      const areaOf = (k) => (k === 'rumours' ? null : c.areas?.[k]) || found[k] || null;
      await search(['prices', 'rumours'].filter((k) => c[k] && !areaOf(k)));
      const first = areaOf('prices') || areaOf('rumours') || c.areas?.chime;
      if (!first) { send({ blocks: [] }); return; }
      const display = screen.getDisplayNearestPoint(screen.screenToDipPoint({ x: first.x, y: first.y }));
      const blocks = [];
      if (c.prices && areaOf('prices')) {
        const a = areaOf('prices'); const rows = R.priceRows(await ocr(a), await prices(), divineEx, c.unit === 'chaos' ? 'chaos' : 'ex');
        seen('prices', rows); blocks.push({ kind: 'prices', rows: place(a, display, rows) });
      }
      if (c.rumours && areaOf('rumours')) {
        const a = areaOf('rumours'); const rows = R.rumourRows(await ocr(a), await rumourList());
        seen('rumours', rows); blocks.push({ kind: 'rumours', rows: place(a, display, rows) });
      }
      let ring = false;
      if (c.chime && c.areas?.chime) ring = chime.observe(R.ritualCounter((await ocr(c.areas.chime)).map((l) => l.text).join(' ')));
      send({ blocks, chime: ring, display });
    } catch (e) { log('rewards2', e.message); } finally { busy = false; }
  }
  function apply() {
    if (on()) { if (!timer) timer = setInterval(tick, TICK); } else stop();
  }
  function stop() {
    clearInterval(timer); timer = null;
    if (win && !win.isDestroyed()) win.hide();
    ps?.kill();
  }

  // ---------- marking an area: drag a box over the game ----------
  function pick(kind) {
    return new Promise((resolve) => {
      const rect = foreground.poeRect();
      const display = rect ? screen.getDisplayNearestPoint(screen.screenToDipPoint(rect)) : screen.getPrimaryDisplay();
      const p = new BrowserWindow({
        ...display.bounds, frame: false, transparent: true, resizable: false, skipTaskbar: true, alwaysOnTop: true, show: false, hasShadow: false,
        title: 'Mark an area', webPreferences: { preload: PRELOAD, contextIsolation: true, nodeIntegration: false, sandbox: true },
      });
      p.setAlwaysOnTop(true, 'screen-saver');
      p.loadFile(path.join(__dirname, '..', 'renderer', 'pick-area.html'), { query: { kind } });
      p.once('ready-to-show', () => { p.show(); p.focus(); });
      let done = false;
      const finish = (r) => {
        if (done) return;
        done = true;
        let area = null;
        if (r && r.width >= 8 && r.height >= 8) {
          const ph = screen.dipToScreenRect(null, { x: display.bounds.x + r.x, y: display.bounds.y + r.y, width: r.width, height: r.height });
          area = { x: ph.x, y: ph.y, w: ph.width, h: ph.height };
          const c = conf();
          services.settings.set('rewards2', { ...c, [kind]: true, areas: { ...(c.areas || {}), [kind]: area } });
          apply();
        }
        if (!p.isDestroyed()) p.close();
        resolve(area);
      };
      pending = finish;
      p.on('closed', () => finish(null));
    });
  }
  let pending = null;
  const picked = (r) => { pending?.(r); pending = null; return true; };

  function set(patch) {
    const c = conf();
    const clean = Object.fromEntries(['prices', 'chime', 'rumours'].filter((k) => k in (patch || {})).map((k) => [k, !!patch[k]]));
    // forget a marked area: that panel is found by itself again
    if (['prices', 'rumours'].includes(patch?.forget)) { const areas = { ...(c.areas || {}) }; delete areas[patch.forget]; clean.areas = areas; found[patch.forget] = null; }
    if (patch && 'unit' in patch) clean.unit = patch.unit === 'chaos' ? 'chaos' : 'ex';
    services.settings.set('rewards2', { ...c, ...clean });
    apply();
    return services.settings.get('rewards2');
  }

  return { apply, stop, pick, picked, set, tick };
}

module.exports = { createRewards2 };
