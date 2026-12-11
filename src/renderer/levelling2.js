'use strict';
/* PoE2 Levelling page: one levelling build in level bands, with what changes at each band
   (gem swaps, new supports, new notables). Data from Fubgun's Shadow (Infiltrator) trap guide
   on Mobalytics; the notes are short summaries, the guide has the full text and the tree picture. */
(() => {
  const BUILD = {
    name: 'Shadow trapper (Infiltrator)',
    className: 'Shadow',
    ascendancyName: 'Infiltrator',
    author: 'Fubgun',
    source: 'https://mobalytics.gg/poe-2/builds/shadow-league-starter-leveling-guide',
    endgame: 'https://mobalytics.gg/poe-2/builds/fubgun-shadow-endgame-build-guide',
    regex: '"(Glass Shank|Crone Knife|Simple Dagger|ss: (Traps|Amulets|Rings|Belts|Helmets|Gloves|Boots|Body Armours))" "ss: (Amulets|Rings|Belts)|movement|all Trap Skill|adds.*[edgl] damage|(1\\d|[4-9])\\d%.*phy|[2-4]\\d% to.*res"',
    ascendancy: ['Expert Planning', "Target: The Lord's Labyrinth", "Target: Maligaro's Workshop"],
    gear: [
      'Trap weapon: the highest damage one. Best stats: % increased physical damage, then flat physical, then + level of trap skills, then flat elemental.',
      'Act 1: flat damage to attacks on gloves and rings matters most. Check the vendor every level or two.',
      'Boots with movement speed as soon as you can, and never give it up.',
      'Lvl 11: any Shrapnel Trap upgrade, but spend nothing on it. Save artificer\'s, exalted, regal and alchemy orbs for a 6-mod Urn Trap with 2 sockets at lvl 16.',
      'Big weapon upgrades at lvl 16, 33 and 46: keep runes for those (iron runes) and for gear you will keep (life or resistance runes).',
      'Helmet, body, belt: life and resistances first. Evasion or energy shield body armour from about lvl 30.',
      'Buy a new life and mana flask at lvl 10, 16, 23, 30, 40, 50 and 60. Life flask: "recovery applied instantly".',
      'Keep a dagger in weapon set 2 so you can always use Shroud.',
      'Salvage weapons with quality for whetstones; sell rares for gold to gamble in acts 3 and 4.',
    ],
    bands: [
      {
        name: 'Lvl 1–5', from: 1, to: 5, tree: [10364, 42857, 7576, 33866, 49220, 36778, 36479],
        sets: [[], []], asc: [36668, 58418],
        gems: [
          ["Ruzhan's Trap", []], ['Viper Strike', ['Brutality I']], ['Freezing Trap', ['Ice Bite I']],
          ['Ethereal Knives', []], ['Frost Bomb', []], ['Shroud', []],
        ],
        notables: ['Nimble Hands', 'Weak Points'],
        notes: [
          'Gem order: Shroud on the beach, Viper Strike in town, Ethereal Knives in Clearfell, Freezing Trap from the Devourer, Concussive Trap from the Rust King. Craft Frost Bomb from a spare skill gem.',
          'Supports in this order: Brutality I, Ice Bite I, Concentrated Area, Elemental Armament I.',
          'Bosses in this order: Devourer (Mud Burrow, optional, gives a skill and a support), Beira (Clearfell), Areagne (Grelwood hut), Rust King (Red Vale).',
          'Get a Clamping Trap in Red Vale and be lvl 5 before the Rust King.',
          'Play: Shroud, Ethereal Knives while hidden, then Freezing Trap. A kill resets Shroud and gives back a trap cooldown. Viper Strike fills the gaps.',
        ],
      },
      {
        name: 'Lvl 6–14', from: 6, to: 14, tree: [10364, 42857, 7576, 33866, 49220, 36778, 36479, 12925, 61196, 56045, 38676, 27910, 53938, 36931, 14725, 34233],
        sets: [[], []], asc: [36668, 58418],
        gems: [
          ["Ruzhan's Trap", ['Brutality I', 'Rearm I']], ['Freezing Trap', ['Ice Bite I', 'Elemental Armament I']],
          ['Concussive Trap', ['Concentrated Area', 'Elemental Armament I']], ['Frost Bomb', []], ['Shroud', []],
          ['Thunderstorm', []], ['Ethereal Knives', []], ['Herald of Ice', []],
        ],
        notables: ['Nimble Hands', 'Weak Points', 'Concussive Attack', 'Careful Planning'],
        notes: [
          'Concussive Trap is the damage: use it on frozen enemies. Loop: Freezing Trap, then Concussive Trap (Shroud and Ethereal Knives first if you need them).',
          'Thunderstorm drenches enemies so they freeze faster, until Freezing Mark at lvl 22.',
          'Bosses: place 4 Shrapnel Traps, cast Thunderstorm and Frost Bomb, throw 2 Freezing Traps, then 3 Concussive Traps once frozen. Shroud resets the cooldowns.',
        ],
      },
      {
        name: 'Lvl 15–30', from: 15, to: 30, tree: [10364, 42857, 7576, 33866, 49220, 36778, 36479, 12925, 61196, 56045, 14725, 34233, 11604, 17088, 42750, 37691, 56453, 24958, 49652, 16387, 20380, 30643, 53287, 29474, 55114, 35304, 29726, 24647],
        sets: [[53149, 32683, 38676, 27910, 53938, 36931], [30634, 63064, 65437, 48198]], asc: [36668, 58418],
        gems: [
          ["Ruzhan's Trap", ['Brutality I', 'Rearm I']], ['Freezing Trap', ['Ice Bite I', 'Elemental Armament I', 'Magnified Area II']],
          ['Concussive Trap', ['Concentrated Area', 'Elemental Armament II', 'Deliberation']], ['Frost Bomb', ['Potent Exposure']],
          ['Shroud', ['Rapid Attacks II']], ['Freezing Mark', ['Prolonged Duration I']],
          ['Herald of Ice', ['Magnified Area I', 'Elemental Armament I']], ['Elemental Weakness', ['Prolonged Duration I']],
        ],
        notables: ['Nimble Hands', 'Weak Points', 'Careful Planning', 'Killer Instinct', 'Engineering Enigma', 'Specialty Sapper', 'Catalytic Trigger', 'Paralysed in Fear', 'Concussive Attack', 'From the Shadows', 'Shadewalk'],
        notes: [
          'Drop Ethereal Knives after the first ascendancy.',
          'Keep Frost Bomb levelled or it stops applying exposure.',
          'Freezing Mark freezes much faster and adds cold damage: put it on every boss and rare before freezing.',
          'Bosses: 4 Shrapnel Traps, Frost Bomb, Freezing Mark, Elemental Weakness, 2 Freezing Traps, then 3 Concussive Traps once frozen. Shroud and repeat.',
        ],
      },
      {
        name: 'Lvl 31–51', from: 31, to: 51, tree: [10364, 42857, 7576, 33866, 49220, 36778, 36479, 12925, 61196, 56045, 14725, 34233, 11604, 17088, 7054, 47009, 37250, 1420, 42750, 37691, 56453, 16387, 24958, 49652, 20380, 30643, 53287, 35304, 29726, 29474, 55114, 51741, 57821, 31765, 59538, 34912, 4664, 43938, 37688, 34449, 27834, 63659, 25070, 11252, 39911, 47976, 32443, 16109, 50359, 57538, 24647],
        sets: [[53149, 32683, 38676, 27910, 53938, 36931], [30634, 63064, 65437, 48198]], asc: [36668, 58418, 56451, 38263],
        gems: [
          ["Ruzhan's Trap", ['Brutality II', 'Rearm I', 'Concentrated Area']], ['Freezing Trap', ['Ice Bite II', 'Elemental Armament II', 'Deep Freeze']],
          ['Concussive Trap', ['Concentrated Area', 'Elemental Armament II', 'Deliberation']], ['Frost Bomb', ['Potent Exposure']],
          ['Elemental Weakness', ['Heightened Curse', 'Efficiency I']], ['Freezing Mark', ['Prolonged Duration I', 'Eternal Mark']],
          ['Detonate', []], ['Shroud', ['Conceal']], ['Herald of Ice', ['Magnified Area I', 'Elemental Armament I']],
          ['Scrap Collector', ['Harmonic Remnants II']],
        ],
        notables: ['Nimble Hands', 'Weak Points', 'Careful Planning', 'Dizzying Sweep', 'Killer Instinct', 'Engineering Enigma', 'Catalytic Trigger', 'Specialty Sapper', 'Devastating Devices', 'Clever Construction', 'Frantic Reach', 'Blighted Barbs', 'Concussive Attack', 'Paralysed in Fear', 'From the Shadows', 'Shadewalk'],
        notes: [
          'Bosses: as before, but once frozen: Shroud, 4 Concussive Traps, then Detonate (with 30 darkness it adds a lot of damage to them).',
          'Deep Freeze on Freezing Trap keeps the freeze up through the Shroud and Detonate combo.',
        ],
      },
      {
        name: 'Lvl 52+', from: 52, to: 100, tree: [10364, 42857, 7576, 33866, 49220, 36778, 36479, 12925, 61196, 56045, 14725, 34233, 11604, 17088, 7054, 47009, 37250, 1420, 42750, 37691, 56453, 16387, 24958, 49652, 20380, 30643, 53287, 35304, 29726, 29474, 55114, 51741, 57821, 25070, 11252, 39911, 5655, 12237, 3418, 55982, 31765, 59538, 34912, 4664, 43938, 37688, 34449, 27834, 63659, 47976, 32443, 16109, 50359, 57538, 17246, 58389, 36352, 18357, 18286, 31755, 24647, 43691, 31288, 13890, 63365, 12398],
        sets: [[53149, 32683, 38676, 27910, 53938, 36931], [30634, 63064, 65437, 48198]], asc: [56451, 38263, 4991, 29322],
        gems: [
          ["Ruzhan's Trap", ['Brutality II', 'Concentrated Area', 'Rearm II']], ['Cluster Trap', ['Magnified Area II', 'Brutality II', 'Deliberation', 'Rearm II']],
          ['Freezing Trap', ['Ice Bite II', 'Elemental Armament II', 'Rearm II']], ['Null Trap', ['Chaos Attunement', 'Rearm II', 'Magnified Area II']],
          ['Electrocution Trap', ['Neural Overload', 'Innervate', 'Rearm II']], ['Shroud', ['Conceal', 'Rapid Attacks III', 'Rage III']],
          ['Despair', ['Heightened Curse', 'Efficiency II']], ['Scrap Collector', ['Harmonic Remnants II']], ['Wind Dancer', ['Knockback']],
        ],
        notables: ['Nimble Hands', 'Weak Points', 'Careful Planning', 'Dizzying Sweep', 'Killer Instinct', 'Engineering Enigma', 'Catalytic Trigger', 'Specialty Sapper', 'Frantic Reach', 'Necrosectomy', 'Devastating Devices', 'Clever Construction', 'Blighted Barbs', "Torturer's Thrill", 'Vivisection', 'Lasting Anguish', 'Paralysed in Fear', 'Concussive Attack', 'From the Shadows', 'Shadewalk'],
        notes: [
          'Swap to a physical setup: Cluster Trap replaces Concussive Trap for bosses and rares, and stacks impales.',
          'Electrocution Trap right after a Cluster Trap electrifies the impales. Freezing Trap and Dart Trap with Living Lightning II pull them out.',
          'Null Trap clears packs on its own; throw Cluster Traps at rares.',
          'Use Vulnerability until your third ascendancy, then Despair.',
          'Bosses: 4 Shrapnel Traps, Cluster Trap, Despair, Electrocution Trap, Cluster Trap, Electrocution Trap.',
        ],
      },
    ],
  };

  const bandFor = (lvl) => Math.max(0, BUILD.bands.findIndex((b) => lvl >= b.from && lvl <= b.to));

  // every passive of a band: the main tree and both weapon sets
  const allNodes = (b) => (b ? [...b.tree, ...b.sets[0], ...b.sets[1]] : []);

  /** What changed from the band before: skills added and dropped, supports added and dropped per skill, new notables, new passives. */
  function changes(i) {
    const cur = BUILD.bands[i];
    const prev = BUILD.bands[i - 1];
    const before = new Map(prev ? prev.gems : []);
    const now = new Map(cur.gems);
    return {
      gems: cur.gems.map(([skill, sup]) => {
        const old = before.get(skill);
        return { skill, isNew: !!prev && !old, supports: sup.map((s) => ({ name: s, isNew: !!prev && !(old || []).includes(s) })), dropped: old ? old.filter((s) => !sup.includes(s)) : [] };
      }),
      droppedSkills: prev ? prev.gems.map(([s]) => s).filter((s) => !now.has(s)) : [],
      notables: cur.notables.map((n) => ({ name: n, isNew: !!prev && !prev.notables.includes(n) })),
      newNodes: prev ? allNodes(cur).filter((id) => !allNodes(prev).includes(id)) : [],
      newAsc: prev ? cur.asc.filter((id) => !prev.asc.includes(id)) : [],
      // passives on the main tree before, on a weapon set now: [{ id, set: 1|2 }]
      moved: prev ? [0, 1].flatMap((k) => cur.sets[k].filter((id) => prev.tree.includes(id)).map((id) => ({ id, set: k + 1 }))) : [],
    };
  }

  if (typeof module !== 'undefined') { module.exports = { BUILD, bandFor, changes, allNodes }; return; }

  const { h, mount, call, toast } = window.UI;
  let pick = null; // the band you clicked; until then the one for your zone's level
  let tree = null; // GGG's tree for the build's class: { main, asc } or { error }

  // a band's passives on the Atlas page's tree viewer: taken = gold, new in this band = a thick blue ring
  const views = {}; // where each tree was moved and zoomed, per band, kept while you switch sets
  function treeView(T, picked, fresh, extra = {}, key = '') {
    const P = new Set(picked);
    const F = new Set(fresh);
    return window.AtlasView.treeCanvas(T, { picked: () => P, choices: () => ({}), highlight: () => F, edit: () => false, view: key ? (views[key] ||= { x: 0, y: 0, s: 0.05 }) : { x: 0, y: 0, s: 0.05 }, ...extra });
  }
  const showSet = { 1: true, 2: true }; // the weapon sets drawn on the tree

  // the band's main tree plus the weapon sets you show; set passives get a dashed ring with their set's number
  function bandTree(i, b, c, redraw) {
    const setOf = new Map([...b.sets[0].map((id) => [id, 1]), ...b.sets[1].map((id) => [id, 2])]);
    const moved = new Map(c.moved.map((m) => [m.id, m.set]));
    const shown = [...b.tree, ...[...setOf].filter(([, k]) => showSet[k]).map(([id]) => id)];
    const mainTree = treeView(tree.main, shown, c.newNodes.filter((id) => shown.includes(id)), {
      mark: (id) => (setOf.has(id) && showSet[setOf.get(id)] ? String(setOf.get(id)) : null),
      note: (id) => (!setOf.has(id) ? null : `Weapon set ${setOf.get(id)} only: works while you hold that set (${setOf.get(id) === 1 ? 'your trap' : 'the dagger for Shroud'}).${moved.has(id) ? ' Moved here from the main tree in this band.' : ''}`),
    }, `main${i}`);
    const toggle = (k) => h('label', { class: 'small lv-set' }, h('input', { type: 'checkbox', checked: showSet[k], onchange: (e) => { showSet[k] = e.target.checked; redraw(); } }), ` Weapon set ${k} (${b.sets[k - 1].length})`);
    return h('div', {},
      b.sets[0].length || b.sets[1].length ? h('div', { class: 'lv-setbar' }, h('span', { class: 'small muted' }, 'Show:'), toggle(1), toggle(2),
        h('span', { class: 'small faint' }, 'Set passives have a dashed ring and their set\'s number.')) : null,
      c.moved.length ? h('p', { class: 'small' }, `▲ ${c.moved.length} passive${c.moved.length === 1 ? '' : 's'} move from the main tree to a weapon set in this band: ${[1, 2].map((k) => c.moved.filter((m) => m.set === k).length ? `${c.moved.filter((m) => m.set === k).length} to set ${k}` : null).filter(Boolean).join(', ')}. Refund them from the main tree and take them on the set.`) : null,
      mainTree);
  }

  // + / − signs as well as colour (colour-blind safe)
  const tag = (name, isNew, cls = '') => h('span', { class: `lv-tag ${cls}${isNew ? ' new' : ''}`, title: isNew ? 'New in this band' : null }, isNew ? `+ ${name}` : name);
  const gone = (name) => h('span', { class: 'lv-tag gone', title: 'Dropped in this band' }, `− ${name}`);

  function draw(page, i, zoneLvl) {
    const b = BUILD.bands[i];
    const c = changes(i);
    const anyNew = i > 0;
    mount(page,
      window.pageHead('Levelling', `${BUILD.name} by ${BUILD.author}: gems, supports and passives for each level band of the campaign. Switch to an endgame build after the campaign.`,
        h('button', { class: 'sm quiet', onclick: async () => { await call('clipboard:write', BUILD.regex); toast('Vendor regex copied: paste it in the vendor search'); } }, 'Copy vendor regex'),
        h('a', { href: BUILD.source, target: '_blank', rel: 'noopener', class: 'small' }, 'Full guide'),
        h('a', { href: BUILD.endgame, target: '_blank', rel: 'noopener', class: 'small' }, 'Endgame guide')),
      h('div', { class: 'lv-bands', role: 'tablist' }, BUILD.bands.map((x, j) => h('button', {
        class: 'sm' + (j === i ? ' on' : ''), role: 'tab', 'aria-selected': String(j === i),
        onclick: () => { pick = j; draw(page, j, zoneLvl); },
      }, x.name))),
      zoneLvl ? h('p', { class: 'small faint' }, `Your campaign zone is level ${zoneLvl}.${pick === null ? ' This band follows it.' : ''}`) : null,
      anyNew ? h('p', { class: 'small faint' }, '+ new in this band · − dropped') : null,
      h('section', { class: 'panel' },
        h('h2', {}, 'Skill gems'),
        c.gems.map((g) => h('div', { class: 'lv-gem' },
          h('div', { class: 'lv-skill' }, tag(g.skill, g.isNew, 'skill')),
          h('div', { class: 'lv-sups' }, g.supports.map((s) => tag(s.name, s.isNew)), g.dropped.map(gone),
            !g.supports.length && !g.dropped.length ? h('span', { class: 'small faint' }, 'no supports') : null))),
        c.droppedSkills.length ? h('div', { class: 'lv-gem' }, h('div', { class: 'lv-skill small muted' }, 'Dropped'), h('div', { class: 'lv-sups' }, c.droppedSkills.map(gone))) : null),
      h('section', { class: 'panel' },
        h('h2', {}, 'Passive tree'),
        h('p', { class: 'small muted' }, `${b.tree.length} points by the end of this band${b.sets[0].length ? `, plus ${b.sets[0].length} on weapon set 1 (your trap) and ${b.sets[1].length} on weapon set 2 (the dagger for Shroud)` : ''}. Take whatever attribute you need on attribute passives, Dexterity if none.${i ? ' A blue ring marks what is new in this band.' : ''} Drag to move, wheel to zoom, point at a passive for what it does.`),
        !tree ? h('p', { class: 'small faint' }, 'Loading the passive tree…')
          : tree.error ? h('p', { class: 'small bad' }, tree.error)
          : h('div', { class: 'lv-trees' }, bandTree(i, b, c, () => window.UI.keepScroll(() => draw(page, i, zoneLvl))), tree.asc ? h('div', { class: 'lv-asc' }, treeView(tree.asc, b.asc, c.newAsc)) : null),
        h('div', { class: 'lv-sups' }, c.notables.map((n) => tag(n.name, n.isNew))),
        h('p', { class: 'small' }, h('b', {}, 'Ascendancy: '), BUILD.ascendancy.join(' → '))),
      h('section', { class: 'panel' }, h('h2', {}, 'How to play it'), h('ul', { class: 'lv-list' }, b.notes.map((n) => h('li', {}, n)))),
      h('section', { class: 'panel' }, h('h2', {}, 'Gear and flasks'), h('ul', { class: 'lv-list' }, BUILD.gear.map((n) => h('li', {}, n)))),
      h('p', { class: 'small faint' }, `From ${BUILD.author}'s guide on Mobalytics (${new URL(BUILD.source).hostname}), summarised.`));
  }

  async function render() {
    const page = document.getElementById('page-levelling');
    const st = await call('campaign:get').catch(() => null);
    // towns have no level: use the last zone before it that has one
    const zoneLvl = st ? st.zones.slice(0, st.at + 1).reverse().find((z) => z.lvl)?.lvl : null;
    const band = () => pick ?? bandFor(zoneLvl || 1);
    draw(page, band(), zoneLvl);
    if (!tree) {
      tree = await call('tree2:get', { className: BUILD.className, ascendancy: BUILD.ascendancyName }).catch((e) => ({ error: e.message }));
      if (page.classList.contains('active')) window.UI.keepScroll(() => draw(page, band(), zoneLvl));
    }
  }

  window.LevellingView = { render };
})();
