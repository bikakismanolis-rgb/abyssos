// Damage, status effects, deaths, experience and drops.
import { G, later, vibrate } from './state.js';
import { DIFFS, monsterXP, xpToNext, mxpToNext, MAX_LEVEL, SKILLS, CLASSES, BUFFS, HAZ5, HAZ6, HAZ_ACT, zoneAct, LEG_FROM, COOP } from './data.js';
import { makeItem } from './items.js';
import { refreshStats } from './stats.js';
import { number } from '../ui/overlay.js';
import { emit, on } from '../ui/bus.js';
import { hitFx, sparks, glowBurst, explosion, decal, puff, flash, ring, bolt, P, splash } from '../gfx/fx.js';
import { shake, addLight, removeLight } from '../gfx/gfx.js';
import Audio from '../audio/audio.js';
import * as THREE from 'three';
import { rand, clamp, angleDiff } from '../core/util.js';
import { t, has, lang } from '../i18n/i18n.js';
import { foes, spawnMonster, restoreRim } from './actors.js';
import { dropGold, dropItem, dropGlobe } from './pickups.js';
import { area } from './projectiles.js';
import { addSapPool, oilBurst } from './sap.js';
import { lightAt, shroudOn, shroudK, lightKind, FIRE, fireOn, fireFill, fireRelight, ringOf, addLightPool, relightNear } from './light.js';
import { SHARDS } from './forge.js';
import { coldAdd, coldMul } from './cold.js';
import { staticGeo, makeCharMat } from '../gfx/rig.js';
import { slagParts } from '../gfx/models.js';
import { R as RR } from '../gfx/gfx.js';
import { NET, MIRROR } from '../net/state.js';
import { N7mods, N7ctx, N7onHit, N7dodged, N7rt, N7lastFoe, N7says, N7_BY } from './names7.js';
import { restKill } from './rested7.js';
// (Act XI's numbers, read at run time only: world11.js imports this file)
import { SHADOW11, MEASURE11 } from './world11.js';
// (Act XII's the same: the bells' numbers and the mask's blow, world12.js; Drowsiness, drowse12.js)
import { BELLS12, strike12 } from './world12.js';
import { napHit12 } from './drowse12.js';
// Act VII: the Names she says (names7.js). Nothing is read for a hero who says none
const n7on = () => !!G.hero?.names?.said?.some(Boolean) || G.player?.buffs?.call > 0;
const n7rt = (p) => (p.n7 ||= N7rt());
// the founder's "last one": the foes awake within 12 m of her, counted once a frame and only while she says that Name
// (asleep, under the ground, hidden or a prop: not counted)
let lastT = -1, lastN = 0;
function lastFoe(p) {
  if (!(p.buffs?.call > 0) && !N7says(G.hero, 'founder')) return false;
  if (G.time !== lastT) { lastT = G.time; lastN = foes(p.x, p.z, N7_BY.founder.kept.within).filter((a) => !a.dormant && !a.prop && !a.statue).length; }
  return N7lastFoe(lastN);
}

const HIT_SFX = { flesh: 'hitFlesh', bone: 'hitBone', spirit: 'hitSpirit', chitin: 'hitChitin', ash: 'hitFlesh', stone: 'hitBone', magma: 'hitFlesh', wood: 'woodHit', drowned: 'hitFlesh', skotos: 'hitSpirit' };
const DIE_SFX = { goblin: 'goblinDie', wolf: 'wolfDie', spider: 'spiderDie', orc: 'orcDie', troll: 'trollRoar', skeleton: 'skeletonDie', wraith: 'wraithDie', hound: 'wolfDie', bat: 'batDie', worm: 'wormDie', dwarf: 'dwarfDie', golem: 'golemDie', moth: 'mothDie', bear: 'bearRoar', hart: 'hartBellow' };
const FLESH_DIE = { wood: 'woodDie', drowned: 'splash' };
// a line of the game's text, or the words given if the text has none yet
const tx = (key, el, en) => (has(key) ? t(key) : lang() === 'en' ? en : el);

export function heroCrit() { return Math.random() * 100 < G.stats.critC; }

// the hero's outgoing damage for a skill hit: weapon roll * multipliers
export function heroHit(mult, o = {}) {
  const s = G.stats, p = G.player;
  let d = rand.range(s.wmin, s.wmax) * s.dmgMult * mult;
  if (o.area) d *= 1 + s.area / 100;
  if (p.buffs.cry > 0) d *= 1.3;
  if (p.buffs.shrineFury > 0) d *= 1.5;
  if (p.buffs.memory > 0) d *= 1 + BUFFS.memory.dmg;
  // the Alpha wolf runs with her (skillsx.js)
  if (p.buffs.alpha > 0) d *= 1.15;
  return d;
}

export function damage(src, target, amount, o = {}) {
  if (!target || target.dead || target.removed) return 0;
  if (target.team === 'hero' && target.hero) return hurtHero(src, amount, o);
  // co-op: a guest's stand-in on the host (the blow is the guest's to take, net/coop.js)
  if (target.remote) return NET.mode === 'host' ? NET.h.hurtRemote(src, target, amount, o) : 0;
  if (target.team === 'npc') return 0;
  // (the balance bot's run C, tools/balance-act.mjs job.dmgK: what the heroes' side deals, scaled; unset in play)
  if (G.debugDmgK && src && src.team !== 'foe') amount *= G.debugDmgK;
  // Act VI: a body that is only another's (the Ketos's head on the shore, def.share): every blow on it is that one's, with
  // its guard, its vulnerability and its floor, seen where the proxy stands
  if (target.def?.share && target.shareTo) { const to = target.shareTo; if (to.dead || to.removed) return 0; return damage(src, to, amount, Object.assign({}, o, { at: target })); }
  // a Light-web on a hearthstone (the Shade's form 2): three blows cut it, fire burns it at once
  if (target.def?.hits3) { if (!target.dead) { target.hits3 = (target.hits3 || 0) + 1; number(target.x, 1.8, target.z, o.fire || o.burn ? '🔥' : target.hits3 + '/3', 'text', '#d8dce8'); if (o.fire || o.burn || target.hits3 >= 3) kill(target, src, o); } return 1; }
  // stepped into the trees, gone into mist, wheeling high above, or clinging to the hero's back: nothing to hit
  if (target.hidden || target.airborne || target.cling) return 0;
  // a keeper's statue in Karthax's cage: only his own hammer breaks it (ai.js)
  if (target.keeper) { if (!o.dot && !(target.immT > 0)) { target.immT = 0.6; number(target.x, 3, target.z, tx('hud.cage', 'Μόνο η φωτιά που τα έφτιαξε', 'Only the fire that made them'), 'text', '#ffb070'); } return 0; }
  const fromHero = src && (src.hero || src.team === 'hero');
  // Act X: the Leader of a dance takes no harm from one who stands off her floor: the wind takes the blow (world10 dances)
  if (target.floor10 && fromHero) { const f = target.floor10; if (Math.hypot((src.x ?? f.x) - f.x, (src.z ?? f.z) - f.z) > f.r + 0.5) { if (!o.dot && !(target.immT > 0)) { target.immT = 1.0; number(target.x, 2.4, target.z, t('hud.immune'), 'text', '#fff0c0'); emit('dance10Out', target); } return 0; } }
  // (a guest's blow on the host comes with its crit and its own bonuses already in: o.net)
  const own = fromHero && !src.remote && !o.net;
  let crit = !!(o.net && o.crit);
  if (own) {
    const s = G.stats;
    // the Vigil Ring: a blow after 4 s without striking is a certain critical (every target of that one blow shares it).
    // What goes back at a striker by itself (thorns, a Challenge's return: quiet, or told it cannot be critical) is not
    // her striking: it neither spends the pause nor ends it
    let rested = false;
    if (!o.dot && !o.quiet && o.crit !== false && s.legs.has('vigilRing')) { const p = G.player; if (p.strikeT === G.time) rested = !!p.restedHit; else { rested = G.time - (p.strikeT ?? -Infinity) >= 4; p.strikeT = G.time; p.restedHit = rested; } }
    if (o.crit ?? (!o.dot && (rested || heroCrit()))) { crit = true; amount *= 1 + s.critD / 100; }
    if (target.elite || target.boss) { amount *= 1 + s.eliteDmg / 100; if (s.legs.has('kingslayer')) amount *= 1.3; }
    // the Lady's Kerchief (Act X): +20% for 2 s after a dodge (skills.js dodge sets buffs.kerch)
    if (!o.dot && G.player.buffs.kerch > 0) amount *= 1.2;
    // the Master's Plumb-line (Act XI): a blow on a foe held by its shadow +20% (world11 pins: a.pin11, a boss's a.pinT11)
    if (!o.dot && s.legs.has('plumbLine') && (target.pin11 > 0 || target.pinT11 > 0)) amount *= 1.2;
    // Act XII: her first blow from behind the mask lands x1.6, and the mask is off (world12 MASK12). Her hand's or a skill's;
    // o.mask0: what strikes by itself (thorns, a Challenge's return, a pet's bite, a burst off a kill) is not her striking
    if (!o.dot && !o.mask0 && !o.pure && G.zone?.act12) amount *= strike12(G.player);
    // Einar's Lantern: the Skotos's creatures it strikes stand in the light for 2 s (Revealed: nothing more on what is worse off)
    if (s.legs.has('einarLantern') && !o.dot && target.def.unlit) addVuln(target, 'revealed', 2, { quiet: true });
    // the Names: all seven that change a blow, in one product (the foe is known here, not in heroHit)
    // Kallisto's Claw: after 8 m run without stopping, this blow +50% and a 1 s Daze (never a boss), once each 6 s
    if (!o.dot && s.legs.has('kallistoClaw') && (G.player.clawRun || 0) >= 8 && !(G.player.clawCd > 0)) { amount *= 1.5; G.player.clawCd = 6; G.player.clawRun = 0; if (!target.boss) emit('dazeFoe', target, 1); }
    if (!o.dot && n7on()) {
      const p = G.player, m = N7mods(G.hero, N7ctx(n7rt(p), G.time, { foeFull: target.hp >= target.hpMax, dist: Math.hypot(target.x - p.x, target.z - p.z), res: p.res, crit, lastFoe: lastFoe(p) }));
      amount *= m.dmg; if (m.reveal) addVuln(target, 'revealed', m.reveal, { quiet: true }); if (m.parts?.arna) target.n7open = G.time; N7onHit(p.n7, G.time, m);
    }
  }
  // invulnerable, or held by a Mourner's lament-bond
  const at = o.at || target;
  // Act VI: the Ketos's body under the black water (its phases 1 and 3, no head on the shore): nothing reaches it there
  if (target.submerged && !o.at) { if (!o.dot && !(target.immT > 0)) { target.immT = 0.8; number(at.x, 2.4, at.z, tx('hud.underWater', 'Κάτω από το μαύρο νερό', 'Under the black water'), 'text', '#9ab8c8'); } return 0; }
  if (target.invuln > 0 || target.bondT > 0) { if (!o.dot) number(at.x, 2.2, at.z, t('hud.immune'), 'text', target.bondT > 0 ? '#ffe8a0' : '#9ab8ff'); return 0; }
  let blocked = 1;
  // co-op, on a guest: the host's monster takes the blow on the host (its guard, ward and vulnerabilities are counted there)
  if (target.puppet) amount = NET.h.hitPuppet(src, target, amount, o, crit);
  else {
    if (target.armored) amount *= 0.72;
    if (target.ward > 0) amount *= 0.5;
    // Act XI, the Shadow (world11 SHADOW11): a foe pinned by a step on its shadow takes x1.35, a boss staggered by it x1.2
    // for 3 s; a Water-shade (def.shadow11) is hurt only through its shadow: x0.25 unless pinned, then x1.5
    if (target.def?.shadow11) { amount *= target.pin11 > 0 ? SHADOW11.shadePinned : SHADOW11.shade; if (!(target.pin11 > 0) && own && !o.dot) emit('shade11Hit', target); }
    else if (target.pin11 > 0) amount *= SHADOW11.take;
    else if (target.pinT11 > 0) amount *= SHADOW11.boss.take;
    // Act XII, the Bells (world12 BELLS12): a Snowman's packed snow x0.35 until a ring cracks it, then x1.4 (never a fir's
    // snow, a share of its life: o.pure); a boss that lost its step to a ring x1.2 for 3 s
    if (target.def?.packed12 && !o.pure) { amount *= target.crackT12 > 0 ? BELLS12.crack.take : BELLS12.packed; if (!(target.crackT12 > 0) && own && !o.dot) emit('packed12Hit', target); }
    else if (target.ringT12 > 0) amount *= BELLS12.boss.take;
    blocked = actHit(src, target, o, fromHero);
    amount *= blocked;
    // rooted in bark, a resistance: some states take less (more is the vulnerability rule's, actHit)
    if (target.dmgTaken != null && target.dmgTaken < 1) amount *= target.dmgTaken;
    if (target.resist != null) amount *= target.resist;
    if (target.prop) amount = target.hp;
    amount = Math.max(1, Math.round(amount));
    target.hp -= amount;
    // a boss phase that a single burst may not skip
    if (target.hpFloor) target.hp = Math.max(target.hp, target.hpFloor);
  }
  target.hpShow = 3;
  target.aggro = true;
  if (!o.dot) {
    target.flash = 1;
    if (target.avatar?.anim) target.avatar.anim.hit = target.boss ? 0.3 : 1;
    const def = target.def;
    const dx = o.kx ?? (src ? target.x - src.x : 0), dz = o.kz ?? (src ? target.z - src.z : 0), l = Math.hypot(dx, dz) || 1;
    if (!o.noFx) {
      // (co-op: a guest's blow on a puppet is seen here at once and by the others in the host's echo of it, not twice)
      const sk = MIRROR.skip, lk = MIRROR.look; if (target.puppet) MIRROR.skip = true; MIRROR.look = target;
      hitFx(at.x, (def.big || target.boss ? 1.6 : 1.0) * (o.at ? 1 : target.scale || 1), at.z, target.prop ? 'wood' : def.flesh === 'wood' ? 'bark' : def.flesh, dx / l, dz / l, crit);
      if (!o.quiet) Audio.sfx(target.prop ? 'break' : (HIT_SFX[def.flesh] || 'hitFlesh'), { x: at.x, z: at.z, vol: crit ? 1 : 0.8 });
      if (crit && !o.quiet) Audio.sfx('crit', { x: at.x, z: at.z, vol: 0.6 });
      MIRROR.skip = sk; MIRROR.look = lk;
    }
    if (o.knock && !target.boss && !target.prop && !def.anchored && blocked > 0.5 && !(target.curled > 0)) {
      const k = o.knock / (def.big ? 3 : 1);
      target.kx += (dx / l) * k; target.kz += (dz / l) * k;
    }
    // Act V: a Hull-louse curls into a ball at half its life or under any area blow; a hard knock bowls the ball (ai.js)
    if (def.curl && target.hp > 0) curlHit(target, o, dx / l, dz / l, fromHero);
    if (o.stun && !target.boss) target.status.stun = Math.max(target.status.stun, o.stun);
    if (o.freeze) { target.status.freeze = Math.max(target.status.freeze, target.boss ? o.freeze * 0.3 : o.freeze); }
    if (o.chill) { target.status.slow = Math.max(target.status.slow, o.chill); target.status.slowK = 0.4; }
    if (o.slow) { target.status.slow = Math.max(target.status.slow, o.slow.t); target.status.slowK = Math.max(target.status.slowK, o.slow.k); }
    if (o.fear && !target.boss) target.status.fear = Math.max(target.status.fear, o.fear);
    if (o.burn) { target.status.burn = 3; target.status.burnDps = Math.max(target.status.burnDps, o.burn / 3); }
    if (own) {
      const s = G.stats, p = G.player;
      if (s.lifeOnHit && !o.noLoh) healHero(s.lifeOnHit * (o.lohMul ?? 1), true);
      if (s.legs.has('vampiricMail')) healHero(amount * 0.02, true);
      if (s.legs.has('emberRing') && !o.burn) { target.status.burn = 3; target.status.burnDps = Math.max(target.status.burnDps, (amount * 0.6) / 3); }
      if (o.res !== false && CLASSES[G.hero.cls].resOnHit && !o.noRes) p.res = Math.min(G.stats.resMax, p.res + CLASSES[G.hero.cls].resOnHit * (o.resMul ?? 1) * (1 + s.furyGain / 100));
      if (target.affixes?.includes('vampiric')) { /* nothing on hero hit */ }
    }
  }
  number(at.x, o.at ? 2.4 : (target.boss ? 3.2 : target.def.big ? 3.4 : 2.0) * (target.scale || 1), at.z, amount, o.dot ? 'dot' : crit ? 'crit' : 'hit');
  if (target.hp <= 0 && !target.puppet) kill(target, src, o);
  return amount;
}

export function healHero(v, quiet) {
  const p = G.player; if (!p || p.dead) return;
  const before = p.hp;
  p.hp = Math.min(p.hpMax, p.hp + v);
  if (!quiet && p.hp - before >= 1) number(p.x, 2.4, p.z, '+' + Math.round(p.hp - before), 'heal');
}

function hurtHero(src, amount, o) {
  const p = G.player;
  if (p.dead || G.mode !== 'play') return 0;
  if (p.iframes > 0) { if (n7on() && N7mods(G.hero, {}).dodgeBack && N7dodged(n7rt(p))) p.dodgeCd = 0; return 0; }
  const s = G.stats;
  // Act V: the Cold the blow carries (a wash-out, a plunge, a Skua's bite, a wail...: cold.js)
  if (o.cold) coldAdd(o.cold);
  // Act XII: the drowsiness a blow carries (a blanket of snow, a breath: o.nap; a Drowsemoth's touch: its def.nap)
  if (!o.dot || o.nap) napHit12(o.nap ?? src?.def?.nap ?? 0);
  // the Skerry's Shell: the sea takes no life from her (a plunge, a wash-out)
  // the Mountain's Heart: snow and water take no life from her (a slide, a wash-out; she is still moved)
  if ((o.slide || o.wash) && s.legs.has('mountainHeart')) { number(p.x, 2.3, p.z, tx('leg.mountainHeart', 'Η Καρδιά του Βουνού', 'The Mountain\'s Heart'), 'text', '#cfe8ff'); if (o.push) { const l = Math.hypot(o.kx || 0, o.kz || 0) || 1; p.kx += ((o.kx || 0) / l) * o.push; p.kz += ((o.kz || 0) / l) * o.push; } return 0; }
  if ((o.plunge || o.wash) && s.legs.has('skerryShell')) { number(p.x, 2.3, p.z, tx('leg.skerryShell', 'Καβούκι του Σκόπελου', 'Skerry\'s Shell'), 'text', '#9ad8ff'); return 0; }
  // Act VII's heavy blows (docs/act7-contract.md, the boss law): o.share, a blow sized as that share (%) of her max life
  // before block and armour, whatever the monster's own numbers; o.cap, the most it may take after them (%). Not pure:
  // toughness still pays. (the tally: heavy blows landed by move, for the balance bot)
  if (o.share > 0) amount = p.hpMax * o.share / 100;
  // o.pure: a share of her life whatever she wears (the Forge's Breath)
  if (o.dot !== true && !o.pure && s.block > 0 && Math.random() * 100 < s.block) { amount *= 0.45; number(p.x, 2.3, p.z, t('hud.block'), 'text', '#c8d0e0'); Audio.sfx('block'); }
  const L = src?.level || p.level || G.hero.level;
  const red = s.armor / (s.armor + 45 * L + 60);
  if (!o.pure) amount *= 1 - red;
  if (n7on()) amount *= N7mods(G.hero, N7ctx(n7rt(p), G.time, { lastFoe: src?.team === 'foe' && lastFoe(p) })).hurt;
  if (p.buffs.cry > 0) amount *= 0.77;
  if (p.buffs.shrineShield > 0) amount *= 0.6;
  // a Challenge (skillsx.js): a third less, and what is turned aside goes back at the one who struck
  if (p.buffs.challenge > 0) { amount *= 0.65; if (src && src.team === 'foe' && src.status && !src.dead && !o.dot) damage(p, src, amount * 0.9 + s.thorns, { noFx: true, quiet: true, noLoh: true, noRes: true, crit: false, mask0: true }); }
  if (s.legs.has('stoneborn') && p.hp < p.hpMax * 0.5) amount *= 0.8;
  // Blacksoles: fire on the ground (a blow that carries a burn) a third less, nearly
  if (o.burn > 0 && s.legs.has('blacksoles')) amount *= 0.7;
  // the Water-keeper's Tally (Act X): a boss's blow takes 8% less
  if (src?.boss && s.legs.has('tallyStick')) amount *= 0.92;
  // Seen by the dead (a Lampless alarm, Ivar's lantern): +15%
  if (p.buffs.seen > 0) amount *= 1.15;
  // Act XI: Measured, her shadow held by a reed (world11 MEASURE11): +15%; the Stoicheio's Scale, 2 s after a dodge
  // (skills.js sets buffs.scale11): 15% less
  if (p.buffs.measured > 0) amount *= MEASURE11.take;
  if (p.buffs.scale11 > 0) amount *= 0.85;
  // Winter's Cloak (Act XII): 35% less for 3 s from the blow that would take her under 30%, once each 30 s
  if (s.legs.has('winterCloak') && !o.dot) { if (!(p.buffs.cloak12 > 0) && !((p.cloakT12 || 0) > G.time) && p.hp - amount < p.hpMax * 0.3) { p.cloakT12 = G.time + 30; p.buffs.cloak12 = 3; ring(p.x, p.z, 2.4, 0xdcecff, 0.6); Audio.sfx('snowLoad12', { vol: 0.5 }); } if (p.buffs.cloak12 > 0) amount *= 0.65; }
  // Act VI: no boss blow takes more than 11% of her life at once (the act's rule, no blow over 12% of max life: the
  // Shade's borrowed 1.5-1.6x blows took 14-15% of a Mage's on her rolled gear)
  if (src?.boss && G.zone?.act6 && !o.dot) amount = Math.min(amount, p.hpMax * 0.11);
  if (o.cap > 0) amount = Math.min(amount, p.hpMax * o.cap / 100);
  amount = Math.max(1, Math.round(amount));
  if (o.share > 0 && o.move) { const T = (G.tally7 ||= {}); T[o.move] = (T[o.move] || 0) + 1; }
  if (p.shield > 0) { const a = Math.min(p.shield, amount); p.shield -= a; amount -= a; if (amount <= 0) { sparks(p.x, 1.2, p.z, 6, 0xffd080, 3); return 0; } }
  p.hp -= amount;
  p.flash = 0.6;
  number(p.x, 2.2, p.z, amount, 'hurt');
  emit('hurt', amount / p.hpMax);
  if (!o.dot) {
    // blows that reached her life, counted (a touch that takes a moment is broken by a blow, not by a burn or a chip: world.js)
    if (amount >= p.hpMax * 0.04) p.blows = (p.blows || 0) + 1;
    if (amount > p.hpMax * 0.08) { shake(0.25); vibrate(40); Audio.sfx('playerHurt', { vol: 0.8 }); }
    if (src && s.thorns && !src.dead && src.team === 'foe') damage(p, src, s.thorns, { noFx: true, quiet: true, noLoh: true, noRes: true, mask0: true });
    if (src?.affixes?.includes('vampiric')) { src.hp = Math.min(src.hpMax, src.hp + amount * 2); }
    if (o.slow) { p.status.slow = Math.max(p.status.slow, o.slow.t); p.status.slowK = Math.max(p.status.slowK, o.slow.k); }
    if (o.freeze) p.status.freeze = Math.max(p.status.freeze, o.freeze * 0.5);
    if (o.poison) { p.status.poison = 3; p.status.poisonDps = Math.max(p.status.poisonDps, o.poison / 3); }
    if (o.burn) { p.status.burn = 3; p.status.burnDps = Math.max(p.status.burnDps, o.burn * (s.legs.has('blacksoles') ? 0.7 : 1) / 3); }
    // Act III: amber roots (capped), blows that throw the hero back, shrieks that break a channel
    if (o.root) rootHero(o.root);
    if (o.push && src) { const dx = o.kx ?? p.x - src.x, dz = o.kz ?? p.z - src.z, l = Math.hypot(dx, dz) || 1; p.kx += (dx / l) * o.push; p.kz += (dz / l) * o.push; }
    if (o.interrupt && p.act && (p.act.name === 'whirl' || p.act.name === 'beam' || p.act.name === 'portal')) { p.act = null; p.avatar.anim.stop?.(0.15); }
    if (o.seen) seeHero(o.seen);
    // Act X: a blow that takes the Voice (a Wind-maid's Song, the Lady's Song and Whirl): world10 mute10
    if (o.mute > 0) emit('muteHit', o.mute);
  }
  if (p.hp <= 0) { p.hp = 0; emit('heroDeath'); }
  return amount;
}

// Rooted: the hero's one Act III status. Only amber roots (sap amber-lock, the Song of Sorrow); at most 1.2 s,
// it cannot be refreshed while it holds, and when it ends the hero is immune for 1.8 s. A dodge always breaks it.
// Act V's Frostbite roots her the same way under ice (o.tint: her colour while it holds, cold.js)
export function rootHero(t, o = {}) {
  const p = G.player; if (!p || p.dead) return false;
  const s = p.status;
  if (s.rootImm > 0 || s.root > 0) return false;
  s.root = Math.min(1.2, t);
  s.stick = 0; s.rootTint = o.tint ?? null;
  const ice = s.rootTint != null, c0 = ice ? 0xc8ecff : 0xe0a030;
  for (let i = 0; i < 18; i++) { const a = Math.random() * 6.28, r = rand.range(0.2, 0.55); P({ add: false, x: p.x + Math.sin(a) * r, y: rand.range(0, 0.9), z: p.z + Math.cos(a) * r, vy: 0.2, life: 1.1, size: 0.22, size1: 0.18, color: c0, alpha: 0.9, alpha1: 0 }); }
  glowBurst(p.x, 0.5, p.z, ice ? 0x9ad8ff : 0xffc050, 12, 1.5, 0.25, 0.5);
  Audio.sfx(ice ? 'frost' : 'sapRoot', { vol: 0.9 });
  emit('rooted', s.root, ice ? 'ice' : 'amber');
  return true;
}
export function freeHero(crack = true) {
  const p = G.player; if (!p) return;
  const s = p.status, was = s.root > 0;
  s.stick = 0;
  if (!was) return;
  s.root = 0; s.rootImm = 1.8;
  if (crack) rootCrack(p, s);
}
// the amber (or the ice) cracking off her
function rootCrack(p, s) {
  const ice = s.rootTint != null;
  sparks(p.x, 0.5, p.z, 12, ice ? 0xe0f4ff : 0xffd080, 4, { color1: ice ? 0x6a9ac0 : 0xa05010 });
  Audio.sfx(ice ? 'iceCrack1' : 'sapCrack', { vol: 0.8 });
}

// ---------- Act IV: the dead in the dark, the shield line, the Seen and the Clinging; Act V: the vulnerability rule ----------
// what a blow is worth against a rule (1 = full): a Lampless struck unaware from outside its cone takes double; a guarding
// Ash-Fallen takes 25% from the front (a Reefback its guard's share, 20%) unless the blow is an area one (the hero's says
// "Blocked"), and a breaking blow (a stun, a freeze, a hard knock, o.breakGuard) drops its shield for 3 s; the Shrouded
// take 30% outside light (in the ember zones), and a blow in light (reaching the body) reveals them; and every target's one
// vulnerability (vuln) multiplies the rest
function actHit(src, a, o, fromHero) {
  let k = 1;
  const def = a.def, pl = G.player;
  if (fromHero && def.ai === 'watch' && !a.aggro && !a.sneaked && pl) {
    a.sneaked = true;
    const d = Math.hypot(pl.x - a.x, pl.z - a.z), inCone = d < 8.5 && Math.abs(angleDiff(a.rot, Math.atan2(pl.x - a.x, pl.z - a.z))) < 0.75;
    if (!inCone) { k *= 2; number(a.x, 2.6, a.z, tx('hud.sneak', 'Απροειδοποίητα!', 'Unaware!'), 'text', '#d8e8ff'); }
  }
  const gd = def.guard;
  if (gd && !o.dot && !a.dormant && !(a.guardDown > 0)) {
    if (o.breakGuard || o.stun > 0 || o.freeze > 0 || (o.knock || 0) >= 8) breakGuard(a);
    else if (!o.area) {
      // the blow comes from against its push, or from where its source stands
      const bx = o.kx != null ? -o.kx : src ? src.x - a.x : 0, bz = o.kz != null ? -o.kz : src ? src.z - a.z : 0;
      if ((bx || bz) && Math.abs(angleDiff(a.rot, Math.atan2(bx, bz))) < gd.arc) {
        k *= gd.k;
        const fx = a.x + Math.sin(a.rot) * 0.5, fz = a.z + Math.cos(a.rot) * 0.5;
        sparks(fx, 1.2, fz, 8, 0xffe0b0, 4, { color1: 0x8a7a60 });
        if (!o.quiet) Audio.sfx('shieldBlock', { x: a.x, z: a.z, vol: 0.8 });
        if (a.state !== 'attack' && a.state !== 'wind') a.avatar?.play('blockHit', 1.3);
        a.blocks = (a.blocks || 0) + 1;
        if (fromHero && !(a.blockTxt > 0)) { a.blockTxt = 0.8; number(a.x, 2.6, a.z, t('hud.block'), 'text', '#c8d0e0'); }
      }
    }
  }
  // (below the ice every unlit foe is Shrouded outside light, and wherever it stands while her coal is Out; a blow in light
  // there also leaves it Revealed for 3 s; a wearer of the Shade's Ring takes half, not the act's Shroud)
  const under = lightKind() === 'under';
  if ((def.shroud || a.shrouded || (under && def.unlit)) && !(a.unshroud > 0) && shroudOn()) {
    // (the Shade, def.form: full in a hero's ring, no more; its Lit in lamp light is its own, ai.js shadePre)
    if (!(under && def.unlit && FIRE.state === 'out') && lightAt(a.x, a.z, { pad: a.radius * 0.5 })) { a.revealed = 3; if (under && fromHero && !def.form) addVuln(a, 'revealed', 3, { quiet: true }); }
    else if (!(a.revealed > 0)) {
      k *= under && fromHero && G.stats?.legs?.has('shadeRing') ? 0.5 : shroudK();
      if (!o.dot && !(a.shroudTxt > 0)) { a.shroudTxt = 0.8; number(a.x, 2.7 * (a.scale || 1), a.z, tx('hud.shrouded', 'Σκιασμένος', 'Shrouded'), 'text', '#9aa8c0'); }
    }
  }
  return k * vuln(a);
}

// The vulnerability rule: a target has one multiplier, the largest of its active statuses, never two multiplied together.
// a.vulns maps a status to its seconds left (addVuln); a daze's dmgTaken above 1 counts as one. A boss is capped at 1.6
// outside its one scripted window (a.vulnWindow: the Tower's Overturned). Resistance (a.resist) and ward multiply apart.
// Revealed (a beam, Einar's Lantern) and Exposed (up after a breach) are HAZ5.reveal (1.25, 1.35 on Wanderer)
export const VULN = {
  revealed: { k: 0, key: 'hud.inLight', rim: 0xf0f4ff },
  exposed: { k: 0, key: 'hud.exposed', rim: 0xd8f0ff },
  dazed: { k: 1.5, key: null, rim: null },
  beached: { k: 1.5, key: 'hud.beached', rim: 0xffd890 },
  stranded: { k: 1.5, key: 'hud.stranded', rim: 0xffd890 },
  seared: { k: 1.5, key: 'hud.seared', rim: 0xffb070 },
  blinded: { k: 1.6, key: 'hud.blinded', rim: 0xffffff },
  floundering: { k: 2, key: 'hud.floundering', rim: 0xffa060 },
  overturned: { k: 2, key: 'hud.overturned', rim: 0xffa060 },
  // Act VI: Lit (the act's reveal, k from its row) and Stunned (an icicle's)
  lit: { k: 0, key: 'hud.lit', rim: 0xffe0b0 },
  stunned: { k: 1.5, key: 'hud.stunned', rim: 0xe0f0ff }
};
const VULN_TX = { lit: ['Φωτισμένο!', 'Lit!'], stunned: ['Ζαλισμένο!', 'Stunned!'], revealed: ['Στο φως!', 'In the light!'], exposed: ['Εκτεθειμένο!', 'Exposed!'], beached: ['Στην ξέρα!', 'Beached!'], stranded: ['Εγκλωβισμένο!', 'Stranded!'], seared: ['Πυρωμένο!', 'Seared!'], blinded: ['Τυφλωμένο!', 'Blinded!'], floundering: ['Βουλιάζει!', 'Floundering!'], overturned: ['Αναποδογύρισε!', 'Overturned!'] };
const vulnK = (kind) => VULN[kind]?.k || ((HAZ_ACT[zoneAct(G.zone)] || HAZ5)[G.hero?.diff ?? 1] || HAZ5[1]).reveal;
export function vuln(a) {
  let v = a.dmgTaken > 1 ? a.dmgTaken : 1;
  if (a.vulns) for (const kind in a.vulns) v = Math.max(v, vulnK(kind));
  return a.boss && !a.vulnWindow ? Math.min(v, 1.6) : v;
}
// the status a target is most open to now, for the HUD's boss bar: { kind, k, t } or null
export function vulnOf(a) {
  let best = null;
  if (a?.vulns) for (const kind in a.vulns) { const k = vulnK(kind); if (!best || k > best.k) best = { kind, k: a.boss && !a.vulnWindow ? Math.min(k, 1.6) : k, t: a.vulns[kind] }; }
  return best;
}
// (a status's rim: a dark body takes a fainter one, look.vulnRim, or a pale rim washes it to a flat grey shape)
const vulnRim = (a) => a.def?.look?.vulnRim ?? 1.1;
// a status for t seconds (never shortened by a shorter one): its hit text the first time, and a rim while it lasts.
// Floundering is not a boss's (the Tower is Overturned instead)
export function addVuln(a, kind, t, o = {}) {
  if (!a || a.dead || !VULN[kind] || (kind === 'floundering' && a.boss)) return false;
  const vs = (a.vulns ||= {}), fresh = !(vs[kind] > 0), top = vuln(a);
  vs[kind] = Math.max(vs[kind] || 0, t);
  const V = VULN[kind];
  if (fresh && vulnK(kind) >= top && V.rim != null) a.avatar?.setRim(V.rim, vulnRim(a));
  if (fresh && V.key && !o.quiet && !(a.vulnTxt > 0)) {
    a.vulnTxt = 0.8;
    const T = VULN_TX[kind] || [kind, kind];
    number(a.x, (a.boss ? 3.4 : a.def.big ? 3.0 : 2.6) * (a.scale || 1), a.z, tx(V.key, T[0], T[1]), 'text', '#' + V.rim.toString(16).padStart(6, '0'));
  }
  return fresh;
}
export function clearVuln(a, kind) { if (a?.vulns?.[kind] != null) { delete a.vulns[kind]; if (!Object.keys(a.vulns).length) restoreRim(a); } }
function tickVulns(a, dt) {
  if (a.vulnTxt > 0) a.vulnTxt -= dt;
  let gone = false;
  for (const kind in a.vulns) if ((a.vulns[kind] -= dt) <= 0) { delete a.vulns[kind]; gone = true; }
  if (gone && !a.dead) { const v = vulnOf(a); if (v && VULN[v.kind].rim != null) a.avatar?.setRim(VULN[v.kind].rim, vulnRim(a)); else restoreRim(a); }
}
export function breakGuard(a, t = 3) {
  if (!a.def.guard) return;
  const was = a.guardDown > 0;
  a.guardDown = t;
  if (was) return;
  a.avatar?.play('Idle_Shield_Break', 1.2); a.avatar?.setRim(0xff3020, 1.2);
  sparks(a.x, 1.2, a.z, 14, 0xffc080, 6, { color1: 0xa04010 });
  Audio.sfx('shieldBlock', { x: a.x, z: a.z, pitch: 0.7 });
  a.guardBreaks = (a.guardBreaks || 0) + 1;
}
// a Hull-louse: half its life gone, or an area blow, and it curls into a ball for 3 s (immobile, it takes a quarter); a
// blow with knock 6 or more sends the ball rolling (a.bowl, ai.js louse: the hero's dodge-roll through it does too). (The
// Warden's third swing counts as an area blow against shields, not here: else every third swing curled a louse and bowled
// it away whole, and a swarm outlasted her)
function curlHit(a, o, ux, uz, fromHero) {
  if (a.under || a.bowling || o.dot) return;
  if (!(a.curled > 0) && ((o.area && !o.swing) || (!a.halfCurl && a.hp <= a.hpMax * 0.5))) curl(a);
  if (a.curled > 0 && fromHero && (o.knock || 0) >= 6) a.bowl = { ux, uz };
}
export function curl(a, t = 3) {
  if (a.halfCurl == null && a.hp <= a.hpMax * 0.5) a.halfCurl = true;
  a.curled = t; a.dmgTaken = 0.25; a.state = 'curl'; a.kx = a.kz = 0; a.dash = null;
  if (a.tele) { a.tele.alive = false; a.tele = null; }
  a.avatar?.play('curl', 1.4);
  Audio.sfx('louseCurl', { x: a.x, z: a.z, vol: 0.7 });
  // (the first time, how to use it: hud.js hint.louse)
  emit('louseCurl', a);
}
// Seen: the dead know where she is (+15% damage taken), from a Lampless alarm or Ivar's lantern; an eye on the HUD (buffs.seen)
export function seeHero(t = 6) {
  const p = G.player; if (!p || p.dead) return;
  const fresh = !(p.buffs.seen > 0);
  p.buffs.seen = Math.max(p.buffs.seen || 0, t);
  if (fresh) { glowBurst(p.x, 2.4, p.z, 0xc8d8ff, 14, 1.5, 0.2, 0.6); emit('seen', t); }
}
// Clinging: Ember Ticks on the hero's back (two at most): -25% move and a burn tick a second each; a dodge throws them
// all off, stunned 1.5 s; one left on for 3 s bursts into a 2.5 m fire that burns its own kind too
export function clingHero(a) {
  const p = G.player; if (!p || p.dead || p.iframes > 0 || a.dead) return false;
  p.cling ||= [];
  if (p.cling.length >= 2 || p.cling.includes(a)) return false;
  p.cling.push(a); a.cling = true; a.clingT = 0; a.clingTick = 1; a.state = 'cling';
  a.avatar?.play('cling', 1, { loop: true });
  Audio.sfx('tickLatch', { x: p.x, z: p.z });
  sparks(p.x, 1.2, p.z, 10, 0xffa040, 3);
  if (!G.hero.flags.tickHint) { G.hero.flags.tickHint = true; emit('toast', tx('hud.shakeOff', 'Κύλησε για να το τινάξεις', 'Roll to shake it off')); }
  emit('cling', p.cling.length);
  return true;
}
export function shakeOff() {
  const p = G.player; if (!p?.cling?.length) return 0;
  const n = p.cling.length;
  for (const a of p.cling) {
    a.cling = false; a.y = 0; a.state = 'chase'; a.cd = 1.5;
    const ang = p.rot + Math.PI + rand.range(-0.7, 0.7), f = G.zone.map.nearestFloor(p.x + Math.sin(ang) * 1.6, p.z + Math.cos(ang) * 1.6, 3);
    a.x = f.x; a.z = f.z; a.status.stun = Math.max(a.status.stun, 1.5);
    a.avatar?.anim.stop?.(0.1); a.avatar?.play('hit', 1);
    sparks(a.x, 0.5, a.z, 8, 0xffa040, 3);
  }
  p.cling.length = 0;
  emit('cling', 0);
  return n;
}
// a zone change, a death (and the respawn after it): the ticks on her back let go where they were, and the tongs' drag ends
function releaseHero() {
  const p = G.player; if (!p) return;
  p.pull = null;
  if (!p.cling?.length) return;
  for (const a of p.cling) { a.cling = false; a.y = 0; a.state = 'chase'; a.avatar?.anim.stop?.(0.1); }
  p.cling.length = 0;
  emit('cling', 0);
}
on('zoneEnter', releaseHero);
on('heroDeath', releaseHero);
export function tickCling(dt) {
  const p = G.player, c = p?.cling; if (!c?.length) return;
  for (let i = c.length - 1; i >= 0; i--) {
    // (a burn tick that kills her lets them all go at once: releaseHero)
    const a = c[i]; if (!a) continue;
    if (a.dead || a.removed || !a.cling || p.dead) { a.cling = false; c.splice(i, 1); emit('cling', c.length); continue; }
    a.clingT += dt; a.clingTick -= dt;
    if (a.clingTick <= 0) { a.clingTick += 1; hurtHero(a, a.dmg * 0.45, { dot: true }); sparks(a.x, a.y || 1.2, a.z, 4, 0xff8030, 2); if (!a.cling) continue; }
    if (a.clingT >= 3) { c.splice(i, 1); emit('cling', c.length); tickBurst(a); }
  }
}
function tickBurst(a) {
  a.cling = false;
  const p = G.player, x = p.x, z = p.z;
  a.x = x; a.z = z; a.y = 0;
  explosion(x, z, 2.5, 0xff7a20, { smoke: 0x2a2220, shake: 0.3 });
  Audio.sfx('lavaBurst', { x, z, vol: 0.8 });
  hurtHero(a, a.dmg * 1.6, { burn: a.dmg * 0.6 });
  for (const f of foes(x, z, 2.5)) if (f !== a) damage(a, f, a.dmg * 1.6, { burn: a.dmg * 0.4, quiet: true });
  area('fire', x, z, 2.5, 2, { team: 'foe', src: a, dmg: a.dmg * 0.25, tick: 0.5 });
  kill(a, null, { burst: true });
}

// ---------- remains: where a foe fell near an Ashsmith, a mound of slag he can reforge it from (12 s) ----------
export const REMAINS = [];
let slagGeo = null, slagMat = null;
function addRemains(a) {
  if (a.boss || a.reforged || a.team !== 'foe' || a.def.anchored || a.pet || a.minion || a.kind === 'ashsmith' || a.kind === 'keeperStatue' || a.def.ai === 'diver') return;
  if (!G.actors.some((s) => s.kind === 'ashsmith' && !s.dead && Math.hypot(s.x - a.x, s.z - a.z) < 10)) return;
  const m = new THREE.Mesh(slagGeo ||= staticGeo(slagParts()), slagMat ||= makeCharMat({ rim: 0xff5a10, rimI: 0.3 }));
  m.position.set(a.x, 0, a.z); m.rotation.y = Math.random() * 6.28; m.scale.setScalar(0.01);
  RR.scene.add(m);
  REMAINS.push({ x: a.x, z: a.z, kind: a.kind, level: a.level, elite: a.elite, affixes: a.affixes, t: 0, dur: 12, zone: G.zone, mesh: m, claimed: null });
}
// the remains near (x, z) no Ashsmith has claimed yet (a living claimant keeps them)
export function remainsNear(x, z, r, by) {
  let best = null, bd = r * r;
  for (const q of REMAINS) { if (q.zone !== G.zone || (q.claimed && q.claimed !== by && !q.claimed.dead)) continue; const d2 = (q.x - x) ** 2 + (q.z - z) ** 2; if (d2 < bd) { bd = d2; best = q; } }
  return best;
}
export function takeRemains(q) { const i = REMAINS.indexOf(q); if (i >= 0) dropRemains(i); }
function dropRemains(i) { const q = REMAINS[i]; RR.scene.remove(q.mesh); REMAINS.splice(i, 1); }
export function updateRemains(dt) {
  for (let i = REMAINS.length - 1; i >= 0; i--) {
    const q = REMAINS[i]; q.t += dt;
    if (q.zone !== G.zone || q.t > q.dur) { dropRemains(i); continue; }
    q.mesh.scale.setScalar(Math.min(1, q.t * 2) * Math.min(1, (q.dur - q.t) / 1.5));
    if (Math.random() < dt * 3) P({ x: q.x + rand.range(-0.3, 0.3), y: 0.3, z: q.z + rand.range(-0.3, 0.3), vy: rand.range(0.4, 1), life: 0.6, size: 0.1, size1: 0.02, color: 0xffa040, color1: 0xff3000 });
  }
}
export function clearRemains() { while (REMAINS.length) dropRemains(REMAINS.length - 1); }

// ---------- status effects, once per frame per actor ----------
export function tickStatus(a, dt) {
  const s = a.status;
  if (s.root > 0) { s.root -= dt; if (s.root <= 0) { s.root = 0; s.rootImm = 1.8; if (a.hero) rootCrack(a, s); } }
  if (s.rootImm > 0) s.rootImm -= dt;
  if (s.stun > 0) s.stun -= dt;
  if (s.freeze > 0) s.freeze -= dt;
  if (s.fear > 0) s.fear -= dt;
  if (s.slow > 0) { s.slow -= dt; if (s.slow <= 0) s.slowK = 0; }
  if (a.vulns) tickVulns(a, dt);
  s.dotT = (s.dotT || 0) + dt;
  if (s.dotT >= 0.5) {
    s.dotT -= 0.5;
    // a burn (a poison) runs out with its rate: only burns that overlap keep the higher one
    if (s.burn > 0) { const d = s.burnDps * 0.5; s.burn -= 0.5; if (s.burn <= 0) s.burnDps = 0; if (a.hero) hurtHero(null, d, { dot: true }); else damage(G.player, a, d, { dot: true, noFx: true }); if (!a.dead) sparks(a.x, 1, a.z, 3, 0xff8030, 2); }
    if (s.poison > 0) { const d = s.poisonDps * 0.5; s.poison -= 0.5; if (s.poison <= 0) s.poisonDps = 0; if (a.hero) hurtHero(null, d, { dot: true }); else damage(G.player, a, d, { dot: true, noFx: true }); }
  }
}
export function moveMul(a) {
  const s = a.status;
  if (s.freeze > 0 || s.stun > 0 || s.root > 0) return 0;
  let m = 1;
  if (s.slow > 0) m *= 1 - s.slowK;
  // amber sap: the hero wades at 55%, flesh at 65% (wood and floaters never get onSap, see ai.js)
  if (a.onSap) m *= a.hero ? 0.55 : 0.65;
  // Act V: wading (the tide, brine, slush; tide.js wadeAt): the hero at 70%, monsters at 75%, swimmers as on land
  if (a.inWater && !a.def?.swim) m *= a.hero ? 0.7 : 0.75;
  // ... and the sea's own stronger in it: the Sunken in the shallows (slower on the flats the tide has left), the Reefbacks
  if (a.waterK) m *= a.waterK;
  // the Cold: Chilled -8%, Freezing -15% (cold.js)
  if (a.hero) m *= coldMul();
  if (a.hero && a.buffs?.shrineSpeed > 0) m *= 1.4;
  if (a.hero && a.buffs?.evergreen > 0) m *= 1.3;
  if (a.hero && a.buffs?.memory > 0) m *= 1 + BUFFS.memory.move;
  if (a.hero && a.cling?.length) m *= 0.75;
  return m;
}

// ---------- death ----------
export function kill(a, src, o = {}) {
  if (a.dead) return;
  // Act VI: a Gate-Fallen that falls in the dark lies in its bones and rises 4 s later at half life, once; in true light
  // (her ring while it burns, a lamp, a fire) or under a shard it stays down (lightRest)
  if (a.def?.lightRest && !a.restUsed && !o.drown && !a.echo && a.team === 'foe' && !restsHere(a)) {
    a.restUsed = true; a.down = 4; a.hp = 1; a.invuln = 4.5; a.state = 'chase'; a.dash = null; a.vulns = null;
    if (a.tele) { a.tele.alive = false; a.tele = null; }
    a.avatar?.anim?.stop?.(0.1); a.avatar?.play('dieBones', 1);
    Audio.sfx('skeletonRattle', { x: a.x, z: a.z, vol: 0.7 });
    return;
  }
  a.dead = true; a.deadT = 0; a.hp = 0;
  const def = a.def;
  // a whale-oil cask spills its burning oil (sap.js)
  if (a.prop) { if (a.propType === 'oilCask') oilBurst(a); emit('propBroken', a); return; }
  if (a.pet) { a.avatar?.play(a.kind === 'spiritWolf' ? 'die' : 'die'); return; }
  // whatever trick it was in the middle of ends with it
  a.hidden = false; a.dash = null; a.dazed = 0; a.dmgTaken = null; a.vulns = null;
  // gone under the water (the ice broke, the tide took it): no corpse to dissolve, it sinks (ai.js dying)
  if (o.drown) { a.drowned = true; splash(a.x, a.z, 1.1 + a.radius * 0.6); }
  const av = a.avatar;
  if (av) {
    av.anim.stop?.(0.1);
    if (def.dieClip) av.play(def.dieClip, 1);
    else if (av.kind === 'warg' || av.kind === 'spider') av.play('die');
    else av.play(a.kind.startsWith('skeleton') ? 'dieBones' : Math.random() < 0.5 ? 'die' : 'dieFwd', 1);
  }
  Audio.sfx(def.dieSfx || DIE_SFX[def.sfx] || FLESH_DIE[def.flesh] || 'hitFlesh', { x: a.x, z: a.z });
  actDeath(a, def);
  act4Death(a, def);
  if (o.drown) { /* under the water: nothing left on top */ }
  // a Skua: a burst of feathers drifting down, dark brown and its white wing-flash
  // Act X: a Good Lady turns to wind: pale dust, no mark on the ground (ai.js dying takes her body up and away)
  // (Act XI: a Water-shade flows away as a shadow the same way, in its own dark colour: def.windColor)
  else if (def.wind) { const wc = def.windColor; puff(a.x, 1.0 * (a.scale || 1), a.z, 12, wc ?? 0xf4ecd4, 1.6, 1.6, 1.0); glowBurst(a.x, 1.3, a.z, wc != null ? 0x7a98b8 : 0xfff4d0, wc != null ? 6 : 12, 2, 0.25, 0.5); }
  // (Act XII: a thing of snow falls as snow, a great soft burst of it; a Bell-man leaves only a breath of flour and hair)
  else if (def.snow) { const k = a.scale || 1; for (let i = 0; i < 26; i++) P({ add: false, x: a.x + rand.range(-0.6, 0.6) * k, y: rand.range(0.2, 1.7) * k, z: a.z + rand.range(-0.6, 0.6) * k, vx: rand.range(-2.4, 2.4), vy: rand.range(0.4, 3), vz: rand.range(-2.4, 2.4), life: rand.range(0.7, 1.4), size: rand.range(0.12, 0.34), size1: 0.5, color: i % 3 ? 0xf6f9ff : 0xd2e0f4, alpha: 0.9, alpha1: 0, grav: 3.2, drag: 1.2 }); puff(a.x, 0.5 * k, a.z, 8, 0xeaf2fc, 1.4, 1.5, 0.9); }
  else if (def.mummer) { puff(a.x, 1.5, a.z, 6, 0xd8ccb4, 0.6, 0.8, 0.6); Audio.sfx('mummerHome12', { x: a.x, z: a.z, vol: 0.7 }); }
  else if (def.feathers) for (let i = 0; i < 16; i++) P({ add: false, x: a.x + rand.range(-0.3, 0.3), y: Math.max(0.6, a.y || 0) + rand.range(-0.2, 0.3), z: a.z + rand.range(-0.3, 0.3), vx: rand.range(-1.6, 1.6), vy: rand.range(0.2, 1.6), vz: rand.range(-1.6, 1.6), life: rand.range(1.2, 2.2), size: rand.range(0.07, 0.12), size1: 0.06, color: i % 4 ? 0x4a3a2c : 0xe8e4dc, alpha: 1, alpha1: 0.6, grav: 1.2, drag: 2.2 });
  else if (def.flesh === 'flesh' || def.flesh === 'ash' || def.flesh === 'magma') decal(a.x, a.z, 'blood', 1.2 + a.radius);
  // Act V: the Sunken fall back into the water they came from (wet kelp and spray, no blood); the Skotos's own go to black mist
  else if (def.flesh === 'drowned') { splash(a.x, a.z, 0.8); for (let i = 0; i < 10; i++) P({ add: false, x: a.x + rand.range(-0.3, 0.3), y: rand.range(0.4, 1.4), z: a.z + rand.range(-0.3, 0.3), vx: rand.range(-1.5, 1.5), vy: rand.range(0.5, 2.5), vz: rand.range(-1.5, 1.5), life: 1, size: rand.range(0.08, 0.16), size1: 0.06, color: i % 2 ? 0x3a4a2a : 0x5a6a3a, alpha: 1, grav: 12 }); }
  else if (def.flesh === 'skotos') { for (let i = 0; i < 14; i++) P({ add: false, x: a.x + rand.range(-0.6, 0.6) * (a.scale || 1), y: rand.range(0.4, 2.2) * (a.scale || 1), z: a.z + rand.range(-0.6, 0.6) * (a.scale || 1), vy: rand.range(0.4, 1.2), life: rand.range(1.2, 2), size: 0.8, size1: 2.2, color: 0x0a0a12, alpha: 0.55, alpha1: 0 }); }
  else if (def.flesh === 'wood') { puff(a.x, 0.6, a.z, 6, 0x4a3a28, 1, 1.2, 1.2); glowBurst(a.x, 1, a.z, 0xffb040, 10, 2, 0.2, 0.6); }
  else if (def.flesh === 'stone') puff(a.x, 0.8, a.z, 10, 0x8a8680, 1.4, 1.6, 1.6);
  else if (def.flesh === 'chitin') decal(a.x, a.z, 'goo', 1.2 + a.radius);
  else if (def.flesh === 'spirit') { decal(a.x, a.z, 'ecto', 1.4); glowBurst(a.x, 1.2, a.z, 0x7ae0ff, 24, 3, 0.3, 0.9); }
  if (o.overkill || (src?.hero && Math.random() < 0.15)) { puff(a.x, 0.8, a.z, 4, 0x2a1a14, 0.6, 0.6, 0.6); }
  if (a.team !== 'foe') return;
  // (a part of something else, the Ketos's lure stalk: nothing of its own to give)
  if (def.noLoot) { killed(a, def); return; }
  // Act VI: an unlit foe killed inside her ring gives back 0.2 m of it (0.4 with the Lure-bone); a Lampbearer's death
  // pours back all it drank and 1 m more, and lights her coal again if it was out
  if (fireOn() && G.player && !G.player.dead) {
    if (def.drinker) { if (FIRE.state === 'out') fireRelight(); fireFill((a.drank || 0) + (def.drinker.back ?? 1)); }
    else if (def.unlit && Math.hypot(a.x - G.player.x, a.z - G.player.z) <= ringOf(G.player)) fireFill(G.stats?.legs?.has('ketosLure') ? 0.4 : 0.2);
  }
  // (a co-op host is paid as its guests are: within 50 m of the kill, a boss anywhere in the zone; theirs go to them)
  if (NET.mode === 'host' && !a.boss && Math.hypot(G.player.x - a.x, G.player.z - a.z) > 50) { NET.h.reward(a, a.dropAt?.x ?? a.x, a.dropAt?.z ?? a.z); killed(a, def); return; }
  const hero = G.hero, D = DIFFS[hero.diff], s = G.stats;
  // co-op: each player's rewards grow with the party (data.js COOP); the guests' own are rolled and sent (net/coop.js)
  const CK = COOP_K();
  // experience
  const em = a.boss ? 1 : a.elite === 'rare' ? 5 : a.elite === 'champion' ? 3 : a.minion ? 1.5 : 1;
  gainXP(restKill(monsterXP(a.level) * def.xp * D.xp * em * CK.xp));
  hero.stats.kills++;
  if (a.elite) hero.stats.elites++;
  // massacre counter
  const c = G.combo; c.n = c.t > 0 ? c.n + 1 : 1; c.t = 1.4;
  // drops
  const L = a.level, dx = a.dropAt?.x ?? a.x, dz = a.dropAt?.z ?? a.z;
  const goldChance = a.boss ? 1 : a.elite ? 1 : 0.32;
  const piles = a.boss ? 6 : a.elite ? 2 : 1;
  for (let i = 0; i < piles; i++) if (Math.random() < goldChance) dropGold(dx, dz, Math.round((3 + L * 1.6) * rand.range(0.6, 1.4) * D.gold * (1 + (s.gold + (G.player.buffs.shrineFortune > 0 ? 100 : 0)) / 100) * (a.boss ? 3 : 1) * CK.gold));
  const mf = s.mf + (G.player.buffs.shrineFortune > 0 ? 100 : 0) + CK.mf;
  let items = 0;
  if (a.boss) items = 4 + Math.floor(D.loot) + CK.i;
  else if (a.elite === 'rare') items = rand.int(2, 3);
  else if (a.elite === 'champion') items = Math.random() < 0.7 ? 1 : 0;
  else if (Math.random() < 0.085 * D.loot * CK.loot) items = 1;
  if (NET.mode === 'host') NET.h.reward(a, dx, dz);
  for (let i = 0; i < items; i++) {
    // (a boss of many kinds, the Shade's forms, keys its first kill and its legendary by its def's legKey)
    const lk = def.legKey ?? a.kind, firstBoss = a.boss && i === 0 && !hero.flags['legFrom_' + lk];
    const it = makeItem(L, { elite: !!a.elite, boss: a.boss, mf, legMul: D.leg, rar: firstBoss ? 3 : (a.boss && i === 1 ? 2 : undefined), leg: firstBoss ? LEG_FROM[lk] : undefined });
    if (firstBoss) hero.flags['legFrom_' + lk] = true;
    later(i * 0.12, () => dropItem(dx, dz, it));
  }
  if (Math.random() < (a.elite || a.boss ? 1 : 0.07)) dropGlobe(dx + rand.range(-0.5, 0.5), dz + rand.range(-0.5, 0.5));
  // legendary powers that trigger on kills
  if (s.legs.has('beaconAmulet')) healHero(G.player.hpMax * 0.05, true);
  if (s.legs.has('winterOrb') && a.status.freeze > 0) {
    explosion(a.x, a.z, 2.6, 0x9ad8ff, { smoke: 0x8ab0d0, shake: 0.1 });
    for (const f of foes(a.x, a.z, 3)) damage(G.player, f, G.stats.wmax * G.stats.dmgMult * 1.5, { freeze: 1, quiet: true, mask0: true });
  }
  if (s.legs.has('barrowCrown') && !a.boss && Math.random() < 0.12) emit('raiseAlly', a);
  killed(a, def);
}
// Act VI: a foe kept lit by a hero's light for t s (Snare's hold, the Hawks' stoop, Challenge's taunt): not Shrouded, the
// act's Lit factor (VULN lit, HAZ6.reveal)
export function litFoe(f, t) { if (!f || f.dead || !f.def?.unlit) return; f.revealed = Math.max(f.revealed || 0, t); addVuln(f, 'lit', t, { quiet: true }); }
// a lightRest creature stays down where it falls: in true light (her coal not Out), or on a shard's cell (forge.js)
function restsHere(a) {
  if (a.underShard) return true;
  const ix = Math.floor(a.x), iz = Math.floor(a.z);
  if (SHARDS.some((d) => d.ix === ix && d.iz === iz)) return true;
  return !(fireOn() && FIRE.state === 'out') && lightAt(a.x, a.z, { pad: a.radius * 0.5 });
}
// what a monster's death does whoever is paid for it: its affixes' last blows, and the story hears of it
function killed(a, def) {
  // affixes
  if (def.deathFire) later(0.25, () => { explosion(a.x, a.z, 1.6, 0xff7a20, { smoke: 0x2a2220, shake: 0.05 }); area('fire', a.x, a.z, 1.3, 3.5, { team: 'foe', src: a, dmg: a.dmg * 0.3, tick: 0.5 }); });
  if (a.affixes.includes('molten')) later(0.6, () => { explosion(a.x, a.z, 3, 0xff6a20); const p = G.player; if (Math.hypot(p.x - a.x, p.z - a.z) < 3.2) damage(a, p, a.dmg * 2.2, { burn: a.dmg }); });
  emit('kill', a);
}

// Act III deaths: sap, amber dust, broken bonds, torn tendrils, the Lady's shard going dark
function actDeath(a, def) {
  if (def.deathSap) later(0.3, () => addSapPool(a.x, a.z, def.deathSap, 5));
  if (def.deathDust) {
    area('amberDust', a.x, a.z, 1.8, 3, { team: 'all' });
    glowBurst(a.x, Math.max(0.6, a.y || 0), a.z, 0xffd070, 26, 3, 0.18, 0.9);
  }
  if (a.bond) { const b = a.bond; a.bond = null; ring(b.x, b.z, 2.4, 0xffe8a0, 0.6); glowBurst(b.x, 1.4, b.z, 0xffe8a0, 20, 3, 0.25, 0.6); Audio.sfx('mournerKeen', { x: b.x, z: b.z, vol: 0.5 }); }
  // a Heartroot feeds the Lady: when it dies its tendril snaps and the wound is hers
  const B = a.bossNode;
  if (B && !B.dead) {
    const v = Math.round(B.hpMax * 0.09);
    B.hp = Math.max(1, B.hp - v); B.hpShow = 3; B.flash = 1;
    number(B.x, 3.4 * (B.scale || 1), B.z, v, 'crit');
    bolt(a.x, 1.2, a.z, B.x, 2.2, B.z, 0xffb040, 2);
    glowBurst(B.x, 2, B.z, 0xffb040, 30, 4, 0.3, 0.7);
    if (B.avatar?.anim) B.avatar.anim.hit = 0.6;
    Audio.sfx('thornWither', { x: B.x, z: B.z });
  }
  if (a.shardGlow) a.shardGlow.visible = false;
  if (a.shardLight) { removeLight(a.shardLight); a.shardLight = null; }
}

// Act IV deaths: an Ashwing's rib-coal burns on as a light, a Gorged Smoke-eater's fire bursts back into the nearest dark
// lamp, a clinging tick lets go, and near an Ashsmith the fallen leave remains to be reforged
function act4Death(a, def) {
  if (def.ai === 'diver') {
    a.airborne = false;
    addLightPool(a.x, a.z, 4, 10, 'coal', { color: 0xff8a30, intensity: 18 });
    later(0.4, () => { if (G.zone) { sparks(a.x, 0.6, a.z, 16, 0xffa040, 4); glowBurst(a.x, 0.5, a.z, 0xff7a20, 16, 2, 0.3, 0.6); } });
  }
  if (a.gorged > 0) {
    glowBurst(a.x, 1, a.z, 0xffa040, 30, 4, 0.3, 0.7); explosion(a.x, a.z, 1.4, 0xff8a30, { smoke: 0x2a2220, shake: 0.1 });
    relightNear(a.x, a.z, 8);
  }
  if (a.gorgeLight) { removeLight(a.gorgeLight); a.gorgeLight = null; }
  if (a.cling) { a.cling = false; const c = G.player?.cling, i = c ? c.indexOf(a) : -1; if (i >= 0) { c.splice(i, 1); emit('cling', c.length); } }
  addRemains(a);
}

// the party's reward factors (solo: none)
const SOLO = { i: 0, xp: 1, gold: 1, loot: 1, mf: 0 };
function COOP_K() { if (!NET.mode || NET.n < 2) return SOLO; const i = Math.min(4, NET.n) - 1; return { i, xp: COOP.xp[i], gold: COOP.gold[i], loot: COOP.loot[i], mf: COOP.mf[i] }; }
export function gainXP(v) {
  const h = G.hero;
  if (h.level >= MAX_LEVEL) return gainMastery(v);
  h.xp += v;
  while (h.level < MAX_LEVEL && h.xp >= xpToNext(h.level)) {
    h.xp -= xpToNext(h.level);
    h.level++; h.points++;
    refreshStats();
    levelFx();
    const newSkill = SKILLS[h.cls].find((sk) => sk.lvl === h.level);
    emit('levelUp', h.level, newSkill);
  }
  // what is left over at the last level is the first of the Mastery
  if (h.level >= MAX_LEVEL && h.xp > 0) { const x = h.xp; h.xp = 0; gainMastery(x); }
}
// after the last level: Mastery levels, each a point and a little longer than the last (data.js mxpToNext)
function gainMastery(v) {
  const h = G.hero;
  h.mlvl ||= 0; h.mxp = (h.mxp || 0) + v;
  while (h.mxp >= mxpToNext(h.mlvl)) {
    h.mxp -= mxpToNext(h.mlvl);
    h.mlvl++; h.points++;
    levelFx(true);
    emit('masteryUp', h.mlvl);
  }
}
function levelFx(mastery) {
  const p = G.player; p.hp = p.hpMax;
  // several at once (a great kill): one burst
  const now = G.hero.stats.time; if (now - (levelFx.t ?? -9) < 0.5) return; levelFx.t = now;
  const c = mastery ? 0xb0d8ff : 0xffe8a0, c1 = mastery ? 0x6a8aff : 0xffa040;
  for (let i = 0; i < 40; i++) sparks(p.x + rand.range(-0.4, 0.4), rand.range(0, 3), p.z + rand.range(-0.4, 0.4), 1, c, 1.2, { color1: c1 });
  ring(p.x, p.z, 3.5, mastery ? 0x9ac8ff : 0xffd070, 0.8);
  if (mastery) ring(p.x, p.z, 2.2, 0xffffff, 0.6);
  flash(p.x, 1.5, p.z, mastery ? 0xe0f0ff : 0xfff0c0, 6, 0.3);
  addLight({ x: p.x, y: 2, z: p.z, color: mastery ? 0xa0c8ff : 0xffd080, intensity: 50, range: 12, life: 1.2, fade: 1.2 });
  Audio.sting('levelup');
}
export { clamp };
