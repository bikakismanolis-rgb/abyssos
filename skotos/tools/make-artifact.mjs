// Turns dist/index.html into the whole page for publishing: the build's own head and body lines in the skeleton the live page
// is served in (its viewport, a phone's safe areas). The publisher used to add it; publishing from files does not, and
// without it a phone lays the game out as a desktop page (v24).
import { readFileSync, writeFileSync, mkdirSync, cpSync, readdirSync, rmSync } from 'node:fs';
const out = process.argv[2] || 'artifact';
rmSync(out, { recursive: true, force: true });
mkdirSync(out + '/assets', { recursive: true });
const src = process.argv[3] || 'dist-artifact';
let html = readFileSync(src + '/index.html', 'utf8');
const head = html.match(/<head>([\s\S]*?)<\/head>/)[1];
const body = html.match(/<body>([\s\S]*?)<\/body>/)[1];
const keep = head.split('\n').filter((l) => !/<meta charset|<meta name="viewport"/.test(l)).join('\n');
const SKELETON = '<!doctype html><html><head><meta charset=utf8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><style>:root{color-scheme:light;box-sizing:border-box;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}html{scroll-padding-top:env(safe-area-inset-top,0px)}body{margin:0;padding:0;font:14px -apple-system,BlinkMacSystemFont,sans-serif;background:#fff;color:#000}img{max-width:100%}[hidden]:not([hidden=until-found i]){display:none!important}</style></head><body>\n<!DOCTYPE html>\n';
const page = SKELETON + (keep + '\n' + body).replace(/\.\/assets\//g, 'assets/').trim() + '\n\n</body></html>';
writeFileSync(out + '/index.html', page);
for (const f of readdirSync(src + '/assets')) if (!f.startsWith('viewer')) cpSync(src + '/assets/' + f, out + '/assets/' + f);
console.log(page);
console.log(readdirSync(out + '/assets').join('\n'));
