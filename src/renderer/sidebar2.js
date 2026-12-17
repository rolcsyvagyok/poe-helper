'use strict';
/* Path of Exile 2's Loot filter sidebar: FilterBlade's tree with PoE Helper's own categories (League mechanics),
   pages that show some items of a type by name, the waystone hide check, and which categories are priced.
   Shared by the Loot filter page (window.Sidebar2) and the main process / tests (require). */
(function (root) {
  // FilterBlade's tree, as on filterblade.xyz (PoE2): category > section > leaf. A leaf is a filter $type,
  // or some of its tiers (a regex on the tier name; the type's other tiers stay on its own page).
  // [section or null, [[leaf name, $type, tier regex?], ...]]
  const TREE2 = {
    currency: [[null, [['Currency', 'currency']]]],
    exoticcurrency: [[null, [
      ['Currency in the campaign', 'currency->leveling'],
      ['Runes in the campaign', 'sockets->general', /^socketleveling/]]]],
    // one section per league mechanic; a leaf with a name pattern (4th) shows only those items of a type whose
    // tiers it shares with others (fluxes in Currency): splitByName
    mechanics: [
      ['Conquerors', [
        ['League items', 'xenotiering']]],
      ['Abyss', [
        ['Bones', 'currency', null, /(Jawbone|Rib|Collarbone|Cranium|Vertebrae)$/],
        ['Omens', 'currency->omen', null, /^Omen of (Abyssal Echoes|the Sovereign|the Liege|the Blackblooded|Putrefaction|Light|Sinistral Necromancy|Dextral Necromancy)$/]]],
      ['Breach', [
        ['Catalysts', 'currency->catalysts'],
        ['Breach Splinters', 'currency->splinter', null, /^Breach Splinter$/]]],
      ['Expedition', [
        ['Fluxes', 'currency', null, /\bFlux\b/],
        ['Logbooks', 'maplike->special', /^logbook/],
        ['Alloys', 'currency', null, /\bAlloy$/],
        ['Verisium', 'verisium'],
        ['Liquid and Exceptional Verisium', 'currency', null, /\bVerisium$/],
        ['Sagas', 'currency->omen', null, /\bSaga$/]]],
      ['Essences', [
        ['Essences', 'currency->essence']]],
      ['Delirium', [
        ['Distilled Emotions', 'currency->emotions'],
        ['Simulacrum Splinters', 'currency->splinter', null, /^Simulacrum Splinter$/]]],
      ['Temple', [
        ['Temple Currency', 'currency', null, /^(Architect's Orb|Crystallised Corruption|Core Destabiliser|Ancient Infuser|Vaal Cultivation Orb|Orb of Extraction|Vaal Siphoner)$|Orb of Sacrifice$|^Vaal .+ Infuser$/],
        ['Soul Cores', 'sockets->general', null, /Soul Core|Thesis$/]]],
      ['Ritual', [
        ['Omens', 'currency->omen']]]],
    sockets: [[null, [['Runes and other socketables', 'sockets->general']]]],
    gems: [[null, [
      ['Lineage gems', 'gems->lineage'],
      ['Skill gems in maps', 'gems->uncut', /^(skill(19|20|gemprogression)|otherskilleg|exhide)/],
      ['Spirit gems in maps', 'gems->uncut', /^(spirit(19|20|gemprogression)|otherspiriteg)/],
      ['Support gems in maps', 'gems->uncut', /^(supportearlymaps|othersupporteg)$/],
      ['Special gems', 'gems->special'],
      ['Cut and corrupted gems', 'gems'],
      ['Gems in the campaign', 'gems->uncut', /campaign$/]]]],
    uniques: [[null, [['Uniques', 'uniques']]]],
    gold: [[null, [['Gold', 'gold'], ['Gold in the campaign', 'gold', /lvl$/]]]],
    fragments: [[null, [
      ['Fragments and tablets', 'fragments->generic'],
      ['Trial keys (Sanctum, Ultimatum)', 'miscmapitemsextra'],
      ['Reliquary and pinnacle keys', 'maplike->special']]]],
    waystones: [[null, [
      ['Waystones by tier', 'waystones'],
      ['Enchanted and corrupted waystones', 'waystones', /^(enchanted|corrupted8|deco_corruptedmod|waystone_rares_other)/],
      ['Hide corrupted or mirrored waystones', 'waystone->hiders'],
      ['Extra looks by tier (advanced)', 'waystones', /^deco(map|_wsup)/]]]],
    chancing: [[null, [
      ['Chancing bases', 'chancing'],
      ['Items to salvage in maps', 'endgame->salvagable'],
      ['Rares to salvage in maps', 'rare->salvagable'],
      ['Items to salvage in the campaign', 'leveling->salvagable']]]],
    rares: [
      [null, [['Base ranks', '__m2:ranks']]],
      ['Hide by type', [
        ['Rares: weapon types', 'endgame->conditionalhiders->rare', /^hideweaponsbytype$/],
        ['Rares: armour types', 'endgame->conditionalhiders->rare'],
        ['Crafting bases: weapon types', 'endgame->conditionalhiders->crafting', /^hideweaponsbytype$/],
        ['Crafting bases: armour types', 'endgame->conditionalhiders->crafting']]],
      ['Extra looks (advanced)', [
        ['Rares by size, level, corruption', 'decorators->rareeg'],
        ['Normal and magic items', 'endgame->normalcraft->decorator']]],
      ['Valuable crafting bases', [['Valuable crafting bases', 'endgame->normalcraft->economy']]],
      ['Rings, Amulets, Belts', [
        ['Rares, item level 82+', 'rr->jewelleryeg'],
        ['Rares, item level 65+', 'rr->jewellery'],
        ['Rares by item tier', 'ut->rare', /^j\d|j$/],
        ['Magic items by item tier', 'ut->magic', /^j\d|j$/],
        ['Normal and magic items', 'endgame->jewellery']]],
      ['Weapons & Armours', [
        ['Rares in high waystones', 'rr', /_(top|a1)$|^t1_other$/],
        ['Rares in lower waystones', 'rr'],
        ['Rares by item tier', 'ut->rare'],
        ['Magic items by item tier', 'ut->magic'],
        ['Normal and magic items', 'endgame->normalcraft->any'],
        ['Normal wands', 'endgame->normalcraft->extra']]],
      ['Special items', [
        ['Items with quality', '__m2:quality'],
        ['High quality or many sockets', 'exotic->exceptional', /^over/],
        ['Chancing bases: high quality or many sockets', 'exotic->exceptional'],
        ['Corrupted twice', 'exotic->state'],
        ['Identified items with good mods', 'exoticmods'],
        ['Breach rings', 'exoticbases', /^commonexoticbases/],
        ['Breach crafting bases', 'exoticbases', /^pseudocrafts/],
        ['Rare and special bases', 'exoticbases'],
        ['Fishing rods', 'artifact'],
        ['Hide identified or corrupted rares', 'conditionalhide']]]],
    jewels: [[null, [['Jewels', 'jewels->generic'], ['Flasks', 'endgame->flasks'], ['Charms', 'endgame->charms']]]],
    leveling: [
      [null, [['Hide old gear as you level', 'leveling->progressivehide']]],
      ['Rares', [
        ['Weapons', 'leveling->rare->weapons'],
        ['Armour', 'leveling->rare->armours'],
        ['Jewellery and high item tiers', 'leveling->rare->universal'],
        ['Any other rare', 'leveling->rare->remaining'],
        ['Extra looks by size', 'leveling->decorators->rare']]],
      ['Normal and magic items', [
        ['Weapons', 'leveling->normalmagic->weapons'],
        ['Armour', 'leveling->normalmagic->armours'],
        ['Jewellery and early boots', 'leveling->normalmagicremarkable'],
        ['Any other magic item', 'leveling->magic->remaining'],
        ['First levels: normal items', 'leveling->firstlevelsnormal'],
        ['First levels: magic items', 'leveling->firstlevelsmagic'],
        ['Extra looks by size', 'decorators->leveling->magic']]],
      ['Flasks & Charms', [
        ['Life flasks', 'leveling->flasks->life'],
        ['Mana flasks', 'leveling->flasks->mana'],
        ['Charms', 'leveling->charms']]]],
    misc: [
      [null, [
        ['Special uniques', 'uniques', /^(sekhemaring|twicecorrupteduniques|vaalmodunique|overqualityuniques|oversocketuniques\d|loreweaverecipe|corrupteduniques|vaaltypeuniques)$/],
        ['Relics', 'relics->generic'],
        ['Wombgifts', 'specialcurrency->wombgifts']]],
      ['Last rules of the filter', [
        ['Quest items and keys', 'questlikeexception'],
        ['Items the game always shows', 'special->alwaysshow'],
        ['Hide old levelling flasks', 'hidelayer', /^outdatedlevelflask/],
        ['Hide what is left in maps', 'hidelayer'],
        ['Show what is left (low strictness)', 'lowstrictnessshowlayer'],
        ['Everything else', 'anyremaining']]]],
  };
  // every leaf once: { cat, section, label, type, re, key }; a tier leaf gets its own page key "type#n"
  const LEAVES2 = Object.entries(TREE2).flatMap(([cat, secs]) => secs.flatMap(([section, leaves]) => leaves.map(([label, type, re, names]) => ({ cat, section, label, type, re, names }))));
  LEAVES2.forEach((l, i) => { l.key = l.re || l.names ? `${l.type}#fb${i}` : l.type; });
  const LEAF2 = new Map(LEAVES2.map((l) => [l.key, l]));

  // PoE2: a picture beside each league mechanic's heading (Conquerors' items aren't on poe.ninja: a line icon)
  const SECTION_ART2 = { Delirium: 'Simulacrum Splinter', Breach: "Xoph's Catalyst", Ritual: 'Omen of Whittling', Essences: 'Perfect Essence of Ruin', Expedition: 'Perfect Flux', Abyss: 'Ancient Collarbone', Temple: 'Vaal Cultivation Orb', Conquerors: 'Sanguar Resin' };

  // the categories the price review prices (poe.ninja has lists for them); the page shows its price buttons on these
  const PRICED2 = /^(currency(->(emotions|catalysts|omen|essence))?|sockets->general|fragments->generic|uniques)$/;

  /** Leaves that show some items of a type (Expedition's fluxes in Currency): the same tiers, only those items,
   *  taken off the type's own page. A view only: a move is still a move inside the type's tiers.
   *  A type with no page of its own (splinters, all split by name) is left out. */
  function splitByName(types) {
    const out = [];
    for (const t of types) {
      const leaves = LEAVES2.filter((l) => l.names && l.type === t.key);
      if (!leaves.length) { out.push(t); continue; }
      const leafOf = (b) => leaves.find((l) => l.names.test(b));
      if (LEAF2.has(t.key)) out.push({ ...t, tiers: t.tiers.map((y) => ({ ...y, bases: y.bases.filter((b) => !leafOf(b)) })) });
      for (const l of leaves) {
        out.push({ ...t, key: l.key, label: l.label, subLabel: l.label,
          tiers: t.tiers.filter((y) => y.hasBaseList).map((y) => ({ ...y, bases: y.bases.filter((b) => leafOf(b) === l) })) });
      }
    }
    return out;
  }

  /** "Hide waystones below <below>": 'all' when every waystone a tier rule shows is under that tier, 'some' when part is. */
  function wsHidden(t, below) {
    below = Number(below) || 0;
    if (!below || !/^waystones(#|$)/.test(t.type || '')) return null;
    let lo = 1, hi = Infinity;
    for (const c of t.conditions || []) {
      const m = /^WaystoneTier\s*(>=|<=|==|=|<|>)?\s*(\d+)/.exec(c);
      if (!m) continue;
      const n = +m[2], op = m[1] || '==';
      if (op === '>=') lo = Math.max(lo, n); else if (op === '>') lo = Math.max(lo, n + 1);
      else if (op === '<=') hi = Math.min(hi, n); else if (op === '<') hi = Math.min(hi, n - 1);
      else { lo = Math.max(lo, n); hi = Math.min(hi, n); }
    }
    return hi < below ? 'all' : lo < below ? 'some' : null;
  }

  const api = { TREE2, LEAVES2, LEAF2, SECTION_ART2, PRICED2, splitByName, wsHidden };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Sidebar2 = api;
})(typeof window !== 'undefined' ? window : globalThis);
