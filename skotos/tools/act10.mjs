// Act X's browser tests (Playwright, headless): BASE=http://localhost:5321/ node tools/act10.mjs <name> [outdir]
//   floors   the Threshing Floors load: three great floors and their dances, nine wayside stones, the Marble Floor's
//            three bowls, the whirlwinds, the camp's people; a pack wakes; no error; pictures
//   gully    the Drakos's Water loads: three dams shut and their pools standing, the bed dry, the plane trees' shade,
//            old Thymios, the hollow's stones; pictures
//   road     the Harvest Road is in Whitecliff from the hook on (absent before), takes her to the Floors and back; the
//            gully's mouth is shut until the Lady has given her word, then takes her up and back down
//   mute     the Voice: a whirlwind's touch takes it (a skill is refused, the blow is small, she is spun out); it comes
//            back; a dodge passes through untouched
//   dance    a great floor's dance: no blow from outside; on the floor she has no voice; blows cannot take the Leader
//            under a twentieth; the dance stumbles and, left alone, begins again; the kerchief taken, it is over: the
//            dancers gone, the third's whirlwinds gone, the flag
//   bowls    Milk and Honey: the nine bowls left; bowls10
//   shade    the Drakos's eye: a boulder at a hero in the sun (a share of her life); none while she stands in shade
//   dams     the three dams opened by hand: the gate, the pool, the water down the bed; the pool's Wind-maids gone
//   kyra     the Lady of the Dance: held back until the three dances are stopped; the bowls at 66% and 33%; at her
//            floor the kerchief is bare; taken, she rests (kyraRest) and the gully's mouth opens
//   drakos   the Drakos: held back until the three dams are open; the cheese at 66%, the lark at 33%; at his floor the
//            Great Dam; opened by hand he rests (drakosRest), the spring runs
//   play10   the whole act with its story on, from the hook to the act's panel
//   echo10   after the act: the two echoes rise, fight, rest
//   wake     Continue wakes her in the Floors and in the gully where she saved, with what she did kept
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const [, , name = 'floors', out = (process.env.TMP || process.env.TEMP || '/tmp') + '/act10'] = process.argv, BASE = process.env.BASE || 'http://localhost:5321/';
require('node:fs').mkdirSync(out, { recursive: true });
// (GL=d3d11: draw on the graphics card, many times faster on a laptop than the software renderer, the default)
const GLA = process.env.GL === 'd3d11' ? ['--use-gl=angle', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ args: [...GLA, '--autoplay-policy=no-user-gesture-required'] });
const pg = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
const SIM = process.env.SIM ?? '6';
// (the dev server now and then drops a kept-alive connection as the page asks again: the same address once more)
const go = async (url) => { for (let i = 0; ; i++) { try { return await pg.goto(url, { waitUntil: 'load', timeout: 180000 }); } catch (e) { if (i >= 3 || !/net::ERR_/.test(String(e))) throw e; await pg.waitForTimeout(1500); } } };
const open = async (q) => { if (SIM !== '0' && !/[?&]sim=/.test(q)) q += '&sim=' + SIM; await go(BASE + '?' + q); await pg.waitForFunction(() => window.__ready, null, { timeout: 180000 }); const want = (/auto=(\w+)/.exec(q) || [])[1]; await pg.waitForFunction((w) => window.__G?.zone && window.__G.player && (!w || window.__G.zone.id === w), want, { timeout: 180000 }); await pg.waitForTimeout(1200); await pg.evaluate(async () => { const H = await import('/src/ui/hud.js'); clearInterval(window.__dlg); window.__dlg = setInterval(() => { try { if (H.dialogOpen()) H.advanceDialog(); } catch (e) {} }, 250); clearInterval(window.__imm); window.__imm = setInterval(() => { const pl = window.__G?.player; if (window.__immortal && pl && !pl.dead) { if (window.__tank && pl.hpMax < 1e6) pl.hpMax = 1e6; if (pl.hp < pl.hpMax * 0.5) pl.hp = pl.hpMax; } }, 50); }); };
// (__tank, the boss tests: a test hero's own gear is thin, and on this laptop's three frames a second two of a boss's
// blows can land in one frame, each half her life or more, before the refill above: there she is given a million)
const ev = (f, a) => pg.evaluate(f, a);
const beats = [], beat = (b, ok, info) => beats.push({ b, ok: !!ok, ...(info ? { info } : {}) });
const until = async (f, a, ms = 60000, step = 250) => { const t0 = Date.now(); for (;;) { const r = await ev(f, a).catch(() => null); if (r) return r; if (Date.now() - t0 > ms) return null; await pg.waitForTimeout(step); } };
const travel = async (to) => { await until((to) => window.__G.zone?.id === to, to, 120000); await pg.waitForTimeout(1500); };
const shot = (n) => pg.screenshot({ path: out + '/' + n + '.png' });
// a hero who has done Acts VII-IX, and the act's own flags as far as each test needs
const F9 = 'act7,act8,act9,aithonRest,ember1,ember2,ember3,bank1,bank2,bank3,ragnaRest,flameWoken,call8,home8,call9,wind9,fire9_1,fire9_2,fire9_3,break9_1,break9_2,break9_3,mandraRest,crack1,crack2,crack3,chiefRest,dark9,home9';
const FL = F9 + ',call10,milk10', GU = FL + ',dance1,dance2,dance3,kyraRest,tricks10';
const T = {
  async floors() {
    await open('auto=floors&lvl=58&flags=' + FL + '&quest=66&q=1');
    const z0 = await ev(() => { const z = window.__G.zone, S = z.L.spots, A = z.act10; return { id: z.id, floors: S.floors.length, dances: A.dances.length, stones: A.stones.length, open: A.stones.filter((s) => !s.used).length, bowls: A.bowls.length, whirls: A.whirls.length, props: !!z.lvl.act10?.floors?.length && !!z.lvl.act10?.marble, healer: !!A.healer, reapers: z.actors.filter((a) => a.npc === 'reaper').length, ex: z.interact.filter((i) => i.kind === 'exit').map((i) => i.to), boss: z.bossSpot?.kind, day: !!window.__light7?.lightKind && window.__light7.lightKind() }; });
    beat('the Threshing Floors: three great floors, nine wayside stones open to the hand, three bowls on the Marble Floor', z0.id === 'floors' && z0.floors === 3 && z0.dances === 3 && z0.stones === 9 && z0.open === 9 && z0.bowls === 3 && z0.props, z0);
    beat('six roaming whirlwinds and nine small ones; Elianthe and three reapers at the camp; the ways (town, the gully)', z0.whirls === 15 && z0.healer && z0.reapers === 3 && z0.ex.includes('town') && z0.ex.includes('gully') && z0.boss === 'kyra', z0);
    await shot('floors-camp');
    await ev(() => { window.__immortal = true; const G = window.__G, f = G.zone.L.spots.floors[0]; G.player.x = f.x + f.r + 2.5; G.player.z = f.z + 1; });
    const d = await until(() => { const D = window.__G.zone.act10.dances[0]; return D.made && D.leader ? { dancers: D.dancers.length, leader: D.leader.kind, hp: Math.round(D.leader.hpMax) } : null; }, null, 20000);
    beat('a dance is on the first floor: six dancers and their Leader', d && d.dancers === 6 && d.leader === 'leader10', d);
    await pg.waitForTimeout(2500); await shot('floors-dance');
    await ev(() => { const G = window.__G, w = G.zone.L.wheat[0]; if (w) { G.player.x = w.x0 - 2.5; G.player.z = (w.z0 + w.z1) / 2; } });
    await pg.waitForTimeout(2500); await shot('floors-wheat');
    await ev(() => { const G = window.__G, A = G.zone.L.spots.arena; G.player.x = A.x; G.player.z = A.z - A.r - 4; });
    await pg.waitForTimeout(2500); await shot('floors-marble');
    const p = await ev(() => { const G = window.__G, pk = G.zone.packs.find((q) => q.tag === 'floors') || G.zone.packs[0]; G.player.x = pk.x + 6; G.player.z = pk.z; return pk.tag; });
    const kinds = await until(() => { const G = window.__G, k = G.actors.filter((a) => a.team === 'foe' && !a.prop && !a.dead && a.kind !== 'leader10').map((a) => a.kind); return k.length ? k : null; }, null, 20000);
    await pg.waitForTimeout(1500); await shot('floors-pack');
    beat('a pack of the Floors wakes: the harvest\'s vermin', !!kinds && kinds.some((k) => ['sfalangi', 'akrida', 'astritis', 'kourouna', 'anemiki'].includes(k)), { tag: p, kinds });
    const p2 = await ev(() => { const G = window.__G, pk = G.zone.packs.find((q) => q.tag === 'floorsMaids'); if (!pk) return null; G.player.x = pk.x + 7; G.player.z = pk.z; return pk.tag; });
    if (p2) { const k2 = await until(() => { const G = window.__G, k = G.actors.filter((a) => a.kind === 'anemiki' && !a.dead); return k.length ? k.length : null; }, null, 20000); await pg.waitForTimeout(2500); await shot('floors-maids'); beat('Wind-maids among them', !!k2, { n: k2 }); }
  },
  async gully() {
    await open('auto=gully&lvl=61&flags=' + GU + '&quest=69&q=1');
    const z0 = await ev(() => { const z = window.__G.zone, S = z.L.spots, A = z.act10, P = z.lvl.act10; return { id: z.id, dams: A.dams.length, shut: A.dams.every((d) => !d.used), pools: P.pools.length, standing: P.pools.every((p) => !p.isOpen), dry: P.runs.every((r) => !r.mesh.visible), planes: S.planes.length, shade: window.__light7.shadeAt(S.planes[1].x + 1.5, S.planes[1].z + 1.5), sun: !window.__light7.shadeAt(S.dams[0].stone.x, S.dams[0].stone.z), keeper: !!A.keeper, boasts: A.boasts.length, great: !!A.great, ex: z.interact.filter((i) => i.kind === 'exit').map((i) => i.to), boss: z.bossSpot?.kind }; });
    beat('the Drakos\'s Water: three dams shut, their pools standing, the bed dry', z0.id === 'gully' && z0.dams === 3 && z0.shut && z0.pools === 3 && z0.standing && z0.dry, z0);
    beat('plane trees and their shade (a sluice stone stands in the sun); old Thymios; the hollow\'s stones; the way back', z0.planes >= 8 && z0.shade && z0.sun && z0.keeper && z0.boasts === 2 && z0.great && z0.ex.includes('floors') && z0.boss === 'drakos', z0);
    await shot('gully-camp');
    await ev(() => { window.__immortal = true; const G = window.__G, d = G.zone.L.spots.dams[0]; G.zone.act10.eye.t = 99; G.player.x = d.stone.x; G.player.z = d.stone.z - 2; });
    await pg.waitForTimeout(2500); await shot('gully-dam');
    await ev(() => { const G = window.__G, p = G.zone.L.spots.planes[2]; G.zone.act10.eye.t = 99; G.player.x = p.x + 1.5; G.player.z = p.z + 3; });
    await pg.waitForTimeout(2500); await shot('gully-plane');
    await ev(() => { const G = window.__G, A = G.zone.L.spots.arena; G.player.x = A.x - 2; G.player.z = A.z - 9; });
    await pg.waitForTimeout(2500); await shot('gully-hollow');
  },
  async road() {
    await open('auto=town&lvl=58&flags=' + F9 + '&quest=63&q=1');
    beat('no Harvest Road before the hook', !(await ev(() => window.__G.zone.interact.some((i) => i.to === 'floors'))));
    await open('auto=town&lvl=58&flags=' + FL + '&quest=65&q=1');
    const has = await ev(() => !!window.__G.zone.interact.find((i) => i.to === 'floors'));
    beat('the Harvest Road is there from the hook', has);
    await ev(() => { const G = window.__G, it = G.zone.interact.find((i) => i.to === 'floors'); G.player.x = it.x; G.player.z = it.z - 1.5; });
    await pg.waitForTimeout(2000); await shot('road-town');
    await ev(() => window.__G.zone.interact.find((i) => i.to === 'floors').use());
    await travel('floors');
    beat('it takes her to the Threshing Floors', (await ev(() => window.__G.zone.id)) === 'floors');
    const shut = await ev(() => { const G = window.__G, it = G.zone.interact.find((i) => i.to === 'gully'); it.use(); return G.zone.id; });
    await pg.waitForTimeout(2500);
    beat('the gully\'s mouth is shut while the Lady has not given her word', shut === 'floors' && (await ev(() => window.__G.zone.id)) === 'floors');
    await ev(() => { window.__G.hero.flags.kyraRest = true; window.__G.zone.interact.find((i) => i.to === 'gully').use(); });
    await travel('gully');
    beat('then it takes her up to the Drakos\'s Water', (await ev(() => window.__G.zone.id)) === 'gully');
    await ev(() => window.__G.zone.interact.find((i) => i.to === 'floors').use());
    await travel('floors');
    const back = await ev(() => { const G = window.__G, m = G.zone.L.spots.gullyMouth; return { id: G.zone.id, d: +Math.hypot(G.player.x - m.x, G.player.z - m.z).toFixed(1) }; });
    beat('and back down, to the gully\'s mouth', back.id === 'floors' && back.d < 8, back);
    await ev(() => window.__G.zone.interact.find((i) => i.to === 'town').use());
    await travel('town');
    const home = await ev(() => { const G = window.__G, it = G.zone.interact.find((i) => i.to === 'floors'); return { id: G.zone.id, d: it ? +Math.hypot(G.player.x - it.x, G.player.z - it.z).toFixed(1) : -1 }; });
    beat('and home to Whitecliff by the Harvest Road', home.id === 'town' && home.d >= 0 && home.d < 8, home);
  },
  async mute() {
    await open('auto=floors&lvl=58&flags=' + FL + '&quest=66&q=0&nopacks');
    const S = await ev(async () => { const K = await import('/src/game/skills.js'); window.__K = K; return { can: K.canUse(1) }; });
    beat('her skills answer her before a whirlwind touches her', S.can !== 'mute', S);
    await ev(() => { window.__immortal = false; const G = window.__G, w = G.zone.act10.whirls.find((q) => !q.stone); G.player.hp = G.player.hpMax; window.__hp0 = G.player.hp; window.__w = w; G.player.x = w.x; G.player.z = w.z; });
    const m = await until(() => { const G = window.__G, pl = G.player; return pl.buffs.mute > 0 ? { mute: +pl.buffs.mute.toFixed(1), lost: +((window.__hp0 - pl.hp) / pl.hpMax * 100).toFixed(1), can: window.__K.canUse(1), d: +Math.hypot(pl.x - window.__w.x, pl.z - window.__w.z).toFixed(1) } : null; }, null, 10000, 60);
    beat('a whirlwind\'s touch takes the Voice: a skill is refused', m && m.mute > 2 && m.can === 'mute', m);
    beat('the blow is small (about 6% of her life)', m && m.lost >= 3 && m.lost <= 8, m);
    const used = await ev(() => window.__K.useSkill(1, null));
    beat('a skill pressed while it is gone does nothing', used === false);
    const back = await until(() => { const pl = window.__G.player; return !(pl.buffs.mute > 0) ? { can: window.__K.canUse(1) } : null; }, null, 20000);
    beat('it comes back by itself', back && back.can !== 'mute', back);
    await ev(() => { const G = window.__G, w = G.zone.act10.whirls.find((q) => !q.stone && q !== window.__w) || window.__w; w.cd = 0; G.player.iframes = 3; G.player.hp = G.player.hpMax; G.player.x = w.x; G.player.z = w.z; });
    await pg.waitForTimeout(1200);
    const dodge = await ev(() => ({ mute: window.__G.player.buffs.mute || 0, hp: window.__G.player.hp === window.__G.player.hpMax }));
    beat('a dodge\'s moment passes through one untouched', !(dodge.mute > 0), dodge);
  },
  async dance() {
    await open('auto=floors&lvl=58&flags=' + FL + '&quest=66&q=0&nopacks');
    await ev(async () => { window.__C = await import('/src/game/combat.js'); window.__immortal = true; const G = window.__G, f = G.zone.L.spots.floors[0]; G.player.x = f.x + f.r + 4; G.player.z = f.z; });
    const d = await until(() => { const D = window.__G.zone.act10.dances[0]; return D.made && D.leader ? { hp: Math.round(D.leader.hpMax), n: D.dancers.length } : null; }, null, 20000);
    beat('the dance is made as she comes near', !!d, d);
    const o1 = await ev(() => { const G = window.__G, D = G.zone.act10.dances[0], L = D.leader; return { dealt: window.__C.damage(G.player, L, L.hpMax * 0.2, {}), hp: +(L.hp / L.hpMax).toFixed(2), mute: G.player.buffs.mute || 0 }; });
    beat('no blow from off the floor reaches the Leader, and off the floor she keeps her voice', o1.dealt === 0 && o1.hp === 1 && !(o1.mute > 0), o1);
    await ev(() => { const G = window.__G, f = G.zone.L.spots.floors[0]; G.player.x = f.x + 1.5; G.player.z = f.z + 1.5; });
    const o2 = await until(() => { const G = window.__G; return G.player.buffs.mute > 0 ? { mute: +G.player.buffs.mute.toFixed(2) } : null; }, null, 8000, 60);
    beat('on the floor she has no voice', !!o2, o2);
    const o3 = await ev(() => { const G = window.__G, L = G.zone.act10.dances[0].leader; const a = window.__C.damage(G.player, L, L.hpMax * 0.2, {}); for (let i = 0; i < 12; i++) window.__C.damage(G.player, L, L.hpMax * 0.2, {}); return { first: a > 0, hp: +(L.hp / L.hpMax).toFixed(3), dead: L.dead }; });
    beat('her blows land there; they cannot take the Leader under a twentieth', o3.first && !o3.dead && o3.hp >= 0.049 && o3.hp <= 0.051, o3);
    const st = await until(() => { const D = window.__G.zone.act10.dances[0]; return D.stumble > 0 ? { stumble: +D.stumble.toFixed(1), bare: !D.it.used } : null; }, null, 8000, 60);
    beat('the dance stumbles and the kerchief is bare', st && st.bare, st);
    await shot('dance-stumble');
    const again = await until(() => { const D = window.__G.zone.act10.dances[0]; return D.stumble <= 0 ? { hp: +(D.leader.hp / D.leader.hpMax).toFixed(2), bare: !D.it.used } : null; }, null, 40000);
    beat('left alone it begins again, the Leader back at two fifths', again && again.hp >= 0.38 && again.hp <= 0.45 && !again.bare, again);
    // a gust finds her standing on the floor
    await ev(() => { window.__immortal = false; const G = window.__G; G.player.hp = G.player.hpMax; });
    const gust = await until(() => { const G = window.__G, pl = G.player; if (pl.hp < pl.hpMax * 0.6) pl.hp = pl.hpMax * 0.99; return pl.hp < pl.hpMax * 0.985 ? { lost: +((1 - pl.hp / pl.hpMax) * 100).toFixed(1) } : null; }, null, 90000, 100);
    beat('a gust from the pole finds her on the floor', !!gust, gust);
    await ev(() => { window.__immortal = true; const G = window.__G, L = G.zone.act10.dances[0].leader; for (let i = 0; i < 12; i++) window.__C.damage(G.player, L, L.hpMax * 0.2, {}); });
    await until(() => window.__G.zone.act10.dances[0].stumble > 0, null, 8000, 60);
    const w0 = await ev(() => window.__G.zone.act10.whirls.filter((w) => w.third === 1).length);
    await ev(() => { const G = window.__G, D = G.zone.act10.dances[0]; G.player.x = D.it.x + 0.9; G.player.z = D.it.z + 0.3; G.player.act = null; G.player.blows = 0; D.it.use(); });
    const done = await until(() => { const G = window.__G, D = G.zone.act10.dances[0]; return G.hero.flags.dance1 ? { dancers: D.dancers.length, leader: !!D.leader, n: [1, 2, 3].filter((k) => G.hero.flags['dance' + k]).length } : null; }, null, 12000);
    beat('the kerchief taken: the dance is over, the dancers and the Leader gone as wind', done && done.dancers === 0 && !done.leader && done.n === 1, done);
    await pg.waitForTimeout(3000); await shot('dance-done');
    const w1 = await until(() => window.__G.zone.act10.whirls.filter((w) => w.third === 1).length === 0 ? { left: window.__G.zone.act10.whirls.length } : null, null, 15000);
    beat('that third\'s two whirlwinds die down', w0 === 2 && !!w1, { before: w0, ...w1 });
  },
  async bowls() {
    await open('auto=floors&lvl=58&flags=' + FL + '&quest=66&q=0&nopacks');
    await ev(() => { window.__immortal = true; });
    let n = 0;
    for (let k = 1; k <= 9; k++) {
      await ev((k) => { const G = window.__G, it = G.zone.act10.stones.find((s) => s.k === k); G.player.x = it.x + 1.1; G.player.z = it.z + 0.2; G.player.act = null; G.player.blows = 0; G.player.iframes = 0.5; it.use(); }, k);
      const ok = await until((k) => window.__G.hero.flags['bowl10_' + k] ? true : null, k, 12000);
      if (ok) n++;
      if (k === 1) { await pg.waitForTimeout(1500); await shot('bowls-stone'); }
    }
    const end = await ev(() => { const G = window.__G, A = G.zone.act10; return { all: !!G.hero.flags.bowls10, small: A.whirls.filter((w) => w.stone && !w.fade).length, used: A.stones.every((s) => s.used) }; });
    beat('a bowl of milk and honey left on each of the nine wayside stones', n === 9, { n });
    beat('all nine: bowls10; their whirlwinds have gone their way', end.all && end.small === 0 && end.used, end);
  },
  async shade() {
    await open('auto=gully&lvl=61&flags=' + GU + '&quest=69&q=0&nopacks');
    await ev(() => { window.__immortal = false; const G = window.__G, d = G.zone.L.spots.dams[0]; G.player.hp = G.player.hpMax; G.player.x = d.stone.x; G.player.z = d.stone.z - 2.4; });
    const th = await until(() => { const A = window.__G.zone.act10; return A.rocks.length ? { rocks: A.rocks.length, at: [+A.rocks[0].x.toFixed(1), +A.rocks[0].z.toFixed(1)] } : null; }, null, 30000, 60);
    beat('a hero in the sun is thrown at', !!th, th);
    await shot('shade-throw');
    const hit = await until(() => { const pl = window.__G.player; return pl.hp < pl.hpMax * 0.99 ? { lost: +((1 - pl.hp / pl.hpMax) * 100).toFixed(1) } : null; }, null, 12000, 60);
    beat('the boulder lands where she stood: about 15% of her life', hit && hit.lost >= 10 && hit.lost <= 17, hit);
    await ev(() => { const G = window.__G, S = G.zone.L.spots, d = S.dams[0]; let best = null, bd = 1e9; for (const p of S.planes) { const u = Math.hypot(p.x - d.stone.x, p.z - d.stone.z); if (u < bd) { bd = u; best = p; } } G.player.hp = G.player.hpMax; G.player.x = best.x + 1.6; G.player.z = best.z + 1.6; window.__n0 = G.zone.act10.eye.n || 0; });
    await pg.waitForTimeout(600);
    const inShade = await ev(() => window.__light7.shadeAt(window.__G.player.x, window.__G.player.z));
    await until(() => window.__G.zone.act10.clock > (window.__t0 ??= window.__G.zone.act10.clock) + 20 ? true : null, null, 60000);
    const sh = await ev(() => { const G = window.__G, A = G.zone.act10; return { thrown: (A.eye.n || 0) - window.__n0, hp: +(G.player.hp / G.player.hpMax).toFixed(2), rocks: A.rocks.length }; });
    beat('under a plane tree nothing is thrown (20 s)', inShade && sh.thrown === 0 && sh.hp === 1, { inShade, ...sh });
  },
  async dams() {
    await open('auto=gully&lvl=61&flags=' + GU + '&quest=69&q=1');
    await ev(() => { window.__immortal = true; });
    // by the first pool: its Wind-maids wake
    await ev(() => { const G = window.__G, pk = G.zone.packs.find((p) => p.pool === 1); G.zone.act10.eye.t = 999; G.player.x = pk.x + 7; G.player.z = pk.z + 1; });
    const maids = await until(() => { const n = window.__G.actors.filter((a) => a.kind === 'anemiki' && !a.dead).length; return n ? n : null; }, null, 20000);
    beat('two Wind-maids by the first pool', maids >= 1, { maids });
    await pg.waitForTimeout(1500); await shot('dams-maids');
    const res = [];
    for (let k = 1; k <= 3; k++) {
      await ev((k) => { const G = window.__G, A = G.zone.act10, it = A.dams.find((d) => d.k === k); A.eye.t = 999; for (const m of G.actors) if (m.team === 'foe' && !m.boss && !m.prop && !m.dead && m.kind !== 'anemiki') { m.hp = 0; m.dead = true; m.removed = true; if (m.avatar) m.avatar.group.visible = false; } G.player.x = it.x + 0.9; G.player.z = it.z - 0.9; G.player.act = null; G.player.blows = 0; G.player.iframes = 3; it.use(); }, k);
      let ok = null;
      for (let i = 0; i < 8 && !ok; i++) { ok = await until((k) => window.__G.hero.flags['dam' + k] ? true : null, k, 12000); if (!ok) await ev((k) => { const G = window.__G, it = G.zone.act10.dams.find((d) => d.k === k), pl = G.player; pl.iframes = 3; if (!pl.act || pl.act.name !== 'touch') { pl.x = it.x + 0.9; pl.z = it.z - 0.9; pl.act = null; pl.blows = 0; it.use(); } }, k); }
      if (k === 1) { await pg.waitForTimeout(700); await shot('dams-opening'); }
      await pg.waitForTimeout(1200);
      const st = await until((k) => { const G = window.__G, P = G.zone.lvl.act10, run = P.runs.find((r) => r.k === k - 1), pool = P.pools.find((p) => p.k === k), dam = P.dams.find((d) => d.k === k); return run && pool && dam && run.mesh.visible && run.flow > 0.95 && pool.isOpen && dam.u > 0.95 ? { flow: +run.flow.toFixed(2), gate: +dam.u.toFixed(2) } : null; }, k, 40000);
      res.push({ k, ok: !!ok, st });
      if (k === 1) { const gone = await ev(() => { const G = window.__G, pk = G.zone.packs.find((p) => p.pool === 1); return G.actors.filter((a) => a.kind === 'anemiki' && !a.dead && !a.removed && a.packId === pk.id).length; }); beat('the first pool\'s Wind-maids go with the water', gone === 0, { left: gone }); await pg.waitForTimeout(2000); await shot('dams-open'); }
    }
    beat('the three dams opened by hand: each pool clear and a hand lower, the water down its run of the bed', res.every((r) => r.ok && r.st), res);
    const end = await ev(() => { const G = window.__G, z = G.zone; return { n: [1, 2, 3].filter((k) => G.hero.flags['dam' + k]).length, used: z.act10.dams.every((d) => d.used), cp: !!z.checkpoint, last: !z.lvl.act10.runs.find((r) => r.k === 3).mesh.visible }; });
    beat('all three flags; the last run stays dry until the Great Dam', end.n === 3 && end.used && end.cp && end.last, end);
  },
  async kyra() {
    await pg.setViewportSize({ width: 960, height: 540 });
    await open('auto=floors&lvl=58&flags=' + FL + ',dance1,dance2&quest=66&q=0&nopacks');
    await ev(() => { window.__immortal = true; const G = window.__G, A = G.zone.L.spots.arena; G.player.x = A.x; G.player.z = A.z - 8; });
    await pg.waitForTimeout(5000);
    beat('the Lady is held back while a dance still turns', !(await ev(() => window.__G.actors.some((m) => m.kind === 'kyra'))));
    await open('auto=floors&lvl=58&flags=' + FL + ',dance1,dance2,dance3&quest=67&q=0&nopacks');
    await ev(async () => { window.__C = await import('/src/game/combat.js'); window.__immortal = window.__tank = true; const G = window.__G, A = G.zone.L.spots.arena; G.player.x = A.x; G.player.z = A.z - 8; });
    const b = await until(() => { const a = window.__G.actors.find((m) => m.kind === 'kyra'); return a && a.awake ? { hp: Math.round(a.hpMax) } : null; }, null, 40000);
    beat('she wakes on the Marble Floor once the three dances are stopped', !!b, b);
    await pg.waitForTimeout(2500); await shot('kyra-fight');
    const give = async (k) => {
      await ev((k) => { const G = window.__G, z = G.zone, a = G.actors.find((m) => m.kind === 'kyra'), it = z.act10.bowls.find((r) => r.k === k), A = z.L.spots.arena; a.dazed = 4; a.move = null; const p = z.map.nearestFloor(it.x + (A.x - it.x) * 0.1, it.z + (A.z - it.z) * 0.1, 2); G.player.x = p.x; G.player.z = p.z; G.player.act = null; G.player.blows = 0; G.player.iframes = 3; it.use(); }, k);
      return until((k) => { const it = window.__G.zone.act10.bowls.find((r) => r.k === k); return it.used && !it.ready ? true : null; }, k, 10000);
    };
    await ev(() => { const a = window.__G.actors.find((m) => m.kind === 'kyra'); a.hp = a.hpMax * 0.6; });
    const r1 = await until(() => window.__G.zone.act10.bowls.find((r) => r.k === 1).ready ? true : null, null, 10000);
    beat('at 66% the first bowl of milk and honey is ready', !!r1);
    const g1 = await give(1);
    const st = await ev(() => { const a = window.__G.actors.find((m) => m.kind === 'kyra'); return { dazed: +(a.dazed || 0).toFixed(1), log: window.__act7?.AI_LOG?.['kyra:bowl'] }; });
    beat('given: she stops to it, open to blows', g1 && st.dazed > 1 && st.log >= 1, st);
    await ev(() => { const a = window.__G.actors.find((m) => m.kind === 'kyra'); a.dazed = 0; a.hp = a.hpMax * 0.3; });
    const r2 = await until(() => window.__G.zone.act10.bowls.find((r) => r.k === 2).ready ? true : null, null, 10000);
    beat('at 33% the second', !!r2);
    await ev(() => { const a = window.__G.actors.find((m) => m.kind === 'kyra'); a.dazed = 0; });
    const mv = await until(() => { const L = window.__act7?.AI_LOG || {}; return (L['kyra:whirl'] || 0) >= 1 && ((L['kyra:snap'] || 0) + (L['kyra:song'] || 0)) >= 1 && (L['kyra:round'] || 0) >= 1 ? { whirl: L['kyra:whirl'], song: L['kyra:song'], snap: L['kyra:snap'], round: L['kyra:round'], maids: L['kyra:maids'] } : null; }, null, 150000, 500);
    beat('her moves: the Whirl, the Song or the Snap, the Round', !!mv, mv || await ev(() => Object.fromEntries(Object.entries(window.__act7?.AI_LOG || {}).filter(([k]) => k.startsWith('kyra')))));
    await shot('kyra-moves');
    const mu = await ev(() => +(window.__G.player.buffs.mute || 0).toFixed(1));
    await ev(() => { const G = window.__G, a = G.actors.find((m) => m.kind === 'kyra'); for (let i = 0; i < 40 && a.hp > a.hpMax * 0.051; i++) window.__C.damage(G.player, a, a.hpMax * 0.05, {}); });
    const fl = await until(() => { const a = window.__G.actors.find((m) => m.kind === 'kyra'); return a.floored ? { hp: +(a.hp / a.hpMax).toFixed(3), bare: !window.__G.zone.act10.kerchief.used } : null; }, null, 10000);
    beat('blows cannot take her under a twentieth: there her kerchief is bare', fl && fl.hp >= 0.049 && fl.bare, { ...fl, muteSeen: mu });
    for (let i = 0; i < 60 && !(await ev(() => !!window.__G.hero.flags.kyraRest)); i++) {
      await ev(() => { const G = window.__G, z = G.zone, a = G.actors.find((m) => m.kind === 'kyra'), it = z.act10.kerchief, pl = G.player; pl.iframes = 3; if (a && !a.dead) { a.dazed = Math.max(a.dazed || 0, 3); a.move = null; } for (const m of G.actors) if (m.kind === 'anemiki' && !m.dead) window.__C.kill(m, pl); if (a && (!pl.act || pl.act.name !== 'touch')) { pl.x = a.x + 1.2; pl.z = a.z + 0.4; pl.act = null; pl.blows = 0; it.x = a.x; it.z = a.z; it.use(); } });
      await pg.waitForTimeout(500);
    }
    const rest = await ev(() => window.__G.hero.flags.kyraRest ? { q: window.__G.hero.quest } : null);
    beat('taken by hand: she rests (kyraRest)', !!rest, rest);
    await pg.waitForTimeout(5000); await shot('kyra-rest');
    const after = await ev(() => { const G = window.__G, z = G.zone; return { whirls: z.act10.whirls.filter((w) => !w.fade).length, open: !!z.interact.find((i) => i.to === 'gully') && !!G.hero.flags.kyraRest, body: !!z.boss && !z.boss.removed, leg: !!G.hero.flags.legFrom_kyra }; });
    beat('the whirlwinds die down, the gully\'s mouth is open, she stands there still; her legendary fell', after.whirls === 0 && after.open && after.body && after.leg, after);
  },
  async drakos() {
    await pg.setViewportSize({ width: 960, height: 540 });
    await open('auto=gully&lvl=61&flags=' + GU + ',dam1,dam2&quest=69&q=0&nopacks');
    await ev(() => { window.__immortal = true; const G = window.__G, A = G.zone.L.spots.arena; G.player.x = A.x - 2; G.player.z = A.z + 2; });
    await pg.waitForTimeout(5000);
    beat('the Drakos is held back while a dam still holds', !(await ev(() => window.__G.actors.some((m) => m.kind === 'drakos'))));
    await open('auto=gully&lvl=61&flags=' + GU + ',dam1,dam2,dam3&quest=70&q=0&nopacks');
    await ev(async () => { window.__C = await import('/src/game/combat.js'); window.__immortal = window.__tank = true; const G = window.__G, A = G.zone.L.spots.arena; G.player.x = A.x - 2; G.player.z = A.z + 2; });
    const b = await until(() => { const a = window.__G.actors.find((m) => m.kind === 'drakos'); return a && a.awake ? { hp: Math.round(a.hpMax) } : null; }, null, 40000);
    beat('he wakes before the Great Dam once the three dams are open', !!b, b);
    await pg.waitForTimeout(2500); await shot('drakos-fight');
    const answer = async (k) => {
      await ev((k) => { const G = window.__G, z = G.zone, a = G.actors.find((m) => m.kind === 'drakos'), it = z.act10.boasts.find((r) => r.k === k), A = z.L.spots.arena; a.dazed = 4; a.move = null; const p = z.map.nearestFloor(it.x + (A.x - it.x) * 0.12, it.z + (A.z - it.z) * 0.12, 2); G.player.x = p.x; G.player.z = p.z; G.player.act = null; G.player.blows = 0; G.player.iframes = 3; it.use(); }, k);
      return until((k) => { const it = window.__G.zone.act10.boasts.find((r) => r.k === k); return it.used && !it.ready ? true : null; }, k, 10000);
    };
    await ev(() => { const a = window.__G.actors.find((m) => m.kind === 'drakos'); a.hp = a.hpMax * 0.6; });
    const r1 = await until(() => window.__G.zone.act10.boasts.find((r) => r.k === 1).ready ? true : null, null, 10000);
    beat('at 66% his first boast: the cheese is ready', !!r1);
    const g1 = await answer(1);
    const st = await ev(() => { const a = window.__G.actors.find((m) => m.kind === 'drakos'); return { dazed: +(a.dazed || 0).toFixed(1), log: window.__act7?.AI_LOG?.['drakos:gape'] }; });
    beat('answered: he gapes, open to blows', g1 && st.dazed > 1 && st.log >= 1, st);
    await ev(() => { const a = window.__G.actors.find((m) => m.kind === 'drakos'); a.dazed = 0; a.hp = a.hpMax * 0.3; });
    const r2 = await until(() => window.__G.zone.act10.boasts.find((r) => r.k === 2).ready ? true : null, null, 10000);
    beat('at 33% his second: the lark is ready', !!r2);
    await answer(2);
    await ev(() => { const a = window.__G.actors.find((m) => m.kind === 'drakos'); a.dazed = 0; });
    const mv = await until(() => { const L = window.__act7?.AI_LOG || {}; return (L['drakos:boulder'] || 0) >= 1 && ((L['drakos:club'] || 0) + (L['drakos:stomp'] || 0)) >= 1 ? { boulder: L['drakos:boulder'], stomp: L['drakos:stomp'], club: L['drakos:club'], roar: L['drakos:roar'], hounds: L['drakos:hounds'] } : null; }, null, 150000, 500);
    beat('his moves: the Boulder, the Club or the Stomp', !!mv, mv || await ev(() => Object.fromEntries(Object.entries(window.__act7?.AI_LOG || {}).filter(([k]) => k.startsWith('drakos')))));
    await shot('drakos-moves');
    await ev(() => { const G = window.__G, a = G.actors.find((m) => m.kind === 'drakos'); for (let i = 0; i < 40 && a.hp > a.hpMax * 0.051; i++) window.__C.damage(G.player, a, a.hpMax * 0.05, {}); });
    const fl = await until(() => { const a = window.__G.actors.find((m) => m.kind === 'drakos'); return a.floored ? { hp: +(a.hp / a.hpMax).toFixed(3), bare: !window.__G.zone.act10.great.used } : null; }, null, 10000);
    beat('blows cannot take him under a twentieth: there the Great Dam\'s stone is bare', fl && fl.hp >= 0.049 && fl.bare, fl);
    for (let i = 0; i < 60 && !(await ev(() => !!window.__G.hero.flags.drakosRest)); i++) {
      await ev(() => { const G = window.__G, z = G.zone, a = G.actors.find((m) => m.kind === 'drakos'), it = z.act10.great, pl = G.player; pl.iframes = 3; if (a && !a.dead) { a.dazed = Math.max(a.dazed || 0, 3); a.move = null; } for (const m of G.actors) if (m.kind === 'drakoskylo' && !m.dead) window.__C.kill(m, pl); if (!pl.act || pl.act.name !== 'touch') { const p = z.map.nearestFloor(it.x + 0.9, it.z + 0.9, 2) || it; pl.x = p.x; pl.z = p.z; pl.act = null; pl.blows = 0; it.use(); } });
      await pg.waitForTimeout(500);
    }
    const rest = await ev(() => window.__G.hero.flags.drakosRest ? { q: window.__G.hero.quest } : null);
    beat('opened by hand: he rests (drakosRest)', !!rest, rest);
    await pg.waitForTimeout(6000); await shot('drakos-rest');
    const after = await ev(() => { const G = window.__G, z = G.zone, P = z.lvl.act10; return { spring: !!P.spring.isOpen, run: P.runs.find((r) => r.k === 3).mesh.visible, body: !!z.boss && !z.boss.removed, leg: !!G.hero.flags.legFrom_drakos, eye: z.act10.rocks.length }; });
    beat('the spring runs clear and down the last of the bed; he sits there still; his legendary fell', after.spring && after.run && after.body && after.leg, after);
  },
  async play10() {
    // the whole act with its story on, from Whitecliff after Act IX to the act's panel and Elianthe at home
    await pg.setViewportSize({ width: 960, height: 540 });
    await open('auto=town&lvl=58&flags=' + F9 + '&quest=63&q=0&nopacks');
    await ev(async () => { window.__C = await import('/src/game/combat.js'); window.__immortal = true; });
    const W = (f, a, ms = 120000) => pg.waitForFunction(f, a, { timeout: ms }).then(() => true).catch(() => false);
    const calm = () => W(() => window.__G.mode === 'play' && !window.__G.panel && !document.querySelector('#dialog:not([hidden])'), null, 60000);
    beat('the hook in Whitecliff: the reapers home without their voices, quest 64', await W(() => window.__G.hero.quest === 64));
    await calm();
    await ev(() => { const G = window.__G, it = G.zone.interact.find((i) => i.kind === 'npc' && i.npc === 'healer'); G.player.x = it.x + 1.5; G.player.z = it.z; it.use(); });
    beat('Elianthe: the Good Ladies, the Hanging Lake, her bowls: quest 65', await W(() => window.__G.hero.quest === 65 && !!window.__G.hero.flags.milk10));
    await calm();
    await ev(() => window.__G.zone.interact.find((i) => i.to === 'floors').use());
    beat('the Harvest Road, the Threshing Floors: quest 66', await W(() => window.__G.zone.id === 'floors' && window.__G.hero.quest === 66));
    for (const k of [1, 2, 3]) {
      await calm();
      for (let i = 0; i < 120 && !(await ev((k) => !!window.__G.hero.flags['dance' + k], k)); i++) {
        await ev((k) => { const G = window.__G, z = G.zone, D = z.act10.dances.find((q) => q.k === k), pl = G.player, f = D.f; pl.iframes = 3;
          if (!D.made || !D.leader) { pl.x = f.x + 2; pl.z = f.z + 2; return; }
          if (D.stumble > 0) { if (!pl.act || pl.act.name !== 'touch') { pl.x = D.it.x + 0.9; pl.z = D.it.z + 0.3; pl.act = null; pl.blows = 0; D.it.use(); } }
          else { pl.x = f.x + 1.5; pl.z = f.z + 1.5; const L = D.leader; if (L && !L.dead) window.__C.damage(pl, L, L.hpMax * 0.25, { pure: true }); } }, k);
        await pg.waitForTimeout(400);
      }
      await pg.waitForTimeout(2500);
    }
    beat('the three dances stopped: quest 67', await W(() => window.__G.hero.quest === 67, null, 30000), await ev(() => window.__G.hero.quest));
    await calm();
    await ev(() => { const G = window.__G, A = G.zone.L.spots.arena; G.player.x = A.x; G.player.z = A.z - 8; });
    await W(() => !!window.__G.zone.boss?.awake, null, 60000);
    for (let i = 0; i < 40 && !(await ev(() => !!window.__G.zone.boss?.floored)); i++) { await ev(() => { const G = window.__G, b = G.zone.boss; G.player.iframes = 3; if (b && !b.dead) window.__C.damage(G.player, b, b.hpMax * 0.2, { pure: true }); }); await pg.waitForTimeout(500); }
    beat('the Lady brought to her floor: her kerchief bare (67b)', await W(() => !window.__G.zone.act10.kerchief.used, null, 20000), await ev(async () => (await import('/src/game/story.js')).questText()));
    for (let i = 0; i < 80 && !(await ev(() => !!window.__G.hero.flags.kyraRest)); i++) {
      await ev(() => { const G = window.__G, z = G.zone, b = z.boss, it = z.act10.kerchief, pl = G.player; pl.iframes = 3; if (b && !b.dead) { b.dazed = Math.max(b.dazed || 0, 3); b.move = null; } for (const m of G.actors) if (m.team === 'foe' && !m.boss && !m.prop && !m.dead) window.__C.kill(m, pl); if (b && (!pl.act || pl.act.name !== 'touch')) { pl.x = b.x + 1.2; pl.z = b.z + 0.4; pl.act = null; pl.blows = 0; it.x = b.x; it.z = b.z; it.use(); } });
      await pg.waitForTimeout(500);
    }
    beat('her kerchief taken: she gives her word, quest 68', await W(() => !!window.__G.hero.flags.kyraRest && window.__G.hero.quest === 68, null, 20000));
    await pg.waitForTimeout(6000); await calm();
    await ev(() => window.__G.zone.interact.find((i) => i.to === 'gully').use());
    beat('up the gully to the Drakos\'s Water: quest 69', await W(() => window.__G.zone.id === 'gully' && window.__G.hero.quest === 69));
    await calm();
    await ev(() => { const G = window.__G, it = G.zone.interact.find((i) => i.kind === 'npc' && i.npc === 'thymios'); G.zone.act10.eye.t = 999; G.player.x = it.x + 1.5; G.player.z = it.z; it.use(); });
    beat('old Thymios: the dams, the shade, the cheese and the lark', await W(() => !!window.__G.hero.flags.tricks10, null, 60000));
    for (const k of [1, 2, 3]) {
      await calm();
      for (let i = 0; i < 80 && !(await ev((k) => !!window.__G.hero.flags['dam' + k], k)); i++) {
        await ev((k) => { const G = window.__G, z = G.zone, it = z.act10.dams.find((d) => d.k === k), pl = G.player; pl.iframes = 3; z.act10.eye.t = 999; for (const m of G.actors) if (m.team === 'foe' && !m.prop && !m.dead && Math.hypot(m.x - pl.x, m.z - pl.z) < 9) window.__C.kill(m, pl); if (!pl.act || pl.act.name !== 'touch') { pl.x = it.x + 0.9; pl.z = it.z - 0.9; pl.act = null; pl.blows = 0; it.use(); } }, k);
        await pg.waitForTimeout(500);
      }
      await pg.waitForTimeout(3500);
    }
    beat('three dams opened: quest 70', await W(() => window.__G.hero.quest === 70, null, 30000), await ev(() => window.__G.hero.quest));
    await calm();
    await ev(() => { const G = window.__G, A = G.zone.L.spots.arena; G.player.x = A.x - 2; G.player.z = A.z + 2; });
    await W(() => !!window.__G.zone.boss?.awake, null, 60000);
    for (let i = 0; i < 40 && !(await ev(() => !!window.__G.zone.boss?.floored)); i++) { await ev(() => { const G = window.__G, b = G.zone.boss; G.player.iframes = 3; if (b && !b.dead) window.__C.damage(G.player, b, b.hpMax * 0.2, { pure: true }); }); await pg.waitForTimeout(500); }
    beat('the Drakos at his floor: the Great Dam bare (70b)', await W(() => !window.__G.zone.act10.great.used, null, 20000), await ev(async () => (await import('/src/game/story.js')).questText()));
    for (let i = 0; i < 80 && !(await ev(() => !!window.__G.hero.flags.drakosRest)); i++) {
      await ev(() => { const G = window.__G, z = G.zone, b = z.boss, it = z.act10.great, pl = G.player; pl.iframes = 3; if (b && !b.dead) { b.dazed = Math.max(b.dazed || 0, 3); b.move = null; } for (const m of G.actors) if (m.team === 'foe' && !m.boss && !m.prop && !m.dead) window.__C.kill(m, pl); if (!pl.act || pl.act.name !== 'touch') { const p = z.map.nearestFloor(it.x + 0.9, it.z + 0.9, 2) || it; pl.x = p.x; pl.z = p.z; pl.act = null; pl.blows = 0; it.use(); } });
      await pg.waitForTimeout(500);
    }
    beat('the Great Dam opened: he sits down in the water', await W(() => !!window.__G.hero.flags.drakosRest, null, 20000));
    beat('the end: the water shared by turns, the voices home, the act closed, its panel shown', await W(() => window.__G.hero.quest === 71 && window.__G.hero.act10 >= 0 && window.__G.panel === 'act', null, 150000), await ev(() => ({ q: window.__G.hero.quest, act10: window.__G.hero.act10, panel: window.__G.panel })));
    await shot('play10-end');
    const txt = await ev(() => document.querySelector('.act-h')?.textContent || '');
    beat('the panel says Act X', /\bX\b/.test(txt), txt);
    await ev(() => document.querySelector('[data-a="close"]')?.click());
    beat('the act\'s blessing is offered (three cards)', await W(() => window.__G.panel === 'boon' && document.querySelectorAll('.pcard.boon').length === 3, null, 30000));
    await ev(() => document.querySelector('.pcard.boon')?.click());
    await W(() => !window.__G.panel, null, 20000);
    await ev(() => window.__G.zone.interact.find((i) => i.kind === 'exit' && i.to === 'floors').use());
    await W(() => window.__G.zone.id === 'floors', null, 120000); await pg.waitForTimeout(2500); await calm();
    const wet = await ev(() => { const G = window.__G, z = G.zone, P = z.lvl.act10; return { bed: P.bedWater.mesh.visible, pool: P.poolWater.mesh.visible, whirls: z.act10.whirls.length }; });
    beat('the Floors after the act: water in the stream bed and the Ladies\' pool, no whirlwind', wet.bed && wet.pool && wet.whirls === 0, wet);
    await ev(() => { const G = window.__G, p = G.zone.L.spots.pool; G.player.x = p.x - p.r - 3; G.player.z = p.z - 2; });
    await pg.waitForTimeout(2500); await shot('play10-pool');
    await ev(() => window.__G.zone.interact.find((i) => i.kind === 'exit' && i.to === 'town').use());
    await W(() => window.__G.zone.id === 'town', null, 120000); await pg.waitForTimeout(2000); await calm();
    await ev(() => { const G = window.__G, it = G.zone.interact.find((i) => i.kind === 'npc' && i.npc === 'healer'); G.player.x = it.x + 1.5; G.player.z = it.z; it.use(); });
    beat('at home Elianthe cannot hear herself think (home10)', await W(() => !!window.__G.hero.flags.home10, null, 60000));
  },
  async echo10() {
    await pg.setViewportSize({ width: 960, height: 540 });
    const ALL = GU + ',dam1,dam2,dam3,drakosRest,act10,home10';
    const one = async (zone, k, bare, item, pos) => {
      await open('auto=' + zone + '&lvl=58&flags=' + ALL + '&quest=71&q=0&nopacks');
      await ev(async () => { window.__C = await import('/src/game/combat.js'); window.__immortal = window.__tank = true; });
      const e = await ev((k) => { const G = window.__G, it = G.zone.interact.find((i) => i.kind === 'echo' && i.boss === k); if (!it) return null; G.player.x = it.x + 1; G.player.z = it.z + 1; it.use(); return { x: it.x, z: it.z }; }, k);
      beat('the echo of ' + k + ' is there to be woken', !!e, e);
      const up = await until((k) => { const a = window.__G.actors.find((m) => m.kind === k && m.echo); return a ? { hp: Math.round(a.hpMax) } : null; }, k, 30000);
      beat('it rises', !!up, up);
      await ev((k) => { const G = window.__G, a = G.actors.find((m) => m.kind === k && m.echo); G.player.x = a.x + 3; G.player.z = a.z + 3; }, k);
      await until((k) => window.__G.actors.find((m) => m.kind === k && m.echo)?.awake ? true : null, k, 30000);
      for (let i = 0; i < 40 && !(await ev((k) => !!window.__G.actors.find((m) => m.kind === k && m.echo)?.floored, k)); i++) { await ev((k) => { const G = window.__G, b = G.actors.find((m) => m.kind === k && m.echo); G.player.iframes = 3; if (b && !b.dead) window.__C.damage(G.player, b, b.hpMax * 0.2, { pure: true }); }, k); await pg.waitForTimeout(500); }
      beat('at its floor the ' + item + ' is bare again', await until((bare) => !window.__G.zone.act10[bare].used ? true : null, bare, 15000));
      for (let i = 0; i < 60 && (await ev((k) => !!window.__G.actors.find((m) => m.kind === k && m.echo && !m.dead), k)); i++) {
        await ev(([k, bare, pos]) => { const G = window.__G, z = G.zone, b = G.actors.find((m) => m.kind === k && m.echo), it = z.act10[bare], pl = G.player; pl.iframes = 3; if (b && !b.dead) { b.dazed = Math.max(b.dazed || 0, 3); b.move = null; } for (const m of G.actors) if (m.team === 'foe' && !m.boss && !m.prop && !m.dead) window.__C.kill(m, pl); if (b && (!pl.act || pl.act.name !== 'touch')) { if (pos === 'boss') { pl.x = b.x + 1.2; pl.z = b.z + 0.4; it.x = b.x; it.z = b.z; } else { const p = z.map.nearestFloor(it.x + 0.9, it.z + 0.9, 2) || it; pl.x = p.x; pl.z = p.z; } pl.act = null; pl.blows = 0; it.use(); } }, [k, bare, pos]);
        await pg.waitForTimeout(500);
      }
      const end = await ev((k) => ({ gone: !window.__G.actors.find((m) => m.kind === k && m.echo && !m.dead), flags: !!window.__G.hero.flags[k + 'Rest'] }), k);
      beat('laid to rest again; the story untouched', end.gone && end.flags, end);
      await pg.waitForTimeout(4000);
      return end;
    };
    await one('floors', 'kyra', 'kerchief', 'kerchief', 'boss');
    const p1 = await ev(() => { const z = window.__G.zone; return { bowls: z.act10.bowls.every((b) => b.used), kerchief: z.act10.kerchief.used }; });
    beat('the Marble Floor put back after her echo', p1.bowls && p1.kerchief, p1);
    await one('gully', 'drakos', 'great', 'Great Dam\'s stone', 'stone');
    const p2 = await ev(() => { const z = window.__G.zone, P = z.lvl.act10; return { great: z.act10.great.used, spring: !!P.spring.isOpen, boasts: z.act10.boasts.every((b) => b.used) }; });
    beat('the hollow put back after his echo: the spring still runs', p2.great && p2.spring && p2.boasts, p2);
  },
  async wake() {
    // Continue wakes her where she saved, on the Floors and in the gully (wake.js WAKE), with what she did there kept
    const one = async (zone, q) => {
      await open(q);
      const at = await ev((zone) => { const G = window.__G, z = G.zone, p = zone === 'floors' ? { x: z.L.spots.floors[0].x + 9.5, z: z.L.spots.floors[0].z } : z.L.spots.dams[0].stone; const f = z.map.nearestFloor(p.x + 1.2, p.z + 1.2, 2); if (z.act10) z.act10.eye.t = 999; G.player.x = f.x; G.player.z = f.z; return { x: f.x, z: f.z }; }, zone);
      await pg.waitForTimeout(1500);
      await ev(() => window.dispatchEvent(new Event('pagehide')));
      await pg.waitForTimeout(800);
      const st = await ev(() => { const d = JSON.parse(localStorage.getItem('skotos.save.v1') || 'null'), h = d?.heroes?.find((x) => x && x.id === d.last); return h ? { visit: h.visit && { id: h.visit.id, x: h.visit.x, z: h.visit.z }, quest: h.quest } : null; });
      beat('in the ' + zone + ', a save writes where she stands', st?.visit?.id === zone && Math.hypot(st.visit.x - at.x, st.visit.z - at.z) < 2, st);
      await go(BASE + '?q=0&sim=4');
      await pg.waitForFunction(() => window.__ready && window.__G?.save, null, { timeout: 240000 });
      await pg.click('#screen'); await pg.waitForSelector('#m-cont', { timeout: 60000 }); await pg.waitForTimeout(600);
      const label = await ev(() => document.getElementById('m-cont').textContent);
      // (a slow headless page can keep the button 'unstable' for Playwright's own click: the button's own click then)
      await pg.click('#m-cont', { timeout: 15000 }).catch(() => ev(() => document.getElementById('m-cont').click()));
      await pg.waitForFunction(() => window.__G?.zone && window.__G.mode === 'play' && window.__G.player && !document.getElementById('fade').classList.contains('on'), null, { timeout: 300000 });
      await pg.waitForTimeout(1500);
      const w = await ev(() => { const G = window.__G; return { zone: G.zone.id, x: G.player.x, z: G.player.z, F: { dance1: !!G.hero.flags.dance1, dam1: !!G.hero.flags.dam1 } }; });
      beat('Continue (' + label.replace(/s+/g, ' ').trim().slice(0, 40) + ') wakes her in the ' + zone + ' where she was', w.zone === zone && Math.hypot(w.x - at.x, w.z - at.z) < 3, { at, w });
      return w;
    };
    const w1 = await one('floors', 'auto=floors&lvl=50&flags=' + FL + ',dance1&quest=66&q=0&nopacks');
    beat('the Floors as she left them (the first dance stopped)', w1.F.dance1, w1.F);
    const w2 = await one('gully', 'auto=gully&lvl=50&flags=' + GU + ',dam1&quest=69&q=0&nopacks');
    beat('the gully as she left it (the first dam open)', w2.F.dam1, w2.F);
  }
};
try { await T[name](); } catch (e) { beat('ran to its end', false, { error: String(e).slice(0, 400) }); }
const fatal = await ev(() => document.querySelector('#fatal')?.textContent || '').catch(() => '');
beat('no error on the page', !errs.length && !fatal, errs.length || fatal ? { errs: errs.slice(0, 3), fatal } : undefined);
console.log(name + ' ' + JSON.stringify({ pass: beats.every((b) => b.ok), failed: beats.filter((b) => !b.ok).map((b) => b.b) }));
for (const b of beats) console.log((b.ok ? 'OK ' : 'XX ') + b.b + (b.info ? ' ' + JSON.stringify(b.info) : ''));
await browser.close();
process.exit(beats.every((b) => b.ok) ? 0 : 1);
