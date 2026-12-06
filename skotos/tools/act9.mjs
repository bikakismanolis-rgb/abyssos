// Act IX's browser tests (Playwright, headless): BASE=http://localhost:5311/ node tools/act9.mjs <name> [outdir]
//   fire   a peak fire lit and walled by hand, its ring, the lee, the gust's drift and the Cold
//   sieve  a sieve hung by a pack: the host counts, stands still, and goes on after
//   look   pictures of both zones at their named spots (no checks but "no error on the page")
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const [, , name = 'look', out = '/tmp/act9'] = process.argv, BASE = process.env.BASE || 'http://localhost:5311/';
require('node:fs').mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const pg = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
pg.on('console', (m) => { if (m.type() === 'error' && !/GL Driver|WebGL/.test(m.text())) errs.push('console: ' + m.text().slice(0, 200)); });
const open = async (q) => { await pg.goto(BASE + '?' + q, { waitUntil: 'load' }); await pg.waitForFunction(() => window.__ready, null, { timeout: 90000 }); await pg.waitForTimeout(1200); await pg.evaluate(async () => { const H = await import('/src/ui/hud.js'); clearInterval(window.__dlg); window.__dlg = setInterval(() => { try { if (H.dialogOpen()) H.advanceDialog(); } catch (e) {} }, 250); clearInterval(window.__imm); window.__imm = setInterval(() => { const pl = window.__G?.player; if (window.__immortal && pl && !pl.dead && pl.hp < pl.hpMax * 0.5) pl.hp = pl.hpMax; }, 50); }); };
const ev = (f, a) => pg.evaluate(f, a);
const beats = [], beat = (b, ok, info) => beats.push({ b, ok: !!ok, ...(info ? { info } : {}) });
const F9 = 'act7,act8';
// set her down at (x, z) and wait for the camera
const at = async (x, z, ms = 900) => { await ev(([x, z]) => { const G = window.__G, p = G.zone.map.nearestFloor(x, z, 5) || { x, z }; G.player.x = p.x; G.player.z = p.z; }, [x, z]); await pg.waitForTimeout(ms); };
// wait s seconds of the game's own clock (the headless page runs slower than the wall)
const gt = async (s) => { const t0 = await ev(() => window.__G.time); await pg.waitForFunction(([t0, s]) => window.__G.time >= t0 + s, [t0, s], { timeout: 180000, polling: 100 }); };
const shot = (n) => pg.screenshot({ path: out + '/' + n + '.png' });
const use = (kind, k) => ev(([kind, k]) => { const G = window.__G, it = G.zone.interact.find((i) => i.kind === kind && i.k === k); G.player.act = null; it.use(); return !!it; }, [kind, k]);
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
    await ev(() => { const pl = window.__G.player; pl.hpMax = pl.hp = 1e9; });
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
