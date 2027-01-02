'use strict';
const { contextBridge, ipcRenderer } = require('electron');

const INVOKE = new Set([
  'state:get', 'hotkeys:pause', 'hotkeys:resume', 'leagues:list', 'settings:set', 'session:set', 'session:login', 'oauth:login', 'oauth:logout', 'trade:prepare', 'poe2:leagues', 'poe2:league', 'poe2:check', 'poe2:divine', 'trade:search', 'trade:openSite', 'trade:bulk',
  'networth:tabs', 'networth:select', 'networth:snapshot', 'networth:session', 'networth:report', 'networth:adjust', 'networth:compare', 'networth:clear',
  'filter:list', 'filter:chat', 'filter:chatState', 'filter:chatTest', 'filter:claudeWindow', 'filter:importFile', 'filter:strictnessPreview', 'filter:overrides', 'filter:saveOverrides', 'filter:write', 'filter:quick', 'filter:economyRules', 'prices:units', 'app:version', 'app:changelog', 'app:notesSeen', 'update:status', 'update:check', 'update:install', 'bases:list', 'matrix:get', 'prices2:bases', 'prices2:move', 'cluster:get', 'stream:source', 'stream:open', 'cluster:set', 'cluster:auto', 'merc:analyze', 'craft:bases', 'craft:view', 'craft:simStart', 'craft:simView', 'craft:simAct', 'craft:fossilOdds', 'craft:bestFossils', 'talisman:get', 'talisman:set', 'matrix:set', 'matrix:opts', 'campaignHide:set', 'maps:hide', 'waystones:hide', 'collection:set', 'collection:list', 'collection:fromStash', 'currency:showAll', 'filter:strictness', 'regex:mapView', 'regex:mapBuild', 'regex:beastView', 'regex:beastBuild', 'regex:tabletView', 'regex:tabletBuild', 'regex:tabletTrade', 'regex:waystoneView', 'regex:waystoneBuild', 'regex:gearTypes', 'regex:gearView', 'regex:gearBuild', 'regex:itemBases', 'regex:itemView', 'regex:itemBuild', 'regex:campaignView', 'regex:campaignBuild', 'regex:gemView', 'regex:gemBuild', 'pob:state', 'pob:set', 'pob:pickDir', 'pob:openFolder', 'pob:characters', 'pob:snapshot', 'pob:builds', 'pob:stats', 'pob:upgrades', 'pob:calcs', 'pob:breakdown', 'pob:tree', 'pob:autoConfig', 'pob:itemTooltip', 'pob:treeArt', 'pob:node', 'pob:treeEdit', 'pob:power', 'pob:anoints', 'pob:optStart', 'pob:optStep', 'pob:optEnd', 'pob:supportGems', 'pob:timeless', 'pob:timelessTrade', 'pob:levelPlan', 'pob:findItem', 'pob:setMain', 'pob:skillOpt', 'pob:buildSet', 'pob:setCurrent', 'pob:setLevelling', 'pob:buildGems', 'pob:gemRegex', 'pob:renameBuild', 'pob:trashBuild', 'pob:config', 'pob:setConfig', 'pob:icon', 'pob:openInPob', 'pob:exportCode', 'pob:sharePobb', 'pob:importCode', 'clipboard:item', 'regex:mapTrade', 'regex:savePreset', 'trade:list', 'trade:save', 'trade:remove', 'trade:move', 'trade:check', 'trade:open', 'regex:deletePreset', 'clipboard:write', 'ranks:set', 'ranks:kind', 'ranks:auto', 'ranks:default', 'bases:add', 'bases:update', 'bases:remove', 'bases:style', 'tiers:stack', 'filterShare:export', 'filterShare:import', 'filterShare:undo', 'appShare:export', 'appShare:import', 'appShare:undo', 'appShare:canUndo', 'filterShare:canUndo', 'tiers:cond', 'tiers:add', 'tiers:remove', 'tiers:rename', 'art:icons', 'gems:where', 'icons:list', 'icons:import', 'icons:delete', 'appIcon:get', 'overviewBg:get', 'overviewBg:pick', 'overviewBg:reset', 'appIcon:pick', 'appIcon:style', 'tray:hide', 'app:quit', 'sounds:list', 'sounds:import', 'sounds:data', 'gameSounds:extract', 'app:resetAll', 'app:undoReset', 'app:canUndoReset', 'filter:explain', 'filter:render',
  'font:get', 'font:pick', 'font:clear', 'tiers:view', 'tiers:prices', 'tiers:action', 'tiers:suggest', 'designer:state', 'designer:random', 'designer:draft', 'designer:sizes', 'designer:apply', 'designer:undo', 'designer:saveTheme', 'designer:deleteTheme', 'review:run', 'farm:dashboard', 'farm:group', 'review:apply', 'review:undo', 'review:log', 'review:config', 'tiers:move', 'tiers:unlisted', 'tiers:stale', 'tiers:alwaysShow', 'filter:age', 'atlas:tree', 'tree2:get', 'builds:list', 'builds:import', 'builds:remove', 'builds:edit', 'builds:pob', 'gems2:info', 'atlas:list', 'atlas:threads', 'atlas:save', 'atlas:remove', 'atlas:copy', 'atlas:fromShots', 'atlas:clipboardShot', 'atlas:syncGuides', 'atlas:links', 'atlas:session', 'tiers:dropStale', 'tiers:style', 'tiers:styles', 'rarelooks:theme', 'tiers:reset', 'themes:list', 'themes:save', 'themes:apply', 'themes:delete', 'themes:export', 'themes:import',
  'campaign:get', 'campaign:xpHide', 'campaign:xpFit', 'campaign:fold', 'campaign:goto', 'campaign:reset', 'campaign:show', 'campaign:hide', 'campaign:opacity', 'campaign:compact', 'campaign:fit',
  'clips:chunk', 'clips:failed', 'clips:folder', 'clips:last', 'clips:sound',
  'rewards2:set', 'ritual2:filter',
  'lab:get', 'lab:favorite', 'lab:show', 'lab:hide', 'lab:opacity', 'overlay:hide', 'overlay:resize', 'overlay:keep', 'overlay:snapshotCompare', 'overlay:resetPos', 'shell:open', 'app:show', 'game:switch', 'app:error', 'app:openLogs', 'app:report',
]);
const EVENTS = new Set(['clips:start', 'clips:front', 'clips:ready', 'pob:copied', 'prices:units', 'app:version', 'app:changelog', 'app:notesSeen', 'update:status', 'lab:pick', 'campaign:changed', 'overlay:kept', 'overlay:show', 'overlay:pob', 'pob:buildsChanged', 'toast', 'networth:updated', 'filter:rebuilt', 'history:updated', 'gameSounds:changed', 'uiTheme:changed', 'app:goto', 'pob:changed', 'trade:watched', 'pob:findProgress', 'rewards2:show', 'temple2:show', 'temple2:read']);

contextBridge.exposeInMainWorld('poe', {
  async call(channel, ...args) {
    if (!INVOKE.has(channel)) throw new Error(`Blocked channel ${channel}`);
    const res = await ipcRenderer.invoke(channel, ...args);
    if (!res.ok) throw new Error(res.error);
    return res.data;
  },
  on(channel, fn) {
    if (!EVENTS.has(channel)) return () => {};
    const h = (_e, payload) => fn(payload);
    ipcRenderer.on(channel, h);
    return () => ipcRenderer.removeListener(channel, h);
  },
});
