import * as THREE from 'three';
import { WebGLPathTracer } from 'three-gpu-pathtracer';
import { ImprovedNoise } from 'three/examples/jsm/math/ImprovedNoise.js';
import { SimplexNoise } from 'three/examples/jsm/math/SimplexNoise.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const sx = new SimplexNoise({ random: rnd });
const pn = new ImprovedNoise(); // domínio girado para não alinhar com os eixos
const n3 = (x, y, z) => 1.25 * pn.noise(.36 * x + .48 * y - .8 * z + 31.7, -.8 * x + .6 * y + 57.3, .48 * x + .64 * y + .6 * z + 12.9);
const fbm = (x, y, z, o) => { let a = .5, s = 0; for (let i = 0; i < o; i++) { s += a * n3(x, y, z); x *= 2.03; y *= 2.03; z *= 2.03; a *= .5; } return s; };
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const R = 10, V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------- materiais
const M = (color, rough, metal = 0, extra = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: metal, ...extra });
const mat = {
  suit: M('#d5dbe6', .78), joint: M('#7c8798', .7), dark: M('#141b2b', .45, .3), steel: M('#a9b6c9', .28, 1), gun: M('#39445a', .38, 1),
  hull: M('#dfe6f0', .3, .35, { clearcoat: .6, clearcoatRoughness: .2 }), navy: M('#0c2a6e', .3, .4, { clearcoat: .8, clearcoatRoughness: .12 }),
  visor: M('#0a1e4a', .04, 1), glass: M('#0b1730', .08, .9),
};
const glow = (c, i) => new THREE.MeshStandardMaterial({ color: '#000', emissive: c, emissiveIntensity: i });
const trace = glow('#3f8cff', 7), node = glow('#a8d4ff', 9);

// ---------- terreno da lua
const craters = [];
const addC = (x, z, r, d) => craters.push({ c: dirXZ(x, z), r, d });
function dirXZ(x, z) { return V(x, Math.sqrt(Math.max(0, R * R - x * x - z * z)), z).normalize(); }
addC(-.2, 5.2, 1.25, .34); addC(5.9, 4.6, 1.6, .42); addC(-5.4, 4.8, 1.75, .45); addC(2.4, 7.2, 1.0, .28); addC(-2.5, 7.8, 1.3, .33); addC(6.8, .9, .8, .2); addC(-7.6, 1.8, 1.0, .25);
for (let i = 0; i < 260; i++) { const a = rnd() * 6.283, th = Math.acos(1 - rnd() * 1.05), r = .07 + .5 * Math.pow(rnd(), 3.2); craters.push({ c: V(Math.sin(th) * Math.cos(a), Math.cos(th), Math.sin(th) * Math.sin(a)), r, d: r * .25 }); }
const flats = [[3.7, 0.9, 2.5], [-.95, 1.8, 1.2], [-4.4, 1.2, 1.5]].map(([x, z, r]) => ({ c: dirXZ(x, z), r }));
function height(d) {
  let f = 1; for (const q of flats) { f = Math.min(f, ss(q.r * .75, q.r * 1.5, d.distanceTo(q.c) * R)); }
  let h = fbm(d.x * 2.1, d.y * 2.1, d.z * 2.1, 4) * .42 * (.25 + .75 * f) + fbm(d.x * 10, d.y * 10, d.z * 10, 5) * .085 * (.35 + .65 * f);
  for (const k of craters) { const t = d.distanceTo(k.c) * R / k.r; if (t > 1.9) continue;
    const w = k.r > .6 ? 1 : f; const bowl = t < 1 ? -(1 - t * t) * k.d : 0; const rim = Math.exp(-Math.pow((t - 1.02) / .24, 2)) * k.d * .42; h += (bowl + rim) * w; }
  h += n3(d.x * 55, d.y * 55, d.z * 55) * .009 + n3(d.x * 130, d.y * 130, d.z * 130) * .006;
  return h;
}
const ground = (x, z, up = 0) => { const d = dirXZ(x, z); return d.multiplyScalar(R + height(d.clone()) + up).add(V(0, -R, 0)); };
const flatY = (x, z) => ground(x, z).y;

function moon(NT = 860, NP = 1700) {
  const pos = new Float32Array((NT + 1) * (NP + 1) * 3), col = new Float32Array(pos.length), idx = [];
  const d = V(); let p = 0;
  for (let i = 0; i <= NT; i++) { 
    for (let j = 0; j <= NP; j++) { const jt = i && j % NP ? Math.random() * .9 - .45 : 0, ja = i && j % NP ? Math.random() * .9 - .45 : 0, th = Math.pow((i + jt) / NT, .9) * Math.PI * .8, a = ((j % NP) + ja) / NP * Math.PI * 2; d.set(Math.sin(th) * Math.cos(a), Math.cos(th), Math.sin(th) * Math.sin(a));
      const h = height(d), r = R + h; pos[p] = d.x * r; pos[p + 1] = d.y * r - R; pos[p + 2] = d.z * r;
      const t = .36 + fbm(d.x * 3.2 + 9, d.y * 3.2, d.z * 3.2, 4) * .26 + h * .1 + n3(d.x * 60, d.y * 60, d.z * 60) * .03;
      col[p] = t * .84; col[p + 1] = t * .95; col[p + 2] = t * 1.2; p += 3; } }
  for (let i = 0; i < NT; i++) for (let j = 0; j < NP; j++) { const a = i * (NP + 1) + j, b = a + NP + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
}
const TR = [5, 4.1, 3.3, 2.1, 2.7, -3.6, -.6, -1.5, -6.6, -1.05, -3];
function rocks(group) {
  for (let i = 0; i < 190; i++) { const x = (rnd() - .5) * 16, z = -1 + rnd() * 9; if (x * x + z * z > 86) continue;
    if (Math.hypot(x - 3.7, z - .9) < 2.5 || Math.hypot(x + 4.4, z - 1.2) < 1 || Math.hypot(x + .95, z - 1.8) < .9 || (z > 1.4 && z < 4 && x > -5 && x < 3) || (z > 2 && z < 7.6 && TR.some(t => Math.abs(x - t) < .45)) || (x > 4.4 && z > 2.4 && z < 4.6)) continue;
    const s = .03 + .26 * Math.pow(rnd(), 5); let g = mergeVertices(new THREE.IcosahedronGeometry(1, 5).deleteAttribute('normal').deleteAttribute('uv')); const q = g.attributes.position, o = rnd() * 90;
    for (let k = 0; k < q.count; k++) { const v = V().fromBufferAttribute(q, k); v.multiplyScalar(1 + fbm(v.x * 1.3 + o, v.y * 1.3, v.z * 1.3, 3) * .55); q.setXYZ(k, v.x, v.y * .72, v.z); }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, M('#a4adbb', 1)); m.position.copy(ground(x, z, s * .1)); m.rotation.set(rnd() * 6, rnd() * 6, rnd()); m.scale.setScalar(s); group.add(m); }
}

// ---------- utilitários de forma
const add = (g, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; };
function limb(g, a, b, r1, r2, m) { const d = b.clone().sub(a), L = d.length(); const o = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, L, 40), m); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); g.add(o); for (const [p, r] of [[a, r1], [b, r2]]) add(g, new THREE.SphereGeometry(r, 36, 24), m, p.x, p.y, p.z); return o; }
function cuff(g, a, b, t, r, w, m) { const d = b.clone().sub(a); const o = new THREE.Mesh(new THREE.TorusGeometry(r, w, 14, 44), m); o.position.copy(a).addScaledVector(d, t); o.quaternion.setFromUnitVectors(V(0, 0, 1), d.normalize()); g.add(o); }
const rod = (g, a, b, r, m) => { const d = b.clone().sub(a); const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 12), m); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); g.add(o); };

// ---------- astronauta (altura ~2.6, olhando para -x)
function astronaut() {
  const g = new THREE.Group(), s = mat.suit, j = mat.joint;
  // pernas
  for (const [z, fx, kx] of [[.2, -.2, -.2], [-.2, .22, .06]]) {
    const hip = V(.02, 1.05, z), knee = V(kx, .6, z * 1.1), foot = V(fx, .16, z * 1.12);
    limb(g, hip, knee, .2, .165, s); limb(g, knee, foot, .165, .145, s); cuff(g, hip, knee, .82, .168, .022, j); cuff(g, knee, foot, .3, .16, .018, j); cuff(g, knee, foot, .86, .155, .026, j);
    add(g, new RoundedBoxGeometry(.46, .2, .27, 6, .085), s, fx - .07, .1, z * 1.12); add(g, new RoundedBoxGeometry(.49, .07, .29, 4, .03), j, fx - .07, .03, z * 1.12);
  }
  // tronco
  const t = add(g, new THREE.CapsuleGeometry(.33, .42, 16, 48), s, 0, 1.42, 0); t.scale.set(.88, 1, 1.12);
  add(g, new THREE.TorusGeometry(.3, .035, 14, 60), j, 0, 1.12, 0, Math.PI / 2).scale.set(.95, 1.18, 1);
  // mochila
  add(g, new RoundedBoxGeometry(.34, .98, .72, 8, .09), s, .42, 1.56, 0); add(g, new RoundedBoxGeometry(.06, .5, .5, 5, .025), j, .6, 1.62, 0); add(g, new RoundedBoxGeometry(.3, .14, .6, 5, .05), j, .42, 2.08, 0);
  add(g, new THREE.BoxGeometry(.012, .035, .3), node, .636, 1.76, 0); add(g, new THREE.BoxGeometry(.2, .025, .012), node, .42, 1.82, .366);
  // painel do peito
  add(g, new RoundedBoxGeometry(.16, .24, .36, 5, .04), j, -.31, 1.46, 0); add(g, new THREE.BoxGeometry(.01, .05, .2), node, -.396, 1.5, 0); for (const z of [-.09, 0, .09]) add(g, new THREE.CylinderGeometry(.022, .022, .03, 20), mat.steel, -.395, 1.4, z, 0, 0, Math.PI / 2);
  // capacete
  add(g, new THREE.TorusGeometry(.27, .045, 16, 60), mat.steel, -.02, 1.88, 0, Math.PI / 2);
  add(g, new THREE.SphereGeometry(.37, 64, 48), s, 0, 2.17, 0);
  const v = add(g, new THREE.SphereGeometry(.345, 64, 48), mat.visor, -.075, 2.17, .035); v.scale.set(1, .84, .93);
  const rim = add(g, new THREE.TorusGeometry(.305, .03, 16, 64), j, -.17, 2.17, .035, 0, Math.PI / 2 + .02, 0); rim.scale.set(.98, .9, 1);
  for (const z of [.37, -.37]) { add(g, new THREE.CylinderGeometry(.085, .085, .06, 32), j, .03, 2.17, z, Math.PI / 2); } add(g, new THREE.CylinderGeometry(.03, .03, .07, 20), node, .03, 2.17, .375, Math.PI / 2);
  // braços: o da frente toca a tela, o outro segura um tablet
  const arm = (a, b, c) => { limb(g, a, b, .145, .12, s); limb(g, b, c, .12, .1, s); cuff(g, a, b, .75, .128, .02, j); cuff(g, b, c, .25, .12, .016, j); cuff(g, b, c, .84, .108, .026, mat.steel); const d = c.clone().sub(b).normalize(); const h = c.clone().addScaledVector(d, .1); add(g, new THREE.SphereGeometry(.105, 32, 24), j, h.x, h.y, h.z).scale.set(1.15, .95, .8); return { h, d }; };
  const q = arm(V(-.05, 1.7, -.38), V(-.42, 1.52, -.5), V(-.8, 1.9, -.42)); limb(g, q.h, q.h.clone().addScaledVector(q.d, .2), .034, .026, j);
  const w = arm(V(-.05, 1.7, .38), V(-.06, 1.27, .56), V(-.44, 1.3, .48)); limb(g, w.h, w.h.clone().add(V(-.08, .06, 0)), .035, .03, j);
  // mangueiras
  for (const z of [.2, -.2]) { const c = new THREE.CatmullRomCurve3([V(.3, 1.3, z * 1.8), V(0, 1.22, z * 2.1), V(-.28, 1.34, z * 1.1)]); add(g, new THREE.TubeGeometry(c, 40, .028, 12), mat.gun); }
  return g;
}

// ---------- telas
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function uiTex(kind, W, H) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); const u = H / 100;
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0b1a3e'); g.addColorStop(1, '#071029'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  const F = (col, x, y, w, h, r = 1.2) => { c.fillStyle = col; rr(c, x * u, y * u, w * u, h * u, r * u); c.fill(); };
  const wU = W / u;
  if (kind === 'site') {
    F('#12275a', 0, 0, wU, 10, 0); for (let i = 0; i < 3; i++) { c.fillStyle = '#5d86cf'; c.beginPath(); c.arc((6 + i * 5) * u, 5 * u, 1.4 * u, 0, 7); c.fill(); } F('#1d3a7d', 26, 2.6, wU - 50, 4.8, 2.4);
    F('#e8f0ff', 8, 20, 9, 4, 1); for (let i = 0; i < 3; i++) F('#6f93d6', wU - 62 + i * 14, 21, 9, 2, 1); F('#2563eb', wU - 20, 19, 13, 6, 3);
    F('#f2f6ff', 8, 35, 58, 7, 1.4); F('#f2f6ff', 8, 45, 46, 7, 1.4); F('#7f9fd9', 8, 57, 50, 2.4); F('#7f9fd9', 8, 62, 42, 2.4); F('#2f74ff', 8, 70, 26, 9, 2);
    const ig = c.createLinearGradient(80 * u, 33 * u, wU * u, 82 * u); ig.addColorStop(0, '#2f6dff'); ig.addColorStop(1, '#0d2a78'); c.fillStyle = ig; rr(c, 82 * u, 33 * u, (wU - 90) * u, 48 * u, 3 * u); c.fill();
    c.save(); rr(c, 82 * u, 33 * u, (wU - 90) * u, 48 * u, 3 * u); c.clip(); c.fillStyle = '#8fb8ff'; c.beginPath(); c.arc((wU - 24) * u, 46 * u, 5.5 * u, 0, 7); c.fill(); c.fillStyle = '#0a1f5c'; c.beginPath(); c.moveTo(80 * u, 82 * u); c.lineTo(100 * u, 58 * u); c.lineTo(114 * u, 70 * u); c.lineTo(130 * u, 52 * u); c.lineTo(160 * u, 82 * u); c.fill(); c.restore();
    for (let i = 0; i < 3; i++) F('#142c66', 8 + i * (wU - 16) / 3, 88, (wU - 16) / 3 - 4, 14, 2);
  } else if (kind === 'app') {
    F('#e8f0ff', 5, 9, 18, 3); F('#7f9fd9', 5, 14, 12, 1.8); c.fillStyle = '#4d86ff'; c.beginPath(); c.arc((wU - 9) * u, 11.5 * u, 3.6 * u, 0, 7); c.fill();
    F('#2563eb', 5, 21, wU - 10, 20, 3); F('#cfe0ff', 9, 26, 12, 2); F('#ffffff', 9, 31, 22, 4.4);
    for (let i = 0; i < 4; i++) { F('#12275a', 5, 46 + i * 10.5, wU - 10, 8.6, 2); F(i % 2 ? '#3b7bff' : '#86b2ff', 7.5, 48 + i * 10.5, 4.6, 4.6, 1.6); F('#c9dafb', 15, 48.4 + i * 10.5, 14 - i, 1.8); F('#5d7fc0', 15, 51.4 + i * 10.5, 10 + i, 1.4); }
    F('#0f2250', 5, 89.5, wU - 10, 7.5, 3.6); for (let i = 0; i < 4; i++) { c.fillStyle = i ? '#4a6db3' : '#a9ccff'; c.beginPath(); c.arc((11 + i * (wU - 22) / 3) * u, 93.2 * u, 1.6 * u, 0, 7); c.fill(); }
  } else {
    F('#0f2250', 0, 0, 20, 100, 0); for (let i = 0; i < 6; i++) F(i === 1 ? '#3b7bff' : '#2a4a8d', 6, 10 + i * 12, 8, 5, 1.6);
    F('#e8f0ff', 27, 8, 30, 4); for (let i = 0; i < 3; i++) { const w = (wU - 34) / 3; F('#12275a', 27 + i * w, 18, w - 4, 18, 2); F('#7f9fd9', 30 + i * w, 22, w * .4, 2); F('#f2f6ff', 30 + i * w, 27, w * .55, 4.6); }
    F('#12275a', 27, 41, wU - 34, 32, 2); c.strokeStyle = '#6ba4ff'; c.lineWidth = 1.5 * u; c.lineJoin = 'round'; c.beginPath(); const pts = [66, 61, 63, 55, 57, 50, 52, 46]; pts.forEach((y, i) => c[i ? 'lineTo' : 'moveTo']((31 + i * (wU - 43) / 7) * u, y * u)); c.stroke(); c.lineTo((wU - 12) * u, 72 * u); c.lineTo(31 * u, 72 * u); c.globalAlpha = .28; c.fillStyle = '#2f74ff'; c.fill(); c.globalAlpha = 1;
    for (let i = 0; i < 3; i++) { F('#c9dafb', 27, 79 + i * 6.4, 24 - i * 3, 2); F('#2a4a8d', 60, 79 + i * 6.4, wU - 68, 2); F('#4d8bff', 60, 79 + i * 6.4, (wU - 68) * [.8, .62, .46][i], 2); }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.flipY = true; return t;
}
function screen(kind, w, h, tw, th) {
  const g = new THREE.Group(); const t = uiTex(kind, tw, th);
  add(g, new RoundedBoxGeometry(w + .1, h + .1, .07, 8, .034), mat.gun);
  const p = add(g, new THREE.PlaneGeometry(w, h), new THREE.MeshPhysicalMaterial({ color: '#000', roughness: .25, emissive: '#fff', emissiveMap: t, emissiveIntensity: 1.7 }), 0, 0, .0365);
  return g;
}

// ---------- foguete (lançador: corpo central e dois propulsores)
const ogive = (r, y0, h, e = 0, from = 0) => { const p = []; for (let i = 0; i <= 48; i++) { const t = from + (1 - from) * i / 48; p.push(new THREE.Vector2(r * Math.pow(Math.max(0, 1 - Math.pow(t, 2)), .78) + (t < 1 ? e : 0), y0 + t * h)); } return p; };
function engine(g, x, z, s, y) { const bell = [[.07, .3], [.085, .22], [.14, .12], [.185, 0]].map(([a, b]) => new THREE.Vector2(a * s, b * s)); const m = mat.gun.clone(); m.side = THREE.DoubleSide; add(g, new THREE.LatheGeometry(new THREE.SplineCurve(bell).getPoints(24), 56), m, x, y, z); add(g, new THREE.TorusGeometry(.185 * s, .011, 10, 48), mat.steel, x, y, z, Math.PI / 2); }
function rocket(logoTex) {
  const g = new THREE.Group();
  const tube = (r, y, h, m, e = 0, x = 0) => add(g, new THREE.CylinderGeometry(r + e, r + e, h, 144, 1, true), m, x, y + h / 2, 0);
  // corpo central
  const r = .6; tube(r, .55, 4.75, mat.hull); add(g, new THREE.CylinderGeometry(r, r * .96, .06, 96), mat.gun, 0, .53, 0);
  const fr = .68; add(g, new THREE.LatheGeometry([[r, 5.2], [fr, 5.38], [fr, 6.25]].map(([a, b]) => new THREE.Vector2(a, b)), 144), mat.hull);
  add(g, new THREE.LatheGeometry(ogive(fr, 6.25, 1.65), 144), mat.hull); add(g, new THREE.LatheGeometry(ogive(fr, 6.25, 1.65, .005, .74), 120), mat.navy);
  tube(r, 4.72, .42, mat.navy, .006); tube(r, 5.16, .02, trace, .012); tube(r, 1.0, .02, trace, .012); tube(r, .58, .4, mat.navy, .006);
  for (const y of [1.7, 2.3, 4.2]) tube(r, y, .012, mat.gun, .004); tube(fr, 5.8, .01, mat.gun, .004);
  add(g, new THREE.BoxGeometry(.07, 3.9, .05), mat.steel, Math.sin(.95) * (r + .01), 2.7, Math.cos(.95) * (r + .01), 0, .95, 0);
  for (const [x, z] of [[0, 0], [.3, .12], [-.3, .12], [0, .32], [.2, -.25], [-.2, -.25]]) engine(g, x, z, .95, .2);
  // propulsores laterais
  for (const k of [-1, 1]) { const x = k * 1.03, b = .4;
    tube(b, .5, 3.35, mat.hull, 0, x); add(g, new THREE.CylinderGeometry(b, b * .96, .06, 80), mat.gun, x, .48, 0); add(g, new THREE.LatheGeometry(ogive(b, 3.85, .95), 120), mat.hull, x); add(g, new THREE.LatheGeometry(ogive(b, 3.85, .95, .005, .62), 100), mat.navy, x);
    tube(b, .52, .46, mat.navy, .006, x); tube(b, 1.0, .018, trace, .011, x); for (const y of [1.75, 2.75, 3.7]) tube(b, y, .012, mat.gun, .004, x);
    for (const [a, c] of [[0, .2], [.18, -.1], [-.18, -.1]]) engine(g, x + a, c, .8, .2);
    for (const y of [.9, 3.55]) for (const z of [-.16, .16]) rod(g, V(k * .5, y, z), V(k * .72, y, z), .03, mat.steel);
    const sh = new THREE.Shape(); sh.moveTo(0, 1.5); sh.lineTo(.42, .72); sh.lineTo(.42, .36); sh.lineTo(0, .5); sh.closePath(); const fg = new THREE.ExtrudeGeometry(sh, { depth: .035, bevelEnabled: true, bevelSize: .014, bevelThickness: .012, bevelSegments: 4 }); fg.translate(b - .03, 0, -.0175);
    for (const a of k > 0 ? [0, 1.15, -1.15] : [Math.PI, Math.PI - 1.15, Math.PI + 1.15]) { const p = new THREE.Group(); p.position.x = x; p.rotation.y = a; add(p, fg, mat.navy); g.add(p); } }
  // logo VX no casco
  const lw = .8, lg = new THREE.PlaneGeometry(lw, lw * 1054 / 868, 60, 1), q = lg.attributes.position; for (let i = 0; i < q.count; i++) { const a = q.getX(i) / r + .08; q.setXYZ(i, Math.sin(a) * (r + .014), q.getY(i) + 3.35, Math.cos(a) * (r + .014)); } lg.computeVertexNormals();
  g.add(new THREE.Mesh(lg, new THREE.MeshStandardMaterial({ map: logoTex, transparent: true, alphaTest: .5, roughness: .35, metalness: .1, side: THREE.FrontSide })));
  return g;
}
function pad() {
  const g = new THREE.Group();
  add(g, new THREE.CylinderGeometry(2.0, 2.2, .24, 96), mat.gun, 0, 0, 0); add(g, new THREE.CylinderGeometry(1.8, 1.8, .05, 96), mat.dark, 0, .11, 0);
  add(g, new THREE.TorusGeometry(1.88, .026, 12, 160), trace, 0, .13, 0, Math.PI / 2); add(g, new THREE.TorusGeometry(1.0, .016, 12, 100), trace, 0, .138, 0, Math.PI / 2);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; add(g, new THREE.BoxGeometry(.34, .03, .05), mat.steel, Math.cos(a) * 1.45, .145, Math.sin(a) * 1.45, 0, -a, 0); }
  for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + .12 + i * Math.PI / 2; add(g, new RoundedBoxGeometry(.2, .22, .2, 4, .03), mat.steel, Math.cos(a) * 1.5, .22, -Math.sin(a) * 1.5, 0, a, 0); }
  for (const [x, z] of [[-1.5, .1], [1.5, .1], [-.52, .62], [.52, .62], [-1.03, -.5], [1.03, -.5]]) { add(g, new RoundedBoxGeometry(.2, .52, .2, 4, .03), mat.steel, x, .38, z); add(g, new RoundedBoxGeometry(.3, .08, .3, 4, .02), mat.gun, x, .17, z); }
  // torre de serviço, atrás e à direita
  const tx = 1.45, tz = -1.45, w = .3, top = 6.1; const cs = [[-w, -w], [w, -w], [w, w], [-w, w]].map(([a, b]) => [tx + a, tz + b]);
  for (const [x, z] of cs) rod(g, V(x, 0, z), V(x, top, z), .032, mat.steel); const n = 11;
  for (let k = 0; k <= n; k++) { const y = k * top / n; for (let i = 0; i < 4; i++) { const a = cs[i], b = cs[(i + 1) % 4]; rod(g, V(a[0], y, a[1]), V(b[0], y, b[1]), .018, mat.steel); if (k < n) rod(g, V(a[0], y, a[1]), V(b[0], y + top / n, b[1]), .013, mat.gun); } }
  add(g, new RoundedBoxGeometry(.74, .08, .74, 4, .02), mat.gun, tx, top, tz); rod(g, V(tx, top, tz), V(tx, top + .55, tz), .014, mat.steel); add(g, new THREE.SphereGeometry(.045, 24, 16), node, tx, top + .56, tz);
  for (const y of [4.45, 5.6]) { const e = V(.5, y, -.45), s = V(tx - w, y, tz + w); rod(g, s, e, .04, mat.steel); rod(g, s.clone().add(V(0, -.3, 0)), e, .02, mat.gun); add(g, new RoundedBoxGeometry(.1, .24, .22, 4, .02), mat.gun, e.x + .06, e.y, e.z); }
  return g;
}

// ---------- trilhas do logo sobre o chão
function traces(group) {
  const line = (pts, r = .026) => { const c = []; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .07); for (let k = 0; k < n; k++) c.push(ground(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, .022)); } c.push(ground(...pts.at(-1), .022)); for (let it = 0; it < 14; it++) { const y = c.map(v => v.y); for (let i = 1; i < c.length - 1; i++) c[i].y = (y[i - 1] + y[i] * 2 + y[i + 1]) / 4; } for (const v of c) { const g0 = v.y; v.y += .035; const n = v.clone().add(V(0, R, 0)); const top = R + height(n.clone().normalize()) + .03; if (n.length() < top) v.copy(n.setLength(top).add(V(0, -R, 0))); } const cr = new THREE.CatmullRomCurve3(c); add(group, new THREE.TubeGeometry(cr, c.length * 2, r, 10), trace); };
  const dot = (x, z, r = .12) => { const p = ground(x, z, .03), n = dirXZ(x, z); const t = add(group, new THREE.TorusGeometry(r, .028, 14, 48), mat.steel, p.x, p.y, p.z); t.quaternion.setFromUnitVectors(V(0, 0, 1), n); const d = add(group, new THREE.CylinderGeometry(r * .78, r * .78, .03, 40), node, p.x, p.y, p.z); d.quaternion.setFromUnitVectors(V(0, 1, 0), n); };
  line([[-4.1, 1.9], [-3.4, 2.75], [.5, 2.75], [1.2, 2.05], [1.9, 1.6]]); line([[-4.4, 1.9], [-3.5, 3.1], [.85, 3.1], [1.6, 2.35], [2.25, 2.2]]); line([[-4.7, 1.9], [-3.65, 3.45], [1.2, 3.45], [2.0, 2.65], [2.7, 2.6]]);
  line([[4.1, 2.5], [4.1, 3.9], [5.0, 4.9], [5.0, 6.2]], .032); dot(5.0, 6.35, .15); line([[3.3, 2.5], [3.3, 4.4], [2.1, 5.7], [2.1, 7.0]], .032); dot(2.1, 7.15, .15); line([[4.6, 2.4], [5.9, 3.7], [7.2, 3.7]], .032); dot(7.35, 3.7, .13);
  line([[-2.6, 3.45], [-3.6, 4.5], [-3.6, 6.3]], .032); dot(-3.6, 6.45, .15); line([[-.6, 3.45], [-.6, 4.9], [-1.5, 5.9], [-1.5, 7.2]], .032); dot(-1.5, 7.35, .15); line([[-5.0, 1.9], [-6.6, 3.2], [-6.6, 4.7]], .032); dot(-6.6, 4.85, .13);
}
function consoleBase() { // projetor das telas
  const g = new THREE.Group(); add(g, new THREE.CylinderGeometry(.62, .74, .2, 8), mat.gun); add(g, new THREE.CylinderGeometry(.5, .5, .05, 64), mat.dark, 0, .11, 0); add(g, new THREE.TorusGeometry(.42, .022, 12, 80), trace, 0, .14, 0, Math.PI / 2); add(g, new THREE.CylinderGeometry(.16, .2, .1, 48), node, 0, .15, 0); return g;
}

// ---------- planetas
function planet(kind) {
  const g = new THREE.Group(); const cv = document.createElement('canvas'); cv.width = 1400; cv.height = 700; const c = cv.getContext('2d'), im = c.createImageData(1400, 700);
  const P = { ring: [[176, 196, 232], [92, 118, 170], [214, 226, 246]], gas: [[38, 84, 190], [14, 34, 96], [112, 160, 240]], rock: [[120, 132, 154], [62, 72, 92], [168, 180, 200]] }[kind];
  for (let y = 0; y < 700; y++) for (let x = 0; x < 1400; x++) { const a = x / 1400 * 6.283, b = y / 700 * 3.1416, X = Math.sin(b) * Math.cos(a), Z = Math.sin(b) * Math.sin(a), Y = Math.cos(b); let t;
    if (kind === 'rock') t = .5 + fbm(X * 2.6, Y * 2.6, Z * 2.6, 6) * 1.1; else { const w = fbm(X * 2, Y * 4, Z * 2, 5) * .16; t = .5 + .5 * Math.sin((Y + w) * (kind === 'gas' ? 13 : 19) + Math.sin(Y * 7) * 1.4) * (.6 + .4 * n3(Y * 5, 2, 1)); t = t * .8 + .1 + fbm(X * 5, Y * 22, Z * 5, 4) * .14; }
    t = Math.min(1, Math.max(0, t)); const i = (y * 1400 + x) * 4; for (let k = 0; k < 3; k++) im.data[i + k] = t < .5 ? P[1][k] + (P[0][k] - P[1][k]) * t * 2 : P[0][k] + (P[2][k] - P[0][k]) * (t - .5) * 2; im.data[i + 3] = 255; }
  c.putImageData(im, 0, 0); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
  add(g, new THREE.SphereGeometry(1, 160, 100), new THREE.MeshStandardMaterial({ map: tx, roughness: 1 }));
  if (kind === 'ring') for (let i = 0; i < 46; i++) { const r = 1.36 + i * .021; if (i > 25 && i < 30) continue; const k = .35 + .65 * Math.abs(n3(i * .35, 3, 4)); const m = new THREE.Mesh(new THREE.RingGeometry(r, r + .017, 220), new THREE.MeshStandardMaterial({ color: new THREE.Color('#b8cbee').multiplyScalar(k), roughness: 1, side: THREE.DoubleSide })); m.rotation.x = Math.PI / 2; g.add(m); }
  g.rotation.set(kind === 'ring' ? .36 : .1, .4, kind === 'ring' ? -.36 : -.2); return g;
}

// ---------- render
const env = () => { const w = 64, h = 32, d = new Float32Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = y / h, i = (y * w + x) * 4, b = .05 + .5 * Math.exp(-Math.pow((v - .5) / .16, 2)); d[i] = b * .12; d[i + 1] = b * .28; d[i + 2] = b * .95; d[i + 3] = 1; } const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = THREE.RepeatWrapping; t.needsUpdate = true; return t; };
window.renderScene = async (what0, W, H, samples) => { const emit = what0.endsWith('-e'), what = what0.replace('-e', '');
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false, preserveDrawingBuffer: true, premultipliedAlpha: true }); renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.setClearColor(0, 0); document.body.replaceChildren(renderer.domElement);
  const sc = new THREE.Scene(); sc.background = null; sc.environment = env(); sc.environmentIntensity = .5;
  const area = (c, i, w, h, p, t) => { const l = new THREE.RectAreaLight(c, i, w, h); l.position.copy(p); l.lookAt(t); sc.add(l); };
  let cam;
  if (what === 'moon' || what === 'rocket') {
    cam = new THREE.PerspectiveCamera(1, W / H, 1, 300); const tgt = V(-.2, -.2, 0), el = 13 * Math.PI / 180, D = 70; cam.position.set(0, tgt.y + Math.sin(el) * D, Math.cos(el) * D); cam.lookAt(tgt); const widthU = 21.4; cam.fov = 2 * Math.atan(widthU * H / W / 2 / D) * 180 / Math.PI; cam.updateProjectionMatrix();
    area('#eaf1ff', 62, 5, 5, V(21, 15, 11), V(0, 0, 1)); area('#2f6dff', 30, 8, 8, V(-19, 8, -15), V(0, 0, 0)); area('#7fb0ff', 12, 8, 8, V(15, 6, -18), V(2, 2, 0));
    const rk = async () => { const t = await new THREE.TextureLoader().loadAsync('simbolo.png'); const i = t.image, cv = document.createElement('canvas'); cv.width = 868; cv.height = 1054; const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high'; c.drawImage(i, 0, 0, 868, 1054); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#0b2a7a'; c.fillRect(0, 0, 868, 1054); const x = new THREE.CanvasTexture(cv); x.colorSpace = THREE.SRGBColorSpace; return rocket(x); };
    const px = 3.7, pz = .9, py = flatY(px, pz) + .1;
    if (what === 'rocket') { const r = await rk(); r.position.set(px, py + .08, pz); r.rotation.y = -.16; sc.add(r); }
    else {
      sc.add(moon()); const g = new THREE.Group(); rocks(g); traces(g); sc.add(g); const p = pad(); p.position.set(px, py, pz); sc.add(p);
      const a = astronaut(); a.position.set(-.95, flatY(-.95, 1.8) + .01, 1.8); a.rotation.y = .5; a.scale.setScalar(1.45); sc.add(a);
      const b = consoleBase(); b.position.copy(ground(-4.4, 1.2)); b.position.y += .06; b.rotation.z = .3; b.scale.setScalar(1.25); sc.add(b);
      const s1 = screen('site', 3.45, 2.32, 1800, 1210); s1.position.set(-4.35, 2.55, 1.2); s1.rotation.set(-.03, .3, 0); sc.add(s1);
      const s2 = screen('dash', 2.5, 1.75, 1430, 1001); s2.position.set(-6.7, 4.35, -.3); s2.rotation.set(0, .5, 0); sc.add(s2);
      const s3 = screen('app', 1.0, 2.0, 700, 1400); s3.position.set(-7.2, 1.75, 1.7); s3.rotation.set(0, .5, 0); sc.add(s3);
    }
  } else { cam = new THREE.PerspectiveCamera(20, W / H, .1, 100); cam.position.set(0, 0, what === 'ring' ? 15.5 : 7); cam.lookAt(0, 0, 0); sc.environmentIntensity = .25; area('#eaf1ff', 46, 6, 6, V(12, 13, 7), V(0, 0, 0)); area('#2f6dff', 10, 8, 8, V(-12, -2, -9), V(0, 0, 0)); sc.add(planet(what)); }
  if (emit) { sc.environmentIntensity = 0; sc.traverse(o => { if (o.isLight) o.intensity = 0; }); }
  sc.updateMatrixWorld(true); cam.updateMatrixWorld();
  const pt = new WebGLPathTracer(renderer); pt.tiles.set(3, 3); pt.bounces = 5; pt.filterGlossyFactor = .6; pt.renderToCanvas = true; pt.dynamicLowRes = false; pt.rasterizeScene = false; pt.fadeDuration = 0; pt.minSamples = 0; pt.renderDelay = 0;
  pt.setScene(sc, cam); const t0 = performance.now();
  renderer.domElement.addEventListener('webglcontextlost', () => { window.lost = true; }); while (pt.samples < samples) { if (window.lost || performance.now() - t0 > 420000) throw new Error('lost/timeout ' + pt.samples); pt.renderSample(); await new Promise(r => setTimeout(r, 0)); }
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; cv.getContext('2d').drawImage(renderer.domElement, 0, 0); window.out = cv;
  return { s: pt.samples, t: (performance.now() - t0) / 1000 };
};
window.ready = true;
