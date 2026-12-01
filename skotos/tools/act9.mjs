// Act IX's browser tests (Playwright, headless): BASE=http://localhost:5311/ node tools/act9.mjs <name> [outdir]
//   folds    the Winter Folds load: twelve huts, three great, their hearths banked, the packs fight, the καλικάντζαροι
//            in their coats; no error; pictures
//   burrows  the Burrows load: three cracks open and lit, three coils shut on the map, the Great Crack; pictures
//   road     the Shepherds' Path is in Whitecliff from the hook on (absent before), takes her to the Folds and back; the
//            Great Hole is shut until the Lame One has run, then takes her down to the Burrows and back up
//   raid     Hold till the Crow: a great hearth woken starts a raid from its holes; a καλικάντζαρος left at the hearth
//            snuffs it (banked again); woken again and held, the rooster crows, they flee, the flag, the doorway's glow
//   seeds    a sack burst by a blow: the καλικάντζαροι in its ring sit and count, are hit x1.3, stand up after
//   lids     the three cracks lidded by hand: each cave dark, its καλικάντζαροι asleep, its coil gone and its way open
//   lame     the Lame One: held back until the three great fires hold; the roosters wake at 66% and 33%; a crow makes
//            him cower; at his floor the third rooster; its crow is dawn and he dives into the Great Hole (lameRun)
//   stoicheio the Stoicheio: held back until the three cracks are lidded; side cracks lidded slow it; at its floor the
//            Great Crack is bare; lidded by hand it sleeps (stoicheioRest)
//   play9    the whole act with its story on, from the hook to the act's panel
//   echo9    after the act: the two echoes rise, fight, fade; their legendaries
//   twelve   the Twelve Fires: the nine small huts' raids held; all twelve, twelve9 and the blessing x1.25
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const [, , name = 'folds', out = (process.env.TMP || process.env.TEMP || '/tmp') + '/act9'] = process.argv, BASE = process.env.BASE || 'http://localhost:5311/';
require('node:fs').mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const pg = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
const open = async (q) => { await pg.goto(BASE + '?' + q, { waitUntil: 'load' }); await pg.waitForFunction(() => window.__ready, null, { timeout: 120000 }); const want = (/auto=(\w+)/.exec(q) || [])[1]; await pg.waitForFunction((w) => window.__G?.zone && window.__G.player && (!w || window.__G.zone.id === w), want, { timeout: 120000 }); await pg.waitForTimeout(1200); await pg.evaluate(async () => { const H = await import('/src/ui/hud.js'); clearInterval(window.__dlg); window.__dlg = setInterval(() => { try { if (H.dialogOpen()) H.advanceDialog(); } catch (e) {} }, 250); clearInterval(window.__imm); window.__imm = setInterval(() => { const pl = window.__G?.player; if (window.__immortal && pl && !pl.dead && pl.hp < pl.hpMax * 0.5) pl.hp = pl.hpMax; }, 50); }); };
const ev = (f, a) => pg.evaluate(f, a);
const beats = [], beat = (b, ok, info) => beats.push({ b, ok: !!ok, ...(info ? { info } : {}) });
const until = async (f, a, ms = 60000, step = 250) => { const t0 = Date.now(); for (;;) { const r = await ev(f, a).catch(() => null); if (r) return r; if (Date.now() - t0 > ms) return null; await pg.waitForTimeout(step); } };
const travel = async (to) => { await until((to) => window.__G.zone?.id === to, to, 90000); await pg.waitForTimeout(1500); };
const F8 = 'act7,act8,aithonRest,ember1,ember2,ember3,bank1,bank2,bank3,ragnaRest,flameWoken,call8,home8';
const T = {
  async folds() {
    await open('auto=folds&lvl=52&flags=' + F8 + ',call9,lids9&quest=58&q=1');
    const z0 = await ev(() => { const z = window.__G.zone, S = z.L.spots; return { id: z.id, huts: S.huts.length, greats: S.huts.filter((h) => h.great).length, hearths: z.act9.hearths.length, banked: z.act9.hearths.every((h) => !h.awake && !h.mesh?.userData.lit), sacks: z.act9.sacks.filter((s) => s.a && !s.a.dead).length, holes: S.holes.length, props: !!z.lvl.act9?.huts?.length, ex: z.interact.filter((i) => i.kind === 'exit').map((i) => i.to) }; });
    beat('the Winter Folds: twelve huts, three great, every hearth banked', z0.id === 'folds' && z0.huts === 12 && z0.greats === 3 && z0.hearths === 12 && z0.banked && z0.props, z0);
    beat('the sacks of seed stand, the holes are dug, the exits are there (town, the Great Hole)', z0.sacks >= 10 && z0.holes >= 15 && z0.ex.includes('town') && z0.ex.includes('burrows'), z0);
    await pg.screenshot({ path: out + '/folds-camp.png' });
    // to the first great hut's yard, and look
    await ev(() => { const G = window.__G, it = G.zone.act9.hearths.find((h) => h.great === 1); G.player.x = it.x + 2; G.player.z = it.z + 2; });
    await pg.waitForTimeout(2500); await pg.screenshot({ path: out + '/folds-hut.png' });
    // the packs: walk to the nearest and see who comes
    const p = await ev(() => { const G = window.__G, pk = G.zone.packs.find((q) => q.tag === 'folds') || G.zone.packs[0]; G.player.x = pk.x + 6; G.player.z = pk.z; return pk.tag; });
    await ev(() => { window.__immortal = true; });
    const kinds = await until(() => { const G = window.__G, k = G.actors.filter((a) => a.team === 'foe' && !a.prop && !a.dead).map((a) => a.kind); return k.length ? k : null; }, null, 20000);
    await pg.waitForTimeout(1500); await pg.screenshot({ path: out + '/folds-pack.png' });
    beat('a pack of the Folds wakes: καλικάντζαροι', !!kinds && kinds.some((k) => k.startsWith('kalik') || k === 'lykokantz'), { tag: p, kinds });
  },
  async burrows() {
    await open('auto=burrows&lvl=55&flags=' + F8 + ',call9,lids9,fold1,fold2,fold3,lameRun&quest=61&q=1');
    const z0 = await ev(() => { const z = window.__G.zone, S = z.L.spots, m = z.map; return { id: z.id, cracks: z.act9.cracks.length, open: z.act9.cracks.every((c) => !c.used && c.mesh?.userData.light?.visible), coils: S.coils.map((c) => c.cells.every(([x, zz]) => !m.walkable(x + 0.5, zz + 0.5))), great: !!z.act9.great, sides: z.act9.sides.length, dark: z.act9.dark }; });
    beat('the Burrows: three cracks open and lit, the Great Crack and three side cracks', z0.id === 'burrows' && z0.cracks === 3 && z0.open && z0.great && z0.sides === 3, z0);
    beat('the three coils shut their passages', z0.coils.length === 3 && z0.coils.every(Boolean), z0);
    await pg.screenshot({ path: out + '/burrows-foot.png' });
    await ev(() => { const G = window.__G, c = G.zone.act9.cracks[0]; G.player.x = c.x + 3; G.player.z = c.z + 2; });
    await pg.waitForTimeout(3000); await pg.screenshot({ path: out + '/burrows-crack.png' });
    await ev(() => { const G = window.__G, A = G.zone.L.spots.arena; G.player.x = A.x; G.player.z = A.z - 8; });
    await pg.waitForTimeout(2500); await pg.screenshot({ path: out + '/burrows-arena.png' });
  },
  async road() {
    await open('auto=town&lvl=52&flags=' + F8 + '&quest=55&q=1');
    beat('no Shepherds\' Path before the hook', !(await ev(() => window.__G.zone.interact.some((i) => i.to === 'folds'))));
    await open('auto=town&lvl=52&flags=' + F8 + ',call9&quest=57&q=1');
    const has = await ev(() => !!window.__G.zone.interact.find((i) => i.to === 'folds'));
    beat('the Shepherds\' Path is there from the hook', has);
    await ev(() => window.__G.zone.interact.find((i) => i.to === 'folds').use());
    await travel('folds');
    beat('it takes her to the Winter Folds', (await ev(() => window.__G.zone.id)) === 'folds');
    const shut = await ev(() => { const G = window.__G, it = G.zone.interact.find((i) => i.to === 'burrows'); it.use(); return G.zone.id; });
    await pg.waitForTimeout(2500);
    beat('the Great Hole is shut while the Lame One has not run', shut === 'folds' && (await ev(() => window.__G.zone.id)) === 'folds');
    await ev(() => { window.__G.hero.flags.lameRun = true; window.__G.zone.interact.find((i) => i.to === 'burrows').use(); });
    await travel('burrows');
    beat('then it takes her down to the Burrows', (await ev(() => window.__G.zone.id)) === 'burrows');
    await ev(() => window.__G.zone.interact.find((i) => i.kind === 'exit' && i.to === 'folds').use());
    await travel('folds');
    const at = await ev(() => { const G = window.__G, h = G.zone.L.spots.greatHole; return Math.hypot(G.player.x - h.x, G.player.z - h.z); });
    beat('and back up, by the Great Hole', at < 6, { at });
    await ev(() => window.__G.zone.interact.find((i) => i.kind === 'exit' && i.to === 'town').use());
    await travel('town');
    beat('and home to Whitecliff by the path', await ev(() => window.__G.zone.id === 'town'));
  }
};
try { await T[name](); } catch (e) { beat('ran to its end', false, { error: String(e).slice(0, 400) }); }
const fatal = await ev(() => document.querySelector('#fatal')?.textContent || '').catch(() => '');
beat('no error on the page', !errs.length && !fatal, errs.length || fatal ? { errs: errs.slice(0, 3), fatal } : undefined);
console.log(name + ' ' + JSON.stringify({ pass: beats.every((b) => b.ok), failed: beats.filter((b) => !b.ok).map((b) => b.b) }));
for (const b of beats) console.log((b.ok ? 'OK ' : 'XX ') + b.b + (b.info ? ' ' + JSON.stringify(b.info) : ''));
await browser.close();
process.exit(beats.every((b) => b.ok) ? 0 : 1);
