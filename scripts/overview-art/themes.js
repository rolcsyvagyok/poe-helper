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
// plain rune-like marks in a 10 x 16 box, centred on x, y (the same as RUNES in build-looks.js)
const RUNES = ['M2 0V16M2 2L9 7L2 11', 'M5 0V16M0 5L5 0L10 5', 'M2 0V16M2 4L9 0M2 10L9 6', 'M0 0L10 16M10 0L0 16', 'M5 0V16M0 11L5 16L10 11M1 6H9', 'M2 16V0L9 6L2 9L9 16'];
const rune = (ctx, x, y, s, k, c) => { ctx.save(); ctx.translate(x - 5 * s, y); ctx.scale(s, s); ctx.strokeStyle = c; ctx.lineWidth = 1.8; ctx.stroke(new Path2D(RUNES[k])); ctx.restore(); };

const SCENES = {
  // Ritual: a ring of standing stones in a forest clearing, the altar lit, under a full moon
  midnight(ctx, W, H) {
    const N = makeNoise(41), r = rng(42), mx = W * 0.87, my = H * 0.2, cx = W * 0.72, gy = H * 0.77, pale = [160, 196, 255];
    skyPixels(ctx, W, H, [[0, [7, 10, 20]], [0.4, [22, 34, 62]], [0.72, [74, 98, 140]], [1, [20, 28, 46]]], (x, y, b) => {
      const c = Math.max(0, N.fbm(x * 0.002, y * 0.008, 6) + 0.08), lit = Math.max(0, 0.34 - Math.hypot(x - mx, (y - my) * 1.2) / W) * (0.5 + c * 1.6);
      return [b[0] * (1 - c * 0.5) + lit * 150, b[1] * (1 - c * 0.45) + lit * 172, b[2] * (1 - c * 0.35) + lit * 205];
    });
    starField(ctx, r, W * 0.75, H * 0.45, 170, [220, 232, 255]);
    glow(ctx, mx, my, 220, [190, 212, 255], 0.7);
    const M = makeNoise(44); ctx.save(); ctx.beginPath(); ctx.arc(mx, my, 50, 0, 7); ctx.clip(); ctx.fillStyle = 'rgb(226,235,252)'; ctx.fillRect(mx - 50, my - 50, 100, 100); for (let y = -50; y < 50; y += 2) for (let x = -50; x < 50; x += 2) { const v = M.fbm(x * 0.035 + 7, y * 0.035 + 3, 4); if (v > 0) { ctx.fillStyle = `rgba(128,150,192,${Math.min(0.5, v * 1.6)})`; ctx.fillRect(mx + x, my + y, 2, 2); } } ctx.restore();
    ridge(ctx, W, H, N, { y0: H * 0.5, amp: 170, freq: 0.0035, seed: 3, color: 'rgba(52,70,106,0.85)', blur: 2 });
    for (let i = 0; i < 80; i++) fir(ctx, r, r() * W, H * 0.7 + r() * 14, 110 + r() * 110, 'rgb(27,38,60)');
    fog(ctx, W, H, N, { y: H * 0.66, h: 100, color: [132, 162, 212], alpha: 0.6, seed: 5 });
    const ground = ctx.createLinearGradient(0, H * 0.68, 0, H); ground.addColorStop(0, 'rgb(28,39,60)'); ground.addColorStop(1, 'rgb(6,9,16)');
    ridge(ctx, W, H, N, { y0: H * 0.69, amp: 18, freq: 0.006, seed: 8, color: ground });
    // the circle on the ground
    ctx.save(); ctx.translate(cx, gy); ctx.scale(1, 0.22); glow(ctx, 0, 0, 420, pale, 0.75); for (const [k, w, d] of [[300, 7, []], [262, 4, [26, 16]], [120, 5, []]]) { ctx.setLineDash(d); ctx.strokeStyle = 'rgba(110,160,255,0.3)'; ctx.lineWidth = w * 3; ctx.beginPath(); ctx.arc(0, 0, k, 0, 7); ctx.stroke(); ctx.strokeStyle = 'rgba(206,224,255,0.85)'; ctx.lineWidth = w; ctx.stroke(); } ctx.restore();
    const stones = []; for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2 + 0.28, y = Math.sin(a); stones.push([cx + Math.cos(a) * 345, gy + y * 76, (170 + y * 62) * (0.88 + r() * 0.26), y]); }
    stones.sort((a, b) => a[1] - b[1]);
    const draw = ([x, y, h, near]) => {
      const w = h * 0.31, l = (r() - 0.5) * 18, side = x < cx ? 1 : -1, g = ctx.createLinearGradient(x - side * w / 2, 0, x + side * w / 2, 0); g.addColorStop(0, 'rgb(9,13,23)'); g.addColorStop(0.7, 'rgb(20,29,47)'); g.addColorStop(1, 'rgb(72,96,142)');
      poly(ctx, [[x - w * 0.5, y + 5], [x - w * 0.47 + l * 0.6, y - h * 0.6], [x - w * 0.36 + l, y - h * 0.93], [x + w * 0.02 + l, y - h], [x + w * 0.38 + l, y - h * 0.87], [x + w * 0.47 + l * 0.5, y - h * 0.45], [x + w * 0.52, y + 5]], near > 0.15 ? 'rgb(8,11,20)' : g);
      const s = h / 130; glow(ctx, x + l * 0.6, y - h * 0.58, 60 * s, pale, 0.4); for (let k = 0; k < 3; k++) rune(ctx, x + l * 0.7, y - h * 0.78 + k * 25 * s, s, Math.floor(r() * 6), 'rgba(196,218,255,0.95)');
    };
    stones.filter((s) => s[3] <= 0.15).forEach(draw);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.filter = 'blur(10px)'; for (const [w, a] of [[92, 0.22], [40, 0.35]]) { const g = ctx.createLinearGradient(0, gy, 0, 0); g.addColorStop(0, rgba(pale, a)); g.addColorStop(1, rgba(pale, 0)); poly(ctx, [[cx - w * 0.5, gy - 30], [cx - w, 0], [cx + w, 0], [cx + w * 0.5, gy - 30]], g); } ctx.restore();
    poly(ctx, [[cx - 52, gy + 12], [cx - 40, gy - 30], [cx + 40, gy - 30], [cx + 52, gy + 12]], 'rgb(12,17,28)'); ctx.fillStyle = 'rgb(20,28,44)'; ctx.fillRect(cx - 62, gy - 42, 124, 14); ctx.fillStyle = 'rgba(206,224,255,0.8)'; ctx.fillRect(cx - 62, gy - 43, 124, 2);
    glow(ctx, cx, gy - 66, 150, pale, 0.9); for (const [w, h, c] of [[20, 70, 'rgba(120,168,255,0.9)'], [12, 48, 'rgba(206,224,255,0.95)'], [6, 26, 'rgb(255,255,255)']]) { ctx.beginPath(); ctx.moveTo(cx - w, gy - 43); ctx.quadraticCurveTo(cx - w * 1.2, gy - 43 - h * 0.5, cx, gy - 43 - h); ctx.quadraticCurveTo(cx + w * 1.3, gy - 43 - h * 0.4, cx + w, gy - 43); ctx.fillStyle = c; ctx.fill(); }
    stones.filter((s) => s[3] > 0.15).forEach(draw);
    figure(ctx, W * 0.455, H * 0.84, 1.5, 'rgb(5,7,13)');
    for (let i = 0; i < 170; i++) { const t = r(), x = cx + (r() - 0.5) * (80 + t * 560); ctx.fillStyle = `rgba(206,224,255,${(1 - t) * 0.8 * r()})`; ctx.fillRect(x, gy - 40 - t * H * 0.6, 1 + r() * 2, 1 + r() * 2); }
    ridge(ctx, W, H, N, { y0: H * 0.96, amp: 40, freq: 0.004, seed: 14, color: 'rgb(5,7,13)' });
    for (const [x, h] of [[0.03, 290], [0.075, 210], [0.12, 250], [0.17, 160], [0.985, 340], [0.945, 210]]) fir(ctx, r, W * x, H * 0.99, h, 'rgb(5,7,13)');
    paintOver(ctx, W, H, N, 0.2, 0.6, 43);
  },
  // Expedition: a rune stone half out of the ground under a hoist, powder kegs set, tents behind
  hideout(ctx, W, H) {
    const N = makeNoise(61), r = rng(62), cx = W * 0.75, gy = H * 0.84, warm = [255, 168, 72], dark = 'rgb(20,12,7)';
    skyPixels(ctx, W, H, [[0, [24, 15, 12]], [0.45, [78, 44, 24]], [0.75, [186, 108, 46]], [1, [40, 24, 12]]], (x, y, b) => { const n = Math.max(0, N.fbm(x * 0.002, y * 0.007, 6) + 0.1), l = Math.max(0, 0.3 - Math.hypot(x - cx, y - H * 0.6) / W) * 1.6; return [b[0] * (1 - n * 0.75) + l * 90, b[1] * (1 - n * 0.8) + l * 46, b[2] * (1 - n * 0.8) + l * 14]; });
    starField(ctx, r, W, H * 0.3, 80, [255, 226, 180]);
    mesas(ctx, W, H, N, { y0: H * 0.66, amp: 210, freq: 0.004, seed: 4, color: 'rgba(98,58,32,0.85)', blur: 2 });
    fog(ctx, W, H, N, { y: H * 0.66, h: 100, color: [222, 146, 74], alpha: 0.5, seed: 9 });
    ridge(ctx, W, H, N, { y0: H * 0.74, amp: 40, freq: 0.005, seed: 11, color: 'rgb(58,35,19)', oct: 4 });
    const tent = (x, y, w, h) => { glow(ctx, x, y - h * 0.3, w * 0.8, warm, 0.45); poly(ctx, [[x - w / 2, y], [x, y - h], [x + w / 2, y]], 'rgb(46,28,15)'); poly(ctx, [[x - w * 0.13, y], [x, y - h], [x + w * 0.12, y]], 'rgb(236,158,70)'); poly(ctx, [[x - w * 0.02, y], [x, y - h], [x + w * 0.12, y]], 'rgb(150,88,34)'); ctx.strokeStyle = dark; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + 8, y - h - 14); ctx.lineTo(x - 2, y - h + 6); ctx.moveTo(x - 8, y - h - 14); ctx.lineTo(x + 2, y - h + 6); ctx.stroke(); };
    tent(W * 0.5, H * 0.76, 190, 124); tent(W * 0.59, H * 0.745, 130, 84); tent(W * 0.945, H * 0.77, 210, 138);
    const pennant = (x, y, h) => { ctx.strokeStyle = dark; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.stroke(); poly(ctx, [[x, y - h], [x + 46, y - h + 9], [x + 30, y - h + 18], [x + 44, y - h + 29], [x, y - h + 32]], 'rgb(196,104,36)'); };
    pennant(W * 0.645, H * 0.8, 130); pennant(W * 0.875, H * 0.8, 150);
    // spoil and pit
    ridge(ctx, W, H, N, { y0: gy, amp: 34, freq: 0.006, seed: 21, color: 'rgb(34,21,12)', oct: 4 });
    ctx.save(); ctx.translate(cx, gy + 14); ctx.scale(1, 0.2); glow(ctx, 0, 0, 360, warm, 0.8); ctx.fillStyle = 'rgb(13,8,4)'; ctx.beginPath(); ctx.arc(0, 0, 230, 0, 7); ctx.fill(); ctx.restore();
    // the hoist stands behind the stone
    ctx.strokeStyle = dark; ctx.lineCap = 'round'; ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(cx - 225, gy + 16); ctx.lineTo(cx + 6, H * 0.1); ctx.lineTo(cx + 240, gy + 16); ctx.stroke(); ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(cx - 132, gy - 196); ctx.lineTo(cx + 146, gy - 196); ctx.stroke(); ctx.strokeStyle = 'rgba(255,186,100,0.4)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - 218, gy + 10); ctx.lineTo(cx + 2, H * 0.12); ctx.stroke();
    ctx.strokeStyle = 'rgb(150,108,56)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx + 6, H * 0.12); ctx.lineTo(cx + 22, H * 0.27); ctx.stroke();
    glow(ctx, cx + 10, gy - 190, 330, warm, 0.55);
    ctx.save(); ctx.translate(cx, gy + 22); ctx.rotate(0.09); const sg = ctx.createLinearGradient(-75, 0, 75, 0); sg.addColorStop(0, 'rgb(112,74,42)'); sg.addColorStop(0.4, 'rgb(66,42,24)'); sg.addColorStop(1, 'rgb(30,18,10)');
    poly(ctx, [[-76, 8], [-72, -240], [-56, -366], [2, -408], [58, -352], [70, -190], [78, 8]], sg); ctx.strokeStyle = 'rgba(255,200,120,0.5)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-76, 0); ctx.lineTo(-72, -240); ctx.lineTo(-56, -366); ctx.lineTo(2, -408); ctx.stroke();
    ctx.strokeStyle = 'rgb(140,100,52)'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-68, -290); ctx.lineTo(64, -276); ctx.moveTo(-66, -302); ctx.lineTo(63, -288); ctx.stroke();
    for (const [x, y, k] of [[0, -352, 1], [-32, -240, 0], [28, -236, 5], [-32, -170, 3], [30, -166, 2], [-30, -100, 4], [30, -96, 0]]) { glow(ctx, x, y + 12, 46, [255, 186, 80], 0.55); rune(ctx, x, y, 2.3, k, 'rgb(255,222,150)'); } ctx.restore();
    ridge(ctx, W, H, N, { y0: H * 0.93, amp: 34, freq: 0.009, seed: 25, color: 'rgb(24,14,8)', oct: 4 });
    const keg = (x, y, s) => { ctx.fillStyle = 'rgb(84,46,18)'; ctx.beginPath(); ctx.moveTo(x - s * 0.5, y); ctx.quadraticCurveTo(x - s * 0.68, y - s * 0.65, x - s * 0.5, y - s * 1.3); ctx.lineTo(x + s * 0.5, y - s * 1.3); ctx.quadraticCurveTo(x + s * 0.68, y - s * 0.65, x + s * 0.5, y); ctx.fill(); ctx.fillStyle = 'rgb(190,136,62)'; ctx.fillRect(x - s * 0.57, y - s * 1.08, s * 1.14, 4); ctx.fillRect(x - s * 0.57, y - s * 0.28, s * 1.14, 4); ctx.strokeStyle = 'rgb(255,193,99)'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - s * 0.2, y - s * 0.85); ctx.lineTo(x + s * 0.2, y - s * 0.45); ctx.moveTo(x + s * 0.2, y - s * 0.85); ctx.lineTo(x - s * 0.2, y - s * 0.45); ctx.stroke(); ctx.strokeStyle = 'rgb(200,180,140)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x, y - s * 1.3); ctx.quadraticCurveTo(x + 2, y - s * 1.7, x + s * 0.4, y - s * 1.75); ctx.stroke(); const fx = x + s * 0.4, fy = y - s * 1.75; glow(ctx, fx, fy, 60, [255, 176, 70], 0.95); for (let i = 0; i < 16; i++) { const a = r() * 7, d = r() * 24; ctx.fillStyle = 'rgba(255,232,170,0.9)'; ctx.fillRect(fx + Math.cos(a) * d, fy + Math.sin(a) * d, 2, 2); } };
    keg(cx - 178, H * 0.925, 50); keg(cx - 236, H * 0.94, 44); keg(cx + 196, H * 0.925, 52); keg(cx + 262, H * 0.945, 44);
    figure(ctx, W * 0.56, H * 0.9, 1.7, 'rgb(14,8,5)'); glow(ctx, W * 0.56 + 24, H * 0.9 - 62, 90, warm, 0.75); ctx.fillStyle = 'rgb(255,228,160)'; ctx.fillRect(W * 0.56 + 20, H * 0.9 - 68, 8, 12);
    for (let i = 0; i < 130; i++) { const t = r(); ctx.fillStyle = `rgba(255,196,100,${0.8 * (1 - t) * r()})`; ctx.fillRect(cx + (r() - 0.5) * 700, gy - t * H * 0.75, 2, 2); }
    ridge(ctx, W, H, N, { y0: H * 0.985, amp: 24, freq: 0.005, seed: 17, color: 'rgb(13,8,5)', oct: 4 });
    paintOver(ctx, W, H, N, 0.22, 0.6, 63);
  },
  // Incursion: a valley of corrupted blood crystals (the window's background has the pyramids)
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
  // Abyss: down in the dark, a horned skull the size of a hill looks at someone with a torch (the window's background is the chasm above)
  abyss(ctx, W, H) {
    const N = makeNoise(101), r = rng(102), cx = W * 0.8, cy = H * 0.47, s = 1.15, jade = [72, 240, 178];
    skyPixels(ctx, W, H, [[0, [3, 9, 11]], [0.4, [10, 38, 38]], [0.7, [22, 78, 68]], [1, [4, 14, 13]]], (x, y, b) => { const n = Math.max(0, N.fbm(x * 0.003, y * 0.004, 6) + 0.2), l = Math.max(0, 0.36 - Math.hypot(x - cx, y - cy) / W) * 1.9; return [b[0] * (1 - n * 0.8) + l * 34, b[1] * (1 - n * 0.75) + l * 140, b[2] * (1 - n * 0.75) + l * 104]; });
    glow(ctx, cx, cy, 520, jade, 0.5);
    // horns: long, ringed, bending out and up
    const horn = (x0, y0, bx, by, x1, y1, w, side) => { const L = [], Q = [], mid = []; for (let i = 0; i <= 40; i++) { const t = i / 40, u = 1 - t, x = u * u * x0 + 2 * u * t * bx + t * t * x1, y = u * u * y0 + 2 * u * t * by + t * t * y1, dx = 2 * u * (bx - x0) + 2 * t * (x1 - bx), dy = 2 * u * (by - y0) + 2 * t * (y1 - by), l = Math.hypot(dx, dy) || 1, k = w / 2 * Math.pow(1 - t, 0.8) * (i % 4 < 2 ? 1.07 : 0.95) + 0.8; L.push([cx + side * (x - dy / l * k) * s, cy + (y + dx / l * k) * s]); Q.push([cx + side * (x + dy / l * k) * s, cy + (y - dx / l * k) * s]); mid.push([x, y]); }
      const g = ctx.createLinearGradient(cx + side * x0 * s, cy + y0 * s, cx + side * x1 * s, cy + y1 * s); g.addColorStop(0, 'rgb(60,78,66)'); g.addColorStop(0.5, 'rgb(128,142,114)'); g.addColorStop(1, 'rgb(222,226,196)'); poly(ctx, [...L, ...Q.reverse()], g);
      ctx.strokeStyle = 'rgba(8,24,20,0.45)'; ctx.lineWidth = 2.5; const B = [...Q].reverse(); for (let i = 3; i < 36; i += 3) { ctx.beginPath(); ctx.moveTo(...L[i]); ctx.lineTo(...B[i]); ctx.stroke(); } };
    for (const k of [-1, 1]) { horn(60, -118, 130, -260, 92, -330, 34, k); horn(96, -92, 250, -190, 226, -330, 52, k); horn(112, -40, 300, -60, 356, -196, 42, k); }
    const both = (half) => [...half.map(([x, y]) => [cx + x * s, cy + y * s]), ...[...half].reverse().map(([x, y]) => [cx - x * s, cy + y * s])];
    const bone = ctx.createLinearGradient(0, cy - 160 * s, 0, cy + 220 * s); bone.addColorStop(0, 'rgb(226,228,198)'); bone.addColorStop(0.45, 'rgb(164,174,144)'); bone.addColorStop(1, 'rgb(56,78,66)');
    // jaw, the light in the throat, then the skull over it
    poly(ctx, both([[0, 236], [34, 230], [74, 196], [98, 120], [112, 46], [60, 60], [52, 168], [0, 184]]), 'rgb(84,104,86)');
    poly(ctx, both([[0, 188], [50, 172], [64, 60], [0, 60]]), 'rgb(8,40,33)'); glow(ctx, cx, cy + 140 * s, 110, jade, 0.95);
    poly(ctx, both([[0, -156], [52, -152], [96, -124], [122, -74], [120, -22], [136, 18], [128, 48], [92, 74], [68, 92], [60, 132], [0, 140]]), bone);
    // shade the sides and the brow
    ctx.save(); ctx.beginPath(); both([[0, -156], [52, -152], [96, -124], [122, -74], [120, -22], [136, 18], [128, 48], [92, 74], [68, 92], [60, 132], [0, 140]]).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.clip(); ctx.filter = 'blur(12px)';
    for (const k of [-1, 1]) { poly(ctx, [[cx + k * 150 * s, cy - 160 * s], [cx + k * 92 * s, cy - 110 * s], [cx + k * 108 * s, cy - 20 * s], [cx + k * 84 * s, cy + 80 * s], [cx + k * 150 * s, cy + 110 * s]], 'rgba(14,44,38,0.75)'); poly(ctx, [[cx + k * 8 * s, cy - 34 * s], [cx + k * 50 * s, cy - 62 * s], [cx + k * 112 * s, cy - 48 * s], [cx + k * 106 * s, cy + 40 * s], [cx + k * 26 * s, cy + 40 * s]], 'rgba(14,40,34,0.6)'); } ctx.restore();
    const M = makeNoise(108); ctx.strokeStyle = 'rgba(16,42,36,0.75)'; for (const [x, y, dx, dy] of [[-20, -154, 3, 11], [46, -150, -3, 10], [-84, -120, 6, 8], [80, 56, -6, 5]]) { let px = x, py = y; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(cx + px * s, cy + py * s); for (let i = 0; i < 8; i++) { px += dx + M.n2(i * 1.7, x) * 14; py += dy + M.n2(x, i * 1.3) * 4; ctx.lineTo(cx + px * s, cy + py * s); } ctx.stroke(); }
    for (const k of [-1, 1]) {
      const eye = [[16, 2], [34, -26], [78, -38], [104, -22], [98, 12], [70, 32], [34, 28]].map(([x, y]) => [cx + k * x * s, cy + y * s]);
      poly(ctx, eye, 'rgb(3,14,12)'); ctx.save(); ctx.beginPath(); eye.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.clip(); glow(ctx, cx + k * 60 * s, cy + 2 * s, 74, jade, 1); ctx.restore();
      glow(ctx, cx + k * 60 * s, cy + 2 * s, 34, [225, 255, 242], 1); ctx.fillStyle = 'rgb(246,255,250)'; ctx.beginPath(); ctx.ellipse(cx + k * 60 * s, cy + 2 * s, 11, 8, 0, 0, 7); ctx.fill();
      poly(ctx, [[3, 46], [17, 76], [13, 84], [3, 76]].map(([x, y]) => [cx + k * x * s, cy + y * s]), 'rgb(5,20,17)');
    }
    for (let i = -4; i <= 4; i++) { const x = cx + i * 13.2 * s, long = Math.abs(i) === 3 ? 34 : 18; poly(ctx, [[x - 6.5 * s, cy + 116 * s], [x + 6.5 * s, cy + 116 * s], [x + 4 * s, cy + (126 + long * 0.5) * s], [x, cy + (128 + long) * s], [x - 4 * s, cy + (126 + long * 0.5) * s]], 'rgb(214,218,188)'); const y0 = cy + (184 - i * i * 0.9) * s; poly(ctx, [[x - 6 * s, y0 + 6], [x, y0 - 22 * s], [x + 6 * s, y0 + 6]], 'rgb(158,168,140)'); }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; glow(ctx, cx, cy + 20, 330, jade, 0.22); ctx.restore();
    // the cave: teeth of rock above, a ledge below
    for (let i = 0; i < 34; i++) { const x = i / 33 * W + (r() - 0.5) * 40, far = Math.abs(x - cx) / W, h = 30 + r() * 110 * (0.35 + far * 1.4), w = 22 + r() * 34; poly(ctx, [[x - w, -2], [x - w * 0.3, h * 0.55], [x, h], [x + w * 0.35, h * 0.5], [x + w, -2]], 'rgb(3,11,11)'); }
    fog(ctx, W, H, N, { y: H * 0.8, h: 130, color: [54, 190, 146], alpha: 0.7, seed: 5 });
    ridge(ctx, W, H, N, { y0: H * 0.86, amp: 60, freq: 0.007, seed: 8, color: 'rgb(7,24,21)', oct: 4 });
    // the one with the torch: the only warm light down here
    const fx = W * 0.6, fy = H * 0.855; poly(ctx, [[W * 0.43, H], [W * 0.47, fy + 24], [W * 0.53, fy + 4], [W * 0.625, fy], [W * 0.645, fy + 30], [W * 0.66, H]], 'rgb(4,14,12)');
    glow(ctx, fx + 22, fy - 78, 190, [255, 158, 66], 0.85); figure(ctx, fx, fy + 3, 1.7, 'rgb(4,9,8)'); poly(ctx, [[fx + 14, fy - 66], [fx + 13, fy - 80], [fx + 22, fy - 104], [fx + 30, fy - 80], [fx + 28, fy - 66]], 'rgb(255,176,78)'); poly(ctx, [[fx + 18, fy - 67], [fx + 22, fy - 88], [fx + 26, fy - 67]], 'rgb(255,240,190)');
    for (let i = 0; i < 200; i++) { const t = r(); ctx.fillStyle = `rgba(160,255,216,${(1 - t) * 0.7 * r()})`; ctx.fillRect(cx + (r() - 0.5) * 900, H * 0.95 - t * H * 0.9, 1 + r() * 2, 1 + r() * 2); }
    ridge(ctx, W, H, N, { y0: H * 0.965, amp: 30, freq: 0.006, seed: 19, color: 'rgb(2,8,7)', oct: 4 });
    paintOver(ctx, W, H, N, 0.3, 0.5, 103);
  },
  // Delirium: a great cracked mirror in the fog, its splinters hanging in the air, shapes watching
  dark(ctx, W, H) {
    const N = makeNoise(91), r = rng(92), cx = W * 0.83, cy = H * 0.44, rx = 152, ry = 246, fogC = [160, 170, 226];
    skyPixels(ctx, W, H, [[0, [16, 18, 40]], [0.5, [52, 58, 112]], [0.8, [112, 118, 186]], [1, [32, 36, 70]]], (x, y, b) => { const dx = (x - cx) / W, dy = (y - cy) / W, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx) + d * 7, n = Math.max(0, N.fbm(Math.cos(a) * 1.5 + d * 5 + 4, Math.sin(a) * 1.5 + d * 5 + 4, 6) + 0.2), l = Math.max(0, 0.3 - d) * 170; const h = 0.5 + 0.5 * Math.sin(a * 2 + d * 14); return [b[0] * (1 - n * 0.75) + l * (0.5 + h * 0.5), b[1] * (1 - n * 0.75) + l * (1.15 - h * 0.45), b[2] * (1 - n * 0.65) + l * 1.35]; });
    const tr = rng(6); for (const [x, y, h, c] of [[0.55, 0.74, 84, 'rgba(76,87,104,0.8)'], [0.965, 0.74, 92, 'rgba(76,87,104,0.8)'], [0.4, 0.76, 70, 'rgba(84,95,112,0.7)']]) tree(ctx, tr, W * x, H * y, h, -Math.PI / 2, 11, 8, c);
    fog(ctx, W, H, N, { y: H * 0.66, h: 170, color: fogC, alpha: 0.6, seed: 2 });
    // the shapes: too tall, no faces, only eyes
    const shape = (x, y, h, a) => { ctx.save(); ctx.filter = 'blur(2px)'; ctx.fillStyle = `rgba(24,28,58,${a})`; ctx.beginPath(); ctx.moveTo(x - h * 0.15, y); ctx.lineTo(x - h * 0.12, y - h * 0.66); ctx.quadraticCurveTo(x - h * 0.1, y - h * 0.79, x - h * 0.03, y - h * 0.81); ctx.lineTo(x + h * 0.03, y - h * 0.81); ctx.quadraticCurveTo(x + h * 0.1, y - h * 0.79, x + h * 0.12, y - h * 0.66); ctx.lineTo(x + h * 0.15, y); ctx.fill(); ctx.beginPath(); ctx.ellipse(x, y - h * 0.89, h * 0.055, h * 0.1, 0, 0, 7); ctx.fill(); ctx.restore(); ctx.fillStyle = `rgba(240,246,255,${a})`; for (const k of [-1, 1]) { ctx.beginPath(); ctx.arc(x + k * h * 0.02, y - h * 0.9, Math.max(1.3, h * 0.009), 0, 7); ctx.fill(); } };
    for (const [x, y, h, a] of [[0.6, 0.79, 190, 0.7], [0.645, 0.77, 150, 0.5], [0.95, 0.79, 210, 0.75], [0.91, 0.77, 150, 0.45], [0.48, 0.78, 150, 0.45], [0.33, 0.8, 170, 0.35]]) shape(W * x, H * y, h, a);
    fog(ctx, W, H, N, { y: H * 0.8, h: 110, color: fogC, alpha: 0.75, seed: 7 });
    ridge(ctx, W, H, N, { y0: H * 0.84, amp: 30, freq: 0.004, seed: 12, color: 'rgb(34,39,72)', oct: 4 });
    // the mirror
    glow(ctx, cx, cy, 470, [150, 214, 255], 0.75);
    poly(ctx, [[cx - 120, H * 0.885], [cx - 74, cy + ry - 14], [cx + 74, cy + ry - 14], [cx + 120, H * 0.885]], 'rgb(22,26,33)');
    const hit = [cx - 34, cy - 60];
    ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 7); ctx.clip();
    const g = ctx.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry); g.addColorStop(0, 'rgb(236,253,255)'); g.addColorStop(0.35, 'rgb(112,222,238)'); g.addColorStop(0.68, 'rgb(140,120,240)'); g.addColorStop(1, 'rgb(70,44,150)'); ctx.fillStyle = g; ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
    const arms = []; for (let i = 0; i < 13; i++) { const a = i / 13 * Math.PI * 2 + (r() - 0.5) * 0.3, p = [hit]; for (let k = 1; k <= 7; k++) { const b = a + (r() - 0.5) * 0.28; p.push([hit[0] + Math.cos(b) * k * 56, hit[1] + Math.sin(b) * k * 56]); } arms.push(p); }
    arms.forEach((p, i) => { const q = arms[(i + 1) % arms.length]; for (let k = 0; k < 7; k++) poly(ctx, k ? [p[k], p[k + 1], q[k + 1], q[k]] : [p[0], p[1], q[1]], r() < 0.14 && k > 0 && k < 4 ? 'rgb(16,19,25)' : r() < 0.5 ? `rgba(255,255,255,${r() * 0.3})` : `rgba(24,30,40,${r() * 0.42})`); });
    for (const [w, c] of [[4, 'rgba(18,22,29,0.85)'], [1.2, 'rgba(250,253,255,0.8)']]) { ctx.strokeStyle = c; ctx.lineWidth = w; arms.forEach((p, i) => { ctx.beginPath(); p.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); const q = arms[(i + 1) % arms.length]; for (const k of [1, 2, 4]) if ((i + k) % 3) { ctx.beginPath(); ctx.moveTo(...p[k]); ctx.lineTo(...q[k]); ctx.stroke(); } }); }
    ctx.restore();
    ctx.strokeStyle = 'rgb(20,24,31)'; ctx.lineWidth = 26; ctx.beginPath(); ctx.ellipse(cx, cy, rx + 8, ry + 8, 0, 0, 7); ctx.stroke(); ctx.strokeStyle = 'rgba(190,204,224,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, cy, rx + 19, ry + 19, 0, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.ellipse(cx, cy, rx - 4, ry - 4, 0, 0, 7); ctx.stroke();
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, x = cx + Math.cos(a) * (rx + 18), y = cy + Math.sin(a) * (ry + 18), n = [Math.cos(a), Math.sin(a)]; poly(ctx, [[x - n[1] * 11, y + n[0] * 11], [x + n[0] * 24, y + n[1] * 24], [x + n[1] * 11, y - n[0] * 11]], 'rgb(20,24,31)'); }
    // the splinters
    for (let i = 0; i < 64; i++) { const a = r() * 7, d = 190 + r() * r() * 620, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.62, s = 5 + r() * 17, t = r() * 7; ctx.save(); ctx.translate(x, y); ctx.rotate(t); poly(ctx, [[0, -s * 1.5], [s * 0.6, 0], [0, s * 1.3], [-s * 0.5, s * 0.2]], 'rgb(62,70,120)'); poly(ctx, [[0, -s * 1.5], [s * 0.6, 0], [-s * 0.5, s * 0.2]], ['rgb(236,252,255)', 'rgb(142,228,242)', 'rgb(190,172,255)'][i % 3]); ctx.restore(); }
    figure(ctx, W * 0.665, H * 0.88, 1.8, 'rgb(17,20,26)');
    fog(ctx, W, H, N, { y: H * 0.95, h: 120, color: [136, 146, 206], alpha: 0.7, seed: 16 });
    tree(ctx, tr, W * 0.03, H * 1.02, 130, -Math.PI / 2 + 0.12, 17, 9, 'rgb(20,23,30)');
    paintOver(ctx, W, H, N, 0.2, 0.6, 93);
  },

  // Conquerors: a silver chalice running over with blood on the altar of a dark cathedral
  conquerors(ctx, W, H) {
    const N = makeNoise(111), r = rng(112), cx = W * 0.815, wy = H * 0.3, top = H * 0.67;
    skyPixels(ctx, W, H, [[0, [10, 4, 7]], [0.6, [26, 8, 13]], [1, [10, 3, 5]]], (x, y, b) => { const l = Math.max(0, 0.34 - Math.hypot(x - cx, (y - wy) * 1.1) / W) * 2, n = N.fbm(x * 0.006, y * 0.006, 5); return [b[0] + l * 120 * (0.8 + n), b[1] + l * 12, b[2] + l * 22]; });
    // rose window: stained glass in stone tracery
    const R0 = 196; glow(ctx, cx, wy, 430, [220, 20, 44], 0.75);
    for (const [a0, a1, k, c] of [[0.2, 0.5, 8, 0], [0.54, 0.76, 16, 1], [0.8, 0.97, 24, 2]]) for (let i = 0; i < k; i++) { const p = i / k * Math.PI * 2, q = (i + 1) / k * Math.PI * 2, g = ctx.createRadialGradient(cx, wy, 10, cx, wy, R0), v = 0.65 + r() * 0.35; g.addColorStop(0, `rgb(${255 * v | 0},${150 * v | 0},${110 * v | 0})`); g.addColorStop(0.45, `rgb(${226 * v | 0},${34 * v | 0},${40 * v | 0})`); g.addColorStop(1, `rgb(${112 * v | 0},${6 + c * 4},${22 * v | 0})`); ctx.beginPath(); ctx.arc(cx, wy, R0 * a1, p + 0.025, q - 0.025); ctx.arc(cx, wy, R0 * a0, q - 0.04, p + 0.04, true); ctx.closePath(); ctx.fillStyle = g; ctx.fill(); }
    ctx.fillStyle = 'rgb(255,190,150)'; ctx.beginPath(); ctx.arc(cx, wy, R0 * 0.15, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgb(26,12,15)'; ctx.lineWidth = 20; ctx.beginPath(); ctx.arc(cx, wy, R0 + 8, 0, 7); ctx.stroke(); ctx.strokeStyle = 'rgba(255,120,110,0.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, wy, R0 + 19, 0, 7); ctx.stroke();
    // light from it
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.filter = 'blur(16px)'; for (let i = 0; i < 8; i++) { const a = cx + (i - 3.5) * 44, b = cx + (i - 3.5) * 190 - 120, g = ctx.createLinearGradient(0, wy, 0, H); g.addColorStop(0, `rgba(255,60,60,${0.1 + r() * 0.1})`); g.addColorStop(1, 'rgba(255,40,50,0)'); poly(ctx, [[a - 12, wy], [a + 12, wy], [b + 70, H], [b - 70, H]], g); } ctx.restore();
    // pillars going back into the dark
    for (const [x, w, d] of [[0.64, 44, 0.5], [0.545, 62, 0.35], [0.41, 92, 0.2], [0.985, 80, 0.55]]) { const g = ctx.createLinearGradient(W * x - w / 2, 0, W * x + w / 2, 0), f = x > 0.9 ? [0.06, 0.4, 1] : [1, 0.4, 0.06]; const stop = (k) => `rgb(${10 + 92 * d * k | 0},${5 + 18 * d * k | 0},${7 + 24 * d * k | 0})`; g.addColorStop(0, stop(f[2])); g.addColorStop(0.5, stop(f[1])); g.addColorStop(1, stop(f[0])); ctx.fillStyle = g; ctx.fillRect(W * x - w / 2, 0, w, H * 0.86); for (let i = 1; i < 5; i++) { ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(W * x - w / 2 + i * w / 5, 0, 2.5, H * 0.86); } ctx.fillStyle = stop(0.5); ctx.fillRect(W * x - w * 0.65, H * 0.82, w * 1.3, 22); }
    // the floor, wet
    const fl = ctx.createLinearGradient(0, H * 0.82, 0, H); fl.addColorStop(0, 'rgb(34,10,15)'); fl.addColorStop(1, 'rgb(8,2,4)'); ctx.fillStyle = fl; ctx.fillRect(0, H * 0.84, W, H * 0.16);
    // altar and steps
    const slab = (x0, x1, y0, y1, l) => { const g = ctx.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, `rgb(${16 * l | 0},${8 * l | 0},${10 * l | 0})`); g.addColorStop(0.5, `rgb(${62 * l | 0},${34 * l | 0},${38 * l | 0})`); g.addColorStop(1, `rgb(${14 * l | 0},${7 * l | 0},${9 * l | 0})`); ctx.fillStyle = g; ctx.fillRect(x0, y0, x1 - x0, y1 - y0); ctx.fillStyle = `rgba(255,150,140,${0.2 * l})`; ctx.fillRect(x0, y0, x1 - x0, 2); };
    slab(cx - 330, cx + 330, H * 0.9, H * 0.96, 0.8); slab(cx - 275, cx + 275, H * 0.845, H * 0.9, 0.9); slab(cx - 200, cx + 200, top + 24, H * 0.845, 0.8); slab(cx - 222, cx + 222, top, top + 26, 1.2);
    // blood: thick, dark at the edges, wet light down one side, a heavy drop at the end
    const run = (x, y, len, w) => { const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, 'rgb(58,0,8)'); g.addColorStop(0.35, 'rgb(168,6,22)'); g.addColorStop(0.6, 'rgb(122,2,16)'); g.addColorStop(1, 'rgb(40,0,6)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - w * 0.9, y); ctx.quadraticCurveTo(x - w * 0.42, y + w * 0.6, x - w * 0.36, y + Math.min(len * 0.5, w * 2)); ctx.lineTo(x - w * 0.3, y + len - w * 0.9); ctx.bezierCurveTo(x - w * 0.72, y + len, x - w * 0.5, y + len + w * 0.62, x, y + len + w * 0.62); ctx.bezierCurveTo(x + w * 0.5, y + len + w * 0.62, x + w * 0.72, y + len, x + w * 0.3, y + len - w * 0.9); ctx.lineTo(x + w * 0.36, y + Math.min(len * 0.5, w * 2)); ctx.quadraticCurveTo(x + w * 0.42, y + w * 0.6, x + w * 0.9, y); ctx.fill(); ctx.strokeStyle = 'rgba(255,170,165,0.55)'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1, w * 0.1); ctx.beginPath(); ctx.moveTo(x - w * 0.14, y + w * 0.5); ctx.lineTo(x - w * 0.12, y + len - w * 0.4); ctx.stroke(); };
    // the chalice, turned silver
    const rim = H * 0.4, metal = (x0, x1) => { const g = ctx.createLinearGradient(x0, 0, x1, 0); for (const [t, v] of [[0, 18], [0.12, 92], [0.24, 204], [0.34, 120], [0.55, 40], [0.74, 88], [0.88, 168], [1, 22]]) g.addColorStop(t, `rgb(${Math.min(255, v * 1.12 + 10) | 0},${v * 0.84 | 0},${v * 0.86 | 0})`); return g; };
    const turned = (pts) => { ctx.beginPath(); ctx.moveTo(cx - pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], m = (a[1] + b[1]) / 2; ctx.bezierCurveTo(cx - a[0], m, cx - b[0], m, cx - b[0], b[1]); } for (let i = pts.length - 1; i >= 0; i--) { if (i === pts.length - 1) { ctx.quadraticCurveTo(cx, pts[i][1] + pts[i][0] * 0.2, cx + pts[i][0], pts[i][1]); continue; } const [a, b] = [pts[i + 1], pts[i]], m = (a[1] + b[1]) / 2; ctx.bezierCurveTo(cx + a[0], m, cx + b[0], m, cx + b[0], b[1]); } ctx.closePath(); const w = Math.max(...pts.map((p) => p[0])); ctx.fillStyle = metal(cx - w, cx + w); ctx.fill(); };
    ctx.save(); ctx.filter = 'blur(14px)'; ctx.fillStyle = 'rgba(0,0,0,0.75)'; ctx.beginPath(); ctx.ellipse(cx, top + 4, 110, 14, 0, 0, 7); ctx.fill(); ctx.restore();
    turned([[16, rim + 96], [12, rim + 118], [24, rim + 130], [11, rim + 144], [15, rim + 162], [74, top - 4]]); turned([[112, rim], [108, rim + 44], [64, rim + 92], [15, rim + 106]]);
    for (const [y, w] of [[rim + 20, 110], [rim + 27, 109]]) { ctx.strokeStyle = 'rgba(16,4,6,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, y, w, w * 0.16, 0, 0.1, Math.PI - 0.1); ctx.stroke(); }
    for (let i = -3; i <= 3; i++) { const a = i / 3.6, x = cx + Math.sin(a) * 106, y = rim + 44 + Math.cos(a) * 13; ctx.fillStyle = 'rgb(116,2,18)'; ctx.beginPath(); ctx.ellipse(x, y, 7 * Math.cos(a) + 1, 10, 0, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,170,170,0.8)'; ctx.fillRect(x - 2, y - 5, 2.5, 3); }
    const lip = ctx.createLinearGradient(cx - 112, 0, cx + 112, 0); lip.addColorStop(0, 'rgb(96,0,12)'); lip.addColorStop(0.35, 'rgb(206,14,32)'); lip.addColorStop(1, 'rgb(70,0,10)'); ctx.fillStyle = lip; ctx.beginPath(); ctx.ellipse(cx, rim, 114, 21, 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(255,190,180,0.75)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(cx, rim - 1, 108, 17, 0, 3.4, 5.2); ctx.stroke(); ctx.fillStyle = 'rgba(255,200,190,0.5)'; ctx.beginPath(); ctx.ellipse(cx - 34, rim - 6, 34, 3.5, -0.05, 0, 7); ctx.fill();
    for (const [x, l, w] of [[-100, 66, 11], [-82, 150, 17], [-60, 92, 12], [-36, 196, 19], [-12, 120, 13], [14, 246, 22], [38, 108, 12], [58, 176, 17], [80, 88, 12], [98, 128, 13]]) run(cx + x, rim + 15 * Math.sqrt(1 - (x / 114) ** 2), l, w);
    // over the altar's edge and down the steps
    const pool = (x, y, a, b) => { const g = ctx.createRadialGradient(x - a * 0.2, y - b * 0.3, 2, x, y, a); g.addColorStop(0, 'rgb(196,12,30)'); g.addColorStop(0.6, 'rgb(112,2,16)'); g.addColorStop(1, 'rgb(56,0,8)'); ctx.save(); ctx.translate(x, y); ctx.scale(1, b / a); ctx.translate(-x, -y); ctx.fillStyle = g; ctx.beginPath(); for (let i = 0; i <= 60; i++) { const t = i / 60 * Math.PI * 2, k = a * (0.86 + N.fbm(Math.cos(t) * 2 + x, Math.sin(t) * 2, 3) * 0.5); ctx.lineTo(x + Math.cos(t) * k, y + Math.sin(t) * k); } ctx.fill(); ctx.restore(); };
    pool(cx + 4, top + 5, 176, 12); for (let i = 0; i < 22; i++) run(cx - 178 + i * 17 + (r() - 0.5) * 12, top + 8, 34 + r() * r() * 150, 7 + r() * 12);
    pool(cx, H * 0.85, 250, 11); for (let i = 0; i < 24; i++) run(cx - 246 + i * 21 + (r() - 0.5) * 14, H * 0.852, 14 + r() * 34, 7 + r() * 10);
    pool(cx, H * 0.905, 310, 11); for (let i = 0; i < 24; i++) run(cx - 300 + i * 26 + (r() - 0.5) * 14, H * 0.907, 14 + r() * 30, 7 + r() * 10);
    pool(cx - 130, H * 0.98, 620, 24); ctx.fillStyle = 'rgba(255,120,120,0.3)'; for (let i = 0; i < 40; i++) ctx.fillRect(cx - 560 + r() * 800, H * (0.965 + r() * 0.03), 20 + r() * 70, 1.2);
    // candles
    for (const [x, h] of [[-196, 70], [-170, 104], [-148, 54], [152, 60], [176, 110], [200, 76]]) { const g = ctx.createLinearGradient(cx + x - 9, 0, cx + x + 9, 0); g.addColorStop(0, 'rgb(96,66,50)'); g.addColorStop(0.4, 'rgb(226,196,160)'); g.addColorStop(1, 'rgb(84,48,38)'); ctx.fillStyle = g; ctx.fillRect(cx + x - 9, top - h, 18, h + 2); glow(ctx, cx + x, top - h - 16, 90, [255, 150, 70], 0.75); ctx.fillStyle = 'rgb(255,214,130)'; ctx.beginPath(); ctx.moveTo(cx + x - 5, top - h - 6); ctx.quadraticCurveTo(cx + x - 5, top - h - 18, cx + x + 1, top - h - 34); ctx.quadraticCurveTo(cx + x + 7, top - h - 16, cx + x + 4, top - h - 6); ctx.fill(); ctx.fillStyle = 'rgb(255,250,226)'; ctx.beginPath(); ctx.ellipse(cx + x, top - h - 12, 2.4, 6, 0, 0, 7); ctx.fill(); }
    paintOver(ctx, W, H, N, 0.3, 0.6, 113);
  },
  // the window behind it: a lake of blood under a black sky, stakes and torn banners, blood running down from above
  'scene-conquerors'(ctx, W, H) {
    const N = makeNoise(121), r = rng(122), water = Math.round(H * 0.7), hx = W * 0.72;
    skyPixels(ctx, W, H, [[0, [7, 2, 4]], [0.4, [22, 4, 9]], [0.66, [104, 12, 24]], [0.71, [150, 24, 32]], [1, [30, 4, 8]]], (x, y, b) => { const n = Math.max(0, N.fbm(x * 0.0016, y * 0.006, 6) + 0.16), l = Math.max(0, 0.34 - Math.hypot(x - hx, (y - water) * 1.5) / W) * 1.8; return [b[0] * (1 - n * 0.95) + l * 120, b[1] * (1 - n) + l * 26, b[2] * (1 - n) + l * 22]; });
    ridge(ctx, W, H, N, { y0: H * 0.65, amp: 150, freq: 0.004, seed: 3, color: 'rgba(52,7,14,0.9)', blur: 3 }); ridge(ctx, W, H, N, { y0: H * 0.685, amp: 90, freq: 0.007, seed: 9, color: 'rgb(26,4,8)', blur: 1 });
    fog(ctx, W, H, N, { y: H * 0.68, h: 90, color: [170, 26, 36], alpha: 0.6, seed: 4 });
    const stake = (x, y, h, lean, c, flag) => { const tx = x + lean * h, w = Math.max(2, h * 0.022); poly(ctx, [[x - w, y], [tx - w * 0.5, y - h * 0.95], [tx, y - h], [tx + w * 0.5, y - h * 0.95], [x + w, y]], c); if (!flag) return; const k = h * 0.42, s = flag, at = (t) => [x + lean * h * t, y - h * t], [ax, ay] = at(0.9), [bx, by] = at(0.9 - 0.36); const p = [[ax, ay]]; for (let i = 1; i <= 8; i++) p.push([ax + s * k * i / 8, ay + Math.sin(i * 0.9 + x) * h * 0.02 + i * h * 0.008]); for (let i = 8; i >= 0; i--) p.push([bx + s * k * i / 8 * (0.75 + r() * 0.3), by + Math.sin(i * 0.9 + x) * h * 0.02 + (i % 2 ? h * 0.1 * r() : -h * 0.03 * r())]); poly(ctx, p, c === 'rgb(6,1,3)' ? 'rgb(52,4,11)' : c); };
    for (let i = 0; i < 70; i++) stake(r() * W, water + 2, 40 + r() * 90, (r() - 0.5) * 0.4, 'rgba(24,4,8,0.95)', r() < 0.25 ? (r() < 0.5 ? -1 : 1) : 0);
    for (let i = 0; i < 24; i++) stake(r() * W, water + 3, 110 + r() * 130, (r() - 0.5) * 0.36, 'rgb(13,2,5)', r() < 0.45 ? (r() < 0.5 ? -1 : 1) : 0);
    mirror(ctx, r, W, H, water, 0.62, [72, 0, 10]);
    // the swell: dark troughs, wet red light
    for (let i = 0; i < 1500; i++) { const t = r(), y = water + t * t * (H - water), w = 16 + t * 150 * r(), near = Math.max(0, 1 - Math.abs(W * 0.72 - 0) * 0), x = r() * W, l = Math.max(0.12, 1 - Math.abs(x - hx) / (W * 0.4)) * near; ctx.fillStyle = r() < 0.5 ? `rgba(22,0,4,${0.1 + t * 0.25})` : `rgba(255,${50 + 70 * l | 0},${56 + 50 * l | 0},${(0.05 + r() * 0.3) * l})`; ctx.beginPath(); ctx.ellipse(x, y, w, 0.8 + t * 2.6, 0, 0, 7); ctx.fill(); }
    for (const [x, y, h, l, f] of [[0.17, 0.83, 330, 0.12, 1], [0.25, 0.79, 220, -0.1, 0], [0.4, 0.86, 250, -0.2, 0], [0.63, 0.8, 250, 0.08, -1], [0.86, 0.87, 420, -0.09, -1], [0.93, 0.81, 270, 0.16, 0], [0.78, 0.82, 230, 0.2, 0], [0.52, 0.91, 200, 0.24, 0]]) {
      const X = W * x, Y = H * y; ctx.save(); ctx.globalAlpha = 0.5; ctx.filter = 'blur(3px)'; poly(ctx, [[X - 7, Y], [X + l * h * 0.6 - 4, Y + h * 0.6], [X + l * h * 0.6 + 4, Y + h * 0.6], [X + 7, Y]], 'rgb(16,0,4)'); ctx.restore();
      stake(X, Y, h, l, 'rgb(6,1,3)', f); ctx.strokeStyle = 'rgba(255,96,96,0.4)'; ctx.lineWidth = 1.6; for (const k of [16, 30]) { ctx.beginPath(); ctx.ellipse(X, Y, k, k * 0.2, 0, 0, 7); ctx.stroke(); }
    }
    // blood down the glass
    const g0 = ctx.createLinearGradient(0, 0, 0, 34); g0.addColorStop(0, 'rgb(70,0,9)'); g0.addColorStop(1, 'rgb(112,2,16)'); ctx.beginPath(); ctx.moveTo(0, 0); for (let x = 0; x <= W; x += 8) ctx.lineTo(x, 13 + N.fbm(x * 0.009, 4, 4) * 26); ctx.lineTo(W, 0); ctx.fillStyle = g0; ctx.fill();
    const run = (x, len, w) => { const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, 'rgb(46,0,6)'); g.addColorStop(0.35, 'rgb(156,6,20)'); g.addColorStop(0.62, 'rgb(106,2,14)'); g.addColorStop(1, 'rgb(34,0,5)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - w * 1.6, 8); ctx.quadraticCurveTo(x - w * 0.5, 12 + w * 0.5, x - w * 0.34, 18 + w * 2); ctx.lineTo(x - w * 0.24, len - w); ctx.bezierCurveTo(x - w * 0.72, len, x - w * 0.52, len + w * 0.7, x, len + w * 0.7); ctx.bezierCurveTo(x + w * 0.52, len + w * 0.7, x + w * 0.72, len, x + w * 0.24, len - w); ctx.lineTo(x + w * 0.34, 18 + w * 2); ctx.quadraticCurveTo(x + w * 0.5, 12 + w * 0.5, x + w * 1.6, 8); ctx.fill(); ctx.strokeStyle = 'rgba(255,160,155,0.5)'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1, w * 0.1); ctx.beginPath(); ctx.moveTo(x - w * 0.12, 20 + w); ctx.lineTo(x - w * 0.1, len - w * 0.5); ctx.stroke(); ctx.beginPath(); ctx.arc(x - w * 0.2, len + w * 0.1, w * 0.16, 2.6, 4.4); ctx.stroke(); };
    for (let i = 0; i < 74; i++) { const x = r() * W, edge = Math.abs(x / W - 0.5) * 2; run(x, 34 + r() * r() * (170 + edge * edge * 420), 6 + r() * 13); }
    paintOver(ctx, W, H, N, 0.26, 0.5, 123);
  },
};
