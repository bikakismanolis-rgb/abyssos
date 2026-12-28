// Drowsiness (Act XII, docs/act12-contract.md §8): a meter on this page's own hero, 0 to 100, in the act's two zones until the
// act is done. It is the Cold's shape (cold.js) with a softer hand:
// - In: napAdd12(v), every gain times NAP12.k[diff]: a Drowsemoth's touch (its def.nap), Winter's blanket, breath and hush
//   (ai.js, o.nap on the blow; world12's hush), a laden fir's snow on her, and in Winterfold a slow drift of its own.
// - Out: a ring of her bells -NAP12.ring at once; by an open almond tree or a fire NAP12.warm a second; elsewhere, out of the
//   drift, NAP12.out a second.
// - At 100 she nods off: no step and no act for NAP12.nod s, the lids close (style.css #lids). A blow wakes her at once, and so
//   does a dodge: the bells. Then it stands at NAP12.after.
// For the HUD: nap12 { v, nod, dir }, bus 'nap12' (state) on each change: 'none', 'drowsy' (from 60), 'nod'.
import { G, later } from './state.js';
import { emit, on } from '../ui/bus.js';
import Audio from '../audio/audio.js';
import { t } from '../i18n/i18n.js';
import { clamp } from '../core/util.js';

export const NAP12 = { ring: 35, moth: 16, blanket: 40, hush: 16, breath: 15, fir: 12, drift: 1.4, out: 5, warm: 22, nod: 1.2, after: 25, k: [0.6, 1, 1, 1.1, 1.2, 1.3], low: 60 };
export const nap12 = { v: 0, nod: 0, dir: 0, state: 'none' };
export const napZone12 = () => !!G.zone?.act12 && !G.hero?.flags?.act12;
const settle = () => { const s = nap12.nod > 0 ? 'nod' : nap12.v >= NAP12.low ? 'drowsy' : 'none'; if (s !== nap12.state) { nap12.state = s; emit('nap12', s); } };
export function resetNap12() { nap12.v = 0; nap12.nod = 0; nap12.dir = 0; settle(); }
export function napAdd12(v) {
  const pl = G.player; if (!v || !pl || pl.dead || !napZone12() || nap12.nod > 0) return 0;
  if (v > 0) v *= NAP12.k[G.hero.diff] ?? 1;
  const v0 = nap12.v; nap12.v = clamp(v0 + v, 0, 100);
  if (v > 2 && nap12.v >= 30) { const F = G.hero.flags; if (!F.napSeen12) { F.napSeen12 = true; later(0.3, () => emit('toast', t('nap12.first'), 'quest')); } }
  if (nap12.v >= 100) nod(pl);
  settle();
  return nap12.v - v0;
}
// a blow that lands on her (combat.js hurtHero): asleep it wakes her, whatever it is; awake it brings what it carries
export function napHit12(v) { if (nap12.nod > 0) wake12(); else if (v) napAdd12(v); }
function nod(pl) {
  nap12.nod = NAP12.nod; nap12.v = 100;
  // (her own act, whatever it was, is let go; this one holds her: no step, no skill. A dodge clears it, skills.js; a blow, napHit12)
  pl.act = { name: 'nod12', t: 0, dur: NAP12.nod, ev: [], clip: NAP12.nod, move: 0, st: 0, update() { if (!napZone12()) wake12(); }, end() { wake12(); } };
  pl.avatar?.play('kneel', 1); Audio.sfx('yawn12', { vol: 0.8 }); emit('nod12', true);
}
export function wake12() {
  const pl = G.player; if (!(nap12.nod > 0)) return;
  nap12.nod = 0; nap12.v = Math.min(nap12.v, NAP12.after); if (pl?.act?.name === 'nod12') { pl.act = null; pl.avatar?.anim?.stop?.(0.15); }
  emit('nod12', false); settle();
}
// every frame in the act's zones (world12): w { warm: by an open tree or a fire, drift: the zone's own, hush: in his hush }
export function napTick12(dt, w = {}) {
  const pl = G.player; if (!pl || pl.dead || !napZone12()) { if (nap12.v || nap12.nod) resetNap12(); return; }
  if (nap12.nod > 0) { nap12.nod = Math.max(0.001, nap12.nod - dt); if (pl.act?.name !== 'nod12') wake12(); return; }
  const v0 = nap12.v;
  if (w.hush) napAdd12(NAP12.hush * dt); else if (w.warm) nap12.v -= NAP12.warm * dt; else if (w.drift) napAdd12(NAP12.drift * dt); else nap12.v -= NAP12.out * dt;
  nap12.v = clamp(nap12.v, 0, 100); const d = nap12.v - v0; nap12.dir = d > 1e-4 ? 1 : d < -1e-4 ? -1 : 0; settle();
}
on('zoneEnter', (id, z) => { if (!z?.act12) resetNap12(); });
on('respawn', () => resetNap12());
if (import.meta.env?.DEV && typeof window !== 'undefined') window.__nap12 = { nap12, NAP12, napAdd12, resetNap12, wake12 };
