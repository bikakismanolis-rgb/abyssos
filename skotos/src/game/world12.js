// Act XII's world (docs/act12-contract.md §1-2, §6-10, §12-13): the Almond Terraces and Winterfold as the flags have them, the
// act's one verb (every dodge rings the bells: ring12) and what it reaches, the mask, the sleeping fields, the heralds in their
// folds, the laden firs, the Nine Sleepyheads, the Bear's drum, mirror and mask and Old Winter's trees and branch for the two
// fights (ai.js ARKOUDA, CHEIMONAS drive them by the bus), the echoes. Drowsiness is drowse12.js's.
// world.js calls act12Zone (once, when the zone is built), act12Enter (every entry), act12Tick (every frame in the zone) and
// almondPath (Whitecliff, built and entered); this file imports world.js's helpers and uses them only at run time.
import { G, later, standing, fighting } from './state.js';
import { R, setAtmosphere, shake } from '../gfx/gfx.js';
import { ATMOS, mixAtmos } from '../world/atmos.js';
import { ring, glowBurst, puff, P, teleCircle, killTele, setAmbient } from '../gfx/fx.js';
import { spawnNpc, dressNpc12, heroMask12 } from './actors.js';
import { damage } from './combat.js';
import { emit, on } from '../ui/bus.js';
import Audio from '../audio/audio.js';
import { t } from '../i18n/i18n.js';
import { writeSave } from './save.js';
import { NET, heroes } from '../net/state.js';
import { touch, takeExit, echoAt } from './world.js';
import { setWake12, clearWake12, setThaw, WIND, setTown12, whiteTown12 } from '../world/build.js';
import { tick12, petals12, crocusMesh } from '../world/build12.js';
import { nap12, napAdd12, napTick12, NAP12 } from './drowse12.js';
import { sunEnter, sunTick } from './sun7.js';
import { refreshStats } from './stats.js';
import { rand, clamp, angleTo } from '../core/util.js';

// the bells, the laden firs, the mask (contract §6-7, first pass)
export const BELLS12 = { r: 5.5, tree: 4.6, fir: 3.8, loud: 9, boss: { r: 6.5, stagger: 0.8, take: 1.2, t: 3, again: 12 }, crack: { r: 5.5, t: 6, take: 1.4 }, packed: 0.35, yard: 3 };
export const FIR12 = { tell: 0.6, r: 3.0, foe: 22, daze: 1.6, hero: 4, again: 22, elite: 0.5 };
export const MASK12 = { quiet: 5, see: 3.4, bird: 11, cry: 14, hit: 1.6, window: 0.3, far: 16 };
export const fields12 = (F = G.hero.flags) => [1, 2, 3].filter((k) => F['field12_' + k]).length;
export const heralds12 = (F = G.hero.flags) => [1, 2, 3].filter((k) => F['wake12_' + k]).length;
export const naps12 = (F = G.hero.flags) => { let n = 0; for (let k = 1; k <= 9; k++) if (F['nap12_' + k]) n++; return n; };
const done12 = (F = G.hero.flags) => !!F.act12 || (G.hero.act12 ?? -1) >= 0;
const hazard = (z, x, zz) => ({ x, z: zz, team: 'hazard', def: {}, level: z.level, radius: 0.5 });
const show = (z, m) => { if (!m) return m; z.extra.push(m); if (G.zone === z) R.scene.add(m); return m; };
const hide = (z, m) => { if (!m) return; const i = z.extra.indexOf(m); if (i >= 0) z.extra.splice(i, 1); m.parent?.remove(m); };
const resting = (F, kind) => (kind === 'arkouda' ? !!(F.bearRest || F.arkoudaRest) : !!(F.winterRest || F.cheimonasRest));
const anim = (z, dur, fn) => { z.act12.anims.push({ t: 0, dur, fn }); fn(0); };
const wakeBy = (z, it) => z.map.nearestFloor(it.x, it.z + 1.6, 3);
const tellOnce = (flag, key, d = 0.3) => { const F = G.hero.flags; if (F[flag]) return; F[flag] = true; later(d, () => emit('toast', t(key), 'quest')); };
const live = (h) => h && !h.dead && !h.removed;

// ---------- the way in: the Almond Path out of Whitecliff, there from the hook (quest 80) on ----------
export function almondPath(z) {
  const L = z?.L, h = G.hero; if (!L || L.exits.some((e) => e.to === 'almonds')) return;
  if (!(h.quest >= 80 || h.flags.call12 || done12(h.flags))) return;
  const sp = L.spots.almondPath || { x: 57.8, z: 27.3 }, p = z.map.nearestFloor(sp.x, sp.z, 6); if (!p) return;
  const e = { x: p.x, z: p.z, to: 'almonds', label: 'exit.almonds', act12: true };
  L.exits.push(e); z.interact.push({ kind: 'exit', to: e.to, x: e.x, z: e.z, r: 2.4, prompt: e.label, use: () => takeExit(z, e) });
}
on('quest', () => { const z = G.zone; if (z?.id === 'town') almondPath(z); });
// Whitecliff on every entry (world.js, after its own look; true: the sky is this act's, no aurora): from Act XI's end to this
// one's, midday and snow over everything (the hook comes a moment after she is in); the first time home after it, morning
export function townSnow12(z) {
  const h = G.hero, F = h.flags, fin = done12(F), on1 = !fin && (h.quest >= 80 || !!F.call12 || (h.quest === 79 && ((h.act11 ?? -1) >= 0 || !!F.act11)));
  setTown12(on1 ? 1 : 0); if (!on1 && !(fin && !F.home12 && h.quest === 87)) return false;
  if (on1) { whiteTown12(z.lvl?.group); WIND.uSnow.value = 1; }
  setAtmosphere(ATMOS[on1 ? 'townSnow' : 'townMorning']); setAmbient(on1 ? 'townSnow' : 'almondsDay'); return true;
}

// ---------- building a zone (once) ----------
// where each boss waits (and its echo rises: story.js 'echo')
export function bossAt12(z, kind) {
  const S = z?.L?.spots, A = S?.arena; if (!A) return null;
  if (kind === 'cheimonas') { const s = S.seat || A; return z.map.nearestFloor(s.x, s.z - 2.6, 4) || { x: A.x, z: A.z }; }
  return z.map.nearestFloor(A.x, A.z + 3, 4) || { x: A.x, z: A.z };
}
// a person of the act at a spot, one of each at a time (key), talking as `kind`; spec null takes them away
function person(z, key, N, kind, look) {
  const A = z.act12, was = A.npcs[key];
  if (was && !N) { was.a.remove(); const i = z.actors.indexOf(was.a); if (i >= 0) z.actors.splice(i, 1); const j = z.interact.indexOf(was.it); if (j >= 0) z.interact.splice(j, 1); delete A.npcs[key]; return null; }
  if (!N) return null;
  if (was) { was.a.x = was.it.x = N.x; was.a.z = was.it.z = N.z; was.a.home = was.a.rot = N.rot ?? 0; was.a.npcSpeed = 0; was.go = null; return was.a; }
  let a = null; try { a = spawnNpc(look || 'villager0', N.x, N.z, N.rot ?? 0, { idle: N.idle }); } catch (e) { try { a = spawnNpc('villager', N.x, N.z, N.rot ?? 0); } catch (e2) { return null; } }
  a.home = N.rot ?? 0; a.npc = kind; dressNpc12(kind, a);
  if (G.zone !== z) a.avatar?.group.parent?.remove(a.avatar.group);
  z.actors.push(a); const it = { kind: 'npc', npc: kind, actor: a, x: N.x, z: N.z, r: 2.4, prompt: 'talk', use: () => emit('talk', kind, a) }; z.interact.push(it);
  A.npcs[key] = { a, it, go: null };
  return a;
}
// where the act's people stand, as the flags have it: Morfo by her fire, then by the drum while the Bear dances, then with
// Argyris at Winterfold's fire; after the act both at her fire with the band about them
function people(z) {
  const F = G.hero.flags, S = z.L.spots, N = S.npcs || {}, fin = done12(F), bear = resting(F, 'arkouda');
  if (z.id === 'almonds') {
    const rim = S.drum ? z.map.nearestFloor(S.drum.x + (S.drum.x > S.arena.x ? -1.7 : 1.7), S.drum.z - 1.2, 3) : null;
    // (his mask just off, she is on her way to him and he kneels there: both stay as they are until this page leaves the zone)
    if (bear && !fin && z.act12.met) return;
    person(z, 'morfo', !bear || fin ? (fields12(F) >= 3 && !bear && rim ? { ...rim, rot: angleTo(rim.x, rim.z, S.arena.x, S.arena.z) } : N.morfo) : null, 'morfo', 'villager2');
    person(z, 'argyris', fin && N.morfo ? { x: N.morfo.x + 0.4, z: N.morfo.z + 1.7, rot: 1.6 } : null, 'argyris', 'villager1');
    (N.band || []).forEach((b, i) => person(z, 'band' + i, bear ? b : null, 'band12', i % 2 ? 'villager1' : 'villager0'));
  }
  if (z.id === 'winterfold') { person(z, 'argyris', fin ? null : N.argyris, 'argyris', 'villager1'); person(z, 'morfo', fin ? null : N.morfo2, 'morfo', 'villager2'); }
}
// (someone walking to a place: Morfo to her man)
export function walk12(z, key, x, zz, then, v = 2.1) { const p = z?.act12?.npcs[key]; if (!p) { then?.(); return; } p.go = { x, z: zz, then, t: 0, v }; }
function walkers(z, dt) {
  for (const k in z.act12.npcs) { const p = z.act12.npcs[k], g = p.go; if (!g) continue; const a = p.a, dx = g.x - a.x, dz = g.z - a.z, d = Math.hypot(dx, dz); g.t += dt; if (d < 0.25 || g.t > 14) { a.npcSpeed = 0; a.home = a.rot; p.go = null; g.then?.(); continue; } const v = Math.min(d, dt * g.v); a.x += (dx / d) * v; a.z += (dz / d) * v; p.it.x = a.x; p.it.z = a.z; a.home = a.rot = Math.atan2(dx, dz); a.npcSpeed = g.v; }
}
export function act12Zone(z) {
  const S = z.L.spots, P12 = z.lvl?.act12 || {}, F = G.hero.flags;
  z.cells = true;
  const A = z.act12 = { clock: 0, fields: [], heralds: [], naps: [], firs: [], drum: null, mirror: null, mask: null, trees: [], branch: null, npcs: {}, anims: [], warm: [], steps: null, hush: null, thaw: 0, sky: null };
  if (z.id === 'almonds') {
    // the three sleeping fields: the old tree's touch waits for its four young ones to be rung open (§8)
    for (const f of S.fields || []) {
      const it = { kind: 'field12', k: f.k, x: f.x, z: f.z, r: 3.0, prompt: 'field12.wake', used: true, look: P12.fields?.find((q) => q.k === f.k), young: f.trees.map((q) => ({ i: q.i, x: q.x, z: q.z, on: false })), done: !!F['field12_' + f.k] };
      it.use = () => { if (it.used) return; touch(1.8, it, 1.6, () => emit('field12', it, z), { take: false }); };
      A.fields.push(it); z.interact.push(it);
    }
    // the Dancing Ground (§9): Morfo's drum and the mirror, readied one a phase; his mask goes where he goes
    const D = S.drum, M = S.mirror;
    if (D) { const it = A.drum = { kind: 'drum12', k: 1, x: D.x, z: D.z, r: 2.6, prio: 1, prompt: 'drum12.beat', used: true, ready: false, look: P12.drum }; it.use = () => { if (it.used || !it.ready) return; touch(1.5, it, 0.9, () => emit('drum12', it, z), { take: false }); }; z.interact.push(it); }
    if (M) { const it = A.mirror = { kind: 'mirror12', k: 2, x: M.x, z: M.z, r: 2.6, prio: 1, prompt: 'mirror12.show', used: true, ready: false, look: P12.mirror }; it.use = () => { if (it.used || !it.ready) return; touch(1.5, it, 1.6, () => emit('mirror12', it, z), { take: false }); }; z.interact.push(it); }
    { const it = A.mask = { kind: 'maskK', x: S.arena?.x ?? 0, z: S.arena?.z ?? 0, r: 3.4, prio: 1, prompt: 'maskK.take', used: true }; it.use = () => { if (it.used) return; touch(2.0, it, 1.5, () => emit('maskK', it, z), { take: true, tough: true }); }; z.interact.push(it); }
    if (S.upPath && !z.L.exits.some((e) => e.to === 'winterfold')) {
      const p = z.map.nearestFloor(S.upPath.x, S.upPath.z - 1, 3) || S.upPath, e = { x: p.x, z: p.z, to: 'winterfold', label: 'exit.winterfold', locked: 'bearRest', act12: true };
      z.L.exits.push(e); z.interact.push({ kind: 'exit', to: e.to, x: e.x, z: e.z, r: 2.6, prompt: e.label, locked: e.locked, use: () => takeExit(z, e) });
    }
    if (S.arena && !resting(F, 'arkouda')) { const p = bossAt12(z, 'arkouda'); z.bossSpot = { kind: 'arkouda', x: p.x, z: p.z }; }
  }
  if (z.id === 'winterfold') {
    for (const f of S.folds || []) {
      const h = f.herald, it = { kind: 'herald12', k: f.k, x: h.x, z: h.z, r: 2.6, prompt: 'herald12.wake.' + f.k, used: !!F['wake12_' + f.k], look: P12.heralds?.find((q) => q.k === f.k) };
      it.use = () => { if (it.used) return; touch(2.2, it, 1.3, () => emit('herald12', it, z), { take: false }); };
      A.heralds.push(it); z.interact.push(it);
    }
    A.firs = (S.firs || []).map((f, i) => ({ i, k: f.k, x: f.x, z: f.z, load: 1, t: 0, falling: false }));
    // Winter's Yard (§10): the two almond trees the fight readies (three rings of the bells open one), and the branch
    for (const q of S.yardTrees || []) A.trees.push({ k: q.k, x: q.x, z: q.z, n: 0, ready: false, open: false, look: P12.yardTrees?.[q.k - 1] });
    { const it = A.branch = { kind: 'branchK', x: S.arena?.x ?? 0, z: S.arena?.z ?? 0, r: 3.2, prio: 1, prompt: 'branchK.give', used: true }; it.use = () => { if (it.used) return; touch(2.0, it, 1.9, () => emit('branchK', it, z), { take: false, tough: true }); }; z.interact.push(it); }
    if (S.arena && !resting(F, 'cheimonas')) { const p = bossAt12(z, 'cheimonas'); z.bossSpot = { kind: 'cheimonas', x: p.x, z: p.z }; }
  }
  // the Nine Sleepyheads (§8): five on the Terraces (k 1-5), four in Winterfold (k 6-9); shut until she wears the bells
  for (const s of S.naps || []) {
    const it = { kind: 'sleepy12', k: s.k, x: s.x, z: s.z, r: 2.4, prompt: 'sleepy12.wake', promptArgs: ['sleepy12.name.' + s.k], used: true, shut: true, look: P12.naps?.find((q) => q.k === s.k) };
    it.use = () => { if (it.used) return; if (it.shut) { const pl = G.player; if (pl && !((pl.shut12 || 0) > G.time)) { pl.shut12 = G.time + 4; emit('toast', t('sleepy12.shut'), 'quest'); Audio.sfx('denied', { vol: 0.5 }); } return; } touch(1.6, it, 0.4, () => emit('sleepy12', it, z), { take: false }); };
    A.naps.push(it); z.interact.push(it); napLook(it, false);
  }
}

// ---------- every entry: the zone as the flags have it ----------
export function act12Enter(z) {
  const F = G.hero.flags, S = z.L.spots, A = z.act12, fin = done12(F);
  if (fin && NET.mode !== 'guest') for (const m of z.actors) if (m.def?.mummer && !m.dead && !m.removed && !m.echo) { m.dead = true; m.hp = 0; m.remove(); }
  for (const a of A.anims) a.fn(1);
  A.anims.length = 0; A.hush = null; A.sky = A.skyNow = null; A.steps = null; A.met = false; A.was = { bear: resting(F, 'arkouda'), winter: resting(F, 'cheimonas') };
  for (const a of z.actors) if (a.crackT12 || a.pinT12) a.crackT12 = a.ringT12 = a.ringAgain12 = 0;
  A.warm = []; if (S.fire) A.warm.push({ x: S.fire.x, z: S.fire.z, r: 5 });
  // (a fight she fell in, or left, goes on where it was: the boss keeps its life, so what it had made ready stays ready, a
  // tree rung open stays open, and at its floor what ends it stays bare to the hand)
  const b = z.boss, floored = (k) => !!(b && b.kind === k && !b.dead && b.floored), fight = (k) => fighting(z, k);
  clearWake12(); setThaw(fin ? (z.id === 'almonds' ? 0.84 : 0.6) : 0, true);
  const c = S.camp; if (c) z.checkpoint = z.map.nearestFloor(c.x, c.z + 4, 3);
  if (z.id === 'almonds') {
    setAtmosphere(ATMOS[fin ? 'almondsDay' : 'almonds']); setAmbient(fin ? 'almondsDay' : 'almonds'); z.lvl?.act12?.setSpring?.(fin);
    for (const it of A.fields) fieldLook(z, it, !!F['field12_' + it.k]);
    for (const q of z.lvl?.act12?.trees || []) if (!q.ref?.field) q.setBloom(fin ? 1 : 0);
    if (!fight('arkouda')) for (const it of [A.drum, A.mirror]) if (it) { it.used = true; it.ready = false; it.look?.setReady?.(false); }
    if (A.mask) { A.mask.used = !floored('arkouda'); G.maskKBare = !A.mask.used; } G.branchKBare = false;
    for (const it of A.fields) if (it.done) z.checkpoint = wakeBy(z, it) || z.checkpoint;
  }
  if (z.id === 'winterfold') {
    const rest = resting(F, 'cheimonas'), on1 = fight('cheimonas'), open = A.trees.filter((q) => q.open).length;
    A.sky = on1 ? (open >= 2 ? 'winterfold2' : open ? 'winterfold1' : 'winterfoldFight') : rest ? 'winterfoldDay' : 'winterfold'; A.skyNow = ATMOS[A.sky];
    setAtmosphere(A.skyNow); setAmbient(rest ? 'winterfoldDay' : 'winterfold');
    for (const it of A.heralds) heraldLook(it, !!F['wake12_' + it.k], false);
    for (const f of A.firs) { f.load = fin ? 0 : 1; f.t = 0; f.falling = false; z.lvl?.act12?.firs?.setLoad(f.i, f.load); }
    // (an echo called and not yet roused: his two trees are bare again, echo12Set; open, the fight would have no stops)
    const bare = standing(z, 'cheimonas') || !rest;
    for (const q of A.trees) { if (!on1) { q.ready = false; q.n = bare ? 0 : BELLS12.yard; q.open = !bare; } q.look?.setBloom(q.open ? 1 : q.n / BELLS12.yard); if (q.open) A.warm.push({ x: q.x, z: q.z, r: 4 }); }
    if (A.branch) { A.branch.used = !floored('cheimonas'); G.branchKBare = !A.branch.used; } G.maskKBare = false;
    z.lvl?.act12?.flock?.setAwake(rest);
    for (const it of A.heralds) if (it.used) z.checkpoint = wakeBy(z, it) || z.checkpoint;
  }
  for (const it of A.naps) napLook(it, false);
  Audio.mood({ spring: fin || (z.id === 'winterfold' && resting(F, 'cheimonas')) ? 1 : 0 });
  people(z); echoes12(z); sunEnter(z);
}
on('quest', () => { const z = G.zone; if (z?.act12) { for (const it of z.act12.naps) napLook(it, false); people(z); } });

// ---------- every frame ----------
export function act12Tick(z, dt) {
  const A = z.act12; if (!A) return;
  const pl = G.player, F = G.hero.flags;
  A.clock += dt;
  if (z.id === 'almonds') sunTick(z, dt);
  tick12(z.lvl?.act12, dt, R.cam.x, R.cam.z);
  for (const a of A.anims) { a.t += dt; a.fn(clamp(a.t / a.dur, 0, 1)); }
  if (A.anims.length) A.anims = A.anims.filter((a) => a.t < a.dur);
  firsTick(z, dt); walkers(z, dt); maskTick(z, dt);
  // (what the ring left on the foes runs down: a cracked Snowman packs again; a boss may be staggered again)
  for (const a of z.actors) { if (a.crackT12 > 0) a.crackT12 = Math.max(0, a.crackT12 - dt); if (a.ringT12 > 0) a.ringT12 = Math.max(0, a.ringT12 - dt); if (a.ringAgain12 > 0) a.ringAgain12 = Math.max(0, a.ringAgain12 - dt); }
  if (A.hush && (A.hush.t -= dt) <= 0) A.hush = null;
  const w = pl && A.warm.some((q) => Math.hypot(q.x - pl.x, q.z - pl.z) < q.r);
  napTick12(dt, { warm: w, hush: !!(A.hush && !w && inHush(pl)), drift: z.id === 'winterfold' && !resting(F, 'cheimonas') });
  // (Morfo by the drum watches him dance: no word of hers, and no prompt of hers over the drum's, while the fight is on)
  if (z.id === 'almonds' && A.npcs.morfo) A.npcs.morfo.it.used = up12(z);
  // the thing she takes from a boss at its floor stays at its side
  const b = z.boss, follow = z.id === 'almonds' ? A.mask : A.branch; if (follow && b && !b.dead && !b.removed && (b.kind === 'arkouda' || b.kind === 'cheimonas')) { follow.x = b.x; follow.z = b.z; }
  // Winter walking away: a crocus in each footprint
  if (A.steps) { const S = A.steps, m = S.a; if (!m || m.removed || S.n > 40) A.steps = null; else if (Math.hypot(m.x - S.x, m.z - S.z) > 1.15) { S.x = m.x; S.z = m.z; S.n++; const c = show(z, crocusMesh()); c.position.set(m.x + rand.range(-0.25, 0.25), 0, m.z); c.rotation.y = rand.range(0, 6.28); c.scale.setScalar(0.01); anim(z, 0.9, (u) => c.scale.setScalar(Math.max(0.01, u * u * (3 - 2 * u)) * 1.5)); } }
}
const inHush = (h) => { const q = G.zone?.act12?.hush; return !!(q && h && Math.hypot(h.x - q.x, h.z - q.z) < q.r); };

// ---------- Mechanic 1: the Bells (§6) ----------
// a dodge in the act's zones, once she has the belt (skills.js): the ring where it ends (a blink) or at its middle (a roll)
export function dodged12(kind) {
  const F = G.hero.flags; if (!G.zone?.act12 || !(F.bells12 || done12(F))) return;
  later(kind === 'blink' ? 0.04 : 0.2, () => { const pl = G.player; if (pl && !pl.dead && G.zone?.act12) ring12(pl.x, pl.z, pl); });
}
// the ring at (x, z), by a hero: her own page draws it and takes her drowsiness; the world's side is the host's (a guest's
// ring goes to it, net/coop.js 'ringGuest12')
export function ring12(x, zz, by) {
  const z = G.zone, A = z?.act12, pl = G.player; if (!A) return;
  // (in Winter's hush the bells are dumb: no ring at all)
  if (inHush({ x, z: zz })) { if (by === pl) { Audio.sfx('hush12', { x, z: zz, vol: 0.35 }); tellOnce('hushSeen12', 'hush12.first'); } return; }
  ringLook12(x, zz, by === pl);
  if (by === pl) { napAdd12(-NAP12.ring); tellOnce('bellSeen12', 'bell12.first'); }
  emit('ring12', x, zz, by);
  // (a guest's: told to the host, net/coop.js; the host's monsters on this page keep her ring's clocks for the look of her blows)
  if (NET.mode === 'guest') { if (by !== pl) return; emit('ringGuest12', x, zz); for (const a of z.actors) if (a.puppet && !a.dead) { const d = Math.hypot(a.x - x, a.z - zz); if (a.def.packed12 && d < BELLS12.crack.r) a.crackT12 = BELLS12.crack.t; if (a.boss && d < BELLS12.boss.r && !(a.ringAgain12 > 0)) { a.ringAgain12 = BELLS12.boss.again; a.ringT12 = BELLS12.boss.t; } } return; }
  reach12(z, x, zz, by);
}
function ringLook12(x, zz, own) {
  ring(x, zz, BELLS12.r, 0xffd890, 0.7); Audio.sfx('bells12', { x, z: zz, vol: own ? 0.75 : 0.5 });
  for (let i = 0; i < 9; i++) { const a = Math.random() * 6.283; P({ x: x + Math.cos(a) * 0.5, y: 0.9, z: zz + Math.sin(a) * 0.5, vx: Math.cos(a) * 3.4, vy: 1.2, vz: Math.sin(a) * 3.4, life: 0.55, size: 0.09, size1: 0.02, color: 0xffe2a0, color1: 0xd09030, drag: 1.4 }); }
}
// a guest's bells, rung on the host by its stand-in (mark: net/coop.js: the look of it goes to the others, she has seen it)
export function ringFrom12(x, zz, by, mark) {
  const z = G.zone, A = z?.act12; if (!A || inHush({ x, z: zz })) return;
  mark(() => ringLook12(x, zz, false)); emit('ring12', x, zz, by); reach12(z, x, zz, by);
}
export function reach12(z, x, zz, by) {
  const A = z.act12, near = (p, r) => Math.hypot(p.x - x, p.z - zz) < r;
  // a field's young almond trees, one ring each; the four open, the old one is bare to the hand
  for (const it of A.fields) if (!it.done) for (const q of it.young) if (!q.on && near(q, BELLS12.tree)) { q.on = true; bloom(z, it.look?.young?.[q.i - 1], 0, 1, 1.1); const n = it.young.filter((v) => v.on).length; emit('bloom12', it, q, n); if (n >= 4) { it.used = false; ring(it.x, it.z, 5, 0xffc8d8, 1.2); emit('toast', t('field12.ready'), 'quest'); } else emit('toast', t('field12.tree', n), 'quest'); }
  // a yard tree the fight has readied: three rings open it
  for (const q of A.trees) if (q.ready && !q.open && near(q, BELLS12.tree + 0.6) && !(q.cool > G.time)) { q.cool = G.time + 0.6; q.n++; bloom(z, q.look, (q.n - 1) / BELLS12.yard, q.n / BELLS12.yard, 0.8); emit('tree12', q.k, q.n); if (q.n >= BELLS12.yard) { q.open = true; q.ready = false; A.warm.push({ x: q.x, z: q.z, r: 4 }); emit('cheimonasTree', q.k, q); } }
  for (const f of A.firs) if (f.load > 0.95 && !f.falling && near(f, BELLS12.fir)) shakeFir(z, f, by);
  // packed snow cracks, a boss loses its step, and whoever sleeps in earshot wakes
  for (const a of z.actors) {
    if (a.team !== 'foe' || a.dead || a.removed || a.hidden) continue;
    if (a.def.packed12 && near(a, BELLS12.crack.r)) { if (!(a.crackT12 > 0)) { puff(a.x, 1.2, a.z, 8, 0xf2f6fc, 1.1, 1.1, 0.8); Audio.sfx('stoneCrack', { x: a.x, z: a.z, vol: 0.45 }); } a.crackT12 = BELLS12.crack.t; tellOnce('snowmanSeen12', 'snowman12.crack'); }
    if (a.boss && a.awake && near(a, BELLS12.boss.r) && !(a.ringAgain12 > 0) && (a.kind === 'arkouda' || a.kind === 'cheimonas')) { a.ringAgain12 = BELLS12.boss.again; a.ringT12 = BELLS12.boss.t; emit('rungBoss12', a, by); }
  }
  emit('loud', x, zz, BELLS12.loud, by);
}
// (on a guest's page its sound and its glow come with the host's)
function bloom(z, tree, u0, u1, dur) { if (!tree) return; const T = tree.top; petals12(T.x, T.y, T.z, 26, 1.1 * tree.s); if (NET.mode !== 'guest') { Audio.sfx('bloom12', { x: tree.x, z: tree.z, vol: 0.8 }); glowBurst(tree.x, 2.2, tree.z, 0xffd0dc, 12, 2, 0.3, 0.7); } anim(z, dur, (u) => tree.setBloom(u0 + (u1 - u0) * u)); }

// ---------- the laden firs (§6): a ring shakes one, its snow falls on whoever stands under it ----------
export function shakeFir(z, f, by) {
  const fs = z.lvl?.act12?.firs, tell = FIR12.tell, guest = NET.mode === 'guest'; f.falling = true;
  // (on a guest's page the telegraph, the sounds and the ring come with the host's: here the tree itself, and its snow)
  const te = guest ? null : teleCircle(f.x, f.z, FIR12.r, tell, 0xcfe4ff); if (!guest) Audio.sfx('snowLoad12', { x: f.x, z: f.z, vol: 0.5 });
  anim(z, tell + 0.35, (u) => fs?.shake(f.i, u)); tellOnce('firSeen12', 'fir12.first', 0.8); emit('fir12', f);
  later(tell, () => {
    f.load = 0; f.t = FIR12.again; f.falling = false; if (G.zone !== z || !z.act12) return; if (!guest) { killTele(te); Audio.sfx('snowLoad12', { x: f.x, z: f.z, vol: 1 }); ring(f.x, f.z, FIR12.r, 0xeaf2ff, 0.5); }
    if (Math.hypot((G.player?.x ?? 0) - f.x, (G.player?.z ?? 0) - f.z) < 12) shake(0.18);
    for (let i = 0; i < 26; i++) { const a = Math.random() * 6.283, u = Math.random() * FIR12.r; P({ add: false, x: f.x + Math.cos(a) * u, y: 1.6 + Math.random() * 1.6, z: f.z + Math.sin(a) * u, vx: Math.cos(a) * 1.4, vy: -2.5, vz: Math.sin(a) * 1.4, life: 0.9, size: 0.4 + Math.random() * 0.4, size1: 1.0, color: 0xf4f8ff, alpha: 0.8, alpha1: 0, drag: 1 }); }
    if (guest) return;
    for (const a of z.actors) { if (a.team !== 'foe' || a.dead || a.removed || a.hidden || a.prop || a.under || Math.hypot(a.x - f.x, a.z - f.z) > FIR12.r + (a.radius || 0.5) * 0.5) continue; if (a.boss) { if (!(a.ringAgain12 > 0)) { a.ringAgain12 = BELLS12.boss.again; a.ringT12 = BELLS12.boss.t; emit('rungBoss12', a, by); } continue; } damage(by || hazard(z, f.x, f.z), a, a.hpMax * (FIR12.foe / 100) * (a.elite || a.def.big ? FIR12.elite : 1), { pure: true, quiet: true, stun: FIR12.daze }); }
    for (const p of heroes()) if (live(p) && Math.hypot(p.x - f.x, p.z - f.z) < FIR12.r) damage(hazard(z, f.x, f.z), p, 1, { share: FIR12.hero, pure: true, nap: NAP12.fir, slow: { t: 1, k: 0.5 } });
  });
}
function firsTick(z, dt) { const A = z.act12, fs = z.lvl?.act12?.firs; if (!A.firs.length || done12()) return; for (const f of A.firs) if (!f.falling && f.load < 1) { f.t -= dt; if (f.t < 4) { f.load = Math.min(1, 1 - Math.max(0, f.t) / 4); fs?.setLoad(f.i, f.load); } } }

// ---------- Mechanic 2: the Mask (§7) ----------
export const masked12 = (h) => !!(h && h.mask12 && G.zone?.act12);
// how far off a foe notices this hero (ai.js aggroCheck): the mask passes her for one of theirs; a Magpie is not fooled
export const sight12 = (a, h) => (a.def.sees12 ? MASK12.bird : masked12(h) && !a.boss ? MASK12.see : 13);
function unmask(h, why) { if (!h?.mask12) return; h.mask12 = false; if (h !== G.player) return; Audio.sfx('maskOff12', { vol: 0.6 }); heroMask12(h, false); emit('mask12', false, why); }
// a blow of hers about to land (combat.js damage; this page's own hero): what the mask adds to it, and the mask is off
export function strike12(h) { if (!G.zone?.act12 || !h) return 1; h.quiet12 = 0; if (h.mask12) { unmask(h, 'strike'); h.mask12T = MASK12.window; tellOnce('maskHit12', 'mask12.hit', 0.2); } return h.mask12T > 0 ? MASK12.hit : 1; }
on('hurt', () => { const pl = G.player; if (pl && G.zone?.act12) { pl.quiet12 = 0; unmask(pl, 'hurt'); } });
// a Magpie has seen her (ai.js): it cries, and the mask is off for every hero near it; whoever is in earshot comes
on('cry12', (a) => {
  const z = G.zone; if (!z?.act12) return;
  Audio.sfx('magpie12', { x: a.x, z: a.z, vol: 1 }); ring(a.x, a.z, 6, 0xf0f0ff, 0.6);
  const pl = G.player; if (pl && Math.hypot(pl.x - a.x, pl.z - a.z) < MASK12.cry) { const on1 = pl.mask12; pl.quiet12 = -2; unmask(pl, 'bird'); if (on1) tellOnce('birdSeen12', 'mask12.bird', 0.2); }
  if (NET.mode === 'guest') return;
  for (const h of NET.remotes) if (live(h) && Math.hypot(h.x - a.x, h.z - a.z) < MASK12.cry) h.mask12 = false;
  for (const b of z.actors) if (b.team === 'foe' && !b.dead && !b.dormant && !b.boss && Math.hypot(b.x - a.x, b.z - a.z) < MASK12.cry) b.aggro = true;
});
// a boss of the act up and fighting, on the host's page or a guest's
export const up12 = (z) => !!z && z.actors.some((a) => a.boss && a.team === 'foe' && !a.dead && !a.removed && (a.awake || (a.puppet && a.aggro)));
function maskTick(z, dt) {
  const pl = G.player, F = G.hero.flags; if (!pl) return;
  const has = !!(F.mask12 && !done12(F)); heroMask12(pl, has ? !!pl.mask12 : null);
  if (pl.mask12T > 0) pl.mask12T -= dt;
  if (!has || pl.dead) { pl.mask12 = false; return; }
  pl.quiet12 = (pl.quiet12 || 0) + dt;
  if (up12(z)) { unmask(pl, 'boss'); return; }
  if (!pl.mask12 && pl.quiet12 >= MASK12.quiet && G.mode === 'play' && !z.actors.some((a) => a.team === 'foe' && a.aggro && !a.dead && !a.removed && !a.dormant && Math.hypot(a.x - pl.x, a.z - pl.z) < MASK12.far)) { pl.mask12 = true; heroMask12(pl, true); Audio.sfx('maskOn12', { vol: 0.5 }); emit('mask12', true); tellOnce('maskSeen12', 'mask12.first', 0.2); }
}
// (co-op, a guest: a Magpie of the host's has seen through her mask, net/coop.js 'y12')
on('cryGuest12', () => { const pl = G.player; if (!pl || !G.zone?.act12) return; const on1 = pl.mask12; pl.quiet12 = -2; unmask(pl, 'bird'); if (on1) tellOnce('birdSeen12', 'mask12.bird', 0.2); });
on('zoneEnter', (id, zz) => { const pl = G.player; if (pl && !zz?.act12) { pl.mask12 = false; heroMask12(pl, null); } });

// ---------- Mechanic 3: the waking (§8) ----------
// a field as the flags have it: woken, its meadow is up inside its ring and its five trees stand in flower
function fieldLook(z, it, on) {
  it.done = on; it.used = true; for (const q of it.young) q.on = on; it.look?.old?.setBloom(on ? 1 : 0); for (const q of it.look?.young || []) q?.setBloom(on ? 1 : 0);
  setWake12(it.k - 1, it.x, it.z, 15, on ? 1 : 0); if (on) z.act12.warm.push({ x: it.x, z: it.z, r: 9 });
}
function wakeField(z, it) {
  it.done = true; it.used = true; shake(0.15);
  bloom(z, it.look?.old, 0, 1, 1.8); it.young.forEach((q, i) => { if (!q.on) { q.on = true; bloom(z, it.look?.young?.[i], 0, 1, 1.1); } });
  anim(z, 2.6, (u) => { const e = 1 - (1 - u) * (1 - u); setWake12(it.k - 1, it.x, it.z, 1 + 14 * e, Math.min(1, u * 3)); }); for (let i = 0; i < 4; i++) later(i * 0.3, () => { if (G.zone === z) ring(it.x, it.z, 5 + i * 3.4, 0xd8f0b0, 1.1); });
  Audio.sfx('springRun', { x: it.x, z: it.z, vol: 0.7 }); z.act12.warm.push({ x: it.x, z: it.z, r: 9 });
}
on('field12', (it, z, n) => {
  if (n != null || !z?.act12 || G.zone !== z || it.done || NET.mode === 'guest') return;
  const F = G.hero.flags; F['field12_' + it.k] = true; wakeField(z, it); z.checkpoint = wakeBy(z, it) || z.checkpoint;
  const k = fields12(F); emit('toast', t(k >= 3 ? 'field12.all' : 'field12.done', k), k >= 3 ? 'big' : 'quest');
  if (k >= 2 && !F.napsHint12 && naps12(F) < 9) { F.napsHint12 = true; later(6, () => emit('toast', t('q.napsHint'), 'quest')); }
  writeSave(); if (k >= 3) people(z); emit('field12', it, z, k);
});
function heraldLook(it, on, now) { it.used = on; it.look?.setWoken?.(on, now); it.look?.setReady?.(!on); }
on('herald12', (it, z, n) => {
  if (n != null || !z?.act12 || G.zone !== z || it.used || NET.mode === 'guest') return;
  const F = G.hero.flags; F['wake12_' + it.k] = true; heraldLook(it, true, true); heraldFx(z, it); z.checkpoint = wakeBy(z, it) || z.checkpoint;
  const k = heralds12(F); emit('toast', t(k >= 3 ? 'herald12.all' : 'herald12.done', k), k >= 3 ? 'big' : 'quest');
  writeSave(); emit('herald12', it, z, k);
});
function heraldFx(z, it) { Audio.sfx('bells12', { x: it.x, z: it.z, vol: 0.5 }); Audio.sfx(it.k === 3 ? 'springRun' : 'bloom12', { x: it.x, z: it.z, vol: 0.8 }); ring(it.x, it.z, 6, 0xffe0c0, 1.2); glowBurst(it.x, 1.6, it.z, 0xffe4c8, 22, 3, 0.3, 0.9); }
function napLook(it, now) { const F = G.hero.flags, on = !!F['nap12_' + it.k]; it.used = on; it.shut = !(F.bells12 || done12(F)); if (it.look && it.look.awake !== on) it.look.setAwake(on, now); }
on('sleepy12', (it, z, n) => {
  if (n != null || !z?.act12 || G.zone !== z || it.used || it.shut || NET.mode === 'guest') return;
  const F = G.hero.flags; F['nap12_' + it.k] = true; napLook(it, true);
  Audio.sfx('bells12', { x: it.x, z: it.z, vol: 0.35 }); Audio.sfx('yawn12', { x: it.x, z: it.z, vol: 0.6 }); ring(it.x, it.z, 2.6, 0xffe0a0, 0.9); glowBurst(it.x, 0.7, it.z, 0xfff0c8, 10, 1.6, 0.25, 0.6);
  const k = naps12(F); emit('toast', t('sleepy12.say.' + it.k), 'quest'); later(3.2, () => emit('toast', t('q.naps', k), 'quest'));
  if (k >= 9 && !F.naps12) { F.naps12 = true; refreshStats(); later(5.2, () => { emit('toast', t('q.napsAll'), 'big'); Audio.sting?.('memory'); }); }
  writeSave(); emit('sleepy12', it, z, k);
});

// ---------- the bosses' world side (ai.js ARKOUDA and CHEIMONAS ask by the bus: §9-10) ----------
on('arkoudaReady', (k) => { const A = G.zone?.act12, it = k === 2 ? A?.mirror : A?.drum; if (!it) return; it.ready = true; it.used = false; it.look?.setReady?.(true); emit('toast', t(k === 2 ? 'mirror12.ready' : 'drum12.ready'), 'quest'); ring(it.x, it.z, 3, 0xffe8b0, 1.0); });
function stop12(it, z, k) {
  if (!z?.act12 || G.zone !== z || it.used) return;
  it.used = true; it.ready = false; it.look?.setReady?.(false); it.look?.setDone?.(true); ring(it.x, it.z, 8, 0xffe8b0, 1.0); glowBurst(it.x, 1.4, it.z, 0xfff0d0, 18, 3, 0.3, 0.8);
  if (k === 1) for (const [d, v] of [[0, 1], [0.55, 0.7], [0.85, 0.7], [1.1, 1], [1.65, 0.7], [1.95, 0.7], [2.2, 1]]) later(d, () => { if (G.zone === z) { it.look?.hit?.(); Audio.sfx('drum12', { x: it.x, z: it.z, vol: v }); } }); else Audio.sfx('nameCall', { x: it.x, z: it.z, vol: 0.5 });
  emit('arkoudaStop', k, it); Audio.mood({ daze: 1 }); later(5, () => Audio.mood({ daze: 0 }));
}
on('drum12', (it, z) => stop12(it, z, 1));
on('mirror12', (it, z) => stop12(it, z, 2));
on('arkoudaFloor', (a) => { const it = G.zone?.act12?.mask; if (!it) return; if (a) { it.x = a.x; it.z = a.z; } it.used = false; G.maskKBare = true; ring(it.x, it.z, 4, 0xffe8c0, 1.2); emit('quest'); emit('toast', t('maskK.bare'), 'quest'); });
on('maskK', (it, z) => { if (!z?.act12 || it !== z.act12.mask) return; it.used = true; if (!z.boss?.echo && !done12()) z.act12.met = true; G.maskKBare = false; Audio.sfx('maskOff12', { x: it.x, z: it.z, vol: 1 }); glowBurst(it.x, 1.6, it.z, 0xfff0d8, 26, 3, 0.35, 1); const F = G.hero.flags; if (!F.bearRest) { F.bearRest = true; writeSave(); } emit('quest'); });
on('cheimonasTreeReady', (k) => { const q = G.zone?.act12?.trees?.find((v) => v.k === k); if (!q) return; q.ready = true; q.n = 0; ring(q.x, q.z, 5, 0xffc8d8, 1.2); emit('toast', t('tree12.ready'), 'quest'); });
// (a yard tree in flower: he stops to look; the sky a step nearer morning)
on('cheimonasTree', (k) => { const z = G.zone; if (!z?.act12) return; sky12(z, k >= 2 ? 'winterfold2' : 'winterfold1', 4); emit('toast', t('tree12.done'), 'quest'); Audio.mood({ daze: 1 }); later(5, () => Audio.mood({ daze: 0 })); });
on('hush12', (x, zz, r, sec) => { const A = G.zone?.act12; if (A) A.hush = { x, z: zz, r, t: sec }; });
on('cheimonasFloor', (a) => { const it = G.zone?.act12?.branch; if (!it) return; if (a) { it.x = a.x; it.z = a.z; } it.used = false; G.branchKBare = true; ring(it.x, it.z, 4, 0xffd0dc, 1.2); emit('quest'); emit('toast', t('branchK.bare'), 'quest'); });
on('branchK', (it, z) => { if (!z?.act12 || it !== z.act12.branch) return; it.used = true; G.branchKBare = false; Audio.sfx('branch12', { x: it.x, z: it.z, vol: 1 }); petals12(it.x, 3, it.z, 40, 1.4); glowBurst(it.x, 2.4, it.z, 0xffe0e8, 26, 3, 0.35, 1.1); const F = G.hero.flags; if (!F.winterRest) { F.winterRest = true; writeSave(); } emit('quest'); });
// the sky eased from where it stands to a row, over sec seconds
export function sky12(z, row, sec = 3) { const A = z?.act12, to = ATMOS[row]; if (!A || !to) return; const from = A.skyNow || ATMOS[z.id]; A.skyNow = to; A.sky = row; anim(z, sec, (u) => { if (G.zone === z && A.skyNow === to) setAtmosphere(u >= 1 ? to : mixAtmos(from, to, u * u * (3 - 2 * u))); }); }
// (his fight gone back into, 'bossBack': the Bear's sky; Winter's is laid by his trees, act12Enter)
const bearSky = (a) => { const A = G.zone?.act12; if (A && a?.kind === 'arkouda') { setAtmosphere(ATMOS.almondsFight); A.skyNow = ATMOS.almondsFight; } };
on('bossBack', bearSky);
on('bossIntro', (a) => { const z = G.zone, A = z?.act12; if (!A) return; bearSky(a); if (a?.kind === 'cheimonas') { setAtmosphere(ATMOS.winterfoldFight); A.skyNow = ATMOS.winterfoldFight; } });
// a boss of the act laid to rest (never an echo): the zone's side of it, on the host's page (bossRest) and on a guest's
// (act12Presence, when the host's flags say so)
function rested12(z, kind) {
  const A = z.act12;
  if (kind === 'arkouda') {
    A.skyNow = ATMOS.almondsFight; sky12(z, 'almonds', 2.5); for (const it of [A.drum, A.mirror]) if (it) { it.used = true; it.ready = false; it.look?.setReady?.(false); } if (A.mask) A.mask.used = true; G.maskKBare = false;
    Audio.mood({ rest: 1 }); later(9, () => { Audio.mood({ rest: 0 }); if (G.zone?.id === 'almonds') Audio.music('almonds'); }); return;
  }
  if (A.branch) A.branch.used = true; G.branchKBare = false; A.hush = null;
  sky12(z, 'winterfoldDay', 9); setAmbient('winterfoldDay'); for (const q of A.trees) if (!q.open) { bloom(z, q.look, q.n / BELLS12.yard, 1, 1.6); q.n = BELLS12.yard; q.open = true; q.ready = false; A.warm.push({ x: q.x, z: q.z, r: 4 }); }
  later(5, () => { if (G.zone === z) { z.lvl?.act12?.flock?.setAwake(true); Audio.sfx('sheep12', { x: G.player?.x ?? 0, z: G.player?.z ?? 0, vol: 0.7 }); } }); anim(z, 14, (u) => setThaw(0.34 * u));
  Audio.mood({ rest: 1 }); later(20, () => { Audio.mood({ rest: 0, spring: 1 }); if (G.zone?.id === 'winterfold') Audio.music('winterfold'); });
}
on('bossRest', (kind, a) => {
  const z = G.zone, A = z?.act12; if (!A || (kind !== 'arkouda' && kind !== 'cheimonas')) return; const F = G.hero.flags;
  // (an echo's end: the sky it changed goes back; the fight's things, echo12Clear)
  if (!a || a.echo) { if (kind === 'arkouda') { A.skyNow = ATMOS.almondsFight; sky12(z, 'almonds', 2.5); if (A.mask) A.mask.used = true; G.maskKBare = false; } else { if (A.branch) A.branch.used = true; G.branchKBare = false; A.hush = null; sky12(z, 'winterfoldDay', 2); } return; }
  A.was = Object.assign(A.was || {}, kind === 'arkouda' ? { bear: true } : { winter: true });
  if (kind === 'arkouda') { A.met = !done12(F); if (!F.bearRest) { F.bearRest = true; writeSave(); } bearUndone(z, a); } else if (!F.winterRest) { F.winterRest = true; writeSave(); }
  rested12(z, kind);
});
// Winter gets up and goes (story.js, after his words): out of the Yard by its gap, a crocus in each footprint
export function winterGoes12(z) { const A = z?.act12, a = z?.boss?.kind === 'cheimonas' ? z.boss : z?.actors.find((m) => m.kind === 'cheimonas' && m.spared); if (!A || !a || a.removed) return; const S = z.L.spots.arena, p = z.map.nearestFloor(S.x, S.z - S.r - 9, 4); a.avatar?.anim?.stop?.(0.6); a.leave = { x: p.x, z: p.z, t: 0, k: 0 }; A.steps = { a, x: a.x, z: a.z, n: 0 }; }
// the mask off the Bear: the great body goes in a breath of fur and snow, and an old man kneels where it stood
function bearUndone(z, a) {
  later(1.0, () => {
    if (G.zone !== z || a.removed) return; const x = a.x, zz = a.z; for (let i = 0; i < 34; i++) { const g = Math.random() * 6.283, u = Math.random() * 1.8; P({ add: false, x: x + Math.cos(g) * u, y: 0.4 + Math.random() * 2, z: zz + Math.sin(g) * u, vx: Math.cos(g) * 1.8, vy: 0.8 + Math.random() * 1.5, vz: Math.sin(g) * 1.8, life: 1.6, size: 0.3 + Math.random() * 0.4, size1: 0.9, color: i % 3 ? 0x4a3828 : 0xf0f4fa, alpha: 0.7, alpha1: 0, drag: 1.2 }); }
    glowBurst(x, 1.2, zz, 0xfff0d8, 30, 3, 0.4, 1); a.remove(); const p = z.map.nearestFloor(x, zz, 3) || { x, z: zz }; person(z, 'argyris', { x: p.x, z: p.z, rot: 0, idle: 'kneel' }, 'argyris', 'villager1');
    // (she runs to him, there in six seconds wherever she stood; and only then a word is said)
    const m = z.act12.npcs.morfo, d = m ? Math.hypot(m.a.x - p.x, m.a.z - p.z) || 1 : 1, told = () => { if (G.zone === z) emit('bearUndone12', z); };
    if (m && d < 40) walk12(z, 'morfo', p.x + ((m.a.x - p.x) / d) * 1.1, p.z + ((m.a.z - p.z) / d) * 1.1, told, clamp(d / 5.5, 2.1, 6)); else { if (m) person(z, 'morfo', { x: p.x + 1.1, z: p.z, rot: -1.57 }, 'morfo', 'villager2'); later(2, told); }
  });
}

// ---------- the echoes after the act (§12; story.js 'echo') ----------
function echoes12(z) {
  const F = G.hero.flags, S = z.L.spots; if (!done12(F) || !S.arena || z.interact.some((it) => it.kind === 'echo')) return;
  if (z.id === 'almonds' && resting(F, 'arkouda')) { const p = z.map.nearestFloor(S.arena.x + 3, S.arena.z - S.arena.r + 3.5, 3); if (p) echoAt(z, 'arkouda', p.x, p.z); }
  if (z.id === 'winterfold' && resting(F, 'cheimonas')) { const p = z.map.nearestFloor(S.arena.x + 3, S.arena.z - S.arena.r + 3.5, 3); if (p) echoAt(z, 'cheimonas', p.x, p.z); }
}
export function echo12Set(z, k) {
  const A = z?.act12; if (!A) return;
  if (k === 'arkouda') { for (const it of [A.drum, A.mirror]) if (it) { it.used = true; it.ready = false; it.look?.setReady?.(false); it.look?.setDone?.(false); } if (A.mask) A.mask.used = true; return; }
  for (const q of A.trees) { q.n = 0; q.open = q.ready = false; anim(z, 1, (u) => q.look?.setBloom(1 - u)); } A.warm = A.warm.filter((w) => !A.trees.some((q) => q.x === w.x && q.z === w.z)); if (A.branch) A.branch.used = true;
}
export function echo12Clear(z, k) {
  const A = z?.act12; if (!A) return; A.hush = null; A.skyNow = null;
  if (G.zone === z) setAtmosphere(ATMOS[z.id + 'Day'] || ATMOS[z.id]);
  if (k === 'arkouda') { for (const it of [A.drum, A.mirror]) if (it) { it.used = true; it.ready = false; it.look?.setReady?.(false); } if (A.mask) A.mask.used = true; G.maskKBare = false; return; }
  for (const q of A.trees) { q.n = BELLS12.yard; q.open = true; q.ready = false; q.look?.setBloom(1); if (!A.warm.some((w) => w.x === q.x && w.z === q.z)) A.warm.push({ x: q.x, z: q.z, r: 4 }); } if (A.branch) A.branch.used = true; G.branchKBare = false;
}

// ---------- co-op (§13): what the host's snapshot says of the zone, laid on a guest's page ----------
// o.c12 = [clock in tenths, drum ready 1 | mirror ready 2, the yard trees (2 bits a tree its rings, 16 | 32 ready), the mask
// bare, the branch bare, the firs without their load, or letting it go (bits), the young trees open (4 bits a field)]
export function snap12(z) {
  const A = z.act12; if (!A) return null; const on1 = (it) => !!(it && it.ready && !it.used);
  return [Math.round(A.clock * 10) % 100000, (on1(A.drum) ? 1 : 0) | (on1(A.mirror) ? 2 : 0), A.trees.reduce((m, q) => m | (Math.min(3, q.n) << ((q.k - 1) * 2)) | (q.ready ? 8 << q.k : 0), 0), A.mask && !A.mask.used ? 1 : 0, A.branch && !A.branch.used ? 1 : 0, A.firs.reduce((m, f) => (f.load < 0.95 || f.falling ? m | (1 << f.i) : m), 0), A.fields.reduce((m, it) => it.young.reduce((v, q) => (q.on ? v | (1 << ((it.k - 1) * 4 + q.i - 1)) : v), m), 0)];
}
export function guest12(z, c) {
  const A = z?.act12; if (!A || !Array.isArray(c)) return; const [clk, dm, tr, mk, br, fr, yg] = c;
  if (Math.abs(A.clock - clk / 10) > 0.6) A.clock = clk / 10;
  const lay = (it, on2) => { if (!it || on2 === !!it.ready) return; it.ready = on2; it.used = !on2; it.look?.setReady?.(on2); if (!on2) it.look?.setDone?.(true); }; lay(A.drum, !!(dm & 1)); lay(A.mirror, !!(dm & 2));
  for (const q of A.trees) { const n = (tr >> ((q.k - 1) * 2)) & 3, rd = !!(tr & (8 << q.k)); if (n !== q.n) { const u0 = q.n / BELLS12.yard; q.n = n; if (n > u0 * BELLS12.yard) bloom(z, q.look, u0, n / BELLS12.yard, 0.8); else q.look?.setBloom(n / BELLS12.yard); q.open = n >= BELLS12.yard; A.warm = A.warm.filter((w) => w.x !== q.x || w.z !== q.z); if (q.open) { A.warm.push({ x: q.x, z: q.z, r: 4 }); if (up12(z)) sky12(z, q.k >= 2 ? 'winterfold2' : 'winterfold1', 4); } } q.ready = rd; }
  if (A.mask) { A.mask.used = !mk; G.maskKBare = !!mk; } if (A.branch) { A.branch.used = !br; G.branchKBare = !!br; }
  for (const f of A.firs) { const bare = !!(fr & (1 << f.i)); if (bare && f.load >= 0.95 && !f.falling) shakeFir(z, f, null); }
  // (a field left half woken sleeps again when the host comes back into it: closed here too)
  for (const it of A.fields) if (!it.done) { for (const q of it.young) { const on2 = !!(yg & (1 << ((it.k - 1) * 4 + q.i - 1))), T = it.look?.young?.[q.i - 1]; if (on2 === !!q.on) continue; q.on = on2; if (on2) bloom(z, T, 0, 1, 1.1); else T?.setBloom(0); } it.used = !it.young.every((v) => v.on); }
}
export function act12Presence(z) {
  const A = z?.act12; if (!A) return; const F = G.hero.flags;
  for (const it of A.fields) if (F['field12_' + it.k] && !it.done) wakeField(z, it);
  for (const it of A.heralds) { const on1 = !!F['wake12_' + it.k]; if (on1 !== !!it.used) { heraldLook(it, on1, true); if (on1) heraldFx(z, it); } }
  for (const it of A.naps) napLook(it, true);
  // (co-op, a guest who was here when it happened: his mask off, the old man where the Bear fell and Morfo running to him;
  // the sun coming up on Winter's Yard. The words are the host's: net/coop.js 'say')
  const pup = (k) => z.actors.find((m) => m.kind === k && m.puppet && !m.removed), was = A.was || (A.was = {});
  if (z.id === 'almonds' && resting(F, 'arkouda') && !was.bear && !done12(F)) { was.bear = true; rested12(z, 'arkouda'); A.met = true; const a = pup('arkouda'); if (a) bearUndone(z, a); }
  if (z.id === 'winterfold' && resting(F, 'cheimonas') && !was.winter) { was.winter = true; rested12(z, 'cheimonas'); }
  people(z);
}

// (the tests' handle, shared with ai.js's: tools/act12.mjs)
if (import.meta.env?.DEV && typeof window !== 'undefined') window.__act12 = Object.assign(window.__act12 || {}, { BELLS12, FIR12, MASK12, NAP12, nap12, ring12, reach12, shakeFir, sight12, strike12, bossAt12, fields12, heralds12, naps12, sky12, winterGoes12, walk12 });
