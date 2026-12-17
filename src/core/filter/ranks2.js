'use strict';
/** PoE2 Base ranks: the bases the filter shows for its own reasons, which Base ranks never hides. */

// special and Breach bases, valuable crafting bases, chancing bases
const PROTECT_TYPES = ['exoticbases', 'endgame->normalcraft->economy', 'chancing'];
function protectedOf2(types) {
  const out = new Set();
  for (const t of types) if (PROTECT_TYPES.includes(t.type)) for (const y of t.tiers) if (!y.off && y.action !== 'Hide') for (const b of y.bases) out.add(b);
  return out;
}

module.exports = { protectedOf2 };
