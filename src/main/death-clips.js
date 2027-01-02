'use strict';
/**
 * Death clips (Settings → Death clips, on at first): while the game runs, a hidden window records the
 * game's part of the screen, the newest seconds are kept in memory only, and when Client.txt says your
 * character died they are saved as an MP4 and
 * played in a popup over the game. Nothing is recorded while another window is in front.
 */
const { BrowserWindow, screen } = require('electron');
const { pathToFileURL } = require('url');
const fs = require('fs');
const path = require('path');
const readline = require('readline');
const fg = require('./foreground');
const { ClipBuffer, slainFromLine, otherFromLine } = require('../core/death-clip');

const AFTER_MS = 6000; // 5 s after the death, and the recorder hands over its video about 1 s late
const KEEP_S = 21; // 15 s before the death, plus what can come after it: the wait above
const RETRY_MS = 10000;
const PAST_BYTES = 64 << 20; // of the log, to know the players you met before (well under a second to read)

let player = null;
/**
 * A popup in the middle of the game, without taking the keyboard from the game. With a file it plays that
 * clip; with null it is one line near the game's top until its ready(file).
 * (Not a big click-through window: Windows then shows it in recordings, whatever setContentProtection says.)
 */
function playClip(file, name, sound) {
  if (player && !player.isDestroyed()) player.destroy();
  const rect = fg.poeRect();
  const at = rect ? screen.screenToDipRect(null, rect) : screen.getPrimaryDisplay().workArea;
  const width = Math.round(at.width * 0.8); const height = Math.round(width * at.height / at.width) + 40; // 40: the bar above the video
  const big = { width, height, x: Math.round(at.x + (at.width - width) / 2), y: Math.round(at.y + (at.height - height) / 2) };
  const line = { width: 380, height: 56, x: Math.round(at.x + (at.width - 380) / 2), y: Math.round(at.y + at.height * 0.08) };
  const w = player = new BrowserWindow({
    ...(file ? big : line), focusable: !!file,
    frame: false, transparent: true, hasShadow: false, resizable: false, skipTaskbar: true, alwaysOnTop: true, show: false, title: 'Death clip',
    webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, autoplayPolicy: 'no-user-gesture-required' },
  });
  w.setAlwaysOnTop(true, 'screen-saver');
  w.setContentProtection(true); // kept out of the next clip's picture
  w.once('ready-to-show', () => { if (!w.isDestroyed()) w.showInactive(); });
  const loaded = w.loadFile(path.join(__dirname, '..', 'renderer', 'clip-player.html'), { query: { file: file ? pathToFileURL(file).href : '', name, sound: sound ? pathToFileURL(sound).href : '' } }).catch(() => { /* closed or replaced while loading */ });
  return {
    close: () => { if (!w.isDestroyed()) w.destroy(); },
    ready: async (clip) => { await loaded; if (w.isDestroyed()) return; w.setBounds(big); w.setFocusable(true); w.webContents.send('clips:ready', pathToFileURL(clip).href); },
  };
}

/** source: the game's screen and area (streamSource); logPath(): Client.txt; sound(): your own sound file or ''; follow(file, onLines): its stop(). */
function createDeathClips({ enabled, source, logPath, sound, follow, overlayFocused, dir, log, notify, onSaved }) {
  let win = null; let key = ''; let run = 0; let buf = null; let front = null;
  let following = null; let retryAt = 0; let starting = false; let warned = false;

  function closeWin() { const w = win; win = null; key = ''; buf = null; front = null; run++; if (w && !w.isDestroyed()) w.destroy(); }
  function stop() { closeWin(); following?.(); following = null; warned = false; retryAt = 0; }
  function failed(why) {
    log('death clips:', why);
    closeWin();
    retryAt = Date.now() + RETRY_MS;
    if (!warned) { warned = true; notify('Death clips: the game can\'t be recorded right now. PoE Helper keeps trying.'); }
  }

  async function start(newKey) {
    closeWin();
    key = newKey;
    const mine = run;
    try { await record(mine); } catch (e) { if (mine === run) failed(e.message); } // else: stopped meanwhile
  }
  async function record(mine) {
    const src = await source();
    if (mine !== run) return;
    if (!src?.crop) throw new Error('the game\'s screen was not found');
    buf = new ClipBuffer(KEEP_S);
    const w = win = new BrowserWindow({ show: false, webPreferences: { preload: path.join(__dirname, '..', 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, backgroundThrottling: false } });
    w.webContents.on('render-process-gone', (_e, d) => { if (win === w) failed(`recorder ended (${d.reason})`); });
    await w.loadFile(path.join(__dirname, '..', 'renderer', 'death-clips.html'));
    if (win === w) w.webContents.send('clips:start', { run: mine, id: src.id, crop: src.crop });
  }

  async function tick() {
    if (!enabled() || !fg.poeGames().open.length) { if (key || following) stop(); return; }
    if (!following) {
      const file = logPath();
      if (!file) { if (!warned) { warned = true; notify('Death clips: Client.txt not found. Set it in Settings.'); } return; }
      const others = new Set(); // players who aren't you
      const meet = (l) => { const name = otherFromLine(l); if (name) others.add(name); };
      following = follow(file, (lines) => { for (const l of lines) { meet(l); const name = slainFromLine(l); if (name && !others.has(name)) died(name); } });
      if (!following) return;
      const past = fs.createReadStream(file, { start: Math.max(0, fs.statSync(file).size - PAST_BYTES) });
      past.on('error', (e) => log('death clips: reading Client.txt', e.message));
      readline.createInterface({ input: past }).on('line', meet);
    }
    const rect = fg.poeInFront() || overlayFocused() ? fg.poeRect() : null;
    const want = rect && JSON.stringify(rect);
    if (want && want !== key && Date.now() >= retryAt) { await start(want); return; }
    if (win && !!rect !== front) { front = !!rect; win.webContents.send('clips:front', front); }
  }
  setInterval(() => {
    if (starting) return;
    starting = true;
    tick().catch((e) => failed(e.message)).finally(() => { starting = false; });
  }, 500);

  function died(name) {
    const from = buf;
    if (!from) return;
    const d = new Date(); const two = (n) => String(n).padStart(2, '0');
    const stamp = `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}-${two(d.getMinutes())}-${two(d.getSeconds())}`;
    const popup = playClip(null, name, sound());
    setTimeout(async () => {
      try {
        const clip = from.clip();
        if (!clip) throw new Error('nothing was recorded yet.');
        fs.mkdirSync(dir, { recursive: true });
        const file = path.join(dir, `${stamp} ${name}.mp4`);
        await fs.promises.writeFile(file, clip);
        log('death clip saved', file);
        onSaved(`${name} died: the clip is saved`);
        await popup.ready(file);
      } catch (e) { popup.close(); notify(`Death clip not saved: ${e.message}`); }
    }, AFTER_MS);
  }

  return {
    stop,
    /** The newest clip in the popup again. */
    playLast() {
      const last = fs.existsSync(dir) && fs.readdirSync(dir).filter((f) => /^\d{4}-\d\d-\d\d \d\d-\d\d-\d\d .+\.mp4$/.test(f)).sort().pop();
      if (!last) throw new Error('No clips yet.');
      const name = last.slice(20, -4); // after the date and time
      playClip(path.join(dir, last), name, sound());
      return true;
    },
    /** From the recorder window; an older window's late video is left out. */
    chunk(n, bytes) { if (n === run && buf) { try { buf.push(bytes); } catch (e) { failed(e.message); } } return true; },
    failed(n, why) { if (n === run && win) failed(String(why).slice(0, 300)); return true; },
  };
}

module.exports = { createDeathClips, playClip };
