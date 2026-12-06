// Act IX's browser tests (Playwright, headless): BASE=http://localhost:5311/ node tools/act9.mjs <name> [outdir]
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
const shot = (n) => pg.screenshot({ path: out + '/' + n + '.png' });
const T = {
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
