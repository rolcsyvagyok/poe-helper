'use strict';
/** PoE2 Base ranks: the bases the filter shows for its own reasons, which Base ranks never hides. */

// special and Breach bases, valuable crafting bases, chancing bases
// valuable crafting bases are Base ranks' to decide now
const PROTECT_TYPES = ['exoticbases', 'chancing'];
function protectedOf2(types) {
  const out = new Set();
  for (const t of types) if (PROTECT_TYPES.includes(t.type)) for (const y of t.tiers) if (!y.off && y.action !== 'Hide') for (const b of y.bases) out.add(b);
  return out;
}

/** The chancing bases the filter shows: white ones keep the chance look, whatever their tier on Base ranks. */
const chanceOf2 = (types) => protectedOf2(types.filter((t) => t.type === 'chancing'));

/** The filter's special bases (Breach rings, Breach crafting bases, other special bases): never on Base ranks, the filter's own rules decide them. */
function specialOf2(types) {
  const out = new Set();
  for (const t of types) if (t.type === 'exoticbases') for (const y of t.tiers) for (const b of y.bases) out.add(b);
  return out;
}

module.exports = { protectedOf2, chanceOf2, specialOf2 };
