# Act XI, lane L (the ground): report

Lane L owns `src/world/gen11.js` (new), `src/world/gen.js` (the River Road only) and `tools/check-act11.mjs` (new). No other
file was touched. No git command that changes anything was run. Checks run: `node --check` on the three files, node
scripts that import only the pure generators (gen.js, gen10.js, gen11.js), and `node tools/check-act11.mjs 400`.

## Built

### `src/world/gen11.js` (507 lines)

The two layouts on gen7's frame, as gen10 (`daylight7`, `makeDraw`, `finish7`, `settle7`). Each zone runs a try loop
(gen7's way): `tryReeds` / `tryBridge` on the seed, then on `seed + k * 7919` while the zone's own fault list is not
empty (16 tries; the last is kept whatever it holds). Over 400 seeds every layout held on its first try (`tries 1.00`), so
in play `L.seed` is the zone's own seed.

- **1-37** the header: every field of both layouts, in gen10's form.
- **44-89** shared: `polyline`, `segD`, `segSeg`, `laneEnd`, `rectD`, `flood11`, `reached11`, `openDisc`, the reject
  tally, `dress11` (rocks at the cliffs' feet, a few stones on open ground; never on the path, a spot, a reedbed, the
  quarry, a lane, a bar, the arena; its own RNG, as dress10).
- **92-265 `genReeds` / `tryReeds`** (112 x 184, north at the top):
  - 107-121 the river along the west side: per row its far edge (`xw`, about x 7-9) and its width 14-20 m (fbm);
    `xe[z]` the first floor column east of it (about x 21-30). Its cells `HOLE` (`L.low`), z 3 to h-4. The valley
    floor from the water to the east cliff (`XR`, x 94-98), z 8 to the Stone-yard's middle - 3. `S.riverLine` north to
    south, a point every 2 m: `{ x, z, w }` (the water's middle and its width).
  - 122-129 the camp (r 8) by the water at the north end: the Ferryman's Hut (`S.hut`, blocked 3.8 x 3 m, its door east),
    old Stamatis at its door, the waypoint, `L.start`, `exit.town` (gen10's places).
  - 130-149 the Stone-yard (r 15, x 58-66, z 154.5), gen10's Marble Floor code with this act's names: the rim of cut
    blocks (`S.rimWall`, blocked) with the north and south gaps, the hill closing on the wall south of its middle; the
    keystone at the middle (blocked, its cell), the bread 1.6 m north of it, his ring 12.8 m out on the east or west side;
    `L.boss = { x, z, r }` its middle (ai.js reads `L.boss` as the arena); `S.bridgeFoot` 4.5 m past the south gap and the
    passage to it. The exit to `bridge` is not in the layout: world11 puts it there (as world10 the gully's mouth), and
    lane R's `act11Zone` already does (`S.bridgeFoot`, guarded by `!z.L.exits.some(...)`).
  - 150-160 the path: six legs from the camp to the Stone-yard's north gap, bends swinging between 14-18 m and 26-32 m
    east of the water; `L.trail` 3 cells wide, painted; `L.road` its points a metre apart. Never nearer the water than
    11.0 m over 400 seeds (the contract: 4).
  - 161-177 the three measuring posts, one in each third (z about 37-51, 70-84, 103-117), 2.0-3.8 m from the water's edge,
    10.5 m or more off the path, each at the water side of its own reedbed (`L.reeds[i].post = k`); reserve r 4.
  - 178-186 the quarry in the middle third: a floor cut back into the east cliff to x 101 (`S.quarry`, painted pale), four
    to six cut blocks on its east part (`S.blocks`, blocked, 2.6 m between them).
  - 187-208 the masons' camp (`S.masons { x, z, r: 7 }`) north of the Stone-yard: of the places with room, the one whose rim
    keeps 2.5-3.5 m off the path's last stretch, off every reedbed and post; two or three tents (blocked, facing the
    camp's middle) and the lime kiln (blocked) on the side away from the path, three masons between, young Lias on the
    path's side facing it.
  - 209-220 the reedbeds: the one by the Stone-yard's west side first (`S.yardReeds`: the Master Mason's Reed-men come
    from it; found in 199 of 200 layouts), then along the bank to six to nine in all. Every cell open floor; their west
    side on the bank's line, at most 14.5 m east of the water's edge, 2.5 m off the path.
  - 221-231 the five spring basins (k 1-5), one in each fifth of the valley: 9 m or more from each other, the posts, the
    willows, the quarry, both camps' rims and the Stone-yard's wall, 6 m off the path, 5 m from the water, out of the
    reeds, an open ring of 2.6 m round each; the basin's cell blocked.
  - 232-249 the willows (10-16, `{ x, z, r: 4, s }`): first one 6-9 m from each post (its shade a step from the Measure,
    never over the post: 99% of posts have one), then along the bank and a few on the meadow; the trunk's cell blocked,
    `L.shade` within r. None in the Stone-yard, none over a post.
  - `finish7` with a low far bank (1.3-2.8 m: a river's bank, not a cliff) and the Floors' crest on the east.
  - 250-265 the packs (14-18): a Reed-men guard (`reeds`, `post: k`) 11-15 m from each post on its land side,
    three or four `reedsShades` near the water, three or four `reedsBats`, the rest `reeds`; none within 10 m of a post or
    6 m of a spring, in either camp or the Stone-yard. Then the dressing, `settle7`.
- **267-295 `reedsFaults(L)`**: what the try loop holds the Reedbeds to (counts; every spot reached; the gaps the only
  ways in; posts by the water, off the path, out of shade; the path dry; reedbeds open; no pack in a camp or by a post).
- **298-479 `genBridge` / `tryBridge`** (112 x 168, north at the top):
  - 315-328 the river across the zone west to east: per column its first water row `zn` (about 44) and the first beach row
    `zs` (about 124), both wandering (fbm); its cells `HOLE` across x 3-108; the north bank under its cliff (from z 12-21)
    and the beach above its own (to z 148-157). `S.riverLine` west to east, `{ x, z, w }`.
  - 329-341 the camp (r 8) on the north bank, 6-9 m beside the bridge's line: the night fire `S.fire` (blocked) and its
    light in `L.lights` (gen9's brazier: 0xff9a50, 16, range 12), the waypoint, the Master Mason and two masons facing the
    fire, `L.start`, `S.reedsBack` and `exit.reedsBack` in `L.exits`.
  - 342-358 the bridge's line north to south at `BX` = 53-59 (`S.bridgeLine`, a point every 2 m from the north bank to the
    beach); its two abutments on the banks (`S.abutments`, blocked 5 x 3 cells: the deck is never walked); the three piers
    on it (z about 60, 83, 106; `r: 3.2`, the foot blocked: every cell whose centre is within 3.2), each on its gravel bar
    (`S.bars`, ellipses rx 11.2-12.8, rz 7.0-7.6, a little ragged), the foundation stone 6 m west of its pier on open floor
    (reserved r 2). `S.ramp` (the north bank to pier 1) and `S.arches` (arch k from pier k south, arch 3 to the beach).
  - 359-369 the four fords (`{ k, x, z, dir, len, w: 3 }` from their north end), 4.6-6.2 m beside the line on alternate
    sides, ford 4 on the side away from the pool: the strip walkable, its water cells `L.wade`. 13.5 m long on the average
    (about 10 m of it wading).
  - 370-378 the Deep Pool (r 6) 9 m beside the line under arch 3, bitten 5 m into the beach (deep: `HOLE`); the arena
    (r 15) on the beach 15 m from the pool's middle to the south-south-east or south-east away from the line, so the pool
    is on its north side; its disc carved open (the river and the pool stay water: 10% of its disc). `L.boss` its middle.
  - 379-386 the way across (`L.road`): the camp, ford 1, round each pier's west side past its stone (and round its north or
    south side first when a ford lands east of the line), ford by ford, then round the pool's south side to the arena's
    middle. Laid before what stands by it, so the springs and the lamps keep off it.
  - 387-391 the name stone (blocked, its cell) at the pool's edge on the arena's side; the two lamps (blocked, their cells):
    lamp k at the open place at the arena's rim nearest pier k + 1, the two at least 9 m apart (they were 2-3 m apart
    otherwise: both piers lie north of the beach), 2.4 m off the way.
  - 392-405 the four spring basins k 6-9: one on the north bank, two on two of the bars (out of the lee, off the stone and
    the fords), one on the beach outside the arena.
  - 406-407 `finish7` (banks' rock 2.6-5.6 m).
  - 409-414 `L.lee11`: the open cells behind each pier's foot on its east side (x from the foot's edge to 3.8 m past it,
    within 2.4 m of its middle row): 17 cells a pier at the least. `L.shade`: under the line (2.4 m either side), from the
    north abutment to the south one (none on the beach or in the arena). The way's cells (`L.trail`) and its dust (not on
    the fords' water).
  - 415-459 `L.lanes` (8-12, `{ k, x, z, dir, len, w: 2.6, pier }`, forge.js's flue record: x, z its top on open floor, dir
    toward the water): two or three down the north bank (the first by ford 1's approach), one on each bar's west side
    across the way round the pier (and half the time a second on its east tip), one or two down the beach outside the
    arena, two in the arena (pier 0) from its floor to the nearest water; more on the banks while fewer than eight. Each
    ends 1.2 m into a water cell, its first two thirds (its middle line and both edges, every 0.25 m) open floor, clear of
    the stones, springs, lamps, the name stone, the fire's people, the camp, the abutments, the fords and the other lanes.
    `pier`: the nearest pier to its middle, 0 for the arena's. 9.2 a layout, 8.3 m long on the average.
  - 460-479 the packs (10-14): `bridgeWeed` at the water's edge of each bar (`bar: k`), `bridge` on bar 2 and the banks,
    `bridgeMoths` along both banks; none in the camp, within 8 m of the arena's rim, by a stone or a spring. The dressing,
    `settle7`.
- **481-507 `bridgeFaults(L)`**: the Bridge's try-loop list (counts; every spot reached; no way across but the fords;
  every lane's rule; no pack in the camp; six lee cells a pier; the way open).

### `src/world/gen.js` (lines 515-530, 16 lines added, nothing else changed)

The River Road exactly as §1, cut last after the Harvest Road, with no draws: the three `carveLine`s (the Harvest Road
mirrored about x = 32), the same clearing of stakes, trees and clutter (`clear8`, over the lane's new floor and raised
paint), `L.dist` again, `L.spots.riverRoad = { x: 7.8, z: 65.1 }`, a signpost at (25.4, 60.6, r 0.4), a lamp and its light
at (12.6, 62.9). The village's npcs line after it is byte for byte as it was.

**Proof that nothing else in Whitecliff moved**: `genTown()` snapshotted to JSON before the edit and after (node import of
gen.js: it imports only util.js), diffed field by field:

| field | before | after | what differs |
|---|---|---|---|
| `cells` | | | 63 cells opened, 0 closed, every one inside the lane's box (x 2-34, z 57-69) |
| `paint` | | | 72 cells raised, every one inside the box |
| `dist` | | | 318 cells (the derived distance field, capped at 12), every one smaller and exactly its BFS distance from the 63 new floor cells (0 unexplained); 40 of them just north of the box (rows 55-56) |
| `props` | 1154 | 1123 | 33 gone, all inside the box (13 pines, 7 oaks, 9 stakes, 4 grass tufts); 2 added (the signpost, the lamp); the order of the other 1121 kept |
| `lights` | 26 | 27 | the lamp's added; none gone; the order kept |
| `spots` | | | `riverRoad` added; nothing else |
| `exits`, `start`, `beacon`, `packs`, `rooms`, `w`, `h`, `type`, `seed` | | | identical |

### `tools/check-act11.mjs` (218 lines)

check-act10's form: `node tools/check-act11.mjs [n=300] [--show reeds|bridge seed]` (`--show` prints a layout as text:
`~` water, `=` wading, `l` lee, `,` shade, `"` reeds, `:` the trail, `M` posts, `S` springs, `Y` willows, `O`/`F` piers
and stones, `v`/`x` lanes' tops and ends, `L` lamps, `N` the name stone, `k`/`r`/`b` keystone, ring, bread, `E` exits).
Every check of §3-4 is a hard fault (the header lists them all), plus: both generators' own lists, the same seed twice the
same layout (seeds 1-8), the fields and sizes, and Whitecliff's River Road (its spot on the floor and reached from the
village's start, its signpost, lamp and light, the Harvest Road's spot still reached, `genTown` deterministic).

Its output, the last run (`node tools/check-act11.mjs 400`, 63 s):

```
reeds: 400 layouts; willows 13.0, reedbeds 6.8, packs 16.0, cut blocks 5.0 a layout; springs 9.1 m apart at the least; posts 3.6 m from water at the most; the path 11.0 m from it at the least; tries 1.00
bridge: 400 layouts; lanes 9.2 (1.8 in the arena, 8.3 m long), packs 11.0, fords 13.5 m, wading cells 124 a layout; lee cells 17 a pier at the least; tries 1.00
400 layouts of each, 0 hard faults {}
```

(Faults found and fixed on the way: the way across clipped a pier's foot where a ford landed east of the line, and a
spring or a lamp sometimes stood on it; a post's distance measured to the water cell's middle and not its side; the masons'
camp found no room beside a diagonal last stretch of the path; a tent of the masons' camp on a post's reedbed. Timing:
genReeds 71 ms, genBridge 54 ms in node, against genFloors 66 ms and genGully 72 ms.)

## Provides

- `genReeds(seed)` → L, `genBridge(seed)` → L (every field of §3-4; the header of gen11.js lists them with their shapes).
- `reedsFaults(L)`, `bridgeFaults(L)` → `string[]` (empty: it holds).
- `REJECT11` (the try loop's tally by reason), `flood11(L, cell, stop?)` → Uint8Array, `reached11(L, seen, p, r)` → bool,
  `laneEnd(f)` → `{ x, z }`, `segD(p, a, b)` → m.
- Reedbeds `L.spots`: `camp { x, z, r: 8 }`, `waypoint`, `hut { x, z, rot }`, `npcs { ferryman { x, z, rot }, masons [3 x
  { x, z, rot }], apprentice { x, z, rot } }`, `riverLine [{ x, z, w }]`, `posts [{ k: 1-3, x, z }]`,
  `springs [{ k: 1-5, x, z }]`, `willows [{ x, z, r: 4, s }]`, `quarry { x0, z0, x1, z1 }` (cells, inclusive),
  `blocks [{ x, z, r, s }]`, `masons { x, z, r: 7 }`, `tents [{ x, z, rot }]`, `kiln { x, z }`, `arena { x, z, r: 15 }`,
  `rimWall [{ x, z }]`, `keystone { x, z }`, `yardRing { x, z }`, `yardBread { x, z }`, `yardReeds { x0, z0, x1, z1 } | null`,
  `bridgeFoot { x, z }`. `L.road [{ x, z }]`, `L.reeds [{ x0, z0, x1, z1, post? }]` (cells inclusive, all open floor),
  `L.shade`, `L.low` (the river), `L.trail`, `L.boss { x, z, r }`, `L.start`, `L.exits` (`exit.town`), `L.packs [{ x, z,
  n, tag: reeds | reedsBats | reedsShades, elite, area, post? }]`, `L.props` (rock, stone), `L.lights` (none).
- Bridge `L.spots`: `camp`, `waypoint`, `fire { x, z }`, `npcs { mastoras { x, z, rot }, masons [2] }`, `reedsBack { x, z }`,
  `riverLine [{ x, z, w }]` (west to east), `bridgeLine [{ x, z }]` (north to south), `ramp { x0, z0, x1, z1 }`,
  `abutments [{ x, z, hw: 2.4, hd: 1.5 }]` (blocked), `arches [{ k: 1-3, x0, z0, x1, z1 }]`, `piers [{ k, x, z, r: 3.2,
  stone { x, z } }]`, `bars [{ k, x, z, rx, rz }]`, `fords [{ k, x, z, dir, len, w: 3 }]`, `pool { x, z, r: 6 }`,
  `arena { x, z, r: 15 }`, `lamps [{ k: 1-2, x, z }]`, `nameStone { x, z }`, `springs [{ k: 6-9, x, z }]`.
  `L.lanes [{ k, x, z, dir, len, w: 2.6, pier: 0-3 }]`, `L.wade` and `L.lee11` (Uint8Array, a byte a cell, `z * w + x`),
  `L.shade`, `L.low` (the river and the pool), `L.road`, `L.trail`, `L.boss`, `L.start`, `L.exits` (`exit.reedsBack`),
  `L.packs [{ ..., tag: bridge | bridgeMoths | bridgeWeed, bar? }]`, `L.lights` (the night fire), `L.props` (rock, stone).
- gen.js: `L.spots.riverRoad = { x: 7.8, z: 65.1 }` in Whitecliff, the signpost, the lamp and its light.

## Uses

From the shipped code only: gen.js `base`, genlib.js `circleCells`, `snap`, `BED_DRY`, gen5.js `makeDraw`, gen7.js
`daylight7`, `finish7`, `settle7`, util.js `RNG`, `fbm`, `clamp`. Nothing of another lane's. Read (not called) to keep the
names in step: world11.js (lane R) reads `S.bridgeFoot` and pushes the Bridge-foot's exit itself, `S.reedsBack` or the
camp, `S.keystone` (the Master Mason waits 2.2 m north of it), `S.pool` and `S.arena` (the Stoicheio's place), `p.stone` of
each pier, `S.lamps`, `S.nameStone`, `S.springs`, `S.yardRing`, `S.yardBread`, `L.lanes` (`q.w || 2.6`, `q.pier || 0`);
ai.js and player.js (lanes F, R) read `L.wade` and `L.lee11` as a byte a cell (or a Set): what gen11 gives.

## Asks

- **world.js (lane R)**: nothing new. The lines this lane needs are already there and must stay: line 17 `import { genReeds,
  genBridge } from '../world/gen11.js';`, lines 225-226 `else if (id === 'reeds') L = genReeds(seed);` / `else if (id ===
  'bridge') L = genBridge(seed);`, line 698's `masonRest: 'd.bridgeShut'`, and `riverRoad(z)` in both town hooks (lines 310,
  432).
- **build.js (lane V)**, anchor `const day7 = ACT7.has(L.type) || ACT8.has(L.type) || ACT10.has(L.type), act10 =
  ACT10.has(L.type);` (line 1375): the act's zones stand on the code-made layers (§3-4 Ground), so they must count as
  `day7` or the next line frees those layers: `const day7 = ACT7.has(L.type) || ACT8.has(L.type) || ACT10.has(L.type) ||
  ACT11.has(L.type), act10 = ACT10.has(L.type);` (with `ACT11` lane V's own set). And at line 1554's chain,
  `... : ACT10.has(L.type) ? ground10(L.type) : ACT11.has(L.type) ? ground11(L.type) : ...`. The river's cells are
  `L.low` holes sunk to -0.72 by the shared terrain (as Act X's dry bed): line 1479 (`if (hole) k *= act10 ? 0.84 : 0.42;`)
  and line 1480 (the B layer up the banks of `L.low`) are where "B as river mud and pebbles by the water" would read them.
- **build11.js (lane V)**, for the drawing (no line: notes on the data): the fords' wading cells are floor at y 0 between
  water cells sunk to -0.72, so their shallow water wants drawing over `L.wade` (or along `S.fords`); the piers' feet are
  blocked discs of r 3.2 at `S.piers[k]` (a pier drawn narrower leaves a hero bumping into air); the two abutments
  (`S.abutments`, 4.8 x 3 m) are blocked under the deck's ends; the Reedbeds' far bank west of the water is low rock (1.3-2.8
  m), the river 14-20 m wide (`S.riverLine[i].w`).

## Not checked

Nothing was run in a browser (by the rules of this stage): how the layouts look (the river's water over the sunk cells, the
low far bank, the quarry's cut faces, the bars, the lanes), how the camera frames them, the ground layers, the heights'
rock against the hero, performance on a phone. Whitecliff's River Road was proved on the data only (the JSON diff above),
not seen. That a co-op guest builds the same layout from the host's seed (deterministic in node: same seed, same JSON). The
other lanes' code reading these fields at run time.

## Risks

- **No lee cell in the arena.** §4 puts `L.lee11` behind the piers' feet, and the piers stand in the river 26-36 m from the
  beach's middle: during the Stoicheio's `pull` only pinning its shadow counts in the arena. If stage E wants the lee there,
  the nearest honest place is the south abutment's east side (arch 3's foot on the beach) or a cut stone at the arena's
  rim; either is a few lines here.
- **The lamps**: both piers 2 and 3 lie north of the beach, so the rim places nearest them were 2-3 m apart; lamp 2 takes the
  open rim place nearest pier 3 and lamp 1 the nearest to pier 2 at least 9 m from it (9.1 m at the least).
- **Lanes on the bars are short** (3-6 m: a bar is 14-15 m north to south and its pier's foot fills the middle); the banks'
  lanes are 9-12 m. The arena has two lanes in most layouts (1.8 on the average), one in the rest.
- **The banks are wide** (the Bridge's north bank and beach run 80 m east to west): room for the packs, the lanes and the
  springs, but open ground at night.
- `S.yardReeds` is null in about one layout in 200 (no reedbed fits west of the Stone-yard); the Master Mason's Reed-men
  then need another place to come from.
- A retried seed changes `L.seed` (gen7's way); none of the 800 layouts needed one.
- The Bridge-foot's exit is world11's to push (gen10 left the gully's mouth to world10 the same way); the layout does not
  hold it in `L.exits`, so `check-act11` checks `S.bridgeFoot` is reached, and world11's guard keeps it single.
