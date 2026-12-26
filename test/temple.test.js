'use strict';
const test = require('node:test');
const assert = require('node:assert');
const T = require('../src/renderer/temple-plan');

const snake = Object.fromEntries(T.SNAKE);

test('the snake: every room opens onto the next, and nothing else (no loops)', () => {
  const order = T.SNAKE.map(([t]) => t);
  order.forEach((t, i) => {
    for (const o of T.NEXT[t].filter((n) => snake[n])) {
      const near = Math.abs(order.indexOf(o) - i) === 1;
      assert.strictEqual(T.joined(snake[t], snake[o]), near, `${t} ${snake[t]} / ${o} ${snake[o]}`);
    }
    if (i) assert.ok(T.NEXT[t].includes(order[i - 1]), `${t} is beside ${order[i - 1]}`);
  });
  const all = T.reached({ ...snake, E9: 'path', E8: 'path', F4: 'architect' });
  for (const t of [...order, 'F4']) assert.ok(all.has(t), `${t} can be walked to`);
});

/** Plays a goal: always puts the card on the first suggested tile. */
function play(goal, tiles, cards) {
  const g = { ...tiles };
  for (const k of cards) {
    const [t] = T.suggest(goal, g, k).spots;
    if (!t) continue;
    assert.ok(!g[t] && T.TILES.includes(t), `${t} is free`);
    g[t] = k;
  }
  return g;
}

test('rush: paths reach the Architect, then Atziri; the key room connects last', () => {
  for (const architect of ['F4', 'B2', 'H3', 'E3', 'E1']) {
    let g = play('rush', { [architect]: 'architect' }, Array(17).fill('path'));
    assert.ok(T.reached(g).has(architect), `reaches ${architect}`);
    if (architect !== 'E1') assert.ok(T.reached(g).has('E1'), `and Atziri from ${architect}`);
    // the Architect dies before the way to Atziri is there
    delete g[architect];
    if (architect === 'E1') g.F5 = 'architect';
    g = play('rush', g, ['key']);
    const key = T.TILES.find((t) => g[t] === 'key');
    assert.ok(key !== 'E1' && T.route(g, 'E1'), 'the key room never blocks Atziri');
    g = play('rush', g, Array(8).fill('path'));
    assert.match(T.plan('rush', g).now, /^(Ready|Atziri is connected)/);
  }
  const early = T.suggest('rush', { F4: 'architect', E8: 'path' }, 'key').spots;
  for (const t of early) assert.ok(!T.reached({ E9: 'path', E8: 'path', [t]: 'key' }).has(t), `${t} is not connected yet`);
});

test('rush: rooms stay off the way; a blocked way is said', () => {
  const g = { E9: 'path', E8: 'path', E3: 'architect' };
  const way = Object.keys(T.plan('rush', g).ghosts);
  for (const k of ['garrison', 'vault', 'generator']) {
    const { spots } = T.suggest('rush', g, k);
    assert.ok(spots.length);
    for (const t of spots) assert.ok(!way.includes(t));
  }
  // a room walled in by rooms it doesn't open onto
  const walled = { E3: 'architect', E9: 'path', E8: 'vault', D9: 'vault', F9: 'vault', E7: 'vault', D8: 'vault', F8: 'vault', C9: 'vault', G9: 'vault' };
  assert.match(T.plan('rush', walled).now, /block/);
});

test('juice: the road first, rooms as bait; with the Architect on F4 the snake gets built', () => {
  const road = play('juice', { C3: 'architect' }, Array(30).fill('path'));
  for (const t of ['H8', 'H2', 'B2', 'D5']) assert.strictEqual(road[t], 'path', t);
  const bait = T.suggest('juice', { E9: 'path', E8: 'path', C3: 'architect' }, 'smithy').spots;
  assert.ok(bait.length);
  for (const t of bait) assert.ok(!snake[t]);

  const g = { ...road, F4: 'architect' };
  delete g.C3;
  // smithies and golems go on beside the road, all the way round
  const ring = play('juice', g, Array(24).fill(['smithy', 'golem']).flat());
  for (const [t, k] of T.SNAKE.slice(4, 21)) if (t !== 'I9' && t !== 'A1') assert.strictEqual(ring[t], k, t);
  // the temple takes the road: the inner rooms take its place, everything on its own tile
  for (const t of T.TILES) if (ring[t] === 'path' && !['E9', 'E8'].includes(t)) delete ring[t];
  const kinds = [...new Set(Object.values(snake))];
  const end = play('juice', ring, Array(40).fill(kinds).flat());
  for (const [t, k] of T.SNAKE) assert.strictEqual(end[t], k, t);
  assert.match(T.plan('juice', end).now, /complete/);
  const last = T.suggest('juice', { ...snake, E9: 'path', E8: 'path', F4: 'architect' }, 'path').spots;
  assert.ok(last.every((x) => 'ABCD'.includes(x[0])), 'a finished snake gets no more road');
  // bait never opens onto the snake
  const on = { ...snake };
  for (const t of T.TILES) if (end[t] && !snake[t] && !['E9', 'E8', 'F4'].includes(t)) for (const n of T.NEXT[t]) assert.ok(!on[n] || !T.joined(end[t], on[n]), `${t} ${end[t]} touches ${n}`);
});

test('tiers match the finished snake as sulozor.github.io shows it', () => {
  // the rooms without a medallion; D5 is left out (a tier 1 Sacrificial Chamber doesn't raise a Thaumaturge: poe2wiki.net)
  const shown = { A1: 2, A2: 3, A3: 1, C3: 2, D3: 2, E3: 1, F3: 2, A4: 2, B4: 3, C4: 3, D4: 2, B5: 1, C5: 3, E5: 1, C6: 2, D6: 2, E6: 3, F6: 1, G6: 2, H6: 2, I6: 1, G7: 2, H7: 3, I7: 2, F8: 2, G8: 1, I8: 1, G9: 2, I9: 3 };
  const got = T.tiers({ ...snake, E9: 'path', E8: 'path', F4: 'architect' });
  for (const [t, n] of Object.entries(shown)) assert.strictEqual(got[t][1], n, `${t} ${got[t]}`);
  assert.strictEqual(got.B4[0], 'legion');
});

test('best for my temple: cards that raise each other end up together, and the hand beats one card at a time', () => {
  const mine = { E9: 'path', E8: 'path', E7: 'path', D7: 'garrison' };
  const { steps, left } = T.planHand('best', mine, ['commander', 'garrison', 'garrison']);
  assert.deepStrictEqual(left, []);
  let g = { ...mine };
  for (const s of steps) { assert.ok(T.fits(g, T.reached(g), s.tile, s.kind), `${s.kind} fits ${s.tile}`); g[s.tile] = s.kind; }
  assert.deepStrictEqual(Object.values(T.tiers(g)).find(([k]) => k === 'commander'), ['commander', 3], 'three garrisons around the commander');
  // against every way to place two cards
  for (const [a, b] of [['alchemy', 'thaumaturge'], ['smithy', 'golem'], ['path', 'corruption']]) {
    let max = 0;
    for (const [x, y] of [[a, b], [b, a]]) for (const t of T.TILES) {
      if (!T.fits(mine, T.reached(mine), t, x)) continue;
      const one = { ...mine, [t]: x };
      for (const u of T.TILES) if (T.fits(one, T.reached(one), u, y)) max = Math.max(max, T.score({ ...one, [u]: y }));
    }
    const got = T.planHand('best', mine, [a, b]).steps.reduce((o, s) => ({ ...o, [s.tile]: s.kind }), mine);
    assert.ok(Math.abs(T.score(got) - max) < 1e-9, `${a} + ${b}`);
  }
});

test('the game refuses: two Armouries on a Garrison, a Spymaster on one with a Commander, a second Sacrificial Chamber', () => {
  const on = (g) => T.reached(g);
  const a = { E9: 'path', E8: 'path', E7: 'garrison', D7: 'armoury' };
  assert.ok(!T.fits(a, on(a), 'F7', 'armoury') && T.fits(a, on(a), 'F7', 'commander'));
  const c = { E9: 'path', E8: 'path', E7: 'garrison', D7: 'commander' };
  assert.ok(!T.fits(c, on(c), 'F7', 'spymaster'));
  const s = { E9: 'path', E8: 'path', D8: 'sacrificial' };
  assert.ok(!T.fits(s, on(s), 'F8', 'sacrificial'));
});

test('a dealt hand: paths go down the road before bait, cards with no good tile are left', () => {
  const { steps } = T.planHand('rush', { F4: 'architect' }, ['vault', 'path', 'path']);
  assert.deepStrictEqual(steps.map((s) => s.kind), ['path', 'path', 'vault']);
  assert.deepStrictEqual(T.planHand('best', {}, ['key']).left, ['key']);
});

test('nothing is built on from the Architect, and the key room is not touched for loot', () => {
  const g = { E9: 'path', E8: 'path', F8: 'architect', D7: 'key' };
  assert.ok(T.reached(g).has('F8') && !T.fits(g, T.reached(g), 'G8', 'vault') && T.fits(g, T.reached(g), 'D8', 'vault'));
  for (const s of T.planHand('best', g, ['vault', 'generator', 'garrison']).steps) assert.ok(!T.NEXT.D7.includes(s.tile), s.tile);
});

test('a path card goes only where one of its exits faces a path', () => {
  const g = { E9: 'path', E8: 'path' };
  const at = (k) => T.TILES.filter((t) => T.fits(g, T.reached(g), t, k));
  assert.deepStrictEqual(at('path-EW'), ['D8', 'F8', 'D9', 'F9']);
  assert.deepStrictEqual(at('path-NS'), ['E7']);
  assert.deepStrictEqual(T.planHand('best', g, ['unknown']).left, ['unknown']);
});

test('the console title as Windows reads it', () => {
  const { isTitle } = require('../src/core/poe2/temple-read');
  for (const t of ['TEMPLE CONSOLE', 'TEMPLE CONSOLË', 'TEMPLE CONSOLĚ(', 'TEMPLE CONSOLĽ']) assert.ok(isTitle(t), t);
  assert.ok(!isTitle('Vaal Temple'));
});

test('reading the console: rooms, paths and cards from a drawn picture', () => {
  const R = require('../src/core/poe2/temple-read');
  for (const [w, h] of [[2560, 1440], [1920, 1080], [3440, 1440]]) {
    const img = { w, h, data: Buffer.alloc(w * h * 4, 12) };
    const k = h / 1440;
    const dot = (x, y, [r, g, b]) => { const i = (Math.round(y) * w + Math.round(x)) * 4; img.data[i] = b; img.data[i + 1] = g; img.data[i + 2] = r; };
    const diamond = (x, y, size, c, from = 0) => { for (let dy = -60 * k; dy <= 60 * k; dy++) for (let dx = -70 * k; dx <= 70 * k; dx++) { const d = Math.abs(dx) / (55 * k) + Math.abs(dy) / (47 * k); if (d <= size && d >= from) dot(x + dx, y + dy, c); } };
    // made-up room pictures: stripes at an angle of their own
    const names = ['Vault', 'Smithy', 'Architect', 'AccessChamber'];
    const value = (n, x, y) => 128 + 100 * Math.sin((x * Math.cos(names.indexOf(n)) + y * Math.sin(names.indexOf(n))) / 5);
    const templates = {};
    for (const n of names) {
      const data = Buffer.alloc(59 * 59 * 4, 255);
      for (let y = 0; y < 59; y++) for (let x = 0; x < 59; x++) data.fill(value(n, x - 29.5, y - 29.5), (y * 59 + x) * 4, (y * 59 + x) * 4 + 3);
      templates[n] = R.template({ w: 59, h: 59, data });
    }
    const room = ([x, y], n) => {
      diamond(x, y, 1.06, [140, 120, 70], 0.92);
      for (let dy = -27 * k; dy <= 27 * k; dy++) for (let dx = -27 * k; dx <= 27 * k; dx++) dot(x + dx, y + dy, Array(3).fill(n ? value(n, dx / k / 0.9, dy / k / 0.9) : (dx * dy) % 90));
    };
    room(R.tileAt('G3', img), 'Architect'); room(R.tileAt('A1', img), 'Smithy'); room(R.tileAt('C7', img), null);
    const straight = ([x, y]) => { for (let s = -40; s <= 40; s++) for (let o = -9; o <= 9; o += 0.5) dot(x + (s + o) * k * 0.75, y + (s - o) * k * 0.64, [28, 24, 18]); }; // up left to down right
    straight(R.tileAt('E9', img));
    room(R.cardAt(0, img), 'Vault');
    straight(R.cardAt(2, img));
    room(R.medalAt(0, img), 'Smithy');
    assert.deepStrictEqual(R.readConsole(img, templates), { tiles: { A1: 'smithy', G3: 'architect', C7: 'unknown', E9: 'path-EW' }, hand: ['vault', null, 'path-EW', null, null, null], medals: ['room:smithy', null, null, null, null, null], lit: [] }, `${w}x${h}`);
    // a card in hand: a free tile lit up, with nothing in it
    diamond(...R.tileAt('D9', img), 1.06, [140, 150, 60], 0.92);
    const held = R.readConsole(img, templates);
    assert.ok(held.lit.length === 1 && !held.tiles[held.lit[0]]);
  }
});

test('what closing the temple can take: dead ends and rooms in a loop, never a room others hang from', () => {
  const line = { E9: 'path', E8: 'path', E7: 'path' };
  assert.deepStrictEqual(T.loose(line), ['E7']);
  assert.deepStrictEqual(T.loose({ ...line, D7: 'vault' }), ['D7']);
  // a path on the corner of two road tiles closes a loop: those become loose
  assert.deepStrictEqual(T.loose({ ...line, F8: 'path', F7: 'path' }).sort(), ['E7', 'F7', 'F8']);
  // against taking each tile out and looking what can still be walked to
  const g = { ...line, D7: 'garrison', C7: 'commander', F7: 'path', F6: 'path', E6: 'path', G6: 'vault', D8: 'armoury', D9: 'architect' };
  const all = T.reached(g);
  const slow = Object.keys(g).filter((t) => { const h = { ...g }; delete h[t]; const on = T.reached(h); return g[t] !== 'architect' && [...all].every((o) => o === t || g[o] === 'architect' || on.has(o)); });
  assert.deepStrictEqual(T.loose(g).sort(), slow.sort());
});

test('rush: leftover rooms shield the road and never make a loop with it', () => {
  // a real console (26 Dec 2026)
  const mine = { A1: 'reward', C1: 'key', I2: 'reward', B3: 'reward', E3: 'path', E4: 'path', G4: 'architect', I4: 'reward', E5: 'path', B6: 'reward', E6: 'path', E7: 'path', F7: 'path', F8: 'path', E9: 'path', F9: 'path' };
  const { steps, left, guard } = T.planHand('rush', mine, ['path-NESW', 'vault', 'synthflesh', 'alchemy', 'path-SW', 'commander']);
  assert.deepStrictEqual(left, []);
  assert.deepStrictEqual(steps.slice(0, 2).map((s) => s.tile), ['E2', 'E1']);
  const g = { ...mine, ...Object.fromEntries(steps.map((s) => [s.tile, T.base(s.kind)])) };
  const road = T.roadOf(g);
  assert.ok(road.has('E1') && road.has('E9'));
  assert.ok(T.loose(g).every((t) => !road.has(t)), T.loose(g).join());
  assert.match(guard, /shielded/);
  const order = steps.map((s) => s.tile);
  assert.ok(!T.NEXT.C1.some((t) => order.includes(t) && order.indexOf(t) < order.indexOf('E1')), 'the key room is connected after Atziri');
  // half the road missing: the rest of it closes no loop with the leftovers either
  const half = { ...mine, G5: 'key', G3: 'architect' };
  delete half.C1; delete half.G4;
  const h = T.planHand('rush', half, ['vault', 'path-EW', 'generator', 'synthflesh', 'path-NESW', 'smithy']);
  const done = { ...half, ...Object.fromEntries(h.steps.map((s) => [s.tile, T.base(s.kind)])), E1: 'path' };
  assert.deepStrictEqual(T.loose(done).filter((t) => T.roadOf(done).has(t) && t !== 'E1'), []);
  // the only card is needed for the road: its end can be taken, and that is said
  assert.match(T.planHand('rush', mine, ['path-NESW']).guard, /could take E2/);
});

test('where cards may go, as the game showed it (26 Dec 2026)', () => {
  const g = { A1: 'reward', D1: 'commander', I2: 'reward', B3: 'reward', G4: 'architect', I4: 'reward', B6: 'reward',
    E9: 'path-NESW', F9: 'path-NW', F8: 'path-NS', F7: 'path-SW', E7: 'path-NE', E6: 'path-NS', E5: 'path-NS', E4: 'path-NS', E3: 'path-NS', E2: 'path-NS', E1: 'path-NSW' };
  const at = (k) => T.TILES.filter((t) => T.fits(g, T.reached(g), t, k)).sort().join(' ');
  // a 4-way path in hand: only where a placed path opens
  assert.strictEqual(at('path-NESW'), 'D9 E8');
  // a Guardhouse in hand: every side of a path, and beside the Commander
  assert.strictEqual(at('garrison'), 'C1 D2 D3 D4 D5 D6 D7 D9 E8 F1 F2 F3 F4 F5 F6 G7 G8 G9');
  // the gap to the Architect is on the wall of a straight path: a room fills it, a path never does
  const { steps } = T.planHand('rush', g, ['corruption', 'path-NE', 'garrison', 'path-NESW', 'corruption', 'synthflesh']);
  assert.ok(!steps.find((s) => s.tile === 'F4').kind.startsWith('path'));
  let h = g;
  for (const s of steps) { assert.ok(T.fits(h, T.reached(h), s.tile, s.kind), `${s.kind} on ${s.tile}`); h = { ...h, [s.tile]: s.kind }; }
  assert.ok(T.reached(h).has('G4'));
  assert.deepStrictEqual(T.loose(h).filter((t) => T.roadOf(h).has(t) && T.base(h[t]) === 'path'), []);
});

test('medallions: a lock on the road tile that can be taken, one per room, an upgrade where it gives most loot', () => {
  const g = { E9: 'path-NESW', E8: 'path-NS', F4: 'architect', D9: 'garrison', C9: 'commander' };
  assert.deepStrictEqual(T.loose(g).sort(), ['C9', 'E8']);
  const [a, b, up, room] = T.planMedals('rush', g, ['lock', 'lock', 'upgrade', 'room:vault']);
  assert.deepStrictEqual([a.tag, a.tile, b.tag, up.tag, room], ['LOCK', 'E8', 'SAVE', 'SAVE', null]);
  assert.strictEqual(T.planMedals('rush', g, ['lock'], ['E8'])[0].tag, 'SAVE', 'that tile has one already');
  const [lock, more] = T.planMedals('best', g, ['lock', 'upgrade']);
  assert.strictEqual(lock.tile, 'C9');
  assert.ok(more.tile && more.tile !== 'C9', 'never two on one room');
  // against every room
  const gain = (t) => T.score(g, t) - T.score(g);
  assert.strictEqual(T.planMedals('best', g, ['upgrade'])[0].tile, ['C9', 'D9'].sort((x, y) => gain(y) - gain(x))[0]);
});

test('rush: with the Architect connected the lock goes on the end of the road to Atziri, not on his side of it', () => {
  const road = { E9: 'path-NESW', E8: 'path-NS', E7: 'path-NS', E6: 'path-NS' };
  const g = { ...road, D6: 'garrison', F8: 'corruption', G8: 'architect' };
  assert.deepStrictEqual([...T.roadOf(g)].sort(), Object.keys(road).sort());
  const [a, b] = T.planMedals('rush', g, ['lock', 'lock']);
  assert.deepStrictEqual([a.tag, a.tile, b.tag], ['LOCK', 'E6', 'SAVE']);
  // not connected yet: nothing big is coming, and the road's end is shielded by the Garrison
  assert.strictEqual(T.planMedals('rush', { ...g, F8: undefined }, ['lock'])[0].tag, 'SAVE');
});

test('rush: medallion rooms are kept while a lock holds the road, and used when there is none or they fill a gap', () => {
  const g = { E9: 'path-NESW', E8: 'path-NS', E7: 'path-NS', E6: 'path-NS', G8: 'architect' };
  const cards = ['corruption', 'garrison'];
  const lock = T.planAll('rush', g, cards, ['lock', 'room:commander']);
  assert.deepStrictEqual(lock.rooms, [null, null]);
  assert.deepStrictEqual(lock.medals.map((m) => m.tag), ['LOCK', 'SAVE']);
  assert.ok(lock.steps.some((s) => s.tile === 'F8'), 'a card fills the gap to the Architect');
  assert.deepStrictEqual(T.planAll('rush', g, cards, ['room:commander']).rooms, ['commander'], 'no lock');
  assert.deepStrictEqual(T.planAll('rush', g, cards, [null, 'room:commander'], ['E6']).rooms, [null, null], 'locked already');
  const gap = T.planAll('rush', g, [], ['lock', 'room:commander', 'room:vault']);
  assert.deepStrictEqual(gap.rooms, [null, 'commander', null]);
  assert.strictEqual(gap.steps[0].tile, 'F8');
  assert.deepStrictEqual(T.planAll('best', g, cards, ['room:commander']).rooms, ['commander']);
});

test('a step that only fits once another is placed says which', () => {
  // the owner's console, 26 Dec 2026: the corner path can only go on D8 once the four-way one is on E8
  const g = { E9: 'path-NESW', F9: 'path-NW', F8: 'path-NS', F7: 'path-SW', E7: 'path-NE', D9: 'garrison' };
  const steps = [{ kind: 'corruption', tile: 'G8' }, { kind: 'path-NESW', tile: 'E8' }, { kind: 'path-NE', tile: 'D8' }];
  assert.deepStrictEqual(T.waits(g, steps), [0, 0, 2]);
});

test('the Royal Access Chamber goes where the fewest cards connect it', () => {
  // the owner's console, 26 Dec 2026: the Architect beaten, two tiles lit
  const g = { A1: 'reward', D1: 'commander', E1: 'path-NW', E2: 'path-NS', I2: 'reward', B3: 'reward', E3: 'path-NS', E4: 'path-NES', F4: 'corruption', G4: 'architect', I4: 'reward', E5: 'path-NS', B6: 'reward', E6: 'path-NS', E7: 'path-NES', F7: 'path-SW', E8: 'path-NESW', F8: 'path-NSW', D9: 'garrison', E9: 'path-NESW', F9: 'path-NW' };
  assert.strictEqual(T.keySpots(g, ['I6', 'H8']).spots[0], 'H8');
  const { spots, why } = T.keySpots(g);
  assert.ok(!T.NEXT[spots[0]].some((t) => T.reached(g).has(t)), 'not touching the temple yet');
  assert.match(why, /one now/);
  // placed there: any room card finishes it, and the lock holds the road
  const [a] = T.planMedals('rush', { ...g, H8: 'key' }, ['lock']);
  assert.deepStrictEqual([a.tag, a.tile], ['LOCK', 'E1']);
  const next = { ...g, H8: 'key' }; delete next.G4;
  assert.deepStrictEqual(T.planHand('rush', next, ['vault']).steps.map((s) => s.tile), ['G8']);
});
