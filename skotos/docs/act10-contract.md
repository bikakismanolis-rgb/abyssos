# Act X «Το Καταμεσήμερο»: the contract

9 December 2026. Written from `docs/act10-design.md`, in Act IX's form (`act9-contract.md`). Every name, number, flag,
event and file of the act is here; a stage that needs another adds it here in the same commit. Numbers marked *first
pass* are the bot's to tune in stage E (and the owner's to judge in play).

## 1. The frame

- **From:** a save at quest 63 with `act9` (`hero.act9 >= 0` or `flags.act9`). Act X's quests are 64-70; its end state is
  71. `questText` caps at 71 (story.js `Math.min(G.hero.quest, 71)`).
- **The way in:** the Harvest Road, a lane out of Whitecliff's south-east (gen.js, cut last with no draws, as the four
  before it: nothing else in the village moves), a signpost and a lamp; its exit is pushed by the world once quest 64
  is reached (world10.js `harvestRoad`, label `exit.floors`).
- **Levels:** `floors` 58, `gully` 61. Hero cap 50 + Mastery, as Act IX.
- **Damage rows:** `HAZ10` = `HAZ9` with the creatures' life x1.12 and blows x1.1 (*first pass*); `HAZ_ACT[10] = HAZ10`.
- **Formats** (the release commit only, stage E): on the branch it was built on, `SAVE_FMT` 6 and co-op `VER` 11;
  moved onto the live game (whose Act IX already took 6 and 11, v31), `SAVE_FMT` 7 (a page of 6 refuses a hero holding
  `act10` or Act X's blessing: save.js `newer`) and co-op `VER` 12.
- **Nothing downloaded.** Bodies: `spider`, `warg`, the people set's `villager2` (boot), and `smokeEater`, `emberTick`,
  `skua`, `deepworm` (creature group `act10`). Layers: the code-made meadow, gravel and crag (gfx/codetex.js), the boot
  trail.

## 2. Files and who owns what

| file | what | new / touched |
|---|---|---|
| `src/world/gen10.js` | `genFloors(seed)`, `genGully(seed)` on gen7's frame (`daylight7`, `finish7`, `settle7`) | new |
| `src/world/build10.js` | `act10Level(L, lvl)`: the threshing floors (paved discs, poles), the Marble Floor and its rim, haystacks, wheat, the wayside stones and bowls, the whirlwinds' bodies, plane trees and their shade discs, the dams, the pools' and the bed's water, the boast stones; kept as `lvl.act10` | new |
| `src/game/world10.js` | the zones' logic: `act10Zone`, `act10Enter`, `act10Tick`, the Voice, the whirlwinds, the dances, the bowls, the boulders, the dams, the echoes, `act10Presence`, `guest10`, `harvestRoad` | new |
| `src/i18n/text10.js` | every Act X string, `TEXT10` | new |
| `src/game/world.js` | `ZONES.floors`, `ZONES.gully`, `READY.summer`, `zonePacks`, the generator and builder calls, the hooks into world10 | touched |
| `src/game/story.js` | quests 64-71 (the last block), `actComplete(10)`, `questText` | touched |
| `src/game/data.js` | `HAZ10`, the seven foes, the packs, `leader10`, `kyra`, `drakos`, `BOONS[10]`, two legendaries, `LEG_FROM` rows | touched |
| `src/game/ai.js` | `KYRA`, `DRAKOS`, the dancer, the Wind-maid's song | touched |
| `src/game/skills.js`, `player.js`, `ui/hud.js` | the Voice: `pl.mute` (no skill but the basic one while it runs), its look on the buttons | touched |
| `src/world/build.js` | `ACT10`, `ground10` | touched |
| `src/world/atmos.js` | `ATMOS.floors`, `floorsFight`, `gully`, `gullyFight` | touched |
| `src/world/gen.js` | the Harvest Road's lane in Whitecliff | touched |
| `src/audio/audio.js` | themes `floors`, `gully`, `kyra`, `drakos`; the whirl and the water | touched |
| `src/gfx/fx.js` | ambients `floors` (chaff and heat), `gully` (dust, then spray) | touched |
| `src/gfx/creatures.js` | `ACT_FILES.act10` | touched |
| `src/net/coop.js` | protocol 11's fields (`o.c10`), the act on a guest's page | touched (stage C) |
| `src/game/save.js`, `state.js`, `stats.js`, `boot.js`, `wake.js`, `ui/*` | `hero.act10`, the act's panel, the title's subtitle, the blessing, the waypoints | touched |
| `tools/act10.mjs`, `tools/check-act10.mjs` | the act's scenarios and its layout check | new |
| `tools/balance-act.mjs`, `tools/coop.mjs` | `floors`, `gully`, `kyra`, `drakos`; `coop.mjs act10` | touched |

world10.js imports what it needs from world.js and world.js calls world10's entry points only at run time (never while
modules load), so the cycle is safe (Act IX's rule).

## 3. Zone 1: `floors` «Τα Αλώνια» / "The Threshing Floors"

`ZONES.floors = { level: 58, music: 'floors', ambient: 'floors', atmos: 'floors', act: 10, pack: 'summer', light: 'sun' }`.

**Layout** `genFloors(seed)`, 112 x 184, north at the top (the hero comes down the Harvest Road from Whitecliff):
- `S.camp` at the north end (r 8): the Reapers' Camp, Elianthe (`S.npcs.healer`), three voiceless reapers
  (`S.npcs.mutes`), an awning, the waypoint, the exit to town.
- `L.road`: the Harvest Road winding down the middle to the Marble Floor (`L.trail`).
- `S.floors` (3): `{ k: 1-3, x, z, r: 7.5, pole: { x, z } }`, the great threshing floors, one in each third of the
  valley, sides alternating, 16 m or more off the road, a trodden spur to each. The disc is open floor; the pole's cell
  is blocked.
- `S.stones` (9): `{ k: 1-9, x, z }`, the wayside stones of Milk and Honey, each 9 m or more from anything else.
- `S.stacks` (haystacks, blocked, 14-20), `L.wheat` (`[{ x0, z0, x1, z1 }]`, standing corn: scenery, walkable),
  `L.walls` (Act VIII's format: dry-stone runs along some fields).
- `S.bed`: a dry stream bed down the east rim (`L.low` cells, 3 wide) and `S.pool` (a hollow of `L.low` cells, r 5, by
  the Marble Floor): dry until `act10`, then water (build10).
- `S.arena` (r 15) at the south end: the Marble Floor, a rim of low wall with two gaps (north, south), three offering
  stands at the rim (`S.bowls`, k 1-3, at 120°); `L.boss`.
- `S.gullyMouth` beyond the south gap: the exit to `gully` (`exit.gully`, locked `kyraRest`).
- `L.whirls` (6): `{ k, a: { x, z }, b: { x, z }, r: 2.4, speed: 3, third: 1-3, t0 }`, the roaming whirlwinds, each
  going to and fro along its line (two across each third of the valley, crossing the road).
- `L.packs`: 14-18, tags `floors`, `floorsCrows`, `floorsMaids`; none within 12 m of a great floor's pole or 6 m of a
  wayside stone.
- Checks (`check-act10.mjs`): the camp, every floor's rim, every stone, the arena and the gully's mouth reachable from
  the start; three floors, nine stones; the Marble Floor's gaps the only ways in; no pack in the camp.

**Ground** `ground10('floors')`: A the code-made meadow as wheat-gold stubble, B the code-made gravel as dry earth, P
the trail's pale dust, W the code-made crag; no water slot.

**Atmosphere** `ATMOS.floors`: high noon, hot and pale: `{ ...ATMOS.tinder, fog: 0xe6dcc0, density: 0.009, sky:
0xd4e2f2, ground: 0x7a6a3c, hemi: 1.32, moon: 0xfff4d8, moonI: 2.6, sun: [-6, 26, 5] }` (*look gate*). Ambient
`floors`: chaff on a slow hot wind, heat haze low over the stubble.

## 4. Zone 2: `gully` «Το Δρακονέρι» / "The Drakos's Water"

`ZONES.gully = { level: 61, music: 'gully', ambient: 'gully', atmos: 'gully', act: 10, pack: 'summer', light: 'sun' }`.

**Layout** `genGully(seed)`, 96 x 176, north at the top (the hero comes up from the Floors):
- `S.camp` (r 8): the Great Plane Tree, the waypoint, old Thymios the water-keeper (`S.npcs.keeper`), the way back
  (`exit.floorsBack` to `floors`, arriving at the gully's mouth).
- `S.bed`: the dry bed (`L.low`, 3 wide) from the camp south to the Head Spring, in four stretches (`L.stretches`
  `[{ k: 0-3, cells }]`: stretch k lies below dam k + 1; stretch 3 is the spring's own run); the path (`L.trail`) beside
  it, crossing it at fords (floor cells across the bed).
- `S.pools` (3): `{ k: 1-3, x, z, r: 4.5-5.5 }`, `L.low` hollows on the bed's line; `S.dams` (3): `{ k, x, z, dir,
  stone: { x, z } }`, a wall of boulders across the bed below pool k (its cells blocked) and the sluice stone beside it,
  on open floor.
- `S.planes` (10-14): `{ x, z, r: 4.5 }`, plane trees (the trunk's cell blocked); `L.shade` is set within r of each. One
  stands 6-9 m from each dam's stone and never over it; along the path no two are more than 17 m apart.
- `S.arena` (r 15): the Head Spring's hollow; `S.spring` (a pool, `L.low`, r 4.5, at its south side), `S.greatDam`
  `{ x, z, stone: { x, z } }` north of the pool, `S.boasts` (2): `{ k: 1 the cheese | 2 the lark, x, z }` at the rim;
  `L.boss`.
- `L.packs`: 9-11, tags `gully`, `gullySons`, and `gullyMaids` (two Wind-maids by each pool, `pool: k`).
- Checks: the camp, every dam's stone, every pool's rim, the arena, the Great Dam's stone and both boast stones
  reachable; three dams, three pools; a plane's shade within 9 m of every dam's stone; no stone in shade; no pack in the
  camp.

**Ground** `ground10('gully')`: A the code-made gravel as pale river stones, B the meadow as dry summer grass, P the
trail, W the crag (sunlit limestone). **Atmosphere** `ATMOS.gully`: `{ ...ATMOS.floors, fog: 0xdcd8c8, sky: 0xcfe0f4,
ground: 0x6e6a52, sun: [-10, 24, 9] }`.

## 5. The foes (data.js `MONSTERS`)

| kind | Greek / English | body | role | hp | dmg | speed | notes |
|---|---|---|---|---|---|---|---|
| `sfalangi` | Σφαλάγγι / Field Spider | spider | melee, quick | 1.4 | 1.1 | 5.4 | straw-gold; poison |
| `akrida` | Ακρίδα / Locust | emberTick x1.2 | swarm | 0.6 | 0.7 | 6.4 | green-gold; in threes and fours |
| `kourouna` | Κουρούνα / Crow | skua | flock, dives | 0.5 | 0.6 | 7.5 | black; `mob` |
| `astritis` | Αστρίτης / Adder | deepworm x0.5 | burrower | 1.9 | 1.25 | 3.8 | sand; rises, spits |
| `anemiki` | Ανεμική / Wind-maid | villager2 x1.05 | caster 10 m | 1.5 | 1.0 | 5.2 | white, veiled, a little see-through; her Song (a cone 8 m, 0.9 s) takes the Voice 3 s; struck down she turns to wind (`wind`: no body, no blood) |
| `drakopoulo` | Δρακόπουλο / Drakos's Son | smokeEater x1.45 | brute | 5.4 | 2.3 | 3.7 | sun-brown; a club |
| `drakoskylo` | Δρακόσκυλο / Ogre-hound | warg x1.3 | pack hunter | 1.8 | 1.3 | 6.2 | tawny; pounce |

**Packs:** `floors` [sfalangi 3, akrida 2.5, astritis 0.8], `floorsCrows` [kourouna 1], `floorsMaids` [anemiki 1.6,
sfalangi 1.5, kourouna 1], `gully` [astritis 1.4, sfalangi 2, akrida 2, kourouna 0.8], `gullySons` [drakopoulo 0.5,
drakoskylo 2], `gullyMaids` [anemiki 1], `kyraCall` [anemiki 1], `drakosCall` [drakoskylo 1].

`leader10` «Η Πρωτοχορεύτρα» / "The Leader of the Dance": villager2 x1.15, white; never strikes; her life is the
dance's (§7).

## 6. Mechanic 1: the Voice (`pl.mute`, seconds)

- While `pl.mute > 0` no skill but the basic one can be used (skills.js `canUse` → `'mute'`: a soft "denied" and, once
  each 4 s, the toast `mute10.no`); the dodge and the flask are hers. The skill buttons are drawn grey (`hud` class
  `mute`). It runs down everywhere (player.js), is 0 on a death and on every zone entry.
- **Sources:** a whirlwind's touch (4 s; Wanderer 3 s), a Wind-maid's Song (3 s), the inside of a dance (kept at 0.6 s
  while she stands on the floor, so it ends 0.6 s after she steps off), the Lady's Song (5 s) and Whirl (3 s).
- **A whirlwind** (`L.whirls`, world10 `whirls`): a disc of r 2.4 going to and fro along its line at 3 m/s by the
  zone's clock (`z.act10.clock`). A hero inside it: the Voice, a blow of 6% of her life (a pure share, once a touch) and
  a push of 3 m out along its way; it cannot catch her again for 2.5 s. Foes are not touched by it. The whirlwinds of
  third k are gone once `dance<k>` is set.
- Bus: `mute10(sec, why)`.

## 7. Mechanic 2: the Dance (world10 dances)

- A great floor (`S.floors`) while `dance<k>` is unset: six dancers (figures, `villager2`, white and veiled: no blow
  touches them) and the Leader (`leader10`, a foe) go round the pole on r 5 at 0.5 rad/s by the zone's clock. They are
  made when a hero comes within 44 m and are gone with the dance.
- **No blow from outside:** the Leader takes no harm from a hero who stands off the floor (toast `dance10.out`, once).
- **The gusts:** every 3.2 s (Wanderer 4.2) a cone from the pole (7.5 m, half-arc 0.42, tell 0.9 s) at an angle that
  goes round by 0.9 rad each time: x0.9 of the Leader's blow, a push of 4 m outward.
- **The stumble:** blows cannot take the Leader below 5% of her life; there the dance stumbles: she kneels, the gusts
  stop and the kerchief is bare to the hand for 9 s (`kind: 'kerchief10'`, prompt `kerchief10.take`, touch 1.2 s, a
  blow breaks it). Not taken in time, the dance goes on and she is back at 40%.
- **Taken:** flag `dance<k>`, the dancers and the Leader turn to wind, the third's whirlwinds die down, toast
  `dance10.done` / `dance10.all`, the floor a place to wake. Bus: `dance10(it, z, n)`.
- Leader's life: x6 of a creature's at her level (*first pass*: 30-45 s of plain blows).

## 8. Mechanic 3: Shade and the Dams (world10 boulders and dams)

- **The Drakos's eye:** in `gully`, until `drakosRest`, a hero in the sun who is more than 14 m from the camp and not in
  the Head Spring's hollow is thrown at: every 7 s (Wanderer 9; Hero and up 6) a boulder at where she stands, a circle
  of r 3 told 1.5 s (Wanderer 1.8): 15% of her life (a pure share) and a daze of her feet for 0.6 s. In shade (`L.shade`:
  the plane trees) the clock stands still and the first throw comes no sooner than 2.5 s after she steps out. In co-op
  each hero in the sun has a clock of her own (the host throws).
- **A dam** (`kind: 'dam10'`, prompt `dam10.open`, touch 2.5 s at its sluice stone, a blow breaks it): flag `dam<k>`,
  its boulders roll aside, the pool above it drops a hand, the water runs down stretch k - 1 (3 s from the dam to the
  stretch's foot), the pool's Wind-maids go with the water (they leave, no loot), every adder, spider and locust within
  8 m of that stretch's bed is driven out (it flees), toast `dam10.done` / `dam10.all`, the dam a place to wake.
  Bus: `dam10(it, z, n)`.
- Stretch 3 and the spring's pool run once the Great Dam is opened (§10).

## 9. Boss 1: the Lady of the Dance (`kyra`)

`kyra: { model: 'villager2', hp: 2300, dmg: 2.4, speed: 5.6, radius: 0.6, ai: 'kyra', reach: 3.4, xp: 440, boss, spare,
look: { scale: 1.35, tint: 0xeef4ff, tintAmt: 2.2, rim: 0xffffff, rimI: 0.7 } }` (*first pass*). Name `mon.kyra`
«Η Κυρά του Χορού», title `mon.kyra.t`.

- Held back (`updatePacks`) until `dance1..3`; at the Marble Floor's middle. Phases [0.66, 0.33]; wake 14.
- **Moves:** `snap` (basic: the kerchief's snap, a cone 4.2 m, 0.55 s, x1.05, push 3); `whirl` (cd 9 / 8 / 7: a line
  16 m by 3, told 0.9 s, she crosses it as wind: x1.25 and the Voice 3 s; twice in a row in her last phase); `song` (cd
  12: a cone 11 m, half-arc 0.52, 1.1 s: x0.8 and the Voice 5 s); `round` (phase 2 up, cd 18 / 15: from the floor's
  middle eight gusts in turn round the floor like a clock's hand, each a cone of 45° told 1.0 s, 0.45 s apart: x1.3,
  push 5); `maids` (phase 2 up, cd 22: three `kyraCall` at the rim, at most 5).
- **The bowls:** at 66% and 33% a bowl of milk and honey at the rim is ready (`kind: 'bowl10'`, prompt `bowl10.give`,
  touch 1.5 s, a blow breaks it). Given: her maids leave; she stops to it for 5 s (dazed: x1.5 taken). One a phase.
- **The floor:** 5%. Her kerchief is bare to the hand (`kind: 'kerchiefK'`, an interact that follows her; touch 2.0 s,
  only a heavy blow breaks it): `kyraRest` (saved), bus `bossRest('kyra')`. After 25 s at the floor she stumbles (a daze
  of 6 s every 12).
- **Co-op:** the Whirl through the hero farthest from her; a guest's touch on a bowl or the kerchief is done on the host.

## 10. Boss 2: the Drakos (`drakos`)

`drakos: { model: 'smokeEater', hp: 2600, dmg: 2.5, speed: 4.6, radius: 1.5, ai: 'drakos', reach: 4.4, xp: 480, boss,
big, spare, weapon: 'club', look: { scale: 2.6, tint: 0x9a8262, tintAmt: 0.7, rim: 0xfff0d0, rimI: 0.35 } }` (*first
pass*). Name `mon.drakos` «Ο Δράκος του Κεφαλόβρυσου», title `mon.drakos.t`.

- Held back until `dam1..3`; before the Great Dam. Phases [0.66, 0.33]; wake 15.
- **Moves:** `club` (basic: a cone 4.8 m, 0.65 s, x1.1, push 4); `boulder` (cd 7 / 6 / 5: one, two, three boulders by
  phase, circles of r 3.2 told 1.3 s, x1.2); `stomp` (cd 11, within 9 m: a circle of r 6.5 round him, 1.0 s, x1.35,
  push 7); `roar` (phase 2 up, cd 16: a cone 12 m, half-arc 0.6, 1.0 s, x0.7, push 9); `hounds` (phase 3, cd 24: two
  `drakosCall` from the rim, at most 3).
- **The boasts:** at 66% he boasts of squeezing water from a stone, and the cheese is ready at the rim; at 33% of
  throwing a stone out of sight, and the lark is ready (`kind: 'boast10'`, k 1-2, prompt `boast10.cheese` /
  `boast10.lark`, touch 1.5 s, a blow breaks it). Answered: he gapes for 5 s (dazed: x1.5 taken). One a phase.
- **The floor:** 5%. The Great Dam's stone is bare to the hand (`kind: 'great10'`, prompt `great10.open`, touch 2.5 s,
  only a heavy blow breaks it). Opened: the spring runs, he sits down in the water: `drakosRest` (saved),
  `bossRest('drakos')`. After 25 s at the floor he sits heavily (a daze of 6 s every 12).
- **Co-op:** boulders at random living heroes; the stomp where he stands.
- Blows x0.75 on Wanderer for both bosses (`BOSS10_DMG`, as Act IX's).

## 11. The story (story.js, the last block; text10.js)

| q | Greek / English | flags |
|---|---|---|
| 64 | «Οι θεριστές γύρισαν χωρίς φωνή. Μίλα με την Ελιάνθη» / "The reapers came home without their voices. Speak with Elianthe" | `call10` |
| 65 | «Πάρε τον Δρόμο του Θέρου για τα Αλώνια» / "Take the Harvest Road to the Threshing Floors" | `milk10` (Elianthe's word, and her bowls) |
| 66 | «Σταμάτα τον χορό στα τρία αλώνια: άρπαξε το μαντήλι ({0}/3)» / "Stop the dance on the three floors: snatch the kerchief ({0}/3)" | `dance1..3` |
| 67 | «Βρες την Κυρά του Χορού στο Μαρμαράλωνο» / "Find the Lady of the Dance on the Marble Floor" | |
| 68 | «Ανέβα τη ρεματιά ως το Δρακονέρι» / "Climb the gully to the Drakos's Water" | `kyraRest` |
| 69 | «Άνοιξε τις τρεις δέσες του Δράκου ({0}/3)» / "Open the Drakos's three dams ({0}/3)" | `dam1..3` |
| 70 | «Στο Κεφαλόβρυσο: νίκησε τον Δράκο» (70b «Άνοιξε τη Μεγάλη Δέση με τα χέρια σου») / "At the Head Spring: get the better of the Drakos" (70b "Open the Great Dam with your own hands") | `drakosRest` |
| 71 | «Το νερό μοιράζεται με τη σειρά, κι οι φωνές γύρισαν σπίτι» / "The water is shared by turns, and the voices have come home" | `act10` |

- **The hook:** a hero at quest 63 with `act9`, on her next entry to Whitecliff, 2.5 s in: `d.hook10`, quest 64.
  Elianthe (talk, quest 64): `d.elianthe10.1-5`, then quest 65 and `milk10`. While quest is 64-70 a villager in
  Whitecliff answers only «…» (`d.mute10`).
- **The Floors:** on entry at 65: `d.floors.1-2`, quest 66. After each dance `d.dance.<n>`. All three: quest 67.
- **The Lady:** `d.kyra` (intro), `.p2`, `.p3`, `.bowl`, `.floor`, `.rest`; after: `d.kyra.after`, quest 68.
- **The gully:** on entry at 68: `d.gully.1-2`, quest 69; Thymios (talk): `d.thymios.1-4` and `tricks10`; each dam
  `d.dam.<n>`; all three, quest 70.
- **The Drakos:** `d.drakos`, `.p2` (the first boast), `.p3` (the second), `.cheese`, `.lark`, `.floor` (70b), the
  water `d.spring.1`, then the end `d.end10.1-3`, `actComplete(10)` (`hero.act10`, `flags.act10`, quest 71), the act's
  panel (`act10.done`, `act10.sub`, `act10.next`), the title's subtitle `game.sub10`. At home after: `d.home10`
  (Elianthe), once.
- `?nostory` moves the flags and plays no scene, as Act IX.

## 12. After the act

- **Echoes** (once a day each): the Lady at the Marble Floor's north gap (`echo.kyra`), the Drakos by the Great Dam
  (`echo.drakos`); the bowls, the boasts and the Great Dam are set again for the echo and put back after (world10
  `echo10Set`, `echo10Clear`).
- **Legendaries** (first fall, `LEG_FROM`): `kyra` → `kerchief` «Το Μαντήλι της Κυράς» / "The Lady's Kerchief" (helm:
  +10% move speed; after a dodge, 2 s of +20% damage); `drakos` → `tallyStick` «Η Τσέτουλα του Νεροκράτη» / "The
  Water-keeper's Tally" (ring: +12% life; a boss's blow takes 8% less).
- **The blessing** `BOONS[10]` (header `boon.h10` «Το καταμεσήμερο»): `shade10` «Ο Ίσκιος του Πλάτανου» (lifePct 12,
  armorPct 10), `milk10b` «Μέλι και Γάλα» (dmgPct 10, resRegen 12), `turn10` «Η Σειρά του Νερού» (cdr 8, move 6).
  x1.25 with the nine bowls (`bowls10`, stats.js, as `twelve9`).
- **Milk and Honey:** nine wayside stones on the Floors, each with a small whirlwind going round it (r 3.4, 1.1 rad/s:
  it takes the Voice and breaks a touch); a bowl is left by a touch of 2.0 s (`kind: 'stone10'`, prompt `stone10.give`),
  flag `bowl10_<k>`. Count toast `q.bowls` «Μέλι και γάλα: {0}/9»; all nine, `bowls10`, toast `q.bowlsAll`. Its
  whirlwind then goes its way.
- **The water:** with `act10` the Floors' stream bed and the pool by the Marble Floor hold water, and no whirlwind
  roams.

## 13. Co-op (protocol 11, stage C)

`o.c10`: the zone's clock (tenths), the dance that has stumbled (k) and its kerchief bare, the bowls and boasts ready
(bits), the Great Dam and the Lady's kerchief bare, the dams opened; `act10Presence(z)` lays the host's flags on a
guest's zone; a guest's touch on a kerchief, a bowl, a wayside stone, a dam, a boast or the Great Dam is done on the
host (`'u'`), as Act IX's.

## 14. Tests (stage E unless said)

- `tools/act10.mjs <name>`: `floors`, `gully` (load, the packs fight; stage A), `road` (town → Harvest Road → Floors →
  gully and back), `mute` (a whirlwind takes the Voice: a skill is refused, the basic blow is not), `dance` (a dance
  stumbled and its kerchief taken; a blow from outside does nothing), `bowls` (the nine), `shade` (a boulder in the sun,
  none in shade), `dams` (three opened: the water, the Wind-maids gone), `kyra`, `drakos`, `play10` (the whole act with
  its story on), `echo10`, `wake`.
- `node tools/check-act10.mjs 300`: both layouts, 0 hard faults.
- `node tools/coop.mjs act10`; `tools/audio10.mjs` (the four themes: none silent, none clipping).
- The bot: `balance-act.mjs --boss kyra|drakos`, `--zone floors|gully`; Act IX's bands as the target.
- A regression of the older acts' scenarios on the release tree; both builds; the built artifact under the strict CSP
  on a desktop and a touch phone (title, Whitecliff, the Floors, the gully).

## 15. Stand-ins allowed until their stage

Stage A may stand Act VIII's music and ambient in the zones and Act IX's packs; stage B replaces the packs, stage D the
music. Each stage's report lists what still stands in.

## 16. Built (9 December), and where it differs from the lines above

- **The Drakos and his sons stand on the troll**, not the cyclops: the smoke-eater's body is a hunched crawler, and in
  the noon light it read as a bare skeleton. The Drakos x1.85, his sons x1.06, both sun-brown (tint 0xb9824a at 1.75,
  0xa87644 at 1.6: the people shader's grey-then-tint), each with a club of pale plane wood. A new field `def.heldTint`
  (actors.js) gives a creature's held things a tint of their own before they are first drawn (their flash, dissolve and
  rim still the body's): without it a strong skin tint turned the club red. `ACT_FILES.act10` is `embertick`, `skua`,
  `worm` (the troll is Act I's, always loaded).
- **The Marble Floor** is a grey veined marble (slabs 0x9a9c99-0xc0c2bd, its bed 0x868884), not white: the white Lady
  and her maids were lost on white stone at noon.
- **The gust** of a dance takes a share of her life (`DANCE10.share`: 8, 10, 11, 12, 12, 12% from Wanderer up, push 4),
  not x0.9 of the Leader's blow: the Leader's blow grows with her level and took a third of a weak hero's life. Every
  4.2, 3.2, 3.0, 2.8, 2.8, 2.8 s by difficulty.
- **The Voice** from a whirlwind lasts 3, 4, 4, 4.5, 4.5, 4.5 s by difficulty (`MUTE10.whirl`). The Drakos's eye throws
  every 9, 7, 6, 6, 6, 6 s, told 1.8, 1.5, 1.5, 1.4, 1.4, 1.4 s (`EYE10`).
- **On the screen:** the skill buttons grey while the Voice is gone (`.sk.mute`), a struck-through speech bubble on the
  buff row with its line (`hud.mute`); the Kerchief's 2 s after a dodge shows as a flame (`kerch`). A Locust on her back
  is named in the cling hint (`hud.clinging10`), not the Ember Tick.
- **The dancers** are the boot `villager2` as figures (`spawnNpc`, `a.still`, `a.noName`: no name over them), white and
  veiled with `ladyLook`; the Lady and the Wind-maids wear the same veil.
- **The water** is drawn, not lit: ribbons and discs of `MeshBasicMaterial` with a scrolling drawn texture (running
  water a clear blue 0x58b8ea, pools 0x4aa6dc, standing water a dark green 0x2c4c44), its flow a draw range that grows
  down the bed.
- **Co-op `o.c10`** is `[clock in tenths, the stumbled dances (bits), the bowls ready (bits), the boasts ready (bits),
  the Lady's kerchief bare, the Great Dam bare, each dance's turn in hundredths of a radian]`; the dams opened travel as
  the host's flags and are laid by `act10Presence`, not in `o.c10`.
- **Balance (stage E, the bot):** the Lady's `maids` are two a call (three for a party of three or more), at most four
  at once, every 26 s: three a call, five at once, every 22 s, and on Hero and Nightmare the Wind-maids' bolts outweighed
  her own blows (a death on Hero, twelve on Nightmare). The Adder's blow 1.15 (it was 1.25: one pack of Adders took a
  warden to 7% of her life on Warden). Every other number of §5-10 stands.
- **Talk kinds:** old Thymios `thymios`, the reapers `reaper`; Elianthe answers at the Reapers' Camp as in town.
- **Tests:** `tools/act10.mjs` opens a page again when the dev server drops the connection (`go`), presses Continue by
  the button's own click when Playwright finds it unstable; `wake`'s heroes are level 50 (a hero above 50 is refused as
  a newer version's). `coop.mjs act10`: a guest's bowl, the dance in step, a guest's dam.
