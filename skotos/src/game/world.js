// Zones: building, entering and leaving, monster packs, interactables, shadow gates.
import * as THREE from 'three';
import { G, later, standing, fighting } from './state.js';
import { R, setAtmosphere, addLight, clearLights, updateCamera, removeLight, shake, heavyZone, zoneShadows } from '../gfx/gfx.js';
import { diagHeavy, heavyOff } from '../gfx/diag.js';
import { genForest, genCrypt, genTown } from '../world/gen.js';
import { genPass, genHalls } from '../world/gen2.js';
import { genWeep, genHeart } from '../world/gen3.js';
import { genAshfield, genForge } from '../world/gen4.js';
import { genCoast, genFarlight } from '../world/gen5.js';
import { genDrained, genBottom, ropeSpot } from '../world/gen6.js';
import { genThaw, genTarn } from '../world/gen7.js';
import { genTinder, genVigil } from '../world/gen8.js';
import { genFloors, genGully } from '../world/gen10.js';
import { act10Level } from '../world/build10.js';
import { act10Zone, act10Enter, act10Tick, harvestRoad, dances10, dams10 } from './world10.js';
import { genReeds, genBridge } from '../world/gen11.js';
import { act11Level } from '../world/build11.js';
import { act11Zone, act11Enter, act11Tick, riverRoad, posts11, piers11 } from './world11.js';
import { genAlmonds, genWinterfold } from '../world/gen12.js';
import { act12Level } from '../world/build12.js';
import { act12Zone, act12Enter, act12Tick, almondPath, townSnow12, fields12, heralds12 } from './world12.js';
import { N7call, N7rt, N7WHY } from './names7.js';
import { act8Level } from '../world/build8.js';
import { genRidge, genHollow } from '../world/gen9.js';
import { act9Level } from '../world/build9.js';
import { firesTick, firesEnter, fires7 } from './fires7.js';
import { act7Level, act7Prop } from '../world/build7.js';
import { town6, story6Zone, people6 } from './story.js';
import { buildLevel, propMesh, runeDisc, WIND, act3Prop, setAutumn, act4Prop, setHeat, setNight, setFlueGlow, setThaw } from '../world/build.js';
import { act5Prop } from '../world/build5.js';
import { SEA, TICKS, clearFreeze, freezeWave, freezeRing, setShade } from '../world/sea.js';
import { GridMap } from '../world/map.js';
import { ATMOS, mixAtmos } from '../world/atmos.js';
import { kitMesh } from '../gfx/kits.js';
import { tex } from '../gfx/textures.js';
import { envMesh, envChest, hasEnv, loadPack } from '../gfx/env.js';
import { loadFolk, hasPerson } from '../gfx/people.js';
import { loadCreatures, creatureCount } from '../gfx/creatures.js';
import { setEmitters, setAmbient, clearFX, glowBurst, puff, sparks, ring, P, explosion, FX, sapBurst, fireStream, splash, teleCone, killTele } from '../gfx/fx.js';
import { Actor, spawnMonster, spawnNpc, createPlayer, rollAffixes, monsterLevel, ghostly, makeAvatar } from './actors.js';
import { PACKS, DIFFS, MONSTERS, PACK_LEAD, packKinds, HAZ5, monsterDmg, COOP, actHaz } from './data.js';
import { NET, heroes } from '../net/state.js';
import { startDrips, stopDrips } from './sap.js';
import { addLightPool, removeLightPool, cradlePoint, addBeam, removeBeam, getLightPool, getBeam, snuffLamp, fireEnter, namesTick, lampBonus, shrinkPool, warmAt } from './light.js';
import { sunEnter, sunTick, sunAtmos } from './sun7.js';
import { resetTide, floodWave } from './tide.js';
import { resetIce, freezeCells, crackCone } from './ice.js';
import { startFlues, stopFlues, setFlueHeat, flues, BREATH, vaultEnter } from './forge.js';
import { makeItem } from './items.js';
import { dropGold, dropItem, dropGlobe, clearPickups } from './pickups.js';
import { clearProjs } from './projectiles.js';
import { damage } from './combat.js';
import { writeSave } from './save.js';
import { emit, on } from '../ui/bus.js';
import Audio from '../audio/audio.js';
import { RNG, rand, angleTo, clamp, angleDiff } from '../core/util.js';
import { t } from '../i18n/i18n.js';
import { unloadOld } from './unload.js';

const NOPACKS = typeof location !== 'undefined' && /[?&]nopacks\b/.test(location.search);
export const ZONES = {
  town: { level: 1, music: 'town', ambient: 'town', atmos: 'town' },
  forest: { level: 1, music: 'forest', ambient: 'forest', atmos: 'forest' },
  crypt: { level: 4, music: 'crypt', ambient: 'crypt', atmos: 'crypt' },
  pass: { level: 10, music: 'pass', ambient: 'snow', atmos: 'pass', act: 2, pack: 'deep' },
  halls: { level: 13, music: 'halls', ambient: 'halls', atmos: 'halls', act: 2, pack: 'deep' },
  // Act III: the Still Wood west of Whitecliff and the root caves of the First Oak (each has an Autumn atmosphere and ambient)
  weep: { level: 16, music: 'weep', ambient: 'weep', atmos: 'weep', act: 3, pack: 'wood' },
  heart: { level: 19, music: 'heart', ambient: 'heart', atmos: 'heart', act: 3, pack: 'wood' },
  // Act IV: the Wayfarers' Road north of Whitecliff to the Anvil Gate, and Karthax's forge inside the Black Anvil (each has a
  // state after the Unmaking: the Field under stars, then at dawn; the Forge cold)
  // (light: the Cradle's kind of zone, 'ember' with the Shroud or 'sea' with the beams; ring: its light's radius, light.js)
  ashfield: { level: 22, music: 'ashfield', ambient: 'ashfall', atmos: 'ashfield', act: 4, pack: 'cinder', light: 'ember', ring: 6 },
  forge: { level: 25, music: 'forge', ambient: 'forge', atmos: 'forge', act: 4, pack: 'cinder', light: 'ember', ring: 6 },
  // Act V: the Frozen Coast past the Black Anvil (its tide, then its frozen bay), and the Farthest Light out on the sea ice
  coast: { level: 28, music: 'coast', ambient: 'coast', atmos: 'coast', act: 5, pack: 'rime', light: 'sea', ring: 4 },
  farlight: { level: 31, music: 'farlight', ambient: 'farlight', atmos: 'farlight', act: 5, pack: 'rime', light: 'sea', ring: 4 },
  // Act VI: the Drained Sea under the sea ice, down the rope from the Light's Skerry, and the Bottom of the Gates under it,
  // down the Well (light 'under': the Carried Fire's kind, read only as lightKind() === 'under'; ring: its radius, light.js)
  drained: { level: 34, music: 'drained', ambient: 'drained', atmos: 'drained', act: 6, pack: 'silt', light: 'under', ring: 4.5 },
  bottom: { level: 37, music: 'bottom', ambient: 'bottom', atmos: 'bottom', act: 6, pack: 'silt', light: 'under', ring: 4.5 },
  // Act VII: the Meltwaters above the Giants' Stair, up the goat track from the Pass's camp, and the Hanging Lake above
  // them, up the Water-stair. Daylight: no ring, no Shroud (light 'sun' comes with Sun and Shade, stage B; until then they
  // are zones with no light rule, as the forest is). `day`: drawn at the lower phone resolution or not (gfx.js heavyZone).
  // (ambient: the Meltwaters' own 'melt' (fx.js: pollen, petals, spray), the Hanging Lake the Pass's snow; after the act each
  // zone's theme is its green one)
  thaw: { level: 40, music: 'thaw', ambient: 'melt', atmos: 'thaw', act: 7, pack: 'melt', light: 'sun' },
  tarn: { level: 43, music: 'tarn', ambient: 'snow', atmos: 'tarn', act: 7, pack: 'melt', heavy: true, light: 'sun' },
  // Act VIII: the Tindergrass, down the old South Road from Whitecliff (docs/act8-design.md). Daylight, on Act VII's kit.
  // (ambient: its own 'tinder' (fx.js: chaff and straw on the wind up the road, dust low over the stubble))
  tinder: { level: 46, music: 'tinder', ambient: 'tinder', atmos: 'tinder', act: 8, pack: 'plain', light: 'sun' },
  // (the Vigil House: the Order's school, cut into the hill south of the Threshing Floor; dark under each roof until that
  // hall's fire is banked, act8Tick; ambient: 'vigil' in the Yard and under a roof in daylight, 'vigilDark' under a dark one)
  vigil: { level: 49, music: 'vigil', ambient: 'vigil', atmos: 'vigil', act: 8, pack: 'plain', light: 'sun' },
  // Act IX: the Ridge of Fires above Whitecliff at midwinter, and the Hollow under the roots where the host lives
  // (docs/act9-design.md). Night on Act VII's kit; no light kind (the hero's own light is the atmosphere's; a fire's
  // warmth and light are pools of light.js); the Cold runs on the Ridge (z.cold, the wind's)
  ridge: { level: 52, music: 'ridge', ambient: 'farlight', atmos: 'ridge', act: 9, pack: 'night' },
  hollow: { level: 55, music: 'hollow', ambient: 'crypt', atmos: 'hollow', act: 9, pack: 'night' },
  // Act X: the Threshing Floors down the Harvest Road, and the Drakos's Water, the dry gully above them (docs/
  // act10-contract.md §3-4). Full daylight, high summer: 'sun' zones with no clouds, the only shade the layout's own (the
  // gully's plane trees, L.shade); both on the code-made meadow, gravel and crag
  floors: { level: 58, music: 'floors', ambient: 'floors', atmos: 'floors', act: 10, pack: 'summer', light: 'sun' },
  gully: { level: 61, music: 'gully', ambient: 'gully', atmos: 'gully', act: 10, pack: 'summer', light: 'sun' },
  // Act XI: the Reedbeds down the River Road at dusk, and the Bridge over the flood by night (docs/act11-contract.md §3-4).
  // The Reedbeds a 'sun' zone (the low sun, the willows' shade L.shade); the Bridge no light kind (night, as Act IX). Every
  // shadow drawn (world11.js; the renderer's shadow map is off in both: enterZone)
  reeds: { level: 64, music: 'reeds', ambient: 'reeds', atmos: 'reeds', act: 11, pack: 'dusk', light: 'sun' },
  bridge: { level: 67, music: 'bridge', ambient: 'bridge', atmos: 'bridge', act: 11, pack: 'dusk' },
  // Act XII: the Almond Terraces up the Almond Path in first light, and Winterfold in the blue hour before sunrise
  // (docs/act12-contract.md §3-4), both on the Hanging Lake's snow (the rime pack: zonePacks)
  almonds: { level: 70, music: 'almonds', ambient: 'almonds', atmos: 'almonds', act: 12, pack: 'dawn', light: 'sun' },
  winterfold: { level: 73, music: 'winterfold', ambient: 'winterfold', atmos: 'winterfold', act: 12, pack: 'dawn' },
  gate: { level: 1, music: 'gate', ambient: 'gate', atmos: 'gate' }
};
// beacons that have answered Whitecliff's: Arna's hill after Act I, Deepstone after Act II, and after Act III the
// Evergreen's old beacon-tree far in the west, green-gold, that no hand lit (offsets from our beacon). After the Unmaking
// they are dark until the new fire, and then a fourth burns far to the north, on the Farthest Light, out on the sea ice
// beyond the Black Anvil (seed: no hilltop of ours). Once the sea is lit, the Saltborn's lights answer low on the north
// horizon (sea: they flash once a sweep). After Act VI the six peaks on the northern skyline, dark since the night the
// fires went out, burn every night either side of Arna's hill (peak: a sprite and its flames, no light of its own: the
// town's pooled lights stay for what is near)
export const FAR_BEACONS = [{ dx: -40, dz: -60, y: 14 }, { dx: 46, dz: -58, y: 17 }, { dx: -44, dz: -32, y: 8, color: 0xb8e060 }, { dx: 0, dz: -72, y: 12, color: 0xfff0c0, seed: true },
  { dx: -18, dz: -78, y: 8, color: 0xf0f4ff, sea: true, seed: true }, { dx: 20, dz: -80, y: 7, sea: true, seed: true }, { dx: 34, dz: -76, y: 6, sea: true, seed: true },
  { dx: -70, dz: -30, y: 10, peak: true, seed: true }, { dx: -22, dz: -62, y: 16, peak: true, seed: true }, { dx: -6, dz: -50, y: 13, peak: true, seed: true },
  { dx: 8, dz: -58, y: 15, peak: true, seed: true }, { dx: 26, dz: -50, y: 14, peak: true, seed: true }, { dx: 66, dz: -38, y: 11, peak: true, seed: true }];
// a far-off beacon: a glow seen through the fog (sprites ignore it), breathing like a fire (userData.k: a scene may shrink
// it); o.flash: a sea-light's period (s), a brighter pulse once a turn as its beam comes round, kept as userData.flash and
// read each frame (0 holds the pulse: a live sprite can be held and released)
export function farFire(p, color = 0xffa040, o = {}) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex('dot'), color, blending: THREE.AdditiveBlending, fog: false, depthWrite: false, transparent: true }));
  s.position.set(p.x, p.y, p.z); s.scale.setScalar(7);
  s.userData.flash = o.flash || 0;
  const ph = Math.random() * (o.flash || 1);
  s.onBeforeRender = () => {
    const fl = s.userData.flash, now = performance.now(), u = fl ? ((now / 1000 + ph) % fl) / fl : 1, f = u < 0.07 ? Math.sin((u / 0.07) * Math.PI) : 0;
    const k = 1 + Math.sin(now * 0.007) * 0.08 + Math.sin(now * 0.019) * 0.05 + f * 0.9;
    s.scale.setScalar(7 * k * (s.userData.k ?? 1));
  };
  return s;
}
// the zone's extra assets, fetched the first time it is visited: Act II's stone, snow and lava with the dwarves and the
// deep's beasts; Act III's wood with its Evergreen and beasts; Act IV's cinder with the ash people, the Forge's creatures,
// and Brokka and Durgan (folk) and Elati and Amaranthe (grove) for the camps and the keepers' statues. The Forge also
// takes the deep's lava and slabs.
// Act V's rime with the Saltborn (frost) and the sea's creatures. Some people come along for a while: the frost set in
// Whitecliff from the hook on (Alkyone, then the child) and in the Field while Alkyone waits at the Anvil Gate; and on the
// Farthest Light, from the seals to the lit sea, Brokka (folk) and Elati (grove) who bring their fires to the keepers
// Act VI's silt with the rime (most of its props and two of its layers) and the Saltborn again (frost); its creatures the
// group act6 (gfx/creatures.js ACT_FILES; before the group lands a cold session draws its stand-ins, crew below)
const READY = { deep: { folk: ['folk'], creatures: 'act2' }, wood: { folk: ['grove'], creatures: 'act3' }, cinder: { folk: ['ash', 'folk', 'grove'], creatures: 'act4' }, rime: { folk: ['frost'], creatures: 'act5' }, silt: { folk: ['frost'], creatures: 'act6' },
  // Act VII loads no people set (Halda is the boot smith, the keepers boot villagers) and no pack of its own: `melt` is
  // a name for this row only (the Hanging Lake draws on the rime, the Meltwaters on the boot layers)
  melt: { folk: [], creatures: 'act7' },
  // Act VIII: the Order stands on the Ashen Host's people set; its one beast (Aithon) on the elk
  plain: { folk: ['ash'], creatures: 'act8' },
  // Act IX: the host stands on the boot goblins, wargs and trolls; no people set (Halda is the boot smith)
  night: { folk: [], creatures: 'act7' },
  // Act X: no people set (Elianthe, the reapers and the Good Ladies are the boot set's); the Drakos and his sons on Act
  // I's troll, the locusts, the crows and the adders on shipped bodies (group act10)
  summer: { folk: [], creatures: 'act10' },
  // Act XI: the masons and the Water-shades on the Ashen Host's people set (the Master Mason its smith); the river's
  // creatures on shipped bodies (group act11). No pack of its own (zonePacks: none past Act VI but the Tarn's and the Ridge's)
  dusk: { folk: ['ash'], creatures: 'act11' },
  // Act XII: the band, Morfo, Argyris and Old Winter are the boot set's people; the Snowman is made in code (group act12:
  // the bear, the skua, the moth)
  dawn: { folk: [], creatures: 'act12' } };
const zonePacks = (id) => { const p = ZONES[id]?.pack; return p ? (id === 'forge' ? [p, 'deep'] : ZONES[id].act === 6 ? ['rime', p] : ZONES[id].act >= 7 ? (id === 'tarn' || id === 'ridge' || id === 'almonds' || id === 'winterfold' ? ['rime'] : []) : [p]) : []; };
function zoneFolk(id) {
  const h = G.hero, F = h?.flags || {}, out = [...(READY[ZONES[id]?.pack]?.folk || [])];
  if (id === 'farlight' && h.quest >= 29 && !F.seaLit) out.push('folk', 'grove');
  if (id === 'town' && ((h.quest >= 23 && F.newFire && (h.act4 ?? -1) >= 0) || F.alkyone)) out.push('frost');
  if (id === 'ashfield' && F.coal && !F.coastSeen) out.push('frost');
  // (and Tamarisk in the wood after Act VI, her epilogue)
  if (id === 'weep' && (h.act6 ?? -1) >= 0) out.push('frost');
  return [...new Set(out)];
}
// (a creature group the build does not list yet counts nothing: its stand-ins take its place)
const crew = (set) => { try { return set ? creatureCount(set) : 0; } catch (e) { return 0; } };
export function zoneReady(id, onPart) {
  const R0 = READY[ZONES[id]?.pack], folk = zoneFolk(id);
  // (engine: Acts II-IV let go on the way into an Act V or VI zone, all but what this one loads: unload.js)
  unloadOld(id, { packs: zonePacks(id), folk, group: R0?.creatures });
  if (!R0 && !folk.length) return Promise.resolve();
  const part = (pr) => pr.then((v) => { onPart?.(); return v; });
  return Promise.all([...zonePacks(id).map((k) => part(loadPack(k))), ...folk.map((f) => part(loadFolk(f))), R0 && crew(R0.creatures) ? loadCreatures(R0.creatures, onPart) : null]);
}
// how many parts zoneReady reports (0: nothing to fetch)
export const zoneParts = (id) => { const R0 = READY[ZONES[id]?.pack]; return zonePacks(id).length + zoneFolk(id).length + crew(R0?.creatures); };

// a zone's layout seed, the hero's own; Act V's two and Act VI's two are one per difficulty (a fresh coast on each), the
// story the same (h.wps keeps the bare ids; seedKey: where it is kept in hero.seeds; a wake reads it there without making
// one, game/wake.js)
export const seedKey = (id, diff) => (id === 'coast' || id === 'farlight' || ZONES[id]?.act >= 6 ? id + '@' + (diff || 0) : id);
function seedFor(id) {
  G.hero.seeds ||= {};
  const k = seedKey(id, G.hero.diff);
  if (!G.hero.seeds[k]) G.hero.seeds[k] = (Math.random() * 1e9) | 0;
  return G.hero.seeds[k];
}

// ---------- building ----------
// (each zone built has its own number: a co-op guest builds the host's again when it changes, net/coop.js)
let zoneEp = 0;
function createZone(id, o = {}) {
  const seed = o.seed ?? seedFor(id);
  let L;
  // the town keeps the far fires' hilltops clear of the woods beyond its edge (see build.js townBeyond)
  if (id === 'town') {
    L = genTown(); L.farFires = FAR_BEACONS.filter((F) => !F.seed).map((F) => ({ x: L.beacon.x + F.dx, z: L.beacon.z + F.dz }));
    // the north road to the Field of Ash opens with the fire that has to go north (the Cradle, at the end of q17)
    for (const e of L.exits) if (e.to === 'ashfield') e.locked = 'fireTaken';
  }
  else if (id === 'forest') L = genForest(seed);
  else if (id === 'crypt') L = genCrypt(seed);
  else if (id === 'pass') L = genPass(seed);
  else if (id === 'halls') L = genHalls(seed);
  else if (id === 'weep') L = genWeep(seed);
  else if (id === 'heart') L = genHeart(seed);
  else if (id === 'ashfield') L = genAshfield(seed);
  else if (id === 'forge') L = genForge(seed);
  else if (id === 'coast') L = genCoast(seed, { frozen: coastMode() === 'frozen' });
  else if (id === 'farlight') L = genFarlight(seed);
  else if (id === 'drained') L = genDrained(seed, { mode: drainedMode() });
  else if (id === 'bottom') L = genBottom(seed, { mode: bottomMode() });
  else if (id === 'thaw') L = genThaw(seed, { mode: thawMode() });
  else if (id === 'tarn') L = genTarn(seed, { mode: tarnMode() });
  else if (id === 'tinder') L = genTinder(seed);
  else if (id === 'ridge') L = genRidge(seed);
  else if (id === 'hollow') L = genHollow(seed);
  else if (id === 'vigil') L = genVigil(seed);
  else if (id === 'floors') L = genFloors(seed);
  else if (id === 'gully') L = genGully(seed);
  else if (id === 'reeds') L = genReeds(seed);
  else if (id === 'bridge') L = genBridge(seed);
  else if (id === 'almonds') L = genAlmonds(seed);
  else if (id === 'winterfold') L = genWinterfold(seed);
  else if (id === 'gate') L = (o.tier % 2 ? genCrypt(seed, { rooms: 12, mh: 30 }) : genForest(seed, { h: 120 }));
  // (Act V: what the story has done to the layout is laid on it before it is built: sealed leads, the skerry's state)
  if (ZONES[id]?.act === 5) act5Layout(id, L);
  if (ZONES[id]?.act === 6) act6Layout(id, L);
  if (ZONES[id]?.act === 7) act7Layout(id, L);
  const map = new GridMap(L.w, L.h, L.cells, L.low);
  // (Act VI: the Hearth's centre fire, its blocked 2 x 2, stops feet but not eyes or arrows: the Shade's last form stands
  // across it from the hero, so a bow or a staff shot at it crosses the fire)
  const HF = id === 'bottom' && L.spots?.hearth?.fire;
  if (HF) { map.over = new Uint8Array(L.w * L.h); const fx = Math.round(HF.x), fz = Math.round(HF.z); for (const [x, zz] of [[fx - 1, fz - 1], [fx, fz - 1], [fx - 1, fz], [fx, fz]]) map.over[zz * L.w + x] = 1; }
  const lvl = buildLevel(L, R.quality);
  // (Act VII's props are build7.js's, code-built, placed at gen7's spots in their first state for the reading: lvl.act7)
  if (ZONES[id]?.act === 7) { try { act7Level(L, lvl); } catch (e) { console.warn('act7Level', e); } }
  if (ZONES[id]?.act === 8) { try { act8Level(L, lvl); } catch (e) { console.warn('act8Level', e); } }
  if (ZONES[id]?.act === 9) { try { act9Level(L, lvl); } catch (e) { console.warn('act9Level', e); } }
  if (ZONES[id]?.act === 10) { try { act10Level(L, lvl); } catch (e) { console.warn('act10Level', e); } }
  if (ZONES[id]?.act === 11) { try { act11Level(L, lvl); } catch (e) { console.warn('act11Level', e); } }
  if (ZONES[id]?.act === 12) { try { act12Level(L, lvl); } catch (e) { console.warn('act12Level', e); } }
  // (ownSeed: built from the hero's own seed, not a co-op host's: only such a zone is one she may wake in, game/wake.js)
  const z = { id, L, map, lvl, level: o.level ?? ZONES[id].level, actors: [], pickups: [], interact: [], packs: [], seed, ownSeed: o.seed == null, tier: o.tier || 0, extra: [], emit4: [], ep: ++zoneEp };
  if (id === 'coast') z.mode = coastMode(); else if (id === 'farlight') z.mode = skyMode();
  else if (id === 'drained') z.mode = drainedMode(); else if (id === 'bottom') z.mode = bottomMode();
  else if (id === 'thaw') z.mode = thawMode(); else if (id === 'tarn') z.mode = tarnMode();
  // breakables
  for (const p of lvl.breakables) {
    const mesh = p.t === 'urn' ? propMesh('urn')
      : hasEnv(p.t) ? envMesh(p.t, (p.t === 'crate' ? 1.15 : 0.95) * (p.s || 1))
      : kitMesh('dungeon', p.t === 'barrel' ? 'barrel_small' : 'box_small', 0.42 * (p.s || 1));
    mesh.position.set(p.x, 0, p.z); mesh.rotation.y = rand.range(0, 6.28);
    const a = new Actor({ x: p.x, z: p.z, team: 'foe', kind: 'prop', radius: 0.45, hp: 1, def: { flesh: 'wood' } });
    a.prop = true; a.mesh = mesh; a.propType = p.t;
    a.remove = function () { if (this.removed) return; this.removed = true; R.scene.remove(this.mesh); };
    z.actors.push(a); z.extra.push(mesh);
  }
  // waypoint
  if (L.spots.waypoint) {
    const w = L.spots.waypoint, m = propMesh('waypoint'); m.position.set(w.x, 0, w.z);
    const disc = runeDisc(1.3); disc.position.set(w.x, 0.17, w.z);
    z.extra.push(m, disc); z.wpDisc = disc;
    z.interact.push({ kind: 'waypoint', x: w.x, z: w.z, r: 2.2, prompt: 'wp.title', use: () => emit('openPanel', 'waypoints') });
    z.emit = (z.emit || []).concat([{ x: w.x, y: 0.4, z: w.z, type: 'bluefire', s: 0.5 }]);
  }
  // shrines and chests (si, ci: their place in the layout's lists, the same on every build of the seed: game/wake.js)
  (L.spots.shrines || []).forEach((s, si) => {
    const m = propMesh('shrine'); m.position.set(s.x, 0, s.z); z.extra.push(m);
    const kind = rand.pick(['fury', 'speed', 'fortune', 'shield']);
    const light = { x: s.x, y: 2.4, z: s.z, color: 0xffe0a0, intensity: 10, range: 7, flicker: 0.2 };
    L.lights.push(light);
    const it = { kind: 'shrine', shrine: kind, x: s.x, z: s.z, r: 2, prompt: 'use', mesh: m, light, si };
    it.use = () => useShrine(z, it);
    z.interact.push(it);
    z.emit = (z.emit || []).concat([{ x: s.x, y: 2.25, z: s.z, type: 'fire', s: 0.45, shrine: it }]);
  });
  (L.spots.chests || []).forEach((c, ci) => {
    const m = hasEnv('chest') ? envChest(c.rare ? 1.15 : 1) : kitMesh('dungeon', c.rare ? 'chest_gold' : 'chest', 0.55); m.position.set(c.x, 0, c.z); m.rotation.y = rand.range(-0.4, 0.4);
    z.extra.push(m);
    const it = { kind: 'chest', rare: c.rare, x: c.x, z: c.z, r: 1.8, prompt: 'open', mesh: m, ci };
    it.use = () => openChest(z, it);
    z.interact.push(it);
  });
  // exits
  for (const e of L.exits) z.interact.push({ kind: 'exit', to: e.to, x: e.x, z: e.z, r: 2.4, prompt: e.label, locked: e.locked, use: () => takeExit(z, e) });
  // packs spawn when the hero comes near
  // (?nopacks: a test's bare zone, asked for by name, never assumed: docs/act7-contract.md, the four test rules)
  if (!NOPACKS) L.packs.forEach((p, i) => z.packs.push(Object.assign({ id: id + i, spawned: false }, p)));
  // bosses
  if (id === 'forest') z.bossSpot = { kind: 'weaver', x: L.boss.x, z: L.boss.z - 2 };
  if (id === 'crypt') z.bossSpot = { kind: 'barrowLord', x: L.boss.x, z: L.boss.z };
  if (id === 'pass') { z.bossSpot = { kind: 'stonewarden', x: L.boss.x, z: L.boss.z }; z.gateDoors = deepGateDoors(L.gate, !!G.hero.flags.stonewarden); z.extra.push(z.gateDoors); }
  if (id === 'halls') {
    z.bossSpot = { kind: 'moltenKing', x: L.boss.x, z: L.boss.z };
    const s = L.spots.npcs.brokka, a = spawnNpc('brokka', s.x, s.z, s.r); a.home = s.r; z.actors.push(a);
    z.interact.push({ kind: 'npc', npc: 'brokka', actor: a, x: s.x, z: s.z, r: 2.4, prompt: 'talk', use: () => emit('talk', 'brokka', a) });
  }
  if (id === 'weep' || id === 'heart') act3Zone(z);
  if (ZONES[id].act === 4) act4Zone(z);
  if (ZONES[id].act === 5) act5Zone(z);
  if (ZONES[id].act === 6) act6Zone(z);
  if (ZONES[id].act === 7) act7Zone(z);
  if (ZONES[id].act === 8) act8Zone(z);
  if (ZONES[id].act === 9) act9Zone(z);
  if (ZONES[id].act === 10) act10Zone(z);
  if (ZONES[id].act === 11) act11Zone(z);
  if (ZONES[id].act === 12) act12Zone(z);
  if (id === 'pass') goatTrack(z);
  if (id === 'town') { southRoad(z); ridgePath(z); harvestRoad(z); riverRoad(z); almondPath(z); }
  // town people and the stash
  if (id === 'town') {
    const N = L.spots.npcs;
    z.townNpc = {};
    for (const k of ['wayfarer', 'smith', 'healer']) {
      const s = N[k], a = spawnNpc(k, s.x, s.z, s.r); a.home = s.r; z.actors.push(a);
      const it = { kind: 'npc', npc: k, actor: a, x: s.x, z: s.z, r: 2.4, prompt: 'talk', use: () => emit('talk', k, a) };
      z.interact.push(it); z.townNpc[k] = { a, it };
    }
    N.villagers.forEach((s, i) => { const a = spawnNpc('villager', s.x, s.z, s.r); a.home = s.r; a.bark = i; z.actors.push(a); z.interact.push({ kind: 'npc', npc: 'villager', bark: i, actor: a, x: s.x, z: s.z, r: 2, prompt: 'talk', use: () => emit('talk', 'villager', a) }); });
    z.interact.push({ kind: 'stash', x: 36, z: 41.5, r: 2, prompt: 'stash.title', use: () => emit('openPanel', 'stash') });
    townFires(z);
  }
  // actors were added to the scene on creation; keep them parked until we enter
  for (const a of z.actors) if (a.avatar) R.scene.remove(a.avatar.group);
  return z;
}

// ---------- entering and leaving ----------
export function leaveZone() {
  const z = G.zone; if (!z) return;
  R.scene.remove(z.lvl.group);
  for (const m of z.extra) R.scene.remove(m);
  for (const a of z.actors) { if (a.avatar) R.scene.remove(a.avatar.group); if (a.mesh) R.scene.remove(a.mesh); }
  for (const p of z.pickups) { if (p.mesh) R.scene.remove(p.mesh); if (p.beam) R.scene.remove(p.beam); }
  // pets don't follow across zones
  for (const a of z.actors) if (a.pet && !a.dead) { a.dead = true; a.remove(); }
  clearProjs(); clearFX(); clearLights(); stopFlues();
  // (TIDE and ICE are the current zone's: none until act5Enter binds the next one's, even while a panel holds the ticks)
  resetTide(null); resetIce(null);
  if (z.run) endBellows(z, false);
  if (G.player?.avatar) R.scene.remove(G.player.avatar.group);
  G.bossActor = null;
}
// A zone built light: on a phone, Act V's two (the Frozen Coast froze the owner's phone for months, whatever was mended);
// on any device, a zone that ended the page in its first frames here (gfx/diag.js diagHeavy)
// on any device, a zone that ended the page in its first frames here (gfx/diag.js diagHeavy). 1 light: built as the
// lowest quality builds it, no shadows, the other zones let go. 2 bare (it ended the page even so): its patched and
// hand-written materials give way to plain ones (bareZone), at a lower resolution still
// (a phone of 4 GB or less, or one that does not say, draws Act V bare from the start: the owner's is one, an Adreno 618)
// (7 December: no longer from the start. What stopped the owner's phone in Act V was the screen's frost, ui/overlay.js,
// not the zones: they are drawn whole again, and lighter only where a page did end early in one: diag.js)
export const zoneLight = (id) => (heavyOff() ? 0 : Math.min(2, Math.max(LOWQ.has('bare5') && ZONES[id]?.act === 5 ? 2 : 0, diagHeavy(id))));
const LOWQ = (() => { try { return new Set((new URLSearchParams(location.search).get('low') || '').split(',')); } catch (e) { return new Set(); } })();
// every material of the zone's own level that carries a shader patch becomes a plain Lambert one with its colour and its
// map; a hand-written shader's mesh (foam, glints, the aurora's veil) is hidden. The game's rules read none of them
function bareZone(z) {
  const plain = new Map();
  const swap = (m) => {
    if (!m || (m.onBeforeCompile === THREE.Material.prototype.onBeforeCompile && !m.isShaderMaterial)) return m;
    // (the sea and the ice too: the phone froze with only those two left as they were. The water a flat sheet at the tide's
    // height, which the ground hides where it stands above it (tide.js lifts it); the ice one pale colour)
    if (m.userData?.keepBare) {
      let p = plain.get(m);
      if (!p) { const sea = m.isMeshBasicMaterial; p = sea ? new THREE.MeshBasicMaterial({ color: 0x1b2a36, transparent: true, opacity: 0.86, depthWrite: false }) : new THREE.MeshLambertMaterial({ color: 0x9fb0c0, transparent: !!m.transparent, opacity: m.transparent ? 0.5 : 1, depthWrite: m.depthWrite }); p.userData.own = true; p.userData.flatSea = sea; plain.set(m, p); }
      return p;
    }
    if (m.isShaderMaterial) return null;
    let p = plain.get(m);
    if (!p) { p = new THREE.MeshLambertMaterial({ color: m.color ? m.color.clone() : new THREE.Color(0x8a96a4), map: m.map || null, transparent: !!m.transparent, opacity: m.opacity ?? 1, side: m.side, vertexColors: !!m.vertexColors, alphaTest: m.alphaTest || 0, depthWrite: m.depthWrite }); p.userData.own = true; plain.set(m, p); }
    return p;
  };
  const one = (o) => {
    if (!o.isMesh && !o.isPoints && !o.isLine) return;
    if (Array.isArray(o.material)) { o.material = o.material.map((m) => swap(m) || m); return; }
    const p = swap(o.material); if (p === null) o.visible = false; else { o.material = p; if (p.userData?.flatSea) (z.flatSea ||= []).push(o); }
  };
  z.lvl.group.traverse(one); for (const m of z.extra) m.traverse(one);
}
export function enterZone(id, o = {}) {
  leaveZone();
  let z = G.zones[id];
  // (Act V: a coast built before the Freeze, or a Farthest Light under another sky, is built again from its seed; Act VI:
  // the Drained Sea once the Ketos is down, the Bottom once her fire burns)
  const stale = z && ((id === 'coast' && z.mode !== coastMode()) || (id === 'farlight' && z.mode !== skyMode())
    || (id === 'drained' && z.mode !== drainedMode()) || (id === 'bottom' && z.mode !== bottomMode())
    || (id === 'thaw' && z.mode !== thawMode()) || (id === 'tarn' && z.mode !== tarnMode()));
  if (!z || o.fresh || stale) {
    if (z) disposeZone(z);
    // a light zone (zoneLight): the other zones this page still holds are let go first (their meshes come back from
    // their seeds when she returns; alone only, a party's host keeps what its guests stand in), and it is built as the
    // lowest quality builds it (its ground, sea and ice in their plain forms, no far trees) while the rest of the game
    // stays as it was
    const light = zoneLight(id), q0 = R.quality;
    if (light && !NET.mode) for (const k of Object.keys(G.zones)) if (k !== id && G.zones[k]) { disposeZone(G.zones[k]); delete G.zones[k]; }
    if (light) R.quality = 0;
    try { z = G.zones[id] = createZone(id, o); } finally { R.quality = q0; }
    z.light = light; if (light >= 2) { try { bareZone(z); } catch (e) { console.warn('bareZone', e); } }
  }
  G.zone = z; G.actors = z.actors; G.pickups = z.pickups;
  R.scene.add(z.lvl.group);
  for (const m of z.extra) R.scene.add(m);
  for (const a of z.actors) { if (a.avatar) R.scene.add(a.avatar.group); if (a.mesh) R.scene.add(a.mesh); }
  for (const p of z.pickups) { if (p.mesh) R.scene.add(p.mesh); if (p.beam) R.scene.add(p.beam); }
  for (const l of z.L.lights) addLight(l);
  setEmitters(zoneEmitters(z));
  const Z = ZONES[id];
  // Act III: the Still Wood holds its breath until the First Autumn (wind, dry leaves, lanterns, heartbeat all follow)
  const act3 = Z.act === 3, aut = act3 && !!G.hero.flags.autumn, v = aut ? 'Autumn' : '';
  setAmbient(Z.ambient + (act3 ? v : ''));
  // (a zone whose atmosphere is not in yet sets its own stand-in: act6Enter)
  const atm = ATMOS[Z.atmos + (act3 ? v : '')]; if (atm) setAtmosphere(atm);
  WIND.uSnow.value = id === 'pass' || Z.act === 5 || id === 'tarn' || (Z.act === 12 && !G.hero.flags.act12) ? 1 : 0;
  WIND.uTown.value = 0;   // (Whitecliff's own snow, Act XII: world12 townSnow12)
  SEA.sky = Z.act === 5;
  WIND.uWind.value = act3 && !aut ? 0 : 1;
  setAutumn(aut ? 1 : 0);
  FX.beat = aut ? 0 : 1;
  z.heartProp?.userData.setBeat(aut ? 0 : 1);
  Audio.mood({ autumn: aut });
  Audio.music(Z.music);
  if (id === 'weep' && !aut) startDrips(z.L.weepers); else stopDrips();
  if (act3) act3Presence(z);
  // Act IV: the night or the heat, the lit lamps and their light, the flues, who is where
  if (Z.act === 4) act4Enter(z);
  else if (Z.act === 5) act5Enter(z);
  else if (Z.act === 6) act6Enter(z);
  else if (Z.act === 7) act7Enter(z);
  else if (Z.act === 8) act8Enter(z);
  else if (Z.act === 9) act9Enter(z);
  else if (Z.act === 10) act10Enter(z);
  else if (Z.act === 11) act11Enter(z);
  else if (Z.act === 12) act12Enter(z);
  else if (id === 'town') { ridgePath(z); harvestRoad(z); riverRoad(z); almondPath(z); townFires(z); if (G.hero.flags.seaLit) { setAtmosphere(ATMOS.townAurora); SEA.sky = true; } if (townSnow12(z)) SEA.sky = false; }
  // (snow under daylight: the goal's line on a dark strip, ui/style.css body.white)
  document.body.classList.toggle('white', WIND.uSnow.value > 0 && Z.act !== 5 && id !== 'pass');
  // (a phone draws Act V's zones at a lower resolution: gfx.js heavyZone)
  heavyZone(z.light >= 2 ? 2 : Z.act === 5 || !!Z.heavy || diagHeavy(id) > 0);
  // (Act XI's shadows are drawn, never the shadow map's: a phone with no shadows plays the same act, world11.js)
  zoneShadows(!z.light && !z.act11);
  // where the hero appears
  // (a function of the zone, called once it is built and its act entered (checkpoints, tide, ice, the story's openings),
  // before she is placed: a wake, game/wake.js)
  let at = typeof o.at === 'function' ? o.at(z) : o.at;
  if (!at || at === 'start') at = z.L.start;
  else if (at === 'waypoint') at = z.L.spots.waypoint ? { x: z.L.spots.waypoint.x, z: z.L.spots.waypoint.z + 2 } : z.L.start;
  else if (at === 'waypoint2') at = z.L.spots.camp2 ? { x: z.L.spots.camp2.x, z: z.L.spots.camp2.z + 2 } : z.L.start;
  // (Act VI's way home: the Gate ring brings her out beside Isarn's staff, planted where he stood by the beacon)
  else if (at === 'staff') { const s = z.L.spots.npcs?.wayfarer; at = s ? { x: s.x, z: s.z + 2 } : z.L.start; }
  else if (typeof at === 'string') {
    // (an exit that names its own arrival, e.at, goes one way: never the way in from where it leads, as the Gate ring,
    // which comes out by Isarn's staff and has no way back down from Whitecliff)
    const e = z.L.exits.find((x) => x.to === at && !x.at), L = z.L;
    // step in from the exit, north or south of it (the town's west road to the woods: east of it)
    const side = e && id === 'town' && e.to === 'weep';
    at = !e ? L.start : side ? { x: e.x + (e.x > L.w / 2 ? -2.5 : 2.5), z: e.z } : { x: e.x, z: e.z + (e.z > L.h / 2 ? -2.5 : 2.5) };
  }
  at = z.map.nearestFloor(at.x, at.z);
  if (!G.player) G.player = createPlayer(G.hero, at.x, at.z);
  const pl = G.player;
  pl.x = at.x; pl.z = at.z; pl.kx = pl.kz = 0; pl.act = null; pl.y = 0;
  R.scene.add(pl.avatar.group);
  if (pl.trail) { pl.trail.dispose(); pl.trail = null; }
  if (id === 'town' && G.portal) spawnTownPortal(z);
  updateCamera(0, pl.x, pl.z, true);
  z.map.reveal(pl.x, pl.z, 12);
  if (!G.hero.wps.includes(id) && id !== 'gate' && z.L.spots.waypoint && id === 'town') G.hero.wps.push(id);
  // (the Icebound Ship's waypoint is found on arrival; the Landing's with its hearth, story.js)
  emit('zoneEnter', id, z);
  // (a boss she left in the middle of its fight is up still, with the life it had: its bar, its music and its sky are back)
  { const b = z.boss; if (b?.awake && !b.dead && !b.removed && !b.holdWake && G.zone === z && NET.mode !== 'guest') emit('bossBack', b); }
  return z;
}
// a zone dropped for good (built again, or its difficulty changed): its actors, the geometry of its level (Act V's water
// and ice are large) and of the props put on it (z.extra: lights, stones, cairns...), but the shared code models; the
// materials made for one prop alone (userData.own: glows, halos, glass); its props' beam ticks (sea.js TICKS would hold
// them); the crack texture. (Never a pack's texture: a phone lets its decoded image go once uploaded, it could not be
// uploaded again.) Undisposed, three keeps every drawn geometry's buffers alive
export function disposeZone(z) {
  for (const a of z.actors) a.remove();
  for (const p of z.pickups) { if (p.mesh) R.scene.remove(p.mesh); if (p.light) removeLight(p.light); }
  const gone = new Set();
  const drop = (o) => {
    gone.add(o);
    if ((o.isMesh || o.isLine || o.isPoints) && !o.geometry.userData?.shared) o.geometry.dispose();
    if (o.isInstancedMesh) o.dispose();
    for (const m of [].concat(o.material || [])) if (m.userData?.own) m.dispose();
  };
  z.lvl.group.traverse(drop);
  for (const m of z.extra) m.traverse(drop);
  for (const t of TICKS) if (gone.has(t.obj)) TICKS.delete(t);
  z.ice?.tex?.dispose?.();
}
// what the story has opened since a zone was built, laid on it from the flags (a co-op guest's zone: the host's story moves
// on while it stands there, net/coop.js), quietly (the host's own sounds and dust come through the mirror), only where it
// is still shut: the Heartwood's thorn walls, the Root Gate, the slag on the Great Stair, the Anvil Gate, the skerry while
// the Tower walks, a Breathing-hole sealed (its lead thick ice, its three lamps one marker-light). The cells come from this
// page's own layout, never from a peer. (The skerry shut again under the dead Tower: ai.js skerryClose)
export function storyOpenings(z) {
  const F = G.hero.flags, L = z?.L; if (!L) return 0;
  let n = 0;
  const open = (cells) => { const k = cells ? z.map.open(cells) : 0; n += k; return k; };
  if (z.id === 'heart') (L.thorns || []).forEach((t, i) => { if ((F.autumn || F['thorn' + i]) && open(t.cells)) z.act3?.thorns?.[i]?.userData.wither(); });
  if (z.id === 'weep' && F.hart && open(L.spots.rootGate?.cells)) z.act3?.gate?.userData.setOpen(true);
  if (z.id === 'forge' && F.plug && open(L.plug?.cells)) z.act4?.plug?.userData.melt?.();
  if (z.id === 'ashfield' && F.ivar && open(L.gate?.cells)) z.act4?.gate?.userData.setOpen(true);
  if (z.id === 'coast' && F.towerWake && !F.towerDown) open(L.spots.skerry?.cells);
  // (Act VI: the Stair's walls of the lamps put out, the Heap's gaps shut while the Ketos is awake: openings6 may also close)
  if (ZONES[z.id]?.act === 6) n += openings6(z);
  if (z.id === 'farlight' && z.act5) for (const ho of L.spots.holes) {
    const A = z.act5; if (!F['hole' + ho.id] || !A.lamps.some((it) => it.hole === ho.id)) continue;
    for (const it of A.lamps.filter((l) => l.hole === ho.id)) { light5(z, it, false); const i = z.interact.indexOf(it); if (i >= 0) z.interact.splice(i, 1); showExtra(z, it.mesh, false); }
    A.lamps = A.lamps.filter((it) => it.hole !== ho.id);
    const m = marker5(z, ho); A.markers.push(m); if (G.zone === z) R.scene.add(m);
    light5(z, m.userData.it, true);
    if (G.zone === z) { freezeCells(ho.lead); freezeWave(ho.id, ho.x, ho.z, ho.leadR, 0); }
  }
  if (n) emit('mapChanged');
  return n;
}

// ---------- packs ----------
const tmp = [];
export function updatePacks() {
  const z = G.zone, pl = G.player; if (!z || !pl) return;
  // (co-op: a guest's monsters are the host's; on the host a pack wakes for whichever hero comes near)
  if (NET.mode === 'guest') return;
  const D = DIFFS[G.hero.diff], hs = heroes(), near = (x, zz, r) => hs.some((h) => Math.hypot(x - h.x, zz - h.z) <= r);
  for (const p of z.packs) {
    if (p.spawned) continue;
    if (!near(p.x, p.z, 32)) continue;
    p.spawned = true;
    spawnPack(z, p, D);
  }
  // Silverhorn rises only once the Long Sorrow is known (the bellow after the third Tear sets quest 13)
  const asleep = (z.bossSpot?.kind === 'silverhorn' && G.hero.quest < 13) || (z.bossSpot?.kind === 'aithon' && embers8() < 3) || (z.bossSpot?.kind === 'ragna' && banks8() < 3) || (z.bossSpot?.kind === 'mandra' && fires9() < 3) || (z.bossSpot?.kind === 'chief' && cracks9() < 3) || (z.bossSpot?.kind === 'kyra' && dances10() < 3) || (z.bossSpot?.kind === 'drakos' && dams10() < 3)
    // (Act XI: the Master Mason once the three posts are pulled, the Stoicheio once the three piers are read: world11.js)
    || (z.bossSpot?.kind === 'mastoras' && posts11() < 3) || (z.bossSpot?.kind === 'stoicheio' && piers11() < 3)
    // (Act XII: the Bear once the three fields are woken, Old Winter once his three sleepers are: world12.js)
    || (z.bossSpot?.kind === 'arkouda' && fields12() < 3) || (z.bossSpot?.kind === 'cheimonas' && heralds12() < 3);
  if (z.bossSpot && !z.bossSpawned && !asleep && near(z.bossSpot.x, z.bossSpot.z, 30)) spawnBoss(z);
  // Act V: at high water the flood waves walk in from the sea's edge (tide.js keeps their clock: one each 25 s while the
  // water stands at 0.75 m or more, at most two alive; the pack is combat's)
  if (z.tide && PACKS.floodWave) {
    const alive = new Set(); for (const a of z.actors) if (!a.dead && a.packId?.startsWith?.('wave')) alive.add(a.packId);
    const s = alive.size < 2 && floodWave(z);
    if (s) {
      // (the waves gone under are dropped from the list, so it does not grow all evening)
      for (let k = z.packs.length - 1; k >= 0; k--) if (z.packs[k].wave && !alive.has(z.packs[k].id)) z.packs.splice(k, 1);
      const p = { x: s.x, z: s.z, n: 3, tag: 'floodWave', id: 'wave' + (z.tide.waves = (z.tide.waves || 0) + 1), spawned: true, wave: true }; z.packs.push(p); spawnPack(z, p, D);
    }
  }
  // the voices that speak once per place: Act III's Lady in the still trees (until the First Autumn), Act IV's Voice in
  // the Cradle between the lamps (until Ivar is at rest; v.need: only after that lamp burns)
  const F = G.hero.flags, act = ZONES[z.id]?.act, mute = act === 3 ? F.autumn || F.ladyDown : act === 4 ? F.ivar || F.crownUnmade : act === 5 ? (z.id === 'coast' ? !!F.frozen : !!F.seaLit) : act === 6 ? !!F.herFire : act === 7 ? !!F.act7 : false;
  if (z.voices && !mute) for (const v of z.voices) if (!v.done && (!v.need || F[v.need]) && Math.hypot(v.x - pl.x, v.z - pl.z) < v.r) { v.done = true; emit('voice', v.key, v); }
}
// the zone's boss, where it waits (when the hero comes near, or now: a story scene that needs it in the frame)
export function spawnBoss(z) {
  if (!z?.bossSpot || z.bossSpawned) return z?.boss || null;
  z.bossSpawned = true;
  const pl = G.player, F = G.hero.flags;
  const first = z.bossSpot.kind === 'kallisto' || z.bossSpot.kind === 'weaver' || z.bossSpot.kind === 'stonewarden' || z.bossSpot.kind === 'silverhorn' || z.bossSpot.kind === 'ivar' || z.bossSpot.kind === 'tower' || z.bossSpot.kind === 'ketos';
  const b = spawnMonster(z.bossSpot.kind, z.bossSpot.x, z.bossSpot.z, { level: Math.max(z.level + (first ? 2 : 3), G.hero.level + 1) });
  b.rot = Math.PI * 0.0 + angleTo(b.x, b.z, pl.x, pl.z);
  // Karthax waits under the slag until the story has brought the shards to him (story.js 'karthaxArrive')
  if (b.kind === 'karthax') { b.holdWake = true; b.hidden = true; b.y = -3.4; b.rot = angleTo(b.x, b.z, z.L.spots.anvil?.x ?? b.x, (z.L.spots.anvil?.z ?? b.z) + 9); }
  // the Walking Tower lies as Skerry Bay's island until the story wakes it (story.js 'towerWake')
  if (b.kind === 'tower' && !F.towerWake) b.holdWake = true;
  // the Skotos lies under the ice edge until the Farthest Light is touched (story.js skotosRises), facing the tower
  if (b.kind === 'skotos') { b.holdWake = true; b.hidden = true; b.rot = angleTo(b.x, b.z, z.L.boss.x, z.L.boss.z); }
  // Act VI: the Ketos lies under the Mere until she comes into the Heap (act6Tick: the story's 'ketosWake')
  if (b.kind === 'ketos' && !F.ketosWake) b.holdWake = true;
  // the Shade of the Gate stands by the dark Gate ring until she comes into the Hearth (act6Tick: 'shadeWake')
  if (b.def?.legKey === 'shade') { b.holdWake = true; b.rot = angleTo(b.x, b.z, z.L.boss.x, z.L.boss.z); }
  z.actors.push(b); z.boss = b;
  if (G.zone === z && b.avatar) R.scene.add(b.avatar.group);
  return b;
}
// (a pack brought by a lookout's hold: game/fires7.js)
export const spawnPack7 = (z, p) => { const q = Object.assign({ id: z.id + 'h' + (z.packs.length + 1), spawned: true }, p); z.packs.push(q); return spawnPack(z, q, DIFFS[G.hero.diff]); };
function spawnPack(z, p, D) {
  const tag = z.id === 'gate' ? 'gate' : p.tag;
  // co-op: bigger packs and more champions for a party (data.js COOP)
  const ci = NET.mode === 'host' ? Math.min(4, NET.n) - 1 : 0;
  let n = Math.round(p.n * (0.85 + D.elite * 0.15) * COOP.pack[ci]);
  // (a flock of choughs is never more than seven: Act VII, the Mob)
  if (tag === 'choughs') n = Math.min(n, 7);
  let elite = p.elite;
  if (!elite && Math.random() < 0.06 * D.elite * COOP.elite[ci]) elite = 'champion';
  // (an Act VI pack whose tag combat's PACKS does not hold yet: the Sunken stand in, never Act I's goblins)
  const weights = PACKS[tag] || (ZONES[z.id]?.act === 6 ? PACKS.sunkenCrew : ZONES[z.id]?.act >= 7 ? PACKS.hillWolves : PACKS.goblins);
  // (Act XI done: the river lies in its bed, its Water-shades and Water-weeds are gone from the packs, a Crayfish in their
  // place: docs/act11-contract.md §12)
  const calm11 = ZONES[z.id]?.act === 11 && !!G.hero.flags.act11;
  // (Act XII done: the band is home with its faces bare; Snow Wolves in its place, the Magpies as ever)
  const calm12 = ZONES[z.id]?.act === 12 && !!G.hero.flags.act12;
  const pick = () => { const k = rand.weighted(weights); return calm11 && (k === 'neroiskios' || k === 'nerovourlo') ? 'karavida' : calm12 && MONSTERS[k].mummer ? 'chionolykos' : k; };
  // Act III packs are built round a lead creature (the den's bear, the grove's Rootwarden, the Mourners): it comes first
  const lead = PACK_LEAD[tag];
  let leadTaken = 0;
  const spots = [];
  const place = () => { for (let k = 0; k < 12; k++) { const a = rand.range(0, 6.28), r = rand.range(0.5, 3.2); const x = p.x + Math.sin(a) * r, y = p.z + Math.cos(a) * r; if (z.map.walkable(x, y) && !spots.some((s) => Math.hypot(s.x - x, s.z - y) < 0.9)) { spots.push({ x, z: y }); return { x, z: y }; } } return z.map.nearestFloor(p.x, p.z); };
  const gateMul = z.id === 'gate' ? Math.pow(1.14, z.tier) : 1;
  const opts = { packId: p.id, gateMul };
  const nAff = G.hero.diff >= 3 ? 3 : G.hero.diff >= 2 ? 2 : 1;
  if (elite === 'champion') {
    let kind = pick() === 'spiderling' ? 'spider' : pick();
    if (MONSTERS[kind].big) kind = z.id === 'pass' || z.id === 'halls' ? 'stoneborn' : z.id === 'weep' || z.id === 'heart' ? 'rootsworn' : z.id === 'ashfield' || z.id === 'forge' ? 'ashSpear' : z.id === 'coast' || z.id === 'farlight' || ZONES[z.id]?.act === 6 ? 'sunken' : ZONES[z.id]?.act === 7 ? 'hillWolf' : ZONES[z.id]?.act === 8 ? 'wakeful' : ZONES[z.id]?.act === 10 ? 'sfalangi' : ZONES[z.id]?.act === 11 ? 'karavida' : ZONES[z.id]?.act === 12 ? 'chionolykos' : 'ash';
    const aff = rollAffixes(nAff + 1);
    const cnt = aff.includes('horde') ? 5 : 3;
    for (let i = 0; i < cnt; i++) { const s = place(); z.actors.push(spawnMonster(kind, s.x, s.z, Object.assign({ elite: 'champion', affixes: aff }, opts))); }
    n = Math.max(0, n - cnt - 1);
  } else if (elite === 'rare') {
    let kind = p.tag === 'troll' ? 'troll' : lead ? lead[0] : pick(); if (kind === 'spiderling') kind = 'spider';
    if (lead) leadTaken = 1;
    const aff = rollAffixes(nAff + 2);
    const s = place(); z.actors.push(spawnMonster(kind, s.x, s.z, Object.assign({ elite: 'rare', affixes: aff }, opts)));
    // big brutes come alone
    const minions = MONSTERS[kind].big ? 0 : (aff.includes('horde') ? 6 : 3);
    for (let i = 0; i < minions; i++) { const q = place(); z.actors.push(spawnMonster(kind, q.x, q.z, Object.assign({ minion: true }, opts))); }
    n = Math.max(0, n - minions - 1);
  }
  const kinds = lead ? packKinds(tag, n + leadTaken, rand.weighted).slice(leadTaken) : null;
  for (let i = 0; i < n; i++) {
    const s = place(); const kind = kinds ? kinds[i] : pick();
    const m = spawnMonster(kind, s.x, s.z, opts);
    if (MONSTERS[kind].rises && Math.random() < 0.5) { m.dormant = true; m.avatar?.play('bonePile', 1); }
    z.actors.push(m);
  }
}

// ---------- interactables ----------
export function nearestInteract() {
  const z = G.zone, pl = G.player; if (!z || !pl) return null;
  let best = null, bd = 1e9;
  for (const it of z.interact) {
    // (one asleep for the night, a Good Night's, keeps no talk, whatever a presence pass wrote in its used)
    if (it.used || it.actor?.gnAsleep) continue;
    // (it.prio: one that wins over a nearer one without it, the Ketos's bells in its blind phase: combat's)
    const d = Math.hypot(it.x - pl.x, it.z - pl.z), s = d - (it.prio || 0) * 100;
    if (d < it.r && s < bd) { bd = s; best = it; }
  }
  // co-op: a guest touches only its own things (chests, shrines, its stash) and the shops; the story is the host's
  if (best && NET.mode === 'guest') {
    if (!NET.h.canUse(best)) return null;
    if (best.kind === 'npc') return (best.netUse ||= Object.assign(Object.create(best), { use: () => NET.h.guestUse(best) }));
  }
  return best;
}
function useShrine(z, it) {
  shrineSpent(z, it);
  const pl = G.player;
  const dur = it.shrine === 'fortune' ? 60 : 30;
  pl.buffs['shrine' + it.shrine[0].toUpperCase() + it.shrine.slice(1)] = dur;
  ring(it.x, it.z, 4, 0xffe0a0, 0.7); glowBurst(it.x, 2.2, it.z, 0xffe0a0, 40, 5, 0.35, 0.8);
  Audio.sfx('shrine');
  emit('toast', t('shrine.' + it.shrine) + ': ' + t('shrine.' + it.shrine + '.d'));
}
// a shrine spent: its fire and light out (useShrine; and a wake's, game/wake.js, which gives no blessing again)
export function shrineSpent(z, it) {
  it.used = true;
  if (it.light) removeLight(it.light);
  z.emit = (z.emit || []).filter((e) => e.shrine !== it);
  refreshEmit(z);
}
function openChest(z, it) {
  it.used = true;
  Audio.sfx('chest');
  const L = Math.max(z.level, G.hero.level), D = DIFFS[G.hero.diff];
  sparks(it.x, 0.8, it.z, 20, 0xffd070, 4);
  addLight({ x: it.x, y: 1.5, z: it.z, color: 0xffd070, intensity: 25, range: 8, life: 1.2, fade: 1.2 });
  if (it.mesh?.userData.lid) swingLid(it.mesh.userData.lid);
  else if (it.mesh) { it.mesh.rotation.x = -0.15; it.mesh.position.y = 0.02; }
  // (it.due: its drops still to land. A wake keeps it opened only once they have: a quit before leaves it shut, its loot
  // never made, game/wake.js)
  const n = it.rare ? rand.int(2, 4) : rand.int(1, 2), ng = it.rare ? 4 : 2;
  it.due = n + ng;
  for (let i = 0; i < n; i++) later(0.15 + i * 0.15, () => { it.due--; dropItem(it.x, it.z, makeItem(L, { elite: it.rare, mf: G.stats.mf, legMul: D.leg, rar: it.rare && i === 0 ? 2 : undefined })); });
  for (let i = 0; i < ng; i++) later(0.1 + i * 0.1, () => { it.due--; dropGold(it.x, it.z, Math.round((8 + L * 3) * rand.range(0.7, 1.3) * D.gold)); });
}
// a chest a wake finds opened (game/wake.js): open as openChest leaves it, nothing in it
export function chestOpened(it) {
  it.used = true;
  if (it.mesh?.userData.lid) it.mesh.userData.lid.rotation.x = -1.9;
  else if (it.mesh) { it.mesh.rotation.x = -0.15; it.mesh.position.y = 0.02; }
}
// the scanned chest's lid swings back on its hinge
function swingLid(lid) {
  let t = 0;
  const step = () => { t = Math.min(1, t + 0.06); lid.rotation.x = -1.9 * (1 - (1 - t) ** 3); if (t < 1) later(0.016, step); };
  step();
}
// where she gets up in a zone after a death, and wakes when the spot a save left her on will not do (game/wake.js): Act
// IV's last waylamp she lit or touched (by the Anvil: the Great Stair), Act V's checkpoint (z.checkpoint, built from the
// flags on entry); else the nearer of the zone's two waypoints to (x, zz) once the second is known (the Field's Elati
// camp); else its waypoint, else its start
export function retryAt(z, x, zz) {
  const S = z.L.spots; let at = z.checkpoint;
  if (!at && S.camp2 && G.hero.wps.includes(z.id + '@2')) { const d1 = S.waypoint ? Math.hypot(x - S.waypoint.x, zz - S.waypoint.z) : 1e9, d2 = Math.hypot(x - S.camp2.x, zz - S.camp2.z); at = d2 < d1 ? 'waypoint2' : 'waypoint'; }
  return at || (S.waypoint ? 'waypoint' : 'start');
}
// (exported for Act X's Harvest Road and Act XI's River Road, world10.js harvestRoad, world11.js riverRoad)
export function takeExit(z, e) {
  if (e.locked && !G.hero.flags[e.locked]) {
    emit('toast', t('locked')); Audio.sfx('denied');
    // (the north road: only a hero at Act III's end is sent to Isarn about it)
    const why = { mandraRest: 'd.hollowShut', haldaOut: 'd.trackShut', kallistoRest: 'd.waterStairShut', aithonRest: 'd.vigilShut', kyraRest: 'd.gullyShut', masonRest: 'd.bridgeShut', bearRest: 'd.foldShut', weaver: 'd.weaver', stonewarden: 'd.gateShut', act1: 'd.mountainShut', act2: 'd.woodShut', hart: 'd.rootShut', fireTaken: G.hero.flags.act3 ? 'd.roadShut' : 'd.northShut', ivar: 'd.anvilShut', coal: 'd.coastShut', frozen: 'd.iceShut', coal6: 'd.ropeShut', ketosDown: 'd.wellShut', herFire: 'd.gateDark' }[e.locked];
    if (why) emit('say', why);
    return;
  }
  // (Act V begun and its coast not yet reached: the road out of Whitecliff to the Field asks where to, the Frozen Coast first
  // (ui/panels.js waypoints): it only ever led to the Field, where the Anvil's Neck was easy to miss)
  if (z.id === 'town' && e.to === 'ashfield' && G.hero.quest >= 25 && !G.hero.wps.includes('coast')) { emit('openPanel', 'waypoints'); return; }
  // (where she comes out: by the exit back to this zone, or the place the exit names, e.at: the Gate ring's 'staff')
  if (e.at === 'staff') emit('gateUp', z);
  emit('travel', e.to, { at: e.at || z.id });
}
on('propBroken', (a) => {
  const x = a.x, z = a.z;
  Audio.sfx('break', { x, z });
  puff(x, 0.5, z, 6, a.propType === 'urn' ? 0x6a4a34 : 0x5a4030, 0.7, 0.8, 0.8);
  for (let i = 0; i < 12; i++) P({ add: false, x, y: 0.5, z, vx: rand.range(-3, 3), vy: rand.range(2, 5), vz: rand.range(-3, 3), life: 0.9, size: 0.14, size1: 0.1, color: a.propType === 'urn' ? 0x8a5a3a : 0x6a4a2e, alpha: 1, grav: 16 });
  if (Math.random() < 0.4) dropGold(x, z, Math.round((2 + G.zone.level * 1.2) * rand.range(0.6, 1.4)));
  if (Math.random() < 0.05) dropItem(x, z, makeItem(Math.max(G.zone.level, G.hero.level), { mf: G.stats.mf }));
  if (Math.random() < 0.06) dropGlobe(x, z);
  if (a.mesh) R.scene.remove(a.mesh);
});

// ---------- the Great Gate of Deepstone: two slabs of rune-cut stone that swing inward once the Stonewarden falls ----------
const gateMat = { m: null };
function deepGateDoors(g, open) {
  gateMat.m ||= new THREE.MeshLambertMaterial({ color: 0x4a4844 });
  const grp = new THREE.Group();
  grp.position.set(g.x, 0, g.z + 1.2);
  const runeMat = new THREE.MeshBasicMaterial({ color: 0xffa040 });
  grp.userData.leaves = [];
  for (const sx of [-1, 1]) {
    const hinge = new THREE.Group(); hinge.position.set(sx * 2.8, 0, 0);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(2.8, 8.4, 0.7), gateMat.m); slab.position.set(-sx * 1.4, 4.2, 0); slab.castShadow = true;
    const rune = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.6, 0.05), runeMat); rune.position.set(-sx * 1.4, 4.4, 0.37);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.08, 6, 16), runeMat); ring.position.set(-sx * 1.4, 4.4, 0.38);
    hinge.add(slab, rune, ring); grp.add(hinge); grp.userData.leaves.push({ hinge, sx });
    if (open) hinge.rotation.y = sx * 1.45;
  }
  return grp;
}
export function openDeepGate(z) {
  const d = z?.gateDoors; if (!d) return;
  let t = 0;
  const step = () => { t = Math.min(1, t + 0.012); for (const l of d.userData.leaves) l.hinge.rotation.y = l.sx * 1.45 * (1 - (1 - t) ** 2); if (t < 1) later(0.016, step); };
  later(0.5, () => { Audio.sfx('door'); shakeGate(); step(); });
}
function shakeGate() { const g = G.zone.L.gate; puff(g.x, 1, g.z + 1.5, 14, 0x8a8a86, 2.5, 3, 2); }

// ---------- Act III: the Weeping Woods and the Heartwood ----------
// z.act3 keeps what the story moves: { npcs: { elati, linden }, gate, whiteTree, sapling, heart, thorns[], cocoons[] }
const put = (z, o, x, zz, ry = 0) => { o.position.set(x, 0, zz); o.rotation.y = ry; z.extra.push(o); return o; };
function act3Zone(z) {
  const L = z.L, F = G.hero.flags, aut = !!F.autumn, A = z.act3 = { npcs: {} };
  // the Amber Tears: memories you can touch. The three verses of the Long Sorrow (and the nursery's) stay spent once seen;
  // the small ones glow again on another day
  for (const sp of L.spots.tears || []) {
    const spent = !!((sp.story || sp.id === 'nursery') && F['tear_' + sp.id]);
    sp.dim = spent;
    const mesh = put(z, act3Prop('tear', sp), sp.x, sp.z, sp.r || 0);
    const it = { kind: 'tear', id: sp.id, story: !!sp.story, x: sp.x, z: sp.z, r: 2.3, prompt: sp.story ? 'tear.touchGreat' : 'tear.touch', mesh, spot: sp, used: spent };
    it.use = () => emit('tear', it, z);
    z.interact.push(it);
  }
  const npc = (k, s) => {
    const a = spawnNpc(k, s.x, s.z, s.r); a.home = s.r; z.actors.push(a);
    const it = { kind: 'npc', npc: k, actor: a, x: s.x, z: s.z, r: 2.4, prompt: 'talk', use: () => emit('talk', k, a) };
    z.interact.push(it);
    A.npcs[k] = { a, it };
  };
  // where the Lady speaks: each place once, nearer and more tender the deeper you go
  const voice = (list, pre) => list.slice(0, 4).map((c, i) => ({ x: c.x, z: c.z, r: (c.r || 6) + 2.5, key: pre + (i + 2) }));
  if (z.id === 'weep') {
    const d = L.spots.deer; if (d) put(z, act3Prop('deer', { r: d.r }), d.x, d.z);
    const g = L.spots.rootGate;
    if (g) { A.gate = put(z, act3Prop('rootGate'), g.x, g.z); A.gate.userData.setOpen(!!F.hart); if (F.hart) z.map.open(g.cells); }
    // Silverhorn guards the Glade of Stones; once it has fallen it is the white tree there, and the gate stays open
    if (F.hart) { const w = F.hartAt || { x: L.spots.glade.x, z: L.spots.glade.z + 1 }; A.whiteTree = put(z, act3Prop('whiteTree'), w.x, w.z); echoAt(z, 'silverhorn', w.x, w.z); }
    else z.bossSpot = { kind: 'silverhorn', x: L.boss.x, z: L.boss.z };
    // Elati and Old Linden in the Lanternglade; after the First Autumn Linden is a tree and the Lady's sapling grows at her feet
    npc('elati', L.spots.npcs.elati); npc('linden', L.spots.npcs.linden);
    const ln = L.spots.npcs.linden;
    A.sapling = act3Prop('sapling'); A.sapling.position.set(ln.x, 0, ln.z); A.sapling.rotation.y = ln.r || 0;
    const cl = (L.clearings || []).filter((c) => c.kind !== 'nook').sort((a, b) => b.z - a.z);
    z.voices = voice(cl, 'd.lady.w').concat([{ x: L.spots.glade.x, z: L.spots.glade.z, r: L.spots.glade.r + 7, key: 'd.lady.w6' }]);
  } else {
    A.heart = z.heartProp = put(z, act3Prop('heart', { beat: aut ? 0 : 1 }), L.spots.heart.x, L.spots.heart.z);
    // three thorn walls seal the rootway, each fed by a Heartroot in a chamber before it
    A.thorns = (L.thorns || []).map((t, i) => {
      if (aut || F['thorn' + i]) { z.map.open(t.cells); return null; }
      const m = act3Prop('thorns', t); z.extra.push(m);
      const n = spawnMonster('heartroot', t.node.x, t.node.z, { level: monsterLevel(z.level) });
      n.wall = i; n.guards = ['hollowed']; z.actors.push(n);
      return m;
    });
    const H = L.spots.heart;
    if (!aut) {
      // sleepers in amber in the four alcoves, for the Lady to wake (pushed back against the wall, clear of the Heartroots)
      A.cocoons = (L.spots.alcoves || []).map((s) => { const a = Math.atan2(s.x - H.x, s.z - H.z); return put(z, act3Prop('cocoon'), s.x + Math.sin(a) * 1.3, s.z + Math.cos(a) * 1.3, a + Math.PI); });
      // fallen but the Autumn not yet seen (the game closed during her last words): story.js replays them on entry
      if (!F.ladyDown) z.bossSpot = { kind: 'amaranthe', x: L.boss.x, z: L.boss.z };
    } else { A.sapling = put(z, act3Prop('sapling'), L.boss.x, L.boss.z); echoAt(z, 'amaranthe', L.boss.x, L.boss.z); }
    npc('elati', L.spots.npcs.elati);
    const ch = (L.chambers || []).slice().sort((a, b) => b.z - a.z);
    z.voices = voice(ch, 'd.lady.h').concat([{ x: H.x, z: H.z, r: 26, key: 'd.lady.h6' }]);
  }
}
// a fallen boss's tree keeps the memory of the fight: touched, it lets an amber echo of the boss rise to be fought again
// (story.js 'echo'); like the small Tears, once a day
const ECHO_PROMPT = { arkouda: 'echo.arkouda', cheimonas: 'echo.cheimonas', mastoras: 'echo.mastoras', stoicheio: 'echo.stoicheio', kyra: 'echo.kyra', drakos: 'echo.drakos', aithon: 'echo.aithon', ragna: 'echo.ragna', kallisto: 'echo.kallisto', kelados: 'echo.kelados', silverhorn: 'echo.hart', amaranthe: 'echo.lady', ivar: 'echo.ivar', karthax: 'echo.karthax', tower: 'echo.tower', skotos: 'echo.skotos', ketos: 'echo.ketos', shade1: 'echo.shade', mandra: 'echo.mandra', chief: 'echo.chief' };
export function echoAt(z, boss, x, zz) {
  const it = { kind: 'echo', boss, x, z: zz, r: 2.8, prompt: ECHO_PROMPT[boss] };
  it.use = () => emit('echo', it, z);
  z.interact.push(it);
}
// who is where depends on the story so far; zones are kept between visits, so this runs on every entry (and at the
// First Autumn). In the wood Elati is at the Lanternglade until she goes down to the Heartwood, and back after the Autumn.
export function act3Presence(z) {
  const A = z?.act3; if (!A) return;
  const F = G.hero.flags, aut = !!F.autumn, here = G.zone === z;
  const want = z.id === 'weep' ? { elati: G.hero.quest < 14 || aut, linden: !aut } : { elati: !aut };
  for (const k in A.npcs) {
    const n = A.npcs[k], on = !!want[k], inZ = z.actors.includes(n.a);
    if (on && !inZ) { z.actors.push(n.a); z.interact.push(n.it); if (here) R.scene.add(n.a.avatar.group); }
    if (!on && inZ) { z.actors.splice(z.actors.indexOf(n.a), 1); z.interact.splice(z.interact.indexOf(n.it), 1); R.scene.remove(n.a.avatar.group); }
  }
  if (z.id === 'weep' && A.sapling) showExtra(z, A.sapling, aut);
  if (z.id === 'weep') people5(z);
}
function showExtra(z, o, on) {
  const i = z.extra.indexOf(o);
  if (on && i < 0) { z.extra.push(o); if (G.zone === z) R.scene.add(o); }
  if (!on && i >= 0) { z.extra.splice(i, 1); R.scene.remove(o); }
}
// something that grows where it stands (the white tree, the Lady's sapling)
export function growProp(z, o, x, zz, dur = 2.5, ry = 0) {
  put(z, o, x, zz, ry); if (G.zone === z) R.scene.add(o);
  const s1 = o.scale.x; let t = 0;
  o.scale.setScalar(0.01);
  const step = () => { t = Math.min(1, t + 0.016 / dur); o.scale.setScalar(s1 * Math.max(0.01, 1 - (1 - t) ** 3)); if (t < 1) later(0.016, step); };
  step();
  return o;
}
// the Root Gate: Silverhorn has fallen, and the roots draw back into the jambs
export function openRootGate(z) {
  const g = z?.act3?.gate, s = z?.L.spots.rootGate; if (!g || !s) return;
  z.map.open(s.cells); emit('mapChanged');
  later(0.4, () => {
    Audio.sfx('thornWither', { x: s.x, z: s.z }); Audio.sfx('door', { vol: 0.6 }); shake(0.35);
    puff(s.x, 1.5, s.z + 0.5, 16, 0x5a4630, 2.5, 3, 2); sapBurst(s.x, s.z + 1.2, 1.4);
    const step = () => { if (G.zone !== z) { g.userData.setOpen(true); return; } if (!g.userData.open(0.016)) later(0.016, step); };
    step();
  });
}
// a Heartroot is dead: its thorn wall withers and the rootway beyond opens
export function witherWall(z, i) {
  const t = z?.L.thorns?.[i]; if (!t) return;
  z.map.open(t.cells); emit('mapChanged');
  z.act3?.thorns?.[i]?.userData.wither();
  Audio.sfx('thornWither', { x: t.x, z: t.z }); shake(0.2);
  puff(t.x, 1, t.z, 14, 0x4a2a1a, 2, 2.5, 1.6); sapBurst(t.x, t.z, 1);
}
// The First Autumn, live (the Lady has fallen): the wind comes back, the heartbeat stops, the dry leaves spread, the
// lanterns go out. Later visits read the flag (enterZone).
export function firstAutumn(z, dur = 6) {
  const A0 = ATMOS[z.id], A1 = ATMOS[z.id + 'Autumn'];
  stopDrips();
  Audio.mood({ autumn: true }); Audio.sfx('windGust');
  let t = 0, amb = false;
  const step = () => {
    if (G.zone !== z) return;
    t = Math.min(1, t + 0.016 / dur);
    const k = t * t * (3 - 2 * t);
    setAutumn(k); WIND.uWind.value = k; FX.beat = 1 - k; z.heartProp?.userData.setBeat(1 - k);
    if (A0 && A1) setAtmosphere(mixAtmos(A0, A1, k));
    if (t >= 0.35 && !amb) { amb = true; setAmbient(ZONES[z.id].ambient + 'Autumn'); }
    if (t < 1) later(0.016, step); else act3Presence(z);
  };
  step();
}
// the Lady calls the Mourners out of the alcoves: the amber sleepers there crack open
on('cocoonBurst', (s) => {
  const list = G.zone?.act3?.cocoons; if (!list || !s) return;
  let best = null, bd = 1e9;
  for (const c of list) { const d = Math.hypot(c.position.x - s.x, c.position.z - s.z); if (d < bd && c.visible) { bd = d; best = c; } }
  best?.userData.burst?.();
});

// ---------- Act IV: the Field of Ash and the Ashen Forge ----------
// z.act4 keeps what the story moves: { lamps[], altars[], braziers[], bellows[], npcs{}, gate, lastLamp, hook, plug, anvil, mouth }
const LAMP_C = 0xffb060, GOLD = 0xffd080;
// what the Field shows: ash falling until the Unmaking, then the stars, and dawn once the new fire burns at Whitecliff
export const nightMode = () => { const F = G.hero.flags; return F.newFire ? 'dawn' : F.crownUnmade ? 'stars' : 'ash'; };
// the Forge's heat: 0 banked, one stage for each Great Bellows that has breathed, -1 cold after the Unmaking
export const forgeHeat = () => (G.hero.flags.crownUnmade ? -1 : G.hero.flags.heat || 0);
export const bellowsDone = () => [0, 1, 2].filter((i) => G.hero.flags['bellows' + i]).length;
// a point on a placed prop, in the world (a lamp's flame)
const _w = new THREE.Vector3();
function worldAt(o, p) { o.updateMatrixWorld(true); return o.localToWorld(_w.set(p.x || 0, p.y || 0, p.z || 0)); }
// the extra fires a zone shows: the level's, the shrines' and waypoints', and Act IV's lit braziers, fire-pits and far fires
export const zoneEmitters = (z) => z.lvl.emitters.concat(z.emit || [], z.emit4 || []);
function setEmit(z, key, e, quiet) {
  z.emit4 = (z.emit4 || []).filter((x) => x.key !== key);
  if (e) z.emit4.push(Object.assign(e, { key }));
  if (!quiet) refreshEmit(z);
}
function refreshEmit(z) { if (G.zone === z) setEmitters(zoneEmitters(z)); }
// an NPC of the act: talks (story.js 'talk'), may walk (walkTo), comes and goes with the story (act4Presence)
function npc4(z, key, kind, s, o = {}) {
  const a = spawnNpc(kind, s.x, s.z, s.r ?? 0); a.home = s.r ?? 0; z.actors.push(a);
  const it = { kind: 'npc', npc: kind, actor: a, x: s.x, z: s.z, r: 2.4, prompt: 'talk', use: () => emit('talk', kind, a) };
  a.it = it; a.key = key;
  z.interact.push(it);
  if (o.kneel) { a.still = true; a.avatar?.play('kneel', 1); }
  return (z.act4.npcs[key] = { a, it, spot: { x: s.x, z: s.z, r: s.r ?? 0 }, kneel: !!o.kneel });
}
// Isarn's lantern: gold while the brow-stone is in it, white (Arna's own fire) once it has torn out, dark when it sleeps
export function isarnLantern(a, k) {
  if (!a?.avatar || a.lantern === k) return;
  a.lantern = k;
  a.avatar.hold('R', 'lanternStaff', k === 'white' ? { lamp: 0xfff4e0, glow: 2.8 } : k === 'dark' ? { lamp: 0x24201c, glow: 0.05 } : {});
}

function act4Zone(z) {
  const L = z.L, S = L.spots, F = G.hero.flags, A = z.act4 = { lamps: [], altars: [], braziers: [], bellows: [], npcs: {} };
  if (z.id === 'ashfield') {
    // the waylamps: five that remember (Arna, then Ivar and the boy) and the odd one that only gives light
    for (const sp of [...(S.lamps || []), ...(S.waylamps || [])]) {
      const mesh = put(z, act4Prop('waylamp'), sp.x, sp.z, sp.r - Math.PI / 2);
      const it = { kind: 'waylamp', id: sp.id, memory: !!sp.memory, x: sp.x, z: sp.z, r: 2.4, lightR: sp.lightR || 8, mesh, spot: sp, lit: false, prompt: 'lamp.light' };
      it.use = () => lampUse(z, it);
      it.snuff = () => setLamp(z, it, false);
      it.relight = () => setLamp(z, it, true);
      z.interact.push(it); A.lamps.push(it);
    }
    // the Altars of the Wish in their hollows (story.js 'altar': a keeper's voice, then the offer)
    for (const sp of S.altars || []) {
      const r = sp.r || 0, mesh = put(z, act4Prop('altar'), sp.x, sp.z, r);
      const it = { kind: 'altar', id: sp.id, x: sp.x + Math.sin(r) * 1.7, z: sp.z + Math.cos(r) * 1.7, r: 2.4, prompt: 'altar.touch', mesh };
      it.use = () => emit('altar', it, z);
      z.interact.push(it); A.altars.push(it);
    }
    // Ivar's three braziers on the rim of the Anvil Gate plaza: put out in his dark, lit again by a 0.7 s touch
    A.braziers = (S.braziers || []).map((b, i) => {
      const mesh = put(z, act4Prop('brazier'), b.x, b.z);
      const it = { kind: 'brazier', i, x: b.x, z: b.z, r: 2.3, lightR: 6, mesh, lit: false, prompt: 'brazier.light' };
      it.snuff = () => setBrazier(z, it, false);
      it.relight = () => setBrazier(z, it, true);
      it.use = () => { if (!it.lit) touch(0.7, it, mesh.userData.fireY || 1.2, () => { setBrazier(z, it, true); Audio.sfx('lampLight', { x: it.x, z: it.z }); }); };
      z.interact.push(it); return it;
    });
    // the Last Lamp in the middle of the plaza: Ivar's lantern hangs there once he is at rest (a light, not a lamp to eat)
    const ll = S.lastLamp;
    if (ll) { A.lastLamp = put(z, act4Prop('lastLamp'), ll.x, ll.z, Math.PI / 2); A.lastLampIt = { kind: 'lastLamp', x: ll.x, z: ll.z, r: 0, lightR: 7, lit: false, used: true }; z.interact.push(A.lastLampIt); }
    if (L.gate) { A.gate = put(z, act4Prop('anvilGate'), L.gate.x, L.gate.z); A.gate.userData.setOpen(!!F.ivar); if (F.ivar) z.map.open(L.gate.cells); }
    // Act V: the Anvil's Neck, its mouth plugged with rubble until the new fire burns (act4Enter clears it on any entry)
    if (L.neck) { A.rubble = put(z, act5Prop('rubble', L.neck), L.neck.x, L.neck.z, L.neck.r || 0); openNeck(z); }
    if (S.hook) A.hook = put(z, act4Prop('hook'), S.hook.x, S.hook.z, S.hook.r || 0);
    // the second waypoint, at Elati's camp at the mouth of the Graves
    if (S.camp2) {
      const w = S.camp2, m = propMesh('waypoint'); m.position.set(w.x, 0, w.z);
      const disc = runeDisc(1.3); disc.position.set(w.x, 0.17, w.z);
      z.extra.push(m, disc); z.wpDisc2 = disc;
      z.interact.push({ kind: 'waypoint', x: w.x, z: w.z, r: 2.2, prompt: 'wp.title', use: () => { discoverWp2(); emit('openPanel', 'waypoints'); } });
      z.emit = (z.emit || []).concat([{ x: w.x, y: 0.4, z: w.z, type: 'bluefire', s: 0.5 }]);
    }
    // who waits where: Isarn and Brokka at the Dark Beacon's camp, Elati at the Graves, and later Isarn at the empty hook
    const N = S.npcs;
    npc4(z, 'isarn', 'wayfarer', N.wayfarer);
    npc4(z, 'brokka', 'brokka', N.brokka);
    npc4(z, 'elati', 'elati', N.elati);
    if (S.hook) { const r = S.hook.r || 0, f = z.map.nearestFloor(S.hook.x + Math.sin(r) * 1.4, S.hook.z + Math.cos(r) * 1.4, 2); npc4(z, 'isarnHook', 'wayfarer', { x: f.x, z: f.z, r: r + Math.PI }); }
    // the Voice in the Cradle, once between one lamp and the next (only after the first of them burns)
    const lamps = S.lamps || [];
    z.voices = lamps.slice(0, -1).map((l, i) => { const n = lamps[i + 1]; return { x: (l.x + n.x) / 2, z: (l.z + n.z) / 2, r: 7, key: 'd.voice.' + Math.min(i + 1, 4), need: 'lamp_' + l.id }; });
    // (Ivar fallen but his lantern never hung: the replayed Last Lamp brings his echo, story.js lastLamp)
    if (!F.ivar && !F.ivarDown) z.bossSpot = { kind: 'ivar', ...z.map.nearestFloor(L.boss.x, L.boss.z - 6, 4) };
    else if (F.ivar && ll) echoAt(z, 'ivar', ll.x, ll.z + 1.4);
  } else {
    // the three Great Bellows; the interactable is the fire-pit before each (to a Smoke-eater, a lamp)
    A.bellows = (S.bellows || []).map((b) => {
      const r = b.prop.r || 0, mesh = put(z, act4Prop('bellows'), b.prop.x, b.prop.z, r);
      const it = { kind: 'bellows', id: b.id, b, x: b.prop.x + Math.sin(r) * 3, z: b.prop.z + Math.cos(r) * 3, r: 2.6, lightR: 5, mesh, lit: false, prompt: 'bellows.use' };
      it.snuff = () => setPit(z, it, false);
      it.relight = () => setPit(z, it, true);
      it.use = () => bellowsUse(z, it);
      z.interact.push(it); return it;
    });
    if (L.plug) { if (F.plug) z.map.open(L.plug.cells); else { A.plug = act4Prop('slagPlug', L.plug); z.extra.push(A.plug); } }
    if (S.anvil) A.anvil = put(z, act4Prop('anvil'), S.anvil.x, S.anvil.z);
    for (const c of S.cages || []) put(z, act4Prop('shardAnvil'), c.x, c.z, Math.atan2(S.anvil.x - c.x, S.anvil.z - c.z));
    if (S.mouth) A.mouth = put(z, act4Prop('forgeMouth', S.mouth), S.mouth.x, S.mouth.z);
    const N = S.npcs;
    npc4(z, 'brokka', 'brokka', N.brokka);
    npc4(z, 'elati', 'elati', N.elati);
    // Isarn, dragged ahead by the lantern, kneels at the Anvil
    if (S.isarn) npc4(z, 'isarn', 'wayfarer', { x: S.isarn.x, z: S.isarn.z, r: Math.PI }, { kneel: true });
    if (F.plug && !F.karthax) karthaxWaits(z);
    else if (F.crownUnmade && S.anvil) echoAt(z, 'karthax', S.anvil.x, S.anvil.z + 2.4);
  }
}
// on every entry: the night or the heat, the lamps and their light (snuffed lamps burn again; pools are the zone's own),
// the flues, who is where
function act4Enter(z) {
  const F = G.hero.flags, A = z.act4, L = z.L;
  if (z.id === 'ashfield') {
    const mode = nightMode();
    setAtmosphere(ATMOS[{ ash: 'ashfield', stars: 'ashfieldStars', dawn: 'ashfieldDawn' }[mode]] || ATMOS.ashfield);
    setNight(mode);
    Audio.mood({ night: mode === 'ash' ? 0 : mode === 'stars' ? 1 : 2, heat: 0 });
    for (const it of A.lamps) setLamp(z, it, mode === 'dawn' || (mode === 'ash' && !!F['lamp_' + it.id]));
    // (in Ivar's dark the braziers stay as they were: a death and a respawn here do not relight them for nothing)
    const dark = z.boss && !z.boss.dead && z.boss.dark;
    for (const it of A.braziers) setBrazier(z, it, dark ? it.lit : mode !== 'stars', true);
    for (const it of A.altars) { const st = F.gifts?.[it.id]; it.mesh.userData.setState(st || 'idle'); it.used = !!st || !!F.giftsTaken || !!F.crownUnmade; }
    setLastLamp(z, !!F.ivar);
    // the place to wake: the last waylamp she lit or touched, if it burns (kept in the save; the zone is rebuilt on a Continue)
    const ll = F.lastLamp && A.lamps.find((l) => l.id === F.lastLamp); if (ll?.lit) lampCheckpoint(z, ll);
    // the Lampless are released after the Unmaking: none walk the Graves any more
    if (F.crownUnmade) { z.packs = z.packs.filter((p) => p.tag !== 'lamplessPatrol'); for (const a of z.actors.slice()) if (a.kind === 'lampless' && !a.dead) release(z, a, false); }
    openNeck(z);
  } else {
    const k = forgeHeat();
    z.heatK = k; z.heatTo = null; setHeat(k);
    setAmbient(k < 0 ? 'forgeCold' : 'forge');
    Audio.mood({ heat: k, night: 0 });
    for (const it of A.bellows) setPit(z, it, k >= 0, true);
    if (A.mouth) { A.mouth.userData.setWhite(0); mouthHalo(A.mouth, k >= 0); }
    if (k >= 0) { startFlues(L.flues); setFlueHeat(k); } else stopFlues();
    // once she has come up to the Anvil, she wakes on the Great Stair (until the crown is unmade)
    if (F.anvilWake && !F.crownUnmade) forgeCheckpoint(z);
    // Isarn's lantern in Karthax's last fire walks on after a death and a respawn here (pools are cleared on leaving)
    const W = z.isarnWalk;
    if (W?.a && !W.a.removed && z.boss && !z.boss.dead) W.pool = addLightPool(W.a.x, W.a.z, 6, Infinity, 'isarn', { color: 0xfff0c8, intensity: 26 });
  }
  act4Presence(z);
  refreshEmit(z);
}
// the Anvil's Neck opens with the new fire: its four cells of rubble cleared (a Field cached before the new fire too)
function openNeck(z) {
  const N0 = z.L.neck; if (!N0 || z.neckOpen || !G.hero.flags.newFire) return;
  z.neckOpen = true;
  if (z.map.open(N0.plug)) emit('mapChanged');
  z.act4?.rubble?.userData.clear?.();
}
// the Forge Mouth's red halo goes out with the forge
function mouthHalo(m, on) { m.traverse((o) => { if (o.isSprite) o.visible = on; }); }
// who is where, by the story so far (zones are kept between visits, so this runs on every entry and as the story moves)
export function act4Presence(z) {
  const A = z?.act4; if (!A) return;
  const F = G.hero.flags, here = G.zone === z, gone = !!F.crownUnmade;
  const want = z.id === 'ashfield'
    ? { isarn: !F.mem_l5 && !F.ivar && !gone, isarnHook: !!F.mem_l5 && !F.ivar && !gone, brokka: !F.ivar && !gone, elati: !F.plug && !gone }
    : { brokka: !gone, elati: !!F.plug && !gone, isarn: !gone };
  for (const k in A.npcs) {
    const n = A.npcs[k]; if (n.a.removed) continue;
    const on = !!want[k] && !n.gone, talk = on && !n.busy, inA = z.actors.includes(n.a), inI = z.interact.includes(n.it);
    if (on && !inA) { z.actors.push(n.a); if (here && n.a.avatar) R.scene.add(n.a.avatar.group); }
    if (!on && inA) { z.actors.splice(z.actors.indexOf(n.a), 1); if (n.a.avatar) R.scene.remove(n.a.avatar.group); }
    if (talk && !inI) z.interact.push(n.it);
    if (!talk && inI) z.interact.splice(z.interact.indexOf(n.it), 1);
  }
  // the lantern is gold until the brow-stone tears out of it at the Anvil
  for (const k of ['isarn', 'isarnHook']) if (A.npcs[k]) isarnLantern(A.npcs[k].a, F.browstone ? 'white' : 'gold');
  // Act V: Alkyone by the Last Lamp, from the coal until the coast is seen
  if (z.id === 'ashfield') people5(z);
}
// a waylamp: lit from the Cradle (a short touch), a permanent pool of light, a place to wake, and five of them remember
function setLamp(z, it, on) {
  const F = G.hero.flags, ash = nightMode() === 'ash';
  it.lit = on; it.mesh.userData.setLit(on);
  const tag = 'lamp:' + it.id;
  removeLightPool(tag);
  if (on && G.zone === z) addLightPool(it.x, it.z, it.lightR, Infinity, tag, { color: LAMP_C, intensity: 24 });
  // dark: light it (again); lit with its memory unseen: remember; lit: wake here. Nothing to do once the Night Without Fires
  // has come
  it.used = !ash;
  it.prompt = on ? (it.memory && !F['mem_' + it.id] ? 'lamp.remember' : 'lamp.wake') : F['lamp_' + it.id] ? 'lamp.relight' : 'lamp.light';
}
// the place to wake if she falls: by the last lamp she lit or touched (G.hero.flags.lastLamp)
function lampCheckpoint(z, it) { const r = it.spot.r || 0; z.checkpoint = z.map.nearestFloor(it.x + Math.sin(r) * 1.6, it.z + Math.cos(r) * 1.6, 3); G.hero.flags.lastLamp = it.id; }
function lampUse(z, it) {
  const F = G.hero.flags;
  if (it.lit) {
    lampCheckpoint(z, it); ring(it.x, it.z, 1.6, LAMP_C, 0.5);
    if (it.memory && !F['mem_' + it.id]) emit('lamp', it, z); else emit('toast', t('lamp.lit'), 'quest');
    return;
  }
  const f = worldAt(it.mesh, it.mesh.userData.flameAt || { y: 2 });
  touch(F['lamp_' + it.id] ? 1 : 0.8, it, f.y, () => {
    const first = !F['lamp_' + it.id];
    F['lamp_' + it.id] = true;
    setLamp(z, it, true);
    lampCheckpoint(z, it);
    glowBurst(f.x, f.y, f.z, 0xffd080, 26, 2.5, 0.3, 0.8); ring(it.x, it.z, it.lightR, LAMP_C, 0.9);
    Audio.sfx('lampLight', { x: it.x, z: it.z }); Audio.sting('lantern');
    emit('lampLit', it, first, z);
  });
}
// Ivar's braziers
function setBrazier(z, it, on, quiet) {
  it.lit = on; it.mesh.userData.setLit(on); it.used = on;
  const tag = 'brazier:' + it.i;
  removeLightPool(tag);
  if (on && G.zone === z) addLightPool(it.x, it.z, it.lightR, Infinity, tag, { color: 0xff9a40, intensity: 22 });
  setEmit(z, tag, on ? { x: it.x, y: it.mesh.userData.fireY || 1.2, z: it.z, type: 'fire', s: 0.7 } : null, quiet);
}
export function setLastLamp(z, on) {
  const A = z?.act4; if (!A?.lastLamp) return;
  A.lastLamp.userData.setLit(on); A.lastLampIt.lit = on;
  removeLightPool('lastLamp');
  if (on && G.zone === z) addLightPool(A.lastLampIt.x, A.lastLampIt.z, A.lastLampIt.lightR, Infinity, 'lastLamp', { color: GOLD, intensity: 30 });
}
// a Great Bellows' fire-pit: a light, a lamp to the Smoke-eaters, and the bellows' handle (wake it; relight it)
function setPit(z, it, on, quiet) {
  const F = G.hero.flags, p = it.b.pit || it, tag = 'pit:' + it.id;
  it.lit = on;
  removeLightPool(tag);
  if (on && G.zone === z) addLightPool(p.x, p.z, it.lightR, Infinity, tag, { color: 0xff7a30, intensity: 20 });
  it.used = !!F.crownUnmade || (on && (!!F['bellows' + it.id] || z.run?.it === it));
  it.prompt = on ? 'bellows.use' : 'bellows.relight';
  setEmit(z, tag, on ? { x: p.x, y: 0.4, z: p.z, type: 'fire', s: 1 } : null, quiet);
}
// a touch that takes a moment (a waylamp, a brazier, a fire-pit): the Cradle's fire streams across; a blow breaks it. It
// takes the place of a basic attack held down, not of a skill
// (o.at: the point the fire streams to, if not over it; o.take: the fire streams the other way, into the Cradle; o.tough:
// Act V's channels, broken only by blows worth a tenth of her life between them, as the Tower's light: ai.js lightChannel)
const TOUCH = { hurt: 0 };
on('hurt', (f) => { TOUCH.hurt += f; });
export function touch(dur, it, y, done, o = {}) {
  const pl = G.player; if (!pl || pl.dead || (pl.act && pl.act.name !== 'basic')) return;
  pl.rot = angleTo(pl.x, pl.z, it.x, it.z);
  const c = new THREE.Vector3(), to = o.at || { x: it.x, y, z: it.z };
  pl.act = { name: 'touch', t: 0, dur, ev: [], clip: dur, move: 0, blows: pl.blows || 0, hurt: TOUCH.hurt, st: 0,
    update(dt, a) {
      // a blow that reaches her life breaks it (combat.js hurtHero counts them); a burn or a poison tick does not
      if (o.tough ? TOUCH.hurt - a.hurt >= 0.1 : (pl.blows || 0) !== a.blows) { a.dur = Infinity; pl.act = null; pl.avatar.anim.stop?.(0.15); return; }
      // (o.tick: the thing's own clock while she channels at it, a black lamp's Black Flares)
      o.tick?.(dt, a);
      if ((a.st -= dt) <= 0) { a.st = 0.08; cradlePoint(c); const C = { x: c.x, y: c.y, z: c.z }; if (o.take) fireStream(to, C, 3); else fireStream(C, to, 3); }
    },
    end() { if (!NET.h.useOp?.(it)) done(); } };
  pl.avatar.play('interact', 1);
  Audio.sfx('lanternDrink', { x: it.x, z: it.z, vol: 0.5 });
}
// the Graves' waypoint: found by walking past it
export function discoverWp2() {
  const w = G.hero.wps;
  if (!w.includes('ashfield@2')) { w.push('ashfield@2'); emit('toast', t('hud.discovered')); }
}

// ---------- the Great Bellows: Brokka works one while the hero holds the chamber for 20 s ----------
function bellowsUse(z, it) {
  const F = G.hero.flags;
  if (!it.lit) { touch(1, it, 0.6, () => { setPit(z, it, true); Audio.sfx('lampLight', { x: it.x, z: it.z }); }); return; }
  if (F['bellows' + it.id] || z.run || F.crownUnmade) return;
  startBellows(z, it);
}
function startBellows(z, it) {
  const b = it.b, br = z.act4.npcs.brokka, f = (z.L.flues || []).find((x) => x.gallery === b.id);
  const R0 = z.run = { it, b, t: 0, dur: 20, waves: [0.6, 9], wi: 0, eaters: [], ready: false, k: 0, paused: true };
  setPit(z, it, it.lit);
  // Brokka comes down the gallery behind the hero and takes the pump; the 20 s start when she does
  if (br && !br.a.removed) {
    br.busy = true; act4Presence(z);
    if (!z.actors.includes(br.a)) { z.actors.push(br.a); R.scene.add(br.a.avatar.group); }
    const from = f ? z.map.nearestFloor(f.x + Math.sin(f.dir) * 3, f.z + Math.cos(f.dir) * 3, 3) : z.map.nearestFloor(b.x, b.z + (b.r || 9) - 1, 3);
    br.a.x = from.x; br.a.z = from.z; br.it.x = from.x; br.it.z = from.z;
    R0.from = from;
    walkTo(br.a, b.pump.x, b.pump.z, 4.2, () => { R0.ready = true; br.a.home = angleTo(b.pump.x, b.pump.z, b.prop.x, b.prop.z); br.a.rot = br.a.home; br.a.avatar?.play('hammer', 1.2); });
  } else R0.ready = true;
  emit('bellowsStart', b.id, z);
}
function updateRun(z, dt) {
  const R0 = z.run, pl = G.player, b = R0.b;
  if (pl.dead) { endBellows(z, false); return; }
  R0.out = !R0.it.lit;
  R0.away = Math.hypot(pl.x - b.x, pl.z - b.z) > (b.r || 9) + 4;
  R0.paused = !R0.ready || R0.out || R0.away;
  if (!R0.paused) R0.t += dt;
  // two waves through the chamber's doors; Smoke-eaters go for the fire-pit
  if (R0.ready && R0.wi < R0.waves.length && R0.t >= R0.waves[R0.wi]) { R0.wi++; bellowsWave(z, R0); }
  R0.k = clamp(R0.t / R0.dur, 0, 1);
  R0.it.mesh.userData.breathe?.(R0.paused ? 0.1 : 0.5 + 0.5 * Math.sin(R0.t * 2.6));
  if (R0.t >= R0.dur) bellowsBreathe(z, R0);
}
function bellowsWave(z, R0) {
  const D = DIFFS[G.hero.diff], n = Math.max(2, Math.round(3 * (0.85 + D.elite * 0.15))), doors = R0.b.doors || [];
  for (const d of doors) for (let i = 0; i < n; i++) {
    const s = z.map.nearestFloor(d.x + rand.range(-1.2, 1.2), d.z + rand.range(-1.2, 1.2), 3), m = spawnMonster(rand.weighted(PACKS.bellowsWave), s.x, s.z);
    m.aggro = true; m.alarmed = true; z.actors.push(m);
    puff(s.x, 0.8, s.z, 6, 0x3a3028, 1, 0.8, 1);
  }
  R0.eaters = R0.eaters.filter((a) => !a.dead);
  if (R0.eaters.length < 2 && doors.length) {
    const d = doors[R0.wi % doors.length], s = z.map.nearestFloor(d.x, d.z, 3), m = spawnMonster('smokeEater', s.x, s.z);
    z.actors.push(m); R0.eaters.push(m);
  }
  Audio.sfx('hornCall', { vol: 0.5 });
}
// the bellows breathes: the Forge's heat rises a stage (story.js 'bellowsDone': the lines, the quest, the plug)
function bellowsBreathe(z, R0) {
  const F = G.hero.flags, b = R0.b, p = b.pit || R0.it;
  F['bellows' + b.id] = true; F.heat = bellowsDone();
  endBellows(z, true);
  shake(0.7); Audio.sfx('bellowsRoar', { vol: 1 }); Audio.sfx('anvil', { x: p.x, z: p.z });
  explosion(p.x, p.z, 3, 0xff8a30, { smoke: 0x2a1a10, shake: 0.4 }); glowBurst(p.x, 1.5, p.z, 0xffb050, 50, 6, 0.4, 1);
  heatTo(z, F.heat);
  emit('bellowsDone', b.id, F.heat, z);
}
function endBellows(z, done) {
  const R0 = z.run; if (!R0) return;
  z.run = null;
  R0.it.mesh.userData.breathe?.(0);
  setPit(z, R0.it, R0.it.lit);
  // Brokka goes back up the gallery to her camp
  const br = z.act4?.npcs.brokka; if (!br) return;
  const home = () => { stopWalk(br.a); br.a.avatar?.anim.stop?.(0.3); br.a.x = br.spot.x; br.a.z = br.spot.z; br.a.home = br.spot.r; br.a.rot = br.spot.r; br.it.x = br.spot.x; br.it.z = br.spot.z; br.busy = false; act4Presence(z); };
  if (!done || G.zone !== z || !R0.from) { home(); return; }
  later(3.5, () => walkTo(br.a, R0.from.x, R0.from.z, 3.4, home));
}
// the heat eases from one stage to the next (lava, grates, the light, the fog)
export function heatTo(z, k) {
  if (!z) return;
  z.heatTo = k; if (z.heatK == null) z.heatK = forgeHeat();
  if (k >= 0) setFlueHeat(k);
  Audio.mood({ heat: k });
}
// Karthax under the slag at the Anvil (he rises when the hero comes up the stair: updatePacks, then story.js)
function karthaxWaits(z) { const b = z.L.boss; z.bossSpot = { kind: 'karthax', ...z.map.nearestFloor(b.x, b.z - 4.6, 4) }; }
// the third breath: the slag on the Great Stair runs down and the way up to the Anvil opens
export function meltPlug(z) {
  const P0 = z?.L.plug; if (!P0) return;
  z.map.open(P0.cells); emit('mapChanged');
  if (!G.hero.flags.karthax && !z.bossSpot) karthaxWaits(z);
  const m = z.act4?.plug;
  later(0.4, () => {
    m?.userData.melt?.();
    if (G.zone !== z) return;
    Audio.sfx('lavaBurst', { x: P0.x, z: P0.z, vol: 1 }); shake(0.5);
    explosion(P0.x, P0.z, 3, 0xff7a20, { smoke: 0x2a1a10, shake: 0.3 }); puff(P0.x, 1.5, P0.z, 18, 0x3a2a20, 2, 2.5, 2);
  });
}
// the Unmaking is done: the Forge goes cold (the lava crusts over, the flues and bellows fall silent)
export function forgeCold(z) {
  if (!z?.act4) return;
  stopFlues(); heatTo(z, -1);
  for (const it of z.act4.bellows) setPit(z, it, false);
  if (z.act4.mouth) mouthHalo(z.act4.mouth, false);
  setAmbient('forgeCold');
}
// the Anvil Gate: Ivar has hung up his lantern, and the leaves swing in
export function openAnvilGate(z) {
  const g = z?.act4?.gate, G0 = z?.L.gate; if (!g || !G0) return;
  z.map.open(G0.cells); emit('mapChanged');
  later(0.3, () => {
    Audio.sfx('door', { vol: 1 }); shake(0.4); puff(G0.x, 2, G0.z + 1, 18, 0x3a3634, 2.5, 3, 2);
    const step = () => { if (G.zone !== z) { g.userData.setOpen(true); return; } if (!g.userData.open(0.016)) later(0.016, step); };
    step();
  });
}
// the dead let go: a Lampless (kneeling first) no longer fights, and fades into the dark
export function release(z, a, kneel = true) {
  const i = z.actors.indexOf(a); if (i >= 0) z.actors.splice(i, 1);
  if (a.cone) a.cone.visible = false;
  if (a.mesh) { a.mesh.parent?.remove(a.mesh); a.mesh = null; }
  a.aggro = false; a.loose = true;
  if (kneel) a.avatar?.play('kneel', 1);
  vanish(z, a, kneel ? 3.5 : 0.1);
}

// ---------- Act V: the Frozen Coast and the Farthest Light ----------
// z.act5 keeps what the story lights and moves: { lights[] (sea-lights, each with its ice window it.win), hearth, bell,
// stones[], boats[], island, lamps[] (hole lamps), markers[], cairns[], farLight, farIt, doorStone, doorIt, figs{} }; z.p5
// the act's people (people5) and z.seal the seal run at a Breathing-hole. What the world is: coastMode() (the coast's
// reading, built again when it changes) and skyMode() (the Farthest Light's sky, likewise)
export const coastMode = () => (G.hero.flags.frozen ? 'frozen' : 'tide');
export const skyMode = () => { const F = G.hero.flags; return F.seaLit ? 'true' : F.frozen ? 'black' : 'green'; };
// before the build: the leads already sealed are thick ice (as the seal leaves them); the skerry is open ground while
// the Tower walks (it lies there asleep before, and dead after)
function act5Layout(id, L) {
  const F = G.hero.flags, { w } = L;
  if (id === 'farlight') for (const ho of L.spots.holes) if (F['hole' + ho.id]) for (const [x, z] of ho.lead) { const i = z * w + x; L.cells[i] = 1; L.low[i] = 0; L.sea[i] = 0; L.ice[i] = 0; L.thick[i] = 1; }
  if (id === 'coast' && F.towerWake && !F.towerDown) for (const [x, z] of L.spots.skerry.cells) L.cells[z * w + x] = 1;
}
// which memory a sea-light's ice window keeps: they play in the order the lights were lit, so the reveal is always last
export const LIGHTS5 = ['grey', 'wreck', 'fall'];
export function iceMemOf(id) {
  const F = G.hero.flags, order = (F.lights5 || []).filter((k) => F['light_' + k]);
  for (const k of LIGHTS5) if (F['light_' + k] && !order.includes(k)) order.push(k);
  const i = order.indexOf(id);
  return i < 0 ? null : 'i' + (i + 1);
}
// who lies in the ice under a window, by its memory (and who stands up out of it while the memory plays: story.js)
export const ICE_WHO = { i1: ['first'], i2: ['einarBoy'], i3: ['einar'], i4: ['arnaLast', 'keeperYoung'] };
// the story's props on their spots and the interactables that light them (story.js answers each kind): on the coast the
// three sea-lights with the ice windows at their feet, the hearth and the tide bell, the boats, the four Name-stones, the
// dead Tower's island; on the ice the three lamps of each open hole (a marker-light where one is sealed), the four cairns,
// the Farthest Light and its door-stone, the Drowned Lights' windows
function act5Zone(z) {
  const L = z.L, S = L.spots, F = G.hero.flags, A = z.act5 = { lights: [], stones: [], boats: [], lamps: [], markers: [], cairns: [], figs: {} };
  // (the zone flags Acts V and VI share: the Cold runs here, and the sea's water with its creatures, dial and wash)
  z.cold = true; z.water = true;
  const inter = (it, ev) => { it.use = () => emit(ev, it, z); z.interact.push(it); return it; };
  if (z.id === 'coast') {
    S.sealights.forEach((s, k) => {
      const mesh = put(z, act5Prop('sealight', { v: k, id: s.id }), s.x, s.z, s.r);
      const it = inter({ kind: 'sealight', id: s.id, x: s.base.x, z: s.base.z, r: 3.4, lightR: 7, prompt: 'sealight.light', mesh, spot: s, lit: false }, 'sealight');
      it.window = put(z, act5Prop('iceWindow', { id: s.id }), s.window.x, s.window.z, s.r);
      // the window offers its memory while the light burns and the memory is unseen ("Remember": story.js 'iceWindow')
      it.win = inter({ kind: 'window', id: s.id, light: it, x: s.window.x, z: s.window.z, r: 2.2, prompt: 'lamp.remember', used: true }, 'iceWindow');
      A.lights.push(it);
    });
    const hm = put(z, act5Prop('hearth'), S.hearth.x, S.hearth.z);
    A.hearth = inter({ kind: 'hearth', x: S.hearth.x, z: S.hearth.z, r: 2.6, lightR: 8, prompt: 'hearth.light', mesh: hm, lit: false }, 'hearth');
    A.bell = put(z, act5Prop('bell'), S.bell.x, S.bell.z, Math.PI / 2);
    for (const b of S.boats) A.boats.push(put(z, act5Prop('boat'), b.x, b.z, b.r));
    for (const st of S.stones) {
      const mesh = put(z, act5Prop('nameStone', { id: st.id }), st.x, st.z, st.r), r = st.r || 0;
      A.stones.push(inter({ kind: 'nameStone', id: st.id, x: st.x + Math.sin(r) * 1.1, z: st.z + Math.cos(r) * 1.1, r: 2.2, lightR: 3, prompt: 'stone.light', mesh, spot: st, lit: false, tideLocked: !!st.tideLocked }, 'nameStone'));
    }
    // Skerry Bay: the Tower asleep (its spawn holds it), or dead on its island, still lit (the echo there once the sea is lit)
    const sk = S.skerry;
    if (F.towerDown) { A.island = put(z, act5Prop('skerryLight'), sk.x, sk.z); A.islandIt = { kind: 'island', x: sk.x, z: sk.z, r: 0, lightR: 5.5, lit: true, used: true }; z.interact.push(A.islandIt); if (F.seaLit) echoAt(z, 'tower', sk.x, sk.z + sk.r + 1.5); }
    else if (MONSTERS.tower) z.bossSpot = { kind: 'tower', x: sk.x, z: sk.z };
    // the bay's north rim before the Freeze: open water, and why
    if (!F.frozen) z.voices = [{ x: S.iceShut.x, z: S.iceShut.z, r: 4, key: 'd.iceShut' }];
    A.wpEmit = (z.emit || []).find((e) => e.type === 'bluefire');
  } else {
    for (const ho of S.holes) {
      // (how far the hole's lead runs: the freeze wave's reach)
      ho.leadR = Math.max(8, ...ho.lead.map(([x, zz]) => Math.hypot(x + 0.5 - ho.x, zz + 0.5 - ho.z) + 1.5));
      if (F['hole' + ho.id]) { A.markers.push(marker5(z, ho)); continue; }
      ho.lamps.forEach((p, i) => {
        const mesh = put(z, act5Prop('holeLamp'), p.x, p.z, Math.atan2(ho.x - p.x, ho.z - p.z));
        const it = inter({ kind: 'holeLamp', hole: ho.id, ho, i, x: p.x, z: p.z, r: 2.2, lightR: 4.5, prompt: 'stone.light', mesh, lit: false }, 'holeLamp');
        it.snuff = () => { if (!it.held) light5(z, it, false); }; it.relight = () => light5(z, it, true);
        A.lamps.push(it);
      });
    }
    // the Skotos between the holes, once a place, until the sea is lit (story.js 'voice'): on the road from the camp to each
    // hole's south rim in turn, then at the skerry
    const B0 = L.boss, pts = [S.camp, ...S.holes.slice().sort((a, b) => b.z - a.z).map((ho) => ho.alk), { x: B0.x, z: B0.z + 18 }];
    z.voices = pts.slice(0, -1).map((p, i) => ({ x: (p.x + pts[i + 1].x) / 2, z: (p.z + pts[i + 1].z) / 2, r: 7, key: 'd.skotos.w' + (i + 1) }));
    z.voices.push({ x: B0.x, z: B0.z + 18, r: 6, key: 'd.skotos.w5' });
    S.fires.forEach((f, i) => {
      const mesh = put(z, act5Prop('cairn'), f.x, f.z);
      const it = inter({ kind: 'cairn', i, x: f.x, z: f.z, r: 2.6, lightR: 5, prompt: 'cairn.light', mesh, lit: false }, 'cairn');
      it.snuff = () => light5(z, it, false); it.relight = () => light5(z, it, true);
      A.cairns.push(it);
    });
    const FL = S.farLight, d = FL.door;
    A.farLight = put(z, act5Prop('farLight'), FL.x, FL.z, Math.PI);
    A.doorStone = put(z, act5Prop('doorStone'), d.x, d.z, Math.PI);
    A.farIt = inter({ kind: 'farLight', x: d.x, z: d.z - 0.4, r: 2.4, lightR: 0, prompt: 'farLight.light', mesh: A.farLight, lit: false }, 'farLight');
    // the door-stone: two names to carve under Einar's and Arna's, once the lantern room has been climbed
    A.doorIt = inter({ kind: 'doorStone', x: d.x + 1.2, z: d.z - 0.6, r: 2.0, prompt: 'stone.carve', mesh: A.doorStone, used: true }, 'doorStone');
    for (const dl of S.drowned) put(z, act5Prop('iceWindow', { drowned: true }), dl.window.x, dl.window.z);
    // the Skotos waits under the ice edge for the Farthest Light to be touched (story.js: it rises then); never again once named
    if (!F.skotosDown && MONSTERS.skotos) z.bossSpot = { kind: 'skotos', x: S.skotos.x, z: S.skotos.z };
    if (F.seaLit) echoAt(z, 'skotos', S.skotos.x, L.boss.z - 14.5);
  }
}
// the place to wake in an Act V zone, kept in the save as Act IV's last lamp is (G.hero.flags.cp5[zone]: a Continue builds
// the zone again): the hearth, the last sea-light lit, the bay's shore rock while the Tower is awake (the retry beside its
// fight), its island once it is down; on the ice the last hole sealed (the third is the Skotos's retry, 14 m south of its
// rim). Each holds only while what it names does
const CP5 = { hearth: (F) => F.hearth, rock: (F) => F.towerWake && !F.towerDown, island: (F) => F.towerDown };
export function checkpoint5(z, key) {
  const S = z.L.spots, F = G.hero.flags, m = z.map;
  const ok = CP5[key] ? CP5[key](F) : /^hole\d$/.test(key) ? F[key] : F['light_' + key];
  if (!key || !ok) return false;
  let p = null;
  if (key === 'hearth') p = m.nearestFloor(S.hearth.x, S.hearth.z + 2.4, 3);
  else if (key === 'rock') p = S.npcs?.rock && m.nearestFloor(S.npcs.rock.x, S.npcs.rock.z + 1.2, 3);
  else if (key === 'island') p = S.skerry && m.nearestFloor(S.skerry.x, S.skerry.z + S.skerry.r + 2.5, 4);
  else if (key.startsWith('hole')) { const ho = S.holes?.find((h) => 'hole' + h.id === key); p = ho && m.nearestFloor(ho.alk.x, ho.alk.z, 3); }
  else { const it = z.act5?.lights.find((l) => l.id === key); p = it && m.nearestFloor(it.x, it.z, 3); }
  if (!p) return false;
  z.checkpoint = p; (F.cp5 ||= {})[z.id] = key;
  return true;
}
// a sealed Breathing-hole's marker-light: a small light and a short beam over the new ice
function marker5(z, ho) {
  const m = put(z, act5Prop('markerLight'), ho.x, ho.z);
  m.userData.ho = ho;
  m.userData.it = { kind: 'marker', x: ho.x, z: ho.z, r: 0, lightR: 5, lit: true, used: true, mesh: m, hole: ho.id };
  z.interact.push(m.userData.it);
  return m;
}
// on every entry: the sky by the world's state (the green aurora, the black one after the Freeze, the true one once the
// sea is lit), its ambient, the music's sky; the tide back at low water and the ice healed; the freezes the seals made;
// the lit lights, their pools and beams; who is where
function act5Enter(z) {
  const F = G.hero.flags, coast = z.id === 'coast';
  const key = coast ? (F.seaLit ? 'coastAurora' : F.frozen ? 'coastFrozen' : 'coast') : F.seaLit ? 'farlightAurora' : 'farlight';
  setAtmosphere(ATMOS[key] || ATMOS[z.id]);
  setAmbient(coast && F.frozen && !F.seaLit ? 'coastFrozen' : z.id);
  Audio.mood({ sky: F.seaLit ? 2 : F.frozen ? 1 : 0, forget: F.frozen && !F.selnaBack ? 0.3 : 0 });
  if (z.gust) Object.assign(z.gust, { t: 0, on: false, warn: false });
  resetTide(z); resetIce(z);
  clearFreeze(); setShade(3, 0, 0, 0, 0);
  SEA.uAurFront.value = F.seaLit ? 1 : 0;
  if (!coast) {
    // a seal is not kept half-done: an open hole's lamps are dark again (and nobody holds one)
    if (z.seal) endSeal(z, false);
    for (const it of z.act5.lamps) { it.held = false; it.mesh.userData.setHeld?.(false); light5(z, it, false); }
    for (const ho of z.L.spots.holes) if (F['hole' + ho.id]) freezeWave(ho.id, ho.x, ho.z, ho.leadR, 0);
    // the cairns burn once the sea is lit (in a fight, its echo's too, they stay as the fight left them: the Skotos puts
    // them out, the keepers or she light them again, and an entry or a respawn lights none for her)
    const fight = !!z.boss && !z.boss.dead && !z.boss.holdWake;
    for (const it of z.act5.cairns) light5(z, it, fight ? !!it.lit : !!F.seaLit);
  }
  // the place to wake, as the save keeps it (the zone is built again on a Continue)
  if (F.cp5?.[z.id]) checkpoint5(z, F.cp5[z.id]);
  act5Presence(z);
  refreshEmit(z);
}
// a light of the act, lit or dark: its look, its pool (lamp light: lampLightAt reads the lit interactable) and, for a
// sea-light, its turning beam (light.js addBeam; pools and beams are the zone's while the hero is in it)
export function light5(z, it, on) {
  it.lit = on; it.mesh?.userData.setLit?.(on);
  if (it.kind === 'holeLamp' || it.kind === 'cairn') it.used = on;
  const tag = 'l5:' + it.kind + ':' + (it.id ?? (it.hole != null ? it.hole + '.' + (it.i ?? 'm') : it.i));
  if (!on || G.zone !== z) { removeLightPool(tag); removeBeam(tag); return; }
  // (kept as they are when already lit: a beam goes on turning where it was)
  if (it.lightR && !getLightPool(tag)) addLightPool(it.x, it.z, it.lightR, Infinity, tag, { color: it.kind === 'holeLamp' || it.kind === 'cairn' ? 0xffb060 : 0xffe8c8, intensity: 22 });
  const beam = { sealight: { s: it.spot }, island: { period: 16 }, marker: { len: 12, period: 8 }, farLight: { period: 12, s: z.L.spots.farLight } }[it.kind];
  if (beam && it.mesh && !getBeam(tag)) {
    const c = beam.s || it;
    addBeam(c.x, c.z, { prop: it.mesh, tag, y: it.mesh.userData.fireY, len: beam.len, period: beam.period, theta: it.theta });
  }
}
// what the story has lit, on every entry and as it moves: the sea-lights (and the memories under their windows), the hearth
// (and with it the Landing's waypoint), the Name-stones, the dead Tower's light; on the ice the marker-lights, the Farthest
// Light and its carved door-stone; then the people
export function act5Presence(z) {
  const A = z?.act5; if (!A) return;
  const F = G.hero.flags, names = F.names || [];
  if (z.id === 'coast') {
    for (const it of A.lights) {
      const lit = !!F['light_' + it.id], mem = lit && iceMemOf(it.id);
      if (it.lit !== lit || G.zone === z) light5(z, it, lit);
      it.used = it.lit;
      it.win.used = !mem || !!F['mem_' + mem] || !!z.memory;
      iceFigure(z, it, mem);
    }
    light5(z, A.hearth, !!F.hearth); A.hearth.used = !!F.hearth;
    for (const it of A.stones) { light5(z, it, names.includes(it.id)); it.used = it.lit; }
    if (A.island) { A.island.userData.setLit?.(true); A.islandIt.mesh = A.island; light5(z, A.islandIt, true); }
    // the Landing's waypoint stays cold until the hearth is lit
    const wp = z.interact.find((i) => i.kind === 'waypoint');
    if (wp) wp.used = !F.hearth;
    if (z.wpDisc) z.wpDisc.visible = !!F.hearth;
    if (A.wpEmit) { z.emit = (z.emit || []).filter((e) => e !== A.wpEmit); if (F.hearth) z.emit.push(A.wpEmit); }
  } else {
    for (const m of A.markers) light5(z, m.userData.it, true);
    A.farIt.mesh = A.farLight; A.farIt.theta = 0;
    if (F.seaLit) light5(z, A.farIt, true); else { A.farIt.lit = false; A.farLight.userData.setLit?.(!!z.relit); }
    A.doorStone.userData.setCarved?.(!!F.carved);
    A.farIt.prompt = F.seaLit ? 'farLight.climb' : z.giving ? 'farLight.give' : 'farLight.light';
    // the stair: touched to light it (the Skotos rises), to give it Whitecliff's fire in the fight, climbed once the sea is lit
    A.farIt.used = F.seaLit ? !!F.mem_i4 : !(F.hole0 && F.hole1 && F.hole2) || !!z.relit || (!!z.boss && !z.boss.dead && !z.boss.holdWake && !z.giving);
    A.doorIt.used = !F.mem_i4 || !!F.carved;
    // (Act VI's dressing of the Light's Skerry, laid on every entry: the zone is cached and its layout never changes)
    act6Presence(z);
  }
  people5(z);
  refreshEmit(z);
}
// the figure frozen in a lit sea-light's window: whoever its memory keeps, lying in the clear ice, tinted like a statue.
// Not an actor: a posed avatar, shown with the zone (hidden while its memory stands up out of it: story.js)
function iceFigure(z, it, mem) {
  const A = z.act5, cur = A.figs[it.id];
  if (cur && cur.userData.mem === mem) return;
  if (cur) { showExtra(z, cur, false); A.figs[it.id] = null; }
  if (!mem) return;
  const k = ICE_WHO[mem][0], w = it.spot.window;
  let av;
  try { av = spawnNpc5(k, w.x, w.z, 0, { idle: 'lie', lamp: false, frozen: true }).avatar; } catch (e) { return; }
  av.update(0.6, { speed: 0 });
  const g = av.group;
  g.position.set(w.x + 0.15, (it.window.userData.figureY ?? -2.2) + 0.25, w.z + 0.2); g.rotation.y = (it.spot.r || 0) + 0.6;
  g.userData.mem = mem; g.userData.av = av;
  A.figs[it.id] = g; z.extra.push(g); if (G.zone === z) R.scene.add(g);
}

// ---------- Act V's people: who stands where, by the story so far ----------
// The frost set comes with the act's zones, and with Whitecliff and the Field while Alkyone is there (zoneFolk); actors.js
// spawnNpc dresses them (the frost set or a boot-loaded stand-in, never a monster; their sea-lanterns; the memories' frost).
// The story asks for their poses, and for the fires Brokka and Elati bring to the keepers
const POSE5 = { brokka: { lamp: 0xff8a30 }, elati: { lamp: 0xb8e060 }, first: { idle: 'talk' }, einarBoy: { idle: 'kneel' }, einar: { idle: 'lantern' } };
export function spawnNpc5(kind, x, z, rot = 0, o = {}) {
  const D = POSE5[kind] || {}, idle = o.idle || D.idle;
  const a = spawnNpc(kind, x, z, rot, { idle, lamp: o.lamp ?? D.lamp, frozen: o.frozen });
  a.home = rot;
  if (idle === 'kneel' || (kind === 'selna' && !idle)) a.still = true;
  return a;
}
// where each of them stands now (key -> { kind, x, z, r, talk, still }), by zone
function want5(z) {
  const F = G.hero.flags, S = z.L.spots, N = S.npcs || {}, out = {};
  const at = (key, kind, s, o = {}) => { if (s) out[key] = Object.assign({ kind, x: s.x, z: s.z, r: s.r ?? 0, talk: true }, o); };
  const holes = [0, 1, 2].filter((k) => F['hole' + k]).length, fight = !!z.boss && !z.boss.dead && !z.boss.holdWake && z.boss.kind === 'skotos';
  if (z.id === 'town') {
    const s = N.wayfarer;
    if (F.alkyone && !F.coal) at('alkyone', 'alkyone', { x: s.x + 1.9, z: s.z - 0.7, r: Math.PI * 0.85 });
    // (the child waits once there is a name to tell him: after the carving, q30; before it he would bark a name not told yet)
    if (F.carved) at('child', 'child', { x: s.x - 1.5, z: s.z + 0.9, r: Math.PI * 0.6 });
    // (Act VI: Tamarisk by the staff from the call until she goes down ahead, story.js hook6)
    if (F.call6 && !F.tam6) at('tamarisk', 'tamarisk', { x: s.x + 1.7, z: s.z - 0.9, r: Math.PI * 0.8 });
    // (Act VI's end: Leif home at his father's door, his axe on his shoulder; the father is Act I's third villager)
    const dad = (N.villagers || []).find((v, i) => i % 4 === 2);
    if (F.leifHome && dad) at('leif', 'leif', { ...z.map.nearestFloor(dad.x + 1.4, dad.z + 0.6, 2), r: dad.r ?? 0 });
  } else if (z.id === 'weep') {
    // (after Act VI: Tamarisk a season in the Lanternglade beside Elati, by her sapling; the zone loads frost for her)
    if ((G.hero.act6 ?? -1) >= 0 && N.elati) at('tamarisk', 'tamarisk', { ...z.map.nearestFloor(N.elati.x + 2.2, N.elati.z + 1.2, 2), r: Math.PI * 0.9 });
  } else if (z.id === 'ashfield') {
    const ll = S.lastLamp;
    if (ll && F.coal && !F.coastSeen && hasPerson('alkyone')) at('alkyone', 'alkyone', { ...z.map.nearestFloor(ll.x - 1.6, ll.z + 1.4, 2), r: Math.PI * 0.6 });
  } else if (z.id === 'coast') {
    if (F.coastSeen && (!F.towerWake || F.carved)) at('alkyone', 'alkyone', N.alkyone);
    // (at the bay's shore rock from the Tower's waking, and after the Freeze until she has gone ahead to the Icebound Ship)
    else if (F.towerWake && (!F.frozen || !F.farSeen)) at('alkyone', 'alkyone', N.rock);
    if (F.hearth) {
      if (!F.frozen || F.carved) at('tamarisk', 'tamarisk', N.tamarisk);
      at('glaukos', 'glaukos', N.glaukos);
      (N.shore || []).forEach((s, i) => at('shore' + i, 'shorefolk', s, { idle: ['hammer', 'Idle_Rail_Call', 'lantern'][i % 3], lamp: i % 3 === 2 ? 0xf4f8ff : null }));
    }
  } else if (z.id === 'drained') {
    // Act VI (story.js): Tamarisk and Glaukos at the Rope camp; Glaukos on the Heap's north rim from the Gates' word until
    // the Ketos is down; the Sailor on his keel-boat's deck until he rests; Asger in his ice keel until his brazier burns
    const c = S.camp;
    if (c) at('tamarisk', 'tamarisk', { ...z.map.nearestFloor(c.x + 2.2, c.z + 0.8, 2), r: Math.PI * 1.2 });
    const rim = S.heap && F.gates6 && !F.ketosDown ? z.map.nearestFloor(S.heap.x, S.heap.z - (S.heap.r || 18) - 1.5, 3) : null;
    if (rim) at('glaukos', 'glaukos', { ...rim, r: 0 });
    else if (c) at('glaukos', 'glaukos', { ...z.map.nearestFloor(c.x - 2, c.z + 1.2, 2), r: Math.PI * 0.8 });
    if (S.sailor && !F.sailorRest) at('sailor', 'sailor', { x: S.sailor.x, z: S.sailor.z, r: S.sailor.rot ?? 0 }, { still: true });
    if (S.asger && !F.asgerRest) at('asger', 'asger', { x: S.asger.x, z: S.asger.z, r: S.asger.rot ?? 0 }, { talk: false, still: true });
  } else if (z.id === 'bottom') {
    // Act VI (story.js): Glaukos at the Well's Foot until her fire (he comes down the Stair for the naming, a scene's own
    // figure); Keyx at the village's well with the black lamp until he has his lantern; Leif by his dead fire in the wood
    // until he is home; the First curled by her fire, always (asleep there after it)
    const c = S.camp, H = S.hearth;
    if (c && !F.herFire) at('glaukos', 'glaukos', { ...z.map.nearestFloor(c.x - 2.2, c.z + 1.4, 2), r: Math.PI * 0.8 });
    if (S.keyx && !F.blackLamp2) at('keyx', 'keyx', { ...z.map.nearestFloor(S.keyx.x, S.keyx.z + 0.9, 2), r: Math.PI }, { talk: false, still: true });
    if (S.leif && !(F.leifName && F.act6)) at('leif', 'leif', { ...z.map.nearestFloor(S.leif.fire.x + 1.3, S.leif.fire.z + 0.6, 2), r: -Math.PI / 2 }, { talk: !!F.leifLit, still: true });
    if (H?.first) at('first6', 'firstDeep', { x: H.first.x, z: H.first.z, r: H.first.rot ?? 0 }, { talk: false, still: true });
  } else if (z.id === 'farlight' && F.frozen) {
    const K = N.keepers || [], open = S.holes.find((ho) => !F['hole' + ho.id]);
    if (!F.carved) {
      if (!F.alkShip) at('alkyone', 'alkyone', N.alkyone);
      else if (open) at('alkyone', 'alkyone', { ...open.alk, r: Math.PI });
      else at('alkyone', 'alkyone', { ...K[1], r: Math.PI }, { talk: !fight });
    }
    if (!F.carved) {
      if (holes < 3) at('tamarisk', 'tamarisk', N.tamarisk);
      else at('tamarisk', 'tamarisk', { ...K[4], r: Math.PI }, { talk: !fight });
    }
    // (Act VI, from Tamarisk's word to the arrival below: Tern at the winch by the rope hole, Glaukos and Alkyone come out
    // over the ice beside it, story.js)
    const rope = F.tam6 && !F.drainedSeen ? ropeSpot(z.L) : null;
    if (rope) {
      at('tern', 'tern', { ...z.map.nearestFloor(rope.x + 1.8, rope.z + 0.6, 2), r: -Math.PI / 2 });
      at('glaukos', 'glaukos', { ...z.map.nearestFloor(rope.x - 1.9, rope.z + 1.2, 2), r: Math.PI * 0.6 });
      at('alkyone', 'alkyone', { ...z.map.nearestFloor(rope.x - 0.6, rope.z + 2.6, 2), r: Math.PI });
    } else at('tern', 'tern', N.tern, { talk: !fight || !!F.seaLit });
    // (kneeling on her pad, saying names and losing them; standing once she is remembered)
    if (F.skotosWake && !F.skotosDown) at('selna', 'selna', { ...S.selnaPad, r: 0 }, G.selnaBack ? { talk: false, idle: 'lantern' } : { talk: false, still: true });
    else if (F.skotosDown) at('selna', 'selna', { ...K[3], r: Math.PI }, { idle: 'lantern', talk: !!F.seaLit });
  }
  return out;
}
export function npc5(z, key) { return z?.p5?.[key] || null; }
// bring the act's people in line with the story (a scene that moves one sets n.scene, and gives it back after)
export function people5(z) {
  if (!z) return;
  const want = want5(z), P = z.p5 ||= {}, here = G.zone === z;
  for (const k in P) {
    const n = P[k], w = want[k];
    if (n.scene && !n.a.removed) continue;
    if (!w || w.kind !== n.kind || n.a.removed || (w.idle || null) !== n.idle) { drop5(z, n); delete P[k]; continue; }
    if (Math.hypot(n.a.x - w.x, n.a.z - w.z) > 0.6 && !n.a.walking) { n.a.x = w.x; n.a.z = w.z; n.a.home = n.a.rot = w.r; n.it.x = w.x; n.it.z = w.z; }
    n.it.used = !w.talk;
  }
  for (const k in want) {
    if (P[k]) continue;
    const w = want[k], s = z.map.nearestFloor(w.x, w.z, 2);
    let a;
    try { a = spawnNpc5(w.kind, s.x, s.z, w.r, { idle: w.idle, lamp: w.lamp }); } catch (e) { console.warn('npc5', w.kind, e); continue; }
    if (w.still) a.still = true;
    const it = { kind: 'npc', npc: w.kind, actor: a, x: a.x, z: a.z, r: 2.4, prompt: 'talk', used: !w.talk, use: () => emit('talk', w.kind, a) };
    a.it = it; a.key = k;
    z.actors.push(a); z.interact.push(it); if (here && a.avatar) R.scene.add(a.avatar.group);
    P[k] = { a, it, kind: w.kind, idle: w.idle || null, key: k };
  }
}
function drop5(z, n) {
  const i = z.actors.indexOf(n.a); if (i >= 0) z.actors.splice(i, 1);
  const j = z.interact.indexOf(n.it); if (j >= 0) z.interact.splice(j, 1);
  stopWalk(n.a); n.a.remove?.();
}
// one of them, for a scene: taken out of the presence's hands until it gives it back (scene5(z, key, false))
export function scene5(z, key, on = true) {
  const n = z?.p5?.[key]; if (!n) return null;
  n.scene = on;
  if (!on) people5(z);
  return n.a;
}

// ---------- the seals (q28): three lamps on a Breathing-hole's rim, burning together, close it ----------
// z.seal = { ho, t (s at the hole), ring (0-1), lost (lamps the Breath put out), breathT, tele, addT, adds[], held }.
// The Black Breath every HAZ5.breath s at one lit lamp: a dark cone from the hole, 1.2 s of warning; standing in it between
// the hole and the lamp shields the lamp (0.8x and Cold +20), else the lamp goes out. The ring loses 2 s for every lamp
// lost (1 s after the first minute). After a minute, or four lamps lost, Alkyone walks out onto the tongue and holds its
// lamp (story.js 'sealHold' says why). Each hole has its own trouble: the Sunken climbing out of the first, the cracks of
// the second (an Icemaw under them, lice out of them), the gusts, the Ice Singer and the Skuas at the third
const holeLamps = (z, ho) => z.act5.lamps.filter((it) => it.hole === ho.id);
function sealStart(z, ho) {
  if (z.seal?.ho === ho || G.hero.flags['hole' + ho.id]) return;
  if (z.seal) endSeal(z, false);
  const H = HAZ5[G.hero.diff] || HAZ5[1];
  z.seal = { ho, t: 0, ring: 0, dur: H.ring, breath: H.breath, lost: 0, breathT: H.breath * 0.6, tele: null, addT: 2, adds: [], held: null };
  // the third hole's choir and the Skuas: once, as the run begins
  const S = z.seal, around = (r) => { const a = rand.range(0, 6.28); return z.map.nearestFloor(ho.x + Math.sin(a) * r, ho.z + Math.cos(a) * r, 4); };
  if (ho.id === 2) {
    if (MONSTERS.iceSinger) { const p = around(9); const m = spawnMonster('iceSinger', p.x, p.z, { packId: 'seal' }); m.aggro = true; z.actors.push(m); S.adds.push(m); }
    if (MONSTERS.skua) for (let i = 0; i < 4; i++) { const p = around(12); const m = spawnMonster('skua', p.x, p.z, { packId: 'seal' }); z.actors.push(m); S.adds.push(m); }
  }
  if (ho.id === 1 && MONSTERS.icemaw) { const p = around(6); const m = spawnMonster('icemaw', p.x, p.z, { packId: 'seal' }); z.actors.push(m); S.adds.push(m); }
  emit('sealStart', ho, z);
}
export function endSeal(z, done) {
  const S = z.seal; if (!S) return;
  z.seal = null;
  killTele(S.tele);
  freezeRing(S.ho.id, S.ho.x, S.ho.z, S.ho.r, 0);
  // (the dark's silence lifts from the music as the hole is left or sealed)
  Audio.mood({ skotos: 0 });
  if (!done && S.held) { S.held.held = false; S.held.mesh.userData.setHeld?.(false); }
}
function sealTick(z, dt) {
  const S = z.seal, ho = S.ho, pl = G.player;
  if (pl.dead || Math.hypot(pl.x - ho.x, pl.z - ho.z) > 24) { endSeal(z, false); return; }
  S.t += dt;
  const L3 = holeLamps(z, ho), lit = L3.filter((it) => it.lit).length;
  if (lit >= 3) S.ring = Math.min(1, S.ring + dt / S.dur);
  freezeRing(ho.id, ho.x, ho.z, ho.r, S.ring);
  Audio.mood({ skotos: clamp(1 - Math.hypot(pl.x - ho.x, pl.z - ho.z) / 24, 0, 1) });
  if (S.ring >= 1) { sealDone(z, S); return; }
  // the Black Breath
  if (S.tele) {
    if ((S.teleT -= dt) <= 0) { const it = S.target; S.tele = null; breathe(z, S, it); }
  } else if ((S.breathT -= dt) <= 0) {
    S.breathT = S.breath;
    const pick = L3.filter((it) => it.lit && !it.held);
    if (pick.length) {
      const it = rand.pick(pick), rot = Math.atan2(it.x - ho.x, it.z - ho.z);
      S.target = it; S.rot = rot; S.teleT = 1.2;
      S.tele = teleCone(ho.x, ho.z, rot, 7, 0.6, 1.2, 0x3a2a5a);
      Audio.sfx('iceCreak', { x: ho.x, z: ho.z, vol: 0.8 });
    }
  }
  // what comes out of the hole: the Sunken (the first), lice out of the cracks (the second)
  if ((S.addT -= dt) <= 0) {
    S.adds = S.adds.filter((m) => !m.dead && !m.removed);
    const D = DIFFS[G.hero.diff], extra = HAZ5[G.hero.diff]?.adds || 0;
    if (ho.id === 0 && MONSTERS.sunken) {
      S.addT = 6;
      for (let i = 0; i < 2 + (extra > 1 ? 1 : 0) && S.adds.length < 5 + extra; i++) {
        const a = rand.range(0, 6.28), p = z.map.nearestFloor(ho.x + Math.sin(a) * (ho.r + 0.8), ho.z + Math.cos(a) * (ho.r + 0.8), 3);
        const m = spawnMonster('sunken', p.x, p.z, { packId: 'seal', rising: true }); m.aggro = true; m.alarmed = true; z.actors.push(m); S.adds.push(m);
        splashAt(p.x, p.z);
      }
    } else if (ho.id === 1 && MONSTERS.hullLouse) {
      S.addT = 12;
      for (let i = 0; i < 2 + extra; i++) { const a = rand.range(0, 6.28), p = z.map.nearestFloor(ho.x + Math.sin(a) * 6.5, ho.z + Math.cos(a) * 6.5, 3); const m = spawnMonster('hullLouse', p.x, p.z, { packId: 'seal' }); m.aggro = true; z.actors.push(m); S.adds.push(m); puff(p.x, 0.3, p.z, 6, 0xd8e4ee, 0.6, 0.8, 0.8); }
    } else S.addT = 6;
    void D;
  }
  // the fail-safe: Alkyone holds the tongue's lamp
  if (!S.held && (S.t > 60 || S.lost >= 4)) sealHold(z, S);
}
function splashAt(x, z) { splash(x, z, 1); puff(x, 0.3, z, 6, 0x8aa8c0, 0.8, 1.2, 0.8); }
// the Breath lands: on her (the lamp holds), or on the lamp (out it goes); the thin ice along the cone cracks a stage
function breathe(z, S, it) {
  const ho = S.ho, pl = G.player, rot = S.rot;
  crackCone(ho.x, ho.z, rot, 7, 0.6, 1);
  puff(ho.x + Math.sin(rot) * 3, 0.6, ho.z + Math.cos(rot) * 3, 14, 0x141018, 1.6, 1.2, 1.2);
  const dx = pl.x - ho.x, dz = pl.z - ho.z, d = Math.hypot(dx, dz), dl = Math.hypot(it.x - ho.x, it.z - ho.z);
  const shield = d <= Math.min(7, dl + 0.8) && Math.abs(angleDiff(rot, Math.atan2(dx, dz))) < 0.3 + 0.6 / Math.max(1, d);
  if (shield) {
    const D = DIFFS[G.hero.diff];
    damage(null, pl, monsterDmg(Math.max(z.level, G.hero.level)) * (D?.dmg ?? 1) * 0.8, { cold: 20 });
    return;
  }
  if (!it.lit || it.held) return;
  light5(z, it, false);
  puff(it.x, 1.3, it.z, 10, 0x1a1620, 1, 0.8, 1.2);
  Audio.sfx('iceSing', { x: it.x, z: it.z, vol: 0.6 });
  S.lost++;
  S.ring = Math.max(0, S.ring - (S.t > 60 ? 1 : 2) / S.dur);
  emit('lampSnuffed', it, null);
}
// a lamp out for any other reason (the Ice Singer's song, a blow of the Skotos's creatures): the ring loses its time too
on('lampSnuffed', (it, by) => {
  const S = G.zone?.seal;
  if (by && S && it.kind === 'holeLamp' && it.hole === S.ho.id) { S.lost++; S.ring = Math.max(0, S.ring - (S.t > 60 ? 1 : 2) / S.dur); }
});
// the third hole's Ice Singer: a finished song puts out the nearest lit lamp (one Alkyone holds stays lit); sung at her
// in lamp light it comes to nothing (ai.js songTick)
on('iceSong', (a, at) => {
  const z = G.zone, S = z?.seal; if (!S || S.ho.id !== 2 || at?.fizzled) return;
  let best = null, bd = 1e9;
  for (const it of holeLamps(z, S.ho)) if (it.lit && !it.held) { const d = Math.hypot(it.x - a.x, it.z - a.z); if (d < bd) { bd = d; best = it; } }
  if (best) snuffLamp(best, a);
});
function sealHold(z, S) {
  const ho = S.ho, it = holeLamps(z, ho).find((l) => l.i === 2) || holeLamps(z, ho)[0]; if (!it) return;
  S.held = it;
  const n = npc5(z, 'alkyone'), a = n?.a;
  const hold = () => { it.held = true; it.mesh.userData.setHeld?.(true); if (!it.lit) light5(z, it, true); S.ring = Math.max(S.ring, 0); };
  emit('sealHold', ho, z);
  if (!a) { hold(); return; }
  scene5(z, 'alkyone');
  // round the rim to the tongue, over its thick ice (B, the tongue's bends, its pad)
  const B = ho.lamps[1], t = Math.sign(B.x - ho.x) || 1, path = [{ x: B.x, z: B.z + 0.8 }, { x: ho.x + t * 6.6, z: ho.z - 1 }, { x: ho.x + t * 4.2, z: ho.z - 5.6 }, { x: it.x + 0.9, z: it.z + 0.3 }];
  const go = (pts) => { const [p, ...rest] = pts; if (!p) { a.home = a.rot = angleTo(a.x, a.z, it.x, it.z); hold(); return; } walkTo(a, p.x, p.z, 3.2, () => go(rest)); };
  go(path);
}
function sealDone(z, S) {
  const ho = S.ho, F = G.hero.flags, k = ho.id;
  endSeal(z, true);
  F['hole' + k] = true;
  writeSave();
  freezeCells(ho.lead);
  freezeWave(k, ho.x, ho.z, ho.leadR, 3);
  // the three lamps become one marker-light over the new ice
  for (const it of holeLamps(z, ho)) { light5(z, it, false); const i = z.interact.indexOf(it); if (i >= 0) z.interact.splice(i, 1); showExtra(z, it.mesh, false); }
  z.act5.lamps = z.act5.lamps.filter((it) => it.hole !== k);
  const m = marker5(z, ho); z.act5.markers.push(m); if (G.zone === z) R.scene.add(m);
  light5(z, m.userData.it, true);
  checkpoint5(z, 'hole' + k);
  glowBurst(ho.x, 1, ho.z, 0xf0f8ff, 60, 6, 0.4, 1.2); ring(ho.x, ho.z, ho.r + 1, 0xe8f4ff, 1); shake(0.35);
  Audio.sfx('freezeWave', { vol: 1 }); Audio.sfx('iceSing', { vol: 1, pitch: 0.7 }); Audio.sting('sealight');
  emit('sealDone', k, z);
}

// per frame in an Act V zone: the boats ride the water (the level the eye sees, tide.js); on the Farthest Light, until the sea
// is lit, the blizzard's gusts: 8 s every 40 s (every 20 s at the last open hole), warned 3 s ahead by the rising spindrift
// ('gustWarn', then 'gust' on and off; cold.js reads z.gust.on); the seal run; after the act, Selna's rite at nightfall
function act5Tick(z, dt) {
  const A = z.act5, F = G.hero.flags, pl = G.player;
  if (A.boats.length) { const lv = z.tide ? SEA.uLevel.value : 0; for (const b of A.boats) b.userData.setLevel?.(lv); }
  if (z.id !== 'farlight') return;
  if (z.seal) sealTick(z, dt);
  // the keepers' lamps go where they go (story.js: a pool following a walker); Tern at the tower's foot, once the road is
  // sealed (story.js 'ternSeen')
  for (const f of z.follow || []) if (!f.a.removed) { f.p.x = f.a.x; f.p.z = f.a.z; }
  if (F.hole0 && F.hole1 && F.hole2 && !F.ternSeen && !z.ternT && Math.hypot(pl.x - z.L.boss.x, pl.z - z.L.boss.z) < 15) { z.ternT = 1; emit('ternSeen', z); }
  if (F.carved) {
    // the names said into the dark every evening: within 12 m of the tower, once every 90 s (story.js 'nightRite')
    const FL = z.L.spots.farLight;
    if ((z.riteT = (z.riteT ?? 12) - dt) <= 0 && Math.hypot(pl.x - FL.x, pl.z - FL.z) < 12) { z.riteT = 90; emit('nightRite', z); }
  }
  const g = z.gust ||= { t: 0, on: false, warn: false };
  if (F.seaLit) { if (g.on) { g.on = false; setAmbient(z.id); emit('gust', false, z); } return; }
  const period = F.hole0 && F.hole1 && !F.hole2 ? 20 : 40, u = (g.t += dt) % period;
  const warn = u >= period - 11 && u < period - 8, on = u >= period - 8;
  if (warn && !g.warn) emit('gustWarn', z);
  if (on !== g.on) { setAmbient(on ? 'blizzard' : 'farlight'); emit('gust', on, z); }
  g.warn = warn; g.on = on;
}
// the act's lamps that light with a touch: a hole lamp (and with the first of a hole's, the seal run begins), a cairn
on('holeLamp', (it, z) => {
  if (it.lit || G.mode !== 'play' || G.zone !== z) return;
  touch(1, it, it.mesh.userData.flameAt?.y ?? 1.3, () => USE_DONE.holeLamp(z, it));
});
on('cairn', (it, z) => {
  if (it.lit || G.mode !== 'play' || G.zone !== z) return;
  touch(1, it, it.mesh.userData.fireY ?? 1, () => USE_DONE.cairn(z, it));
});
// what a finished touch does to each lamp a guest may use too (net/coop.js 'u': the host does it for the guest, its page
// sees it lit by the host's bits), and the bell's ring (ai.js)
const USE_DONE = {
  holeLamp(z, it) { light5(z, it, true); it.used = false; Audio.sfx('lampLight', { x: it.x, z: it.z }); glowBurst(it.x, 1.3, it.z, 0xffd080, 18, 2, 0.25, 0.6); sealStart(z, it.ho); },
  cairn(z, it) { light5(z, it, true); Audio.sfx('lampLight', { x: it.x, z: it.z }); glowBurst(it.x, 1.2, it.z, 0xffb050, 24, 2.5, 0.3, 0.7); ring(it.x, it.z, it.lightR, 0xffb060, 0.8); },
  hearthStone(z, it) { light6(z, it, true); Audio.sfx('lampLight', { x: it.x, z: it.z }); glowBurst(it.x, 1.2, it.z, 0xffb050, 20, 2.2, 0.3, 0.6); ring(it.x, it.z, it.lightR0 || 4, 0xffb060, 0.8); },
  wreckLantern(z, it) {
    const F = G.hero.flags;
    const first = !(F.wreck6 ||= []).includes(it.i);
    light6(z, it, true); if (first) F.wreck6.push(it.i);
    Audio.sfx('lampLight', { x: it.x, z: it.z }); glowBurst(it.x, 1.9, it.z, 0xffd080, 18, 2, 0.25, 0.6); ring(it.x, it.z, it.lightR, 0xffb060, 0.8);
    if (first) emit('wreckLit', it, z);
  },
  shipBell(z, it) { emit('bellRing', it); }
};
// (the host, for a guest: the touch done, on the thing as it is here; false if it is not one of these)
export function useDone(it) { const f = USE_DONE[it?.kind], z = G.zone; if (!f || !z || !z.interact.includes(it)) return false; if (it.kind !== 'shipBell' && it.lit) return false; f(z, it); return true; }

// ---------- Act VI: the Drained Sea and the Bottom of the Gates (docs/act6-contract.md) ----------
// What the world is: drainedMode() ('mere' until the Ketos is down, then 'dry': the Mere drained, the Well open) and
// bottomMode() ('dark' until her fire burns, then 'lit'), each built again from its seed when it changes (enterZone).
// z.act6 keeps what the story lights and moves. Its props are the build's: build6.js act6Level (story6) builds each once
// at gen6's spots, in its first state for the reading, and hands them over in z.lvl.act6; act6Zone takes them as they are
// (PROPS6: hearths, lost, lures, wrecks, bells, lamps, walls, stones, niches, [{ k | i | id, x, z, mesh }]; ONE6:
// asgerBrazier, asger (his keel's clear pane), neck, ember, leif, centre (her fire), ring, rope, a mesh each), so the zone never builds a second one and
// lays only their interacts and their flags' states (the lanes', as they land); their light is the build's (L.lights) or
// light.js's pools. mere, shade and figs are the fights' (combat's) and the people's (story's). The farlight zone's own
// Act VI dressing is act6Presence's, from act5Presence
export const drainedMode = () => (G.hero.flags.ketosDown ? 'dry' : 'mere');
export const bottomMode = () => (G.hero.flags.herFire ? 'lit' : 'dark');
// before the build: what the story has done to the layout (gen6's own: the Stair's shadow-walls, shut in the 'dark'
// reading, open here for each lamp put out; the Heap's east and west gaps, plugged while the Ketos is awake). The zone is
// cached, so every entry lays them again on its map (openings6)
function act6Layout(id, L) {
  const F = G.hero.flags, set = (cells, v) => { for (const [x, z] of cells) L.cells[z * L.w + x] = v; };
  if (id === 'bottom') for (const wl of L.walls || []) if (F['blackLamp' + wl.k]) set(wl.cells, 1);
  if (id === 'drained' && F.ketosWake && !F.ketosDown) for (const g of L.gaps || []) set(g.cells, 0);
}
// on every entry, quietly: the walls of the lamps put out opened, the Heap's gaps shut or opened (only where they differ;
// the shadow-walls' thinning and the plugs' dust are the story's and the fight's, as they happen)
export function openings6(z) {
  const F = G.hero.flags, L = z.L, m = z.map; let n = 0;
  if (z.id === 'bottom') for (const wl of L.walls || []) if (F['blackLamp' + wl.k]) n += m.open(wl.cells);
  if (z.id === 'drained') { const shut = !!F.ketosWake && !F.ketosDown; for (const g of L.gaps || []) n += shut ? m.close(g.cells, false) : m.open(g.cells); }
  if (n) emit('mapChanged');
  return n;
}
const PROPS6 = ['hearths', 'lost', 'lures', 'wrecks', 'bells', 'lamps', 'walls', 'stones', 'niches'], ONE6 = ['asgerBrazier', 'asger', 'neck', 'ember', 'leif', 'centre', 'ring', 'rope'];
function act6Zone(z) {
  const L = z.L, S = L.spots, A = z.lvl.act6 || {};
  // (the zone flags Acts V and VI share: act5Zone's)
  z.cold = true; z.water = true;
  // (the build's own objects, not copies: what lights one through z.act6 lights the one standing in the scene)
  z.act6 = { mere: null, shade: null, figs: {} };
  // (its cells change with a level of their own and by ops: what co-op sends and takes for such a zone, net/coop.js)
  z.cells = true;
  for (const k of PROPS6) z.act6[k] = A[k] || [];
  for (const k of ONE6) z.act6[k] = A[k] || null;
  // the place voices (story.js 'voice'): the Skotos's, one in each place (gen6), and the Well under the black water, heard
  // at the Mere's north edge before it drains
  z.voices = (S.voices || []).map((v) => ({ ...v }));
  if (z.id === 'drained' && L.mode === 'mere' && S.mere) z.voices.push({ x: S.mere.x, z: S.mere.z - S.mere.r - 1.5, r: 4, key: 'd.wellShut' });
  if (z.id === 'drained' && L.mode === 'mere' && S.mere) mereFight(z);
  if (z.id === 'bottom' && L.mode === 'dark' && S.hearth) hearthFight(z);
  story6Zone(z);
}
// the First's Hearth's fight (combat's, ai.js SHADE_FORM): the four hearthstones (lit by a 1 s touch, true lamps of r 4;
// a Light-web takes a stone's pool while it holds, it.web), the named lamps of the Lost she freed (flags.lost6: pools of
// r 3, never snuffed, not interacts), the Shade's spot by the Gate ring. z.act6.shade = { stones, max, hp, form }
function hearthFight(z) {
  const H = z.L.spots.hearth, A = z.act6, F = G.hero.flags;
  const S = A.shade = { stones: [], niches: [], max: null, hp: null, form: 1 };
  for (const st of A.stones) {
    const it = { kind: 'hearthStone', i: st.i, x: st.x, z: st.z, r: 2.4, lightR: 4, lightR0: 4, prompt: 'hearthstone.light', mesh: st.mesh, lit: false, web: null };
    it.use = () => emit('hearthStone', it, z); it.snuff = () => light6(z, it, false); it.relight = () => light6(z, it, true);
    z.interact.push(it); S.stones.push(it);
  }
  for (const n of A.niches) S.niches.push({ kind: 'nameLamp', id: n.id, x: n.x, z: n.z, mesh: n.mesh, lightR: 3, lit: (F.lost6 || []).includes(n.id) });
  if (!F.shadeDown && MONSTERS.shade1) z.bossSpot = { kind: 'shade1', ...z.map.nearestFloor(H.ring.x, H.ring.z - 1.5, 3) };
}
on('hearthStone', (it, z) => {
  if (it.lit || G.mode !== 'play' || G.zone !== z) return;
  touch(1, it, it.mesh?.userData.fireY ?? 1.2, () => USE_DONE.hearthStone(z, it));
});
// the Black Mere's fight (combat's, ai.js KETOS): the three wreck lanterns (lit by a 1 s touch, true lamps of r 4; the ones
// she lit are kept in flags.wreck6 and burn again on a reset), the two ship's bells beside two of them (ai.js useBell), the
// Ketos's spot. z.act6.mere = { lamps, bells, cut, slams, searT, lure, head, stalks, bell }
function mereFight(z) {
  const S = z.L.spots, A = z.act6;
  const K = A.mere = { lamps: [], bells: [], cut: 0, slams: 0, searT: 0, lure: null, head: null, stalks: [], bell: null };
  for (const w of A.wrecks) {
    const it = { kind: 'wreckLantern', i: w.i, x: w.x, z: w.z, r: 2.4, lightR: 4, prompt: 'wreck.light', mesh: w.mesh, lit: false };
    it.use = () => emit('wreckLantern', it, z); it.snuff = () => light6(z, it, false); it.relight = () => light6(z, it, true);
    z.interact.push(it); K.lamps.push(it);
  }
  for (const b of A.bells) {
    const it = { kind: 'shipBell', i: b.i, lamp: S.bells?.[b.i]?.lamp ?? 0, x: b.x, z: b.z, r: 2.0, prompt: 'bell.ring', mesh: b.mesh };
    it.use = () => emit('shipBell', it, z);
    z.interact.push(it); K.bells.push(it);
  }
  if (!G.hero.flags.ketosDown && MONSTERS.ketos) z.bossSpot = { kind: 'ketos', x: S.mere.x, z: S.mere.z };
}
// the deep's echoes (after Act VI, once a day each; story.js 'echo'): the Ketos at the neck arch in the dry Mere (the Mere
// filled again, its three lanterns lit, its bells), the Shade at the warm Gate ring (its four stones lit, the named lamps as
// she earned them). Nothing of the story is touched: echo6Set lays the fight's things for the echo, echo6Clear takes them
// away when it is down or she leaves the fight (and on her next entry)
export function echo6Set(z, k) {
  const A = z?.act6; if (!A) return;
  if (k === 'ketos') {
    if (!A.mere) mereFight(z);
    for (const it of A.mere.lamps) light6(z, it, true);
    resetTide(z, { mere: 1.6 });
    A.echo = 'ketos';
  } else if (k === 'shade1') {
    if (!A.shade) hearthFight(z);
    Object.assign(A.shade, { max: null, hp: null, form: 1 });
    for (const it of A.shade.stones) light6(z, it, true);
    A.echo = 'shade';
  }
}
export function echo6Clear(z) {
  const A = z?.act6; if (!A?.echo) return;
  const drop = (kinds) => { for (let i = z.interact.length - 1; i >= 0; i--) if (kinds.includes(z.interact[i].kind)) z.interact.splice(i, 1); };
  if (A.echo === 'ketos') {
    for (const it of A.mere?.lamps || []) light6(z, it, false);
    drop(['wreckLantern', 'shipBell']); A.mere = null;
    if (G.zone === z) resetTide(z, {});
  } else if (A.echo === 'shade') {
    for (const it of A.shade?.stones || []) { removeLightPool('l6:hearthStone:' + it.i); it.mesh?.userData.setLit?.(true); }
    drop(['hearthStone']); A.shade = null;
  }
  A.echo = null;
}
// the echoes' places, after the act (once: the zone is cached)
function echoes6(z) {
  const F = G.hero.flags, S = z.L.spots;
  if (!F.act6 || z.interact.some((it) => it.kind === 'echo')) return;
  if (z.id === 'drained' && z.L.mode === 'dry' && S.arch) { const p = z.map.nearestFloor(S.arch.x + 2.6, S.arch.z, 3); echoAt(z, 'ketos', p.x, p.z); }
  if (z.id === 'bottom' && z.L.mode === 'lit' && S.hearth?.ring) { const r = S.hearth.ring, p = z.map.nearestFloor(r.x, r.z - 2.2, 3); echoAt(z, 'shade1', p.x, p.z); }
}
// a light of the act lit or dark (a wreck lantern, a hearthstone): its look and its pool, true lamp light that trembles
// (lampLightAt reads the lit interactable; lightAt the pool). Pools are the zone's while she is in it (act6Enter lays
// them again)
export function light6(z, it, on) {
  if (!it) return;
  it.lit = !!on; it.mesh?.userData.setLit?.(!!on);
  const tag = 'l6:' + it.kind + ':' + (it.i ?? it.id);
  // (a Light-web on a hearthstone: its pool to nothing while it holds, and no lamp light either, lampLightAt)
  if (it.lightR0 != null) it.lightR = it.web ? 0 : it.lightR0;
  if (!on || G.zone !== z || it.web) { removeLightPool(tag); return; }
  if (it.lightR && !getLightPool(tag)) addLightPool(it.x, it.z, it.lightR, Infinity, tag, { lamp: true, tremble: true, color: 0xffb060, intensity: 20 });
}
on('wreckLantern', (it, z) => {
  if (it.lit || G.mode !== 'play' || G.zone !== z) return;
  touch(1, it, it.mesh?.userData.fireY ?? 1.9, () => USE_DONE.wreckLantern(z, it), { at: it.mesh?.userData.flameAt ? { x: it.x, y: it.mesh.userData.fireY, z: it.z } : undefined });
});
// the place to wake in an Act VI zone, kept in the save as Act V's is (flags.cp6[zone]): the camp (the Rope; the Well's
// Foot), a lit hearth, a lit wreck lantern or lost light, the Heap's north gap while the Ketos is awake (its retry), the
// Well's Foot, the Stair's foot once the three black lamps are out and until the Shade is down (its retry). Each holds
// only while what it names does (and where the layout has it)
const LOST6 = ['galini', 'twins', 'kranea', 'psamathe'];
const CP6 = { camp: () => true, well: () => true, heap: (F) => !!F.ketosWake && !F.ketosDown, stair: (F) => !!(F.blackLamp0 && F.blackLamp1 && F.blackLamp2) && !F.shadeDown };
export function checkpoint6(z, key) {
  const S = z.L.spots, F = G.hero.flags, m = z.map, k = /^(hearth|wreck|lost)(\d)$/.exec(key || '');
  if (!key) return false;
  const ok = CP6[key] ? CP6[key](F) : k?.[1] === 'hearth' ? !!F['hearth6_' + k[2]] : k?.[1] === 'wreck' ? (F.wreck6 || []).includes(+k[2]) : k?.[1] === 'lost' ? !!F['lost' + k[2]] : false;
  if (!ok) return false;
  const at = (p, dz = 2) => (p ? m.nearestFloor(p.x, p.z + dz, 4) : null);
  const p = key === 'camp' ? at(S.camp) : key === 'well' ? (z.id === 'bottom' ? at(S.camp) : null) : key === 'heap' ? at(S.heap?.gap, 0) : key === 'stair' ? at(S.stair?.foot, 0)
    : k[1] === 'hearth' ? at(S.hearths?.find((h) => h.k === +k[2])) : k[1] === 'wreck' ? at(S.wreckLamps?.find((l) => l.i === +k[2])) : at(S.lost?.find((l) => l.id === LOST6[+k[2]])?.lamp);
  if (!p) return false;
  z.checkpoint = p; (F.cp6 ||= {})[z.id] = key;
  return true;
}
// on every entry: the atmosphere and ambient by the world's state (look's: a stand-in until theirs are in), the place to
// wake, then who and what is where. (The Black Water's clock, the Carried Fire and the shards are reset here by systems'
// calls: resetTide(z, { mere }), fireEnter(z), vaultEnter(z))
function act6Enter(z) {
  const F = G.hero.flags, lit = z.id === 'bottom' && !!F.herFire;
  setAtmosphere(ATMOS[lit ? 'bottomLit' : z.id] || ATMOS[z.id] || ATMOS.crypt);
  setAmbient(lit ? 'thaw' : z.id);
  openings6(z);
  // the place to wake, as the save keeps it (a Continue builds the zone again); the camp from the first arrival, and again
  // once the one kept no longer holds (the Heap's gap after the Ketos, the Stair's foot after the Shade)
  if (!checkpoint6(z, F.cp6?.[z.id])) checkpoint6(z, 'camp');
  // (systems: the black water's clock at low water and the Mere at 1.6 m while the Ketos lives; a fresh coal and the
  // build's fires as true light; no shards)
  resetTide(z, z.id === 'drained' && !F.ketosDown ? { mere: 1.6 } : {});
  fireEnter(z);
  vaultEnter(z);
  for (const it of z.act6?.mere?.lamps || []) light6(z, it, (F.wreck6 || []).includes(it.i));
  for (const it of z.act6?.shade?.stones || []) light6(z, it, it.lit);
  for (const n of z.act6?.shade?.niches || []) if (n.lit) { n.mesh?.userData.setLit?.(true); addLightPool(n.x, n.z, 3, Infinity, 'l6:nameLamp:' + n.id, { lamp: true, light: false, tremble: true }); }
  act6Presence(z);
}
// what the story has lit or moved, on every entry and as it moves (story's people6 joins it): in the act's zones; on the
// Light's Skerry (from act5Presence) the rope hole, once Tamarisk has told of it
export function act6Presence(z) {
  if (z?.id === 'farlight') { ropeHole(z); return; }
  if (!z?.act6) return;
  if (z.act6.echo && !(z.boss && !z.boss.dead && z.boss.echo)) echo6Clear(z);
  echoes6(z);
  people6(z);
  refreshEmit(z);
}
// the exit down: an interact on the rope hole's spot (gen6 ropeSpot), pushed once into the layout's exits too, so an
// arrival from the Drained Sea finds it (enterZone: by the exit back to where she came from). Its props are look's
function ropeHole(z) {
  const F = G.hero.flags, L = z.L;
  // (the coal at the tower's door, once Selna has said to take it: story.js 'coal6')
  const FL = L.spots.farLight, cw = !!F.selnaF6 && !F.coal6, cur = z.interact.find((i) => i.kind === 'coal6');
  if (cw && !cur && FL) { const p = z.map.nearestFloor(FL.x, FL.z + 3.4, 2); z.interact.push({ kind: 'coal6', x: p.x, z: p.z, r: 2.2, prompt: 'coal6.take', use: () => emit('coal6', z) }); }
  if (!cw && cur) z.interact.splice(z.interact.indexOf(cur), 1);
  if (!(F.tam6 || F.coal6) || L.exits.some((e) => e.to === 'drained')) return;
  const p = ropeSpot(L); if (!p) return;
  const e = { x: p.x, z: p.z, to: 'drained', label: 'exit.rope', locked: 'coal6', act6: true };
  L.exits.push(e);
  z.interact.push({ kind: 'exit', to: e.to, x: e.x, z: e.z, r: 2.4, prompt: e.label, locked: e.locked, use: () => takeExit(z, e) });
}
// per frame in an Act VI zone (the names' clock, the shadow-walls' thinning, the bells, the walks: systems' and story's)
function act6Tick(z, dt) {
  namesTick(z, dt);
  const b = z.boss, H = z.L.spots?.heap, pl = G.player;
  // (the Ketos wakes when the third of its shore's lanterns burns, the hero inside the Heap: flags.wreck6, story.js)
  if (b && b.kind === 'ketos' && b.holdWake === true && H && pl && !pl.dead && (G.hero.flags.wreck6 || []).length >= 3 && Math.hypot(pl.x - H.x, pl.z - H.z) < 17) ketosWakes(z, b);
  const HH = z.L.spots?.hearth;
  if (b && b.def?.legKey === 'shade' && b.holdWake === true && HH && pl && !pl.dead && Math.hypot(pl.x - HH.x, pl.z - HH.z) < 12) { checkpoint6(z, 'stair'); emit('shadeWake', b); }
}
// she is inside the Heap: its gaps shut behind her (openings6), the Heap's north gap her place to wake while it lives,
// and the story's cine (story.js, 'ketosWake'); ai.js raises it when the cine's 3 s are over
function ketosWakes(z, b) {
  const F = G.hero.flags;
  F.ketosWake = true; b.holdWake = 'cine';
  openings6(z); checkpoint6(z, 'heap');
  emit('ketosWake', b);
  writeSave();
}

// ---------- scripted walks and fades (npc() has no feet of its own) ----------
const WALKS = [], FADES = [];
// straight to (x, z) at speed m/s, facing the way, the walk (or the run) playing; done() on arrival
export function walkTo(a, x, z, speed = 1.4, done) {
  if (!a) return null;
  stopWalk(a);
  const w = { a, x, z, speed, done };
  a.stillAt = a.still; a.still = true; a.walking = w;
  WALKS.push(w);
  const run = speed > 3;
  a.avatar?.play(run ? 'Jog_Fwd_Loop' : 'Walk_Loop', clamp(speed / (run ? 3.9 : 1.45), 0.5, 2), { loop: true, fade: 0.2 });
  return w;
}
export function stopWalk(a) {
  const i = WALKS.findIndex((w) => w.a === a); if (i < 0) return;
  WALKS.splice(i, 1); a.walking = null; a.still = a.stillAt; a.avatar?.anim.stop?.(0.25);
}
function tickWalks(dt) {
  for (let i = WALKS.length - 1; i >= 0; i--) {
    const w = WALKS[i], a = w.a;
    if (a.removed) { WALKS.splice(i, 1); continue; }
    const dx = w.x - a.x, dz = w.z - a.z, d = Math.hypot(dx, dz), step = w.speed * dt;
    if (d > 0.05) a.home = a.rot = Math.atan2(dx, dz);
    if (d <= step) { a.x = w.x; a.z = w.z; } else { a.x += (dx / d) * step; a.z += (dz / d) * step; }
    if (a.it) { a.it.x = a.x; a.it.z = a.z; }
    if (d <= step) { WALKS.splice(i, 1); a.walking = null; a.still = a.stillAt; a.avatar?.anim.stop?.(0.25); w.done?.(); }
  }
}
// someone leaves the scene: fades out over dur seconds, then is gone from the zone
export function vanish(z, a, dur = 1.5, done) {
  if (!a?.avatar) { done?.(); return; }
  const mats = a.avatar.model.mats || [a.avatar.mat];
  for (const m of mats) { m.transparent = true; m.depthWrite = false; }
  FADES.push({ z, a, t: 0, dur, done, mats, o0: mats.map((m) => m.opacity ?? 1) });
}
function tickFades(dt) {
  for (let i = FADES.length - 1; i >= 0; i--) {
    const f = FADES[i], a = f.a; f.t += dt;
    if (!a.avatar) { FADES.splice(i, 1); continue; }
    const k = 1 - clamp(f.t / f.dur, 0, 1);
    f.mats.forEach((m, j) => { m.opacity = f.o0[j] * k; });
    // the released are no longer in the zone's actors: keep them moving
    if (a.loose) { a.avatar.group.position.set(a.x, 0, a.z); a.avatar.update(dt, { speed: 0 }); }
    if (f.t >= f.dur) {
      FADES.splice(i, 1);
      const j = f.z.actors.indexOf(a); if (j >= 0) f.z.actors.splice(j, 1);
      if (a.it) { const q = f.z.interact.indexOf(a.it); if (q >= 0) f.z.interact.splice(q, 1); }
      a.remove(); f.done?.();
    }
  }
}

// ---------- per frame (boot.js, with the packs): walks, fades, the bellows, the heat, the flues' glow, Karthax's arrival;
// Act V's boats on the tide and the Farthest Light's gusts ----------
// the Forge's place to wake by the Anvil: the Great Stair, 6 m past its last bridge (~23 m out, outside the arena)
function forgeCheckpoint(z) { const b = z.L.bridges?.find((q) => q.stair); if (!b) return; const s = Math.sign(b.x - z.L.boss.x) || 1; z.checkpoint = z.map.nearestFloor(b.x + s * 6, b.z, 4); }
const _fg = [0, 0, 0];
export function updateAct(dt) {
  tickWalks(dt); tickFades(dt);
  const z = G.zone, pl = G.player;
  if (z && pl) gnTick(z, dt);
  if (z?.act5 && pl) { act5Tick(z, dt); return; }
  if (z?.act6 && pl) { act6Tick(z, dt); return; }
  if (z?.act7 && pl) { act7Tick(z, dt); return; }
  if (z?.act8 && pl) { act8Tick(z, dt); return; }
  if (z?.act9 && pl) { act9Tick(z, dt); return; }
  if (z?.act10 && pl) { act10Tick(z, dt); return; }
  if (z?.act11 && pl) { act11Tick(z, dt); return; }
  if (z?.act12 && pl) { act12Tick(z, dt); return; }
  if (!z?.act4 || !pl) return;
  const F = G.hero.flags;
  if (z.id === 'ashfield') {
    const w = z.L.spots.camp2;
    if (w && Math.hypot(w.x - pl.x, w.z - pl.z) < 7) discoverWp2();
    return;
  }
  if (z.run) updateRun(z, dt);
  // the heat eases toward its stage
  if (z.heatTo != null) {
    const to = z.heatTo, from = z.heatK ?? 0, step = dt / 2.5;
    let k = Math.abs(to - from) <= step ? to : from + Math.sign(to - from) * step;
    if (to < 0 && k <= 0) k = to; // banked to cold in one step: the crust closes
    z.heatK = k; if (k === to) z.heatTo = null;
    setHeat(k);
  }
  // the galleries' grates glow with each inhale and flare as the fire goes down
  _fg.fill(0);
  for (const f of flues() || []) if (f.gallery != null && f.gallery < 3) _fg[f.gallery] = Math.max(_fg[f.gallery], f.st === 'inhale' ? 1 - f.t / BREATH.inhale : f.st === 'fire' ? 1.2 * (f.t / BREATH.fire) : 0);
  for (let g = 0; g < 3; g++) setFlueGlow(g, _fg[g]);
  // Karthax waits in the slag until the hero comes up to the Anvil (story.js plays his arrival)
  const b = z.boss;
  if (b && b.kind === 'karthax' && b.holdWake && !z.karthaxArrived && !b.dead && Math.hypot(b.x - pl.x, b.z - pl.z) < 13.5) { z.karthaxArrived = true; emit('karthaxArrive', z, b); }
  // come up to the Anvil, she wakes on the Great Stair from now on, not back through the galleries (act4Enter keeps it)
  const AN = z.L.boss;
  if (AN && !z.checkpoint && F.plug && !F.crownUnmade && Math.hypot(pl.x - AN.x, pl.z - AN.z) < AN.r + 8) { F.anvilWake = true; forgeCheckpoint(z); }
  // Isarn's lantern walks toward the Ash King in his last fire, a 6 m light, and stops 3 m short (it keeps up with him)
  const I = z.isarnWalk;
  if (I && I.a && !I.a.removed) {
    const t0 = b && !b.dead ? b : null;
    if (t0) {
      const d = Math.hypot(t0.x - I.a.x, t0.z - I.a.z);
      if (d > 3.1 && !I.a.walking) { const s = Math.min(2.0 * dt, d - 3.0); I.a.x += ((t0.x - I.a.x) / d) * s; I.a.z += ((t0.z - I.a.z) / d) * s; I.a.home = I.a.rot = angleTo(I.a.x, I.a.z, t0.x, t0.z); if (!I.moving) { I.moving = true; I.a.avatar?.play('Walk_Loop', 0.8, { loop: true, fade: 0.3 }); } }
      else if (I.moving) { I.moving = false; I.a.avatar?.anim.stop?.(0.3); }
      if (I.a.it) { I.a.it.x = I.a.x; I.a.it.z = I.a.z; }
    }
    if (I.pool) { I.pool.x = I.a.x; I.pool.z = I.a.z; }
  }
}

// the Forge's music breathes with the flues near her (audio.js: an inhale swell, then the roar with the anvil)
on('flueInhale', (f) => { const pl = G.player; if (pl && Math.hypot(f.x - pl.x, f.z - pl.z) < 32) Audio.mood({ breath: 1 }); });
on('flueRoar', (f) => { const pl = G.player; if (pl && Math.hypot(f.x - pl.x, f.z - pl.z) < 32) Audio.mood({ roar: 1 }); });

// ---------- Whitecliff's fires ----------
// its own beacon (gone north in the Ember Cradle from q17 until the new fire, which burns white-gold), the far fires that
// answered it (dark in the Night Without Fires, then lit again by hand, with a fourth far to the north), the torches the
// village carries while its beacon is cold, and Isarn's staff planted by the beacon once the new fire burns
export function townFires(z) {
  if (z?.id !== 'town') return;
  const h = G.hero, F = h.flags;
  z.town ||= { far: [] };
  setBeacon(z, !F.fireTaken || !!F.newFire);
  // (the fourth fire goes out when the coast calls, and is lit again with the sea; the Saltborn's lights answer then; the
  // six peaks once Act VI is done, lit one by one in its home cine and every night after)
  const sea = !!F.seaLit, night = F.crownUnmade && !F.newFire, peaks = (h.act6 ?? -1) >= 0;
  const lit = [h.act1 >= 0 || h.quest >= 5, (h.act2 ?? -1) >= 0 || h.quest >= 10, (h.act3 ?? -1) >= 0 || h.quest >= 16, !!F.newFire && !(F.coastCall && !sea), sea, sea, sea, peaks, peaks, peaks, peaks, peaks, peaks];
  FAR_BEACONS.forEach((_, i) => setFar(z, i, lit[i] && !night));
  // (Act VI: the Saltborn's lights hold their flash from the call below the ice until her fire burns)
  const hold = !!F.call6 && !F.herFire;
  for (let i = 4; i <= 6; i++) { const s = z.town.far[i]?.spr; if (s) s.userData.flash = hold ? 0 : 12; }
  townTorches(z, !!F.fireTaken && !F.newFire);
  townPresence(z);
  town6(z);
  town7(z);
}
const liveLights = (key) => [...R.sources].filter((s) => s.key === key);
// one far fire: its light (none on a peak), its glow over the treeline and its flames (kept with the zone and shown on
// every entry)
export function setFar(z, i, on) {
  const T = z.town ||= { far: [] }, L = z.L, b = L.beacon, F0 = FAR_BEACONS[i], cur = T.far[i], here = G.zone === z;
  if (!!cur === !!on || !F0) return cur;
  const drop = (list, x) => { const k = list.indexOf(x); if (k >= 0) list.splice(k, 1); };
  if (on) {
    const far = { x: b.x + F0.dx, y: F0.y, z: b.z + F0.dz }, key = 'far' + i;
    const light = F0.peak ? null : { x: far.x, y: far.y, z: far.z, color: F0.color ?? 0xff8a30, intensity: 200, range: 60, flicker: 0.3, key };
    const em = { x: far.x, y: far.y - 2, z: far.z, type: 'beacon', s: F0.sea ? 0.7 : 1.2, key }, spr = farFire(far, F0.color, { flash: F0.sea ? 12 : 0 });
    if (light) L.lights.push(light);
    z.extra.push(spr); z.emit4.push(em);
    if (here) { if (light) addLight(light); R.scene.add(spr); }
    T.far[i] = { light, spr, em, far };
  } else {
    if (cur.light) drop(L.lights, cur.light);
    drop(z.extra, cur.spr); drop(z.emit4, cur.em);
    if (here) { if (cur.light) for (const s of liveLights(cur.light.key)) removeLight(s); R.scene.remove(cur.spr); }
    T.far[i] = null;
  }
  refreshEmit(z);
  return T.far[i];
}
// the village's own beacon: its fire and light, or a cold bowl of grey ash
export function setBeacon(z, on) {
  const T = z.town ||= { far: [] }, L = z.L, b = L.beacon, here = G.zone === z;
  T.light ||= L.lights.find((l) => l.fx === 'beacon');
  T.em ||= z.lvl.emitters.find((e) => e.type === 'beacon');
  if (T.light) { T.light.key = 'beacon'; T.light.color = G.hero.flags.newFire ? 0xffe2a8 : 0xff8a30; }
  if (T.beaconOn === on) return;
  T.beaconOn = on;
  const has = (list, x) => list.includes(x), drop = (list, x) => { const i = list.indexOf(x); if (i >= 0) list.splice(i, 1); };
  if (T.light) { if (on && !has(L.lights, T.light)) L.lights.push(T.light); if (!on) drop(L.lights, T.light); }
  if (T.em) { if (on && !has(z.lvl.emitters, T.em)) z.lvl.emitters.push(T.em); if (!on) drop(z.lvl.emitters, T.em); }
  if (here) { for (const s of liveLights('beacon')) removeLight(s); if (on && T.light) addLight(T.light); }
  if (!T.cap) { T.cap = new THREE.Mesh(new THREE.CylinderGeometry(1.17, 1.12, 0.16, 12), new THREE.MeshLambertMaterial({ color: 0x2c2926 })); T.cap.position.set(b.x, 9.05, b.z); }
  showExtra(z, T.cap, !on);
  refreshEmit(z);
}
// while the beacon is cold the village holds torches (and Elianthe with them)
function townTorches(z, on) {
  const T = z.town; if (T.torches === on) return;
  T.torches = on;
  // (each light is keyed by its holder: the actors' order shifts as people come and go)
  z.actors.forEach((a) => {
    if (a.npc !== 'villager' && a.npc !== 'healer') return;
    const key = 'torch' + a.id, av = a.avatar; if (!av) return;
    for (const l of z.L.lights.filter((x) => x.key === key)) z.L.lights.splice(z.L.lights.indexOf(l), 1);
    if (G.zone === z) for (const s of liveLights(key)) removeLight(s);
    if (on) {
      const h = av.hold('R', 'club', { wood: 0x3a2a1a });
      if (h) { const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex('dot'), color: 0xffa040, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); fl.position.set(0, (h.tip ?? 0.6) + 0.08, 0); fl.scale.setScalar(0.5 / (h.mesh.scale.x || 1)); h.mesh.add(fl); }
      av.play('torch', 1);
      const l = { x: a.x + Math.sin(a.rot) * 0.3, y: 2.2, z: a.z + Math.cos(a.rot) * 0.3, color: 0xffa050, intensity: 10, range: 8, flicker: 0.35, key };
      z.L.lights.push(l); if (G.zone === z) addLight(l);
    } else { av.hold('R', null); av.anim.stop?.(0.3); }
  });
}
// who is at the beacon: Isarn until the fire leaves with him; his staff once the new fire burns; the beacon to light in q22
export function townPresence(z) {
  const F = G.hero.flags, T = z.town, b = z.L.beacon, w = z.townNpc?.wayfarer, here = G.zone === z;
  if (w && !w.leaving) {
    const on = !F.fireTaken, inA = z.actors.includes(w.a);
    if (on && !inA) { z.actors.push(w.a); z.interact.push(w.it); if (here) R.scene.add(w.a.avatar.group); }
    if (!on && inA) { z.actors.splice(z.actors.indexOf(w.a), 1); const i = z.interact.indexOf(w.it); if (i >= 0) z.interact.splice(i, 1); R.scene.remove(w.a.avatar.group); }
  }
  const s = z.L.spots.npcs.wayfarer;
  if (F.newFire && !T.staff) {
    T.staff = put(z, act4Prop('staff'), s.x, s.z, 0.4); if (here) R.scene.add(T.staff);
    T.staff.userData.setLantern?.('dark');
    z.interact.push({ kind: 'staff', x: s.x, z: s.z, r: 2.4, prompt: 'staff.touch', use: () => emit('staff') });
  }
  const want = G.hero.quest === 22 && !!F.crownUnmade && !F.newFire, cur = z.interact.find((i) => i.kind === 'beacon');
  if (want && !cur) z.interact.push({ kind: 'beacon', x: s.x + 1.2, z: s.z - 0.8, r: 3, prompt: 'beacon.light', use: () => emit('lightBeacon', z) });
  if (!want && cur) z.interact.splice(z.interact.indexOf(cur), 1);
  // Act V: Alkyone at the beacon (q24), a coal to take from it once the fourth fire has gone out, the child after the carving
  const cw = !!F.coastCall && !!F.cradle && !F.coal, coal = z.interact.find((i) => i.kind === 'coal');
  if (cw && !coal) { const p = z.map.nearestFloor(b.x - 1.2, b.z + 4.4, 2); z.interact.push({ kind: 'coal', x: p.x, z: p.z, r: 2.2, prompt: 'coal.take', use: () => emit('coal', z) }); }
  if (!cw && coal) z.interact.splice(z.interact.indexOf(coal), 1);
  people5(z);
}

// ---------- town portal ----------
let portalObj = null;
export function spawnTownPortal(z) {
  if (portalObj) { R.scene.remove(portalObj.mesh); portalObj = null; }
  const w = z.L.spots.waypoint, x = w.x - 3.2, zz = w.z;
  const mesh = new THREE.Group();
  const ring1 = propMesh('portal'); mesh.add(ring1);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(0.85, 24), new THREE.MeshBasicMaterial({ color: 0x3a80ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
  disc.position.y = 1.25; mesh.add(disc);
  mesh.position.set(x, 0, zz);
  R.scene.add(mesh);
  portalObj = { mesh, x, z: zz };
  z.extra.push(mesh);
  z.interact = z.interact.filter((i) => i.kind !== 'portal');
  // (the portal opens the waypoint list like the stone beside it, with the way back first: tapping either never sends her
  // off without a choice)
  const back = () => { const P0 = G.portal; if (!P0) return; G.portal = null; z.interact = z.interact.filter((i) => i.kind !== 'portal'); R.scene.remove(mesh); z.extra.splice(z.extra.indexOf(mesh), 1); emit('travel', P0.zone, { at: { x: P0.x, z: P0.z }, portal: true }); };
  z.interact.push({ kind: 'portal', x, z: zz, r: 2, prompt: 'wp.title', back, use: () => emit('openPanel', 'waypoints') });
  addLight({ x, y: 1.3, z: zz, color: 0x4a90ff, intensity: 16, range: 8, flicker: 0.2 });
}
export function updatePortalFx(dt) {
  if (portalObj && G.zone?.id === 'town') { portalObj.mesh.children[1].rotation.z += dt; if (Math.random() < 0.5) P({ x: portalObj.x + rand.range(-0.6, 0.6), y: 1.25 + rand.range(-0.8, 0.8), z: portalObj.z, vy: 0.4, life: 0.6, size: 0.12, size1: 0.02, color: 0x90c0ff }); }
  if (G.zone?.wpDisc) G.zone.wpDisc.rotation.z += dt * 0.3;
  if (G.zone?.wpDisc2) G.zone.wpDisc2.rotation.z += dt * 0.3;
}
// ---------- Act VII: the Meltwaters and the Hanging Lake (docs/act7-contract.md) ----------
// What the world is: thawMode() ('spate' until the act is done, then 'green') and tarnMode() ('full' until the lake is let
// down, then 'let'), each built again from its seed when it changes (enterZone). The water's own level is never a saved
// layout: it is read from the flags on every entry (raceLevel) and moved as a weir turns or a winch runs free (raceTo).
// z.act7 keeps what the story turns and lights: { weirs, winches, levers, lookouts, hearth } (their interacts; their
// props are build7.js's, as they land).
export const thawMode = () => (G.hero.flags.act7 ? 'green' : 'spate');
export const tarnMode = () => (G.hero.flags.lakeLet ? 'let' : 'full');
export const weirs7 = (F = G.hero.flags) => [1, 2, 3].filter((i) => F['weir' + i]).length;
export const winches7 = (F = G.hero.flags) => [1, 2, 3].filter((i) => F['winch' + i]).length;
// the Race's level (m) in the Meltwaters, a step down for each weir; the lake's in the Hanging Lake: full, down to 0.6
// once Kelados rests, 0.3 once it is let down
export function raceLevel(id, F = G.hero.flags) {
  if (id === 'thaw') return F.act7 ? 0.3 : Math.round((1.2 - 0.3 * weirs7(F)) * 100) / 100;
  if (id === 'tarn') return F.lakeLet ? 0.3 : F.keladosRest ? 0.6 : 1.2;
  return 0;
}
// the snow that is left in the Meltwaters, for the ground's blend (build.js setThaw): it draws back with each weir
const THAW_K = [0.45, 0.32, 0.2, 0.1];   // (lowered from the design's 0.65 / 0.45 / 0.3 / 0.15: at 0.65 the meadow read as a snowfield, stage A's look)
export const thawK = (F = G.hero.flags) => (F.act7 ? 0.05 : THAW_K[weirs7(F)]);
// the water moved to its level now, at 0.3 m/s (a weir turned, the lake let down): tide.js mereTick steps it
export function raceTo(z, h = raceLevel(z.id)) { if (z?.tide) z.tide.mere = { h, rate: 0.3 }; if (z?.id === 'thaw') setThaw(thawK()); Audio.mood({ race: clamp((h - 0.3) / 0.9, 0, 1) }); }
// before the build: the melt's water for the sea's material (sea.js: SEA_MELT, safeSeaM on a phone)
function act7Layout(id, L) { L.melt = true; }
function act7Zone(z) {
  const L = z.L, S = L.spots;
  // (water, and no Cold: the tide dial, the wash-out, swimmers and packs dormant by the water are z.water's)
  z.water = true; z.cells = true;
  const A = z.act7 = { weirs: [], winches: [], levers: [], lookouts: [], hearth: null, figs: {} };
  const turn = (list, flag, kind, prompt, out) => { for (const w of list || []) { const st = w.stand || w; const it = { kind, k: w.k, x: w.x, z: w.z, r: 2.4, prompt, spot: w, used: !!G.hero.flags[flag + w.k], use: () => { if (!NET.h.useOp?.(it)) emit(kind, it, z); } }; out.push(it); z.interact.push(it); } };
  turn(S.weirs, 'weir', 'weir7', 'weir.turn', A.weirs);
  turn(S.winches, 'winch', 'winch7', 'winch.thaw', A.winches);
  for (const lv of S.levers || []) { const it = { kind: 'lever7', k: lv.k, x: lv.x, z: lv.z, r: 2.2, prompt: 'lever.pull', spot: lv, used: true, use: () => emit('lever7', it, z) }; A.levers.push(it); z.interact.push(it); }
  for (const lo of S.lookouts || []) { const h = lo.hearth || lo; const it = { kind: 'lookHearth', k: lo.k, x: h.x, z: h.z, r: 2.4, prompt: 'look.light', spot: lo, used: true, use: () => emit('lookHearth', it, z) }; A.lookouts.push(it); z.interact.push(it); }
  // the arena's own hearth (the Den's, the Dam's): lit from the start, the Call made at it; it flares once in the fight
  // (game/fires7.js)
  const AH = S.callHearth || S.hearth;
  if (AH) { const it = { kind: 'callFire', k: 'arena', x: AH.x, z: AH.z, r: 2.4, prompt: 'call.prompt', spot: AH, arena: true, used: false }; A.hearth = it; z.interact.push(it); }
  // Halda at the camp (the boot smith), once she has gone up ahead of the hero
  const N = S.npcs?.halda;
  if (N) { const a = spawnNpc('smith', N.x, N.z, N.rot || 0); a.home = N.rot || 0; z.actors.push(a); A.halda = a; z.interact.push({ kind: 'npc', npc: 'smith', actor: a, x: N.x, z: N.z, r: 2.4, prompt: 'talk', use: () => emit('talk', 'smith', a) }); }
  // the two who are not killed (ai.js KALLISTO, KELADOS): the Den's bowl and the Dam's seat, until each rests
  const F7 = G.hero.flags;
  if (z.id === 'thaw' && S.arena && !F7.kallistoRest) z.bossSpot = { kind: 'kallisto', ...(z.map.nearestFloor(S.arena.x, S.arena.z, 4) || S.arena) };
  if (z.id === 'tarn' && S.seat && !F7.keladosRest) z.bossSpot = { kind: 'kelados', ...(z.map.nearestFloor(S.seat.x, S.seat.z, 4) || S.seat) };
}
// on every entry: the day's sky (ZONES' atmos row, set by enterZone), the snow that is left, the water at its level from
// the flags, the clock at low water; then what the flags have turned
function act7Enter(z) {
  const F = G.hero.flags;
  setThaw(z.id === 'thaw' ? thawK(F) : 0, true);
  // (the theme after the act, and how high the water runs under it: audio.js mood race, 0-1)
  if (z.mode === 'green' || z.mode === 'let') Audio.music(z.id + 'Green');
  Audio.mood({ race: clamp((raceLevel(z.id, F) - 0.3) / 0.9, 0, 1) });
  resetTide(z, { mere: raceLevel(z.id, F) });
  // (the chutes, armed on every entry, and the sluices: forge.js; no shards from an older visit)
  startFlues(z.L.flues); vaultEnter(z);
  // (the place to wake: the camp, until the act's own checkpoints, flags.cp7)
  const c = z.L.spots.camp; if (c) z.checkpoint = z.map.nearestFloor(c.x, c.z, 3);
  dress7(z);
  echoes7(z);
  firesEnter(z);
  sunEnter(z);   // Sun and Shade: the clouds for this difficulty on the zone's clock, z.sunT (sun7.js)
  act7Presence(z);
}
export function act7Presence(z) {
  const F = G.hero.flags, A = z?.act7; if (!A) return;
  for (const it of A.weirs) it.used = !!F['weir' + it.k];
  for (const it of A.winches) it.used = !!F['winch' + it.k];
  people7(z);
  refreshEmit(z);
}
// where Halda stands in an Act VII zone, by the flags (null: not here). The Meltwaters: her camp, the Den's rim once the
// three weirs are open, gone up ahead once the lake is seen. The Hanging Lake: her camp, the Dam's rim once the Sleeper
// wakes, the great wheel once he rests, home once the lake is let down (docs/act7-contract.md, act7Presence)
export function haldaSpot7(z, F = G.hero.flags) {
  const S = z.L.spots, N = S.npcs?.halda, at = (p, rot) => { const f = z.map.nearestFloor(p.x, p.z, 3) || p; return { x: f.x, z: f.z, rot: rot ?? p.rot ?? 0 }; };
  if (z.id === 'thaw') return F.tarnSeen || F.lakeLet ? null : weirs7(F) >= 3 && S.haldaRim ? at(S.haldaRim) : N ? at(N) : null;
  if (z.id === 'tarn') return F.lakeLet ? null : F.keladosRest && S.wheel ? at({ x: S.wheel.x + 2.4, z: S.wheel.z + 1.8 }, Math.PI * 1.25) : F.keladosWake && S.haldaRim ? at(S.haldaRim) : N ? at(N) : null;
  return null;
}
// who is where in an Act VII zone, on every entry and as the story moves (story.js): Halda by the flags (never moved
// under a scene that walks her: A.haldaScene), the great wheel offered once the Sleeper rests, a lookout at each hut
// until the six have come down (firesAll)
export function people7(z) {
  const F = G.hero.flags, A = z?.act7; if (!A) return;
  const here = G.zone === z, a = A.halda;
  if (a && !a.walking && !A.haldaScene) {
    const w = haldaSpot7(z, F), it = (A.haldaIt ||= z.interact.find((i) => i.actor === a)), inA = z.actors.includes(a);
    if (w) {
      if (!inA) { z.actors.push(a); if (it && !z.interact.includes(it)) z.interact.push(it); if (here && a.avatar) R.scene.add(a.avatar.group); }
      if (Math.hypot(a.x - w.x, a.z - w.z) > 0.6) { a.x = w.x; a.z = w.z; a.home = a.rot = w.rot; }
      if (it) { it.x = a.x; it.z = a.z; }
    } else if (inA) {
      z.actors.splice(z.actors.indexOf(a), 1); const i = z.interact.indexOf(it); if (i >= 0) z.interact.splice(i, 1);
      if (a.avatar) R.scene.remove(a.avatar.group);
    }
  }
  const wh = z.L.spots.wheel, cur = z.interact.find((i) => i.kind === 'sluice7'), want = z.id === 'tarn' && !!wh && !!F.keladosRest && !F.lakeLet;
  if (want && !cur) { const it = { kind: 'sluice7', x: wh.x, z: wh.z, r: 2.8, prompt: 'sluice.open', spot: wh, mesh: z.lvl?.act7?.wheel || null, use: () => emit('sluice7', it, z) }; z.interact.push(it); }
  if (!want && cur) z.interact.splice(z.interact.indexOf(cur), 1);
  const K = (A.keepers ||= {});
  for (const lo of z.L.spots.lookouts || []) {
    const kp = lo.keeper, n = K[lo.k]; if (!kp) continue;
    if (F.firesAll) { if (n && z.actors.includes(n.a)) { z.actors.splice(z.actors.indexOf(n.a), 1); const i = z.interact.indexOf(n.it); if (i >= 0) z.interact.splice(i, 1); if (n.a.avatar) R.scene.remove(n.a.avatar.group); } continue; }
    if (n) { if (!z.actors.includes(n.a)) { z.actors.push(n.a); z.interact.push(n.it); if (here && n.a.avatar) R.scene.add(n.a.avatar.group); } continue; }
    const f = z.map.nearestFloor(kp.x, kp.z, 2) || kp, h = lo.hearth || lo, rot = Math.atan2(h.x - f.x, h.z - f.z);
    let b; try { b = spawnNpc('villager', f.x, f.z, rot); } catch (e) { continue; }
    b.home = rot; b.bark = lo.k; b.look7 = lo.k; b.still = true;
    const it = { kind: 'npc', npc: 'lookout', actor: b, x: f.x, z: f.z, r: 2.2, prompt: 'talk', use: () => emit('talk', 'lookout', b) };
    b.it = it; z.actors.push(b); z.interact.push(it); if (!here && b.avatar) R.scene.remove(b.avatar.group);
    K[lo.k] = { a: b, it };
  }
}
// Whitecliff in Act VII (story.js): Halda at Isarn's staff from the call until she has given her word; up the mountain
// from then until the lake is let down, her anvil an interact meanwhile (anvil7); the staff's lantern awake once it is
// woken (lanternWake); the six lookouts come down in their turn (firesAll). Never a street, a house or a field wet: the
// town's only water is the sound of its stream (docs/act7-design.md, water with care)
export function town7(z) {
  if (z?.id !== 'town' || !z.townNpc) return;
  const F = G.hero.flags, N = z.L.spots.npcs, w = z.townNpc.smith, here = G.zone === z, s = N.wayfarer, b = z.L.beacon;
  if (w && !w.a.walking && !w.scene7) {
    const away = !!F.haldaOut && !F.lakeLet, inA = z.actors.includes(w.a);
    if (!away && !inA) { z.actors.push(w.a); z.interact.push(w.it); if (here && w.a.avatar) R.scene.add(w.a.avatar.group); }
    if (away && inA) { z.actors.splice(z.actors.indexOf(w.a), 1); const i = z.interact.indexOf(w.it); if (i >= 0) z.interact.splice(i, 1); if (w.a.avatar) R.scene.remove(w.a.avatar.group); }
    const at = F.call7 && !F.haldaOut ? { ...(z.map.nearestFloor(s.x + 1.8, s.z - 0.8, 2) || s), r: Math.PI * 0.85 } : { x: N.smith.x, z: N.smith.z, r: N.smith.r };
    if (!away && Math.hypot(w.a.x - at.x, w.a.z - at.z) > 0.4) { w.a.x = at.x; w.a.z = at.z; w.a.home = w.a.rot = at.r; w.it.x = at.x; w.it.z = at.z; }
  }
  const an = z.interact.find((i) => i.kind === 'anvil7'), wantAn = !!F.haldaOut && !F.lakeLet;
  if (wantAn && !an) { const it = { kind: 'anvil7', x: N.smith.x, z: N.smith.z, r: 2.4, prompt: 'anvil.use', use: () => emit('anvil7', it, z) }; z.interact.push(it); }
  if (!wantAn && an) z.interact.splice(z.interact.indexOf(an), 1);
  if (F.lanternWake && z.town?.staff) z.town.staff.userData.setLantern?.('awake');
  stream7(z);
  const T = (z.town ||= { far: [] });
  if (F.firesAll && !T.keepers7) {
    T.keepers7 = [];
    for (let i = 0; i < 6; i++) {
      const f = z.map.nearestFloor(b.x - 5 + i * 2, b.z + 7.5 + (i % 2) * 1.2, 2); if (!f) continue;
      let a; try { a = spawnNpc('villager', f.x, f.z, Math.PI); } catch (e) { continue; }
      a.home = Math.PI; a.bark = i; a.look7 = i + 1;
      const it = { kind: 'npc', npc: 'lookout', actor: a, x: f.x, z: f.z, r: 2, prompt: 'talk', use: () => emit('talk', 'lookout', a) };
      z.actors.push(a); z.interact.push(it); if (!here && a.avatar) R.scene.remove(a.avatar.group);
      T.keepers7.push({ a, it });
    }
  }
}
// Whitecliff's stream below the south wall (decisions rule 8: all the town sees of the thaw is its stream, brown and loud
// while the snow comes down, clear and low once the lake is let): a strip of water over the cells nobody walks, from the
// call on; the road crosses it dry. Its sound is the story's
const STREAM7 = { brown: 0x6b5236, clear: 0x3f8590, z0: 65.2, z1: 67.4 };
function stream7(z) {
  const F = G.hero.flags; if (z?.id !== 'town' || !F.call7) return;
  const T = (z.town ||= { far: [] }), L = z.L;
  if (!T.stream7) {
    const pos = [], w = L.w;
    for (let x = 0; x < w; x++) {
      const zc = Math.floor((STREAM7.z0 + STREAM7.z1) / 2); if (L.cells[zc * w + x]) continue;
      // (its banks wander a little, the same curve on both vertices of a cell's edge, so it reads as one water; wound up)
      const wa = (u) => STREAM7.z0 + Math.sin(u * 0.37) * 0.5 + Math.sin(u * 1.3) * 0.12, wb = (u) => STREAM7.z1 + Math.sin(u * 0.37) * 0.5 - Math.sin(u * 0.9) * 0.15;
      pos.push(x, 0, wa(x), x + 1, 0, wb(x + 1), x + 1, 0, wa(x + 1), x, 0, wa(x), x, 0, wb(x), x + 1, 0, wb(x + 1));
    }
    if (!pos.length) return;
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    const mat = new THREE.MeshLambertMaterial({ color: STREAM7.brown, emissive: 0x140e08, transparent: true, opacity: 0.84, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
    const m = new THREE.Mesh(geo, mat); m.position.y = 0.06; m.renderOrder = 1; m.name = 'stream7';
    T.stream7 = m; z.extra.push(m); if (G.zone === z) R.scene.add(m);
  }
  T.stream7.material.color.set(F.lakeLet ? STREAM7.clear : STREAM7.brown);
  T.stream7.material.opacity = F.lakeLet ? 0.72 : 0.84;
  // the apple tree by Isarn's staff: there from the call on, bare; in blossom once the lake is let down (d.halda7.h1)
  if (!T.apple7) {
    const s = L.spots.npcs?.wayfarer; if (!s) return;
    const at = z.map.nearestFloor(s.x - 1.8, s.z - 1.0, 1.5) || { x: s.x - 1.8, z: s.z - 1.0 };
    const m = T.apple7 = act7Prop('appleTree'); m.position.set(at.x, 0, at.z); m.rotation.y = 0.7; m.name = 'apple7';
    z.extra.push(m); if (G.zone === z) R.scene.add(m);
  }
  T.apple7.userData.setBloom?.(F.lakeLet ? 1 : 0);
}
// the goat track at the Pass's camp: the way up to the Meltwaters, an interact on cells that are already walkable (no
// older layout changes), pushed once into the layout's exits too so an arrival from above finds it; locked until Halda
// has gone up (haldaOut)
// ---------- Act VIII (docs/act8-design.md) ----------
// the old South Road at Whitecliff's east wall: the way down to the Tindergrass, at the end of the lane the town's layout
// cuts through the palisade (gen.js: L.spots.southRoad, its signpost and lamp), pushed once into the layout's exits so an
// arrival from the plain finds it. There once Act VII is done on any difficulty
function southRoad(z) {
  const L = z.L; if (L.exits.some((e) => e.to === 'tinder')) return;
  if (!((G.hero.act7 ?? -1) >= 0 || G.hero.flags.act7 || G.hero.flags.call8)) return;
  const sr = L.spots.southRoad || { x: 50.5, z: 44.5 }, p = z.map.nearestFloor(sr.x, sr.z, 6); if (!p) return;
  const e = { x: p.x, z: p.z, to: 'tinder', label: 'exit.tinder', act8: true };
  L.exits.push(e);
  z.interact.push({ kind: 'exit', to: e.to, x: e.x, z: e.z, r: 2.4, prompt: e.label, locked: e.locked, use: () => takeExit(z, e) });
}
function act8Zone(z) {
  const S = z.L.spots;
  z.cells = true; z.act8 = { hearths: [] };
  // Aithon on the Threshing Floor, once the three fires are awake (updatePacks holds him back till then), until he rests
  if (z.id === 'tinder' && S.arena && !G.hero.flags.aithonRest) z.bossSpot = { kind: 'aithon', ...(z.map.nearestFloor(S.arena.x, S.arena.z - 6, 4) || S.arena) };
  // the three banked hearths (Bank and Wake): each is woken once, by hand; awake, the Call is made at it as at Act VII's fires
  for (const p of S.hearths || []) {
    const it = { kind: 'hearth8', k: p.k, x: p.x, z: p.z, r: 2.4, prompt: 'hearth8.wake', spot: p, mesh: z.lvl?.act8?.hearths?.find((q) => q.k === p.k)?.mesh };
    it.use = () => emit('hearth8', it, z);
    z.act8.hearths.push(it); z.interact.push(it);
  }
  if (z.id === 'tinder') vigilRoad(z);
  if (z.id === 'vigil') vigilZone(z);
  // Halda at the North Camp (the boot smith), as at Act VII's camps
  const N = S.npcs?.halda;
  if (N) { const a = spawnNpc('smith', N.x, N.z, N.rot || 0); a.home = N.rot || 0; z.actors.push(a); z.act8.halda = a; z.interact.push({ kind: 'npc', npc: 'smith', actor: a, x: N.x, z: N.z, r: 2.4, prompt: 'talk', use: () => emit('talk', 'smith', a) }); }
}
function act8Enter(z) {
  setThaw(0, true);
  Audio.mood({ race: 0 });
  if (z.id === 'tinder') vigilRoad(z);
  if (z.id === 'vigil') { vigilEnter(z); echoes8(z); return; }
  // (the lanes stand again on every entry, as the chutes re-arm: forge.js, the Burn)
  startFlues(z.L.flues);
  for (const l of z.lvl?.act8?.lanes || []) l?.setBurnt(false);
  for (const it of z.act8?.hearths || []) hearth8Look(it, !!G.hero.flags['ember' + it.k]);
  const c = z.L.spots.camp; if (c) z.checkpoint = z.map.nearestFloor(c.x, c.z, 3);
  echoes8(z);
  sunEnter(z);
}
// the two echoes after the act (once a day each, story.js 'echo'): Aithon by the fallen yoke on the Threshing Floor, Ragna
// at the basin of the Flame. They rest again; nothing of the story is touched
function echoes8(z) {
  const F = G.hero.flags, S = z.L.spots;
  if (!F.act8 || z.interact.some((it) => it.kind === 'echo')) return;
  if (z.id === 'tinder' && S.arena && F.aithonRest) { const p = z.map.nearestFloor(S.arena.x + 3, S.arena.z + 3, 4); if (p) echoAt(z, 'aithon', p.x, p.z); }
  if (z.id === 'vigil' && S.flame && F.ragnaRest) { const p = z.map.nearestFloor(S.flame.x, S.flame.z + 3.5, 3); if (p) echoAt(z, 'ragna', p.x, p.z); }
}
// an echo's fight laid out as the first one was, and put back after (story.js 'echo' and its kill):
// Aithon's six strips on the Floor stand again; the Great Hall goes dark with its shutters up and the Flame burning, bare
// to the hand only at her floor (ai.js RAGNA), and banked there (bus 'flame8') lays the echo down
export function echo8Set(z, k) {
  if (!z?.act8) return;
  if (k === 'aithon') {
    for (const f of flues() || []) if (f.kind === 'burn' && f.boss) { f.armed = true; f.spent = false; f.st = 'idle'; f.t = 0; f.hit = new Set(); z.lvl?.act8?.lanes?.[f.i]?.setBurnt(false); }
    return;
  }
  const P = z.lvl?.act8 || {}, it = z.act8.flame;
  for (const sh of P.shutters || []) sh.setOpen(false, false);
  P.arenaDark?.setDark(1); z.act8.shut = 0;
  if (it) {
    const m = it.mesh, lid = m?.userData.lid;
    if (m) { m.userData.setRank?.(5); m.userData.setLit?.(true); if (lid) { lid.position.set(1.25, -0.6, 0.3); lid.rotation.z = 0.5; } }
    it.morning = false; it.used = true; it.prompt = 'flame8.bank';
    it.use = () => { if (it.used) return; touch(2.0, it, 1.1, () => emit('flame8', it, z), { take: true, tough: true }); };
  }
}
export function echo8Clear(z, k) {
  if (!z?.act8 || k !== 'ragna') return;
  const P = z.lvl?.act8 || {}, it = z.act8.flame;
  for (const sh of P.shutters || []) sh.setOpen(true, false);
  P.arenaDark?.setDark(0); z.act8.shut = 8;
  // (the Flame burns again as the morning left it)
  if (it) { const m = it.mesh, lid = m?.userData.lid; it.used = true; if (m) { m.userData.setRank?.(3); m.userData.setLit?.(true); if (lid) { lid.position.set(1.25, -0.6, 0.3); lid.rotation.z = 0.5; } } }
}
// ---------- Act VIII, optional: the Seven Good Nights (docs/act7-briefs/proposal-story.md §7, as Act VIII builds it) ----------
// After the act the hero knows how a fire is banked. Seven people she knows, none of whom sleeps well, each in their own
// place: beside each a touch of 1 s banks their fire («Σκέπασε τη φωτιά του / της»); they say one line and lie down,
// asleep until she leaves the zone. Flag gn_<who>; all seven, gnAll, and Act VIII's blessing counts x1.25 (stats.js,
// REMEMBERED). Selna is offered last, once the other six sleep, and Tern takes her watch. (The proposal's sleeping coals
// from side hearths are left out: the act built no side hearths)
export const GN8 = [
  { who: 'halda', zone: 'town', kind: 'smith', her: true },
  { who: 'father', zone: 'town', kind: 'villager', bark: 2 },
  { who: 'elianthe', zone: 'town', kind: 'healer', her: true },
  { who: 'brokka', zone: 'halls', kind: 'brokka', her: true },
  { who: 'elati', zone: 'weep', kind: 'elati', her: true },
  { who: 'glaukos', zone: 'drained', kind: 'glaukos' },
  { who: 'selna', zone: 'farlight', kind: 'selna', her: true, last: true }
];
export const gnCount = (F = G.hero.flags) => GN8.filter((g) => F['gn_' + g.who]).length;
export const gnOpen = (g, F) => !!F.act8 && !F['gn_' + g.who] && (!g.last || GN8.every((q) => q.last || F['gn_' + q.who]));
// twice a second: a touch beside each of them who is here and awake (1.3 m to their side, clear of their own talk)
function gnTick(z, dt) {
  if ((z.gnT = (z.gnT || 0) - dt) > 0) return; z.gnT = 0.5;
  const F = G.hero.flags;
  for (let i = z.interact.length - 1; i >= 0; i--) { const it = z.interact[i]; if (it.kind === 'gn8' && (F['gn_' + it.g.who] || it.a.dead || it.a.removed || !G.actors.includes(it.a))) z.interact.splice(i, 1); }
  if (!F.act8 || G.hero.__real) return;
  for (const g of GN8) {
    if (g.zone !== z.id || !gnOpen(g, F)) continue;
    const a = G.actors.find((b) => b.team === 'npc' && b.kind === g.kind && !b.dead && !b.gnAsleep && (g.bark == null || (b.bark || 0) % 4 === g.bark));
    if (!a || z.interact.some((it) => it.kind === 'gn8' && it.a === a)) continue;
    // (her right, her left, then in front: the first with floor near it; none, and no touch this time)
    const f = a.home ?? a.rot ?? 0;
    let p = null;
    for (const r of [f + Math.PI / 2, f - Math.PI / 2, f]) { const q = z.map.nearestFloor(a.x + Math.sin(r) * 1.3, a.z + Math.cos(r) * 1.3, 0.9); if (q && Math.hypot(q.x - a.x, q.z - a.z) > 0.8) { p = q; break; } }
    if (!p) continue;
    const it = { kind: 'gn8', g, a, x: p.x, z: p.z, r: 1.4, prompt: g.her ? 'gn.bankHer' : 'gn.bankHis' };
    it.use = () => { if (it.used) return; touch(1.0, it, 0.9, () => emit('goodnight8', it, z)); };
    z.interact.push(it);
    // (the first time one is offered: how, once; walking straight up to them is still their talk, a shop for two of them)
    if (!F.gnHint) { F.gnHint = true; later(1.5, () => emit('toast', t('gn.hint'), 'quest')); }
  }
}
on('goodnight8', (it, z) => {
  const F = G.hero.flags, g = it.g, a = it.a; if (F['gn_' + g.who] || G.zone !== z) return;
  F['gn_' + g.who] = true; it.used = true; writeSave();
  { const i = z.interact.indexOf(it); if (i >= 0) z.interact.splice(i, 1); }
  Audio.sfx('hearthCatch', { x: a.x, z: a.z, vol: 0.5 });
  emit('gnSay', g, a, z);
});
// she lies down where she stands (or he), her own talk put away until the hero comes back to this zone. (Two kinds of
// figure: the frost set's people.js avatar holds its action itself, the KayKit rig's in av.anim)
export const avAct = (av) => av?.actName ?? av?.anim?.actName ?? null;
const avStop = (av) => (typeof av?.stop === 'function' ? av.stop() : av?.anim?.stop?.());
export function gnSleep(a, z) {
  if (!a || a.dead) return;
  a.gnAsleep = true; a.gnStill = a.still; a.still = true; a.home = a.rot; a.gnAct = avAct(a.avatar);
  a.avatar?.play('lie', 1, { loop: true, fade: 0.6 });
  for (const it of z?.interact || []) if (it.actor === a && it.kind === 'npc') { it.gnUsed = it.used; it.used = true; }
}
on('zoneEnter', () => {
  const z = G.zone; if (!z) return;
  for (const a of G.actors || []) if (a.gnAsleep) { a.gnAsleep = false; a.still = a.gnStill; if (a.gnAct) a.avatar?.play(a.gnAct, 1, { loop: true }); else avStop(a.avatar); for (const it of z.interact) if (it.actor === a && it.kind === 'npc') it.used = !!it.gnUsed; }
});
// a hearth as it stands: banked (the cover stone on, no flame) or awake (the stone laid by, the fire burning)
function hearth8Look(it, awake) {
  const m = it.mesh, lid = m?.userData.lid;
  it.awake = awake; it.prompt = awake ? 'call.prompt' : 'hearth8.wake';
  if (!m) return;
  m.userData.setRank?.(awake ? 3 : 0); m.userData.setLit?.(awake);
  if (lid) { lid.position.set(awake ? 1.25 : 0, awake ? -0.6 : 0, awake ? 0.3 : 0); lid.rotation.z = awake ? 0.5 : 0; }
}
export const embers8 = (F = G.hero.flags) => [1, 2, 3].filter((k) => F['ember' + k]).length;
on('hearth8', (it, z) => {
  const pl = G.player; if (!pl || pl.dead || !z?.act8) return;
  const F = G.hero.flags, first = !F['ember' + it.k];
  // (co-op: the story is the host's. A guest's hand on a banked fire asks the host to wake it; the guest's own Call below)
  if (first && NET.mode === 'guest') NET.h.useOp?.(it);
  else if (first) {
    F['ember' + it.k] = true; hearth8Look(it, true);
    Audio.sfx('hearthCatch', { x: it.x, z: it.z });
    const n = embers8(F);
    emit('toast', t(n >= 3 ? 'hearth8.all' : 'hearth8.woke', n), n >= 3 ? 'big' : 'quest');
    emit('ember8', it, z, n); writeSave();
  }
  // the Call, as at a lit lookout: the hero's Names for its twenty seconds, once a hearth a visit
  const st = (pl.n7 ||= N7rt()).call, r = N7call(st, G.time, z.id + ':h' + it.k, G.hero);
  if (!r.ok) { if (!first) { const k = N7WHY[r.why]; if (k) emit('toast', t(k, Math.ceil(r.wait || 0))); Audio.sfx('denied', { vol: 0.5 }); } return; }
  pl.buffs.call = r.dur; if (r.flaskReady) pl.potionCd = 0;
  Audio.sfx('callHorn', { x: it.x, z: it.z });
  if (!first) emit('toast', t(r.none ? 'call.none' : 'call.on'), 'quest');
  emit('called', it, z);
});
// Aithon stands down: the yoke is off (ai.js has saved aithonRest). The road south opens with zone 2 (stage A, part 2)
on('bossRest', (kind, a) => {
  if (kind !== 'aithon' || G.zone?.id !== 'tinder' || G.hero.__real || a?.echo) return;
  emit('toast', t('q.aithonFree'), 'big'); emit('say', 'd.aithon.rest'); Audio.mood({ rest: 1 });
  later(9, () => { Audio.mood({ rest: 0 }); if (G.zone?.id === 'tinder') Audio.music(ZONES.tinder.music); });
});
on('bossRest', (kind, a) => {
  if (kind !== 'ragna' || G.zone?.id !== 'vigil' || a?.echo) return;
  Audio.mood({ rest: 1 }); sunAtmosOff8();
  later(10, () => { Audio.mood({ rest: 0 }); if (G.zone?.id === 'vigil') Audio.music(ZONES.vigil.music); });
});
const sunAtmosOff8 = () => {};
on('ember8', () => Audio.mood({ hearth: 1 }));
// ---------- the Vigil House (zone 2): Bank and Wake the other way round. Each hall's fire burns; banked by hand (a touch
// of 1.5 s, broken by a blow) its shutters fall, the hall stands in daylight and its south door opens. Flags bank1..3.
// The Great Hall is Ragna's: eight shutters fall as her life does (ai.js RAGNA, bus 'ragnaShutter'), and at the end the
// Flame at its centre is banked by hand (bus 'flame8'), and she sleeps ----------
// (co-op: the act as the host's flags have it, laid on this page's zone again: net/coop.js presenceAgain)
export function act8Presence(z) {
  if (!z?.act8) return;
  if (z.id === 'tinder') { for (const it of z.act8.hearths || []) hearth8Look(it, !!G.hero.flags['ember' + it.k]); return; }
  const F = G.hero.flags;
  for (const it of z.act8.fires || []) if (!!F['bank' + it.k] !== !!it.banked) vigilFire(z, it, !!F['bank' + it.k]);
  if (F.ragnaRest && z.act8.shut !== 8) { emit('ragnaShutter', 8); const it = z.act8.flame, m = it?.mesh; if (it && !it.morning) it.used = true; if (m && !F.flameWoken) { m.userData.setRank?.(0); m.userData.setLit?.(false); } }
}
// (co-op: what a guest's page is told of the Great Hall, net/coop.js: the shutters down, the Flame bare)
export function hall8(z, shut, bare) {
  if (!z?.act8 || z.id !== 'vigil') return;
  if (shut !== z.act8.shut) emit('ragnaShutter', shut);
  const it = z.act8.flame; if (it && !it.morning && !G.hero.flags.ragnaRest) it.used = !bare;
}
export const banks8 = (F = G.hero.flags) => [1, 2, 3].filter((k) => F['bank' + k]).length;
// the road south from the Threshing Floor, there once Aithon rests (an interact on cells already walkable)
function vigilRoad(z) {
  const L = z.L, A = L.spots.arena; if (!A || L.exits.some((e) => e.to === 'vigil')) return;
  const p = z.map.nearestFloor(A.x, A.z + A.r - 2.5, 5); if (!p) return;
  const e = { x: p.x, z: p.z, to: 'vigil', label: 'exit.vigil', locked: 'aithonRest', act8: true };
  L.exits.push(e);
  z.interact.push({ kind: 'exit', to: e.to, x: e.x, z: e.z, r: 2.4, prompt: e.label, locked: e.locked, use: () => takeExit(z, e) });
}
function vigilZone(z) {
  const S = z.L.spots, A = z.act8;
  A.fires = []; A.dark = 0;
  for (const p of S.fires || []) {
    const it = { kind: 'bank8', k: p.k, x: p.x, z: p.z, r: 2.6, prompt: 'bank8.bank', spot: p, mesh: z.lvl?.act8?.fires?.find((q) => q.k === p.k)?.mesh };
    it.use = () => { if (it.used) return; touch(1.5, it, 0.9, () => emit('bank8', it, z), { take: true }); };
    A.fires.push(it); z.interact.push(it);
  }
  // the Flame: bare for the hand only when Ragna has nothing left (ai.js sets it.used = false and the prompt)
  if (S.flame) {
    const it = A.flame = { kind: 'flame8', x: S.flame.x, z: S.flame.z, r: 3.0, prompt: 'flame8.bank', used: true, mesh: z.lvl?.act8?.flame?.mesh };
    it.use = () => { if (it.used) return; touch(2.0, it, 1.1, () => emit('flame8', it, z), { take: true, tough: true }); };
    z.interact.push(it);
  }
  if (S.arena && !G.hero.flags.ragnaRest) z.bossSpot = { kind: 'ragna', ...(z.map.nearestFloor(S.arena.x, S.arena.z - 4.5, 3) || S.arena) };
}
// the House as the flags have it, on every entry: the fires, the doors (their cells shut on the map), the dark
function vigilEnter(z) {
  const F = G.hero.flags, P = z.lvl?.act8 || {}, S = z.L.spots;
  for (const it of z.act8.fires) vigilFire(z, it, !!F['bank' + it.k], true);
  // (never while her echo stands: its fight has the hall dark and the Flame burning, echo8Set)
  const rest = !!F.ragnaRest && !standing(z, 'ragna');
  const fm = P.flame?.mesh; if (fm) { fm.userData.setRank?.(rest ? 0 : 5); fm.userData.setLit?.(!rest); const lid = fm.userData.lid; if (lid) { lid.position.set(rest ? 0 : 1.25, rest ? 0 : -0.6, rest ? 0 : 0.3); lid.rotation.z = rest ? 0 : 0.5; } }
  for (const sh of P.shutters || []) sh.setOpen(rest, false);
  P.arenaDark?.setDark(rest ? 0 : 1);
  z.act8.shut = rest ? 8 : 0; z.act8.dark = 0; z.act8.flame.used = true;
  // (she fell in Ragna's hall, or left it: the fight goes on where it was, so the shutters that were down are down, and at
  // Ragna's floor the Flame is bare to the hand)
  if (fighting(z, 'ragna')) { const n = z.boss.shut | 0; if (n) emit('ragnaShutter', n); z.act8.flame.used = !z.boss.floored; G.flame8Bare = !!z.boss.floored; }
  const c = S.camp; if (c) z.checkpoint = z.map.nearestFloor(c.x, c.z, 3);
  startFlues(z.L.flues);
  setAtmosphere(ATMOS.vigil);
}
function vigilFire(z, it, banked, snap) {
  const P = z.lvl?.act8 || {}, m = it.mesh, lid = m?.userData.lid, d = (z.L.spots.doors || []).find((q) => q.k === it.k);
  it.banked = banked; it.used = banked; it.prompt = 'bank8.bank';
  if (m) { m.userData.setRank?.(banked ? 0 : 4); m.userData.setLit?.(!banked); if (lid) { lid.position.set(banked ? 0 : 1.25, banked ? 0 : -0.6, banked ? 0 : 0.3); lid.rotation.z = banked ? 0 : 0.5; } }
  P.darks?.find((q) => q.hall === it.k)?.setDark(banked ? 0 : 1);
  P.doors?.find((q) => q.k === it.k)?.setOpen(banked);
  if (d) { if (banked) z.map.open(d.cells); else z.map.close(d.cells, false); }
}
on('bank8', (it, z) => {
  const pl = G.player; if (!pl || pl.dead || !z?.act8 || it.banked) return;
  const F = G.hero.flags; F['bank' + it.k] = true; vigilFire(z, it, true);
  Audio.sfx('stoneCrack', { x: it.x, z: it.z, vol: 0.7 }); Audio.sfx('hearthCatch', { x: it.x, z: it.z, vol: 0.5 }); shake(0.3);
  ring(it.x, it.z, 9, 0xfff0c0, 0.9); glowBurst(it.x, 1.2, it.z, 0xfff0c8, 18, 3, 0.4, 0.8);
  const n = banks8(F);
  emit('toast', t(n >= 3 ? 'bank8.all' : 'bank8.done', n), n >= 3 ? 'big' : 'quest');
  emit('banked8', it, z, n); writeSave();
});
// a shutter of the Great Hall falls (n: how many are down now, 1-8)
on('ragnaShutter', (n) => {
  const z = G.zone, P = z?.lvl?.act8; if (!P?.shutters || !z.act8) return;
  for (const sh of P.shutters) { const want = sh.k <= n; if (want === sh.open) continue; sh.setOpen(want); if (want) { ring(sh.x, sh.z, 4, 0xfff0c0, 0.7); Audio.sfx('stoneCrack', { x: sh.x, z: sh.z, vol: 0.5 }); } }
  z.act8.shut = n; P.arenaDark?.setDark(1 - n / 8);
});
// the Flame banked by hand: she sleeps (ai.js hears 'flame8' too and lays her down)
on('flame8', (it, z) => {
  if (!z?.act8 || G.zone !== z) return;
  it.used = true; const m = it.mesh, lid = m?.userData.lid;
  if (m) { m.userData.setRank?.(0); m.userData.setLit?.(false); if (lid) { lid.position.set(0, 0, 0); lid.rotation.z = 0; } }
  Audio.sfx('hearthCatch', { x: it.x, z: it.z, vol: 0.6 }); ring(it.x, it.z, 14, 0xfff0c0, 1.2);
  emit('ragnaShutter', 8);
  // (the whole hall stands in daylight now: the pools are no longer told apart)
  later(2.5, () => { if (G.zone === z) for (const sh of z.lvl?.act8?.shutters || []) sh.setOpen(true, false); });
});
// is this spot under a roof still dark? (a hall whose fire burns, the Great Hall by its shutters); and is it in one of
// the Great Hall's pools of daylight (ai.js: Ragna drowses there)
export function dark8(z, x, zz) {
  if (!z?.act8 || z.id !== 'vigil') return 0;
  for (const H of z.L.halls || []) if (x >= H.x0 - 1 && x <= H.x1 + 2 && zz >= H.z0 - 1 && zz <= H.z1 + 2) return G.hero.flags['bank' + H.k] ? 0 : 1;
  const A = z.L.spots.arena; if (A && Math.hypot(x - A.x, zz - A.z) < A.r + 1) return 1 - (z.act8.shut || 0) / 8;
  return 0;
}
export function sun8(z, x, zz) { const P = z?.lvl?.act8; if (!P?.shutters) return false; for (const sh of P.shutters) if (sh.open && (sh.x - x) ** 2 + (sh.z - zz) ** 2 < sh.r * sh.r) return true; return false; }
function act8Tick(z, dt) {
  if (z.id !== 'vigil') { sunTick(z, dt); return; }
  const pl = G.player, want = dark8(z, pl.x, pl.z), k0 = z.act8.dark || 0, k1 = k0 + clamp(want - k0, -dt * 1.6, dt * 1.6);
  const amb = k1 > 0.5 ? 'vigilDark' : 'vigil'; if (FX.ambient !== amb) setAmbient(amb);
  if (k1 !== k0) { z.act8.dark = k1; setAtmosphere(k1 <= 0.001 ? ATMOS.vigil : k1 >= 0.999 ? ATMOS.vigilDark : mixAtmos(ATMOS.vigilDark, ATMOS.vigil, 1 - k1 * k1 * (3 - 2 * k1))); }
}
on('burnSpent', (f) => { G.zone?.lvl?.act8?.lanes?.[f.i]?.setBurnt(true); });
on('flueInhale', (f) => { if (f.kind === 'burn' && !G.hero.flags.burnSeen) { G.hero.flags.burnSeen = true; emit('toast', t('q.burn'), 'quest'); } });
// ---------- Act IX (docs/act9-design.md) ----------
// the Ridge Path out of Whitecliff's north side, by the way to the Giants' Stair: an interact on cells that are already
// walkable (the town's layout does not change), pushed once into the layout's exits so an arrival from the Ridge finds
// it. There once Act VIII is done on any difficulty
function ridgePath(z) {
  const L = z.L; if (L.exits.some((e) => e.to === 'ridge')) return;
  if (!((G.hero.act8 ?? -1) >= 0 || G.hero.flags.act8 || G.hero.flags.call9)) return;
  const p = z.map.nearestFloor(47.5, 10.5, 6); if (!p) return;
  const e = { x: p.x, z: p.z, to: 'ridge', label: 'exit.ridge', act9: true };
  L.exits.push(e);
  z.interact.push({ kind: 'exit', to: e.to, x: e.x, z: e.z, r: 2.4, prompt: e.label, locked: e.locked, use: () => takeExit(z, e) });
}
function act9Zone(z) {
  const S = z.L.spots, P9 = z.lvl?.act9 || {};
  z.cells = true;
  const A = z.act9 = { fires: [], sieves: [], cracks: [], pits: [] };
  if (z.id === 'ridge') { z.cold = true; z.lee9 = (x, zz) => lee9(z, x, zz); }
  // the three peak fires: lit by hand, then walled against the wind by hand; walled, the Call is made at it
  for (const f of S.fires || []) {
    const h = P9.fires?.find((q) => q.k === f.k);
    const it = { kind: 'fire9', k: f.k, x: f.x, z: f.z, r: 2.4, prompt: 'fire9.light', spot: f, mesh: h?.mesh, wall: h?.wall, st: 0 };
    it.use = () => emit('fire9', it, z);
    A.fires.push(it); z.interact.push(it);
  }
  // the sieve posts: a sieve hung once a visit; the host within 12 m must count its holes (ai.js 'sieveHung')
  for (const p of S.sieves || []) {
    const h = P9.sieves?.find((q) => q.k === p.k);
    const it = { kind: 'sieve9', k: p.k, x: p.x, z: p.z, r: 2.2, prompt: 'sieve9.hang', spot: p, mesh: h?.mesh, setHung: h?.setHung, arena: !!p.arena };
    it.use = () => emit('sieve9', it, z);
    A.sieves.push(it); z.interact.push(it);
  }
  // Halda at the Keepers' Hut (the boot smith), as at the other acts' camps
  const N = S.npcs?.halda;
  if (N) { const a = spawnNpc('smith', N.x, N.z, N.rot || 0); a.home = N.rot || 0; z.actors.push(a); z.act9.halda = a; z.interact.push({ kind: 'npc', npc: 'smith', actor: a, x: N.x, z: N.z, r: 2.4, prompt: 'talk', use: () => emit('talk', 'smith', a) }); }
  if (z.id === 'ridge') ridgeZone(z);
  if (z.id === 'hollow') hollowZone(z);
}
function act9Enter(z) {
  setThaw(0, true);
  Audio.mood({ race: 0 });
  startFlues(z.L.flues);
  const c = z.L.spots.camp; if (c) z.checkpoint = z.map.nearestFloor(c.x, c.z, 3);
  if (z.gust) Object.assign(z.gust, { t: 0, on: false, warn: false });
  for (const it of z.act9.fires) fire9Look(z, it);
  for (const it of z.act9.sieves) { it.used = false; it.setHung?.(false); }
  if (z.id === 'ridge') ridgeEnter(z);
  if (z.id === 'hollow') hollowEnter(z);
}
// ---- the North Wind (Mechanic 1): Act V's gust clock with a heading (L.wind). In a gust, out of the lee: the Cold rises
// (cold.js reads z.lee9), the hero drifts downwind (never in a dodge, a skill or a touch; a wall stops it), the host's
// small ones are blown about, a shot carries downwind and falls short upwind (projectiles.js), an unwalled fire gutters ----
export const fires9 = (F = G.hero.flags) => [1, 2, 3].filter((k) => F['break9_' + k]).length;
// the lee: a rock or a raised windbreak within 2.6 m upwind, or a fire's warm ring
function lee9(z, x, zz) {
  const W = z.L.wind; if (!W) return true;
  for (let d = 0.9; d <= 2.7; d += 0.6) if (!z.map.walkable(x - W.x * d, zz - W.z * d)) return true;
  return !!warmAt(x, zz);
}
function wind9Tick(z, dt) {
  const g = z.gust ||= { t: 0, on: false, warn: false }, pl = G.player, W = z.L.wind, H = actHaz(9, G.hero.diff);
  const u = (g.t += dt) % 40, warn = u >= 29 && u < 32, on = u >= 32;
  if (warn && !g.warn) { emit('gustWarn', z); if (!G.hero.flags.wind9) { G.hero.flags.wind9 = true; emit('toast', t('wind9.first'), 'quest'); } }
  if (on !== g.on) { setAmbient(on ? 'blizzard' : ZONES[z.id].ambient); emit('gust', on, z); for (const it of z.act9.fires) if (it.st === 1) it.mesh?.userData.setRank?.(on ? 1 : 3); }
  g.warn = warn; g.on = on;
  if (!on) return;
  // an unwalled fire gutters: its ring pressed small while the gust blows
  for (const it of z.act9.fires) if (it.st === 1) shrinkPool(getLightPool('fire9_' + it.k), 2.2, 0.6);
  // the hero: a slow push downwind, out of the lee
  if (pl && !pl.dead && (!pl.act || pl.act.name === 'basic') && !(pl.status?.root > 0) && !lee9(z, pl.x, pl.z)) {
    const nx = pl.x + W.x * H.drift * dt, nz = pl.z + W.z * H.drift * dt;
    if (z.map.walkable(nx + W.x * 0.4, nz + W.z * 0.4)) { pl.x = nx; pl.z = nz; }
    g.blown = true;
  } else g.blown = false;
  // the host's small ones (def.light), out of the lee: blown about, a little faster than she is
  if (NET.mode !== 'guest') for (const a of z.actors) {
    if (!a.def?.light || a.dead || a.dormant || a.counting > 0 || (pl && Math.abs(a.x - pl.x) + Math.abs(a.z - pl.z) > 34) || lee9(z, a.x, a.z)) continue;
    const nx = a.x + W.x * H.drift * 1.3 * dt, nz = a.z + W.z * H.drift * 1.3 * dt;
    if (z.map.walkable(nx + W.x * 0.4, nz + W.z * 0.4)) { a.x = nx; a.z = nz; }
  }
}
// ---- Keep the fire (Mechanic 2) ----
function fire9Look(z, it) {
  const F = G.hero.flags, lit = !!F['fire9_' + it.k], up = !!F['break9_' + it.k], tag = 'fire9_' + it.k;
  it.st = up ? 2 : lit ? 1 : 0;
  it.prompt = up ? 'call.prompt' : lit ? 'fire9.wall' : 'fire9.light';
  it.mesh?.userData.setLit?.(lit); it.mesh?.userData.setRank?.(lit ? 3 : 0);
  if (it.wall && it.wall.up !== up) { it.wall.setUp(up); if (up) z.map.close(it.spot.wall, false); else z.map.open(it.spot.wall); }
  removeLightPool(tag);
  if (lit) addLightPool(it.x, it.z, up ? 7 : 5, Infinity, tag, { lamp: true, color: 0xffb060, intensity: up ? 26 : 20 });
  // (a hero standing where the windbreak rose)
  const pl = G.player; if (up && pl && !z.map.walkable(pl.x, pl.z)) { const q = z.map.nearestFloor(pl.x, pl.z, 4); if (q) { pl.x = q.x; pl.z = q.z; } }
}
on('fire9', (it, z) => {
  const pl = G.player; if (!pl || pl.dead || G.zone !== z || G.mode !== 'play') return;
  if (it.st === 0) return touch(1, it, it.mesh?.userData.fireY ?? 1, () => USE_DONE.fire9(z, it));
  if (it.st === 1) return touch(2, it, 1.1, () => USE_DONE.fire9(z, it), { at: { x: it.x + 3, y: 1, z: it.z } });
  // walled: the Call, as at a lit lookout, once a fire a visit
  const st = (pl.n7 ||= N7rt()).call, r = N7call(st, G.time, z.id + ':f' + it.k, G.hero);
  if (!r.ok) { const k = N7WHY[r.why]; if (k) emit('toast', t(k, Math.ceil(r.wait || 0))); Audio.sfx('denied', { vol: 0.5 }); return; }
  pl.buffs.call = r.dur; if (r.flaskReady) pl.potionCd = 0;
  Audio.sfx('callHorn', { x: it.x, z: it.z });
  emit('toast', t(r.none ? 'call.none' : 'call.on'), 'quest');
  emit('called', it, z);
});
USE_DONE.fire9 = (z, it) => {
  const F = G.hero.flags;
  if (it.st === 0) {
    F['fire9_' + it.k] = true; fire9Look(z, it);
    Audio.sfx('hearthCatch', { x: it.x, z: it.z }); glowBurst(it.x, 1.2, it.z, 0xffb050, 24, 2.5, 0.3, 0.7); ring(it.x, it.z, 5, 0xffb060, 0.8);
    emit('toast', t('fire9.lit'), 'quest');
  } else if (it.st === 1) {
    F['break9_' + it.k] = true; fire9Look(z, it);
    Audio.sfx('slam', { x: it.x + 3, z: it.z, vol: 0.6 }); puff(it.x + 3, 0.4, it.z, 14, 0xd8e0e8, 1.6, 1.8, 1.2); ring(it.x, it.z, 7, 0xffb060, 0.9);
    const n = fires9(F);
    emit('toast', t(n >= 3 ? 'fire9.all' : 'fire9.walled', n), n >= 3 ? 'big' : 'quest');
    emit('fire9Kept', it, z, n);
  } else return;
  z.checkpoint = z.map.nearestFloor(it.x - 2, it.z + 1.5, 3) || z.checkpoint;
  writeSave();
};
on('fire9Kept', () => Audio.mood({ hearth: 1 }));
// ---- the Sieve (Mechanic 3) ----
on('sieve9', (it, z) => {
  if (it.used || G.zone !== z || G.mode !== 'play') return;
  touch(0.8, it, 1.5, () => USE_DONE.sieve9(z, it));
});
USE_DONE.sieve9 = (z, it) => {
  if (it.used) return;
  it.used = true; it.setHung?.(true);
  Audio.sfx('lampLight', { x: it.x, z: it.z }); ring(it.x, it.z, 12, 0xe8d8a0, 0.9);
  const H = actHaz(9, G.hero.diff), n = { n: 0 };
  emit('sieveHung', it.x, it.z, 12, H.sieve, n);
  emit('toast', t(n.n ? 'sieve9.hung' : 'sieve9.none', n.n));
  emit('sieve9Hung', it, z, n.n);
};
// ---- the Ridge's terrace: the High Fire and Mandrakoukos (ai.js MANDRA). The hearth is lit by hand while he is awake
// (st 1: a warm ring of 6 m that draws him); he stamps it out ('highOut') and it cannot be lit for 6 s. Once he rests it
// burns for good (st 2) ----
function ridgeZone(z) {
  const S = z.L.spots, F = G.hero.flags, P9 = z.lvl?.act9 || {};
  if (S.hearth) {
    const it = z.act9.high = { kind: 'high9', x: S.hearth.x, z: S.hearth.z, r: 2.8, prompt: 'high9.light', used: true, st: 0, mesh: P9.high?.mesh, cool: 0 };
    it.use = () => { if (it.used || it.st !== 0) return; touch(1.0, it, 1.2, () => USE_DONE.high9(z, it), { tough: true }); };
    z.interact.push(it);
  }
  if (S.arena && !F.mandraRest) z.bossSpot = { kind: 'mandra', ...(z.map.nearestFloor(z.L.boss.x, z.L.boss.z, 4) || S.arena) };
}
function high9Look(z, it, st) {
  it.st = st; it.used = st !== 0 || !z.act9.fight;
  it.mesh?.userData.setLit?.(st > 0); it.mesh?.userData.setRank?.(st === 2 ? 3 : st ? 2 : 0);
  removeLightPool('high9');
  if (st) addLightPool(it.x, it.z, st === 2 ? 9 : 6, Infinity, 'high9', { lamp: true, color: 0xffb060, intensity: st === 2 ? 30 : 24 });
}
function ridgeEnter(z) {
  // (Mandrakoukos's fight goes on over her fall, his echo's too: the High Fire can be lit again)
  const it = z.act9.high; z.act9.fight = fighting(z, 'mandra');
  if (it) { it.cool = 0; high9Look(z, it, G.hero.flags.mandraRest && !standing(z, 'mandra') ? 2 : 0); }
  echoes9(z);
}
// the two echoes after the act (once a day each, story.js 'echo'): Mandrakoukos by the High Fire, the Lame Chief by the
// great crack of the Sawpit. They sit down again; nothing of the story is touched
function echoes9(z) {
  const F = G.hero.flags, S = z.L.spots;
  if (!F.act9 || z.interact.some((it) => it.kind === 'echo')) return;
  if (z.id === 'ridge' && S.arena && F.mandraRest) { const p = z.map.nearestFloor(S.arena.x + 4.5, S.arena.z + 4.5, 4); if (p) echoAt(z, 'mandra', p.x, p.z); }
  if (z.id === 'hollow' && S.great && F.chiefRest) { const p = z.map.nearestFloor(S.great.x + 4.5, S.great.z + 4.5, 4); if (p) echoAt(z, 'chief', p.x, p.z); }
}
// an echo's fight laid out as the first one was, and put back after (story.js 'echo' and its kill): the High Fire cold
// again, to be lit by hand and stamped out; the Sawpit's four cracks and the great one open again, the great one bare
// to the hand at his floor (ai.js CHIEF) and covered there (bus 'great9') lays the echo down
export function echo9Set(z, k) {
  const A = z?.act9; if (!A) return;
  A.echoK = k; A.echoT = 4;
  if (k === 'mandra') { if (A.high) { A.high.cool = 0; high9Look(z, A.high, 0); } return; }
  for (const p of A.pits) { cover9(p, false); p.used = true; }
  if (A.great) { cover9(A.great, false); A.great.used = true; }
}
export function echo9Clear(z, k) {
  const A = z?.act9; if (!A) return;
  A.fight = false; A.echoK = null;
  if (k === 'mandra') { if (A.high) high9Look(z, A.high, 2); setAtmosphere(ATMOS.ridge); return; }
  for (const p of A.pits) { cover9(p, true); p.used = true; }
  if (A.great) { cover9(A.great, true); A.great.used = true; }
}
USE_DONE.high9 = (z, it) => {
  if (it.st !== 0) return;
  high9Look(z, it, 1);
  Audio.sfx('hearthCatch', { x: it.x, z: it.z }); glowBurst(it.x, 1.2, it.z, 0xffb050, 24, 2.5, 0.3, 0.7); ring(it.x, it.z, 6, 0xffb060, 0.8);
  emit('high9Lit', it, z);
};
on('mandraWake', () => { const z = G.zone, it = z?.act9?.high; if (!it) return; z.act9.fight = true; if (it.st === 0) it.used = false; setAtmosphere(ATMOS.ridgeFight); emit('toast', t('high9.hint'), 'quest'); });
on('highOut', (it) => { const z = G.zone; if (!z?.act9 || it !== z.act9.high) return; high9Look(z, it, 0); it.used = true; it.cool = 6; puff(it.x, 0.6, it.z, 16, 0x3a3430, 1.8, 2, 1.4); });
on('bossRest', (kind, a) => {
  if (kind !== 'mandra' || G.zone?.id !== 'ridge' || a?.echo) return;
  const z = G.zone, it = z.act9.high; z.act9.fight = false;
  if (it) { high9Look(z, it, 2); ring(it.x, it.z, 9, 0xffb060, 1.2); Audio.sfx('hearthCatch', { x: it.x, z: it.z }); }
  setAtmosphere(ATMOS.ridge);
  emit('toast', t('q.mandraDown'), 'big'); emit('say', 'd.mandra.rest'); Audio.mood({ rest: 1 });
  later(9, () => { Audio.mood({ rest: 0 }); if (G.zone?.id === 'ridge') Audio.music(ZONES.ridge.music); });
});
// ---- the Hollow (zone 2), Cover the light: each cavern's crack is covered by hand (a touch of 1.5 s a blow breaks;
// flags crack1..3). Covered, its cavern is dark (the atmosphere, while the hero stands in it) and its people who are not
// fighting lie down (noise or a step beside them wakes them). The Sawpit: four small cracks (not saved: the fight's own),
// the great crack (bare to the hand at the Chief's floor), and after him the nest, where the hero covers the Cradle ----
export const cracks9 = (F = G.hero.flags) => [1, 2, 3].filter((k) => F['crack' + k]).length;
const inCave9 = (c, x, zz) => Math.hypot(x - c.x, zz - c.z) < c.r + 1 || (c.lobes || []).some((l) => Math.hypot(x - l.x, zz - l.z) < l.r + 1);
function hollowZone(z) {
  const S = z.L.spots, F = G.hero.flags, P9 = z.lvl?.act9 || {}, A = z.act9;
  for (const p of S.cracks || []) {
    const h = P9.cracks?.find((q) => q.k === p.k);
    const it = { kind: 'crack9', k: p.k, x: p.x, z: p.z, r: 3.0, prompt: 'crack9.cover', spot: p, h, covered: false };
    it.use = () => { if (it.covered) return; touch(1.5, it, 0.4, () => USE_DONE.crack9(z, it), { take: true }); };
    A.cracks.push(it); z.interact.push(it);
  }
  for (const p of S.pits || []) {
    const h = P9.pits?.find((q) => q.k === p.k);
    const it = { kind: 'pit9', k: p.k, x: p.x, z: p.z, r: 2.6, prompt: 'crack9.cover', spot: p, h, covered: false, used: true };
    it.use = () => { if (it.covered || it.used) return; touch(1.5, it, 0.4, () => USE_DONE.pit9(z, it), { take: true }); };
    A.pits.push(it); z.interact.push(it);
  }
  if (S.great) {
    const it = A.great = { kind: 'great9', x: S.great.x, z: S.great.z, r: 3.6, prompt: 'great9.cover', used: true, covered: false, h: P9.great };
    it.use = () => { if (it.used || it.covered) return; touch(2.0, it, 0.4, () => USE_DONE.great9(z, it), { take: true, tough: true }); };
    z.interact.push(it);
  }
  if (S.nest) {
    const it = A.cradle = { kind: 'cradle9', x: S.nest.x, z: S.nest.z - 2.2, r: 2.8, prompt: 'cradle9.cover', used: true };
    it.use = () => { if (it.used) return; touch(3.0, it, 1.2, () => USE_DONE.cradle9(z, it), { tough: true }); };
    z.interact.push(it);
    // the small ones of the nest: not actors (nothing can strike them), five little bodies under the great root
    A.small = [];
    for (let i = 0; i < 5; i++) {
      const g = (i / 5) * 6.283 + 0.4, x = S.nest.x + Math.sin(g) * 1.3, zz = S.nest.z + Math.cos(g) * 0.9;
      let av = null;
      try { av = makeAvatar('goblin', { scale: 0.5 + (i % 3) * 0.06, hunch: 0.3 }); av.setTint(0x1a1410, 0.7); av.group.position.set(x, 0, zz); av.group.rotation.y = g + 3.14; z.extra.push(av.group); } catch (e) { console.warn('nest', e); }
      if (av) A.small.push({ av, x, z: zz, rot: g + 3.14, down: false });
    }
  }
  if (S.arena && !F.chiefRest) z.bossSpot = { kind: 'chief', ...(z.map.nearestFloor(z.L.boss.x, z.L.boss.z, 4) || S.arena) };
}
function cover9(it, b) { it.covered = !!b; (it.h?.setCovered || it.h?.mesh?.userData?.setCovered)?.(!!b); }
function hollowEnter(z) {
  const F = G.hero.flags, A = z.act9;
  for (const it of A.cracks) cover9(it, !!F['crack' + it.k]);
  // (the Chief's fight goes on where it was when she fell or left, his echo's too: the pits as they were, open to the hand,
  // and at his floor the great crack bare; covered by the story, it would leave the echo no end)
  const on1 = fighting(z, 'chief'), done = !!F.chiefRest && !standing(z, 'chief');
  if (!on1) for (const it of A.pits) { cover9(it, done); it.used = true; }
  if (A.great) { cover9(A.great, done); A.great.used = !(on1 && z.boss.floored); G.great9Bare = !A.great.used; }
  if (A.cradle) A.cradle.used = !F.chiefRest || !!F.dark9;
  for (const s of A.small || []) small9(s, !!F.dark9);
  A.fight = on1; A.dark = -1; A.sleepT = 0; A.night = 0;
  echoes9(z);
  hollowAtmos(z, 0);
}
function small9(s, down) { s.down = down; try { s.av.play(down ? 'die' : 'idle', 1); if (down) for (let k = 0; k < 8; k++) s.av.update(0.4, { speed: 0 }); } catch (e) { /* a body without the clip stands */ } }
// one of the host laid down to sleep where it stands (its def.wake: a step within 3 m, a blow or a noise wakes it)
function sleep9(a) {
  const W = a.def.wake, av = a.avatar; if (!W || !av || a.dormant || a.dead) return;
  a.dormant = true; a.disguised = true; a.aggro = false; a.state = 'idle'; a.wakeIn = null; a.slept9 = true; a.counting = 0;
  av.play(W.sleep, 1);
}
USE_DONE.crack9 = (z, it) => {
  if (it.covered) return;
  G.hero.flags['crack' + it.k] = true; cover9(it, true);
  Audio.sfx('slam', { x: it.x, z: it.z, vol: 0.6 }); puff(it.x, 0.3, it.z, 14, 0x4a3a28, 1.6, 1.4, 1.2); ring(it.x, it.z, 10, 0x2a2838, 1.0);
  const n = cracks9();
  emit('toast', t(n >= 3 ? 'crack9.all' : 'crack9.done', n), n >= 3 ? 'big' : 'quest');
  z.act9.sleepT = 0; emit('crack9', it, z, n); writeSave();
};
USE_DONE.pit9 = (z, it) => {
  if (it.covered) return;
  cover9(it, true);
  Audio.sfx('slam', { x: it.x, z: it.z, vol: 0.6 }); puff(it.x, 0.3, it.z, 12, 0x4a3a28, 1.4, 1.2, 1.0); ring(it.x, it.z, 6, 0x2a2838, 0.8);
  emit('pit9', it, z);
};
on('pitKick', (it) => { const z = G.zone; if (!z?.act9?.pits.includes(it)) return; cover9(it, false); glowBurst(it.x, 0.8, it.z, 0xffc070, 20, 2.4, 0.3, 0.7); });
on('chiefWake', () => { const z = G.zone, A = z?.act9; if (!A?.pits) return; A.fight = true; for (const it of A.pits) it.used = false; emit('toast', t('pit9.hint'), 'quest'); });
on('chiefFloor', () => { const it = G.zone?.act9?.great; if (it) { it.used = false; ring(it.x, it.z, 6, 0xfff0c0, 1.2); } });
USE_DONE.great9 = (z, it) => {
  if (it.covered) return;
  cover9(it, true); it.used = true;
  for (const p of z.act9.pits) { cover9(p, true); p.used = true; }
  Audio.sfx('slam', { x: it.x, z: it.z }); shake(0.5); ring(it.x, it.z, 15, 0x2a2838, 1.4);
  emit('great9', it, z);
};
on('bossRest', (kind, a) => {
  if (kind !== 'chief' || G.zone?.id !== 'hollow' || a?.echo) return;
  const z = G.zone, A = z.act9; A.fight = false;
  for (const p of A.pits) { cover9(p, true); p.used = true; }
  if (A.great) { cover9(A.great, true); A.great.used = true; }
  if (A.cradle) A.cradle.used = false;
  for (const b of z.actors) if (b.def?.kalli && !b.dead && !b.boss) { b.aggro = false; sleep9(b); }
  emit('toast', t('q.chiefDown'), 'big'); emit('say', 'd.chief.rest'); Audio.mood({ rest: 1 });
  later(10, () => { Audio.mood({ rest: 0 }); if (G.zone?.id === 'hollow') Audio.music(ZONES.hollow.music); });
});
// the Cradle covered (the hero's own light, with Halda's lid): the Hollow is all dark for a while, the small ones lie
// down, and the story takes it from there (story.js 'dark9')
USE_DONE.cradle9 = (z, it) => {
  if (it.used) return;
  it.used = true; G.hero.flags.dark9 = true; z.act9.night = 16;
  Audio.sfx('lanternDrink', { x: it.x, z: it.z }); ring(it.x, it.z, 12, 0x101018, 1.6);
  let i = 0; for (const s of z.act9.small || []) later(2 + (i++) * 1.4, () => { if (G.zone === z) small9(s, true); });
  writeSave(); emit('dark9', it, z);
};
// how dark the Hollow is where she stands: a covered cavern, the Sawpit by its cracks, all of it while the Cradle is covered
function hollowAtmos(z, dt) {
  const A = z.act9, pl = G.player, F = G.hero.flags, S = z.L.spots; if (!pl) return;
  let want = 0;
  for (const c of z.L.caves || []) if (F['crack' + c.k] && inCave9(c, pl.x, pl.z)) want = 1;
  if (S.arena && Math.hypot(pl.x - S.arena.x, pl.z - S.arena.z) < S.arena.r + 3) { const n = A.pits.filter((p) => p.covered).length + (A.great?.covered ? 2 : 0); want = n / 6; }
  if (A.night > 0) { A.night -= dt; if (A.night <= 0) emit('dark9End', z); }
  const k0 = A.dark, k1 = k0 < 0 ? want : k0 + clamp(want - k0, -dt * 0.8, dt * 0.8), nt = A.night > 0 ? clamp(Math.min(A.night, 16 - A.night) / 2, 0, 1) : 0;
  if (k1 === k0 && nt === A.nt) return;
  A.dark = k1; A.nt = nt;
  const sm = k1 * k1 * (3 - 2 * k1);
  let atm = sm <= 0.001 ? (A.fight ? ATMOS.hollowFight : ATMOS.hollow) : sm >= 0.999 ? ATMOS.hollowDark : mixAtmos(ATMOS.hollow, ATMOS.hollowDark, sm);
  if (nt > 0) atm = mixAtmos(atm, ATMOS.hollowNight, nt);
  setAtmosphere(atm);
}
function hollowTick(z, dt) {
  const A = z.act9, F = G.hero.flags;
  hollowAtmos(z, dt);
  for (const s of A.small || []) { s.av.group.position.set(s.x, 0, s.z); s.av.group.rotation.y = s.rot; if (!s.down) s.av.update(dt, { speed: 0 }); }
  // the people of a covered cavern who are not fighting lie down (once: woken, they stay up)
  if (NET.mode !== 'guest' && (A.sleepT -= dt) <= 0) {
    A.sleepT = 0.5;
    const dark = (z.L.caves || []).filter((c) => F['crack' + c.k]);
    if (dark.length) for (const a of z.actors) if (a.def?.kalli && !a.boss && !a.dead && !a.dormant && !a.aggro && !a.slept9 && !(a.counting > 0) && dark.some((c) => inCave9(c, a.x, a.z))) sleep9(a);
  }
}
// on a co-op guest's page as the host's flags come (net/coop.js presenceAgain): the fires, the windbreaks, the High Fire
// once he rests, the cracks (the fights' own state, the High Fire lit and the pits covered, is each page's)
export function act9Presence(z) {
  const A = z?.act9, F = G.hero.flags; if (!A) return;
  for (const it of A.fires) { const st = F['break9_' + it.k] ? 2 : F['fire9_' + it.k] ? 1 : 0; if (st !== it.st) fire9Look(z, it); }
  if (A.echoK) return;
  if (A.high && F.mandraRest && A.high.st !== 2) high9Look(z, A.high, 2);
  for (const it of A.cracks) if (!!F['crack' + it.k] !== it.covered) cover9(it, !!F['crack' + it.k]);
  if (F.chiefRest) { for (const p of A.pits) cover9(p, true); if (A.great) cover9(A.great, true); if (A.cradle) A.cradle.used = !!F.dark9; }
}
function act9Tick(z, dt) {
  // (an echo's fight left without its end, her death or a wake out of it: the place is put back as the act left it)
  { const A = z.act9; if (A.echoK && (A.echoT -= dt) <= 0 && !(z.boss && !z.boss.dead && z.boss.echo)) echo9Clear(z, A.echoK); }
  if (z.id === 'ridge') { wind9Tick(z, dt); const it = z.act9.high; if (it?.cool > 0 && (it.cool -= dt) <= 0 && it.st === 0 && z.act9.fight) it.used = false; }
  if (z.id === 'hollow') hollowTick(z, dt);
}
if (import.meta.env?.DEV && typeof window !== 'undefined') window.__act9 = { lee9, fires9, cracks9, warmAt, getLightPool, USE_DONE };
function goatTrack(z) {
  const L = z.L; if (L.exits.some((e) => e.to === 'thaw')) return;
  if (!((G.hero.act6 ?? -1) >= 0 || G.hero.flags.call7)) return;
  const w = L.spots.waypoint || L.start, p = z.map.nearestFloor(w.x + 4, w.z + 1, 4); if (!p) return;
  const e = { x: p.x, z: p.z, to: 'thaw', label: 'exit.thaw', locked: 'haldaOut', act7: true };
  L.exits.push(e);
  z.interact.push({ kind: 'exit', to: e.to, x: e.x, z: e.z, r: 2.4, prompt: e.label, locked: e.locked, use: () => takeExit(z, e) });
}
// the props as the flags have them, on every entry (the zone is cached): each interact takes its prop (it.mesh), the weirs
// open and the winches free as turned, the lookouts' fires at their ranks, the cornices as the chutes stand
function dress7(z) {
  const F = G.hero.flags, A = z.act7, P = z.lvl.act7; if (!A || !P) return;
  const by = (list, k) => (list || []).find((p) => p.i === k)?.mesh || null;
  for (const it of A.weirs) { it.mesh = by(P.weirs, it.k); it.mesh?.userData.setOpen?.(!!F['weir' + it.k]); }
  for (const it of A.winches) { it.mesh = by(P.winches, it.k); const free = !!F['winch' + it.k]; it.mesh?.userData.setIce?.(free ? 0 : 1); }
  for (const it of A.levers) it.mesh = by(P.levers, it.k);
  if (A.hearth) A.hearth.mesh = P.hearth || null;
  const R7 = fires7(), off = z.id === 'tarn' ? 3 : 0;
  for (const it of A.lookouts) { it.mesh = by(P.lookouts, it.k + off) || by(P.lookouts, it.k); it.mesh?.userData.setRank?.(R7[it.k + off - 1] || 0); }
  for (const c of P.cornices || []) c.mesh?.userData.setArmed?.(true);
}
// (the two fights draw the camera back a little, the zone's fight row, and give it back when they rest: the shade's ease
// goes on from the row in force, sun7.js sunAtmos)
{ const f = (a) => { const z = G.zone; if (z?.act7 && (a?.kind === 'kallisto' || a?.kind === 'kelados')) sunAtmos(z, z.id + 'Fight'); }; on('bossIntro', f); on('bossBack', f); }
on('bossRest', () => { if (G.zone?.act7) sunAtmos(G.zone, null); });
on('weir7', (it) => { it.mesh?.userData.setOpen?.(true, true); });
on('winch7', (it) => { it.mesh?.userData.setIce?.(0); it.mesh?.userData.setTurn?.(1); });
on('chuteSpent', (f) => { const c = G.zone?.lvl?.act7?.cornices?.find((q) => q.k === f.i); c?.mesh?.userData.setArmed?.(false); c?.tongue?.userData.setK?.(1); });
on('chuteArmed', (f) => { const c = G.zone?.lvl?.act7?.cornices?.find((q) => q.k === f.i); c?.mesh?.userData.setArmed?.(true); c?.tongue?.userData.setK?.(0); });
on('fireRank', (n, rank, before, it) => { it?.mesh?.userData.setRank?.(rank); });
// a boulder broken by Kallisto's echo (ai.js breakBoulder7): its mesh goes; echoes7 puts it back for the next day's echo
const boulderMesh7 = (z, b) => (z?.lvl?.act7?.props?.boulder || []).find((m) => Math.hypot(m.position.x - b.x, m.position.z - b.z) < 0.8) || null;
on('boulder7Broken', (b) => { const m = boulderMesh7(G.zone, b); if (m) m.visible = false; });
// the two echoes after the act (once a day each, story.js 'echo'): Kallisto by her den in the green bowl, Kelados below his
// seat once the lake is let down. They rest again; nothing of the story is touched
function echoes7(z) {
  const F = G.hero.flags, S = z.L.spots;
  if (!F.act7 || z.interact.some((it) => it.kind === 'echo')) return;
  if (z.id === 'thaw' && z.mode === 'green') {
    // (the boulders an earlier echo broke stand again: six windows each time; the zone is cached between days)
    for (const b of S.boulders || []) if (b.den && b.broken) { b.broken = false; z.map.close(b.cells || [], false); const m = boulderMesh7(z, b); if (m) m.visible = true; }
    const e = S.echo || S.den || S.arena; const p = e && z.map.nearestFloor(e.x, e.z, 4); if (p) echoAt(z, 'kallisto', p.x, p.z);
  }
  if (z.id === 'tarn' && z.mode === 'let' && S.seat) { const p = z.map.nearestFloor(S.seat.x, S.seat.z + 5, 4); if (p) echoAt(z, 'kelados', p.x, p.z); }
}
// an Icebound asleep in its ice: the Cradle held to the block for 1.5 s (less with Lamplight) wakes it (ai.js 'iceMelt').
// The touch follows the sleepers as they are, checked twice a second
function iceTouch7(z, dt) {
  if ((z.iceT = (z.iceT || 0) - dt) > 0) return; z.iceT = 0.5;
  const want = G.actors.filter((a) => a.icebound && a.dormant && !a.dead);
  for (let i = z.interact.length - 1; i >= 0; i--) { const it = z.interact[i]; if (it.kind === 'iceMelt7' && !want.includes(it.a)) z.interact.splice(i, 1); }
  for (const a of want) if (!z.interact.some((it) => it.kind === 'iceMelt7' && it.a === a)) {
    const it = { kind: 'iceMelt7', a, x: a.x, z: a.z, r: 2.6, prompt: 'ice.melt', use: () => touch(1.5 / (1 + lampBonus() / 100), it, 1.0, () => { it.used = true; emit('iceMelt', it); }) };
    z.interact.push(it);
  }
}
// per frame in an Act VII zone (the clouds, the chutes, the holds: systems', as they land)
function act7Tick(z, dt) {
  iceTouch7(z, dt);
  sunTick(z, dt);   // Sun and Shade: the clouds sail (sun7.js)
  firesTick(z, dt);}
export { WIND };
