// Act X's code props (docs/act10-contract.md §2-4, §7-10). Build7's, build8's and build9's conventions: made in code, plain
// lit materials that read under the noon sun, geometries baked once per zone and disposed with it.
//   act10Level(L, lvl)   adds to lvl.group and returns the handles, kept as lvl.act10:
//     floors:  floors [{ k, x, z, r, mesh }], marble (mesh), rim (mesh), bowls [{ k, x, z, mesh, setReady(b), setGiven(b) }],
//              stones [{ k, x, z, mesh, setBowl(b) }], stacks, wheat, walls, awning, bedWater { mesh, setFlow(k) },
//              poolWater { mesh, setFull(b) }
//     gully:   planes (mesh), shades (mesh), dams [{ k, x, z, mesh, open(k 0..1) }], sluices [{ k, x, z, mesh, setPulled(b) }],
//              pools [{ k, x, z, r, mesh, setOpen(b), drop(k) }], runs [{ k, mesh, setFlow(k 0..1) }], greatDam { mesh,
//              open(k) }, greatSluice, spring { mesh, setOpen(b) }, boasts [{ k, x, z, mesh, setReady(b), setUsed(b) }],
//              fords (mesh)
//   whirlMesh(r)         a whirlwind's body (world10 moves and turns it: userData.spin(dt), userData.fade(k))
//   boulderMesh(s)       one of the Drakos's boulders in the air (world10 throws it)
//   waterScroll(dt)      the running water's flow (world10 calls it every frame)
import * as THREE from 'three';
import { G } from '../gfx/rig.js';
import { R } from '../gfx/gfx.js';
import { RNG } from '../core/util.js';
import { groundY } from './genlib.js';
import { bake, jitter, occlude, hash2 } from './build.js';
import { tex } from '../gfx/textures.js';

const STONE = [0xa89e88, 0x9c927e, 0xb4aa94, 0x8e8672, 0xbcb29c], MARBLE = [0xb4b6b2, 0xa6a8a5, 0xc0c2bd, 0x9a9c99, 0xaeb0ac];
const STRAW = [0xe0c060, 0xd2b050, 0xecd078, 0xc4a044], WHEAT = [0xd8ac3c, 0xc89a30, 0xe2b84a, 0xb88a28], WOOD = 0x6a5236, WOODD = 0x4a3826;
const LEAF = [0x3f6a2a, 0x4a7a30, 0x34582a, 0x58883a], BARK = [0x9a9680, 0x848a72, 0xb0a98f, 0x74745f], CLAY = 0xa05a34, ROCK10 = [0x9c9484, 0x8e8676, 0xaaa292, 0x827a6c];
let MAT10 = null, SHADE10 = null, WATER = null;
const mat10 = () => (MAT10 ||= occlude(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
const mesh10 = (parts, shadow = true) => { const m = new THREE.Mesh(bake(parts), mat10()); m.castShadow = shadow; m.receiveShadow = true; return m; };
const glow10 = (color, opacity) => { const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }); m.userData.own = true; return m; };

// ---------- the water: one small ripple map, scrolled; two materials (running and clear; standing and green) ----------
function rippleTex(streaks) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), rr = RNG(streaks ? 71 : 73);
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < (streaks ? 70 : 40); i++) {
    const x = rr.range(0, 128), y = rr.range(0, 128), len = streaks ? rr.range(14, 46) : rr.range(6, 14), a = rr.range(0.05, 0.22);
    g.strokeStyle = i % 3 ? `rgba(20,70,110,${a})` : `rgba(255,255,255,${a + 0.25})`; g.lineWidth = rr.range(1, 3);
    for (const [ox, oy] of [[0, 0], [128, 0], [-128, 0], [0, 128], [0, -128]]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + rr.range(-3, 3), y + oy + len / 2, x + ox + rr.range(-2, 2), y + oy + len); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2;
  return t;
}
function water() {
  if (WATER) return WATER;
  const run = rippleTex(true), still = rippleTex(false);
  WATER = {
    run, still,
    clear: new THREE.MeshBasicMaterial({ map: run, color: 0x58b8ea, transparent: true, opacity: 0.88, depthWrite: false }),
    pool: new THREE.MeshBasicMaterial({ map: still, color: 0x4aa6dc, transparent: true, opacity: 0.9, depthWrite: false }),
    green: new THREE.MeshBasicMaterial({ map: still, color: 0x2c4c44, transparent: true, opacity: 0.95, depthWrite: false })
  };
  return WATER;
}
export function waterScroll(dt) { if (!WATER) return; WATER.run.offset.y -= dt * 0.42; WATER.still.offset.x += dt * 0.02; WATER.still.offset.y += dt * 0.013; }
// a strip of water along a line of points (first point: the upstream end), w wide, at height y; setFlow(k) shows the
// first k of its length (the water coming down)
function ribbon(pts, wide, y, mat) {
  const n = pts.length, pos = new Float32Array(n * 6), uv = new Float32Array(n * 4), idx = [];
  let s = 0;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], p = pts[i]; let dx = b.x - a.x, dz = b.z - a.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    if (i) s += Math.hypot(p.x - pts[i - 1].x, p.z - pts[i - 1].z);
    pos.set([p.x - dz * wide / 2, y, p.z + dx * wide / 2, p.x + dz * wide / 2, y, p.z - dx * wide / 2], i * 6);
    uv.set([0, s / 3.2, 1, s / 3.2], i * 4);
    if (i < n - 1) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
  const m = new THREE.Mesh(geo, mat); m.renderOrder = 1; m.frustumCulled = false;
  // (flow: how much of its length shows, 0-1; the handle is kept as it is, never copied: its own fields are read back)
  const h = { mesh: m, segs: n - 1, flow: 1 };
  h.setFlow = (u) => { h.flow = u; m.visible = u > 0.001; geo.setDrawRange(0, Math.max(0, Math.min(h.segs, Math.round(u * h.segs))) * 6); };
  return h;
}
function disc(x, z, r, y, mat) {
  const geo = new THREE.CircleGeometry(r, 28); geo.rotateX(-Math.PI / 2);
  const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * r / 2.2, uv.getY(i) * r / 2.2);
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.renderOrder = 1;
  return m;
}

// ---------- small things the world makes on its own ----------
// a whirlwind: four open shells of pale dust, each turning at its own rate, widening upward; a faint ring on the ground
let WHIRL_TEX = null;
function whirlTex() {
  if (WHIRL_TEX) return WHIRL_TEX;
  const c = document.createElement('canvas'); c.width = 64; c.height = 128;
  const g = c.getContext('2d'), rr = RNG(91);
  g.clearRect(0, 0, 64, 128);
  g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(0, 0, 64, 128);
  for (let i = 0; i < 34; i++) { const x = rr.range(0, 64), y = rr.range(0, 128), len = rr.range(20, 60); g.strokeStyle = `rgba(255,255,255,${rr.range(0.35, 0.95)})`; g.lineWidth = rr.range(2, 5); for (const ox of [0, 64, -64]) for (const oy of [0, 128, -128]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.lineTo(x + ox + len * 0.45, y + oy + len); g.stroke(); } }
  WHIRL_TEX = new THREE.CanvasTexture(c); WHIRL_TEX.wrapS = WHIRL_TEX.wrapT = THREE.RepeatWrapping;
  return WHIRL_TEX;
}
export function whirlMesh(r = 2.4) {
  const g = new THREE.Group(), shells = [], H = r * 2.6;
  for (let i = 0; i < 4; i++) {
    const u = i / 3, rb = r * (0.16 + 0.2 * u), rt = r * (0.5 + 0.5 * u), geo = new THREE.CylinderGeometry(rt, rb, H * (0.55 + 0.45 * u), 14, 1, true);
    // (dust darker than the sunlit stubble it crosses, so it reads against the gold: pale dust was lost on it)
    const mat = new THREE.MeshBasicMaterial({ map: whirlTex(), color: i % 2 ? 0x9a8458 : 0xb49c6c, transparent: true, opacity: 0.85 - 0.1 * i, depthWrite: false, side: THREE.DoubleSide }); mat.userData.own = true;
    const m = new THREE.Mesh(geo, mat); m.position.y = H * (0.55 + 0.45 * u) / 2 + 0.05; m.renderOrder = 4; g.add(m); shells.push(m);
  }
  const ring = new THREE.Mesh(new THREE.RingGeometry(r * 0.84, r, 36), new THREE.MeshBasicMaterial({ color: 0xfff6dc, transparent: true, opacity: 0.7, depthWrite: false })); ring.material.userData.own = true;
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.07; ring.renderOrder = 3; g.add(ring);
  g.userData.spin = (dt) => { shells.forEach((m, i) => { m.rotation.y += dt * (3.4 - i * 0.6) * (i % 2 ? 1 : 1.25); }); };
  g.userData.fade = (k) => { shells.forEach((m, i) => { m.material.opacity = (0.85 - 0.1 * i) * k; }); ring.material.opacity = 0.7 * k; g.visible = k > 0.01; };
  return g;
}
// the kerchief over a Leader's head (the one to go for): a small white cloth and a warm glow
export function kerchiefMesh() {
  const g = new THREE.Group();
  const cm = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }); cm.userData.own = true;
  const m = new THREE.Mesh(bake([{ geo: G.cone(0.2, 0.34, 3), color: 0xfffaf0, o: { rx: Math.PI, sz: 0.25 } }, { geo: G.cone(0.13, 0.22, 3), color: 0xf0e8d8, o: { rx: Math.PI, y: -0.1, x: 0.06, sz: 0.25, ry: 0.5 } }]), cm);
  const sm = new THREE.SpriteMaterial({ map: tex('dot'), color: 0xffe9a0, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }); sm.userData.own = true;
  const hl = new THREE.Sprite(sm); hl.scale.setScalar(0.95);
  g.add(m, hl);
  return g;
}
export function boulderMesh(s = 1) {
  const m = mesh10([{ geo: jitter(G.dodeca(0.8 * s), 0.14, 2001), color: ROCK10[1] }, { geo: jitter(G.dodeca(0.5 * s), 0.1, 2002), color: ROCK10[3], o: { x: 0.35 * s, y: 0.3 * s } }], true);
  return m;
}
// a clay bowl of milk and honey
function bowlParts(x, y, z, s = 1) {
  return [
    { geo: G.lathe([[0.02, 0], [0.16 * s, 0.02 * s], [0.25 * s, 0.11 * s], [0.27 * s, 0.17 * s]], 10), color: CLAY, o: { x, y, z } },
    { geo: G.cyl(0.23 * s, 0.2 * s, 0.03 * s, 10), color: 0xfff8e8, o: { x, y: y + 0.13 * s, z } },
    { geo: G.ball(0.05 * s, 6, 4), color: 0xf0b030, o: { x: x + 0.06 * s, y: y + 0.15 * s, z: z + 0.03 * s } }
  ];
}
// a threshing floor: rings of flat worn slabs on a bed of beaten earth, a kerb of stones on edge; white for the Marble Floor
function floorParts(x, y, z, r, seed, marble) {
  const rr = RNG(seed), parts = [], pal = marble ? MARBLE : STONE;
  parts.push({ geo: G.cyl(r + 0.1, r + 0.2, 0.06, 40), color: marble ? 0x868884 : 0xa8a08e, o: { x, y: y + 0.01, z } });
  for (let rk = 0.9; rk < r - 0.5; rk += 1.42) {
    const n = Math.max(4, Math.round((2 * Math.PI * rk) / 1.55)), a0 = rr.range(0, 6.28);
    for (let j = 0; j < n; j++) {
      const a = a0 + (j / n) * Math.PI * 2, wv = ((2 * Math.PI * rk) / n) * rr.range(0.86, 0.97);
      parts.push({ geo: jitter(G.box(wv, 0.1, rr.range(1.18, 1.36)), 0.03, 3000 + ((j * 7 + Math.round(rk * 10)) % 31)), color: rr.pick(pal), o: { x: x + Math.sin(a) * rk, y: y + 0.045 + rr.range(0, 0.012), z: z + Math.cos(a) * rk, ry: a } });
    }
  }
  const nk = Math.round((2 * Math.PI * r) / 0.95);
  for (let j = 0; j < nk; j++) { const a = (j / nk) * Math.PI * 2; parts.push({ geo: jitter(G.box(0.8, 0.3, 0.26), 0.04, 3100 + (j % 17)), color: rr.pick(pal), o: { x: x + Math.sin(a) * (r + 0.12), y: y + 0.12, z: z + Math.cos(a) * (r + 0.12), ry: a } }); }
  return parts;
}

export function act10Level(L, lvl) {
  const group = lvl?.isObject3D ? lvl : lvl?.group || new THREE.Group(), S = L?.spots || {};
  const A = { floors: [], bowls: [], stones: [], dams: [], sluices: [], pools: [], runs: [], boasts: [], marble: null, rim: null, stacks: null, wheat: null, walls: null, awning: null, bedWater: null, poolWater: null, planes: null, shades: null, greatDam: null, greatSluice: null, spring: null, fords: null, all: [] };
  const gy = (x, z) => { try { return L?.hgt ? groundY(L, x, z) : 0; } catch (e) { return 0; } };
  const add = (m) => { group.add(m); A.all.push(m); return m; };
  const rr = RNG(((L?.seed || 1) ^ 0xa011) >>> 0), W = water(), hiQ = R.quality >= 1;
  const halo = (r = 0.7, color = 0xffe9a0) => { const h = new THREE.Mesh(new THREE.CircleGeometry(r, 18), glow10(color, 0.55)); h.rotation.x = -Math.PI / 2; h.visible = false; h.renderOrder = 3; return h; };
  if (L?.type === 'floors') {
    // ---- the three great threshing floors and their poles ----
    for (const f of S.floors || []) {
      const y = gy(f.x, f.z), parts = floorParts(f.x, y, f.z, f.r, 4100 + f.k * 13, false);
      parts.push({ geo: G.cyl(0.1, 0.14, 2.7, 7), color: WOODD, o: { x: f.x, y: y + 1.35, z: f.z } }, { geo: G.torus(0.2, 0.04, 4, 10), color: 0x3a3a3e, o: { x: f.x, y: y + 1.0, z: f.z, rx: Math.PI / 2 } }, { geo: jitter(G.cyl(0.42, 0.5, 0.3, 8), 0.04, 4190), color: STONE[3], o: { x: f.x, y: y + 0.15, z: f.z } });
      const m = add(mesh10(parts, false)); m.receiveShadow = true;
      A.floors.push({ k: f.k, x: f.x, z: f.z, r: f.r, mesh: m });
    }
    // ---- the Marble Floor, its rim of low wall, the three offering stands ----
    if (S.arena) {
      const a = S.arena, y = gy(a.x, a.z);
      A.marble = add(mesh10(floorParts(a.x, y, a.z, a.r - 0.2, 4300, true), false));
      const wp = [];
      for (const c of S.rimWall || []) {
        const yy = gy(c.x, c.z);
        wp.push({ geo: jitter(G.box(0.66, 0.52, 0.66), 0.05, 4400 + ((c.x * 7 + c.z) | 0) % 17), color: rr.pick(MARBLE), o: { x: c.x + rr.range(-0.05, 0.05), y: yy + 0.26, z: c.z + rr.range(-0.05, 0.05), ry: rr.range(-0.2, 0.2) } });
        wp.push({ geo: jitter(G.box(0.58, 0.34, 0.58), 0.05, 4430 + ((c.x * 3 + c.z * 5) | 0) % 13), color: rr.pick(STONE), o: { x: c.x, y: yy + 0.68, z: c.z, ry: rr.range(-0.25, 0.25) } });
      }
      if (wp.length) A.rim = add(mesh10(wp));
      for (const b of S.bowls || []) {
        const yy = gy(b.x, b.z), g = new THREE.Group(); g.position.set(b.x, yy, b.z);
        g.add(mesh10([{ geo: jitter(G.cyl(0.3, 0.38, 0.85, 7), 0.04, 4500 + b.k), color: MARBLE[3], o: { y: 0.42 } }, { geo: jitter(G.box(0.8, 0.1, 0.8), 0.03, 4510 + b.k), color: MARBLE[1], o: { y: 0.9 } }]));
        const bowl = mesh10(bowlParts(0, 0.95, 0, 1.25), false); bowl.visible = false; g.add(bowl);
        const hl = halo(1.5); hl.position.y = 0.06; g.add(hl);
        add(g);
        const it = { k: b.k, x: b.x, z: b.z, mesh: g, ready: false, given: false };
        it.setReady = (on) => { it.ready = !!on; bowl.visible = !!on || it.given; hl.visible = !!on; };
        it.setGiven = (on) => { it.given = !!on; bowl.visible = !!on || it.ready; if (on) hl.visible = false; };
        A.bowls.push(it);
      }
    }
    // ---- the nine wayside stones: a standing stone with a flat top; its bowl once she has left one ----
    for (const s of S.stones || []) {
      const y = gy(s.x, s.z), g = new THREE.Group(); g.position.set(s.x, y, s.z); g.rotation.y = hash2(s.x, s.z) * 6.28;
      g.add(mesh10([{ geo: jitter(G.box(0.62, 0.95, 0.44), 0.07, 4600 + s.k), color: STONE[(s.k + 1) % 5], o: { y: 0.47 } }, { geo: jitter(G.box(0.86, 0.12, 0.66), 0.04, 4620 + s.k), color: STONE[s.k % 5], o: { y: 0.98 } }, { geo: jitter(G.dodeca(0.22), 0.05, 4640 + s.k), color: STONE[3], o: { x: 0.5, y: 0.12, z: 0.2 } }]));
      const bowl = mesh10(bowlParts(0, 1.04, 0, 1.1), false); bowl.visible = false; g.add(bowl);
      add(g);
      const it = { k: s.k, x: s.x, z: s.z, mesh: g }; it.setBowl = (on) => { bowl.visible = !!on; };
      A.stones.push(it);
    }
    // ---- the haystacks ----
    const hp = [];
    for (const q of S.stacks || []) {
      const y = gy(q.x, q.z), s = q.s || 1;
      hp.push({ geo: jitter(G.dome(1.15 * s, 0.5, 9), 0.1, 4700 + ((q.x * 3 + q.z) | 0) % 23), color: rr.pick(STRAW), o: { x: q.x, y: y + 0.55 * s, z: q.z, sy: 1.55 } });
      hp.push({ geo: jitter(G.cyl(1.12 * s, 1.2 * s, 0.6 * s, 9), 0.08, 4730 + ((q.x + q.z * 5) | 0) % 19), color: rr.pick(STRAW), o: { x: q.x, y: y + 0.3 * s, z: q.z } });
      hp.push({ geo: G.cyl(0.04, 0.05, 0.9 * s, 5), color: WOODD, o: { x: q.x, y: y + 2.45 * s, z: q.z } });
    }
    if (hp.length) A.stacks = add(mesh10(hp));
    // ---- the standing corn: tufts of wheat over each field (fewer on low quality) ----
    const tp = [];
    for (const f of L.wheat || []) {
      const fr = RNG((L.seed || 1) * 97 + f.x0 * 31 + f.z0), n = Math.round((f.x1 - f.x0 + 1) * (f.z1 - f.z0 + 1) * (hiQ ? 3.2 : 1.5));
      // (a bed of the corn's own colour under the tufts, so the field reads as one standing block from above)
      { const bw = f.x1 - f.x0 + 1, bd = f.z1 - f.z0 + 1, cx = f.x0 + bw / 2, cz = f.z0 + bd / 2; tp.push({ geo: jitter(G.box(bw + 0.3, 0.34, bd + 0.3), 0.12, 4750 + f.x0), color: 0xb08a2c, o: { x: cx, y: gy(cx, cz) + 0.16, z: cz } }); }
      for (let j = 0; j < n; j++) {
        const x = fr.range(f.x0 + 0.1, f.x1 + 0.9), z = fr.range(f.z0 + 0.1, f.z1 + 0.9), hh = fr.range(0.8, 1.15);
        tp.push({ geo: G.cone(fr.range(0.16, 0.26), hh, 4), color: WHEAT[j % 4], o: { x, y: gy(x, z) + hh / 2 + 0.1, z, rx: fr.range(-0.2, 0.2), rz: fr.range(-0.2, 0.2), ry: fr.range(0, 3) } });
      }
    }
    if (tp.length) { const m = new THREE.Mesh(bake(tp), mat10()); m.receiveShadow = true; A.wheat = add(m); }
    // ---- the dry-stone walls (Act VIII's, sun-bleached) ----
    const wl = [];
    for (const run of L.walls || []) {
      const alongX = run.z0 === run.z1, n = alongX ? run.x1 - run.x0 + 1 : run.z1 - run.z0 + 1;
      for (let k = 0; k < n; k++) {
        const cx = (alongX ? run.x0 + k : run.x0) + 0.5, cz = (alongX ? run.z0 : run.z0 + k) + 0.5, y = gy(cx, cz);
        for (let j = 0; j < 2; j++) {
          const o = (j - 0.5) * 0.5 + rr.range(-0.06, 0.06), hh = rr.range(0.42, 0.56), ww = rr.range(0.5, 0.62);
          wl.push({ geo: jitter(G.box(alongX ? ww : 0.62, hh, alongX ? 0.62 : ww), 0.05, 4800 + ((k * 7 + j) % 23)), color: rr.pick(STONE), o: { x: cx + (alongX ? o : rr.range(-0.05, 0.05)), y: y + hh / 2, z: cz + (alongX ? rr.range(-0.05, 0.05) : o), ry: rr.range(-0.12, 0.12) } });
        }
        if (k % 2 === 0) wl.push({ geo: jitter(G.box(alongX ? 0.7 : 0.42, 0.3, alongX ? 0.42 : 0.7), 0.04, 4870 + (k % 11)), color: STONE[4], o: { x: cx, y: y + 0.7, z: cz, ry: rr.range(-0.25, 0.25) } });
      }
    }
    if (wl.length) A.walls = add(mesh10(wl));
    // ---- the reapers' awning at the camp: four poles, a cloth, a water jar in its shade ----
    if (S.awning) {
      const a = S.awning, y = gy(a.x, a.z), g = new THREE.Group(); g.position.set(a.x, y, a.z); g.rotation.y = a.rot || 0;
      const ap = [];
      for (const [px, pz] of [[-1.5, -1.1], [1.5, -1.1], [-1.5, 1.1], [1.5, 1.1]]) ap.push({ geo: G.cyl(0.05, 0.06, 2.2, 5), color: WOODD, o: { x: px, y: 1.1, z: pz } });
      ap.push({ geo: G.box(3.4, 0.05, 2.6), color: 0xe8dcc0, o: { y: 2.22, rz: 0.06 } }, { geo: G.box(3.4, 0.05, 0.5), color: 0xb04030, o: { y: 2.25, z: 1.0, rz: 0.06 } });
      ap.push({ geo: G.lathe([[0.05, 0], [0.22, 0.06], [0.3, 0.3], [0.2, 0.58], [0.1, 0.66], [0.13, 0.72]], 9), color: CLAY, o: { x: 0.9, z: -0.5 } });
      g.add(mesh10(ap)); A.awning = add(g);
    }
    // ---- the stream bed's water and the pool (hidden until the act is done: world10) ----
    if (S.bed?.length > 2) { const h = ribbon(S.bed.slice(0, -1), 4.6, -0.3, W.clear); h.setFlow(0); add(h.mesh); A.bedWater = h; }
    if (S.pool) { const m = disc(S.pool.x, S.pool.z, S.pool.r + 1.2, -0.22, W.pool); m.visible = false; add(m); A.poolWater = { mesh: m, setFull: (on) => { m.visible = !!on; } }; }
  }
  if (L?.type === 'gully') {
    // ---- the plane trees (one mesh) and the pools of shade under them (one mesh) ----
    const pp = [], sp = [];
    for (const p of S.planes || []) {
      const y = gy(p.x, p.z), s = p.s || 1, pr = RNG(((p.x * 131 + p.z * 17) | 0) + 5);
      // (a tall tree: the crown stands well above the camera's line to the ground at its foot and is narrower than its
      // shade, so a hero in the shade is seen and only one right behind the crown is dissolved through it)
      for (let j = 0; j < 5; j++) pp.push({ geo: jitter(G.cyl(0.3 * s - j * 0.035, 0.46 * s - j * 0.04, 0.95 * s, 7), 0.04, 5000 + j), color: BARK[(j + (p.x | 0)) % 4], o: { x: p.x, y: y + (0.47 + j * 0.9) * s, z: p.z, ry: pr.range(0, 3) } });
      for (let j = 0; j < 3; j++) { const a = pr.range(0, 6.28); pp.push({ geo: G.cyl(0.08 * s, 0.15 * s, 2.4 * s, 5), color: BARK[j], o: { x: p.x + Math.sin(a) * 0.75 * s, y: y + 5.0 * s, z: p.z + Math.cos(a) * 0.75 * s, rx: Math.cos(a) * 0.65, rz: -Math.sin(a) * 0.65 } }); }
      const n = hiQ ? 7 : 5;
      for (let j = 0; j < n; j++) { const a = (j / n) * 6.28 + pr.range(-0.3, 0.3), d = j === 0 ? 0 : pr.range(1.1, 2.0) * s; pp.push({ geo: jitter(G.ico(pr.range(1.15, 1.55) * s, 1), 0.2, 5100 + j), color: LEAF[j % 4], soft: true, o: { x: p.x + Math.sin(a) * d, y: y + (j === 0 ? 7.0 : pr.range(5.8, 6.6)) * s, z: p.z + Math.cos(a) * d, sy: 0.7 } }); }
      const sg = new THREE.CircleGeometry(p.r, 22); sg.rotateX(-Math.PI / 2);
      sp.push({ geo: sg, color: 0x000000, o: { x: p.x, y: y + 0.035, z: p.z } });
    }
    if (pp.length) A.planes = add(mesh10(pp));
    if (sp.length) { const m = new THREE.Mesh(bake(sp), (SHADE10 ||= new THREE.MeshBasicMaterial({ color: 0x0a1408, transparent: true, opacity: 0.34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))); m.renderOrder = 1; A.shades = add(m); }
    // ---- a dam: boulders across the bed, the middle ones its gate (they roll aside and down as it opens) ----
    const dam = (d, big, seed) => {
      const g = new THREE.Group(), y = gy(d.x, d.z), dr = RNG(seed), span = big ? 3.2 : 2.5, wall = [], gate = [];
      g.position.set(d.x, 0, d.z); g.rotation.y = d.dir || 0;
      const n = big ? 13 : 9;
      for (let j = 0; j < n; j++) {
        const u = -span + (2 * span * j) / (n - 1), mid = Math.abs(u) < (big ? 1.5 : 1.2), top = j % 2;
        const part = { geo: jitter(G.dodeca(dr.range(0.62, 0.92) * (big ? 1.18 : 1)), 0.14, seed + j), color: dr.pick(ROCK10), o: { x: u, y: (mid ? -0.2 : 0.25) + (top ? 0.62 : 0), z: dr.range(-0.3, 0.3), ry: dr.range(0, 3) } };
        (mid ? gate : wall).push(part);
      }
      const wm = mesh10(wall), gm = mesh10(gate); g.add(wm, gm); wm.position.y = y; gm.position.y = y;
      add(g);
      const h = { mesh: g, u: 0, k: d.k || 0, x: d.x, z: d.z };
      h.open = (u) => { h.u = u; gm.position.set(0, y - 1.5 * u, 0.5 * u); gm.rotation.x = 0.5 * u; gm.visible = u < 0.995; };
      return h;
    };
    const sluice = (st, toward, seed) => {
      const g = new THREE.Group(), y = gy(st.x, st.z); g.position.set(st.x, y, st.z); g.rotation.y = Math.atan2(toward.x - st.x, toward.z - st.z);
      g.add(mesh10([{ geo: jitter(G.box(0.7, 1.15, 0.36), 0.05, seed), color: ROCK10[2], o: { y: 0.57 } }, { geo: G.torus(0.13, 0.03, 4, 8), color: 0x3a3a3e, o: { y: 0.95, z: 0.2 } }]));
      const lever = mesh10([{ geo: G.cyl(0.045, 0.055, 1.7, 5), color: WOOD, o: { y: 0.85 } }], false); lever.position.set(0.25, 0.3, 0.26); lever.rotation.z = -0.5; g.add(lever);
      const hl = halo(1.3); hl.position.y = 0.06; g.add(hl);
      add(g);
      const h = { k: 0, x: st.x, z: st.z, mesh: g }; h.setPulled = (on) => { lever.rotation.z = on ? 0.9 : -0.5; }; h.setReady = (on) => { hl.visible = !!on; };
      return h;
    };
    for (const d of S.dams || []) {
      A.dams.push(dam(d, false, 5200 + d.k * 17));
      { const s = sluice(d.stone, d, 5300 + d.k); s.k = d.k; A.sluices.push(s); }
    }
    if (S.greatDam) { A.greatDam = dam(S.greatDam, true, 5400); A.greatSluice = sluice(S.greatDam.stone, S.greatDam, 5410); }
    // ---- the pools: standing and green while their dam holds, clear and a hand lower once it is open ----
    const pool = (P) => {
      const m = disc(P.x, P.z, P.r + 1.3, -0.12, W.green); add(m);
      const h = { k: P.k, x: P.x, z: P.z, r: P.r, mesh: m, isOpen: false };
      h.setOpen = (on) => { h.isOpen = !!on; m.material = on ? W.pool : W.green; m.position.y = on ? -0.34 : -0.12; };
      h.drop = (k) => { m.position.y = -0.12 - 0.22 * k; if (k > 0.5) m.material = W.pool; };
      return h;
    };
    for (const P of S.pools || []) A.pools.push(pool(P));
    if (S.spring) A.spring = pool({ ...S.spring, k: 0 });
    // ---- the bed's four runs of water (hidden until their dam is opened) ----
    for (const st of L.stretches || []) { const h = ribbon(st.pts, 4.6, -0.3, W.clear); h.k = st.k; h.setFlow(0); add(h.mesh); A.runs.push(h); }
    // ---- the slab bridges over the bed ----
    const fp = [];
    for (const f of S.fords || []) {
      const y = gy(f.x, f.z), c = Math.cos(f.dir), s = Math.sin(f.dir);
      for (const u of [-0.95, 0.95]) fp.push({ geo: jitter(G.box(4.6, 0.2, 1.75), 0.05, 5500 + ((f.x + u * 3) | 0) % 13), color: rr.pick(ROCK10), o: { x: f.x + s * u, y: y + 0.03, z: f.z + c * u, ry: f.dir } });
    }
    if (fp.length) A.fords = add(mesh10(fp, false));
    // ---- the two boast stones in the hollow: the head of cheese, the lark in its cage ----
    for (const b of S.boasts || []) {
      const y = gy(b.x, b.z), g = new THREE.Group(); g.position.set(b.x, y, b.z);
      g.add(mesh10([{ geo: jitter(G.cyl(0.55, 0.65, 0.6, 8), 0.06, 5600 + b.k), color: ROCK10[b.k % 4], o: { y: 0.3 } }]));
      let thing;
      if (b.k === 1) thing = mesh10([{ geo: G.cyl(0.3, 0.32, 0.2, 12), color: 0xf6eed2, o: { y: 0.7 } }, { geo: G.cyl(0.31, 0.31, 0.03, 12), color: 0xe6d8a8, o: { y: 0.81 } }], false);
      else { const cp = [{ geo: G.cyl(0.26, 0.26, 0.04, 9), color: WOOD, o: { y: 0.62 } }, { geo: G.cyl(0.05, 0.26, 0.18, 9), color: WOOD, o: { y: 1.1 } }, { geo: G.ball(0.07, 6, 5), color: 0x9a7a48, o: { y: 0.74, sz: 1.5 } }, { geo: G.ball(0.045, 5, 4), color: 0xb89058, o: { y: 0.8, z: 0.08 } }]; for (let j = 0; j < 8; j++) { const a = (j / 8) * 6.28; cp.push({ geo: G.cyl(0.012, 0.012, 0.42, 4), color: WOODD, o: { x: Math.sin(a) * 0.24, y: 0.83, z: Math.cos(a) * 0.24 } }); } thing = mesh10(cp, false); }
      thing.visible = false; g.add(thing);
      const hl = halo(1.5); hl.position.y = 0.06; g.add(hl);
      add(g);
      const it = { k: b.k, x: b.x, z: b.z, mesh: g };
      it.setReady = (on) => { thing.visible = !!on; hl.visible = !!on; thing.scale.set(1, 1, 1); };
      it.setUsed = (on) => { hl.visible = false; if (on) { thing.visible = true; if (b.k === 1) thing.scale.set(1.25, 0.45, 1.25); else thing.visible = false; } };
      A.boasts.push(it);
    }
    // ---- the camp: a stone seat round the Great Plane Tree ----
    if (S.planes?.[0]) { const p = S.planes[0], y = gy(p.x, p.z), bp = []; for (let j = 0; j < 9; j++) { const a = (j / 9) * 6.28; bp.push({ geo: jitter(G.box(0.9, 0.42, 0.5), 0.05, 5700 + j), color: rr.pick(ROCK10), o: { x: p.x + Math.sin(a) * 1.5, y: y + 0.21, z: p.z + Math.cos(a) * 1.5, ry: a } }); } add(mesh10(bp)); }
  }
  void tex;
  if (lvl && !lvl.isObject3D) lvl.act10 = A;
  return A;
}
