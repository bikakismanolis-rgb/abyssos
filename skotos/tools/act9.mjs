// Act IX's browser tests (Playwright, headless): BASE=http://localhost:5311/ node tools/act9.mjs <name> [outdir]
//   fire   a peak fire lit and walled by hand, its ring, the lee, the gust's drift and the Cold
//   sieve  a sieve hung by a pack: the host counts, stands still, and goes on after
//   mandra the High Fire and Mandrakoukos: asleep till the three fires are kept, the fire draws him, he stamps it out, he rests
//   hollow the cracks covered, the dark, the sleepers; the Chief: the pits, the kick, the floor, the great crack, the Cradle
//   story  the whole act by its flags and scenes, from the hook in Whitecliff to the act's panel (quests 55 -> 63)
//   leave  Mandrakoukos gets up and goes down the hole; asta: the ninth Name, the sieves, the blessing; echo9: the two echoes
//   look   pictures of both zones at their named spots (no checks but "no error on the page")
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const [, , name = 'look', out = '/tmp/act9'] = process.argv, BASE = process.env.BASE || 'http://localhost:5311/';
require('node:fs').mkdirSync(out, { recursive: true });
// (GL=d3d11: draw on the graphics card, many times faster on a laptop than the software renderer, the default)
const GLA = process.env.GL === 'd3d11' ? ['--use-gl=angle', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ args: [...GLA, '--autoplay-policy=no-user-gesture-required'] });
const pg = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
pg.on('console', (m) => { if (m.type() === 'error' && !/GL Driver|WebGL/.test(m.text())) errs.push('console: ' + m.text().slice(0, 200)); });
const open = async (q) => { await pg.goto(BASE + '?' + q, { waitUntil: 'load' }); await pg.waitForFunction(() => window.__ready, null, { timeout: 90000 }); await pg.waitForTimeout(1200); await pg.evaluate(async () => { const H = await import('/src/ui/hud.js'); clearInterval(window.__dlg); window.__dlg = setInterval(() => { try { if (H.dialogOpen()) H.advanceDialog(); } catch (e) {} }, 250); clearInterval(window.__imm); window.__imm = setInterval(() => { const pl = window.__G?.player; if (window.__immortal && pl && !pl.dead && pl.hp < pl.hpMax * 0.5) pl.hp = pl.hpMax; }, 50); }); };
const ev = (f, a) => pg.evaluate(f, a);
const beats = [], beat = (b, ok, info) => { if (process.env.LIVE) console.error((ok ? 'ok ' : 'xx ') + b); beats.push({ b, ok: !!ok, ...(info ? { info } : {}) }); };
const F9 = 'act7,act8';
// set her down at (x, z) and wait for the camera
const at = async (x, z, ms = 900) => { await ev(([x, z]) => { const G = window.__G, p = G.zone.map.nearestFloor(x, z, 5) || { x, z }; G.player.x = p.x; G.player.z = p.z; }, [x, z]); await pg.waitForTimeout(ms); };
// wait s seconds of the game's own clock (the headless page runs slower than the wall)
const gt = async (s) => { const t0 = await ev(() => window.__G.time); await pg.waitForFunction(([t0, s]) => window.__G.time >= t0 + s, [t0, s], { timeout: 180000, polling: 100 }); };
const shot = (n) => pg.screenshot({ path: out + '/' + n + '.png' });
const use = (kind, k) => ev(([kind, k]) => { const G = window.__G, it = G.zone.interact.find((i) => i.kind === kind && (k == null || i.k === k)); G.player.act = null; it.use(); return !!it; }, [kind, k]);
const T = {
  async fire() {
    await open('auto=ridge&lvl=52&flags=' + F9 + '&q=1&nopacks');
    const f = await ev(() => window.__G.zone.L.spots.fires[0]);
    await at(f.x - 1.6, f.z + 0.5, 400);
    await use('fire9', 1); await gt(1.5);
    let s = await ev(() => { const G = window.__G, it = G.zone.act9.fires[0]; return { flag: !!G.hero.flags.fire9_1, st: it.st, pool: window.__act9.getLightPool('fire9_1')?.r, warm: !!window.__act9.warmAt(it.x - 2, it.z), prompt: it.prompt }; });
    beat('a touch of 1 s lights the fire: flag, a warm ring of 5 m', s.flag && s.st === 1 && s.pool === 5 && s.warm && s.prompt === 'fire9.wall', s);
    // a gust on an unwalled fire: the ring is pressed small
    await ev(() => { window.__G.zone.gust.t = 32.5; }); await gt(0.7);
    s = await ev(() => ({ on: window.__G.zone.gust.on, r: window.__act9.getLightPool('fire9_1')?.r }));
    beat('in a gust the unwalled fire gutters (ring 2.2 m)', s.on && s.r <= 2.3, s);
    await shot('fire-gutter');
    await ev(() => { window.__G.zone.gust.t = 0; }); await gt(0.9);
    await use('fire9', 1); await gt(2.6);
    s = await ev(() => { const G = window.__G, z = G.zone, it = z.act9.fires[0]; return { flag: !!G.hero.flags.break9_1, st: it.st, pool: window.__act9.getLightPool('fire9_1')?.r, closed: it.spot.wall.every(([x, y]) => !z.map.walkable(x + 0.5, y + 0.5)), up: it.wall?.up, n: window.__act9.fires9(), cp: z.checkpoint }; });
    beat('a touch of 2 s raises the windbreak: flag, cells closed, ring 7 m, the checkpoint', s.flag && s.st === 2 && s.closed && s.up && s.pool === 7 && s.n === 1 && Math.hypot(s.cp.x - f.x, s.cp.z - f.z) < 5, s);
    await ev(() => { window.__G.zone.gust.t = 32.5; }); await gt(0.7);
    s = await ev(() => ({ r: window.__act9.getLightPool('fire9_1')?.r }));
    beat('walled, the fire holds through a gust', s.r === 7, s);
    await shot('fire-walled');
    // the drift: out on the open road she is pushed west; behind a rock she is not; the Cold rises only in the open
    const spots = await ev(() => { const G = window.__G, z = G.zone, L = z.L; let open = null, lee = null; for (const p of L.road) { if (!open && !window.__act9.lee9(z, p.x, p.z) && z.map.walkable(p.x - 3, p.z)) open = p; for (let d = 1; d < 7 && !lee; d++) if (z.map.walkable(p.x + d, p.z) && !z.map.walkable(p.x + d + 1.2, p.z) && !window.__act9.warmAt(p.x + d, p.z)) lee = { x: p.x + d, z: p.z }; if (open && lee) break; } return { open, lee }; });
    await ev((p) => { const G = window.__G; G.player.x = p.x; G.player.z = p.z; G.zone.gust.t = 32.2; }, spots.open); await gt(3.0);
    s = await ev((p) => ({ dx: window.__G.player.x - p.x, cold: window.__cold?.v }), spots.open);
    beat('in a gust in the open she drifts downwind (west)', s.dx < -1.5 && s.dx > -9, s);
    await shot('fire-gust-open');
    await ev((p) => { const G = window.__G; G.player.x = p.x; G.player.z = p.z; G.zone.gust.t = 32.2; }, spots.lee); await gt(2.5);
    s = await ev((p) => ({ dx: window.__G.player.x - p.x, lee: window.__act9.lee9(window.__G.zone, p.x, p.z) }), spots.lee);
    beat('behind a rock she does not', Math.abs(s.dx) < 0.2 && s.lee, s);
    // a new visit finds it as it was left
    await open('auto=ridge&lvl=52&flags=' + F9 + ',fire9_1,break9_1,fire9_2&q=1&nopacks');
    s = await ev(() => window.__G.zone.act9.fires.map((it) => ({ st: it.st, up: !!it.wall?.up, pool: window.__act9.getLightPool('fire9_' + it.k)?.r ?? 0 })));
    beat('on a later visit: fire 1 walled, fire 2 lit, fire 3 cold', s[0].st === 2 && s[0].up && s[0].pool === 7 && s[1].st === 1 && s[1].pool === 5 && s[2].st === 0 && !s[2].pool, s);
  },
  async sieve() {
    await open('auto=ridge&lvl=52&flags=' + F9 + '&q=1');
    await ev(() => { const pl = window.__G.player; pl.hpMax = pl.hp = 1e9; window.__G.hero.flags.asta9 = true; });   // (the Name's own test is asta: learning it counts her life again)
    const p = await ev(() => window.__G.zone.L.spots.sieves[0]);
    await at(p.x, p.z + 1.2, 400); await gt(1.5);
    let s = await ev(([x, z]) => window.__G.actors.filter((a) => a.def?.kalli && !a.dead && Math.hypot(a.x - x, a.z - z) < 12).length, [p.x, p.z]);
    beat('the host stands by the post', s >= 2, { n: s });
    await use('sieve9', p.k); await gt(1.3);
    const a0 = await ev(() => window.__G.actors.filter((a) => a.counting > 0).map((a) => ({ id: a.id, x: a.x, z: a.z, kind: a.kind })));
    beat('a sieve hung: those within 12 m count', a0.length >= 2 && a0.length >= s - 1, { n: a0.length, near: s });
    await shot('sieve-count');
    await gt(3.0);
    const a1 = await ev(() => window.__G.actors.filter((a) => a.counting > 0).map((a) => ({ id: a.id, x: a.x, z: a.z })));
    const moved = a0.map((a) => { const b = a1.find((q) => q.id === a.id); return b ? Math.hypot(a.x - b.x, a.z - b.z) : 0; });
    beat('for its seconds they stand where they are', a1.length === a0.length && moved.every((d) => d < 2), { moved: moved.map((d) => +d.toFixed(2)) });
    await gt(6.5);
    s = await ev(() => ({ c: window.__G.actors.filter((a) => a.counting > 0).length, used: window.__G.zone.act9.sieves[0].used, hung: window.__G.zone.act9.sieves[0].mesh?.userData.hung }));
    beat('then they go on; the post is spent for the visit', s.c === 0 && s.used && s.hung, s);
  },
  async mandra() {
    await open('auto=ridge&lvl=52&flags=' + F9 + ',fire9_1,break9_1,fire9_2,break9_2,fire9_3&q=1&nopacks');
    await ev(() => { const pl = window.__G.player; pl.hpMax = pl.hp = 1e9; });
    const A = await ev(() => ({ ar: window.__G.zone.L.spots.arena, h: window.__G.zone.L.spots.hearth, boss: window.__G.zone.L.boss }));
    await at(A.ar.x, A.ar.z + 10, 400); await gt(1.5);
    let s = await ev(() => ({ boss: window.__G.actors.some((a) => a.kind === 'mandra'), used: window.__G.zone.act9.high.used }));
    beat('with a fire unwalled he is not on the terrace', !s.boss && s.used, s);
    await ev(() => { window.__G.hero.flags.break9_3 = true; }); await gt(1.5);
    await at(A.ar.x + 5, A.ar.z, 400); await pg.waitForFunction(() => window.__G.actors.find((a) => a.kind === 'mandra')?.awake, null, { timeout: 60000 }).catch(() => {}); await gt(0.3);
    s = await ev(() => { const G = window.__G, b = G.actors.find((a) => a.kind === 'mandra'); return { boss: !!b, awake: !!b?.awake, used: G.zone.act9.high.used, name: document.body.innerText.includes('Μαντρακούκος') }; });
    beat('the three fires kept: he is there and wakes; the hearth can be lit', s.boss && s.awake && !s.used, s);
    await shot('mandra-intro');
    await at(A.h.x - 2.2, A.h.z + 0.5, 300);
    await use('high9'); await gt(1.4);
    s = await ev(() => { const G = window.__G, it = G.zone.act9.high, b = G.actors.find((a) => a.kind === 'mandra'); return { st: it.st, pool: window.__act9.getLightPool('high9')?.r, taken: b.dmgTaken }; });
    beat('lit by hand: a warm ring of 6 m; every blow tells more on him', s.st === 1 && s.pool === 6 && s.taken === 1.4, s);
    await at(A.ar.x + 10, A.ar.z + 8, 300);
    await pg.waitForFunction(() => window.__G.zone.act9.high.st === 0, null, { timeout: 120000 });
    s = await ev(() => { const G = window.__G, it = G.zone.act9.high, b = G.actors.find((a) => a.kind === 'mandra'); return { d: Math.hypot(b.x - it.x, b.z - it.z), used: it.used, pool: !!window.__act9.getLightPool('high9') }; });
    beat('he leaves her, walks to it and stamps it out; it cannot be lit at once', s.d < 5 && s.used && !s.pool, s);
    await shot('mandra-stamp');
    await gt(7);
    s = await ev(() => window.__G.zone.act9.high.used);
    beat('after 6 s it can be lit again', !s, { used: s });
    await ev(() => { const G = window.__G, b = G.actors.find((a) => a.kind === 'mandra'); window.__act7.damage(G.player, b, b.hp * 2, {}); }); await gt(2.5);
    s = await ev(() => { const G = window.__G, it = G.zone.act9.high; return { rest: !!G.hero.flags.mandraRest, st: it.st, pool: window.__act9.getLightPool('high9')?.r, boss: !!G.bossActor }; });
    beat('at 0 life he rests (not a corpse): mandraRest, the High Fire burns for good', s.rest && s.st === 2 && s.pool === 9 && !s.boss, s);
    await shot('mandra-rest');
  },
  async hollow() {
    await open('auto=hollow&lvl=55&flags=' + F9 + ',mandraRest&q=1');
    await ev(() => { const pl = window.__G.player; pl.hpMax = pl.hp = 1e9; });
    const H = await ev(() => { const z = window.__G.zone; return { cracks: z.L.spots.cracks, caves: z.L.caves, ar: z.L.spots.arena, great: z.L.spots.great, nest: z.L.spots.nest, pits: z.L.spots.pits }; });
    // cavern 1: its people are up; cover the crack: dark, and those not fighting lie down
    await at(H.cracks[0].x - 2, H.cracks[0].z, 300); await gt(1);
    await ev(() => { for (const a of window.__G.actors) if (a.def?.kalli) { a.aggro = false; a.state = 'idle'; } });
    const before = await ev(() => window.__G.actors.filter((a) => a.def?.kalli && !a.dead).length);
    await ev(() => { const G = window.__G; window.__act9.USE_DONE.crack9(G.zone, G.zone.act9.cracks[0]); });
    // (those who are fighting stay up: she steps back to the Foot, and they have nobody to fight)
    await ev(() => { const G = window.__G, c = G.zone.L.spots.camp; G.player.x = c.x; G.player.z = c.z; for (const a of G.actors) if (a.def?.kalli) { a.aggro = false; a.state = 'idle'; } }); await gt(2.5);
    await ev((c) => { const G = window.__G; G.player.x = c.x - 2; G.player.z = c.z; }, H.cracks[0]); await gt(1.8);
    let s = await ev(() => { const G = window.__G; return { flag: !!G.hero.flags.crack1, cov: G.zone.act9.cracks[0].covered, dark: G.zone.act9.dark, asleep: G.actors.filter((a) => a.def?.kalli && a.dormant).length }; });
    beat('a crack covered: the flag, the slab, the cavern dark, its people asleep', s.flag && s.cov && s.dark > 0.9 && s.asleep >= 1 && before >= 1, { ...s, before });
    await shot('hollow-dark');
    // a step beside a sleeper wakes it
    const sl = await ev(() => { const a = window.__G.actors.find((a) => a.def?.kalli && a.dormant); return a ? { id: a.id, x: a.x, z: a.z } : null; });
    if (sl) { await ev((p) => { const G = window.__G; G.player.x = p.x + 1.2; G.player.z = p.z; }, sl); await gt(1.5); }
    s = await ev((id) => { const a = window.__G.actors.find((a) => a.id === id); return a ? { dormant: !!a.dormant, aggro: !!a.aggro } : null; }, sl?.id);
    beat('a step beside a sleeper wakes it', s && !s.dormant, s);
    // the Chief: asleep till the three are covered
    await ev(() => { const F = window.__G.hero.flags; F.crack2 = F.crack3 = true; });
    await at(H.ar.x + 5, H.ar.z - 2, 400); await pg.waitForFunction(() => window.__G.actors.find((a) => a.kind === 'chief')?.awake, null, { timeout: 60000 }).catch(() => {}); await gt(0.3);
    s = await ev(() => { const G = window.__G, b = G.actors.find((a) => a.kind === 'chief'); return { boss: !!b, awake: !!b?.awake, pits: G.zone.act9.pits.map((p) => p.used), great: G.zone.act9.great.used }; });
    beat('the three caverns dark: the Chief is in the Sawpit and wakes; the pits can be covered, the great crack not yet', s.boss && s.awake && s.pits.every((u) => !u) && s.great, s);
    await shot('chief-intro');
    await ev(() => { const G = window.__G; for (const p of G.zone.act9.pits) window.__act9.USE_DONE.pit9(G.zone, p); }); await gt(1.5);
    s = await ev(() => { const G = window.__G, b = G.actors.find((a) => a.kind === 'chief'); return { k: b.lightK, sp: +(b.speed / b.speed0).toFixed(2), taken: b.dmgTaken, dark: +G.zone.act9.dark.toFixed(2) }; });
    beat('the four covered: he is slow (x0.7), every blow tells more (x1.35), the pit darker', s.k === 0 && s.sp === 0.7 && Math.abs(s.taken - 1.35) < 0.01 && s.dark > 0.4, s);
    await shot('chief-dark');
    // the second phase: he kicks a lid off
    await ev(() => { const G = window.__G, b = G.actors.find((a) => a.kind === 'chief'); b.hp = b.hpMax * 0.55; });
    await pg.waitForFunction(() => window.__G.zone.act9.pits.some((p) => !p.covered), null, { timeout: 150000 }).catch(() => {});
    s = await ev(() => window.__G.zone.act9.pits.filter((p) => !p.covered).length);
    beat('from the second phase he kicks a lid off', s >= 1, { open: s });
    // the floor: blows do not take him below a twentieth; the great crack is bare; covered, he rests
    await ev(() => { const G = window.__G, b = G.actors.find((a) => a.kind === 'chief'); window.__act7.damage(G.player, b, b.hpMax * 3, {}); }); await gt(1.5);
    s = await ev(() => { const G = window.__G, b = G.actors.find((a) => a.kind === 'chief'); return { hp: +(b.hp / b.hpMax).toFixed(3), dead: !!b.dead, great: G.zone.act9.great.used, floored: !!b.floored }; });
    beat('blows do not take him below a twentieth; the great crack is bare to the hand', !s.dead && s.hp >= 0.049 && s.hp <= 0.051 && !s.great && s.floored, s);
    await ev(() => { const G = window.__G; window.__act9.USE_DONE.great9(G.zone, G.zone.act9.great); }); await gt(2.5);
    s = await ev(() => { const G = window.__G, A = G.zone.act9; return { rest: !!G.hero.flags.chiefRest, pits: A.pits.every((p) => p.covered), cradle: A.cradle.used, up: G.actors.filter((a) => a.def?.kalli && !a.boss && !a.dead && !a.dormant && Math.hypot(a.x - A.great.x, a.z - A.great.z) < 20).length }; });
    beat('the great crack covered: chiefRest, all dark, the host there lies down, the Cradle can be covered', s.rest && s.pits && !s.cradle && s.up === 0, s);
    await shot('chief-rest');
    await at(H.nest.x, H.nest.z - 4, 300);
    await ev(() => { window.__G.hero.flags.act9 = true; });   // (the act's panel would stop the clock: the story's own test sees it)
    await ev(() => { const G = window.__G; window.__act9.USE_DONE.cradle9(G.zone, G.zone.act9.cradle); }); await gt(5);
    s = await ev(() => { const G = window.__G, A = G.zone.act9; return { dark9: !!G.hero.flags.dark9, night: A.night > 0, nt: A.nt, small: A.small.map((q) => q.down) }; });
    beat('the Cradle covered: dark9, the Hollow all dark, the small ones lying down one by one', s.dark9 && s.night && s.nt === 1 && s.small.filter(Boolean).length >= 2, s);
    await shot('cradle-dark');
    await gt(13);
    s = await ev(() => { const A = window.__G.zone.act9; return { night: A.night > 0, nt: A.nt, small: A.small.every((q) => q.down) }; });
    beat('after its time her light comes back; they all sleep', !s.night && s.nt === 0 && s.small, s);
    await shot('cradle-after');
  },
  async story() {
    await pg.setViewportSize({ width: 960, height: 540 });
    await open('auto=town&lvl=55&flags=act7,act8&quest=55&q=0&nopacks');
    await ev(async () => { window.__C = await import('/src/game/combat.js'); window.__immortal = true; });
    const W = (f, a, ms = 90000) => pg.waitForFunction(f, a, { timeout: ms }).then(() => true).catch(() => false);
    const calm = () => W(() => window.__G.mode === 'play' && !document.querySelector('#dialog:not([hidden])'), null, 40000);
    const fell = (kind) => ev((kind) => { const G = window.__G, b = G.zone.boss; if (b && b.kind === kind && !b.dead) window.__C.damage(G.player, b, b.hpMax * 0.34, { pure: true }); return b ? b.hp / b.hpMax : -1; }, kind);
    const hand = async (get, done, K) => { for (let i = 0; i < 80 && !(await ev(done)); i++) { await ev((get) => { const G = window.__G, it = (0, eval)('(' + get + ')')(G), pl = G.player; pl.iframes = 3; if (it && !it.used && (!pl.act || pl.act.name !== 'touch')) { pl.x = it.x - 1.9; pl.z = it.z + 0.4; it.use(); } }, get.toString().replace("1 * '%K'", String(K))); await pg.waitForTimeout(400); } };
    beat('the hook in Whitecliff: quest 56', await W(() => window.__G.hero.quest === 56));
    const path = await ev(() => { const it = window.__G.zone.interact.find((i) => i.to === 'ridge'); if (it) it.use(); return !!it; });
    beat('the Ridge Path: Halda at the hut, quest 57', path && await W(() => window.__G.zone.id === 'ridge' && window.__G.hero.quest === 57));
    for (const k of [1, 2, 3]) {
      await calm();
      await hand((G) => G.zone.act9.fires.find((f) => f.k === 1 * '%K'), (0, eval)('() => !!window.__G.hero.flags.break9_' + k), k).catch((e) => beat('fire ' + k, false, String(e)));
    }
    beat('three fires lit and walled: quest 58', await W(() => window.__G.hero.quest === 58, null, 20000), await ev(() => ({ q: window.__G.hero.quest, text: document.body.innerText.match(/Μαντρακούκο[^\n]*/)?.[0] })));
    await ev(() => { const G = window.__G, A = G.zone.L.spots.arena; G.player.x = A.x + 5; G.player.z = A.z; });
    await W(() => !!window.__G.zone.boss?.awake, null, 60000);
    for (let i = 0; i < 40 && !(await ev(() => !!window.__G.hero.flags.mandraRest)); i++) { await ev(() => { const G = window.__G, A = G.zone.L.spots.arena; if (Math.hypot(G.player.x - A.x, G.player.z - A.z) > 12) { G.player.x = A.x + 5; G.player.z = A.z; } }); await fell('mandra'); await pg.waitForTimeout(700); }
    beat('Mandrakoukos sits down: quest 59', await W(() => window.__G.hero.quest === 59 && !!window.__G.hero.flags.mandraRest, null, 20000));
    await pg.waitForTimeout(8000); await calm();
    const hole = await ev(() => { const it = window.__G.zone.interact.find((i) => i.to === 'hollow'); if (it) it.use(); return !!it; });
    beat('the hole: the Hollow, quest 60', hole && await W(() => window.__G.zone.id === 'hollow' && window.__G.hero.quest === 60));
    for (const k of [1, 2, 3]) {
      await calm();
      await hand((G) => G.zone.act9.cracks.find((f) => f.k === 1 * '%K' && !f.covered), (0, eval)('() => !!window.__G.hero.flags.crack' + k), k).catch((e) => beat('crack ' + k, false, String(e)));
    }
    beat('three cracks covered: quest 61', await W(() => window.__G.hero.quest === 61, null, 20000), await ev(() => window.__G.hero.quest));
    await calm();
    await ev(() => { const G = window.__G, A = G.zone.L.spots.arena; G.player.x = A.x + 5; G.player.z = A.z - 2; });
    await W(() => !!window.__G.zone.boss?.awake, null, 60000);
    for (let i = 0; i < 40 && !(await ev(() => !!window.__G.zone.boss?.floored)); i++) { await ev(() => { const G = window.__G, A = G.zone.L.spots.arena; if (Math.hypot(G.player.x - A.x, G.player.z - A.z) > 13) { G.player.x = A.x + 5; G.player.z = A.z - 2; } }); await fell('chief'); await pg.waitForTimeout(700); }
    beat('the Chief at his floor: the quest says to cover the great crack', await W(() => document.body.innerText.includes('μεγάλη χαραμάδα'), null, 15000));
    await hand((G) => G.zone.act9.great, () => !!window.__G.hero.flags.chiefRest);
    beat('the great crack covered by hand: he rests, quest 62', await W(() => window.__G.hero.quest === 62 && !!window.__G.hero.flags.chiefRest, null, 20000));
    await pg.waitForTimeout(9000); await calm();
    await hand((G) => G.zone.act9.cradle, () => !!window.__G.hero.flags.dark9);
    beat('the Cradle covered: dark9', await W(() => !!window.__G.hero.flags.dark9, null, 20000));
    await pg.waitForTimeout(2500); await shot('story-dark');
    beat('the act closes: quest 63, act9 on this difficulty, the panel', await W(() => window.__G.hero.quest === 63 && window.__G.hero.act9 >= 0 && !!window.__G.hero.flags.act9, null, 90000), await ev(() => ({ q: window.__G.hero.quest, act9: window.__G.hero.act9, panel: window.__G.panel })));
    await pg.waitForTimeout(1500); await shot('story-panel');
  },
  // what came after the release: Mandrakoukos leaves by the hole; the ninth Name and the sieves; the blessing; the echoes
  async leave() {
    await open('auto=ridge&lvl=52&flags=' + F9 + ',fire9_1,break9_1,fire9_2,break9_2,fire9_3,break9_3&q=1&nopacks');
    await ev(() => { const pl = window.__G.player; pl.hpMax = pl.hp = 1e9; });
    const A = await ev(() => ({ ar: window.__G.zone.L.spots.arena, hole: window.__G.zone.L.spots.hole }));
    await at(A.ar.x + 5, A.ar.z, 400); await pg.waitForFunction(() => window.__G.actors.find((a) => a.kind === 'mandra')?.awake, null, { timeout: 60000 }).catch(() => {}); await gt(0.3);
    await ev(() => { const G = window.__G, b = G.actors.find((a) => a.kind === 'mandra'); window.__m = b; window.__act7.damage(G.player, b, b.hp * 2, {}); }); await gt(3);
    let s = await ev(() => ({ rest: !!window.__G.hero.flags.mandraRest, here: window.__G.zone.actors.includes(window.__m), leave: !!window.__m.leave }));
    beat('he rests by the fire first', s.rest && s.here && !s.leave, s);
    await pg.waitForFunction(() => window.__m.leave, null, { timeout: 120000 }).catch(() => {});
    const p0 = await ev(() => ({ x: window.__m.x, z: window.__m.z }));
    await gt(4); await shot('mandra-leaves');
    s = await ev(([p0, h]) => { const m = window.__m; return { moved: Math.hypot(m.x - p0.x, m.z - p0.z), d0: Math.hypot(p0.x - h.x, p0.z - h.z), d1: Math.hypot(m.x - h.x, m.z - h.z) }; }, [p0, A.hole]);
    beat('then he gets up and walks toward the hole', s.moved > 2 && s.d1 < s.d0 - 2, s);
    await pg.waitForFunction(() => window.__m.gone9, null, { timeout: 240000 }).catch(() => {});
    s = await ev((h) => { const G = window.__G, m = window.__m; return { gone: !!m.gone9, here: G.zone.actors.includes(m), d: Math.hypot(m.x - h.x, m.z - h.z), boss: !!G.bossActor }; }, A.hole);
    beat('and is gone down it', s.gone && !s.here && s.d < 6, s);
  },
  async asta() {
    await open('auto=ridge&lvl=52&flags=' + F9 + '&q=1');
    await ev(() => { const pl = window.__G.player; pl.hpMax = pl.hp = 1e9; window.__G.hero.quest = 57; setInterval(() => { const q = window.__G.player; if (q && !q.dead) q.hp = q.hpMax; }, 50); });
    const p = await ev(() => window.__G.zone.L.spots.sieves[0]);
    let s = await ev(() => ({ learnt: window.__G.hero.names.learnt.includes('asta'), n: window.__G.zone.act9.sieves.length }));
    beat('before a sieve is hung the ninth Name is not known', !s.learnt && s.n >= 2, s);
    await at(p.x, p.z + 1.2, 400);
    await pg.waitForFunction(([x, z]) => window.__G.actors.filter((a) => a.def?.kalli && !a.dead && !a.dormant && Math.hypot(a.x - x, a.z - z) < 10).length >= 2, [p.x, p.z], { timeout: 60000 }).catch(() => {});
    await ev(([x, z]) => { const G = window.__G; G.player.x = x; G.player.z = z + 1.2; G.player.act = null; window.__act9.USE_DONE.sieve9(G.zone, G.zone.act9.sieves[0]); }, [p.x, p.z]); await gt(0.6);
    s = await ev((k) => { const F = window.__G.hero.flags; return { asta9: !!F.asta9, sv: !!F['sv9_' + k], counting: window.__G.actors.filter((a) => a.counting > 0).length }; }, p.k);
    beat('a sieve hung and counted: asta9, the post is kept', s.asta9 && s.sv && s.counting >= 1, s);
    await pg.waitForFunction(() => window.__G.hero.names?.learnt?.includes('asta'), null, { timeout: 60000 }).catch(() => {});
    s = await ev(() => window.__G.hero.names.learnt);
    beat('the Name is learnt', s.includes('asta'), s);
    await ev(() => { const pl = window.__G.player; pl.dead = false; pl.hpMax = pl.hp = 1e9; });
    // said, her blows are counted: one, two, three
    s = await ev(async () => {
      const G = window.__G, N = await import('/src/game/names7.js'); const r = N.N7say(G.hero, 'asta', 0, { town: true });
      const pl = G.player; pl.n7 ||= N.N7rt(); pl.n7.count = 0;
      const b = G.actors.filter((a) => a.team === 'foe' && !a.dead).sort((p, q) => Math.hypot(p.x - pl.x, p.z - pl.z) - Math.hypot(q.x - pl.x, q.z - pl.z))[0]; b.hpMax = b.hp = 1e9;
      const cs = []; for (let i = 0; i < 6; i++) { window.__act7.damage(pl, b, 100, {}); cs.push(pl.n7.count); }
      return { ok: r.ok, cs, third: pl.n7.thirdT > 0, mods: N.N7mods(G.hero, { third: true }).dmg };
    });
    beat('said: her blows are counted, the third raised', s.ok && s.cs.join() === '1,2,0,1,2,0' && s.third && s.mods === 1.28, s);
    // every sieve of the Ridge
    await ev(() => { const G = window.__G; for (const it of G.zone.act9.sieves) if (!it.used) window.__act9.USE_DONE.sieve9(G.zone, it); }); await gt(1);
    s = await ev(() => ({ all: !!window.__G.hero.flags.sieves9All, n: window.__G.zone.act9.sieves.filter((it) => window.__G.hero.flags['sv9_' + it.k]).length, of: window.__G.zone.act9.sieves.length }));
    beat('every sieve hung: sieves9All', s.all && s.n === s.of, s);
    // the blessing: offered once the act is done, worth a quarter again
    s = await ev(async () => {
      const G = window.__G, S = await import('/src/game/story.js'), St = await import('/src/game/stats.js');
      const c0 = St.computeStats(G.hero).crit;
      G.hero.flags.act9 = true; G.hero.act9 = 0; for (let i = 0; i < 8; i++) G.hero.boons[i] ||= 'x'; G.panel = null;
      const off = S.offerBoons(); await new Promise((r) => setTimeout(r, 600));
      const cards = [...document.querySelectorAll('[data-a^="boon:"]')].map((e) => e.dataset.a), txt = document.querySelector('[data-a="boon:sieve"]')?.innerText || '';
      document.querySelector('[data-a="boon:sieve"]')?.click(); await new Promise((r) => setTimeout(r, 600));
      return { off, cards, txt, boon: G.hero.boons[8], dc: St.computeStats(G.hero).crit - c0 };
    });
    beat('the act\'s blessing: three offered, the one chosen is kept and counts x1.25', s.off && s.cards.length === 3 && s.boon === 'sieve' && s.dc === 6 && /25/.test(s.txt), s);
    await shot('asta-boon');
  },
  async echo9() {
    await open('auto=ridge&lvl=55&flags=' + F9 + ',fire9_1,break9_1,fire9_2,break9_2,fire9_3,break9_3,mandraRest,crack1,crack2,crack3,chiefRest,dark9,act9&q=1&nopacks');
    await ev(() => { const pl = window.__G.player; pl.hpMax = pl.hp = 1e9; window.__G.hero.quest = 63; });
    let e = await ev(() => { const it = window.__G.zone.interact.find((i) => i.kind === 'echo'); return it ? { x: it.x, z: it.z, boss: it.boss } : null; });
    beat('after the act: an echo by the High Fire', e?.boss === 'mandra', e);
    await at(e.x + 1, e.z + 1, 400); await use('echo');
    await pg.waitForFunction(() => window.__G.actors.find((a) => a.kind === 'mandra' && a.echo)?.awake, null, { timeout: 90000 }).catch(() => {}); await gt(0.5);
    let s = await ev(() => { const G = window.__G, b = G.actors.find((a) => a.kind === 'mandra' && a.echo), it = G.zone.act9.high; return { boss: !!b, awake: !!b?.awake, st: it.st, used: it.used }; });
    beat('Mandrakoukos\'s echo rises; the High Fire is cold again and can be lit', s.boss && s.awake && s.st === 0 && !s.used, s);
    await shot('echo-mandra');
    const h = await ev(() => window.__G.zone.L.spots.hearth);
    await at(h.x - 2.2, h.z + 0.5, 300); await use('high9'); await gt(1.4);
    s = await ev(() => window.__G.zone.act9.high.st);
    beat('lit by hand in the echo\'s fight', s === 1, { st: s });
    await ev(() => { const G = window.__G, b = G.actors.find((a) => a.kind === 'mandra' && a.echo); window.__m = b; window.__act7.damage(G.player, b, b.hp * 2, {}); }); await gt(5);
    s = await ev(() => { const G = window.__G, it = G.zone.act9.high; return { dead: !!window.__m.dead, leave: !!window.__m.leave, st: it.st, q: G.hero.quest, echoK: G.zone.act9.echoK ?? null, fought: !!G.zone.interact.find((i) => i.kind === 'echo')?.fought }; });
    beat('the echo falls: the fire burns as the act left it, the story untouched', s.dead && !s.leave && s.st === 2 && s.q === 63 && !s.echoK && s.fought, s);
    // the Lame Chief's
    await open('auto=hollow&lvl=55&flags=' + F9 + ',fire9_1,break9_1,fire9_2,break9_2,fire9_3,break9_3,mandraRest,crack1,crack2,crack3,chiefRest,dark9,act9&q=1&nopacks');
    await ev(() => { const pl = window.__G.player; pl.hpMax = pl.hp = 1e9; window.__G.hero.quest = 63; });
    e = await ev(() => { const it = window.__G.zone.interact.find((i) => i.kind === 'echo'); return it ? { x: it.x, z: it.z, boss: it.boss } : null; });
    s = await ev(() => { const A = window.__G.zone.act9; return { pits: A.pits.map((p) => p.covered), great: A.great.covered, boss: window.__G.actors.some((a) => a.kind === 'chief') }; });
    beat('after the act: an echo in the Sawpit, dark and empty', e?.boss === 'chief' && s.pits.every(Boolean) && s.great && !s.boss, { e, ...s });
    await at(e.x + 1, e.z + 1, 400); await use('echo');
    await pg.waitForFunction(() => window.__G.actors.find((a) => a.kind === 'chief' && a.echo)?.awake, null, { timeout: 90000 }).catch(() => {}); await gt(0.5);
    s = await ev(() => { const G = window.__G, A = G.zone.act9, b = G.actors.find((a) => a.kind === 'chief' && a.echo); return { awake: !!b?.awake, pits: A.pits.map((p) => p.covered), used: A.pits.map((p) => p.used), great: A.great.covered, gused: A.great.used }; });
    beat('the Chief\'s echo rises; the cracks are open again, the pits to the hand, the great one not yet', s.awake && s.pits.every((c) => !c) && s.used.every((u) => !u) && !s.great && s.gused, s);
    await shot('echo-chief');
    await ev(() => { const G = window.__G, b = G.actors.find((a) => a.kind === 'chief' && a.echo); window.__m = b; window.__act7.damage(G.player, b, b.hp * 2, {}); });
    await pg.waitForFunction(() => window.__m.floored, null, { timeout: 60000 }).catch(() => {}); await gt(0.3);
    s = await ev(() => ({ floored: !!window.__m.floored, dead: !!window.__m.dead, gused: window.__G.zone.act9.great.used, bare: !!window.__G.great9Bare }));
    beat('at his floor the great crack is bare; the quest is not', s.floored && !s.dead && !s.gused && !s.bare, s);
    await ev(() => { const G = window.__G; window.__act9.USE_DONE.great9(G.zone, G.zone.act9.great); }); await gt(5);
    s = await ev(() => { const G = window.__G, A = G.zone.act9; return { dead: !!window.__m.dead, pits: A.pits.map((p) => p.covered), great: A.great.covered, q: G.hero.quest, cradle: A.cradle?.used, echoK: A.echoK ?? null }; });
    beat('covered by hand: the echo sits down, the Sawpit dark again, the story untouched', s.dead && s.pits.every(Boolean) && s.great && s.q === 63 && s.cradle && !s.echoK, s);
  },
  async look() {
    await open('auto=ridge&lvl=52&flags=' + F9 + '&q=1&nopacks');
    const S = await ev(() => { const S = window.__G.zone.L.spots; return { fires: S.fires, sieves: S.sieves, arena: S.arena, hole: S.hole, b: S.boulders[4] }; });
    await shot('ridge-camp');
    await at(S.fires[0].x - 2, S.fires[0].z + 1); await shot('ridge-fire1');
    await at(S.sieves[0].x, S.sieves[0].z + 2); await shot('ridge-sieve');
    await at(S.arena.x, S.arena.z + 5); await shot('ridge-arena');
    await at(S.hole.x, S.hole.z + 1); await shot('ridge-hole');
    await open('auto=hollow&lvl=55&flags=' + F9 + '&q=1&nopacks');
    const H = await ev(() => { const S = window.__G.zone.L.spots; return { cracks: S.cracks, arena: S.arena, roots: S.roots, sieves: S.sieves }; });
    await shot('hollow-foot');
    await at(H.cracks[0].x - 3, H.cracks[0].z + 2); await shot('hollow-crack1');
    await at(H.arena.x, H.arena.z - 5); await shot('hollow-sawpit');
    await at(H.arena.x, H.arena.z + 9); await shot('hollow-root');
  }
};
try { await T[name](); } catch (e) { beat('ran to its end', false, { error: String(e).slice(0, 300) }); }
const fatal = await ev(() => document.querySelector('#fatal')?.textContent || '').catch(() => '');
beat('no error on the page', !errs.length && !fatal, errs.length || fatal ? { errs: errs.slice(0, 3), fatal } : undefined);
console.log(name + ' ' + JSON.stringify({ pass: beats.every((b) => b.ok), failed: beats.filter((b) => !b.ok).map((b) => b.b) }));
for (const b of beats) console.log((b.ok ? 'OK ' : 'XX ') + b.b + (b.info ? ' ' + JSON.stringify(b.info) : ''));
await browser.close();
process.exit(beats.every((b) => b.ok) ? 0 : 1);
