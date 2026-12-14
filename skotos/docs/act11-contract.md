# Act XI «Το Γεφύρι»: the contract

14 December 2026. Written from `docs/act11-design.md`, in Act X's form (`act10-contract.md`). Every name, number, flag,
event and file of the act is here. The act is built in **lanes** (§2), each owning its files; a lane that needs a name not
written here asks for it in its report and uses the nearest Act X equivalent meanwhile. Numbers marked *first pass* are
the bot's to tune in stage E (and the owner's to judge in play). **Act X is the template for everything**: where this file
says "as Act X", read the Act X code named and do the same with this act's names.

## 1. The frame

- **From:** a save at quest 71 with `act10` (`hero.act10 >= 0` or `flags.act10`). Act XI's quests are 72-78; its end state
  is 79. `questText` caps at 79 (story.js `Math.min(G.hero.quest, 79)`).
- **The way in:** the River Road, a lane out of Whitecliff's south-west (gen.js, cut last with no draws, after the Harvest
  Road: nothing else in the village moves), a signpost and a lamp; its exit is pushed by the world once quest 72 is
  reached (world11.js `riverRoad`, label `exit.reeds`), as Act X's `harvestRoad`.
  - gen.js: `carveLine(L, CX - 0.5, 60.6, 24, 62.6, 1.3, 0.9)`, `carveLine(L, 24, 62.6, 16, 64.4, 1.4, 0.9)`,
    `carveLine(L, 16, 64.4, 6.5, 65.2, 1.5, 0.9)` (the Harvest Road mirrored about x = 32), the same clearing of stakes,
    trees and clutter (`clear8`), `L.spots.riverRoad = { x: 7.8, z: 65.1 }`, a signpost at (25.4, 60.6, r 0.4), a lamp
    and its light at (12.6, 62.9).
- **Levels:** `reeds` 64, `bridge` 67. Hero cap 50 + Mastery, as Act X.
- **Damage rows:** `HAZ11 = HAZ10.map((r) => ({ ...r, hp: +(r.hp * 1.1).toFixed(2), dmg: +(r.dmg * 1.08).toFixed(2) }))`
  (*first pass*); `HAZ_ACT[11] = HAZ11`; `zoneAct` gives 11 for `z.act11`; `BOSS11_DMG = [0.75, 1, 1, 1, 1, 1]`.
- **Formats** (the release commit only, stage E): `SAVE_FMT` 8 (a page of 7 refuses a hero holding `act11` or Act XI's
  blessing as a newer version's: save.js `newer`), co-op `VER` 13. Until then `SAVE_FMT` stays 7 and `VER` 12.
- **Nothing downloaded.** Bodies: `caveBat` (bat), `rootling` (mandrake), `hullLouse` (louse), `amberMoth` (moth),
  `stonewarden` (golem), `skotosHand` (tentacle), `deepworm` (worm), and the Ash set's `ashsmith` and one Ash-set person
  for the Water-shade (§5). Creature group `act11`: `ACT_FILES.act11 = ['bat', 'mandrake', 'louse', 'moth', 'golem',
  'tentacle', 'worm']`. People set: `READY.dusk = { folk: ['ash'], creatures: 'act11' }`.
- **Shadows are drawn, never the renderer's**: both zones turn off the shadow map (world.js `zoneShadows(!z.light &&
  !z.act11)`);
  every shadow is a drawn shape on the ground (§6, build11 `shadowSet`), and big props have drawn shadows baked once.

## 2. Lanes and files

| lane | owns (only these files; new ones marked +) |
|---|---|
| **L** layout | `src/world/gen11.js`+, `src/world/gen.js` (the River Road only), `tools/check-act11.mjs`+ |
| **V** look | `src/world/build11.js`+, `src/world/build.js` (`ACT11`, `ground11` and the lines that read them), `src/world/atmos.js`, `src/gfx/fx.js` (ambients) |
| **R** rules | `src/game/world11.js`+, `src/game/world.js`, `src/game/combat.js`, `src/game/player.js`, `src/game/skills.js`, `src/ui/hud.js`, `src/ui/icons.js`, `src/ui/style.css` |
| **F** foes | `src/game/data.js` (not `SAVE_FMT`), `src/game/ai.js`, `src/game/actors.js`, `src/gfx/creatures.js`, `src/game/stats.js` |
| **S** story | `src/game/story.js`, `src/i18n/text11.js`+, `src/i18n/text.js`, `src/ui/screens.js`, `src/game/boot.js`, `src/game/state.js` |
| **A** audio | `src/audio/audio.js`, `tools/audio11.mjs`+ |
| **P** co-op | `src/net/coop.js` (not `VER`), `src/game/wake.js`, `src/ui/panels.js`, `tools/coop.mjs` (the `act11` test) |
| **T** tests | `tools/act11.mjs`+, `tools/balance-act.mjs` |

world11.js imports what it needs from world.js and world.js calls world11's entry points only at run time (never while
modules load), so the cycle is safe (Acts IX-X's rule). Bosses and the world talk by the bus (`ui/bus.js emit/on`), as
Act X's `ai.js KYRA` and `world10.js` do. A lane does not edit a file it does not own: it writes what it needs from that
file in its report (`docs/act11-briefs/reports/lane-<L>.md`), and stage E joins the lanes.

### 2.1 Names each lane provides

- **L** `gen11.js`: `genReeds(seed)`, `genBridge(seed)` (§3-4 fields).
- **V** `build11.js`: `act11Level(L, lvl)` → `lvl.act11` (§3-4 handles); `shadowSet(max)` → `{ mesh, set(i, x, z, dx, dz,
  len, w, dark), count(n) }` (instanced soft dark quads; `dark` 0..1, 1 = a pinned shadow, drawn darker with a small light
  at its head); `reedMesh()` (a measuring reed standing in the ground, `userData.snap()` plays its breaking); `stoneMesh(s)`
  (a rolling river stone); `wispMesh()` (a measured shadow flying home: a dark soft streak); `waterScroll11(dt)`;
  `ground11(type)` and `ACT11` in build.js; `ATMOS.reeds`, `reedsFight`, `bridge`, `bridgeFight`; fx ambients `reeds`,
  `bridge`.
- **R** `world11.js`: `act11Zone(z)`, `act11Enter(z)`, `act11Tick(z, dt)`, `riverRoad(z)`, `posts11(F)`, `piers11(F)`,
  `waters11(F)` (counts), `measuredAt(pl, x, z, sec)`, `echo11Set(z, k)`, `echo11Clear(z, k)`, `act11Presence(z)`,
  `snap11(z)`, `guest11(z, c)`, `SHADOW11`, `MEASURE11`, `STONES11`.
- **F** `data.js`: `HAZ11`, `BOSS11_DMG`, the kinds and packs of §5, `mastoras`, `stoicheio`, `BOONS[11]`, the two
  legendaries and their `LEG_FROM` rows; `ai.js`: `MASTORAS`, `STOICHEIO`, the ais `measurer` and `weed11`, the pin's hold
  on movement (§6).
- **S** `text11.js`: `TEXT11` (every key of §11 and every key the other lanes name in this file); story.js Act XI block.
- **A** `audio.js`: themes `reeds`, `bridge`, `mastoras`, `stoicheio`; sounds of §12.
- **P** `coop.js`: `o.c11`, the guests' touches, the Measure on a guest; `wake.js`: `reeds`, `bridge` in `WAKE`.

### 2.2 The zone's own state (world11 `act11Zone` makes it; the tests and co-op read it)

`z.act11 = { clock, light: { dx, dz }, shadows (the shadowSet), posts: [it], springs: [it], piers: [it], lanes: [lane],
rolling: [], measures: [{ target, x, z, t, reed }], ring: it | null, bread: it | null, reed: it | null (the Master
Mason's, kind 'reedK'), lamps: [it], name: it | null, npcs: {}, anims: [] }`, each `it` an interact of `z.interact` with
its `kind`, `k`, `x`, `z`, `used` (and `ready` for the fight's). `z.lvl.act11` holds build11's handles (§3-4 Props).

## 3. Zone 1: `reeds` «Οι Καλαμιώνες» / "The Reedbeds"

`ZONES.reeds = { level: 64, music: 'reeds', ambient: 'reeds', atmos: 'reeds', act: 11, pack: 'dusk', light: 'sun' }`.

**Layout** `genReeds(seed)`, 112 x 184, north at the top (the hero comes down the River Road from Whitecliff), on gen7's
frame as genFloors (`daylight7`, `finish7`, `settle7`, `makeDraw`):
- The river along the **west** side, 14-20 m wide (its east bank wandering by `fbm`), deep: `HOLE` cells, blocked, kept
  in `L.low` as Act X's water; `S.riverLine` `[{ x, z }]` its middle line north to south (for the drawn water).
- `S.camp` (r 8) at the north end: the Ferryman's Hut (`S.hut { x, z, rot }`), old Stamatis the ferryman
  (`S.npcs.ferryman`), the waypoint (`S.waypoint`), the exit to town (`exit.town`); `L.start` by it.
- `L.road`: the path from the camp down the east bank to the Stone-yard, swinging, never within 4 m of the water.
- `L.reeds` `[{ x0, z0, x1, z1 }]` 6-9 reedbeds (scenery, walkable), mostly between the water's edge and 14 m east of it.
- `S.posts` (3): `{ k: 1-3, x, z }`, the measuring posts, one in each third of the valley, at a reedbed's water side
  (2-4 m from the water's edge), 10 m or more off the road; reserve r 4.
- `S.springs` (5): `{ k: 1-5, x, z }`, spring basins of the Nine Waters (k 1-5), each 9 m or more from anything else.
- `S.willows` (10-16): `{ x, z, r: 4, s }`, the trunk's cell blocked; `L.shade` within r of each.
- `S.quarry` `{ x0, z0, x1, z1 }` under the east cliff in the middle third, a floor of cut stone; `S.blocks`
  `[{ x, z, r, s }]` cut blocks standing on it (blocked).
- `S.masons`: the masons' camp north of the arena: `S.tents` `[{ x, z, rot }]` (2-3), `S.npcs.masons` `[{ x, z, rot }]`
  (3), `S.npcs.apprentice { x, z, rot }` (young Lias), `S.kiln { x, z }` (a lime kiln, blocked).
- `S.arena` (r 15) at the south end: the Stone-yard, a rim of cut blocks with two gaps (north to the road, south to the
  Bridge-foot), its wall cells blocked (`S.rimWall`), as the Marble Floor's; `S.keystone { x, z }` on its cradle at the
  middle (blocked r 0.8); `S.yardRing { x, z }` and `S.yardBread { x, z }` inside the rim (the fight's ring and bread);
  `L.boss`.
- `S.bridgeFoot` beyond the south gap: the exit to `bridge` (`exit.bridge`, locked `masonRest`, shut line `d.bridgeShut`).
- `L.packs`: 14-18, tags `reeds`, `reedsBats`, `reedsShades`; none within 10 m of a post or 6 m of a spring, none in the
  camp or the masons' camp.
- Checks (`check-act11.mjs`): the camp, every post, every spring, the arena and the Bridge-foot reachable from the start;
  three posts, five springs; every post within 4 m of a water cell; the Stone-yard's gaps the only ways in; no pack in
  either camp.

**Ground** `ground11('reeds')`: A the code-made meadow as spring grass going gold, B the code-made gravel as river mud and
pebbles by the water, P the trail's pale dust, W the code-made crag (the quarry's pale limestone). **Atmosphere**
`ATMOS.reeds`: dusk: a low warm sun in the west (`sun: [-26, 7, 2]`, `moon` warm orange, `moonI` about 1.9), a rose-gold
sky, violet-blue fog thin (*look gate*). `ATMOS.reedsFight = { ...ATMOS.reeds, zoom: 1.2 }`. Ambient `reeds`: midges over
the water, reed seed drifting in the low light.

**Props** (`lvl.act11` for reeds): `posts [{ k, x, z, mesh, setPulled(b) }]` (a bundle of measured reeds in the mud: gone
when pulled), `springs [{ k, x, z, mesh, setClear(b) }]` (a stone basin, a thread of water when cleared), `keystone`
(mesh), `ring { x, z, mesh, setReady(b), setGiven(b) }`, `bread { x, z, mesh, setReady(b), setGiven(b) }`, `river`
(the drawn water), `reeds`, `willows`, `quarry`, `blocks`, `tents`, `kiln`, `hut`, `rim`, and the baked prop shadows.

## 4. Zone 2: `bridge` «Το Γεφύρι» / "The Bridge"

`ZONES.bridge = { level: 67, music: 'bridge', ambient: 'bridge', atmos: 'bridge', act: 11, pack: 'dusk' }` (night: no
light kind, as Act IX).

**Layout** `genBridge(seed)`, 112 x 168, north at the top (the hero comes from the Reedbeds' Bridge-foot):
- `S.camp` (r 8) on the north bank: the masons' night fire (`S.fire { x, z }`, a light), the waypoint, the Master Mason
  after his rest (`S.npcs.mastoras`), two masons (`S.npcs.masons`), the way back (`exit.reedsBack` to `reeds`, arriving
  at the Bridge-foot).
- The river across the zone from west to east, its banks wandering, z about 44 to 124: deep water `HOLE`, blocked,
  `L.low`; `S.riverLine` its middle line west to east.
- The bridge's line north to south at x about 56 (`S.bridgeLine [{ x, z }]`): the new bridge is drawn above the water
  (never walked); `S.arches` (3) `{ k: 1-3, x0, z0, x1, z1 }`: arch k rises from pier k southward (arch 3 to the south
  bank); the north bank's ramp to pier 1 is built.
- `S.piers` (3): `{ k, x, z, r: 3.2, stone: { x, z } }`: each pier's foot on a gravel bar (`S.bars [{ x, z, rx, rz }]`,
  walkable islands), the old foundation stone on the bar beside the pier, on open floor.
- `S.fords` (4): `{ x, z, dir, len }`, shallow strips joining the north bank, bar 1, bar 2, bar 3 and the south beach:
  walkable wading cells (`L.wade`: a hero and her foes move x0.8 there).
- `S.pool { x, z, r: 6 }`: the Deep Pool beside the bridge's line under arch 3, deep (blocked).
- `S.arena` (r 15): the gravel beach by the pool, the pool on its west or north side; `S.lamps` (2) `{ k: 1-2, x, z }` at
  the rim nearest piers 2 and 3; `S.nameStone { x, z }` at the pool's edge inside the arena; `L.boss`.
- `L.lanes` (8-12): `{ k, x, z, dir, len, w: 2.6, pier }`, the River's Stones: lanes down the banks' and bars' slopes,
  each from open floor up the slope to a water cell; `pier` is the pier whose reading puts it to sleep (the nearest), 0
  for the arena's (asleep at `riverRest`).
- `L.lee11`: the cells behind each pier's foot on its downstream (east) side, out of the Stoicheio's pull.
- `S.springs` (4): k 6-9, on the banks and bars.
- `L.shade`: the cells under the bridge's line (its shade in the moonlight: no shadow there).
- `L.packs`: 10-14, tags `bridge`, `bridgeMoths` (along the banks), `bridgeWeed` (at the water's edge of the bars).
- Checks: the camp, every pier's stone, every bar, every ford, the arena, both lamps, the name stone and every spring
  reachable from the start; three piers, four fords; every lane ends on a water cell and its first two thirds are open
  floor; no pack in the camp.

**Ground** `ground11('bridge')`: A the gravel as wet river stones, B the meadow as dark bank grass, P the trail, W the crag
(the banks' rock). **Atmosphere** `ATMOS.bridge`: night with a large low moon in the **east** (`sun: [24, 8, -2]`, `moon`
cold silver-blue, `moonI` about 1.3), deep blue fog, a dark sky with stars (*look gate*). `ATMOS.bridgeFight = {
...ATMOS.bridge, zoom: 1.2 }`. Ambient `bridge`: spray over the flood, mist low on the water, a moth or two at the lamps.

**Props** (`lvl.act11` for bridge): `piers [{ k, x, z, mesh, setRead(b) }]`, `arches [{ k, mesh, setBuilt(u 0..1) }]`
(the arch's missing stones rise into place as u goes to 1), `deck` (mesh), `river`, `pool { mesh, setCalm(b) }`, `bars`,
`fords`, `lamps [{ k, x, z, mesh, setReady(b), setLit(b) }]`, `nameStone { mesh, setReady(b), setCalled(b) }`,
`springs [{ k, x, z, mesh, setClear(b) }]`, `fire`, and the baked prop shadows. Arches and deck dissolve when they stand
between the camera and the hero, as the walls and the undergrowth do (`occlude`).

## 5. The foes (data.js `MONSTERS`)

| kind | Greek / English | body | ai | hp | dmg | speed | notes |
|---|---|---|---|---|---|---|---|
| `nychteri` | Νυχτερίδα / Dusk Bat | caveBat x1.15 | `bat` | 0.55 | 0.65 | 7.2 | dusk-brown; flocks (reeds) |
| `kalamias` | Καλαμιάς / Reed-man | rootling x2.2 | `measurer` | 1.3 | 0.9 | 4.6 | reed-gold, tall and thin; keeps 6-10 m, the Measure every 9 s (first 3-5 s), a whip (cone 2.6 m, 0.5 s) close in |
| `karavida` | Καραβίδα / Crayfish | hullLouse x1.5 | `melee` | 1.6 | 1.1 | 4.8 | river-brown and red; in twos and threes |
| `neroiskios` | Νεροΐσκιος / Water-shade | an Ash-set person x1.0 (first choice `ashSpear`; the look gate may take another) | `melee` | 1.5 | 1.15 | 4.4 | black-blue, see-through; `shadow11: true` (§6: hurt only through its shadow); struck down it goes as the Wind-maids go (`wind: true`: ai.js's dissolve) in a dark colour (`windColor: 0x101820`, read by combat.js's death puff): no body |
| `petras` | Πετράς / Stone-folk | stonewarden x0.6 | `brute` | 5.0 | 2.2 | 3.4 | wet slate grey; struck down it lies down as a stone (no blood) |
| `pyrgali` | Νυχτοπεταλούδα / Lamp-moth | amberMoth x1.1 | `bat` | 0.45 | 0.55 | 6.8 | pale ash-white; by the lamps (bridge) |
| `nerovourlo` | Νεροβούρλο / Water-weed | skotosHand x1.0 | `weed11` | 2.2 | 0.9 | 0 | weed-green, rooted at the water's edge; a grab at 4.5 m (a line told 0.8 s): 0.6 of its blow, her feet held 1.0 s and a pull of 2 m toward the water, stopped at its edge |

**Packs:** `reeds` [kalamias 1.4, karavida 2, nychteri 1.5], `reedsBats` [nychteri 1], `reedsShades` [neroiskios 1.5,
karavida 1.2], `bridge` [petras 0.8, karavida 2, neroiskios 1.2], `bridgeMoths` [pyrgali 1], `bridgeWeed` [nerovourlo 1.6,
karavida 1], `masonCall` [kalamias 1], `stoicheioCall` [nerovourlo 1].

## 6. Mechanic 1: the Shadow (world11 `shadows`)

- **The light:** `z.act11.light = { dx, dz }`, the unit vector on the ground pointing away from the light: from the
  zone's `ATMOS` row's `sun` (reeds: shadows point east; bridge: shadows point west).
- **Drawn shadows:** one `shadowSet(SHADOW11.max)` per zone. Every frame world11 lays one for each living hero and each
  foe within `SHADOW11.far` of the camera, from the feet away from the light: length `D11(SHADOW11.len)` x the body's
  `look.scale ** 0.5` (a boss's `SHADOW11.boss.len`), width `SHADOW11.w` x 2 x its radius. Where `shadeAt(x, z)` (the
  willows, the bridge's shade) there is none.
- `SHADOW11 = { len: [5.2, 4.6, 4.6, 4.4, 4.4, 4.4], w: 0.9, near: 0.8, body: 1.2, pin: 2.0, again: 6, take: 1.35,
  boss: { len: 9, stagger: 0.8, take: 1.2, t: 3, again: 12 }, shade: 0.25, shadePinned: 1.5, far: 32, max: 40 }`.
- **Step on a shadow:** a hero whose feet are within `near` of a foe's shadow line, farther than `body` from the foe and
  not past the line's tip, pins it: `a.pin11 = SHADOW11.pin` (it does not step or turn; it still strikes what is in
  reach: ai.js), it takes x`take` while pinned, and it cannot be pinned again for `again` s (`a.pinAgain11`). A boss: a
  stagger (`a.dazed = max(a.dazed, 0.8)`) and x1.2 for 3 s (`a.pinT11`), every 12 s. Sound `shadowPin`; the shadow
  drawn dark (`dark` 1) while pinned. Toast `shadow11.first` the first time (`F.shadowSeen11`). Bus: `pinned11(a)`.
- **The Water-shades** (`def.shadow11`): x`shade` from every blow unless pinned, then x`shadePinned` (combat.js).
- **The Measure:** a Reed-man (ai `measurer`) or the Master Mason (`measure`) emits `measure11(target, { tell, by })`.
  world11 plants a reed (`reedMesh`) at the tip of the target's shadow and tells a ring of `MEASURE11.r` (`teleCircle`)
  for `D11(MEASURE11.tell)`. At its end, if her shadow's tip is still within `r` of the reed (and she is not in shade):
  **Measured**: `measuredAt(pl, x, z, D11(MEASURE11.sec))` sets `pl.buffs.measured`, keeps the reed planted, sound
  `measured`, bus `measured11(sec)`. While Measured she moves x`move` (player.js) and takes x`take` (combat.js
  hurtHero); stepping within `snap` of the reed breaks it at once (sound `reedSnap`, toast `measure11.snap` once); when
  the buff runs out the reed falls. In shade no Measure lands (no shadow: the reed falls). Toast `measure11.first`.
  HUD: the buff `measured` on the buff row with its line `hud.measured` («Σε μέτρησαν: πάτα το καλάμι»).
- `MEASURE11 = { tell: [1.8, 1.4, 1.4, 1.3, 1.3, 1.3], r: 1.3, sec: [4, 6, 6, 6.5, 6.5, 6.5], move: 0.75, take: 1.15,
  snap: 0.9, every: 9, first: [3, 5] }`.
- **Co-op:** the host lays every hero's shadow and pins for every hero's step (it knows their places); a Measure that
  lands on a guest is sent to her page (§13), which calls `measuredAt` on its own hero; her step on the reed is her own.
- **Who does what:** world11 sets and counts down `a.pin11`, `a.pinT11`, `a.pinAgain11` every frame (the host's actors);
  ai.js only obeys `a.pin11 > 0` (no step, no turn, strikes in reach). combat.js multiplies the blows (pinned, boss
  pinned, Water-shade, a Measured hero's harm). player.js slows a Measured hero.
- **Wading** (`L.wade`, bridge): a hero moves x0.8 there (player.js), a foe x0.8 (ai.js).

## 7. Mechanic 2: the River's Stones (world11 `stones`, bridge)

- Until `riverRest`, every `D11(STONES11.every)` s one waking lane (its `pier` unread, `pier` 0 only while the fight is
  on) within `STONES11.near` of a hero is told: `teleLine` along it for `D11(STONES11.tell)`, the bank's rumble
  (`stoneRoll`), then 3-5 stones (`stoneMesh`) roll down it to the water. A hero in the lane: `share` % of her life (a
  pure share), a push of `push` m down the lane, never into a water cell (stopped at its edge), her feet dazed `daze` s.
  A foe in it: `foe` % of its own life and the push. Toast `stones11.first` the first time. Bus: `stones11(lane)`.
- `STONES11 = { every: [12, 9, 9, 8, 8, 8], tell: [2.0, 1.6, 1.6, 1.5, 1.5, 1.5], share: 14, push: 3, foe: 20, near: 26,
  daze: 0.5 }`.

## 8. Mechanic 3: the Reeds and the Foundations

- **The measuring posts** (reeds): `kind: 'post11'`, prompt `post11.pull`, touch 1.8 s, a blow breaks it. Pulled: flag
  `post11_<k>`, the bundle gone (`setPulled`), the measured shadows fly home (three to six `wispMesh` rising and flying
  north over the camp), every Reed-man within 14 m drops its reed and walks into the water (no loot, no body), toast
  `post11.done` / `post11.all` ({0}/3), the post a place to wake. Bus: `post11(it, z, n)`.
- **The old piers** (bridge): `kind: 'pier11'`, prompt `pier11.read`, touch 2.5 s at the foundation stone, a blow breaks
  it. Read (world11): flag `pier11_<k>`, `arches[k].setBuilt` over 1.6 s, `piers[k].setRead(true)`, that pier's lanes
  sleep, the pier a place to wake, toast `pier11.done` / `pier11.all` ({0}/3), bus `pier11(it, z, n)`. On that event
  story.js (S) plays the memory `d.memory11.<k>.1-3` in the look of Act VIII's ember memories, in moon-silver (a chorus,
  three lines), then `d.pier.<n>`; the same for the posts (`post11` → `d.post.<n>`) and the quest counts. The third
  memory shows the river's name carved on the old keystone: «ΚΑΛΛΙΡΡΟΗ».
- **The Nine Waters** (§12).

## 9. Boss 1: the Master Mason (`mastoras`)

`mastoras: { model: 'ashsmith', hp: 2450, dmg: 2.5, speed: 4.2, radius: 0.7, ai: 'mastoras', reach: 3.6, atk: 'smash',
atkTime: 1.5, flesh: 'flesh', xp: 470, boss: true, spare: true, style: 'heavy', sfx: (a man's, from the shipped), dieClip: 'hit',
look: { scale: 1.4, tint: 0xe8e2d4, tintAmt: 1.2, rim: 0xffd8a0, rimI: 0.4 } }` with a mason's hammer in his hand
(*first pass*). Name `mon.mastoras` «Ο Πρωτομάστορας», title `mon.mastoras.t` «που μέτρησε πρώτα τον δικό του ίσκιο».

- Held back (world.js `asleep`) until `post11_1..3`; at the Stone-yard by the keystone. Phases [0.66, 0.33]; wake 14.
- **Moves:** `hammer` (basic: a cone 4.2 m, half-arc 0.9, 0.6 s, x1.1, push 3); `measure` (cd 10, first 4: the Measure
  on the farthest hero; in his last phase twice, 1.2 s apart); `block` (phaseCd [8, 7, 6]: he knocks the wedge from a cut
  block on the rim and it rolls across the yard: a line 16 m by 2.6 from the rim through the hero, told 1.0 s, x1.25,
  push 5); `plumb` (phase 2 up, cd 14: he whirls the plumb line: a ring from 2.5 to 6.5 m round him, told 1.0 s, safe
  inside and outside, x1.2, push 4); `reedmen` (phase 2 up, cd 26: two `masonCall` Reed-men from the reeds at the yard's
  edge, three for a party of three or more, at most four).
- **His ring and the bread:** at 66% `emit('mastorasReady', 1)`: his ring, dropped at the rim, is ready (`kind:
  'ring11'`, prompt `ring11.give`, touch 1.5 s, a blow breaks it; toast `ring11.ready`); given, `emit('mastorasStop', 1)`:
  he stops for 5 s (dazed, x1.5 taken), his Reed-men walk to the water. At 33% `emit('mastorasReady', 2)`: the masons'
  bread and salt (`kind: 'bread11'`, prompt `bread11.give`, toast `bread11.ready`), laid on the keystone: `mastorasStop`
  2, the same. One a phase.
- **The floor:** 5%. `emit('mastorasFloor', a)`: his own measured reed is bare to the hand (`kind: 'reedK'`, an interact
  that follows him, prompt `reedK.take`, touch 2.0 s, only a heavy blow breaks it; toast `reedK.bare`); taken,
  `emit('reedK', it, z)`: `masonRest` (saved), `bossRest('mastoras')`. After 25 s at the floor he sits heavily (a daze of
  6 s every 12, `d.mastoras.sit`).
- **Co-op:** the Measure on the hero farthest from him; a guest's touch on the ring, the bread or the reed is done on the
  host.

## 10. Boss 2: the River's Stoicheio (`stoicheio`)

`stoicheio: { model: 'deepworm', hp: 2750, dmg: 2.6, speed: 0, radius: 1.8, ai: 'stoicheio', reach: 5.6, atk: 'bite',
atkTime: 1.6, flesh: 'spirit', xp: 510, boss: true, big: true, spare: true, dieClip: 'hit', look: { scale: 3.2, tint:
0x2e4a40, tintAmt: 1.4, rim: 0x9ad0e0, rimI: 0.55 } }` (*first pass*; if the worm cannot carry it at the look gate, the
Act VII golem `kelados` body at x2.4, river-dark). Name `mon.stoicheio` «Το Στοιχειό του Ποταμού», title
`mon.stoicheio.t` «που γκρεμίζει ό,τι χτίζεται τη μέρα».

- Held back until `pier11_1..3`; under the Deep Pool, it rises at the beach. Phases [0.66, 0.33]; wake 15.
- **Moves:** `strike` (basic: a cone 5.6 m, half-arc 0.8, 0.65 s, x1.1, push 4); `coil` (cd 11, within 9 m: a ring round
  it r 7, told 1.0 s, x1.3, push 6); `dive` (phaseCd [9, 8, 7]: it sinks, a circle r 3.4 at the farthest hero told 1.4 s
  and it rises there on open floor, x1.3, push 5; twice in a row in its last phase); `spout` (phase 2 up, cd 15: a cone
  13 m, half-arc 0.42, 1.1 s, x0.7, push 8); `weed` (phase 2 up, cd 24: two `stoicheioCall` Water-weeds at the water's
  edge, at most four); `pull` (phase 3, cd 20: the beach slides toward the pool: a hiss on the water told 1.4 s, then
  every hero is pushed 4 m toward the pool over 0.8 s, stopped at the water's edge, x0.5; a hero pinning its shadow or
  standing on an `L.lee11` cell is not moved).
- **The lamps:** at 66% and 33% `emit('stoicheioLampReady', k)` (k 1-2): a lamp at the rim is ready (`kind: 'lamp11'`,
  prompt `lamp11.light`, touch 1.5 s, a blow breaks it; toast `lamp11.ready`); lit, `emit('stoicheioLamp', k)`: it stops
  to look at the light for 5 s (dazed, x1.5 taken). One a phase.
- **The floor:** 5%. `emit('stoicheioFloor', a)`: the name stone at the water's edge is bare (`kind: 'name11'`, prompt
  `name11.call` «Φώναξε: Καλλιρρόη», touch 2.5 s, only a heavy blow breaks it; toast `name11.bare`); called,
  `emit('name11', it, z)`: `riverRest` (saved), `bossRest('stoicheio')`; the pool calms (`pool.setCalm`), every lane
  sleeps. After 25 s at the floor it sways (a daze of 6 s every 12, `d.stoicheio.sway`).
- **Co-op:** dives at random living heroes; the pull on every hero; a guest's touch on a lamp or the name stone is done on
  the host.
- Blows x0.75 on Wanderer for both bosses (`BOSS11_DMG`).

## 11. The story (story.js, the last block; text11.js)

| q | Greek / English | flags |
|---|---|---|
| 72 | «Κάποιος μέτρησε τον ίσκιο του αγωγιάτη στο πέρασμα. Μίλα με τη Χάλντα» / "Someone measured the carter's shadow at the ford. Speak with Halda" | `call11` |
| 73 | «Πάρε τον Δρόμο του Ποταμού για τους Καλαμιώνες» / "Take the River Road to the Reedbeds" | `asta11` (Halda's word: Asta's song of the nine waters) |
| 74 | «Τράβα τα μετρημένα καλάμια από τα τρία μέτρα ({0}/3)» / "Pull the measured reeds from the three measuring posts ({0}/3)" | `post11_1..3` |
| 75 | «Βρες τον Πρωτομάστορα στη Λιθαριά» / "Find the Master Mason at the Stone-yard" | |
| 76 | «Κατέβα στο ποτάμι, κάτω απ' το γεφύρι» / "Go down to the river, under the bridge" | `masonRest` |
| 77 | «Διάβασε τις τρεις παλιές θεμελιόπετρες ({0}/3)» / "Read the three old foundation stones ({0}/3)" | `pier11_1..3` |
| 78 | «Στη Βαθιά Γούρνα: σταμάτα το Στοιχειό» (78b «Φώναξε το ποτάμι με τ' όνομά του») / "At the Deep Pool: stop the Stoicheio" (78b "Call the river by her name") | `riverRest` |
| 79 | «Το γεφύρι στέκει, κι ο ίσκιος κανενός δεν είναι μέσα του» / "The bridge stands, and nobody's shadow is in it" | `act11` |

- **The hook:** a hero at quest 71 with `act10`, on her next entry to Whitecliff, 4 s in (when no dialog is open):
  `d.hook11` (the carter up from the river, cold at dusk), quest 72, `call11`. Halda (talk, quest 72): `d.halda11.1-5`
  (the masons' old law, the measured reed, Asta's song of the nine waters), then quest 73 and `asta11`. While quest is
  72-78 a villager may say `d.cold11` (a cold evening, nothing worse).
- **The Reedbeds:** on entry at 73: `d.reeds.1-2`, quest 74; old Stamatis (talk): `d.ferryman.1-3` (his shadow was
  measured; the three posts), after `d.ferryman.after`; each post `d.post.<n>`; all three: quest 75. The masons (talk,
  before `masonRest`): `d.mason11` (silent, ashamed); young Lias: `d.lias.1-3` (the master measured his own shadow first;
  he will wall it in tonight).
- **The Master Mason:** `d.mastoras` (intro), `.p2`, `.p3`, `.ring`, `.bread`, `.floor`, `.sit`, `.rest`
  («Ο δάσκαλός μου έλεγε: ρώτα το ποτάμι. Μα κανείς δε θυμάται τ' όνομά του»); after: `d.mastoras.after`, quest 76.
- **The Bridge:** on entry at 76: `d.bridge.1-2`, quest 77; the Master Mason at the night fire (talk):
  `d.mastoras.camp1-3`; each pier `d.memory11.<k>.1-3` then `d.pier.<n>`; all three, quest 78.
- **The Stoicheio:** `d.stoicheio`, `.p2`, `.p3`, `.lamp`, `.floor` (78b), `.sway`, `.rest`; then the end
  `d.end11.1-4` (the masons carve the river's name on the keystone; the Master Mason's shadow is his again; «Δεν θέλει
  ίσκιο το ποτάμι. Θέλει να το φωνάζουν με τ' όνομά του.»), `actComplete(11)` (`hero.act11`, `flags.act11`, quest 79),
  the act's panel (`act11.done`, `act11.sub`, `act11.next`), the title's subtitle `game.sub11`. At home after:
  `d.home11` (Halda), once.
- **Catch-ups:** a hero whose flags are past a quest's (a co-op guest, a skipped scene) is moved on as Act X's are.
- `?nostory` moves the flags and plays no scene, as Act X.

**Other keys the lanes use** (text11.js writes them all, Greek and English): `exit.reeds`, `exit.bridge`,
`exit.reedsBack`, `d.bridgeShut`; `post11.pull`, `pier11.read`, `water11.call`, `ring11.give`, `bread11.give`,
`reedK.take`, `lamp11.light`, `name11.call`; `shadow11.first`, `measure11.first`, `measure11.snap`, `stones11.first`,
`post11.done`, `post11.all`, `pier11.done`, `pier11.all`, `water11.done`, `water11.shut`, `q.waters`, `q.watersAll`,
`q.watersHint`, `ring11.ready`, `bread11.ready`, `reedK.bare`, `lamp11.ready`, `name11.bare`; `hud.measured`;
`echo.mastoras`, `echo.stoicheio`; the zones' names and the kinds' names in Act X's key families; the legendaries and
the blessing (§12); the act's quest texts `q.72`..`q.79` in Act X's family.

## 12. After the act, and the rest

- **Echoes** (once a day each): the Master Mason at the Stone-yard's north gap (`echo.mastoras` «Θυμήσου τον
  Πρωτομάστορα»), the Stoicheio at the beach (`echo.stoicheio` «Άκου το ποτάμι»); the ring, the bread, the lamps and the
  name stone set again for the echo and put back after (world11 `echo11Set`, `echo11Clear`).
- **Legendaries** (first fall, `LEG_FROM`): `mastoras` → `plumbLine` «Η Στάθμη του Πρωτομάστορα» / "The Master's
  Plumb-line" (amulet, or a ring if the game has no amulet base: +10% armour; a blow on a pinned foe deals 20% more);
  `stoicheio` → `riverScale` «Το Λέπι του Στοιχειού» / "The Stoicheio's Scale" (chest: +12% life; after a dodge, 2 s of
  15% less harm). Their plain numbers are stats.js's (F); their special effects follow the Kerchief's way (R): combat.js
  gives a hero wearing `plumbLine` x1.2 on a pinned foe; skills.js's dodge sets `pl.buffs.scale11 = 2` for one wearing
  `riverScale`, and combat.js's hurtHero takes x0.85 while it runs.
- **The blessing** `BOONS[11]` (header `boon.h11` «Το δειλινό» / "Dusk"): `shadow11b` «Ο Μακρύς Ίσκιος» / "The Long
  Shadow" (dmgPct 12, move 4), `bread11b` «Ψωμί κι Αλάτι» / "Bread and Salt" (lifePct 12, resRegen 10), `name11b` «Τ'
  Όνομα του Ποταμού» / "The River's Name" (cdr 8, armorPct 8). x1.25 with the nine waters (`waters11`, stats.js, as
  `bowls10`).
- **The Nine Waters:** nine spring basins (reeds k 1-5, bridge k 6-9); `kind: 'spring11'`, prompt `water11.call`, touch
  2.0 s, a blow breaks it; shut (`water11.shut`) until `asta11` (or `act11`). Called: flag `water11_<k>`, the basin runs
  clear (`setClear`), sound `springRun`, toast `water11.done` then `q.waters` «Τα νερά: {0}/9»; all nine, `waters11`,
  toast `q.watersAll`, the blessing x1.25 (refreshStats). Bus: `water11(it, z, n)`.
- **After `act11`:** the bridge stands whole by day and night (`arches` built, `deck` whole), the river lies in its bed
  (`pool.setCalm(true)`, no lane wakes), the Water-shades and the Water-weeds are gone from the packs, the posts pulled.
- **Sounds** (audio lane): `shadowPin` (a dull knock in the ground), `reedPlant` (a reed in mud), `measured` (a thin low
  note), `reedSnap`, `stoneRoll` (stones down a bank), `riverHiss` (the water drawing back), `nameCall` (a held
  voice-like tone, rising), `lampLight`, `springRun`; and the act's memory sting (reuse `memory` if it fits).

## 13. Co-op (protocol 13, the release commit)

`o.c11`: `[clock in tenths, the ring and bread ready (bits 1, 2), the lamps ready (bits 1, 2), the Master Mason's reed
bare, the name stone bare]`; the posts, piers and waters travel as the host's flags and are laid by `act11Presence`. A
guest's touch on `post11`, `pier11`, `spring11`, `ring11`, `bread11`, `reedK`, `lamp11`, `name11` is done on the host
(`'u'`, `USE_U`, `USE11`), as Act X's. **The Measure on a guest:** the host's world11 emits `measureGuest11(peer, x, z,
sec)`; coop.js sends it to that guest; her page calls world11 `measuredAt(G.player, x, z, sec)`. `act11` travels in the
world message (`WORLD`, `a[10]`) and `act11Presence` is called in `presenceAgain`.

## 14. Tests

- `tools/act11.mjs <name> [outdir]` (Playwright, headless, `&sim=6` as act10.mjs; `GL=d3d11` in the environment launches
  Chromium on the graphics card: `--use-gl=angle --use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist`, the default
  stays SwiftShader): `reeds`, `bridge` (load, the packs fight), `road` (town → River Road → Reedbeds → Bridge and back),
  `shadow` (a foe pinned by a step on its shadow; a Water-shade takes little until pinned), `measure` (a Reed-man's
  Measure lands; the reed broken by a step), `posts` (the three), `waters` (the nine), `stones` (a lane rolls; none by a
  read pier), `piers` (the three read: the arches stand), `mastoras`, `stoicheio`, `play11` (the whole act with its
  story on), `echo11`, `wake` (Continue in both zones).
- `node tools/check-act11.mjs 400`: both layouts, 0 hard faults.
- `node tools/coop.mjs act11`; `node tools/audio11.mjs <base>` (the four themes: none silent, none clipping).
- The bot: `balance-act.mjs --zone reeds|bridge`, `--boss mastoras|stoicheio`; Act X's bands as the target.
- A regression of the older acts' scenarios on the release tree; both builds; the built artifact under the strict CSP
  on a desktop and a touch phone (title, Whitecliff, the Reedbeds, the Bridge).

## 15. Stand-ins allowed until their stage

Stage A may stand Act X's music and ambient in the zones and Act X's packs; each lane's report lists what still stands
in. Stage E replaces every stand-in or lists it in the report.

## 16. Built, and where it differs from the lines above

Built in eight lanes and joined on 14 December (docs/act11-briefs/reports/lane-*.md, join.md); stage E the same day
(docs/act11-briefs/reports/stages-A-E.md). What differs from §1-15, as built:

- **Formats.** `SAVE_FMT` 8 and co-op `VER` 13, set at the end of stage E for the release (nothing was committed before
  it); save.js needs nothing more (its `newer` reads `fmt` and the blessings' count, `BOONS[11]` makes it 11).
- **The Shadow** (§6). Laid from the body's middle, `len + radius / 2` long (it begins at the body's edge), at most 3.4 m
  wide; `body` counted from the edge (1.2 + r/2). The rule counts a shadow near any hero of the party; only the drawing
  keeps to this page's camera (`SHADOW11.far`). A boss's stagger from a pin cuts its told move with the telegraph (never a
  Dive's sink). On a guest's page a boss's puppet is pinned once the host's boss is awake (bit 4), for her Plumb-line. A
  Measure on a hero standing in shade plants no reed; one reed a hero (a newer Measure's replaces it).
- **The River's Stones** (§7). They strike non-boss foes too (20% of their life and the push). Every "push of N m" of
  §6-10 is the game's push unit (as Act X's): about N/8 m on a hero, N/7 on a foe. They keep rolling for a party while the
  host has a panel open. A guest's share of them is 14% as the host's, on Wanderer too (coop.js `hurtOpts`).
- **Foes** (§5, §9-10). The Stoicheio's radius 0.8 (2.56 m at x3.2; 1.8 would have kept a hero 5.8 m off a 2.7 m body).
  Wanderer's boss moves x1.25 apart (`pace11`). One blow through both 66% and 33% readies both the ring and the bread (both
  lamps). The Water-shade is the Ash set's spearman with no spear, the Faded's claw and walk. The Water-weed's hold is the
  game's amber root. `masonRest`/`riverRest` are set by ai.js before the spare kill. The Pull strikes what its tell draws,
  the beach's ring (the arena, 15 m round its middle), not every hero within 34 m of the pool. A stop (a lamp, the floor's
  sway) in the 0.6 s of a Dive's sink brings it up where it was. A Reed-man sent home drops its burns and poisons.
- **Balance** (§9-10, the bot at stage E: docs/act11-briefs/reports/stages-A-E.md). Warden's boss blows x1.2
  (`BOSS11_DMG` [0.75, 1.2, 1, 1, 1, 1]): at 1 the two came out gentler than Act X's pair on Warden (her lowest life 77-91%
  against 30-76%) while they matched them on Hero and Nightmare. Every other first-pass number kept.
- **The Nine Waters** (§12). Shut until `asta11` or `act11` (world11 also opened them at quest 73; the join took that out).
- **The story** (§11). The memories play in the order the stones are read (`n`: the name always third). Stamatis and the
  Master Mason at the fire heal on talk. `pull11.first` (a key beyond §11) is the Stoicheio's first-pull hint. The
  Stoicheio's lines are told without «» (hud.js `NARR`). Stamatis's «!» ends with the act; a first talk with him, or with
  the Master Mason at the fire, after the work is done says so (`d.ferryman.after`, `d.mastoras.campPiers`).
- **The look** (§3-4). `day7` for the Reedbeds only (the Bridge's rock darkens with height, as Act IX's); both keep the
  code-made layers. The Master Mason's block is build11's column drum (`blockMesh(1.1)`). The lamps' light (intensity 14,
  range 9) is laid by world11 while they burn; after the rests the host draws the ring and bread given and the lamps lit,
  as an entry after them does. At the look gate: the limestone's two palettes (cream at dusk, a cool grey under the moon,
  both darker than the first pass); the Reedbeds' ground a darker gold-olive (`ground11` hues) and its dusk row
  (`ATMOS.reeds` hemi 0.84, sun 2.3, exposure 0.96, fog 0x8a7c9e); linen tents; a rough quarry floor; a reedbed's own shade
  fainter; the flood's current along the river's middle line smoothed first (the layout's line is stepped by its cells); the
  Bridge zone takes the occluder's Act V form (build.js: a round hole, only what stands between her and the camera).
  Measured cost at the start (triangles a frame / draw calls): Reedbeds 98k/33 at quality 0, 107k/35 at 2; Bridge 133k/58
  and 134k/58; for scale, Act X's Floors 159k/46 and 244k/69, Whitecliff 171k/93 and 544k/248.
- **The rests and the river's creatures** (§9-10, §12; design rule 3). The Master Mason spared walks to the keystone and
  sits by it (`a.seat11`, ai.js `seatBody11`, the person set's kneel), and 30 s later gets up and goes down the Bridge-foot
  to the masons' night fire (Act IX's `leave`), so a Reedbeds kept in memory holds no second Master Mason. When the river
  lies down every Water-weed of the zone sinks back and every Water-shade flows away (never killed, no loot), as Act X's rest
  sent its Wind-maids away; a Reedbeds entered after the act holds none from before. A Reed-man struck down drops its reed
  and walks into the water as one sent home does (no body). A lamp lit turns the Stoicheio to the flame. A pin in a Dive's
  sink pins and hurts but does not stagger (the Dive is left whole); a pin's cut takes the Plumb's blue ring with it.
- **The Nine Waters' names** (§12, the design's «με τ' όνομά τους»): `water11.name.1-9`, folk names of springs from Asta's
  song (none a saint's): Κρυόβρυση, Γλυκονέρι, Αηδονόβρυση, Ασημόβρυση, Ιτιόβρυση (the Reedbeds), Πλατανόβρυση,
  Νεραϊδόβρυση, Κεφαλάρι, Μάνα του Νερού (the Bridge). The prompt is «Φώναξε: <όνομα>» and the word names it (hud.js: an
  interact's `promptArgs`, text keys said in the page's language).
- **Echoes** (§12). `echo11Clear` also puts the zone's own sky back.
- **The ways** (§1, §3-4). The Bridge-foot's exit (`exit.bridge`, locked `masonRest`) is world11's, not the layout's; the
  Bridge's way back (`exit.reedsBack`) is gen11's.
- **Co-op** (§13). `o.c11 = [clock tenths % 100000, ring 2 | bread 4, lamps (1 << k), reed bare 0/1, name stone bare
  0/1]`; reliable events to a guest `['m11', x*10, z*10, sec*10]` (to her alone), `['s11', lane k]` (every guest: her page
  rolls the stones, look only, an echo's fight too), `['p11']` (the Shadow's first word, once a game); snapshot monster bit
  65536 (a Reed-man walking home: drawn, no target); `ZONE_BOSS` reeds `mastoras`, bridge `stoicheio`; `reedK` matched by
  kind on the host (`FOLLOW11`); a guest's `'u'` refused on `used` or `shut`; `OWN_FLAG` keeps the four Act XI hint flags in
  her own record. A guest's Stoicheio is under while the host hides it (bit 2) and up when the host shows it.
- **Tools.** `tools/check-keys11.mjs` and `tools/check-scope.mjs` (plain node) re-run the key and scope checks after any
  edit. `GL=d3d11` in the environment makes the browser tools (act8-11, scenario, coop, balance-act, audio11) draw on the
  graphics card: on the owner's laptop many times faster than the software renderer, still their default.
