'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { slainFromLine, otherFromLine, boxes, readStarts, ClipBuffer } = require('../src/core/death-clip');

test('death clip: deaths in Client.txt, not chat about them', () => {
  const at = '2027/01/01 16:39:27 1397611015 3ef23181 [INFO Client 7536] ';
  assert.strictEqual(slainFromLine(`${at}: Test_Witch has been slain.`), 'Test_Witch');
  assert.strictEqual(slainFromLine(`${at}: Test_Witch has been slain.\r`), 'Test_Witch');
  assert.strictEqual(slainFromLine(`${at}#Bob: Test_Witch has been slain.`), null);
  assert.strictEqual(slainFromLine(`${at}#Bob: ${at}: Test_Witch has been slain.`), null);
  assert.strictEqual(slainFromLine(`${at}: ..\\x has been slain.`), null); // it becomes a file name
  assert.strictEqual(slainFromLine(`${at}: Test_Witch (Infernalist) is now level 30`), null);
});

test('death clip: other players are told by joining or leaving, not by chat', () => {
  const at = '2027/01/01 16:39:27 1397611015 3ef23181 [INFO Client 7536] ';
  assert.strictEqual(otherFromLine(`${at}: Test_Friend has joined the area.`), 'Test_Friend');
  assert.strictEqual(otherFromLine(`${at}: Test_Friend has left the area.\r`), 'Test_Friend');
  assert.strictEqual(otherFromLine(`${at}#Bob: Test_Witch has joined the area.`), null); // nobody can switch your clips off in chat
  assert.strictEqual(otherFromLine(`${at}: Test_Witch has been slain.`), null);
});

const box = (type, ...body) => { const b = Buffer.concat(body); const h = Buffer.alloc(8); h.writeUInt32BE(b.length + 8); h.write(type, 4, 'latin1'); return Buffer.concat([h, b]); };
const SCALES = [30000, 48000]; // picture, sound
const u32 = (size, v, ...at) => { const d = Buffer.alloc(size); d[0] = v; for (const [p, n] of at) d.writeUInt32BE(n, p); return d; };
const head = (v) => Buffer.concat([box('ftyp', Buffer.from('isom')), box('moov', box('mvhd', Buffer.alloc(4)),
  ...SCALES.map((s, i) => box('trak', box('tkhd', u32(32, v, [v ? 20 : 12, i + 1])), box('mdia', box('mdhd', u32(32, v, [v ? 20 : 12, s]))))))]);
// the sound of a piece starts a quarter second after its picture, as the recorder's do a little
const tfdt = (v, n) => { const d = u32(12, v); if (v) d.writeBigUInt64BE(BigInt(n), 4); else d.writeUInt32BE(n, 4); return box('tfdt', d); };
const frag = (sec, v) => Buffer.concat([box('moof', box('mfhd', Buffer.alloc(8)), ...SCALES.map((s, i) => box('traf', box('tfhd', u32(8, 0, [4, i + 1])), tfdt(v, (sec + i / 4) * s)))), box('mdat', Buffer.from([sec]))]);

for (const v of [0, 1]) {
  test(`death clip: keeps the newest seconds and starts at 0:00 (box version ${v})`, () => {
    const buf = new ClipBuffer(30);
    assert.strictEqual(buf.clip(), null);
    const all = Buffer.concat([head(v), ...Array.from({ length: 100 }, (_, i) => frag(i, v))]);
    for (let i = 0; i < all.length; i += 37) buf.push(all.subarray(i, i + 37)); // cut anywhere
    for (let again = 0; again < 2; again++) { // a second death gets its own clip, same start
      const clip = buf.clip();
      const found = boxes(clip);
      assert.deepStrictEqual(found.slice(0, 2).map((b) => b.type), ['ftyp', 'moov']);
      assert.deepStrictEqual(found.filter((b) => b.type === 'mdat').map((b) => clip[b.body]), Array.from({ length: 31 }, (_, i) => 69 + i));
      assert.deepStrictEqual(found.filter((b) => b.type === 'moof').map((b) => readStarts(clip.subarray(b.start, b.end)).map((n, k) => n / SCALES[k])), Array.from({ length: 31 }, (_, i) => [i, i + 0.25])); // both moved by the same time
    }
  });
}
