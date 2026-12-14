// Act XI audio check (docs/act11-contract.md §14): every new theme is non-silent, does not clip, sits within ±3.5 dB of
// the reference theme, and raises no console error; and (as audio7.mjs) every new sound and the memory sting is heard,
// does not clip, and the sounds sit in the shipped family's band (loudest 50 ms between -25 and -7 dB).
//   node tools/audio11.mjs [baseUrl]   (default http://localhost:5321)
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const BASE = (process.argv[2] || 'http://localhost:5321').replace(/\/$/, '');
const V = [['reeds', {}, 0], ['reeds', {}, 1], ['bridge', {}, 0], ['bridge', {}, 1], ['mastoras', { phase: 0 }, 0], ['mastoras', { phase: 2 }, 0], ['mastoras', { rest: 1 }, 0], ['stoicheio', { phase: 0 }, 0], ['stoicheio', { phase: 2 }, 0], ['stoicheio', { rest: 1 }, 0]];
const SFX = ['shadowPin', 'reedPlant', 'measured', 'reedSnap', 'stoneRoll', 'riverHiss', 'nameCall', 'springRun'], STINGS = ['memory11'];
const MOOD0 = { race: 0, shade: 0, rest: 0, daze: 0, slide: 0, phase: 0, hearth: 0, sub: 0 };
const dB = (x) => (x > 0 ? 20 * Math.log10(x) : -Infinity);
// (GL=d3d11: draw on the graphics card, many times faster on a laptop than the software renderer, the default)
const GLA = process.env.GL === 'd3d11' ? ['--use-gl=angle', '--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader'];
const browser = await chromium.launch({ args: [...GLA, '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage(); const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
await page.route('**/__audio11.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><title>audio11</title>' }));
await page.goto(BASE + '/__audio11.html');
await page.evaluate(async () => { window.A = (await import('/src/audio/audio.js')).default; });
const off = (name, mood, lvl) => page.evaluate(async ([name, mood, lvl, MOOD0]) => { A.mood(MOOD0); A.mood(mood); const r = await A._renderOffline((api) => { api.music(name, lvl); A.mood(mood); }, 12, { incremental: true }); A.mood(MOOD0); return { peak: r.peak, rms: r.rms }; }, [name, mood, lvl, MOOD0]);
const two = async (...a) => { const x = await off(...a), y = await off(...a); return { rms: Math.sqrt((x.rms * x.rms + y.rms * y.rms) / 2), peak: Math.max(x.peak, y.peak) }; };
const offSfx = (name, sting) => page.evaluate(async ([name, sting]) => { const r = await A._renderOffline((api) => (sting ? api.sting(name, 0.05) : api.sfx(name, { at: 0.05 })), 8); return { peak: r.peak, rms: r.rms, loud: r.loud }; }, [name, sting]);
const ref = dB((await two('pass', {}, 0)).rms); let fail = 0;
console.log('ref pass ' + ref.toFixed(1) + ' dB');
for (const [name, mood, lvl] of V) {
  const m = await two(name, mood, lvl), d = dB(m.rms) - ref, rest = !!mood.rest;
  const ok = m.rms > 0.0005 && m.peak <= 1.0 && (rest ? d < 3.5 : Math.abs(d) <= 3.5);
  if (!ok) fail++;
  console.log((ok ? 'OK ' : 'XX ') + name + ' ' + JSON.stringify(mood) + ' lvl ' + lvl + ': ' + dB(m.rms).toFixed(1) + ' dB (' + (d >= 0 ? '+' : '') + d.toFixed(1) + '), peak ' + m.peak.toFixed(2));
}
for (const [n, sting] of [...SFX.map((n) => [n, false]), ...STINGS.map((n) => [n, true])]) {
  const m = await offSfx(n, sting), l = dB(m.loud), ok = m.loud > 0.01 && m.peak < 1 && (sting || (l > -25 && l < -7));
  if (!ok) fail++;
  console.log((ok ? 'OK ' : 'XX ') + (sting ? 'sting ' : 'sfx ') + n + ': loud ' + l.toFixed(1) + ' dB, peak ' + m.peak.toFixed(2));
}
if (errors.length) { fail++; console.log('errors: ' + errors.slice(0, 5).join(' | ')); }
console.log(fail ? 'FAIL ' + fail : 'audio11 pass');
await browser.close(); process.exit(fail ? 1 : 0);
