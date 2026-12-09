// Act X's layouts over many seeds (docs/act10-contract.md §3-4): node tools/check-act10.mjs [n=300]
// The Threshing Floors. Hard faults: a spot she cannot reach from the start (an exit, the arena, the waypoint, every great
// floor's rim, every wayside stone's side, every bowl stand, every pack, the gully's mouth); not three great floors or not
// nine wayside stones; a great floor's disc not all open but its pole; a wayside stone's ring (r 4) not open; a pack within
// 12 m of a pole, 6 m of a wayside stone or in the camp; the Marble Floor's gaps shut or its wall leaking (its middle reached
// only through the north gap, the gully's mouth only through the south one); a whirlwind's line through a great floor.
// The Drakos's Water. Hard faults: a spot she cannot reach (the exit, the waypoint, every dam's sluice stone, every pool's
// rim, every bridge, the arena, the Great Dam's stone, both boast stones, every pack); not three dams and pools or not four
// bridges and runs; a sluice stone in shade, or with no shade within 9.5 m; along the path a stretch of more than 19 m
// with no shade near it; a pack in the camp; a run of the bed with fewer than 12 points.
import { genFloors, genGully } from '../src/world/gen10.js';
const n = +(process.argv[2] || 300); let bad = 0; const why = {};
const fail = (seed, r) => { bad++; why[r] = (why[r] || 0) + 1; if (bad <= 12) console.log('seed', seed, r); };
const flooder = (L) => (from, stop) => { const { w, h } = L, seen = new Uint8Array(w * h), q = [from]; seen[from] = 1; for (let k = 0; k < q.length; k++) { const i = q[k], x = i % w, z = (i - x) / w; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= w || Z >= h) continue; const m = Z * w + X; if (L.cells[m] && !seen[m] && !(stop && stop(X, Z))) { seen[m] = 1; q.push(m); } } } return seen; };
// a spot's reach: any open cell within r of it seen
const near = (L, seen, p, r = 1.8) => { const { w, h } = L; for (let z = Math.floor(p.z - r); z <= Math.floor(p.z + r); z++) for (let x = Math.floor(p.x - r); x <= Math.floor(p.x + r); x++) { if (x < 0 || z < 0 || x >= w || z >= h || Math.hypot(x + 0.5 - p.x, z + 0.5 - p.z) > r) continue; const i = z * w + x; if (L.cells[i] && seen[i]) return true; } return false; };
const hyp = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const segDist = (p, a, b) => { const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t); };
let stacks = 0, wheat = 0, packs = 0, planes = 0, gpacks = 0;
for (let seed = 1; seed <= n; seed++) {
  let L; try { L = genFloors(seed * 7717 + 3); } catch (e) { fail(seed, 'floors throws ' + e.message); continue; }
  const { w } = L, S = L.spots, I = (x, z) => Math.floor(z) * w + Math.floor(x), flood = flooder(L);
  const all = flood(I(L.start.x, L.start.z));
  stacks += S.stacks.length; wheat += L.wheat.length; packs += L.packs.length;
  for (const p of [...L.exits, S.waypoint, ...L.packs]) if (!near(L, all, p, 1.2)) { fail(seed, 'unreached'); break; }
  if (!near(L, all, S.arena, 3)) fail(seed, 'arena unreached');
  if (!near(L, all, S.gullyMouth, 2.5)) fail(seed, 'gullyMouth unreached');
  if (S.floors.length !== 3) fail(seed, 'floors ' + S.floors.length);
  if (S.stones.length !== 9) fail(seed, 'stones ' + S.stones.length);
  for (const f of S.floors) {
    if (!near(L, all, { x: f.x + f.r - 1, z: f.z }, 1.2)) { fail(seed, 'floor unreached'); break; }
    let shut = 0; for (let z = Math.floor(f.z - f.r); z <= Math.floor(f.z + f.r); z++) for (let x = Math.floor(f.x - f.r); x <= Math.floor(f.x + f.r); x++) { const d = Math.hypot(x + 0.5 - f.x, z + 0.5 - f.z); if (d <= f.r - 0.5 && d > 1.2 && !L.cells[z * w + x]) shut++; }
    if (shut) { fail(seed, 'floor not open'); break; }
    if (L.whirls.some((q) => segDist(f, q.a, q.b) < f.r + q.r + 1)) { fail(seed, 'whirl over a floor'); break; }
  }
  for (const s of S.stones) {
    if (!near(L, all, s, 1.6)) { fail(seed, 'stone unreached'); break; }
    let shut = 0; for (let a = 0; a < 6.28; a += 0.3) if (!L.cells[I(s.x + Math.sin(a) * 3.4, s.z + Math.cos(a) * 3.4)]) shut++;
    if (shut) { fail(seed, 'stone ring shut'); break; }
  }
  for (const b of S.bowls) if (!near(L, all, b, 1.6)) { fail(seed, 'bowl unreached'); break; }
  if (L.packs.some((p) => S.floors.some((q) => hyp(p, q) < 12))) fail(seed, 'packOnFloor');
  if (L.packs.some((p) => S.stones.some((q) => hyp(p, q) < 6))) fail(seed, 'packAtStone');
  if (L.packs.some((p) => hyp(p, S.camp) < 14)) fail(seed, 'packInCamp');
  if (L.packs.length < 12) fail(seed, 'packs ' + L.packs.length);
  if (S.bowls.length !== 3) fail(seed, 'bowls');
  if (L.whirls.length !== 6) fail(seed, 'whirls ' + L.whirls.length);
  // the Marble Floor's wall: its middle reached only through the north gap, the gully's mouth only through the south one
  const A = S.arena, gapN = (x, z) => z < A.z && Math.abs(x + 0.5 - A.x) < 2.6 && Math.hypot(x + 0.5 - A.x, z + 0.5 - A.z) > A.r - 1.5;
  const gapS = (x, z) => z > A.z && Math.abs(x + 0.5 - A.x) < 2.6 && Math.hypot(x + 0.5 - A.x, z + 0.5 - A.z) > A.r - 1.5;
  if (S.rimWall.length < 60) fail(seed, 'rimWall');
  if (near(L, flood(I(L.start.x, L.start.z), gapN), A, 2)) fail(seed, 'rimLeaks');
  if (near(L, flood(I(L.start.x, L.start.z), gapS), S.gullyMouth, 2)) fail(seed, 'mouthLeaks');
  // nothing walkable beyond the bed (the far bank is the cliff)
  if (S.bed.length < 60) fail(seed, 'bed');
}
console.log('floors: ' + n + ' layouts; stacks ' + (stacks / n).toFixed(1) + ', wheat ' + (wheat / n).toFixed(1) + ', packs ' + (packs / n).toFixed(1) + ' a layout');
for (let seed = 1; seed <= n; seed++) {
  let L; try { L = genGully(seed * 7717 + 3); } catch (e) { fail(seed, 'gully throws ' + e.message); continue; }
  const { w } = L, S = L.spots, I = (x, z) => Math.floor(z) * w + Math.floor(x), flood = flooder(L);
  const all = flood(I(L.start.x, L.start.z));
  planes += S.planes.length; gpacks += L.packs.length;
  if (S.dams.length !== 3 || S.pools.length !== 3) { fail(seed, 'gully counts'); continue; }
  if (S.fords.length !== 4 || L.stretches.length !== 4) fail(seed, 'gully bridges');
  if (L.stretches.some((s) => s.pts.length < 12)) fail(seed, 'gully short run');
  for (const p of [...L.exits, S.waypoint, ...L.packs, ...S.fords]) if (!near(L, all, p, 1.4)) { fail(seed, 'gully unreached'); break; }
  if (!near(L, all, S.arena, 3)) fail(seed, 'gully arena unreached');
  for (const d of [...S.dams, S.greatDam]) if (!near(L, all, d.stone, 1.5)) { fail(seed, 'gully stone unreached'); break; }
  for (const b of S.boasts) if (!near(L, all, b, 1.6)) { fail(seed, 'gully boast unreached'); break; }
  for (const P of S.pools) { let ok = false; for (let a = 0; a < 6.28 && !ok; a += 0.25) ok = near(L, all, { x: P.x + Math.sin(a) * (P.r + 1.2), z: P.z + Math.cos(a) * (P.r + 1.2) }, 1.2); if (!ok) { fail(seed, 'gully pool unreached'); break; } }
  for (const d of S.dams) {
    if (L.shade[I(d.stone.x, d.stone.z)]) { fail(seed, 'gully stone in shade'); break; }
    if (!S.planes.some((p) => hyp(p, d.stone) < p.r + 5)) { fail(seed, 'gully stone far from shade'); break; }
  }
  // along the path: never more than 19 m between two stretches that have shade within 5 m of the path
  { let gap = 0, worst = 0, prev = null; for (const p of L.road) { if (prev) { const shady = S.planes.some((q) => hyp(q, p) < q.r + 5); gap = shady ? 0 : gap + hyp(p, prev); worst = Math.max(worst, gap); } prev = p; } if (worst > 19) fail(seed, 'gully shade gap ' + Math.round(worst)); }
  if (L.packs.some((p) => hyp(p, S.camp) < 14)) fail(seed, 'gully packInCamp');
  if (L.packs.filter((p) => p.tag === 'gullyMaids').length !== 3) fail(seed, 'gully maids');
  if (L.packs.length < 8) fail(seed, 'gully packs ' + L.packs.length);
  // the hollow's floor: open but for the boast stones
  { const A = S.arena; let shut = 0; for (let z = Math.floor(A.z - A.r); z <= Math.floor(A.z + A.r); z++) for (let x = Math.floor(A.x - A.r); x <= Math.floor(A.x + A.r); x++) { const d = Math.hypot(x + 0.5 - A.x, z + 0.5 - A.z); if (d < A.r - 2.6 && !L.cells[z * w + x] && !L.low[z * w + x]) shut++; } if (shut > 0) fail(seed, 'gully hollow shut ' + shut); }
}
console.log('gully: ' + n + ' layouts; planes ' + (planes / n).toFixed(1) + ', packs ' + (gpacks / n).toFixed(1) + ' a layout');
console.log(n + ' layouts of each, ' + bad + ' hard faults', JSON.stringify(why));
process.exit(bad ? 1 : 0);
