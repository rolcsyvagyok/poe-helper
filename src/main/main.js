'use strict';
const { app, BrowserWindow, globalShortcut, clipboard, ipcMain, screen, Tray, Menu, nativeImage, shell, safeStorage, Notification, dialog, session, utilityProcess, desktopCapturer, net } = require('electron');
// The stream window keeps drawing while it sits behind the game (Chromium would stop drawing a covered window,
// and Discord would then share a frozen picture).
app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion');
const path = require('path');
const fs = require('fs');
const { createServices } = require('./services');
const { ICON_TINTS, tintBitmap } = require('../core/icon-tint');

// ---------- poelab through Chromium ----------
// poelab is behind Cloudflare, which turns some plain requests away (403), e.g. on a new network.
// Then the page is opened in a hidden window, like any browser would, and the picture is fetched with
// the same session (Cloudflare's pass is a cookie, kept in its own partition). If Cloudflare wants a
// click ("Verify you are human"), the window shows itself so you can do it, then closes.
const LAB_PARTITION = 'persist:poelab';
const labWait = (ms) => new Promise((r) => setTimeout(r, ms));
const isChallenge = (html) => /cf-challenge|challenge-platform|Just a moment|Verify you are human|cf-turnstile/i.test(html) && !/wp-content\/labfiles/i.test(html);
// The installed app and a copy run from the source folder get their own taskbar identity, so Windows
// never mixes up their icons
const APP_ID = app.isPackaged ? 'dev.poehelper.app' : 'dev.poehelper.app.source';
const labBrowser = {
  async text(url) {
    if (!/^https:\/\/www\.poelab\.com\//.test(url)) throw new Error('Only poelab pages are opened this way.');
    const win = new BrowserWindow({ show: false, width: 520, height: 640, title: 'poelab check', autoHideMenuBar: true,
      webPreferences: { partition: LAB_PARTITION, sandbox: true, contextIsolation: true, nodeIntegration: false } });
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    try {
      await win.loadURL(url).catch(() => {});
      const start = Date.now();
      let shown = false;
      while (Date.now() - start < 120000) {
        if (win.isDestroyed()) throw new Error('The poelab check window was closed.');
        const html = await win.webContents.executeJavaScript('document.documentElement.outerHTML').catch(() => '');
        if (html && !isChallenge(html)) return html;
        if (!shown && Date.now() - start > 8000) { shown = true; win.show(); win.focus(); }
        await labWait(700);
      }
      throw new Error('poelab\'s Cloudflare check didn\'t finish. Open poelab.com once in your browser, then try again.');
    } finally { if (!win.isDestroyed()) win.destroy(); }
  },
  async buffer(url, referer) {
    if (!/^https:\/\/www\.poelab\.com\//.test(url)) throw new Error('Only poelab pictures are loaded this way.');
    const r = await session.fromPartition(LAB_PARTITION).fetch(url, { headers: referer ? { Referer: referer } : {} });
    if (!r.ok) throw new Error(`poelab's picture answered ${r.status}`);
    return Buffer.from(await r.arrayBuffer());
  },
};
const { isPoeItemText } = require('../core/item-parser');
const keysMod = require('./keys');
const { sendCopy, hasKeySender, onMouse, stopHook } = keysMod;
const { createChatMacros } = require('./chat-macros');
let chatMacros = null;
const { AuthError } = require('../core/ggg');
const Hotkey = require('../renderer/hotkey');

if (!app.requestSingleInstanceLock()) {
  app.quit();
  process.exit(0);
}

let services;
let mainWin = null;
let overlay = null;
let tray = null;
let clipboardTimer = null;
let lastClipboard = '';
let suppressClipboardUntil = 0;
let quitting = false;
let updater = null;

const secrets = {
  encrypt(s) {
    if (!s) return null;
    if (safeStorage.isEncryptionAvailable()) return 'enc:' + safeStorage.encryptString(s).toString('base64');
    return 'plain:' + Buffer.from(s).toString('base64');
  },
  decrypt(v) {
    if (!v) return null;
    try {
      if (v.startsWith('enc:')) return safeStorage.decryptString(Buffer.from(v.slice(4), 'base64'));
      if (v.startsWith('plain:')) return Buffer.from(v.slice(6), 'base64').toString('utf8');
    } catch { /* fallthrough */ }
    return null;
  },
};

// a small log next to the settings (poe-helper.log), for finding out what went wrong; never holds the POESESSID
let logFile = null;
function log(...a) {
  console.log('[poe-helper]', ...a);
  try {
    if (!logFile) logFile = path.join(app.getPath('userData'), 'poe-helper.log');
    const line = `${new Date().toISOString()} ${a.map((x) => (x instanceof Error ? x.message : typeof x === 'string' ? x : JSON.stringify(x))).join(' ')}`.replace(/POESESSID=?[0-9a-f]{20,}/gi, 'POESESSID=…').slice(0, 2000);
    if ((fs.statSync(logFile, { throwIfNoEntry: false })?.size || 0) > 1024 * 1024) fs.renameSync(logFile, logFile + '.old');
    fs.appendFileSync(logFile, line + '\n');
  } catch { /* logging must never break the app */ }
}

// ---------------- error log ----------------
// Crashes and errors go to poe-helper-errors.log (next to poe-helper.log) with their stack, so a crash
// can be traced afterwards. One line in poe-helper.log points to it. Never holds the POESESSID.
let errFile = null;
const errSeen = new Map(); // the same error over and over is written once a minute
function redact(s) {
  return String(s).replace(/POESESSID=?[0-9a-f]{20,}/gi, 'POESESSID=…').replace(/\b[0-9a-f]{32}\b/gi, '…');
}
function logError(where, err, extra) {
  try {
    const msg = err instanceof Error ? err.message : typeof err === 'string' ? err : JSON.stringify(err);
    const key = `${where}|${msg}`;
    const now = Date.now();
    if (now - (errSeen.get(key) || 0) < 60000) return;
    errSeen.set(key, now);
    if (errSeen.size > 200) errSeen.clear();
    log('ERROR', where, msg, '(details in poe-helper-errors.log)');
    if (!errFile) errFile = path.join(app.getPath('userData'), 'poe-helper-errors.log');
    const stack = err instanceof Error && err.stack ? err.stack : '';
    let ver = '';
    try { ver = app.getVersion(); } catch { /* ignore */ }
    const body = redact([`${new Date().toISOString()} v${ver} ${where}: ${msg}`, extra ? `  ${typeof extra === 'string' ? extra : JSON.stringify(extra)}` : '', stack ? stack.split('\n').slice(1, 15).join('\n') : ''].filter(Boolean).join('\n')).slice(0, 8000);
    if ((fs.statSync(errFile, { throwIfNoEntry: false })?.size || 0) > 512 * 1024) fs.renameSync(errFile, errFile + '.old');
    fs.appendFileSync(errFile, body + '\n\n');
  } catch { /* logging must never break the app */ }
}
process.on('uncaughtException', (e) => logError('main process error', e));
process.on('unhandledRejection', (e) => logError('main process promise error', e));
app.on('render-process-gone', (_e, wc, d) => {
  let page = '';
  try { page = wc.getTitle() || wc.getURL().split(/[\\/]/).pop(); } catch { /* ignore */ }
  logError('window crashed', `${d.reason} (exit code ${d.exitCode})`, page ? `window: ${page}` : '');
});
app.on('child-process-gone', (_e, d) => {
  if (d.reason === 'clean-exit') return;
  logError('helper process stopped', `${d.type}${d.name ? ' ' + d.name : ''}: ${d.reason} (exit code ${d.exitCode})`);
});
app.on('browser-window-created', (_e, win) => {
  let since = 0;
  win.on('unresponsive', () => { since = Date.now(); logError('window not responding', win.getTitle() || 'window'); });
  win.on('responsive', () => { if (since) log('window responds again after', Math.round((Date.now() - since) / 1000), 's'); since = 0; });
});

// running.flag is there while the app runs; if it is still there at start, the last run didn't close normally
let runFlag = null;
function markRunning() {
  try {
    runFlag = path.join(app.getPath('userData'), 'running.flag');
    const last = fs.existsSync(runFlag) ? fs.readFileSync(runFlag, 'utf8') : null;
    if (last) logError('last run did not close normally', 'crash, freeze or forced stop', `it started ${last}`);
    fs.writeFileSync(runFlag, `${new Date().toISOString()} v${app.getVersion()}`);
  } catch { /* ignore */ }
}
function markClosed() { try { if (runFlag) fs.rmSync(runFlag, { force: true }); } catch { /* ignore */ } }

// ---------------- windows ----------------

function createMainWindow() {
  mainWin = new BrowserWindow({
    width: 1180,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#16181d',
    title: services?.settings?.get('game') === 'poe2' ? 'PoE2 Helper' : 'PoE1 Helper',
    icon: path.join(__dirname, '..', '..', 'assets', process.platform === 'win32' ? 'icon.ico' : 'icon.png'),
    autoHideMenuBar: true,
    show: false,
    webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  mainWin.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'), app.isPackaged ? {} : { query: { qa: '1' } });
  // Started with Windows: stay in the tray until you open it.
  // after an update restarts the app (often mid-game) the window shows without taking the focus from the game,
  // or the next price check's copy keys would go to the app ("The game didn't copy an item")
  mainWin.once('ready-to-show', () => { if (process.argv.includes('--hidden')) return; if (process.argv.includes('--updated')) mainWin.showInactive(); else mainWin.show(); });
  // the window's X: ask whether to quit or keep running in the tray, unless you said "don't ask again" (closeAction)
  let asking = false;
  mainWin.on('close', (e) => {
    if (quitting) return;
    e.preventDefault();
    const choice = services?.settings.get('closeAction');
    if (choice === 'quit') { quitting = true; app.quit(); return; }
    if (choice === 'tray' || asking) { if (choice === 'tray') hideToTray(); return; }
    asking = true;
    dialog.showMessageBox(mainWin, {
      type: 'question', title: 'Close PoE Helper', message: 'Quit PoE Helper, or keep it running in the tray?',
      detail: 'In the tray, Alt+E and the other hotkeys keep working. Click the tray icon to open the window again.',
      buttons: ['Keep in tray', 'Quit', 'Cancel'], defaultId: 0, cancelId: 2, noLink: true, checkboxLabel: "Don't ask again (change it in Settings)",
    }).then(({ response, checkboxChecked }) => {
      asking = false;
      if (response === 2) return;
      if (checkboxChecked) services?.settings.set('closeAction', response === 1 ? 'quit' : 'tray');
      if (response === 1) { quitting = true; app.quit(); } else hideToTray();
    }).catch(() => { asking = false; });
  });
  mainWin.on('minimize', (e) => {
    if (services?.settings.get('minimizeToTray')) { e.preventDefault(); hideToTray(); }
  });
  // Windows sometimes drops the taskbar icon after the window was hidden to the tray: set it again
  // Windows shutting down or signing out ends the app without a normal quit: that isn't a crash
  mainWin.on('session-end', () => { log('Windows is shutting down or signing out'); markClosed(); });
  mainWin.on('show', () => applyAppIcon());
  mainWin.on('restore', () => applyAppIcon());
  taskbarIcon();
  lockNavigation(mainWin);
}

function createOverlay() {
  overlay = new BrowserWindow({
    title: 'PoE Helper price check', // the name OBS's Window Capture lists
    width: 400,
    height: 300,
    frame: false,
    transparent: true,
    resizable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    show: false,
    focusable: true,
    hasShadow: false,
    webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  overlay.setAlwaysOnTop(true, 'screen-saver');
  overlay.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  overlay.loadFile(path.join(__dirname, '..', 'renderer', 'overlay.html'));
  overlay.on('blur', () => {
    // a popup you have used (mouse went into it, you dragged it or pinned it) stays until Esc or ✕
    if (!overlayKept && services.settings.get('overlayCloseOnMouseAway') !== false && !overlay.webContents.isDevToolsOpened()) overlay.hide();
  });
  // dragged by its header: keep it open and open the next one in the same place
  let saveTimer = null;
  overlay.on('move', () => {
    if (Date.now() < ignoreMoveUntil || !overlay.isVisible()) return;
    keepOverlay();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { const [x, y] = overlay.getPosition(); services.settings.set('overlayPos', { x, y }); }, 300);
  });
  overlay.on('hide', onOverlayHidden);
  lockNavigation(overlay);
}

function lockNavigation(win) {
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.setWindowOpenHandler(({ url }) => {
    openExternal(url);
    return { action: 'deny' };
  });
}

function openExternal(url) {
  try {
    const u = new URL(url);
    const ok = u.protocol === 'https:' && /(^|\.)(pathofexile\.com|poe\.ninja|github\.com|poewiki\.net|poe2wiki\.net|poe2db\.tw|filterblade\.xyz|poelab\.com|pobb\.in|pob\.codes|poeatlasplanner\.com|maxroll\.gg|mobalytics\.gg|claude\.com|youtube\.com|docs\.google\.com)$/.test(u.hostname);
    if (ok) shell.openExternal(u.toString());
  } catch { /* ignore */ }
}

let overlayKept = false;
let ignoreMoveUntil = 0;
function keepOverlay(on = true) {
  if (overlayKept === on) return;
  overlayKept = on;
  overlay?.webContents.send('overlay:kept', on);
}

/** Where the popup goes for the mouse at pt: where you last dragged it, else beside the item. */
function overlayPlace(pt) {
  const d = screen.getDisplayNearestPoint(pt).workArea;
  const [w, h] = overlay.getSize();
  const saved = services.settings.get('overlayPos');
  let x;
  let y;
  if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) {
    // where you last dragged it
    ({ x, y } = saved);
  } else {
    // Prefer the side of the screen away from the item (PoE inventory is on the right)
    x = pt.x > d.x + d.width / 2 ? pt.x - w - 24 : pt.x + 24;
    y = pt.y - 40;
  }
  x = Math.max(d.x + 8, Math.min(x, d.x + d.width - w - 8));
  y = Math.max(d.y + 8, Math.min(y, d.y + d.height - h - 8));
  return { x, y, w, h };
}

/** How big the price check is drawn (Settings → Price check size): 1 is its 440 px width. */
const overlayScale = () => Math.max(1, Math.min(2, Number(services.settings.get('overlayScale')) || 1));

function showOverlayAtCursor(payload) {
  if (!overlay) return;
  ignoreMoveUntil = Date.now() + 400;
  overlay.setBounds({ ...overlay.getBounds(), width: Math.round(440 * overlayScale()) });
  const pt = screen.getCursorScreenPoint();
  const { x, y } = overlayPlace(pt);
  ignoreMoveUntil = Date.now() + 400;
  keepOverlay(false);
  overlay.setPosition(Math.round(x), Math.round(y));
  overlay.webContents.send('overlay:show', { ...payload, scale: overlayScale() });
  // Show without taking focus, so the game keeps it: hover the next item and press the hotkey again.
  overlay.showInactive();
  armOverlayClose(pt);
}

// ---------------- popup closing: Esc, or a click elsewhere (never just moving the mouse) ----------------
let overlayAnchor = null;
let overlayShownAt = 0;
let escRegistered = false;
let lastMouseCheck = 0;

function armOverlayClose(pt) {
  overlayAnchor = pt;
  overlayShownAt = Date.now();
  if (!escRegistered) {
    try { escRegistered = globalShortcut.register('Escape', () => overlay?.hide()); } catch { escRegistered = false; }
  }
}

function onOverlayHidden() {
  overlayAnchor = null;
  if (escRegistered) { try { globalShortcut.unregister('Escape'); } catch { /* ignore */ } escRegistered = false; }
}

function watchMouseForOverlay() {
  onMouse((kind) => {
    if (!overlay?.isVisible() || !overlayAnchor || Date.now() - overlayShownAt < 300) return;
    if (!services.settings.get('overlayCloseOnMouseAway')) return;
    if (kind === 'move' && Date.now() - lastMouseCheck < 50) return;
    lastMouseCheck = Date.now();
    const p = screen.getCursorScreenPoint(); // DIP coordinates, same as the window bounds
    const b = overlay.getBounds();
    const pad = 24;
    const inside = p.x >= b.x - pad && p.x <= b.x + b.width + pad && p.y >= b.y - pad && p.y <= b.y + b.height + pad;
    // once the mouse has been on the popup it stays open: you can read it, tick mods, drag it
    if (inside && p.x >= b.x && p.x <= b.x + b.width && p.y >= b.y && p.y <= b.y + b.height) keepOverlay();
    if (kind === 'down' && !inside && !overlayKept) overlay.hide();
  });
}

// ---------------- price check ----------------

/** Copies the item under the mouse in game (Ctrl+C, or Ctrl+Alt+C for mod tiers); without the key sender, uses what you copied yourself. */
async function copyItemFromGame({ advanced = false, accelerator = '' } = {}) {
  const before = clipboard.readText();
  let text = null;
  if (hasKeySender()) {
    clipboard.writeText('');
    suppressClipboardUntil = Date.now() + 1500;
    const tryCopy = async (adv) => {
      await sendCopy({ advanced: adv, held: Hotkey.parse(accelerator).mods });
      // Poll for the game to fill the clipboard (usually < 100ms)
      const start = Date.now();
      while (Date.now() - start < 800) { // a slow frame can delay the game's copy
        const t = clipboard.readText();
        if (t && isPoeItemText(t)) return t;
        await new Promise((r) => setTimeout(r, 20));
      }
      return null;
    };
    text = await tryCopy(advanced);
    // some windows (the Divine Font in the Labyrinth, vendors' previews) only take a plain Ctrl+C
    if (!text && advanced) { suppressClipboardUntil = Date.now() + 1500; text = await tryCopy(false); }
    // one more go: the game may have missed the keys during a slow frame or a loading hitch
    if (!text) { suppressClipboardUntil = Date.now() + 1500; text = await tryCopy(advanced); if (text) log('price check: copied on the second try'); }
    if (services.settings.get('restoreClipboard')) clipboard.writeText(text && before === '' ? text : before);
    lastClipboard = clipboard.readText();
  }
  // Without the key sender, the item you copied yourself is used. With it, an old copy is never used:
  // it would price the last item you copied, not the one under the mouse (Wickerman parts can't be copied).
  if (!text && !hasKeySender() && isPoeItemText(before)) text = before;
  return text;
}

async function priceCheck({ advanced = false, accelerator = '', compare = false } = {}) {
  // If you clicked into the popup (or the app's window has the focus, e.g. right after an update restarted it),
  // give the focus back first, so the copy keys go to the game, not to the app.
  const focused = BrowserWindow.getFocusedWindow();
  if (focused) {
    if (focused === overlay) overlay.hide(); else focused.blur();
    await new Promise((r) => setTimeout(r, 150));
  }
  // the popup shows at once (loading) instead of after the game's copy, unless it would cover the item:
  // the game copies only the item the mouse is over
  if (overlay && !overlay.isDestroyed()) {
    const pt = screen.getCursorScreenPoint(); const r = overlayPlace(pt);
    if (!(pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h)) showOverlayAtCursor({ loading: true });
  }
  let text = null;
  try { text = await copyItemFromGame({ advanced, accelerator }); } catch (e) { log('price check: copy failed', e.message); }
  if (!text) {
    log('price check: no item copied', hasKeySender() ? '' : '(no key sender)');
    showOverlayAtCursor({ error: hasKeySender() ? 'The game didn\'t copy an item. Hover it and press the hotkey again. Some items can\'t be copied at all.' : 'Press Ctrl+C on an item first (automatic copy needs uiohook-napi).' });
    return;
  }
  await runPriceCheck(text, { compare });
}

/** The PoB item tester hotkey: copies the item in game and opens it on the Path of Building page. */
async function pobTestHotkey(accelerator) {
  const text = await copyItemFromGame({ accelerator });
  if (!text) { notify(hasKeySender() ? 'Hover an item in game and press the item tester hotkey again.' : 'Press Ctrl+C on an item first.'); return; }
  mainWin?.show();
  mainWin?.focus();
  mainWin?.webContents.send('app:goto', { page: 'pob', tab: 'test', text });
}

// the app is switched to the other game: said once each time that game is started (on the game when it is in front),
// and on every price check in it, as that would look the item up in the wrong game
let gameWarned = null;
function checkGame() {
  const fg = require('./foreground');
  const games = fg.poeGames(); const mode = services.gameNow();
  if (gameWarned === mode || !games.open.includes(gameWarned)) gameWarned = null;
  const other = fg.wrongGame(games, mode);
  if (!other || other === gameWarned) return;
  gameWarned = other;
  log('wrong game: switched to', mode, 'but open is', other);
  if (games.front) showOverlayAtCursor({ wrongGame: other });
  else notify(`${fg.GAMES[other]} is open, but PoE Helper is set to ${other === 'poe2' ? 'PoE1' : 'PoE2'}. Switch it at the top of the app.`);
}

async function runPriceCheck(text, { compare = false } = {}) {
  const { front } = require('./foreground').poeGames();
  if (front && front !== services.gameNow()) { gameWarned = front; showOverlayAtCursor({ wrongGame: front }); return; }
  showOverlayAtCursor({ loading: true });
  // the comparison only on its own hotkey and only when it's switched on: the normal price check never starts PoB
  const wantPob = compare && services.settings.get('pobCompareOn') !== false && /Rarity:\s*(Normal|Magic|Rare|Unique)/i.test(text) && !/^Rarity:\s*Unique[\s\S]*?\nMap Tier:/i.test(text);
  try {
    const poe2 = services.gameNow() === 'poe2';
    const result = poe2 ? await services.poe2.priceText(text) : await services.priceText(text);
    showOverlayAtCursor({ ...result, text, league: poe2 ? await services.poe2.getLeague() : await services.getLeague(), pob: wantPob ? { loading: true } : null });
    mainWin?.webContents.send('history:updated');
  } catch (e) {
    log('price check failed', e.message);
    showOverlayAtCursor({ error: e.message });
    return;
  }
  if (wantPob) {
    const r = await pobCompareFor(text);
    if (r.error) log('price check compare', r.error);
    overlay?.webContents.send('overlay:pob', r);
  }
}

/** Path of Building's tooltip and comparison for an item, against the build you last used on the PoB page. */
async function pobCompareFor(text) {
  text = require('../core/item-parser').plainItemText(text); // Path of Building reads the plain copy
  const st = services.settings.get('pob') || {};
  const file = [pobState().current, st.last?.file].find((f) => f && fs.existsSync(f));
  if (!file) return { error: services.gameNow() === 'poe2' ? 'Import your character in Path of Building PoE2 and save it, or pick a build on the Path of Building page.' : 'Pick a build on the Path of Building page first, or save a snapshot.' };
  try {
    // the price is already shown; PoB's part gives up after 30 s (PoB busy with a long job, or stuck)
    let timer;
    const late = new Promise((_, no) => { timer = setTimeout(() => no(new Error(`Path of Building is busy${pob?.lastOp ? ` (${pob.lastOp})` : ''}. Press the hotkey again in a moment.`)), 30000); });
    const r = await Promise.race([pobWith(file, () => pob.timeless('itemTooltip', { item: String(text).slice(0, 20000) })), late]).finally(() => clearTimeout(timer));
    return { r, build: path.basename(file, '.xml') };
  } catch (e) { return { error: e.message }; }
}

function startClipboardWatcher() {
  stopClipboardWatcher();
  if (!services.settings.get('clipboardMode')) return;
  lastClipboard = clipboard.readText();
  // Electron has no clipboard change event; a local 300ms poll costs nothing and makes no network calls.
  clipboardTimer = setInterval(() => {
    const t = clipboard.readText();
    if (t === lastClipboard) return;
    lastClipboard = t;
    if (Date.now() < suppressClipboardUntil) return;
    if (isPoeItemText(t)) runPriceCheck(t);
  }, 300);
}

// The PoB item tester takes every item you Ctrl+C in game (its own setting, apart from the price check's).
let pobClipTimer = null;
let pobClipLast = null;
function applyPobClipboard() {
  if (pobClipTimer) clearInterval(pobClipTimer);
  pobClipTimer = null;
  if ((services.settings.get('pob') || {}).watchClipboard === false) return;
  pobClipLast = clipboard.readText();
  pobClipTimer = setInterval(() => {
    const t = clipboard.readText();
    if (t === pobClipLast) return;
    pobClipLast = t;
    if (Date.now() < suppressClipboardUntil) return; // the price check hotkey's own copy
    if (isPoeItemText(t)) mainWin?.webContents.send('pob:copied', t);
  }, 300);
}

function stopClipboardWatcher() {
  if (clipboardTimer) clearInterval(clipboardTimer);
  clipboardTimer = null;
}

let hotkeyStatus = {};
let hotkeysPaused = false;

/** Registers the price check hotkeys. Status per hotkey: 'ok' | 'taken' | 'invalid' | 'off'. */
// the best-fossils search runs in its own process (src/main/craft-worker.js); only the newest request is answered
let craftWorker = null; let craftSeq = 0; const craftWaiting = new Map();
function bestFossilsInWorker(state, targets) {
  if (!craftWorker) {
    craftWorker = utilityProcess.fork(path.join(__dirname, 'craft-worker.js'), [], { serviceName: 'Crafting', stdio: 'ignore' });
    craftWorker.on('message', (m) => { const p = craftWaiting.get(m?.id); if (!p) return; craftWaiting.delete(m.id); if (m.error) p.reject(new Error(m.error)); else p.resolve(m.result); });
    craftWorker.on('exit', () => { craftWorker = null; for (const p of craftWaiting.values()) p.reject(new Error('The crafting search stopped. Try again.')); craftWaiting.clear(); });
  }
  const id = ++craftSeq;
  // an older search still waiting: it isn't needed any more
  for (const [k, p] of craftWaiting) { craftWaiting.delete(k); p.resolve(null); }
  return new Promise((resolve, reject) => { craftWaiting.set(id, { resolve, reject }); craftWorker.postMessage({ id, state, targets }); });
}

function registerHotkeys({ quiet = false } = {}) {
  globalShortcut.unregisterAll();
  escRegistered = false;
  hotkeyStatus = {};
  if (hotkeysPaused) return hotkeyStatus;
  const s = services.settings;
  const tryReg = (name, fn) => {
    const acc = Hotkey.normalize(s.get(name));
    if (!acc) { hotkeyStatus[name] = 'off'; return; }
    try {
      if (globalShortcut.register(acc, () => fn(acc))) hotkeyStatus[name] = 'ok';
      else {
        hotkeyStatus[name] = 'taken';
        if (!quiet) notify(`${Hotkey.label(acc)} is already used by another app. Pick another price check hotkey in Settings.`);
      }
    } catch (e) {
      hotkeyStatus[name] = 'invalid';
      if (!quiet) notify(`"${acc}" can't be used as a hotkey: ${e.message}`);
    }
  };
  // one price check hotkey; with "Compare items with my build" on it also shows what the item does to your build
  // copied with Ctrl+Alt+C (mod tiers, prefix/suffix, roll ranges), as Awakened PoE Trade does: the defaults use them
  tryReg('hotkeyPrice', (acc) => priceCheck({ advanced: true, accelerator: acc, compare: services.settings.get('pobCompareOn') !== false }));
  // the Labyrinth is PoE1's; PoE2 snapshots need the pathofexile.com login
  if (s.get('game') !== 'poe2') tryReg('hotkeyLab', () => toggleLab());
  if (s.get('game') !== 'poe2' || oauthNow().available) tryReg('hotkeySnapshot', () => pobSnapshotNotify('hotkey'));
  // the campaign guide is PoE2's
  if (s.get('game') === 'poe2') tryReg('hotkeyCampaign', () => toggleCampaign());
  tryReg('hotkeyPobTest', (acc) => pobTestHotkey(acc));
  // one click per press, only while the game is in front (anywhere else the key does nothing)
  const clickKey = (alt) => (acc) => {
    const fg = require('./foreground');
    if (fg.poeInFront() === false) return;
    const held = String(acc).split('+').slice(0, -1).map((m) => (/^(Command|Cmd|Control|Ctrl|CommandOrControl|CmdOrCtrl)$/i.test(m) ? 'Ctrl' : /^Option$/i.test(m) ? 'Alt' : m));
    keysMod.sendClick({ alt, held, click: fg.leftClick }).catch((e) => log('click hotkey', e.message));
  };
  tryReg('hotkeyAltClick', clickKey(true));
  tryReg('hotkeyClick', clickKey(false));
  if (overlay?.isVisible()) armOverlayClose(overlayAnchor || screen.getCursorScreenPoint());
  // unregisterAll above dropped the chat macro keys too
  if (!chatMacros) chatMacros = createChatMacros({ globalShortcut, clipboard, keys: keysMod, foreground: require('./foreground'), settings: s, log, onSend: () => { suppressClipboardUntil = Date.now() + 1500; } });
  hotkeyStatus.chatMacros = chatMacros.refresh().on ? 'ok' : 'off';
  return hotkeyStatus;
}

/** Start with Windows (opens quietly in the tray). */
function applyLoginItem() {
  if (process.platform !== 'win32' && process.platform !== 'darwin') return;
  const on = !!services.settings.get('startWithWindows');
  try {
    app.setLoginItemSettings({
      openAtLogin: on,
      path: process.execPath,
      // running from the folder (not the installer): Electron needs the app folder as an argument
      args: app.isPackaged ? ['--hidden'] : [app.getAppPath(), '--hidden'],
    });
  } catch (e) { log('login item', e.message); }
}

function notify(body) {
  log(body);
  if (Notification.isSupported()) new Notification({ title: 'PoE Helper', body }).show();
  mainWin?.webContents.send('toast', body);
}

// ---------------- tray ----------------

const DEFAULT_ICON = path.join(__dirname, '..', '..', 'assets', 'icon.png');
const customIconPath = () => path.join(app.getPath('userData'), 'app-icon.png');

// 'flask' is the default icon, 'classic' the earlier gold diamond; your own image overrides both
const ASSETS = path.join(__dirname, '..', '..', 'assets');
const iconStyle = () => (services?.settings.get('appIconStyle') === 'classic' ? 'classic' : 'flask');
const assetFile = (base, ext) => path.join(ASSETS, `${base}${iconStyle() === 'classic' ? '-classic' : ''}${ext}`);

// the flask's liquid follows the theme; the classic icon and your own picture stay as they are
const iconTint = () => (services && !services.settings.get('customAppIcon') && iconStyle() === 'flask' ? ICON_TINTS[services.settings.get('uiTheme')] : null);
function flaskImage(file) {
  const img = nativeImage.createFromBuffer(fs.readFileSync(path.join(ASSETS, file)));
  const tint = iconTint();
  if (!tint) return img;
  const { width, height } = img.getSize();
  return nativeImage.createFromBitmap(tintBitmap(img.toBitmap(), width, tint), { width, height });
}

/** Your own icon if you picked one (Settings → Tray and app icon), else the chosen built-in one. */
function appIconImage() {
  if (services?.settings.get('customAppIcon')) {
    const img = nativeImage.createFromPath(customIconPath());
    if (!img.isEmpty()) return img;
  }
  if (iconTint()) return flaskImage('icon.png');
  const img = nativeImage.createFromPath(assetFile('icon', '.png'));
  return img.isEmpty() ? nativeImage.createFromPath(DEFAULT_ICON) : img;
}

/** The tray gets its own close-cropped 16/32 px drawing (tray.png + tray@2x.png) unless you picked an icon. */
function trayImage() {
  if (iconTint()) {
    const t = flaskImage('tray.png');
    t.addRepresentation({ scaleFactor: 2, dataURL: flaskImage('tray@2x.png').toDataURL() });
    return t;
  }
  if (!services?.settings.get('customAppIcon')) {
    const t = nativeImage.createFromPath(assetFile('tray', '.png'));
    if (!t.isEmpty()) return t;
  }
  return appIconImage().resize({ width: 16, height: 16, quality: 'best' });
}

// An .ico from any picture: a PNG entry for 256 px and classic 32-bit bitmaps for the small sizes, because
// the taskbar and title bar can't always read PNG-compressed small icons (they show a blank square)
// (small: a version drawn for the small sizes)
function imageToIco(img, small = img) {
  const sizes = [256, 48, 32, 24, 16];
  const datas = sizes.map((s) => {
    const im = (s >= 256 ? img : small).resize({ width: s, height: s, quality: 'best' });
    if (s >= 256) return im.toPNG();
    const bgra = im.toBitmap(); // top-down BGRA rows
    const row = s * 4;
    const xor = Buffer.alloc(row * s);
    for (let y = 0; y < s; y++) bgra.copy(xor, (s - 1 - y) * row, y * row, (y + 1) * row); // bitmaps go bottom-up
    const and = Buffer.alloc(Math.ceil(s / 32) * 4 * s);
    const head = Buffer.alloc(40);
    head.writeUInt32LE(40, 0); head.writeInt32LE(s, 4); head.writeInt32LE(s * 2, 8);
    head.writeUInt16LE(1, 12); head.writeUInt16LE(32, 14); head.writeUInt32LE(xor.length + and.length, 20);
    return Buffer.concat([head, xor, and]);
  });
  const dir = Buffer.alloc(6 + 16 * sizes.length);
  dir.writeUInt16LE(1, 2); dir.writeUInt16LE(sizes.length, 4);
  let off = dir.length;
  sizes.forEach((s, i) => {
    const e = 6 + 16 * i;
    dir.writeUInt8(s % 256, e); dir.writeUInt8(s % 256, e + 1);
    dir.writeUInt16LE(1, e + 4); dir.writeUInt16LE(32, e + 6);
    dir.writeUInt32LE(datas[i].length, e + 8); dir.writeUInt32LE(off, e + 12);
    off += datas[i].length;
  });
  return Buffer.concat([dir, ...datas]);
}

/**
 * The taskbar takes its icon from a real file outside the app archive: the installed PoE Helper.exe (the
 * flask is built in), a copy of the classic icon or your own icon as an .ico, or assets/icon.ico when run
 * from the source folder. Without this, Windows sometimes shows the blank default icon.
 */
function taskbarIcon() {
  if (process.platform !== 'win32' || !mainWin || mainWin.isDestroyed()) return;
  let iconPath = app.isPackaged ? process.execPath : path.join(ASSETS, 'icon.ico');
  try {
    if (services?.settings.get('customAppIcon')) {
      const img = nativeImage.createFromPath(customIconPath());
      if (!img.isEmpty()) {
        iconPath = path.join(app.getPath('userData'), 'app-icon.ico');
        fs.writeFileSync(iconPath, imageToIco(img));
      }
    } else if (iconTint()) {
      iconPath = path.join(app.getPath('userData'), `app-icon-${services.settings.get('uiTheme')}.ico`);
      fs.writeFileSync(iconPath, imageToIco(appIconImage(), flaskImage('icon-small.png')));
    } else if (iconStyle() === 'classic') {
      iconPath = path.join(app.getPath('userData'), 'app-icon-classic.ico');
      fs.writeFileSync(iconPath, fs.readFileSync(path.join(ASSETS, 'icon-classic.ico')));
    }
  } catch { /* keep the app's icon */ }
  // Windows ignores the icon unless a relaunch command is set too; run from the source folder that is
  // electron.exe plus the app folder, the same thing the PoE Helper shortcut starts
  const relaunchCommand = app.isPackaged ? `"${process.execPath}"` : `"${process.execPath}" "${app.getAppPath()}"`;
  try {
    mainWin.setAppDetails({ appId: APP_ID, appIconPath: iconPath, appIconIndex: 0, relaunchCommand, relaunchDisplayName: 'PoE Helper' });
  } catch { /* older Windows */ }
  // and the window's own big and small icons, from the real file
  try { const img = nativeImage.createFromPath(iconPath === process.execPath ? assetFile('icon', '.ico') : iconPath); if (!img.isEmpty()) mainWin.setIcon(img); } catch { /* keep */ }
}

function applyAppIcon() {
  const img = appIconImage();
  taskbarIcon();
  if (tray) tray.setImage(trayImage());
  if (iconTint() && process.platform === 'win32') return; // taskbarIcon set the window's icon too
  if (mainWin && !img.isEmpty() && (iconTint() || services?.settings.get('customAppIcon'))) mainWin.setIcon(img.resize({ width: 256, height: 256, quality: 'best' }));
  else if (mainWin) mainWin.setIcon(assetFile('icon', process.platform === 'win32' ? '.ico' : '.png'));
}

function hideToTray() {
  mainWin?.hide();
  // say it once, so the window "disappearing" isn't a surprise
  if (!services.settings.get('trayHintShown')) {
    services.settings.set('trayHintShown', true);
    if (Notification.isSupported()) new Notification({ title: 'PoE Helper is still running', body: 'It\'s in the tray (bottom right, maybe under ^). Alt+E keeps working. Right-click the icon there to quit.' }).show();
  }
}

function createTray() {
  tray = new Tray(trayImage());
  tray.setToolTip(services?.settings?.get('game') === 'poe2' ? 'PoE2 Helper' : 'PoE1 Helper');
  rebuildTrayMenu();
  tray.on('click', () => mainWin.show());
}

function rebuildTrayMenu() {
  if (!tray) return;
  const ready = updater?.status().state === 'ready';
  const menu = Menu.buildFromTemplate([
    ...(ready ? [{ label: `Restart to update to ${updater.status().latest}`, click: () => { quitting = true; updater.install(); } }, { type: 'separator' }] : []),
    { label: 'Open PoE Helper', click: () => mainWin.show() },
    { label: 'Price check clipboard', click: () => runPriceCheck(clipboard.readText()) },
    { label: 'Take net worth snapshot', click: () => snapshotNow('tray') },
    { label: 'Stream window (for Discord)', click: () => openStreamWin() },
    ...(pobDirNow() && (services.gameNow() !== 'poe2' || oauthNow().loggedIn()) ? [{ label: 'Save Path of Building snapshot', click: () => pobSnapshotNotify('tray') }] : []),
    { type: 'separator' },
    { label: 'Quit', click: () => { quitting = true; app.quit(); } },
  ]);
  tray.setContextMenu(menu);
}

const isAuthError = (e) => e instanceof AuthError || /returned (401|403)/.test(String(e?.message || ''));
// The website login (POESESSID) ends when you log out on pathofexile.com or after a while. Say so once,
// and a click on the message opens the login window; the snapshot runs again right after you log in.
let loginExpiredShown = false;
function loginExpired() {
  if (loginExpiredShown) return;
  loginExpiredShown = true;
  const text = 'Your pathofexile.com login has expired, so stash tabs can\'t be read. Click here to log in again.';
  log(text);
  mainWin?.webContents.send('toast', text);
  if (!Notification.isSupported()) return;
  const n = new Notification({ title: 'PoE Helper: log in again', body: text });
  n.on('click', async () => {
    const r = await loginForSession();
    if (r?.ok) { loginExpiredShown = false; snapshotNow('login').catch(() => {}); }
  });
  n.show();
}

async function snapshotNow(reason) {
  try {
    const snap = await services.networth.takeSnapshot({ reason });
    mainWin?.webContents.send('networth:updated', snap);
    return snap;
  } catch (e) {
    if (isAuthError(e)) loginExpired(); else notify(`Snapshot failed: ${e.message}`);
    throw e;
  }
}

function applyAutoSnapshot() {
  const s = services.settings;
  services.networth.startAuto({
    minutes: s.get('autoSnapshotMin'),
    clientLogPath: s.get('clientLogPath'),
    // PoE1 stash value: not while PoE2 is chosen
    when: () => services.gameNow() !== 'poe2',
    onSnapshot: (snap) => mainWin?.webContents.send('networth:updated', snap),
    onError: (e) => (isAuthError(e) ? loginExpired() : notify(`Auto snapshot failed: ${e.message}`)),
  });
}

// Price watch for saved trade searches: every minute the searches that are due are run again (each has its
// own interval, 5 minutes at least); a listing at or under your price gives a notification, once per listing.
let tradeWatchTimer = null;
let tradeWatchBusy = false;
function startTradeWatch() {
  clearInterval(tradeWatchTimer);
  const run = async () => {
    // saved searches are PoE1's: none while PoE2 is chosen
    if (tradeWatchBusy || services.gameNow() === 'poe2') return;
    tradeWatchBusy = true;
    try {
      for (const r of await services.tradeWatchTick()) {
        const best = r.hits[0];
        const price = `${best.amount} ${best.currency}`;
        const body = `${r.entry.name}: ${r.hits.length > 1 ? `${r.hits.length} listings, cheapest ` : ''}${price}${best.name ? ` (${best.name})` : ''}. Click to open the trade site.`;
        log('trade watch hit', r.entry.name, price);
        if (Notification.isSupported()) {
          const n = new Notification({ title: 'PoE Helper: price reached', body });
          n.on('click', () => shell.openExternal(r.url));
          n.show();
        }
        mainWin?.webContents.send('toast', body);
      }
      mainWin?.webContents.send('trade:watched');
    } catch (e) { log('trade watch', e.message); } finally { tradeWatchBusy = false; }
  };
  tradeWatchTimer = setInterval(run, 60 * 1000);
  setTimeout(run, 30 * 1000);
}

// Automatic tiering: re-check prices hourly (poe.ninja refreshes about every 15 minutes, cached 20).
let autoTierTimer = null;
function applyAutoTier() {
  clearInterval(autoTierTimer);
  autoTierTimer = null;
  if (!services.autoTierWanted()) return;
  const run = async () => {
    try {
      const moves = await services.autoTierRun();
      if (moves.length) {
        notify(`Auto-tier moved ${moves.length} item${moves.length === 1 ? '' : 's'} to match current prices. Undo it on the Auto-tiering page.`);
        mainWin?.webContents.send('filter:rebuilt');
      }
    } catch (e) { log('auto-tier', e.message); }
  };
  setTimeout(run, 60 * 1000);
  autoTierTimer = setInterval(run, 60 * 60 * 1000);
}
// 3.30 threads: put into the fragment tiers by price once, a little after start (needs poe.ninja)
setTimeout(async () => {
  try {
    const moves = await services.tierThreads();
    if (moves.length) mainWin?.webContents.send('filter:rebuilt');
  } catch (e) { log('threads', e.message); }
}, 90 * 1000);
// unique collection: prices move, so the "every one collected and cheap" bases are worked out again every few hours
async function collectedTick() {
  try { if (Object.keys(services.settings.get('uniqueCollection') || {}).length) await services.refreshCollected(true); } catch (e) { log('collection', e.message); }
}
setTimeout(collectedTick, 2 * 60 * 1000);
setInterval(collectedTick, 3 * 60 * 60 * 1000);
// My collection: tick new uniques from your Unique stash tab (through PoE Ladder, not GGG) every few hours (Off in My collection)
async function collectionAutoTick() {
  try {
    if (services.gameNow() === 'poe2') return;
    const hours = Number(services.settings.get('collectAutoHours') ?? 3);
    if (!(hours > 0) || !String(services.settings.get('accountName') || '').trim()) return;
    if (Date.now() - (services.settings.get('collectAutoAt') || 0) < hours * 60 * 60 * 1000) return;
    services.settings.set('collectAutoAt', Date.now());
    const r = await services.collectionFromStash();
    if (r.added?.length) {
      notify(`My collection: ${r.added.length} new unique${r.added.length === 1 ? '' : 's'} ticked from your Unique stash tab.`);
      mainWin?.webContents.send('filter:rebuilt');
    }
  } catch (e) { log('collection auto', e.message); }
}
setTimeout(collectionAutoTick, 3 * 60 * 1000);
setInterval(collectionAutoTick, 15 * 60 * 1000);

function applyFilterWatch() {
  if (services.settings.get('autoWatchFilter') && services.filters.basePath()) {
    services.filters.watch((target) => {
      mainWin?.webContents.send('filter:rebuilt', target);
      notify('Your base filter changed, so the (helper) filter was rebuilt with your overrides.');
    });
  } else services.filters.unwatch();
}

// ---------------- POESESSID by logging in ----------------
// Opens the official login page in a separate, locked-down window (no app code runs in it). You log in
// yourself; once pathofexile.com takes you to your account page, the session cookie is read from that
// window, stored encrypted like a pasted one, and the window closes. The app never sees your password.
// ---------------- stream window ----------------
// Discord can share one app window, and then the price check (its own window on top of the game) isn't in
// it. This window shows the game's part of the screen, popups included, so you share this one instead.
let streamWin = null;
let temple2 = null; // the PoE2 Temple Console overlay (temple2.js)
let rewards2 = null; // the PoE2 reward overlay (rewards2.js)
let deathClips = null; // the last seconds before a death, saved as a video (death-clips.js)
const clipsDir = () => path.join(app.getPath('videos'), 'PoE Helper deaths');
function openStreamWin() {
  if (streamWin && !streamWin.isDestroyed()) { streamWin.show(); streamWin.focus(); return; }
  const b = services.settings.get('streamWinBounds');
  streamWin = new BrowserWindow({
    width: b?.width || 1280, height: b?.height || 720, x: b?.x, y: b?.y, minWidth: 320, minHeight: 180,
    title: 'PoE Helper stream', backgroundColor: '#000000', autoHideMenuBar: true, show: true,
    webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false },
  });
  // getDisplayMedia (used if the older desktop capture call isn't there): the game's screen, no picker
  try {
    streamWin.webContents.session.setDisplayMediaRequestHandler(async (req, cb) => {
      try {
        const s = await streamSource();
        const all = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 0, height: 0 } });
        const v = all.find((x) => x.id === s?.id) || all[0];
        if (!v) return cb({});
        cb({ video: v });
      } catch { cb({}); }
    });
  } catch (e) { log('stream', e.message); }
  streamWin.loadFile(path.join(__dirname, '..', 'renderer', 'stream.html'));
  let t = null;
  const save = () => { clearTimeout(t); t = setTimeout(() => { if (streamWin && !streamWin.isDestroyed()) services.settings.set('streamWinBounds', streamWin.getBounds()); }, 400); };
  streamWin.on('move', save);
  streamWin.on('resize', save);
  streamWin.on('closed', () => { streamWin = null; });
}
/** The screen the game is on (as a capture source) and the game's area in that screen's pixels. */
async function streamSource() {
  const rect = require('./foreground').poeRect(); // physical pixels
  const displays = screen.getAllDisplays();
  let disp = screen.getPrimaryDisplay();
  if (rect) {
    const dip = process.platform === 'win32' ? screen.screenToDipRect(null, rect) : rect;
    disp = screen.getDisplayMatching(dip) || disp;
  }
  const sources = await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 0, height: 0 } });
  const src = sources.find((x) => String(x.display_id) === String(disp.id)) || sources[0];
  if (!src) return null;
  const phys = process.platform === 'win32' ? screen.dipToScreenRect(null, disp.bounds) : { ...disp.bounds, width: disp.bounds.width * disp.scaleFactor, height: disp.bounds.height * disp.scaleFactor };
  const crop = rect ? { x: rect.x - phys.x, y: rect.y - phys.y, width: rect.width, height: rect.height, screenW: phys.width, screenH: phys.height } : null;
  return { id: src.id, crop, game: !!rect, displays: displays.length };
}

// ---------------- daily lab overlay ----------------
// One small always-on-top window: the hotkey opens it on a difficulty picker (1-4 or a click), it then
// shows poelab's layout for today. The same hotkey (or Esc, or ✕) hides it again.
let labWin = null;
function createLabWin() {
  const b = services.settings.get('labOverlayBounds');
  const area = screen.getPrimaryDisplay().workArea;
  labWin = new BrowserWindow({
    width: b?.width || 980, height: b?.height || 560,
    x: b?.x ?? Math.round(area.x + (area.width - 980) / 2), y: b?.y ?? area.y + 40,
    minWidth: 360, minHeight: 220,
    frame: false, transparent: false, backgroundColor: '#16181d', resizable: true, skipTaskbar: true, alwaysOnTop: true, show: false, hasShadow: true,
    title: 'Daily lab',
    webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  labWin.setAlwaysOnTop(true, 'screen-saver');
  labWin.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  labWin.setOpacity(Math.min(1, Math.max(0.3, Number(services.settings.get('labOpacity')) || 1)));
  labWin.loadFile(path.join(__dirname, '..', 'renderer', 'lab.html'));
  let t = null;
  const save = () => { clearTimeout(t); t = setTimeout(() => { if (labWin && !labWin.isDestroyed()) services.settings.set('labOverlayBounds', labWin.getBounds()); }, 400); };
  labWin.on('move', save);
  labWin.on('resize', save);
  labWin.on('closed', () => { labWin = null; });
}
/** Hotkey: hidden -> show the picker; shown -> hide. diff given: show that layout straight away. */
function toggleLab(diff = null) {
  if (!labWin || labWin.isDestroyed()) createLabWin();
  if (!diff && labWin.isVisible()) { labWin.hide(); return; }
  // your favourite lab opens straight away; without one you pick each time
  if (!diff && services.settings.get('labFavorite')) diff = services.settings.get('labFavorite');
  const send = () => labWin.webContents.send('lab:pick', { diff, last: services.settings.get('labLast') });
  if (labWin.webContents.isLoading()) labWin.webContents.once('did-finish-load', send); else send();
  labWin.show();
  labWin.focus();
}

// ---------------- PoE2 builds: imported from Mobalytics, and sent to Path of Building ----------------
const Moba = require('../core/poe2/mobalytics');

// a Mobalytics page, read in a hidden window (the page's own data, as a browser gets it): js runs in it -> its answer
async function mobalyticsRun(url, js) {
  const win = new BrowserWindow({ show: false, width: 1200, height: 900, webPreferences: { partition: 'mobalytics', contextIsolation: true, nodeIntegration: false, sandbox: true } });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.setAudioMuted(true);
  try {
    let timer;
    const timeout = new Promise((_, rej) => { timer = setTimeout(() => rej(new Error('Mobalytics took too long to answer. Try again.')), 40000); });
    try { await Promise.race([win.loadURL(url), timeout]); return await Promise.race([win.webContents.executeJavaScript(js), timeout]); } finally { clearTimeout(timer); }
  } finally {
    if (!win.isDestroyed()) win.destroy();
  }
}
async function mobalyticsDoc(url) {
  const json = await mobalyticsRun(url, Moba.EXTRACT_JS);
  if (!json) throw new Error('No build found on that page. Is it a PoE2 build on Mobalytics?');
  return JSON.parse(json);
}

// PoE2 gems' pictures and what they do, from Mobalytics' gem pages: read once and kept (cache 'poe2_gems');
// a gem Mobalytics has no page for is asked again after a week. shortcut: kept gems are never refreshed, clear the cache if GGG rewords them.
let gemsQueue = Promise.resolve();
async function gemInfo2(names) {
  const want = [...new Set((Array.isArray(names) ? names : []).map(Moba.gemSlug).filter(Boolean))].slice(0, 150);
  const kept = () => services.cache.get('poe2_gems')?.data || { gems: {}, missed: {} };
  // (a support gem kept before its uncut gem level was read is asked again)
  const missing = (k) => want.filter((g) => (!k.gems[g] || (k.gems[g].support && !('tier' in k.gems[g]))) && !(k.missed[g] > Date.now() - 7 * 86400000));
  if (missing(kept()).length) {
    gemsQueue = gemsQueue.then(async () => {
      const k = kept();
      const need = missing(k);
      if (!need.length) return;
      try {
        const r = JSON.parse(await mobalyticsRun(`https://mobalytics.gg/poe-2/database/gems/${need[0]}`, Moba.gemsJs(need)) || '{}');
        for (const g of need) if (r.gems?.[g]) k.gems[g] = r.gems[g]; else k.missed[g] = Date.now();
        services.cache.set('poe2_gems', k);
        log('builds: gem info', need.length, 'asked,', Object.keys(r.gems || {}).length, 'found');
      } catch (e) { log('builds: gem info', e.message); }
    });
    await gemsQueue;
  }
  const k = kept();
  return Object.fromEntries((names || []).map((n) => [n, k.gems[Moba.gemSlug(n)]]).filter(([, g]) => g));
}

const savedBuilds = () => services.settings.get('builds2') || [];
async function importMobalytics(text, category) {
  const url = Moba.buildUrl(text);
  const build = url ? Moba.fromDoc(await mobalyticsDoc(url), url) : await services.maxrollBuild(text);
  if (!build) throw new Error('Paste a Mobalytics or Maxroll PoE2 build link, like https://mobalytics.gg/poe-2/builds/… or https://maxroll.gg/poe2/build-guides/…');
  await services.tree2Ids(build.className, build.ascendancyName); // a class the tree knows, or a clear error
  if (['levelling', 'endgame'].includes(category)) build.category = category; // the tab you imported it on
  build.importedAt = Date.now();
  services.settings.set('builds2', [...savedBuilds().filter((b) => b.id !== build.id), build]);
  log('builds: imported', url, build.bands.length, 'bands');
  return build;
}

// the newest passive tree and build format the user's Path of Building PoE2 knows (from its GameVersions.lua)
function pobVersions() {
  if (services.gameNow() !== 'poe2') return {}; // the PoE1 folder's versions mean nothing to PoB2
  try {
    return Moba.pobVersionsFrom(fs.readFileSync(path.join(pobState().dir, 'GameVersions.lua'), 'utf8'));
  } catch { return {}; }
}

/** A build (one shipped with the app, or imported) -> its Path of Building code; send: also save it in PoB's builds folder. */
async function buildToPob({ id, send } = {}) {
  const all = [...require('../renderer/builds2').CATEGORIES.flatMap((c) => c.builds), ...savedBuilds()];
  const build = all.find((b) => b.id === id);
  if (!build) throw new Error('That build isn\'t there any more.');
  const C = require('../core/pob-code');
  // the author's own PoB code when Mobalytics has one, else one made from the guide
  const code = build.pobCode || C.encode(Moba.toPobXml(build, { ...(await services.tree2Ids(build.className, build.ascendancyName)), ...pobVersions() }));
  const out = { code, fromAuthor: !!build.pobCode };
  if (send) {
    if (services.settings.get('game') !== 'poe2') throw new Error('Switch to Path of Exile 2 in Settings first: the build goes to Path of Building PoE2.');
    out.file = (await importBuildCode({ text: code, name: build.name })).file;
  }
  return out;
}

// ---------------- PoE2 campaign guide ----------------
// Follows the zones you enter in PoE2's Client.txt (read as it grows, once a second) and shows that
// zone's steps in a small always-on-top window (hotkey) and on the Campaign page. Nothing to tick.
const campaign2 = require('../core/poe2/campaign');
let campWin = null;
let campTail = null;
const logFound = {}; // per game
const campaignLogPath = () => clientLog('poe2');
function clientLog(game) {
  const own = services.settings.get(game === 'poe2' ? 'clientLogPath2' : 'clientLogPath');
  if (own) return own;
  if (logFound[game] && fs.existsSync(logFound[game])) return logFound[game];
  const folder = require('./foreground').GAMES[game];
  // the usual install folders on every drive (Steam libraries are often on another drive, e.g. D:\\Steam)
  const roots = [];
  for (const d of 'CDEFGHIJ') {
    if (!fs.existsSync(d + ':\\')) continue;
    for (const pf of ['Program Files (x86)', 'Program Files', '', 'Games']) {
      roots.push(path.join(d + ':\\', pf, 'Grinding Gear Games', folder));
      for (const st of ['Steam', 'SteamLibrary']) roots.push(path.join(d + ':\\', pf, st, 'steamapps', 'common', folder));
    }
  }
  logFound[game] = roots.map((r) => path.join(r, 'logs', 'Client.txt')).find((f) => fs.existsSync(f)) || '';
  return logFound[game];
}
// where you are: at = your position in the route, here = the zone you are in (a town or side zone may not move you)
function campaignWhere() {
  const st = services.settings.get('campaign2') || {};
  return { at: Math.min(st.at ?? 0, campaign2.ZONES.length - 1), here: st.here || '', areaLvl: st.areaLvl || null, charLvl: st.charLvl || null, xp: st.charLvl && st.areaLvl ? campaign2.xpShare(st.charLvl, st.areaLvl) : null, file: campaignLogPath(), following: !!campTail, opacity: services.settings.get('campaignOpacity') || 1, compact: !!services.settings.get('campaignCompact'), folded: !!services.settings.get('campaignFolded') };
}
function campaignSave(patch) {
  services.settings.set('campaign2', { ...(services.settings.get('campaign2') || {}), ...patch });
  const s = campaignWhere();
  for (const w of [campWin, mainWin, xpWin]) if (w && !w.isDestroyed()) w.webContents.send('campaign:changed', s);
  updateXpWarn(s);
  return s;
}
function campaignEntered(name, more = {}) {
  const st = services.settings.get('campaign2') || {};
  const i = name ? campaign2.findZone(name, st.at ?? 0) : -1;
  campaignSave({ ...more, ...(name ? { here: name } : {}), ...(i < 0 ? {} : { at: i }) });
}
// Client.txt lines -> the last zone entered, its area level and your character's level (each or null)
function campaignScan(lines) {
  let zone = null; const more = {};
  for (const l of lines) {
    const a = campaign2.areaLevelFromLine(l);
    if (a) { more.areaLvl = /_town"|hideout/i.test(l) ? 0 : a; continue; } // towns: no experience to judge
    const c = campaign2.charLevelFromLine(l);
    if (c) { more.charLvl = c.level; more.charName = c.name; continue; }
    zone = campaign2.zoneFromLine(l) || zone;
  }
  if (zone || Object.keys(more).length) campaignEntered(zone, more);
}
function applyCampaignTail() {
  if (campTail) { campTail(); campTail = null; }
  const file = services.settings.get('game') === 'poe2' ? campaignLogPath() : '';
  if (!file) return;
  let pos;
  try { pos = fs.statSync(file).size; } catch { return; }
  try { // where you are now: the last zone in the newest 2 MB
    const len = Math.min(pos, 2 << 20);
    const buf = Buffer.alloc(len);
    const fd = fs.openSync(file, 'r');
    try { fs.readSync(fd, buf, 0, len, pos - len); } finally { fs.closeSync(fd); }
    campaignScan(buf.toString('utf8').split(/\r?\n/));
  } catch (e) { log('campaign: reading Client.txt', e.message); }
  campTail = followLog(file, campaignScan);
}
/** Hands over the lines a log gets from now on, checked once a second. Returns its stop(), or null when the file can't be read. */
function followLog(file, onLines) {
  let pos;
  try { pos = fs.statSync(file).size; } catch { return null; }
  let rest = '';
  const tick = (cur) => {
    if (cur.size < pos) { pos = 0; rest = ''; } // the game started a new file
    if (cur.size === pos) return;
    const len = Math.min(cur.size - pos, 1 << 20); // more than 1 MB at once: only the newest part matters
    const skipped = cur.size - pos > len;
    const buf = Buffer.alloc(len);
    let fd;
    try { fd = fs.openSync(file, 'r'); fs.readSync(fd, buf, 0, len, cur.size - len); } catch { return; } finally { if (fd !== undefined) fs.closeSync(fd); }
    pos = cur.size;
    const lines = ((skipped ? '' : rest) + buf.toString('utf8')).split(/\r?\n/);
    rest = lines.pop();
    onLines(lines);
  };
  fs.watchFile(file, { interval: 1000 }, tick);
  return () => fs.unwatchFile(file, tick);
}
function createCampaignWin() {
  const b = services.settings.get('campaignPanelBounds');
  const area = screen.getPrimaryDisplay().workArea;
  // a small panel (top left by default); its height follows what it shows (campaign:fit)
  const w = b?.width || 280;
  campWin = new BrowserWindow({
    width: w, height: b?.height || 200,
    x: b?.x ?? area.x + 12, y: b?.y ?? area.y + 120,
    minWidth: 240, minHeight: 24,
    frame: false, transparent: false, backgroundColor: '#16181d', resizable: true, skipTaskbar: true, alwaysOnTop: true, show: false, hasShadow: true,
    title: 'Campaign guide',
    webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  campWin.setAlwaysOnTop(true, 'screen-saver');
  campWin.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  campWin.setOpacity(Math.min(1, Math.max(0.3, Number(services.settings.get('campaignOpacity')) || 1)));
  campWin.loadFile(path.join(__dirname, '..', 'renderer', 'campaign.html'));
  let t = null;
  const save = () => { clearTimeout(t); t = setTimeout(() => { if (campWin && !campWin.isDestroyed()) services.settings.set('campaignPanelBounds', campWin.getBounds()); }, 400); };
  campWin.on('move', () => { save(); stickMoved(campWin, 'camp'); });
  campWin.on('resize', save);
  campWin.on('closed', () => { campWin = null; });
}
// A separate small warning over the game when the area costs you experience (too low or too high for it).
// Shown on its own, guide open or not; ✕ hides it until your level or the area changes.
let xpWin = null;
let xpDismissed = '';
function updateXpWarn(s) {
  // no warning in the endgame (maps start at area level 65) or the Well of Souls (an Abyss side area)
  const skip = s.areaLvl >= 65 || /well of souls/i.test(s.here);
  const key = !skip && s.following && s.xp && s.xp.share < 1 ? [s.here, s.charLvl, s.areaLvl].join('|') : '';
  xpWanted = !!key && key !== xpDismissed;
  if (!xpWanted) { if (xpWin && !xpWin.isDestroyed()) xpWin.hide(); return; }
  watchGameFront();
  if (!xpWin || xpWin.isDestroyed()) {
    const b = services.settings.get('xpWarnBounds');
    const area = screen.getPrimaryDisplay().workArea;
    xpWin = new BrowserWindow({
      width: b?.width || 380, height: b?.height || 56,
      x: b?.x ?? Math.round(area.x + (area.width - 380) / 2), y: b?.y ?? area.y + 70,
      minWidth: 220, minHeight: 24,
      frame: false, transparent: false, backgroundColor: '#16181d', resizable: true, skipTaskbar: true, alwaysOnTop: true, show: false, hasShadow: true,
      title: 'Experience warning',
      webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
    });
    xpWin.setAlwaysOnTop(true, 'screen-saver');
    xpWin.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    xpWin.loadFile(path.join(__dirname, '..', 'renderer', 'campaign.html'), { query: { view: 'xp' } });
    let t = null;
    const save = () => { clearTimeout(t); t = setTimeout(() => { if (xpWin && !xpWin.isDestroyed()) services.settings.set('xpWarnBounds', xpWin.getBounds()); }, 400); };
    xpWin.on('move', () => { save(); stickMoved(xpWin, 'xp'); });
    xpWin.on('resize', save);
    xpWin.on('closed', () => { xpWin = null; });
    xpWin.webContents.once('did-finish-load', () => { if (xpWin && !xpWin.isDestroyed() && xpWanted && gameFront()) xpWin.showInactive(); });
    return;
  }
  if (!xpWin.isVisible() && gameFront()) xpWin.showInactive();
}
/** Hotkey: shown -> hide; hidden -> show, without taking the game's keyboard focus. */
function toggleCampaign(force = false) {
  if (!campWin || campWin.isDestroyed()) createCampaignWin();
  campWanted = force || !campWanted;
  if (campWanted) campWin.showInactive(); else campWin.hide();
  watchGameFront();
}
// The guide and the XP warning stay on the game, as PoE Overlay II's do: shown while the game can be seen (it is
// the active window, or the active window is on another monitor), hidden when it is minimised or covered, and
// kept at their place on the game's window when it moves.
let campWanted = false;
let xpWanted = false;
let frontTimer = null;
const toDip = (r) => (r && typeof screen.screenToDipRect === 'function' ? screen.screenToDipRect(null, r) : r);
function gameView() {
  const fg = require('./foreground');
  const front = fg.poeInFront();
  if (front === null) return { shown: true, poe: null }; // can't be told: always shown
  const poe = toDip(fg.poeRect()); // null: not running or minimised
  if (front) return { shown: true, poe };
  const w = BrowserWindow.getFocusedWindow();
  if (w && (w === campWin || w === xpWin)) return { shown: true, poe };
  if (!poe) return { shown: false, poe };
  const other = toDip(fg.frontRect());
  if (!other) return { shown: true, poe };
  const mid = (r) => ({ x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) });
  return { shown: screen.getDisplayNearestPoint(mid(poe)).id !== screen.getDisplayNearestPoint(mid(other)).id, poe };
}
function gameFront() { return gameView().shown; }
// where each sits on the game's window (from its top left), set by dragging it; kept across restarts
const STICK = { camp: { key: 'campaignOffset', def: () => ({ x: 12, y: 120 }) }, xp: { key: 'xpWarnOffset', def: (poe) => ({ x: Math.round(poe.width / 2 - 190), y: 70 }) } };
let lastPoe = null;
let sticking = false;
function stickTo(w, which, poe) {
  if (!poe || !w || w.isDestroyed()) return;
  const off = services.settings.get(STICK[which].key) || STICK[which].def(poe);
  const x = Math.round(poe.x + off.x), y = Math.round(poe.y + off.y);
  const b = w.getBounds();
  if (Math.abs(b.x - x) > 1 || Math.abs(b.y - y) > 1) { sticking = true; w.setPosition(x, y); sticking = false; }
}
// a move you made (not one of ours): its new place on the game's window
function stickMoved(w, which) {
  if (sticking || !lastPoe || !w || w.isDestroyed()) return;
  const b = w.getBounds();
  services.settings.set(STICK[which].key, { x: b.x - lastPoe.x, y: b.y - lastPoe.y });
}
function frontTick() {
  const v = gameView();
  if (v.poe) lastPoe = v.poe;
  for (const [w, want, which] of [[campWin, campWanted, 'camp'], [xpWin, xpWanted, 'xp']]) {
    if (!w || w.isDestroyed()) continue;
    if (want && v.shown) { stickTo(w, which, v.poe); if (!w.isVisible()) w.showInactive(); } else if (w.isVisible()) w.hide();
  }
  if (!campWanted && !xpWanted) { clearInterval(frontTimer); frontTimer = null; }
}
function watchGameFront() { if (!frontTimer && (campWanted || xpWanted)) frontTimer = setInterval(frontTick, 400); }

// Log in with pathofexile.com (OAuth): PoE2 characters for snapshots. The token is kept encrypted, like the POESESSID.
let gggOAuth = null;
function oauthNow() {
  if (!gggOAuth) {
    gggOAuth = require('./oauth').createOAuth({
      store: {
        get: () => { try { return JSON.parse(secrets.decrypt(services.settings.get('gggOauthEnc')) || 'null'); } catch { return null; } },
        set: (t) => services.settings.set('gggOauthEnc', t ? secrets.encrypt(JSON.stringify(t)) : null),
      },
      openExternal: (u) => shell.openExternal(u), version: services.VERSION, contact: () => services.settings.get('contact'), log,
    });
  }
  return gggOAuth;
}
async function oauthAuth() {
  const a = await oauthNow().auth();
  if (!a) throw new AuthError('Log in with pathofexile.com first (Path of Building page).');
  return a;
}

let loginWin = null;
function loginForSession() {
  if (loginWin && !loginWin.isDestroyed()) { loginWin.focus(); return Promise.resolve({ pending: true }); }
  return new Promise((resolve) => {
    let done = false;
    loginWin = new BrowserWindow({
      width: 520, height: 760, parent: mainWin || undefined, title: 'Log in to Path of Exile', autoHideMenuBar: true,
      webPreferences: { partition: 'persist:poe-login', contextIsolation: true, nodeIntegration: false, sandbox: true },
    });
    const win = loginWin;
    // sign-in links (Steam, Xbox, PlayStation) open in the same window, never as new app windows
    win.webContents.setWindowOpenHandler(({ url }) => { win.loadURL(url); return { action: 'deny' }; });
    const finish = (result) => {
      if (done) return;
      done = true;
      clearInterval(timer);
      resolve(result);
      if (!win.isDestroyed()) win.close();
    };
    const tryCookie = async () => {
      if (win.isDestroyed()) return;
      const url = win.webContents.getURL();
      // after logging in the site sends you to its front page (or back from Steam/Xbox/PlayStation):
      // open your account page once; it only opens when you really are logged in
      if (/^https:\/\/(www\.)?pathofexile\.com\//i.test(url) && !/\/(login|my-account|account\/view-profile)/i.test(url) && !win.checkedAccount) {
        win.checkedAccount = true;
        win.loadURL('https://www.pathofexile.com/my-account');
        return;
      }
      if (/\/login/i.test(url)) win.checkedAccount = false;
      // logged in = pathofexile.com shows you your account
      if (!/^https:\/\/(www\.)?pathofexile\.com\/(my-account|account\/view-profile)/i.test(url)) return;
      const cookies = await win.webContents.session.cookies.get({ url: 'https://www.pathofexile.com', name: 'POESESSID' }).catch(() => []);
      const sid = cookies.find((c) => /^[a-f0-9]{32}$/i.test(c.value))?.value;
      if (!sid) return;
      services.settings.set('sessionEnc', secrets.encrypt(sid));
      // the profile address carries your account name: /account/view-profile/Name-1234
      const prof = /view-profile\/([^/?#]+)/i.exec(url)?.[1];
      if (prof && !services.settings.get('accountName')) {
        const name = decodeURIComponent(prof).replace(/-(\d{4})$/, '#$1');
        services.settings.set('accountName', name);
      }
      loginExpiredShown = false;
      finish({ ok: true, accountName: services.settings.get('accountName') || null });
    };
    const timer = setInterval(tryCookie, 1000);
    win.webContents.on('did-navigate', tryCookie);
    win.webContents.on('did-navigate-in-page', tryCookie);
    win.on('closed', () => { loginWin = null; finish({ cancelled: true }); });
    win.loadURL('https://www.pathofexile.com/login');
  });
}

// ---------------- IPC ----------------

function sanitizedSettings() {
  const { sessionEnc, gggOauthEnc, history, overrides, filterProfiles, ...rest } = services.settings.get();
  return { ...rest, sessionSet: !!sessionEnc, keySender: hasKeySender(), hotkeyStatus, version: services.VERSION };
}

function handle(channel, fn) {
  ipcMain.handle(channel, async (_e, ...args) => {
    try {
      return { ok: true, data: await fn(...args) };
    } catch (e) {
      log(channel, 'failed:', e.message);
      return { ok: false, error: e.message };
    }
  });
}

function registerIpc() {
  const s = services.settings;

  handle('state:get', async () => {
    const league = await services.getLeague();
    // Served from the warm-up cache; never forces a fresh request.
    const divine = await services.ninja.divinePrice(league).catch(() => null);
    return { settings: sanitizedSettings(), league, divine, usage: services.usageSnapshot(), history: s.get('history') || [] };
  });
  handle('leagues:list', () => services.ninja.leagues());
  // everything back to a fresh install (your account, filter choice and history stay)
  const afterReset = () => {
    hotkeysPaused = false; registerHotkeys(); applyAppIcon(); startClipboardWatcher(); applyAutoSnapshot(); applyFilterWatch(); applyAutoTier();
    mainWin?.webContents.send('filter:rebuilt');
  };
  handle('app:resetAll', () => { const r = services.resetAll(); afterReset(); return r; });
  handle('app:undoReset', () => { const r = services.undoResetAll(); afterReset(); return r; });
  handle('app:canUndoReset', () => services.canUndoReset());
  handle('settings:set', (patch) => {
    const allowed = Object.keys(require('./services').DEFAULT_SETTINGS).filter((k) => !['sessionEnc', 'history', 'overrides'].includes(k));
    const clean = Object.fromEntries(Object.entries(patch || {}).filter(([k]) => allowed.includes(k)));
    // chat macros: a key and up to 250 characters of chat each
    if ('chatMacros' in clean) {
      const H = Hotkey;
      clean.chatMacros = (Array.isArray(clean.chatMacros) ? clean.chatMacros : []).slice(0, 12).map((m) => ({
        key: H.normalize(String(m?.key || '')) || '', text: String(m?.text || '').replace(/[\r\n]+/g, ' ').slice(0, 250), send: m?.send !== false,
      })).filter((m) => m.key);
    }
    // another filter picked: its own setup (what you hid and moved) comes with it
    // the other game: its own loot filter and setup (before anything else, so the rest lands on that game's)
    const gameSwitched = 'game' in clean && (clean.game === 'poe2' ? 'poe2' : 'poe1') !== (s.get('game') === 'poe2' ? 'poe2' : 'poe1');
    if (gameSwitched) { services.switchGameFilter(s.get('game'), clean.game); s.set('game', clean.game === 'poe2' ? 'poe2' : 'poe1'); }
    if ('baseFilter' in clean && clean.baseFilter && clean.baseFilter !== s.get('baseFilter')) services.switchFilterProfile(s.get('baseFilter'), clean.baseFilter);
    s.patch(clean);
    services.applySettings();
    if (gameSwitched || 'hotkeyPrice' in clean || 'hotkeyLab' in clean || 'hotkeyCampaign' in clean || 'hotkeySnapshot' in clean || 'hotkeyPobTest' in clean || 'hotkeyAltClick' in clean || 'hotkeyClick' in clean || 'pobCompareOn' in clean || 'chatMacros' in clean || 'chatMacrosOn' in clean) { hotkeysPaused = false; registerHotkeys(); }
    if ('clipboardMode' in clean || gameSwitched) startClipboardWatcher();
    if ('game' in clean) { const name = clean.game === 'poe2' ? 'PoE2 Helper' : 'PoE1 Helper'; try { mainWin?.setTitle(name); tray?.setToolTip(name); } catch { /* no window */ } }
    if ('uiTheme' in clean || gameSwitched) for (const w of BrowserWindow.getAllWindows()) { try { w.webContents.send('uiTheme:changed', s.get('uiTheme')); } catch { /* closed */ } }
    if ('uiTheme' in clean || gameSwitched) applyAppIcon();
    if ('startWithWindows' in clean) applyLoginItem();
    if ('autoSnapshotMin' in clean || 'clientLogPath' in clean) applyAutoSnapshot();
    if (gameSwitched || 'clientLogPath2' in clean) applyCampaignTail();
    if (gameSwitched || 'clientLogPath' in clean || 'clientLogPath2' in clean) deathClips?.stop(); // it starts again by itself, on the right log
    if (gameSwitched || 'temple2' in clean) temple2?.apply();
    if (gameSwitched || clean.temple2?.overlay === false) rewards2?.apply(); // after temple2: it ends the shared text reader when it has no use left
    if (gameSwitched || 'baseFilter' in clean || 'filterDir' in clean || 'autoWatchFilter' in clean || 'hideFractured' in clean || 'hideSynthesised' in clean) {
      applyFilterWatch();
      if (services.filters.basePath()) { try { services.filters.write(); } catch (e) { log('write after choosing filter', e.message); } }
    }
    return sanitizedSettings();
  });
  handle('session:set', (sid) => {
    const v = String(sid || '').trim();
    if (v && !/^[a-f0-9]{32}$/i.test(v)) throw new Error('POESESSID should be 32 hexadecimal characters.');
    s.set('sessionEnc', v ? secrets.encrypt(v) : null);
    return { sessionSet: !!v };
  });
  handle('session:login', () => loginForSession());
  handle('oauth:login', () => oauthNow().login());
  handle('oauth:logout', () => { oauthNow().logout(); return true; });
  // While you record a new hotkey in Settings, the current ones are switched off so they don't fire.
  // recording a new hotkey in Settings: the hotkeys are off meanwhile, and come back by themselves after
  // 30 s in case the recording never finishes (page left, window closed)
  let pauseTimer = null;
  handle('hotkeys:pause', () => {
    hotkeysPaused = true; registerHotkeys({ quiet: true });
    clearTimeout(pauseTimer);
    pauseTimer = setTimeout(() => { if (hotkeysPaused) { hotkeysPaused = false; registerHotkeys({ quiet: true }); } }, 30000);
    return true;
  });
  handle('hotkeys:resume', () => { clearTimeout(pauseTimer); hotkeysPaused = false; return registerHotkeys({ quiet: true }); });

  // the price check's trade panel: Path of Exile 2's own search when the app is switched to PoE2
  const P = () => (services.gameNow() === 'poe2' ? services.poe2 : services);
  handle('trade:prepare', (text) => P().tradePrepare(text));
  handle('trade:search', (args) => P().tradeSearch(args));
  handle('trade:openSite', async (args) => { const url = await P().tradeSiteUrl(args || {}); shell.openExternal(url); return url; });
  handle('trade:bulk', (args) => P().tradeBulk(args || {}));
  handle('poe2:leagues', () => services.poe2.leagues());
  handle('poe2:league', () => services.poe2.getLeague());
  // the PoE2 Overview: the league, a Divine Orb and a Chaos Orb in exalted (one poe.ninja list, cached an hour)
  handle('poe2:divine', async () => { const league = await services.poe2.getLeague(); const n2 = services.poe2.ninja2; return { league, divineEx: await n2.divineInEx(league).catch(() => null), chaosEx: await n2.chaosInEx(league) }; });
  handle('poe2:check', (text) => services.poe2.priceText(String(text || '').slice(0, 20000)));

  handle('networth:tabs', async (force) => services.ggg.stashTabs(await services.getLeague(), { force: !!force }));
  handle('networth:select', async (indices) => {
    const idx = (indices || []).map(Number).filter(Number.isInteger);
    s.set('selectedTabs', idx);
    // remember the tabs by id too: moving a tab in the stash changes its number, not its id
    try { const tabs = await services.ggg.stashTabs(await services.getLeague()); s.set('selectedTabIds', idx.map((i) => tabs.find((t) => t.index === i)?.id).filter(Boolean)); } catch { /* ids next snapshot */ }
    return s.get('selectedTabs');
  });
  handle('networth:snapshot', () => snapshotNow('manual'));
  // a farming session: a snapshot when it starts and when it stops, so its profit is measured
  handle('networth:session', async (action) => {
    const league = await services.getLeague();
    if (action === 'start') { await snapshotNow('session'); return services.networth.startSession(league); }
    const s = services.networth.stopSession(league);
    await snapshotNow('session').catch(() => {});
    return s;
  });
  // Atlas strategies
  handle('atlas:tree', () => services.atlasView());
  handle('builds:list', () => savedBuilds());
  handle('builds:import', (a) => (typeof a === 'string' ? importMobalytics(a) : importMobalytics(a?.text, a?.category)));
  // an imported build's parts: rename one, or remove one (a part Mobalytics left empty)
  handle('builds:edit', ({ id, band, op, name } = {}) => {
    const all = savedBuilds();
    const b = all.find((x) => x.id === id);
    if (!b) throw new Error('Only builds you imported can be changed.');
    const j = Number(band);
    if (!Number.isInteger(j) || !b.bands[j]) throw new Error('That part of the build isn\'t there any more.');
    if (op === 'rename') {
      const n = String(name || '').trim().slice(0, 60);
      if (!n) throw new Error('Give the part a name.');
      b.bands[j].name = n;
    } else if (op === 'remove') {
      if (b.bands.length < 2) throw new Error('A build needs at least one part. Remove the whole build instead.');
      b.bands.splice(j, 1);
    } else throw new Error('Unknown change.');
    services.settings.set('builds2', all);
    return all;
  });
  handle('builds:remove', (id) => { services.settings.set('builds2', savedBuilds().filter((b) => b.id !== id)); return savedBuilds(); });
  handle('builds:pob', (o) => buildToPob(o || {}));
  handle('gems2:info', (names) => gemInfo2(names));
  handle('tree2:get', (a) => services.tree2View(String(a?.className || ''), String(a?.ascendancy || '')));
  handle('atlas:list', () => services.atlasList());
  handle('atlas:threads', () => services.atlasThreads());
  handle('atlas:save', (s) => services.atlasSave(s || {}));
  handle('atlas:remove', (id) => services.atlasRemove(String(id)));
  handle('atlas:copy', (id) => services.atlasCopy(String(id)));
  // screenshots of the game's atlas tree (PNG / JPG bytes) → the passives taken on them
  handle('atlas:fromShots', (files) => services.atlasFromShots((Array.isArray(files) ? files : []).map((f) => {
    const img = nativeImage.createFromBuffer(Buffer.from(f instanceof Uint8Array ? f : new Uint8Array(f || [])));
    if (img.isEmpty()) return null;
    const { width, height } = img.getSize();
    return { width, height, data: img.toBitmap(), bgra: true }; // Windows bitmaps are BGRA
  })));
  // a screenshot on the clipboard (Print Screen, Win+Shift+S) as PNG bytes, or null
  handle('atlas:clipboardShot', () => { const img = clipboard.readImage(); return img.isEmpty() ? null : new Uint8Array(img.toPNG()); });
  handle('atlas:syncGuides', () => services.syncGuideSites({ force: true }));
  handle('atlas:links', (id) => services.atlasLinks(String(id)));
  // a farming session for a strategy: a WealthyExile session marked with it (snapshots at the start and stop)
  handle('atlas:session', async ({ id, action } = {}) => {
    const league = await services.getLeague();
    if (action === 'start') {
      const st = (services.settings.get('atlasStrategies') || []).find((x) => x.id === id);
      if (!st) throw new Error('That strategy was removed.');
      await snapshotNow('session');
      return services.networth.startSession(league, { strategy: st.id, name: st.name });
    }
    const s = services.networth.stopSession(league);
    await snapshotNow('session').catch(() => {});
    return s;
  });
  handle('networth:adjust', async (o = {}) => services.networth.setSessionAdjust(await services.getLeague(), o.id, o.list));
  handle('networth:report', async (sinceMs, at = null) => services.networth.report(await services.getLeague(), { sinceMs, at }));
  handle('networth:compare', async (o = {}) => services.networth.compare(await services.getLeague(), { from: o.from || null, to: o.to || null }));
  handle('networth:clear', async () => {
    const league = await services.getLeague();
    services.snapshots.set('snapshots', (services.snapshots.get('snapshots') || []).filter((x) => x.league !== league));
    return true;
  });

  handle('filter:list', () => {
    const basePath = services.filters.basePath(); // also picks up a synced filter's new file
    const sw = services.filters.lastSwitch;
    if (sw && !sw.told) { sw.told = true; applyFilterWatch(); }
    return { dir: services.filters.dir(), files: services.filters.list(), base: s.get('baseFilter'), lastWrite: s.get('lastWrite') || null, missing: basePath ? null : services.filters.missing(), switched: sw && Date.now() - sw.at < 60000 ? sw : null };
  });
  // a filter file from anywhere (a friend's, a download, an online filter's file): copied into the filter folder
  // as a .filter and picked as your filter, so it can be edited here like any other
  handle('filter:importFile', async () => {
    if (!services.filters.dir()) throw new Error('No filter folder yet. Set it in Settings, Loot filter file.');
    const r = await dialog.showOpenDialog(mainWin, { title: 'A loot filter file', defaultPath: services.filters.dir(), properties: ['openFile'], filters: [{ name: 'Loot filters', extensions: ['filter', '*'] }] });
    if (r.canceled || !r.filePaths[0]) return null;
    const file = services.importFilterFile(fs.readFileSync(r.filePaths[0], 'utf8'), path.basename(r.filePaths[0]));
    services.applySettings();
    applyFilterWatch();
    try { if (services.filters.basePath()) services.filters.write(); } catch (e) { log('write after import', e.message); }
    return { name: file };
  });
  handle('filter:overrides', () => services.filters.overrides());
  handle('filter:saveOverrides', (list) => { services.filters.saveOverrides(Array.isArray(list) ? list : []); return services.filters.overrides(); });
  handle('filter:write', async () => {
    await services.regenerateEconomy();
    return services.filters.write();
  });
  handle('filter:quick', ({ kind, text, opts }) => services.quickFilter(kind === 'hide' ? 'hide' : 'highlight', text, opts || {}));
  handle('filter:economyRules', () => services.regenerateEconomy({ preview: true }));
  handle('sounds:list', () => services.listSounds());
  handle('sounds:import', (a) => services.importSound(a || {}));
  // pick: choose the game folder yourself (when it isn't in one of the usual places)
  handle('gameSounds:extract', async (a) => {
    let dir = null;
    if (a?.pick) {
      const r = await dialog.showOpenDialog(mainWin, { title: 'Your Path of Exile folder (the one with Bundles2 and FMOD in it)', properties: ['openDirectory'] });
      if (r.canceled || !r.filePaths[0]) return services.gameSoundsState();
      dir = r.filePaths[0];
    }
    return services.extractGameSounds({ dir, force: !!a?.force || !!dir });
  });
  handle('icons:list', () => services.listIcons());
  handle('update:status', () => updater?.status() || { state: 'idle' });
  handle('app:version', () => services.versionInfo());
  handle('prices:units', async () => services.currencyUnits(await services.getLeague()));
  handle('app:changelog', () => services.changelog());
  // opening the notes: the next update's notes start after the version you had read up to
  handle('app:notesSeen', () => { const prev = s.get('notesShownFor'); if (prev && prev !== services.VERSION) s.set('notesBase', prev); else if (!prev) s.set('notesBase', (s.get('versionSeen') || {}).from || null); s.set('notesShownFor', services.VERSION); return true; });
  handle('update:check', () => updater?.check());
  handle('update:install', () => { quitting = true; return updater?.install() || false; });
  handle('tiers:add', (a) => services.addTier(a || {}));
  handle('filter:chat', (text) => services.filterChat(String(text || '').slice(0, 1000)));
  handle('filter:chatState', (a) => services.chatState(a || {}));
  handle('filter:chatTest', () => services.chatTest());
  handle('filter:claudeWindow', (kind) => services.claudeWindow(kind === 'install' ? 'install' : 'login'));
  handle('tiers:cond', ({ key, field, value } = {}) => services.setTierCondition(String(key), String(field), value ?? null));
  handle('tiers:stack', ({ key, size }) => services.setStackSize(String(key), size == null || size === '' ? null : Number(size)));
  handle('bases:list', () => services.myBases());
  handle('matrix:get', () => services.baseMatrixView());
  handle('prices2:bases', (a) => services.basePrices2(a || {}));
  // Alt+E: move a base to another tier on Base ranks, and its tier for this item after it
  handle('prices2:move', ({ base, tier, item } = {}) => { services.basePrices2({ move: { level: 'i82', names: [String(base)], tier: tier || null } }); return services.baseRank2(item || {}); });
  handle('cluster:get', () => services.clusterView());
  handle('stream:source', () => streamSource());
  handle('clips:chunk', (run, bytes) => deathClips.chunk(run, bytes));
  handle('clips:failed', (run, why) => deathClips.failed(run, why));
  handle('clips:last', () => deathClips.playLast());
  handle('clips:sound', async () => {
    const r = await dialog.showOpenDialog(mainWin, { title: 'Choose a sound for your deaths', properties: ['openFile'], filters: [{ name: 'Sounds', extensions: ['mp3', 'wav', 'ogg', 'm4a', 'flac'] }] });
    if (r.canceled || !r.filePaths?.[0]) return null;
    s.set('deathSound', r.filePaths[0]);
    return path.basename(r.filePaths[0]);
  });
  handle('clips:folder', () => { fs.mkdirSync(clipsDir(), { recursive: true }); return shell.openPath(clipsDir()); });
  handle('stream:open', () => { openStreamWin(); return true; });
  handle('cluster:set', (a) => services.setCluster(a || {}));
  handle('merc:analyze', (a) => services.warrantAnalyze(a || {}));
  handle('craft:bases', () => require('../core/crafting').craftBases());
  handle('craft:view', (o) => require('../core/crafting').craftView(o || {}));
  // the craft emulator: your item, a craft on it, and fossil chances
  handle('craft:simStart', (o) => require('../core/craft-sim').startItem(o || {}));
  handle('craft:simView', (state) => require('../core/craft-sim').simView(state));
  handle('craft:simAct', (o) => { const S = require('../core/craft-sim'); const r = S.act(o.state, o.action, o.args || {}); return r.state ? { ...r, view: S.simView(r.state) } : r; });
  handle('craft:fossilOdds', (o) => require('../core/craft-sim').fossilOdds(o.state, o.fossils, o.targets));
  handle('craft:bestFossils', (o) => bestFossilsInWorker(o.state, o.targets));
  handle('talisman:get', () => services.talismanView());
  handle('talisman:set', (a) => services.setTalisman(a || {}));
  handle('cluster:auto', async (a) => { const r = await services.setClusterAuto(a || {}); applyAutoTier(); return r; });
  handle('matrix:set', (a) => services.setBaseMatrix(a || {}));
  handle('regex:mapView', (a) => services.regexMapView(a || {}));
  handle('regex:mapBuild', (a) => services.regexMapBuild(a || {}));
  handle('regex:beastView', () => services.regexBeastView());
  handle('regex:tabletView', () => require('../core/poe2/tablet-regex2').tabletView());
  // the tablet choices on the PoE2 trade site: the query goes in the link, so no trade request is used here
  handle('regex:tabletTrade', async (a) => {
    const { tabletTradeQuery } = require('../core/poe2/tablet-regex2');
    const stats = await services.ggg2.tradeStats(); // once a week at most
    const { query, missing } = tabletTradeQuery(a || {}, stats, services.settings.get('tradeStatus') || 'securable');
    const league = await services.poe2.getLeague();
    openExternal(`https://www.pathofexile.com/trade2/search/poe2/${encodeURIComponent(league)}?q=${encodeURIComponent(JSON.stringify(query))}`);
    return { missing: missing.length };
  });
  handle('regex:tabletBuild', (a) => { services.settings.set('regexTablets', a || {}); return require('../core/poe2/tablet-regex2').buildTabletRegex(a || {}); });
  // PoE2 waystones and gear (core/poe2/waystone-regex2.js, items-regex2.js); the choices are kept like the tablets'
  handle('regex:waystoneView', () => require('../core/poe2/waystone-regex2').waystoneView());
  handle('regex:waystoneBuild', (a) => { services.settings.set('regexWaystones2', a || {}); return require('../core/poe2/waystone-regex2').buildWaystoneRegex(a || {}); });
  handle('regex:gearTypes', () => require('../core/poe2/items-regex2').itemTypes());
  handle('regex:gearView', (a) => require('../core/poe2/items-regex2').gearView(a || {}));
  handle('regex:gearBuild', (a) => { services.settings.set('regexGear2', a || {}); return require('../core/poe2/items-regex2').buildGearRegex(a || {}); });
  handle('regex:itemBases', () => services.regexItemBases());
  handle('regex:itemView', (a) => services.regexItemView(a || {}));
  handle('regex:itemBuild', (a) => services.regexItemBuild(a || {}));
  handle('regex:campaignView', (a) => services.regexCampaignView(a || {}));
  handle('regex:gemView', () => services.regexGemView());
  handle('regex:gemBuild', (a) => services.regexGemBuild(a || {}));
  handle('pob:state', () => pobState());
  // the build you work with (picked at the top of the PoB page, or your newest snapshot): kept until you pick
  // another or save a new snapshot; upgrades, the item tester and the price check compare against it
  const setPobKey = (k, file) => {
    const v = file && typeof file === 'string' && fs.existsSync(file) && /\.xml$/i.test(file) ? file : null;
    const cur = services.settings.get('pob') || {};
    services.settings.set('pob', { ...cur, [k]: v, ...(k === 'current' ? { currentAt: Date.now() } : {}) });
    return v;
  };
  handle('pob:setCurrent', (file) => setPobKey('current', file));
  // the levelling guide's build: only looked at, never compared against
  handle('pob:setLevelling', (file) => setPobKey('levelling', file));
  // your snapshots and imported guides (never your own PoB builds): give one a new name, or put it in the Recycle Bin
  const fixPointers = (from, to) => {
    const cur = services.settings.get('pob') || {};
    const next = { ...cur };
    for (const k of ['current', 'levelling']) if (cur[k] === from) next[k] = to;
    if (cur.last?.file === from) next.last = { ...cur.last, file: to };
    services.settings.set('pob', next);
  };
  handle('pob:renameBuild', ({ file, name } = {}) => {
    if (!pobIsSnapshot(file) || !fs.existsSync(file)) throw new Error('Only snapshots and imported builds can be renamed here.');
    const clean = String(name || '').replace(/[\\/:*?"<>|\x00-\x1f]/g, '-').trim().slice(0, 80);
    if (!clean) throw new Error('Type a name first.');
    const to = path.join(path.dirname(file), `${clean}.xml`);
    if (to.toLowerCase() !== file.toLowerCase() && fs.existsSync(to)) throw new Error('A build with that name already exists.');
    fs.renameSync(file, to);
    fixPointers(file, to);
    if (pob?.loaded?.file === file) pob.loaded = null;
    return { file: to };
  });
  handle('pob:trashBuild', async (file) => {
    if (!pobIsSnapshot(file) || !fs.existsSync(file)) throw new Error('Only snapshots and imported builds can be removed here.');
    await shell.trashItem(file);
    fixPointers(file, null);
    if (pob?.loaded?.file === file) pob.loaded = null;
    return true;
  });
  // every gem of a build (all its skill sets), named as the gem regex knows them
  // a vendor search for some gems (names as Path of Building shows them): the gem regex's strings, nothing saved
  handle('pob:gemRegex', (names) => {
    const G = require('../core/regex/gems');
    const known = new Set(G.gemList().map((g) => g.name));
    const picks = [...new Set((Array.isArray(names) ? names : []).map((n) => String(n).trim()).map((n) => (known.has(n) ? n : known.has(`${n} Support`) ? `${n} Support` : null)).filter(Boolean))];
    return { ...G.buildGemRegex({ picks }), asked: Array.isArray(names) ? names.length : 0 };
  });
  // only: gem setup titles to take (e.g. the levelling ones); none = all of them
  handle('pob:buildGems', (arg) => {
    const { file, only } = typeof arg === 'string' ? { file: arg } : (arg || {});
    if (!file || !/\.xml$/i.test(file) || !fs.existsSync(file)) throw new Error('Pick a build first.');
    let xml = fs.readFileSync(file, 'utf8');
    if (Array.isArray(only) && only.length) {
      const want = new Set(only.map(String));
      const parts = [...xml.matchAll(/<SkillSet\b([^>]*)>([\s\S]*?)<\/SkillSet>/g)].filter((m) => want.has((/\btitle="([^"]*)"/.exec(m[1]) || [])[1]?.replace(/&apos;/g, "'").replace(/&amp;/g, '&') || ''));
      xml = parts.map((m) => m[2]).join('\n');
    }
    const dec = (t) => t.replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
    const known = new Set(require('../core/regex/gems').gemList().map((g) => g.name));
    const nameOf = (n) => (known.has(n) ? n : known.has(`${n} Support`) ? `${n} Support` : null);
    const gems = new Set();
    const unknown = new Set();
    for (const m of xml.matchAll(/<Gem\b[^>]*\bnameSpec="([^"]+)"/g)) { const n = dec(m[1]).trim(); const k = nameOf(n); if (k) gems.add(k); else if (n) unknown.add(n); }
    return { gems: [...gems], unknown: [...unknown] };
  });
  // the icon of Path of Building.exe in your PoB folder, for the menu
  handle('pob:icon', async () => {
    const dir = pobState().dir;
    if (!dir) return null;
    const exe = ['Path of Building.exe', 'Path of Building-PoE2.exe'].map((n) => path.join(dir, n)).find((f) => fs.existsSync(f));
    if (!exe) return null;
    const img = await app.getFileIcon(exe, { size: 'normal' });
    return img.isEmpty() ? null : img.toDataURL();
  });
  // build codes and links, like PoB's Import/Export tab; pobb.in for a link to share
  const pobBuildFile = (file) => {
    const st = pobState();
    const real = path.resolve(String(file || ''));
    const rel = path.relative(path.resolve(st.buildsDir), real);
    if (!real.toLowerCase().endsWith('.xml') || !rel || rel.startsWith('..') || !fs.existsSync(real)) throw new Error('That build isn\'t in your Path of Building builds folder.');
    return real;
  };
  // the code goes straight to the clipboard (codes are long)
  handle('pob:exportCode', (file) => { const code = require('../core/pob-code').encode(fs.readFileSync(pobBuildFile(file), 'utf8')); clipboard.writeText(code); return { length: code.length }; });
  handle('pob:sharePobb', async (file) => {
    const code = require('../core/pob-code').encode(fs.readFileSync(pobBuildFile(file), 'utf8'));
    const id = (await webText('https://pobb.in/pob/', { method: 'POST', body: code, headers: { 'Content-Type': 'text/plain' } })).trim();
    if (!/^[\w-]{3,64}$/.test(id)) throw new Error('pobb.in didn\'t send a link back.');
    return { url: `https://pobb.in/${id}` };
  });
  handle('pob:importCode', (o = {}) => importBuildCode(o));
  // open a build in Path of Building itself: PoB starts with the build it had open last, so that is set first
  handle('pob:openInPob', (file) => {
    const st = pobState();
    if (!st.dir) throw new Error('Path of Building wasn\'t found. Choose its folder on the Snapshot tab.');
    const exe = ['Path of Building.exe', 'Path of Building-PoE2.exe'].map((n) => path.join(st.dir, n)).find((f) => fs.existsSync(f));
    if (!exe) throw new Error('Path of Building.exe isn\'t in the Path of Building folder.');
    const real = path.resolve(String(file || ''));
    if (!real.toLowerCase().endsWith('.xml') || !fs.existsSync(real) || !path.relative(path.resolve(st.buildsDir), real) || path.relative(path.resolve(st.buildsDir), real).startsWith('..')) throw new Error('That build isn\'t in your Path of Building builds folder.');
    const P = require('./pob');
    const settings = P.pobSettingsFiles(st.buildsDir, app.getPath('documents'), st.dir, services.gameNow()).find((f) => fs.existsSync(f)) || P.pobSettingsFiles(st.buildsDir, app.getPath('documents'), st.dir, services.gameNow())[0];
    const before = fs.existsSync(settings) ? fs.readFileSync(settings, 'utf8') : '';
    if (before) fs.writeFileSync(`${settings}.poehelper-backup`, before, 'utf8');
    fs.writeFileSync(settings, P.withLastBuild(before, real, path.basename(real, '.xml'), services.gameNow()), 'utf8');
    const child = require('child_process').spawn(exe, [], { cwd: st.dir, detached: true, stdio: 'ignore' });
    child.unref();
    return { ok: true };
  });
  handle('pob:set', (a = {}) => {
    const cur = services.settings.get('pob') || {};
    const next = { ...cur };
    for (const k of ['dir', 'buildsDir', 'character', 'charView', 'watchClipboard', 'find']) if (k in a) next[k] = a[k];
    services.settings.set('pob', next);
    if ('watchClipboard' in a) applyPobClipboard();
    if ('dir' in a) pob?.stop();
    rebuildTrayMenu();
    return pobState();
  });
  handle('pob:pickDir', async (which) => {
    const r = await dialog.showOpenDialog(mainWin, { properties: ['openDirectory'], title: which === 'builds' ? 'Your Path of Building builds folder' : 'Your Path of Building folder' });
    if (r.canceled || !r.filePaths?.[0]) return pobState();
    const cur = services.settings.get('pob') || {};
    services.settings.set('pob', { ...cur, [which === 'builds' ? 'buildsDir' : 'dir']: r.filePaths[0] });
    if (which !== 'builds') pob?.stop();
    rebuildTrayMenu();
    return pobState();
  });
  handle('pob:openFolder', () => {
    const st = pobState();
    const dir = path.join(st.buildsDir, 'PoE Helper snapshots');
    shell.openPath(fs.existsSync(dir) ? dir : st.buildsDir);
    return true;
  });
  // your characters on pathofexile.com, for the snapshot picker (1 request, kept 10 minutes)
  handle('pob:characters', async (force) => {
    const list = services.gameNow() === 'poe2' ? await services.ggg2.oauthCharacters(await oauthAuth()) : await services.ggg.characters({ maxAgeMs: force ? 0 : 10 * 60 * 1000 });
    return list.map((c) => ({ name: c.name, league: c.league, class: c.class, level: c.level, lastActive: !!(c.lastActive || c.current) }));
  });
  handle('pob:snapshot', () => pobSnapshot());
  // from the price check popup: a new snapshot of your character, then this item compared again against it
  handle('overlay:snapshotCompare', async (text) => {
    await pobSnapshot();
    mainWin?.webContents.send('pob:buildsChanged');
    return pobCompareFor(String(text || ''));
  });
  handle('clipboard:item', () => { const t = clipboard.readText(); return t && isPoeItemText(t) ? t : null; });
  // calculations on a build file (a snapshot or any PoB build): one at a time, PoB holds one build
  handle('pob:builds', () => {
    const st = pobState();
    if (!fs.existsSync(st.buildsDir)) return [];
    return require('./pob').listBuilds(st.buildsDir).map(({ file, name, mtime }) => ({ file, name, mtime, snapshot: /^PoE Helper snapshots \/ /.test(name) }));
  });
  handle('pob:stats', (file) => pobWith(file, async () => ({ ...(await pob.stats()), editable: pobIsSnapshot(file), setsEditable: true })));
  // PoB's Configuration tab: read on any build, changed (and saved into the file) only on your snapshots
  handle('pob:config', (file) => pobWith(file, async () => ({ ...(await pob.config()), editable: pobIsSnapshot(file) })));
  handle('pob:setConfig', ({ file, values } = {}) => {
    if (!pobIsSnapshot(file)) throw new Error('Only snapshots are changed here; open your own builds in Path of Building to change them.');
    return pobWith(file, async () => {
      const r = await pob.setConfig(values || {}, { save: true, name: path.basename(file, '.xml') });
      if (!r.xml) throw new Error(r.error || 'Path of Building did not save the build.');
      fs.writeFileSync(file, r.xml, 'utf8');
      delete r.xml;
      // PoB has this build open as it is now in the file
      pob.loaded = { ...pob.loaded, mtime: fs.statSync(file).mtimeMs, summary: r };
      return r;
    });
  });
  // the main skill of a build, kept per build file (PoB's own choice when you never picked one)
  handle('pob:setMain', ({ file, group } = {}) => {
    const cur = services.settings.get('pob') || {};
    const mainGroups = { ...(cur.mainGroups || {}) };
    if (group) mainGroups[file] = group; else delete mainGroups[file];
    services.settings.set('pob', { ...cur, mainGroups });
    return pobWith(file, async () => ({ ...(await pob.stats()), editable: pobIsSnapshot(file) }));
  });
  // builds with several trees and gear/skill/config sets: switch which one is in use (saved into snapshots)
  handle('pob:buildSet', ({ file, kind, value, link } = {}) => {
    if (!['tree', 'items', 'skills', 'configs'].includes(kind)) throw new Error('Unknown set.');
    // your own PoB builds: switched in the app only, remembered here, the file itself is never touched
    if (!pobIsSnapshot(file)) {
      return pobWith(file, async () => {
        const r = await pob.buildSet(kind, Number(value), { link: !!link });
        if (r.error) throw new Error(r.error);
        const cur = services.settings.get('pob') || {};
        const chosen = r.sets ? { tree: r.sets.tree, items: r.sets.itemsActive, skills: r.sets.skillsActive, configs: r.sets.configsActive } : null;
        const buildSets = { ...(cur.buildSets || {}) };
        if (chosen) buildSets[file] = chosen;
        // a different skill set has different groups: the main skill goes back to the build's own
        const mainGroups = { ...(cur.mainGroups || {}) };
        if (kind === 'skills' || kind === 'tree') delete mainGroups[file];
        services.settings.set('pob', { ...cur, buildSets: Object.fromEntries(Object.entries(buildSets).slice(-200)), mainGroups });
        pob.loaded = { ...pob.loaded, mainGroup: mainGroups[file] || null, setsKey: chosen ? JSON.stringify(chosen) : '', summary: r };
        return { ...r, editable: false, setsEditable: true };
      });
    }
    return pobWith(file, async () => {
      const r = await pob.buildSet(kind, Number(value), { link: !!link, save: true, name: path.basename(file, '.xml') });
      if (r.error) throw new Error(r.error);
      if (!r.xml) throw new Error('Path of Building did not save the build.');
      if (kind === 'skills' || kind === 'tree') { const cur = services.settings.get('pob') || {}; const mainGroups = { ...(cur.mainGroups || {}) }; delete mainGroups[file]; services.settings.set('pob', { ...cur, mainGroups }); }
      fs.writeFileSync(file, r.xml, 'utf8');
      delete r.xml;
      pob.loaded = { ...pob.loaded, mtime: fs.statSync(file).mtimeMs, summary: r };
      return { ...r, editable: true };
    });
  });
  // PoB's pickers under Main skill (Kinetic Blast: Projectile / Explosions, minion skills…), saved into snapshots
  handle('pob:skillOpt', ({ file, key, value } = {}) => {
    if (!pobIsSnapshot(file)) throw new Error('Only snapshots are changed here; pick this in Path of Building for your own builds.');
    if (!['active', 'part', 'stages', 'mines', 'minion', 'minionSkill'].includes(key)) throw new Error('Unknown option.');
    return pobWith(file, async () => {
      const r = await pob.skillOpt(key, typeof value === 'number' ? value : String(value ?? '').slice(0, 200), { save: true, name: path.basename(file, '.xml') });
      if (r.error) throw new Error(r.error);
      if (!r.xml) throw new Error('Path of Building did not save the build.');
      fs.writeFileSync(file, r.xml, 'utf8');
      delete r.xml;
      pob.loaded = { ...pob.loaded, mtime: fs.statSync(file).mtimeMs, summary: r };
      return { ...r, editable: true };
    });
  });
  // PoB's own item tooltip: the item, and what equipping it in each slot gives (its stat compares)
  handle('pob:itemTooltip', ({ file, text } = {}) => pobWith(file, () => pob.timeless('itemTooltip', { item: String(text || '').slice(0, 20000) })));
  handle('pob:upgrades', (a) => { const { file, asSkill } = typeof a === 'string' ? { file: a } : a || {}; return pobWith(file, () => pob.withSkill(asSkill, () => pob.upgrades())); });
  handle('pob:calcs', (file) => pobWith(file, () => pob.calcs()));
  handle('pob:breakdown', ({ file, ref } = {}) => pobWith(file, () => pob.breakdown(String(ref || ''))));
  handle('pob:autoConfig', (file) => pobWith(file, () => pob.timeless('autoConfig')));
  handle('pob:tree', (file) => pobWith(file, async () => ({ ...(await pob.tree()), editable: pobIsSnapshot(file) })));
  handle('pob:node', ({ file, id } = {}) => pobWith(file, () => pob.node(Number(id) || 0)));
  handle('pob:power', ({ file, from, count } = {}) => pobWith(file, () => pob.power(Number(from) || 0, Number(count) || 150)));
  handle('pob:anoints', ({ file, from, count, asSkill } = {}) => pobWith(file, () => pob.withSkill(asSkill, () => pob.anoints(Number(from) || 0, Number(count) || 40))));
  // the tree optimiser, on snapshots only; nothing is saved until you keep the result
  handle('pob:optStart', ({ file, ...o } = {}) => {
    if (!pobIsSnapshot(file)) throw new Error('Only snapshots are optimised here; take a snapshot of your character first.');
    return pobWith(file, () => pob.optStart({ goal: ['d', 'l', 'e'].includes(o.goal) ? o.goal : 'd', lifePct: Number(o.lifePct ?? 100), ehpPct: Number(o.ehpPct ?? 95), dpsPct: Number(o.dpsPct ?? 90), keepRes: o.keepRes !== false, keepChaos: !!o.keepChaos, useFree: !!o.useFree, maxIter: Math.min(80, Math.max(1, Number(o.maxIter) || 40)) }));
  });
  handle('pob:optStep', ({ file } = {}) => pobWith(file, async () => ({ ...(await pob.optStep()), editable: true })));
  handle('pob:optEnd', ({ file, keep } = {}) => pobWith(file, async () => {
    const r = await pob.optEnd({ keep: !!keep, name: path.basename(file, '.xml') });
    if (keep) {
      if (!r.xml) throw new Error('Path of Building did not save the build.');
      fs.writeFileSync(file, r.xml, 'utf8');
      pob.loaded = { ...pob.loaded, mtime: fs.statSync(file).mtimeMs, summary: r.summary };
    } else pob.loaded = null; // opened again from the file: the tree as it was
    return { kept: !!keep };
  }));
  // the trade site with these timeless jewel seeds (cheapest first), in your league
  handle('pob:timelessTrade', async ({ ids, seeds } = {}) => {
    const league = await services.getLeague();
    const filters = (seeds || []).slice(0, 40).flatMap((seed) => (ids || []).filter((id) => /^explicit\.pseudo_timeless_jewel_\w+$/.test(id)).map((id) => ({ id, value: { min: Number(seed), max: Number(seed) } })));
    const q = { query: { status: { option: services.settings.get('tradeStatus') || 'securable' }, stats: [{ type: 'count', value: { min: 1 }, filters }] }, sort: { price: 'asc' } };
    openExternal(`https://www.pathofexile.com/trade/search/${encodeURIComponent(league)}?q=${encodeURIComponent(JSON.stringify(q))}`);
    return { ok: true };
  });
  // the passive tree's art from your Path of Building folder (TreeData: the files of the tree GGG publishes),
  // read from disk when you look at the tree, never shipped with the app
  const treeArtCache = new Map();
  handle('pob:treeArt', ({ version, files } = {}) => {
    const st = pobState();
    if (!st.dir || !/^[\w.-]{1,40}$/.test(String(version || ''))) return {};
    const out = {};
    for (const f of (files || []).slice(0, 20)) {
      if (!/^[\w.-]{1,80}\.(png|jpg|jpeg|webp)$/i.test(f)) continue;
      const key = `${version}/${f}`;
      if (!treeArtCache.has(key)) {
        const file = path.join(st.dir, 'TreeData', version, f);
        if (!fs.existsSync(file)) { treeArtCache.set(key, null); continue; }
        const ext = f.split('.').pop().toLowerCase();
        const mime = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : `image/${ext}`;
        treeArtCache.set(key, `data:${mime};base64,${fs.readFileSync(file).toString('base64')}`);
      }
      if (treeArtCache.get(key)) out[f] = treeArtCache.get(key);
    }
    return out;
  });
  // the levelling plan: the order to take the tree in (gems per level come from pob:supportGems)
  handle('pob:levelPlan', ({ file, op, ...o } = {}) => {
    if (!['activeSkills', 'levelSkill'].includes(op)) throw new Error('Unknown levelling plan request.');
    return pobWith(file, () => pob.timeless(op, o));
  });
  // timeless jewels: every seed in one of your sockets, scored by PoB; "keep" puts the chosen one in the snapshot
  handle('pob:timeless', ({ file, op, ...o } = {}) => {
    const ops = ['timelessSockets', 'timelessStart', 'timelessStep', 'timelessResults', 'timelessShow', 'timelessEnd'];
    if (!ops.includes(op)) throw new Error('Unknown timeless jewel request.');
    if (op === 'timelessEnd' && o.keep && !pobIsSnapshot(file)) throw new Error('Only snapshots are changed here.');
    return pobWith(file, async () => {
      const r = await pob.timeless(op, op === 'timelessEnd' ? { keep: !!o.keep, seed: Number(o.seed) || null, save: !!o.keep, name: path.basename(file, '.xml') } : o);
      if (op === 'timelessEnd' && o.keep) {
        if (!r.xml) throw new Error('Path of Building did not save the build.');
        fs.writeFileSync(file, r.xml, 'utf8');
        delete r.xml;
        pob.loaded = { ...pob.loaded, mtime: fs.statSync(file).mtimeMs, summary: r.summary };
      }
      return r;
    });
  });
  // the best support gems for the main skill; "apply" puts them in the snapshot
  handle('pob:supportGems', ({ file, apply, ...o } = {}) => {
    if (apply && !pobIsSnapshot(file)) throw new Error('Only snapshots are changed here; change your own builds in Path of Building.');
    return pobWith(file, async () => {
      const opts = { level: Number(o.level) || null, quality: Number(o.quality ?? 20), awakened: !!o.awakened, exceptional: !!o.exceptional, keep: Array.isArray(o.keep) ? o.keep.map(Number) : [] };
      const r = await pob.supportGems({ ...opts, apply: !!apply, save: !!apply, name: path.basename(file, '.xml') });
      if (apply && r.xml) {
        fs.writeFileSync(file, r.xml, 'utf8');
        delete r.xml;
        pob.loaded = { ...pob.loaded, mtime: fs.statSync(file).mtimeMs, summary: r.summary };
      }
      return { ...r, editable: pobIsSnapshot(file) };
    });
  });
  // the tree of a snapshot changed here (your own builds are changed in Path of Building)
  handle('pob:treeEdit', ({ file, id, effect, undo } = {}) => {
    if (!pobIsSnapshot(file)) throw new Error('Only snapshots are changed here; open your own builds in Path of Building to change them.');
    return pobWith(file, async () => {
      const r = await pob.treeEdit({ id: Number(id) || null, effect: Number(effect) || null, undo: !!undo, save: true, name: path.basename(file, '.xml') });
      if (r.error || r.needEffect) return r;
      if (!r.xml) throw new Error('Path of Building did not save the build.');
      fs.writeFileSync(file, r.xml, 'utf8');
      delete r.xml;
      pob.loaded = { ...pob.loaded, mtime: fs.statSync(file).mtimeMs, summary: r.summary };
      return { ...r, editable: true };
    });
  });
  // "find the best item for me": a weighted-sum trade search made from what PoB says each stat is worth
  // (2 trade requests: the search and the top 10 listings, which PoB then tests in that slot)
  // PoB is only held while it works (the weights, then testing the listings): waiting for the trade site's rate
  // limit in between doesn't block the rest of the Path of Building page (the levelling guide, the tree…)
  handle('pob:findItem', (a = {}) => pobFindItem({ ...a, inPob: (fn) => pobWith(a.file, () => pob.withSkill(a.asSkill, fn)) }));
  handle('regex:campaignBuild', (a) => services.regexCampaignBuild(a || {}));
  handle('regex:beastBuild', (a) => services.regexBeastBuild(a || {}));
  handle('regex:mapTrade', async (a) => { const r = await services.regexMapTrade(a || {}); openExternal(r.url); return r; });
  handle('regex:savePreset', (a) => services.regexSavePreset(a || {}));
  handle('trade:list', () => services.tradeSearchList());
  handle('trade:save', (a) => services.tradeSearchSave(a || {}));
  handle('trade:remove', (key) => services.tradeSearchRemove(String(key || '')));
  handle('trade:move', (a) => services.tradeSearchMove(String(a?.key || ''), Number(a?.dir) || 1));
  handle('trade:check', (key) => services.tradeSearchCheck(String(key || '')));
  handle('trade:open', (key) => {
    const s = services.tradeSearchList().list.find((x) => x.key === key);
    if (!s) throw new Error('That search is gone.');
    shell.openExternal(s.link); // always a pathofexile.com/trade link (built from the parsed link)
    return true;
  });
  handle('regex:deletePreset', (a) => services.regexDeletePreset(a || {}));
  handle('clipboard:write', (t) => { clipboard.writeText(String(t ?? '').slice(0, 5000)); return true; });
  handle('ranks:set', (a) => services.setBaseRanks(a || {}));
  handle('ranks:kind', (a) => services.setRankKind(a || {}));
  handle('ranks:default', () => services.defaultRanks());
  handle('ranks:auto', (a) => services.autoRanks(a || {}));
  handle('matrix:opts', (a) => services.setBaseMatrixOpts(a || {}));
  handle('campaignHide:set', (a) => services.setCampaignHide(a || {}));
  handle('collection:list', () => services.collectionList());
  handle('collection:set', (a) => services.setCollected(a || {}));
  handle('collection:fromStash', () => services.collectionFromStash());
  handle('maps:hide', (a) => services.setMapHide(a || {}));
  handle('waystones:hide', (n) => services.setWaystoneHide(n));
  handle('currency:showAll', (on) => services.setShowAllCurrency(on));
  handle('filter:strictness', (level) => services.setStrictness(level));
  handle('filter:strictnessPreview', (level) => services.strictnessPreview(level));
  handle('bases:add', (a) => services.addMyBase(a || {}));
  handle('bases:update', ({ id, patch }) => services.updateMyBase(String(id), patch || {}));
  handle('bases:remove', (id) => services.removeMyBase(String(id)));
  handle('bases:style', (style) => services.setMyBasesStyle(style));
  handle('tiers:remove', (a) => services.removeTier(a || {}));
  handle('tiers:rename', (a) => services.renameTier(a || {}));
  handle('gems:where', (a) => {
    const { whereToGet } = require('../core/regex/gems');
    const out = {};
    for (const n of (Array.isArray(a?.names) ? a.names : []).slice(0, 200)) out[n] = whereToGet(String(n), String(a?.cls || ''));
    return out;
  });
  handle('art:icons', (names) => services.categoryArt(Array.isArray(names) ? names.map(String).slice(0, 60) : []));
  handle('tray:hide', () => { hideToTray(); return true; });
  // Settings → Quit: the same as the tray menu's Quit, for when the taskbar or tray icon can't be reached
  handle('app:quit', () => { quitting = true; setTimeout(() => app.quit(), 50); return true; });
  // small pictures (the menu, Settings) use the version drawn for small sizes, so they don't turn muddy
  // 'mark': the flask alone, without its square, for the menu next to the app's name
  const smallIcon = (kind) => {
    if (!s.get('customAppIcon') && iconStyle() === 'flask') { const i = flaskImage(kind === 'mark' ? 'icon-mark.png' : 'icon-small.png'); if (!i.isEmpty()) return i.toDataURL(); }
    return appIconImage().resize({ width: 64, height: 64, quality: 'best' }).toDataURL();
  };
  handle('appIcon:get', (kind) => smallIcon(kind));
  handle('appIcon:pick', async () => {
    const r = await dialog.showOpenDialog(mainWin, { title: 'Choose an icon for PoE Helper', properties: ['openFile'], filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'ico', 'bmp', 'gif'] }] });
    if (r.canceled || !r.filePaths[0]) return null;
    const img = nativeImage.createFromPath(r.filePaths[0]);
    if (img.isEmpty()) throw new Error('That image could not be read. Try a .png or .ico file.');
    const sq = Math.min(img.getSize().width, img.getSize().height);
    const crop = img.crop({ x: Math.floor((img.getSize().width - sq) / 2), y: Math.floor((img.getSize().height - sq) / 2), width: sq, height: sq });
    require('fs').writeFileSync(customIconPath(), crop.resize({ width: 256, height: 256, quality: 'best' }).toPNG());
    s.set('customAppIcon', true);
    applyAppIcon();
    return appIconImage().resize({ width: 64, height: 64, quality: 'best' }).toDataURL();
  });
  // the Overview's background picture: yours, kept in the app's folder (never shipped with the app)
  // each game has its own (PoE2: overview-bg2.jpg, overviewBgOff2)
  const bgP2 = () => s.get('game') === 'poe2';
  const overviewBgPath = () => path.join(app.getPath('userData'), bgP2() ? 'overview-bg2.jpg' : 'overview-bg.jpg');
  const bgOffKey = () => (bgP2() ? 'overviewBgOff2' : 'overviewBgOff');
  // yours if you picked one, else the theme's painting (unless you removed it)
  const overviewBgData = () => {
    try {
      const own = overviewBgPath();
      const shipped = path.join(ASSETS, `overview-${s.get('uiTheme') || 'midnight'}.jpg`);
      const file = fs.existsSync(own) ? own : !s.get(bgOffKey()) && fs.existsSync(shipped) ? shipped : null;
      if (!file) return null;
      return { url: `data:image/jpeg;base64,${fs.readFileSync(file).toString('base64')}`, shipped: file === shipped, credit: null };
    } catch { return null; }
  };
  // 1.0.55: the test picture put in place by hand on the owner's PC before the painting came with the app
  if (!s.get('overviewBgV1')) {
    try { if (fs.statSync(overviewBgPath()).size === 186507) fs.unlinkSync(overviewBgPath()); } catch { /* none */ }
    s.set('overviewBgV1', true);
  }
  handle('overviewBg:get', () => overviewBgData());
  handle('overviewBg:pick', async () => {
    const r = await dialog.showOpenDialog(mainWin, { title: 'Choose a background picture for the Overview', properties: ['openFile'], filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'bmp'] }] });
    if (r.canceled || !r.filePaths[0]) return overviewBgData();
    const img = nativeImage.createFromPath(r.filePaths[0]);
    if (img.isEmpty()) throw new Error('That picture could not be read. Try a .jpg or .png file.');
    const { width } = img.getSize();
    fs.writeFileSync(overviewBgPath(), (width > 2400 ? img.resize({ width: 2400, quality: 'best' }) : img).toJPEG(86));
    s.set(bgOffKey(), false);
    return overviewBgData();
  });
  handle('overviewBg:reset', () => { try { fs.unlinkSync(overviewBgPath()); } catch { /* none */ } s.set(bgOffKey(), true); return null; });
  handle('appIcon:style', (style) => {
    s.set('appIconStyle', style === 'classic' ? 'classic' : 'flask');
    s.set('customAppIcon', false);
    applyAppIcon();
    return smallIcon();
  });
  handle('icons:import', (a) => services.importIcon(a || {}));
  handle('icons:delete', (id) => services.deleteIcon(id));
  handle('sounds:data', (id) => services.soundData(id));
  handle('tiers:view', () => { const v = services.tierViewNow(); return v ? { ...v, scrolls: require('../core/filter/scrolls').scrollTiers(v), alwaysShow: services.settings.get('alwaysShow') || {} } : v; });
  handle('tiers:alwaysShow', ({ type, bases, on }) => services.setAlwaysShow(String(type), (bases || []).map(String), !!on));
  handle('tiers:prices', (type) => services.tierPrices(String(type)));
  handle('tiers:action', ({ key, action }) => services.setTierAction(String(key), ['Show', 'Hide', 'Off'].includes(action) ? action : null));
  handle('tiers:suggest', (type) => services.tierSuggest(String(type)));
  handle('review:run', (args) => services.priceReview(args || {}));
  handle('farm:dashboard', () => services.farmDashboard());
  handle('farm:group', (id) => services.farmGroup(id));
  handle('designer:state', () => services.designerState());
  handle('designer:random', () => require('../core/filter/designer').randomTheme());
  handle('designer:sizes', (o) => services.setSizeAdjust(o || {}));
  handle('designer:draft', (d) => services.designerSaveDraft(d || {}));
  handle('designer:apply', (a) => services.designerApply(a || {}));
  handle('designer:undo', () => services.designerUndo());
  handle('designer:saveTheme', ({ name, levels }) => services.designerSaveTheme(name, levels));
  handle('designer:deleteTheme', (id) => services.designerDeleteTheme(String(id)));
  handle('review:apply', (moves) => services.applyReviewMoves(Array.isArray(moves) ? moves : []));
  handle('review:undo', () => services.undoLastReview());
  handle('review:log', () => s.get('priceReviewLog') || []);
  handle('review:config', (patch) => {
    const cur = s.get('priceReview') || {};
    const next = { ...cur, ...(patch || {}) };
    if (patch?.categories) next.categories = { ...(cur.categories || {}), ...patch.categories };
    s.set('priceReview', next);
    applyAutoTier();
    return next;
  });
  // Optional: the real game font for item labels. We never ship it; you point us at your own copy.
  handle('font:get', () => {
    const p = s.get('labelFontPath');
    if (!p) return null;
    try {
      const buf = require('fs').readFileSync(p);
      if (buf.length > 5 * 1024 * 1024) return null;
      return { name: require('path').basename(p), data: buf.toString('base64') };
    } catch { return null; }
  });
  handle('font:pick', async () => {
    const r = await dialog.showOpenDialog(mainWin, { title: 'Choose the Fontin SmallCaps font file', properties: ['openFile'], filters: [{ name: 'Fonts', extensions: ['otf', 'ttf', 'woff', 'woff2'] }] });
    if (r.canceled || !r.filePaths?.[0]) return null;
    s.set('labelFontPath', r.filePaths[0]);
    overlay?.webContents.reload();
    return require('path').basename(r.filePaths[0]);
  });
  handle('font:clear', () => { s.set('labelFontPath', ''); overlay?.webContents.reload(); return true; });
  handle('tiers:stale', () => services.staleMoves());
  handle('filter:age', () => services.filterAge());
  handle('tiers:dropStale', () => services.dropStaleMoves());
  handle('tiers:unlisted', (type) => services.unlistedItems(type));
  handle('tiers:move', ({ type, bases, to, force }) => services.moveBases(String(type), (bases || []).map(String), String(to), { force: !!force }));
  handle('tiers:style', ({ key, style }) => services.setTierStyle(String(key), style || null));
  handle('rarelooks:theme', (o) => services.rareLooksFromTheme(o || {}));
  handle('tiers:styles', ({ keys, style }) => services.setTierStyles(Array.isArray(keys) ? keys : [], style || null));
  handle('tiers:reset', (args) => services.resetTiers(args || {}));
  handle('themes:list', () => services.themes());
  handle('themes:save', ({ name, onlyEdited }) => services.saveTheme(name, { onlyEdited }));
  handle('themes:apply', (id) => services.applyTheme(id));
  handle('themes:delete', (id) => services.deleteTheme(id));
  handle('filterShare:export', async () => {
    const r = await dialog.showSaveDialog(mainWin, { title: 'Export your loot filter settings', defaultPath: 'loot-filter.poehelper.json', filters: [{ name: 'PoE Helper loot filter settings', extensions: ['json'] }] });
    if (r.canceled || !r.filePath) return null;
    require('fs').writeFileSync(r.filePath, services.exportFilterSettings(), 'utf8');
    return r.filePath;
  });
  handle('filterShare:import', async () => {
    const r = await dialog.showOpenDialog(mainWin, { title: 'Import loot filter settings', properties: ['openFile'], filters: [{ name: 'PoE Helper loot filter settings', extensions: ['json'] }] });
    if (r.canceled || !r.filePaths?.[0]) return null;
    return services.importFilterSettings(require('fs').readFileSync(r.filePaths[0], 'utf8'));
  });
  handle('filterShare:undo', () => services.undoImportFilterSettings());
  // the app's own settings (hotkeys, macros, price check, regex, trade searches): never the login or folders
  const afterAppImport = () => {
    services.applySettings();
    hotkeysPaused = false; registerHotkeys();
    startClipboardWatcher();
    applyAppIcon();
    for (const w of BrowserWindow.getAllWindows()) { try { w.webContents.send('uiTheme:changed', s.get('uiTheme')); } catch { /* closed */ } }
  };
  handle('appShare:export', async () => {
    const r = await dialog.showSaveDialog(mainWin, { title: 'Export your app settings', defaultPath: 'app-settings.poehelper.json', filters: [{ name: 'PoE Helper app settings', extensions: ['json'] }] });
    if (r.canceled || !r.filePath) return null;
    require('fs').writeFileSync(r.filePath, services.exportAppSettings(), 'utf8');
    return r.filePath;
  });
  handle('appShare:import', async () => {
    const r = await dialog.showOpenDialog(mainWin, { title: 'Import app settings', properties: ['openFile'], filters: [{ name: 'PoE Helper app settings', extensions: ['json'] }] });
    if (r.canceled || !r.filePaths?.[0]) return null;
    const out = services.importAppSettings(require('fs').readFileSync(r.filePaths[0], 'utf8'));
    afterAppImport();
    return out;
  });
  handle('appShare:undo', () => { services.undoImportAppSettings(); afterAppImport(); return true; });
  handle('appShare:canUndo', () => services.canUndoAppImport());
  handle('filterShare:canUndo', () => services.canUndoImport());
  handle('themes:export', async (id) => {
    const json = services.exportTheme(id);
    const name = (services.themes().find((t) => t.id === id)?.name || 'theme').replace(/[^\w -]+/g, '');
    const r = await dialog.showSaveDialog(mainWin, { title: 'Export theme', defaultPath: `${name}.poetheme.json`, filters: [{ name: 'PoE Helper theme', extensions: ['json'] }] });
    if (r.canceled || !r.filePath) return null;
    require('fs').writeFileSync(r.filePath, json, 'utf8');
    return r.filePath;
  });
  handle('themes:import', async () => {
    const r = await dialog.showOpenDialog(mainWin, { title: 'Import theme', properties: ['openFile'], filters: [{ name: 'PoE Helper theme', extensions: ['json'] }] });
    if (r.canceled || !r.filePaths?.[0]) return null;
    return services.importTheme(require('fs').readFileSync(r.filePaths[0], 'utf8'));
  });
  handle('filter:explain', (text) => {
    const item = services.readItem(text); // a magic item's base without its prefix and suffix
    const doc = item && services.filters.parsedActive();
    return doc ? require('../core/filter/matcher').explain(doc, item) : null;
  });
  handle('filter:render', (rule) => require('../core/filter/parser').renderBlock(rule));

  handle('overlay:hide', () => overlay?.hide());
  handle('overlay:resize', (h) => {
    if (!overlay) return;
    const b = overlay.getBounds();
    const d = screen.getDisplayMatching(b).workArea;
    const height = Math.round(Math.max(120, Math.min(900 * overlayScale(), d.height - 16, h)));
    // grow upwards when there's no room below, so the popup never ends up off screen
    const y = Math.max(d.y + 8, Math.min(b.y, d.y + d.height - height - 8));
    ignoreMoveUntil = Date.now() + 400;
    overlay.setBounds({ x: b.x, y, width: b.width, height });
  });
  handle('overlay:keep', (on) => keepOverlay(!!on));
  handle('overlay:resetPos', () => { services.settings.set('overlayPos', null); return true; });
  handle('shell:open', (url) => openExternal(url));
  // an error in a window: written to the error log with where it happened
  handle('app:error', (e = {}) => { logError(`window error (${String(e.page || '?').slice(0, 40)})`, Object.assign(new Error(String(e.message || 'unknown').slice(0, 500)), { stack: String(e.stack || '').slice(0, 4000) })); return true; });
  handle('app:openLogs', () => shell.openPath(app.getPath('userData')));
  // one zip on the Desktop with what's needed to find a problem (no login): shown in Explorer to send on
  handle('app:report', () => {
    const files = services.reportFiles({ hotkeys: hotkeyStatus, gameFound: (() => { try { return require('./foreground').poeInFront() !== null; } catch { return null; } })() });
    const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ').replace(':', '');
    let dir = app.getPath('userData');
    try { dir = app.getPath('desktop'); } catch { /* no desktop */ }
    const file = path.join(dir, `PoE Helper report ${stamp}.zip`);
    fs.writeFileSync(file, require('../core/zip').makeZip(files));
    log('report made', file, files.map((f) => f.name).join(', '));
    shell.showItemInFolder(file);
    return { file, files: files.map((f) => f.name) };
  });
  handle('rewards2:set', (patch) => rewards2.set(patch));
  // no argument: how it is now; true / false: switch it (the game saves its own config over ours when it closes)
  handle('ritual2:filter', async (on) => {
    const R = require('../core/poe2/ritual-filter');
    const dir = require('../core/filter/manager').detectFilterDir('poe2');
    if (typeof on !== 'boolean') return R.ritualFilter(dir);
    if (process.platform === 'win32') { // shortcut: no check on Linux, add one when players there ask for it
      const { stdout } = await require('util').promisify(require('child_process').execFile)('tasklist', ['/FI', 'IMAGENAME eq PathOfExile*', '/FO', 'CSV', '/NH'], { windowsHide: true, timeout: 10000 });
      if (/PathOfExile/i.test(stdout)) throw new Error('Close Path of Exile first, then switch this. The game would undo the change.');
    }
    return R.setRitualFilter(dir, on);
  });
  handle('lab:get', (a) => services.labLayout(a || {}));
  handle('lab:show', (diff) => { toggleLab(services.LAB_DIFFS.some((d) => d.id === diff) ? diff : services.settings.get('labLast') || 'uber'); return true; });
  handle('lab:hide', () => { labWin?.hide(); return true; });
  handle('campaign:get', () => ({ ...campaignWhere(), zones: campaign2.ZONES, source: campaign2.SOURCE }));
  handle('campaign:goto', (i) => { const n = Number(i); if (!(n >= 0 && n < campaign2.ZONES.length)) throw new Error('No such zone'); return campaignSave({ at: n }); });
  handle('campaign:reset', () => campaignSave({ at: 0, here: '' }));
  handle('campaign:show', () => { toggleCampaign(true); return true; });
  handle('campaign:hide', () => { campWanted = false; campWin?.hide(); return true; });
  handle('campaign:fold', (on) => { services.settings.set('campaignFolded', !!on); return campaignSave({}); });
  handle('campaign:xpHide', () => { const s = campaignWhere(); xpDismissed = [s.here, s.charLvl, s.areaLvl].join('|'); xpWanted = false; xpWin?.hide(); return true; });
  handle('campaign:xpFit', (px) => {
    if (!xpWin || xpWin.isDestroyed()) return false;
    const { x, y, width } = xpWin.getBounds();
    xpWin.setBounds({ x, y, width, height: Math.round(Math.min(200, Math.max(24, Number(px) || 56))) });
    return true;
  });
  handle('campaign:fit', (px) => {
    if (!campWin || campWin.isDestroyed()) return false;
    const { x, y, width } = campWin.getBounds();
    campWin.setBounds({ x, y, width, height: Math.round(Math.min(700, Math.max(24, Number(px) || 200))) });
    return true;
  });
  handle('campaign:compact',(on) => { services.settings.set('campaignCompact', !!on); return campaignSave({}); });
  handle('campaign:opacity', (v) => { const o = Math.min(1, Math.max(0.3, Number(v) || 1)); services.settings.set('campaignOpacity', o); campWin?.setOpacity(o); return o; });
  handle('lab:favorite', (diff) => { const v = services.LAB_DIFFS.some((d) => d.id === diff) ? diff : null; services.settings.set('labFavorite', v); return v; });
  handle('lab:opacity', (v) => { const o = Math.min(1, Math.max(0.3, Number(v) || 1)); services.settings.set('labOpacity', o); labWin?.setOpacity(o); return o; });
  // the wrong game warning's button: the app's window does the switch, as its own PoE1 / PoE2 buttons do
  handle('game:switch', (g) => { if (g === 'poe1' || g === 'poe2') mainWin?.webContents.send('app:goto', { game: g }); overlay?.hide(); });
  // the price check's App button: show the app, and the item's tier in the Loot filter when it has one
  handle('app:show', (a) => {
    if (!mainWin) return;
    if (mainWin.isMinimized()) mainWin.restore();
    mainWin.show(); mainWin.focus();
    if (a?.goto) mainWin.webContents.send('app:goto', a.goto);
  });
}

// ---------------- lifecycle ----------------

app.on('second-instance', () => mainWin?.show());

if (process.platform === 'win32') app.setAppUserModelId(APP_ID);

// ---------------- Path of Building (your installed copy, run headless) ----------------
// It only runs to save a snapshot of your character, and stops again after a few idle minutes.
let pob = null;
let pobIdle = null;
function pobDirNow() {
  if (!services) return null;
  return require('./pob').findPobDir((services.settings.get('pob') || {}).dir, undefined, services.gameNow());
}
function pobState() {
  const P = require('./pob');
  const st = services.settings.get('pob') || {};
  const dir = P.findPobDir(st.dir, undefined, services.gameNow());
  const dirs = P.buildsDirs(app.getPath('documents'), services.gameNow());
  const buildsDir = st.buildsDir && fs.existsSync(st.buildsDir) ? st.buildsDir : dirs.find((d) => fs.existsSync(d)) || dirs[dirs.length - 1];
  return {
    dir, dirFound: !!dir, buildsDir, character: st.character || null, charView: st.charView || {}, watchClipboard: st.watchClipboard !== false, find: st.find || null, last: st.last || null,
    current: pobCurrent(st, buildsDir), levelling: st.levelling && fs.existsSync(st.levelling) ? st.levelling : null,
    state: pob?.state || 'off', error: pob?.error || null, platform: process.platform,
    oauth: { available: oauthNow().available, loggedIn: oauthNow().loggedIn(), user: oauthNow().user() },
  };
}
// PoE2 has no snapshot (GGG gives PoE2 characters only to apps it signs off): you import in PoB2 and save,
// and a build saved there after you last picked one becomes the build you work with
function pobCurrent(st, buildsDir) {
  if (services.gameNow() === 'poe2') {
    const newest = require('./pob').listBuilds(buildsDir)[0];
    if (newest && newest.mtime > (st.currentAt || 0)) return newest.file;
  }
  return st.current && fs.existsSync(st.current) ? st.current : null;
}
async function pobReady(dir) {
  if (!pob) pob = new (require('./pob').PobEngine)({ utilityProcess, hostFile: path.join(__dirname, '..', 'pob', 'host.lua'), workerFile: path.join(__dirname, 'pob-worker.js'), cacheDir: path.join(app.getPath('userData'), 'pob-cache'), log });
  clearTimeout(pobIdle);
  try {
    await pob.start(dir);
  } catch (e) {
    log('pob', e.message);
    throw new Error(`Path of Building didn't start: ${e.message}`);
  }
}

async function pobFindItem({ slot, focus = 'balanced', maxLevel = null, maxPrice = null, unit = 'chaos', betterOnly = true, inPob = (fn) => fn() }) {
  const T = require('../core/pob-trade');
  const P = require('./pob');
  // what it's doing right now, shown on the page (the GGG rate limit can make a step wait)
  const step = (text) => mainWin?.webContents.send('pob:findProgress', { text });
  const limitWait = () => Math.ceil((services.limiter?.waitTime?.('trade-search') || 0) / 1000);
  step('Path of Building works out what each stat is worth…');
  const all = T.CANDIDATES;
  const w = await inPob(() => pob.weights(slot, all.map((c) => c.line)));
  if (w.error) throw new Error(w.error);
  const cands = T.candidatesFor(w.type);
  if (!cands.length) throw new Error(`Searching for ${w.type || 'this kind of item'} isn't supported yet.`);
  const results = cands.map((c) => w.results[all.indexOf(c)]);
  const stats = await services.ggg.tradeStats();
  const loggedIn = services.ggg.hasSession();
  const found = T.weightsFrom(results, cands, stats, { focus });
  const { missing } = found;
  const weights = T.limitWeights(found.weights, { loggedIn });
  if (!weights.length) throw new Error('None of the mods Path of Building tried make this build stronger in that slot, so there is nothing to search for.');
  const league = await services.getLeague();
  const divine = await services.ninja.divinePrice(league).catch(() => null);
  let maxPriceChaos = Number(maxPrice) || null;
  if (maxPriceChaos && unit === 'divine') {
    if (!divine) throw new Error('poe.ninja has no Divine Orb price right now; give the price in chaos.');
    maxPriceChaos *= divine;
  }
  // at least as good as your item: the weighted sum your own item has with these weights (what the trade site
  // counts for a listing), a little under so the same item still shows. Before, PoB's whole worth of your item
  // against a blank base was used, which counts the base's own damage too and was far too high.
  const f = T.FOCUS[focus] || T.FOCUS.balanced;
  let curMods = [];
  try { const it = w.currentText ? services.readItem(w.currentText) : null; if (it) curMods = require('../core/trade').matchItemMods(stats, it); } catch (e) { log('find item: own item not read', e.message); }
  const sumFor = (list) => (betterOnly ? Math.floor(T.itemSum(curMods, list) * 0.95 * 100) / 100 : 0);
  const minSum = sumFor(weights);
  const make = (list, min) => T.buildWeightedQuery({ weights: list, category: T.CATEGORY[w.type], maxLevel, maxPriceChaos, minSum: min, status: services.settings.get('tradeStatus') || 'securable' });
  // the whole search, opened on the trade site itself (your browser is logged in there, so it allows more filters)
  const full = make(found.weights.slice(0, 35), sumFor(found.weights.slice(0, 35)));
  const siteUrl = `https://www.pathofexile.com/trade/search/${encodeURIComponent(league)}?q=${encodeURIComponent(JSON.stringify({ query: full.query, sort: full.sort }))}`;
  // "Query is too complex": try again with fewer stats (the ones worth most); the sum of your item is worked out
  // again for the stats kept
  // how many stats the trade site took last time: start there, so a refused search isn't sent again each time
  const maxKey = loggedIn ? 'findMaxStatsIn' : 'findMaxStats'; // logged in, the trade site takes more
  const took = Number(services.settings.get(maxKey)) || 0;
  const first = took ? Math.min(weights.length, took) : weights.length;
  const sizes = [...new Set([first, 15, 8, 6, 5, 4, 3].filter((n) => n <= first))];
  let res = null;
  let used = weights;
  let refused = null;
  for (const n of sizes) {
    used = weights.slice(0, n);
    const body = make(used, sumFor(used));
    const wait = limitWait();
    // a long wait (the trade site slows you down after refused searches): open the search on the site instead
    if (wait > 20) { refused = new Error(`The trade site asks to wait ${wait} seconds before the next search, so the search was opened on the trade site instead.`); break; }
    step(wait > 1 ? `Waiting ${wait} s for the trade site's rate limit, then searching with ${n} stats…` : `Searching the trade site with ${n} stats…`);
    try {
      res = await services.ggg.tradeSearch(league, body, { login: true });
      refused = null;
      if (n < weights.length) services.settings.set(maxKey, n);
      break;
    } catch (e) {
      log('pob trade search refused', n, e.message);
      refused = e;
      if (!/too complex|reduce the amount of filters/i.test(e.message)) break;
      services.settings.set(maxKey, Math.max(3, n - 1)); // next time it starts with fewer
    }
  }
  const base = { slot, type: w.type, base: w.base, current: w.currentName, siteUrl, weights: used.map(({ text, tradeWeight, line }) => ({ text, weight: tradeWeight, line })), missing, minSum: sumFor(used), listings: [], loggedIn, leftOut: found.weights.length - used.length };
  if (!res) return { ...base, refused: refused?.message || 'The trade site refused the search.', url: siteUrl, total: 0 };
  const out = { ...base, url: services.ggg.tradeUrl(league, res.id), total: res.total ?? res.result?.length ?? 0 };
  if (!res.result?.length) return out;
  step('Getting the best 10 listings…');
  const fetched = await services.ggg.tradeFetch(res.id, res.result.slice(0, 10));
  const started = Date.now();
  let k = 0;
  const count = (fetched.result || []).filter((r) => r?.item).length;
  await inPob(async () => { for (const r of fetched.result || []) {
    if (!r?.item) continue;
    k += 1;
    step(`Path of Building tests listing ${k} of ${count} in your build…`);
    // a minute at most for the tests: the rest are listed untested
    const late = Date.now() - started > 60000;
    const text = T.itemTextFromTrade(r.item);
    const p = r.listing?.price;
    const chaos = p ? (p.currency === 'divine' && divine ? p.amount * divine : p.currency === 'chaos' ? p.amount : null) : null;
    let test = null;
    if (!late) try {
      const c = await pob.compare(text);
      const s = P.summarise(c)?.slots.find((x) => x.slot === slot) || null;
      test = s ? { dps: s.changes.find((x) => x.key === 'dps') || null, changes: s.changes.filter((x) => x.key !== 'dps') } : null;
    } catch { /* PoB couldn't read it: still listed */ }
    out.listings.push({
      id: r.id, name: [r.item.name, r.item.typeLine].filter(Boolean).join(', ').replace(/<<[^>]*>>/g, ''), ilvl: r.item.ilvl, level: (r.item.requirements || []).find((q) => q.name === 'Level')?.values?.[0]?.[0] || null,
      price: p ? { amount: p.amount, currency: p.currency, chaos } : null, seller: r.listing?.account?.name || null, whisper: r.listing?.whisper || null,
      mods: [...(r.item.implicitMods || []).map((m) => `${m} (implicit)`), ...(r.item.explicitMods || []), ...(r.item.craftedMods || []).map((m) => `${m} (crafted)`)],
      text, test, full: !!w.full,
    });
  } });
  // best first by what PoB says each one does to your build (the trade sum is an estimate)
  const score = (l) => (l.test ? f.dps * (l.test.dps?.pct || 0) + f.ehp * ((l.test.changes.find((c) => c.key === 'TotalEHP')?.pct) || 0) : -Infinity);
  out.listings.sort((a, b) => score(b) - score(a));
  return out;
}

/** A build file in the PoE Helper snapshots folder. */
function pobIsSnapshot(file) {
  if (!file) return false;
  const dir = path.join(pobState().buildsDir, 'PoE Helper snapshots');
  return path.resolve(path.dirname(file)).toLowerCase() === path.resolve(dir).toLowerCase();
}

let pobQueue = Promise.resolve();
function pobIdleLater() {
  clearTimeout(pobIdle);
  pobIdle = setTimeout(() => { pob?.stop(); mainWin?.webContents.send('pob:changed'); }, 5 * 60 * 1000);
}
/** Runs fn with that build loaded in PoB; calls wait their turn. */
function pobWith(file, fn) {
  const job = pobQueue.then(async () => {
    const st = pobState();
    if (!st.dir) throw new Error('Path of Building (Community) wasn\'t found. Choose its folder on the Path of Building page.');
    if (!file || !fs.existsSync(file)) throw new Error('That build file is gone. Pick another one.');
    try {
      await pobReady(st.dir);
      const cur = services.settings.get('pob') || {};
      await pob.load(file, cur.mainGroups?.[file] || null, pobIsSnapshot(file) ? null : cur.buildSets?.[file] || null);
      return await fn();
    } finally { pobIdleLater(); }
  });
  pobQueue = job.catch(() => {});
  return job;
}

// A snapshot of your character, like PoB's Import tab: your gear, gems, tree and jewels from pathofexile.com
// (2-3 requests with your POESESSID), made into a build by PoB itself and saved in your builds folder.
let pobSnapshotBusy = false;
function pobSnapshot() {
  const job = pobQueue.then(() => pobSnapshotNow());
  pobQueue = job.catch(() => {});
  return job;
}
async function pobSnapshotNow() {
  if (pobSnapshotBusy) throw new Error('A snapshot is already being saved.');
  pobSnapshotBusy = true;
  const P = require('./pob');
  try {
    const st = pobState();
    if (!st.dir) throw new Error('Path of Building (Community) wasn\'t found. Install it, or choose its folder on the Path of Building page.');
    const cfg = services.settings.get('pob') || {};
    const ggg = services.ggg;
    // ask pathofexile.com while PoB starts
    const started = pobReady(st.dir);
    started.catch(() => {});
    let character;
    let items;
    let passives;
    const poe2 = services.gameNow() === 'poe2';
    if (poe2) {
      // GGG's OAuth API: the list, then the character with everything in one (2 requests)
      const auth = await oauthAuth();
      const list = (await services.ggg2.oauthCharacters(auth)).map((c) => ({ ...c, lastActive: c.current }));
      const c = P.pickCharacter(list, cfg.character) || P.pickCharacter(list);
      if (!c) throw new Error('No PoE2 characters found on your account.');
      character = await services.ggg2.oauthCharacter(auth, c.name);
      if (!character) throw new Error(`pathofexile.com didn't send ${c.name}.`);
    } else if (cfg.character) {
      items = await ggg.characterItems(cfg.character);
      character = { name: cfg.character, ...(items?.character || {}) };
    } else {
      const c = P.pickCharacter(await ggg.characters({ maxAgeMs: 60 * 1000 }));
      if (!c) throw new Error('No characters found on your account.');
      items = await ggg.characterItems(c.name);
      character = { ...c, ...(items?.character || {}) };
    }
    character.league = character.league || '';
    if (!poe2) passives = await ggg.characterPassives(character.name);
    await started;
    const file = P.snapshotFile(st.buildsDir, character.name);
    // your Configuration ticks from this character's last snapshot (set in the app or in PoB), so you don't tick them again
    let config = null;
    const prev = P.lastSnapshotOf(path.dirname(file), character.name);
    if (prev) {
      try {
        config = P.configFromXml(fs.readFileSync(prev, 'utf8'));
        for (const k of P.CONFIG_FROM_IMPORT) delete config[k];
      } catch { config = null; }
    }
    const r = await pob.importCharacter({ character, items, passives, name: path.basename(file, '.xml'), config, poe2 });
    if (!r.xml) throw new Error(r.error || 'Path of Building made no build.');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, r.xml, 'utf8');
    delete r.xml;
    delete r.id;
    services.settings.set('pob', { ...(services.settings.get('pob') || {}), current: file, last: { file, at: Date.now(), character: character.name, summary: r } });
    log('pob snapshot', file);
    mainWin?.webContents.send('pob:changed');
    return { file, character: character.name, summary: r };
  } finally {
    pobSnapshotBusy = false;
    if (pob) pob.loaded = null; // the import replaced the build PoB had open
    pobIdleLater();
  }
}
async function pobSnapshotNotify() {
  try {
    const r = await pobSnapshot();
    notify(`Saved a Path of Building snapshot of ${r.character}.`);
  } catch (e) {
    notify(`Path of Building snapshot failed: ${e.message}`);
  }
}

/** A page's text (build code sites), with the app's name as the user agent. */
async function webText(url, opts = {}) {
  const r = await fetch(url, { ...opts, headers: { 'User-Agent': `PoE Helper/${app.getVersion()}`, ...(opts.headers || {}) }, signal: AbortSignal.timeout(20000) });
  const t = await r.text();
  if (!r.ok) throw new Error(`${new URL(url).hostname} said ${r.status}${t && t.length < 200 ? `: ${t.trim()}` : ''}`);
  return t;
}

/** A Path of Building code or link (pobb.in, pob.codes, poe.ninja…) saved as a build in the snapshots folder. */
async function importBuildCode({ text, name, fileName } = {}) {
  const C = require('../core/pob-code');
  let code = String(text || '').trim();
  if (!code) throw new Error('Paste a Path of Building code or link first.');
  let site = null;
  if (C.isLink(code)) {
    const src = C.linkSource(code);
    if (!src) throw new Error('Path of Building doesn\'t import from that site. Links from pobb.in, pob.codes, poe.ninja, Maxroll, Pastebin, Rentry and poedb work.');
    site = src.site;
    code = (await webText(src.raw)).trim();
  }
  const xml = C.decode(code);
  const info = C.infoFromXml(xml);
  const st = pobState();
  const dir = path.join(st.buildsDir, 'PoE Helper snapshots');
  fs.mkdirSync(dir, { recursive: true });
  const d = new Date();
  const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}-${String(d.getMinutes()).padStart(2, '0')}`;
  const what = [info.ascendancy || info.className, info.level, info.skill].filter(Boolean).join(' ');
  const base = String(name || '').trim() === 'Levelling' ? `Levelling ${what}` : String(name || '').trim() || `Imported ${what}`;
  const clean = base.replace(/[\\/:*?"<>|\x00-\x1f]/g, '-').slice(0, 80).trim() || 'Imported build';
  // fileName: an exact name (the default levelling guides), no date added
  const exact = fileName ? String(fileName).replace(/[\\/:*?"<>|\x00-\x1f]/g, '-').slice(0, 80).trim() : '';
  let file = path.join(dir, exact ? `${exact}.xml` : `${clean} ${stamp}.xml`);
  for (let i = 2; fs.existsSync(file); i++) file = path.join(dir, exact ? `${exact} (${i}).xml` : `${clean} ${stamp} (${i}).xml`);
  fs.writeFileSync(file, xml, 'utf8');
  return { file, info, site };
}

// Levelling guides every copy of the app starts with: imported from their links once (in the background,
// a few seconds after start), named "Levelling <name>". One you removed isn't brought back.
const DEFAULT_GUIDES = [
  { name: 'Zerker', url: 'https://pobb.in/ji8ZB1NskiTj' },
  { name: 'Minion slam', url: 'https://pobb.in/K1f2lwixSrbW' },
];
function importDefaultGuides() {
  const done = new Set(services.settings.get('defaultGuidesDone') || []);
  const todo = DEFAULT_GUIDES.filter((g) => !done.has(g.url));
  if (!todo.length || services.gameNow() === 'poe2' || !pobState().buildsDir) return; // PoE1 guides: never in PoB2's folder
  setTimeout(async () => {
    for (const g of todo) {
      try {
        const dir = path.join(pobState().buildsDir, 'PoE Helper snapshots');
        const have = fs.existsSync(path.join(dir, `Levelling ${g.name}.xml`));
        if (!have) await importBuildCode({ text: g.url, fileName: `Levelling ${g.name}` });
        done.add(g.url);
        services.settings.set('defaultGuidesDone', [...done]);
        const cur = services.settings.get('pob') || {};
        if (!cur.levelling || !fs.existsSync(cur.levelling)) services.settings.set('pob', { ...cur, levelling: path.join(dir, `Levelling ${g.name}.xml`) });
        mainWin?.webContents.send('pob:buildsChanged');
      } catch (e) { log('default levelling guide', g.name, e.message); }
    }
  }, 5000);
}

/**
 * setup.json in the app's data folder, read once at start and then deleted: a levelling guide build and saved
 * gem searches to add (handy for setting up a friend's copy). Anything that doesn't check out is skipped.
 * { "levelling": "C:\\...\\build.xml", "gemSearches": [{ "name": "Slam leveling", "gems": ["Ground Slam", ...] }] }
 */
function applySetupFile() {
  const f = path.join(app.getPath('userData'), 'setup.json');
  if (!fs.existsSync(f)) return;
  try {
    const j = JSON.parse(fs.readFileSync(f, 'utf8'));
    const cur = services.settings.get('pob') || {};
    if (typeof j.levelling === 'string' && /\.xml$/i.test(j.levelling) && fs.existsSync(j.levelling)) services.settings.set('pob', { ...cur, levelling: j.levelling });
    const known = new Set(require('../core/regex/gems').gemList().map((g) => g.name));
    for (const g of Array.isArray(j.gemSearches) ? j.gemSearches.slice(0, 20) : []) {
      const picks = (Array.isArray(g?.gems) ? g.gems : []).map(String).filter((n) => known.has(n));
      if (g?.name && picks.length) services.regexSavePreset({ name: String(g.name).slice(0, 60), kind: 'gems-0', choices: { picks, cls: '', act: 0 } });
    }
    // levelling guides from links: imported once the app is up (the last one is shown, unless "levelling" picked one)
    const keepGuide = typeof j.levelling === 'string' && fs.existsSync(j.levelling);
    const links = (Array.isArray(j.levellingImports) ? j.levellingImports : []).map(String).filter((u) => /^https:\/\//.test(u)).slice(0, 10);
    if (links.length) setTimeout(async () => {
      for (const u of links) {
        try {
          const r = await importBuildCode({ text: u, name: 'Levelling' });
          if (!keepGuide) services.settings.set('pob', { ...(services.settings.get('pob') || {}), levelling: r.file });
          log('levelling guide imported', r.file);
        } catch (e) { log('levelling guide import failed', u, e.message); }
      }
    }, 3000);
    log('setup.json applied');
  } catch (e) { log('setup.json skipped', e.message); }
  try { fs.unlinkSync(f); } catch { /* ignore */ }
}

app.whenReady().then(async () => {
  markRunning();
  services = createServices({ dataDir: app.getPath('userData'), secrets, log, labBrowser, webFetch: (url, o) => net.fetch(url, o) });
  applySetupFile();
  registerIpc();
  importDefaultGuides();
  createMainWindow();
  createOverlay();
  createTray();
  if (iconTint() || services.settings.get("customAppIcon") || services.settings.get("appIconStyle") === "classic") applyAppIcon();
  // automatic updates from GitHub Releases (installed app only)
  updater = require('./updater').createUpdater({
    app,
    log,
    onStatus: (st) => {
      mainWin?.webContents.send('update:status', st);
      if (st.state === 'ready') {
        notify(`PoE Helper ${st.latest} is ready. Restart it from the tray or Settings, or it installs when you quit.`);
        rebuildTrayMenu();
      }
    },
  });
  updater.start();
  // Ctrl+D was the default before; Alt+E is the default now.
  if (services.settings.get('hotkeyPrice') === 'Ctrl+D') services.settings.set('hotkeyPrice', 'Alt+E');
  registerHotkeys();
  // preview copies of the game's alert sounds, made from your install (again after a patch)
  setTimeout(() => { const r = services.refreshGameSounds(); if (r) mainWin?.webContents.send('gameSounds:changed', r); }, 4000);
  applyLoginItem();
  watchMouseForOverlay();
  startClipboardWatcher();
  applyPobClipboard();
  applyAutoSnapshot();
  applyCampaignTail();
  applyFilterWatch();
  applyAutoTier();
  startTradeWatch();
  rewards2 = require('./rewards2').createRewards2({ services, log });
  rewards2.apply();
  temple2 = require('./temple2').createTemple2({ services, log, dir: app.getPath('userData'), ocr: (area) => rewards2.ocr(area), onRead: (t) => { try { mainWin?.webContents.send('temple2:read', t); } catch { /* closed */ } } });
  temple2.apply();
  deathClips = require('./death-clips').createDeathClips({
    enabled: () => services.settings.get('deathClips'), source: streamSource, logPath: () => clientLog(services.gameNow()), follow: followLog, dir: clipsDir(), log, notify,
    sound: () => services.settings.get('deathSound'),
    overlayFocused: () => { const w = BrowserWindow.getFocusedWindow(); return !!w && [overlay, labWin, campWin, xpWin].includes(w); },
    onSaved: (t) => { try { mainWin?.webContents.send('toast', t); } catch { /* closed */ } },
  });
  setInterval(checkGame, 3000);
  // which league is running: GGG's list knows a new one at once (1 request now and every 3 hours)
  const leagueCheck = () => services.gameNow() === 'poe2' ? Promise.resolve() : services.refreshLeague().then((r) => { if (r.changed) { notify(`New league: PoE Helper now uses ${r.league}.`); } }).catch((e) => log('league check', e.message));
  setTimeout(leagueCheck, 5000);
  setInterval(leagueCheck, 3 * 3600 * 1000);
  // Warm only what every price check needs (league + currency): 2 small poe.ninja requests, cached.
  services.getLeague().then((l) => services.ninja.category(l, 'Currency')).catch((e) => log('warmup', e.message));
  // your Path of Building build, loaded in the background so item checks can compare against it
  // Rewrite the "(helper)" filter at start, so a fix in a new version (or a FilterBlade update)
  // reaches the game without you having to change anything first.
  if (services.settings.get('economy')?.enabled) services.regenerateEconomy().catch(() => {});
  else if (services.filters.basePath()) { try { services.filters.write(); } catch (e) { log('startup write', e.message); } }
});

app.on('will-quit', () => {
  markClosed();
  try { chatMacros?.stop(); } catch { /* ignore */ }
  globalShortcut.unregisterAll();
  stopHook();
  stopClipboardWatcher();
  deathClips?.stop();
  services?.networth.stopAuto();
  services?.filters.unwatch();
  pob?.stop();
});

app.on('before-quit', () => { quitting = true; });
app.on('window-all-closed', (e) => e.preventDefault());
