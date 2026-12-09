// Act X's layouts as plain data (docs/act10-design.md, docs/act10-contract.md §3-4). Full daylight, on gen7's frame (the
// same fields a gen7 layout carries, so build.js's ground, the heights and the props read it as they read the Tindergrass).
//   genFloors(seed)   112 x 184, NORTH at the top: the hero comes down the Harvest Road from Whitecliff. The Reapers' Camp
//       (Elianthe, three voiceless reapers, the waypoint), the road winding down the middle, three great threshing floors
//       off the road (each with its pole), nine wayside stones, haystacks, standing wheat, dry-stone walls, a dry stream bed
//       under the east cliff and its pool, the Marble Floor at the south end (boss 1) and the gully's mouth behind it.
//   L.spots   camp, waypoint, npcs { healer, mutes [3] }, floors [{ k: 1-3, x, z, r, pole }], stones [{ k: 1-9, x, z }],
//             stacks [{ x, z, s }], bed [{ x, z }] (the stream bed's line, north to south), pool { x, z, r },
//             arena { x, z, r }, bowls [{ k: 1-3, x, z, a }], rimWall [{ x, z }] (the Marble Floor's wall cells, blocked),
//             gullyMouth { x, z }
//   L.wheat   [{ x0, z0, x1, z1 }] standing corn (scenery, walkable);  L.walls  Act VIII's runs
//   L.whirls  [{ k, a: { x, z }, b: { x, z }, r, speed, third: 1-3, t0 }] the roaming whirlwinds' lines (world10)
//   genGully(seed)    96 x 176, NORTH at the top: the hero comes up from the Floors. The Great Plane Tree (the waypoint,
//       old Thymios, the way back), the dry bed winding south under one cliff and then the other, the path beside it
//       crossing at four slab bridges, three pools each held by a dam of boulders, plane trees and their shade, the Head
//       Spring's hollow (boss 2) with the spring's pool and the Great Dam on its north-east rim.
//   L.spots   camp, waypoint, npcs { keeper }, bed [{ x, z }] (the whole line, north to south), pools [{ k: 1-3, x, z, r }],
//             dams [{ k, x, z, dir, stone: { x, z } }], fords [{ x, z, dir }], planes [{ x, z, r, s }], arena,
//             spring { x, z, r }, greatDam { x, z, dir, stone: { x, z } }, boasts [{ k: 1-2, x, z }]
//   L.stretches [{ k: 0-3, pts: [{ x, z }] }] the bed's runs, each from its upstream end (south) down to its foot (north):
//             stretch k lies below dam k + 1; stretch 3 below the Great Dam.   L.shade  the planes' shade (cells)
import { RNG, fbm } from '../core/util.js';
import { base } from './gen.js';
import { circleCells, snap, BED_DRY } from './genlib.js';
import { makeDraw } from './gen5.js';
import { daylight7, finish7, settle7 } from './gen7.js';

const ROCK = 0, LAND = 1, HOLE = 3;
const hyp = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const EMPTY = () => ({ hearths: [], lookouts: [], chests: [], sheaves: [], huts: [], slabs: [], vaults: [], npcs: {} });

// ---------- zone 1: the Threshing Floors ----------
export function genFloors(seed) {
  const rng = RNG(seed), w = 112, h = 184, N = w * h;
  const L = daylight7(base(w, h), 'floors', seed), S = L.spots;
  Object.assign(S, EMPTY(), { floors: [], stones: [], stacks: [], bowls: [], rimWall: [], bed: [] });
  L.fields = []; L.walls = []; L.wheat = []; L.whirls = []; L.own.level = 0;
  const K = new Uint8Array(N), bed = new Float32Array(N).fill(BED_DRY), blk = new Uint8Array(N), res = new Uint8Array(N), own = new Uint8Array(N), T = L.trail;
  const { blockC, reserve, paintAt } = makeDraw(L, K, blk, res, rng);
  const I = (x, z) => Math.floor(z) * w + Math.floor(x);
  // the valley's floor between two wandering rims; the dry bed runs under the east one
  const XL = (z) => Math.floor(8.5 + 4 * fbm(z * 0.05, 0.5, seed + 3)), XR = (z) => Math.floor(103.5 - 4 * fbm(z * 0.05, 9.5, seed + 4));
  const CP = { x: snap(52 + rng.range(-5, 5)), z: 17.5, r: 8 };
  const AR = { x: snap(52 + rng.range(-4, 4)), z: 154.5, r: 15 };
  for (let z = 8; z <= AR.z - 3; z++) for (let x = XL(z); x <= XR(z); x++) K[z * w + x] = LAND;
  // ---- the road's bends: down the valley in six legs, swinging from side to side ----
  const bends = [{ x: CP.x, z: CP.z + 4 }];
  for (let k = 1; k <= 5; k++) bends.push({ x: snap(52 + (k % 2 ? 1 : -1) * rng.range(4, 10)), z: 18 + k * 22 });
  bends.push({ x: AR.x, z: AR.z - AR.r - 1.5 });
  const road = [];
  for (let k = 1; k < bends.length; k++) { const a = bends[k - 1], b = bends[k], n = Math.ceil(hyp(a, b)); for (let j = k === 1 ? 0 : 1; j <= n; j++) road.push({ x: a.x + ((b.x - a.x) * j) / n, z: a.z + ((b.z - a.z) * j) / n }); }
  const roadX = (z) => { let best = road[0]; for (const p of road) if (Math.abs(p.z - z) < Math.abs(best.z - z)) best = p; return best.x; };
  const nearRoad = (x, z, r) => road.some((p) => Math.hypot(p.x - x, p.z - z) < r);
  for (const p of road) { for (const [x, z] of circleCells(L, p.x, p.z, 1.6)) T[z * w + x] = 1; paintAt(p.x, p.z, 2.1, 1); }
  L.road = road;
  // ---- the dry stream bed: the last three columns under the east cliff, from the camp's row to its pool ----
  const BZ0 = 26, BZ1 = Math.floor(AR.z - 9);
  for (let z = BZ0; z <= BZ1; z++) { const x1 = XR(z); for (let x = x1 - 2; x <= x1; x++) { K[z * w + x] = HOLE; res[z * w + x] = 1; } for (let x = x1 - 5; x < x1 - 2; x++) res[z * w + x] = 1; S.bed.push({ x: x1 - 0.5, z: z + 0.5 }); }
  const PL = { x: snap(XR(BZ1) - 4), z: BZ1 + 3.5, r: 5 };
  for (const [x, z] of circleCells(L, PL.x, PL.z, PL.r)) { K[z * w + x] = HOLE; res[z * w + x] = 1; }
  for (const [x, z] of circleCells(L, PL.x, PL.z, PL.r + 2.5)) res[z * w + x] = 1;
  S.pool = PL; S.bed.push({ x: PL.x, z: PL.z });
  const bedX = (z) => XR(Math.max(BZ0, Math.min(BZ1, Math.floor(z)))) - 3;
  // ---- the camp ----
  for (const [x, z] of circleCells(L, CP.x, CP.z, CP.r)) K[z * w + x] = LAND;
  S.camp = CP; S.waypoint = { x: CP.x + 4, z: CP.z - 1 };
  S.npcs.healer = { x: CP.x - 2.5, z: CP.z - 0.5, rot: 1.9 };
  S.npcs.mutes = [{ x: CP.x - 5.2, z: CP.z + 2.2, rot: 1.2 }, { x: CP.x - 4.2, z: CP.z + 3.8, rot: 0.6 }, { x: CP.x + 2.6, z: CP.z + 4.6, rot: -0.9 }];
  S.awning = { x: CP.x - 4.6, z: CP.z + 2.6, rot: 0.5 };
  reserve(CP.x, CP.z, CP.r); paintAt(CP.x, CP.z, 6, 0.8);
  L.start = { x: CP.x, z: CP.z - 2 };
  L.exits.push({ x: CP.x, z: CP.z - 6, to: 'town', label: 'exit.town' });
  // ---- the Marble Floor (a rim of low wall with two gaps, north to the road and south to the gully's mouth) ----
  // (outside its wall the valley's floor reaches it from the north only: south of its middle the hill closes in on the
  // wall, so its south gap leads to the gully's mouth and nowhere else: the Great Fold's rule)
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
  for (let k = 0; k < 3; k++) { const a = Math.PI / 2 + (k * 2 * Math.PI) / 3 + 0.35, p = { k: k + 1, x: snap(AR.x + Math.sin(a) * (AR.r - 1.4)), z: snap(AR.z + Math.cos(a) * (AR.r - 1.4)), a }; S.bowls.push(p); blockC(p.x, p.z, 0.3); }
  S.gullyMouth = { x: AR.x, z: AR.z + AR.r + 4.5 };
  for (let z = Math.floor(AR.z + AR.r - 1); z <= Math.floor(S.gullyMouth.z); z++) for (let x = Math.floor(AR.x - 2.5); x <= Math.floor(AR.x + 2.5); x++) { K[z * w + x] = LAND; res[z * w + x] = 1; }
  for (const [x, z] of circleCells(L, S.gullyMouth.x, S.gullyMouth.z, 2.8)) { K[z * w + x] = LAND; res[z * w + x] = 1; }
  // ---- the three great threshing floors: one in each third, sides alternating, well off the road ----
  const first = rng.chance(0.5) ? -1 : 1;
  const discOpen = (x, z, r) => circleCells(L, x, z, r).every(([cx, cz]) => K[cz * w + cx] === LAND && !blk[cz * w + cx]);
  const floorAt = (zc, side) => {
    for (let a = 0; a < 160; a++) {
      const z = snap(zc + rng.range(-5, 5)), rx = roadX(z), x0 = XL(z), x1 = bedX(z) - 2;
      const x = snap(side < 0 ? rng.range(x0 + 11, Math.max(x0 + 12, rx - 17)) : rng.range(Math.min(x1 - 12, rx + 17), x1 - 11));
      const p = { x, z };
      if (nearRoad(x, z, 14) || hyp(p, CP) < 26 || hyp(p, AR) < AR.r + 16 || !discOpen(x, z, 10)) continue;
      return p;
    }
    // (a narrow seed: the side's middle, where the valley is always wide enough)
    const z = snap(zc), x = snap(side < 0 ? XL(z) + 13 : bedX(z) - 14); return { x, z };
  };
  [46, 86, 122].forEach((zc, k) => {
    const p = floorAt(zc, k % 2 ? -first : first), f = { k: k + 1, x: p.x, z: p.z, r: 7.5, pole: { x: p.x, z: p.z } };
    for (const [x, z] of circleCells(L, p.x, p.z, 9)) if (K[z * w + x] !== HOLE) K[z * w + x] = LAND;
    blockC(p.x, p.z, 0.45); reserve(p.x, p.z, 10.5); paintAt(p.x, p.z, 9, 0.75);
    // the trodden spur from the floor's rim to the road
    { const rx = roadX(p.z), n = Math.ceil(Math.abs(rx - p.x)); for (let j = 0; j <= n; j++) paintAt(p.x + ((rx - p.x) * j) / n, p.z, 1.3, 0.7); }
    S.floors.push(f);
  });
  // ---- the nine wayside stones: a clear ring round each (its whirlwind's round), away from everything ----
  for (let a = 0; a < 900 && S.stones.length < 9; a++) {
    const z = snap(rng.range(30, 140)), x = snap(rng.range(XL(z) + 6, bedX(z) - 6)), p = { x, z };
    if (nearRoad(x, z, 5.5) || S.floors.some((q) => hyp(q, p) < 17) || S.stones.some((q) => hyp(q, p) < 16) || hyp(p, CP) < 18 || hyp(p, AR) < AR.r + 9 || !discOpen(x, z, 4.6)) continue;
    S.stones.push({ k: S.stones.length + 1, x, z }); blockC(x, z, 0.4); reserve(x, z, 4.6); paintAt(x, z, 2.4, 0.6);
  }
  // ---- the standing corn (rectangles of wheat not yet reaped) and the dry-stone walls along two of their sides ----
  const overl = (a, b, pad = 0) => a.x0 - pad <= b.x1 && a.x1 + pad >= b.x0 && a.z0 - pad <= b.z1 && a.z1 + pad >= b.z0;
  for (let a = 0; a < 500 && L.wheat.length < 7; a++) {
    const fw = rng.int(11, 17), fd = rng.int(9, 14), z0 = rng.int(30, 132), x0 = rng.int(XL(z0) + 5, 90), f = { x0, z0, x1: x0 + fw, z1: z0 + fd };
    if (f.x1 > bedX(f.z0) - 5 || f.x1 > bedX(f.z1) - 5 || L.wheat.some((q) => overl(q, f, 5))) continue;
    let ok = true;
    for (let z = f.z0 - 2; z <= f.z1 + 2 && ok; z++) for (let x = f.x0 - 2; x <= f.x1 + 2; x++) { const i = z * w + x; if (K[i] !== LAND || res[i] || T[i] || blk[i]) { ok = false; break; } }
    if (!ok || nearRoad((f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2, 4)) continue;
    L.wheat.push(f);
    // a wall along its north side and one along the side away from the road, each with a gap; never a closed pen
    const cx = (f.x0 + f.x1) / 2, away = roadX((f.z0 + f.z1) / 2) < cx ? f.x1 + 1 : f.x0 - 1, gapN = rng.int(f.x0 + 2, f.x1 - 2), gapS = rng.int(f.z0 + 2, f.z1 - 2);
    const run = (cells) => { let r = null; for (const [x, z, along] of cells) { if (r && (along ? x === r.x1 + 1 && z === r.z0 : z === r.z1 + 1 && x === r.x0)) { r.x1 = x; r.z1 = z; } else { r = { x0: x, z0: z, x1: x, z1: z }; L.walls.push(r); } blk[z * w + x] = 1; res[z * w + x] = 1; } };
    // (a run is split at its gap: cells are joined into one run only while they are neighbours)
    if (rng.chance(0.7)) { const c = []; for (let x = f.x0; x <= f.x1; x++) if (Math.abs(x - gapN) > 1) c.push([x, f.z0 - 1, true]); run(c); }
    if (rng.chance(0.7)) { const c = []; for (let z = f.z0; z <= f.z1; z++) if (Math.abs(z - gapS) > 1) c.push([away, z, false]); run(c); }
  }
  finish7(L, K, bed, blk, own, (vx, vz) => 3.0 + 3.6 * fbm(vx * 0.05, vz * 0.05, seed + 41));
  const openAt = (x, z) => !!L.cells[I(x, z)];
  const inWheat = (p) => L.wheat.some((f) => p.x >= f.x0 && p.x <= f.x1 + 1 && p.z >= f.z0 && p.z <= f.z1 + 1);
  // ---- the haystacks: on the stubble, off the road and out of the corn ----
  for (let a = 0; a < 900 && S.stacks.length < 18; a++) {
    const z = snap(rng.range(28, 142)), x = snap(rng.range(XL(z) + 4, bedX(z) - 4)), p = { x, z }, i = I(x, z);
    if (!openAt(x, z) || res[i] || T[i] || blk[i] || inWheat(p) || nearRoad(x, z, 3.5) || S.stacks.some((q) => hyp(q, p) < 7) || hyp(p, CP) < 13) continue;
    S.stacks.push({ x, z, s: rng.range(0.9, 1.25) }); L.cells[i] = 0; res[i] = 1;
  }
  // ---- the whirlwinds: two lines across each third of the valley, to and fro over the road, clear of the great floors ----
  S.floors.forEach((f, k) => {
    for (const dz of [-16, 16]) {
      const z = f.z + dz + rng.range(-2, 2), rx = roadX(z), z2 = z + rng.range(-2.5, 2.5);
      const a = { x: Math.max(XL(z) + 4, rx - rng.range(15, 20)), z }, b = { x: Math.min(bedX(z2) - 4, rx + rng.range(15, 20)), z: z2 };
      // (clear of every great floor, not only its own third's: moved along the valley until it is)
      const sd2 = (p, u, v) => { const dx = v.x - u.x, dz2 = v.z - u.z, t = Math.max(0, Math.min(1, ((p.x - u.x) * dx + (p.z - u.z) * dz2) / (dx * dx + dz2 * dz2 || 1))); return Math.hypot(p.x - u.x - dx * t, p.z - u.z - dz2 * t); };
      for (let it = 0; it < 14; it++) { const g = S.floors.find((q) => sd2(q, a, b) < q.r + 4.2); if (!g) break; const dir = Math.sign((a.z + b.z) / 2 - g.z) || Math.sign(dz); a.z += dir; b.z += dir; }
      L.whirls.push({ k: L.whirls.length + 1, a, b, r: 2.4, speed: 3, third: k + 1, t0: rng.range(0, 30) });
    }
  });
  dress10(L, rng, res, blk);
  // ---- the packs: between the floors and the stones, never in a floor's ring or by a wayside stone ----
  for (let a = 0, n = 0; a < 1200 && n < 16; a++) {
    const z = snap(rng.range(30, 140)), x = snap(rng.range(XL(z) + 4, bedX(z) - 4)), p = { x, z };
    if (!openAt(x, z) || res[I(x, z)] || L.packs.some((q) => hyp(q, p) < 12) || S.floors.some((q) => hyp(q, p) < 13) || S.stones.some((q) => hyp(q, p) < 7) || hyp(p, CP) < 17) continue;
    const tag = n % 5 === 2 ? 'floorsCrows' : n % 5 === 4 ? 'floorsMaids' : 'floors';
    L.packs.push({ x, z, n: tag === 'floorsCrows' ? rng.int(5, 6) : tag === 'floorsMaids' ? rng.int(4, 5) : rng.int(5, 6), tag, elite: rng.chance(0.15) ? 'champion' : null, area: 'floors' }); n++;
  }
  settle7(L);
  L.refuges = [];
  return L;
}
// what lies about on the Floors: rocks along the cliffs' feet, stones on the stubble, a few oaks on the west rim: never on
// the road, a spot or a ring
function dress10(L, rng0, res, blk) {
  const { w, h } = L, rng = RNG((L.seed ^ 0xa417) >>> 0), S = L.spots, T = L.trail;
  const keep = [L.start, ...L.exits, S.waypoint, S.camp, S.gullyMouth, ...S.floors, ...S.stones, ...S.stacks].filter((p) => p && p.x != null);
  const clear = (x, z, r) => keep.every((p) => Math.hypot(p.x - x, p.z - z) > r);
  const A = S.arena;
  for (let z = 8; z < h - 8; z++) for (let x = 6; x < w - 6; x++) {
    const i = z * w + x, q = rng.next(); if (!L.cells[i] || res[i] || T[i] || blk[i]) continue;
    let edge = false; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!L.cells[(z + dz) * w + x + dx] && !L.low[(z + dz) * w + x + dx]) edge = true;
    const px = x + rng.range(0.15, 0.85), pz = z + rng.range(0.15, 0.85);
    if (!clear(px, pz, 2.2) || (A && Math.hypot(px - A.x, pz - A.z) < A.r + 2)) continue;
    if (edge && q < 0.08) L.props.push({ t: 'rock', x: px, z: pz, r: rng.range(0, 6.28), s: 0.6 + rng.next() * 0.9 });
    else if (q < 0.008) L.props.push({ t: 'stone', x: px, z: pz, r: rng.range(0, 6.28), s: 0.3 + rng.next() * 0.5 });
  }
  void rng0;
}

// ---------- zone 2: the Drakos's Water ----------
export function genGully(seed) {
  const rng = RNG(seed), w = 96, h = 176, N = w * h;
  const L = daylight7(base(w, h), 'gully', seed), S = L.spots;
  Object.assign(S, EMPTY(), { pools: [], dams: [], planes: [], boasts: [], fords: [], bed: [] });
  L.fields = []; L.walls = []; L.stretches = []; L.own.level = 0;
  const K = new Uint8Array(N), bed = new Float32Array(N).fill(BED_DRY), blk = new Uint8Array(N), res = new Uint8Array(N), own = new Uint8Array(N), T = L.trail;
  const { blockC, reserve, paintAt } = makeDraw(L, K, blk, res, rng);
  const I = (x, z) => Math.floor(z) * w + Math.floor(x);
  const inMap = (x, z) => x >= 5 && z >= 5 && x < w - 5 && z < h - 5;
  const CP = { x: 44.5, z: 16.5, r: 8 }, AR = { x: 46.5, z: 150.5, r: 15 };
  // ---- the bed's line: past the camp's east side at the top, then south in six swings to the spring's pool ----
  const SP = { x: AR.x + 9, z: AR.z - 13, r: 4.5 };
  const side0 = rng.chance(0.5) ? 1 : -1, pts = [{ x: CP.x + 12, z: 8 }, { x: CP.x + 12.5, z: 26 }];
  [44, 62, 80, 98, 114].forEach((z, i) => pts.push({ x: 48 + (i % 2 ? -side0 : side0) * rng.range(6, 11), z: z + rng.range(-3, 3) }));
  pts.push({ x: SP.x + 1.5, z: SP.z - 12 }, { x: SP.x, z: SP.z });
  // a smooth line through them, a point every half metre, with its length along it (s) and its turn (dir)
  const line = [];
  { const cr = (p0, p1, p2, p3, t) => 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
    for (let k = 0; k < pts.length - 1; k++) { const p0 = pts[Math.max(0, k - 1)], p1 = pts[k], p2 = pts[k + 1], p3 = pts[Math.min(pts.length - 1, k + 2)], n = Math.ceil(hyp(p1, p2) * 2); for (let j = k ? 1 : 0; j <= n; j++) { const t = j / n; line.push({ x: cr(p0.x, p1.x, p2.x, p3.x, t), z: cr(p0.z, p1.z, p2.z, p3.z, t) }); } }
    let s = 0; line.forEach((p, i) => { if (i) s += hyp(p, line[i - 1]); p.s = s; const a = line[Math.max(0, i - 2)], b = line[Math.min(line.length - 1, i + 2)]; p.dir = Math.atan2(b.x - a.x, b.z - a.z); }); }
  const at = (s) => { let lo = 0, hi = line.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (line[m].s < s) lo = m + 1; else hi = m; } return line[lo]; };
  const SL = line[line.length - 1].s, sOfZ = (z) => { let b = line[0]; for (const p of line) if (Math.abs(p.z - z) < Math.abs(b.z - z)) b = p; return b.s; };
  const off = (p, d) => ({ x: p.x + Math.cos(p.dir) * d, z: p.z - Math.sin(p.dir) * d });   // d > 0: to the east of a line going south
  // ---- the pools and their dams, by their place along the line; the bridges between them ----
  const sCamp = sOfZ(27), pools = [52, 86, 118].map((z, k) => { const p = at(sOfZ(z + rng.range(-2, 2))); return { k: k + 1, x: p.x, z: p.z, r: 4.6 + rng.range(0, 0.8), s: p.s, dir: p.dir }; });
  const dams = pools.map((P) => { const p = at(P.s - P.r - 1.6); return { k: P.k, x: p.x, z: p.z, dir: p.dir, s: p.s }; });
  const sSpring = SL - SP.r - 1.6, gd = at(sSpring);
  const cuts = [sCamp, ...pools.flatMap((P, k) => [dams[k].s, P.s + P.r]), sSpring];       // stretch k: cuts[2k] .. cuts[2k + 1]
  const fordS = [0, 1, 2, 3].map((k) => (cuts[2 * k] + cuts[2 * k + 1]) / 2 + rng.range(-2, 2));
  // which bank the path keeps, flipping at every bridge; it starts and ends on the west bank (the camp, the hollow)
  const sideAt = (s) => { let sd = -1; for (const f of fordS) { if (s > f + 4) sd = -sd; else if (s > f - 4) return sd * (1 - (s - (f - 4)) / 4); } return sd; };
  const widen = (s) => { let m = 0; for (const P of pools) m = Math.max(m, 1 - Math.abs(s - P.s) / (P.r + 5)); return Math.max(0, m); };
  const trail = [];
  for (const p of line) { if (p.s < sCamp - 6 || p.s > sSpring + 1) continue; const sd = sideAt(p.s), q = off(p, sd * (6.6 + 3.6 * widen(p.s))); trail.push({ x: q.x, z: q.z, s: p.s, sd }); }
  // ---- the floor: the path's own width, the camp, the hollow; then the bed, the pools and the bridges cut into it ----
  for (const p of trail) { const r = 7.2 + 1.8 * fbm(p.s * 0.06, 2.5, seed + 9); for (const [x, z] of circleCells(L, p.x, p.z, r)) if (inMap(x, z)) K[z * w + x] = LAND; }
  for (const [x, z] of circleCells(L, CP.x, CP.z, CP.r + 1)) K[z * w + x] = LAND;
  for (let z = Math.floor(CP.z); z <= 32; z++) for (let x = Math.floor(CP.x - 6); x <= Math.floor(CP.x + 7); x++) K[z * w + x] = LAND;
  for (const [x, z] of circleCells(L, AR.x, AR.z, AR.r)) { K[z * w + x] = LAND; res[z * w + x] = 1; }
  for (const p of line) for (const [x, z] of circleCells(L, p.x, p.z, 1.7)) if (inMap(x, z) || z < 8) { if (z >= 3) K[z * w + x] = HOLE; }
  for (const P of pools) for (const [x, z] of circleCells(L, P.x, P.z, P.r)) K[z * w + x] = HOLE;
  for (const [x, z] of circleCells(L, SP.x, SP.z, SP.r)) K[z * w + x] = HOLE;
  for (const fs of fordS) { const p = at(fs); for (const [x, z] of circleCells(L, p.x, p.z, 2.3)) { K[z * w + x] = LAND; T[z * w + x] = 1; res[z * w + x] = 1; } S.fords.push({ x: p.x, z: p.z, dir: p.dir }); }
  for (const p of trail) { for (const [x, z] of circleCells(L, p.x, p.z, 1.5)) if (K[z * w + x] === LAND) T[z * w + x] = 1; paintAt(p.x, p.z, 2.0, 1); }
  for (const p of line) { S.bed.push({ x: p.x, z: p.z }); for (const [x, z] of circleCells(L, p.x, p.z, 3.2)) if (x >= 0 && z >= 0) res[z * w + x] = 1; }
  // (what the bed cuts off from the path, a pocket of floor on the far bank, is rock: nothing stands where she cannot go)
  for (const [x, z] of circleCells(L, CP.x, CP.z - 6, 2.2)) K[z * w + x] = LAND;
  { const seen = new Uint8Array(N), q = [I(CP.x, CP.z)]; seen[q[0]] = 1; for (let k = 0; k < q.length; k++) { const i = q[k], x = i % w, z = (i - x) / w; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= w || Z >= h) continue; const m = Z * w + X; if (K[m] === LAND && !seen[m]) { seen[m] = 1; q.push(m); } } } for (let i = 0; i < N; i++) if (K[i] === LAND && !seen[i]) K[i] = ROCK; }
  // a sluice stone's place: floor on the path's side, about 4 m from the dam, a clear step from any water or rock
  const landRing = (x, z, r) => circleCells(L, x, z, r).every(([cx, cz]) => K[cz * w + cx] === LAND);
  const stoneAt = (D, want = 4) => { let best = null, bs = 1e9; for (const [x, z] of circleCells(L, D.x, D.z, 7)) { if (!landRing(x + 0.5, z + 0.5, 1.5)) continue; const p = { x: x + 0.5, z: z + 0.5 }, d = hyp(p, D); if (d < 3) continue; let td = 1e9; for (const q of trail) { const u = hyp(q, p); if (u < td) td = u; } const sc = Math.abs(d - want) + td * 0.35; if (sc < bs) { bs = sc; best = p; } } return best; };
  // ---- the camp under the Great Plane Tree ----
  S.camp = CP; S.waypoint = { x: CP.x + 3.5, z: CP.z - 1.5 }; reserve(CP.x, CP.z, CP.r); paintAt(CP.x, CP.z, 6, 0.8);
  S.npcs.keeper = { x: CP.x - 3.2, z: CP.z + 1.2, rot: 1.6 };
  L.start = { x: CP.x, z: CP.z - 2 };
  L.exits.push({ x: CP.x, z: CP.z - 6, to: 'floors', label: 'exit.floorsBack' });
  const plane = (x, z, r, s) => { const p = { x: snap(x), z: snap(z), r, s }; S.planes.push(p); blockC(p.x, p.z, 0.5); reserve(p.x, p.z, 1.6); for (const [cx, cz] of circleCells(L, p.x, p.z, r)) L.shade[cz * w + cx] = 1; return p; };
  plane(CP.x - 4.5, CP.z - 2.5, 6.5, 1.5);
  // ---- the dams: boulders across the bed, the sluice stone on the path's bank beside them ----
  dams.forEach((D) => {
    const sd = Math.sign(sideAt(D.s)) || -1, st = off(D, sd * 3.9), stone = stoneAt(D) || { x: snap(st.x), z: snap(st.z) };
    for (const [x, z] of circleCells(L, D.x, D.z, 2.1)) { if (K[z * w + x] === LAND && Math.hypot(x + 0.5 - stone.x, z + 0.5 - stone.z) > 1.6) blk[z * w + x] = 1; }
    reserve(stone.x, stone.z, 2.6); paintAt(stone.x, stone.z, 2.4, 0.8);
    S.dams.push({ k: D.k, x: D.x, z: D.z, dir: D.dir, sd, stone });
  });
  pools.forEach((P) => S.pools.push({ k: P.k, x: P.x, z: P.z, r: P.r }));
  // ---- the Head Spring's hollow: the spring's pool and the Great Dam on its north-east rim, the two boast stones ----
  S.arena = AR; L.boss = { x: AR.x, z: AR.z, r: AR.r }; paintAt(AR.x, AR.z, 6, 0.6);
  S.spring = SP;
  { const want = { x: SP.x - SP.r - 1.6, z: SP.z + 2.2 }; let st = null, bd = 1e9; for (const [x, z] of circleCells(L, want.x, want.z, 5)) { const p = { x: x + 0.5, z: z + 0.5 }; if (!landRing(p.x, p.z, 1.5) || hyp(p, AR) > AR.r - 1.5) continue; const d = hyp(p, want); if (d < bd) { bd = d; st = p; } } st ||= { x: snap(want.x - 2), z: snap(want.z + 2) }; S.greatDam = { x: gd.x, z: gd.z, dir: gd.dir, stone: st }; reserve(st.x, st.z, 2.6); paintAt(st.x, st.z, 2.4, 0.8); }
  for (const [x, z] of circleCells(L, gd.x, gd.z, 2.1)) if (K[z * w + x] === LAND && Math.hypot(x + 0.5 - S.greatDam.stone.x, z + 0.5 - S.greatDam.stone.z) > 1.6) blk[z * w + x] = 1;
  [[-12.6, -1.5], [1.5, 12.6]].forEach(([dx, dz], k) => { const p = { k: k + 1, x: snap(AR.x + dx), z: snap(AR.z + dz) }; S.boasts.push(p); blockC(p.x, p.z, 0.35); });
  // ---- the bed's four runs (upstream end first), for the water ----
  for (let k = 0; k < 4; k++) { const a = cuts[2 * k], b = cuts[2 * k + 1], run = line.filter((p) => p.s >= a - 0.6 && p.s <= b + 0.6).reverse().map((p) => ({ x: p.x, z: p.z })); L.stretches.push({ k, pts: k === 0 ? [...run, ...line.filter((p) => p.s < a - 0.6).reverse().map((p) => ({ x: p.x, z: p.z }))] : run }); }
  // ---- the plane trees: one by each dam's stone (6-9 m off, never over it), then along the path so that no stretch of it
  // is more than 15 m from the last one's shade ----
  const stones = [...S.dams.map((d) => d.stone), S.greatDam.stone];
  const planeOk = (p, r) => { const i = I(p.x, p.z); return inMap(p.x, p.z) && K[i] === LAND && !blk[i] && !T[i] && !res[i] && stones.every((q) => hyp(q, p) > r + 1.3) && S.planes.every((q) => hyp(q, p) > 7.5) && S.fords.every((q) => hyp(q, p) > 3.5) && hyp(p, AR) > AR.r + 3; };
  for (const D of S.dams) {
    for (let a = 0, got = false; a < 200 && !got; a++) { const ang = rng.range(0, 6.28), d = rng.range(6.2, 8.8), p = { x: snap(D.stone.x + Math.sin(ang) * d), z: snap(D.stone.z + Math.cos(ang) * d) }; if (planeOk(p, 4.5)) { plane(p.x, p.z, 4.5, rng.range(0.95, 1.2)); got = true; } }
  }
  { let last = -99;
    for (const p of trail) {
      if (p.s - last < 10 || p.s < sCamp + 4) continue;
      if (S.planes.some((q) => hyp(q, p) < 8)) { last = p.s; continue; }
      for (let a = 0; a < 90; a++) { const q = { x: snap(p.x + rng.range(-6, 6)), z: snap(p.z + rng.range(-4.5, 4.5)) }; if (planeOk(q, 4.5)) { plane(q.x, q.z, 4.5, rng.range(0.95, 1.25)); last = p.s; break; } }
    } }
  finish7(L, K, bed, blk, own, (vx, vz) => 5.5 + 4.5 * fbm(vx * 0.05, vz * 0.05, seed + 41));
  const openAt = (x, z) => !!L.cells[I(x, z)];
  // ---- the packs: the gully's vermin along the path, the Drakos's sons before the second and third dams, two
  // Wind-maids by each pool ----
  const spot = (c, r0, r1, gap) => { for (let a = 0; a < 80; a++) { const ang = rng.range(0, 6.28), d = rng.range(r0, r1), p = { x: snap(c.x + Math.sin(ang) * d), z: snap(c.z + Math.cos(ang) * d) }; if (inMap(p.x, p.z) && openAt(p.x, p.z) && !res[I(p.x, p.z)] && L.packs.every((q) => hyp(q, p) > gap) && hyp(p, CP) > 17 && hyp(p, AR) > AR.r + 2) return p; } return null; };
  S.pools.forEach((P) => { const sd = Math.sign(sideAt(pools[P.k - 1].s)) || -1, c = off({ ...pools[P.k - 1] }, sd * (P.r + 2.6)), p = spot(c, 0, 2.5, 3) || spot(c, 0, 5, 3) || spot(P, P.r + 1, P.r + 6, 3); if (p) L.packs.push({ x: p.x, z: p.z, n: 2, tag: 'gullyMaids', elite: null, area: 'pool' + P.k, pool: P.k }); });
  [1, 2].forEach((k) => { const D = S.dams[k], p = spot(D.stone, 4, 8, 6); if (p) L.packs.push({ x: p.x, z: p.z, n: 3, tag: 'gullySons', elite: null, area: 'dam' + (k + 1) }); });
  { let last = sCamp + 6; for (const p of trail) { if (p.s - last < 13 || p.s > sSpring - 14) continue; const q = spot(p, 0, 5, 10); if (q) { L.packs.push({ x: q.x, z: q.z, n: rng.int(4, 6), tag: 'gully', elite: rng.chance(0.15) ? 'champion' : null, area: 'gully' }); last = p.s; } } }
  // rocks at the cliffs' feet
  { const rr = RNG((seed ^ 0x51c3) >>> 0); for (let z = 6; z < h - 6; z++) for (let x = 6; x < w - 6; x++) { const i = z * w + x; if (!L.cells[i] || res[i] || T[i] || blk[i]) continue; let edge = false; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = (z + dz) * w + x + dx; if (!L.cells[j] && !L.low[j]) edge = true; } if (edge && rr.next() < 0.1 && S.planes.every((q) => Math.hypot(q.x - x, q.z - z) > 2)) L.props.push({ t: 'rock', x: x + rr.range(0.2, 0.8), z: z + rr.range(0.2, 0.8), r: rr.range(0, 6.28), s: 0.6 + rr.next() * 1.0 }); else if (!edge && rr.next() < 0.012) L.props.push({ t: 'stone', x: x + rr.range(0.2, 0.8), z: z + rr.range(0.2, 0.8), r: rr.range(0, 6.28), s: 0.3 + rr.next() * 0.5 }); } }
  L.road = trail.map((p) => ({ x: p.x, z: p.z }));
  settle7(L);
  L.refuges = [];
  return L;
}
