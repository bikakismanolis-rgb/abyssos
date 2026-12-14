# Act XI, lane F (the foes and the bosses): report

14 December 2026. Files: `src/game/data.js` (not `SAVE_FMT`'s value), `src/game/ai.js`, `src/game/actors.js`,
`src/gfx/creatures.js`, `src/game/stats.js`. Nothing else touched; no git command that changes anything was run. Every file
passes `node --check`. Act X is the template throughout (KYRA, DRAKOS, the Wind-maid, their bus handlers).

## Built

### `src/game/data.js`
- **94-95** the comment over `SAVE_FMT`: format 8 is Act XI's (`act11`, its flags and zones, `boons[10]`), at the release;
  the value stays 7.
- **334-361** the nine rows of §5 and §9-10, **at the end of `MONSTERS`** (after `spiritWolf`): co-op names a kind by its
  place in this table (`coop.js KIDX = Object.keys(MONSTERS)`), so every older kind keeps its index (checked: 108 old kinds,
  0 moved). `nychteri` (caveBat x1.15, bat), `kalamias` (rootling x2.2, `measurer`, `whip { r 2.6, arc 0.7, t 0.5 }`),
  `karavida` (hullLouse x1.5, melee), `neroiskios` (ashSpear x1.0, melee, `shadow11`, `wind`, `windColor 0x101820`, the
  Faded's claw and undead walk, no spear), `petras` (stonewarden x0.6, brute, stone), `pyrgali` (amberMoth x1.1, bat),
  `nerovourlo` (skotosHand x1.0, `weed11`, anchored, `grab { r 4.5, w 1.4, t 0.8, k 0.6, hold 1.0, pull 2 }`, dies by
  `sink`), `mastoras` and `stoicheio` as §9-10 (hp, dmg, speed, reach, xp, look exactly). hp / dmg / speed of every kind are
  §5's. The looks: at dusk on gold reeds dark coats with the low sun on the rim (the Reed-man reed-dark 0x4e4220 with a gold
  rim 0xffd070: a gold body on gold reeds was lost), under the moon pale moths and cold rims. Not slaughtered: the bats and
  moths `feathers` (flecks, no blood), the Crayfish and the Weeds `'drowned'` (a splash), the Stone-folk `'stone'` (grey
  dust), the Water-shade `wind` (no body), the Reed-man `'wood'`.
- **447-455** the eight packs of §5 (`reeds`, `reedsBats`, `reedsShades`, `bridge`, `bridgeMoths`, `bridgeWeed`, `masonCall`,
  `stoicheioCall`).
- **551-556** `BOONS[11]`: `shadow11b` flame {dmgPct 12, move 4}, `bread11b` shield {lifePct 12, resRegen 10}, `name11b` star
  {cdr 8, armorPct 8}.
- **664-669, 672** the legendaries `plumbLine` (amulet, v 0.2) and `riverScale` (chest, v 0.15), `drop: false`; `LEG_FROM`
  `mastoras: 'plumbLine'`, `stoicheio: 'riverScale'`.
- **694-702** `HAZ11 = HAZ10.map(... hp x1.1, dmg x1.08)`, `BOSS11_DMG = [0.75, 1, 1, 1, 1, 1]`, `HAZ_ACT[11]`, `zoneAct` 11
  for `z.act11` (tested first).

### `src/game/ai.js`
- **33** imports from world11.js (R's, already imported by combat.js and player.js, so no new load order): `MEASURE11`,
  `WADE11`, `wade11`, `lee11`, `onShadow11`; read at run time only.
- **63** `roll11Tick(dt)` while a cut block rolls.
- **126** `a.wade11`: a walking foe on an `L.wade` cell (not a flier, a floater, a swimmer, one under or in the air).
  **290, 316** `seek` and `flee` go x`WADE11` (0.8) there.
- **136-141, 160, 166** the pin's hold: an actor with `a.pin11 > 0` (not a boss, not one walking home) has its place and
  facing put back after whatever moved it this frame (its AI, a fear), its knock zeroed, no shove from its neighbours; its
  AI still runs, so it strikes what is in reach in the way it faces.
- **244-247** the death of a `wind` foe with `shadow11`: it flows down (y -0.9) and slowly turns, 0.8 s (the Wind-maid's
  rise and spin unchanged).
- **510-551** `AI.measurer` (the Reed-man): aggro, keeps 6-10 m (back off under 6, close in over 10 or out of sight, a
  drift round her between); every `MEASURE11.every` s, the first `MEASURE11.first` (3-5 s) in, with sight, within 18 m,
  she out of shade and it not pinned: `emit('measure11', target, { tell: MEASURE11.tell[diff], by: a })`, a 0.7 s gesture;
  close in, the whip: `teleCone` r 2.6, half-arc 0.7, 0.5 s, x1 of its blow on every hero in it; a stun or freeze that took
  the telegraph loses the whip; pinned, it whips the way it faces (`a.aim11`, the telegraph the same way).
- **552-581** `AI.weed11` (the Water-weed): never steps (anchored, speed 0), turns slowly; within 4.5 m and in sight a grab:
  `teleLine` 4.5 m by 1.4, 0.8 s; every hero on it takes x0.6 with `root: 1.0` (the game's own root, at most 1.2 s, broken
  by a dodge) and is pulled 2 m toward the weed (it stands at the water: `pullHero`, whose `castT` stops at the first deep
  cell; a co-op guest the same with the blow as a push, `draw11`); hit text `hud.grabbed`.
- **1031-1034** the AI table: `mastoras`, `stoicheio` (with `stoiPre` first).
- **3015-3093** helpers: `TELE11`/`TELE11N` (the telegraphs' warm colours, dusk and night), `water11(x, z, R)` (the nearest
  `L.low` cell and the floor at its edge), `pool11(a)` (`L.spots.pool`), `edge11(pool, ang)` (the water's edge on a bearing),
  `draw11` (a guest's push for a pull), `onShadow11(boss, hero)` (world11's `pinBy11` while `pinT11` runs, or world11's own
  `onShadow11(hero, boss)`), `farthest11`, `measureOn11(by, tg)`; `reedHome11(m)` (exported: a Reed-man drops its reed, goes
  `under` so nothing aims at it, walks to the nearest water within 40 m at 0.6 of its speed, steps in, sinks and dissolves,
  removed: never killed, no loot, no body; 14 s at most), `weedHome11(m)` (exported: a Weed sinks into the water, the
  `drowned` way of `dying`, no loot); `on('post11', (it, z, n))`: with world11's count (the touch's own n-less word is
  skipped), every Reed-man within 14 m goes home.
- **3095-3131** `ROLL11`, `rollBlock11`, `roll11Tick`: the Master Mason's cut block (a pale box 1.5 x 1.1 x 1.1 tumbling at
  18 m/s along its line), each hero it reaches on its line struck once (x1.25, push 5 along it), stopped by its line's end or
  the first solid cell, a burst of dust there; dropped if the zone is left.
- **3133-3226** `MASTORAS` (§9), as KYRA: phases [0.66, 0.33], wake 14, floor 5% (`hpFloor`, `lockPhase` 2 at it). Intro:
  `bossIntro`, `d.mastoras`; first moves: measure 4 s, block 6 s. Moves: `reedmen` (phase 2 up, cd 26, `!floor`: two
  Reed-men, three for a party of three or more, at most four, inside the rim on the side of `S.yardReeds`, the DIFFS
  bossHp/bossDmg block as Act X's), `plumb` (phase 2 up, within 8 m, cd 14: a red circle r 6.5 and a blue safe one r 2.5,
  told 1.0 s; struck from 2.7 to 6.5 m, x1.2, push 4), `measure` (cd 10: the Measure on the farthest hero; in the last
  phase a second 1.2 s after), `block` (beyond 3 m, phaseCd [8, 7, 6]: the rim a little to one side of her from the yard's
  middle, `teleLine` 16 x 2.6 from it through her, 1.0 s, then the block rolls), `hammer` (basic: cone 4.2 m, half-arc 0.9,
  0.6 s, x1.1, push 3). At 66% and 33% `emit('mastorasReady', k)` (a burst through both readies both). The floor:
  `emit('mastorasFloor', a)`, `d.mastoras.floor`; 25 s on, every 12 s a 6 s daze, `kneel`, `d.mastoras.sit`. Handlers:
  `on('mastorasStop', k)` (5 s dazed, x1.5, his Reed-men home, `d.mastoras.ring` / `.bread`); `on('reedK', it, z)` (his
  Reed-men home, `masonRest` set before the kill so the kill's save holds it, `d.mastoras.rest`, the spare kill).
- **3228-3385** `STOICHEIO` (§10), as DRAKOS: phases [0.66, 0.33], wake 15, floor 5%. It lies under the pool until it wakes
  (`a.under`, `a.hidden`, y below the ground: actors.js lays it so at its spawn) and rises at its wake (1 s). `a.rooted` (it
  never walks). `stoiPre`: the rise and the sinking drawn (y), and a move cut short while it was under (a stop, a daze)
  brings it up where it was going. Moves: `weed` (phase 2 up, cd 24, `!floor`: two Water-weeds at the pool's edge on the
  beach's side, one each side of its bearing, at most four), `pull` (phase 3, cd 20, `!floor`: the beach told 1.4 s (a
  circle of the arena's radius), `riverHiss`, ripples toward the pool; then every hero within 34 m of the pool, but one in
  a pier's lee (`L.lee11`) or on its shadow, takes x0.5 and is drawn 4 m toward the pool over 0.8 s, stopped at its edge;
  `hud.drawn11`), `spout` (phase 2 up, within 13 m, cd 15: cone 13 m, half-arc 0.42, 1.1 s, x0.7, push 8, the worm's
  `spit`), `coil` (within 9 m, cd 11: circle r 7, 1.0 s, x1.3, push 6), `dive` (a hero beyond 6.5 m, phaseCd [9, 8, 7]: it
  sinks 0.6 s; a circle r 3.4 at the hero (a random living one on a co-op host), kept on the beach, told 1.4 s; it rises
  there on open floor, x1.3, push 5 in the circle; twice in a row in the last phase), `strike` (basic: cone 5.6 m, half-arc
  0.8, 0.65 s, x1.1, push 4). At 66% and 33% `emit('stoicheioLampReady', k)`. The floor: `emit('stoicheioFloor', a)`; 25 s
  on, a 6 s daze every 12 (not while under), `d.stoicheio.sway`. Handlers: `on('stoicheioLamp', k)` (up first if under,
  5 s dazed, x1.5, `d.stoicheio.lamp`); `on('name11', it, z)` (its Weeds sink back, up if under, y 0, `riverRest` set
  before the kill, `d.stoicheio.rest`, the spare kill).
- **3363-3364** `pace11`: on Wanderer both bosses' moves come x1.25 apart (`cdOf` on every move: the design's "Wanderer
  really easier: pace and blows"; the telegraphs unchanged). One line to take out if the bot says so.
- **3386** `window.__act11` (dev only, merged with world11's): `AI_LOG`, `reedHome11`, `weedHome11`, `ROLL11`,
  `spawnMonster`, `damage`, `kill`.

### `src/game/actors.js`
- **11** imports `HAZ11`, `BOSS11_DMG`. **178** `HAZ11`'s hp for the act's non-boss creatures. **185-186** `BOSS11_DMG`
  for ai `mastoras` / `stoicheio`.
- **260-264** the Water-shade (`def.shadow11`) wears no kerchief (`ladyLook` only for `wind` without `shadow11`, and the
  Lady) and is see-through (`shadeLook11`, opacity 0.72); the Stoicheio is laid under at its spawn (`a.under`, `a.hidden`,
  y -2.8 x scale, its group hidden: no frame of it standing on the beach).
- **640-645** `shadeLook11(av, k)` (exported).

### `src/gfx/creatures.js`
- **38-39** the CAST comment; **60-64** `ACT_FILES.act11 = ['bat', 'mandrake', 'louse', 'moth', 'golem', 'tentacle', 'worm']`.

### `src/game/stats.js`
- **34-37** `plumbLine` +10 armourPct, `riverScale` +12 lifePct. **41** the blessing x1.25 (`REMEMBERED`) with `F.waters11`.

## Provides
- data.js: `HAZ11`, `BOSS11_DMG`, `HAZ_ACT[11]`, `zoneAct(z)` → 11; `MONSTERS.nychteri | kalamias | karavida | neroiskios |
  petras | pyrgali | nerovourlo | mastoras | stoicheio`; `def.shadow11`, `def.wind`, `def.windColor`, `def.whip`,
  `def.grab`; `PACKS` of §5; `BOONS[11]`; `LEGENDARIES` `plumbLine`, `riverScale`; `LEG_FROM.mastoras`, `.stoicheio`.
- ai.js: `AI.measurer`, `AI.weed11`, `AI.mastoras`, `AI.stoicheio`; `export reedHome11(m) → bool`, `weedHome11(m) → bool`.
- Bus out: `measure11(target, { tell, by })`, `mastorasReady(k)`, `mastorasFloor(a)`, `stoicheioLampReady(k)`,
  `stoicheioFloor(a)`, `bossIntro(a)`, `say(key)`; the generic spare kill's `kill`, `bossDown`, `bossRest(kind, a)`.
- Bus in: `post11(it, z, n)`, `mastorasStop(k)`, `reedK(it, z)`, `stoicheioLamp(k)`, `name11(it, z)`.
- Flags set: `masonRest`, `riverRest` (before the kill; the spare handler adds `mastorasRest`, `stoicheioRest` and saves).
- Actor fields: `a.wade11`, `a.home11`, `a.aim11`, `a.under`/`a.hidden` (the Stoicheio under, a Reed-man walking home),
  `a.diveTo`, `a.riseT11`, `a.sinkT11`, `a.calls`, `a.ready11`, `a.lamps11`.
- `AI_LOG` tallies: `kalamias:measure|whip|home`, `nerovourlo:grab|grabbed`, `mastoras:<move>|measure|block|plumb|called|
  stop|floor|sit`, `stoicheio:<move>|rise|coil|spout|called|pull|pullHeld|lamp|floor|sway`.

## Uses (and the shape assumed)
- R `world11.js`: `MEASURE11` (`tell`, `every`, `first`), `WADE11`, `wade11(x, z)`, `lee11(x, z)`, `onShadow11(hero, foe)`;
  it sets `a.pin11` (s, non-boss), `a.pinT11` and `a.pinBy11` (a boss), `a.dazed` (the boss's stagger); `z.act11.light`;
  it emits `post11(it, z, n)` after a pull (and the touch's `post11(it, z)` with no n), `mastorasStop(k, it)`,
  `stoicheioLamp(k, it)`, the touches' `reedK(it, z)`, `name11(it, z)`; it listens to `measure11` (`o.tell || D11(...)`).
  All read in world11.js as it is on disk now.
- L `gen11.js`: `L.wade`, `L.lee11` (Uint8Array, a byte a cell), `L.low` (the river and the pool), `L.boss { x, z, r }` (the
  arena: `arena`, `arenaR`), `L.spots.pool { x, z, r }`, `L.spots.yardReeds { x0, z0, x1, z1 } | null`.
- S `text11.js`: every key said is there (`d.mastoras*`, `d.stoicheio*`, the kinds' names, the boons, the legendaries)
  but `hud.drawn11` (below). `hud.grabbed` is text.js's.
- A `audio.js`: `stoneRoll`, `riverHiss` (silent until written; every other sound is a shipped one).

## Asks
- **S, `src/i18n/text11.js`**: one key, beside the act's other hit texts (anchor: any `hud.` key of the act, e.g.
  `'hud.measured'`): `'hud.drawn11': ['Το ποτάμι σε τραβά!', 'The river draws you!'],` (the Stoicheio's pull; until it
  exists nothing is shown).
- **R** (no lines needed; for the record): ai.js already sends the Reed-men home on `post11` (with n), `mastorasStop` and
  `reedK`, and sinks the Weeds on `name11`: world11 must not kill them too (it does not now). R asked for world11's
  `onShadow11` in the pull: done.
- **P, `src/net/coop.js`** (optional): a Reed-man walking home is `a.under`, so the snapshot's flag 2 hides it on a guest
  at once (it vanishes there instead of walking away); and the rolling cut block's mesh is not mirrored (a guest sees its
  telegraph, its dust and its end through the fx mirror, not the block). Both cosmetic; nothing breaks.
- **T, `tools/act11.mjs`**: the Stoicheio is spawned under the pool and hidden until a hero is within 15 m in sight (a test
  that spawns it must come near, or set `a.awake` itself); the tallies above; `window.__act11.reedHome11`.

## Checked
- `node --check` on all five files. data.js imported in plain node: the rows, packs, boons, legendaries, `HAZ11` (Warden
  hp 4.19 / dmg 1.75 against Act X's 3.81 / 1.62), `zoneAct`, `SAVE_FMT` still 7, every old kind's index unchanged.
- A static pass: every function the new ai.js code calls is declared or imported (one stale name found and fixed).
- **A harness** (scratchpad only, not in the repo): node loader hooks give ai.js stub modules for every import but data.js
  and util.js (no three.js, no DOM), then the real `updateActors` and AIs run on a fake 100 x 100 map with a river, a deep
  pool and an arena: **63 checks pass**, among them: the Measure 4.2 s in, the next 9.05 s later, `tell` 1.4 on Warden; 6-10
  m kept; the whip told and landing; no Measure in shade; pinned: no step, no turn, no Measure, a strike in reach, no knock;
  wading x0.80; the grab x0.6 with root 1, the pull stopped at the weed and never into the water; the Master Mason's wake,
  floor, moves by phase, ring/bread at 66/33%, Plumb safe inside and outside and struck in the ring, the Block once a hero,
  two Measures in the last phase, the stop (5 s, x1.5) and his Reed-men walking into the water unkilled, the sit at 25 s,
  `reedK` → `masonRest` and the spare kill; the Stoicheio under until a hero comes, its rise, the dive under her (told 3.4
  m, x1.3, push 5), twice in its last phase, both lamps at once on a burst, the pull (x0.5, stopped short of the pool),
  none for one in the lee or on its shadow, a lamp lit mid-dive bringing it up, two Weeds at the pool's edge, the sway,
  `name11` → `riverRest`, the Weeds sunk unkilled; Wanderer's cooldown x1.25; Act X's Lady and Drakos and a goblin
  unchanged through the same `updateActors`.

## Not checked
- Nothing was run in a browser (the lane's rule): no look (the tints at dusk and under the moon, the Water-shade's
  see-through, the rolling block, the Stoicheio's rise from under the ground), no animation (the mandrake's `attack2` as the
  Measure's gesture, the worm's `spit` and `die` as spout and dive, the tentacle's `lash`, `rise`, `sink`, the person's
  `kneel` as the Master Mason's sit), no sound, no co-op, no balance (every number is the contract's first pass).
- combat.js's side of §6 (pins, Water-shades, Plumb-line) and world11's pins on real heroes: R's, read, not run with mine.

## Risks
- **The Stoicheio's radius is 0.8, not §10's 1.8.** Every row's radius is before its scale; at x3.2 a radius of 1.8 is
  5.8 m, twice the worm's drawn body (about 2.7 m), and its strike (5.6 m) would barely reach past its own edge. 0.8 is the
  Skotos's at the same x3.2 (2.56 m). One number to put back if the look gate says otherwise (data.js 361). A §16 line.
- **Wanderer's pace x1.25** on both bosses is not a contract number (the design asks for it); `pace11` is one line.
- **The Water-shade has no spear**: the Ash set's spearman body with the Faded's claw and undead walk (a shadow reaching
  with its hands). If the Ash set is not loaded it stands on the warden stand-in.
- **The weed's hold is the game's amber root** (gold tint, `sapRoot`, the HUD's «Ρίζωμα · αποφυγή!»): combat.js's root has
  only amber and ice looks; a green one would be R's.
- **A Reed-man walking home is `under`**: it skips the walls' collision (seek still steers round them; 14 s at most, then
  it sinks where it stands) and is hidden on a co-op guest at once.
- **Bursts**: a single blow through both 66% and 33% readies both the ring and the bread (both lamps); Act X readied only
  the second. Deliberate.
- **The pin's hold puts a foe back after its AI**: a pinned pouncer or charger plays its leap or charge in place (none in
  this act's packs).
- **`masonRest` / `riverRest`** are set in ai.js and in world11 both (harmless); the spare handler also writes
  `mastorasRest` / `stoicheioRest`.
- ai.js now loads through world11.js (as combat.js and player.js already did), and world11 through build11.js: build11.js
  landed while this report was written and exports the five names world11 takes from it (checked by name, and
  `node --check`); a rename on either side would stop the game loading.
