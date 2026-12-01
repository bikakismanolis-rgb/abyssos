// Act IX's code props (docs/act9-contract.md §2-4). Build7's and build8's conventions: made in code, plain materials,
// geometries baked once per zone and disposed with it. The light that matters is fire: the doorways glow and the hearths
// burn once world9 wakes them; the cracks' gold is theirs until a lid is laid.
//   act9Level(L, lvl)   adds to lvl.group and returns the handles, kept as lvl.act9:
//     folds:   huts [{ k, x, z, mesh, door (glow), setLit(b) }], hearths [{ k, x, z, mesh }] (build7's lookout hearth with
//              a cover stone), roosters [{ k, x, z, mesh, great, setAwake(b), flap(k) }] (the huts' own, by hut k),
//              foldRoosters [{ k, x, z, mesh, ... }] (the Great Fold's), wall (mesh), holes (mesh), folds [mesh],
//              greatHole (mesh), torches [{ x, z, flame, setLit(b) }]
//     burrows: cracks [{ k, x, z, mesh, setLid(b) }], sideCracks [...], greatCrack {...}, coils [{ k, mesh, setGone(b, anim) }],
//              beds (mesh), heaps (mesh)
//   sackMesh()          one sack of seed (world9 makes them breakable actors)
//   roosterMesh()       a rooster (a body, a fan of a tail, a red comb)
import * as THREE from 'three';
import { G } from '../gfx/rig.js';
import { RNG } from '../core/util.js';
import { groundY } from './genlib.js';
import { bake, jitter, occlude, hash2, flameMesh } from './build.js';
import { act7Prop } from './build7.js';
import { tex } from '../gfx/textures.js';

const STONE = [0x8a857c, 0x7a766e, 0x96918a, 0x6e6a64, 0xa09a90], SNOW = [0xf2eeea, 0xe8e4e0, 0xfaf8f4], STRAW = [0xc8a850, 0xb89844, 0xd8b860];
const WOOD = 0x5a4632, WOODD = 0x3a2a1c, SACK = [0xc8b48c, 0xb8a47c, 0xd2c098], CORD = 0x6a5438;
let MAT9 = null;
const mat9 = () => (MAT9 ||= occlude(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
const mesh9 = (parts, shadow = true) => { const m = new THREE.Mesh(bake(parts), mat9()); m.castShadow = shadow; m.receiveShadow = true; return m; };
const glow9 = (color, opacity) => { const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); m.userData.own = true; return m; };

// ---------- small things the world makes on its own ----------
export function sackMesh() {
  const g = new THREE.Group(), r = RNG(Math.floor(Math.random() * 1e6));
  g.add(mesh9([
    { geo: jitter(G.ball(0.36, 8, 6), 0.05, 901), color: r.pick(SACK), o: { y: 0.32, sy: 1.1 } },
    { geo: jitter(G.cyl(0.14, 0.22, 0.26, 7), 0.03, 902), color: SACK[1], o: { y: 0.74 } },
    { geo: G.torus(0.15, 0.03, 4, 8), color: CORD, o: { y: 0.66, rx: Math.PI / 2 } },
    { geo: G.dodeca(0.06), color: 0xe8c860, o: { x: 0.18, y: 0.86, z: 0.05 } }
  ]));
  return g;
}
export function roosterMesh(s = 1) {
  const g = new THREE.Group();
  const body = mesh9([
    { geo: jitter(G.ball(0.2, 8, 6), 0.02, 911), color: 0xb04a20, o: { y: 0.28, sx: 0.8, sz: 1.25 } },
    { geo: G.ball(0.1, 7, 5), color: 0xc85a24, o: { y: 0.5, z: 0.16 } },
    { geo: G.box(0.04, 0.09, 0.12), color: 0xe82020, o: { y: 0.62, z: 0.17 } },
    { geo: G.cone(0.03, 0.08, 4), color: 0xe0b020, o: { y: 0.5, z: 0.28, rx: Math.PI / 2 } },
    { geo: G.box(0.04, 0.07, 0.04), color: 0xe82020, o: { y: 0.42, z: 0.24 } },
    ...[-0.35, 0, 0.35].map((a, i) => ({ geo: G.cone(0.07, 0.34, 4), color: [0x1a3a2a, 0x2a2018, 0x1a3a2a][i], o: { y: 0.42, z: -0.2, rx: -0.9, rz: a } })),
    { geo: G.cyl(0.015, 0.015, 0.16, 4), color: 0xd0a020, o: { x: 0.06, y: 0.08 } },
    { geo: G.cyl(0.015, 0.015, 0.16, 4), color: 0xd0a020, o: { x: -0.06, y: 0.08 } }
  ], false);
  g.add(body); g.scale.setScalar(s);
  // a warm glow round it once it is awake (the one to go to)
  const halo = new THREE.Mesh(new THREE.CircleGeometry(0.55, 16), glow9(0xffd890, 0.5)); halo.position.set(0, 0.35, 0); halo.visible = false; g.add(halo);
  g.userData.body = body; g.userData.halo = halo;
  g.userData.setAwake = (b) => { halo.visible = !!b; };
  // a crow: the body stretches up and the head goes back (k 0..1, world9 drives it)
  g.userData.flap = (k) => { const v = Math.sin(Math.min(1, k) * Math.PI); body.scale.set(1, 1 + v * 0.18, 1); body.rotation.x = -v * 0.4; };
  return g;
}
// a fissure of light in a cave floor: a jagged strip of white-gold (additive), its rim of dark stone, and the lid Halda
// made (a long slab, hidden until laid). setLid(b): the light gone and the slab on it
function crackMesh(len, seed) {
  const g = new THREE.Group(), rr = RNG(seed), n = Math.max(6, Math.round(len * 3)), pts = [];
  for (let i = 0; i <= n; i++) { const u = -len / 2 + (len * i) / n; pts.push([u, rr.range(0.08, 0.28) * (i === 0 || i === n ? 0.3 : 1)]); }
  const shape = new THREE.Shape(); shape.moveTo(pts[0][0], 0);
  for (const [u, wv] of pts) shape.lineTo(u, wv);
  for (let i = pts.length - 1; i >= 0; i--) shape.lineTo(pts[i][0], -pts[i][1] * rr.range(0.7, 1.2));
  const sg = new THREE.ShapeGeometry(shape); sg.rotateX(-Math.PI / 2);
  const light = new THREE.Mesh(sg, glow9(0xfff0c0, 0.95)); light.position.y = 0.04; light.renderOrder = 3; g.add(light);
  const pm = glow9(0xffc860, 0.55); pm.map = tex('dot'); pm.needsUpdate = true;
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), pm); pool.rotation.x = -Math.PI / 2; pool.scale.set(len * 0.75 + 1.2, len * 0.4 + 1.0, 1); pool.position.y = 0.05; pool.renderOrder = 2; g.add(pool);
  const rim = [];
  for (let i = 0; i <= n; i++) for (const sd of [-1, 1]) rim.push({ geo: jitter(G.dodeca(rr.range(0.16, 0.3)), 0.06, 920 + i), color: rr.pick([0x2a2420, 0x3a322a, 0x4a4036]), o: { x: pts[i][0] + rr.range(-0.1, 0.1), y: 0.06, z: sd * (pts[i][1] + 0.18) } });
  g.add(mesh9(rim, false));
  const lid = mesh9([{ geo: jitter(G.box(len + 0.6, 0.18, 0.9), 0.04, 930), color: STONE[3], o: { y: 0.1 } }, { geo: G.box(len + 0.2, 0.06, 0.12), color: 0x2a2420, o: { y: 0.2, z: 0.2 } }], false);
  lid.visible = false; g.add(lid);
  g.userData.light = light; g.userData.pool = pool; g.userData.lid = lid;
  g.userData.setLid = (b) => { light.visible = !b; pool.visible = !b; lid.visible = !!b; g.userData.lidded = !!b; };
  return g;
}
// a coil of the Stoicheio's body across a passage: a thick tube along a loop that rises and falls, dark stone-grey with a
// paler belly. setGone(b, anim): it slides down into the floor (anim: over 2.5 s, world9 drives k through userData.sink)
function coilMesh(width, seed) {
  const rr = RNG(seed), pts = [], N = 16;
  for (let i = 0; i <= N; i++) {
    const u = i / N, a = u * Math.PI * 2.4, end = Math.min(u, 1 - u) < 0.08;
    pts.push(new THREE.Vector3(Math.sin(a) * width * 0.42 + (u - 0.5) * 0.6, end ? -0.5 : 0.5 + 0.35 * Math.sin(a * 0.5) + rr.range(-0.05, 0.05), (u - 0.5) * 2.4 + Math.cos(a) * 0.6));
  }
  const curve = new THREE.CatmullRomCurve3(pts), TS = 84, RS = 10;
  const geo = new THREE.TubeGeometry(curve, TS, 0.85, RS, false);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3), c = new THREE.Color(), ctr = new THREE.Vector3();
  // a body that thins toward both ends (it goes into the floor there), and a pattern of scales: dark diamonds on grey,
  // the belly pale
  for (let i = 0; i <= TS; i++) {
    const u = i / TS, k = 0.45 + 0.55 * Math.sin(Math.PI * u); curve.getPointAt(u, ctr);
    for (let j = 0; j <= RS; j++) {
      const v = i * (RS + 1) + j;
      pos.setXYZ(v, ctr.x + (pos.getX(v) - ctr.x) * k, ctr.y + (pos.getY(v) - ctr.y) * k, ctr.z + (pos.getZ(v) - ctr.z) * k);
      const belly = pos.getY(v) < ctr.y - 0.25 * k, dia = ((i + Math.floor(j * 1.5)) % 6 < 3) !== (Math.floor(j / 3) % 2 === 0);
      c.set(belly ? 0x6a6050 : dia ? 0x22201c : 0x3e3830); const sp = 0.9 + 0.2 * hash2(i, j); col[v * 3] = c.r * sp; col[v * 3 + 1] = c.g * sp; col[v * 3 + 2] = c.b * sp;
    }
  }
  pos.needsUpdate = true; geo.computeVertexNormals();
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(geo, mat9()); m.castShadow = true; m.receiveShadow = true;
  const g = new THREE.Group(); g.add(m);
  g.userData.sink = (k) => { m.position.y = -1.6 * k; g.visible = k < 0.999; };
  g.userData.setGone = (b) => { g.userData.gone = !!b; g.userData.sink(b ? 1 : 0); };
  return g;
}

export function act9Level(L, lvl) {
  const group = lvl?.isObject3D ? lvl : lvl?.group || new THREE.Group(), S = L?.spots || {};
  const A = { huts: [], hearths: [], roosters: [], foldRoosters: [], folds: [], torches: [], cracks: [], sideCracks: [], coils: [], greatCrack: null, wall: null, holes: null, greatHole: null, beds: null, heaps: null, all: [] };
  const gy = (x, z) => { try { return L?.hgt ? groundY(L, x, z) : 0; } catch (e) { return 0; } };
  const add = (m) => { group.add(m); A.all.push(m); return m; };
  const emit = (e) => { if (lvl && Array.isArray(lvl.emitters)) lvl.emitters.push(e); };
  const rr = RNG(((L?.seed || 1) ^ 0x9e11) >>> 0);
  if (L?.type === 'folds') {
    // ---- the huts: build7's shepherd's hut with snow on its roof, a glow in its doorway once its fire is awake ----
    for (const h of S.huts || []) {
      const m = act7Prop('hut', { snow: true }); m.position.set(h.x, gy(h.x, h.z), h.z); m.rotation.y = h.rot; if (!h.great) m.scale.setScalar(0.85);
      const door = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.3), glow9(0xffa850, 0.85)); door.position.set(0, 0.68, 1.34); door.visible = false; m.add(door);
      add(m);
      const hut = { k: h.k, x: h.x, z: h.z, great: h.great, mesh: m, door, lit: false };
      hut.setLit = (b) => { hut.lit = !!b; door.visible = !!b; };
      A.huts.push(hut);
      // the hearth in the yard before the door: a lookout hearth, banked (a cover stone over it, no flame)
      const hz = h.hearth, hm = act7Prop('lookHearth', {}); hm.position.set(hz.x, gy(hz.x, hz.z), hz.z); hm.rotation.y = hash2(hz.x, hz.z) * 6.28; if (!h.great) hm.scale.setScalar(0.8);
      hm.userData.setLit?.(false);
      const lid = mesh9([{ geo: jitter(G.cyl(0.62, 0.7, 0.14, 8), 0.04, 811), color: STONE[3], o: { y: 0.72 } }]); hm.add(lid); hm.userData.lid = lid;
      // the raid's ring round the hearth (world9 raids): warm gold while it holds, going red as they snuff it
      const rg = new THREE.Mesh(new THREE.RingGeometry(h.great ? 2.42 : 2.0, h.great ? 2.55 : 2.1, 48), glow9(0xffa040, 0.5)); rg.rotation.x = -Math.PI / 2; rg.position.set(hz.x, gy(hz.x, hz.z) + 0.06, hz.z); rg.renderOrder = 3; rg.visible = false; add(rg);
      const _c0 = new THREE.Color(0xffc060), _c1 = new THREE.Color(0xff2010);
      rg.userData.set = (on, k = 0, t = 0) => { rg.visible = !!on; if (!on) return; rg.material.color.copy(_c0).lerp(_c1, Math.min(1, k)); rg.material.opacity = 0.3 + 0.3 * (k > 0.05 ? Math.abs(Math.sin(t * 9)) : Math.abs(Math.sin(t * 2.2))); };
      add(hm); A.hearths.push({ k: h.k, x: hz.x, z: hz.z, great: h.great, mesh: hm, ring: rg });
      // the rooster: on the great hut's ridge; a small hut's cock on a post by its hearth
      const rm = roosterMesh(h.great ? 1.25 : 1);
      if (h.great) { rm.position.set(0, 2.55, 0); rm.rotation.y = Math.PI / 2; m.add(rm); }
      else {
        const post = mesh9([{ geo: G.cyl(0.05, 0.07, 1.25, 5), color: WOODD, o: { y: 0.62 } }, { geo: G.box(0.4, 0.05, 0.08), color: WOOD, o: { y: 1.24 } }]);
        post.position.set(h.rooster.x, gy(h.rooster.x, h.rooster.z), h.rooster.z); add(post);
        rm.position.set(0, 1.27, 0); rm.rotation.y = rr.range(0, 6.28); post.add(rm);
      }
      A.roosters.push({ k: h.k, great: h.great, mesh: rm, setAwake: rm.userData.setAwake, flap: rm.userData.flap });
    }
    // ---- the empty sheepfolds ----
    for (const f of S.folds || []) { const m = act7Prop('fold', { r: f.r }); m.position.set(f.x, gy(f.x, f.z), f.z); m.rotation.y = f.rot; add(m); A.folds.push(m); }
    // ---- the Great Fold's wall: two courses of stone a cell, snow on the cope; its roosters on posts in the wall ----
    const wp = [];
    for (const c of S.foldWall || []) {
      const y = gy(c.x, c.z);
      wp.push({ geo: jitter(G.box(0.62, 0.5, 0.62), 0.05, 940 + ((c.x * 7 + c.z) | 0) % 17), color: rr.pick(STONE), o: { x: c.x + rr.range(-0.05, 0.05), y: y + 0.25, z: c.z + rr.range(-0.05, 0.05), ry: rr.range(-0.2, 0.2) } });
      wp.push({ geo: jitter(G.box(0.56, 0.42, 0.56), 0.05, 960 + ((c.x * 3 + c.z * 5) | 0) % 13), color: rr.pick(STONE), o: { x: c.x, y: y + 0.71, z: c.z, ry: rr.range(-0.25, 0.25) } });
      wp.push({ geo: jitter(G.box(0.6, 0.12, 0.6), 0.04, 980 + ((c.x + c.z) | 0) % 7), color: rr.pick(SNOW), o: { x: c.x, y: y + 0.97, z: c.z } });
    }
    if (wp.length) A.wall = add(mesh9(wp));
    for (const p of S.roosters || []) {
      const post = mesh9([{ geo: G.cyl(0.08, 0.1, 1.7, 6), color: WOODD, o: { y: 0.85 } }, { geo: G.box(0.5, 0.06, 0.1), color: WOOD, o: { y: 1.68 } }]);
      post.position.set(p.x, gy(p.x, p.z), p.z); add(post);
      const rm = roosterMesh(1.2); rm.position.set(0, 1.71, 0); rm.rotation.y = Math.atan2(S.arena.x - p.x, S.arena.z - p.z); post.add(rm);
      A.foldRoosters.push({ k: p.k, x: p.x, z: p.z, mesh: rm, setAwake: rm.userData.setAwake, flap: rm.userData.flap });
    }
    // ---- the torches at the Great Fold's north gap ----
    for (const t of S.torches || []) {
      const post = mesh9([{ geo: G.cyl(0.05, 0.07, 1.8, 5), color: WOODD, o: { y: 0.9 } }, { geo: G.cyl(0.1, 0.07, 0.22, 6), color: 0x2a2018, o: { y: 1.86 } }]);
      post.position.set(t.x, gy(t.x, t.z), t.z); add(post);
      const fl = flameMesh(1.6, 0xffa040); fl.position.set(0, 1.95, 0); post.add(fl);
      const T = { x: t.x, z: t.z, flame: fl, lit: true }; T.setLit = (b) => { T.lit = !!b; fl.visible = !!b; };
      A.torches.push(T);
    }
    // ---- the holes in the snow: a dark mouth, a rim of thrown-up snow and soot ----
    const hp = [], hd = [];
    for (const h of S.holes || []) {
      const y = gy(h.x, h.z);
      for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2 + hash2(h.x, h.z) * 3; hp.push({ geo: jitter(G.dodeca(rr.range(0.22, 0.34)), 0.08, 1000 + k), color: k % 3 ? rr.pick(SNOW) : 0x3a3430, o: { x: h.x + Math.sin(a) * 0.78, y: y + 0.05, z: h.z + Math.cos(a) * 0.78, sy: 0.55 } }); }
      hd.push({ geo: new THREE.CircleGeometry(0.62, 12), color: 0x050404, o: { x: h.x, y: y + 0.04, z: h.z, rx: -Math.PI / 2 } });
    }
    if (hp.length) { A.holes = add(mesh9(hp, false)); const d = new THREE.Mesh(bake(hd), new THREE.MeshBasicMaterial({ vertexColors: true })); d.renderOrder = 1; add(d); }
    // ---- the Great Hole: a wide dark mouth beside the Great Fold, warm air and a little light rising out of it ----
    if (S.greatHole) {
      const h = S.greatHole, y = gy(h.x, h.z), gp = [];
      for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; gp.push({ geo: jitter(G.dodeca(rr.range(0.35, 0.55)), 0.1, 1100 + k), color: k % 2 ? rr.pick(STONE) : rr.pick(SNOW), o: { x: h.x + Math.sin(a) * 2.5, y: y + 0.12, z: h.z + Math.cos(a) * 2.5, sy: 0.6 } }); }
      const g = new THREE.Group(); g.add(mesh9(gp, false));
      const mouth = new THREE.Mesh(new THREE.CircleGeometry(2.25, 24), new THREE.MeshBasicMaterial({ color: 0x050302 })); mouth.rotation.x = -Math.PI / 2; mouth.position.set(h.x, y + 0.05, h.z); mouth.renderOrder = 1; g.add(mouth);
      const warm = new THREE.Mesh(new THREE.CircleGeometry(1.4, 20), glow9(0xffb050, 0.18)); warm.rotation.x = -Math.PI / 2; warm.position.set(h.x, y + 0.07, h.z); warm.renderOrder = 2; g.add(warm);
      A.greatHole = add(g);
      emit({ x: h.x, y: 0.4, z: h.z, type: 'motes', s: 1.4, color: 0xffd8a0 });
    }
  }
  if (L?.type === 'burrows') {
    // ---- the cracks of light, the side cracks and the Great Crack ----
    const crack = (c, len, seed, list) => { const m = crackMesh(len, seed); m.position.set(c.x, gy(c.x, c.z), c.z); m.rotation.y = (c.dir ?? Math.PI / 2) - Math.PI / 2; add(m); const it = { k: c.k, x: c.x, z: c.z, len, mesh: m, setLid: m.userData.setLid }; list?.push(it); emit({ x: c.x, y: 0.2, z: c.z, type: 'motes', s: Math.max(1, len * 0.4), color: 0xffe0a0, crack: c.k ?? 0 }); return it; };
    for (const c of S.cracks || []) crack(c, c.len, 1200 + c.k * 13, A.cracks);
    for (const c of S.sideCracks || []) crack(c, c.len, 1300 + c.k * 13, A.sideCracks);
    if (S.greatCrack) A.greatCrack = crack({ ...S.greatCrack, k: 0 }, S.greatCrack.len, 1400, null);
    // ---- the coils across the passages ----
    for (const c of S.coils || []) {
      const xs = c.cells.map(([x]) => x), width = Math.max(3, Math.max(...xs) - Math.min(...xs) + 1);
      const m = coilMesh(width, 1500 + c.k * 7); m.position.set(c.x, gy(c.x, c.z), c.z); add(m);
      A.coils.push({ k: c.k, x: c.x, z: c.z, mesh: m, setGone: m.userData.setGone, sink: m.userData.sink });
    }
    // ---- straw beds and heaps of what the host stole ----
    const bp = [];
    for (const b of S.beds || []) { const y = gy(b.x, b.z); for (let k = 0; k < 6; k++) bp.push({ geo: jitter(G.dodeca(rr.range(0.3, 0.45)), 0.1, 1600 + k), color: rr.pick(STRAW), o: { x: b.x + rr.range(-0.5, 0.5), y: y + 0.08, z: b.z + rr.range(-0.4, 0.4), sy: 0.35 } }); }
    if (bp.length) A.beds = add(mesh9(bp, false));
    const kp = [];
    for (const h of S.heaps || []) {
      const y = gy(h.x, h.z), a = h.rot || 0, cs = Math.cos(a), sn = Math.sin(a), at = (u, v) => ({ x: h.x + u * cs + v * sn, z: h.z - u * sn + v * cs });
      let p = at(-0.4, 0); kp.push({ geo: jitter(G.box(0.6, 0.45, 0.5), 0.03, 1700), color: 0x6a5238, o: { x: p.x, y: y + 0.22, z: p.z, ry: a } });
      p = at(0.35, 0.2); kp.push({ geo: G.lathe([[0.05, 0], [0.24, 0.05], [0.3, 0.25], [0.22, 0.45], [0.16, 0.5]], 9), color: 0x8a5a3a, o: { x: p.x, y, z: p.z } });
      p = at(0.1, -0.5); kp.push({ geo: G.torus(0.42, 0.06, 4, 12), color: WOODD, o: { x: p.x, y: y + 0.42, z: p.z, ry: a, rx: 0.2 } });
      p = at(-0.2, 0.55); kp.push({ geo: G.cyl(0.04, 0.04, 1.1, 5), color: WOOD, o: { x: p.x, y: y + 0.1, z: p.z, rz: Math.PI / 2 - 0.15, ry: a } });
    }
    if (kp.length) A.heaps = add(mesh9(kp));
  }
  if (lvl && !lvl.isObject3D) lvl.act9 = A;
  return A;
}
