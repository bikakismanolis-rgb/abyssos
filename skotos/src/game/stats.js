// Hero stats from level, items and buffs.
import { CLASSES, SKILLS, SKILL_MAX_RANK, BOON, BOONS, BUFFS, UNBOUND, REMEMBERED, GIFTS } from './data.js';
import { G } from './state.js';
import { masteryStats } from './progression.js';

const fin = (v) => typeof v === 'number' && isFinite(v);

export function computeStats(hero, equip = hero.equip) {
  const C = CLASSES[hero.cls], L = hero.level;
  const s = { main: 8 + L * 3, vit: 7 + L * 2, life: 0, dmgPct: 0, crit: 5, critDmg: 50, atkSpd: 0, armor: 0, lifeOnHit: 0, regen: 0, move: 0, cdr: 0, resRegen: 0, area: 0, eliteDmg: 0, gold: 0, mf: 0, thorns: 0, block: 0, lifePct: 0, armorPct: 0, furyGain: 0, skill: {}, ringPct: 0, legs: new Set() };
  let wmin = 2, wmax = 4, wspd = 1.2;
  // (only what an item is made of counts: a key or a value no item can have is passed over, so no save breaks a hero)
  for (const slot in equip) {
    const it = equip[slot]; if (!it || typeof it !== 'object') continue;
    if (Array.isArray(it.dmg) && fin(it.dmg[0]) && fin(it.dmg[1])) { wmin = it.dmg[0]; wmax = it.dmg[1]; wspd = fin(it.spd) && it.spd > 0 ? it.spd : 1.2; }
    if (fin(it.armor)) s.armor += it.armor;
    if (fin(it.block)) s.block += it.block;
    if (typeof it.leg === 'string') s.legs.add(it.leg);
    for (const k in it.stats) {
      const v = it.stats[k];
      if (k === 'skill') { if (v && typeof v.id === 'string' && fin(v.v)) s.skill[v.id] = (s.skill[v.id] || 0) + v.v; }
      else if (fin(v) && Object.prototype.hasOwnProperty.call(s, k) && typeof s[k] === 'number') s[k] += v;
    }
  }
  if (s.legs.has('swiftboots')) s.move += 15;
  // Act VII's two: Kallisto's Claw, +8% attack speed; the Mountain's Heart, +10% armour
  if (s.legs.has('kallistoClaw')) s.atkSpd += 8;
  if (s.legs.has('mountainHeart')) s.armorPct += 10;
  if (s.legs.has('blacksoles')) s.move += 10;
  if (s.legs.has('vigilRing')) s.critDmg += 25;
  // Act X's two: the Lady's Kerchief, +10% move speed; the Water-keeper's Tally, +12% life
  if (s.legs.has('kerchief')) s.move += 10;
  if (s.legs.has('tallyStick')) s.lifePct += 12;
  // Act XI's two: the Master's Plumb-line, +10% armour; the Stoicheio's Scale, +12% life (their blows' rules: combat.js,
  // skills.js)
  if (s.legs.has('plumbLine')) s.armorPct += 10;
  if (s.legs.has('riverScale')) s.lifePct += 12;
  // Act XII's two: Argyris's Bells, +8% damage; Winter's Cloak, +12% life (their own rules: skills.js, combat.js)
  if (s.legs.has('bellBelt')) s.dmgPct += 8;
  if (s.legs.has('winterCloak')) s.lifePct += 12;
  // the beacons' blessings; the fire lit by hand is worth half again to a hero the crown never held (Unbound), the lights of
  // the sea a quarter again to one who lit the four Name-stones (Remembered)
  const F = hero.flags || {};
  for (const id of Array.isArray(hero.boons) ? hero.boons : []) { const b = typeof id === 'string' && Object.prototype.hasOwnProperty.call(BOON, id) && BOON[id]; if (!b) continue; const m = F.unbound && BOONS[4].includes(b) ? UNBOUND : F.remembered && BOONS[5].includes(b) ? REMEMBERED : F.lostAll && BOONS[6]?.includes(b) ? REMEMBERED : BOONS[7]?.includes(b) && Array.isArray((hero.__real || hero).fires) && [0, 1, 2, 3, 4, 5].every((i) => (hero.__real || hero).fires[i] > 0) ? REMEMBERED : F.gnAll && BOONS[8]?.includes(b) ? REMEMBERED : F.sieves9All && BOONS[9]?.includes(b) ? REMEMBERED : F.bowls10 && BOONS[10]?.includes(b) ? REMEMBERED : F.waters11 && BOONS[11]?.includes(b) ? REMEMBERED : F.naps12 && BOONS[12]?.includes(b) ? REMEMBERED : 1; for (const k in b.stats) s[k] += Math.floor(b.stats[k] * m); }
  // the Crown's Offers: a gift and its cage, held until Karthax takes them back (never in a Shadow Gate); a co-op guest's
  // own, never the host's world's (net/coop.js: hero.__real is the guest's record)
  const own = hero.__real || hero, OF = own.flags || {};
  if (OF.gifts && !(OF.giftsTaken || OF.crownUnmade || own.quest >= 22) && G.zone?.id !== 'gate') for (const id in GIFTS) if (OF.gifts[id] === 'taken') for (const k in GIFTS[id]) s[k] += GIFTS[id][k];
  // Mastery (progression.js)
  masteryStats(hero, s);
  // Act VII, the Seven Fires (fires7.js): half a point of damage and of life for each rank of each fire, 21 at most; her
  // own record's (a guest's ranks are her own); Arna's hill, the seventh, burns as the lowest of the six
  { const f = Array.isArray(own.fires) ? own.fires : null; if (f) { const six = [0, 1, 2, 3, 4, 5].map((i) => f[i] | 0), k = Math.min(21, (six.reduce((a, b) => a + b, 0) + Math.min(...six)) * 0.5); s.dmgPct += k; s.lifePct += k; } }
  const lifeMax = Math.round((40 + L * 12 + s.vit * 5 + s.life) * C.life * (1 + s.lifePct / 100));
  const armor = Math.round((s.armor * C.armor + L * 3) * (1 + s.armorPct / 100));
  const dmgMult = (1 + s.main / 100) * (1 + s.dmgPct / 100) * (C.dmg || 1);
  const aps = wspd * (1 + s.atkSpd / 100);
  const critC = Math.min(75, s.crit), critD = s.critDmg;
  const avg = ((wmin + wmax) / 2) * dmgMult;
  const dps = avg * aps * (1 + (critC / 100) * (critD / 100));
  const red = armor / (armor + 45 * L + 60);
  return {
    ...s, lifeMax, armor, dmgMult, aps, critC, critD, wmin, wmax, wspd, dps, red,
    toughness: lifeMax / (1 - red),
    speed: C.speed * (1 + Math.min(s.move, 40) / 100),
    resMax: C.resMax, resRegen: C.resRegen * (C.resRegen > 0 ? 1 + s.resRegen / 100 : 1),
    cdr: Math.min(40, s.cdr)
  };
}
export function refreshStats() {
  G.stats = computeStats(G.hero);
  const p = G.player;
  if (p) {
    const frac = p.hpMax ? p.hp / p.hpMax : 1;
    p.hpMax = G.stats.lifeMax; p.hp = Math.min(p.hpMax, Math.max(1, Math.round(p.hpMax * frac)));
    p.speed = G.stats.speed;
  }
  return G.stats;
}
export const skillRank = (id) => G.hero.skills[id] || 0;
export function skillMult(sk) {
  const r = Math.max(1, skillRank(sk.id));
  return (sk.dmg || 1) * (1 + 0.15 * (r - 1)) * (1 + (G.stats.skill[sk.id] || 0) / 100);
}
export function skillUnlocked(sk) { return sk.basic || G.hero.level >= sk.lvl; }
export { SKILL_MAX_RANK, SKILLS };
// a timed buff on the hero (the Memory of the Evergreen from an Amber Tear: +12% damage, +8% move for 60 s);
// it never shortens one already running. The HUD lists pl.buffs; combat.js reads them.
export function grantBuff(kind, sec = BUFFS[kind]?.dur ?? 30) {
  const p = G.player; if (!p) return 0;
  p.buffs[kind] = Math.max(p.buffs[kind] || 0, sec);
  return p.buffs[kind];
}
