'use strict';
// Fewer requests to GGG in the background: no PoE1 requests while PoE2 is chosen, and no stash tabs that come back empty.
const test = require('node:test');
const assert = require('node:assert/strict');
const { GggClient, PausedError } = require('../src/core/ggg');
const { NetWorthTracker } = require('../src/core/networth');

test('the PoE1 client sends nothing while paused (PoE2 chosen)', async () => {
  let sent = 0;
  let paused = true;
  const c = new GggClient({ cache: { isFresh: () => false, get: () => null, set: () => {} }, fetchImpl: async () => { sent++; return { ok: true, status: 200, headers: new Map(), json: async () => ({ result: [] }) }; }, paused: () => paused });
  await assert.rejects(c.leagues(), PausedError);
  assert.equal(sent, 0);
  paused = false;
  await c.leagues().catch(() => {});
  assert.equal(sent, 1);
});

test('a snapshot skips Map tabs, and a tab that came back empty for 6 hours', async () => {
  const store = new Map([['selectedTabs', [0, 1, 2]], ['selectedTabIds', ['a', 'b', 'm']]]);
  const asked = [];
  const items = { 0: [{ typeLine: 'Chaos Orb', stackSize: 10, frameType: 5 }], 1: [] };
  const t = new NetWorthTracker({
    store: { get: (k) => store.get(k), set: (k, v) => store.set(k, v) },
    getLeague: async () => 'L',
    ggg: { stashTabs: async () => [{ id: 'a', index: 0, name: 'Main' }, { id: 'b', index: 1, name: 'Empty', type: 'PremiumStash' }, { id: 'm', index: 2, name: 'Maps', type: 'MapStash' }],
      stashTabItems: async (l, i) => { asked.push(i); return items[i]; } },
    ninja: { category: async (l, c) => (c === 'Currency' ? [{ name: 'Chaos Orb', chaos: 1 }] : []), divinePrice: async () => 200 },
  });
  await t.takeSnapshot();
  assert.deepEqual(asked, [0, 1]); // never the Map tab
  asked.length = 0;
  const snap = await t.takeSnapshot();
  assert.deepEqual(asked, [0]); // the empty tab waits 6 hours
  assert.equal(snap.totalChaos, 10);
  store.set('emptyTabs', { 'L|b': Date.now() - 7 * 60 * 60 * 1000 });
  asked.length = 0;
  await t.takeSnapshot();
  assert.deepEqual(asked, [0, 1]); // asked again after 6 hours
});

test('auto snapshots wait while PoE2 is chosen', () => {
  const t = new NetWorthTracker({ store: { get: () => null, set: () => {} } });
  const calls = [];
  const real = global.setInterval;
  global.setInterval = (f) => { calls.push(f); return 1; };
  try { t.startAuto({ minutes: 60, when: () => false, onSnapshot: () => assert.fail('no snapshot') }); } finally { global.setInterval = real; }
  t.takeSnapshot = () => assert.fail('no snapshot');
  return calls[0]();
});
