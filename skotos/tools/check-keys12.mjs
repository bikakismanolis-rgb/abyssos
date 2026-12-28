// Act XII's text keys (check-keys12.mjs's way): every key the act's code uses, against TEXT12 and the older tables
// (src/i18n/text.js merges them all). Plain node, no browser; reads git (diff only, nothing changed).
//  1. literal keys: every quoted string shaped like a key (t('...'), say('...'), a prompt, a label, a dialog's lines) on
//     the lines the act added to tracked files (git diff from the act's contract on) and in its new files
//  2. dynamic keys: the families the code builds ('d.field.' + n, 'd.dream12.' + n + '.' + i, 'boon.' + id + '.du', the
//     kinds' 'mon.' names ...), expanded here by hand
//  3. TEXT12 itself: both languages written, the {0} slots the same in both, no key of an older table overwritten, every
//     key named by some code
//   node tools/check-keys12.mjs        (exit 1 on a missing or malformed key)
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = fileURLToPath(new URL('..', import.meta.url)).replace(/\\/g, '/').replace(/\/$/, '');
const imp = (p) => import(pathToFileURL(ROOT + '/' + p).href);
const { TEXT } = await imp('src/i18n/text.js');
const { TEXT12 } = await imp('src/i18n/text12.js');
const OLD = {};
for (const n of ['text7', 'text8', 'text9', 'text10', 'text11']) Object.assign(OLD, Object.values(await imp('src/i18n/' + n + '.js'))[0]);
const sh = (c) => execSync(c, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
// the act's own lines: '+' lines of the tracked files' diff (once committed: diff against the commit before the act, KEYS12_BASE),
// and the new files whole (the text tables excluded)
const NEW = ['src/game/world12.js', 'src/game/drowse12.js', 'src/world/gen12.js', 'src/world/build12.js', 'tools/act12.mjs'];
const base = process.env.KEYS12_BASE || 'b64da3c';
const lines = [];
{
  let file = null, ln = 0;
  for (const s of sh('git diff -U0 --relative ' + base + ' -- src tools').split('\n')) {
    if (s.startsWith('+++ ')) { file = s.slice(6); continue; }
    const h = /^@@ -\d+(?:,\d+)? \+(\d+)/.exec(s); if (h) { ln = +h[1]; continue; }
    if (s.startsWith('+') && file && !file.startsWith('src/i18n/')) { lines.push({ file, ln, s: s.slice(1) }); ln++; }
  }
  for (const f of NEW) readFileSync(ROOT + '/' + f, 'utf8').split('\n').forEach((s, i) => lines.push({ file: f, ln: i + 1, s }));
}
const KEY = /^(d|q|hud|mon|npc|zone|exit|wp|boon|leg|echo|act12|game|field12|herald12|sleepy12|drum12|mirror12|maskK|branchK|tree12|bell12|fir12|mask12|nap12|hush12|snowman12|mummer12|coop|wake|stat|rar|act|pick|diff|dead|altar|locked|talk)\.[A-Za-z0-9_.]+$/;
const seen = new Map();
for (const { file, ln, s } of lines) {
  const code = s.replace(/\/\/.*$/, '');
  for (const m of code.matchAll(/'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|`([^`$]*)`/g)) {
    const v = m[1] ?? m[2] ?? m[3];
    if (!KEY.test(v) || /\.(js|mjs|png|html|json)$/.test(v) || v.endsWith('.')) continue;
    if (!seen.has(v)) seen.set(v, []);
    seen.get(v).push(file + ':' + ln);
  }
}
const { BOONS, LEGENDARIES, MONSTERS } = await imp('src/game/data.js');
const dyn = [];
for (let k = 1; k <= 9; k++) dyn.push('sleepy12.name.' + k, 'sleepy12.say.' + k);
for (let k = 1; k <= 7; k++) dyn.push('mummer12.' + k);
for (const n of [1, 2, 3]) { dyn.push('d.field.' + n, 'd.herald.' + n, 'd.band12.' + n, 'herald12.wake.' + n); for (const i of [1, 2, 3]) dyn.push('d.dream12.' + n + '.' + i); }
for (let i = 1; i <= 5; i++) dyn.push('d.elianthe12.' + i);
for (const b of BOONS[12] || []) for (const s of ['', '.d', '.du', '.q']) dyn.push('boon.' + b.id + s);
dyn.push('boon.h12');
for (const l of LEGENDARIES.filter((l) => ['bellBelt', 'winterCloak'].includes(l.id))) dyn.push('leg.' + l.id, 'leg.' + l.id + '.d');
for (const k of ['koudounatos', 'tragos', 'alevras', 'kissa', 'chionolykos', 'chionas', 'nystalouda', 'arkouda', 'cheimonas']) { if (!MONSTERS[k]) console.log('NO KIND ' + k); dyn.push('mon.' + k); }
dyn.push('mon.arkouda.t', 'mon.cheimonas.t');
for (const z of ['almonds', 'winterfold']) dyn.push('zone.' + z, 'zone.' + z + '.s', 'wp.' + z, 'exit.' + z);
for (const k of ['morfo', 'argyris', 'band12', 'dawnMemory', 'cheimonas', 'healer', 'villager', 'smith', 'narrator']) dyn.push('npc.' + k);
for (const s of ['done', 'sub', 'next']) dyn.push('act12.' + s);
for (let q = 80; q <= 87; q++) dyn.push('q.' + q);
dyn.push('q.83b', 'q.86b', 'game.sub12', 'echo.arkouda', 'echo.cheimonas', 'echo.rise12', 'echo.done12', 'hud.rung12', 'hud.packed12');
for (const k of dyn) if (!seen.has(k)) seen.set(k, ['(a family)']);
const missing = [...seen].filter(([k]) => !Object.prototype.hasOwnProperty.call(TEXT, k));
console.log('keys the act\'s code uses: ' + seen.size + ' (' + dyn.length + ' of them from the families built by hand)');
console.log('missing from every table: ' + (missing.length ? missing.length : 'none'));
for (const [k, w] of missing) console.log('  MISSING ' + k + '  ' + w.slice(0, 3).join(' '));
const shared = [...seen.keys()].filter((k) => !TEXT12[k] && TEXT[k]);
console.log('found in the older tables only (shared keys): ' + shared.length);
const bad = [];
for (const [k, v] of Object.entries(TEXT12)) {
  if (!Array.isArray(v) || v.length !== 2 || typeof v[0] !== 'string' || typeof v[1] !== 'string' || !v[0] || !v[1]) { bad.push(k + ': not [el, en]'); continue; }
  const sl = (s) => [...s.matchAll(/\{(\d)\}/g)].map((m) => m[1]).sort().join(',');
  if (sl(v[0]) !== sl(v[1])) bad.push(k + ': slots ' + sl(v[0]) + ' / ' + sl(v[1]));
}
const mainSrc = readFileSync(ROOT + '/src/i18n/text.js', 'utf8');
const over = Object.keys(TEXT12).filter((k) => Object.prototype.hasOwnProperty.call(OLD, k) || mainSrc.includes("'" + k + "':"));
const unused = Object.keys(TEXT12).filter((k) => !seen.has(k));
console.log('TEXT12: ' + Object.keys(TEXT12).length + ' keys; malformed: ' + (bad.length ? bad.join('; ') : 'none') + '; over an older key: ' + (over.join(', ') || 'none') + '; named by no code: ' + (unused.join(', ') || 'none'));
process.exit(missing.length || bad.length ? 1 : 0);
