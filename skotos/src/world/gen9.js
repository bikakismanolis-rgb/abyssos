// Act IX's layouts as plain data (docs/act9-design.md). Night, on gen7's frame (the same fields a gen7 layout carries,
// so build.js's ground reads it as it reads the Hanging Lake).
//   genRidge(seed)    104 x 196, NORTH at the top: the hero comes up from Whitecliff at the south end and climbs north.
//       The Keepers' Hut (the camp: Halda, the waypoint, a fire that is never out), the beacon road along the spine,
//       three peak fires in their bowls east of the road (each with the three cells its windbreak will stand on, on its
//       east side: the wind blows from the east), three shelves off the road with their cover boulders and a sieve post,
//       the terrace of the High Fire (Mandrakoukos's arena) and, north of it, the hole the host came up.
//   L.wind     { x, z } the wind's heading, a unit vector (the way it blows: west, as fx.js's blizzard streams)
//   L.spots    camp, waypoint, brazier (the camp's fire: a warm pool, light.js warmAt), npcs.halda, huts [{ x, z, rot }],
//              fires [{ k: 1-3, x, z, wall: [[x, z] x 3] }], sieves [{ k, x, z, arena }], boulders [{ x, z, r }],
//              arena { x, z, r }, hearth (the High Fire, the arena's centre), hole { x, z }, chests
//   genHollow(seed)   96 x 184, NORTH at the top: the Hollow under the roots. The Foot (where the hole comes down, the
//       waypoint), three caverns one after the other, each with its crack of light in the floor, roots to stand behind
//       and a sieve post by its way in, then the Sawpit (the Lame Chief's arena): four small cracks round the floor, the
//       great crack at its centre, the nest of the small ones at its south rim under the great root.
//   L.caves    [{ k: 1-3, x, z, r (the main chamber), lobes: [{ x, z, r }] }]
//   L.spots    camp, waypoint, cracks [{ k: 1-3, x, z }], roots [{ x, z }], sieves, arena, pits [{ k: 1-4, x, z }],
//              great { x, z }, nest { x, z }, root { x, z }, chests
import { RNG, fbm, clamp } from '../core/util.js';
import { base } from './gen.js';
import { circleCells, snap, BED_DRY } from './genlib.js';
import { makeDraw } from './gen5.js';
import { daylight7, finish7, settle7 } from './gen7.js';

const ROCK = 0, LAND = 1;
const hyp = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const WIND9 = { x: -1, z: 0 };

export function genRidge(seed) {
  const rng = RNG(seed), w = 104, h = 196, N = w * h;
  const L = daylight7(base(w, h), 'ridge', seed), S = L.spots;
  Object.assign(S, { hearths: [], lookouts: [], chests: [], huts: [], slabs: [], vaults: [], npcs: {}, fires: [], sieves: [], boulders: [] });
  L.walls = []; L.own.level = 0; L.wind = { ...WIND9 };
  const K = new Uint8Array(N), bed = new Float32Array(N).fill(BED_DRY), blk = new Uint8Array(N), res = new Uint8Array(N), own = new Uint8Array(N), T = L.trail;
  const { disc, blockC, blockR, reserve, paintAt, free } = makeDraw(L, K, blk, res, rng);
  const I = (x, z) => Math.floor(z) * w + Math.floor(x);
  // the nearest open cell to (x, z) that is land, not blocked, not on the trodden way and not reserved (null: none in r)
  const nearLand = (x, z, r = 4) => { let b = null, bd = 1e9; for (const [cx, cz] of circleCells(L, x, z, r)) { const i = cz * w + cx; if (K[i] !== LAND || blk[i] || T[i] || res[i]) continue; const d = Math.hypot(cx + 0.5 - x, cz + 0.5 - z); if (d < bd) { bd = d; b = { x: cx + 0.5, z: cz + 0.5 }; } } return b; };
  // ---- the landmarks: the camp at the south end, seven nodes up the spine, the terrace at the north ----
  const CP = { x: snap(52 + rng.range(-6, 6)), z: 178.5, r: 8.5 };
  const AR = { x: snap(52 + rng.range(-4, 4)), z: 33.5, r: 14 };
  const ZN = [156, 137, 118, 99, 80, 61], nodes = [];
  let px = CP.x;
  for (let k = 0; k < ZN.length; k++) { px = clamp(px + rng.range(-12, 12), 30, 70); nodes.push({ x: snap(px), z: ZN[k] + 0.5, fire: k % 2 === 0 ? k / 2 + 1 : 0, shelf: k % 2 === 1 }); }
  const bends = [{ x: CP.x, z: CP.z - 3 }, ...nodes, { x: AR.x, z: AR.z + AR.r - 1 }];
  const road = [];
  for (let k = 1; k < bends.length; k++) { const a = bends[k - 1], b = bends[k], n = Math.ceil(hyp(a, b)); for (let j = k === 1 ? 0 : 1; j <= n; j++) road.push({ x: a.x + ((b.x - a.x) * j) / n, z: a.z + ((b.z - a.z) * j) / n }); }
  L.road = road;
  // ---- the spine: a way 8-11 cells wide, wandering a little in width ----
  for (const p of road) disc(p.x, p.z, 4.2 + 1.5 * fbm(p.z * 0.09, 3.5, seed + 5), LAND);
  for (const p of road) { for (const [x, z] of circleCells(L, p.x, p.z, 1.5)) { T[z * w + x] = 1; res[z * w + x] = 1; } paintAt(p.x, p.z, 2.1, 1); }
  // ---- the camp ----
  disc(CP.x, CP.z, CP.r, LAND); reserve(CP.x, CP.z, CP.r); paintAt(CP.x, CP.z, 6, 0.8);
  S.camp = CP; S.waypoint = { x: CP.x + 4.5, z: CP.z + 1.5 };
  S.huts.push({ x: CP.x - 5, z: CP.z - 1.5, rot: Math.PI / 2 }); blockR(CP.x - 5, CP.z - 1.5, 1.4, 1.7, 0);
  S.brazier = { x: CP.x - 0.5, z: CP.z + 0.5 }; blockC(S.brazier.x, S.brazier.z, 0.45);
  S.npcs.halda = { x: CP.x + 2.2, z: CP.z - 1.2, rot: -2.2 };
  L.lights.push({ x: S.brazier.x, y: 1.2, z: S.brazier.z, color: 0xff9a50, intensity: 16, range: 12, flicker: 0.15 });
  L.start = { x: CP.x, z: CP.z + 3.5 };
  L.exits.push({ x: CP.x, z: CP.z + 6.8, to: 'town', label: 'exit.town' });
  // ---- the three fires' bowls (east of the road) and the three shelves (alternating sides) ----
  let side = rng.chance(0.5) ? -1 : 1;
  for (const n of nodes) {
    if (n.fire) {
      const f = { k: n.fire, x: snap(n.x + 5), z: snap(n.z) };
      disc(n.x + 3, n.z, 8, LAND);
      // (the windbreak's three cells: a row across the wind, 3 m upwind, east, of the hearth)
      f.wall = [-1, 0, 1].map((d) => [Math.floor(f.x) + 3, Math.floor(f.z) + d]);
      S.fires.push(f); reserve(f.x, f.z, 4.2); blockC(f.x, f.z, 0.6); paintAt(f.x, f.z, 3.5, 0.9);
    } else {
      side = -side;
      const c = { x: snap(n.x + side * 8), z: snap(n.z + rng.range(-2, 2)), r: 8.5 };
      disc(c.x, c.z, c.r, LAND); disc((n.x + c.x) / 2, n.z, 5, LAND);
      n.shelfAt = c; n.side = side;
    }
  }
  // ---- the terrace of the High Fire, and the hole north of it ----
  disc(AR.x, AR.z, AR.r, LAND);
  for (const [x, z] of circleCells(L, AR.x, AR.z, AR.r)) res[z * w + x] = 1;
  S.arena = AR; L.boss = { x: AR.x, z: AR.z - 6 };
  S.hearth = { x: AR.x, z: AR.z }; blockC(AR.x, AR.z, 1.6); paintAt(AR.x, AR.z, 5, 1);
  const HZ = 12.5;
  for (let z = HZ; z <= AR.z - AR.r + 1; z++) disc(AR.x, z, 3, LAND);
  disc(AR.x, HZ, 4.5, LAND); reserve(AR.x, HZ, 4.5);
  S.hole = { x: AR.x, z: HZ }; blockC(AR.x, HZ - 2.5, 1.3);
  L.exits.push({ x: AR.x, z: HZ + 0.5, to: 'hollow', label: 'exit.hollow', locked: 'mandraRest', act9: true });
  // ---- boulders: cover from the wind. Three on the terrace, two or three a shelf, one every few metres of the spine ----
  const boulder = (x, z) => {
    const cx = Math.floor(x), cz = Math.floor(z);
    for (const [ax, az] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const i = (cz + az) * w + cx + ax; if (K[i] !== LAND || blk[i] || T[i]) return false; }
    for (const [ax, az] of [[0, 0], [1, 0], [0, 1], [1, 1]]) blk[(cz + az) * w + cx + ax] = 1;
    S.boulders.push({ x: cx + 1, z: cz + 1, r: 1.15 }); return true;
  };
  for (const [ox, oz] of [[-7, 5], [7, 6], [-3, -9], [8, -5]]) boulder(AR.x + ox, AR.z + oz);
  for (const n of nodes) if (n.shelfAt) { const c = n.shelfAt; for (let k = 0, got = 0; k < 30 && got < 3; k++) { const p = { x: c.x + rng.range(-5.5, 5.5), z: c.z + rng.range(-5.5, 5.5) }; if (free(p.x + 0.5, p.z + 0.5, 2.2) && S.boulders.every((q) => hyp(q, p) > 4.5) && boulder(p.x, p.z)) { reserve(p.x + 0.5, p.z + 0.5, 1.6); got++; } } }
  for (let k = 8; k < road.length - 6; k += rng.int(6, 9)) {
    const p = road[k], sd = rng.chance(0.5) ? -1 : 1, q = { x: p.x + sd * rng.range(2.6, 3.8), z: p.z };
    if (hyp(q, CP) < CP.r + 2 || hyp(q, AR) < AR.r + 2 || S.fires.some((f) => hyp(f, q) < 7)) continue;
    if (free(q.x + 0.5, q.z + 0.5, 1.6) && S.boulders.every((b) => hyp(b, q) > 5)) boulder(q.x, q.z);
  }
  // ---- the sieve posts: one at each shelf's mouth, one on the terrace's south-west rim ----
  let sk = 0;
  for (const n of nodes) if (n.shelfAt) { const q = nearLand(n.x + n.side * 3.4, n.z + 2, 6) || { x: snap(n.x + n.side * 2.5), z: snap(n.z) }; const p = { k: ++sk, x: q.x, z: q.z }; S.sieves.push(p); reserve(p.x, p.z, 1.6); }
  S.sieves.push({ k: ++sk, x: snap(AR.x - 8.5), z: snap(AR.z + 8), arena: true });
  // ---- chests: at the back of each shelf ----
  for (const n of nodes) if (n.shelfAt) { const c = n.shelfAt, p = nearLand(c.x + n.side * 5.5, c.z - 1, 4); if (p) { S.chests.push(p); reserve(p.x, p.z, 1.5); } }
  finish7(L, K, bed, blk, own, (vx, vz) => 4.5 + 5.5 * fbm(vx * 0.05, vz * 0.05, seed + 41));
  // ---- the packs: the ones who put each fire out, one on each shelf, and the spine's own between them ----
  const openAt = (x, z) => !!L.cells[I(x, z)];
  const put = (p, o) => { const q = { x: snap(p.x), z: snap(p.z) }; if (!openAt(q.x, q.z) || L.packs.some((r) => hyp(r, q) < 8) || hyp(q, CP) < 16) return false; L.packs.push({ x: q.x, z: q.z, n: rng.int(4, 6), elite: null, ...o }); if (o.tag === 'ridgeWolves') L.packs[L.packs.length - 1].n = rng.int(3, 4); return true; };
  for (const f of S.fires) put({ x: f.x - 3, z: f.z + 3 }, { tag: 'kalliFire', area: 'fire' + f.k });
  nodes.filter((n) => n.shelfAt).forEach((n, k) => put(n.shelfAt, { tag: k === 1 ? 'kalliTroll' : 'kalli', area: 'shelf' + (k + 1), elite: k === 2 ? 'champion' : null }));
  for (let k = 24; k < road.length - 16; k += 9) put(road[k], { tag: k % 3 === 0 ? 'ridgeWolves' : 'kalli', area: 'road', trail: true, elite: rng.chance(0.12) ? 'champion' : null });
  put({ x: AR.x, z: AR.z + AR.r + 7 }, { tag: 'kalliTroll', area: 'road', trail: true });
  settle7(L);
  L.refuges = [];
  return L;
}

export function genHollow(seed) {
  const rng = RNG(seed), w = 96, h = 184, N = w * h;
  const L = daylight7(base(w, h), 'hollow', seed), S = L.spots;
  Object.assign(S, { hearths: [], lookouts: [], chests: [], huts: [], slabs: [], vaults: [], npcs: {}, cracks: [], roots: [], sieves: [], pits: [] });
  L.walls = []; L.caves = []; L.clouds = []; L.own.level = 0;
  const K = new Uint8Array(N), bed = new Float32Array(N).fill(BED_DRY), blk = new Uint8Array(N), res = new Uint8Array(N), own = new Uint8Array(N), T = L.trail;
  const { disc, seg, blockC, reserve, paintAt, free } = makeDraw(L, K, blk, res, rng);
  const I = (x, z) => Math.floor(z) * w + Math.floor(x);
  // the nearest open cell to (x, z) that is land, not blocked, not on the trodden way and not reserved (null: none in r)
  const nearLand = (x, z, r = 4) => { let b = null, bd = 1e9; for (const [cx, cz] of circleCells(L, x, z, r)) { const i = cz * w + cx; if (K[i] !== LAND || blk[i] || T[i] || res[i]) continue; const d = Math.hypot(cx + 0.5 - x, cz + 0.5 - z); if (d < bd) { bd = d; b = { x: cx + 0.5, z: cz + 0.5 }; } } return b; };
  const way = (a, b) => { seg(a.x, a.z, b.x, b.z, 2.3, LAND); const n = Math.ceil(hyp(a, b)); for (let j = 0; j <= n; j++) { const x = a.x + ((b.x - a.x) * j) / n, z = a.z + ((b.z - a.z) * j) / n; for (const [cx, cz] of circleCells(L, x, z, 1.5)) { T[cz * w + cx] = 1; res[cz * w + cx] = 1; } paintAt(x, z, 2, 0.9); } };
  // ---- the Foot of the hole ----
  const CP = { x: 48.5, z: 17.5, r: 8 };
  disc(CP.x, CP.z, CP.r, LAND); reserve(CP.x, CP.z, CP.r); paintAt(CP.x, CP.z, 6, 0.8);
  S.camp = CP; S.waypoint = { x: CP.x + 4.5, z: CP.z - 1 };
  L.start = { x: CP.x, z: CP.z - 3 };
  L.exits.push({ x: CP.x, z: CP.z - 6.5, to: 'ridge', label: 'exit.ridgeBack' });
  // ---- the three caverns: a main chamber and three or four lobes, a crack of light in the floor ----
  const CZ = [47, 86, 125];
  let prev = { x: CP.x, z: CP.z + CP.r - 1 }, sk = 0;
  for (let k = 0; k < 3; k++) {
    const c = { k: k + 1, x: snap(48 + rng.range(-7, 7)), z: CZ[k] + 0.5, r: 12.5, lobes: [] };
    disc(c.x, c.z, c.r, LAND);
    const a0 = rng.range(0, 6.28), nl = rng.int(3, 4);
    for (let j = 0; j < nl; j++) { const a = a0 + (j / nl) * 6.28 + rng.range(-0.3, 0.3), lobe = { x: snap(c.x + Math.sin(a) * rng.range(10, 13)), z: snap(c.z + Math.cos(a) * rng.range(7, 9.5)), r: rng.range(6.5, 8.5) }; lobe.x = clamp(lobe.x, 14, w - 14); disc(lobe.x, lobe.z, lobe.r, LAND); c.lobes.push(lobe); }
    L.caves.push(c);
    way(prev, { x: c.x, z: c.z - c.r + 2 });
    const crack = { k: k + 1, x: snap(c.x + rng.range(-2, 2)), z: snap(c.z + rng.range(0, 3)) };
    S.cracks.push(crack); reserve(crack.x, crack.z, 4.2); blockC(crack.x, crack.z, 1.0); paintAt(crack.x, crack.z, 4, 1);
    // (the way in and the way out stay clear)
    reserve(c.x, c.z - c.r + 2, 3.5); reserve(c.x, c.z + c.r - 2, 3.5);
    const sq = nearLand(c.x + (rng.chance(0.5) ? -3.6 : 3.6), c.z - c.r + 5, 5) || { x: snap(c.x + 3.5), z: snap(c.z - c.r + 6) }, sp = { k: ++sk, x: sq.x, z: sq.z }; S.sieves.push(sp); reserve(sp.x, sp.z, 1.6);
    // roots: cover, never by the crack or on the way
    for (let t = 0, got = 0; t < 60 && got < 6; t++) {
      const p = { x: Math.floor(c.x + rng.range(-15, 15)), z: Math.floor(c.z + rng.range(-10, 10)) };
      if (K[I(p.x, p.z)] !== LAND || K[I(p.x + 1, p.z + 1)] !== LAND || !free(p.x + 1, p.z + 1, 2.2) || hyp(p, crack) < 6.5 || S.roots.some((q) => hyp(q, p) < 5.5)) continue;
      for (const [ax, az] of [[0, 0], [1, 0], [0, 1], [1, 1]]) blk[(p.z + az) * w + p.x + ax] = 1;
      S.roots.push({ x: p.x + 1, z: p.z + 1, cave: k + 1 }); got++;
    }
    if (k > 0 && c.lobes[0]) { const q = nearLand(c.lobes[0].x, c.lobes[0].z + 2, 4); if (q) { S.chests.push(q); reserve(q.x, q.z, 1.5); } }
    prev = { x: c.x, z: c.z + c.r - 2 };
  }
  // ---- the Sawpit ----
  const AR = { x: 48.5, z: 161.5, r: 15 };
  disc(AR.x, AR.z, AR.r, LAND);
  for (const [x, z] of circleCells(L, AR.x, AR.z, AR.r)) res[z * w + x] = 1;
  way(prev, { x: AR.x, z: AR.z - AR.r + 1 });
  S.arena = AR; L.boss = { x: AR.x, z: AR.z + 5, r: AR.r };
  S.great = { x: AR.x, z: AR.z }; blockC(AR.x, AR.z, 1.4); paintAt(AR.x, AR.z, 5, 1);
  for (let k = 0; k < 4; k++) { const a = (k + 0.5) * Math.PI / 2, p = { k: k + 1, x: snap(AR.x + Math.sin(a) * 9), z: snap(AR.z + Math.cos(a) * 9) }; S.pits.push(p); blockC(p.x, p.z, 0.8); }
  S.nest = { x: AR.x, z: AR.z + AR.r - 2.5 }; S.root = { x: AR.x, z: AR.z + AR.r + 1.5 };
  S.sieves.push({ k: ++sk, x: snap(AR.x - 11), z: snap(AR.z - 5), arena: true });
  finish7(L, K, bed, blk, own, (vx, vz) => 3.4 + 2.4 * fbm(vx * 0.05, vz * 0.05, seed + 41));
  // ---- the caverns' people: one pack in the chamber's far half and one in a lobe; the third cavern's led by a champion ----
  const openAt = (x, z) => !!L.cells[I(x, z)];
  for (const c of L.caves) {
    const crack = S.cracks[c.k - 1];
    const spots = [{ x: c.x + (c.k % 2 ? 5 : -5), z: c.z + 7 }, ...c.lobes.map((l) => ({ x: l.x, z: l.z }))];
    let n = 0;
    for (const p of spots) {
      if (n >= 3) break;
      const q = { x: snap(p.x), z: snap(p.z) };
      if (!openAt(q.x, q.z) || hyp(q, crack) < 5 || L.packs.some((r) => hyp(r, q) < 9)) continue;
      L.packs.push({ x: q.x, z: q.z, n: rng.int(4, 5) + (c.k > 1 ? 1 : 0), tag: n === 1 && c.k > 1 ? 'hollowBig' : 'hollow', elite: c.k === 3 && n === 0 ? 'champion' : null, area: 'cave' + c.k }); n++;
    }
  }
  settle7(L);
  L.refuges = [];
  return L;
}
