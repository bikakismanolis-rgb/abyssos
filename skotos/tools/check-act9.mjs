// Act IX's layouts over many seeds (docs/act9-design.md): node tools/check-act9.mjs [n=300] [--show seed]
// Hard faults, the Ridge: a spot she cannot reach from the start (the exits, the three fires and a cell beside each, the
// sieve posts, the chests, the packs, the terrace, the hole); a windbreak cell that is not open floor, or a windbreak
// that shuts the way when it stands; fewer than 3 fires, 4 sieve posts, 8 boulders or 9 packs; a pack in the camp.
// The Hollow: every spot reached; 3 caverns, 3 cracks, 4 pits inside the Sawpit, 4 sieve posts, 6 packs or more, 12 roots
// or more; no pack at the Foot.
import { genRidge, genHollow } from '../src/world/gen9.js';
const args = process.argv.slice(2), show = args.indexOf('--show'), n = +(args.find((a) => /^\d+$/.test(a)) || 300); let bad = 0; const why = {};
const fail = (seed, r) => { bad++; why[r] = (why[r] || 0) + 1; if (bad <= 8) console.log('seed', seed, r); };
const flood = (L, from, stop) => { const { w, h } = L, seen = new Uint8Array(w * h), q = [from]; if (!L.cells[from]) return seen; seen[from] = 1; for (let k = 0; k < q.length; k++) { const i = q[k], x = i % w, z = (i - x) / w; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = (z + dz) * w + x + dx; if (L.cells[m] && !seen[m] && !(stop && stop(m))) { seen[m] = 1; q.push(m); } } } return seen; };
if (show >= 0) {
  const which = args[show + 1] === 'hollow' ? genHollow : genRidge, L = which(+(args[show + 2] || 10)), S = L.spots, g = [];
  for (let z = 0; z < L.h; z++) { g.push([]); for (let x = 0; x < L.w; x++) g[z].push(L.cells[z * L.w + x] ? (L.trail[z * L.w + x] ? ':' : '.') : '#'); }
  const mk = (p, c) => { if (p) g[Math.floor(p.z)][Math.floor(p.x)] = c; };
  for (const p of L.packs) mk(p, 'P'); for (const p of S.fires || []) { mk(p, 'F'); for (const [x, z] of p.wall) g[z][x] = 'w'; } for (const p of S.sieves || []) mk(p, 'S'); for (const p of S.chests || []) mk(p, 'C');
  for (const p of S.cracks || []) mk(p, 'X'); for (const p of S.pits || []) mk(p, 'x'); mk(S.great, 'G'); mk(S.hearth, 'H'); mk(S.hole, 'O'); mk(L.start, '@'); mk(S.waypoint, 'W'); for (const e of L.exits) mk(e, 'E');
  console.log(g.map((r) => r.join('')).join('\n')); process.exit(0);
}
for (let seed = 1; seed <= n; seed++) {
  const L = genRidge(seed * 7717 + 3), { w } = L, S = L.spots, I = (x, z) => Math.floor(z) * w + Math.floor(x);
  const all = flood(L, I(L.start.x, L.start.z));
  for (const [nm, p] of [...L.exits.map((e) => ['exit', e]), ['arena', { x: S.arena.x + 3, z: S.arena.z }], ['boss', L.boss], ['wp', S.waypoint], ...S.chests.map((q) => ['chest', q]), ...L.packs.map((q) => ['pack', q]), ...S.sieves.map((q) => ['sieve', q]), ...S.fires.map((q) => ['fire', { x: q.x - 1.5, z: q.z }]), ['halda', S.npcs.halda]]) if (!all[I(p.x, p.z)]) { fail(seed, 'unreached ' + nm); break; }
  if (S.fires.length !== 3) fail(seed, 'fires'); if (S.sieves.length !== 4) fail(seed, 'sieves'); if (S.boulders.length < 8) fail(seed, 'boulders'); if (L.packs.length < 9) fail(seed, 'packs ' + L.packs.length);
  if (L.packs.some((p) => Math.hypot(p.x - S.camp.x, p.z - S.camp.z) < 14)) fail(seed, 'packInCamp');
  for (const f of S.fires) {
    if (f.wall.some(([x, z]) => !L.cells[z * w + x])) { fail(seed, 'wallCell'); break; }
    const shut = new Set(f.wall.map(([x, z]) => z * w + x)), sh = flood(L, I(L.start.x, L.start.z), (m) => shut.has(m));
    if (!sh[I(S.arena.x + 3, S.arena.z)] || !sh[I(f.x - 1.5, f.z)]) { fail(seed, 'wallShuts'); break; }
  }
  if (S.sieves.some((q) => !L.cells[I(q.x, q.z)])) fail(seed, 'sieveInRock');
}
for (let seed = 1; seed <= n; seed++) {
  const L = genHollow(seed * 7717 + 3), { w } = L, S = L.spots, I = (x, z) => Math.floor(z) * w + Math.floor(x);
  const all = flood(L, I(L.start.x, L.start.z));
  for (const p of [...L.exits, { x: S.arena.x + 3, z: S.arena.z }, L.boss, S.waypoint, ...S.chests, ...L.packs, ...S.sieves, ...S.cracks.map((q) => ({ x: q.x - 2, z: q.z })), ...S.pits.map((q) => ({ x: q.x, z: q.z - 1.5 })), { x: S.great.x - 2.2, z: S.great.z }, S.nest]) if (!all[I(p.x, p.z)]) { fail(seed, 'hollow unreached'); break; }
  if (L.caves.length !== 3 || S.cracks.length !== 3 || S.pits.length !== 4 || S.sieves.length !== 4) fail(seed, 'hollow counts');
  if (L.packs.length < 6) fail(seed, 'hollow packs ' + L.packs.length); if (S.roots.length < 12) fail(seed, 'hollow roots ' + S.roots.length);
  if (S.pits.some((q) => Math.hypot(q.x - S.arena.x, q.z - S.arena.z) > S.arena.r - 3)) fail(seed, 'hollow pitOut');
  if (L.packs.some((p) => Math.hypot(p.x - S.camp.x, p.z - S.camp.z) < 14)) fail(seed, 'hollow packAtFoot');
}
console.log(n + ' layouts, ' + bad + ' hard faults', JSON.stringify(why));
process.exit(bad ? 1 : 0);
