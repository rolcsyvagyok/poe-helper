# Overview pictures

`assets/overview-<theme>.jpg`, one per theme, are painted by code, made for PoE Helper. No game art.

To repaint: `node_modules/electron/dist/electron.exe scripts/overview-art/render.js [theme …]`. The paintings are in
`themes.js`, the brushes in `common.js`. `poe1.js` and `poe2.js` painted the older `overview-bg.jpg` and
`overview-bg2.jpg`, which the app no longer uses.
