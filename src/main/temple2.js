'use strict';
/* PoE2 Temple builder over the game: while the Temple Console is open, reads your rooms and dealt cards off the game's
   picture and shows on the console itself where each card goes. It only looks: it never clicks or places anything. */
const path = require('path');
const fs = require('fs');
const { BrowserWindow, screen } = require('electron');
const T = require('../renderer/temple-plan');
const R = require('../core/poe2/temple-read');
const foreground = require('./foreground');

const EVERY = 1200;
const ART = 'https://cdn.poe2db.tw/image/Art/2DArt/UIImages/InGame/Incursion2/';

function createTemple2({ services, log = () => {}, dir, ocr, onRead = () => {} }) {
  const conf = () => ({ goal: 'best', tiles: {}, hand: [], ...(services.settings.get('temple2') || {}) });
  const on = () => services.settings.get('game') === 'poe2' && process.platform === 'win32' && conf().overlay !== false;

  let win = null; let loaded = null;
  function overlay(display) {
    if (!win || win.isDestroyed()) {
      win = new BrowserWindow({
        ...display.bounds, frame: false, transparent: true, resizable: false, focusable: false, skipTaskbar: true, alwaysOnTop: true, show: false, hasShadow: false,
        title: 'PoE Helper temple', webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
      });
      win.setAlwaysOnTop(true, 'screen-saver');
      win.setIgnoreMouseEvents(true);
      loaded = win.loadFile(path.join(__dirname, '..', 'renderer', 'temple2.html'));
    } else if (JSON.stringify(win.getBounds()) !== JSON.stringify(display.bounds)) win.setBounds(display.bounds);
    return win;
  }
  const hide = () => { if (win && !win.isDestroyed() && win.isVisible()) win.hide(); };

  // the game's room pictures, fetched once and kept as the points that get compared. Tried again after 10 minutes.
  let templates = null; let failedAt = 0;
  async function pictures(w) {
    if (templates || Date.now() - failedAt < 600000) return templates;
    const file = path.join(dir, 'temple-icons-2.json');
    try { templates = JSON.parse(fs.readFileSync(file, 'utf8')); return templates; } catch { /* first time */ }
    try {
      const got = await Promise.all([...Object.keys(R.ICONS), ...Object.keys(R.MEDALS)].map(async (n) => {
        const res = await fetch(`${ART}${R.ICONS[n] ? 'RoomIcons/Icon' : 'Medallion'}${n}.webp`, { signal: AbortSignal.timeout(20000) });
        if (!res.ok) throw new Error(`${n}: ${res.status}`);
        return [n, Buffer.from(await res.arrayBuffer()).toString('base64')];
      }));
      const px = await w.webContents.executeJavaScript(`window.pixels(${JSON.stringify(got)})`); // Node can't open webp
      const out = Object.fromEntries(px.map(([n, i]) => [n, R.template({ w: i.w, h: i.h, data: Buffer.from(i.data, 'base64') })]));
      fs.writeFileSync(file, JSON.stringify(out));
      templates = out;
    } catch (e) { failedAt = Date.now(); log('temple2 pictures', e.message); }
    return templates;
  }

  let used = []; // tiles with a medallion on them

  // what was read, kept for the Temple page; a room the reader can't tell stays what you set it to there
  function keep(read) {
    const old = conf();
    const tiles = Object.fromEntries(Object.entries(read.tiles).map(([t, k]) => [t, k === 'unknown' && old.tiles[t] && T.base(old.tiles[t]) !== 'path' ? old.tiles[t] : k]));
    const hand = read.hand.filter(Boolean);
    const medals = read.medals.filter(Boolean);
    // a lock or upgrade gone from the list was used on the tile it was shown for: a room takes only one.
    // A room lost means the temple was closed, and a lock may be spent: what is known starts again.
    // shortcut: a medallion used on another tile than shown isn't noticed, read its mark off the tile once its look is known
    if (Object.keys(old.tiles).some((t) => !tiles[t])) used = [];
    else for (const m of ['lock', 'upgrade']) {
      const gone = (old.medals || []).filter((x) => x === m).length - medals.filter((x) => x === m).length;
      if (gone > 0) used.push(...(last.out?.medals || []).filter((x) => x?.tile && x.tag === (m === 'lock' ? 'LOCK' : 'UP')).slice(0, gone).map((x) => x.tile));
    }
    if (JSON.stringify([tiles, hand, medals]) !== JSON.stringify([old.tiles, old.hand, old.medals])) {
      const next = { ...old, tiles, hand, medals };
      services.settings.set('temple2', next);
      onRead(next);
    }
    return tiles;
  }

  // the last plan: working one out can take half a second, so only when something changed
  let last = { id: '', out: null };
  function planned(goal, tiles, read) {
    const id = JSON.stringify([goal, tiles, read, used]);
    if (last.id === id) return last.out;
    const { steps, guard, medals, rooms } = T.planAll(goal, tiles, read.hand.filter((c) => c && c !== 'key' && c !== 'reward'), read.medals, used);
    const slots = [...read.hand, ...rooms]; // six places each: the cards, then the medallions that add a room
    // the Architect's cards only go on the tiles that light up, so they are no steps of the plan
    const numbers = slots.map((c) => (c === 'key' ? 'KEY' : c && c !== 'reward' ? '–' : ''));
    const after = T.waits(tiles, steps);
    steps.forEach((s, i) => { const at = slots.findIndex((k, j) => k === s.kind && numbers[j] === '–'); if (at >= 0) numbers[at] = i + 1; });
    const { now: next, ghosts } = T.plan(goal, tiles);
    const now = read.hand.includes('key') ? 'Click the Royal Access Chamber card: the best of the tiles that light up gets marked KEY.' : next;
    const unknown = Object.keys(tiles).filter((t) => tiles[t] === 'unknown');
    last = { id, out: { goal, now, medals, guard: medals.some((m) => m?.tag === 'LOCK') || used.length ? '' : guard, numbers, unknown, steps: steps.map((s, i) => ({ tile: s.tile, after: after[i], name: T.ROOMS[T.base(s.kind)][1], why: s.why })), road: goal === 'rush' ? Object.keys(ghosts).filter((t) => !steps.some((s) => s.tile === t)) : [] } };
    return last.out;
  }

  let timer = null; let busy = false; let missed = 0; let seen = ''; let read = null;
  let lit = []; let best = { id: '', out: null }; // the tiles a held card can go on, and the best of them for the key room
  function keyTile(tiles) {
    const id = JSON.stringify([tiles, lit]);
    if (best.id !== id) best = { id, out: T.keySpots(tiles, lit) };
    return best.out;
  }
  async function tick() {
    if (busy) return;
    busy = true;
    try {
      const rect = foreground.poeInFront() !== false && foreground.poeRect();
      if (!rect) { hide(); return; }
      const k = rect.height / 1440; const s = R.TITLE;
      const lines = await ocr({ x: Math.round(rect.x + rect.width / 2 + s.x * k), y: Math.round(rect.y + s.y * k), w: Math.round(s.w * k), h: Math.round(s.h * k), scale: k < 1 ? 2 / k : 2 });
      if (!on()) return;
      if (!lines.some((l) => R.isTitle(l.text))) { if (++missed > 1) { hide(); seen = ''; read = null; } return; } // one misread is not a close
      missed = 0;
      const display = screen.getDisplayNearestPoint(screen.screenToDipPoint({ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }));
      const w = overlay(display);
      await loaded;
      const pics = await pictures(w);
      const img = pics && foreground.poeShot();
      const got = img && R.readConsole(img, pics);
      // read the same twice before it counts: a card being moved or a window opening over it changes the picture
      const id = JSON.stringify(got);
      if (got && id === seen) {
        lit = got.lit;
        // a card in hand: the last reading of the temple stays, if there is one
        if ((!lit.length || !read) && Object.keys(got.tiles).length) read = got;
      }
      seen = id;
      const dip = ([x, y]) => { const p = screen.screenToDipPoint({ x: Math.round(rect.x + x), y: Math.round(rect.y + y) }); return { x: p.x - display.bounds.x, y: p.y - display.bounds.y }; };
      const size = { w: rect.width, h: rect.height };
      const at = (t) => ({ tile: t, ...dip(R.tileAt(t, size)) });
      const out = read && planned(conf().goal, keep(read), read);
      const key = out && lit.length && read.hand.includes('key') ? keyTile(read.tiles) : null;
      w.webContents.send('temple2:show', {
        key: key?.spots.length ? { why: key.why, ...at(key.spots[0]) } : null,
        k: k / (display.scaleFactor || 1), box: dip([530 * k, 84 * k]),
        now: out ? out.now : pics ? 'Reading your temple…' : "Couldn't load the room pictures. Trying again in 10 minutes.",
        goal: conf().goal, guard: out?.guard || '', steps: (out?.steps || []).map((x) => ({ ...x, ...at(x.tile) })), road: (out?.road || []).map(at), unknown: (out?.unknown || []).map(at),
        cards: (out?.numbers || []).slice(0, 6).map((n, i) => ({ n, ...dip(R.cardAt(i, size)) })).filter((c) => c.n),
        medals: (out?.medals || []).map((m, i) => ({ tag: m?.tag || String(out.numbers[6 + i]), why: m?.why, name: T.MEDALS[read.medals[i]]?.[0] || (m && T.ROOMS[read.medals[i].slice(5)][0]), on: m?.tile && at(m.tile), ...dip(R.medalAt(i, size)) })).filter((m) => m.tag),
      });
      if (!w.isVisible()) w.showInactive();
    } catch (e) { log('temple2', e.message); } finally { busy = false; }
  }

  function apply() {
    if (on()) { if (!timer) timer = setInterval(tick, EVERY); } else stop();
  }
  function stop() { clearInterval(timer); timer = null; hide(); }
  return { apply, stop };
}

module.exports = { createTemple2 };
