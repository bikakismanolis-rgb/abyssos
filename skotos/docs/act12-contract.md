# Act XII «Τα Κουδούνια»: the contract

28 December 2026. Written from `docs/act12-design.md`, in Act XI's form. Every name, number, flag, event and file of the act.
Numbers marked *first pass* are the bot's to tune. **Act XI is the template for everything**: where this file says "as Act
XI", read `world11.js` / `gen11.js` / `build11.js` / ai.js's Act XI block and do the same with this act's names.

## 1. The frame

- **From:** a save at quest 79 with `act11`. Quests 80-86; the end state is 87 (`questText` caps at 87).
- **The way in:** the Almond Path, out of Whitecliff's east (gen.js, cut last with no draws: the west lane of Act III mirrored
  about x = 32): `carveLine(L, CX + 0.5, 27.6, 54, 27.4, 1.3, 0.9)`, `carveLine(L, 54, 27.4, 61, 27.2, 1.5, 0.9)`,
  `L.spots.almondPath = { x: 57.8, z: 27.3 }`, a lamp at (56.8, 25.4), a signpost. Its exit is pushed by world12 `almondPath(z)`
  once quest 80 is reached (label `exit.almonds`).
- **Zones:** `almonds: { level: 70, music, ambient, atmos: 'almonds', act: 12, pack: 'dawn', light: 'sun' }`,
  `winterfold: { level: 73, ..., act: 12, pack: 'dawn' }`. Both load the `rime` pack (snow, trodden snow), as the Ridge does.
- **Rows:** `HAZ12 = HAZ11 x (hp 1.08, dmg 1.06)`; `BOSS12_DMG = [0.75, 1.2, 1, 1, 1, 1]` (*first pass*).
- **Formats** (the release commit only): `SAVE_FMT` 9, co-op `VER` 14.
- **Nothing downloaded.** Bodies: the bear (`rimeBear`'s file), the wolf (`warg`), the skua, the moth, the boot people
  (`villager0/1`, `wayfarer`); the Snowman is built in code (models.js `snowman`). Creature group `act12: ['bear', 'skua', 'moth']`.

## 2. Files

New: `src/world/gen12.js`, `src/world/build12.js`, `src/game/world12.js`, `src/i18n/text12.js`, `tools/act12.mjs`,
`tools/check-act12.mjs`, `tools/audio12.mjs`. Hooks in: `gen.js`, `build.js` (`ACT12`, `ground12`, the waking rings), `atmos.js`,
`fx.js` (ambients `almonds`, `winterfold`), `world.js`, `combat.js`, `player.js`, `skills.js`, `stats.js`, `state.js`, `boot.js`,
`wake.js`, `data.js`, `actors.js`, `creatures.js`, `models.js`, `ai.js`, `story.js`, `text.js`, `screens.js`, `panels.js`, `hud.js`,
`icons.js`, `style.css`, `audio.js`, `coop.js`, `tools/coop.mjs`, `tools/balance-act.mjs`.

world12 exports: `act12Zone(z)`, `act12Enter(z)`, `act12Tick(z, dt)`, `almondPath(z)`, `fields12(F)`, `heralds12(F)`, `naps12(F)`,
`ring12(x, z, by)`, `masked12(hero)`, `napAdd12(v, o)`, `nap12` (the meter), `echo12Set/Clear`, `act12Presence(z)`, `snap12(z)`,
`guest12(z, c)`, `BELLS12`, `MASK12`, `NAP12`, `FIR12`.
Zone state: `z.act12 = { clock, fields: [it + trees], heralds: [it], naps: [it], firs: [{ x, z, load, t }], drum, mirror, mask,
trees: [k 1-2], branch, npcs, anims, warm: [{ x, z, r }] }`; `z.lvl.act12` holds build12's handles.

## 3. Zone 1: `almonds` (112 x 184, north at the top, gen7's frame as `genReeds`)

- `S.camp` (r 8) north: Morfo's Hut `S.hut`, her fire `S.fire`, `S.npcs.morfo`, `S.npcs.band` [3] (after the act), the waypoint,
  `exit.town`; `L.start`.
- `L.road` winding down to the Dancing Ground's north gap. `L.walls` [{ x0, z0, x1, z1 }] dry-stone terrace walls with gaps,
  blocked, snow on their tops, never closing anything off.
- `S.fields` (3), one a third of the valley, alternating sides, 14 m or more off the road: `{ k, x, z, r: 11, trees: [{ i: 1-4,
  x, z }] }`: the old almond tree at the middle (blocked r 0.8), four young ones at 6.5-7.5 m.
- `S.almonds` (16-24) scenery trees `{ x, z, s }` (blocked 0.35). `S.naps` (5) `{ k: 1-5, x, z }`, 9 m or more from anything.
- `S.arena` (r 15), the Dancing Ground: a low rim with two gaps (north to the road, south to the way up), `S.rimWall`, `S.poles`
  (mask poles on the rim), `S.drum`, `S.mirror` inside the rim; `L.boss`. `S.upPath` beyond the south gap: the exit to
  `winterfold` (`exit.winterfold`, locked `bearRest`, shut line `d.foldShut`).
- `L.packs` 14-18: `almonds`, `almondsBirds`, and one `almondsBand` asleep in each field (`field: k`, dormant).

## 4. Zone 2: `winterfold` (112 x 168)

- `S.camp` (r 8) north: the shepherds' fire `S.fire`, `S.npcs.argyris`, `S.npcs.morfo2`, the waypoint, `exit.almondsBack`.
- `S.folds` (3) `{ k, x, z, r: 6, gap (angle), herald: { x, z } }`: round dry-stone pens with one gap (`L.rings` their wall cells):
  k 1 the swallows (a ruined shelter's beam), 2 the bees (straw hives), 3 the South Wind (its skin bag on a post).
- `S.firs` (14-20) laden firs `{ k, x, z, s }` (blocked 0.5), at least two by each fold's gap. `S.flock` (30-44) sleeping sheep
  `{ x, z, s, rot }`, scenery, never on the path. `S.naps` (4) k 6-9.
- `S.arena` (r 15), Winter's Yard: a rim of snowbank and firs with one gap (north); `S.seat` his stone seat at the south rim;
  `S.yardTrees` (2) `{ k: 1-2, x, z }` 11-12 m from the middle, east and west; `L.boss`.
- `L.packs` 11-15: `winterfold`, `winterfoldWolves`, `winterfoldMoths`.

**Ground** `ground12(type)`: A `rime/snow`, P `rime/snowTrod`, B the code gravel, W the crag lifted for daylight, the dry slot the
code meadow (`uThaw`). `WAKE12`: four rings `(x, z, r, k)` in the ground's shader (a config's `rings: true`): inside a ring the
meadow stands instead of the snow, its edge ragged. After the act `uThaw` 0.8 in `almonds`, 0.55 in `winterfold`.
**Skies:** `almonds`, `almondsFight`, `almondsDay` (after); `winterfold`, `winterfold1`, `winterfold2` (the fight's phases),
`winterfoldDay` (sunrise, and after).

## 5. The foes (data.js `MONSTERS`; *first pass*)

| kind | Greek / English | body | ai | hp | dmg | speed | notes |
|---|---|---|---|---|---|---|---|
| `koudounatos` | Κουδουνάτος / Bell-man | villager, a shaggy mask, a belt of bells | `melee` | 1.6 | 1.1 | 4.3 | `mummer` |
| `tragos` | Τραγόμασκα / Goat-mask | villager, a horned mask | `butt12` | 1.8 | 1.3 | 4.8 | a run 9 m x 1.8, told 0.8 s; `mummer` |
| `alevras` | Αλευράς / Flour-thrower | villager, a white mask, a sack | `flour12` | 1.2 | 0.9 | 4.4 | a sack at her: a circle r 2.4 told 1.1 s, a cloud 5 s (x0.7 pace); `mummer` |
| `kissa` | Κίσσα / Magpie | skua | `bat` | 0.5 | 0.55 | 7.5 | not fooled by the mask: cries (`cry12`) |
| `chionolykos` | Χιονόλυκος / Snow Wolf | warg, white | `pounce` | 1.7 | 1.2 | 6.6 | `snow`: bursts into snow |
| `chionas` | Χιονάνθρωπος / Snowman | code `snowman` | `snowman12` | 5.2 | 2.1 | 2.9 | `packed12`; a snowball at 5-14 m (circle r 1.6, 1.0 s), a slam close (r 2.8, 0.8 s) |
| `nystalouda` | Νυσταλούδα / Drowsemoth | moth, pale | `bat` | 0.45 | 0.4 | 6.4 | its touch: Drowsiness +16 (`nap`) |

**Packs:** `almonds` [koudounatos 2, tragos 1, alevras 0.8], `almondsBirds` [kissa 1], `almondsBand` [koudounatos 1.5, tragos 1,
alevras 0.6] (dormant: `wake { d: 2.6, loud: 9, sleep }`), `winterfold` [chionolykos 2, chionas 0.7, nystalouda 1],
`winterfoldWolves` [chionolykos 1], `winterfoldMoths` [nystalouda 1], `bearCall` [koudounatos 1, tragos 1], `winterCall` [chionas 1].
**Struck down:** a mummer's mask drops, he stands up blinking and runs home (`home12`, ai.js `mummerHome12`): loot and XP paid, no
body. A `snow` foe bursts into snow. A Magpie in feathers.

## 6. Mechanic 1: the Bells

- skills.js `dodge()` in an Act XII zone with `bells12`: `ring12(pl.x, pl.z, pl)` where the dodge ends (a roll: at its middle).
- `BELLS12 = { r: 5.5, tree: 4.6, fir: 3.8, loud: 9, nap: 35, boss: { r: 6.5, stagger: 0.8, take: 1.2, t: 3, again: 12 },
  crack: { r: 5.5, t: 6, take: 1.4 }, packed: 0.35 }`.
- The ring: a gold ripple, the sound `bells12` (pitched at random), then: a field's sleeping young tree within `tree` opens
  (`bloom12`); a yard tree readied by the fight takes one of its three rings; a laden fir within `fir` drops its snow; a
  `packed12` foe within `crack.r` is cracked (`a.crackT12 = 6`: x1.4, otherwise x0.35); a boss within `boss.r` is staggered
  (once each 12 s, x1.2 for 3 s); sleepers with `wake.loud` within `loud` wake; her Drowsiness -35.
- **Laden firs** `FIR12 = { tell: 0.6, r: 3.0, foe: 22, daze: 1.6, hero: 4, again: 22, elite: 0.5 }`: shaken, a circle told 0.6 s, then
  the load falls: a foe in it takes 22% of its life (a champion or rare half) and is dazed 1.6 s, a boss is staggered, the hero
  takes 4% and Drowsiness 12. Its load is back after 22 s.

## 7. Mechanic 2: the Mask

- From `mask12` (Morfo's gift). `MASK12 = { quiet: 5, see: 3.4, hit: 1.6, window: 0.3 }`. On when 5 s have passed since she struck or
  was struck, no foe within 16 m is after her and no boss fight is on. `pl.mask12` true; the buff row shows it (`masked`, no
  number); the mask is drawn on her face, and pushed up on her head when off.
- ai.js `aggroCheck`: a masked hero is noticed within `see` instead of 13 m. A `kissa` sees her at 11 m, cries, and the mask is
  off for everyone within 14 m of the bird.
- combat.js `damage()`: her blows within `window` of the first from behind the mask are x`hit`; the mask is off.

## 8. Mechanic 3: Drowsiness, and the waking

- `NAP12 = { moth: 16, blanket: 40, hush: 16 (a s), breath: 15, drift: 1.4 (a s, winterfold until winterRest, out of a warm ring),
  out: 5 (a s, elsewhere), warm: 22 (a s by an open tree or a fire), nod: 1.2, after: 25, k: [0.6, 1, 1, 1.1, 1.2, 1.3] }`. At 100 she
  nods off: root and no act for `nod` s, the lids close on the screen; a blow wakes her at once. The meter is a small moon by the
  buffs; from 60 the lids begin to droop (style.css `#lids`).
- **The fields:** four young trees rung open, then the old tree opens to the hand (`field12`, `field12.wake`, touch 1.8 s, a blow breaks
  it): `field12_<k>`, the snow draws back in a ring (`WAKE12`) to r 15, the old tree flowers, a place to wake. Toast `field12.done` /
  `.all`. An unfinished field sleeps again on the next visit.
- **The heralds** (winterfold): `herald12`, prompt `herald12.wake.<k>`, touch 2.2 s, a blow breaks it: `wake12_<k>`, toast `herald12.done` /
  `.all`, a dream (story.js, chorus, dawn-rose): `d.dream12.<n>.1-3`, then `d.herald.<k>`.
- **The Nine Sleepyheads:** `sleepy12`, prompt `sleepy12.wake` with `sleepy12.name.<k>`, touch 1.6 s; shut until `bells12`; `nap12_<k>`;
  toast its own line `sleepy12.say.<k>`, then `q.naps` {0}/9; all nine: `naps12`, the blessing x1.25.

## 9. Boss 1: the Bear (`arkouda`)

hp 2600, dmg 2.55, speed 5.0, radius 0.85, scale 2.0, ai `arkouda`, `spare`, held back until `field12_1..3`; phases [0.66, 0.33], wake 14.
- **Moves:** `swipe` (basic: cone 4.6 m, 0.9, 0.6 s, x1.1, push 3); `dance` (phaseCd [11, 10, 9]: three beats of the drum, each told in
  turn: the disc r 3.4 at 0.9 s, the ring 3.4-6.6 at 1.6 s, the ring 6.6-9.8 at 2.3 s; in his last phase from the outside in; x1.0, push
  3); `rush` (phaseCd [10, 9, 8]: a line 16 m x 2.8 at the farthest hero, 0.95 s, x1.25; into the rim he is dazed 2.2 s); `masks`
  (phase 2 up, cd 15: he shakes the poles, five masks fall in circles r 2.0 round the heroes, 1.2 s, x0.8); `band` (phase 2 up,
  cd 26: two of `bearCall`, three for three heroes, at most four).
- `arkoudaReady(k)`: the drum (1, `drum12`, touch 1.5 s) at 66%, the mirror (2, `mirror12`) at 33%; used, `arkoudaStop(k)`: 5 s dazed,
  x1.5, his band runs home.
- **The floor** 5%: `arkoudaFloor`, the mask bare to the hand (`maskK`, touch 2.0 s, tough): `bearRest`; the bear's body goes, an old
  man (`argyris`) kneels where it stood, and Morfo walks to him. After 25 s at the floor he sits (a daze of 6 s every 12).

## 10. Boss 2: Old Winter (`cheimonas`)

hp 2900, dmg 2.55, speed 3.2, radius 0.6, scale 2.0, ai `cheimonas`, `spare`, held back until `wake12_1..3`; phases [0.66, 0.33], wake 15.
- **Moves:** `crook` (basic: cone 5.2 m, 0.9, 0.65 s, x1.1, push 4); `blanket` (phaseCd [9, 8, 7]: a circle r 3.4 at the farthest hero, 1.4 s:
  x0.6, held 0.9 s, Drowsiness 40; twice in his last phase); `flock` (phaseCd [13, 12, 11]: he whistles, 1 / 2 / 3 lanes 2.8 m wide across the
  yard told 1.3 s, his flock of snow runs through: x1.1, push 5); `breath` (phase 2 up, cd 15: cone 13 m, 0.42, 1.1 s, x0.7, push 8,
  Drowsiness 15); `snowmen` (phase 2 up, cd 28: one `winterCall`, two for three heroes, at most two); `hush` (phase 3, cd 20: a ring r 9
  round him for 4 s: the bells are dumb in it, Drowsiness 16 a second; none by an open tree).
- `cheimonasTreeReady(k)` at 66% and 33%: a yard tree is ready; **three rings** open it (`tree12`); open, `cheimonasTree(k)`: he stops 5 s
  to look at it (dazed, x1.5); the sky goes up a step.
- **The floor** 5%: `cheimonasFloor`, the branch (`branchK`, touch 2.0 s, tough): `winterRest`; the sun rises (`winterfoldDay`), he looks
  at the branch, gets up and walks off north, crocuses in his footprints.
- Blows x0.75 on Wanderer for both; moves x1.25 apart there.

## 11. The story (story.js, the last block; text12.js)

| q | Greek / English | flags |
|---|---|---|
| 80 | «Χιονίζει ακόμα, και κανείς δεν ξυπνάει. Μίλα με την Ελιάνθη» / "It is still snowing, and nobody wakes. Speak with Elianthe" | `call12` |
| 81 | «Πάρε το Μονοπάτι της Μυγδαλιάς» / "Take the Almond Path" | `bells12` |
| 82 | «Ξύπνα τα τρία χωράφια με τα κουδούνια ({0}/3)» / "Wake the three fields with the bells ({0}/3)" | `field12_1..3`, `mask12` |
| 83 | «Βρες την Αρκούδα στο Χοροστάσι» (83b «Βγάλ' του τη μάσκα») / "Find the Bear on the Dancing Ground" | `bearRest` |
| 84 | «Ανέβα στο Χειμαδιό» / "Climb to Winterfold" | |
| 85 | «Ξύπνα όσους κρατάει κοιμισμένους ο Χειμώνας ({0}/3)» / "Wake the ones Winter keeps asleep ({0}/3)" | `wake12_1..3` |
| 86 | «Στην Αυλή του Χειμώνα» (86b «Δώσ' του το ανθισμένο κλαδί») / "In Winter's Yard" | `winterRest` |
| 87 | «Η άνοιξη ήρθε, κι ο Χειμώνας την είδε» / "Spring has come, and Winter has seen it" | `act12` |

The hook (`d.hook12`) on her next entry to Whitecliff at 79 with `act11`; Elianthe `d.elianthe12.1-5`; sleepy villagers `d.sleepy12*`;
Morfo `d.morfo.1-4` (the mask on her first talk; a hero who walks past her gets it at the first field), the band and the rest as
Act XI's people. `actComplete(12)`, the act's panel, `game.sub12`, `d.home12`. `?nostory` moves flags and plays no scene.

## 12. After the act, and the rest

- **Echoes** `echo.arkouda`, `echo.cheimonas`. **Legendaries:** `arkouda` → `bellBelt` «Τα Κουδούνια του Αργύρη» / "Argyris's Bells" (amulet: +8%
  damage; after a dodge, foes within 4 m are dazed 0.5 s, once each 6 s); `cheimonas` → `winterCloak` «Η Κάπα του Χειμώνα» / "Winter's Cloak"
  (chest: +12% life; a blow that would take her under 30% leaves 3 s of 35% less harm, once each 30 s).
- **The blessing** `BOONS[12]` (`boon.h12` «Το χάραμα» / "Daybreak"): `bell12b` (move 6, cdr 8), `mask12b` (dmgPct 12, armorPct 6), `branch12b`
  (lifePct 12, resRegen 10). x1.25 with `naps12`.
- **After `act12`:** both zones thawed and in flower, no Drowsiness, the band at Morfo's fire, no mummer in the packs of `almonds`
  (Magpies and Snow Wolves only).
- **Sounds:** `bells12`, `bloom12`, `maskOn12`, `maskOff12`, `magpie12`, `snowLoad12`, `snowball12`, `drum12`, `sheep12`, `hush12`, `whistle12`,
  `yawn12`, `mummerHome12`, `branch12`. **Themes:** `almonds`, `winterfold`, `arkouda`, `cheimonas`.

## 13. Co-op (protocol 14, the release commit)

`o.c12 = [clock tenths, ready bits (drum 1, mirror 2), the yard trees' rings (2 bits each), the mask bare, the branch bare, the firs'
loads (bits)]`; fields, heralds and sleepyheads travel as the host's flags (`act12Presence`). A guest's ring goes to the host (`'r12'`:
her place), which does what it does to the world; her own page does what it does to her (Drowsiness). Her mask is hers; the host
reads it from her state bits. A guest's touch on this act's kinds is done on the host (`USE12`).

## 14. Tests

`tools/act12.mjs <name>`: `almonds`, `winterfold`, `path`, `bells`, `firs`, `mask`, `nap`, `fields`, `heralds`, `sleepy`, `bear`, `winter`, `play12`,
`echo12`, `wake`; `node tools/check-act12.mjs 400`; `node tools/coop.mjs act12`; `node tools/audio12.mjs <base>`; the bot
(`balance-act.mjs --zone almonds|winterfold`, `--boss arkouda|cheimonas`); check-keys and check-scope.

## 15. Built, and where it differs from the lines above

Built in one session on 28 December (`docs/act12-briefs/reports/stages-A-F.md`: tests, balance, the look, what was not
checked). What differs from §1-14, as built:

- **Formats.** `SAVE_FMT` 9 and co-op `VER` 14 are in the tree since the act's co-op stage; nothing is released yet.
- **The numbers** (§1, §5, §9-10). `HAZ12` is Act XI's row x1.2 life and x1.25 blows from Warden up (first pass x1.08 /
  x1.06: the Terraces' packs fell in 1.6 s to a ranger); Wanderer's row is Act XI's own. The Bear 2450 life (was 2600), Old
  Winter 2680 (was 2900): on Nightmare a mage stood 280 s and more. `BELLS12`, `FIR12` and `MASK12` are world12.js's, `NAP12`
  drowse12.js's; `BELLS12.yard` 3 is a yard tree's rings, `MASK12.bird` 11 / `cry` 14 the Magpie's, `NAP12.fir` 12 the load's,
  `NAP12.low` 60 the lids' first droop.
- **Whitecliff** (§11). From the hook to the act's end it lies under snow at midday (world12 `townSnow12`, called last by
  world.js `enterZone`): `WIND.uTown` whitens the ground's shader (`GROUND.town.white`: snow on the litter, the road's stones
  walked bare) and everything else that faces up (build.js `whiteTown12` patches each lit material once, after its own
  colours); `uSnow` does the trees and the waypoint; sky `ATMOS.townSnow`, ambient `townSnow`. Her first time home after the
  act (87, before `home12`) is a morning (`townMorning`) with petals.
- **Asleep on her feet** (§8). While she nods no blow, no skill and no touch of hers is taken (player.js `asleep`); a dodge
  wakes her, and so does any blow that lands (combat.js -> drowse12 `napHit12`), not only one worth 4% of her life.
- **The mask's first blow** (§7) is her hand's or any skill's, a whirl or a rain of arrows too. What strikes by itself is
  marked `mask0` and neither takes the mask off nor gets the x1.6: thorns, a Challenge's return, a pet's bite, a kill's burst.
- **Morfo by the drum** (§9) keeps her talk shut while the Bear is up (world12 `up12`): no soup in the middle of a fight, and
  the drum's prompt is the one seen there (`prio` on the drum, the mirror, the mask and the branch). Once he is free, in the
  same visit, she has a line of her own (`d.morfo.freed`); Argyris kneels where the Bear fell.
- **No blood**: the Bear, the Magpies and the Drowsemoths are struck as cloth.
- **What a fight has laid stays laid** (§9-10). A boss keeps its life over her fall (the game's rule), so `act12Enter` no
  longer resets the drum, the mirror, the yard's trees, the sky or the last touch while `fight(kind)`; before, a fall at the
  floor left the mask or the branch shut and the fight without an end. The same fault, older, is mended in Act VIII (the
  Flame, the shutters), Act IX (the great crack, the pits, the High Fire), Act X (the kerchief, the Great Dam, the bowls and
  boasts) and Act XI (the ring, the bread, the lamps). One rule for all: state.js `standing(z, kind)` (also an echo called and
  not yet roused) and `fighting(z, kind)`. The echoes too: the Lame Chief's could not be ended after a fall (its crack was
  covered by the story).
- **A fight gone back into** has its bar, its music at the phase he is in and its sky again (world.js `enterZone` -> bus
  `bossBack` -> hud.js `bossBar`, each act's own sky), every act's bosses: before, the rest of it was fought with none of them.
- **A cut move takes all of its tells with it** (ai.js `cut12`): `tele2` is one shape or a list (the flock's lanes).
- **The Bear unmasked** (§9). The two stay where they stood (`A.met`): Morfo runs to him in 6 s at most, and only then
  `bearUndone12` and the story's words.
- **The look** (§3-5). Walls of round dry stones with a soft ridge of snow; drifts as seamless mounds in the ground's own
  shade; both gone after the act (`A.setSpring`), the hut's roof turf. The Dancing Ground's floor is a worn ring at r 6.6,
  not a disc. The mummers, the Bear (carved mask, a collar of bells), Old Winter (hood, robe, beard, crook), Morfo and
  Argyris (scarf, shawl, skirt, waistcoat) are dressed in models.js, each piece in its own colour (actors.js `own12`), hung
  from a bone's rest pose (`attachUpright(.., rest)`). Quality 0 draws lighter sheep, firs' loads and drifts.
- **Cloth the right way out** (models.js `cloth`): the hoods and cowls of older acts were drawn from their inside only.
- **On snow** the goal's line lies on a dark strip (`body.white`, set by world.js for a daylit zone with `uSnow`), and every
  name over the world has a dark edge (overlay.js `inked`).
- **The star** on the map and the arrow (`src/ui/goals.js` `laterGoal`): quests 31-87 had none, the goals of Acts VI to XII; now
  the zone's own place, or the next exit on the way.
- **Co-op** (§13). `o.c12 = [clock tenths % 100000, drum 1 | mirror 2, the yard's trees (2 bits of rings each, 8 << k ready),
  the mask bare, the branch bare, the firs bare or letting go (bits), the young trees open (4 bits a field)]`. Events: `r12`
  (a guest's ring, to the host, within 14 m of her stand-in), `w12` (the hush), `f12` (the flock), `l12` (the flour's cloud),
  `y12` (the Magpie's cry). State bits 16 (her mask down) and 32 (she has one). Monster bit 17: a boss's echo, so a guest's
  page goes back to the zone's music, sky and things when it is laid down (story.js `echoOver`, Acts VIII to XII). `nap` rides
  the hurt message, 40 at most. `ZONE_BOSS`, `USE12`; the mask and the branch follow their boss (`reed11Follow`). The act's
  hints are the guest's own (`OWN_FLAG`), and so are the five x1.25 flags of Acts VIII to XII.
- **Tests** (§14) beside the list: `band`, `panels12`, `fall` (an outdir ending in W or B: one of the two fights);
  `coop.mjs act12a|act12b|act12c|act12d|act12e`.
