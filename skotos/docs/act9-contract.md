# Act IX «Οι Δώδεκα Νύχτες»: the contract

1 December 2026. Written from `docs/act9-design.md`. Every name, number, flag, event and file of the act is here; a
stage that needs another adds it here in the same commit. Numbers marked *first pass* are the bot's to tune in stage E
(and the owner's to judge in play). Act VIII had no contract of its own; this one follows Act VII's (`act7-contract.md`)
in a shorter form.

## 1. The frame

- **From:** a save at quest 55 with `act8` (`hero.act8 >= 0` or `flags.act8`). Act IX's quests are 56-62; its end state
  is 63. `questText` caps at 63 (story.js `Math.min(G.hero.quest, 63)`).
- **The way in:** the Shepherds' Path, a lane out of Whitecliff's south-west (gen.js, cut last with no draws, as Acts
  III, IV and VIII cut theirs: nothing else in the village moves), a signpost and a lamp; its exit is pushed by the world
  once quest 56 is reached (world9.js `shepherdsPath`, label `exit.folds`).
- **Levels:** `folds` 52, `burrows` 55. Hero cap 50 + Mastery, as Act VIII.
- **Damage rows:** `HAZ9` = `HAZ8` with the creatures' life x1.15 and blows x1.12 (*first pass*); `HAZ_ACT[9] = HAZ9`.
- **Formats** (the release commit only, stage E): `SAVE_FMT` 5 (a v29 page refuses a hero holding `act9` or Act IX's
  blessing: save.js `newer`), co-op `VER` 10. Until then `SAVE_FMT` stays 4 and `VER` 9.
- **Nothing downloaded.** Bodies: `goblin`, `goblinArcher`, `goblinShaman`, `wolf`, `troll` (boot group `act1`) and
  `worm` (group `act9` = `['worm']`, the GLB Acts II and VII already ship). Layers: the rime pack's snow (`folds`) and the
  deep pack's stone (`burrows`).

## 2. Files and who owns what

| file | what | new / touched |
|---|---|---|
| `src/world/gen9.js` | `genFolds(seed)`, `genBurrows(seed)` on gen7's frame (`daylight7`, `finish7`, `settle7`) | new |
| `src/world/build9.js` | `act9Level(L, lvl)`: huts (build7 `hut`, snow roofs, doorway glow), fold walls (Act VIII's dry-stone code, snow-capped), the Great Fold, holes, seed sacks, roosters, cracks with their lids and light, the coils, torches; kept as `lvl.act9` | new |
| `src/game/world9.js` | the zones' logic: `act9Zone`, `act9Enter`, `act9Tick`, raids, seeds, lids, coils, roosters, echoes, the Twelve Fires, `act9Presence`, `shepherdsPath` | new |
| `src/i18n/text9.js` | every Act IX string, `TEXT9` | new |
| `src/game/world.js` | `ZONES.folds`, `ZONES.burrows`, `READY.winter`, `zonePacks`, the generator and builder calls, the hooks into world9 | touched |
| `src/game/story.js` | quests 56-63 (the last block), `actComplete(9)`, `questText` | touched |
| `src/game/data.js` | `HAZ9`, the seven foes, the packs, `lame`, `stoicheio`, `BOONS[9]`, two legendaries, `LEG_FROM` rows | touched |
| `src/game/ai.js` | `LAME`, `STOICHEIO`, the counting daze, the snuff, the pilferer's run | touched |
| `src/world/build.js` | `ACT9`, `ground9` | touched |
| `src/world/atmos.js` | `ATMOS.folds`, `foldsDawn`, `burrows`, `burrowsDark` | touched |
| `src/world/gen.js` | the Shepherds' Path lane in Whitecliff | touched |
| `src/audio/audio.js` | themes `folds`, `burrows`, `lame`, `stoicheio`; the crow and the counting | touched |
| `src/gfx/fx.js` | ambients `folds` (snow at night, sparks from chimneys), `burrows` (gold motes), `burrowsDark` (dust) | touched |
| `src/gfx/creatures.js` | `ACT_FILES.act9 = ['worm']` | touched |
| `src/net/coop.js` | protocol 10's fields (`o.c9`), the act on a guest's page | touched (stage C) |
| `src/game/save.js`, `state.js`, `stats.js`, `ui/*` | `hero.act9`, the act's panel, the title's subtitle, the blessing | touched (stage D) |
| `tools/act9.mjs`, `tools/check-act9.mjs` | the act's scenarios and its layout check | new |
| `tools/balance-act.mjs`, `tools/coop.mjs` | `folds`, `burrows`, `lame`, `stoicheio`; `coop.mjs act9` | touched |

world9.js imports what it needs from world.js (`touch`, `spawnNpc`, `takeExit`, `echoAt`, ...) and world.js calls
world9's entry points only at run time (never while modules load), so the cycle is safe.

## 3. Zone 1: `folds` «Τα Χειμαδιά» / "The Winter Folds"

`ZONES.folds = { level: 52, music: 'folds', ambient: 'folds', atmos: 'folds', act: 9, pack: 'winter' }` (no `light`: the
night's own lighting, the hero's light and the fires).

**Layout** `genFolds(seed)`, 112 x 184, north at the top (the hero comes down the path from Whitecliff):
- `S.camp` at the north end (r 8): the Shepherds' Camp, Halda (`S.npcs.halda`), a fire, the waypoint, the exit to town.
- `L.road`: the Shepherds' Path winding down the middle to the Great Fold (trodden snow, `L.trail`).
- `S.huts` (12): `{ k: 1-12, x, z, rot, great: 1-3 | 0, hearth: { x, z }, door: { x, z }, rooster: { x, z } | null,
  holes: [{ x, z }] }`. Three great huts (one in each third of the valley, sides alternating, each with a yard of
  r 7, a rooster on its ridge and 3 holes 11-15 m round it); nine small huts (no rooster of their own: a small hut's crow
  is a cock in its yard, `rooster` its post; 1 hole 9-12 m away). The hearth stands inside the doorway's reach, outside
  the hut's blocked footprint (a hearth in the yard before the door), so a hero can always stand at it.
- `L.walls`: dry-stone runs (Act VIII's format `{ x0, z0, x1, z1 }`) round six to eight empty sheepfolds and along the
  path's steeper bends.
- `S.folds` (sheepfold rings, build7 `fold` r 3-4) as scenery; `S.sacks` (seed sacks, 10-14: three in each great yard,
  two in the Great Fold, one by most small huts, three on the path: about 20 a layout); `S.holes` (every hole, the huts' and 6-10 more in the
  open snow: where packs come from at night); `S.pines` and rocks on the valley's rims.
- `S.arena` (r 15) at the south end: the Great Fold, a ring of wall with two gaps (north, south), three roosters on posts
  in the wall (`S.roosters`, k 1-3, at 120°), two holes inside its rim (`S.arenaHoles`), two torches; `L.boss`.
- `S.greatHole` beside the Great Fold's south gap: the exit to `burrows` (`exit.burrows`, locked `lameRest`).
- `L.packs`: 14-18, tags `folds`, `foldsWolves`, `foldsBig`; none within 9 m of a hut's hearth.
- Checks (`check-act9.mjs`): every hut's hearth, door, every sack, the camp, the arena and the Great Hole reachable from
  the camp; no hearth on a blocked cell; no pack inside a yard; every hole on open floor.

**Ground** `ground9('folds')`: A the rime snow (`rime/snow`, fallback the deep's `snow`, then `leaves` faked white),
B the trodden snow, P the trodden snow lighter, W the rime sea-cliff greyed and lifted to winter granite; tint 0xd8d0c8
(warm), glint on, no aurora, no wet rims.

**Atmosphere** `ATMOS.folds`: a moonless snowy night, warm. `{ fog: 0x120f16, density: 0.02, sky: 0x4a4458, ground:
0x1c1a20, hemi: 0.72, moon: 0xa8a0c0, moonI: 0.65, exposure: 1.22, heroI: 18, heroRange: 12, zoom: 1.05, heroColor:
0xffc890 }` (*look gate*). `ATMOS.foldsDawn` for the end of the Lame One's fight and after the act: grey-rose. Ambient
`folds`: slow snow, no wind; sparks over lit chimneys.

## 4. Zone 2: `burrows` «Τα Λαγούμια» / "The Burrows"

`ZONES.burrows = { level: 55, music: 'burrows', ambient: 'burrows', atmos: 'burrows', act: 9, pack: 'winter' }`.

**Layout** `genBurrows(seed)`, 96 x 176, north at the top (the hero comes down the Great Hole):
- `S.camp` (r 8): the Hole's Foot, the waypoint, the way up (`exit.foldsUp` to `folds`, arriving at the Great Hole).
- Three caves (`L.caves` `{ k: 1-3, x0, z0, x1, z1, crack: { x, z, len, dir } }`), irregular (fbm-wandered walls), each
  ~30 x 24, joined by passages 3 wide; in each a crack (a fissure 4-6 m long) near its middle.
- `S.coils` (3): `{ k, x, z, cells: [[x, z]] }`, a coil of the serpent's body blocking the passage out of cave k (its
  cells shut on the map while cave k's crack is open: world9 `coilShut`).
- `S.arena` (r 15): the Great Crack's cave; `S.greatCrack` (a fissure across its north half), `S.sideCracks` (3, at the
  rim, k 1-3); `L.boss`.
- `S.sacks` (6-9: the host's stolen seed, in heaps by the cave walls), `S.beds` (straw beds, scenery), `S.heaps` (stolen
  things: pots, tools, a cart wheel: scenery).
- `L.packs`: two or three a cave (`burrows`), one `burrowsDeep` in the last passage.
- Checks: every crack and coil reachable once the caves before are dark; the arena reachable with all three coils gone.

**Ground** `ground9('burrows')`: the deep pack's cave floor (`cave`, fallback `dslab`, `mud`), B `dslab`, P `cave`
lighter, W `cavewall`; tint 0xc8b8a4. **Atmosphere** `ATMOS.burrows` (lit: warm gold, `{ fog: 0x2a1c0a, density: 0.03,
sky: 0x8a6a30, ground: 0x24180c, hemi: 0.6, moon: 0xffd890, moonI: 0.5, exposure: 1.3, heroI: 22, heroRange: 12, zoom: 1,
heroColor: 0xffd0a0 }`), `ATMOS.burrowsDark` (`{ fog: 0x050403, density: 0.04, sky: 0x2a2018, ground: 0x0c0806, hemi:
0.22, moon: 0x806040, moonI: 0, exposure: 1.3, heroI: 30, heroRange: 13, zoom: 1, heroColor: 0xffc890 }`); mixed by how
dark the hero's cave is (world9 `dark9`, as Act VIII's `dark8`).

## 5. The foes (data.js `MONSTERS`; `counts: true` = the Seeds take them)

| kind | Greek / English | body | role | hp | dmg | speed | notes |
|---|---|---|---|---|---|---|---|
| `kalik` | Καλικάντζαρος / Kalikantzaros | goblin | melee, quick | 1.3 | 1.05 | 5.0 | soot-black shaggy coat (tint 0x16120e, 0.9; rim 0xffb070 0.3), `counts`, `snuffs` |
| `kalikSling` | Σφεντονάς / Slinger | goblinArcher | ranged 11 m | 0.8 | 0.95 | 4.4 | `counts`; stones (proj `stone`, else `arrow`) |
| `kalikSoot` | Μουτζούρης / Sootface | goblinShaman | caster 10 m | 0.9 | 0.9 | 4.0 | throws soot (a pool 2 m, 4 s: slow 30%); snuffs from 6 m; `counts` |
| `kalikThief` | Κλεφτρόνι / Pilferer | goblin x0.75 | runner | 0.6 | 0.5 | 6.2 | a touch steals 3% of her gold (most 400) and it runs for the nearest hole; killed, the gold x1.5 drops; under, it is gone. One a pack at most; `counts` |
| `lykokantz` | Λυκοκάντζαρος / Wolfkin | wolf x1.15 | pack hunter | 1.6 | 1.2 | 6.0 | black, red-eyed rim; pounce; `counts` |
| `kalikBig` | Μαλλιαρός / Shag | troll x0.95 | brute | 5.0 | 2.2 | 3.6 | black shaggy, a log for a club; `counts` (2 s) |
| `serpeto` | Σερπετό / Creeper | worm x0.7 | burrower | 2.0 | 1.2 | 3.6 | the Stoicheio's brood: under the ground, rises, spits; never counts; only in the Burrows |

All `kalik*` in the Burrows' caves lie down when their cave goes dark (`sleeps: true` for the Sleep-and-Noise table of
Act VII/VIII). **Packs:** `folds` [kalik 4, kalikSling 1.5, kalikSoot 0.6, kalikThief 0.4], `foldsWolves` [lykokantz 1,
kalik 0.6], `foldsBig` [kalik 3, kalikBig 0.6, kalikSling 1], `raid` [kalik 4, kalikThief 0.5, kalikSoot 0.6],
`burrows` [kalik 3, kalikSling 1.3, kalikSoot 0.8, kalikBig 0.4], `burrowsDeep` [serpeto 1, kalik 1.5], `lameCall`
[kalik 1, kalikThief 0.25], `brood` [serpeto 1].

## 6. Mechanic 1: Hold till the Crow (world9 raids)

- A great hut's hearth (`kind: 'hearth9'`, prompt `hearth9.wake`, touch 1.0 s, a blow breaks it) is woken: flag
  `raid9_<k>` set at once is *not* saved; the raid begins: `z.act9.raid = { k, t: 0, len, next: 0, snuff: 0 }`.
- **Length** by difficulty (*first pass*): Wanderer 30 s, Warden 40 s, Hero 45 s, Nightmare and up 45 s. **Waves** every
  8 s from the hut's holes (a rising puff of snow, the holes' rims dark), 3 `raid` foes each (4 from Hero up, +1 for each
  hero past the first in co-op), at most 12 alive.
- **The snuff:** a foe with `snuffs` within 1.6 m of the hearth (or a `kalikSoot` within 6 m, casting) fills the hearth's
  snuff bar (2 s; it drains at 1/s when none is at it). Full: the fire is banked again (`hearth9Look(it, false)`), toast
  `raid9.snuffed`, the raid stops; the foes stay and fight; the hearth can be woken again at once.
- **The crow** (raid's end): the rooster flaps on its ridge, a crow (sfx `crow`), a ring of warm light 30 m; every
  `kalik*` and `lykokantz` within 30 m flees to its nearest hole (run, then sink: `a.fleeHole`); a foe that flees
  gives no experience and no loot (it is not slain). Flag `fold<k>` (1-3), toast `raid9.done` / `raid9.all`; the hut's doorway glows from now on,
  its hearth a warm pool (light.js pool, r 5) and the zone's checkpoint.
- A small hut (the Twelve Fires) is the same with `len` 15 s and one wave of 3; flag `hut9_<k>` (k 4-12).
- Bus: `raid9Start(it, z)`, `raid9Snuff(it, z)`, `raid9Crow(it, z, n)`.

## 7. Mechanic 2: the Seeds

- A sack (`S.sacks`) is a breakable prop on its cell (blocks it), hp 1: any hero blow, shot or area that would break a
  barrel bursts it. Burst: a ring of seed r 5 (Wanderer 6) drawn 4 s on the ground, sfx `seedSpill`.
- Every `counts` foe whose centre is in the ring sits and counts: `a.counting = T` with T by difficulty (Wanderer 5,
  Warden 4, Hero 3.5, Nightmare and up 3 s; `kalikBig` x0.5), dazed (no move, no attack), takes x1.3 while counting;
  above it, «ένα», «δύο», «ένα», «δύο» float up in turn. A blow does not stop the counting.
- The Lame One counts 1.5 s, once a sack, only if the ring's centre is within 3 m of him.
- A sack re-forms on the next entry to the zone (and in the Great Fold, two sacks re-form 30 s after bursting, while the
  fight lasts). In co-op the host bursts and counts; guests see the ring (`o.c9.seeds`).
- Bus: `seeds9(x, z, r)`.

## 8. Mechanic 3: the Lids (world9 cracks and coils)

- A crack (`kind: 'crack9'`, prompt `crack9.lid`, touch 2.0 s, a blow breaks it) while open: a fissure of white-gold
  light (build9: an additive strip, motes rising, a light pool r 7), its cave lit (`dark9` 0 there).
- Lidded: flag `crack<k>`, Halda's lid laid over it (the light gone, a faint glow at the rim), the cave goes dark
  (`dark9` 1, its veil, the atmosphere eased toward `burrowsDark`), every awake `kalik*` in that cave lies down asleep
  (`a.sleeping`, the Sleep-and-Noise table: a blow, a cast within its hearing, a hero running past within 3 m wakes it;
  Wanderer x0.7 the hearing), and coil k slides away (2.5 s, its cells opened: `map.open`). Toast `crack9.done` /
  `crack9.all`.
- The καλικάντζαροι shun an open crack's light: a `kalik*` will not step within 4 m of it (it is a safe place from them,
  not from the Creepers or the Stoicheio).
- Bus: `crack9(it, z, n)`.

## 9. Boss 1: the Lame One (`lame`)

`lame: { model: 'troll', hp: 2200, dmg: 2.2, speed: 5.0, radius: 1.3, ai: 'lame', reach: 3.6, atk: 'smash', atkTime: 1.6,
xp: 360, boss, big, spare, weapon: 'hammer', style: 'heavy', sfx: 'troll', look: { scale: 1.5, tint: 0x14100c,
tintAmt: 1.0, rim: 0xffb070, rimI: 0.45 } }` (*first pass*). Name `mon.lame` «Ο Κουτσός», title `mon.lame.t`.

- Held back (`updatePacks`) until `fold1..3`; spawned at `z.bossSpot` in the Great Fold. Phases [0.66, 0.33]; wake 14.
- **Gait:** he limps: his speed pulses (x1.4 for 0.35 s, x0.5 for 0.45 s) as a hop on the good leg.
- **Moves:** `hammer` (basic, cone 4 m, 0.6 s, x1.1, push 3); `hop` (5-18 m, a circle 3.5 m where she stands, 1.0 s,
  x1.35, push 6; two chained from phase 3); `snuff` (phase 2 up, cd 16: a cone 10 m x 60°, 1.1 s, x0.8, and her light
  out for 5 s: `pl.dark9`, heroI x0.25; the fold's torches out 8 s); `soot` (cd 12: three pots, circles 2.5 m, 1.0 s,
  x0.9, pools 6 s that slow 30%); `chimney` (phase 2 up, cd 20: four `lameCall` from the fold's two holes, at most 6).
- **Roosters:** at 66% and 33% one rooster wakes (glows; `kind: 'rooster9'`, prompt `rooster9.wake`, touch 1.5 s, a blow
  breaks it). Its crow: his callers flee into the holes; he cowers 5 s (dazed: x1.5 taken, a boss's cap 1.6). One woken a phase; an unwoken
  one waits.
- **The floor:** blows cannot take him below 5%. There the third rooster wakes (toast `rooster9.dawn`); its crow is the
  dawn (`ATMOS.foldsDawn`), he dives into the Great Hole: `lameRest` (saved), bus `bossRest('lame')`. After 25 s at the
  floor he trips (a daze of 6 s every 12) so the touch can always be made.
- **Co-op:** the hop on the hero farthest from his last target; a guest's touch on a rooster is done on the host.

## 10. Boss 2: the Stoicheio (`stoicheio`)

`stoicheio: { model: 'worm', hp: 2400, dmg: 2.3, speed: 5.2, radius: 1.8, ai: 'stoicheio', reach: 5, atk: 'bite',
atkTime: 1.5, xp: 400, boss, big, spare, sfx: 'worm', look: { scale: 2.6 (4.2 filled the screen), tint: 0x3a3630, tintAmt: 0.8, rim: 0xffd890,
rimI: 0.4 } }` (*first pass*). Name `mon.stoicheio` «Το Στοιχειό του Βουνού», title `mon.stoicheio.t`.

- Held back until `crack1..3`. Phases [0.66, 0.33]; wake 15.
- **Moves:** `bite` (basic, cone 4.5 m, 0.55 s, x1.15); `tail` (arc 150° r 5, 0.7 s, x1.2, push 5); `venom` (a line 14 m,
  0.9 s, x1.1, three pools r 1.5 for 5 s at 0.25 a second); `rise` (cd 10: it sinks, 1.2 s under and untouchable, rises
  under her: a circle 3.5 m, 1.1 s, x1.4, push 8); `coil` (phase 2 up, cd 16: a ring r 6 round her closing to 2 in 3 s, a
  gap of 70° shown; inside at the end x1.6; a roll passes the body); `brood` (phase 3, cd 22: two `serpeto` at the rim).
- **The side cracks:** while any is open it is quick (speed x1.15, cooldowns x0.85). Each lidded by hand (`kind:
  'side9'`, touch 2.0 s, a blow breaks it; easiest while it is under) slows it (speed x0.9, cooldowns x1.12 each) and
  darkens the cave by a third.
- **The floor:** 5%. The Great Crack is bare to the hand (`kind: 'great9'`, prompt `great9.lid`, touch 2.5 s, only a heavy
  blow breaks it). Lidded: the dark; it coils round the crack and sleeps: `stoicheioRest` (saved), `bossRest('stoicheio')`.
  After 25 s at the floor it lies drowsy (a daze of 6 s every 12).
- **Co-op:** `rise` under a random living hero; `coil` on the hero its threat holds.

## 11. The story (story.js, the last block; text9.js)

| q | Greek / English | flags |
|---|---|---|
| 56 | «Οι δώδεκα νύχτες άρχισαν. Μίλα με τη Χάλντα» / "The twelve nights have begun. Speak with Halda" | `call9` |
| 57 | «Πάρε το Μονοπάτι των Βοσκών για τα Χειμαδιά» / "Take the Shepherds' Path to the Winter Folds" | `lids9` (Halda's word) |
| 58 | «Ξύπνα τις φωτιές των τριών μεγάλων καλυβιών και κράτα τες ως το λάλημα ({0}/3)» / "Wake the fires of the three great huts and hold them till the cock crows ({0}/3)" | `fold1..3` |
| 59 | «Βρες τον Κουτσό στο Μεγάλο Μαντρί» / "Find the Lame One in the Great Fold" | |
| 60 | «Κατέβα από τη Μεγάλη Τρύπα στα Λαγούμια» / "Go down the Great Hole into the Burrows" | `lameRest` |
| 61 | «Σκέπασε τις τρεις ρωγμές του φωτός ({0}/3)» / "Lid the three cracks of light ({0}/3)" | `crack1..3` |
| 62 | «Στη Μεγάλη Ρωγμή: κοίμισε το Στοιχειό» (62b «Σκέπασε τη Μεγάλη Ρωγμή με τα χέρια σου») / "At the Great Crack: put the Stoicheio to sleep" (62b "Lid the Great Crack with your own hands") | `stoicheioRest` |
| 63 | «Δώδεκα νύχτες, δώδεκα φύλακες, και μια σκοτεινή τρύπα για όσους κοιμούνται στο σκοτάδι» / "Twelve nights, twelve keepers, and a dark hole for those who sleep in the dark" | `act9` |

- **The hook:** a hero at quest 55 with `act8`, on her next entry to Whitecliff, 2.5 s in: snow begins (ambient `folds` in
  the town while quest is 56-62), `d.hook9`, quest 56. Halda (talk, quest 56): `d.halda9.1-5`, then quest 57 and `lids9`.
- **The Folds:** on entry at 57: `d.folds.1-2`, quest 58. After each crow `d.crow.<n>`. All three: `d.folds.3`, quest 59.
- **The Lame One:** `d.lame` (intro), `d.lame.p2`, `d.lame.p3`, `d.lame.rooster`, `d.lame.floor`, `d.lame.run`; after:
  `d.lame.after`, quest 60.
- **The Burrows:** on entry at 60: `d.burrows.1-2`, quest 61; each lid `d.crack.<n>`; all three, quest 62.
- **The Stoicheio:** `d.stoicheio`, `.p2`, `.p3`, `.floor` (62b), the sleep `d.sleep9.1`, then the end `d.end9.1-3`,
  `actComplete(9)` (`hero.act9`, `flags.act9`, quest 63), the act's panel (`act9.done`, `act9.sub`, `act9.next`), the
  title's subtitle `game.sub9`. At home after: `d.home9` (Halda, her hammer back), once.
- `?nostory` moves the flags and plays no scene, as Act VIII.

## 12. After the act

- **Echoes** (once a day each, story.js 'echo'): the Lame One by the Great Hole (`echo.lame`), the Stoicheio by the
  Great Crack (`echo.stoicheio`); the roosters and the cracks are set again for the echo and put back after (world9
  `echo9Set`, `echo9Clear`).
- **Legendaries** (first fall, `LEG_FROM`): `lame` → `sieve` «Το Κόσκινο» / "The Sieve" (amulet: a foe you daze, freeze
  or make count stays so 1 s longer; +15% damage to dazed foes); `stoicheio` → `scaleskin` «Το Φολιδωτό» / "Scaleskin"
  (chest: -10% damage taken; after a dodge, 2 s in which blows take x0.78 instead of x0.9, the measure of +40% armour).
- **The blessing** `BOONS[9]` (header `boon.h9` «Οι δώδεκα νύχτες»): `log12` «Το Κούτσουρο» (lifePct 12, regen 15),
  `crow` «Το Λάλημα» (dmgPct 10, move 6), `darkhole` «Η Σκοτεινή Τρύπα» (armorPct 14, cdr 6). x1.25 with the Twelve
  Fires (`twelve9`, stats.js, as `gnAll`).
- **The Twelve Fires:** the nine small huts' raids (§6). Count toast `q.twelve` «Φωτιές: {0}/12»; all twelve, `twelve9`,
  toast `q.twelveAll`.

## 13. Co-op (protocol 10, stage C)

`o.c9`: the raid (hut k, clock, snuff bar), the burst seeds' rings (x, z, t), the cracks lidded and the coils' state,
the roosters woken; `act9Presence(z)` lays the host's flags on a guest's zone (the fires, the lids, the coils' cells); a
guest's touch on a hearth, a rooster, a crack or the Great Crack is done on the host (`'u'`), as Act VIII's.

## 14. Tests (stage E unless said)

- `tools/act9.mjs <name>` (BASE=http://localhost:5311/): `folds` (loads, the packs fight; stage A), `burrows` (stage A),
  `road` (town → Shepherds' Path → Folds → Great Hole → Burrows and back), `raid` (a raid held to the crow; a snuff stops
  it and a second waking holds), `seeds` (a sack bursts; the foes in it count; x1.3), `lids` (three cracks lidded: the
  sleepers, the coils gone), `lame`, `stoicheio`, `play9` (the whole act with its story on), `echo9`, `twelve`.
- `node tools/check-act9.mjs 300`: both layouts, 0 hard faults.
- `node tools/coop.mjs act9`; `tools/audio8.mjs` extended to the four new themes (none silent, none clipping).
- The bot: `balance-act.mjs --boss lame|stoicheio`, `--zone folds|burrows`; Act VIII's bands as the target.
- A regression of the older acts' scenarios on the release tree; both builds; the built artifact under the strict CSP
  on a desktop and a touch phone (title, Whitecliff, the Folds, the Burrows).

## 15. Stand-ins allowed until their stage

Stage A may stand Act VII's hill wolves in the packs, the Meltwaters' music and the town's ambient; stage B replaces the
packs, stage D the music. Each stage's report lists what still stands in.

## 16. Built (1 December), and where it differs from the lines above

- The Lame One's rest flag is the boss law's own, `lameRest` (set by ai.js's `spare` rule); every line above says so.
- The Stoicheio and its brood: the `deepworm` body (the creature key of the worm GLB); radius 1.6.
- The καλικάντζαροι's sleep in a lidded cave: `a.dormant` with their `def.wake` (d 3.5 m, `loud` 9-10 m); Act VII's
  `loudWakes` now runs in Act IX's zones too.
- The Sootface throws the goblin shaman's hex (no soot pools); it snuffs a raid's hearth from 6 m in sight, half as
  fast as one at the hearth.
- Tests run with `&sim=6` (tools/act9.mjs `SIM`): on the owner's laptop the software renderer gives 3-4 frames a second
  in every zone of Acts VIII and IX alike, and the game's clock runs at a fifth of the wall's without it.
