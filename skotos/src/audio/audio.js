/**
 * Σκότος — procedural audio engine. Everything is synthesized with the Web Audio API:
 * no samples, no dependencies, no AudioWorklet.
 *
 *   import Audio from './audio/audio.js';
 *   window.addEventListener('pointerdown', () => Audio.init());   // must come from a user gesture
 *   Audio.music('forest'); Audio.intensity(0.6); Audio.sfx('hitFlesh', { x, z });
 *
 * Layout:
 *   1. utilities
 *   2. core graph: buses, compressor, soft limiter, generated reverb, noise buffers
 *   3. voices + instruments
 *   4. sfx table
 *   5. stings
 *   6. music: themes + lookahead scheduler
 *   7. public API
 */
import { MIRROR } from '../net/state.js';

// ───────────────────────────── 1. utilities ─────────────────────────────

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[(Math.random() * arr.length) | 0];
const chance = (p) => Math.random() < p;
const jit = (x, amt) => x * (1 + (Math.random() * 2 - 1) * amt);
const num = (x, d) => (typeof x === 'number' && Number.isFinite(x) ? x : d);
const mf = (m) => 440 * Math.pow(2, (m - 69) / 12);
const EPS = 1e-4;

const LOOKAHEAD = 0.25; // seconds of music scheduled ahead of the audio clock
const TICK_MS = 25;
const MAX_SFX = 64; // global cap on concurrently sounding sfx voices

// linear attack → exponential decay to silence
function ad(p, t, a, pk, d) {
  p.setValueAtTime(0, t);
  p.linearRampToValueAtTime(pk, t + a);
  p.exponentialRampToValueAtTime(EPS, t + a + d);
}

// attack → hold until `hold` → smooth release; returns the time the sound is gone
function asr(p, t, a, pk, hold, rel) {
  const h = Math.max(hold, t + a);
  p.setValueAtTime(0, t);
  p.linearRampToValueAtTime(pk, t + a);
  p.setValueAtTime(pk, h);
  p.setTargetAtTime(0, h, rel / 6);
  return h + rel;
}

// random impulses on a gain param (crackle, rattle, debris). bias > 1 front-loads and fades them.
function spikes(p, t, dur, n, pk, len, bias = 1) {
  const ts = [];
  for (let i = 0; i < n; i++) ts.push(t + dur * Math.pow(Math.random(), bias));
  ts.sort((a, b) => a - b);
  p.setValueAtTime(0, t);
  for (const x of ts) {
    const fade = bias > 1 ? 1 - ((x - t) / dur) * 0.75 : 1;
    p.setValueAtTime(pk * rand(0.3, 1) * fade, x);
    p.setTargetAtTime(0, x + 0.001, len * rand(0.5, 1.5));
  }
}

// cancel future automation but keep the value the param has right now
function hold(p, t) {
  if (p.cancelAndHoldAtTime) {
    try { p.cancelAndHoldAtTime(t); return; } catch (e) { /* fall back */ }
  }
  const v = p.value;
  p.cancelScheduledValues(t);
  p.setValueAtTime(v, t);
}

// ───────────────────── 2. core graph: buses, reverb, noise ─────────────────────

function makeNoise(ctx, kind) {
  const sr = ctx.sampleRate, n = Math.floor(sr * 2), m = Math.floor(sr * 0.05);
  const raw = new Float32Array(n + m);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, br = 0, mean = 0;
  for (let i = 0; i < n + m; i++) {
    const w = Math.random() * 2 - 1;
    if (kind === 'p') { // Paul Kellet's pink filter
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      raw[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362; b6 = w * 0.115926;
    } else if (kind === 'b') {
      br = (br + 0.02 * w) / 1.02; raw[i] = br;
    } else raw[i] = w;
    mean += raw[i];
  }
  mean /= n + m;
  // crossfade the overhang into the head so the looped buffer has no seam click
  for (let i = 0; i < m; i++) { const a = i / m; raw[i] = raw[i] * a + raw[n + i] * (1 - a); }
  let s = 0;
  for (let i = 0; i < n; i++) { raw[i] -= mean; s += raw[i] * raw[i]; }
  const k = 0.3 / Math.sqrt(s / n || 1); // common RMS for all colours
  const buf = ctx.createBuffer(1, n, sr), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = clamp(raw[i] * k, -1, 1);
  return buf;
}

// stereo hall impulse response: early reflections + exponentially decaying, darkening noise tail
function makeIR(ctx, secs) {
  const sr = ctx.sampleRate, len = Math.floor(sr * secs), pre = Math.floor(sr * 0.012);
  const buf = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let lp = 0;
    for (let i = pre; i < len; i++) {
      const x = (i - pre) / (len - pre);
      lp += (Math.random() * 2 - 1 - lp) * (0.9 - 0.75 * x);
      d[i] = lp * Math.exp(-6.2 * x) * (1 - x);
    }
    for (let r = 0; r < 12; r++) {
      const i = pre + Math.floor(sr * rand(0.004, 0.085));
      if (i < len) d[i] += (chance(0.5) ? -1 : 1) * rand(0.3, 0.8) * (1 - r / 14);
    }
  }
  return buf;
}

function distCurve(k) {
  const n = 1024, c = new Float32Array(n), nk = Math.tanh(k);
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.tanh(k * x) / nk; }
  return c;
}

// transparent below 0.8, soft knee above, hard ceiling 0.98. Input is pre-scaled by 0.5 (curve spans ±2).
function limiterCurve() {
  const n = 4096, c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const a = ((i / (n - 1)) * 2 - 1) * 2, m = Math.abs(a);
    c[i] = Math.sign(a) * (m < 0.8 ? m : 0.8 + 0.18 * Math.tanh((m - 0.8) / 0.18));
  }
  return c;
}

function makeGraph(ctx, opt = {}) {
  const g = {
    ctx, offline: !!opt.offline, want: true, live: 0, sfxVoices: 0, queued: 0,
    themes: [], cur: null, lx: 0, lz: 0, intT: 0, intC: 0, recent: Object.create(null), lastTick: 0,
    hasPan: typeof ctx.createStereoPanner === 'function',
    vol: { master: 1, music: 0.5, sfx: 0.8 },
  };
  const gain = (v, to) => { const n = ctx.createGain(); n.gain.value = v; if (to) n.connect(to); return n; };

  const lowpass = (to) => { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 20000; f.Q.value = 0.6; if (to) f.connect(to); return f; };
  // master: sum → (Act V: the Freeze's low-pass, open until the sea freezes) → compressor → soft limiter → speakers
  g.masterIn = gain(g.vol.master);
  g.flp = lowpass(); g.ff = 20000;
  g.masterIn.connect(g.flp);
  let x = g.flp;
  if (opt.comp !== false) {
    const c = ctx.createDynamicsCompressor();
    const set = (p, v) => { try { p.value = v; } catch (e) { /* older engines */ } };
    set(c.threshold, -10); set(c.knee, 6); set(c.ratio, 5); set(c.attack, 0.003); set(c.release, 0.22);
    x.connect(c); x = c;
  }
  if (opt.limiter !== false) {
    const pre = gain(0.5), ws = ctx.createWaveShaper();
    ws.curve = limiterCurve();
    x.connect(pre); pre.connect(ws); x = ws;
  }
  x.connect(ctx.destination);

  // one shared hall reverb (highpassed input keeps drums and drones from muddying it)
  g.revIn = gain(1);
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass'; hp.frequency.value = 170; hp.Q.value = 0.5;
  const conv = ctx.createConvolver();
  conv.normalize = true;
  conv.buffer = makeIR(ctx, 3.4);
  g.revIn.connect(hp); hp.connect(conv); conv.connect(gain(0.6, g.masterIn));

  // sfx bus with a light room send; voices can add more through sfxWet
  g.sfxIn = gain(g.vol.sfx, g.masterIn);
  g.sfxIn.connect(gain(0.1, g.revIn));
  g.sfxWet = gain(g.vol.sfx, g.revIn);

  // music bus → duck (stings) → the music's own low-pass and level (Act V: the dark's silence near a Breathing-hole, the
  // Tower under the water, the Night; a blizzard's howl) → master, with a generous reverb send
  g.musicIn = gain(g.vol.music);
  g.mvol = gain(1, g.masterIn); g.mv = 1;
  g.mlp = lowpass(g.mvol); g.mf = 20000;
  g.duck = gain(1, g.mlp);
  g.musicIn.connect(g.duck);
  g.mvol.connect(gain(0.3, g.revIn));
  g.mlpW = lowpass(g.revIn);
  g.musicWet = gain(g.vol.music, g.mlpW);

  g.noise = { w: makeNoise(ctx, 'w'), p: makeNoise(ctx, 'p'), b: makeNoise(ctx, 'b') };
  const curves = {};
  g.curve = (k) => curves[k] || (curves[k] = distCurve(k));
  return g;
}

// ───────────────────────── 3. voices + instruments ─────────────────────────

// Block-rate automation: filter coefficients / detune evaluated once per 128-frame block. Inaudible
// for these envelopes; spares engines that would otherwise recompute biquad coefficients per sample.
function kRate(...ps) {
  for (const p of ps) { try { if (p.automationRate === 'a-rate') p.automationRate = 'k-rate'; } catch (e) { /* unsupported */ } }
}

// A Voice owns every node of one sound. When its last source ends, all nodes are disconnected.
class Voice {
  constructor(g, dest, vol = 1, pan = 0, owner = null) {
    this.g = g; this.c = g.ctx; this.ns = []; this.ss = []; this.n = 0;
    this.dead = false; this.owner = owner; this.wetTo = null; this.sfx = false;
    this.out = this.G(vol);
    const p = pan ? this.Pn(pan) : null;
    if (p) { this.out.connect(p); p.connect(dest); } else this.out.connect(dest);
    if (owner) owner.voices.add(this);
  }
  G(v = 0) { const n = this.c.createGain(); n.gain.value = v; this.ns.push(n); return n; }
  F(type, f, q = 1) {
    const n = this.c.createBiquadFilter();
    n.type = type; n.frequency.value = f; n.Q.value = q;
    kRate(n.frequency, n.Q, n.detune, n.gain);
    this.ns.push(n); return n;
  }
  Pn(p) {
    if (!this.g.hasPan) return null;
    const n = this.c.createStereoPanner(); n.pan.value = clamp(p, -1, 1);
    this.ns.push(n); return n;
  }
  W(k) { const n = this.c.createWaveShaper(); n.curve = this.g.curve(k); this.ns.push(n); return n; }
  O(type, f, t0, t1) {
    const o = this.c.createOscillator(); o.type = type; o.frequency.value = f;
    kRate(o.detune);
    this.ns.push(o); this._run(o, t0, t1); return o;
  }
  N(kind, t0, t1, rate = 1) {
    const s = this.c.createBufferSource();
    s.buffer = this.g.noise[kind]; s.loop = true; s.playbackRate.value = rate;
    this.ns.push(s); this._run(s, t0, t1, Math.random() * 1.8); return s;
  }
  _run(s, t0, t1, off) {
    s.onended = () => this._end();
    if (off !== undefined) s.start(t0, off); else s.start(t0);
    s.stop(Math.max(t1, t0 + 0.01));
    this.n++; this.g.live++; this.ss.push(s);
  }
  _end() { this.g.live--; if (--this.n <= 0) this.free(); }
  free() {
    if (this.dead) return;
    this.dead = true;
    for (const n of this.ns) { try { n.disconnect(); } catch (e) { /* already gone */ } }
    this.ns = this.ss = [];
    if (this.owner) this.owner.voices.delete(this);
    if (this.sfx) this.g.sfxVoices--;
  }
  kill(t) { for (const s of this.ss) { try { s.stop(t); } catch (e) { /* not started */ } } }
  send(dest, amt) { const s = this.G(amt); this.out.connect(s); s.connect(dest); return s; }
  wet(amt) { if (this.wetTo && amt > 0) this.send(this.wetTo, amt); }
}

// noise burst through a filter.
// o: k ('w'|'p'|'b'), ft filter type, f start Hz, fp Hz at peak, fe Hz at end, q, a attack, pk peak, d decay,
//    rate, drive, am [Hz, depth], to
function nb(v, t, o) {
  const a = o.a ?? 0.003, d = o.d ?? 0.1, end = t + a + d;
  const s = v.N(o.k || 'w', t, end + 0.02, o.rate || 1);
  const f = v.F(o.ft || 'bandpass', o.f, o.q ?? 1);
  if (o.fp || o.fe) {
    f.frequency.setValueAtTime(o.f, t);
    if (o.fp) f.frequency.exponentialRampToValueAtTime(o.fp, t + a);
    if (o.fe) f.frequency.exponentialRampToValueAtTime(o.fe, end);
  }
  let x = f;
  s.connect(f);
  if (o.drive) { const w = v.W(o.drive); x.connect(w); x = w; }
  if (o.am) {
    const am = v.G(1 - o.am[1]), lfo = v.O('sine', o.am[0], t, end + 0.02), lg = v.G(o.am[1]);
    lfo.connect(lg); lg.connect(am.gain); x.connect(am); x = am;
  }
  const e = v.G(0);
  ad(e.gain, t, a, o.pk ?? 1, d);
  x.connect(e); e.connect(o.to || v.out);
  return e;
}

// oscillator blip/sweep. o: w wave, f, fe end Hz, sw sweep time, a, pk, d, det cents, lp Hz, drive, to
function tn(v, t, o) {
  const a = o.a ?? 0.002, d = o.d ?? 0.1, end = t + a + d;
  const os = v.O(o.w || 'sine', o.f, t, end + 0.02);
  if (o.det) os.detune.value = o.det;
  if (o.fe) {
    os.frequency.setValueAtTime(o.f, t);
    os.frequency.exponentialRampToValueAtTime(o.fe, t + (o.sw ?? a + d));
  }
  let x = os;
  if (o.lp) { const f = v.F('lowpass', o.lp, 0.7); x.connect(f); x = f; }
  if (o.drive) { const w = v.W(o.drive); x.connect(w); x = w; }
  const e = v.G(0);
  ad(e.gain, t, a, o.pk ?? 1, d);
  x.connect(e); e.connect(o.to || v.out);
  return os;
}

// inharmonic struck-metal partials
function metal(v, t, f, ratios, d, pk, to) {
  ratios.forEach((r, k) => {
    const fr = f * r * jit(1, 0.01);
    if (fr < 16000) tn(v, t, { f: fr, a: 0.001, pk: pk / (1 + k * 0.6), d: d / (1 + k * 0.35), to });
  });
}

const VOW = {
  a: [[730, 1, 6], [1090, 0.5, 8], [2440, 0.25, 10]],
  o: [[570, 1, 6], [840, 0.45, 8], [2410, 0.18, 10]],
  u: [[300, 1, 5], [870, 0.3, 7], [2240, 0.1, 9]],
  e: [[530, 1, 6], [1840, 0.45, 9], [2480, 0.3, 10]],
  i: [[270, 1, 5], [2290, 0.5, 9], [3010, 0.35, 10]],
};

// parallel formant bank src → dest; optionally morphs towards vowel `to` over [t, t+mt]
function formant(v, src, dest, vow, gain = 1, fs = 1, to = null, t = 0, mt = 0.1) {
  VOW[vow].forEach(([f, a, q], i) => {
    const bp = v.F('bandpass', f * fs, q), g = v.G(a * gain);
    if (to) {
      bp.frequency.setValueAtTime(f * fs, t);
      bp.frequency.linearRampToValueAtTime(VOW[to][i][0] * fs, t + mt);
    }
    src.connect(bp); bp.connect(g); g.connect(dest);
  });
}

// vocal-ish source: detuned saws with a pitch contour → growl AM → drive → formants → envelope.
// o: f, d, c [[dt, ratio]...], vow, to, mt, vib [Hz, cents], growl [Hz, depth], drive, breath, pk, fg, fs, a, hold, n, w
function vox(v, t, o) {
  const d = o.d, end = t + d + 0.05, f = o.f, sum = v.G(1);
  let lg = null;
  if (o.vib) { const lfo = v.O('sine', o.vib[0], t, end); lg = v.G(o.vib[1]); lfo.connect(lg); }
  for (let k = 0; k < (o.n || 2); k++) {
    const os = v.O(o.w || 'sawtooth', f, t, end);
    os.detune.value = k * 13;
    const q = os.frequency;
    q.setValueAtTime(f * o.c[0][1], t);
    for (const [dt, r] of o.c) q.linearRampToValueAtTime(f * r, t + dt);
    if (lg) lg.connect(os.detune);
    os.connect(sum);
  }
  if (o.breath) { const nz = v.N('p', t, end), ng = v.G(o.breath); nz.connect(ng); ng.connect(sum); }
  let x = sum;
  if (o.growl) {
    const am = v.G(1 - o.growl[1]), gl = v.O('square', o.growl[0], t, end), gg = v.G(o.growl[1]);
    gl.connect(gg); gg.connect(am.gain); x.connect(am); x = am;
  }
  if (o.drive) { const w = v.W(o.drive); x.connect(w); x = w; }
  const e = v.G(0);
  formant(v, x, e, o.vow, o.fg ?? 3, o.fs ?? 1, o.to, t, o.mt ?? 0.12);
  e.gain.setValueAtTime(0, t);
  e.gain.linearRampToValueAtTime(o.pk, t + (o.a ?? 0.03));
  e.gain.setValueAtTime(o.pk, t + Math.max(d * (o.hold ?? 0.6), (o.a ?? 0.03) + 0.01));
  e.gain.exponentialRampToValueAtTime(EPS, t + d);
  e.connect(v.out);
  return e;
}

// low layered roar (trolls, bosses)
function roar(v, t, f, d, pk, drive) {
  const end = t + d + 0.05, lp = v.F('lowpass', 300, 2), am = v.G(0.65), w = v.W(drive), e = v.G(0);
  [['sawtooth', f, 0], ['sawtooth', f, 15], ['square', f / 2, 0]].forEach(([type, fr, det]) => {
    const o = v.O(type, fr, t, end);
    o.detune.value = det;
    o.frequency.setValueAtTime(fr * 0.9, t);
    o.frequency.linearRampToValueAtTime(fr * 1.12, t + d * 0.22);
    o.frequency.linearRampToValueAtTime(fr * 0.78, t + d);
    o.connect(lp);
  });
  lp.frequency.setValueAtTime(250, t);
  lp.frequency.linearRampToValueAtTime(1100, t + d * 0.22);
  lp.frequency.linearRampToValueAtTime(350, t + d);
  const gl = v.O('sine', rand(15, 19), t, end), gg = v.G(0.35);
  gl.connect(gg); gg.connect(am.gain);
  const pre = v.G(0.6);
  lp.connect(pre); pre.connect(w); w.connect(am); am.connect(e);
  e.gain.setValueAtTime(0, t);
  e.gain.linearRampToValueAtTime(pk, t + 0.12);
  e.gain.setValueAtTime(pk, t + d * 0.55);
  e.gain.exponentialRampToValueAtTime(EPS, t + d);
  e.connect(v.out);
  nb(v, t, { k: 'b', f: 450, q: 0.9, a: 0.12, pk: pk * 0.8, d: d - 0.12, drive: 3 });
}

// Instruments. Each takes a Voice and schedules at absolute time t. Notes are MIDI numbers.
const INS = {
  // detuned-saw string section, slow filter movement, stereo spread
  strings(v, t, notes, dur, o = {}) {
    const vel = o.vel ?? 0.3, att = o.att ?? 1.5, rel = o.rel ?? 2, cut = o.cut ?? 1000;
    const lp = v.F('lowpass', cut, 0.5), e = v.G(0);
    const end = asr(e.gain, t, att, (vel * 1.1) / Math.sqrt(notes.length * 3), t + dur, rel);
    lp.frequency.setValueAtTime(cut * 0.7, t);
    lp.frequency.linearRampToValueAtTime(cut * rand(1.05, 1.35), t + att + dur * 0.4);
    lp.frequency.linearRampToValueAtTime(cut * 0.65, end);
    const L = v.Pn(-0.55), R = v.Pn(0.55);
    if (L) { L.connect(lp); R.connect(lp); }
    for (const m of notes) {
      const f = mf(m);
      for (let k = 0; k < 3; k++) {
        const os = v.O('sawtooth', f, t, end + 0.05);
        os.detune.value = (k - 1) * rand(6, 11) + rand(-2, 2);
        os.connect(k === 0 && L ? L : k === 2 && R ? R : lp);
      }
    }
    lp.connect(e); e.connect(o.to || v.out);
    if (o.wet) v.wet(o.wet);
  },

  // "aah" choir: saws with shared vibrato + breath through a formant bank
  choir(v, t, notes, dur, o = {}) {
    const vel = o.vel ?? 0.25, att = o.att ?? 1.2, rel = o.rel ?? 1.8;
    const sum = v.G(1), e = v.G(0);
    const end = asr(e.gain, t, att, (vel * 4.4) / Math.sqrt(notes.length * 2), t + dur, rel);
    const lfo = v.O('sine', rand(4.6, 5.6), t, end + 0.05), lg = v.G(o.vib ?? 14);
    lfo.connect(lg);
    for (const m of notes) {
      for (let k = 0; k < 2; k++) {
        const os = v.O('sawtooth', mf(m), t, end + 0.05);
        os.detune.value = k ? rand(4, 9) : -rand(4, 9);
        lg.connect(os.detune); os.connect(sum);
      }
    }
    const nz = v.N('p', t, end + 0.05), ng = v.G(0.12);
    nz.connect(ng); ng.connect(sum);
    formant(v, sum, e, o.vowel || 'a', 1, o.fs || 1);
    e.connect(o.to || v.out);
    if (o.wet) v.wet(o.wet);
  },

  // harp / lute: triangle body + filtered saw with closing filter
  pluck(v, t, m, o = {}) {
    const f = mf(m), vel = (o.vel ?? 0.2) * 1.4, dec = o.dec ?? 1.5, br = o.bright ?? 5, end = t + dec + 0.05;
    const e = v.G(0);
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(vel, t + 0.004);
    e.gain.exponentialRampToValueAtTime(EPS, t + dec);
    const tri = v.O('triangle', f, t, end);
    tri.connect(e);
    const saw = v.O('sawtooth', f * 1.003, t, end), lp = v.F('lowpass', Math.min(f * br, 14000), 1.5), sg = v.G(o.saw ?? 0.35);
    lp.frequency.setValueAtTime(Math.min(f * br, 14000), t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(f * 1.2, 200), t + dec * 0.35);
    saw.connect(lp); lp.connect(sg); sg.connect(e);
    e.connect(o.to || v.out);
    if (o.wet) v.wet(o.wet);
  },

  // sub drone: root + octave, slow breathing filter
  drone(v, t, m, dur, o = {}) {
    const f = mf(m), vel = o.vel ?? 0.15, e = v.G(0), lp = v.F('lowpass', o.cut ?? 380, 0.7);
    const end = asr(e.gain, t, o.att ?? 3, vel, t + dur, o.rel ?? 3) + 0.05;
    const a = v.O('sine', f, t, end), b = v.O('triangle', f * 2, t, end), c = v.O('sine', f * 2, t, end);
    b.detune.value = 5; c.detune.value = -4;
    const bg = v.G(0.35), cg = v.G(0.25);
    a.connect(lp); b.connect(bg); bg.connect(lp); c.connect(cg); cg.connect(lp);
    const lfo = v.O('sine', rand(0.06, 0.12), t, end), lg = v.G(120);
    lfo.connect(lg); lg.connect(lp.frequency);
    lp.connect(e); e.connect(o.to || v.out);
  },

  // church-bell style inharmonic partials with long decays
  bell(v, t, m, o = {}) {
    const f = mf(m), vel = o.vel ?? 0.1, dec = o.dec ?? 4;
    const P = [[0.5, 0.5, 1], [1, 1, 0.8], [1.19, 0.45, 0.6], [1.5, 0.3, 0.5], [2, 0.55, 0.45], [2.74, 0.22, 0.3], [3.76, 0.12, 0.2], [5.4, 0.06, 0.12]];
    for (const [r, a, k] of P) {
      if (f * r < 15000) tn(v, t, { f: f * r, det: rand(-3, 3), a: 0.002, pk: vel * a, d: dec * k, to: o.to });
    }
    if (o.wet) v.wet(o.wet);
  },

  // breathy flute line: one oscillator pair for the whole phrase, legato glides, delayed vibrato.
  // seq: [[midi, start, dur], ...] absolute times.
  flute(v, seq, o = {}) {
    if (!seq.length) return;
    const vel = (o.vel ?? 0.12) * 2, t = seq[0][1], last = seq[seq.length - 1], end = last[1] + last[2] + 0.5;
    const f0 = mf(seq[0][0]);
    const a = v.O('triangle', f0, t, end), b = v.O('sine', f0 * 2, t, end);
    const lfo = v.O('sine', rand(4.8, 5.6), t, end), lg = v.G(0);
    lfo.connect(lg); lg.connect(a.detune); lg.connect(b.detune);
    const bg = v.G(0.1), e = v.G(0);
    a.connect(e); b.connect(bg); bg.connect(e);
    const nz = v.N('w', t, end), bp = v.F('bandpass', f0 * 1.5, 1.5), ng = v.G(0.05);
    nz.connect(bp); bp.connect(ng); ng.connect(e);
    e.gain.setValueAtTime(0, t);
    let pe = -1;
    for (let i = 0; i < seq.length; i++) {
      const [m, s, d] = seq[i], f = mf(m), leg = s - pe < 0.06;
      if (leg) {
        a.frequency.setTargetAtTime(f, s - 0.015, 0.02);
        b.frequency.setTargetAtTime(f * 2, s - 0.015, 0.02);
      } else {
        a.frequency.setValueAtTime(f, s);
        b.frequency.setValueAtTime(f * 2, s);
      }
      bp.frequency.setValueAtTime(f * 1.5, s);
      e.gain.setTargetAtTime(vel, s, leg ? 0.03 : 0.045);
      lg.gain.setValueAtTime(0, s);
      lg.gain.linearRampToValueAtTime(d > 0.5 ? 16 : 5, s + Math.min(d, 0.7));
      const next = seq[i + 1], ne = s + d;
      if (next && next[1] - ne < 0.06) e.gain.setTargetAtTime(vel * 0.72, ne - 0.05, 0.02);
      else e.gain.setTargetAtTime(0, ne - 0.02, 0.07);
      pe = ne;
    }
    e.connect(o.to || v.out);
    if (o.wet) v.wet(o.wet);
  },

  // swelling filtered-noise "whisper" that drifts across the stereo field
  whisper(v, t, dur, o = {}) {
    const s = v.N('p', t, t + dur + 0.1), bp = v.F('bandpass', 500, 4), bp2 = v.F('bandpass', 1500, 6), e = v.G(0);
    for (const [f, r] of [[bp, 1], [bp2, 2.6]]) {
      f.frequency.setValueAtTime(rand(300, 600) * r, t);
      f.frequency.exponentialRampToValueAtTime(rand(900, 1800) * r, t + dur * 0.5);
      f.frequency.exponentialRampToValueAtTime(rand(400, 700) * r, t + dur);
    }
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime((o.vel ?? 0.1) * 9, t + dur * 0.45);
    e.gain.linearRampToValueAtTime(0, t + dur);
    s.connect(bp); s.connect(bp2); bp.connect(e); bp2.connect(e);
    let x = e;
    const pn = v.Pn(rand(-0.7, 0.7));
    if (pn) { pn.pan.setValueAtTime(pn.pan.value, t); pn.pan.linearRampToValueAtTime(rand(-0.7, 0.7), t + dur); e.connect(pn); x = pn; }
    x.connect(o.to || v.out);
    if (o.wet) v.wet(o.wet);
  },

  // taiko-like war drum: sine with fast pitch drop + skin noise
  taiko(v, t, vel, o = {}) {
    const f0 = jit(o.f ?? 110, 0.04), dec = o.dec ?? 0.8, to = o.to || v.out;
    const os = v.O('sine', f0, t, t + dec + 0.05), e = v.G(0);
    os.frequency.setValueAtTime(f0, t);
    os.frequency.exponentialRampToValueAtTime(o.f1 ?? 45, t + 0.22);
    ad(e.gain, t, 0.004, vel, dec);
    os.connect(e); e.connect(to);
    const nz = v.N('p', t, t + 0.2), lp = v.F('lowpass', 900, 0.8), ne = v.G(0);
    ad(ne.gain, t, 0.002, vel * 0.6, 0.12);
    nz.connect(lp); lp.connect(ne); ne.connect(to);
  },

  tom(v, t, vel, o = {}) {
    const f = jit(o.f ?? 190, 0.03), to = o.to || v.out;
    tn(v, t, { f, fe: f * 0.55, sw: 0.25, a: 0.003, pk: vel, d: 0.4, to });
    nb(v, t, { k: 'w', f: 1100, q: 1, a: 0.001, pk: vel * 0.4, d: 0.05, to });
  },

  rim(v, t, vel, o = {}) {
    const to = o.to || v.out;
    tn(v, t, { w: 'triangle', f: jit(1250, 0.03), a: 0.001, pk: vel, d: 0.04, to });
    nb(v, t, { k: 'w', ft: 'highpass', f: 3000, q: 0.7, a: 0.001, pk: vel * 0.6, d: 0.025, to });
  },

  // staccato low string ostinato note
  ost(v, t, m, d, vel, o = {}) {
    const f = mf(m), end = t + d + 0.15;
    const a = v.O('sawtooth', f, t, end), b = v.O('sawtooth', f * 1.005, t, end);
    const lp = v.F('lowpass', f * 8, 2.5), e = v.G(0);
    lp.frequency.setValueAtTime(Math.min(f * (o.br ?? 9), 8000), t);
    lp.frequency.exponentialRampToValueAtTime(f * 1.8, t + d);
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(vel, t + 0.006);
    e.gain.setTargetAtTime(vel * 0.55, t + 0.03, d * 0.4);
    e.gain.setTargetAtTime(0, t + d * 0.85, 0.025);
    a.connect(lp); b.connect(lp); lp.connect(e); e.connect(o.to || v.out);
  },

  // brass-like power chords: saws through a lowpass with a filter envelope, optional drive
  brass(v, t, notes, dur, o = {}) {
    const vel = o.vel ?? 0.25, att = o.att ?? 0.05, rel = o.rel ?? 0.3, br = o.bright ?? 2600;
    const h = t + Math.max(dur, att + 0.1), end = h + rel;
    const lp = v.F('lowpass', 300, 1.2), pre = v.G(0.7 / Math.sqrt(notes.length * 2)), e = v.G(0);
    lp.frequency.setValueAtTime(250, t);
    lp.frequency.linearRampToValueAtTime(br, t + att + 0.06);
    lp.frequency.setTargetAtTime(br * 0.5, t + att + 0.06, 0.25);
    lp.frequency.setTargetAtTime(300, h, rel / 3);
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(vel, t + att);
    e.gain.setTargetAtTime(vel * 0.75, t + att, 0.2);
    e.gain.setTargetAtTime(0, h, rel / 5);
    for (const m of notes) {
      for (const det of [-6, 6]) {
        const os = v.O('sawtooth', mf(m), t, end + 0.05);
        os.detune.value = det + rand(-2, 2);
        os.connect(lp);
      }
    }
    lp.connect(pre);
    let x = pre;
    if (o.drive) { const w = v.W(o.drive); x.connect(w); x = w; }
    x.connect(e); e.connect(o.to || v.out);
    if (o.wet) v.wet(o.wet);
  },

  // Act V: the ice's song. Sea ice sings in falling, electronic sweeps when it cracks in the cold: a sine falling
  // exponentially from about 3 kHz to 400 Hz in 0.25-0.6 s, a fainter partial falling at its own rate (the dispersion), a
  // click where it starts and, often, a short second ping; the long tail is the reverb's. o: f, f1, d, vel, ping (the
  // chance of the second ping), wet, to
  iceSong(v, t, o = {}) {
    const f0 = o.f ?? rand(2500, 3400), f1 = o.f1 ?? rand(360, 460), d = o.d ?? rand(0.25, 0.6), vel = o.vel ?? 0.08, to = o.to;
    tn(v, t, { f: f0, fe: f1, sw: d, a: 0.003, pk: vel, d: d + 0.35, to });
    tn(v, t + 0.006, { f: f0 * 1.47, fe: f1 * 2.3, sw: d * 0.7, a: 0.003, pk: vel * 0.28, d: d * 0.75, to });
    nb(v, t, { k: 'w', ft: 'highpass', f: 5200, q: 0.7, a: 0.001, pk: vel * 0.5, d: 0.012, to });
    if (Math.random() < (o.ping ?? 0.7)) { const t2 = t + d * rand(0.55, 0.9); tn(v, t2, { f: f0 * rand(0.55, 0.7), fe: f1 * 1.2, sw: d * 0.45, a: 0.003, pk: vel * 0.4, d: d * 0.6, to }); }
    if (o.wet) v.wet(o.wet);
  },
};

// ───────────────────────────── 4. sfx table ─────────────────────────────
// Each entry: (voice, startTime, pitch-with-jitter, pitch-as-requested). Tonal/musical ones use the
// un-jittered pitch so they stay in tune with the score.

const SFX = {
  // ── combat ──
  swing(v, t, p) {
    nb(v, t, { k: 'w', f: 450 * p, fp: 2300 * p, fe: 800 * p, q: 1.3, a: 0.07, pk: 0.6, d: 0.16 });
  },
  swingHeavy(v, t, p) {
    nb(v, t, { k: 'p', f: 200 * p, fp: 1100 * p, fe: 300 * p, q: 1, a: 0.13, pk: 1, d: 0.27 });
    tn(v, t, { f: 90 * p, fe: 50 * p, a: 0.1, pk: 0.3, d: 0.25 });
  },
  hitFlesh(v, t, p) {
    tn(v, t, { f: 150 * p, fe: 48 * p, sw: 0.12, pk: 0.9, d: 0.18 });
    nb(v, t, { k: 'p', ft: 'lowpass', f: 2400 * p, fe: 300, q: 0.7, pk: 0.8, d: 0.1 });
    nb(v, t + 0.004, { k: 'w', f: 1000 * p * rand(0.8, 1.2), q: 1.6, a: 0.001, pk: 0.45, d: 0.05, drive: 8 });
  },
  hitBone(v, t, p) {
    nb(v, t, { k: 'w', f: 2600 * p, q: 4, a: 0.001, pk: 0.9, d: 0.03 });
    nb(v, t + rand(0.012, 0.02), { k: 'w', f: 1700 * p, q: 5, a: 0.001, pk: 0.6, d: 0.035 });
    tn(v, t, { w: 'triangle', f: 720 * p, fe: 380 * p, pk: 0.4, d: 0.045 });
  },
  hitMetal(v, t, p) {
    metal(v, t, 540 * p * rand(0.9, 1.1), [1, 2.76, 5.4, 8.93, 13.3], 0.45, 0.32);
    nb(v, t, { k: 'w', ft: 'highpass', f: 3000, q: 0.7, a: 0.001, pk: 0.5, d: 0.025 });
    tn(v, t, { f: 180 * p, fe: 90 * p, pk: 0.35, d: 0.07 });
    v.wet(0.15);
  },
  hitSpirit(v, t, p) {
    nb(v, t, { k: 'w', f: 3200 * p, fe: 1100 * p, q: 2, a: 0.02, pk: 0.5, d: 0.35 });
    const f = 880 * p * rand(0.95, 1.05);
    tn(v, t, { f, fe: f * 0.85, a: 0.01, pk: 0.14, d: 0.45 });
    tn(v, t, { f: f * 1.013, fe: f * 0.86, a: 0.01, pk: 0.14, d: 0.45 });
    tn(v, t, { f: f * 1.5, fe: f * 1.3, a: 0.02, pk: 0.06, d: 0.35 });
    v.wet(0.5);
  },
  hitChitin(v, t, p) {
    const s = v.N('w', t, t + 0.15), bp = v.F('bandpass', 1300 * p, 1.2), w = v.W(12), e = v.G(0);
    spikes(e.gain, t, 0.07, 6, 0.6, 0.012);
    s.connect(bp); bp.connect(w); w.connect(e); e.connect(v.out);
    tn(v, t, { f: 120 * p, fe: 60 * p, pk: 0.6, d: 0.1 });
    nb(v, t, { k: 'p', ft: 'lowpass', f: 900 * p, fe: 400, q: 4, pk: 0.4, d: 0.12 });
  },
  block(v, t, p) {
    tn(v, t, { f: 190 * p, fe: 90 * p, pk: 0.7, d: 0.12 });
    nb(v, t, { k: 'p', ft: 'lowpass', f: 1000 * p, q: 0.8, pk: 0.6, d: 0.07 });
    metal(v, t + 0.006, 760 * p, [1, 2.41, 3.93, 6.1], 0.22, 0.2);
  },
  crit(v, t, p) {
    nb(v, t, { k: 'w', ft: 'highpass', f: 3500, q: 0.7, a: 0.0005, pk: 0.8, d: 0.04, drive: 4 });
    tn(v, t, { w: 'square', f: 2400 * p, fe: 1100 * p, pk: 0.1, d: 0.04 });
    tn(v, t, { f: 3200 * p, fe: 1900 * p, sw: 0.18, pk: 0.12, d: 0.22 });
    tn(v, t, { f: 80 * p, fe: 40 * p, pk: 0.6, d: 0.12 });
  },
  arrowShoot(v, t, p) {
    tn(v, t, { w: 'triangle', f: 230 * p, fe: 160 * p, sw: 0.06, pk: 0.4, d: 0.16, lp: 1800 });
    tn(v, t, { w: 'sawtooth', f: 115 * p, fe: 85 * p, pk: 0.12, d: 0.08, lp: 1200 });
    nb(v, t + 0.01, { k: 'w', f: 2000 * p, fp: 3600 * p, fe: 1500, q: 1.5, a: 0.03, pk: 0.3, d: 0.12 });
  },
  arrowHit(v, t, p) {
    tn(v, t, { f: 320 * p, fe: 110 * p, sw: 0.05, pk: 0.7, d: 0.07 });
    nb(v, t, { k: 'w', f: 1300 * p, q: 1.5, pk: 0.4, d: 0.04 });
    tn(v, t, { w: 'triangle', f: 560 * p, pk: 0.2, d: 0.05 });
  },
  arcaneBolt(v, t, p) {
    tn(v, t, { w: 'sawtooth', f: 1400 * p, fe: 300 * p, sw: 0.2, pk: 0.14, d: 0.2, lp: 3000 });
    for (let k = 0; k < 4; k++) tn(v, t + k * 0.03 + rand(0, 0.02), { f: rand(2000, 5000) * p, pk: 0.09, d: 0.06 });
    nb(v, t, { k: 'w', ft: 'highpass', f: 5000, q: 0.7, a: 0.01, pk: 0.15, d: 0.15 });
    v.wet(0.3);
  },
  fireball(v, t, p) {
    nb(v, t, { k: 'p', ft: 'lowpass', f: 400 * p, fp: 2600 * p, fe: 700 * p, q: 1.2, a: 0.12, pk: 0.8, d: 0.4 });
    nb(v, t, { k: 'b', ft: 'lowpass', f: 500 * p, q: 1, a: 0.06, pk: 0.8, d: 0.5, drive: 5 });
    tn(v, t, { f: 85 * p, fe: 45, pk: 0.4, d: 0.25 });
    v.wet(0.25);
  },
  explosion(v, t, p) {
    tn(v, t, { f: 95 * p, fe: 28, sw: 0.6, pk: 1, d: 1 });
    nb(v, t, { k: 'w', ft: 'lowpass', f: 4000 * p, fe: 250, q: 0.7, pk: 0.8, d: 0.6, drive: 3 });
    nb(v, t + 0.02, { k: 'b', ft: 'lowpass', f: 260 * p, q: 0.8, a: 0.04, pk: 1, d: 1.9 });
    v.wet(0.55);
  },
  frost(v, t, p) {
    const F = [2093, 2637, 3136, 3951, 4699, 5274];
    for (let k = 0; k < 5; k++) tn(v, t + k * 0.022 + rand(0, 0.01), { f: pick(F) * p, pk: 0.09, d: rand(0.35, 0.6) });
    nb(v, t, { k: 'w', ft: 'highpass', f: 3500, q: 1, a: 0.001, pk: 0.6, d: 0.03 });
    nb(v, t + 0.015, { k: 'w', f: 6500 * p, q: 1.2, a: 0.02, pk: 0.22, d: 0.3 });
    v.wet(0.4);
  },
  lightning(v, t, p) {
    const s = v.N('w', t, t + 0.45), w = v.W(20), bp = v.F('bandpass', 2600 * p, 0.6), e = v.G(0);
    spikes(e.gain, t, 0.35, 26, 0.5, 0.012);
    s.connect(w); w.connect(bp); bp.connect(e); e.connect(v.out);
    tn(v, t, { w: 'sawtooth', f: 62 * p, pk: 0.25, d: 0.3, drive: 6, lp: 1600 });
    nb(v, t, { k: 'w', ft: 'highpass', f: 2500, q: 0.7, a: 0.0005, pk: 0.9, d: 0.03 });
    nb(v, t + 0.05, { k: 'b', ft: 'lowpass', f: 320, q: 0.7, a: 0.1, pk: 0.6, d: 1.2 });
    v.wet(0.4);
  },
  meteorFall(v, t, p) {
    nb(v, t, { k: 'p', f: 3000 * p, fe: 280 * p, q: 1.6, a: 0.7, pk: 0.8, d: 0.12 });
    tn(v, t, { f: 1000 * p, fe: 140 * p, a: 0.6, pk: 0.08, d: 0.2 });
    nb(v, t + 0.2, { k: 'b', ft: 'lowpass', f: 300, fe: 600, q: 1, a: 0.55, pk: 0.5, d: 0.1, drive: 3 });
  },
  whirlwind(v, t, p) {
    const dur = 0.7, end = t + dur + 0.05;
    const s = v.N('p', t, end), bp = v.F('bandpass', 900 * p, 1.3), am = v.G(0.5), e = v.G(0);
    const lfo = v.O('sine', 8.5 * p, t, end), lg = v.G(0.5), lf = v.G(500 * p);
    lfo.connect(lg); lg.connect(am.gain); lfo.connect(lf); lf.connect(bp.frequency);
    s.connect(bp); bp.connect(am); am.connect(e);
    let x = e;
    const pn = v.Pn(0.001);
    if (pn) { const lp = v.G(0.6); lfo.connect(lp); lp.connect(pn.pan); e.connect(pn); x = pn; }
    x.connect(v.out);
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(1, t + 0.12);
    e.gain.setValueAtTime(1, t + dur - 0.2);
    e.gain.linearRampToValueAtTime(0, t + dur);
  },
  leap(v, t, p) {
    nb(v, t, { k: 'p', f: 350 * p, fp: 1500 * p, fe: 900 * p, q: 1.1, a: 0.12, pk: 0.6, d: 0.18 });
    tn(v, t, { f: 120 * p, fe: 180 * p, a: 0.05, pk: 0.15, d: 0.15 });
  },
  slam(v, t, p) {
    tn(v, t, { f: 75 * p, fe: 28, sw: 0.4, pk: 1, d: 0.7 });
    nb(v, t, { k: 'p', ft: 'lowpass', f: 1400 * p, fe: 200, q: 0.8, pk: 0.9, d: 0.16, drive: 2 });
    const s = v.N('w', t + 0.03, t + 0.7), bp = v.F('bandpass', 2500 * p, 1.5), e = v.G(0);
    spikes(e.gain, t + 0.03, 0.5, 14, 0.35, 0.015, 1.6);
    s.connect(bp); bp.connect(e); e.connect(v.out);
    v.wet(0.35);
  },
  warcry(v, t, p) {
    vox(v, t, {
      f: 140 * p, d: 0.85, c: [[0, 0.85], [0.15, 1.2], [0.55, 1.1], [0.85, 0.8]], vow: 'o', to: 'a', mt: 0.12,
      vib: [6, 25], drive: 3, breath: 0.25, pk: 0.75, fg: 3.5, a: 0.05, hold: 0.7,
    });
    v.wet(0.4);
  },
  roll(v, t, p) {
    nb(v, t, { k: 'p', f: 300 * p, fp: 900 * p, fe: 350 * p, q: 0.8, a: 0.1, pk: 0.45, d: 0.22 });
    nb(v, t + 0.05, { k: 'w', ft: 'highpass', f: 3000, q: 0.5, a: 0.05, pk: 0.06, d: 0.15 });
  },
  blink(v, t, p) {
    const d = 0.26, s = v.N('w', t, t + d + 0.02), bp = v.F('bandpass', 700 * p, 2), e = v.G(0);
    bp.frequency.setValueAtTime(700 * p, t);
    bp.frequency.exponentialRampToValueAtTime(4500 * p, t + d);
    e.gain.setValueAtTime(0.002, t);
    e.gain.exponentialRampToValueAtTime(0.6, t + d);
    e.gain.linearRampToValueAtTime(0, t + d + 0.01);
    s.connect(bp); bp.connect(e); e.connect(v.out);
    tn(v, t, { f: 300 * p, fe: 1500 * p, a: d, pk: 0.15, d: 0.01 });
    tn(v, t + d, { f: 1100 * p, fe: 180 * p, sw: 0.04, pk: 0.5, d: 0.06 });
    v.wet(0.3);
  },
  trap(v, t, p) {
    nb(v, t, { k: 'w', ft: 'highpass', f: 2200, q: 0.7, a: 0.0005, pk: 0.8, d: 0.02 });
    metal(v, t, 1350 * p, [1, 2.3, 3.7, 5.2], 0.14, 0.25);
    tn(v, t, { f: 220 * p, fe: 80 * p, pk: 0.5, d: 0.07 });
  },
  summon(v, t, p, pp) {
    const base = 220 * pp;
    [1, 1.189, 1.498].forEach((r, k) => tn(v, t + k * 0.05, { w: 'triangle', f: base * r, fe: base * r * 2, sw: 0.9, a: 0.5, pk: 0.12, d: 0.6 }));
    nb(v, t, { k: 'p', f: 300 * p, fe: 3000 * p, q: 2, a: 0.7, pk: 0.4, d: 0.4 });
    v.wet(0.6);
  },
  potion(v, t, p, pp) {
    for (let k = 0; k < 3; k++) {
      const f = rand(180, 260) * p;
      tn(v, t + k * 0.09 + rand(0, 0.02), { f, fe: f * 2.8, sw: 0.05, a: 0.005, pk: 0.4, d: 0.06, lp: 1200 });
    }
    tn(v, t + 0.3, { f: 2637 * pp, pk: 0.07, d: 0.3 });
    tn(v, t + 0.34, { f: 3520 * pp, pk: 0.06, d: 0.3 });
  },
  heal(v, t, p, pp) {
    [74, 78, 81, 86].forEach((m, k) => {
      tn(v, t + k * 0.045, { f: mf(m) * pp, a: 0.012, pk: 0.13, d: 1.2 });
      tn(v, t + k * 0.045, { w: 'triangle', f: mf(m) * pp * 2, a: 0.012, pk: 0.025, d: 0.6 });
    });
    v.wet(0.5);
  },

  // ── loot / ui ──
  gold(v, t, p) {
    const n = 2 + ((Math.random() * 3) | 0), end = t + n * 0.07 + 0.15;
    const a = v.O('sine', 3000, t, end), b = v.O('sine', 3000, t, end), bg = v.G(0.5), e = v.G(0);
    a.connect(e); b.connect(bg); bg.connect(e); e.connect(v.out);
    e.gain.setValueAtTime(0, t);
    let x = t;
    for (let k = 0; k < n; k++) {
      const f = rand(2600, 4200) * p;
      a.frequency.setValueAtTime(f, x);
      b.frequency.setValueAtTime(f * 2.76, x);
      e.gain.setValueAtTime(rand(0.12, 0.2), x);
      e.gain.setTargetAtTime(0, x + 0.002, 0.025);
      x += rand(0.035, 0.07);
    }
  },
  itemDrop(v, t, p) {
    tn(v, t, { f: 170 * p, fe: 80 * p, pk: 0.5, d: 0.1 });
    nb(v, t, { k: 'p', ft: 'lowpass', f: 700 * p, q: 0.8, pk: 0.4, d: 0.06 });
  },
  itemDropRare(v, t, p, pp) {
    SFX.itemDrop(v, t, p);
    [88, 95].forEach((m, k) => tn(v, t + 0.04 + k * 0.06, { f: mf(m) * pp, pk: 0.1, d: 0.7 }));
    v.wet(0.35);
  },
  itemDropLegendary(v, t, p, pp) {
    SFX.itemDrop(v, t, p);
    tn(v, t, { f: 55, fe: 75, sw: 1, a: 0.3, pk: 0.3, d: 0.9 });
    [74, 78, 81, 86, 90, 93, 98].forEach((m, k) => {
      tn(v, t + 0.08 + k * 0.075, { f: mf(m) * pp, a: 0.004, pk: 0.11, d: 0.9 - k * 0.05 });
      tn(v, t + 0.08 + k * 0.075, { f: mf(m) * pp * 2, a: 0.004, pk: 0.025, d: 0.4 });
    });
    [62, 69, 74, 78].forEach((m) => tn(v, t + 0.1, { w: 'triangle', f: mf(m) * pp, det: rand(-8, 8), a: 0.6, pk: 0.06, d: 0.8 }));
    const s = v.N('w', t + 0.1, t + 1.4), hp = v.F('highpass', 6000, 0.7), e = v.G(0);
    spikes(e.gain, t + 0.1, 1.1, 30, 0.2, 0.02);
    s.connect(hp); hp.connect(e); e.connect(v.out);
    v.wet(0.6);
  },
  pickup(v, t, p) {
    tn(v, t, { f: 1250 * p, fe: 1900 * p, sw: 0.03, pk: 0.22, d: 0.08 });
    tn(v, t + 0.035, { w: 'triangle', f: 2500 * p, pk: 0.07, d: 0.07 });
  },
  equip(v, t, p) {
    const s = v.N('w', t, t + 0.18), bp = v.F('bandpass', 1500 * p, 1.2), e = v.G(0);
    spikes(e.gain, t, 0.12, 7, 0.35, 0.015);
    s.connect(bp); bp.connect(e); e.connect(v.out);
    metal(v, t + 0.07, 900 * p, [1, 2.6, 4.1], 0.12, 0.15);
    tn(v, t + 0.065, { f: 200 * p, fe: 120 * p, pk: 0.25, d: 0.05 });
  },
  click(v, t, p) {
    tn(v, t, { w: 'triangle', f: 1900 * p, fe: 1300 * p, sw: 0.02, pk: 0.18, d: 0.025 });
  },
  open(v, t, p) {
    nb(v, t, { k: 'p', f: 500 * p, fe: 1600 * p, q: 1.2, a: 0.08, pk: 0.3, d: 0.12 });
    tn(v, t, { f: 220 * p, fe: 330 * p, a: 0.02, pk: 0.08, d: 0.13 });
  },
  close(v, t, p) {
    nb(v, t, { k: 'p', f: 1500 * p, fe: 450 * p, q: 1.2, a: 0.05, pk: 0.28, d: 0.1 });
    tn(v, t, { f: 330 * p, fe: 210 * p, a: 0.01, pk: 0.08, d: 0.1 });
  },
  denied(v, t, p) {
    const e = v.G(0), lp = v.F('lowpass', 650, 1);
    for (const f of [110, 116.5]) v.O('square', f * p, t, t + 0.3).connect(lp);
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(0.16, t + 0.01);
    e.gain.setValueAtTime(0.16, t + 0.18);
    e.gain.linearRampToValueAtTime(0, t + 0.24);
    lp.connect(e); e.connect(v.out);
  },
  chest(v, t, p) {
    const d = 0.45, o = v.O('sawtooth', 80 * p, t, t + d + 0.05), bp = v.F('bandpass', 700 * p, 7);
    const am = v.G(0.6), lfo = v.O('square', 28, t, t + d + 0.05), lg = v.G(0.4), e = v.G(0);
    o.frequency.setValueAtTime(70 * p, t);
    o.frequency.linearRampToValueAtTime(115 * p, t + 0.25);
    o.frequency.linearRampToValueAtTime(85 * p, t + d);
    bp.frequency.setValueAtTime(600 * p, t);
    bp.frequency.linearRampToValueAtTime(1050 * p, t + 0.25);
    bp.frequency.linearRampToValueAtTime(700 * p, t + d);
    lfo.connect(lg); lg.connect(am.gain);
    o.connect(bp); bp.connect(am); am.connect(e); e.connect(v.out);
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(0.9, t + 0.05);
    e.gain.setValueAtTime(0.9, t + d - 0.1);
    e.gain.linearRampToValueAtTime(0, t + d);
    const L = t + d + 0.03; // latch
    nb(v, L, { k: 'w', ft: 'highpass', f: 2500, a: 0.0005, pk: 0.6, d: 0.02 });
    metal(v, L, 1100 * p, [1, 2.7, 4.4], 0.1, 0.2);
    tn(v, L, { f: 300 * p, fe: 120 * p, pk: 0.4, d: 0.06 });
  },
  break(v, t, p) {
    tn(v, t, { f: 160 * p, fe: 70 * p, pk: 0.5, d: 0.08 });
    const s = v.N('w', t, t + 0.5), bp = v.F('bandpass', 3200 * p, 0.8), e = v.G(0);
    spikes(e.gain, t, 0.35, 18, 0.45, 0.02, 1.8);
    s.connect(bp); bp.connect(e); e.connect(v.out);
    for (let k = 0; k < 4; k++) tn(v, t + rand(0, 0.2), { f: rand(2200, 5200) * p, pk: 0.06, d: rand(0.05, 0.15) });
    nb(v, t, { k: 'w', ft: 'highpass', f: 1500, a: 0.001, pk: 0.6, d: 0.05 });
  },
  shrine(v, t) {
    INS.choir(v, t, [62, 66, 69, 74], 0.9, { vel: 0.3, att: 0.5, rel: 1.4 });
    INS.bell(v, t + 0.05, 81, { vel: 0.1, dec: 3 });
    INS.bell(v, t + 0.35, 86, { vel: 0.07, dec: 3 });
    v.wet(0.6);
  },
  waypoint(v, t, p) {
    tn(v, t, { f: 48 * p, fe: 82 * p, sw: 1, a: 0.35, pk: 0.6, d: 1 });
    nb(v, t, { k: 'p', f: 200, fp: 700, fe: 250, q: 2, a: 0.4, pk: 0.4, d: 0.9 });
    tn(v, t, { w: 'triangle', f: 220 * p, det: -10, a: 0.3, pk: 0.06, d: 1.1 });
    tn(v, t, { w: 'triangle', f: 330 * p, det: 10, a: 0.3, pk: 0.05, d: 1.1 });
    v.wet(0.65);
  },
  door(v, t, p) {
    const d = 1, s = v.N('b', t, t + d + 0.1, 1.5), bp = v.F('bandpass', 320 * p, 2), e = v.G(0);
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(1.2, t + 0.15);
    e.gain.setValueAtTime(1.2, t + d - 0.2);
    e.gain.linearRampToValueAtTime(0, t + d);
    s.connect(bp); bp.connect(e); e.connect(v.out);
    const g2 = v.N('w', t, t + d), bp2 = v.F('bandpass', 1200 * p, 3), e2 = v.G(0);
    spikes(e2.gain, t + 0.05, d - 0.15, 22, 0.12, 0.02);
    g2.connect(bp2); bp2.connect(e2); e2.connect(v.out);
    tn(v, t, { f: 42, a: 0.2, pk: 0.3, d });
    tn(v, t + d - 0.05, { f: 90 * p, fe: 40, pk: 0.7, d: 0.25 });
    nb(v, t + d - 0.05, { k: 'p', ft: 'lowpass', f: 600, pk: 0.5, d: 0.15 });
    v.wet(0.3);
  },

  // ── creatures ──
  goblinDie(v, t, p) {
    vox(v, t, { f: 600 * p, d: 0.45, c: [[0, 1], [0.07, 1.75], [0.45, 0.45]], vow: 'i', vib: [28, 45], pk: 0.5, fg: 3, a: 0.015, hold: 0.3, n: 1 });
  },
  goblinAttack(v, t, p) {
    vox(v, t, { f: 250 * p, d: 0.26, c: [[0, 0.9], [0.26, 1.25]], vow: 'e', growl: [32, 0.45], breath: 0.4, pk: 0.45, fg: 3, a: 0.02, hold: 0.5 });
  },
  wolfDie(v, t, p) {
    vox(v, t, { f: 900 * p, d: 0.3, c: [[0, 1.2], [0.04, 1.45], [0.3, 0.55]], vow: 'a', fs: 1.3, pk: 0.45, fg: 3, a: 0.01, hold: 0.25, n: 1 });
    vox(v, t + 0.34, { f: 560 * p, d: 0.32, c: [[0, 1], [0.32, 0.75]], vow: 'u', fs: 1.4, pk: 0.18, fg: 3, a: 0.04, hold: 0.4, n: 1, vib: [9, 30] });
  },
  wolfAttack(v, t, p) {
    nb(v, t, { k: 'p', f: 700 * p, q: 2, a: 0.03, pk: 0.4, d: 0.18, am: [26, 0.45] });
    tn(v, t, { w: 'sawtooth', f: 110 * p, fe: 95 * p, a: 0.03, pk: 0.12, d: 0.18, lp: 900 });
    nb(v, t + 0.17, { k: 'w', ft: 'highpass', f: 1800, a: 0.0005, pk: 0.7, d: 0.02 });
    tn(v, t + 0.17, { f: 600 * p, fe: 150 * p, pk: 0.4, d: 0.035 });
  },
  wolfHowl(v, t, p) {
    const d = 2.1, f = rand(400, 470) * p, end = t + d + 0.25;
    const a = v.O('sine', f, t, end), b = v.O('triangle', f, t, end);
    for (const o of [a, b]) {
      const q = o.frequency;
      q.setValueAtTime(f * 0.85, t);
      q.exponentialRampToValueAtTime(f * 1.45, t + 0.55);
      q.exponentialRampToValueAtTime(f * 1.38, t + 1.4);
      q.exponentialRampToValueAtTime(f * 0.92, t + d);
    }
    b.detune.value = 6;
    const lfo = v.O('sine', 5.5, t, end), lg = v.G(0);
    lg.gain.setValueAtTime(0, t);
    lg.gain.linearRampToValueAtTime(30, t + 1.1);
    lfo.connect(lg); lg.connect(a.detune); lg.connect(b.detune);
    const bg = v.G(0.25), lp = v.F('lowpass', 1500, 0.7), e = v.G(0);
    a.connect(lp); b.connect(bg); bg.connect(lp); lp.connect(e);
    nb(v, t, { k: 'w', f: 1200, q: 3, a: 0.4, pk: 0.05, d: d - 0.4, to: e });
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(0.4, t + 0.35);
    e.gain.setValueAtTime(0.4, t + d - 0.6);
    e.gain.setTargetAtTime(0, t + d - 0.6, 0.12);
    e.connect(v.out);
    v.wet(0.8);
  },
  spiderHiss(v, t, p) {
    nb(v, t, { k: 'w', ft: 'highpass', f: 3000 * p, q: 0.8, a: 0.04, pk: 0.35, d: 0.4, am: [24, 0.3] });
  },
  spiderDie(v, t, p) {
    SFX.hitChitin(v, t, p * 0.8);
    nb(v, t + 0.04, { k: 'w', ft: 'highpass', f: 2500 * p, q: 0.8, a: 0.05, pk: 0.3, d: 0.55, am: [30, 0.35] });
    for (let k = 0; k < 3; k++) nb(v, t + 0.15 + rand(0, 0.35), { k: 'w', f: rand(2000, 3000), q: 6, a: 0.0005, pk: 0.35, d: 0.02 });
  },
  skeletonRattle(v, t, p) {
    const d = rand(0.25, 0.4), s = v.N('w', t, t + d + 0.05), bp = v.F('bandpass', 2600 * p, 6), bp2 = v.F('bandpass', 1500 * p, 5), e = v.G(0);
    spikes(e.gain, t, d, 8 + ((Math.random() * 6) | 0), 1.1, 0.006);
    s.connect(bp); s.connect(bp2); bp.connect(e); bp2.connect(e); e.connect(v.out);
  },
  skeletonDie(v, t, p) {
    tn(v, t, { f: 140 * p, fe: 70, pk: 0.4, d: 0.1 });
    const d = 0.8, s = v.N('w', t, t + d + 0.05), bp = v.F('bandpass', 2200 * p, 4), bp2 = v.F('bandpass', 1200 * p, 4), e = v.G(0);
    spikes(e.gain, t, d, 22, 1.1, 0.008, 1.8);
    s.connect(bp); s.connect(bp2); bp.connect(e); bp2.connect(e); e.connect(v.out);
    for (let k = 0; k < 4; k++) tn(v, t + rand(0, 0.5), { w: 'triangle', f: rand(600, 1300) * p, pk: 0.12, d: 0.04 });
  },
  wraithWail(v, t, p) {
    const d = 1.4, f = 520 * p, end = t + d + 0.3;
    const a = v.O('sine', f, t, end), b = v.O('sine', f, t, end);
    b.detune.value = 14;
    for (const o of [a, b]) {
      o.frequency.setValueAtTime(f * 0.85, t);
      o.frequency.linearRampToValueAtTime(f * 1.35, t + 0.45);
      o.frequency.linearRampToValueAtTime(f * 1.05, t + d);
    }
    const lfo = v.O('sine', 6, t, end), lg = v.G(35), e = v.G(0);
    lfo.connect(lg); lg.connect(a.detune); lg.connect(b.detune);
    a.connect(e); b.connect(e);
    const nz = v.N('w', t, end), bp = v.F('bandpass', f * 2.2, 5), ng = v.G(0.6);
    bp.frequency.setValueAtTime(f * 1.9, t);
    bp.frequency.linearRampToValueAtTime(f * 2.9, t + 0.45);
    bp.frequency.linearRampToValueAtTime(f * 2.2, t + d);
    nz.connect(bp); bp.connect(ng); ng.connect(e);
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(0.2, t + 0.3);
    e.gain.setValueAtTime(0.2, t + d - 0.45);
    e.gain.setTargetAtTime(0, t + d - 0.45, 0.12);
    e.connect(v.out);
    v.wet(0.75);
  },
  wraithDie(v, t, p) {
    const d = 1.3, f = 700 * p, end = t + d + 0.35;
    const a = v.O('sine', f, t, end), b = v.O('sine', f, t, end), lfo = v.O('sine', 7, t, end), lg = v.G(0), e = v.G(0);
    b.detune.value = 18;
    for (const o of [a, b]) { o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.3, t + d); }
    lg.gain.setValueAtTime(5, t);
    lg.gain.linearRampToValueAtTime(80, t + d);
    lfo.connect(lg); lg.connect(a.detune); lg.connect(b.detune);
    a.connect(e); b.connect(e);
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(0.22, t + 0.05);
    e.gain.setTargetAtTime(0, t + 0.5, 0.18);
    e.connect(v.out);
    nb(v, t, { k: 'p', f: 2200 * p, fe: 300 * p, q: 1.5, a: 0.25, pk: 0.45, d: 0.9 });
    v.wet(0.8);
  },
  orcDie(v, t, p) {
    vox(v, t, { f: 95 * p, d: 0.65, c: [[0, 1.05], [0.15, 1], [0.65, 0.62]], vow: 'o', growl: [22, 0.4], drive: 4, breath: 0.3, pk: 0.7, fg: 4, fs: 0.85, a: 0.03, hold: 0.45 });
  },
  orcAttack(v, t, p) {
    vox(v, t, { f: 118 * p, d: 0.28, c: [[0, 0.95], [0.08, 1.05], [0.28, 0.85]], vow: 'a', growl: [26, 0.3], drive: 3, breath: 0.3, pk: 0.6, fg: 4, fs: 0.8, a: 0.02, hold: 0.5 });
  },
  trollRoar(v, t, p) {
    roar(v, t, 55 * p, 1.4, 0.55, 5);
    v.wet(0.45);
  },
  bossRoar(v, t, p) {
    roar(v, t, 42 * p, 2.2, 0.5, 8);
    vox(v, t + 0.05, { f: 88 * p, d: 2.1, c: [[0, 0.9], [0.3, 1.15], [2.1, 0.7]], vow: 'a', to: 'o', mt: 1.5, growl: [19, 0.35], drive: 6, breath: 0.4, pk: 0.45, fg: 3, fs: 0.75, a: 0.15, hold: 0.55 });
    tn(v, t, { f: 38 * p, fe: 30, a: 0.1, pk: 0.5, d: 2 });
    v.wet(0.85);
  },
  playerHurt(v, t, p) {
    tn(v, t, { f: 170 * p, fe: 80 * p, pk: 0.6, d: 0.12 });
    vox(v, t, { f: 190 * p, d: 0.16, c: [[0, 1], [0.16, 0.7]], vow: 'u', pk: 0.35, fg: 4, a: 0.01, hold: 0.4, breath: 0.2 });
    nb(v, t, { k: 'p', ft: 'lowpass', f: 1200, pk: 0.4, d: 0.06 });
  },
  playerDie(v, t, p) {
    tn(v, t, { f: 65 * p, fe: 30, sw: 1, pk: 1, d: 1.4 });
    nb(v, t, { k: 'b', ft: 'lowpass', f: 600, fe: 150, pk: 0.8, d: 0.8 });
    const lp = v.F('lowpass', 500, 0.8), e = v.G(0);
    for (const m of [38, 39, 26]) v.O('sawtooth', mf(m), t, t + 2.6).connect(lp);
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(0.18, t + 0.04);
    e.gain.exponentialRampToValueAtTime(EPS, t + 2.5);
    lp.connect(e); e.connect(v.out);
    v.wet(0.9);
  },
  heartbeat(v, t, p) {
    const o = v.O('sine', 60 * p, t, t + 0.6), w = v.W(3), e = v.G(0), q = o.frequency;
    e.gain.setValueAtTime(0, t);
    for (const [dt, a] of [[0, 1], [0.24, 0.65]]) {
      const x = t + dt;
      q.setValueAtTime(72 * p, x);
      q.exponentialRampToValueAtTime(38 * p, x + 0.12);
      e.gain.setValueAtTime(0, x);
      e.gain.linearRampToValueAtTime(0.6 * a, x + 0.008);
      e.gain.setTargetAtTime(0, x + 0.03, 0.05);
    }
    o.connect(w); w.connect(e); e.connect(v.out);
  },
  footstep(v, t, p) {
    const s = v.N('b', t, t + 0.14, p), f = v.F('lowpass', rand(500, 900), 0.7), e = v.G(0);
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(0.4, t + 0.006);
    e.gain.setTargetAtTime(0, t + 0.012, 0.02);
    s.connect(f); f.connect(e); e.connect(v.out);
  },

  // ── Act II creatures ──
  batScreech(v, t, p) {
    for (let k = 0; k < 3; k++) { const x = t + k * rand(0.05, 0.08), f = rand(3200, 4200) * p; tn(v, x, { f, fe: f * 0.7, pk: 0.1, d: 0.05 }); }
    nb(v, t, { k: 'w', ft: 'highpass', f: 4000 * p, q: 1, a: 0.005, pk: 0.12, d: 0.12 });
  },
  batDie(v, t, p) {
    tn(v, t, { f: 3600 * p, fe: 1200 * p, pk: 0.12, d: 0.18 });
    nb(v, t + 0.05, { k: 'p', f: 900 * p, q: 1, a: 0.01, pk: 0.3, d: 0.15, am: [30, 0.5] });
  },
  wormRumble(v, t, p) {
    nb(v, t, { k: 'b', ft: 'lowpass', f: 180 * p, q: 0.8, a: 0.2, pk: 0.9, d: 0.9, drive: 3 });
    tn(v, t, { f: 46 * p, fe: 38 * p, a: 0.15, pk: 0.5, d: 0.9 });
    for (let k = 0; k < 6; k++) nb(v, t + rand(0, 0.7), { k: 'p', f: rand(300, 700), q: 3, a: 0.002, pk: 0.3, d: 0.05 });
    v.wet(0.3);
  },
  wormDie(v, t, p) { roar(v, t, 70 * p, 0.9, 0.4, 3); SFX.hitChitin(v, t, p * 0.7); v.wet(0.3); },
  dwarfAttack(v, t, p) {
    vox(v, t, { f: 135 * p, d: 0.3, c: [[0, 0.95], [0.1, 1.1], [0.3, 0.9]], vow: 'a', growl: [24, 0.25], drive: 2.5, breath: 0.3, pk: 0.55, fg: 4, fs: 0.82, a: 0.02, hold: 0.5 });
  },
  dwarfDie(v, t, p) {
    vox(v, t, { f: 120 * p, d: 0.7, c: [[0, 1.05], [0.15, 1], [0.7, 0.6]], vow: 'o', growl: [20, 0.3], drive: 3, breath: 0.3, pk: 0.65, fg: 4, fs: 0.82, a: 0.03, hold: 0.45 });
  },
  houndGrowl(v, t, p) {
    vox(v, t, { f: 150 * p, d: 0.5, c: [[0, 0.9], [0.5, 1]], vow: 'o', growl: [34, 0.6], drive: 5, breath: 0.6, pk: 0.4, fg: 3, fs: 1.1, a: 0.05, hold: 0.6 });
    nb(v, t, { k: 'p', ft: 'lowpass', f: 700, q: 1, a: 0.05, pk: 0.3, d: 0.5, am: [30, 0.5] });
  },
  golemStep(v, t, p) {
    tn(v, t, { f: 60 * p, fe: 32, sw: 0.4, pk: 0.9, d: 0.5 });
    nb(v, t, { k: 'b', ft: 'lowpass', f: 400 * p, fe: 120, pk: 0.7, d: 0.4, drive: 2 });
    for (let k = 0; k < 5; k++) nb(v, t + rand(0.02, 0.3), { k: 'w', f: rand(1500, 3000), q: 4, a: 0.001, pk: 0.25, d: 0.03 });
    v.wet(0.35);
  },
  golemDie(v, t, p) {
    SFX.golemStep(v, t, p * 0.8); SFX.golemStep(v, t + 0.35, p * 0.7);
    nb(v, t, { k: 'b', ft: 'lowpass', f: 300, q: 0.8, a: 0.1, pk: 0.8, d: 2, drive: 3 });
    v.wet(0.6);
  },
  stoneCrack(v, t, p) {
    const d = 0.5, s = v.N('w', t, t + d), bp = v.F('bandpass', 1800 * p, 3), e = v.G(0);
    spikes(e.gain, t, d, 14, 0.9, 0.01, 1.5);
    s.connect(bp); bp.connect(e); e.connect(v.out);
    tn(v, t, { f: 90 * p, fe: 50, pk: 0.5, d: 0.25 });
  },
  lavaBurst(v, t, p) {
    nb(v, t, { k: 'p', ft: 'lowpass', f: 300 * p, fp: 1800 * p, fe: 400 * p, q: 1, a: 0.05, pk: 0.8, d: 0.6, drive: 3 });
    for (let k = 0; k < 8; k++) nb(v, t + rand(0.05, 0.6), { k: 'w', f: rand(1500, 3500), q: 4, a: 0.001, pk: 0.2, d: 0.02 });
    tn(v, t, { f: 70 * p, fe: 40, pk: 0.5, d: 0.4 });
    v.wet(0.4);
  },
  anvil(v, t, p) {
    metal(v, t, 330 * p * rand(0.98, 1.02), [1, 2.76, 5.4, 8.93, 13.3], 1.2, 0.35);
    tn(v, t, { f: 140 * p, fe: 90 * p, pk: 0.3, d: 0.08 });
    v.wet(0.5);
  },

  // ── story / world ──
  beaconIgnite(v, t) {
    nb(v, t, { k: 'p', ft: 'lowpass', f: 300, fp: 3200, fe: 700, q: 1, a: 0.45, pk: 0.75, d: 2 });
    nb(v, t + 0.1, { k: 'b', ft: 'lowpass', f: 450, q: 0.9, a: 0.3, pk: 0.6, d: 2.2, drive: 3 });
    const s = v.N('w', t + 0.2, t + 2.6), hp = v.F('highpass', 1800, 0.7), e = v.G(0);
    spikes(e.gain, t + 0.2, 2.3, 60, 0.3, 0.008);
    s.connect(hp); hp.connect(e); e.connect(v.out);
    INS.strings(v, t, [50, 57, 62, 66], 1.3, { vel: 0.32, att: 1.4, rel: 1.4, cut: 1500 });
    INS.bell(v, t + 1.4, 74, { vel: 0.08, dec: 3 });
    v.wet(0.6);
  },
  fireCrackle(v, t, p) {
    const s = v.N('w', t, t + 0.35), hp = v.F('highpass', 2000 * p, 0.7), e = v.G(0);
    spikes(e.gain, t, 0.3, 9, 0.22, 0.006);
    s.connect(hp); hp.connect(e); e.connect(v.out);
  },

  // ── Act III: the Weeping Woods ──
  // bark splitting: a dry crackle over a hollow knock (a Hollowed waking, a Heartroot)
  hollowCrack(v, t, p) {
    const d = 0.55, s = v.N('w', t, t + d), bp = v.F('bandpass', 1500 * p, 2.5), e = v.G(0);
    spikes(e.gain, t, d, 18, 0.8, 0.008, 1.6);
    s.connect(bp); bp.connect(e); e.connect(v.out);
    tn(v, t, { w: 'triangle', f: 210 * p, fe: 120 * p, pk: 0.45, d: 0.14 });
    nb(v, t + 0.05, { k: 'b', f: 420 * p, q: 3, a: 0.04, pk: 0.35, d: 0.45, am: [rand(22, 30), 0.8] });
    v.wet(0.3);
  },
  // a mandrake's scream out of the earth
  rootlingShriek(v, t, p) {
    vox(v, t, { f: 820 * p, d: 0.62, c: [[0, 0.8], [0.08, 1.35], [0.45, 1.2], [0.62, 0.7]], vow: 'i', to: 'e', mt: 0.4, vib: [24, 60], breath: 0.5, pk: 0.32, fg: 3, a: 0.02, hold: 0.5, n: 2 });
    nb(v, t, { k: 'w', ft: 'highpass', f: 3500 * p, q: 0.8, a: 0.03, pk: 0.18, d: 0.5, am: [36, 0.5] });
    v.wet(0.35);
  },
  // a moth comes apart in dust: papery flutter and a tiny chime
  mothDie(v, t, p) {
    nb(v, t, { k: 'w', ft: 'highpass', f: 2600 * p, q: 0.8, a: 0.01, pk: 0.25, d: 0.35, am: [48, 0.8] });
    tn(v, t + 0.04, { f: 2400 * p, fe: 1300 * p, pk: 0.06, d: 0.4 });
    INS.bell(v, t + 0.08, 96, { vel: 0.02, dec: 0.8 });
    v.wet(0.5);
  },
  bearRoar(v, t, p) {
    roar(v, t, 62 * p, 1.3, 0.5, 6);
    vox(v, t + 0.04, { f: 105 * p, d: 1.2, c: [[0, 0.9], [0.25, 1.1], [1.2, 0.75]], vow: 'o', to: 'a', mt: 0.6, growl: [21, 0.45], drive: 5, breath: 0.5, pk: 0.4, fg: 3, fs: 0.8, a: 0.08, hold: 0.55 });
    v.wet(0.45);
  },
  // four heavy paws, faster and faster, and a snort
  bearCharge(v, t, p) {
    for (let k = 0; k < 5; k++) { const x = t + k * (0.22 - k * 0.025); tn(v, x, { f: 70 * p, fe: 36, pk: 0.5, d: 0.18 }); nb(v, x, { k: 'b', ft: 'lowpass', f: 500, pk: 0.35, d: 0.12 }); }
    nb(v, t, { k: 'p', f: 900 * p, q: 1.5, a: 0.03, pk: 0.3, d: 0.25, am: [30, 0.6] });
    v.wet(0.25);
  },
  // the White Hart's bugle: a long rising whistle out of a deep chest, falling into grunts
  hartBellow(v, t, p) {
    const d = 2.2, end = t + d + 0.3, f = 560 * p, a = v.O('sine', f, t, end), b = v.O('triangle', f, t, end), e = v.G(0);
    for (const o of [a, b]) { const q = o.frequency; q.setValueAtTime(f * 0.7, t); q.exponentialRampToValueAtTime(f * 1.9, t + 0.7); q.exponentialRampToValueAtTime(f * 1.75, t + 1.4); q.exponentialRampToValueAtTime(f * 0.8, t + d); }
    b.detune.value = 9;
    const lfo = v.O('sine', 6.5, t, end), lg = v.G(0); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(40, t + 1); lfo.connect(lg); lg.connect(a.detune); lg.connect(b.detune);
    const bg = v.G(0.3), lp = v.F('lowpass', 2600, 0.7); a.connect(lp); b.connect(bg); bg.connect(lp); lp.connect(e);
    nb(v, t, { k: 'w', f: 1800, q: 3, a: 0.5, pk: 0.05, d: d - 0.5, to: e });
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.26, t + 0.4); e.gain.setValueAtTime(0.26, t + d - 0.7); e.gain.setTargetAtTime(0, t + d - 0.7, 0.15);
    e.connect(v.out);
    vox(v, t, { f: 120 * p, d: 0.7, c: [[0, 0.9], [0.7, 1.05]], vow: 'o', growl: [18, 0.4], drive: 3, breath: 0.4, pk: 0.3, fg: 3, fs: 0.8, a: 0.1, hold: 0.5 });
    for (let k = 0; k < 3; k++) vox(v, t + d - 0.2 + k * 0.32, { f: 95 * p, d: 0.22, c: [[0, 1], [0.22, 0.8]], vow: 'u', growl: [20, 0.5], drive: 3, breath: 0.5, pk: 0.28, fg: 3, fs: 0.8, a: 0.02, hold: 0.4 });
    v.wet(0.85);
  },
  hartCharge(v, t, p) {
    for (let k = 0; k < 6; k++) { const x = t + k * 0.13; tn(v, x, { f: 85 * p, fe: 40, pk: 0.45, d: 0.12 }); nb(v, x, { k: 'w', f: 1400, q: 2, pk: 0.15, d: 0.03 }); }
    vox(v, t, { f: 140 * p, d: 0.4, c: [[0, 1], [0.4, 0.85]], vow: 'u', growl: [24, 0.5], breath: 0.6, pk: 0.3, fg: 3, a: 0.02, hold: 0.4 });
    v.wet(0.3);
  },
  // wood struck: a hollow knock and a click of splinters
  woodHit(v, t, p) {
    tn(v, t, { w: 'triangle', f: 260 * p * rand(0.9, 1.1), fe: 170 * p, pk: 0.5, d: 0.09 });
    nb(v, t, { k: 'w', f: 1900 * p, q: 3, a: 0.001, pk: 0.45, d: 0.05 });
    nb(v, t + 0.01, { k: 'p', ft: 'lowpass', f: 700, pk: 0.3, d: 0.08 });
  },
  woodDie(v, t, p) {
    SFX.hollowCrack(v, t, p * 0.85);
    nb(v, t + 0.15, { k: 'b', f: 300 * p, q: 3, a: 0.1, pk: 0.4, d: 0.8, am: [rand(14, 20), 0.85] });
    tn(v, t + 0.5, { f: 70 * p, fe: 40, pk: 0.4, d: 0.3 });
    v.wet(0.4);
  },
  // a Mourner's keen: a woman's voice sliding up out of a whisper
  mournerKeen(v, t, p) {
    vox(v, t, { f: 640 * p, d: 1.6, c: [[0, 0.85], [0.5, 1.3], [1.1, 1.2], [1.6, 0.9]], vow: 'a', to: 'i', mt: 1.2, vib: [5.5, 45], breath: 0.6, pk: 0.2, fg: 3, a: 0.25, hold: 0.6, n: 2 });
    INS.whisper(v, t, 1.8, { vel: 0.08 });
    v.wet(0.85);
  },
  // the sap takes hold: a thick, gulping set
  sapRoot(v, t, p) {
    tn(v, t, { f: 210 * p, fe: 80 * p, sw: 0.3, pk: 0.5, d: 0.35 });
    for (let k = 0; k < 4; k++) tn(v, t + 0.05 + k * rand(0.05, 0.09), { f: rand(300, 520) * p, fe: rand(140, 220) * p, pk: 0.15, d: 0.06 });
    nb(v, t, { k: 'b', ft: 'lowpass', f: 600, q: 1, a: 0.04, pk: 0.4, d: 0.4 });
    v.wet(0.25);
  },
  // and breaks: brittle amber cracking like ice
  sapCrack(v, t, p) {
    const d = 0.35, s = v.N('w', t, t + d), hp = v.F('highpass', 2600 * p, 0.8), e = v.G(0);
    spikes(e.gain, t, d, 12, 0.6, 0.006, 1.8);
    s.connect(hp); hp.connect(e); e.connect(v.out);
    tn(v, t, { w: 'triangle', f: 1350 * p, fe: 900 * p, pk: 0.12, d: 0.2 });
    v.wet(0.3);
  },
  // a wall of thorns dries, cracks and sinks
  thornWither(v, t, p) {
    const d = 1.3, s = v.N('w', t, t + d), bp = v.F('bandpass', 2600 * p, 1.5), e = v.G(0);
    spikes(e.gain, t, d, 40, 0.45, 0.01, 1.2);
    bp.frequency.setValueAtTime(3200 * p, t); bp.frequency.exponentialRampToValueAtTime(900 * p, t + d);
    s.connect(bp); bp.connect(e); e.connect(v.out);
    nb(v, t, { k: 'b', f: 260 * p, q: 3, a: 0.2, pk: 0.35, d: 1.0, am: [rand(12, 18), 0.8] });
    tn(v, t + 0.1, { f: 60 * p, fe: 34, pk: 0.4, d: 0.9 });
    v.wet(0.5);
  },
  // the Lady's Song of Sorrow: a high line on 'a' over a bell
  amaranthSong(v, t) {
    INS.choir(v, t, [69, 76], 1.7, { vel: 0.22, att: 0.35, rel: 1.2, vowel: 'a' });
    INS.choir(v, t + 0.5, [72], 1.1, { vel: 0.14, att: 0.3, rel: 1, vowel: 'a' });
    INS.bell(v, t + 0.1, 81, { vel: 0.05, dec: 3 });
    v.wet(0.8);
  },
  // the First Autumn: a long gust through high leaves
  windGust(v, t, p) {
    const d = 4, s = v.N('p', t, t + d), bp = v.F('bandpass', 500 * p, 0.8), hp = v.F('highpass', 2500, 0.7), e = v.G(0), e2 = v.G(0);
    bp.frequency.setValueAtTime(300 * p, t); bp.frequency.exponentialRampToValueAtTime(1200 * p, t + d * 0.45); bp.frequency.exponentialRampToValueAtTime(400 * p, t + d);
    asr(e.gain, t, d * 0.4, 0.6, t + d * 0.5, d * 0.5);
    const s2 = v.N('w', t, t + d); spikes(e2.gain, t + 0.6, d - 1, 60, 0.07, 0.03);
    s.connect(bp); bp.connect(e); e.connect(v.out); s2.connect(hp); hp.connect(e2); e2.connect(v.out);
    v.wet(0.5);
  },

  // ── Act IV: the Field of Ash and the Ashen Forge ──
  // a flue draws breath: two seconds of air rushing up into the grate, the leather of the bellows creaking
  bellowsInhale(v, t, p) {
    const d = 2, s = v.N('p', t, t + d + 0.2), bp = v.F('bandpass', 200 * p, 1.1), e = v.G(0);
    bp.frequency.setValueAtTime(170 * p, t); bp.frequency.exponentialRampToValueAtTime(1100 * p, t + d);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.55, t + d * 0.93); e.gain.linearRampToValueAtTime(0, t + d + 0.08);
    s.connect(bp); bp.connect(e); e.connect(v.out);
    nb(v, t + 0.3, { k: 'b', f: 240 * p, q: 4, a: 0.6, pk: 0.14, d: 1.1, am: [rand(11, 16), 0.85] });
    tn(v, t, { w: 'triangle', f: 40, fe: 62, sw: d, a: 1.4, pk: 0.25, d: 0.6 });
    v.wet(0.45);
  },
  // and breathes out fire: a deep roar, the rush of flame, embers crackling
  bellowsRoar(v, t, p) {
    roar(v, t, 52 * p, 1.3, 0.55, 5);
    nb(v, t, { k: 'p', ft: 'lowpass', f: 600 * p, fp: 3200 * p, fe: 420 * p, q: 0.8, a: 0.06, pk: 0.75, d: 1.2, drive: 2 });
    const s = v.N('w', t + 0.1, t + 1.4), hp = v.F('highpass', 2400, 0.7), e = v.G(0);
    spikes(e.gain, t + 0.1, 1.2, 40, 0.25, 0.008, 1.4);
    s.connect(hp); hp.connect(e); e.connect(v.out);
    v.wet(0.45);
  },
  // the Ember Cradle drinks a fire: a sucking rush that rises into a small, warm glow
  lanternDrink(v, t, p) {
    nb(v, t, { k: 'p', ft: 'bandpass', f: 2400 * p, fe: 380 * p, q: 1.2, a: 0.25, pk: 0.4, d: 0.45 });
    tn(v, t + 0.15, { f: 260 * p, fe: 620 * p, sw: 0.35, a: 0.08, pk: 0.12, d: 0.5 });
    INS.bell(v, t + 0.42, 81, { vel: 0.03, dec: 1.6 });
    v.wet(0.4);
  },
  // a stoker's chain: links knocking together
  chainRattle(v, t, p) {
    for (let k = 0; k < 7; k++) metal(v, t + k * rand(0.03, 0.07), 1700 * p * rand(0.85, 1.15), [1, 2.4, 3.9], 0.12, 0.05);
    v.wet(0.2);
  },
  // and the chain tearing from its post: a hard iron snap, links flying
  chainSnap(v, t, p) {
    metal(v, t, 880 * p, [1, 2.76, 5.4, 8.9], 0.7, 0.32);
    nb(v, t, { k: 'w', ft: 'highpass', f: 3500, q: 0.7, a: 0.001, pk: 0.5, d: 0.08 });
    for (let k = 0; k < 6; k++) metal(v, t + 0.12 + k * rand(0.05, 0.11), 1900 * rand(0.8, 1.2), [1, 2.4, 3.9], 0.1, 0.05);
    v.wet(0.3);
  },
  // a spearman's shield takes the blow: a wooden thud with an iron rim
  shieldBlock(v, t, p) {
    tn(v, t, { w: 'triangle', f: 190 * p, fe: 110 * p, pk: 0.5, d: 0.12 });
    metal(v, t, 620 * p, [1, 2.3, 4.1], 0.25, 0.14);
    nb(v, t, { k: 'p', ft: 'lowpass', f: 1200, q: 0.8, a: 0.002, pk: 0.4, d: 0.08 });
    v.wet(0.2);
  },
  // an Ember Tick latches on: a chitin click and a sizzle
  tickLatch(v, t, p) {
    SFX.hitChitin(v, t, p * 1.3);
    nb(v, t + 0.05, { k: 'w', ft: 'highpass', f: 4200, q: 0.7, a: 0.02, pk: 0.16, d: 0.5, am: [rand(30, 44), 0.6] });
    v.wet(0.2);
  },
  // a Smoke-eater swallows a flame: a wet, cold gulp
  smokeGulp(v, t, p) {
    tn(v, t, { f: 190 * p, fe: 80 * p, sw: 0.25, pk: 0.4, d: 0.3 });
    nb(v, t, { k: 'b', ft: 'lowpass', f: 700 * p, q: 1, a: 0.05, pk: 0.35, d: 0.35, am: [rand(18, 26), 0.7] });
    nb(v, t + 0.12, { k: 'p', ft: 'bandpass', f: 1400 * p, fe: 500 * p, q: 1.5, a: 0.1, pk: 0.15, d: 0.4 });
    v.wet(0.3);
  },
  // an Ashwing's cry from the dark above: a long raw shriek
  ashwingScreech(v, t, p) {
    vox(v, t, { f: 460 * p, d: 0.8, c: [[0, 0.8], [0.15, 1.45], [0.8, 0.85]], vow: 'a', to: 'e', mt: 0.5, growl: [32, 0.5], drive: 4, breath: 0.6, pk: 0.28, fg: 3, a: 0.03, hold: 0.55 });
    nb(v, t, { k: 'w', ft: 'highpass', f: 3000 * p, q: 0.8, a: 0.02, pk: 0.14, d: 0.6, am: [40, 0.5] });
    v.wet(0.6);
  },
  // a shard cracks: glass and iron at once, ringing
  crownCrack(v, t, p) {
    const s = v.N('w', t, t + 0.3), hp = v.F('highpass', 3000 * p, 0.8), e = v.G(0);
    spikes(e.gain, t, 0.25, 10, 0.7, 0.005, 2);
    s.connect(hp); hp.connect(e); e.connect(v.out);
    metal(v, t, 1250 * p, [1, 1.52, 2.73, 4.3], 1.6, 0.16);
    tn(v, t, { f: 90 * p, fe: 45, pk: 0.35, d: 0.3 });
    v.wet(0.55);
  },
  // the Lampless horn: a falling fourth, far off
  hornCall(v, t, p) {
    INS.brass(v, t, [62], 0.6, { vel: 0.2, att: 0.22, rel: 0.5, bright: 900 });
    INS.brass(v, t + 0.75, [57], 1.0, { vel: 0.2, att: 0.18, rel: 0.9, bright: 780 });
    v.wet(0.85);
  },
  // a lamp catches: a soft whump of flame and a warm glint
  lampLight(v, t, p) {
    nb(v, t, { k: 'p', ft: 'lowpass', f: 300 * p, fp: 1800 * p, fe: 500 * p, q: 0.9, a: 0.08, pk: 0.4, d: 0.5 });
    const s = v.N('w', t + 0.05, t + 0.7), hp = v.F('highpass', 2200, 0.7), e = v.G(0);
    spikes(e.gain, t + 0.05, 0.6, 14, 0.18, 0.006);
    s.connect(hp); hp.connect(e); e.connect(v.out);
    INS.bell(v, t + 0.1, 86, { vel: 0.035, dec: 2 });
    v.wet(0.45);
  },
  // a keeper's statue of ash comes apart: a crack, then rubble
  statueBreak(v, t, p) {
    SFX.stoneCrack(v, t, p * 0.8);
    const s = v.N('b', t + 0.1, t + 1.2), lp = v.F('lowpass', 900, 0.7), e = v.G(0);
    spikes(e.gain, t + 0.1, 1, 30, 0.45, 0.02, 1.5);
    s.connect(lp); lp.connect(e); e.connect(v.out);
    tn(v, t, { f: 60 * p, fe: 32, pk: 0.5, d: 0.6 });
    v.wet(0.45);
  },

  // ── Act V: the Frozen Coast and the Farthest Light ──
  // the tide bell on its post at the Landing: a low bell, D and A a little out of tune with each other, rung three times
  tideBell(v, t) {
    [[50, 0], [57.12, 0.95], [50, 1.9]].forEach(([m, dt], k) => INS.bell(v, t + dt, m, { vel: 0.13 - k * 0.025, dec: 5 }));
    v.wet(0.7);
  },
  // the sea changes its mind: one long wash along the shore, foam running in it
  tideTurn(v, t, p) {
    const d = 3.2, s = v.N('p', t, t + d), lp = v.F('lowpass', 300, 0.8), e = v.G(0);
    lp.frequency.setValueAtTime(260, t); lp.frequency.exponentialRampToValueAtTime(1500 * p, t + d * 0.45); lp.frequency.exponentialRampToValueAtTime(240, t + d);
    asr(e.gain, t, d * 0.45, 0.4, t + d * 0.5, d * 0.5);
    s.connect(lp); lp.connect(e); e.connect(v.out);
    const s2 = v.N('w', t + 0.6, t + d), hp = v.F('highpass', 3800, 0.7), e2 = v.G(0);
    spikes(e2.gain, t + 0.8, d - 1.2, 50, 0.06, 0.02);
    s2.connect(hp); hp.connect(e2); e2.connect(v.out);
    v.wet(0.5);
  },
  // a big swell draws back, rises and breaks (the Walking Tower wakes; a flood): the draw, the crash, the foam running out
  surfSwell(v, t, p) {
    const d = 3.2, s = v.N('b', t, t + d), lp = v.F('lowpass', 200, 0.9), e = v.G(0);
    lp.frequency.setValueAtTime(180, t); lp.frequency.exponentialRampToValueAtTime(1600 * p, t + 1.3); lp.frequency.exponentialRampToValueAtTime(300, t + d);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.8, t + 1.25); e.gain.setTargetAtTime(0, t + 1.4, 0.55);
    s.connect(lp); lp.connect(e); e.connect(v.out);
    nb(v, t + 1.2, { k: 'p', ft: 'bandpass', f: 1800 * p, fe: 600, q: 0.6, a: 0.02, pk: 0.6, d: 1.4 });
    const s2 = v.N('w', t + 1.25, t + d), hp = v.F('highpass', 3000, 0.7), e2 = v.G(0);
    spikes(e2.gain, t + 1.25, d - 1.3, 90, 0.12, 0.015, 1.4);
    s2.connect(hp); hp.connect(e2); e2.connect(v.out);
    tn(v, t + 1.22, { f: 60 * p, fe: 34, pk: 0.5, d: 0.7 });
    v.wet(0.5);
  },
  // the sea takes her: water rushing and dragging, gurgling, with spray at its front
  washOut(v, t, p) {
    const d = 1.8, s = v.N('p', t, t + d), bp = v.F('bandpass', 700 * p, 0.7), e = v.G(0);
    bp.frequency.setValueAtTime(400 * p, t); bp.frequency.exponentialRampToValueAtTime(1400 * p, t + 0.35); bp.frequency.exponentialRampToValueAtTime(350 * p, t + d);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.85, t + 0.08); e.gain.setTargetAtTime(0, t + 0.6, 0.4);
    s.connect(bp); bp.connect(e); e.connect(v.out);
    nb(v, t + 0.1, { k: 'b', f: 380 * p, q: 3, a: 0.1, pk: 0.4, d: d - 0.3, am: [rand(9, 14), 0.8] });
    SFX.splash(v, t, p * 0.9);
  },
  // something falls into the sea: a plop, the water thrown up and falling back in drops
  splash(v, t, p) {
    tn(v, t, { f: 520 * p, fe: 140 * p, sw: 0.09, a: 0.002, pk: 0.45, d: 0.12 });
    nb(v, t, { k: 'p', ft: 'lowpass', f: 2400 * p, fe: 500, q: 0.7, a: 0.008, pk: 0.7, d: 0.45 });
    nb(v, t + 0.02, { k: 'w', ft: 'highpass', f: 2600, q: 0.7, a: 0.01, pk: 0.25, d: 0.3 });
    for (let k = 0; k < 6; k++) { const x = t + 0.15 + rand(0, 0.45), f = rand(900, 2200) * p; tn(v, x, { f, fe: f * 1.6, sw: 0.03, a: 0.002, pk: rand(0.04, 0.09), d: 0.05 }); }
    v.wet(0.3);
  },
  // brash ice: a wet, grinding squelch
  slush(v, t, p) {
    nb(v, t, { k: 'p', f: 900 * p, q: 1.2, a: 0.02, pk: 0.5, d: 0.3, am: [rand(30, 45), 0.7] });
    const s = v.N('w', t, t + 0.35), hp = v.F('highpass', 3000, 0.7), e = v.G(0);
    spikes(e.gain, t, 0.3, 14, 0.25, 0.006, 1.5);
    s.connect(hp); hp.connect(e); e.connect(v.out);
    tn(v, t, { f: 260 * p, fe: 120 * p, sw: 0.1, pk: 0.25, d: 0.12 });
    v.wet(0.2);
  },
  // through the ice: the crash, the cold water closing over her, the muffled roar under it, bubbles going up
  plunge(v, t, p) {
    SFX.iceBreak(v, t, p * 1.1);
    tn(v, t + 0.05, { f: 300 * p, fe: 70 * p, sw: 0.18, a: 0.004, pk: 0.6, d: 0.3 });
    nb(v, t + 0.06, { k: 'b', ft: 'lowpass', f: 900, fe: 220, q: 0.8, a: 0.03, pk: 0.8, d: 1.2, am: [rand(6, 9), 0.5] });
    for (let k = 0; k < 8; k++) { const x = t + 0.3 + k * rand(0.06, 0.12), f = rand(350, 700) * p; tn(v, x, { f, fe: f * 2.2, sw: 0.05, a: 0.003, pk: 0.08, d: 0.07, lp: 1800 }); }
  },
  // the ice under strain, one sound to each stage: a creak (a low groan and a dull knock), a ping, a crack, and the
  // shot of a crazed cell about to go (the 0.6 s warning)
  iceCreak(v, t, p) {
    nb(v, t, { k: 'b', f: rand(420, 640) * p, q: 5, a: rand(0.06, 0.12), pk: 0.35, d: rand(0.35, 0.55), am: [rand(18, 30), 0.85] });
    tn(v, t + 0.02, { f: 900 * p, fe: 260 * p, sw: 0.22, a: 0.002, pk: 0.14, d: 0.3 });
    v.wet(0.35);
  },
  iceCrack1(v, t, p) {
    nb(v, t, { k: 'w', ft: 'highpass', f: 3600, q: 0.7, a: 0.001, pk: 0.4, d: 0.02 });
    INS.iceSong(v, t + 0.003, { f: 2600 * p, f1: 900 * p, d: 0.16, vel: 0.22, ping: 0 });
    v.wet(0.5);
  },
  iceCrack2(v, t, p) {
    const s = v.N('w', t, t + 0.18), hp = v.F('highpass', 2400 * p, 0.8), e = v.G(0);
    spikes(e.gain, t, 0.15, 7, 0.8, 0.004, 2);
    s.connect(hp); hp.connect(e); e.connect(v.out);
    INS.iceSong(v, t + 0.01, { f: 3000 * p, f1: 520 * p, d: 0.28, vel: 0.2, ping: 0.6 });
    tn(v, t, { f: 160 * p, fe: 90, pk: 0.25, d: 0.12 });
    v.wet(0.55);
  },
  iceCrack3(v, t, p) {
    nb(v, t, { k: 'w', ft: 'bandpass', f: 2200 * p, q: 0.6, a: 0.001, pk: 1, d: 0.05 });
    const s = v.N('w', t, t + 0.5), hp = v.F('highpass', 1800 * p, 0.8), e = v.G(0);
    spikes(e.gain, t + 0.02, 0.45, 14, 0.6, 0.006, 1.6);
    s.connect(hp); hp.connect(e); e.connect(v.out);
    tn(v, t, { f: 120 * p, fe: 55, pk: 0.5, d: 0.25 });
    INS.iceSong(v, t + 0.05, { f: 3300 * p, f1: 420 * p, d: 0.45, vel: 0.22, ping: 1 });
    nb(v, t + 0.08, { k: 'b', f: 380 * p, q: 4, a: 0.25, pk: 0.3, d: 0.4, am: [rand(22, 30), 0.8] });
    v.wet(0.5);
  },
  // the ice gives: a crash, plates and shards ringing down onto each other, the black water slapping up
  iceBreak(v, t, p) {
    nb(v, t, { k: 'w', ft: 'bandpass', f: 1600 * p, fe: 600, q: 0.5, a: 0.002, pk: 1, d: 0.35 });
    const s = v.N('w', t, t + 1.1), hp = v.F('highpass', 2800 * p, 0.7), e = v.G(0);
    spikes(e.gain, t, 1, 36, 0.5, 0.008, 1.8);
    s.connect(hp); hp.connect(e); e.connect(v.out);
    for (let k = 0; k < 6; k++) metal(v, t + rand(0.02, 0.6), rand(2200, 4200) * p, [1, 2.31, 3.9], rand(0.15, 0.35), 0.05);
    tn(v, t, { f: 90 * p, fe: 38, pk: 0.7, d: 0.45 });
    nb(v, t + 0.12, { k: 'p', ft: 'lowpass', f: 1400, fe: 300, q: 0.7, a: 0.02, pk: 0.5, d: 0.6 });
    v.wet(0.45);
  },
  // the ice heals (a Frost Nova, a beam over broken ice): a crystalline shimmer climbing, glass settling
  refreeze(v, t, p) {
    for (let k = 0; k < 5; k++) { const x = t + k * 0.07, f = (700 + k * 260) * p; tn(v, x, { f, fe: f * 2.4, sw: 0.5, a: 0.03, pk: 0.07, d: 0.55 }); }
    nb(v, t, { k: 'w', ft: 'highpass', f: 4000, q: 0.7, a: 0.35, pk: 0.18, d: 0.5 });
    const s = v.N('w', t + 0.2, t + 1.1), bp = v.F('bandpass', 6000, 2), e = v.G(0);
    spikes(e.gain, t + 0.2, 0.85, 24, 0.25, 0.01);
    s.connect(bp); bp.connect(e); e.connect(v.out);
    INS.bell(v, t + 0.45, 93, { vel: 0.025, dec: 1.4 });
    v.wet(0.6);
  },
  // the ice sings, and when it sings it is listening (under the Skotos's lines; the ambience of both zones)
  iceSing(v, t, p) {
    INS.iceSong(v, t, { f: 3000 * p, f1: 420 * p, d: rand(0.4, 0.6), vel: 0.18, ping: 1 });
    INS.iceSong(v, t + rand(0.5, 0.9), { f: 2400 * p, f1: 360 * p, d: rand(0.3, 0.5), vel: 0.1, ping: 0.5 });
    v.wet(0.95);
  },
  // a Sunken's harpoon: a heave, the shaft whistling out, the rope paying out behind it; and the reel, a ratchet clicking
  // faster and faster over wet rope; the boat-hook biting
  harpoonThrow(v, t, p) {
    nb(v, t, { k: 'w', f: 600 * p, fp: 2600 * p, fe: 900 * p, q: 1.6, a: 0.09, pk: 0.6, d: 0.22 });
    tn(v, t + 0.05, { w: 'triangle', f: 1300 * p, fe: 900 * p, sw: 0.4, a: 0.02, pk: 0.05, d: 0.4 });
    nb(v, t + 0.08, { k: 'p', f: 1500 * p, q: 2, a: 0.03, pk: 0.22, d: 0.5, am: [rand(40, 55), 0.7] });
    v.wet(0.2);
  },
  harpoonReel(v, t, p) {
    let x = t;
    for (let k = 0; k < 11; k++) { tn(v, x, { w: 'triangle', f: 1700 * p * rand(0.95, 1.05), a: 0.001, pk: 0.14 + k * 0.01, d: 0.03 }); x += 0.09 - k * 0.0045; }
    nb(v, t, { k: 'p', f: 900 * p, q: 1.5, a: 0.1, pk: 0.25, d: 0.7, am: [rand(26, 34), 0.6] });
    v.wet(0.2);
  },
  hook(v, t, p) {
    metal(v, t, 760 * p, [1, 2.4, 4.1], 0.35, 0.22);
    nb(v, t + 0.02, { k: 'w', f: 1800 * p, fe: 500 * p, q: 1.2, a: 0.04, pk: 0.4, d: 0.22 });
    tn(v, t, { w: 'triangle', f: 220 * p, fe: 120 * p, pk: 0.35, d: 0.12 });
    v.wet(0.25);
  },
  // an Icemaw: a bark out of its hole, wet and heavy; its lunge; up through the ice; and down again
  sealBark(v, t, p) {
    for (let k = 0; k < 2; k++) vox(v, t + k * 0.28, { f: 190 * p * (k ? 0.9 : 1), d: 0.22, c: [[0, 0.85], [0.06, 1.2], [0.22, 0.75]], vow: 'a', to: 'o', mt: 0.15, growl: [26, 0.5], drive: 3, breath: 0.4, pk: 0.32, fg: 3, fs: 0.85, a: 0.015, hold: 0.4 });
    v.wet(0.4);
  },
  sealLunge(v, t, p) {
    nb(v, t, { k: 'p', ft: 'lowpass', f: 600 * p, fp: 2400 * p, fe: 400, q: 0.8, a: 0.12, pk: 0.6, d: 0.4 });
    vox(v, t + 0.1, { f: 120 * p, d: 0.45, c: [[0, 0.9], [0.15, 1.15], [0.45, 0.8]], vow: 'o', growl: [20, 0.55], drive: 4, breath: 0.5, pk: 0.36, fg: 3, fs: 0.8, a: 0.03, hold: 0.5 });
    tn(v, t + 0.42, { w: 'triangle', f: 320 * p, fe: 160, pk: 0.4, d: 0.08 });
    nb(v, t + 0.42, { k: 'w', f: 2400, q: 2, a: 0.001, pk: 0.3, d: 0.04 });
    v.wet(0.3);
  },
  icemawSurface(v, t, p) { SFX.iceCrack2(v, t, p * 0.8); SFX.splash(v, t + 0.06, p * 0.7); SFX.sealBark(v, t + 0.3, p); },
  icemawDive(v, t, p) {
    SFX.splash(v, t, p * 0.6);
    tn(v, t + 0.1, { f: 240 * p, fe: 70 * p, sw: 0.25, pk: 0.4, d: 0.35 });
    for (let k = 0; k < 5; k++) { const x = t + 0.3 + k * rand(0.08, 0.15), f = rand(300, 600) * p; tn(v, x, { f, fe: f * 2, sw: 0.05, a: 0.003, pk: 0.06, d: 0.06, lp: 1600 }); }
  },
  // a Skua: the robber gull's laughing cry
  skuaCry(v, t, p) {
    const n = 2 + ((Math.random() * 3) | 0);
    for (let k = 0; k < n; k++) vox(v, t + k * 0.17, { f: (760 - k * 40) * p, d: k ? 0.13 : 0.32, c: [[0, 1.1], [0.04, 1.35], [k ? 0.13 : 0.32, 0.85]], vow: 'a', to: 'e', mt: 0.1, breath: 0.35, pk: 0.2, fg: 3, fs: 1.6, a: 0.008, hold: 0.35, n: 1 });
    v.wet(0.45);
  },
  // Hull-lice: a skitter of small legs on wood and ice; the plates folding into a ball; the ball rolling at her
  louseSkitter(v, t, p) {
    const d = 0.5, s = v.N('w', t, t + d), bp = v.F('bandpass', 3200 * p, 2.5), e = v.G(0);
    spikes(e.gain, t, d, 40, 0.5, 0.003);
    s.connect(bp); bp.connect(e); e.connect(v.out);
    v.wet(0.15);
  },
  louseCurl(v, t, p) {
    for (let k = 0; k < 5; k++) { const x = t + k * 0.04; tn(v, x, { w: 'triangle', f: (2400 - k * 260) * p, a: 0.001, pk: 0.16, d: 0.025 }); nb(v, x, { k: 'w', ft: 'highpass', f: 3000, a: 0.001, pk: 0.12, d: 0.015 }); }
    tn(v, t + 0.22, { w: 'triangle', f: 300 * p, fe: 180 * p, pk: 0.3, d: 0.08 });
    v.wet(0.15);
  },
  louseRoll(v, t, p) {
    const d = 0.9, s = v.N('b', t, t + d), lp = v.F('lowpass', 500 * p, 0.8), e = v.G(0);
    asr(e.gain, t, 0.08, 0.5, t + d - 0.3, 0.3);
    const am = v.G(0.5), lfo = v.O('square', rand(11, 14), t, t + d), lg = v.G(0.5);
    lfo.connect(lg); lg.connect(am.gain);
    s.connect(lp); lp.connect(am); am.connect(e); e.connect(v.out);
    const s2 = v.N('w', t, t + d), hp = v.F('highpass', 2600, 0.7), e2 = v.G(0);
    spikes(e2.gain, t, d, 18, 0.25, 0.004);
    s2.connect(hp); hp.connect(e2); e2.connect(v.out);
    v.wet(0.2);
  },
  // a whale-oil cask bursts: staves cracking, the oil gulping out, and the fire taking it all at once
  oilCask(v, t, p) {
    SFX.woodHit(v, t, p * 0.8);
    nb(v, t + 0.03, { k: 'b', ft: 'lowpass', f: 700 * p, q: 1, a: 0.04, pk: 0.4, d: 0.3, am: [rand(16, 22), 0.6] });
    nb(v, t + 0.15, { k: 'p', ft: 'lowpass', f: 250, fp: 2800 * p, fe: 600, q: 0.9, a: 0.25, pk: 0.8, d: 1.1, drive: 2 });
    const s = v.N('w', t + 0.3, t + 1.6), hp = v.F('highpass', 2200, 0.7), e = v.G(0);
    spikes(e.gain, t + 0.3, 1.3, 40, 0.28, 0.007, 1.3);
    s.connect(hp); hp.connect(e); e.connect(v.out);
    v.wet(0.4);
  },
  // a sea-light's beam passes over her: warmth, a hum of open fifths, a glint; its bell on each turn, far off and clear,
  // so the sweep can be heard coming round
  beamHum(v, t) {
    for (const [m, g] of [[50, 1], [57, 0.7], [62, 0.5]]) tn(v, t, { f: mf(m), a: 0.25, pk: 0.09 * g, d: 1.3, lp: 1200 });
    nb(v, t, { k: 'w', ft: 'highpass', f: 6000, q: 0.7, a: 0.3, pk: 0.05, d: 0.9 });
    INS.bell(v, t + 0.08, 86, { vel: 0.02, dec: 1.6 });
    v.wet(0.55);
  },
  beamBell(v, t, p, pp) {
    INS.bell(v, t, 74 + 12 * Math.log2(pp), { vel: 0.07, dec: 3.5 });
    v.wet(0.8);
  },
  // the light catches (a beam on one of the dark's creatures; a fire given to a light): a bright glint over a swell
  lightCatch(v, t, p) {
    nb(v, t, { k: 'p', ft: 'bandpass', f: 400, fe: 3600 * p, q: 0.9, a: 0.18, pk: 0.35, d: 0.3 });
    for (const [m, dt] of [[86, 0.16], [93, 0.2]]) INS.bell(v, t + dt, m, { vel: 0.05, dec: 1.8 });
    tn(v, t + 0.16, { f: 2200 * p, fe: 3400 * p, sw: 0.2, a: 0.005, pk: 0.08, d: 0.4 });
    const s = v.N('w', t + 0.16, t + 0.9), hp = v.F('highpass', 7000, 0.7), e = v.G(0);
    spikes(e.gain, t + 0.16, 0.7, 20, 0.15, 0.01);
    s.connect(hp); hp.connect(e); e.connect(v.out);
    v.wet(0.6);
  },
  // a lamp goes out: a soft puff, the glass ticking as it cools
  lampSnuff(v, t, p) {
    nb(v, t, { k: 'p', ft: 'lowpass', f: 1800 * p, fe: 200, q: 0.8, a: 0.01, pk: 0.4, d: 0.35 });
    for (let k = 0; k < 3; k++) tn(v, t + 0.3 + k * rand(0.15, 0.3), { f: rand(3000, 4200), a: 0.001, pk: 0.03, d: 0.03 });
    v.wet(0.4);
  },
  // a freeze wave runs over the sea: the water stiffening with a crackle that sweeps away, singing, then a deep settle
  freezeWave(v, t, p) {
    const d = 2.8, s = v.N('w', t, t + d), bp = v.F('bandpass', 5000 * p, 1.2), e = v.G(0);
    bp.frequency.setValueAtTime(5000 * p, t); bp.frequency.exponentialRampToValueAtTime(900 * p, t + d);
    spikes(e.gain, t, d, 120, 0.55, 0.006, 1.2);
    s.connect(bp); bp.connect(e); e.connect(v.out);
    nb(v, t, { k: 'p', ft: 'highpass', f: 2000, q: 0.7, a: 0.6, pk: 0.25, d: d - 0.6 });
    tn(v, t, { w: 'triangle', f: 1400 * p, fe: 300 * p, sw: d, a: 0.4, pk: 0.05, d: d - 0.3 });
    for (let k = 0; k < 4; k++) INS.iceSong(v, t + 0.3 + k * rand(0.45, 0.7), { vel: 0.08, ping: 0.4 });
    tn(v, t + d - 0.4, { f: 55 * p, fe: 32, a: 0.05, pk: 0.5, d: 1.2 });
    v.wet(0.75);
  },
  // the blizzard is coming: spindrift rising off the ice for three seconds; and it blows, eight seconds of howl
  gustRise(v, t, p) {
    const d = 3, s = v.N('w', t, t + d + 0.3), bp = v.F('bandpass', 1200 * p, 0.9), e = v.G(0);
    bp.frequency.setValueAtTime(900 * p, t); bp.frequency.exponentialRampToValueAtTime(4200 * p, t + d);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.5, t + d); e.gain.linearRampToValueAtTime(0, t + d + 0.25);
    s.connect(bp); bp.connect(e); e.connect(v.out);
    const s2 = v.N('w', t + 0.5, t + d), hp = v.F('highpass', 5000, 0.7), e2 = v.G(0);
    spikes(e2.gain, t + 0.5, d - 0.5, 50, 0.1, 0.02);
    s2.connect(hp); hp.connect(e2); e2.connect(v.out);
    v.wet(0.4);
  },
  blizzard(v, t, p) {
    const d = 8.4, s = v.N('p', t, t + d), bp = v.F('bandpass', 500 * p, 3), bp2 = v.F('bandpass', 1300 * p, 4), e = v.G(0);
    for (const [f, base] of [[bp, 420], [bp2, 1100]]) { f.frequency.setValueAtTime(base * p, t); for (let k = 1; k <= 6; k++) f.frequency.linearRampToValueAtTime(base * p * rand(0.75, 1.5), t + (d * k) / 6); }
    asr(e.gain, t, 1.2, 0.7, t + d - 1.6, 1.6);
    s.connect(bp); s.connect(bp2); bp.connect(e); bp2.connect(e); e.connect(v.out);
    const s2 = v.N('w', t, t + d), hp = v.F('highpass', 3200, 0.7), e2 = v.G(0);
    asr(e2.gain, t, 0.8, 0.22, t + d - 1.4, 1.4);
    s2.connect(hp); hp.connect(e2); e2.connect(v.out);
    v.wet(0.35);
  },
  // a Rime Bear's frost roar: the bear's roar with the cold in it, its breath freezing into a hiss of ice
  frostRoar(v, t, p) {
    SFX.bearRoar(v, t, p * 0.92);
    nb(v, t + 0.15, { k: 'w', ft: 'highpass', f: 3500, q: 0.7, a: 0.3, pk: 0.3, d: 1.2 });
    const s = v.N('w', t + 0.4, t + 1.6), bp = v.F('bandpass', 6000, 2), e = v.G(0);
    spikes(e.gain, t + 0.4, 1.1, 30, 0.2, 0.01);
    s.connect(bp); bp.connect(e); e.connect(v.out);
  },
  // an Ice Singer: a woman's voice keening over the ice with the ice answering under it; and her wail, a scream gone cold
  singerSong(v, t, p) {
    vox(v, t, { f: 520 * p, d: 1.8, c: [[0, 0.9], [0.4, 1.12], [0.9, 1.0], [1.4, 1.19], [1.8, 1.05]], vow: 'o', to: 'i', mt: 1.4, vib: [5.2, 40], breath: 0.5, pk: 0.18, fg: 3, a: 0.3, hold: 0.7, n: 2 });
    INS.iceSong(v, t + 0.5, { vel: 0.08, ping: 1 });
    INS.iceSong(v, t + 1.3, { vel: 0.06, ping: 0.5 });
    v.wet(0.85);
  },
  singerWail(v, t, p) {
    vox(v, t, { f: 700 * p, d: 1.1, c: [[0, 0.8], [0.12, 1.4], [0.7, 1.3], [1.1, 0.7]], vow: 'a', to: 'i', mt: 0.6, vib: [7, 60], growl: [34, 0.3], breath: 0.6, pk: 0.24, fg: 3, a: 0.04, hold: 0.55 });
    nb(v, t + 0.1, { k: 'w', ft: 'highpass', f: 4200, q: 0.7, a: 0.2, pk: 0.18, d: 0.9 });
    INS.iceSong(v, t + 0.3, { f: 3400, f1: 300, d: 0.6, vel: 0.12 });
    v.wet(0.7);
  },
  // the Walking Tower breaks the surface (the sea pouring off its shell, stone grinding), goes under, spits brine
  towerBreach(v, t, p) {
    roar(v, t, 38 * p, 1.6, 0.4, 4);
    nb(v, t, { k: 'b', ft: 'lowpass', f: 300, fp: 2200 * p, fe: 400, q: 0.8, a: 0.15, pk: 0.9, d: 1.6 });
    const s = v.N('w', t + 0.2, t + 2.2), hp = v.F('highpass', 2500, 0.7), e = v.G(0);
    spikes(e.gain, t + 0.2, 1.9, 120, 0.16, 0.012, 1.3);
    s.connect(hp); hp.connect(e); e.connect(v.out);
    tn(v, t, { f: 55 * p, fe: 30, pk: 0.7, d: 0.9 });
    v.wet(0.45);
  },
  towerDive(v, t, p) {
    nb(v, t, { k: 'b', ft: 'lowpass', f: 1600 * p, fe: 200, q: 0.8, a: 0.05, pk: 0.9, d: 1.4 });
    tn(v, t + 0.1, { f: 160 * p, fe: 40, sw: 0.6, pk: 0.6, d: 0.8 });
    for (let k = 0; k < 8; k++) { const x = t + 0.5 + k * rand(0.08, 0.16), f = rand(220, 480) * p; tn(v, x, { f, fe: f * 2, sw: 0.06, a: 0.003, pk: 0.08, d: 0.08, lp: 1400 }); }
    v.wet(0.4);
  },
  brineSpit(v, t, p) {
    nb(v, t, { k: 'p', ft: 'lowpass', f: 500 * p, fp: 2200 * p, fe: 700 * p, q: 1, a: 0.12, pk: 0.6, d: 0.3, am: [rand(18, 24), 0.5] });
    tn(v, t, { f: 180 * p, fe: 90 * p, sw: 0.2, pk: 0.35, d: 0.25 });
    v.wet(0.3);
  },
  // the Skotos rises: the ice breaking outward, the sea drawn down, a sound under sound, the ice singing in alarm
  skotosRise(v, t, p) {
    roar(v, t + 0.2, 34 * p, 3.6, 0.55, 6);
    tn(v, t, { f: 40 * p, fe: 24, sw: 4, a: 1, pk: 0.6, d: 3.4 });
    SFX.iceBreak(v, t + 0.1, p * 0.7);
    nb(v, t, { k: 'p', ft: 'lowpass', f: 120, fp: 900 * p, fe: 160, q: 0.8, a: 2, pk: 0.6, d: 2 });
    INS.choir(v, t + 0.6, [40, 41, 46], 2.4, { vel: 0.28, att: 1.2, rel: 1.6, vowel: 'u' });
    for (let k = 0; k < 3; k++) INS.iceSong(v, t + 1 + k * 0.7, { f: rand(3000, 3600), f1: rand(260, 340), d: 0.7, vel: 0.12, ping: 1 });
    v.wet(0.7);
  },
  // its breath drawn in over a lamp (the Black Breath: start it with the telegraph, 1.2 s), and let out black and freezing
  skotosInhale(v, t, p) {
    const d = 1.2, s = v.N('p', t, t + d + 0.1), bp = v.F('bandpass', 160 * p, 1.2), e = v.G(0);
    bp.frequency.setValueAtTime(140 * p, t); bp.frequency.exponentialRampToValueAtTime(1300 * p, t + d);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.6, t + d * 0.95); e.gain.linearRampToValueAtTime(0, t + d + 0.05);
    s.connect(bp); bp.connect(e); e.connect(v.out);
    tn(v, t, { w: 'triangle', f: 36 * p, fe: 58 * p, sw: d, a: 0.9, pk: 0.3, d: 0.4 });
    v.wet(0.5);
  },
  skotosBreath(v, t, p) {
    roar(v, t, 40 * p, 1.4, 0.45, 5);
    nb(v, t, { k: 'p', ft: 'lowpass', f: 3000 * p, fe: 260, q: 0.8, a: 0.03, pk: 0.6, d: 1.3 });
    const s = v.N('w', t + 0.1, t + 1.5), hp = v.F('highpass', 4000, 0.7), e = v.G(0);
    spikes(e.gain, t + 0.1, 1.3, 50, 0.25, 0.008, 1.3);
    s.connect(hp); hp.connect(e); e.connect(v.out);
    INS.iceSong(v, t + 0.2, { f: 3400, f1: 280, d: 0.7, vel: 0.1 });
    v.wet(0.6);
  },
  // its blows: a sweep of its arm over the ice, a slam through it, a roar that is no animal's, the light drunk out of a fire
  skotosSweep(v, t, p) {
    nb(v, t, { k: 'p', f: 160 * p, fp: 900 * p, fe: 200 * p, q: 0.9, a: 0.35, pk: 1, d: 0.5 });
    nb(v, t + 0.2, { k: 'b', ft: 'lowpass', f: 900, fe: 200, q: 0.8, a: 0.05, pk: 0.5, d: 0.8 });
    tn(v, t + 0.3, { f: 70 * p, fe: 34, pk: 0.5, d: 0.5 });
    v.wet(0.45);
  },
  skotosSlam(v, t, p) {
    SFX.iceBreak(v, t, p * 0.75);
    tn(v, t, { f: 64 * p, fe: 26, sw: 0.5, a: 0.004, pk: 1, d: 1.1 });
    nb(v, t, { k: 'b', ft: 'lowpass', f: 600, fe: 120, q: 0.8, a: 0.005, pk: 0.9, d: 1 });
    v.wet(0.5);
  },
  skotosRoar(v, t, p) {
    roar(v, t, 30 * p, 2.2, 0.55, 7);
    INS.choir(v, t + 0.1, [40, 41, 47, 52], 1.8, { vel: 0.22, att: 0.3, rel: 1.2, vowel: 'u' });
    INS.iceSong(v, t + 0.5, { f: 3600, f1: 260, d: 0.8, vel: 0.14, ping: 1 });
    v.wet(0.65);
  },
  skotosDrink(v, t, p) {
    nb(v, t, { k: 'p', ft: 'bandpass', f: 3200 * p, fe: 160 * p, q: 1.1, a: 0.6, pk: 0.5, d: 0.9 });
    tn(v, t + 0.2, { f: 700 * p, fe: 90 * p, sw: 1.1, a: 0.1, pk: 0.14, d: 1.2 });
    INS.bell(v, t + 0.05, 86, { vel: 0.03, dec: 1.2 });
    v.wet(0.55);
  },
  // its Hands: one coming up through the ice, wet and heavy; a lash with the ice shrieking in it; a fire smothered
  handRise(v, t, p) {
    SFX.iceCrack2(v, t, p * 0.7);
    nb(v, t + 0.05, { k: 'b', f: 300 * p, q: 2, a: 0.2, pk: 0.45, d: 0.8, am: [rand(7, 10), 0.6] });
    nb(v, t + 0.1, { k: 'p', ft: 'lowpass', f: 400, fp: 1600 * p, fe: 300, q: 0.8, a: 0.3, pk: 0.4, d: 0.6 });
    vox(v, t + 0.2, { f: 70 * p, d: 0.9, c: [[0, 0.9], [0.9, 0.75]], vow: 'u', growl: [14, 0.5], drive: 3, breath: 0.6, pk: 0.22, fg: 3, fs: 0.7, a: 0.2, hold: 0.5 });
  },
  handLash(v, t, p) {
    nb(v, t, { k: 'p', f: 300 * p, fp: 1800 * p, fe: 400 * p, q: 1.1, a: 0.14, pk: 0.8, d: 0.22 });
    INS.iceSong(v, t + 0.1, { f: 3600 * p, f1: 500 * p, d: 0.3, vel: 0.2, ping: 0 });
    tn(v, t + 0.18, { f: 90 * p, fe: 45, pk: 0.5, d: 0.25 });
    v.wet(0.4);
  },
  smother(v, t, p) {
    nb(v, t, { k: 'b', ft: 'lowpass', f: 400 * p, q: 1, a: 0.06, pk: 0.7, d: 0.6 });
    nb(v, t + 0.05, { k: 'w', ft: 'highpass', f: 2500, fe: 800, q: 0.7, a: 0.05, pk: 0.3, d: 0.7 });
    tn(v, t, { f: 70 * p, fe: 38, pk: 0.4, d: 0.5 });
    v.wet(0.45);
  },
  // a sea-light's cracked bell: a bell with one partial out of true, beating against its neighbour (pitch moves it)
  towerBell(v, t, p, pp) {
    const f = mf(62) * pp;
    for (const [r, a, k] of [[0.5, 0.45, 1], [1, 1, 0.8], [1.19, 0.5, 0.6], [1.5, 0.3, 0.5], [2.03, 0.4, 0.45], [2.07, 0.35, 0.45], [2.74, 0.2, 0.3], [3.8, 0.12, 0.2]]) tn(v, t, { f: f * r, det: rand(-3, 3), a: 0.002, pk: 0.13 * a, d: 4.5 * k });
    nb(v, t, { k: 'w', ft: 'bandpass', f: f * 3.2, q: 2, a: 0.001, pk: 0.12, d: 0.06 });
    v.wet(0.75);
  },
  // ---------- Act VI ----------
  // the vault groaning before the black water moves: the ice-song an octave and a half down, long, with a rumble under it
  iceGroan(v, t, p) {
    tn(v, t, { w: 'triangle', f: 600 * p, fe: 120 * p, sw: 1.6, a: 0.25, pk: 0.16, d: 1.8, lp: 900 });
    tn(v, t + 0.1, { f: 410 * p, fe: 95 * p, sw: 1.5, a: 0.3, pk: 0.08, d: 1.6 });
    nb(v, t, { k: 'b', ft: 'lowpass', f: 160, q: 0.7, a: 0.4, pk: 0.35, d: 1.8, am: [rand(5, 8), 0.5] });
    v.wet(0.8);
  },
  // an icicle let go far above: a thin whistle falling; and its shatter on the silt
  icicleFall(v, t, p) {
    tn(v, t, { f: 3200 * p, fe: 900 * p, sw: 0.5, a: 0.05, pk: 0.11, d: 0.5 });
    nb(v, t, { k: 'w', f: 2400 * p, fe: 700 * p, q: 3, a: 0.2, pk: 0.18, d: 0.35 });
    v.wet(0.6);
  },
  icicleShatter(v, t, p) {
    metal(v, t, 2600 * p, [1, 1.47, 2.31, 3.17, 4.6], 0.5, 0.16);
    for (let k = 0; k < 6; k++) metal(v, t + 0.03 + k * rand(0.02, 0.05), rand(3000, 5200) * p, [1, 1.6], 0.12, 0.06);
    nb(v, t, { k: 'w', ft: 'highpass', f: 3000, q: 0.7, a: 0.001, pk: 0.35, d: 0.18 });
    tn(v, t, { w: 'triangle', f: 160, fe: 60, pk: 0.3, d: 0.15 });
    v.wet(0.5);
  },
  // a Lampbearer drinking her light: a slow inward suck, the ring's hum bending down
  lampDrink(v, t, p) {
    const s = v.N('p', t, t + 1.4), bp = v.F('bandpass', 1800 * p, 2), e = v.G(0);
    bp.frequency.setValueAtTime(2400 * p, t); bp.frequency.exponentialRampToValueAtTime(300 * p, t + 1.2);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.3, t + 0.5); e.gain.linearRampToValueAtTime(0, t + 1.3);
    s.connect(bp); bp.connect(e); e.connect(v.out);
    tn(v, t, { f: 660 * p, fe: 220 * p, sw: 1.2, a: 0.3, pk: 0.06, d: 1.1 });
    v.wet(0.5);
  },
  // a black lamp's Black Flare: a dark swell, a violet ring of a chord, no attack to speak of
  lampFlare(v, t, p) {
    for (const [m, a] of [[38, 1], [45, 0.7], [49, 0.5]]) tn(v, t, { w: 'sawtooth', f: mf(m) * p, a: 0.5, pk: 0.05 * a, d: 1.1, lp: 520 });
    nb(v, t, { k: 'b', ft: 'lowpass', f: 220, q: 0.8, a: 0.6, pk: 0.4, d: 0.9 });
    v.wet(0.7);
  },
  // a black lamp out: the dark sucked back into it, then the light it drank coming back in a bright rush
  blackLampOut(v, t, p) {
    nb(v, t, { k: 'p', f: 300 * p, fp: 2400 * p, q: 1.5, a: 0.35, pk: 0.35, d: 0.2 });
    tn(v, t + 0.38, { f: 1046 * p, a: 0.01, pk: 0.12, d: 1.6 });
    tn(v, t + 0.38, { f: 1568 * p, a: 0.02, pk: 0.07, d: 1.8 });
    tn(v, t + 0.4, { f: 2093 * p, a: 0.02, pk: 0.04, d: 2 });
    nb(v, t + 0.36, { k: 'w', ft: 'highpass', f: 2600, q: 0.7, a: 0.05, pk: 0.2, d: 0.8 });
    v.wet(0.75);
  },
  // the Cradle low (a guttering flicker); out (a hiss and a thud); rekindled (a catch and a warm swell)
  fireDim(v, t, p) {
    for (let k = 0; k < 4; k++) nb(v, t + k * rand(0.08, 0.14), { k: 'p', f: rand(500, 900) * p, q: 1.2, a: 0.01, pk: 0.2 * (1 - k * 0.2), d: 0.08 });
    tn(v, t, { f: 330 * p, fe: 300 * p, a: 0.05, pk: 0.07, d: 0.5 });
    v.wet(0.3);
  },
  fireOut(v, t, p) {
    nb(v, t, { k: 'w', f: 3000 * p, fe: 600 * p, q: 1, a: 0.01, pk: 0.4, d: 0.6 });
    tn(v, t, { w: 'triangle', f: 140, fe: 50, pk: 0.25, d: 0.25 });
    v.wet(0.4);
  },
  fireRekindle(v, t, p) {
    nb(v, t, { k: 'w', f: 800 * p, fp: 3000 * p, q: 1.2, a: 0.05, pk: 0.3, d: 0.3 });
    for (const [m, dt] of [[55, 0], [62, 0.08], [67, 0.16]]) tn(v, t + dt, { f: mf(m) * p, a: 0.08, pk: 0.07, d: 1.2 });
    v.wet(0.5);
  },
  // true light: a fire's crackle with a slight vibrato in its hum; false light: one pure tone, dead still
  trueLamp(v, t, p) {
    for (let k = 0; k < 7; k++) nb(v, t + rand(0, 0.6), { k: 'w', f: rand(1500, 4000), q: 2, a: 0.001, pk: rand(0.06, 0.16), d: 0.03 });
    const o = tn(v, t, { f: 196 * p, a: 0.15, pk: 0.06, d: 1 });
    const l = v.O('sine', 6, t, t + 1.3), g = v.G(4); l.connect(g); g.connect(o.frequency);
    v.wet(0.4);
  },
  falseTone(v, t, p) {
    tn(v, t, { f: 1318 * p, a: 0.4, pk: 0.05, d: 1.6 });
    tn(v, t, { f: 2637 * p, a: 0.4, pk: 0.012, d: 1.6 });
    v.wet(0.8);
  },
  // a Falselight's lure snapping shut: a wet crack and the tail's whip
  lureSnap(v, t, p) {
    nb(v, t, { k: 'w', f: 1400 * p, fe: 400 * p, q: 1.4, a: 0.002, pk: 0.5, d: 0.12, drive: 2 });
    tn(v, t, { w: 'triangle', f: 260 * p, fe: 90 * p, pk: 0.35, d: 0.14 });
    nb(v, t + 0.05, { k: 'w', f: 3000 * p, fe: 900 * p, q: 3, a: 0.02, pk: 0.18, d: 0.2 });
    v.wet(0.3);
  },
  // the Ketos: a long falling whale-call; and its head slamming the mud
  ketosCall(v, t, p) {
    vox(v, t, { f: 260 * p, d: 2.6, c: [[0, 1.4], [0.5, 1.6], [1.6, 0.7], [2.6, 0.45]], vow: 'u', to: 'o', mt: 1.4, growl: [8, 0.35], breath: 0.3, pk: 0.3, fg: 2, fs: 0.7, a: 0.4, hold: 0.7 });
    tn(v, t, { f: 90 * p, fe: 45 * p, sw: 2.6, a: 0.5, pk: 0.14, d: 2.6 });
    v.wet(0.85);
  },
  ketosSlam(v, t, p) {
    tn(v, t, { w: 'triangle', f: 90 * p, fe: 32 * p, sw: 0.5, a: 0.002, pk: 0.8, d: 0.6, drive: 1.6 });
    nb(v, t, { k: 'b', ft: 'lowpass', f: 400, q: 0.8, a: 0.003, pk: 0.8, d: 0.7 });
    nb(v, t + 0.04, { k: 'w', f: 900 * p, fe: 300 * p, q: 0.8, a: 0.02, pk: 0.4, d: 0.5 });
    v.wet(0.4);
  },
  // a ship's bell rung by hand: brighter and smaller than the Tower's
  shipBell(v, t, p) {
    const f = mf(76) * p;
    for (const [r, a, k] of [[1, 1, 1], [2.02, 0.5, 0.7], [2.76, 0.3, 0.5], [3.98, 0.2, 0.4], [5.4, 0.1, 0.3]]) tn(v, t, { f: f * r, det: rand(-4, 4), a: 0.001, pk: 0.12 * a, d: 2.6 * k });
    nb(v, t, { k: 'w', ft: 'bandpass', f: f * 4, q: 3, a: 0.001, pk: 0.1, d: 0.04 });
    v.wet(0.6);
  },
  // the Shade taking its next form: a long breath drawn backwards and a low body thud
  shadeShift(v, t, p) {
    const s = v.N('p', t, t + 1.3), bp = v.F('bandpass', 400 * p, 1), e = v.G(0);
    bp.frequency.setValueAtTime(300 * p, t); bp.frequency.exponentialRampToValueAtTime(1600 * p, t + 1.0);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.35, t + 1.0); e.gain.linearRampToValueAtTime(0, t + 1.15);
    s.connect(bp); bp.connect(e); e.connect(v.out);
    tn(v, t + 1.0, { w: 'triangle', f: 70, fe: 35, pk: 0.5, d: 0.5 });
    v.wet(0.6);
  },
  // the names' bell from above: the Tower's bell pitched up and far
  nameBell(v, t, p) { SFX.towerBell(v, t, p, 1.5); v.wet(0.9); },
  // ---------- Act VII ----------
  // a weir's wooden wheel turned: the pawl clicking faster, the axle creaking, and the water beginning to run under it
  weirWheel(v, t, p) {
    let x = t;
    for (let k = 0; k < 8; k++) { tn(v, x, { w: 'triangle', f: 430 * p * rand(0.94, 1.06), fe: 300 * p, sw: 0.03, a: 0.001, pk: 0.3, d: 0.05 }); nb(v, x, { k: 'w', f: 2300, q: 1.5, a: 0.001, pk: 0.22, d: 0.02 }); x += 0.34 - k * 0.025; }
    nb(v, t + 0.05, { k: 'p', f: 520 * p, fe: 780 * p, q: 9, a: 0.4, pk: 0.9, d: 1.5, am: [rand(22, 30), 0.8] });
    tn(v, t, { w: 'sawtooth', f: 84 * p, fe: 70 * p, a: 0.25, pk: 0.14, d: 1.7, lp: 420 });
    nb(v, t + 0.9, { k: 'p', ft: 'lowpass', f: 500, fe: 1700, q: 0.7, a: 1.1, pk: 0.4, d: 1.2 });
    v.wet(0.3);
  },
  // the river drops a step: the run of it falling in pitch and weight, gurgling as the stones come up through it
  raceStep(v, t, p) {
    const d = 2.6, s = v.N('p', t, t + d), lp = v.F('lowpass', 2000, 0.8), e = v.G(0);
    lp.frequency.setValueAtTime(2200 * p, t); lp.frequency.exponentialRampToValueAtTime(420 * p, t + d);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.5, t + 0.35); e.gain.setTargetAtTime(0, t + 0.9, 0.55);
    s.connect(lp); lp.connect(e); e.connect(v.out);
    for (let k = 0; k < 9; k++) { const x = t + 0.5 + k * rand(0.12, 0.22), f = rand(380, 760) * p * (1 - k * 0.04); tn(v, x, { f, fe: f * 1.9, sw: 0.05, a: 0.004, pk: rand(0.07, 0.12), d: 0.07, lp: 2000 }); }
    tn(v, t + 0.2, { f: 150 * p, fe: 62 * p, sw: 1.8, a: 0.3, pk: 0.22, d: 2 });
    v.wet(0.4);
  },
  // the warning before the brook rises (never a bell, never the vault's groan): the roar of water coming down a gully,
  // far and then near, stones knocking in it
  brookRoar(v, t, p) {
    const d = 3.6, s = v.N('b', t, t + d), lp = v.F('lowpass', 160, 0.8), e = v.G(0);
    lp.frequency.setValueAtTime(140, t); lp.frequency.exponentialRampToValueAtTime(950 * p, t + d * 0.7); lp.frequency.exponentialRampToValueAtTime(260, t + d);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.9, t + d * 0.68); e.gain.setTargetAtTime(0, t + d * 0.72, 0.3);
    s.connect(lp); lp.connect(e); e.connect(v.out);
    nb(v, t + 0.4, { k: 'p', f: 420 * p, fe: 1300 * p, q: 0.7, a: d * 0.6, pk: 0.45, d: 1, am: [rand(7, 10), 0.45] });
    tn(v, t + 0.3, { f: 48, fe: 62, sw: 2.2, a: 1.8, pk: 0.3, d: 1.3 });
    for (let k = 0; k < 6; k++) { const x = t + d * rand(0.35, 0.8); tn(v, x, { w: 'triangle', f: rand(150, 260) * p, fe: 90, sw: 0.05, a: 0.001, pk: rand(0.08, 0.16), d: 0.08 }); }
    v.wet(0.55);
  },
  // a cornice lets go above her: a dry snap, a second one answering along the lip, the whump of the slab
  corniceCrack(v, t, p) {
    nb(v, t, { k: 'w', ft: 'highpass', f: 1800 * p, q: 0.7, a: 0.001, pk: 0.9, d: 0.06 });
    tn(v, t, { w: 'triangle', f: 900 * p, fe: 220 * p, sw: 0.04, a: 0.001, pk: 0.5, d: 0.08 });
    nb(v, t + 0.13, { k: 'w', ft: 'highpass', f: 1400 * p, q: 0.7, a: 0.001, pk: 0.5, d: 0.07 });
    tn(v, t + 0.16, { f: 130 * p, fe: 46, sw: 0.25, a: 0.01, pk: 0.75, d: 0.6 });
    const s = v.N('p', t + 0.2, t + 1.1), bp = v.F('bandpass', 900, 0.8), e = v.G(0);
    spikes(e.gain, t + 0.2, 0.8, 22, 0.3, 0.02, 1.6);
    s.connect(bp); bp.connect(e); e.connect(v.out);
    v.wet(0.6);
  },
  // the slide running: a rush of snow coming down the lane, hissing at its front, the ground under it
  slideRoar(v, t, p) {
    const d = 3, s = v.N('p', t, t + d), lp = v.F('lowpass', 300, 0.7), e = v.G(0);
    lp.frequency.setValueAtTime(320, t); lp.frequency.exponentialRampToValueAtTime(1700 * p, t + d * 0.4); lp.frequency.exponentialRampToValueAtTime(260, t + d);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.75, t + d * 0.38); e.gain.setTargetAtTime(0, t + d * 0.5, 0.5);
    s.connect(lp); lp.connect(e); e.connect(v.out);
    nb(v, t, { k: 'b', ft: 'lowpass', f: 130, q: 0.7, a: d * 0.4, pk: 0.9, d: d * 0.6, am: [rand(8, 12), 0.5] });
    nb(v, t + 0.2, { k: 'w', ft: 'highpass', f: 3200, q: 0.7, a: d * 0.35, pk: 0.1, d: d * 0.5 });
    tn(v, t, { f: 58, fe: 40, sw: d, a: d * 0.4, pk: 0.35, d: d * 0.6 });
    v.wet(0.45);
  },
  // the slide's foot coming to rest (and anything heavy into deep snow): a soft, heavy thump and the powder settling
  snowThump(v, t, p) {
    tn(v, t, { f: 115 * p, fe: 44, sw: 0.14, a: 0.004, pk: 0.9, d: 0.4 });
    nb(v, t, { k: 'p', ft: 'lowpass', f: 800 * p, fe: 260, q: 0.7, a: 0.004, pk: 0.6, d: 0.28 });
    nb(v, t + 0.03, { k: 'w', ft: 'lowpass', f: 2600, fe: 900, q: 0.7, a: 0.05, pk: 0.14, d: 0.45 });
    v.wet(0.25);
  },
  // a block of blue ice split by a blow or the sun: a hard glassy crack running through it, the halves knocking apart
  iceBlockSplit(v, t, p) {
    metal(v, t, 1900 * p, [1, 1.47, 2.31, 3.4, 4.7], 0.35, 0.2);
    nb(v, t, { k: 'w', ft: 'highpass', f: 2600, q: 0.7, a: 0.001, pk: 0.6, d: 0.05 });
    tn(v, t, { w: 'triangle', f: 240 * p, fe: 90, sw: 0.08, a: 0.001, pk: 0.5, d: 0.2 });
    for (let k = 0; k < 4; k++) metal(v, t + 0.07 + k * rand(0.04, 0.08), rand(2400, 4200) * p, [1, 1.6], 0.14, 0.07);
    tn(v, t + 0.22, { w: 'triangle', f: 150 * p, fe: 70, sw: 0.1, a: 0.002, pk: 0.3, d: 0.25 });
    v.wet(0.4);
  },
  // what slept in the ice wakes as it melts: the ice ticking faster and faster, a rising sung note, water running off,
  // and the weight of it stepping free
  iceWake(v, t, p) {
    const d = 1.5, s = v.N('w', t, t + d + 0.1), hp = v.F('highpass', 3200, 0.7), e = v.G(0);
    spikes(e.gain, t, d, 40, 0.3, 0.008, 0.6);
    s.connect(hp); hp.connect(e); e.connect(v.out);
    tn(v, t + 0.2, { f: 420 * p, fe: 1500 * p, sw: 1.2, a: 0.5, pk: 0.1, d: 1 });
    tn(v, t + 0.25, { f: 630 * p, fe: 2100 * p, sw: 1.1, a: 0.5, pk: 0.04, d: 0.9 });
    for (let k = 0; k < 6; k++) { const x = t + 0.5 + k * rand(0.1, 0.18), f = rand(900, 2000) * p; tn(v, x, { f, fe: f * 1.6, sw: 0.03, a: 0.002, pk: 0.07, d: 0.05 }); }
    tn(v, t + d, { w: 'triangle', f: 150 * p, fe: 55, sw: 0.15, a: 0.003, pk: 0.6, d: 0.4 });
    nb(v, t + d, { k: 'p', ft: 'lowpass', f: 900, q: 0.7, a: 0.003, pk: 0.4, d: 0.2 });
    v.wet(0.5);
  },
  // a chough over the meadow: its bright, falling "chee-ow", often twice
  choughCall(v, t, p) {
    const one = (x, k) => {
      tn(v, x, { w: 'sawtooth', f: 2500 * p, fe: 1500 * p, sw: 0.17, a: 0.012, pk: 0.13 * k, d: 0.2, lp: 4800 });
      tn(v, x, { f: 3300 * p, fe: 1900 * p, sw: 0.15, a: 0.01, pk: 0.1 * k, d: 0.16 });
      nb(v, x, { k: 'w', f: 2800 * p, fe: 1700 * p, q: 5, a: 0.01, pk: 0.2 * k, d: 0.15, am: [rand(55, 75), 0.7] });
    };
    one(t, 1);
    if (chance(0.6)) one(t + rand(0.26, 0.34), 0.7);
    v.wet(0.55);
  },
  // the cub crying for its mother: a small, high bawl that breaks upward and falls away (nothing of a growl in it)
  cubCry(v, t, p) {
    vox(v, t, { f: 340 * p, d: 0.6, c: [[0, 0.85], [0.16, 1.18], [0.38, 1.05], [0.6, 0.78]], vow: 'a', to: 'e', mt: 0.4, vib: [7.5, 35], breath: 0.06, drive: 1.5, pk: 0.3, a: 0.04, hold: 0.55 });
    if (chance(0.5)) vox(v, t + 0.7, { f: 360 * p, d: 0.35, c: [[0, 0.9], [0.1, 1.12], [0.35, 0.8]], vow: 'a', to: 'e', mt: 0.25, vib: [8, 30], breath: 0.06, drive: 1.5, pk: 0.2, a: 0.03, hold: 0.5 });
    v.wet(0.45);
  },
  // Kelados's slam: the ground itself moving, loose stone jumping on it
  tremor(v, t, p) {
    tn(v, t, { f: 52 * p, fe: 30, sw: 0.6, a: 0.01, pk: 0.9, d: 1.2 });
    nb(v, t, { k: 'b', ft: 'lowpass', f: 190, q: 0.8, a: 0.03, pk: 1, d: 1.3, am: [rand(10, 13), 0.6] });
    tn(v, t, { w: 'triangle', f: 170 * p, fe: 80, sw: 0.07, a: 0.001, pk: 0.5, d: 0.18 });
    const s = v.N('p', t, t + 1.1), bp = v.F('bandpass', 1000, 1.5), e = v.G(0);
    spikes(e.gain, t + 0.05, 0.9, 16, 0.2, 0.012, 1.8);
    s.connect(bp); bp.connect(e); e.connect(v.out);
    v.wet(0.35);
  },
  // a sluice's lever pulled: the gate's thunk, the board scraping up in its groove, and the water let down the channel
  sluiceGate(v, t, p) {
    tn(v, t, { w: 'triangle', f: 150 * p, fe: 62, sw: 0.1, a: 0.002, pk: 0.7, d: 0.3 });
    nb(v, t, { k: 'p', ft: 'lowpass', f: 1100, q: 0.7, a: 0.002, pk: 0.5, d: 0.12 });
    nb(v, t + 0.1, { k: 'p', f: 330 * p, fe: 470 * p, q: 6, a: 0.1, pk: 0.8, d: 0.5, am: [rand(28, 36), 0.8] });
    const d = 2.4, s = v.N('p', t + 0.5, t + 0.5 + d), bp = v.F('bandpass', 600, 0.6), e = v.G(0);
    bp.frequency.setValueAtTime(500 * p, t + 0.5); bp.frequency.exponentialRampToValueAtTime(1500 * p, t + 1.1); bp.frequency.exponentialRampToValueAtTime(450 * p, t + 0.5 + d);
    e.gain.setValueAtTime(0, t + 0.5); e.gain.linearRampToValueAtTime(0.75, t + 0.95); e.gain.setTargetAtTime(0, t + 1.5, 0.45);
    s.connect(bp); bp.connect(e); e.connect(v.out);
    const s2 = v.N('w', t + 0.7, t + 0.5 + d), hp = v.F('highpass', 3200, 0.7), e2 = v.G(0);
    spikes(e2.gain, t + 0.7, d - 0.6, 60, 0.1, 0.015, 1.4);
    s2.connect(hp); hp.connect(e2); e2.connect(v.out);
    tn(v, t + 0.6, { f: 70 * p, fe: 44, sw: 1, a: 0.3, pk: 0.3, d: 1.4 });
    v.wet(0.4);
  },
  // a winch freed of its ice and wound: the chain's links coming over the drum one by one, the pawl, the timber taking it
  winchChain(v, t, p) {
    let x = t;
    for (let k = 0; k < 9; k++) {
      metal(v, x, 1250 * p * rand(0.88, 1.12), [1, 2.4, 3.9, 5.3], 0.16, 0.11);
      tn(v, x, { w: 'triangle', f: 210 * p, fe: 120, sw: 0.03, a: 0.001, pk: 0.16, d: 0.06 });
      if (k % 3 === 2) nb(v, x + 0.05, { k: 'w', f: 1900, q: 2, a: 0.001, pk: 0.25, d: 0.03 });
      x += rand(0.15, 0.2);
    }
    nb(v, t, { k: 'p', f: 260 * p, fe: 330 * p, q: 7, a: 0.5, pk: 0.5, d: 1.1, am: [rand(18, 24), 0.8] });
    v.wet(0.35);
  },
  // the lake let down: a great slow outrush leaving by the sluices, its note sinking as the water does, the last of it
  // gurgling among the stones
  lakeOut(v, t, p) {
    const d = 5, s = v.N('b', t, t + d), lp = v.F('lowpass', 200, 0.8), e = v.G(0);
    lp.frequency.setValueAtTime(180, t); lp.frequency.exponentialRampToValueAtTime(1300 * p, t + 1.4); lp.frequency.exponentialRampToValueAtTime(220, t + d);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.9, t + 1.2); e.gain.setTargetAtTime(0, t + 2.2, 0.9);
    s.connect(lp); lp.connect(e); e.connect(v.out);
    nb(v, t + 0.3, { k: 'p', f: 1300 * p, fe: 380 * p, q: 0.6, a: 1, pk: 0.45, d: 3.4 });
    tn(v, t + 0.2, { f: 92 * p, fe: 42 * p, sw: 4.2, a: 1, pk: 0.3, d: 3.6 });
    for (let k = 0; k < 12; k++) { const x = t + 2 + k * rand(0.14, 0.26), f = rand(300, 620) * p; tn(v, x, { f, fe: f * 2, sw: 0.06, a: 0.004, pk: rand(0.05, 0.1), d: 0.08, lp: 1800 }); }
    v.wet(0.55);
  },
  // a hearth catching (a lookout's, an arena's): the draught taking the tinder, the first crackle, a warm low note under it
  hearthCatch(v, t, p) {
    nb(v, t, { k: 'p', f: 320 * p, fp: 1900 * p, fe: 700 * p, q: 0.9, a: 0.45, pk: 0.5, d: 0.9 });
    const s = v.N('w', t + 0.2, t + 1.9), bp = v.F('bandpass', 2600, 1.2), e = v.G(0);
    spikes(e.gain, t + 0.25, 1.5, 34, 0.45, 0.006, 1.3);
    s.connect(bp); bp.connect(e); e.connect(v.out);
    for (const [m, dt] of [[43, 0.1], [55, 0.2]]) tn(v, t + dt, { f: mf(m) * p, a: 0.3, pk: 0.14, d: 1.5 });
    v.wet(0.45);
  },
  // the Call: a horn's open fifth from the hearth, answered a second after it ends, far off and quieter; callAnswer is
  // one more answer (a second and a third Name said)
  callHorn(v, t, p, pp) {
    INS.brass(v, t, [50 + 12 * Math.log2(pp), 57 + 12 * Math.log2(pp)], 1.2, { vel: 0.34, att: 0.1, rel: 0.5, bright: 1500 });
    SFX.callAnswer(v, t + 2.3, p, pp);
    v.wet(0.5);
  },
  callAnswer(v, t, p, pp) {
    const far = v.G(0.45); far.connect(v.out);
    if (v.wetTo) { const w = v.G(1); far.connect(w); w.connect(v.wetTo); }
    INS.brass(v, t, [50 + 12 * Math.log2(pp), 57 + 12 * Math.log2(pp)], 1, { vel: 0.3, att: 0.2, rel: 0.7, bright: 620, to: far });
  },
  // one soft bell: a Name learnt; the third second of the black
  softBell(v, t, p, pp) { INS.bell(v, t, 74 + 12 * Math.log2(pp), { vel: 0.09, dec: 4.5 }); v.wet(0.8); },
  // one plucked note, the lantern motif's first: «Ώστε ξύπνησες.»
  lanternNote(v, t, p, pp) { INS.pluck(v, t, 69 + 12 * Math.log2(pp), { vel: 0.22, dec: 3, bright: 4, saw: 0.2 }); INS.bell(v, t, 81 + 12 * Math.log2(pp), { vel: 0.02, dec: 3 }); v.wet(0.6); },
  // Isarn's lantern waking: a coal's breath taking, a small steady flame, a fifth held very softly over it
  lanternWake(v, t, p) {
    nb(v, t, { k: 'p', f: 700 * p, fp: 2300 * p, fe: 1200 * p, q: 1.5, a: 0.3, pk: 0.3, d: 0.6 });
    for (let k = 0; k < 6; k++) nb(v, t + 0.3 + rand(0, 0.9), { k: 'w', f: rand(1800, 3800), q: 2, a: 0.001, pk: rand(0.08, 0.18), d: 0.03 });
    for (const [m, dt, a] of [[69, 0.3, 0.08], [76, 0.5, 0.06], [81, 0.7, 0.03]]) tn(v, t + dt, { f: mf(m) * p, a: 0.4, pk: a, d: 1.8 });
    v.wet(0.6);
  },
  // ---------- Act XI (contract §12; the lamps take Act IV's lampLight as it is) ----------
  // a foe's shadow pinned under her foot: a dull knock in the ground, as a stake driven into earth, the dark drawn in
  shadowPin(v, t, p) {
    tn(v, t, { f: 96 * p, fe: 44, sw: 0.18, a: 0.003, pk: 0.85, d: 0.4 });
    nb(v, t, { k: 'b', ft: 'lowpass', f: 420 * p, fe: 160, q: 0.8, a: 0.002, pk: 0.7, d: 0.22 });
    tn(v, t, { w: 'triangle', f: 230 * p, fe: 140 * p, sw: 0.05, a: 0.001, pk: 0.25, d: 0.09 });
    nb(v, t + 0.02, { k: 'p', f: 900 * p, fe: 260 * p, q: 1.2, a: 0.04, pk: 0.16, d: 0.35 });
    v.wet(0.3);
  },
  // a measuring reed pushed into the mud at the tip of her shadow: a wet suck, a soft thud, its dry leaves rustling
  reedPlant(v, t, p) {
    nb(v, t, { k: 'p', f: 520 * p, fe: 260 * p, q: 3, a: 0.01, pk: 0.55, d: 0.16, am: [rand(30, 40), 0.7] });
    tn(v, t + 0.02, { f: 150 * p, fe: 75, sw: 0.1, a: 0.004, pk: 0.45, d: 0.18 });
    const s = v.N('w', t, t + 0.36), hp = v.F('highpass', 3200 * p, 0.7), e = v.G(0);
    spikes(e.gain, t + 0.03, 0.28, 16, 0.25, 0.008, 1.4);
    s.connect(hp); hp.connect(e); e.connect(v.out);
    v.wet(0.25);
  },
  // Measured: a thin low note, cold, sinking a little, a breath of air over it (a chill at dusk, never a curse)
  measured(v, t, p, pp) {
    const f = mf(43) * pp;
    tn(v, t, { w: 'triangle', f, fe: f * 0.94, sw: 1.6, a: 0.12, pk: 0.42, d: 1.6 });
    tn(v, t + 0.05, { f: f * 4.01, fe: f * 3.8, sw: 1.4, a: 0.3, pk: 0.05, d: 1.3 });
    nb(v, t, { k: 'p', f: 1400, fe: 700, q: 2, a: 0.4, pk: 0.08, d: 1 });
    v.wet(0.6);
  },
  // the reed broken under her foot (or pulled, or taken from the Master Mason's hand): a dry snap, the cane's hollow tock,
  // its splinters
  reedSnap(v, t, p) {
    nb(v, t, { k: 'w', ft: 'highpass', f: 2200 * p, q: 0.7, a: 0.0005, pk: 0.9, d: 0.025 });
    tn(v, t, { w: 'triangle', f: 1450 * p, fe: 620 * p, sw: 0.035, a: 0.001, pk: 0.45, d: 0.06 });
    tn(v, t + 0.004, { w: 'triangle', f: 380 * p, fe: 260 * p, sw: 0.05, a: 0.001, pk: 0.35, d: 0.09 });
    const s = v.N('w', t + 0.01, t + 0.3), bp = v.F('bandpass', 3000 * p, 1.6), e = v.G(0);
    spikes(e.gain, t + 0.01, 0.22, 14, 0.5, 0.006, 1.8);
    s.connect(bp); bp.connect(e); e.connect(v.out);
    v.wet(0.25);
  },
  // the River's Stones (and the wedge knocked from a cut block): stones rolling down a bank, knocking as they go, the
  // gravel running after them
  stoneRoll(v, t, p) {
    const d = 1.8, s = v.N('b', t, t + d + 0.1), lp = v.F('lowpass', 220, 0.8), am = v.G(0.6), e = v.G(0);
    lp.frequency.setValueAtTime(200, t); lp.frequency.exponentialRampToValueAtTime(700 * p, t + d * 0.5); lp.frequency.exponentialRampToValueAtTime(260, t + d);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.8, t + d * 0.3); e.gain.setTargetAtTime(0, t + d * 0.55, 0.3);
    const lfo = v.O('sine', rand(7, 10), t, t + d + 0.1), lg = v.G(0.4);
    lfo.connect(lg); lg.connect(am.gain); s.connect(lp); lp.connect(am); am.connect(e); e.connect(v.out);
    for (let k = 0; k < 9; k++) {
      const x = t + d * rand(0.05, 0.85);
      tn(v, x, { w: 'triangle', f: rand(130, 300) * p, fe: 80, sw: 0.06, a: 0.001, pk: rand(0.15, 0.35), d: 0.1 });
      if (chance(0.5)) nb(v, x, { k: 'w', f: rand(1400, 2600), q: 3, a: 0.001, pk: 0.18, d: 0.03 });
    }
    tn(v, t, { f: 56, fe: 40, sw: d, a: 0.3, pk: 0.3, d: d * 0.8 });
    v.wet(0.4);
  },
  // the water drawing back down the beach toward the Deep Pool (the Stoicheio's pull): a long hiss sinking, the gravel
  // rattling under it, a low suck
  riverHiss(v, t, p) {
    const d = 1.6, s = v.N('p', t, t + d + 0.1), bp = v.F('bandpass', 2600 * p, 0.8), e = v.G(0);
    bp.frequency.setValueAtTime(2800 * p, t); bp.frequency.exponentialRampToValueAtTime(650 * p, t + d);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.7, t + 0.35); e.gain.setTargetAtTime(0, t + 0.8, 0.3);
    s.connect(bp); bp.connect(e); e.connect(v.out);
    const s2 = v.N('w', t + 0.2, t + d), hp = v.F('highpass', 3500, 0.7), e2 = v.G(0);
    spikes(e2.gain, t + 0.2, d - 0.3, 50, 0.18, 0.01, 1.2);
    s2.connect(hp); hp.connect(e2); e2.connect(v.out);
    tn(v, t + 0.1, { f: 130 * p, fe: 60 * p, sw: 1.3, a: 0.3, pk: 0.22, d: 1.2 });
    v.wet(0.45);
  },
  // the river called by her name at the water's edge: a held voice rising and opening (o to a), a low chorus under it on
  // D and A, the water answering far down
  nameCall(v, t, p, pp) {
    const k = 12 * Math.log2(pp);
    vox(v, t, { f: 220 * pp, d: 2.8, c: [[0, 0.89], [0.5, 1], [1.6, 1.12], [2.4, 1.19], [2.8, 1.12]], vow: 'o', to: 'a', mt: 1.4, vib: [5.2, 18], breath: 0.12, pk: 0.4, fg: 3, a: 0.25, hold: 0.75 });
    INS.choir(v, t + 0.6, [50 + k, 57 + k], 2.2, { vel: 0.16, att: 0.9, rel: 1.8, vowel: 'o' });
    tn(v, t + 0.4, { f: 73 * pp, fe: 55 * pp, sw: 2.4, a: 0.8, pk: 0.18, d: 2.4 });
    v.wet(0.7);
  },
  // one of the Nine Waters cleared and called by its name: the water finding its way out (a gurgle, then a thread of it
  // running) and two soft clear notes rising
  springRun(v, t, p, pp) {
    for (let k = 0; k < 7; k++) { const x = t + k * rand(0.06, 0.12), f = rand(420, 900) * p; tn(v, x, { f, fe: f * 2.1, sw: 0.05, a: 0.004, pk: rand(0.12, 0.2), d: 0.07, lp: 2400 }); }
    const s = v.N('p', t + 0.4, t + 2.4), bp = v.F('bandpass', 1900 * p, 1.4), am = v.G(0.6), e = v.G(0);
    e.gain.setValueAtTime(0, t + 0.4); e.gain.linearRampToValueAtTime(0.35, t + 0.8); e.gain.setTargetAtTime(0, t + 1.6, 0.35);
    const lfo = v.O('sine', rand(16, 22), t + 0.4, t + 2.4), lg = v.G(0.4);
    lfo.connect(lg); lg.connect(am.gain); s.connect(bp); bp.connect(am); am.connect(e); e.connect(v.out);
    for (const [m, dt, a] of [[81, 0.5, 0.05], [86, 0.8, 0.04]]) { INS.bell(v, t + dt, m + 12 * Math.log2(pp), { vel: a, dec: 3 }); tn(v, t + dt, { f: mf(m) * pp, a: 0.002, pk: a * 0.8, d: 2.2 }); }
    v.wet(0.5);
  },
  // ---------- Act XII (contract §12) ----------
  // the belt of bells on her, rung by a dodge: a ram's bell under, half a dozen goats' over it, all at once and none together
  bells12(v, t, p) {
    goatBell12(v, t, 310 * p, 0.5, 0.7);
    for (let k = 0; k < 7; k++) goatBell12(v, t + (k < 3 ? k * 0.014 : rand(0.04, 0.3)), pick([520, 610, 705, 840, 985, 1190]) * p * rand(0.98, 1.02), k < 3 ? 0.42 : 0.24, rand(0.3, 0.55));
    v.wet(0.3);
  },
  // an almond tree opening out of the snow: five clear notes climbing, the blossoms' own rustle, a warm breath under them
  bloom12(v, t, p, pp) {
    [79, 83, 86, 88, 91].forEach((m, k) => { const x = t + k * 0.085, f = mf(m) * pp; tn(v, x, { f, a: 0.003, pk: 0.2 - k * 0.015, d: 1.1 }); tn(v, x, { f: f * 2.005, a: 0.002, pk: 0.05, d: 0.5 }); });
    nb(v, t, { k: 'w', ft: 'highpass', f: 5200, q: 0.7, a: 0.3, pk: 0.07, d: 0.6 });
    INS.choir(v, t + 0.05, [67 + 12 * Math.log2(pp), 74 + 12 * Math.log2(pp)], 0.5, { vel: 0.07, att: 0.25, rel: 0.8, vowel: 'a' });
    v.wet(0.55);
  },
  // the wooden mask down over her face: two knocks of wood, her own breath close inside it, one of its bells
  maskOn12(v, t, p) {
    for (const [dt, k] of [[0, 1], [0.07, 0.7]]) { tn(v, t + dt, { w: 'triangle', f: 460 * p, fe: 300 * p, sw: 0.05, a: 0.001, pk: 0.6 * k, d: 0.08 }); nb(v, t + dt, { k: 'p', ft: 'lowpass', f: 1100, q: 0.8, a: 0.001, pk: 0.45 * k, d: 0.05 }); }
    nb(v, t + 0.12, { k: 'p', f: 620 * p, fp: 900 * p, fe: 480 * p, q: 1.6, a: 0.18, pk: 0.3, d: 0.3 });
    goatBell12(v, t + 0.05, 1050 * p, 0.2, 0.35);
    v.wet(0.2);
  },
  // off it: the breath let out into the cold, the knock of it on the brow, its bells
  maskOff12(v, t, p) {
    nb(v, t, { k: 'p', f: 1400 * p, fe: 520 * p, q: 1.1, a: 0.02, pk: 0.5, d: 0.32 });
    tn(v, t + 0.05, { w: 'triangle', f: 380 * p, fe: 520 * p, sw: 0.05, a: 0.001, pk: 0.5, d: 0.08 });
    goatBell12(v, t + 0.04, 1050 * p, 0.24, 0.4); goatBell12(v, t + 0.13, 820 * p, 0.18, 0.35);
    v.wet(0.25);
  },
  // a Magpie crying what it has seen: a dry rattle, chak-chak-chak-chak, and again
  magpie12(v, t, p) {
    let x = t;
    for (const n of [5, 4]) { for (let k = 0; k < n; k++) { nb(v, x, { k: 'w', f: 2700 * p * rand(0.94, 1.06), q: 2.2, a: 0.002, pk: 0.95, d: 0.04 }); tn(v, x, { w: 'sawtooth', f: 1650 * p, fe: 980 * p, sw: 0.035, a: 0.002, pk: 0.22, d: 0.045, lp: 4200 }); x += rand(0.075, 0.09); } x += 0.13; }
    v.wet(0.45);
  },
  // a tree's load of snow let go: it slides, it lands with its whole soft weight, and the powder comes down after
  snowLoad12(v, t, p) {
    nb(v, t, { k: 'b', ft: 'lowpass', f: 260 * p, fp: 1000 * p, fe: 160, q: 0.7, a: 0.12, pk: 1, d: 0.6 });
    tn(v, t + 0.11, { f: 78 * p, fe: 38, sw: 0.25, a: 0.012, pk: 0.7, d: 0.45 });
    nb(v, t + 0.12, { k: 'p', ft: 'lowpass', f: 900, fe: 240, q: 0.8, a: 0.01, pk: 0.5, d: 0.3 });
    nb(v, t + 0.1, { k: 'w', ft: 'highpass', f: 4600, q: 0.6, a: 0.12, pk: 0.09, d: 1 });
    v.wet(0.3);
  },
  // a snowball (or a sack of flour) that has found someone: a soft slap and its crumbs
  snowball12(v, t, p) {
    nb(v, t, { k: 'p', ft: 'lowpass', f: 1700 * p, fe: 320, q: 0.8, a: 0.002, pk: 1, d: 0.13 });
    nb(v, t, { k: 'w', f: 3600 * p, q: 1.1, a: 0.001, pk: 0.35, d: 0.045 });
    tn(v, t, { f: 170 * p, fe: 82, sw: 0.07, a: 0.002, pk: 0.45, d: 0.1 });
    const s = v.N('w', t + 0.04, t + 0.4), hp = v.F('highpass', 3800, 0.7), e = v.G(0);
    spikes(e.gain, t + 0.05, 0.28, 12, 0.14, 0.008, 1.6); s.connect(hp); hp.connect(e); e.connect(v.out);
    v.wet(0.2);
  },
  // Morfo's drum, the daouli: the club on the great skin
  drum12(v, t) { daouli12(v, t, 1); v.wet(0.4); },
  // a sheep or two, woken: a long shaking bleat, another answering it from farther off, a bell between
  sheep12(v, t, p) {
    vox(v, t, { f: 335 * p, d: 0.8, c: [[0, 0.92], [0.12, 1.05], [0.6, 1], [0.8, 0.86]], vow: 'e', to: 'a', mt: 0.5, growl: [rand(9, 11), 0.55], breath: 0.25, pk: 0.5, fg: 3, a: 0.05, hold: 0.7 });
    vox(v, t + rand(0.75, 0.95), { f: 255 * p, d: 0.7, c: [[0, 0.94], [0.1, 1.04], [0.7, 0.88]], vow: 'e', growl: [rand(8, 10), 0.6], breath: 0.3, pk: 0.26, fg: 3, a: 0.05, hold: 0.7 });
    goatBell12(v, t + 0.3, 640 * p, 0.12, 0.6); goatBell12(v, t + 1.1, 560 * p, 0.09, 0.6);
    v.wet(0.45);
  },
  // Winter saying hush: a long breath between his teeth, all else sinking under it
  hush12(v, t, p) {
    const d = 1.5, s = v.N('w', t, t + d + 0.1), bp = v.F('bandpass', 3400 * p, 0.7), e = v.G(0);
    bp.frequency.setValueAtTime(2600 * p, t); bp.frequency.linearRampToValueAtTime(4200 * p, t + 0.4); bp.frequency.exponentialRampToValueAtTime(1700 * p, t + d);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.75, t + 0.3); e.gain.setTargetAtTime(0, t + 0.75, 0.24);
    s.connect(bp); bp.connect(e); e.connect(v.out);
    tn(v, t + 0.05, { f: 118 * p, fe: 74 * p, sw: 1.2, a: 0.3, pk: 0.4, d: 1.1 });
    nb(v, t, { k: 'p', ft: 'lowpass', f: 420, fe: 180, q: 0.7, a: 0.35, pk: 0.35, d: 1 });
    v.wet(0.5);
  },
  // a shepherd's whistle for his flock: up, held, and down
  whistle12(v, t, p) {
    tn(v, t, { f: 1450 * p, fe: 2350 * p, sw: 0.16, a: 0.02, pk: 0.5, d: 0.2 });
    tn(v, t + 0.24, { f: 2350 * p, fe: 2500 * p, sw: 0.18, a: 0.015, pk: 0.5, d: 0.2 });
    tn(v, t + 0.44, { f: 2450 * p, fe: 1500 * p, sw: 0.26, a: 0.015, pk: 0.45, d: 0.3 });
    nb(v, t, { k: 'w', f: 2400 * p, q: 3, a: 0.03, pk: 0.12, d: 0.65 });
    v.wet(0.6);
  },
  // a yawn, whoever's it is
  yawn12(v, t, p) {
    vox(v, t, { f: 205 * p, d: 1.4, c: [[0, 0.88], [0.4, 1.24], [1, 0.9], [1.4, 0.62]], vow: 'a', to: 'o', mt: 1.1, vib: [5, 10], breath: 0.6, pk: 0.42, fg: 3, a: 0.25, hold: 0.55 });
    v.wet(0.3);
  },
  // a Bell-man, his mask gone, off home at a run: his bells going with him, fainter and fainter
  mummerHome12(v, t, p) {
    let x = t; nb(v, t, { k: 'p', ft: 'lowpass', f: 900, fe: 300, q: 0.8, a: 0.002, pk: 0.5, d: 0.12 });
    for (let k = 0; k < 11; k++) { goatBell12(v, x, (k % 2 ? 610 : 760) * p * rand(0.98, 1.02), 0.5 * (1 - k / 12), 0.28); x += rand(0.1, 0.125); }
    v.wet(0.35);
  },
  // the flowering branch in his hand: a harp's run up in D major, voices opening on it, two notes left hanging in the light
  branch12(v, t, p, pp) {
    const k = 12 * Math.log2(pp);
    [62, 69, 74, 78, 81, 86, 90].forEach((m, i) => INS.pluck(v, t + i * 0.075, m + k, { vel: 0.17, dec: 2.2, bright: 5, saw: 0.2 }));
    INS.choir(v, t + 0.35, [62 + k, 69 + k, 74 + k, 78 + k], 1.8, { vel: 0.17, att: 0.6, rel: 1.6, vowel: 'a' });
    for (const [m, dt] of [[93, 0.8], [98, 1.25]]) { INS.bell(v, t + dt, m + k, { vel: 0.05, dec: 4 }); tn(v, t + dt, { f: mf(m) * pp, a: 0.002, pk: 0.05, d: 2.4 }); }
    v.wet(0.65);
  },
};
// a goat's bell: a cup of beaten brass, a clonk and a short sour ring (f its own note); the daouli of the feasts, the club's
// boom on the one skin or (hi) the switch's crack on the other
function goatBell12(v, t, f, vel, d = 0.5) {
  metal(v, t, f, [1, 1.51, 2.24, 2.96, 4.1], d, vel * 0.55);
  tn(v, t, { w: 'triangle', f: f * 0.5, fe: f * 0.47, sw: 0.06, a: 0.001, pk: vel * 0.4, d: 0.07 });
  nb(v, t, { k: 'w', ft: 'highpass', f: 4200, q: 0.7, a: 0.0005, pk: vel * 0.18, d: 0.012 });
}
function daouli12(v, t, vel, hi) {
  if (hi) { nb(v, t, { k: 'w', ft: 'highpass', f: 1900, q: 0.7, a: 0.0005, pk: vel * 0.7, d: 0.045 }); tn(v, t, { w: 'triangle', f: jit(430, 0.03), fe: 330, sw: 0.04, a: 0.001, pk: vel * 0.55, d: 0.07 }); return; }
  tn(v, t, { f: jit(98, 0.02), fe: 54, sw: 0.16, a: 0.002, pk: vel, d: 0.55 });
  tn(v, t, { w: 'triangle', f: jit(196, 0.03), fe: 112, sw: 0.06, a: 0.001, pk: vel * 0.35, d: 0.12 });
  nb(v, t, { k: 'p', ft: 'lowpass', f: 950, fe: 220, q: 0.8, a: 0.001, pk: vel * 0.5, d: 0.08 });
}

// name → [max calls, window seconds]; extras inside the window are dropped
const LIMITS = {
  footstep: [2, 0.07], gold: [3, 0.06], heartbeat: [1, 0.3], wolfHowl: [2, 1.2], bossRoar: [1, 0.8],
  trollRoar: [2, 0.5], beaconIgnite: [1, 1], explosion: [3, 0.06], warcry: [1, 0.4], itemDropLegendary: [1, 0.3],
  wraithWail: [2, 0.5], door: [1, 0.3], fireCrackle: [2, 0.1],
  hartBellow: [1, 1.2], bearRoar: [2, 0.6], rootlingShriek: [2, 0.3], hollowCrack: [3, 0.15], mournerKeen: [2, 0.6],
  amaranthSong: [1, 1], sapRoot: [1, 0.5], sapCrack: [2, 0.2], thornWither: [2, 0.4], windGust: [1, 2], woodHit: [5, 0.05],
  bellowsInhale: [2, 1], bellowsRoar: [2, 1], hornCall: [1, 2.5], chainRattle: [2, 0.4], tickLatch: [2, 0.2], lanternDrink: [1, 0.5], smokeGulp: [2, 0.4], ashwingScreech: [1, 0.8], crownCrack: [2, 0.25], statueBreak: [1, 0.5], shieldBlock: [3, 0.08],
  tideBell: [1, 2.5], tideTurn: [1, 2], surfSwell: [1, 1], washOut: [1, 0.8], splash: [4, 0.08], slush: [2, 0.15], plunge: [1, 0.5],
  iceCreak: [2, 0.15], iceCrack1: [3, 0.08], iceCrack2: [3, 0.1], iceCrack3: [2, 0.15], iceBreak: [2, 0.2], refreeze: [1, 0.3], iceSing: [2, 0.5],
  harpoonThrow: [2, 0.2], harpoonReel: [1, 0.4], hook: [2, 0.2], sealBark: [1, 0.6], sealLunge: [1, 0.4], icemawSurface: [1, 0.5], icemawDive: [1, 0.5],
  skuaCry: [2, 0.4], louseSkitter: [2, 0.25], louseCurl: [3, 0.1], louseRoll: [2, 0.3], oilCask: [2, 0.15], beamHum: [1, 1], beamBell: [2, 0.6],
  lightCatch: [2, 0.25], lampSnuff: [2, 0.3], freezeWave: [1, 1], gustRise: [1, 2], blizzard: [1, 6], frostRoar: [1, 0.8], singerSong: [2, 1],
  singerWail: [1, 0.6], towerBreach: [1, 1], towerDive: [1, 1], brineSpit: [2, 0.3], skotosRise: [1, 2], skotosInhale: [1, 0.8], skotosBreath: [1, 0.8],
  skotosSweep: [1, 0.4], skotosSlam: [1, 0.4], skotosRoar: [1, 1.2], skotosDrink: [1, 0.8], handRise: [2, 0.3], handLash: [3, 0.15], smother: [2, 0.3], towerBell: [3, 0.3],
  iceGroan: [1, 2], icicleFall: [3, 0.1], icicleShatter: [3, 0.1], lampDrink: [2, 0.8], lampFlare: [2, 0.6], blackLampOut: [1, 1], fireDim: [1, 2], fireOut: [1, 1], fireRekindle: [1, 1],
  trueLamp: [2, 0.4], falseTone: [2, 1], lureSnap: [2, 0.3], ketosCall: [1, 2.5], ketosSlam: [1, 0.5], shipBell: [2, 0.4], shadeShift: [1, 1], nameBell: [2, 0.3],
  weirWheel: [1, 1], raceStep: [1, 1.5], brookRoar: [1, 2], corniceCrack: [2, 0.3], slideRoar: [2, 1], snowThump: [3, 0.1], iceBlockSplit: [2, 0.15], iceWake: [2, 0.5],
  choughCall: [2, 0.4], cubCry: [1, 0.8], tremor: [1, 0.5], sluiceGate: [1, 1], winchChain: [1, 1], lakeOut: [1, 4], hearthCatch: [1, 0.8], callHorn: [1, 2], callAnswer: [2, 0.4],
  softBell: [2, 0.3], lanternNote: [1, 0.5], lanternWake: [1, 1],
  shadowPin: [3, 0.12], reedPlant: [2, 0.3], measured: [2, 0.6], reedSnap: [3, 0.12], stoneRoll: [2, 0.8], riverHiss: [1, 1.2], nameCall: [1, 3], springRun: [1, 0.8],
  bells12: [3, 0.12], bloom12: [3, 0.25], maskOn12: [1, 0.6], maskOff12: [2, 0.4], magpie12: [2, 0.7], snowLoad12: [3, 0.12], snowball12: [3, 0.1], drum12: [3, 0.1], sheep12: [2, 0.8], hush12: [2, 0.8], whistle12: [1, 0.8], yawn12: [2, 0.6], mummerHome12: [2, 0.35], branch12: [1, 2],
};
const DEF_LIMIT = [5, 0.06];

// output trims per sound, measured offline (loudest 50 ms window) so families sit at consistent levels
const TRIM = {
  swing: 2.6, swingHeavy: 1.1, hitFlesh: 0.75, hitBone: 2.4, hitMetal: 0.85, hitSpirit: 1.6, crit: 0.8,
  arrowShoot: 1.3, arcaneBolt: 2.4, fireball: 0.5, explosion: 0.7, frost: 1.8, lightning: 1.2, meteorFall: 0.8,
  whirlwind: 2.2, leap: 1.8, slam: 0.65, warcry: 0.55, roll: 2, pickup: 1.4, equip: 1.4, click: 1.8, open: 1.7,
  close: 1.7, denied: 0.5, shrine: 0.6, waypoint: 0.6, door: 0.7, goblinDie: 2, wolfDie: 1.4, wolfAttack: 1.8,
  wolfHowl: 0.6, spiderHiss: 2.2, skeletonRattle: 3, skeletonDie: 1.3, wraithWail: 0.75, wraithDie: 0.75,
  orcDie: 0.6, orcAttack: 0.8, trollRoar: 0.85, bossRoar: 0.75, playerHurt: 0.8, playerDie: 0.6, heartbeat: 0.8,
  footstep: 0.5, beaconIgnite: 0.85, fireCrackle: 1.6,
  woodHit: 1.6, hollowCrack: 1.6, sapCrack: 2.2, windGust: 1.5, mournerKeen: 0.85,
  tideBell: 1.5, surfSwell: 0.9, washOut: 1.2, splash: 0.9, slush: 1.6, plunge: 1.1, iceCreak: 2, iceCrack1: 1.1, iceCrack2: 1.1, iceCrack3: 1.25,
  refreeze: 1.7, iceSing: 1.4, harpoonThrow: 2.2, harpoonReel: 2.6, hook: 1.4, sealBark: 1.2, sealLunge: 1.3, skuaCry: 0.6, louseSkitter: 3,
  louseCurl: 1.4, oilCask: 0.8, beamHum: 1.2, beamBell: 1.5, lightCatch: 1.8, lampSnuff: 1.3, freezeWave: 0.85, gustRise: 1.6, blizzard: 1.6,
  singerSong: 0.6, singerWail: 1.1, towerBreach: 0.85, towerDive: 0.85, brineSpit: 1.3, skotosRise: 0.8, skotosInhale: 1.2, skotosBreath: 0.8,
  skotosSlam: 0.8, skotosRoar: 0.85, skotosDrink: 1.5, handRise: 1.3, handLash: 1.2, towerBell: 1.1,
  weirWheel: 1.3, choughCall: 2.2, tremor: 0.8, snowThump: 0.8, winchChain: 1.8, hearthCatch: 1.2, callAnswer: 1.3, softBell: 1.2, lanternWake: 1.5,
  shadowPin: 0.55, reedPlant: 1, measured: 0.63, reedSnap: 1.15, stoneRoll: 1, riverHiss: 1.25, nameCall: 0.7, springRun: 2,
  bells12: 0.8, bloom12: 1, maskOn12: 1.3, maskOff12: 1.15, magpie12: 2.3, snowLoad12: 0.75, snowball12: 1.4, drum12: 0.75, sheep12: 0.7, hush12: 0.75, whistle12: 0.75, yawn12: 0.65, mummerHome12: 1.1, branch12: 0.85,
};
const STING_TRIM = { rest: 1.4, victory: 0.8, death: 0.55, bossIntro: 0.5, quest: 1.3, memory: 0.9, lantern: 1.1, sealight: 1.2, naming: 0.95, relight: 0.9, memoryIce: 0.75, memory11: 0.85 };

// ───────────────────────────── 5. stings ─────────────────────────────

// Bb – C – D: a modal (bVI–bVII–I) lift into D major. mk() returns the voice to play into.
function fanfare(mk, t, big) {
  const A = t + (big ? 0.55 : 0);
  if (big) for (let k = 0; k < 9; k++) INS.taiko(mk(), t + k * 0.06, 0.1 + k * 0.045, { f: 90, dec: 0.35 });
  INS.brass(mk(), A, [46, 53, 58, 62], 0.5, { vel: 0.3, att: 0.03, rel: 0.12, bright: 2600 });
  INS.brass(mk(), A + 0.6, [48, 55, 60, 64], 0.5, { vel: 0.32, att: 0.03, rel: 0.12, bright: 2800 });
  INS.brass(mk(), A + 1.2, [50, 57, 62, 66, 69], big ? 3.2 : 1.6, { vel: 0.36, att: 0.04, rel: 1.2, bright: 3000 });
  INS.taiko(mk(), A + 1.2, 0.8, { f: 100 });
  for (const [m, dt, d] of [[65, 0, 0.5], [67, 0.6, 0.5], [69, 1.2, 0.4], [74, 1.62, 0.36], [78, 2, big ? 2.6 : 1.2]]) {
    INS.brass(mk(), A + dt, [m], d, { vel: 0.3, att: 0.02, rel: 0.25, bright: 3800 });
  }
  INS.strings(mk(), A + 1.2, [62, 66, 69, 74], big ? 3 : 1.4, { vel: 0.25, att: 0.3, rel: 1.6, cut: 2400 });
  if (big) INS.choir(mk(), A + 1.2, [62, 66, 69], 2.6, { vel: 0.2, att: 0.5, rel: 1.6 });
  INS.bell(mk(), A + 1.2, 74, { vel: 0.1, dec: 3 });
  INS.bell(mk(), A + 1.6, 81, { vel: 0.07, dec: 3 });
  return A + (big ? 4.4 : 2.8) - t;
}

// Each sting plays into a single sfx-bus voice and returns how long to duck the music.
const STINGS = {
  levelup(v, t) {
    INS.taiko(v, t, 0.45, { f: 100 });
    INS.strings(v, t, [62, 66, 69, 74], 1, { vel: 0.3, att: 0.25, rel: 1.4, cut: 2200 });
    [74, 78, 81, 86, 90].forEach((m, k) => INS.pluck(v, t + k * 0.075, m, { vel: 0.2, dec: 1.6, bright: 6, saw: 0.2 }));
    INS.bell(v, t + 0.4, 86, { vel: 0.12, dec: 2.5 });
    nb(v, t + 0.3, { k: 'w', ft: 'highpass', f: 7000, q: 0.7, a: 0.3, pk: 0.08, d: 0.8 });
    v.wet(0.5);
    return 1.8;
  },
  legendary(v, t) {
    tn(v, t, { f: 45, fe: 70, sw: 1.2, a: 0.4, pk: 0.4, d: 1.2 });
    [74, 76, 78, 81, 83, 86, 88, 90, 93, 95, 98].forEach((m, k) => tn(v, t + k * 0.055, { f: mf(m), a: 0.003, pk: 0.09, d: 1.1 }));
    INS.choir(v, t + 0.3, [62, 66, 69, 74], 1.4, { vel: 0.26, att: 0.5, rel: 1.6 });
    INS.bell(v, t + 0.65, 86, { vel: 0.1, dec: 3.5 });
    INS.bell(v, t + 0.65, 93, { vel: 0.05, dec: 3 });
    const s = v.N('w', t, t + 1.6), hp = v.F('highpass', 6500, 0.7), e = v.G(0);
    spikes(e.gain, t, 1.4, 34, 0.18, 0.02);
    s.connect(hp); hp.connect(e); e.connect(v.out);
    v.wet(0.55);
    return 2.4;
  },
  victory(v, t) {
    const d = fanfare(() => v, t, false);
    v.wet(0.4);
    return d;
  },
  death(v, t) {
    INS.taiko(v, t, 1, { f: 80, f1: 32, dec: 1.6 });
    INS.choir(v, t + 0.05, [50, 53, 56], 2.6, { vel: 0.26, att: 0.4, rel: 2.2, vowel: 'o' });
    INS.strings(v, t, [38, 45, 51], 2.8, { vel: 0.26, att: 0.2, rel: 2.5, cut: 700 });
    tn(v, t + 0.2, { w: 'sawtooth', f: mf(62), fe: mf(50), sw: 2.5, a: 0.3, pk: 0.04, d: 2.5, lp: 900 });
    INS.bell(v, t + 0.1, 38, { vel: 0.12, dec: 5 });
    v.wet(0.6);
    return 3.5;
  },
  quest(v, t) {
    [57, 62, 64, 69].forEach((m, k) => INS.pluck(v, t + k * 0.09, m, { vel: 0.2, dec: 1.8, bright: 5, saw: 0.25 }));
    INS.brass(v, t + 0.38, [50, 57, 62, 66], 1.1, { vel: 0.22, att: 0.12, rel: 0.9, bright: 1800 });
    INS.bell(v, t + 0.38, 81, { vel: 0.08, dec: 2.5 });
    v.wet(0.45);
    return 2;
  },
  bossIntro(v, t) {
    nb(v, t, { k: 'p', f: 200, fe: 3000, q: 1.5, a: 1, pk: 0.45, d: 0.05 });
    tn(v, t, { w: 'sawtooth', f: 40, fe: 80, a: 1, pk: 0.08, d: 0.05, lp: 600 });
    const B = t + 1.05;
    INS.taiko(v, B, 1, { f: 75, f1: 30, dec: 1.8 });
    tn(v, B, { f: 42, fe: 32, a: 0.01, pk: 0.5, d: 2.2 });
    INS.brass(v, B, [38, 45, 50, 51], 2.2, { vel: 0.38, att: 0.25, rel: 1.4, bright: 2000, drive: 2 });
    INS.choir(v, B, [50, 53, 56, 59], 2.4, { vel: 0.3, att: 0.3, rel: 2 });
    v.wet(0.6);
    return 4;
  },
  // an Amber Tear's memory: a choir swells, and a bell lets fall the tear (E5 to C5)
  memory(v, t) {
    INS.choir(v, t, [64, 69, 72, 76], 3.4, { vel: 0.24, att: 1.3, rel: 2.6, vowel: 'a' });
    INS.strings(v, t, [45, 52, 57], 3.6, { vel: 0.2, att: 1.1, rel: 2.6, cut: 900 });
    INS.bell(v, t + 0.7, 76, { vel: 0.1, dec: 5 });
    INS.bell(v, t + 1.6, 72, { vel: 0.09, dec: 6 });
    nb(v, t, { k: 'w', ft: 'highpass', f: 6000, q: 0.7, a: 1.2, pk: 0.04, d: 2.4 });
    v.wet(0.75);
    return 4.2;
  },
  // the lantern's motif (A C B E), a waylamp lit: then a warm major third blooms under it
  lantern(v, t) {
    let x = t;
    const seq = MOTIF.map(([m, b]) => { const n = [m, x, b * 0.3 - 0.02]; x += b * 0.3; return n; });
    INS.flute(v, seq, { vel: 0.13 });
    INS.strings(v, t + 0.9, [62, 66, 69], 1.5, { vel: 0.17, att: 0.5, rel: 1.6, cut: 1400 });
    INS.bell(v, t + 0.92, 88, { vel: 0.04, dec: 3 });
    v.wet(0.6);
    return 2.6;
  },
  beacon(v, t) {
    INS.taiko(v, t, 0.6, { f: 95 });
    INS.strings(v, t, [50, 57, 62, 66], 2.6, { vel: 0.3, att: 1, rel: 2, cut: 1700 });
    INS.choir(v, t + 0.2, [62, 66, 69, 74], 2.4, { vel: 0.28, att: 1.2, rel: 2 });
    INS.bell(v, t + 0.3, 74, { vel: 0.12, dec: 4 });
    INS.bell(v, t + 0.9, 81, { vel: 0.09, dec: 4 });
    INS.bell(v, t + 1.5, 86, { vel: 0.08, dec: 4 });
    v.wet(0.6);
    return 4;
  },
  // Act V: a sea-light lit (a hole sealed): the sea-light motif, D A G D′ in a lighthouse's rhythm, on soft brass in open
  // fifths and a flute an octave up, then a warm major sixth blooming under its last note
  sealight(v, t) {
    const b = 0.42;
    let x = t;
    const seq = SEA_MOTIF.map(([m, k]) => { const n = [m, x, k * b - 0.03]; x += k * b; return n; });
    for (const [m, s, d] of seq) INS.brass(v, s, [m - 12, m - 5], d, { vel: 0.13, att: 0.12, rel: 0.5, bright: 900 });
    INS.flute(v, seq.map(([m, s, d]) => [m + 12, s, d]), { vel: 0.09 });
    INS.strings(v, x - b * 2.5, [50, 57, 62, 66, 71], 2.4, { vel: 0.2, att: 0.7, rel: 2, cut: 1500 });
    INS.bell(v, t, 86, { vel: 0.04, dec: 3 });
    v.wet(0.65);
    return x - t + 1.4;
  },
  // the naming: the title theme's opening chord, D minor, low, swelling out of nothing
  naming(v, t) {
    INS.strings(v, t, [38, 45, 50, 53, 57], 4.2, { vel: 0.3, att: 1.8, rel: 3, cut: 900 });
    INS.choir(v, t + 0.4, [50, 53, 57, 62], 3.6, { vel: 0.24, att: 1.6, rel: 2.8, vowel: 'o' });
    INS.drone(v, t, 26, 4.5, { vel: 0.18, att: 1.2, rel: 3 });
    INS.bell(v, t + 0.05, 38, { vel: 0.12, dec: 6 });
    v.wet(0.7);
    return 6;
  },
  // the relight: the lantern's motif (Arna's fire) on the flute and the sea-light's (Einar's) on the brass, together,
  // resolving to D major with the choir
  relight(v, t) {
    const b = 0.38;
    let x = t, y = t + b;
    const lan = MOTIF.map(([m, k]) => { const n = [m, x, k * b - 0.02]; x += k * b; return n; });
    lan.push([74, x, b * 3]);
    const sea = SEA_MOTIF.map(([m, k]) => { const n = [m - 12, y, k * b - 0.03]; y += k * b; return n; });
    INS.flute(v, lan, { vel: 0.12 });
    for (const [m, s, d] of sea) INS.brass(v, s, [m, m + 7], d, { vel: 0.15, att: 0.1, rel: 0.4, bright: 1100 });
    const end = Math.max(x, y);
    INS.brass(v, end, [50, 57, 62, 66], 2.4, { vel: 0.2, att: 0.3, rel: 1.4, bright: 1800 });
    INS.strings(v, end, [62, 66, 69, 74], 2.6, { vel: 0.24, att: 0.4, rel: 2, cut: 2200 });
    INS.choir(v, end, [62, 66, 69], 2.6, { vel: 0.22, att: 0.5, rel: 2 });
    INS.taiko(v, end, 0.6, { f: 95 });
    INS.bell(v, end + 0.05, 86, { vel: 0.08, dec: 4 });
    v.wet(0.6);
    return end - t + 2.6;
  },
  // an Ice Memory (and a Name-stone lit): a choir held in clear ice, the ice singing once, falling, and a high bell
  // letting fall the tear in white
  memoryIce(v, t) {
    INS.choir(v, t, [62, 69, 74, 76], 3.6, { vel: 0.2, att: 1.4, rel: 2.6, vowel: 'o' });
    INS.strings(v, t, [38, 45, 52], 3.8, { vel: 0.18, att: 1.2, rel: 2.6, cut: 800 });
    INS.iceSong(v, t + 0.5, { f: 3200, f1: 400, d: 0.6, vel: 0.12, ping: 1 });
    INS.bell(v, t + 1, 81, { vel: 0.08, dec: 5 });
    INS.bell(v, t + 1.9, 74, { vel: 0.07, dec: 6 });
    nb(v, t, { k: 'w', ft: 'highpass', f: 7000, q: 0.7, a: 1.2, pk: 0.03, d: 2.4 });
    v.wet(0.8);
    return 4.4;
  },
  // Act VII: the rest motif (the hearth motif falling: D, B♭, G) on a soft horn, once: a thing lying down. Under the
  // hero's own sleep, and wherever no Act VII boss theme is playing to carry it
  rest(v, t) {
    const x = restMotif(() => v, t, 0.62, { vel: 0.2, wet: 0 });
    v.wet(0.55);
    return x - t + 0.8;
  },
  // Act XI: a memory of the old masons read from a foundation stone, in moon-silver: a low chorus on D (the Bridge's own
  // key), the open strings under it, and two clear notes falling like moonlight on the water (A to D)
  memory11(v, t) {
    INS.choir(v, t, [50, 57, 62, 65], 3.6, { vel: 0.22, att: 1.4, rel: 2.6, vowel: 'o' });
    INS.strings(v, t, [38, 45, 50], 3.8, { vel: 0.18, att: 1.2, rel: 2.6, cut: 800 });
    for (const [m, dt, dec] of [[81, 0.8, 5], [74, 1.8, 6]]) { INS.bell(v, t + dt, m, { vel: 0.08, dec }); tn(v, t + dt, { f: mf(m), a: 0.002, pk: 0.05, d: 3 }); }
    nb(v, t, { k: 'w', ft: 'highpass', f: 6500, q: 0.7, a: 1.2, pk: 0.03, d: 2.4 });
    v.wet(0.75);
    return 4.4;
  },
};

// ─────────────────────── 6. music: themes + scheduler ───────────────────────

const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const QUAL = { '': [0, 4, 7], m: [0, 3, 7], 5: [0, 7], dim: [0, 3, 6], sus2: [0, 2, 7], sus4: [0, 5, 7], m7: [0, 3, 7, 10] };
const chordCache = Object.create(null);
function chordOf(name) {
  let c = chordCache[name];
  if (c) return c;
  const r = /^([A-G])([b#]?)(.*)$/.exec(name);
  const pc = (PC[r[1]] + (r[2] === 'b' ? 11 : r[2] === '#' ? 1 : 0)) % 12;
  const ivs = QUAL[r[3]] || QUAL[''];
  c = { name, pc, set: new Set(ivs.map((i) => (pc + i) % 12)) };
  return (chordCache[name] = c);
}

const bassNote = (ch, lo) => lo + ((((ch.pc - lo) % 12) + 12) % 12);
function tones(ch, lo, hi) { const r = []; for (let m = lo; m <= hi; m++) if (ch.set.has(m % 12)) r.push(m); return r; }
function scaleTones(pcs, lo, hi) { const r = []; for (let m = lo; m <= hi; m++) if (pcs.includes(m % 12)) r.push(m); return r; }
function nearest(arr, m) { let b = arr[0]; for (const x of arr) if (Math.abs(x - m) < Math.abs(b - m)) b = x; return b; }

// close-position voicing in [lo, hi] with smooth voice leading from `prev` (plus a little randomness)
function voicing(ch, lo, hi, prev, n) {
  let best = null, bs = 1e9;
  for (let s = lo; s < lo + 12; s++) {
    if (!ch.set.has(s % 12)) continue;
    const v = [s];
    for (let x = s + 1; v.length < n && x <= hi; x++) if (ch.set.has(x % 12)) v.push(x);
    if (v.length < n) continue;
    let sc = Math.random() * 3;
    if (prev) for (let k = 0; k < n; k++) sc += Math.abs(v[k] - (prev[k] ?? prev[prev.length - 1]));
    if (sc < bs) { bs = sc; best = v; }
  }
  return best || tones(ch, lo, lo + 24).slice(0, n);
}

// mode adjusted to the chord (e.g. C → C# over an A major chord in D minor)
function scaleFor(base, ch) {
  const s = new Set(base);
  for (const pc of ch.set) {
    if (s.has(pc)) continue;
    if (s.has((pc + 11) % 12)) s.delete((pc + 11) % 12); else s.delete((pc + 1) % 12);
    s.add(pc);
  }
  return s;
}

const RHY4 = [[2, 1, 1], [1, 1, 2], [3, 1], [1.5, 0.5, 2], [1, 0.5, 0.5, 2], [2, 2], [1, 1, 1, 1], [1.5, 0.5, 1, 1]];
const RHY3 = [[2, 1], [1, 1, 1], [1.5, 0.5, 1], [1, 2], [3]];

// generative phrase over a chord list (one bar per chord): chord tones on strong beats, stepwise
// motion elsewhere, arch contour, long cadence note. Returns [[midi|null, beats], ...].
function genMelody(chords, beats, base, lo, hi, start, restP = 0.1) {
  const out = [];
  let m = start;
  chords.forEach((ch, b) => {
    const sc = scaleFor(base, ch), pool = [];
    for (let x = lo; x <= hi; x++) if (sc.has(x % 12)) pool.push(x);
    const ct = pool.filter((x) => ch.set.has(x % 12));
    const last = b === chords.length - 1, dir = b < chords.length / 2 ? 1 : -1;
    const rhy = last ? (beats === 3 ? pick([[3], [2, 1]]) : pick([[4], [3, 1], [2, 2]])) : pick(beats === 3 ? RHY3 : RHY4);
    let beat = 0;
    rhy.forEach((d, k) => {
      const strong = beat === 0 || (beats === 4 && beat === 2), fin = last && k === rhy.length - 1;
      if (!strong && !fin && chance(restP)) { out.push([null, d]); beat += d; return; }
      if (strong || fin) {
        const near = ct.filter((x) => Math.abs(x - m) <= (fin ? 7 : 5)), c = near.length ? near : ct;
        if (fin) { const roots = c.filter((x) => x % 12 === ch.pc); m = nearest(roots.length ? roots : c, m); } else m = pick(c);
      } else {
        const i = pool.indexOf(nearest(pool, m)), st = pick([1, 1, 1, 2, -1, 0]) * (chance(0.7) ? dir : -dir);
        m = pool[clamp(i + st, 0, pool.length - 1)];
      }
      out.push([m, d]);
      beat += d;
    });
  });
  return out;
}

// the title's main theme (D minor), one entry per progression 0 / 1
const MAIN = [
  [[69, 2], [74, 1], [76, 1], [77, 3], [76, 0.5], [74, 0.5], [72, 2], [69, 1], [72, 1], [74, 1.5], [72, 0.5], [67, 2]],
  [[69, 1], [74, 1], [77, 1.5], [76, 0.5], [74, 2], [70, 1], [74, 1], [77, 1.5], [79, 0.5], [77, 1], [74, 1], [76, 3], [73, 1]],
];

const ARP8 = [[0, 1, 2, 3, 4, 3, 2, 1], [0, 2, 1, 3, 2, 4, 3, 1], [0, null, 2, null, 4, null, 3, null], [0, 1, 2, null, 3, null, 2, null], [null, 0, 1, 2, null, 3, 4, 2], [0, 2, 4, 5, 4, 2, null, null]];
const ARP6 = [[null, 1, 2, 3, 2, 1], [null, 0, 2, 1, 3, 2], [null, 2, 1, 3, 2, 4], [null, 1, null, 2, null, 3], [null, 1, 2, 3, 4, 2]];

// war-drum layer on a 16th grid (velocities); os = ostinato semitone offsets from the chord's bass (null = rest)
const DRUMS = {
  march: {
    tk: [1, 0, 0, 0, 0, 0, 0, 0.45, 0.9, 0, 0, 0, 0, 0, 0.55, 0],
    tm: [0, 0, 0, 0, 0.55, 0, 0, 0, 0, 0, 0.4, 0, 0.65, 0, 0, 0],
    rm: [0, 0, 0.3, 0, 0, 0, 0.3, 0, 0, 0, 0.3, 0, 0, 0, 0.3, 0],
    os: [0, null, 0, null, 0, null, 12, null, 0, null, 0, null, 7, null, 0, null],
    os16: [0, 0, 12, 0, 0, 0, 12, 0, 0, 0, 12, 0, 0, 12, 7, 12],
    osAt: 0.45,
  },
  heavy: {
    tk: [1, 0, 0, 0, 0, 0, 0, 0, 0.8, 0, 0, 0, 0, 0, 0.45, 0],
    tm: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    rm: null,
    os: [0, null, null, null, 0, null, null, null, 0, null, null, null, 0, null, 1, null],
    tf: 85, osAt: 0.5,
  },
  // 3/4 on a twelve-cell bar: a frame-drum heartbeat (lub-dub on one), soft toms on two and three
  waltz: {
    tk: [1, 0, 0.6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    tm: [0, 0, 0, 0, 0.5, 0, 0, 0, 0.45, 0, 0, 0.3, 0, 0, 0, 0],
    rm: [0, 0, 0, 0, 0, 0, 0.3, 0, 0, 0, 0.3, 0, 0, 0, 0, 0],
    os: [0, null, null, null, 7, null, null, null, 12, null, null, null, null, null, null, null],
    tf: 72, osAt: 0.55,
  },
  // 6/8 on a twelve-cell bar (three beats of two): the weight on one and four (Karthax)
  six: {
    tk: [1, 0, 0, 0, 0, 0, 0.85, 0, 0, 0, 0.4, 0, 0, 0, 0, 0],
    tm: [0, 0, 0, 0, 0.45, 0, 0, 0, 0, 0, 0, 0.5, 0, 0, 0, 0],
    rm: [0, 0, 0.35, 0, 0, 0, 0, 0, 0.35, 0, 0, 0, 0, 0, 0, 0],
    os: [0, null, null, null, 0, null, 6, null, null, null, 6, null, null, null, null, null],
    tf: 78, osAt: 0.2,
  },
  boss: {
    tk: [1, 0, 0, 0.55, 0, 0, 0.8, 0, 0.95, 0, 0, 0.55, 0, 0, 0.7, 0.45],
    tm: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    rm: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0.35],
    os: [0, 0, 12, 0, 0, 0, 12, 0, 0, 0, 12, 0, 0, 12, 0, 7],
    osAt: 0,
  },
  // Act V, the Walking Tower: a heavy 6/8 on twelve cells, the weight on one and four, a rolling pick-up into each
  tower: {
    tk: [1, 0, 0, 0, 0.45, 0, 0.9, 0, 0, 0.5, 0, 0.6, 0, 0, 0, 0],
    tm: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.4, 0, 0, 0, 0, 0],
    rm: [0, 0, 0.4, 0, 0, 0, 0, 0, 0.4, 0, 0, 0, 0, 0, 0, 0],
    os: [0, null, 0, null, 12, null, 0, null, 0, null, 1, null, null, null, null, null],
    tf: 74, osAt: 0,
  },
};

const nv = (th, dest) => { const v = new Voice(th.g, dest || th.out, 1, 0, th); v.wetTo = th.rev; return v; };

function phrase(th, t, mel, spb, o) {
  const seq = [];
  let x = t;
  for (const [m, b] of mel) { const d = b * spb; if (m != null) seq.push([m + (o.tr || 0), x, d - 0.025]); x += d; }
  if (seq.length) INS.flute(nv(th), seq, o);
}

function drumStep(S, P) {
  const { th, lvl } = S;
  if (lvl < 0.04) return;
  // dt: grid cycles per bar (2 = double-time drums over a slow theme)
  const dt = th.def.dt || 1, per = (4 / th.def.sub) * dt, d16 = S.sd / per, root = bassNote(S.ch, 36);
  const os = lvl > 0.75 && P.os16 ? P.os16 : P.os, dest = th.int;
  for (let k = 0; k < per; k++) {
    const cell = S.i * per + k, s = cell % 16, t = S.t + k * d16 + rand(0, 0.006);
    const fill = S.bar % 4 === 3 && cell >= 16 * dt - 4;
    const tk = P.tk[s];
    if (tk && (tk >= 0.7 || lvl > 0.35)) INS.taiko(nv(th, dest), t, tk * 0.5, { f: P.tf || 110 });
    let tm = P.tm[s];
    if (fill && lvl > 0.55) tm = 0.3 + (s - 12) * 0.12;
    if (tm && lvl > 0.3) INS.tom(nv(th, dest), t, tm * 0.5, { f: s >= 12 ? 230 - (s - 12) * 25 : 190 });
    if (P.rm && P.rm[s] && lvl > 0.6) INS.rim(nv(th, dest), t, P.rm[s] * 0.8);
    if (os && os[s] != null && lvl > P.osAt) {
      let n = 1;
      while (n < 16 && os[(s + n) % 16] == null) n++;
      INS.ost(nv(th, dest), t, root + os[s], n * d16 * 0.85, 0.13);
    }
  }
}

// what the story tells the music: the First Autumn has come (weep, heart), how near the Heart Chamber is (0-1, the
// heartbeat's tempo), and the Lady's phase (her waltz gains brass)
// Act V: the tide (0-1 of high water, tide.js) and thin ice near her (0-1, ice.js); the forgetting (0-0.3: the chance a
// note of the lost melody falls silent); the dark near (0-1, a Breathing-hole); the shadow under her (0/1); a light lit
// in a boss fight (the Tower's, the Farthest Light's); the sky (0 green, 1 black, 2 true); a gust blowing (0/1); the
// Tower under the water (0/1); the Freeze closing over everything (0-1)
const MOOD = { autumn: false, near: 0, phase: 0, heat: 0, night: 0, seen: false, breath: 0, roar: 0, keeper: 0, answer: 0,
  tide: 0, ice: 0, forget: 0, skotos: 0, under: 0, lit: false, sky: 0, gust: 0, sub: 0, freeze: 0, bloom: 0, sear: 0, hold: 0,
  deep: 0, names: 0, blind: 0, form: 0, hearth: 0, race: 0, shade: 0, rest: 0, daze: 0, slide: 0, spring: 0 };
// what the story may set, and how far (Act IV: the Forge's heat runs from -1, cold, to 3; a keeper 1-3; a far fire 1-4).
// breath, roar, keeper and answer are moments: the theme playing takes them on its next step and clears them (Act V's:
// bloom, a sea-light lit; sear, the beam on the Skotos; hold, the held chord when someone answers)
// (Act VI's: deep, the black water's height; names, the names falling; blind, the Ketos's phase 3; form, the Shade's form;
// hearth, a moment: one of the First's hearths caught)
// (Act VII's: race, the Race's or the lake's level, 0 at 0.3 m to 1 at 1.2 m: the water figure's speed; shade, a cloud over
// her: a low-pass on the two zones' themes; rest, a boss sat down or given the word: everything stops but the rest motif;
// daze, Kallisto dazed: her drums drop out; slide, a moment: a slide's warning, answered by one low drum. hearth, here: a
// lookout lit, the hearth motif rising in major. sub, in Kelados's fight, a moment: a tremor's rumble. phase as ever)
// (Act XII's: spring, the act done, 1: birds and the flock's bells in the two zones' themes)
const MOOD_RANGE = { heat: [-1, 3], keeper: [0, 3], answer: [0, 4], breath: [0, 1], roar: [0, 1], tide: [0, 1], ice: [0, 1], forget: [0, 0.3], skotos: [0, 1], under: [0, 1], gust: [0, 1], sub: [0, 1], freeze: [0, 1], bloom: [0, 1], sear: [0, 1], hold: [0, 1], deep: [0, 1], names: [0, 1], blind: [0, 1], form: [0, 4], hearth: [0, 1], race: [0, 1], shade: [0, 1], rest: [0, 1], daze: [0, 1], slide: [0, 1], spring: [0, 1] };
const MOMENTS = ['breath', 'roar', 'keeper', 'answer', 'bloom', 'sear', 'hold', 'hearth', 'slide'];
const SUN_THEMES = new Set(['thaw', 'thawGreen', 'tarn', 'tarnGreen']);
const SEA_THEMES = new Set(['coast', 'farlight', 'tower', 'skotos', 'sealit', 'drained', 'ketos', 'bottom', 'shade', 'pherousa']);
// Act IV: the lantern's motif (A C B E, [midi, beats]); it resolves to D at the very end
const MOTIF = [[69, 1.5], [72, 0.5], [71, 1], [76, 2.5]];
function motif(th, t, beat, o = {}) {
  let x = t;
  const seq = MOTIF.map(([m, b]) => { const n = [m + (o.tr || 0), x, b * beat - 0.02]; x += b * beat; return n; });
  if (o.resolve) seq.push([74 + (o.tr || 0), x, beat * 3]);
  INS.flute(nv(th), seq, { vel: o.vel ?? 0.1, wet: o.wet ?? 0.6 });
}
// Act VI: the hearth motif, three low warm notes, a minor triad rising (G Bb D); at the relight its middle note rises to B
// and it turns major (o.major). On a soft horn (brass, dark) or a flute
const MOTIF6 = [[55, 1.5], [58, 1.0], [62, 3.0]];
function hearthMotif(th, t, beat, o = {}) {
  let x = t;
  const seq = MOTIF6.map(([m, b], i) => { const n = [m + (o.tr || 0) + (o.major && i === 1 ? 1 : 0), x, b * beat - 0.03]; x += b * beat; return n; });
  if (o.flute) INS.flute(nv(th), seq.map(([m, s, d]) => [m + 12, s, d]), { vel: o.vel ?? 0.09, wet: 0.6 });
  else for (const [m, s, d] of seq) INS.brass(nv(th), s, [m], d, { vel: o.vel ?? 0.16, att: 0.25, rel: 0.6, bright: o.bright ?? 700, wet: 0.55 });
  return x;
}
// the motif on a pure sine, alone in the dark
function sineLine(v, seq, vel) { for (const [m, s, d] of seq) tn(v, s, { f: mf(m), a: 0.12, pk: vel, d: d + 0.8 }); v.wet(0.7); }
// the Forge's breath in the music: an inhale swell over the 2 s telegraph, then the exhale's roar
function inhale(v, t, d) {
  const s = v.N('p', t, t + d + 0.2), bp = v.F('bandpass', 200, 1), e = v.G(0);
  bp.frequency.setValueAtTime(160, t); bp.frequency.exponentialRampToValueAtTime(1000, t + d);
  e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.32, t + d * 0.92); e.gain.linearRampToValueAtTime(0, t + d + 0.1);
  s.connect(bp); bp.connect(e); e.connect(v.out);
  v.wet(0.5);
}
function exhale(v, t) { roar(v, t, 46, 1.1, 0.3, 4); nb(v, t, { k: 'p', ft: 'lowpass', f: 2600, fe: 300, q: 0.8, a: 0.03, pk: 0.35, d: 1.1 }); v.wet(0.4); }
// a keeper's statue breaks: a breath of its old music (the crypt's bell, the halls' anvil, the Lady's harp)
function keeperMotif(th, t, k, bd) {
  if (k === 1) { INS.bell(nv(th), t, 48, { vel: 0.12, dec: 6, wet: 0.7 }); INS.choir(nv(th), t, [60, 63, 67], bd * 2, { vel: 0.16, att: 0.4, rel: 1.6, vowel: 'o', wet: 0.6 }); }
  else if (k === 2) { for (const d of [0, bd / 2]) metal(nv(th), t + d, 330, [1, 2.76, 5.4, 8.93], 1, 0.06); INS.choir(nv(th), t, [52, 55, 59], bd * 2, { vel: 0.16, att: 0.4, rel: 1.6, vowel: 'o', wet: 0.6 }); }
  else { [57, 60, 64, 69, 64, 60].forEach((m, i) => INS.pluck(nv(th), t + i * bd / 6, m, { vel: 0.1, dec: 1.2, bright: 5, saw: 0.2, wet: 0.5 })); INS.choir(nv(th), t, [64, 69, 72], bd * 2, { vel: 0.15, att: 0.5, rel: 1.8, vowel: 'a', wet: 0.6 }); }
}
// the Field of Ash: D phrygian under the falling ash, D major at dawn
const ASH_PROGS = [['Dm', 'Eb', 'Dm', 'C'], ['Dm', 'Bb', 'Eb', 'Dm'], ['Gm', 'Eb', 'Dm', 'Dm'], ['Dm', 'C', 'Bb', 'Eb']];
const ASH_DAWN = [['D', 'G', 'D', 'A'], ['Bm', 'G', 'D', 'A'], ['D', 'Em', 'G', 'D']];
// the title's theme, its first phrase turned to D major: what the village sings as the fires answer
const ANSWER = [[69, 2], [74, 1], [76, 1], [78, 3], [76, 0.5], [74, 0.5], [73, 2], [74, 2]];
const WEEP_PROGS = [['Am', 'F', 'C', 'G'], ['Am', 'Dm', 'F', 'E'], ['F', 'C', 'Dm', 'Am'], ['Am', 'G', 'F', 'E']];
const WEEP_AUT = [['Am', 'F', 'C', 'G'], ['F', 'C', 'G', 'A'], ['Am', 'Dm', 'F', 'E'], ['C', 'G', 'Am', 'A']];
// the Heartwood's heartbeat: a low, filtered thump
function thump(v, t, vel) {
  tn(v, t, { f: 62, fe: 34, sw: 0.14, a: 0.006, pk: vel, d: 0.32 });
  nb(v, t, { k: 'b', ft: 'lowpass', f: 160, q: 0.8, a: 0.005, pk: vel * 0.5, d: 0.18 });
}
// old wood under strain
function creak(v, t) {
  nb(v, t, { k: 'b', f: rand(380, 620), q: 4, a: rand(0.05, 0.15), pk: 0.12, d: rand(0.4, 0.8), am: [rand(14, 26), 0.85] });
  v.wet(0.6);
}
// a small bird, after the First Autumn
function bird(v, t) {
  const n = 2 + ((Math.random() * 3) | 0), f = rand(2800, 4200);
  for (let k = 0; k < n; k++) tn(v, t + k * rand(0.09, 0.14), { f: f * rand(0.95, 1.1), fe: f * rand(1.2, 1.5), sw: 0.06, a: 0.004, pk: 0.035, d: 0.07 });
  v.wet(0.7);
}
// ── Act V ──
// the sea-light motif: D A G D′ in a lighthouse's rhythm (long, short, short, long), all open fifths, a horn across water.
// Einar's fire, as the lantern's motif (A C B E) is Arna's: the two brothers' fires
const SEA_MOTIF = [[62, 1.5], [69, 0.5], [67, 0.5], [74, 2.5]];
function seaMotif(th, t, beat, o = {}) {
  let x = t;
  const seq = SEA_MOTIF.map(([m, b]) => { const n = [m + (o.tr || 0), x, b * beat - 0.03]; x += b * beat; return n; });
  if (o.brass) for (const [m, s, d] of seq) INS.brass(nv(th), s, [m - 12, m - 5], d, { vel: o.brass, att: 0.1, rel: 0.4, bright: o.bright ?? 1000, wet: 0.5 });
  if (o.vel !== 0) INS.flute(nv(th), seq.map(([m, s, d]) => [m + (o.oct ?? 0), s, d]), { vel: o.vel ?? 0.09, wet: o.wet ?? 0.65 });
  return x;
}
// the forgetting: while a name is lost the title's melody comes back on a low sine, and each note may fall silent
// (MOOD.forget is the chance); each Remember heals a note in ten, and her name the whole line
function forgetting(th, t, beat, pi = 0) {
  const seq = [];
  let x = t;
  for (const [m, b] of MAIN[pi & 1]) { const d = b * beat; if (!chance(MOOD.forget)) seq.push([m - 12, x, d * 0.9]); x += d; }
  sineLine(nv(th), seq, 0.065);
}
// the surf: one wave drawn in and let out over about 8 s, louder and brighter as the tide is higher (k 0-1); hush: the
// frozen sea's low hiss under the ice
function surf(v, t, d, k, hush) {
  const s = v.N(hush ? 'b' : 'p', t, t + d), lp = v.F('lowpass', 250, 0.7), e = v.G(0);
  const top = hush ? 380 : 600 + 1500 * k, pk = hush ? 0.05 : 0.07 + 0.11 * k;
  lp.frequency.setValueAtTime(220, t); lp.frequency.exponentialRampToValueAtTime(top, t + d * 0.42); lp.frequency.exponentialRampToValueAtTime(200, t + d);
  e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(pk, t + d * 0.42); e.gain.linearRampToValueAtTime(pk * 0.6, t + d * 0.55); e.gain.linearRampToValueAtTime(0, t + d);
  s.connect(lp); lp.connect(e); e.connect(v.out);
  if (!hush) { const s2 = v.N('w', t + d * 0.4, t + d * 0.85), hp = v.F('highpass', 3500, 0.7), e2 = v.G(0); spikes(e2.gain, t + d * 0.4, d * 0.42, 30, 0.012 + 0.03 * k, 0.03); s2.connect(hp); hp.connect(e2); e2.connect(v.out); }
  v.wet(0.35);
}
// a gull far off, under the true aurora
function gull(v, t) {
  for (let k = 0; k < 2; k++) vox(v, t + k * 0.3, { f: rand(820, 960), d: 0.26, c: [[0, 1.15], [0.06, 1.3], [0.26, 0.8]], vow: 'e', breath: 0.3, pk: 0.035, fg: 3, fs: 1.6, a: 0.02, hold: 0.3, n: 1 });
  v.wet(0.85);
}
// a cymbal swelling (the beam searing the Skotos)
function swell(v, t, d) {
  nb(v, t, { k: 'w', ft: 'highpass', f: 5200, q: 0.5, a: d, pk: 0.16, d: 0.9 });
  nb(v, t + d, { k: 'w', ft: 'bandpass', f: 6500, q: 0.4, a: 0.002, pk: 0.12, d: 1.6 });
  v.wet(0.6);
}
// the coast: D dorian under the green sky and the black; D major under the true aurora. The Farthest Light: E aeolian, E
// major lit. The Skotos: E phrygian, E major at the relight (bare fifths where the two motifs sound together)
const COAST_PROGS = [['Dm', 'C', 'Dm', 'Am'], ['Dm', 'G', 'Dm', 'C'], ['F', 'C', 'G', 'Dm'], ['Dm', 'Am', 'G', 'Dm'], ['Am', 'Dm', 'C', 'Dm']];
const COAST_LIT = [['D', 'A', 'G', 'D'], ['Bm', 'G', 'D', 'A'], ['D', 'G', 'Em', 'D'], ['G', 'D', 'A', 'D']];
const FAR_PROGS = [['Em', 'C', 'Em', 'D'], ['Em', 'Am', 'C', 'Bm'], ['C', 'G', 'D', 'Em'], ['Em', 'D', 'C', 'Em']];
const FAR_LIT = [['E', 'A', 'E', 'B'], ['C#m', 'A', 'E', 'B'], ['E', 'B', 'A', 'E']];
const SKOTOS_PROGS = [['Em', 'F', 'Em', 'Dm'], ['Em', 'C', 'F', 'Em'], ['Am', 'F', 'Em', 'Em'], ['Em', 'Dm', 'C', 'F']];
const SKOTOS_LIT = [['E5', 'A', 'E5', 'B'], ['E5', 'C#m', 'A', 'B'], ['E5', 'A', 'B', 'E']];
// the cracked bell of the Tower's sea-light: a bell with a metal partial out of true
function crackedBell(v, t, m, vel) { INS.bell(v, t, m, { vel, dec: 5 }); metal(v, t, mf(m) * 1.01, [2.07, 3.41, 5.2], 2.2, vel * 0.6); v.wet(0.7); }

// Theme definitions. bar(S) runs on each bar's first step, step(S) on every step.
// S: { g, th, d, t, i (step in bar), sd (step s), bd (bar s), cd (chord s), bar, ch (chord), nc (new chord), lvl }
// ---------- Act VII: the first act in daylight ----------
// the rest motif: Act VI's hearth motif falling (D, B♭, G), a thing lying down, on a soft horn. mk() returns the voice
const REST = [[62, 1.5], [58, 1.0], [55, 3.0]];
function restMotif(mk, t, beat, o = {}) {
  let x = t;
  for (const [m, b] of REST) { INS.brass(mk(), x, [m + (o.tr || 0)], b * beat - 0.03, { vel: o.vel ?? 0.17, att: 0.25, rel: 0.7, bright: o.bright ?? 650, wet: o.wet ?? 0.55 }); x += b * beat; }
  return x;
}
// the water figure: a running arpeggio in six, three notes up and three down, on plucked strings. Its speed follows the
// water (MOOD.race): a note every `stride` cells, from every cell in spate to every fourth when the river is low
const WATER = [0, 1, 2, 3, 2, 1];
const raceStride = (r) => (r > 0.83 ? 1 : r > 0.5 ? 2 : r > 0.17 ? 3 : 4);
function water(S, lo, hi, stride, vel, o = {}) {
  const th = S.th, st = th.st, n = th.step - 1;
  if (n % stride) return;
  const k = (n / stride) % 6;
  if (k === 0 || st.wch !== S.ch) { st.wt = tones(S.ch, lo, hi); st.wch = S.ch; }
  INS.pluck(nv(th), S.t + rand(0, 0.008), st.wt[Math.min(WATER[k], st.wt.length - 1)], { vel: vel * rand(0.85, 1.1) * (k === 0 ? 1.25 : 1), dec: o.dec ?? 0.9, bright: o.bright ?? 6, saw: o.saw ?? 0.3, wet: o.wet ?? 0.35 });
}
// a shepherd's frame drum: the low stroke in its middle, or (hi) the fingers on its edge
function handDrum(v, t, vel, hi) {
  if (hi) { tn(v, t, { w: 'triangle', f: jit(310, 0.03), fe: 240, sw: 0.05, a: 0.001, pk: vel, d: 0.09 }); nb(v, t, { k: 'w', f: 1800, q: 1.2, a: 0.001, pk: vel * 0.5, d: 0.04 }); }
  else { tn(v, t, { f: jit(120, 0.03), fe: 72, sw: 0.12, a: 0.002, pk: vel, d: 0.32 }); nb(v, t, { k: 'p', ft: 'lowpass', f: 700, q: 0.8, a: 0.001, pk: vel * 0.35, d: 0.07 }); }
}
// the summit's wind: one long breath of it, rising and falling; the theme overlaps them
function wind7(v, t, d, vel) {
  const s = v.N('p', t, t + d + 0.1), bp = v.F('bandpass', 600, 1.2), e = v.G(0);
  bp.frequency.setValueAtTime(rand(450, 700), t); bp.frequency.linearRampToValueAtTime(rand(800, 1300), t + d * rand(0.4, 0.6)); bp.frequency.linearRampToValueAtTime(rand(450, 700), t + d);
  e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(vel, t + d * 0.45); e.gain.linearRampToValueAtTime(0, t + d);
  s.connect(bp); bp.connect(e); e.connect(v.out);
  v.wet(0.4);
}
// one struck note, glassy, with a long tail
function glass(v, t, m, vel) { INS.bell(v, t, m, { vel, dec: 3.5 }); tn(v, t, { f: mf(m), a: 0.002, pk: vel * 0.8, d: 2.6 }); v.wet(0.9); }
// a stone struck (Kelados's bar line): the weight of it, the knock, a little ring
function stoneHit(v, t, vel) {
  tn(v, t, { f: 82, fe: 40, sw: 0.25, a: 0.003, pk: vel, d: 1.1 });
  tn(v, t, { w: 'triangle', f: 196, fe: 150, sw: 0.08, a: 0.001, pk: vel * 0.45, d: 0.22 });
  nb(v, t, { k: 'p', f: 850, q: 1.5, a: 0.001, pk: vel * 0.6, d: 0.07 });
  metal(v, t, 523, [1, 2.32, 3.9], 0.5, vel * 0.08);
  v.wet(0.45);
}
// a tremor in the music: the sub's rumble
function rumble7(v, t) {
  tn(v, t, { f: 46, fe: 30, sw: 1.2, a: 0.05, pk: 0.5, d: 1.7 });
  nb(v, t, { k: 'b', ft: 'lowpass', f: 120, q: 0.8, a: 0.08, pk: 0.6, d: 1.6, am: [rand(8, 11), 0.6] });
}
// the Meltwaters' tune (G Lydian, four bars of six, [midi, eighths]): the flute carries it once the land is green
const THAW_TUNE = [[74, 2], [79, 1], [81, 2], [83, 1], [85, 1], [83, 1], [81, 1], [83, 3], [86, 2], [83, 1], [81, 2], [78, 1], [79, 6]];
const THAW_PROGS = [['G', 'A', 'G', 'D'], ['G', 'Bm', 'A', 'G'], ['Em', 'A', 'D', 'G'], ['G', 'D', 'A', 'G']];
// the lantern motif in major, in G (G B A D)
const MOTIF7 = [[79, 1.5], [83, 0.5], [81, 1], [86, 2.5]];
// the Meltwaters: 6/8 at 104 bpm (two beats of six cells), G Lydian. Plucked strings and a hand drum over the water
// figure; a wooden flute answers every eight bars. In a fight the drum doubles and a low string ostinato enters on the
// root. When a weir opens (MOOD.race falls) the figure slows by a step and the lantern motif sounds once, in major. A
// lookout lit (MOOD.hearth): the hearth motif rising with the major third. No drone.
// green (the variant, after the act): 88 bpm, the water figure at rest, the flute carrying the tune
function thawDef(green) {
  return {
    bpm: green ? 88 : 104, beats: 2, sub: 6, bpc: 2, gain: green ? 1.2 : 1.1, order: [0], scale: [7, 9, 11, 1, 2, 4, 6], progs: THAW_PROGS,
    bar(S) {
      const { th, t, bd, ch, sd } = S, st = th.st;
      if (S.nc) {
        st.pv = voicing(ch, 55, 72, st.pv, 4);
        st.pv.forEach((m, k) => INS.pluck(nv(th), t + k * 0.035, m, { vel: 0.13, dec: 2.6, bright: 5, saw: 0.3, wet: 0.35 }));
      }
      INS.pluck(nv(th), t, bassNote(ch, 43) + (S.nc ? 0 : 7), { vel: 0.22, dec: 1.8, bright: 3, saw: 0.35 });
      if (green) {
        if (S.bar % 8 === 0) phrase(th, t, THAW_TUNE, sd * 2, { vel: 0.11, wet: 0.5 });
        else if (S.bar % 8 === 4 && th.prog) phrase(th, t, genMelody([2, 2, 3, 3].map((k) => chordOf(th.prog[k])), 3, S.d.scale, 71, 88, 79, 0.1), bd / 3, { vel: 0.1, wet: 0.5 });
      } else {
        if (S.bar % 8 === 6) phrase(th, t, genMelody([ch, ch], 3, S.d.scale, 71, 88, 79, 0.1), bd / 3, { vel: 0.1, wet: 0.5 });
        const race = MOOD.race;
        if (st.race != null && race < st.race - 0.15) { let x = t + bd * 0.5; INS.flute(nv(th), MOTIF7.map(([m, b]) => { const n = [m, x, b * sd * 3 - 0.02]; x += b * sd * 3; return n; }), { vel: 0.12, wet: 0.6 }); }
        st.race = race;
      }
      if (MOOD.hearth) { MOOD.hearth = 0; hearthMotif(th, t, sd * 3, { major: true, vel: 0.16, bright: 900 }); }
    },
    step(S) {
      const { th, i, lvl, t } = S;
      water(S, 62, 81, green ? 4 : raceStride(MOOD.race), green ? 0.07 : 0.085);
      const k = green ? 0.6 : 1;
      if (i === 0) handDrum(nv(th), t, 0.32 * k); else if (i === 6) handDrum(nv(th), t, 0.24 * k);
      else if (i === 4 || i === 10) handDrum(nv(th), t, 0.13 * k, true);
      if (lvl > 0.3) {
        if (i === 3 || i === 9) handDrum(nv(th), t, 0.24 * lvl);
        if (i === 2 || i === 8 || i === 11) handDrum(nv(th), t, 0.12 * lvl, true);
        if (i % 2 === 0) INS.ost(nv(th), t, i === 10 ? 50 : 43, S.sd * 1.6, 0.1 * lvl, { br: 6 });
      }
    },
  };
}
// the Hanging Lake: 60 bpm, no beat, A Lydian. High, sparse and glassy: single struck notes with long tails over wind.
// Under a cloud a low-pass closes on the whole theme (MOOD.shade, applyMood). A slide's warning (MOOD.slide) is answered
// by one low drum. A lookout lit: the hearth motif rising in major. In a fight a low string on the root and a far drum.
// green (after the act): the Meltwaters' tune a fifth higher (D Lydian) over the same wind
function tarnDef(green) {
  return {
    bpm: 60, beats: 4, sub: 2, bpc: 2, gain: green ? 1.5 : 2.3, scale: green ? [2, 4, 6, 8, 9, 11, 1] : [9, 11, 1, 3, 4, 6, 8],
    progs: green ? [['D', 'E', 'D', 'A'], ['D', 'F#m', 'E', 'D'], ['A', 'E', 'D', 'D']] : [['A', 'B', 'A', 'E'], ['A', 'F#m', 'B', 'A'], ['E', 'B', 'A', 'A']],
    bar(S) {
      const { th, t, bd, ch, sd } = S, st = th.st;
      if (t >= (st.wind ??= t)) { const d = rand(7, 10); wind7(nv(th), t, d, green ? 0.75 : 0.65); st.wind = t + d * 0.5; }
      if (S.nc) { const r = bassNote(ch, 57); INS.bell(nv(th), t, r, { vel: 0.07, dec: 6, wet: 0.8 }); tn(nv(th), t, { f: mf(r - 12), a: 0.02, pk: 0.1, d: 5 }); }
      if (green && S.bar % 8 === 0) phrase(th, t + bd * 0.5, THAW_TUNE, sd * 0.75, { vel: 0.09, wet: 0.7, tr: -5 });
      if (MOOD.hearth) { MOOD.hearth = 0; hearthMotif(th, t, sd * 2, { major: true, vel: 0.15, bright: 900, tr: green ? 7 : 2 }); }
    },
    step(S) {
      const { th, t, lvl } = S;
      if (MOOD.slide) { MOOD.slide = 0; INS.taiko(nv(th), t + 0.6, 0.7, { f: 58, f1: 34, dec: 1.8 }); }
      if (chance(green ? 0.14 : 0.22)) {
        const m = pick(chance(0.7) ? tones(S.ch, 76, 95) : scaleTones(S.d.scale, 76, 95));
        glass(nv(th), t, m, rand(0.05, 0.08));
        if (chance(0.3)) glass(nv(th), t + S.sd * 3, m, 0.025);
      }
      if (lvl > 0.3 && S.i % 4 === 0) INS.ost(nv(th), t, bassNote(S.ch, 45), S.sd * 3, 0.08 * lvl, { br: 5 });
      if (lvl > 0.5 && S.i === 0 && S.bar % 2 === 0) INS.taiko(nv(th), t, 0.35 * lvl, { f: 66, dec: 1.2 });
    },
  };
}
// Kallisto's hand drums on a sixteenth grid (velocities): the low stroke and the edge
const KD_LO = [1, 0, 0, 0.5, 0, 0, 0.8, 0, 0.9, 0, 0, 0.5, 0, 0, 0.7, 0];
const KD_HI = [0, 0, 0.5, 0, 1, 0, 0, 0.5, 0, 0, 0.6, 0, 1, 0.4, 0, 0.6];

// ── Act XI: the Bridge (contract §3-4, §9-10, §12) ──
// a reed: the Reedbeds' cane pipe (the plain's «μαντούρα»), or with o.zurna the masons' shawm. One breath for the whole
// phrase as the flute's, but a square's hollow odd partials through a low-pass that follows the note, a nasal hump, the
// breath in it, and a little glide up into the phrase; the shawm brighter, driven, its vibrato quicker.
// seq: [[midi, start, dur], ...] absolute times
function reed11(v, seq, o = {}) {
  if (!seq.length) return;
  const z = !!o.zurna, vel = (o.vel ?? 0.1) * 2, t = seq[0][1], last = seq[seq.length - 1], end = last[1] + last[2] + 0.6, f0 = mf(seq[0][0]), lpk = z ? 9 : 4.5;
  const a = v.O(z ? 'sawtooth' : 'square', f0, t, end), b = v.O(z ? 'square' : 'sawtooth', f0 * 1.003, t, end);
  const lfo = v.O('sine', z ? rand(6, 6.8) : rand(4.6, 5.4), t, end), lg = v.G(0);
  lfo.connect(lg); lg.connect(a.detune); lg.connect(b.detune);
  const ag = v.G(0.6), bg = v.G(z ? 0.4 : 0.18), lp = v.F('lowpass', f0 * lpk, 0.8), bp = v.F('bandpass', z ? 1700 : 1250, z ? 1.2 : 1.8), dg = v.G(z ? 0.5 : 0.7), ng = v.G(z ? 0.9 : 0.5), sum = v.G(1), e = v.G(0);
  a.connect(ag); b.connect(bg); ag.connect(lp); bg.connect(lp); lp.connect(dg); dg.connect(sum); lp.connect(bp); bp.connect(ng); ng.connect(sum);
  const nz = v.N('p', t, end), nbp = v.F('bandpass', f0 * 2, 2), nzg = v.G(z ? 0.04 : 0.09);
  nz.connect(nbp); nbp.connect(nzg); nzg.connect(sum);
  if (z) { const w = v.W(2.2), pre = v.G(0.6); sum.connect(w); w.connect(pre); pre.connect(e); } else sum.connect(e);
  e.gain.setValueAtTime(0, t);
  a.frequency.setValueAtTime(f0 * 0.96, t); a.frequency.setTargetAtTime(f0, t, 0.04);
  b.frequency.setValueAtTime(f0 * 0.963, t); b.frequency.setTargetAtTime(f0 * 1.003, t, 0.04);
  let pe = -1;
  for (let i = 0; i < seq.length; i++) {
    const [m, s, d] = seq[i], f = mf(m), leg = s - pe < 0.06;
    if (i) {
      if (leg) { a.frequency.setTargetAtTime(f, s - 0.012, 0.018); b.frequency.setTargetAtTime(f * 1.003, s - 0.012, 0.018); }
      else { a.frequency.setValueAtTime(f, s); b.frequency.setValueAtTime(f * 1.003, s); }
    }
    lp.frequency.setValueAtTime(f * lpk, s); nbp.frequency.setValueAtTime(f * 2, s);
    e.gain.setTargetAtTime(vel, s, leg ? 0.025 : z ? 0.02 : 0.04);
    lg.gain.setValueAtTime(0, s); lg.gain.linearRampToValueAtTime(d > 0.5 ? (z ? 14 : 18) : 4, s + Math.min(d, 0.6));
    const next = seq[i + 1], ne = s + d;
    if (next && next[1] - ne < 0.06) e.gain.setTargetAtTime(vel * 0.8, ne - 0.04, 0.02);
    else e.gain.setTargetAtTime(0, ne - 0.02, 0.07);
    pe = ne;
  }
  e.connect(o.to || v.out);
  if (o.wet) v.wet(o.wet);
}
// the lyra on the Bridge: a bowed string through its body's three hollows, the bow's rasp, a finger's vibrato growing
// into the long notes and a slide between the bound ones; with o.drone its open string sounding under the whole phrase
function lyra11(v, seq, o = {}) {
  if (!seq.length) return;
  const vel = (o.vel ?? 0.1) * 2, t = seq[0][1], last = seq[seq.length - 1], end = last[1] + last[2] + 0.6, f0 = mf(seq[0][0]);
  const a = v.O('sawtooth', f0, t, end), b = v.O('sawtooth', f0 * 1.004, t, end);
  const lfo = v.O('sine', rand(5.4, 6.2), t, end), lg = v.G(0);
  lfo.connect(lg); lg.connect(a.detune); lg.connect(b.detune);
  const sum = v.G(1), lp = v.F('lowpass', 3400, 0.7), e = v.G(0);
  a.connect(sum); b.connect(sum);
  for (const [f, q, g] of [[290, 1.4, 0.9], [980, 1.8, 0.6], [2500, 2.2, 0.35]]) { const bp = v.F('bandpass', f, q), gg = v.G(g); sum.connect(bp); bp.connect(gg); gg.connect(lp); }
  const dg = v.G(0.22); sum.connect(dg); dg.connect(lp);
  const nz = v.N('w', t, end), nbp = v.F('bandpass', 2600, 1.2), ng = v.G(0.05);
  nz.connect(nbp); nbp.connect(ng); ng.connect(lp);
  if (o.drone != null) { const dr = v.O('sawtooth', mf(o.drone), t, end), drg = v.G(0.35); dr.connect(drg); drg.connect(sum); }
  e.gain.setValueAtTime(0, t);
  let pe = -1;
  for (let i = 0; i < seq.length; i++) {
    const [m, s, d] = seq[i], f = mf(m), leg = s - pe < 0.06;
    if (leg) { a.frequency.setTargetAtTime(f, s - 0.03, 0.045); b.frequency.setTargetAtTime(f * 1.004, s - 0.03, 0.045); }
    else { a.frequency.setValueAtTime(f, s); b.frequency.setValueAtTime(f * 1.004, s); }
    e.gain.setTargetAtTime(vel, s, leg ? 0.05 : 0.08);
    lg.gain.setValueAtTime(0, s); lg.gain.linearRampToValueAtTime(d > 0.6 ? 24 : 6, s + Math.min(d, 0.8));
    const next = seq[i + 1], ne = s + d;
    if (next && next[1] - ne < 0.06) e.gain.setTargetAtTime(vel * 0.75, ne - 0.06, 0.03);
    else e.gain.setTargetAtTime(0, ne - 0.02, 0.12);
    pe = ne;
  }
  lp.connect(e); e.connect(o.to || v.out);
  if (o.wet) v.wet(o.wet);
}
// a phrase ([[midi|null, beats], ...]) played on one of the act's lines (reed11, lyra11); returns where it ends
function line11(th, t, mel, spb, play, o) {
  const seq = [];
  let x = t;
  for (const [m, b] of mel) { const d = b * spb; if (m != null) seq.push([m + (o.tr || 0), x, d - 0.03]); x += d; }
  if (seq.length) play(nv(th), seq, o);
  return x;
}
// the Reedbeds' pipe, free (no beat under it): three to seven notes walking by step over the chord and coming down to rest
// on E, B or G; going down to E it takes the plain's Ousak turn (F for F♯); a quick turn from above before a long note.
// Returns the time it ends
function pipeLine11(th, t, ch, scale) {
  const pool = scaleTones(scale, 62, 81), seq = [], n = 3 + ((Math.random() * 5) | 0), st0 = pool.filter((m) => m >= 66 && m <= 76 && ch.set.has(m % 12));
  let j = pool.indexOf(st0.length ? pick(st0) : 71), x = t;
  for (let k = 0; k < n; k++) {
    if (k === n - 1) { let b = j, bd = 99; pool.forEach((m, q) => { if ((m % 12 === 4 || m % 12 === 7 || m % 12 === 11) && Math.abs(q - j) < bd) { bd = Math.abs(q - j); b = q; } }); j = b; }
    else if (k) j = clamp(j + pick(k > n / 2 ? [-1, -1, -2, 1, 0] : [1, 1, 2, -1, -1]), 0, pool.length - 1);
    const d = k === n - 1 ? rand(1.8, 2.8) : pick([0.4, 0.55, 0.7, 0.9, 1.2]) * (k ? 1 : 1.3);
    seq.push([pool[j], x, d - 0.03]); x += d;
  }
  for (let k = 0; k + 1 < seq.length; k++) if (seq[k][0] % 12 === 6 && seq[k + 1][0] === seq[k][0] - 2) seq[k][0] -= 1;
  const out = [];
  for (const [m, s, d] of seq) { if (d > 0.85 && chance(0.45)) out.push([pool.find((q) => q > m) ?? m + 2, s, 0.07], [m, s + 0.08, d - 0.08]); else out.push([m, s, d]); }
  reed11(nv(th), out, { vel: 0.1, wet: 0.55 });
  return x;
}
// the reed drone under the pipe: a cane's long note on E and its fifth, hollow squares beating slowly in a dark filter
function reedDrone11(v, t, m, dur, vel) {
  const e = v.G(0), lp = v.F('lowpass', 520, 0.7), end = asr(e.gain, t, 2.2, vel, t + dur, 2.5) + 0.05;
  for (const [mm, g, det] of [[m, 1, 0], [m, 0.7, 7], [m + 7, 0.45, -4]]) { const os = v.O('square', mf(mm), t, end), gg = v.G(g); os.detune.value = det; os.connect(gg); gg.connect(lp); }
  const lfo = v.O('sine', rand(0.08, 0.14), t, end), lgn = v.G(140);
  lfo.connect(lgn); lgn.connect(lp.frequency); lp.connect(e); e.connect(v.out);
  v.wet(0.35);
}
// the water lapping at the bank: a small wave in and out, and its lip clucking on the stones as it draws back
function lap11(v, t, d, vel) {
  const s = v.N('p', t, t + d + 0.1), lp = v.F('lowpass', 300, 0.7), e = v.G(0);
  lp.frequency.setValueAtTime(260, t); lp.frequency.exponentialRampToValueAtTime(rand(700, 1100), t + d * 0.35); lp.frequency.exponentialRampToValueAtTime(240, t + d);
  e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(vel, t + d * 0.35); e.gain.linearRampToValueAtTime(0, t + d);
  s.connect(lp); lp.connect(e); e.connect(v.out);
  for (let k = 0; k < 3; k++) { const x = t + d * rand(0.4, 0.9), f = rand(300, 600); tn(v, x, { f, fe: f * 1.8, sw: 0.04, a: 0.004, pk: vel * rand(0.4, 0.8), d: 0.06, lp: 1800 }); }
  v.wet(0.4);
}
// the evening on the bank: a cricket's two to four chirps; a frog's croak, two or three
function cricket11(v, t, vel) {
  const f = rand(4300, 4900), n = 2 + ((Math.random() * 3) | 0);
  for (let k = 0; k < n; k++) { const x = t + k * rand(0.28, 0.34); for (let j = 0; j < 4; j++) tn(v, x + j * 0.022, { f: f * rand(0.995, 1.005), a: 0.002, pk: vel, d: 0.012 }); }
  v.wet(0.6);
}
function frog11(v, t, vel) {
  const n = 2 + ((Math.random() * 2) | 0), f = rand(130, 170);
  for (let k = 0; k < n; k++) vox(v, t + k * rand(0.2, 0.26), { f, d: 0.15, c: [[0, 1], [0.15, 0.88]], vow: 'o', growl: [rand(38, 48), 0.85], pk: vel, fg: 2.5, a: 0.01, hold: 0.4, n: 1 });
  v.wet(0.5);
}
// the river at night (the flood under the Bridge; the Stoicheio's breath under the pool): a long swell of low water,
// its filter opening to `top` and closing
function river11(v, t, d, vel, top) {
  const s = v.N('b', t, t + d + 0.1), lp = v.F('lowpass', 220, 0.7), e = v.G(0);
  lp.frequency.setValueAtTime(rand(190, 240), t); lp.frequency.linearRampToValueAtTime(top * rand(0.8, 1.1), t + d * rand(0.4, 0.55)); lp.frequency.linearRampToValueAtTime(rand(190, 240), t + d);
  e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(vel, t + d * 0.45); e.gain.linearRampToValueAtTime(0, t + d);
  s.connect(lp); lp.connect(e); e.connect(v.out);
  v.wet(0.3);
}
// a slow low drum like water against stone: a hand's soft stroke, the thump of the water, its slosh after (deep: the
// Stoicheio's, lower and longer)
function waterDrum11(v, t, vel, deep) {
  const f = jit(deep ? 52 : 64, 0.03);
  tn(v, t, { f, fe: f * 0.62, sw: 0.4, a: 0.012, pk: vel, d: deep ? 1.6 : 1.1 });
  nb(v, t, { k: 'b', ft: 'lowpass', f: 380, fe: 150, q: 0.8, a: 0.02, pk: vel * 0.6, d: 0.5 });
  nb(v, t + 0.03, { k: 'p', f: 900, fe: 420, q: 0.9, a: 0.05, pk: vel * 0.22, d: 0.6 });
  v.wet(0.35);
}
// the mason's hammer on the chisel in the stone: the iron's click, the knock, the chisel ringing, the weight going in
function hammer11(v, t, vel) {
  metal(v, t, jit(2350, 0.02), [1, 1.53, 2.31, 3.02], 0.18, vel * 0.14);
  tn(v, t, { w: 'triangle', f: jit(820, 0.04), fe: 420, sw: 0.03, a: 0.001, pk: vel * 0.32, d: 0.08 });
  nb(v, t, { k: 'w', ft: 'highpass', f: 2600, q: 0.7, a: 0.0005, pk: vel * 0.18, d: 0.02 });
  tn(v, t, { f: 120, fe: 70, sw: 0.1, a: 0.003, pk: vel * 0.5, d: 0.3 });
  nb(v, t + 0.01, { k: 'p', f: 1300, q: 1.4, a: 0.002, pk: vel * 0.2, d: 0.1 });
  v.wet(0.3);
}
// the masons' work song, its call (7/8 as 2 + 2 + 3, [midi, eighths]): E F E D | C♯ D B♭ A, and higher in his last phase
const CALL11 = [[76, 2], [77, 1], [76, 1], [74, 3], [73, 2], [74, 2], [70, 1], [69, 2]];
const CALL11B = [[81, 2], [82, 1], [81, 1], [79, 3], [77, 2], [76, 2], [74, 1], [73, 2]];

// ── Act XII: the Bells (docs/act12-contract.md §12) ──
// a music box under the snow: one steel tooth plucked, its glassy edge, a long soft tail
function box12(v, t, m, vel) { const f = mf(m); tn(v, t, { f, a: 0.001, pk: vel, d: 1.4 }); tn(v, t, { f: f * 3.01, a: 0.001, pk: vel * 0.26, d: 0.4 }); tn(v, t, { f: f * 6.2, a: 0.001, pk: vel * 0.1, d: 0.1 }); v.wet(0.75); }
// the Swallow Song, the children's of the first of March: eight bars of 5/8, A with its seventh flat, [midi, eighths]
const SWALLOW12 = [[81, 3], [83, 2], [85, 3], [83, 2], [81, 2], [79, 1], [78, 2], [76, 5], [78, 3], [79, 2], [81, 2], [79, 1], [78, 2], [76, 2], [74, 1], [71, 2], [69, 5]];
// the lullaby Winter sings the world: eight bars of 6/8, F major, [midi, eighths]; his own fight has it in the minor, great and slow
const LULL12 = [[72, 2], [74, 1], [72, 3], [69, 2], [70, 1], [69, 3], [67, 2], [69, 1], [70, 2], [69, 1], [67, 6], [72, 2], [74, 1], [76, 2], [74, 1], [72, 3], [69, 3], [70, 2], [69, 1], [67, 2], [64, 1], [65, 6]];
const dark12 = (m) => (m % 12 === 9 || m % 12 === 2 || m === 76 ? m - 1 : m);
// the Bear's dance: four bars of 9/8 (2 + 2 + 2 + 3), E Hijaz
const DANCE12 = [[76, 2], [77, 2], [80, 2], [81, 1], [80, 1], [77, 1], [76, 2], [77, 1], [76, 1], [74, 2], [76, 3], [80, 2], [81, 2], [83, 2], [84, 1], [83, 1], [81, 1], [80, 2], [77, 2], [76, 2], [76, 3]];
// a tune of [midi, steps] played note by note on one instrument: play(voice, time, midi, seconds)
function tune12(th, t, mel, sd, play) { let x = t; for (const [m, b] of mel) { play(nv(th), x, m, b * sd); x += b * sd; } return x; }

const THEMES = {
  title: {
    bpm: 60, beats: 4, sub: 2, gain: 0.85, order: [0, 1], scale: [2, 4, 5, 7, 9, 10, 0],
    progs: [['Dm', 'Bb', 'F', 'C'], ['Dm', 'Gm', 'Bb', 'A'], ['Dm', 'Bb', 'Gm', 'A'], ['Bb', 'F', 'C', 'Dm'], ['Gm', 'Dm', 'Bb', 'A'], ['Dm', 'C', 'Bb', 'A']],
    bar(S) {
      const { th, t, bd, ch } = S, st = th.st;
      st.pv = voicing(ch, 55, 72, st.pv, 4);
      INS.strings(nv(th), t, st.pv, bd + 0.3, { vel: 0.3, att: 1.3, rel: 2.4, cut: rand(800, 1300), wet: 0.2 });
      INS.strings(nv(th), t, [bassNote(ch, 38)], bd + 0.2, { vel: 0.16, att: 0.8, rel: 2, cut: 420 });
      if (S.bar % 8 === 0) INS.drone(nv(th), t, 38, bd * 8 + 1, { vel: 0.1 });
      if (th.cycle % 2 === 1) {
        st.cv = voicing(ch, 57, 70, st.cv, 3);
        INS.choir(nv(th), t, st.cv, bd, { vel: 0.17, att: 1.5, rel: 2.2, wet: 0.5 });
      }
      if (S.nc && th.ci === 0) {
        const mel = th.pi < 2 && th.cycle % 4 < 2 ? MAIN[th.pi]
          : chance(0.65) ? genMelody(th.prog.map(chordOf), 4, S.d.scale, 64, 81, 72) : null;
        if (mel) phrase(th, t, mel, S.sd * S.d.sub, { vel: 0.11, wet: 0.45 });
      }
    },
    step(S) {
      const { th, i } = S, st = th.st;
      if (i === 0) { st.arp = pick(ARP8); st.at = tones(S.ch, 62, 84); }
      const k = st.arp[i];
      if (k == null || (th.cycle === 0 && chance(0.45))) return;
      INS.pluck(nv(th), S.t + rand(0, 0.01), st.at[Math.min(k, st.at.length - 1)], { vel: rand(0.1, 0.14), dec: 2.2, bright: 4, saw: 0.15, wet: 0.5 });
    },
  },

  town: {
    bpm: 72, beats: 3, sub: 2, order: [0], scale: [0, 2, 4, 5, 7, 9, 11],
    progs: [['Dm', 'C', 'G', 'Dm'], ['Am', 'F', 'G', 'Am'], ['Dm', 'F', 'C', 'G'], ['Am', 'G', 'F', 'Em'], ['F', 'C', 'Dm', 'Am'], ['Dm', 'Am', 'C', 'Dm']],
    bar(S) {
      const { th, t, bd, ch } = S, st = th.st;
      st.pv = voicing(ch, 53, 69, st.pv, 3);
      INS.strings(nv(th), t, st.pv, bd + 0.2, { vel: 0.17, att: 0.9, rel: 1.8, cut: 760 });
      INS.pluck(nv(th), t, bassNote(ch, 38), { vel: 0.22, dec: 2.2, bright: 3, saw: 0.35 });
      if (S.nc && th.ci === 0 && chance(0.7)) {
        phrase(th, t, genMelody(th.prog.map(chordOf), 3, S.d.scale, 67, 81, 74), S.sd * S.d.sub, { vel: 0.1, wet: 0.35 });
      }
      if (chance(0.06)) INS.bell(nv(th), t + rand(0.5, 1.5), pick([81, 86, 88]), { vel: 0.035, dec: 4, wet: 0.8 });
    },
    step(S) {
      const { th, i } = S, st = th.st;
      if (i === 0) { st.arp = pick(ARP6); st.at = tones(S.ch, 55, 76); }
      const k = st.arp[i];
      if (k != null) INS.pluck(nv(th), S.t + rand(0, 0.012), st.at[Math.min(k, st.at.length - 1)], { vel: rand(0.1, 0.13), dec: 1.3, bright: 7, saw: 0.5, wet: 0.2 });
    },
  },

  forest: {
    bpm: 66, beats: 4, sub: 2, bpc: 2, gain: 1.35, drums: 'march', dt: 2, scale: [4, 5, 7, 9, 11, 0, 2],
    progs: [['Em', 'F', 'Em', 'C'], ['Em', 'Am', 'F', 'Em'], ['Em', 'C', 'D', 'B'], ['Am', 'Em', 'F', 'Em'], ['Em', 'Dm', 'F', 'Em']],
    bar(S) {
      const { th, t, bd, ch } = S, st = th.st;
      if (S.bar % 8 === 0) INS.drone(nv(th), t, 28, bd * 8 + 2, { vel: 0.16 });
      if (S.nc) {
        st.pv = voicing(ch, 52, 67, st.pv, 3);
        INS.strings(nv(th), t, st.pv, S.cd + 0.5, { vel: 0.15, att: 2.2, rel: 3, cut: 620, wet: 0.4 });
      }
      if (chance(0.35)) INS.whisper(nv(th), t + rand(0, bd * 0.5), rand(2.5, 4.5), { vel: 0.1, wet: 0.6 });
      if (chance(0.12)) INS.bell(nv(th), t + rand(0, bd), pick([64, 71, 76]), { vel: 0.045, dec: 5, wet: 0.9 });
      if (S.nc && th.ci === 0 && chance(0.35)) {
        const c = th.prog.map(chordOf);
        phrase(th, t + bd, genMelody([c[0], c[1], c[1]], 4, S.d.scale, 59, 74, 64, 0.3), S.sd * S.d.sub, { vel: 0.08, wet: 0.7 });
      }
    },
    step(S) {
      if (!chance(0.15)) return;
      const th = S.th, m = pick(scaleTones(S.d.scale, 64, 83));
      INS.pluck(nv(th), S.t, m, { vel: rand(0.06, 0.1), dec: 3, bright: 3, saw: 0.1, wet: 0.9 });
      if (chance(0.3)) INS.pluck(nv(th), S.t + S.sd * 3, m, { vel: 0.035, dec: 3, bright: 2.5, saw: 0.05, wet: 1 });
    },
  },

  crypt: {
    bpm: 54, beats: 4, sub: 2, bpc: 2, drums: 'heavy', scale: [0, 1, 3, 5, 7, 8, 10],
    progs: [['Cm', 'Ab', 'Fm', 'G'], ['Cm', 'Db', 'Cm', 'G'], ['Fm', 'Cm', 'Db', 'Cm'], ['Cm', 'Bbm', 'Ab', 'G'], ['Cm', 'Ab', 'Db', 'Cm']],
    bar(S) {
      const { th, t, bd, ch } = S, st = th.st;
      if (S.bar % 8 === 0) INS.drone(nv(th), t, 24, bd * 8 + 3, { vel: 0.18 });
      if (S.nc) {
        const v = (st.pv = voicing(ch, 52, 67, st.pv, 3)).slice();
        if (chance(0.3)) v.push(v[1] + 1); // minor-2nd cluster
        INS.choir(nv(th), t, v, S.cd, { vel: 0.2, att: 2.5, rel: 3, vowel: pick(['a', 'o', 'o']), wet: 0.5 });
        const b = bassNote(ch, 36);
        INS.strings(nv(th), t, [b, b + 7], S.cd, { vel: 0.14, att: 2.5, rel: 3, cut: 420 });
        if (chance(0.45)) INS.bell(nv(th), t + rand(0, S.cd * 0.5), pick([48, 43, 36]), { vel: 0.11, dec: 7, wet: 0.7 });
      }
    },
    step(S) {
      if (!chance(0.05)) return;
      const th = S.th, m = pick(scaleTones(S.d.scale, 72, 88));
      INS.pluck(nv(th), S.t, m, { vel: 0.045, dec: 2.5, bright: 2, saw: 0.05, wet: 1 });
      if (chance(0.4)) INS.pluck(nv(th), S.t + S.sd, m + 1, { vel: 0.03, dec: 2.5, bright: 2, saw: 0.05, wet: 1 });
    },
  },

  boss: {
    bpm: 116, beats: 4, sub: 4, gain: 0.85, int: 'always', drums: 'boss', order: [0], scale: [2, 4, 5, 7, 9, 10, 0],
    progs: [['Dm', 'Bb', 'C', 'A'], ['Dm', 'Bb', 'Gm', 'A'], ['Dm', 'Eb', 'Dm', 'C'], ['Cm', 'Ab', 'Bb', 'G']],
    bar(S) {
      const { th, t, bd, ch } = S, st = th.st, r = bassNote(ch, 38);
      INS.brass(nv(th), t, [r, r + 7, r + 12], bd * 0.42, { vel: 0.3, att: 0.03, rel: 0.25, bright: 2400, drive: 1.5, wet: 0.2 });
      st.pv = voicing(ch, 62, 79, st.pv, 3);
      INS.strings(nv(th), t, st.pv, bd - 0.1, { vel: 0.16, att: 0.3, rel: 0.6, cut: 2400 });
      if (S.bar % 2 === 0) INS.choir(nv(th), t, voicing(ch, 55, 70, null, 3), bd * 0.8, { vel: 0.2, att: 0.06, rel: 0.7, wet: 0.4 });
    },
    step(S) {
      const { th, i } = S;
      if (S.bar % 2 === 1 && (i === 6 || i === 10 || i === 14)) {
        const r = bassNote(S.ch, 50);
        INS.brass(nv(th), S.t, [r, r + 7], i === 14 ? 0.1 : 0.16, { vel: i === 14 ? 0.16 : 0.22, att: 0.015, rel: 0.12, bright: 2800, drive: 1.5 });
      }
    },
  },

  gate: {
    bpm: 95, beats: 4, sub: 4, drums: 'march', scale: [9, 10, 0, 2, 4, 5, 7],
    progs: [['Am', 'Bb', 'Am', 'G'], ['Am', 'F', 'Dm', 'E'], ['Am', 'C', 'G', 'E'], ['Dm', 'Am', 'Bb', 'E']],
    bar(S) {
      const { th, t, bd, ch } = S, st = th.st;
      if (S.bar % 8 === 0) INS.drone(nv(th), t, 33, bd * 8 + 2, { vel: 0.15 });
      st.pv = voicing(ch, 52, 69, st.pv, 3);
      INS.strings(nv(th), t, st.pv, bd + 0.2, { vel: 0.15, att: 0.6, rel: 1.4, cut: 950, wet: 0.3 });
      if (S.bar % 2 === 0) INS.choir(nv(th), t, voicing(ch, 57, 69, null, 3), bd, { vel: 0.13, att: 0.8, rel: 1.5, vowel: 'o', wet: 0.5 });
      if (chance(0.1)) INS.bell(nv(th), t + rand(0, bd), pick([57, 64, 69]), { vel: 0.06, dec: 5, wet: 0.8 });
      if (S.nc && th.ci === 0 && chance(0.4)) { // ominous horn call: root – b2 – root
        const r = bassNote(chordOf(th.prog[2]), 45), h = t + bd * 2;
        INS.brass(nv(th), h, [r], bd * 0.6, { vel: 0.14, att: 0.25, rel: 0.5, bright: 900, wet: 0.5 });
        INS.brass(nv(th), h + bd * 0.7, [r + 1], bd * 0.2, { vel: 0.13, att: 0.1, rel: 0.3, bright: 900, wet: 0.5 });
        INS.brass(nv(th), h + bd, [r], bd * 0.8, { vel: 0.14, att: 0.15, rel: 0.8, bright: 900, wet: 0.5 });
      }
    },
    step(S) {
      const { th, i } = S;
      if (i % 2 === 0) INS.ost(nv(th), S.t, bassNote(S.ch, 40) + (i === 12 ? 7 : 0), S.sd * 1.7, 0.08, { br: 6 });
      if (chance(0.06)) INS.pluck(nv(th), S.t, pick(scaleTones(S.d.scale, 69, 84)), { vel: 0.05, dec: 2, bright: 3, saw: 0.1, wet: 0.9 });
    },
  },

  // the Giants' Stair: wind, open strings, a lone horn far up the mountain (D dorian)
  pass: {
    bpm: 62, beats: 3, sub: 2, bpc: 2, gain: 1.25, drums: 'march', dt: 2, scale: [2, 4, 5, 7, 9, 11, 0],
    progs: [['Dm', 'C', 'Dm', 'Am'], ['Dm', 'F', 'C', 'Dm'], ['Bb', 'F', 'C', 'Dm'], ['Dm', 'Am', 'Bb', 'C'], ['Dm', 'Csus2', 'Bb', 'Am']],
    bar(S) {
      const { th, t, bd, ch } = S, st = th.st;
      if (S.bar % 8 === 0) INS.drone(nv(th), t, 26, bd * 8 + 2, { vel: 0.15 });
      if (S.nc) {
        st.pv = voicing(ch, 50, 67, st.pv, 3);
        INS.strings(nv(th), t, st.pv, S.cd + 0.6, { vel: 0.14, att: 2.4, rel: 3.2, cut: 720, wet: 0.5 });
      }
      if (chance(0.35)) INS.whisper(nv(th), t + rand(0, bd * 0.5), rand(3, 5), { vel: 0.12, wet: 0.7 });
      if (chance(0.15)) INS.bell(nv(th), t + rand(0, bd), pick([74, 81, 86]), { vel: 0.04, dec: 6, wet: 0.95 });
      if (S.nc && th.ci === 0 && chance(0.45)) {
        const r = bassNote(ch, 50), h = t + bd * 0.5;
        INS.brass(nv(th), h, [r], bd * 0.9, { vel: 0.1, att: 0.5, rel: 1, bright: 800, wet: 0.7 });
        INS.brass(nv(th), h + bd, [r + 7], bd * 1.4, { vel: 0.09, att: 0.4, rel: 1.4, bright: 800, wet: 0.7 });
      }
    },
    step(S) {
      if (!chance(0.1)) return;
      const th = S.th, m = pick(scaleTones(S.d.scale, 69, 86));
      INS.pluck(nv(th), S.t, m, { vel: rand(0.05, 0.08), dec: 3.5, bright: 2.5, saw: 0.05, wet: 0.95 });
    },
  },

  // the Halls of Deepstone: a low choir under the mountain and a far-off anvil keeping time (E phrygian)
  halls: {
    bpm: 58, beats: 4, sub: 2, bpc: 2, drums: 'heavy', scale: [4, 5, 7, 9, 11, 0, 2],
    progs: [['Em', 'F', 'Em', 'Dm'], ['Em', 'C', 'F', 'Em'], ['Am', 'F', 'Em', 'Em'], ['Em', 'Dm', 'C', 'F']],
    bar(S) {
      const { th, t, bd, ch } = S, st = th.st;
      if (S.bar % 8 === 0) INS.drone(nv(th), t, 28, bd * 8 + 3, { vel: 0.2 });
      if (S.nc) {
        st.pv = voicing(ch, 43, 58, st.pv, 3);
        INS.choir(nv(th), t, st.pv, S.cd, { vel: 0.22, att: 2.2, rel: 3, vowel: 'o', wet: 0.55 });
        const b = bassNote(ch, 33);
        INS.strings(nv(th), t, [b, b + 7], S.cd, { vel: 0.15, att: 2, rel: 3, cut: 380 });
      }
      if (S.bar % 2 === 0) for (const k of [0, 3]) metal(nv(th), t + k * S.sd, 330 * rand(0.98, 1.02), [1, 2.76, 5.4, 8.93], 0.9, k ? 0.035 : 0.05);
      if (chance(0.2)) INS.bell(nv(th), t + rand(0, bd), pick([40, 45, 52]), { vel: 0.1, dec: 7, wet: 0.7 });
    },
    step(S) {
      if (!chance(0.04)) return;
      const th = S.th, m = pick(scaleTones(S.d.scale, 64, 79));
      INS.pluck(nv(th), S.t, m, { vel: 0.05, dec: 2.5, bright: 2, saw: 0.05, wet: 1 });
    },
  },

  // the Weeping Woods: a lament in A aeolian for a forest that cannot die (3/4). High women's choir over low strings, a harp
  // climbing in broken sixes, an A drone, the 'tear' (a bell falling E5 to C5) and the Lady's whisper; a frame-drum
  // heartbeat when it fights. After the First Autumn the whisper goes, the drone lightens, the tear rises and birds sing.
  weep: {
    bpm: 56, beats: 3, sub: 2, bpc: 2, gain: 1.3, drums: 'waltz', scale: [9, 11, 0, 2, 4, 5, 7],
    get progs() { return MOOD.autumn ? WEEP_AUT : WEEP_PROGS; },
    bar(S) {
      const { th, t, bd, ch } = S, st = th.st, aut = MOOD.autumn;
      if (S.bar % 8 === 0) INS.drone(nv(th), t, aut ? 45 : 33, bd * 8 + 2, { vel: aut ? 0.07 : 0.13 });
      if (S.nc) {
        st.pv = voicing(ch, 45, 60, st.pv, 3);
        INS.strings(nv(th), t, st.pv, S.cd + 0.4, { vel: 0.14, att: 1.8, rel: 3, cut: 600, wet: 0.4 });
        st.cv = voicing(ch, 64, 76, st.cv, 3);
        INS.choir(nv(th), t + 0.1, st.cv, S.cd, { vel: aut ? 0.12 : 0.15, att: 3, rel: 3.5, vowel: 'a', wet: 0.6 });
      }
      // the tear: a drop falling (rising, once the wood is free)
      if (S.bar % 8 === 4) {
        const [a, b] = aut ? [72, 76] : [76, 72];
        INS.bell(nv(th), t, a, { vel: 0.07, dec: 6, wet: 0.95 });
        INS.bell(nv(th), t + S.sd * 3, b, { vel: 0.065, dec: 7, wet: 0.95 });
      }
      if (!aut && chance(0.22)) INS.whisper(nv(th), t + rand(0, bd * 0.5), rand(3, 5), { vel: 0.08, wet: 0.7 });
      if (aut && chance(0.35)) bird(nv(th), t + rand(0, bd));
      if (S.nc && th.ci === 0 && chance(0.3)) {
        const c = th.prog.map(chordOf);
        phrase(th, t + bd, genMelody([c[0], c[1], c[1]], 3, S.d.scale, 64, 79, 69, 0.3), S.sd * S.d.sub, { vel: 0.07, wet: 0.75 });
      }
    },
    step(S) {
      // the harp: rising figures of six with gaps, one bar in two
      const { th, i } = S, st = th.st;
      if (i === 0) { st.harp = S.bar % 2 === 0 || chance(0.25); st.at = tones(S.ch, 57, 84); st.o = (Math.random() * 3) | 0; }
      if (!st.harp || chance(0.18)) return;
      const m = st.at[Math.min(st.o + i, st.at.length - 1)];
      INS.pluck(nv(th), S.t + rand(0, 0.012), m, { vel: rand(0.07, 0.1), dec: 3.4, bright: 4, saw: 0.12, wet: 0.8 });
    },
  },

  // the Heartwood: inside the First Oak, D phrygian dominant (the Greek dromos of laments). A low choir on 'o' with
  // clusters, a heartbeat that quickens as the Heart Chamber nears (bpm follows MOOD.near), creaking wood, sap dripping.
  // After the First Autumn the heart is still.
  heart: {
    get bpm() { return MOOD.autumn ? 46 : 48 + 12 * MOOD.near; },
    beats: 4, sub: 2, bpc: 2, gain: 1.25, drums: 'heavy', scale: [2, 3, 6, 7, 9, 10, 0],
    progs: [['D', 'Eb', 'D', 'D'], ['Gm', 'Cm', 'D', 'D'], ['D', 'Eb', 'Cm', 'D'], ['Gm', 'Eb', 'D', 'D']],
    bar(S) {
      const { th, t, bd, ch } = S, st = th.st, aut = MOOD.autumn;
      if (S.bar % 8 === 0) INS.drone(nv(th), t, 26, bd * 8 + 3, { vel: aut ? 0.1 : 0.17 });
      if (S.nc) {
        const v = (st.pv = voicing(ch, 43, 58, st.pv, 3)).slice();
        if (!aut && chance(0.3)) v.push(v[1] + 1);
        INS.choir(nv(th), t, v, S.cd, { vel: aut ? 0.15 : 0.2, att: 2.4, rel: 3, vowel: 'o', wet: 0.55 });
        const b = bassNote(ch, 33);
        INS.strings(nv(th), t, [b, b + 7], S.cd, { vel: 0.13, att: 2, rel: 3, cut: 380 });
      }
      // the heart: a thump on one and another just after
      if (!aut) for (const [dt, a] of [[0, 1], [0.4, 0.7]]) thump(nv(th), t + dt * S.sd * S.d.sub, a * (0.5 + 0.35 * MOOD.near));
      if (chance(aut ? 0.15 : 0.3)) creak(nv(th), t + rand(0, bd));
      if (aut && chance(0.3)) INS.whisper(nv(th), t + rand(0, bd * 0.5), rand(3, 5), { vel: 0.06, wet: 0.6 });
    },
    step(S) {
      if (!chance(MOOD.autumn ? 0.03 : 0.06)) return;
      INS.pluck(nv(S.th), S.t, pick([86, 88, 91, 93, 95]), { vel: 0.03, dec: 0.7, bright: 2, saw: 0.05, wet: 1 });
    },
  },

  // the Lady's fight: a waltz of grief in A minor (3/4). Harp ostinato and choir; brass and drums come in with her
  // second phase (MOOD.phase), and in the last the tear is sounded by the low brass.
  amaranthe: {
    bpm: 132, beats: 3, sub: 2, gain: 0.9, int: 'always', drums: 'waltz', dt: 1, order: [0], scale: [9, 11, 0, 2, 4, 5, 7],
    progs: [['Am', 'F', 'Dm', 'E'], ['Am', 'G', 'F', 'E'], ['Dm', 'Am', 'Bb', 'E'], ['Am', 'Dm', 'E', 'Am']],
    bar(S) {
      const { th, t, bd, ch } = S, st = th.st, ph = MOOD.phase;
      const r = bassNote(ch, 33);
      INS.pluck(nv(th), t, r, { vel: 0.22, dec: 1.6, bright: 3, saw: 0.3 });
      st.cv = voicing(ch, 62, 76, st.cv, 3);
      if (S.bar % 2 === 0) INS.choir(nv(th), t, st.cv, bd * 2, { vel: 0.17, att: 0.3, rel: 1, vowel: 'a', wet: 0.5 });
      st.pv = voicing(ch, 50, 64, st.pv, 3);
      INS.strings(nv(th), t, st.pv, bd, { vel: 0.13, att: 0.2, rel: 0.5, cut: 1600 });
      if (ph >= 1) INS.brass(nv(th), t, [r + 12, r + 19], bd * 0.45, { vel: 0.22, att: 0.03, rel: 0.25, bright: 2200, drive: 1.3 });
      if (ph >= 2 && S.bar % 8 === 4) { INS.brass(nv(th), t, [40], bd * 0.9, { vel: 0.26, att: 0.1, rel: 0.6, bright: 1200 }); INS.brass(nv(th), t + bd, [36], bd * 1.2, { vel: 0.26, att: 0.1, rel: 0.9, bright: 1200 }); }
    },
    step(S) {
      const { th, i } = S, st = th.st;
      if (i === 0) st.at = tones(S.ch, 57, 81);
      INS.pluck(nv(th), S.t + rand(0, 0.006), st.at[[0, 2, 1, 3, 2, 4][i] % st.at.length], { vel: i % 2 ? 0.07 : 0.1, dec: 0.9, bright: 5, saw: 0.2, wet: 0.35 });
    },
  },

  // ── Act IV ──
  // the Field of Ash: about 60 bpm in D phrygian. A low bowed drone and an organ pad, D against E-flat, the ash wind; far off
  // every 20-30 s the Lampless horn, a falling fourth. No drums: only a frame-drum heartbeat while the dead have seen her.
  // Under the stars after the Unmaking: no wind, high bells; at dawn D major, and a lark.
  ashfield: {
    bpm: 60, beats: 4, sub: 2, bpc: 2, gain: 1.3,
    get scale() { return MOOD.night === 2 ? [2, 4, 6, 7, 9, 11, 1] : [2, 3, 5, 7, 9, 10, 0]; },
    get progs() { return MOOD.night === 2 ? ASH_DAWN : ASH_PROGS; },
    bar(S) {
      const { th, t, bd, ch } = S, st = th.st, n = MOOD.night;
      if (S.bar % 8 === 0) { INS.drone(nv(th), t, 26, bd * 8 + 2, { vel: n === 2 ? 0.08 : 0.16 }); if (n === 0) INS.drone(nv(th), t + bd, 27, bd * 6, { vel: 0.045, cut: 300 }); }
      if (S.nc) {
        st.pv = voicing(ch, 43, 60, st.pv, 3);
        INS.strings(nv(th), t, st.pv, S.cd + 0.4, { vel: n === 2 ? 0.12 : 0.15, att: 2.2, rel: 3, cut: n === 2 ? 950 : 560, wet: 0.45 });
        if (n === 0) INS.choir(nv(th), t + 0.2, voicing(ch, 50, 62, null, 3), S.cd, { vel: 0.07, att: 3, rel: 3, vowel: 'o', wet: 0.6 });
      }
      if (n === 0 && chance(0.35)) INS.whisper(nv(th), t + rand(0, bd * 0.5), rand(3, 5), { vel: 0.1, wet: 0.6 });
      if (n === 0 && t >= (st.horn ??= t + rand(6, 12))) {
        st.horn = t + rand(20, 30);
        const h = t + rand(0, bd * 0.5);
        INS.brass(nv(th), h, [62], bd * 0.45, { vel: 0.09, att: 0.3, rel: 0.6, bright: 800, wet: 0.85 });
        INS.brass(nv(th), h + bd * 0.55, [57], bd * 0.8, { vel: 0.09, att: 0.25, rel: 1, bright: 700, wet: 0.85 });
      }
      if (n === 1 && chance(0.4)) INS.bell(nv(th), t + rand(0, bd), pick([86, 88, 93, 95]), { vel: 0.03, dec: 5, wet: 0.95 });
      if (n === 2 && chance(0.4)) bird(nv(th), t + rand(0, bd));
      if (MOOD.seen && n === 0) for (const [dt, a] of [[0, 1], [0.38, 0.7]]) thump(nv(th), t + dt * S.sd * S.d.sub, a * 0.75);
      if (S.nc && th.ci === 0 && chance(0.3)) { const c = th.prog.map(chordOf); phrase(th, t + bd, genMelody([c[0], c[1], c[1]], 4, S.d.scale, 62, 74, 62, 0.35), S.sd * S.d.sub, { vel: 0.06, wet: 0.75 }); }
    },
    step(S) {
      // in a fight the low strings pulse on the root, quietly (the Field has no drums)
      if (S.lvl > 0.3 && S.i % 2 === 0) INS.ost(nv(S.th), S.t, bassNote(S.ch, 38), S.sd * 1.6, 0.06 * S.lvl, { br: 5 });
      if (!chance(0.05)) return;
      INS.pluck(nv(S.th), S.t, pick(scaleTones(S.d.scale, 69, 86)), { vel: 0.04, dec: 3, bright: 2, saw: 0.05, wet: 1 });
    },
  },

  // Ivar: the horn call is the bass ostinato; his Dark strips it to a drone and a heartbeat; remembering, the lantern's motif
  // comes in under the fight (MOOD.phase)
  ivar: {
    bpm: 104, beats: 4, sub: 4, gain: 0.85, int: 'always', order: [0], scale: [2, 3, 5, 7, 9, 10, 0],
    get drums() { return MOOD.phase === 1 ? null : 'boss'; },
    progs: [['Dm', 'Eb', 'Dm', 'C'], ['Dm', 'Bb', 'C', 'Dm'], ['Gm', 'Eb', 'Dm', 'A'], ['Dm', 'Eb', 'Bb', 'A']],
    bar(S) {
      const { th, t, bd, ch } = S, st = th.st, ph = MOOD.phase, r = bassNote(ch, 38);
      if (ph === 1) {
        if (S.bar % 4 === 0) INS.drone(nv(th), t, 26, bd * 4 + 1, { vel: 0.18 });
        for (const [dt, a] of [[0, 1], [0.4, 0.7]]) thump(nv(th), t + dt * S.sd * 4, a * 0.8);
        if (S.nc) INS.strings(nv(th), t, [r + 12, r + 13], S.cd, { vel: 0.07, att: 1.5, rel: 1.5, cut: 500 });
        return;
      }
      INS.brass(nv(th), t, [r, r + 12], bd * 0.3, { vel: 0.24, att: 0.03, rel: 0.3, bright: 1600, drive: 1.3 });
      INS.brass(nv(th), t + bd * 0.5, [r - 5, r + 7], bd * 0.35, { vel: 0.22, att: 0.03, rel: 0.35, bright: 1400, drive: 1.3 });
      st.pv = voicing(ch, 60, 76, st.pv, 3);
      INS.strings(nv(th), t, st.pv, bd - 0.1, { vel: 0.14, att: 0.25, rel: 0.6, cut: 2000 });
      if (S.bar % 2 === 0) INS.choir(nv(th), t, voicing(ch, 55, 70, null, 3), bd * 0.9, { vel: 0.15, att: 0.1, rel: 0.7, vowel: 'o', wet: 0.4 });
      if (ph >= 2 && S.bar % 4 === 0) motif(th, t, S.sd * 3, { vel: 0.13, wet: 0.5 });
    },
  },

  // the Ashen Forge: 6/8 in C phrygian dominant, its rhythm the mountain's own breath (MOOD.breath, MOOD.roar from the
  // flues); each stage of the heat adds a layer: a brass drone, then the anvil on one and four, then a low choir on 'ah'.
  // Cold (heat -1): one low note and the wind in the flues.
  forge: {
    bpm: 126, beats: 3, sub: 2, bpc: 2, gain: 1.2, scale: [0, 1, 4, 5, 7, 8, 10],
    progs: [['C', 'Db', 'C', 'C'], ['Fm', 'Db', 'C', 'C'], ['C', 'Bbm', 'Db', 'C'], ['Fm', 'Ab', 'Db', 'C']],
    bar(S) {
      const { th, t, bd, ch } = S, st = th.st, h = MOOD.heat;
      if (h < 0) {
        if (S.bar % 8 === 0) INS.drone(nv(th), t, 24, bd * 8 + 3, { vel: 0.12, cut: 260 });
        if (chance(0.3)) INS.whisper(nv(th), t + rand(0, bd), rand(3, 5), { vel: 0.07, wet: 0.7 });
        if (chance(0.12)) INS.bell(nv(th), t + rand(0, bd), pick([48, 55, 60]), { vel: 0.06, dec: 7, wet: 0.85 });
        return;
      }
      if (S.bar % 8 === 0) INS.drone(nv(th), t, 24, bd * 8 + 2, { vel: 0.17 });
      if (S.nc) {
        st.pv = voicing(ch, 43, 58, st.pv, 3);
        const b = bassNote(ch, 36);
        INS.strings(nv(th), t, st.pv, S.cd + 0.3, { vel: 0.14, att: 1.6, rel: 2.2, cut: 520, wet: 0.4 });
        if (h >= 1) INS.brass(nv(th), t, [b, b + 7], S.cd * 0.9, { vel: 0.08 + 0.02 * h, att: 1.2, rel: 1.2, bright: 700, wet: 0.4 });
        if (h >= 3) INS.choir(nv(th), t, voicing(ch, 45, 57, null, 3), S.cd, { vel: 0.17, att: 1.4, rel: 2, vowel: 'a', wet: 0.5 });
      }
      if (h >= 2) for (const k of [0, 3]) metal(nv(th), t + k * S.sd, 330 * rand(0.99, 1.01), [1, 2.76, 5.4, 8.93], 0.7, k ? 0.04 : 0.06);
      else if (S.bar % 2 === 0) metal(nv(th), t, 300, [1, 2.76, 5.4, 8.93], 1.1, 0.025);
    },
    step(S) {
      const th = S.th;
      if (MOOD.breath) { MOOD.breath = 0; if (MOOD.heat >= 0) inhale(nv(th), S.t, 2.8); } // (forge.js BREATH.inhale)
      if (MOOD.roar) { MOOD.roar = 0; if (MOOD.heat >= 0) { exhale(nv(th), S.t); for (const k of [0, 3]) metal(nv(th), S.t + k * S.sd, 330, [1, 2.76, 5.4, 8.93, 13.3], 1, 0.07); } }
      if (S.lvl > 0.3 && MOOD.heat >= 0 && S.i % 3 === 0) INS.ost(nv(th), S.t, bassNote(S.ch, 36), S.sd * 2.6, 0.07 * S.lvl, { br: 6 });
    },
  },

  // Karthax: 6/8, a tritone in the bass and the full choir; as each keeper's statue breaks its old music surfaces; in his last
  // fire everything drops to one held low note, and the lantern's motif plays alone on a pure sine and a flute
  karthax: {
    bpm: 144, beats: 3, sub: 2, gain: 0.85, int: 'always', order: [0], scale: [0, 1, 4, 5, 7, 8, 10],
    get drums() { return MOOD.phase >= 2 ? null : 'six'; },
    progs: [['Cm', 'F#', 'Cm', 'Ab'], ['Cm', 'Db', 'F#', 'G'], ['Fm', 'B', 'Cm', 'G']],
    bar(S) {
      const { th, t, bd, ch } = S, st = th.st, ph = MOOD.phase;
      if (ph >= 2) {
        if (S.bar % 8 === 0) INS.drone(nv(th), t, 24, bd * 8 + 2, { vel: 0.2, cut: 240 });
        if (S.bar % 6 === 2) { const b = bd * 0.5; let x = t; const seq = MOTIF.map(([m, k]) => { const n = [m, x, k * b]; x += k * b; return n; }); sineLine(nv(th), seq, 0.07); INS.flute(nv(th), seq.map(([m, s0, d]) => [m + 12, s0, d - 0.02]), { vel: 0.05, wet: 0.8 }); }
        return;
      }
      const r = bassNote(ch, 36);
      INS.brass(nv(th), t, [r, r + 6], bd * 0.45, { vel: 0.26, att: 0.03, rel: 0.3, bright: 1500, drive: 1.6 });
      INS.brass(nv(th), t + bd / 2, [r], bd * 0.3, { vel: 0.2, att: 0.03, rel: 0.25, bright: 1300, drive: 1.6 });
      if (S.bar % 2 === 0) INS.choir(nv(th), t, voicing(ch, 52, 72, null, 4), bd * 1.8, { vel: 0.22, att: 0.15, rel: 0.8, vowel: S.bar % 4 ? 'o' : 'a', wet: 0.45 });
      st.pv = voicing(ch, 60, 76, st.pv, 3);
      INS.strings(nv(th), t, st.pv, bd, { vel: 0.13, att: 0.2, rel: 0.5, cut: 2200 });
      if (MOOD.keeper) { const k = MOOD.keeper; MOOD.keeper = 0; keeperMotif(th, t, k, bd); }
    },
  },

  // the new fire (q22): the lantern's motif harmonised and slow, resolving to D major; as each far fire answers, the
  // village's tune
  newfire: {
    bpm: 66, beats: 4, sub: 2, gain: 1.0, order: [0], scale: [2, 4, 6, 7, 9, 11, 1],
    progs: [['D', 'G', 'Bm', 'A'], ['D', 'Em', 'G', 'D'], ['G', 'D', 'A', 'D']],
    bar(S) {
      const { th, t, bd, ch } = S, st = th.st;
      if (S.bar % 8 === 0) INS.drone(nv(th), t, 38, bd * 8 + 2, { vel: 0.1 });
      st.pv = voicing(ch, 55, 71, st.pv, 4);
      INS.strings(nv(th), t, st.pv, bd + 0.3, { vel: 0.16, att: 1, rel: 2, cut: 1500, wet: 0.4 });
      if (S.bar % 2 === 0) INS.choir(nv(th), t, voicing(ch, 62, 74, null, 3), bd * 2, { vel: 0.12, att: 1.2, rel: 2, vowel: 'a', wet: 0.55 });
      if (S.bar % 4 === 0) motif(th, t + bd * 0.25, S.sd * 1.8, { vel: 0.12, wet: 0.6, resolve: true });
      if (MOOD.answer) { MOOD.answer = 0; phrase(th, t + bd * 0.5, ANSWER, S.sd * 1.2, { vel: 0.09, wet: 0.6 }); INS.bell(nv(th), t, 86, { vel: 0.06, dec: 4, wet: 0.8 }); }
    },
    step(S) {
      const { th, i } = S, st = th.st;
      if (i === 0) { st.arp = pick(ARP8); st.at = tones(S.ch, 62, 81); }
      const k = st.arp[i];
      if (k != null) INS.pluck(nv(th), S.t + rand(0, 0.01), st.at[Math.min(k, st.at.length - 1)], { vel: rand(0.06, 0.09), dec: 2, bright: 4, saw: 0.15, wet: 0.5 });
    },
  },

  // ── Act V ──
  // the Frozen Coast: about 54 bpm in 6/8, D dorian. A bowed drone on D and A, slow strings, the surf breathing with the
  // tide (MOOD.tide), the ice singing every 6-14 s (more often near thin ice, MOOD.ice), high glass bells with a raised
  // fourth while the green aurora is up. No drums: in a fight a low taiko on one every second bar and the strings'
  // ostinato on the root. A sea-light lit: a warm major sixth on the next bar (MOOD.bloom). After the Freeze (MOOD.sky 1)
  // the bells stop and the surf drops to a hiss: ice, the wind and the forgetting. Under the true aurora (2): D major, the
  // sea-light motif on a flute every 16 bars, and gulls
  coast: {
    bpm: 54, beats: 3, sub: 2, bpc: 2, gain: 1.3,
    get scale() { return MOOD.sky === 2 ? [2, 4, 6, 7, 9, 11, 1] : [2, 4, 5, 7, 9, 11, 0]; },
    get progs() { return MOOD.sky === 2 ? COAST_LIT : COAST_PROGS; },
    bar(S) {
      const { th, t, bd, ch } = S, st = th.st, sky = MOOD.sky, frozen = sky === 1;
      if (S.bar % 8 === 0) { INS.drone(nv(th), t, 26, bd * 8 + 2, { vel: frozen ? 0.09 : 0.14 }); if (!frozen) INS.drone(nv(th), t + bd, 33, bd * 6, { vel: 0.05, cut: 320 }); }
      if (S.nc && !(frozen && chance(0.5))) {
        st.pv = voicing(ch, 45, 62, st.pv, 3);
        INS.strings(nv(th), t, st.pv, S.cd + 0.4, { vel: frozen ? 0.08 : 0.13, att: 2.4, rel: 3, cut: frozen ? 480 : sky === 2 ? 1100 : 700, wet: 0.5 });
      }
      // the surf, a wave each 8 s or so
      if (t >= (st.surf ??= t)) { const d = rand(7, 9); surf(nv(th), t + rand(0, 0.5), d, MOOD.tide, frozen); st.surf = t + d * rand(0.85, 1); }
      // the ice's song
      if (t >= (st.ice ??= t + rand(3, 8))) { INS.iceSong(nv(th), t + rand(0, bd), { vel: frozen ? 0.06 : 0.045, wet: 0.95 }); st.ice = t + rand(6, 14) * (1 - 0.6 * MOOD.ice); }
      // glass bells: G sharp, the raised fourth, under the green sky; plain under the true one
      if (!frozen && chance(0.3)) INS.bell(nv(th), t + rand(0, bd), pick(sky === 2 ? [86, 88, 90, 93] : [86, 88, 92, 93]), { vel: 0.025, dec: 5, wet: 0.95 });
      if (frozen) {
        if (chance(0.35)) INS.whisper(nv(th), t + rand(0, bd * 0.5), rand(3, 5), { vel: 0.08, wet: 0.6 });
        if (MOOD.forget > 0 && S.bar % 8 === 2) forgetting(th, t, S.sd * 2, S.bar >> 3);
      }
      if (sky === 2) {
        if (S.bar % 16 === 4) seaMotif(th, t, S.sd * 2, { vel: 0.09, oct: 12 });
        if (chance(0.25)) gull(nv(th), t + rand(0, bd));
      }
      if (sky === 0 && S.nc && th.ci === 0 && chance(0.3)) { const c = th.prog.map(chordOf); phrase(th, t + bd, genMelody([c[0], c[1], c[1]], 3, S.d.scale, 62, 76, 69, 0.3), S.sd * S.d.sub, { vel: 0.06, wet: 0.75 }); }
      if (MOOD.bloom) { MOOD.bloom = 0; INS.strings(nv(th), t, [50, 57, 62, 66, 71], bd * 2, { vel: 0.16, att: 0.8, rel: 2.4, cut: 1400, wet: 0.5 }); }
    },
    step(S) {
      const { th, i } = S;
      if (S.lvl > 0.3) {
        if (i === 0 && S.bar % 2 === 0) INS.taiko(nv(th), S.t, 0.32 * S.lvl, { f: 78, dec: 1.1 });
        if (i % 2 === 0) INS.ost(nv(th), S.t, bassNote(S.ch, 38), S.sd * 1.7, 0.08 * S.lvl, { br: 6 });
      }
      if (MOOD.sky !== 1 && chance(0.05)) INS.pluck(nv(th), S.t, pick(scaleTones(S.d.scale, 69, 86)), { vel: 0.04, dec: 3, bright: 2, saw: 0.05, wet: 1 });
    },
  },

  // the Farthest Light: 48 bpm with no beat, E aeolian. The wind, the ice's song often, a whispering bed, and while her
  // name is lost the forgetting. Near a Breathing-hole (MOOD.skotos) a sub drone on E1 grows while the rest of the music
  // sinks under a low-pass (the engine's): you hear the dark before you see it. After the sea is lit (MOOD.sky 2): the
  // drone gone, E major, high bells and a slow string line, the sea-light motif now and then
  farlight: {
    bpm: 48, beats: 4, sub: 2, bpc: 2, gain: 1.35,
    get scale() { return MOOD.sky === 2 ? [4, 6, 8, 9, 11, 1, 3] : [4, 6, 7, 9, 11, 0, 2]; },
    get progs() { return MOOD.sky === 2 ? FAR_LIT : FAR_PROGS; },
    bar(S) {
      const { th, t, bd, ch } = S, st = th.st, lit = MOOD.sky === 2, sk = MOOD.skotos;
      if (!lit && S.bar % 4 === 0) INS.drone(nv(th), t, 28, bd * 4 + 2, { vel: 0.07 + 0.13 * sk, att: 2, cut: 200 + 220 * sk });
      if (S.nc) {
        st.pv = voicing(ch, lit ? 52 : 43, lit ? 69 : 60, st.pv, 3);
        INS.strings(nv(th), t, st.pv, S.cd + 0.6, { vel: lit ? 0.16 : 0.1, att: 3, rel: 3.5, cut: lit ? 1300 : 560, wet: 0.55 });
        if (lit && th.ci % 2 === 0) INS.choir(nv(th), t + 0.3, voicing(ch, 64, 76, null, 3), S.cd, { vel: 0.1, att: 2.4, rel: 3, vowel: 'a', wet: 0.6 });
      }
      if (!lit && chance(0.5)) INS.whisper(nv(th), t + rand(0, bd * 0.5), rand(3, 6), { vel: 0.1, wet: 0.6 });
      if (t >= (st.ice ??= t + rand(1, 4))) { INS.iceSong(nv(th), t + rand(0, bd), { vel: 0.055, wet: 0.95 }); st.ice = t + rand(3, 8) * (1 - 0.5 * MOOD.ice); }
      if (!lit && MOOD.forget > 0 && S.bar % 6 === 1) forgetting(th, t, S.sd * 2, (S.bar / 6) | 0);
      if (lit) {
        if (chance(0.4)) INS.bell(nv(th), t + rand(0, bd), pick([83, 88, 90, 95]), { vel: 0.03, dec: 5, wet: 0.95 });
        if (S.nc && th.ci === 0 && chance(0.5)) { const c = th.prog.map(chordOf); phrase(th, t + bd * 0.5, genMelody([c[0], c[1], c[1]], 4, S.d.scale, 64, 79, 71, 0.25), S.sd * S.d.sub, { vel: 0.07, wet: 0.7 }); }
        if (S.bar % 16 === 8) seaMotif(th, t, S.sd * 2, { vel: 0.08, tr: 2, oct: 12 });
      }
    },
    step(S) {
      // in a fight the low strings pulse on the root and a heartbeat comes up under them
      if (S.lvl > 0.3 && S.i % 4 === 0) INS.ost(nv(S.th), S.t, bassNote(S.ch, 40), S.sd * 3, 0.07 * S.lvl, { br: 5 });
      if (S.lvl > 0.5 && S.i === 0 && S.bar % 2 === 0) thump(nv(S.th), S.t, 0.35 * S.lvl);
    },
  },

  // Skerry, the Walking Tower: 6/8 at 112 bpm, D phrygian, heavy drums. Low brass in fifths like a ship's horn, and its
  // cracked bell on the downbeat of every fourth bar. Phase 1: the surf swells with the arena's water, everything sinks
  // under a low-pass while it is under (MOOD.sub, the engine's) and a taiko hits on each Breach. Phase 2: the drums stop;
  // ice percussion, a low choir on 'u', the ice's song. Phase 3: while its light is lit (MOOD.lit) the sea-light motif
  // blares on brass over a high choir; when the light gutters, the drums come back
  tower: {
    bpm: 112, beats: 3, sub: 2, gain: 0.9, int: 'always', order: [0], scale: [2, 3, 5, 7, 9, 10, 0],
    get drums() { return MOOD.phase === 1 || (MOOD.phase >= 2 && MOOD.lit) ? null : 'tower'; },
    progs: [['Dm', 'Eb', 'Dm', 'C'], ['Dm', 'Bb', 'Eb', 'Dm'], ['Gm', 'Eb', 'Dm', 'A'], ['Dm', 'Cm', 'Eb', 'Dm']],
    bar(S) {
      const { th, t, bd, ch } = S, st = th.st, ph = MOOD.phase, r = bassNote(ch, 38);
      // a Breach: up out of the water
      if (st.sub && !MOOD.sub) { INS.taiko(nv(th), t, 0.9, { f: 70, f1: 30, dec: 1.4 }); INS.brass(nv(th), t, [r, r + 7, r + 12], bd * 0.6, { vel: 0.3, att: 0.02, rel: 0.4, bright: 2000, drive: 1.6 }); }
      st.sub = MOOD.sub;
      if (S.bar % 4 === 0) crackedBell(nv(th), t, ph >= 2 && MOOD.lit ? 62 : 50, 0.1);
      if (ph === 1) {
        if (S.bar % 2 === 0) INS.choir(nv(th), t, voicing(ch, 45, 57, null, 3), bd * 2, { vel: 0.2, att: 0.6, rel: 1.2, vowel: 'u', wet: 0.5 });
        if (chance(0.5)) INS.iceSong(nv(th), t + rand(0, bd), { vel: 0.07, wet: 0.9 });
        INS.strings(nv(th), t, [r + 12, r + 13], bd, { vel: 0.07, att: 0.3, rel: 0.6, cut: 700 });
        return;
      }
      if (ph >= 2 && MOOD.lit) {
        if (S.bar % 4 === 0) seaMotif(th, t, S.sd * 2, { vel: 0.07, brass: 0.22, bright: 2400, oct: 12 });
        if (S.bar % 2 === 0) INS.choir(nv(th), t, voicing(ch, 69, 81, null, 3), bd * 2, { vel: 0.17, att: 0.3, rel: 1, vowel: 'a', wet: 0.5 });
        st.pv = voicing(ch, 57, 72, st.pv, 3);
        INS.strings(nv(th), t, st.pv, bd, { vel: 0.13, att: 0.15, rel: 0.5, cut: 2400 });
        return;
      }
      INS.brass(nv(th), t, [r, r + 7], bd * 0.5, { vel: 0.24, att: 0.06, rel: 0.4, bright: 1300, drive: 1.3, wet: 0.3 });
      if (S.bar % 2 === 1) INS.brass(nv(th), t + bd / 2, [r + 1, r + 8], bd * 0.3, { vel: 0.2, att: 0.04, rel: 0.3, bright: 1200, drive: 1.3 });
      st.pv = voicing(ch, 57, 72, st.pv, 3);
      INS.strings(nv(th), t, st.pv, bd, { vel: 0.12, att: 0.2, rel: 0.5, cut: 1800 });
      if (ph === 0 && t >= (st.surf ?? 0)) { surf(nv(th), t, bd * 2.6, MOOD.sub ? 1 : 0.6, false); st.surf = t + bd * 2.4; }
    },
    step(S) {
      // the second phase: ice ticking at high ratios
      if (MOOD.phase === 1 && (S.i === 0 || S.i === 3 || chance(0.2))) metal(nv(S.th), S.t, rand(2400, 3600), [1, 3.7, 6.1], 0.08, S.i % 3 ? 0.02 : 0.035);
    },
  },

  // the Skotos: 5/4 at 92 bpm, E phrygian. Phase 1: a low brass ostinato on E and F (three and two), a choir on 'u',
  // drums on one and four. Phase 2, the Night: down to a heartbeat and a sub drone (under the engine's low-pass), a double
  // thump each time the shadow passes under her (MOOD.under), and the forgetting, healed a note at each Remember. Phase 3:
  // near silence while the tower is dark; at the relight (MOOD.lit) E major, full choir and strings, the lantern's motif
  // and the sea-light's together, a cymbal swelling each time the beam sears it (MOOD.sear)
  skotos: {
    bpm: 92, beats: 5, sub: 2, gain: 0.9, int: 'always', order: [0],
    get scale() { return MOOD.phase >= 2 && MOOD.lit ? [4, 6, 8, 9, 11, 1, 3] : [4, 5, 7, 9, 11, 0, 2]; },
    get progs() { return MOOD.phase >= 2 && MOOD.lit ? SKOTOS_LIT : SKOTOS_PROGS; },
    bar(S) {
      const { th, t, bd, ch, sd } = S, st = th.st, ph = MOOD.phase, lit = MOOD.lit;
      if (MOOD.sear) { MOOD.sear = 0; swell(nv(th), t, 0.9); }
      if (ph === 1) {
        if (S.bar % 4 === 0) INS.drone(nv(th), t, 28, bd * 4 + 1, { vel: 0.24, cut: 170 });
        for (const x of [0, 5]) for (const [dt, a] of [[0, 1], [0.6, 0.7]]) thump(nv(th), t + (x + dt) * sd, a * 0.8);
        if (S.bar % 4 === 1) forgetting(th, t, sd * 2, S.bar >> 2);
        if (chance(0.3)) INS.iceSong(nv(th), t + rand(0, bd), { vel: 0.04, wet: 0.95 });
        return;
      }
      if (ph >= 2 && !lit) {
        if (S.bar % 4 === 0) INS.drone(nv(th), t, 40, bd * 4 + 1, { vel: 0.08, cut: 300 });
        if (chance(0.45)) INS.iceSong(nv(th), t + rand(0, bd), { vel: 0.05, wet: 0.95 });
        if (chance(0.3)) INS.whisper(nv(th), t + rand(0, bd * 0.5), rand(2, 4), { vel: 0.07, wet: 0.6 });
        return;
      }
      if (ph >= 2) {
        // the relight: the two fires' motifs together over bare fifths, then E major in full
        if (S.bar % 4 === 0) { motif(th, t, sd * 2, { vel: 0.12, wet: 0.6, tr: -5 }); seaMotif(th, t + sd * 2, sd * 2, { vel: 0, brass: 0.2, bright: 2000, tr: 2 }); }
        st.cv = voicing(ch, 64, 79, st.cv, 4);
        INS.choir(nv(th), t, st.cv, bd, { vel: 0.2, att: 0.4, rel: 1.2, vowel: 'a', wet: 0.5 });
        st.pv = voicing(ch, 52, 71, st.pv, 4);
        INS.strings(nv(th), t, st.pv, bd, { vel: 0.16, att: 0.3, rel: 0.8, cut: 2400, wet: 0.3 });
        const r = bassNote(ch, 40);
        INS.brass(nv(th), t, [r, r + 7], bd * 0.45, { vel: 0.2, att: 0.05, rel: 0.4, bright: 1800 });
        return;
      }
      // the ostinato on E and F, three and two
      INS.brass(nv(th), t, [40, 47], sd * 2.6, { vel: 0.26, att: 0.03, rel: 0.3, bright: 1400, drive: 1.5 });
      INS.brass(nv(th), t + sd * 3, [41], sd * 1.7, { vel: 0.24, att: 0.03, rel: 0.25, bright: 1300, drive: 1.5 });
      INS.brass(nv(th), t + sd * 6, [40, 47], sd * 1.7, { vel: 0.24, att: 0.03, rel: 0.25, bright: 1400, drive: 1.5 });
      INS.brass(nv(th), t + sd * 8, [41, 46], sd * 1.7, { vel: 0.22, att: 0.03, rel: 0.25, bright: 1300, drive: 1.5 });
      if (S.bar % 2 === 0) INS.choir(nv(th), t, voicing(ch, 52, 67, null, 3), bd * 2, { vel: 0.19, att: 0.4, rel: 1, vowel: 'u', wet: 0.5 });
      st.pv = voicing(ch, 60, 74, st.pv, 3);
      INS.strings(nv(th), t, st.pv, bd, { vel: 0.11, att: 0.3, rel: 0.6, cut: 1600 });
    },
    step(S) {
      const { th, i } = S, st = th.st, ph = MOOD.phase;
      // the shadow passing under her: a double thump
      if (MOOD.under && !st.under) { thump(nv(th), S.t, 1); thump(nv(th), S.t + 0.24, 0.8); }
      st.under = MOOD.under;
      if (ph === 1 || (ph >= 2 && !MOOD.lit)) return;
      // drums on one and four (3 + 2), toms between, a rim on the last
      if (i === 0 || i === 6) INS.taiko(nv(th), S.t, i ? 0.42 : 0.55, { f: 72 });
      if (i === 4 || i === 8) INS.tom(nv(th), S.t, 0.2, { f: i === 4 ? 170 : 140 });
      if (i === 9) INS.rim(nv(th), S.t, 0.16);
      if (ph >= 2 && i % 2 === 0) INS.ost(nv(th), S.t, bassNote(S.ch, 40), S.sd * 1.7, 0.1, { br: 7 });
    },
  },

  // the sea lit (the answer, and the act's close in Whitecliff): 60 bpm, D major. The sea-light motif harmonised and slow,
  // answered by the lantern's; each light answering (MOOD.answer) a bell and a phrase of the village's tune; and when
  // someone answers, a held chord (MOOD.hold)
  sealit: {
    bpm: 60, beats: 4, sub: 2, gain: 1.0, order: [0], scale: [2, 4, 6, 7, 9, 11, 1],
    progs: [['D', 'G', 'D', 'A'], ['Bm', 'G', 'D', 'A'], ['G', 'D', 'Em', 'D'], ['D', 'A', 'G', 'D']],
    bar(S) {
      const { th, t, bd, ch } = S, st = th.st;
      if (S.bar % 8 === 0) INS.drone(nv(th), t, 38, bd * 8 + 2, { vel: 0.1 });
      st.pv = voicing(ch, 55, 71, st.pv, 4);
      INS.strings(nv(th), t, st.pv, bd + 0.3, { vel: 0.15, att: 1, rel: 2, cut: 1500, wet: 0.4 });
      if (S.bar % 2 === 0) INS.choir(nv(th), t, voicing(ch, 62, 74, null, 3), bd * 2, { vel: 0.11, att: 1.2, rel: 2, vowel: 'a', wet: 0.55 });
      if (S.bar % 8 === 0) seaMotif(th, t + bd * 0.25, S.sd * 2.4, { vel: 0.1, brass: 0.11, bright: 1300, oct: 12 });
      if (S.bar % 8 === 4) motif(th, t + bd * 0.25, S.sd * 1.8, { vel: 0.1, wet: 0.6, resolve: true });
      if (MOOD.answer) { MOOD.answer = 0; phrase(th, t + bd * 0.5, ANSWER, S.sd * 1.2, { vel: 0.09, wet: 0.6 }); INS.bell(nv(th), t, 86, { vel: 0.06, dec: 4, wet: 0.8 }); }
      if (MOOD.hold) { MOOD.hold = 0; INS.strings(nv(th), t, [50, 57, 62, 66, 69, 74], bd * 2.5, { vel: 0.22, att: 0.8, rel: 3, cut: 1800, wet: 0.5 }); INS.choir(nv(th), t, [62, 66, 69, 74], bd * 2.5, { vel: 0.16, att: 0.9, rel: 3, vowel: 'a', wet: 0.6 }); }
      if (chance(0.3)) INS.bell(nv(th), t + rand(0, bd), pick([86, 88, 90, 93]), { vel: 0.025, dec: 5, wet: 0.95 });
    },
    step(S) {
      const { th, i } = S, st = th.st;
      if (i === 0) { st.arp = pick(ARP8); st.at = tones(S.ch, 62, 81); }
      const k = st.arp[i];
      if (k != null && S.bar % 2 === 1) INS.pluck(nv(th), S.t + rand(0, 0.01), st.at[Math.min(k, st.at.length - 1)], { vel: rand(0.05, 0.08), dec: 2, bright: 4, saw: 0.15, wet: 0.5 });
    },
  },

  // ---------- Act VI ----------
  // the Drained Sea: 50 bpm, no beat, C aeolian. A low bowed drone on C and G, slow drips as soft pings, the vault's
  // groans (the ice-song an octave and a half down) more often as the black water rises (MOOD.deep); in a fight a low
  // taiko every second bar under the strings' ostinato on the root; a hearth caught (MOOD.hearth): its motif on a soft horn
  // and a warm chord; while the names fall (MOOD.names) the drone drops out and a high bell rings each name
  drained: {
    bpm: 50, beats: 4, sub: 2, bpc: 2, gain: 1.3, scale: [0, 2, 3, 5, 7, 8, 10],
    progs: [['Cm', 'Ab', 'Cm', 'G'], ['Cm', 'Fm', 'Ab', 'G'], ['Ab', 'Eb', 'Fm', 'Cm'], ['Cm', 'Bb', 'Ab', 'Cm']],
    bar(S) {
      const { th, t, bd, ch } = S, st = th.st, nm = MOOD.names;
      if (!nm && S.bar % 4 === 0) { INS.drone(nv(th), t, 36, bd * 4 + 2, { vel: 0.1, att: 2, cut: 260 }); INS.drone(nv(th), t + 0.3, 43, bd * 4 + 2, { vel: 0.05, att: 2.4, cut: 300 }); }
      if (S.nc && !nm) { st.pv = voicing(ch, 48, 63, st.pv, 3); INS.strings(nv(th), t, st.pv, S.cd + 0.6, { vel: 0.09, att: 3, rel: 3.5, cut: 520, wet: 0.55 }); }
      // drips
      for (let k = 0; k < 2; k++) if (chance(0.45)) INS.bell(nv(th), t + rand(0, bd), pick([79, 84, 86, 91]), { vel: 0.018, dec: 1.4, wet: 0.95 });
      // the vault's groan, falling, an octave and a half under the ice-song
      if (t >= (st.groan ??= t + rand(2, 6))) { INS.iceSong(nv(th), t + rand(0, bd), { f: 600, f1: 120, d: rand(1.2, 1.8), vel: 0.07, wet: 0.9 }); st.groan = t + rand(5, 11) * (1 - 0.5 * MOOD.deep); }
      if (nm && chance(0.8)) INS.bell(nv(th), t + rand(0, bd * 0.5), pick([84, 88, 91]), { vel: 0.05, dec: 4, wet: 0.9 });
      if (MOOD.hearth) { MOOD.hearth = 0; hearthMotif(th, t, S.sd * 2, { vel: 0.14 }); INS.strings(nv(th), t + bd, voicing(chordOf('Ab'), 51, 67, null, 4), bd * 1.5, { vel: 0.15, att: 0.8, rel: 2, cut: 1200, wet: 0.45 }); }
    },
    step(S) {
      if (S.lvl > 0.3 && S.i % 4 === 0) INS.ost(nv(S.th), S.t, bassNote(S.ch, 36), S.sd * 3, 0.07 * S.lvl, { br: 4 });
      if (S.lvl > 0.5 && S.i === 0 && S.bar % 2 === 0) INS.taiko(nv(S.th), S.t, 0.35 * S.lvl, { f: 62, dec: 1.2 });
    },
  },

  // the Ketos: 6/8 at 96 bpm, D dorian. A slow rowing figure in the low strings (a pull on beats 1 and 4, the stroke Keyx
  // sang at the oars) and over it one held high tone, the lure's, pure and never wavering. Phase 2: the rowing breaks into
  // slams, brass in fourths. Phase 3 (MOOD.blind): the drums stop; the rowing in pizzicato, a bell and a heartbeat, so
  // every sound she makes is heard
  ketos: {
    bpm: 96, beats: 6, sub: 1, gain: 0.95, int: 'always', order: [0], scale: [2, 4, 5, 7, 9, 11, 0],
    progs: [['Dm', 'C', 'Dm', 'G'], ['Dm', 'Am', 'C', 'Dm'], ['G', 'Dm', 'C', 'Am'], ['Dm', 'G', 'Am', 'Dm']],
    bar(S) {
      const { th, t, bd, ch, sd } = S, st = th.st, ph = MOOD.phase, blind = MOOD.blind || ph >= 2, r = bassNote(ch, 38);
      // the lure's tone: a pure sine, held, never wavering (none once it is blind)
      if (!blind && S.bar % 4 === 0) tn(nv(th), t, { f: mf(86), a: 1.2, pk: 0.035, d: bd * 4 });
      if (blind) {
        for (const k of [0, 3]) INS.pluck(nv(th), t + k * sd, r + (k ? 7 : 0), { vel: 0.12, dec: 0.8, bright: 2, wet: 0.4 });
        if (S.bar % 2 === 0) INS.bell(nv(th), t + sd * 1.5, 74, { vel: 0.05, dec: 4, wet: 0.85 });
        thump(nv(th), t, 0.5); thump(nv(th), t + 0.32, 0.35);
        return;
      }
      if (ph === 1) {
        // slams: the rowing broken, brass in fourths
        INS.brass(nv(th), t, [r, r + 5, r + 10], sd * 1.2, { vel: 0.28, att: 0.02, rel: 0.3, bright: 1800, drive: 1.5 });
        INS.brass(nv(th), t + sd * 3, [r + 5, r + 10], sd * 0.9, { vel: 0.22, att: 0.02, rel: 0.3, bright: 1600, drive: 1.4 });
      } else {
        // the pull on 1 and 4
        INS.strings(nv(th), t, [r, r + 7], sd * 2.2, { vel: 0.2, att: 0.15, rel: 0.6, cut: 700 });
        INS.strings(nv(th), t + sd * 3, [r + 2, r + 9], sd * 2.2, { vel: 0.17, att: 0.15, rel: 0.6, cut: 650 });
      }
      st.pv = voicing(ch, 57, 72, st.pv, 3);
      INS.strings(nv(th), t, st.pv, bd, { vel: 0.08, att: 0.4, rel: 0.8, cut: 1400, wet: 0.4 });
      if (S.bar % 2 === 0) INS.choir(nv(th), t, voicing(ch, 50, 62, null, 3), bd * 2, { vel: 0.12, att: 0.8, rel: 1.4, vowel: 'u', wet: 0.5 });
    },
    step(S) {
      const blind = MOOD.blind || MOOD.phase >= 2;
      if (blind) return;
      if (S.i === 0) INS.taiko(nv(S.th), S.t, 0.45, { f: 64, dec: 1 });
      if (S.i === 3) INS.taiko(nv(S.th), S.t, 0.3, { f: 74, dec: 0.8 });
      if (MOOD.phase === 1 && S.i === 5) INS.tom(nv(S.th), S.t, 0.2, { f: 150 });
    },
  },

  // the Bottom: 44 bpm, C phrygian. A sub drone and near silence, the Gate theme's figure at three-quarter pace low in the
  // register and in dark filtered voices as its bed; its lead quotes by turns the heads of the crypt's, the forest's and
  // the town's tunes, slowed and darkened. After her fire (MOOD.lit): the drone gone, the hearth motif on a flute every
  // 16 bars, the Gate's figure in C major
  bottom: {
    bpm: 44, beats: 4, sub: 2, bpc: 2, gain: 1.35,
    get scale() { return MOOD.lit ? [0, 2, 4, 5, 7, 9, 11] : [0, 1, 3, 5, 7, 8, 10]; },
    get progs() { return MOOD.lit ? [['C', 'F', 'C', 'G'], ['Am', 'F', 'C', 'G'], ['F', 'C', 'Dm', 'C']] : [['Cm', 'Db', 'Cm', 'Bb'], ['Cm', 'Ab', 'Fm', 'G'], ['Cm', 'Eb', 'Bb', 'G'], ['Fm', 'Cm', 'Db', 'G']]; },
    bar(S) {
      const { th, t, bd, ch, sd } = S, st = th.st, lit = MOOD.lit;
      if (!lit && S.bar % 4 === 0) INS.drone(nv(th), t, 24, bd * 4 + 2, { vel: 0.16, att: 2.4, cut: 150 });
      // the Gates' ominous call, slowed and low: root, flat second (a second up, after the fire), root
      if (S.nc && th.ci === 0) {
        const r = bassNote(chordOf(th.prog[2]), 33), h = t + bd;
        INS.brass(nv(th), h, [r], bd * 0.8, { vel: lit ? 0.1 : 0.12, att: 0.4, rel: 0.8, bright: lit ? 900 : 420, wet: 0.6 });
        INS.brass(nv(th), h + bd * 0.9, [r + (lit ? 2 : 1)], bd * 0.35, { vel: 0.1, att: 0.2, rel: 0.5, bright: lit ? 900 : 420, wet: 0.6 });
        INS.brass(nv(th), h + bd * 1.35, [r], bd * 1.1, { vel: 0.11, att: 0.3, rel: 1.2, bright: lit ? 900 : 420, wet: 0.6 });
      }
      if (S.nc) { st.pv = voicing(ch, lit ? 52 : 45, lit ? 69 : 60, st.pv, 3); INS.strings(nv(th), t, st.pv, S.cd + 0.8, { vel: lit ? 0.12 : 0.07, att: 3, rel: 3.5, cut: lit ? 1300 : 420, wet: 0.55 }); }
      if (!lit && S.bar % 8 === 4) {
        // the drowned places, heard: a head of the crypt's, the forest's or the town's tune, slow, low, filtered
        const k = (st.q = ((st.q ?? -1) + 1) % 3), mel = MAIN[k % MAIN.length].slice(0, 5).map(([m, b]) => [m - 24 + (k === 2 ? 3 : 0), b]);
        let x = t;
        for (const [m, b] of mel) { INS.strings(nv(th), x, [m], b * sd * 2.6, { vel: 0.07, att: 0.4, rel: 0.8, cut: 380, wet: 0.7 }); x += b * sd * 2.66; }
      }
      if (lit && S.bar % 16 === 8) hearthMotif(th, t, sd * 2, { flute: true, major: true, vel: 0.08 });
      if (!lit && chance(0.25)) INS.whisper(nv(th), t + rand(0, bd * 0.5), rand(3, 5), { vel: 0.06, wet: 0.7 });
    },
    step(S) {
      if (S.lvl > 0.3 && S.i % 4 === 0) INS.ost(nv(S.th), S.t, bassNote(S.ch, 36), S.sd * 3, 0.06 * S.lvl, { br: 4 });
      if (S.lvl > 0.5 && S.i === 0 && S.bar % 2 === 0) thump(nv(S.th), S.t, 0.32 * S.lvl);
    },
  },

  // the Shade: each borrowed form plays Act I's boss figure a fourth lower in muffled voices, with its own lead (form 1
  // brass, 2 plucked strings, 3 drums); form 4: silence but a heartbeat and the hearth motif struggling in the bass, a
  // note at a time
  shade: {
    bpm: 108, beats: 4, sub: 4, gain: 1.15, int: 'always', order: [0], scale: [9, 11, 0, 2, 4, 5, 7],
    get drums() { return MOOD.form === 3 ? 'boss' : null; },
    progs: [['Am', 'F', 'G', 'E'], ['Am', 'F', 'Dm', 'E'], ['Am', 'Bb', 'Am', 'G'], ['Gm', 'Eb', 'F', 'D']],
    bar(S) {
      const { th, t, bd, ch, sd } = S, st = th.st, f = MOOD.form || 1, r = bassNote(ch, 33);
      if (f >= 4) {
        thump(nv(th), t, 0.6); thump(nv(th), t + 0.3, 0.42);
        if (S.bar % 2 === 0) { const [m, b] = MOTIF6[(st.m6 = ((st.m6 ?? -1) + 1) % 3)]; INS.brass(nv(th), t + bd * 0.25, [m - 12], b * sd * 3, { vel: 0.12, att: 0.4, rel: 1, bright: 380, wet: 0.5 }); }
        return;
      }
      INS.brass(nv(th), t, [r, r + 7, r + 12], bd * 0.42, { vel: 0.2, att: 0.05, rel: 0.25, bright: 900, drive: 1.3, wet: 0.35 });
      st.pv = voicing(ch, 57, 72, st.pv, 3);
      INS.strings(nv(th), t, st.pv, bd - 0.1, { vel: 0.11, att: 0.3, rel: 0.6, cut: 900, wet: 0.35 });
      if (f === 2 && S.bar % 2 === 0) INS.choir(nv(th), t, voicing(ch, 52, 64, null, 3), bd * 0.8, { vel: 0.12, att: 0.2, rel: 0.8, vowel: 'u', wet: 0.5 });
    },
    step(S) {
      const { th, i } = S, f = MOOD.form || 1;
      if (f >= 4) return;
      if (S.bar % 2 === 1 && (i === 6 || i === 10 || i === 14)) {
        const r = bassNote(S.ch, 45);
        if (f === 2) INS.pluck(nv(th), S.t, r + 12, { vel: 0.12, dec: 0.6, bright: 3, wet: 0.3 });
        else INS.brass(nv(th), S.t, [r, r + 7], i === 14 ? 0.1 : 0.16, { vel: 0.16, att: 0.015, rel: 0.12, bright: 1200, drive: 1.3 });
      }
    },
  },

  // her fire (the act's end, a variant of the sea lit): 60 bpm, C major. The hearth motif harmonised, then the lantern's and
  // the sea-light's enter and the three resolve together; each peak catching (MOOD.answer) one low bell on the motif's
  // notes; at the last line (MOOD.hold) a held chord
  pherousa: {
    bpm: 60, beats: 4, sub: 2, gain: 1.0, order: [0], scale: [0, 2, 4, 5, 7, 9, 11],
    progs: [['C', 'F', 'C', 'G'], ['Am', 'F', 'C', 'G'], ['F', 'C', 'Dm', 'G'], ['C', 'G', 'F', 'C']],
    bar(S) {
      const { th, t, bd, ch, sd } = S, st = th.st;
      if (S.bar % 8 === 0) INS.drone(nv(th), t, 36, bd * 8 + 2, { vel: 0.1 });
      st.pv = voicing(ch, 55, 71, st.pv, 4);
      INS.strings(nv(th), t, st.pv, bd + 0.3, { vel: 0.15, att: 1, rel: 2, cut: 1500, wet: 0.4 });
      if (S.bar % 2 === 0) INS.choir(nv(th), t, voicing(ch, 60, 72, null, 3), bd * 2, { vel: 0.11, att: 1.2, rel: 2, vowel: 'a', wet: 0.55 });
      if (S.bar % 12 === 0) hearthMotif(th, t + bd * 0.25, sd * 2, { major: true, vel: 0.15, bright: 1100 });
      if (S.bar % 12 === 4) motif(th, t + bd * 0.25, sd * 1.8, { vel: 0.1, wet: 0.6, tr: -9 });
      if (S.bar % 12 === 8) seaMotif(th, t + bd * 0.25, sd * 2.4, { vel: 0.1, brass: 0.1, bright: 1300, tr: -2, oct: 12 });
      if (MOOD.answer) { MOOD.answer = 0; const m = MOTIF6[(st.pk = ((st.pk ?? -1) + 1) % 3)][0] - 12; INS.bell(nv(th), t, m + 12, { vel: 0.08, dec: 5, wet: 0.8 }); tn(nv(th), t, { f: mf(m), a: 0.01, pk: 0.1, d: 3 }); }
      if (MOOD.hold) { MOOD.hold = 0; INS.strings(nv(th), t, [48, 55, 60, 64, 67, 72], bd * 2.5, { vel: 0.22, att: 0.8, rel: 3, cut: 1800, wet: 0.5 }); INS.choir(nv(th), t, [60, 64, 67, 72], bd * 2.5, { vel: 0.16, att: 0.9, rel: 3, vowel: 'a', wet: 0.6 }); }
      if (chance(0.3)) INS.bell(nv(th), t + rand(0, bd), pick([84, 86, 88, 91]), { vel: 0.025, dec: 5, wet: 0.95 });
    },
    step(S) {
      const { th, i } = S, st = th.st;
      if (i === 0) { st.arp = pick(ARP8); st.at = tones(S.ch, 60, 79); }
      const k = st.arp[i];
      if (k != null && S.bar % 2 === 1) INS.pluck(nv(th), S.t + rand(0, 0.01), st.at[Math.min(k, st.at.length - 1)], { vel: rand(0.05, 0.08), dec: 2, bright: 4, saw: 0.15, wet: 0.5 });
    },
  },

  // ---------- Act VII ----------
  thaw: thawDef(false),
  thawGreen: thawDef(true),
  tarn: tarnDef(false),
  tarnGreen: tarnDef(true),

  // ---------- Act VIII ----------
  // the Tindergrass: 4/4 at 84 bpm, D Dorian. Reaped fields in early autumn: a plucked string in slow chords, a frame
  // drum at a walking pace, a flute's phrase every eight bars. In a fight the drum fills in and a low string enters. A
  // banked fire woken (MOOD.hearth): the hearth motif, rising.
  tinder: {
    bpm: 84, beats: 4, sub: 2, bpc: 2, gain: 1.2, order: [0], scale: [2, 4, 5, 7, 9, 11, 0],
    progs: [['Dm', 'G', 'Dm', 'C'], ['Dm', 'Am', 'G', 'Dm'], ['F', 'G', 'Dm', 'Dm'], ['Dm', 'C', 'G', 'Dm']],
    bar(S) {
      const { th, t, bd, ch, sd } = S, st = th.st;
      if (S.nc) { st.pv = voicing(ch, 53, 70, st.pv, 4); st.pv.forEach((m, k) => INS.pluck(nv(th), t + k * 0.05, m, { vel: 0.13, dec: 2.8, bright: 4, saw: 0.3, wet: 0.4 })); }
      INS.pluck(nv(th), t, bassNote(ch, 38) + (S.nc ? 0 : 7), { vel: 0.2, dec: 2.0, bright: 3, saw: 0.35 });
      if (S.bar % 8 === 2 && th.prog) phrase(th, t, genMelody([0, 1, 2, 3].map((k) => chordOf(th.prog[k])), 2, S.d.scale, 69, 86, 77, 0.18), bd / 2, { vel: 0.1, wet: 0.55 });
      if (MOOD.hearth) { MOOD.hearth = 0; hearthMotif(th, t, sd * 2, { major: true, vel: 0.16, bright: 900 }); }
    },
    step(S) {
      const { th, i, lvl, t } = S;
      if (i === 0) handDrum(nv(th), t, 0.26); else if (i === 4) handDrum(nv(th), t, 0.16); else if (i === 3 || i === 6) handDrum(nv(th), t, 0.09, true);
      if (lvl > 0.3) { if (i === 2 || i === 5 || i === 7) handDrum(nv(th), t, 0.2 * lvl, i !== 2); if (i % 2 === 0) INS.ost(nv(th), t, bassNote(S.ch, 38), S.sd * 1.7, 0.1 * lvl, { br: 6 }); }
    },
  },
  // the Vigil House: 54 bpm, no beat, A Phrygian. A school that does not sleep: one bell on the hour of each chord, a low
  // drone under it, single high notes like a lamp guttering. In a fight a slow low string and a far drum.
  vigil: {
    bpm: 54, beats: 4, sub: 2, bpc: 2, gain: 2.6, order: [0], scale: [9, 10, 0, 2, 4, 5, 7],
    progs: [['Am', 'Bb', 'Am', 'Dm'], ['Am', 'Gm', 'Bb', 'Am'], ['Dm', 'Bb', 'Am', 'Am']],
    bar(S) {
      const { th, t, ch, bd } = S, r = bassNote(ch, 45);
      if (S.nc) { INS.bell(nv(th), t, r + 12, { vel: 0.1, dec: 7, wet: 0.8 }); INS.brass(nv(th), t, [r - 12, r - 5], bd * 1.9, { vel: 0.12, att: 0.6, rel: 1.2, bright: 500, wet: 0.5 }); }
    },
    step(S) {
      const { th, t, lvl } = S;
      if (chance(0.16)) glass(nv(th), t, pick(chance(0.7) ? tones(S.ch, 72, 90) : scaleTones(S.d.scale, 72, 90)), rand(0.04, 0.065));
      if (lvl > 0.3 && S.i % 4 === 0) INS.ost(nv(th), t, bassNote(S.ch, 45), S.sd * 3, 0.09 * lvl, { br: 5 });
      if (lvl > 0.5 && S.i === 0) INS.taiko(nv(th), t, 0.3 * lvl, { f: 62, dec: 1.2 });
    },
  },
  // Aithon: 4/4 at 120 bpm, D Dorian. A beast at work, not a villain: a heavy drum on the yoke's step, low horns in
  // fifths, the frame drum driving from the second phase. When he lies down (MOOD.rest) the drums stop on the beat and
  // the rest motif plays alone.
  aithon: {
    bpm: 120, beats: 4, sub: 4, gain: 1.25, int: 'always', order: [0], scale: [2, 4, 5, 7, 9, 11, 0],
    progs: [['Dm', 'C', 'Dm', 'G'], ['Dm', 'F', 'G', 'Dm'], ['Dm', 'C', 'G', 'Dm']],
    bar(S) {
      const { th, t, bd, ch } = S, st = th.st, r = bassNote(ch, 38);
      if (MOOD.rest) return;
      INS.brass(nv(th), t, [r, r + 7], bd * 0.9, { vel: 0.28, att: 0.1, rel: 0.6, bright: 1000, wet: 0.4 });
      st.pv = voicing(ch, 50, 65, st.pv, 3);
      if (S.bar % 2 === 0) st.pv.forEach((m, k) => INS.pluck(nv(th), t + k * 0.02, m, { vel: 0.13, dec: 1.4, bright: 5, saw: 0.4, wet: 0.3 }));
    },
    step(S) {
      const { th, i, t } = S, st = th.st, ph = MOOD.phase;
      if (MOOD.rest) { if (!st.sat && i % 4 === 0) { st.sat = true; INS.taiko(nv(th), t, 0.5, { f: 58, dec: 1.4 }); restMotif(() => nv(th), t + S.sd * 4, S.sd * 5, { vel: 0.2 }); } return; }
      st.sat = false;
      if (i === 0 || i === 8) INS.taiko(nv(th), t, 0.5, { f: 60, dec: 0.9 });
      if (i === 6 || i === 14) INS.taiko(nv(th), t, 0.28, { f: 72, dec: 0.6 });
      if (ph >= 1) { if (KD_LO[i]) handDrum(nv(th), t + rand(0, 0.005), KD_LO[i] * 0.4); if (KD_HI[i]) handDrum(nv(th), t + rand(0, 0.005), KD_HI[i] * 0.26, true); }
      if (ph >= 2 && i % 2 === 0) INS.ost(nv(th), t, bassNote(S.ch, 38), S.sd * 1.6, 0.11, { br: 6 });
    },
  },
  // ---------- Act IX ----------
  // the Ridge of Fires: 4/4 at 60 bpm, E Aeolian. A midwinter night on a bare ridge: a low drone in fifths, a plucked
  // string in slow chords, a shepherd's phrase every eight bars. In a fight a frame drum at a walk. A fire lit
  // (MOOD.hearth): the hearth motif.
  ridge: {
    bpm: 60, beats: 4, sub: 2, bpc: 2, gain: 1.9, order: [0], scale: [4, 6, 7, 9, 11, 0, 2],
    progs: [['Em', 'C', 'Em', 'D'], ['Em', 'Am', 'C', 'Em'], ['C', 'D', 'Em', 'Em']],
    bar(S) {
      const { th, t, bd, ch, sd } = S, st = th.st, r = bassNote(ch, 40);
      if (S.nc) { INS.brass(nv(th), t, [r - 12, r - 5], bd * 1.9, { vel: 0.1, att: 0.7, rel: 1.4, bright: 420, wet: 0.5 }); st.pv = voicing(ch, 52, 69, st.pv, 3); st.pv.forEach((m, k) => INS.pluck(nv(th), t + k * 0.09, m, { vel: 0.1, dec: 3.2, bright: 3, saw: 0.2, wet: 0.5 })); }
      if (S.bar % 8 === 3 && th.prog) phrase(th, t, genMelody([0, 1, 2, 3].map((k) => chordOf(th.prog[k])), 2, S.d.scale, 71, 88, 79, 0.2), bd / 2, { vel: 0.09, wet: 0.6 });
      if (MOOD.hearth) { MOOD.hearth = 0; hearthMotif(th, t, sd * 2, { major: false, vel: 0.15, bright: 800 }); }
    },
    step(S) {
      const { th, i, lvl, t } = S;
      if (chance(0.06)) glass(nv(th), t, pick(tones(S.ch, 76, 91)), rand(0.03, 0.05));
      if (lvl > 0.3) { if (i === 0) handDrum(nv(th), t, 0.24 * lvl); else if (i === 3 || i === 6) handDrum(nv(th), t, 0.14 * lvl, true); if (i % 4 === 0) INS.ost(nv(th), t, bassNote(S.ch, 40), S.sd * 3, 0.08 * lvl, { br: 5 }); }
    },
  },
  // the Hollow: 3/4 at 66 bpm, G Dorian. Warm and sleepless under the roots: a lullaby that keeps starting again, a
  // plucked bass on the one, two soft answers, a low drum far off. In a fight the hand drum takes the two and the three.
  hollow: {
    bpm: 66, beats: 3, sub: 2, bpc: 2, gain: 1.8, order: [0], scale: [7, 9, 10, 0, 2, 4, 5],
    progs: [['Gm', 'C', 'Gm', 'F'], ['Gm', 'Bb', 'C', 'Gm'], ['Bb', 'F', 'Gm', 'Gm']],
    bar(S) {
      const { th, t, bd, ch } = S, st = th.st;
      INS.pluck(nv(th), t, bassNote(ch, 43), { vel: 0.17, dec: 2.2, bright: 3, saw: 0.3 });
      if (S.nc) st.pv = voicing(ch, 55, 70, st.pv, 3);
      if (S.bar % 4 === 1 && th.prog) phrase(th, t, genMelody([ch, ch], 3, S.d.scale, 67, 82, 74, 0.1), bd / 3, { vel: 0.085, wet: 0.55 });
      if (S.bar % 8 === 0) INS.taiko(nv(th), t, 0.16, { f: 55, dec: 1.6 });
    },
    step(S) {
      const { th, i, lvl, t } = S, st = th.st;
      if ((i === 2 || i === 4) && st.pv) INS.pluck(nv(th), t, st.pv[(i >> 1) % st.pv.length], { vel: 0.07, dec: 1.6, bright: 4, saw: 0.15, wet: 0.45 });
      if (lvl > 0.3 && (i === 2 || i === 4)) handDrum(nv(th), t, 0.2 * lvl, i === 4);
    },
  },
  // Mandrakoukos: 4/4 at 104 bpm, E Aeolian. A big tired thing stamping: the drum is his boot (one and three), low
  // brass in fifths, the frame drum from his second phase. When he sits down (MOOD.rest) the rest motif, alone.
  mandra: {
    bpm: 104, beats: 4, sub: 4, gain: 1.25, int: 'always', order: [0], scale: [4, 6, 7, 9, 11, 0, 2],
    progs: [['Em', 'D', 'Em', 'C'], ['Em', 'G', 'D', 'Em'], ['Em', 'C', 'D', 'Em']],
    bar(S) {
      const { th, t, bd, ch } = S, st = th.st, r = bassNote(ch, 40);
      if (MOOD.rest) return;
      INS.brass(nv(th), t, [r, r + 7], bd * 0.9, { vel: 0.26, att: 0.12, rel: 0.6, bright: 900, wet: 0.4 });
      st.pv = voicing(ch, 52, 67, st.pv, 3);
      if (S.bar % 2 === 1) st.pv.forEach((m, k) => INS.pluck(nv(th), t + k * 0.02, m, { vel: 0.12, dec: 1.4, bright: 5, saw: 0.4, wet: 0.3 }));
    },
    step(S) {
      const { th, i, t } = S, st = th.st, ph = MOOD.phase;
      if (MOOD.rest) { if (!st.sat && i % 4 === 0) { st.sat = true; INS.taiko(nv(th), t, 0.5, { f: 54, dec: 1.6 }); restMotif(() => nv(th), t + S.sd * 4, S.sd * 5, { vel: 0.2 }); } return; }
      st.sat = false;
      if (i === 0 || i === 8) INS.taiko(nv(th), t, 0.55, { f: 54, dec: 1.0 });
      if (i === 11 || i === 14) INS.taiko(nv(th), t, 0.26, { f: 70, dec: 0.6 });
      if (ph >= 1) { if (KD_LO[i]) handDrum(nv(th), t + rand(0, 0.005), KD_LO[i] * 0.36); if (KD_HI[i]) handDrum(nv(th), t + rand(0, 0.005), KD_HI[i] * 0.24, true); }
      if (ph >= 2 && i % 2 === 0) INS.ost(nv(th), t, bassNote(S.ch, 40), S.sd * 1.6, 0.1, { br: 6 });
    },
  },
  // the Lame Chief: 3/4 at 132 bpm, G Dorian. He counts to three: a drum on the one, the hand drum on the two and a
  // late, limping three; a plucked figure that never gets past its third note; brass in his last phase. When he sits
  // down (MOOD.rest) one low drum and the rest motif.
  chief: {
    bpm: 132, beats: 3, sub: 2, gain: 1.2, int: 'always', order: [0], scale: [7, 9, 10, 0, 2, 4, 5],
    progs: [['Gm', 'F', 'Gm', 'C'], ['Gm', 'Bb', 'F', 'Gm'], ['C', 'Bb', 'Gm', 'Gm']],
    bar(S) {
      const { th, t, bd, ch } = S, r = bassNote(ch, 43), ph = MOOD.phase;
      if (MOOD.rest) return;
      if (ph >= 2) INS.brass(nv(th), t, [r, r + 7], bd * 0.95, { vel: 0.22, att: 0.1, rel: 0.5, bright: 1000, wet: 0.4 });
      if (S.bar % 4 === 3 && th.prog) phrase(th, t, genMelody([ch, ch], 3, S.d.scale, 67, 82, 74, 0.12), bd / 3, { vel: 0.08, wet: 0.5 });
    },
    step(S) {
      const { th, i, t } = S, st = th.st, ph = MOOD.phase;
      if (MOOD.rest) { if (!st.sat) { st.sat = true; INS.taiko(nv(th), t, 0.45, { f: 56, dec: 1.6 }); restMotif(() => nv(th), t + S.sd * 3, S.sd * 4, { vel: 0.2 }); } return; }
      st.sat = false;
      const tn3 = tones(S.ch, 55, 72);
      if (i === 0 || i === 2 || i === 4) INS.pluck(nv(th), t + (i === 4 ? S.sd * 0.3 : 0), tn3[(i >> 1) % tn3.length], { vel: 0.13, dec: 0.9, bright: 5, saw: 0.35, wet: 0.3 });
      if (i === 0) INS.taiko(nv(th), t, 0.44, { f: 60, dec: 0.9 });
      else if (i === 2) handDrum(nv(th), t, 0.22);
      else if (i === 4) handDrum(nv(th), t + S.sd * 0.3, 0.2, true);
      if (ph >= 1 && i % 2 === 1) INS.ost(nv(th), t, bassNote(S.ch, 43), S.sd * 0.9, 0.09, { br: 6 });
    },
  },
  // Ragna: 3/4 at 126 bpm, A Phrygian. A lesson that will not end: a bell on every bar line, a low string figure that
  // never rests, a drum from her second phase, brass in her third. When she sleeps (MOOD.rest) one last bell and the
  // rest motif, alone.
  ragna: {
    bpm: 126, beats: 3, sub: 2, gain: 1.15, int: 'always', order: [0], scale: [9, 10, 0, 2, 4, 5, 7],
    progs: [['Am', 'Bb', 'Am', 'Dm'], ['Am', 'Gm', 'Bb', 'Am'], ['Dm', 'Bb', 'Gm', 'Am']],
    bar(S) {
      const { th, t, bd, ch } = S, r = bassNote(ch, 45), ph = MOOD.phase;
      if (MOOD.rest) return;
      INS.bell(nv(th), t, r + 24, { vel: 0.11, dec: 2.4, wet: 0.6 });
      if (ph >= 2) INS.brass(nv(th), t, [r, r + 7], bd * 0.95, { vel: 0.24, att: 0.1, rel: 0.5, bright: 1100, wet: 0.4 });
      if (S.bar % 4 === 2 && th.prog) phrase(th, t, genMelody([ch, ch], 3, S.d.scale, 69, 84, 76, 0.12), bd / 3, { vel: 0.085, wet: 0.5 });
    },
    step(S) {
      const { th, i, t } = S, st = th.st, ph = MOOD.phase;
      if (MOOD.rest) { if (!st.sat) { st.sat = true; INS.bell(nv(th), t, 69, { vel: 0.14, dec: 6, wet: 0.8 }); restMotif(() => nv(th), t + S.sd * 3, S.sd * 4, { vel: 0.2 }); } return; }
      st.sat = false;
      const tn3 = tones(S.ch, 45, 64);
      INS.ost(nv(th), t, tn3[[0, 1, 2, 1, 0, 2][i] % tn3.length], S.sd * 0.9, 0.1, { br: 6 });
      if (ph >= 1) { if (i === 0) INS.taiko(nv(th), t, 0.42, { f: 62, dec: 0.9 }); else if (i === 2 || i === 4) handDrum(nv(th), t, 0.2, i === 4); }
    },
  },

  // ---------- Act X ----------
  // the Threshing Floors: 7/8 (3 + 2 + 2) at an easy walk, D Hijaz. High noon in the corn: a plucked lute keeps the
  // dance's limp, a hand drum on its three accents, a reed-like line now and then; in a fight the drum fills in and a low
  // string doubles the lute. The first bright folk tune of the game.
  floors: {
    bpm: 176, beats: 7, sub: 1, bpc: 2, gain: 1.5, order: [0], scale: [2, 3, 6, 7, 9, 10, 0],
    progs: [['D', 'Cm', 'D', 'Gm'], ['D', 'Eb', 'Cm', 'D'], ['Gm', 'D', 'Eb', 'D']],
    bar(S) {
      const { th, t, bd, ch } = S, st = th.st;
      if (S.nc) { st.pv = voicing(ch, 50, 66, st.pv, 3); INS.strings(nv(th), t, st.pv, bd * 1.9, { vel: 0.07, att: 0.8, rel: 1.4, cut: 1500, wet: 0.45 }); }
      if (S.bar % 4 === 1 && th.prog) phrase(th, t, genMelody([0, 1, 2, 3].map((k) => chordOf(th.prog[k])), 3, S.d.scale, 74, 88, 81, 0.18), bd / 3.5, { vel: 0.075, wet: 0.5 });
    },
    step(S) {
      const { th, i, t, lvl } = S, tn = tones(S.ch, 57, 74);
      if (i === 0) { handDrum(nv(th), t, 0.2); INS.pluck(nv(th), t, bassNote(S.ch, 38), { vel: 0.18, dec: 1.0, bright: 3, saw: 0.3 }); }
      else if (i === 3 || i === 5) handDrum(nv(th), t, 0.12, true);
      if (i === 0 || i === 3 || i === 5 || chance(0.35)) INS.pluck(nv(th), t + rand(0, 0.008), tn[(i * 2 + S.bar) % tn.length], { vel: rand(0.06, 0.09), dec: 0.7, bright: 5, saw: 0.25, wet: 0.3 });
      if (lvl > 0.3 && (i === 1 || i === 4 || i === 6)) handDrum(nv(th), t, 0.12 * lvl, true);
      if (lvl > 0.5 && i === 0) INS.ost(nv(th), t, bassNote(S.ch, 38), S.sd * 2.8, 0.1 * lvl, { br: 5 });
    },
  },
  // the Drakos's Water: 60 bpm, no beat, G Dorian. A dry gully in the heat: one long low string, a stone knocked now
  // and then, glass notes like water that is not there yet; in a fight a slow drum from up the gully (his step).
  gully: {
    bpm: 60, beats: 4, sub: 2, bpc: 2, gain: 3.2, order: [0], scale: [7, 9, 10, 0, 2, 4, 5],
    progs: [['Gm', 'C', 'Gm', 'Dm'], ['Gm', 'Bb', 'C', 'Gm'], ['Dm', 'C', 'Gm', 'Gm']],
    bar(S) {
      const { th, t, ch, bd } = S, r = bassNote(ch, 43);
      if (S.nc) { INS.strings(nv(th), t, [r, r + 7, r + 12], bd * 1.9, { vel: 0.09, att: 1.0, rel: 1.6, cut: 1200, wet: 0.55 }); INS.pluck(nv(th), t + bd * 0.5, r + 12, { vel: 0.1, dec: 1.6, bright: 3, saw: 0.2, wet: 0.5 }); }
    },
    step(S) {
      const { th, t, lvl } = S;
      if (chance(0.1)) glass(nv(th), t, pick(scaleTones(S.d.scale, 72, 91)), rand(0.03, 0.05));
      if (chance(0.05)) handDrum(nv(th), t, 0.07, true);
      if (lvl > 0.3 && S.i % 4 === 0) INS.taiko(nv(th), t, 0.26 * lvl, { f: 56, dec: 1.2 });
      if (lvl > 0.5 && S.i % 2 === 0) INS.ost(nv(th), t, bassNote(S.ch, 43), S.sd * 1.8, 0.08 * lvl, { br: 4 });
    },
  },
  // the Lady of the Dance: 7/8 at a run, D Hijaz. The floors' own tune turned to a whirl: lute and hand drums, the reed
  // line high and quick, brass stabs from her second phase. When she stops (MOOD.rest): the drums cease and the rest motif
  // plays alone.
  kyra: {
    bpm: 300, beats: 7, sub: 1, gain: 1.5, int: 'always', order: [0], scale: [2, 3, 6, 7, 9, 10, 0],
    progs: [['D', 'Eb', 'D', 'Cm'], ['D', 'Gm', 'Eb', 'D'], ['Gm', 'Eb', 'Cm', 'D']],
    bar(S) {
      const { th, t, bd, ch } = S, r = bassNote(ch, 38), ph = MOOD.phase;
      if (MOOD.rest) return;
      INS.pluck(nv(th), t, r, { vel: 0.22, dec: 0.9, bright: 3, saw: 0.4 });
      if (ph >= 1) INS.brass(nv(th), t, [r + 12, r + 19], bd * 0.4, { vel: 0.17, att: 0.05, rel: 0.3, bright: 1200, wet: 0.35 });
      if (S.bar % 2 === 0 && th.prog) phrase(th, t, genMelody([ch, ch], 3, S.d.scale, 74, 91, 81, 0.22), bd / 7, { vel: 0.085, wet: 0.4 });
    },
    step(S) {
      const { th, i, t } = S, st = th.st, ph = MOOD.phase;
      if (MOOD.rest) { if (!st.sat && i === 0) { st.sat = true; handDrum(nv(th), t, 0.28); restMotif(() => nv(th), t + S.sd * 3, S.sd * 6, { vel: 0.2 }); } return; }
      st.sat = false;
      const tn = tones(S.ch, 57, 74);
      INS.pluck(nv(th), t + rand(0, 0.006), tn[(i + S.bar) % tn.length], { vel: rand(0.07, 0.1), dec: 0.5, bright: 5, saw: 0.3, wet: 0.3 });
      if (i === 0) handDrum(nv(th), t, 0.3); else if (i === 3 || i === 5) handDrum(nv(th), t, 0.2, true);
      if (ph >= 2 && (i === 2 || i === 6)) handDrum(nv(th), t, 0.14, true);
    },
  },
  // the Drakos: 2/4 at 88 bpm, C minor. A heavy foot and a big chest: a drum on every beat, low horns that hold one note
  // too long, a plucked figure that trips over itself (he is slow of wit, not evil). When he sits down in the water
  // (MOOD.rest): one drum, then the rest motif alone.
  drakos: {
    bpm: 88, beats: 2, sub: 4, gain: 1.3, int: 'always', order: [0], scale: [0, 2, 3, 5, 7, 8, 10],
    progs: [['Cm', 'Cm', 'Fm', 'G'], ['Cm', 'Ab', 'Fm', 'Cm'], ['Fm', 'Cm', 'G', 'Cm']],
    bar(S) {
      const { th, t, bd, ch } = S, r = bassNote(ch, 36);
      if (MOOD.rest) return;
      INS.brass(nv(th), t, [r, r + 7], bd * 0.95, { vel: 0.25, att: 0.2, rel: 0.7, bright: 650, wet: 0.45 });
    },
    step(S) {
      const { th, i, t } = S, st = th.st, ph = MOOD.phase;
      if (MOOD.rest) { if (!st.sat && i === 0) { st.sat = true; INS.taiko(nv(th), t, 0.4, { f: 52, dec: 1.4 }); restMotif(() => nv(th), t + S.sd * 4, S.sd * 5, { vel: 0.2 }); } return; }
      st.sat = false;
      if (i === 0 || i === 4) INS.taiko(nv(th), t, 0.5, { f: 52, dec: 1.1 });
      const tn = tones(S.ch, 48, 64), seq = [0, null, 1, 2, null, 1, 0, null];
      if (seq[i] != null) INS.pluck(nv(th), t + rand(0, 0.01), tn[seq[i] % tn.length], { vel: 0.1, dec: 0.6, bright: 4, saw: 0.4, wet: 0.3 });
      if (ph >= 1 && (i === 2 || i === 6)) handDrum(nv(th), t, 0.2, true);
      if (ph >= 2 && i % 2 === 1) INS.taiko(nv(th), t, 0.2, { f: 68, dec: 0.5 });
    },
  },

  // ---------- Act XI ----------
  // the Reedbeds: 63 bpm with no beat, E Aeolian (the pipe's Ousak on the way down: F for F♯). Dusk on the river's bank:
  // a cane pipe playing free phrases over a reed drone on E, a soft pluck when the chord turns, the water lapping at the
  // bank, a cricket, now and then a frog. In a fight a frame drum at a slow walk and a low string on E.
  reeds: {
    bpm: 63, beats: 4, sub: 2, bpc: 2, gain: 2.2, order: [0], scale: [4, 6, 7, 9, 11, 0, 2],
    progs: [['Em', 'D', 'Em', 'Em'], ['Em', 'Am', 'D', 'Em'], ['C', 'D', 'Em', 'Em'], ['Em', 'G', 'D', 'Em']],
    bar(S) {
      const { th, t, bd, ch } = S, st = th.st;
      if (S.bar % 4 === 0) reedDrone11(nv(th), t, 40, bd * 4 + 1.5, 0.03);
      if (S.nc) { const r = bassNote(ch, 40); INS.pluck(nv(th), t, r, { vel: 0.15, dec: 3, bright: 2.5, saw: 0.15, wet: 0.5 }); INS.pluck(nv(th), t + 0.12, r + 7, { vel: 0.085, dec: 2.6, bright: 3, saw: 0.15, wet: 0.5 }); }
      if (t >= (st.pipe ??= t + rand(0.5, 2))) st.pipe = pipeLine11(th, t + rand(0, bd * 0.5), ch, S.d.scale) + rand(2.5, 6);
      if (t >= (st.lap ??= t)) { const d = rand(2.6, 4.2); lap11(nv(th), t + rand(0, 0.6), d, rand(0.12, 0.2)); st.lap = t + d * rand(0.7, 1.1); }
      if (chance(0.3)) cricket11(nv(th), t + rand(0, bd), rand(0.035, 0.055));
      if (chance(0.12)) frog11(nv(th), t + rand(0, bd), rand(0.1, 0.14));
    },
    step(S) {
      const { th, i, lvl, t } = S;
      if (lvl > 0.3) { if (i === 0) handDrum(nv(th), t, 0.28 * lvl); else if (i === 5) handDrum(nv(th), t, 0.2 * lvl); else if (i === 3 || i === 7) handDrum(nv(th), t, 0.13 * lvl, true); }
      if (lvl > 0.5 && i % 4 === 0) INS.ost(nv(th), t, 40, S.sd * 3.2, 0.055 * lvl, { br: 5 });
    },
  },
  // the Bridge: 54 bpm, D Kurdi (D Phrygian). Night over the flood: a bowed lyra's phrase with its open string under it,
  // every other chord; a slow low drum like the water knocking at the piers; the flood's murmur; a warm strum when the
  // chord turns (the masons' lamps on the bank); a cold high note now and then (the moon). In a fight the drum comes
  // closer and a low string pulses on the root.
  bridge: {
    bpm: 54, beats: 4, sub: 2, bpc: 2, gain: 1.8, order: [0], scale: [2, 3, 5, 7, 9, 10, 0],
    progs: [['Dm', 'Eb', 'Dm', 'Cm'], ['Dm', 'Gm', 'Eb', 'Dm'], ['Bb', 'Cm', 'Eb', 'Dm'], ['Dm', 'F', 'Eb', 'Dm']],
    bar(S) {
      const { th, t, ch, sd } = S, st = th.st;
      if (t >= (st.flood ??= t)) { const d = rand(8, 11); river11(nv(th), t, d, 0.18, 520); st.flood = t + d * 0.55; }
      if (S.nc) {
        st.pv = voicing(ch, 50, 67, st.pv, 4);
        st.pv.forEach((m, k) => INS.pluck(nv(th), t + k * 0.06, m, { vel: 0.095, dec: 3.2, bright: 2.5, saw: 0.2, wet: 0.5 }));
        if (th.ci % 2 === 0) line11(th, t + sd, genMelody([ch, ch], 4, S.d.scale, 57, 77, 67, 0.2), sd * 2, lyra11, { vel: 0.06, wet: 0.5, drone: 50 });
      }
    },
    step(S) {
      const { th, i, lvl, t } = S;
      if (i === 0) waterDrum11(nv(th), t + rand(0, 0.04), 0.4); else if (i === 5) waterDrum11(nv(th), t + rand(0, 0.06), 0.22); else if (i === 3 && chance(0.3)) waterDrum11(nv(th), t + rand(0, 0.05), 0.14);
      if (chance(0.08)) glass(nv(th), t, pick(tones(S.ch, 79, 91)), rand(0.03, 0.05));
      if (lvl > 0.3) { if (i === 2 || i === 6) waterDrum11(nv(th), t, 0.27 * lvl); if (i === 7) handDrum(nv(th), t, 0.3 * lvl, true); }
      if (lvl > 0.5 && i % 2 === 0) INS.ost(nv(th), t, bassNote(S.ch, 38), S.sd * 1.7, 0.064 * lvl, { br: 5 });
    },
  },
  // the Master Mason: 7/8 (2 + 2 + 3) at 232 eighths, A Hijaz (A Phrygian dominant). The masons' work song turned hard:
  // the hammer on the chisel is the beat (one, three and five, the heave on five), a shawm calls the song and the masons'
  // voices answer it; from his second phase a low drum under the hammer and its light taps between the blows; in his last
  // the call a fifth higher, brass on the root, a string ostinato. While he stands stopped (MOOD.daze) the hammer is
  // still. When he sits down on the keystone (MOOD.rest): one last blow, soft, then the rest motif alone.
  mastoras: {
    bpm: 232, beats: 7, sub: 1, gain: 1.4, int: 'always', order: [0], scale: [9, 10, 1, 2, 4, 5, 7],
    progs: [['A', 'Bb', 'A', 'Gm'], ['A', 'Dm', 'Bb', 'A'], ['Dm', 'Gm', 'Bb', 'A'], ['A', 'Gm', 'Bb', 'A']],
    bar(S) {
      const { th, t, bd, ch, sd } = S, r = bassNote(ch, 45), ph = MOOD.phase;
      if (MOOD.rest) return;
      INS.pluck(nv(th), t, r - 12, { vel: 0.2, dec: 1.3, bright: 3, saw: 0.4 });
      INS.pluck(nv(th), t + sd * 4, r - 5, { vel: 0.145, dec: 1, bright: 3, saw: 0.4 });
      if (S.bar % 4 === 0) line11(th, t, ph >= 2 ? CALL11B : CALL11, sd, reed11, { zurna: true, vel: 0.165, wet: 0.35 });
      if (S.bar % 4 === 2) {
        const a = bassNote(ch, 45), vc = voicing(ch, 52, 64, null, 2);
        INS.choir(nv(th), t, [a, a + 7, a + 12], sd * 3.6, { vel: 0.17, att: 0.06, rel: 0.4, vowel: 'o', wet: 0.4 });
        INS.choir(nv(th), t + sd * 4, [a, ...vc], sd * 2.6, { vel: 0.19, att: 0.05, rel: 0.6, vowel: 'a', wet: 0.4 });
      }
      if (ph >= 2) INS.brass(nv(th), t + sd * 4, [r, r + 7], sd * 2.6, { vel: 0.2, att: 0.05, rel: 0.3, bright: 1300, wet: 0.35 });
    },
    step(S) {
      const { th, i, t } = S, st = th.st, ph = MOOD.phase;
      if (MOOD.rest) { if (!st.sat && i === 0) { st.sat = true; hammer11(nv(th), t, 0.3); restMotif(() => nv(th), t + S.sd * 4, S.sd * 5, { vel: 0.2 }); } return; }
      st.sat = false;
      if (!MOOD.daze && (i === 0 || i === 2 || i === 4)) hammer11(nv(th), t + rand(0, 0.006), i === 4 ? 0.55 : i === 0 ? 0.48 : 0.34);
      if (ph >= 1 && (i === 0 || i === 4)) INS.taiko(nv(th), t, i ? 0.24 : 0.29, { f: 56, dec: 0.8 });
      if (ph >= 1 && !MOOD.daze && (i === 1 || i === 3 || i === 6)) hammer11(nv(th), t, 0.14);
      if (ph >= 2) INS.ost(nv(th), t, bassNote(S.ch, 45) + (i === 4 ? 7 : 0), S.sd * 0.9, 0.06, { br: 6 });
    },
  },
  // the River's Stoicheio: 6/8 at 50 (two beats of three eighths), D minor with its seventh raised, a chord every two bars.
  // Deep and slow: a water drum on the two beats, a low drone, and a long line rising a chord tone each bar on a dark horn
  // until it is near the top, then breathing in again from the bottom; from its second phase the water figure running
  // under it and a low choir on 'u'; in its last the line doubled an octave up by strings and the drum on every turn of the
  // six. While it stops to the lamp's light (MOOD.daze) the drum is still. When it lies down in its bed (MOOD.rest): one
  // drum, then the rest motif.
  stoicheio: {
    bpm: 50, beats: 2, sub: 3, bpc: 2, gain: 1.5, int: 'always', order: [0], scale: [2, 4, 5, 7, 9, 10, 1],
    progs: [['Dm', 'A', 'Dm', 'Gm'], ['Dm', 'Bb', 'A', 'Dm'], ['Gm', 'A', 'Dm', 'Dm'], ['Dm', 'C#dim', 'A', 'Dm']],
    bar(S) {
      const { th, t, bd, ch } = S, st = th.st, ph = MOOD.phase;
      if (MOOD.rest) return;
      if (S.nc) INS.drone(nv(th), t, 26, S.cd + 1.2, { vel: 0.055, att: 1.2, rel: 1.8, cut: 300 });
      const up = tones(ch, 36, 74).find((m) => m > (st.m ?? 0));
      st.m = up == null || up > 64 ? bassNote(ch, 38) : up;
      INS.brass(nv(th), t, [st.m], bd * 0.97, { vel: ph >= 2 ? 0.25 : 0.29, att: 0.45, rel: 0.7, bright: 650, wet: 0.5 });
      if (ph >= 2) INS.strings(nv(th), t, [st.m + 12], bd, { vel: 0.1, att: 0.35, rel: 0.7, cut: 1400, wet: 0.5 });
      if (ph >= 1 && S.nc) INS.choir(nv(th), t, voicing(ch, 50, 64, null, 3), S.cd, { vel: 0.037, att: 0.9, rel: 1.3, vowel: 'u', wet: 0.6 });
    },
    step(S) {
      const { th, i, t } = S, st = th.st, ph = MOOD.phase;
      if (MOOD.rest) { if (!st.sat && i === 0) { st.sat = true; waterDrum11(nv(th), t, 0.4, true); restMotif(() => nv(th), t + S.sd * 3, S.sd * 2.5, { vel: 0.2 }); } return; }
      st.sat = false;
      if (!MOOD.daze) { if (i === 0) waterDrum11(nv(th), t, 0.37, true); else if (i === 3) waterDrum11(nv(th), t, 0.22, true); else if (ph >= 2 && (i === 2 || i === 5)) waterDrum11(nv(th), t, 0.13, true); }
      if (ph >= 1) water(S, 57, 76, 1, 0.1, { dec: 0.8, wet: 0.45 });
    },
  },

  // Kallisto: 4/4 at 132 bpm, E Dorian. Hand drums and one low horn; no melody but the horn's two notes (E, B). She is no
  // villain: urgent, never evil. The drums drop out while she is dazed (MOOD.daze), so the opening the player made is
  // heard. Phase 2 adds the water figure, fast. On her sitting down (MOOD.rest): the drums stop on the beat and the rest
  // motif plays alone
  kallisto: {
    bpm: 132, beats: 4, sub: 4, gain: 1.2, int: 'always', order: [0], scale: [4, 6, 7, 9, 11, 1, 2],
    progs: [['Em', 'A', 'Em', 'D'], ['Em', 'G', 'A', 'Em'], ['Em', 'D', 'A', 'Em']],
    bar(S) {
      const { th, t, bd, ch } = S, st = th.st;
      if (MOOD.rest) return;
      if (S.bar % 2 === 0) INS.brass(nv(th), t, [52], bd * 1.15, { vel: 0.26, att: 0.08, rel: 0.5, bright: 1100, wet: 0.4 });
      else INS.brass(nv(th), t + bd * 0.25, [47], bd * 0.65, { vel: 0.24, att: 0.08, rel: 0.5, bright: 1000, wet: 0.4 });
      st.pv = voicing(ch, 52, 67, st.pv, 3);
      st.pv.forEach((m, k) => INS.pluck(nv(th), t + k * 0.02, m, { vel: 0.14, dec: 1.4, bright: 5, saw: 0.4, wet: 0.3 }));
    },
    step(S) {
      const { th, i, t } = S, st = th.st, ph = MOOD.phase;
      if (MOOD.rest) {
        if (!st.sat && i % 4 === 0) { st.sat = true; handDrum(nv(th), t, 0.5); restMotif(() => nv(th), t + S.sd * 4, S.sd * 5, { vel: 0.2 }); }
        return;
      }
      st.sat = false;
      if (ph >= 1) water(S, 64, 83, 1, 0.075, { dec: 0.5 });
      if (i === 0 || i === 8) INS.pluck(nv(th), t, bassNote(S.ch, 40), { vel: 0.24, dec: 0.7, bright: 3, saw: 0.4 });
      if (MOOD.daze) return;
      if (KD_LO[i]) handDrum(nv(th), t + rand(0, 0.005), KD_LO[i] * 0.5);
      if (KD_HI[i]) handDrum(nv(th), t + rand(0, 0.005), KD_HI[i] * 0.3, true);
      else if (ph >= 2 && i % 2) handDrum(nv(th), t, 0.1, true);
    },
  },

  // Kelados: 5/4 at 66 bpm, C Mixolydian. Slow and heavy: a stone struck on the first beat of each bar, low brass in
  // fifths, a sub rumble on every tremor (MOOD.sub, taken as a moment). The ice on him is the music's layers: all of it in
  // phase 0 (the ice ticking, a second stone, the brass doubled); two plates down, the ticking thins; six down (phase 3),
  // only the stone and the fifths are left and the water figure comes in under them as the lake falls. At «Ξεκουράσου.»
  // (MOOD.rest) everything stops but the rest motif
  kelados: {
    bpm: 66, beats: 5, sub: 2, gain: 1.4, int: 'always', order: [0], scale: [0, 2, 4, 5, 7, 9, 10],
    progs: [['C', 'Bb', 'C', 'F'], ['C', 'Gm', 'Bb', 'C'], ['C', 'F', 'Bb', 'C']],
    bar(S) {
      const { th, t, ch, sd } = S, ph = MOOD.phase, r = bassNote(ch, 36);
      if (MOOD.rest) return;
      stoneHit(nv(th), t, 0.6);
      INS.brass(nv(th), t, [r, r + 7], sd * 5.5, { vel: 0.33, att: 0.12, rel: 0.8, bright: 1000, wet: 0.35 });
      if (ph < 2) INS.brass(nv(th), t + sd * 6, [r + 12, r + 19], sd * 3, { vel: 0.18, att: 0.15, rel: 0.6, bright: 900, wet: 0.45 });
    },
    step(S) {
      const { th, i, t, sd } = S, st = th.st, ph = MOOD.phase;
      if (MOOD.rest) {
        if (!st.sat) { st.sat = true; stoneHit(nv(th), t, 0.4); restMotif(() => nv(th), t + sd * 2, sd * 1.4, { vel: 0.2 }); }
        return;
      }
      st.sat = false;
      if (MOOD.sub) { MOOD.sub = 0; rumble7(nv(th), t); }
      if (ph < 2 && i === 6) stoneHit(nv(th), t, 0.32);
      // the plates still on him, ticking: eight, six, two
      if (chance(0.5 * (ph >= 2 ? 0.25 : ph >= 1 ? 0.75 : 1))) glass(nv(th), t + rand(0, sd * 0.5), pick(tones(S.ch, 79, 96)), rand(0.03, 0.05));
      if (ph >= 2) {
        if (i === 0 || st.wch !== S.ch) { st.wt = tones(S.ch, 55, 74); st.wch = S.ch; }
        for (let k = 0; k < 3; k++) INS.pluck(nv(th), t + (k * sd) / 3, st.wt[Math.min(WATER[(i * 3 + k) % 6], st.wt.length - 1)], { vel: 0.085 * (k ? 1 : 1.25), dec: 0.7, bright: 6, saw: 0.3, wet: 0.35 });
      }
    },
  },

  // ---------- Act XII ----------
  // the Almond Terraces: 5/8 (3 + 2) at a walk, A Mixolydian. First light on the snow: a santouri keeps the limp, a small
  // goat's bell somewhere; the Swallow Song on a pipe every other round. In a fight the feast's drum and its bells come in
  // under it. Spring come (MOOD.spring): birds, and the song every round.
  almonds: {
    bpm: 168, beats: 5, sub: 1, bpc: 1, gain: 1.7, order: [0], scale: [9, 11, 1, 2, 4, 6, 7],
    progs: [['A', 'A', 'G', 'Em', 'D', 'A', 'G', 'A'], ['A', 'G', 'A', 'A', 'D', 'D', 'Em', 'A']],
    bar(S) {
      const { th, t, bd, ch, sd } = S, st = th.st;
      if (S.bar % 2 === 0) { st.pv = voicing(ch, 52, 66, st.pv, 3); INS.strings(nv(th), t, st.pv, bd * 1.9, { vel: 0.085, att: 0.7, rel: 1.2, cut: 1700, wet: 0.45 }); }
      if (th.ci === 0 && (MOOD.spring || th.cycle % 2 === 0)) { let x = t; const seq = []; for (const [m, b] of SWALLOW12) { seq.push([m, x, b * sd - 0.03]); x += b * sd; } INS.flute(nv(th), seq, { vel: 0.085, wet: 0.5 }); }
      if (MOOD.spring && chance(0.45)) bird(nv(th), t + rand(0, bd));
    },
    step(S) {
      const { th, i, t, lvl } = S, tt = tones(S.ch, 57, 78), r = bassNote(S.ch, 45);
      if (i === 0 || i === 3) INS.pluck(nv(th), t, i ? r + 7 : r, { vel: i ? 0.1 : 0.15, dec: 1.2, bright: 3, saw: 0.25, wet: 0.35 });
      INS.pluck(nv(th), t + rand(0, 0.008), tt[[1, 3, 4, 2, 5][(i + S.bar * 2) % 5] % tt.length], { vel: rand(0.06, 0.085) * (i === 0 || i === 3 ? 1.25 : 1), dec: 0.8, bright: 7, saw: 0.45, wet: 0.4 });
      if ((i === 3 && chance(0.3)) || chance(0.03)) goatBell12(nv(th), t + rand(0, 0.03), pick([620, 740, 880]), rand(0.03, 0.05), 0.5);
      if (lvl > 0.3) { if (i === 0) daouli12(nv(th), t, 0.34 * lvl); else if (i === 3) daouli12(nv(th), t, 0.24 * lvl); else if (i === 2 || i === 4) daouli12(nv(th), t, 0.15 * lvl, true); if (i === 0 || i === 3) goatBell12(nv(th), t, pick([430, 520, 610]), 0.1 * lvl, 0.35); }
      if (lvl > 0.5 && (i === 0 || i === 3)) INS.ost(nv(th), t, bassNote(S.ch, 33), S.sd * (i ? 1.8 : 2.8), 0.09 * lvl, { br: 5 });
    },
  },
  // Winterfold: 6/8 at 48, F major. The blue hour, and everyone asleep: Winter's lullaby on a music box over held strings and
  // a low breath of voices, the wind in the firs. In a fight a heart beats under it and a low string. His Yard woken
  // (MOOD.spring): the flock's bells, birds, the lullaby an octave of light above.
  winterfold: {
    bpm: 48, beats: 2, sub: 3, bpc: 1, gain: 2.9, order: [0], scale: [5, 7, 9, 10, 0, 2, 4],
    progs: [['F', 'F', 'C', 'C', 'F', 'Dm', 'C', 'F'], ['Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'C', 'F']],
    bar(S) {
      const { th, t, bd, ch, sd } = S, st = th.st;
      if (S.bar % 2 === 0) { st.pv = voicing(ch, 48, 62, st.pv, 3); INS.strings(nv(th), t, st.pv, bd * 2, { vel: 0.075, att: 1.2, rel: 1.8, cut: 900, wet: 0.5 }); INS.choir(nv(th), t, [bassNote(ch, 48), bassNote(ch, 48) + 7], bd * 1.8, { vel: 0.03, att: 1.2, rel: 1.6, vowel: 'u', wet: 0.6 }); }
      if (th.ci === 0) tune12(th, t, LULL12, sd, (v, x, m) => box12(v, x + rand(0, 0.02), m + (MOOD.spring ? 12 : 0), 0.085));
      if (t >= (st.wind ??= t)) { const d = rand(6, 10); wind7(nv(th), t, d, MOOD.spring ? 0.04 : 0.09); st.wind = t + d * rand(0.6, 1.1); }
      if (MOOD.spring) { if (chance(0.5)) bird(nv(th), t + rand(0, bd)); if (chance(0.4)) goatBell12(nv(th), t + rand(0, bd), pick([540, 640, 760]), rand(0.04, 0.06), 0.6); }
    },
    step(S) {
      const { th, i, t, lvl } = S;
      if (i === 0 || i === 3) box12(nv(th), t, bassNote(S.ch, i ? 57 : 53), 0.035);
      if (lvl > 0.3) { if (i === 0) thump(nv(th), t, 0.5 * lvl); else if (i === 2) thump(nv(th), t, 0.28 * lvl); if (i === 3 && lvl > 0.5) thump(nv(th), t, 0.32 * lvl); }
      if (lvl > 0.5) INS.ost(nv(th), t, bassNote(S.ch, 41), S.sd * 0.8, 0.055 * lvl, { br: 5 });
    },
  },
  // the Bear: 9/8 (2 + 2 + 2 + 3) at 276 eighths, E Hijaz: the masks' dance. The feast's drum, bells on every beat of it, a
  // shawm screaming the tune and the band's voices answering; from his second phase the drum fills its bars; in his last the
  // tune a fourth up, brass on the root. While he stands stopped (MOOD.daze) only a bell or two. The mask off him
  // (MOOD.rest): one drum, the bells settling, the rest motif.
  arkouda: {
    bpm: 276, beats: 9, sub: 1, gain: 1.35, int: 'always', order: [0], scale: [4, 5, 8, 9, 11, 0, 2],
    progs: [['E', 'F', 'E', 'Dm'], ['E', 'Am', 'F', 'E'], ['Am', 'Dm', 'F', 'E']],
    bar(S) {
      const { th, t, ch, sd } = S, r = bassNote(ch, 40), ph = MOOD.phase;
      if (MOOD.rest || MOOD.daze) return;
      INS.pluck(nv(th), t, r, { vel: 0.2, dec: 0.9, bright: 3, saw: 0.45 }); INS.pluck(nv(th), t + sd * 6, r + 7, { vel: 0.15, dec: 0.8, bright: 3, saw: 0.45 });
      if (S.bar % 8 === 0) line11(th, t, DANCE12, sd, reed11, { zurna: true, vel: 0.15, wet: 0.35, tr: ph >= 2 ? 5 : 0 });
      if (S.bar % 8 === 4 || S.bar % 8 === 6) { const a = bassNote(ch, 45); INS.choir(nv(th), t, [a, a + 7, a + 12], sd * 5.4, { vel: 0.16, att: 0.05, rel: 0.3, vowel: 'a', wet: 0.4 }); INS.choir(nv(th), t + sd * 6, [a - 2 + (ch.pc === 4 ? 3 : 0), a + 7], sd * 2.6, { vel: 0.18, att: 0.04, rel: 0.4, vowel: 'e', wet: 0.4 }); }
      if (ph >= 2) INS.brass(nv(th), t, [r + 12, r + 19], sd * 5.5, { vel: 0.17, att: 0.05, rel: 0.3, bright: 1400, wet: 0.35 });
    },
    step(S) {
      const { th, i, t } = S, st = th.st, ph = MOOD.phase;
      if (MOOD.rest) { if (!st.sat && i === 0) { st.sat = true; daouli12(nv(th), t, 0.35); for (let k = 0; k < 6; k++) goatBell12(nv(th), t + 0.15 + k * rand(0.12, 0.3), pick([430, 520, 610, 740]), 0.12 - k * 0.015, 0.6); restMotif(() => nv(th), t + S.sd * 6, S.sd * 6, { vel: 0.2 }); } return; }
      st.sat = false;
      if (MOOD.daze) { if (chance(0.09)) goatBell12(nv(th), t, pick([430, 520, 610]), 0.1, 0.6); return; }
      if (i === 0 || i === 6) daouli12(nv(th), t, i ? 0.36 : 0.44); else if (i === 2 || i === 4 || i === 8) daouli12(nv(th), t, 0.22, true); else if (i === 7) daouli12(nv(th), t, 0.24);
      if (i === 0 || i === 2 || i === 4 || i === 6) goatBell12(nv(th), t + rand(0, 0.01), pick([390, 460, 540, 640]), i ? 0.13 : 0.18, 0.35);
      if (ph >= 1 && (i === 1 || i === 3 || i === 5)) daouli12(nv(th), t, 0.13, true);
      if (ph >= 1 && i === 4) daouli12(nv(th), t, 0.26);
      if (ph >= 2) INS.ost(nv(th), t, bassNote(S.ch, 40) + (i === 3 || i === 7 ? 7 : 0), S.sd * 0.9, 0.07, { br: 6 });
    },
  },
  // Old Winter: his own lullaby in F minor, great and slow (6/8 at 56) on horns and a dark choir, the box still turning
  // somewhere above it; snow falling in soft thumps on the two beats, the wind; from his second phase a low string in
  // eighths, in his last the drum of the storm and the tune doubled high in the strings. While he stops to look at an almond
  // tree in flower (MOOD.daze) the box alone, in the major. The branch in his hand (MOOD.rest): the rest motif, then the
  // lullaby in the light.
  cheimonas: {
    bpm: 56, beats: 2, sub: 3, bpc: 1, gain: 1.45, int: 'always', order: [0], scale: [5, 7, 8, 10, 0, 1, 3],
    progs: [['Fm', 'Fm', 'C', 'C', 'Fm', 'Db', 'C', 'Fm'], ['Fm', 'Db', 'Bbm', 'C', 'Fm', 'Db', 'C', 'Fm']],
    bar(S) {
      const { th, t, bd, ch, sd } = S, st = th.st, ph = MOOD.phase;
      if (MOOD.rest) return;
      if (t >= (st.wind ??= t)) { const d = rand(5, 8); wind7(nv(th), t, d, 0.12 + ph * 0.03); st.wind = t + d * 0.7; }
      if (MOOD.daze) { if (!st.box) { st.box = true; tune12(th, t, LULL12.slice(0, 11), sd * 0.8, (v, x, m) => box12(v, x, m + 12, 0.11)); } return; }
      st.box = false;
      INS.drone(nv(th), t, bassNote(ch, 29), bd + 0.8, { vel: 0.06, att: 0.5, rel: 1.2, cut: 340 });
      if (th.ci === 0) {
        tune12(th, t, LULL12, sd, (v, x, m, d) => INS.brass(v, x, [dark12(m) - 12, dark12(m) - 24], d * 0.95, { vel: 0.2, att: 0.12, rel: 0.5, bright: 750, wet: 0.5 }));
        if (ph >= 2) tune12(th, t, LULL12, sd, (v, x, m, d) => INS.strings(v, x, [dark12(m)], d * 0.95, { vel: 0.11, att: 0.1, rel: 0.4, cut: 1800, wet: 0.5 }));
      }
      INS.choir(nv(th), t, voicing(ch, 48, 62, null, 3), bd * 0.96, { vel: ph >= 1 ? 0.075 : 0.05, att: 0.5, rel: 0.9, vowel: ph >= 2 ? 'o' : 'u', wet: 0.6 });
    },
    step(S) {
      const { th, i, t } = S, st = th.st, ph = MOOD.phase;
      if (MOOD.rest) { if (!st.sat && i === 0) { st.sat = true; const x = restMotif(() => nv(th), t + S.sd * 2, S.sd * 2.4, { vel: 0.2 }); tune12(th, x + 0.4, LULL12, S.sd * 0.9, (v, y, m) => { box12(v, y, m + 12, 0.1); }); INS.strings(nv(th), x + 0.2, [53, 57, 60, 65], S.sd * 40, { vel: 0.13, att: 3, rel: 5, cut: 1800, wet: 0.6 }); } return; }
      st.sat = false;
      if (MOOD.daze) return;
      if (i === 0 || i === 3) { thump(nv(th), t, i ? 0.4 : 0.55); nb(nv(th), t, { k: 'p', ft: 'lowpass', f: 700, fe: 220, q: 0.7, a: 0.01, pk: 0.1, d: 0.25 }); }
      if (chance(0.16)) box12(nv(th), t + rand(0, 0.05), pick(tones(S.ch, 77, 96)), rand(0.025, 0.045));
      if (ph >= 1) INS.ost(nv(th), t, bassNote(S.ch, 41), S.sd * 0.85, 0.075, { br: 5 });
      if (ph >= 2 && i !== 1 && i !== 4) INS.taiko(nv(th), t, i === 0 ? 0.32 : 0.2, { f: 64, dec: 0.7 });
    },
  },

  victory: {
    bpm: 60, beats: 4, sub: 1, gain: 0.8, once: true, fadeIn: 0.03, xfade: 1.2,
    play(S) { fanfare(() => nv(S.th), S.t, true); },
  },
};

function chooseProg(d, th) {
  const k = th.cycle % 4;
  if (d.order && k < d.order.length) return d.order[k];
  let p;
  do { p = (Math.random() * d.progs.length) | 0; } while (d.progs.length > 1 && p === th.pi);
  return p;
}

function runStep(g, th) {
  const d = th.def, spb = d.beats * d.sub, sd = 60 / d.bpm / d.sub, i = th.step % spb;
  const S = { g, th, d, t: th.t, i, sd, bd: sd * spb, cd: sd * spb * (d.bpc || 1), bar: th.bar, ch: null, nc: false, lvl: d.int === 'always' ? 1 : g.intC };
  // advance first so a failing theme callback can never stall the scheduler
  th.step++; th.t += sd;
  if (i === spb - 1) th.bar++;
  if (d.once) { th.done = true; d.play(S); return; }
  if (i === 0 && S.bar % (d.bpc || 1) === 0) {
    if (!th.prog || ++th.ci >= th.prog.length) {
      th.cycle++; th.pi = chooseProg(d, th); th.prog = d.progs[th.pi]; th.ci = 0;
    }
    th.chord = chordOf(th.prog[th.ci]);
    S.nc = true;
  }
  S.ch = th.chord;
  if (i === 0 && d.bar) d.bar(S);
  if (d.step) d.step(S);
  if (d.drums) drumStep(S, DRUMS[d.drums]);
}

function newTheme(g, name, t) {
  const def = THEMES[name], c = g.ctx;
  const gain = (v, to) => { const n = c.createGain(); n.gain.value = v; if (to) n.connect(to); return n; };
  const th = { g, name, def, voices: new Set(), t, step: 0, bar: 0, ci: 0, pi: -1, cycle: -1, prog: null, chord: null, st: {}, stopAt: 0, done: false, intNow: -1 };
  th.fade = gain(0, g.musicIn); th.fadeW = gain(0, g.musicWet);
  th.out = gain(def.gain || 1, th.fade); th.rev = gain(def.gain || 1, th.fadeW);
  th.int = gain(def.int === 'always' ? 1 : 0, th.out);   // combat layer (drums + ostinato)
  th.intW = gain(0.35, th.rev); th.int.connect(th.intW);
  th.nodes = [th.fade, th.fadeW, th.out, th.rev, th.int, th.intW];
  const fi = def.fadeIn ?? 2.5;
  for (const n of [th.fade, th.fadeW]) {
    n.gain.setValueAtTime(0, Math.max(0, t - 0.05));
    n.gain.linearRampToValueAtTime(1, t + fi);
  }
  return th;
}

function stopTheme(th, now, fade) {
  if (th.stopAt) return;
  th.stopAt = now + fade;
  for (const n of [th.fade, th.fadeW]) { hold(n.gain, now); n.gain.linearRampToValueAtTime(0, now + fade); }
}

function killTheme(th, now) {
  for (const v of Array.from(th.voices)) v.kill(now);
  for (const n of th.nodes) { try { n.disconnect(); } catch (e) { /* gone */ } }
}

function setTheme(g, name, at) {
  const now = at ?? g.ctx.currentTime, def = name ? THEMES[name] : null;
  for (const th of g.themes) stopTheme(th, now, def && def.xfade ? def.xfade : 2.5);
  g.cur = name;
  // (a moment meant for the theme that was playing is not carried into the next; outside the sea's own themes nothing of
  // its filters stays on: a quit in the middle of the Freeze, a gust when she leaves)
  for (const k of MOMENTS) MOOD[k] = 0;
  if (!SEA_THEMES.has(name)) MOOD.freeze = MOOD.skotos = MOOD.sub = MOOD.gust = MOOD.under = 0;
  // (Act VII: a boss's rest and daze belong to the theme they were set under; a cloud's shade to the two sunlit zones)
  MOOD.rest = MOOD.daze = 0;
  if (!SUN_THEMES.has(name)) MOOD.shade = 0;
  if (def) g.themes.push(newTheme(g, name, now + 0.06));
}

// what the moods do to the whole mix: the music sinks under a low-pass toward 500 Hz as the dark comes near (MOOD.skotos,
// on the Farthest Light), while the Tower is under the water (MOOD.sub) and in the Skotos's Night; a blizzard's howl ducks
// it by 30% (MOOD.gust); the Freeze closes a low-pass over everything, music and sound (MOOD.freeze)
function applyMood(g, now) {
  let f = 20000;
  if (MOOD.skotos > 0 && g.cur === 'farlight') f = Math.min(f, 20000 * Math.pow(500 / 20000, MOOD.skotos));
  if (MOOD.sub && g.cur === 'tower') f = Math.min(f, 500);
  if (g.cur === 'skotos' && MOOD.phase === 1) f = Math.min(f, 650);
  if (MOOD.shade > 0 && SUN_THEMES.has(g.cur)) f = Math.min(f, 20000 * Math.pow(800 / 20000, MOOD.shade));   // Act VII: under a cloud
  const ff = MOOD.freeze > 0 ? 20000 * Math.pow(300 / 20000, MOOD.freeze) : 20000, mv = MOOD.gust ? 0.7 : 1;
  if (Math.abs(f - g.mf) > g.mf * 0.02) { g.mf = f; for (const n of [g.mlp, g.mlpW]) n.frequency.setTargetAtTime(f, now, 0.3); }
  if (Math.abs(ff - g.ff) > g.ff * 0.02) { g.ff = ff; g.flp.frequency.setTargetAtTime(ff, now, 0.25); }
  if (mv !== g.mv) { g.mv = mv; g.mvol.gain.setTargetAtTime(mv, now, 0.6); }
}

function applyInt(g, th, now, instant) {
  if (!th.def.drums || th.def.int === 'always' || th.stopAt) return;
  const x = g.intC < 0.02 ? 0 : Math.pow(g.intC, 0.8);
  if (Math.abs(x - th.intNow) < 0.01) return;
  th.intNow = x;
  if (instant) th.int.gain.value = x; else th.int.gain.setTargetAtTime(x, now, 0.12);
}

function pump(g, horizon) {
  const now = g.ctx.currentTime, max = g.offline ? 1e6 : 48;
  for (const th of g.themes) {
    let n = 0;
    while (!th.done && th.t < horizon && n++ < max) {
      if (th.stopAt && th.t >= th.stopAt) { th.done = true; break; }
      if (!g.offline && th.t < now - 0.1) th.t = now + 0.05; // timer was throttled: resync instead of bursting
      runStep(g, th);
    }
  }
}

function reap(g, now) {
  if (!g.themes.some((th) => th.stopAt && now > th.stopAt + 0.3)) return;
  g.themes = g.themes.filter((th) => {
    if (th.stopAt && now > th.stopAt + 0.3) { killTheme(th, now); return false; }
    return true;
  });
}

function duck(g, t, lvl, dur) {
  const p = g.duck.gain;
  hold(p, t);
  p.linearRampToValueAtTime(lvl, t + 0.15);
  p.setValueAtTime(lvl, t + dur);
  p.linearRampToValueAtTime(1, t + dur + 1.2);
}

// ───────────────────────────── 7. public API ─────────────────────────────

let G = null;      // live graph (null until init succeeds)
let timer = 0;
const pending = { theme: undefined, vol: null }; // requests made before init()

function tick() {
  const g = G;
  if (!g) return;
  try {
    if (g.ctx.state !== 'running') { g.lastTick = 0; return; }
    g.queued = 0;
    const pnow = performance.now(), dt = g.lastTick ? Math.min(pnow - g.lastTick, 2000) / 1000 : TICK_MS / 1000;
    g.lastTick = pnow;
    const now = g.ctx.currentTime;
    // combat intensity: quick to rise, slow to settle
    g.intC += (g.intT - g.intC) * (1 - Math.exp(-dt * (g.intT > g.intC ? 1.8 : 0.35)));
    for (const th of g.themes) applyInt(g, th, now, false);
    applyMood(g, now);
    pump(g, now + clamp(dt * 2.5, LOOKAHEAD, 1.5));
    reap(g, now);
  } catch (e) { /* the timer must never die */ }
}

function startTimer() { if (!timer) timer = setInterval(tick, TICK_MS); }
function stopTimer() { if (timer) { clearInterval(timer); timer = 0; } }

function applyVolumes(g, v, instant) {
  const now = g.ctx.currentTime;
  const set = (n, x) => { if (instant) n.gain.value = x; else n.gain.setTargetAtTime(x, now, 0.06); };
  if (v.master != null) { g.vol.master = clamp(num(v.master, g.vol.master), 0, 1); set(g.masterIn, g.vol.master); }
  if (v.music != null) { g.vol.music = clamp(num(v.music, g.vol.music), 0, 1); set(g.musicIn, g.vol.music); set(g.musicWet, g.vol.music); }
  if (v.sfx != null) { g.vol.sfx = clamp(num(v.sfx, g.vol.sfx), 0, 1); set(g.sfxIn, g.vol.sfx); set(g.sfxWet, g.vol.sfx); }
}

function allow(g, name) {
  const [n, w] = LIMITS[name] || DEF_LIMIT, now = performance.now() / 1000;
  const a = g.recent[name] || (g.recent[name] = []);
  while (a.length && now - a[0] > w) a.shift();
  if (a.length >= n) return false;
  a.push(now);
  return true;
}

function playSfx(g, name, o, at) {
  const fn = SFX[name];
  if (!fn) return;
  let vol = num(o.vol, 1), pan = 0;
  if (Number.isFinite(o.x) && Number.isFinite(o.z)) {
    const dx = o.x - g.lx, dz = o.z - g.lz, d = Math.sqrt(dx * dx + dz * dz);
    if (d >= 30) return;
    vol *= (1 / (1 + d * 0.06)) * (1 - (d / 30) * (d / 30));
    pan = clamp(dx / 12, -0.8, 0.8);
  }
  if (vol < 0.003) return;
  if (!g.offline) {
    if (g.ctx.state !== 'running' && ++g.queued > 8) return; // don't pile up sounds while waiting for resume
    if (g.sfxVoices >= MAX_SFX || !allow(g, name)) return;
  }
  const v = new Voice(g, g.sfxIn, Math.min(vol, 2) * (TRIM[name] || 1), pan, null);
  v.wetTo = g.sfxWet; v.sfx = true; g.sfxVoices++;
  const up = clamp(num(o.pitch, 1), 0.25, 4);
  try { fn(v, (at || g.ctx.currentTime) + 0.005, up * jit(1, 0.04), up); } finally { if (!v.n) v.free(); }
}

function playSting(g, name, at) {
  const fn = STINGS[name];
  if (!fn) return;
  const v = new Voice(g, g.sfxIn, STING_TRIM[name] || 1, 0, null), t = (at || g.ctx.currentTime) + 0.02;
  v.wetTo = g.sfxWet; v.sfx = true; g.sfxVoices++;
  let dur = 2;
  try { dur = fn(v, t) || 2; } finally { if (!v.n) v.free(); }
  duck(g, t, 0.45, dur);
}

// a silent one-sample buffer started inside the gesture unlocks output on iOS
function unlock(ctx) {
  try {
    const b = ctx.createBuffer(1, 1, ctx.sampleRate), s = ctx.createBufferSource();
    s.buffer = b; s.connect(ctx.destination); s.start(0);
    s.onended = () => { try { s.disconnect(); } catch (e) { /* gone */ } };
  } catch (e) { /* ignore */ }
}

function resumeCtx(g) {
  try { const r = g.ctx.resume(); if (r && r.catch) r.catch(() => {}); } catch (e) { /* ignore */ }
}

export const Audio = {
  /** Create/resume the audio context. Call from a user gesture (tap/click/key). Safe to call repeatedly. */
  init() {
    try {
      if (!G) {
        const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
        if (!AC) return false;
        let ctx;
        try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { ctx = new AC(); }
        G = makeGraph(ctx);
        if (pending.vol) applyVolumes(G, pending.vol, true);
        unlock(ctx);
        if (pending.theme) setTheme(G, pending.theme);
      }
      G.want = true;
      if (G.ctx.state !== 'running' && G.ctx.state !== 'closed') resumeCtx(G);
      startTimer();
      return true;
    } catch (e) {
      return false;
    }
  },

  /** Each 0..1, any subset. */
  setVolumes(v) {
    try {
      if (!v || typeof v !== 'object') return;
      if (!G) { pending.vol = Object.assign(pending.vol || {}, v); return; }
      applyVolumes(G, v, false);
    } catch (e) { /* ignore */ }
  },

  /** 'title' | 'town' | 'forest' | 'crypt' | 'boss' | 'gate' | 'victory' | null. Crossfades; same theme is a no-op. */
  music(theme) {
    try {
      const name = theme || null;
      if (name && !THEMES[name]) return;
      if (!G) { pending.theme = name; return; }
      if (name === G.cur) return;
      setTheme(G, name);
    } catch (e) { /* ignore */ }
  },

  /** Story state the music follows: { autumn: bool, near: 0..1 (the Heartwood's heartbeat), phase: 0..2 (a boss), heat: -1..3
   * (the Forge), night: 0 ash | 1 stars | 2 dawn (the Field), seen: bool; and moments: breath, roar (a flue), keeper 1-3 (a
   * statue breaks), answer 1-4 (a far fire); Act V: tide 0..1, ice 0..1, forget 0..0.3, skotos 0..1, under 0/1, lit: bool,
   * sky 0 green | 1 black | 2 true, gust 0/1, sub 0/1, freeze 0..1, and moments bloom (a sea-light lit), sear (the beam on
   * the Skotos), hold (someone answered); Act VII: race 0..1, shade 0..1, rest 0/1, daze 0/1, and moments slide (a slide's
   * warning), hearth (a lookout lit), sub (a tremor, in Kelados's fight) }. */
  mood(o) {
    if (o && typeof o === 'object') for (const k in o) if (k in MOOD) { const r = MOOD_RANGE[k] || [0, 2]; MOOD[k] = typeof MOOD[k] === 'boolean' ? !!o[k] : clamp(num(o[k], MOOD[k]), r[0], r[1]); }
  },

  /** 0..1 combat intensity. Cheap: only stores the target; smoothing happens in the scheduler. */
  intensity(x) {
    if (G) G.intT = x > 0 ? (x < 1 ? +x : 1) : 0;
  },

  /** Player world position for positional sfx. */
  listener(x, z) {
    if (!G) return;
    if (Number.isFinite(x)) G.lx = x;
    if (Number.isFinite(z)) G.lz = z;
  },

  /** One-shot effect. opts: { vol=1, pitch=1, x, z }. Unknown names are ignored. */
  sfx(name, opts) {
    // (co-op: a sound in the world is told to the fx mirror, net/state.js)
    if (opts && opts.x != null && MIRROR.rec && !MIRROR.d && !MIRROR.skip) MIRROR.rec('sfx', [name, opts]);
    try {
      const g = G;
      if (!g || !g.want) return;
      if (name === 'questComplete') { Audio.sting('quest'); return; }
      if (name === 'levelUp') { Audio.sting('levelup'); return; }
      if (!Object.prototype.hasOwnProperty.call(SFX, name)) return;
      playSfx(g, name, opts || {}, 0);
    } catch (e) { /* ignore */ }
  },

  /** Short musical phrase over the music: levelup, legendary, victory, death, quest, bossIntro, beacon. */
  sting(name) {
    try {
      const g = G;
      if (!g || !g.want || !Object.prototype.hasOwnProperty.call(STINGS, name)) return;
      if (g.ctx.state !== 'running' && ++g.queued > 8) return;
      if (!allow(g, 'sting:' + name)) return;
      playSting(g, name, 0);
    } catch (e) { /* ignore */ }
  },

  /** App hidden / paused. */
  suspend() {
    try {
      if (!G) return;
      G.want = false;
      stopTimer();
      const r = G.ctx.suspend && G.ctx.suspend();
      if (r && r.catch) r.catch(() => {});
    } catch (e) { /* ignore */ }
  },

  /** App visible again. */
  resume() {
    try {
      if (!G) return;
      G.want = true;
      G.lastTick = 0;
      resumeCtx(G);
      startTimer();
    } catch (e) { /* ignore */ }
  },

  /** Debug snapshot (live source count etc.). */
  _debug() {
    const g = G;
    if (!g) return null;
    return {
      state: g.ctx.state, live: g.live, sfxVoices: g.sfxVoices, cur: g.cur, intensity: +g.intC.toFixed(3),
      themes: g.themes.map((th) => ({ name: th.name, fading: !!th.stopAt, voices: th.voices.size })),
      sampleRate: g.ctx.sampleRate, time: g.ctx.currentTime,
    };
  },

  /**
   * Test helper: renders through an OfflineAudioContext with the same graph.
   * fn(api) with api.sfx(name, {at, vol, pitch, x, z}), api.sting(name, at), api.music(theme, intensity), api.listener(x, z).
   * opt: { limiter=true, comp=true, sampleRate=44100, volumes, incremental=false, keep=false }.
   * Resolves { peak, rms, loud (max 50 ms RMS), seconds, buffer (when keep) }.
   */
  _renderOffline(fn, seconds = 2, opt = {}) {
    try {
      const OAC = typeof window !== 'undefined' && (window.OfflineAudioContext || window.webkitOfflineAudioContext);
      if (!OAC) return Promise.resolve(null);
      const sr = opt.sampleRate || 44100, ctx = new OAC(2, Math.ceil(sr * seconds), sr);
      const g = makeGraph(ctx, { offline: true, limiter: opt.limiter, comp: opt.comp });
      if (opt.volumes) applyVolumes(g, opt.volumes, true);
      const api = {
        sfx: (name, o = {}) => playSfx(g, name, o, num(o.at, 0)),
        sting: (name, at = 0) => playSting(g, name, at),
        listener: (x, z) => { g.lx = x; g.lz = z; },
        ins: (name, ...args) => { const v = new Voice(g, g.musicIn); INS[name](v, ...args); },
        music: (name, lvl = 0) => {
          g.intT = g.intC = clamp(lvl, 0, 1);
          setTheme(g, name, 0);
          for (const th of g.themes) applyInt(g, th, 0, true);
          if (!opt.incremental || !ctx.suspend) { pump(g, seconds); return; }
          // realtime-like: schedule only LOOKAHEAD ahead, advancing at suspend points
          pump(g, LOOKAHEAD);
          for (let x = 0.1; x < seconds - 0.1; x += 0.1) {
            const at = x;
            ctx.suspend(at).then(() => { pump(g, at + LOOKAHEAD); ctx.resume(); });
          }
        },
      };
      fn(api);
      return ctx.startRendering().then((buf) => {
        let peak = 0, sum = 0, loud = 0;
        const win = Math.floor(sr * 0.05), ws = new Float64Array(Math.ceil(buf.length / win) + 1);
        for (let c = 0; c < buf.numberOfChannels; c++) {
          const d = buf.getChannelData(c);
          for (let i = 0; i < d.length; i++) {
            const a = Math.abs(d[i]), q = d[i] * d[i];
            if (a > peak) peak = a;
            sum += q; ws[(i / win) | 0] += q;
          }
        }
        for (const s of ws) loud = Math.max(loud, Math.sqrt(s / (win * buf.numberOfChannels)));
        // loud = loudest 50 ms window RMS
        return { peak, rms: Math.sqrt(sum / (buf.length * buf.numberOfChannels)), loud, seconds, buffer: opt.keep ? buf : undefined };
      });
    } catch (e) {
      return Promise.reject(e);
    }
  },
};

export default Audio;
