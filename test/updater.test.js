'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { EventEmitter } = require('node:events');

test('updater: a release still uploading (404) says so and checks again in 10 minutes', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  let checks = 0;
  const fake = Object.assign(new EventEmitter(), { checkForUpdates: async () => { checks++; throw new Error('Cannot find latest.yml: HttpError: 404'); } });
  require.cache[require.resolve('electron-updater')] = { exports: { autoUpdater: fake } };
  const { createUpdater } = require('../src/main/updater');
  const u = createUpdater({ app: { isPackaged: true, getVersion: () => '1.0.0' } });
  await u.check();
  assert.match(u.status().message, /still being uploaded/);
  assert.equal(checks, 1);
  t.mock.timers.tick(10 * 60 * 1000);
  await new Promise(setImmediate);
  assert.equal(checks, 2, 'checked again after 10 minutes');
  u.stop();
});
