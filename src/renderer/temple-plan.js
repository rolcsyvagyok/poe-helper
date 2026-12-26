'use strict';
/* PoE2 Vaal Temple: where the next card goes, for an Atziri rush, a juiced (snake) temple, or the
   most loot from the temple you have. Pure logic, shared by
   the Temple page (window.TemplePlan) and the tests (require).
   Tiles are A1-I9 with Atziri's Chamber above E1 and the entrance below E9. Which rooms open onto each other:
   poe2wiki.net/wiki/Atziri's_Temple and sulozor.github.io (Mechanics). A temple is { tile: kind }. */
(function (root) {
  const COLS = 'ABCDEFGHI';
  const TILES = [...'123456789'].flatMap((r) => [...COLS].map((c) => c + r));
  const ENTRANCE = 'E10'; // off the board, below E9
  const ATZIRI = 'E1'; // the tile her chamber opens onto

  // kind: [name, the card's name in game]
  const ROOMS = {
    path: ['Path', 'Path'], garrison: ['Garrison', 'Guardhouse'], commander: ['Commander', "Commander's Chamber"],
    armoury: ['Armoury', 'Depot'], smithy: ['Smithy', 'Bronzeworks'], golem: ['Golem Works', 'Workshop'],
    generator: ['Generator', 'Dynamo'], spymaster: ['Spymaster', "Spymaster's Study"], synthflesh: ['Synthflesh', 'Prosthetic Research'],
    surgeon: ['Surgeon', "Surgeon's Ward"], alchemy: ['Alchemy Lab', 'Chamber of Souls'], thaumaturge: ['Thaumaturge', "Thaumaturge's Laboratory"],
    corruption: ['Corruption', 'Crimson Hall'], sacrificial: ['Sacrificial', 'Altar of Sacrifice'], vault: ['Vault', 'Sealed Vault'],
    architect: ['Architect', "Architect's Chamber"], key: ['Key room', 'Royal Access Chamber'],
    reward: ['Reward room', "From the Architect's console"], unknown: ['?', 'Not recognised'],
  };
  const LINKS = {
    garrison: ['commander', 'armoury', 'spymaster', 'synthflesh'], armoury: ['smithy', 'alchemy'], smithy: ['golem'],
    generator: ['thaumaturge', 'sacrificial'], synthflesh: ['surgeon'], alchemy: ['thaumaturge'],
    thaumaturge: ['sacrificial', 'corruption'], corruption: ['sacrificial'],
  };
  const OPEN = ['path', 'architect', 'key', 'reward']; // open onto everything
  // a path with its exits, as a card and once placed: 'path-WE' ('path': not known, taken as open on every side). N is towards Atziri's side (up right on the console), E is down right.
  const DIRS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
  const base = (kind) => kind.split('-')[0];
  // the Architect moves, a key or reward room is gone once used: you can get to them, but nothing is built on from them
  const ENDS = ['architect', 'key', 'reward'];
  const linked = (a, b) => !!(LINKS[a]?.includes(b) || LINKS[b]?.includes(a));
  const joined = (a, b) => OPEN.includes(base(a)) || OPEN.includes(base(b)) || linked(a, b);
  const isPath = (kind) => !!kind && base(kind) === 'path';

  const xy = (t) => [COLS.indexOf(t[0]), t.slice(1) - 1];
  const dist = (a, b) => Math.abs(xy(a)[0] - xy(b)[0]) + Math.abs(xy(a)[1] - xy(b)[1]);
  const ALL = [...TILES, ENTRANCE];
  const NEXT = Object.fromEntries(ALL.map((t) => [t, ALL.filter((o) => dist(t, o) === 1)]));

  // RsFearless's snake, as in Fubgun's 1.0 guide: every room opens onto the one before and after it, and no other
  const SNAKE = Object.entries({
    F8: 'generator', G8: 'thaumaturge', G9: 'alchemy', H9: 'armoury',
    I9: 'smithy', I8: 'golem', I7: 'smithy', I6: 'golem', I5: 'smithy', I4: 'golem', I3: 'smithy', I2: 'golem',
    I1: 'smithy', H1: 'golem', G1: 'smithy', F1: 'golem', E1: 'smithy', D1: 'golem', C1: 'smithy', B1: 'golem', A1: 'smithy',
    A2: 'armoury', A3: 'alchemy', A4: 'armoury', B4: 'garrison', B5: 'spymaster', C5: 'garrison', C6: 'armoury', D6: 'alchemy',
    D5: 'thaumaturge', E5: 'sacrificial', E6: 'corruption', F6: 'thaumaturge', G6: 'alchemy', G7: 'armoury',
    H7: 'garrison', H6: 'commander', H5: 'garrison', H4: 'commander', H3: 'garrison', H2: 'commander',
    G2: 'garrison', F2: 'commander', E2: 'garrison', D2: 'commander', C2: 'garrison', C3: 'commander', C4: 'garrison',
    D4: 'armoury', D3: 'alchemy', E3: 'thaumaturge', F3: 'corruption',
  });
  const TARGET = Object.fromEntries(SNAKE);
  const ORDER = SNAKE.map(([t]) => t);
  const ARCHITECT = 'F4';
  // his road: it leaves the Architect little to spawn on but F4, and later carries the smithies and golems
  const ROAD = ['E9', 'E8', 'F8', 'G8', 'H8', 'H7', 'H6', 'H5', 'H4', 'H3', 'H2', 'G2', 'F2', 'E2', 'D2', 'C2', 'B2'];
  const LURE = ['B3', 'B4', 'B5', 'D3', 'D4', 'D5']; // the road's ends, only until he is on F4

  const full = (tiles) => ({ ...tiles, [ENTRANCE]: 'path' });
  const find = (tiles, kind) => TILES.find((t) => tiles[t] === kind) || null;

  /** Tiles you can walk to from the entrance. */
  function reached(tiles) {
    const g = full(tiles);
    const seen = new Set([ENTRANCE]);
    for (const t of seen) if (!ENDS.includes(g[t])) for (const n of NEXT[t]) if (g[n] && joined(g[t], g[n])) seen.add(n);
    return seen;
  }

  const near = (tiles, t, kind) => NEXT[t].filter((n) => tiles[n] === kind).length;
  /** What the game refuses: a second Sacrificial Chamber, a Garrison with two Armouries, or with a Commander and a Spymaster. */
  function refused(tiles, tile, kind) {
    if (kind === 'sacrificial' && find(tiles, kind)) return true;
    const g = { ...tiles, [tile]: kind };
    return [tile, ...NEXT[tile]].some((t) => g[t] === 'garrison' && (near(g, t, 'armoury') > 1 || (near(g, t, 'commander') && near(g, t, 'spymaster'))));
  }

  /** Does the path of this kind on tile t open towards tile n? */
  function opens(kind, t, n) {
    const [c, r] = xy(t); const [x, y] = xy(n);
    return [...(kind.split('-')[1] ?? 'NESW')].some((d) => c + DIRS[d][0] === x && r + DIRS[d][1] === y);
  }

  /** Can this card go here: an empty tile beside a room you can walk to that opens onto it. */
  function fits(tiles, on, tile, kind) {
    if (tiles[tile]) return false;
    const at = (n) => (n === ENTRANCE ? 'path' : tiles[n]);
    const beside = NEXT[tile].filter((n) => on.has(n) && !ENDS.includes(at(n)));
    // seen in game (26 Dec 2026): a path only goes where a placed path opens onto, never on the wall of a straight one.
    // It has to open back too. Rooms go on any side of a path, but a Generator needs an opening (poe2wiki.net).
    if (isPath(kind)) return beside.some((n) => isPath(at(n)) && opens(at(n), n, tile) && opens(kind, tile, n));
    return beside.some((n) => joined(at(n), kind) && (kind !== 'generator' || !isPath(at(n)) || opens(at(n), n, tile))) && !refused(tiles, tile, kind);
  }

  /** What closing the temple can take: rooms nothing else hangs from (dead ends, and rooms in a loop). A room whose loss
      would cut another off is safe (poe2wiki.net: "loose" rooms; sulozor.github.io, Mechanics). Boss and reward rooms don't count. */
  function loose(tiles) {
    const g = full(tiles);
    const seen = {}; const low = {}; const out = [];
    let n = 0;
    const visit = (t, from) => {
      seen[t] = low[t] = ++n;
      let holds = false;
      for (const o of NEXT[t]) {
        if (o === from || !g[o] || ENDS.includes(g[o]) || !joined(g[t], g[o])) continue;
        if (seen[o]) low[t] = Math.min(low[t], seen[o]);
        else { visit(o, t); low[t] = Math.min(low[t], low[o]); if (low[o] >= seen[t]) holds = true; }
      }
      if (!holds && t !== ENTRANCE) out.push(t);
    };
    visit(ENTRANCE);
    return out;
  }
  /** How many tiles of the road two rounds of that are expected to take. */
  function risk(tiles, road, rounds = 2) {
    const list = loose(tiles);
    let sum = 0;
    for (const t of list) {
      if (road.has(t)) sum += 1;
      if (rounds > 1) { const g = { ...tiles }; delete g[t]; sum += risk(g, road, rounds - 1); }
    }
    return list.length ? sum / list.length : 0;
  }

  /** The empty tiles to fill to get from the entrance to a tile (fewest cards), or null if there is no way.
      all: the tiles already built on that way too. out.rooms: the tiles only a room fits, as the path beside them has no
      opening there. A room leads on to the tile you want or to a path, not to another empty tile. */
  function route(tiles, to, all = false) {
    const g = full(tiles);
    const key = find(tiles, 'key');
    const start = `${ENTRANCE} `;
    const cost = { [start]: 0 }; // by tile and what is put there: ' ' built already, 'p' a path, 'r' a room
    const from = {};
    const open = new Set([start]);
    let end = null;
    while (open.size) {
      const id = [...open].sort((a, b) => cost[a] - cost[b])[0];
      open.delete(id);
      const [t, how] = [id.slice(0, -1), id.slice(-1)];
      if (t === to) { end = id; break; }
      for (const n of NEXT[t]) {
        const next = [];
        if (g[n]) {
          if (ENDS.includes(g[n]) ? n === to : how === ' ' ? joined(g[t], g[n]) : how === 'p' || isPath(g[n])) next.push(' ');
        } else if (how === 'p' || (how === ' ' && isPath(g[t]))) {
          if (how === 'p' || opens(g[t], t, n)) next.push('p');
          next.push('r');
        }
        for (const h of next) {
          // of equally short ways the one nearest the middle column: it serves Atziri too. Beside the key room only
          // if there is no other way: touching it early uses it up. A path before a room: more can be built on from it.
          const c = cost[id] + (h === ' ' ? 0 : 1) + (h === 'r' ? 0.1 : 0) + (h !== ' ' && to !== key && near(tiles, n, 'key') ? 3 : 0) + 0.001 * Math.abs(xy(n)[0] - 4);
          if (c < (cost[n + h] ?? Infinity)) { cost[n + h] = c; from[n + h] = id; open.add(n + h); }
        }
      }
    }
    if (!end) return null;
    const way = [];
    way.rooms = [];
    for (let id = end; id; id = from[id]) {
      const t = id.slice(0, -1);
      if (id.endsWith('r')) way.rooms.push(t);
      if (all ? t !== ENTRANCE : !g[t]) way.unshift(t);
    }
    return way;
  }

  /** Where the Royal Access Chamber goes: the tile that takes the fewest cards to connect, together with Atziri, after the
      temple has taken its share. lit: the few tiles the game offers; without it every tile not touching the temple. */
  function keySpots(tiles, lit = null) {
    const on = reached(tiles);
    const touches = (t) => NEXT[t].some((n) => tiles[n] && !ENDS.includes(tiles[n])); // a restricted room you can reach goes when the temple closes
    const all = (lit || TILES).filter((t) => !tiles[t] && t !== ATZIRI);
    const clear = all.filter((t) => !touches(t));
    const start = { ...tiles };
    delete start[find(tiles, 'architect')]; // beaten, he moves
    const cards = (g0, t) => {
      const g = { ...g0, [t]: 'key' };
      const way = route(g, ATZIRI);
      const g2 = { ...g, ...Object.fromEntries((way || []).map((x) => [x, 'path'])) };
      const rest = way && route(g2, t);
      if (!rest) return 20;
      return way.length + rest.length + (way.slice(0, -1).some((x) => NEXT[x].includes(t)) ? 3 : 0); // on the way to Atziri: used up early
    };
    // the Architect and closing the temple together take about 40% of the rooms (community counts); the same draws every time
    let seed = 7;
    const draw = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };
    const lost = Array.from({ length: 40 }, () => {
      const g = { ...start };
      for (let i = Math.round(0.4 * Object.values(g).filter((k) => k !== 'reward').length); i > 0; i--) {
        const c = loose(g);
        if (c.length) delete g[c[draw(c.length)]];
      }
      return g;
    });
    const ways = (t) => NEXT[t].filter((n) => !start[n] && NEXT[n].some((x) => on.has(x) && isPath(start[x]))).length; // tiles where one room does it
    const spots = (clear.length ? clear : all).map((t) => ({ t, now: cards(start, t) })).sort((a, b) => a.now - b.now || dist(a.t, ATZIRI) - dist(b.t, ATZIRI)).slice(0, 10)
      .map((s) => ({ ...s, after: Math.round(lost.reduce((sum, g) => sum + cards(g, s.t), 0) / lost.length * 5) / 5 }))
      .sort((a, b) => a.after - b.after || ways(b.t) - ways(a.t) || dist(a.t, ATZIRI) - dist(b.t, ATZIRI));
    const n = spots[0]?.now;
    const both = on.has(ATZIRI) ? 'it' : 'it and Atziri';
    return { spots: spots.map((s) => s.t), why: n >= 20 ? 'Your rooms block the way to every tile left.' : `Fewest cards to connect ${both}: ${n === 1 ? 'one' : n} now, a few more if the temple takes some of your road.` };
  }

  function rushPlan(tiles) {
    const on = reached(tiles);
    const architect = find(tiles, 'architect');
    const key = find(tiles, 'key');
    const toArchitect = architect && !key ? route(tiles, architect) : [];
    // plan the way to Atziri as if the way to the Architect were already built
    const built = { ...tiles, ...Object.fromEntries((toArchitect || []).map((t) => [t, 'path'])) };
    const toAtziri = route(built, ATZIRI);
    const toKey = key && on.has(ATZIRI) && !on.has(key) ? route(tiles, key) : [];
    return { on, architect, key, toArchitect, toAtziri, toKey, way: [...new Set([toArchitect, toAtziri, toKey].flatMap((w) => w || []))], rooms: [toArchitect, toAtziri, toKey].flatMap((w) => w?.rooms || []) };
  }

  const best = (list, score) => list.map((t) => [score(t), t]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(([, t]) => t);

  function rushSpots(tiles, kind) {
    const p = rushPlan(tiles);
    if (kind === 'key') {
      return keySpots(tiles);
    }
    // the last tile before the Architect, Atziri or the key room takes a room as well
    const last = [p.toArchitect, p.toAtziri, p.toKey].map((w) => w?.at(-1));
    const go = p.way.filter((t) => (isPath(kind) || p.rooms.includes(t) || last.includes(t)) && fits(tiles, p.on, t, kind));
    if (go.length) {
      const only = p.rooms.includes(go[0]) ? ' Only a room fits here: the path beside it has no opening on this side.' : '';
      return { spots: go.slice(0, 1), room: !isPath(kind), why: (p.toArchitect?.includes(go[0]) ? 'The shortest way to the Architect.' : p.toKey?.length ? 'The way to the key room, now that Atziri is connected.' : 'The shortest way to Atziri.') + only };
    }
    // a leftover: where the road is least likely to lose a tile. Never on the way still to build, nor beside the key room.
    const road = roadOf(tiles);
    const side = TILES.filter((t) => fits(tiles, p.on, t, kind) && !p.way.includes(t) && !near(tiles, t, 'key'));
    const mate = (t) => NEXT[t].some((n) => p.on.has(n) && linked(tiles[n], kind));
    const reward = (t) => NEXT[t].some((n) => tiles[n] === 'reward' && !p.on.has(n));
    const put = (t) => ({ ...tiles, [t]: kind });
    // now, and once the rest of the road is there: a room beside it could close a loop then
    const rest = Object.fromEntries(p.way.map((t) => [t, 'path']));
    const whole = new Set([...road, ...p.way]);
    const lost = (t) => risk(put(t), road) + (p.way.length ? risk({ ...rest, ...put(t) }, whole) : 0);
    const spots = best(side, (t) => lost(t) * 1000 - (reward(t) ? 2 : 0) - (mate(t) ? 1 : 0));
    if (!spots.length) return { spots, why: '', bait: true };
    const open = loose(tiles).filter((t) => road.has(t));
    const left = loose(put(spots[0]));
    const shut = open.filter((t) => !left.includes(t));
    return { spots, bait: true, why: (shut.length ? `Shields ${shut.join(' and ')}: the temple can't take that road tile while this hangs from it.` : 'A dead end of its own: the more of these, the less likely it takes the ones shielding your road.') + (reward(spots[0]) ? ' Connects a reward room.' : '') };
  }
  /** The built tiles of the way to Atziri (and to the Architect until he is connected): what a rush wants to keep. Once
      connected he is beaten in that run and moves, so his own bit of road is worth nothing when the temple closes. */
  function roadOf(tiles) {
    const him = !find(tiles, 'key') && find(tiles, 'architect');
    const architect = him && !reached(tiles).has(him) && him;
    const ways = [route(tiles, ATZIRI, true), architect && route(tiles, architect, true)];
    return new Set(ways.flatMap((w) => w || []).filter((t) => tiles[t] && !ENDS.includes(tiles[t])));
  }
  /** After placing: is any road tile still open to be taken? */
  function guard(tiles) {
    const road = roadOf(tiles);
    if (!road.size) return '';
    const list = loose(tiles);
    const open = list.filter((t) => road.has(t));
    return open.length ? `Closing the temple could take ${open.join(' or ')} from your road (${open.length} of ${list.length} loose rooms). Lock ${open.length > 1 ? 'them' : 'it'} with Juatalotli's Medallion if you have one.`
      : `Your road is shielded: ${list.length} loose room${list.length === 1 ? '' : 's'} would go before any of it.`;
  }

  // a road tile is needed while a smithy or golem beside it is missing
  const outer = (t) => /^I|1$/.test(t) && TARGET[t];
  const roadNeeded = (tiles, t) => ROAD.includes(t) && NEXT[t].some((n) => outer(n) && tiles[n] !== TARGET[n]);

  const ringDone = (tiles) => ORDER.every((t) => !outer(t) || tiles[t] === TARGET[t]);

  function juiceSpots(tiles, kind) {
    const on = reached(tiles);
    const ready = tiles[ARCHITECT] === 'architect';
    const done = ringDone(tiles);
    // the road's start carries every smithy and golem until the last one stands
    const needed = (t) => ['E9', 'E8'].includes(t) || (!done && ['F8', 'G8', 'H8'].includes(t)) || roadNeeded(tiles, t);
    if (base(kind) === 'path') {
      const road = ready ? ROAD.filter((t) => needed(t)) : [...ROAD, ...LURE];
      const go = road.filter((t) => fits(tiles, on, t, kind));
      if (go.length) return { spots: go.slice(0, 1), why: ready ? 'The road beside the snake: smithies and golems go on from it.' : `The road that makes the Architect spawn on ${ARCHITECT}.` };
    } else if (ready) {
      const go = ORDER.filter((t) => TARGET[t] === kind && fits(tiles, on, t, kind) && !needed(t));
      const i = (t) => ORDER.indexOf(t);
      const beside = (t) => [ORDER[i(t) - 1], ORDER[i(t) + 1]].filter((n) => n && tiles[n] === TARGET[n]).length;
      if (go.length) return { spots: best(go, (t) => i(t) / 100 - beside(t)), why: 'Its place in the snake.' };
    }
    // bait: left of the entrance, never on the snake's tiles or open onto one of its rooms, built or still to come
    const bait = TILES.filter((t) => fits(tiles, on, t, kind) && !TARGET[t] && !ROAD.includes(t) && xy(t)[0] < 4 && xy(t)[1] > 4
      && !NEXT[t].some((n) => TARGET[n] && joined(TARGET[n], base(kind))));
    return { spots: best(bait, (t) => xy(t)[0] - xy(t)[1]), why: 'Bait, left of the entrance: the temple may take it instead of your snake.', bait: true };
  }

  // ---------- the most loot from the temple you have ----------
  // what each room gives by tier (poe2db.tw/us/Atziris_Temple), times how much that is worth for loot.
  // The worth is this app's own guess, not the game's: rarity, packs and rare monsters first.
  const GIVES = {
    garrison: [[8, 12, 16], 1.5], legion: [[25, 25, 35], 1], transcendent: [[25, 25, 35], 0.4], commander: [[10, 25, 35], 1],
    armoury: [[10, 25, 35], 0.3], smithy: [[15, 30, 45], 0.5], generator: [[10, 25, 35], 0.1], synthflesh: [[10, 20, 30], 0.1],
    surgeon: [[10, 20, 30], 0.3], alchemy: [[10, 25, 35], 1], corruption: [[10, 25, 35], 0.8], sacrificial: [[15, 30, 45], 0.5], vault: [[25, 25, 25], 1],
  };
  // rooms that raise what others give
  const RAISES = {
    golem: ['garrison', 'legion', 'commander', 'armoury', 'smithy'], spymaster: ['generator', 'synthflesh', 'surgeon', 'transcendent', 'alchemy'],
    thaumaturge: ['corruption', 'vault', 'sacrificial'],
  };
  const RAISE = [8, 15, 22];
  const CURRENCY = ['smithy', 'alchemy', 'corruption']; // tier 3 holds a temple currency item
  const POWERED = ['smithy', 'golem', 'synthflesh'];

  /** How many generators power each room: 3 tiles far (4 or 5 at tier 2 or 3), never on through a room that takes power. */
  function power(tiles, on) {
    const out = {};
    for (const s of on) {
      if (tiles[s] !== 'generator') continue;
      const range = 3 + (near(tiles, s, 'thaumaturge') ? 1 : 0) + (near(tiles, s, 'sacrificial') ? 1 : 0);
      const far = new Map([[s, 0]]);
      for (const [t, d] of far) {
        if (POWERED.includes(tiles[t])) { out[t] = (out[t] || 0) + 1; continue; }
        if (d < range) for (const n of NEXT[t]) if (on.has(n) && !far.has(n) && joined(tiles[t] || 'path', tiles[n] || 'path')) far.set(n, d + 1);
      }
    }
    return out;
  }

  /** The tier each connected room has from its neighbours and power: { tile: [kind, tier] }. Medallions, a sacrifice and tier 4 aren't counted. */
  function tiers(tiles, on = reached(tiles)) {
    const pow = power(tiles, on);
    const out = {};
    for (const t of on) {
      const k = tiles[t];
      if (!k || OPEN.includes(base(k))) continue;
      const has = (x) => (near(tiles, t, x) ? 1 : 0);
      const p = pow[t] || 0;
      if (k === 'garrison') {
        out[t] = has('synthflesh') ? ['transcendent', 2] : has('spymaster') ? ['legion', 2 + has('armoury')] : [k, 1 + has('commander') + has('armoury')];
        continue;
      }
      const tier = {
        commander: () => near(tiles, t, 'garrison') - NEXT[t].filter((n) => tiles[n] === 'garrison' && near(tiles, n, 'spymaster')).length,
        armoury: () => 1 + has('smithy') + has('alchemy'), smithy: () => 1 + has('golem') + (p ? 1 : 0), golem: () => 1 + p,
        generator: () => 1 + has('thaumaturge') + has('sacrificial'), alchemy: () => 1 + near(tiles, t, 'thaumaturge'),
        corruption: () => 1 + has('thaumaturge') + has('sacrificial'), synthflesh: () => 1 + has('surgeon') + (p ? 1 : 0),
        surgeon: () => 1 + (has('synthflesh') ? (NEXT[t].some((n) => tiles[n] === 'synthflesh' && pow[n]) ? 2 : 1) : 0),
      }[k]?.() || 1;
      out[t] = [k, Math.min(3, Math.max(1, tier))];
    }
    return out;
  }

  /** What a temple is worth for loot. From the 4th room of a kind on, each counts for less, the lowest tiers last. */
  function score(tiles, up = null) { // up: a room raised one tier by a medallion
    const on = reached(tiles);
    const by = {};
    for (const [t, [k, tier]] of Object.entries(tiers(tiles, on))) (by[k] = by[k] || []).push(t === up ? Math.min(3, tier + 1) : tier);
    const sum = (k, vals) => (by[k] || []).sort((a, b) => b - a).reduce((n, tier, i) => n + vals[tier - 1] * 0.9 ** Math.max(0, i - 2), 0);
    let total = 0;
    for (const [k, [vals, worth]] of Object.entries(GIVES)) {
      const raiser = Object.keys(RAISES).find((r) => RAISES[r].includes(k));
      total += sum(k, vals) * worth * (1 + sum(raiser, RAISE) / 100);
    }
    total += 25 * TILES.filter((t) => tiles[t] === 'reward' && on.has(t)).length;
    if (on.has(find(tiles, 'key'))) total -= 30; // the next run would use it up
    for (const k of CURRENCY) total += 15 * (by[k] || []).filter((t) => t === 3).length;
    // a little for room to grow, and for the ones that only help rooms still to come
    const free = TILES.filter((t) => !tiles[t] && NEXT[t].some((n) => on.has(n))).length;
    return total + free * 0.3 + Object.keys(RAISES).reduce((n, k) => n + (by[k]?.length || 0) * 2, 0);
  }

  /** Why a card helps on that tile: the rooms it raises. */
  function gain(tiles, tile, kind) {
    const a = tiers(tiles);
    const after = { ...tiles, [tile]: kind };
    const b = tiers(after);
    const on = reached(tiles);
    if (NEXT[tile].some((n) => tiles[n] === 'reward' && !on.has(n))) return 'Connects a reward room.';
    const up = Object.entries(b).filter(([t, [k, n]]) => t !== tile && a[t] && (n > a[t][1] || k !== a[t][0])).map(([t, [k, n]]) => `${ROOMS[k]?.[0] || (k === 'legion' ? 'Legion Barracks' : 'Transcendent Barracks')} on ${t} to tier ${n}`);
    const own = b[tile]?.[1] > 1 ? `tier ${b[tile][1]} here` : '';
    const text = [own, up.length ? `raises ${up.join(', ')}` : ''].filter(Boolean).join('; ');
    return text ? `${text[0].toUpperCase()}${text.slice(1)}.` : base(kind) === 'path' ? 'Opens tiles for the next cards.' : 'Adds its own bonus.';
  }

  /** The best way found to place these cards together. Beam search: the 24 best temples are kept after each card
      (shortcut: not every order is tried, raise the width if a better one gets missed). */
  function bestHand(tiles, hand) {
    let beam = [{ tiles, steps: [], left: hand, score: score(tiles) }];
    let top = beam[0];
    for (let i = 0; i < hand.length; i++) {
      const next = new Map();
      for (const b of beam) {
        const on = reached(b.tiles);
        for (const kind of new Set(b.left)) {
          for (const t of TILES) {
            if (!fits(b.tiles, on, t, kind)) continue;
            const steps = [...b.steps, { kind, tile: t }];
            const id = steps.map((s) => s.tile + base(s.kind)).sort().join();
            if (next.has(id)) continue;
            const g = { ...b.tiles, [t]: kind };
            const left = [...b.left];
            left.splice(left.indexOf(kind), 1);
            next.set(id, { tiles: g, steps, left, score: score(g) });
          }
        }
      }
      beam = [...next.values()].sort((a, b) => b.score - a.score).slice(0, 24);
      if (beam[0]?.score > top.score) top = beam[0];
    }
    return top;
  }

  function bestSpots(tiles, kind) {
    const on = reached(tiles);
    const spots = best(TILES.filter((t) => fits(tiles, on, t, kind)), (t) => -score({ ...tiles, [t]: kind }));
    return { spots, why: spots.length ? gain(tiles, spots[0], kind) : '' };
  }

  const SPOTS = { rush: rushSpots, juice: juiceSpots, best: bestSpots };
  /** The best tiles for a card (up to 3, best first) and why. */
  const suggest = (goal, tiles, kind) => (kind === 'architect' ? { spots: [], why: 'Click the tile the Architect is on.' }
    : goal === 'best' && kind === 'key' ? { spots: [], why: 'Leave it for an Atziri rush: fighting her breaks a big part of the temple.' } : SPOTS[goal](tiles, kind));

  /** Every card you were dealt, in the order to place them: { steps: [{ kind, tile, why }], left: [kind] }. */
  function planHand(goal, tiles, cards) {
    let g = tiles;
    const hand = cards.filter((k) => k !== 'unknown');
    if (hand.length < cards.length) { const out = planHand(goal, tiles, hand); return { ...out, left: [...out.left, ...cards.filter((k) => k === 'unknown')] }; }
    if (goal === 'best') {
      const top = bestHand(tiles, hand.filter((k) => k !== 'key'));
      const steps = top.steps.map((s) => { const why = gain(g, s.tile, s.kind); g = { ...g, [s.tile]: s.kind }; return { ...s, why }; });
      return { steps, tiles: g, left: [...top.left, ...hand.filter((k) => k === 'key')] };
    }
    const steps = [];
    const left = [...hand];
    while (left.length) {
      const all = [...new Set(left)].map((kind) => ({ kind, ...suggest(goal, g, kind) })).filter((x) => x.spots.length);
      // the road first: with a path where one fits, else with a room
      const x = all.find((y) => !y.bait && !y.room) || all.find((y) => !y.bait) || all[0];
      if (!x) break;
      steps.push({ kind: x.kind, tile: x.spots[0], why: x.why });
      g = { ...g, [x.spots[0]]: x.kind };
      left.splice(left.indexOf(x.kind), 1);
    }
    return { steps, left, guard: goal === 'rush' ? guard(g) : '', tiles: g };
  }

  // medallion -> [its name, what it does] (poe2wiki.net and poe2db.tw, Atziri's Temple). One that adds a room is
  // 'room:<kind>' and is planned as one more card.
  const MEDALS = {
    lock: ["Juatalotli's", 'Saves a room once'], upgrade: ["Quipolatl's", 'Raises a room one tier, up to 3'], crystals: ["Xopec's", 'Raises your crystal limit by 6, up to 60'],
    capacity: ["Azcapa's", 'Room for one more medallion, up to 6'], reroll: ["Puhuarte's", 'Rerolls the room cards'], reward: ["Estazunti's", "One more reward room after the Architect"],
    rewardReroll: ["Hayoxi's", 'Rerolls a reward room'], modifier: ["Zantipi's", 'One more Waystone modifier on your temple: harder, more loot'],
  };
  /** What to do with each medallion once the cards are placed: [{ tag, tile, why }], null for one that is planned as a card.
      used: the tiles that have one already, as a room takes only one. */
  function planMedals(goal, tiles, medals, used = []) {
    const taken = new Set(used);
    const whole = score(tiles);
    const known = tiers(tiles);
    const road = roadOf(tiles);
    const without = (t) => { const g = { ...tiles }; delete g[t]; return g; };
    const top = (list, worth) => list.filter((t) => !taken.has(t)).map((t) => [worth(t), t]).filter(([w]) => w > 0).sort((a, b) => b[0] - a[0])[0]?.[1];
    const save = (why) => ({ tag: 'SAVE', why });
    const on = (tag, tile, why) => { taken.add(tile); return { tag, tile, why }; };
    const how = {
      lock: () => {
        // beating the Architect takes about 30% of the temple. A lock on the far end of the road holds all of it, as
        // everything before the end is held by it (6 rooms taken: 1.5% to lose road, 11% with no lock)
        const him = goal === 'rush' && !find(tiles, 'key') && find(tiles, 'architect');
        const key = goal === 'rush' && find(tiles, 'key');
        if (key && reached(tiles).has(key)) return save('beating Atziri takes most of your road anyway.');
        const tip = ((him && reached(tiles).has(him)) || (key && reached(tiles).has(ATZIRI))) && (route(tiles, ATZIRI, true) || []).filter((t) => tiles[t]).at(-1);
        if (tip && road.has(tip) && !taken.has(tip)) return on('LOCK', tip, `the end of your road to Atziri. ${him ? 'Beating the Architect takes about 30% of the temple, and while' : 'While'} the end stands the rest of the road can't go.`);
        const open = loose(tiles).filter((t) => (goal === 'rush' ? road.has(t) : goal === 'juice' ? tiles[t] === TARGET[t] : known[t]));
        const t = top(open, goal === 'rush' ? () => 1 : (x) => whole - score(without(x)));
        if (!t) return save(goal === 'rush' ? 'nothing on your road can be taken first.' : 'no room worth it can be taken now.');
        return on('LOCK', t, goal === 'rush' ? 'the temple could take this road tile.' : 'the most loot you could lose when the temple closes.');
      },
      upgrade: () => {
        const t = goal !== 'rush' && top(Object.keys(known).filter((x) => known[x][1] < 3 && (goal !== 'juice' || tiles[x] === TARGET[x])), (x) => score(tiles, x) - whole);
        return t ? on('UP', t, `${ROOMS[tiles[t]][0]} to tier ${known[t][1] + 1}, the most loot for it.`) : save(goal === 'rush' ? 'it adds loot, it does nothing for the road.' : 'no room gains from it now.');
      },
      crystals: () => ({ tag: 'USE', why: 'raises your crystal limit by 6 (does nothing at 60).' }),
      capacity: () => ({ tag: 'USE', why: 'room for one more medallion (does nothing at 6).' }),
      reroll: () => {
        const p = goal === 'rush' && rushPlan(tiles);
        return p && p.way.length ? { tag: 'USE', why: "your cards don't finish the road. Use it before you place the ones you don't need." } : save('for cards that fit nowhere.');
      },
      reward: () => save("for the Architect's console, after you beat him."),
      rewardReroll: () => save("for a reward room you don't want."),
      modifier: () => (goal === 'rush' ? save('it makes the temple harder.') : { tag: 'USE', why: 'harder monsters, more loot.' }),
    };
    return medals.map((m) => how[m]?.() || null);
  }

  /** The number of the step that has to be placed before each step fits, 0 when it fits now (a path on a path not placed yet). */
  function waits(tiles, steps) {
    return steps.map((s, i) => {
      const g = { ...tiles };
      for (let j = 0; j <= i; j++) {
        if (fits(g, reached(g), s.tile, s.kind)) return j;
        g[steps[j].tile] = steps[j].kind;
      }
      return i;
    });
  }

  /** The whole plan: planHand for the cards and the medallions that add a room, planMedals for the rest.
      medals: null for an empty place; rooms[i]: the kind a medallion adds when it is part of the plan. */
  function planAll(goal, tiles, cards, medals = [], used = []) {
    const kinds = medals.map((m) => (m?.startsWith('room:') ? m.slice(5) : null));
    const make = (rooms) => { const out = planHand(goal, tiles, [...cards, ...rooms.filter(Boolean)]); return { ...out, rooms, medals: planMedals(goal, out.tiles, medals, used) }; };
    if (goal !== 'rush') return make(kinds);
    // a rush keeps them, unless one fills a gap in the road the cards can't, or there is no lock to hold the road
    const none = kinds.map(() => null);
    let out = make(none);
    const togo = (x) => rushPlan(x.tiles).way.length;
    kinds.forEach((k, i) => {
      if (!k || !togo(out)) return;
      const more = make(out.rooms.map((r, j) => (j === i ? k : r)));
      if (togo(more) < togo(out)) out = more;
    });
    const him = !find(tiles, 'key') && find(tiles, 'architect');
    const road = roadOf(out.tiles);
    const locked = used.some((t) => road.has(t)) || out.medals.some((m) => m?.tag === 'LOCK');
    if (!locked && road.size && !reached(out.tiles).has(find(tiles, 'key')) && ((him && reached(out.tiles).has(him)) || loose(out.tiles).some((t) => road.has(t)))) out = make(kinds);
    const why = locked ? 'one lock is enough to hold your road.' : "your road doesn't need it now.";
    return { ...out, medals: out.medals.map((m, i) => (kinds[i] && !out.rooms[i] ? { tag: 'SAVE', why } : m)) };
  }

  /** What to do now, and the tiles still to fill ({ tile: kind }). */
  function plan(goal, tiles) {
    if (goal === 'best') {
      const all = Object.values(tiers(tiles));
      return { ghosts: {}, now: all.length ? `${all.length} room${all.length === 1 ? '' : 's'} connected, ${all.filter(([, n]) => n === 3).length} at tier 3.` : Object.keys(tiles).length ? 'No rooms connected yet.' : 'Open the Temple Console in game, or set your temple here.' };
    }
    if (goal === 'juice') {
      const done = ORDER.filter((t) => tiles[t] === TARGET[t]).length;
      const ready = tiles[ARCHITECT] === 'architect';
      const ghosts = ready ? TARGET : Object.fromEntries([...ROAD, ...LURE].map((t) => [t, 'path']));
      return {
        ghosts: Object.fromEntries(Object.entries(ghosts).filter(([t]) => !tiles[t])),
        now: !ready ? (find(tiles, 'architect') ? `The Architect has to be on ${ARCHITECT}. Build the dashed road, then defeat him: he moves, most likely to ${ARCHITECT}.` : 'Mark the tile your Architect is on.')
          : done < ORDER.length ? `Build the snake: ${done} of ${ORDER.length} rooms. Don't fight the Architect or Atziri: either one breaks a big part of it.`
            : 'The snake is complete. Run it for loot, and leave the Architect and Atziri alone.',
      };
    }
    const p = rushPlan(tiles);
    const ghosts = Object.fromEntries(p.way.map((t) => [t, 'path']));
    const n = (x) => `${x} tile${x === 1 ? '' : 's'}`;
    const now = (!p.architect && !p.key) ? 'Mark the tile your Architect is on.'
      : p.key ? (!p.toAtziri ? 'Your rooms block the way to Atziri. Remove one in game or go around it.'
        : p.toAtziri.length ? `${n(p.toAtziri.length)} to go to Atziri. Connect the key room last.`
          : p.toKey === null ? 'Atziri is connected, but your rooms block the way to the key room.'
          : p.toKey.length ? `Atziri is connected. ${n(p.toKey.length)} to go to the key room.` : p.on.has(p.key) ? 'Ready. Finish the key room first, then go to Atziri.' : 'Atziri is connected. Now connect the key room, then run it: key room first, then Atziri.')
        : !p.toArchitect ? 'Your rooms block the way to the Architect. Remove one in game or go around it.'
          : p.toArchitect.length ? `${n(p.toArchitect.length)} to go to the Architect.`
            : 'The Architect is connected. Defeat him (temple level 75 or higher) and click the Royal Access Chamber card at his console: the best tile for it gets marked.';
    return { ghosts, now };
  }

  const api = { TILES, ENTRANCE, ROOMS, base, SNAKE, NEXT, xy, joined, reached, fits, loose, risk, roadOf, route, tiers, score, suggest, keySpots, planHand, MEDALS, planMedals, waits, planAll, plan };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TemplePlan = api;
})(typeof window !== 'undefined' ? window : globalThis);
