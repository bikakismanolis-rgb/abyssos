// Act IX, stage 0's spike: the Salamander as a code-built body (docs/act9-design.md, Boss 2; the look gate found no
// shipped body that reads as a salamander: docs/act9-briefs/reports/stage0.md). No file, no skin: one tube deformed along
// a spine each frame (rings of RING vertices on SEG spine points), four two-part legs, two eyes. Black and wet, with gold
// blotches in two rows along the back that glow (the same canvas as map and emissive map).
// buildSalamander(o) -> { group, update(dt, speed), setGlow(k) }; length 1 = nose to tail tip in metres before o.scale.
import * as THREE from 'three';

const SEG = 40, RING = 14;
// the body's half-width along its length (t 0 at the nose, 1 at the tail tip), as a fire salamander's: a broad flat head,
// a neck, the parotoid swell behind the eyes, a long trunk, a tail that tapers from the hips
function radius(t) {
  if (t < 0.035) return 0.07 * Math.sqrt(t / 0.035);
  if (t < 0.14) return 0.07 + 0.016 * Math.sin(((t - 0.035) / 0.105) * Math.PI);
  if (t < 0.18) return 0.066;
  if (t < 0.5) return 0.066 + 0.016 * Math.sin(((t - 0.18) / 0.32) * Math.PI);
  return 0.066 * Math.pow(Math.max(0, 1 - (t - 0.5) / 0.5), 0.75) + 0.004;
}
const FLAT = 0.62;          // height / width of a cross-section (a salamander is flatter than round)

// the skin: black, with two rows of irregular gold blotches on the back, a few on the flanks and the head (u around the
// body, 0 and 1 under the belly; v along it, 0 at the nose)
function skinCanvas(seed = 7) {
  const W = 256, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.fillStyle = '#0b0908'; g.fillRect(0, 0, W, H);
  let s = seed; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const blot = (u, v, rx, ry) => {
    g.beginPath();
    const n = 9; for (let k = 0; k <= n; k++) { const a = (k / n) * Math.PI * 2, j = 0.7 + r() * 0.5; const x = u * W + Math.cos(a) * rx * W * j, y = v * H + Math.sin(a) * ry * H * j; k ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.closePath(); g.fill();
  };
  g.fillStyle = '#f2b318';
  // the parotoids: a big blotch on each side behind the eyes; the eyelids
  blot(0.36, 0.11, 0.07, 0.035); blot(0.64, 0.11, 0.07, 0.035); blot(0.42, 0.05, 0.035, 0.012); blot(0.58, 0.05, 0.035, 0.012);
  // two rows down the back to the tail, a few on the flanks
  for (let v = 0.17; v < 0.95; v += 0.035 + r() * 0.03) {
    const w = v > 0.5 ? 1 - (v - 0.5) * 1.2 : 1;
    if (r() < 0.9) blot(0.4 + (r() - 0.5) * 0.06, v, 0.065 * w, 0.02 + r() * 0.016);
    if (r() < 0.9) blot(0.6 + (r() - 0.5) * 0.06, v + (r() - 0.5) * 0.02, 0.065 * w, 0.02 + r() * 0.016);
    if (v < 0.55 && r() < 0.55) blot(r() < 0.5 ? 0.26 : 0.74, v, 0.04, 0.016);
  }
  const tx = new THREE.CanvasTexture(c); tx.flipY = false; tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
}

export function buildSalamander(o = {}) {
  const L = o.length || 1, group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  const skin = skinCanvas(o.seed);
  const mat = new THREE.MeshStandardMaterial({ map: skin, emissiveMap: skin, emissive: new THREE.Color(o.glowColor ?? 0xffa020), emissiveIntensity: o.glow ?? 0.9, roughness: 0.22, metalness: 0.05 });
  const black = new THREE.MeshStandardMaterial({ color: 0x0b0908, roughness: 0.3, metalness: 0.05 });
  // the tube: SEG rings of RING vertices plus a cap at the tail tip; uv u around, v along
  const pos = new Float32Array((SEG * RING + 1) * 3), uv = new Float32Array((SEG * RING + 1) * 2), idx = [];
  for (let i = 0; i < SEG; i++) for (let k = 0; k < RING; k++) { const n = i * RING + k; uv[n * 2] = k / (RING - 1); uv[n * 2 + 1] = i / (SEG - 1); }
  uv[SEG * RING * 2] = 0.5; uv[SEG * RING * 2 + 1] = 1;
  for (let i = 0; i < SEG - 1; i++) for (let k = 0; k < RING - 1; k++) { const a = i * RING + k, b = a + 1, c = a + RING, d = c + 1; idx.push(a, b, c, b, d, c); }
  for (let k = 0; k < RING - 1; k++) idx.push((SEG - 1) * RING + k, (SEG - 1) * RING + k + 1, SEG * RING);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
  const tube = new THREE.Mesh(geo, mat); tube.castShadow = true; tube.frustumCulled = false; body.add(tube);
  // the eyes: big, black and glossy, standing out of the head
  const eyeG = new THREE.SphereGeometry(0.022 * L, 12, 8), eyes = [new THREE.Mesh(eyeG, black), new THREE.Mesh(eyeG, black)];
  for (const e of eyes) body.add(e);
  // the legs: upper and lower as tapered cylinders, a splayed foot; front at t 0.2, hind at t 0.47
  const limbs = [];
  const segG = (r0, r1, len) => { const g = new THREE.CylinderGeometry(r1, r0, len, 8, 1); g.translate(0, len / 2, 0); g.rotateX(Math.PI / 2); return g; };
  for (const [t, side] of [[0.2, 1], [0.2, -1], [0.47, 1], [0.47, -1]]) {
    const hip = new THREE.Group(), up = new THREE.Mesh(segG(0.03 * L, 0.024 * L, 0.07 * L), black), knee = new THREE.Group(), low = new THREE.Mesh(segG(0.024 * L, 0.017 * L, 0.06 * L), black);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.024 * L, 8, 6), black); foot.scale.set(1.7, 0.4, 1.4); foot.position.z = 0.06 * L;
    up.castShadow = low.castShadow = true;
    knee.position.z = 0.07 * L; knee.add(low); low.add(foot); hip.add(up); hip.add(knee); body.add(hip);
    limbs.push({ t, side, hip, knee, front: t < 0.3 });
  }
  const spine = Array.from({ length: SEG }, () => new THREE.Vector3()), tan = new THREE.Vector3(), nrm = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  let phase = o.phase || 0;
  // the spine: a travelling wave from the shoulders back, small at the head, growing down the tail; the head and the body
  // lie low (the belly a finger off the ground)
  function pose(dt, speed) {
    phase += dt * (2.2 + speed * 3.0);
    const amp = 0.05 + Math.min(speed, 1.5) * 0.04;
    for (let i = 0; i < SEG; i++) {
      const t = i / (SEG - 1), a = amp * (0.25 + 1.3 * t * t) * L;
      spine[i].set(Math.sin(phase - t * 5.5) * a, (radius(t) * FLAT + 0.012 - (t > 0.6 ? (t - 0.6) * 0.04 : 0)) * L, -t * L);
    }
    for (let i = 0; i < SEG; i++) {
      const t = i / (SEG - 1), p = spine[i], q = spine[Math.min(SEG - 1, i + 1)], b = spine[Math.max(0, i - 1)];
      tan.subVectors(q, b).normalize(); nrm.crossVectors(up, tan).normalize();
      const r = radius(t) * L;
      for (let k = 0; k < RING; k++) {
        const a = (k / (RING - 1)) * Math.PI * 2 - Math.PI / 2, n = (i * RING + k) * 3;   // k 0 under the belly
        const sx = Math.cos(a) * r, sy = Math.sin(a) * r * FLAT - (Math.sin(a) < 0 ? r * FLAT * 0.25 * -Math.sin(a) : 0);
        pos[n] = p.x + nrm.x * sx; pos[n + 1] = p.y + sy; pos[n + 2] = p.z + nrm.z * sx;
      }
    }
    const tip = spine[SEG - 1]; pos[SEG * RING * 3] = tip.x; pos[SEG * RING * 3 + 1] = tip.y; pos[SEG * RING * 3 + 2] = tip.z - 0.004 * L;
    geo.attributes.position.needsUpdate = true; geo.computeVertexNormals();
    // the eyes on the head's top, either side
    const h = spine[Math.round(0.055 * (SEG - 1))], hn = spine[Math.round(0.03 * (SEG - 1))]; tan.subVectors(hn, h).normalize(); nrm.crossVectors(up, tan).normalize();
    eyes.forEach((e, s) => e.position.set(h.x + nrm.x * 0.035 * L * (s ? 1 : -1), h.y + 0.025 * L, h.z + nrm.z * 0.035 * L * (s ? 1 : -1)));
    // the legs: out from the body's side, the diagonal pairs swinging together with the wave, the forward swing lifted
    for (const l of limbs) {
      const i = Math.round(l.t * (SEG - 1)), p = spine[i];
      tan.subVectors(spine[Math.max(0, i - 1)], spine[Math.min(SEG - 1, i + 1)]).normalize(); nrm.crossVectors(up, tan).normalize();
      const r = radius(l.t) * L * 0.8;
      l.hip.position.set(p.x + nrm.x * r * l.side, p.y - radius(l.t) * L * FLAT * 0.2, p.z + nrm.z * r * l.side);
      const ph = phase + (l.front ? 0 : Math.PI) + (l.side > 0 ? 0 : Math.PI), sw = Math.sin(ph), lift = Math.max(0, Math.cos(ph));
      const yaw = Math.atan2(tan.x, tan.z) + l.side * (Math.PI / 2) + sw * (0.55 + speed * 0.2) * l.side * (l.front ? 1 : -1) - l.side * (l.front ? 0.35 : -0.35);
      l.hip.rotation.set(0, 0, 0); l.hip.rotation.y = yaw; l.hip.rotateX(0.05 - lift * 0.4);
      l.knee.rotation.set(1.25 - lift * 0.35, 0, 0);
    }
  }
  pose(0, 0);
  if (o.scale) group.scale.setScalar(o.scale);
  return {
    group, mat,
    update: pose,
    setGlow(k) { mat.emissiveIntensity = k; }
  };
}
