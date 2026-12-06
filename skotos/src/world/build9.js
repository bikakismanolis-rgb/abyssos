// Act IX's code props (docs/act9-design.md). Build8's conventions: made in code, plain lit materials, geometries baked
// once per zone and disposed with it, no light of their own (a fire's light is a pool of light.js, laid by world.js).
//   act9Level(L, lvl)   the props of a gen9 layout, added to lvl.group; the handles are kept as lvl.act9:
//     the Ridge:  hut, campFire, fires [{ k, x, z, mesh (build7's lookout hearth), wall { mesh, setUp(b) } }],
//                 sieves [{ k, x, z, mesh, setHung(b) }], boulders (build7's), high (build7's arena hearth), hole
//     the Hollow: roots (one mesh), cracks [{ k, x, z, glow, slab, setCovered(b) }], pits [the same, small],
//                 great { the same, large }, sieves, saw (the great root and the two-handed saw in it)
// Nothing here is a body: the small ones of the nest are actors (world.js).
import * as THREE from 'three';
import { G } from '../gfx/rig.js';
import { RNG } from '../core/util.js';
import { groundY } from './genlib.js';
import { bake, jitter, occlude, hash2 } from './build.js';
import { act7Prop } from './build7.js';

const STONE = [0x7c8088, 0x6c7078, 0x8a8e96, 0x60646c, 0x969aa2], WOOD = [0x5e4a36, 0x4a3a2a, 0x6e583e], HIDE = [0x8a6a4a, 0x7a5c40, 0x9a7a56], SNOW = 0xd2d8e0;
const ROOT = [0x4a3526, 0x3c2a1e, 0x58402c, 0x33241a], EARTH = [0x4c3c2c, 0x5a4734, 0x3e3024], SLAB = [0x5c544c, 0x6a6258, 0x4e4842];
let MAT9 = null;
const mat9 = () => (MAT9 ||= occlude(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
const mesh9 = (parts) => { const m = new THREE.Mesh(bake(parts), mat9()); m.castShadow = true; m.receiveShadow = true; return m; };
const basic = (color, o = {}) => { const m = new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, toneMapped: false, ...o }); m.userData.own = true; return m; };

// a sieve post: a stake with a crossarm and a peg; the sieve itself (a hoop and its mesh) hangs from it once hung
function sievePost(seed) {
  const g = new THREE.Group(), r = RNG(seed >>> 0);
  g.add(mesh9([
    { geo: jitter(G.cyl(0.07, 0.1, 2.1, 6), 0.02, 51), color: WOOD[0], o: { y: 1.05, rz: r.range(-0.05, 0.05) } },
    { geo: G.cyl(0.045, 0.05, 0.9, 5), color: WOOD[1], o: { y: 1.9, x: 0.3, rz: Math.PI / 2 } },
    { geo: jitter(G.cyl(0.22, 0.3, 0.2, 7), 0.04, 52), color: STONE[3], o: { y: 0.1 } },
    { geo: G.cyl(0.16, 0.24, 0.1, 6), color: SNOW, o: { y: 0.22 } }
  ]));
  const sieve = new THREE.Group();
  sieve.add(mesh9([
    { geo: G.torus(0.34, 0.035, 5, 14), color: 0xb89460, o: {} },
    { geo: G.cyl(0.33, 0.33, 0.012, 14), color: 0xd8c8a0, o: { rx: Math.PI / 2 } },
    { geo: G.cyl(0.01, 0.01, 0.28, 4), color: 0x8a7a5a, o: { y: 0.46 } }
  ]));
  // (the holes: a grid of dark dots on both faces, drawn once)
  const dots = [];
  for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (a * a + b * b <= 10) dots.push({ geo: G.box(0.035, 0.035, 0.02), color: 0x2a2018, o: { x: a * 0.085, y: b * 0.085 } });
  sieve.add(mesh9(dots));
  sieve.position.set(0.62, 1.34, 0); sieve.visible = false; g.add(sieve);
  g.userData.sieve = sieve;
  g.userData.setHung = (b) => { sieve.visible = !!b; g.userData.hung = !!b; };
  return g;
}
// a windbreak: three stakes, hides lashed between them, stones and snow at its foot; 3 cells long along local z
function windbreak(seed) {
  const r = RNG(seed >>> 0), p = [];
  for (let k = -1; k <= 1; k++) {
    p.push({ geo: jitter(G.cyl(0.07, 0.1, 2.3, 6), 0.02, 61 + k), color: WOOD[(k + 1) % 3], o: { y: 1.15, z: k * 1.35, rx: r.range(-0.06, 0.06), rz: r.range(-0.1, 0.02) } });
    p.push({ geo: jitter(G.box(0.5, 0.36, 0.6), 0.06, 70 + k), color: STONE[(k + 2) % 5], o: { y: 0.16, z: k * 1.35 + r.range(-0.2, 0.2), x: 0.12 } });
  }
  for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) p.push({ geo: jitter(G.box(0.06, 0.95, 1.3), 0.03, 80 + k * 2 + j), color: HIDE[(k + j) % 3], o: { y: 0.62 + j * 0.92, z: (k - 0.5) * 1.35, rz: -0.06, x: j * -0.04 } });
  p.push({ geo: G.cyl(0.035, 0.035, 2.9, 5), color: WOOD[1], o: { y: 2.12, rx: Math.PI / 2 } });
  p.push({ geo: jitter(G.box(0.5, 0.16, 3.2), 0.05, 90), color: SNOW, o: { y: 0.1, x: 0.36 } });
  return mesh9(p);
}
// a root: a trunk that comes down through the roof and spreads at its foot, on 2 x 2 blocked cells
function rootParts(x, y, z, r, out) {
  const tw = r.range(0, 6.28), lean = r.range(-0.12, 0.12);
  out.push({ geo: jitter(G.cyl(0.62, 0.9, 5.2, 8), 0.07, 100 + (x | 0)), color: ROOT[(x + z) & 3], o: { x, y: y + 2.6, z, ry: tw, rz: lean } });
  for (let k = 0; k < 4; k++) { const a = tw + k * 1.57 + r.range(-0.3, 0.3), d = r.range(0.7, 1.0); out.push({ geo: jitter(G.cyl(0.16, 0.34, 1.9, 5), 0.05, 110 + k), color: ROOT[(k + (x | 0)) & 3], o: { x: x + Math.sin(a) * d, y: y + 0.55, z: z + Math.cos(a) * d, ry: a, rx: 0.95 } }); }
  out.push({ geo: jitter(G.cyl(0.3, 0.5, 2.6, 6), 0.06, 120), color: ROOT[2], o: { x: x + 0.5, y: y + 3.6, z: z - 0.3, rz: 0.5 + lean, ry: tw } });
}
// a crack of light in the floor (s: its size): the glow that comes up through it, a ragged dark lip, and the slabs laid
// over it when it is covered. setCovered(b)
function crack(s, seed) {
  const g = new THREE.Group(), r = RNG(seed >>> 0);
  const lip = [];
  for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.28, rx = s * (1.05 + r.range(-0.12, 0.2)), rz = s * (0.5 + r.range(-0.08, 0.12)); lip.push({ geo: jitter(G.box(s * 0.62, 0.16, s * 0.36), 0.05, 130 + k), color: EARTH[k % 3], o: { x: Math.sin(a) * rx, y: 0.06, z: Math.cos(a) * rz, ry: a + 1.57 } }); }
  g.add(mesh9(lip));
  const shape = new THREE.Shape(); const n = 14;
  for (let k = 0; k <= n; k++) { const a = (k / n) * 6.28, rx = s * (0.95 + 0.14 * Math.sin(a * 3 + seed)), rz = s * (0.36 + 0.1 * Math.sin(a * 5 + seed * 2)); if (k === 0) shape.moveTo(Math.sin(a) * rx, Math.cos(a) * rz); else shape.lineTo(Math.sin(a) * rx, Math.cos(a) * rz); }
  const glow = new THREE.Mesh(new THREE.ShapeGeometry(shape), basic(0xffb658, { opacity: 0.95 })); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.05; glow.renderOrder = 2; g.add(glow);
  // (the light standing up out of it: two crossed sheets, additive, fading upward)
  const shaft = new THREE.Group();
  for (let k = 0; k < 2; k++) {
    const geo = new THREE.PlaneGeometry(s * (k ? 0.8 : 1.9), 4.2, 1, 4), col = new Float32Array(geo.attributes.position.count * 3), pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) { const v = Math.pow(1 - (pos.getY(i) + 2.1) / 4.2, 1.6) * 0.5; col[i * 3] = v; col[i * 3 + 1] = v * 0.72; col[i * 3 + 2] = v * 0.34; }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.Mesh(geo, basic(0xffffff, { vertexColors: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); m.position.y = 2.15; m.rotation.y = k * 1.57; m.renderOrder = 3; shaft.add(m);
  }
  g.add(shaft);
  const sl = [];
  for (let k = 0; k < 4; k++) sl.push({ geo: jitter(G.box(s * 0.72, 0.14, s * 1.0), 0.05, 150 + k), color: SLAB[k % 3], o: { x: (k - 1.5) * s * 0.52, y: 0.16 + (k % 2) * 0.05, ry: r.range(-0.25, 0.25) } });
  const slab = mesh9(sl); slab.visible = false; g.add(slab);
  g.userData.setCovered = (b) => { g.userData.covered = !!b; slab.visible = !!b; glow.visible = !b; shaft.visible = !b; };
  g.userData.glow = glow; g.userData.shaft = shaft;
  return g;
}

export function act9Level(L, lvl) {
  const group = lvl?.isObject3D ? lvl : lvl?.group || new THREE.Group(), S = L?.spots || {};
  const A = { fires: [], sieves: [], boulders: [], cracks: [], pits: [], all: [] };
  const gy = (x, z) => { try { return L?.hgt ? groundY(L, x, z) : 0; } catch (e) { return 0; } };
  const add = (m) => { group.add(m); A.all.push(m); return m; };
  const seed = (L?.seed || 1) >>> 0;
  // ---- the sieve posts (both zones) ----
  for (const p of S.sieves || []) {
    const m = sievePost(seed ^ (p.k * 7919)); m.position.set(p.x, gy(p.x, p.z), p.z); m.rotation.y = hash2(p.x, p.z) * 6.28; add(m);
    A.sieves.push({ k: p.k, x: p.x, z: p.z, mesh: m, setHung: m.userData.setHung });
  }
  if (L?.type === 'ridge') {
    // ---- the Keepers' Hut and the camp's fire ----
    for (const h of S.huts || []) { const m = act7Prop('hut', { snow: true }); m.position.set(h.x, gy(h.x, h.z), h.z); m.rotation.y = h.rot || 0; add(m); A.hut = m; }
    if (S.brazier) { const m = act7Prop('lookHearth', { lit: true, rank: 3 }); m.position.set(S.brazier.x, gy(S.brazier.x, S.brazier.z), S.brazier.z); m.scale.setScalar(0.8); add(m); A.campFire = m; }
    // ---- the three fires: build7's lookout hearth, cold; each with its windbreak lying ready (drawn when raised) ----
    for (const p of S.fires || []) {
      const m = act7Prop('lookHearth', {}); m.position.set(p.x, gy(p.x, p.z), p.z); m.rotation.y = hash2(p.x, p.z) * 6.28; m.scale.setScalar(1.15); add(m);
      const wx = p.wall[1][0] + 0.5, wz = p.wall[1][1] + 0.5, wm = windbreak(seed ^ (p.k * 104729)); wm.position.set(wx, gy(wx, wz), wz); wm.visible = false; add(wm);
      // (the stakes and hides lying by the hearth until then)
      const lay = mesh9([{ geo: G.cyl(0.07, 0.09, 2.2, 6), color: WOOD[0], o: { y: 0.1, rx: Math.PI / 2, x: 0.1 } }, { geo: G.cyl(0.07, 0.09, 2.2, 6), color: WOOD[2], o: { y: 0.1, rx: Math.PI / 2, x: -0.12, rz: 0.1 } }, { geo: jitter(G.box(0.9, 0.14, 1.3), 0.04, 95), color: HIDE[0], o: { y: 0.2 } }, { geo: jitter(G.box(0.8, 0.12, 1.2), 0.04, 96), color: HIDE[2], o: { y: 0.33, ry: 0.2 } }]);
      lay.position.set(wx - 0.9, gy(wx - 0.9, wz), wz); add(lay);
      const wall = { mesh: wm, lay, up: false }; wall.setUp = (b) => { wall.up = !!b; wm.visible = !!b; lay.visible = !b; };
      A.fires.push({ k: p.k, x: p.x, z: p.z, mesh: m, wall });
    }
    // ---- boulders: build7's, each on its 2 x 2 cells, a cap of snow on the lee side ----
    const caps = [];
    for (const b of S.boulders || []) {
      const m = act7Prop('boulder', { r: b.r }); m.position.set(b.x, gy(b.x, b.z) - 0.1, b.z); m.rotation.y = hash2(b.x, b.z) * 6.28; add(m); A.boulders.push(m);
      caps.push({ geo: jitter(G.dome(b.r * 0.78, 0.42, 8), 0.05, 200 + (b.x | 0)), color: SNOW, o: { x: b.x - 0.12, y: gy(b.x, b.z) + b.r * 1.34, z: b.z } });
      caps.push({ geo: jitter(G.dome(b.r * 0.9, 0.3, 7), 0.06, 210 + (b.z | 0)), color: SNOW, o: { x: b.x - b.r * 1.05, y: gy(b.x, b.z) + 0.02, z: b.z } });
    }
    if (caps.length) A.caps = add(mesh9(caps));
    // ---- the High Fire: build7's arena hearth, its wood laid, cold ----
    if (S.hearth) { const m = act7Prop('arenaHearth', { armed: true }); m.position.set(S.hearth.x, gy(S.hearth.x, S.hearth.z), S.hearth.z); add(m); A.high = { x: S.hearth.x, z: S.hearth.z, mesh: m }; }
    // ---- the hole: a mouth of dark between stones ----
    if (S.hole) {
      const hx = S.hole.x, hz = S.hole.z - 2.5, hp = [];
      for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.28; hp.push({ geo: jitter(G.box(0.9, 0.5 + hash2(k, 3) * 0.4, 0.7), 0.08, 300 + k), color: STONE[k % 5], o: { x: hx + Math.sin(a) * 1.75, y: gy(hx, hz) + 0.22, z: hz + Math.cos(a) * 1.5, ry: a } }); }
      A.hole = add(mesh9(hp));
      const d = new THREE.Mesh(new THREE.CircleGeometry(1.5, 18), basic(0x020304, { opacity: 0.96 })); d.rotation.x = -Math.PI / 2; d.position.set(hx, gy(hx, hz) + 0.07, hz); d.renderOrder = 1; add(d);
    }
  }
  if (L?.type === 'hollow') {
    // ---- the roots ----
    const rp = [], rr = RNG((seed ^ 0x9007) >>> 0);
    for (const p of S.roots || []) rootParts(p.x, gy(p.x, p.z), p.z, rr, rp);
    if (rp.length) A.roots = add(mesh9(rp));
    // ---- the cracks: the caverns' three, the Sawpit's four small ones and the great one ----
    const mk = (p, s, list) => { const m = crack(s, seed ^ ((p.k || 9) * 31337 + (list === A.pits ? 77 : 0))); m.position.set(p.x, gy(p.x, p.z), p.z); m.rotation.y = hash2(p.x, p.z) * 3.14; add(m); const c = { k: p.k, x: p.x, z: p.z, mesh: m, covered: false }; c.setCovered = (b) => { c.covered = !!b; m.userData.setCovered(b); }; if (list) list.push(c); return c; };
    for (const p of S.cracks || []) mk(p, 1.5, A.cracks);
    for (const p of S.pits || []) mk(p, 0.95, A.pits);
    if (S.great) A.great = mk(S.great, 2.1, null);
    // ---- the great root at the Sawpit's south rim, the cut in it and the saw left in the cut ----
    if (S.root) {
      const x = S.root.x, z = S.root.z, y = gy(x, S.arena.z + S.arena.r - 1), sp = [];
      sp.push({ geo: jitter(G.cyl(2.6, 3.4, 7.5, 10), 0.12, 400), color: ROOT[0], o: { x, y: y + 3.6, z: z + 1.2 } });
      for (let k = 0; k < 6; k++) { const a = -1.3 + k * 0.52; sp.push({ geo: jitter(G.cyl(0.5, 0.95, 5.5, 6), 0.08, 410 + k), color: ROOT[k & 3], o: { x: x + Math.sin(a) * 3.6, y: y + 1.1, z: z + 1.0 - Math.cos(a) * 1.6, ry: a, rx: -1.05 } }); }
      // (the cut: a pale wedge of fresh wood, and the saw: a long blade with a handle at each end)
      sp.push({ geo: G.box(3.4, 0.5, 0.5), color: 0xc8a878, o: { x, y: y + 1.5, z: z - 1.55 } });
      sp.push({ geo: G.box(4.6, 0.34, 0.03), color: 0x9aa0a8, o: { x: x + 0.3, y: y + 1.62, z: z - 1.9, rz: 0.04 } });
      for (const sx of [-2.2, 2.8]) sp.push({ geo: G.cyl(0.05, 0.05, 0.6, 5), color: WOOD[0], o: { x: x + sx, y: y + 1.75, z: z - 1.9 } });
      A.saw = add(mesh9(sp));
    }
  }
  if (lvl && !lvl.isObject3D) lvl.act9 = A;
  return A;
}
