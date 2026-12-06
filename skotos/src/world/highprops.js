// The High Snow's story props (zone 'coast', gen: genhigh.js), plain on purpose: Lambert stone and a basic-material flame,
// no shader patch, no texture, a point of emissive colour for what burns. They answer what the game asks of Act V's own
// (build5.js act5Prop): userData.setLit(on), fireY (where its fire is), and for the ice slab figureY (where who is kept
// in it lies).
import * as THREE from 'three';

let M = null;
const mats = () => (M ||= {
  stone: new THREE.MeshLambertMaterial({ color: 0x6b7078 }),
  dark: new THREE.MeshLambertMaterial({ color: 0x3a3e46 }),
  snow: new THREE.MeshLambertMaterial({ color: 0xdfe6ee }),
  ice: new THREE.MeshLambertMaterial({ color: 0x7fb2d0, transparent: true, opacity: 0.55 }),
  wood: new THREE.MeshLambertMaterial({ color: 0x4a3626 })
});
const G = {};
const geo = (k, f) => { if (!G[k]) { G[k] = f(); G[k].userData.shared = true; } return G[k]; };
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
// a fire: a small bright body that is there only while lit (its own material: disposed with the zone)
function flame(y, s, color = 0xffc070) {
  const m = new THREE.MeshBasicMaterial({ color, toneMapped: false }); m.userData.own = true;
  const f = mesh(geo('flame', () => new THREE.OctahedronGeometry(0.5, 1)), m, 0, y, 0); f.scale.set(s, s * 1.5, s); f.visible = false;
  return f;
}
const lit = (g, f, fireY) => { g.userData.fireY = fireY; g.userData.setLit = (on) => { f.visible = !!on; }; return g; };

export function highProp(kind, o = {}) {
  const m = mats(), g = new THREE.Group(); g.name = 'high:' + kind;
  if (kind === 'sealight' || kind === 'skerryLight') {
    // a lamp-tower of laid stone, a cage of four posts at its head, snow on its cap (the Tower carries a short one)
    const H = kind === 'skerryLight' ? (o.back ? 3.2 : 5) : 7.5, r0 = kind === 'skerryLight' ? 1.0 : 1.25;
    g.add(mesh(geo('tw' + H, () => new THREE.CylinderGeometry(r0 * 0.72, r0, H, 8)), m.stone, 0, H / 2, 0));
    g.add(mesh(geo('gal' + r0, () => new THREE.CylinderGeometry(r0 * 0.95, r0 * 0.8, 0.3, 8)), m.dark, 0, H + 0.15, 0));
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; g.add(mesh(geo('post', () => new THREE.BoxGeometry(0.12, 1.3, 0.12)), m.dark, Math.sin(a) * r0 * 0.7, H + 0.95, Math.cos(a) * r0 * 0.7)); }
    g.add(mesh(geo('cap' + r0, () => new THREE.ConeGeometry(r0 * 0.95, 0.8, 8)), m.snow, 0, H + 2.0, 0));
    const f = flame(H + 0.95, 0.75); g.add(f);
    return lit(g, f, H + 0.95);
  }
  if (kind === 'iceWindow') {
    // a slab of clear ice lying in the snow, a rim of stones at its head
    g.add(mesh(geo('slab', () => new THREE.CylinderGeometry(1.35, 1.45, 0.14, 10)), m.ice, 0, 0.08, 0));
    for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45; g.add(mesh(geo('rim', () => new THREE.DodecahedronGeometry(0.32, 0)), m.stone, Math.sin(a) * 1.55, 0.15, -Math.cos(a) * 1.55)); }
    g.userData.figureY = -0.05;
    return g;
  }
  if (kind === 'hearth') {
    // the keepers' hearth: a ring of stones, the wood laid, its fire
    for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.28; g.add(mesh(geo('rim', () => new THREE.DodecahedronGeometry(0.32, 0)), m.stone, Math.sin(a) * 1.15, 0.18, Math.cos(a) * 1.15)); }
    for (let i = 0; i < 3; i++) { const l = mesh(geo('log', () => new THREE.CylinderGeometry(0.11, 0.11, 1.5, 6)), m.wood, 0, 0.2, 0); l.rotation.set(Math.PI / 2, 0, i * 1.05); g.add(l); }
    const f = flame(0.75, 0.8, 0xffa850); g.add(f);
    return lit(g, f, 0.75);
  }
  if (kind === 'nameStone') {
    // a standing stone, snow on its head; a small light in a niche once its name is lit
    const s = mesh(geo('ns', () => new THREE.BoxGeometry(0.75, 1.9, 0.4)), m.stone, 0, 0.95, 0); s.rotation.z = 0.05; g.add(s);
    g.add(mesh(geo('nscap', () => new THREE.BoxGeometry(0.8, 0.14, 0.45)), m.snow, 0.05, 1.95, 0));
    const f = flame(1.2, 0.2, 0xffe0a8); f.position.z = 0.24; g.add(f);
    return lit(g, f, 1.2);
  }
  return g;
}
