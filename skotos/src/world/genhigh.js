// Act V's first zone as plain data: the High Snow (zone id 'coast', kept for the saves and the story). The Frozen Coast
// that stood here (gen5.js genCoast: tide, sea, ice) froze the owner's phone for months, whatever was taken off it; this
// is the same story on a land made the way the Giants' Stair is (gen2.js genPass: L.type 'pass', its ground, its props),
// which that phone draws. A road climbs from the Anvil's Neck past the keepers' camp (the hearth), three lamp-towers on
// their shoulders of rock (each with a slab of clear ice at its foot: the memories), four Name-stones, to the Tower's
// hollow under the summit, and on to the way down to the sea ice (the Farthest Light).
// It carries every spot the story reads off the coast (world.js act5Zone, story.js, ai.js the Tower): overlook, hearth,
// camp, waypoint, huts, npcs { alkyone, tamarisk, glaukos, rock, shore[] }, sealights [{ id, x, z, r, base, window }],
// stones [{ id, x, z, r }], skerry { x, z, r, cells }, iceShut; L.boss { x, z, r }. No bed, no sea, no ice: no tide.
import { RNG, clamp, fbm, angleDiff } from '../core/util.js';
import { base, carveCircle, carveLine, smoothCells, distField, blockCircle } from './gen.js';

const LIGHTS = ['grey', 'wreck', 'fall'], STONES = ['carriers', 'keyx', 'thaleia', 'sailor'];

export function genHigh(seed, o = {}) {
  for (let k = 0; k < 24; k++) { const L = tryHigh(seed + k * 7919, o); if (L) { L.seed = seed; return L; } }
  return tryHigh(seed, { ...o, loose: true });
}

function tryHigh(seed, o) {
  const rng = RNG(seed);
  const w = 100, h = 184;
  const L = base(w, h);
  L.type = 'pass'; L.high = true; L.seed = seed; L.mode = o.frozen ? 'frozen' : 'tide';
  L.low = new Uint8Array(w * h);
  L.chasm = new Uint8Array(w * h);
  // the road climbs in switchbacks to the hollow under the summit
  const gx = w / 2 + rng.range(-6, 6), gz = 30, AR = 17;
  const cps = [], nCp = 6;
  for (let i = 1; i <= nCp; i++) {
    const t = i / nCp, side = i % 2 ? -1 : 1;
    cps.push({ x: i === nCp ? gx : w / 2 + side * rng.range(w * 0.16, w * 0.26), z: h - 12 - t * (h - 12 - (gz + AR + 8)) });
  }
  let x = w / 2 + rng.range(-8, 8), z = h - 9, ang = Math.PI, ci = 0;
  const trail = [];
  for (let guard = 0; guard < 2000 && ci < cps.length; guard++) {
    const c = cps[ci];
    const want = Math.atan2(c.x - x, c.z - z);
    ang += angleDiff(ang, want) * 0.12 + rng.range(-0.22, 0.22);
    if (Math.cos(ang) > 0.1) ang += angleDiff(ang, Math.PI) * 0.4;
    x = clamp(x + Math.sin(ang), 12, w - 12); z += Math.cos(ang);
    trail.push({ x, z });
    carveCircle(L, x, z, 3.3 + fbm(x * 0.06, z * 0.06, seed) * 2.4);
    carveCircle(L, x, z, 1.8, 1);
    if (Math.hypot(c.x - x, c.z - z) < 5 || z < c.z + 1.5) ci++;
    if (z < gz + AR + 6) break;
  }
  if (trail.length < 120) return null;
  L.trail = trail;
  carveCircle(L, trail[0].x, h - 7, 6.5);
  L.start = { x: trail[0].x, z: h - 8 };
  // the shoulders of rock off the road: the camp first, then lamp-towers and stones in turn up the climb, dens between
  const S = L.spots; S.shrines = []; S.chests = []; S.sealights = []; S.stones = []; S.huts = []; S.boats = [];
  const ledge = (i, side, dd, r) => {
    const t = trail[i], n = trail[Math.min(trail.length - 1, i + 1)];
    const a = Math.atan2(n.x - t.x, n.z - t.z) + side * Math.PI / 2;
    const cx = clamp(t.x + Math.sin(a) * dd, r + 6, w - r - 6), cz = clamp(t.z + Math.cos(a) * dd, gz + AR + r + 6, h - r - 8);
    carveLine(L, t.x, t.z, cx, cz, 2.6, 0.55);
    carveCircle(L, cx, cz, r);
    return { x: cx, z: cz, r, a, side };
  };
  const at = (f) => Math.floor(trail.length * f);
  let side = rng.sign();
  const camp = ledge(at(0.13), side, 13, 9.5);
  const towers = [0.34, 0.54, 0.74].map((f) => ledge(at(f + rng.range(-0.02, 0.02)), (side = -side), rng.range(12, 15), 7.5));
  const stoneAt = [0.24, 0.44, 0.64, 0.84].map((f) => ledge(at(f + rng.range(-0.015, 0.015)), (side = -side), rng.range(8, 10), 4.2));
  const dens = [0.29, 0.49, 0.69, 0.8].map((f, i) => ledge(at(f), i % 2 ? 1 : -1, rng.range(10, 13), 5.5));
  // the Tower's hollow, the road into it, the way on north to the ice
  const end = trail[trail.length - 1];
  carveCircle(L, gx, gz, AR);
  carveLine(L, end.x, end.z, gx, gz + AR - 2, 3.5, 1);
  carveLine(L, gx, gz - AR + 2, gx, 5, 3, 0.8);
  smoothCells(L, 2);
  for (let zz = 0; zz < h; zz++) for (let xx = 0; xx < w; xx++) if (xx < 3 || zz < 3 || xx >= w - 3 || zz >= h - 3) L.cells[zz * w + xx] = 0;
  carveCircle(L, gx, gz, AR - 1); carveLine(L, gx, gz - AR + 2, gx, 4, 2.2, 0.8);
  // the knoll the Tower sleeps on, in the middle of the hollow: rock till it wakes (world.js act5Layout opens it)
  const cells = [];
  for (let zz = Math.floor(gz - 4); zz <= gz + 4; zz++) for (let xx = Math.floor(gx - 4); xx <= gx + 4; xx++) if (Math.hypot(xx + 0.5 - gx, zz + 0.5 - gz) < 4) { cells.push([xx, zz]); L.cells[zz * w + xx] = 0; }
  S.skerry = { x: gx, z: gz, r: 4, cells };
  L.boss = { x: gx, z: gz, r: AR - 2 };
  S.iceShut = { x: gx, z: gz - AR - 2 };
  const fl = (px, pz) => { const X = Math.floor(px), Z = Math.floor(pz); return X > 2 && Z > 2 && X < w - 3 && Z < h - 3 && L.cells[Z * w + X] === 1; };
  // (a spot on the floor nearest a wanted place)
  const near = (px, pz, r = 4) => { if (fl(px, pz)) return { x: px, z: pz }; for (let d = 0.5; d <= r; d += 0.5) for (let a = 0; a < 6.28; a += 0.5) { const X = px + Math.sin(a) * d, Z = pz + Math.cos(a) * d; if (fl(X, Z)) return { x: X, z: Z }; } return null; };
  const block = (px, pz, r) => blockCircle(L, px, pz, r);

  // the keepers' camp: the hearth, the tents round it, who stands where
  const hearth = { x: camp.x, z: camp.z };
  S.hearth = hearth; S.camp = { x: camp.x, z: camp.z, r: camp.r };
  S.waypoint = { x: hearth.x + 3.6, z: hearth.z + 2 };
  S.overlook = { ...trail[at(0.06)], r: 6 };
  for (let i = 0; i < 5; i++) {
    const a = 0.9 + (i / 5) * 4.6, px = camp.x + Math.sin(a + camp.a) * (camp.r - 2.4), pz = camp.z + Math.cos(a + camp.a) * (camp.r - 2.4);
    if (!fl(px, pz)) continue;
    S.huts.push({ x: px, z: pz, r: a + camp.a + Math.PI, kind: 'tent' });
    L.props.push({ t: 'tent', x: px, z: pz, r: a + camp.a + Math.PI, s: rng.range(1.0, 1.25) }); block(px, pz, 1.1);
  }
  L.lights.push({ x: S.waypoint.x, y: 1.2, z: S.waypoint.z, color: 0x60a8ff, intensity: 10, range: 8, flicker: 0.1 });
  const who = (dx, dz, r) => { const p = near(hearth.x + dx, hearth.z + dz, 3); return p ? { ...p, r } : null; };
  S.npcs = { alkyone: who(-2.2, 1.6, 2.2), tamarisk: who(2.4, -1.8, -0.9), glaukos: who(-3.4, -2.2, 0.9), shore: [who(1.2, 3.4, Math.PI), who(-1.4, -3.6, 0), who(4.2, 0.6, -1.6)].filter(Boolean) };
  const rk = near(gx + 3.5, gz + AR + 2.5, 5);
  if (rk) { S.npcs.rock = { ...rk, r: Math.atan2(gx - rk.x, gz - rk.z) }; L.props.push({ t: 'boulder', x: rk.x + 1.5, z: rk.z + 0.6, r: rng.range(0, 6.28), s: 1.4 }); block(rk.x + 1.5, rk.z + 0.6, 0.7); }
  if (!S.npcs.alkyone || !S.npcs.tamarisk || !S.npcs.glaukos || S.npcs.shore.length < 3 || !S.npcs.rock) return o.loose ? fix(L) : null;
  // the three lamp-towers: the tower at the back of its shoulder, the lamp's foot before it, the ice slab beside
  towers.forEach((c, k) => {
    const back = c.a, tx = c.x + Math.sin(back) * 2.2, tz = c.z + Math.cos(back) * 2.2;
    const wa = back + Math.PI + (k % 2 ? 1 : -1) * 1.1, win = { x: c.x + Math.sin(wa) * 3.4, z: c.z + Math.cos(wa) * 3.4 };
    S.sealights.push({ id: LIGHTS[k], x: tx, z: tz, r: back + Math.PI, base: { x: tx - Math.sin(back) * 2.4, z: tz - Math.cos(back) * 2.4 }, window: win });
    block(tx, tz, 1.3);
  });
  stoneAt.forEach((c, k) => { S.stones.push({ id: STONES[k], x: c.x, z: c.z, r: c.a + Math.PI }); block(c.x, c.z, 0.45); });
  // dens and what waits on the road (the Stair's own: goblins, wargs, bats, a troll; the boot set, drawn on every phone)
  dens.forEach((c, k) => {
    if (k === 1) { S.shrines.push({ x: c.x, z: c.z }); for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.28 + 0.4, px = c.x + Math.sin(a) * 3, pz = c.z + Math.cos(a) * 3; L.props.push({ t: 'cairn', x: px, z: pz, r: rng.next() * 6, s: rng.range(0.8, 1.2) }); block(px, pz, 0.7); } }
    else S.chests.push({ x: c.x, z: c.z - 1.5, rare: k === 3 });
    for (let i = 0; i < 6; i++) L.props.push({ t: 'bones', x: c.x + rng.range(-3, 3), z: c.z + rng.range(-3, 3), r: rng.range(0, 6.28), s: 1.2 });
    L.packs.push({ x: c.x, z: c.z, n: k === 0 ? 1 : rng.int(3, 4), tag: k === 0 ? 'trollCave' : k === 2 ? 'passGoblins' : 'wolves', dormant: false, elite: rng.chance(0.4) ? 'champion' : null });
  });
  for (const c of towers) L.packs.push({ x: c.x - Math.sin(c.a) * 3, z: c.z - Math.cos(c.a) * 3, n: 3, tag: 'passGoblins', dormant: false, elite: rng.chance(0.3) ? 'rare' : null });
  for (let i = at(0.2); i < trail.length - 14; i += rng.int(16, 21)) {
    const t = trail[i];
    if (Math.hypot(t.x - camp.x, t.z - camp.z) < 22) continue;
    L.packs.push({ x: t.x + rng.range(-2, 2), z: t.z + rng.range(-2, 2), n: rng.int(2, 3), tag: rng.weighted([['passGoblins', 4], ['wolves', 2]]), dormant: false, elite: rng.chance(0.15) ? 'champion' : null });
  }

  // (nothing waits within sight of the Tower's hollow: its fight is its own)
  L.packs = L.packs.filter((q) => Math.hypot(q.x - gx, q.z - gz) > AR + 22 && Math.hypot(q.x - camp.x, q.z - camp.z) > camp.r + 20 && Math.hypot(q.x - L.start.x, q.z - L.start.z) > 22);

  // ---- dressing: the Stair's own (snow tufts, stones, boulders, small pines, rock faces, cliffs) ----
  const D = distField(L, 12);
  L.dist = D;
  const hAt = (d) => Math.min(d, 10) * 0.55;
  const taken = new Uint8Array(Math.ceil(w / 4) * Math.ceil(h / 4));
  const free = (xx, zz, rad) => {
    const cw = Math.ceil(w / 4), r = Math.ceil(rad / 4), x0 = Math.floor(xx / 4), z0 = Math.floor(zz / 4);
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { const X = x0 + dx, Z = z0 + dz; if (X >= 0 && Z >= 0 && X < cw && taken[Z * cw + X]) return false; }
    taken[z0 * cw + x0] = 1; return true;
  };
  const toFloor = (xx, zz) => {
    let bx2 = 0, bz2 = 0;
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) { const c = D[clamp(zz + dz, 0, h - 1) * w + clamp(xx + dx, 0, w - 1)]; if (c < D[zz * w + xx]) { bx2 += dx; bz2 += dz; } }
    return Math.atan2(bx2, bz2);
  };
  const knoll = (xx, zz) => Math.hypot(xx + 0.5 - gx, zz + 0.5 - gz) < 6;
  for (let zz = 0; zz < h; zz++) for (let xx = 0; xx < w; xx++) {
    const i = zz * w + xx, d = D[i];
    if (knoll(xx, zz)) continue;
    if (d === 0) {
      if (L.paint[i] < 0.3 && rng.chance(0.05)) L.props.push({ t: 'tuft', x: xx + rng.next(), z: zz + rng.next(), r: rng.range(0, 6.28), s: rng.range(0.7, 1.2) });
      if (rng.chance(0.01)) L.props.push({ t: 'stone', x: xx + rng.next(), z: zz + rng.next(), r: rng.range(0, 6.28), s: rng.range(0.3, 0.6) });
      continue;
    }
    if (d === 255) continue;
    const y = hAt(d);
    if (d === 1) {
      if (rng.chance(0.08)) L.props.push({ t: 'boulder', x: xx + rng.next(), z: zz + rng.next(), r: rng.range(0, 6.28), s: rng.range(0.8, 1.6), y: 0.1 });
      else if (rng.chance(0.03)) L.props.push({ t: 'pineS', x: xx + 0.5, z: zz + 0.5, r: rng.range(0, 6.28), s: rng.range(0.75, 1.1), y: 0.2, d });
      else if (rng.chance(0.03) && free(xx, zz, 3)) L.props.push({ t: 'face', x: xx + 0.5, z: zz + 0.5, r: toFloor(xx, zz), s: rng.range(0.9, 1.4), y: -0.2 });
    } else if (d <= 4) {
      if (rng.chance(0.08) && free(xx, zz, 5)) L.props.push({ t: 'cliff', x: xx + 0.5, z: zz + 0.5, r: toFloor(xx, zz) + rng.range(-0.5, 0.5), s: rng.range(0.55, 0.9), y: y - 1.2 });
      else if (rng.chance(0.05)) L.props.push({ t: 'pineS', x: xx + rng.next(), z: zz + rng.next(), r: rng.range(0, 6.28), s: rng.range(0.85, 1.3), y: y - 0.1, d });
      else if (rng.chance(0.04)) L.props.push({ t: 'boulder', x: xx + rng.next(), z: zz + rng.next(), r: rng.range(0, 6.28), s: rng.range(1, 2), y });
    } else if (d <= 8) {
      if (rng.chance(0.05) && free(xx, zz, 7)) L.props.push({ t: 'cliff', x: xx + 0.5, z: zz + 0.5, r: rng.range(0, 6.28), s: rng.range(0.8, 1.2), y: y - 1.5 });
    } else if (rng.chance(0.03) && free(xx, zz, 9)) L.props.push({ t: 'mount', x: xx + 0.5, z: zz + 0.5, r: rng.range(0, 6.28), s: rng.range(1.0, 1.7), y: y - 2.5 });
  }
  // the knoll itself: a heap of boulders the Tower lies on
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.28; L.props.push({ t: 'boulder', x: gx + Math.sin(a) * 2.6, z: gz + Math.cos(a) * 2.6, r: rng.range(0, 6.28), s: rng.range(1.5, 2.1), y: 0 }); }
  L.exits.push({ x: L.start.x, z: h - 4.5, to: 'ashfield', label: 'exit.ashfield' }, { x: gx, z: 4.5, to: 'farlight', label: 'exit.farlight', locked: 'frozen' });
  return reachable(L, [hearth, S.waypoint, S.overlook, ...S.sealights.map((s) => s.base), ...S.sealights.map((s) => ({ x: s.window.x + 1.2, z: s.window.z })), ...S.stones.map((s) => ({ x: s.x + Math.sin(s.r) * 1.1, z: s.z + Math.cos(s.r) * 1.1 })), S.npcs.rock, { x: gx, z: gz + 8 }, { x: gx, z: 6 }, ...S.chests, ...S.shrines]) || o.loose ? L : null;
}
const fix = (L) => L;
// every named place can be walked to from the start
function reachable(L, pts) {
  const { w, h } = L, seen = new Uint8Array(w * h), q = [];
  const s = Math.floor(L.start.z) * w + Math.floor(L.start.x);
  if (!L.cells[s]) return false;
  seen[s] = 1; q.push(s);
  for (let k = 0; k < q.length; k++) { const i = q[k], x = i % w; for (const j of [i - 1, i + 1, i - w, i + w]) { if (j < 0 || j >= w * h || seen[j] || L.cells[j] !== 1) continue; if (Math.abs((j % w) - x) > 1) continue; seen[j] = 1; q.push(j); } }
  for (const p of pts) {
    if (!p) return false;
    let ok = false;
    for (let dz = -1; dz <= 1 && !ok; dz++) for (let dx = -1; dx <= 1 && !ok; dx++) { const X = Math.floor(p.x) + dx, Z = Math.floor(p.z) + dz; if (X >= 0 && Z >= 0 && X < w && Z < h && seen[Z * w + X]) ok = true; }
    if (!ok) return false;
  }
  return true;
}
