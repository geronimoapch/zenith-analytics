// Видео-сторис «Мост, который красили вечно». Стиль: старый дорожный плакат, печать в четыре краски.
// Кадр полностью определяется временем: window.seek(секунды). Длительность: window.DURATION.
const W = 1080, H = 1920;
const cv = document.getElementById('c'), g = cv.getContext('2d');
const C = { paper: '#F4E4C4', red: '#C93F29', teal: '#12454F', mustard: '#F1AC33', mint: '#8FBBAE', ink: '#17262D', rust: '#B79A82', steel: '#DDE3DF' };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const prog = (t, a, b) => clamp((t - a) / (b - a));
const io = x => x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
const out = x => 1 - (1 - x) ** 3;
const back = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;
const mix = (a, b, x) => a + (b - a) * x;
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const spaced = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const font = (px, w = 900) => `${w} ${px}px Fira`;

// ---------- текст
function fitFont(s, max, px, w = 900) { g.font = font(px, w); const m = g.measureText(s).width; return m > max ? px * max / m : px; }
function text(s, x, y, px, fill, o = {}) {
  g.save(); g.font = font(px, o.w || 900); g.textAlign = o.align || 'left'; g.textBaseline = 'alphabetic'; g.globalAlpha *= o.alpha ?? 1;
  if (o.shadow) { g.fillStyle = o.shadow; g.fillText(s, x + px * .035, y + px * .035); }
  g.fillStyle = fill; g.fillText(s, x, y); g.restore();
}
// строки выезжают из-под невидимой кромки по одной
function rise(lines, x, y, px, lh, fill, t0, t, o = {}) {
  lines.forEach((s, i) => {
    const p = back(prog(t, t0 + i * .13, t0 + i * .13 + .45)), q = o.t1 ? prog(t, o.t1, o.t1 + .25) : 0;
    if (p <= 0 || q >= 1) return;
    const size = o.fit ? fitFont(s, o.fit, px, o.w) : px;
    g.save(); g.beginPath(); g.rect(0, y + i * lh - size * .92, W, size * 1.24); g.clip(); g.globalAlpha *= 1 - q;
    text(s, x, y + i * lh + (1 - p) * size * 1.1, size, Array.isArray(fill) ? fill[i] : fill, o); g.restore();
  });
}

// ---------- мост: всё в метрах, ось X вдоль моста, Y вверх от воды
const HALF = 24, ARM = 205, SPAN = 107, STEP = 2 * (HALF + ARM) + SPAN, END = STEP + HALF + ARM;
const groups = {};
function seg(w, ax, ay, bx, by) { const p = groups[w] ||= new Path2D(); p.moveTo(ax, -ay); p.lineTo(bx, -by); }
const piers = new Path2D();
for (const k of [-1, 0, 1]) {
  const cx = k * STEP;
  for (const s of [-1, 1]) {
    const X = t => cx + s * (HALF + ARM * t), top = t => 110 - 47 * t, bot = t => 8 + 38 * (1 - (1 - t) ** 1.9);
    seg(4, X(0) + s * -4, 110, X(0) + s * 2, 8);
    const n = 6, ts = [...Array(n + 1)].map((_, i) => 1 - (1 - i / n) ** 1.25);
    for (let i = 0; i < 24; i++) seg(4, X(i / 24), bot(i / 24), X((i + 1) / 24), bot((i + 1) / 24));
    seg(2.4, X(0) - s * 4, 110, X(1), top(1));
    for (let i = 0; i < n; i++) { seg(1.5, X(ts[i]), top(ts[i]), X(ts[i + 1]), bot(ts[i + 1])); seg(2.6, X(ts[i]), bot(ts[i]), X(ts[i + 1]), top(ts[i + 1])); }
    seg(2.2, X(1), top(1), X(1), bot(1));
    piers.rect(X(0) + s * 2 - 8, -8, 16, 12);
    if ((k === -1 && s === 1) || (k === 0 && s === 1)) {
      const x0 = cx + HALF + ARM, yy = i => 48 + 20 * (1 - (2 * i / 8 - 1) ** 2) + 6;
      for (let i = 0; i < 8; i++) {
        const a = x0 + SPAN * i / 8, b = x0 + SPAN * (i + 1) / 8;
        seg(1.8, a, yy(i), b, yy(i + 1)); seg(1.1, a, i % 2 ? yy(i) : 48, b, i % 2 ? 48 : yy(i + 1)); seg(1.1, a, yy(i), a, 48);
      }
    }
  }
  seg(3.2, cx - 20, 110, cx + 20, 110); seg(2.4, cx - 26, 8, cx + 20, 110); seg(2.4, cx + 26, 8, cx - 20, 110);
}
seg(3.4, -1500, 46, 1500, 46); seg(.8, -1500, 50, 1500, 50);
for (let x = -1500; x < 1500; x += 9) seg(.5, x, 46, x, 50);
for (let x = END + 45; x < 1500; x += 52) { piers.rect(x - 4, -46, 8, 46); piers.rect(-x - 4, -46, 8, 46); }
const flecks = [...Array(900)].map((_, i) => [mix(-END, END, rnd(i)), rnd(i + 5000), rnd(i + 9000)]);

// камера: {x, y — метры в точке (540, sy); s — пикселей в метре}
function inWorld(cam, f) { g.save(); g.translate(540, cam.sy ?? 1200); g.scale(cam.s, cam.s); g.translate(-cam.x, cam.y || 0); f(); g.restore(); }
function strokeBridge(style, dx = 0, dy = 0) {
  g.save(); g.translate(dx, dy); g.lineCap = 'round'; g.strokeStyle = style;
  for (const w in groups) { g.lineWidth = +w; g.stroke(groups[w]); } g.restore();
}
// цвет вдоль моста задаёт градиент: stops = [[x, цвет], ...]
function alongX(stops) {
  const a = -1500, b = 1500, gr = g.createLinearGradient(a, 0, b, 0);
  let last = 0; for (const [x, c] of stops) { last = Math.max(last, clamp((x - a) / (b - a))); gr.addColorStop(last, c); } return gr;
}
function bridge(cam, style) {
  inWorld(cam, () => {
    g.fillStyle = C.ink; g.fill(piers);
    strokeBridge(C.teal, 5 / cam.s, 6 / cam.s); strokeBridge(style);
  });
}

// ---------- печатная фактура
function pattern(size, draw) { const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); return c; }
const grain = pattern(540, (x, s) => {
  const d = x.createImageData(s, s); let seed = 7;
  for (let i = 0; i < d.data.length; i += 4) { seed = (seed * 16807) % 2147483647; const v = seed / 2147483647; d.data[i] = d.data[i + 1] = d.data[i + 2] = v > .5 ? 255 : 0; d.data[i + 3] = Math.abs(v - .5) * 46; }
  x.putImageData(d, 0, 0);
});
function print(t) {
  const k = Math.floor(t * 8); g.save(); g.globalAlpha = .8;
  g.fillStyle = g.createPattern(grain, 'repeat'); g.translate(-rnd(k) * 500, -rnd(k + 40) * 500); g.fillRect(0, 0, W + 540, H + 540); g.restore();
}
function halftone(y0, y1, color, dir = 1, max = 13) {
  g.fillStyle = color; g.beginPath();
  for (let y = y0, r = 0; y < y1; y += 17, r++) for (let x = (r % 2) * 10; x < W + 20; x += 20) {
    const p = (y - y0) / (y1 - y0), rad = max * (dir > 0 ? p : 1 - p); if (rad > .8) { g.moveTo(x + rad, y); g.arc(x, y, rad, 0, 7); }
  } g.fill();
}
function rays(x, y, a, color) {
  g.fillStyle = color; g.beginPath();
  for (let i = 0; i < 18; i++) { const q = a + i * Math.PI / 9; g.moveTo(x, y); g.lineTo(x + 2600 * Math.cos(q), y + 2600 * Math.sin(q)); g.lineTo(x + 2600 * Math.cos(q + .17), y + 2600 * Math.sin(q + .17)); } g.fill();
}
function sky(top, dots, y1) { g.fillStyle = top; g.fillRect(0, 0, W, H); halftone(y1 - 620, y1, dots); }
function hills(y, shift, color, k) {
  g.fillStyle = color; g.beginPath(); g.moveTo(0, y);
  for (let x = 0; x <= W; x += 12) { const q = (x + shift) * k; g.lineTo(x, y - 46 - 34 * Math.sin(q) - 22 * Math.sin(q * 2.3 + 1)); } g.lineTo(W, y); g.fill();
}
function water(y, t, shift = 0) {
  g.fillStyle = C.teal; g.fillRect(0, y, W, H - y);
  for (let r = 0; r < 15; r++) {
    const yy = y + 26 + r * r * 2.6 + r * 24, amp = 3 + r * .9, len = 60 + r * 16;
    g.strokeStyle = r % 3 ? '#1F6068' : C.mint; g.globalAlpha = r % 3 ? 1 : .55; g.lineWidth = 3 + r * .45; g.lineCap = 'round'; g.beginPath();
    for (let i = -1; i < 9; i++) {
      const x0 = ((i * 190 + rnd(r) * 190 - shift * (1 + r * .12) + t * (12 + r * 5) * (r % 2 ? 1 : -1)) % 1710 + 1710) % 1710 - 260;
      for (let x = 0; x <= len; x += 8) { const q = yy + amp * Math.sin((x + x0) * .05 + t * 2.4); x ? g.lineTo(x0 + x, q) : g.moveTo(x0, q); }
    } g.stroke(); g.globalAlpha = 1;
  }
}
function boat(x, y, s, t) {
  g.save(); g.translate(x, y + 5 * Math.sin(t * 2.2)); g.rotate(.05 * Math.sin(t * 1.9)); g.scale(s, s);
  g.fillStyle = C.paper; g.beginPath(); g.moveTo(4, -10); g.lineTo(4, -92); g.quadraticCurveTo(58, -50, 52, -14); g.fill();
  g.fillStyle = C.mustard; g.beginPath(); g.moveTo(-4, -10); g.lineTo(-4, -78); g.lineTo(-38, -14); g.fill();
  g.fillStyle = C.red; g.beginPath(); g.moveTo(-52, -6); g.lineTo(62, -6); g.quadraticCurveTo(50, 20, 36, 20); g.lineTo(-34, 20); g.fill(); g.restore();
}
function gull(x, y, s, t) { const f = 12 * Math.sin(t * 9); g.strokeStyle = C.ink; g.lineWidth = 5 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 30 * s, y - f * s); g.quadraticCurveTo(x - 12 * s, y - 14 * s, x, y); g.quadraticCurveTo(x + 12 * s, y - 14 * s, x + 30 * s, y - f * s); g.stroke(); }

// поезд, метры; x — нос паровоза
function train(cam, x, t) {
  inWorld(cam, () => {
    g.translate(x, -50);
    for (let i = 0; i < 9; i++) { const p = (t * 1.6 + i / 9) % 1; g.globalAlpha = 1 - p; g.fillStyle = C.paper; g.beginPath(); g.arc(-4 - p * 46, -15 - p * 20 - 2 * Math.sin(i * 3), 2.4 + p * 7, 0, 7); g.fill(); } g.globalAlpha = 1;
    g.fillStyle = C.ink; g.fillRect(-19, -10, 18, 7); g.fillRect(-22, -14, 8, 12); g.fillRect(-6, -15, 3, 6); g.fillRect(-24, -4, 24, 2.4);
    g.fillStyle = C.mustard; g.fillRect(-20, -12, 4, 4);
    for (let k = 0; k < 4; k++) { const a = -46 - k * 23; g.fillStyle = k % 2 ? C.paper : C.mustard; g.fillRect(a, -13, 21, 10); g.fillStyle = C.ink; for (let j = 0; j < 4; j++) g.fillRect(a + 2 + j * 4.7, -10.6, 3, 4); g.fillRect(a, -3, 21, 1.4); }
    g.fillStyle = C.ink; for (let k = 0; k < 24; k++) { const a = -4 - k * 5.4; g.beginPath(); g.arc(a, -1.3, 1.7, 0, 7); g.fill(); }
  });
}

// маляр: x, y — экранные координаты доски люльки; s — масштаб
function painter(x, y, s, t, mood = 'work', ropeTop = null) {
  const k = Math.floor(t * 12) / 12;
  g.save(); g.translate(x, y);
  if (ropeTop !== null) { g.strokeStyle = C.ink; g.lineWidth = 4 * s; g.beginPath(); g.moveTo(-52 * s, 0); g.lineTo(-40 * s, ropeTop - y); g.moveTo(52 * s, 0); g.lineTo(40 * s, ropeTop - y); g.stroke(); }
  g.scale(s, s);
  if (mood !== 'tea') { g.fillStyle = C.mustard; g.fillRect(-66, 0, 132, 13); g.fillStyle = C.ink; g.fillRect(-66, 13, 132, 5); }
  const bob = mood === 'work' ? 3 * Math.sin(k * 14) : mood === 'tea' ? 1.5 * Math.sin(k * 3) : 0;
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = C.ink; g.lineWidth = 15;
  if (mood === 'tea') { const a = 8 * Math.sin(k * 4); g.beginPath(); g.moveTo(-9, -8); g.lineTo(16, -2); g.lineTo(18 + a, 34); g.moveTo(6, -8); g.lineTo(32, -2); g.lineTo(34 - a, 34); g.stroke(); }
  else { g.beginPath(); g.moveTo(-10, -34); g.lineTo(-13, -5); g.moveTo(10, -34); g.lineTo(13, -5); g.stroke(); }
  const yb = mood === 'tea' ? 26 : 0; g.translate(0, yb + bob);
  g.fillStyle = C.teal; g.beginPath(); g.roundRect(-24, -88, 48, 60, 18); g.fill(); g.fillStyle = C.paper; g.fillRect(-13, -72, 26, 40);
  g.strokeStyle = C.teal; g.lineWidth = 13;
  if (mood === 'work') { const a = Math.sin(k * 14); g.beginPath(); g.moveTo(18, -76); g.lineTo(46, -92 + 24 * a); g.moveTo(-18, -76); g.lineTo(-34, -52); g.stroke(); g.fillStyle = '#EFC29A'; g.beginPath(); g.arc(50, -94 + 24 * a, 9, 0, 7); g.fill(); }
  if (mood === 'shock') { g.beginPath(); g.moveTo(18, -76); g.lineTo(34, -112); g.moveTo(-18, -76); g.lineTo(-34, -112); g.stroke(); g.fillStyle = '#EFC29A'; for (const q of [-34, 34]) { g.beginPath(); g.arc(q, -118, 9, 0, 7); g.fill(); } }
  if (mood === 'tea') { const u = 5 * Math.sin(k * 2); g.beginPath(); g.moveTo(18, -76); g.lineTo(42, -66); g.lineTo(38, -88 + u); g.moveTo(-18, -76); g.lineTo(-34, -44); g.stroke(); g.fillStyle = C.paper; g.fillRect(28, -108 + u, 24, 20); g.strokeStyle = C.paper; g.lineWidth = 4; g.beginPath(); g.arc(54, -98 + u, 7, -1.5, 1.5); g.stroke();
    g.strokeStyle = C.ink; g.globalAlpha = .5; g.beginPath(); for (let j = 0; j < 2; j++) { for (let q = 0; q < 8; q++) { const xx = 35 + j * 10 + 4 * Math.sin(q * .9 + k * 5), yy = -116 + u - q * 5; q ? g.lineTo(xx, yy) : g.moveTo(xx, yy); } } g.stroke(); g.globalAlpha = 1; }
  g.fillStyle = '#EFC29A'; g.beginPath(); g.arc(0, -110, 23, 0, 7); g.fill();
  g.fillStyle = C.red; g.beginPath(); g.arc(0, -116, 25, Math.PI, 0); g.fill(); g.fillRect(-2, -121, 40, 8);
  g.fillStyle = C.ink; const e = mood === 'shock' ? 4.6 : 2.8; for (const q of [3, 15]) { g.beginPath(); g.arc(q, -106, e, 0, 7); g.fill(); }
  g.fillStyle = C.ink; g.beginPath(); mood === 'shock' ? g.arc(9, -95, 5, 0, 7) : g.roundRect(-2, -100, 24, 6, 3); g.fill(); // рот или усы
  g.restore();
}
function splat(x, y, t, n, spread, color) {
  g.fillStyle = color; for (let i = 0; i < n; i++) { const p = (t * 2 + rnd(i)) % 1, a = -1.9 + 2.4 * rnd(i + 70), v = spread * (.4 + rnd(i + 20)); g.beginPath(); g.arc(x + Math.cos(a) * v * p, y + Math.sin(a) * v * p + 160 * p * p, 9 * (1 - p) * (0.5 + rnd(i + 3)), 0, 7); g.fill(); }
}

// ---------- сцены
// 1. Плакат: мост чертится сам, проходит поезд
function s1(t) {
  sky(C.mustard, '#F6C566', 1330); rays(700, 1090, t * .06, 'rgba(244,228,196,.45)');
  g.fillStyle = C.paper; g.beginPath(); g.arc(700, 1090, 235 * back(prog(t, 0, .7)), 0, 7); g.fill();
  hills(1330, t * 9, C.mint, .006); hills(1330, 400 + t * 20, '#4E8C89', .009);
  const cam = { x: mix(-70, 40, io(prog(t, 0, 5))), s: mix(4.4, 3.9, io(prog(t, 0, 5))), sy: 1330 };
  const reach = mix(cam.x - 200, cam.x + 260, io(prog(t, .1, 1.7)));
  water(1330, t);
  g.save(); g.beginPath(); g.rect(0, 0, 540 + (reach - cam.x) * cam.s, H); g.clip(); bridge(cam, C.red); g.restore();
  if (t > .1 && t < 1.7) splat(540 + (reach - cam.x) * cam.s, 990, t, 26, 240, C.red);
  train(cam, mix(-230, 330, prog(t, 1.2, 5)), t);
  water(1336, t); boat(mix(180, 330, t / 5), 1470, 1.3, t); gull(mix(200, 420, t / 5), 930 + 20 * Math.sin(t * 2), 1, t); gull(mix(120, 330, t / 5), 1000, .7, t + 1);
  rise(['МОСТ,', 'КОТОРЫЙ', 'КРАСИЛИ', 'ВЕЧНО'], 80, 420, 178, 148, [C.ink, C.ink, C.red, C.red], .35, t, { t1: 4.2 });
  rise(['Форт-Бридж, Шотландия, 1890 год'], 80, 1610, 62, 60, C.paper, 1.5, t, { w: 700, fit: 920 });
}
// 2. Маляр идёт вдоль моста, годы летят, за спиной краска снова сходит
const T2 = 7.4;
function s2(t) {
  const p = t < 5 ? mix(0, 1, Math.min(1, t / 5)) ** 1.15 : 1, xE = END - 40, x0 = -END + 40, px = mix(x0, xE, p);
  const whip = io(prog(t, 5.35, 6.05));
  const camx = mix(px, x0 + 60, whip), day = t * 2.1;
  const night = clamp(.5 - Math.cos(day * Math.PI) * -.5 + -.15) * (t < 5 ? 1 : 0);
  g.fillStyle = C.mint; g.fillRect(0, 0, W, H); g.globalAlpha = night; g.fillStyle = '#23525C'; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
  halftone(700, 1290, 'rgba(244,228,196,.5)');
  for (const [k, c] of [[0, C.mustard], [1, C.paper]]) { const a = day * Math.PI + k * Math.PI + 2.6; g.fillStyle = c; g.beginPath(); g.arc(540 + 470 * Math.cos(a), 1230 + 640 * Math.sin(a), k ? 62 : 92, 0, 7); g.fill(); }
  hills(1290, camx * 1.1 + 900, '#4E8C89', .006);
  const cam = { x: camx, s: 5.2, sy: 1290 }, L = 300;
  water(1290, t, camx * 3);
  bridge(cam, alongX([[-1500, C.rust], [px - L - 420, C.rust], [px - L, '#C46A4C'], [px - L * .5, C.red], [px, C.red], [px + 2, C.rust], [1500, C.rust]]));
  // хлопья старой краски
  inWorld(cam, () => { g.fillStyle = C.red; for (const [x, a, b] of flecks) { if (x > px - 200 && whip < .5) continue; const q = (a + t * (.25 + b * .3)) % 1; g.save(); g.translate(x + 6 * Math.sin(q * 9 + a * 9), -100 + q * 105); g.rotate(q * 9 + a * 7); g.fillRect(-1, -.6, 2 + b * 1.4, 1.3); g.restore(); } });
  const sx = 540 + (px - camx) * cam.s; const mood = t > 5.05 ? 'shock' : 'work';
  if (sx < 1400) { painter(sx - 60, 1000, 1.35, t, mood, 700); if (t < 5) splat(sx + 6, 905, t, 16, 130, C.red); }
  water(1300, t, camx * 3);
  if (t < 5.4) {
    const yr = Math.round(mix(1890, 1990, p)); g.save(); const q = back(prog(t, 0, .4)); g.translate(540, 540); g.scale(q, q); g.translate(-540, -540); text(String(yr), 540, 590, 400, C.paper, { align: 'center', shadow: C.teal }); g.restore();
    rise(['Пока докрасишь', 'до одного края…'], 540, 1500, 118, 108, C.paper, .3, t, { align: 'center', t1: 5.1 });
  } else {
    const k = back(prog(t, 5.95, 6.3)); g.save(); g.translate(540, 560); g.rotate(-.07); g.scale(k, k); text('ОЙ.', 540 - 540, 60, 420, C.red, { align: 'center', shadow: C.ink }); g.restore();
    rise(['…начало уже снова', 'пора красить'], 540, 1500, 118, 108, C.paper, 5.5, t, { align: 'center' });
  }
}
// 3. Поговорка: буквы красятся по кругу
function s3(t) {
  g.fillStyle = C.mustard; g.fillRect(0, 0, W, H); rays(540, 980, -t * .1, 'rgba(244,228,196,.3)');
  const L = [['«ЭТО КАК', 560], ['КРАСИТЬ', 800], ['ФОРТ-', 1040], ['БРИДЖ»', 1280]];
  const row = clamp(t / 3.5) * 4.0, cur = Math.min(3, Math.floor(row)), fx = row >= 4 ? 1 : row - cur;
  L.forEach(([s, y], i) => {
    const size = Math.min(330, fitFont(s, 920, 400)), head = i < cur ? 1 : i === cur ? fx : 0; g.font = font(size);
    const w = g.measureText(s).width, age = row - i;
    text(s, 80 + 8, y + 8, size, C.ink); text(s, 80, y, size, C.paper);
    if (head > 0) { const gr = g.createLinearGradient(80, 0, 80 + w, 0), fade = clamp((age - 1.9) / 1.2); gr.addColorStop(0, fade > 0 ? `rgba(201,63,41,${1 - fade})` : C.red); gr.addColorStop(clamp(head - .001), fade > 0 ? `rgba(201,63,41,${1 - fade * .7})` : C.red); gr.addColorStop(head, 'rgba(201,63,41,0)'); text(s, 80, y, size, gr); }
    if (i === cur && t < 3.5) { painter(80 + w * head + 4, y + 12, .95, t, 'work', y - 330); splat(80 + w * head + 40, y - 90, t, 10, 110, C.red); }
  });
  rise(['Так британцы говорят о работе,', 'у которой нет конца'], 80, 1460, 78, 80, C.ink, .5, t, { w: 700, fit: 920 });
}
// 4. Заклёпки и монета
function s4(t) {
  g.fillStyle = C.red; g.fillRect(0, 0, W, H);
  const z = Math.exp(mix(Math.log(420), Math.log(27), io(prog(t, 0, 2.6)))), cx = 540, cy = 980, n = Math.ceil(W / z / 2) + 1, m = Math.ceil(H / z / 2) + 2;
  g.fillStyle = '#A93220'; for (let j = -m; j <= m; j++) if (((j % 4) + 4) % 4 === 0) g.fillRect(0, cy + (j + .5) * z - z * .04, W, z * .09);
  const dot = (dx, dy, r, c) => { g.fillStyle = c; g.beginPath(); for (let j = -m; j <= m; j++) for (let i = -n; i <= n; i++) { const x = cx + (i + (((j % 2) + 2) % 2) / 2) * z, y = cy + j * z; g.moveTo(x + dx * z + r * z, y + dy * z); g.arc(x + dx * z, y + dy * z, r * z, 0, 7); } g.fill(); };
  dot(.06, .08, .3, '#7E2417'); dot(0, 0, .3, '#D9523A'); if (z > 34) dot(-.09, -.1, .1, '#F19A7C');
  if (t < 3.05) {
    const v = 6500000 * out(prog(t, .2, 2.4)), q = prog(t, 2.8, 3.05);
    g.globalAlpha = 1 - q; g.fillStyle = C.paper; g.beginPath(); g.roundRect(60, 380, 960, 420, 14); g.fill(); g.fillStyle = C.ink; g.fillRect(60, 800, 960, 10);
    text(spaced(v), 540, 610, fitFont('6 500 000', 850, 268), C.red, { align: 'center' }); text('заклёпок в мосту', 540, 735, 118, C.ink, { align: 'center' }); g.globalAlpha = 1;
  } else {
    const q = t - 3.05, r = 330 * back(prog(q, 0, .5)), spin = Math.cos(q < 1.5 ? (1 - out(q / 1.5)) * 15 : .45 * Math.sin((q - 1.5) * 2.6));
    g.save(); g.translate(540, 780 - 60 * Math.sin(clamp(q / 1.1) * Math.PI)); // рваное пятно без краски
    g.fillStyle = C.steel; g.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 6.283, R = r * 1.28 * (1 + .13 * (rnd(i % 40) - .5) * 2); g.lineTo(R * Math.cos(a), R * Math.sin(a) + 20); } g.fill();
    g.fillStyle = '#6E3E1E'; g.beginPath(); g.ellipse(10, 16, Math.max(12, r * Math.abs(spin)), r, 0, 0, 7); g.fill();
    g.scale(Math.max(.03, Math.abs(spin)), 1); g.fillStyle = '#C67B35'; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.strokeStyle = '#8A4F22'; g.lineWidth = 12; g.beginPath(); g.arc(0, 0, r * .88, 0, 7); g.stroke();
    g.setLineDash([4, 16]); g.lineWidth = 16; g.beginPath(); g.arc(0, 0, r * .94, 0, 7); g.stroke(); g.setLineDash([]);
    if (r > 50) { g.textBaseline = 'alphabetic'; text('1', 0, r * .3, r * 1.15, '#8A4F22', { align: 'center' }); text('ПЕННИ', 0, r * .62, r * .32, '#8A4F22', { align: 'center' }); }
    g.restore();
    const b = back(prog(q, .35, .75)); g.fillStyle = C.paper; g.fillRect(0, mix(H, 1240, b), W, 330); 
    rise(['Под краской нашли монеты.', 'Похоже, маляры оставляли', 'их на память'], 80, 1335, 104, 96, [C.red, C.ink, C.ink], .6, q, { fit: 920 });
  }
}
// 5. 2011: счистили до стали и покрасили в три слоя
const T5 = 6.2;
function s5(t) {
  const f = (a, b) => mix(-330, 330, prog(t, a, b)), blast = f(.2, 1.5), l1 = f(1.4, 2.4), l2 = f(1.9, 2.9), l3 = f(2.4, 3.5);
  sky(C.mint, '#CFE0CF', 1240); rays(540, 880, t * .05, 'rgba(244,228,196,.32)');
  hills(1240, 300, '#4E8C89', .008); const cam = { x: 0, s: mix(3.0, 4.3, io(prog(t, 3.3, 4.6))), sy: 1240 };
  water(1240, t);
  const layers = [[l3, C.red], [l2, '#E3B565'], [l1, '#5E7F86'], [blast, C.steel]], st = [[-1500, C.red]]; let prev = -1500;
  for (let i = 0; i < 4; i++) { const x = Math.max(prev, layers[i][0]); st.push([x, layers[i][1]]); st.push([x + .5, i < 3 ? layers[i + 1][1] : C.rust]); prev = x + .5; }
  st.push([1500, C.rust]); bridge(cam, alongX(st));
  if (t < 1.5) splat(540 + blast * cam.s, 960, t, 40, 260, C.paper);
  if (t > 1.4 && t < 3.5) splat(540 + l3 * cam.s, 940, t, 20, 200, C.red);
  water(1246, t); boat(900, 1325, .95, t);
  if (t > 3.4) { const q = back(prog(t, 3.5, 4)); painter(540, 1240 - 112 * cam.s - (1 - q) * 500 + 0, 1.25, t, 'tea'); }
  text('2011', 540, mix(-100, 545, back(prog(t, 0, .4))), 360, C.paper, { align: 'center', shadow: C.teal, alpha: 1 - prog(t, 3.2, 3.5) });
  const L = (s, a, b) => rise(s, 540, 1500, 112, 104, C.paper, a, t, { align: 'center', t1: b, fit: 960 });
  L(['Старую краску сняли', 'до самой стали'], .15, 1.5); L(['И покрасили заново', 'в три слоя'], 1.7, 3.3); L(['Хватит на 25 лет.', 'Можно и чаю попить'], 3.55);
}
// 6. Развязка: наш автозавод больше
const photo = new Image();
function s6(t) {
  g.fillStyle = C.red; g.fillRect(0, 0, W, H); rays(540, 900, t * .07, 'rgba(241,172,51,.28)');
  const m = 1.62, A = Math.sqrt(230000) * m, B = Math.sqrt(283661) * m, bx = 108, by = 1375;
  const q = back(prog(t, 1.7, 2.2)), a = back(prog(t, .1, .6));
  if (q > 0) { g.save(); g.translate(bx + B / 2, by - B / 2); g.rotate((1 - q) * -.25); g.scale(q, q); g.fillStyle = C.ink; g.fillRect(-B / 2 + 14, -B / 2 + 16, B, B); const s = photo.height; g.drawImage(photo, photo.width * .2, 0, s, s, -B / 2, -B / 2, B, B); g.lineWidth = 12; g.strokeStyle = C.paper; g.strokeRect(-B / 2, -B / 2, B, B); g.restore(); }
  g.save(); g.translate(bx, by); g.scale(a, a); const fade = prog(t, 1.7, 2.1);
  g.globalAlpha = 1 - fade; g.fillStyle = C.mustard; g.fillRect(0, -A, A, A); g.globalAlpha = 1;
  g.save(); g.beginPath(); g.rect(0, -A, A, A); g.clip(); g.globalAlpha = 1 - fade; g.translate(A / 2, -A * .36); g.scale(1.55, 1.55); strokeBridge(C.ink); g.fillStyle = C.ink; g.fill(piers); g.restore();
  g.setLineDash([22, 14]); g.lineWidth = 9; g.strokeStyle = C.mustard; g.strokeRect(0, -A, A, A); g.setLineDash([]); g.restore();
  rise(['Столько стали', 'на мосту: 230 000 м²'], 80, 370, 112, 102, C.paper, .3, t, { t1: 1.6, fit: 920 });
  if (t > 1.85) { rise(['А это наш автозавод'], 80, 335, 84, 100, C.paper, 1.9, t, { fit: 920 }); text(spaced(mix(230000, 283661, out(prog(t, 1.9, 2.9)))) + ' м²', 76, 462, 150, C.mustard, { shadow: C.ink }); }
  rise(['Справились за 16 месяцев,', 'а не за сто лет'], 80, 1478, 88, 84, C.paper, 2.7, t, { fit: 920 });
  const l = out(prog(t, 3.2, 3.6)); g.globalAlpha = l; g.drawImage(logo, 80, 1620, 230, 250 * logo.height / logo.width); g.globalAlpha = 1;
}
const logo = new Image();

const scenes = [[s1, 4.6], [s2, T2], [s3, 4.0], [s4, 6.6], [s5, T5], [s6, 5.7]];
window.DURATION = scenes.reduce((a, s) => a + s[1], 0);
window.CUTS = scenes.map((_, i) => scenes.slice(0, i).reduce((a, s) => a + s[1], 0));
window.seek = T => {
  T = clamp(T, 0, DURATION - 1e-4); let i = scenes.length - 1; while (CUTS[i] > T) i--;
  const t = T - CUTS[i]; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W, H);
  // переход: новая сцена накатывается краской по диагонали
  const D = .42, p = i ? prog(t, 0, D) : 1;
  if (p < 1) {
    g.save(); scenes[i - 1][0](scenes[i - 1][1]); g.restore();
    const e = io(p), X = mix(-420, W + 420, e); g.save(); g.beginPath(); g.moveTo(-10, -10); for (let y = -10; y <= H + 40; y += 40) g.lineTo(X - y * .16 + 34 * Math.sin(y * .021 + i) + 14 * rnd(y), y); g.lineTo(-10, H + 40); g.closePath(); g.save(); g.shadowColor = C.ink; g.shadowOffsetX = 26; g.fillStyle = C.paper; g.fill(); g.restore(); g.clip(); scenes[i][0](t); g.restore();
  } else scenes[i][0](t);
  print(T);
};
window.ready = Promise.all([document.fonts.load('900 50px Fira', 'Жa²'), document.fonts.load('700 50px Fira', 'Жa²'), ...[[photo, 'g3.webp'], [logo, 'logo-white.svg']].map(([im, s]) => new Promise(r => { im.onload = r; im.src = s; }))]);
