# Lane T: the tests (Act XI «Το Γεφύρι»)

Lane T owns `tools/act11.mjs` (new, 780 lines) and `tools/balance-act.mjs` (+72, -9). Nothing was run in a browser and
the bot was not run (the lane's rule). What was run: `node --check` on both files; four plain-node checks over them (in
the scratchpad, not in the repo; they import only `rollup/parseAst` and the pure `text11.js`): every `window`/`document`
in act11.mjs is inside a function handed to the page; no function handed to the page (and no line of the bot's
`installBot`) uses a node-side name; the 138 keys act11.mjs asks for are all in `TEXT11` today; `--plan act11` and
`--plan act11b` give 36 and 16 jobs, every id unique.

The tests were written against the contract first, then set against what lanes R, V, S, F and L have on disk now
(read only): the names, shapes and numbers below are theirs as they stand on 14 December, 13:10.

## Built

### `tools/act11.mjs`
- **1-38** the header: the fourteen tests of §14 and what each checks; the rule that every wait is on a condition or on
  the game's own clock (`G.time`), never this script's (at `&sim=6` on the graphics card the game runs ten times or more
  faster than the page can be read from node).
- **39-46** the launch, as act10.mjs's working copy: Playwright from `/opt/node22/lib/node_modules/playwright`;
  `GL=d3d11` launches with `--use-gl=angle --use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist`, else SwiftShader;
  `--autoplay-policy=no-user-gesture-required`; `SIM` 6 by default.
- **47-51** `N11`: the contract's first-pass tables (§6-7), a fallback only: the page reads world11's own `SHADOW11`,
  `MEASURE11`, `STONES11` so a number the bot tunes in stage E keeps the tests true.
- **55-105** `install11` (the page's side, put in by `open` the moment the zone is up, before the zone's clock has run):
  a recorder (every toast as the page shows it, every dialog and `say` key, every `hurt`, the act's bus words
  `pinned11 measure11 measured11 stones11 post11 pier11 water11 mastorasReady mastorasFloor stoicheioLampReady
  stoicheioFloor bossRest bossIntro`, and the two stops `mastorasStop`/`stoicheioLamp` with the boss's daze read in that
  moment and 0.2 s later); `__gwait(sec)` and `__gwhen(fn, sec)` on the game's clock; `__pace(keys, sec)` (keys held on
  `IN.keys`, metres a second on the game's clock); `__laneAt(lane, u)`; `__open11(o)` (an open place out of shade and
  water with a strip along the light, `run` along a key, `dry` off the wading cells, far from the act's things, out of
  the camp and the arena); `__drawn11()` (the shadows drawn: build11's `shadows.n`); `__foe11(kind, x, z)`; `__ifr11`
  (her iframes held while a test does what a blow would break); `__said11(key)`; `__toast11(key, ...args)`.
- **107-121** `go` (retries a dropped connection), `open(q, now)` (Act X's, plus an optional first look `now`), `ev`,
  `beat`, `until`, `gwait`, `W`, `calm`, `travel`, `shot`, `qtext`.
- **125-128** the heroes: `F9` (act10.mjs's), `F10` (F9 and Act X's own through `act10` and `home10`), `RE` (Reedbeds:
  `call11, asta11`), `BR` (Bridge: the posts and `masonRest`), `ALL` (after the act: the piers, `riverRest`, `act11`,
  `home11`).
- **129-140** `KEYS11` (every key the contract names, 138, in Act X's families) and `NPC11` (talk-kind patterns:
  `ferry|stamat`, `^mason`, `lias|apprent`, `mastor|master`; world11's kinds are ferryman, mason, apprentice, mastoras).
- **143-150** `give(key, k)` (a fight's touch: the boss held a moment, she a tenth in from it), `toFloor(kind, echo)`
  (blows of a twentieth until the floor, again while a dive has the Stoicheio under), `touchTill(flag, place)`.
- **152-201 reeds**: three posts open, five waters (1-5), the ring, bread and reed waiting, the props; dusk (light dx >
  0.9, unit, no shadow map, `lightKind` sun, shadows drawn); Stamatis, three masons, Lias; the ways (`bridge:masonRest`);
  14-18 packs of the three tags; world11's own tables; every key written; the act's rows (both `ZONES` rows exactly, the
  four atmospheres, `zoneAct` 11, `HAZ_ACT[11]`, `BOSS11_DMG[0]` 0.75, the seven kinds on their ais, the Water-shade's
  `shadow11` and `wind`, the eight packs' kinds, both bosses boss and spare, `ashsmith`, `LEG_FROM`, `BOONS[11]` ids;
  hp/dmg/speed only as info: they are first pass); pictures (camp, the long shadow on a reedbed, a post, the quarry, the
  Stone-yard, a pack, the Water-shades); a pack wakes; the shadows drawn grow with the foes.
- **202-255 bridge**: three piers unread on bars, four fords, `L.wade`, three arches not standing (`u`), deck, pool not
  calm; 8-12 lanes each with a pier 0-3, one of the arena's; night (dx < -0.9, no light kind, no shadow map, drawn); the
  Master Mason and two masons; waters 6-9; two lamps and the name stone waiting; the way back; 10-14 packs; pictures
  (camp, pier, the half-built arches from the north bank, the beach, a pack, the weeds); a pack wakes; Water-weeds rooted
  (they never step); wading on a quiet page: a ford's cells walked, against dry ground the same way: `WADE11` (0.8).
- **256-288 road**: at `sim=2`, looked at the moment Whitecliff is up: no River Road at quest 71; the hook (quest 72,
  `call11`, `d.hook11`) and the road there; at `L.spots.riverRoad`, label `exit.reeds`; down to the Reedbeds by the way
  to town; the Bridge-foot shut (`masonRest`, `d.bridgeShut`); with it, down to the Bridge; back up to the Bridge-foot;
  home by the River Road.
- **289-340 shadow**: a Stone-folk with its shadow over her place: her first blow before any shadow is laid; past its
  tip nothing; on it pinned (toast `shadow11.first`, `shadowSeen11`, bus `pinned11`); pinned it neither steps nor turns
  and takes `SHADOW11.take`; the pin lasts `pin`, no pin again until `again`; a Water-shade takes `shade` (little), pinned
  6x that, struck down it is removed (wind); a foe under a willow cannot be pinned.
- **341-396 measure**: a Reed-man to her side; his Measure told at her shadow's tip (`__act11.tipOf`), landed after the
  tell, the buff and its `hud.measured` line on the buff row; a blow x`MEASURE11.take` (the same blow with the buff and
  without); her pace x`MEASURE11.move`; a step on the reed breaks it; the two toasts; under a willow none lands.
- **397-415 posts**: the three pulled by hand: the bundle gone (`pulled`), a checkpoint by it, `post11.done/all` with
  the count, bus `post11` n; the quest text `q.74` 1/3, 2/3; the Reed-man by the first goes into the water (removed,
  no loot); a `d.post.<n>` after each; quest 75.
- **416-438 waters**: shut at quest 71 (see Risks); the five on the Reedbeds (`water11.done`, `q.waters` 5, `clear`);
  through the Bridge-foot, the four at the Bridge; `waters11`, `q.watersAll`.
- **439-485 stones**: the lanes (8-12, from floor on the bank, each with its pier); she 35% down a lane of pier 1 and a
  stunned Stone-folk 60% down, both moved at once into whichever lane the bank tells (bus `stones11`; world11's `stoneT`
  brought to 0.3 s); her first `hurt` about `STONES11.share`; pushed down the lane, on floor; the foe struck (about
  `foe`%); `stones11.first`; then her lane's pier read: none of its lanes told in 3 x `every`, none of the arena's in 2.5 x
  `every` (no fight on).
- **486-508 piers**: the three read: each arch `u` 1, `read`, a checkpoint; each memory's three lines `d.memory11.<k>.1-3`
  and `d.pier.<n>`; the third shows ΚΑΛΛΙΡΡΟΗ (page text or the line's text); `pier11.done/all`, bus `pier11` 1-3, quest 78.
- **509-556 mastoras**: held back with two posts; wakes by the keystone with three; a step on his long shadow (`pinT11`,
  a stagger); the ring at 66% (`ring11.ready`), given: he stops (daze 5 at the stop); the bread at 33%, the same; his
  moves in `AI_LOG` (measure, block, plumb, hammer or reedmen); his Measure finds her; at his floor the reed bare
  (`reedK.bare`), `q.75b`; taken: `masonRest`, bus `bossRest('mastoras')`; then quest 76, `d.mastoras.rest` and
  `.after`, the Bridge-foot open, his body there, `legFrom_mastoras`.
- **557-603 stoicheio**: held back with two piers; rises with three; lamp 1 at 66% (`lamp11.ready`), lit: it stops; lamp 2
  at 33%, the same; its moves (dive, spout, strike or coil, pull) with her 8 m off; still on the beach after the pulls;
  at its floor the name stone bare (`name11.bare`), `q.78b`; called: `riverRest`, bus `bossRest('stoicheio')`; the pool
  calm (`act11.calm` and the drawn pool), its body there, `legFrom_stoicheio`.
- **604-690 play11**: the whole act with its story, as play10: the hook; Halda (`d.halda11.1-5`, quest 73, `asta11`); the
  River Road (quest 74); Stamatis, Lias, a mason (their first lines); the three posts (quest 75); the Master Mason to his
  floor, his reed taken (quest 76); the Bridge-foot (quest 77); the Master Mason at the fire (`d.mastoras.camp1`); the
  three piers and their memories (quest 78); the Stoicheio to its floor (78b), the river called; the end (quest 79,
  `act11`, the panel, «XI», the blessing's three cards); the Bridge after (arches, calm, no lane in 20 s); the Reedbeds
  after (posts, his echo); Halda at home (`d.home11`).
- **691-744 echo11**: after the act with the packs on: the Bridge's arches and calm, no Water-shade or Water-weed among six
  packs woken, no lane in 25 s; the Reedbeds' posts, no Water-shade; then the two echoes as echo10 (`echo.<boss>`
  prompts, rise, floor, the reed or the name stone bare again, laid to rest, the flags kept) and their things put back.
- **745-773 wake**: as Act X's (level 50): by the first post on the Reedbeds, by the first pier's stone at the Bridge; the
  save's spot is the one she stood on at `pagehide` (a stone or a push may have moved her since she was placed); Continue
  wakes her there; `post11_1` and `asta11`, `pier11_1` kept.
- **774-780** the runner, as act10.mjs's.

### `tools/balance-act.mjs`
- **29-37** the usage lines for Act XI.
- **59-62** `BOSSES` + mastoras, stoicheio; `ZONES` reeds 66, bridge 69; `BOSS_ZONE`; `ACT` reeds, bridge 11.
- **63-71** `BAND11`, `PLANS`: `--plan act11` = Act X's plan1 a band later (warden, ranger, mage x 3 runs: mastoras and
  reeds at 66 / Mastery 16, stoicheio and bridge at 69 / 18, seeds 1000-1002; the zones 8 packs); `--plan act11b` = Act
  X's plan2 (warden x 2: Wanderer at 64 / 67 no Mastery, Hero at the band, Nightmare at the band with Mastery 24 / 26,
  seeds 2000/2100/2200; reeds and bridge on Hero, seeds 2300).
- **78** `jobsFromArgs`: a named plan first, else the file as before.
- **108, 116-117** `BOSS_LV` mastoras 66, stoicheio 69; `BEFORE.reeds` (+ drakos), `BEFORE.bridge` (+ mastoras).
- **188-192** `ZFLAGS.reeds` (quest 74, acts 10: Act X's chain, `drakosRest`, `act10`, `home10`, `call11`, `asta11`; the
  posts standing) and `ZFLAGS.bridge` (quest 77: the posts, `masonRest`; the piers unread).
- **213-218** `BFLAGS.mastoras` (quest 75, the three posts, `masonRest: false`), `BFLAGS.stoicheio` (quest 78, the three
  piers, `riverRest: false`; no `act11`, see Risks).
- **248-249, 255-256** `setupHero`: `h.act10` 1 on Act XI's runs, else -1; `h.act11` -1 on every run; Act X's blessing
  `shade10` taken on Act XI's runs (none offered over a fight).
- **741-756** the bot's Act XI lessons in `tick()`: Measured, after `st.react` she walks onto her reed (the nearest of
  `z.act11.measures` for her, within 12 m, on floor; no attacking on the way; a telegraph still comes first); a
  Water-shade she fights from its shadow, 1.8 m from its feet away from the light, striking only once there.
- **904-908** the books: `measured11`, `pinned11`, `stones11` counted while counting.
- **1157-1161** the fights' touches, as Act X's: the ring and the bread 6 s after ready (`emit(it.kind, it, zone)`), the
  reed 6 s after it is bare (`reedK`); the lamps 6 s after ready (`lamp11`), the name stone 6 s after it is bare (`name11`).
- **1201-1203** the result's `act11: { measured, reedGoals, pins, shadeS, stones }` on Act XI's zones.
- **1235** the page's URL for Act XI: `&nostory` and the Act X chain with `call11,asta11` (the Bridge: the posts and
  `masonRest`).

## Provides
- `node tools/act11.mjs <reeds|bridge|road|shadow|measure|posts|waters|stones|piers|mastoras|stoicheio|play11|echo11|wake>
  [outdir]`; env `BASE` (default `http://localhost:5321/`), `SIM` (6), `GL=d3d11`. Pictures in outdir (default
  `$TMP/act11`). Exit 0 when every beat passes.
- `node tools/balance-act.mjs --zone reeds|bridge`, `--boss mastoras|stoicheio`, `--plan act11|act11b` (plus every
  existing option). Exported `BOSSES`, `ZONES`, `BOSS_ZONE` gain the act's names.

## Uses (as on disk now; the shape assumed)
- world11.js: `SHADOW11`, `MEASURE11`, `STONES11` (exports); `window.__act11.tipOf(z, h)`, `.WADE11` (dev handle);
  `z.act11 = { light {dx,dz}, shadows {n}, posts/springs/piers/lamps [it {kind,k,x,z,used,ready}], ring, bread, reed,
  name, lanes [{k,x,z,dir,len,w,pier}], measures [{target,x,z,...}], calm, stoneT }`; actors' `pin11`, `pinAgain11`,
  `pinT11`; flags `shadowSeen11`, `post11_k`, `pier11_k`, `water11_k`, `waters11`, `masonRest`, `riverRest`; bus as listed;
  `z.checkpoint` by each post and pier.
- build11.js (`z.lvl.act11`): `posts[].pulled`, `springs[].clear`, `keystone`, `ring`, `bread`, `river`, `rim`, `hut`,
  `quarry`; `piers[].read`, `arches[].u`, `deck`, `pool.calm`, `lamps`, `nameStone`.
- gen11.js / gen.js: `S.posts`, `S.springs`, `S.willows`, `S.quarry`, `S.arena`, `S.keystone`, `S.bridgeFoot`, `S.camp`,
  `S.piers[].stone`, `S.bars`, `S.fords [{x,z,dir,len}]` (x, z its start), `S.pool`, `S.bridgeLine`, `L.reeds`, `L.wade`,
  `L.lanes`, `L.packs` tags, `L.spots.riverRoad`.
- story.js: `questText()` (`q.74` n, `q.75b`, `q.78b`), the hook at 4 s, Halda as `smith`, the lines named above;
  data.js rows; ai.js `AI_LOG` keys `mastoras:<move>`, `stoicheio:<move>` (the boss runner's `tally(a, pick.id)`),
  `a.floored`; world.js `ZONES`, `masonRest: 'd.bridgeShut'`, `ECHO_PROMPT`; player.js and combat.js multipliers.

## Asks
None: every name and shape the tests read is on disk in the owning lane's file today. (Should a lane change one, the
beat that reads it says which in its `info`.)

## Not checked
- No test was run; no browser. The beats' timings (tells, touches, the game clock under `&sim=6` on SwiftShader and on
  d3d11) are reasoned, not measured. The bot was not run: its two new lessons are untried.
- The pictures' framing (the long shadow on the reeds, the arches under the moon) is a guess at camera and place.
- Co-op (`coop.mjs act11` is lane P's) and the sounds (lane A) are not in these tests.

## Risks
- **The Nine Waters' shut state** can only be seen at quest 71: story.js moves a hero who enters the Reedbeds at 72 on to
  74, and world11 opens the waters from quest 73. So "shut until Halda's word" holds before the Reedbeds are reached;
  the test asks it of a hero at 71 (a state play cannot reach). Stage E may want the rule to be `asta11` only.
- **The stones' push** is the game's knockback, about an eighth of `STONES11.push` in metres (0.4 m): the test asks only
  that she moved down the lane and is on floor. If the contract's "3 m" is meant, world11 needs the push x8.
- **The bot's Stoicheio runs carry no `act11`** (Act X's Drakos runs carry `act10`): with it no lane would wake in the
  fight. Its rest may close the act after the run is over (the next run's `setupHero` sets `h.act11` back to -1, and the
  runs' panels are closed): watch for a run starting with the act panel open.
- **The bot's lessons change its numbers**: Act XI's runs are of a hero who steps on her reed and fights a Water-shade
  from its shadow; without them a Water-shade takes four times as long to fall. Act X's bands are the target as given.
- **Talk kinds by pattern** (`NPC11`): a renamed kind fails the people beats, not the rest.
- **Strict beats that may need stage E's word**: every contract key written (138, all present today), `boon.*.du/.q`,
  exactly 3 masons on the Reedbeds and 2 at the Bridge, an arena lane (pier 0), `wk` 1-5 and 6-9, the zones' rows.
- `wake` assumes `reeds` and `bridge` in wake.js `WAKE` (lane P).
