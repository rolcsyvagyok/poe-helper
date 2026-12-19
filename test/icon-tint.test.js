'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { ICON_TINTS, tintBitmap } = require('../src/core/icon-tint');

test('the flask icon: the red liquid takes the theme colour, brass, greys and clear pixels stay', () => {
  const px = (r, g, b, a = 255) => [b, g, r, a];
  const src = Buffer.from([...px(200, 30, 20), ...px(176, 138, 72), ...px(40, 40, 40), ...px(0, 0, 0, 0), ...px(60, 5, 5, 64)]);
  const out = tintBitmap(src, 5, [198, 214, 0.85, 1.15]);
  assert.ok(out[0] > out[2], 'red became blue');
  assert.deepEqual([...out.subarray(4, 16)], [...src.subarray(4, 16)]);
  assert.ok(Math.max(out[16], out[17], out[18]) <= 64, 'never above the alpha');
  assert.equal(out[19], 64);
  const pink = tintBitmap(src, 5, ICON_TINTS.breach);
  assert.ok(pink[2] > pink[1] && pink[0] > pink[1], 'Breach: pink');
  const jade = tintBitmap(src, 5, ICON_TINTS.abyss);
  assert.ok(jade[1] > jade[0] && jade[0] > jade[2], 'Abyss: jade');
});
