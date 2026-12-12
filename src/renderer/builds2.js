'use strict';
/* PoE2 Builds page. Levelling builds come in level bands, with what changes at each band
   (gem swaps, new supports, new notables). Data from Fubgun's Shadow (Infiltrator) trap guide
   on Mobalytics; the notes are short summaries, the guide has the full text and the tree picture. */
(() => {
  const SHADOW_TRAPPER = {
    id: 'shadow-trapper',
    name: 'Shadow trapper (Infiltrator)',
    className: 'Shadow',
    ascendancyName: 'Infiltrator',
    setNames: ['your trap', 'the dagger for Shroud'], // what each weapon set holds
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

  // what each gem does, in short: shown when you point at a gem (a new build adds the gems it uses)
  const GEM_INFO = {
    "Ruzhan's Trap": 'Named so in the guide; probably the free Shrapnel Trap your trap weapon gives, which Impales.',
    'Viper Strike': 'A poisoning stab; dashes to a target further away and sets off a poison burst. Ambushing makes the next few hits burst too.',
    'Freezing Trap': 'A trap that bursts with ice and then smaller blasts, very good at freezing. Pulling out an Impale sets off ice shards.',
    'Ethereal Knives': 'Backflip and throw a fan of daggers that Impale. From Stealth: no backflip, you stay hidden, and the knives give strong Spectral Impales instead of damage.',
    'Frost Bomb': 'An orb that pulses Elemental Exposure on enemies nearby, then explodes for cold damage and leaves a cold Infusion.',
    Shroud: 'Dash and go into Stealth, leaving a Shade that blinds enemies near it. Can cut into other skills.',
    'Concussive Trap': 'A trap with a big stun blast. It shatters frozen enemies in an explosion, spreads Ignites as burning ground and grows gas clouds.',
    Thunderstorm: 'A storm of lightning and rain; enemies in it are Drenched, so they shock and freeze more easily.',
    'Herald of Ice': 'While on, shattering an enemy with an attack sets off an icy explosion round it.',
    'Freezing Mark': 'Mark an enemy so it freezes more easily. When it freezes, you get a buff that adds cold damage.',
    'Elemental Weakness': 'Curse an area: lowers the enemies\' fire, cold and lightning resistances.',
    Despair: 'Curse an area: lowers the enemies\' chaos resistance.',
    Detonate: 'Sets off all your placed traps in the order you placed them. From Stealth they all count as Ambushes and gain damage from your Darkness.',
    'Scrap Collector': 'While on, traps and grenades leave scrap to pick up; scrap gives extra uses of their cooldowns.',
    'Cluster Trap': 'A trap that throws out small bombs that explode after a moment or when Detonated. Trap and bombs both Impale.',
    'Null Trap': 'A trap that tears a hole in space for chaos damage and sets off Grasp of Darkness on every enemy hit.',
    'Electrocution Trap': 'A trap that Electrocutes enemies in its blast and Electrifies their Impales, which then add lightning damage and Electrocute when pulled out.',
    'Wind Dancer': 'While on, builds stacks of more Evasion. Being hit uses them up to blast and knock back enemies round you.',
    'Brutality I': 'More physical damage, but the skill deals no other damage type.',
    'Brutality II': 'More physical damage, but the skill deals no other damage type.',
    'Ice Bite I': 'Freezing an enemy gives you a short buff that adds cold damage.',
    'Ice Bite II': 'Freezing an enemy gives you a short buff that adds cold damage.',
    'Rearm I': 'Traps and other hazards may set themselves again shortly after going off.',
    'Rearm II': 'Traps and other hazards may set themselves again shortly after going off.',
    'Elemental Armament I': 'Attacks deal more elemental damage.',
    'Elemental Armament II': 'Attacks deal more elemental damage.',
    'Concentrated Area': 'A smaller area, but more area damage.',
    'Magnified Area I': 'A bigger area.',
    'Magnified Area II': 'A bigger area.',
    Deliberation: 'You move slower while using the skill, but it deals more damage.',
    'Potent Exposure': 'The Exposure the skill inflicts is stronger.',
    'Rapid Attacks II': 'Attacks faster.',
    'Rapid Attacks III': 'Attacks faster.',
    'Prolonged Duration I': 'The skill\'s effect lasts longer.',
    'Deep Freeze': 'Freezes it causes last longer.',
    'Heightened Curse': 'The curse is stronger.',
    'Efficiency I': 'The skill costs less mana. Not for skills that reserve Spirit.',
    'Efficiency II': 'The skill costs less mana. Not for skills that reserve Spirit.',
    'Eternal Mark': 'The mark isn\'t used up the first time it goes off.',
    Conceal: 'Going into Stealth with the skill gives you Darkness.',
    'Harmonic Remnants II': 'Remnants (like scrap) are picked up from further away.',
    'Chaos Attunement': 'Adds chaos damage, but costs more mana.',
    'Neural Overload': 'Enemies close to being Electrocuted are marked; hitting a marked one with the skill Electrocutes it.',
    Innervate: 'Shocking or Electrocuting an enemy adds lightning damage to your hits for a short time.',
    'Rage III': 'Melee hits give Rage, and the skill attacks much faster while you aren\'t at full Rage.',
    Knockback: 'Hits knock enemies back.',
  };

  // the Builds page's categories; a new build is one more entry in its category's list
  const CATEGORIES = [{ id: 'levelling', name: 'Levelling', builds: [SHADOW_TRAPPER] }, { id: 'endgame', name: 'Endgame', builds: [] }];

  const bandFor = (lvl, build) => Math.max(0, build.bands.findIndex((b) => lvl >= b.from && lvl <= b.to));

  // every passive of a band: the main tree and both weapon sets
  const allNodes = (b) => (b ? [...b.tree, ...b.sets[0], ...b.sets[1]] : []);

  /** What changed from the band before: skills added and dropped, supports added and dropped per skill, new notables, new passives. */
  function changes(i, build) {
    const cur = build.bands[i];
    const prev = build.bands[i - 1];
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

  /**
   * The order to take a band's passives: for each notable in the guide's order, the passives that reach it from
   * the start through passives of the band (shortest way). -> [[ids added for notable 1], [for notable 2], …]
   */
  function takeOrder(edges, start, band, targets) {
    const inBand = new Set(band);
    const adj = new Map();
    for (const e of edges) for (const [a, b] of [[e.a, e.b], [e.b, e.a]]) { if (!adj.has(a)) adj.set(a, []); adj.get(a).push(b); }
    const have = new Set([start]);
    return targets.map((t) => {
      // from everything taken so far to the next notable, through the band's passives only
      const prev = new Map([...have].map((id) => [id, null]));
      const queue = [...have];
      for (let q = 0; q < queue.length && !prev.has(t); q++) {
        for (const nx of adj.get(queue[q]) || []) if (inBand.has(nx) && !prev.has(nx)) { prev.set(nx, queue[q]); queue.push(nx); }
      }
      const step = [];
      for (let id = prev.has(t) ? t : null; id != null && !have.has(id); id = prev.get(id)) step.push(id);
      step.reverse().forEach((id) => have.add(id));
      return step;
    });
  }

  if (typeof module !== 'undefined') { module.exports = { CATEGORIES, GEM_INFO, bandFor, changes, allNodes, takeOrder }; return; }

  const { h, mount, call, toast } = window.UI;
  let cat = CATEGORIES[0].id; // the category open
  const sel = {}; // the build open in each category
  const pick = {}; // per build: the band you clicked; until then the one for your zone's level
  const trees = {}; // GGG's tree per class and ascendancy: { main } or { error }
  const treeKey = (B) => `${B.className}/${B.ascendancyName}`;

  // a band's passives on the Atlas page's tree viewer: taken = gold, new (in this band or this step) = a thick blue ring
  const views = {}; // where each tree was moved and zoomed, per build and band, kept while you switch sets
  const showSet = { 1: true, 2: true }; // the weapon sets drawn on the tree
  const stepAt = {}; // the slider's place per build and band (notables taken); none = the whole band

  // the band's main tree plus the weapon sets you show; set passives get a dashed ring with their set's number
  function bandTree(B, i, b, c, redraw) {
    const key = `${B.id}:${i}`;
    const setName = (k) => (B.setNames?.[k - 1] ? ` (${B.setNames[k - 1]})` : '');
    const setOf = new Map([...b.sets[0].map((id) => [id, 1]), ...b.sets[1].map((id) => [id, 2])]);
    const moved = new Map(c.moved.map((m) => [m.id, m.set]));
    const shown = [...b.tree, ...[...setOf].filter(([, k]) => showSet[k]).map(([id]) => id)];
    const T = trees[treeKey(B)].main;
    const asc = [...(T.ascStart != null ? [T.ascStart] : []), ...b.asc];
    const ascSet = new Set(asc);
    const ascNew = new Set(c.newAsc);
    // the guide's notables in order, as passives of this band, and what each one adds on the way
    const byName = new Map(T.nodes.filter((n) => shown.includes(n.id)).map((n) => [n.name, n.id]));
    const order = b.notables.filter((n) => byName.has(n));
    const steps = takeOrder(T.edges, T.start, shown, order.map((n) => byName.get(n)));
    const last = order.length;
    const at = () => Math.min(stepAt[key] ?? last, last);
    // the passives drawn and ringed for the slider's place: all of the band at the end, else up to that notable
    const P = new Set();
    const F = new Set();
    const fill = () => {
      P.clear(); F.clear();
      const k = at();
      for (const id of k >= last ? shown : steps.slice(0, k).flat()) P.add(id);
      for (const id of k >= last ? c.newNodes.filter((x) => shown.includes(x)) : steps[k - 1] || []) F.add(id);
      for (const id of asc) P.add(id);
      for (const id of ascNew) F.add(id);
    };
    fill();
    const mainTree = window.AtlasView.treeCanvas(T, {
      picked: () => P, choices: () => ({}), highlight: () => F, edit: () => false, labels: false,
      points: () => [...P].filter((id) => !ascSet.has(id)).length,
      view: views[key] ||= { x: 0, y: 0, s: 0.05 },
      mark: (id) => (setOf.has(id) && showSet[setOf.get(id)] ? String(setOf.get(id)) : null),
      note: (id) => (ascSet.has(id) ? `${B.ascendancyName} ascendancy` : !setOf.has(id) ? null : `Weapon set ${setOf.get(id)} only: works while you hold that set${setName(setOf.get(id))}.${moved.has(id) ? ' Moved here from the main tree in this band.' : ''}`),
    });
    const list = h('ol', { class: 'lv-order' });
    const label = h('span', { class: 'small' });
    const slider = h('input', { type: 'range', min: 0, max: last, value: at(), 'aria-label': 'Notables taken', oninput: (e) => { stepAt[key] = Number(e.target.value); update(); } });
    function update() {
      const k = at();
      fill();
      mainTree.redraw?.();
      slider.value = k;
      label.textContent = k >= last ? `The whole band: ${shown.length} points` : k === 0 ? 'Nothing taken yet' : `${k} of ${last}: ${order[k - 1]} (+${steps[k - 1].length} point${steps[k - 1].length === 1 ? '' : 's'}, ${steps.slice(0, k).flat().length} in all)`;
      mount(list, order.map((n, j) => h('li', { class: j < k ? (j === k - 1 && k < last ? 'now' : 'done') : 'todo' },
        h('button', { class: 'quiet sm', title: 'Show the tree up to here', onclick: () => { stepAt[key] = j + 1; update(); } }, j < k ? '✓ ' : '', n, h('span', { class: 'small faint' }, ` +${steps[j].length}`)))));
    }
    update();
    const toggle = (k) => h('label', { class: 'small lv-set' }, h('input', { type: 'checkbox', checked: showSet[k], onchange: (e) => { showSet[k] = e.target.checked; redraw(); } }), ` Weapon set ${k}${setName(k)}: ${b.sets[k - 1].length}`);
    return h('div', { class: 'lv-treewrap' },
      b.sets[0].length || b.sets[1].length ? h('div', { class: 'lv-setbar' }, h('span', { class: 'small muted' }, 'Show:'), toggle(1), toggle(2),
        h('span', { class: 'small faint' }, 'Set passives have a dashed ring and their set\'s number.')) : null,
      c.moved.length ? h('p', { class: 'small' }, `▲ ${c.moved.length} passive${c.moved.length === 1 ? '' : 's'} move from the main tree to a weapon set in this band: ${[1, 2].map((k) => c.moved.filter((m) => m.set === k).length ? `${c.moved.filter((m) => m.set === k).length} to set ${k}` : null).filter(Boolean).join(', ')}. Refund them from the main tree and take them on the set.`) : null,
      h('div', { class: 'lv-step' }, h('span', { class: 'small muted' }, 'Order:'), slider, label),
      h('div', { class: 'lv-trees' }, mainTree, h('div', {}, h('div', { class: 'small muted' }, 'Notables in the order to take them'), list)));
  }

  // gems' pictures and game text from Mobalytics (name -> { icon, support, desc, lines, tags }), asked once per build
  const gemData = {};
  const gemsAsked = new Set();
  const plainText = (t) => String(t || '').replace(/\[(?:[^\]|]*\|)?([^\]]*)\]/g, '$1');

  // one hover card for every gem on the page: picture, kind, what it does
  let pop = null;
  function showGem(el, name, status) {
    const g = gemData[name];
    if (!pop) { pop = h('div', { class: 'gem-pop', id: 'gem-pop', role: 'tooltip' }); document.body.append(pop); }
    mount(pop,
      h('div', { class: 'gem-pop-head' },
        g?.icon ? h('img', { src: g.icon, alt: '', width: 44, height: 44 }) : null,
        h('div', {}, h('div', { class: 'gem-pop-name' }, name),
          h('div', { class: 'small muted' }, g ? (g.support ? 'Support gem' : 'Skill gem') : 'Gem', g?.tags?.length ? ` · ${g.tags.filter((t) => t !== 'Support').join(', ')}` : ''))),
      // the uncut support gem it is cut from ("Level 3 Uncut Gem required to Engrave" in game)
      g?.support && g.tier ? h('div', { class: 'gem-pop-tier' }, `Needs a level ${g.tier} Uncut Support Gem`) : null,
      status ? h('div', { class: 'gem-pop-status ' + (status[0] === '+' ? 'new' : 'gone') }, status) : null,
      GEM_INFO[name] ? h('p', {}, GEM_INFO[name]) : g?.desc ? h('p', {}, plainText(g.desc)) : null,
      g?.lines?.length ? h('ul', { class: 'gem-pop-lines' }, g.lines.flatMap((l) => plainText(l).split('\n')).filter(Boolean).map((l) => h('li', {}, l))) : null,
      !g && !GEM_INFO[name] ? h('p', { class: 'small faint' }, 'No details for this gem yet.') : null);
    pop.hidden = false;
    const r = el.getBoundingClientRect();
    const w = pop.offsetWidth, ht = pop.offsetHeight;
    const below = r.bottom + 6 + ht < innerHeight;
    pop.style.left = Math.max(8, Math.min(r.left, innerWidth - w - 8)) + 'px';
    pop.style.top = (below ? r.bottom + 6 : Math.max(8, r.top - ht - 6)) + 'px';
    el.setAttribute('aria-describedby', 'gem-pop');
  }
  const hideGem = () => { if (pop) pop.hidden = true; };

  // + / − signs as well as colour (colour-blind safe)
  function gemTag(name, label, cls, status) {
    const g = gemData[name];
    return h('span', {
      class: `lv-tag has-tip ${cls}`, tabindex: '0',
      onmouseenter: (e) => showGem(e.currentTarget, name, status), onmouseleave: hideGem,
      onfocus: (e) => showGem(e.currentTarget, name, status), onblur: hideGem,
    }, g?.icon ? h('img', { class: 'lv-gemic', src: g.icon, alt: '' }) : null, label);
  }
  const tag = (name, isNew, cls = '') => gemTag(name, isNew ? `+ ${name}` : name, `${cls}${isNew ? ' new' : ''}`, isNew && '+ New in this band');
  const gone = (name) => gemTag(name, `− ${name}`, 'gone', '− Dropped in this band');

  // a build's Path of Building code: copied, or saved in Path of Building PoE2's builds folder
  async function toPob(B, send, open) {
    try {
      const r = await call('builds:pob', { id: B.id, send });
      if (open) { await call('pob:openInPob', r.file); toast('Opening it in Path of Building…'); } else if (send) toast(`Saved in Path of Building as "${r.file.split(/[\\/]/).pop()}": open it from PoB's builds list.`);
      else { await call('clipboard:write', r.code); toast(`Path of Building code copied${r.fromAuthor ? ' (the author\'s own)' : ''}: paste it in PoB → Import/Export Build.`); }
    } catch (e) { toast(e.message, true); }
  }

  /** One build: its parts (level bands), gems, the tree, how to play, gear. */
  function buildView(B, i, zoneLvl, redraw, levelling) {
    const b = B.bands[i];
    const c = changes(i, B);
    const tree = trees[treeKey(B)];
    const part = levelling ? 'band' : 'part';
    return [
      h('div', { class: 'section-head' }, h('h2', {}, B.name), h('span', { class: 'small muted' }, [classOf(B), B.ascendancyName, `by ${B.author}`].filter(Boolean).join(' · ')), h('span', { class: 'spacer' }),
        B.regex ? h('button', { class: 'sm quiet', onclick: async () => { await call('clipboard:write', B.regex); toast('Vendor regex copied: paste it in the vendor search'); } }, 'Copy vendor regex') : null,
        h('button', { class: 'sm quiet', title: B.pobCode ? 'The author\'s own Path of Building code' : 'One tree and one gem set for each part of the guide', onclick: () => toPob(B, false) }, 'Copy PoB code'),
        h('button', { class: 'sm', title: 'Save it in Path of Building PoE2\'s builds folder', onclick: () => toPob(B, true) }, 'Send to Path of Building'),
        h('button', { class: 'sm', title: 'Save it in Path of Building PoE2\'s builds folder and start Path of Building with it open', onclick: () => toPob(B, true, true) }, 'Open in Path of Building'),
        B.source ? h('a', { href: B.source, target: '_blank', rel: 'noopener', class: 'small' }, 'Full guide') : null,
        B.endgame ? h('a', { href: B.endgame, target: '_blank', rel: 'noopener', class: 'small' }, 'Endgame guide') : null),
      h('div', { class: 'lv-bands', role: 'tablist' }, B.bands.map((x, j) => h('button', {
        class: 'sm' + (j === i ? ' on' : ''), role: 'tab', 'aria-selected': String(j === i),
        onclick: () => { pick[B.id] = j; redraw(); },
      }, x.name)),
        // your imported builds: rename or remove the part you are on (Mobalytics guides can have empty ones)
        B.imported ? h('button', { class: 'sm quiet', title: `Rename "${b.name}"`, 'aria-label': `Rename ${b.name}`, onclick: async () => {
          const n = prompt('Name of this part', b.name);
          if (!n || !n.trim() || n.trim() === b.name) return;
          try { saved = await call('builds:edit', { id: B.id, band: i, op: 'rename', name: n }); redraw(); } catch (e) { toast(e.message, true); }
        } }, '✎') : null,
        B.imported && B.bands.length > 1 ? h('button', { class: 'sm quiet', title: `Remove "${b.name}"`, 'aria-label': `Remove ${b.name}`, onclick: async () => {
          if (!confirm(`Remove the part "${b.name}" from this build? Import the build again to get it back.`)) return;
          try { saved = await call('builds:edit', { id: B.id, band: i, op: 'remove' }); pick[B.id] = Math.max(0, i - 1); redraw(); } catch (e) { toast(e.message, true); }
        } }, '✕') : null),
      levelling && zoneLvl ? h('p', { class: 'small faint' }, `Your campaign zone is level ${zoneLvl}.${pick[B.id] == null ? ' This band follows it.' : ''}`) : null,
      i ? h('p', { class: 'small faint' }, `+ new in this ${part} · − dropped`) : null,
      h('section', { class: 'panel' },
        h('h2', {}, 'Skill gems'),
        c.gems.map((g) => h('div', { class: 'lv-gem' },
          h('div', { class: 'lv-skill' }, tag(g.skill, g.isNew, 'skill')),
          h('div', { class: 'lv-sups' }, g.supports.map((s) => tag(s.name, s.isNew)), g.dropped.map(gone),
            !g.supports.length && !g.dropped.length ? h('span', { class: 'small faint' }, 'no supports') : null))),
        c.droppedSkills.length ? h('div', { class: 'lv-gem' }, h('div', { class: 'lv-skill small muted' }, 'Dropped'), h('div', { class: 'lv-sups' }, c.droppedSkills.map(gone))) : null),
      h('section', { class: 'panel' },
        h('h2', {}, 'Passive tree'),
        h('p', { class: 'small muted' }, `${b.tree.length} points${levelling ? ' by the end of this band' : ''}${b.sets[0].length ? `, plus ${b.sets[0].length} on weapon set 1 and ${b.sets[1].length} on weapon set 2` : ''}. Take whatever attribute you need on attribute passives. The slider shows the order to take the notables; a blue ring marks what that step adds (at the end: what is new in this ${part}). Point at a passive for what it does.`),
        !tree ? h('p', { class: 'small faint' }, 'Loading the passive tree…')
          : tree.error ? h('p', { class: 'small bad' }, tree.error)
          : bandTree(B, i, b, c, redraw),
        B.ascendancy?.length ? h('p', { class: 'small' }, h('b', {}, 'Ascendancy: '), B.ascendancy.join(' → ')) : null),
      b.notes.length ? h('section', { class: 'panel' }, h('h2', {}, 'How to play it'), h('ul', { class: 'lv-list' }, b.notes.map((n) => h('li', {}, n)))) : null,
      B.gear?.length ? h('section', { class: 'panel' }, h('h2', {}, 'Gear and flasks'), h('ul', { class: 'lv-list' }, B.gear.map((n) => h('li', {}, n)))) : null,
      B.source ? h('p', { class: 'small faint' }, `From ${B.author}'s guide on ${new URL(B.source).hostname}${B.imported ? ', imported as written' : ', summarised'}.`) : null,
    ];
  }

  let saved = []; // builds you imported (kept by the app)
  // the categories with your imported builds in them (one imported before the Endgame tab without level bands goes there)
  const classOf = (b) => b.className || 'Other';
  function allCats() {
    const where = (b) => (b.category === 'other' ? 'endgame' : b.category || 'levelling');
    // sorted by class, then name, so the list can be shown class by class
    const order = (a, b) => classOf(a).localeCompare(classOf(b)) || a.name.localeCompare(b.name);
    return CATEGORIES.map((c) => ({ ...c, builds: [...c.builds, ...saved.filter((b) => where(b) === c.id)].sort(order) }));
  }

  async function importBuild(input, btn, page, zoneLvl, category) {
    const text = input.value.trim();
    if (!text) return toast('Paste a Mobalytics or Maxroll build link first.', true);
    btn.disabled = true;
    toast(/maxroll/i.test(text) ? 'Reading the build from Maxroll…' : 'Reading the build from Mobalytics…');
    try {
      const b = await call('builds:import', { text, category });
      saved = await call('builds:list');
      cat = b.category || 'levelling';
      sel[cat] = b.id;
      input.value = '';
      toast(`Imported "${b.name}": ${b.bands.length} part${b.bands.length === 1 ? '' : 's'}.`);
      window.UI.keepScroll(() => draw(page, zoneLvl));
      load(b, page, zoneLvl);
    } catch (e) { toast(e.message, true); } finally { btn.disabled = false; }
  }

  function draw(page, zoneLvl) {
    hideGem(); // its gem is about to be redrawn
    const cats = allCats();
    const C = cats.find((x) => x.id === cat) || cats[0];
    const B = C.builds.find((x) => x.id === sel[C.id]) || C.builds[0];
    const redraw = () => window.UI.keepScroll(() => draw(page, zoneLvl));
    const i = B ? Math.min(pick[B.id] ?? bandFor(zoneLvl || 1, B), B.bands.length - 1) : 0;
    const input = h('input', { type: 'text', class: 'lv-import-in', placeholder: 'https://mobalytics.gg/poe-2/builds/… or https://maxroll.gg/poe2/build-guides/…', 'aria-label': 'Mobalytics or Maxroll build link', onkeydown: (e) => { if (e.key === 'Enter') importBuild(input, btn, page, zoneLvl, C.id); } });
    const btn = h('button', { class: 'sm primary', onclick: () => importBuild(input, btn, page, zoneLvl, C.id) }, 'Import');
    mount(page,
      window.pageHead('Builds', 'Builds to follow, by what they are for. Levelling builds show the gems, supports and passives for each level band of the campaign. Import more from Mobalytics or Maxroll, and send any of them to Path of Building.'),
      h('div', { class: 'lv-import' }, h('span', { class: 'small muted' }, `Import ${C.id === 'endgame' ? 'an endgame' : 'a levelling'} build from Mobalytics or Maxroll:`), input, btn),
      h('div', { class: 'lv-bands', role: 'tablist', 'aria-label': 'Kind of build' }, cats.map((x) => h('button', {
        class: 'sm' + (x.id === C.id ? ' on' : ''), role: 'tab', 'aria-selected': String(x.id === C.id), onclick: () => { cat = x.id; redraw(); load((x.builds.find((y) => y.id === sel[x.id]) || x.builds[0]), page, zoneLvl); },
      }, x.name))),
      // the builds class by class (Witch: its builds, Shadow: …)
      h('div', { class: 'lv-classes' }, [...new Set(C.builds.map(classOf))].map((cls) => h('div', { class: 'lv-classrow' },
        h('span', { class: 'lv-classname small muted' }, cls),
        h('div', { class: 'lv-builds' }, C.builds.filter((x) => classOf(x) === cls).map((x) => h('span', { class: 'lv-build' },
        h('button', {
          class: 'sm' + (x.id === B.id ? ' on' : ''), 'aria-pressed': String(x.id === B.id), title: [x.className, x.ascendancyName].filter(Boolean).join(' · ') || null,
          onclick: () => { sel[C.id] = x.id; redraw(); load(x, page, zoneLvl); },
        }, x.name, h('span', { class: 'small faint' }, ` · ${x.author}`)),
        x.imported ? h('button', { class: 'sm quiet', title: `Remove ${x.name}`, 'aria-label': `Remove ${x.name}`, onclick: async () => {
          if (!confirm(`Remove "${x.name}" from your builds? You can import it again.`)) return;
          saved = await call('builds:remove', x.id);
          redraw();
        } }, '✕') : null)))))),
      B ? buildView(B, i, zoneLvl, redraw, C.id === 'levelling')
        : h('section', { class: 'panel' }, h('p', { class: 'muted' }, `No ${C.name.toLowerCase()} builds yet. Paste a Mobalytics or Maxroll build link above to add one here.`)));
  }

  // GGG's tree for a build's class, once per class and ascendancy; the page is drawn again when it comes
  async function load(B, page, zoneLvl) {
    if (!B) return;
    const k = treeKey(B);
    if (k in trees) { loadGems(B, page, zoneLvl); return; }
    trees[k] = null;
    trees[k] = await call('tree2:get', { className: B.className, ascendancy: B.ascendancyName }).catch((e) => ({ error: e.message }));
    if (page.classList.contains('active')) window.UI.keepScroll(() => draw(page, zoneLvl));
    loadGems(B, page, zoneLvl);
  }
  async function loadGems(B, page, zoneLvl) {
    if (gemsAsked.has(B.id)) return;
    gemsAsked.add(B.id);
    const names = [...new Set(B.bands.flatMap((b) => b.gems.flat(2)))];
    Object.assign(gemData, await call('gems2:info', names).catch(() => ({})));
    if (page.classList.contains('active')) window.UI.keepScroll(() => draw(page, zoneLvl));
  }

  async function render() {
    const page = document.getElementById('page-builds');
    const [st, list] = await Promise.all([call('campaign:get').catch(() => null), call('builds:list').catch(() => [])]);
    saved = list;
    // towns have no level: use the last zone before it that has one
    const zoneLvl = st ? st.zones.slice(0, st.at + 1).reverse().find((z) => z.lvl)?.lvl : null;
    draw(page, zoneLvl);
    const cats = allCats();
    const C = cats.find((x) => x.id === cat) || cats[0];
    await load(C.builds.find((x) => x.id === sel[C.id]) || C.builds[0], page, zoneLvl);
  }

  window.BuildsView = { render };
})();
