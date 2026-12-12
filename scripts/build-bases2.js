'use strict';
// PoE2 gear bases for the Loot filter's base matrix: name, class (FilterBlade's names), defence type, drop level,
// and the art path (the picture itself is loaded on hover from the same site, never kept in the repo).
// Source: the RePoE PoE2 export (names and numbers only). Run: node scripts/build-bases2.js [base_items.json]
// [mods.json]  Without files it downloads both from https://repoe-fork.github.io/poe2/.
const fs = require('fs');
const path = require('path');

const CLASS = {
  'Body Armour': 'Body Armours', Boots: 'Boots', Gloves: 'Gloves', Helmet: 'Helmets',
  Buckler: 'Bucklers', Focus: 'Foci', Targe: 'Targes', CrestShield: 'Crest Shields', TowerShield: 'Tower Shields',
  'One Hand Mace': 'One Hand Maces', Spear: 'Spears', 'One Hand Sword': 'One Hand Swords', Dagger: 'Daggers',
  'Two Hand Mace': 'Two Hand Maces', Warstaff: 'Quarterstaves', Talisman: 'Talismans', 'Two Hand Sword': 'Two Hand Swords',
  TrapTool: 'Traps', Sceptre: 'Sceptres', Staff: 'Staves', Wand: 'Wands', Bow: 'Bows', Quiver: 'Quivers', Crossbow: 'Crossbows',
  Amulet: 'Amulets', Ring: 'Rings', Belt: 'Belts',
};

function defenceOf(p) {
  const d = (p.armour ? 'ar' : '') + (p.evasion ? 'ev' : '') + (p.energy_shield ? 'es' : '');
  return d || null;
}

// a stat line as the game shows it; the export's ranges come as {min, max}
const range = (v) => (v && typeof v === 'object' ? (v.min === v.max ? `${v.min}` : `${v.min}-${v.max}`) : `${v}`);
function statLines(p = {}, req = null) {
  const out = [];
  if (p.physical_damage_max) out.push(`Physical Damage: ${p.physical_damage_min}-${p.physical_damage_max}`);
  if (p.critical_strike_chance) out.push(`Critical Hit Chance: ${(p.critical_strike_chance / 100).toFixed(2)}%`);
  if (p.attack_time) out.push(`Attacks per Second: ${(1000 / p.attack_time).toFixed(2)}`);
  if (p.block) out.push(`Block chance: ${p.block}%`);
  if (p.armour) out.push(`Armour: ${range(p.armour)}`);
  if (p.evasion) out.push(`Evasion Rating: ${range(p.evasion)}`);
  if (p.energy_shield) out.push(`Energy Shield: ${range(p.energy_shield)}`);
  if (req) {
    const r = [req.level && `Level ${req.level}`, req.strength && `${req.strength} Str`, req.dexterity && `${req.dexterity} Dex`, req.intelligence && `${req.intelligence} Int`].filter(Boolean);
    if (r.length) out.push(`Requires: ${r.join(', ')}`);
  }
  return out;
}
// implicit text without the export's link markup: [Spirit|Spirit] -> Spirit, [Projectile] -> Projectile
const plain = (t) => t.replace(/\[([^\]|]+\|)?([^\]]+)\]/g, '$2');

function build(items, mods = {}) {
  const seen = new Set();
  const out = [];
  for (const b of Object.values(items)) {
    const cls = CLASS[b.item_class];
    // Runeforged / Runemastered copies aren't drop bases (FilterBlade's matrix doesn't list them)
    if (/^Rune(forged|mastered) /.test(b.name || '')) continue;
    if (!cls || b.release_state !== 'released' || b.domain !== 'item' || !b.name || seen.has(b.name)) continue;
    seen.add(b.name);
    const art = /^Art\/(2DItems\/.+)\.dds$/.exec(b.visual_identity?.dds_file || '')?.[1] || null;
    const stats = statLines(b.properties, b.requirements);
    const implicits = [];
    for (const id of b.implicits || []) {
      const m = mods[id];
      if (m?.text) { implicits.push(...plain(m.text).split('\n')); continue; }
      // no text in the export: base elemental damage (a weapon stat in game), or a skill the base grants
      const dmg = {};
      for (const x of m?.stats || []) { const k = /hidden_added_(minimum|maximum)_(\w+)_damage$/.exec(x.id); if (k) (dmg[k[2]] = dmg[k[2]] || {})[k[1]] = x.min; }
      for (const [el, v] of Object.entries(dmg)) stats.splice(1, 0, `${el[0].toUpperCase()}${el.slice(1)} Damage: ${v.minimum}-${v.maximum}`);
      const skill = /(?:Display|Grants)(?:OffHand|TwoHand)?([A-Z][A-Za-z]+?)\d*$/.exec(id);
      if (skill) implicits.push(`Grants Skill: ${skill[1].replace(/([a-z])([A-Z])/g, '$1 $2')}`);
    }
    out.push([b.name, cls, defenceOf(b.properties || {}), b.drop_level || 0, art, stats, implicits]);
  }
  return out.sort((a, b) => a[1].localeCompare(b[1]) || b[3] - a[3] || a[0].localeCompare(b[0]));
}

async function main() {
const load = async (file, name) => (file ? JSON.parse(fs.readFileSync(file, 'utf8')) : (await fetch(`https://repoe-fork.github.io/poe2/${name}`)).json());
  const bases = build(await load(process.argv[2], 'base_items.json'), await load(process.argv[3], 'mods.json'));
  if (bases.length < 300) throw new Error(`only ${bases.length} bases: the export changed?`);
  const dest = path.join(__dirname, '..', 'src', 'core', 'poe2', 'bases2.json');
  fs.writeFileSync(dest, `{"bases":[\n${bases.map((b) => JSON.stringify(b)).join(',\n')}\n]}\n`);
  console.log(`${bases.length} bases -> ${dest}`);
}

if (require.main === module) main().catch((e) => { console.error(e.message); process.exit(1); });
module.exports = { build, plain };
