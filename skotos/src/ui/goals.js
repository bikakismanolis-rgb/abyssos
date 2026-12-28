// Where the quest star points after Act V (hud.js questGoal has the acts before): for each quest from 31 on, the zone it is
// done in and the place there, nearest first; in any other zone the next way toward that one. What it is not sure of it does
// not point at: null, no star.
import { G } from '../game/state.js';

// the ways between the zones, as the exits run (each both ways); the one taken is this zone's own exit, if it is there yet
const WAYS = [['town', 'forest'], ['town', 'pass'], ['town', 'weep'], ['town', 'ashfield'], ['forest', 'crypt'], ['pass', 'halls'], ['weep', 'heart'], ['ashfield', 'forge'], ['ashfield', 'coast'], ['coast', 'farlight'],
  ['farlight', 'drained'], ['drained', 'bottom'], ['pass', 'thaw'], ['thaw', 'tarn'], ['town', 'tinder'], ['tinder', 'vigil'], ['town', 'ridge'], ['ridge', 'hollow'], ['town', 'floors'], ['floors', 'gully'], ['town', 'reeds'], ['reeds', 'bridge'], ['town', 'almonds'], ['almonds', 'winterfold']];
function nextTo(from, to) {
  const was = new Map([[from, null]]), line = [from];
  while (line.length) {
    const a = line.shift(); if (a === to) { let b = to; while (was.get(b) !== from) b = was.get(b); return b; }
    for (const [p, q] of WAYS) for (const [x, y] of [[p, q], [q, p]]) if (x === a && !was.has(y)) { was.set(y, a); line.push(y); }
  }
  return null;
}
const near = (list) => { const pl = G.player; let best = null, bd = 1e9; for (const s of list) { if (!s || s.x == null) continue; const d = Math.hypot(s.x - pl.x, s.z - pl.z); if (d < bd) { bd = d; best = s; } } return best; };
// the nearest thing of these kinds still to be done: a touch open to the hand, or one whose own flag is not yet set
const todo = (z, F, kinds, flag) => near(z.interact.filter((it) => kinds.includes(it.kind) && (flag ? !F[flag + it.k] : !it.used)));
const who = (z, npc) => z.interact.find((it) => it.kind === 'npc' && it.npc === npc) || null;
const S = (z) => z.L.spots;

// quest: [zone, the place in it (z, flags)]; no place: getting there is the quest
const GOALS = {
  32: ['town', (z) => who(z, 'tamarisk') || S(z).npcs.wayfarer],
  33: ['farlight', (z, F) => (F.coal6 ? z.L.exits.find((e) => e.to === 'drained') : todo(z, F, ['coal6']) || who(z, 'selna'))],
  34: ['drained', (z, F) => (F.teach6 ? todo(z, F, ['hearth6'], 'hearth6_') : who(z, 'glaukos')) || who(z, 'glaukos')],
  35: ['drained', (z) => S(z).mere], 36: ['bottom', (z, F) => todo(z, F, ['blackLamp', 'keyxGive'], 'blackLamp')], 37: ['bottom', (z) => S(z).hearth?.ring],
  38: ['bottom', (z, F) => (F.herFire ? z.L.exits.find((e) => e.to === 'town') : todo(z, F, ['firstFire']) || S(z).hearth?.ring)],
  40: ['town', (z) => who(z, 'smith')], 41: ['thaw', (z, F) => todo(z, F, ['weir7'], 'weir')], 42: ['thaw', (z) => S(z).arena], 43: ['tarn'],
  44: ['tarn', (z, F) => todo(z, F, ['winch7'], 'winch')], 45: ['tarn', (z) => S(z).seat], 46: [(F) => (F.lakeLet ? 'town' : 'tarn'), (z, F) => (z.id === 'tarn' ? todo(z, F, ['lever7']) : null)],
  48: ['tinder'], 49: ['tinder', (z, F) => todo(z, F, ['hearth8'], 'ember')], 50: ['tinder', (z) => S(z).arena], 51: ['vigil'], 52: ['vigil', (z, F) => todo(z, F, ['bank8'], 'bank')], 53: ['vigil', (z) => (G.flame8Bare ? S(z).flame : S(z).arena)], 54: ['vigil', (z) => S(z).flame],
  56: ['ridge'], 57: ['ridge', (z, F) => todo(z, F, ['fire9'], 'break9_')], 58: ['ridge', (z) => S(z).arena], 59: ['hollow'], 60: ['hollow', (z, F) => todo(z, F, ['crack9'], 'crack')], 61: ['hollow', (z) => (G.great9Bare ? S(z).great : S(z).arena)], 62: ['hollow', (z) => S(z).nest],
  64: ['town', (z) => who(z, 'healer')], 65: ['floors'], 66: ['floors', (z, F) => todo(z, F, ['kerchief10'], 'dance')], 67: ['floors', (z) => S(z).arena], 68: ['gully'], 69: ['gully', (z, F) => todo(z, F, ['dam10'], 'dam')], 70: ['gully', (z) => (G.great10Bare ? S(z).greatDam : S(z).arena)],
  72: ['town', (z) => who(z, 'smith')], 73: ['reeds'], 74: ['reeds', (z, F) => todo(z, F, ['post11'], 'post11_')], 75: ['reeds', (z) => S(z).arena], 76: ['bridge'], 77: ['bridge', (z, F) => todo(z, F, ['pier11'], 'pier11_')], 78: ['bridge', (z) => (G.name11Bare ? S(z).nameStone : S(z).arena)],
  80: ['town', (z) => who(z, 'healer')], 81: ['almonds'],
  // (a field: its nearest young tree still bare, then the old one)
  82: ['almonds', (z, F) => { const it = near((z.act12?.fields || []).filter((f) => !F['field12_' + f.k])); return it ? near(it.young.filter((q) => !q.on)) || it : null; }],
  83: ['almonds', (z) => S(z).arena], 84: ['winterfold'], 85: ['winterfold', (z, F) => todo(z, F, ['herald12'], 'wake12_')], 86: ['winterfold', (z) => S(z).arena]
};
export function laterGoal(z, q, F) {
  // (an act done: in Whitecliff Isarn, who has the Shadow Gates; elsewhere nothing calls)
  const row = GOALS[q]; if (!row) return z.id === 'town' ? S(z).npcs?.wayfarer || null : null;
  const to = typeof row[0] === 'function' ? row[0](F) : row[0];
  if (z.id === to) return row[1]?.(z, F) || null;
  const via = nextTo(z.id, to); return (via && z.L.exits.find((e) => e.to === via)) || null;
}
