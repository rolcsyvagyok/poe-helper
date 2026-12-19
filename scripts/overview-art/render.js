// node_modules/electron/dist/electron.exe scripts/overview-art/render.js [theme …]: paints assets/overview-<theme>.jpg (and assets/scene-<theme>.jpg, a whole window's background)
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false });
  await w.loadURL('data:text/html,<canvas width=1600 height=700></canvas>');
  await w.webContents.executeJavaScript(['common.js', 'themes.js'].map((f) => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('\n') + '\nwindow.SCENES = SCENES; 0');
  const only = process.argv.slice(2);
  for (const id of only.length ? only : await w.webContents.executeJavaScript('Object.keys(SCENES)')) {
    const scene = id.startsWith('scene-'), [cw, ch] = scene ? [1920, 1080] : [1600, 700];
    const url = await w.webContents.executeJavaScript(`(() => { const c = document.createElement('canvas'); c.width = ${cw}; c.height = ${ch}; SCENES[${JSON.stringify(id)}](c.getContext('2d', { willReadFrequently: true }), ${cw}, ${ch}); return c.toDataURL('image/jpeg', 0.86); })()`);
    fs.writeFileSync(path.join(__dirname, '..', '..', 'assets', `${scene ? id : `overview-${id}`}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
  }
  app.exit(0);
}).catch((e) => { console.error(e); app.exit(1); });
