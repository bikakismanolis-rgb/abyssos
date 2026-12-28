// Act XI's browser tests (Playwright, headless): BASE=http://localhost:5321/ node tools/act11.mjs <name> [outdir]
// (docs/act11-contract.md §14. &sim=6 as Act X's; GL=d3d11 in the environment draws on the graphics card, the default is
// the software renderer. A wait is on a condition or on the game's own clock (window.__gwait, __gwhen: the page's side),
// never this script's: on the graphics card the game runs many times faster than the page can be read from here)
//   reeds      the Reedbeds load: three measuring posts and five of the Nine Waters open to the hand, the Stone-yard's
//              ring, bread and reed waiting, old Stamatis, the masons and young Lias; dusk (every shadow east, drawn, no
//              shadow map); the act's rows and every key the contract names; packs wake, each foe with its shadow; pictures
//   bridge     the Bridge loads: three old piers unread on their bars, four fords, the lanes of the River's Stones, the
//              arches not yet standing, the Deep Pool's lamps and name stone, the Master Mason at the night fire; night
//              (every shadow west); wading in a ford; packs wake; pictures
//   road       the River Road is in Whitecliff from the hook on (absent before), takes her to the Reedbeds and back; the
//              Bridge-foot is shut until the Master Mason rests, then takes her to the Bridge and back up
//   shadow     a step on a foe's shadow pins it (none past its tip): it holds, takes more, is not pinned again for a
//              while; a Water-shade takes little until pinned, then much, and struck down flows away; in a willow's shade a
//              foe casts no shadow
//   measure    a Reed-man's Measure is told at the tip of her shadow and lands: Measured she walks slower and takes more,
//              the buff on her row; a step on the reed breaks it; under a willow none lands
//   posts      the three measuring posts pulled by hand: the Reed-man by the first walks into the water, each a place to
//              wake, the quest counts, the words; all three: quest 75
//   waters     the Nine Waters: shut until Halda's word; the five of the Reedbeds and the four of the Bridge called: waters11
//   stones     the River's Stones: a lane told rolls on her (a share of her life, pushed toward the water, never into it)
//              and on a foe in it; none from the lanes of a read pier, none from the arena's while no fight is on
//   piers      the three old foundation stones read: each arch stands, each a memory of the old masons, the third with the
//              river's name; all three: quest 78
//   mastoras   the Master Mason: held back until the three posts are pulled; his long shadow staggers him; the ring at
//              66%, the bread at 33%, each stops him; his moves; at his floor his own reed bare; taken, he rests
//              (masonRest), the Bridge-foot opens, his legendary falls
//   stoicheio  the River's Stoicheio: held back until the three piers are read; the lamps at 66% and 33%, each stops it;
//              its moves; at its floor the name stone bare (78b); called, it rests (riverRest), the pool calms
//   play11     the whole act with its story on, from the hook to the act's panel, the blessing and Halda at home
//   echo11     after the act: the bridge whole, the river in its bed, no lane awake, no Water-shade or Water-weed in the
//              packs; the two echoes rise, fight, rest, and the fights' things are put back
//   wake       Continue wakes her on the Reedbeds and at the Bridge where she saved, with what she did kept
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const [, , name = 'reeds', out = (process.env.TMP || process.env.TEMP || '/tmp') + '/act11'] = process.argv, BASE = process.env.BASE || 'http://localhost:5321/';
require('node:fs').mkdirSync(out, { recursive: true });
// (GL=d3d11: draw on the graphics card, many times faster on a laptop than the software renderer, the default)
const GLA = process.env.GL === 'd3d11' ? ['--use-gl=angle', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ args: [...GLA, '--autoplay-policy=no-user-gesture-required'] });
const pg = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
const SIM = process.env.SIM ?? '6';
// the act's tables as the contract's first pass has them (§6-7): the page reads world11's own (SHADOW11, MEASURE11,
// STONES11) and falls back to these, so a number the bot tunes in stage E keeps the tests true
const N11 = {
  S: { len: [5.2, 4.6, 4.6, 4.4, 4.4, 4.4], w: 0.9, near: 0.8, body: 1.2, pin: 2.0, again: 6, take: 1.35, boss: { len: 9, stagger: 0.8, take: 1.2, t: 3, again: 12 }, shade: 0.25, shadePinned: 1.5, far: 32, max: 40 },
  M: { tell: [1.8, 1.4, 1.4, 1.3, 1.3, 1.3], r: 1.3, sec: [4, 6, 6, 6.5, 6.5, 6.5], move: 0.75, take: 1.15, snap: 0.9, every: 9, first: [3, 5] },
  R: { every: [12, 9, 9, 8, 8, 8], tell: [2.0, 1.6, 1.6, 1.5, 1.5, 1.5], share: 14, push: 3, foe: 20, near: 26, daze: 0.5 }
};
// the page's side of the act (installed by open, the moment the zone is up): what the page says (its toasts, the lines
// spoken, the bus's words of the act, the two stops as the boss is left by them), the game's own clock to wait on, her pace
// with keys held, a lane's point, an open place in the low light, a foe put down where a test wants it
async function install11(N) {
  const B = await import('/src/ui/bus.js'), I = await import('/src/i18n/i18n.js');
  window.__I = I; window.__C = await import('/src/game/combat.js'); window.__L11 = await import('/src/game/light.js');
  const W = window.__W11 = await import('/src/game/world11.js').catch(() => null);
  window.__N11 = { S: W?.SHADOW11 || N.S, M: W?.MEASURE11 || N.M, R: W?.STONES11 || N.R, own: { S: !!W?.SHADOW11, M: !!W?.MEASURE11, R: !!W?.STONES11 } };
  window.__D11 = (tab) => (Array.isArray(tab) ? tab[window.__G.hero?.diff ?? 1] ?? tab[1] : tab);
  // (a lane as the layout has it, { k, x, z, dir, len, w, pier }: world11 may keep the layout's own under it)
  const lane = window.__lane11 = (a) => (a && a.dir == null ? a.q || a.lane || a.L || a : a);
  const R = window.__rec11 = { toasts: [], lines: [], hurt: [], ev: {}, stop: [] };
  B.on('toast', (m) => R.toasts.push(String(m)));
  B.on('dialog', (d) => { for (const l of d?.lines || []) R.lines.push(Array.isArray(l) ? l[0] : l); });
  B.on('say', (k) => R.lines.push(Array.isArray(k) ? k[0] : k));
  B.on('hurt', (f) => R.hurt.push({ f, t: window.__G.time }));
  for (const k of ['pinned11', 'measure11', 'measured11', 'stones11', 'post11', 'pier11', 'water11', 'mastorasReady', 'mastorasFloor', 'stoicheioLampReady', 'stoicheioFloor', 'bossRest', 'bossIntro'])
    B.on(k, (...a) => { const g = lane(a[0]); (R.ev[k] ||= []).push({ t: window.__G.time, k: typeof a[0] === 'number' || typeof a[0] === 'string' ? a[0] : g?.k ?? g?.kind ?? null, pier: g?.pier ?? null, n: typeof a[2] === 'number' ? a[2] : null, by: a[1]?.by?.kind ?? null, her: a[0] === window.__G.player }); });
  // (the two stops, the Master Mason's and the Stoicheio's: the boss as the stop leaves it, then a moment later)
  for (const k of ['mastorasStop', 'stoicheioLamp']) B.on(k, (n) => { const b = window.__G.zone?.boss, e = { ev: k, k: n, dazed: b ? +(b.dazed || 0).toFixed(2) : null, taken: b?.dmgTaken ?? null, t: window.__G.time }; R.stop.push(e); window.__gwait(0.2).then(() => { e.dazed2 = b ? +(b.dazed || 0).toFixed(2) : null; e.taken2 = b?.dmgTaken ?? null; }); });
  window.__said11 = (key) => R.lines.includes(key) || R.toasts.some((s) => s === I.t(key) || (I.has(key + '.r') && s === I.t(key + '.r')) || (I.has(key + '.m') && s === I.t(key + '.m')));
  window.__toast11 = (key, ...a) => ({ has: I.has(key), shown: R.toasts.includes(I.t(key, ...a)) });
  // the game's own clock: sec game seconds; fn() true within sec game seconds (cap: real milliseconds, a page that stalls)
  window.__gwait = (sec, cap = 60000) => new Promise((ok) => { const t1 = window.__G.time + sec, w = performance.now(); const f = () => (window.__G.time >= t1 || performance.now() - w > cap ? ok(window.__G.time >= t1) : setTimeout(f, 8)); f(); });
  window.__gwhen = (fn, sec = 10, cap = 120000) => new Promise((ok) => { const t1 = window.__G.time + sec, w = performance.now(); const f = () => { let r = null; try { r = fn(); } catch (e) { r = null; } if (r) return ok(r); if (window.__G.time >= t1 || performance.now() - w > cap) return ok(null); setTimeout(f, 8); }; f(); });
  // (her iframes held up while a test does what a blow would break: a touch among the stones, a fight's touch)
  setInterval(() => { const pl = window.__G?.player; if (window.__ifr11 && pl && !pl.dead) pl.iframes = Math.max(pl.iframes || 0, 2); }, 40);
  // her pace on the game's clock: keys held (w a s d) for sec game seconds from where she stands, metres a second
  window.__pace = async (keys, sec = 0.6) => { const G = window.__G, pl = G.player, K = window.__D.IN.keys; pl.act = null; pl.kx = pl.kz = 0; const a = { x: pl.x, z: pl.z, t: G.time }; for (const k of keys) K.add(k); await window.__gwait(sec); const b = { x: pl.x, z: pl.z, t: G.time }; for (const k of keys) K.delete(k); const d = Math.hypot(b.x - a.x, b.z - a.z); return { v: +(d / Math.max(1e-3, b.t - a.t)).toFixed(3), d: +d.toFixed(2) }; };
  // a lane's point u of the way down it (0 its top on the bank, 1 the water), on floor
  window.__laneAt = (l, u) => { const g = lane(l), m = window.__G.zone.map, x = g.x + Math.sin(g.dir) * g.len * u, zz = g.z + Math.cos(g.dir) * g.len * u; return m.walkable(x, zz) ? { x, z: zz } : m.nearestFloor(x, zz, 2); };
  // an open place in the low light: walkable floor out of shade and water at it, along the light from back m before it to
  // ahead m past it and side m either side of that strip, along run [dx, dz, m] too; far m from the act's touches and
  // people, out of the camp and the arena (o.dry: no wading cell either)
  window.__open11 = (o = {}) => {
    const G = window.__G, z = G.zone, m = z.map, L = z.L, S = L.spots, Lg = z.act11.light, A = z.act11;
    const ok = (x, zz) => { const i = Math.floor(zz) * L.w + Math.floor(x); return m.walkable(x, zz) && !window.__L11.shadeAt(x, zz) && !(L.low && L.low[i]) && !(o.dry && L.wade && L.wade[i]); };
    const keep = [...(A.posts || []), ...(A.springs || []), ...(A.piers || []), ...(A.lamps || []), A.name, A.ring, A.bread, ...(S.tents || []), S.kiln, S.hut, S.fire, S.waypoint, S.keystone, ...(S.npcs?.masons || []), S.npcs?.apprentice, S.npcs?.ferryman, S.npcs?.mastoras].filter((q) => q && q.x != null);
    const back = o.back ?? 4, ahead = o.ahead ?? 6, side = o.side ?? 1, far = o.far ?? 8, run = o.run || null, cx = o.x ?? L.start.x, cz = o.z ?? L.start.z;
    for (let r = o.r0 ?? 3; r < 110; r += 1.5) for (let i = 0; i < 40; i++) {
      const g = (i / 40) * 6.2832, x = Math.floor(cx + Math.sin(g) * r) + 0.5, zz = Math.floor(cz + Math.cos(g) * r) + 0.5;
      if (keep.some((q) => Math.hypot(q.x - x, q.z - zz) < far)) continue;
      if (S.camp && Math.hypot(S.camp.x - x, S.camp.z - zz) < (S.camp.r || 8) + 3) continue;
      if (S.arena && Math.hypot(S.arena.x - x, S.arena.z - zz) < (S.arena.r || 15) + 5) continue;
      let good = true;
      for (let u = -back; u <= ahead && good; u += 0.5) for (const v of side ? [-side, 0, side] : [0]) if (!ok(x + Lg.dx * u - Lg.dz * v, zz + Lg.dz * u + Lg.dx * v)) { good = false; break; }
      if (run) for (let u = 0.5; u <= run[2] && good; u += 0.5) for (const v of [-0.8, 0, 0.8]) if (!ok(x + run[0] * u - run[1] * v, zz + run[1] * u + run[0] * v)) { good = false; break; }
      if (good) return { x, z: zz };
    }
    return null;
  };
  window.__drawn11 = () => { const S = window.__G.zone?.act11?.shadows; return S ? (typeof S.n === 'number' ? S.n : S.quads?.count ?? S.mesh?.count ?? null) : null; };
  window.__foe11 = (kind, x, z, o = {}) => { const G = window.__G, zn = G.zone, f = zn.map.nearestFloor(x, z, 3), m = (window.__act7?.spawnMonster || window.__D.spawnMonster)(kind, f.x, f.z, { level: o.level ?? zn.level }); m.aggro = o.aggro ?? true; G.actors.push(m); return m; };
}
// (the dev server now and then drops a kept-alive connection as the page asks again: the same address once more)
const go = async (url) => { for (let i = 0; ; i++) { try { return await pg.goto(url, { waitUntil: 'load', timeout: 180000 }); } catch (e) { if (i >= 3 || !/net::ERR_/.test(String(e))) throw e; await pg.waitForTimeout(1500); } } };
// (now: a look taken the moment the zone is up, before anything of the zone's own clock has run; the act's page side goes
// in next, then Act X's dialog and life keepers)
const open = async (q, now) => { if (SIM !== '0' && !/[?&]sim=/.test(q)) q += '&sim=' + SIM; await go(BASE + '?' + q); await pg.waitForFunction(() => window.__ready, null, { timeout: 180000 }); const want = (/auto=(\w+)/.exec(q) || [])[1]; await pg.waitForFunction((w) => window.__G?.zone && window.__G.player && (!w || window.__G.zone.id === w), want, { timeout: 180000 }); const first = now ? await pg.evaluate(now) : null; await pg.evaluate(install11, N11); await pg.waitForTimeout(1200); await pg.evaluate(async () => { const H = await import('/src/ui/hud.js'); clearInterval(window.__dlg); window.__dlg = setInterval(() => { try { if (H.dialogOpen()) H.advanceDialog(); } catch (e) {} }, 250); clearInterval(window.__imm); window.__imm = setInterval(() => { const pl = window.__G?.player; if (window.__immortal && pl && !pl.dead) { if (window.__tank && pl.hpMax < 1e6) pl.hpMax = 1e6; if (pl.hp < pl.hpMax * 0.5) pl.hp = pl.hpMax; } }, 50); }); return first; };
// (__tank, the boss tests: a test hero's own gear is thin, and on this laptop's three frames a second two of a boss's
// blows can land in one frame, each half her life or more, before the refill above: there she is given a million)
const ev = (f, a) => pg.evaluate(f, a);
const beats = [], beat = (b, ok, info) => beats.push({ b, ok: !!ok, ...(info ? { info } : {}) });
const until = async (f, a, ms = 60000, step = 250) => { const t0 = Date.now(); for (;;) { const r = await ev(f, a).catch(() => null); if (r) return r; if (Date.now() - t0 > ms) return null; await pg.waitForTimeout(step); } };
const gwait = (sec, cap = 60000) => ev(([s, c]) => window.__gwait(s, c), [sec, cap]);
const W = (f, a, ms = 120000) => pg.waitForFunction(f, a, { timeout: ms }).then(() => true).catch(() => false);
const calm = () => W(() => window.__G.mode === 'play' && !window.__G.panel && !document.querySelector('#dialog:not([hidden])'), null, 60000);
const travel = async (to) => { await until((to) => window.__G.zone?.id === to, to, 120000); await gwait(1.5); };
const shot = (n) => pg.screenshot({ path: out + '/' + n + '.png' });
const qtext = () => ev(async () => (await import('/src/game/story.js')).questText());
// a hero who has done Acts VII-X (act10.mjs's F9, then Act X's own flags through act10 and home10), and the act's own as
// far as each test needs: RE on the Reedbeds with Halda's word, BR at the Bridge with the posts pulled and the Master
// Mason at rest, ALL after the act
const F9 = 'act7,act8,act9,aithonRest,ember1,ember2,ember3,bank1,bank2,bank3,ragnaRest,flameWoken,call8,home8,call9,wind9,fire9_1,fire9_2,fire9_3,break9_1,break9_2,break9_3,mandraRest,crack1,crack2,crack3,chiefRest,dark9,home9';
const F10 = F9 + ',call10,milk10,dance1,dance2,dance3,kyraRest,tricks10,dam1,dam2,dam3,drakosRest,act10,home10';
const RE = F10 + ',call11,asta11', BR = RE + ',post11_1,post11_2,post11_3,masonRest', ALL = BR + ',pier11_1,pier11_2,pier11_3,riverRest,act11,home11';
// every key the contract names (§3-12: text11.js writes them all, Greek and English, in Act X's key families)
const KEYS11 = ['zone.reeds', 'zone.reeds.s', 'zone.bridge', 'zone.bridge.s', 'wp.reeds', 'wp.bridge', 'exit.reeds', 'exit.bridge', 'exit.reedsBack', 'd.bridgeShut',
  'post11.pull', 'pier11.read', 'water11.call', 'ring11.give', 'bread11.give', 'reedK.take', 'lamp11.light', 'name11.call', 'shadow11.first', 'measure11.first', 'measure11.snap', 'stones11.first',
  'post11.done', 'post11.all', 'pier11.done', 'pier11.all', 'water11.done', 'water11.shut', 'q.waters', 'q.watersAll', 'q.watersHint', 'ring11.ready', 'bread11.ready', 'reedK.bare', 'lamp11.ready', 'name11.bare',
  'hud.measured', 'echo.mastoras', 'echo.stoicheio', ...['nychteri', 'kalamias', 'karavida', 'neroiskios', 'petras', 'pyrgali', 'nerovourlo', 'mastoras', 'stoicheio'].map((k) => 'mon.' + k), 'mon.mastoras.t', 'mon.stoicheio.t',
  'leg.plumbLine', 'leg.plumbLine.d', 'leg.riverScale', 'leg.riverScale.d', 'boon.h11', ...['shadow11b', 'bread11b', 'name11b'].flatMap((b) => ['boon.' + b, 'boon.' + b + '.d', 'boon.' + b + '.du', 'boon.' + b + '.q']),
  ...[72, 73, 74, 75, 76, 77, 78, 79].map((q) => 'q.' + q), 'q.78b', 'act11.done', 'act11.sub', 'act11.next', 'game.sub11',
  'd.hook11', ...[1, 2, 3, 4, 5].map((i) => 'd.halda11.' + i), 'd.cold11', 'd.reeds.1', 'd.reeds.2', 'd.ferryman.1', 'd.ferryman.2', 'd.ferryman.3', 'd.ferryman.after', 'd.post.1', 'd.post.2', 'd.post.3', 'd.mason11', 'd.lias.1', 'd.lias.2', 'd.lias.3',
  ...['', '.p2', '.p3', '.ring', '.bread', '.floor', '.sit', '.rest', '.after', '.camp1', '.camp2', '.camp3'].map((s) => 'd.mastoras' + s), 'd.bridge.1', 'd.bridge.2',
  ...[1, 2, 3].flatMap((k) => [1, 2, 3].map((i) => 'd.memory11.' + k + '.' + i)), 'd.pier.1', 'd.pier.2', 'd.pier.3',
  ...['', '.p2', '.p3', '.lamp', '.floor', '.sway', '.rest'].map((s) => 'd.stoicheio' + s), 'd.end11.1', 'd.end11.2', 'd.end11.3', 'd.end11.4', 'd.home11'];
// the people of the act by their talk kinds (world11 names them; these find them by any of their likely names)
const NPC11 = { ferryman: 'ferry|stamat', masons: '^mason', lias: 'lias|apprent', mastoras: 'mastor|master' };
// a touch in a boss's fight (the ring, the bread, a lamp): the boss held a moment, she a tenth in from it toward the arena's
// middle; done once it is used and no longer ready
const give = async (key, k) => {
  await ev(([key, k]) => { const G = window.__G, z = G.zone, a = z.boss, A = z.act11, it = k ? A[key].find((q) => q.k === k) : A[key], S = z.L.spots.arena; if (a && !a.dead) { a.dazed = 4; a.move = null; } const p = z.map.nearestFloor(it.x + (S.x - it.x) * 0.1, it.z + (S.z - it.z) * 0.1, 2); G.player.x = p.x; G.player.z = p.z; G.player.act = null; G.player.blows = 0; G.player.iframes = 3; it.use(); }, [key, k]);
  return until(([key, k]) => { const A = window.__G.zone.act11, it = k ? A[key].find((q) => q.k === k) : A[key]; return it.used && !it.ready ? true : null; }, [key, k], 12000);
};
// a boss (an echo: o.echo) brought to its floor by blows of a twentieth of its life, again while a dive has it below
const toFloor = (kind, echo = false) => until(([k, e]) => { const G = window.__G, a = G.actors.find((m) => m.kind === k && !m.dead && !!m.echo === e); if (!a) return null; if (a.floored || a.hp <= a.hpMax * 0.0505) return { hp: +(a.hp / a.hpMax).toFixed(3), floored: !!a.floored }; G.player.iframes = 3; for (let i = 0; i < 4; i++) window.__C.damage(G.player, a, a.hpMax * 0.05, {}); return null; }, [kind, echo], 45000, 120);
// a touch at a story's thing, tried again until its flag is set (a blow, a scene or a fight's turn can break it)
const touchTill = async (flag, place, tries = 80) => { for (let i = 0; i < tries && !(await ev((f) => !!window.__G.hero.flags[f], flag)); i++) { await ev(place); await pg.waitForTimeout(500); } return ev((f) => !!window.__G.hero.flags[f], flag); };
const T = {
  async reeds() {
    await open('auto=reeds&lvl=64&flags=' + RE + '&quest=74&q=1');
    const z0 = await ev(([K, NP]) => {
      const G = window.__G, z = G.zone, S = z.L.spots, A = z.act11 || {}, P = z.lvl.act11 || {}, Lg = A.light || {}, N = window.__N11;
      const npc = (re) => z.interact.filter((i) => i.kind === 'npc' && new RegExp(re, 'i').test(i.npc || '')).length;
      return { id: z.id, posts: (S.posts || []).length, open: (A.posts || []).filter((it) => it.kind === 'post11' && !it.used).length, springs: (A.springs || []).filter((it) => it.kind === 'spring11').length, waters: (A.springs || []).filter((it) => !it.used).length, wk: (A.springs || []).map((it) => it.k).sort((a, b) => a - b).join(','),
        fight: { ring: A.ring?.kind === 'ring11' && !!A.ring.used && !A.ring.ready, bread: A.bread?.kind === 'bread11' && !!A.bread.used && !A.bread.ready, reed: A.reed?.kind === 'reedK' && !!A.reed.used },
        props: { posts: P.posts?.length || 0, springs: P.springs?.length || 0, keystone: !!P.keystone, ring: !!P.ring, bread: !!P.bread, river: !!P.river, rim: !!P.rim, hut: !!P.hut, quarry: !!P.quarry },
        light: { dx: +(+Lg.dx || 0).toFixed(3), dz: +(+Lg.dz || 0).toFixed(3) }, shadowMap: !!window.__R?.moon?.castShadow, drawn: window.__drawn11(), kind: window.__L11.lightKind?.() || null,
        people: { ferryman: npc(NP.ferryman), masons: npc(NP.masons), lias: npc(NP.lias), kinds: z.interact.filter((i) => i.kind === 'npc').map((i) => i.npc) }, ex: z.interact.filter((i) => i.kind === 'exit').map((i) => i.to + (i.locked ? ':' + i.locked : '')), boss: z.bossSpot?.kind || null,
        packs: z.L.packs.length, tags: [...new Set(z.L.packs.map((p) => p.tag))], own: N.own, missing: K.filter((k) => !window.__I.has(k)) };
    }, [KEYS11, NPC11]);
    beat('the Reedbeds: three measuring posts open to the hand, five of the Nine Waters (1-5), the Stone-yard\'s ring, bread and his reed waiting', z0.id === 'reeds' && z0.posts === 3 && z0.open === 3 && z0.springs === 5 && z0.waters === 5 && z0.wk === '1,2,3,4,5' && z0.fight.ring && z0.fight.bread && z0.fight.reed && z0.props.posts === 3 && z0.props.springs === 5 && z0.props.keystone && z0.props.ring && z0.props.bread, z0);
    beat('dusk: a low sun in the west, every shadow pointing east and drawn on the ground (no shadow map)', Math.abs(Math.hypot(z0.light.dx, z0.light.dz) - 1) < 0.02 && z0.light.dx > 0.9 && !z0.shadowMap && z0.drawn >= 1 && z0.kind === 'sun', { light: z0.light, shadowMap: z0.shadowMap, drawn: z0.drawn, kind: z0.kind });
    beat('old Stamatis at the Ferryman\'s Hut, three masons and young Lias at their camp; the ways (town, the Bridge-foot shut by his rest); the Master Mason\'s Stone-yard', z0.people.ferryman >= 1 && z0.people.masons >= 3 && z0.people.lias >= 1 && z0.ex.includes('town') && z0.ex.includes('bridge:masonRest') && z0.boss === 'mastoras', { people: z0.people, ex: z0.ex, boss: z0.boss });
    beat('14 to 18 packs of the Reedbeds\' three kinds', z0.packs >= 14 && z0.packs <= 18 && z0.tags.every((t) => ['reeds', 'reedsBats', 'reedsShades'].includes(t)), { packs: z0.packs, tags: z0.tags });
    beat('the act\'s tables are world11\'s own (SHADOW11, MEASURE11, STONES11)', z0.own.S && z0.own.M && z0.own.R, z0.own);
    beat('every key the contract names is written', !z0.missing.length, z0.missing.length ? { missing: z0.missing } : undefined);
    // (the look gate's phone budget: what the zone draws as it stands, build11 tris11; info for stage E)
    const tr = await ev(async () => { const B = await import('/src/world/build11.js'), z = window.__G.zone; return { level: B.tris11(z.lvl.group), extra: z.extra.reduce((n, m) => n + B.tris11(m), 0) }; });
    beat('what the Reedbeds draw, in triangles (info: the look gate\'s phone budget)', tr.level > 0, tr);
    // the act's rows: the zones, the atmospheres, the foes and their packs, the bosses, the legendaries and the blessing
    const dt = await ev(async () => {
      const D = await import('/src/game/data.js'), Wd = await import('/src/game/world.js'), At = await import('/src/world/atmos.js'), M = D.MONSTERS, P = D.PACKS || {};
      const kinds = { nychteri: 'bat', kalamias: 'measurer', karavida: 'melee', neroiskios: 'melee', petras: 'brute', pyrgali: 'bat', nerovourlo: 'weed11' };
      return { zones: ['reeds', 'bridge'].map((id) => { const r = Wd.ZONES[id] || {}; return [id, r.level, r.music, r.ambient, r.atmos, r.act, r.pack, r.light || '-'].join(':'); }), atmos: ['reeds', 'reedsFight', 'bridge', 'bridgeFight'].filter((k) => !At.ATMOS[k]), act: D.zoneAct?.(window.__G.zone), haz: !!D.HAZ_ACT?.[11], boss11: D.BOSS11_DMG || null,
        kinds: Object.entries(kinds).filter(([k, ai]) => M[k]?.ai !== ai).map(([k]) => k + ':' + (M[k]?.ai || 'none')), nums: Object.fromEntries(Object.keys(kinds).map((k) => [k, M[k] ? [M[k].hp, M[k].dmg, M[k].speed] : null])), shade: !!M.neroiskios?.shadow11 && !!M.neroiskios?.wind,
        bosses: ['mastoras', 'stoicheio'].map((k) => [k, M[k]?.ai, !!M[k]?.boss, !!M[k]?.spare, M[k]?.model].join(':')), bossNums: ['mastoras', 'stoicheio'].map((k) => M[k] ? [M[k].hp, M[k].dmg, M[k].look?.scale] : null),
        packs: Object.fromEntries(['reeds', 'reedsBats', 'reedsShades', 'bridge', 'bridgeMoths', 'bridgeWeed', 'masonCall', 'stoicheioCall'].map((k) => [k, (P[k] || []).map((e) => e[0]).sort().join(',')])),
        leg: [D.LEG_FROM?.mastoras || null, D.LEG_FROM?.stoicheio || null], boons: (D.BOONS?.[11] || []).map((b) => b.id).join(',') };
    });
    beat('the zones\' rows: the Reedbeds at 64 in the sun, the Bridge at 67 at night, act 11, pack dusk; their four atmospheres', dt.zones[0] === 'reeds:64:reeds:reeds:reeds:11:dusk:sun' && dt.zones[1] === 'bridge:67:bridge:bridge:bridge:11:dusk:-' && !dt.atmos.length && dt.act === 11 && dt.haz && dt.boss11?.[0] === 0.75, dt);
    const PK = { reeds: 'kalamias,karavida,nychteri', reedsBats: 'nychteri', reedsShades: 'karavida,neroiskios', bridge: 'karavida,neroiskios,petras', bridgeMoths: 'pyrgali', bridgeWeed: 'karavida,nerovourlo', masonCall: 'kalamias', stoicheioCall: 'nerovourlo' };
    beat('the seven foes on their ais (the Water-shade hurt through its shadow, gone as wind), their eight packs; the two bosses spared; the legendaries and the blessing', !dt.kinds.length && dt.shade && Object.entries(PK).every(([k, v]) => dt.packs[k] === v) && dt.bosses[0] === 'mastoras:mastoras:true:true:ashsmith' && dt.bosses[1].startsWith('stoicheio:stoicheio:true:true:') && dt.leg[0] === 'plumbLine' && dt.leg[1] === 'riverScale' && dt.boons === 'shadow11b,bread11b,name11b', dt);
    await shot('reeds-camp');
    // (__tank: on the graphics card at sim=6 a whole pack's blows can land in one frame, past the refill)
    await ev(() => { window.__immortal = window.__tank = true; const G = window.__G, b = (G.zone.L.reeds || []).slice().sort((p, q) => (q.x1 - q.x0) * (q.z1 - q.z0) - (p.x1 - p.x0) * (p.z1 - p.z0))[0]; if (b) { const p = G.zone.map.nearestFloor((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, 4); G.player.x = p.x; G.player.z = p.z; } });
    await gwait(2.5); await shot('reeds-shadow');
    await ev(() => { const G = window.__G, it = G.zone.act11.posts[0], p = G.zone.map.nearestFloor(it.x + 3, it.z + 1, 3); G.player.x = p.x; G.player.z = p.z; });
    await gwait(2.5); await shot('reeds-post');
    await ev(() => { const G = window.__G, q = G.zone.L.spots.quarry; if (q) { const p = G.zone.map.nearestFloor((q.x0 + q.x1) / 2, (q.z0 + q.z1) / 2, 6); G.player.x = p.x; G.player.z = p.z; } });
    await gwait(2.5); await shot('reeds-quarry');
    await ev(() => { const G = window.__G, A = G.zone.L.spots.arena, p = G.zone.map.nearestFloor(A.x, A.z - A.r - 4, 4); G.player.x = p.x; G.player.z = p.z; });
    await gwait(2.5); await shot('reeds-stoneyard');
    const p = await ev(() => { const G = window.__G, pk = G.zone.packs.find((q) => q.tag === 'reeds') || G.zone.packs[0]; if (!pk) return null; const f = G.zone.map.nearestFloor(pk.x + 6, pk.z, 4); G.player.x = f.x; G.player.z = f.z; return pk.tag; });
    const kinds = await until(() => { const G = window.__G, k = G.actors.filter((a) => a.team === 'foe' && !a.prop && !a.dead).map((a) => a.kind); return k.length ? k : null; }, null, 20000);
    await gwait(1.5); await shot('reeds-pack');
    const dr = await ev(() => ({ drawn: window.__drawn11(), foes: window.__G.actors.filter((a) => a.team === 'foe' && !a.prop && !a.dead).length }));
    beat('a pack of the Reedbeds wakes: the river\'s creatures', !!kinds && kinds.some((k) => ['kalamias', 'karavida', 'nychteri'].includes(k)), { tag: p, kinds });
    beat('the creatures near her lay their long shadows too', dr.drawn >= 2 && dr.foes >= 1, dr);
    const p2 = await ev(() => { const G = window.__G, pk = G.zone.packs.find((q) => q.tag === 'reedsShades'); if (!pk) return null; const f = G.zone.map.nearestFloor(pk.x + 7, pk.z, 4); G.player.x = f.x; G.player.z = f.z; return pk.tag; });
    if (p2) { const k2 = await until(() => { const n = window.__G.actors.filter((a) => a.kind === 'neroiskios' && !a.dead).length; return n || null; }, null, 20000); await gwait(2); await shot('reeds-shades'); beat('Water-shades among them', !!k2, { n: k2 }); }
    else beat('a pack of Water-shades on the Reedbeds', false);
  },
  async bridge() {
    await open('auto=bridge&lvl=67&flags=' + BR + '&quest=77&q=1');
    const z0 = await ev((NP) => {
      const G = window.__G, z = G.zone, S = z.L.spots, A = z.act11 || {}, P = z.lvl.act11 || {}, Lg = A.light || {}, lane = window.__lane11;
      const npc = (re) => z.interact.filter((i) => i.kind === 'npc' && new RegExp(re, 'i').test(i.npc || '')).length, u = (a) => +(a.u ?? (a.built ? 1 : 0));
      return { id: z.id, piers: (S.piers || []).length, unread: (A.piers || []).filter((it) => it.kind === 'pier11' && !it.used).length, bars: (S.bars || []).length, fords: (S.fords || []).length, wade: !!z.L.wade,
        arches: (P.arches || []).length, standing: (P.arches || []).filter((a) => u(a) > 0.5).length, deck: !!P.deck, pool: !!P.pool, calm: !!P.pool?.calm || !!A.calm, nameStone: !!P.nameStone, plamps: (P.lamps || []).length, ppiers: (P.piers || []).length,
        lanes: (A.lanes || []).length, lp: (A.lanes || []).map((l) => lane(l).pier), lw: (A.lanes || []).map((l) => lane(l).w), springs: (A.springs || []).filter((it) => it.kind === 'spring11' && !it.used).map((it) => it.k).sort((a, b) => a - b).join(','),
        lamps: (A.lamps || []).filter((it) => it.kind === 'lamp11' && it.used && !it.ready).length, name: A.name?.kind === 'name11' && !!A.name.used,
        light: { dx: +(+Lg.dx || 0).toFixed(3), dz: +(+Lg.dz || 0).toFixed(3) }, shadowMap: !!window.__R?.moon?.castShadow, drawn: window.__drawn11(), kind: window.__L11.lightKind?.() || null,
        people: { mastoras: npc(NP.mastoras), masons: npc(NP.masons), kinds: z.interact.filter((i) => i.kind === 'npc').map((i) => i.npc) }, ex: z.interact.filter((i) => i.kind === 'exit').map((i) => i.to), boss: z.bossSpot?.kind || null, packs: z.L.packs.length, tags: [...new Set(z.L.packs.map((p) => p.tag))] };
    }, NPC11);
    beat('the Bridge: three old piers on their gravel bars, their foundation stones unread; four fords; the arches not yet standing over the flood', z0.id === 'bridge' && z0.piers === 3 && z0.unread === 3 && z0.bars >= 3 && z0.fords === 4 && z0.wade && z0.arches === 3 && z0.standing === 0 && z0.deck && z0.pool && !z0.calm && z0.ppiers === 3, z0);
    beat('the River\'s Stones: 8 to 12 lanes down the banks and the bars, each put to sleep by its pier (0: the arena\'s)', z0.lanes >= 8 && z0.lanes <= 12 && z0.lp.every((p) => p >= 0 && p <= 3) && z0.lp.includes(0), { lanes: z0.lanes, piers: z0.lp, w: z0.lw });
    beat('night: the moon low in the east, every shadow pointing west and drawn (no shadow map, no light kind)', Math.abs(Math.hypot(z0.light.dx, z0.light.dz) - 1) < 0.02 && z0.light.dx < -0.9 && !z0.shadowMap && z0.drawn >= 1 && !z0.kind, { light: z0.light, shadowMap: z0.shadowMap, drawn: z0.drawn, kind: z0.kind });
    beat('the Master Mason at the masons\' night fire with two masons; four of the Nine Waters (6-9); the Deep Pool\'s two lamps and its name stone waiting; the way back', z0.people.mastoras >= 1 && z0.people.masons >= 2 && z0.springs === '6,7,8,9' && z0.lamps === 2 && z0.plamps === 2 && z0.name && z0.nameStone && z0.ex.includes('reeds') && z0.boss === 'stoicheio', { people: z0.people, springs: z0.springs, lamps: z0.lamps, ex: z0.ex, boss: z0.boss });
    beat('10 to 14 packs of the Bridge\'s three kinds', z0.packs >= 10 && z0.packs <= 14 && z0.tags.every((t) => ['bridge', 'bridgeMoths', 'bridgeWeed'].includes(t)), { packs: z0.packs, tags: z0.tags });
    // (the look gate's phone budget: what the zone draws as it stands, build11 tris11; info for stage E)
    const tr = await ev(async () => { const B = await import('/src/world/build11.js'), z = window.__G.zone; return { level: B.tris11(z.lvl.group), extra: z.extra.reduce((n, m) => n + B.tris11(m), 0) }; });
    beat('what the Bridge draws, in triangles (info: the look gate\'s phone budget)', tr.level > 0, tr);
    await shot('bridge-camp');
    await ev(() => { window.__immortal = true; window.__ifr11 = true; const G = window.__G, s = G.zone.L.spots.piers[0], p = G.zone.map.nearestFloor(s.stone.x + 1.5, s.stone.z + 1.5, 3); G.player.x = p.x; G.player.z = p.z; });
    await gwait(2.5); await shot('bridge-pier');
    // (the store's picture: the half-built arches over the flood under the moon, from the north bank by the bridge's line)
    await ev(() => { const G = window.__G, S = G.zone.L.spots, b = (S.bridgeLine || [])[0] || S.camp, p = G.zone.map.nearestFloor(b.x + 4, b.z - 2, 5); G.player.x = p.x; G.player.z = p.z; });
    await gwait(2.5); await shot('bridge-arches');
    await ev(() => { const G = window.__G, A = G.zone.L.spots.arena, p = G.zone.map.nearestFloor(A.x, A.z + A.r * 0.5, 6); G.player.x = p.x; G.player.z = p.z; });
    await gwait(2.5); await shot('bridge-beach');
    const p = await ev(() => { const G = window.__G, pk = G.zone.packs.find((q) => q.tag === 'bridge') || G.zone.packs[0]; if (!pk) return null; const f = G.zone.map.nearestFloor(pk.x + 6, pk.z, 4); G.player.x = f.x; G.player.z = f.z; return pk.tag; });
    const kinds = await until(() => { const G = window.__G, k = G.actors.filter((a) => a.team === 'foe' && !a.prop && !a.dead).map((a) => a.kind); return k.length ? k : null; }, null, 20000);
    await gwait(1.5); await shot('bridge-pack');
    beat('a pack of the Bridge wakes: the river\'s creatures', !!kinds && kinds.some((k) => ['petras', 'karavida', 'neroiskios'].includes(k)), { tag: p, kinds });
    const p2 = await ev(() => { const G = window.__G, pk = G.zone.packs.find((q) => q.tag === 'bridgeWeed'); if (!pk) return null; const f = G.zone.map.nearestFloor(pk.x + 6, pk.z, 4); G.player.x = f.x; G.player.z = f.z; return pk.tag; });
    if (p2) { const k2 = await until(() => { const w = window.__G.actors.filter((a) => a.kind === 'nerovourlo' && !a.dead); return w.length ? { n: w.length, x0: w.map((a) => [+a.x.toFixed(1), +a.z.toFixed(1)]) } : null; }, null, 20000); await gwait(3); const k3 = await ev(() => window.__G.actors.filter((a) => a.kind === 'nerovourlo' && !a.dead).map((a) => [+a.x.toFixed(1), +a.z.toFixed(1)])); await shot('bridge-weed'); beat('Water-weeds at the water\'s edge, rooted (they never step)', !!k2 && k2.x0.every((p0) => k3.some((p1) => Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) < 0.3)), { k2, k3 }); }
    else beat('a pack of Water-weeds at the Bridge', false);
    // wading (a quiet Bridge: no pack to grab or push her): a ford's wading cells three metres on along the key nearest its
    // way, walked; then the same way on dry ground
    await open('auto=bridge&lvl=67&flags=' + BR + '&quest=77&q=0&nopacks');
    const wd = await ev(async () => {
      const G = window.__G, z = G.zone, S = z.L.spots, Wd = z.L.wade, pl = G.player, iw = (x, zz) => !!(Wd && Wd[Math.floor(zz) * z.L.w + Math.floor(x)]), K = { d: [1, 0], a: [-1, 0], s: [0, 1], w: [0, -1] };
      window.__immortal = true; window.__ifr11 = true;
      let pick = null;
      for (const fd of S.fords || []) {
        const key = Math.abs(Math.sin(fd.dir)) > Math.abs(Math.cos(fd.dir)) ? (Math.sin(fd.dir) > 0 ? 'd' : 'a') : (Math.cos(fd.dir) > 0 ? 's' : 'w'), r = K[key];
        for (let u = -0.5; u <= 0.5 && !pick; u += 0.1) { const x = fd.x + Math.sin(fd.dir) * (fd.len || 6) * u, zz = fd.z + Math.cos(fd.dir) * (fd.len || 6) * u; let ok = true; for (let s = 0; s <= 3 && ok; s += 0.5) ok = iw(x + r[0] * s, zz + r[1] * s) && z.map.walkable(x + r[0] * s, zz + r[1] * s); if (ok) pick = { x, z: zz, key, r, fd }; }
        if (pick) break;
      }
      if (!pick) return { err: 'no ford three metres long along a key', fords: (S.fords || []).length };
      pl.x = pick.x; pl.z = pick.z; pl.act = null; await window.__gwait(0.3);
      const onA = iw(pl.x, pl.z), v1 = await window.__pace([pick.key], 0.45), onB = iw(pl.x, pl.z);
      const P = window.__open11({ back: 0, ahead: 0, side: 0, far: 4, run: [pick.r[0], pick.r[1], 4], dry: true }); if (!P) return { err: 'no dry ground', onA, v1 };
      pl.x = P.x; pl.z = P.z; pl.act = null; await window.__gwait(0.3);
      const v0 = await window.__pace([pick.key], 0.45);
      return { onA, onB, v1: v1.v, v0: v0.v, k: +(v1.v / Math.max(0.1, v0.v)).toFixed(3), want: window.__act11?.WADE11 ?? 0.8, key: pick.key, ford: { x: +pick.fd.x.toFixed(1), z: +pick.fd.z.toFixed(1), len: pick.fd.len } };
    });
    beat('in a ford she wades: about four fifths of her pace', wd.onA && wd.onB && Math.abs(wd.k - wd.want) < 0.07, wd);
  },
  async road() {
    // (looked at the moment Whitecliff is up, before the hook's 4 s, and at sim 2: the game's clock can outrun this script)
    const pre = await open('auto=town&lvl=64&flags=' + F10 + '&quest=71&q=1&sim=2', () => ({ q: window.__G.hero.quest, road: window.__G.zone.interact.some((i) => i.to === 'reeds'), t: +window.__G.time.toFixed(1) }));
    beat('no River Road before the hook', !!pre && pre.q === 71 && !pre.road, pre);
    const hook = await until(() => window.__G.hero.quest >= 72 ? { q: window.__G.hero.quest, call: !!window.__G.hero.flags.call11, road: !!window.__G.zone.interact.find((i) => i.to === 'reeds'), said: window.__said11('d.hook11') } : null, null, 90000);
    beat('the hook (the carter up from the river, cold at dusk): quest 72, and the River Road is there', hook && hook.q === 72 && hook.call && hook.road && hook.said, hook);
    const sp = await ev(() => { const G = window.__G, it = G.zone.interact.find((i) => i.to === 'reeds'), s = G.zone.L.spots.riverRoad; return it ? { x: +it.x.toFixed(1), z: +it.z.toFixed(1), d: s ? +Math.hypot(it.x - s.x, it.z - s.z).toFixed(1) : -1, label: it.prompt } : null; });
    beat('it leaves Whitecliff by the south-west lane, at its signpost', !!sp && sp.d >= 0 && sp.d < 3 && sp.label === 'exit.reeds', sp);
    await calm();
    await ev(() => { const G = window.__G, it = G.zone.interact.find((i) => i.to === 'reeds'), p = G.zone.map.nearestFloor(it.x + 1.5, it.z - 1.5, 2); G.player.x = p.x; G.player.z = p.z; });
    await gwait(1.5); await shot('road-town');
    await ev(() => window.__G.zone.interact.find((i) => i.to === 'reeds').use());
    await travel('reeds');
    const in1 = await ev(() => { const G = window.__G, it = G.zone.interact.find((i) => i.kind === 'exit' && i.to === 'town'); return { id: G.zone.id, d: it ? +Math.hypot(G.player.x - it.x, G.player.z - it.z).toFixed(1) : -1 }; });
    beat('it takes her down to the Reedbeds, by the way back to town', in1.id === 'reeds' && in1.d >= 0 && in1.d < 8, in1);
    await calm();
    const shut = await ev(async () => { const G = window.__G, it = G.zone.interact.find((i) => i.to === 'bridge'); if (!it) return { err: 'no Bridge-foot' }; it.use(); await window.__gwait(2); return { id: G.zone.id, locked: it.locked || null, said: window.__said11('d.bridgeShut') }; });
    beat('the Bridge-foot is shut while the Master Mason has not rested, and she is told so', shut.id === 'reeds' && shut.locked === 'masonRest' && shut.said, shut);
    await calm();
    await ev(() => { window.__G.hero.flags.masonRest = true; window.__G.zone.interact.find((i) => i.to === 'bridge').use(); });
    await travel('bridge');
    beat('then it takes her down to the Bridge', (await ev(() => window.__G.zone.id)) === 'bridge');
    await calm();
    await ev(() => window.__G.zone.interact.find((i) => i.kind === 'exit' && i.to === 'reeds').use());
    await travel('reeds');
    const back = await ev(() => { const G = window.__G, m = G.zone.L.spots.bridgeFoot; return { id: G.zone.id, d: m ? +Math.hypot(G.player.x - m.x, G.player.z - m.z).toFixed(1) : -1 }; });
    beat('and back up, to the Bridge-foot', back.id === 'reeds' && back.d >= 0 && back.d < 8, back);
    await calm();
    await ev(() => window.__G.zone.interact.find((i) => i.kind === 'exit' && i.to === 'town').use());
    await travel('town');
    const home = await ev(() => { const G = window.__G, it = G.zone.interact.find((i) => i.to === 'reeds'); return { id: G.zone.id, d: it ? +Math.hypot(G.player.x - it.x, G.player.z - it.z).toFixed(1) : -1 }; });
    beat('and home to Whitecliff by the River Road', home.id === 'town' && home.d >= 0 && home.d < 8, home);
  },
  async shadow() {
    await open('auto=reeds&lvl=64&flags=' + RE + '&quest=74&q=0&nopacks');
    const r = await ev(async () => {
      const G = window.__G, z = G.zone, Lg = z.act11.light, pl = G.player, N = window.__N11, D = window.__D11, C = window.__C, out = { N: { pin: N.S.pin, again: N.S.again, take: N.S.take, shade: N.S.shade, shadePinned: N.S.shadePinned } };
      // (__tank: a Stone-folk's smash at sim=6 can take her whole life in one frame, past the refill; a fallen hero pins nothing)
      window.__immortal = window.__tank = true;
      const len = (m) => D(N.S.len) * (m.scale || m.def?.look?.scale || 1) ** 0.5;
      const P = window.__open11({ back: 7, ahead: 3.5, side: 1.2, far: 9 }); if (!P) return { ...out, err: 'no open place in the low light' };
      // (she goes there first, and the camera with her: a shadow is laid only within SHADOW11.far of it)
      out.at = P; pl.x = P.x; pl.z = P.z; pl.act = null; await window.__gwait(0.8);
      // a Stone-folk toward the light from her place, so that its shadow runs over it; her first blow the moment it stands,
      // before the world has laid any shadow of it to step on
      const m = window.__foe11('petras', P.x - Lg.dx * 3, P.z - Lg.dz * 3), X = Math.round(m.hpMax * 0.08), on = (q, u) => { pl.x = q.x + Lg.dx * u; pl.z = q.z + Lg.dz * u; pl.act = null; };
      // (off full life first: a Name of the Seven strikes a foe at full life harder, which is not the shadow's)
      m.hp = m.hpMax * 0.9; m.status.stun = 99; out.d0 = C.damage(pl, m, X, { crit: false });
      const L1 = len(m), mid = (N.S.body + L1) / 2; out.len = +L1.toFixed(2); out.mid = +mid.toFixed(2);
      // past the tip of its shadow (the game's own length, once a frame has laid it): nothing. It stands still for this (at
      // its feet the Stone-folk's own body keeps her off, so that is not asked)
      on(m, L1 + 2); await window.__gwait(0.3); const tipL = m.sh11 || L1; out.tipL = +tipL.toFixed(2);
      out.past = !!(await window.__gwhen(() => { on(m, tipL + 1.0); return m.pin11 > 0; }, 1.5));
      m.status.stun = 0;
      // on it, between its body and its tip: pinned
      const got = await window.__gwhen(() => { on(m, mid); return m.pin11 > 0; }, 6);
      out.pinned = !!got; if (!got) return out;
      const tp = G.time; out.pin = +m.pin11.toFixed(2); out.d1 = C.damage(pl, m, X, { crit: false }); out.k = +(out.d1 / Math.max(1, out.d0)).toFixed(3);
      const x0 = m.x, z0 = m.z, r0 = m.rot;
      await window.__gwait(Math.min(1.2, N.S.pin * 0.6));
      out.held = { moved: +Math.hypot(m.x - x0, m.z - z0).toFixed(2), turned: +Math.abs(Math.atan2(Math.sin(m.rot - r0), Math.cos(m.rot - r0))).toFixed(2), left: +(m.pin11 || 0).toFixed(2) };
      // its pin runs out; she stays on its shadow: not pinned again before its while is up
      await window.__gwhen(() => !(m.pin11 > 0), N.S.pin + 2);
      out.end = +(G.time - tp).toFixed(2);
      let re = null; await window.__gwhen(() => { on(m, mid); if (m.pin11 > 0) re = G.time - tp; return re != null; }, N.S.again + N.S.pin + 3);
      out.re = re == null ? null : +re.toFixed(2);
      if (re == null) out.reWhy = { sh11: +(m.sh11 || 0).toFixed(2), again: +(m.pinAgain11 || 0).toFixed(2), d: +Math.hypot(pl.x - m.x, pl.z - m.z).toFixed(2), dead: !!m.dead, mode: G.mode, panel: G.panel || null, t: +G.time.toFixed(1) };
      out.toast = window.__toast11('shadow11.first'); out.seen = !!G.hero.flags.shadowSeen11; out.bus = (window.__rec11.ev.pinned11 || []).length;
      C.kill(m, pl); await window.__gwait(0.6);
      // a Water-shade: little from a blow until it is pinned, then much; struck down it flows away (no body)
      const s = window.__foe11('neroiskios', P.x - Lg.dx * 3, P.z - Lg.dz * 3), Y = Math.round(s.hpMax * 0.06), ms = (N.S.body + len(s)) / 2;
      s.hp = s.hpMax * 0.9; out.s0 = C.damage(pl, s, Y, { crit: false }); out.sk0 = +(out.s0 / Math.max(1, Y)).toFixed(3); out.shade11 = !!s.def?.shadow11;
      const sg = await window.__gwhen(() => { on(s, ms); return s.pin11 > 0; }, 6);
      out.sPinned = !!sg; if (sg) { out.s1 = C.damage(pl, s, Y, { crit: false }); out.sk = +(out.s1 / Math.max(1, out.s0)).toFixed(2); }
      else out.sWhy = { sh11: +(s.sh11 || 0).toFixed(2), again: +(s.pinAgain11 || 0).toFixed(2), d: +Math.hypot(pl.x - s.x, pl.z - s.z).toFixed(2), dead: !!s.dead, inZ: z.actors.includes(s), mode: G.mode, panel: G.panel || null, t: +G.time.toFixed(1) };
      C.kill(s, pl); out.flowed = !!(await window.__gwhen(() => s.removed, 3)); out.wind = !!s.def?.wind;
      if (!out.flowed) out.fWhy = { dead: !!s.dead, deadT: +(s.deadT || 0).toFixed(2), removed: !!s.removed, inZ: z.actors.includes(s), mode: G.mode, panel: G.panel || null };
      // under a willow (its shade) a foe casts no shadow to step on
      const sh = window.__L11.shadeAt, Wl = (z.L.spots.willows || []).map((w) => z.map.nearestFloor(w.x + 1.6, w.z + 0.4, 1)).find((p) => sh(p.x, p.z) && z.map.walkable(p.x, p.z));
      if (Wl) { const q = window.__foe11('petras', Wl.x, Wl.z), mq = (N.S.body + len(q)) / 2; out.shade = { foe: sh(q.x, q.z), her: sh(Wl.x + Lg.dx * mq, Wl.z + Lg.dz * mq), pinned: !!(await window.__gwhen(() => { q.x = Wl.x; q.z = Wl.z; on(q, mq); return q.pin11 > 0; }, 2.5)) }; C.kill(q, pl); } else out.shade = { err: 'no willow' };
      return out;
    });
    beat('her blow on a foe before any step on its shadow: a plain blow', r.d0 > 0, r);
    beat('past the tip of its shadow she pins nothing', r.pinned != null && !r.past, { past: r.past, len: r.len, tipL: r.tipL, mid: r.mid });
    beat('a step on its shadow pins it; the first time, a word', r.pinned && r.toast?.has && r.toast?.shown && r.seen && r.bus >= 1, { pin: r.pin, toast: r.toast, seen: r.seen, bus: r.bus });
    beat('pinned it neither steps nor turns, and takes more (×' + (r.N?.take ?? 1.35) + ')', r.pinned && r.held && r.held.moved < 0.35 && r.held.turned < 0.15 && Math.abs(r.k - r.N.take) < 0.06, { held: r.held, k: r.k, d0: r.d0, d1: r.d1 });
    beat('the pin lasts its seconds, and it is not pinned again until its while is up', r.pinned && Math.abs(r.end - r.N.pin) < 0.5 && r.re != null && r.re >= r.N.again - 0.4 && r.re <= r.N.again + r.N.pin + 1.5, { end: r.end, re: r.re, N: r.N, why: r.reWhy });
    beat('a Water-shade takes little from a blow until it is pinned', r.shade11 && r.sk0 > 0 && r.sk0 <= r.N.shade + 0.1, { sk0: r.sk0, s0: r.s0 });
    beat('pinned, it takes much', r.sPinned && r.sk >= 4, { sk: r.sk, s1: r.s1, why: r.sWhy });
    beat('struck down it flows away as a shadow: no body', r.flowed && r.wind, { flowed: r.flowed, wind: r.wind, why: r.fWhy });
    beat('in a willow\'s shade a foe casts no shadow to step on', r.shade && r.shade.foe && !r.shade.pinned, r.shade);
    await shot('shadow-end');
  },
  async measure() {
    await open('auto=reeds&lvl=64&flags=' + RE + '&quest=74&q=0&nopacks');
    const r = await ev(async () => {
      const G = window.__G, z = G.zone, A = z.act11, Lg = A.light, pl = G.player, N = window.__N11, D = window.__D11, C = window.__C, I = window.__I, out = { N: { sec: D(N.M.sec), tell: D(N.M.tell), take: N.M.take, move: N.M.move, len: D(N.S.len) } };
      window.__immortal = true;
      const mine = (q) => q.target === pl || q.target == null;
      // her place: her feet, her shadow ahead of her and four metres north of her, all in the low sun
      const P = window.__open11({ back: 1.5, ahead: D(N.S.len) + 2.5, side: 1.5, far: 9, run: [0, -1, 5] }); if (!P) return { ...out, err: 'no open place in the low light' };
      const stand = () => { pl.x = P.x; pl.z = P.z; pl.act = null; pl.kx = pl.kz = 0; };
      stand(); await window.__gwait(0.4);
      out.v0 = (await window.__pace(['w'], 0.5)).v; stand(); await window.__gwait(0.3);
      // a Reed-man eight metres to her side (not toward the light: his own long shadow would run under her and pin him, and
      // pinned he measures nothing); she stands
      const sd = [1, -1].map((s) => ({ x: P.x - Lg.dz * 8 * s, z: P.z + Lg.dx * 8 * s })).find((q) => z.map.walkable(q.x, q.z)) || { x: P.x - Lg.dx * 8, z: P.z - Lg.dz * 8 };
      const m = window.__foe11('kalamias', sd.x, sd.z);
      const told = await window.__gwhen(() => { stand(); return (A.measures || []).find(mine); }, 20);
      out.told = !!told; if (!told) return out;
      // (her shadow's tip as world11 has it, tests' handle __act11.tipOf; else her shadow's length along the light)
      const tip = window.__act11?.tipOf?.(z, pl) || { x: P.x + Lg.dx * out.N.len, z: P.z + Lg.dz * out.N.len }, tt = G.time;
      out.atTip = +Math.hypot(told.x - tip.x, told.z - tip.z).toFixed(2); out.by = (window.__rec11.ev.measure11 || []).filter((e) => e.by === 'kalamias').length;
      // the ring's tell runs out with her shadow's tip in it: Measured
      const got = await window.__gwhen(() => { stand(); return pl.buffs.measured > 0; }, out.N.tell + 2);
      out.tellS = +(G.time - tt).toFixed(2); out.measured = got ? +pl.buffs.measured.toFixed(2) : 0;
      if (!got) return out;
      m.status.stun = 99;   // (the Reed-man held from here: nothing else strikes or slows her)
      await window.__gwait(0.1);
      out.hud = I.has('hud.measured') && [...document.querySelectorAll('#buffs .bf')].some((e) => e.title === I.t('hud.measured'));
      // the same blow (a tenth of her life) Measured and not
      const S = G.stats, b0 = S.block, hz = { x: pl.x, z: pl.z, team: 'hazard', def: {}, level: z.level, radius: 0.5 }, mv = pl.buffs.measured;
      S.block = 0; pl.iframes = 0; pl.hp = pl.hpMax; const h1 = C.damage(hz, pl, 0, { share: 10 }); pl.hp = pl.hpMax;
      delete pl.buffs.measured; const h2 = C.damage(hz, pl, 0, { share: 10 }); pl.buffs.measured = mv; pl.hp = pl.hpMax; S.block = b0;
      out.harm = +(h1 / Math.max(1, h2)).toFixed(3);
      // her pace Measured, north (away from the reed, which stands at her shadow's tip)
      out.v1 = (await window.__pace(['w'], 0.5)).v; out.slow = +(out.v1 / Math.max(0.1, out.v0)).toFixed(3);
      // a step on the reed breaks it at once
      const rd = (A.measures || []).find(mine) || told; pl.x = rd.x + 0.3; pl.z = rd.z; pl.act = null;
      out.snap = !!(await window.__gwhen(() => !(pl.buffs.measured > 0), 1.0)); out.left = (A.measures || []).filter(mine).length;
      await window.__gwait(0.6);   // (its word comes a moment after: world11 says it 0.3 s later)
      out.toasts = { first: window.__toast11('measure11.first'), snap: window.__toast11('measure11.snap') }; out.bus = (window.__rec11.ev.measured11 || []).length;
      // under a willow no Measure lands: her feet in its shade, no shadow of hers
      const sh = window.__L11.shadeAt, Wl = (z.L.spots.willows || []).map((w) => z.map.nearestFloor(w.x + 1.6, w.z + 0.4, 1)).find((p) => sh(p.x, p.z) && z.map.walkable(p.x, p.z));
      if (!Wl) { out.shade = { err: 'no willow' }; return out; }
      const f2 = z.map.nearestFloor(Wl.x - Lg.dx * 8, Wl.z - Lg.dz * 8, 3); m.x = f2.x; m.z = f2.z; m.status.stun = 0;
      const e0 = (window.__rec11.ev.measure11 || []).length, l0 = (window.__rec11.ev.measured11 || []).length, sit = () => { pl.x = Wl.x; pl.z = Wl.z; pl.act = null; };
      const tried = await window.__gwhen(() => { sit(); return (window.__rec11.ev.measure11 || []).length > e0; }, N.M.every + 5);
      await window.__gwhen(() => { sit(); return false; }, out.N.tell + 1);
      out.shade = { tried: !!tried, landed: (window.__rec11.ev.measured11 || []).slice(l0).filter((e) => e.k > 0).length, buff: +(pl.buffs.measured || 0).toFixed(2), inShade: sh(Wl.x, Wl.z) };
      return out;
    });
    beat('a Reed-man\'s Measure is told at the tip of her shadow', r.told && r.atTip < 1.2 && r.by >= 1, { atTip: r.atTip, by: r.by, err: r.err });
    beat('its tell runs out with her shadow\'s tip in the ring: she is Measured, the buff on her row', r.measured > 0 && r.measured <= r.N.sec + 0.3 && Math.abs(r.tellS - r.N.tell) < 0.8 && r.hud, { measured: r.measured, tellS: r.tellS, hud: r.hud, N: r.N });
    beat('Measured, a blow takes more of her (×' + (r.N?.take ?? 1.15) + ')', r.harm != null && Math.abs(r.harm - r.N.take) < 0.05, { harm: r.harm });
    beat('Measured, she walks slower (×' + (r.N?.move ?? 0.75) + ')', r.slow != null && Math.abs(r.slow - r.N.move) < 0.07, { v0: r.v0, v1: r.v1, slow: r.slow });
    beat('a step on the reed breaks it at once', r.snap && r.left === 0, { snap: r.snap, left: r.left });
    beat('the first Measure and the first reed broken each have their word', r.toasts?.first.has && r.toasts.first.shown && r.toasts.snap.has && r.toasts.snap.shown && r.bus >= 1, r.toasts);
    beat('under a willow no Measure lands on her', !!r.shade && r.shade.inShade && r.shade.landed === 0 && !(r.shade.buff > 0), r.shade);
  },
  async posts() {
    await open('auto=reeds&lvl=64&flags=' + RE + '&quest=74&q=0&nopacks');
    await ev(() => { window.__immortal = true; window.__ifr11 = true; });
    const res = [];
    for (let k = 1; k <= 3; k++) {
      await calm();
      // (by the first, a Reed-man: when it is pulled he drops his reed and walks into the water, no body, no loot)
      if (k === 1) await ev(() => { const G = window.__G, it = G.zone.act11.posts.find((p) => p.k === 1); window.__rm = window.__foe11('kalamias', it.x + 7, it.z + 2); window.__pk0 = G.pickups.length; });
      const ok = await touchTill('post11_' + k, () => { const G = window.__G, z = G.zone, pl = G.player, k = [1, 2, 3].find((q) => !G.hero.flags['post11_' + q]), it = z.act11.posts.find((p) => p.k === k); if (!it || pl.act?.name === 'touch') return; const f = z.map.nearestFloor(it.x + 1.1, it.z + 0.3, 2); pl.x = f.x; pl.z = f.z; pl.act = null; pl.blows = 0; it.use(); }, 30);
      if (k === 1) { await gwait(0.6); await shot('posts-pull'); }
      const st = await ev(async (k) => { const G = window.__G, z = G.zone, it = z.act11.posts.find((p) => p.k === k), P = (z.lvl.act11?.posts || []).find((p) => p.k === k), cp = z.checkpoint, Sy = await import('/src/game/story.js'); await window.__gwait(2); return { used: !!it.used, pulled: P ? P.pulled ?? (P.mesh ? P.mesh.visible === false : null) : null, cp: cp ? +Math.hypot(cp.x - it.x, cp.z - it.z).toFixed(1) : -1, toast: window.__toast11(k >= 3 ? 'post11.all' : 'post11.done', k), bus: (window.__rec11.ev.post11 || []).filter((e) => e.n === k).length, qt: Sy.questText(), want: k < 3 ? window.__I.t('q.74', k) : null }; }, k);
      res.push({ k, ok, ...st });
      if (k === 1) { const rm = await until(() => { const m = window.__rm, G = window.__G; return m.removed ? { removed: true, loot: G.pickups.length - window.__pk0 } : null; }, null, 60000); beat('the Reed-man by the first drops his reed and walks into the water: no body, no loot', !!rm && rm.loot === 0, rm || await ev(() => ({ dead: !!window.__rm.dead, home: !!window.__rm.home11, x: +window.__rm.x.toFixed(1), z: +window.__rm.z.toFixed(1) }))); }
    }
    beat('the three measuring posts pulled by hand: each bundle gone, a place to wake, its word', res.every((r) => r.ok && r.used && r.pulled !== false && r.cp >= 0 && r.cp < 8 && r.toast.has && r.toast.shown && r.bus >= 1), res);
    beat('the quest counts them (1/3, 2/3)', res.filter((r) => r.k < 3).every((r) => r.qt === r.want), res.map((r) => ({ k: r.k, qt: r.qt, want: r.want })));
    const end = await until(() => window.__G.hero.quest === 75 ? { q: 75, words: [1, 2, 3].map((n) => window.__said11('d.post.' + n)) } : null, null, 30000);
    beat('all three: a word after each, and quest 75', !!end && end.words.every(Boolean), end || await ev(() => ({ q: window.__G.hero.quest })));
  },
  async waters() {
    // shut until Halda has given her word (asta11, or the act done: world11 springLook, contract §12): a touch on a basin
    // calls nothing. (Asked of a hero at 71, before the hook; one who takes the River Road before Halda's word is moved on
    // to 74 as she comes down to the Reedbeds, story.js, and her basins stay shut until the word)
    await open('auto=reeds&lvl=64&flags=' + F10 + '&quest=71&q=0&nopacks');
    const shut = await ev(async () => { const G = window.__G, z = G.zone, it = z.act11.springs.find((s) => s.k === 1), pl = G.player; window.__immortal = true; const f = z.map.nearestFloor(it.x + 1.1, it.z + 0.2, 2); pl.x = f.x; pl.z = f.z; pl.act = null; pl.blows = 0; it.use(); await window.__gwait(4); return { flag: !!G.hero.flags.water11_1, used: !!it.used, toast: window.__toast11('water11.shut') }; });
    beat('the Nine Waters are shut until Halda has sung Asta\'s song: a touch calls nothing', !shut.flag, shut);
    await open('auto=reeds&lvl=64&flags=' + RE + '&quest=74&q=0&nopacks');
    await ev(() => { window.__immortal = true; window.__ifr11 = true; });
    let n = 0;
    const call = async (k) => { for (let i = 0; i < 5; i++) { await ev((k) => { const G = window.__G, z = G.zone, it = z.act11.springs.find((s) => s.k === k), pl = G.player; if (!it || pl.act?.name === 'touch') return; const f = z.map.nearestFloor(it.x + 1.1, it.z + 0.2, 2); pl.x = f.x; pl.z = f.z; pl.act = null; pl.blows = 0; it.use(); }, k); if (await until((k) => window.__G.hero.flags['water11_' + k] ? true : null, k, 12000)) return true; } return false; };
    for (let k = 1; k <= 5; k++) { if (await call(k)) n++; if (k === 1) { await gwait(1.2); await shot('waters-reeds'); } }
    await gwait(2.5);
    const c5 = await ev(() => ({ done: window.__toast11('water11.done', window.__I.t('water11.name.1')), named: window.__I.has('water11.name.1') && window.__I.has('water11.name.9'), count: window.__toast11('q.waters', 5), clear: (window.__G.zone.lvl.act11?.springs || []).map((s) => s.clear ?? null) }));
    beat('the five of the Reedbeds called by their names from Asta\'s song, each counted', n === 5 && c5.done.shown && c5.named && c5.count.has && c5.count.shown && !c5.clear.includes(false), { n, ...c5 });
    await calm();
    await ev(() => { window.__G.hero.flags.masonRest = true; window.__G.zone.interact.find((i) => i.to === 'bridge').use(); });
    await travel('bridge');
    for (let k = 6; k <= 9; k++) { if (await call(k)) n++; if (k === 6) { await gwait(1.2); await shot('waters-bridge'); } }
    await gwait(4);
    const end = await ev(() => ({ all: !!window.__G.hero.flags.waters11, word: window.__toast11('q.watersAll'), count: window.__toast11('q.waters', 9), used: window.__G.zone.act11.springs.every((s) => s.used), bus: (window.__rec11.ev.water11 || []).length, clear: (window.__G.zone.lvl.act11?.springs || []).map((s) => s.clear ?? null) }));
    beat('and the four at the Bridge: all nine called (waters11), its word', n === 9 && end.all && end.used && end.word.has && end.word.shown && end.count.shown && end.bus >= 4 && !end.clear.includes(false), { n, ...end });
  },
  async stones() {
    await open('auto=bridge&lvl=67&flags=' + BR + '&quest=77&q=0&nopacks');
    const L0 = await ev(() => { const z = window.__G.zone, m = z.map, lane = window.__lane11; return (z.act11.lanes || []).map((l0) => { const l = lane(l0), e = { x: l.x + Math.sin(l.dir) * l.len, z: l.z + Math.cos(l.dir) * l.len }; return { k: l.k, pier: l.pier, len: +(+l.len).toFixed(1), top: m.walkable(l.x, l.z), wet: !m.walkable(e.x, e.z) }; }); });
    beat('the River\'s Stones: 8 to 12 lanes, each from open floor on the bank down to the water, each with its pier', L0.length >= 8 && L0.length <= 12 && L0.every((l) => l.pier >= 0 && l.pier <= 3 && l.top), { n: L0.length, lanes: L0 });
    const r = await ev(async () => {
      const G = window.__G, z = G.zone, A = z.act11, pl = G.player, N = window.__N11, D = window.__D11, lane = window.__lane11, B = await import('/src/ui/bus.js'), out = { N: { share: N.R.share, foe: N.R.foe } };
      window.__immortal = false; window.__ifr11 = false; pl.hp = pl.hpMax; pl.iframes = 0;
      const ls = A.lanes.map(lane), l1 = ls.find((q) => q.pier === 1) || ls.find((q) => q.pier > 0); if (!l1) return { ...out, err: 'no lane by a pier' };
      const along = (g, x, zz) => (x - g.x) * Math.sin(g.dir) + (zz - g.z) * Math.cos(g.dir), wet = (x, zz) => { const i = Math.floor(zz) * z.L.w + Math.floor(x); return !!(z.L.low && z.L.low[i]); };
      // a Stone-folk held (stunned) further down the lane than she stands: the stones find it too
      const foe = window.__foe11('petras', l1.x, l1.z, { aggro: false }); foe.status.stun = 999;
      let cur = null; const put = (g) => { const p = window.__laneAt(g, 0.35), f = window.__laneAt(g, 0.6); pl.x = p.x; pl.z = p.z; pl.act = null; pl.kx = pl.kz = 0; foe.x = f.x; foe.z = f.z; cur = g; };
      put(l1);
      // (whichever lane the bank tells, she and the Stone-folk are in it at that moment: the bus's word; the bank's clock
      // brought to its next tell, world11's stoneT, so the test does not wait out STONES11.every)
      let follow = true; B.on('stones11', (q) => { if (follow) put(lane(q)); });
      const e0 = (window.__rec11.ev.stones11 || []).length; if (A.stoneT > 0.3) A.stoneT = 0.3;
      out.bank = !!(await window.__gwhen(() => (window.__rec11.ev.stones11 || []).length > e0, 3));
      if (!out.bank && window.__act11?.laneTell) window.__act11.laneTell(z, A.lanes.find((q) => lane(q) === l1) || l1);
      const h0 = window.__rec11.hurt.length, fh0 = foe.hp, hit = await window.__gwhen(() => window.__rec11.hurt.length > h0 ? window.__rec11.hurt[h0] : null, D(N.R.every) * 4 + 6);
      follow = false;
      if (!hit) return { ...out, err: 'no stone reached her', told: (window.__rec11.ev.stones11 || []).length };
      out.lost = +(hit.f * 100).toFixed(1); out.lane = { k: cur.k, pier: cur.pier };
      const p0 = window.__laneAt(cur, 0.35); await window.__gwait(1.0);
      out.push = { u0: +along(cur, p0.x, p0.z).toFixed(2), u1: +along(cur, pl.x, pl.z).toFixed(2), floor: z.map.walkable(pl.x, pl.z) && !wet(pl.x, pl.z) };
      out.foe = +((fh0 - foe.hp) / foe.hpMax * 100).toFixed(1); out.toast = window.__toast11('stones11.first');
      window.__C.kill(foe, pl); window.__immortal = true; window.__ifr11 = true;
      return out;
    });
    beat('the bank tells a lane by itself when she is near the lanes', !!r.bank, { bank: r.bank });
    beat('a lane told rolls its stones on her: a share of her life (about ' + N11.R.share + '%)', r.lost >= r.N.share * 0.6 && r.lost <= r.N.share * 1.4, r);
    beat('pushed down the lane toward the water, never into it', !!r.push && r.push.u1 > r.push.u0 + 0.15 && r.push.floor, r.push);
    beat('a foe in the lane is struck too (a share of its own life)', r.foe >= r.N?.foe * 0.6, { foe: r.foe });
    beat('the first time, a word', r.toast?.has && r.toast?.shown, r.toast);
    // her lane's pier read: from then on that pier's lanes sleep (and the arena's sleep while no fight is on)
    const pk = r.lane?.pier || 1;
    await ev((k) => { window.__pk11 = k; window.__immortal = true; window.__ifr11 = true; }, pk);
    const read = await touchTill('pier11_' + pk, () => { const G = window.__G, z = G.zone, pl = G.player, it = z.act11.piers.find((p) => p.k === window.__pk11); if (!it || pl.act?.name === 'touch') return; const f = z.map.nearestFloor(it.x + 0.9, it.z + 0.9, 2); pl.x = f.x; pl.z = f.z; pl.act = null; pl.blows = 0; it.use(); }, 30);
    await calm();
    const sl = await ev(async (k) => {
      const G = window.__G, A = G.zone.act11, pl = G.player, N = window.__N11, D = window.__D11, ls = A.lanes.map(window.__lane11), E = () => window.__rec11.ev.stones11 || [];
      const mine = ls.find((q) => q.pier === k), arena = ls.find((q) => q.pier === 0), sit = (g) => { const p = window.__laneAt(g, 0.35); pl.x = p.x; pl.z = p.z; pl.act = null; }, n0 = E().length, t0 = G.time;
      await window.__gwhen(() => { sit(mine); return false; }, D(N.R.every) * 3);
      const byPier = E().slice(n0).filter((e) => e.pier === k).length, n1 = E().length;
      if (arena) await window.__gwhen(() => { sit(arena); return false; }, D(N.R.every) * 2.5);
      return { byPier, told: n1 - n0, arena: arena ? E().slice(n1).filter((e) => e.pier === 0).length : null, s: +(G.time - t0).toFixed(1) };
    }, pk);
    beat('none from the lanes of a read pier', read && sl.byPier === 0, { read, ...sl });
    beat('none from the arena\'s lanes while no fight is on', sl.arena === 0, sl);
  },
  async piers() {
    await open('auto=bridge&lvl=67&flags=' + BR + '&quest=77&q=0&nopacks');
    await ev(() => { window.__immortal = true; window.__ifr11 = true; });
    const res = []; let name = null;
    for (let k = 1; k <= 3; k++) {
      await calm();
      await ev((k) => { window.__pk11 = k; }, k);
      const ok = await touchTill('pier11_' + k, () => { const G = window.__G, z = G.zone, pl = G.player, it = z.act11.piers.find((p) => p.k === window.__pk11); if (!it || pl.act?.name === 'touch') return; const f = z.map.nearestFloor(it.x + 0.9, it.z + 0.9, 2); pl.x = f.x; pl.z = f.z; pl.act = null; pl.blows = 0; it.use(); }, 30);
      // (the third memory shows the river's name carved on the old keystone: looked for while it is on the page)
      if (k === 3) name = await until(() => { const re = /ΚΑΛΛΙΡΡΟΗ|Καλλιρρόη|KALLIRR|Kallirr/i; return re.test(document.body.innerText) || window.__rec11.lines.some((q) => re.test(window.__I.t(q))) ? true : null; }, null, 20000, 100);
      if (k === 1) { await gwait(0.8); await shot('piers-read'); }
      const st = await until((k) => { const z = window.__G.zone, P = z.lvl.act11 || {}, a = (P.arches || []).find((q) => q.k === k), p = (P.piers || []).find((q) => q.k === k), it = z.act11.piers.find((q) => q.k === k), cp = z.checkpoint, u = a ? +(a.u ?? (a.built ? 1 : 0)) : null; return u != null && u >= 0.99 ? { u, read: p ? p.read ?? null : null, used: !!it.used, cp: cp ? +Math.hypot(cp.x - it.x, cp.z - it.z).toFixed(1) : -1 } : null; }, k, 40000);
      res.push({ k, ok, st });
      await calm(); if (k === 2) await shot('piers-arches');
    }
    await gwait(3);
    const end = await ev(() => { const G = window.__G, R = window.__rec11; return { n: [1, 2, 3].filter((k) => G.hero.flags['pier11_' + k]).length, q: G.hero.quest, all: window.__toast11('pier11.all', 3), done: window.__toast11('pier11.done', 1), bus: (R.ev.pier11 || []).map((e) => e.n), mem: [1, 2, 3].map((k) => [1, 2, 3].every((i) => R.lines.includes('d.memory11.' + k + '.' + i))), words: [1, 2, 3].map((n) => window.__said11('d.pier.' + n)) }; });
    beat('the three old foundation stones read by hand: each arch stands for the night, each a place to wake', res.every((r) => r.ok && r.st && r.st.used && r.st.read !== false && r.st.cp >= 0 && r.st.cp < 9), res);
    beat('each a memory of the old masons who asked the river by her name (three lines), then a word', end.mem.every(Boolean) && end.words.every(Boolean), { mem: end.mem, words: end.words });
    beat('the third shows the river\'s name: ΚΑΛΛΙΡΡΟΗ', !!name);
    beat('all three: their word, the count, quest 78', end.n === 3 && end.all.has && end.all.shown && end.done.shown && [1, 2, 3].every((n) => end.bus.includes(n)) && end.q === 78, end);
    await shot('piers-done');
  },
  async mastoras() {
    await pg.setViewportSize({ width: 960, height: 540 });
    await open('auto=reeds&lvl=64&flags=' + RE + ',post11_1,post11_2&quest=74&q=0&nopacks');
    await ev(() => { window.__immortal = true; const G = window.__G, A = G.zone.L.spots.arena, p = G.zone.map.nearestFloor(A.x, A.z - 8, 3); G.player.x = p.x; G.player.z = p.z; });
    await gwait(6);
    beat('the Master Mason is held back while a measuring post still stands', !(await ev(() => window.__G.actors.some((m) => m.kind === 'mastoras'))));
    await open('auto=reeds&lvl=64&flags=' + RE + ',post11_1,post11_2,post11_3&quest=75&q=0&nopacks');
    await ev(() => { window.__immortal = window.__tank = true; const G = window.__G, A = G.zone.L.spots.arena, p = G.zone.map.nearestFloor(A.x, A.z - 8, 3); G.player.x = p.x; G.player.z = p.z; });
    const b = await until(() => { const a = window.__G.actors.find((m) => m.kind === 'mastoras'), k = window.__G.zone.L.spots.keystone; return a && a.awake ? { hp: Math.round(a.hpMax), lvl: a.level, ks: k ? +Math.hypot(a.x - k.x, a.z - k.z).toFixed(1) : -1 } : null; }, null, 40000);
    beat('he wakes in the Stone-yard by the keystone once the three posts are pulled', !!b, b);
    await gwait(2); await shot('mastoras-fight');
    // a step on his long shadow: a stagger, and more from her blows a while
    const pin = await ev(async () => { const G = window.__G, a = G.actors.find((m) => m.kind === 'mastoras'), Lg = G.zone.act11.light, pl = G.player, N = window.__N11, u = Math.min(N.S.boss.len - 1, Math.max(N.S.body + a.radius + 1, N.S.boss.len * 0.55)), on = () => { pl.x = a.x + Lg.dx * u; pl.z = a.z + Lg.dz * u; pl.act = null; }; const got = await window.__gwhen(() => { on(); return a.pinT11 > 0; }, 10); return { got: !!got, pinT: +(a.pinT11 || 0).toFixed(2), dazed: +(a.dazed || 0).toFixed(2), u: +u.toFixed(1), shade: window.__L11.shadeAt(a.x, a.z) }; });
    beat('a step on his long shadow staggers him and opens him to blows a while', pin.got && pin.pinT > 0 && pin.dazed > 0.3, pin);
    await ev(() => { const a = window.__G.actors.find((m) => m.kind === 'mastoras'); a.hp = a.hpMax * 0.6; });
    const r1 = await until(() => window.__G.zone.act11.ring?.ready ? window.__toast11('ring11.ready') : null, null, 10000);
    beat('at 66% his ring is ready at the rim, and she is told', r1 && r1.has && r1.shown, r1);
    const g1 = await give('ring');
    const s1 = await ev(() => window.__rec11.stop.find((e) => e.ev === 'mastorasStop' && e.k === 1) || null);
    beat('given: he stops, open to blows', g1 && s1 && Math.max(s1.dazed, (s1.dazed2 ?? 0) + 0.2) >= 4.5, s1);
    await ev(() => { const a = window.__G.actors.find((m) => m.kind === 'mastoras'); a.dazed = 0; a.hp = a.hpMax * 0.3; });
    const r2 = await until(() => window.__G.zone.act11.bread?.ready ? window.__toast11('bread11.ready') : null, null, 10000);
    beat('at 33% the masons\' bread and salt on the keystone, and she is told', r2 && r2.has && r2.shown, r2);
    const g2 = await give('bread');
    const s2 = await ev(() => window.__rec11.stop.find((e) => e.ev === 'mastorasStop' && e.k === 2) || null);
    beat('given: he stops again', g2 && s2 && Math.max(s2.dazed, (s2.dazed2 ?? 0) + 0.2) >= 4.5, s2);
    await ev(() => { const G = window.__G, a = G.actors.find((m) => m.kind === 'mastoras'), p = G.zone.map.nearestFloor(a.x + 3.5, a.z + 1, 2); a.dazed = 0; G.player.x = p.x; G.player.z = p.z; });
    const mv = await until(() => { const L = window.__act7?.AI_LOG || {}; return (L['mastoras:measure'] || 0) >= 1 && (L['mastoras:block'] || 0) >= 1 && (L['mastoras:plumb'] || 0) >= 1 && ((L['mastoras:hammer'] || 0) + (L['mastoras:reedmen'] || 0)) >= 1 ? { measure: L['mastoras:measure'], block: L['mastoras:block'], plumb: L['mastoras:plumb'], hammer: L['mastoras:hammer'], reedmen: L['mastoras:reedmen'] } : null; }, null, 150000, 500);
    beat('his moves: the Measure, the rolling block, the plumb line\'s whirl, the hammer or his Reed-men', !!mv, mv || await ev(() => Object.fromEntries(Object.entries(window.__act7?.AI_LOG || {}).filter(([k]) => k.startsWith('mastoras')))));
    // (told or landed: his tell runs past the moment the move is counted; waited for)
    const ms = await until(() => (window.__rec11.ev.measure11 || []).filter((e) => e.by === 'mastoras').length || null, null, 40000) || 0;
    beat('his Measure finds her', ms >= 1, { measures: ms });
    await shot('mastoras-moves');
    const fl0 = await toFloor('mastoras');
    const fl = await until(() => { const a = window.__G.actors.find((m) => m.kind === 'mastoras'), it = window.__G.zone.act11.reed; return a && (a.floored || a.hp <= a.hpMax * 0.0505) && !it.used ? { hp: +(a.hp / a.hpMax).toFixed(3), bare: true, toast: window.__toast11('reedK.bare') } : null; }, null, 15000);
    beat('blows cannot take him under a twentieth: there his own measured reed is bare to the hand', fl && fl.hp >= 0.049 && fl.toast.has && fl.toast.shown, fl || fl0);
    const q75 = await ev(async () => ({ qt: (await import('/src/game/story.js')).questText(), want: window.__I.t('q.75b') }));
    beat('the quest says so (75b: take his reed with your own hand)', !!q75.want && q75.qt === q75.want && q75.want !== 'q.75b', q75);
    for (let i = 0; i < 60 && !(await ev(() => !!window.__G.hero.flags.masonRest)); i++) {
      await ev(() => { const G = window.__G, z = G.zone, a = G.actors.find((m) => m.kind === 'mastoras'), it = z.act11.reed, pl = G.player; pl.iframes = 3; if (a && !a.dead) { a.dazed = Math.max(a.dazed || 0, 3); a.move = null; } for (const m of G.actors) if (m.kind === 'kalamias' && !m.dead) window.__C.kill(m, pl); if (a && (!pl.act || pl.act.name !== 'touch')) { const p = z.map.nearestFloor(a.x + 1.2, a.z + 0.4, 2); pl.x = p.x; pl.z = p.z; pl.act = null; pl.blows = 0; it.x = a.x; it.z = a.z; it.use(); } });
      await pg.waitForTimeout(500);
    }
    const rest = await ev(() => window.__G.hero.flags.masonRest ? { q: window.__G.hero.quest, bus: (window.__rec11.ev.bossRest || []).map((e) => e.k) } : null);
    beat('taken by hand: he rests (masonRest)', !!rest && rest.bus.includes('mastoras'), rest);
    await gwait(5); await shot('mastoras-rest');
    // (his word after comes a few seconds after the quest moves on: both waited for)
    const after = await until(() => { const G = window.__G, z = G.zone; return G.hero.quest === 76 && window.__said11('d.mastoras.after') ? { open: !!z.interact.find((i) => i.to === 'bridge') && !!G.hero.flags.masonRest, body: !!z.boss && !z.boss.removed, leg: !!G.hero.flags.legFrom_mastoras, words: ['d.mastoras.rest', 'd.mastoras.after'].map((k) => window.__said11(k)) } : null; }, null, 40000);
    beat('he sits on the keystone (his body stays), «ask the river»; the Bridge-foot open, his legendary fell, quest 76', !!after && after.open && after.body && after.leg && after.words.every(Boolean), after || await ev(() => ({ q: window.__G.hero.quest })));
  },
  async stoicheio() {
    await pg.setViewportSize({ width: 960, height: 540 });
    // (she stands on the beach's side away from the Deep Pool)
    const beach = () => ev(() => { const G = window.__G, S = G.zone.L.spots, A = S.arena, P = S.pool || A, dx = A.x - P.x, dz = A.z - P.z, l = Math.hypot(dx, dz) || 1, p = G.zone.map.nearestFloor(A.x + (dx / l) * 8, A.z + (dz / l) * 8, 4); G.player.x = p.x; G.player.z = p.z; });
    await open('auto=bridge&lvl=67&flags=' + BR + ',pier11_1,pier11_2&quest=77&q=0&nopacks');
    await ev(() => { window.__immortal = true; window.__ifr11 = true; }); await beach();
    await gwait(6);
    beat('the Stoicheio is held back while an old pier is still unread', !(await ev(() => window.__G.actors.some((m) => m.kind === 'stoicheio'))));
    await open('auto=bridge&lvl=67&flags=' + BR + ',pier11_1,pier11_2,pier11_3&quest=78&q=0&nopacks');
    await ev(() => { window.__immortal = window.__tank = true; }); await beach();
    const b = await until(() => { const a = window.__G.actors.find((m) => m.kind === 'stoicheio'); return a && a.awake ? { hp: Math.round(a.hpMax), lvl: a.level } : null; }, null, 40000);
    beat('it rises from the Deep Pool at the beach once the three piers are read', !!b, b);
    await gwait(2); await shot('stoicheio-fight');
    await ev(() => { const a = window.__G.actors.find((m) => m.kind === 'stoicheio'); a.hp = a.hpMax * 0.6; });
    const r1 = await until(() => window.__G.zone.act11.lamps?.find((q) => q.k === 1)?.ready ? window.__toast11('lamp11.ready') : null, null, 10000);
    beat('at 66% a lamp on the rim is ready, and she is told', r1 && r1.has && r1.shown, r1);
    const g1 = await give('lamps', 1);
    const s1 = await ev(() => window.__rec11.stop.find((e) => e.ev === 'stoicheioLamp' && e.k === 1) || null);
    beat('lit: it stops to look at the light, open to blows', g1 && s1 && Math.max(s1.dazed, (s1.dazed2 ?? 0) + 0.2) >= 4.5, s1);
    await ev(() => { const a = window.__G.actors.find((m) => m.kind === 'stoicheio'); a.dazed = 0; a.hp = a.hpMax * 0.3; });
    const r2 = await until(() => window.__G.zone.act11.lamps?.find((q) => q.k === 2)?.ready ? true : null, null, 10000);
    beat('at 33% the second lamp', !!r2);
    const g2 = await give('lamps', 2);
    const s2 = await ev(() => window.__rec11.stop.find((e) => e.ev === 'stoicheioLamp' && e.k === 2) || null);
    beat('lit: it stops again', g2 && s2 && Math.max(s2.dazed, (s2.dazed2 ?? 0) + 0.2) >= 4.5, s2);
    // (she stands 8 m off: past its dive's reach of 6.5 m, inside its coil's 9 and its spout's 13)
    await ev(() => { const G = window.__G, S = G.zone.L.spots, a = G.actors.find((m) => m.kind === 'stoicheio'), P = S.pool || S.arena, dx = a.x - P.x, dz = a.z - P.z, l = Math.hypot(dx, dz) || 1, p = G.zone.map.nearestFloor(a.x + (dx / l) * 8, a.z + (dz / l) * 8, 3); a.dazed = 0; G.player.x = p.x; G.player.z = p.z; });
    const mv = await until(() => { const L = window.__act7?.AI_LOG || {}; return (L['stoicheio:dive'] || 0) >= 1 && (L['stoicheio:spout'] || 0) >= 1 && ((L['stoicheio:strike'] || 0) + (L['stoicheio:coil'] || 0)) >= 1 && (L['stoicheio:pull'] || 0) >= 1 ? { dive: L['stoicheio:dive'], spout: L['stoicheio:spout'], strike: L['stoicheio:strike'], coil: L['stoicheio:coil'], pull: L['stoicheio:pull'], weed: L['stoicheio:weed'] } : null; }, null, 180000, 500);
    beat('its moves: the dive, the spout, the strike or the coil, the pull of the beach in its last phase', !!mv, mv || await ev(() => Object.fromEntries(Object.entries(window.__act7?.AI_LOG || {}).filter(([k]) => k.startsWith('stoicheio')))));
    const dry = await ev(() => { const G = window.__G, pl = G.player, z = G.zone, i = Math.floor(pl.z) * z.L.w + Math.floor(pl.x); return z.map.walkable(pl.x, pl.z) && !(z.L.low && z.L.low[i]); });
    beat('after its pulls she is still on the beach, never in the water', dry);
    await shot('stoicheio-moves');
    const fl0 = await toFloor('stoicheio');
    const fl = await until(() => { const a = window.__G.actors.find((m) => m.kind === 'stoicheio'), it = window.__G.zone.act11.name; return a && (a.floored || a.hp <= a.hpMax * 0.0505) && !it.used ? { hp: +(a.hp / a.hpMax).toFixed(3), toast: window.__toast11('name11.bare') } : null; }, null, 15000);
    beat('blows cannot take it under a twentieth: there the name stone at the water\'s edge is bare', fl && fl.hp >= 0.049 && fl.toast.has && fl.toast.shown, fl || fl0);
    const qt = await ev(async () => ({ qt: (await import('/src/game/story.js')).questText(), want: window.__I.t('q.78b') }));
    beat('the quest says so (78b: call the river by her name)', !!qt.want && qt.qt === qt.want && qt.want !== 'q.78b', qt);
    for (let i = 0; i < 60 && !(await ev(() => !!window.__G.hero.flags.riverRest)); i++) {
      await ev(() => { const G = window.__G, z = G.zone, a = G.actors.find((m) => m.kind === 'stoicheio'), it = z.act11.name, pl = G.player; pl.iframes = 3; if (a && !a.dead) { a.dazed = Math.max(a.dazed || 0, 3); a.move = null; } for (const m of G.actors) if (m.kind === 'nerovourlo' && !m.dead) window.__C.kill(m, pl); if (!pl.act || pl.act.name !== 'touch') { const p = z.map.nearestFloor(it.x + 0.9, it.z + 0.9, 2); pl.x = p.x; pl.z = p.z; pl.act = null; pl.blows = 0; it.use(); } });
      await pg.waitForTimeout(500);
    }
    const rest = await ev(() => window.__G.hero.flags.riverRest ? { q: window.__G.hero.quest, bus: (window.__rec11.ev.bossRest || []).map((e) => e.k) } : null);
    beat('called by her name: it lies down in its bed (riverRest)', !!rest && rest.bus.includes('stoicheio'), rest);
    await pg.waitForTimeout(6000); await shot('stoicheio-rest');
    const after = await ev(() => { const G = window.__G, z = G.zone, P = z.lvl.act11 || {}; return { calm: !!z.act11.calm && !!P.pool?.calm, body: !!z.boss && !z.boss.removed, leg: !!G.hero.flags.legFrom_stoicheio, said: window.__said11('d.stoicheio.rest') }; });
    beat('the pool calms; it lies there still; its legendary fell', after.calm && after.body && after.leg, after);
  },
  async play11() {
    // the whole act with its story on, from Whitecliff after Act X to the act's panel, its blessing and Halda at home
    await pg.setViewportSize({ width: 960, height: 540 });
    await open('auto=town&lvl=64&flags=' + F10 + '&quest=71&q=0&nopacks');
    await ev(() => { window.__immortal = true; });
    const npcAt = (re) => ev((re) => { const G = window.__G, it = G.zone.interact.find((i) => i.kind === 'npc' && new RegExp(re, 'i').test(i.npc || '')); if (!it) return null; const p = G.zone.map.nearestFloor(it.x + 1.5, it.z, 2); G.player.x = p.x; G.player.z = p.z; G.player.act = null; it.use(); return it.npc; }, re);
    // (its line is the road test's to hear, at sim 2: at sim 6 the hook's 4 s can come before this page side is in)
    const h0 = await W(() => window.__G.hero.quest === 72 && !!window.__G.hero.flags.call11);
    beat('the hook in Whitecliff: the carter up from the river, cold at dusk; quest 72', h0, await ev(() => ({ q: window.__G.hero.quest, said: window.__said11('d.hook11') })));
    await calm();
    await npcAt('^smith$');
    const h1 = await W(() => window.__G.hero.quest === 73 && !!window.__G.hero.flags.asta11);
    const hl = await ev(() => [1, 2, 3, 4, 5].filter((i) => window.__rec11.lines.includes('d.halda11.' + i)).length);
    beat('Halda: the masons\' old law, the measured reed, Asta\'s song of the nine waters; quest 73', h1 && hl === 5, { lines: hl });
    await calm();
    await ev(() => window.__G.zone.interact.find((i) => i.to === 'reeds').use());
    beat('the River Road to the Reedbeds: quest 74', await W(() => window.__G.zone.id === 'reeds' && window.__G.hero.quest === 74), await ev(() => ({ z: window.__G.zone.id, q: window.__G.hero.quest, words: ['d.reeds.1', 'd.reeds.2'].map((k) => window.__said11(k)) })));
    await calm();
    const fk = await npcAt(NPC11.ferryman);
    beat('old Stamatis: his shadow was measured; the three posts', !!fk && (await W(() => window.__said11('d.ferryman.1') && window.__said11('d.ferryman.3'), null, 60000)), { kind: fk });
    await calm();
    const lk = await npcAt(NPC11.lias);
    beat('young Lias: the master measured his own shadow first, and means to wall it in tonight', !!lk && (await W(() => window.__said11('d.lias.1'), null, 60000)), { kind: lk });
    await calm();
    const mk = await npcAt(NPC11.masons);
    beat('a mason says nothing, ashamed', !!mk && (await W(() => window.__said11('d.mason11'), null, 60000)), { kind: mk });
    await ev(() => { window.__ifr11 = true; });
    for (const k of [1, 2, 3]) {
      await calm();
      await touchTill('post11_' + k, () => { const G = window.__G, z = G.zone, pl = G.player, k = [1, 2, 3].find((q) => !G.hero.flags['post11_' + q]), it = z.act11.posts.find((p) => p.k === k); if (!it) return; for (const m of G.actors) if (m.team === 'foe' && !m.prop && !m.dead && Math.hypot(m.x - pl.x, m.z - pl.z) < 9) window.__C.kill(m, pl); if (!pl.act || pl.act.name !== 'touch') { const f = z.map.nearestFloor(it.x + 1.1, it.z + 0.3, 2); pl.x = f.x; pl.z = f.z; pl.act = null; pl.blows = 0; it.use(); } });
      await gwait(2.5);
    }
    beat('the three posts pulled, the shadows home: quest 75', await W(() => window.__G.hero.quest === 75, null, 30000), await ev(() => window.__G.hero.quest));
    await calm();
    await ev(() => { const G = window.__G, A = G.zone.L.spots.arena, p = G.zone.map.nearestFloor(A.x, A.z - 8, 3); G.player.x = p.x; G.player.z = p.z; });
    await W(() => !!window.__G.zone.boss?.awake, null, 60000);
    for (let i = 0; i < 60 && !(await ev(() => { const b = window.__G.zone.boss; return !!b && (b.floored || b.hp <= b.hpMax * 0.0505); })); i++) { await ev(() => { const G = window.__G, b = G.zone.boss; G.player.iframes = 3; if (b && !b.dead) window.__C.damage(G.player, b, b.hpMax * 0.2, { pure: true }); }); await pg.waitForTimeout(500); }
    beat('the Master Mason brought to his floor: his own measured reed bare to the hand', await W(() => !window.__G.zone.act11.reed.used, null, 20000), await qtext());
    for (let i = 0; i < 80 && !(await ev(() => !!window.__G.hero.flags.masonRest)); i++) {
      await ev(() => { const G = window.__G, z = G.zone, b = z.boss, it = z.act11.reed, pl = G.player; pl.iframes = 3; if (b && !b.dead) { b.dazed = Math.max(b.dazed || 0, 3); b.move = null; } for (const m of G.actors) if (m.team === 'foe' && !m.boss && !m.prop && !m.dead) window.__C.kill(m, pl); if (b && (!pl.act || pl.act.name !== 'touch')) { const p = z.map.nearestFloor(b.x + 1.2, b.z + 0.4, 2); pl.x = p.x; pl.z = p.z; pl.act = null; pl.blows = 0; it.x = b.x; it.z = b.z; it.use(); } });
      await pg.waitForTimeout(500);
    }
    beat('his reed taken: he sits on the keystone, «ask the river»; quest 76', await W(() => !!window.__G.hero.flags.masonRest && window.__G.hero.quest === 76, null, 30000), await ev(() => ({ q: window.__G.hero.quest, rest: window.__said11('d.mastoras.rest') })));
    await gwait(6); await calm();
    await ev(() => window.__G.zone.interact.find((i) => i.to === 'bridge').use());
    beat('the Bridge-foot, down to the river under the bridge: quest 77', await W(() => window.__G.zone.id === 'bridge' && window.__G.hero.quest === 77), await ev(() => ({ z: window.__G.zone.id, q: window.__G.hero.quest, words: ['d.bridge.1', 'd.bridge.2'].map((k) => window.__said11(k)) })));
    await calm();
    const mm = await npcAt(NPC11.mastoras);
    beat('the Master Mason at the masons\' night fire', !!mm && (await W(() => window.__said11('d.mastoras.camp1'), null, 60000)), { kind: mm });
    for (const k of [1, 2, 3]) {
      await calm();
      await touchTill('pier11_' + k, () => { const G = window.__G, z = G.zone, pl = G.player, k = [1, 2, 3].find((q) => !G.hero.flags['pier11_' + q]), it = z.act11.piers.find((p) => p.k === k); if (!it) return; for (const m of G.actors) if (m.team === 'foe' && !m.prop && !m.dead && Math.hypot(m.x - pl.x, m.z - pl.z) < 9) window.__C.kill(m, pl); if (!pl.act || pl.act.name !== 'touch') { const f = z.map.nearestFloor(it.x + 0.9, it.z + 0.9, 2); pl.x = f.x; pl.z = f.z; pl.act = null; pl.blows = 0; it.use(); } });
      await gwait(2.5);
    }
    const mem = await ev(() => [1, 2, 3].map((k) => window.__rec11.lines.includes('d.memory11.' + k + '.1')));
    beat('the three foundation stones read, each a memory of the masons of old: quest 78', (await W(() => window.__G.hero.quest === 78, null, 60000)) && mem.every(Boolean), { q: await ev(() => window.__G.hero.quest), mem });
    await calm();
    await ev(() => { const G = window.__G, S = G.zone.L.spots, A = S.arena, P = S.pool || A, dx = A.x - P.x, dz = A.z - P.z, l = Math.hypot(dx, dz) || 1, p = G.zone.map.nearestFloor(A.x + (dx / l) * 8, A.z + (dz / l) * 8, 4); G.player.x = p.x; G.player.z = p.z; });
    await W(() => !!window.__G.zone.boss?.awake, null, 60000);
    await until(() => { const G = window.__G, b = G.zone.boss; if (!b) return null; if (b.floored || b.hp <= b.hpMax * 0.0505) return true; G.player.iframes = 3; if (!b.dead) window.__C.damage(G.player, b, b.hpMax * 0.2, { pure: true }); return null; }, null, 60000, 500);
    beat('the Stoicheio at its floor: the name stone bare (78b)', await W(() => !window.__G.zone.act11.name.used, null, 20000), await qtext());
    for (let i = 0; i < 80 && !(await ev(() => !!window.__G.hero.flags.riverRest)); i++) {
      await ev(() => { const G = window.__G, z = G.zone, b = z.boss, it = z.act11.name, pl = G.player; pl.iframes = 3; if (b && !b.dead) { b.dazed = Math.max(b.dazed || 0, 3); b.move = null; } for (const m of G.actors) if (m.team === 'foe' && !m.boss && !m.prop && !m.dead) window.__C.kill(m, pl); if (!pl.act || pl.act.name !== 'touch') { const p = z.map.nearestFloor(it.x + 0.9, it.z + 0.9, 2); pl.x = p.x; pl.z = p.z; pl.act = null; pl.blows = 0; it.use(); } });
      await pg.waitForTimeout(500);
    }
    beat('the river called by her name: it lies down in its bed (riverRest)', await W(() => !!window.__G.hero.flags.riverRest, null, 20000));
    beat('the end: the river\'s name carved on the keystone, nobody\'s shadow in the bridge, the act closed (quest 79), its panel shown', await W(() => window.__G.hero.quest === 79 && window.__G.hero.act11 >= 0 && window.__G.panel === 'act', null, 150000), await ev(() => ({ q: window.__G.hero.quest, act11: window.__G.hero.act11, panel: window.__G.panel, end: [1, 2, 3, 4].map((i) => window.__rec11.lines.includes('d.end11.' + i)) })));
    await shot('play11-end');
    const txt = await ev(() => document.querySelector('.act-h')?.textContent || '');
    beat('the panel says Act XI', /\bXI\b/.test(txt), txt);
    await ev(() => document.querySelector('[data-a="close"]')?.click());
    beat('the act\'s blessing is offered (three cards)', await W(() => window.__G.panel === 'boon' && document.querySelectorAll('.pcard.boon').length === 3, null, 30000));
    await ev(() => document.querySelector('.pcard.boon')?.click());
    await W(() => !window.__G.panel, null, 20000);
    // after: the bridge whole, the river in its bed, no lane awake (20 s at the Bridge)
    const aft = await ev(async () => { const G = window.__G, z = G.zone, P = z.lvl.act11 || {}, n0 = (window.__rec11.ev.stones11 || []).length; window.__ifr11 = true; await window.__gwait(20); return { arches: (P.arches || []).map((a) => +(+(a.u ?? (a.built ? 1 : 0))).toFixed(2)), deck: P.deck ? P.deck.visible !== false : null, calm: !!z.act11.calm && !!P.pool?.calm, stones: (window.__rec11.ev.stones11 || []).length - n0 }; });
    beat('the Bridge after the act: the arches stand, the river lies in its bed, no lane wakes', aft.arches.length === 3 && aft.arches.every((u) => u >= 0.99) && aft.calm && aft.stones === 0, aft);
    await shot('play11-bridge');
    await ev(() => window.__G.zone.interact.find((i) => i.kind === 'exit' && i.to === 'reeds').use());
    await W(() => window.__G.zone.id === 'reeds', null, 120000); await gwait(2); await calm();
    const rd = await ev(() => { const z = window.__G.zone; return { posts: z.act11.posts.every((p) => p.used), echo: !!z.interact.find((i) => i.kind === 'echo' && i.boss === 'mastoras') }; });
    beat('the Reedbeds after: the posts pulled, the Master Mason\'s echo by the Stone-yard', rd.posts && rd.echo, rd);
    await ev(() => window.__G.zone.interact.find((i) => i.kind === 'exit' && i.to === 'town').use());
    await W(() => window.__G.zone.id === 'town', null, 120000); await gwait(2); await calm();
    await npcAt('^smith$');
    beat('at home Halda, once (home11)', await W(() => window.__said11('d.home11'), null, 60000), await ev(() => ({ home11: !!window.__G.hero.flags.home11 })));
  },
  async echo11() {
    await pg.setViewportSize({ width: 960, height: 540 });
    // after the act, its packs as they are (no nopacks): six of them (the Water-shades' and the Water-weeds' tags first)
    // woken one by one, what rose noted and laid down; the bridge, the river and the posts as the act left them
    const packs = async (zone, lvl) => {
      await open('auto=' + zone + '&lvl=' + lvl + '&flags=' + ALL + '&quest=79&q=0');
      return ev(async () => {
        const G = window.__G, z = G.zone, pl = G.player, C = window.__C, seen = new Set(); window.__immortal = true; window.__ifr11 = true;
        const order = z.packs.slice().sort((p, q) => (/Weed|Shades/.test(q.tag) ? 1 : 0) - (/Weed|Shades/.test(p.tag) ? 1 : 0)).slice(0, 6);
        for (const p of order) {
          const f = z.map.nearestFloor(p.x + 6, p.z, 4); pl.x = f.x; pl.z = f.z; pl.act = null;
          await window.__gwhen(() => p.spawned && G.actors.some((a) => a.team === 'foe' && !a.dead && !a.prop && a.packId === p.id), 6);
          await window.__gwait(0.5);
          for (const a of G.actors) if (a.team === 'foe' && !a.dead && !a.prop && !a.boss && a.packId === p.id) { seen.add(a.kind); C.kill(a, pl); }
        }
        const P = z.lvl.act11 || {}, A = z.act11;
        return { kinds: [...seen], tags: order.map((p) => p.tag), posts: (A.posts || []).every((it) => it.used), arches: (P.arches || []).map((a) => +(+(a.u ?? (a.built ? 1 : 0))).toFixed(2)), calm: P.pool ? !!P.pool.calm && !!A.calm : null };
      });
    };
    const bp = await packs('bridge', 67);
    beat('the Bridge after the act: the arches stand by night, the river lies in its bed', bp.arches.length === 3 && bp.arches.every((u) => u >= 0.99) && bp.calm === true, bp);
    beat('no Water-shade and no Water-weed in its packs', bp.kinds.length > 0 && !bp.kinds.some((k) => k === 'neroiskios' || k === 'nerovourlo'), bp);
    const ln = await ev(async () => { const G = window.__G, ls = G.zone.act11.lanes.map(window.__lane11), l = ls.find((q) => q.pier === 1) || ls[0], n0 = (window.__rec11.ev.stones11 || []).length; await window.__gwhen(() => { const p = window.__laneAt(l, 0.35); G.player.x = p.x; G.player.z = p.z; return false; }, 25); return { told: (window.__rec11.ev.stones11 || []).length - n0 }; });
    beat('no lane of the River\'s Stones wakes', ln.told === 0, ln);
    await shot('echo11-bridge');
    const rp = await packs('reeds', 64);
    beat('the Reedbeds after the act: the posts pulled, no Water-shade in their packs', rp.posts && rp.kinds.length > 0 && !rp.kinds.includes('neroiskios'), rp);
    const one = async (zone, k, bare, item, pos) => {
      await open('auto=' + zone + '&lvl=64&flags=' + ALL + '&quest=79&q=0&nopacks');
      await ev(() => { window.__immortal = window.__tank = true; window.__ifr11 = true; });
      const e = await ev((k) => { const G = window.__G, it = G.zone.interact.find((i) => i.kind === 'echo' && i.boss === k); if (!it) return null; const p = G.zone.map.nearestFloor(it.x + 1, it.z + 1, 2); G.player.x = p.x; G.player.z = p.z; it.use(); return { x: +it.x.toFixed(1), z: +it.z.toFixed(1), prompt: it.prompt }; }, k);
      beat('the echo of ' + k + ' is there to be woken', !!e && e.prompt === 'echo.' + k, e);
      const up = await until((k) => { const a = window.__G.actors.find((m) => m.kind === k && m.echo); return a ? { hp: Math.round(a.hpMax) } : null; }, k, 30000);
      beat('it rises', !!up, up);
      await ev((k) => { const G = window.__G, a = G.actors.find((m) => m.kind === k && m.echo), p = G.zone.map.nearestFloor(a.x + 3, a.z + 3, 3); G.player.x = p.x; G.player.z = p.z; }, k);
      await until((k) => window.__G.actors.find((m) => m.kind === k && m.echo)?.awake ? true : null, k, 30000);
      await toFloor(k, true);
      beat('at its floor the ' + item + ' is bare again', await until((bare) => !window.__G.zone.act11[bare].used ? true : null, bare, 15000));
      for (let i = 0; i < 60 && (await ev((k) => !!window.__G.actors.find((m) => m.kind === k && m.echo && !m.dead), k)); i++) {
        await ev(([k, bare, pos]) => { const G = window.__G, z = G.zone, b = G.actors.find((m) => m.kind === k && m.echo), it = z.act11[bare], pl = G.player; pl.iframes = 3; if (b && !b.dead) { b.dazed = Math.max(b.dazed || 0, 3); b.move = null; } for (const m of G.actors) if (m.team === 'foe' && !m.boss && !m.prop && !m.dead) window.__C.kill(m, pl); if (b && (!pl.act || pl.act.name !== 'touch')) { let p; if (pos === 'boss') { p = z.map.nearestFloor(b.x + 1.2, b.z + 0.4, 2); it.x = b.x; it.z = b.z; } else p = z.map.nearestFloor(it.x + 0.9, it.z + 0.9, 2); pl.x = p.x; pl.z = p.z; pl.act = null; pl.blows = 0; it.use(); } }, [k, bare, pos]);
        await pg.waitForTimeout(500);
      }
      const end = await ev(([k, f]) => ({ gone: !window.__G.actors.find((m) => m.kind === k && m.echo && !m.dead), flags: !!window.__G.hero.flags[f] }), [k, k === 'mastoras' ? 'masonRest' : 'riverRest']);
      beat('laid to rest again; the story untouched', end.gone && end.flags, end);
      await gwait(4);
      return end;
    };
    await one('reeds', 'mastoras', 'reed', 'his own measured reed', 'boss');
    const p1 = await ev(() => { const A = window.__G.zone.act11; return { ring: !!A.ring?.used && !A.ring.ready, bread: !!A.bread?.used && !A.bread.ready, reed: !!A.reed?.used }; });
    beat('the Stone-yard put back after his echo', p1.ring && p1.bread && p1.reed, p1);
    await one('bridge', 'stoicheio', 'name', 'name stone', 'stone');
    const p2 = await ev(() => { const z = window.__G.zone, A = z.act11, P = z.lvl.act11 || {}; return { name: !!A.name?.used, lamps: (A.lamps || []).every((l) => l.used && !l.ready), calm: P.pool ? !!P.pool.calm && !!A.calm : null, arches: (P.arches || []).every((a) => +(a.u ?? (a.built ? 1 : 0)) >= 0.99) }; });
    beat('the beach put back after its echo: the river still in its bed, the bridge still whole', p2.name && p2.lamps && p2.calm === true && p2.arches, p2);
  },
  async wake() {
    // Continue wakes her where she saved, on the Reedbeds and at the Bridge (wake.js WAKE), with what she did there kept
    const one = async (zone, q) => {
      await open(q);
      await ev((zone) => { const G = window.__G, z = G.zone, S = z.L.spots, p = zone === 'reeds' ? { x: S.posts[0].x + 4, z: S.posts[0].z + 1 } : { x: S.piers[0].stone.x + 1.2, z: S.piers[0].stone.z + 1.2 }, f = z.map.nearestFloor(p.x, p.z, 3); window.__immortal = true; window.__ifr11 = true; G.player.x = f.x; G.player.z = f.z; G.player.act = null; }, zone);
      await gwait(1.5);
      const here = await ev(() => { const pl = window.__G.player; window.dispatchEvent(new Event('pagehide')); return { x: +pl.x.toFixed(2), z: +pl.z.toFixed(2) }; });
      await pg.waitForTimeout(800);
      const st = await ev(() => { const d = JSON.parse(localStorage.getItem('skotos.save.v1') || 'null'), h = d?.heroes?.find((x) => x && x.id === d.last); return h ? { visit: h.visit && { id: h.visit.id, x: h.visit.x, z: h.visit.z }, quest: h.quest } : null; });
      beat('on the ' + zone + ', a save writes where she stands', st?.visit?.id === zone && Math.hypot(st.visit.x - here.x, st.visit.z - here.z) < 2, { here, st });
      await go(BASE + '?q=0&sim=4');
      await pg.waitForFunction(() => window.__ready && window.__G?.save, null, { timeout: 240000 });
      await pg.click('#screen'); await pg.waitForSelector('#m-cont', { timeout: 60000 }); await pg.waitForTimeout(600);
      const label = await ev(() => document.getElementById('m-cont').textContent);
      // (a slow headless page can keep the button 'unstable' for Playwright's own click: the button's own click then)
      await pg.click('#m-cont', { timeout: 15000 }).catch(() => ev(() => document.getElementById('m-cont').click()));
      await pg.waitForFunction(() => window.__G?.zone && window.__G.mode === 'play' && window.__G.player && !document.getElementById('fade').classList.contains('on'), null, { timeout: 300000 });
      await pg.waitForTimeout(1500);
      const w = await ev(() => { const G = window.__G; return { zone: G.zone.id, x: +G.player.x.toFixed(2), z: +G.player.z.toFixed(2), F: { post11_1: !!G.hero.flags.post11_1, pier11_1: !!G.hero.flags.pier11_1, asta11: !!G.hero.flags.asta11 } }; });
      const v = st?.visit || here;
      beat('Continue (' + String(label).replace(/\s+/g, ' ').trim().slice(0, 40) + ') wakes her on the ' + zone + ' where she was', w.zone === zone && Math.hypot(w.x - v.x, w.z - v.z) < 3, { here, w });
      return w;
    };
    const w1 = await one('reeds', 'auto=reeds&lvl=50&flags=' + RE + ',post11_1&quest=74&q=0&nopacks');
    beat('the Reedbeds as she left them (the first post pulled, Halda\'s word)', w1.F.post11_1 && w1.F.asta11, w1.F);
    const w2 = await one('bridge', 'auto=bridge&lvl=50&flags=' + BR + ',pier11_1&quest=77&q=0&nopacks');
    beat('the Bridge as she left it (the first pier read)', w2.F.pier11_1, w2.F);
  }
};
try { await T[name](); } catch (e) { beat('ran to its end', false, { error: String(e).slice(0, 400) }); }
const fatal = await ev(() => document.querySelector('#fatal')?.textContent || '').catch(() => '');
beat('no error on the page', !errs.length && !fatal, errs.length || fatal ? { errs: errs.slice(0, 3), fatal } : undefined);
console.log(name + ' ' + JSON.stringify({ pass: beats.every((b) => b.ok), failed: beats.filter((b) => !b.ok).map((b) => b.b) }));
for (const b of beats) console.log((b.ok ? 'OK ' : 'XX ') + b.b + (b.info ? ' ' + JSON.stringify(b.info) : ''));
await browser.close();
process.exit(beats.every((b) => b.ok) ? 0 : 1);
