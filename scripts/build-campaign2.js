'use strict';
/**
 * Builds src/core/poe2/campaign2.json, the PoE2 campaign guide's route, from domistae's PoE2 leveling
 * guide (MIT, https://github.com/domistae/poe2-leveling): its four act pages, in order.
 *   node scripts/build-campaign2.js poe2_act1_guide.html poe2_act2_guide.html poe2_act3_guide.html poe2_act4_guide.html
 * Each page is a list of zone headers, each followed by steps (with reward tags) and notes
 * (tips, warnings, visual cues). Patch-change notes are left out: they describe the site, not the game.
 */
const fs = require('fs');
const path = require('path');

const TOWNS = ['Clearfell Encampment', 'The Ardura Caravan', 'Ziggurat Encampment', 'Kingsmarch'];
const NOTE_KINDS = { tip: 'tip', success: 'tip', warning: 'warn', warn: 'warn', cue: 'cue' };

const decode = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&rsquo;/g, '\'').replace(/&nbsp;/g, ' ').replace(/&ndash;/g, '–').replace(/&mdash;/g, '—').replace(/&hellip;/g, '…').replace(/&rarr;/g, '→').replace(/&bull;/g, '•');
const text = (html) => decode(html.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();

function parseAct(html, act) {
  const parts = html.split('<div class="zone-header"').slice(1);
  return parts.map((part) => {
    const head = part.slice(0, part.indexOf('</div>'));
    const name = text(head.replace(/<button[\s\S]*?<\/button>/g, '').replace(/<span[\s\S]*?<\/span>/g, '').replace(/^[^>]*>/, ''))
      .replace(/\s*\((Return|End of Act)\)\s*$/i, '').replace(/\s*—.*$/, '').replace(/[☀-⟿]/g, '').trim();
    const lvl = (/class="lvl">Lvl ([^<]+)</.exec(head) || [])[1] || '';
    const items = [];
    for (const m of part.matchAll(/<div class="step-content">([\s\S]*?)<\/div><\/div>/g)) {
      const body = m[1];
      const rewards = [...body.matchAll(/<span class="reward-tag ?([a-z]*)">([\s\S]*?)<\/span>/g)].map((r) => ({ t: text(r[2]), kind: r[1] || 'stat' }));
      const opt = /class="skip">\(Opt\)/.test(body);
      const t = text(body.replace(/<span class="reward-tag[\s\S]*?<\/span>/g, '').replace(/<span class="skip">\(Opt\)<\/span>/, ''));
      items.push({ at: m.index, step: { t, ...(opt ? { opt: true } : {}), ...(rewards.length ? { rewards } : {}) } });
    }
    for (const m of part.matchAll(/<div class="note ([a-z]+)">([\s\S]*?)<\/div>/g)) {
      const kind = NOTE_KINDS[m[1]];
      if (kind) items.push({ at: m.index, note: { kind, t: text(m[2].replace(/<span class="label">[\s\S]*?<\/span>/, '')) } });
    }
    items.sort((a, b) => a.at - b.at);
    return {
      act, zone: name, ...(lvl ? { lvl: decode(lvl).trim() } : {}), ...(TOWNS.includes(name) ? { town: true } : {}),
      steps: items.filter((i) => i.step).map((i) => i.step),
      notes: items.filter((i) => i.note).map((i) => i.note),
    };
  }).filter((z) => z.zone && (z.steps.length || z.notes.length));
}

if (require.main === module) {
  const files = process.argv.slice(2);
  if (files.length !== 4) { console.error('Give the four act pages, Act 1 first.'); process.exit(1); }
  const zones = files.flatMap((f, i) => parseAct(fs.readFileSync(f, 'utf8'), i + 1));
  const out = {
    source: 'PoE2 leveling guide by domistae, https://github.com/domistae/poe2-leveling (MIT License, Copyright (c) 2026 domistae)',
    builtAt: new Date().toISOString().slice(0, 10),
    zones,
  };
  fs.writeFileSync(path.join(__dirname, '..', 'src', 'core', 'poe2', 'campaign2.json'), JSON.stringify(out, null, 1));
  console.log(`${zones.length} zones, ${zones.reduce((n, z) => n + z.steps.length, 0)} steps`);
}

module.exports = { parseAct };
