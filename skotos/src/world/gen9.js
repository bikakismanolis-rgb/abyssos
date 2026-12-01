// Act IX's layouts as plain data (docs/act9-design.md, docs/act9-contract.md §3-4). Night, on gen7's frame (the same
// fields a gen7 layout carries, so build.js's ground, the heights and the props read it as they read the Tindergrass).
//   genFolds(seed)    112 x 184, NORTH at the top: the hero comes down the Shepherds' Path from Whitecliff. The Shepherds'
//       Camp (Halda, the waypoint), the path winding down the middle, twelve huts (three great ones with a yard, a rooster
//       on the ridge and three holes round them; nine small ones with a cock's post and one hole), empty sheepfolds, holes
//       in the snow, sacks of seed, the Great Fold at the south end (boss 1) and the Great Hole beside it (the way down).
//   L.spots   camp, waypoint, npcs.halda, huts [{ k: 1-12, x, z, rot, great: 1-3 | 0, hearth, door, rooster, holes }],
//             folds [{ x, z, r, rot }], sacks [{ k, x, z, yard }], holes [{ x, z, hut }], arena { x, z, r },
//             roosters [{ k: 1-3, x, z }] (the Great Fold's), arenaHoles [{ x, z }], torches [{ x, z }], greatHole { x, z },
//             foldWall [{ x, z }] (the Great Fold's wall cells, blocked, for build9)
//   genBurrows(seed)  96 x 176, NORTH at the top: the καλικάντζαροι's home under the Folds. The Hole's Foot (the waypoint,
//       the way up), three caves one after the other, each with a crack of gold light near its middle and a coil of the
//       serpent's body across the passage out of it (world9 shuts its cells while the crack is open), then the Great
//       Crack's cave (boss 2).
//   L.caves   [{ k: 1-3, x0, z0, x1, z1 (bounds), crack: { k, x, z, len, dir } }]
//   L.spots   camp, waypoint, cracks [{ k, x, z, len, dir }], coils [{ k, x, z, dir, cells: [[x, z]] }], arena,
//             greatCrack { x, z, len, dir }, sideCracks [{ k: 1-3, x, z }], sacks, beds [{ x, z, rot }], heaps [{ x, z }]
import { RNG, fbm } from '../core/util.js';
import { base } from './gen.js';
import { circleCells, snap, BED_DRY } from './genlib.js';
import { makeDraw } from './gen5.js';
import { daylight7, finish7, settle7 } from './gen7.js';

const ROCK = 0, LAND = 1;
const hyp = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const clampI = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- zone 1: the Winter Folds ----------
export function genFolds(seed) {
  const rng = RNG(seed), w = 112, h = 184, N = w * h;
  const L = daylight7(base(w, h), 'folds', seed), S = L.spots;
  Object.assign(S, { hearths: [], lookouts: [], chests: [], sheaves: [], huts: [], slabs: [], vaults: [], npcs: {}, folds: [], sacks: [], holes: [], pines: [], roosters: [], arenaHoles: [], torches: [], foldWall: [] });
  L.fields = []; L.walls = []; L.own.level = 0;
  const K = new Uint8Array(N), bed = new Float32Array(N).fill(BED_DRY), blk = new Uint8Array(N), res = new Uint8Array(N), own = new Uint8Array(N), T = L.trail;
  const { blockC, blockR, reserve, paintAt } = makeDraw(L, K, blk, res, rng);
  const I = (x, z) => Math.floor(z) * w + Math.floor(x);
  // the valley's floor between two wandering rims, a little wider where the great huts stand
  const XL = (z) => Math.floor(9.5 + 4 * fbm(z * 0.05, 0.5, seed + 3)), XR = (z) => Math.floor(102.5 - 4 * fbm(z * 0.05, 9.5, seed + 4));
  const CP = { x: snap(56 + rng.range(-5, 5)), z: 17.5, r: 8 };
  const AR = { x: snap(56 + rng.range(-4, 4)), z: 156.5, r: 15 };
  for (let z = 8; z <= AR.z - 3; z++) for (let x = XL(z); x <= XR(z); x++) K[z * w + x] = LAND;
  // the path's bends: down the valley in six legs, swinging from side to side
  const bends = [{ x: CP.x, z: CP.z + 4 }];
  for (let k = 1; k <= 5; k++) bends.push({ x: snap(56 + (k % 2 ? 1 : -1) * rng.range(4, 11)), z: 18 + k * 22 });
  bends.push({ x: AR.x, z: AR.z - AR.r - 1.5 });
  const road = [];
  for (let k = 1; k < bends.length; k++) { const a = bends[k - 1], b = bends[k], n = Math.ceil(hyp(a, b)); for (let j = k === 1 ? 0 : 1; j <= n; j++) road.push({ x: a.x + ((b.x - a.x) * j) / n, z: a.z + ((b.z - a.z) * j) / n }); }
  const roadX = (z) => { let best = road[0]; for (const p of road) if (Math.abs(p.z - z) < Math.abs(best.z - z)) best = p; return best.x; };
  const nearRoad = (x, z, r) => road.some((p) => Math.hypot(p.x - x, p.z - z) < r);
  for (const p of road) { for (const [x, z] of circleCells(L, p.x, p.z, 1.5)) T[z * w + x] = 1; paintAt(p.x, p.z, 2.0, 1); }
  L.road = road;
  // ---- the camp ----
  for (const [x, z] of circleCells(L, CP.x, CP.z, CP.r)) K[z * w + x] = LAND;
  S.camp = CP; S.waypoint = { x: CP.x + 4, z: CP.z - 1 };
  S.npcs.halda = { x: CP.x - 2.5, z: CP.z - 0.5, rot: 1.9 }; S.npcs.fire = { x: CP.x - 4, z: CP.z + 1.5 };
  blockC(S.npcs.fire.x, S.npcs.fire.z, 0.45); reserve(CP.x, CP.z, CP.r); paintAt(CP.x, CP.z, 6, 0.8);
  L.props.push({ t: 'firepit', x: S.npcs.fire.x, z: S.npcs.fire.z, r: 0, s: 1 });
  L.start = { x: CP.x, z: CP.z - 2 };
  L.exits.push({ x: CP.x, z: CP.z - 6, to: 'town', label: 'exit.town' });
  // ---- the Great Fold (a ring of wall with two gaps, north to the path and south to the Great Hole) ----
  // (outside its wall the valley's floor reaches it from the north only: south of its middle the hill closes in on the
  // wall, so its south gap leads to the Great Hole and nowhere else)
  for (const [x, z] of circleCells(L, AR.x, AR.z, AR.r + 3)) if (z + 0.5 < AR.z || Math.hypot(x + 0.5 - AR.x, z + 0.5 - AR.z) < AR.r + 1.7) K[z * w + x] = LAND;
  for (const [x, z] of circleCells(L, AR.x, AR.z, AR.r)) res[z * w + x] = 1;
  for (const [x, z] of circleCells(L, AR.x, AR.z, AR.r + 1.6)) {
    const dx = x + 0.5 - AR.x, dz = z + 0.5 - AR.z, d = Math.hypot(dx, dz);
    if (d < AR.r + 0.4) continue;
    if (Math.abs(dx) < 2.6) continue;                                   // the two gaps, north and south
    blk[z * w + x] = 1; S.foldWall.push({ x: x + 0.5, z: z + 0.5 });
  }
  paintAt(AR.x, AR.z, 4, 0.7);
  S.arena = AR; L.boss = { x: AR.x, z: AR.z, r: AR.r };
  for (let k = 0; k < 3; k++) { const a = Math.PI / 2 + (k * 2 * Math.PI) / 3 + 0.35; S.roosters.push({ k: k + 1, x: AR.x + Math.sin(a) * (AR.r + 0.9), z: AR.z + Math.cos(a) * (AR.r + 0.9), a }); }
  for (const a of [Math.PI * 0.62, Math.PI * 1.38]) { const p = { x: snap(AR.x + Math.sin(a) * (AR.r - 2.5)), z: snap(AR.z + Math.cos(a) * (AR.r - 2.5)) }; S.arenaHoles.push(p); S.holes.push({ ...p, hut: 0 }); }
  for (const sx of [-1, 1]) S.torches.push({ x: AR.x + sx * 3.2, z: AR.z - AR.r - 0.9 });
  for (const t of S.torches) blockC(t.x, t.z, 0.3);
  S.greatHole = { x: AR.x, z: AR.z + AR.r + 4.5 };
  for (let z = Math.floor(AR.z + AR.r - 1); z <= Math.floor(S.greatHole.z); z++) for (let x = Math.floor(AR.x - 2.5); x <= Math.floor(AR.x + 2.5); x++) { K[z * w + x] = LAND; res[z * w + x] = 1; }
  for (const [x, z] of circleCells(L, S.greatHole.x, S.greatHole.z, 2.8)) { K[z * w + x] = LAND; res[z * w + x] = 1; }
  // ---- the huts: three great ones (one in each third, sides alternating), nine small along the valley's sides ----
  const first = rng.chance(0.5) ? -1 : 1, huts = [];
  const hutAt = (zc, side, great) => {
    for (let a = 0; a < 80; a++) {
      const z = snap(zc + rng.range(-5, 5)), rx = roadX(z), x0 = XL(z), x1 = XR(z);
      const x = snap(side < 0 ? rng.range(x0 + 7, Math.max(x0 + 8, rx - (great ? 16 : 10))) : rng.range(Math.min(x1 - 8, rx + (great ? 16 : 10)), x1 - 7));
      const p = { x, z };
      if (nearRoad(x, z, great ? 13 : 8) || huts.some((q) => hyp(q, p) < (great || q.great ? 20 : 13)) || hyp(p, CP) < 18 || hyp(p, AR) < AR.r + 12) continue;
      return p;
    }
    return null;
  };
  [48, 88, 122].forEach((zc, k) => { const p = hutAt(zc, k % 2 ? -first : first, true); if (p) huts.push({ ...p, great: k + 1 }); });
  for (let a = 0, n = 0; a < 300 && n < 9; a++) {
    const zc = rng.range(34, 140), p = hutAt(zc, rng.chance(0.5) ? -1 : 1, false);
    if (p) { huts.push({ ...p, great: 0 }); n++; }
  }
  huts.sort((a, b) => (b.great ? 1 : 0) - (a.great ? 1 : 0) || a.great - b.great || a.z - b.z);
  huts.forEach((p, i) => {
    // the hut faces the path (its door on local +z, toward the yard); the hearth in the yard before the door
    const rot = Math.atan2(roadX(p.z) - p.x, 0.0001 + (p.great ? 0 : rng.range(-3, 3))), dx = Math.sin(rot), dz = Math.cos(rot);
    const hut = { k: i + 1, x: p.x, z: p.z, rot, great: p.great, holes: [] };
    for (const [x, z] of circleCells(L, p.x, p.z, p.great ? 8 : 5)) K[z * w + x] = LAND;
    blockR(p.x, p.z, 1.7, 1.45, rot);
    hut.door = { x: p.x + dx * 1.9, z: p.z + dz * 1.9 };
    hut.hearth = { x: snap(p.x + dx * 4.2) , z: snap(p.z + dz * 4.2) };
    blockC(hut.hearth.x, hut.hearth.z, 0.55);
    reserve(p.x + dx * 3.5, p.z + dz * 3.5, p.great ? 7 : 3.5); reserve(p.x, p.z, 2.6);
    paintAt(hut.hearth.x, hut.hearth.z, p.great ? 5 : 3, 0.85); paintAt(hut.door.x, hut.door.z, 1.6, 0.9);
    // the path to the hut's yard: a trodden way from the hearth to the road
    { const rx = roadX(hut.hearth.z), n = Math.ceil(Math.abs(rx - hut.hearth.x)); for (let j = 0; j <= n; j++) { const x = hut.hearth.x + ((rx - hut.hearth.x) * j) / n; paintAt(x, hut.hearth.z, 1.2, 0.6); } }
    // the rooster: on the great hut's ridge; a small hut's cock on a post beside its hearth
    if (p.great) hut.rooster = { x: p.x, z: p.z, ridge: true };
    else { hut.rooster = { x: snap(hut.hearth.x + dz * 1.6), z: snap(hut.hearth.z - dx * 1.6) }; blockC(hut.rooster.x, hut.rooster.z, 0.3); }
    S.huts.push(hut); S.hearths.push({ k: hut.k, x: hut.hearth.x, z: hut.hearth.z, great: p.great });
  });
  // ---- the empty sheepfolds (rings of dry stone on their blocked cores) and the Great Fold's neighbours ----
  for (let a = 0; a < 400 && S.folds.length < 7; a++) {
    const z = snap(rng.range(30, 140)), x = snap(rng.range(XL(z) + 6, XR(z) - 6)), p = { x, z };
    if (nearRoad(x, z, 7) || S.huts.some((q) => hyp(q, p) < (q.great ? 12 : 8)) || S.folds.some((q) => hyp(q, p) < 14) || hyp(p, CP) < 14 || hyp(p, AR) < AR.r + 8) continue;
    const i = I(x, z); if (res[i] || blk[i]) continue;
    const r = rng.range(2.4, 3.0); blockC(x, z, r - 0.4); reserve(x, z, r + 1.2);
    S.folds.push({ x, z, r, rot: rng.range(0, 6.28) });
  }
  finish7(L, K, bed, blk, own, (vx, vz) => 3.5 + 4.5 * fbm(vx * 0.05, vz * 0.05, seed + 41));
  const openAt = (x, z) => !!L.cells[I(x, z)];
  // ---- the holes: three round each great hut, one by each small one, and some in the open snow ----
  const holeFree = (p, gap = 4) => openAt(p.x, p.z) && !res[I(p.x, p.z)] && !T[I(p.x, p.z)] && S.holes.every((q) => hyp(q, p) > gap) && S.huts.every((q) => hyp(q, p) > 4.5);
  for (const hut of S.huts) {
    const want = hut.great ? 3 : 1, d0 = hut.great ? 11 : 8, d1 = hut.great ? 15 : 12;
    for (let a = 0, got = 0; a < 120 && got < want; a++) {
      const ang = rng.range(0, 6.28), d = rng.range(d0, d1), p = { x: snap(hut.hearth.x + Math.sin(ang) * d), z: snap(hut.hearth.z + Math.cos(ang) * d) };
      if (!holeFree(p, hut.great ? 6 : 4) || nearRoad(p.x, p.z, 3)) continue;
      // (it must lead somewhere: the hearth reachable from it)
      if (!L.cells[I(p.x, p.z)]) continue;
      const hole = { x: p.x, z: p.z, hut: hut.k }; S.holes.push(hole); hut.holes.push(hole); got++;
    }
  }
  for (let a = 0, got = 0; a < 300 && got < 8; a++) { const z = snap(rng.range(28, 140)), p = { x: snap(rng.range(XL(z) + 4, XR(z) - 4)), z }; if (holeFree(p, 9) && !nearRoad(p.x, p.z, 4)) { S.holes.push({ ...p, hut: 0 }); got++; } }
  // ---- the sacks of seed: three in each great yard, two in the Great Fold, one by most small huts, a few on the path ----
  const sackFree = (p) => openAt(p.x, p.z) && !blk[I(p.x, p.z)] && !T[I(p.x, p.z)] && S.sacks.every((q) => hyp(q, p) > 2.5) && S.holes.every((q) => hyp(q, p) > 2) && S.hearths.every((q) => hyp(q, p) > 2.2) && S.huts.every((q) => hyp(q, p) > 2.4);
  const sack = (p, yard) => { const q = { k: S.sacks.length + 1, x: p.x, z: p.z, yard }; S.sacks.push(q); L.cells[I(p.x, p.z)] = 0; return q; };
  for (const hut of S.huts) {
    const want = hut.great ? 3 : (rng.chance(0.7) ? 1 : 0);
    for (let a = 0, got = 0; a < 80 && got < want; a++) {
      const ang = rng.range(0, 6.28), d = rng.range(hut.great ? 3.5 : 2.5, hut.great ? 6.5 : 4), p = { x: snap(hut.hearth.x + Math.sin(ang) * d), z: snap(hut.hearth.z + Math.cos(ang) * d) };
      if (sackFree(p)) { sack(p, hut.k); got++; }
    }
  }
  for (const a of [Math.PI * 0.2, Math.PI * 1.8]) { const p = { x: snap(AR.x + Math.sin(a) * 9), z: snap(AR.z + Math.cos(a) * 9) }; if (sackFree(p)) sack(p, -1); }
  for (let a = 0, got = 0; a < 200 && got < 3; a++) { const k = rng.int(10, road.length - 10), q = road[k], p = { x: snap(q.x + rng.pick([-2.5, 2.5])), z: snap(q.z) }; if (sackFree(p) && hyp(p, CP) > 12 && hyp(p, AR) > AR.r + 3) { sack(p, 0); got++; } }
  // ---- what lies about: pines in groups on the rims, rocks at the cliffs' feet, stones ----
  dress9(L, rng, res, blk);
  // ---- the packs: one or two between each pair of huts, never in a yard (none within 9 m of a hearth) ----
  for (let a = 0, n = 0; a < 900 && n < 16; a++) {
    const z = snap(rng.range(30, 142)), x = snap(rng.range(XL(z) + 4, XR(z) - 4)), p = { x, z };
    if (!openAt(x, z) || res[I(x, z)] || L.packs.some((q) => hyp(q, p) < 12) || S.hearths.some((q) => hyp(q, p) < 9) || hyp(p, CP) < 16) continue;
    const tag = n % 5 === 2 ? 'foldsWolves' : n % 5 === 4 ? 'foldsBig' : 'folds';
    L.packs.push({ x, z, n: tag === 'foldsWolves' ? rng.int(3, 4) : rng.int(4, 6), tag, elite: rng.chance(0.15) ? 'champion' : null, area: 'folds' }); n++;
  }
  settle7(L);
  L.refuges = [];
  return L;
}
// pines on the valley's rims in twos and threes, rocks along the cliffs' feet, a few stones: never on the path, a spot or a yard
function dress9(L, rng0, res, blk) {
  const { w, h } = L, rng = RNG((L.seed ^ 0x9d17) >>> 0), S = L.spots, T = L.trail;
  const keep = [L.start, ...L.exits, S.waypoint, S.camp, S.greatHole, ...S.huts, ...S.hearths, ...S.sacks, ...S.holes, ...L.packs].filter((p) => p && p.x != null);
  const clear = (x, z, r) => keep.every((p) => Math.hypot(p.x - x, p.z - z) > r);
  const A = S.arena;
  for (let z = 8; z < h - 8; z++) for (let x = 6; x < w - 6; x++) {
    const i = z * w + x, q = rng.next(); if (!L.cells[i] || res[i] || T[i] || blk[i]) continue;
    let edge = false; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!L.cells[(z + dz) * w + x + dx]) edge = true;
    const px = x + rng.range(0.15, 0.85), pz = z + rng.range(0.15, 0.85);
    if (!clear(px, pz, 2.2) || (A && Math.hypot(px - A.x, pz - A.z) < A.r + 2)) continue;
    if (edge && q < 0.09) L.props.push({ t: 'rock', x: px, z: pz, r: rng.range(0, 6.28), s: 0.6 + rng.next() * 0.9 });
    else if (q < 0.012) L.props.push({ t: 'stone', x: px, z: pz, r: rng.range(0, 6.28), s: 0.3 + rng.next() * 0.5 });
  }
  for (let g = 0, n = 0; g < 500 && n < 18; g++) {
    const gz = rng.range(24, 150), side = rng.chance(0.5), cx = Math.floor(gz) * w;
    let gx = -1; if (side) { for (let x = 8; x < w / 2; x++) if (L.cells[cx + x]) { gx = x + rng.range(1.5, 4); break; } } else { for (let x = w - 8; x > w / 2; x--) if (L.cells[cx + x]) { gx = x - rng.range(1.5, 4); break; } }
    if (gx < 0 || !clear(gx, gz, 6) || S.pines.some((p) => Math.hypot(p.x - gx, p.z - gz) < 10) || (A && Math.hypot(gx - A.x, gz - A.z) < A.r + 5)) continue;
    let k = 0;
    for (let t = 0, m = rng.int(2, 3); t < 10 && k < m; t++) {
      const x = snap(gx + rng.range(-2.2, 2.2)), z = snap(gz + rng.range(-2.2, 2.2)), i = Math.floor(z) * w + Math.floor(x);
      if (!L.cells[i] || res[i] || T[i] || blk[i] || S.pines.some((p) => Math.hypot(p.x - x, p.z - z) < 2.2) || !clear(x, z, 3)) continue;
      L.cells[i] = 0; S.pines.push({ x, z }); L.props.push({ t: 'pine', x, z, r: rng.range(0, 6.28), s: rng.range(0.95, 1.35) }); k++;
    }
    if (k) n++;
  }
  void rng0;
}

// ---------- zone 2: the Burrows ----------
export function genBurrows(seed) {
  const rng = RNG(seed), w = 96, h = 176, N = w * h;
  const L = daylight7(base(w, h), 'burrows', seed), S = L.spots;
  Object.assign(S, { hearths: [], lookouts: [], chests: [], sheaves: [], huts: [], slabs: [], vaults: [], npcs: {}, cracks: [], coils: [], sideCracks: [], sacks: [], beds: [], heaps: [] });
  L.fields = []; L.walls = []; L.caves = []; L.clouds = []; L.own.level = 0;
  const K = new Uint8Array(N), bed = new Float32Array(N).fill(BED_DRY), blk = new Uint8Array(N), res = new Uint8Array(N), own = new Uint8Array(N), T = L.trail;
  const { blockC, reserve, paintAt } = makeDraw(L, K, blk, res, rng);
  const I = (x, z) => Math.floor(z) * w + Math.floor(x);
  // a cave: an oval whose rim wanders (fbm), at least the oval's inner part always open
  const cave = (cx, cz, rx, rz, sd, amp = 0.2) => {
    for (let z = Math.floor(cz - rz - 3); z <= Math.ceil(cz + rz + 3); z++) for (let x = Math.floor(cx - rx - 3); x <= Math.ceil(cx + rx + 3); x++) {
      if (x < 4 || z < 4 || x >= w - 4 || z >= h - 4) continue;
      const nx = (x + 0.5 - cx) / rx, nz = (z + 0.5 - cz) / rz, d = Math.hypot(nx, nz), j = amp * (fbm(x * 0.13, z * 0.13, seed + sd) - 0.5) * 2;
      if (d < 1 + j || d < 0.8) K[z * w + x] = LAND;
    }
  };
  const passage = (x0, z0, x1, z1, r = 1.6) => {
    const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) * 2), cells = [];
    for (let j = 0; j <= n; j++) {
      const x = x0 + ((x1 - x0) * j) / n + 1.2 * (fbm(j * 0.07, 3.1, seed + 17) - 0.5), z = z0 + ((z1 - z0) * j) / n;
      for (const [cx, cz] of circleCells(L, x, z, r)) { K[cz * w + cx] = LAND; T[cz * w + cx] = 1; cells.push(cz * w + cx); }
    }
    return cells;
  };
  // ---- the Hole's Foot ----
  const CP = { x: 48.5, z: 16.5, r: 8 };
  for (const [x, z] of circleCells(L, CP.x, CP.z, CP.r)) K[z * w + x] = LAND;
  S.camp = CP; S.waypoint = { x: CP.x + 4.5, z: CP.z - 0.5 }; reserve(CP.x, CP.z, CP.r); paintAt(CP.x, CP.z, 6, 0.8);
  L.start = { x: CP.x, z: CP.z - 2 };
  L.exits.push({ x: CP.x, z: CP.z - 5.5, to: 'folds', label: 'exit.foldsUp' });
  // ---- three caves, one after the other, and the Great Crack's cave; then the passages between them ----
  const CZ = [40, 76, 112], RZ = 13, centres = [];
  for (let k = 0; k < 3; k++) {
    const cx = 48 + rng.int(-9, 9), cz = CZ[k], rx = rng.range(14, 17);
    cave(cx, cz, rx, RZ, 31 + k * 7);
    const ang = rng.range(-0.6, 0.6), len = rng.range(4.5, 6), crack = { k: k + 1, x: snap(cx + rng.range(-4, 4)), z: snap(cz + rng.range(-2, 2)), len, dir: Math.PI / 2 + ang };
    L.caves.push({ k: k + 1, x0: Math.floor(cx - rx - 3), z0: Math.floor(cz - RZ - 3), x1: Math.ceil(cx + rx + 3), z1: Math.ceil(cz + RZ + 3), cx, cz, crack });
    S.cracks.push(crack); centres.push({ x: cx, z: cz });
  }
  const AR = { x: 48.5, z: CZ[2] + RZ + 12 + 14.5, r: 15 };
  cave(AR.x, AR.z, AR.r + 1.5, AR.r + 1.5, 71, 0.1);
  for (const [x, z] of circleCells(L, AR.x, AR.z, AR.r)) K[z * w + x] = LAND;
  // the passages: from the Foot into cave 1, and out of each cave's south into the next (the last into the Great Crack's).
  // A coil lies across each way out, on three rows of the passage that no cave reaches (only the passage is open there)
  passage(CP.x, CP.z + CP.r - 1, centres[0].x + rng.range(-3, 3), CZ[0] - RZ * 0.5);
  for (let k = 0; k < 3; k++) {
    const a = { x: centres[k].x + rng.range(-4, 4), z: CZ[k] + RZ * 0.5 }, b = k === 2 ? { x: AR.x, z: AR.z - AR.r + 1 } : { x: centres[k + 1].x + rng.range(-4, 4), z: CZ[k + 1] - RZ * 0.5 };
    const before = K.slice(), cells = passage(a.x, a.z, b.x, b.z), fresh = new Map();
    for (const i of new Set(cells)) if (before[i] !== LAND) { const z = Math.floor(i / w); if (!fresh.has(z)) fresh.set(z, []); fresh.get(z).push(i % w); }
    // rows whose open cells are all the passage's own (within 8 cells either side of it)
    const rows = [...fresh.keys()].sort((p, q) => p - q).filter((z) => { const xs = fresh.get(z), lo = Math.min(...xs), hi = Math.max(...xs); for (let x = lo - 8; x <= hi + 8; x++) if (x >= 0 && x < w && K[z * w + x] === LAND && !xs.includes(x)) return false; return true; });
    let run = [];
    for (let j = 0; j < rows.length; j++) { const cur = [rows[j]]; while (j + 1 < rows.length && rows[j + 1] === rows[j] + 1) { cur.push(rows[++j]); } if (cur.length > run.length) run = cur; }
    const mid = run.length >= 3 ? run.slice(Math.floor(run.length / 2) - 1, Math.floor(run.length / 2) + 2) : run;
    const cc = []; for (const z of mid) for (const x of fresh.get(z)) cc.push([x, z]);
    const mx = cc.reduce((s, c) => s + c[0] + 0.5, 0) / Math.max(1, cc.length), mz = cc.reduce((s, c) => s + c[1] + 0.5, 0) / Math.max(1, cc.length);
    S.coils.push({ k: k + 1, x: mx, z: mz, dir: 0, cells: cc });
    for (const [x, z] of cc) res[z * w + x] = 1;
  }
  for (const [x, z] of circleCells(L, AR.x, AR.z, AR.r)) res[z * w + x] = 1;
  // the cracks' cells are blocked (a fissure), a ring round each kept clear so it can always be reached
  for (const crack of S.cracks) {
    for (let u = -crack.len / 2; u <= crack.len / 2; u += 0.5) blockC(crack.x + Math.sin(crack.dir) * u, crack.z + Math.cos(crack.dir) * u, 0.35);
    reserve(crack.x, crack.z, crack.len / 2 + 2.5); paintAt(crack.x, crack.z, crack.len / 2 + 2, 0.5);
  }
  S.arena = AR; L.boss = { x: AR.x, z: AR.z, r: AR.r };
  S.greatCrack = { x: AR.x, z: AR.z + 6.5, len: 9, dir: Math.PI / 2 };
  for (let u = -4; u <= 4; u += 0.5) blockC(S.greatCrack.x + u, S.greatCrack.z, 0.35);
  for (let k = 0; k < 3; k++) { const a = Math.PI + (k - 1) * 1.15; S.sideCracks.push({ k: k + 1, x: snap(AR.x + Math.sin(a) * (AR.r - 2.2)), z: snap(AR.z + Math.cos(a) * (AR.r - 2.2)), dir: a + Math.PI / 2, len: 2.5 }); }
  for (const c of S.sideCracks) for (let u = -1.2; u <= 1.2; u += 0.5) blockC(c.x + Math.sin(c.dir) * u, c.z + Math.cos(c.dir) * u, 0.3);
  paintAt(AR.x, AR.z, 5, 0.6);
  finish7(L, K, bed, blk, own, (vx, vz) => 4.5 + 3 * fbm(vx * 0.06, vz * 0.06, seed + 41));
  const openAt = (x, z) => !!L.cells[I(x, z)];
  // ---- the host's things: straw beds and heaps of stolen goods by the caves' walls, sacks of stolen seed ----
  const nearWall = (x, z) => { for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (!openAt(x + dx, z + dz)) return true; return false; };
  const used = [];
  const spotIn = (C, gap, wall) => {
    for (let a = 0; a < 120; a++) {
      const p = { x: snap(rng.range(C.x0 + 3, C.x1 - 3)), z: snap(rng.range(C.z0 + 3, C.z1 - 3)) };
      if (!openAt(p.x, p.z) || res[I(p.x, p.z)] || T[I(p.x, p.z)] || blk[I(p.x, p.z)] || (wall && !nearWall(p.x, p.z)) || used.some((q) => hyp(q, p) < gap) || hyp(p, C.crack) < 5) continue;
      used.push(p); return p;
    }
    return null;
  };
  for (const C of L.caves) {
    for (let j = 0; j < 4; j++) { const p = spotIn(C, 3, true); if (p) { S.beds.push({ ...p, rot: rng.range(0, 6.28), cave: C.k }); L.cells[I(p.x, p.z)] = 0; } }
    for (let j = 0; j < 2; j++) { const p = spotIn(C, 4, true); if (p) { S.heaps.push({ ...p, rot: rng.range(0, 6.28), cave: C.k }); L.cells[I(p.x, p.z)] = 0; } }
    for (let j = 0; j < 3; j++) { const p = spotIn(C, 3.5, false); if (p) { S.sacks.push({ k: S.sacks.length + 1, x: p.x, z: p.z, yard: -10 - C.k }); L.cells[I(p.x, p.z)] = 0; } }
    // the cave's people: two packs (three in the last), away from the crack's light
    for (let j = 0, n = C.k === 3 ? 3 : 2; j < n; j++) for (let a = 0; a < 60; a++) {
      const p = { x: snap(rng.range(C.x0 + 4, C.x1 - 4)), z: snap(rng.range(C.z0 + 4, C.z1 - 4)) };
      if (!openAt(p.x, p.z) || res[I(p.x, p.z)] || hyp(p, C.crack) < 7 || L.packs.some((q) => hyp(q, p) < 9)) continue;
      L.packs.push({ x: p.x, z: p.z, n: rng.int(4, 5) + (C.k > 1 ? 1 : 0), tag: 'burrows', elite: C.k === 3 && j === 2 ? 'champion' : null, area: 'cave' + C.k, cave: C.k });
      break;
    }
  }
  // (and the Stoicheio's brood in the last passage, before the Great Crack)
  { const c = S.coils[2]; if (c) { const p = { x: snap(c.x), z: snap(c.z + 5) }; if (openAt(p.x, p.z)) L.packs.push({ x: p.x, z: p.z, n: 3, tag: 'burrowsDeep', elite: null, area: 'deep', cave: 0 }); } }
  for (let a = 0; a < 40 && S.sacks.filter((q) => q.yard === -20).length < 2; a++) { const ang = rng.range(0, 6.28), p = { x: snap(AR.x + Math.sin(ang) * 9), z: snap(AR.z + Math.cos(ang) * 9) }; if (openAt(p.x, p.z) && !blk[I(p.x, p.z)] && hyp(p, S.greatCrack) > 4 && S.sideCracks.every((q) => hyp(q, p) > 3)) { S.sacks.push({ k: S.sacks.length + 1, x: p.x, z: p.z, yard: -20 }); L.cells[I(p.x, p.z)] = 0; } }
  // rocks at the caves' feet
  { const rr = RNG((seed ^ 0x51b3) >>> 0); for (let z = 6; z < h - 6; z++) for (let x = 6; x < w - 6; x++) { const i = z * w + x; if (!L.cells[i] || res[i] || T[i] || blk[i]) continue; let edge = false; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!L.cells[(z + dz) * w + x + dx]) edge = true; if (edge && rr.next() < 0.07 && used.every((q) => Math.hypot(q.x - x, q.z - z) > 2)) L.props.push({ t: 'rock', x: x + rr.range(0.2, 0.8), z: z + rr.range(0.2, 0.8), r: rr.range(0, 6.28), s: 0.5 + rr.next() * 0.8 }); } }
  void clampI;
  settle7(L);
  L.refuges = [];
  return L;
}
