// Per-zone lighting and fog. Act V keys (missing keys read 0): aur, aurDark (the aurora's brightness, and how black it has
// gone: gfx.js hands them to sea.js), drift (0-1: the hemisphere light wanders toward the aurora's green), aurCol (the
// aurora's colour, [r, g, b] linear: the coast's green when missing; the true aurora greener and whiter). Act VI's:
// driftCol (what the hemisphere wanders toward instead of the aurora's green), driftCol2 (a second colour driftCol itself
// wanders toward: the Drained Sea's green going white and back).
import * as THREE from 'three';
export const ATMOS = {
  town: { fog: 0x0e1424, density: 0.018, sky: 0x7a8cbe, ground: 0x2e2418, hemi: 1.15, moon: 0xb8c8ff, moonI: 1.5, exposure: 1.15, heroI: 18, heroRange: 13, zoom: 1.05 },
  forest: { fog: 0x0a1612, density: 0.028, sky: 0x5a7a7e, ground: 0x1a180e, hemi: 0.95, moon: 0xb0c8e8, moonI: 1.1, exposure: 1.25, heroI: 34, heroRange: 16, zoom: 1 },
  crypt: { fog: 0x020305, density: 0.045, sky: 0x2a3248, ground: 0x0c0a08, hemi: 0.22, moon: 0x8090b0, moonI: 0.0, exposure: 1.3, heroI: 34, heroRange: 13, zoom: 1 },
  pass: { fog: 0x1a2232, density: 0.022, sky: 0x8a9cc8, ground: 0x3a3a44, hemi: 1.05, moon: 0xc8d8ff, moonI: 1.6, exposure: 1.1, heroI: 26, heroRange: 14, zoom: 1.05 },
  halls: { fog: 0x0a0503, density: 0.034, sky: 0x3a2a24, ground: 0x140c08, hemi: 0.3, moon: 0xff9a60, moonI: 0.0, exposure: 1.3, heroI: 30, heroRange: 13, zoom: 1, heroColor: 0xffb070 },
  // Act III: an autumn held still under a low gold sun; after the First Autumn the air clears and the light turns copper
  weep: { fog: 0x33280f, density: 0.024, sky: 0xd8b070, ground: 0x2e200e, hemi: 1.05, moon: 0xffd898, moonI: 1.55, exposure: 1.35, heroI: 22, heroRange: 13, zoom: 1.05 },
  weepAutumn: { fog: 0x302418, density: 0.021, sky: 0xc89a70, ground: 0x2c1c10, hemi: 1.05, moon: 0xffcc90, moonI: 1.6, exposure: 1.32, heroI: 22, heroRange: 13, zoom: 1.05 },
  // inside the First Oak: dark, warm and close; the channels and cocoons give the light
  heart: { fog: 0x0c0804, density: 0.038, sky: 0x6a4420, ground: 0x140c06, hemi: 0.42, moon: 0xffb060, moonI: 0.0, exposure: 1.4, heroI: 30, heroRange: 13, zoom: 1, heroColor: 0xffc890 },
  heartAutumn: { fog: 0x0e0a06, density: 0.034, sky: 0x7a5430, ground: 0x160e08, hemi: 0.48, moon: 0xffc890, moonI: 0.3, exposure: 1.4, heroI: 30, heroRange: 13, zoom: 1, heroColor: 0xffc890 },
  gate: { fog: 0x0a0612, density: 0.035, sky: 0x5a3a7a, ground: 0x120a10, hemi: 0.55, moon: 0xc0a0ff, moonI: 0.6, exposure: 1.2, heroI: 34, heroRange: 14, zoom: 1 },
  // Act IV: the Field of Ash under a dull red sun behind the ash (the Cradle is the light that matters); after the
  // Unmaking the sky clears to stars; at the new fire's dawn the light comes back warm
  ashfield: { fog: 0x1c1816, density: 0.028, sky: 0x5a4a46, ground: 0x1c1612, hemi: 0.62, moon: 0x9a5a48, moonI: 0.55, exposure: 1.28, heroI: 24, heroRange: 10, zoom: 1, heroColor: 0xffb070 },
  ashfieldStars: { fog: 0x0e121a, density: 0.022, sky: 0x46567a, ground: 0x12141a, hemi: 0.5, moon: 0x8aa4d8, moonI: 0.7, exposure: 1.28, heroI: 22, heroRange: 10, zoom: 1, heroColor: 0xffc890 },
  ashfieldDawn: { fog: 0x2c2a30, density: 0.018, sky: 0xc8a0a0, ground: 0x2a2420, hemi: 0.95, moon: 0xffd8a8, moonI: 1.3, exposure: 1.2, heroI: 20, heroRange: 13, zoom: 1.05 },
  // inside the Black Anvil: a banked forge, warming with each breath of the Great Bellows (heatAtmos); cold after the Unmaking
  forge: { fog: 0x0e0705, density: 0.032, sky: 0x4a2014, ground: 0x160b07, hemi: 0.42, moon: 0xff7a40, moonI: 0.12, exposure: 1.32, heroI: 26, heroRange: 11, zoom: 1, heroColor: 0xffb070 },
  forgeHot: { fog: 0x2a1206, density: 0.029, sky: 0x7a3016, ground: 0x24100a, hemi: 0.55, moon: 0xff8a40, moonI: 0.28, exposure: 1.34, heroI: 26, heroRange: 11, zoom: 1, heroColor: 0xffb070 },
  forgeCold: { fog: 0x1a1a1c, density: 0.03, sky: 0x40404a, ground: 0x121214, hemi: 0.45, moon: 0x9aa0b0, moonI: 0.15, exposure: 1.28, heroI: 26, heroRange: 11, zoom: 1, heroColor: 0xffc890 },
  // Act V: the Frozen Coast under the green aurora (its light drifting over the snow); the arrival with the horizon open;
  // the black aurora after the Freeze; the true aurora once the sea is lit. (The hero's light is weaker than on the ash:
  // snow gives back four times what ash does, and at the ash's strength her pool burnt to a white disc. And a lantern's warm
  // white, not amber: on the cold ice and the wet flats an amber pool read as mud)
  coast: { fog: 0x0b1416, density: 0.02, sky: 0x4a6a78, ground: 0x1a2024, hemi: 0.85, moon: 0xb8d8c8, moonI: 1.0, exposure: 1.2, heroI: 15, heroRange: 11, zoom: 1.05, heroColor: 0xffe0c0, aur: 0.8, aurDark: 0, drift: 0.55 },
  // (after the Freeze the night itself is another: the sky gone violet-black, the moon cold and weak, the fog closing in
  // toward black; the hero's warm light, the lit hearth and the sea-lights are all the warmth there is)
  coastFrozen: { fog: 0x06070e, density: 0.027, sky: 0x2c2e4c, ground: 0x0e0e18, hemi: 0.5, moon: 0x8c96d8, moonI: 0.6, exposure: 1.08, heroI: 18, heroRange: 11.5, zoom: 1.05, heroColor: 0xffd4a8, aur: 0.35, aurDark: 1, drift: 0 },
  // the Farthest Light under the black aurora; the Skotos fight (closer), its Night; the true aurora after the naming
  farlight: { fog: 0x070a10, density: 0.026, sky: 0x2a3448, ground: 0x101418, hemi: 0.6, moon: 0x8a9ac8, moonI: 0.7, exposure: 1.3, heroI: 17, heroRange: 10, zoom: 1, heroColor: 0xffe0c0, aur: 0.3, aurDark: 1, drift: 0 },
  farlightNight: { fog: 0x020304, density: 0.05, sky: 0x1a2030, ground: 0x08090c, hemi: 0.2, moon: 0x6a7aa8, moonI: 0.1, exposure: 1.3, heroI: 20, heroRange: 10, zoom: 1.25, heroColor: 0xffcf9c, aur: 0, aurDark: 1, drift: 0 },
  farlightAurora: { fog: 0x0a1414, density: 0.018, sky: 0x5a7c88, ground: 0x121a18, hemi: 0.95, moon: 0xb8d0d8, moonI: 1.0, exposure: 1.25, heroI: 15, heroRange: 11, zoom: 1, heroColor: 0xffe0c0, aur: 1, aurDark: 0, drift: 0.3, aurCol: [0.32, 1.0, 0.62] }
};
ATMOS.coastCine = { ...ATMOS.coast, density: 0.008 };
// once the sea is lit: the true aurora, greener and whiter, its light on the snow (the hemisphere green)
ATMOS.coastAurora = { ...ATMOS.coast, sky: 0x5a9682, ground: 0x142420, fog: 0x0c1c18, hemi: 1.05, moon: 0xc4ecd6, moonI: 1.1, aur: 1, drift: 0.7, aurCol: [0.32, 1.0, 0.62] };
ATMOS.farlightFight = { ...ATMOS.farlight, zoom: 1.25 };
// Whitecliff once the sea is lit: the true aurora over the beacon hill (G_AUR at half), the hemisphere drifting green
ATMOS.townAurora = { ...ATMOS.town, aur: 0.5, drift: 0.45, aurCol: [0.32, 1.0, 0.62] };
// Act VI (docs/act6-design.md, Zones): the Drained Sea under the vault, the aurora's green coming down through the ice
// onto the hemisphere and nothing reflecting it (aur 0); the coal's warm white for the hero (the Carried Fire). Its cines
// with the fog thinned so the vault reads; inside the Wreck Heap, closer and darker, the lure the brightest thing there.
// The Bottom of the Gates darker still; the Hearth in the Shade's last form near black (eased in over 2 s with mixAtmos:
// the Hearth's fire, the stones and the named lamps the light); once her fire burns, the Bottom warm
ATMOS.drained = { fog: 0x060a10, density: 0.03, sky: 0x203040, ground: 0x0c1014, hemi: 0.55, moon: 0x7aa8a0, moonI: 0.45, exposure: 1.25, heroI: 24, heroRange: 9, heroColor: 0xffe0b0, zoom: 1, aur: 0, aurDark: 0, drift: 0.55, driftCol: 0x7ad0a8, driftCol2: 0xe8f0ec };
// (the cines: the fog thinned and the aurora lit, which only the vault overhead takes (sea.js ICE_VAULT, on quality 1 and
// up), the keels' ice a little: at aur 0 the arrival's 'green vault' was a flat dark lid)
ATMOS.drainedCine = { ...ATMOS.drained, density: 0.012, aur: 0.6 };
ATMOS.mere = { ...ATMOS.drained, density: 0.034, hemi: 0.45 };
// (aurCol below: no aurora reaches the Bottom, and the Skotos's skin (sea.js skotosSkin) lights its fresnel with it: the
// Hands on the Stair and the Shade's forms rimmed in the dark's own violet, not the coast's green)
ATMOS.bottom = { fog: 0x040508, density: 0.036, sky: 0x141822, ground: 0x0a0b0e, hemi: 0.4, moon: 0x6a8090, moonI: 0.25, exposure: 1.3, heroI: 24, heroRange: 9, heroColor: 0xffe0b0, zoom: 1, aur: 0, aurDark: 0, drift: 0, aurCol: [0.34, 0.27, 0.62] };
ATMOS.hearthDark = { ...ATMOS.bottom, hemi: 0.25, moonI: 0.1 };
ATMOS.bottomLit = { ...ATMOS.bottom, fog: 0x0e0a08, density: 0.028, hemi: 0.6, exposure: 1.2, drift: 0.5, driftCol: 0xffc890 };
// Act VII (docs/act7-design/40-production.md, The look: daylight): the first rows of day. `thaw`, a spring morning over the
// Melts, and `tarn`, noon on the snowfield of the Hanging Lake. New keys, read by gfx.js setAtmosphere: sun [x, y, z], the
// directional light's offset from the hero (a row without it keeps the shipped (-12, 30, 6)); day: true, the row is
// daylight (gfx.js DAY: the tells' day forms, fx.js, pickups.js, build.js). The hero's light stays in the scene at no
// strength (heroI 0). mixAtmos copies sun and day whole from its second row, so a mix never swings the sun
ATMOS.thaw = { fog: 0x9fb6c6, density: 0.012, sky: 0xbcd6f2, ground: 0x4c5e38, hemi: 1.25, moon: 0xfff0d2, moonI: 2.3, exposure: 1.0, heroI: 0, heroRange: 13, zoom: 1.05, sun: [-18, 22, 10], day: true };
ATMOS.tarn = { fog: 0xc6d6e6, density: 0.010, sky: 0xd2e6ff, ground: 0xa2b2ca, hemi: 1.1, moon: 0xfff8ea, moonI: 2.1, exposure: 0.92, heroI: 0, heroRange: 13, zoom: 1.05, sun: [-6, 32, 4], day: true };
// (under a cloud: less sun, a greyer sky, the same sun's place; eased to over a third of a second with mixAtmos)
// Act VIII: early autumn over reaped fields, a warmer and lower sun, a dusty horizon (docs/act8-design.md)
ATMOS.tinder = { ...ATMOS.thaw, fog: 0xd6c8a4, density: 0.011, sky: 0xc8d6e8, ground: 0x6e5e34, moon: 0xffe6b8, sun: [-20, 18, 12] };
// the Vigil House: its Yard in the plain's daylight; under a roof whose fire still burns, a house without windows (the
// hero's own light comes back there, warm; mixAtmos keeps the sun's place and the day flag from the second row)
ATMOS.vigil = { ...ATMOS.tinder, fog: 0xc8c0a8, density: 0.012, ground: 0x6a6458 };
ATMOS.vigilDark = { ...ATMOS.vigil, fog: 0x0c0a0c, density: 0.03, sky: 0x4a4658, ground: 0x16120e, hemi: 0.36, moonI: 0.22, exposure: 1.22, heroI: 22, heroRange: 12, heroColor: 0xffe0b0 };
ATMOS.vigilFight = { ...ATMOS.vigil, zoom: 1.2 };
// Act IX (docs/act9-design.md): night again. The Ridge of Fires at midwinter: snow under the true aurora, the hero's own
// light back, the fires the warm things on the screen. The Hollow under the roots: amber light coming up through the
// cracks in its floor (warm, brown, never blue); a cavern whose crack is covered goes dark and only her light is left
ATMOS.ridge = { fog: 0x070c14, density: 0.02, sky: 0x3a5a6c, ground: 0x0c1216, hemi: 0.3, moon: 0x8aa4d8, moonI: 0.42, exposure: 1.0, heroI: 14, heroRange: 11, zoom: 1.05, heroColor: 0xffe0c0, aur: 0.6, aurDark: 0, drift: 0.4, aurCol: [0.32, 1.0, 0.62] };
ATMOS.ridgeFight = { ...ATMOS.ridge, zoom: 1.22 };
ATMOS.hollow = { fog: 0x1c1008, density: 0.024, sky: 0x7a5432, ground: 0x2c1c10, hemi: 0.72, moon: 0xffc888, moonI: 0.55, exposure: 1.18, heroI: 8, heroRange: 11, heroColor: 0xffe0b0, zoom: 1, aur: 0, aurDark: 0, drift: 0 };
ATMOS.hollowDark = { ...ATMOS.hollow, fog: 0x050608, sky: 0x1c1e2a, ground: 0x0a0a0e, hemi: 0.3, moonI: 0.14, exposure: 1.25, heroI: 22, heroRange: 12 };
ATMOS.hollowFight = { ...ATMOS.hollow, zoom: 1.2 };
// (the Cradle covered: her own light is under Halda's lid, and there is no other)
ATMOS.hollowNight = { ...ATMOS.hollowDark, hemi: 0.1, moonI: 0.04, heroI: 0.8, heroRange: 5, exposure: 1.0 };
ATMOS.thawShade = { ...ATMOS.thaw, hemi: 0.95, moonI: 1.1, sky: 0xaebccc };
ATMOS.tarnShade = { ...ATMOS.tarn, hemi: 0.95, moonI: 1.1, sky: 0xbcc8d8 };
ATMOS.thawCine = { ...ATMOS.thaw, density: 0.006 };
ATMOS.tarnCine = { ...ATMOS.tarn, density: 0.005 };
ATMOS.thawFight = { ...ATMOS.thaw, zoom: 1.2 };
ATMOS.tarnFight = { ...ATMOS.tarn, zoom: 1.25 };
// (the ending: the sun low and gold over the lake)
ATMOS.tarnGold = { ...ATMOS.tarn, moon: 0xffd49a, moonI: 1.7, sky: 0xe8c8a0 };
// Whitecliff by day (the story's hook and its ending): a warm morning, and a gold dusk with the sun low in the west. From
// the town's row: its zoom and the hero's reach; the light is the thaw's, a little under it (the town's ground is dark
// leaf litter and cobble, its plaster pale)
ATMOS.townMorning = { ...ATMOS.town, fog: 0xa8b8c4, density: 0.012, sky: 0xc4d8ee, ground: 0x5a5440, hemi: 1.15, moon: 0xffe8c4, moonI: 2.0, exposure: 1.0, heroI: 0, sun: [-20, 20, 8], day: true };
// (Act XII: midday, and snow: a low white sky, no shadow to speak of, the lamps still lit because nobody got up to put them out)
ATMOS.townSnow = { ...ATMOS.town, fog: 0xc2cad8, density: 0.0155, sky: 0xd4deee, ground: 0x8a90a0, hemi: 1.2, moon: 0xf4f0ea, moonI: 0.95, exposure: 0.98, heroI: 0, sun: [-8, 24, 10], day: true };
ATMOS.townDusk = { ...ATMOS.town, fog: 0xb09a84, density: 0.013, sky: 0xe8c8a0, ground: 0x4a3c30, hemi: 1.0, moon: 0xffc888, moonI: 1.8, exposure: 1.0, heroI: 0, sun: [-26, 13, 6], day: true };
// Act X (docs/act10-design.md, The look): the brightest rows of the game. High noon in high summer: a pale hot sky, the sun
// nearly overhead (short hard shadows), the ground's bounce straw-gold on the Floors and pale stone in the gully; no hero
// light by day (the Tindergrass's rule)
ATMOS.floors = { ...ATMOS.tinder, fog: 0xe6dcc0, density: 0.009, sky: 0xd4e2f2, ground: 0x7a6a3c, hemi: 1.32, moon: 0xfff4d8, moonI: 2.6, sun: [-6, 26, 5] };
ATMOS.floorsFight = { ...ATMOS.floors, zoom: 1.2 };
ATMOS.gully = { ...ATMOS.floors, fog: 0xdcd8c8, sky: 0xcfe0f4, ground: 0x6e6a52, sun: [-10, 24, 9] };
ATMOS.gullyFight = { ...ATMOS.gully, zoom: 1.2 };
// Act XI (docs/act11-contract.md §3-4, docs/act11-design.md "The look"): the game's first dusk, then a moonlit night. Every
// shadow of the act is drawn (build11.js), pointing away from the row's sun. The Reedbeds: a low warm sun in the west (all
// shadows long and pointing east), a rose-gold sky on the ground's bounce, a thin violet-blue haze; daylight's rules still
// (day: the tells' day forms; no hero light), as Whitecliff's dusk. The Bridge: night under a large low moon in the east
// (the shadows now point west), cold silver-blue on the new stone, deep blue fog, the hero's own light back (Act IX's
// night). Every number here is the look gate's to set
ATMOS.reeds = { fog: 0x8a7c9e, density: 0.012, sky: 0xe8a888, ground: 0x3e2e24, hemi: 0.84, moon: 0xff9a58, moonI: 2.3, exposure: 0.96, heroI: 0, heroRange: 13, zoom: 1.05, sun: [-26, 7, 2], day: true };
ATMOS.reedsFight = { ...ATMOS.reeds, zoom: 1.2 };
ATMOS.bridge = { fog: 0x0a1424, density: 0.019, sky: 0x40587a, ground: 0x0e1218, hemi: 0.42, moon: 0xb8cce8, moonI: 1.3, exposure: 1.05, heroI: 14, heroRange: 11, zoom: 1.05, heroColor: 0xffe0c0, aur: 0, aurDark: 0, drift: 0, sun: [24, 8, -2] };
ATMOS.bridgeFight = { ...ATMOS.bridge, zoom: 1.2 };
// Act XII (docs/act12-contract.md §4, docs/act12-design.md "The look"): the game's first dawn. The Almond Terraces in first
// light: a low rose sun in the east (every snow slope that faces it rose, the hollows blue), a thin lilac haze; by day's
// rules (day: the tells' day forms; no hero light). Winterfold in the blue hour before sunrise, and the sky's two steps up
// at each third of Winter's life; its sunrise (winterfoldDay) and the Terraces' morning (almondsDay) stay after the act.
// Every number here is the look gate's to set
ATMOS.almonds = { fog: 0xd8b0b0, density: 0.0125, sky: 0xacb0dc, ground: 0xa07c88, hemi: 0.84, moon: 0xffa06c, moonI: 3.7, exposure: 0.95, heroI: 0, heroRange: 13, zoom: 1.05, sun: [24, 12, -5], day: true };
ATMOS.almondsFight = { ...ATMOS.almonds, zoom: 1.2 };
ATMOS.almondsDay = { ...ATMOS.almonds, fog: 0xd8cfd0, density: 0.010, sky: 0xcfdcf4, ground: 0x6c7450, hemi: 1.16, moon: 0xffe2b8, moonI: 2.3, exposure: 0.96, sun: [20, 18, -6] };
ATMOS.winterfold = { fog: 0x3a4a72, density: 0.0165, sky: 0x6c86c4, ground: 0x3c4a72, hemi: 0.86, moon: 0x9ab4f0, moonI: 0.7, exposure: 1.0, heroI: 9, heroRange: 11, heroColor: 0xffe0c0, zoom: 1.05, aur: 0, aurDark: 0, drift: 0, sun: [16, 16, 10], day: true };
ATMOS.winterfoldFight = { ...ATMOS.winterfold, zoom: 1.2 };
ATMOS.winterfold1 = { ...ATMOS.winterfoldFight, fog: 0x7a78a4, sky: 0x9aa4d8, ground: 0x565c84, hemi: 0.94, moon: 0xe8a0a8, moonI: 1.15, heroI: 5, sun: [22, 8, 8] };
ATMOS.winterfold2 = { ...ATMOS.winterfoldFight, fog: 0xc09aa8, density: 0.0135, sky: 0xc8b4d8, ground: 0x7a7090, hemi: 1.0, moon: 0xffa87a, moonI: 1.75, heroI: 2, exposure: 0.95, sun: [24, 8, 4] };
ATMOS.winterfoldDay = { ...ATMOS.winterfold, fog: 0xe6c8b0, density: 0.010, sky: 0xd8d4ec, ground: 0x7a7a6c, hemi: 1.12, moon: 0xffd49a, moonI: 2.35, exposure: 0.95, heroI: 0, sun: [24, 12, 2] };
// an atmosphere between a and b (k 0-1): colours in linear light, numbers straight (world.js eases with it)
const _ca = new THREE.Color(), _cb = new THREE.Color();
export function mixAtmos(a, b, k) {
  const o = {};
  for (const key in b) {
    const x = a[key] ?? b[key], y = b[key];
    if (typeof y !== 'number') o[key] = y;
    else if (key === 'fog' || key === 'sky' || key === 'ground' || key === 'moon' || key === 'heroColor' || key === 'driftCol' || key === 'driftCol2') o[key] = _ca.set(x).lerp(_cb.set(y), k).getHex();
    else o[key] = x + (y - x) * k;
  }
  return o;
}
// the Forge at heat k (0 banked .. 3 full breath; fractions blend; below 0 the cold forge)
const mixHex = (a, b, t) => { let o = 0; for (const sh of [16, 8, 0]) o |= Math.round(((a >> sh) & 255) + ((((b >> sh) & 255) - ((a >> sh) & 255)) * t)) << sh; return o; };
export function heatAtmos(k) {
  if (k < 0) return ATMOS.forgeCold;
  const A = ATMOS.forge, B = ATMOS.forgeHot, t = Math.min(k, 3) / 3, o = {};
  for (const key in A) o[key] = typeof A[key] !== 'number' ? A[key] : /fog|sky|ground|moon$|Color/.test(key) ? mixHex(A[key], B[key], t) : A[key] + (B[key] - A[key]) * t;
  return o;
}
