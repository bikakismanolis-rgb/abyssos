// Act XI's layouts over many seeds (docs/act11-contract.md §1, §3-4): node tools/check-act11.mjs [n=300] [--show reeds|bridge seed]
// The Reedbeds. Hard faults: a spot she cannot reach from the start (the exit, the waypoint, old Stamatis, every measuring
// post, every spring basin, the Stone-yard's middle, the ring's and the bread's places, the Bridge-foot, the masons and young
// Lias, every pack); not three posts or not five springs, willows outside 10-16, reedbeds outside 6-9, packs outside 14-18; a
// post not within 4 m of a water cell, not 2-4 m from the water's edge, not in a reedbed at its water side, under 10 m off the
// path or in shade; the path within 4 m of the water anywhere, or not running from the camp to the Stone-yard's north gap; the
// river not 14-20 m wide or not deep (L.low) all along the west side; a reedbed cell not open floor, or a reedbed not between
// the water's edge and 14 m east of it; a spring under 9 m from another spring, a post, either camp, a willow, the quarry or
// the Stone-yard's wall, or its ring shut; a willow's trunk not blocked or its shade not laid; the quarry not under the east
// cliff in the middle third or a block not on it; the masons' camp not north of the Stone-yard; the Stone-yard's gaps not the
// only ways in (its middle reached only through the north gap, the Bridge-foot only through the south one), its floor shut
// but for the keystone; a pack within 10 m of a post or 6 m of a spring, in either camp or in the Stone-yard; a pack's tag not
// the act's.
// The Bridge. Hard faults: a spot she cannot reach (the exit, the waypoint, the night fire's people, every pier's stone, every
// bar, every ford, the arena, both lamps, the name stone, every spring basin, every pack); not three piers, bars and arches,
// four fords, two lamps, four springs (k 6-9), lanes outside 8-12, packs outside 10-14; a lane that does not end on a water
// cell or whose first two thirds are not open floor; the river not across the zone (z about 44-124) or not deep; a pier not on
// its bar, its foot not blocked, its stone not beside it on open floor; a ford that crosses no water or is not walkable, or a
// way across but the fords; the Deep Pool not deep, not beside the bridge's line under arch 3, not on the arena's west or north
// side; a lamp not at the arena's rim or the two under 8 m apart; the name stone not at the pool's edge inside the arena; a lee
// cell not open floor behind its pier's east side, or a pier with fewer than six; a shade cell off the bridge's line or in the
// arena; a wading cell off the fords; a pack in the camp, in the arena or on a stone; the way across shut.
// Both: the generators' own lists (reedsFaults, bridgeFaults) empty; the same seed twice the same layout. Whitecliff: the River
// Road's spot on the floor and reached from the village's start, its signpost and lamp there, the Harvest Road's still reached.
import { genReeds, genBridge, reedsFaults, bridgeFaults, laneEnd, segD, REJECT11 } from '../src/world/gen11.js';
import { genTown } from '../src/world/gen.js';
const args = process.argv.slice(2), show = args.indexOf('--show'), n = +(args.find((a) => /^\d+$/.test(a)) || 300); let bad = 0; const why = {};
const fail = (seed, r) => { bad++; why[r] = (why[r] || 0) + 1; if (bad <= 14) console.log('seed', seed, r); };
const flooder = (L) => (from, stop) => { const { w, h } = L, seen = new Uint8Array(w * h); if (!L.cells[from]) return seen; const q = [from]; seen[from] = 1; for (let k = 0; k < q.length; k++) { const i = q[k], x = i % w, z = (i - x) / w; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= w || Z >= h) continue; const m = Z * w + X; if (L.cells[m] && !seen[m] && !(stop && stop(X, Z))) { seen[m] = 1; q.push(m); } } } return seen; };
// a spot's reach: any open cell within r of it seen
const near = (L, seen, p, r = 1.8) => { const { w, h } = L; for (let z = Math.floor(p.z - r); z <= Math.floor(p.z + r); z++) for (let x = Math.floor(p.x - r); x <= Math.floor(p.x + r); x++) { if (x < 0 || z < 0 || x >= w || z >= h || Math.hypot(x + 0.5 - p.x, z + 0.5 - p.z) > r) continue; const i = z * w + x; if (L.cells[i] && seen[i]) return true; } return false; };
const hyp = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const cellsIn = (L, p, r) => { const out = []; for (let z = Math.floor(p.z - r); z <= Math.floor(p.z + r); z++) for (let x = Math.floor(p.x - r); x <= Math.floor(p.x + r); x++) if (x >= 0 && z >= 0 && x < L.w && z < L.h && Math.hypot(x + 0.5 - p.x, z + 0.5 - p.z) <= r) out.push(z * L.w + x); return out; };
// how far p is from the nearest water cell's centre, and from the water's edge (the nearest water cell's side); 99: none in r
const waterD = (L, p, r = 12) => { let b = 99; for (const i of cellsIn(L, p, r)) if (L.low[i]) b = Math.min(b, Math.hypot(i % L.w + 0.5 - p.x, Math.floor(i / L.w) + 0.5 - p.z)); return b; };
const edgeD = (L, p, r = 12) => { let b = 99; for (const i of cellsIn(L, p, r)) if (L.low[i]) { const x = i % L.w, z = Math.floor(i / L.w); b = Math.min(b, Math.hypot(Math.max(0, x - p.x, p.x - x - 1), Math.max(0, z - p.z, p.z - z - 1))); } return b; };
const rectD = (f, p) => Math.hypot(Math.max(f.x0 - p.x, 0, p.x - (f.x1 + 1)), Math.max(f.z0 - p.z, 0, p.z - (f.z1 + 1)));
const TAGS_R = new Set(['reeds', 'reedsBats', 'reedsShades']), TAGS_B = new Set(['bridge', 'bridgeMoths', 'bridgeWeed']);
const fields = (L, type, w, h) => { const N = w * h; return L.type === type && L.w === w && L.h === h && ['cells', 'low', 'paint', 'shade', 'trail', 'hgt', 'dist'].every((k) => L[k] && L[k].length >= N) && Array.isArray(L.road) && L.road.length > 10 && L.start && L.boss && L.boss.r && Array.isArray(L.packs) && Array.isArray(L.exits) && Array.isArray(L.props) && Array.isArray(L.lights); };
if (show >= 0) {
  const which = args[show + 1] === 'bridge' ? genBridge : genReeds, L = which(+(args[show + 2] || 10)), S = L.spots, g = [];
  for (let z = 0; z < L.h; z++) { g.push([]); for (let x = 0; x < L.w; x++) { const i = z * L.w + x; g[z].push(L.cells[i] ? (L.wade?.[i] ? '=' : L.lee11?.[i] ? 'l' : L.trail[i] ? ':' : L.shade[i] ? ',' : '.') : L.low[i] ? '~' : '#'); } }
  const mk = (p, c) => { if (p && p.x != null) { const x = Math.floor(p.x), z = Math.floor(p.z); if (x >= 0 && z >= 0 && x < L.w && z < L.h) g[z][x] = c; } };
  for (const f of L.reeds || []) for (let z = f.z0; z <= f.z1; z++) for (let x = f.x0; x <= f.x1; x++) if (g[z][x] === '.') g[z][x] = '"';
  for (const p of L.packs) mk(p, 'P'); for (const p of S.posts || []) mk(p, 'M'); for (const p of S.springs || []) mk(p, 'S'); for (const p of S.willows || []) mk(p, 'Y'); for (const p of S.blocks || []) mk(p, 'B'); for (const p of S.tents || []) mk(p, 'T');
  for (const p of S.piers || []) { mk(p, 'O'); mk(p.stone, 'F'); } for (const p of S.lamps || []) mk(p, 'L'); for (const f of L.lanes || []) { mk(f, 'v'); mk(laneEnd(f), 'x'); }
  mk(S.kiln, 'K'); mk(S.keystone, 'k'); mk(S.yardRing, 'r'); mk(S.yardBread, 'b'); mk(S.nameStone, 'N'); mk(S.fire, 'f'); mk(S.bridgeFoot, 'E'); mk(L.start, '@'); mk(S.waypoint, 'W'); for (const e of L.exits) mk(e, 'E');
  console.log(g.map((r) => r.join('')).join('\n')); process.exit(0);
}
// ---------- Whitecliff: the River Road (gen.js, cut last) ----------
{
  const T = genTown(), { w } = T, I = (x, z) => Math.floor(z) * w + Math.floor(x), all = flooder(T)(I(T.start.x, T.start.z));
  if (!T.spots.riverRoad || !near(T, all, T.spots.riverRoad, 2)) fail('town', 'riverRoad unreached');
  if (!T.spots.harvestRoad || !near(T, all, T.spots.harvestRoad, 2)) fail('town', 'harvestRoad unreached');
  if (!T.props.some((p) => p.t === 'signpost' && p.x === 25.4 && p.z === 60.6) || !T.props.some((p) => p.t === 'lamp' && p.x === 12.6 && p.z === 62.9) || !T.lights.some((l) => l.x === 12.6 && l.z === 62.9)) fail('town', 'riverRoad dressing');
  if (JSON.stringify(genTown().props) !== JSON.stringify(T.props)) fail('town', 'town not deterministic');
}
// ---------- the Reedbeds ----------
let willows = 0, reeds = 0, packs = 0, springGap = 1e9, tries = 0, blocks = 0, postW = 0, roadW = 1e9;
for (let seed = 1; seed <= n; seed++) {
  let L; try { L = genReeds(seed * 7717 + 3); } catch (e) { fail(seed, 'reeds throws ' + e.message); continue; }
  const { w } = L, S = L.spots, I = (x, z) => Math.floor(z) * w + Math.floor(x), flood = flooder(L);
  const all = flood(I(L.start.x, L.start.z));
  willows += S.willows.length; reeds += L.reeds.length; packs += L.packs.length; tries += L.tries; blocks += S.blocks.length;
  if (!fields(L, 'reeds', 112, 184)) fail(seed, 'reeds fields');
  for (const r of reedsFaults(L)) fail(seed, 'reedsFaults ' + r.split(' ')[0]);
  if (seed <= 8 && JSON.stringify(genReeds(seed * 7717 + 3)) !== JSON.stringify(L)) fail(seed, 'reeds not deterministic');
  // reach
  const spots = [...L.exits.map((p) => ['exit', p]), ['waypoint', S.waypoint], ['ferryman', S.npcs.ferryman], ['apprentice', S.npcs.apprentice], ...S.npcs.masons.map((p) => ['mason', p]), ...S.posts.map((p) => ['post', p]), ...S.springs.map((p) => ['spring', p]), ['ring', S.yardRing], ['bread', S.yardBread], ...L.packs.map((p) => ['pack', p])];
  for (const [nm, p] of spots) if (!p || !near(L, all, p, nm === 'pack' ? 1.2 : 1.8)) { fail(seed, 'unreached ' + nm); break; }
  if (!near(L, all, S.camp, 3)) fail(seed, 'camp unreached');
  if (!near(L, all, S.arena, 3)) fail(seed, 'arena unreached');
  if (!near(L, all, S.bridgeFoot, 2.5)) fail(seed, 'bridgeFoot unreached');
  if (!L.exits.some((e) => e.to === 'town' && hyp(e, S.camp) < S.camp.r)) fail(seed, 'no way home at the camp');
  if (!near(L, all, L.start, 0.8) || hyp(L.start, S.camp) > S.camp.r) fail(seed, 'start not by the camp');
  // counts
  if (S.posts.length !== 3 || S.posts.some((p, i) => p.k !== i + 1)) fail(seed, 'posts ' + S.posts.length);
  if (S.springs.length !== 5 || S.springs.some((p, i) => p.k !== i + 1)) fail(seed, 'springs ' + S.springs.length);
  if (S.willows.length < 10 || S.willows.length > 16) fail(seed, 'willows ' + S.willows.length);
  if (L.reeds.length < 6 || L.reeds.length > 9) fail(seed, 'reedbeds ' + L.reeds.length);
  if (L.packs.length < 14 || L.packs.length > 18) fail(seed, 'packs ' + L.packs.length);
  if (S.tents.length < 2 || S.tents.length > 3 || S.npcs.masons.length !== 3 || !S.npcs.apprentice || !S.kiln || !S.hut || !S.npcs.ferryman) fail(seed, 'camps');
  if (S.blocks.length < 3) fail(seed, 'blocks ' + S.blocks.length);
  // the river along the west side: 14-20 m wide (a cell either way for the rounding), deep, its middle line north to south
  if (S.riverLine.length < 60 || S.riverLine.some((p) => p.x > 40 || p.w < 13 || p.w > 21) || S.riverLine.some((p, i) => i && p.z <= S.riverLine[i - 1].z)) fail(seed, 'river');
  for (const p of S.riverLine) { if (p.z < 4 || p.z > L.h - 5) continue; if (!L.low[I(p.x, p.z)] || L.cells[I(p.x, p.z)]) { fail(seed, 'river not deep'); break; } }
  // the posts: within 4 m of a water cell, 2-4 m from the water's edge, in a reedbed at its water side, 10 m or more off the
  // path, never in shade; one in each third of the valley
  for (const p of S.posts) {
    const d = waterD(L, p), e = edgeD(L, p); postW = Math.max(postW, d);
    if (d > 4 || e > 4) { fail(seed, 'post dry'); break; }
    if (e < 2) { fail(seed, 'post wet'); break; }
    if (!L.reeds.some((f) => rectD(f, p) === 0 && p.x - f.x0 < 4)) { fail(seed, 'post not in reeds'); break; }
    if (L.road.some((q) => hyp(p, q) < 10)) { fail(seed, 'post on road'); break; }
    if (L.shade[I(p.x, p.z)]) { fail(seed, 'post in shade'); break; }
  }
  if (S.posts.length === 3) { const zs = S.posts.map((p) => p.z); if (!(zs[0] < 62 && zs[1] > 62 && zs[1] < 96 && zs[2] > 96 && zs[2] < S.arena.z - S.arena.r)) fail(seed, 'posts not one a third'); }
  // the path: from the camp to the Stone-yard's north gap, never within 4 m of the water
  { const A = S.arena, a = L.road[0], b = L.road[L.road.length - 1]; if (hyp(a, S.camp) > S.camp.r || Math.hypot(b.x - A.x, b.z - (A.z - A.r - 1.5)) > 2) fail(seed, 'road ends'); let rw = 1e9; for (const q of L.road) rw = Math.min(rw, waterD(L, q)); roadW = Math.min(roadW, rw); if (rw < 4.5) fail(seed, 'road within 4 m of the water'); }
  // the reedbeds: every cell open floor, between the water's edge and 14 m east of it
  for (const f of L.reeds) {
    let shut = 0; for (let z = f.z0; z <= f.z1; z++) for (let x = f.x0; x <= f.x1; x++) if (!L.cells[z * w + x]) shut++;
    if (shut) { fail(seed, 'reedbed shut'); break; }
    const zm = (f.z0 + f.z1 + 1) / 2; if (edgeD(L, { x: f.x0, z: zm }) > 3 || edgeD(L, { x: f.x1 + 1, z: zm }, 20) > 14.5) { fail(seed, 'reedbed off the water'); break; }
  }
  // the springs: 9 m from everything else, a ring open round each basin
  for (const s of S.springs) {
    for (const q of S.springs) if (q !== s) springGap = Math.min(springGap, hyp(q, s));
    const far = [...S.springs.filter((q) => q !== s), ...S.posts, ...S.willows, ...S.blocks, S.kiln, ...S.tents].every((q) => hyp(q, s) >= 9) && hyp(s, S.camp) >= S.camp.r + 9 && hyp(s, S.masons) >= S.masons.r + 9 && hyp(s, S.arena) >= S.arena.r + 1.6 + 9 && rectD(S.quarry, s) >= 9;
    if (!far) { fail(seed, 'spring crowded'); break; }
    if (cellsIn(L, s, 2.4).some((i) => !L.cells[i] && i !== I(s.x, s.z))) { fail(seed, 'spring ring shut'); break; }
    if (!near(L, all, s, 1.6)) { fail(seed, 'spring unreached'); break; }
  }
  // the willows: the trunk's cell blocked, the shade laid within r; no shade in the Stone-yard
  for (const y of S.willows) { if (L.cells[I(y.x, y.z)] || cellsIn(L, y, y.r - 0.5).some((i) => !L.shade[i])) { fail(seed, 'willow'); break; } }
  if (cellsIn(L, S.arena, S.arena.r).some((i) => L.shade[i])) fail(seed, 'shade in the Stone-yard');
  // the quarry under the east cliff in the middle third, its blocks standing on it (blocked)
  { const Q = S.quarry; if (!Q || Q.x1 < 95 || Q.z0 < 55 || Q.z1 > 100 || Q.x1 - Q.x0 < 12) fail(seed, 'quarry'); else for (const b of S.blocks) if (rectD(Q, b) > 0 || L.cells[I(b.x, b.z)]) { fail(seed, 'block'); break; } }
  // the masons' camp north of the Stone-yard, its kiln and tents blocked, off the path
  { const M = S.masons; if (M.z > S.arena.z - S.arena.r || L.cells[I(S.kiln.x, S.kiln.z)] || S.tents.some((t) => L.cells[I(t.x, t.z)]) || L.road.some((q) => hyp(q, M) < M.r + 1)) fail(seed, 'masons camp'); }
  // the Stone-yard: its middle reached only through the north gap, the Bridge-foot only through the south one; its floor open
  // but for the keystone; the keystone blocked; the ring and the bread inside the rim on open floor
  { const A = S.arena, gapN = (x, z) => z < A.z && Math.abs(x + 0.5 - A.x) < 2.6 && Math.hypot(x + 0.5 - A.x, z + 0.5 - A.z) > A.r - 1.5;
    const gapS = (x, z) => z > A.z && Math.abs(x + 0.5 - A.x) < 2.6 && Math.hypot(x + 0.5 - A.x, z + 0.5 - A.z) > A.r - 1.5;
    if (S.rimWall.length < 60 || S.rimWall.some((c) => L.cells[I(c.x, c.z)])) fail(seed, 'rimWall');
    if (near(L, flood(I(L.start.x, L.start.z), gapN), A, 2)) fail(seed, 'rimLeaks');
    if (near(L, flood(I(L.start.x, L.start.z), gapS), S.bridgeFoot, 2)) fail(seed, 'footLeaks');
    let shut = 0; for (const i of cellsIn(L, A, A.r - 0.6)) if (!L.cells[i] && i !== I(S.keystone.x, S.keystone.z)) shut++;
    if (shut) fail(seed, 'yard floor shut ' + shut);
    if (L.cells[I(S.keystone.x, S.keystone.z)] || hyp(S.keystone, A) > 0.01) fail(seed, 'keystone');
    for (const p of [S.yardRing, S.yardBread]) if (!L.cells[I(p.x, p.z)] || hyp(p, A) > A.r - 1) { fail(seed, 'ring or bread'); break; } }
  // the packs
  if (L.packs.some((p) => S.posts.some((q) => hyp(p, q) < 10))) fail(seed, 'packAtPost');
  if (L.packs.some((p) => S.springs.some((q) => hyp(p, q) < 6))) fail(seed, 'packAtSpring');
  if (L.packs.some((p) => hyp(p, S.camp) < 14 || hyp(p, S.masons) < S.masons.r + 6)) fail(seed, 'packInCamp');
  if (L.packs.some((p) => hyp(p, S.arena) < S.arena.r + 2)) fail(seed, 'packInYard');
  if (L.packs.some((p) => !TAGS_R.has(p.tag)) || [...TAGS_R].some((t) => !L.packs.some((p) => p.tag === t))) fail(seed, 'pack tags');
}
console.log('reeds: ' + n + ' layouts; willows ' + (willows / n).toFixed(1) + ', reedbeds ' + (reeds / n).toFixed(1) + ', packs ' + (packs / n).toFixed(1) + ', cut blocks ' + (blocks / n).toFixed(1) + ' a layout; springs ' + springGap.toFixed(1) + ' m apart at the least; posts ' + postW.toFixed(1) + ' m from water at the most; the path ' + roadW.toFixed(1) + ' m from it at the least; tries ' + (tries / n).toFixed(2));
// ---------- the Bridge ----------
let lanes = 0, bpacks = 0, fordLen = 0, btries = 0, lee = 1e9, wade = 0, lanesArena = 0, laneLen = 0;
for (let seed = 1; seed <= n; seed++) {
  let L; try { L = genBridge(seed * 7717 + 3); } catch (e) { fail(seed, 'bridge throws ' + e.message); continue; }
  const { w } = L, S = L.spots, I = (x, z) => Math.floor(z) * w + Math.floor(x), flood = flooder(L);
  const all = flood(I(L.start.x, L.start.z));
  lanes += L.lanes.length; bpacks += L.packs.length; btries += L.tries; lanesArena += L.lanes.filter((f) => !f.pier).length;
  if (!fields(L, 'bridge', 112, 168) || !L.wade || L.wade.length !== w * L.h || !L.lee11 || L.lee11.length !== w * L.h) fail(seed, 'bridge fields');
  for (const r of bridgeFaults(L)) fail(seed, 'bridgeFaults ' + r.split(' ')[0]);
  if (seed <= 8 && JSON.stringify(genBridge(seed * 7717 + 3)) !== JSON.stringify(L)) fail(seed, 'bridge not deterministic');
  // counts
  if (S.piers.length !== 3 || S.bars.length !== 3 || S.arches.length !== 3) { fail(seed, 'bridge counts'); continue; }
  if (S.fords.length !== 4) fail(seed, 'fords ' + S.fords.length);
  if (S.lamps.length !== 2 || S.lamps.some((l, i) => l.k !== i + 1)) fail(seed, 'lamps ' + S.lamps.length);
  if (S.springs.length !== 4 || S.springs.some((s, i) => s.k !== 6 + i)) fail(seed, 'bridge springs ' + S.springs.length);
  if (L.lanes.length < 8 || L.lanes.length > 12) fail(seed, 'lanes ' + L.lanes.length);
  if (L.packs.length < 10 || L.packs.length > 14) fail(seed, 'bridge packs ' + L.packs.length);
  if (!S.nameStone) { fail(seed, 'nameStone'); continue; }
  // reach
  const spots = [...L.exits.map((p) => ['exit', p]), ['waypoint', S.waypoint], ['mastoras', S.npcs.mastoras], ...S.npcs.masons.map((p) => ['mason', p]), ...S.piers.map((p) => ['stone', p.stone]), ...S.lamps.map((p) => ['lamp', p]), ['nameStone', S.nameStone], ...S.springs.map((p) => ['spring', p]), ...L.packs.map((p) => ['pack', p])];
  for (const [nm, p] of spots) if (!near(L, all, p, nm === 'pack' ? 1.2 : 1.8)) { fail(seed, 'bridge unreached ' + nm); break; }
  if (!near(L, all, S.camp, 3) || !near(L, all, S.arena, 3)) fail(seed, 'bridge camp or arena unreached');
  if (!L.exits.some((e) => e.to === 'reeds' && hyp(e, S.camp) < S.camp.r)) fail(seed, 'no way back at the camp');
  for (const B of S.bars) { const cs = cellsIn(L, B, Math.max(B.rx, B.rz)).filter((i) => { const ex = (i % w + 0.5 - B.x) / B.rx, ez = (Math.floor(i / w) + 0.5 - B.z) / B.rz; return ex * ex + ez * ez < 0.8; }); if (!cs.some((i) => all[i])) { fail(seed, 'bar unreached'); break; } }
  for (const f of S.fords) { const e = laneEnd(f), m = { x: (f.x + e.x) / 2, z: (f.z + e.z) / 2 }; if (!near(L, all, m, 1.6) || !near(L, all, f, 1.6) || !near(L, all, e, 1.6)) { fail(seed, 'ford unreached'); break; } }
  // the river across the zone, z about 44 to 124, deep
  if (S.riverLine.length < 50 || S.riverLine.some((p) => p.z < 74 || p.z > 94 || p.w < 70 || p.w > 92)) fail(seed, 'bridge river');
  for (const p of S.riverLine) { if (p.x < 4 || p.x > w - 5) continue; const i = I(p.x, p.z - p.w / 2 + 2), j = I(p.x, p.z + p.w / 2 - 2); if (!L.low[i] && !L.wade[i] && !L.cells[i] || !L.low[j] && !L.cells[j]) { fail(seed, 'bridge river shallow'); break; } }
  // the bridge's line north to south at x about 56, the piers on it, each on its bar, its foot blocked, its stone beside it
  const BX = S.bridgeLine[0].x;
  if (BX < 50 || BX > 62 || S.bridgeLine.some((p) => p.x !== BX) || S.bridgeLine.some((p, i) => i && p.z <= S.bridgeLine[i - 1].z)) fail(seed, 'bridge line');
  S.piers.forEach((P, k) => {
    const B = S.bars[k], ex = (P.x - B.x) / B.rx, ez = (P.z - B.z) / B.rz;
    if (P.k !== k + 1 || ex * ex + ez * ez > 0.3 || Math.abs(P.x - BX) > 0.01 || P.r !== 3.2) fail(seed, 'pier off its bar');
    if (cellsIn(L, P, 2.6).some((i) => L.cells[i])) fail(seed, 'pier foot open');
    const st = P.stone, sx = (st.x - B.x) / B.rx, sz = (st.z - B.z) / B.rz;
    if (!L.cells[I(st.x, st.z)] || sx * sx + sz * sz > 1 || hyp(st, P) > 7.5 || cellsIn(L, st, 1.2).some((i) => !L.cells[i])) fail(seed, 'stone');
    const A = S.arches[k]; if (A.k !== k + 1 || Math.abs(A.z0 - P.z) > 0.01 || A.z1 <= A.z0 || (k < 2 ? Math.abs(A.z1 - S.piers[k + 1].z) > 0.01 : !L.cells[I(A.x1, A.z1 + 2)] && !L.cells[I(A.x1 + 3, A.z1)])) fail(seed, 'arch');
  });
  // the fords: each over water (its wading cells), walkable from end to end; with their wading shut no way across
  for (const f of S.fords) { const e = laneEnd(f); let wet = 0, shut = 0; for (let u = 0; u <= f.len; u += 0.5) { const i = I(f.x + Math.sin(f.dir) * u, f.z + Math.cos(f.dir) * u); if (L.wade[i]) wet++; if (!L.cells[i]) shut++; } fordLen += f.len; if (!wet || shut || !L.cells[I(e.x, e.z)]) { fail(seed, 'ford'); break; } }
  for (let i = 0; i < L.wade.length; i++) if (L.wade[i]) { wade++; const p = { x: i % w + 0.5, z: Math.floor(i / w) + 0.5 }; if (!L.cells[i] || !S.fords.some((f) => segD(p, f, laneEnd(f)) < 2.2)) { fail(seed, 'wade off the fords'); break; } }
  if (near(L, flood(I(L.start.x, L.start.z), (x, z) => !!L.wade[z * w + x]), S.arena, 4)) fail(seed, 'a way across but the fords');
  // the Deep Pool: deep, beside the bridge's line under arch 3, on the arena's west or north side
  { const P = S.pool, A = S.arena, p3 = S.piers[2]; if (cellsIn(L, P, P.r - 0.3).some((i) => !L.low[i] || L.cells[i])) fail(seed, 'pool not deep');
    if (Math.abs(P.x - BX) < 5 || Math.abs(P.x - BX) > 13 || P.z < p3.z || P.z > S.arches[2].z1 + 3) fail(seed, 'pool not under arch 3');
    if (!(P.x < A.x - 2 || P.z < A.z - 2)) fail(seed, 'pool not west or north'); if (Math.abs(hyp(P, A) - A.r) > 3) fail(seed, 'pool off the beach'); }
  // the lamps at the rim, 8 m apart or more; the name stone at the pool's edge inside the arena
  { const A = S.arena; for (const l of S.lamps) if (hyp(l, A) > A.r - 0.8 || hyp(l, A) < A.r - 4 || cellsIn(L, l, 1.2).some((i) => !L.cells[i] && i !== I(l.x, l.z))) { fail(seed, 'lamp'); break; }
    if (S.lamps.length === 2 && hyp(S.lamps[0], S.lamps[1]) < 8) fail(seed, 'lamps together');
    const ns = S.nameStone; if (hyp(ns, A) >= A.r || !cellsIn(L, ns, 2.2).some((i) => L.low[i] && Math.hypot(i % w + 0.5 - S.pool.x, Math.floor(i / w) + 0.5 - S.pool.z) <= S.pool.r + 0.5)) fail(seed, 'name stone'); }
  // the lee: open cells behind each pier's foot on its east side, six or more a pier
  for (const P of S.piers) { let k = 0; for (const i of cellsIn(L, P, 8)) if (L.lee11[i]) { k++; const x = i % w + 0.5, z = Math.floor(i / w) + 0.5; if (!L.cells[i] || x < P.x + 2.6 || Math.abs(z - P.z) > 2.6) { fail(seed, 'lee cell'); k = -99; break; } } lee = Math.min(lee, k); if (k < 6) { fail(seed, 'lee ' + k); break; } }
  { let n0 = 0; for (const P of S.piers) for (const i of cellsIn(L, P, 8)) if (L.lee11[i]) n0++; let all0 = 0; for (let i = 0; i < L.lee11.length; i++) if (L.lee11[i]) all0++; if (all0 !== n0) fail(seed, 'lee away from the piers'); }
  // the shade under the bridge's line, none in the arena
  { for (let i = 0; i < L.shade.length; i++) if (L.shade[i] && Math.abs(i % w + 0.5 - BX) > 3) { fail(seed, 'shade off the line'); break; } if (cellsIn(L, S.arena, S.arena.r).some((i) => L.shade[i] && L.cells[i])) fail(seed, 'shade in the arena'); }
  // the River's Stones: every lane ends on a water cell, its first two thirds open floor; the arena's asleep at riverRest
  for (const f of L.lanes) {
    const e = laneEnd(f); laneLen += f.len;
    if (!L.low[I(e.x, e.z)] || L.cells[I(e.x, e.z)]) { fail(seed, 'lane dry'); break; }
    let shut = 0; for (let u = 0; u <= (f.len * 2) / 3; u += 0.25) if (!L.cells[I(f.x + Math.sin(f.dir) * u, f.z + Math.cos(f.dir) * u)]) shut++;
    if (shut) { fail(seed, 'lane shut'); break; }
    if (f.w !== 2.6 || ![0, 1, 2, 3].includes(f.pier)) { fail(seed, 'lane record'); break; }
    if (f.pier === 0 && hyp(f, S.arena) > S.arena.r) { fail(seed, 'arena lane outside'); break; }
    if (f.pier) { const m = { x: (f.x + e.x) / 2, z: (f.z + e.z) / 2 }, d = hyp(S.piers[f.pier - 1], m); if (S.piers.some((q) => hyp(q, m) < d - 0.01)) { fail(seed, 'lane pier not nearest'); break; } }
  }
  if (!L.lanes.some((f) => f.pier === 0)) fail(seed, 'no arena lane');
  // the packs: none in the camp or the arena, none on a stone
  if (L.packs.some((p) => hyp(p, S.camp) < 14)) fail(seed, 'bridge packInCamp');
  if (L.packs.some((p) => hyp(p, S.arena) < S.arena.r + 2)) fail(seed, 'bridge packInArena');
  if (L.packs.some((p) => S.piers.some((q) => hyp(p, q.stone) < 4))) fail(seed, 'bridge packOnStone');
  if (L.packs.some((p) => !TAGS_B.has(p.tag)) || [...TAGS_B].some((t) => !L.packs.some((p) => p.tag === t))) fail(seed, 'bridge pack tags');
  // the way across open from the camp to the arena
  if (L.road.some((p) => !L.cells[I(p.x, p.z)]) || hyp(L.road[0], S.camp) > S.camp.r || hyp(L.road[L.road.length - 1], S.arena) > 1) fail(seed, 'bridge road');
  if (!L.lights.some((l) => hyp(l, S.fire) < 0.5)) fail(seed, 'no fire light');
}
console.log('bridge: ' + n + ' layouts; lanes ' + (lanes / n).toFixed(1) + ' (' + (lanesArena / n).toFixed(1) + ' in the arena, ' + (laneLen / Math.max(1, lanes)).toFixed(1) + ' m long), packs ' + (bpacks / n).toFixed(1) + ', fords ' + (fordLen / (4 * n)).toFixed(1) + ' m, wading cells ' + (wade / n).toFixed(0) + ' a layout; lee cells ' + lee + ' a pier at the least; tries ' + (btries / n).toFixed(2));
console.log(n + ' layouts of each, ' + bad + ' hard faults', JSON.stringify(why), Object.keys(REJECT11).length ? 'rejected tries ' + JSON.stringify(REJECT11) : '');
process.exit(bad ? 1 : 0);
