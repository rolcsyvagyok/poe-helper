'use strict';
/**
 * Which window is in front (Windows only), through koffi and user32: so chat macros on F1-F5 only take
 * those keys while Path of Exile is the active window, and every other app keeps its F keys.
 */
let api;
function load() {
  if (api !== undefined) return api;
  api = null;
  if (process.platform !== 'win32') return api;
  try {
    const koffi = require('koffi');
    const u = koffi.load('user32.dll');
    api = {
      fg: u.func('intptr_t __stdcall GetForegroundWindow()'),
      cls: u.func('int __stdcall GetClassNameW(intptr_t hWnd, _Out_ uint16_t *buf, int n)'),
      title: u.func('int __stdcall GetWindowTextW(intptr_t hWnd, _Out_ uint16_t *buf, int n)'),
    };
    try {
      const RECT = koffi.struct('PH_RECT', { left: 'int32', top: 'int32', right: 'int32', bottom: 'int32' });
      const POINT = koffi.struct('PH_POINT', { x: 'int32', y: 'int32' });
      api.find = u.func('intptr_t __stdcall FindWindowW(str16 cls, str16 name)');
      api.client = u.func('bool __stdcall GetClientRect(intptr_t hWnd, _Out_ PH_RECT *r)');
      api.toScreen = u.func('bool __stdcall ClientToScreen(intptr_t hWnd, _Inout_ PH_POINT *p)');
      api.iconic = u.func('bool __stdcall IsIconic(intptr_t hWnd)');
      api.winRect = u.func('bool __stdcall GetWindowRect(intptr_t hWnd, _Out_ PH_RECT *r)');
      void RECT; void POINT;
    } catch { /* no window rect: the stream window shows the whole screen */ }
    try { api.mouse = u.func('void __stdcall mouse_event(uint32 flags, uint32 dx, uint32 dy, uint32 data, uintptr_t extra)'); } catch { /* no clicks */ }
  } catch { api = null; }
  return api;
}
const read = (fn, hwnd) => { const b = new Uint16Array(256); const n = fn(hwnd, b, 256); return n > 0 ? String.fromCharCode(...b.subarray(0, n)) : ''; };

/** True when Path of Exile's window is in front; null when it can't be told (not Windows, no koffi). */
function poeInFront() {
  const a = load();
  if (!a) return null;
  try {
    const h = a.fg();
    if (!h) return false;
    return read(a.cls, h) === 'POEWindowClass' || /^Path of Exile( 2)?$/.test(read(a.title, h));
  } catch { return null; }
}

const GAMES = { poe1: 'Path of Exile', poe2: 'Path of Exile 2' }; // the two games' window titles
/** Which game is in front and which are running: { front: 'poe1' | 'poe2' | null, open: [...] }. */
function poeGames() {
  const a = load();
  if (!a?.find) return { front: null, open: [] };
  try {
    const ids = Object.keys(GAMES);
    const h = a.fg();
    // the window class too: a folder or a browser tab can be called "Path of Exile 2"
    const title = h && read(a.cls, h) === 'POEWindowClass' ? read(a.title, h) : '';
    return { front: ids.find((g) => GAMES[g] === title) || null, open: ids.filter((g) => a.find('POEWindowClass', GAMES[g])) };
  } catch { return { front: null, open: [] }; }
}
/** The game being played when it isn't the one the app is switched to (mode), else null. */
function wrongGame({ front, open }, mode) {
  if (front) return front === mode ? null : front;
  return open.length && !open.includes(mode) ? open[0] : null;
}

/** The game's picture on screen in physical pixels {x, y, width, height}, or null (not running, minimised, unknown). */
function poeRect() {
  const a = load();
  if (!a?.find) return null;
  try {
    const h = a.find('POEWindowClass', null);
    if (!h || a.iconic(h)) return null;
    const r = {};
    if (!a.client(h, r)) return null;
    const p = { x: 0, y: 0 };
    if (!a.toScreen(h, p)) return null;
    const width = r.right - r.left; const height = r.bottom - r.top;
    return width > 50 && height > 50 ? { x: p.x, y: p.y, width, height } : null;
  } catch { return null; }
}

/** The active window's rectangle in physical pixels {x, y, width, height}, or null. */
function frontRect() {
  const a = load();
  if (!a?.winRect) return null;
  try {
    const h = a.fg();
    const r = {};
    if (!h || !a.winRect(h, r)) return null;
    return { x: r.left, y: r.top, width: r.right - r.left, height: r.bottom - r.top };
  } catch { return null; }
}

/** One left click where the mouse is (Windows). */
function leftClick() {
  const a = load();
  if (!a?.mouse) return false;
  a.mouse(0x0002, 0, 0, 0, 0); // left down
  a.mouse(0x0004, 0, 0, 0, 0); // left up
  return true;
}

let gdi;
/** The game's own picture, without anything drawn over it: { w, h, data (BGRA) }, or null. */
function poeShot() {
  const a = load();
  if (!a?.find) return null;
  let h; let dc; let mem; let bmp; let old;
  try {
    if (!gdi) {
      const koffi = require('koffi');
      const u = koffi.load('user32.dll'); const g = koffi.load('gdi32.dll');
      gdi = {
        getDC: u.func('intptr_t __stdcall GetDC(intptr_t hWnd)'), releaseDC: u.func('int __stdcall ReleaseDC(intptr_t hWnd, intptr_t dc)'),
        print: u.func('bool __stdcall PrintWindow(intptr_t hWnd, intptr_t dc, uint32 flags)'),
        memDC: g.func('intptr_t __stdcall CreateCompatibleDC(intptr_t dc)'), bitmap: g.func('intptr_t __stdcall CreateCompatibleBitmap(intptr_t dc, int w, int h)'),
        select: g.func('intptr_t __stdcall SelectObject(intptr_t dc, intptr_t o)'), del: g.func('bool __stdcall DeleteObject(intptr_t o)'), delDC: g.func('bool __stdcall DeleteDC(intptr_t dc)'),
        bits: g.func('int __stdcall GetDIBits(intptr_t dc, intptr_t bmp, uint32 start, uint32 lines, _Out_ uint8_t *bits, _Inout_ uint8_t *info, uint32 usage)'),
      };
    }
    const r = poeRect();
    h = a.find('POEWindowClass', null);
    if (!r || !h) return null;
    dc = gdi.getDC(h); mem = gdi.memDC(dc); bmp = gdi.bitmap(dc, r.width, r.height); old = gdi.select(mem, bmp);
    if (!gdi.print(h, mem, 3)) return null; // the window's inside, drawn by the graphics card
    gdi.select(mem, old); old = null; // GetDIBits wants it out of the DC
    const info = Buffer.alloc(64); // BITMAPINFOHEADER: 32 bit, top row first
    info.writeInt32LE(40, 0); info.writeInt32LE(r.width, 4); info.writeInt32LE(-r.height, 8); info.writeInt16LE(1, 12); info.writeInt16LE(32, 14);
    const data = Buffer.alloc(r.width * r.height * 4);
    return gdi.bits(mem, bmp, 0, r.height, data, info, 0) === r.height ? { w: r.width, h: r.height, data } : null;
  } catch { return null; } finally {
    try { if (old) gdi.select(mem, old); if (bmp) gdi.del(bmp); if (mem) gdi.delDC(mem); if (dc) gdi.releaseDC(h, dc); } catch { /* nothing to free */ }
  }
}

module.exports = { GAMES, poeShot, poeInFront, poeGames, wrongGame, poeRect, frontRect, leftClick };
