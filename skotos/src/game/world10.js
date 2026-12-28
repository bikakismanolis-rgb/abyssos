// Act X's world (docs/act10-contract.md §3-8, §12-13): the Threshing Floors and the Drakos's Water as the flags have them,
// the act's three mechanics (the Voice, the Dance, Shade and the Dams), the Lady's bowls and the Drakos's boasts for the two
// fights (ai.js KYRA, DRAKOS drive them by the bus), the echoes and Milk and Honey.
// world.js calls act10Zone (once, when the zone is built), act10Enter (every entry), act10Tick (every frame in the zone) and
// harvestRoad (Whitecliff, built and entered); this file imports world.js's helpers and uses them only at run time.
import { G, later, standing, fighting } from './state.js';
import { R, setAtmosphere, shake } from '../gfx/gfx.js';
import { ATMOS } from '../world/atmos.js';
import { ring, glowBurst, puff, P, teleCircle, teleCone, explosion } from '../gfx/fx.js';
import { number } from '../ui/overlay.js';
import { spawnNpc, spawnMonster, ladyLook } from './actors.js';
import { damage, kill } from './combat.js';
import { shadeAt } from './light.js';
import { emit, on } from '../ui/bus.js';
import Audio from '../audio/audio.js';
import { t } from '../i18n/i18n.js';
import { writeSave } from './save.js';
import { NET } from '../net/state.js';
import { touch, takeExit, echoAt } from './world.js';
import { waterScroll, whirlMesh, boulderMesh, kerchiefMesh } from '../world/build10.js';
import { sunEnter, sunTick } from './sun7.js';
import { refreshStats } from './stats.js';
import { rand, clamp, angleTo, angleDiff } from '../core/util.js';

// the Voice's seconds by source and difficulty; the whirlwinds; the dance; the Drakos's eye (contract §6-8, first pass)
export const MUTE10 = { whirl: [3, 4, 4, 4.5, 4.5, 4.5], floor: 0.6, hurt: 6, push: 3, again: 2.5 };
export const DANCE10 = { n: 6, r: 5, w: 0.5, gust: [4.2, 3.2, 3.0, 2.8, 2.8, 2.8], tell: 0.9, arc: 0.42, step: 0.9, share: [8, 10, 11, 12, 12, 12], push: 4, stumble: 9, back: 0.4, far: 44 };
export const EYE10 = { every: [9, 7, 6, 6, 6, 6], tell: [1.8, 1.5, 1.5, 1.4, 1.4, 1.4], r: 3, share: 15, first: 2.5, camp: 14 };
const D10 = (tab) => tab[G.hero?.diff ?? 1] ?? tab[1];
export const dances10 = (F = G.hero.flags) => [1, 2, 3].filter((k) => F['dance' + k]).length;
export const dams10 = (F = G.hero.flags) => [1, 2, 3].filter((k) => F['dam' + k]).length;
export const bowls10 = (F = G.hero.flags) => { let n = 0; for (let k = 1; k <= 9; k++) if (F['bowl10_' + k]) n++; return n; };
const inCone = (x, z, rot, range, arc, p) => Math.hypot(p.x - x, p.z - z) < range + (p.radius || 0) * 0.5 && Math.abs(angleDiff(rot, angleTo(x, z, p.x, p.z))) < arc;
// what strikes her with no creature behind it (a whirlwind, a thrown boulder): enough of an actor for combat.js hurtHero
const hazard = (z, x, zz) => ({ x, z: zz, team: 'hazard', def: {}, level: z.level, radius: 0.5 });
const show = (z, m) => { z.extra.push(m); if (G.zone === z) R.scene.add(m); return m; };
const hide = (z, m) => { const i = z.extra.indexOf(m); if (i >= 0) z.extra.splice(i, 1); m.parent?.remove(m); m.traverse?.((o) => { if (o.material?.userData?.own) o.material.dispose(); }); };

// ---------- the way in: the Harvest Road out of Whitecliff, there from the hook (quest 64) on ----------
export function harvestRoad(z) {
  const L = z?.L, h = G.hero; if (!L || L.exits.some((e) => e.to === 'floors')) return;
  if (!(h.quest >= 64 || h.flags.call10 || h.flags.act10 || (h.act10 ?? -1) >= 0)) return;
  const sp = L.spots.harvestRoad || { x: 56.2, z: 65.1 }, p = z.map.nearestFloor(sp.x, sp.z, 6); if (!p) return;
  const e = { x: p.x, z: p.z, to: 'floors', label: 'exit.floors', act10: true };
  L.exits.push(e);
  z.interact.push({ kind: 'exit', to: e.to, x: e.x, z: e.z, r: 2.4, prompt: e.label, use: () => takeExit(z, e) });
}
on('quest', () => { const z = G.zone; if (z?.id === 'town') harvestRoad(z); });

// ---------- building a zone (once) ----------
export function act10Zone(z) {
  const S = z.L.spots, P10 = z.lvl?.act10 || {}, F = G.hero.flags;
  z.cells = true;
  const A = z.act10 = { clock: 0, whirls: [], dances: [], stones: [], dams: [], bowls: [], boasts: [], anims: [], rocks: [], eye: { t: EYE10.first, seen: false }, great: null, kerchief: null };
  const talker = (a, kind, x, zz) => z.interact.push({ kind: 'npc', npc: kind, actor: a, x, z: zz, r: 2.4, prompt: 'talk', use: () => emit('talk', kind, a) });
  if (z.id === 'floors') {
    // Elianthe at the Reapers' Camp, and three reapers who came back without their voices
    const N = S.npcs?.healer;
    if (N) { const a = spawnNpc('healer', N.x, N.z, N.rot || 0); a.home = N.rot || 0; z.actors.push(a); A.healer = a; talker(a, 'healer', N.x, N.z); }
    (S.npcs?.mutes || []).forEach((m, i) => { let a; try { a = spawnNpc('villager', m.x, m.z, m.rot || 0); } catch (e) { return; } a.home = m.rot || 0; a.mute10 = i + 1; a.npc = 'reaper'; z.actors.push(a); talker(a, 'reaper', m.x, m.z); });
    // the gully's mouth behind the Marble Floor, open once the Lady has given her word
    const gm = S.gullyMouth;
    if (gm && !z.L.exits.some((e) => e.to === 'gully')) {
      const p = z.map.nearestFloor(gm.x, gm.z - 1, 3) || gm, e = { x: p.x, z: p.z, to: 'gully', label: 'exit.gully', locked: 'kyraRest', act10: true };
      z.L.exits.push(e); z.interact.push({ kind: 'exit', to: e.to, x: e.x, z: e.z, r: 2.6, prompt: e.label, locked: e.locked, use: () => takeExit(z, e) });
    }
    // the three dances (made when she comes near: danceMake) and the kerchief each leaves bare when it stumbles
    for (const f of S.floors || []) {
      const it = { kind: 'kerchief10', k: f.k, x: f.x, z: f.z, r: 2.6, prompt: 'kerchief10.take', used: true };
      it.use = () => { if (it.used) return; touch(1.2, it, 1.2, () => emit('kerchief10', it, z), { take: true }); };
      z.interact.push(it);
      A.dances.push({ f, k: f.k, it, made: false, leader: null, dancers: [], phase: rand.range(0, 6.28), gustT: 2, gustA: rand.range(0, 6.28), stumble: 0, warned: false });
    }
    // the nine wayside stones of Milk and Honey, each with its small whirlwind going round it
    for (const s of S.stones || []) {
      const it = { kind: 'stone10', k: s.k, x: s.x, z: s.z, r: 2.2, prompt: 'stone10.give', used: true, look: P10.stones?.find((q) => q.k === s.k) };
      it.use = () => { if (it.used) return; touch(2.0, it, 1.1, () => emit('stone10', it, z), { take: false }); };
      A.stones.push(it); z.interact.push(it);
    }
    // the Marble Floor's three bowls: readied one at a time in the Lady's fight (ai.js KYRA)
    for (const b of P10.bowls || []) {
      const it = { kind: 'bowl10', k: b.k, x: b.x, z: b.z, r: 2.6, prompt: 'bowl10.give', used: true, ready: false, look: b };
      it.use = () => { if (it.used || !it.ready) return; touch(1.5, it, 1.2, () => emit('bowl10', it, z), { take: false }); };
      A.bowls.push(it); z.interact.push(it);
    }
    // the Lady's own kerchief: an interact that goes where she goes, bare to the hand only at her floor
    { const it = A.kerchief = { kind: 'kerchiefK', x: S.arena.x, z: S.arena.z, r: 3.0, prompt: 'kerchiefK.take', used: true };
      it.use = () => { if (it.used) return; touch(2.0, it, 1.3, () => emit('kerchiefK', it, z), { take: true, tough: true }); };
      z.interact.push(it); }
    if (S.arena && !F.kyraRest) z.bossSpot = { kind: 'kyra', ...(z.map.nearestFloor(S.arena.x, S.arena.z + 1, 4) || S.arena) };
  }
  if (z.id === 'gully') {
    // old Thymios the water-keeper, under the Great Plane Tree
    const N = S.npcs?.keeper;
    if (N) { let a; try { a = spawnNpc('villager', N.x, N.z, N.rot || 0); } catch (e) { a = null; } if (a) { a.home = N.rot || 0; a.npc = 'thymios'; z.actors.push(a); A.keeper = a; talker(a, 'thymios', N.x, N.z); } }
    // the three dams' sluice stones
    for (const d of S.dams || []) {
      const it = { kind: 'dam10', k: d.k, x: d.stone.x, z: d.stone.z, r: 2.4, prompt: 'dam10.open', dam: d };
      it.use = () => { if (it.used) return; touch(2.5, it, 0.9, () => emit('dam10', it, z), { take: false }); };
      A.dams.push(it); z.interact.push(it);
    }
    // the hollow: the two boast stones and the Great Dam's stone, the fight's (ai.js DRAKOS opens them to the hand)
    for (const b of P10.boasts || []) {
      const it = { kind: 'boast10', k: b.k, x: b.x, z: b.z, r: 2.6, prompt: b.k === 1 ? 'boast10.cheese' : 'boast10.lark', used: true, ready: false, look: b };
      it.use = () => { if (it.used || !it.ready) return; touch(1.5, it, 1.0, () => emit('boast10', it, z), { take: false }); };
      A.boasts.push(it); z.interact.push(it);
    }
    if (S.greatDam) {
      const st = S.greatDam.stone, it = A.great = { kind: 'great10', x: st.x, z: st.z, r: 2.8, prompt: 'great10.open', used: true };
      it.use = () => { if (it.used) return; touch(2.5, it, 0.9, () => emit('great10', it, z), { take: false, tough: true }); };
      z.interact.push(it);
    }
    if (S.arena && !F.drakosRest) { const g = S.greatDam || S.arena, p = z.map.nearestFloor(S.arena.x + (g.x - S.arena.x) * 0.45, S.arena.z + (g.z - S.arena.z) * 0.45, 4) || S.arena; z.bossSpot = { kind: 'drakos', ...p }; }
  }
}

// ---------- every entry: the zone as the flags have it ----------
export function act10Enter(z) {
  const F = G.hero.flags, S = z.L.spots, P10 = z.lvl?.act10 || {}, A = z.act10;
  if (G.player?.buffs) delete G.player.buffs.mute;
  for (const a of A.anims) a.fn(1);
  A.anims.length = 0;
  for (const r of A.rocks) hide(z, r.mesh);
  A.rocks.length = 0; A.eye.t = EYE10.first;
  // (a fight she fell in, or left, goes on where it was: the boss keeps its life, so what it had made ready stays ready, and
  // at its floor what ends it stays bare to the hand)
  // (and while an echo stands, its bowls and boasts are not the ones the story gave: echo10Set)
  const b = z.boss, fight = (k) => fighting(z, k);
  if (z.id === 'floors') {
    P10.bedWater?.setFlow(F.act10 ? 1 : 0); P10.poolWater?.setFull(!!F.act10);
    // a dance left half done begins again (its leader whole, its dancers in their ring); one stopped stays stopped
    for (const D of A.dances) { D.stumble = 0; D.it.used = true; if (D.leader && !D.leader.dead) { D.leader.hp = D.leader.hpMax; D.leader.stumble = 0; } if (F['dance' + D.k]) danceGone(z, D, true); }
    for (const it of A.stones) stoneLook(z, it);
    if (!fight('kyra')) for (const it of A.bowls) { it.used = true; it.ready = false; it.look?.setReady(false); it.look?.setGiven(!!F.kyraRest && !standing(z, 'kyra')); }
    A.kerchief.used = !(fight('kyra') && b.floored); G.kerchiefBare = !A.kerchief.used; G.great10Bare = false;
    whirlsEnter(z);
    const c = S.camp; if (c) z.checkpoint = z.map.nearestFloor(c.x, c.z, 3);
    for (const D of A.dances) if (F['dance' + D.k]) z.checkpoint = z.map.nearestFloor(D.f.x + D.f.r + 1.5, D.f.z, 3) || z.checkpoint;
  }
  if (z.id === 'gully') {
    const done = !!F.drakosRest;
    for (const it of A.dams) damLook(z, it, !!F['dam' + it.k]);
    P10.greatDam?.open(done ? 1 : 0); P10.greatSluice?.setPulled(done); P10.greatSluice?.setReady(fight('drakos') && !!b.floored); P10.spring?.setOpen(done);
    P10.runs?.find((r) => r.k === 3)?.setFlow(done ? 1 : 0);
    if (!fight('drakos')) for (const it of A.boasts) { it.used = true; it.ready = false; it.look?.setReady(false); if (done && !standing(z, 'drakos')) it.look?.setUsed(true); }
    if (A.great) A.great.used = !(fight('drakos') && b.floored); G.great10Bare = !!A.great && !A.great.used; G.kerchiefBare = false;
    const c = S.camp; if (c) z.checkpoint = z.map.nearestFloor(c.x, c.z, 3);
    for (const it of A.dams) if (F['dam' + it.k]) z.checkpoint = z.map.nearestFloor(it.x, it.z + 1.2, 3) || z.checkpoint;
  }
  echoes10(z);
  sunEnter(z);
}

// ---------- every frame ----------
export function act10Tick(z, dt) {
  const A = z.act10; if (!A) return;
  A.clock += dt;
  waterScroll(dt);
  sunTick(z, dt);
  for (const a of A.anims) { a.t += dt; a.fn(clamp(a.t / a.dur, 0, 1)); }
  if (A.anims.length) A.anims = A.anims.filter((a) => a.t < a.dur);
  if (z.id === 'floors') { whirlsTick(z, dt); for (const D of A.dances) danceTick(z, D, dt); kerchiefFollow(z); }
  if (z.id === 'gully') eyeTick(z, dt);
  // the two at rest: the Lady stands on her floor with her arms down; the Drakos sits in his spring (a resting boss's
  // body is drawn where a.x, a.z, a.y say: ai.js restBody)
  const b = z.boss; if (b?.sit10 && !b.removed) { b.y = Math.max(-0.55, (b.y || 0) - dt * 0.5); if (b.y <= -0.55) b.sit10 = false; }
}
const anim = (z, dur, fn) => { z.act10.anims.push({ t: 0, dur, fn }); fn(0); };

// ---------- Mechanic 1: the Voice ----------
// taken for `sec` seconds (the longest wins); the first time, a word about it
export function mute10(sec, why) {
  const pl = G.player; if (!pl || pl.dead) return;
  const was = pl.buffs.mute > 0;
  pl.buffs.mute = Math.max(pl.buffs.mute || 0, sec);
  if (!was && why !== 'floor') { Audio.sfx('wraithWail', { vol: 0.3 }); emit('muted', sec, why); }
  if (!was && !G.hero.flags.muteSeen && why !== 'floor') { G.hero.flags.muteSeen = true; later(0.4, () => emit('toast', t('mute10.got'), 'quest')); }
}
// (a blow that carries it: a Wind-maid's Song, the Lady's Song and Whirl: combat.js hurtHero o.mute)
on('muteHit', (sec) => mute10(sec, 'song'));

// ---------- the whirlwinds: the roaming ones (two across each third of the Floors, gone with that third's dance) and the
// small ones that go round the wayside stones (gone once a bowl is left) ----------
function whirlsEnter(z) {
  const A = z.act10, F = G.hero.flags;
  for (const w of A.whirls) hide(z, w.mesh);
  A.whirls.length = 0;
  if (F.act10) return;
  for (const q of z.L.whirls || []) {
    if (F['dance' + q.third]) continue;
    const len = Math.hypot(q.b.x - q.a.x, q.b.z - q.a.z);
    A.whirls.push({ q, r: q.r, len, x: q.a.x, z: q.a.z, mesh: show(z, whirlMesh(q.r)), cd: 0, k: 1, third: q.third });
  }
  for (const it of A.stones) {
    if (F['bowl10_' + it.k]) continue;
    A.whirls.push({ stone: it, r: 1.5, x: it.x, z: it.z, mesh: show(z, whirlMesh(1.5)), cd: 0, k: 1, a0: it.k * 1.7 });
  }
}
function whirlsTick(z, dt) {
  const A = z.act10, pl = G.player, T = A.clock;
  for (const w of A.whirls) {
    if (w.stone) { const a = w.a0 + T * 1.1; w.x = w.stone.x + Math.sin(a) * 3.4; w.z = w.stone.z + Math.cos(a) * 3.4; }
    else { const s = ((T + w.q.t0) * w.q.speed) % (2 * w.len), u = (s < w.len ? s : 2 * w.len - s) / w.len; w.x = w.q.a.x + (w.q.b.x - w.q.a.x) * u; w.z = w.q.a.z + (w.q.b.z - w.q.a.z) * u; w.back = s >= w.len; }
    if (w.fade) { w.k = Math.max(0, w.k - dt * 0.9); w.mesh.userData.fade(w.k); }
    w.mesh.position.set(w.x, 0, w.z); w.mesh.userData.spin(dt);
    w.cd = Math.max(0, w.cd - dt);
    const near = Math.hypot(w.x - R.cam.x, w.z - R.cam.z) < 34;
    if (near && Math.random() < dt * 10 * w.k) { const a = Math.random() * 6.28, d = w.r * rand.range(0.3, 1); P({ add: false, x: w.x + Math.sin(a) * d, y: rand.range(0.1, 0.5), z: w.z + Math.cos(a) * d, vx: Math.cos(a) * 2.2, vy: rand.range(0.8, 2.2), vz: -Math.sin(a) * 2.2, life: rand.range(0.6, 1.1), size: rand.range(0.12, 0.24), size1: 0.4, color: Math.random() < 0.5 ? 0xf2e2b0 : 0xd8c48c, alpha: 0.7, alpha1: 0 }); }
    if (w.fade || !pl || pl.dead || w.cd > 0 || G.mode !== 'play') continue;
    const dx = pl.x - w.x, dz = pl.z - w.z, d = Math.hypot(dx, dz);
    if (d > w.r + (pl.radius || 0.5) * 0.5) continue;
    // caught: the Voice, a small blow, a spin out of it along its way (a dodge's moment passes through untouched)
    w.cd = MUTE10.again;
    if (pl.iframes > 0) continue;
    mute10(D10(MUTE10.whirl), 'whirl');
    damage(hazard(z, w.x, w.z), pl, 0, { share: MUTE10.hurt, pure: true, push: MUTE10.push, kx: dx || 0.01, kz: dz });
    Audio.sfx('whirlwind', { x: w.x, z: w.z, vol: 0.6 });
    if (!G.hero.flags.whirlSeen) { G.hero.flags.whirlSeen = true; later(1.2, () => emit('toast', t('q.whirl'), 'quest')); }
  }
  if (A.whirls.some((w) => w.fade && w.k <= 0)) { for (const w of A.whirls) if (w.fade && w.k <= 0) hide(z, w.mesh); A.whirls = A.whirls.filter((w) => !(w.fade && w.k <= 0)); }
}

// ---------- Mechanic 2: the Dance ----------
// the leader and the six dancers of a great floor, made when a hero first comes within reach of it
function danceMake(z, D) {
  if (D.made || G.hero.flags['dance' + D.k]) return;
  D.made = true;
  const f = D.f, at = (i) => { const a = D.phase + (i * Math.PI * 2) / (DANCE10.n + 1); return { x: f.x + Math.sin(a) * DANCE10.r, z: f.z + Math.cos(a) * DANCE10.r, a }; };
  if (NET.mode !== 'guest') {
    const p = at(0), a = spawnMonster('leader10', p.x, p.z, { level: z.level + 1 });
    a.floor10 = { x: f.x, z: f.z, r: f.r, k: f.k }; a.hpFloor = a.hpMax * 0.05; a.aggro = true; a.stumble = 0; a.dance = D;
    const mk = kerchiefMesh(); mk.position.y = 2.25; a.avatar?.group.add(mk); a.mark10 = mk;
    z.actors.push(a); if (G.zone === z && a.avatar) R.scene.add(a.avatar.group);
    D.leader = a;
  }
  for (let i = 1; i <= DANCE10.n; i++) {
    const p = at(i); let a; try { a = spawnNpc('villager2', p.x, p.z, p.a + Math.PI / 2); } catch (e) { continue; }
    a.still = true; a.home = a.rot; a.npcSpeed = DANCE10.w * DANCE10.r; a.lady10 = true; a.noName = true;
    a.avatar?.setTint(0xeef4ff, 2.2); a.avatar?.setRim?.(0xffffff, 0.7); try { ladyLook(a.avatar); } catch (e) { /* a stand-in body wears no kerchief */ }
    z.actors.push(a); if (G.zone === z && a.avatar) R.scene.add(a.avatar.group);
    D.dancers.push(a);
  }
}
const windAway = (a) => { if (!a || a.removed) return; puff(a.x, 1.0, a.z, 10, 0xf4ecd4, 1.4, 1.6, 1.0); glowBurst(a.x, 1.3, a.z, 0xfff4d0, 10, 2, 0.25, 0.5); a.removed = true; a.dead = true; if (a.avatar) R.scene.remove(a.avatar.group); };
function danceGone(z, D, quiet) {
  for (const a of D.dancers) { if (quiet) { a.removed = true; if (a.avatar) R.scene.remove(a.avatar.group); } else windAway(a); }
  D.dancers.length = 0;
  if (D.leader && !D.leader.dead) { if (quiet) { D.leader.removed = true; if (D.leader.avatar) R.scene.remove(D.leader.avatar.group); } else { D.leader.hpFloor = 0; kill(D.leader, G.player); } }
  D.leader = null; D.it.used = true; D.stumble = 0; D.made = true;
}
function danceTick(z, D, dt) {
  const F = G.hero.flags, f = D.f, pl = G.player;
  if (F['dance' + D.k]) { if (D.dancers.length || D.leader) danceGone(z, D, false); return; }
  const dpl = pl ? Math.hypot(pl.x - f.x, pl.z - f.z) : 1e9;
  if (!D.made) { if (dpl < DANCE10.far) danceMake(z, D); return; }
  const L0 = D.leader, guest = NET.mode === 'guest';
  // (a guest's leader is the host's: found among the host's creatures by its kind and place)
  const lead = L0 && !L0.dead ? L0 : guest ? G.actors.find((a) => a.kind === 'leader10' && !a.dead && Math.hypot(a.x - f.x, a.z - f.z) < f.r + 1) : null;
  if (!guest && (!L0 || L0.dead || L0.removed)) return;
  const stumbled = D.stumble > 0;
  if (!stumbled) D.phase += dt * DANCE10.w;
  // everyone to her place on the ring (the leader's is hers on the host; a guest's leader is moved by the host's snapshot)
  const n = DANCE10.n + 1, place = (a, i) => { const ang = D.phase + (i * Math.PI * 2) / n; a.x = f.x + Math.sin(ang) * DANCE10.r; a.z = f.z + Math.cos(ang) * DANCE10.r; a.rot = ang + Math.PI / 2; a.home = a.rot; a.npcSpeed = stumbled ? 0 : DANCE10.w * DANCE10.r; };
  if (L0 && !guest) { place(L0, 0); L0.floor10.ang = D.phase; L0.npcSpeed = stumbled ? 0 : DANCE10.w * DANCE10.r; if (L0.mark10) { L0.mark10.rotation.y += dt * 2.4; L0.mark10.position.y = 2.25 + Math.sin(z.act10.clock * 3) * 0.08; } }
  D.dancers.forEach((a, i) => place(a, i + 1));
  if (lead) { D.it.x = lead.x; D.it.z = lead.z; }
  // on the floor she has no voice while the dance turns
  if (pl && !pl.dead && !stumbled && dpl < f.r + 0.3) {
    mute10(MUTE10.floor, 'floor');
    if (!D.warned) { D.warned = true; emit('toast', t('dance10.in'), 'quest'); }
  }
  if (guest) return;
  // the stumble: at her floor the dance stops and the kerchief is bare for a while; not taken, it all begins again
  if (!stumbled && L0.hp <= L0.hpMax * 0.0501) {
    D.stumble = DANCE10.stumble; L0.stumble = D.stumble; L0.avatar?.play('kneel', 1); D.it.used = false;
    emit('toast', t('dance10.stumble'), 'quest'); ring(L0.x, L0.z, 3, 0xffe9a0, 1.0); Audio.sfx('callHorn', { x: L0.x, z: L0.z, vol: 0.2 });
    return;
  }
  if (stumbled) {
    D.stumble -= dt; L0.stumble = D.stumble;
    if (D.stumble <= 0) { D.stumble = 0; L0.stumble = 0; L0.hp = L0.hpMax * DANCE10.back; D.it.used = true; L0.avatar?.anim.stop?.(0.2); emit('toast', t('dance10.again'), 'quest'); }
    return;
  }
  // the gusts: a cone from the pole every few seconds, going round the floor like a clock's hand (only while someone is by)
  if (dpl > f.r + 14) { D.gustT = 1.5; return; }
  D.gustT -= dt;
  if (D.gustT <= 0) {
    D.gustT = D10(DANCE10.gust); D.gustA += DANCE10.step;
    const ang = D.gustA, src = L0;
    teleCone(f.x, f.z, ang, f.r, DANCE10.arc, DANCE10.tell, 0xfff0c0);
    later(DANCE10.tell, () => {
      if (G.zone !== z || G.hero.flags['dance' + D.k] || D.stumble > 0 || !src || src.dead) return;
      Audio.sfx('whirlwind', { x: f.x, z: f.z, vol: 0.5 });
      for (let i = 0; i < 10; i++) { const g = ang + rand.range(-DANCE10.arc, DANCE10.arc), u = rand.range(1, f.r); puff(f.x + Math.sin(g) * u, 0.8, f.z + Math.cos(g) * u, 1, 0xf4ecd4, 0.8, 1.0, 0.7); }
      const hit = (p) => { if (!p.dead && inCone(f.x, f.z, ang, f.r, DANCE10.arc, p)) damage(src, p, 0, { share: D10(DANCE10.share), push: DANCE10.push, kx: p.x - f.x, kz: p.z - f.z }); };
      if (G.player) hit(G.player);
      for (const p of NET.remotes || []) hit(p);
    });
  }
}
// (a blow from off the floor: combat.js damage tells her so, once in a while)
on('dance10Out', () => { const pl = G.player; if (!pl || (pl.outToast || 0) > G.time) return; pl.outToast = G.time + 5; emit('toast', t('dance10.out'), 'quest'); });
// the kerchief snatched: the dance stops for good
on('kerchief10', (it, z) => {
  if (!z?.act10 || G.zone !== z || it.used || NET.mode === 'guest') return;
  const D = z.act10.dances.find((q) => q.k === it.k), F = G.hero.flags; if (!D || F['dance' + D.k]) return;
  F['dance' + D.k] = true; it.used = true;
  Audio.sting?.('memory'); ring(D.f.x, D.f.z, D.f.r, 0xfff0c0, 1.2); shake(0.2);
  danceGone(z, D, false);
  for (const w of z.act10.whirls) if (w.third === D.k) w.fade = true;
  z.checkpoint = z.map.nearestFloor(D.f.x + D.f.r + 1.5, D.f.z, 3) || z.checkpoint;
  const n = dances10(F);
  emit('toast', t(n >= 3 ? 'dance10.all' : 'dance10.done', n), n >= 3 ? 'big' : 'quest');
  if (n >= 3 && !F.bowlsHint && F.milk10) { F.bowlsHint = true; later(6, () => emit('toast', t('q.bowlsHint'), 'quest')); }
  writeSave();
  emit('dance10', D, z, n);
});

// ---------- Milk and Honey: a bowl left on each of the nine wayside stones ----------
function stoneLook(z, it) {
  const F = G.hero.flags, given = !!F['bowl10_' + it.k];
  it.look?.setBowl(given);
  // (she has bowls to leave once Elianthe has given them: the act begun, or done)
  it.used = given || !(F.milk10 || F.act10 || G.hero.quest >= 65);
}
on('quest', () => { const z = G.zone; if (z?.id === 'floors' && z.act10) for (const it of z.act10.stones) stoneLook(z, it); });
on('stone10', (it, z) => {
  if (!z?.act10 || G.zone !== z || it.used || NET.mode === 'guest') return;
  const F = G.hero.flags; F['bowl10_' + it.k] = true; stoneLook(z, it);
  for (const w of z.act10.whirls) if (w.stone === it) w.fade = true;
  Audio.sfx('heal', { x: it.x, z: it.z, vol: 0.5 }); ring(it.x, it.z, 3.4, 0xfff0c0, 1.0); glowBurst(it.x, 1.2, it.z, 0xfff4d0, 14, 2, 0.3, 0.7);
  const n = bowls10(F);
  emit('toast', t('stone10.done'), 'quest'); later(1.6, () => emit('toast', t('q.bowls', n), 'quest'));
  if (n >= 9 && !F.bowls10) { F.bowls10 = true; refreshStats(); later(3.4, () => { emit('toast', t('q.bowlsAll'), 'big'); Audio.sting?.('memory'); }); emit('bowls10'); }
  writeSave();
  emit('stoneGiven10', it, z, n);
});

// ---------- Mechanic 3: Shade and the Dams ----------
// the Drakos's eye: whatever stands in the sun in his gully is thrown at; the plane trees' shade hides her
function eyeTick(z, dt) {
  const A = z.act10, E = A.eye, pl = G.player, S = z.L.spots, F = G.hero.flags;
  // the boulders in the air
  for (const r of A.rocks) { r.t += dt; const u = clamp(r.t / r.dur, 0, 1); r.mesh.position.set(r.x0 + (r.x - r.x0) * u, r.y0 * (1 - u) + Math.sin(u * Math.PI) * 6, r.z0 + (r.z - r.z0) * u); r.mesh.rotation.x += dt * 4; r.mesh.rotation.z += dt * 2.6; if (u >= 1 && !r.done) { r.done = true; land(z, r); } }
  if (A.rocks.some((r) => r.done)) { for (const r of A.rocks) if (r.done) hide(z, r.mesh); A.rocks = A.rocks.filter((r) => !r.done); }
  if (F.drakosRest || !pl || pl.dead || G.mode !== 'play' || G.panel) return;
  const c = S.camp, a = S.arena;
  if ((c && Math.hypot(pl.x - c.x, pl.z - c.z) < EYE10.camp) || (a && Math.hypot(pl.x - a.x, pl.z - a.z) < a.r + 1) || (z.boss && z.boss.awake && !z.boss.dead)) { E.t = Math.max(E.t, EYE10.first); return; }
  if (shadeAt(pl.x, pl.z)) { E.t = Math.max(E.t, EYE10.first); return; }
  E.t -= dt;
  if (E.t > 0) return;
  E.t = D10(EYE10.every); E.n = (E.n || 0) + 1;
  throwAt(z, pl.x, pl.z, D10(EYE10.tell));
  if (!F.eyeSeen) { F.eyeSeen = true; later(0.3, () => emit('toast', t('q.boulder'), 'quest')); }
}
export function throwAt(z, x, zz, tell) {
  const A = z.act10, s = z.L.spots.spring || z.L.spots.arena || { x, z: zz + 40 };
  teleCircle(x, zz, EYE10.r, tell, 0xffb070);
  const dx = s.x - x, dz = s.z - zz, l = Math.hypot(dx, dz) || 1, m = show(z, boulderMesh(1.15));
  A.rocks.push({ x, z: zz, x0: x + (dx / l) * 26, z0: zz + (dz / l) * 26, y0: 16, t: 0, dur: tell, mesh: m, done: false });
  Audio.sfx('trollRoar', { x: x + (dx / l) * 30, z: zz + (dz / l) * 30, vol: 0.35 });
}
function land(z, r) {
  if (r.boss) return;
  explosion(r.x, r.z, EYE10.r, 0xc8bca4, { smoke: 0x9a8e78, shake: 0.4 }); Audio.sfx('slam', { x: r.x, z: r.z });
  const pl = G.player;
  if (pl && !pl.dead && Math.hypot(pl.x - r.x, pl.z - r.z) < EYE10.r + (pl.radius || 0.5) * 0.5) damage(hazard(z, r.x, r.z), pl, 0, { share: EYE10.share, pure: true, slow: { t: 0.6, k: 0.5 } });
  emit('boulder10', r.x, r.z);
}
// (the Drakos's own throws in his fight, ai.js DRAKOS 'boulder': the stone seen in the air; the blow is the move's)
on('boulderFly', (x0, z0, x, zz, dur) => { const z = G.zone; if (!z?.act10) return; z.act10.rocks.push({ x, z: zz, x0, z0, y0: 3.5, t: 0, dur, mesh: show(z, boulderMesh(1.2)), done: false, boss: true }); });
// a dam as the flags have it (snap: at once, an entry; else its gate rolls aside and the water comes down)
function damLook(z, it, open) {
  const P10 = z.lvl?.act10 || {}, k = it.k;
  it.used = open;
  P10.dams?.find((q) => q.k === k)?.open(open ? 1 : 0);
  P10.sluices?.find((q) => q.k === k)?.setPulled(open);
  P10.pools?.find((q) => q.k === k)?.setOpen(open);
  P10.runs?.find((q) => q.k === k - 1)?.setFlow(open ? 1 : 0);
}
on('dam10', (it, z) => {
  if (!z?.act10 || G.zone !== z || it.used || NET.mode === 'guest') return;
  const F = G.hero.flags, P10 = z.lvl?.act10 || {}, k = it.k;
  F['dam' + k] = true; it.used = true;
  damOpen(z, k, it.dam);
  // the pool's Wind-maids go with the water (they leave: no loot, nobody struck down)
  for (const a of G.actors) { if (a.kind !== 'anemiki' || a.dead || a.removed) continue; const pk = z.packs.find((p) => p.id === a.packId); if (pk?.pool === k) windAway(a); }
  z.checkpoint = z.map.nearestFloor(it.x, it.z + 1.2, 3) || z.checkpoint;
  const n = dams10(F);
  emit('toast', t(n >= 3 ? 'dam10.all' : 'dam10.done', n), n >= 3 ? 'big' : 'quest');
  writeSave();
  emit('dam10', it, z, n);
  void P10;
});
function damOpen(z, k, d) {
  const P10 = z.lvl?.act10 || {}, dam = k ? P10.dams?.find((q) => q.k === k) : P10.greatDam, sl = k ? P10.sluices?.find((q) => q.k === k) : P10.greatSluice;
  const pool = k ? P10.pools?.find((q) => q.k === k) : P10.spring, run = P10.runs?.find((q) => q.k === (k ? k - 1 : 3));
  sl?.setPulled(true); sl?.setReady?.(false);
  Audio.sfx('stoneCrack', { x: d.x, z: d.z, vol: 0.9 }); shake(0.35); puff(d.x, 0.6, d.z, 16, 0xb0a48c, 1.6, 1.6, 1.2);
  later(0.5, () => Audio.sfx('brookRoar', { x: d.x, z: d.z, vol: 0.9 }));
  if (dam) anim(z, 1.4, (u) => dam.open(u * u * (3 - 2 * u)));
  if (pool) anim(z, 2.6, (u) => { if (u >= 1) pool.setOpen(true); else pool.drop(u); });
  if (run) anim(z, 3.2, (u) => run.setFlow(u));
  for (let i = 0; i < 26; i++) later(0.2 + i * 0.05, () => { if (G.zone === z) P({ add: false, x: d.x + rand.range(-1.5, 1.5), y: rand.range(0, 0.6), z: d.z + rand.range(-1.5, 1.5), vx: rand.range(-2, 2), vy: rand.range(1.5, 4), vz: rand.range(-2, 2), life: rand.range(0.5, 1), size: rand.range(0.12, 0.26), size1: 0.08, color: Math.random() < 0.5 ? 0xe8f6ff : 0x9ad4f4, alpha: 0.9, alpha1: 0, grav: 9 }); });
}

// ---------- the bosses' world side (ai.js KYRA and DRAKOS ask by the bus) ----------
// a bowl of milk and honey at the Marble Floor's rim is ready (k: 1-2); given, the Lady stops to it
on('kyraBowlReady', (k) => {
  const z = G.zone, it = z?.act10?.bowls?.find((q) => q.k === k); if (!it) return;
  it.ready = true; it.used = false; it.look?.setReady(true);
  emit('toast', t('bowl10.ready'), 'quest'); ring(it.x, it.z, 3, 0xfff0c0, 1.0);
});
on('bowl10', (it, z) => {
  if (!z?.act10 || G.zone !== z || it.used) return;
  it.used = true; it.ready = false; it.look?.setReady(false); it.look?.setGiven(true);
  Audio.sfx('heal', { x: it.x, z: it.z, vol: 0.5 }); ring(it.x, it.z, 8, 0xfff0c0, 1.0); glowBurst(it.x, 1.3, it.z, 0xfff4d0, 20, 3, 0.3, 0.8);
  emit('kyraBowl', it.k, it);
});
// her own kerchief: the interact stays at her side; bare to the hand at her floor
function kerchiefFollow(z) { const it = z.act10.kerchief, b = z.boss; if (it && b && b.kind === 'kyra' && !b.dead) { it.x = b.x; it.z = b.z; } }
on('kyraFloor', () => { const z = G.zone, it = z?.act10?.kerchief; if (it) { it.used = false; G.kerchiefBare = true; emit('quest'); emit('toast', t('kerchiefK.bare'), 'quest'); } });
on('kerchiefK', (it) => { it.used = true; G.kerchiefBare = false; emit('quest'); });
// the Drakos's two boasts, each answered at its stone; the Great Dam's stone at his floor
on('drakosBoastReady', (k) => {
  const z = G.zone, it = z?.act10?.boasts?.find((q) => q.k === k); if (!it) return;
  it.ready = true; it.used = false; it.look?.setReady(true);
  emit('toast', t('boast10.ready' + k), 'quest'); ring(it.x, it.z, 3, 0xfff0c0, 1.0);
});
on('boast10', (it, z) => {
  if (!z?.act10 || G.zone !== z || it.used) return;
  it.used = true; it.ready = false; it.look?.setUsed(true);
  if (it.k === 1) { Audio.sfx('seedSpill', { x: it.x, z: it.z, vol: 0.7 }); puff(it.x, 1.0, it.z, 8, 0xfff8e0, 0.8, 1.0, 0.8); }
  else { Audio.sfx('crow', { x: it.x, z: it.z, vol: 0.35 }); for (let i = 0; i < 12; i++) later(i * 0.08, () => { if (G.zone === z) P({ add: false, x: it.x, y: 1 + i * 0.9, z: it.z, vx: rand.range(-0.4, 0.4), vy: 2, vz: rand.range(-0.4, 0.4), life: 0.6, size: 0.14, size1: 0.04, color: 0x9a7a48, alpha: 1, alpha1: 0 }); }); }
  ring(it.x, it.z, 8, 0xfff0c0, 1.0);
  emit('drakosBoast', it.k, it);
});
on('drakosFloor', () => { const z = G.zone, g = z?.act10?.great; if (g) { g.used = false; G.great10Bare = true; z.lvl?.act10?.greatSluice?.setReady(true); ring(g.x, g.z, 5, 0xfff0c0, 1.2); emit('quest'); emit('toast', t('great10.bare'), 'quest'); } });
on('great10', (it, z) => {
  if (!z?.act10 || G.zone !== z) return;
  it.used = true; G.great10Bare = false; emit('quest');
  damOpen(z, 0, z.L.spots.greatDam);
});
const sky10 = (a) => { const z = G.zone; if (!z?.act10) return; if (a?.kind === 'kyra') setAtmosphere(ATMOS.floorsFight); if (a?.kind === 'drakos') setAtmosphere(ATMOS.gullyFight); };
on('bossIntro', sky10); on('bossBack', sky10);
// the boss rests: the Lady stands with her arms down, her maids gone; the Drakos sits down in his spring
on('bossRest', (kind, a) => {
  const z = G.zone; if (!z?.act10) return;
  if (kind === 'kyra') { setAtmosphere(ATMOS.floors); for (const m of G.actors) if (m.kind === 'anemiki' && !m.dead) windAway(m); for (const it of z.act10.bowls) { it.used = true; it.ready = false; it.look?.setReady(false); } z.act10.kerchief.used = true; if (!a?.echo) { for (const w of z.act10.whirls) w.fade = true; Audio.mood({ rest: 1 }); later(9, () => { Audio.mood({ rest: 0 }); if (G.zone?.id === 'floors') Audio.music('floors'); }); } }
  if (kind === 'drakos') { setAtmosphere(ATMOS.gully); for (const it of z.act10.boasts) { it.used = true; it.ready = false; } if (z.act10.great) z.act10.great.used = true; if (a && !a.echo) { a.sit10 = true; Audio.mood({ rest: 1 }); later(10, () => { Audio.mood({ rest: 0 }); if (G.zone?.id === 'gully') Audio.music('gully'); }); } }
});

// ---------- the echoes after the act (story.js 'echo') ----------
function echoes10(z) {
  const F = G.hero.flags, S = z.L.spots;
  if (!F.act10 || z.interact.some((it) => it.kind === 'echo')) return;
  if (z.id === 'floors' && S.arena && F.kyraRest) { const p = z.map.nearestFloor(S.arena.x + 4, S.arena.z - S.arena.r + 3, 3); if (p) echoAt(z, 'kyra', p.x, p.z); }
  if (z.id === 'gully' && S.greatDam && F.drakosRest) { const p = z.map.nearestFloor(S.greatDam.stone.x - 2.5, S.greatDam.stone.z + 2.5, 3); if (p) echoAt(z, 'drakos', p.x, p.z); }
}
// an echo's fight laid out as the first one was (story.js 'echo'), and put back after
export function echo10Set(z, k) {
  if (!z?.act10) return;
  if (k === 'kyra') { for (const it of z.act10.bowls) { it.used = true; it.ready = false; it.look?.setReady(false); it.look?.setGiven(false); } z.act10.kerchief.used = true; return; }
  for (const it of z.act10.boasts) { it.used = true; it.ready = false; it.look?.setReady(false); }
  if (z.act10.great) z.act10.great.used = true;
}
export function echo10Clear(z, k) {
  if (!z?.act10) return;
  // (the zone's own sky again: the echo's rise set the fight's, bossIntro, and an echo's end says no bossRest)
  if (G.zone === z) setAtmosphere(k === 'kyra' ? ATMOS.floors : ATMOS.gully);
  if (k === 'kyra') { for (const it of z.act10.bowls) { it.used = true; it.ready = false; it.look?.setReady(false); it.look?.setGiven(true); } z.act10.kerchief.used = true; G.kerchiefBare = false; return; }
  for (const it of z.act10.boasts) { it.used = true; it.ready = false; it.look?.setUsed(true); }
  if (z.act10.great) { z.act10.great.used = true; z.lvl?.act10?.greatSluice?.setReady(false); } G.great10Bare = false;
}

// ---------- co-op (protocol 11): what the host's snapshot says of the zone, laid on a guest's page ----------
export function snap10(z) {
  const A = z.act10; if (!A) return null;
  const bits = (list, on) => list.reduce((m, it) => (on(it) ? m | (1 << it.k) : m), 0);
  return [Math.round(A.clock * 10) % 100000, bits(A.dances, (D) => D.stumble > 0), bits(A.bowls, (it) => it.ready && !it.used), bits(A.boasts, (it) => it.ready && !it.used), A.kerchief && !A.kerchief.used ? 1 : 0, A.great && !A.great.used ? 1 : 0, ...A.dances.map((D) => Math.round(D.phase * 100) % 628)];
}
export function guest10(z, c) {
  const A = z?.act10; if (!A || !Array.isArray(c)) return;
  const [clk, st, bw, bo, kb, gb] = c;
  if (Math.abs(A.clock - clk / 10) > 0.6) A.clock = clk / 10;
  A.dances.forEach((D, i) => { const on = !!(st & (1 << D.k)); D.stumble = on ? 1 : 0; D.it.used = !on; if (c[6 + i] != null && Math.abs(angleDiff(D.phase, c[6 + i] / 100)) > 0.25) D.phase = c[6 + i] / 100; });
  for (const it of A.bowls) { const on = !!(bw & (1 << it.k)); if (on !== !!it.ready) { it.ready = on; it.used = !on; it.look?.setReady(on); } }
  for (const it of A.boasts) { const on = !!(bo & (1 << it.k)); if (on !== !!it.ready) { it.ready = on; it.used = !on; it.look?.setReady(on); } }
  if (A.kerchief) A.kerchief.used = !kb;
  if (A.great) { A.great.used = !gb; z.lvl?.act10?.greatSluice?.setReady(!!gb); }
}
// (the act as the host's flags have it, laid on this page's zone again: net/coop.js presenceAgain)
export function act10Presence(z) {
  const A = z?.act10; if (!A) return;
  const F = G.hero.flags;
  if (z.id === 'floors') {
    for (const D of A.dances) if (F['dance' + D.k] && (D.dancers.length || D.leader)) danceGone(z, D, false);
    for (const w of A.whirls) if ((w.third && F['dance' + w.third]) || (w.stone && F['bowl10_' + w.stone.k])) w.fade = true;
    for (const it of A.stones) stoneLook(z, it);
    return;
  }
  for (const it of A.dams) if (!!F['dam' + it.k] !== !!it.used) { if (F['dam' + it.k]) { it.used = true; damOpen(z, it.k, it.dam); } else damLook(z, it, false); }
  if (F.drakosRest && A.great && !z.lvl?.act10?.spring?.isOpen) damOpen(z, 0, z.L.spots.greatDam);
}
void number;
