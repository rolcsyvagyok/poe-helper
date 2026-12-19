'use strict';
const test = require('node:test');
const assert = require('node:assert');
const R = require('../src/core/poe2/rewards');

const lists = [
  { core: { primary: 'divine', rates: { exalted: 200 }, items: [{ id: 'divine', name: 'Divine Orb' }] }, items: [{ id: 'exalted', name: 'Exalted Orb' }, { id: 'chaos', name: 'Chaos Orb' }], lines: [{ id: 'exalted', primaryValue: 0.005 }, { id: 'chaos', primaryValue: 0.05 }] },
  { core: { primary: 'exalted' }, items: [{ id: 'g20', name: 'Uncut Skill Gem (Level 20)' }, { id: 'g19', name: 'Uncut Skill Gem (Level 19)' }, { id: 'none', name: 'Dead Rune' }], lines: [{ id: 'g20', primaryValue: 300 }, { id: 'g19', primaryValue: 40 }, { id: 'none', primaryValue: null }] },
];

test('price table: in exalted, whatever the list is priced in', () => {
  const t = R.priceTable(lists);
  assert.strictEqual(t.get('divine orb'), 200);
  assert.strictEqual(t.get('exalted orb'), 1);
  assert.strictEqual(t.get('chaos orb'), 10);
  assert.strictEqual(t.get('uncut skill gem level 20'), 300);
  assert.ok(!t.has('dead rune'), 'no trade data, no price');
});

test('rows: stack counts in front, behind and in brackets', () => {
  assert.deepStrictEqual(R.parseRow('3x Chaos Orb'), { name: 'chaos orb', qty: 3 });
  assert.deepStrictEqual(R.parseRow('IX Glacial Rune'), { name: 'glacial rune', qty: 1 });
  assert.deepStrictEqual(R.parseRow('lx Adept Rune'), { name: 'adept rune', qty: 1 });
  assert.deepStrictEqual(R.parseRow('Chaos Orb x12'), { name: 'chaos orb', qty: 12 });
  assert.deepStrictEqual(R.parseRow('Chaos Orb (4)'), { name: 'chaos orb', qty: 4 });
  assert.deepStrictEqual(R.parseRow('Uncut Skill Gem (Level 20)'), { name: 'uncut skill gem level 20', qty: 1 });
});

test('gems: by type and level, never a guessed level', () => {
  assert.strictEqual(R.gemKey('uncut spirit gem level 15'), 'uncut spirit gem level 15');
  assert.strictEqual(R.gemKey('skill level 20 skyfall'), 'skyfall level 20', 'the rune panel names the gem itself');
  assert.deepStrictEqual(R.runeGem('Skill Level 20: Fragments Of The Past'), { type: 'fragments of the past', level: 20, key: 'fragments of the past level 20' });
  assert.strictEqual(R.runeGem('Uncut Skill Gem (Level 20)'), null);
  assert.deepStrictEqual(R.runeGem('Support: Concussive Runes'), { type: 'concussive runes', level: null, key: 'concussive runes gem' });
  assert.strictEqual(R.runeGem('Skill: Repulsion').key, 'repulsion gem');
  const t = new Map([['uncut skill gem level 20', 79]]);
  assert.deepStrictEqual(R.priceRows([{ text: 'Skill Level 20: Repulsion', y: 0 }], t, 200).map((r) => r.label), ['?'], 'not priced as an uncut gem');
  t.set('repulsion level 20', 12);
  assert.deepStrictEqual(R.priceRows([{ text: 'Skill Level 20: Repulsion', y: 0 }], t, 200).map((r) => r.label), ['12 ex']);
  assert.strictEqual(R.gemKey('uncut skill gem levei'), '');
  assert.strictEqual(R.gemKey('chaos orb'), null);
});

test('priced rows: totals, each, OCR slips, best row, ? for an unreadable gem', () => {
  const t = R.priceTable(lists);
  const rows = R.priceRows([
    { text: '3x Chaos Orb', y: 10 }, { text: 'Divlne Orb', y: 40 }, { text: 'Uncut Skill Gem (Levei 2O)', y: 70 }, { text: 'Uncut Skill Gem (Level 2?)', y: 80 },
    { text: 'Uncut Skill Gem (Level 20)', y: 100 }, { text: 'Reward', y: 130 }, { text: 'Some random words here', y: 160 },
  ], t, 200);
  assert.deepStrictEqual(rows.map((r) => [r.y, r.label, !!r.best]), [[10, '3 chaos', false], [40, '1 div', false], [70, '?', false], [80, '?', false], [100, '1.5 div', true]]);
});

test('chaos: prices in chaos from the Chaos Orb\'s price, money rewards stay in their own currency', () => {
  const t = R.priceTable(lists);
  const rows = R.priceRows([{ text: '3x Chaos Orb', y: 0 }, { text: '2x Exalted Orb', y: 30 }, { text: 'Divine Orb', y: 60 }, { text: '2x Uncut Skill Gem (Level 19)', y: 90 }, { text: 'Uncut Skill Gem (Level 20)', y: 120 }], t, 200, 'chaos');
  assert.deepStrictEqual(rows.map((r) => r.label), ['3 chaos', '2 ex', '1 div', '8 chaos (4 chaos each)', '1.5 div']);
  assert.strictEqual(R.fmt(40, 200, 'chaos', null), '40 ex', 'no chaos price: exalted');
});

test('format: exalted under a divine, divines above', () => {
  assert.strictEqual(R.fmt(0.25, 200), '0.25 ex');
  assert.strictEqual(R.fmt(4.44, 200), '4.4 ex');
  assert.strictEqual(R.fmt(150, 200), '150 ex');
  assert.strictEqual(R.fmt(3000, 200), '15 div');
  assert.strictEqual(R.fmt(5, null), '5 ex');
});

test('random rewards are always marked as the best, with the dearest priced row next to them', () => {
  const best = (...texts) => R.priceRows(texts.map((text, i) => ({ text, y: i })), R.priceTable(lists), 200).filter((r) => r.best).map((r) => r.name);
  assert.deepStrictEqual(best('Unique Belt', '3x Chaos Orb', 'Divine Orb'), ['unique belt', 'divine orb']);
  assert.deepStrictEqual(best('Very Rare Unique Item', '5x Random Currency', 'Rare Unique Item', 'Chaos Orb'), ['very rare unique item', 'random currency', 'rare unique item', 'chaos orb']);
  assert.deepStrictEqual(best('Unique Belt'), ['unique belt']);
  assert.deepStrictEqual(best('Chaos Orb'), [], 'one priced row and nothing random: no mark, as before');
  assert.deepStrictEqual(best('Chaos Orb', 'Divine Orb'), ['divine orb']);
});

test('rumours: the sheet CSV and matching panel lines', () => {
  const csv = 'Rumor,Map Type,Mods,Rating\nSagas,,,\n"Wild,.Roaming Free",Grazed Praire,Azmeri Spirits,D\nFallen Stars,Moor,Runestones,S+\n,,,\n';
  const list = R.parseRumourCsv(csv);
  assert.deepStrictEqual(list.map((r) => r.rumor), ['Wild,.Roaming Free', 'Fallen Stars']);
  const rows = R.rumourRows([{ text: 'ISLAND RUMOURS', y: 0 }, { text: 'Fa1len Stars', y: 30 }, { text: 'Wild, Roaming Free', y: 60 }], list);
  assert.deepStrictEqual(rows.map((r) => [r.y, r.label, r.best]), [[30, 'S+ · Runestones · Moor', true], [60, 'D · Azmeri Spirits · Grazed Praire', false]]);
});

test('rumours: the guide adds maps, rewards and notes; grades stay the sheet\'s', () => {
  const sheet = [{ rumor: 'Something Fishy', mapType: 'Bleached Shoals', mods: 'Gold', rating: 'B' }, { rumor: "It's Warm", mapType: 'Lush Island', mods: 'Exp', rating: 'B' }, { rumor: 'Nothing to drink', mapType: 'Stagnant Basin', mods: 'Oil', rating: 'A' }];
  const list = R.withGuide(sheet);
  const row = (t) => R.rumourRows([{ text: t, y: 0 }], list).map((r) => [r.label, r.note]);
  assert.deepStrictEqual(row("Somethin' fishy..."), [['B · Amulets · Bleached Shoals', 'Clams: Pearlescent Amulets, +8–10% all elemental res']]);
  assert.deepStrictEqual(row('Warm but risky...'), [['B · Experience, Beyond, Hoards · Grazed Prairy', '']], 'merged with the sheet\'s "It\'s Warm"');
  assert.deepStrictEqual(row('Nothing to drink...'), [['A · Oil · Stagnant Basin', '']], 'no reward in the guide: the sheet\'s');
  assert.deepStrictEqual(row('Crazed chieftain...'), [["Lineage gem · Jade Isles", "Chance at Rakiata's Flow"]], 'only in the guide: no grade');
  assert.strictEqual(sheet[0].mods, 'Gold', 'the sheet itself is not changed');
});

test('row spacing: the smallest gap, skipping unread rows; one row from its height', () => {
  assert.strictEqual(R.rowPitch([{ y: 0, h: 20 }, { y: 37, h: 20 }, { y: 111, h: 20 }]), 37);
  assert.strictEqual(R.rowPitch([{ y: 5, h: 20 }]), 36);
});

test('currency icons: exalted and divine from the currency list', () => {
  const icons = R.currencyIcons([{ core: { items: [{ id: 'divine', image: 'https://x/div.webp' }] }, items: [{ id: 'exalted', image: 'https://x/ex.webp' }] }]);
  assert.deepStrictEqual(icons, { ex: 'https://x/ex.webp', div: 'https://x/div.webp', chaos: null, mirror: null, headhunter: 'https://cdn.poe2db.tw/image/Art/2DItems/Belts/Uniques/Headhunter.webp' });
});

test('find a panel: the list under its title, not the rest of the screen', () => {
  // laid out like the Runeshape Combinations panel: title centred, names right-aligned under it
  const lines = [
    { text: 'MAP OBJECTIVES', x: 2300, y: 380, w: 160, h: 20 },
    { text: 'Runeshape Combinatlons', x: 160, y: 300, w: 220, h: 22 },
    { text: '1x Ancient Rune of Splinters', x: 200, y: 340, w: 250, h: 20 },
    { text: 'IX Rune of the Blossom', x: 260, y: 380, w: 190, h: 20 },
    { text: '6x Armourer\'s Scrap', x: 280, y: 420, w: 170, h: 20 },
    { text: 'Legacy of the Maji', x: 2300, y: 420, w: 180, h: 20 },
    { text: 'chat line far below', x: 100, y: 1000, w: 300, h: 20 },
  ];
  assert.deepStrictEqual(R.findList(lines, R.TITLES.prices), { x: 196, y: 336, w: 276, h: 108, title: { x: 160, y: 300, w: 220, h: 22 } });
  assert.strictEqual(R.findList(lines, R.TITLES.rumours), null);
  assert.ok(R.findList([{ text: 'ISLAND RUMOURS', x: 100, y: 50, w: 150, h: 20 }, { text: 'Fallen Stars', x: 110, y: 90, w: 120, h: 18 }], R.TITLES.rumours));
});

test('rumours: the in-game wording and handwriting as Windows OCR reads it', () => {
  const list = ['Fallen Stars', 'Something Fishy', 'Last To Fall', 'Origin of the Fall', 'Reflective Waters', 'Nothing to drink'].map((rumor, i) => ({ rumor, mapType: `Map ${i}`, mods: '', rating: 'B' }));
  // real OCR of the Uncharted Waters panel
  const lines = [
    { text: 'UNCHARTED WATERS', y: 32 }, { text: 'USE A LOGBOOK TO CHART THE AREA', y: 96 }, { text: 'ISLAND RUMOURS', y: 144 },
    { text: 'SoľRdtviw\' fishlô...', y: 192 }, { text: 'The last to falt...', y: 244 }, { text: 'Sohłedtviw\' fłshlô...', y: 300 }, { text: 'CONSUMES:', y: 362 }, { text: 'Makoru\'s Logbook', y: 409 },
  ];
  assert.deepStrictEqual(R.rumourRows(lines, list).map((r) => [r.y, r.label]), [[192, 'B · Map 1'], [244, 'B · Map 2'], [300, 'B · Map 1']]);
});

test('find a panel: the handwritten Runeshape title and right-aligned short rows (real OCR)', () => {
  const lines = [
    { text: 'Ruweshape C.0NbiwaC10W6', x: 276, y: 161, w: 224, h: 29 },
    { text: 'IX Thaumaturgic Flux (Level 16)', x: 365, y: 218, w: 350, h: 26 },
    { text: 'IX Adaptive Alloy', x: 525, y: 281, w: 189, h: 26 },
    { text: '3x Regal Orb', x: 575, y: 344, w: 139, h: 26 },
    { text: 'Vortex Rod. Toxic O', x: 404, y: 978, w: 176, h: 16 },
    { text: 'DETC', x: 1067, y: 321, w: 49, h: 19 },
  ];
  const a = R.findList(lines, R.TITLES.prices);
  assert.ok(a && a.y < 218 && a.y + a.h > 370 && a.x + a.w < 1067 && a.x + a.w >= 714, JSON.stringify(a));
});

test('find a panel: the title is checked on each read, so ground labels are never a panel', () => {
  for (const t of ['tuwesha?e Coubiwaüows', 'Ruwesha?e Cawbinüows', 'uteshape Col%bint10W6']) {
    const a = R.findList([{ text: t, x: 100, y: 10, w: 200, h: 20 }, { text: '3x Regal Orb', x: 200, y: 50, w: 120, h: 20 }], R.TITLES.prices);
    assert.ok(a && a.title.y === 10, t);
  }
  const ground = [{ text: 'Greater Orb of Augmentation', x: 60, y: 140, w: 450, h: 40 }, { text: 'Uncut Spirit Gem', x: 60, y: 200, w: 300, h: 40 }];
  assert.strictEqual(R.findList(ground, R.TITLES.prices), null);
  assert.strictEqual(R.findList(ground, R.TITLES.rumours), null);
});

test('row height: the typical gap, with two-line rows, unpriced rows and stream overlay text in the list', () => {
  // the Runeshape list from a screenshot: 3x Orb of Chance, Very Rare Unique item, 2x…, Rare Unique Item, 1x…, Unique Helmet…
  const names = [272, 381, 489, 547, 610, 673, 736, 799, 862].map((y) => ({ y, h: 22 }));
  const overlay = [{ y: 531, h: 12 }, { y: 579, h: 12 }]; // "… LIVE" text from a stream overlay
  assert.strictEqual(R.rowPitch([...names, ...overlay]), 22 * 2.6, 'typical gap 63, capped at a one-line row');
  assert.strictEqual(R.rowPitch([{ y: 0, h: 22 }, { y: 50, h: 22 }, { y: 100, h: 22 }]), 50);
  // only two-line rows (1x Vorana's Saga, 3x Greater Exalted Orb): not twice as big
  assert.strictEqual(R.rowPitch([{ y: 180, h: 22 }, { y: 288, h: 22 }]), 22 * 2.6);
});

test('find a panel: the title split by OCR, its first word alone (real read with a stream overlay under the panel)', () => {
  const lines = [{ text: 'Ruwesha?e', x: 200, y: 10, w: 120, h: 30 }, { text: '1x Blazing Flux', x: 260, y: 90, w: 200, h: 26 }, { text: '1x Lesser Robust Rune', x: 190, y: 150, w: 270, h: 26 }];
  assert.ok(R.findList(lines, R.TITLES.prices));
  for (const t of ['Unearthed', 'Uncharted Isles', 'Combined', 'Lesser Robust Rune']) assert.strictEqual(R.findList([{ ...lines[0], text: t }, ...lines.slice(1)], R.TITLES.prices), null, t);
});

test('find a panel again where it was: the title strip alone, then the panel area with room for a longer list', () => {
  const win = { width: 2560, height: 1440 };
  const lines = [
    { text: 'Runeshape Combinatlons', x: 160, y: 300, w: 220, h: 22 },
    { text: '1x Ancient Rune of Splinters', x: 200, y: 340, w: 250, h: 20 },
    { text: 'IX Rune of the Blossom', x: 260, y: 380, w: 190, h: 20 },
    { text: '6x Armourer\'s Scrap', x: 280, y: 420, w: 170, h: 20 },
  ];
  const f = R.findList(lines, R.TITLES.prices); const t = f.title;
  const x = Math.min(f.x, t.x); const y = t.y - t.h / 2;
  const box = { x, y, w: Math.max(f.x + f.w, t.x + t.w) - x, h: f.y + f.h - y };
  const s = R.panelSpot(box, t, win);
  assert.strictEqual(s.size, '2560x1440');
  const inside = (l, a) => l.x >= a.x && l.y >= a.y && l.x + l.w <= a.x + a.w && l.y + l.h <= a.y + a.h;
  // the strip holds the whole title and is small (a quick read)
  assert.ok(inside(t, s.title)); assert.ok(s.title.w * s.title.h < 60000);
  // next time the panel has two more rows: the panel area still holds them, and the list is found the same way
  const longer = [...lines, { text: '2x Regal Orb', x: 280, y: 460, w: 140, h: 20 }, { text: '1x Exalted Orb', x: 270, y: 500, w: 160, h: 20 }];
  for (const l of longer) assert.ok(inside(l, s.panel), l.text);
  const rel = longer.map((l) => ({ ...l, x: l.x - s.panel.x, y: l.y - s.panel.y }));
  const g = R.findList(rel, R.TITLES.prices);
  assert.strictEqual(g.h + g.y + s.panel.y, 524);
  // the title alone, as read in the strip; other text there isn't a title
  assert.ok(R.findTitle([{ ...t, text: 'Ruwesha?e' }], R.TITLES.prices));
  assert.strictEqual(R.findTitle([{ ...t, text: 'Lesser Robust Rune' }], R.TITLES.prices), null);
  // never outside the game window
  const edge = R.panelSpot({ x: 5, y: 5, w: 300, h: 1400 }, { x: 5, y: 5, w: 200, h: 22 }, win);
  for (const a of [edge.title, edge.panel]) assert.ok(a.x >= 0 && a.y >= 0 && a.x + a.w <= 2560 && a.y + a.h <= 1440);
});

test('currency exchange: the three rates, each as 1 of the dearer orb', () => {
  const t = new Map([['chaos orb', 8], ['divine orb', 150]]);
  assert.deepStrictEqual(R.exchangeRates(t, 152).map((r) => `1 ${r.from} = ${r.text} ${r.to}`), ['1 div = 152 ex', '1 chaos = 8 ex', '1 div = 19 chaos']);
  // chaos worth less than an exalted: one exalted in chaos
  assert.deepStrictEqual(R.exchangeRates(new Map([['chaos orb', 0.125]]), 150).map((r) => `1 ${r.from} = ${r.text} ${r.to}`), ['1 div = 150 ex', '1 ex = 8 chaos', '1 div = 1200 chaos']);
  // no chaos price: only Divine - Exalted
  assert.strictEqual(R.exchangeRates(new Map(), 150).length, 1);
  assert.deepStrictEqual([0.0634, 3.456, 14.55, 152.4].map(R.fmtRate), ['0.063', '3.46', '14.6', '152']);
});

test('currency exchange: found by its whole title, never by "Currency" alone', () => {
  const at = (text) => [{ text, x: 10, y: 10, w: 200, h: 24 }];
  const find = (text) => !!R.findTitle(at(text), R.TITLES.exchange, { strict: !!R.STRICT.exchange });
  assert.ok(find('Currency Exchange')); assert.ok(find('Currency Exchanqe')); assert.ok(find('Market Ratio'));
  for (const no of ['Currency', 'Stackable Currency', 'Exchange', 'Currency Shard', 'One of your Currency Exchange orders has been completed', 'just go to currency exchange, go to abyss']) assert.ok(!find(no), no);
});

test('currency exchange: the window, not the NPC dialog option of the same name', () => {
  const at = (...ts) => ts.map((text) => ({ text }));
  assert.ok(R.exchangeWindow(at('CURRENCY EXCHANGE', 'MARKET RATIO', 'I WANT', 'Click to Select')));
  assert.ok(R.exchangeWindow(at('CURRENCY EXCHANGE', 'MARK F r ŔATiO', 'WANT', 'Chaos Orb')));
  assert.ok(!R.exchangeWindow(at('Currency Exchange', 'Manage Shop', 'Goodbye', 'STATUE 0F HILLOCK')));
  assert.ok(!R.exchangeWindow(at('Currency Exchange', 'Purchase Items', 'Goodbye')));
});

test('currency exchange: an item\'s picture by the name OCR read', () => {
  const imgs = R.imageTable([{ core: { items: [{ id: 'exalted', name: 'Exalted Orb', image: 'ex.png' }] }, items: [{ id: 'annul', name: 'Orb of Annulment', image: 'annul.png' }, { id: 'x', name: 'No Picture' }] }]);
  assert.strictEqual(R.imageFor(imgs, 'Orb of Annulment'), 'annul.png');
  assert.strictEqual(R.imageFor(imgs, 'Orb of Annulmcnt'), 'annul.png');
  assert.strictEqual(R.imageFor(imgs, 'ment'), null);
  assert.strictEqual(R.imageFor(imgs, 'No Picture'), null);
});

test('currency exchange: the currency picker open over the header', () => {
  const at = (...ts) => ts.map((text) => ({ text }));
  assert.ok(R.exchangePicker(at(')PULAR', 'JRRENCY', 'Divine Orb', 'Omen of Abyssal', 'Echoes')));
  assert.ok(R.exchangePicker(at('Orb of Augmentation', 'Orb of Transmutation', 'unnentation')));
  assert.ok(!R.exchangePicker(at('STATUE 0F HILLOCK')));
  assert.ok(!R.exchangePicker(at('Travel to Clearfell Encampmene', 'u have', 'RELIC LOCKER', 'Mana', 'Spirit')));
});

test('currency exchange: a short league name for the bar', () => {
  assert.deepStrictEqual(['Conquerors of Wraeclast', 'HC Conquerors of Wraeclast', 'Standard', 'Hardcore', ''].map(R.leagueTag), ['CoW', 'HC CoW', 'Standard', 'Hardcore', '']);
});

// the Currency Exchange's header as Windows OCR reads it (positions from a real 1440p window)
function exchangeLines({ want = ["Armourer's", 'Scrap'], have = ['Chaos', 'Orb'], ratio = ['2.13', ':', '1'], oneLine = true, labels: lab = [['I', 'Want'], ['I', 'Have']] } = {}) {
  const W = (t, x, y = 310, h = 24) => ({ t, x, y, w: Math.round(t.length * 13), h });
  // words of one box follow each other with a space's gap (8 px); boxes are far apart
  const run = (ts, x, y, h) => { const out = []; for (const t of ts) { const w = W(t, x, y, h); out.push(w); x += w.w + 8; } return out; };
  const row = [...run(want.filter(Boolean), 415, 310, 24), W('100', 695), ...run(ratio, 818, 310, 24), W('47', 1056), ...run(have, 1126, 310, 24)];
  const top = [W('Market', 780, 222, 20), W('Ratio', 880, 222, 20)];
  const mr = run(ratio, 818, 255, 20);
  const labels = [...run(lab[0], 460, 258, 20), ...run(lab[1], 1150, 258, 20)];
  const line = (ws) => ({ text: ws.map((w) => w.t).join(' '), x: ws[0].x, y: Math.min(...ws.map((w) => w.y)), w: 100, h: ws[0].h, words: ws });
  const nw = want.filter(Boolean).length;
  const rowLines = oneLine ? [line(row)] : [line(row.slice(0, nw)), line([row[nw]]), line(row.slice(nw + 1, nw + 4)), line(row.slice(-3, -2)), line(row.slice(-2))];
  return [line(top), line(mr), line(labels.filter((w) => w.x < 900)), line(labels.filter((w) => w.x >= 900)), ...rowLines];
}

test('currency exchange: the item row is read, as one OCR line or as several', () => {
  for (const oneLine of [true, false]) {
    const r = R.readExchangeRow(exchangeLines({ oneLine }));
    assert.deepStrictEqual(r, { want: "Armourer's Scrap", have: 'Chaos Orb', a: 2.13, b: 1 }, `oneLine ${oneLine}`);
    assert.deepStrictEqual(R.rowPrice(r), { mode: 'buy', item: "Armourer's Scrap", unit: 'chaos', per: 1 / 2.13 });
  }
  const ex = R.readExchangeRow(exchangeLines({ have: ['Exalted', 'Orb'], ratio: ['1', ':', '2.75'] }));
  assert.deepStrictEqual(R.rowPrice(ex), { mode: 'buy', item: "Armourer's Scrap", unit: 'ex', per: 2.75 });
  // OCR slips in the payment's name; the colon read as a semicolon
  assert.strictEqual(R.rowPrice(R.readExchangeRow(exchangeLines({ have: ['Chaos', '0rb'], ratio: ['2.13', ';', '1'] }))).unit, 'chaos');
  // nothing picked yet, or paying with something else: no price
  assert.strictEqual(R.readExchangeRow(exchangeLines().slice(0, 4)), null);
  assert.strictEqual(R.rowPrice(R.readExchangeRow(exchangeLines({ have: ['Regal', 'Orb'] }))), null);
});

test('currency exchange: which payment is cheaper, in exalted', () => {
  // the Armourer's Scrap seen in game: 2.13 : 1 in chaos, 1 : 2.75 in exalted, a chaos at 5.77 exalted
  const c = R.payCompare({ chaos: 1 / 2.13, ex: 2.75 }, { chaos: 5.77, div: 124 });
  assert.deepStrictEqual(c.map((x) => [x.unit, x.best, Math.round(x.more * 10) / 10]), [['chaos', true, 0], ['ex', false, 1.5]]);
  // one payment seen: no verdict yet
  assert.deepStrictEqual(R.payCompare({ ex: 2.75 }, { chaos: 5.77 }).map((x) => x.best), [false]);
  // a payment with no rate is left out
  assert.deepStrictEqual(R.payCompare({ ex: 2.75, div: 0.02 }, { chaos: 5.77 }).map((x) => x.unit), ['ex']);
  assert.deepStrictEqual([R.exNum('1.250'), R.exNum('2.13'), R.exNum('0,47'), R.exNum('x')], [1250, 2.13, 0.47, null]);
});

test('currency exchange: the item row is found when OCR misreads the window labels or the colon', () => {
  const chaos = { want: "Armourer's Scrap", have: 'Chaos Orb', a: 2.13, b: 1 };
  // "I Want" / "I Have" on the Market Ratio's line, read without the space or with l / 1 for I
  for (const lab of [[['IWant'], ['IHave']], [['l', 'Want'], ['1', 'Have']], [['|Want'], ['lHave']]]) {
    assert.deepStrictEqual(R.readExchangeRow(exchangeLines({ labels: lab })), chaos, JSON.stringify(lab));
  }
  // the colon read as a dot, or lost
  for (const ratio of [['2.13', '.', '1'], ['2.13', '1']]) assert.deepStrictEqual(R.readExchangeRow(exchangeLines({ ratio })), chaos, ratio.join(' '));
  // the whole row as one line with no word boxes
  assert.deepStrictEqual(R.readExchangeRow([{ text: "Armourer's Scrap 100 2.13 : 1 47 Chaos Orb", x: 415, y: 310, w: 800, h: 24 }]), chaos);
  // only the labels' line (no item picked): nothing
  assert.strictEqual(R.readExchangeRow(exchangeLines({ labels: [['IWant'], ['IHave']] }).slice(0, 4)), null);
});

test('currency exchange: names by where they sit, and the Market Ratio from its own crop (real window, 1440p)', () => {
  // what Windows OCR read on a player's PC (no numbers; the long name wrapped), at the window's real positions
  const k = 2560 / 1456; const P = (text, x0, y0, x1, y1) => ({ text, x: Math.round(x0 * k), y: Math.round(y0 * k), w: Math.round((x1 - x0) * k), h: Math.round((y1 - y0) * k) });
  const title = P('CURRENCY EXCHANGE', 387, 93, 565, 107);
  const lines = [title, P('MARKET RATIO', 435, 127, 532, 137), P("Farrul's Rune of the", 236, 169, 348, 181), P('Hunt', 236, 183, 262, 195), P('I HAVE', 645, 144, 688, 155), P('Exalted Orb', 615, 177, 680, 189)];
  assert.deepStrictEqual(R.readExchangeNames(lines, title), { want: "Farrul's Rune of the Hunt", have: 'Exalted Orb' });
  assert.strictEqual(R.readExchangeRow(lines.slice(1)), null);
  // the crops hold the Market Ratio ("1 : 7.50" at 452-497, 143-155) and the row's ratio ("1 : 7" at 465-490, 177-189)
  const L = R.exchangeLayout(title);
  const inside = (b, x0, y0, x1, y1) => b.x <= x0 * k && b.y <= y0 * k && b.x + b.w >= x1 * k && b.y + b.h >= y1 * k;
  assert.ok(inside(L.ratio, 452, 143, 497, 155), JSON.stringify(L.ratio));
  assert.ok(inside(L.rowRatio, 465, 177, 490, 189), JSON.stringify(L.rowRatio));
  // the row's ratio stays out of the Market Ratio's crop
  assert.ok(L.ratio.y + L.ratio.h < 177 * k);
  // the crop's text, with OCR's usual slips
  assert.deepStrictEqual(R.readRatio([{ text: 'MARKET RATIO' }, { text: '1 : 7.50' }]), { a: 1, b: 7.5 });
  assert.deepStrictEqual(R.readRatio([{ text: '2.13:1' }]), { a: 2.13, b: 1 });
  assert.deepStrictEqual(R.readRatio([{ text: '1 ; 7,5O' }]), { a: 1, b: 7.5 });
  assert.strictEqual(R.readRatio([{ text: 'MARKET RATIO' }]), null);
  // nothing in the item boxes yet: no names
  assert.deepStrictEqual(R.readExchangeNames(lines.filter((l) => !/Hunt|Farrul|Exalted/.test(l.text)), title), { want: '', have: '' });
});

test('currency exchange: selling, with an orb under "I Want" and the item under "I Have"', () => {
  // I Want Chaos Orb, I Have Farrul's Rune of the Hunt, Market Ratio 1.3 : 1 -> one rune brings 1.3 chaos
  const row = { want: 'Chaos Orb', have: "Farrul's Rune of the Hunt", a: 1.3, b: 1 };
  assert.deepStrictEqual(R.rowPrice(row), { mode: 'sell', item: "Farrul's Rune of the Hunt", unit: 'chaos', per: 1.3 });
  assert.deepStrictEqual(R.rowPrice({ want: 'Exalted Orb', have: "Farrul's Rune of the Hunt", a: 7.5, b: 1 }).per, 7.5);
  // the most first; the other by how much less it brings
  // 1.2 chaos (6.92 exalted) or 7.5 exalted: exalted brings the most, chaos 7.7% less
  const c = R.payCompare({ chaos: 1.2, ex: 7.5 }, { chaos: 5.77 }, { sell: true });
  assert.deepStrictEqual(c.map((x) => [x.unit, x.best, Math.round(x.more * 10) / 10]), [['ex', true, 0], ['chaos', false, 7.7]]);
  // orb for orb is buying (a live rate)
  assert.strictEqual(R.rowPrice({ want: 'Chaos Orb', have: 'Exalted Orb', a: 1, b: 5.8 }).mode, 'buy');
  // the names read by position work the same with the sides swapped
  const k = 2560 / 1456; const P = (text, x0, y0, x1, y1) => ({ text, x: Math.round(x0 * k), y: Math.round(y0 * k), w: Math.round((x1 - x0) * k), h: Math.round((y1 - y0) * k) });
  const title = P('CURRENCY EXCHANGE', 387, 93, 565, 107);
  assert.deepStrictEqual(R.readExchangeNames([title, P('Chaos Orb', 236, 177, 300, 189), P("Farrul's Rune of the", 615, 169, 727, 181), P('Hunt', 615, 183, 641, 195)], title), { want: 'Chaos Orb', have: "Farrul's Rune of the Hunt" });
});

test('random rewards: a Headhunter for random uniques and belts, 5 mirrors for random currency; other uniques stay unpriced', () => {
  const text = ['Very Rare Unique item', '1x Rare Unique Item', 'Unique Belt', '5x Random Currency', 'Sx Random Currency', 'Unique Boots', 'Unique Helmet', '3x Chaos Orb'];
  const rows = R.priceRows(text.map((t, i) => ({ text: t, y: i })), R.priceTable(lists), 200);
  assert.deepStrictEqual(rows.map((r) => [r.y, r.label, r.tier]), [[0, 'headhunter', 'high'], [1, 'headhunter', 'high'], [2, 'headhunter', 'high'], [3, '5 mirror', 'high'], [4, '5 mirror', 'high'], [7, '3 chaos', 'high']]);
});

test('currency exchange: one item however OCR reads its name; levels stay apart', () => {
  const known = ['uncut skill gem level 19', 'uncut skill gem level 20', 'farruls rune of the hunt'];
  for (const n of ['Uncut Skill Gem (Level 20)', 'Uncut Skill Gem (Leve1 2O)', 'Uncut Skil Gem Level 20']) assert.strictEqual(R.itemKey(n, known), 'uncut skill gem level 20', n);
  assert.strictEqual(R.itemKey('Uncut Skill Gem (Level 19)', known), 'uncut skill gem level 19');
  assert.strictEqual(R.itemKey('Farruls Rune of tne Hunt', known), 'farruls rune of the hunt');
  // read without its level: the gem just looked at, else kept apart
  assert.strictEqual(R.itemKey('Uncut Skill Gem (Level', known, ['uncut skill gem level 20']), 'uncut skill gem level 20');
  assert.strictEqual(R.itemKey('Uncut Skill Gem (Level', known, []), 'uncut skill gem level');
  assert.strictEqual(R.itemWords('uncut skill gem level 20'), 'uncut skill gem level');
});

test('currency exchange: the item and payment boxes read up close (real window, a Level 20 gem)', () => {
  const k = 2560 / 1456; const P = (text, x0, y0, x1, y1) => ({ text, x: Math.round(x0 * k), y: Math.round(y0 * k), w: Math.round((x1 - x0) * k), h: Math.round((y1 - y0) * k) });
  const title = P('CURRENCY EXCHANGE', 387, 93, 565, 107);
  const L = R.exchangeLayout(title);
  const inside = (b, x0, y0, x1, y1) => b.x <= x0 * k && b.y <= y0 * k && b.x + b.w >= x1 * k && b.y + b.h >= y1 * k;
  // "Uncut Skill Gem" / "(Level 20)" at 236-330, 169-196 (icon at 205-232 left out); "Exalted Orb" at 615-680, 177-189 (icon at 584-610)
  assert.ok(inside(L.wantName, 236, 169, 330, 196), JSON.stringify(L.wantName));
  assert.ok(L.wantName.x >= 234 * k && L.wantName.x <= 236 * k, 'between the gem icon (ends at 234) and the text (236.8)');
  assert.ok(inside(L.haveName, 615, 177, 680, 189), JSON.stringify(L.haveName));
  assert.ok(L.haveName.x >= 611 * k && L.haveName.x <= 615 * k, 'between the orb icon (ends at 611.8) and the text (614.7)');
  // the amounts and the row ratio stay out of the name boxes
  assert.ok(L.wantName.x + L.wantName.w < 380 * k && L.haveName.x > 575 * k);
  assert.strictEqual(R.boxName([{ text: '(Level 20)', y: 30 }, { text: 'Uncut Skill Gem', y: 5 }]), 'Uncut Skill Gem (Level 20)');
  assert.strictEqual(R.boxName([{ text: 'Click to Select', y: 1 }]), '');
  assert.strictEqual(R.boxName([{ text: 'Select currency.„', y: 1 }]), '');
});
