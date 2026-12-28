// Видео-сторис «200 кг: на сколько хватит?». Стиль: игрушечный 3D-мир, всё в масштабе (1 единица = 1 метр), кроме самой гири.
// Кадр полностью определяется временем: window.seek(секунды).
import * as THREE from 'three';
const W = 1080, H = 1920, cv = document.getElementById('c'), g = cv.getContext('2d');
const C = { bg: '#3557F0', white: '#FFFFFF', yellow: '#FFD43A', mint: '#3FE3B4', coral: '#FF6A4D', ink: '#141B3A', concrete: '#D8D3EA', steel: '#A9B2D6' };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), prog = (t, a, b) => clamp((t - a) / (b - a)), mix = (a, b, x) => a + (b - a) * x;
const io = x => x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2, out = x => 1 - (1 - x) ** 3;
const back = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2;
const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const spaced = n => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setSize(W, H); R.setPixelRatio(1);
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.localClippingEnabled = true;
const S = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 600);
S.background = new THREE.Color(C.bg);
S.add(new THREE.HemisphereLight('#ffffff', '#7d8cff', 2.1));
const sun = new THREE.DirectionalLight('#fff3dc', 2.6); sun.castShadow = true; sun.shadow.mapSize.set(3072, 3072); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04; S.add(sun, sun.target);
const mat = (c, o = {}) => new THREE.MeshLambertMaterial({ color: c, ...o });
const mesh = (geo, m, x = 0, y = 0, z = 0, par = S) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; par.add(o); return o; };
const box = (w, h, d, m, x, y, z, par) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, par);
const ground = mesh(new THREE.PlaneGeometry(900, 900), new THREE.ShadowMaterial({ color: '#0b1a7a', opacity: .42 })); ground.rotation.x = -Math.PI / 2; ground.castShadow = false;

// цвет мира: каждый удар гири заливает пол новым цветом от точки удара
const floors = ['#FF7A4F', '#3557F0', '#7A3FF2', '#0E8F86', '#3557F0'].map((c, i) => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 96), new THREE.MeshBasicMaterial({ color: c, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = -.02; m.renderOrder = -20 + i; S.add(m); return m; });
const gridTo = (n, step, o) => { const q = new THREE.GridHelper(n * step, n, '#ffffff', '#ffffff'); q.material.transparent = true; q.material.opacity = o; q.material.depthWrite = false; q.position.set(.5, -.01, .5); q.renderOrder = -5; S.add(q); return q; };
const grid1 = gridTo(80, 1, .16), grid5 = gridTo(80, 5, .13);
// гиря
function makeWeight() {
  const G = new THREE.Group(), m = mat('#20284f'), lite = mat('#323c70');
  const pts = [[0, 0], [1.02, 0], [1.1, .1], [1.1, .22], [.98, .34], [.94, 1.35], [.84, 1.52], [.45, 1.62], [0, 1.62]].map(p => new THREE.Vector2(...p));
  mesh(new THREE.LatheGeometry(pts, 48), m, 0, 0, 0, G); mesh(new THREE.TorusGeometry(.42, .13, 16, 40, Math.PI), lite, 0, 1.75, 0, G).rotation.y = Math.PI / 4;
  for (const s of [-1, 1]) mesh(new THREE.CylinderGeometry(.13, .13, .3, 16), lite, s * .42 * Math.SQRT1_2, 1.64, -s * .42 * Math.SQRT1_2, G);
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'); x.fillStyle = C.yellow; x.fillRect(0, 0, 1024, 512); x.fillStyle = C.ink; x.textAlign = 'center'; x.font = '900 330px Rubik'; x.fillText('200', 512, 310); x.font = '900 150px Rubik'; x.fillText('кг', 512, 450);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const a = 1.55, lab = mesh(new THREE.CylinderGeometry(.965, .99, .82, 40, 1, true, Math.PI / 4 - a / 2, a), new THREE.MeshBasicMaterial({ map: tx }), 0, .84, 0, G); lab.castShadow = false;
  S.add(G); return G;
}
// фура 16,5 × 2,5 м
function makeTruck(color) {
  const G = new THREE.Group(), body = mat(C.white), cab = mat(color), dark = mat('#1d2547'), glass = mat('#9fd8ff');
  box(13.4, 2.7, 2.4, body, -1.5, 2.55, 0, G); box(13.4, .28, 2.42, cab, -1.5, 1.5, 0, G); box(2.1, 2.9, 2.4, cab, 7.1, 2.2, 0, G); box(.1, 1, 2.1, glass, 8.18, 2.7, 0, G); box(1.2, .8, 2.44, glass, 7.4, 2.75, 0, G); box(15.4, .3, 1.9, dark, 0, .95, 0, G);
  for (const x of [-7, -5.7, -4.4, 4.2, 7]) for (const z of [-.95, .95]) mesh(new THREE.CylinderGeometry(.52, .52, .4, 18), dark, x, .52, z, G).rotation.x = Math.PI / 2;
  S.add(G); return G;
}
let W1, W2, W3, trucks;
// топпинг: 50 плиток по 1 м²
const TZ = 27, tiles = [...Array(50)].map((_, i) => { const m = box(.94, .3, .94, mat(i < 25 ? C.yellow : C.concrete), 0, 0, 0); m.userData = { x: (i % 25 === i ? Math.floor(i / 3) : Math.floor(i / 3)) - 8, z: i % 3 - 1 }; return m; });
// пропитка: сетка плит 2 × 2 м, растёт волной от гири; 1 000 м², затем 1 300 м²
const FX = 33.4, FZ = 30, wet = new THREE.MeshPhongMaterial({ color: C.mint, shininess: 90, specular: '#c8fff0' }), wet2 = new THREE.MeshPhongMaterial({ color: '#22bd98', shininess: 90, specular: '#a8ffe8' });
const slabs = [], N1 = 14, N2 = 13;
for (let i = 0; i < N1; i++) for (let j = 0; j < N2; j++) { const w = FX / N1, d = FZ / N2, m = box(w * .985, .34, d * .985, wet, 0, 0, 0); m.userData = { x: -FX / 2 + (i + .5) * w, z: -FZ / 2 + (j + .5) * d }; slabs.push(m); }
const GX = 38.6, GZ = 33.7, ring = [[GX, (GZ - FZ) / 2, 0, (GZ + FZ) / 4], [GX, (GZ - FZ) / 2, 0, -(GZ + FZ) / 4], [(GX - FX) / 2, FZ, (GX + FX) / 4, 0], [(GX - FX) / 2, FZ, -(GX + FX) / 4, 0]].map(([w, d, x, z]) => box(w - .06, .34, d - .06, wet2, x, 0, z));
// каркас цеха: серый и окрашенный, граница окраски — плоскость отсечения
const cutA = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0), cutB = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0), FRX = 0, FRZ = -58;
function frame(color, plane) {
  const G = new THREE.Group(), m = mat(color, { clippingPlanes: [plane], clipShadows: true }), Lx = 36, Lz = 24, h = 9;
  const bar = (a, b, w) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), o = box(w, w, A.distanceTo(B), m, 0, 0, 0, G); o.position.copy(A).lerp(B, .5); o.lookAt(B.clone().add(G.position)); };
  for (let i = 0; i <= 6; i++) {
    const x = -Lx / 2 + i * 6; for (const z of [-Lz / 2, 0, Lz / 2]) { box(.7, h, .7, m, x, h / 2, z, G); }
    bar([x, h, -Lz / 2], [x, h, Lz / 2], .5); bar([x, h + 1.3, -Lz / 2], [x, h + 2.6, 0], .5); bar([x, h + 1.3, Lz / 2], [x, h + 2.6, 0], .5);
    for (let k = 0; k < 8; k++) { const z = q => -Lz / 2 + q * Lz / 8, top = q => h + 1.3 + 1.3 * (1 - Math.abs(q - 4) / 4); bar([x, h, z(k)], [x, top(k + 1), z(k + 1)], .24); bar([x, h, z(k)], [x, top(k), z(k)], .24); }
  }
  for (const z of [-Lz / 2, -Lz / 4, 0, Lz / 4, Lz / 2]) box(Lx, .42, .42, m, 0, h + 1.5 + 1.3 * (1 - Math.abs(z) / (Lz / 2)), z, G);
  for (const z of [-Lz / 2, Lz / 2]) { box(Lx, .4, .4, m, 0, h * .55, z, G); for (const i of [0, 5]) { const x = -Lx / 2 + i * 6; bar([x, 0, z], [x + 6, h, z], .28); bar([x + 6, 0, z], [x, h, z], .28); } }
  G.position.set(FRX, 0, FRZ); S.add(G); return G;
}
const frameA = frame(C.steel, cutA), frameB = frame(C.coral, cutB);
const mPad = box(36 + 2, .3, 26, mat('#4C6BFA'), FRX, .0, FRZ);
// пыль от удара
const puffs = [...Array(3)].map(() => [...Array(18)].map((_, i) => { const m = mesh(new THREE.IcosahedronGeometry(1, 2), mat(C.white)); m.castShadow = false; m.userData.a = i / 18 * 6.283 + rnd(i); m.userData.r = .6 + rnd(i + 30) * .6; return m; }));

function drop(G, t, t0, x, z, k, set, floor = 0) { // падение гири: t0 — момент удара
  const f = prog(t, t0 - .42, t0), y = (1 - f * f) * k * 16, q = t - t0, sq = q > 0 ? Math.exp(-q * 7) * Math.cos(q * 24) * .28 : -.08 * f;
  G.visible = f > 0; G.position.set(x, floor + y, z); G.scale.set(k * (1 + sq * .7), k * (1 - sq), k * (1 + sq * .7));
  puffs[set].forEach((m, i) => { const p = clamp(q / .75); m.visible = q > 0 && p < 1; const d = k * (1.1 + 1.9 * out(p)) * (.85 + .3 * rnd(i)); m.position.set(x + d * Math.cos(m.userData.a), floor + k * .25 + k * .5 * p * m.userData.r, z + d * Math.sin(m.userData.a)); m.scale.setScalar(Math.max(.001, k * .34 * m.userData.r * (1 - p) * Math.min(1, p * 8))); });
  return q > 0 ? Math.exp(-q * 8) * Math.sin(q * 60) : 0;
}

// ---------- подписи
const font = (px, w = 900) => `${w} ${px}px Rubik`;
function fit(s, max, px, w = 900) { g.font = font(px, w); const m = g.measureText(s).width; return m > max ? px * max / m : px; }
function pop(s, x, y, px, fill, p, o = {}) { // текст выпрыгивает
  if (p <= 0) return; const k = back(p); g.save(); g.translate(x, y); g.scale(k, k); g.rotate((1 - k) * .08); g.font = font(px, o.w); g.textAlign = o.align || 'left'; g.fillStyle = fill;
  if (o.shadow) { g.save(); g.fillStyle = o.shadow; g.fillText(s, px * .05, px * .06); g.restore(); } g.fillText(s, 0, 0); g.restore();
}
function lines(L, y, px, lh, fill, t, t0, t1 = 99, o = {}) {
  const a = 1 - prog(t, t1, t1 + .18); if (a <= 0) return; g.save(); g.globalAlpha = a;
  L.forEach((s, i) => pop(s, 80, y + i * lh, fit(s, 880, px, o.w), fill, prog(t, t0 + i * .1, t0 + i * .1 + .35), o)); g.restore();
}
function head(small, a, b, unit, y, t, t0, t1, color) { // «материал» + цифра, которая набегает до диапазона
  const al = 1 - prog(t, t1, t1 + .18); if (al <= 0 || t < t0) return; g.save(); g.globalAlpha = al;
  pop(small, 80, y, fit(small, 920, 62, 600), C.white, prog(t, t0, t0 + .3), { w: 600 });
  const v = mix(0, a, out(prog(t, t0 + .15, t0 + 1.1))), full = t > b[1], s = (full ? `${spaced(a)}–${spaced(b[0])}` : spaced(v)) + ' ' + unit, big = `${spaced(a)}–${spaced(b[0])} ${unit}`;
  const px = full ? fit(big, 920, 230) : Math.min(230, fit(big, 920, 230) * 1.25); pop(s, 76, y + 175, px, color, full ? .62 + .38 * prog(t, b[1], b[1] + .25) : prog(t, t0 + .1, t0 + .4), { shadow: C.ink }); g.restore();
}

// время: A удар .55 | B рулетка | C топпинг | D пропитка | E металл | F вывод
const tB = 3.0, tC = 6.6, tD = 11.2, tE = 16.6, tF = 22.8;
window.DURATION = 27.6;
window.CUES = { hits: [.55, tC + .45, tD + 1.0, tE + 1.0], ticks: [tB + .3, tC - .1], pops: tiles.map((_, i) => tC + .5 + (i < 25 ? i * .022 : 1.3 + (i - 25) * .022)), trucks: tD + 2.3, wave: tD + 1.0, paint: [tE + 1.3, tE + 3.3], end: tF };
const keys = [ // время, цель x,y,z, ширина кадра в метрах
  [0, 0, 1.6, TZ, 7.5], [tB - .2, 0, 1.6, TZ, 8.4], [tB + .4, 0, .9, TZ, 10], [tC - .1, 0, .9, TZ, 11], [tC + .9, 0, .8, TZ, 16.8], [tD, 0, .8, TZ, 18.2], [tD + 1.0, -1, 3, 1, 56], [tE, -1, 3, 1, 59], [tE + .9, FRX, 8, FRZ, 58], [tF - .1, FRX, 8, FRZ, 56], [tF + 1.1, 0, 4, -19, 114], [40, 0, 4, -19, 111]];
function camera(t, shake) {
  let i = 0; while (i < keys.length - 2 && keys[i + 1][0] <= t) i++; const a = keys[i], b = keys[i + 1], p = (b[0] - a[0]) > 1.6 ? prog(t, a[0], b[0]) : io(prog(t, a[0], b[0]));
  const x = mix(a[1], b[1], p), y = mix(a[2], b[2], p), z = mix(a[3], b[3], p), w = Math.exp(mix(Math.log(a[4]), Math.log(b[4]), p)), h = w * H / W, spin = Math.PI / 4 + .1 * Math.sin(t * .35);
  cam.left = -w / 2; cam.right = w / 2; const lift = (shake * .022 - .074) * w; cam.top = h / 2 + lift; cam.bottom = -h / 2 + lift; // .074: сцена выше центра, низ занят интерфейсом Рилс
  cam.position.set(x + 200 * Math.sin(spin), y + 165, z + 200 * Math.cos(spin)); cam.lookAt(x, y, z); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const r = Math.min(w * .95, 75); Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 420 }); sun.shadow.camera.updateProjectionMatrix(); sun.position.set(x - 60, 150, z + 45); sun.target.position.set(x, 0, z);
}
const project = (x, y, z) => { const v = new THREE.Vector3(x, y, z).project(cam); return [(v.x + 1) * W / 2, (1 - v.y) * H / 2]; };

window.seek = t => {
  t = clamp(t, 0, DURATION);
  const end = t >= tF;
  // гиря 1: сначала одна, потом прыгает на топпинг
  let sh = 0; const kT = 1.5;
  if (t < tC) { sh += drop(W1, t, .55, 0, TZ, 1.35, 0); if (t > tB + .3) { W1.rotation.z = .05 * Math.sin((t - tB) * 22) * prog(t, tB + .3, tB + .7); } else W1.rotation.z = 0; }
  else { W1.rotation.z = 0; const j = prog(t, tC, tC + .22); if (j < 1) { W1.position.y = j * j * 9; } else sh += drop(W1, t, tC + .45, 0, TZ - 4.4, kT, 0); if (j < 1) puffs[0].forEach(m => m.visible = false); }
  tiles.forEach((m, i) => { const t0 = tC + .5 + (i < 25 ? i * .022 : 1.3 + (i - 25) * .022), p = prog(t, t0, t0 + .35); m.visible = p > 0; const k = Math.max(.001, back(p)); m.scale.set(k, k, k); m.position.set(m.userData.x, .15 + 1.6 * Math.sin(p * Math.PI) * (1 - p), m.userData.z + TZ); });
  // фура для масштаба заезжает на 50 м²
  const tr = trucks[0], q0 = out(prog(t, tC + 2.3, tC + 3.3)); tr.visible = t > tC + 2.3; tr.position.set(mix(-34, .3, q0), .3, TZ); tr.scale.setScalar(1);
  // пропитка
  sh += drop(W2, t, tD + 1.0, 0, 0, 4.2, 1); if (t > tD + 2.1 && !end) { const j = prog(t, tD + 2.1, tD + 2.4); W2.position.set(0, j * j * 60, 0); W2.visible = j < 1; }
  if (end) { W2.visible = true; W2.position.set(0, .34 , 0); W2.scale.setScalar(5); }
  slabs.forEach(m => { const r = Math.hypot(m.userData.x, m.userData.z), t0 = tD + 1.0 + r * .032, p = prog(t, t0, t0 + .4); m.visible = p > 0; m.position.set(m.userData.x, .0 + 2.6 * Math.sin(p * Math.PI) * (1 - p * .6), m.userData.z); m.scale.setScalar(Math.max(.001, Math.min(1, p * 2.4))); });
  ring.forEach((m, i) => { const p = back(prog(t, tD + 3.7 + i * .07, tD + 4.1 + i * .07)); m.visible = p > 0; m.scale.set(1, Math.max(.001, p), 1); });
  for (let i = 1; i < 25; i++) { const T = trucks[i], k = i - 1, col = k % 2, row = Math.floor(k / 2), t0 = tD + 2.3 + k * .035, p = prog(t, t0, t0 + .45); T.visible = p > 0 && !end; T.position.set((col ? 1 : -1) * 8.35, .17 + 26 * (1 - p) ** 2, -FZ / 2 + 1.25 + row * 2.5); const s = p < 1 ? 1 : 1 - .12 * Math.exp(-(t - t0 - .45) * 9) * Math.cos((t - t0) * 26); T.scale.set(1, s, 1); }
  // на время сцены с металлом первые две площадки прячутся
  const hide = end ? 1 : 1 - io(prog(t, tE, tE + .7)); if (hide < 1) [...slabs, ...ring, ...trucks, ...tiles, W1].forEach(m => { m.scale.multiplyScalar(Math.max(.001, hide)); if (!hide) m.visible = false; });
  // металл
  const on = t > tE - .2; mPad.visible = frameA.visible = on; const L = 19.5, fr = FRX + mix(-L, L, io(prog(t, tE + 1.3, tE + 3.3)));
  frameB.visible = t > tE + 1.3; cutA.constant = -fr; cutB.constant = fr;
  sh += drop(W3, t, tE + 1.0, FRX + (end ? 0 : -3), FRZ + (end ? 0 : 19), end ? 5 : 3.6, 2); if (end) { W3.position.set(FRX, 12.5, FRZ); W3.scale.setScalar(5); }
  if (t < tC && t > tB) puffs[0].forEach(m => m.visible = false);
  if (end) { W1.visible = true; W1.position.set(-14, 0, TZ); W1.scale.setScalar(5); W1.rotation.z = 0; tr.visible = false; }
  [[-9, 0, TZ], [tC + .45, 0, TZ - 4.4], [tD + 1.0, 0, 0], [tE + 1.0, FRX - 3, FRZ + 19], [tF, 0, -26]].forEach(([t0, x, z], i) => { const p = prog(t, t0, t0 + .7), m = floors[i]; m.visible = p > 0; m.position.x = x; m.position.z = z; m.scale.setScalar(Math.max(.01, 260 * p ** 2.2)); });
  grid1.material.opacity = .2 * (1 - prog(t, tD + .3, tD + .9)); grid1.position.z = TZ + .5; grid1.visible = t < tD + 1;
  camera(t, sh); R.render(S, cam);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(R.domElement, 0, 0);

  // A
  lines(['На сколько', 'метров', 'хватит?'], 360, 150, 150, C.white, t, .75, tB - .15, { shadow: C.ink });
  // B: рулетка, которую зритель останавливает пальцем
  if (t > tB && t < tC) {
    const a = 1 - prog(t, tC - .2, tC), vals = [50, 300, 1300, 10, 800, 25, 500, 1000, 100, 3000, 25, 650]; g.save(); g.globalAlpha = a;
    const k = back(prog(t, tB, tB + .35)), x = (t - tB) * 9, n = Math.floor(x), f = x - n; g.translate(540, 470); g.scale(k, k);
    g.fillStyle = C.ink; g.beginPath(); g.roundRect(-460, -160, 920, 330, 60); g.fill(); g.fillStyle = C.yellow; g.beginPath(); g.roundRect(-460, -178, 920, 330, 60); g.fill();
    g.save(); g.beginPath(); g.rect(-450, -170, 900, 314); g.clip(); g.fillStyle = C.ink; g.textAlign = 'center'; g.font = font(215); const e = io(clamp(f / .45));
    for (const [d, i] of [[e * 330 - 330, n + 1], [e * 330, n]]) g.fillText(spaced(vals[i % vals.length]) + ' м²', 0, 62 + d); g.restore(); g.restore();
    lines(['Нажмите на паузу', 'и поймайте свой ответ'], 1375, 84, 94, C.white, t, tB + .2, tC - .2, { shadow: C.ink });
  }
  // C, D, E
  head('Топпинг для пола, 4–8 кг/м²', 25, [50, tC + 1.9], 'м²', 300, t, tC + .5, tD, C.yellow);
  lines(['Одна фура, и место', 'закончилось'], 1375, 84, 94, C.white, t, tC + 3.0, tD, { shadow: C.ink });
  head('Полипласт Грунт-УР, 150–200 г/м²', 1000, [1300, tD + 4.0], 'м²', 300, t, tD + 1.1, tE, C.mint);
  lines(['А тут их встанет 24.', 'И это в один слой'], 1385, 84, 94, C.white, t, tD + 3.1, tE, { shadow: C.ink });
  head('АНТИКОР СПРИНТ, 150–250 г/м²', 800, [1300, tE + 2.4], 'м²', 300, t, tE + 1.1, tF, C.yellow);
  lines(['А это металл,', 'один слой'], 1395, 84, 94, C.white, t, tE + 1.5, tE + 3.25, { shadow: C.ink });
  lines(['Но слоёв нужно 2–3.', 'Выйдет 270–650 м²'], 1395, 84, 94, C.white, t, tE + 3.5, tF, { shadow: C.ink });
  // F
  if (end) {
    lines(['Вес один.', 'Метры разные'], 340, 124, 128, C.white, t, tF + .3, 99, { shadow: C.ink });
    lines(['Смотрите на расход:', 'он в паспорте материала'], 1360, 74, 84, C.yellow, t, tF + 1.7, 99);
    g.textAlign = 'center'; [[-14, 13.5, TZ, 'топпинг'], [0, 13.5, 0, 'пропитка'], [FRX, 25, FRZ, 'металл']].forEach(([x, y, z, s], i) => { const p = back(prog(t, tF + 1.0 + i * .2, tF + 1.35 + i * .2)); if (p <= 0) return; const [u, v] = project(x, y, z); g.save(); g.translate(u, v); g.scale(p, p); g.font = font(44); const w = g.measureText(s).width + 48; g.fillStyle = C.white; g.beginPath(); g.roundRect(-w / 2, -56, w, 72, 36); g.fill(); g.beginPath(); g.moveTo(-14, 12); g.lineTo(14, 12); g.lineTo(0, 32); g.fill(); g.fillStyle = C.ink; g.fillText(s, 0, -4); g.restore(); });
    const l = out(prog(t, tF + 2.2, tF + 2.6)); g.globalAlpha = l; g.drawImage(logo, 80, 1490, 210, 230 * logo.height / logo.width); g.globalAlpha = 1;
  }
};
const logo = new Image();
window.ready = Promise.all([document.fonts.load('900 50px Rubik', 'Жa²'), document.fonts.load('600 50px Rubik', 'Жa²'), new Promise(r => { logo.onload = r; logo.src = 'logo-white.svg'; })]).then(() => {
  W1 = makeWeight(); W2 = makeWeight(); W3 = makeWeight(); trucks = [...Array(25)].map((_, i) => makeTruck([C.coral, C.yellow, '#8E7BFF'][i % 3]));
});
