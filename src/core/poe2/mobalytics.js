'use strict';
/* Mobalytics PoE2 builds: a build page's data -> a build for the Builds page, and a build -> a Path of Building
   PoE2 file. The page is loaded by the app in a hidden window; EXTRACT_JS runs there and returns only what we use. */

/** Is this a Mobalytics PoE2 build link? -> the clean URL, or null. */
function buildUrl(text) {
  let u;
  try { u = new URL(String(text || '').trim()); } catch { return null; }
  if (u.protocol !== 'https:' || !/^(www\.)?mobalytics\.gg$/i.test(u.hostname)) return null;
  const m = u.pathname.match(/^\/poe-2\/builds\/([\w-]+)\/?$/i);
  return m ? `https://mobalytics.gg/poe-2/builds/${m[1]}` : null;
}

// Mobalytics' rich text (Lexical JSON) -> plain paragraphs; gem names written inline keep their label
function richText(v) {
  const out = [];
  let line = '';
  const walk = (n) => {
    if (!n || typeof n !== 'object') return;
    if (n.type === 'text') line += n.text || '';
    else if (n.type === 'static-data-widget') line += n.label || '';
    else if (n.type === 'linebreak') { out.push(line); line = ''; }
    for (const c of n.children || []) walk(c);
    if (n.type === 'paragraph' || n.type === 'listitem' || n.type === 'heading') { out.push(line); line = ''; }
  };
  walk(v?.value?.root || v?.root || v);
  out.push(line);
  return out.map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

// Runs in the page: its server-side state -> the document's parts the app needs, as JSON (or null).
const EXTRACT_JS = `(() => {
  const richText = ${richText.toString()};
  const qs = window.__PRELOADED_STATE__?.poe2State?.apollo?.graphqlV2?.queries || [];
  let D = null;
  for (const q of Object.values(qs)) for (const d of [].concat(q?.state?.data || [])) {
    const x = d?.game?.documents?.userGeneratedDocumentBySlug?.data;
    if (x?.data?.buildVariants) D = x;
  }
  if (!D) return null;
  const variantsWidget = (D.content || []).find((c) => Array.isArray(c?.data?.childrenVariants));
  const ids = new Set((variantsWidget?.data?.childrenVariants || []).flatMap((v) => v.childrenIds || []));
  return JSON.stringify({
    name: D.data.name, author: D.author?.name || '', tags: (D.tags?.data || []).map((t) => ({ group: t.groupSlug, name: t.name })),
    pobCode: D.data.pobCode || null,
    variants: (variantsWidget?.data?.childrenVariants || []).map((v) => ({ id: v.id, title: v.title, widgets: v.childrenIds || [] })),
    widgets: (D.content || []).filter((c) => ids.has(c.id)).map((c) => ({ id: c.id, type: c.__typename,
      notes: richText(Object.entries(c.data || {}).find(([k]) => /^description/.test(k))?.[1]) })),
    builds: (D.data.buildVariants.values || []).map((v) => {
      const t = (x) => ({ selectedSlugs: x?.selectedSlugs || [], priorityList: (x?.priorityList || []).map((p) => ({ name: p.name })) });
      const pt = v.passiveTree || {};
      return { id: v.id,
        skillGems: { gems: (v.skillGems?.gems || []).map((g) => ({ activeSkill: { name: g.activeSkill?.name }, subSkills: (g.subSkills || []).map((s) => ({ gemSlug: s.gemSlug, name: s.name })) })) },
        passiveTree: { mainTree: t(pt.mainTree), set1Tree: t(pt.set1Tree), set2Tree: t(pt.set2Tree), ascendancyTree: t(pt.ascendancyTree) } };
    }),
  });
})()`;

// "lvl 1-5" -> [1, 5]; "lvl 52+" -> [52, 100]; anything else -> null
function levels(title) {
  const t = String(title || '').replace(/\s+/g, ' ');
  let m = t.match(/(\d+)\s*[-–]\s*(\d+)/);
  if (m) return [Number(m[1]), Number(m[2])];
  m = t.match(/(\d+)\s*\+/);
  return m ? [Number(m[1]), 100] : null;
}

const node = (slug) => Number(String(slug).replace(/^node-/, ''));
const titleCase = (slug) => String(slug || '').split('-').map((w) => (/^(i|ii|iii|iv|v)$/.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');

/** The page's data (EXTRACT_JS's JSON, parsed) -> a build in the Builds page's shape. */
function fromDoc(doc, url) {
  if (!doc?.builds?.length) throw new Error('No build found on that page.');
  const tag = (g) => doc.tags.find((t) => t.group === g)?.name || null;
  const className = tag('class');
  if (!className) throw new Error('That build has no class set on Mobalytics.');
  const widget = (v, type) => doc.widgets.find((w) => v.widgets.includes(w.id) && w.type === type);
  const desc = (w) => w?.notes || [];
  const bands = doc.builds.map((b, i) => {
    const v = doc.variants.find((x) => x.id === b.id) || { title: `Part ${i + 1}`, widgets: [] };
    const lv = levels(v.title);
    const pt = b.passiveTree || {};
    return {
      name: String(v.title).replace(/\s+/g, ' ').trim().replace(/^lvl\b/i, 'Lvl'),
      from: lv ? lv[0] : null, to: lv ? lv[1] : null,
      tree: (pt.mainTree?.selectedSlugs || []).map(node),
      sets: [(pt.set1Tree?.selectedSlugs || []).map(node), (pt.set2Tree?.selectedSlugs || []).map(node)],
      asc: (pt.ascendancyTree?.selectedSlugs || []).map(node),
      notables: (pt.mainTree?.priorityList || []).map((p) => p.name).filter(Boolean),
      ascOrder: (pt.ascendancyTree?.priorityList || []).map((p) => p.name).filter(Boolean),
      gems: (b.skillGems?.gems || []).filter((g) => g.activeSkill?.name).map((g) => [g.activeSkill.name, (g.subSkills || []).map((s) => s.name || titleCase(s.gemSlug))]),
      notes: [...desc(widget(v, 'Poe2DocumentUgWidgetSkillGemsV1')), ...desc(widget(v, 'Poe2DocumentUgWidgetPassiveTreeV1'))],
    };
  });
  // parts Mobalytics left empty (no passives, gems or ascendancy) are skipped, unless every part is
  const filled = bands.filter((b) => b.tree.length || b.gems.length || b.asc.length || b.sets[0].length || b.sets[1].length);
  if (filled.length && filled.length < bands.length) bands.splice(0, bands.length, ...filled);
  const levelled = bands.some((b) => b.from != null);
  // no level in the titles: one band after the other
  bands.forEach((b, i) => { if (b.from == null) { b.from = i ? (bands[i - 1].to ?? i) + 1 : 1; b.to = i === bands.length - 1 ? 100 : b.from; } });
  const first = doc.variants[0];
  const ascOrder = [...new Set(bands.flatMap((b) => b.ascOrder))];
  const slug = (url || '').split('/').pop() || doc.name;
  return {
    id: `moba-${slug}`.toLowerCase().replace(/[^a-z0-9-]/g, '-'), imported: true, category: levelled ? 'levelling' : 'other',
    name: String(doc.name).trim(), author: doc.author || 'Mobalytics', source: url || null, endgame: null, regex: null,
    className, ascendancyName: tag('ascendancy'), setNames: null,
    ascendancy: ascOrder, gear: first ? desc(widget(first, 'Poe2DocumentUgWidgetEquipmentV1')) : [],
    pobCode: doc.pobCode || null,
    bands: bands.map(({ ascOrder: _, ...b }) => b),
  };
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * A build -> a Path of Building PoE2 file: one passive tree and one gem set per level band (named after it),
 * the last band open. tree: { classIndex, ascId } from the tree data; treeVersion: the user's PoB tree version.
 */
function toPobXml(build, { classIndex, ascId, treeVersion, targetVersion = '0_1' }) {
  const bands = build.bands;
  const last = bands.length;
  const specs = bands.map((b) => `\t\t<Spec title="${esc(b.name)}"${treeVersion ? ` treeVersion="${esc(treeVersion)}"` : ''} classId="${classIndex}" ascendClassId="0" classInternalId="${classIndex}" ascendancyInternalId="${esc(ascId || '')}" secondaryAscendClassId="0" nodes="${[...b.tree, ...b.asc].join(',')}" masteryEffects="">\n`
    + [1, 2].filter((k) => b.sets[k - 1].length).map((k) => `\t\t\t<WeaponSet${k} nodes="${b.sets[k - 1].join(',')}"/>\n`).join('')
    + '\t\t</Spec>\n').join('');
  const sets = bands.map((b, i) => `\t\t<SkillSet id="${i + 1}" title="${esc(b.name)}">\n`
    + b.gems.map(([skill, sup]) => `\t\t\t<Skill enabled="true" label="" mainActiveSkill="1">\n`
      + [skill, ...sup].map((g) => `\t\t\t\t<Gem nameSpec="${esc(g === 'Spectre' ? 'Spectre: {0}' : g)}" level="1" quality="0" enabled="true"/>\n`).join('')
      + '\t\t\t</Skill>\n').join('')
    + '\t\t</SkillSet>\n').join('');
  return '<?xml version="1.0" encoding="UTF-8"?>\n<PathOfBuilding2>\n'
    // targetVersion: without it PoB2 takes the file for an old build to convert and reads nothing past the level
    + `\t<Build targetVersion="${esc(targetVersion)}" level="${Math.min(100, bands[last - 1]?.from || 1)}" className="${esc(build.className)}" ascendClassName="${esc(build.ascendancyName || 'None')}" mainSocketGroup="1" viewMode="TREE"/>\n`
    + `\t<Tree activeSpec="${last}">\n${specs}\t</Tree>\n`
    + `\t<Skills activeSkillSet="${last}">\n${sets}\t</Skills>\n`
    + `\t<Notes>${esc(`${build.name} by ${build.author}${build.source ? `\n${build.source}` : ''}\nOne tree and one gem set per level band.`)}</Notes>\n`
    + '</PathOfBuilding2>\n';
}

// a gem's name -> its Mobalytics slug ("Ruzhan's Trap" -> ruzhans-trap, "Ice Bite I" -> ice-bite-i)
const gemSlug = (name) => String(name || '').toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/**
 * Runs in a Mobalytics page: reads gem pages (each holds ~50 related gems too) until every slug is found or
 * 8 pages are read, then the wanted gems' pictures as data URLs. -> JSON { gems: { slug: { name, support, desc, lines, tags, icon } } }
 */
function gemsJs(slugs) {
  return `(async () => {
  const want = ${JSON.stringify(slugs)};
  const gems = {};
  const take = (o) => {
    if (!o || typeof o !== 'object') return;
    if (Array.isArray(o)) { o.forEach(take); return; }
    if (o.__typename === 'Poe2Gem' && o.slug && !gems[o.slug]) gems[o.slug] = { name: o.name, support: !!o.isSupport, tier: o.supportTier ?? null, desc: o.mainDescription || '',
      lines: (o.bakedDescriptions || []).filter(Boolean), tags: (o.gemsTags || []).map((t) => t.backedName).filter(Boolean), iconUrl: o.icon || null };
    for (const v of Object.values(o)) take(v);
  };
  take(window.__PRELOADED_STATE__);
  for (let n = 0; n < 8; n++) {
    const next = want.find((s) => !gems[s] && !gems['?' + s]);
    if (!next) break;
    try {
      const t = await (await fetch('/poe-2/database/gems/' + next)).text();
      const a = t.indexOf('__PRELOADED_STATE__=') + 20;
      take(JSON.parse(t.slice(a, t.indexOf(';</script>', a))));
    } catch {}
    if (!gems[next]) gems['?' + next] = true;
  }
  const out = {};
  await Promise.all(want.filter((s) => gems[s]).map(async (s) => {
    const g = gems[s];
    let icon = null;
    try {
      const b = await (await fetch(String(g.iconUrl).replace('/assets/', '/cdn-cgi/image/format=webp,width=64/assets/'))).blob();
      if (String(b.type).startsWith('image/') && b.size < 200000) icon = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => ok(null); r.readAsDataURL(b); });
    } catch {}
    const { iconUrl, ...rest } = g;
    out[s] = { ...rest, icon };
  }));
  return JSON.stringify({ gems: out });
})()`;
}

/** Path of Building PoE2's GameVersions.lua -> { treeVersion: its newest tree, targetVersion: its build format }. */
function pobVersionsFrom(lua) {
  const list = /treeVersionList\s*=\s*\{([^}]*)\}/.exec(lua)?.[1].match(/"([^"]+)"/g);
  const target = /liveTargetVersion\s*=\s*"([^"]+)"/.exec(lua)?.[1];
  return { treeVersion: list ? list[list.length - 1].replace(/"/g, '') : null, ...(target ? { targetVersion: target } : {}) };
}

module.exports = { pobVersionsFrom, gemSlug, gemsJs, buildUrl, EXTRACT_JS, richText, levels, fromDoc, toPobXml };
