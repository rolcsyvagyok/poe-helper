'use strict';

// The app icon's flask takes the theme's colour: [hue at the top, hue at the bottom, saturation, brightness].
// Midnight (the default) and Vaal keep the red the flask is drawn in.
const ICON_TINTS = {
  atlas: [198, 214, 0.85, 1.15],
  hideout: [46, 34, 1, 1.15],
  dark: [218, 222, 0.4, 1.2],
  breach: [326, 278, 0.85, 1.25],
};

/** Recolours the red pixels (the liquid and its glow) of a BGRA bitmap; the brass and the greys stay. */
function tintBitmap(bitmap, width, [top, bottom, sat, bright]) {
  const out = Buffer.from(bitmap);
  const height = out.length / 4 / width;
  for (let i = 0; i < out.length; i += 4) {
    const [b, g, r, a] = [out[i], out[i + 1], out[i + 2], out[i + 3]];
    const max = Math.max(r, g, b);
    const d = max - Math.min(r, g, b);
    if (!d || max !== r) continue;
    const hue = (60 * (g - b)) / d; // around red: -60 to 60 (the brass is 30 and up)
    const w = Math.min(1, Math.max(0, (28 - hue) / 10));
    if (!w) continue;
    const h = (top + (bottom - top) * (Math.floor(i / 4 / width) / height)) / 60;
    const v = Math.min(a, max * bright); // colours are premultiplied: never above the alpha
    const s = (d / max) * sat;
    const ch = (n) => { const k = (n + h) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
    out[i] = b + (ch(1) - b) * w;
    out[i + 1] = g + (ch(3) - g) * w;
    out[i + 2] = r + (ch(5) - r) * w;
  }
  return out;
}

module.exports = { ICON_TINTS, tintBitmap };
