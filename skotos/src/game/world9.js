// Act IX's world (docs/act9-contract.md §3-8, §12-13): the Winter Folds and the Burrows as the flags have them, the act's
// three mechanics (Hold till the Crow, the Seeds, the Lids), the Great Fold's roosters and the Stoicheio's cracks for the
// two fights (ai.js LAME, STOICHEIO drive them by the bus), the echoes and the Twelve Fires.
// world.js calls act9Zone (once, when the zone is built), act9Enter (every entry), act9Tick (every frame in the zone) and
// shepherdsPath (Whitecliff, built and entered); this file imports world.js's helpers and uses them only at run time.
import * as THREE from 'three';
import { G, later } from './state.js';
import { R, addLight, removeLight, setAtmosphere, shake } from '../gfx/gfx.js';
import { ATMOS, mixAtmos } from '../world/atmos.js';
import { setAmbient, FX, ring, glowBurst, puff, P } from '../gfx/fx.js';
import { number } from '../ui/overlay.js';
import { Actor, spawnNpc } from './actors.js';
import { emit, on } from '../ui/bus.js';
import Audio from '../audio/audio.js';
import { t } from '../i18n/i18n.js';
import { writeSave } from './save.js';
import { NET, heroes } from '../net/state.js';
import { touch, takeExit, spawnPack7, echoAt } from './world.js';
import { sackMesh } from '../world/build9.js';
import { rand, clamp } from '../core/util.js';
import { N7call, N7rt, N7WHY } from './names7.js';
import { dropGold } from './pickups.js';
import { refreshStats } from './stats.js';

const KALIK = new Set(['kalik', 'kalikSling', 'kalikSoot', 'kalikThief', 'lykokantz', 'kalikBig']);
export const isKalik = (a) => !!a && KALIK.has(a.kind);
const liveLights = (key) => [...R.sources].filter((s) => s.key === key);
const dropLight = (z, key) => { for (let i = z.L.lights.length - 1; i >= 0; i--) if (z.L.lights[i].key === key) z.L.lights.splice(i, 1); if (G.zone === z) for (const s of liveLights(key)) removeLight(s); };
const putLight = (z, l) => { if (z.L.lights.some((q) => q.key === l.key)) return; z.L.lights.push(l); if (G.zone === z) addLight(l); };
// the raid's length by difficulty (contract §6, first pass), and how long spilt seed holds a counter
export const RAID9 = { len: [30, 40, 45, 45, 45, 45], small: 15, wave: 8, n: [3, 3, 4, 4, 4, 4], max: 12, snuff: 2, crowR: 30 };
export const SEEDS9 = { r: [6, 5, 5, 5, 5, 5], t: [5, 4, 3.5, 3, 3, 3], bossT: 1.5, bossR: 3, k: 1.3 };
const D9 = (tab) => tab[G.hero?.diff ?? 1] ?? tab[1];
export const folds9 = (F = G.hero.flags) => [1, 2, 3].filter((k) => F['fold' + k]).length;
export const cracks9 = (F = G.hero.flags) => [1, 2, 3].filter((k) => F['crack' + k]).length;
export const twelve9 = (F = G.hero.flags) => { let n = folds9(F); for (let k = 4; k <= 12; k++) if (F['hut9_' + k]) n++; return n; };
const hutKey = (h) => (h.great ? 'fold' + h.great : 'hut9_' + h.k);

// ---------- the way in: the Shepherds' Path out of Whitecliff, there from the hook (quest 56) on ----------
export function shepherdsPath(z) {
  const L = z?.L, h = G.hero; if (!L || L.exits.some((e) => e.to === 'folds')) return;
  if (!(h.quest >= 56 || h.flags.call9 || h.flags.act9 || (h.act9 ?? -1) >= 0)) return;
  const sp = L.spots.shepherdsPath || { x: 5.6, z: 62.2 }, p = z.map.nearestFloor(sp.x, sp.z, 6); if (!p) return;
  const e = { x: p.x, z: p.z, to: 'folds', label: 'exit.folds', act9: true };
  L.exits.push(e);
  z.interact.push({ kind: 'exit', to: e.to, x: e.x, z: e.z, r: 2.4, prompt: e.label, use: () => takeExit(z, e) });
}
on('quest', () => { const z = G.zone; if (z?.id === 'town') shepherdsPath(z); });

// ---------- building a zone (once) ----------
export function act9Zone(z) {
  const S = z.L.spots, P9 = z.lvl?.act9 || {}, F = G.hero.flags;
  z.cells = true; z.act9 = { hearths: [], sacks: [], cracks: [], sides: [], roosters: [], raid: null, dark: 0 };
  // the sacks of seed: breakable, each a prop actor on its blocked cell (re-made on every entry when burst)
  for (const s of S.sacks || []) z.act9.sacks.push({ ...s, a: null });
  if (z.id === 'folds') {
    for (const h of S.huts || []) {
      const hz = h.hearth, H9 = P9.hearths?.find((q) => q.k === h.k), it = { kind: 'hearth9', k: h.k, great: h.great, hut: h, x: hz.x, z: hz.z, r: 2.4, prompt: 'hearth9.wake', mesh: H9?.mesh, ring: H9?.ring };
      it.use = () => emit('hearth9', it, z);
      z.act9.hearths.push(it); z.interact.push(it);
    }
    // the Great Fold's roosters: woken one at a time in the Lame One's fight (ai.js LAME sets it.ready)
    for (const r of P9.foldRoosters || []) {
      const it = { kind: 'rooster9', k: r.k, x: r.x, z: r.z, r: 2.6, prompt: 'rooster9.wake', used: true, ready: false, rooster: r };
      it.use = () => { if (it.used || !it.ready) return; touch(1.5, it, 1.6, () => emit('rooster9', it, z), { take: false }); };
      z.act9.roosters.push(it); z.interact.push(it);
    }
    // the Great Hole, there once the Lame One has dived into it
    const gh = S.greatHole;
    if (gh && !z.L.exits.some((e) => e.to === 'burrows')) {
      const p = z.map.nearestFloor(gh.x, gh.z - 1.5, 3) || gh, e = { x: p.x, z: p.z, to: 'burrows', label: 'exit.burrows', locked: 'lameRest', act9: true };
      z.L.exits.push(e); z.interact.push({ kind: 'exit', to: e.to, x: e.x, z: e.z, r: 2.6, prompt: e.label, locked: e.locked, use: () => takeExit(z, e) });
    }
    if (S.arena && !F.lameRest) z.bossSpot = { kind: 'lame', ...(z.map.nearestFloor(S.arena.x, S.arena.z + 3, 4) || S.arena) };
    // Halda at the Shepherds' Camp, come up for her hammer
    const N = S.npcs?.halda;
    if (N) { const a = spawnNpc('smith', N.x, N.z, N.rot || 0); a.home = N.rot || 0; z.actors.push(a); z.act9.halda = a; z.interact.push({ kind: 'npc', npc: 'smith', actor: a, x: N.x, z: N.z, r: 2.4, prompt: 'talk', use: () => emit('talk', 'smith', a) }); }
  }
  if (z.id === 'burrows') {
    for (const c of S.cracks || []) {
      const it = { kind: 'crack9', k: c.k, x: c.x, z: c.z, r: Math.min(3.2, c.len / 2 + 0.6), prompt: 'crack9.lid', crack: c, mesh: P9.cracks?.find((q) => q.k === c.k)?.mesh };
      it.use = () => { if (it.used) return; touch(2.0, it, 0.3, () => emit('crack9', it, z), { take: true }); };
      z.act9.cracks.push(it); z.interact.push(it);
    }
    // the side cracks and the Great Crack: theirs is the fight's (ai.js STOICHEIO opens them to the hand)
    for (const c of S.sideCracks || []) {
      const it = { kind: 'side9', k: c.k, x: c.x, z: c.z, r: 2.4, prompt: 'side9.lid', used: true, crack: c, mesh: P9.sideCracks?.find((q) => q.k === c.k)?.mesh };
      it.use = () => { if (it.used) return; touch(2.0, it, 0.3, () => emit('side9', it, z), { take: true }); };
      z.act9.sides.push(it); z.interact.push(it);
    }
    if (S.greatCrack) {
      const c = S.greatCrack, it = z.act9.great = { kind: 'great9', x: c.x, z: c.z - 1.6, r: 3.0, prompt: 'great9.lid', used: true, crack: c, mesh: P9.greatCrack?.mesh };
      it.use = () => { if (it.used) return; touch(2.5, it, 0.3, () => emit('great9', it, z), { take: true, tough: true }); };
      z.interact.push(it);
    }
    if (S.arena && !F.stoicheioRest) z.bossSpot = { kind: 'stoicheio', ...(z.map.nearestFloor(S.arena.x, S.arena.z + 1, 4) || S.arena) };
  }
}

// ---------- every entry: the zone as the flags have it ----------
export function act9Enter(z) {
  const F = G.hero.flags, S = z.L.spots, P9 = z.lvl?.act9 || {};
  if (z.act9.raid) z.act9.raid.it.ring?.userData.set?.(false);
  z.act9.raid = null;
  remakeSacks(z);
  if (z.id === 'folds') {
    for (const it of z.act9.hearths) hearthLook(z, it, !!F[hutKey(it.hut)]);
    keepers9(z);
    for (const it of z.act9.roosters) { it.used = true; it.ready = false; it.rooster.setAwake(false); }
    for (const T of P9.torches || []) T.setLit(true);
    const dawn = !!F.lameRest && !!F.act9;
    setAtmosphere(dawn ? ATMOS.foldsDawn : ATMOS.folds);
    const c = S.camp; if (c) z.checkpoint = z.map.nearestFloor(c.x, c.z, 3);
    // a woken great hut is a place to wake (the latest one)
    for (const it of z.act9.hearths) if (it.great && F[hutKey(it.hut)]) z.checkpoint = z.map.nearestFloor(it.x, it.z + 1.5, 3) || z.checkpoint;
  }
  if (z.id === 'burrows') {
    for (const it of z.act9.cracks) crackLook(z, it, !!F['crack' + it.k], true);
    const rest = !!F.stoicheioRest;
    for (const it of z.act9.sides) { it.used = true; it.lidded = rest; it.mesh?.userData.setLid?.(rest); if (rest) dropLight(z, 's9_' + it.k); else putLight(z, { x: it.x, y: 0.8, z: it.z, color: 0xffd890, intensity: 12, range: 7, flicker: 0.12, key: 's9_' + it.k }); }
    const g = z.act9.great; if (g) { g.used = true; g.mesh?.userData.setLid?.(rest); if (rest) dropLight(z, 'g9'); else putLight(z, { x: g.crack.x, y: 1.0, z: g.crack.z, color: 0xffe0a0, intensity: 26, range: 13, flicker: 0.1, key: 'g9' }); }
    z.act9.dark = dark9(z, G.player?.x ?? z.L.start.x, G.player?.z ?? z.L.start.z);
    setAtmosphere(z.act9.dark >= 0.5 ? ATMOS.burrowsDark : ATMOS.burrows);
    const c = S.camp; if (c) z.checkpoint = z.map.nearestFloor(c.x, c.z, 3);
  }
  echoes9(z);
}

// ---------- every frame ----------
export function act9Tick(z, dt) {
  const A = z.act9; if (!A) return;
  if (A.raid) raidTick(z, A.raid, dt);
  for (const f of A.flaps || []) { f.t += dt; f.r.flap(f.t / 1.2); }
  // the Lame One at dawn: he limps for the Great Hole and drops into it (his body is a resting boss's: ai.js restBody
  // draws it where a.x, a.z say)
  const b = z.boss; if (b?.runHole && !b.removed) {
    const h = b.runHole, d = Math.hypot(h.x - b.x, h.z - b.z);
    b.deadT = 0;
    if (d > 0.6) { const k = Math.min(1, dt * 5.5 / d); b.x += (h.x - b.x) * k; b.z += (h.z - b.z) * k; b.rot = Math.atan2(h.x - b.x, h.z - b.z); if (b.avatar && b.avatar.anim.actName !== 'run') b.avatar.play('run', 1, { loop: true }); }
    else { puff(h.x, 0.5, h.z, 24, 0xe8e4e0, 2, 2, 1.4); Audio.sfx('slam', { x: h.x, z: h.z, vol: 0.6 }); b.runHole = null; b.remove?.(); if (b.avatar) R.scene.remove(b.avatar.group); b.removed = true; emit('toast', t('q.lameRest'), 'big'); }
  }
  // the Stoicheio asleep: it sinks into the floor round the Great Crack as a snake into its hole, its head last (a resting
  // boss's body is drawn at a.y, ai.js restBody)
  if (b?.sinkRest && !b.removed) { b.y = Math.max(-2.4, (b.y || 0) - dt * 0.6); if (b.y <= -2.4) b.sinkRest = false; }
  // the Snuff: her light out for a while; the fold's torches out longer
  if (A.snuffT > 0 && (A.snuffT -= dt) <= 0) setAtmosphere(F9atmos(z));
  if (A.torchT > 0 && (A.torchT -= dt) <= 0) for (const T of z.lvl?.act9?.torches || []) T.setLit(true);
  if (A.flaps) A.flaps = A.flaps.filter((f) => f.t < 1.2 || (f.r.flap(0), false));
  if ((A.shyT = (A.shyT || 0) - dt) <= 0) { A.shyT = 0.25; shyOfLight(z); sleepers9(z); }
  if (z.id === 'burrows') {
    const pl = G.player, want = dark9(z, pl.x, pl.z), k0 = A.dark || 0, k1 = k0 + clamp(want - k0, -dt * 1.4, dt * 1.4);
    const amb = k1 > 0.5 ? 'burrowsDark' : 'burrows'; if (FX.ambient !== amb) setAmbient(amb);
    if (k1 !== k0 && !A.fightAtmos) { A.dark = k1; setAtmosphere(k1 <= 0.001 ? ATMOS.burrows : k1 >= 0.999 ? ATMOS.burrowsDark : mixAtmos(ATMOS.burrows, ATMOS.burrowsDark, k1 * k1 * (3 - 2 * k1))); }
    for (const c of A.sinking || []) { c.t += dt; c.coil.sink(Math.min(1, c.t / 2.5)); }
    if (A.sinking) A.sinking = A.sinking.filter((c) => c.t < 2.5);
  }
}
// the zone's own atmosphere now (the fight's closer row while a boss is up, the dawn after the Lame One runs)
function F9atmos(z) {
  const F = G.hero.flags;
  if (z.id === 'folds') return F.lameRest ? ATMOS.foldsDawn : z.boss && z.boss.awake && !z.boss.dead ? ATMOS.foldsFight : ATMOS.folds;
  return (z.act9?.dark || 0) >= 0.5 ? ATMOS.burrowsDark : ATMOS.burrows;
}
on('lameSnuff', (sec) => { const z = G.zone; if (!z?.act9) return; z.act9.snuffT = sec; setAtmosphere({ ...F9atmos(z), heroI: 4, heroRange: 6 }); });
on('lameTorches', (sec) => { const z = G.zone; if (!z?.act9) return; z.act9.torchT = sec; for (const T of z.lvl?.act9?.torches || []) T.setLit(false); });
on('bossIntro', (a) => { const z = G.zone; if (!z?.act9) return; if (a?.kind === 'lame') setAtmosphere(ATMOS.foldsFight); if (a?.kind === 'stoicheio') { z.act9.fightAtmos = true; setAtmosphere(ATMOS.burrowsFight); } });
// how dark the hero's spot is (0 lit .. 1 dark): a cave by its crack, the Great Crack's cave by its lids, the Foot and the
// passages between (half lit while the crack before them is open)
export function dark9(z, x, zz) {
  if (z?.id !== 'burrows') return 0;
  const F = G.hero.flags, A = z.L.spots.arena;
  if (A && Math.hypot(x - A.x, zz - A.z) < A.r + 2) { if (F.stoicheioRest) return 1; const n = (z.act9?.sides || []).filter((s) => s.lidded).length; return n / 4; }
  for (const C of z.L.caves || []) if (x >= C.x0 && x <= C.x1 && zz >= C.z0 && zz <= C.z1) return F['crack' + C.k] ? 1 : 0;
  const S = z.L.spots.camp; if (S && Math.hypot(x - S.x, zz - S.z) < S.r + 3) return 0.35;
  return F.crack1 ? 0.85 : 0.4;
}
// a pack that comes up in a cave already dark (a zone built again, a later visit) lies down asleep as the cave's own did,
// once, unless it has seen her already
function sleepers9(z) {
  if (z.id !== 'burrows' || NET.mode === 'guest') return;
  const F = G.hero.flags;
  for (const a of G.actors) {
    if (!isKalik(a) || a.dead || a.dormant || a.slept9 || a.aggro || a.raid || a.boss || a.remote || a.puppet) continue;
    const C = (z.L.caves || []).find((q) => a.x >= q.x0 && a.x <= q.x1 && a.z >= q.z0 && a.z <= q.z1);
    if (C && F['crack' + C.k]) layDown9(a);
  }
}
// the καλικάντζαροι will not stand in an open crack's light (nor in a woken hearth's, out of a raid): nudged out of it
function shyOfLight(z) {
  const F = G.hero.flags, spots = [];
  if (z.id === 'burrows') for (const it of z.act9.cracks) if (!F['crack' + it.k]) spots.push({ x: it.x, z: it.z, r: 4 + it.crack.len / 2 });
  if (!spots.length) return;
  for (const a of G.actors) {
    if (!isKalik(a) || a.dead || a.dormant || a.remote || a.puppet) continue;
    for (const s of spots) { const dx = a.x - s.x, dz = a.z - s.z, d = Math.hypot(dx, dz); if (d < s.r && d > 0.01) { const k = Math.min(0.6, s.r - d); a.kx = (a.kx || 0) + (dx / d) * k * 6; a.kz = (a.kz || 0) + (dz / d) * k * 6; } }
  }
}

// ---------- Mechanic 1: Hold till the Crow ----------
function hearthLook(z, it, awake) {
  const m = it.mesh, lid = m?.userData.lid, hut = z.lvl?.act9?.huts?.find((q) => q.k === it.k);
  it.awake = awake; it.prompt = awake ? 'call.prompt' : 'hearth9.wake'; it.used = false;
  if (m) { m.userData.setRank?.(awake ? 3 : 0); m.userData.setLit?.(awake); if (lid) { lid.position.set(awake ? 1.25 : 0, awake ? -0.6 : 0, awake ? 0.3 : 0); lid.rotation.z = awake ? 0.5 : 0; } m.scale.setScalar(it.great ? 1 : 0.8); }
  hut?.setLit(awake);
  if (awake) putLight(z, { x: it.x, y: 1.2, z: it.z, color: 0xff9040, intensity: it.great ? 18 : 12, range: it.great ? 10 : 7, flicker: 0.35, key: 'h9_' + it.k });
  else dropLight(z, 'h9_' + it.k);
}
on('hearth9', (it, z) => {
  const pl = G.player; if (!pl || pl.dead || !z?.act9) return;
  const F = G.hero.flags;
  if (it.awake) {
    // the Call, as at a lit lookout and at Act VIII's hearths: the hero's Names for its twenty seconds
    const st = (pl.n7 ||= N7rt()).call, r = N7call(st, G.time, z.id + ':h9' + it.k, G.hero);
    if (!r.ok) { const k = N7WHY[r.why]; if (k) emit('toast', t(k, Math.ceil(r.wait || 0))); Audio.sfx('denied', { vol: 0.5 }); return; }
    pl.buffs.call = r.dur; if (r.flaskReady) pl.potionCd = 0;
    Audio.sfx('callHorn', { x: it.x, z: it.z }); emit('toast', t(r.none ? 'call.none' : 'call.on'), 'quest'); emit('called', it, z);
    return;
  }
  if (z.act9.raid) return;
  touch(1.0, it, 0.75, () => {
    if (NET.mode === 'guest') return;
    if (it.awake || z.act9.raid) return;
    raidStart(z, it);
  });
});
// (co-op: a guest's finished touch on a banked hearth, done here on the host: net/coop.js 'u')
on('hearth9do', (it, z) => { if (z?.act9 && G.zone === z && !it.awake && !z.act9.raid) raidStart(z, it); });
function raidStart(z, it) {
  const len = it.great ? D9(RAID9.len) : RAID9.small;
  z.act9.raid = { it, t: 0, len, next: 0.6, snuff: 0, waves: 0, foes: [] };
  hearthLook(z, it, true); it.awake = false; it.prompt = 'hearth9.wake'; it.used = true;
  Audio.sfx('hearthCatch', { x: it.x, z: it.z }); ring(it.x, it.z, 6, 0xffb050, 0.8);
  emit('toast', t('raid9.start'), 'quest'); Audio.mood({ hearth: 1 });
  emit('raid9Start', it, z);
}
function raidTick(z, R0, dt) {
  const it = R0.it, F = G.hero.flags, n = heroes().filter((p) => !p.dead).length;
  R0.t += dt;
  R0.foes = R0.foes.filter((a) => !a.dead && !a.removed && G.actors.includes(a));
  // a wave out of the hut's holes every 8 s (one wave for a small hut), at most 12 of them about
  if (R0.t >= R0.next && R0.t < R0.len - 3 && (it.great || R0.waves < 1)) {
    R0.next = R0.t + RAID9.wave;
    const holes = it.hut.holes?.length ? it.hut.holes : [{ x: it.x + 10, z: it.z }], want = Math.min(RAID9.max - R0.foes.length, D9(RAID9.n) + Math.max(0, n - 1));
    if (want > 0) {
      const h = holes[R0.waves % holes.length], p = z.map.nearestFloor(h.x, h.z, 2) || h;
      puff(p.x, 0.3, p.z, 14, 0xe8e4e0, 1.2, 1.2, 1.0); Audio.sfx('goblin', { x: p.x, z: p.z, vol: 0.6 });
      const before = new Set(G.actors);
      spawnPack7(z, { x: p.x, z: p.z, n: want, tag: 'raid', area: 'raid' + it.k, elite: null, raid: it.k });
      for (const a of G.actors) if (!before.has(a) && a.team === 'foe') { a.aggro = true; a.raid = it.k; if (a.def?.snuffs && Math.random() < 0.6) a.snuffAt = { x: it.x, z: it.z }; R0.foes.push(a); }
    }
    R0.waves++;
  }
  // the snuff: a καλικάντζαρος at the hearth (or a Sootface casting at it from 6 m) fills its bar; none there, it drains
  let at = 0;
  // (a Sootface snuffs from 6 m, half as fast, if it can see the hearth)
  for (const a of R0.foes) { if (a.counting > 0 || a.dormant || a.fleeHole) continue; const d = Math.hypot(a.x - it.x, a.z - it.z); if (a.def?.snuffs && d < 1.7) at++; else if (a.kind === 'kalikSoot' && d < 6 && z.map.los(a.x, a.z, it.x, it.z)) at += 0.5; }
  R0.snuff = clamp(R0.snuff + (at ? dt * (at >= 1 ? Math.min(2, 0.75 + at * 0.25) : at) : -dt), 0, RAID9.snuff);
  // what she sees: the ring going red as they snuff it (and a word the first time a raid is snuffed at), the seconds left
  // to the crow every five
  it.ring?.userData.set?.(true, R0.snuff / RAID9.snuff, R0.t);
  if (at && !R0.warned) { R0.warned = true; emit('toast', t('raid9.snuffing'), 'quest'); }
  { const left = Math.ceil(R0.len - R0.t); if (left !== R0.shown && left > 0 && (left % 5 === 0 || left <= 3)) { R0.shown = left; number(it.x, 2.8, it.z, String(left), 'text', left <= 3 ? '#fff0c0' : '#ffc870'); } }
  const m = it.mesh; if (m) { m.userData.setRank?.(R0.snuff > 0.05 ? Math.max(1, Math.round(3 * (1 - R0.snuff / RAID9.snuff))) : 3); }
  if (at && Math.random() < 0.4) puff(it.x + rand.range(-0.4, 0.4), 0.9, it.z + rand.range(-0.4, 0.4), 2, 0x2a2420, 0.6, 0.7, 0.9);
  if (R0.snuff >= RAID9.snuff) {
    z.act9.raid = null; hearthLook(z, it, false); it.ring?.userData.set?.(false);
    Audio.sfx('fireOut', { x: it.x, z: it.z }); puff(it.x, 0.8, it.z, 20, 0x1a1816, 1.4, 1.6, 1.2);
    emit('toast', t('raid9.snuffed'), 'quest'); emit('raid9Snuff', it, z);
    for (const a of R0.foes) a.snuffAt = null;
    return;
  }
  if (R0.t >= R0.len) crow(z, R0);
}
// the crow: the hut's rooster flaps and calls; every καλικάντζαρος near runs for its hole and goes under
function crow(z, R0) {
  const it = R0.it, F = G.hero.flags, key = hutKey(it.hut), first = !F[key];
  z.act9.raid = null; it.ring?.userData.set?.(false);
  F[key] = true; hearthLook(z, it, true);
  const r = z.lvl?.act9?.roosters?.find((q) => q.k === it.k); if (r) (z.act9.flaps ||= []).push({ r, t: 0 });
  crowFx(z, it.hut.rooster || it);
  scatter(z, it.x, it.z, RAID9.crowR);
  if (it.great) z.checkpoint = z.map.nearestFloor(it.x, it.z + 1.5, 3) || z.checkpoint;
  const n = folds9(F), tw = twelve9(F);
  if (it.great) emit('toast', t(n >= 3 ? 'raid9.all' : 'raid9.done', n), n >= 3 ? 'big' : 'quest');
  else emit('toast', t('raid9.small'), 'quest');
  if (first) later(1.4, () => emit('toast', t('q.twelve', tw), 'quest'));
  if (it.great && n >= 3 && !F.twelveHint) { F.twelveHint = true; later(5, () => emit('toast', t('q.twelveHint'), 'quest')); }
  if (first && tw >= 12 && !F.twelve9) { F.twelve9 = true; refreshStats(); later(3.2, () => { emit('toast', t('q.twelveAll'), 'big'); Audio.sting?.('memory'); }); emit('twelve9'); }
  writeSave();
  emit('raid9Crow', it, z, n);
}
export function crowFx(z, p) {
  Audio.sfx('crow', { x: p.x, z: p.z }); Audio.sfx('callHorn', { x: p.x, z: p.z, vol: 0.25 });
  ring(p.x, p.z, 12, 0xffe0b0, 1.0); glowBurst(p.x, 2.4, p.z, 0xffe8c0, 24, 3, 0.4, 0.9); shake(0.2);
}
// every καλικάντζαρος within r of (x, zz) runs for its nearest hole and goes under (no loot: they fled)
export function scatter(z, x, zz, r) {
  const holes = (z.L.spots.holes || []).concat(z.L.spots.arenaHoles || []);
  for (const a of G.actors) {
    if (!isKalik(a) || a.dead || a.remote || a.puppet || a.boss || Math.hypot(a.x - x, a.z - zz) > r) continue;
    let best = null, bd = 1e9; for (const h of holes) { const d = Math.hypot(h.x - a.x, h.z - a.z); if (d < bd) { bd = d; best = h; } }
    a.fleeHole = best ? { x: best.x, z: best.z, t: 6 } : { x: a.x, z: a.z, t: 0.3 }; a.snuffAt = null; a.counting = 0; a.aggro = false;
    if (a.dormant) { a.dormant = false; a.rising = 0; }
  }
}
// (ai.js: a fleeing one reached its hole, or ran out of time: it goes under)
on('kalikUnder', (a) => {
  if (!a || a.removed) return;
  puff(a.x, 0.3, a.z, 8, 0xe8e4e0, 0.9, 0.9, 0.8); Audio.sfx('goblin', { x: a.x, z: a.z, vol: 0.35 });
  a.hp = 0; a.dead = true; a.removed = true; if (a.avatar) R.scene.remove(a.avatar.group);
});

// ---------- the Pilferer: a touch takes 3% of her gold (most 400) and it runs for its hole; caught, it drops it x1.5 ----------
on('thief9', (a) => {
  const z = G.zone; if (!z?.act9 || !a || a.stolen || a.dead) return;
  const h = G.hero, amt = Math.min(400, Math.floor((h.gold || 0) * 0.03)); if (amt <= 0) return;
  h.gold -= amt; a.stolen = amt; emit('gold');
  number(G.player.x, 2.6, G.player.z, '-' + amt, 'gold');
  const holes = (z.L.spots.holes || []).concat(z.L.spots.arenaHoles || []); let best = null, bd = 1e9;
  for (const q of holes) { const d = Math.hypot(q.x - a.x, q.z - a.z); if (d < bd) { bd = d; best = q; } }
  a.fleeHole = best ? { x: best.x, z: best.z, t: 9 } : { x: a.x, z: a.z, t: 4 }; a.snuffAt = null;
  if (!h.flags.thiefSeen) { h.flags.thiefSeen = true; emit('toast', t('q.thief'), 'quest'); }
});
on('kill', (a) => { if (a?.stolen && G.zone?.act9) { dropGold(a.x, a.z, Math.round(a.stolen * 1.5)); a.stolen = 0; } });

// ---------- the twelve keepers: a hut whose fire she held has a shepherd at its hearth on her next visit, who keeps a night
// of the twelve (one line each, story.js talk9; a boot villager's body, as Act VII's keepers) ----------
function keepers9(z) {
  if (z.id !== 'folds' || NET.mode === 'guest') return;
  const F = G.hero.flags;
  z.act9.keepers ||= {};
  for (const it of z.act9.hearths) {
    if (!F[hutKey(it.hut)] || z.act9.keepers[it.k] || (z.act9.raid && z.act9.raid.it === it)) continue;
    const h = it.hut, side = Math.atan2(h.door.x - h.x, h.door.z - h.z) + Math.PI / 2;
    const p = z.map.nearestFloor(it.x + Math.sin(side) * 1.8, it.z + Math.cos(side) * 1.8, 1.5); if (!p) continue;
    let a; try { a = spawnNpc('villager', p.x, p.z, Math.atan2(it.x - p.x, it.z - p.z)); } catch (e) { continue; }
    a.home = a.rot; a.keeper9 = it.k; z.actors.push(a); if (G.zone === z && a.avatar) R.scene.add(a.avatar.group);
    z.act9.keepers[it.k] = a;
    z.interact.push({ kind: 'npc', npc: 'villager', actor: a, x: p.x, z: p.z, r: 2, prompt: 'talk', use: () => emit('talk', 'villager', a) });
  }
}

// ---------- Mechanic 2: the Seeds ----------
function remakeSacks(z) {
  for (const s of z.act9.sacks) {
    if (s.a && !s.a.dead && !s.a.removed && z.actors.includes(s.a)) continue;
    s.a = makeSack(z, s);
  }
}
function makeSack(z, s) {
  const mesh = sackMesh(); mesh.position.set(s.x, 0, s.z); mesh.rotation.y = rand.range(0, 6.28);
  const a = new Actor({ x: s.x, z: s.z, team: 'foe', kind: 'prop', radius: 0.45, hp: 1, def: { flesh: 'wood' } });
  a.prop = true; a.mesh = mesh; a.propType = 'seedSack'; a.sack = s;
  a.remove = function () { if (this.removed) return; this.removed = true; R.scene.remove(this.mesh); };
  z.actors.push(a); if (G.zone === z) R.scene.add(mesh);
  z.map.close([[Math.floor(s.x), Math.floor(s.z)]], false);
  return a;
}
on('propBroken', (a) => {
  if (a?.propType !== 'seedSack') return;
  const z = G.zone; if (!z?.act9) return;
  z.map.open([[Math.floor(a.x), Math.floor(a.z)]]);
  seeds9(z, a.x, a.z);
  // (in the Great Fold two sacks come back 30 s after bursting while the fight lasts)
  if (a.sack?.yard === -1) later(30, () => { if (G.zone === z && z.boss && !z.boss.dead && !G.hero.flags.lameRest) a.sack.a = makeSack(z, a.sack); });
});
export function seeds9(z, x, zz) {
  const r = D9(SEEDS9.r), T = D9(SEEDS9.t) + (G.stats?.legs?.has('sieve') ? 1 : 0);
  Audio.sfx('seedSpill', { x, z: zz }); Audio.sfx('break', { x, z: zz, vol: 0.5 });
  ring(x, zz, r, 0xf0d070, 0.9);
  for (let i = 0; i < 70; i++) { const ang = Math.random() * 6.28, d = Math.sqrt(Math.random()) * r; P({ add: false, x: x + Math.sin(ang) * d, y: 0.06, z: zz + Math.cos(ang) * d, vx: 0, vy: 0, vz: 0, life: T, size: 0.07, size1: 0.06, color: Math.random() < 0.6 ? 0xf0d070 : 0xd8b050, alpha: 1, alpha1: 0.6 }); }
  if (!G.hero.flags.seedsSeen) { G.hero.flags.seedsSeen = true; later(0.6, () => emit('toast', t('q.seeds'), 'quest')); }
  if (NET.mode === 'guest') return;
  for (const a of G.actors) {
    if (a.dead || a.removed || a.prop || a.team !== 'foe') continue;
    const d = Math.hypot(a.x - x, a.z - zz);
    if (a.boss) { if (a.kind === 'lame' && d < SEEDS9.bossR + a.radius && !(a.counted ||= new Set()).has(x * 1000 + zz)) { a.counted.add(x * 1000 + zz); emit('lameCounts', a, SEEDS9.bossT); } continue; }
    if (!a.def?.counts || d > r + a.radius * 0.5) continue;
    a.counting = Math.max(a.counting || 0, T * (a.kind === 'kalikBig' ? 0.5 : 1)); a.countN = 0; a.countT = 0; a.dmgTaken = SEEDS9.k;
    if (a.dormant) a.dormant = false;
  }
  emit('seeds9', x, zz, r);
}
// (ai.js countTick floats «ένα», «δύο» over a counter, by turns)
export const countWord = (n) => t(n % 2 ? 'seeds9.two' : 'seeds9.one');

// ---------- Mechanic 3: the Lids ----------
function crackLook(z, it, lidded, snap) {
  it.used = lidded; it.mesh?.userData.setLid?.(lidded);
  const coil = z.lvl?.act9?.coils?.find((q) => q.k === it.k), c = z.L.spots.coils?.find((q) => q.k === it.k);
  if (lidded) { dropLight(z, 'c9_' + it.k); if (coil && snap) coil.setGone(true); if (c) z.map.open(c.cells); }
  else { putLight(z, { x: it.x, y: 1.0, z: it.z, color: 0xffd890, intensity: 22, range: 11, flicker: 0.1, key: 'c9_' + it.k }); if (coil) coil.setGone(false); if (c) z.map.close(c.cells, false); }
}
on('crack9', (it, z) => {
  const pl = G.player; if (!pl || pl.dead || !z?.act9 || it.used) return;
  if (NET.mode === 'guest') return;
  const F = G.hero.flags; F['crack' + it.k] = true; crackLook(z, it, true, false);
  Audio.sfx('stoneCrack', { x: it.x, z: it.z, vol: 0.8 }); shake(0.3); puff(it.x, 0.4, it.z, 14, 0x3a3028, 1.2, 1.2, 1.0);
  // the cave's καλικάντζαροι lie down where they stand: they are home, and asleep (a blow, a loud cast, a hero running by
  // wakes them: ai.js, the sleepers' rule)
  const C = (z.L.caves || []).find((q) => q.k === it.k);
  if (C) for (const a of G.actors) if (isKalik(a) && !a.dead && !a.boss && a.x >= C.x0 && a.x <= C.x1 && a.z >= C.z0 && a.z <= C.z1) layDown9(a);
  // the coil slides away down the passage
  const coil = z.lvl?.act9?.coils?.find((q) => q.k === it.k);
  if (coil) { (z.act9.sinking ||= []).push({ coil, t: 0 }); Audio.sfx('wormRumble', { x: coil.x, z: coil.z }); later(2.6, () => { if (G.zone === z) emit('toast', t('q.coil'), 'quest'); }); }
  const n = cracks9(F);
  emit('toast', t(n >= 3 ? 'crack9.all' : 'crack9.done', n), n >= 3 ? 'big' : 'quest');
  emit('lidded9', it, z, n); writeSave();
});
// a καλικάντζαρος lies down to sleep: dormant, lying, woken by the sleepers' rule (d 3.5 m, a blow, a loud thing near)
export function layDown9(a) {
  if (!a || a.dead || a.boss) return;
  a.dormant = true; a.disguised = false; a.aggro = false; a.state = 'idle'; a.snuffAt = null; a.counting = 0; a.fleeHole = null; a.kx = a.kz = 0;
  a.avatar?.play('die', 1);
  a.slept9 = true;
}

// ---------- the echoes after the act (story.js 'echo') ----------
function echoes9(z) {
  const F = G.hero.flags, S = z.L.spots;
  if (!F.act9 || z.interact.some((it) => it.kind === 'echo')) return;
  if (z.id === 'folds' && S.greatHole && F.lameRest) { const p = z.map.nearestFloor(S.greatHole.x + 3, S.greatHole.z - 4, 3); if (p) echoAt(z, 'lame', p.x, p.z); }
  if (z.id === 'burrows' && S.greatCrack && F.stoicheioRest) { const p = z.map.nearestFloor(S.greatCrack.x + 3, S.greatCrack.z - 3, 3); if (p) echoAt(z, 'stoicheio', p.x, p.z); }
}
// an echo's fight laid out as the first one was (story.js 'echo'), and put back after
export function echo9Set(z, k) {
  if (!z?.act9) return;
  if (k === 'lame') { for (const it of z.act9.roosters) { it.used = true; it.ready = false; it.rooster.setAwake(false); } return; }
  for (const it of z.act9.sides) { it.used = true; it.lidded = false; it.mesh?.userData.setLid?.(false); putLight(z, { x: it.x, y: 0.8, z: it.z, color: 0xffd890, intensity: 12, range: 7, flicker: 0.12, key: 's9_' + it.k }); }
  const g = z.act9.great; if (g) { g.used = true; g.mesh?.userData.setLid?.(false); putLight(z, { x: g.crack.x, y: 1.0, z: g.crack.z, color: 0xffe0a0, intensity: 26, range: 13, flicker: 0.1, key: 'g9' }); }
}
export function echo9Clear(z, k) {
  if (!z?.act9 || k !== 'stoicheio') return;
  for (const it of z.act9.sides) { it.used = true; it.lidded = true; it.mesh?.userData.setLid?.(true); dropLight(z, 's9_' + it.k); }
  const g = z.act9.great; if (g) { g.used = true; g.mesh?.userData.setLid?.(true); dropLight(z, 'g9'); }
}

// ---------- the bosses' world side (ai.js LAME and STOICHEIO ask by the bus) ----------
// a rooster of the Great Fold is ready for the hand (k: 1-3); its crow: the Lame One cowers, his callers flee
on('lameRoosterReady', (k) => {
  const z = G.zone, it = z?.act9?.roosters?.find((q) => q.k === k); if (!it) return;
  it.ready = true; it.used = false; it.rooster.setAwake(true);
  emit('toast', t(k === 3 ? 'rooster9.dawn' : 'rooster9.ready'), 'quest'); ring(it.x, it.z, 3, 0xffd890, 1.0);
});
on('rooster9', (it, z) => {
  if (!z?.act9 || G.zone !== z || it.used) return;
  it.used = true; it.ready = false; it.rooster.setAwake(false);
  (z.act9.flaps ||= []).push({ r: it.rooster, t: 0 });
  crowFx(z, it);
  if (NET.mode !== 'guest') scatter(z, it.x, it.z, 40);
  emit('lameCrow', it.k);
});
// the side cracks open to the hand while the Stoicheio lives (and the Great Crack at its floor)
on('stoicheioWake', () => { const z = G.zone; for (const it of z?.act9?.sides || []) if (!it.lidded) it.used = false; });
on('side9', (it, z) => {
  if (!z?.act9 || G.zone !== z || it.lidded) return;
  it.lidded = true; it.used = true; it.mesh?.userData.setLid?.(true); dropLight(z, 's9_' + it.k);
  Audio.sfx('stoneCrack', { x: it.x, z: it.z, vol: 0.7 }); shake(0.25); puff(it.x, 0.4, it.z, 10, 0x3a3028, 1, 1, 1);
  const n = (z.act9.sides || []).filter((q) => q.lidded).length;
  if (z.act9.fightAtmos) setAtmosphere(mixAtmos(ATMOS.burrowsFight, { ...ATMOS.burrowsDark, zoom: 1.2 }, n / 4));
  emit('sideLidded', it.k, n);
});
on('stoicheioFloor', () => { const z = G.zone, g = z?.act9?.great; if (g) { g.used = false; ring(g.x, g.z, 5, 0xffe0a0, 1.2); emit('toast', t('great9.bare'), 'quest'); } });
on('great9', (it, z) => {
  if (!z?.act9 || G.zone !== z) return;
  it.used = true; it.mesh?.userData.setLid?.(true); dropLight(z, 'g9');
  for (const s of z.act9.sides) { s.used = true; s.lidded = true; s.mesh?.userData.setLid?.(true); dropLight(z, 's9_' + s.k); }
  Audio.sfx('stoneCrack', { x: it.x, z: it.z }); shake(0.4); ring(it.x, it.z, 14, 0x403020, 1.2);
});
// the boss rests: the Lame One dives into the Great Hole at dawn; the Stoicheio sleeps round the Great Crack
on('bossRest', (kind, a) => {
  const z = G.zone; if (!z?.act9 || a?.echo) return;
  if (kind === 'lame') { const h = z.L.spots.greatHole; if (h && a) a.runHole = { x: h.x, z: h.z }; scatter(z, z.L.spots.arena.x, z.L.spots.arena.z, 60); setAtmosphere(ATMOS.foldsDawn); for (const it of z.act9.roosters) { it.used = true; it.ready = false; it.rooster.setAwake(false); } Audio.mood({ rest: 1 }); later(9, () => { Audio.mood({ rest: 0 }); if (G.zone?.id === 'folds') Audio.music('folds'); }); }
  if (kind === 'stoicheio') { if (a) a.sinkRest = true; z.act9.fightAtmos = false; Audio.mood({ rest: 1 }); later(10, () => { Audio.mood({ rest: 0 }); if (G.zone?.id === 'burrows') Audio.music('burrows'); }); }
});
// (co-op, on a guest: what the host's snapshot says of the fights: the roosters ready, the side cracks lidded, the Great
// Crack bare; a raid's hearth burning while it lasts)
export function guest9(z, c9) {
  if (!z?.act9) return;
  const [rk, , rr, sl, gb] = c9;
  for (const it of z.act9.hearths || []) { if (it.k === rk && !it.awake) { const m = it.mesh; m?.userData.setLit?.(true); m?.userData.setRank?.(3); it.used = true; } it.ring?.userData.set?.(it.k === rk, (c9[1] || 0) / 20, G.time || 0); }
  for (const it of z.act9.roosters || []) { const on = !!(rr & (1 << it.k)); if (on !== !!it.ready) { it.ready = on; it.used = !on; it.rooster.setAwake(on); } }
  const up = G.actors.some((a) => a.kind === 'stoicheio' && !a.dead);
  for (const it of z.act9.sides || []) { const on = !!(sl & (1 << it.k)); if (on && !it.lidded) { it.lidded = true; it.used = true; it.mesh?.userData.setLid?.(true); dropLight(z, 's9_' + it.k); } else if (!on && !it.lidded) it.used = !up; }
  const g = z.act9.great; if (g) g.used = !gb;
}
// (co-op: the act as the host's flags have it, laid on this page's zone again: net/coop.js presenceAgain)
export function act9Presence(z) {
  if (!z?.act9) return;
  const F = G.hero.flags;
  if (z.id === 'folds') { for (const it of z.act9.hearths) if (!z.act9.raid || z.act9.raid.it !== it) hearthLook(z, it, !!F[hutKey(it.hut)]); return; }
  for (const it of z.act9.cracks) if (!!F['crack' + it.k] !== !!it.used) crackLook(z, it, !!F['crack' + it.k], true);
}
void THREE; void number; void clamp;
