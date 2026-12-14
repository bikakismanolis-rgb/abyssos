// Unresolved names, scope by scope (docs/act11-briefs/reports/join.md): every identifier a module reads, resolved up its
// chain of scopes (block, function, module; var hoisted to its function, a function declaration to its block, a class's
// name in its own body). What resolves nowhere and is no global of the browser or of node is printed: a ReferenceError
// waiting at run time, which neither `node --check` nor the bundler sees (TDZ not checked). Plain node; reads git only.
//   node tools/check-scope.mjs [file...]   (paths from skotos/; none: every .js/.mjs file git sees changed or new)
import { readFileSync } from 'node:fs';
import { parseAst } from 'rollup/parseAst';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url)).replace(/\\/g, '/').replace(/\/$/, '');
const git = (c) => execSync('git ' + c, { cwd: root, encoding: 'utf8' }).split(/\r?\n/);
const files = process.argv.slice(2).length ? process.argv.slice(2) : [...new Set([...git('diff --name-only --relative'), ...git('ls-files --others --exclude-standard')])].filter((f) => /\.(js|mjs)$/.test(f)).sort();
const GLOBALS = new Set(('window document navigator location console Math JSON Object Array Number String Boolean Symbol Map Set WeakMap WeakSet WeakRef Promise Date RegExp Error TypeError RangeError SyntaxError EvalError ' +
  'parseInt parseFloat isNaN isFinite Infinity NaN undefined globalThis setTimeout clearTimeout setInterval clearInterval requestAnimationFrame cancelAnimationFrame requestIdleCallback performance ' +
  'Float32Array Float64Array Uint8Array Uint16Array Uint32Array Int8Array Int16Array Int32Array Uint8ClampedArray BigInt64Array BigUint64Array ArrayBuffer SharedArrayBuffer DataView URL URLSearchParams Blob File FileReader fetch Image Audio AudioContext OfflineAudioContext AudioBuffer ' +
  'localStorage sessionStorage indexedDB crypto atob btoa encodeURIComponent decodeURIComponent encodeURI decodeURI escape structuredClone queueMicrotask TextEncoder TextDecoder Intl Reflect Proxy BigInt ' +
  'HTMLElement HTMLCanvasElement HTMLImageElement OffscreenCanvas Event CustomEvent KeyboardEvent MouseEvent PointerEvent TouchEvent WebSocket Worker MessageChannel BroadcastChannel ResizeObserver MutationObserver IntersectionObserver ' +
  'process require module exports __dirname __filename Buffer arguments eval Function ErrorEvent Storage WebGL2RenderingContext WebGLRenderingContext ImageData ImageBitmap createImageBitmap DOMParser XMLSerializer ' +
  'getComputedStyle matchMedia screen devicePixelRatio alert confirm prompt open close print history innerWidth innerHeight outerWidth outerHeight scrollX scrollY Response Request Headers FormData AbortController AbortSignal ' +
  'caches self top parent frames name status visualViewport speechSynthesis SpeechSynthesisUtterance Notification PerformanceObserver GainNode OscillatorNode BiquadFilterNode DynamicsCompressorNode ConvolverNode StereoPannerNode WaveShaperNode AudioWorkletNode').split(/\s+/));
let SC = 0;
const mk = (parent, fn) => ({ id: ++SC, parent, fn: fn || !parent, names: new Set() });
const fnOf = (s) => { while (!s.fn) s = s.parent; return s; };
let refs;
const declare = (s, n, kind) => (kind === 'var' ? fnOf(s) : s).names.add(n);
function declPat(p, s, kind) {
  if (!p) return;
  switch (p.type) {
    case 'Identifier': declare(s, p.name, kind); break;
    case 'ObjectPattern': for (const q of p.properties) { if (q.type === 'RestElement') declPat(q.argument, s, kind); else { if (q.computed) visit(q.key, s); declPat(q.value, s, kind); } } break;
    case 'ArrayPattern': for (const q of p.elements) declPat(q, s, kind); break;
    case 'RestElement': declPat(p.argument, s, kind); break;
    case 'AssignmentPattern': declPat(p.left, s, kind); visit(p.right, s); break;
    default: visit(p, s);
  }
}
function refPat(p, s) {
  if (!p) return;
  switch (p.type) {
    case 'ObjectPattern': for (const q of p.properties) { if (q.type === 'RestElement') refPat(q.argument, s); else { if (q.computed) visit(q.key, s); refPat(q.value, s); } } break;
    case 'ArrayPattern': for (const q of p.elements) refPat(q, s); break;
    case 'RestElement': refPat(p.argument, s); break;
    case 'AssignmentPattern': refPat(p.left, s); visit(p.right, s); break;
    default: visit(p, s);
  }
}
function fnScope(fn, outer) {
  const s = mk(outer, true);
  if ((fn.type === 'FunctionExpression') && fn.id) declare(s, fn.id.name, 'let');
  for (const p of fn.params) declPat(p, s, 'let');
  if (fn.body.type === 'BlockStatement') for (const st of fn.body.body) visit(st, s); else visit(fn.body, s);
}
function classBody(c, s) {
  if (c.superClass) visit(c.superClass, s);
  const cs = mk(s); if (c.id) declare(cs, c.id.name, 'let');
  for (const el of c.body.body) {
    if (el.type === 'MethodDefinition') { if (el.computed) visit(el.key, cs); fnScope(el.value, cs); }
    else if (el.type === 'PropertyDefinition') { if (el.computed) visit(el.key, cs); if (el.value) visit(el.value, cs); }
    else if (el.type === 'StaticBlock') { const b = mk(cs, true); for (const st of el.body) visit(st, b); }
    else visit(el, cs);
  }
}
function kids(n, s) {
  for (const k of Object.keys(n)) {
    if (k === 'type' || k === 'start' || k === 'end') continue;
    const v = n[k];
    if (Array.isArray(v)) { for (const c of v) if (c && typeof c.type === 'string') visit(c, s); }
    else if (v && typeof v.type === 'string') visit(v, s);
  }
}
function visit(n, s) {
  if (!n || typeof n.type !== 'string') return;
  switch (n.type) {
    case 'Identifier': refs.push({ n: n.name, s, at: n.start }); return;
    case 'ImportDeclaration': for (const sp of n.specifiers) declare(s, sp.local.name, 'let'); return;
    case 'ExportNamedDeclaration': if (n.declaration) visit(n.declaration, s); else if (!n.source) for (const sp of n.specifiers) visit(sp.local, s); return;
    case 'ExportAllDeclaration': return;
    case 'ExportDefaultDeclaration': visit(n.declaration, s); return;
    case 'VariableDeclaration': for (const d of n.declarations) { declPat(d.id, s, n.kind); if (d.init) visit(d.init, s); } return;
    case 'FunctionDeclaration': if (n.id) declare(s, n.id.name, 'let'); fnScope(n, s); return;
    case 'FunctionExpression': case 'ArrowFunctionExpression': fnScope(n, s); return;
    case 'ClassDeclaration': if (n.id) declare(s, n.id.name, 'let'); classBody(n, s); return;
    case 'ClassExpression': classBody(n, s); return;
    case 'BlockStatement': case 'StaticBlock': { const b = mk(s); for (const st of n.body) visit(st, b); return; }
    case 'ForStatement': { const f = mk(s); visit(n.init, f); visit(n.test, f); visit(n.update, f); visit(n.body, f); return; }
    case 'ForInStatement': case 'ForOfStatement': { const f = mk(s); if (n.left.type === 'VariableDeclaration') visit(n.left, f); else refPat(n.left, f); visit(n.right, f); visit(n.body, f); return; }
    case 'CatchClause': { const c = mk(s); if (n.param) declPat(n.param, c, 'let'); visit(n.body, c); return; }
    case 'SwitchStatement': { visit(n.discriminant, s); const b = mk(s); for (const c of n.cases) { if (c.test) visit(c.test, b); for (const st of c.consequent) visit(st, b); } return; }
    case 'MemberExpression': visit(n.object, s); if (n.computed) visit(n.property, s); return;
    case 'Property': if (n.computed) visit(n.key, s); visit(n.value, s); return;
    case 'MethodDefinition': case 'PropertyDefinition': if (n.computed) visit(n.key, s); if (n.value) visit(n.value, s); return;
    case 'AssignmentExpression': if (n.left.type === 'ObjectPattern' || n.left.type === 'ArrayPattern') refPat(n.left, s); else visit(n.left, s); visit(n.right, s); return;
    case 'LabeledStatement': visit(n.body, s); return;
    case 'BreakStatement': case 'ContinueStatement': case 'MetaProperty': return;
    default: kids(n, s);
  }
}
const has = (s, n) => { for (; s; s = s.parent) if (s.names.has(n)) return true; return false; };
let bad = 0;
for (const f of files) {
  const src = readFileSync(root + '/' + f, 'utf8');
  let ast; try { ast = parseAst(src); } catch (e) { console.log('PARSE ' + f + ': ' + e.message); bad++; continue; }
  refs = []; const top = mk(null, true);
  // (a test tool's page globals: a name the file itself sets as window.<name> = ..., read bare in page.evaluate)
  for (const m of src.matchAll(/\bwindow\.([A-Za-z_$][\w$]*)\s*=[^=]/g)) top.names.add(m[1]);
  for (const st of ast.body) visit(st, top);
  const line = (pos) => src.slice(0, pos).split('\n').length;
  const out = new Map();
  for (const r of refs) if (!has(r.s, r.n) && !GLOBALS.has(r.n)) { if (!out.has(r.n)) out.set(r.n, []); out.get(r.n).push(line(r.at)); }
  if (out.size) { bad++; console.log(f + ': ' + [...out].map(([k, l]) => k + '@' + [...new Set(l)].slice(0, 6).join(',')).join('  ')); }
  else console.log(f + ': ok (' + refs.length + ' references)');
}
process.exit(bad ? 1 : 0);
