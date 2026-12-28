// Game data: classes, skills, monsters, items, affixes, legendaries, difficulties.

// ---------- difficulty ----------
export const DIFFS = [
  { id: 'wanderer', hp: 0.65, dmg: 0.55, xp: 0.9, gold: 0.9, loot: 0.9, elite: 0.7, leg: 1, color: '#9ec7a0' },
  { id: 'warden', hp: 1, dmg: 1, xp: 1, gold: 1, loot: 1, elite: 1, leg: 1, color: '#d9c58a' },
  { id: 'hero', hp: 1.9, dmg: 1.55, xp: 1.6, gold: 1.6, loot: 1.5, elite: 1.25, leg: 1.4, color: '#e09a50' },
  { id: 'nightmare', hp: 3.6, dmg: 2.4, xp: 2.6, gold: 2.4, loot: 2.2, elite: 1.5, leg: 2.2, color: '#d0503a', unlock: 'any:hero', bossHp: 3.0, bossDmg: 0.9 },
  { id: 'ash', hp: 7, dmg: 3.8, xp: 4.2, gold: 3.6, loot: 3.2, elite: 1.8, leg: 3.2, color: '#b04aff', unlock: 'any:nightmare', bossHp: 4.5, bossDmg: 0.75 },
  { id: 'skotos', hp: 11, dmg: 5.4, xp: 6.5, gold: 5.4, loot: 4.6, elite: 2.1, leg: 4.6, color: '#4a5aa0', unlock: 'act5:ash', bossHp: 6.0, bossDmg: 0.7 }
];
// (unlock 'any:<diff>': any act finished on that difficulty; 'actN:<diff>': that act)
// bossHp, bossDmg (v26, 30 November): a boss's life in hp's place, and its blows x bossDmg on top of dmg (actors.js
// spawnMonster; absent: hp and 1). A hero's power past the last level grows only by Mastery, whose tracks are bounded
// (Might +100% at most), so a boss at x7 or x11 life outlasted even a hero with 70 Mastery levels: Act VIII's runs had most
// of the bosses of Ash and Skotos not laid to rest in 15 minutes, and a death in nearly every run (the bot gets up where it
// fell; a player starts the fight again). The packs keep the difficulty's own numbers
// (docs/act8-briefs/reports/v26-balance.md)
// Co-op (net/coop.js), by the players in the zone (index: players - 1). The world: the monsters' life (a boss's apart),
// their blows, the packs' size, the champion packs' odds. Each player's own rewards: XP, gold, the odds of an item from a
// common monster (a boss drops one more item per extra player), magic find added to every roll (better rarity). Measured
// with tools/balance-act.mjs (COOP=n): docs/coop/README.md
export const COOP = {
  hp: [1, 1.7, 2.35, 3.0],
  boss: [1, 1.6, 2.3, 3.0],
  dmg: [1, 1.2, 1.35, 1.5],
  pack: [1, 1.25, 1.5, 1.75],
  elite: [1, 1.35, 1.7, 2.0],
  xp: [1, 1.2, 1.4, 1.6],
  gold: [1, 1.25, 1.5, 1.75],
  loot: [1, 1.3, 1.6, 1.9],
  mf: [0, 25, 50, 75]
};
// Act V's hazards by difficulty (indexed like DIFFS): the tide's cycle (s), its phases (low, flood, high, ebb) and the
// steps' spacing, the bell's lead (s); the wash-out and the plunge (% of max life); the ice's load per crack stage; the
// Cold's gains and Frostbite's bite (% of max life); Revealed and Exposed; a Breathing-hole's freeze ring (s) and its Black
// Breath's period (s); the bosses' cooldowns and their extra adds per call; the act's creatures' blows (x DIFFS.dmg).
// Telegraphs never change.
const H5 = (o) => Object.assign({ tide: 152, phases: [40, 36, 40, 36], stepT: 4.5, bell: 6, reveal: 1.25, dmg: 1 }, o);
export const HAZ5 = [
  H5({ tide: 180, phases: [50, 40, 50, 40], stepT: 5, bell: 8, wash: 3, plunge: 4, load: 1.4, cold: 0.8, frost: 2.5, reveal: 1.25, dmg: 1.5, ring: 6, breath: 7, bossCd: 1, adds: 0 }),
  H5({ wash: 6, plunge: 6, load: 1.2, cold: 1, frost: 5, ring: 8, breath: 6, bossCd: 1, adds: 0 }),
  H5({ wash: 6, plunge: 6, load: 1.2, cold: 1, frost: 5, ring: 8, breath: 6, bossCd: 1, adds: 0 }),
  H5({ wash: 8, plunge: 8, load: 1.1, cold: 1.15, frost: 6, ring: 9, breath: 5.5, bossCd: 0.9, adds: 1 }),
  H5({ wash: 10, plunge: 10, load: 1.0, cold: 1.3, frost: 7, ring: 10, breath: 5, bossCd: 0.85, adds: 1 }),
  H5({ wash: 12, plunge: 12, load: 0.9, cold: 1.45, frost: 8, ring: 10, breath: 5, bossCd: 0.8, adds: 2 })
];
// Act VI's hazards by difficulty (indexed like DIFFS; docs/act6-contract.md, Combat): the black water's cycle (s), the ice's
// groan before it rises (s), the wash-out (% of max life); the Carried Fire's drains and refill; the Shroud outside light;
// the icicles' blows; a black lamp's channel (s); a lure's bait time; the Names from Above (s); the Cold and Frostbite as
// Act V's; Revealed; the bosses' cooldowns and adds; the act's creatures' blows (x DIFFS.dmg). Telegraphs never change.
// (the table as the contract sets it at stage A, for the rules the act shares with Act V: cold.js, actors.js; tuned in B-C)
// After the balance campaign (docs/act6-briefs/reports/balance-report.md), the two bosses' own: bossDmg, their blows (x the
// row's dmg: 0.85 on every difficulty, 0.6 on Wanderer, where a blow was 0.83 of Warden's and is now 0.58 of it);
// bossMin, their phases' and forms' least times (ai.js KETOS_MIN, SHADE_MIN: 0.85 on Wanderer); Wanderer's bossCd 1.25
const H6 = (o) => Object.assign({ tide: 120, groan: 6, wash: 6, coal: 1, refill: 1.5, shroud: 0.3, icicle: 0.9, lampT: 2.0, bait: 0.8,
  namesEvery: 90, namesBase: 5, cold: 1, frost: 5, reveal: 1.25, bossCd: 1, adds: 0, dmg: 1, bossDmg: 0.85, bossMin: 1 }, o);
export const HAZ6 = [
  H6({ tide: 150, groan: 8, wash: 3, coal: 0.6, refill: 2.0, shroud: 0.45, icicle: 0.6, lampT: 1.6, bait: 1.2, namesEvery: 75, namesBase: 6, cold: 0.8, frost: 2.5, reveal: 1.35, dmg: 1.5, bossCd: 1.25, bossDmg: 0.6, bossMin: 0.85 }),
  H6({}), H6({}),
  H6({ wash: 8, coal: 1.15, refill: 1.4, icicle: 1.0, namesEvery: 100, cold: 1.15, frost: 6, bossCd: 0.9, adds: 1 }),
  H6({ tide: 110, wash: 10, coal: 1.3, refill: 1.3, icicle: 1.1, lampT: 2.2, bait: 0.7, namesEvery: 110, namesBase: 4.5, cold: 1.3, frost: 7, bossCd: 0.85, adds: 1 }),
  H6({ tide: 100, wash: 12, coal: 1.45, refill: 1.2, icicle: 1.2, lampT: 2.4, bait: 0.6, namesEvery: 120, namesBase: 4, cold: 1.45, frost: 8, bossCd: 0.8, adds: 2 })
];
// Act VII's hazards by difficulty (indexed like DIFFS; docs/act7-contract.md, Combat; no least time for a boss phase: the
// column does not exist). The brooks' cycle (s) and the roar before a rise (s), a wash-out (% of max life); a slide on the
// hero (% of max life, pure) and on a foe / a champion, rare or big kind (% of its own life), a spent chute's re-arm (s);
// the clouds on the map and the sun an Icebound needs to wake (s); a lookout's hold (s) and its packs; the act's
// creatures' life and ordinary blows (x DIFFS); a heavy blow as a share of her max life before armour (a creature's, a
// boss's) and the most one blow may take after it (cap, %); cooldowns (regular heavy moves, bosses), the moves a boss
// phase loses, a boss's chutes a call (bossChutes: phases 1-2, phase 3), from which phase two boss telegraphs may overlap (0: never),
// a thrown block's stay (s), a falling rock (vault, x the zone's blow), champion odds (x), Revealed. Telegraphs never change.
const H7 = (o) => Object.assign({ tide: 120, roar: 6, wash: 6, slide: 14, slideFoe: 35, slideElite: 20, rearm: 45, clouds: 3, sunWake: 2,
  hold: 75, holdPacks: 2, hp: 1.8, dmg: 1, heavy: 18, bossHeavy: 22, cap: 20, cd: 1, bossCd: 1, less: 0, bossChutes: [1, 2], overlap: 0,
  blockT: 30, vault: 0.9, roarSfx: 'brookRoar', champ: 1.5, reveal: 1.25 }, o);
export const HAZ7 = [
  H7({ tide: 150, roar: 8, wash: 3, slide: 8, rearm: 60, clouds: 4, sunWake: 3, hold: 60, holdPacks: 1, hp: 1.5, dmg: 1.5, heavy: 9, bossHeavy: 11, cap: 12, cd: 1.35, bossCd: 1.35, less: 1, bossChutes: [1, 1], vault: 0.6, champ: 1.2, reveal: 1.35 }),
  H7({}),
  H7({ heavy: 22, bossHeavy: 27, cap: 25 }),
  H7({ wash: 8, slide: 18, heavy: 26, bossHeavy: 32, cap: 30, bossCd: 0.9, bossChutes: [2, 2], overlap: 3, vault: 1.0 }),
  H7({ tide: 110, wash: 10, slide: 22, slideFoe: 30, slideElite: 16, rearm: 40, clouds: 2, sunWake: 1.5, holdPacks: 3, heavy: 31, bossHeavy: 38, cap: 36, cd: 0.9, bossCd: 0.85, bossChutes: [2, 3], overlap: 2, blockT: 25, vault: 1.1, champ: 1.6 }),
  H7({ tide: 100, wash: 12, slide: 26, slideFoe: 30, slideElite: 16, rearm: 35, clouds: 2, sunWake: 1, holdPacks: 3, heavy: 36, bossHeavy: 44, cap: 42, cd: 0.85, bossCd: 0.8, bossChutes: [2, 3], overlap: 2, blockT: 20, vault: 1.2, champ: 1.7 })
];
// Act VII: what is loud (docs/act7-contract.md, the Slide): a skill's or an enemy move's reach in metres. A loud thing kicks
// every armed, sunlit chute whose horn-stone lies within its reach, and wakes a Den-bear within 12 m. A variant takes its
// base skill's row. Not here: not loud (the basic attacks, Whirlwind, Multishot, Piercing Shot, Vault, Storm of Hawks,
// Fireball, Chain Lightning, Frost Nova, Frozen Orb, Ray of Dawn; the Call; a slide; a falling rock)
export const LOUD = { leap: 10, quake: 10, charge: 10, bulwark: 10, dawn: 10, cry: 6, rain: 6, trap: 6, meteor: 10, rift: 10,
  bearWall: 10, rollerSlam: 10, rolledBoulder: 10, thunder: 10, kallistoRoar: 10, keladosTremor: 10 };
// the save format this build reads and writes (save.js heroFits refuses a hero of a higher one as 'newer'; every hero this
// build makes or takes up is stamped with it, boot.js startHero): 1 for Acts I-VI (a hero without `fmt` is 1; Act VI shipped at 1), 2 with Act
// VII's fields, 3 with Act VIII's (`act8`, the act's flags and its zones), 4 with Act VIII's blessing (boons[7]: a page of
// 3 refuses such a hero as 'newer') and the eighth Name, 5 with Act IX's (`act9`, its flags and its two zones), 6 with Act IX's blessing (boons[8]) and the ninth Name, 7 with Act X's
// (`act10`, its flags and its two zones, its blessing boons[9]: a page of 6 refuses such a hero as 'newer'), 8 with Act XI's (`act11`, its flags and its two zones, its blessing
// boons[10]: a page of 7 refuses such a hero as 'newer'), 9 with Act XII's (`act12`, its flags and its two zones, its blessing boons[11]: a page of 8
// refuses such a hero as 'newer'). (No public build may write 2 before a public build refuses it: the bump waits for one that carries
// this check, docs/act6-contract.md, Saves. Here, not in save.js: data.js imports nothing, so state.js reads it too)
export const SAVE_FMT = 9;

// ---------- classes ----------
// resource: fury builds on hit and fades; energy and mana regenerate
// dmg: the class's own damage factor (stats.js dmgMult; 1 when absent). The warden's 1.6 (v26, 30 November; 1.4 was measured too and left her at twice the others' time): every balance
// campaign since Act VII found her two to four times the mage's time at a boss and at a pack, on every difficulty
// (docs/act7-briefs/balance/report.md, docs/act8-briefs/balance/summary.md); she reaches a foe later and leaves its reach
// more often, so her blows count for more
export const CLASSES = {
  warden: { main: 'str', res: 'fury', resMax: 100, resRegen: -4, resOnHit: 6, life: 1.25, armor: 1.3, speed: 5.4, color: '#c9483a', weapon: 'sword', off: 'shield', range: 2.2, style: 'sword', dmg: 1.6 },
  ranger: { main: 'dex', res: 'energy', resMax: 100, resRegen: 16, resOnHit: 0, life: 1.0, armor: 1.0, speed: 5.8, color: '#d8b040', weapon: 'crossbow', off: 'quiver', range: 13, style: 'bow' },
  mage: { main: 'int', res: 'mana', resMax: 100, resRegen: 9, resOnHit: 0, life: 0.9, armor: 0.85, speed: 5.4, color: '#4a8aff', weapon: 'staff', off: 'orb', range: 12, style: 'staff' }
};

// ---------- skills ----------
// dmg is % of weapon damage; per rank +15% unless rankDmg given
export const SKILLS = {
  warden: [
    { id: 'combo', basic: true, dmg: 1.15, icon: 'sword', range: 2.4 },
    { id: 'whirl', cost: 22, cd: 0, dmg: 0.55, icon: 'whirl', lvl: 1, dur: 2.2, tick: 0.25, radius: 2.7 },
    { id: 'leap', cost: 0, cd: 7, dmg: 2.6, icon: 'leap', lvl: 2, radius: 3.2, range: 9, ground: true },
    { id: 'cry', cost: 0, cd: 16, icon: 'horn', lvl: 4, buff: 7, gain: 40 },
    { id: 'quake', cost: 45, cd: 5, dmg: 4.2, icon: 'quake', lvl: 6, range: 11 },
    // the later skills (skillsx.js): one at 20, 30 and 40, for the loadout
    { id: 'charge', cost: 0, cd: 6, dmg: 2.2, icon: 'charge', lvl: 20, range: 9, gain: 15, radius: 2.4 },
    { id: 'bulwark', cost: 0, cd: 20, dmg: 2.2, icon: 'bulwark', lvl: 30, buff: 6, shield: 0.3, radius: 4.6 },
    { id: 'dawn', cost: 50, cd: 9, dmg: 1.25, icon: 'sun', lvl: 40, range: 13 }
  ],
  ranger: [
    { id: 'bolt', basic: true, dmg: 1.0, icon: 'bolt', range: 14, gain: 4 },
    { id: 'multi', cost: 24, cd: 0, dmg: 0.9, icon: 'fan', lvl: 1, count: 5 },
    { id: 'rain', cost: 34, cd: 3, dmg: 0.6, icon: 'rain', lvl: 2, radius: 3.6, dur: 2.2, range: 12, ground: true },
    { id: 'wolf', cost: 20, cd: 18, dmg: 0.8, icon: 'wolf', lvl: 4, dur: 22 },
    { id: 'pierce', cost: 40, cd: 4, dmg: 5.0, icon: 'arrow', lvl: 6, range: 22 },
    { id: 'trap', cost: 25, cd: 7, dmg: 2.6, icon: 'trap', lvl: 20, radius: 3.2, range: 10, ground: true },
    { id: 'vault', cost: 15, cd: 5, dmg: 1.0, icon: 'vault', lvl: 30, count: 5, dist: 6.5 },
    { id: 'hawks', cost: 35, cd: 16, dmg: 0.4, icon: 'hawk', lvl: 40, dur: 9, count: 3 }
  ],
  mage: [
    { id: 'arcane', basic: true, dmg: 1.0, icon: 'orb', range: 14, gain: 3 },
    { id: 'fireball', cost: 18, cd: 0, dmg: 2.2, icon: 'fire', lvl: 1, radius: 2.8 },
    { id: 'nova', cost: 26, cd: 7, dmg: 1.6, icon: 'frost', lvl: 2, radius: 5.5, freeze: 2.2 },
    { id: 'chain', cost: 22, cd: 0.8, dmg: 1.7, icon: 'storm', lvl: 4, jumps: 4, range: 13 },
    { id: 'meteor', cost: 42, cd: 6, dmg: 6.0, icon: 'meteor', lvl: 6, radius: 3.6, range: 12, ground: true },
    { id: 'frostorb', cost: 30, cd: 1.5, dmg: 0.8, icon: 'snow', lvl: 20, range: 14 },
    { id: 'rift', cost: 38, cd: 10, dmg: 0.45, icon: 'rift', lvl: 30, radius: 5.5, dur: 2.4, range: 12, ground: true },
    { id: 'beam', cost: 10, cd: 0, dmg: 0.7, icon: 'beam', lvl: 40, range: 16, dur: 2.6, drain: 20 }
  ]
};
// two other ways to play each of the first four skills (skillsx.js): unlocked at rank 5 for a point, one at a time, chosen in town
export const VARIANTS = {
  whirl: ['vortex', 'ember'], leap: ['seismic', 'twin'], cry: ['rally', 'challenge'], quake: ['shatter', 'ring'],
  multi: ['volley', 'scatter'], rain: ['fire', 'hail'], wolf: ['pack', 'alpha'], pierce: ['split', 'siege'],
  fireball: ['triple', 'cinder'], nova: ['shatter', 'blizzard'], chain: ['fork', 'ball'], meteor: ['shower', 'comet']
};
// the skills on the phone's four buttons, until the player chooses others
export const LOADOUT = { warden: ['whirl', 'leap', 'cry', 'quake'], ranger: ['multi', 'rain', 'wolf', 'pierce'], mage: ['fireball', 'nova', 'chain', 'meteor'] };
export const DODGE = { warden: { cd: 2.2, dist: 5, kind: 'roll' }, ranger: { cd: 1.6, dist: 6, kind: 'roll' }, mage: { cd: 3, dist: 7, kind: 'blink' } };
export const SKILL_MAX_RANK = 5;
export const VARIANT_RANK = 5;

// ---------- monsters ----------
// hp/dmg are multipliers on the level curve; speed in units/s
export const MONSTERS = {
  goblin: { model: 'goblin', hp: 0.55, dmg: 0.7, speed: 4.6, radius: 0.45, ai: 'melee', reach: 1.4, atk: 'stab', atkTime: 0.9, flesh: 'flesh', xp: 1, weapon: 'dagger', style: 'sword', hunch: 0.25, sfx: 'goblin' },
  goblinArcher: { model: 'goblinArcher', hp: 0.45, dmg: 0.7, speed: 4.2, radius: 0.45, ai: 'ranged', reach: 11, atk: 'shoot', atkTime: 1.6, flesh: 'flesh', xp: 1.1, weapon: 'crossbow', style: 'bow', hunch: 0.2, proj: 'arrow', sfx: 'goblin' },
  goblinShaman: { model: 'goblinShaman', hp: 0.6, dmg: 0.8, speed: 3.8, radius: 0.45, ai: 'caster', reach: 10, atk: 'cast', atkTime: 2.2, flesh: 'flesh', xp: 1.6, weapon: 'staffSkull', style: 'staff', hunch: 0.25, proj: 'hex', sfx: 'goblin', heals: true },
  warg: { model: 'warg', hp: 0.8, dmg: 0.9, speed: 6.6, radius: 0.6, ai: 'pounce', reach: 1.6, atk: 'bite', atkTime: 1.1, flesh: 'flesh', xp: 1.3, sfx: 'wolf' },
  spider: { model: 'spider', hp: 0.7, dmg: 0.85, speed: 5.2, radius: 0.7, ai: 'melee', reach: 1.5, atk: 'bite', atkTime: 1.0, flesh: 'chitin', xp: 1.2, sfx: 'spider', poison: true },
  spiderling: { model: 'spiderling', hp: 0.22, dmg: 0.4, speed: 6, radius: 0.35, ai: 'melee', reach: 1.0, atk: 'bite', atkTime: 0.8, flesh: 'chitin', xp: 0.35, sfx: 'spider' },
  ash: { model: 'ash', hp: 1.6, dmg: 1.4, speed: 3.9, radius: 0.6, ai: 'melee', reach: 1.9, atk: 'chop', atkTime: 1.5, flesh: 'ash', xp: 2.2, weapon: 'cleaver', style: 'heavy', hunch: 0.15, sfx: 'orc', armored: true },
  troll: { model: 'troll', hp: 6, dmg: 2.6, speed: 3.4, radius: 1.1, ai: 'brute', reach: 2.8, atk: 'smash', atkTime: 2.2, flesh: 'flesh', xp: 9, weapon: 'club', style: 'heavy', hunch: 0.25, sfx: 'troll', big: true },
  skeleton: { model: 'skeleton', hp: 0.75, dmg: 0.9, speed: 3.8, radius: 0.45, ai: 'melee', reach: 1.6, atk: 'slash1', atkTime: 1.1, flesh: 'bone', xp: 1.1, weapon: 'sword', style: 'undead', sfx: 'skeleton', rises: true },
  skeletonArcher: { model: 'skeletonArcher', hp: 0.55, dmg: 0.8, speed: 3.6, radius: 0.45, ai: 'ranged', reach: 11, atk: 'shoot', atkTime: 1.7, flesh: 'bone', xp: 1.2, weapon: 'crossbow', style: 'bow', sfx: 'skeleton', proj: 'arrow', rises: true },
  wraith: { model: 'wraith', hp: 1.1, dmg: 1.1, speed: 4.6, radius: 0.55, ai: 'wraith', reach: 1.8, atk: 'claw', atkTime: 1.2, flesh: 'spirit', xp: 1.8, style: 'claw', sfx: 'wraith', float: true, drain: true },
  // bosses
  weaver: { model: 'weaver', hp: 38, dmg: 1.8, speed: 5.2, radius: 2.2, ai: 'weaver', reach: 3.6, atk: 'bite', atkTime: 1.6, flesh: 'chitin', xp: 60, boss: true, sfx: 'spider' },
  barrowLord: { model: 'barrowLord', hp: 55, dmg: 2.1, speed: 4.2, radius: 1.2, ai: 'lord', reach: 3.6, atk: 'smash', atkTime: 1.5, flesh: 'spirit', xp: 90, boss: true, weapon: 'greatsword', style: 'heavy', sfx: 'wraith', float: true },
  // Act II: the Giants' Stair and the Halls of Deepstone
  magmaHound: { model: 'magmaHound', hp: 0.95, dmg: 1.0, speed: 6.4, radius: 0.6, ai: 'pounce', reach: 1.6, atk: 'bite', atkTime: 1.1, flesh: 'magma', xp: 1.6, sfx: 'hound', burns: true, deathFire: true, look: { rim: 0xff5a18, rimI: 0.3 } },
  caveBat: { model: 'caveBat', hp: 0.28, dmg: 0.5, speed: 7.2, radius: 0.35, ai: 'bat', reach: 1.1, atk: 'bite', atkTime: 0.9, flesh: 'flesh', xp: 0.45, sfx: 'bat' },
  deepworm: { model: 'deepworm', hp: 1.5, dmg: 1.35, speed: 4.4, radius: 0.85, ai: 'burrow', reach: 2.4, atk: 'bite', atkTime: 1.4, flesh: 'chitin', xp: 2.6, sfx: 'worm', proj: 'acid' },
  stoneborn: { model: 'stoneborn', hp: 1.25, dmg: 1.1, speed: 4.0, radius: 0.5, ai: 'melee', reach: 1.7, atk: 'chop', atkTime: 1.25, flesh: 'flesh', xp: 1.6, weapon: 'axe', style: 'sword', sfx: 'dwarf', armor: true },
  stonebornArbalest: { model: 'stonebornArb', hp: 0.9, dmg: 0.95, speed: 3.8, radius: 0.5, ai: 'ranged', reach: 12, atk: 'shoot', atkTime: 1.8, flesh: 'flesh', xp: 1.5, weapon: 'crossbow', style: 'bow', sfx: 'dwarf', proj: 'bolt' },
  runepriest: { model: 'runepriest', hp: 1.0, dmg: 1.0, speed: 3.6, radius: 0.5, ai: 'runepriest', reach: 10, atk: 'cast', atkTime: 2.2, flesh: 'flesh', xp: 2.2, weapon: 'staff', style: 'staff', sfx: 'dwarf', proj: 'ember' },
  caveTroll: { model: 'troll', hp: 7.5, dmg: 2.9, speed: 3.6, radius: 1.25, ai: 'brute', reach: 3.0, atk: 'smash', atkTime: 2.1, flesh: 'flesh', xp: 11, weapon: 'club', style: 'heavy', hunch: 0.25, sfx: 'troll', big: true, look: { scale: 1.18, tint: 0x8a9aa8, tintAmt: 0.35 } },
  deadDwarf: { model: 'skeleton', hp: 0.9, dmg: 1.0, speed: 3.7, radius: 0.48, ai: 'melee', reach: 1.6, atk: 'slash1', atkTime: 1.15, flesh: 'bone', xp: 1.2, weapon: 'axe', style: 'undead', sfx: 'skeleton', rises: true, look: { scale: 0.86, tint: 0xd8b880, tintAmt: 0.2 } },
  stonewarden: { model: 'stonewarden', hp: 46, dmg: 2.0, speed: 3.6, radius: 1.6, ai: 'stonewarden', reach: 3.8, atk: 'smash', atkTime: 1.6, flesh: 'stone', xp: 80, boss: true, sfx: 'golem' },
  moltenKing: { model: 'moltenKing', hp: 72, dmg: 2.4, speed: 4.1, radius: 0.9, look: { scale: 1.55, rim: 0xff6a20, rimI: 0.4 }, ai: 'molten', reach: 3.9, atk: 'smash', atkTime: 1.5, flesh: 'magma', xp: 130, boss: true, weapon: 'hammer', style: 'heavy', sfx: 'golem' },
  // Act III: the Weeping Woods and the Heartwood. 'wood' flesh shrugs off sap; flesh is slowed by it; floaters never touch it
  hollowed: { model: 'hollowed', hp: 1.4, dmg: 1.15, speed: 3.6, radius: 0.5, ai: 'hollow', reach: 1.7, atk: 'claw', atkTime: 1.25, flesh: 'wood', xp: 1.8, style: 'undead', hunch: 0.15, deathSap: 1.5, wake: { d: 6, clip: 'riseStand', sfx: 'hollowCrack', t: 2.2 } },
  rootling: { model: 'rootling', hp: 0.3, dmg: 0.5, speed: 6.2, radius: 0.35, ai: 'rootling', reach: 1.2, atk: 'bite', atkTime: 0.9, flesh: 'wood', xp: 0.6, burst: true },
  amberMoth: { model: 'amberMoth', hp: 0.3, dmg: 0.5, speed: 6.8, radius: 0.4, ai: 'bat', reach: 1.1, atk: 'bite', atkTime: 0.9, flesh: 'chitin', xp: 0.5, sfx: 'moth', float: true, biteSlow: { k: 0.15, t: 1 }, deathDust: true, look: { rim: 0xffb040, rimI: 0.35 } },
  amberBear: { model: 'amberBear', hp: 3.2, dmg: 1.8, speed: 5.6, radius: 1.0, ai: 'charger', reach: 2.2, atk: 'smash', atkTime: 1.6, flesh: 'flesh', xp: 5, sfx: 'bear', big: true },
  rootsworn: { model: 'rootsworn', hp: 1.2, dmg: 1.15, speed: 4.4, radius: 0.5, ai: 'melee', reach: 2.3, atk: 'heavyStab', atkTime: 1.3, flesh: 'flesh', xp: 1.6, weapon: 'spear', wlook: { len: 2.0 }, style: 'heavy', spinEvery: 3 },
  rootswornArcher: { model: 'rootswornArcher', hp: 0.85, dmg: 1.0, speed: 4.4, radius: 0.48, ai: 'skirmisher', reach: 13, atk: 'shoot', atkTime: 1.6, flesh: 'flesh', xp: 1.5, weapon: 'bow', wlook: { blade: 0x3a2a1a }, style: 'bow', proj: 'arrow' },
  rootwarden: { model: 'rootwarden', hp: 4.5, dmg: 1.6, speed: 0, radius: 1.1, ai: 'rooted', reach: 4, atk: 'smash', atkTime: 3, flesh: 'wood', xp: 6, big: true, anchored: true },
  mourner: { model: 'mourner', hp: 0.9, dmg: 0.8, speed: 4.2, radius: 0.45, ai: 'tether', reach: 11, atk: 'cast', atkTime: 3.2, flesh: 'spirit', xp: 2, sfx: 'wraith', float: true, look: { rim: 0xe8d8a8, rimI: 0.5 } },
  heartroot: { model: 'heartroot', hp: 6, dmg: 1, speed: 0, radius: 0.9, ai: 'node', reach: 0, atk: 'cast', atkTime: 9, flesh: 'wood', xp: 3, big: true, anchored: true },
  silverhorn: { model: 'silverhorn', hp: 52, dmg: 2.1, speed: 6.0, radius: 1.4, ai: 'silverhorn', reach: 4.6, atk: 'smash', atkTime: 1.6, flesh: 'flesh', xp: 110, boss: true, sfx: 'hart', look: { scale: 1.15, tint: 0xf0ece0, tintAmt: 0.15, rim: 0xffc060, rimI: 0.3 } },
  amaranthe: { model: 'amaranthe', hp: 80, dmg: 2.5, speed: 4.4, radius: 0.9, ai: 'amaranthe', reach: 4.6, atk: 'heavyStab', atkTime: 1.5, flesh: 'wood', xp: 160, boss: true, weapon: 'spear', wlook: { len: 1.3 }, style: 'heavy', dieClip: 'kneel', look: { scale: 1.45, rim: 0xffb040, rimI: 0.5 } },
  // Act IV: the Field of Ash and the Ashen Forge. shroud: 30% damage outside light (light.js); guard: a shield arc in
  // front (combat.js); wake: lies in the ash until the hero is close; fireproof: the Forge's Breath passes over it
  lampless: { model: 'lampless', hp: 1.3, dmg: 1.15, speed: 3.8, radius: 0.5, ai: 'watch', reach: 2.2, atk: 'heavyStab', atkTime: 1.3, flesh: 'spirit', xp: 2, weapon: 'lanternStaff', wlook: { glow: 0.05, lamp: 0x6a7684 }, style: 'staff', animSet: 'formal', shroud: true, dieSfx: 'wraithDie', look: { rim: 0xb0c0d8, rimI: 0.35 } },
  ashSpear: { model: 'ashSpear', hp: 1.6, dmg: 1.2, speed: 3.2, radius: 0.5, ai: 'melee', reach: 2.0, atk: 'heavyStab', atkTime: 1.3, flesh: 'ash', xp: 2, weapon: 'spear', wlook: { len: 2.0, blade: 0x6a645c, glow: 0, wood: 0x2a2420 }, style: 'heavy', guard: { arc: 1.05, k: 0.25 }, bashEvery: 3, shield: { face: 0x3a3632, rim: 0x6a645c, emblem: 0x8a3a20, r: 0.32 }, dieSfx: 'skeletonDie', wake: { d: 6, clip: 'rise', pose: 'bonePile', sfx: 'skeletonRattle', t: 2.0, speed: 1 } },
  ashDwarf: { model: 'ashDwarf', hp: 1.7, dmg: 1.25, speed: 3.0, radius: 0.5, ai: 'melee', reach: 1.8, atk: 'chop', atkTime: 1.35, flesh: 'ash', xp: 2, weapon: 'axe', wlook: { blade: 0x6a5a48 }, style: 'sword', guard: { arc: 1.05, k: 0.25 }, bashEvery: 3, shield: { face: 0x4a3a28, rim: 0x9a7a40, emblem: 0xb07a30, r: 0.3 }, dieSfx: 'dwarfDie', wake: { d: 6, clip: 'rise', pose: 'bonePile', sfx: 'skeletonRattle', t: 2.0, speed: 1 } },
  ashBow: { model: 'ashBow', hp: 0.9, dmg: 1.0, speed: 3.4, radius: 0.48, ai: 'ranged', reach: 12, atk: 'shoot', atkTime: 1.9, flesh: 'ash', xp: 1.5, weapon: 'bow', wlook: { blade: 0x3a3028 }, style: 'bow', proj: 'fireArrow', dieSfx: 'skeletonDie', wake: { d: 7, clip: 'rise', pose: 'bonePile', sfx: 'skeletonRattle', t: 2.0, speed: 1 } },
  smokeEater: { model: 'smokeEater', hp: 0.7, dmg: 0.8, speed: 5.8, radius: 0.55, ai: 'snuffer', reach: 1.5, atk: 'claw', atkTime: 1.1, flesh: 'ash', xp: 1.4, dieSfx: 'wraithDie', look: { rim: 0x8a7a6a, rimI: 0.25 } },
  ashwing: { model: 'ashwing', hp: 2.0, dmg: 1.4, speed: 7.5, radius: 1.0, ai: 'diver', reach: 2.2, atk: 'bite', atkTime: 1.2, flesh: 'bone', xp: 3, big: true, float: true, sfx: 'bat', dieSfx: 'skeletonDie', fireproof: true, look: { rim: 0xff7a30, rimI: 0.45 } },
  emberTick: { model: 'emberTick', hp: 0.35, dmg: 0.6, speed: 6.2, radius: 0.35, ai: 'latcher', reach: 1.0, atk: 'bite', atkTime: 0.9, flesh: 'chitin', xp: 0.6, sfx: 'spider', fireproof: true, look: { rim: 0xff6a20, rimI: 0.5 } },
  ashsmith: { model: 'ashsmith', hp: 1.1, dmg: 1.0, speed: 3.8, radius: 0.5, ai: 'forger', reach: 9, atk: 'throw', atkTime: 1.8, flesh: 'flesh', xp: 2.4, weapon: 'hammer', style: 'none', proj: 'ember', fireproof: true, dieSfx: 'dwarfDie' },
  hammerhorn: { model: 'hammerhorn', hp: 4.5, dmg: 2.0, speed: 3.6, radius: 1.0, ai: 'brute', reach: 2.8, atk: 'smash', atkTime: 2.0, flesh: 'flesh', xp: 6, big: true, weapon: 'hammer', wlook: { len: 1.4 }, style: 'heavy', sfx: 'troll', chain: 9, fireproof: true, look: { scale: 1.13, rim: 0xff5a18, rimI: 0.3 } },
  // a keeper's statue in Karthax's second phase: the real model (o.model), frozen and ash-grey; only his Hammerfall breaks it
  keeperStatue: { model: 'barrowLord', hp: 1, dmg: 0, speed: 0, radius: 1.0, ai: 'node', reach: 0, atk: 'cast', atkTime: 9, flesh: 'stone', xp: 0, big: true, anchored: true, fireproof: true },
  ivar: { model: 'ivar', hp: 58, dmg: 2.3, speed: 4.4, radius: 0.6, ai: 'ivar', reach: 4.4, atk: 'heavyStab', atkTime: 1.5, flesh: 'spirit', xp: 130, boss: true, weapon: 'lanternStaff', wlook: { glow: 0.05, lamp: 0x6a7684 }, style: 'staff', dieClip: 'kneel', dieSfx: 'wraithDie', look: { scale: 1.25, rim: 0xb0b8c8, rimI: 0.5 } },
  karthax: { model: 'karthax', hp: 95, dmg: 2.1, speed: 4.0, radius: 1.3, ai: 'karthax', reach: 4.8, atk: 'smash', atkTime: 1.5, flesh: 'magma', xp: 220, boss: true, weapon: 'hammer', wlook: { len: 1.6, ember: 0xff5a10 }, style: 'heavy', dieClip: 'kneel', sfx: 'golem', fireproof: true, look: { scale: 1.5, rim: 0xff5a18, rimI: 0.6 } },
  // Act V: the Frozen Coast and the Farthest Light. The Skotos's creatures are unlit (a beam dazzles and reveals them, lamp
  // light keeps them from waking or rising); swim: they cross deep water and are not slowed wading; tideWake: dormant under
  // kelp until the flood reaches them (frozen crews: until the ice cracks); tideborne: stronger in the shallows; weight:
  // their load on thin ice (ice.js); iceCharge: a charge cracks thin ice; coldBite: Cold on a bite (cold.js); turn: the
  // most it turns, rad/s (behind a guard; 2.2 by default)
  sunken: { model: 'sunken', hp: 1.4, dmg: 1.2, speed: 3.4, radius: 0.5, ai: 'melee', reach: 1.9, atk: 'chop', atkTime: 1.3, flesh: 'drowned', xp: 2, weapon: 'boathook', style: 'heavy', animSet: 'undead', dieClip: 'dieBones', wake: { d: 5, clip: 'rise', pose: 'kelpPile', sfx: 'splash', t: 2.0 }, tideWake: true, tideborne: true, swim: true, unlit: true, hookEvery: 3 },
  harpooner: { model: 'sunken', hp: 1.0, dmg: 1.1, speed: 3.4, radius: 0.48, ai: 'ranged', reach: 11, atk: 'throw', atkTime: 1.8, proj: 'harpoon', flesh: 'drowned', xp: 1.8, weapon: 'harpoon', style: 'none', animSet: 'harpoon', harpoonEvery: 3, wake: { d: 5, clip: 'rise', pose: 'kelpPile', sfx: 'splash', t: 2.0 }, tideWake: true, tideborne: true, swim: true, unlit: true, look: { scale: 1.06 } },
  iceSinger: { model: 'icesinger', hp: 0.9, dmg: 0.8, speed: 3.8, radius: 0.45, ai: 'singer', reach: 10, atk: 'cast', atkTime: 3.0, flesh: 'drowned', xp: 2.2, style: 'none', animSet: 'singer', float: true, unlit: true, dieClip: 'dieFwd', look: { rim: 0x9ad8ff, rimI: 0.45 } },
  hullLouse: { model: 'hullLouse', hp: 0.32, dmg: 0.5, speed: 6.0, radius: 0.38, ai: 'melee', reach: 1.0, atk: 'bite', atkTime: 0.8, flesh: 'chitin', xp: 0.6, sfx: 'spider', burst: true, curl: true, swim: true, unlit: true, weight: 0.3, look: { scale: 1.25, tint: 0x7a7488, tintAmt: 0.45, rim: 0xc0d0ff, rimI: 0.2 } },
  icemaw: { model: 'icemaw', hp: 2.2, dmg: 1.5, speed: 2.0, underSpeed: 7.0, radius: 0.6, ai: 'lurker', reach: 2.2, atk: 'bite', atkTime: 1.1, flesh: 'flesh', xp: 3, swim: true, weight: 2.0, look: { scale: 1.6 } },
  reefback: { model: 'reefback', hp: 4.8, dmg: 1.9, speed: 3.4, radius: 0.6, ai: 'brute', reach: 2.6, atk: 'claw', atkTime: 1.6, flesh: 'chitin', xp: 6, big: true, swim: true, weight: 2.5, guard: { arc: 1.2, k: 0.2 }, turn: 1.8, wake: { d: 3, clip: 'wake', pose: 'rock', tide: true, sfx: 'splash', t: 2.0, speed: 1 }, look: { scale: 1.5, tint: 0x6a7080, tintAmt: 0.6 } },
  rimeBear: { model: 'rimeBear', hp: 3.6, dmg: 1.9, speed: 5.6, radius: 1.1, ai: 'charger', reach: 2.3, atk: 'smash', atkTime: 1.6, flesh: 'flesh', xp: 5.5, sfx: 'bear', big: true, iceCharge: true, frostRoar: true, look: { scale: 1.3, tint: 0xf4f2ec, tintAmt: 2.15, rim: 0xd8f0ff, rimI: 0.3 } },
  skua: { model: 'skua', hp: 0.3, dmg: 0.45, speed: 7.5, radius: 0.4, ai: 'bat', reach: 1.0, atk: 'bite', atkTime: 0.8, flesh: 'flesh', xp: 0.5, float: true, lightShy: true, coldBite: 3, feathers: true },
  // ---- Act VII (docs/act7-contract.md, Enemies): every body a shipped one, nothing of the dark. Each kind has one heavy
  // move that opens the fight (heavy: its id, ai.js; a share of her life from HAZ7, never x DIFFS.dmg); all else is chip ----
  // Act VIII, the Order of the Flame (docs/act8-design.md): a school on the march. Its people stand on the Ashen
  // Host's bodies (the `ash` people set) in pale undyed wool with a white rim, as the Order's fire is white-cored. None is
  // fireproof: the Burn strikes them at full strength. They are not killed: a fallen student sleeps where she falls
  // (`sleeps`: the words and the tally; the body lies as any other), and a Waker (the Ashsmith's `forger`) rings her up.
  wakeful: { model: 'ashSpear', hp: 1.5, dmg: 1.15, speed: 3.4, radius: 0.5, ai: 'melee', reach: 2.0, atk: 'heavyStab', atkTime: 1.3, flesh: 'flesh', xp: 2.2, weapon: 'spear', wlook: { len: 2.0, blade: 0xe8e0d0, glow: 0.6, wood: 0x6a5a40 }, style: 'heavy', guard: { arc: 0.9, k: 0.55 }, bashEvery: 3, shield: { face: 0xd8ccb0, rim: 0xf4ecd8, emblem: 0xffffff, r: 0.32 }, sleeps: true, look: { tint: 0xb8a888, tintAmt: 2.5, rim: 0xffffff, rimI: 0.35 } },
  wakefulBow: { model: 'ashBow', hp: 0.9, dmg: 1.0, speed: 3.5, radius: 0.48, ai: 'ranged', reach: 12, atk: 'shoot', atkTime: 1.9, flesh: 'flesh', xp: 1.7, weapon: 'bow', wlook: { blade: 0x8a7850 }, style: 'bow', proj: 'fireArrow', sleeps: true, look: { tint: 0xb8a888, tintAmt: 2.5, rim: 0xffffff, rimI: 0.35 } },
  waker: { model: 'ashsmith', hp: 1.2, dmg: 1.0, speed: 3.8, radius: 0.5, ai: 'forger', reach: 9, atk: 'throw', atkTime: 1.8, flesh: 'flesh', xp: 2.6, weapon: 'hammer', style: 'none', proj: 'ember', sleeps: true, look: { tint: 0xb8a888, tintAmt: 2.5, rim: 0xffffff, rimI: 0.5 } },
  // (the drover: a big man of the school in undyed wool with an ox-goad's maul, on the Ashsmith's body; the Hammerhorn's
  // horned thrall read as a demon)
  drover: { model: 'ashsmith', hp: 4.6, dmg: 1.9, speed: 3.6, radius: 0.75, ai: 'brute', reach: 2.8, atk: 'smash', atkTime: 2.0, flesh: 'flesh', xp: 6.5, big: true, weapon: 'hammer', wlook: { len: 1.5, head: 0x8a7a5a, wood: 0x6a5a40 }, style: 'heavy', sleeps: true, look: { scale: 1.42, tint: 0xb8a888, tintAmt: 2.5, rim: 0xffffff, rimI: 0.3 } },
  // Ragna the Wakeful (docs/act8-design.md, Boss 2), Master of the Vigil House, forty years without sleep: on Arna's old
  // body, in the Order's pale wool, her staff's lamp white. Not killed (`spare`): at the end the Flame is banked by hand
  // and she sleeps (ai.js RAGNA)
  ragna: { model: 'arnaOld', hp: 2000, dmg: 1.6, speed: 3.7, radius: 0.55, ai: 'ragna', reach: 4.0, atk: 'heavyStab', atkTime: 1.5, flesh: 'flesh', xp: 420, boss: true, spare: true, weapon: 'lanternStaff', wlook: { glow: 1.0, lamp: 0xffffff }, style: 'staff', look: { scale: 1.3, tint: 0xb8a888, tintAmt: 2.5, rim: 0xffffff, rimI: 0.6 } },
  // Aithon, the Bull of the March (docs/act8-design.md, Boss 1): on the hart's body, dark, his horns' rim white-hot. He is
  // not killed (`spare`: at 0 life he stands down and the yoke comes off). The Burn strikes him as it strikes any of the
  // Order's: slideShare % of his life and a daze, so his own furrows are the hero's weapon.
  aithon: { model: 'aithon', hp: 2000, dmg: 2.3, speed: 6.2, radius: 1.4, ai: 'aithon', reach: 4.6, atk: 'smash', atkTime: 1.6, flesh: 'flesh', xp: 320, boss: true, big: true, spare: true, sfx: 'hart', slideShare: 9, slideDaze: 4, look: { scale: 1.35, tint: 0x2a2018, tintAmt: 0.75, rim: 0xffffff, rimI: 0.45 } },
  // Mandrakoukos (docs/act9-design.md, Boss 1), the host's fire-stamper, on the boot troll, soot-dark. Not killed (`spare`):
  // at 0 life he sits down in the snow. The High Fire lit by hand draws him off the hero to stamp it out (ai.js MANDRA)
  mandra: { model: 'troll', hp: 1650, dmg: 2.1, speed: 3.9, radius: 1.3, ai: 'mandra', reach: 4.4, atk: 'smash', atkTime: 1.7, flesh: 'flesh', xp: 340, boss: true, big: true, spare: true, kalli: true, weapon: 'club', style: 'heavy', hunch: 0.25, sfx: 'troll', look: { scale: 1.3, tint: 0x14100c, tintAmt: 0.85, rim: 0xff9040, rimI: 0.55 } },
  // the Lame Chief (Boss 2), on the boot goblin at x2.3. Quick and angry in the light of the Sawpit's four cracks, slow in
  // the dark. Not killed (`spare`): at a twentieth of his life the great crack is covered by hand and he sits down (ai.js CHIEF)
  chief: { model: 'goblin', hp: 2100, dmg: 1.7, speed: 4.6, radius: 0.95, ai: 'chief', reach: 3.6, atk: 'stab', atkTime: 1.4, flesh: 'flesh', xp: 440, boss: true, spare: true, kalli: true, weapon: 'staffSkull', style: 'staff', hunch: 0.3, sfx: 'goblin', look: { scale: 2.3, tint: 0x1a1410, tintAmt: 0.75, rim: 0xffc070, rimI: 0.6 } },
  // ---- Act IX (docs/act9-design.md): the host of the twelve nights, on the boot goblins, the warg and the troll. `kalli`:
  // one that must stop and count a hung sieve's holes (ai.js countTick); `light`: small enough for a gust to blow about ----
  snuffer: { model: 'goblin', hp: 1.25, dmg: 1.0, speed: 4.9, radius: 0.45, ai: 'melee', reach: 1.4, atk: 'stab', atkTime: 0.9, flesh: 'flesh', xp: 1.8, weapon: 'dagger', style: 'sword', hunch: 0.3, sfx: 'goblin', kalli: true, light: true, wake: { d: 3.2, clip: 'hit', sleep: 'die', loud: 8, sfx: 'goblinDie', t: 0.8, speed: 1 }, look: { tint: 0x15120f, tintAmt: 0.85, rim: 0xffb060, rimI: 0.32 } },
  kalliSling: { model: 'goblinArcher', hp: 0.8, dmg: 0.8, speed: 4.2, radius: 0.45, ai: 'ranged', reach: 12, atk: 'shoot', atkTime: 1.6, flesh: 'flesh', xp: 1.9, weapon: 'crossbow', style: 'bow', hunch: 0.25, proj: 'arrow', sfx: 'goblin', heavy: 'aimedBolt', aimEvery: 3, kalli: true, light: true, wake: { d: 3.2, clip: 'hit', sleep: 'die', loud: 8, sfx: 'goblinDie', t: 0.8, speed: 1 }, look: { tint: 0x15120f, tintAmt: 0.85, rim: 0xffb060, rimI: 0.32 } },
  kalliCrone: { model: 'goblinShaman', hp: 1.0, dmg: 0.85, speed: 3.8, radius: 0.45, ai: 'caster', reach: 10, atk: 'cast', atkTime: 2.2, flesh: 'flesh', xp: 2.4, weapon: 'staffSkull', style: 'staff', hunch: 0.3, proj: 'hex', sfx: 'goblin', heals: true, kalli: true, light: true, wake: { d: 3.2, clip: 'hit', sleep: 'die', loud: 8, sfx: 'goblinDie', t: 0.8, speed: 1 }, look: { tint: 0x1a1410, tintAmt: 0.8, rim: 0xffd090, rimI: 0.4 } },
  ridgeWolf: { model: 'warg', hp: 1.2, dmg: 0.95, speed: 6.8, radius: 0.65, ai: 'pounce', reach: 1.6, atk: 'bite', atkTime: 1.1, flesh: 'flesh', xp: 1.9, sfx: 'wolf', heavy: 'longPounce', look: { scale: 1.15, tint: 0xdfe6ee, tintAmt: 0.75 } },
  pagano: { model: 'troll', hp: 6.5, dmg: 1.5, speed: 3.3, radius: 1.15, ai: 'brute', reach: 2.8, atk: 'smash', atkTime: 2.2, flesh: 'flesh', xp: 10, weapon: 'club', style: 'heavy', hunch: 0.25, sfx: 'troll', big: true, kalli: true, wake: { d: 3.2, clip: 'hit', sleep: 'die', loud: 8, sfx: 'goblinDie', t: 0.8, speed: 1 }, look: { tint: 0x17130f, tintAmt: 0.8, rim: 0xffb060, rimI: 0.3 } },
  hillWolf: { model: 'warg', hp: 1.1, dmg: 0.9, speed: 6.6, radius: 0.65, ai: 'pounce', reach: 1.6, atk: 'bite', atkTime: 1.1, flesh: 'flesh', xp: 1.6, sfx: 'wolf', heavy: 'longPounce', wake: { d: 5, clip: 'hit', sleep: 'die', loud: 12, sfx: 'wolfHowl', t: 0.9, speed: 1 }, look: { scale: 1.15, tint: 0x8a7a66, tintAmt: 0.5 } },
  // Act X (docs/act10-contract.md §5): full daylight on straw-gold ground, so the vermin wear dark coats with a darker
  // edge. The harvest's own: the Field Spider (the reapers' σφαλάγγι), the Locust on the tick's body, the Crow on the skua,
  // the Adder on the deep worm; the Wind-maid, a Good Lady in her linen: `wind`: struck down she turns to wind and blows
  // away, no body and no blood (combat.js kill), and her Song takes the Voice (ai.js windmaid); the Drakos's household
  sfalangi: { model: 'spider', hp: 1.4, dmg: 1.1, speed: 5.4, radius: 0.65, ai: 'melee', reach: 1.5, atk: 'bite', atkTime: 1.0, flesh: 'chitin', xp: 2.0, sfx: 'spider', poison: true, look: { scale: 0.9, tint: 0x2e2210, tintAmt: 0.7, rim: 0xffe9a0, rimI: 0.25 } },
  akrida: { model: 'emberTick', hp: 0.6, dmg: 0.7, speed: 6.4, radius: 0.38, ai: 'latcher', reach: 1.0, atk: 'bite', atkTime: 0.9, flesh: 'chitin', xp: 0.9, sfx: 'spider', look: { scale: 1.2, tint: 0x4a5a1c, tintAmt: 0.85, rim: 0xe8f0a0, rimI: 0.3 } },
  kourouna: { model: 'skua', hp: 0.5, dmg: 0.6, speed: 7.5, radius: 0.4, ai: 'bat', reach: 1.0, atk: 'bite', atkTime: 0.8, flesh: 'flesh', xp: 0.9, float: true, feathers: true, look: { tint: 0x0e0e12, tintAmt: 0.9 } },
  astritis: { model: 'deepworm', hp: 1.9, dmg: 1.15, speed: 3.8, radius: 0.6, ai: 'burrow', reach: 2.2, atk: 'bite', atkTime: 1.4, flesh: 'chitin', xp: 2.8, sfx: 'worm', proj: 'acid', look: { scale: 0.5, tint: 0x5a4a28, tintAmt: 0.75, rim: 0xffe9a0, rimI: 0.25 } },
  anemiki: { model: 'villager2', hp: 1.5, dmg: 1.0, speed: 5.2, radius: 0.48, ai: 'windmaid', reach: 10, atk: 'cast', atkTime: 1.8, flesh: 'spirit', xp: 2.6, sfx: 'wraith', style: 'none', proj: 'hex', wind: true, dieClip: 'hit', song: { r: 8, arc: 0.5, t: 0.9, mute: 3, cd: 7 }, look: { scale: 1.05, tint: 0xeef4ff, tintAmt: 2.2, rim: 0xffffff, rimI: 0.7 } },
  // (the Drakos and his sons stand on the troll: the tales' ogre is a great strong slow man, sun-brown here, a club of
  // plane wood in his fist)
  drakopoulo: { model: 'troll', hp: 5.4, dmg: 2.3, speed: 3.7, radius: 1.1, ai: 'brute', reach: 2.8, atk: 'smash', atkTime: 2.0, flesh: 'flesh', xp: 8.5, big: true, weapon: 'club', wlook: { blade: 0x8f8266 }, heldTint: [0xffffff, 0], style: 'heavy', hunch: 0.25, sfx: 'troll', look: { scale: 1.06, tint: 0xa87644, tintAmt: 1.6, rim: 0x2a1c10, rimI: 0.3 } },
  drakoskylo: { model: 'warg', hp: 1.8, dmg: 1.3, speed: 6.2, radius: 0.7, ai: 'pounce', reach: 1.7, atk: 'bite', atkTime: 1.1, flesh: 'flesh', xp: 2.4, sfx: 'wolf', look: { scale: 1.3, tint: 0x7a5a30, tintAmt: 0.6, rim: 0x2a1c10, rimI: 0.3 } },
  // the Leader of a threshing floor's dance (§7): she never strikes; her life is the dance's, blows cannot take her under
  // a twentieth of it, and there the dance stumbles and her kerchief is bare to the hand (world10 dances, ai.js dancer)
  leader10: { model: 'villager2', hp: 6, dmg: 1.6, speed: 0, radius: 0.5, ai: 'dancer', reach: 0, atk: 'cast', atkTime: 9, flesh: 'spirit', xp: 9, sfx: 'wraith', style: 'none', wind: true, anchored: true, dieClip: 'hit', look: { scale: 1.15, tint: 0xeef4ff, tintAmt: 2.2, rim: 0xffe9a0, rimI: 0.9 } },
  // the act's two bosses (§9-10), neither harmed: the Lady's kerchief is taken by hand; the Drakos is out-boasted and the
  // Great Dam opened by hand
  kyra: { model: 'villager2', hp: 2300, dmg: 2.4, speed: 5.6, radius: 0.6, ai: 'kyra', reach: 3.4, atk: 'cast', atkTime: 1.5, flesh: 'spirit', xp: 440, boss: true, spare: true, style: 'none', sfx: 'wraith', dieClip: 'hit', look: { scale: 1.35, tint: 0xeef4ff, tintAmt: 2.2, rim: 0xffffff, rimI: 0.7 } },
  drakos: { model: 'troll', hp: 2600, dmg: 2.5, speed: 4.6, radius: 1.5, ai: 'drakos', reach: 4.4, atk: 'smash', atkTime: 1.6, flesh: 'flesh', xp: 480, boss: true, big: true, spare: true, weapon: 'club', wlook: { blade: 0x9a8c6e }, heldTint: [0xffffff, 0], style: 'heavy', hunch: 0.2, sfx: 'troll', dieClip: 'hit', look: { scale: 1.85, tint: 0xb9824a, tintAmt: 1.75, rim: 0xfff0d0, rimI: 0.35 } },
  // (the Act VII goblins: the shared goblin in a dark coat with a pale edge, so it reads on mid-tone ground in daylight)
  looter: { model: 'goblin', hp: 0.55, dmg: 0.7, speed: 4.6, radius: 0.45, ai: 'melee', reach: 1.4, atk: 'stab', atkTime: 0.9, flesh: 'flesh', xp: 1, weapon: 'dagger', style: 'sword', hunch: 0.25, sfx: 'goblin', look: { tint: 0x1c2214, tintAmt: 0.8, rim: 0xd8e0c0, rimI: 0.3 } },
  goblinMarksman: { model: 'goblinArcher', hp: 0.6, dmg: 0.7, speed: 4.0, radius: 0.45, ai: 'ranged', reach: 12, atk: 'shoot', atkTime: 1.6, flesh: 'flesh', xp: 1.5, weapon: 'crossbow', style: 'bow', hunch: 0.2, proj: 'arrow', sfx: 'goblin', heavy: 'aimedBolt', aimEvery: 3, look: { tint: 0x1c2214, tintAmt: 0.8, rim: 0xd8e0c0, rimI: 0.3 } },
  chough: { model: 'skua', hp: 0.3, dmg: 0.45, speed: 7.5, radius: 0.4, ai: 'bat', reach: 1.0, atk: 'bite', atkTime: 0.8, flesh: 'flesh', xp: 0.6, float: true, shadeShy: true, feathers: true, heavy: 'mob', look: { tint: 0x16161c, tintAmt: 0.85 } },
  denBear: { model: 'rimeBear', hp: 4.2, dmg: 1.5, speed: 5.6, radius: 1.05, ai: 'charger', reach: 2.3, atk: 'smash', atkTime: 1.6, flesh: 'flesh', xp: 6, sfx: 'bear', big: true, heavy: 'charge', wake: { d: 5, clip: 'howl', sleep: 'die', tide: true, loud: 12, sfx: 'bearRoar', t: 1.3, speed: 1 }, look: { scale: 1.25, tint: 0x6a4a30, tintAmt: 0.7 } },
  snowWorm: { model: 'deepworm', hp: 1.8, dmg: 1.2, speed: 4.4, radius: 0.85, ai: 'burrow', reach: 2.4, atk: 'bite', atkTime: 1.4, flesh: 'chitin', xp: 3, sfx: 'worm', snowOnly: true, heavy: 'burst', look: { tint: 0xeef2f6, tintAmt: 0.8 } },
  rockRoller: { model: 'troll', hp: 7, dmg: 1.4, speed: 3.2, radius: 1.15, ai: 'brute', reach: 2.8, atk: 'smash', atkTime: 2.2, flesh: 'flesh', xp: 10, weapon: 'club', style: 'heavy', hunch: 0.25, sfx: 'troll', big: true, icebound: true, heavy: 'rolledBoulder', look: { scale: 1.2, tint: 0x4e5660, tintAmt: 0.7 } },
  rockScorpion: { model: 'spider', hp: 1.0, dmg: 0.8, speed: 5.2, radius: 0.6, ai: 'melee', reach: 1.5, atk: 'bite', atkTime: 1.0, flesh: 'chitin', xp: 1.5, sfx: 'spider', poison: true, burst: true, coldBlooded: 0.6, heavy: 'sting', stingEvery: 3, look: { scale: 0.8, tint: 0x5a3c22, tintAmt: 0.6 } },
  // the two bosses, who are not killed (spare: at 0 life they rest where they would die; ai.js KALLISTO, KELADOS). A slide
  // on them: slideShare % of their life and slideDaze s (forge.js bury)
  kallisto: { model: 'kallisto', hp: 1830, dmg: 1.6, speed: 5.4, radius: 0.85, ai: 'kallisto', reach: 4.6, atk: 'smash', atkTime: 1.6, flesh: 'flesh', xp: 300, boss: true, big: true, swim: true, spare: true, sfx: 'bear', dieClip: 'daze', slideShare: 5, slideDaze: 3, look: { scale: 2.1, tint: 0x3a2c22, tintAmt: 0.2 } },
  kelados: { model: 'kelados', hp: 1800, dmg: 1.6, speed: 3.2, radius: 1.5, ai: 'kelados', reach: 9, atk: 'smash', atkTime: 1.8, flesh: 'stone', xp: 380, boss: true, big: true, spare: true, sfx: 'golem', dieClip: 'die', slideShare: 4, slideDaze: 2, look: { scale: 2.3, tint: 0x8c9488, tintAmt: 0.5 } },
  // the act's bosses (radius before look.scale: the Tower's 0.7 is 2.8 m at x4, the Skotos's 0.8 is 2.56 m at x3.2).
  // Skerry, the Walking Tower: the crab with the Skerry Light on its back, a wake through its own flood (wakeSpeed); the
  // Skotos: anchored waist-deep at the ice edge (float: nothing pushes it), its shadow under the ice in the Night
  // (underSpeed); its Hands and the Coil are nodes it moves (ai.js), none of them a boss. (Their life and blows are set
  // against the fixed Karthax by tools/balance-act.mjs: a step up from the Ashen Forge for every class, as the acts before
  // stepped up, with no single blow much past his biggest)
  tower: { model: 'tower', hp: 170, dmg: 2.2, speed: 2.4, wakeSpeed: 6.5, radius: 0.7, ai: 'tower', reach: 5.5, atk: 'smash', atkTime: 1.6, flesh: 'chitin', xp: 150, boss: true, big: true, swim: true, sfx: 'spider', dieSfx: 'towerBell', dieClip: 'settle', look: { scale: 4.0, rim: 0x9ad8ff, rimI: 0.35 } },
  skotos: { model: 'skotos', hp: 170, dmg: 2.3, speed: 0, underSpeed: 4.0, radius: 0.8, ai: 'skotos', reach: 7, atk: 'smash', atkTime: 1.8, flesh: 'skotos', xp: 260, boss: true, anchored: true, float: true, dieSfx: 'skotosRoar', dieClip: 'sink', look: { scale: 3.2, rim: 0x6a4a9a, rimI: 0.6, vulnRim: 0.5 } },
  skotosHand: { model: 'skotosHand', hp: 5, dmg: 0, speed: 0, radius: 0.8, ai: 'node', reach: 0, atk: 'cast', atkTime: 9, flesh: 'skotos', xp: 0, big: true, anchored: true, weight: 0, dieClip: 'sink', look: { rim: 0x8a6ac0, rimI: 0.5 } },
  skotosCoil: { model: 'skotosHand', hp: 4, dmg: 0, speed: 0, radius: 0.8, ai: 'node', reach: 0, atk: 'cast', atkTime: 9, flesh: 'skotos', xp: 0, big: true, anchored: true, weight: 0, dieClip: 'sink', look: { scale: 0.85, rim: 0xc0a0ff, rimI: 0.8 } },
  // Act VI: below the ice (docs/act6-contract.md, Combat; the design's Enemies). unlit: Shrouded outside true light in the
  // 'under' zones (combat.js); drinker { rate, t, back }: a Drink on the hero's ring (ai.js drinkerAI: rate m/s for t s,
  // a hit worth 6% of its life breaks it; its death gives back what it drank + back m); unseen: drawn dissolved outside
  // light, solid from its wind-up within reach + 1 m; listens: stops 3 s face up when the names fall; touchEvery: every n-th
  // blow a Forgetting Touch (-0.5 m of ring); lightRest: a rising dead that dies in true light or under a shard stays down
  // (else it rises 4 s later at half life, once); lure { r, bait, tell, pull, drain }: the Falselight's false pool and
  // snap (ai.js lure); gnaw: makes for the nearest lit lamp and puts it out (never while a hero stands in its light)
  lampbearer: { model: 'sunken', hp: 1.1, dmg: 0.9, speed: 3.6, radius: 0.48, ai: 'tether', reach: 9, atk: 'cast', atkTime: 2.5, flesh: 'drowned', xp: 2.2, weapon: 'blackLamp', style: 'none', animSet: 'singer', wake: { d: 5, clip: 'rise', pose: 'kelpPile', sfx: 'splash', t: 2.0 }, tideWake: true, unlit: true, drinker: { rate: 0.5, t: 2.5, back: 1.0 }, look: { scale: 1.02 } },
  faded: { model: 'faded', hp: 1.2, dmg: 1.1, speed: 4.4, radius: 0.48, ai: 'melee', reach: 1.8, atk: 'punch', atkTime: 1.2, flesh: 'spirit', xp: 1.8, animSet: 'undead', unlit: true, unseen: true, listens: true, touchEvery: 3, look: { tint: 0x1a1c24, tintAmt: 2.2, rim: 0x8a9ab8, rimI: 0.3 } },
  gateFallen: { model: 'skeleton', hp: 0.9, dmg: 1.0, speed: 3.8, radius: 0.45, ai: 'melee', reach: 1.6, atk: 'slash1', atkTime: 1.1, flesh: 'bone', xp: 1.3, weapon: 'sword', style: 'undead', sfx: 'skeleton', rises: true, lightRest: true, unlit: true, wake: { d: 6, clip: 'rise', pose: 'bonePile', sfx: 'skeletonRattle', t: 2.0 }, look: { tint: 0xb8d0e0, tintAmt: 0.5, rim: 0xc8e0ff, rimI: 0.2 } },
  gateFallenBow: { model: 'skeletonArcher', hp: 0.7, dmg: 0.9, speed: 3.6, radius: 0.45, ai: 'ranged', reach: 11, atk: 'shoot', atkTime: 1.7, flesh: 'bone', xp: 1.3, weapon: 'crossbow', style: 'bow', sfx: 'skeleton', proj: 'arrow', rises: true, lightRest: true, unlit: true, wake: { d: 6, clip: 'rise', pose: 'bonePile', sfx: 'skeletonRattle', t: 2.0 }, look: { tint: 0xb8d0e0, tintAmt: 0.5, rim: 0xc8e0ff, rimI: 0.2 } },
  falselight: { model: 'falselight', hp: 1.2, dmg: 1.3, speed: 4.6, radius: 0.55, ai: 'lure', reach: 2.4, atk: 'bite', atkTime: 1.1, flesh: 'chitin', xp: 2.4, sfx: 'spider', unlit: true, lure: { r: 3, bait: 0.8, tell: 0.8, pull: 2, drain: 1.0 }, look: { scale: 1.6, tint: 0xd8d4cc, tintAmt: 0.7, rim: 0xd8f0ff, rimI: 0.25 } },
  ketling: { model: 'ketling', hp: 0.8, dmg: 0.6, speed: 4.0, radius: 0.4, ai: 'melee', reach: 2.0, atk: 'bite', atkTime: 1.0, flesh: 'flesh', xp: 1, swim: true, unlit: true, gnaw: 1 },
  // Act VI's bosses (docs/act6-design.md, Bosses; ai.js KETOS, SHADE_FORM). The Ketos lies in the Black Mere, anchored to
  // its water; its head on the shore (Seared, Exposed) is a hit proxy, ketosHead, whose every blow is the Ketos's (share);
  // its lure stalk's segments are nodes with lives of their own (4% of its life each, set at their spawn). invisible: a
  // body that is only there to be struck (no avatar drawn, no bar, no shadow)
  ketos: { model: 'ketos', hp: 185, dmg: 2.0, speed: 0, underSpeed: 5.0, radius: 0.8, ai: 'ketos', reach: 10, atk: 'strike', atkTime: 1.6, flesh: 'flesh', xp: 170, boss: true, big: true, swim: true, anchored: true, legKey: 'ketos', dieSfx: 'bossRoar', dieClip: 'settle', look: { scale: 3.6, tint: 0xc8ccd0, tintAmt: 0.4, rim: 0xbfd8e8, rimI: 0.3 } },
  ketosHead: { model: 'spiderling', hp: 1, dmg: 0, speed: 0, radius: 1.2, ai: 'node', reach: 0, atk: 'cast', atkTime: 9, flesh: 'flesh', xp: 0, big: true, anchored: true, weight: 0, share: true, noBar: true, invisible: true },
  // the Shade of the Gate: one life carried across six kinds, one body at a time (ai.js SHADE_FORM: the forms' own tables,
  // swapped at 75, 50 and 25%; form 4 its target's class body). shroud: x0.3 outside light, Lit (x1.25) in lamp light;
  // keepSkin: the Skotos's skin over a near-black regrade (actors.js)
  shade1: { model: 'barrowLord', hp: 400, dmg: 2.1, speed: 4.2, radius: 1.2, ai: 'shade', form: 1, reach: 3.6, atk: 'smash', atkTime: 1.5, flesh: 'spirit', xp: 290, boss: true, shroud: true, legKey: 'shade', keepSkin: true, weapon: 'greatsword', style: 'heavy', sfx: 'wraith', float: true, dieSfx: 'wraithWail', look: { scale: 1.44, tint: 0x1a1c24, tintAmt: 2.2, rim: 0xd0d8ff, rimI: 0.5, vulnRim: 0.6 } },
  shade2: { model: 'weaver', hp: 400, dmg: 2.1, speed: 5.2, radius: 2.2, ai: 'shade', form: 2, reach: 3.6, atk: 'bite', atkTime: 1.6, flesh: 'spirit', xp: 290, boss: true, shroud: true, legKey: 'shade', keepSkin: true, sfx: 'spider', dieSfx: 'spiderHiss', look: { tint: 0x1a1c24, tintAmt: 2.2, rim: 0xd0d8ff, rimI: 0.5, vulnRim: 0.6 } },
  shade3: { model: 'troll', hp: 400, dmg: 2.1, speed: 3.6, radius: 1.1, ai: 'shade', form: 3, reach: 2.8, atk: 'smash', atkTime: 2.2, flesh: 'spirit', xp: 290, boss: true, shroud: true, legKey: 'shade', keepSkin: true, weapon: 'club', style: 'heavy', hunch: 0.25, sfx: 'troll', big: true, dieSfx: 'trollRoar', look: { scale: 1.45, tint: 0x1a1c24, tintAmt: 2.2, rim: 0xd0d8ff, rimI: 0.5, vulnRim: 0.6 } },
  shade4w: { model: 'warden', hp: 400, dmg: 2.1, speed: 4.9, radius: 0.5, ai: 'shade', form: 4, cls: 'warden', reach: 2.2, atk: 'smash', atkTime: 1.4, flesh: 'spirit', xp: 290, boss: true, shroud: true, legKey: 'shade', keepSkin: true, weapon: 'sword', style: 'sword', dieSfx: 'wraithWail', look: { scale: 1.5, tint: 0x0e1016, tintAmt: 2.4, rim: 0xd0d8ff, rimI: 0.55, vulnRim: 0.6 } },
  shade4r: { model: 'ranger', hp: 400, dmg: 2.1, speed: 5.2, radius: 0.5, ai: 'shade', form: 4, cls: 'ranger', reach: 13, atk: 'shoot', atkTime: 1.4, flesh: 'spirit', xp: 290, boss: true, shroud: true, legKey: 'shade', keepSkin: true, weapon: 'crossbow', style: 'bow', dieSfx: 'wraithWail', look: { scale: 1.5, tint: 0x0e1016, tintAmt: 2.4, rim: 0xd0d8ff, rimI: 0.55, vulnRim: 0.6 } },
  shade4m: { model: 'mage', hp: 400, dmg: 2.1, speed: 4.9, radius: 0.5, ai: 'shade', form: 4, cls: 'mage', reach: 12, atk: 'cast', atkTime: 1.4, flesh: 'spirit', xp: 290, boss: true, shroud: true, legKey: 'shade', keepSkin: true, weapon: 'staff', style: 'staff', dieSfx: 'wraithWail', look: { scale: 1.5, tint: 0x0e1016, tintAmt: 2.4, rim: 0xd0d8ff, rimI: 0.55, vulnRim: 0.6 } },
  // a Light-web on a hearthstone (form 2): three blows cut it, fire burns it at once
  shadeWeb: { model: 'spiderling', hp: 1, dmg: 0, speed: 0, radius: 0.9, ai: 'node', reach: 0, atk: 'cast', atkTime: 9, flesh: 'chitin', xp: 0, anchored: true, weight: 0, invisible: true, noLoot: true, hits3: true },
  ketosStalk: { model: 'spiderling', hp: 1, dmg: 0, speed: 0, radius: 0.55, ai: 'node', reach: 0, atk: 'cast', atkTime: 9, flesh: 'bone', xp: 0, anchored: true, weight: 0, invisible: true, noLoot: true },
  // the ranger's companion
  spiritWolf: { model: 'spiritWolf', hp: 2, dmg: 1, speed: 7.5, radius: 0.55, ai: 'pet', reach: 1.7, atk: 'bite', atkTime: 0.8, flesh: 'spirit', xp: 0, pet: true },
  // (Act XI's rows come last: co-op names a kind by its place in this table, net/coop.js KIDX, so the older kinds keep theirs)
  // Act XI (docs/act11-contract.md §5): the Reedbeds at dusk, then the Bridge under a cold moon. In the low warm sun on gold
  // reeds the river's creatures wear dark coats with the sun on their edge (the rim); under the moon a pale moth and cold
  // edges. They are not slaughtered: struck down a Water-shade flows away as a shadow (`wind`, in its own dark colour:
  // `windColor`, combat.js's death puff; no body), the Stone-folk lie down as stones (grey dust), the Crayfish and the
  // Water-weeds splash back into the water ('drowned'), a bat or a moth leaves no blood (`feathers`: flecks drifting down).
  // `shadow11`: hurt only through its shadow (combat.js: SHADOW11.shade unless pinned, shadePinned while it is)
  nychteri: { model: 'caveBat', hp: 0.55, dmg: 0.65, speed: 7.2, radius: 0.35, ai: 'bat', reach: 1.1, atk: 'bite', atkTime: 0.9, flesh: 'flesh', xp: 0.9, sfx: 'bat', feathers: true, look: { scale: 1.15, tint: 0x2e1e16, tintAmt: 0.75, rim: 0xffb070, rimI: 0.35 } },
  // the Reed-man (ai.js measurer): tall on the mandrake's body, reed-dark with a gold edge (gold on the gold reeds was lost).
  // It keeps 6-10 m off and measures her shadow (bus 'measure11', by world11's MEASURE11: every 9 s, the first 3-5 s in);
  // close in, a whip of its reed (whip: a cone of r m, half-arc arc, told t s)
  kalamias: { model: 'rootling', hp: 1.3, dmg: 0.9, speed: 4.6, radius: 0.24, ai: 'measurer', reach: 2.6, atk: 'attack', atkTime: 1.6, flesh: 'wood', xp: 2.4, whip: { r: 2.6, arc: 0.7, t: 0.5 }, look: { scale: 2.2, tint: 0x4e4220, tintAmt: 0.8, rim: 0xffd070, rimI: 0.55 } },
  karavida: { model: 'hullLouse', hp: 1.6, dmg: 1.1, speed: 4.8, radius: 0.38, ai: 'melee', reach: 1.3, atk: 'bite', atkTime: 1.0, flesh: 'drowned', xp: 2.0, sfx: 'spider', dieSfx: 'splash', look: { scale: 1.5, tint: 0x5c2216, tintAmt: 0.75, rim: 0xffb090, rimI: 0.3 } },
  // (the Water-shade: an Ash-set person gone black-blue and a little see-through, its hands out as the Faded's: actors.js)
  neroiskios: { model: 'ashSpear', hp: 1.5, dmg: 1.15, speed: 4.4, radius: 0.5, ai: 'melee', reach: 1.8, atk: 'claw', atkTime: 1.25, flesh: 'spirit', xp: 2.6, style: 'none', animSet: 'undead', sfx: 'wraith', dieSfx: 'wraithDie', dieClip: 'hit', shadow11: true, wind: true, windColor: 0x101820, look: { tint: 0x101820, tintAmt: 2.2, rim: 0x7aa8d0, rimI: 0.45, vulnRim: 0.6 } },
  petras: { model: 'stonewarden', hp: 5.0, dmg: 2.2, speed: 3.4, radius: 1.5, ai: 'brute', reach: 2.4, atk: 'smash', atkTime: 2.2, flesh: 'stone', xp: 8, big: true, sfx: 'golem', look: { scale: 0.6, tint: 0x46505a, tintAmt: 0.6, rim: 0xb8d0e0, rimI: 0.3 } },
  pyrgali: { model: 'amberMoth', hp: 0.45, dmg: 0.55, speed: 6.8, radius: 0.4, ai: 'bat', reach: 1.1, atk: 'bite', atkTime: 0.9, flesh: 'chitin', xp: 0.8, sfx: 'moth', float: true, feathers: true, look: { scale: 1.1, tint: 0xd8d4cc, tintAmt: 0.8, rim: 0xfff0d0, rimI: 0.4 } },
  // the Water-weed (ai.js weed11), rooted at the water's edge on the Skotos's Hand: within grab.r a line told grab.t s;
  // caught, grab.k of its blow, her feet held grab.hold s and a pull of grab.pull m toward the water, never into it
  nerovourlo: { model: 'skotosHand', hp: 2.2, dmg: 0.9, speed: 0, radius: 0.6, ai: 'weed11', reach: 4.5, atk: 'lash', atkTime: 2.6, flesh: 'drowned', xp: 3, anchored: true, dieClip: 'sink', grab: { r: 4.5, w: 1.4, t: 0.8, k: 0.6, hold: 1.0, pull: 2 }, look: { tint: 0x2a4626, tintAmt: 0.9, rim: 0x9ad08a, rimI: 0.4 } },
  // the act's two bosses (§9-10), neither harmed: the Master Mason's own measured reed is taken by hand; the river called by
  // her name, the Stoicheio lies down in its bed. The Master Mason: the Ash set's smith, big and lime-white, a mason's hammer
  // in his fist. The Stoicheio on the deep worm x3.2, river-dark (its radius before the scale, as every row's: §10's 1.8 is
  // the body's own size in metres, near enough; at x3.2 a radius of 1.8 kept a hero 5.8 m from a body drawn 2.7 m wide.
  // 0.8 is the Skotos's at the same x3.2, 2.56 m)
  mastoras: { model: 'ashsmith', hp: 2450, dmg: 2.5, speed: 4.2, radius: 0.7, ai: 'mastoras', reach: 3.6, atk: 'smash', atkTime: 1.5, flesh: 'flesh', xp: 470, boss: true, spare: true, weapon: 'hammer', wlook: { len: 1.25 }, heldTint: [0xffffff, 0], style: 'heavy', sfx: 'dwarf', dieClip: 'hit', look: { scale: 1.4, tint: 0xe8e2d4, tintAmt: 1.2, rim: 0xffd8a0, rimI: 0.4 } },
  stoicheio: { model: 'deepworm', hp: 2750, dmg: 2.6, speed: 0, radius: 0.8, ai: 'stoicheio', reach: 5.6, atk: 'bite', atkTime: 1.6, flesh: 'spirit', xp: 510, boss: true, big: true, spare: true, sfx: 'worm', dieSfx: 'splash', dieClip: 'hit', look: { scale: 3.2, tint: 0x2e4a40, tintAmt: 1.4, rim: 0x9ad0e0, rimI: 0.55 } },
  // Act XII (docs/act12-contract.md §5): the lost band of the Bell-men on the snowed terraces, then Winter's own up at the fold.
  // Nobody dies: `mummer`, a man under a mask (actors.js act12Spawn puts it on him): struck down it falls, he stands up
  // blinking and runs home (ai.js mummerHome12); `snow`, a thing of snow, bursts into it (combat.js); a Magpie flies off in
  // feathers. `sees12`: not fooled by the hero's mask. `packed12`: packed snow, x0.35 until her bells crack it, then x1.4
  // (world12 BELLS12). `nap`: its touch makes her drowsy (drowse12.js). The band in the fields sleeps lying (wake.sleep)
  // and wakes to a loud thing within wake.loud metres: her own bells
  koudounatos: { model: 'villager0', hp: 1.6, dmg: 1.1, speed: 4.3, radius: 0.5, ai: 'melee', reach: 1.9, atk: 'chop', atkTime: 1.3, flesh: 'cloth', xp: 2.4, weapon: 'club', style: 'sword', mummer: 'shaggy', dieClip: 'hit', sfx: 'orc', wake: { d: 2.6, clip: 'hit', sleep: 'die', loud: 9, sfx: 'bells12', t: 0.9, speed: 1 }, look: { tint: 0x8a7458, tintAmt: 0.35, rim: 0xffd0b0, rimI: 0.35 } },
  tragos: { model: 'villager1', hp: 1.8, dmg: 1.3, speed: 4.8, radius: 0.5, ai: 'butt12', reach: 1.8, atk: 'punch', atkTime: 1.4, flesh: 'cloth', xp: 3, style: 'none', mummer: 'goat', dieClip: 'hit', sfx: 'orc', butt: { len: 9, w: 1.8, t: 0.8, sp: 13, k: 1.35, cd: [5, 7] }, wake: { d: 2.6, clip: 'hit', sleep: 'die', loud: 9, sfx: 'bells12', t: 0.9, speed: 1 }, look: { tint: 0x6a4a34, tintAmt: 0.5, rim: 0xffc8a0, rimI: 0.35 } },
  alevras: { model: 'villager1', hp: 1.2, dmg: 0.9, speed: 4.4, radius: 0.48, ai: 'flour12', reach: 10, atk: 'throw', atkTime: 2.6, flesh: 'cloth', xp: 2.6, style: 'none', mummer: 'white', dieClip: 'hit', sfx: 'orc', flour: { r: 2.4, t: 1.1, k: 0.8, sec: 5 }, wake: { d: 2.6, clip: 'hit', sleep: 'die', loud: 9, sfx: 'bells12', t: 0.9, speed: 1 }, look: { tint: 0xe8e2d6, tintAmt: 0.55, rim: 0xfff0e0, rimI: 0.35 } },
  kissa: { model: 'skua', hp: 0.5, dmg: 0.55, speed: 7.5, radius: 0.4, ai: 'bat', reach: 1.1, atk: 'bite', atkTime: 0.9, flesh: 'flesh', xp: 0.9, sfx: 'bat', feathers: true, sees12: true, look: { tint: 0x141a26, tintAmt: 1.9, rim: 0xe8f0ff, rimI: 0.5 } },
  chionolykos: { model: 'warg', hp: 1.7, dmg: 1.2, speed: 6.6, radius: 0.65, ai: 'pounce', reach: 1.8, atk: 'bite', atkTime: 1.1, flesh: 'snow', xp: 2.6, sfx: 'wolf', snow: true, dieClip: 'hit', look: { scale: 1.15, tint: 0xe4eefc, tintAmt: 2.7, rim: 0xbcd8ff, rimI: 0.5 } },
  chionas: { model: 'snowman', hp: 5.2, dmg: 2.1, speed: 2.9, radius: 0.85, ai: 'snowman12', reach: 2.8, atk: 'slam', atkTime: 2.2, flesh: 'snow', xp: 8, big: true, sfx: 'golem', snow: true, packed12: true, ball: { r: 1.6, t: 1.0, k: 0.7, min: 5, max: 14, cd: [3.4, 4.6] }, slam: { r: 2.8, t: 0.8 }, look: { scale: 1.15, rim: 0xbcd8ff, rimI: 0.45 } },
  nystalouda: { model: 'amberMoth', hp: 0.45, dmg: 0.4, speed: 6.4, radius: 0.4, ai: 'bat', reach: 1.1, atk: 'bite', atkTime: 1.0, flesh: 'chitin', xp: 0.9, sfx: 'moth', float: true, feathers: true, nap: 16, look: { scale: 1.25, tint: 0xd4dcf8, tintAmt: 2.4, rim: 0xc8b8ff, rimI: 0.7 } },
  // the act's two bosses (§9-10), neither harmed. The Bear: a man thirty winters under his mask, on the bear's body, dark, a
  // collar of bells. Old Winter: the Wayfarer's hooded body twice a man, white, a cape of snow, a beard, a shepherd's crook
  arkouda: { model: 'rimeBear', hp: 2450, dmg: 2.55, speed: 5.0, radius: 0.85, ai: 'arkouda', reach: 4.6, atk: 'attack', atkTime: 1.5, flesh: 'flesh', xp: 540, boss: true, big: true, spare: true, sfx: 'bear', dieClip: 'hit', look: { scale: 2.0, tint: 0x4a3424, tintAmt: 1.25, rim: 0xffc8a0, rimI: 0.45 } },
  cheimonas: { model: 'wayfarer', hp: 2680, dmg: 2.55, speed: 3.2, radius: 0.6, ai: 'cheimonas', reach: 5.2, atk: 'smash', atkTime: 1.6, flesh: 'snow', xp: 580, boss: true, spare: true, style: 'heavy', sfx: 'golem', dieClip: 'hit', look: { scale: 2.0, tint: 0xdce6f4, tintAmt: 2.85, rim: 0xbcd8ff, rimI: 0.6 } }
};
export const PACKS = {
  goblins: [['goblin', 5], ['goblinArcher', 2], ['goblinShaman', 0.8]],
  wolves: [['warg', 1]],
  spiders: [['spider', 3], ['spiderling', 4]],
  mixed: [['goblin', 3], ['warg', 2], ['goblinArcher', 1], ['ash', 0.7]],
  troll: [['troll', 1]],
  undead: [['skeleton', 5], ['skeletonArcher', 2], ['wraith', 0.8]],
  wraiths: [['wraith', 2], ['skeleton', 2]],
  ash: [['ash', 3], ['goblin', 2], ['goblinArcher', 1]],
  gate: [['skeleton', 3], ['goblin', 3], ['warg', 2], ['wraith', 1.5], ['ash', 1.5], ['spider', 1.5], ['skeletonArcher', 1], ['goblinShaman', 0.6]],
  // Act II
  passGoblins: [['goblin', 5], ['goblinArcher', 2.5], ['goblinShaman', 1], ['warg', 1.2]],
  bats: [['caveBat', 1]],
  hounds: [['magmaHound', 3], ['ash', 1]],
  ashbound: [['stoneborn', 5], ['stonebornArbalest', 2.2], ['runepriest', 1]],
  trollCave: [['caveTroll', 1]],
  worms: [['deepworm', 2], ['caveBat', 2]],
  deep: [['stoneborn', 3], ['magmaHound', 2], ['ash', 2], ['caveBat', 2], ['stonebornArbalest', 1]],
  mine: [['spider', 3], ['caveBat', 3], ['deepworm', 0.6], ['spiderling', 2]],
  deadDwarves: [['deadDwarf', 5], ['skeletonArcher', 1.5], ['wraith', 1]],
  // Act III
  weepHollow: [['hollowed', 4], ['rootling', 3]],
  weepDen: [['amberBear', 1], ['rootling', 2]],
  weepMoths: [['amberMoth', 6]],
  weepSentinels: [['rootsworn', 3], ['rootswornArcher', 2]],
  weepMourners: [['mourner', 1], ['rootsworn', 2], ['hollowed', 2]],
  weepWeepers: [['rootwarden', 1], ['hollowed', 2]],
  weepMixed: [['hollowed', 3], ['rootswornArcher', 1.5], ['amberMoth', 2], ['rootling', 2]],
  heartSleepers: [['hollowed', 4], ['rootling', 2]],
  heartWarden: [['rootwarden', 1], ['hollowed', 2], ['rootling', 3]],
  heartChoir: [['mourner', 2], ['rootsworn', 3], ['rootswornArcher', 1]],
  heartDeep: [['hollowed', 3], ['rootsworn', 2], ['rootswornArcher', 1.5], ['amberBear', 0.4], ['mourner', 0.5]],
  // Act IV
  ashLine: [['ashSpear', 4], ['ashDwarf', 3], ['ashBow', 2]],
  ashBowmen: [['ashBow', 3], ['ashSpear', 1.5], ['emberTick', 1]],
  lamplessPatrol: [['lampless', 1]],
  snuffers: [['smokeEater', 3], ['ashSpear', 1]],
  ticks: [['emberTick', 1]],
  ashwing: [['ashwing', 1]],
  smiths: [['ashsmith', 2], ['ashSpear', 2], ['ashDwarf', 1.5], ['emberTick', 1.5]],
  stokers: [['hammerhorn', 1]],
  mouldHall: [['ashsmith', 2], ['ashSpear', 2], ['ashBow', 1], ['emberTick', 2], ['smokeEater', 0.6], ['hammerhorn', 0.3]],
  bellowsWave: [['ashSpear', 2], ['ashDwarf', 1.5], ['ashsmith', 1], ['emberTick', 2]],
  // Act V (floodWave: walked in by the tide at high water, world.js; holeRise: climbing out of a Breathing-hole, the seals)
  sunkenCrew: [['sunken', 4], ['harpooner', 2]],
  tideChoir: [['sunken', 3], ['harpooner', 1]],
  floodWave: [['sunken', 3]],
  hullSwarm: [['hullLouse', 1]],
  reefRocks: [['reefback', 1], ['hullLouse', 2]],
  strandBear: [['hullLouse', 2]],
  fallHunters: [['hullLouse', 2]],
  skuaFlock: [['skua', 1]],
  frozenCrew: [['sunken', 3], ['harpooner', 2], ['iceSinger', 0.6]],
  iceMixed: [['sunken', 2], ['hullLouse', 2], ['harpooner', 1], ['icemaw', 0.6], ['iceSinger', 0.6]],
  holeRise: [['sunken', 1]],
  // Act VI (the design's packs: where they lie is gen6's; a pack spot may say chores and burst)
  blackCrew: [['sunken', 4], ['lampbearer', 1.5]],
  shoreFaded: [['faded', 3], ['sunken', 1]],
  keelLice: [['hullLouse', 1]],
  poolHunter: [['icemaw', 1], ['hullLouse', 2]],
  heapLice: [['hullLouse', 1]],
  lures: [['falselight', 1]],
  gateFallen: [['gateFallen', 4], ['gateFallenBow', 2]],
  drownedWood: [['faded', 3], ['falselight', 1]],
  forgotten: [['faded', 4], ['lampbearer', 1]],
  stairCrew: [['sunken', 3], ['lampbearer', 1]],
  // Act VII (the design's packs: where they stand is gen7's)
  looters: [['looter', 5], ['goblinMarksman', 1.2], ['goblinShaman', 0.8]],
  hillWolves: [['hillWolf', 1]],
  // Act VIII, the Tindergrass (stage A: the plain's wolves stand in until the Order's own come, stage B)
  plainWolves: [['hillWolf', 1]],
  order: [['wakeful', 4], ['wakefulBow', 1.4], ['waker', 0.4]],
  orderRoad: [['wakeful', 3], ['drover', 0.7], ['wakefulBow', 1.2], ['waker', 0.6]],
  vigil: [['wakeful', 3], ['wakefulBow', 1.6], ['waker', 1], ['drover', 0.5]],
  ragnaCall: [['wakeful', 1]],
  // Act X (docs/act10-contract.md §5)
  floors: [['sfalangi', 3], ['akrida', 2.5], ['astritis', 0.8]],
  floorsCrows: [['kourouna', 1]],
  floorsMaids: [['anemiki', 1.6], ['sfalangi', 1.5], ['kourouna', 1]],
  gully: [['astritis', 1.4], ['sfalangi', 2], ['akrida', 2], ['kourouna', 0.8]],
  gullySons: [['drakopoulo', 0.5], ['drakoskylo', 2]],
  gullyMaids: [['anemiki', 1]],
  kyraCall: [['anemiki', 1]],
  drakosCall: [['drakoskylo', 1]],
  // Act XI (docs/act11-contract.md §5): the bosses' calls are spawned by ai.js by kind (masonCall, stoicheioCall), as Act X's
  reeds: [['kalamias', 1.4], ['karavida', 2], ['nychteri', 1.5]],
  reedsBats: [['nychteri', 1]],
  reedsShades: [['neroiskios', 1.5], ['karavida', 1.2]],
  bridge: [['petras', 0.8], ['karavida', 2], ['neroiskios', 1.2]],
  bridgeMoths: [['pyrgali', 1]],
  bridgeWeed: [['nerovourlo', 1.6], ['karavida', 1]],
  masonCall: [['kalamias', 1]],
  stoicheioCall: [['nerovourlo', 1]],
  // Act XII (docs/act12-contract.md §5): the band on the terraces and asleep in the fields, the Magpies; Winterfold's own
  almonds: [['koudounatos', 2], ['tragos', 1], ['alevras', 0.8]],
  almondsBirds: [['kissa', 1]],
  almondsBand: [['koudounatos', 1.5], ['tragos', 1], ['alevras', 0.6]],
  winterfold: [['chionolykos', 2], ['chionas', 0.7], ['nystalouda', 1]],
  winterfoldWolves: [['chionolykos', 1]],
  winterfoldMoths: [['nystalouda', 1]],
  choughs: [['chough', 1]],
  // Act IX: the host on the Ridge and in the Hollow
  kalli: [['snuffer', 4], ['kalliSling', 1.6], ['kalliCrone', 0.6]],
  kalliFire: [['snuffer', 5], ['kalliSling', 1]],
  kalliTroll: [['snuffer', 2.5], ['kalliSling', 1], ['kalliCrone', 0.5]],
  ridgeWolves: [['ridgeWolf', 1]],
  hollow: [['snuffer', 4], ['kalliSling', 1.4], ['kalliCrone', 0.9]],
  hollowBig: [['snuffer', 3], ['kalliSling', 1], ['kalliCrone', 0.8]],
  den: [['denBear', 1], ['hillWolf', 2]],
  shoreDen: [['denBear', 1], ['hillWolf', 2]],
  snowHunt: [['snowWorm', 2], ['hillWolf', 1.5]],
  icebound: [['rockRoller', 1], ['looter', 2]],
  slabs: [['rockScorpion', 1]],
  terrace: [['looter', 3], ['goblinMarksman', 2], ['rockScorpion', 2]],
  snowfield: [['hillWolf', 3], ['snowWorm', 1.5], ['chough', 2]],
  worksMixed: [['looter', 3], ['goblinMarksman', 2], ['rockScorpion', 2], ['chough', 1]]
};
// packs built around one creature: it comes first, exactly once (or the count given), and the rest are drawn without it
export const PACK_LEAD = { kalliTroll: ['pagano'], hollowBig: ['pagano'], weepDen: ['amberBear'], weepWeepers: ['rootwarden'], weepMourners: ['mourner'], heartWarden: ['rootwarden'], heartChoir: ['mourner', 'mourner'],
  ashLine: ['ashSpear'], snuffers: ['smokeEater', 'smokeEater'], smiths: ['ashsmith'], mouldHall: ['ashsmith'], bellowsWave: ['ashsmith'],
  tideChoir: ['iceSinger'], reefRocks: ['reefback'], strandBear: ['rimeBear'], fallHunters: ['icemaw'],
  blackCrew: ['lampbearer'], poolHunter: ['icemaw'],
  den: ['denBear'], shoreDen: ['denBear'], icebound: ['rockRoller'] };
// (Act VII's sleepers, the Den-bear in its den, the Icebound in their ice and the scorpions under their slabs, come with
// their rules at stage B: until then those packs stand awake; and the Snow-worm spits the Deepworm's acid until its slush)
// packs whose dead wait in disguise (Hollowed as dead trees and amber cocoons, the Ash-Fallen under the ash, the Sunken under
// the kelp and as ice at the rails, the Reefbacks as rocks) until the hero is close
export const PACK_DORMANT = { weepHollow: true, heartSleepers: true, ashLine: true, sunkenCrew: true, tideChoir: true, reefRocks: true, frozenCrew: true, blackCrew: true, gateFallen: true, forgotten: true, den: true, icebound: true, slabs: true, almondsBand: true };
// packs that stand in a line, the shields toward the hero (the Ash-Fallen still holding the battle line where they fell)
export const PACK_LINE = { ashLine: true };
// the kinds to spawn for a pack of n: the leads, then weighted picks of the rest (pick = rand.weighted)
export function packKinds(tag, n, pick) {
  const lead = PACK_LEAD[tag] || [], w = (PACKS[tag] || PACKS.goblins).filter(([k]) => !lead.includes(k));
  const out = lead.slice(0, n);
  while (out.length < n) out.push(pick(w.length ? w : PACKS[tag]));
  return out;
}
// beacon blessings: when a shard is laid on the beacon and another fire answers, the flame gives one of three, for good
export const BOONS = {
  1: [
    { id: 'ember', icon: 'flame', stats: { dmgPct: 12, critDmg: 10 } },
    { id: 'hearth', icon: 'shield', stats: { lifePct: 15, armorPct: 10 } },
    { id: 'north', icon: 'roll', stats: { move: 8, atkSpd: 6 } }
  ],
  2: [
    { id: 'forge', icon: 'fire', stats: { eliteDmg: 20, area: 10 } },
    { id: 'anvil', icon: 'shield', stats: { armorPct: 20, thorns: 40 } },
    { id: 'rune', icon: 'star', stats: { cdr: 8, resRegen: 20 } }
  ],
  3: [
    { id: 'amber', icon: 'potion', stats: { lifeOnHit: 15, regen: 10 } },
    { id: 'hart', icon: 'leap', stats: { crit: 5, move: 6 } },
    { id: 'root', icon: 'shield', stats: { block: 10, lifePct: 8 } }
  ],
  // the fire lit by hand: worth half again to a hero the crown never held (h.flags.unbound, see stats.js)
  4: [
    { id: 'wayfarer', icon: 'roll', stats: { move: 8, cdr: 10 } },
    { id: 'lantern', icon: 'star', stats: { crit: 6, critDmg: 25 } },
    { id: 'rest', icon: 'shield', stats: { lifePct: 15, regen: 15 } }
  ],
  // the lights of the sea: worth a quarter again to a hero who lit all four Name-stones (h.flags.remembered, stats.js)
  5: [
    { id: 'einar', icon: 'star', stats: { eliteDmg: 15, crit: 5 } },
    { id: 'tide', icon: 'roll', stats: { atkSpd: 8, resRegen: 15 } },
    { id: 'name', icon: 'shield', stats: { lifePct: 12, armorPct: 12 } }
  ],
  // her hearth: worth a quarter again to a hero who freed all seven of the Lost (h.flags.lostAll, stats.js)
  6: [
    { id: 'bearer', icon: 'fire', stats: { area: 12, dmgPct: 10 } },
    { id: 'word', icon: 'shield', stats: { lifePct: 12, lifeOnHit: 12 } },
    { id: 'shade', icon: 'star', stats: { cdr: 8, critDmg: 20 } }
  ],
  // the fire that wakes: worth a quarter again to a hero who has held all six lookouts on any difficulty (hero.fires, stats.js)
  7: [
    { id: 'thaw', icon: 'roll', stats: { atkSpd: 8, move: 6 } },
    { id: 'den', icon: 'shield', stats: { lifePct: 12, regen: 15 } },
    { id: 'sluice', icon: 'star', stats: { area: 12, cdr: 8 } }
  ],
  // Act VIII («Η φωτιά που κοιμάται»): x1.25 with the Seven Good Nights (gnAll, stats.js)
  8: [
    { id: 'ashlid', icon: 'shield', stats: { lifePct: 12, armorPct: 12 } },
    { id: 'smallfire', icon: 'flame', stats: { dmgPct: 10, area: 12 } },
    { id: 'morning', icon: 'star', stats: { cdr: 8, resRegen: 15 } }
  ],
  // Act IX («Οι Δώδεκα Νύχτες»): x1.25 once every sieve of the Ridge has been hung (sieves9All, stats.js)
  9: [
    { id: 'windbreak', icon: 'shield', stats: { armorPct: 12, regen: 15 } },
    { id: 'sieve', icon: 'star', stats: { crit: 5, critDmg: 20 } },
    { id: 'darkhole', icon: 'roll', stats: { move: 6, lifeOnHit: 12 } }
  ],
  // Act X («Το καταμεσήμερο»): x1.25 with the nine bowls of Milk and Honey (bowls10, stats.js)
  10: [
    { id: 'shade10', icon: 'shield', stats: { lifePct: 12, armorPct: 10 } },
    { id: 'milk10b', icon: 'flame', stats: { dmgPct: 10, resRegen: 12 } },
    { id: 'turn10', icon: 'star', stats: { cdr: 8, move: 6 } }
  ],
  // Act XI («Το δειλινό», docs/act11-contract.md §12): x1.25 with the Nine Waters called by their names (waters11, stats.js)
  11: [
    { id: 'shadow11b', icon: 'flame', stats: { dmgPct: 12, move: 4 } },
    { id: 'bread11b', icon: 'shield', stats: { lifePct: 12, resRegen: 10 } },
    { id: 'name11b', icon: 'star', stats: { cdr: 8, armorPct: 8 } }
  ],
  // Act XII («Το χάραμα», docs/act12-contract.md §12): x1.25 with the Nine Sleepyheads woken (naps12, stats.js)
  12: [
    { id: 'bell12b', icon: 'star', stats: { move: 6, cdr: 8 } },
    { id: 'mask12b', icon: 'flame', stats: { dmgPct: 12, armorPct: 6 } },
    { id: 'branch12b', icon: 'shield', stats: { lifePct: 12, resRegen: 10 } }
  ]
};
export const UNBOUND = 1.5;
export const REMEMBERED = 1.25;
// the Crown's Offers (Act IV altars): what each gift gives and takes while it is held (stats.js)
export const GIFTS = {
  throne: { armorPct: 25, lifePct: 10, move: -12 },
  forge: { dmgPct: 20, critDmg: 15, armorPct: -20 },
  unfading: { lifeOnHit: 15, regen: 15, atkSpd: -15 }
};
// timed hero buffs granted by the world (shrines live in world.js): seconds and what they do
export const BUFFS = { memory: { dur: 60, dmg: 0.12, move: 0.08 } };
export const BOON = Object.fromEntries(Object.values(BOONS).flat().map((b) => [b.id, b]));
// elite affixes
export const AFFIXES = ['fast', 'vampiric', 'molten', 'frozen', 'shielding', 'teleporter', 'thunder', 'horde', 'armored'];

// level curves
export const monsterHP = (L) => 22 + 7 * L + 0.8 * L * L;
export const monsterDmg = (L) => 2.6 + 1.5 * L + 0.055 * L * L;
export const xpToNext = (L) => Math.round(50 + 45 * Math.pow(L, 1.45));
export const monsterXP = (L) => 6 + 2.5 * L;
export const MAX_LEVEL = 50;
// after the last level the experience goes on into Mastery levels, each a little longer than the last (mastery.js)
export const mxpToNext = (m) => Math.round(xpToNext(MAX_LEVEL - 1) * (1 + 0.06 * m));

// ---------- items ----------
export const SLOTS = ['weapon', 'offhand', 'helm', 'chest', 'gloves', 'boots', 'amulet', 'ring1', 'ring2'];
export const RARITY = ['common', 'magic', 'rare', 'legendary'];
export const RARITY_COLOR = ['#d8d4cc', '#6aa0ff', '#f2d24a', '#ff8a2a'];
export const BASES = {
  sword: { slot: 'weapon', cls: 'warden', dmg: [0.85, 1.25], spd: 1.25, look: 'sword' },
  axe: { slot: 'weapon', cls: 'warden', dmg: [1.0, 1.4], spd: 1.1, look: 'axe' },
  mace: { slot: 'weapon', cls: 'warden', dmg: [1.15, 1.45], spd: 1.0, look: 'mace' },
  crossbow: { slot: 'weapon', cls: 'ranger', dmg: [0.9, 1.35], spd: 1.3, look: 'crossbow' },
  staff: { slot: 'weapon', cls: 'mage', dmg: [0.95, 1.35], spd: 1.15, look: 'staff' },
  shield: { slot: 'offhand', cls: 'warden', armor: 1.4, block: 0.12 },
  quiver: { slot: 'offhand', cls: 'ranger', armor: 0.3 },
  orb: { slot: 'offhand', cls: 'mage', armor: 0.3 },
  helm: { slot: 'helm', armor: 0.9 },
  chest: { slot: 'chest', armor: 1.6 },
  gloves: { slot: 'gloves', armor: 0.6 },
  boots: { slot: 'boots', armor: 0.7 },
  amulet: { slot: 'amulet' },
  ring: { slot: 'ring' }
};
// stat ranges per item level: [min,max] at ilvl 1 and growth per level
export const STATS = {
  main: { r: [4, 8], g: 1.6, slots: '*', w: 10 },
  vit: { r: [4, 8], g: 1.4, slots: '*', w: 9 },
  life: { r: [10, 22], g: 4, slots: '*', w: 7 },
  dmgPct: { r: [4, 8], g: 0.12, slots: 'weapon,amulet,ring,gloves,offhand', w: 6, pct: true },
  crit: { r: [1.5, 3], g: 0.05, slots: 'helm,gloves,amulet,ring,offhand', w: 6, pct: true, cap: 10 },
  critDmg: { r: [8, 16], g: 0.4, slots: 'gloves,amulet,ring,weapon', w: 6, pct: true },
  atkSpd: { r: [3, 6], g: 0.06, slots: 'gloves,amulet,ring,weapon', w: 5, pct: true, cap: 9 },
  armor: { r: [8, 16], g: 3, slots: 'helm,chest,gloves,boots,offhand', w: 7 },
  lifeOnHit: { r: [3, 6], g: 1.2, slots: 'weapon,gloves,amulet,ring', w: 4 },
  regen: { r: [1, 3], g: 0.6, slots: 'chest,helm,amulet,ring', w: 4 },
  move: { r: [4, 8], g: 0, slots: 'boots', w: 5, pct: true, cap: 12 },
  cdr: { r: [3, 6], g: 0.05, slots: 'helm,amulet,ring,gloves,offhand', w: 4, pct: true, cap: 10 },
  resRegen: { r: [6, 12], g: 0.1, slots: 'helm,amulet,ring,offhand,weapon', w: 4, pct: true },
  area: { r: [6, 12], g: 0.15, slots: 'chest,helm,amulet,ring,gloves', w: 4, pct: true },
  eliteDmg: { r: [5, 10], g: 0.12, slots: 'amulet,ring,offhand,weapon', w: 3, pct: true },
  gold: { r: [10, 25], g: 0.3, slots: 'amulet,ring,helm,boots', w: 3, pct: true },
  mf: { r: [8, 18], g: 0.25, slots: 'amulet,ring,helm,boots', w: 3, pct: true },
  thorns: { r: [10, 20], g: 3, slots: 'chest,offhand', w: 2 },
  skill: { r: [8, 14], g: 0.2, slots: 'helm,chest,offhand,weapon,amulet', w: 5, pct: true }
};
// legendary powers: id, slot, class (null = any), the numbers they use
export const LEGENDARIES = [
  { id: 'dawnblade', base: 'sword', cls: 'warden', v: 0.6, look: { blade: 0xffd8a0, glow: 0.7, rune: 0xff9a30 } },
  { id: 'cleaverOfAsh', base: 'axe', cls: 'warden', v: 0.35, look: { blade: 0x5a5250, glow: 0.6, rune: 0xff5a10 } },
  { id: 'lastBastion', base: 'shield', cls: 'warden', v: 0.25, look: { face: 0x8a1a1a, rim: 0xd8b860, glow: 0.8 } },
  { id: 'wolfmother', base: 'crossbow', cls: 'ranger', v: 0.5, look: { wood: 0x2a3a3a, blade: 0x9ad0ff, glow: 0.7 } },
  { id: 'windQuiver', base: 'quiver', cls: 'ranger', v: 1 },
  { id: 'evergreenBoots', base: 'boots', cls: 'ranger', v: 0.2 },
  { id: 'wayfarerStaff', base: 'staff', cls: 'mage', v: 2, look: { gem: 0xffa040, wood: 0x6a5a40 } },
  { id: 'winterOrb', base: 'orb', cls: 'mage', v: 1.5 },
  { id: 'stormRing', base: 'ring', cls: 'mage', v: 3 },
  { id: 'beaconAmulet', base: 'amulet', cls: null, v: 0.05 },
  { id: 'emberRing', base: 'ring', cls: null, v: 0.6 },
  { id: 'kingslayer', base: 'gloves', cls: null, v: 0.3 },
  { id: 'barrowCrown', base: 'helm', cls: null, v: 0.12 },
  { id: 'vampiricMail', base: 'chest', cls: null, v: 0.02 },
  { id: 'stoneborn', base: 'chest', cls: null, v: 0.2 },
  { id: 'swiftboots', base: 'boots', cls: null, v: 0.15 },
  // Act V: the bosses' own, never a random drop (drop: false; items.js gives them only when asked, LEG_FROM): the sea takes
  // no life from her (plunges, wash-outs); what she strikes is Revealed for 2 s
  { id: 'skerryShell', base: 'chest', cls: null, v: 1, drop: false },
  { id: 'einarLantern', base: 'amulet', cls: null, v: 2, drop: false },
  // Act VI: the Lure-bone (kills in her ring give back twice the light; a Drink, a snap or a Gnaw on her takes half) and
  // the Shade's Ring (her Cradle never under 1.5 m; her hits on the Shrouded outside light x0.5): light.js, combat.js
  { id: 'ketosLure', base: 'amulet', cls: null, v: 0.4, drop: false },
  { id: 'shadeRing', base: 'ring', cls: null, v: 1.5, drop: false },
  // Act VII's two, each from its boss's first fall (neither is killed). Kallisto's Claw: after 8 m run without stopping,
  // her next blow +50% and a 1 s Daze, once each 6 s; +8% attack speed (stats.js, combat.js, player.js). The Mountain's
  // Heart: a slide or a wash-out takes no life from her; +10% armour (combat.js, stats.js)
  { id: 'kallistoClaw', base: 'gloves', cls: null, v: 0.5, drop: false },
  { id: 'mountainHeart', base: 'chest', cls: null, v: 0.1, drop: false },
  // Act VIII's two, each from its boss's first fall (neither is killed). Blacksoles: fire on the ground (what carries a
  // burn: the Burn's lanes, the Forge's breath and vents, a fire's area) and the burning it leaves hurt her 30% less;
  // +10% move speed. The Vigil Ring: after 4 s without striking, her next blow is a certain critical (the pause pays);
  // +25% critical damage (stats.js, combat.js)
  { id: 'blacksoles', base: 'boots', cls: null, v: 0.3, drop: false },
  { id: 'vigilRing', base: 'ring', cls: null, v: 4, drop: false },
  // Act X's two (docs/act10-contract.md §12). The Lady's Kerchief: +10% move speed; after a dodge, 2 s of +20% damage.
  // The Water-keeper's Tally: +12% life; a boss's blow takes 8% less
  { id: 'kerchief', base: 'helm', cls: null, v: 0.2, drop: false },
  { id: 'tallyStick', base: 'ring', cls: null, v: 0.08, drop: false },
  // Act XI's two (docs/act11-contract.md §12; the game has an amulet base). The Master's Plumb-line: +10% armour; a blow on
  // a pinned foe deals 20% more. The Stoicheio's Scale: +12% life; after a dodge, 2 s of 15% less harm (stats.js the plain
  // numbers; combat.js and skills.js the rest, as the Kerchief's)
  { id: 'plumbLine', base: 'amulet', cls: null, v: 0.2, drop: false },
  { id: 'riverScale', base: 'chest', cls: null, v: 0.15, drop: false },
  // Act XII's two (docs/act12-contract.md §12). Argyris's Bells: +8% damage; a dodge dazes the foes within 4 m for half a second,
  // once each 6 s (skills.js). Winter's Cloak: +12% life; a blow that would take her under 30% leaves 3 s of 35% less harm,
  // once each 30 s (combat.js hurtHero)
  { id: 'bellBelt', base: 'amulet', cls: null, v: 0.5, drop: false },
  { id: 'winterCloak', base: 'chest', cls: null, v: 0.35, drop: false }
];
// a boss's first kill drops its own legendary (combat.js kill: by its def's legKey, else its kind)
export const LEG_FROM = { tower: 'skerryShell', skotos: 'einarLantern', ketos: 'ketosLure', shade: 'shadeRing', kallisto: 'kallistoClaw', kelados: 'mountainHeart', aithon: 'blacksoles', ragna: 'vigilRing', kyra: 'kerchief', drakos: 'tallyStick', mastoras: 'plumbLine', stoicheio: 'riverScale', arkouda: 'bellBelt', cheimonas: 'winterCloak' };
// the act's hazard row for a rule Acts V, VI and VII share (ZONES is world's: the act number is the caller's)
// Act VIII's rows: Act VII's (the Burn reads slide, slideFoe, slideElite), its creatures' life and blows raised after the
// first balance pass (docs/act8-briefs/reports/stageD.md: the Order's packs fell in a second or two to a hero at 52)
export const HAZ8 = HAZ7.map((r) => ({ ...r, hp: +(r.hp * 1.4).toFixed(2), dmg: +(r.dmg * 1.25).toFixed(2) }));
// Ragna's blows by difficulty (actors.js spawnMonster), on top of DIFFS' bossDmg: her harm is hundreds of small blows a fight
// (the Lesson's rings, the Rod, her students), twice Aithon's toll on Ash and Skotos with the same table (v26-balance.md)
export const RAGNA_DMG = [1, 1, 1, 1, 0.6, 0.55];
// her life on top of DIFFS' bossHp: on Skotos 12 runs of the warden class left her standing at 900 s in six (the ranger
// and the mage 7-8 minutes); her moves keep a melee hero walking more than any other boss (v26-balance.md, section 5)
export const RAGNA_HP = [1, 1, 1, 1, 1, 0.8];
// Act IX's rows (docs/act9-design.md): Act VIII's as measured, to be moved by the act's own balance pass. The wind's own
// columns: the hero's drift in a gust (m/s) and how much farther a shot carries downwind (and falls short upwind)
// (cold, frost: the Cold's columns as Act V's rows have them; sieve: the seconds a hung sieve holds the host counting)
// (hp, dmg: raised after the first balance pass, docs/act9-briefs/reports/stageA-E.md: at 55 the host's packs fell in a
// second or two and took a twentieth of her life)
export const HAZ9 = HAZ8.map((r, i) => ({ ...r, hp: +(r.hp * 1.5).toFixed(2), dmg: +(r.dmg * 1.2).toFixed(2), drift: [1.0, 1.5, 1.5, 1.7, 1.9, 2.1][i], carry: 0.3, sieve: [10, 8, 8, 7, 6, 6][i], cold: [0.8, 1, 1, 1.15, 1.3, 1.45][i], frost: [2.5, 5, 5, 6, 7, 8][i] }));
// Act X's rows: measured on Act VIII's x1.35 life and x1.18 blows (the Act IX it was first built on), then x1.12 and
// x1.1 (docs/act10-contract.md §1): kept so, from Act VIII's rows (this Act IX's wind and cold columns are its own).
// Its two bosses' blows by difficulty, Wanderer gentler
export const HAZ10 = HAZ8.map((r) => { const hp = +(r.hp * 1.35).toFixed(2), dmg = +(r.dmg * 1.18).toFixed(2); return { ...r, hp: +(hp * 1.12).toFixed(2), dmg: +(dmg * 1.1).toFixed(2) }; });
export const BOSS10_DMG = [0.75, 1, 1, 1, 1, 1];
// Act XI's rows: Act X's as built, its creatures' life x1.1 and blows x1.08 (docs/act11-contract.md §1, first pass), and
// its two bosses' blows by difficulty, Wanderer gentler
export const HAZ11 = HAZ10.map((r) => ({ ...r, hp: +(r.hp * 1.1).toFixed(2), dmg: +(r.dmg * 1.08).toFixed(2) }));
// (stage E, the bot: on Warden the two came out gentler than Act X's pair, her lowest life 77-91% against 30-76%, while
// on Hero and Nightmare they matched them; Warden's blows x1.2)
export const BOSS11_DMG = [0.75, 1.2, 1, 1, 1, 1];
// Act XII's rows: Act XI's as built, its creatures' life x1.2 and blows x1.25 (the bot, first pass at x1.08 and x1.06: a Mage
// walked the Terraces untouched), on Wanderer as Act XI's; its two bosses' own blows by difficulty, as Act XI's (§1)
export const HAZ12 = HAZ11.map((r, d) => ({ ...r, hp: +(r.hp * (d ? 1.2 : 1)).toFixed(2), dmg: +(r.dmg * (d ? 1.25 : 1)).toFixed(2) }));
export const BOSS12_DMG = [0.75, 1.2, 1, 1, 1, 1];
export const HAZ_ACT = { 5: HAZ5, 6: HAZ6, 7: HAZ7, 8: HAZ8, 9: HAZ9, 10: HAZ10, 11: HAZ11, 12: HAZ12 };
export const actHaz = (act, diff) => { const H = HAZ_ACT[act] || HAZ5; return H[diff ?? 1] || H[1]; };
// a zone object's own act for those rows (world.js sets z.act5 / z.act6 / z.act7 as it dresses the zone), 0 before Act V
// (Act XI's: world11 act11Zone sets z.act11)
// (Act XII's: world12 act12Zone sets z.act12)
export const zoneAct = (z) => (z?.act12 ? 12 : z?.act11 ? 11 : z?.act10 ? 10 : z?.act9 ? 9 : z?.act8 ? 8 : z?.act7 ? 7 : z?.act6 ? 6 : z?.act5 ? 5 : 0);
export const POTION = { cd: 18, heal: 0.6 };
export const INV_SIZE = 32;
export const STASH_SIZE = 48;
