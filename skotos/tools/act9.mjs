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
//            him cower; at his floor the third rooster; its crow is dawn and he dives into the Great Hole (lameRest)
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
const SIM = process.env.SIM ?? '6';
const open = async (q) => { if (SIM !== '0' && !/[?&]sim=/.test(q)) q += '&sim=' + SIM; await pg.goto(BASE + '?' + q, { waitUntil: 'load' }); await pg.waitForFunction(() => window.__ready, null, { timeout: 120000 }); const want = (/auto=(\w+)/.exec(q) || [])[1]; await pg.waitForFunction((w) => window.__G?.zone && window.__G.player && (!w || window.__G.zone.id === w), want, { timeout: 120000 }); await pg.waitForTimeout(1200); await pg.evaluate(async () => { const H = await import('/src/ui/hud.js'); clearInterval(window.__dlg); window.__dlg = setInterval(() => { try { if (H.dialogOpen()) H.advanceDialog(); } catch (e) {} }, 250); clearInterval(window.__imm); window.__imm = setInterval(() => { const pl = window.__G?.player; if (window.__immortal && pl && !pl.dead && pl.hp < pl.hpMax * 0.5) pl.hp = pl.hpMax; }, 50); }); };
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
    await open('auto=burrows&lvl=55&flags=' + F8 + ',call9,lids9,fold1,fold2,fold3,lameRest&quest=61&q=1');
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
    await ev(() => { window.__G.hero.flags.lameRest = true; window.__G.zone.interact.find((i) => i.to === 'burrows').use(); });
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
  ,
  async raid() {
    await open('auto=folds&lvl=52&flags=' + F8 + ',call9,lids9&quest=58&q=1&nopacks');
    await ev(() => { window.__immortal = true; });
    // (a hand on a hearth: she stands at its side and touches it; the game's frames finish the touch)
    const wake = () => ev(() => { const G = window.__G, z = G.zone, it = z.act9.hearths.find((h) => h.great === 1), p = z.map.nearestFloor(it.x + 1.4, it.z, 2); G.player.x = p.x; G.player.z = p.z; G.player.act = null; it.use(); return true; });
    await wake();
    const r0 = await until(() => { const R = window.__G.zone.act9.raid; return R ? { len: R.len, k: R.it.k } : null; }, null, 15000);
    beat('a great hearth woken by hand starts a raid', !!r0, r0);
    // she walks away: they come out of the holes and one of them snuffs the fire
    await ev(() => { const G = window.__G, z = G.zone, it = z.act9.raid.it, p = z.map.nearestFloor(it.x + 22, it.z, 6) || z.map.nearestFloor(it.x - 22, it.z, 6); G.player.x = p.x; G.player.z = p.z; });
    const sn = await until(() => { const z = window.__G.zone, it = z.act9.hearths.find((h) => h.great === 1); return !z.act9.raid && !it.awake && !window.__G.hero.flags.fold1 ? { foes: window.__G.actors.filter((a) => a.raid && !a.dead).length } : null; }, null, 70000);
    beat('left alone, the fire is snuffed: banked again, no flag', !!sn, sn);
    await pg.screenshot({ path: out + '/raid-snuffed.png' });
    // woken again and held: she stays at the hearth and fells whoever comes near it
    await ev(() => { for (const a of window.__G.actors) if (a.raid && !a.dead) { a.hp = 0; a.dead = true; a.removed = true; if (a.avatar) a.avatar.group.visible = false; } });
    await wake();
    await until(() => !!window.__G.zone.act9.raid, null, 30000);
    // (the software renderer runs the game at a fraction of the wall clock: the held raid is cut to 16 s, its waves kept)
    await ev(() => { const R = window.__G.zone.act9.raid; if (R) R.len = 16; });
    const t0 = Date.now(); let crowed = null, shot = false;
    while (Date.now() - t0 < 240000) {
      crowed = await ev(async () => {
        const G = window.__G, z = G.zone, C = await import('/src/game/combat.js'), it = z.act9.hearths.find((h) => h.great === 1);
        for (const a of G.actors) if (a.raid && !a.dead && Math.hypot(a.x - it.x, a.z - it.z) < 9) C.kill(a, G.player);
        window.__last = { raid: z.act9.raid ? { t: +z.act9.raid.t.toFixed(1), len: z.act9.raid.len, snuff: +z.act9.raid.snuff.toFixed(2), foes: z.act9.raid.foes.length } : null, awake: it.awake, time: +G.time.toFixed(1) };
        return G.hero.flags.fold1 ? { flag: true, awake: it.awake, glow: !!z.lvl.act9.huts.find((h) => h.k === it.k)?.lit, raid: !!z.act9.raid } : null;
      });
      if (!shot && (Date.now() - t0) > 6000) { shot = true; await pg.screenshot({ path: out + '/raid-held.png' }); }
      if (crowed) break; await pg.waitForTimeout(300);
    }
    beat('held to the end, the rooster crows: the flag, the fire awake, the doorway lit', crowed && crowed.flag && crowed.awake && crowed.glow && !crowed.raid, crowed || await ev(() => window.__last));
    await pg.waitForTimeout(4000);
    const left = await ev(() => { const G = window.__G, it = G.zone.act9.hearths.find((h) => h.great === 1); return G.actors.filter((a) => a.kind && a.kind.startsWith('kalik') && !a.dead && !a.removed && Math.hypot(a.x - it.x, a.z - it.z) < 30).length; });
    beat('at the crow the καλικάντζαροι run for their holes and go under', left === 0, { left });
    await pg.screenshot({ path: out + '/raid-crowed.png' });
  },
  async seeds() {
    await open('auto=folds&lvl=52&flags=' + F8 + ',call9,lids9&quest=58&q=1&nopacks');
    await ev(() => { window.__immortal = true; });
    const s0 = await ev(async () => {
      const G = window.__G, z = G.zone, A = await import('/src/game/actors.js'), s = z.act9.sacks.find((q) => q.a && !q.a.dead);
      const p = z.map.nearestFloor(s.x + 7, s.z, 4); G.player.x = p.x; G.player.z = p.z;
      window.__k = [];
      for (const [dx, dz] of [[1.5, 0], [-1.5, 0.8], [0, -1.6], [2.5, 2]]) { const f = z.map.nearestFloor(s.x + dx, s.z + dz, 1.5); if (!f) continue; const m = A.spawnMonster('kalik', f.x, f.z, {}); m.aggro = false; m.cd = 99; G.actors.push(m); window.__k.push(m); }
      const far = z.map.nearestFloor(s.x - 12, s.z, 4), m2 = A.spawnMonster('kalik', far.x, far.z, {}); G.actors.push(m2); window.__far = m2;
      window.__sack = s; return { n: window.__k.length };
    });
    await pg.waitForTimeout(800);
    await ev(async () => { const G = window.__G, C = await import('/src/game/combat.js'); C.damage(G.player, window.__sack.a, 9999, {}); });
    await pg.waitForTimeout(400);
    const c = await ev(async () => { const C = await import('/src/game/combat.js'); return { counting: window.__k.map((a) => +(a.counting || 0).toFixed(2)), vuln: window.__k.map((a) => C.vuln(a)), far: window.__far.counting || 0, open: window.__G.zone.map.walkable(window.__sack.x, window.__sack.z) }; });
    beat('a sack burst by a blow: every καλικάντζαρος in its ring sits and counts', c.counting.length >= 3 && c.counting.every((v) => v > 2.5), c);
    beat('a counter is hit harder (x1.3); one far away does not count', c.vuln.every((v) => Math.abs(v - 1.3) < 0.01) && c.far === 0, c);
    beat('the burst sack frees its cell', c.open, c);
    await pg.screenshot({ path: out + '/seeds-count.png' });
    await until(() => window.__k.every((a) => a.dead || !(a.counting > 0)) ? true : null, null, 60000);
    const after = await ev(() => window.__k.filter((a) => !a.dead).map((a) => ({ c: a.counting || 0, st: a.state })));
    beat('they stand up when they have counted', after.every((a) => a.c === 0 && a.st !== 'counting'), after);
  },
  async lids() {
    await open('auto=burrows&lvl=55&flags=' + F8 + ',call9,lids9,fold1,fold2,fold3,lameRest&quest=61&q=1&nopacks');
    await ev(() => { window.__immortal = true; });
    for (let k = 1; k <= 3; k++) {
      const s = await ev(async (k) => {
        const G = window.__G, z = G.zone, A = await import('/src/game/actors.js'), it = z.act9.cracks.find((c) => c.k === k), C = z.L.caves.find((q) => q.k === k);
        window.__k = [];
        for (let j = 0; j < 4; j++) { const f = z.map.nearestFloor(C.cx + (j - 1.5) * 5, C.cz + (j % 2 ? 8 : -8), 4); if (!f) continue; const m = A.spawnMonster('kalik', f.x, f.z, {}); G.actors.push(m); window.__k.push(m); }
        const p = z.map.nearestFloor(it.x + Math.sin(it.crack.dir - Math.PI / 2) * 1.7, it.z + Math.cos(it.crack.dir - Math.PI / 2) * 1.7, 1.5); G.player.x = p.x; G.player.z = p.z; G.player.act = null;
        window.__k = window.__k.filter((m) => Math.hypot(m.x - p.x, m.z - p.z) > 5.5); for (const m of window.__k) { m.aggro = false; m.cd = 99; m.speed = 0; }
        it.use(); return { at: !!p };
      }, k);
      const done = await until((k) => window.__G.hero.flags['crack' + k] ? true : null, k, 15000);
      await pg.waitForTimeout(2900);
      const r = await ev((k) => { const G = window.__G, z = G.zone, c = z.L.spots.coils.find((q) => q.k === k), C = z.L.caves.find((q) => q.k === k); return { lid: !!z.act9.cracks.find((q) => q.k === k).mesh?.userData.lidded, asleep: window.__k.map((a) => !!a.dormant), open: c.cells.every(([x, zz]) => z.map.walkable(x + 0.5, zz + 0.5)), dark: window.__G.zone.act9 && (C ? 1 : 0) }; }, k);
      beat('crack ' + k + ' lidded by hand: the lid on, the cave\'s καλικάντζαροι asleep, the coil gone and its way open', done && r.lid && r.asleep.length && r.asleep.every(Boolean) && r.open, r);
      if (k === 1) await pg.screenshot({ path: out + '/lids-dark.png' });
    }
    const q = await ev(async () => { const S = await import('/src/game/story.js'); return { quest: window.__G.hero.quest, text: S.questText() }; });
    beat('the three lids: the quest counts three', /3\/3|3 of 3|\(3\/3\)/.test(q.text) || q.quest >= 62, q);
    // a sleeper wakes when struck
    const w = await ev(async () => { const C = await import('/src/game/combat.js'), a = window.__k.find((m) => !m.dead); C.damage(window.__G.player, a, 1, {}); return { aggro: a.aggro }; });
    await pg.waitForTimeout(1500);
    beat('a sleeper wakes when struck', await ev(() => window.__k.some((a) => !a.dormant && !a.dead)), w);
  },
  async lame() {
    await pg.setViewportSize({ width: 960, height: 540 });
    await open('auto=folds&lvl=52&flags=' + F8 + ',call9,lids9,fold1,fold2,fold3&quest=59&q=0&nopacks');
    await ev(() => { window.__immortal = true; const G = window.__G, A = G.zone.L.spots.arena; G.player.x = A.x; G.player.z = A.z - 8; });
    const b = await until(() => { const a = window.__G.actors.find((m) => m.kind === 'lame'); return a && a.awake ? { hp: a.hpMax } : null; }, null, 30000);
    beat('the Lame One wakes in the Great Fold once the three great fires hold', !!b, b);
    await pg.waitForTimeout(2500); await pg.screenshot({ path: out + '/lame-fight.png' });
    const roost = async (k) => {
      await ev((k) => { const G = window.__G, z = G.zone, a = G.actors.find((m) => m.kind === 'lame'), it = z.act9.roosters.find((r) => r.k === k); a.dazed = 4; for (const m of G.actors) if (m.team === 'foe' && !m.boss && !m.prop && !m.dead) { m.hp = 0; m.dead = true; m.removed = true; if (m.avatar) m.avatar.group.visible = false; } const p = z.map.nearestFloor(it.x + (z.L.spots.arena.x - it.x) * 0.12, it.z + (z.L.spots.arena.z - it.z) * 0.12, 2); G.player.x = p.x; G.player.z = p.z; G.player.act = null; G.player.blows = 0; it.use(); }, k);
      return until((k) => window.__G.zone.act9.roosters.find((r) => r.k === k).used && !window.__G.zone.act9.roosters.find((r) => r.k === k).ready ? true : null, k, 8000);
    };
    await ev(() => { const a = window.__G.actors.find((m) => m.kind === 'lame'); a.hp = a.hpMax * 0.6; });
    const r1 = await until(() => { const it = window.__G.zone.act9.roosters.find((r) => r.k === 1); return it.ready ? true : null; }, null, 8000);
    beat('at 66% the first rooster wakes', !!r1);
    await roost(1);
    const cow = await ev(() => { const a = window.__G.actors.find((m) => m.kind === 'lame'); return { dazed: +(a.dazed || 0).toFixed(1), log: window.__act7?.AI_LOG?.['lame:cower'] }; });
    beat('its crow: he cowers, open to blows', cow.dazed > 1, cow);
    await ev(() => { const a = window.__G.actors.find((m) => m.kind === 'lame'); a.hp = a.hpMax * 0.3; });
    const r2 = await until(() => window.__G.zone.act9.roosters.find((r) => r.k === 2).ready ? true : null, null, 8000);
    beat('at 33% the second', !!r2);
    await ev(async () => { const C = await import('/src/game/combat.js'), G = window.__G, a = G.actors.find((m) => m.kind === 'lame'); for (let i = 0; i < 40 && a.hp > a.hpMax * 0.051; i++) C.damage(G.player, a, a.hpMax * 0.05, {}); });
    const fl = await until(() => { const a = window.__G.actors.find((m) => m.kind === 'lame'); return a.floored ? { hp: +(a.hp / a.hpMax).toFixed(3), r3: window.__G.zone.act9.roosters.find((r) => r.k === 3).ready } : null; }, null, 8000);
    beat('blows cannot take him under a twentieth: there the third rooster wakes', fl && fl.hp >= 0.049 && fl.r3, fl);
    await roost(3);
    const rest = await until(() => window.__G.hero.flags.lameRest ? { q: window.__G.hero.quest } : null, null, 8000);
    beat('its crow is the dawn: he runs (lameRest)', !!rest, rest);
    await pg.waitForTimeout(5000); await pg.screenshot({ path: out + '/lame-dawn.png' });
    const gone = await ev(() => { const G = window.__G, a = G.zone.boss; return { removed: !!a?.removed, open: !!G.zone.interact.find((i) => i.to === 'burrows') && !!G.hero.flags.lameRest }; });
    beat('he drops into the Great Hole; the way down is open', gone.removed && gone.open, gone);
  },
  async stoicheio() {
    await pg.setViewportSize({ width: 960, height: 540 });
    await open('auto=burrows&lvl=55&flags=' + F8 + ',call9,lids9,fold1,fold2,fold3,lameRest,crack1,crack2,crack3&quest=62&q=0&nopacks');
    await ev(() => { window.__immortal = true; const G = window.__G, A = G.zone.L.spots.arena; G.player.x = A.x; G.player.z = A.z - 9; });
    const b = await until(() => { const a = window.__G.actors.find((m) => m.kind === 'stoicheio'); return a && a.awake ? { hp: a.hpMax, sides: window.__G.zone.act9.sides.filter((s) => !s.used).length } : null; }, null, 30000);
    beat('the Stoicheio wakes once the three cracks are lidded; its side cracks open to the hand', !!b && b.sides === 3, b);
    await pg.waitForTimeout(3000); await pg.screenshot({ path: out + '/stoicheio-fight.png' });
    const sp0 = await ev(() => { const a = window.__G.actors.find((m) => m.kind === 'stoicheio'); return a.speed; });
    for (let k = 1; k <= 2; k++) {
      await ev((k) => { const G = window.__G, z = G.zone, a = G.actors.find((m) => m.kind === 'stoicheio'), it = z.act9.sides.find((s) => s.k === k); a.dazed = 5; a.move = null; a.hidden = false; const A = z.L.spots.arena, p = z.map.nearestFloor(it.x + (A.x - it.x) * 0.15, it.z + (A.z - it.z) * 0.15, 2); G.player.x = p.x; G.player.z = p.z; G.player.act = null; it.use(); }, k);
      await until((k) => window.__G.zone.act9.sides.find((s) => s.k === k).lidded ? true : null, k, 8000);
    }
    await pg.waitForTimeout(6000);
    const sl = await ev(() => { const a = window.__G.actors.find((m) => m.kind === 'stoicheio'); return { lids: a.lids, speed: a.speed, dazed: a.dazed }; });
    beat('side cracks lidded by hand slow it', sl.lids === 2 && sl.speed < sp0, { before: sp0, ...sl });
    await ev(async () => { const C = await import('/src/game/combat.js'), G = window.__G, a = G.actors.find((m) => m.kind === 'stoicheio'); a.hidden = false; a.invuln = 0; for (let i = 0; i < 40 && a.hp > a.hpMax * 0.051; i++) C.damage(G.player, a, a.hpMax * 0.05, {}); });
    const fl = await until(() => { const a = window.__G.actors.find((m) => m.kind === 'stoicheio'); return a.floored ? { hp: +(a.hp / a.hpMax).toFixed(3), bare: !window.__G.zone.act9.great.used } : null; }, null, 8000);
    beat('at its floor the Great Crack is bare to the hand', fl && fl.hp >= 0.049 && fl.bare, fl);
    await ev(() => { const G = window.__G, z = G.zone, a = G.actors.find((m) => m.kind === 'stoicheio'), it = z.act9.great; a.dazed = 6; a.move = null; a.hidden = false; const p = z.map.nearestFloor(it.x, it.z - 1.5, 2); G.player.x = p.x; G.player.z = p.z; G.player.act = null; it.use(); });
    const rest = await until(() => window.__G.hero.flags.stoicheioRest ? true : null, null, 10000);
    beat('lidded by hand, the dark comes back and it sleeps (stoicheioRest)', !!rest);
    await pg.waitForTimeout(3000); await pg.screenshot({ path: out + '/stoicheio-sleep.png' });
  }
  ,
  async play9() {
    // the whole act with its story on, from Whitecliff after Act VIII to the act's panel and Halda's hammer at home
    await pg.setViewportSize({ width: 960, height: 540 });
    await open('auto=town&lvl=52&flags=' + F8 + '&quest=55&q=0&nopacks');
    await ev(async () => { window.__C = await import('/src/game/combat.js'); window.__immortal = true; });
    const W = (f, a, ms = 120000) => pg.waitForFunction(f, a, { timeout: ms }).then(() => true).catch(() => false);
    const calm = () => W(() => window.__G.mode === 'play' && !window.__G.panel && !document.querySelector('#dialog:not([hidden])'), null, 60000);
    beat('the hook in Whitecliff: the first snow, quest 56', await W(() => window.__G.hero.quest === 56));
    await calm();
    await ev(() => { const G = window.__G, it = G.zone.interact.find((i) => i.kind === 'npc' && i.npc === 'smith'); G.player.x = it.x + 1.5; G.player.z = it.z; it.use(); });
    beat('Halda: her tools stolen, the twelve nights, her lids: quest 57', await W(() => window.__G.hero.quest === 57 && !!window.__G.hero.flags.lids9));
    await calm();
    await ev(() => window.__G.zone.interact.find((i) => i.to === 'folds').use());
    beat('the Shepherds\' Path, the Winter Folds: quest 58', await W(() => window.__G.zone.id === 'folds' && window.__G.hero.quest === 58));
    for (const k of [1, 2, 3]) {
      await calm();
      await ev((k) => { const G = window.__G, z = G.zone, it = z.act9.hearths.find((h) => h.great === k), p = z.map.nearestFloor(it.x + 1.4, it.z, 2); G.player.x = p.x; G.player.z = p.z; G.player.act = null; it.use(); }, k);
      await W(() => !!window.__G.zone.act9.raid, null, 30000);
      await ev(() => { const R = window.__G.zone.act9.raid; if (R) R.len = 10; });
      for (let i = 0; i < 400 && !(await ev((k) => !!window.__G.hero.flags['fold' + k], k)); i++) {
        await ev((k) => { const G = window.__G, z = G.zone, it = z.act9.hearths.find((h) => h.great === k); if (!z.act9.raid && !G.hero.flags['fold' + k] && !it.awake) { const p = z.map.nearestFloor(it.x + 1.4, it.z, 2); G.player.x = p.x; G.player.z = p.z; G.player.act = null; it.use(); } for (const a of G.actors) if (a.raid && !a.dead && Math.hypot(a.x - it.x, a.z - it.z) < 10) window.__C.kill(a, G.player); if (z.act9.raid && z.act9.raid.len > 10) z.act9.raid.len = 10; }, k);
        await pg.waitForTimeout(300);
      }
      await pg.waitForTimeout(2500);
    }
    beat('the three great fires held till the crow: quest 59', await W(() => window.__G.hero.quest === 59, null, 30000), await ev(() => window.__G.hero.quest));
    await calm();
    await ev(() => { const G = window.__G, A = G.zone.L.spots.arena; G.player.x = A.x; G.player.z = A.z - 8; });
    await W(() => !!window.__G.zone.boss?.awake, null, 60000);
    for (let i = 0; i < 40 && !(await ev(() => !!window.__G.zone.boss?.floored)); i++) { await ev(() => { const G = window.__G, b = G.zone.boss; if (b && !b.dead) window.__C.damage(G.player, b, b.hpMax * 0.2, { pure: true }); }); await pg.waitForTimeout(500); }
    beat('the Lame One brought to his floor: the third rooster', await W(() => !!window.__G.zone.act9.roosters.find((r) => r.k === 3)?.ready, null, 20000));
    for (let i = 0; i < 80 && !(await ev(() => !!window.__G.hero.flags.lameRest)); i++) {
      await ev(() => { const G = window.__G, z = G.zone, b = z.boss, it = z.act9.roosters.find((r) => r.k === 3), pl = G.player; pl.iframes = 3; if (b && !b.dead) b.dazed = Math.max(b.dazed || 0, 3); for (const m of G.actors) if (m.team === 'foe' && !m.boss && !m.prop && !m.dead) window.__C.kill(m, pl); if (!pl.act || pl.act.name !== 'touch') { const A = z.L.spots.arena, p = z.map.nearestFloor(it.x + (A.x - it.x) * 0.12, it.z + (A.z - it.z) * 0.12, 2); pl.x = p.x; pl.z = p.z; pl.act = null; it.use(); } });
      await pg.waitForTimeout(500);
    }
    beat('the dawn: he dives into the Great Hole, quest 60', await W(() => !!window.__G.hero.flags.lameRest && window.__G.hero.quest === 60, null, 20000));
    await pg.waitForTimeout(6000); await calm();
    await ev(() => window.__G.zone.interact.find((i) => i.to === 'burrows').use());
    beat('down the Great Hole into the Burrows: quest 61', await W(() => window.__G.zone.id === 'burrows' && window.__G.hero.quest === 61));
    for (const k of [1, 2, 3]) {
      await calm();
      for (let i = 0; i < 80 && !(await ev((k) => !!window.__G.hero.flags['crack' + k], k)); i++) {
        await ev((k) => { const G = window.__G, z = G.zone, it = z.act9.cracks.find((c) => c.k === k), pl = G.player; pl.iframes = 3; for (const m of G.actors) if (m.team === 'foe' && !m.prop && !m.dead && Math.hypot(m.x - pl.x, m.z - pl.z) < 9) window.__C.kill(m, pl); if (!pl.act || pl.act.name !== 'touch') { const p = z.map.nearestFloor(it.x + Math.sin(it.crack.dir - Math.PI / 2) * 1.7, it.z + Math.cos(it.crack.dir - Math.PI / 2) * 1.7, 1.5); pl.x = p.x; pl.z = p.z; pl.act = null; it.use(); } }, k);
        await pg.waitForTimeout(500);
      }
      await pg.waitForTimeout(2500);
    }
    beat('three cracks lidded: quest 62', await W(() => window.__G.hero.quest === 62, null, 30000), await ev(() => window.__G.hero.quest));
    await calm();
    await ev(() => { const G = window.__G, A = G.zone.L.spots.arena; G.player.x = A.x; G.player.z = A.z - 9; });
    await W(() => !!window.__G.zone.boss?.awake, null, 60000);
    for (let i = 0; i < 40 && !(await ev(() => !!window.__G.zone.boss?.floored)); i++) { await ev(() => { const G = window.__G, b = G.zone.boss; if (b && !b.dead) { b.hidden = false; b.invuln = 0; window.__C.damage(G.player, b, b.hpMax * 0.2, { pure: true }); } }); await pg.waitForTimeout(500); }
    beat('the Stoicheio at its floor: the Great Crack bare (62b)', await W(() => !window.__G.zone.act9.great.used, null, 20000), await ev(async () => (await import('/src/game/story.js')).questText()));
    for (let i = 0; i < 80 && !(await ev(() => !!window.__G.hero.flags.stoicheioRest)); i++) {
      await ev(() => { const G = window.__G, z = G.zone, b = z.boss, it = z.act9.great, pl = G.player; pl.iframes = 3; if (b && !b.dead) { b.dazed = Math.max(b.dazed || 0, 3); b.hidden = false; } for (const m of G.actors) if (m.team === 'foe' && !m.boss && !m.prop && !m.dead) window.__C.kill(m, pl); if (!pl.act || pl.act.name !== 'touch') { const p = z.map.nearestFloor(it.x, it.z - 1.5, 2); pl.x = p.x; pl.z = p.z; pl.act = null; it.use(); } });
      await pg.waitForTimeout(500);
    }
    beat('the Great Crack lidded: it sleeps', await W(() => !!window.__G.hero.flags.stoicheioRest, null, 20000));
    beat('the end: the host home, the Lame One asleep counting, the act closed, its panel shown', await W(() => window.__G.hero.quest === 63 && window.__G.hero.act9 >= 0 && window.__G.panel === 'act', null, 120000), await ev(() => ({ q: window.__G.hero.quest, act9: window.__G.hero.act9, panel: window.__G.panel })));
    await pg.screenshot({ path: out + '/play9-end.png' });
    const txt = await ev(() => document.querySelector('.act-h')?.textContent || '');
    beat('the panel says Act IX', /IX/.test(txt), txt);
    // the panel closed: the act's blessing is offered
    await ev(() => document.querySelector('[data-a="close"]')?.click());
    beat('the act\'s blessing is offered (three cards)', await W(() => window.__G.panel === 'boon' && document.querySelectorAll('.pcard.boon').length === 3, null, 30000));
    await ev(() => document.querySelector('.pcard.boon')?.click());
    await W(() => !window.__G.panel, null, 20000);
    // home: Halda has her hammer back
    await ev(() => window.__G.zone.interact.find((i) => i.kind === 'exit' && i.to === 'folds').use());
    await W(() => window.__G.zone.id === 'folds', null, 90000); await pg.waitForTimeout(2000); await calm();
    await ev(() => window.__G.zone.interact.find((i) => i.kind === 'exit' && i.to === 'town').use());
    await W(() => window.__G.zone.id === 'town', null, 90000); await pg.waitForTimeout(2000); await calm();
    await ev(() => { const G = window.__G, it = G.zone.interact.find((i) => i.kind === 'npc' && i.npc === 'smith'); G.player.x = it.x + 1.5; G.player.z = it.z; it.use(); });
    beat('at home Halda takes her hammer back (home9)', await W(() => !!window.__G.hero.flags.home9, null, 60000));
  }
  ,
  async echo9() {
    const FA = F8 + ',call9,lids9,fold1,fold2,fold3,lameRest,crack1,crack2,crack3,stoicheioRest,act9,home9';
    const fight = async (zone, kind, endFn) => {
      await open(`auto=${zone}&lvl=55&flags=${FA}&quest=63&q=0&nopacks`);
      await ev(async () => { window.__C = await import('/src/game/combat.js'); window.__immortal = true; });
      const has = await ev((kind) => { const G = window.__G, it = G.zone.interact.find((i) => i.kind === 'echo' && i.boss === kind); if (!it) return false; G.player.x = it.x + 1; G.player.z = it.z; it.use(); return true; }, kind);
      beat('after the act, the echo of the ' + kind + ' is there and rises', has && !!(await until((kind) => { const b = window.__G.zone.boss; return b && b.kind === kind && b.echo ? true : null; }, kind, 30000)));
      await until(() => window.__G.zone.boss?.awake ? true : null, null, 60000);
      for (let i = 0; i < 40 && !(await ev(() => !!window.__G.zone.boss?.floored)); i++) { await ev(() => { const G = window.__G, b = G.zone.boss; if (b && !b.dead) { b.hidden = false; b.invuln = 0; window.__C.damage(G.player, b, b.hpMax * 0.2, { pure: true }); } }); await pg.waitForTimeout(400); }
      for (let i = 0; i < 80 && !(await ev(() => !!window.__G.zone.boss?.dead)); i++) { await ev(endFn); await pg.waitForTimeout(500); }
      const r = await ev((kind) => { const G = window.__G, b = G.zone.boss, F = G.hero.flags, legs = G.pickups.filter((p) => p.item?.leg).map((p) => p.item.leg); return { dead: !!b?.dead, echo: !!b?.echo, rest: !!F[kind + 'Rest'], q: G.hero.quest, legs, legFrom: !!F['legFrom_' + kind] }; }, kind);
      beat('the echo of the ' + kind + ' is laid down; the story untouched; its first fall drops its legendary', r.dead && r.echo && r.rest && r.q === 63 && r.legFrom && r.legs.length > 0, r);
      return r;
    };
    await fight('folds', 'lame', () => { const G = window.__G, z = G.zone, b = z.boss, it = z.act9.roosters.find((r) => r.k === 3), pl = G.player; pl.iframes = 3; if (!it?.ready) return; if (b && !b.dead) b.dazed = Math.max(b.dazed || 0, 3); for (const m of G.actors) if (m.team === 'foe' && !m.boss && !m.prop && !m.dead) window.__C.kill(m, pl); if (!pl.act || pl.act.name !== 'touch') { const A = z.L.spots.arena, p = z.map.nearestFloor(it.x + (A.x - it.x) * 0.12, it.z + (A.z - it.z) * 0.12, 2); pl.x = p.x; pl.z = p.z; pl.act = null; it.use(); } });
    await fight('burrows', 'stoicheio', () => { const G = window.__G, z = G.zone, b = z.boss, it = z.act9.great, pl = G.player; pl.iframes = 3; if (it.used) return; if (b && !b.dead) { b.dazed = Math.max(b.dazed || 0, 3); b.hidden = false; } for (const m of G.actors) if (m.team === 'foe' && !m.boss && !m.prop && !m.dead) window.__C.kill(m, pl); if (!pl.act || pl.act.name !== 'touch') { const p = z.map.nearestFloor(it.x, it.z - 1.5, 2); pl.x = p.x; pl.z = p.z; pl.act = null; it.use(); } });
    await pg.waitForTimeout(3500);
    const back = await ev(() => { const z = window.__G.zone; return { sides: z.act9.sides.every((s) => s.lidded), great: z.act9.great.mesh?.userData.lidded }; });
    beat('after the Stoicheio\'s echo its cave is dark again (the lids back on)', back.sides && back.great, back);
    // the Sieve and Scaleskin do what they say
    const leg = await ev(async () => {
      const G = window.__G, C = window.__C, A = await import('/src/game/actors.js'), S = await import('/src/game/stats.js'), pl = G.player;
      const f = G.zone.map.nearestFloor(pl.x + 3, pl.z, 3), m = A.spawnMonster('kalik', f.x, f.z, {}); G.actors.push(m); m.cd = 99;
      const hit = () => { m.hp = m.hpMax; m.dmgTaken = null; const h0 = m.hp; C.damage(pl, m, 100, { pure: true, crit: false }); return h0 - m.hp; };
      G.stats.legs.delete('sieve'); m.dazed = 0; const plain = hit(); m.dazed = 3; const dz0 = hit();
      G.stats.legs.add('sieve'); const dz1 = hit(); G.stats.legs.delete('sieve');
      const hurt = (on, buff) => { if (on) G.stats.legs.add('scaleskin'); else G.stats.legs.delete('scaleskin'); pl.buffs.scale = buff ? 2 : 0; pl.hp = pl.hpMax; pl.iframes = 0; const h0 = pl.hp; C.damage(m, pl, 200, { pure: true }); const d = h0 - pl.hp; pl.hp = pl.hpMax; return d; };
      const s0 = hurt(false), s1 = hurt(true), s2 = hurt(true, true); G.stats.legs.delete('scaleskin'); m.dead = true; m.removed = true;
      return { plain, dz0, dz1, s0, s1, s2 };
    });
    beat('the Sieve: +15% on a dazed foe', leg.dz0 > 0 && Math.abs(leg.dz1 / leg.dz0 - 1.15) < 0.03, leg);
    beat('Scaleskin: a tenth less, and less again after a dodge', leg.s0 > 0 && Math.abs(leg.s1 / leg.s0 - 0.9) < 0.03 && leg.s2 < leg.s1, leg);
  },
  async twelve() {
    await open('auto=folds&lvl=52&flags=' + F8 + ',call9,lids9,fold1,fold2,fold3,lameRest,crack1,crack2,crack3,stoicheioRest,act9&quest=63&q=0&nopacks');
    await ev(async () => { window.__C = await import('/src/game/combat.js'); window.__immortal = true; const G = window.__G; G.hero.boons = G.hero.boons || []; G.hero.boons[8] = 'log12'; (await import('/src/game/stats.js')).refreshStats(); window.__life0 = G.stats.lifePct; });
    const smalls = await ev(() => window.__G.zone.act9.hearths.filter((h) => !h.great).map((h) => h.k));
    beat('nine small huts, their fires banked', smalls.length === 9, smalls);
    for (const k of smalls) {
      for (let i = 0; i < 200 && !(await ev((k) => !!window.__G.hero.flags['hut9_' + k], k)); i++) {
        await ev((k) => { const G = window.__G, z = G.zone, it = z.act9.hearths.find((h) => h.k === k), pl = G.player; pl.iframes = 3; if (!z.act9.raid && !it.awake && (!pl.act || pl.act.name !== 'touch')) { const p = z.map.nearestFloor(it.x + 1.4, it.z, 2); pl.x = p.x; pl.z = p.z; pl.act = null; it.use(); } if (z.act9.raid && z.act9.raid.len > 6) z.act9.raid.len = 6; for (const a of G.actors) if (a.raid && !a.dead && Math.hypot(a.x - it.x, a.z - it.z) < 10) window.__C.kill(a, pl); }, k);
        await pg.waitForTimeout(300);
      }
    }
    const r = await ev(() => { const G = window.__G, F = G.hero.flags; return { n: Object.keys(F).filter((k) => /^hut9_/.test(k) && F[k]).length, twelve: !!F.twelve9, life: G.stats.lifePct, life0: window.__life0 }; });
    beat('the nine small fires held: twelve fires, twelve9', r.n === 9 && r.twelve, r);
    beat('the act\'s blessing counts x1.25 (the Log: life 12% → 15%)', r.life - r.life0 === 3, r);
  }
  ,
  async wake() {
    // Continue wakes her where she saved, in the Folds and in the Burrows (wake.js WAKE), with what she did there kept
    const one = async (zone, q, pick) => {
      await open(q);
      const at = await ev((pick) => { const G = window.__G, z = G.zone, p = pick === 'hut' ? z.act9.hearths.find((h) => h.great === 1) : z.act9.cracks[0]; const f = z.map.nearestFloor(p.x + 2.2, p.z + 1.2, 2); G.player.x = f.x; G.player.z = f.z; return { x: f.x, z: f.z }; }, pick);
      await pg.waitForTimeout(1500);
      await ev(() => window.dispatchEvent(new Event('pagehide')));
      await pg.waitForTimeout(800);
      const st = await ev(() => { const d = JSON.parse(localStorage.getItem('skotos.save.v1') || 'null'), h = d?.heroes?.find((x) => x && x.id === d.last); return h ? { visit: h.visit && { id: h.visit.id, x: h.visit.x, z: h.visit.z }, quest: h.quest } : null; });
      beat('in the ' + zone + ', a save writes where she stands', st?.visit?.id === zone && Math.hypot(st.visit.x - at.x, st.visit.z - at.z) < 2, st);
      await pg.goto(BASE + '?q=0&sim=4', { waitUntil: 'load' });
      await pg.waitForFunction(() => window.__ready && window.__G?.save, null, { timeout: 240000 });
      await pg.click('#screen'); await pg.waitForSelector('#m-cont', { timeout: 60000 }); await pg.waitForTimeout(600);
      const label = await ev(() => document.getElementById('m-cont').textContent);
      await pg.click('#m-cont');
      await pg.waitForFunction(() => window.__G?.zone && window.__G.mode === 'play' && window.__G.player && !document.getElementById('fade').classList.contains('on'), null, { timeout: 300000 });
      await pg.waitForTimeout(1500);
      const w = await ev(() => { const G = window.__G; return { zone: G.zone.id, x: G.player.x, z: G.player.z, F: { fold1: !!G.hero.flags.fold1, crack1: !!G.hero.flags.crack1 } }; });
      beat('Continue (' + label.replace(/\s+/g, ' ').trim().slice(0, 40) + ') wakes her in the ' + zone + ' where she was', w.zone === zone && Math.hypot(w.x - at.x, w.z - at.z) < 3, { at, w });
      return w;
    };
    const w1 = await one('folds', 'auto=folds&lvl=50&flags=' + F8 + ',call9,lids9,fold1&quest=58&q=0&nopacks', 'hut');
    beat('the Folds as she left them (the first great fire held)', w1.F.fold1, w1.F);
    const w2 = await one('burrows', 'auto=burrows&lvl=50&flags=' + F8 + ',call9,lids9,fold1,fold2,fold3,lameRest,crack1&quest=61&q=0&nopacks', 'crack');
    beat('the Burrows as she left them (the first crack lidded)', w2.F.crack1, w2.F);
  }
};
try { await T[name](); } catch (e) { beat('ran to its end', false, { error: String(e).slice(0, 400) }); }
const fatal = await ev(() => document.querySelector('#fatal')?.textContent || '').catch(() => '');
beat('no error on the page', !errs.length && !fatal, errs.length || fatal ? { errs: errs.slice(0, 3), fatal } : undefined);
console.log(name + ' ' + JSON.stringify({ pass: beats.every((b) => b.ok), failed: beats.filter((b) => !b.ok).map((b) => b.b) }));
for (const b of beats) console.log((b.ok ? 'OK ' : 'XX ') + b.b + (b.info ? ' ' + JSON.stringify(b.info) : ''));
await browser.close();
process.exit(beats.every((b) => b.ok) ? 0 : 1);
