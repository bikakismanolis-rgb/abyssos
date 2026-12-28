// Act XII's code props (docs/act12-contract.md §2-4, docs/act12-design.md "The look"). Build11's conventions: made in code,
// plain lit materials, geometries baked once per zone and disposed with it (one kept across zones is marked shared), instancing
// for what is numerous, no light of its own (a fire's light is a pool of light.js: the layout's L.lights).
//   act12Level(L, lvl)   adds to lvl.group and returns the handles, kept as lvl.act12 (each optional):
//     almonds:     trees (the zone's almond trees, treeSet), fields [{ k, old: tree, young: [tree] }], hut, fire, walls, rim,
//                  poles, drum, mirror { x, z, mesh, setReady(b), setDone(b) }, naps [{ k, x, z, mesh, setAwake(b, now) }]
//     winterfold:  trees, yardTrees [tree k 1-2], firs { setLoad(i, u), shake(i, u) } (u 1 laden .. 0 bare), flock { setAwake(b) },
//                  folds, heralds [{ k, x, z, mesh, setWoken(b, now) }], seat, fire, naps
//     a tree is { i, x, z, u, setBloom(u 0..1), top }
//   tick12(A, dt, cam)   what moves by itself: the flock's breath, the heralds, the sleepyheads' waking (world12 calls it)
//   sheepRun12(n)        his flock of snow for a lane: { mesh, set(u, x0, z0, dir, len, w), dispose() }
//   crocusMesh()         a crocus in the snow (his footprints);  petals12(x, y, z, n) a burst of petals
import * as THREE from 'three';
import { G } from '../gfx/rig.js';
import { R } from '../gfx/gfx.js';
import { P } from '../gfx/fx.js';
import { RNG, clamp } from '../core/util.js';
import { groundY } from './genlib.js';
import { bake, jitter, occlude, WIND } from './build.js';
import { act7Prop } from './build7.js';
import { mask12Parts, bellParts } from '../gfx/models.js';

const SNOW = [0xeef2f8, 0xe2e8f2, 0xf6f8fc, 0xd8e0ec], SNOWL = [0xd2d9e6, 0xc8d0de, 0xdae0ea, 0xc2cbdb], STONE = [0x7c7a78, 0x6c6a6a, 0x8a8682, 0x605e60], BARK12 = [0x4a3a32, 0x3e302a, 0x584640];
const FIR = [0x1e3a2c, 0x244634, 0x1a3226, 0x2c5040], WOOD = 0x6a5236, WOODD = 0x4a3826, STRAW = [0xc8a458, 0xb89248, 0xd8b66c], CLOTH = [0xc03028, 0xe0b030, 0x3868a8, 0xe8e0d0, 0x3f8a4a];

// ---------- materials and shared geometry ----------
let MAT12 = null, BLOOM_M = null, PETAL_M = null, SOFT_M = null;
const mat12 = () => (MAT12 ||= occlude(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
// (snow and wool: smooth, so a drift or a sheep is round)
const soft12 = () => (SOFT_M ||= occlude(new THREE.MeshLambertMaterial({ vertexColors: true })));
const plain = (geo, mat) => { const m = new THREE.Mesh(geo, mat || mat12()); m.castShadow = R.quality >= 2; m.receiveShadow = false; return m; };
const mesh12 = (parts, mat) => plain(bake(parts), mat);
// (on the phone's quality a shape that stands many times in the frame has its own lighter make: LO, its key's ending)
const LO = () => (R.quality < 1 ? 'L' : '');
const GEO12 = new Map(), geo12 = (k, f) => { let g = GEO12.get(k); if (!g) { g = f(); g.userData.shared = true; GEO12.set(k, g); } return g; };
const GLOW12 = new Map(), glow12 = (c, o = 0.5) => { const k = c + '|' + o; let m = GLOW12.get(k); if (!m) GLOW12.set(k, (m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }))); return m; };
const halo = (r, color) => { const h = new THREE.Mesh(geo12('halo' + r, () => new THREE.RingGeometry(r * 0.88, r, 36).rotateX(-Math.PI / 2)), glow12(color, 0.42)); h.position.y = 0.07; h.renderOrder = 3; h.visible = false; return h; };
const _M = new THREE.Matrix4(), _Q = new THREE.Quaternion(), _E = new THREE.Euler(), _P = new THREE.Vector3(), _S = new THREE.Vector3(), _C = new THREE.Color(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const TRS = (x, y, z, rx, ry, rz, s, sy = s, sz = s) => _M.compose(_P.set(x, y, z), _Q.setFromEuler(_E.set(rx, ry, rz)), _S.set(s, sy, sz));
// (snow is round: a jittered shape's normals averaged where its corners meet, so a drift, a bank and a fir's load shade softly)
function smooth12(g) {
  g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, n = g.attributes.normal, at = new Map(), k = (i) => p.getX(i).toFixed(3) + ',' + p.getY(i).toFixed(3) + ',' + p.getZ(i).toFixed(3);
  for (let i = 0; i < p.count; i++) { const q = k(i), v = at.get(q) || [0, 0, 0]; v[0] += n.getX(i); v[1] += n.getY(i); v[2] += n.getZ(i); at.set(q, v); }
  for (let i = 0; i < p.count; i++) { const v = at.get(k(i)), l = Math.hypot(...v) || 1; n.setXYZ(i, v[0] / l, v[1] / l, v[2] / l); }
  return g;
}
// (a drift: a dome swelled and sunk by slow waves round it, so it has no seam and no two lie alike)
function mound(r, frac, amt, seed, seg = LO() ? 10 : 18) {
  const g = G.dome(r, frac, seg), p = g.attributes.position, s = (seed * 0.731) % 6.283, w = (amt / r) * 1.9;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(x, z), d = Math.min(1, Math.hypot(x, z) / r), k = 1 + w * d * (Math.sin(a * 2 + s) + 0.6 * Math.sin(a * 3 + s * 2.3) + 0.35 * Math.sin(a * 5 + s * 1.7)); p.setXYZ(i, x * k, y * (1 + w * 1.4 * Math.sin(a + s * 1.9) * d), z * k); }
  g.computeVertexNormals(); return smooth12(g);
}
const ease = (t) => t * t * (3 - 2 * t), back = (t) => { const c = 1.7; t -= 1; return t * t * ((c + 1) * t + c) + 1; };
const snowCap = (p, w, d, x, y, z, ry, seed) => p.push({ geo: jitter(G.box(w, 0.16, d), 0.035, seed), color: SNOW[seed % 4], o: { x, y, z, ry } });

// ---------- textures made in code ----------
const TEX12 = {};
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const texOf = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; return t; };
// a flowering spray: almond blossoms (five petals, white at the rim, rose at the heart) crowded on two twigs, clear between
function sprayTex() {
  if (TEX12.spray) return TEX12.spray;
  const N = 128, c = canvas(N, N), g = c.getContext('2d'), r = RNG(1207);
  g.strokeStyle = '#4a3830'; g.lineCap = 'round'; for (const [a, b, w] of [[[64, 122], [58, 14], 4], [[62, 80], [104, 34], 3], [[62, 70], [20, 38], 3]]) { g.lineWidth = w; g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(64, 60, ...b); g.stroke(); }
  const fl = (x, y, s, a0) => { for (let q = 0; q < 5; q++) { const a = a0 + q * 1.2566, px = x + Math.cos(a) * s * 0.55, py = y + Math.sin(a) * s * 0.55, gr = g.createRadialGradient(x, y, 0, px, py, s * 0.75); gr.addColorStop(0, '#f08cae'); gr.addColorStop(0.45, '#fbd0de'); gr.addColorStop(1, '#fff2f6'); g.fillStyle = gr; g.beginPath(); g.ellipse(px, py, s * 0.56, s * 0.42, a, 0, 6.283); g.fill(); } g.fillStyle = '#b83a62'; g.beginPath(); g.arc(x, y, s * 0.16, 0, 6.283); g.fill(); g.fillStyle = '#f4d070'; for (let q = 0; q < 4; q++) { g.beginPath(); g.arc(x + Math.cos(q * 1.57) * s * 0.24, y + Math.sin(q * 1.57) * s * 0.24, s * 0.06, 0, 6.283); g.fill(); } };
  const at = []; for (let i = 0; i < 90 && at.length < 21; i++) { const x = r.range(16, 112), y = r.range(12, 104); if (Math.hypot(x - 64, y - 58) > 54 || at.some((q) => Math.hypot(q[0] - x, q[1] - y) < 15)) continue; at.push([x, y]); fl(x, y, r.range(9, 13), r.range(0, 1.2)); }
  return (TEX12.spray = texOf(c));
}
// fallen petals on the snow or the grass
function petalTex() {
  if (TEX12.petal) return TEX12.petal;
  const N = 128, c = canvas(N, N), g = c.getContext('2d'), r = RNG(1213);
  for (let i = 0; i < 210; i++) { const a = r.range(0, 6.283), d = 60 * Math.sqrt(r.next()) * (0.4 + 0.6 * r.next()), x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d; g.fillStyle = ['rgba(255,226,235,.95)', 'rgba(250,196,212,.95)', 'rgba(255,244,248,.95)'][i % 3]; g.beginPath(); g.ellipse(x, y, r.range(1.4, 2.6), r.range(0.9, 1.5), r.range(0, 3.1), 0, 6.283); g.fill(); }
  return (TEX12.petal = texOf(c));
}
// (the blossom: cards facing up and out, lit softly from every side, a sway at their tips)
function bloomMat() {
  if (BLOOM_M) return BLOOM_M;
  const m = new THREE.MeshLambertMaterial({ map: sprayTex(), alphaTest: 0.42, side: THREE.DoubleSide, emissive: 0x5a3440, emissiveMap: sprayTex() });
  occlude(m, (sh) => { sh.uniforms.uTime = WIND.uTime; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed.xy += vec2(sin(uTime * 1.7 + instanceMatrix[3][0] * 1.3), cos(uTime * 1.4 + instanceMatrix[3][2])) * 0.03 * uv.y;'); });
  m.customProgramCacheKey = () => 'bloom12|occ';
  return (BLOOM_M = m);
}
const petalMat = () => (PETAL_M ||= new THREE.MeshBasicMaterial({ map: petalTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));

// ---------- the almond trees: a dark gnarled bole, open limbs and twigs, a little snow along them, and the blossom ----------
// one mesh of wood a 48 m stretch of the zone, one instanced mesh of all its blossom cards, one of its fallen petals
function treeSet(list, gy, add) {
  const wood = new Map(), trees = [], cards = [], hi = R.quality >= 1;
  list.forEach((t, i) => {
    const s = t.s || 1, r = RNG((((t.x * 131) | 0) * 31 + ((t.z * 17) | 0) + 7) >>> 0), y0 = gy(t.x, t.z), p = [], tips = [], old = s > 1.4, a0 = r.range(0, 6.28);
    // (a segment from the running point; the tips are where the blossom sits)
    const seg = (a, dx, dy, dz, r1, r2, n = 5) => { p.push({ geo: G.segTo(dx * s, dy * s, dz * s, r1 * s, r2 * s, n), color: BARK12[(p.length + i) % 3], o: { x: a[0], y: a[1], z: a[2] } }); return [a[0] + dx * s, a[1] + dy * s, a[2] + dz * s]; };
    const lx = r.range(-0.22, 0.22), lz = r.range(-0.22, 0.22);
    let b = seg([t.x, y0 - 0.1, t.z], lx, 0.75, lz, old ? 0.3 : 0.2, old ? 0.24 : 0.16, 7); b = seg(b, -lx * 0.7 + 0.06, 0.62, -lz * 0.7, old ? 0.24 : 0.16, 0.13, 6);
    const limbs = old ? 6 : 4 + (r.next() < 0.5 ? 1 : 0);
    for (let k = 0; k < limbs; k++) {
      const a = a0 + (k / limbs) * 6.283 + r.range(-0.25, 0.25), out = r.range(0.62, 0.95), up = r.range(0.5, 0.95), dx = Math.sin(a), dz = Math.cos(a), m = seg(b, dx * out, up, dz * out, 0.1, 0.062), e = seg(m, dx * out * 0.7, up * 0.75, dz * out * 0.7, 0.062, 0.034);
      tips.push(m, e);
      for (let q = 0; q < 3; q++) { const c = a + (q - 1) * r.range(0.55, 0.95), o2 = r.range(0.35, 0.62), w = seg(q === 1 ? e : m, Math.sin(c) * o2, r.range(0.22, 0.6), Math.cos(c) * o2, 0.034, 0.012, 4); tips.push(w); }
      // (snow lying along the limb)
      if (!t.noSnow) for (const u of [0.35, 0.75]) p.push({ geo: G.ico(r.range(0.07, 0.11) * s, 0), color: SNOW[(k + i) % 4], o: { x: b[0] + (m[0] - b[0]) * u, y: b[1] + (m[1] - b[1]) * u + 0.09 * s, z: b[2] + (m[2] - b[2]) * u, sy: 0.55, sx: 1.5 } });
    }
    const key = Math.floor(t.z / 48); if (!wood.has(key)) wood.set(key, []); wood.get(key).push(...p);
    // (the cards: three or four to a tip, tilted out from the middle and up, none below a man's height)
    const first = cards.length, per = old ? (hi ? 5 : 3) : hi ? 3 : 2;
    for (const q of tips) for (let k = 0; k < per; k++) cards.push({ x: q[0] + r.range(-0.3, 0.3) * s, y: q[1] + r.range(-0.12, 0.32) * s, z: q[2] + r.range(-0.3, 0.3) * s, rx: -1.0 + r.range(-0.6, 0.6), ry: Math.atan2(q[0] - t.x, q[2] - t.z) + r.range(-1, 1), rz: r.range(-1.5, 1.5), s: r.range(0.62, 0.98) * (0.72 + 0.28 * s) * (hi ? 1 : 1.16), t: r.next() });
    trees.push({ i, x: t.x, z: t.z, s, u: 0, first, n: cards.length - first, y: y0, top: { x: b[0], y: b[1] + 1.1 * s, z: b[2] }, ref: t });
  });
  for (const [, p] of wood) add(mesh12(p));
  if (!cards.length) return trees;
  const quad = geo12('card', () => { const g = new THREE.PlaneGeometry(1, 1); g.translate(0, 0.32, 0); const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 0.6, 0.8); return g; });
  const im = new THREE.InstancedMesh(quad, bloomMat(), cards.length); im.frustumCulled = false; im.castShadow = false; add(im);
  const pg = geo12('petalDisc', () => new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2)), pm = new THREE.InstancedMesh(pg, petalMat(), trees.length); pm.frustumCulled = false; pm.renderOrder = 1.4; add(pm);
  cards.forEach((c, i) => { im.setMatrixAt(i, ZERO); const k = 0.86 + c.t * 0.18; im.setColorAt(i, _C.setRGB(k, k * (0.93 + c.t * 0.07), k * (0.95 + c.t * 0.05))); });
  for (const T of trees) {
    pm.setMatrixAt(T.i, ZERO);
    // (u: 0 bare, 1 in full flower; the cards open one after the other from the bole out, each with a little spring)
    T.setBloom = (u) => {
      T.u = u = clamp(u, 0, 1);
      for (let k = 0; k < T.n; k++) { const c = cards[T.first + k], at = (k / T.n) * 0.62, v = clamp((u - at) / 0.38, 0, 1), s = v <= 0 ? 0 : v >= 1 ? c.s : c.s * Math.max(0, back(v)); im.setMatrixAt(T.first + k, s ? TRS(c.x, c.y, c.z, c.rx, c.ry, c.rz, s) : ZERO); }
      const d = ease(clamp((u - 0.4) / 0.6, 0, 1)) * 2.3 * T.s; pm.setMatrixAt(T.i, d > 0.01 ? TRS(T.x, T.y + 0.035, T.z, 0, T.i * 1.7, 0, d, 1, d) : ZERO);
      im.instanceMatrix.needsUpdate = true; pm.instanceMatrix.needsUpdate = true;
    };
  }
  im.instanceMatrix.needsUpdate = true; pm.instanceMatrix.needsUpdate = true;
  return trees;
}
// a burst of petals off a tree or a branch as it opens
export function petals12(x, y, z, n = 22, r = 1.2) {
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, u = Math.random(); P({ add: false, x: x + Math.cos(a) * r * u, y: y + (Math.random() - 0.3) * r, z: z + Math.sin(a) * r * u, vx: Math.cos(a) * (0.4 + u), vy: 0.5 + Math.random() * 1.1, vz: Math.sin(a) * (0.4 + u), life: 2.2 + Math.random() * 1.8, size: 0.08 + Math.random() * 0.05, size1: 0.07, color: i % 3 ? 0xffdce6 : 0xf6b4c8, alpha: 1, alpha1: 0.1, grav: 0.75, drag: 1.3 }); }
}

// ---------- the laden firs: a bole, four tiers of dark green, and the load of snow bending them (its own instance) ----------
function firSet(list, gy, add) {
  const p = [], lo = !!LO(), nl = lo ? 4 : 6, loadG = geo12('firLoad' + LO(), () => bake([[1.5, 0.95, 1.6], [1.22, 0.9, 2.45], [0.92, 0.8, 3.25], [0.58, 0.8, 4.0]].flatMap(([r, h, y], k) => [{ geo: smooth12(jitter(G.cone(r, h, lo ? 8 : 13), 0.07, 1240 + k)), color: SNOW[k % 4], o: { y: y + 0.28, ry: k * 0.5 } }, ...Array.from({ length: nl }, (_, q) => ({ geo: smooth12(jitter(G.ico(r * (lo ? 0.36 : 0.3), lo ? 0 : 1), 0.03, 1250 + k * 6 + q)), color: SNOW[(k + q) % 4], o: { x: Math.sin((q / nl) * 6.283 + k) * r * 0.78, y: y - 0.08, z: Math.cos((q / nl) * 6.283 + k) * r * 0.78, sy: 0.62 } }))])));
  list.forEach((f, i) => {
    const s = f.s || 1, y = gy(f.x, f.z) - 0.05, a = i * 0.9;
    p.push({ geo: G.cyl(0.13 * s, 0.22 * s, 1.5 * s, 7), color: WOODD, o: { x: f.x, y: y + 0.7 * s, z: f.z } });
    [[1.62, 1.35, 1.55], [1.32, 1.2, 2.4], [1.0, 1.1, 3.2], [0.64, 1.05, 3.95]].forEach(([r, h, yy], k) => p.push({ geo: jitter(G.cone(r * s, h * s, 11), 0.12 * s, 1260 + ((i * 4 + k) % 32)), color: FIR[(i + k) % 4], o: { x: f.x, y: y + yy * s, z: f.z, ry: a + k * 0.4 } }));
  });
  if (!list.length) return null;
  add(mesh12(p));
  const im = new THREE.InstancedMesh(loadG, soft12(), list.length); im.frustumCulled = false; im.castShadow = R.quality >= 2; add(im);
  const put = (i, u, dy = 0, tilt = 0) => { const f = list[i], s = f.s || 1; im.setMatrixAt(i, u > 0.01 ? TRS(f.x, gy(f.x, f.z) - 0.05 + dy, f.z, tilt, i * 0.9, tilt * 0.6, s * (0.55 + 0.45 * u), s * u, s * (0.55 + 0.45 * u)) : ZERO); im.instanceMatrix.needsUpdate = true; };
  list.forEach((f, i) => put(i, 1));
  // (setLoad: how much lies on it, 1 all .. 0 none; shake(i, u): the load let go, u 0 trembling .. 1 on the ground)
  return { list, setLoad: (i, u) => put(i, u), shake: (i, u) => put(i, u < 0.35 ? 1 : Math.max(0, 1 - (u - 0.35) / 0.65), -Math.max(0, u - 0.35) * 2.4, u < 0.35 ? Math.sin(u * 90) * 0.05 : 0) };
}

// ---------- the flock: sleeping sheep, white mounds with a dark face tucked in, that breathe; awake they stand ----------
const woolParts = (cols, stand, snow, lo = R.quality < 1) => {
  const p = [], y = stand ? 0.62 : 0.3, face = snow ? 0xe8f0fa : 0x2c2420, e = lo ? 0 : 1;
  p.push({ geo: G.ico(0.42, lo ? 1 : 2), color: cols[0], o: { y, sx: 1.3, sy: stand ? 0.85 : 0.72 } });
  for (let i = 0; i < 9; i++) { const a = i * 2.4, u = 0.3 + 0.7 * ((i * 7) % 5) / 5; p.push({ geo: G.ico(0.17, e), color: cols[i % cols.length], o: { x: Math.sin(a) * 0.42 * u * 1.15, y: y + 0.2 - u * 0.12, z: Math.cos(a) * 0.32 * u } }); }
  const hx = stand ? 0.66 : 0.46, hy = stand ? 0.78 : 0.24, hz = stand ? 0 : 0.26;
  p.push({ geo: G.ico(0.15, e), color: face, o: { x: hx, y: hy, z: hz, sx: 1.25, sy: 0.95 } }, { geo: G.ico(0.13, e), color: cols[1], o: { x: hx - 0.09, y: hy + 0.12, z: hz } });
  for (const s of [-1, 1]) p.push({ geo: G.cone(0.045, 0.15, 5), color: face, o: { x: hx - 0.06, y: hy + 0.05, z: hz + s * 0.15, rx: s * 1.5 } });
  if (stand) for (const [x, z] of [[-0.3, -0.16], [-0.3, 0.16], [0.3, -0.16], [0.3, 0.16]]) p.push({ geo: G.cyl(0.04, 0.035, 0.36, 5), color: face, o: { x, y: 0.18, z } });
  return p;
};
const WOOL = [0xe8e4da, 0xdcd8ce, 0xf2efe6], FROST = [0xeef4fc, 0xe0eaf6, 0xffffff];
function flockSet(list, gy, add) {
  if (!list.length) return null;
  const lie = geo12('sheepLie' + LO(), () => bake([...woolParts(WOOL, false), { geo: G.ico(0.38, LO() ? 0 : 1), color: SNOW[2], o: { y: 0.46, sx: 1.1, sy: 0.36, sz: 0.85 } }])), up = geo12('sheepUp' + LO(), () => bake(woolParts(WOOL, true)));
  const mk = (g, on) => { const m = new THREE.InstancedMesh(g, soft12(), list.length); m.frustumCulled = false; m.castShadow = R.quality >= 2; m.visible = on; add(m); return m; };
  const A = mk(lie, true), B = mk(up, false), H = { list, awake: false, t: 0 };
  const lay = (m, i, sy) => { const f = list[i]; m.setMatrixAt(i, TRS(f.x, gy(f.x, f.z) - (H.awake ? 0 : 0.05), f.z, 0, f.rot, 0, f.s, f.s * sy, f.s)); };
  for (let i = 0; i < list.length; i++) { lay(A, i, 1); lay(B, i, 1); }
  H.setAwake = (b) => { H.awake = !!b; A.visible = !b; B.visible = !!b; for (let i = 0; i < list.length; i++) lay(b ? B : A, i, 1); (b ? B : A).instanceMatrix.needsUpdate = true; };
  // (asleep: each one's own slow breath; only those near the camera)
  H.tick = (dt, cx, cz) => { H.t += dt; const m = H.awake ? B : A; let any = false; for (let i = 0; i < list.length; i++) { const f = list[i]; if ((f.x - cx) ** 2 + (f.z - cz) ** 2 > 500) continue; lay(m, i, 1 + Math.sin(H.t * (H.awake ? 2.4 : 1.15) + i * 1.9) * (H.awake ? 0.02 : 0.055)); any = true; } if (any) m.instanceMatrix.needsUpdate = true; };
  return H;
}
// his flock of snow running a lane (ai.js CHEIMONAS 'flock'): n white shapes, look only
export function sheepRun12(n = 9) {
  const g = geo12('sheepSnow' + LO(), () => bake(woolParts(FROST, true, true))), m = new THREE.InstancedMesh(g, soft12(), n), r = RNG(1291), at = Array.from({ length: n }, (_, i) => ({ d: (i / n) * 0.42, off: r.range(-0.42, 0.42), s: r.range(0.95, 1.25), ph: r.range(0, 6.28) })); m.frustumCulled = false; m.castShadow = false;
  return { mesh: m, set(u, x0, z0, dir, len, w, y = 0) { const sx = Math.sin(dir), sz = Math.cos(dir); at.forEach((q, i) => { const v = (u * 1.42 - q.d); if (v <= 0 || v >= 1) { m.setMatrixAt(i, ZERO); return; } const d = v * len, o = q.off * w, hop = Math.abs(Math.sin(u * 34 + q.ph)) * 0.24, fade = clamp(Math.min(v, 1 - v) * 9, 0, 1); m.setMatrixAt(i, TRS(x0 + sx * d + sz * o, y + hop, z0 + sz * d - sx * o, 0, dir - Math.PI / 2, Math.sin(u * 34 + q.ph) * 0.14, q.s * fade)); if (Math.random() < 0.35) P({ add: false, x: x0 + sx * d + sz * o, y: 0.25, z: z0 + sz * d - sx * o, vx: -sx * 1.2 + (Math.random() - 0.5), vy: 0.8, vz: -sz * 1.2 + (Math.random() - 0.5), life: 0.6, size: 0.22, size1: 0.5, color: 0xf2f6fc, alpha: 0.7, alpha1: 0 }); }); m.instanceMatrix.needsUpdate = true; }, dispose() { m.parent?.remove(m); m.dispose(); } };
}
export function crocusMesh() {
  const g = geo12('crocus', () => bake([0, 1, 2].flatMap((k) => { const a = k * 2.1, x = Math.sin(a) * 0.09, z = Math.cos(a) * 0.09, c = [0x9a6ad0, 0xb48ae0, 0x8456c0][k]; return [{ geo: G.cyl(0.008, 0.01, 0.14, 4), color: 0x7aa050, o: { x, y: 0.07, z } }, ...[0, 1, 2, 3, 4].map((q) => ({ geo: G.cone(0.026, 0.12, 4), color: c, o: { x: x + Math.sin(q * 1.257) * 0.026, y: 0.18, z: z + Math.cos(q * 1.257) * 0.026, rx: Math.cos(q * 1.257) * 0.3, rz: -Math.sin(q * 1.257) * 0.3 } })), { geo: G.ball(0.016, 5, 4), color: 0xf0a020, o: { x, y: 0.2, z } }]; })));
  return plain(g, mat12());
}

// ---------- the Nine Sleepyheads: each asleep in its place, and awake (docs/act12-contract.md §8) ----------
// (a third to a half larger than life, or the play camera would not show them; the red and white thread is tied by each once woken)
const eye = (x, y, z, r = 0.03, open = true) => (open ? [{ geo: G.ball(r, 6, 5), color: 0x120e0c, o: { x, y, z } }, { geo: G.ball(r * 0.36, 4, 3), color: 0xffffff, o: { x: x + r * 0.5, y: y + r * 0.6, z: z + r * 0.5 } }] : [{ geo: G.box(r * 2, r * 0.5, r * 0.5), color: 0x120e0c, o: { x, y, z } }]);
const both = (f) => [...f(-1), ...f(1)];
const SLEEPY = {
  1: (w) => [{ geo: G.dome(0.42, 0.5, 10), color: 0x7a6a34, o: { y: 0.06, sy: 0.78 } }, ...[0, 1, 2, 3, 4, 5, 6].map((i) => ({ geo: G.cyl(0.1, 0.13, 0.05, 6), color: i ? 0x9a8646 : 0xb09a54, o: { x: i ? Math.sin(i * 1.047) * 0.24 : 0, y: i ? 0.25 : 0.37, z: i ? Math.cos(i * 1.047) * 0.24 : 0, rx: i ? Math.cos(i * 1.047) * 0.7 : 0, rz: i ? -Math.sin(i * 1.047) * 0.7 : 0 } })), { geo: G.torus(0.4, 0.045, 5, 14), color: 0x5a4c26, o: { y: 0.08, rx: Math.PI / 2 } }, ...(w ? [{ geo: G.cyl(0.07, 0.085, 0.24, 6), color: 0x8a8a4a, o: { x: 0.48, y: 0.2, rz: -0.8 } }, { geo: G.ball(0.1, 8, 6), color: 0x98984e, o: { x: 0.6, y: 0.29 } }, ...both((s) => eye(0.66, 0.33, s * 0.06, 0.02)), ...both((s) => [{ geo: G.ball(0.09, 6, 5), color: 0x80803e, o: { x: 0.28, y: 0.06, z: s * 0.34 } }, { geo: G.ball(0.08, 6, 5), color: 0x80803e, o: { x: -0.3, y: 0.05, z: s * 0.32 } }])] : [])],
  2: (w) => [{ geo: G.ico(0.34, 1), color: 0x6a5540, o: { y: 0.26, sx: w ? 1.2 : 1, sy: 0.88 } }, ...Array.from({ length: 44 }, (_, i) => { const a = i * 2.4, u = i / 44, y = 1 - u * 1.25, r = Math.sqrt(Math.max(0, 1 - y * y)); return { geo: G.cone(0.02, 0.2, 4), color: i % 3 ? 0x9a8468 : 0x4a3a2c, o: { x: Math.cos(a) * r * 0.36 * (w ? 1.15 : 1) - (w ? 0.05 : 0), y: 0.27 + y * 0.3, z: Math.sin(a) * r * 0.34, rx: Math.sin(a) * r * 1.4, rz: -Math.cos(a) * r * 1.4 } }; }), ...(w ? [{ geo: G.cone(0.12, 0.28, 7), color: 0xc8a884, o: { x: 0.46, y: 0.2, rz: -Math.PI / 2 - 0.1 } }, { geo: G.ball(0.032, 6, 5), color: 0x140e0a, o: { x: 0.6, y: 0.19 } }, ...both((s) => eye(0.42, 0.27, s * 0.08, 0.024))] : [])],
  3: (w) => { const p = [{ geo: jitter(G.dodeca(0.38), 0.07, 1271), color: STONE[2], o: { y: 0.12, sy: 0.5 } }]; for (let i = 0; i < 7; i++) { const u = i / 6, a = w ? Math.sin(i * 0.9) * 0.09 : 0, c = w ? 0 : i * 0.8; p.push({ geo: G.ball(0.085 - Math.abs(i - 2) * 0.012, 7, 5), color: i % 2 ? 0x5a9a3c : 0x74b04a, o: w ? { x: 0.36 - u * 0.8, y: 0.34, z: a } : { x: Math.cos(c) * 0.17, y: 0.34, z: Math.sin(c) * 0.17 } }); } p.push({ geo: G.cone(0.07, 0.17, 6), color: 0x68a444, o: w ? { x: 0.48, y: 0.36, rz: -1.57 } : { x: 0.26, y: 0.34, z: -0.06, rz: -1.57 } }); if (w) p.push(...both((s) => eye(0.44, 0.41, s * 0.055, 0.02)), ...both((s) => [{ geo: G.segTo(0.08, -0.1, s * 0.13, 0.025, 0.012, 4), color: 0x5a9a3c, o: { x: 0.22, y: 0.34, z: s * 0.05 } }, { geo: G.segTo(-0.08, -0.1, s * 0.13, 0.025, 0.012, 4), color: 0x5a9a3c, o: { x: -0.1, y: 0.34, z: s * 0.05 } }])); else p.push({ geo: jitter(G.cyl(0.26, 0.22, 0.03, 7), 0.03, 1272), color: 0xb07a34, o: { y: 0.47, rz: 0.16 } }); return p; },
  4: (w) => { const p = []; for (let i = 0; i < 9; i++) { const a = i * 0.72, r = 0.23 * (1 - i / 11); p.push({ geo: G.ball(0.13 * (1 - i / 14), 8, 6), color: i % 2 ? 0xc89a62 : 0xe0b880, o: { x: Math.cos(a) * r, y: 0.32 + Math.sin(a) * r, z: (i % 2 ? 1 : -1) * 0.012 * i } }); } if (w) { p.push({ geo: G.ball(0.13, 8, 6), color: 0xd8c8a4, o: { x: 0.05, y: 0.09, sx: 3.4, sy: 0.62, sz: 0.8 } }, { geo: G.cyl(0.075, 0.1, 0.2, 6), color: 0xd8c8a4, o: { x: 0.42, y: 0.2, rz: -0.35 } }); p.push(...both((s) => [{ geo: G.cyl(0.012, 0.016, 0.2, 4), color: 0xd8c8a4, o: { x: 0.49, y: 0.38, z: s * 0.05, rx: s * 0.3, rz: -0.2 } }, { geo: G.ball(0.028, 6, 5), color: 0x2a1c14, o: { x: 0.51, y: 0.48, z: s * 0.08 } }])); } else p.push({ geo: G.cyl(0.13, 0.13, 0.05, 9), color: 0xf0e8d8, o: { x: 0.16, y: 0.14, rz: 1.1 } }); return p; },
  5: (w) => [{ geo: jitter(G.cyl(0.4, 0.5, 0.16, 9), 0.05, 1273), color: 0x5a4632, o: { y: 0.06 } }, { geo: G.cyl(0.2, 0.2, 0.05, 10), color: 0x1a120c, o: { y: 0.14 } }, ...(w ? [{ geo: G.ball(0.12, 8, 6), color: 0x6a5030, o: { y: 0.3, sx: 1.9 } }, { geo: G.ball(0.11, 8, 6), color: 0x5a4226, o: { x: 0.24, y: 0.31, sz: 1.3 } }, ...both((s) => eye(0.29, 0.34, s * 0.12, 0.034)), ...both((s) => [{ geo: G.ball(0.1, 7, 5), color: 0xd8e4d8, o: { x: -0.12, y: 0.37, z: s * 0.1, sx: 2.9, sy: 0.14, sz: 0.95, ry: s * 0.16 } }])] : [{ geo: G.ball(0.085, 7, 5), color: 0x5a4226, o: { y: 0.15 } }])],
  6: (w) => [{ geo: jitter(G.dodeca(0.42), 0.08, 1274), color: 0x9ab8d0, o: { y: 0.0, sy: 0.24 } }, { geo: G.ball(0.23, 9, 7), color: 0x5a9a4a, o: { y: w ? 0.26 : 0.17, sy: w ? 0.92 : 0.62, sx: 1.15 } }, { geo: G.ball(0.16, 8, 6), color: 0xc8dc94, o: { x: 0.1, y: w ? 0.2 : 0.12, sy: 0.7 } }, ...both((s) => [{ geo: G.ball(0.075, 7, 5), color: 0x66aa52, o: { x: 0.13, y: w ? 0.46 : 0.28, z: s * 0.11 } }, ...eye(0.18, w ? 0.48 : 0.29, s * 0.125, 0.034, w)]), ...both((s) => [{ geo: G.ball(0.11, 7, 5), color: 0x4e8a40, o: { x: -0.12, y: 0.12, z: s * 0.22, sx: 1.4, sy: 0.7 } }])],
  7: (w) => [{ geo: jitter(G.torus(0.3, 0.13, 6, 13), 0.05, 1275), color: STRAW[1], o: { y: 0.12, rx: Math.PI / 2 } }, ...Array.from({ length: 12 }, (_, i) => ({ geo: G.box(0.36, 0.014, 0.02), color: STRAW[i % 3], o: { x: Math.sin(i * 1.9) * 0.28, y: 0.14 + (i % 3) * 0.05, z: Math.cos(i * 1.9) * 0.28, ry: i * 1.1, rz: 0.2 } })), { geo: G.ball(0.2, 9, 7), color: 0xb88452, o: { y: 0.26, sy: 0.85 } }, { geo: G.torus(0.17, 0.05, 6, 12, 4.4), color: 0x8a6a4a, o: { y: 0.24, rx: Math.PI / 2 } }, ...(w ? [{ geo: G.ball(0.13, 8, 6), color: 0xc89460, o: { x: 0.12, y: 0.44 } }, ...both((s) => [{ geo: G.ball(0.055, 6, 5), color: 0xe0a878, o: { x: 0.06, y: 0.55, z: s * 0.09 } }, ...eye(0.23, 0.46, s * 0.055, 0.028)])] : both((s) => [{ geo: G.ball(0.045, 6, 5), color: 0xe0a878, o: { x: 0.13, y: 0.37, z: s * 0.06 } }]))],
  8: (w) => [{ geo: jitter(G.dome(0.6, 0.5, 10), 0.05, 1276), color: 0x5a4632, o: { y: -0.06, sy: 0.72 } }, { geo: G.ball(0.25, 9, 7), color: 0x140e0a, o: { x: 0.36, y: 0.14, sx: 0.6 } }, { geo: jitter(G.dome(0.5, 0.4, 9), 0.05, 1277), color: SNOW[0], o: { x: -0.1, y: 0.1, sy: 0.68 } }, ...(w ? [{ geo: G.cone(0.17, 0.44, 8), color: 0xf0ece4, o: { x: 0.6, y: 0.2, rz: -Math.PI / 2 - 0.12 } }, ...both((s) => [{ geo: G.box(0.34, 0.06, 0.06), color: 0x1c1814, o: { x: 0.6, y: 0.28, z: s * 0.09, rz: -0.24, ry: s * -0.16 } }, ...eye(0.63, 0.29, s * 0.1, 0.022), { geo: G.ball(0.05, 6, 5), color: 0x2a241e, o: { x: 0.44, y: 0.36, z: s * 0.14 } }]), { geo: G.ball(0.04, 6, 5), color: 0x140e0a, o: { x: 0.82, y: 0.17 } }] : [])],
  9: (w) => [{ geo: jitter(G.dome(0.44, 0.35, 9), 0.05, 1278), color: SNOW[1], o: { y: -0.1, sy: 0.7 } }, ...[0, 1, 2, 3, 4].flatMap((k) => { const a = k * 1.257, r = k ? 0.17 : 0, x = Math.sin(a) * r, z = Math.cos(a) * r, h = w ? 0.34 + (k % 2) * 0.07 : 0.13, c = [0x9a6ad0, 0xb48ae0, 0x8456c0][k % 3]; return [{ geo: G.cyl(0.016, 0.02, h, 5), color: 0x8ab060, o: { x, y: h / 2, z } }, ...(w ? [0, 1, 2, 3, 4, 5].map((q) => ({ geo: G.cone(0.05, 0.21, 4), color: c, o: { x: x + Math.sin(q * 1.047) * 0.06, y: h + 0.07, z: z + Math.cos(q * 1.047) * 0.06, rx: Math.cos(q * 1.047) * 0.42, rz: -Math.sin(q * 1.047) * 0.42 } })) : [{ geo: G.cone(0.036, 0.13, 5), color: 0xb8a0d8, o: { x, y: h + 0.04, z } }]), ...(w ? [{ geo: G.ball(0.032, 6, 5), color: 0xf4a820, o: { x, y: h + 0.12, z } }] : [])]; })]
};
const threadParts = (x, z) => [{ geo: G.cyl(0.015, 0.02, 0.62, 5), color: WOODD, o: { x, y: 0.3, z, rz: 0.1 } }, { geo: G.torus(0.05, 0.013, 5, 9), color: 0xd03030, o: { x: x - 0.045, y: 0.5, z, rx: Math.PI / 2 } }, { geo: G.torus(0.05, 0.013, 5, 9), color: 0xf4f0ea, o: { x: x - 0.045, y: 0.525, z, rx: Math.PI / 2 } }, { geo: G.box(0.012, 0.18, 0.012), color: 0xd03030, o: { x: x - 0.09, y: 0.42, z: z + 0.02, rz: 0.2 } }, { geo: G.box(0.012, 0.15, 0.012), color: 0xf4f0ea, o: { x: x - 0.02, y: 0.43, z: z + 0.04, rz: -0.2 } }];
function sleepyProp(p, y, seed) {
  const f = SLEEPY[p.k] || SLEEPY[9], g = new THREE.Group(), rot = (seed * 1.7) % 6.28, K = 1.18;
  const bed = p.k === 9 || p.k === 8 ? [] : [{ geo: mound(0.7, 0.28, 0.05, 1280 + p.k), color: SNOW[p.k % 4], o: { y: -0.32, sy: 0.7 } }];
  const zz = mesh12([...bed, ...f(false)]), aw = mesh12([...f(true), ...threadParts(-0.72, 0.3)]); aw.visible = false; g.add(zz, aw); g.position.set(p.x, y, p.z); g.rotation.y = rot; g.scale.setScalar(K);
  const h = { k: p.k, x: p.x, z: p.z, mesh: g, awake: false, t: 9 };
  h.setAwake = (b, now) => { h.awake = !!b; zz.visible = !b; aw.visible = !!b; h.t = now ? 0 : 9; };
  // (asleep it breathes; woken it stretches up out of its bed, and then sits there looking about)
  h.tick = (dt, t) => { h.t += dt; if (h.awake) { const u = clamp(h.t / 0.55, 0, 1), s = u < 1 ? Math.max(0.2, back(u)) : 1; aw.scale.set(1, s, 1); aw.rotation.y = h.t > 1 ? Math.sin(t * 0.7 + p.k) * 0.16 : 0; } else { const s = 1 + Math.sin(t * 1.5 + p.k) * 0.03; zz.scale.set(1, s, 1); } };
  return h;
}

// ---------- the heralds of spring asleep in the folds: the swallows, the bees, the South Wind in its bag ----------
const swallowParts = (x, y, z, ry, tuck) => [{ geo: G.ball(0.1, 8, 6), color: 0x1c2a48, o: { x, y, z, ry, sx: 0.8, sy: 1.1 } }, { geo: G.ball(0.075, 7, 5), color: 0xf2ece4, o: { x: x + Math.sin(ry) * 0.045, y: y - 0.025, z: z + Math.cos(ry) * 0.045 } }, { geo: G.ball(0.064, 7, 5), color: 0x1c2a48, o: { x: x + (tuck ? 0.03 : 0), y: y + 0.12, z: z + (tuck ? -0.02 : 0.02) } }, { geo: G.ball(0.03, 5, 4), color: 0xa8402c, o: { x: x + Math.sin(ry) * 0.05, y: y + 0.095, z: z + Math.cos(ry) * 0.05 } }, { geo: G.box(0.02, 0.22, 0.012), color: 0x16203a, o: { x: x - 0.02, y: y - 0.16, z: z - 0.05, rx: 0.4, rz: 0.12 } }, { geo: G.box(0.02, 0.22, 0.012), color: 0x16203a, o: { x: x + 0.02, y: y - 0.16, z: z - 0.05, rx: 0.4, rz: -0.12 } }];
function heraldProp(f, y, seed) {
  const g = new THREE.Group(), h = { k: f.k, x: f.herald.x, z: f.herald.z, mesh: g, woken: false, t: 0, gone: 0 };
  g.position.set(f.herald.x, y, f.herald.z); g.rotation.y = f.gap; // (facing its gap)
  const hl = halo(1.7, 0xffc0d0); g.add(hl);
  if (f.k === 1) {
    // (a ruined shelter's beam on two posts, and nine swallows asleep on it, shoulder to shoulder)
    g.add(mesh12([{ geo: G.cyl(0.11, 0.14, 2.3, 6), color: WOODD, o: { x: -1.25, y: 1.1 } }, { geo: G.cyl(0.11, 0.14, 2.3, 6), color: WOODD, o: { x: 1.25, y: 1.1 } }, { geo: G.box(3.1, 0.2, 0.2), color: WOOD, o: { y: 2.25 } }, { geo: G.box(0.14, 1.1, 0.12), color: WOOD, o: { x: -0.9, y: 1.85, rz: -0.75 } }, { geo: G.box(3.0, 0.07, 1.0), color: WOODD, o: { y: 2.62, z: -0.42, rx: 0.42 } }, { geo: jitter(G.box(3.0, 0.16, 0.95), 0.03, seed), color: SNOW[0], o: { y: 2.74, z: -0.44, rx: 0.42 } }]));
    const bird = []; for (let i = 0; i < 9; i++) bird.push(...swallowParts(-1.05 + i * 0.26, 2.47, 0.06, (i % 3 - 1) * 0.2, i % 2 === 0));
    const row = mesh12(bird); g.add(row);
    const fly = []; for (let i = 0; i < 7; i++) { const b = mesh12([{ geo: G.ball(0.1, 6, 5), color: 0x1c2a48, o: { sz: 1.9 } }, { geo: G.box(0.85, 0.02, 0.17), color: 0x1c2a48, o: { y: 0.02 } }, { geo: G.box(0.05, 0.02, 0.34), color: 0x16203a, o: { x: -0.05, z: -0.3, ry: -0.2 } }, { geo: G.box(0.05, 0.02, 0.34), color: 0x16203a, o: { x: 0.05, z: -0.3, ry: 0.2 } }]); b.visible = false; g.add(b); fly.push({ b, a: i * 0.9, r: 1.6 + (i % 3) * 0.7, h: 2.6 + (i % 4) * 0.4 }); }
    h.set = (b, now) => { row.visible = !b; h.fly = now; for (const q of fly) q.b.visible = !!b; };
    h.tick = (dt) => { h.t += dt; if (!h.woken) { row.position.y = Math.sin(h.t * 1.3) * 0.008; return; } for (const q of fly) { const a = q.a + h.t * 1.7, y = q.h + Math.sin(h.t * 1.1 + q.a) * 0.4; q.b.position.set(Math.cos(a) * q.r, y, Math.sin(a) * q.r); q.b.rotation.set(0, -a, Math.sin(a * 2) * 0.3); } };
  } else if (f.k === 2) {
    // (three straw hives on a stone bench, snow on their tops)
    const p = [{ geo: jitter(G.box(2.6, 0.5, 0.8), 0.04, seed), color: STONE[0], o: { y: 0.22 } }];
    for (let i = 0; i < 3; i++) { const x = -0.82 + i * 0.82; for (let q = 0; q < 5; q++) p.push({ geo: G.torus(0.3 - q * q * 0.013, 0.075, 6, 13), color: STRAW[(q + i) % 3], o: { x, y: 0.56 + q * 0.13, rx: Math.PI / 2 } }); p.push({ geo: G.dome(0.17, 0.5, 9), color: STRAW[0], o: { x, y: 1.1 } }, { geo: G.ball(0.055, 6, 5), color: 0x1c1208, o: { x, y: 0.6, z: 0.36, sz: 0.4 } }); }
    g.add(mesh12(p)); const caps = mesh12([0, 1, 2].map((i) => ({ geo: jitter(G.dome(0.27, 0.5, 9), 0.03, seed + i), color: SNOW[i], o: { x: -0.82 + i * 0.82, y: 1.07, sy: 0.75 } }))); g.add(caps);
    h.set = (b) => { caps.visible = !b; };
    h.tick = (dt) => { h.t += dt; if (!h.woken) return; h.acc = (h.acc || 0) + dt; while (h.acc > 0.05) { h.acc -= 0.05; const a = Math.random() * 6.28, r = 0.3 + Math.random() * 1.7, c = Math.cos(f.gap), s = Math.sin(f.gap); void c; void s; P({ add: false, x: h.x + Math.cos(a) * r, y: y + 0.7 + Math.random() * 1.2, z: h.z + Math.sin(a) * r, vx: -Math.sin(a) * 1.6, vy: (Math.random() - 0.5) * 0.7, vz: Math.cos(a) * 1.6, life: 0.7, size: 0.055, size1: 0.05, color: Math.random() < 0.6 ? 0xf0b020 : 0x3a2810, alpha: 1, alpha1: 0.6 }); } };
  } else {
    // (a goat's skin tied at the neck, hung on a forked post; it breathes, and there is wind in it)
    g.add(mesh12([{ geo: G.cyl(0.09, 0.13, 2.2, 6), color: WOODD, o: { y: 1.05, x: -0.55 } }, { geo: G.segTo(0.85, 0.3, 0, 0.075, 0.05, 5), color: WOOD, o: { x: -0.55, y: 1.95 } }, { geo: jitter(G.cyl(0.6, 0.75, 0.3, 9), 0.05, seed), color: STONE[1], o: { y: 0.1 } }, { geo: jitter(G.dome(0.64, 0.3, 9), 0.03, seed + 1), color: SNOW[0], o: { y: -0.08, sy: 0.7 } }]));
    const bag = mesh12([{ geo: G.ico(0.42, 2), color: 0x9a6a44, o: { y: -0.52, sy: 1.18 } }, { geo: G.cyl(0.07, 0.17, 0.24, 8), color: 0x8a5c3a, o: { y: -0.02 } }, { geo: G.torus(0.085, 0.024, 5, 10), color: 0xd8c8a4, o: { y: 0.0, rx: Math.PI / 2 } }, ...[[-0.24, -0.86, 0.12], [0.24, -0.86, 0.12], [-0.22, -0.84, -0.16], [0.22, -0.84, -0.16]].map(([x, yy, z]) => ({ geo: G.cone(0.06, 0.24, 5), color: 0x7a5032, o: { x, y: yy, z, rx: Math.PI } }))]); bag.position.set(0.28, 2.2, 0); g.add(bag);
    h.set = (b) => { h.bag = b ? 0.34 : 1; };
    h.bag = 1; h.tick = (dt) => { h.t += dt; const k = (h.cur = (h.cur ?? 1) + ((h.bag - (h.cur ?? 1)) * Math.min(1, dt * 1.6))), s = 1 + Math.sin(h.t * 1.4) * 0.06 * k; bag.scale.set((0.35 + 0.65 * k) * s, 0.75 + 0.25 * k, (0.25 + 0.75 * k) * s); bag.rotation.z = Math.sin(h.t * 0.8) * (h.woken ? 0.22 : 0.05); if (h.woken && Math.random() < 0.35) P({ add: false, x: h.x + (Math.random() - 0.5) * 5, y: y + 0.4 + Math.random() * 2, z: h.z + (Math.random() - 0.5) * 5, vx: 0.4, vy: 0.15, vz: -1.8, life: 1.4, size: 0.07, size1: 0.05, color: Math.random() < 0.6 ? 0xffe2b8 : 0xffd0dc, alpha: 0.9, alpha1: 0 }); };
  }
  h.setWoken = (b, now) => { h.woken = !!b; h.set?.(b, now); hl.visible = false; }; h.setReady = (b) => { hl.visible = !!b && !h.woken; }; h.tickAll = (dt, t) => { h.tick?.(dt); if (hl.visible) hl.scale.setScalar(1 + Math.sin(t * 2.4) * 0.06); };
  return h;
}

// ---------- the fight's things: the drum and the mirror (the Dancing Ground) ----------
const ready = (g, r, color, h) => { const hl = halo(r, color); g.add(hl); h.setReady = (b) => { hl.visible = !!b; }; h.tickAll = (dt, t) => { if (hl.visible) hl.scale.setScalar(1 + Math.sin(t * 3) * 0.08); h.tick?.(dt, t); }; return h; };
function drumProp(p, y) {
  const g = new THREE.Group(), h = { x: p.x, z: p.z, mesh: g }; g.position.set(p.x, y, p.z);
  const d = mesh12([{ geo: G.cyl(0.5, 0.5, 0.62, 14), color: 0x7a3a24, o: { rz: Math.PI / 2 } }, ...[-1, 1].flatMap((s) => [{ geo: G.cyl(0.49, 0.49, 0.03, 14), color: 0xe8dcc0, o: { x: s * 0.32, rz: Math.PI / 2 } }, { geo: G.torus(0.5, 0.035, 5, 16), color: 0x5a3a22, o: { x: s * 0.29, ry: Math.PI / 2 } }]), ...Array.from({ length: 9 }, (_, i) => ({ geo: G.box(0.6, 0.02, 0.02), color: 0xe0d0a8, o: { y: Math.sin(i * 0.698) * 0.51, z: Math.cos(i * 0.698) * 0.51, rx: 0, ry: i % 2 ? 0.12 : -0.12 } }))]); d.position.y = 0.86; g.add(d);
  g.add(mesh12([...[-1, 1].flatMap((s) => [{ geo: G.segTo(0, 0.78, 0.36, 0.045, 0.035, 5), color: WOODD, o: { x: s * 0.24, z: -0.36 } }, { geo: G.segTo(0, 0.78, -0.36, 0.045, 0.035, 5), color: WOODD, o: { x: s * 0.24, z: 0.36 } }]), { geo: G.segTo(0.3, 0.3, 0.2, 0.024, 0.03, 5), color: WOOD, o: { x: 0.42, y: 0.55, z: 0.42 } }, { geo: G.ball(0.07, 6, 5), color: 0xc8b48c, o: { x: 0.72, y: 0.85, z: 0.62 } }]));
  h.beat = 0; h.hit = () => { h.beat = 1; }; h.setDone = () => {}; h.tick = (dt) => { h.beat = Math.max(0, h.beat - dt * 4); d.scale.setScalar(1 + h.beat * 0.12); };
  return ready(g, 1.5, 0xffd890, h);
}
function mirrorProp(p, y, face) {
  const g = new THREE.Group(), h = { x: p.x, z: p.z, mesh: g }; g.position.set(p.x, y, p.z); g.rotation.y = face;
  const parts = [{ geo: G.cyl(0.05, 0.07, 1.9, 6), color: WOODD, o: { y: 0.9 } }, { geo: G.torus(0.4, 0.07, 6, 18), color: 0xc8963c, o: { y: 1.95 } }]; for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; parts.push({ geo: G.ball(0.045, 6, 5), color: i % 2 ? 0xe8f2ff : 0xc03028, o: { x: Math.cos(a) * 0.48, y: 1.95 + Math.sin(a) * 0.48, z: 0.02 } }); } for (let i = 0; i < 5; i++) parts.push({ geo: G.box(0.07, 0.7 + (i % 2) * 0.16, 0.012), color: CLOTH[i], o: { x: -0.28 + i * 0.14, y: 1.2, z: 0.03, rz: (i - 2) * 0.06 } });
  g.add(mesh12(parts)); const glass = new THREE.Mesh(geo12('glass', () => new THREE.CircleGeometry(0.37, 20)), new THREE.MeshBasicMaterial({ color: 0xaac4e0 })); glass.material.userData.own = true; glass.position.set(0, 1.95, 0.045); g.add(glass);
  h.setDone = (b) => { glass.material.color.set(b ? 0xffe8c0 : 0xaac4e0); }; h.tick = (dt, t) => { if (!h.done) glass.material.color.setRGB(0.6 + Math.sin(t * 1.3) * 0.07, 0.75 + Math.sin(t * 1.3) * 0.06, 0.9); };
  return ready(g, 1.4, 0xd8ecff, h);
}

// ---------- the zones ----------
export function act12Level(L, lvl) {
  const group = lvl?.group || new THREE.Group(), S = L?.spots || {}, type = L?.type, A = { type, snowy: [], trees: [], fields: [], naps: [], heralds: [], yardTrees: [], firs: null, flock: null, drum: null, mirror: null, all: [], t: 0 };
  if (!L) { if (lvl) lvl.act12 = A; return A; }
  const gy = (x, z) => { try { return L.hgt ? groundY(L, x, z) : 0; } catch (e) { return 0; } }, add = (m) => { if (m) { group.add(m); A.all.push(m); } return m; }, list = (v) => (Array.isArray(v) ? v.filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.z)) : []), rng = RNG(((L.seed || 1) ^ 0x51c3) >>> 0);
  // a dry-stone wall over a run of cells: rough round stones in two courses, no two alike, and the snow lying along its top as
  // one soft ridge (a cell's own angle a: the wall runs across it)
  const stones = (cells, tall = 0.95) => {
    const by = new Map(), hi = R.quality >= 1;
    cells.forEach((c, i) => {
      const k = Math.floor(c.z / 40); if (!by.has(k)) by.set(k, [[], []]); const [p, top] = by.get(k), y = gy(c.x, c.z), a = c.a ?? 0, ax = Math.cos(a), az = -Math.sin(a), r = RNG(1300 + i * 17);
      const lay = (u, yy, d, sx, sy, sz) => p.push({ geo: jitter(G.dodeca(d), d * 0.2, 1300 + r.int(0, 60)), color: STONE[r.int(0, 3)], o: { x: c.x + ax * u + r.range(-0.05, 0.05), y: y + yy, z: c.z + az * u + r.range(-0.05, 0.05), ry: a + r.range(-0.3, 0.3), rx: r.range(-0.12, 0.12), sx, sy, sz }, jit: 0.12 });
      if (hi) { for (const u of [-0.27, 0.25]) lay(u + r.range(-0.05, 0.05), tall * 0.24, 0.36, 1.12, tall * 0.82, 1.2); for (const u of [-0.24, 0.29]) lay(u + r.range(-0.08, 0.08), tall * 0.68, 0.32, 1.16, tall * 0.8, 1.12); }
      else { lay(r.range(-0.08, 0.08), tall * 0.26, 0.54, 1.12, tall * 0.62, 0.86); lay(r.range(-0.14, 0.14), tall * 0.7, 0.48, 1.16, tall * 0.56, 0.84); }
      top.push({ geo: smooth12(jitter(G.ico(0.6, 1), 0.06, 1340 + (i % 40))), color: SNOWL[i % 4], o: { x: c.x, y: y + tall + 0.02, z: c.z, ry: a, sx: 1.22, sy: 0.3 + (i % 3) * 0.03, sz: 0.86 } });
    });
    for (const [, [p, top]] of by) { add(mesh12(p)); A.snowy.push(add(mesh12(top, soft12()))); }
  };
  // the fire of a camp: stones round it, logs, a cauldron or a bench beside it (its flame is the zone's emitter, L.lights fx)
  const fire = (f) => { const y = gy(f.x, f.z), p = []; for (let i = 0; i < 9; i++) { const a = i * 0.698; p.push({ geo: jitter(G.dodeca(0.17), 0.04, 1380 + i), color: STONE[i % 4], o: { x: f.x + Math.sin(a) * 0.55, y: y + 0.08, z: f.z + Math.cos(a) * 0.55, sy: 0.75 } }); } for (let i = 0; i < 4; i++) p.push({ geo: G.cyl(0.07, 0.08, 0.8, 6), color: i % 2 ? 0x3a2a1e : 0x241812, o: { x: f.x, y: y + 0.13 + (i % 2) * 0.09, z: f.z, rz: Math.PI / 2, ry: i * 0.8 } }); for (const [a, d] of [[0.5, 2.3], [2.6, 2.2], [4.4, 2.4]]) p.push({ geo: G.cyl(0.2, 0.23, 1.25, 8), color: WOOD, o: { x: f.x + Math.sin(a) * d, y: y + 0.18, z: f.z + Math.cos(a) * d, rz: Math.PI / 2, ry: a } }, { geo: jitter(G.box(1.1, 0.07, 0.26), 0.02, 1392), color: SNOW[2], o: { x: f.x + Math.sin(a) * d, y: y + 0.39, z: f.z + Math.cos(a) * d, ry: a } }); add(mesh12(p)); };
  // (a drift is the ground's own snow, so its shade is the ground's: darker than the snow that lies on things, and bluer up at the fold)
  const lying = (k) => _C.set(SNOWL[k % 4]).multiply(new THREE.Color(...(type === 'winterfold' ? [0.6, 0.64, 0.76] : [0.8, 0.77, 0.8]))).getHex();
  const drifts = (n, ok) => { const p = []; for (let a = 0, k = 0; a < n * 6 && k < n; a++) { const x = rng.range(8, L.w - 8), z = rng.range(8, L.h - 8), i = Math.floor(z) * L.w + Math.floor(x); if (!L.cells[i] || L.trail?.[i] || !ok(x, z)) continue; k++; const dr = rng.range(1.1, 2.3); p.push({ geo: mound(dr, 0.3, 0.05 * dr, 1400 + (k % 30)), color: lying(k), o: { x, y: gy(x, z) - dr * 0.4, z, sy: 0.6, sx: rng.range(1.1, 1.7), ry: a } }); } if (p.length) A.snowy.push(add(mesh12(p, soft12()))); };
  // (the act done, the snow that lay on things is gone from the Terraces: the walls bare, no drifts, the hut's own turf roof)
  A.setSpring = (b) => { for (const m of A.snowy) m.visible = !b; if (A.hut) { A.hut[0].visible = !b; A.hut[1].visible = !!b; } };
  if (type === 'almonds') {
    // Morfo's Hut, her fire, and a line with a clean shirt on it (she keeps it washed)
    if (S.hut) { A.hut = [true, false].map((snow) => { const m = act7Prop('hut', { snow }); m.position.set(S.hut.x, gy(S.hut.x, S.hut.z), S.hut.z); m.rotation.y = S.hut.rot || 0; m.visible = snow; return add(m); }); }
    if (S.fire) fire(S.fire);
    if (S.camp) { const x = S.camp.x - 4.4, z = S.camp.z + 3.4, y = gy(x, z); add(mesh12([{ geo: G.cyl(0.05, 0.07, 1.9, 6), color: WOODD, o: { x: x - 1.3, y: y + 0.9, z } }, { geo: G.cyl(0.05, 0.07, 1.9, 6), color: WOODD, o: { x: x + 1.3, y: y + 0.9, z } }, { geo: G.box(2.6, 0.02, 0.02), color: 0xc8b890, o: { x, y: y + 1.78, z } }, { geo: G.box(0.6, 0.7, 0.05), color: 0xf4f0e6, o: { x, y: y + 1.4, z } }, { geo: G.box(0.5, 0.18, 0.05), color: 0xece6d8, o: { x: x - 0.44, y: y + 1.56, z, rz: 0.75 } }, { geo: G.box(0.5, 0.18, 0.05), color: 0xece6d8, o: { x: x + 0.44, y: y + 1.56, z, rz: -0.75 } }, ...[0, 1, 2, 3, 4, 5, 6].map((i) => ({ geo: G.box(0.045, 0.045, 0.06), color: i % 2 ? 0x3868a8 : 0xc03028, o: { x: x - 0.24 + i * 0.08, y: y + 1.1, z, rz: 0.78 } })), ...[0, 1, 2].map((i) => ({ geo: G.box(0.03, 0.03, 0.06), color: i % 2 ? 0x3868a8 : 0xc03028, o: { x, y: y + 1.66 - i * 0.07, z, rz: 0.78 } }))])); }
    stones((L.walls || []).flatMap((q) => { const out = []; for (let x = q.x0; x <= q.x1; x++) for (let z = q.z0; z <= q.z1; z++) out.push({ x: x + 0.5, z: z + 0.5 }); return out; }));
    // the almond trees: the fields' first (old, then its four young), then the rest
    const all = [], F = list(S.fields); for (const f of F) { all.push({ x: f.x, z: f.z, s: 1.75, field: f.k, i: 0 }); for (const t of f.trees) all.push({ x: t.x, z: t.z, s: 1.05, field: f.k, i: t.i }); }
    for (const t of list(S.almonds)) all.push({ x: t.x, z: t.z, s: t.s });
    A.trees = treeSet(all, gy, add); for (const f of F) A.fields.push({ k: f.k, x: f.x, z: f.z, old: A.trees.find((t) => t.ref.field === f.k && t.ref.i === 0), young: [1, 2, 3, 4].map((i) => A.trees.find((t) => t.ref.field === f.k && t.ref.i === i)) });
    // the Dancing Ground: a low rim, the mask poles with their ribbons and bells, the drum and the mirror
    const AR = S.arena; if (AR) stones(list(S.rimWall).map((c) => ({ ...c, a: Math.atan2(c.x - AR.x, c.z - AR.z) })), 0.7);
    const pp = [], kinds = ['shaggy', 'goat', 'white', 'goat', 'shaggy', 'bear']; list(S.poles).forEach((q, i) => { const y = gy(q.x, q.z), a = q.a + Math.PI, sa = Math.sin(a), ca = Math.cos(a); pp.push({ geo: G.cyl(0.055, 0.08, 3.1, 6), color: WOOD, o: { x: q.x, y: y + 1.5, z: q.z } }); for (const m of mask12Parts(kinds[i % 6])) pp.push({ geo: m.geo.clone().applyMatrix4(TRS(m.o?.x || 0, m.o?.y || 0, m.o?.z || 0, m.o?.rx || 0, m.o?.ry || 0, m.o?.rz || 0, m.o?.sx ?? 1, m.o?.sy ?? 1, m.o?.sz ?? 1)).scale(2.1, 2.1, 2.1), color: m.color, o: { x: q.x + sa * 0.1, y: y + 3.15, z: q.z + ca * 0.1, ry: a } }); for (let k = 0; k < 4; k++) pp.push({ geo: G.box(0.07, 0.9 + (k % 2) * 0.3, 0.012), color: CLOTH[(i + k) % 5], o: { x: q.x + ca * (k - 1.5) * 0.09, y: y + 2.1, z: q.z - sa * (k - 1.5) * 0.09, ry: a, rz: (k - 1.5) * 0.1 } }); for (const s of [-1, 1]) for (const b of bellParts(0.2, 0, 0, 0)) pp.push({ geo: b.geo, color: b.color, o: { x: q.x + ca * s * 0.24, y: y + 2.5 + (b.o?.y || 0), z: q.z - sa * s * 0.24 } }); });
    if (pp.length) add(mesh12(pp));
    if (S.drum) { A.drum = drumProp(S.drum, gy(S.drum.x, S.drum.z)); add(A.drum.mesh); } if (S.mirror && AR) { A.mirror = mirrorProp(S.mirror, gy(S.mirror.x, S.mirror.z), Math.atan2(AR.x - S.mirror.x, AR.z - S.mirror.z)); add(A.mirror.mesh); }
    drifts(34, (x, z) => Math.hypot(x - AR.x, z - AR.z) > AR.r + 2 && Math.hypot(x - S.camp.x, z - S.camp.z) > S.camp.r && F.every((f) => Math.hypot(f.x - x, f.z - z) > f.r + 1));
  }
  if (type === 'winterfold') {
    if (S.fire) fire(S.fire); const AR = S.arena;
    // the folds' walls, their gaps' two posts, and who sleeps in each
    stones(list(S.foldWall).map((c) => { const f = S.folds.find((q) => q.k === c.k); return { ...c, a: Math.atan2(c.x - f.x, c.z - f.z) }; }), 1.15);
    for (const f of list(S.folds)) { const y = gy(f.x, f.z), p = []; for (const s of [-1, 1]) { const a = f.gap + s * 0.34, x = f.x + Math.sin(a) * 6.9, z = f.z + Math.cos(a) * 6.9; p.push({ geo: G.cyl(0.1, 0.13, 1.9, 6), color: WOODD, o: { x, y: y + 0.9, z } }, { geo: G.dome(0.17, 0.5, 8), color: SNOW[1], o: { x, y: y + 1.84, z } }); } add(mesh12(p)); const h = heraldProp(f, gy(f.herald.x, f.herald.z), 1420 + f.k * 7); add(h.mesh); A.heralds.push(h); }
    A.firs = firSet(list(S.firs), gy, add); A.flock = flockSet(list(S.flock), gy, add);
    // Winter's Yard: a bank of snow round it with firs behind, his seat of stone under a quilt of snow, icicles on its back
    if (AR) {
      const bank = list(S.rimWall).map((c, i) => ({ geo: mound(rng.range(0.95, 1.4), 0.5, 0.09, 1440 + (i % 30), LO() ? 8 : 12), color: _C.set(SNOWL[i % 4]).multiplyScalar(0.86).getHex(), o: { x: c.x, y: gy(c.x, c.z) - 0.14, z: c.z, sy: rng.range(0.95, 1.5), ry: i } })); if (bank.length) add(mesh12(bank, soft12()));
      if (S.seat) { const s = S.seat, y = gy(s.x, s.z), q = [{ geo: jitter(G.box(2.3, 0.85, 1.6), 0.07, 1471), color: STONE[0], o: { y: 0.42 } }, { geo: jitter(G.box(2.5, 2.6, 0.55), 0.09, 1472), color: STONE[1], o: { y: 1.5, z: -0.75, rx: -0.08 } }, { geo: jitter(G.box(0.45, 1.35, 1.5), 0.06, 1473), color: STONE[2], o: { x: -1.2, y: 0.75 } }, { geo: jitter(G.box(0.45, 1.35, 1.5), 0.06, 1474), color: STONE[3], o: { x: 1.2, y: 0.75 } }, { geo: jitter(G.box(2.7, 0.3, 0.8), 0.07, 1475), color: SNOW[0], o: { y: 2.9, z: -0.86 } }, { geo: jitter(G.box(1.95, 0.2, 1.5), 0.05, 1476), color: SNOW[1], o: { y: 0.93, z: 0.06 } }]; for (let i = 0; i < 9; i++) q.push({ geo: G.cone(0.06, 0.4 + (i % 3) * 0.18, 5), color: 0xbfe0f8, o: { x: -1.1 + i * 0.275, y: 2.56 - (i % 3) * 0.08, z: -0.46, rx: Math.PI } }); const m = mesh12(q); m.position.set(s.x, y, s.z); m.rotation.y = s.rot || 0; add(m); }
    }
    A.trees = treeSet(list(S.yardTrees).map((t) => ({ x: t.x, z: t.z, s: 1.5, k: t.k })), gy, add); A.yardTrees = [1, 2].map((k) => A.trees.find((t) => t.ref.k === k)).filter(Boolean);
    drifts(46, (x, z) => (!AR || Math.hypot(x - AR.x, z - AR.z) > AR.r + 2) && Math.hypot(x - S.camp.x, z - S.camp.z) > S.camp.r && S.folds.every((f) => Math.hypot(f.x - x, f.z - z) > 8.5));
  }
  for (const p of list(S.naps)) { const h = sleepyProp(p, gy(p.x, p.z), 1500 + p.k * 11); add(h.mesh); A.naps.push(h); }
  if (lvl) lvl.act12 = A;
  return A;
}
export function tick12(A, dt, cx, cz) {
  if (!A) return; A.t += dt; const near = (h, r = 26) => (h.x - cx) ** 2 + (h.z - cz) ** 2 < r * r;
  A.flock?.tick(dt, cx, cz); for (const h of A.naps) if (near(h)) h.tick(dt, A.t); for (const h of A.heralds) if (near(h, 30)) h.tickAll(dt, A.t); if (A.drum && near(A.drum)) A.drum.tickAll(dt, A.t); if (A.mirror && near(A.mirror)) A.mirror.tickAll(dt, A.t);
}
export function tris12(o) { let n = 0; o?.traverse?.((m) => { if (m.isMesh && m.geometry) n += ((m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3) * (m.isInstancedMesh ? m.count : 1); }); return Math.round(n); }

