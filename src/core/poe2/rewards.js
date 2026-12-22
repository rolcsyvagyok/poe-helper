'use strict';
/* PoE2 reward overlay (after Poe Ancients Price Helper, github.com/pedro-quiterio/PoeAncientsPriceHelper):
   lines read off the screen by OCR become priced rows and Island Rumour ratings.
   Pure logic only; the screen reading and the window are in main.js. */

// the poe.ninja PoE2 exchange lists reward panels draw from
const REWARD_LISTS = ['Currency', 'Runes', 'Expedition', 'Verisium', 'UncutGems', 'Ritual', 'LineageSupportGems'];

const norm = (s) => String(s || '').toLowerCase().replace(/[’']/g, '').replace(/×/g, 'x').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();

/** { normalized name: price in exalted } from poe.ninja exchange lists ({ core, items, lines }). */
function priceTable(lists) {
  const t = new Map();
  for (const list of lists) {
    if (!list) continue;
    const core = list.core || {};
    const rate = !core.primary || core.primary === 'exalted' ? 1 : Number(core.rates?.exalted);
    if (!(rate > 0)) continue;
    const byId = new Map((list.lines || []).map((l) => [l.id, l]));
    for (const it of [...(core.items || []), ...(list.items || [])]) {
      const v = it.id === core.primary ? 1 : Number(byId.get(it.id)?.primaryValue);
      if (Number.isFinite(v) && v > 0 && !t.has(norm(it.name))) t.set(norm(it.name), v * rate);
    }
  }
  // always 3 Chaos Orbs, as in ninja2.js
  if (t.has('chaos orb')) t.set('greater chaos orb', 3 * t.get('chaos orb'));
  return t;
}

/** One OCR'd row: { name, qty }. Reads "3x Exalted Orb", "Exalted Orb x3" and "Exalted Orb (3)". */
function parseRow(text) {
  let s = norm(text);
  let qty = 1;
  // "1x" often reads as "Ix" or "lx"
  let m = s.match(/^(\d{1,4}|[il]) ?x (.+)$/);
  if (m) { qty = /\d/.test(m[1]) ? +m[1] : 1; s = m[2]; } else if ((m = s.match(/^(.+?) x ?(\d{1,4})$/))) { qty = +m[2]; s = m[1]; } else if ((m = String(text).match(/^(.+?)\s*\((\d{1,4})\)\s*$/)) && !/level/i.test(m[1] + text)) { qty = +m[2]; s = norm(m[1]); }
  return { name: s, qty: qty || 1 };
}

/** An uncut gem's price name ("Uncut Skill Gem (Level 20)"), or the rune panel's "Skill Level 20: Skyfall", a
    level 20 Skyfall gem: "skyfall level 20" (priced from the trade site, see runeGem).
    null: not a gem. '': a gem whose level can't be read (a wrong level can be worth several times more). */
function gemKey(name) {
  const rune = runeGem(name);
  if (rune) return rune.key;
  if (/\bgem\b/.test(name)) {
    const type = name.match(/\b(skill|spirit|support)\b/);
    if (!type) return null;
    const lvl = name.match(/\blevel (\d{1,2})\b/);
    return lvl ? `uncut ${type[1]} gem level ${lvl[1]}` : '';
  }
  return null;
}
/** A gem the rune panel names: "Skill Level 20: Frostflame Nova" -> { type: 'frostflame nova', level: 20, key },
    "Support: Concussive Runes" and "Skill: Repulsion" -> level null (searched at any level). Else null. */
function runeGem(text) {
  const n = norm(text);
  const m = n.match(/\bskill level (\d{1,2}) (.{3,})$/) || n.match(/^(?:skill|support)()? (.{3,})$/);
  if (!m) return null;
  const level = m[1] ? +m[1] : null;
  return { type: m[2], level, key: level ? `${m[2]} level ${level}` : `${m[2]} gem` };
}

function levenshtein(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}
/** The closest name in `names` (an iterable) by letters, if it is close enough (about 2 slips in 12 letters). */
function closest(name, names, min = 0.84) {
  let best = null; let score = min;
  for (const k of names) {
    if (Math.abs(k.length - name.length) > 3) continue;
    const s = 1 - levenshtein(name, k) / Math.max(name.length, k.length);
    if (s > score) { score = s; best = k; }
  }
  return best;
}

const num = (v) => (v >= 10 ? Math.round(v) : v >= 1 ? +v.toFixed(1) : +v.toFixed(2));
/** "12 ex", "0.4 ex", "1.5 div" (from a Divine Orb's worth in exalted); with unit 'chaos' and a Chaos Orb's worth
    in exalted: "36 chaos" (a divine or more stays in div). */
function fmt(ex, divineEx, unit = 'ex', chaosEx = null) {
  if (divineEx > 0 && ex >= divineEx) { const d = ex / divineEx; return `${d >= 10 ? Math.round(d) : +d.toFixed(1)} div`; }
  if (unit === 'chaos' && chaosEx > 0) return `${num(ex / chaosEx)} chaos`;
  return `${num(ex)} ex`;
}
// rewards with a random result have no price: a picture of the best they can be (the owner's choice), always marked
const JACKPOT = { 'very rare unique item': 'headhunter', 'rare unique item': 'headhunter', 'unique belt': 'headhunter', 'random currency': '5 mirror' };
// a reward that is itself money is shown in its own currency, never turned into another
const OWN = { 'exalted orb': 'ex', 'chaos orb': 'chaos', 'divine orb': 'div' };

/** OCR lines ({ text, x, y, w, h }) -> priced rows { y, h, x, w, name, label, ex, best }. Lines that aren't an
    item are left out; a gem whose level can't be read shows "?". unit: 'ex' or 'chaos' (worked out from the
    Chaos Orb's price in the table). */
// row tiers by worth in exalted: faded below LOW_EX, marked from HIGH_EX
const LOW_EX = 1; const HIGH_EX = 20;
function priceRows(lines, table, divineEx, unit = 'ex') {
  const chaosEx = table.get('chaos orb') || null;
  const show = (ex) => fmt(ex, divineEx, unit, chaosEx);
  const rows = [];
  for (const l of lines || []) {
    const { name, qty } = parseRow(l.text);
    if (name.length < 3) continue;
    // "5x" can read as "Sx", so random currency is told by its end
    const lucky = /random currency$/.test(name) ? 'random currency' : closest(name, Object.keys(JACKPOT));
    if (lucky) { rows.push({ y: l.y, h: l.h, x: l.x, w: l.w, name: lucky, qty, ex: null, label: JACKPOT[lucky], tier: 'high', best: true, trade: false }); continue; }
    // a level with a misread letter stuck to it ("Level 1?") may be 19: not guessed
    const gem = gemKey(name) !== null && /level\s*\d{1,2}[^\d\s)\]:]/i.test(l.text) ? '' : gemKey(name);
    let key = gem || (table.has(name) ? name : null);
    if (gem === null && !key) key = closest(name, table.keys());
    const row = { y: l.y, h: l.h, x: l.x, w: l.w, name: key || name, qty, ex: null, label: '?', trade: !!runeGem(name) };
    if (gem === '' || (key && !table.has(key))) { if (gem !== null) rows.push(row); continue; }
    if (!key) continue;
    row.ex = table.get(key) * qty;
    row.label = OWN[key] ? `${qty} ${OWN[key]}` : qty > 1 ? `${show(row.ex)} (${show(row.ex / qty)} each)` : show(row.ex);
    row.tier = row.ex < LOW_EX ? 'low' : row.ex >= HIGH_EX ? 'high' : '';
    rows.push(row);
  }
  // random rewards are always marked as the best; next to them the dearest priced row is marked too
  const random = rows.some((r) => r.best);
  // the dearest row only when it is worth more than every other (a panel of six 1 ex gems has none)
  const priced = rows.filter((r) => r.ex != null).sort((a, b) => b.ex - a.ex);
  if (priced.length > 1 ? priced[0].ex > priced[1].ex : random && priced.length) priced[0].best = true;
  return rows;
}

/** The list's row spacing (same units as y): the smallest gap between rows, as rows that couldn't be read
    leave double gaps. One row: from its text height. */
function rowPitch(rows) {
  const ys = rows.map((r) => r.y).sort((a, b) => a - b);
  const h = Math.max(...rows.map((r) => r.h || 0), 0) || 16;
  // the typical gap, not the smallest: rows can be two lines tall, and other text on the screen (a stream
  // overlay) can sit between two rows
  const gaps = ys.slice(1).map((y, i) => y - ys[i]).filter((g) => g >= h).sort((a, b) => a - b);
  // two-line rows (runes above the reward) are about 5 text lines apart: labels stay the size of a one-line row,
  // which is about 2.6 text lines, so a panel mixing both doesn't overlap them
  return gaps.length ? Math.min(gaps[Math.floor((gaps.length - 1) / 2)], h * 2.6) : h * 1.8;
}

/** Every item's picture in the saved poe.ninja lists: name (normalized) -> image url. */
function imageTable(lists) {
  const t = new Map();
  for (const l of lists) for (const x of [...(l?.core?.items || []), ...(l?.items || [])]) if (x.image && x.name) t.set(norm(x.name), x.image);
  return t;
}
/** An item's picture by its name as OCR read it (a letter or two off still finds it), or null. */
function imageFor(images, name) {
  const n = norm(name);
  if (!n || !images?.size) return null;
  return images.get(n) || images.get(closest(n, [...images.keys()], 0.8)) || null;
}
/** The overlay's pictures: the orbs from poe.ninja's currency list, the Headhunter from poe2db (urls, or missing). */
function currencyIcons(lists) {
  const all = lists.flatMap((l) => [...(l?.core?.items || []), ...(l?.items || [])]);
  const img = (id) => all.find((x) => x.id === id)?.image || null;
  return { ex: img('exalted'), div: img('divine'), chaos: img('chaos'), mirror: img('mirror'), headhunter: 'https://cdn.poe2db.tw/image/Art/2DItems/Belts/Uniques/Headhunter.webp' };
}

// ---------- currency exchange: the three main rates ----------
/** A rate for people: 142 · 14.5 · 9.82 · 0.125 */
function fmtRate(n) {
  if (!(n > 0)) return '?';
  if (n >= 100) return String(Math.round(n));
  if (n >= 10) return String(Math.round(n * 10) / 10);
  if (n >= 1) return String(Math.round(n * 100) / 100);
  return String(Number(n.toPrecision(2)));
}
/** Divine – Exalted, Chaos – Exalted and Divine – Chaos, each as "1 of the dearer = N of the cheaper", from the price table
    (values in exalted) and a Divine Orb in exalted. -> [{ from, to, rate, text }] ('div' | 'chaos' | 'ex'); a pair with
    a price missing is left out. */
function exchangeRates(table, divineEx) {
  const ex = { ex: 1, div: Number(divineEx) || Number(table?.get('divine orb')) || null, chaos: Number(table?.get('chaos orb')) || null };
  const out = [];
  for (const [a, b] of [['div', 'ex'], ['chaos', 'ex'], ['div', 'chaos']]) {
    if (!(ex[a] > 0 && ex[b] > 0)) continue;
    const [from, to] = ex[a] >= ex[b] ? [a, b] : [b, a];
    const rate = ex[from] / ex[to];
    out.push({ from, to, rate, text: fmtRate(rate) });
  }
  return out;
}

// ---------- currency exchange: which currency is cheaper to pay in ----------
// The exchange window's item row reads "<want>  [amount]  a : b  [amount]  <have>": a of the wanted item for b of the
// payment. The same row is read for each payment you pick, and the costs are compared in exalted.
const PAY = { ex: ['exalted orb'], chaos: ['chaos orb'], div: ['divine orb'] };
/** 'ex' | 'chaos' | 'div' for a payment currency's name (OCR slips allowed), else null. */
function payUnit(name) {
  const n = norm(name || '');
  if (!n) return null;
  for (const [u, names] of Object.entries(PAY)) if (names.includes(n) || closest(n, names, 0.8)) return u;
  return null;
}
/** A number as the exchange shows it: "2.13", "0,47"; "1.250" / "1,250" (three digits after one mark) is 1250. */
function exNum(s) {
  const t = String(s || '').replace(/[^\d.,]/g, '');
  if (!t) return null;
  if (/^\d{1,3}([.,]\d{3})+$/.test(t)) return Number(t.replace(/[.,]/g, ''));
  const n = Number(t.replace(',', '.'));
  return n > 0 ? n : null;
}
// the window's own labels, letters only (OCR often drops the space or reads I as l or 1): never an item or a payment
const EX_LABELS = ['want', 'have', 'marketratio', 'placeorder'];
const isLabel = (t) => { const k = norm(t).replace(/[^a-z]/g, ''); return EX_LABELS.some((l) => k === l || (k.length <= l.length + 2 && k.endsWith(l))); };
// "2.13 : 1", "2.13:1", "1 ; 2.75", the colon read as another mark ("2.13 . 1") or lost ("2.13 1")
const NUM = '(\\d[\\d.,]*)';
const RATIO = new RegExp(`^\\s*${NUM}\\s*(?:[:;|!]\\s*|\\s+[.,'"]?\\s*)${NUM}\\s*$`);
const RATIO_IN = new RegExp(`${NUM}\\s*[:;]\\s*${NUM}`);
/** The exchange's item row from OCR lines (with words) of the area under its title: { want, have, a, b } or null.
    Words are put in rows by height and cut into boxes where the gap is wide; a row whose ratio box has a name box on
    each side is a candidate. The Market Ratio sits on the line of the "I Want" / "I Have" labels, so the candidate
    paid in a known orb wins, then the lowest on screen (the item row is under the labels). */
function readExchangeRow(lines) {
  const pieces = [];
  for (const l of lines || []) {
    if (l.words?.length) for (const w of l.words) pieces.push({ t: String(w.t || ''), x: w.x, y: w.y, w: w.w, h: w.h || l.h });
    else pieces.push({ t: String(l.text || ''), x: l.x, y: l.y, w: l.w, h: l.h });
  }
  const rows = [];
  for (const p of pieces.sort((a, b) => a.y + a.h / 2 - (b.y + b.h / 2))) {
    const cy = p.y + p.h / 2;
    const r = rows.find((q) => Math.abs(q.cy - cy) <= Math.max(q.h, p.h) * 0.6);
    if (r) { r.items.push(p); r.h = Math.max(r.h, p.h); } else rows.push({ cy, h: p.h || 12, items: [p] });
  }
  const named = (b) => (b.t.match(/[a-z]/gi) || []).length >= 3 && !isLabel(b.t);
  // a name box keeps only its words (an amount box read into it is dropped)
  const name = (t) => t.split(/\s+/).filter((w) => !/^[\d.,:;]+$/.test(w)).join(' ').trim();
  const found = [];
  for (const r of rows) {
    const ws = r.items.sort((a, b) => a.x - b.x);
    const boxes = [];
    for (const w of ws) {
      const last = boxes[boxes.length - 1];
      if (last && w.x - last.x1 <= r.h * 1.1) { last.t += ` ${w.t}`; last.x1 = w.x + w.w; } else boxes.push({ t: w.t, x0: w.x, x1: w.x + w.w });
    }
    for (let i = 1; i < boxes.length - 1; i++) {
      // the ratio alone, or with an amount box read into it ("100 2.13 : 1")
      const m = boxes[i].t.match(RATIO) || boxes[i].t.match(RATIO_IN);
      if (!m || named(boxes[i])) continue;
      const left = boxes.slice(0, i).reverse().find(named); const right = boxes.slice(i + 1).find(named);
      const a = exNum(m[1]); const b = exNum(m[2]);
      if (left && right && a && b) found.push({ want: name(left.t), have: name(right.t), a, b, cy: r.cy });
    }
    // the whole row in one box (no word gaps came through): "<want> [n] a : b [n] <have>"
    if (boxes.length === 1) {
      const m = boxes[0].t.match(/^(.*?[a-z].*?)\s+(?:\d[\d.,]*\s+)?(\d[\d.,]*)\s*[:;]\s*(\d[\d.,]*)\s+(?:\d[\d.,]*\s+)?(.*[a-z].*)$/i);
      if (m && !isLabel(m[1]) && !isLabel(m[4])) {
        const a = exNum(m[2]); const b = exNum(m[3]);
        if (a && b) found.push({ want: name(m[1]), have: name(m[4]), a, b, cy: r.cy });
      }
    }
  }
  if (!found.length) return null;
  const orbSide = (r) => (payUnit(r.have) || payUnit(r.want) ? 1 : 0);
  found.sort((x, y) => orbSide(y) - orbSide(x) || y.cy - x.cy);
  const { cy, ...row } = found[0];
  return row;
}
// Windows OCR reads the exchange's words but often skips its small numbers, and wraps long item names over two lines
// ("Farrul's Rune of the" / "Hunt"). So the parts are read by where they sit under the title, measured in title widths
// (the window scales with the game's UI): the names from the header's lines, the Market Ratio from its own small crop.
/** Where the exchange's parts sit, from its title's box (any pixel space; the result is in the same space). */
function exchangeLayout(t) {
  const W = Math.max(t.w, (t.h || 16) * 10); const cx = t.x + t.w / 2; const cy = t.y + (t.h || 16) / 2;
  const box = (x0, x1, y0, y1) => ({ x: Math.round(cx + x0 * W), y: Math.round(cy + y0 * W), w: Math.round((x1 - x0) * W), h: Math.round((y1 - y0) * W) });
  return {
    W, cx, cy,
    // the number under "Market Ratio", and the one between the amounts in the item row
    ratio: box(-0.26, 0.26, 0.19, 0.36),
    rowRatio: box(-0.22, 0.22, 0.39, 0.55),
    // the text of the item boxes, without their icons (a bright gem icon throws the reader off in the big read)
    wantName: box(-1.35, -0.56, 0.35, 0.61),
    haveName: box(0.77, 1.58, 0.35, 0.61),
  };
}
/** The item (left box) and payment (right box) names from the header's lines (same pixel space as the title): a long
    name wrapped over two lines is joined. -> { want, have } (either may be '') */
function readExchangeNames(lines, title) {
  const L = exchangeLayout(title);
  const pick = (side) => (lines || [])
    .filter((l) => {
      const mx = l.x + l.w / 2; const my = l.y + (l.h || 0) / 2;
      if (my < L.cy + 0.36 * L.W || my > L.cy + 0.62 * L.W) return false;
      if (side < 0 ? mx > L.cx - 0.22 * L.W : mx < L.cx + 0.22 * L.W) return false;
      const t = String(l.text || '');
      return (t.match(/[a-z]/gi) || []).length >= 2 && !isLabel(t);
    })
    .sort((a, b) => a.y - b.y)
    .map((l) => String(l.text).split(/\s+/).filter((w) => !/^[\d.,:;]+$/.test(w)).join(' '))
    .join(' ').replace(/\s+/g, ' ').trim();
  return { want: pick(-1), have: pick(1) };
}
/** A name from the OCR lines of a crop of one item box: its lines top to bottom, without amounts, labels and the
    placeholder shown before anything is picked ("Click to Select"). '' when there is none. */
function boxName(lines) {
  const t = (lines || []).filter((l) => (String(l.text || '').match(/[a-z]/gi) || []).length >= 2 && !isLabel(l.text))
    .sort((a, b) => a.y - b.y)
    .map((l) => String(l.text).split(/\s+/).filter((w) => !/^[\d.,:;]+$/.test(w)).join(' '))
    .join(' ').replace(/\s+/g, ' ').trim();
  return /click to select|select currency/i.test(t) ? '' : t;
}
/** "a : b" from the OCR lines of a small crop round a ratio (the "Market Ratio" label may be in it too). */
function readRatio(lines) {
  for (const l of lines || []) {
    const t = String(l.text || '').replace(/market\s*ratio/i, ' ').replace(/[Oo](?=[\d.,])|(?<=[\d.,:\s])[Oo]/g, '0');
    const m = t.match(RATIO_IN) || t.match(RATIO);
    if (!m) continue;
    const a = exNum(m[1]); const b = exNum(m[2]);
    if (a && b) return { a, b };
  }
  return null;
}
/** One key per item, however OCR read its name this time: "Uncut Skill Gem (Level 20)", "Uncut Skill Gem (Leve1 2O)"
    and "Uncut Skil Gem Level 20" are the same item. The name snaps to the closest of `known` (names already seen, and
    the saved poe.ninja names, normalized): small misreads are allowed, but the numbers must be the same (a Level 19
    gem is another item), and a name read without its numbers stays apart from the ones with numbers. */
function itemKey(name, known = [], recent = []) {
  // digits OCR reads as letters, inside numbers: "2O" -> "20", "1O" -> "10"
  const n = norm(String(name || '').replace(/(?<=\d)[Oo]|[Oo](?=\d)/g, '0'));
  if (!n) return '';
  // the item's numbers are the words that are all digits ("Leve1" is a misread word, not a number)
  const digits = (k) => k.split(' ').filter((w) => /^\d+$/.test(w)).join(' ');
  const d = digits(n);
  const same = [...new Set(known)].filter((k) => k && digits(k) === d);
  if (same.includes(n)) return n;
  const hit = closest(n, same, 0.8);
  if (hit) return hit;
  // read without its numbers ("Uncut Skill Gem (Level"): the item just looked at with the same words (recent: keys,
  // newest first), as it can be any level otherwise
  if (!d) {
    const words = (k) => k.split(' ').filter((w) => !/^\d+$/.test(w)).join(' ');
    const r = recent.find((k) => k && (words(k) === n || closest(n, [words(k)], 0.85)));
    if (r) return r;
  }
  return n;
}
/** The same name without its numbers, for merging a deal first read without them. */
const itemWords = (key) => String(key || '').split(' ').filter((w) => !/^\d+$/.test(w)).join(' ');
/** A row's price for one of the item. Buying (an orb under "I Have"): { mode: 'buy', item: want, unit, per: b / a },
    what one costs. Selling (an orb under "I Want", the item under "I Have"): { mode: 'sell', item: have, unit,
    per: a / b }, what one brings. Orb for orb counts as buying. null when neither side is Exalted, Chaos or Divine. */
function rowPrice(row) {
  if (!(row?.a > 0 && row.b > 0)) return null;
  const have = payUnit(row.have);
  if (have) return { mode: 'buy', item: row.want, unit: have, per: row.b / row.a };
  const want = payUnit(row.want);
  return want ? { mode: 'sell', item: row.have, unit: want, per: row.a / row.b } : null;
}
/** Compare what 1 of an item costs (or brings, with sell) in each currency seen: prices { ex|chaos|div: per }, ex:
    { chaos, div } (an orb in exalted). -> [{ unit, per, ex, best, more }] best first; more = how far from the best, in %. */
function payCompare(prices, ex, { sell = false } = {}) {
  const val = { ex: 1, chaos: Number(ex?.chaos) || null, div: Number(ex?.div) || null };
  const out = Object.entries(prices || {}).filter(([u, per]) => per > 0 && val[u] > 0).map(([unit, per]) => ({ unit, per, ex: per * val[unit] }));
  // buying: the cheapest first, the others by how much more they cost; selling: the most first, the others by how
  // much less they bring (both as a positive %)
  out.sort((a, b) => (sell ? b.ex - a.ex : a.ex - b.ex));
  return out.map((o, i) => ({ ...o, best: i === 0 && out.length > 1, more: i === 0 ? 0 : Math.abs(o.ex / out[0].ex - 1) * 100 }));
}

/** A short league name for the bar: "Conquerors of Wraeclast" -> "CoW", "HC Conquerors of Wraeclast" -> "HC CoW",
    Standard and Hardcore as they are. */
function leagueTag(league) {
  const l = String(league || '').trim();
  if (!l || !/\s/.test(l)) return l;
  const words = l.split(/\s+/);
  const pre = words.filter((w) => /^(hc|ssf|hcssf)$/i.test(w)).map((w) => w.toUpperCase());
  const rest = words.filter((w) => !/^(hc|ssf|hcssf)$/i.test(w));
  const ab = rest.map((w) => (/^(of|the|and)$/i.test(w) ? w[0].toLowerCase() : w[0].toUpperCase())).join('');
  return [...pre, ab].join(' ');
}

// ---------- finding a panel by itself ----------
// the titles above the lists, as OCR reads them (normalized)
const TITLES = { prices: ['runeshape combinations'], rumours: ['island rumours', 'island rumors', 'uncharted waters'], exchange: ['currency exchange', 'market ratio'] };
// panels whose title is only taken whole (or nearly): "Currency" alone is on stash tabs, item classes and more
const STRICT = { exchange: true };
/** In OCR lines of the whole game window, a panel's title and the list under it -> the list's box
    { x, y, w, h, title: { x, y, w, h } } (same pixels as the lines), or null. The list is the lines below the title, centred under it
    (right-aligned rows reach well past the title's width), until a gap far bigger than a row. */
function findList(lines, titles) {
  const title = findTitle(lines, titles);
  if (!title) return null;
  // the column under the title: at least as wide as a whole title at this height (OCR may have read just one word of it)
  const th = title.h || 16; const cx = title.x + title.w / 2; const half = Math.max(title.w, th * 8) * 1.6;
  const below = lines.filter((l) => l !== title && l.y > title.y + th / 2 && Math.abs(l.x + l.w / 2 - cx) <= half).sort((a, b) => a.y - b.y);
  const list = [];
  let last = title.y + th;
  for (const l of below) {
    if (l.y - last > th * 4) break;
    list.push(l); last = l.y + l.h;
  }
  if (!list.length) return null;
  const x = Math.min(...list.map((l) => l.x)) - 4; const y = Math.min(...list.map((l) => l.y)) - 4;
  // the right side reaches past the text to about the panel's edge, so labels sit outside the panel
  return { x, y, w: Math.max(...list.map((l) => l.x + l.w)) + th - x, h: last + 4 - y, title: { x: title.x, y: title.y, w: title.w, h: th } };
}
/** The Currency Exchange window itself, not the NPC's "Currency Exchange" dialog option: its header has the Market
    Ratio or the I Want / I Have boxes. */
function exchangeWindow(lines) {
  return (lines || []).some((l) => /\bmarket\b|\bratio\b|^(i )?(want|have)$/.test(norm(l.text)));
}
/** The exchange's currency picker, open over its header (its title hidden): the Popular tab, or a list of orbs and omens. */
function exchangePicker(lines) {
  const n = (lines || []).map((l) => norm(l.text));
  return n.some((t) => /pular$/.test(t)) || n.filter((t) => /\b(orb|omen)\b/.test(t)).length >= 2;
}
/** The OCR line that is a panel's title (one of `titles`), or null. */
function findTitle(lines, titles, { strict = false } = {}) {
  const whole = (n) => titles.some((t) => n.includes(t)) || closest(n, titles, 0.8);
  // strict: the line is the title and nothing more (chat says "One of your Currency Exchange orders..."), the first
  // title in the list first (the exchange's own title before its "Market Ratio")
  if (strict) {
    for (const t of titles) { const l = (lines || []).find((x) => { const n = norm(x.text); return n === t || closest(n, [t], 0.8); }); if (l) return l; }
    return null;
  }
  // the Runeshape title is handwriting ("Ruweshape C.0NbiwaC10W6", "tuwesha?e Coubiwaüows"): its letters alone still
  // come out about 60% alike, item names under 30%
  const letters = (s) => s.replace(/[^a-z]/g, '');
  const near = (a, b) => 1 - levenshtein(a, b) / Math.max(a.length, b.length);
  // OCR can also split the title, so one of its long words alone ("Ruwesha?e") counts: about 80% alike, other text under 70%
  const words = titles.flatMap((t) => t.split(' ')).filter((w) => w.length >= 8);
  const loose = (n) => { const a = letters(n); return a.length >= 8 && (titles.some((t) => near(a, letters(t)) >= 0.5) || words.some((w) => near(a, w) >= 0.75)); };
  // a whole title first, so a rumour called "Reflective Waters" is never taken for "Uncharted Waters"
  return (lines || []).find((l) => whole(norm(l.text))) || (lines || []).find((l) => loose(norm(l.text))) || null;
}
/** Where to look first next time, after a panel was found by reading the whole game window: NPC panels open in the
    same place each time, so a quick read of the strip round the title tells if it is open again, without reading
    the whole window. box: the panel (title and list), title: its title, both in the game window's pixels;
    win: { width, height }. -> { size, title, panel } (game window pixels; panel has room for a longer list). */
function panelSpot(box, title, win) {
  const th = title.h || 16;
  const clip = (x, y, w, h) => {
    const x0 = Math.max(0, Math.round(x)); const y0 = Math.max(0, Math.round(y));
    return { x: x0, y: y0, w: Math.max(1, Math.min(win.width, Math.round(x + w)) - x0), h: Math.max(1, Math.min(win.height, Math.round(y + h)) - y0) };
  };
  return {
    size: `${win.width}x${win.height}`,
    title: clip(title.x - th * 4, title.y - th, title.w + th * 8, th * 3),
    panel: clip(box.x - th * 2, box.y - th, box.w + th * 4, Math.max(box.h * 1.6, box.h + th * 10) + th),
  };
}

// ---------- Island Rumours ----------
/** The community sheet's CSV (Rumor, Map Type, Mods, Rating) -> [{ rumor, mapType, mods, rating }]. */
function parseRumourCsv(csv) {
  const out = [];
  for (const line of String(csv || '').split(/\r?\n/)) {
    const f = []; let cur = ''; let q = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (q) { if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; } else if (c === '"') q = true; else if (c === ',') { f.push(cur); cur = ''; } else cur += c;
    }
    f.push(cur);
    const [rumor, mapType, mods, rating] = f.map((x) => (x || '').trim());
    if (f.length < 4 || !rumor || !rating || /^rumou?r$/i.test(rumor)) continue;
    out.push({ rumor, mapType, mods, rating });
  }
  return out;
}
// the panel's own text, never a rumour ("Uncharted Waters" would half-match "Reflective Waters")
const RUMOUR_PANEL = ['uncharted waters', 'island rumours', 'island rumors', 'use a logbook to chart the area', 'consumes'];
// accents off: the handwriting font reads as "fishlô" or "fłshlô"
const fold = (s) => norm(String(s || '').normalize('NFD').replace(/\p{M}/gu, '').replace(/ł/g, 'l').replace(/ı/g, 'i').replace(/đ/g, 'd').replace(/ø/g, 'o'));
const words = (s) => fold(s).split(' ').filter((w) => w.length >= 3);
const wsim = (a, b) => 1 - levenshtein(a, b) / Math.max(a.length, b.length);
/** The rumour a panel line is. The game words it differently from the sheet ("Somethin' fishy..." for
    "Something Fishy", "The last to fall..." for "Last To Fall") and its handwriting reads badly, so it is matched
    word by word: the rumour with the most of its words read (at least half), if no other ties it. */
function rumourFor(text, rumours) {
  const got = words(text);
  if (!got.length) return null;
  let best = null; let top = 0; let second = 0;
  const score = (name) => { const want = words(name); return want.length ? want.filter((w) => got.some((g) => wsim(w, g) >= (w.length >= 5 ? 0.5 : 0.65))).length / want.length : 0; };
  for (const r of rumours) {
    // alt: the guide's wording of the same rumour
    const hit = Math.max(score(r.rumor), r.alt ? score(r.alt) : 0);
    if (hit > top) { second = top; top = hit; best = r; } else if (hit > second) second = hit;
  }
  return top >= 0.5 && top > second ? best : null;
}
// what each rumour leads to, after the Mobalytics Grand Expeditions guide (December 2026): [rumour, map, rewards,
// a short note]. The grades stay the community sheet's; the guide has none.
const RUMOUR_GUIDE = [
  ['Fallen Stars', 'Moor of the Fallen Skies', 'Runestones', 'Remnants get 5+ rune slots'],
  ['All that Glitters', 'Castaway', 'Gold', 'Unique map with lots of gold'],
  ['Reflective Waters', 'Lake of Kalandra', 'Ring bases', 'Special ring base at the end'],
  ['Almost Paradise', 'Untainted Paradise', 'Experience', 'More XP, but no item drops'],
  ['A Good Fellow', 'Moment of Zen', 'Unique', 'The Nameless Seer gives a random unique'],
  ['Endless Cliffs', 'Craggy Peninsula', 'Rarity, Rogue Exiles', ''],
  ['Sulphite!', 'Scorched Cay', 'Increased rarity', ''],
  ['Cold as Ice', 'Frigid Bluffs', 'Old Expedition', 'Encounters like logbooks before 0.5'],
  ['Unknown Ruins', 'Exhumed Ruins', 'Logbook reveal', 'Tag the 3 leylines (X) for a free logbook reveal'],
  ['Warm but Risky', 'Grazed Prairy', 'Experience, Beyond, Hoards', ''],
  ['Something Fishy', 'Bleached Shoals', 'Amulets', 'Clams: Pearlescent Amulets, +8–10% all elemental res'],
  ['Nothing to Drink', 'Stagnant Basin', '', ''],
  ["It's Dry at Least", 'Sloughed Gully', 'Monster effectiveness', ''],
  ['Bleak and Awful', 'Barren Atoll', 'Strongboxes', 'Extra strongboxes'],
  ['Crazed Chieftain', 'Jade Isles', 'Lineage gem', "Chance at Rakiata's Flow"],
  ['Stardrinker', 'Secluded Temple', 'Uhtred', 'Boss; chance at the Drained Mana Rune'],
  ['Origin of the Fall', 'Obscure Island', 'Olroth', "Boss; drops the Triskelion, maybe Olroth's Resolve"],
  ['The Last to Fall', 'Mournful Cliffside', 'Vorana', 'Boss'],
  ['End of the Circle', 'Sprawling Jungle', 'Medved', 'Boss'],
];
/** The sheet's rumours with the guide's map, rewards and note; a rumour only the guide knows is added without a grade. */
function withGuide(sheet) {
  const out = (sheet || []).map((r) => ({ ...r }));
  const known = out.slice();
  for (const [rumor, mapType, mods, note] of RUMOUR_GUIDE) {
    // the sheet's rumour whose main words are all in the guide's name ("It's Warm" in "Warm but Risky"); short words
    // like "its" don't count, or "It's Dry at Least" would be "It's Warm"
    const main = (n) => words(n).filter((w) => w.length >= 4);
    const r = known.find((k) => main(k.rumor).length && main(k.rumor).every((w) => words(rumor).includes(w)));
    if (r) Object.assign(r, { mapType, mods: mods || r.mods, note, ...(fold(rumor) !== fold(r.rumor) ? { alt: rumor } : {}) });
    else out.push({ rumor, mapType, mods, note, rating: '' });
  }
  return out;
}
/** OCR lines of the rumour panel -> rows { y, h, x, w, label, best } for the lines that are a known rumour. */
function rumourRows(lines, rumours) {
  const rows = [];
  for (const l of lines || []) {
    const n = fold(l.text);
    if (n.length < 4 || n.includes('logbook') || closest(n, RUMOUR_PANEL, 0.75)) continue;
    const r = rumourFor(l.text, rumours);
    if (!r) continue;
    // the rewards first, then the map; the guide's note under them
    const rest = [r.mods, r.mapType].filter(Boolean).join(' · ');
    // tiers by the sheet's grade: S and A marked, D and below faded
    rows.push({ y: l.y, h: l.h, x: l.x, w: l.w, label: [r.rating, rest].filter(Boolean).join(' · '), grade: r.rating, rest, note: r.note || '', best: /^S/.test(r.rating), tier: /^[SA]/.test(r.rating) ? 'high' : /^[D-F]/.test(r.rating) ? 'low' : '' });
  }
  return rows;
}

module.exports = { REWARD_LISTS, TITLES, STRICT, findList, findTitle, exchangeWindow, exchangePicker, imageTable, imageFor, panelSpot, exchangeRates, fmtRate, leagueTag, payUnit, exNum, readExchangeRow, itemKey, itemWords, boxName, exchangeLayout, readExchangeNames, readRatio, rowPrice, payCompare, norm, priceTable, rowPitch, currencyIcons, parseRow, gemKey, runeGem, levenshtein, closest, fmt, priceRows, parseRumourCsv, rumourRows, withGuide, RUMOUR_GUIDE };
