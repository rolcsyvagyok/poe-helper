'use strict';
/** The game's own "apply_item_filter_to_ritual" option, which has no switch in the PoE2 menus: only a line in its config file. */
const fs = require('fs');
const path = require('path');

const CONFIG = 'poe2_production_Config.ini';
const LINE = /^(apply_item_filter_to_ritual=)(true|false)(?=\r?$)/m;

// latin1 keeps every byte of the rest of the file as it was
const read = (dir) => {
  try { return fs.readFileSync(path.join(dir, CONFIG), 'latin1'); } catch (e) { if (e.code === 'ENOENT') return ''; throw e; }
};

/** true / false, or null when the config or its line isn't there. */
function ritualFilter(dir) {
  const m = dir && LINE.exec(read(dir));
  return m ? m[2] === 'true' : null;
}

function setRitualFilter(dir, on) {
  if (ritualFilter(dir) === null) throw new Error('The Ritual option isn\'t in Path of Exile 2\'s config file. Start the game once, close it, then try again.');
  const file = path.join(dir, CONFIG);
  const tmp = `${file}.poehelper.tmp`;
  fs.writeFileSync(tmp, read(dir).replace(LINE, `$1${!!on}`), 'latin1');
  fs.renameSync(tmp, file);
  return !!on;
}

module.exports = { CONFIG, ritualFilter, setRitualFilter };
