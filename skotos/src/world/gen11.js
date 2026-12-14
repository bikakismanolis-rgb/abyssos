// Act XI's layouts as plain data (docs/act11-design.md, docs/act11-contract.md §3-4). Dusk, then night, on gen7's frame as
// Act X's (gen10.js): the same fields a gen7 layout carries, so build.js's ground, the heights and the props read it as they
// read the Threshing Floors. Each zone is tried on its seed and, while the checks below find a fault, on the next of a fixed
// row of seeds (gen7's way): the same seed always gives the same layout.
//   genReeds(seed)    112 x 184, NORTH at the top: the hero comes down the River Road from Whitecliff. The river along the
//       west side (14-20 m wide, deep: L.low), the Ferryman's Hut at the north end (the camp: old Stamatis, the waypoint, the
//       way home), the path down the east bank, swinging, never within 4 m of the water, reedbeds along the water, three
//       measuring posts at their water side (one in each third), five spring basins of the Nine Waters, willows and their
//       shade, the quarry under the east cliff and its cut blocks, the masons' camp (tents, the lime kiln, three masons and
//       young Lias), the Stone-yard at the south end (boss 1: a rim of cut blocks with two gaps, the keystone on its cradle,
//       the ring's and the bread's places) and the Bridge-foot behind it (world11 puts its exit there, as world10 the gully's).
//   L.spots   camp, waypoint, hut { x, z, rot }, npcs { ferryman, masons [3], apprentice }, riverLine [{ x, z, w }] (north
//             to south: the middle of the water and its width), posts [{ k: 1-3, x, z }], springs [{ k: 1-5, x, z }],
//             willows [{ x, z, r, s }], quarry { x0, z0, x1, z1 }, blocks [{ x, z, r, s }], masons { x, z, r },
//             tents [{ x, z, rot }], kiln { x, z }, arena { x, z, r }, rimWall [{ x, z }] (the Stone-yard's wall cells,
//             blocked), keystone, yardRing, yardBread, yardReeds { x0, z0, x1, z1 } (the reeds by the yard's west side, one
//             of L.reeds, or null), bridgeFoot { x, z }
//   L.road    the path's points, the camp to the Stone-yard's north gap;  L.reeds  [{ x0, z0, x1, z1, post? }] reedbeds
//             (cells x0..x1, z0..z1, every one open floor);  L.shade  the willows' shade (cells)
//   genBridge(seed)   112 x 168, NORTH at the top: the hero comes from the Reedbeds' Bridge-foot. The masons' night fire on
//       the north bank (the camp: the waypoint, the Master Mason after his rest, two masons, the way back), the river in flood
//       across the zone, three old piers on gravel bars joined to the banks by four fords (wading), the half-built bridge
//       drawn above them (never walked: its two abutments blocked), the lanes of the River's Stones, four spring basins, the
//       Deep Pool under the third arch and the beach beside it (boss 2: the two lamps at its rim, the name stone at the
//       pool's edge).
//   L.spots   camp, waypoint, fire { x, z } (a light), npcs { mastoras, masons [2] }, reedsBack { x, z }, riverLine
//             [{ x, z, w }] (west to east), bridgeLine [{ x, z }] (north to south), ramp { x0, z0, x1, z1 } (the north
//             bank's built ramp to pier 1), abutments [{ x, z, hw, hd }] (blocked), arches [{ k: 1-3, x0, z0, x1, z1 }]
//             (arch k from pier k south; arch 3 to the south bank), piers [{ k, x, z, r, stone: { x, z } }],
//             bars [{ k, x, z, rx, rz }], fords [{ k, x, z, dir, len, w }] (from its north end: dir with sin to +x and cos
//             to +z), pool { x, z, r }, arena { x, z, r }, lamps [{ k: 1-2, x, z }] (lamp k at the rim nearest pier k + 1),
//             nameStone { x, z }, springs [{ k: 6-9, x, z }]
//   L.lanes   [{ k, x, z, dir, len, w, pier }] the River's Stones: forge.js's flue record (x, z the lane's top on open
//             floor, dir toward the water, len to a water cell); pier the one whose reading puts it to sleep, 0 the arena's
//   L.wade    Uint8 cells: the fords' wading;  L.lee11  Uint8 cells: the lee behind each pier's foot (its east side);
//   L.shade   Uint8 cells: under the bridge's line;  L.road  the way across, camp to beach
//   reedsFaults(L), bridgeFaults(L)   what the try loop holds a layout to (empty: it holds); tools/check-act11.mjs asks more
import { RNG, fbm, clamp } from '../core/util.js';
import { base } from './gen.js';
import { circleCells, snap, BED_DRY } from './genlib.js';
import { makeDraw } from './gen5.js';
import { daylight7, finish7, settle7 } from './gen7.js';

const LAND = 1, HOLE = 3;
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const hyp = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const EMPTY = () => ({ hearths: [], lookouts: [], chests: [], sheaves: [], huts: [], slabs: [], vaults: [], npcs: {} });
const f2 = (v) => +v.toFixed(2);
export const REJECT11 = {};
const TRIES = 16;

// ---------- shared ----------
// a polyline's points a metre apart
const polyline = (pts) => { const out = []; for (let k = 1; k < pts.length; k++) { const a = pts[k - 1], b = pts[k], n = Math.max(1, Math.ceil(hyp(a, b))); for (let j = k === 1 ? 0 : 1; j <= n; j++) out.push({ x: a.x + ((b.x - a.x) * j) / n, z: a.z + ((b.z - a.z) * j) / n }); } return out; };
// the distance from p to the segment a-b, and from one segment to another (sampled at an eighth: enough at a metre's grain)
export const segD = (p, a, b) => { const dx = b.x - a.x, dz = b.z - a.z, t = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t); };
const segSeg = (a, b, c, d) => { let m = 1e9; for (let i = 0; i <= 8; i++) { const t = i / 8; m = Math.min(m, segD({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }, c, d), segD({ x: c.x + (d.x - c.x) * t, z: c.z + (d.z - c.z) * t }, a, b)); } return m; };
// where a lane (or a ford) ends: dir with sin to +x and cos to +z, as forge.js's flues
export const laneEnd = (f) => ({ x: f.x + Math.sin(f.dir) * f.len, z: f.z + Math.cos(f.dir) * f.len });
// how far p is from a rectangle of cells (x0..x1, z0..z1 inclusive)
const rectD = (f, p) => Math.hypot(Math.max(f.x0 - p.x, 0, p.x - (f.x1 + 1)), Math.max(f.z0 - p.z, 0, p.z - (f.z1 + 1)));
// floor cells reached on foot from cell s (stop(x, z): a cell treated as shut)
export function flood11(L, s, stop) {
  const { w, h } = L, seen = new Uint8Array(w * h); if (!L.cells[s]) return seen;
  const q = [s]; seen[s] = 1;
  for (let k = 0; k < q.length; k++) { const i = q[k], x = i % w, z = (i - x) / w; for (const [dx, dz] of N4) { const X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= w || Z >= h) continue; const m = Z * w + X; if (L.cells[m] && !seen[m] && !(stop && stop(X, Z))) { seen[m] = 1; q.push(m); } } }
  return seen;
}
// a spot's reach: an open cell within r of it seen
export function reached11(L, seen, p, r = 1.8) {
  const { w, h } = L;
  for (let z = Math.floor(p.z - r); z <= Math.floor(p.z + r); z++) for (let x = Math.floor(p.x - r); x <= Math.floor(p.x + r); x++) { if (x < 0 || z < 0 || x >= w || z >= h || Math.hypot(x + 0.5 - p.x, z + 0.5 - p.z) > r) continue; const i = z * w + x; if (L.cells[i] && seen[i]) return true; }
  return false;
}
const openDisc = (L, x, z, r) => circleCells(L, x, z, r).every(([cx, cz]) => L.cells[cz * L.w + cx]);
const reject = (why) => { for (const r of why) { const k = r.split(' ')[0]; REJECT11[k] = (REJECT11[k] || 0) + 1; } };
// what lies about: rocks along the cliffs' feet, stones on the open ground, never on the path, a spot, a ring or in reeds
function dress11(L, res, keep, skip) {
  const { w, h } = L, rng = RNG((L.seed ^ 0x6b1d) >>> 0), T = L.trail;
  const clear = (x, z, r) => keep.every((p) => Math.hypot(p.x - x, p.z - z) > r);
  for (let z = 7; z < h - 7; z++) for (let x = 7; x < w - 7; x++) {
    const i = z * w + x, q = rng.next(); if (!L.cells[i] || res[i] || T[i] || L.shade[i]) continue;
    let edge = false, wet = false; for (const [dx, dz] of N4) { const j = (z + dz) * w + x + dx; if (!L.cells[j] && !L.low[j]) edge = true; if (L.low[j]) wet = true; }
    const px = x + rng.range(0.15, 0.85), pz = z + rng.range(0.15, 0.85);
    if (wet || !clear(px, pz, 2.2) || skip(px, pz)) continue;
    if (edge && q < 0.09) L.props.push({ t: 'rock', x: px, z: pz, r: rng.range(0, 6.28), s: 0.6 + rng.next() * 0.9 });
    else if (!edge && q < 0.007) L.props.push({ t: 'stone', x: px, z: pz, r: rng.range(0, 6.28), s: 0.3 + rng.next() * 0.5 });
  }
}

// ======================= zone 1: the Reedbeds =======================
export function genReeds(seed) {
  let L = null, k = 0;
  while (!L && k < TRIES) { L = tryReeds(seed + k * 7919, k === TRIES - 1); k++; }
  L.tries = k;
  return L;
}
function tryReeds(seed, last) {
  const rng = RNG(seed), w = 112, h = 184, N = w * h;
  const L = daylight7(base(w, h), 'reeds', seed), S = L.spots;
  Object.assign(S, EMPTY(), { posts: [], springs: [], willows: [], blocks: [], tents: [], rimWall: [], riverLine: [] });
  S.npcs = { masons: [] };
  L.fields = []; L.walls = []; L.reeds = []; L.own.level = 0;
  const K = new Uint8Array(N), bed = new Float32Array(N).fill(BED_DRY), blk = new Uint8Array(N), res = new Uint8Array(N), own = new Uint8Array(N), T = L.trail;
  const { blockC, blockR, reserve, paintAt } = makeDraw(L, K, blk, res, rng);
  const I = (x, z) => Math.floor(z) * w + Math.floor(x);
  // ---- the river along the west side: its far edge and its width wander (fbm); xe[z] is the first floor column east of it ----
  const xw = new Int16Array(h), xe = new Int16Array(h);
  for (let z = 0; z < h; z++) { const a = 7.2 + 2.6 * fbm(z * 0.05, 7.5, seed + 4), wd = 14 + 6 * clamp((fbm(z * 0.032, 2.5, seed + 5) - 0.3) / 0.4, 0, 1); xw[z] = Math.floor(a); xe[z] = Math.round(a + wd); }
  const row = (z) => clamp(Math.floor(z), 0, h - 1);
  const xeMax = (z0, z1) => { let m = 0; for (let z = row(z0); z <= row(z1); z++) m = Math.max(m, xe[z]); return m; };
  const xeMin = (z0, z1) => { let m = 1e9; for (let z = row(z0); z <= row(z1); z++) m = Math.min(m, xe[z]); return m; };
  // (how far (x, z) is from the nearest water cell's centre; from the water's edge, the nearest water cell's side)
  const waterD = (x, z) => { let b = 99; for (let r = row(z - 7); r <= row(z + 7); r++) { if (r < 3 || r >= h - 3) continue; const cx = clamp(Math.floor(x), xw[r], xe[r] - 1); b = Math.min(b, Math.hypot(cx + 0.5 - x, r + 0.5 - z)); } return b; };
  const edgeD = (x, z) => { let b = 99; for (let r = row(z - 7); r <= row(z + 7); r++) { if (r < 3 || r >= h - 3) continue; b = Math.min(b, Math.hypot(Math.max(0, xw[r] - x, x - xe[r]), Math.max(0, r - z, z - r - 1))); } return b; };
  const XR = (z) => Math.floor(99.5 - 5 * fbm(z * 0.05, 9.5, seed + 6));
  const CP = { x: snap(xeMax(8, 27) + 10.5 + rng.range(0, 2.5)), z: 17.5, r: 8 };
  const AR = { x: snap(62 + rng.range(-4, 4)), z: 154.5, r: 15 };
  for (let z = 3; z < h - 3; z++) for (let x = xw[z]; x < xe[z]; x++) { K[z * w + x] = HOLE; res[z * w + x] = 1; }
  for (let z = 8; z <= AR.z - 3; z++) for (let x = xe[z]; x <= XR(z); x++) K[z * w + x] = LAND;
  for (let z = 0; z <= h; z += 2) { const r = row(z); S.riverLine.push({ x: (xw[r] + xe[r]) / 2, z, w: xe[r] - xw[r] }); }
  // ---- the Ferryman's Hut (the camp): old Stamatis at its door, the waypoint, the way home ----
  for (const [x, z] of circleCells(L, CP.x, CP.z, CP.r)) if (K[z * w + x] !== HOLE) K[z * w + x] = LAND;
  S.camp = CP; S.waypoint = { x: CP.x + 4, z: CP.z - 1 };
  S.hut = { x: CP.x - 4.6, z: CP.z + 1.6, rot: f2(Math.PI / 2) }; blockR(S.hut.x, S.hut.z, 1.9, 1.5, S.hut.rot);
  S.npcs.ferryman = { x: CP.x - 2.4, z: CP.z + 3.6, rot: 2.6 };
  reserve(CP.x, CP.z, CP.r); paintAt(CP.x, CP.z, 6, 0.8);
  L.start = { x: CP.x, z: CP.z - 2 };
  L.exits.push({ x: CP.x, z: CP.z - 6, to: 'town', label: 'exit.town' });
  // ---- the Stone-yard (a rim of cut blocks with two gaps, north to the road and south to the Bridge-foot) ----
  // (outside its wall the valley's floor reaches it from the north only: south of its middle the hill closes in on the wall,
  // so its south gap leads to the Bridge-foot and nowhere else: the Marble Floor's rule, gen10)
  for (const [x, z] of circleCells(L, AR.x, AR.z, AR.r + 3)) if (z + 0.5 < AR.z || Math.hypot(x + 0.5 - AR.x, z + 0.5 - AR.z) < AR.r + 1.7) { if (K[z * w + x] !== HOLE) K[z * w + x] = LAND; }
  for (const [x, z] of circleCells(L, AR.x, AR.z, AR.r)) res[z * w + x] = 1;
  for (const [x, z] of circleCells(L, AR.x, AR.z, AR.r + 1.6)) {
    const dx = x + 0.5 - AR.x, dz = z + 0.5 - AR.z, d = Math.hypot(dx, dz);
    if (d < AR.r + 0.4) continue;
    if (Math.abs(dx) < 2.6) continue;                                   // the two gaps, north and south
    blk[z * w + x] = 1; S.rimWall.push({ x: x + 0.5, z: z + 0.5 });
  }
  paintAt(AR.x, AR.z, AR.r + 1, 0.9);
  S.arena = AR; L.boss = { x: AR.x, z: AR.z, r: AR.r };
  // the keystone on its cradle at the middle; the bread and salt laid by it; his ring dropped at the rim, east or west
  S.keystone = { x: AR.x, z: AR.z }; blockC(AR.x, AR.z, 0.8);
  S.yardBread = { x: AR.x, z: AR.z - 1.6 };
  { const sd = rng.chance(0.5) ? 1 : -1, a = sd * rng.range(1.1, 2.0), d = AR.r - 2.2; S.yardRing = { x: snap(AR.x + Math.sin(a) * d), z: snap(AR.z - Math.cos(a) * d) }; }
  S.bridgeFoot = { x: AR.x, z: AR.z + AR.r + 4.5 };
  for (let z = Math.floor(AR.z + AR.r - 1); z <= Math.floor(S.bridgeFoot.z); z++) for (let x = Math.floor(AR.x - 2.5); x <= Math.floor(AR.x + 2.5); x++) { K[z * w + x] = LAND; res[z * w + x] = 1; }
  for (const [x, z] of circleCells(L, S.bridgeFoot.x, S.bridgeFoot.z, 2.8)) { K[z * w + x] = LAND; res[z * w + x] = 1; }
  // ---- the path's bends: down the east bank in six legs, swinging between near the water and well off it ----
  const first = rng.chance(0.5), bends = [{ x: CP.x, z: CP.z + 4 }];
  [40, 62, 84, 106, 126].forEach((zc, k) => { const z = snap(zc + rng.range(-3, 3)), near = (k % 2 === 0) === first; bends.push({ x: snap(xeMax(z - 9, z + 9) + (near ? rng.range(14, 18) : rng.range(26, 32))), z }); });
  bends.push({ x: AR.x, z: AR.z - AR.r - 1.5 });
  const road = polyline(bends);
  const roadX = (z) => { let best = road[0]; for (const p of road) if (Math.abs(p.z - z) < Math.abs(best.z - z)) best = p; return best.x; };
  const nearRoad = (x, z, r) => road.some((p) => Math.hypot(p.x - x, p.z - z) < r);
  for (const p of road) { for (const [x, z] of circleCells(L, p.x, p.z, 1.6)) T[z * w + x] = 1; paintAt(p.x, p.z, 2.1, 1); }
  L.road = road;
  // the east edge a reedbed may keep off the path (2.5 m from its line)
  const clipX = (z0, z1, x1) => { for (const q of road) if (q.z > z0 - 2.5 && q.z < z1 + 3.5) x1 = Math.min(x1, Math.floor(q.x - 3.5)); return x1; };
  // ---- the three measuring posts: one in each third, at a reedbed's water side, 2-4 m from the water, well off the path ----
  const postAt = (zc) => {
    for (let a = 0; a < 160; a++) {
      const zi = Math.floor(zc + rng.range(-7, 7)), z0 = zi - rng.int(4, 6), z1 = zi + rng.int(4, 6);
      // (the bank steady over the reedbed's length: then the post is in the reeds, at their water side)
      if (xeMax(z0, z1) - xeMin(z0, z1) > 2) continue;
      const p = { x: xeMax(zi - 2, zi + 2) + 2.5, z: zi + 0.5 }, d = edgeD(p.x, p.z);
      if (d < 2.0 || d > 3.8 || nearRoad(p.x, p.z, 10.5) || hyp(p, CP) < CP.r + 14 || hyp(p, AR) < AR.r + 14) continue;
      const x0 = xeMax(z0, z1), x1 = clipX(z0, z1, x0 + rng.int(6, 10));
      if (x1 < Math.floor(p.x) + 3) continue;
      let open = true; for (let z = z0; z <= z1 && open; z++) for (let x = x0; x <= x1; x++) { const i = z * w + x; if (K[i] !== LAND || blk[i] || T[i]) { open = false; break; } }
      if (!open) continue;
      return { p, bed: { x0, z0, x1, z1 } };
    }
    return null;
  };
  for (const [k, zc] of [[1, 44], [2, 77], [3, 110]]) { const r = postAt(zc); if (!r) { if (!last) { reject(['post']); return null; } continue; } S.posts.push({ k, x: r.p.x, z: r.p.z }); reserve(r.p.x, r.p.z, 4); L.reeds.push({ ...r.bed, post: k }); }
  // ---- the quarry: a floor of cut stone in the middle third, cut back into the east cliff, its blocks standing on it ----
  const Q = { x0: rng.int(79, 83), z0: rng.int(62, 67), x1: 101, z1: 0 }; Q.z1 = Q.z0 + rng.int(20, 25);
  for (let z = Q.z0; z <= Q.z1; z++) for (let x = Q.x0; x <= Q.x1; x++) { K[z * w + x] = LAND; L.paint[z * w + x] = Math.max(L.paint[z * w + x], 0.35); }
  S.quarry = Q;
  for (let a = 0, n = rng.int(4, 6); a < 240 && S.blocks.length < n; a++) {
    const b = { x: snap(rng.range(Q.x0 + 7, Q.x1 - 2)), z: snap(rng.range(Q.z0 + 2.5, Q.z1 - 2)), r: f2(rng.range(0.9, 1.5)), s: f2(rng.range(0.85, 1.2)) };
    if (S.blocks.some((q) => hyp(q, b) < q.r + b.r + 2.6)) continue;
    S.blocks.push(b); blockC(b.x, b.z, b.r); reserve(b.x, b.z, b.r + 1);
  }
  // ---- the masons' camp north of the Stone-yard, beside the path's last stretch: of the places with room, the one whose
  // rim keeps nearest 2.5-3.5 m off the path ----
  let MC = null, far = 1;
  { let bs = 1e9; const lean = rng.range(-0.4, 0.4);
    for (let z = Math.floor(AR.z - AR.r - 17); z <= Math.floor(AR.z - AR.r - 9.5); z++) for (let x = Math.floor(xe[row(z)] + 11); x <= XR(z) - 9; x++) {
      const c = { x: x + 0.5, z: z + 0.5, r: 7 }; if (waterD(c.x - c.r, c.z) < 4 || hyp(c, AR) < AR.r + 1.6 + c.r + 1.5 || L.reeds.some((f) => rectD(f, c) < c.r + 1.5) || S.posts.some((q) => hyp(q, c) < c.r + 6)) continue;
      let rd = 1e9; for (const q of road) rd = Math.min(rd, hyp(q, c));
      if (rd < c.r + 2.5) continue;
      const sc = Math.abs(rd - c.r - 3) + Math.abs(c.z - (AR.z - AR.r - 12)) * 0.15 + lean * (c.x - roadX(c.z)) * 0.05;
      if (sc < bs) { bs = sc; MC = c; far = c.x > roadX(c.z) ? 1 : -1; }
    } }
  if (!MC) { if (!last) { reject(['masons']); return null; } MC = { x: snap(roadX(AR.z - AR.r - 12) + 11), z: snap(AR.z - AR.r - 12), r: 7 }; }
  for (const [x, z] of circleCells(L, MC.x, MC.z, MC.r)) if (K[z * w + x] !== HOLE) K[z * w + x] = LAND;
  S.masons = MC; reserve(MC.x, MC.z, MC.r + 0.5); paintAt(MC.x, MC.z, 5, 0.7);
  { // (bearings from the camp's middle, a = 0 south, pi/2 east: the tents and the kiln on the side away from the path, Lias on
    // the path's side, the three masons between)
    const at = (a, d) => ({ x: MC.x + Math.sin(a) * d, z: MC.z + Math.cos(a) * d });
    for (const a of [far * Math.PI / 2, far * (Math.PI / 2 + 1.2), far * (Math.PI / 2 + 2.3)].slice(0, rng.int(2, 3))) { const p = at(a, 4.4), t = { x: f2(p.x), z: f2(p.z), rot: f2(Math.atan2(MC.x - p.x, MC.z - p.z)) }; S.tents.push(t); blockR(t.x, t.z, 1.3, 1.6, t.rot); }
    const kp = at(far * 0.55, 4.8); S.kiln = { x: snap(kp.x), z: snap(kp.z) }; blockC(S.kiln.x, S.kiln.z, 1.3);
    [-0.5, 1.9, 3.3].forEach((a) => { const p = at(far * a, 2.3); S.npcs.masons.push({ x: f2(p.x), z: f2(p.z), rot: f2(Math.atan2(-far, 0.3)) }); });
    const lp = at(-far * Math.PI / 2, 5.4); S.npcs.apprentice = { x: f2(lp.x), z: f2(lp.z), rot: f2(-far * Math.PI / 2) };
  }
  // ---- the reedbeds: the one by the Stone-yard's west side (the Master Mason's Reed-men come from it), then along the bank ----
  const overl = (a, b, pad = 0) => a.x0 - pad <= b.x1 && a.x1 + pad >= b.x0 && a.z0 - pad <= b.z1 && a.z1 + pad >= b.z0;
  const bedOk = (f) => {
    if (f.x1 - f.x0 < 4 || L.reeds.some((q) => overl(q, f, 3))) return false;
    if (rectD(f, CP) < CP.r + 2 || rectD(f, MC) < MC.r + 2 || rectD(f, AR) < AR.r + 2.4 || S.posts.some((p) => rectD(f, p) < 4.5)) return false;
    for (let z = f.z0; z <= f.z1; z++) for (let x = f.x0; x <= f.x1; x++) { const i = z * w + x; if (K[i] !== LAND || blk[i] || T[i]) return false; }
    return true;
  };
  const bedAt = (z0, len, wide) => { const z1 = z0 + len; if (xeMax(z0, z1) - xeMin(z0, z1) > 2.5) return null; const x0 = xeMax(z0, z1), f = { x0, z0, x1: clipX(z0, z1, x0 + wide), z1 }; return bedOk(f) ? f : null; };
  S.yardReeds = null;
  for (let a = 0; a < 80 && !S.yardReeds; a++) { const f = bedAt(Math.floor(AR.z - rng.range(14, 20)), rng.int(8, 12), rng.int(6, 9)); if (f && f.z1 <= AR.z - 4) { L.reeds.push(f); S.yardReeds = f; } }
  for (let a = 0, want = rng.int(6, 9); a < 500 && L.reeds.length < want; a++) { const f = bedAt(rng.int(26, Math.floor(AR.z) - 22), rng.int(8, 15), rng.int(5, 11)); if (f) L.reeds.push(f); }
  // ---- the five spring basins of the Nine Waters, one in each fifth of the valley, each 9 m or more from anything else ----
  const springOk = (p) => {
    const i = I(p.x, p.z);
    if (K[i] !== LAND || blk[i] || res[i] || T[i]) return false;
    if (waterD(p.x, p.z) < 5 || nearRoad(p.x, p.z, 6) || hyp(p, CP) < CP.r + 9 || hyp(p, MC) < MC.r + 9 || hyp(p, AR) < AR.r + 1.6 + 9) return false;
    if (S.posts.some((q) => hyp(q, p) < 9) || S.springs.some((q) => hyp(q, p) < 9) || L.reeds.some((f) => rectD(f, p) < 3) || rectD(Q, p) < 9) return false;
    return circleCells(L, p.x, p.z, 2.6).every(([cx, cz]) => K[cz * w + cx] === LAND && !blk[cz * w + cx]);
  };
  const spring = (p) => { S.springs.push({ k: S.springs.length + 1, x: p.x, z: p.z }); blockC(p.x, p.z, 0.4); reserve(p.x, p.z, 3); };
  for (const [a, b] of [[30, 52], [52, 74], [74, 96], [96, 118], [118, 142]]) for (let t = 0; t < 220; t++) { const z = snap(rng.range(a, b)), p = { x: snap(rng.range(xe[row(z)] + 6, XR(z) - 4)), z }; if (springOk(p)) { spring(p); break; } }
  for (let t = 0; t < 900 && S.springs.length < 5; t++) { const z = snap(rng.range(28, 142)), p = { x: snap(rng.range(xe[row(z)] + 6, XR(z) - 4)), z }; if (springOk(p)) spring(p); }
  // ---- the willows: one 6-9 m from each post (its shade a step from the Measure, never over the post), then along the bank
  // and a few out on the meadow; the trunk's cell blocked, its shade within r ----
  const willowOk = (p, gap) => {
    const i = I(p.x, p.z);
    if (K[i] !== LAND || blk[i] || res[i] || T[i]) return false;
    if (nearRoad(p.x, p.z, 3) || hyp(p, CP) < CP.r + 1.5 || hyp(p, MC) < MC.r + 1.5 || hyp(p, AR) < AR.r + 1.6 + 4.5 || waterD(p.x, p.z) < 1.8) return false;
    if (S.springs.some((q) => hyp(q, p) < 9) || S.posts.some((q) => hyp(q, p) < 5.4) || S.willows.some((q) => hyp(q, p) < gap)) return false;
    return !L.reeds.some((f) => rectD(f, p) < 1) && rectD(Q, p) > 2;
  };
  const willow = (p) => { const q = { x: p.x, z: p.z, r: 4, s: f2(rng.range(0.9, 1.25)) }; S.willows.push(q); blockC(q.x, q.z, 0.5); reserve(q.x, q.z, 1.6); for (const [cx, cz] of circleCells(L, q.x, q.z, q.r)) L.shade[cz * w + cx] = 1; };
  for (const P of S.posts) for (let a = 0; a < 220; a++) { const ang = rng.range(0, 6.28), d = rng.range(6.2, 8.8), p = { x: snap(P.x + Math.sin(ang) * d), z: snap(P.z + Math.cos(ang) * d) }; if (hyp(p, P) >= 6 && willowOk(p, 7)) { willow(p); break; } }
  for (let a = 0, want = rng.int(11, 15); a < 1200 && S.willows.length < want; a++) {
    const z = snap(rng.range(26, AR.z - 8)), bank = rng.chance(0.65), p = { x: snap(bank ? xe[row(z)] + rng.range(2.5, 9) : rng.range(xe[row(z)] + 10, XR(z) - 5)), z };
    if (willowOk(p, bank ? 9 : 11)) willow(p);
  }
  // (the far bank low beyond the water, a river's bank and not a cliff; the east side rises as the Floors' does)
  finish7(L, K, bed, blk, own, (vx, vz) => vx <= xw[row(vz)] ? 1.3 + 1.5 * fbm(vx * 0.09, vz * 0.09, seed + 43) : 3.0 + 3.6 * fbm(vx * 0.05, vz * 0.05, seed + 41));
  const openAt = (x, z) => !!L.cells[I(x, z)];
  // ---- the packs: a guard of Reed-men by each post (11-15 m off, on its land side), Water-shades along the bank, the bats,
  // the rest down the valley; none within 10 m of a post or 6 m of a spring, none in either camp or the Stone-yard ----
  const packOk = (p, gap = 12) => openAt(p.x, p.z) && !res[I(p.x, p.z)] && L.packs.every((q) => hyp(q, p) >= gap) && S.posts.every((q) => hyp(q, p) >= 10.5) && S.springs.every((q) => hyp(q, p) >= 6.5) && hyp(p, CP) >= CP.r + 9.5 && hyp(p, MC) >= MC.r + 8.5 && hyp(p, AR) >= AR.r + 4 && openDisc(L, p.x, p.z, 1.6);
  const pack = (p, tag, area, extra) => L.packs.push({ x: p.x, z: p.z, n: tag === 'reedsShades' ? rng.int(4, 5) : rng.int(5, 6), tag, elite: rng.chance(0.15) ? 'champion' : null, area, ...extra });
  for (const P of S.posts) for (let a = 0; a < 160; a++) { const ang = rng.range(0.3, 2.85), d = rng.range(11, 15), p = { x: snap(P.x + Math.sin(ang) * d), z: snap(P.z + Math.cos(ang) * d) }; if (packOk(p)) { pack(p, 'reeds', 'post' + P.k, { post: P.k }); break; } }
  for (let a = 0, n = 0, want = rng.int(3, 4); a < 700 && n < want; a++) { const z = snap(rng.range(30, AR.z - 20)), p = { x: snap(xe[row(z)] + rng.range(4, 10)), z }; if (packOk(p)) { pack(p, 'reedsShades', 'bank'); n++; } }
  for (let a = 0, n = 0, want = rng.int(3, 4); a < 700 && n < want; a++) { const z = snap(rng.range(30, AR.z - 20)), p = { x: snap(rng.range(xe[row(z)] + 4, XR(z) - 4)), z }; if (packOk(p)) { pack(p, 'reedsBats', 'reeds'); n++; } }
  for (let a = 0, want = rng.int(14, 18); a < 1800 && L.packs.length < want; a++) { const z = snap(rng.range(30, AR.z - 18)), p = { x: snap(rng.range(xe[row(z)] + 4, XR(z) - 4)), z }; if (packOk(p)) pack(p, 'reeds', 'reeds'); }
  const keep = [L.start, ...L.exits, S.waypoint, CP, MC, S.bridgeFoot, ...S.posts, ...S.springs, ...S.willows, S.npcs.ferryman, S.npcs.apprentice, ...S.npcs.masons].filter((p) => p && p.x != null);
  dress11(L, res, keep, (x, z) => L.reeds.some((f) => rectD(f, { x, z }) < 1) || rectD(Q, { x, z }) < 1 || Math.hypot(x - AR.x, z - AR.z) < AR.r + 2);
  settle7(L);
  L.refuges = [];
  const why = reedsFaults(L);
  if (why.length && !last) { reject(why); return null; }
  return L;
}
// what the try loop holds the Reedbeds to (tools/check-act11.mjs asks the same and more)
export function reedsFaults(L) {
  const out = [], S = L.spots, { w } = L, I = (x, z) => Math.floor(z) * w + Math.floor(x);
  const all = flood11(L, I(L.start.x, L.start.z));
  if (S.posts.length !== 3) out.push('posts ' + S.posts.length);
  if (S.springs.length !== 5) out.push('springs ' + S.springs.length);
  if (S.willows.length < 10 || S.willows.length > 16) out.push('willows ' + S.willows.length);
  if (L.reeds.length < 6 || L.reeds.length > 9) out.push('reedbeds ' + L.reeds.length);
  if (L.packs.length < 14 || L.packs.length > 18) out.push('packs ' + L.packs.length);
  if (S.tents.length < 2 || S.tents.length > 3 || S.npcs.masons.length !== 3 || !S.npcs.apprentice || !S.kiln) out.push('masons');
  if (L.road.some((q) => hyp(q, S.masons) < S.masons.r + 1.5)) out.push('masonsOnRoad');
  const spots = [['exit', ...L.exits], ['waypoint', S.waypoint], ['ferryman', S.npcs.ferryman], ['apprentice', S.npcs.apprentice], ...S.npcs.masons.map((p) => ['mason', p]), ...S.posts.map((p) => ['post', p]), ...S.springs.map((p) => ['spring', p]), ...L.packs.map((p) => ['pack', p]), ['ring', S.yardRing], ['bread', S.yardBread], ['bridgeFoot', S.bridgeFoot]];
  for (const [nm, p] of spots) if (!p || !reached11(L, all, p, nm === 'pack' ? 1.2 : 1.8)) { out.push('unreached ' + nm); break; }
  if (!reached11(L, all, S.arena, 3)) out.push('unreached arena');
  // the Stone-yard: its middle reached only through the north gap, the Bridge-foot only through the south one
  const A = S.arena, gapN = (x, z) => z < A.z && Math.abs(x + 0.5 - A.x) < 2.6 && Math.hypot(x + 0.5 - A.x, z + 0.5 - A.z) > A.r - 1.5;
  const gapS = (x, z) => z > A.z && Math.abs(x + 0.5 - A.x) < 2.6 && Math.hypot(x + 0.5 - A.x, z + 0.5 - A.z) > A.r - 1.5;
  if (reached11(L, flood11(L, I(L.start.x, L.start.z), gapN), A, 2)) out.push('rimLeaks');
  if (reached11(L, flood11(L, I(L.start.x, L.start.z), gapS), S.bridgeFoot, 2)) out.push('footLeaks');
  // every post within 4 m of a water cell and 10 m or more off the path; the path never within 4 m of the water
  const wet = (p, r) => circleCells(L, p.x, p.z, r).some(([x, z]) => L.low[z * w + x]);
  if (S.posts.some((p) => !wet(p, 4))) out.push('postDry');
  if (S.posts.some((p) => L.road.some((q) => hyp(p, q) < 10))) out.push('postOnRoad');
  if (L.road.some((q) => wet(q, 4))) out.push('roadWet');
  if (S.posts.some((p) => L.shade[I(p.x, p.z)])) out.push('postShade');
  for (const f of L.reeds) { let shut = false; for (let z = f.z0; z <= f.z1 && !shut; z++) for (let x = f.x0; x <= f.x1; x++) if (!L.cells[z * w + x]) { shut = true; break; } if (shut) { out.push('reedbedShut'); break; } }
  if (L.packs.some((p) => hyp(p, S.camp) < S.camp.r + 6 || hyp(p, S.masons) < S.masons.r + 6)) out.push('packInCamp');
  if (L.packs.some((p) => S.posts.some((q) => hyp(p, q) < 10) || S.springs.some((q) => hyp(p, q) < 6))) out.push('packAtPost');
  return out;
}

// ======================= zone 2: the Bridge =======================
export function genBridge(seed) {
  let L = null, k = 0;
  while (!L && k < TRIES) { L = tryBridge(seed + k * 7919, k === TRIES - 1); k++; }
  L.tries = k;
  return L;
}
function tryBridge(seed, last) {
  const rng = RNG(seed), w = 112, h = 168, N = w * h;
  const L = daylight7(base(w, h), 'bridge', seed), S = L.spots;
  Object.assign(S, EMPTY(), { piers: [], bars: [], fords: [], arches: [], lamps: [], springs: [], riverLine: [], bridgeLine: [], abutments: [] });
  S.npcs = { masons: [] };
  L.fields = []; L.walls = []; L.lanes = []; L.own.level = 0;
  L.wade = new Uint8Array(N); L.lee11 = new Uint8Array(N);
  const K = new Uint8Array(N), bed = new Float32Array(N).fill(BED_DRY), blk = new Uint8Array(N), res = new Uint8Array(N), own = new Uint8Array(N), T = L.trail;
  const { blockC, blockR, reserve, paintAt } = makeDraw(L, K, blk, res, rng);
  const I = (x, z) => Math.floor(z) * w + Math.floor(x);
  const col = (x) => clamp(Math.floor(x), 0, w - 1);
  // ---- the river across the zone, west to east: per column the first water row (zn) and the first beach row (zs) ----
  const zn = new Int16Array(w), zs = new Int16Array(w);
  for (let x = 0; x < w; x++) { zn[x] = Math.round(44 + 9 * (fbm(x * 0.035, 1.5, seed + 3) - 0.5)); zs[x] = Math.round(124 + 9 * (fbm(x * 0.035, 8.5, seed + 4) - 0.5)); }
  const BX = snap(56 + rng.range(-3, 3)), zN0 = zn[Math.floor(BX)], zS0 = zs[Math.floor(BX)];
  // the banks' floor between wandering rims: the north bank under its cliff, the beach above its own
  const XL = (z) => Math.floor(11 + 6 * fbm(z * 0.05, 0.5, seed + 5)), XR = (z) => Math.floor(100 - 6 * fbm(z * 0.05, 9.5, seed + 6));
  const zTop = (x) => Math.round(12 + 9 * fbm(x * 0.05, 3.5, seed + 7)), zBot = (x) => Math.round(157 - 9 * fbm(x * 0.05, 5.5, seed + 8));
  for (let x = 3; x < w - 3; x++) for (let z = 3; z < h - 3; z++) {
    const i = z * w + x;
    if (z >= zn[x] && z < zs[x]) { K[i] = HOLE; res[i] = 1; continue; }
    if (x < XL(z) || x > XR(z)) continue;
    if ((z >= zTop(x) && z < zn[x]) || (z >= zs[x] && z <= zBot(x))) K[i] = LAND;
  }
  for (let x = 0; x <= w; x += 2) { const c = col(x); S.riverLine.push({ x, z: (zn[c] + zs[c]) / 2, w: zs[c] - zn[c] }); }
  // ---- the masons' night fire on the north bank (the camp): the waypoint, the Master Mason and two masons, the way back ----
  const CP = { x: snap(BX + (rng.chance(0.5) ? 1 : -1) * rng.range(6, 9)), z: snap(zN0 - rng.range(20, 22)), r: 8 };
  for (const [x, z] of circleCells(L, CP.x, CP.z, CP.r)) K[z * w + x] = LAND;
  S.camp = CP; S.waypoint = { x: CP.x + 4, z: CP.z - 1.5 };
  S.fire = { x: CP.x, z: CP.z + 1 }; blockC(S.fire.x, S.fire.z, 0.5);
  L.lights.push({ x: S.fire.x, y: 1.2, z: S.fire.z, color: 0xff9a50, intensity: 16, range: 12, flicker: 0.15 });
  const facing = (p, q) => f2(Math.atan2(q.x - p.x, q.z - p.z));
  { const m = { x: CP.x + 2, z: CP.z + 2.6 }; S.npcs.mastoras = { ...m, rot: facing(m, S.fire) }; }
  for (const m of [{ x: CP.x - 2.9, z: CP.z + 2.2 }, { x: CP.x - 2.2, z: CP.z - 0.8 }]) S.npcs.masons.push({ ...m, rot: facing(m, S.fire) });
  reserve(CP.x, CP.z, CP.r); paintAt(CP.x, CP.z, 6, 0.8);
  L.start = { x: CP.x, z: CP.z - 2.5 };
  S.reedsBack = { x: CP.x, z: CP.z - 6.5 };
  L.exits.push({ x: S.reedsBack.x, z: S.reedsBack.z, to: 'reeds', label: 'exit.reedsBack' });
  // ---- the bridge's line north to south, its two abutments on the banks (blocked: the deck is never walked) ----
  for (let z = zN0 - 3; z <= zS0 + 3; z += 2) S.bridgeLine.push({ x: BX, z });
  S.abutments.push({ x: BX, z: zN0 - 1.5, hw: 2.4, hd: 1.5 }, { x: BX, z: zS0 + 1.5, hw: 2.4, hd: 1.5 });
  for (const a of S.abutments) blockR(a.x, a.z, a.hw, a.hd, 0);
  // ---- the three old piers, each on its gravel bar; the foundation stone on the bar west of its pier, on open floor ----
  const zp = [zN0 + 15 + rng.int(0, 2), 0, zS0 - 17 - rng.int(0, 2)]; zp[1] = Math.round((zp[0] + zp[2]) / 2 + rng.range(-1.5, 1.5));
  const inBar = (B, x, z, pad = 0) => { const ex = (x - B.x) / Math.max(0.1, B.rx - pad), ez = (z - B.z) / Math.max(0.1, B.rz - pad); return ex * ex + ez * ez <= 1; };
  for (let k = 1; k <= 3; k++) {
    const P = { k, x: BX, z: zp[k - 1] + 0.5, r: 3.2 }, B = { k, x: f2(BX + rng.range(-1.5, 1.5)), z: f2(P.z + rng.range(-0.5, 0.5)), rx: f2(rng.range(11.2, 12.8)), rz: f2(rng.range(7.0, 7.6)) };
    for (const [x, z] of circleCells(L, B.x, B.z, B.rx + 1)) { const ex = (x + 0.5 - B.x) / B.rx, ez = (z + 0.5 - B.z) / B.rz; if (ex * ex + ez * ez <= 1 + 0.16 * (fbm(x * 0.3, z * 0.3, seed + 20 + k) - 0.5)) { K[z * w + x] = LAND; res[z * w + x] = 0; } }
    blockC(P.x, P.z, P.r);
    P.stone = { x: snap(P.x - 5.6), z: P.z }; reserve(P.stone.x, P.stone.z, 2.0); paintAt(P.stone.x, P.stone.z, 1.8, 0.6);
    S.piers.push(P); S.bars.push(B);
  }
  // the arches (arch k rises from pier k southward; arch 3 to the south bank) and the north bank's built ramp to pier 1
  S.ramp = { x0: BX, z0: zN0 - 1.5, x1: BX, z1: S.piers[0].z };
  for (let k = 1; k <= 3; k++) S.arches.push({ k, x0: BX, z0: S.piers[k - 1].z, x1: BX, z1: k < 3 ? S.piers[k].z : zS0 + 1.5 });
  // ---- the four fords: shallow strips from the north bank to bar 1, bar to bar, bar 3 to the beach, on alternate sides of
  // the line (the fourth away from the Deep Pool's side); wading where they cross the water ----
  const poolSide = rng.chance(0.5) ? 1 : -1, fside = (k) => (k % 2 === 0 ? -poolSide : poolSide);
  const barEdge = (B, x, sg) => B.z + sg * B.rz * Math.sqrt(Math.max(0, 1 - ((x - B.x) / B.rx) ** 2));
  for (let k = 1; k <= 4; k++) {
    const s = fside(k), xa = snap(BX + s * rng.range(4.6, 6.2)), xb = snap(BX + s * rng.range(4.6, 6.2));
    const a = { x: xa, z: k === 1 ? zn[col(xa)] - 1.5 : barEdge(S.bars[k - 2], xa, 1) - 1.6 }, b = { x: xb, z: k === 4 ? zs[col(xb)] + 1.5 : barEdge(S.bars[k - 1], xb, -1) + 1.6 };
    const len = hyp(a, b), n = Math.ceil(len * 2);
    for (let j = 0; j <= n; j++) { const px = a.x + ((b.x - a.x) * j) / n, pz = a.z + ((b.z - a.z) * j) / n; for (const [x, z] of circleCells(L, px, pz, 1.5)) { const i = z * w + x; if (K[i] === HOLE) { K[i] = LAND; L.wade[i] = 1; } res[i] = 1; } }
    S.fords.push({ k, x: f2(a.x), z: f2(a.z), dir: +Math.atan2(b.x - a.x, b.z - a.z).toFixed(4), len: f2(len), w: 3 });
  }
  // ---- the Deep Pool beside the line under arch 3, bitten into the beach; the beach (the arena) beyond it, the pool on its
  // north side and the line's ----
  const P = { x: snap(BX + poolSide * 9), z: 0, r: 6 }; P.z = snap(zs[col(P.x)] - 1);
  for (const [x, z] of circleCells(L, P.x, P.z, P.r)) { K[z * w + x] = HOLE; res[z * w + x] = 1; L.wade[z * w + x] = 0; }
  S.pool = P;
  const th = rng.range(0.18, 0.72), AR = { x: snap(P.x + poolSide * Math.sin(th) * 15), z: snap(P.z + Math.cos(th) * 15), r: 15 };
  for (const [x, z] of circleCells(L, AR.x, AR.z, AR.r + 1.5)) { const i = z * w + x; if (K[i] !== HOLE) K[i] = LAND; }
  for (const [x, z] of circleCells(L, AR.x, AR.z, AR.r)) res[z * w + x] = 1;
  S.arena = AR; L.boss = { x: AR.x, z: AR.z, r: AR.r }; paintAt(AR.x, AR.z, 6, 0.45);
  // ---- the way across: the camp, ford 1, round each pier's west side past its stone, ford by ford to the beach, round the
  // pool's south side to the arena (laid now: what stands by it keeps off it; trodden once the cells are final) ----
  { const F = S.fords, way = [{ x: CP.x, z: CP.z + 3.5 }, { x: F[0].x, z: Math.min(F[0].z - 6, CP.z + 10) }, { x: F[0].x, z: F[0].z }, laneEnd(F[0])];
    // (a landing east of the line goes round the pier's north or south side first, a step clear of its foot)
    for (let k = 1; k <= 3; k++) { const Pq = S.piers[k - 1], inE = laneEnd(F[k - 1]).x > BX, outE = F[k].x > BX; if (inE) way.push({ x: BX - 3.6, z: Pq.z - 4.6 }); way.push({ x: BX - 7.2, z: Pq.z - 2.6 }, { x: BX - 7.2, z: Pq.z + 2.6 }); if (outE) way.push({ x: BX - 3.6, z: Pq.z + 4.6 }); way.push({ x: F[k].x, z: F[k].z }, laneEnd(F[k])); }
    const e4 = laneEnd(F[3]); way.push({ x: e4.x, z: zS0 + 6.5 }, { x: P.x, z: P.z + P.r + 3 }, { x: AR.x, z: AR.z });
    L.road = polyline(way).map((p) => ({ x: f2(p.x), z: f2(p.z) })); }
  const onRoad = (p, r) => L.road.some((q) => hyp(q, p) < r);
  // the name stone at the pool's edge, on the arena's side of it
  { const d0 = hyp(AR, P), ux = (AR.x - P.x) / d0, uz = (AR.z - P.z) / d0; S.nameStone = null; for (let d = P.r + 0.6; d <= P.r + 3 && !S.nameStone; d += 0.5) { const q = { x: snap(P.x + ux * d), z: snap(P.z + uz * d) }; if (K[I(q.x, q.z)] === LAND && !blk[I(q.x, q.z)] && hyp(q, AR) < AR.r - 2) S.nameStone = q; } if (S.nameStone) { blockC(S.nameStone.x, S.nameStone.z, 0.35); reserve(S.nameStone.x, S.nameStone.z, 1.6); } }
  // the two lamps at the rim: lamp k at the open place nearest pier k + 1, the two 9 m apart or more
  const lampAt = (pier, other) => { let best = null, bd = 1e9; for (const [x, z] of circleCells(L, AR.x, AR.z, AR.r - 1.2)) { const q = { x: x + 0.5, z: z + 0.5 }; if (hyp(q, AR) < AR.r - 3.4 || (S.nameStone && hyp(q, S.nameStone) < 4) || (other && hyp(q, other) < 9) || onRoad(q, 2.4)) continue; if (!circleCells(L, q.x, q.z, 1.3).every(([cx, cz]) => K[cz * w + cx] === LAND && !blk[cz * w + cx])) continue; const d = hyp(q, pier); if (d < bd) { bd = d; best = q; } } return best; };
  { const l2 = lampAt(S.piers[2], null), l1 = l2 && lampAt(S.piers[1], l2); if (l1) S.lamps.push({ k: 1, ...l1 }); if (l2) S.lamps.push({ k: 2, ...l2 }); for (const l of S.lamps) { blockC(l.x, l.z, 0.3); reserve(l.x, l.z, 1.6); } }
  // ---- the four spring basins (k 6-9): one on the north bank, two on bars, one on the beach ----
  const fordD = (p) => Math.min(...S.fords.map((f) => segD(p, f, laneEnd(f))));
  const ring = (p, r) => circleCells(L, p.x, p.z, r).every(([cx, cz]) => K[cz * w + cx] === LAND && !blk[cz * w + cx] && !L.wade[cz * w + cx]);
  const springOk = (p, r = 2.2) => { const i = I(p.x, p.z); return K[i] === LAND && !blk[i] && !res[i] && ring(p, r) && fordD(p) > 3.6 && !onRoad(p, 2.6) && S.springs.every((q) => hyp(q, p) >= 9) && hyp(p, CP) >= CP.r + 5 && hyp(p, AR) >= AR.r + 5 && Math.abs(p.x - BX) > 4.5 && S.piers.every((q) => hyp(q, p) >= q.r + 1.6 && hyp(q.stone, p) >= 3.6); };
  const spring = (p) => { S.springs.push({ k: 0, x: p.x, z: p.z }); blockC(p.x, p.z, 0.4); reserve(p.x, p.z, 2.4); };
  const leeBox = (p, Pq, pad) => p.x > Pq.x + Pq.r - 0.4 - pad && p.x < Pq.x + Pq.r + 3.8 + pad && Math.abs(p.z - Pq.z) < 2.4 + pad;
  const north = () => { for (let t = 0; t < 400; t++) { const x = snap(rng.range(XL(zN0) + 5, XR(zN0) - 5)), c = col(x), p = { x, z: snap(rng.range(zTop(x) + 3, zn[c] - 3.5)) }; if (springOk(p)) { spring(p); return true; } } return false; };
  const onBar = (k) => { const B = S.bars[k - 1], Pq = S.piers[k - 1]; for (let t = 0; t < 300; t++) { const p = { x: snap(B.x + rng.range(-B.rx, B.rx)), z: snap(B.z + rng.range(-B.rz, B.rz)) }; if (!inBar(B, p.x, p.z, 1.8) || leeBox(p, Pq, 1.2) || !springOk(p, 1.5)) continue; spring(p); return true; } return false; };
  const south = () => { for (let t = 0; t < 400; t++) { const x = snap(rng.range(XL(zS0) + 5, XR(zS0) - 5)), c = col(x), p = { x, z: snap(rng.range(zs[c] + 3.5, zBot(x) - 3)) }; if (hyp(p, P) >= P.r + 4 && springOk(p)) { spring(p); return true; } } return false; };
  north();
  { let got = 0; for (const k of rng.shuffle([1, 2, 3])) if (got < 2 && onBar(k)) got++; while (got < 2 && (north() || south())) got++; }
  south();
  while (S.springs.length < 4 && (south() || north()));
  S.springs.forEach((s, i) => { s.k = 6 + i; });
  // (the banks' rock: cliffs a little lower than the Floors', the night's)
  finish7(L, K, bed, blk, own, (vx, vz) => 2.6 + 3.0 * fbm(vx * 0.05, vz * 0.05, seed + 41));
  const openAt = (x, z) => !!L.cells[I(x, z)];
  // ---- the lee behind each pier's foot: the open cells on its downstream (east) side ----
  for (const Pq of S.piers) for (const [x, z] of circleCells(L, Pq.x + Pq.r + 2, Pq.z, 4.5)) { const i = z * w + x, p = { x: x + 0.5, z: z + 0.5 }; if (L.cells[i] && !L.wade[i] && leeBox(p, Pq, 0)) L.lee11[i] = 1; }
  // ---- the bridge's shade in the moonlight: under its line, from abutment to abutment ----
  for (let z = zN0 - 3; z <= zS0 + 2; z++) for (let x = Math.floor(BX - 3); x <= Math.floor(BX + 3); x++) if (Math.abs(x + 0.5 - BX) <= 2.4) L.shade[z * w + x] = 1;
  // ---- the way across, trodden: its cells (the trail) and its dust, but on the fords' water ----
  for (const p of L.road) { for (const [x, z] of circleCells(L, p.x, p.z, 1.5)) if (L.cells[z * w + x] && !L.wade[z * w + x]) T[z * w + x] = 1; if (!L.wade[I(p.x, p.z)]) paintAt(p.x, p.z, 2.0, 0.85); }
  // ---- the River's Stones: lanes from open floor down to the water (forge.js's flue record) ----
  const lanes = L.lanes;
  const mkLane = (m, dir) => { let u = 0; while (u < 16) { const x = m.x + Math.sin(dir) * u, z = m.z + Math.cos(dir) * u; if (x < 0 || z < 0 || x >= w || z >= h) return null; if (L.low[I(x, z)]) break; u += 0.25; } return u >= 16 ? null : { k: 0, x: f2(m.x), z: f2(m.z), dir: +dir.toFixed(4), len: f2(u + 1.2), w: 2.6, pier: 0 }; };
  const laneOk = (f, minLen = 3) => {
    if (!f || f.len < minLen || f.len > 14) return false;
    const e = laneEnd(f); if (!L.low[I(e.x, e.z)]) return false;
    // (its first two thirds open floor: the middle line and both edges)
    for (let u = 0; u <= (f.len * 2) / 3; u += 0.25) for (const v of [-0.9, 0, 0.9]) { const x = f.x + Math.sin(f.dir) * u + Math.cos(f.dir) * v, z = f.z + Math.cos(f.dir) * u - Math.sin(f.dir) * v; if (!openAt(x, z) || L.wade[I(x, z)]) return false; }
    for (const p of [...S.piers.map((q) => q.stone), ...S.springs, ...S.lamps, S.nameStone, S.fire, S.waypoint, ...S.npcs.masons, S.npcs.mastoras]) if (p && segD(p, f, e) < f.w / 2 + 1.4) return false;
    if (segD(CP, f, e) < CP.r + 1.5 || S.abutments.some((a) => segD(a, f, e) < 3.6)) return false;
    if (S.fords.some((F) => segSeg(f, e, F, laneEnd(F)) < f.w / 2 + 1.5 + 1)) return false;
    return lanes.every((q) => segSeg(f, e, q, laneEnd(q)) >= f.w + 1);
  };
  const addLane = (f, pier) => { f.k = lanes.length + 1; f.pier = pier; lanes.push(f); };
  const nearestPier = (f) => { const e = laneEnd(f), m = { x: (f.x + e.x) / 2, z: (f.z + e.z) / 2 }; let b = S.piers[0]; for (const q of S.piers) if (hyp(q, m) < hyp(b, m)) b = q; return b.k; };
  // the north bank: two or three, the first by ford 1's approach
  for (let a = 0, n = 0, want = rng.int(2, 3); a < 300 && n < want; a++) {
    const x = snap(n === 0 && a < 120 ? S.fords[0].x + (rng.chance(0.5) ? 1 : -1) * rng.range(5, 12) : rng.range(XL(zN0) + 5, XR(zN0) - 5)), c = col(x);
    if (Math.abs(x - BX) < 7) continue;
    const f = mkLane({ x, z: zn[c] - rng.range(8, 10.5) }, 0); if (laneOk(f, 6)) { addLane(f, nearestPier(f)); n++; }
  }
  // each bar: one on its west side, across the way round the pier; a second on its east tip when it fits
  for (const Pq of S.piers) {
    for (let a = 0; a < 40; a++) { const up = a % 2 === 0, f = mkLane({ x: BX - 7.4 - rng.range(0, 0.6), z: Pq.z + (up ? -1 : 1) * rng.range(2.3, 2.8) }, up ? Math.PI : 0); if (laneOk(f, 2.6)) { addLane(f, Pq.k); break; } }
    if (rng.chance(0.5)) for (let a = 0; a < 20; a++) { const f = mkLane({ x: BX + rng.range(7.6, 8.6), z: Pq.z + rng.range(-0.6, 0.6) }, Math.PI / 2); if (laneOk(f, 2.6)) { addLane(f, Pq.k); break; } }
  }
  // the beach outside the arena: one or two (pier 3's)
  for (let a = 0, n = 0, want = rng.int(1, 2); a < 300 && n < want; a++) {
    const x = snap(rng.range(XL(zS0) + 5, XR(zS0) - 5)), c = col(x); if (Math.abs(x - BX) < 7) continue;
    const f = mkLane({ x, z: zs[c] + rng.range(8, 10.5) }, Math.PI); if (f && segD(AR, f, laneEnd(f)) > AR.r + 1 && laneOk(f, 6)) { addLane(f, 3); n++; }
  }
  // the arena: two, from its floor to the nearest water (asleep at riverRest: pier 0)
  for (let a = 0, n = 0; a < 200 && n < 2; a++) {
    const ang = rng.range(0, 6.28), d = rng.range(4, 10), m = { x: snap(AR.x + Math.sin(ang) * d), z: snap(AR.z + Math.cos(ang) * d) }; if (!openAt(m.x, m.z) || !openDisc(L, m.x, m.z, 1.4)) continue;
    let tg = null, td = 1e9; for (const [x, z] of circleCells(L, m.x, m.z, 12)) if (L.low[z * w + x]) { const dd = Math.hypot(x + 0.5 - m.x, z + 0.5 - m.z); if (dd < td) { td = dd; tg = { x: x + 0.5, z: z + 0.5 }; } }
    if (!tg) continue;
    const f = mkLane(m, Math.atan2(tg.x - m.x, tg.z - m.z)); if (laneOk(f, 6) && lanes.filter((q) => !q.pier).every((q) => hyp(q, f) >= 7)) { addLane(f, 0); n++; }
  }
  // (more on the banks while fewer than eight)
  for (let a = 0; a < 400 && lanes.length < 8; a++) {
    const south = rng.chance(0.5), x = snap(rng.range(XL(south ? zS0 : zN0) + 5, XR(south ? zS0 : zN0) - 5)), c = col(x); if (Math.abs(x - BX) < 7) continue;
    const f = mkLane({ x, z: south ? zs[c] + rng.range(7, 10) : zn[c] - rng.range(7, 10) }, south ? Math.PI : 0);
    if (f && segD(AR, f, laneEnd(f)) > AR.r + 1 && laneOk(f, 6)) addLane(f, nearestPier(f));
  }
  while (lanes.length > 12) lanes.pop();
  // ---- the packs: Water-weed at the water's edge of each bar, the river's folk on the banks and bar 2, moths along the
  // banks; none in the camp, by the arena, on a stone or a spring ----
  const packOk = (p, gap = 9, r = 1.4) => openAt(p.x, p.z) && !res[I(p.x, p.z)] && !L.wade[I(p.x, p.z)] && L.packs.every((q) => hyp(q, p) >= gap) && hyp(p, CP) >= 14 && hyp(p, AR) >= AR.r + 8 && S.piers.every((q) => hyp(q.stone, p) >= 4.5) && S.springs.every((q) => hyp(q, p) >= 6.5) && openDisc(L, p.x, p.z, r);
  const pack = (p, tag, area, n, extra) => L.packs.push({ x: p.x, z: p.z, n, tag, elite: tag === 'bridge' && rng.chance(0.15) ? 'champion' : null, area, ...extra });
  const wetNear = (p, r) => circleCells(L, p.x, p.z, r).some(([x, z]) => L.low[z * w + x]);
  for (const B of S.bars) for (let a = 0; a < 200; a++) { const p = { x: snap(B.x + rng.range(-B.rx, B.rx)), z: snap(B.z + rng.range(-B.rz, B.rz)) }; if (inBar(B, p.x, p.z, 0.4) && wetNear(p, 2.2) && packOk(p, 8, 0.8)) { pack(p, 'bridgeWeed', 'bar' + B.k, rng.int(3, 4), { bar: B.k }); break; } }
  { const B = S.bars[1]; for (let a = 0; a < 200; a++) { const p = { x: snap(B.x + rng.range(-B.rx, B.rx)), z: snap(B.z + rng.range(-B.rz, B.rz)) }; if (inBar(B, p.x, p.z, 2.2) && packOk(p, 8)) { pack(p, 'bridge', 'bar2', rng.int(4, 5), { bar: 2 }); break; } } }
  const bank = (south, near) => { const x = snap(rng.range(XL(south ? zS0 : zN0) + 4, XR(south ? zS0 : zN0) - 4)), c = col(x), z = south ? (near ? zs[c] + rng.range(2.5, 8) : rng.range(zs[c] + 4, zBot(x) - 3)) : (near ? zn[c] - rng.range(2.5, 8) : rng.range(zTop(x) + 3, zn[c] - 4)); return { x, z: snap(z) }; };
  for (const [tag, south, n0, n1, near] of [['bridgeMoths', false, 1, 1, true], ['bridgeMoths', true, 1, 2, true], ['bridge', false, 2, 2, false], ['bridge', true, 2, 3, false]]) {
    for (let a = 0, n = 0, want = rng.int(n0, n1); a < 400 && n < want; a++) { const p = bank(south, near); if (packOk(p)) { pack(p, tag, south ? 'beach' : 'bank', tag === 'bridgeMoths' ? rng.int(5, 6) : rng.int(4, 6)); n++; } }
  }
  for (let a = 0; a < 600 && L.packs.length < 10; a++) { const south = rng.chance(0.5), p = bank(south, false); if (packOk(p)) pack(p, 'bridge', south ? 'beach' : 'bank', rng.int(4, 6)); }
  const keep = [L.start, ...L.exits, S.waypoint, CP, S.fire, ...S.piers.map((q) => q.stone), ...S.springs, ...S.lamps, S.nameStone, S.npcs.mastoras, ...S.npcs.masons].filter((p) => p && p.x != null);
  dress11(L, res, keep, (x, z) => lanes.some((f) => segD({ x, z }, f, laneEnd(f)) < f.w / 2 + 0.6) || S.bars.some((B) => inBar(B, x, z, -0.5)) || Math.hypot(x - AR.x, z - AR.z) < AR.r + 1 || S.abutments.some((a) => Math.abs(x - a.x) < a.hw + 1.2 && Math.abs(z - a.z) < a.hd + 1.2));
  settle7(L);
  L.refuges = [];
  const why = bridgeFaults(L);
  if (why.length && !last) { reject(why); return null; }
  return L;
}
// what the try loop holds the Bridge to (tools/check-act11.mjs asks the same and more)
export function bridgeFaults(L) {
  const out = [], S = L.spots, { w } = L, I = (x, z) => Math.floor(z) * w + Math.floor(x);
  const all = flood11(L, I(L.start.x, L.start.z));
  if (S.piers.length !== 3 || S.bars.length !== 3 || S.arches.length !== 3) out.push('piers');
  if (S.fords.length !== 4) out.push('fords ' + S.fords.length);
  if (S.lamps.length !== 2) out.push('lamps ' + S.lamps.length);
  if (!S.nameStone) out.push('nameStone');
  if (S.springs.length !== 4 || S.springs.some((s, i) => s.k !== 6 + i)) out.push('springs ' + S.springs.length);
  if (L.lanes.length < 8 || L.lanes.length > 12) out.push('lanes ' + L.lanes.length);
  if (L.packs.length < 10 || L.packs.length > 14) out.push('packs ' + L.packs.length);
  if (out.length) return out;
  const spots = [['exit', ...L.exits], ['waypoint', S.waypoint], ['mastoras', S.npcs.mastoras], ...S.npcs.masons.map((p) => ['mason', p]), ...S.piers.map((p) => ['stone', p.stone]), ...S.fords.map((f) => ['ford', { x: (f.x + laneEnd(f).x) / 2, z: (f.z + laneEnd(f).z) / 2 }]), ...S.bars.map((b) => ['bar', { x: b.x - 6.5, z: b.z }]), ...S.lamps.map((p) => ['lamp', p]), ['nameStone', S.nameStone], ...S.springs.map((p) => ['spring', p]), ...L.packs.map((p) => ['pack', p])];
  for (const [nm, p] of spots) if (!reached11(L, all, p, nm === 'pack' ? 1.2 : nm === 'bar' ? 2.5 : 1.8)) { out.push('unreached ' + nm); break; }
  if (!reached11(L, all, S.arena, 3)) out.push('unreached arena');
  // the fords the only ways across: with their wading shut, the beach is not reached
  if (reached11(L, flood11(L, I(L.start.x, L.start.z), (x, z) => !!L.wade[z * w + x]), S.arena, 4)) out.push('crossingLeaks');
  // every lane ends on a water cell, its first two thirds open floor
  for (const f of L.lanes) {
    const e = laneEnd(f); if (!L.low[I(e.x, e.z)]) { out.push('laneDry'); break; }
    let ok = true; for (let u = 0; u <= (f.len * 2) / 3 && ok; u += 0.5) if (!L.cells[I(f.x + Math.sin(f.dir) * u, f.z + Math.cos(f.dir) * u)]) ok = false;
    if (!ok) { out.push('laneShut'); break; }
  }
  if (L.packs.some((p) => hyp(p, S.camp) < S.camp.r + 6)) out.push('packInCamp');
  for (const Pq of S.piers) { let n = 0; for (let i = 0; i < L.lee11.length; i++) if (L.lee11[i] && Math.hypot(i % w + 0.5 - Pq.x, Math.floor(i / w) + 0.5 - Pq.z) < 8) n++; if (n < 6) { out.push('lee'); break; } }
  if (L.road.some((p) => !L.cells[I(p.x, p.z)])) out.push('roadShut');
  return out;
}
