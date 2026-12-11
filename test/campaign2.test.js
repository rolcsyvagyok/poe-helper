'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { ZONES, zoneFromLine, findZone } = require('../src/core/poe2/campaign');
const { parseAct } = require('../scripts/build-campaign2');

const at = (name, k = 0) => ZONES.map((z, i) => (z.zone === name ? i : -1)).filter((i) => i >= 0)[k];

test('campaign: zone from Client.txt lines', () => {
  assert.strictEqual(zoneFromLine('2026/12/11 20:00:00 123 abc [INFO Client 456] [SCENE] Set Source [The Riverbank]'), 'The Riverbank');
  assert.strictEqual(zoneFromLine('2026/12/11 20:00:00 123 abc [INFO Client 456] : You have entered Clearfell Encampment.'), 'Clearfell Encampment');
  assert.strictEqual(zoneFromLine('2026/12/11 20:00:00 123 abc [INFO Client 456] [SCENE] Set Source [(null)]'), null);
  assert.strictEqual(zoneFromLine('2026/12/11 20:00:00 123 abc [DEBUG Client 456] Generating level 1 area "G1_1" with seed 1'), null);
});

test('campaign: following the route', () => {
  assert.strictEqual(findZone('The Riverbank', 0), 0); // "The" is ignored either way
  assert.strictEqual(findZone('Nowhere', 3), -1);
  const clearfell = at('Clearfell');
  assert.strictEqual(findZone('Clearfell', clearfell), clearfell); // re-entering: stay
  assert.strictEqual(findZone('Clearfell Encampment', clearfell), -1); // a portal to town mid-zone: stay
  const red = at('The Red Vale');
  assert.strictEqual(findZone('Clearfell Encampment', red), red + 1); // town as the next stop
  assert.strictEqual(findZone('The Grelwood', red + 1), at('The Grelwood', 1)); // the return visit
  assert.strictEqual(findZone('Clearfell', red + 1), clearfell); // went back: latest visit behind
});

test('campaign: route data is complete', () => {
  assert.ok(ZONES.length > 60);
  assert.deepStrictEqual([...new Set(ZONES.map((z) => z.act))], [1, 2, 3, 4]);
  assert.ok(ZONES.every((z) => z.zone && z.steps.every((s) => s.t && !/<\/?[a-z]|&\w+;/.test(s.t))));
  assert.ok(ZONES.every((z) => z.notes.every((n) => n.kind === 'tip' || n.kind === 'cue')));
  const beira = ZONES.flatMap((z) => z.steps).find((s) => /Beira/.test(s.t));
  assert.deepStrictEqual(beira.rewards, [{ t: '+10% Cold Res', kind: 'stat' }]);
});

test('campaign: build script parses a zone', () => {
  const html = '<div class="zone-header" id="x">The Grelwood <span class="wp">WAYPOINT</span> <span class="lvl">Lvl 3&ndash;5</span></div>'
    + '<div class="step" data-step="1"><div class="step-check"><div class="checkbox"></div></div><div class="step-content"><span class="skip">(Opt)</span> Kill <span class="boss">Gerung</span> <span class="reward-tag gem">Skill Gem Lv2</span></div></div>'
    + '<div class="note cue"><span class="label">Visual cue</span>Glowing roots.</div>\n'
    + '<div class="note change"><span class="label">0.5.5</span>Site note</div>\n';
  assert.deepStrictEqual(parseAct(html, 1), [{ act: 1, zone: 'The Grelwood', lvl: '3–5', steps: [{ t: 'Kill Gerung', opt: true, rewards: [{ t: 'Skill Gem Lv2', kind: 'gem' }] }], notes: [{ kind: 'cue', t: 'Glowing roots.' }] }]);
});
