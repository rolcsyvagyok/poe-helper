// node_modules/electron/dist/electron.exe scripts/overview-art/render.js [theme …]: paints assets/overview-<theme>.jpg
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false });
  await w.loadURL('data:text/html,<canvas width=1600 height=700></canvas>');
  await w.webContents.executeJavaScript(['common.js', 'themes.js'].map((f) => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('\n') + '\nwindow.SCENES = SCENES; 0');
  const only = process.argv.slice(2);
  for (const id of only.length ? only : await w.webContents.executeJavaScript('Object.keys(SCENES)')) {
    const url = await w.webContents.executeJavaScript(`(() => { const c = document.createElement('canvas'); c.width = 1600; c.height = 700; SCENES[${JSON.stringify(id)}](c.getContext('2d', { willReadFrequently: true }), 1600, 700); return c.toDataURL('image/jpeg', 0.86); })()`);
    fs.writeFileSync(path.join(__dirname, '..', '..', 'assets', `overview-${id}.jpg`), Buffer.from(url.split(',')[1], 'base64'));
  }
  app.exit(0);
}).catch((e) => { console.error(e); app.exit(1); });
