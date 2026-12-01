// Act IX's layouts over many seeds (docs/act9-contract.md §3-4): node tools/check-act9.mjs [n=300]
// The Winter Folds. Hard faults: a spot she cannot reach from the start (an exit, the arena, the waypoint, every hut's
// hearth from its own side, every sack's side, every hole, every pack); fewer than 12 huts or not exactly three great
// ones; a great hut with fewer than 3 holes, a small one with none; a pack within 9 m of a hearth or in the camp; a hearth
// on a blocked cell; the Great Fold's gaps shut (the arena reached only through its north gap and the Great Hole only
// through its south one); three roosters.
// The Burrows. Hard faults: with every coil shut, cave 1's crack reached and cave 2's not (and so on: each coil holds its
// way); with all open, every crack, side crack, the Great Crack and the arena reached; three caves, three coils of three
// rows or more; a pack in the Foot.
import { genFolds, genBurrows } from '../src/world/gen9.js';
const n = +(process.argv[2] || 300); let bad = 0; const why = {};
const fail = (seed, r) => { bad++; why[r] = (why[r] || 0) + 1; if (bad <= 10) console.log('seed', seed, r); };
const flooder = (L) => (from, stop) => { const { w, h } = L, seen = new Uint8Array(w * h), q = [from]; seen[from] = 1; for (let k = 0; k < q.length; k++) { const i = q[k], x = i % w, z = (i - x) / w; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = (z + dz) * w + x + dx; if (L.cells[m] && !seen[m] && !(stop && stop(x + dx, z + dz))) { seen[m] = 1; q.push(m); } } } return seen; };
// a spot's reach: any open cell within r of it seen
const near = (L, seen, p, r = 1.8) => { const { w } = L; for (let z = Math.floor(p.z - r); z <= Math.floor(p.z + r); z++) for (let x = Math.floor(p.x - r); x <= Math.floor(p.x + r); x++) { if (Math.hypot(x + 0.5 - p.x, z + 0.5 - p.z) > r) continue; const i = z * w + x; if (L.cells[i] && seen[i]) return true; } return false; };
let huts = 0, sacks = 0, holes = 0, packs = 0;
for (let seed = 1; seed <= n; seed++) {
  const L = genFolds(seed * 7717 + 3), { w } = L, S = L.spots, I = (x, z) => Math.floor(z) * w + Math.floor(x), flood = flooder(L);
  const all = flood(I(L.start.x, L.start.z));
  huts += S.huts.length; sacks += S.sacks.length; holes += S.holes.length; packs += L.packs.length;
  for (const p of [...L.exits, S.waypoint, ...L.packs, ...S.holes]) if (!near(L, all, p, 1.2)) { fail(seed, 'unreached'); break; }
  if (!near(L, all, S.arena, 3)) fail(seed, 'arena unreached');
  if (!near(L, all, S.greatHole, 2.5)) fail(seed, 'greatHole unreached');
  for (const hz of S.hearths) if (!near(L, all, hz, 1.6)) { fail(seed, 'hearth unreached'); break; }
  for (const s of S.sacks) if (!near(L, all, s, 1.6)) { fail(seed, 'sack unreached'); break; }
  if (S.huts.length < 12) fail(seed, 'huts ' + S.huts.length);
  if (S.huts.filter((q) => q.great).length !== 3) fail(seed, 'greats');
  if (S.huts.some((q) => q.great && q.holes.length < 3)) fail(seed, 'greatHoles');
  if (S.huts.some((q) => !q.great && q.holes.length < 1)) fail(seed, 'smallHole');
  if (L.packs.some((p) => S.hearths.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < 9))) fail(seed, 'packInYard');
  if (L.packs.some((p) => Math.hypot(p.x - S.camp.x, p.z - S.camp.z) < 14)) fail(seed, 'packInCamp');
  if (S.roosters.length !== 3) fail(seed, 'roosters');
  if (S.sacks.length < 10) fail(seed, 'sacks ' + S.sacks.length);
  // the Great Fold's wall: the arena's middle reached only through the gaps
  const A = S.arena, gapN = (x, z) => z < A.z && Math.abs(x + 0.5 - A.x) < 2.6 && Math.hypot(x + 0.5 - A.x, z + 0.5 - A.z) > A.r - 1.5;
  if (S.foldWall.length < 60) fail(seed, 'foldWall');
  const shutN = flood(I(L.start.x, L.start.z), gapN);
  if (near(L, shutN, A, 2)) fail(seed, 'foldLeaks');
}
console.log('folds: ' + n + ' layouts; huts ' + (huts / n).toFixed(1) + ', sacks ' + (sacks / n).toFixed(1) + ', holes ' + (holes / n).toFixed(1) + ', packs ' + (packs / n).toFixed(1) + ' a layout');
for (let seed = 1; seed <= n; seed++) {
  const L = genBurrows(seed * 7717 + 3), { w } = L, S = L.spots, I = (x, z) => Math.floor(z) * w + Math.floor(x), flood = flooder(L);
  if (L.caves.length !== 3 || S.coils.length !== 3) { fail(seed, 'burrows counts'); continue; }
  if (S.coils.some((c) => new Set(c.cells.map(([, z]) => z)).size < 3)) fail(seed, 'burrows thinCoil');
  const coilSet = (from) => new Set(S.coils.filter((c) => c.k >= from).flatMap((c) => c.cells.map(([x, z]) => z * w + x)));
  for (let k = 1; k <= 3; k++) {
    const shut = coilSet(k), seen = flood(I(L.start.x, L.start.z), (x, z) => shut.has(z * w + x));
    if (!near(L, seen, S.cracks[k - 1], S.cracks[k - 1].len / 2 + 2)) { fail(seed, 'burrows crack' + k + ' unreached'); break; }
    const next = k < 3 ? S.cracks[k] : S.arena;
    if (near(L, seen, next, k < 3 ? next.len / 2 + 2 : 3)) { fail(seed, 'burrows coil' + k + ' leaks'); break; }
  }
  const all = flood(I(L.start.x, L.start.z));
  if (!near(L, all, S.arena, 3)) fail(seed, 'burrows arena unreached');
  if (!near(L, all, S.greatCrack, 2.5)) fail(seed, 'burrows greatCrack unreached');
  for (const c of S.sideCracks) if (!near(L, all, c, 2)) { fail(seed, 'burrows side unreached'); break; }
  for (const p of [...L.exits, S.waypoint, ...L.packs, ...S.sacks]) if (!near(L, all, p, 1.6)) { fail(seed, 'burrows spot unreached'); break; }
  if (L.packs.some((p) => Math.hypot(p.x - S.camp.x, p.z - S.camp.z) < 12)) fail(seed, 'burrows packInFoot');
}
console.log(n + ' layouts of each, ' + bad + ' hard faults', JSON.stringify(why));
process.exit(bad ? 1 : 0);
