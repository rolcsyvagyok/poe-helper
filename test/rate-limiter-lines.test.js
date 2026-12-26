'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { RateLimiter } = require('../src/core/rate-limiter');

test('rate limiter: a search you clicked does not wait behind background work that waits out a limit', async () => {
  let wake; const sleeping = new Promise((r) => { wake = r; });
  let t = 1e6;
  const lim = new RateLimiter({ safety: 0.5, now: () => t, sleep: () => sleeping.then(() => { t += 60000; }) });
  const headers = { 'X-Rate-Limit-Rules': 'Ip', 'X-Rate-Limit-Ip': '4:60:60', 'X-Rate-Limit-Ip-State': '1:60:0' };
  const done = [];
  const ask = (name, opts) => lim.schedule('trade-search', async () => { done.push(name); return { status: 200, headers }; }, opts);
  await ask('first'); await ask('second'); // half of the 4 allowed: background work waits from here
  const back = ask('background');
  await ask('clicked', { safety: 0.85 });
  assert.deepEqual(done, ['first', 'second', 'clicked']);
  // the limit still holds for clicked searches: 3 of 4 used
  assert.ok(lim.waitTime('trade-search', { safety: 0.85 }) > 0);
  wake(); await back;
  assert.equal(done.at(-1), 'background');
});
