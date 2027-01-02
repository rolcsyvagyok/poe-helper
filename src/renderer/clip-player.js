'use strict';
/* The popup at a death: "Opening the recording…" over the game until the last seconds are recorded, then the
   player with a sound and a random joke. Left alone it closes after playing once; with the mouse on it or a
   key pressed it stays until you close it. */
(() => {
  const { h, mount } = window.UI;
  const q = new URLSearchParams(location.search);
  const name = q.get('name');
  const JOKES = [ // [headline, line under it]
    ['Skill issue', 'The doctors did everything they could.'],
    ['Definitely lag', 'Sure. Lag. We believe you.'],
    ['Floor: 1, You: 0', 'The floor has excellent resistances. You don\'t.'],
    ['Nap time', 'Wraeclast\'s floors are surprisingly comfy.'],
    ['Tanky build, huh', 'The guide said "immortal". The guide lied.'],
    ['Bold strategy', 'Bad, but bold.'],
    ['Have you tried living?', 'Many top players recommend it.'],
    ['One more map', 'You said that four maps ago.'],
    ['It was glowing', 'It was big, loud and glowing. And you stood in it.'],
    ['Free real estate', 'The monsters are already moving into your body.'],
    ['Oof', `${name} has left the chat.`],
    ['Certified floor inspector', 'Floor checked. It\'s solid.'],
    ['You had one job', 'It was "don\'t die".'],
    ['New personal best', 'Fastest trip to the floor so far.'],
    ['Loot goblin down', 'Was the chaos orb worth it?'],
    ['Nice dodge', 'Right into it. Beautiful.'],
    ['Zero damage taken', 'Until all of it, at once.'],
    ['Your mum called', 'She saw the clip. She\'s not angry, just disappointed.'],
    ['Emotional damage', 'And physical. And fire. Mostly fire.'],
    ['Who put that there?', 'A whole boss, just standing in the boss room.'],
    ['Task failed', 'Successfully.'],
    ['Achievement unlocked', 'Died to something you didn\'t see. Again.'],
    ['Delete the evidence', 'Too late. We have it on video.'],
    ['Blame the build', 'Then the league. Then the servers. Never yourself.'],
    ['Hillock is laughing', 'And he dies to level 1 characters.'],
    ['Alt+F4', 'Gives you 10 seconds of immortality. Trust us.'],
    ['That\'s rough, buddy', 'Anyway, here it is again in 1080p.'],
    ['Gravity wins', 'Undefeated since the beginning of time.'],
    ['Breaking news', `Local exile ${name} loses fight against a puddle.`],
    ['Would not recommend', '1 star. Died instantly.'],
    ['Speedrun', 'Any% death, no flasks, no brain.'],
    ['It\'s not a bug', 'You just died. That\'s the feature.'],
    ['Calculated', 'But man, are you bad at maths.'],
    ['Maybe try golf', 'Hardly anything one-shots you in golf.'],
    ['Instant replay', 'Let\'s enjoy that one more time.'],
    ['The beach misses you', 'It always knew you\'d be back.'],
    ['You had a portal', 'You had time. You had options.'],
    ['Press F', 'Then press Respawn.'],
    ['Experience: gone', 'But hey, you gained experience.'],
    ['10/10 death', 'The judges loved the landing.'],
  ];
  const [headline, line] = JOKES[Math.floor(Math.random() * JOKES.length)];

  const video = document.getElementById('clip');
  const intro = document.getElementById('intro');
  let used = false;
  const use = () => { used = true; };
  const jump = (to) => { video.currentTime = Math.max(0, to); video.play(); };
  mount(document.getElementById('head'),
    h('b', {}, `${name} died`),
    h('span', { class: 'muted', style: { flex: 1 } }, line),
    h('button', { class: 'sm', onclick: () => jump(0) }, 'From the start'),
    h('button', { class: 'sm', onclick: () => jump(video.currentTime - 5) }, 'Back 5 s'),
    h('button', { class: 'quiet sm', title: 'Close (Esc)', 'aria-label': 'Close', onclick: () => window.close() }, '✕'));
  mount(intro, h('b', {}, headline), h('span', {}, line));
  const hideJoke = () => intro.classList.add('gone');
  intro.addEventListener('click', hideJoke);
  document.addEventListener('mousemove', use);
  document.addEventListener('keydown', (e) => { use(); if (e.key === 'Escape') window.close(); });
  video.addEventListener('ended', () => setTimeout(() => { if (!used) window.close(); }, 4000));

  // the player opens: the sound, and the joke over the first seconds of the clip
  const open = (url) => {
    document.body.classList.add('playing');
    video.src = url;
    video.play().catch(() => {}); // replaced or closed while loading
    const sound = new Audio(q.get('sound') || 'sounds/fah.mp3'); // your own file, or the app's
    sound.volume = 0.5;
    sound.play().catch(() => {});
    setTimeout(hideJoke, 3000);
  };
  if (q.get('file')) open(q.get('file')); else window.poe.on('clips:ready', open);
})();
