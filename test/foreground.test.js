'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { wrongGame } = require('../src/main/foreground');

test('wrong game: the game played is not the one the app is switched to', () => {
  assert.equal(wrongGame({ front: 'poe2', open: ['poe2'] }, 'poe1'), 'poe2');
  assert.equal(wrongGame({ front: null, open: ['poe1'] }, 'poe2'), 'poe1');
  // both open: the one in front counts, and with neither in front there is nothing to say
  assert.equal(wrongGame({ front: 'poe1', open: ['poe1', 'poe2'] }, 'poe2'), 'poe1');
  assert.equal(wrongGame({ front: null, open: ['poe1', 'poe2'] }, 'poe1'), null);
  // the right game, or none
  assert.equal(wrongGame({ front: 'poe2', open: ['poe2'] }, 'poe2'), null);
  assert.equal(wrongGame({ front: null, open: [] }, 'poe1'), null);
});
