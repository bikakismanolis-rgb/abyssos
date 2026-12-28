// Act XII's layouts as plain data (docs/act12-design.md, docs/act12-contract.md §3-4). Daybreak on the snow, on gen7's frame
// as Act XI's (gen11.js): the same fields a gen7 layout carries, so build.js's ground, the heights and the props read it as
// they read the Hanging Lake. Each zone is tried on its seed and, while the checks below find a fault, on the next of a fixed
// row of seeds: the same seed always gives the same layout.
//   genAlmonds(seed)     112 x 184, NORTH at the top: the hero comes up the Almond Path from Whitecliff. Morfo's Hut at the
//       north end (the camp: her fire, the waypoint, the way home), the path winding down through snowed terraces, dry-stone
//       walls across them, three sleeping fields (each a clear round, its old almond tree in the middle and four young ones
//       round it), bare almond trees, five of the Nine Sleepyheads, the Dancing Ground at the south end (boss 1: a rim of low
//       wall and mask poles with two gaps, the drum and the mirror inside it) and the way up behind it (world12 puts its exit).
//   L.spots   camp, waypoint, hut { x, z, rot }, fire { x, z }, npcs { morfo, band [3] }, fields [{ k: 1-3, x, z, r, trees
//             [{ i: 1-4, x, z }] }], almonds [{ x, z, s }], naps [{ k: 1-5, x, z }], arena { x, z, r }, rimWall [{ x, z }],
//             poles [{ x, z, a }], drum { x, z }, mirror { x, z }, upPath { x, z }
//   L.walls   [{ x0, z0, x1, z1 }] dry-stone terrace walls (blocked runs of cells);  L.road  the path's points
//   genWinterfold(seed)  112 x 168, NORTH at the top: the hero comes up from the Dancing Ground. The shepherds' fire (the camp:
//       Argyris and Morfo, the waypoint, the way back), the path winding south among firs bent under snow and white mounds of
//       sleeping sheep, three round stone folds (each one gap, a herald of spring asleep at its far side), four of the
//       Sleepyheads, Winter's Yard at the south end (boss 2: a rim of snowbank with one gap, his stone seat, two almond trees).
//   L.spots   camp, waypoint, fire, npcs { argyris, morfo2 }, back { x, z }, folds [{ k, x, z, r, gap, herald { x, z } }],
//             foldWall [{ x, z, k }], firs [{ k, x, z, s }], flock [{ x, z, s, rot }], naps [{ k: 6-9, x, z }], arena,
//             rimWall, seat { x, z, rot }, yardTrees [{ k: 1-2, x, z }]
//   almondsFaults(L), winterfoldFaults(L)   what the try loop holds a layout to; tools/check-act12.mjs asks more
import { RNG, fbm, clamp } from '../core/util.js';
import { base } from './gen.js';
import { circleCells, snap, BED_DRY } from './genlib.js';
import { makeDraw } from './gen5.js';
import { daylight7, finish7, settle7 } from './gen7.js';
import { flood11, reached11 } from './gen11.js';

const LAND = 1;
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const hyp = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const EMPTY = () => ({ hearths: [], lookouts: [], chests: [], sheaves: [], huts: [], slabs: [], vaults: [], npcs: {} });
const f2 = (v) => +v.toFixed(2);
const TRIES = 16;
export const REJECT12 = {};
const reject = (why) => { for (const r of why) { const k = r.split(' ')[0]; REJECT12[k] = (REJECT12[k] || 0) + 1; } };
// a polyline's points a metre apart
const polyline = (pts) => { const out = []; for (let k = 1; k < pts.length; k++) { const a = pts[k - 1], b = pts[k], n = Math.max(1, Math.ceil(hyp(a, b))); for (let j = k === 1 ? 0 : 1; j <= n; j++) out.push({ x: a.x + ((b.x - a.x) * j) / n, z: a.z + ((b.z - a.z) * j) / n }); } return out; };
const at = (c, a, d) => ({ x: c.x + Math.sin(a) * d, z: c.z + Math.cos(a) * d });
// what lies about: rocks at the cliffs' feet, a stone here and there on the open snow, and (firs) dark firs under the cliffs;
// never on the path, a spot or a ring
function dress12(L, res, blk, keep, skip, firs) {
  const { w, h } = L, rng = RNG((L.seed ^ 0x7c31) >>> 0), T = L.trail, stood = [];
  const clear = (x, z, r) => keep.every((p) => Math.hypot(p.x - x, p.z - z) > r);
  for (let z = 7; z < h - 7; z++) for (let x = 7; x < w - 7; x++) {
    const i = z * w + x, q = rng.next(); if (!L.cells[i] || res[i] || T[i] || blk[i]) continue;
    let edge = false; for (const [dx, dz] of N4) if (!L.cells[(z + dz) * w + x + dx]) edge = true;
    const px = x + rng.range(0.15, 0.85), pz = z + rng.range(0.15, 0.85);
    if (!clear(px, pz, 2.2) || skip(px, pz)) continue;
    if (edge && firs && q < 0.16 && clear(px, pz, 4) && !stood.some((p) => Math.hypot(p.x - px, p.z - pz) < 3.4)) { stood.push({ x: px, z: pz }); L.props.push({ t: 'pineS', x: px, z: pz, r: rng.range(0, 6.28), s: 0.9 + rng.next() * 0.5 }); }
    else if (edge && q > 0.9) L.props.push({ t: 'rock', x: px, z: pz, r: rng.range(0, 6.28), s: 0.6 + rng.next() * 0.9 });
    else if (!edge && q > 0.994) L.props.push({ t: 'stone', x: px, z: pz, r: rng.range(0, 6.28), s: 0.3 + rng.next() * 0.5 });
  }
}
// the frame both zones share: the draw buffers, the valley's floor between two wandering rims, the camp at the north end
function frame(type, seed, w, h, zEnd) {
  const rng = RNG(seed), N = w * h, L = daylight7(base(w, h), type, seed), S = L.spots;
  L.fields = []; L.walls = []; L.own.level = 0;
  const K = new Uint8Array(N), bed = new Float32Array(N).fill(BED_DRY), blk = new Uint8Array(N), res = new Uint8Array(N), own = new Uint8Array(N), T = L.trail;
  const draw = makeDraw(L, K, blk, res, rng), I = (x, z) => Math.floor(z) * w + Math.floor(x);
  const XL = (z) => Math.floor(8.5 + 4 * fbm(z * 0.05, 0.5, seed + 3)), XR = (z) => Math.floor(103.5 - 4 * fbm(z * 0.05, 9.5, seed + 4));
  const CP = { x: snap(52 + rng.range(-5, 5)), z: 17.5, r: 8 };
  for (let z = 8; z <= zEnd; z++) for (let x = XL(z); x <= XR(z); x++) K[z * w + x] = LAND;
  for (const [x, z] of circleCells(L, CP.x, CP.z, CP.r)) K[z * w + x] = LAND;
  return { rng, L, S, K, bed, blk, res, own, T, I, XL, XR, CP, ...draw };
}
// the path's bends, swinging from side to side, laid as a trodden trail
function lay(F, pts) {
  const { L, T, paintAt } = F, { w } = L, road = polyline(pts);
  for (const p of road) { for (const [x, z] of circleCells(L, p.x, p.z, 1.6)) T[z * w + x] = 1; paintAt(p.x, p.z, 2.1, 1); }
  L.road = road;
  const roadX = (z) => { let b = road[0]; for (const p of road) if (Math.abs(p.z - z) < Math.abs(b.z - z)) b = p; return b.x; };
  const nearRoad = (x, z, r) => road.some((p) => Math.hypot(p.x - x, p.z - z) < r);
  return { road, roadX, nearRoad };
}
// a round arena under the south cliff: the valley's floor reaches its wall from the north only; its gaps at north (and south)
function yard(F, AR, south) {
  const { L, S, K, blk, res } = F, { w } = L;
  for (const [x, z] of circleCells(L, AR.x, AR.z, AR.r + 3)) if (z + 0.5 < AR.z || Math.hypot(x + 0.5 - AR.x, z + 0.5 - AR.z) < AR.r + 1.7) K[z * w + x] = LAND;
  for (const [x, z] of circleCells(L, AR.x, AR.z, AR.r)) res[z * w + x] = 1;
  S.rimWall = [];
  for (const [x, z] of circleCells(L, AR.x, AR.z, AR.r + 1.6)) {
    const dx = x + 0.5 - AR.x, dz = z + 0.5 - AR.z, d = Math.hypot(dx, dz);
    if (d < AR.r + 0.4 || (Math.abs(dx) < 2.6 && (dz < 0 || south))) continue;
    blk[z * w + x] = 1; S.rimWall.push({ x: x + 0.5, z: z + 0.5 });
  }
  // (the Dancing Ground's snow is trodden hard by thirty winters of dancing; nobody has ever walked in Winter's Yard)
  // (a dance goes round: a worn ring, deeper here and shallower there, and the way in to it)
  if (south) for (const [x, z] of circleCells(L, AR.x, AR.z, 11)) { const i = z * w + x, d = Math.hypot(x + 0.5 - AR.x, z + 0.5 - AR.z), n = fbm(x * 0.33, z * 0.33, L.seed + 12), k = 0.86 * Math.exp(-(((d - 6.6) / 2.4) ** 2)) * (0.55 + 0.75 * n); L.paint[i] = Math.max(L.paint[i], Math.min(0.84, k)); }
  S.arena = AR; L.boss = { x: AR.x, z: AR.z, r: AR.r };
}

// ======================= zone 1: the Almond Terraces =======================
export function genAlmonds(seed) {
  let L = null, k = 0;
  while (!L && k < TRIES) { L = tryAlmonds(seed + k * 7919, k === TRIES - 1); k++; }
  L.tries = k;
  return L;
}
function tryAlmonds(seed, last) {
  const w = 112, h = 184, AR0 = 154.5, F = frame('almonds', seed, w, h, AR0 - 3), { rng, L, S, K, bed, blk, res, own, T, I, XL, XR, CP, blockC, blockR, reserve, paintAt } = F;
  Object.assign(S, EMPTY(), { fields: [], almonds: [], naps: [], poles: [], rimWall: [] });
  const AR = { x: snap(52 + rng.range(-4, 4)), z: AR0, r: 15 };
  // ---- Morfo's Hut (the camp): her fire, the waypoint, the way home; three places round the fire for the band, after ----
  S.camp = CP; S.waypoint = { x: CP.x + 4.4, z: CP.z - 1.4 };
  S.hut = { x: CP.x - 4.8, z: CP.z - 1.2, rot: f2(Math.PI / 2) }; blockR(S.hut.x, S.hut.z, 1.9, 1.5, S.hut.rot);
  S.fire = { x: CP.x - 0.5, z: CP.z + 2.5 }; blockC(S.fire.x, S.fire.z, 0.5);
  S.npcs = { morfo: { x: CP.x - 2.6, z: CP.z + 1.6, rot: 1.1 }, band: [[2.2, 0.5], [3.7, 0.55], [5.0, 0.5]].map(([a]) => { const p = at(S.fire, a, 2.1); return { x: f2(p.x), z: f2(p.z), rot: f2(a + Math.PI) }; }) };
  reserve(CP.x, CP.z, CP.r); paintAt(CP.x, CP.z, 5, 0.85);
  L.start = { x: CP.x, z: CP.z - 3 };
  L.exits.push({ x: CP.x, z: CP.z - 6.5, to: 'town', label: 'exit.town' });
  L.lights.push({ x: S.fire.x, y: 1.0, z: S.fire.z, color: 0xff8a40, intensity: 16, range: 10, flicker: 0.35 }); L.props.push({ t: 'fx', fx: 'fire', x: S.fire.x, y: 0.22, z: S.fire.z, s: 1.1 });
  // ---- the Dancing Ground, and the way up behind its south gap ----
  yard(F, AR, true);
  for (let k = 0; k < 12; k++) { const a = (k + 0.5) * (Math.PI / 6), p = at(AR, a, AR.r - 0.2); if (Math.abs(p.x - AR.x) > 3.4) S.poles.push({ x: f2(p.x), z: f2(p.z), a: f2(a) }); }
  { const sd = rng.chance(0.5) ? 1 : -1; const d = at(AR, sd * 1.35, AR.r - 2.6), m = at(AR, -sd * 1.75, AR.r - 2.6); S.drum = { x: snap(d.x), z: snap(d.z) }; S.mirror = { x: snap(m.x), z: snap(m.z) }; }
  S.upPath = { x: AR.x, z: AR.z + AR.r + 4.5 };
  for (let z = Math.floor(AR.z + AR.r - 1); z <= Math.floor(S.upPath.z); z++) for (let x = Math.floor(AR.x - 2.5); x <= Math.floor(AR.x + 2.5); x++) { K[z * w + x] = LAND; res[z * w + x] = 1; }
  for (const [x, z] of circleCells(L, S.upPath.x, S.upPath.z, 2.8)) { K[z * w + x] = LAND; res[z * w + x] = 1; }
  // ---- the path: six legs down the terraces, swinging ----
  const first = rng.chance(0.5) ? 1 : -1, bends = [{ x: CP.x, z: CP.z + 5 }];
  for (let k = 1; k <= 5; k++) bends.push({ x: snap(54 + (k % 2 ? first : -first) * rng.range(8, 13)), z: 18 + k * 22 });
  bends.push({ x: AR.x, z: AR.z - AR.r - 1.5 });
  const { roadX, nearRoad } = lay(F, bends);
  const open = (x, z, r) => circleCells(L, x, z, r).every(([cx, cz]) => K[cz * w + cx] === LAND && !blk[cz * w + cx] && !res[cz * w + cx]);
  // ---- the three sleeping fields, one a third of the valley, on the side the path leaves free ----
  const fieldAt = (zc) => {
    for (let a = 0; a < 220; a++) {
      const z = snap(zc + rng.range(-7, 7)), rx = roadX(z), side = rx > 54 ? -1 : 1, x = snap(side < 0 ? rng.range(XL(z) + 13.5, rx - 16) : rng.range(rx + 16, XR(z) - 13)), p = { x, z };
      if (nearRoad(x, z, 14.5) || hyp(p, CP) < 26 || hyp(p, AR) < AR.r + 16 || S.fields.some((q) => hyp(q, p) < 30) || !open(x, z, 11.5)) continue;
      return p;
    }
    return null;
  };
  for (const [k, zc] of [[1, 44], [2, 82], [3, 120]]) {
    const p = fieldAt(zc); if (!p) { if (!last) { reject(['field']); return null; } continue; }
    const f = { k, x: p.x, z: p.z, r: 11, trees: [] }, a0 = rng.range(0, 1.57);
    blockC(p.x, p.z, 0.8);
    for (let i = 0; i < 4; i++) { const q = at(p, a0 + i * 1.5708 + rng.range(-0.2, 0.2), rng.range(6.5, 7.5)), t = { i: i + 1, x: snap(q.x), z: snap(q.z) }; f.trees.push(t); blockC(t.x, t.z, 0.35); }
    reserve(p.x, p.z, 12);
    // (a trodden spur from the field's edge to the path)
    { const rx = roadX(p.z), n = Math.ceil(Math.abs(rx - p.x)); for (let j = Math.floor(n * 0.42); j <= n; j++) paintAt(p.x + ((rx - p.x) * j) / n, p.z, 1.3, 0.75); }
    S.fields.push(f);
  }
  // ---- the terraces' dry-stone walls: runs across the slope, each with a gap, clear of the path, the fields and the camp ----
  for (let a = 0; a < 700 && L.walls.length < 16; a++) {
    const z = rng.int(30, 138), len = rng.int(9, 20), x0 = rng.int(XL(z) + 2, XR(z) - len - 2), gap = rng.int(x0 + 2, x0 + len - 3), run = [];
    if (L.walls.some((q) => Math.abs(q.z0 - z) < 5 && q.x0 - 4 <= x0 + len && q.x1 + 4 >= x0)) continue;
    let ok = true;
    for (let x = x0; x <= x0 + len && ok; x++) for (let dz = -1; dz <= 1; dz++) { const i = (z + dz) * w + x; if (K[i] !== LAND || res[i] || T[i] || blk[i]) { ok = false; break; } }
    if (!ok || nearRoad(x0, z, 3.5) || nearRoad(x0 + len, z, 3.5) || nearRoad(x0 + len / 2, z, 3.5)) continue;
    for (let x = x0; x <= x0 + len; x++) if (Math.abs(x - gap) > 1) run.push(x);
    let r = null; for (const x of run) { if (r && x === r.x1 + 1) r.x1 = x; else { r = { x0: x, z0: z, x1: x, z1: z }; L.walls.push(r); } blk[z * w + x] = 1; res[z * w + x] = 1; }
  }
  finish7(L, K, bed, blk, own, (vx, vz) => 3.0 + 3.6 * fbm(vx * 0.05, vz * 0.05, seed + 41));
  const openAt = (x, z) => !!L.cells[I(x, z)];
  const far = (p, pts, r) => pts.every((q) => hyp(q, p) >= r);
  // ---- five of the Nine Sleepyheads, one in each fifth, each a few metres off anything else ----
  const napOk = (p) => openAt(p.x, p.z) && !res[I(p.x, p.z)] && !T[I(p.x, p.z)] && !nearRoad(p.x, p.z, 5) && far(p, S.naps, 12) && far(p, S.fields, 17) && hyp(p, CP) > CP.r + 9 && hyp(p, AR) > AR.r + 8 && circleCells(L, p.x, p.z, 1.6).every(([cx, cz]) => L.cells[cz * w + cx]);
  for (const [a, b] of [[28, 52], [52, 76], [76, 98], [98, 120], [120, 140]]) for (let t = 0; t < 260; t++) { const z = snap(rng.range(a, b)), p = { x: snap(rng.range(XL(z) + 5, XR(z) - 5)), z }; if (napOk(p)) { S.naps.push({ k: S.naps.length + 1, ...p }); L.cells[I(p.x, p.z)] = 0; reserve(p.x, p.z, 2.6); break; } }
  for (let t = 0; t < 900 && S.naps.length < 5; t++) { const z = snap(rng.range(28, 140)), p = { x: snap(rng.range(XL(z) + 5, XR(z) - 5)), z }; if (napOk(p)) { S.naps.push({ k: S.naps.length + 1, ...p }); L.cells[I(p.x, p.z)] = 0; reserve(p.x, p.z, 2.6); } }
  // ---- the bare almond trees, along the walls and the path ----
  for (let a = 0, want = rng.int(18, 24); a < 1400 && S.almonds.length < want; a++) {
    const z = snap(rng.range(26, 142)), p = { x: snap(rng.range(XL(z) + 3, XR(z) - 3)), z }, i = I(p.x, p.z);
    if (!openAt(p.x, p.z) || res[i] || T[i] || nearRoad(p.x, p.z, 3) || !far(p, S.almonds, 7) || !far(p, S.naps, 5) || hyp(p, CP) < CP.r + 3 || hyp(p, AR) < AR.r + 5) continue;
    S.almonds.push({ x: p.x, z: p.z, s: f2(rng.range(0.85, 1.2)) }); L.cells[i] = 0; res[i] = 1;
  }
  // ---- the packs: the band asleep in each field, the rest down the valley ----
  for (const f of S.fields) { const g = f.trees[0], p = { x: snap((f.x + g.x) / 2 + 1.5), z: snap((f.z + g.z) / 2 + 1) }; L.packs.push({ x: p.x, z: p.z, n: rng.int(5, 6), tag: 'almondsBand', elite: null, area: 'field' + f.k, field: f.k }); }
  const packOk = (p) => openAt(p.x, p.z) && !res[I(p.x, p.z)] && L.packs.every((q) => hyp(q, p) >= 12) && far(p, S.fields, 19) && far(p, S.naps, 6) && hyp(p, CP) > CP.r + 10 && hyp(p, AR) > AR.r + 5 && circleCells(L, p.x, p.z, 1.6).every(([cx, cz]) => L.cells[cz * w + cx]);
  for (let a = 0, n = 0, want = rng.int(12, 14); a < 1800 && n < want; a++) {
    const z = snap(rng.range(30, 140)), p = { x: snap(rng.range(XL(z) + 4, XR(z) - 4)), z }; if (!packOk(p)) continue;
    const tag = n % 4 === 2 ? 'almondsBirds' : 'almonds';
    L.packs.push({ x: p.x, z: p.z, n: tag === 'almondsBirds' ? rng.int(4, 5) : rng.int(5, 6), tag, elite: rng.chance(0.15) ? 'champion' : null, area: 'almonds' }); n++;
  }
  const keep = [L.start, ...L.exits, S.waypoint, CP, S.upPath, ...S.naps, ...S.almonds, S.npcs.morfo].filter((p) => p && p.x != null);
  dress12(L, res, blk, keep, (x, z) => S.fields.some((f) => Math.hypot(f.x - x, f.z - z) < f.r + 1.5) || Math.hypot(x - AR.x, z - AR.z) < AR.r + 2, false);
  settle7(L); L.refuges = [];
  const why = almondsFaults(L); if (why.length && !last) { reject(why); return null; }
  return L;
}
export function almondsFaults(L) {
  const out = [], S = L.spots, { w } = L, I = (x, z) => Math.floor(z) * w + Math.floor(x), all = flood11(L, I(L.start.x, L.start.z));
  if (S.fields.length !== 3) out.push('fields ' + S.fields.length);
  if (S.naps.length !== 5) out.push('naps ' + S.naps.length);
  if (S.almonds.length < 14) out.push('almonds ' + S.almonds.length);
  if (L.walls.length < 6) out.push('walls ' + L.walls.length);
  if (L.packs.length < 13 || L.packs.length > 18) out.push('packs ' + L.packs.length);
  const spots = [['exit', ...L.exits], ['waypoint', S.waypoint], ['morfo', S.npcs.morfo], ...S.npcs.band.map((p) => ['band', p]), ...S.naps.map((p) => ['nap', p]), ...L.packs.map((p) => ['pack', p]), ['drum', S.drum], ['mirror', S.mirror], ['upPath', S.upPath], ...S.fields.flatMap((f) => [['old', f], ...f.trees.map((t) => ['tree', t])])];
  for (const [nm, p] of spots) if (!p || !reached11(L, all, p, 2)) { out.push('unreached ' + nm); break; }
  if (!reached11(L, all, S.arena, 3)) out.push('unreached arena');
  const A = S.arena, gapN = (x, z) => z < A.z && Math.abs(x + 0.5 - A.x) < 2.6 && Math.hypot(x + 0.5 - A.x, z + 0.5 - A.z) > A.r - 1.5, gapS = (x, z) => z > A.z && Math.abs(x + 0.5 - A.x) < 2.6 && Math.hypot(x + 0.5 - A.x, z + 0.5 - A.z) > A.r - 1.5;
  if (reached11(L, flood11(L, I(L.start.x, L.start.z), gapN), A, 2)) out.push('rimLeaks');
  if (reached11(L, flood11(L, I(L.start.x, L.start.z), gapS), S.upPath, 2)) out.push('upLeaks');
  if (S.fields.some((f) => L.road.some((q) => hyp(q, f) < f.r + 2))) out.push('fieldOnRoad');
  if (L.packs.some((p) => hyp(p, S.camp) < S.camp.r + 7)) out.push('packInCamp');
  return out;
}

// ======================= zone 2: Winterfold =======================
export function genWinterfold(seed) {
  let L = null, k = 0;
  while (!L && k < TRIES) { L = tryWinterfold(seed + k * 7919, k === TRIES - 1); k++; }
  L.tries = k;
  return L;
}
function tryWinterfold(seed, last) {
  const w = 112, h = 168, AR0 = 141.5, F = frame('winterfold', seed, w, h, AR0 - 3), { rng, L, S, K, bed, blk, res, own, T, I, XL, XR, CP, blockC, reserve, paintAt } = F;
  Object.assign(S, EMPTY(), { folds: [], foldWall: [], firs: [], flock: [], naps: [], yardTrees: [], rimWall: [] });
  const AR = { x: snap(54 + rng.range(-4, 4)), z: AR0, r: 15 };
  // ---- the shepherds' fire (the camp): Argyris and Morfo, the waypoint, the way back ----
  S.camp = CP; S.waypoint = { x: CP.x + 4.4, z: CP.z - 1.4 }; S.back = { x: CP.x, z: CP.z - 6.5 };
  S.fire = { x: CP.x - 1.5, z: CP.z + 1.5 }; blockC(S.fire.x, S.fire.z, 0.5);
  S.npcs = { argyris: { x: S.fire.x - 1.7, z: S.fire.z + 1.0, rot: 2.1 }, morfo2: { x: S.fire.x - 1.9, z: S.fire.z - 0.7, rot: 1.2 } };
  reserve(CP.x, CP.z, CP.r); paintAt(CP.x, CP.z, 5, 0.85);
  L.start = { x: CP.x, z: CP.z - 3 };
  L.exits.push({ x: S.back.x, z: S.back.z, to: 'almonds', label: 'exit.almondsBack' });
  L.lights.push({ x: S.fire.x, y: 1.0, z: S.fire.z, color: 0xff8a40, intensity: 20, range: 11, flicker: 0.35 }); L.props.push({ t: 'fx', fx: 'fire', x: S.fire.x, y: 0.22, z: S.fire.z, s: 1.1 });
  // ---- Winter's Yard: one gap (north); his seat against the south rim; the two almond trees, east and west ----
  yard(F, AR, false);
  S.seat = { x: AR.x, z: AR.z + AR.r - 2.6, rot: Math.PI }; blockC(S.seat.x, S.seat.z, 1.1);
  for (const [k, sd] of [[1, 1], [2, -1]]) { const p = at(AR, sd * (Math.PI / 2 + 0.12), 11.5), t = { k, x: snap(p.x), z: snap(p.z) }; S.yardTrees.push(t); blockC(t.x, t.z, 0.5); }
  // ---- the path ----
  const first = rng.chance(0.5) ? 1 : -1, bends = [{ x: CP.x, z: CP.z + 5 }];
  for (let k = 1; k <= 4; k++) bends.push({ x: snap(55 + (k % 2 ? first : -first) * rng.range(9, 15)), z: 20 + k * 23 });
  bends.push({ x: AR.x, z: AR.z - AR.r - 1.5 });
  const { road, roadX, nearRoad } = lay(F, bends);
  const open = (x, z, r) => circleCells(L, x, z, r).every(([cx, cz]) => K[cz * w + cx] === LAND && !blk[cz * w + cx] && !res[cz * w + cx]);
  const fir = (p, s) => { const q = { k: S.firs.length + 1, x: p.x, z: p.z, s: f2(s) }; S.firs.push(q); blockC(q.x, q.z, 0.5); reserve(q.x, q.z, 1.8); };
  // ---- the three folds: round pens of dry stone, the gap toward the path, two laden firs beside it ----
  const foldAt = (zc) => {
    for (let a = 0; a < 220; a++) {
      const z = snap(zc + rng.range(-6, 6)), rx = roadX(z), side = rx > 55 ? -1 : 1, x = snap(side < 0 ? rng.range(XL(z) + 10, rx - 14) : rng.range(rx + 14, XR(z) - 10)), p = { x, z };
      if (nearRoad(x, z, 13) || hyp(p, CP) < 24 || hyp(p, AR) < AR.r + 13 || S.folds.some((q) => hyp(q, p) < 24) || !open(x, z, 11)) continue;
      return p;
    }
    return null;
  };
  for (const [k, zc] of [[1, 44], [2, 76], [3, 107]]) {
    const p = foldAt(zc); if (!p) { if (!last) { reject(['fold']); return null; } continue; }
    const gap = Math.atan2(roadX(p.z) - p.x, rng.range(-3, 3)), hp = at(p, gap + Math.PI + rng.range(-0.25, 0.25), 3.9), f = { k, x: p.x, z: p.z, r: 6, gap: f2(gap), herald: { x: snap(hp.x), z: snap(hp.z) } };
    for (const [x, z] of circleCells(L, p.x, p.z, 7.5)) { const dx = x + 0.5 - p.x, dz = z + 0.5 - p.z, d = Math.hypot(dx, dz); res[z * w + x] = 1; if (d < 6.3) continue; const g = Math.atan2(dx, dz) - gap, da = Math.abs(Math.atan2(Math.sin(g), Math.cos(g))); if (da * d < 1.9) continue; blk[z * w + x] = 1; S.foldWall.push({ x: x + 0.5, z: z + 0.5, k }); }
    blockC(f.herald.x, f.herald.z, 0.5);
    for (const sd of [-1, 1]) { const q = at(p, gap + sd * 0.46, 10.2); if (K[I(q.x, q.z)] === LAND && !blk[I(q.x, q.z)] && !nearRoad(q.x, q.z, 2.4)) fir({ x: snap(q.x), z: snap(q.z) }, rng.range(0.95, 1.2)); }
    { const n = 12, o = at(p, gap, 7), rx = roadX(p.z); for (let j = 0; j <= n; j++) paintAt(o.x + ((rx - o.x) * j) / n, o.z + ((p.z - o.z) * j) / n, 1.2, 0.75); }
    S.folds.push(f);
  }
  // ---- the laden firs along the path, a step off it, and two inside the Yard ----
  for (let a = 0, i = 12; i < road.length - 8 && a < 60; a++, i += rng.int(11, 17)) {
    const p = road[Math.min(i, road.length - 1)], sd = a % 2 ? 1 : -1, q = { x: snap(p.x + sd * rng.range(3.4, 4.6)), z: snap(p.z + rng.range(-1.5, 1.5)) };
    if (hyp(q, CP) < CP.r + 3 || hyp(q, AR) < AR.r + 4 || S.firs.some((f) => hyp(f, q) < 6) || nearRoad(q.x, q.z, 2.6) || !open(q.x, q.z, 1.2)) continue;
    fir(q, rng.range(0.9, 1.25));
  }
  for (const sd of [-1, 1]) { const q = at(AR, sd * 0.72, 11.6); S.firs.push({ k: S.firs.length + 1, x: snap(q.x), z: snap(q.z), s: 1.15, yard: true }); blockC(snap(q.x), snap(q.z), 0.5); }
  finish7(L, K, bed, blk, own, (vx, vz) => 3.0 + 3.6 * fbm(vx * 0.05, vz * 0.05, seed + 41));
  const openAt = (x, z) => !!L.cells[I(x, z)], far = (p, pts, r) => pts.every((q) => hyp(q, p) >= r);
  // ---- four of the Nine Sleepyheads ----
  const napOk = (p) => openAt(p.x, p.z) && !res[I(p.x, p.z)] && !T[I(p.x, p.z)] && !nearRoad(p.x, p.z, 5) && far(p, S.naps, 14) && far(p, S.folds, 15) && far(p, S.firs, 5) && hyp(p, CP) > CP.r + 9 && hyp(p, AR) > AR.r + 7 && circleCells(L, p.x, p.z, 1.6).every(([cx, cz]) => L.cells[cz * w + cx]);
  for (const [a, b] of [[26, 52], [52, 78], [78, 100], [100, 124]]) for (let t = 0; t < 320; t++) { const z = snap(rng.range(a, b)), p = { x: snap(rng.range(XL(z) + 5, XR(z) - 5)), z }; if (napOk(p)) { S.naps.push({ k: S.naps.length + 6, ...p }); L.cells[I(p.x, p.z)] = 0; reserve(p.x, p.z, 2.6); break; } }
  for (let t = 0; t < 900 && S.naps.length < 4; t++) { const z = snap(rng.range(26, 124)), p = { x: snap(rng.range(XL(z) + 5, XR(z) - 5)), z }; if (napOk(p)) { S.naps.push({ k: S.naps.length + 6, ...p }); L.cells[I(p.x, p.z)] = 0; reserve(p.x, p.z, 2.6); } }
  // ---- the sleeping flock: a few in each fold, the rest in twos and threes over the snow (scenery: she walks among them) ----
  const sheep = (x, z) => S.flock.push({ x: f2(x), z: f2(z), s: f2(rng.range(0.85, 1.15)), rot: f2(rng.range(0, 6.28)) });
  for (const f of S.folds) for (let i = 0; i < 5; i++) { const q = at(f, f.gap + Math.PI + rng.range(-2.2, 2.2), rng.range(1.6, 5)); if (hyp(q, f.herald) > 1.7) sheep(q.x, q.z); }
  for (let a = 0, want = S.flock.length + 24; a < 900 && S.flock.length < want; a++) {
    const z = rng.range(28, 124), c = { x: rng.range(XL(z) + 5, XR(z) - 5), z }; if (!openAt(c.x, c.z) || res[I(c.x, c.z)] || nearRoad(c.x, c.z, 3.4) || !far(c, S.naps, 4) || hyp(c, CP) < CP.r + 2 || hyp(c, AR) < AR.r + 4) continue;
    for (let i = 0, n = rng.int(1, 3); i < n; i++) { const q = at(c, rng.range(0, 6.28), i ? rng.range(1.1, 1.9) : 0); if (openAt(q.x, q.z)) sheep(q.x, q.z); }
  }
  // ---- the packs ----
  const packOk = (p) => openAt(p.x, p.z) && !res[I(p.x, p.z)] && L.packs.every((q) => hyp(q, p) >= 12) && far(p, S.folds, 11) && far(p, S.naps, 6) && hyp(p, CP) > CP.r + 10 && hyp(p, AR) > AR.r + 5 && circleCells(L, p.x, p.z, 1.6).every(([cx, cz]) => L.cells[cz * w + cx]);
  // (one before each fold's gap, where the two firs stand over it)
  for (const f of S.folds) { const q = at(f, f.gap, 11.5), p = { x: snap(q.x), z: snap(q.z) }; if (openAt(p.x, p.z)) L.packs.push({ x: p.x, z: p.z, n: rng.int(5, 6), tag: 'winterfold', elite: rng.chance(0.25) ? 'champion' : null, area: 'fold' + f.k, fold: f.k }); }
  for (let a = 0, n = 0, want = rng.int(9, 11); a < 1800 && n < want; a++) {
    const z = snap(rng.range(30, 124)), p = { x: snap(rng.range(XL(z) + 4, XR(z) - 4)), z }; if (!packOk(p)) continue;
    const tag = n % 5 === 1 ? 'winterfoldWolves' : n % 5 === 3 ? 'winterfoldMoths' : 'winterfold';
    L.packs.push({ x: p.x, z: p.z, n: tag === 'winterfoldMoths' ? rng.int(4, 5) : rng.int(5, 6), tag, elite: rng.chance(0.15) ? 'champion' : null, area: 'winterfold' }); n++;
  }
  const keep = [L.start, ...L.exits, S.waypoint, CP, ...S.naps, ...S.firs, S.npcs.argyris].filter((p) => p && p.x != null);
  dress12(L, res, blk, keep, (x, z) => S.folds.some((f) => Math.hypot(f.x - x, f.z - z) < 8.5) || S.flock.some((q) => Math.hypot(q.x - x, q.z - z) < 1.4) || Math.hypot(x - AR.x, z - AR.z) < AR.r + 2, true);
  settle7(L); L.refuges = [];
  const why = winterfoldFaults(L); if (why.length && !last) { reject(why); return null; }
  return L;
}
export function winterfoldFaults(L) {
  const out = [], S = L.spots, { w } = L, I = (x, z) => Math.floor(z) * w + Math.floor(x), all = flood11(L, I(L.start.x, L.start.z));
  if (S.folds.length !== 3) out.push('folds ' + S.folds.length);
  if (S.naps.length !== 4) out.push('naps ' + S.naps.length);
  if (S.firs.length < 11 || S.firs.length > 22) out.push('firs ' + S.firs.length);
  if (S.flock.length < 26) out.push('flock ' + S.flock.length);
  if (S.yardTrees.length !== 2 || !S.seat) out.push('yard');
  if (L.packs.length < 10 || L.packs.length > 15) out.push('packs ' + L.packs.length);
  const spots = [['exit', ...L.exits], ['waypoint', S.waypoint], ['argyris', S.npcs.argyris], ['morfo', S.npcs.morfo2], ...S.naps.map((p) => ['nap', p]), ...L.packs.map((p) => ['pack', p]), ...S.folds.map((f) => ['herald', f.herald]), ...S.firs.map((p) => ['fir', p]), ...S.yardTrees.map((p) => ['yardTree', p])];
  for (const [nm, p] of spots) if (!p || !reached11(L, all, p, 2)) { out.push('unreached ' + nm); break; }
  if (!reached11(L, all, S.arena, 3)) out.push('unreached arena');
  // (each fold through its gap only; the Yard through its north gap only)
  for (const f of S.folds) { const shut = (x, z) => { const dx = x + 0.5 - f.x, dz = z + 0.5 - f.z, d = Math.hypot(dx, dz), g = Math.atan2(dx, dz) - f.gap, da = Math.abs(Math.atan2(Math.sin(g), Math.cos(g))); return d > 5.4 && d < 8.4 && da * d < 2.6; }; if (reached11(L, flood11(L, I(L.start.x, L.start.z), shut), f, 2)) { out.push('foldLeaks'); break; } }
  const A = S.arena, gapN = (x, z) => z < A.z && Math.abs(x + 0.5 - A.x) < 2.6 && Math.hypot(x + 0.5 - A.x, z + 0.5 - A.z) > A.r - 1.5;
  if (reached11(L, flood11(L, I(L.start.x, L.start.z), gapN), A, 2)) out.push('rimLeaks');
  if (S.folds.some((f) => L.road.some((q) => hyp(q, f) < f.r + 4))) out.push('foldOnRoad');
  if (L.packs.some((p) => hyp(p, S.camp) < S.camp.r + 7)) out.push('packInCamp');
  return out;
}
