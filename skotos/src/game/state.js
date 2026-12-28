// Global runtime state. The hero record is what gets saved; everything else is rebuilt.
import { SAVE_FMT } from './data.js';
export const G = {
  mode: 'boot',        // boot | title | play | cine
  panel: null,         // open UI panel name, game pauses while set (except dialog)
  time: 0, slow: 1, slowT: 0, hitstop: 0,
  hero: null,          // saved hero record
  player: null,        // the hero's Actor
  stats: null,         // computed stats
  zone: null, zones: {},
  actors: [], projs: [], areas: [], pickups: [], timers: [],
  combo: { n: 0, t: 0 },
  settings: { music: 0.55, sfx: 0.8, quality: -1, lang: 'el', vibrate: true, numbers: true, flicker: false },
  save: null,          // { heroes: [], settings, last }
  nextId: 1,
  flags: {},           // per-session flags (not saved)
  bossActor: null,
  gate: null           // shadow gate run state
};
export const uid = () => G.nextId++;
export function later(sec, fn) { G.timers.push({ t: sec, fn }); }
// a zone's own boss of that kind standing in it, not yet laid to rest: `fighting`, one awake (it keeps its life over her fall,
// and over her leaving: what its fight has laid stays as it was); `standing`, also an echo called and not yet roused, whose
// things wait as its rise laid them (the acts' entries, world.js and world10-12)
export const standing = (z, kind) => { const b = z?.boss; return !!(b && b.kind === kind && !b.dead && !b.removed); };
export const fighting = (z, kind) => standing(z, kind) && !!z.boss.awake;
export function vibrate(ms) { if (G.settings.vibrate && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* ignored */ } }

export function newHero(cls, diff) {
  return {
    id: 'h' + Date.now().toString(36), cls, level: 1, xp: 0, gold: 40, diff,
    skills: {}, points: 0,
    inv: new Array(32).fill(null), equip: {}, stash: new Array(48).fill(null),
    quest: 0, flags: {}, wps: ['town'], act1: -1, act2: -1, act3: -1, act4: -1, act5: -1, act6: -1, act7: -1, act8: -1, act9: -1, act10: -1, act11: -1, act12: -1, gateBest: 0, gateFound: 0, boons: [], fmt: SAVE_FMT,
    stats: { kills: 0, deaths: 0, time: 0, legs: 0, elites: 0 },
    created: Date.now(), played: Date.now()
  };
}
