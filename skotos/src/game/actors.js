// Actors (hero, monsters, NPCs, pets) and the models they wear.
import * as THREE from 'three';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { R, addLight, removeLight } from '../gfx/gfx.js';
import { makeCharMat, staticGeo, G as GEO } from '../gfx/rig.js';
import * as M from '../gfx/models.js';
import { Avatar } from '../gfx/anim.js';
import { hasPerson, personModel, PEOPLE } from '../gfx/people.js';
import { hasCreature, creatureModel } from '../gfx/creatures.js';
import { tex } from '../gfx/textures.js';
import { MONSTERS, DIFFS, HAZ5, HAZ6, HAZ7, HAZ8, HAZ9, HAZ_ACT, zoneAct, monsterHP, monsterDmg, AFFIXES, CLASSES, SKILLS, PACK_DORMANT, PACK_LINE, COOP, RAGNA_DMG, RAGNA_HP, HAZ10, BOSS10_DMG, HAZ11, BOSS11_DMG, HAZ12, BOSS12_DMG } from './data.js';
import { NET } from '../net/state.js';
import * as B from '../world/build.js';
import { G, uid } from './state.js';
import { rand, clamp } from '../core/util.js';
import { list, t } from '../i18n/i18n.js';
import { weaponLook } from './items.js';
import { act5Prop } from '../world/build5.js';
import { skotosSkin, TICKS } from '../world/sea.js';

// ---------- model cache ----------
const BUILD = {
  warden: () => M.buildWarden(), ranger: () => M.buildRanger(), mage: () => M.buildMage(),
  goblin: () => M.buildGoblin(), goblinArcher: () => M.buildGoblin('archer'), goblinShaman: () => M.buildGoblin('shaman'),
  warg: () => M.buildWarg(), spiritWolf: () => M.buildWarg(0.9), spider: () => M.buildSpider(1), spiderling: () => M.buildSpider(0.5),
  ash: () => M.buildAshspawn(), troll: () => M.buildTroll(), skeleton: () => M.buildSkeleton(), skeletonArcher: () => M.buildSkeleton('archer'),
  wraith: () => M.buildWraith(), weaver: () => M.buildSpider(2.6, true), barrowLord: () => M.buildWraith(1.5, true),
  wayfarer: () => M.buildWayfarer(), smith: () => M.buildSmith(), healer: () => M.buildHealer(),
  villager0: () => M.buildVillager(0), villager1: () => M.buildVillager(1), villager2: () => M.buildVillager(2),
  heartroot: () => M.buildHeartroot(),
  // Act XII: the Snowman, made in code
  snowman: () => M.buildSnowman()
};
const CACHE = {};
function instance(model) {
  if (!CACHE[model]) CACHE[model] = BUILD[model]();
  const src = CACHE[model];
  const mesh = cloneSkinned(src.mesh);
  const u = src.mat.userData.u;
  const mat = makeCharMat({ rim: u.uRimColor.value.getHex(), rimI: u.uRim.value, burn: u.uBurn.value.getHex() });
  mesh.material = mat;
  const bones = {};
  mesh.traverse((o) => { if (o.isBone) bones[o.name] = o; });
  return { mesh, bones, mat, rest: src.rest, kind: src.kind, dims: src.dims, float: src.float, Anim: src.Anim };
}
export function preloadModels(list) { for (const m of list) if (!CACHE[m] && BUILD[m]) CACHE[m] = BUILD[m](); }

const STYLE = { warden: 'sword', ranger: 'bow', mage: 'staff' };
// realistic people (Quaternius, see gfx/people.js) replace the code-built models wherever one exists
// stand-ins while a model is missing from the build (Act II's people and creatures)
const STAND_IN = {
  magmaHound: 'warg', caveBat: 'spiderling', deepworm: 'spider', stoneborn: 'villager1', stonebornArb: 'villager0', runepriest: 'wayfarer', brokka: 'smith', stonewarden: 'troll', moltenKing: 'ash',
  // Act III: the creatures (tools/creatures/act3) and the Evergreen (grove.glb, loaded with the woods)
  rootling: 'spiderling', amberBear: 'troll', silverhorn: 'warg', amberMoth: 'caveBat', rootwarden: 'troll',
  hollowed: 'skeleton', rootsworn: 'warden', rootswornArcher: 'ranger', mourner: 'healer', amaranthe: 'healer', elati: 'ranger', linden: 'healer',
  // Act IV: the creatures (tools/creatures/act4) and the ash people (ash.glb); a list is tried in order
  ashwing: ['caveBat', 'warg'], smokeEater: 'spider', emberTick: 'spiderling', hammerhorn: 'troll', karthax: ['moltenKing', 'troll'],
  lampless: 'wayfarer', ivar: 'wayfarer', arna: 'wayfarer', arnaOld: 'wayfarer', isarnBoy: 'wayfarer',
  ashSpear: 'warden', ashDwarf: 'stoneborn', ashBow: 'ranger', ashsmith: 'villager1',
  // Act V: the creatures (tools/creatures/act5, the bear Act III's) and the frost set (frost.glb); every chain ends in a
  // boot-loaded or code-built model
  tower: ['spider'], reefback: ['spider'], skotos: ['troll'], skotosHand: 'heartroot', icemaw: ['warg'], hullLouse: 'spiderling',
  skua: ['caveBat', 'spiderling'], rimeBear: ['amberBear', 'troll'],
  // Act VI: the creatures (tools/creatures/act6, or these until they are built)
  falselight: ['spider'], ketling: ['icemaw', 'warg'], ketos: ['icemaw', 'warg'],
  sunken: 'villager0', icesinger: 'healer', alkyone: 'healer', selna: 'smith', tern: 'villager0', tamarisk: 'ranger', glaukos: 'wayfarer',
  // Act VII's two bosses
  kallisto: ['amberBear', 'troll'], kelados: ['stonewarden', 'troll'], aithon: ['silverhorn', 'warg'], ragna: ['arnaOld', 'wayfarer']
};
// a stand-in drawn at another size than the model it stands for (model>stand-in)
const STAND_SCALE = { 'ashwing>caveBat': 2.6, 'smokeEater>spider': 0.75, 'isarnBoy>wayfarer': 0.62,
  'tower>spider': 0.8, 'reefback>spider': 0.8, 'skotos>troll': 0.75, 'icemaw>warg': 0.75, 'tern>villager0': 0.62,
  'falselight>spider': 0.8, 'ketling>icemaw': 0.6, 'ketling>warg': 0.45, 'ketos>icemaw': 3.4 / 3.6, 'ketos>warg': 2.6 / 3.6 };
const ready = (m) => hasPerson(m) || hasCreature(m) || !!BUILD[m];
export function standIn(model) {
  for (let i = 0; i < 4 && !ready(model) && STAND_IN[model]; i++) { const s = STAND_IN[model]; model = Array.isArray(s) ? s.find(ready) || s[s.length - 1] : s; }
  return model;
}
export function makeAvatar(model, o = {}) {
  const want = model;
  model = standIn(model);
  const m = hasPerson(model) ? personModel(model) : hasCreature(model) ? creatureModel(model) : instance(model);
  const sc = (o.scale || 1) * (STAND_SCALE[want + '>' + model] || 1);
  const av = new Avatar(m, { style: o.style || STYLE[model] || 'none', animSet: o.animSet, hunch: o.hunch, scale: sc, idle: o.idle });
  av.modelName = model; av.standIn = model !== want;
  if (o.weapon) av.hold('R', o.weapon, o.look || {});
  if (o.offhand) av.hold('L', o.offhand, o.offLook || {});
  return av;
}

// ---------- blob shadows and elite rings ----------
let blobs = null, rings = null;
function shadowsInit() {
  const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2);
  blobs = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map: tex('blob'), transparent: true, depthWrite: false, opacity: 0.8 }), 160);
  blobs.renderOrder = 1.5; blobs.frustumCulled = false; blobs.count = 0; // (after the sea, 1, before pools, rings and decals, 2)
  const rg = new THREE.RingGeometry(0.82, 1, 40); rg.rotateX(-Math.PI / 2);
  rings = new THREE.InstancedMesh(rg, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }), 40);
  rings.frustumCulled = false; rings.count = 0; rings.renderOrder = 2;
  R.scene.add(blobs, rings);
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
export function updateShadows() {
  if (!blobs) shadowsInit();
  let n = 0, k = 0;
  const all = G.player ? [G.player, ...G.actors] : G.actors;
  for (const a of all) {
    if (!a.avatar || a.removed || !a.avatar.group.visible) continue;
    if (n < 160) { _p.set(a.x, 0.04, a.z); _s.setScalar(a.radius * 2.6 * (a.dead ? Math.max(0, 1 - a.deadT * 0.5) : 1)); _q.identity(); blobs.setMatrixAt(n++, _m.compose(_p, _q, _s)); }
    if ((a.elite || a.boss || a.pet) && !a.dead && !a.disguised && !a.holdWake && k < 40) {
      _p.set(a.x, 0.06, a.z); _s.setScalar(a.radius * 1.5); rings.setMatrixAt(k, _m.compose(_p, _q, _s));
      rings.setColorAt(k, _c.set(a.boss ? 0xff4020 : a.elite === 'rare' ? 0xffc030 : a.pet ? 0x60c0ff : 0x5080ff));
      k++;
    }
  }
  // (what she can use right now gets a gold ring where to stand, and Act V's dark sea-lights show theirs from afar: a
  // sleeping boss gets none, it is not a thing to walk up to yet)
  const gold = (it) => { if (k >= 40 || it.x == null) return; _q.identity(); _p.set(it.x, 0.06, it.z); _s.setScalar(it.r || 2); rings.setMatrixAt(k, _m.compose(_p, _q, _s)); rings.setColorAt(k++, _c.set(0xffd070)); };
  const pl = G.player;
  if (pl && G.mode === 'play') {
    if (G.focus) gold(G.focus);
    for (const it of G.zone?.act5?.lights || []) if (!it.lit && it !== G.focus && Math.hypot(it.x - pl.x, it.z - pl.z) < 22) gold(it);
  }
  blobs.count = n; blobs.instanceMatrix.needsUpdate = true;
  rings.count = k; rings.instanceMatrix.needsUpdate = true; if (rings.instanceColor) rings.instanceColor.needsUpdate = true;
}

// ---------- actor ----------
// every status an actor can carry, all clear (the hero gets a new one on respawn too)
export const freshStatus = () => ({ stun: 0, freeze: 0, slow: 0, slowK: 0, fear: 0, burn: 0, burnDps: 0, poison: 0, poisonDps: 0, chill: 0, root: 0, rootImm: 0, stick: 0 });
export class Actor {
  constructor(o) {
    this.id = uid();
    this.x = o.x; this.z = o.z; this.y = 0; this.vx = 0; this.vz = 0; this.rot = o.rot ?? Math.random() * 6.28;
    this.team = o.team; this.kind = o.kind; this.def = o.def || {};
    this.radius = o.radius ?? 0.45; this.speed = o.speed ?? 4;
    this.hp = this.hpMax = o.hp ?? 10; this.dmg = o.dmg ?? 1; this.level = o.level ?? 1;
    this.dead = false; this.deadT = 0; this.removed = false;
    this.status = freshStatus();
    this.kx = 0; this.kz = 0; this.flash = 0; this.hpShow = 0;
    this.avatar = o.avatar || null;
    this.cd = 0; this.state = 'idle'; this.aggro = false; this.t = 0;
    this.elite = o.elite || null; this.affixes = o.affixes || []; this.boss = !!o.boss; this.pet = !!o.pet;
    this.name = o.name || null; this.shield = 0;
    if (this.avatar) { this.avatar.actor = this; R.scene.add(this.avatar.group); }
  }
  get alive() { return !this.dead; }
  remove() {
    if (this.removed) return;
    this.removed = true;
    if (this.avatar) { this.avatar.dispose(); this.avatar = null; }
    if (this.trail) { this.trail.dispose(); this.trail = null; }
    // what it kept on the ground: a rootling's mound, an Ash-Fallen's heap, a stoker's chain
    if (this.mesh) { this.mesh.parent?.remove(this.mesh); this.mesh = null; }
    if (this.light) { this.light = null; }
    // an NPC's lantern light (ai.js npc)
    if (this.lampSrc) { removeLight(this.lampSrc); this.lampSrc = null; }
    // what else it set going (the Walking Tower's light on its back)
    if (this.tidy) { this.tidy(); this.tidy = null; }
  }
}

// ---------- monsters ----------
const RARE_A = () => list('rare.a'), RARE_B = () => list('rare.b');
export function monsterLevel(base) {
  const L = G.hero ? G.hero.level : 1;
  return Math.max(base, L + (G.hero?.diff >= 3 ? 2 : 0));
}
export function spawnMonster(id, x, z, o = {}) {
  const def = MONSTERS[id];
  const D = DIFFS[G.hero.diff];
  const lvl = o.level ?? monsterLevel(G.zone?.level ?? 1);
  // (a boss: the difficulty's own boss life and blows from Nightmare up, data.js DIFFS bossHp / bossDmg)
  let hp = monsterHP(lvl) * def.hp * (def.boss ? D.bossHp ?? D.hp : D.hp), dmg = monsterDmg(lvl) * def.dmg * D.dmg * (def.boss ? D.bossDmg ?? 1 : 1);
  // (Act V's and Act VI's zones: their creatures' blows by difficulty too, the act's row's dmg, so the act steps up from the
  // one before on each)
  const HZ = HAZ_ACT[zoneAct(G.zone)] || null;
  if (HZ) dmg *= HZ[G.hero.diff]?.dmg ?? 1;
  // (Act VII: its regular creatures' life too, the row's hp; a boss's life is its own, set by the balance bot)
  if ((HZ === HAZ7 || HZ === HAZ8 || HZ === HAZ9 || HZ === HAZ10 || HZ === HAZ11 || HZ === HAZ12) && !def.boss) hp *= HZ[G.hero.diff]?.hp ?? 1;
  // (Act VI's two bosses, every form and echo of them: their own factor, softened after the balance campaign)
  if (HZ === HAZ6 && def.boss) dmg *= HZ[G.hero.diff]?.bossDmg ?? 1;
  // (Ragna on the two top difficulties: her many small blows, data.js RAGNA_DMG; her echo is this body too)
  if (def.ai === 'ragna') { dmg *= RAGNA_DMG[G.hero.diff] ?? 1; hp *= RAGNA_HP[G.hero.diff] ?? 1; }
  // (Act X's two, the same way: data.js BOSS10_DMG)
  if (def.ai === 'kyra' || def.ai === 'drakos') dmg *= BOSS10_DMG[G.hero.diff] ?? 1;
  // (Act XI's two: data.js BOSS11_DMG)
  if (def.ai === 'mastoras' || def.ai === 'stoicheio') dmg *= BOSS11_DMG[G.hero.diff] ?? 1;
  // (Act XII's two: data.js BOSS12_DMG)
  if (def.ai === 'arkouda' || def.ai === 'cheimonas') dmg *= BOSS12_DMG[G.hero.diff] ?? 1;
  // co-op: the host's monsters stand up to the party (data.js COOP; net/coop.js rescales them as players come and go)
  const ck = NET.mode === 'host' && NET.n > 1 ? (def.boss ? COOP.boss : COOP.hp)[Math.min(4, NET.n) - 1] : 1, cd = ck !== 1 ? COOP.dmg[Math.min(4, NET.n) - 1] : 1;
  if (ck !== 1) { hp *= ck; dmg *= cd; }
  let scale = def.look?.scale || 1;
  const look = {};
  if (o.elite === 'champion') { hp *= 3; dmg *= 1.25; scale = 1.1; }
  if (o.elite === 'rare') { hp *= 4.2; dmg *= 1.4; scale = 1.22; }
  if (o.minion) { hp *= 1.3; dmg *= 1.1; }
  if (o.gateMul) { hp *= o.gateMul; dmg *= Math.sqrt(o.gateMul); }
  if (def.boss) scale = def.look?.scale || 1;
  const style = def.style || 'none';
  const weapon = def.weapon && (id === 'skeleton' ? 'sword' : def.weapon);
  const wlook = def.wlook || (id === 'skeleton' ? { blade: 0x6a6052, len: 0.8 } : id === 'barrowLord' ? { blade: 0x9ad0ff, glow: 0.7 } : id === 'goblinArcher' ? { wood: 0x3a2a1a }
    : id === 'moltenKing' ? { head: 0x2a2220, glow: 0.9, rune: 0xff6a10 } : id === 'deadDwarf' ? { blade: 0x5a5248 } : id === 'runepriest' ? { gem: 0xff8a30, wood: 0x3a3028 } : {});
  // a keeper's statue wears the keeper (o.model, o.scale: Karthax's cages)
  if (o.scale) scale = o.scale;
  // (the Faded are people the world forgot: one of the villagers' bodies, picked per spawn)
  const model = o.model || (def.model === 'faded' ? 'villager' + rand.int(0, 2) : def.model);
  const av = makeAvatar(model, { style, animSet: def.animSet || (def.ai === 'melee' && (id === 'skeleton') ? 'undead' : undefined), hunch: def.hunch, weapon, look: wlook, scale });
  // (a club that keeps its own wood under a strong skin tint: the held things' tint apart from the body's, before their
  // first drawing; their flash, dissolve and rim still the body's own. def.heldTint [colour, amount])
  if (def.heldTint && av.heldMat?.userData.u) { const u = av.heldMat.userData.u; av.heldMat.userData.u = { ...u, uTint: { value: new THREE.Color(def.heldTint[0]) }, uTintAmt: { value: def.heldTint[1] } }; }
  if (id === 'skeleton' && Math.random() < 0.5) av.hold('L', 'shield', { face: 0x4a3a2a, rim: 0x5a5248, emblem: 0x3a3028, r: 0.26 });
  if (id === 'stoneborn') av.hold('L', 'shield', { face: 0x3a2a24, rim: 0x8a6a3a, emblem: 0xb07a30, r: 0.3 });
  if (def.shield) av.hold('L', 'shield', def.shield);
  const a = new Actor({ x, z, team: 'foe', kind: id, def, radius: def.radius * scale, speed: def.speed * (o.elite ? 1.05 : 1), hp, dmg, level: lvl, avatar: av, elite: o.elite, affixes: o.affixes, boss: def.boss });
  a.scale = scale; a.coopK = ck; a.coopD = cd;
  // the tint an actor returns to after a freeze or a disguise
  const tint = (c, k) => { av.setTint(c, k); a.baseTint = c; a.baseTintAmt = k; };
  if (o.elite === 'champion') { tint(0x5070ff, 0.35); av.setRim(0x6090ff, 0.9); }
  if (o.elite === 'rare') { tint(0xffb040, 0.25); av.setRim(0xffc040, 0.9); a.name = rand.pick(RARE_A()) + ' ' + rand.pick(RARE_B()); }
  if (o.minion) { av.setRim(0xffc040, 0.5); }
  if (def.pet) { tint(0x70c8ff, 0.8); av.setRim(0x80d8ff, 1.6); }
  if (def.look?.tint && !o.elite) tint(def.look.tint, def.look.tintAmt ?? 0.3);
  if (def.look?.rim && !o.elite) av.setRim(def.look.rim, def.look.rimI ?? 0.6);
  if (def.armor) a.armored = true;
  if (def.ai === 'stonewarden') a.statue = true;
  if (a.affixes.includes('fast')) { a.speed *= 1.35; }
  if (a.affixes.includes('armored')) { a.armored = true; }
  a.packId = o.packId;
  a.home = { x, z };
  a.cd = rand.range(0.2, 1.2);
  if (o.rising) { a.rising = 1.6; av.play('rise', 1); }
  // (a body only there to be struck: the Ketos's head on the shore, its lure stalk's segments, drawn by the fight's code)
  if (def.invisible) av.group.visible = false;
  actSpawn(id, def, a, av, o);
  return a;
}

// ---------- Act III: what the Evergreen and the woods' creatures wear and how they wait ----------
function actSpawn(id, def, a, av, o) {
  // Rootlings wait underground under a leaf-tuft mound and burst out together (ai.js rootling); (Act V's Hull-lice burst from
  // a wreck or a crack their own way)
  if (def.burst && def.ai === 'rootling' && !o.rising && !o.surface) {
    a.under = true; a.y = -1; av.group.visible = false;
    a.mesh = M.moundMesh(); a.mesh.position.set(a.x, 0, a.z); a.mesh.rotation.y = Math.random() * 6.28; R.scene.add(a.mesh);
  }
  // the dead that wait: the Hollowed pass for dead wood (a dark tint), the Ash-Fallen lie under the ash (a pose and a mound).
  // (An Act V or VI pack (a zone with water) says for itself whether it lies in wait, gen5's p.dormant: the Sunken on the
  // coast's dry road stand; a frozen crew waits as ice instead, act5Spawn)
  const pk = o.packId != null ? G.zone?.packs?.find((p) => p.id === o.packId) || null : null, tag = pk?.tag;
  const dorm = o.dormant ?? (G.zone?.water && pk && 'dormant' in pk ? !!pk.dormant : tag && PACK_DORMANT[tag]);
  if (def.wake && dorm && tag !== 'frozenCrew') {
    a.dormant = true; a.disguised = true;
    if (def.wake.pose) { a.pose = def.wake.pose; av.play(a.pose, 1); heapOver(a); }
    // (Act VII's sleepers lie as they would lie dead, in their own colours: a Den-bear and its wolves in the den)
    else if (def.wake.sleep) { av.play(def.wake.sleep, 1); for (let k = 0; k < 8; k++) av.update(0.4, { speed: 0 }); }
    else av.setTint(0x2a2016, 0.85);
  }
  if (tag && PACK_LINE[tag]) battleLine(a, o.packId);
  if (id === 'amaranthe') { amberCrown(av); shardGlow(a, av); a.hpFloor = a.hpMax * 0.649; a.dazeClip = 'kneel'; }
  if (id === 'mourner') veil(av);
  // Act X: the Good Ladies (the Wind-maids, a dance's Leader, the Lady herself) in their linen and kerchiefs
  // (Act XI's Water-shade goes as wind goes, but wears no kerchief: a shadow, see-through, shadeLook11)
  if ((def.wind && !def.shadow11) || id === 'kyra') ladyLook(av);
  if (def.shadow11) shadeLook11(av);
  // Act XI: the Stoicheio lies under the Deep Pool until a hero comes down to the beach (ai.js stoiPre: it rises at its wake)
  act12Spawn(id, def, a, av, o);
  if (id === 'stoicheio') { a.under = true; a.hidden = true; a.y = -2.8 * (a.scale || 1); av.group.visible = false; }
  act4Spawn(id, def, a, av, o);
  act5Spawn(id, def, a, av, o, pk);
  act7Spawn(id, def, a, av, o, pk, dorm);
  if (id === 'aithon') dressAithon(av);
  // Act VI: the Shade's forms wear the Skotos's skin over their near-black regrade (each body's own materials)
  if (def.keepSkin) for (const m of av.model.mats || []) if (!/void/i.test(m.name || '')) skotosSkin(m);
}
// a heap over a body lying in wait (ash, or the Sunken's kelp); a crab's 'rock' is its own pose and needs none
function heapOver(a) {
  const heap = a.pose === 'kelpPile' ? (kelpGeo ||= staticGeo(M.kelpMoundParts())) : a.pose === 'bonePile' ? (ashGeo ||= staticGeo(M.ashMoundParts())) : null;
  if (!heap) return;
  a.mesh = new THREE.Mesh(heap, a.pose === 'kelpPile' ? kelpMat() : moundMat()); a.mesh.position.set(a.x, 0, a.z); a.mesh.rotation.y = Math.random() * 6.28;
  R.scene.add(a.mesh);
}
// Act V: back to its rest at the ebb, whole again (ai.js: the Sunken to their kelp, a Reefback to its rock)
export function lieDown(a) {
  const av = a.avatar, W = a.def.wake; if (!av || !W?.pose) return;
  a.dormant = true; a.disguised = true; a.pose = W.pose; a.state = 'idle'; a.aggro = false; a.tideRisen = false; a.wakeIn = null; a.wakeCalm = false;
  a.hp = a.hpMax; a.vulns = null; a.status.slow = 0; a.kx = a.kz = 0; a.y = 0; restoreRim(a);
  av.anim.stop?.(0.2); av.play(a.pose, 1);
  if (!a.mesh) heapOver(a);
}
// ---------- Act IV: what the ash people and the Forge's creatures wear ----------
// (a tint above 1 drains the colour first: people.js)
const TINT_IN = { lampless: [0x8a96a8, 1.6], ivar: [0x9aa0aa, 1.55], ashSpear: [0x8a8680, 1.7], ashDwarf: [0x9a8a70, 1.6], ashBow: [0x8a9078, 1.6], ashsmith: [0x6a5444, 1.4], smokeEater: [0x4a4440, 1.6], emberTick: [0xff6a20, 0.3], hammerhorn: [0x4a4440, 1.6], karthax: [0x4a4a52, 2.0], ashwing: [0xd8d0c0, 1.5],
  sunken: [0x8c9e99, 1.6], harpooner: [0x8c9e99, 1.6], iceSinger: [0xa8c8e0, 1.5], tower: [0x5a6478, 1.4], skotos: [0x0c0a14, 2.0], icemaw: [0x8a9098, 1.5] };
function act4Spawn(id, def, a, av, o) {
  const tint = (c, k) => { av.setTint(c, k); a.baseTint = c; a.baseTintAmt = k; };
  // stand-ins wear the act's colours (ash-grey dead, a soot-black thrall, Karthax in black iron)
  if (av.standIn && TINT_IN[id] && !o.elite) {
    tint(...TINT_IN[id]);
    // a Molten King standing in for Karthax: black iron with the fire banked low in its seams
    if (id === 'karthax') for (const m of av.model.mats || []) if (m.emissive) m.emissive.multiplyScalar(0.12);
  }
  if (id === 'lampless') a.cone = lanternCone(av, 8, 0.7);
  if (id === 'ashsmith') wear(av, 'head', M.maskParts(), 0.42, 0.0);
  if (id === 'hammerhorn') shackle(a, av, o);
  // a boss phase no single burst may skip (Ivar's dark, Karthax's cages)
  if (id === 'ivar') a.hpFloor = a.hpMax * 0.599;
  if (id === 'karthax') { a.crown = ashCrown(av); a.dazeClip = 'kneel'; a.hpFloor = a.hpMax * 0.649; }
  if (id === 'smokeEater') a.throat = (av.model.mats || []).filter((m) => m.emissive && (/throat|ember|glow/i.test(m.name) || m.emissiveMap));
  if (id === 'keeperStatue') keeper(a, av, o);
}
// something worn on a bone, upright in the rest pose: at k of the way from the bone to the top of the head (heads), or at y
function wear(av, bone, parts, k, z = 0, y = 0) {
  if (!av.bones[bone] || !av.heldMat) return null;
  const mesh = new THREE.Mesh(staticGeo(parts), av.heldMat);
  const at = attachUpright(av, bone, mesh, 0, 0, 0);
  if (!at) return null;
  attachUpright(av, bone, mesh, 0, bone === 'head' ? headTop(av, at.y) * k : y, z);
  av.held[bone + 'Worn'] = { mesh };
  return mesh;
}
let moundM = null, kelpM = null, kelpGeo = null, ashGeo = null;
const moundMat = () => (moundM ||= makeCharMat({ rim: 0x6a6460, rimI: 0.15 }));
const kelpMat = () => (kelpM ||= makeCharMat({ rim: 0x5a6a50, rimI: 0.18 }));
// a Lampless's lantern throws a pale cone of detection: the world's (act4Prop 'cone') or a fan of light on the ground
const CONE_VS = 'varying vec2 vUv; varying vec3 vP; void main(){ vUv = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';
const CONE_FS = `varying vec2 vUv; varying vec3 vP; uniform float uF; uniform float uA; uniform float uArc;
void main(){ float d = length(vUv * 2.0 - 1.0); if (d > 1.0) discard;
  float side = 1.0 - smoothstep(0.0, 0.05, uArc - abs(atan(vP.x, vP.z)));
  float a = (0.006 + 0.03 * pow(1.0 - d, 1.5) + 0.06 * side * (1.0 - d * 0.7) + 0.035 * smoothstep(0.93, 1.0, d)) * (1.0 - smoothstep(0.97, 1.0, d)) * uA;
  vec3 c = mix(vec3(0.6, 0.72, 1.0), vec3(1.0), uF);
  gl_FragColor = vec4(c * a * (1.0 + uF * 4.0), 1.0); }`;
export function lanternCone(av, len, arc) {
  let m = null;
  try { m = B.act4Prop?.('cone', { arc }); } catch (e) { m = null; }
  if (!m?.children.length) {
    const g = new THREE.CircleGeometry(1, 20, -Math.PI / 2 - arc, arc * 2); g.rotateX(-Math.PI / 2);
    m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uF: { value: 0 }, uA: { value: 1 }, uArc: { value: arc } }, vertexShader: CONE_VS, fragmentShader: CONE_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.renderOrder = 2; m.frustumCulled = false;
    m.userData.flash = (k) => { m.material.uniforms.uF.value = k; };
    m.userData.fade = (k) => { m.material.uniforms.uA.value = k; };
    m.userData.dispose = () => { g.dispose(); m.material.dispose(); };
  }
  // flat on the ground: stretched only along it
  if (!m.children.length) m.position.y = 0.06;
  m.scale.set(len / (av.scale || 1), 1 / (av.scale || 1), len / (av.scale || 1));
  av.group.add(m);
  return m;
}
// the Hammerhorn's shackles; a stoker by a bellows station is chained to its post (9 m), drawn as links (ai.js chainTick)
function shackle(a, av, o) {
  wear(av, 'handR', M.cuffParts(), 0, 0);
  wear(av, 'handL', M.cuffParts(), 0, 0);
  wear(av, 'neck', M.collarParts(), 0, 0.02, 0.02);
  const S = G.zone?.L?.spots?.stations || [];
  let post = o.post || null;
  if (!post && !o.free) for (const s of S) if (Math.hypot(s.x - a.x, s.z - a.z) < 6 && !G.actors.some((b) => b.post === s && !b.dead)) { post = s; break; }
  if (!post) return;
  a.post = post; a.chainLen = a.def.chain || 9;
  // it works the station from the bay's open side (the station faces it; or the side it was found on)
  const r = post.r ?? Math.atan2(a.x - post.x, a.z - post.z);
  a.home = { x: post.x + Math.sin(r) * 1.4, z: post.z + Math.cos(r) * 1.4 };
  const n = 26, links = new THREE.InstancedMesh(linkG ||= M.linkGeo(), linkM ||= makeCharMat({ rim: 0x5a5048, rimI: 0.2 }), n);
  links.frustumCulled = false; links.castShadow = false;
  a.mesh = links; a.chainN = n; R.scene.add(links);
}
let linkG = null, linkM = null;
// the Ash Crown on Karthax's brow: the world's (act4Prop 'crown', fitted to the head) or iron prongs with four ember sockets
function ashCrown(av) {
  let m = null;
  try { m = B.act4Prop?.('crown'); } catch (e) { m = null; }
  if (m?.children.length && av.bones.head) {
    const box = new THREE.Box3().setFromObject(m), w = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) || 1;
    const g = new THREE.Group(); m.scale.multiplyScalar(0.27 / w); m.position.y -= box.min.y * (0.27 / w); g.add(m);
    const at = attachUpright(av, 'head', g, 0, 0, 0);
    if (at) { attachUpright(av, 'head', g, 0, headTop(av, at.y) - 0.06, 0); m.userData.setSockets?.(4); return m; }
  }
  return wear(av, 'head', M.ashCrownParts(), 0.8, 0, 0);
}
// a keeper's statue (o.model): frozen in a pose and grey with ash; the Hammerfall breaks it (ai.js)
function keeper(a, av, o) {
  const src = MONSTERS[o.model] || {};
  if (src.weapon) av.hold('R', src.weapon, src.wlook || (o.model === 'moltenKing' ? { head: 0x2a2220, glow: 0 } : {}));
  a.statue = true; a.statueTint = 0xa8a49c; a.baseTint = 0xa8a49c; a.baseTintAmt = 2.75;
  av.setTint(a.baseTint, a.baseTintAmt); av.setRim(0xb0a898, 0.25);
  // ash has no fire in it: the Molten King's veins go dark
  for (const m of av.model.mats || []) if (m.emissive) { m.emissive.setRGB(0, 0, 0); m.emissiveMap = null; m.needsUpdate = true; }
  av.play(o.pose || 'castUp', 1); av.update(o.poseT ?? 0.7, { speed: 0 });
  a.keeper = o.keeper || null;
}
// the Ash-Fallen still hold their line: pack-mates in 1.5 m slots either side of the first, facing as it faces
function battleLine(a, packId) {
  const lead = G.actors.find((b) => b.packId === packId && b !== a && !b.dead);
  const pl = G.player;
  if (!lead) { if (pl) a.rot = Math.atan2(pl.x - a.x, pl.z - a.z); return; }
  const i = G.actors.filter((b) => b.packId === packId && b !== a).length, side = i % 2 ? 1 : -1, k = Math.ceil(i / 2) * 1.5;
  const px = Math.cos(lead.rot), pz = -Math.sin(lead.rot), x = lead.x + px * k * side, z = lead.z + pz * k * side;
  a.rot = lead.rot;
  if (G.zone?.map?.walkable(x, z)) { a.x = x; a.z = z; a.home = { x, z }; if (a.mesh) a.mesh.position.set(x, 0, z); }
}
// ---------- Act VIII: Aithon, a dark bull under a yoke, on the hart's body (docs/act8-design.md, the look gate) ----------
// The hart's antlers are hidden and its ghost-glow put out; the hide goes near black (the tint, on a body drained of its
// white first); two short thick horns sweep out and up from the poll, pale with dark tips; a wooden yoke lies across the
// withers with its two bows down the neck and an iron ring under it. The horns and the yoke keep their own colours (a
// material of their own: the body's tint would blacken them)
let aithonMat = null;
export function dressAithon(av) {
  if (!av?.model || av.model.kind !== 'creature' || av.standIn || av.aithon) return;
  av.aithon = true;
  av.model.mesh.traverse((o) => { if (o.isMesh && /chifre/i.test(o.material?.name || '')) o.visible = false; });
  for (const m of av.model.mats || []) { if (m.emissive) m.emissive.setRGB(0, 0, 0); if (/eye|^material$/i.test(m.name || '')) { m.color?.setRGB(0.05, 0.03, 0.02); } }
  av.setTint(0x241a14, 1.95); av.setRim(0xffc890, 0.2);
  // (a bull is broad where a hart is narrow: the body a third wider, its legs' length kept)
  av.model.mesh.scale.x *= 1.32;
  const mat = (aithonMat ||= makeCharMat({ rim: 0xffffff, rimI: 0.15 }));
  const horn = 0xe8dcc0, tip = 0x2a2420, wood = 0x7a5a36, woodD = 0x5a4026, iron = 0x3a3836;
  const hp = [];
  for (const sg of [-1, 1]) {
    // out from the poll, then forward and up to a dark point
    const pts = [[0.07, 0.06, 0.0], [0.24, 0.1, 0.03], [0.36, 0.2, 0.12], [0.4, 0.34, 0.2]], rr = [0.058, 0.048, 0.034, 0.012];
    for (let k = 0; k < 3; k++) { const p0 = pts[k], p1 = pts[k + 1]; hp.push({ geo: GEO.segTo(sg * (p1[0] - p0[0]), p1[1] - p0[1], p1[2] - p0[2], rr[k], rr[k + 1], 7), color: k === 2 ? tip : horn, o: { x: sg * p0[0], y: p0[1], z: p0[2] } }); }
  }
  hp.push({ geo: GEO.box(0.2, 0.07, 0.1), color: 0x1e1814, o: { y: 0.07, z: 0.0 } });
  const horns = new THREE.Mesh(staticGeo(hp), mat);
  if (attachUpright(av, 'RigHead_00', horns, 0, 0.1, -0.02)) av.held.horns = { mesh: horns };
  const yp = [];
  const beam = GEO.cyl(0.07, 0.07, 0.95, 8); beam.rotateZ(Math.PI / 2);
  yp.push({ geo: beam, color: wood, o: { y: 0.3 } });
  for (const sg of [-1, 1]) {
    yp.push({ geo: GEO.box(0.1, 0.16, 0.16), color: woodD, o: { x: sg * 0.47, y: 0.3 } });
    yp.push({ geo: GEO.segTo(sg * 0.05, -0.56, 0, 0.032, 0.03, 6), color: woodD, o: { x: sg * 0.2, y: 0.28 } });
  }
  const bow = GEO.torus(0.26, 0.03, 5, 12, Math.PI); bow.rotateZ(Math.PI);
  yp.push({ geo: bow, color: woodD, o: { y: -0.27 } });
  yp.push({ geo: GEO.torus(0.07, 0.016, 5, 10), color: iron, o: { y: 0.2, z: 0.1, metal: 0.8 } });
  const yoke = new THREE.Mesh(staticGeo(yp), mat);
  if (attachUpright(av, 'RigNeck1_019', yoke, 0, -0.02, 0.1)) av.held.yoke = { mesh: yoke };
}
// ---------- Act VII: how its sleepers wait (docs/act7-contract.md, Enemies; ai.js statueTick, scorpion) ----------
function act7Spawn(id, def, a, av, o, pk, dorm) {
  // the Icebound: a Rock-roller and its pack as statues in blue ice (o.icebound: a test's, or a boss's call). They wake by
  // sun, a blow, fire or the Cradle, never by her walking near (a.icebound)
  if (o.icebound ?? (!!dorm && (pk?.tag === 'icebound' || !!pk?.ice))) { statue(a, av, id); a.icebound = true; }
  // the Rock-scorpions of a pack that lies in wait: under their flat stones until she is 6 m off or one is struck
  if (def.burst && def.stingEvery && !o.rising && (o.under ?? !!dorm)) { a.under = true; a.y = -1; av.group.visible = false; }
}
// ---------- Act V: what the Sunken, the Ice Singers and the Saltborn wear (code parts on the frost set) ----------
function act5Spawn(id, def, a, av, o, pk) {
  const tag = pk?.tag;
  // the Sunken: kelp over the head and shoulders, barnacles on the forearms; the Harpooner a sealskin hood and his rope
  if (id === 'sunken' || id === 'harpooner') {
    if (id === 'harpooner') { onHead(av, M.hoodParts(0x3a2c22, 0.34, 1.6), 0.005); a.coil = wear(av, 'spine_03', M.ropeCoilParts(), 0, 0.02, 0.1); }
    else onHead(av, M.kelpParts(0.55, 16), 0.01);
    for (const [b, sg] of [['lowerarm_l', 1], ['lowerarm_r', -1]]) { const m = wear(av, b, M.barnacleParts(), 0, 0, 0); if (m) m.scale.x *= sg; }
  }
  // an Ice Singer: a long kelp veil, see-through, wet
  if (id === 'iceSinger') veil(av, { parts: M.kelpParts(1.0, 22, [0x2a3a2a, 0x3a4a34, 0x24302a, 0x4a5a44]), rim: 0x9ad8ff, rimI: 0.9, opacity: 0.88, dy: 0.0 });
  // a frozen crew stands at the rails as ice, caught in what it was doing (ai.js statueTick: the ice cracking beside it or
  // the hero 4 m off wakes the rail)
  if (tag === 'frozenCrew') statue(a, av, id);
  // Hull-lice wait inside something until they boil out together (ai.js louse: a hull, a cracked patch of thin ice, a den,
  // the rock a Reefback sleeps as); the ones a seal calls up come out of the crack at once
  else if (def.curl && pk && !o.rising && !o.out) { a.under = true; a.hidden = true; a.burstPack = pk; a.y = -0.3; av.group.visible = false; }
  else if (def.curl) { a.rising = 1.0; av.play('spawn', 1.1); }
  // a flood wave walks in hunting her out of the sea beyond the edge it came over (world.js spawns it at high water)
  if (tag === 'floodWave') { a.aggro = true; outToSea(a); }
  // the Skuas on their roost: the whale's skull, a mast, the beach under them (ai.js skua lifts them off)
  if (def.lightShy && pk) roost(a, pk);
  // the Walking Tower carries the Skerry Light (ai.js lights it, turns its beam, hides it while it lies on its back)
  if (id === 'tower') skerryOn(a, av);
  // (a boss phase no single burst may skip: the Tower's turn onto the ice, the Skotos's Night)
  if (id === 'tower' || id === 'skotos') a.hpFloor = a.hpMax * 0.649;
  // the Skotos and its Hands: black water (sea.js skin: the aurora's rim, the beam's streak, pale flecks; the hood's void
  // stays black); the Skotos stands waist-deep where the ice ends, north of the skerry
  if (id === 'skotos' || id === 'skotosHand' || id === 'skotosCoil') skotosLook(a, av, id);
}
// the Skerry Light on the shell's socket (the file names it: socket_light), its own size whatever the crab's and always
// upright: it rides the socket where the body carries it (ai.js towerPre, skerryRide), turning with the crab; on a stand-in,
// on its back. a.skerry: the ruin (setLit, ring, fireY); a.skerrySock: the socket
function skerryOn(a, av) {
  let m = null;
  try { m = act5Prop('skerryLight', { back: true }); } catch (e) { m = null; }
  if (!m) return;
  m.scale.setScalar(1 / (av.scale || 1)); m.position.y = 0.6; av.group.add(m);
  a.skerry = m; a.skerrySock = socketOf(av);
  // (its fire's light and flames tick through sea.js while it is in the scene: let go with the actor)
  a.tidy = () => { const objs = new Set(); m.traverse((o) => objs.add(o)); for (const t of TICKS) if (objs.has(t.obj)) TICKS.delete(t); };
}
// where the Skotos stands: the water just past the ice edge due north of the skerry (so a blade on the rim can reach the
// robe), at its spot if the edge is not found; half its height under the water
function skotosLook(a, av, id) {
  for (const m of av.model.mats || []) if (!/void/i.test(m.name || '')) skotosSkin(m);
  if (id !== 'skotos') return;
  a.y = -4.2;
  const z = G.zone, B = z?.L?.boss, map = z?.map;
  if (!B || !map || z.L.type !== 'farlight') return;
  let e = null;
  for (let d = 10; d < 22; d += 0.5) if (!map.walkable(B.x, B.z - d)) { e = B.z - d; break; }
  if (e != null) { a.x = B.x; a.z = Math.floor(e) + 1 - 1.6; a.home = { x: a.x, z: a.z }; }
  // (what it leaves falls on the skerry's core, not into the water at its feet)
  const c = z.L.spots.core; if (c) a.dropAt = { x: c.x, z: c.z };
}
// an ice statue of itself, in a pose (the statue tint: ai.js), waking with the colour it had
function statue(a, av, id) {
  a.dormant = true; a.disguised = true; a.statue = true; a.pose = null;
  a.wakeTint = [a.baseTint ?? 0xffffff, a.baseTintAmt ?? 0];
  frozenLook(av);
  const pose = id === 'harpooner' ? ['throw', 0.42] : id === 'iceSinger' ? ['song', 0.3] : id === 'rockRoller' ? ['taunt', 0.5] : ['chop', 0.55];
  av.play(pose[0], 1); for (let k = 0; k < 4; k++) av.update(pose[1] / 4, { speed: 0 });
}
// out to the deep water beyond where it was put, away from the hero: the wave comes in out of the sea
function outToSea(a) {
  const map = G.zone?.map, pl = G.player; if (!map || !pl) return;
  const away = Math.atan2(a.x - pl.x, a.z - pl.z);
  for (const r of [2.2, 3.2, 1.5]) for (const o of [0, 0.5, -0.5, 1.1, -1.1]) {
    const x = a.x + Math.sin(away + o) * r, z = a.z + Math.cos(away + o) * r, ix = Math.floor(x), iz = Math.floor(z);
    if (map.solid(ix, iz) && !map.blocks(ix, iz)) { a.x = ix + 0.5; a.z = iz + 0.5; a.home = { x: a.x, z: a.z }; a.y = -0.95; a.rot = away + Math.PI; return; }
  }
}
// a perch near its flock's spot: three to a roost (the whale's skull, a wreck's mast), the rest on the shingle under them
function roost(a, pk) {
  const R0 = (G.zone?.L?.spots?.roosts || []).filter((r) => Math.hypot(r.x - pk.x, r.z - pk.z) < 12);
  const i = G.actors.filter((b) => b.packId === a.packId && b.perch).length;
  const r = R0.length && i < R0.length * 3 ? R0[i % R0.length] : null;
  a.perch = r ? { x: r.x + rand.range(-0.6, 0.6), z: r.z + rand.range(-0.6, 0.6), top: true } : { x: a.x, z: a.z, top: false };
  a.x = a.perch.x; a.z = a.perch.z; a.home = { x: pk.x, z: pk.z };
}
// a piece worn on the head, y = 0 at the crown (+dy), sharing the wearer's flash, tint and dissolve
function onHead(av, parts, dy = 0) {
  if (!av.bones.head || !av.heldMat) return null;
  const mesh = new THREE.Mesh(staticGeo(parts), av.heldMat), at = attachUpright(av, 'head', mesh, 0, 0, 0);
  if (!at) return null;
  attachUpright(av, 'head', mesh, 0, headTop(av, at.y) + dy, 0);
  // (av.held keeps it, so it goes with the avatar: one key a piece)
  av.held['head' + Object.keys(av.held).length] = { mesh };
  return mesh;
}
// an NPC's sea-lantern: held in the right hand, alight (color, k its size, glow); a small light that follows it (ai.js npc)
function lantern(a, av, color = 0xfff0d0, k = 1, glow = 2.4) {
  av.hold('R', 'seaLantern', { lamp: color, k, glow });
  a.lampC = color; a.lampK = k * (glow / 2.4);
}
// the look of Act V's people, by kind (spawnNpc): o.lamp a colour gives anyone a sea-lantern (Brokka and Elati carrying
// their fires to the Farthest Light, Tamarisk in the fight), o.lamp === false none
function act5Npc(kind, a, av, o) {
  const lamp = (c, k, g) => { if (o.lamp !== false) lantern(a, av, typeof o.lamp === 'number' ? o.lamp : c, k, g); };
  if (kind === 'alkyone') { onHead(av, M.cowlParts(), 0.0); onHead(av, M.braidParts(), 0.0); lamp(0xfff4e0, 1, 2.6); }
  else if (kind === 'selna' || kind === 'first') { wear(av, 'neck_01', M.collarFurParts(0x7a6a58), 0, 0, 0); if (kind === 'selna') lamp(0xffd8a0, 1, 1.3); av.stoop = 0.32; }
  else if (kind === 'tern') { onHead(av, M.capParts(), 0.0); lamp(0xfff0d0, 0.6, 2.2); }
  else if (kind === 'einarBoy' || kind === 'child') { if (kind === 'child' && av.standIn) av.setTint(0xc8b8a0, 0.25); }
  else if (kind === 'tamarisk') { wear(av, 'neck_01', M.collarFurParts(0x5a4a3a, 0.14), 0, 0, 0); if (typeof o.lamp === 'number') lamp(o.lamp); }
  else if (kind === 'glaukos') onHead(av, M.bandParts(), 0);
  else if (kind === 'shorefolk' || kind === 'keeperYoung') {
    // the Saltborn: weathered oilskins, ochre or sea-blue (a light tint: one above 1 would drain their skin to the dead's
    // grey too), a hood or a fur collar
    const odd = a.spotK % 2;
    av.setTint(odd ? 0x6a7a90 : 0xb09a60, 0.42);
    if (odd) wear(av, 'neck_01', M.collarFurParts(0x5a4c3e), 0, 0, 0); else onHead(av, M.hoodParts(0x4a3e22, 0.26, 1.8), 0.01);
    if (o.idle === 'lantern' || (!o.idle && a.spotK % 3 === 2)) lamp(0xffe0b0, 0.9, 2.2);
  }
  else if ((kind === 'brokka' || kind === 'elati') && typeof o.lamp === 'number') lantern(a, av, o.lamp, 1, 2.6);
  // the dead seen again in a memory: pale, see-through, cold (story.js plays them)
  if (MEMORY.has(kind)) memoryLook(av);
  // the frozen in the ice windows: as statues of ice until their memory plays
  if (o.frozen) { frozenLook(av); a.still = true; a.animRate = 0; }
}
const MEMORY = new Set(['first', 'einarBoy', 'einar', 'arnaLast', 'keeperYoung']);
// Act VI: story. The act's people (docs/act6-contract.md, NPC kinds): the First at her Hearth in the void-ice tint with an
// icicle crown; Keyx with the Faded's grey at half and a lamp held up; Leif small and hooded with his axe; the Sailor and the
// forgotten in the Gates with the Faded's grey; Asger in a russet robe and a hood. o.memory: a figure in a black-ice or
// black-water memory (pale, see-through); o.lamp a colour as Act V's
const NPC6 = { firstDeep: 'lie', keyx: 'lantern', leif: 'fold', sailor: 'sit', asger: 'kneel', gateFaded: 'sit' };
function act6Npc(kind, a, av, o) {
  if (!NPC6[kind]) return;
  if (kind === 'firstDeep') { av.setTint(0x9ab8d0, 2.1); av.setRim(0xbfe0ff, 0.8); onHead(av, M.crownParts(), 0.02); av.stoop = 0.32; }
  else if (kind === 'keyx') { av.setTint(0x8a9ab8, 1.1); av.setRim(0x8a9ab8, 0.3); if (o.lamp !== false) lantern(a, av, typeof o.lamp === 'number' ? o.lamp : 0x5a4a8a, 0.9, 1.4); }
  else if (kind === 'leif') { av.group.scale.multiplyScalar(0.92); onHead(av, M.hoodParts(0x3a3226, 0.3, 1.6), 0.01); if (o.axe !== false) av.hold('R', 'axe', { wood: 0x4a3524 }); }
  else if (kind === 'sailor' || kind === 'gateFaded') { av.setTint(0x8a9ab8, kind === 'sailor' ? 0.9 : 2.2); av.setRim(0x8a9ab8, 0.3); }
  else if (kind === 'asger') { av.setTint(0x8a3a22, 0.55); onHead(av, M.hoodParts(0x5a2618, 0.32, 1.6), 0.01); }
  if (o.memory) memoryLook(av);
}
// ---------- Act XII: what the lost band, the Bear and Old Winter wear; Morfo, Argyris and the band; the hero's own mask ----------
function act12Spawn(id, def, a, av, o) {
  if (def.mummer) {
    // a mask, a goat's skin over the shoulders, a belt of bells (the Flour-thrower a sack of it instead)
    a.maskMesh = onHead(av, M.mask12Parts(def.mummer), 0.02);
    wear(av, 'neck_01', M.cape12Parts(def.mummer === 'white' ? [0xe8e2d6, 0xd8d0c0, 0xf4f0e8] : def.mummer === 'goat' ? [0x5a4632, 0x483828, 0x6e573e] : undefined, 0.5, 16), 0, 0, 0);
    const belt = new THREE.Mesh(staticGeo(M.bellBeltParts(def.mummer === 'white' ? 4 : 8, 0.2, def.mummer === 'shaggy' ? 1.35 : 1)), av.heldMat); if (attachUpright(av, 'pelvis', belt, 0, 0.02, 0)) av.held.belt12 = { mesh: belt };
  }
  if (id === 'arkouda') {
    a.dazeClip = 'hit'; const m = own12(av, 0xffc8a0, 0.25);
    if (put12(av, 'RigHead_021', M.bearMask12Parts(), 0, 0, 0, m)) a.maskMesh = av.held['RigHead_02112'].mesh;
    put12(av, 'RigNeck2_020', M.bearBells12Parts(), 0, -0.02, -0.06, m);
  }
  if (id === 'cheimonas') {
    const m = own12(av, 0xbcd8ff, 0.5); av.hold('R', null); a.dazeClip = 'Idle_Loop';
    put12(av, 'head', [...M.hoodParts(0xf0f5fb, 0.36, 1.35), ...M.beard12Parts()], 0, 'crown', 0, m); put12(av, 'neck_01', M.cape12Parts([0xf4f8fc, 0xe2ecf6, 0xffffff, 0xd4e2f0], 0.62, 20, 0.2), 0, 0, 0, m); put12(av, 'pelvis', M.winterRobe12Parts(), 0, 0, 0, m); put12(av, 'hand_r', M.crook12Parts(1.5), 0, 0, 0, m);
  }
  if (id === 'kissa') { const b = Object.keys(av.bones).find((n) => /spine|body|chest/i.test(n)); if (b) put12(av, b, M.magpie12Parts(), 0, 0, 0, own12(av, 0xe8f0ff, 0.3)); }
}
// a piece of the act's worn on a bone (o y: 'crown', a head piece whose 0 is the crown), kept with the avatar under its bone's
// name; own12: a material of its own colours, sharing the wearer's flash and its dissolve but not its tint
const own12 = (av, rim, rimI) => { const m = makeCharMat({ rim, rimI }), u = av.mat?.userData?.u; if (u) { m.userData.u.uFlash = u.uFlash; m.userData.u.uDissolve = u.uDissolve; } return m; };
function put12(av, bone, parts, x, y, z, mat) {
  if (!av.bones[bone]) return null; const m = new THREE.Mesh(staticGeo(parts), mat || av.heldMat); if (!m.material) return null;
  const at = attachUpright(av, bone, m, x, y === 'crown' ? 0 : y, z); if (!at) return null; if (y === 'crown') attachUpright(av, bone, m, x, headTop(av, at.y), z);
  av.held[bone + '12'] = { mesh: m }; return m;
}
// the act's people (world12 person): Morfo an old woman in a dark kerchief, a shawl and a long skirt, Argyris an old man, white
// haired, in the clean shirt she kept, the band with its faces bare and the skins still on its shoulders
export function dressNpc12(kind, a) {
  const av = a.avatar; if (!av) return;
  if (kind === 'morfo') { const m = own12(av, 0xffd0b0, 0.2); put12(av, 'head', M.scarf12Parts(), 0, 'crown', 0, m); put12(av, 'neck_01', M.shawl12Parts(), 0, 0, 0, m); put12(av, 'pelvis', M.skirt12Parts(), 0, 0, 0, m); av.setTint(0x6a5a5e, 0.45); av.stoop = 0.22; }
  else if (kind === 'argyris') { const m = own12(av, 0xffe0c8, 0.2); put12(av, 'head', M.old12Parts(), 0, 'crown', 0, m); put12(av, 'neck_01', M.shirt12Parts(), 0, 0, 0, m); av.stoop = 0.26; }
  else if (kind === 'band12') { wear(av, 'neck_01', M.cape12Parts(undefined, 0.42, 14), 0, 0, 0); av.setTint(0x9a8468, 0.25); }
}
// the mask Morfo gave her: on her face (true), pushed up on her head (false), or not there at all (null). It goes with the
// avatar: a new one (another weapon, another zone) gets its own
export function heroMask12(p, on) {
  const av = p?.avatar; if (!av) return; const H = av.held.mask12;
  if (on == null) { if (H) { H.mesh.visible = false; if (av.held.mask12up) av.held.mask12up.mesh.visible = false; } return; }
  if (!H) {
    if (!av.bones.head || !av.heldMat) return;
    const down = new THREE.Mesh(staticGeo(M.mask12Parts('hero')), av.heldMat), g = staticGeo(M.mask12Parts('hero')); g.translate(0, 0.06, -0.02); g.rotateX(-1.15); g.translate(0, 0.0, -0.03);
    const up = new THREE.Mesh(g, av.heldMat), rest = restOf(av, 'Head'), at = attachUpright(av, 'head', down, 0, 0, 0, rest); if (!at) return;
    const y = headTop(av, at.y); attachUpright(av, 'head', down, 0, y, 0, rest); attachUpright(av, 'head', up, 0, y, 0, rest); av.held.mask12 = { mesh: down }; av.held.mask12up = { mesh: up };
  }
  av.held.mask12.mesh.visible = !!on; av.held.mask12up.mesh.visible = !on;
}
// a creature file's named socket, an empty node that moves with its bone (the crab's socket_light, where the Walking
// Tower's ruin stands: extras.socket); null on a stand-in
export function socketOf(av, name = av?.model?.tpl?.ex?.socket) { return name && av?.model?.kind === 'creature' ? av.model.mesh.getObjectByName(name) || null : null; }
// a figure in an Ice Memory: pale and cold, a little see-through
export function memoryLook(av) { ghostly(av, 0.6); av.setTint(0xe6f2ff, 0.7); av.setRim(0xbfe8ff, 1.6); }
// a figure frozen in the ice: an ice statue of itself (the statue tint, ai.js)
export function frozenLook(av) { av.setTint(0x9ac8e8, 1.75); av.setRim(0xd8f0ff, 0.7); }

// attach obj to a bone so that it stands upright in the rest pose, offset (in metres, character space) from the bone
const _ma = new THREE.Matrix4(), _pa = new THREE.Vector3(), _qa = new THREE.Quaternion(), _sa = new THREE.Vector3();
// (rest: the bone's matrix in the body's rest pose, restOf, for a body already moving; else it is read off the body as it stands)
export function attachUpright(av, boneName, obj, ox, oy, oz, rest) {
  const bone = av.bones[boneName]; if (!bone) return null;
  const root = av.model.mesh;
  if (rest) _ma.copy(rest); else { root.updateMatrixWorld(true); _ma.copy(root.matrixWorld).invert().multiply(bone.matrixWorld); }
  _ma.decompose(_pa, _qa, _sa);
  _qa.invert();
  obj.quaternion.copy(_qa);
  obj.position.set(ox, oy, oz).applyQuaternion(_qa).divideScalar(_sa.x);
  obj.scale.setScalar(1 / _sa.x);
  bone.add(obj);
  return _pa;
}
// a person's bone in the rest pose, from the template it was cloned from (never animated); null for any other body
export function restOf(av, boneName) {
  const tpl = av.model.kind === 'person' ? PEOPLE.scenes[av.model.mesh.name] : null; if (!tpl) return null;
  let b = null; tpl.traverse((o) => { if (!b && o.isBone && o.name === boneName) b = o; }); if (!b) return null;
  tpl.updateMatrixWorld(true); return new THREE.Matrix4().copy(tpl.matrixWorld).invert().multiply(b.matrixWorld);
}
const headTop = (av, headY) => (av.model.height || 1.8) - headY;
// the Lady's crown of amber antler tines, sharing her hit flash and death dissolve
function amberCrown(av) {
  const bone = av.bones.head; if (!bone || !av.heldMat) return;
  const mesh = new THREE.Mesh(staticGeo(M.crownParts()), av.heldMat);
  const at = attachUpright(av, 'head', mesh, 0, 0, 0);
  if (!at) return;
  // sit the band on the crown of the head
  const k = headTop(av, at.y) - 0.07;
  attachUpright(av, 'head', mesh, 0, k, -0.01);
  av.held.crown = { mesh };
}
// the third shard burning through her breast: a glow and a pooled light that follows it
function shardGlow(a, av) {
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex('dot'), color: 0xffb040, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.9 }));
  if (!attachUpright(av, 'chest', spr, 0, 0.04, 0.13)) return;
  spr.scale.multiplyScalar(0.55);
  av.model.mats?.push(spr.material);
  a.shardGlow = spr; a.shardBase = spr.scale.x;
  a.shardLight = addLight({ x: a.x, y: 2.4, z: a.z, color: 0xffa030, intensity: 22, range: 9, flicker: 0.15 });
}
// a Mourner's veil: a translucent black cone hung from the head (o: an Ice Singer's of kelp: parts, opacity, dy)
function veil(av, o = {}) {
  if (!av.bones.head || av.model.kind !== 'person') return;
  const mat = makeCharMat({ rim: o.rim ?? 0xe8d8a8, rimI: o.rimI ?? 0.8 });
  mat.userData.u = av.mat.userData.u;
  mat.transparent = true; mat.opacity = o.opacity ?? 0.86; mat.depthWrite = false; mat.side = THREE.DoubleSide;
  const mesh = new THREE.Mesh(staticGeo(o.parts || M.veilParts()), mat);
  const at = attachUpright(av, 'head', mesh, 0, 0, 0);
  attachUpright(av, 'head', mesh, 0, headTop(av, at.y) + (o.dy ?? 0.04), 0.0);
  av.model.mats?.push(mat);
  av.held.veil = { mesh };
}
// Act X: a Good Lady in her linen: a white kerchief over her hair (a hood open at the face, hanging down her back), and
// herself a little see-through, as wind is (k: how solid). A stand-in body (no people set) wears none
export function ladyLook(av, k = 0.9) {
  if (!av) return;
  if (av.model?.kind === 'person' && av.bones?.head && !av.held?.veil) veil(av, { parts: M.hoodParts(0xf8f6f0, 0.46, 1.8).slice(0, 1), rim: 0xffffff, rimI: 0.9, opacity: 0.97, dy: 0.02 });
  for (const m of av.model?.mats || [av.mat]) { if (!m) continue; m.transparent = true; m.opacity = Math.min(m.opacity ?? 1, k); }
}
// Act XI: a Water-shade, a person's shadow risen off the river: its dark tint is its row's (data.js), and it is more
// see-through than a Good Lady (k: how solid), with nothing over its head
export function shadeLook11(av, k = 0.72) {
  if (!av) return;
  for (const m of av.model?.mats || [av.mat]) { if (!m) continue; m.transparent = true; m.opacity = Math.min(m.opacity ?? 1, k); }
}
export function restoreRim(a) {
  const av = a.avatar; if (!av) return;
  if (a.def.pet) av.setRim(0x80d8ff, 1.6);
  else if (a.elite === 'champion') av.setRim(0x6090ff, 0.9);
  else if (a.elite === 'rare') av.setRim(0xffc040, 0.9);
  else if (a.minion) av.setRim(0xffc040, 0.5);
  else av.setRim(a.def.look?.rim ?? 0x6080b0, a.def.look?.rimI ?? 0.3);
}
export function rollAffixes(n) { const pool = AFFIXES.slice(); rand.shuffle(pool); return pool.slice(0, n); }

// ---------- NPCs ----------
// o (Act V): { idle, lamp (a colour: a sea-lantern alight in her hand; false: none), lampPool (metres: her lamp is lamp
// light, the keepers' in the Skotos's last phase), frozen (an ice statue in a window) }
// Act V's people wear the frost set: the kind is the scene, but for the Whitecliff child and the memories (NPC_MODEL)
const NPC_MODEL = { child: 'tern', first: 'selna', einarBoy: 'tern', einar: 'villager1', arnaLast: 'glaukos', keeperYoung: 'villager2',
  // (Act VI: story)
  firstDeep: 'selna', keyx: 'villager1', leif: 'villager2', sailor: 'villager0', asger: 'wayfarer', gateFaded: 'villager1' };
const NPC5 = { alkyone: 'lantern', selna: 'kneel', tern: 'Idle_Lantern_Loop', tamarisk: 'fold', glaukos: 'talk', child: 'Idle_Loop', first: 'lantern', einarBoy: 'Idle_Loop', einar: 'Idle_Loop', arnaLast: 'lantern', keeperYoung: 'lantern' };
export function spawnNpc(kind, x, z, rot, o = {}) {
  const vi = Math.floor(x + z) % 3;
  const model = kind === 'villager' ? 'villager' + vi : kind === 'ivarGhost' ? 'ivar' : kind === 'wayfarerGhost' ? 'lampless' : kind === 'shorefolk' ? 'villager' + (1 + (Math.floor(x + z) % 2)) : NPC_MODEL[kind] || kind;
  const lampIdle = typeof o.lamp === 'number';
  const opt = kind === 'wayfarer' ? { style: 'staff', weapon: 'lanternStaff', animSet: 'npc' } : kind === 'smith' ? { style: 'none', weapon: 'hammer', animSet: 'npc', idle: 'hammer' }
    : kind === 'brokka' ? (lampIdle ? { style: 'none', animSet: 'npc', idle: 'lantern' } : { style: 'none', weapon: 'hammer', animSet: 'npc', idle: 'fold' })
    // Act III: Elati, the last Evergreen scout, bow in hand; Old Linden, half rooted, kneeling in her own roots
    : kind === 'elati' ? (lampIdle ? { style: 'none', animSet: 'npc', idle: 'lantern' } : { style: 'none', weapon: 'bow', look: { blade: 0x4a3a24 }, animSet: 'npc', idle: 'fold' })
    : kind === 'linden' ? { style: 'none', animSet: 'npc', idle: 'kneel' }
    : kind === 'healer' ? { style: 'none', animSet: 'npc', idle: 'talk' }
    // Act IV: Arna with the first lantern (young, then old), Isarn as a boy, and the dead who walk with the fire
    : kind === 'arna' ? { style: 'staff', weapon: 'lanternStaff', animSet: 'npc' } : kind === 'arnaOld' ? { style: 'staff', weapon: 'lanternStaff', animSet: 'npc', idle: 'lantern' }
    : kind === 'isarnBoy' ? { style: 'none', animSet: 'npc', idle: 'Idle_Loop' }
    : kind === 'ivarGhost' || kind === 'wayfarerGhost' ? { style: 'staff', weapon: 'lanternStaff', look: { glow: kind === 'ivarGhost' ? 2.2 : 0.4, lamp: kind === 'ivarGhost' ? 0xffc070 : 0xc8d8f0 }, animSet: 'npc', idle: 'lantern' }
    // Act V: the Saltborn at their work (a rope, the bell, a lamp), the others in their own ways (NPC5)
    : kind === 'shorefolk' ? { style: 'none', animSet: 'npc', idle: o.idle || ['hammer', 'Idle_Rail_Call', 'lantern'][vi] }
    : NPC5[kind] ? { style: 'none', animSet: 'npc', idle: o.idle || NPC5[kind] }
    : NPC6[kind] ? { style: 'none', animSet: 'npc', idle: o.idle || NPC6[kind] }
    : { style: 'none', animSet: 'npc', idle: o.idle || ['fold', 'talk', 'Idle_Loop'][vi] };
  if (o.idle && !opt.idle) opt.idle = o.idle;
  const av = makeAvatar(model, opt);
  const a = new Actor({ x, z, team: 'npc', kind, radius: 0.5, speed: 0, hp: 1e9, avatar: av, rot });
  a.npc = kind; a.spotK = vi;
  // a rooted elder does not turn to watch you, and barely stirs
  if (kind === 'linden') { a.still = true; a.animRate = 0.25; }
  if (kind === 'ivarGhost' || kind === 'wayfarerGhost') ghostly(av);
  else if (av.standIn && kind === 'isarnBoy') av.setTint(0xd8c8b0, 0.2);
  act5Npc(kind, a, av, Object.assign({}, o, { idle: opt.idle }));
  act6Npc(kind, a, av, Object.assign({}, o, { idle: opt.idle }));
  if (o.lampPool && a.lampC != null) a.lampPool = o.lampPool;
  return a;
}
// the dead of the Wayfarers, seen for a moment: pale, see-through, a cold rim
export function ghostly(av, opacity = 0.45) {
  for (const m of av.model.mats || [av.mat]) { m.transparent = true; m.opacity = opacity; m.depthWrite = false; }
  // drawn after the light on the ground (pools, rings): writing no depth, they would be washed out by what lies behind
  av.group.traverse((o) => { if (o.isMesh) o.renderOrder = 4; });
  av.setTint(0xd8e4ff, 0.55); av.setRim(0xe0ecff, 1.8);
}

// ---------- the hero ----------
export function heroAvatar(hero) {
  const C = CLASSES[hero.cls];
  const w = hero.equip.weapon, off = hero.equip.offhand;
  const look = weaponLook(w);
  const wtype = w ? (w.base === 'staff' ? 'staff' : w.base) : (hero.cls === 'warden' ? 'sword' : hero.cls === 'ranger' ? 'crossbow' : 'staff');
  const av = makeAvatar(hero.cls, { style: C.style, weapon: wtype, look });
  if (hero.cls === 'warden') av.hold('L', 'shield', off?.leg === 'lastBastion' ? { face: 0x8a1a1a, rim: 0xd8b860, glow: 0.8 } : off ? { face: [0x24365a, 0x2a4a7a, 0x6a5a20, 0x7a2a10][off.rar], rim: off.rar >= 2 ? 0xc8a860 : 0x9aa1ab } : { face: 0x3a3028, rim: 0x6a6460, emblem: 0x4a4038 });
  return av;
}
export function createPlayer(hero, x, z) {
  const av = heroAvatar(hero);
  const p = new Actor({ x, z, team: 'hero', kind: 'hero', radius: 0.45, speed: G.stats.speed, hp: G.stats.lifeMax, avatar: av, rot: Math.PI });
  p.hero = true;
  p.res = hero.cls === 'warden' ? 20 : 100;
  p.cds = new Array(SKILLS[hero.cls].length).fill(0); p.dodgeCd = 0; p.potionCd = 0; p.buffs = {};
  p.act = null; p.comboStep = 0; p.comboT = 0;
  return p;
}
export function refreshHeroLook() {
  const p = G.player; if (!p) return;
  const old = p.avatar;
  const av = heroAvatar(G.hero);
  av.group.position.copy(old.group.position); av.group.rotation.copy(old.group.rotation);
  old.dispose(); p.avatar = av; av.actor = p; R.scene.add(av.group);
  if (p.trail) p.trail.setColor(G.hero.equip.weapon?.rar === 3 ? 0xffa040 : 0xd8e8ff);
}

// ---------- neighbours ----------
const CELL = 4;
const hash = new Map();
// the widest body in the hash: a query looks that much further for centres (a boss's centre can lie a few cells away
// while its body is within reach)
let maxR = 0;
export function rebuildHash() {
  hash.clear(); maxR = 0;
  for (const a of G.actors) {
    if (a.dead || a.team === 'npc') continue;
    const k = ((Math.floor(a.x / CELL) & 1023) << 10) | (Math.floor(a.z / CELL) & 1023);
    let b = hash.get(k); if (!b) hash.set(k, (b = [])); b.push(a);
    if (a.radius > maxR) maxR = a.radius;
  }
}
export function near(x, z, r, out = []) {
  out.length = 0;
  const R = r + maxR, x0 = Math.floor((x - R) / CELL), x1 = Math.floor((x + R) / CELL), z0 = Math.floor((z - R) / CELL), z1 = Math.floor((z + R) / CELL);
  for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
    const b = hash.get(((i & 1023) << 10) | (j & 1023)); if (!b) continue;
    for (const a of b) { const dx = a.x - x, dz = a.z - z, rr = r + a.radius; if (dx * dx + dz * dz <= rr * rr) out.push(a); }
  }
  return out;
}
// what can be hit: not dead, not underground, not hidden (an archer in the trees, the Hart gone into mist)
export const foes = (x, z, r, out) => near(x, z, r, out).filter((a) => !a.dead && a.team === 'foe' && !a.under && !a.hidden && !a.airborne && !a.cling);
export const allies = (x, z, r) => near(x, z, r).filter((a) => !a.dead && a.team === 'hero');
export { clamp, t };
