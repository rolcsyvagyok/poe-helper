// One painting per theme: SCENES[theme](ctx, W, H). The subject sits right of the middle, the left stays dark for the title.
const glow = (ctx, x, y, r, c, a) => { const g = ctx.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, rgba(c, a)); g.addColorStop(0.35, rgba(c, a * 0.35)); g.addColorStop(1, rgba(c, 0)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); };
const poly = (ctx, pts, fill) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); };
const starField = (ctx, r, W, h, count, c) => { for (let i = 0; i < count; i++) { const s = 0.5 + r() * r() * 1.8; ctx.fillStyle = rgba(c, 0.25 + r() * 0.7); ctx.beginPath(); ctx.arc(r() * W, r() * h, s, 0, 7); ctx.fill(); } };
const figure = (ctx, x, y, s, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y - 34 * s, 4.5 * s, 5.5 * s, 0, 0, 7); ctx.fill(); poly(ctx, [[x - 8 * s, y], [x - 4 * s, y - 30 * s], [x + 5 * s, y - 30 * s], [x + 10 * s, y]], c); ctx.strokeStyle = c; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(x + 12 * s, y - 40 * s); ctx.lineTo(x + 14 * s, y + 2 * s); ctx.stroke(); };
const fir = (ctx, r, x, y, h, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, y - h); const k = 9; for (let i = 1; i <= k; i++) { const w = h * 0.21 * i / k * (0.8 + r() * 0.4), yy = y - h + h * 0.95 * i / k; ctx.lineTo(x + w, yy); ctx.lineTo(x + w * 0.45, yy - h * 0.02); } for (let i = k; i >= 1; i--) { const w = h * 0.21 * i / k * (0.8 + r() * 0.4), yy = y - h + h * 0.95 * i / k; ctx.lineTo(x - w * 0.45, yy - h * 0.02); ctx.lineTo(x - w, yy); } ctx.fill(); ctx.fillRect(x - h * 0.015, y - h * 0.08, h * 0.03, h * 0.12); };
// what is above y0, upside down in the water below it, darker and rippled
function mirror(ctx, r, W, H, y0, dark, tint) {
  const src = document.createElement('canvas'); src.width = W; src.height = y0; src.getContext('2d').drawImage(ctx.canvas, 0, 0, W, y0, 0, 0, W, y0);
  for (let y = y0; y < H; y += 2) { const t = (y - y0) / (H - y0); ctx.drawImage(src, 0, Math.max(0, y0 - 2 - (y - y0) * 1.5), W, 2, Math.sin(y * 0.5) * t * 5 + (r() - 0.5) * 5 * t, y, W, 2); }
  wash(ctx, W, y0, H, tint, dark * 0.6, dark);
  for (let i = 0; i < 500; i++) { const y = y0 + r() * r() * (H - y0); ctx.fillStyle = `rgba(255,255,255,${r() * 0.05})`; ctx.fillRect(r() * W, y, 10 + r() * 50, 1); }
}
const paintOver = (ctx, W, H, N, a, vig, seed) => { texture(ctx, W, H, N, a, 0.011); texture(ctx, W, H, makeNoise(seed), a * 0.5, 0.065); finish(ctx, W, H, seed, 12, vig); };

const SCENES = {
  // a keep on a rock in a still lake, under a full moon
  midnight(ctx, W, H) {
    const N = makeNoise(41), r = rng(42), mx = W * 0.8, my = H * 0.24, water = Math.round(H * 0.72);
    skyPixels(ctx, W, H, [[0, [7, 10, 20]], [0.4, [22, 34, 62]], [0.72, [74, 98, 140]], [1, [20, 28, 46]]], (x, y, b) => {
      const c = Math.max(0, N.fbm(x * 0.002, y * 0.008, 6) + 0.08), lit = Math.max(0, 0.34 - Math.hypot(x - mx, (y - my) * 1.2) / W) * (0.5 + c * 1.6);
      return [b[0] * (1 - c * 0.5) + lit * 190, b[1] * (1 - c * 0.45) + lit * 215, b[2] * (1 - c * 0.35) + lit * 250];
    });
    starField(ctx, r, W * 0.7, H * 0.45, 170, [220, 232, 255]);
    glow(ctx, mx, my, 250, [190, 212, 255], 0.75);
    ctx.fillStyle = 'rgb(232,240,255)'; ctx.beginPath(); ctx.arc(mx, my, 62, 0, 7); ctx.fill();
    for (const [x, y, s] of [[-20, -18, 13], [16, 12, 18], [-12, 24, 8], [26, -24, 7], [-36, 8, 6]]) { ctx.fillStyle = 'rgba(150,172,212,0.45)'; ctx.beginPath(); ctx.arc(mx + x, my + y, s, 0, 7); ctx.fill(); }
    ridge(ctx, W, H, N, { y0: H * 0.55, amp: 190, freq: 0.0035, seed: 3, color: 'rgba(52,70,106,0.85)', blur: 2 });
    ridge(ctx, W, H, N, { y0: H * 0.63, amp: 130, freq: 0.005, seed: 8, color: 'rgb(30,42,66)', blur: 1 });
    fog(ctx, W, H, N, { y: water - 14, h: 80, color: [140, 168, 212], alpha: 0.6, seed: 5 });
    const kx = W * 0.63, ky = H * 0.6, c = 'rgb(10,14,24)';
    poly(ctx, [[kx - 190, water], [kx - 165, water - 26], [kx - 125, water - 38], [kx - 105, water - 72], [kx - 70, ky - 4], [kx + 90, ky - 6], [kx + 118, water - 60], [kx + 160, water - 44], [kx + 178, water - 18], [kx + 214, water]], c);
    const tower = (x, y, w, h, roof) => { ctx.fillStyle = c; ctx.fillRect(x - w / 2, y - h, w, h + 4); ctx.fillRect(x - w / 2 - 4, y - h, w + 8, 9); if (roof) poly(ctx, [[x - w / 2 - 6, y - h], [x, y - h - roof], [x + w / 2 + 6, y - h]], c); else for (let i = 0; i < 4; i++) ctx.fillRect(x - w / 2 - 4 + i * (w + 8) / 3.5, y - h - 7, (w + 8) / 7, 8); ctx.fillStyle = 'rgba(170,200,255,0.3)'; ctx.fillRect(x + w / 2 - 2, y - h + 9, 2, h - 9); };
    tower(kx - 48, ky, 34, 88, 46); tower(kx + 62, ky, 40, 104, 0); tower(kx + 4, ky, 48, 176, 78); ctx.fillStyle = c; ctx.fillRect(kx - 60, ky - 52, 130, 56);
    for (const [x, y, s] of [[2, -140, 1.2], [4, -92, 1], [-49, -62, 0.8], [62, -74, 0.9], [-18, -26, 0.8], [32, -26, 0.8]]) { glow(ctx, kx + x, ky + y, 34 * s, [255, 196, 110], 0.7); ctx.fillStyle = 'rgb(255,222,150)'; ctx.fillRect(kx + x - 3 * s, ky + y - 7 * s, 6 * s, 14 * s); }
    mirror(ctx, r, W, H, water, 0.5, [8, 12, 24]);
    for (let i = 0; i < 260; i++) { const t = r(); ctx.fillStyle = `rgba(214,228,255,${0.3 * (1 - t)})`; ctx.fillRect(mx - 40 * (1 + t) + r() * 70 * (1 + t), water + t * (H - water), 10 + r() * 26, 1.5); }
    ridge(ctx, W, H, N, { y0: H * 0.95, amp: 50, freq: 0.004, seed: 14, color: 'rgb(5,7,13)' });
    for (const [x, h] of [[0.03, 250], [0.075, 180], [0.12, 220], [0.17, 140], [0.955, 300], [0.905, 200], [0.99, 230]]) fir(ctx, r, W * x, H * 0.98, h, 'rgb(5,7,13)');
    paintOver(ctx, W, H, N, 0.2, 0.6, 43);
  },
  // an observatory on a ridge, looking into the Milky Way
  atlas(ctx, W, H) {
    const N = makeNoise(51), r = rng(52);
    skyPixels(ctx, W, H, [[0, [5, 12, 26]], [0.5, [12, 40, 66]], [0.8, [44, 112, 146]], [1, [16, 44, 62]]], (x, y, b) => {
      const d = (y - (H * 0.62 - (x - W * 0.35) * 0.5)) / H, band = Math.exp(-d * d * 22), n = N.fbm(x * 0.004, y * 0.005, 6), dust = Math.exp(-d * d * 190) * Math.max(0, n + 0.35) * 1.1;
      const g = Math.max(0, band * (0.6 + n * 0.9) - dust * 0.6);
      return [b[0] + g * 105, b[1] + g * 140, b[2] + g * 165];
    });
    starField(ctx, r, W, H * 0.75, 700, [215, 238, 255]);
    for (let i = 0; i < 900; i++) { const x = r() * W, y = H * 0.62 - (x - W * 0.35) * 0.5 + (r() + r() + r() - 1.5) * H * 0.22; ctx.fillStyle = `rgba(225,242,255,${0.15 + r() * 0.5})`; ctx.fillRect(x, y, 1.3, 1.3); }
    for (const [x, y, s] of [[0.5, 0.2, 1.1], [0.9, 0.14, 1.4], [0.33, 0.36, 0.8]]) { glow(ctx, W * x, H * y, 46 * s, [170, 225, 255], 0.8); ctx.fillStyle = 'rgba(240,250,255,0.9)'; ctx.fillRect(W * x - 22 * s, H * y - 0.6, 44 * s, 1.2); ctx.fillRect(W * x - 0.6, H * y - 22 * s, 1.2, 44 * s); }
    ridge(ctx, W, H, N, { y0: H * 0.74, amp: 160, freq: 0.004, seed: 6, color: 'rgba(30,78,106,0.9)', blur: 2 });
    fog(ctx, W, H, N, { y: H * 0.8, h: 110, color: [110, 180, 210], alpha: 0.5, seed: 3 });
    ctx.beginPath(); ctx.moveTo(W * 0.28, H); for (let x = W * 0.28; x <= W; x += 3) { const t = (x - W * 0.28) / (W * 0.72); ctx.lineTo(x, H - Math.sin(Math.min(1, t * 1.55) * Math.PI / 2) * H * 0.26 + N.fbm(x * 0.012, 3, 5) * 26); } ctx.lineTo(W, H); ctx.fillStyle = 'rgb(7,18,29)'; ctx.fill();
    const ox = W * 0.7, oy = H * 0.76, c = 'rgb(12,28,42)', lit = 'rgba(155,214,247,0.55)';
    ctx.fillStyle = c; ctx.fillRect(ox - 78, oy - 66, 156, 90); ctx.fillRect(ox - 88, oy - 74, 176, 12); ctx.beginPath(); ctx.arc(ox, oy - 72, 76, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = lit; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ox, oy - 72, 76, Math.PI * 1.02, Math.PI * 1.98); ctx.stroke();
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(155,214,247,0.2)'; for (const k of [0.35, 0.7]) { ctx.beginPath(); ctx.ellipse(ox, oy - 72, 76 * k, 76, 0, Math.PI, 0); ctx.stroke(); }
    ctx.save(); ctx.translate(ox + 8, oy - 96); ctx.rotate(-0.62); const beam = ctx.createLinearGradient(40, 0, 620, 0); beam.addColorStop(0, 'rgba(155,224,255,0.34)'); beam.addColorStop(1, 'rgba(155,224,255,0)'); poly(ctx, [[60, -9], [620, -74], [620, 74], [60, 9]], beam);
    poly(ctx, [[-10, -11], [102, -16], [102, 16], [-10, 11]], 'rgb(26,52,72)'); ctx.fillStyle = lit; ctx.fillRect(98, -18, 7, 36); ctx.fillRect(-10, -11, 108, 2); ctx.fillStyle = 'rgba(190,235,255,0.95)'; ctx.fillRect(105, -14, 2, 28); ctx.restore();
    for (const x of [-50, -16, 18, 52]) { glow(ctx, ox + x, oy - 34, 32, [255, 206, 130], 0.55); ctx.fillStyle = 'rgb(255,226,168)'; ctx.fillRect(ox + x - 5, oy - 46, 10, 22); }
    ctx.fillStyle = c; ctx.fillRect(ox + 112, oy - 30, 46, 54); poly(ctx, [[ox + 104, oy - 30], [ox + 135, oy - 56], [ox + 166, oy - 30]], c);
    figure(ctx, W * 0.53, H * 0.79, 1.1, 'rgb(5,13,21)');
    paintOver(ctx, W, H, N, 0.16, 0.6, 53);
  },
  // a cabin in the woods at night, smoke from the chimney and a campfire outside
  hideout(ctx, W, H) {
    const N = makeNoise(61), r = rng(62);
    skyPixels(ctx, W, H, [[0, [24, 15, 12]], [0.45, [78, 44, 24]], [0.75, [186, 108, 46]], [1, [40, 24, 12]]], (x, y, b) => { const n = Math.max(0, N.fbm(x * 0.002, y * 0.007, 6) + 0.1); return [b[0] * (1 - n * 0.75), b[1] * (1 - n * 0.8), b[2] * (1 - n * 0.8)]; });
    starField(ctx, r, W, H * 0.3, 80, [255, 226, 180]);
    ridge(ctx, W, H, N, { y0: H * 0.6, amp: 140, freq: 0.003, seed: 4, color: 'rgba(96,56,30,0.8)', blur: 2 });
    for (let i = 0; i < 70; i++) fir(ctx, r, r() * W, H * 0.8, 120 + r() * 120, 'rgb(52,31,18)');
    fog(ctx, W, H, N, { y: H * 0.74, h: 100, color: [214, 140, 72], alpha: 0.45, seed: 9 });
    for (let i = 0; i < 34; i++) { const x = r() * W; if (x > W * 0.5 && x < W * 0.83) continue; fir(ctx, r, x, H * 0.87, 200 + r() * 150, 'rgb(27,16,10)'); }
    const cx = W * 0.67, gy = H * 0.84;
    ridge(ctx, W, H, N, { y0: gy, amp: 22, freq: 0.004, seed: 11, color: 'rgb(38,23,12)', oct: 3 });
    for (let i = 0; i < 26; i++) { const t = i / 26; ctx.save(); ctx.filter = 'blur(9px)'; ctx.fillStyle = `rgba(220,186,150,${0.16 * (1 - t)})`; ctx.beginPath(); ctx.arc(cx + 78 + Math.sin(t * 5) * 22 + t * 90, gy - 232 - t * 230, 12 + t * 46, 0, 7); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = 'rgb(40,25,15)'; ctx.fillRect(cx + 62, gy - 226, 32, 100);
    ctx.fillStyle = 'rgb(56,34,18)'; ctx.fillRect(cx - 130, gy - 100, 260, 112); for (let y = gy - 100; y < gy + 10; y += 14) { ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(cx - 130, y, 260, 3); ctx.fillStyle = 'rgba(255,186,100,0.12)'; ctx.fillRect(cx - 130, y + 3, 260, 2); }
    poly(ctx, [[cx - 164, gy - 92], [cx - 104, gy - 196], [cx + 104, gy - 196], [cx + 164, gy - 92]], 'rgb(30,18,11)'); for (let i = 1; i < 6; i++) { ctx.fillStyle = 'rgba(255,186,100,0.09)'; ctx.fillRect(cx - 104 - i * 10, gy - 196 + i * 17.3, 208 + i * 20, 2); }
    for (const [x, w, h] of [[-92, 44, 40], [48, 44, 40]]) { glow(ctx, cx + x + w / 2, gy - 48, 130, [255, 172, 70], 0.65); ctx.fillStyle = 'rgb(255,212,124)'; ctx.fillRect(cx + x, gy - 68, w, h); ctx.fillStyle = 'rgb(44,26,14)'; ctx.fillRect(cx + x + w / 2 - 2, gy - 68, 4, h); ctx.fillRect(cx + x, gy - 50, w, 4); }
    ctx.fillStyle = 'rgb(24,14,8)'; ctx.fillRect(cx - 24, gy - 74, 46, 86); ctx.fillStyle = 'rgba(255,196,100,0.9)'; ctx.fillRect(cx - 24, gy - 74, 4, 86);
    glow(ctx, cx + 30, gy - 86, 60, [255, 190, 90], 0.8); ctx.fillStyle = 'rgb(255,226,150)'; ctx.fillRect(cx + 27, gy - 90, 7, 11);
    const fx = W * 0.47, fy = H * 0.885; glow(ctx, fx, fy - 18, 250, [255, 138, 46], 0.75);
    for (const [w, h, c] of [[21, 66, 'rgba(232,104,24,0.95)'], [14, 46, 'rgba(255,170,60,0.95)'], [7, 26, 'rgba(255,236,170,1)']]) { ctx.beginPath(); ctx.moveTo(fx - w, fy); ctx.quadraticCurveTo(fx - w * 1.2, fy - h * 0.5, fx - w * 0.1, fy - h); ctx.quadraticCurveTo(fx + w * 0.3, fy - h * 0.6, fx + w * 0.7, fy - h * 0.7); ctx.quadraticCurveTo(fx + w * 1.3, fy - h * 0.3, fx + w, fy); ctx.fillStyle = c; ctx.fill(); }
    ctx.strokeStyle = 'rgb(20,12,7)'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(fx - 32, fy + 4); ctx.lineTo(fx + 30, fy - 5); ctx.moveTo(fx + 32, fy + 4); ctx.lineTo(fx - 30, fy - 5); ctx.stroke();
    for (let i = 0; i < 60; i++) { const t = r(); ctx.fillStyle = `rgba(255,190,90,${0.9 * (1 - t)})`; ctx.fillRect(fx + (r() - 0.4) * 130 * t, fy - 50 - t * 260, 2, 2); }
    figure(ctx, fx - 70, fy + 4, 1.5, 'rgb(18,11,7)');
    ridge(ctx, W, H, N, { y0: H * 0.95, amp: 24, freq: 0.005, seed: 17, color: 'rgb(16,10,6)', oct: 4 });
    for (const [x, h] of [[0.02, 420], [0.09, 330], [0.965, 450], [0.9, 300]]) fir(ctx, r, W * x, H, h, 'rgb(13,8,5)');
    paintOver(ctx, W, H, N, 0.22, 0.6, 63);
  },
  // a valley of corrupted blood crystals
  vaal(ctx, W, H) {
    const N = makeNoise(71), r = rng(72), hx = W * 0.69, hy = H * 0.86;
    skyPixels(ctx, W, H, [[0, [18, 5, 8]], [0.45, [74, 14, 18]], [0.78, [176, 46, 34]], [1, [40, 8, 10]]], (x, y, b) => { const n = Math.max(0, N.fbm(x * 0.0024, y * 0.008, 6) + 0.12), l = Math.max(0, 0.3 - Math.hypot(x - hx, y - H * 0.6) / W) * 2.2; return [b[0] * (1 - n * 0.75) + l * 110, b[1] * (1 - n * 0.8) + l * 28, b[2] * (1 - n * 0.8) + l * 20]; });
    ridge(ctx, W, H, N, { y0: H * 0.64, amp: 230, freq: 0.004, seed: 3, color: 'rgba(92,22,24,0.85)', blur: 2 });
    ridge(ctx, W, H, N, { y0: H * 0.76, amp: 170, freq: 0.006, seed: 9, color: 'rgb(50,11,14)', blur: 1 });
    fog(ctx, W, H, N, { y: H * 0.78, h: 110, color: [214, 64, 44], alpha: 0.5, seed: 2 });
    const shard = (x, y, w, h, lean, hot) => {
      const tx = x + lean, ty = y - h, k = h * 0.78, sx = x + lean * 0.78, f = (a, b) => { const g = ctx.createLinearGradient(0, ty, 0, y); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
      poly(ctx, [[x - w / 2, y], [sx - w * 0.42, y - k], [tx, ty], [sx - w * 0.05, y - k * 0.92], [x - w * 0.05, y]], f(hot ? 'rgb(255,150,112)' : 'rgb(196,52,44)', hot ? 'rgb(170,26,30)' : 'rgb(72,12,16)'));
      poly(ctx, [[x - w * 0.05, y], [sx - w * 0.05, y - k * 0.92], [tx, ty], [sx + w * 0.4, y - k * 0.86], [x + w / 2, y]], f(hot ? 'rgb(196,44,40)' : 'rgb(116,22,24)', 'rgb(38,6,10)'));
      ctx.strokeStyle = hot ? 'rgba(255,214,184,0.8)' : 'rgba(255,130,100,0.35)'; ctx.lineWidth = hot ? 2 : 1; ctx.beginPath(); ctx.moveTo(x - w * 0.05, y); ctx.lineTo(sx - w * 0.05, y - k * 0.92); ctx.lineTo(tx, ty); ctx.stroke();
    };
    for (let i = 0; i < 46; i++) { const x = r() * W, d = Math.abs(x - hx) / W; const h = 34 + r() * 120 * (1 - d); shard(x, H * 0.84 + r() * 14, 12 + r() * 20, h, ((x - hx) / W * 0.5 + (r() - 0.5) * 0.3) * h, false); }
    glow(ctx, hx, hy - 190, 420, [255, 78, 48], 0.6);
    for (const [x, w, h, l] of [[-118, 60, 210, -80], [124, 64, 236, 92], [-66, 70, 320, -44], [72, 70, 300, 40]]) shard(hx + x, hy, w, h, l, false);
    shard(hx, hy + 6, 108, 430, 8, true); shard(hx - 40, hy + 8, 44, 150, -28, true); shard(hx + 50, hy + 8, 40, 128, 26, true);
    ridge(ctx, W, H, N, { y0: H * 0.87, amp: 40, freq: 0.006, seed: 21, color: 'rgb(30,7,10)' });
    ctx.lineCap = 'round'; for (let i = 0; i < 9; i++) { let x = hx + (r() - 0.5) * 60, y = H * 0.885; const dx = (r() - 0.5) * 60; ctx.beginPath(); ctx.moveTo(x, y); for (let k = 0; k < 7; k++) { x += dx + (r() - 0.5) * 26; y += 3 + r() * 11; ctx.lineTo(x, y); } ctx.strokeStyle = 'rgba(255,70,40,0.25)'; ctx.lineWidth = 7; ctx.stroke(); ctx.strokeStyle = 'rgba(255,170,120,0.85)'; ctx.lineWidth = 1.6; ctx.stroke(); }
    figure(ctx, W * 0.5, H * 0.885, 1.3, 'rgb(12,3,5)');
    for (let i = 0; i < 240; i++) { const x = hx + (r() - 0.5) * W * 0.6, y = r() * H * 0.9; ctx.fillStyle = `rgba(255,${120 + r() * 90},90,${r() * 0.7})`; ctx.fillRect(x, y, 1.5 + r() * 1.5, 1.5 + r() * 1.5); }
    for (const [x, w, h, l] of [[0.04, 80, 230, -30], [0.1, 60, 140, 20], [0.97, 90, 280, 40], [0.92, 54, 150, -14]]) poly(ctx, [[W * x - w / 2, H], [W * x + l * 0.7 - w * 0.4, H - h * 0.78], [W * x + l, H - h], [W * x + l * 0.7 + w * 0.4, H - h * 0.8], [W * x + w / 2, H]], 'rgb(16,4,6)');
    paintOver(ctx, W, H, N, 0.22, 0.6, 73);
  },
  // the sky torn open over a dead plain, a giant hand reaching up for it
  breach(ctx, W, H) {
    const N = makeNoise(81), r = rng(82), rx = W * 0.72, ry = H * 0.36;
    skyPixels(ctx, W, H, [[0, [22, 8, 38]], [0.45, [74, 24, 108]], [0.8, [196, 62, 152]], [1, [44, 12, 58]]], (x, y, b) => {
      const dx = x - rx, dy = (y - ry) * 1.5, d = Math.hypot(dx, dy) / W, a = Math.atan2(dy, dx) + d * 9, n = N.fbm(Math.cos(a) * 1.8 + d * 6 + 9, Math.sin(a) * 1.8 + d * 6 + 9, 6), l = Math.max(0, 0.36 - d) * 2.3, c = Math.max(0, n + 0.2);
      return [b[0] * (1 - c * 0.7) + l * 180 * (0.5 + c), b[1] * (1 - c * 0.75) + l * 62 * (0.5 + c), b[2] * (1 - c * 0.6) + l * 165 * (0.5 + c)];
    });
    starField(ctx, r, W * 0.55, H * 0.5, 130, [255, 214, 246]);
    glow(ctx, rx, ry, 430, [255, 96, 200], 0.8);
    const pts = []; for (let i = 0; i <= 18; i++) { const t = i / 18; pts.push([rx + 64 * (t - 0.5) + (r() - 0.5) * 46, ry - 225 + t * 450, Math.pow(Math.sin(t * Math.PI), 0.8) * (24 + r() * 26)]); }
    const tear = (k, c) => poly(ctx, [...pts.map(([x, y, w]) => [x - w * k, y]), ...pts.map(([x, y, w]) => [x + w * k, y + 7]).reverse()], c);
    ctx.save(); ctx.filter = 'blur(12px)'; tear(1.9, 'rgba(255,90,200,0.85)'); ctx.restore(); tear(1.15, 'rgb(255,120,212)'); tear(0.85, 'rgb(255,226,246)'); tear(0.5, 'rgb(60,12,84)');
    ctx.strokeStyle = 'rgba(255,170,230,0.6)'; for (let i = 0; i < 16; i++) { const p = pts[2 + Math.floor(r() * 14)], s = r() < 0.5 ? -1 : 1; let x = p[0] + s * p[2], y = p[1]; ctx.lineWidth = 0.8 + r() * 1.6; ctx.beginPath(); ctx.moveTo(x, y); for (let k = 0; k < 5; k++) { x += s * (10 + r() * 24); y += (r() - 0.5) * 34; ctx.lineTo(x, y); } ctx.stroke(); }
    for (let i = 0; i < 40; i++) { const a = r() * 7, d = 90 + r() * 260, x = rx + Math.cos(a) * d, y = ry + Math.sin(a) * d * 0.75, s = 3 + r() * 13; poly(ctx, [[x - s, y + s * 0.3], [x - s * 0.3, y - s * 0.8], [x + s, y - s * 0.4], [x + s * 0.5, y + s * 0.8]], `rgba(38,12,54,${0.6 + r() * 0.4})`); }
    ridge(ctx, W, H, N, { y0: H * 0.74, amp: 170, freq: 0.004, seed: 4, color: 'rgba(116,34,124,0.85)', blur: 2 });
    fog(ctx, W, H, N, { y: H * 0.82, h: 110, color: [255, 120, 206], alpha: 0.5, seed: 6 });
    const c = 'rgb(28,8,42)', limb = (list) => { ctx.strokeStyle = c; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; for (let i = 1; i < list.length; i++) { const [a, b] = [list[i - 1], list[i]]; for (let k = 0; k <= 20; k++) { const t = k / 20; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (a[2] + (b[2] - a[2]) * t) / 2, 0, 7); ctx.fill(); } } };
    const hx = W * 0.565, hy = H * 0.9; // the hand: arm, palm, four fingers and a thumb
    limb([[hx - 26, hy + 50, 92], [hx - 14, hy - 90, 60], [hx + 2, hy - 160, 50], [hx + 8, hy - 196, 74], [hx + 14, hy - 232, 80]]);
    limb([[hx - 18, hy - 246, 24], [hx - 44, hy - 304, 20], [hx - 40, hy - 352, 14], [hx - 24, hy - 384, 5]]);
    limb([[hx + 6, hy - 256, 24], [hx + 2, hy - 328, 20], [hx + 16, hy - 384, 14], [hx + 36, hy - 416, 5]]);
    limb([[hx + 30, hy - 254, 24], [hx + 48, hy - 322, 20], [hx + 70, hy - 366, 14], [hx + 94, hy - 390, 5]]);
    limb([[hx + 48, hy - 240, 22], [hx + 84, hy - 286, 18], [hx + 112, hy - 314, 12], [hx + 136, hy - 322, 5]]);
    limb([[hx + 36, hy - 190, 28], [hx + 84, hy - 212, 22], [hx + 116, hy - 238, 14], [hx + 130, hy - 262, 5]]);
    ctx.strokeStyle = 'rgba(255,140,214,0.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(hx + 18, hy - 90); ctx.lineTo(hx + 28, hy - 158); ctx.lineTo(hx + 46, hy - 178); ctx.stroke();
    ridge(ctx, W, H, N, { y0: H * 0.9, amp: 44, freq: 0.006, seed: 15, color: 'rgb(26,8,38)' });
    figure(ctx, W * 0.43, H * 0.91, 1.2, 'rgb(14,3,22)');
    const tr = rng(5); tree(ctx, tr, W * 0.06, H, 130, -Math.PI / 2 + 0.1, 17, 9, 'rgb(14,4,22)'); tree(ctx, tr, W * 0.95, H, 120, -Math.PI / 2 - 0.15, 16, 9, 'rgb(14,4,22)');
    ridge(ctx, W, H, N, { y0: H * 0.97, amp: 24, freq: 0.006, seed: 19, color: 'rgb(13,4,20)' });
    paintOver(ctx, W, H, N, 0.2, 0.55, 83);
  },
  // a broken stone bridge over a misty gorge, in the rain
  dark(ctx, W, H) {
    const N = makeNoise(91), r = rng(92);
    skyPixels(ctx, W, H, [[0, [38, 44, 54]], [0.5, [92, 104, 122]], [0.8, [146, 158, 174]], [1, [60, 68, 80]]], (x, y, b) => { const n = Math.max(0, N.fbm(x * 0.002, y * 0.006, 6) + 0.15); return b.map((v) => v * (1 - n * 0.7)); });
    ridge(ctx, W, H, N, { y0: H * 0.48, amp: 330, freq: 0.0032, seed: 5, color: 'rgba(98,110,128,0.75)', blur: 3 });
    fog(ctx, W, H, N, { y: H * 0.62, h: 150, color: [176, 188, 204], alpha: 0.6, seed: 2 });
    ridge(ctx, W, H, N, { y0: H * 0.64, amp: 260, freq: 0.0045, seed: 12, color: 'rgba(68,78,94,0.9)', blur: 1.5 });
    for (let i = 0; i < 40; i++) fir(ctx, r, r() * W, H * 0.76 + r() * 30, 50 + r() * 60, 'rgba(56,65,79,0.9)');
    fog(ctx, W, H, N, { y: H * 0.8, h: 140, color: [176, 188, 204], alpha: 0.7, seed: 7 });
    const by = H * 0.56, c = 'rgb(32,37,46)', arch = (x, w) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x - 17, by); ctx.lineTo(x + w + 17, by); ctx.lineTo(x + w + 17, H); ctx.lineTo(x + w - 5, H); ctx.lineTo(x + w - 5, by + 24 + w * 0.5); ctx.arc(x + w / 2, by + 24 + w * 0.5, w / 2 - 5, 0, Math.PI, true); ctx.lineTo(x + 5, H); ctx.lineTo(x - 17, H); ctx.fill(); };
    for (const x of [W * 0.62, W * 0.715, W * 0.81, W * 0.905, W]) arch(x, W * 0.095);
    arch(W * 0.22, W * 0.095); arch(W * 0.125, W * 0.095); arch(W * 0.03, W * 0.095);
    poly(ctx, [[W * 0.62 - 16, by], [W * 0.62 - 52, by + 4], [W * 0.62 - 44, by + 18], [W * 0.62 - 26, by + 30], [W * 0.62 - 16, by + 66]], c); poly(ctx, [[W * 0.315 + 16, by], [W * 0.315 + 60, by + 5], [W * 0.315 + 44, by + 20], [W * 0.315 + 30, by + 28], [W * 0.315 + 16, by + 74]], c);
    for (const [a, b] of [[0.595, 1.02], [0, 0.345]]) { ctx.fillStyle = c; for (let x = W * a; x < W * b; x += 30) ctx.fillRect(x, by - 13, 19, 14); ctx.fillStyle = 'rgba(196,208,226,0.35)'; ctx.fillRect(W * a, by, W * (b - a), 2); }
    ctx.fillStyle = c; ctx.fillRect(W * 0.8, by - 168, 86, 170); for (let i = 0; i < 4; i++) ctx.fillRect(W * 0.8 - 5 + i * 26, by - 184, 17, 18); ctx.fillRect(W * 0.8 - 6, by - 168, 98, 10); ctx.fillStyle = 'rgba(176,188,204,0.75)'; ctx.beginPath(); ctx.arc(W * 0.8 + 43, by - 34, 20, Math.PI, 0); ctx.fill(); ctx.fillRect(W * 0.8 + 23, by - 34, 40, 34);
    glow(ctx, W * 0.8 + 43, by - 112, 90, [255, 206, 130], 0.7); ctx.fillStyle = 'rgb(255,224,160)'; ctx.fillRect(W * 0.8 + 37, by - 124, 12, 24);
    figure(ctx, W * 0.665, by, 1.15, 'rgb(18,21,27)'); glow(ctx, W * 0.665 + 16, by - 44, 60, [255, 206, 130], 0.8); ctx.fillStyle = 'rgb(255,228,170)'; ctx.fillRect(W * 0.665 + 13, by - 49, 6, 9);
    fog(ctx, W, H, N, { y: H * 0.94, h: 190, color: [150, 162, 180], alpha: 0.95, seed: 16 });
    for (const [x, h] of [[0.02, 300], [0.075, 230], [0.97, 260]]) fir(ctx, r, W * x, H * 1.02, h, 'rgb(20,23,30)');
    ctx.strokeStyle = 'rgba(214,224,240,0.14)'; ctx.lineWidth = 1; for (let i = 0; i < 1100; i++) { const x = r() * W * 1.1, y = r() * H, l = 12 + r() * 26; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - l * 0.22, y + l); ctx.stroke(); }
    paintOver(ctx, W, H, N, 0.2, 0.6, 93);
  },
};
