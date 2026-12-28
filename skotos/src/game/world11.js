// Act XI's world (docs/act11-contract.md §1-2, §6-10, §12-13): the Reedbeds and the Bridge as the flags have them, the act's
// three mechanics (the Shadow, the River's Stones, the Reeds and the Foundations), the Master Mason's ring, bread and reed
// and the Stoicheio's lamps and name stone for the two fights (ai.js MASTORAS, STOICHEIO drive them by the bus), the echoes
// and the Nine Waters.
// world.js calls act11Zone (once, when the zone is built), act11Enter (every entry), act11Tick (every frame in the zone) and
// riverRoad (Whitecliff, built and entered); this file imports world.js's helpers and uses them only at run time.
import { G, later, standing, fighting } from './state.js';
import { R, setAtmosphere, shake, addLight, removeLight } from '../gfx/gfx.js';
import { ATMOS } from '../world/atmos.js';
import { ring, glowBurst, puff, P, teleCircle, teleLine, killTele, splash } from '../gfx/fx.js';
import { spawnNpc } from './actors.js';
import { damage } from './combat.js';
import { shadeAt } from './light.js';
import { emit, on } from '../ui/bus.js';
import Audio from '../audio/audio.js';
import { t } from '../i18n/i18n.js';
import { writeSave } from './save.js';
import { NET, heroes } from '../net/state.js';
import { touch, takeExit, echoAt, ZONES } from './world.js';
import { shadowSet, reedMesh, stoneMesh, wispMesh, waterScroll11 } from '../world/build11.js';
import { sunEnter, sunTick } from './sun7.js';
import { refreshStats } from './stats.js';
import { rand, clamp, angleTo } from '../core/util.js';

// the Shadow, the Measure, the River's Stones (contract §6-7, first pass); the fords' water (§4 L.wade, §6 Wading)
export const SHADOW11 = { len: [5.2, 4.6, 4.6, 4.4, 4.4, 4.4], w: 0.9, near: 0.8, body: 1.2, pin: 2.0, again: 6, take: 1.35, boss: { len: 9, stagger: 0.8, take: 1.2, t: 3, again: 12 }, shade: 0.25, shadePinned: 1.5, far: 32, max: 40 };
export const MEASURE11 = { tell: [1.8, 1.4, 1.4, 1.3, 1.3, 1.3], r: 1.3, sec: [4, 6, 6, 6.5, 6.5, 6.5], move: 0.75, take: 1.15, snap: 0.9, every: 9, first: [3, 5] };
export const STONES11 = { every: [12, 9, 9, 8, 8, 8], tell: [2.0, 1.6, 1.6, 1.5, 1.5, 1.5], share: 14, push: 3, foe: 20, near: 26, daze: 0.5 };
export const WADE11 = 0.8;
const D11 = (tab) => tab[G.hero?.diff ?? 1] ?? tab[1];
export const posts11 = (F = G.hero.flags) => [1, 2, 3].filter((k) => F['post11_' + k]).length;
export const piers11 = (F = G.hero.flags) => [1, 2, 3].filter((k) => F['pier11_' + k]).length;
export const waters11 = (F = G.hero.flags) => { let n = 0; for (let k = 1; k <= 9; k++) if (F['water11_' + k]) n++; return n; };
// a cell the layout marks (a Uint8 a cell, as L.shade): the fords' shallow water (L.wade: x0.8 for a hero, player.js, and her
// foes, ai.js) and the lee behind each pier's foot (L.lee11: out of the Stoicheio's pull, ai.js)
const cellOf = (arr, x, zz) => { const L = G.zone?.L; if (!L || !arr) return false; const cx = Math.floor(x), cz = Math.floor(zz); return cx >= 0 && cz >= 0 && cx < L.w && cz < L.h && !!arr[cz * L.w + cx]; };
export const wade11 = (x, zz) => cellOf(G.zone?.L?.wade, x, zz);
export const lee11 = (x, zz) => cellOf(G.zone?.L?.lee11, x, zz);
// what strikes her with no creature behind it (the River's Stones): enough of an actor for combat.js hurtHero
const hazard = (z, x, zz) => ({ x, z: zz, team: 'hazard', def: {}, level: z.level, radius: 0.5 });
const show = (z, m) => { if (!m) return m; z.extra.push(m); if (G.zone === z) R.scene.add(m); return m; };
const hide = (z, m) => { if (!m) return; const i = z.extra.indexOf(m); if (i >= 0) z.extra.splice(i, 1); m.parent?.remove(m); m.traverse?.((o) => { if (o.material?.userData?.own) o.material.dispose(); }); };
// the zone's sky, or its plain row while a fight's is not in yet (atmos.js: reedsFight, bridgeFight)
const atmos = (k) => ATMOS[k] || ATMOS[k.replace('Fight', '')];
const resting = (F, kind) => (kind === 'mastoras' ? !!(F.masonRest || F.mastorasRest) : !!(F.riverRest || F.stoicheioRest));

// ---------- the way in: the River Road out of Whitecliff, there from the hook (quest 72) on ----------
export function riverRoad(z) {
  const L = z?.L, h = G.hero; if (!L || L.exits.some((e) => e.to === 'reeds')) return;
  if (!(h.quest >= 72 || h.flags.call11 || h.flags.act11 || (h.act11 ?? -1) >= 0)) return;
  const sp = L.spots.riverRoad || { x: 7.8, z: 65.1 }, p = z.map.nearestFloor(sp.x, sp.z, 6); if (!p) return;
  const e = { x: p.x, z: p.z, to: 'reeds', label: 'exit.reeds', act11: true };
  L.exits.push(e);
  z.interact.push({ kind: 'exit', to: e.to, x: e.x, z: e.z, r: 2.4, prompt: e.label, use: () => takeExit(z, e) });
}
on('quest', () => { const z = G.zone; if (z?.id === 'town') riverRoad(z); });

// ---------- building a zone (once) ----------
// where each boss waits (and its echo rises: story.js 'echo'): the Master Mason by the keystone on its north side, facing
// the way in; the Stoicheio at the beach's edge of the Deep Pool, toward the arena's middle
export function bossAt11(z, kind) {
  const S = z?.L?.spots; if (!S?.arena) return null;
  if (kind === 'mastoras') { const k = S.keystone || S.arena; return z.map.nearestFloor(k.x, k.z - 2.2, 4) || { x: S.arena.x, z: S.arena.z }; }
  const Pq = S.pool || S.arena, dx = S.arena.x - Pq.x, dz = S.arena.z - Pq.z, d = Math.hypot(dx, dz) || 1, r = (Pq.r || 6) + 2.5;
  return z.map.nearestFloor(Pq.x + (dx / d) * r, Pq.z + (dz / d) * r, 4) || { x: S.arena.x, z: S.arena.z };
}
export function act11Zone(z) {
  const S = z.L.spots, P11 = z.lvl?.act11 || {}, F = G.hero.flags;
  z.cells = true;
  const A = z.act11 = { clock: 0, light: lightOf(z), shadows: null, posts: [], springs: [], piers: [], lanes: [], rolling: [], measures: [], ring: null, bread: null, reed: null, lamps: [], name: null, npcs: {}, anims: [], wisps: [], stoneT: 4, calm: false, sink: null };
  // (one drawn set of soft shadows for the zone: build11 shadowSet; the rule below never needs it drawn)
  // (on this zone's own ground: build11's default is the layout it built last, which is this one only while nothing else
  // was built between)
  try { A.shadows = shadowSet(SHADOW11.max, z.L) || null; show(z, A.shadows?.mesh); } catch (e) { console.warn('shadowSet', e); A.shadows = null; }
  const talker = (a, kind, x, zz) => z.interact.push({ kind: 'npc', npc: kind, actor: a, x, z: zz, r: 2.4, prompt: 'talk', use: () => emit('talk', kind, a) });
  // a person of the act on the nearest body the game holds (the Ash set's smith for a mason, a boot villager else, or when
  // the set is not in); kind: the talk's (story.js 'talk')
  const person = (body, N, kind, tint) => {
    if (!N) return null;
    const rot = N.rot ?? N.r ?? 0; let a = null;
    for (const b of [body, 'villager']) { try { a = spawnNpc(b, N.x, N.z, rot); break; } catch (e) { a = null; } }
    if (!a) return null;
    a.home = rot; a.npc = kind; if (tint) a.avatar?.setTint?.(tint[0], tint[1]);
    z.actors.push(a); talker(a, kind, N.x, N.z);
    return a;
  };
  const N = S.npcs || {}, lime = [0xd8d0c0, 0.9];
  if (z.id === 'reeds') {
    // old Stamatis at the Ferryman's Hut; the three masons and young Lias at the masons' camp
    A.npcs.ferryman = person('villager', N.ferryman, 'ferryman');
    A.npcs.masons = (N.masons || []).map((m) => person('ashsmith', m, 'mason', lime)).filter(Boolean);
    A.npcs.apprentice = person('villager', N.apprentice, 'apprentice');
    // the Bridge-foot past the Stone-yard's south gap, open once the Master Mason has rested
    const bf = S.bridgeFoot;
    if (bf && !z.L.exits.some((e) => e.to === 'bridge')) {
      const p = z.map.nearestFloor(bf.x, bf.z - 1, 3) || bf, e = { x: p.x, z: p.z, to: 'bridge', label: 'exit.bridge', locked: 'masonRest', act11: true };
      z.L.exits.push(e); z.interact.push({ kind: 'exit', to: e.to, x: e.x, z: e.z, r: 2.6, prompt: e.label, locked: e.locked, use: () => takeExit(z, e) });
    }
    // the three measuring posts (§8): a long touch pulls the measured reeds, a blow breaks it
    for (const p of S.posts || []) {
      const it = { kind: 'post11', k: p.k, x: p.x, z: p.z, r: 2.6, prompt: 'post11.pull', used: !!F['post11_' + p.k], look: P11.posts?.find((q) => q.k === p.k) };
      it.use = () => { if (it.used) return; touch(1.8, it, 0.9, () => emit('post11', it, z), { take: true }); };
      A.posts.push(it); z.interact.push(it);
    }
    // the Stone-yard (§9): his ring dropped at the rim, the masons' bread and salt on the keystone, readied one a phase
    const rg = S.yardRing || P11.ring, br = S.yardBread || P11.bread;
    if (rg) { const it = A.ring = { kind: 'ring11', k: 1, x: rg.x, z: rg.z, r: 2.6, prompt: 'ring11.give', used: true, ready: false, look: P11.ring }; it.use = () => { if (it.used || !it.ready) return; touch(1.5, it, 0.6, () => emit('ring11', it, z), { take: false }); }; z.interact.push(it); }
    if (br) { const it = A.bread = { kind: 'bread11', k: 2, x: br.x, z: br.z, r: 2.8, prompt: 'bread11.give', used: true, ready: false, look: P11.bread }; it.use = () => { if (it.used || !it.ready) return; touch(1.5, it, 1.0, () => emit('bread11', it, z), { take: false }); }; z.interact.push(it); }
    // his own measured reed: an interact that goes where he goes, bare to the hand only at his floor, a heavy blow breaks it
    { const it = A.reed = { kind: 'reedK', x: S.arena?.x ?? 0, z: S.arena?.z ?? 0, r: 3.0, prompt: 'reedK.take', used: true };
      it.use = () => { if (it.used) return; touch(2.0, it, 1.3, () => emit('reedK', it, z), { take: true, tough: true }); };
      z.interact.push(it); }
    if (S.arena && !resting(F, 'mastoras')) { const p = bossAt11(z, 'mastoras'); z.bossSpot = { kind: 'mastoras', x: p.x, z: p.z }; }
  }
  if (z.id === 'bridge') {
    // the Master Mason at the masons' night fire after his rest, and two of his masons
    A.npcs.mastoras = person('ashsmith', N.mastoras, 'mastoras', [0xe8e2d4, 1.2]);
    A.npcs.masons = (N.masons || []).map((m) => person('ashsmith', m, 'mason', lime)).filter(Boolean);
    // the way back up to the Reedbeds' Bridge-foot (the layout's own, or by the night fire)
    if (!z.L.exits.some((e) => e.to === 'reeds')) {
      const c = S.reedsBack || (S.camp ? { x: S.camp.x, z: S.camp.z - 6 } : z.L.start), p = z.map.nearestFloor(c.x, c.z, 4) || c, e = { x: p.x, z: p.z, to: 'reeds', label: 'exit.reedsBack', act11: true };
      z.L.exits.push(e); z.interact.push({ kind: 'exit', to: e.to, x: e.x, z: e.z, r: 2.4, prompt: e.label, use: () => takeExit(z, e) });
    }
    // the three old foundation stones, each on its gravel bar beside its pier (§8)
    for (const p of S.piers || []) {
      const st = p.stone || p, it = { kind: 'pier11', k: p.k, x: st.x, z: st.z, r: 2.6, prompt: 'pier11.read', used: !!F['pier11_' + p.k], pier: p, look: P11.piers?.find((q) => q.k === p.k), arch: P11.arches?.find((q) => q.k === p.k) };
      it.use = () => { if (it.used) return; touch(2.5, it, 0.6, () => emit('pier11', it, z), { take: true }); };
      A.piers.push(it); z.interact.push(it);
    }
    // the River's Stones (§7): the lanes down the banks and the bars to the water (pier 0: the arena's)
    A.lanes = (z.L.lanes || []).map((q) => ({ k: q.k, x: q.x, z: q.z, dir: q.dir, len: q.len, w: q.w || 2.6, pier: q.pier || 0, asleep: false, busy: false }));
    // the beach (§10): the two lamps at the rim and the name stone at the water's edge, the fight's
    for (const l of S.lamps || []) {
      const it = { kind: 'lamp11', k: l.k, x: l.x, z: l.z, r: 2.6, prompt: 'lamp11.light', used: true, ready: false, look: P11.lamps?.find((q) => q.k === l.k) };
      it.use = () => { if (it.used || !it.ready) return; touch(1.5, it, 1.2, () => emit('lamp11', it, z), { take: false }); };
      A.lamps.push(it); z.interact.push(it);
    }
    const ns = S.nameStone;
    if (ns) { const it = A.name = { kind: 'name11', x: ns.x, z: ns.z, r: 2.8, prompt: 'name11.call', used: true, look: P11.nameStone };
      it.use = () => { if (it.used) return; touch(2.5, it, 0.8, () => emit('name11', it, z), { take: false, tough: true }); };
      z.interact.push(it); }
    if (S.arena && !resting(F, 'stoicheio')) { const p = bossAt11(z, 'stoicheio'); z.bossSpot = { kind: 'stoicheio', x: p.x, z: p.z }; }
  }
  // the Nine Waters (§12): five basins on the Reedbeds (k 1-5), four at the Bridge (k 6-9); shut until Asta's song
  for (const s of S.springs || []) {
    const it = { kind: 'spring11', k: s.k, x: s.x, z: s.z, r: 2.4, prompt: 'water11.call', promptArgs: ['water11.name.' + s.k], used: true, shut: true, look: P11.springs?.find((q) => q.k === s.k) };
    it.use = () => {
      if (it.used) return;
      if (it.shut) { const pl = G.player; if (pl && !((pl.shut11 || 0) > G.time)) { pl.shut11 = G.time + 4; emit('toast', t('water11.shut'), 'quest'); Audio.sfx('denied', { vol: 0.5 }); } return; }
      touch(2.0, it, 0.5, () => emit('spring11', it, z), { take: false });
    };
    A.springs.push(it); z.interact.push(it);
    springLook(z, it);
  }
}

// ---------- every entry: the zone as the flags have it ----------
export function act11Enter(z) {
  const F = G.hero.flags, S = z.L.spots, P11 = z.lvl?.act11 || {}, A = z.act11;
  if (F.act11 && NET.mode !== 'guest') for (const m of z.actors) if ((m.kind === 'neroiskios' || m.kind === 'nerovourlo') && !m.dead && !m.removed && !m.echo) { m.dead = true; m.hp = 0; m.remove(); }
  if (G.player?.buffs) delete G.player.buffs.measured;
  for (const a of A.anims) a.fn(1);
  A.anims.length = 0;
  for (const m of A.measures) { killTele(m.tele); hide(z, m.reed); }
  A.measures.length = 0;
  for (const s of A.rolling) hide(z, s.m);
  A.rolling.length = 0; A.stoneT = 4;
  for (const w of A.wisps) hide(z, w.m);
  A.wisps.length = 0;
  for (const ln of A.lanes) ln.busy = false;
  A.light = lightOf(z);
  // the shadows begin again: nothing pinned
  for (const a of z.actors) if (a.pin11 || a.pinT11 || a.pinAgain11) a.pin11 = a.pinT11 = a.pinAgain11 = 0;
  // (a boss still at its floor keeps its reed or its stone bare; else they wait for the fight)
  // (and one she fell to, or left, keeps its life: what it had made ready stays ready, what was given stays given)
  const b = z.boss, floored = (k) => !!(b && b.kind === k && !b.dead && b.floored), fight = (k) => fighting(z, k);
  if (z.id === 'reeds') {
    // (after the act: the river's name cut in the keystone, and the flood running slower in its bed, §12)
    P11.keystone?.userData?.setNamed?.(!!F.act11); P11.river?.setCalm?.(!!F.act11);
    for (const it of A.posts) postLook(z, it, !!F['post11_' + it.k]);
    if (!fight('mastoras')) for (const it of [A.ring, A.bread]) if (it) { it.used = true; it.ready = false; it.look?.setReady?.(false); it.look?.setGiven?.(resting(F, 'mastoras') && !standing(z, 'mastoras')); }
    if (A.reed) { A.reed.used = !floored('mastoras'); G.reedKBare = !A.reed.used; }
    G.name11Bare = false;
    const c = S.camp; if (c) z.checkpoint = z.map.nearestFloor(c.x, c.z, 3);
    for (const it of A.posts) if (F['post11_' + it.k]) z.checkpoint = wakeBy(z, it) || z.checkpoint;
  }
  if (z.id === 'bridge') {
    // (while its echo stands the river is up again, its lamps dark and its name uncalled: echo11Set)
    const done = resting(F, 'stoicheio') && !standing(z, 'stoicheio');
    for (const it of A.piers) pierLook(z, it, !!F['pier11_' + it.k]);
    P11.deck?.setWhole?.(!!F.act11);
    // (a lit lamp's pool of light: every entry lays it again, leaving a zone clears every light)
    for (const it of A.lamps) { const lit = fight('stoicheio') ? !!it.src : done; if (!fight('stoicheio')) { it.used = true; it.ready = false; it.look?.setReady?.(false); } it.look?.setLit?.(lit); it.src = lit && it.look?.light ? addLight(it.look.light) : null; }
    if (A.name) { A.name.used = !floored('stoicheio'); A.name.look?.setReady?.(!A.name.used); A.name.look?.setCalled?.(done); G.name11Bare = !A.name.used; }
    G.reedKBare = false;
    A.calm = done; P11.pool?.setCalm?.(done);
    const c = S.camp; if (c) z.checkpoint = z.map.nearestFloor(c.x, c.z, 3);
    for (const it of A.piers) if (F['pier11_' + it.k]) z.checkpoint = wakeBy(z, it) || z.checkpoint;
  }
  lanesLook(z);
  for (const it of A.springs) springLook(z, it);
  echoes11(z);
  sunEnter(z);
}
const wakeBy = (z, it) => z.map.nearestFloor(it.x, it.z + 1.4, 3);

// ---------- every frame ----------
export function act11Tick(z, dt) {
  const A = z.act11; if (!A) return;
  A.clock += dt;
  waterScroll11?.(dt);
  sunTick(z, dt);
  for (const a of A.anims) { a.t += dt; a.fn(clamp(a.t / a.dur, 0, 1)); }
  if (A.anims.length) A.anims = A.anims.filter((a) => a.t < a.dur);
  shadowsTick(z, dt);
  measuresTick(z, dt);
  if (z.id === 'bridge') stonesTick(z, dt);
  wispsTick(z, dt);
  reedFollow(z);
  // the two at rest: the Master Mason sits on the keystone (ai.js restBody); the Stoicheio goes back into the Deep Pool and
  // lies down in its bed (a resting boss's body is drawn where a.x, a.z, a.y say)
  const b = A.sink;
  if (b?.sink11 && !b.removed) {
    const Pq = z.L.spots.pool, d = Pq ? Math.hypot(Pq.x - b.x, Pq.z - b.z) : 0;
    if (d > 0.5) { const s = Math.min(d, dt * 1.4); b.x += ((Pq.x - b.x) / d) * s; b.z += ((Pq.z - b.z) / d) * s; }
    b.y = Math.max(-2.6, (b.y || 0) - dt * 0.5);
    if (b.y <= -2.6 && d <= 0.5) { b.sink11 = false; A.sink = null; }
  } else if (b) A.sink = null;
}
const anim = (z, dur, fn) => { z.act11.anims.push({ t: 0, dur, fn }); fn(0); };

// ---------- Mechanic 1: the Shadow (§6) ----------
// the light's way on the ground: away from the zone's sun (or moon), east at dusk on the Reedbeds, west under the Bridge's
// moon (atmos.js sun: the light's place from the camera's target)
function lightOf(z) {
  const s = ATMOS[ZONES[z.id]?.atmos || z.id]?.sun || (z.id === 'bridge' ? [24, 8, -2] : [-26, 7, 2]), l = Math.hypot(s[0], s[2]) || 1;
  return { dx: -s[0] / l, dz: -s[2] / l };
}
// how long a body's shadow is (from its middle): a boss's own length, everyone else's by the act's row and the body's size;
// it begins at the body's edge
const shadowLen = (a) => (a.boss ? SHADOW11.boss.len : D11(SHADOW11.len) * Math.sqrt(a.scale || 1)) + (a.radius || 0.5) * 0.5;
const shadowW = (a) => Math.min(3.4, SHADOW11.w * 2 * (a.radius || 0.5));
// a body that lays a shadow: standing on the ground and drawn (never one under the water or gone home to it, a.under; in
// the air, on her back, a prop)
const casts = (a) => !a.removed && !a.hidden && !a.under && !a.airborne && !a.submerged && !a.cling && !a.prop && !a.dormant && !((a.y || 0) < -0.6) && !!a.avatar && a.avatar.group?.visible !== false;
// is (x, z) on a's shadow: within `near` of its line, farther than `body` from it (past its body's edge) and not past its tip
function onShadow(a, x, zz, L) {
  const len = a.sh11 || 0; if (!(len > 0)) return false;
  const rx = x - a.x, rz = zz - a.z, u = rx * L.dx + rz * L.dz;
  return u > 0 && u <= len && Math.abs(rx * L.dz - rz * L.dx) < SHADOW11.near && Math.hypot(rx, rz) > SHADOW11.body + (a.radius || 0.5) * 0.5;
}
// (for ai.js: is this hero standing on that foe's shadow now; the Stoicheio's pull does not move one who pins it)
export const onShadow11 = (h, a) => !!(h && a && G.zone?.act11 && onShadow(a, h.x, h.z, G.zone.act11.light));
// the tip of a hero's shadow, kept on open floor (where the water or a wall would take it, back toward her feet); null in
// shade (no shadow there)
export function tipOf(z, h) {
  if (!h || !z?.act11 || shadeAt(h.x, h.z)) return null;
  const L = z.act11.light, len = shadowLen(h);
  for (let d = len; d > SHADOW11.body; d -= 0.3) { const x = h.x + L.dx * d, zz = h.z + L.dz * d; if (z.map.walkable(x, zz)) return { x, z: zz }; }
  return null;
}
// every frame: each living hero's and each foe's (and the people's) shadow laid within reach of the camera, and the pins:
// a hero's feet on a foe's shadow hold it (the host's actors; ai.js obeys a.pin11), a boss staggers. A guest lays the same
// clocks on its puppets for their look and her own Plumb-line (combat.js), with nothing else
function shadowsTick(z, dt) {
  const A = z.act11, L = A.light, SS = A.shadows, cx = R.cam.x, cz = R.cam.z, far2 = SHADOW11.far * SHADOW11.far, guest = NET.mode === 'guest', pl = G.player;
  const hs = [pl, ...NET.remotes].filter((h) => h && !h.dead && !h.removed);
  let n = 0;
  // (the rule counts a shadow near any hero of the party, so a host's guest far from the host pins too; only the drawing
  // keeps to this page's camera)
  const lay = (a, dark) => {
    a.sh11 = 0;
    if (!casts(a)) return;
    const seen = (a.x - cx) ** 2 + (a.z - cz) ** 2 <= far2;
    if (!seen && !hs.some((h) => (a.x - h.x) ** 2 + (a.z - h.z) ** 2 <= far2)) return;
    if (shadeAt(a.x, a.z)) return;
    const len = a.sh11 = shadowLen(a);
    if (seen && SS && n < SHADOW11.max) SS.set(n++, a.x, a.z, L.dx, L.dz, len, shadowW(a), dark);
  };
  for (const h of hs) lay(h, h === pl && pl.buffs?.measured > 0 ? 0.5 : 0);
  for (const a of z.actors) {
    if (a.remote || a === pl) continue;
    if (a.pin11 > 0) a.pin11 = Math.max(0, a.pin11 - dt);
    if (a.pinT11 > 0) a.pinT11 = Math.max(0, a.pinT11 - dt);
    if (a.pinAgain11 > 0) a.pinAgain11 = Math.max(0, a.pinAgain11 - dt);
    // (a resting boss keeps its shadow; the struck down lay none)
    if (a.dead && !(a.spared && !a.removed)) { a.sh11 = 0; continue; }
    lay(a, a.pin11 > 0 || a.pinT11 > 0 ? 1 : 0);
    if (a.team !== 'foe' || a.dead || !a.sh11 || a.pinAgain11 > 0 || (a.boss && (a.puppet ? !a.aggro : !a.awake || a.holdWake)) || G.mode !== 'play') continue;
    for (const h of hs) if (!((h.y || 0) > 0.3) && onShadow(a, h.x, h.z, L)) { pin(z, a, h, guest); break; }
  }
  SS?.count(n);
}
function pin(z, a, h, guest) {
  // (a.pinBy11: who holds a boss, for its own moves while pinT11 runs: the Stoicheio's pull does not move her, ai.js)
  if (a.boss) {
    a.pinT11 = SHADOW11.boss.t; a.pinAgain11 = SHADOW11.boss.again; a.pinBy11 = h;
    // (the stagger cuts a told move with its telegraph, as every other daze of a boss does: never one held and loosed after
    // its tell has gone; never the Stoicheio's Dive in its sink)
    if (!guest && a.sinkT11 == null) { a.dazed = Math.max(a.dazed || 0, SHADOW11.boss.stagger); if (a.move && !a.move.fired && a.tele && !a.under) { if (a.move.tele2) killTele(a.move.tele2); killTele(a.tele); a.tele = null; a.move = null; a.avatar?.play?.('hit', 0.6); } }
  }
  else { a.pin11 = SHADOW11.pin; a.pinAgain11 = SHADOW11.again; }
  if (guest) return;
  Audio.sfx('shadowPin', { x: a.x, z: a.z, vol: a.boss ? 0.9 : 0.6 });
  ring(h.x, h.z, 1.1, 0xb8a8ff, 0.45);
  if (h === G.player) shadowHint();
  emit('pinned11', a, h);
}
const shadowHint = () => { const F = G.hero.flags; if (F.shadowSeen11) return; F.shadowSeen11 = true; later(0.3, () => emit('toast', t('shadow11.first'), 'quest')); };
// (a blow on a Water-shade that is not pinned: combat.js tells, the first time a word about its shadow)
on('shade11Hit', () => { if (G.zone?.act11) shadowHint(); });

// ---------- the Measure (§6): a reed planted at the tip of her shadow (ai.js: a Reed-man's, the Master Mason's) ----------
on('measure11', (target, o = {}) => {
  const z = G.zone, A = z?.act11; if (!A || NET.mode === 'guest' || !target || target.dead || target.removed || G.mode !== 'play') return;
  const tip = tipOf(z, target); if (!tip) return;
  const tell = o.tell || D11(MEASURE11.tell), reed = show(z, reedMesh());
  if (reed) { reed.position.set(tip.x, -0.9, tip.z); reed.rotation.y = rand.range(0, 6.28); anim(z, 0.3, (u) => { reed.position.y = -0.9 * (1 - u) * (1 - u); }); }
  A.measures.push({ target, x: tip.x, z: tip.z, t: tell, reed, by: o.by || null, landed: false, left: 0, tele: teleCircle(tip.x, tip.z, MEASURE11.r, tell, 0xc0b0ff) });
  Audio.sfx('reedPlant', { x: tip.x, z: tip.z, vol: 0.7 });
});
function measuresTick(z, dt) {
  const A = z.act11, pl = G.player; if (!A.measures.length) return;
  for (const m of A.measures) {
    if (m.gone) continue;
    const h = m.target;
    if (!m.landed) {
      if ((m.t -= dt) > 0) continue;
      // the ring told: her shadow's tip still in it (and she out of the shade) is Measured; else the reed falls
      const tip = h && !h.dead && !h.removed && G.mode === 'play' ? tipOf(z, h) : null;
      if (!tip || Math.hypot(tip.x - m.x, tip.z - m.z) > MEASURE11.r) reedFall(z, m); else land(z, m);
      continue;
    }
    // planted in her shadow: broken by her step, fallen when the Measure runs out (a guest's own page keeps hers: on the host
    // the reed is only seen)
    if (h === pl) { if (!(pl.buffs.measured > 0) || pl.dead) reedFall(z, m); else if (Math.hypot(pl.x - m.x, pl.z - m.z) < MEASURE11.snap) snap(z, m, true); continue; }
    m.left -= dt;
    if (!h || h.dead || h.removed || m.left <= 0) reedFall(z, m);
    else if (Math.hypot(h.x - m.x, h.z - m.z) < MEASURE11.snap) snap(z, m, false);
  }
  if (A.measures.some((m) => m.gone)) A.measures = A.measures.filter((m) => !m.gone);
}
function land(z, m) {
  const sec = D11(MEASURE11.sec), h = m.target;
  m.landed = true; m.left = sec; killTele(m.tele); m.tele = null;
  // one reed a hero: a newer Measure takes the place of the one before
  for (const q of z.act11.measures) if (q !== m && q.landed && !q.gone && q.target === h) reedFall(z, q);
  if (h === G.player) measuredAt(h, m.x, m.z, sec, m);
  // (a guest's: sent to her page, which plants its own reed and keeps her step on it: net/coop.js)
  else if (h?.remote && h.peer) { emit('measureGuest11', h.peer, m.x, m.z, sec); Audio.sfx('measured', { x: m.x, z: m.z, vol: 0.5 }); ring(m.x, m.z, MEASURE11.r, 0xc0b0ff, 0.6); }
}
// Measured for sec seconds by a reed at (x, z): the page's own hero (a guest's too, net/coop.js 'measureGuest11'). Slow
// (player.js) and harmed more (combat.js hurtHero) until she steps on the reed or it runs out
export function measuredAt(pl, x, zz, sec, m) {
  const z = G.zone, A = z?.act11; if (!pl || pl.dead || !A || !(sec > 0)) return;
  if (!m) {
    // (on a guest's page the host's reed is not drawn: hers is planted here, the one before it falls)
    for (const q of A.measures) if (q.target === pl && !q.gone) reedFall(z, q);
    m = { target: pl, x, z: zz, t: 0, reed: show(z, reedMesh()), landed: true, left: sec };
    if (m.reed) { m.reed.position.set(x, 0, zz); m.reed.rotation.y = rand.range(0, 6.28); }
    A.measures.push(m);
  }
  pl.buffs.measured = Math.max(pl.buffs.measured || 0, sec);
  Audio.sfx('measured', { vol: 0.8 }); ring(x, zz, MEASURE11.r, 0xc0b0ff, 0.6);
  emit('measured11', sec);
  const F = G.hero.flags; if (!F.measureSeen11) { F.measureSeen11 = true; later(0.4, () => emit('toast', t('measure11.first'), 'quest')); }
}
// her step on the reed: it snaps and her shadow is hers again
function snap(z, m, own) {
  m.gone = true; killTele(m.tele);
  if (own) {
    delete G.player.buffs.measured; emit('measured11', 0);
    const F = G.hero.flags; if (!F.snapSeen11) { F.snapSeen11 = true; later(0.3, () => emit('toast', t('measure11.snap'), 'quest')); }
  }
  Audio.sfx('reedSnap', { x: m.x, z: m.z, vol: 0.8 }); puff(m.x, 0.5, m.z, 6, 0xc8b070, 0.5, 0.7, 0.6);
  const r = m.reed; if (!r) return;
  try { r.userData.snap?.(); } catch (e) { /* a reed with no breaking of its own */ }
  later(0.9, () => hide(z, r));
}
// the reed falls over and is gone (a Measure that missed, or ran out)
function reedFall(z, m) {
  m.gone = true; killTele(m.tele);
  const r = m.reed; if (!r) return;
  const r0 = r.rotation.z, k = Math.random() < 0.5 ? -1 : 1;
  anim(z, 0.55, (u) => { r.rotation.z = r0 + k * u * u * 1.45; r.position.y = -u * 0.25; if (u >= 1) hide(z, r); });
}

// ---------- Mechanic 2: the River's Stones (§7, bridge) ----------
// a lane is awake while the river is not at rest and its pier unread (the arena's, pier 0, only while the Stoicheio's fight
// is on); `asleep` kept on each for its readers
const fightOn = (z) => { const b = z.boss; return !!(b && b.kind === 'stoicheio' && b.awake && !b.dead); };
const awake = (z, ln) => !z.act11.calm && (ln.pier ? !G.hero.flags['pier11_' + ln.pier] : fightOn(z));
function lanesLook(z) { for (const ln of z.act11.lanes) ln.asleep = !awake(z, ln); }
const laneDir = (ln) => ({ sx: Math.sin(ln.dir), sz: Math.cos(ln.dir) });
// how far (x, z) is from a lane's line, and whether a body stands in it
function laneDist(ln, x, zz) { const { sx, sz } = laneDir(ln), rx = x - ln.x, rz = zz - ln.z, u = clamp(rx * sx + rz * sz, 0, ln.len); return Math.hypot(rx - sx * u, rz - sz * u); }
function inLane(ln, p) { const { sx, sz } = laneDir(ln), rx = p.x - ln.x, rz = p.z - ln.z, u = rx * sx + rz * sz; return u > -0.4 && u < ln.len + 0.4 && Math.abs(rx * sz - rz * sx) < ln.w / 2 + (p.radius || 0.5) * 0.5; }
function stonesTick(z, dt) {
  const A = z.act11;
  // the stones on their way down
  for (const s of A.rolling) {
    s.t += dt; const u = s.t / s.dur;
    if (u < 0) { s.m.visible = false; continue; }
    const { sx, sz } = laneDir(s.ln), d = Math.min(1, u) * s.ln.len, x = s.ln.x + sx * d + sz * s.off, zz = s.ln.z + sz * d - sx * s.off;
    s.m.visible = true; s.m.position.set(x, s.r + Math.abs(Math.sin(u * 11)) * 0.12, zz); s.m.rotation.x += (dt * s.ln.len) / s.dur / s.r;
    // (a guest's page: the host's splash reaches it as fx already, net/coop.js)
    if (u >= 1) { s.done = true; if (G.zone === z && NET.mode !== 'guest') { splash(x, zz, 0.6 + s.r * 0.5); Audio.sfx('splash', { x, z: zz, vol: 0.35 }); } }
  }
  if (A.rolling.some((s) => s.done)) { for (const s of A.rolling) if (s.done) hide(z, s.m); A.rolling = A.rolling.filter((s) => !s.done); }
  lanesLook(z);
  if (A.calm || NET.mode === 'guest' || G.mode !== 'play') return;
  if ((A.stoneT -= dt) > 0) return;
  A.stoneT = D11(STONES11.every);
  // one waking lane within reach of a hero, among the nearest three
  const hs = heroes().filter((h) => !h.dead);
  const can = A.lanes.filter((ln) => !ln.asleep && !ln.busy).map((ln) => ({ ln, d: Math.min(1e9, ...hs.map((h) => laneDist(ln, h.x, h.z))) })).filter((q) => q.d < STONES11.near).sort((p, q) => p.d - q.d);
  if (!can.length) { A.stoneT = 1.5; return; }
  laneTell(z, can[Math.floor(Math.random() * Math.min(3, can.length))].ln);
}
// a lane told: its line fills, the bank rumbles, then 3-5 stones roll down it to the water. Whoever stands in it: a share of
// her life, a push down toward the water (the deep cells stop her at their edge: map.collide), her feet dazed; a foe a
// share of its own and the push
export function laneTell(z, ln) {
  const tell = D11(STONES11.tell), { sx, sz } = laneDir(ln), A = z.act11;
  ln.busy = true;
  teleLine(ln.x, ln.z, ln.dir, ln.len, ln.w, tell, 0xffc890);
  Audio.sfx('stoneRoll', { x: ln.x + sx * ln.len * 0.4, z: ln.z + sz * ln.len * 0.4, vol: 0.9 });
  const pl = G.player, F = G.hero.flags;
  if (pl && !F.stonesSeen11 && laneDist(ln, pl.x, pl.z) < 14) { F.stonesSeen11 = true; later(0.2, () => emit('toast', t('stones11.first'), 'quest')); }
  emit('stones11', ln);
  later(tell, () => {
    ln.busy = false;
    if (G.zone !== z || !z.act11 || A.calm) return;
    shake(0.15);
    const n = rand.int(3, 5);
    for (let i = 0; i < n; i++) { const r = rand.range(0.35, 0.6), m = show(z, stoneMesh(r)); if (!m) continue; m.visible = false; m.position.set(ln.x, r, ln.z); m.rotation.order = 'YXZ'; m.rotation.y = ln.dir; A.rolling.push({ m, ln, r, off: rand.range(-ln.w * 0.32, ln.w * 0.32), t: -i * 0.14, dur: Math.max(0.45, ln.len / 12) }); }
    // (a pure share, as every heavy blow of the act's ground: amount 1 so a guest's stand-in passes it on, net/coop.js)
    for (const p of heroes()) if (!p.dead && inLane(ln, p)) damage(hazard(z, ln.x, ln.z), p, 1, { share: STONES11.share, pure: true, push: STONES11.push, kx: sx, kz: sz, slow: { t: STONES11.daze, k: 0.5 } });
    for (const a of z.actors) if (a.team === 'foe' && !a.dead && !a.removed && !a.boss && !a.hidden && !a.prop && inLane(ln, a)) damage(hazard(z, ln.x, ln.z), a, a.hpMax * STONES11.foe / 100, { knock: STONES11.push, kx: sx, kz: sz });
  });
}
// (co-op, a guest's page: a lane the host has told, net/coop.js 's11': its stones seen rolling down it here, look only:
// the blows are the host's; her first word of them too)
on('stonesGuest11', (z, k) => {
  const A = z?.act11, ln = A?.lanes.find((q) => q.k === k); if (!ln || G.zone !== z) return;
  const pl = G.player, F = G.hero.flags;
  if (pl && !F.stonesSeen11 && laneDist(ln, pl.x, pl.z) < 14) { F.stonesSeen11 = true; later(0.2, () => emit('toast', t('stones11.first'), 'quest')); }
  later(D11(STONES11.tell), () => {
    if (G.zone !== z || !z.act11) return;
    shake(0.15);
    const n = rand.int(3, 5);
    for (let i = 0; i < n; i++) { const r = rand.range(0.35, 0.6), m = show(z, stoneMesh(r)); if (!m) continue; m.visible = false; m.position.set(ln.x, r, ln.z); m.rotation.order = 'YXZ'; m.rotation.y = ln.dir; A.rolling.push({ m, ln, r, off: rand.range(-ln.w * 0.32, ln.w * 0.32), t: -i * 0.14, dur: Math.max(0.45, ln.len / 12) }); }
  });
});

// ---------- Mechanic 3: the Reeds and the Foundations (§8) ----------
// a measuring post as the flags have it
function postLook(z, it, pulled) { it.used = pulled; it.look?.setPulled?.(pulled); }
// pulled: the measured shadows fly home north over the camp (a guest's page sees them go too). The Reed-men near it lay
// down their reeds and go into the water: ai.js's own 'post11' (reedHome11: no loot, no body, never struck down)
function postFree(z, it) {
  const c = z.L.spots.camp || { x: it.x, z: 0 }, n = rand.int(3, 6), A = z.act11;
  Audio.sfx('reedSnap', { x: it.x, z: it.z, vol: 0.7 }); puff(it.x, 0.6, it.z, 12, 0xc8b070, 0.9, 1.4, 1.0); ring(it.x, it.z, 4, 0xd8c8ff, 1.0);
  for (let i = 0; i < n; i++) {
    const m = show(z, wispMesh()); if (!m) continue;
    const x0 = it.x + rand.range(-1, 1), z0 = it.z + rand.range(-1, 1), x1 = c.x + rand.range(-16, 16), z1 = Math.min(c.z, it.z) - rand.range(18, 30);
    m.position.set(x0, 0.4, z0); m.rotation.y = angleTo(x0, z0, x1, z1); m.visible = false;
    A.wisps.push({ m, x0, z0, x1, z1, t: -i * 0.3, dur: rand.range(3.4, 4.6), h: rand.range(5, 9) });
  }
}
on('post11', (it, z) => {
  if (!z?.act11 || G.zone !== z || it.used || NET.mode === 'guest') return;
  const F = G.hero.flags; F['post11_' + it.k] = true;
  postLook(z, it, true); postFree(z, it); shake(0.15);
  z.checkpoint = wakeBy(z, it) || z.checkpoint;
  const n = posts11(F);
  emit('toast', t(n >= 3 ? 'post11.all' : 'post11.done', n), n >= 3 ? 'big' : 'quest');
  if (n >= 3 && !F.watersHint11 && F.asta11 && waters11(F) < 9) { F.watersHint11 = true; later(6, () => emit('toast', t('q.watersHint'), 'quest')); }
  writeSave();
  emit('post11', it, z, n);
});
// an old pier as the flags have it: read, its arch stands and its lanes sleep
function pierLook(z, it, read) { it.used = read; it.look?.setRead?.(read); it.arch?.setBuilt?.(read ? 1 : 0); }
function pierRead(z, it) {
  it.used = true; it.look?.setRead?.(true);
  Audio.sfx('stoneCrack', { x: it.x, z: it.z, vol: 0.6 }); shake(0.2); ring(it.x, it.z, 4, 0xd8e4ff, 1.2); glowBurst(it.x, 1.0, it.z, 0xe0ecff, 16, 2, 0.3, 0.8);
  const ar = it.arch; if (ar) { later(0.6, () => { if (G.zone === z) Audio.sfx('stoneCrack', { x: ar.x ?? it.x, z: ar.z ?? it.z, vol: 0.45 }); }); anim(z, 1.6, (u) => ar.setBuilt?.(u * u * (3 - 2 * u))); }
  lanesLook(z);
}
on('pier11', (it, z) => {
  if (!z?.act11 || G.zone !== z || it.used || NET.mode === 'guest') return;
  const F = G.hero.flags; F['pier11_' + it.k] = true;
  pierRead(z, it);
  z.checkpoint = wakeBy(z, it) || z.checkpoint;
  const n = piers11(F);
  emit('toast', t(n >= 3 ? 'pier11.all' : 'pier11.done', n), n >= 3 ? 'big' : 'quest');
  writeSave();
  emit('pier11', it, z, n);
});

// ---------- the Nine Waters (§12): a basin cleared and its water called by her name from Asta's song ----------
function springLook(z, it) {
  const F = G.hero.flags, clear = !!F['water11_' + it.k];
  it.look?.setClear?.(clear);
  it.used = clear;
  // (she knows the names once Halda has given Asta's song, or the act is done: contract §12. A hero who took the River
  // Road before Halda's word is at quest 74 without it, story.js: the basins wait for her word)
  it.shut = !(F.asta11 || F.act11 || (G.hero.act11 ?? -1) >= 0);
}
on('quest', () => { const z = G.zone; if (z?.act11) for (const it of z.act11.springs) springLook(z, it); });
on('spring11', (it, z) => {
  if (!z?.act11 || G.zone !== z || it.used || it.shut || NET.mode === 'guest') return;
  const F = G.hero.flags; F['water11_' + it.k] = true; springLook(z, it);
  Audio.sfx('springRun', { x: it.x, z: it.z, vol: 0.8 }); ring(it.x, it.z, 3.4, 0xb8e0ff, 1.0); glowBurst(it.x, 0.8, it.z, 0xd8f0ff, 14, 2, 0.3, 0.7);
  for (let i = 0; i < 18; i++) later(0.1 + i * 0.05, () => { if (G.zone === z) P({ add: false, x: it.x + rand.range(-0.5, 0.5), y: rand.range(0.2, 0.5), z: it.z + rand.range(-0.5, 0.5), vx: rand.range(-0.8, 0.8), vy: rand.range(1.5, 3.2), vz: rand.range(-0.8, 0.8), life: rand.range(0.5, 0.9), size: rand.range(0.08, 0.16), size1: 0.05, color: Math.random() < 0.5 ? 0xe8f6ff : 0x9ad4f4, alpha: 0.9, alpha1: 0, grav: 9 }); });
  const n = waters11(F);
  emit('toast', t('water11.done', t('water11.name.' + it.k)), 'quest'); later(1.6, () => emit('toast', t('q.waters', n), 'quest'));
  if (n >= 9 && !F.waters11) { F.waters11 = true; refreshStats(); later(3.4, () => { emit('toast', t('q.watersAll'), 'big'); Audio.sting?.('memory'); }); }
  writeSave();
  emit('water11', it, z, n);
});

// (a Measure never goes with her out of the act's zones: the Reedbeds' and the Bridge's own entries clear it too)
on('zoneEnter', (id, zz) => { if (!zz?.act11 && G.player?.buffs) delete G.player.buffs.measured; });
// the shadows flying home
function wispsTick(z, dt) {
  const A = z.act11; if (!A.wisps.length) return;
  for (const w of A.wisps) {
    w.t += dt; const u = w.t / w.dur;
    if (u < 0) continue;
    const k = Math.min(1, u), e = k * k * (3 - 2 * k);
    w.m.visible = true; w.m.position.set(w.x0 + (w.x1 - w.x0) * e, 0.4 + Math.sin(Math.min(1, k * 1.6) * Math.PI / 2) * w.h, w.z0 + (w.z1 - w.z0) * e);
    w.m.userData.fade?.(k > 0.8 ? (1 - k) / 0.2 : 1);
    if (u >= 1) w.done = true;
  }
  if (A.wisps.some((w) => w.done)) { for (const w of A.wisps) if (w.done) hide(z, w.m); A.wisps = A.wisps.filter((w) => !w.done); }
}

// ---------- the bosses' world side (ai.js MASTORAS and STOICHEIO ask by the bus: §9-10) ----------
// the Master Mason's ring at the rim (k 1, at 66%) and the masons' bread and salt on the keystone (k 2, at 33%)
on('mastorasReady', (k) => {
  const A = G.zone?.act11, it = k === 2 ? A?.bread : A?.ring; if (!it) return;
  it.ready = true; it.used = false; it.look?.setReady?.(true);
  emit('toast', t(k === 2 ? 'bread11.ready' : 'ring11.ready'), 'quest'); ring(it.x, it.z, 3, 0xfff0c0, 1.0);
});
// given: he stops, and the Reed-men he called go to the water (ai.js 'mastorasStop': reedHome11)
function give11(it, z, k) {
  if (!z?.act11 || G.zone !== z || it.used) return;
  it.used = true; it.ready = false; it.look?.setReady?.(false); it.look?.setGiven?.(true);
  Audio.sfx('heal', { x: it.x, z: it.z, vol: 0.5 }); ring(it.x, it.z, 8, 0xfff0c0, 1.0); glowBurst(it.x, 1.2, it.z, 0xfff4d0, 18, 3, 0.3, 0.8);
  emit('mastorasStop', k, it);
  // (his 5 s stop: the hammer falls still in his theme, audio.js MOOD.daze; a theme change clears it)
  Audio.mood({ daze: 1 }); later(5, () => Audio.mood({ daze: 0 }));
}
on('ring11', (it, z) => give11(it, z, 1));
on('bread11', (it, z) => give11(it, z, 2));
// his own measured reed: the interact stays at his side; bare to the hand at his floor; taken, he rests (ai.js 'reedK')
function reedFollow(z) { const it = z.act11.reed, b = z.boss; if (it && b && b.kind === 'mastoras' && !b.dead && !b.removed) { it.x = b.x; it.z = b.z; } }
on('mastorasFloor', (a) => { const z = G.zone, it = z?.act11?.reed; if (!it) return; if (a) { it.x = a.x; it.z = a.z; } it.used = false; G.reedKBare = true; ring(it.x, it.z, 4, 0xfff0c0, 1.2); emit('quest'); emit('toast', t('reedK.bare'), 'quest'); });
on('reedK', (it, z) => {
  if (!z?.act11 || it !== z.act11.reed) return;
  it.used = true; G.reedKBare = false;
  Audio.sfx('reedSnap', { x: it.x, z: it.z, vol: 1 }); glowBurst(it.x, 1.4, it.z, 0xfff4d0, 24, 3, 0.3, 0.9);
  const F = G.hero.flags; if (!F.masonRest) { F.masonRest = true; writeSave(); }
  emit('quest');
});
// a lamp lit at the beach's rim (k 1-2, at 66% and 33%): the Stoicheio stops to look at the light
on('stoicheioLampReady', (k) => {
  const it = G.zone?.act11?.lamps?.find((q) => q.k === k); if (!it) return;
  it.ready = true; it.used = false; it.look?.setReady?.(true);
  emit('toast', t('lamp11.ready'), 'quest'); ring(it.x, it.z, 3, 0xffd890, 1.0);
});
on('lamp11', (it, z) => {
  if (!z?.act11 || G.zone !== z || it.used) return;
  it.used = true; it.ready = false; it.look?.setReady?.(false); it.look?.setLit?.(true); lampLight11(it, true);
  Audio.sfx('lampLight', { x: it.x, z: it.z, vol: 0.8 }); ring(it.x, it.z, 8, 0xffd890, 1.0); glowBurst(it.x, 1.4, it.z, 0xffe0a0, 18, 2.5, 0.3, 0.8);
  emit('stoicheioLamp', it.k, it);
  // (its 5 s stop: the water drum falls still in its theme, audio.js MOOD.daze)
  Audio.mood({ daze: 1 }); later(5, () => Audio.mood({ daze: 0 }));
});
// a lamp's pool of light (build11's light descriptor) laid or taken away; only in the zone this page stands in (leaving a
// zone clears every light, and act11Enter lays the lit ones again)
function lampLight11(it, on) {
  if (!on) { if (it.src) { removeLight(it.src); it.src = null; } return; }
  if (it.look?.light && !it.src && G.zone?.act11?.lamps?.includes(it)) it.src = addLight(it.look.light);
}
// the name stone at the water's edge: bare at its floor; called, the river lies down in its bed (ai.js 'name11')
on('stoicheioFloor', () => { const z = G.zone, it = z?.act11?.name; if (!it) return; it.used = false; G.name11Bare = true; it.look?.setReady?.(true); ring(it.x, it.z, 5, 0xd8ecff, 1.2); emit('quest'); emit('toast', t('name11.bare'), 'quest'); });
on('name11', (it, z) => {
  if (!z?.act11 || it !== z.act11.name) return;
  it.used = true; G.name11Bare = false; it.look?.setReady?.(false); it.look?.setCalled?.(true);
  Audio.sfx('nameCall', { x: it.x, z: it.z, vol: 1 }); ring(it.x, it.z, 10, 0xd8ecff, 1.6); glowBurst(it.x, 1.2, it.z, 0xe8f4ff, 30, 3, 0.35, 1);
  const F = G.hero.flags; if (!F.riverRest) { F.riverRest = true; writeSave(); }
  riverCalm(z, false);
  emit('quest');
});
// the river at rest: the pool calms, no lane wakes
function riverCalm(z, quiet) {
  const A = z?.act11; if (!A || A.calm) return;
  A.calm = true; lanesLook(z);
  const pool = z.lvl?.act11?.pool; if (!pool) return;
  if (quiet) pool.setCalm?.(true); else later(0.8, () => { if (z.act11?.calm) pool.setCalm?.(true); });
}
const sky11 = (a) => { const z = G.zone; if (!z?.act11) return; if (a?.kind === 'mastoras') setAtmosphere(atmos('reedsFight')); if (a?.kind === 'stoicheio') setAtmosphere(atmos('bridgeFight')); };
on('bossIntro', sky11); on('bossBack', sky11);
// the boss rests: the Master Mason sits on the keystone; the Stoicheio goes down into its pool (their Reed-men and
// Water-weeds sent back by ai.js's 'reedK' and 'name11', before the kill)
on('bossRest', (kind, a) => {
  const z = G.zone, A = z?.act11; if (!A) return;
  const F = G.hero.flags;
  if (kind === 'mastoras') {
    setAtmosphere(atmos('reeds'));
    for (const it of [A.ring, A.bread]) if (it) { it.used = true; it.ready = false; it.look?.setReady?.(false); if (!a?.echo) it.look?.setGiven?.(true); }
    if (A.reed) A.reed.used = true; G.reedKBare = false;
    if (a && !a.echo) {
      const K = z.L.spots.keystone, seat = K && (z.map.nearestFloor(K.x, K.z + 1.4, 2) || z.map.nearestFloor(K.x, K.z - 1.4, 3));
      if (seat) a.seat11 = { x: seat.x, z: seat.z, face: angleTo(K.x, K.z, seat.x, seat.z) };
      later(30, () => { if (G.zone !== z || !z.actors.includes(a) || a.leave || a.removed) return; const f = z.L.spots.bridgeFoot, p = f && z.map.nearestFloor(f.x, f.z, 4); if (p) { a.seat11 = null; a.avatar?.anim?.stop?.(0.5); a.leave = { x: p.x, z: p.z, t: 0, k: 0 }; } });
    }
    if (!a?.echo) { if (!F.masonRest) { F.masonRest = true; writeSave(); } Audio.mood({ rest: 1 }); later(9, () => { Audio.mood({ rest: 0 }); if (G.zone?.id === 'reeds') Audio.music('reeds'); }); }
  }
  if (kind === 'stoicheio') {
    setAtmosphere(atmos('bridge'));
    for (const it of A.lamps) { it.used = true; it.ready = false; it.look?.setReady?.(false); if (!a?.echo) { it.look?.setLit?.(true); lampLight11(it, true); } }
    if (A.name) A.name.used = true; G.name11Bare = false;
    if (!a?.echo) { if (!F.riverRest) { F.riverRest = true; writeSave(); } riverCalm(z, false); if (a) { a.sink11 = true; A.sink = a; } Audio.mood({ rest: 1 }); later(10, () => { Audio.mood({ rest: 0 }); if (G.zone?.id === 'bridge') Audio.music('bridge'); }); }
  }
});

// ---------- the echoes after the act (§12; story.js 'echo') ----------
function echoes11(z) {
  const F = G.hero.flags, S = z.L.spots;
  if (!F.act11 || !S.arena || z.interact.some((it) => it.kind === 'echo')) return;
  // the Master Mason at the Stone-yard's north gap; the Stoicheio on the beach, a step from the water
  if (z.id === 'reeds' && resting(F, 'mastoras')) { const p = z.map.nearestFloor(S.arena.x + 3, S.arena.z - S.arena.r + 3, 3); if (p) echoAt(z, 'mastoras', p.x, p.z); }
  if (z.id === 'bridge' && resting(F, 'stoicheio')) { const Pq = S.pool || S.arena, dx = S.arena.x - Pq.x, dz = S.arena.z - Pq.z, d = Math.hypot(dx, dz) || 1, p = z.map.nearestFloor(S.arena.x + (dx / d) * 4, S.arena.z + (dz / d) * 4, 3); if (p) echoAt(z, 'stoicheio', p.x, p.z); }
}
// an echo's fight laid out as the first one was (story.js 'echo'), and put back after: the ring and the bread unready and
// not given; the lamps dark, the name stone not called and the pool awake (the arena's lanes with it)
export function echo11Set(z, k) {
  const A = z?.act11; if (!A) return;
  if (k === 'mastoras') { for (const it of [A.ring, A.bread]) if (it) { it.used = true; it.ready = false; it.look?.setReady?.(false); it.look?.setGiven?.(false); } if (A.reed) A.reed.used = true; return; }
  for (const it of A.lamps) { it.used = true; it.ready = false; it.look?.setReady?.(false); it.look?.setLit?.(false); lampLight11(it, false); }
  if (A.name) { A.name.used = true; A.name.look?.setReady?.(false); A.name.look?.setCalled?.(false); }
  A.calm = false; z.lvl?.act11?.pool?.setCalm?.(false); lanesLook(z);
}
export function echo11Clear(z, k) {
  const A = z?.act11; if (!A) return;
  // (the zone's own sky again: an echo's rise set the fight's, bossIntro, and an echo's end says no bossRest; as Act IX's)
  if (G.zone === z) setAtmosphere(atmos(z.id));
  if (k === 'mastoras') { for (const it of [A.ring, A.bread]) if (it) { it.used = true; it.ready = false; it.look?.setReady?.(false); it.look?.setGiven?.(true); } if (A.reed) A.reed.used = true; G.reedKBare = false; return; }
  for (const it of A.lamps) { it.used = true; it.ready = false; it.look?.setReady?.(false); it.look?.setLit?.(true); lampLight11(it, true); }
  if (A.name) { A.name.used = true; A.name.look?.setReady?.(false); A.name.look?.setCalled?.(true); }
  G.name11Bare = false; riverCalm(z, true);
}

// ---------- co-op (§13): what the host's snapshot says of the zone, laid on a guest's page ----------
// o.c11 = [clock in tenths, the ring and bread ready (bits 1, 2), the lamps ready (bits 1, 2), the reed bare, the stone bare]
export function snap11(z) {
  const A = z.act11; if (!A) return null;
  const on1 = (it) => !!(it && it.ready && !it.used);
  return [Math.round(A.clock * 10) % 100000, (on1(A.ring) ? 2 : 0) | (on1(A.bread) ? 4 : 0), A.lamps.reduce((m, it) => (on1(it) ? m | (1 << it.k) : m), 0), A.reed && !A.reed.used ? 1 : 0, A.name && !A.name.used ? 1 : 0];
}
export function guest11(z, c) {
  const A = z?.act11; if (!A || !Array.isArray(c)) return;
  const [clk, rb, lm, rk, nm] = c;
  if (Math.abs(A.clock - clk / 10) > 0.6) A.clock = clk / 10;
  // (one that stops being ready was given or lit there)
  const lay = (it, on, done) => { if (!it || on === !!it.ready) return; it.ready = on; it.used = !on; it.look?.setReady?.(on); if (!on) done(it); };
  lay(A.ring, !!(rb & 2), (it) => it.look?.setGiven?.(true)); lay(A.bread, !!(rb & 4), (it) => it.look?.setGiven?.(true));
  for (const it of A.lamps) lay(it, !!(lm & (1 << it.k)), (q) => { q.look?.setLit?.(true); lampLight11(q, true); });
  if (A.reed) { A.reed.used = !rk; G.reedKBare = !!rk; }
  if (A.name && A.name.used === !!nm) { A.name.used = !nm; G.name11Bare = !!nm; A.name.look?.setReady?.(!!nm); }
}
// (the act as the host's flags have it, laid on this page's zone again: net/coop.js presenceAgain)
export function act11Presence(z) {
  const A = z?.act11; if (!A) return;
  const F = G.hero.flags;
  if (z.id === 'reeds') for (const it of A.posts) { const on = !!F['post11_' + it.k]; if (on !== !!it.used) { postLook(z, it, on); if (on) postFree(z, it); } }
  if (z.id === 'bridge') {
    for (const it of A.piers) { const on = !!F['pier11_' + it.k]; if (on !== !!it.used) { if (on) pierRead(z, it); else pierLook(z, it, false); } }
    if (resting(F, 'stoicheio') && !A.calm) riverCalm(z, false);
    lanesLook(z);
  }
  for (const it of A.springs) springLook(z, it);
}

// (the tests' handle, shared with ai.js's: tools/act11.mjs)
if (import.meta.env?.DEV && typeof window !== 'undefined') window.__act11 = Object.assign(window.__act11 || {}, { SHADOW11, MEASURE11, STONES11, WADE11, measuredAt, tipOf, onShadow11, laneTell, bossAt11, posts11, piers11, waters11, wade11, lee11 });
