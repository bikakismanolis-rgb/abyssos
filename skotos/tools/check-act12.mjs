// Act XII's layouts over many seeds (docs/act12-contract.md §1, §3-4): node tools/check-act12.mjs [n=300] [--show almonds|winterfold seed]
// Hard faults: whatever the generators' own lists hold (almondsFaults, winterfoldFaults: every spot reached from the start,
// the counts, the rims and the folds entered by their gaps only, nothing in a camp); a field's ring not open floor, or a
// young tree that is not blocked, or stands under 5.5 m or over 8.5 m from the old one; a sleepyhead under 9 m from another or
// on the path; a terrace wall that is not blocked or that shuts the valley; a pack asleep missing from a field; a laden fir
// whose snow (r 3) reaches no open floor; a fold with no fir within 6 m of its gap; the yard's two trees under 18 m apart; a
// pack's tag not the act's; a sheep on the path; the same seed twice not the same layout. Whitecliff: the Almond Path's spot
// reached from the village's start with its signpost and lamp there, the five older ways still reached.
import { genAlmonds, genWinterfold, almondsFaults, winterfoldFaults, REJECT12 } from '../src/world/gen12.js';
import { flood11, reached11 } from '../src/world/gen11.js';
import { genTown } from '../src/world/gen.js';
const args = process.argv.slice(2), show = args.indexOf('--show'), n = +(args.find((a) => /^\d+$/.test(a)) || 300); let bad = 0; const why = {};
const fail = (seed, r) => { bad++; why[r] = (why[r] || 0) + 1; if (bad <= 14) console.log('seed', seed, r); };
const hyp = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const TAGS = { almonds: new Set(['almonds', 'almondsBirds', 'almondsBand']), winterfold: new Set(['winterfold', 'winterfoldWolves', 'winterfoldMoths']) };
if (show >= 0) {
  const L = (args[show + 1] === 'winterfold' ? genWinterfold : genAlmonds)(+(args[show + 2] || 10)), S = L.spots, g = [];
  for (let z = 0; z < L.h; z++) { g.push([]); for (let x = 0; x < L.w; x++) { const i = z * L.w + x; g[z].push(L.cells[i] ? (L.trail[i] ? ':' : '.') : '#'); } }
  const mk = (p, c) => { if (p && p.x != null) { const x = Math.floor(p.x), z = Math.floor(p.z); if (x >= 0 && z >= 0 && x < L.w && z < L.h) g[z][x] = c; } };
  for (const q of L.walls || []) for (let x = q.x0; x <= q.x1; x++) g[q.z0][x] = '=';
  for (const p of S.almonds || []) mk(p, 'a'); for (const p of S.flock || []) mk(p, 'o'); for (const p of S.firs || []) mk(p, 'Y'); for (const p of S.naps) mk(p, 'z'); for (const p of L.packs) mk(p, 'P');
  for (const f of S.fields || []) { mk(f, 'A'); for (const t of f.trees) mk(t, 'y'); } for (const f of S.folds || []) mk(f.herald, 'H'); for (const p of S.yardTrees || []) mk(p, 'A');
  mk(S.drum, 'd'); mk(S.mirror, 'm'); mk(S.seat, 'S'); mk(S.fire, 'f'); mk(S.hut, 'h'); mk(S.upPath, 'E'); mk(L.start, '@'); mk(S.waypoint, 'W'); for (const e of L.exits) mk(e, 'E');
  console.log(g.map((r) => r.join('')).join('\n')); process.exit(0);
}
{
  const T = genTown(), I = (x, z) => Math.floor(z) * T.w + Math.floor(x), all = flood11(T, I(T.start.x, T.start.z)), S = T.spots;
  for (const k of ['almondPath', 'riverRoad', 'harvestRoad', 'southRoad']) if (!S[k] || !reached11(T, all, S[k], 2)) fail('town', k + ' unreached');
  for (const e of T.exits) if (!reached11(T, all, e, 2.5)) fail('town', 'exit ' + e.to + ' unreached');
  if (!T.props.some((p) => p.t === 'signpost' && p.x === 53.4) || !T.props.some((p) => p.t === 'lamp' && p.x === 56.8)) fail('town', 'almondPath dressing');
  for (const k of ['wayfarer', 'smith', 'healer']) if (!reached11(T, all, S.npcs[k], 2)) fail('town', k + ' unreached');
  if (JSON.stringify(genTown().props) !== JSON.stringify(T.props)) fail('town', 'town not deterministic');
}
const stat = { tries: 0, firs: 0, walls: 0, packsA: 0, packsW: 0, flock: 0 };
for (let seed = 1; seed <= n; seed++) for (const [name, gen, faults] of [['almonds', genAlmonds, almondsFaults], ['winterfold', genWinterfold, winterfoldFaults]]) {
  const L = gen(seed), S = L.spots, { w, h } = L, I = (x, z) => Math.floor(z) * w + Math.floor(x), all = flood11(L, I(L.start.x, L.start.z)); stat.tries = Math.max(stat.tries, L.tries);
  const bed = (r) => fail(seed, name + ' ' + r);
  for (const f of faults(L)) bed(f);
  if (L.type !== name || !L.boss?.r || !L.road?.length || !['cells', 'low', 'paint', 'shade', 'trail', 'hgt', 'dist'].every((k) => L[k]?.length)) bed('shape');
  if (S.naps.some((p, i) => S.naps.some((q, j) => j > i && hyp(p, q) < 9)) || S.naps.some((p) => L.trail[I(p.x, p.z)])) bed('napPlace');
  if (L.packs.some((p) => !TAGS[name].has(p.tag))) bed('tag');
  if (L.packs.some((p) => !L.cells[I(p.x, p.z)] && !p.field)) bed('packShut');
  if (seed <= 12 && JSON.stringify(gen(seed).spots) !== JSON.stringify(S)) bed('not deterministic');
  if (name === 'almonds') {
    for (const f of S.fields) {
      if (L.cells[I(f.x, f.z)] || f.trees.length !== 4 || f.trees.some((t) => L.cells[I(t.x, t.z)] || hyp(t, f) < 5.5 || hyp(t, f) > 8.5)) bed('fieldTrees');
      let shut = 0; for (let z = Math.floor(f.z - 10); z <= f.z + 10; z++) for (let x = Math.floor(f.x - 10); x <= f.x + 10; x++) if (Math.hypot(x + 0.5 - f.x, z + 0.5 - f.z) < 10 && !all[z * w + x]) shut++;
      if (shut > 12) bed('fieldShut ' + shut);
      if (!L.packs.some((p) => p.field === f.k && p.tag === 'almondsBand')) bed('fieldPack');
    }
    if (L.walls.some((q) => { for (let x = q.x0; x <= q.x1; x++) if (L.cells[q.z0 * w + x]) return true; return false; })) bed('wallOpen');
    stat.walls += L.walls.length / n; stat.packsA += L.packs.length / n;
  } else {
    for (const f of S.firs) { let k = 0; for (let z = Math.floor(f.z - 3); z <= f.z + 3; z++) for (let x = Math.floor(f.x - 3); x <= f.x + 3; x++) if (all[z * w + x]) k++; if (k < 14) bed('firShut'); }
    for (const f of S.folds) { const g = { x: f.x + Math.sin(f.gap) * 7, z: f.z + Math.cos(f.gap) * 7 }; if (!S.firs.some((q) => hyp(q, g) < 6.5)) bed('foldNoFir'); }
    if (hyp(S.yardTrees[0], S.yardTrees[1]) < 18) bed('yardTrees');
    if (S.flock.some((p) => L.trail[I(p.x, p.z)])) bed('sheepOnPath');
    stat.firs += S.firs.length / n; stat.flock += S.flock.length / n; stat.packsW += L.packs.length / n;
  }
}
for (const k in stat) stat[k] = +stat[k].toFixed(1);
console.log(JSON.stringify({ seeds: n, bad, why, stat, rejected: REJECT12 })); process.exit(bad ? 1 : 0);
