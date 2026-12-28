// Act XII's browser tests (Playwright, headless): BASE=http://localhost:5321/ node tools/act12.mjs <name> [outdir]
// (docs/act12-contract.md §14. &sim=6 as Act XI's; GL=d3d11 in the environment draws on the graphics card, the default is the
// software renderer. A wait is on a condition or on the game's own clock (window.__gwait, __gwhen), never this script's)
//   almonds    the Almond Terraces load: three sleeping fields of five trees, five Sleepyheads, the Dancing Ground's drum and
//              mirror waiting, Morfo at her fire; the act's rows and every key the contract names; packs wake; pictures
//   winterfold Winterfold loads: three folds with a herald asleep in each, the laden firs, the flock, four Sleepyheads, the
//              Yard's two bare trees, Argyris and Morfo; packs wake; pictures
//   path       the Almond Path is in Whitecliff from the hook on (absent before), takes her to the Terraces and back; the way
//              up is shut until the Bear rests, then takes her to Winterfold and back down
//   bells      a dodge rings the belt (none without it): it opens a field's young tree, wakes a sleeping Bell-man in earshot,
//              cracks a Snowman's packed snow (little hurt before, more after), takes her drowsiness down
//   firs       a ring by a laden fir: told, then its snow strikes and dazes a foe under it, and her if she stays; bare a while
//   mask       a while without a blow and it is down on her face: a Bell-man looks through her till she is close; her first
//              blow from behind it is heavier, and takes it off; a Magpie is not fooled, cries, and it is off
//   nap        Drowsiness: a Drowsemoth's touch and Winterfold's own drift bring it, the bells and an open tree take it; full,
//              she nods off (no step), a blow or a dodge wakes her
//   band       struck down, a Bell-man loses his mask, stands up and runs home: no body; the Goat-mask runs into a wall
//   fields     the three fields woken (four rings and the old tree each): the quest counts, each a place to wake, the meadow
//              up; the band asleep there wakes; all three: quest 83
//   heralds    the three heralds woken: a dream each, the quest counts; all three: Winter's voice, quest 86
//   sleepy     the Nine Sleepyheads: shut without the bells; all nine woken: naps12
//   bear       the Bear: held back until the three fields are awake; the drum at 66%, the mirror at 33%, each stops him; the
//              bells put him out of step; his moves; at his floor the mask is bare; taken, Argyris kneels there, Morfo comes
//              to him, the way up is open, his legendary falls
//   winter     Old Winter: held back until the three sleepers are up; the yard's trees at 66% and 33%, three rings open one,
//              each stops him; his moves; in his hush no bell rings; at his floor the branch (86b): given, he sees it
//   fall       she falls in Old Winter's last phase and gets up: the fight is where she left it (a boss keeps its life, the
//              game's rule): the tree she rang open is open, the second still ready; and fallen again at his floor, the branch is
//              still hers to give; the same with the Bear's drum, mirror and mask (an outdir ending in W or B: one of the two)
//   panels12   the act's places on the waypoint panel, its blessing's three cards, its two legendaries' words, at a phone's size
//   play12     the whole act with its story on, from the hook to the act's panel, the blessing and Halda at home
//   echo12     after the act: spring on the Terraces, no Bell-man in the packs, no drowsiness, no mask; the two echoes rise,
//              fight, rest, and the fights' things are put back
//   wake       Continue wakes her on the Terraces and at Winterfold where she saved, with what she did kept
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const [, , name = 'almonds', out = (process.env.TMP || process.env.TEMP || '/tmp') + '/act12'] = process.argv, BASE = process.env.BASE || 'http://localhost:5321/';
require('node:fs').mkdirSync(out, { recursive: true });
const GLA = process.env.GL === 'd3d11' ? ['--use-gl=angle', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ args: [...GLA, '--autoplay-policy=no-user-gesture-required'] });
const pg = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
const SIM = process.env.SIM ?? '6';
// the page's side of the act (installed by open, the moment the zone is up): what the page says (its toasts, the lines spoken,
// the bus's words of the act), the game's own clock to wait on, a dodge of hers, a foe put down where a test wants it
async function install12() {
  const B = await import('/src/ui/bus.js'), I = await import('/src/i18n/i18n.js'), Sk = await import('/src/game/skills.js');
  window.__I = I; window.__C = await import('/src/game/combat.js'); window.__W12 = await import('/src/game/world12.js'); window.__N = await import('/src/game/drowse12.js');
  const G = window.__G, R = window.__rec12 = { toasts: [], lines: [], hurt: [], ev: {}, stop: [] };
  B.on('toast', (m) => R.toasts.push(String(m)));
  B.on('dialog', (d) => { for (const l of d?.lines || []) R.lines.push(Array.isArray(l) ? l[0] : l); });
  B.on('say', (k) => R.lines.push(Array.isArray(k) ? k[0] : k));
  B.on('hurt', (f) => R.hurt.push({ f, t: G.time }));
  for (const k of ['ring12', 'bloom12', 'tree12', 'fir12', 'cry12', 'mask12', 'nod12', 'nap12', 'field12', 'herald12', 'sleepy12', 'rungBoss12', 'arkoudaReady', 'arkoudaFloor', 'cheimonasTreeReady', 'cheimonasTree', 'cheimonasFloor', 'hush12', 'bearUndone12', 'bossRest', 'bossIntro', 'packed12Hit', 'loud'])
    B.on(k, (...a) => { (R.ev[k] ||= []).push({ t: G.time, k: typeof a[0] === 'object' ? a[0]?.k ?? a[0]?.kind ?? null : a[0], n: typeof a[2] === 'number' ? a[2] : null, m: typeof a[1] === 'number' || typeof a[1] === 'string' ? a[1] : null }); });
  for (const k of ['arkoudaStop', 'cheimonasTree']) B.on(k, (n) => { const b = G.zone?.boss, e = { ev: k, k: n, dazed: b ? +(b.dazed || 0).toFixed(2) : null, t: G.time }; R.stop.push(e); window.__gwait(0.2).then(() => { e.dazed2 = b ? +(b.dazed || 0).toFixed(2) : null; e.taken = b?.dmgTaken ?? null; }); });
  window.__said = (key) => R.lines.includes(key) || R.toasts.some((s) => s === I.t(key) || (I.has(key + '.r') && s === I.t(key + '.r')) || (I.has(key + '.m') && s === I.t(key + '.m')));
  window.__toast = (key, ...a) => ({ has: I.has(key), shown: R.toasts.includes(I.t(key, ...a)) });
  window.__gwait = (sec, cap = 60000) => new Promise((ok) => { const t1 = G.time + sec, w = performance.now(); const f = () => (G.time >= t1 || performance.now() - w > cap ? ok(G.time >= t1) : setTimeout(f, 8)); f(); });
  window.__gwhen = (fn, sec = 10, cap = 120000) => new Promise((ok) => { const t1 = G.time + sec, w = performance.now(); const f = () => { let r = null; try { r = fn(); } catch (e) { r = null; } if (r) return ok(r); if (G.time >= t1 || performance.now() - w > cap) return ok(null); setTimeout(f, 8); }; f(); });
  setInterval(() => { const pl = G?.player; if (window.__ifr && pl && !pl.dead) pl.iframes = Math.max(pl.iframes || 0, 2); }, 40);
  // she stands at (x, z), nothing in her hands; and a dodge of hers where she stands (whatever kind her class has), its ring waited for
  window.__at = (x, z, r = 3) => { const p = G.zone.map.nearestFloor(x, z, r) || { x, z }; Object.assign(G.player, { x: p.x, z: p.z, act: null, kx: 0, kz: 0, blows: 0 }); return p; };
  window.__dodge = async () => { const pl = G.player, n0 = (R.ev.ring12 || []).length, at = { x: pl.x, z: pl.z }; pl.dodgeCd = 0; if (pl.act && pl.act.name !== 'nod12') pl.act = null; Sk.dodge({}); const ok = await window.__gwhen(() => (R.ev.ring12 || []).length > n0, 1.2); return { rung: !!ok, d: +Math.hypot(pl.x - at.x, pl.z - at.z).toFixed(1) }; };
  window.__ringAt = (x, z) => window.__W12.ring12(x, z, G.player);
  window.__foe = (kind, x, z, o = {}) => { const zn = G.zone, f = zn.map.nearestFloor(x, z, 3), m = window.__act12.spawnMonster(kind, f.x, f.z, { level: o.level ?? zn.level, dormant: !!o.dormant }); m.aggro = o.aggro ?? true; G.actors.push(m); return m; };
  // an open place: walkable floor in a round of r about it, far from the act's things, the camp and the arena (o.fir: how far from a fir)
  window.__open = (o = {}) => {
    const z = G.zone, m = z.map, L = z.L, S = L.spots, r = o.r ?? 7, keep = [...(S.naps || []), ...(S.folds || []), ...(S.fields || []), ...(S.almonds || []), S.hut, S.fire, S.waypoint].filter(Boolean);
    for (let q = 3; q < 130; q += 2) for (let i = 0; i < 36; i++) {
      const g = (i / 36) * 6.2832, x = (o.x ?? L.start.x) + Math.sin(g) * q, zz = (o.z ?? L.start.z) + Math.cos(g) * q; if (!m.walkable(x, zz)) continue;
      if (keep.some((k) => Math.hypot(k.x - x, k.z - zz) < (k.r || 0) + r + 2) || (S.firs || []).some((k) => Math.hypot(k.x - x, k.z - zz) < (o.fir ?? 7)) || Math.hypot(S.camp.x - x, S.camp.z - zz) < 14 || Math.hypot(S.arena.x - x, S.arena.z - zz) < S.arena.r + 9) continue;
      let good = true; for (let a = 0; a < 12 && good; a++) for (let u = 1; u <= r && good; u += 1) if (!m.walkable(x + Math.sin(a * 0.5236) * u, zz + Math.cos(a * 0.5236) * u)) good = false;
      if (good) return { x, z: zz };
    }
    return null;
  };
}
// (the dev server now and then drops a kept-alive connection as the page asks again: the same address once more)
const go = async (url) => { for (let i = 0; ; i++) { try { return await pg.goto(url, { waitUntil: 'load', timeout: 180000 }); } catch (e) { if (i >= 3 || !/net::ERR_/.test(String(e))) throw e; await pg.waitForTimeout(1500); } } };
const open = async (q) => {
  if (SIM !== '0' && !/[?&]sim=/.test(q)) q += '&sim=' + SIM; await go(BASE + '?' + q); await pg.waitForFunction(() => window.__ready, null, { timeout: 180000 });
  const want = (/auto=(\w+)/.exec(q) || [])[1]; await pg.waitForFunction((w) => window.__G?.zone && window.__G.player && (!w || window.__G.zone.id === w), want, { timeout: 180000 });
  await pg.evaluate(install12); await pg.waitForTimeout(900);
  // (dialogs step on by themselves, her life is kept up; __tank, the boss tests: she is given a million, a frame can hold two blows)
  await pg.evaluate(async () => { const H = await import('/src/ui/hud.js'); clearInterval(window.__dlg); window.__dlg = setInterval(() => { try { if (H.dialogOpen()) H.advanceDialog(); } catch (e) {} }, 250); clearInterval(window.__imm); window.__imm = setInterval(() => { const pl = window.__G?.player; if (window.__immortal && pl && !pl.dead) { if (window.__tank && pl.hpMax < 1e6) pl.hpMax = 1e6; if (pl.hp < pl.hpMax * 0.5) pl.hp = pl.hpMax; } }, 50); });
};
const ev = (f, a) => pg.evaluate(f, a);
const beats = [], beat = (b, ok, info) => beats.push({ b, ok: !!ok, ...(info ? { info } : {}) });
const until = async (f, a, ms = 60000, step = 250) => { const t0 = Date.now(); for (;;) { const r = await ev(f, a).catch(() => null); if (r) return r; if (Date.now() - t0 > ms) return null; await pg.waitForTimeout(step); } };
const gwait = (sec, cap = 60000) => ev(([s, c]) => window.__gwait(s, c), [sec, cap]);
const W = (f, a, ms = 120000) => pg.waitForFunction(f, a, { timeout: ms }).then(() => true).catch(() => false);
const calm = () => W(() => window.__G.mode === 'play' && !window.__G.panel && !document.querySelector('#dialog:not([hidden])'), null, 60000);
const shot = (n) => pg.screenshot({ path: out + '/' + n + '.png' });
const qtext = () => ev(async () => (await import('/src/game/story.js')).questText());
// a hero who has done Acts VII-XI (act11.mjs's, then Act XI's own flags), and the act's own as far as each test needs: AL on
// the Terraces with the bells, WF at Winterfold with the fields awake and the Bear at rest, ALL after the act
const F9 = 'act7,act8,act9,aithonRest,ember1,ember2,ember3,bank1,bank2,bank3,ragnaRest,flameWoken,call8,home8,call9,wind9,fire9_1,fire9_2,fire9_3,break9_1,break9_2,break9_3,mandraRest,crack1,crack2,crack3,chiefRest,dark9,home9';
const F11 = F9 + ',call10,milk10,dance1,dance2,dance3,kyraRest,tricks10,dam1,dam2,dam3,drakosRest,act10,home10,call11,asta11,post11_1,post11_2,post11_3,masonRest,pier11_1,pier11_2,pier11_3,riverRest,act11,home11';
const AL = F11 + ',call12,bells12', FD = AL + ',morfo12,mask12,field12_1,field12_2,field12_3', WF = FD + ',bearRest', HR = WF + ',camp12,wake12_1,wake12_2,wake12_3,dream12_1,dream12_2,dream12_3', ALL = HR + ',winterRest,act12,home12';
const FOES = ['koudounatos', 'tragos', 'alevras', 'kissa', 'chionolykos', 'chionas', 'nystalouda', 'arkouda', 'cheimonas'];
// every key the contract names (§3-12)
const KEYS = ['zone.almonds', 'zone.almonds.s', 'zone.winterfold', 'zone.winterfold.s', 'wp.almonds', 'wp.winterfold', 'exit.almonds', 'exit.winterfold', 'd.foldShut',
  'field12.wake', 'field12.tree', 'field12.ready', 'field12.done', 'field12.all', 'herald12.wake.1', 'herald12.wake.2', 'herald12.wake.3', 'herald12.done', 'herald12.all', 'sleepy12.wake', 'sleepy12.shut', 'drum12.beat', 'drum12.ready', 'mirror12.show', 'mirror12.ready', 'maskK.take', 'maskK.bare', 'branchK.give', 'branchK.bare', 'tree12.ready', 'tree12.done',
  'bell12.first', 'fir12.first', 'mask12.first', 'mask12.hit', 'mask12.bird', 'nap12.first', 'hush12.first', 'snowman12.first', 'snowman12.crack', 'hud.rung12', 'hud.packed12', 'q.naps', 'q.napsAll', 'q.napsHint', 'q.bearRest', 'q.winterRest',
  ...[1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap((k) => ['sleepy12.name.' + k, 'sleepy12.say.' + k]), ...[1, 2, 3, 4, 5, 6, 7].map((k) => 'mummer12.' + k), ...FOES.map((k) => 'mon.' + k), 'mon.arkouda.t', 'mon.cheimonas.t', 'echo.arkouda', 'echo.cheimonas', 'echo.rise12', 'echo.done12',
  'leg.bellBelt', 'leg.bellBelt.d', 'leg.winterCloak', 'leg.winterCloak.d', 'boon.h12', ...['bell12b', 'mask12b', 'branch12b'].flatMap((b) => ['boon.' + b, 'boon.' + b + '.d', 'boon.' + b + '.du', 'boon.' + b + '.q']),
  ...[80, 81, 82, 83, 84, 85, 86, 87].map((q) => 'q.' + q), 'q.83b', 'q.86b', 'act12.done', 'act12.sub', 'act12.next', 'game.sub12', 'd.hook12', ...[1, 2, 3, 4, 5].map((i) => 'd.elianthe12.' + i), 'd.elianthe12.again', 'd.sleepy12', 'd.sleepy12.b', 'd.sleepy12.c',
  'd.almonds.1', 'd.almonds.2', ...['1', '2', '3', '4', 'again', 'rim', 'shirt', 'end'].map((s) => 'd.morfo.' + s), 'd.field.1', 'd.field.2', 'd.field.3', ...['', '.p2', '.p3', '.drum', '.mirror', '.floor', '.sit'].map((s) => 'd.arkouda' + s), ...['1', '2', '3', '4', '5', '6', 'camp1', 'camp2', 'camp3', 'again', 'ready', 'end'].map((s) => 'd.argyris.' + s), 'd.band12.1', 'd.band12.2', 'd.band12.3', 'd.band12.end',
  'd.winterfold.1', 'd.winterfold.2', ...[1, 2, 3].flatMap((n) => [1, 2, 3].map((i) => 'd.dream12.' + n + '.' + i)), 'd.herald.1', 'd.herald.2', 'd.herald.3', 'd.herald.all', ...['', '.p2', '.p3', '.tree1', '.tree2', '.hush', '.floor', '.sit'].map((s) => 'd.cheimonas' + s), ...[1, 2, 3, 4, 5, 6].map((i) => 'd.end12.' + i), 'd.home12', 'd.home12.2'];
// a touch at a story's thing, tried again until its flag is set (a blow, a scene or a fight's turn can break it)
const touchTill = async (flag, place, tries = 80, a = null) => { for (let i = 0; i < tries && !(await ev((f) => !!window.__G.hero.flags[f], flag)); i++) { await ev(place, a); await pg.waitForTimeout(400); } return ev((f) => !!window.__G.hero.flags[f], flag); };
// the foes near her go (a story test's way through)
const clear = () => ev(() => { const G = window.__G, pl = G.player; for (const m of G.actors) if (m.team === 'foe' && !m.prop && !m.dead && !m.boss && Math.hypot(m.x - pl.x, m.z - pl.z) < 14) window.__C.kill(m, pl, { noLoot: true }); });
// a field woken as a player does it: a dodge by each of its four young trees, then the hand on the old one
const wakeField = async (k) => {
  const rung = [];
  for (let i = 0; i < 4; i++) for (let t = 0; t < 4 && !(await ev(([k, i]) => window.__G.zone.act12.fields.find((q) => q.k === k).young[i].on, [k, i])); t++) { await clear(); rung.push(await ev(async ([k, i]) => { const q = window.__G.zone.act12.fields.find((v) => v.k === k).young[i]; window.__at(q.x + 1.4, q.z + 0.4); return window.__dodge(); }, [k, i])); }
  await clear(); const got = await touchTill('field12_' + k, (k) => { const pl = window.__G.player, it = window.__G.zone.act12.fields.find((q) => q.k === k); if (it.used || pl.act?.name === 'touch') return; window.__at(it.x + 1.4, it.z + 0.6); pl.iframes = 3; it.use(); }, 30, k);
  return { got, rings: rung.length, rung: rung.filter((r) => r.rung).length };
};
const wakeHerald = (k) => touchTill('wake12_' + k, (k) => { const pl = window.__G.player, it = window.__G.zone.act12.heralds.find((q) => q.k === k); if (it.used || pl.act?.name === 'touch') return; window.__at(it.x + 1.3, it.z + 0.5); pl.iframes = 3; it.use(); }, 40, k);
// a boss (an echo: o.echo) brought to its floor by blows of a twentieth of its life
const toFloor = (kind, echo = false) => until(([k, e]) => { const G = window.__G, a = G.actors.find((m) => m.kind === k && !m.dead && !!m.echo === e); if (!a) return null; if (a.floored || a.hp <= a.hpMax * 0.0505) return { hp: +(a.hp / a.hpMax).toFixed(3), floored: !!a.floored }; G.player.iframes = 3; for (let i = 0; i < 4; i++) window.__C.damage(G.player, a, a.hpMax * 0.05, {}); return null; }, [kind, echo], 45000, 120);
// a touch in the Bear's fight (the drum, the mirror): the boss held a moment, she beside it toward the arena's middle
const give = async (key) => { await ev((key) => { const G = window.__G, z = G.zone, a = z.boss, it = z.act12[key], S = z.L.spots.arena; if (a && !a.dead) { a.dazed = 4; a.move = null; } window.__at(it.x + (S.x - it.x) * 0.1, it.z + (S.z - it.z) * 0.1, 2); G.player.iframes = 3; it.use(); }, key); return until((key) => { const it = window.__G.zone.act12[key]; return it.used && !it.ready ? true : null; }, key, 12000); };
// what a boss gives at its floor, taken (or given) by hand: the boss held, its helpers gone, tried until the flag is set or it is down
const takeAt = async (kind, key, flag, tries = 60) => {
  for (let i = 0; i < tries && !(await ev(([k, f]) => (f ? !!window.__G.hero.flags[f] : !window.__G.actors.some((m) => m.kind === k && !m.dead)), [kind, flag])); i++) {
    await ev(([kind, key]) => { const G = window.__G, z = G.zone, a = G.actors.find((m) => m.kind === kind && !m.dead), it = z.act12[key], pl = G.player; pl.iframes = 3; if (a) { a.dazed = Math.max(a.dazed || 0, 3); a.move = null; } for (const m of G.actors) if (m.team === 'foe' && !m.boss && !m.prop && !m.dead) window.__C.kill(m, pl, { noLoot: true }); if (a && (!pl.act || pl.act.name !== 'touch')) { window.__at(a.x + 1.5, a.z + 0.5, 2); pl.iframes = 3; it.x = a.x; it.z = a.z; it.use(); } }, [kind, key]);
    await pg.waitForTimeout(450);
  }
};
const npcAt = (re) => ev((re) => { const G = window.__G, it = G.zone.interact.find((i) => i.kind === 'npc' && new RegExp(re, 'i').test(i.npc || '')); if (!it) return null; window.__at(it.x + 1.5, it.z, 2); it.use(); return it.npc; }, re);
const aiLog = (k) => ev((k) => Object.fromEntries(Object.entries(window.__act12?.AI_LOG || {}).filter(([q]) => q.startsWith(k)).map(([q, v]) => [q.slice(k.length + 1), v])), k);

const T = {
  async almonds() {
    await open('auto=almonds&lvl=70&flags=' + AL + '&quest=82&q=1');
    const z0 = await ev((K) => {
      const G = window.__G, z = G.zone, S = z.L.spots, A = z.act12 || {}, P = z.lvl.act12 || {}, npc = (re) => z.interact.filter((i) => i.kind === 'npc' && new RegExp(re, 'i').test(i.npc || '')).length;
      return { id: z.id, fields: (A.fields || []).length, trees: (P.fields || []).map((f) => (f.old ? 1 : 0) + (f.young || []).filter(Boolean).length), shut: (A.fields || []).every((it) => it.used && !it.done), naps: (A.naps || []).map((it) => it.k).sort().join(','), open: (A.naps || []).every((it) => !it.shut && !it.used),
        fight: { drum: !!A.drum?.used && !A.drum.ready, mirror: !!A.mirror?.used && !A.mirror.ready, mask: A.mask?.kind === 'maskK' && !!A.mask.used }, props: { drum: !!P.drum, mirror: !!P.mirror, naps: P.naps?.length || 0, trees: P.trees?.length || 0 }, people: { morfo: npc('morfo'), argyris: npc('argyris'), band: npc('band') }, ex: z.interact.filter((i) => i.kind === 'exit').map((i) => i.to + (i.locked ? ':' + i.locked : '')), boss: z.bossSpot?.kind || null,
        packs: z.L.packs.length, tags: [...new Set(z.L.packs.map((p) => p.tag))], missing: K.filter((k) => !window.__I.has(k)) };
    }, KEYS);
    beat('the Terraces: three sleeping fields of five trees, none open to the hand yet; five Sleepyheads (1-5), hers to wake now she wears the bells; the drum, the mirror and his mask waiting', z0.id === 'almonds' && z0.fields === 3 && z0.trees.join() === '5,5,5' && z0.shut && z0.naps === '1,2,3,4,5' && z0.open && z0.fight.drum && z0.fight.mirror && z0.fight.mask && z0.props.drum && z0.props.mirror && z0.props.naps === 5, z0);
    beat('Morfo by her fire, nobody else; the ways (town, the way up shut by his rest); the Bear on the Dancing Ground', z0.people.morfo === 1 && !z0.people.argyris && !z0.people.band && z0.ex.includes('town') && z0.ex.includes('winterfold:bearRest') && z0.boss === 'arkouda', { people: z0.people, ex: z0.ex, boss: z0.boss });
    beat('14 to 19 packs of the Terraces\' three kinds', z0.packs >= 14 && z0.packs <= 19 && z0.tags.every((t) => ['almonds', 'almondsBirds', 'almondsBand'].includes(t)), { packs: z0.packs, tags: z0.tags });
    beat('every key the contract names is written', !z0.missing.length, z0.missing.length ? { missing: z0.missing } : undefined);
    const tr = await ev(async () => { const B = await import('/src/world/build12.js'), z = window.__G.zone; return { level: B.tris12(z.lvl.group), extra: z.extra.reduce((n, m) => n + B.tris12(m), 0) }; });
    beat('what the Terraces draw, in triangles (info: the look gate\'s phone budget)', tr.level > 0, tr);
    const dt = await ev(async (FOES) => {
      const D = await import('/src/game/data.js'), Wd = await import('/src/game/world.js'), At = await import('/src/world/atmos.js'), M = D.MONSTERS, P = D.PACKS || {};
      return { zones: ['almonds', 'winterfold'].map((id) => { const r = Wd.ZONES[id] || {}; return [id, r.level, r.music, r.ambient, r.atmos, r.act, r.pack, r.light || '-'].join(':'); }), atmos: ['almonds', 'almondsFight', 'almondsDay', 'winterfold', 'winterfoldFight', 'winterfold1', 'winterfold2', 'winterfoldDay'].filter((k) => !At.ATMOS[k]), act: D.zoneAct?.(window.__G.zone), haz: !!D.HAZ_ACT?.[12],
        kinds: FOES.map((k) => [k, M[k]?.ai, M[k]?.model].join(':')), spare: ['arkouda', 'cheimonas'].every((k) => M[k]?.boss && M[k]?.spare), packs: Object.fromEntries(['almonds', 'almondsBirds', 'almondsBand', 'winterfold', 'winterfoldWolves', 'winterfoldMoths'].map((k) => [k, (P[k] || []).map((e) => e[0]).sort().join(',')])), leg: [D.LEG_FROM?.arkouda, D.LEG_FROM?.cheimonas], boons: (D.BOONS?.[12] || []).map((b) => b.id).join(',') };
    }, FOES);
    const PK = { almonds: 'alevras,koudounatos,tragos', almondsBirds: 'kissa', almondsBand: 'alevras,koudounatos,tragos', winterfold: 'chionas,chionolykos,nystalouda', winterfoldWolves: 'chionolykos', winterfoldMoths: 'nystalouda' };
    beat('the zones\' rows: the Terraces at 70 in the sun, Winterfold at 73, act 12, pack dawn; their eight atmospheres', dt.zones[0] === 'almonds:70:almonds:almonds:almonds:12:dawn:sun' && dt.zones[1] === 'winterfold:73:winterfold:winterfold:winterfold:12:dawn:-' && !dt.atmos.length && dt.act === 12 && dt.haz, dt);
    beat('the seven foes on their ais, their six packs; the two bosses spared; the legendaries and the blessing', ['koudounatos:melee', 'tragos:butt12', 'alevras:flour12', 'kissa:bat', 'chionolykos:pounce', 'chionas:snowman12', 'nystalouda:bat', 'arkouda:arkouda', 'cheimonas:cheimonas'].every((s, i) => dt.kinds[i].startsWith(s + ':')) && dt.spare && Object.entries(PK).every(([k, v]) => dt.packs[k] === v) && dt.leg.join() === 'bellBelt,winterCloak' && dt.boons === 'bell12b,mask12b,branch12b');
    await shot('almonds-camp');
    await ev(() => { window.__immortal = window.__tank = true; });
    for (const [n, spot, dx, dz] of [['field', 'fields.1', 2.5, 4], ['arena', 'arena', 0, -9]]) { await ev(([s, dx, dz]) => { const S = window.__G.zone.L.spots, p = s.split('.').reduce((o, k) => o?.[k], S); window.__at(p.x + dx, p.z + dz, 4); }, [spot, dx, dz]); await gwait(2.5); await shot('almonds-' + n); }
    const kinds = {};
    for (const tag of ['almonds', 'almondsBirds']) { await ev((tag) => { const G = window.__G, pk = G.zone.packs.find((q) => q.tag === tag && !q.spawned) || G.zone.packs.find((q) => q.tag === tag); if (pk) window.__at(pk.x + 6, pk.z, 4); }, tag); kinds[tag] = await until(() => { const k = window.__G.actors.filter((a) => a.team === 'foe' && !a.prop && !a.dead).map((a) => a.kind); return k.length ? k : null; }, null, 20000); await gwait(1.6); await shot('pack-' + tag); await ev(() => { for (const m of window.__G.actors) if (m.team === 'foe' && !m.boss && !m.dead) window.__C.kill(m, window.__G.player, { noLoot: true }); }); await gwait(4.5); }
    beat('its packs wake: the lost band and the Magpies', kinds.almonds?.some((k) => ['koudounatos', 'tragos', 'alevras'].includes(k)) && kinds.almondsBirds?.includes('kissa'), kinds);
  },
  async winterfold() {
    await open('auto=winterfold&lvl=73&flags=' + WF + '&quest=85&q=1');
    const z0 = await ev(() => {
      const G = window.__G, z = G.zone, S = z.L.spots, A = z.act12 || {}, P = z.lvl.act12 || {}, npc = (re) => z.interact.filter((i) => i.kind === 'npc' && new RegExp(re, 'i').test(i.npc || '')).length;
      return { id: z.id, heralds: (A.heralds || []).map((it) => it.k + ':' + (it.used ? 'up' : 'asleep')).join(','), firs: (A.firs || []).length, flock: (S.flock || []).length, naps: (A.naps || []).map((it) => it.k).sort().join(','), trees: (A.trees || []).map((q) => q.n + (q.ready ? 'r' : '') + (q.open ? 'o' : '')).join(','), branch: A.branch?.kind === 'branchK' && !!A.branch.used, props: { heralds: P.heralds?.length || 0, firs: !!P.firs, flock: !!P.flock, yard: P.yardTrees?.length || 0 },
        people: { morfo: npc('morfo'), argyris: npc('argyris') }, ex: z.interact.filter((i) => i.kind === 'exit').map((i) => i.to), boss: z.bossSpot?.kind || null, packs: z.L.packs.length, tags: [...new Set(z.L.packs.map((p) => p.tag))] };
    });
    beat('Winterfold: three heralds asleep in their folds, 12 to 14 laden firs, the flock asleep, four Sleepyheads (6-9), the Yard\'s two trees bare, the branch waiting', z0.id === 'winterfold' && z0.heralds === '1:asleep,2:asleep,3:asleep' && z0.firs >= 10 && z0.flock >= 24 && z0.naps === '6,7,8,9' && z0.trees === '0,0' && z0.branch && z0.props.heralds === 3 && z0.props.firs && z0.props.flock && z0.props.yard === 2, z0);
    beat('Argyris and Morfo at the shepherds\' fire; the way back; Old Winter in his Yard', z0.people.morfo === 1 && z0.people.argyris === 1 && z0.ex.includes('almonds') && z0.boss === 'cheimonas', { people: z0.people, ex: z0.ex, boss: z0.boss });
    beat('10 to 15 packs of Winterfold\'s three kinds', z0.packs >= 10 && z0.packs <= 15 && z0.tags.every((t) => ['winterfold', 'winterfoldWolves', 'winterfoldMoths'].includes(t)), { packs: z0.packs, tags: z0.tags });
    const tr = await ev(async () => { const B = await import('/src/world/build12.js'), z = window.__G.zone; return { level: B.tris12(z.lvl.group), extra: z.extra.reduce((n, m) => n + B.tris12(m), 0) }; });
    beat('what Winterfold draws, in triangles (info: the look gate\'s phone budget)', tr.level > 0, tr);
    await shot('winterfold-camp'); await ev(() => { window.__immortal = window.__tank = true; });
    for (const [n, spot, dx, dz] of [['fold', 'folds.0', 1.5, 3], ['seat', 'seat', 0, -5]]) { await ev(([s, dx, dz]) => { const S = window.__G.zone.L.spots, p = s.split('.').reduce((o, k) => o?.[k], S); window.__at(p.x + dx, p.z + dz, 4); }, [spot, dx, dz]); await gwait(2.5); await shot('winterfold-' + n); }
    const kinds = {};
    for (const tag of ['winterfoldWolves', 'winterfoldMoths', 'winterfold']) { await ev((tag) => { const G = window.__G, pk = G.zone.packs.find((q) => q.tag === tag && !q.spawned) || G.zone.packs.find((q) => q.tag === tag); if (pk) window.__at(pk.x + 6, pk.z, 4); }, tag); kinds[tag] = await until(() => { const k = window.__G.actors.filter((a) => a.team === 'foe' && !a.prop && !a.dead).map((a) => a.kind); return k.length ? k : null; }, null, 20000); await gwait(1.4); await shot('pack-' + tag); await ev(() => { for (const m of window.__G.actors) if (m.team === 'foe' && !m.boss && !m.dead) window.__C.kill(m, window.__G.player, { noLoot: true }); }); await gwait(2); }
    // (one Snowman for the picture, whatever the packs rolled)
    await ev(() => { const p = window.__open({ r: 6 }) || window.__G.player; window.__at(p.x, p.z); window.__foe('chionas', p.x + 4, p.z - 1); window.__foe('chionolykos', p.x - 4, p.z - 2); window.__foe('nystalouda', p.x + 1, p.z - 4); }); await gwait(1.2); await shot('winterfold-foes');
    beat('its packs wake: Snow Wolves, Drowsemoths, the Snowman\'s own', kinds.winterfoldWolves?.includes('chionolykos') && kinds.winterfoldMoths?.includes('nystalouda') && !!kinds.winterfold, kinds);
  },
  async path() {
    const way = (to) => ev((to) => { const G = window.__G, it = G.zone.interact.find((i) => i.kind === 'exit' && i.to === to); if (!it) return null; window.__at(it.x, it.z + (to === 'winterfold' ? -1 : 1), 3); it.use(); return true; }, to), at = (id) => W((id) => window.__G.zone?.id === id && window.__G.mode === 'play', id, 90000);
    await open('auto=town&lvl=70&flags=' + F11 + '&quest=78&q=0&nopacks&nostory');
    beat('before the hook there is no Almond Path in Whitecliff', !(await ev(() => window.__G.zone.interact.some((i) => i.to === 'almonds'))));
    await ev(async () => { const S = await import('/src/game/story.js'); window.__G.hero.quest = 80; window.__G.hero.flags.call12 = true; (await import('/src/ui/bus.js')).emit('quest'); void S; });
    beat('from the hook on it is there', await W(() => window.__G.zone.interact.some((i) => i.to === 'almonds'), null, 10000), await ev(() => { const e = window.__G.zone.interact.find((i) => i.to === 'almonds'); return e && { x: +e.x.toFixed(1), z: +e.z.toFixed(1) }; }));
    await way('almonds'); beat('it takes her to the Terraces', await at('almonds'));
    await gwait(1.5); beat('(she never spoke to Elianthe: the bells are hers all the same, or the act could not be played)', await ev(() => !!window.__G.hero.flags.bells12));
    await way('winterfold'); await gwait(1.5);
    beat('the way up is shut while the Bear dances', (await ev(() => window.__G.zone.id === 'almonds' && window.__said('d.foldShut'))));
    await ev(() => { window.__G.hero.flags.bearRest = true; }); await way('winterfold');
    beat('once he rests it takes her to Winterfold', await at('winterfold'));
    await gwait(1); await way('almonds'); beat('and back down', await at('almonds')); await gwait(1); await way('town'); beat('and home', await at('town'));
  },
  async bells() {
    await open('auto=almonds&lvl=70&flags=' + F11 + ',call12&quest=79&q=0&nopacks&nostory');
    await ev(() => { window.__immortal = true; delete window.__G.hero.flags.bells12; });
    const no = await ev(async () => { const p = window.__open({ r: 5 }); window.__at(p.x, p.z); return window.__dodge(); });
    beat('without the belt a dodge rings nothing', !no.rung && no.d > 1.5, no);
    await ev(() => { window.__G.hero.flags.bells12 = true; });
    const r = await ev(async () => {
      const G = window.__G, A = G.zone.act12, it = A.fields[0], q = it.young[0], P = it.look, out = {};
      window.__at(q.x + 1.4, q.z + 0.4); out.d = await window.__dodge(); await window.__gwait(1.6); out.on = q.on; out.u = +(P.young[0]?.u ?? 0).toFixed(2); out.toast = window.__toast('field12.tree', 1); out.first = window.__toast('bell12.first');
      // (a Bell-man asleep in the snow within earshot, his kind's own way of sleeping, and one far off)
      const p = window.__open({ r: 6 }); window.__at(p.x, p.z); const near = window.__foe('koudounatos', p.x + 6, p.z, { aggro: false, dormant: true }), far = window.__foe('koudounatos', p.x + 14, p.z + 3, { aggro: false, dormant: true }); await window.__gwait(0.6);
      out.slept = near.dormant && far.dormant; out.ringD = await window.__dodge(); out.woke = !!(await window.__gwhen(() => !near.dormant, 2.5)); out.far = far.dormant; for (const m of [near, far]) window.__C.kill(m, G.player, { noLoot: true });
      return out;
    });
    beat('a dodge rings the bells, and a young almond tree by her opens (a word the first time)', r.d.rung && r.on && r.u >= 0.99 && r.toast.shown && r.first.shown, r);
    beat('a Bell-man asleep in earshot wakes to them, one farther off sleeps on', r.slept && r.woke && r.far, { slept: r.slept, woke: r.woke, far: r.far });
    const s = await ev(async () => {
      const G = window.__G, p = window.__open({ r: 6 }), pl = G.player, B = window.__act12.BELLS12, out = { B: { packed: B.packed, take: B.crack.take } }; window.__at(p.x, p.z); window.__ifr = true;
      const m = window.__foe('chionas', p.x + 3, p.z, { aggro: false }); m.status.stun = 999; const hit = () => { const h = m.hp; window.__C.damage(pl, m, m.hpMax * 0.05, { crit: false }); return +((h - m.hp) / (m.hpMax * 0.05)).toFixed(2); };
      pl.mask12 = false; out.before = hit(); await window.__gwait(0.5); out.word = window.__toast('snowman12.first').shown; window.__ringAt(pl.x, pl.z); await window.__gwait(0.1); out.cracked = m.crackT12 > 0; out.after = hit(); await window.__gwait(B.crack.t + 0.4); out.again = hit(); window.__C.kill(m, pl, { noLoot: true }); window.__ifr = false; return out;
    });
    beat('a Snowman\'s packed snow takes a blow at about a third; cracked by a ring, at more than whole; packed again a while after', s.before < 0.6 && s.word && s.cracked && s.after > s.before * 2.5 && s.again < s.after * 0.5, s);
    const n = await ev(async () => { const N = window.__N; N.nap12.v = 60; const k0 = N.nap12.v; window.__at(...Object.values(window.__open({ r: 5 }))); window.__ringAt(window.__G.player.x, window.__G.player.z); return { k0, k1: +N.nap12.v.toFixed(1), ring: N.NAP12.ring }; });
    beat('a ring takes her drowsiness down', n.k0 - n.k1 >= n.ring - 1.5, n);
  },
  async firs() {
    await open('auto=winterfold&lvl=73&flags=' + WF + '&quest=85&q=0&nopacks&nostory');
    await ev(() => { window.__immortal = false; });
    const r = await ev(async () => {
      const G = window.__G, z = G.zone, A = z.act12, pl = G.player, F = window.__act12.FIR12, out = { F: { foe: F.foe, daze: F.daze, hero: F.hero } };
      const f = A.firs.find((q) => [0, 1, 2, 3].every((k) => z.map.walkable(q.x + Math.sin(k * 1.57) * 2, q.z + Math.cos(k * 1.57) * 2))) || A.firs[0]; out.i = f.i;
      const m = window.__foe('chionolykos', f.x + 1.8, f.z, { aggro: false }); m.status.stun = 0.01; window.__ifr = true; const h0 = m.hp; window.__at(f.x - 3.2, f.z, 2);
      const d = await window.__dodge(); out.d = d; if (!f.falling && f.load > 0.9) window.__ringAt(f.x - 3, f.z); await window.__gwait(0.15); out.told = f.falling; m.x = f.x + 1.6; m.z = f.z; m.aggro = false; window.__at(f.x - 5.5, f.z, 2); const hp0 = pl.hp;
      await window.__gwhen(() => f.load < 0.1 && !f.falling, 3); out.share = +(((h0 - m.hp) / m.hpMax) * 100).toFixed(1); out.stun = +(m.status.stun || 0).toFixed(2); out.herSafe = pl.hp >= hp0 - 1; window.__C.kill(m, pl, { noLoot: true });
      // (she stands under it: shaken bare it stays bare, then it is laden again)
      window.__ringAt(f.x, f.z); out.bare = !f.falling; const g = A.firs.find((q) => q !== f && q.load > 0.95 && Math.hypot(q.x - f.x, q.z - f.z) > 9); window.__ifr = false; pl.iframes = 0; pl.hp = pl.hpMax; window.__N.nap12.v = 0; window.__at(g.x + 1.4, g.z, 1.5); window.__ringAt(pl.x, pl.z); const h = pl.hp; const rec = window.__rec12.hurt.length;
      await window.__gwhen(() => g.load < 0.1, 3); await window.__gwait(0.15); out.her = +(((h - pl.hp) / pl.hpMax) * 100).toFixed(1); out.hurt = window.__rec12.hurt.length > rec; out.nap = +window.__N.nap12.v.toFixed(1); out.word = window.__toast('fir12.first').shown;
      window.__ifr = true; window.__at(z.L.spots.fire.x + 2, z.L.spots.fire.z + 2); await window.__gwait(F.again + 1); out.again = +g.load.toFixed(2); return out;
    });
    beat('a ring by a laden fir: its load is told, then falls on the Snow Wolf under it (a share of its life) and dazes it', r.told && r.share >= r.F.foe * 0.8 && r.stun > 0.5, r);
    beat('she is clear of it five metres off', r.herSafe, { safe: r.herSafe }); beat('bare, it does not fall twice', r.bare);
    beat('under it herself: a little of her life, and drowsier', r.hurt && r.her >= r.F.hero * 0.5 && r.her <= r.F.hero * 1.8 && r.nap > 5, { her: r.her, nap: r.nap }); beat('the first time, a word', r.word); beat('after a while it is laden again', r.again >= 0.95, { load: r.again });
  },
  async mask() {
    await open('auto=almonds&lvl=70&flags=' + AL + ',morfo12,mask12&quest=82&q=0&nopacks&nostory');
    await ev(() => { window.__immortal = true; });
    const r = await ev(async () => {
      const G = window.__G, pl = G.player, M = window.__act12.MASK12, out = { M }, p = window.__open({ r: 7 }); window.__at(p.x, p.z); pl.quiet12 = 0; pl.mask12 = false;
      const t0 = G.time; out.on = !!(await window.__gwhen(() => pl.mask12, M.quiet + 3)); out.t = +(G.time - t0).toFixed(1); await window.__gwait(0.2); out.face = !!pl.avatar?.held?.mask12?.mesh.visible && !pl.avatar.held.mask12up.mesh.visible; out.word = window.__toast('mask12.first').shown;
      const m = window.__foe('koudounatos', p.x + 6, p.z, { aggro: false }); m.home = { x: m.x, z: m.z }; const near = (d) => { m.x = pl.x + d; m.z = pl.z; }; near(6); await window.__gwhen(() => { near(6); return m.aggro; }, 2.5); out.six = !m.aggro; await window.__gwhen(() => { if (!m.aggro) near(2.4); return m.aggro; }, 2.5); out.close = !!m.aggro;
      window.__C.kill(m, pl, { noLoot: true }); return out;
    });
    beat('some seconds without a blow and the mask comes down on her face (a word the first time)', r.on && r.t >= r.M.quiet - 0.6 && r.face && r.word, r);
    beat('six metres off a Bell-man looks through her; close, he sees her', r.six && r.close, { six: r.six, close: r.close });
    const s = await ev(async () => {
      const G = window.__G, pl = G.player, M = window.__act12.MASK12, out = {}, p = window.__open({ r: 7 }); window.__at(p.x, p.z); await window.__gwhen(() => pl.mask12, M.quiet + 4); out.on = pl.mask12;
      const m = window.__foe('chionolykos', p.x + 5, p.z, { aggro: false }); m.status.stun = 999; const hit = () => { const h = m.hp; window.__C.damage(pl, m, m.hpMax * 0.05, { crit: false }); return (h - m.hp) / (m.hpMax * 0.05); };
      const a = hit(); out.off = !pl.mask12; await window.__gwait(M.window + 0.3); let b = 0; for (let i = 0; i < 3; i++) b = Math.max(b, hit()); out.first = +a.toFixed(2); out.then = +b.toFixed(2); window.__C.kill(m, pl, { noLoot: true }); return out;
    });
    beat('her first blow from behind it is the heavier, and takes it off', s.on && s.off && s.first >= s.then * 1.25, s);
    const b = await ev(async () => {
      const G = window.__G, pl = G.player, M = window.__act12.MASK12, out = {}, p = window.__open({ r: 7 }); window.__at(p.x, p.z); await window.__gwhen(() => pl.mask12, M.quiet + 4); out.on = pl.mask12; const n0 = (window.__rec12.ev.cry12 || []).length;
      const w = window.__foe('koudounatos', p.x - 9, p.z, { aggro: false }), k = window.__foe('kissa', p.x + 9, p.z, { aggro: false }); k.x = pl.x + 9; await window.__gwhen(() => (window.__rec12.ev.cry12 || []).length > n0, 4); out.cry = (window.__rec12.ev.cry12 || []).length > n0; out.off = !pl.mask12; await window.__gwait(0.3); out.called = !!w.aggro; out.word = window.__toast('mask12.bird').shown; for (const m of [w, k]) window.__C.kill(m, pl, { noLoot: true }); return out;
    });
    beat('a Magpie is not fooled: it cries, the mask is off, and whoever is in earshot comes', b.on && b.cry && b.off && b.called && b.word, b);
  },
  async nap() {
    await open('auto=winterfold&lvl=73&flags=' + WF + '&quest=85&q=0&nopacks&nostory');
    await ev(() => { window.__immortal = true; });
    const r = await ev(async () => {
      const G = window.__G, pl = G.player, N = window.__N, n = N.nap12, K = N.NAP12, out = { K: { drift: K.drift, moth: K.moth, warm: K.warm } }, p = window.__open({ r: 5 }); window.__at(p.x, p.z); n.v = 0; const t0 = G.time; await window.__gwait(5); out.drift = +(n.v / (G.time - t0)).toFixed(2);
      const v0 = n.v, m = window.__foe('nystalouda', p.x + 1, p.z); pl.iframes = 0; window.__C.damage(m, pl, 1, {}); out.moth = +(n.v - v0).toFixed(1); window.__C.kill(m, pl, { noLoot: true });
      n.v = 50; const f = G.zone.L.spots.fire; window.__at(f.x + 2, f.z + 1.5); const t1 = G.time, v1 = n.v; await window.__gwait(1.2); out.warm = +((v1 - n.v) / (G.time - t1)).toFixed(1);
      window.__at(p.x, p.z); n.v = 99; N.napAdd12(5); await window.__gwait(0.15); out.nod = n.nod > 0 && pl.act?.name === 'nod12'; out.lids = getComputedStyle(document.getElementById('lids') || document.body).opacity; const x0 = pl.x, z0 = pl.z; let far = 0, seen = 0; window.__D.IN.keys.add('d'); await window.__gwhen(() => { if (!(n.nod > 0)) return true; seen++; far = Math.max(far, Math.hypot(pl.x - x0, pl.z - z0)); return false; }, 3); window.__D.IN.keys.delete('d'); out.still = seen > 0 && far < 0.15; out.far = +far.toFixed(2); out.word = window.__toast('nap12.first').shown; out.up = +n.v.toFixed(0);
      n.v = 99; N.napAdd12(5); await window.__gwait(0.2); const k = window.__foe('chionolykos', p.x + 1, p.z); k.status.stun = 99; pl.iframes = 0; window.__C.damage(k, pl, 5, {}); await window.__gwait(0.12); out.blow = !(n.nod > 0); window.__C.kill(k, pl, { noLoot: true });
      n.v = 99; N.napAdd12(5); await window.__gwait(0.2); out.nod2 = n.nod > 0; await window.__dodge(); await window.__gwait(0.1); out.dodge = !(n.nod > 0) && n.v <= K.after;
      n.v = 99; N.napAdd12(5); await window.__gwait(0.1); const Q = window.__D.IN; for (const e of [{ t: 'skill', i: 0 }, { t: 'skill', i: 1 }, { t: 'tapAttack' }, { t: 'interact' }]) Q.events.push(e); await window.__gwait(0.35); out.held = n.nod > 0 && pl.act?.name === 'nod12'; return out;
    });
    beat('Winterfold itself brings it slowly; a Drowsemoth\'s touch at once', r.drift > r.K.drift * 0.6 && r.moth >= r.K.moth * 0.8, r);
    beat('by a fire it melts away', r.warm >= r.K.warm * 0.6, { warm: r.warm });
    beat('full, she nods off: no step, the lids close; then she is up again, and a word the first time', r.nod && r.still && +r.lids > 0.3 && r.up <= 45 && r.word, { nod: r.nod, still: r.still, lids: r.lids, up: r.up, word: r.word });
    beat('a blow wakes her at once, and so does a dodge', r.blow && r.nod2 && r.dodge, { blow: r.blow, dodge: r.dodge });
    beat('asleep on her feet she strikes no blow, does no skill, touches nothing', r.held, { held: r.held });
  },
  async band() {
    await open('auto=almonds&lvl=70&flags=' + AL + '&quest=82&q=0&nopacks&nostory');
    await ev(() => { window.__immortal = window.__tank = true; });
    const r = await ev(async () => {
      const G = window.__G, pl = G.player, out = {}, p = window.__open({ r: 7 }); window.__at(p.x, p.z);
      const m = window.__foe('koudounatos', p.x + 2.5, p.z); await window.__gwait(0.4); out.mask = !!m.maskMesh?.visible; out.belt = !!m.avatar?.held?.belt12; window.__C.kill(m, pl, {}); await window.__gwait(0.6); out.off = !m.maskMesh?.visible; const x = m.x, z = m.z; await window.__gwait(2); out.ran = +Math.hypot(m.x - x, m.z - z).toFixed(1); out.gone = !!(await window.__gwhen(() => m.removed || !G.actors.includes(m), 5)); return out;
    });
    beat('struck down, the mask falls off him, he gets up and runs home: no body', r.mask && r.belt && r.off && r.ran > 2 && r.gone, r);
    // the Goat-mask with a wall behind her: she steps aside, it runs into it and stands dazed; the flour's cloud slows
    const g = await ev(async () => {
      const G = window.__G, pl = G.player, z = G.zone, L = z.L, out = {}, w = L.walls.find((q) => q.x1 - q.x0 >= 4) || L.walls[0], cx = (w.x0 + w.x1) / 2 + 0.5, cz = Math.min(w.z0, w.z1) - 1.6; window.__ifr = true;
      const m = window.__foe('tragos', cx, cz - 6.5); m.buttCd = 0.2; out.at = [cx, cz].map((v) => +v.toFixed(1)); await window.__gwhen(() => { if (m.state !== 'butt12') { window.__at(cx, cz); m.buttCd = Math.min(m.buttCd, 0.2); if (Math.hypot(m.x - cx, m.z - cz) < 3.4) { m.x = cx; m.z = cz - 6.5; } } return m.state === 'butt12'; }, 14); out.told = m.state === 'butt12' && !!m.tele; await window.__gwhen(() => !!m.dash, 2); out.ran = !!m.dash; window.__at(cx + 5, cz - 2); await window.__gwhen(() => m.dazed > 0.5, 2.5); out.dazed = +(m.dazed || 0).toFixed(1); window.__C.kill(m, pl, { noLoot: true });
      const p = window.__open({ r: 7 }); window.__at(p.x, p.z); window.__ifr = false; const a = window.__foe('alevras', p.x + 7, p.z); a.cd = 0; out.cloud = !!(await window.__gwhen(() => window.__act12.CLOUD12.length, 8)); await window.__gwait(0.5); out.slow = pl.status?.chill > 0 || !!pl.status?.slow || (pl.slowT || 0) > 0 || +(window.__act6?.moveMul?.(pl) ?? 1).toFixed(2); window.__C.kill(a, pl, { noLoot: true }); return out;
    });
    beat('the Goat-mask\'s charge is told, runs, and a wall leaves it dazed', g.told && g.ran && g.dazed > 0.5, g);
    beat('the Flour-thrower\'s sack leaves a white cloud', g.cloud, { slow: g.slow });
  },
  async fields() {
    await open('auto=almonds&lvl=70&flags=' + AL + '&quest=82&q=0&nopacks');
    await ev(() => { window.__immortal = window.__tank = true; }); await gwait(1);
    const res = [];
    for (const k of [1, 2, 3]) {
      await calm(); if (k === 1) await ev(() => { const f = window.__G.zone.act12.fields[0]; window.__b12 = [window.__foe('koudounatos', f.x + 5, f.z + 2, { aggro: false, dormant: true }), window.__foe('tragos', f.x - 5, f.z + 2, { aggro: false, dormant: true })]; });
      const w = await wakeField(k); await gwait(3.2); if (k === 1) await shot('field-woken');
      res.push({ k, ...w, ...(await ev(async (k) => { const z = window.__G.zone, it = z.act12.fields.find((q) => q.k === k), cp = z.checkpoint, B = await import('/src/world/build.js'), v = B.WAKE12.value[k - 1]; return { done: it.done, trees: [it.look.old, ...it.look.young].every((t) => t.u > 0.98), ring: +v.z.toFixed(1), on: +v.w.toFixed(1), cp: +Math.hypot(cp.x - it.x, cp.z - it.z).toFixed(1) }; }, k)) });
      await calm();
    }
    beat('each field wakes to four rings and a hand on its old tree: five trees in flower, the meadow up, a place to wake', res.every((r) => r.got && r.done && r.trees && r.ring > 13 && r.on === 1 && r.cp < 9), res);
    await gwait(3.5);
    const end = await ev(() => { const G = window.__G, R = window.__rec12, F = G.hero.flags; return { q: G.hero.quest, mask: !!F.mask12, bus: (R.ev.field12 || []).filter((e) => e.n).map((e) => e.n), done: window.__toast('field12.done', 1).shown, all: window.__toast('field12.all', 3).shown, words: [1, 2, 3].map((n) => window.__said('d.field.' + n)), morfo: (() => { const m = G.zone.act12.npcs.morfo?.a, D = G.zone.L.spots.drum; return m ? +Math.hypot(m.x - D.x, m.z - D.z).toFixed(1) : -1; })() }; });
    beat('the count, a word after each; all three: quest 83, the mask hers though she walked past Morfo, and Morfo down by the drum', end.q === 83 && end.mask && end.bus.join() === '1,2,3' && end.done && end.all && end.words.every(Boolean) && end.morfo >= 0 && end.morfo < 4, end);
    await shot('fields-done');
  },
  async heralds() {
    await open('auto=winterfold&lvl=73&flags=' + WF + '&quest=85&q=0&nopacks');
    await ev(() => { window.__immortal = window.__tank = true; }); await gwait(2.5);
    const res = [];
    for (const k of [2, 1, 3]) { await calm(); const got = await wakeHerald(k); await until((n) => (window.__G.hero.flags['dream12_' + n] ? true : null), res.length + 1, 30000); await calm(); await gwait(0.8); if (res.length === 0) await shot('herald-2'); res.push({ k, got, ...(await ev((k) => { const z = window.__G.zone, it = z.act12.heralds.find((q) => q.k === k), cp = z.checkpoint; return { woken: !!it.look?.woken, used: it.used, cp: +Math.hypot(cp.x - it.x, cp.z - it.z).toFixed(1) }; }, k)) }); }
    beat('the bees, the swallows, the South Wind: each woken by hand, each a place to wake', res.every((r) => r.got && r.woken && r.used && r.cp < 9), res);
    await until(() => (window.__G.hero.quest === 86 ? true : null), null, 30000);
    const end = await ev(() => { const G = window.__G, R = window.__rec12; return { q: G.hero.quest, dreams: [1, 2, 3].map((n) => [1, 2, 3].every((i) => R.lines.includes('d.dream12.' + n + '.' + i))), order: [1, 2, 3].map((n) => R.lines.indexOf('d.dream12.' + n + '.1')), said: [1, 2, 3].map((k) => window.__said('d.herald.' + k)), voice: window.__said('d.herald.all'), all: window.__toast('herald12.all', 3).shown }; });
    beat('a dream with each, told in the order of the waking; after the third Winter\'s voice, and quest 86', end.q === 86 && end.dreams.every(Boolean) && end.order[0] < end.order[1] && end.order[1] < end.order[2] && end.said.every(Boolean) && end.voice && end.all, end);
    await ev(() => { const it = window.__G.zone.act12.heralds[0]; window.__at(it.x + 2, it.z + 3); }); await gwait(1.5); await shot('herald-1');
  },
  async sleepy() {
    await open('auto=almonds&lvl=70&flags=' + WF + '&quest=84&q=0&nopacks&nostory');
    await ev(() => { window.__immortal = true; delete window.__G.hero.flags.bells12; (window.__G.zone.act12.naps || []).forEach((n) => { n.shut = true; }); });
    const no = await ev(async () => { const it = window.__G.zone.act12.naps[0]; window.__at(it.x + 1.2, it.z + 0.4); it.use(); await window.__gwait(1.2); return { up: !!window.__G.hero.flags['nap12_' + it.k], word: window.__toast('sleepy12.shut').shown }; });
    beat('without the bells a Sleepyhead sleeps on', !no.up && no.word, no);
    await ev(() => { window.__G.hero.flags.bells12 = true; (window.__G.zone.act12.naps || []).forEach((n) => { n.shut = false; }); });
    const all = async (ks) => { for (const k of ks) { await touchTill('nap12_' + k, (k) => { const pl = window.__G.player, it = window.__G.zone.act12.naps.find((q) => q.k === k); if (it.used || pl.act?.name === 'touch') return; window.__at(it.x + 1.2, it.z + 0.4); it.use(); }, 20, k); if (k === 1 || k === 8) { await gwait(1); await shot('sleepy-' + k); } } };
    await all([1, 2, 3, 4, 5]); const a = await ev(() => ({ n: window.__act12.naps12(), look: window.__G.zone.act12.naps.every((q) => q.look?.awake), said: [1, 2, 3, 4, 5].every((k) => window.__toast('sleepy12.say.' + k).shown) }));
    beat('the five of the Terraces wake, each with its word', a.n === 5 && a.look && a.said, a);
    await ev(() => window.__G.zone.interact.find((i) => i.to === 'winterfold').use()); await W(() => window.__G.zone.id === 'winterfold' && window.__G.mode === 'play', null, 90000); await ev(async () => window.__gwait(1.5)); await all([6, 7, 8, 9]); await gwait(6);
    const b = await ev(() => ({ n: window.__act12.naps12(), naps12: !!window.__G.hero.flags.naps12, all: window.__toast('q.napsAll').shown }));
    beat('the four of Winterfold: all nine up (naps12)', b.n === 9 && b.naps12 && b.all, b);
  },
  async bear() {
    await pg.setViewportSize({ width: 960, height: 540 });
    const stand = () => ev(() => { window.__immortal = window.__tank = true; const A = window.__G.zone.L.spots.arena; window.__at(A.x, A.z - 6, 3); });
    await open('auto=almonds&lvl=70&flags=' + AL + ',morfo12,mask12,field12_1,field12_2&quest=82&q=0&nopacks'); await stand(); await gwait(5);
    beat('the Bear is held back while a field still sleeps', !(await ev(() => window.__G.actors.some((m) => m.kind === 'arkouda'))));
    // (the last field woken by the touch's own word, so Morfo goes down to the drum as in the game)
    await ev(async () => { const z = window.__G.zone, it = z.act12.fields[2]; (await import('/src/ui/bus.js')).emit('field12', it, z); }); await gwait(0.5); await stand();
    const b = await until(() => { const a = window.__G.actors.find((m) => m.kind === 'arkouda'); return a && a.awake ? { hp: Math.round(a.hpMax), lvl: a.level, dmg: Math.round(a.dmg) } : null; }, null, 40000);
    beat('he wakes on the Dancing Ground once the three fields are up', !!b, b); await gwait(2); await shot('bear-fight');
    const rung = await ev(async () => { const G = window.__G, a = G.zone.boss, pl = G.player, B = window.__act12.BELLS12.boss, hit = () => { const h = a.hp; window.__C.damage(pl, a, a.hpMax * 0.01, { crit: false }); return +((h - a.hp) / (a.hpMax * 0.01)).toFixed(2); }; await window.__gwhen(() => !a.dash && !(a.dazed > 0), 8); a.ringAgain12 = 0; let x0 = 9; for (let i = 0; i < 3; i++) x0 = Math.min(x0, hit()); const p = window.__at(a.x + 3, a.z, 2); void p; window.__ringAt(pl.x, pl.z); const out = { dazed: +(a.dazed || 0).toFixed(2), t: +(a.ringT12 || 0).toFixed(1), again: +(a.ringAgain12 || 0).toFixed(0) }; let x1 = 9; for (let i = 0; i < 3; i++) x1 = Math.min(x1, hit()); a.dazed = 0; window.__ringAt(pl.x, pl.z); out.twice = a.dazed > 0.3; return { ...out, x0, x1, take: B.take }; });
    beat('a ring of the bells close to him puts him out of step and opens him to blows a while; not twice running', rung.dazed > 0.4 && rung.t > 1 && !rung.twice && rung.x1 > rung.x0 * 1.05, rung);
    await ev(() => { const a = window.__G.zone.boss; a.hp = a.hpMax * 0.6; });
    const r1 = await until(() => (window.__G.zone.act12.drum?.ready ? window.__toast('drum12.ready') : null), null, 12000); beat('at 66% Morfo\'s drum is ready, and she is told', r1?.shown, r1); await shot('bear-drum');
    // (Morfo stands a step from it: she keeps no talk while he is up, and the drum's prompt is the one she sees)
    const near = await ev(async () => { const G = window.__G, A = G.zone.act12, m = A.npcs.morfo, d = A.drum, W = await import('/src/game/world.js'); window.__at((m.it.x + d.x) / 2, (m.it.z + d.z) / 2); await window.__gwait(0.1); return { gap: +Math.hypot(m.it.x - d.x, m.it.z - d.z).toFixed(1), morfo: !!m.it.used, prompt: W.nearestInteract()?.kind }; });
    beat('Morfo by the drum watches him: the prompt there is the drum\'s', near.morfo && near.prompt === 'drum12', near);
    const g1 = await give('drum'), s1 = await ev(() => window.__rec12.stop.find((e) => e.ev === 'arkoudaStop' && e.k === 1) || null); beat('beaten: he stops, open to blows', g1 && s1 && Math.max(s1.dazed, (s1.dazed2 ?? 0) + 0.2) >= 4.5, s1);
    await ev(() => { const a = window.__G.zone.boss; a.dazed = 0; }); await ev(() => window.__gwhen(() => { const L = window.__act12.AI_LOG; return (L['arkouda:masks'] || 0) >= 1 && (L['arkouda:called'] || 0) >= 1; }, 60)); await shot('bear-masks');
    await ev(() => { const a = window.__G.zone.boss; a.dazed = 0; a.hp = a.hpMax * 0.3; });
    const r2 = await until(() => (window.__G.zone.act12.mirror?.ready ? window.__toast('mirror12.ready') : null), null, 12000); beat('at 33% the mirror, and she is told', r2?.shown, r2);
    const g2 = await give('mirror'), s2 = await ev(() => window.__rec12.stop.find((e) => e.ev === 'arkoudaStop' && e.k === 2) || null); beat('held up to him: he stops again', g2 && s2 && Math.max(s2.dazed, (s2.dazed2 ?? 0) + 0.2) >= 4.5, s2);
    await ev(() => { const a = window.__G.zone.boss; a.dazed = 0; });
    const mv = await until(() => { const G = window.__G, L = window.__act12.AI_LOG, a = G.zone.boss, S = G.zone.L.spots.arena; if (a && !a.dash && !(L['arkouda:rushed'] >= 1)) window.__at(S.x + (a.x > S.x ? -8 : 8), S.z); return (L['arkouda:beat'] || 0) >= 3 && (L['arkouda:rushed'] || 0) >= 1 && (L['arkouda:masks'] || 0) >= 1 && (L['arkouda:called'] || 0) >= 1 ? L : null; }, null, 60000, 400);
    beat('his moves: the Dance in three beats, the Rush, the Masks off the poles, his band', !!mv, await aiLog('arkouda'));
    const fl0 = await toFloor('arkouda'), fl = await until(() => { const a = window.__G.zone.boss, it = window.__G.zone.act12.mask; return a && (a.floored || a.hp <= a.hpMax * 0.0505) && !it.used ? { hp: +(a.hp / a.hpMax).toFixed(3), toast: window.__toast('maskK.bare') } : null; }, null, 15000);
    beat('blows cannot take him under a twentieth: there the mask is bare to the hand', fl && fl.hp >= 0.049 && fl.toast.shown, fl || fl0);
    const qt = await ev(async () => ({ qt: (await import('/src/game/story.js')).questText(), want: window.__I.t('q.83b') })); beat('the quest says so (83b)', qt.qt === qt.want && qt.want !== 'q.83b', qt);
    await takeAt('arkouda', 'mask', 'bearRest'); await gwait(2); await shot('bear-undone');
    const af = await until(() => { const G = window.__G, z = G.zone, A = z.act12, a = A.npcs.argyris?.a, m = A.npcs.morfo?.a; return G.hero.quest === 84 && a && m && window.__said('d.argyris.6') ? { rest: !!G.hero.flags.bearRest, kneel: !!a, morfo: +Math.hypot(a.x - m.x, a.z - m.z).toFixed(1), body: G.actors.some((q) => q.kind === 'arkouda' && !q.removed), leg: !!G.hero.flags.legFrom_arkouda, open: !!z.interact.find((i) => i.to === 'winterfold'), lines: [1, 2, 3, 4, 5, 6].filter((i) => window.__said('d.argyris.' + i)).length, band: G.actors.filter((q) => q.def?.mummer && !q.dead).length } : null; }, null, 60000);
    beat('taken by hand: the great body goes, an old man kneels there and Morfo is with him; their words; quest 84, his legendary, the band gone home', !!af && af.rest && af.morfo < 2.2 && !af.body && af.leg && af.lines === 6 && !af.band, af || await ev(() => ({ q: window.__G.hero.quest, rest: !!window.__G.hero.flags.bearRest })));
    await shot('bear-after');
  },
  async winter() {
    await pg.setViewportSize({ width: 960, height: 540 });
    const stand = () => ev(() => { window.__immortal = window.__tank = true; const A = window.__G.zone.L.spots.arena; window.__at(A.x, A.z - 3, 3); });
    await open('auto=winterfold&lvl=73&flags=' + WF + ',camp12,wake12_1,wake12_2,dream12_1,dream12_2&quest=85&q=0&nopacks'); await stand(); await gwait(5);
    beat('Old Winter is held back while one of his sleepers sleeps', !(await ev(() => window.__G.actors.some((m) => m.kind === 'cheimonas'))));
    await ev(() => { const F = window.__G.hero.flags; F.wake12_3 = F.dream12_3 = true; window.__G.hero.quest = 86; }); await stand();
    const b = await until(() => { const a = window.__G.actors.find((m) => m.kind === 'cheimonas'); return a && a.awake ? { hp: Math.round(a.hpMax), lvl: a.level, dmg: Math.round(a.dmg) } : null; }, null, 40000);
    beat('he rises from his seat once the three are up', !!b, b); await gwait(2); await shot('winter-fight');
    const tree = async (k) => {
      await ev((k) => { const a = window.__G.zone.boss; a.dazed = 0; a.hp = a.hpMax * (k === 1 ? 0.6 : 0.3); }, k);
      const r = await until((k) => (window.__G.zone.act12.trees.find((q) => q.k === k)?.ready ? window.__toast('tree12.ready') : null), k, 12000);
      for (let i = 0; i < 9 && !(await ev((k) => window.__G.zone.act12.trees.find((q) => q.k === k).open, k)); i++) { await ev(async (k) => { const G = window.__G, q = G.zone.act12.trees.find((v) => v.k === k), a = G.zone.boss; G.zone.act12.hush = null; if (a) { a.dazed = Math.max(a.dazed || 0, 1); a.move = null; } window.__at(q.x + 1.6, q.z - 0.6, 2); G.player.iframes = 3; await window.__dodge(); await window.__gwait(0.7); }, k); if (k === 1 && i === 1) await shot('winter-tree'); }
      const s = await ev((k) => ({ rings: (window.__rec12.ev.tree12 || []).filter((e) => e.k === k).length, stop: window.__rec12.stop.find((e) => e.ev === 'cheimonasTree' && e.k === k) || null, sky: window.__G.zone.act12.sky }), k); return { ready: !!r?.shown, ...s };
    };
    const t1 = await tree(1); beat('at 66% an almond tree of his yard is ready: three rings open it, and he stops to look; the sky a step nearer morning', t1.ready && t1.rings === 3 && t1.stop && Math.max(t1.stop.dazed, (t1.stop.dazed2 ?? 0) + 0.2) >= 4.5 && t1.sky === 'winterfold1', t1);
    await ev(() => { const a = window.__G.zone.boss; a.dazed = 0; window.__at(a.x + 7, a.z - 3, 4); });
    await until(() => { const L = window.__act12.AI_LOG; return (L['cheimonas:breath'] || 0) >= 1 && (L['cheimonas:called'] || 0) >= 1 ? true : null; }, null, 60000, 400); await shot('winter-snowman');
    const t2 = await tree(2); beat('at 33% the second, and he stops again', t2.ready && t2.rings === 3 && t2.stop && Math.max(t2.stop.dazed, (t2.stop.dazed2 ?? 0) + 0.2) >= 4.5 && t2.sky === 'winterfold2', t2);
    await ev(() => { const a = window.__G.zone.boss; a.dazed = 0; window.__at(a.x + 6, a.z - 3, 4); });
    const mv = await until(() => { const L = window.__act12.AI_LOG; return ['blanketDown', 'flock', 'breath', 'hushed', 'called'].every((k) => (L['cheimonas:' + k] || 0) >= 1) ? L : null; }, null, 90000, 400); beat('his moves: the Blanket, the Flock, the Breath, a Snowman, the Hush', !!mv, await aiLog('cheimonas'));
    const hs = await until(async () => { const G = window.__G, h = G.zone.act12.hush; if (!h) return null; window.__at(h.x + 1, h.z, 2); await window.__gwait(0.05); const N = window.__N.nap12, n0 = (window.__rec12.ev.ring12 || []).length, v0 = (N.v = 30); window.__ringAt(G.player.x, G.player.z); return { dumb: (window.__rec12.ev.ring12 || []).length === n0, v0, v: +N.v.toFixed(0), word: true }; }, null, 60000, 60);
    beat('in his hush the bells are dumb', hs?.dumb && hs.v >= hs.v0, hs); await shot('winter-hush');
    const fl0 = await toFloor('cheimonas'), fl = await until(() => { const a = window.__G.zone.boss, it = window.__G.zone.act12.branch; return a && (a.floored || a.hp <= a.hpMax * 0.0505) && !it.used ? { hp: +(a.hp / a.hpMax).toFixed(3), toast: window.__toast('branchK.bare') } : null; }, null, 15000);
    beat('blows cannot take him under a twentieth: there she may put the flowering branch in his hand', fl && fl.hp >= 0.049 && fl.toast.shown, fl || fl0);
    const qt = await ev(async () => ({ qt: (await import('/src/game/story.js')).questText(), want: window.__I.t('q.86b') })); beat('the quest says so (86b)', qt.qt === qt.want && qt.want !== 'q.86b', qt);
    await takeAt('cheimonas', 'branch', 'winterRest'); await gwait(1.5); await shot('winter-branch');
    const af = await ev(() => { const G = window.__G, a = G.actors.find((m) => m.kind === 'cheimonas'); return { rest: !!G.hero.flags.winterRest, there: !!a && !a.removed, twig: !!a?.avatar?.held?.twig12, look: !!a?.look12, sky: G.zone.act12.sky, leg: !!G.hero.flags.legFrom_cheimonas }; });
    beat('given: he does not fall, he holds it up and looks; the sun comes up', af.rest && af.there && af.twig && af.look && af.sky === 'winterfoldDay' && af.leg, af); await gwait(7); await shot('winter-sunrise');
  },
  async fall() {
    await pg.setViewportSize({ width: 960, height: 540 });
    const rung = (k) => (async () => { for (let i = 0; i < 9 && !(await ev((k) => window.__G.zone.act12.trees[k].open, k)); i++) await ev(async (k) => { const G = window.__G, t = G.zone.act12.trees[k], a = G.zone.boss; G.zone.act12.hush = null; if (a) { a.dazed = 1; a.move = null; } window.__at(t.x + 1.6, t.z - 0.6, 2); G.player.iframes = 3; await window.__dodge(); await window.__gwait(0.7); }, k); return ev((k) => window.__G.zone.act12.trees[k].open, k); })();
    const stand = (at) => ev((at) => { window.__immortal = window.__tank = true; const A = window.__G.zone.L.spots.arena; window.__at(A.x, A.z + at, 3); }, at);
    const one = async (zone, kind, q, flags, at) => {
      await open('auto=' + zone + '&lvl=73&flags=' + flags + '&quest=' + q + '&q=0&nopacks&nostory'); await stand(at);
      await until((k) => (window.__G.zone.boss?.kind === k && window.__G.zone.boss.awake ? true : null), kind, 40000); await ev(() => { const a = window.__G.zone.boss; a.hp = a.hpMax * 0.6; }); await gwait(1.5);
      const used = kind === 'arkouda' ? await give('drum') : await rung(0);
      await ev(() => { const a = window.__G.zone.boss; a.dazed = 0; a.hp = a.hpMax * 0.2; }); await gwait(1.5);
      // (her keepers let go, one blow past her life; then up again where the zone puts her)
      await ev(() => { const G = window.__G; window.__immortal = window.__tank = false; G.player.iframes = 0; G.player.hp = 1; window.__C.damage(G.zone.boss, G.player, 1e9, {}); });
      const down = await until(() => (window.__G.player.dead ? true : null), null, 8000); await W(() => window.__G.panel === 'dead' && !!document.querySelector('[data-a="respawn"]'), null, 15000); await ev(() => document.querySelector('[data-a="respawn"]')?.click()); await W(() => window.__G.mode === 'play' && !window.__G.player.dead && !document.getElementById('fade')?.classList.contains('on'), null, 60000); await gwait(0.6);
      const r = await ev(() => { const G = window.__G, z = G.zone, b = z.boss, A = z.act12; return { hp: +(b.hp / b.hpMax).toFixed(2), trees: A.trees.map((q) => [q.n, q.open, q.ready, +(q.look?.u ?? 0).toFixed(1)].join('/')).join(' '), drum: A.drum ? [A.drum.used, !!A.drum.ready].join('/') : null, mirror: A.mirror ? [A.mirror.used, !!A.mirror.ready].join('/') : null, sky: A.sky, bar: G.bossActor === b && !document.getElementById('bossbar').hidden, there: Math.round(Math.hypot(G.player.x - z.L.spots.arena.x, G.player.z - z.L.spots.arena.z)) }; });
      beat(kind + ': she falls and gets up outside; the fight is where she left it: what was used is used, what was ready is ready', used && down && r.hp < 0.3 && r.there > 14 && r.bar && (kind === 'arkouda' ? r.drum === 'true/false' && r.mirror === 'false/true' : r.trees === '3/true/false/1 0/false/true/0' && r.sky === 'winterfold1'), { used, down, ...r });
      await stand(at); const second = kind === 'arkouda' ? await give('mirror') : await rung(1), st = await ev((k) => window.__rec12.stop.filter((e) => e.ev === k).map((e) => e.k), kind === 'arkouda' ? 'arkoudaStop' : 'cheimonasTree');
      beat(kind + ': and the second stops him as if she had never fallen', second && st.join() === '1,2', { second, st });
      // (at his floor, and down again: what ends it is still bare to the hand)
      await ev(() => { const a = window.__G.zone.boss; a.dazed = 0; a.hp = a.hpMax * 0.04; }); await until(() => (window.__G.zone.boss.floored ? true : null), null, 15000);
      await ev(() => { const G = window.__G; window.__immortal = window.__tank = false; G.player.iframes = 0; G.player.hp = 1; window.__C.damage(G.zone.boss, G.player, 1e9, {}); }); await until(() => (window.__G.player.dead ? true : null), null, 8000); await W(() => window.__G.panel === 'dead' && !!document.querySelector('[data-a="respawn"]'), null, 15000); await ev(() => document.querySelector('[data-a="respawn"]')?.click()); await W(() => window.__G.mode === 'play' && !window.__G.player.dead && !document.getElementById('fade')?.classList.contains('on'), null, 60000); await gwait(0.6);
      const key = kind === 'arkouda' ? 'mask' : 'branch', bare = await ev((key) => !window.__G.zone.act12[key].used, key); await stand(at); await takeAt(kind, key, kind === 'arkouda' ? 'bearRest' : 'winterRest', 40);
      beat(kind + ': fallen at his floor, the ' + key + ' is still bare, and ends it', bare && (await ev((f) => !!window.__G.hero.flags[f], kind === 'arkouda' ? 'bearRest' : 'winterRest')), { bare });
    };
    if (out.endsWith('W')) await one('winterfold', 'cheimonas', 86, HR, -3); else if (out.endsWith('B')) await one('almonds', 'arkouda', 83, FD, -6); else { await one('winterfold', 'cheimonas', 86, HR, -3); await one('almonds', 'arkouda', 83, FD, -6); }
  },
  async panels12() {
    await pg.setViewportSize({ width: 844, height: 390 });
    await open('auto=almonds&lvl=70&flags=' + ALL + '&quest=87&q=0&nopacks'); await calm();
    const wp = await ev(async () => { const G = window.__G, B = await import('/src/ui/bus.js'); for (const z of ['town', 'almonds', 'winterfold']) if (!G.hero.wps.includes(z)) G.hero.wps.push(z); B.emit('openPanel', 'waypoints'); await new Promise((r) => setTimeout(r, 700)); const el = document.querySelector('.panel, #panel') || document.body, t = el.innerText.toUpperCase(), I = window.__I; const up = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase(), T = up(el.innerText); return { alm: T.includes(up(I.t('wp.almonds'))), win: T.includes(up(I.t('wp.winterfold'))), n: t.length }; }); await shot('panel-waypoints');
    beat('the Terraces and Winterfold are on the waypoint panel', wp.alm && wp.win, wp);
    await ev(() => document.querySelector('[data-a="close"]')?.click()); await pg.waitForTimeout(400);
    const bn = await ev(async () => { const G = window.__G, B = await import('/src/ui/bus.js'); G.hero.boons = G.hero.boons || []; G.hero.boons[11] = null; B.emit('openPanel', 'boon', { act: 12 }); await new Promise((r) => setTimeout(r, 700)); return { cards: document.querySelectorAll('.pcard.boon').length, text: [...document.querySelectorAll('.pcard.boon')].map((c) => c.innerText.replace(/\s+/g, ' ').slice(0, 90)) }; }); await shot('panel-boon');
    beat('the act\'s blessing: three cards, each with its words', bn.cards === 3 && bn.text.every((s) => s.length > 20 && !/boon\./.test(s)), bn);
    const lg = await ev(() => ['bellBelt', 'winterCloak'].map((id) => [window.__I.t('leg.' + id), window.__I.t('leg.' + id + '.d')])); beat('the two legendaries have their names and words', lg.every(([a, b]) => a.length > 3 && b.length > 20 && !a.startsWith('leg.')), lg);
  },
  async play12() {
    // the whole act with its story on, from Whitecliff after Act XI to the act's panel, its blessing and Halda at home
    await pg.setViewportSize({ width: 960, height: 540 });
    await open('auto=town&lvl=70&flags=' + F11 + '&quest=79&q=0&nopacks'); await ev(() => { window.__immortal = window.__tank = true; });
    beat('the hook in Whitecliff: midday, and nobody up; quest 80', await W(() => window.__G.hero.quest === 80 && !!window.__G.hero.flags.call12), await ev(() => ({ q: window.__G.hero.quest, said: window.__said('d.hook12') })));
    await calm(); await npcAt('^healer$');
    beat('Elianthe: her bees, the Bell-men, the belt; quest 81', (await W(() => window.__G.hero.quest === 81 && !!window.__G.hero.flags.bells12)) && (await ev(() => [1, 2, 3, 4, 5].every((i) => window.__rec12.lines.includes('d.elianthe12.' + i)))));
    await calm(); await ev(() => window.__G.zone.interact.find((i) => i.to === 'almonds').use());
    beat('the Almond Path to the Terraces: quest 82', await W(() => window.__G.zone.id === 'almonds' && window.__G.hero.quest === 82), await ev(() => ['d.almonds.1', 'd.almonds.2'].map((k) => window.__said(k)))); await calm();
    await npcAt('^morfo$'); beat('Morfo: soup, her man, the mask', await W(() => !!window.__G.hero.flags.mask12 && window.__said('d.morfo.4'), null, 60000)); await calm();
    for (const k of [1, 2, 3]) { await calm(); await wakeField(k); await gwait(2.5); }
    beat('the three fields woken: quest 83', await W(() => window.__G.hero.quest === 83, null, 30000), await ev(() => window.__G.hero.quest)); await calm();
    await npcAt('^morfo$'); beat('Morfo by the drum: he comes when it is beaten', await W(() => window.__said('d.morfo.rim'), null, 30000)); await calm();
    await ev(() => { const A = window.__G.zone.L.spots.arena; window.__at(A.x, A.z - 6, 3); }); await W(() => !!window.__G.zone.boss?.awake, null, 60000); await toFloor('arkouda');
    beat('the Bear at his floor: the mask bare (83b)', await W(() => !window.__G.zone.act12.mask.used, null, 20000), await qtext());
    await takeAt('arkouda', 'mask', 'bearRest'); beat('the mask off: Argyris, and Morfo; quest 84', await W(() => window.__G.hero.quest === 84 && window.__said('d.argyris.6'), null, 60000)); await gwait(2); await calm();
    await ev(() => window.__G.zone.interact.find((i) => i.to === 'winterfold').use()); beat('up to Winterfold: quest 85', await W(() => window.__G.zone.id === 'winterfold' && window.__G.hero.quest === 85), await ev(() => ['d.winterfold.1', 'd.winterfold.2'].map((k) => window.__said(k)))); await calm();
    await npcAt('^argyris$'); beat('Argyris at the shepherds\' fire: who Old Winter is, who sleeps in the folds', await W(() => window.__said('d.argyris.camp3'), null, 60000)); await calm(); await npcAt('^morfo$'); beat('Morfo and the shirt', await W(() => window.__said('d.morfo.shirt'), null, 30000));
    for (const k of [1, 2, 3]) { await calm(); await wakeHerald(k); await until((n) => (window.__G.hero.flags['dream12_' + n] ? true : null), k, 30000); await gwait(1.5); }
    beat('the three heralds woken, a dream with each: quest 86', await W(() => window.__G.hero.quest === 86, null, 60000)); await gwait(1); await calm();
    await ev(() => { const A = window.__G.zone.L.spots.arena; window.__at(A.x, A.z - 3, 3); }); await W(() => !!window.__G.zone.boss?.awake, null, 60000); await toFloor('cheimonas');
    beat('Old Winter at his floor: the branch (86b)', await W(() => !window.__G.zone.act12.branch.used, null, 20000), await qtext()); await takeAt('cheimonas', 'branch', 'winterRest');
    beat('the end: he sees it, the sun comes up, he gets up and goes; the act closed (quest 87), its panel shown', await W(() => window.__G.hero.quest === 87 && window.__G.hero.act12 >= 0 && window.__G.panel === 'act', null, 150000), await ev(() => ({ q: window.__G.hero.quest, act12: window.__G.hero.act12, panel: window.__G.panel, end: [1, 2, 3, 4, 5, 6].map((i) => window.__said('d.end12.' + i)) }))); await shot('play12-end');
    const txt = await ev(() => document.querySelector('.act-h')?.textContent || ''); beat('the panel says Act XII', /\bXII\b/.test(txt), txt); await ev(() => document.querySelector('[data-a="close"]')?.click());
    beat('the act\'s blessing is offered (three cards)', await W(() => window.__G.panel === 'boon' && document.querySelectorAll('.pcard.boon').length === 3, null, 30000)); await ev(() => document.querySelector('.pcard.boon')?.click()); await W(() => !window.__G.panel, null, 20000);
    const g = await until(() => { const G = window.__G, a = G.actors.find((m) => m.kind === 'cheimonas'); return !a || a.removed ? { steps: G.zone.extra.length, gone: true } : null; }, null, 60000) || { gone: false }; beat('he has gone, and there are crocuses where he walked', g.gone && g.steps > 3, g); await shot('play12-steps');
    await ev(() => window.__G.zone.interact.find((i) => i.kind === 'exit' && i.to === 'almonds').use()); await W(() => window.__G.zone.id === 'almonds' && window.__G.mode === 'play', null, 120000); await gwait(1.5); await calm();
    const sp = await ev(() => { const z = window.__G.zone, npc = (re) => z.interact.filter((i) => i.kind === 'npc' && new RegExp(re).test(i.npc || '')).length; return { trees: z.lvl.act12.trees.every((t) => t.u > 0.98), people: [npc('morfo'), npc('argyris'), npc('band')], echo: z.interact.some((i) => i.kind === 'echo' && i.boss === 'arkouda') }; }); beat('the Terraces in spring: every almond tree in flower, both by her fire with the band about them, the Bear\'s echo', sp.trees && sp.people.join() === '1,1,3' && sp.echo, sp); await shot('play12-spring');
    await ev(() => window.__G.zone.interact.find((i) => i.kind === 'exit' && i.to === 'town').use()); await W(() => window.__G.zone.id === 'town' && window.__G.mode === 'play', null, 120000); await gwait(1.5); await calm(); await npcAt('^smith$'); beat('at home Halda, once (home12)', await W(() => window.__said('d.home12') && !!window.__G.hero.flags.home12, null, 60000));
  },
  async echo12() {
    await pg.setViewportSize({ width: 960, height: 540 });
    const packs = async (zone, lvl) => {
      await open('auto=' + zone + '&lvl=' + lvl + '&flags=' + ALL + '&quest=87&q=0');
      return ev(async () => {
        const G = window.__G, z = G.zone, pl = G.player, C = window.__C, seen = new Set(); window.__immortal = window.__tank = true; window.__ifr = true; const order = z.packs.slice(0, 5);
        for (const p of order) { window.__at(p.x + 6, p.z, 4); await window.__gwhen(() => p.spawned && G.actors.some((a) => a.team === 'foe' && !a.dead && !a.prop && a.packId === p.id), 5); await window.__gwait(0.3); for (const a of G.actors) if (a.team === 'foe' && !a.dead && !a.prop && !a.boss && a.packId === p.id) { seen.add(a.kind); C.kill(a, pl, { noLoot: true }); } }
        const N = window.__N; N.napAdd12(80); const nap = N.nap12.v; pl.quiet12 = 99; await window.__gwait(0.5); const n0 = (window.__rec12.ev.ring12 || []).length; await window.__dodge(); return { kinds: [...seen], nap, mask: !!pl.mask12, rings: (window.__rec12.ev.ring12 || []).length > n0, trees: (z.lvl.act12?.trees || []).every((t) => t.u > 0.98), sky: z.id };
      });
    };
    const a1 = await packs('almonds', 70); beat('the Terraces after the act: every tree in flower, wolves and Magpies in the packs and no Bell-man, no drowsiness, no mask; her bells still ring', a1.trees && a1.kinds.length && !a1.kinds.some((k) => ['koudounatos', 'tragos', 'alevras'].includes(k)) && !a1.nap && !a1.mask && a1.rings, a1); await shot('echo12-almonds');
    const one = async (zone, k, key, act) => {
      await open('auto=' + zone + '&lvl=70&flags=' + ALL + '&quest=87&q=0&nopacks'); await ev(() => { window.__immortal = window.__tank = true; window.__ifr = true; });
      const e = await ev((k) => { const it = window.__G.zone.interact.find((i) => i.kind === 'echo' && i.boss === k); if (!it) return null; window.__at(it.x + 1, it.z + 1, 2); it.use(); return { prompt: it.prompt }; }, k); beat('the echo of ' + k + ' is there to be woken', e?.prompt === 'echo.' + k, e);
      await until((k) => (window.__G.actors.find((m) => m.kind === k && m.echo) ? true : null), k, 30000); await ev((k) => { const a = window.__G.actors.find((m) => m.kind === k && m.echo); if (a) window.__at(a.x + 3, a.z - 3, 3); }, k); const up = await until((k) => (window.__G.actors.find((m) => m.kind === k && m.echo)?.awake ? { trees: (window.__G.zone.act12.trees || []).map((q) => q.n) } : null), k, 30000); beat('it rises' + (act ? ', the yard\'s trees bare again' : ''), !!up && up.trees.every((n) => !n), up);
      const f = await toFloor(k, true); beat('at its floor the ' + (key === 'mask' ? 'mask' : 'branch') + ' is bare again', await until((key) => (!window.__G.zone.act12[key].used ? true : null), key, 15000), f); await takeAt(k, key, null, 40);
      const end = await ev(([k, f]) => ({ gone: !window.__G.actors.some((m) => m.kind === k && m.echo && !m.dead), flag: !!window.__G.hero.flags[f] }), [k, k === 'arkouda' ? 'bearRest' : 'winterRest']); beat('laid to rest again; the story untouched', end.gone && end.flag, end); await gwait(5);
      const p = await ev(() => { const A = window.__G.zone.act12; return { drum: !A.drum || (A.drum.used && !A.drum.ready), mirror: !A.mirror || (A.mirror.used && !A.mirror.ready), mask: !A.mask || A.mask.used, branch: !A.branch || A.branch.used, trees: A.trees.every((q) => q.open && q.n === 3 && q.look?.u > 0.98), hush: !A.hush }; }); beat('and the fight\'s things put back', Object.values(p).every(Boolean), p);
    };
    await one('almonds', 'arkouda', 'mask', false); await one('winterfold', 'cheimonas', 'branch', true); await shot('echo12-winterfold');
  },
  async wake() {
    const one = async (zone, q, spot) => {
      await open(q); await ev((s) => { const S = window.__G.zone.L.spots, p = s.split('.').reduce((o, k) => o?.[k], S); window.__immortal = true; window.__ifr = true; window.__at(p.x + 3, p.z + 1.5, 3); }, spot); await gwait(1.5);
      const here = await ev(() => { const pl = window.__G.player; window.dispatchEvent(new Event('pagehide')); return { x: +pl.x.toFixed(2), z: +pl.z.toFixed(2) }; }); await pg.waitForTimeout(800);
      const st = await ev(() => { const d = JSON.parse(localStorage.getItem('skotos.save.v1') || 'null'), h = d?.heroes?.find((x) => x && x.id === d.last); return h ? { visit: h.visit && { id: h.visit.id, x: h.visit.x, z: h.visit.z }, quest: h.quest } : null; }); beat('on ' + zone + ', a save writes where she stands', st?.visit?.id === zone && Math.hypot(st.visit.x - here.x, st.visit.z - here.z) < 2, { here, st });
      await go(BASE + '?q=0&sim=4'); await pg.waitForFunction(() => window.__ready && window.__G?.save, null, { timeout: 240000 }); await pg.click('#screen'); await pg.waitForSelector('#m-cont', { timeout: 60000 }); await pg.waitForTimeout(600); const label = await ev(() => document.getElementById('m-cont').textContent);
      await pg.click('#m-cont', { timeout: 15000 }).catch(() => ev(() => document.getElementById('m-cont').click())); await pg.waitForFunction(() => window.__G?.zone && window.__G.mode === 'play' && window.__G.player && !document.getElementById('fade').classList.contains('on'), null, { timeout: 300000 }); await pg.waitForTimeout(1500);
      const w = await ev(() => { const G = window.__G, F = G.hero.flags, A = G.zone.act12 || {}; return { zone: G.zone.id, x: +G.player.x.toFixed(2), z: +G.player.z.toFixed(2), field: !!F.field12_1 && !!A.fields?.[0]?.done, herald: !!F.wake12_1 && !!A.heralds?.[0]?.used, nap: !!F.nap12_1 }; }), v = st?.visit || here; beat('Continue (' + String(label).replace(/\s+/g, ' ').trim().slice(0, 40) + ') wakes her on ' + zone + ' where she was', w.zone === zone && Math.hypot(w.x - v.x, w.z - v.z) < 3, { here, w }); return w;
    };
    const w1 = await one('almonds', 'auto=almonds&lvl=50&flags=' + AL + ',mask12,field12_1,nap12_1&quest=82&q=0&nopacks', 'fields.1'); beat('the Terraces as she left them (the first field awake)', w1.field && w1.nap, w1);
    const w2 = await one('winterfold', 'auto=winterfold&lvl=50&flags=' + WF + ',camp12,wake12_1,dream12_1&quest=85&q=0&nopacks', 'folds.1'); beat('Winterfold as she left it (the swallows up)', w2.herald, w2);
  }
};
if (!T[name]) { console.log('tests: ' + Object.keys(T).join(' ')); process.exit(2); }
const t00 = Date.now();
try { await T[name](); } catch (e) { beat('ran to its end', false, { error: String(e).slice(0, 400) }); await shot('error-' + name).catch(() => {}); }
const fatal = await ev(() => document.querySelector('#fatal')?.textContent || '').catch(() => '');
beat('no error on the page', !errs.length && !fatal, errs.length || fatal ? { errs: errs.slice(0, 3), fatal } : undefined);
console.log(name + ' ' + JSON.stringify({ pass: beats.every((b) => b.ok), s: Math.round((Date.now() - t00) / 1000), failed: beats.filter((b) => !b.ok).map((b) => b.b) }));
for (const b of beats) console.log((b.ok ? 'OK ' : 'XX ') + b.b + (b.info ? ' ' + JSON.stringify(b.info) : ''));
await browser.close();
process.exit(beats.every((b) => b.ok) ? 0 : 1);
