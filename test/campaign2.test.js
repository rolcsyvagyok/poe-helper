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

test('campaign: area level, character level and experience share', () => {
  const C = require('../src/core/poe2/campaign');
  assert.strictEqual(C.areaLevelFromLine('2026/12/12 00:28:34 29427125 2caa05ff [DEBUG Client 35680] Generating level 34 area "G3_3" with seed 600757987'), 34);
  assert.deepStrictEqual(C.charLevelFromLine('2026/12/12 00:30:21 29534484 3ef23181 [INFO Client 35680] : Rolcsy_Goon (Infiltrator) is now level 30'), { name: 'Rolcsy_Goon', level: 30 });
  assert.strictEqual(C.charLevelFromLine('[INFO Client 1] @From Someone: I am now level 30'), null);
  assert.deepStrictEqual(C.xpShare(30, 34), { safe: 4, share: 1 }); // -4: within range, full experience
  const far = C.xpShare(30, 40).share; // 10 off: 6 past the safe range
  assert.ok(Math.abs(far - 0.195) < 0.005, String(far)); // (35 / (35 + 6^2.5))^1.3, about 19.5%
  assert.ok(C.xpShare(30, 60).share >= 0.01);
});
