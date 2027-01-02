'use strict';
/**
 * Death clips: the newest seconds of a recording, kept in memory and cut without encoding again.
 * The recording is a fragmented MP4 (ftyp + moov, then moof + mdat pairs that each start on a full picture).
 */
// the whole line, so nobody can fake one in chat
const SLAIN = /^\S+ \S+ \d+ \S+ \[INFO Client \d+\] : ([^\s\\/:*?"<>|]+) has been slain\.\s*$/;
/** The character a Client.txt line says died, or null. */
function slainFromLine(line) { return SLAIN.exec(line)?.[1] || null; }
// your party's deaths are written the same way as yours, but the game never says you joined or left an area
const OTHER = /^\S+ \S+ \d+ \S+ \[INFO Client \d+\] : (\S+) has (?:joined|left) the area\.\s*$/;
/** The other player a Client.txt line says came or went, or null. */
function otherFromLine(line) { return OTHER.exec(line)?.[1] || null; }

/** The complete MP4 boxes in buf from..to: [{ type, start, body, end }]. */
function boxes(buf, from = 0, to = buf.length) {
  const out = [];
  for (let p = from; p + 8 <= to;) {
    let size = buf.readUInt32BE(p); let head = 8;
    if (size === 1) { if (p + 16 > to) break; size = Number(buf.readBigUInt64BE(p + 8)); head = 16; }
    if (size < head) throw new Error('The recording is damaged.');
    if (p + size > to) break;
    out.push({ type: buf.toString('latin1', p + 4, p + 8), start: p, body: p + head, end: p + size });
    p += size;
  }
  return out;
}
/** Every box at a path such as ['moof', 'traf', 'tfdt'], in order (one per track). */
function boxesAt(buf, types) {
  return types.reduce((at, t) => at.flatMap((b) => boxes(buf, b.body, b.end).filter((x) => x.type === t)), [{ body: 0, end: buf.length }]);
}
// where each track of a fragment starts sits in its tfdt box, in the track's own time units: 64 bit in version 1, else 32
function readStarts(frag) { return boxesAt(frag, ['moof', 'traf', 'tfdt']).map(({ body }) => (frag[body] ? Number(frag.readBigUInt64BE(body + 4)) : frag.readUInt32BE(body + 4))); }
function writeStarts(frag, starts) { boxesAt(frag, ['moof', 'traf', 'tfdt']).forEach(({ body }, k) => { if (frag[body]) frag.writeBigUInt64BE(BigInt(starts[k]), body + 4); else frag.writeUInt32BE(starts[k], body + 4); }); }
// the time units per second of each track in a fragment, by track number
function readScales(moov) {
  const ids = boxesAt(moov, ['moov', 'trak', 'tkhd']).map(({ body }) => moov.readUInt32BE(body + (moov[body] ? 20 : 12)));
  return new Map(boxesAt(moov, ['moov', 'trak', 'mdia', 'mdhd']).map(({ body }, k) => [ids[k], moov.readUInt32BE(body + (moov[body] ? 20 : 12))]));
}
const readTracks = (frag) => boxesAt(frag, ['moof', 'traf', 'tfhd']).map(({ body }) => frag.readUInt32BE(body + 4));

class ClipBuffer {
  constructor(seconds) { this.seconds = seconds; this.rest = Buffer.alloc(0); this.head = []; this.moof = null; this.frags = []; this.scales = new Map(); }

  /** The recorder's next bytes; what is older than `seconds` is dropped. */
  push(bytes) {
    const buf = Buffer.concat([this.rest, bytes]);
    const found = boxes(buf);
    for (const b of found) {
      const data = Buffer.from(buf.subarray(b.start, b.end));
      if (b.type === 'ftyp' || b.type === 'moov') this.head.push(data);
      if (b.type === 'moov') this.scales = readScales(data);
      if (b.type === 'moof') this.moof = data;
      if (b.type === 'mdat' && this.moof) {
        const frag = Buffer.concat([this.moof, data]); this.moof = null;
        const scales = readTracks(frag).map((id) => this.scales.get(id)); const starts = readStarts(frag);
        this.frags.push({ data: frag, scales, starts, t: Math.min(...starts.map((v, k) => v / scales[k])) }); // t in seconds
      }
    }
    this.rest = Buffer.from(buf.subarray(found.length ? found[found.length - 1].end : 0));
    const from = (this.frags.at(-1)?.t || 0) - this.seconds;
    while (this.frags.length > 1 && this.frags[1].t <= from) this.frags.shift();
  }

  /** An MP4 of what is kept, starting at 0:00, or null when nothing was recorded yet. */
  clip() {
    if (!this.frags.length) return null;
    const first = this.frags[0].t;
    return Buffer.concat([...this.head, ...this.frags.map(({ data, scales, starts }) => { const d = Buffer.from(data); writeStarts(d, starts.map((v, k) => v - Math.floor(first * scales[k]))); return d; })]);
  }
}

module.exports = { slainFromLine, otherFromLine, boxes, readStarts, ClipBuffer };
