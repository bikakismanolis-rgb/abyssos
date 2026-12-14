// Act XI's code props (docs/act11-contract.md §1, §2.1 V, §3-4, §6; docs/act11-design.md, "The look"). Build7's, build9's
// and build10's conventions: made in code, plain lit materials, geometries baked once per zone and disposed with it (one
// kept across zones is marked shared, which world.js disposeZone leaves alone; a material made for one prop is marked own
// and goes with it), instancing for what is numerous, no light of its own (a fire's light is a pool of light.js: the
// layout's L.lights). Every shadow of the act is drawn (§1: both zones turn the shadow map off): the props' shadows are
// baked once, soft dark quads pointing away from the zone's light (the Reedbeds' low sun in the west, the Bridge's moon in
// the east), and the actors' long ones are shadowSet's, laid by world11 every frame.
//   act11Level(L, lvl)   adds to lvl.group and returns the handles, kept as lvl.act11 (each spot optional):
//     reeds:  posts [{ k, x, z, mesh, setPulled(b) }], springs [{ k, x, z, mesh, setClear(b) }], keystone (mesh; its
//             userData.setNamed(b): the river's name cut in it, userData.top where a thing laid on it lies), ring, bread
//             { x, z, mesh, setReady(b), setGiven(b) }, river { mesh, setCalm(b) }, reeds (a group: one instanced mesh a
//             bed), willows, quarry, blocks, tents, kiln, hut, rim, foot (the Bridge-foot)
//     bridge: piers [{ k, x, z, stone { x, z }, mesh, setRead(b) }], arches [{ k, mesh, u, setBuilt(u 0..1) }], deck (the
//             north ramp, the piers and the south abutment: always standing; deck.setWhole(true) closes every arch, the
//             bridge after the act), river, pool { mesh, setCalm(b): the flood with it }, bars,
//             fords, foam, lanes, lamps [{ k, x, z, mesh, light, setReady(b), setLit(b) }], nameStone { x, z, mesh,
//             setReady(b), setCalled(b) }, springs, fire { x, z, mesh, light }, camp
//     both:   baked (the props' drawn shadows: one mesh), light { dx, dz } (light11), all [every mesh added]
//   shadowSet(max, L)    the actors' long shadows: { mesh, set(i, x, z, dx, dz, len, w, dark), count(n), max, L }
//   reedMesh()           a measuring reed standing in the ground: userData.snap() (broken by a foot), fall(), reset()
//   stoneMesh(s)         a rolling river stone of radius s (userData.r); blockMesh(s) a column drum that rolls (the yard's)
//   wispMesh()           a measured shadow flying home: a dark soft streak (userData.fade(k))
//   waterScroll11(dt)    the flood's current, the pool's turning, the springs' threads (world11 calls it every frame)
//   light11(type)        { dx, dz }: the unit vector on the ground pointing away from the zone's light (atmos.js sun)
//   tris11(obj)          the triangles an object draws (the look gate's count)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { G } from '../gfx/rig.js';
import { R } from '../gfx/gfx.js';
import { AMB11 } from '../gfx/fx.js';
import { tex } from '../gfx/textures.js';
import { RNG, clamp, noise2 } from '../core/util.js';
import { groundY } from './genlib.js';
import { ATMOS } from './atmos.js';
import { bake, jitter, occlude, hash2, prism, WIND } from './build.js';
import { act7Prop } from './build7.js';

// (the limestone: cream in the low sun, a cool grey under the moon; light enough to read as fresh-cut, dark enough that
// a top face lifted x1.1 and the hero's own light at night stay off white. act11Level picks the zone's own)
const LIME_D = [0xb8ae9c, 0xaca290, 0xc2b8a6, 0xa09684, 0xb4a896], NEW_D = [0xc4bcac, 0xb8b0a0, 0xccc4b4, 0xaca494];
const LIME_N = [0x7e7c78, 0x74726e, 0x868480, 0x6c6a66, 0x7a7874], NEW_N = [0x8c8a86, 0x82807c, 0x94928e, 0x7a7874];
let LIME = LIME_D, NEW = NEW_D;
const OLD = [0x6e6c60, 0x5e6056, 0x787462, 0x52564c], MOSS = [0x4a5a34, 0x3e4c2c, 0x56663c];
const WOOD = 0x6a5236, WOODD = 0x4a3826, CANVAS = [0xb4a688, 0xaa9b7e, 0xbcae90], RED = 0xb83228, CLAY = 0xa05a34;
const MUD = [0x5a4c38, 0x4e4230, 0x66563e], RUBBLE = [0x9a9286, 0x8c8478, 0xa69e90], SLATE = [0x5a6068, 0x666a6e, 0x4e545a, 0x72767a];
const REED = [0xd8b050, 0xcaa040, 0xe2c068, 0xbe9238], PLUME = [0xa87a4a, 0x9a6c42, 0xb88a56], DRIFT = [0x8a8274, 0x9a9282, 0x7a7266];
const LEAF11 = [0x7a8a5a, 0x8a9a6a, 0x6a7a4e, 0x96a476], BARK11 = [0x5a5246, 0x4c463c, 0x6a6052], THATCH = [0xb89a5a, 0xa88a4c, 0xc8aa68];
const CUT = 0x3a3830;
// (a prop's drawn shadow: metres of it a metre of its height, the hero's own as SHADOW11.len has it. The bridge: its deck's
// top, the arches' springing on the piers, the arch ring's depth, its width)
const K11 = 2.6, DECK = 5.2, ARCH_Y = 1.1, RING = 0.8, BW = 3.4;
// the layout act11Level built last (shadowSet's default: its quads follow that ground)
const LAST = { L: null, type: null };

// ---------- materials (shared, made once) ----------
let MAT11 = null, REEDM = null, FLAME11 = null, AURA11 = null;
const SHADEM = [null, null], SHADOWM = [null, null], HEADM = [null, null], GLOW11 = new Map(), SPR11 = new Map();
const mat11 = () => (MAT11 ||= occlude(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
const plain = (geo, mat) => { const m = new THREE.Mesh(geo, mat || mat11()); m.castShadow = m.receiveShadow = false; return m; };
const mesh11 = (parts, mat) => plain(bake(parts), mat);
const glow11 = (color, opacity = 0.55) => { const k = color + '|' + opacity; let m = GLOW11.get(k); if (!m) GLOW11.set(k, (m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false }))); return m; };
const glowSpr = (color, opacity = 0.7) => { const k = color + '|' + opacity; let m = SPR11.get(k); if (!m) SPR11.set(k, (m = new THREE.SpriteMaterial({ map: tex('dot'), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }))); return m; };
// (a decal cut in a stone: its colour moves from the cut's dark to lit, so it is the stone's own)
const decal11 = (map, color, opacity = 0.9) => { const m = new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.userData.own = true; return m; };
// ---------- geometry: shared and cached ----------
const GEO11 = new Map();
const geo11 = (key, f) => { let g = GEO11.get(key); if (!g) { g = f(); g.userData.shared = true; GEO11.set(key, g); } return g; };
const _M = new THREE.Matrix4(), _Q = new THREE.Quaternion(), _E = new THREE.Euler(), _P = new THREE.Vector3(), _S = new THREE.Vector3(), _C = new THREE.Color();
// a transform: at (x, y, z), tilted rx about its own x, then turned ry; scaled (sx, sy, sz) first
const TRS = (x, y, z, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0) => { _E.set(rx, ry, 0, 'YXZ'); _Q.setFromEuler(_E); return _M.compose(_P.set(x, y, z), _Q, _S.set(sx, sy, sz)); };
// parts baked in their own frame, then set at (x, y, z) turned ry; several such as one mesh (one draw)
const bakeAt = (parts, x, y, z, ry = 0) => bake(parts).applyMatrix4(TRS(x, y, z, ry));
const merged = (geos, mat) => { const gs = geos.filter(Boolean); if (!gs.length) return null; const g = gs.length === 1 ? gs[0] : mergeGeometries(gs, false); g.computeBoundingSphere(); return plain(g, mat); };
const halo = (r, color) => { const h = new THREE.Mesh(geo11('halo' + r, () => new THREE.CircleGeometry(r, 22).rotateX(-Math.PI / 2)), glow11(color, 0.5)); h.position.y = 0.06; h.renderOrder = 3; h.visible = false; return h; };
const ease = (t) => t * t * (3 - 2 * t);
const sm = (a, b, x) => ease(clamp((x - a) / (b - a), 0, 1));
const groundAt = (L, x, z) => { try { return L?.hgt ? clamp(groundY(L, x, z), -0.25, 0.6) : 0; } catch (e) { return 0; } };

// ---------- textures made in code (each once) ----------
const TEX11 = {};
const canvas11 = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const tex11 = (c, srgb = true, wrap = true) => { const t = new THREE.CanvasTexture(c); if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; return t; };
// a white mask w x h from f(u, v, px, py) (v up from the bottom row, as the texture reads it)
function mask11(w, h, f) {
  const c = canvas11(w, h), g = c.getContext('2d'), im = g.createImageData(w, h);
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) { const i = (py * w + px) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = 255; im.data[i + 3] = Math.round(clamp(f((px + 0.5) / w, 1 - (py + 0.5) / h, px, py), 0, 1) * 255); }
  g.putImageData(im, 0, 0);
  return c;
}
const wrapAt = (N, x, y, r, fn) => { for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) if (x + ox > -r && x + ox < N + r && y + oy > -r && y + oy < N + r) fn(x + ox, y + oy); };
// the flood (§3-4), a 128 px tile with the current along v: a dark body in the zone's own colour (brown-green under the
// dusk, near black at night), long soft boils darker where it runs deep, and thin threads of the sky on it (rose-gold at
// dusk, silver under the moon). Its colours are its own: the material is white
function floodTex(night) {
  const key = night ? 'floodN' : 'floodD'; if (TEX11[key]) return TEX11[key];
  const N = 128, c = canvas11(N, N), g = c.getContext('2d'), rr = RNG(night ? 1131 : 1129);
  const body = night ? '12,22,30' : '62,62,38', deep = night ? '2,6,12' : '34,36,20', glint = night ? '186,206,232' : '236,190,140';
  g.fillStyle = `rgb(${body})`; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 28; i++) {
    const x = rr.range(0, N), y = rr.range(0, N), r = rr.range(8, 22), dk = i % 3 !== 0, a = dk ? rr.range(0.25, 0.45) : rr.range(0.05, 0.1), col = dk ? deep : glint;
    wrapAt(N, x, y, r * 1.8, (px, py) => { g.save(); g.translate(px, py); g.scale(0.55, 1.7); const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, `rgba(${col},${a})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); });
  }
  g.lineCap = 'round';
  for (let i = 0; i < 96; i++) {
    const x = rr.range(0, N), y = rr.range(0, N), len = rr.range(8, 36), a = rr.range(0.06, 0.24) * (i % 4 ? 1 : 2.2), lw = rr.range(0.6, 1.7), b1 = rr.range(-2.5, 2.5), b2 = rr.range(-1.5, 1.5);
    wrapAt(N, x, y, len + 4, (px, py) => { g.strokeStyle = `rgba(${glint},${a})`; g.lineWidth = lw; g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + b1, py + len / 2, px + b2, py + len); g.stroke(); });
  }
  return (TEX11[key] = tex11(c));
}
// the Deep Pool turning: dark at its heart, spiral threads of moonlight going round and in (mapped on its disc; it turns
// about its centre, waterScroll11)
function swirlTex() {
  if (TEX11.swirl) return TEX11.swirl;
  const N = 128, c = canvas11(N, N), g = c.getContext('2d'), rr = RNG(1137), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgb(2,5,10)'); gr.addColorStop(0.7, 'rgb(10,20,30)'); gr.addColorStop(1, 'rgb(14,26,36)');
  g.fillStyle = gr; g.fillRect(0, 0, N, N); g.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    const r0 = rr.range(6, 62), a0 = rr.range(0, 6.283), span = rr.range(0.5, 1.7), a = rr.range(0.08, 0.3) * (r0 / 62 + 0.3);
    g.strokeStyle = `rgba(180,204,230,${a})`; g.lineWidth = rr.range(0.7, 2.2); g.beginPath();
    for (let s = 0; s <= 12; s++) { const t = s / 12, r = r0 * (1 - 0.22 * t), an = a0 + span * t, px = 64 + Math.cos(an) * r, py = 64 + Math.sin(an) * r; if (s) g.lineTo(px, py); else g.moveTo(px, py); }
    g.stroke();
  }
  const t = tex11(c, true, false); t.center.set(0.5, 0.5);
  return (TEX11.swirl = t);
}
// foam: white flecks and patches on clear, wrapping
function foamTex() {
  if (TEX11.foam) return TEX11.foam;
  const N = 64, c = canvas11(N, N), g = c.getContext('2d'), rr = RNG(1139);
  for (let i = 0; i < 70; i++) {
    const x = rr.range(0, N), y = rr.range(0, N), r = rr.range(1.5, 5.5), a = rr.range(0.3, 0.95);
    wrapAt(N, x, y, r, (px, py) => { const gr = g.createRadialGradient(px, py, 0, px, py, r); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(px - r, py - r, 2 * r, 2 * r); });
  }
  return (TEX11.foam = tex11(c, false));
}
// a thread of water falling from a spout: a bright core, beads running down it (v wraps)
function threadTex() {
  if (TEX11.thread) return TEX11.thread;
  const c = mask11(16, 64, (u, v) => (1 - sm(0.3, 1, Math.abs(u - 0.5) * 2)) * (0.62 + 0.38 * Math.sin(v * 8 * Math.PI + u * 3)));
  return (TEX11.thread = tex11(c, false));
}
// the props' drawn shadows, two soft shapes in one tile: left a streak (solid at its foot, fading to its far end), right a
// blob (a soft rounded patch: a tree's pool of shade, the dim under a bed of reeds). Clear at both halves' edges (no mips)
function shadeTex() {
  if (TEX11.shade) return TEX11.shade;
  const c = mask11(128, 64, (u0, v) => {
    const right = u0 >= 0.5, u = (u0 % 0.5) * 2;
    if (!right) return (1 - sm(0.5, 1, Math.abs(u - 0.5) * 2.2)) * sm(0, 0.12, v) * (1 - sm(0.42, 0.97, v)) * (1 - 0.25 * v);
    const d = Math.pow(Math.pow(Math.abs(u - 0.5) * 2.1, 2.4) + Math.pow(Math.abs(v - 0.5) * 2.1, 2.4), 1 / 2.4);
    return 1 - sm(0.42, 1, d);
  });
  const t = tex11(c, false, false); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
  return (TEX11.shade = t);
}
// an actor's long shadow (§6): narrow at the feet (v 0), a body, a little narrowing, a round head at its tip; crisp at the
// feet and softer toward the tip, as a shadow goes
function figureTex() {
  if (TEX11.figure) return TEX11.figure;
  const K = [[0, 0.17], [0.38, 0.27], [0.62, 0.42], [0.72, 0.4], [0.79, 0.29], [0.83, 0.3], [0.89, 0.31], [0.95, 0.24], [0.995, 0]];
  const hw = (v) => { for (let i = 1; i < K.length; i++) if (v <= K[i][0]) { const [v0, w0] = K[i - 1], [v1, w1] = K[i]; return w0 + ((w1 - w0) * (v - v0)) / (v1 - v0); } return 0; };
  const c = mask11(32, 128, (u, v) => { const w = hw(v); if (w <= 0) return 0; const soft = 0.3 + 0.35 * v; return (1 - sm(1 - soft, 1, Math.abs(u - 0.5) / w)) * sm(0, 0.035, v) * (1 - 0.3 * v); });
  return (TEX11.figure = tex11(c, false, false));
}
// the river's name cut in stone, «ΚΑΛΛΙΡΡΟΗ» (the name stone at the Deep Pool; the keystone at the end): white strokes with
// a soft glow on clear, coloured by its decal
function nameTex() {
  if (TEX11.name) return TEX11.name;
  const c = canvas11(512, 128), g = c.getContext('2d');
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 74px serif'; g.shadowColor = 'rgba(255,255,255,0.9)'; g.shadowBlur = 8;
  g.fillText('ΚΑΛΛΙΡΡΟΗ', 256, 68);
  return (TEX11.name = tex11(c, false, false));
}
// an old foundation stone's face (one each, k): the masons' marks of three hundred years ago in rows, worn, and among them the
// river's own sign (a wave). No letters: nothing to be read as a word
function oldTex(k) {
  const key = 'old' + k; if (TEX11[key]) return TEX11[key];
  const c = canvas11(256, 160), g = c.getContext('2d'), rr = RNG(1170 + k * 31);
  g.strokeStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round'; g.shadowColor = 'rgba(255,255,255,0.8)'; g.shadowBlur = 4;
  const glyph = (x, y, s, kind) => {
    g.beginPath();
    if (kind === 0) { g.moveTo(x - s, y + s); g.lineTo(x, y - s); g.lineTo(x + s, y + s); }
    else if (kind === 1) { g.moveTo(x - s, y); g.lineTo(x + s, y); g.moveTo(x, y - s); g.lineTo(x, y + s); }
    else if (kind === 2) { g.moveTo(x - s, y + s); g.lineTo(x + s, y + s); g.lineTo(x, y - s); g.closePath(); }
    else if (kind === 3) { g.moveTo(x - s * 1.2, y); for (let j = 1; j <= 6; j++) g.quadraticCurveTo(x - s * 1.2 + (j - 0.5) * s * 0.4, y + (j % 2 ? -s * 0.6 : s * 0.6), x - s * 1.2 + j * s * 0.4, y); }
    else if (kind === 4) { g.arc(x, y, s * 0.8, 0, 6.283); }
    else { g.moveTo(x - s, y - s); g.lineTo(x + s, y + s); g.moveTo(x - s, y + s * 0.2); g.lineTo(x + s * 0.2, y - s); }
    g.stroke();
  };
  for (let row = 0; row < 3; row++) for (let i = 0; i < 7; i++) {
    if (rr.chance(0.16)) continue;
    g.globalAlpha = rr.range(0.5, 1); g.lineWidth = rr.range(3, 5);
    glyph(26 + i * 34 + rr.range(-3, 3), 32 + row * 48 + rr.range(-3, 3), rr.range(9, 13), row === 1 && i === 3 ? 3 : rr.int(0, 5));
  }
  g.globalAlpha = 1;
  return (TEX11[key] = tex11(c, false, false));
}

// ---------- the water: the flood, the fords, the pool, the foam, the springs ----------
// how fast each runs (texture lengths a second): the flood in the dusk and under the moon, the pool's turn, the foam
const FLOW = { dusk: 0.42, night: 0.5, swirl: 0.32, foam: 0.25 };
const WATER11 = {};
function water11() {
  if (WATER11.dusk) return WATER11;
  WATER11.dusk = new THREE.MeshBasicMaterial({ map: floodTex(false), transparent: true, opacity: 0.93, depthWrite: false });
  WATER11.night = new THREE.MeshBasicMaterial({ map: floodTex(true), transparent: true, opacity: 0.94, depthWrite: false });
  WATER11.ford = new THREE.MeshBasicMaterial({ map: floodTex(true), color: 0xc8d8ec, vertexColors: true, transparent: true, opacity: 0.62, depthWrite: false });
  WATER11.pool = new THREE.MeshBasicMaterial({ map: swirlTex(), vertexColors: true, transparent: true, opacity: 0.96, depthWrite: false });
  WATER11.foam = new THREE.MeshBasicMaterial({ map: foamTex(), color: 0xd0dcea, vertexColors: true, transparent: true, opacity: 0.7, depthWrite: false });
  WATER11.thread = new THREE.MeshBasicMaterial({ map: threadTex(), color: 0xd8ecf8, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide });
  WATER11.choked = new THREE.MeshBasicMaterial({ color: 0x2e3220, transparent: true, opacity: 0.94, depthWrite: false });
  WATER11.clearD = new THREE.MeshBasicMaterial({ color: 0x9cc4d0, transparent: true, opacity: 0.82, depthWrite: false });
  WATER11.clearN = new THREE.MeshBasicMaterial({ color: 0x5e86a4, transparent: true, opacity: 0.85, depthWrite: false });
  return WATER11;
}
export function waterScroll11(dt) {
  const T = TEX11; if (!(dt > 0)) return;
  if (T.floodD) T.floodD.offset.y -= dt * FLOW.dusk;
  if (T.floodN) T.floodN.offset.y -= dt * FLOW.night;
  if (T.swirl) T.swirl.rotation -= dt * FLOW.swirl;
  if (T.foam) { T.foam.offset.x -= dt * FLOW.foam; T.foam.offset.y += dt * 0.04; }
  if (T.thread) T.thread.offset.y += dt * 1.7;
}
// a point's place along a line of points: [metres along it from its first point, metres off it to one side]; past the
// line's two ends it runs on straight. No line: the flow along x (the Bridge's) or along z (the Reedbeds')
function lineProj(line, flowX) {
  let pts = (line || []).filter((p) => Number.isFinite(p?.x) && Number.isFinite(p?.z));
  // (a moving mean over 9 points, three times: the cells' steps out of it, its bends kept; the ends stay where they are)
  for (let it = 0; it < 3 && pts.length > 4; it++) pts = pts.map((p, i, a) => { if (i === 0 || i === a.length - 1) return p; let sx = 0, sz = 0, c = 0; for (let j = Math.max(0, i - 4); j <= Math.min(a.length - 1, i + 4); j++) { sx += a[j].x; sz += a[j].z; c++; } return { x: sx / c, z: sz / c }; });
  const n = pts.length;
  if (n < 2) return flowX ? (x, z) => [x, -z] : (x, z) => [z, x];
  const cum = [0]; for (let i = 1; i < n; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
  return (x, z) => {
    let best = 1e18, bs = 0, bd = 0;
    for (let i = 0; i < n - 1; i++) {
      const a = pts[i], b = pts[i + 1], ex = b.x - a.x, ez = b.z - a.z, l2 = ex * ex + ez * ez || 1e-6;
      let t = ((x - a.x) * ex + (z - a.z) * ez) / l2;
      if (i > 0) t = Math.max(0, t);
      if (i < n - 2) t = Math.min(1, t);
      const d2 = (x - a.x - ex * t) ** 2 + (z - a.z - ez * t) ** 2;
      if (d2 < best) { best = d2; const l = Math.sqrt(l2); bs = cum[i] + t * l; bd = ((x - a.x) * ez - (z - a.z) * ex) / l; }
    }
    return [bs, bd];
  };
}
// the flood (§3-4, "as Act X draws water"): a grid of 2 m squares over every low or wading cell and one square round them,
// at the water's height (the banks stand over it and cut its edge where the ground climbs out of the bed); its uv runs along
// the river's middle line (v the metres downstream, u across), so the drawn current follows the bends
function floodMesh(L, line, y, mat, flowX) {
  const { w, h } = L, low = L.low, wade = L.wade; if (!low || !w || !h) return null;
  const st = 2, nx = Math.ceil(w / st), nz = Math.ceil(h / st), inc = new Uint8Array(nx * nz);
  let any = false;
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) {
    const i = z * w + x; if (!low[i] && !wade?.[i]) continue;
    any = true; const bx = (x / st) | 0, bz = (z / st) | 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const X = bx + dx, Z = bz + dz; if (X >= 0 && Z >= 0 && X < nx && Z < nz) inc[Z * nx + X] = 1; }
  }
  if (!any) return null;
  const proj = lineProj(line, flowX), vid = new Int32Array((nx + 1) * (nz + 1)).fill(-1), pos = [], uv = [], idx = [];
  const vert = (X, Z) => { const k = Z * (nx + 1) + X; if (vid[k] < 0) { const x = Math.min(w, X * st), z = Math.min(h, Z * st), p = proj(x, z); vid[k] = pos.length / 3; pos.push(x, y, z); uv.push(p[1] / 7, p[0] / 7); } return vid[k]; };
  for (let Z = 0; Z < nz; Z++) for (let X = 0; X < nx; X++) if (inc[Z * nx + X]) { const a = vert(X, Z), b = vert(X + 1, Z), c = vert(X, Z + 1), d = vert(X + 1, Z + 1); idx.push(a, c, b, b, c, d); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeBoundingSphere();
  const m = new THREE.Mesh(geo, mat); m.renderOrder = 1;
  return m;
}
// the fords (§4, L.wade): shallow water just over the wading cells' ground, clear at its edge on dry land and whole where it
// meets the flood; it runs with the flood (its v along x)
function fordMesh(L, mat) {
  const { w, h } = L, wd = L.wade, low = L.low; if (!wd) return null;
  const wet = (x, z) => x >= 0 && z >= 0 && x < w && z < h && !!(wd[z * w + x] || low?.[z * w + x]);
  const vid = new Map(), pos = [], uv = [], col = [], idx = [];
  const vert = (x, z) => {
    const k = z * (w + 1) + x; let i = vid.get(k); if (i !== undefined) return i;
    let c = 0; for (const [dx, dz] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) if (wet(x + dx, z + dz)) c++;
    i = pos.length / 3; vid.set(k, i); pos.push(x, 0.07, z); uv.push(z / 3.5, x / 3.5); col.push(1, 1, 1, c === 4 ? 1 : c * 0.18);
    return i;
  };
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) if (wd[z * w + x]) { const a = vert(x, z), b = vert(x + 1, z), c = vert(x, z + 1), d = vert(x + 1, z + 1); idx.push(a, c, b, b, c, d); }
  if (!idx.length) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); geo.setIndex(idx); geo.computeBoundingSphere();
  const m = new THREE.Mesh(geo, mat); m.renderOrder = 1.2;
  return m;
}
// the Deep Pool (§4): a disc of the turning water a little over the flood, whole to 0.85 of its radius, gone 1.8 m past it
function poolMesh(P, mat) {
  const r0 = P.r || 6, r1 = r0 + 1.8, n = 36, pos = [P.x, -0.27, P.z], uv = [0.5, 0.5], col = [1, 1, 1, 1], idx = [];
  for (const [r, a] of [[r0 * 0.85, 1], [r1, 0]]) for (let j = 0; j < n; j++) { const t = (j / n) * Math.PI * 2, cx = Math.cos(t), sz = Math.sin(t); pos.push(P.x + cx * r, -0.27, P.z + sz * r); uv.push(0.5 + (cx * r) / (2 * r1), 0.5 + (sz * r) / (2 * r1)); col.push(1, 1, 1, a); }
  for (let j = 0; j < n; j++) { const j1 = (j + 1) % n; idx.push(0, 1 + j1, 1 + j, 1 + j, 1 + j1, 1 + n + j, 1 + j1, 1 + n + j1, 1 + n + j); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); geo.setIndex(idx); geo.computeBoundingSphere();
  const m = new THREE.Mesh(geo, mat); m.renderOrder = 1.1;
  return m;
}
// foam along the bars' edges, thickest where the flood comes against them (their upstream ends): an oval ring round each
// bar lying on the water, its inside under the bar's own ground; its uv in metres, so the current carries it
function foamMesh(bars, flowX, mat) {
  const pos = [], uv = [], col = [], idx = [], n = 28;
  for (const b of bars || []) {
    if (!Number.isFinite(b?.x) || !Number.isFinite(b?.z)) continue;
    const rx = b.rx || 4, rz = b.rz || 3, base = pos.length / 3;
    for (let j = 0; j < n; j++) {
      const t = (j / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), up = Math.max(0, flowX ? -c : -s), a = 0.85 * (0.3 + 0.7 * up);
      for (const [k, al] of [[0.72, a], [1.0, a * 0.8], [1 + 2.6 / Math.max(rx, rz, 1), 0]]) { const x = b.x + c * rx * k, z = b.z + s * rz * k; pos.push(x, -0.26, z); uv.push(x / 3, z / 3); col.push(1, 1, 1, al); }
    }
    for (let j = 0; j < n; j++) { const j1 = (j + 1) % n; for (let r = 0; r < 2; r++) { const a0 = base + j * 3 + r, a1 = base + j1 * 3 + r; idx.push(a0, a1, a0 + 1, a1, a1 + 1, a0 + 1); } }
  }
  if (!idx.length) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); geo.setIndex(idx); geo.computeBoundingSphere();
  const m = new THREE.Mesh(geo, mat); m.renderOrder = 1.25;
  return m;
}

// ---------- the drawn shadows ----------
// the props' (§1), gathered as the zone's props are made and laid in one mesh at the end: soft quads on the ground pointing
// away from the light (ld: light11's vector), each its own darkness (a vertex alpha); over the water they lie on its surface
const shadeMat = (night) => (SHADEM[night ? 1 : 0] ||= new THREE.MeshBasicMaterial({ map: shadeTex(), color: night ? 0x0a1222 : 0x2a1f3c, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
function shadeBuf(L, ld) {
  const pos = [], uv = [], col = [], idx = [], px = -ld.dz, pz = ld.dx;
  const v4 = (x, z, u, v, a) => { pos.push(x, groundAt(L, x, z) + 0.04, z); uv.push(u, v); col.push(1, 1, 1, a); return pos.length / 3 - 1; };
  const quad = (c, blob, a) => { const u0 = blob ? 0.5 : 0, i0 = v4(c[0], c[1], u0, 0, a), i1 = v4(c[2], c[3], u0 + 0.5, 0, a), i2 = v4(c[4], c[5], u0, 1, a), i3 = v4(c[6], c[7], u0 + 0.5, 1, a); idx.push(i0, i1, i2, i1, i3, i2); };
  return {
    // a streak from the foot at (x, z), len long away from the light and w wide (back: how far behind the foot it starts)
    streak(x, z, len, w, a = 0.4, back = 0.25) {
      if (!Number.isFinite(x) || !Number.isFinite(z)) return;
      const bx = x - ld.dx * back, bz = z - ld.dz * back, ex = x + ld.dx * len, ez = z + ld.dz * len, hw = w / 2;
      quad([bx - px * hw, bz - pz * hw, bx + px * hw, bz + pz * hw, ex - px * hw, ez - pz * hw, ex + px * hw, ez + pz * hw], false, a);
    },
    // a soft patch round (x, z), moved off along the light, ra along it and rc across
    blob(x, z, ra, rc, a = 0.34, off = 0) {
      if (!Number.isFinite(x) || !Number.isFinite(z)) return;
      const cx = x + ld.dx * off, cz = z + ld.dz * off, ax = ld.dx * ra, az = ld.dz * ra, qx = px * rc, qz = pz * rc;
      quad([cx - ax - qx, cz - az - qz, cx - ax + qx, cz - az + qz, cx + ax - qx, cz + az - qz, cx + ax + qx, cz + az + qz], true, a);
    },
    // a soft band w wide along a line of points (the bridge's shade on the water), fading at its two ends
    band(pts, w, a = 0.3) {
      const P = [];
      for (const p of pts || []) if (Number.isFinite(p?.x) && Number.isFinite(p?.z) && !(P.length && Math.hypot(p.x - P[P.length - 1].x, p.z - P[P.length - 1].z) < 0.05)) P.push(p);
      const n = P.length; if (n < 2) return;
      const hw = w / 2, base = pos.length / 3;
      for (let i = 0; i < n; i++) {
        const p0 = P[Math.max(0, i - 1)], p1 = P[Math.min(n - 1, i + 1)], l = Math.hypot(p1.x - p0.x, p1.z - p0.z) || 1, qx = (-(p1.z - p0.z) / l) * hw, qz = ((p1.x - p0.x) / l) * hw, v = i === 0 ? 0.02 : i === n - 1 ? 0.98 : 0.5;
        v4(P[i].x - qx, P[i].z - qz, 0.5, v, a); v4(P[i].x + qx, P[i].z + qz, 1, v, a);
      }
      for (let i = 0; i < n - 1; i++) { const a0 = base + i * 2; idx.push(a0, a0 + 1, a0 + 2, a0 + 1, a0 + 3, a0 + 2); }
    },
    mesh(night) {
      if (!idx.length) return null;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4)); geo.setIndex(idx); geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, shadeMat(night)); m.renderOrder = 1.52; m.castShadow = m.receiveShadow = false;
      return m;
    }
  };
}
// the actors' long shadows (§6): instanced quads of a long soft figure, its foot at the actor's feet, laid on the ground away
// from the light. dark 0..1 deepens it toward black and makes it denser; at 1 (pinned) a small light shows at its head.
// world11 calls set() for each shadow every frame, then count(n). set.L is the layout whose ground the quads lie on
const _X = new THREE.Vector3(), _Y = new THREE.Vector3(0, 1, 0), _Z = new THREE.Vector3();
function shadowMat(night) {
  const i = night ? 1 : 0; if (SHADOWM[i]) return SHADOWM[i];
  const m = new THREE.MeshBasicMaterial({ map: figureTex(), color: night ? 0x0c1628 : 0x2a2046, transparent: true, opacity: night ? 0.5 : 0.56, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const dc = new THREE.Color(night ? 0x02050a : 0x0a0614);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uDarkC = { value: dc };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aDark;\nvarying float vDark;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vDark = aDark;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uDarkC;\nvarying float vDark;')
      .replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb = mix(diffuseColor.rgb, uDarkC, vDark);\n  diffuseColor.a = min(1.0, diffuseColor.a * (1.0 + 0.6 * vDark));');
  };
  m.customProgramCacheKey = () => 'shadow11';
  return (SHADOWM[i] = m);
}
const headMat = (night) => (HEADM[night ? 1 : 0] ||= new THREE.MeshBasicMaterial({ map: tex('dot'), color: night ? 0xd8e6ff : 0xffd8a0, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
export function shadowSet(max = 40, L = LAST.L) {
  max = Math.max(1, max | 0);
  const night = (L?.type ?? LAST.type) === 'bridge', geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.5, 0, 1, 0.5, 0, 1], 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2));
  geo.setIndex([0, 2, 1, 1, 2, 3]);
  const dark = new Float32Array(max), aD = new THREE.InstancedBufferAttribute(dark, 1); aD.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aDark', aD);
  const quads = new THREE.InstancedMesh(geo, shadowMat(night), max), heads = new THREE.InstancedMesh(geo11('flat1', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), headMat(night), max);
  for (const m of [quads, heads]) { m.count = 0; m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); }
  quads.renderOrder = 1.55; heads.renderOrder = 1.56;
  const group = new THREE.Group(); group.add(quads, heads); group.userData.kind = 'shadows11';
  const set = { mesh: group, quads, heads, max, L, n: 0 };
  let dirty = false;
  set.set = (i, x, z, dx, dz, len, w, d = 0) => {
    if (!(i >= 0 && i < max) || !Number.isFinite(x) || !Number.isFinite(z)) return;
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; len = Math.max(0.05, +len || 0); w = Math.max(0.05, +w || 0);
    const y0 = groundAt(set.L, x, z), y1 = groundAt(set.L, x + dx * len, z + dz * len), k = clamp(+d || 0, 0, 1);
    _X.set(dz * w, 0, -dx * w); _Z.set(dx * len, y1 - y0, dz * len);
    quads.setMatrixAt(i, _M.makeBasis(_X, _Y, _Z).setPosition(x, y0 + 0.045, z)); dark[i] = k;
    // (the small light at its head is a pinned shadow's only: a shade of dark less, a Measured hero's own, shows none)
    const hs = clamp((k - 0.75) / 0.25, 0, 1) * 0.85;
    heads.setMatrixAt(i, _M.makeScale(hs, 1, hs).setPosition(x + dx * len * 0.88, y0 + (y1 - y0) * 0.88 + 0.06, z + dz * len * 0.88));
    dirty = true;
  };
  set.count = (n) => { n = clamp(n | 0, 0, max); set.n = quads.count = heads.count = n; if (dirty) { quads.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = aD.needsUpdate = true; dirty = false; } };
  return set;
}
export function light11(type) {
  const s = ATMOS[type]?.sun || (type === 'bridge' ? [24, 8, -2] : [-26, 7, 2]), l = Math.hypot(s[0], s[2]) || 1;
  return { dx: -s[0] / l, dz: -s[2] / l };
}

// ---------- the reeds ----------
// a clump (one instance): six stalks a thin blade each, three plumes, three leaves; dark at the foot, gold at the tips. Its
// normals are one way for every clump whatever its turn (reedMat), leaned toward the low sun in the west, so a bed glows
// against the light (the look: the reedbeds gold in the low sun)
function reedGeo() {
  return geo11('reeds11', () => {
    const pos = [], col = [], rr = RNG(1101), cb = new THREE.Color(0x3a3e22), cl = new THREE.Color(0x7c7c3e), ct = new THREE.Color(0xa8a050);
    const put = (x, y, z, c) => { pos.push(x, y, z); col.push(c.r, c.g, c.b); };
    for (let i = 0; i < 6; i++) {
      const a = rr.range(0, 6.28), r0 = rr.range(0.02, 0.18), x = Math.sin(a) * r0, z = Math.cos(a) * r0, h = rr.range(1.0, 1.6), o = rr.range(0.06, 0.24), lx = Math.sin(a) * o, lz = Math.cos(a) * o;
      const wd = 0.028, qx = Math.cos(a) * wd, qz = -Math.sin(a) * wd, tip = new THREE.Color(REED[i % 4]);
      put(x - qx, 0, z - qz, cb); put(x + qx, 0, z + qz, cb); put(x + lx, h, z + lz, tip);
      if (i < 3) {
        const pc = new THREE.Color(PLUME[i]), tx = x + lx, tz = z + lz, ph = 0.34, ux = Math.cos(a) * 0.07, uz = -Math.sin(a) * 0.07;
        put(tx - ux, h - ph * 0.45, tz - uz, pc); put(tx + ux, h - ph * 0.45, tz + uz, pc); put(tx + lx * 0.3, h + ph * 0.55, tz + lz * 0.3, pc);
        put(tx - ux, h - ph * 0.45, tz - uz, pc); put(tx + lx * 0.15, h - ph, tz + lz * 0.15, pc); put(tx + ux, h - ph * 0.45, tz + uz, pc);
      }
      if (i % 2 === 0) { const h0 = rr.range(0.25, 0.6), b = a + rr.range(-0.8, 0.8), out = rr.range(0.35, 0.55); put(x - qx * 1.4, h0, z - qz * 1.4, cl); put(x + qx * 1.4, h0, z + qz * 1.4, cl); put(x + Math.sin(b) * out, h0 + rr.range(0.3, 0.5), z + Math.cos(b) * out, ct); }
    }
    const geo = new THREE.BufferGeometry(), nn = new THREE.Vector3(-0.45, 0.88, 0.1).normalize(), nor = new Float32Array(pos.length);
    for (let i = 0; i < nor.length; i += 3) { nor[i] = nn.x; nor[i + 1] = nn.y; nor[i + 2] = nn.z; }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeBoundingSphere();
    return geo;
  });
}
// the reeds' material: they sway on the evening air (a lean that grows with the blade's height, its phase the clump's own
// place); their normals are kept as the clump has them, whatever its turn and on either face; between the camera and the
// hero they dissolve from the ground up, as the undergrowth does (occlude's low form)
function reedMat() {
  if (REEDM) return REEDM;
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.customProgramCacheKey = () => 'reeds11';
  occlude(m, (sh) => {
    sh.uniforms.uTime = WIND.uTime; sh.uniforms.uWind = WIND.uWind;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uWind;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
  vec3 rp = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
#else
  vec3 rp = vec3(0.0);
#endif
  float rh = max(position.y, 0.0), rsw = (sin(uTime * 1.5 + rp.x * 0.45 + rp.z * 0.31) * 0.07 + sin(uTime * 3.3 + rp.z * 1.1) * 0.02) * rh * rh * uWind;
  transformed.x += rsw; transformed.z += rsw * 0.35;`)
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n  transformedNormal = normalMatrix * objectNormal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);');
  }, true);
  return (REEDM = m);
}

// ---------- small props ----------
// a spring basin of the Nine Waters (§12): a low old head stone at its back with a mouth cut in it and a spout, a kerb of
// seven stones, its water choked with mud and leaves until it is called; cleared, clear water and a thread from the spout.
// The head stone stands to the north, so the play camera looks at the spout. Compact and low: only its middle is blocked
function springProp(p, y, night, seed) {
  const g = new THREE.Group(), rr = RNG(seed); g.position.set(p.x, y, p.z); g.rotation.y = hash2(p.x, p.z) * 0.5 - 0.25;
  const parts = [
    { geo: jitter(G.box(1.04, 0.64, 0.3), 0.03, seed), color: OLD[seed % 4], o: { y: 0.32, z: -0.54 }, top: 1.15 },
    { geo: G.box(0.52, 0.3, 0.05), color: 0x34342c, o: { y: 0.32, z: -0.38 } },
    { geo: jitter(G.box(0.2, 0.08, 0.26), 0.01, seed + 1), color: LIME[3], o: { y: 0.44, z: -0.32 } },
    { geo: G.cyl(0.58, 0.58, 0.05, 14), color: 0x2a2a22, o: { y: 0.03 } }
  ];
  for (let j = 0; j < 7; j++) { const a = -1.75 + j * 0.58; parts.push({ geo: jitter(G.box(0.4, 0.26, 0.22), 0.03, seed + 2 + j), color: rr.pick(OLD), o: { x: Math.sin(a) * 0.64, y: 0.13, z: Math.cos(a) * 0.56 - 0.06, ry: a }, top: 1.1 }); }
  g.add(mesh11(parts));
  const water = new THREE.Mesh(geo11('springW', () => new THREE.CircleGeometry(0.5, 16).rotateX(-Math.PI / 2)), WATER11.choked); water.position.y = 0.17; water.renderOrder = 1.3; g.add(water);
  const muck = mesh11([0, 1, 2, 3].map((j) => ({ geo: jitter(G.dodeca(0.11 + j * 0.02), 0.03, seed + 20 + j), color: j % 2 ? MUD[2] : MOSS[1], o: { x: Math.sin(j * 1.7) * 0.27, y: 0.17, z: Math.cos(j * 1.7) * 0.22, sy: 0.3 } }))); g.add(muck);
  const thread = new THREE.Mesh(geo11('springT', () => new THREE.PlaneGeometry(0.06, 0.27)), WATER11.thread); thread.position.set(0, 0.3, -0.24); thread.renderOrder = 1.35; thread.visible = false; g.add(thread);
  const it = { k: p.k, x: p.x, z: p.z, mesh: g, clear: false };
  it.setClear = (b) => { it.clear = !!b; water.material = b ? (night ? WATER11.clearN : WATER11.clearD) : WATER11.choked; muck.visible = !b; thread.visible = !!b; };
  return it;
}
// a measuring post (§8): a dark stake in the mud, notched, and bound to it with red thread a bundle of measured reeds, the
// dark of the shadows held in them about it; pulled, the bundle and its dark are gone and a few broken reeds lie in the mud
function postProp(p, y, seed) {
  const g = new THREE.Group(), rr = RNG(seed), lean = rr.range(-0.08, 0.08); g.position.set(p.x, y, p.z);
  g.add(mesh11([
    { geo: jitter(G.dodeca(0.42), 0.06, seed), color: MUD[0], o: { y: 0.02, sy: 0.32 } },
    { geo: G.cyl(0.07, 0.09, 2.2, 6), color: WOODD, o: { y: 1.1, rz: lean } },
    ...[0.5, 0.9, 1.3, 1.7].map((h) => ({ geo: G.box(0.16, 0.025, 0.04), color: 0xe8dcc0, o: { x: -(h - 1.1) * lean + 0.02, y: h, z: 0.08, rz: lean } })),
    { geo: G.cyl(0.11, 0.11, 0.08, 6), color: WOODD, o: { x: -1.1 * lean, y: 2.2, rz: lean } }
  ]));
  const bp = [];
  for (let j = 0; j < 7; j++) {
    const a = j * 0.9 + rr.range(-0.2, 0.2), d = 0.13 + rr.range(0, 0.05), h = rr.range(1.3, 1.85);
    bp.push({ geo: G.cyl(0.014, 0.018, h, 4), color: j % 2 ? 0x9a7a44 : 0xb08c50, o: { x: Math.sin(a) * d, y: h / 2 + 0.05, z: Math.cos(a) * d, rx: Math.cos(a) * 0.06, rz: -Math.sin(a) * 0.06 } });
    bp.push({ geo: G.cone(0.04, 0.2, 4), color: PLUME[j % 3], o: { x: Math.sin(a) * d * 1.1, y: h + 0.12, z: Math.cos(a) * d * 1.1 } });
  }
  bp.push({ geo: G.torus(0.19, 0.022, 3, 10), color: RED, o: { y: 0.62, rx: Math.PI / 2 } }, { geo: G.torus(0.18, 0.022, 3, 10), color: RED, o: { y: 1.22, rx: Math.PI / 2 } });
  const bundle = mesh11(bp); g.add(bundle);
  const aura = new THREE.Sprite((AURA11 ||= new THREE.SpriteMaterial({ map: tex('dot'), color: 0x1a1028, transparent: true, opacity: 0.42, depthWrite: false }))); aura.scale.set(2.0, 2.4, 1); aura.position.y = 1.1; aura.renderOrder = 2; g.add(aura);
  const stubs = mesh11([0, 1, 2].map((j) => ({ geo: G.cyl(0.015, 0.018, 0.5 + j * 0.12, 4), color: 0x9a7a44, o: { x: 0.3 - j * 0.25, y: 0.06, z: 0.25 + j * 0.1, rz: Math.PI / 2, ry: j * 0.9 } }))); stubs.visible = false; g.add(stubs);
  const it = { k: p.k, x: p.x, z: p.z, mesh: g, pulled: false };
  it.setPulled = (b) => { it.pulled = !!b; bundle.visible = aura.visible = !b; stubs.visible = !!b; };
  return it;
}
// a flame for an oil lamp, swaying on its own (a seed of its own, never one beat: build7's fire)
const flameGeo = () => geo11('flame11', () => bake([{ geo: G.cone(0.055, 0.22, 6), color: 0x8c8c8c, o: { y: 0.11 } }, { geo: G.cone(0.034, 0.15, 5), color: 0xffffff, o: { y: 0.075 } }]));
function flame11(seed) {
  const f = new THREE.Mesh(flameGeo(), (FLAME11 ||= new THREE.MeshBasicMaterial({ color: 0xffa848, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
  f.renderOrder = 2.2;
  f.onBeforeRender = () => { const t = R.time * 5 + seed; f.scale.set(1 + (noise2(t, seed) - 0.5) * 0.3, 1 + (noise2(t * 1.3, seed + 7) - 0.5) * 0.5, 1 + (noise2(t * 0.9, seed + 3) - 0.5) * 0.3); };
  return f;
}
// an oil lamp («λυχνάρι») on a stone post (the Deep Pool's two, §10): a clay lamp with its nozzle on a flat cap stone. Lit,
// a small flame over the nozzle and its glow; light: the pool of light world11 lays while it burns (light.js)
function lampProp(x, y, z, seed) {
  const g = new THREE.Group(); g.position.set(x, y, z);
  g.add(mesh11([
    { geo: jitter(G.box(0.42, 1.0, 0.42), 0.03, seed), color: OLD[seed % 4], o: { y: 0.5 }, top: 1.1 },
    { geo: jitter(G.box(0.56, 0.1, 0.56), 0.02, seed + 1), color: LIME[seed % 5], o: { y: 1.05 } },
    { geo: G.lathe([[0.02, 0], [0.12, 0.02], [0.15, 0.06], [0.12, 0.1], [0.04, 0.11]], 9), color: CLAY, o: { y: 1.1 } },
    { geo: G.box(0.1, 0.05, 0.08), color: CLAY, o: { x: 0.16, y: 1.17 } }
  ]));
  const fl = flame11(seed * 1.7); fl.position.set(0.19, 1.2, 0); fl.visible = false; g.add(fl);
  const gl = new THREE.Sprite(glowSpr(0xffb860, 0.7)); gl.scale.setScalar(1.5); gl.position.set(0.19, 1.32, 0); gl.renderOrder = 2.3; gl.visible = false; g.add(gl);
  return { g, fl, gl, light: { x: x + 0.19, y: y + 1.6, z, color: 0xffb060, intensity: 14, range: 9, flicker: 0.18 } };
}
// the bridge's pier (§4), in its own frame (x across the bridge, along the flood; z along the bridge): the old pier, dark and
// mossed at the waterline, its cutwaters pointing up and down the river; on it the new pier of pale stone up to the deck, a
// string course between them, the deck and its parapets over it
const pierParts = (k) => [
  // (the old footing round its foot, a low drum of masonry ringed with rough stones the floods have rolled against it: it
  // fills the pier's blocked disc, r 3.2, so a hero walking round it meets stone)
  { geo: jitter(G.cyl(2.9, 3.15, 0.42, 12), 0.06, 1395 + k), color: OLD[(k + 3) % 4], o: { y: 0.16 }, top: 1.04 },
  ...Array.from({ length: 9 }, (_, j) => { const a = (j / 9) * 6.28 + k * 0.4, r = 0.42 + ((j * 7 + k) % 3) * 0.1; return { geo: jitter(G.ico(r, 0), 0.08, 1380 + j + k * 9), color: j % 3 ? OLD[j % 4] : MOSS[j % 3], o: { x: Math.sin(a) * 2.75, y: r * 0.45, z: Math.cos(a) * 2.75, sy: 0.7 } }; }),
  { geo: jitter(G.box(1.9, 1.95, 2.6), 0.04, 1400 + k), color: OLD[k % 4], o: { y: 0.35 }, top: 1.05 },
  ...[-1, 1].map((s) => ({ geo: jitter(G.cyl(1.5, 1.5, 1.95, 3), 0.04, 1410 + k + s), color: OLD[(k + 1) % 4], o: { x: s * 1.7, y: 0.35, ry: (s * Math.PI) / 2 } })),
  ...[-1, 1].map((s) => ({ geo: G.cone(1.5, 0.75, 3), color: OLD[(k + 2) % 4], o: { x: s * 1.7, y: 1.7, ry: (s * Math.PI) / 2 } })),
  { geo: G.box(1.98, 0.36, 2.68), color: MOSS[k % 3], o: { y: 0.18 } },
  { geo: jitter(G.box(3.9, 0.2, 2.8), 0.02, 1420 + k), color: LIME[3], o: { y: 1.4 }, top: 1.1 },
  { geo: jitter(G.box(3.6, DECK - 1.92, 2.6), 0.03, 1430 + k), color: NEW[k % 4], o: { y: 1.5 + (DECK - 1.92) / 2 }, top: 1.06 },
  { geo: G.box(BW + 0.2, 0.42, 2.62), color: NEW[(k + 2) % 4], o: { y: DECK - 0.21 }, top: 1.1 },
  ...[-1, 1].map((s) => ({ geo: G.box(0.34, 0.54, 2.6), color: LIME[(k + 1) % 5], o: { x: s * (BW / 2 - 0.05), y: DECK + 0.27 }, top: 1.1 }))
];
// one span of the bridge from a to b (in its own frame: z from a to b, x across, y up): the arch ring of voussoirs on its
// springing, the spandrel over it, the deck and its two parapets. o: { ya, yb: the deck's top at a and at b; hump: how much
// more at the middle; spring: the springing's height; missing: the arch's middle and what stands on it are not there until
// setBuilt brings them up out of the flood, from both sides in, the keystone last; timber: the centering under a span not
// yet closed; abutA, abutB: a mass of masonry on the bank at that end; seed }
function span11(a, b, o) {
  const sp = Math.hypot(b.x - a.x, b.z - a.z); if (!(sp > 2)) return null;
  const g = new THREE.Group(); g.position.set(a.x, 0, a.z); g.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
  const ys = o.spring ?? ARCH_Y, hump = o.hump || 0, seed = o.seed || 1, deckY = (s) => o.ya + ((o.yb - o.ya) * s) / sp + hump * Math.sin(Math.PI * clamp(s / sp, 0, 1));
  // (the rise: a fifth of the span, as high as the deck lets the ring stand under it all along; a sloping deck, the ramp's,
  // lowers it)
  const ringTop = (f, s) => { const R0 = (sp * sp) / 4 / (2 * f) + f / 2, d = s - sp / 2, R2 = R0 + RING; return ys + f - R0 + Math.sqrt(Math.max(0, R2 * R2 - d * d)); };
  let f = clamp(Math.min(sp * 0.2, deckY(sp / 2) - 0.42 - RING - ys - 0.12), 0.6, 3.6);
  for (let t = 0; t < 14 && f > 0.6; t++) { let ok = true; for (let u = 0.04; u < 1 && ok; u += 0.04) ok = ringTop(f, u * sp) <= deckY(u * sp) - 0.5; if (ok) break; f = Math.max(0.6, f * 0.88); }
  const Rr = (sp * sp) / 4 / (2 * f) + f / 2, yc = ys + f - Rr, ph0 = Math.asin(clamp(sp / 2 / Rr, 0, 1));
  const n = Math.max(9, 2 * Math.round((2 * ph0 * Rr) / 0.9 / 2) + 1), mid = (n - 1) / 2, gap = o.missing ? Math.max(1, Math.floor(n * 0.22)) : -1;
  const stat = [], mov = [];
  for (let i = 0; i < n; i++) {
    const ph = -ph0 + ((i + 0.5) / n) * 2 * ph0, rc = Rr + RING / 2, p = { x: 0, y: yc + rc * Math.cos(ph), z: sp / 2 + rc * Math.sin(ph), rx: ph, sx: BW, sy: RING, sz: (2 * ph0 * Rr) / n - 0.035, color: NEW[(i + seed) % 4], top: 1.08 };
    if (Math.abs(i - mid) <= gap) mov.push({ ...p, t0: (1 - Math.abs(i - mid) / Math.max(1, gap)) * 0.42, dt: 0.3 }); else stat.push(p);
  }
  const m = Math.max(6, Math.round(sp / 1.5)), ds = sp / m, ext = (s) => { const d = s - sp / 2, R2 = Rr + RING; return Math.abs(d) < R2 ? yc + Math.sqrt(R2 * R2 - d * d) : ys; };
  for (let j = 0; j < m; j++) {
    const s0 = j * ds, sc = s0 + ds / 2, top = deckY(sc), bot = Math.min(ext(s0), ext(s0 + ds)) - 0.05, hh = top - 0.42 - bot, k = 1 - Math.abs(sc - sp / 2) / (sp * 0.23);
    const gone = !!o.missing && k > 0, list = gone ? mov : stat, at = (kind) => (gone ? { t0: 0.55 + k * 0.24 + kind * 0.03, dt: 0.12 } : {});
    if (hh > 0.08) list.push({ x: 0, y: bot + hh / 2, z: sc, sx: BW - 0.12, sy: hh, sz: ds - 0.02, color: LIME[(j + seed) % 5], ...at(0) });
    list.push({ x: 0, y: top - 0.21, z: sc, sx: BW + 0.2, sy: 0.42, sz: ds - 0.015, color: NEW[(j + 1) % 4], top: 1.1, ...at(1) });
    for (const side of [-1, 1]) list.push({ x: side * (BW / 2 - 0.05), y: top + 0.27, z: sc, sx: 0.34, sy: 0.54, sz: ds - 0.03, color: LIME[(j + (side > 0 ? 2 : 3)) % 5], top: 1.1, ...at(side > 0 ? 3 : 2) });
  }
  // (the abutments: masonry on the bank from the water's edge back d m (abutA, abutB: d, or true for 2.5), up to the deck,
  // its parapets on it)
  for (const [on, end, yt] of [[o.abutA, 0, o.ya], [o.abutB, 1, o.yb]]) {
    const d = on === true ? 2.5 : +on || 0; if (!(d > 0)) continue;
    const z0 = end ? sp + d / 2 - 0.05 : 0.05 - d / 2;
    stat.push({ x: 0, y: (yt - 0.7) / 2, z: z0, sx: BW + 0.6, sy: yt + 0.7, sz: d, color: OLD[seed % 4], top: 1.06 });
    for (const side of [-1, 1]) stat.push({ x: side * (BW / 2 - 0.05), y: yt + 0.27, z: z0, sx: 0.34, sy: 0.54, sz: d, color: LIME[(seed + 1) % 5], top: 1.1 });
  }
  if (stat.length) g.add(mesh11(stat.map((p) => ({ geo: G.box(p.sx, p.sy, p.sz), color: p.color, o: { x: p.x, y: p.y, z: p.z, rx: p.rx || 0 }, top: p.top }))));
  let im = null;
  if (mov.length) {
    im = new THREE.InstancedMesh(geo11('ubox11', () => bake([{ geo: G.box(1, 1, 1), color: 0xffffff, top: 1.08 }])), mat11(), mov.length);
    im.frustumCulled = false; im.castShadow = im.receiveShadow = false;
    mov.forEach((p, i) => im.setColorAt(i, _C.set(p.color)));
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    g.add(im);
  }
  let tim = null;
  if (o.timber) {
    const tp = [];
    for (const side of [-1, 1]) {
      const tx = side * (BW / 2 - 0.5);
      for (let j = 0; j < 9; j++) { const ph = -ph0 * 0.62 + (j / 8) * ph0 * 1.24, r = Rr - 0.14; tp.push({ geo: G.box(0.16, 0.22, (ph0 * 1.24 * Rr) / 8 + 0.05), color: j % 2 ? WOOD : WOODD, o: { x: tx, y: yc + r * Math.cos(ph), z: sp / 2 + r * Math.sin(ph), rx: ph } }); }
      for (const u of [-0.45, 0, 0.45]) { const s = sp / 2 + u * sp * 0.5, ty = yc + Math.sqrt(Math.max(0, (Rr - 0.25) ** 2 - (s - sp / 2) ** 2)); tp.push({ geo: G.cyl(0.08, 0.1, ty + 0.8, 5), color: WOODD, o: { x: tx, y: (ty - 0.8) / 2, z: s } }); }
    }
    for (const u of [-0.3, 0, 0.3]) tp.push({ geo: G.box(BW - 0.8, 0.12, 0.14), color: WOOD, o: { y: yc + (Rr - 0.22) * Math.cos(u * ph0), z: sp / 2 + (Rr - 0.22) * Math.sin(u * ph0) } });
    tim = mesh11(tp); g.add(tim);
  }
  const h = { mesh: g, u: -1, span: sp };
  h.setBuilt = (u) => {
    u = clamp(+u || 0, 0, 1); h.u = u;
    if (im) {
      mov.forEach((p, i) => {
        const e = u >= 1 ? 1 : ease(clamp((u - p.t0) / p.dt, 0, 1));
        im.setMatrixAt(i, e <= 0 ? _M.makeScale(0, 0, 0) : TRS(p.x, p.y - (1 - e) * 6.5, p.z, 0, p.sx, p.sy, p.sz, (p.rx || 0) + (1 - e) * 0.6));
      });
      im.instanceMatrix.needsUpdate = true;
    }
    if (tim) tim.visible = u < 0.999;
  };
  h.setBuilt(0);
  return h;
}

// ---------- act11Level ----------
export function act11Level(L, lvl) {
  const group = lvl?.isObject3D ? lvl : lvl?.group || new THREE.Group(), S = L?.spots || {}, type = L?.type;
  const A = { type, light: light11(type), posts: [], springs: [], piers: [], arches: [], lamps: [], keystone: null, ring: null, bread: null, river: null, reeds: null, willows: null, quarry: null, blocks: null, tents: null, kiln: null, hut: null, rim: null, foot: null,
    deck: null, pool: null, bars: null, fords: null, foam: null, lanes: null, nameStone: null, fire: null, camp: null, baked: null, all: [] };
  if (!L) { if (lvl && !lvl.isObject3D) lvl.act11 = A; return A; }
  LAST.L = L; LAST.type = type;
  LIME = type === 'bridge' ? LIME_N : LIME_D; NEW = type === 'bridge' ? NEW_N : NEW_D;
  const gy = (x, z) => { try { return L.hgt ? groundY(L, x, z) : 0; } catch (e) { return 0; } };
  const add = (m) => { if (m) { group.add(m); A.all.push(m); } return m; };
  const cell = (x, z) => { const cx = Math.floor(x), cz = Math.floor(z); return cx < 0 || cz < 0 || cx >= L.w || cz >= L.h ? -1 : cz * L.w + cx; };
  const lowAt = (x, z) => { const i = cell(x, z); return i >= 0 && !!L.low?.[i]; };
  const wetAt = (x, z) => { const i = cell(x, z); return i >= 0 && !!(L.low?.[i] || L.wade?.[i]); };
  const floorAt = (x, z) => { const i = cell(x, z); return i >= 0 && !!L.cells?.[i]; };
  const hiQ = R.quality >= 1, night = type === 'bridge', ld = A.light, sh = shadeBuf(L, ld), W = water11(), seed = (L.seed || 1) >>> 0;
  const spot = (p) => p && Number.isFinite(p.x) && Number.isFinite(p.z);
  const list = (v) => (Array.isArray(v) ? v.filter(spot) : []);
  const lamps = [];
  if (type === 'reeds') {
    // ---- the flood along the west side, brown-green under the dusk; after the act it runs slower (setCalm) ----
    const rv = floodMesh(L, S.riverLine, -0.3, W.dusk, false);
    if (rv) { add(rv); const h = A.river = { mesh: rv, calm: false }; h.setCalm = (b) => { h.calm = !!b; FLOW.dusk = b ? 0.14 : 0.42; }; }
    // ---- the reedbeds: one instanced mesh a bed, thinner toward its edges, none on the path, a few at the water's lip; and
    // the dim under each bed and its shadow on the ground east of it ----
    const beds = new THREE.Group(), rg = reedGeo(), rm = reedMat(), keep = [...list(S.posts), ...list(S.springs)];
    const landNear = (x, z) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => floorAt(x + dx, z + dz));
    (L.reeds || []).forEach((b, bi) => {
      if (![b?.x0, b?.z0, b?.x1, b?.z1].every(Number.isFinite)) return;
      const bw = b.x1 - b.x0 + 1, bd = b.z1 - b.z0 + 1, n = Math.round(bw * bd * [0.55, 0.9, 1.1][clamp(R.quality | 0, 0, 2)]), br = RNG(((seed * 131 + b.x0 * 31 + b.z0 * 7 + bi) >>> 0) || 1), at = [];
      for (let j = 0; j < n * 1.6 && at.length < n; j++) {
        const x = br.range(b.x0, b.x1 + 1), z = br.range(b.z0, b.z1 + 1), e = Math.min(x - b.x0, b.x1 + 1 - x, z - b.z0, b.z1 + 1 - z), i = cell(x, z);
        if (br.next() > 0.3 + 0.7 * clamp(e / 1.8, 0, 1) || i < 0) continue;
        if (L.low?.[i] ? !landNear(x, z) : !L.cells?.[i] || L.trail?.[i]) continue;
        if (keep.some((q) => Math.hypot(q.x - x, q.z - z) < 1.4)) continue;
        at.push([x, z, br.range(0, 6.28), br.range(0.8, 1.18), br.range(0.85, 1.25), br.range(0.86, 1.1)]);
      }
      if (at.length) {
        const im = new THREE.InstancedMesh(rg, rm, at.length);
        at.forEach(([x, z, ry, s, sy, k], i) => { im.setMatrixAt(i, TRS(x, Math.max(gy(x, z), -0.45), z, ry, s, s * sy, s)); im.setColorAt(i, _C.setRGB(k, k * 0.98, k * 0.9)); });
        im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
        im.computeBoundingSphere(); im.castShadow = im.receiveShadow = false; beds.add(im);
      }
      sh.blob(b.x0 + bw / 2, b.z0 + bd / 2, (bw + 3.4) / 2, bd / 2 + 0.3, 0.14, 1.7);
    });
    if (beds.children.length) A.reeds = add(beds);
    // ---- the willows (§3): a short leaning bole, a pollard head, rods out of it and a crown of silvery grey-green high over
    // its pool of shade (narrower than the shade, so a hero in it is seen), a fringe hanging off its rim; one mesh a third of
    // the valley. The pool of shade is L.shade's, drawn a little longer away from the sun ----
    const wch = new Map();
    for (const t of list(S.willows)) {
      const y = gy(t.x, t.z), s = clamp(t.s || 1, 0.7, 1.4), wr = RNG(((t.x * 131 + t.z * 17) | 0) + 11), la = wr.range(0, 6.28), lean = wr.range(0.05, 0.22), lx = Math.sin(la), lz = Math.cos(la), p = [];
      // (the bole's foot within its blocked cell, r 0.5)
      for (let j = 0; j < 3; j++) p.push({ geo: jitter(G.cyl(Math.min(0.4, (0.38 - j * 0.05) * s), Math.min(0.48, (0.46 - j * 0.06) * s), 0.95 * s, 7), 0.04, 1200 + j), color: BARK11[(j + (t.x | 0)) % 3], o: { x: t.x + lx * lean * j * 0.55 * s, y: y + (0.47 + j * 0.88) * s, z: t.z + lz * lean * j * 0.55 * s, rx: lz * lean * 0.35, rz: -lx * lean * 0.35 } });
      const hx = t.x + lx * lean * 1.5 * s, hz = t.z + lz * lean * 1.5 * s, hy = y + 2.75 * s;
      p.push({ geo: jitter(G.dodeca(0.6 * s), 0.12, 1210), color: BARK11[1], o: { x: hx, y: hy, z: hz, sy: 0.7 } });
      for (let j = 0; j < 5; j++) { const a = (j / 5) * 6.28 + wr.range(-0.3, 0.3), tl = wr.range(0.35, 0.6); p.push({ geo: G.cyl(0.07 * s, 0.14 * s, 2.6 * s, 5), color: BARK11[j % 3], o: { x: hx + Math.sin(a) * 0.75 * s, y: hy + 1.1 * s, z: hz + Math.cos(a) * 0.75 * s, rx: Math.cos(a) * tl, rz: -Math.sin(a) * tl } }); }
      const nC = hiQ ? 7 : 5, nF = hiQ ? 9 : 6;
      for (let j = 0; j < nC; j++) { const a = (j / nC) * 6.28 + wr.range(-0.3, 0.3), d = j === 0 ? 0 : wr.range(1.0, 2.0) * s; p.push({ geo: jitter(G.ico(wr.range(1.2, 1.6) * s, R.quality >= 2 ? 1 : 0), 0.18, 1220 + j), color: LEAF11[j % 4], o: { x: hx + Math.sin(a) * d, y: y + (j === 0 ? 6.3 : wr.range(5.2, 5.9)) * s, z: hz + Math.cos(a) * d, sy: 0.68 } }); }
      for (let j = 0; j < nF; j++) { const a = (j / nF) * 6.28 + wr.range(-0.2, 0.2), d = wr.range(2.1, 2.6) * s, hl = wr.range(1.5, 2.0) * s; p.push({ geo: G.cone(0.32 * s, hl, 4), color: LEAF11[(j + 1) % 4], o: { x: hx + Math.sin(a) * d, y: y + 5.3 * s - hl / 2, z: hz + Math.cos(a) * d, rx: Math.PI, ry: a } }); }
      const key = Math.floor(t.z / 64); if (!wch.has(key)) wch.set(key, []); wch.get(key).push(...p);
      const r = clamp(t.r || 4, 2.5, 6);
      sh.blob(t.x, t.z, r * 1.25, r * 1.1, 0.4, r * 0.22);
    }
    if (wch.size) { const wg = new THREE.Group(); for (const [, p] of wch) wg.add(mesh11(p)); A.willows = add(wg); }
    // ---- the three measuring posts ----
    for (const p of list(S.posts)) { const it = postProp(p, gy(p.x, p.z), 1300 + (p.k || 0) * 17); add(it.mesh); A.posts.push(it); sh.streak(p.x, p.z, 2.2 * K11 * 0.8, 0.32, 0.3); }
    // ---- the Nine Waters' five here ----
    for (const p of list(S.springs)) { const it = springProp(p, gy(p.x, p.z), false, 1320 + (p.k || 0) * 7); add(it.mesh); A.springs.push(it); sh.streak(p.x, p.z - 0.54, 0.64 * K11, 1.05, 0.34); }
    // ---- the quarry under the east cliff: a floor of cut stone (slabs and their seams), the cut face stepped into the cliff,
    // the shear legs over a block on its way out; the cut blocks standing on its floor ----
    if (S.quarry && [S.quarry.x0, S.quarry.z0, S.quarry.x1, S.quarry.z1].every(Number.isFinite)) {
      const q = S.quarry, qp = [], qr = RNG((seed ^ 0x9a11) >>> 0), sx = hiQ ? 1.25 : 2.5, sz = hiQ ? 0.95 : 1.9;
      for (let z = q.z0 + sz / 2; z < q.z1 + 1; z += sz) for (let x = q.x0 + sx / 2; x < q.x1 + 1; x += sx) {
        if (qr.next() < 0.5 || !floorAt(x, z)) continue;
        const k = qr.range(0.62, 0.96), th = qr.range(0.06, 0.2);
        qp.push({ geo: jitter(G.box((sx - 0.06) * k, th, (sz - 0.06) * k), 0.02, 1240 + ((x * 7 + z) | 0) % 9), color: qr.next() < 0.6 ? qr.pick(LIME) : qr.pick(RUBBLE), o: { x: x + qr.range(-0.18, 0.18), y: gy(x, z) + th / 2, z: z + qr.range(-0.18, 0.18), ry: qr.range(-0.12, 0.12) }, top: 1.04 });
      }
      for (let z = q.z0 + 1.2; z <= q.z1; z += 2.4) for (let r = 0; r < 2; r++) {
        const x = q.x1 + 2.2 + r * 2.0; if (floorAt(x, z) || cell(x, z) < 0) continue;
        const hh = 1.5 + r * 1.0; qp.push({ geo: jitter(G.box(2.0, hh, 2.3), 0.03, 1250 + ((z | 0) % 7) + r), color: LIME[(r + (z | 0)) % 5], o: { x, y: Math.max(-0.2, gy(x, z) - 0.6) + hh / 2, z }, top: 1.12 });
      }
      const cx = q.x0 + 2.2, cz = (q.z0 + q.z1 + 1) / 2, y0 = gy(cx, cz);
      qp.push({ geo: G.cyl(0.07, 0.1, 5.0, 5), color: WOODD, o: { x: cx - 0.9, y: y0 + 2.4, z: cz, rz: -0.36 } }, { geo: G.cyl(0.07, 0.1, 5.0, 5), color: WOOD, o: { x: cx + 0.9, y: y0 + 2.4, z: cz, rz: 0.36 } },
        { geo: G.cyl(0.11, 0.11, 0.18, 8), color: 0x3a3a3e, o: { x: cx, y: y0 + 4.55, z: cz, rx: Math.PI / 2 } }, { geo: G.cyl(0.018, 0.018, 3.4, 4), color: 0x9a8a68, o: { x: cx, y: y0 + 2.8, z: cz } },
        { geo: jitter(G.box(1.2, 0.75, 0.85), 0.03, 1260), color: LIME[0], o: { x: cx, y: y0 + 0.75, z: cz }, top: 1.1 });
      sh.streak(cx, cz, 4.6 * K11 * 0.7, 0.9, 0.24);
      if (qp.length) A.quarry = add(mesh11(qp));
    }
    const bp = [];
    for (const b of list(S.blocks)) {
      const s = clamp(b.s || 1, 0.6, 1.6), rad = b.r > 0 && b.r <= 2.5 ? b.r : 0.8, w = 1.25 * s * clamp(rad / 0.8, 0.8, 1.5), y = gy(b.x, b.z), ry = hash2(b.x, b.z) * 0.6 - 0.3, hh = 0.85 * s, two = hash2(b.z, b.x) < 0.35;
      bp.push({ geo: jitter(G.box(w, hh, w * 0.72), 0.03, 1270 + (((b.x * 3 + b.z) | 0) % 13)), color: LIME[((b.x | 0) + (b.z | 0)) % 5], o: { x: b.x, y: y + hh / 2, z: b.z, ry }, top: 1.1 });
      if (two) bp.push({ geo: jitter(G.box(w * 0.7, hh * 0.8, w * 0.55), 0.03, 1290), color: LIME[(b.x | 0) % 5], o: { x: b.x + 0.1, y: y + hh * 1.4, z: b.z - 0.05, ry: ry + 0.2 }, top: 1.1 });
      bp.push({ geo: G.box(w * 0.8, 0.015, 0.03), color: 0x6a6458, o: { x: b.x, y: y + hh + 0.008, z: b.z, ry } });
      sh.streak(b.x, b.z, hh * (two ? 1.8 : 1) * K11, w, 0.4);
    }
    if (bp.length) A.blocks = add(mesh11(bp));
    // ---- the masons' camp: canvas tents, their bench of tools and stone stacked for the work ----
    const tg = [];
    for (const t of list(S.tents)) {
      const k = Math.abs((t.x * 7 + t.z) | 0) % 3;
      tg.push(bakeAt([
        { geo: prism(2.7, 1.75, 2.3), color: CANVAS[k], o: { ry: Math.PI / 2 } },
        { geo: G.cyl(0.035, 0.035, 2.9, 5), color: WOODD, o: { y: 1.78, rx: Math.PI / 2 } },
        ...[-1, 1].map((e) => ({ geo: G.cyl(0.04, 0.045, 1.8, 5), color: WOODD, o: { y: 0.9, z: e * 1.36 } })),
        { geo: G.shape([[-0.42, 0], [0.42, 0], [0, 1.12]], 0.02), color: 0x241e16, o: { z: 1.36 } },
        ...[-1, 1].map((e) => ({ geo: G.cyl(0.008, 0.008, 2.08, 3), color: 0x9a8a68, o: { y: 0.9, z: e * 1.88, rx: -e * 0.52 } }))
      ], t.x, gy(t.x, t.z), t.z, t.rot || 0));
      sh.streak(t.x, t.z, 1.75 * K11, 2.4, 0.42, 1.1);
    }
    const mc = spot(S.masons) ? S.masons : S.tents?.length ? { x: list(S.tents).reduce((a, t) => a + t.x, 0) / Math.max(1, list(S.tents).length), z: list(S.tents).reduce((a, t) => a + t.z, 0) / Math.max(1, list(S.tents).length) } : null;
    if (mc) {
      // (a place 3.2 m from the camp's middle, on open floor, clear of the tents, the kiln and the masons who stand there)
      const busy = [...list(S.tents).map((t) => [t, 2.6]), ...(spot(S.kiln) ? [[S.kiln, 2.8]] : []), ...list(S.npcs?.masons).map((m) => [m, 1.7]), ...(spot(S.npcs?.apprentice) ? [[S.npcs.apprentice, 1.7]] : [])];
      let x = NaN, z = NaN;
      for (let j = 0; j < 16 && !Number.isFinite(x); j++) { const a = j * 0.785 + (j >= 8 ? 0.39 : 0), d = j >= 8 ? 2.6 : 3.2, px = mc.x + Math.sin(a) * d, pz = mc.z + Math.cos(a) * d; if ([[0, 0], [1, 0], [-1, 0], [0, 0.5], [0, -0.5], [2.2, -0.65]].every(([dx, dz]) => floorAt(px + dx, pz + dz)) && busy.every(([q, r]) => Math.hypot(q.x - px, q.z - pz) > r && Math.hypot(q.x - px - 1.67, q.z - pz + 0.52) > r * 0.8)) { x = px; z = pz; } }
      if (Number.isFinite(x)) {
        tg.push(bakeAt([
          { geo: G.box(1.8, 0.08, 0.7), color: WOOD, o: { y: 0.78 } }, ...[[-0.8, -0.28], [0.8, -0.28], [-0.8, 0.28], [0.8, 0.28]].map(([a, b]) => ({ geo: G.box(0.07, 0.76, 0.07), color: WOODD, o: { x: a, y: 0.38, z: b } })),
          { geo: G.cyl(0.025, 0.025, 0.32, 5), color: WOOD, o: { x: -0.5, y: 0.84, z: 0.05, rz: Math.PI / 2 } }, { geo: G.box(0.12, 0.12, 0.2), color: WOODD, o: { x: -0.32, y: 0.86, z: 0.05 } },
          { geo: G.box(0.22, 0.02, 0.03), color: 0x5a5e66, o: { x: 0.1, y: 0.83, z: -0.15, ry: 0.3 } }, { geo: G.box(0.2, 0.02, 0.03), color: 0x5a5e66, o: { x: 0.16, y: 0.83, z: -0.05, ry: -0.2 } },
          { geo: G.box(0.34, 0.015, 0.04), color: 0x8a7a5a, o: { x: 0.5, y: 0.83, z: 0.12 } }, { geo: G.box(0.04, 0.015, 0.24), color: 0x8a7a5a, o: { x: 0.65, y: 0.83, z: 0.02 } },
          { geo: jitter(G.box(0.5, 0.32, 0.38), 0.02, 1280), color: NEW[0], o: { x: 0.3, y: 0.98, z: 0.05 }, top: 1.1 },
          ...[0, 1, 2].map((j) => ({ geo: jitter(G.box(1.05, 0.55, 0.72), 0.03, 1282 + j), color: NEW[j % 4], o: { x: 1.75 + (j === 2 ? 0.08 : (j - 0.5) * 0.56), y: 0.28 + (j === 2 ? 0.55 : 0), z: 0, ry: j * 0.1 }, top: 1.1 }))
        ], x, gy(x, z), z, 0.3));
        sh.streak(x, z, 0.86 * K11, 1.8, 0.34); sh.streak(x + 1.67, z - 0.52, 1.1 * K11, 1.3, 0.38);
      }
    }
    if (tg.length) A.tents = add(merged(tg));
    // ---- the lime kiln: a squat round kiln of rubble, white at its lip, its draw-hole glowing; firewood and quicklime by it,
    // a thread of smoke (fx's smoke emitter) ----
    if (spot(S.kiln)) {
      const kl = S.kiln, y = gy(kl.x, kl.z), g = new THREE.Group(), kp = [
        { geo: jitter(G.lathe([[1.32, 0], [1.28, 0.6], [1.14, 1.5], [0.94, 2.1], [0.78, 2.18], [0.72, 2.0]], 10), 0.05, 1800), color: RUBBLE[0] },
        { geo: G.cyl(0.74, 0.74, 0.06, 10), color: 0xf0ece2, o: { y: 2.0 } },
        { geo: G.box(0.62, 0.74, 0.4), color: 0x1a120c, o: { y: 0.38, z: 1.17 } },
        { geo: jitter(G.box(0.86, 0.16, 0.46), 0.02, 1801), color: RUBBLE[2], o: { y: 0.82, z: 1.2 } }
      ];
      for (let j = 0; j < 6; j++) kp.push({ geo: G.cyl(0.09, 0.1, 1.3, 5), color: j % 2 ? WOOD : WOODD, o: { x: 2.1 + (j % 3) * 0.2 - 0.2, y: 0.1 + Math.floor(j / 3) * 0.18, z: (j % 3) * 0.2 - 0.2, rx: Math.PI / 2 } });
      for (let j = 0; j < 5; j++) kp.push({ geo: jitter(G.dodeca(0.16 + (j % 2) * 0.06), 0.03, 1810 + j), color: 0xf0ece2, o: { x: -2.0 + (j % 3) * 0.28, y: 0.1, z: 0.3 - Math.floor(j / 3) * 0.32, sy: 0.75 } });
      g.position.set(kl.x, y, kl.z); g.add(mesh11(kp));
      const glow = new THREE.Mesh(geo11('kilnGlow', () => new THREE.PlaneGeometry(0.52, 0.58)), glow11(0xff7a30, 0.8)); glow.position.set(0, 0.34, 1.38); glow.renderOrder = 2.2; g.add(glow);
      A.kiln = add(g);
      lvl?.emitters?.push?.({ x: kl.x, y: y + 2.3, z: kl.z, type: 'smoke', s: 1 });
      sh.streak(kl.x, kl.z, 2.2 * K11, 2.7, 0.42, 1.2);
    }
    // ---- the Ferryman's Hut at the camp: stone walls under reed thatch, an oar by the door, the ferry's rope coiled; and the
    // post the ferry was moored to at the water's edge west of it, its rope cut (the ferry went down the flood, empty) ----
    if (spot(S.hut)) {
      const hu = S.hut, y = gy(hu.x, hu.z), hp = [
        { geo: jitter(G.box(3.4, 1.9, 2.8), 0.05, 1820), color: RUBBLE[1], o: { y: 0.95 }, top: 1.05 },
        { geo: G.box(0.86, 1.42, 0.08), color: 0x1e1812, o: { y: 0.71, z: 1.41 } },
        { geo: G.box(0.42, 0.36, 0.08), color: 0x1e1812, o: { x: 1.0, y: 1.25, z: 1.41 } },
        { geo: jitter(prism(3.9, 1.35, 3.4), 0.06, 1821), color: THATCH[0], o: { y: 1.88 } },
        { geo: G.cyl(0.13, 0.13, 3.95, 6), color: THATCH[1], o: { y: 3.2, rz: Math.PI / 2 } },
        { geo: G.box(1.4, 0.42, 0.42), color: WOOD, o: { x: -0.9, y: 0.21, z: 1.75 } },
        { geo: G.box(0.1, 2.4, 0.1), color: WOODD, o: { x: -1.62, y: 1.15, z: 1.5, rz: 0.22 } }, { geo: G.box(0.26, 0.5, 0.05), color: WOODD, o: { x: -1.38, y: 0.25, z: 1.5, rz: 0.22 } },
        { geo: G.torus(0.26, 0.05, 4, 10), color: 0x9a8a68, o: { x: 0.55, y: 0.06, z: 1.75, rx: Math.PI / 2 } }
      ];
      for (let j = 0; j < 6; j++) hp.push({ geo: G.cyl(0.018, 0.022, 1.7, 4), color: THATCH[j % 3], o: { x: 1.82 + (j % 3) * 0.06, y: 0.85, z: -0.6 + j * 0.14, rz: -0.2 } });
      A.hut = add(merged([bakeAt(hp, hu.x, y, hu.z, hu.rot || 0)]));
      sh.streak(hu.x, hu.z, 3.2 * K11, 3.6, 0.45, 1.4);
      for (let d = 3; d < 18; d += 0.5) {
        if (!lowAt(hu.x - d, hu.z)) continue;
        const mx = hu.x - d + 1.3, mz = hu.z, my = gy(mx, mz);
        add(mesh11([{ geo: G.cyl(0.1, 0.12, 1.5, 6), color: WOODD, o: { x: mx, y: my + 0.6, z: mz } }, { geo: G.torus(0.13, 0.035, 4, 8), color: 0x9a8a68, o: { x: mx, y: my + 0.95, z: mz, rx: Math.PI / 2 } }, { geo: G.cyl(0.025, 0.02, 0.9, 4), color: 0x9a8a68, o: { x: mx - 0.42, y: my + 0.72, z: mz + 0.05, rz: 1.05 } }]));
        sh.streak(mx, mz, 1.5 * K11, 0.3, 0.3);
        break;
      }
    }
    // ---- the Stone-yard (§3): its rim of cut blocks (one or two a wall cell), chippings on its floor; the keystone on its
    // cradle at the middle; his ring and the masons' bread and salt for the fight ----
    if (spot(S.arena)) {
      const ar = S.arena, rp = [], r2 = RNG((seed ^ 0xb411) >>> 0);
      for (const c of list(S.rimWall)) {
        const y = gy(c.x, c.z), hh = r2.range(0.75, 1.1), ry = Math.atan2(c.x - ar.x, c.z - ar.z) + r2.range(-0.15, 0.15), two = r2.next() < 0.3;
        rp.push({ geo: jitter(G.box(0.98, hh, 0.9), 0.04, 1700 + (Math.abs((c.x * 7 + c.z) | 0) % 17)), color: r2.pick(LIME), o: { x: c.x, y: y + hh / 2, z: c.z, ry }, top: 1.1 });
        if (two) rp.push({ geo: jitter(G.box(0.8, 0.5, 0.7), 0.04, 1720 + (Math.abs((c.x + c.z * 3) | 0) % 13)), color: r2.pick(NEW), o: { x: c.x + r2.range(-0.08, 0.08), y: y + hh + 0.25, z: c.z, ry: ry + r2.range(-0.3, 0.3) }, top: 1.12 });
        sh.streak(c.x, c.z, (hh + (two ? 0.5 : 0)) * K11, 0.95, 0.3);
      }
      const kx = S.keystone?.x ?? ar.x, kz = S.keystone?.z ?? ar.z;
      for (let j = 0; j < (hiQ ? 150 : 60); j++) {
        const a = r2.range(0, 6.28), d = Math.sqrt(r2.next()) * Math.max(1, (ar.r || 15) - 1.6), x = ar.x + Math.sin(a) * d, z = ar.z + Math.cos(a) * d;
        if (Math.hypot(x - kx, z - kz) < 1.3 || !floorAt(x, z)) continue;
        rp.push({ geo: G.box(r2.range(0.06, 0.16), 0.03, r2.range(0.05, 0.12)), color: r2.pick(NEW), o: { x, y: gy(x, z) + 0.02, z, ry: r2.range(0, 3.14) } });
      }
      if (rp.length) A.rim = add(mesh11(rp));
    }
    if (spot(S.keystone)) {
      const kp = S.keystone, y = gy(kp.x, kp.z), g = new THREE.Group(); g.position.set(kp.x, y, kp.z);
      const parts = [
        { geo: G.shape([[-0.5, 0], [0.5, 0], [0.7, 0.92], [-0.7, 0.92]], 0.95), color: NEW[2], o: { y: 0.6 }, top: 1.1 },
        { geo: G.box(0.05, 0.3, 0.02), color: 0x6a6052, o: { x: -0.12, y: 1.05, z: 0.48, rz: 0.5 } }, { geo: G.box(0.05, 0.3, 0.02), color: 0x6a6052, o: { x: 0.12, y: 1.05, z: 0.48, rz: -0.5 } }
      ];
      for (const sx of [-0.55, 0.55]) parts.push({ geo: G.box(0.16, 0.6, 1.1), color: WOOD, o: { x: sx, y: 0.3 } }, { geo: G.box(0.3, 0.12, 1.25), color: WOODD, o: { x: sx, y: 0.6 } });
      g.add(mesh11(parts));
      const nm = new THREE.Mesh(geo11('keyQ', () => new THREE.PlaneGeometry(1.15, 0.29)), decal11(nameTex(), 0x3a3228, 0.92)); nm.position.set(0, 0.88, 0.482); nm.renderOrder = 2; nm.visible = false; g.add(nm);
      g.userData.setNamed = (b) => { nm.visible = !!b; g.userData.named = !!b; };
      g.userData.top = { x: kp.x, y: y + 1.52, z: kp.z };
      A.keystone = add(g); sh.streak(kp.x, kp.z, 1.52 * K11, 1.45, 0.4);
    }
    // (the ring: a mason's ring of bronze on a flat cut stone inside the rim, where he dropped it; given, he has it back. Its
    // spot is open floor: the stone lies flat, a step)
    if (spot(S.yardRing)) {
      const p = S.yardRing, g = new THREE.Group(); g.position.set(p.x, gy(p.x, p.z), p.z);
      g.add(mesh11([{ geo: jitter(G.box(0.9, 0.14, 0.7), 0.02, 1401), color: LIME[1], o: { y: 0.07 }, top: 1.12 }]));
      const ring = mesh11([{ geo: G.torus(0.14, 0.035, 4, 14), color: 0xc8a050, o: { y: 0.17, rx: Math.PI / 2 } }, { geo: G.box(0.07, 0.04, 0.07), color: 0xe8d8a0, o: { y: 0.18, z: 0.14 } }]); ring.visible = false; g.add(ring);
      const hl = halo(1.4, 0xffe2a0); g.add(hl); add(g);
      const it = A.ring = { x: p.x, z: p.z, mesh: g, ready: false, given: false };
      it.setReady = (b) => { it.ready = !!b; ring.visible = it.ready && !it.given; hl.visible = it.ready && !it.given; };
      it.setGiven = (b) => { it.given = !!b; ring.visible = it.ready && !it.given; hl.visible = it.ready && !it.given; };
      sh.streak(p.x, p.z, 0.2 * K11, 0.9, 0.3);
    }
    // (the bread and salt on a cloth on a flat stone by the keystone; given, they lie on the keystone)
    if (spot(S.yardBread)) {
      const p = S.yardBread, g = new THREE.Group(); g.position.set(p.x, gy(p.x, p.z), p.z);
      const bread = (y) => [
        { geo: G.box(0.62, 0.02, 0.62), color: 0xf2ece0, o: { y } }, { geo: G.box(0.66, 0.021, 0.08), color: RED, o: { y, z: 0.28 } }, { geo: G.box(0.66, 0.021, 0.08), color: RED, o: { y, z: -0.28 } },
        { geo: G.ball(0.2, 9, 6), color: 0xa8743c, o: { x: -0.06, y: y + 0.09, sy: 0.5 } }, { geo: G.ball(0.15, 8, 5), color: 0xc89058, o: { x: -0.06, y: y + 0.14, sy: 0.32 } },
        { geo: G.lathe([[0.02, 0], [0.08, 0.01], [0.1, 0.06], [0.09, 0.07]], 8), color: 0x8a5a34, o: { x: 0.18, y: y + 0.01, z: 0.12 } }, { geo: G.cyl(0.075, 0.075, 0.02, 8), color: 0xfafaf6, o: { x: 0.18, y: y + 0.06, z: 0.12 } }
      ];
      g.add(mesh11([{ geo: jitter(G.box(0.9, 0.14, 0.8), 0.02, 1402), color: LIME[3], o: { y: 0.07 }, top: 1.1 }]));
      const here = mesh11(bread(0.15)); here.visible = false; g.add(here);
      const hl = halo(1.4, 0xffe2a0); g.add(hl); add(g);
      let laid = null;
      const top = A.keystone?.userData.top;
      if (top) { laid = mesh11(bread(0)); laid.position.set(top.x, top.y, top.z); laid.visible = false; add(laid); }
      const it = A.bread = { x: p.x, z: p.z, mesh: g, ready: false, given: false };
      it.setReady = (b) => { it.ready = !!b; here.visible = it.ready && !it.given; hl.visible = it.ready && !it.given; };
      it.setGiven = (b) => { it.given = !!b; here.visible = it.ready && !it.given; hl.visible = it.ready && !it.given; if (laid) laid.visible = it.given; else if (it.given) here.visible = true; };
      sh.streak(p.x, p.z, 0.2 * K11, 0.95, 0.3);
    }
    // ---- the Bridge-foot: two waymark stones and the first paving of the way down to the bridge ----
    if (spot(S.bridgeFoot)) {
      const bf = S.bridgeFoot, y = gy(bf.x, bf.z), fp = [];
      for (const sx of [-1.9, 1.9]) fp.push({ geo: jitter(G.box(0.55, 1.25, 0.5), 0.04, 1830 + (sx > 0 ? 1 : 0)), color: LIME[sx > 0 ? 1 : 3], o: { x: bf.x + sx, y: y + 0.62, z: bf.z }, top: 1.1 }, { geo: G.box(0.62, 0.1, 0.58), color: NEW[1], o: { x: bf.x + sx, y: y + 1.3, z: bf.z } });
      for (let j = 0; j < 6; j++) fp.push({ geo: jitter(G.box(1.3, 0.08, 0.95), 0.02, 1840 + j), color: NEW[j % 4], o: { x: bf.x + ((j % 2) - 0.5) * 1.36, y: y + 0.04, z: bf.z - 1.0 + Math.floor(j / 2) * 1.0 } });
      A.foot = add(mesh11(fp));
      for (const sx of [-1.9, 1.9]) sh.streak(bf.x + sx, bf.z, 1.35 * K11, 0.55, 0.36);
    }
  }
  if (type === 'bridge') {
    // ---- the flood across the zone, dark with silver under the moon; the fords' shallow water and their stepping stones; the
    // foam at the bars' heads; the Deep Pool turning (setCalm: it lies down, and the flood with it) ----
    const rv = floodMesh(L, S.riverLine, -0.3, W.night, true);
    if (rv) { add(rv); const h = A.river = { mesh: rv, calm: false }; h.setCalm = (b) => { h.calm = !!b; FLOW.night = b ? 0.16 : 0.5; }; }
    const fd = fordMesh(L, W.ford), fg = new THREE.Group();
    if (fd) fg.add(fd);
    if (L.wade) {
      const sp = [], wr = RNG((seed ^ 0x5f11) >>> 0);
      for (let i = 0; i < L.w * L.h; i++) if (L.wade[i] && wr.next() < 0.1) { const x = (i % L.w) + wr.range(0.25, 0.75), z = Math.floor(i / L.w) + wr.range(0.25, 0.75); sp.push({ geo: jitter(G.ico(wr.range(0.24, 0.34), 0), 0.05, 1580 + (i % 11)), color: wr.pick(SLATE), o: { x, y: 0.06, z, sy: 0.38, ry: wr.range(0, 3) }, top: 1.1 }); }
      if (sp.length) fg.add(mesh11(sp));
    }
    if (fg.children.length) A.fords = add(fg);
    A.foam = add(foamMesh(list(S.bars), true, W.foam));
    if (spot(S.pool)) {
      const pm = poolMesh(S.pool, W.pool); add(pm);
      const h = A.pool = { x: S.pool.x, z: S.pool.z, mesh: pm, calm: false };
      h.setCalm = (b) => { h.calm = !!b; FLOW.swirl = b ? 0.03 : 0.32; W.pool.color.set(b ? 0xb8c8dc : 0xffffff); W.ford.opacity = b ? 0.42 : 0.62; W.foam.opacity = b ? 0.25 : 0.7; A.river?.setCalm(b); };
    }
    // ---- the bars: driftwood the flood left on them, pebbles; the lanes of the River's Stones (§7): a heap of loose stone at
    // each lane's head on the bank, scree down the first two thirds of it ----
    const bp = [];
    list(S.bars).forEach((b, bi) => {
      const br = RNG(1600 + bi * 13), rx = b.rx || 4, rz = b.rz || 3;
      for (let j = 0; j < 8; j++) {
        const a = br.range(0, 6.28), d = br.range(0.15, 0.7), x = b.x + Math.cos(a) * rx * d, z = b.z + Math.sin(a) * rz * d; if (!floorAt(x, z)) continue;
        if (j < 2) bp.push({ geo: G.cyl(0.12, 0.17, br.range(2.0, 3.4), 6), color: br.pick(DRIFT), o: { x, y: gy(x, z) + 0.13, z, rz: Math.PI / 2, ry: br.range(0, 3.14) } });
        else bp.push({ geo: jitter(G.ico(br.range(0.12, 0.3), 0), 0.04, 1610 + j), color: br.pick(SLATE), o: { x, y: gy(x, z) + 0.06, z, sy: 0.55 } });
      }
    });
    if (bp.length) A.bars = add(mesh11(bp));
    const lp = [];
    (L.lanes || []).forEach((ln, li) => {
      if (!spot(ln)) return;
      let ux = Math.sin(ln.dir || 0), uz = Math.cos(ln.dir || 0), x0 = ln.x, z0 = ln.z; const len = ln.len || 8, lr = RNG(1620 + li * 17);
      // (its head is the end on the bank: the other end is in the water)
      if (wetAt(x0, z0) && !wetAt(x0 + ux * len, z0 + uz * len)) { x0 += ux * len; z0 += uz * len; ux = -ux; uz = -uz; }
      for (let j = 0; j < 5; j++) { const x = x0 - ux * 0.8 + lr.range(-0.9, 0.9) * uz, z = z0 - uz * 0.8 - lr.range(-0.9, 0.9) * ux; lp.push({ geo: jitter(G.ico(lr.range(0.22, 0.4), 0), 0.06, 1630 + j), color: lr.pick(SLATE), o: { x, y: gy(x, z) + 0.12, z }, top: 1.1 }); }
      for (let j = 0; j < 7; j++) { const u = lr.range(0.1, 0.66) * len, v = lr.range(-1.1, 1.1), x = x0 + ux * u + uz * v, z = z0 + uz * u - ux * v; lp.push({ geo: jitter(G.oct(lr.range(0.08, 0.16)), 0.03, 1640 + j), color: lr.pick(SLATE), o: { x, y: Math.max(gy(x, z), -0.3) + 0.04, z, sy: 0.6, ry: lr.range(0, 3) } }); }
    });
    if (lp.length) A.lanes = add(mesh11(lp));
    // ---- the bridge (§4): the old piers on their bars and the new piers on them, the north bank's ramp to pier 1 (built), the
    // three arches (each one's middle missing until its pier is read: setBuilt), the deck and the south abutment; the old
    // foundation stone on the bar by each pier (setRead: its marks lit) ----
    const PR = [1, 2, 3].map((k) => list(S.piers).find((p) => p.k === k)).filter(Boolean);
    if (PR.length) {
      const line = list(S.bridgeLine);
      let tx = 0, tz = 1;
      { const a = PR.length > 1 ? PR[0] : line[0] || PR[0], b = PR.length > 1 ? PR[PR.length - 1] : line[line.length - 1] || PR[0], l = Math.hypot(b.x - a.x, b.z - a.z); if (l > 0.5) { tx = (b.x - a.x) / l; tz = (b.z - a.z) / l; } }
      const yaw = Math.atan2(tx, tz), face = (p, s) => ({ x: p.x + tx * 1.3 * s, z: p.z + tz * 1.3 * s }), near = (q, p) => Math.hypot(q.x - p.x, q.z - p.z) < 1.8;
      const iN = line.findIndex((p) => wetAt(p.x, p.z)); let iS = -1; for (let i = line.length - 1; i >= 0; i--) if (wetAt(line[i].x, line[i].z)) { iS = i; break; }
      const arch = (k) => (Array.isArray(S.arches) ? S.arches : []).find((q) => q?.k === k), first = PR[0], last = PR[PR.length - 1], rec3 = arch(last.k);
      // (the two abutments, gen11's blocked rectangles on the banks: the ramp springs from the north one's face, arch 3 lands
      // on the south one's; without them, where the line leaves the water and comes out of it)
      const along = (p) => (p.x - first.x) * tx + (p.z - first.z) * tz, abs = list(S.abutments);
      const abN = abs.filter((a) => along(a) < 0).sort((a, b) => along(a) - along(b))[0] || null, abS = abs.filter((a) => along(a) > along(last)).sort((a, b) => along(b) - along(a))[0] || null;
      const hdOf = (ab) => (Number.isFinite(ab?.hd) && ab.hd > 0.4 ? ab.hd : 1.5), faceOf = (ab, s) => ({ x: ab.x + tx * hdOf(ab) * s, z: ab.z + tz * hdOf(ab) * s });
      let pN = abN ? faceOf(abN, 1) : iN > 0 ? { x: line[iN - 1].x, z: line[iN - 1].z } : spot(S.ramp && { x: S.ramp.x0, z: S.ramp.z0 }) ? { x: S.ramp.x0 + tx * 1.5, z: S.ramp.z0 + tz * 1.5 } : { x: first.x - tx * 14, z: first.z - tz * 14 };
      if (Math.hypot(pN.x - first.x, pN.z - first.z) < 5) pN = { x: first.x - tx * 14, z: first.z - tz * 14 };
      let pS = abS ? faceOf(abS, -1) : iS >= 0 && iS < line.length - 1 ? { x: line[iS + 1].x, z: line[iS + 1].z } : rec3 && Number.isFinite(rec3.x1) ? { x: rec3.x1, z: rec3.z1 } : { x: last.x + tx * 18, z: last.z + tz * 18 };
      if (Math.hypot(pS.x - last.x, pS.z - last.z) < 5) pS = { x: last.x + tx * 18, z: last.z + tz * 18 };
      const dk = new THREE.Group(), ramp = span11(pN, face(first, -1), { ya: 2.6, yb: DECK, spring: 0.7, abutA: abN ? 2 * hdOf(abN) : true, seed: 1480 });
      if (ramp) dk.add(ramp.mesh);
      const pm = merged(PR.map((p) => bakeAt(pierParts(p.k), p.x, 0, p.z, yaw))); if (pm) dk.add(pm);
      A.deck = add(dk);
      PR.forEach((p, i) => {
        const rec = arch(p.k), nx = PR[i + 1];
        let a = face(p, 1), b = nx ? face(nx, -1) : pS;
        if (rec && Number.isFinite(rec.x0) && Number.isFinite(rec.z0) && !near({ x: rec.x0, z: rec.z0 }, p)) a = { x: rec.x0, z: rec.z0 };
        if (rec && Number.isFinite(rec.x1) && Number.isFinite(rec.z1) && (nx ? !near({ x: rec.x1, z: rec.z1 }, nx) : !abS)) b = { x: rec.x1, z: rec.z1 };
        const h = span11(a, b, { ya: DECK, yb: DECK, hump: 0.35, missing: true, timber: true, abutB: nx ? 0 : abS ? 2 * hdOf(abS) : true, seed: 1490 + p.k * 7 });
        if (!h) return;
        add(h.mesh);
        A.arches.push({ k: p.k, mesh: h.mesh, get u() { return h.u; }, setBuilt: h.setBuilt });
      });
      // (after the act the bridge stands whole by night too: every arch closed; before, each as its pier is read, world11)
      dk.setWhole = (b) => { if (b) for (const a of A.arches) a.setBuilt(1); };
      // (its shade on the water and the bars: the band of L.shade under the line, from the far side of one abutment to the far
      // side of the other)
      sh.band([abN ? faceOf(abN, -1) : pN, pN, ...PR, pS, abS ? faceOf(abS, 1) : pS], 4.8, 0.3);
      for (const p of PR) {
        sh.streak(p.x, p.z, 3.6, 3.0, 0.34);
        const st = spot(p.stone) ? p.stone : { x: p.x + 4.5, z: p.z }, g = new THREE.Group(); g.position.set(st.x, gy(st.x, st.z), st.z); g.rotation.y = hash2(st.x, st.z) * 0.5 - 0.25;
        // (a great old stone lying half in the gravel, flat: its spot is open floor, she reads it standing on its edge)
        g.add(mesh11([{ geo: jitter(G.box(1.6, 0.45, 1.1), 0.04, 1450 + p.k), color: OLD[p.k % 4], o: { y: 0.1 }, top: 1.08 }, { geo: jitter(G.dodeca(0.3), 0.06, 1460 + p.k), color: MOSS[p.k % 3], o: { x: -0.62, y: 0.3, z: 0.34, sy: 0.3 } }, { geo: jitter(G.dodeca(0.24), 0.05, 1470 + p.k), color: MOSS[(p.k + 1) % 3], o: { x: 0.66, y: 0.12, z: -0.46, sy: 0.35 } }]));
        const dm = decal11(oldTex(p.k), CUT, 0.85), dec = new THREE.Mesh(geo11('oldQ', () => new THREE.PlaneGeometry(1.34, 0.86).rotateX(-Math.PI / 2)), dm); dec.position.y = 0.335; dec.renderOrder = 2; g.add(dec);
        add(g);
        const it = { k: p.k, x: p.x, z: p.z, stone: { x: st.x, z: st.z }, mesh: g, read: false };
        it.setRead = (b) => { it.read = !!b; dm.color.set(b ? 0xd8ecff : CUT); dm.opacity = b ? 1 : 0.85; };
        A.piers.push(it);
        sh.streak(st.x, st.z, 0.34 * K11, 1.5, 0.3);
      }
    }
    // ---- the Deep Pool's two lamps (§10) and the name stone at its edge ----
    for (const p of list(S.lamps)) {
      const lp2 = lampProp(p.x, gy(p.x, p.z), p.z, 1520 + (p.k || 0) * 5), hl = halo(1.6, 0xffe2a0); lp2.g.add(hl); add(lp2.g);
      const it = { k: p.k, x: p.x, z: p.z, mesh: lp2.g, light: lp2.light, ready: false, lit: false };
      it.setReady = (b) => { it.ready = !!b; hl.visible = it.ready && !it.lit; };
      it.setLit = (b) => { it.lit = !!b; lp2.fl.visible = lp2.gl.visible = it.lit; hl.visible = it.ready && !it.lit; };
      A.lamps.push(it); sh.streak(p.x, p.z, 1.15 * K11, 0.5, 0.34);
    }
    if (spot(S.nameStone)) {
      const n = S.nameStone, g = new THREE.Group(); g.position.set(n.x, gy(n.x, n.z), n.z);
      // (a broad old stone, its face to the beach; its blocked cell is its middle: it stands at the pool's lip, nothing near)
      g.add(mesh11([{ geo: jitter(G.box(1.36, 0.98, 0.36), 0.04, 1500), color: OLD[2], o: { y: 0.47, rx: -0.08 }, top: 1.1 }, { geo: jitter(G.dodeca(0.3), 0.06, 1501), color: OLD[3], o: { x: -0.82, y: 0.1, z: 0.22, sy: 0.5 } }, { geo: jitter(G.dodeca(0.24), 0.05, 1502), color: OLD[1], o: { x: 0.84, y: 0.08, z: 0.26, sy: 0.5 } }]));
      const moss = mesh11([0, 1, 2, 3].map((j) => ({ geo: jitter(G.dodeca(0.2 + (j % 2) * 0.07), 0.05, 1503 + j), color: MOSS[j % 3], o: { x: -0.48 + j * 0.32, y: 0.5 + (j % 2) * 0.16, z: 0.18, sz: 0.35 } }))); g.add(moss);
      const dm = decal11(nameTex(), 0xa8b4c4, 0), dec = new THREE.Mesh(geo11('nameQ', () => new THREE.PlaneGeometry(1.24, 0.31)), dm); dec.position.set(0, 0.6, 0.196); dec.rotation.x = -0.08; dec.renderOrder = 2; dec.visible = false; g.add(dec);
      const hl = halo(2.0, 0xcfe0ff); g.add(hl);
      const gl = new THREE.Sprite(glowSpr(0xbcd8ff, 0.6)); gl.scale.setScalar(2.4); gl.position.set(0, 0.7, 0.4); gl.renderOrder = 2.3; gl.visible = false; g.add(gl);
      add(g);
      const it = A.nameStone = { x: n.x, z: n.z, mesh: g, ready: false, called: false };
      const look = () => { moss.visible = !it.ready && !it.called; dec.visible = it.ready || it.called; dm.opacity = it.called ? 1 : 0.85; dm.color.set(it.called ? 0xe0f0ff : 0xa8b4c4); hl.visible = it.ready && !it.called; gl.visible = it.called; };
      it.setReady = (b) => { it.ready = !!b; look(); }; it.setCalled = (b) => { it.called = !!b; look(); };
      look();
      sh.streak(n.x, n.z, 0.98 * K11, 1.3, 0.36);
    }
    // ---- the Nine Waters' four here ----
    for (const p of list(S.springs)) { const it = springProp(p, gy(p.x, p.z), true, 1540 + (p.k || 0) * 7); add(it.mesh); A.springs.push(it); sh.streak(p.x, p.z - 0.54, 0.64 * K11, 1.05, 0.3); }
    // ---- the masons' night fire on the north bank (build7's hearth, lit; its light the layout's, or one laid here), logs to
    // sit on, two lamps on stakes, the new stone stacked for the morning ----
    if (spot(S.fire)) {
      const f = S.fire, y = gy(f.x, f.z), m = act7Prop('lookHearth', { lit: true, rank: 2 }); m.position.set(f.x, y, f.z); m.scale.setScalar(0.85); add(m);
      let light = (L.lights || []).find((l) => Math.hypot(l.x - f.x, l.z - f.z) < 1.6);
      if (!light && Array.isArray(L.lights)) L.lights.push((light = { x: f.x, y: 1.2, z: f.z, color: 0xff9a50, intensity: 16, range: 12, flicker: 0.15 }));
      A.fire = { x: f.x, z: f.z, mesh: m, light: light || null };
      lamps.push({ x: f.x, y: 1.4, z: f.z });
      const cp = [], camp = new THREE.Group();
      for (let j = 0; j < 3; j++) { const a = j * 2.09 + 0.5, x = f.x + Math.sin(a) * 1.9, z = f.z + Math.cos(a) * 1.9; if (!floorAt(x, z)) continue; cp.push({ geo: G.cyl(0.19, 0.22, 1.5, 7), color: j % 2 ? WOOD : WOODD, o: { x, y: gy(x, z) + 0.2, z, rz: Math.PI / 2, ry: a + Math.PI / 2 } }); }
      for (const sx of [-1, 1]) {
        const x = f.x + sx * 2.9, z = f.z - 1.4; if (!floorAt(x, z)) continue;
        const yy = gy(x, z);
        cp.push({ geo: G.cyl(0.04, 0.05, 1.6, 5), color: WOODD, o: { x, y: yy + 0.8, z } }, { geo: G.box(0.26, 0.04, 0.26), color: WOOD, o: { x, y: yy + 1.6, z } }, { geo: G.lathe([[0.02, 0], [0.1, 0.02], [0.12, 0.05], [0.1, 0.08], [0.03, 0.09]], 8), color: CLAY, o: { x, y: yy + 1.62, z } }, { geo: G.box(0.08, 0.04, 0.06), color: CLAY, o: { x: x + 0.13, y: yy + 1.68, z } });
        const fl = flame11(x * 1.3 + z); fl.position.set(x + 0.16, yy + 1.7, z); camp.add(fl); lamps.push({ x: x + 0.16, y: yy + 1.75, z });
        sh.streak(x, z, 1.6 * K11, 0.22, 0.26);
      }
      for (const sx of [-1, 1]) {
        const x = f.x + sx * 4.2, z = f.z - 3.2; if (!floorAt(x, z)) continue;
        const yy = gy(x, z);
        for (let j = 0; j < 3; j++) cp.push({ geo: jitter(G.box(1.1, 0.55, 0.75), 0.03, 1560 + j + (sx > 0 ? 3 : 0)), color: NEW[j % 4], o: { x: x + (j === 2 ? 0.1 : (j - 0.5) * 0.56), y: yy + 0.28 + (j === 2 ? 0.55 : 0), z, ry: j * 0.1 }, top: 1.1 });
        sh.streak(x, z, 1.1 * K11, 1.3, 0.34);
      }
      if (cp.length) camp.add(mesh11(cp));
      if (camp.children.length) A.camp = add(camp);
    }
  }
  A.baked = add(sh.mesh(night));
  // (where the ambients find the water and the lamps: fx.js)
  AMB11[type] = { wet: wetAt, lamps };
  if (lvl && !lvl.isObject3D) lvl.act11 = A;
  return A;
}

// ---------- small things the world makes on its own ----------
// a measuring reed (§6): a cut reed standing in the ground, notched along its length, a red thread tied under its plume and
// a pale rag at its head (it must read on the gold reedbeds at dusk). userData.snap(): broken by her foot (the top folds
// over, it sinks and is gone in half a second); userData.fall(): it tips over when the Measure runs out (1.2 s); both hide
// it at their end; userData.reset() stands it again. Its parts are shared: a reed costs two draws
export function reedMesh() {
  const g = new THREE.Group(), top = new THREE.Group();
  const lo = plain(geo11('mreedLo', () => bake([
    { geo: G.cyl(0.021, 0.028, 0.74, 5), color: 0x7e6236, o: { y: 0.37 } },
    { geo: G.torus(0.026, 0.009, 3, 6), color: 0xf2ead8, o: { y: 0.24, rx: Math.PI / 2 } }, { geo: G.torus(0.025, 0.009, 3, 6), color: 0xf2ead8, o: { y: 0.5, rx: Math.PI / 2 } },
    { geo: jitter(G.dodeca(0.11), 0.03, 1900), color: MUD[1], o: { y: 0.02, sy: 0.45 } }
  ])));
  const up = plain(geo11('mreedUp', () => bake([
    { geo: G.cyl(0.015, 0.021, 0.82, 5), color: 0x8a6c3c, o: { y: 0.41 } },
    { geo: G.torus(0.02, 0.008, 3, 6), color: 0xf2ead8, o: { y: 0.2, rx: Math.PI / 2 } }, { geo: G.torus(0.019, 0.008, 3, 6), color: 0xf2ead8, o: { y: 0.42, rx: Math.PI / 2 } },
    { geo: G.torus(0.024, 0.012, 3, 8), color: RED, o: { y: 0.6, rx: Math.PI / 2 } }, { geo: G.box(0.2, 0.13, 0.012), color: 0xf4ecdc, o: { x: 0.1, y: 0.66 } },
    { geo: G.cone(0.05, 0.24, 4), color: PLUME[0], o: { y: 0.92 } }
  ])));
  top.position.y = 0.73; top.add(up); g.add(lo, top);
  let mode = 0, t0 = -1;
  lo.onBeforeRender = () => {
    if (!mode) return;
    if (t0 < 0) t0 = R.time;
    const t = R.time - t0;
    if (mode === 1) { const k = clamp(t / 0.18, 0, 1), f = clamp((t - 0.18) / 0.32, 0, 1); top.rotation.z = 1.9 * (1 - (1 - k) * (1 - k)); g.position.y = (g.userData.y0 ?? 0) - 0.45 * f * f; g.scale.setScalar(1 - 0.4 * f); if (t > 0.5) g.visible = false; }
    else { const k = clamp(t / 1.0, 0, 1); g.rotation.z = 1.45 * k * k; if (t > 1.25) g.visible = false; }
  };
  g.userData.snap = () => { if (mode) return; mode = 1; t0 = -1; g.userData.y0 = g.position.y; };
  g.userData.fall = () => { if (mode) return; mode = 2; t0 = -1; g.userData.y0 = g.position.y; };
  g.userData.reset = () => { mode = 0; t0 = -1; top.rotation.z = 0; g.rotation.z = 0; g.scale.setScalar(1); if (g.userData.y0 != null) g.position.y = g.userData.y0; g.visible = true; };
  g.userData.kind = 'reed11';
  return g;
}
// a river stone rolling down a bank (§7): wet slate, one of three shapes, s its radius (world11 stands it at y = s and turns
// it by the way it has rolled over s; userData.r)
let STONE_N = 0;
export function stoneMesh(s = 0.45) {
  const v = STONE_N++ % 3, m = plain(geo11('stone11' + v, () => bake([{ geo: jitter(G.dodeca(1), 0.19, 1300 + v), color: SLATE[v], top: 1.15 }, ...(v === 1 ? [{ geo: G.dodeca(0.3), color: MOSS[0], o: { x: 0.42, y: 0.7, z: 0.24, sy: 0.4 } }] : [])])));
  m.scale.setScalar(s); m.rotation.order = 'YXZ'; m.userData.r = s;
  return m;
}
// a column drum of new stone that rolls (the Master Mason's block across his yard, §9): its axis along x, so it rolls along z;
// userData.setRoll(a) turns it a radians about its axis (rotation.order YXZ: turn it to its way with rotation.y)
export function blockMesh(s = 1) {
  const m = plain(geo11('drum11', () => bake([{ geo: jitter(G.cyl(0.5, 0.5, 0.95, 10), 0.02, 1950), color: NEW_D[0], o: { rz: Math.PI / 2 }, top: 1.05 }, { geo: G.cyl(0.505, 0.505, 0.08, 10), color: 0x8a8070, o: { x: 0.2, rz: Math.PI / 2 } }])));
  m.scale.setScalar(s); m.rotation.order = 'YXZ'; m.userData.r = 0.5 * s; m.userData.setRoll = (a = 0) => { m.rotation.x = a; };
  return m;
}
// a measured shadow going home (§8): a dark soft head and a tail of four that follows where it has been (world11 moves the
// group); userData.fade(k) 1 whole, 0 gone (hidden). Its material is its own
export function wispMesh() {
  const g = new THREE.Group(), m = new THREE.SpriteMaterial({ map: tex('dot'), color: 0x160c24, transparent: true, opacity: 0.82, depthWrite: false }); m.userData.own = true;
  const head = new THREE.Sprite(m); head.scale.set(1.0, 0.8, 1); head.renderOrder = 9; g.add(head);
  const tail = [0, 1, 2, 3].map((k) => { const s = new THREE.Sprite(m); s.scale.setScalar(0.8 - k * 0.15); s.renderOrder = 9; g.add(s); return s; });
  const H = Array.from({ length: 10 }, () => new THREE.Vector3()), wp = new THREE.Vector3();
  let n = 0, h0 = 0, last = -1;
  head.onBeforeRender = () => {
    g.getWorldPosition(wp);
    if (last < 0 || R.time - last > 0.04) { h0 = (h0 + H.length - 1) % H.length; H[h0].copy(wp); n = Math.min(H.length, n + 1); last = R.time; }
    // (where it has been, in its own frame: world11 turns it to its way)
    tail.forEach((s, k) => { const j = Math.min(n - 1, (k + 1) * 2); g.worldToLocal(s.position.copy(H[(h0 + j) % H.length])); });
  };
  g.userData.fade = (k = 1) => { m.opacity = 0.82 * clamp(k, 0, 1); g.visible = k > 0.01; };
  g.userData.kind = 'wisp11';
  return g;
}
// the triangles an object draws as it stands (its visible meshes; an instanced one its instances)
export function tris11(obj) {
  let n = 0;
  obj?.traverseVisible?.((o) => { if (!o.isMesh || !o.geometry) return; const g = o.geometry, c = g.index ? g.index.count : g.attributes.position?.count || 0; n += (c / 3) * (o.isInstancedMesh ? o.count : 1); });
  return Math.round(n);
}
