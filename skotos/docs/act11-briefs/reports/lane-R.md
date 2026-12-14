# Act XI, lane R (the act's rules): report

14 December 2026. Files: `src/game/world11.js` (new), `src/game/world.js`, `src/game/combat.js`, `src/game/player.js`,
`src/game/skills.js`, `src/ui/hud.js`, `src/ui/icons.js`, `src/ui/style.css`. Nothing else touched. No git command that
changes anything was run. Every file passes `node --check`.

## Built

### `src/game/world11.js` (new, 638 lines, mirrors world10.js section by section)
- **1-45** imports (world.js's `touch`, `takeExit`, `echoAt`, `ZONES` used only at run time), `SHADOW11`, `MEASURE11`,
  `STONES11` (contract §6-7, as written), `WADE11 = 0.8`, `D11`, the counts `posts11`, `piers11`, `waters11`, the cell
  readers `wade11(x, z)`, `lee11(x, z)` (L.wade, L.lee11 as Uint8 a cell), `hazard`, `show`/`hide`, `atmos(k)` (a fight's row,
  or the zone's own until atmos.js has it), `resting(F, kind)` (`masonRest`/`mastorasRest`, `riverRest`/`stoicheioRest`).
- **47-56** `riverRoad(z)`: as `harvestRoad`, label `exit.reeds`, at `L.spots.riverRoad`, from quest 72 / `call11` / `act11`;
  `on('quest')` in town.
- **58-153** `bossAt11(z, kind)` (the Master Mason 2.2 m north of the keystone; the Stoicheio at the beach's edge of the Deep
  Pool, toward the arena's middle) and `act11Zone(z)`: `z.act11` exactly as §2.2 (plus `wisps`, `stoneT`, `calm`, `sink`);
  one `shadowSet(SHADOW11.max)` in `z.extra`; the people (`person()`: Stamatis `ferryman` and Lias `apprentice` on boot
  villagers, the masons `mason` and the Master Mason `mastoras` on the Ash set's `ashsmith`, tinted lime, falling back to a
  villager if that body throws); `exit.bridge` at `S.bridgeFoot` locked `masonRest`; `exit.reedsBack` only if gen11 has not
  pushed it (it has); the interacts of §8-10, §12 with their touches: `post11` 1.8 s (take), `ring11` 1.5 s, `bread11` 1.5 s,
  `reedK` 2.0 s (tough, follows him), `pier11` 2.5 s at the foundation stone (take), `lamp11` 1.5 s, `name11` 2.5 s (tough),
  `spring11` 2.0 s (shut until `asta11`: a touch while shut toasts `water11.shut`, once each 4 s); `z.bossSpot` as Act X.
- **155-197** `act11Enter(z)`: Measured cleared, anims run out, reeds/stones/wisps cleared, pins reset, the light again;
  reeds: posts pulled, ring and bread unready (given after the rest), the reed bare only if he is at his floor now;
  bridge: piers read and arches built, `deck.setWhole(act11)` if the look has it, lamps lit and stone called after
  `riverRest`, the pool calm, lanes asleep; checkpoints (camp, then each pulled post / read pier); springs; echoes; `sunEnter`.
- **199-222** `act11Tick(z, dt)`: clock, `waterScroll11`, `sunTick`, anims, shadows and pins, Measures, stones (bridge),
  the wisps, the reed following the Master Mason, the Stoicheio at rest (`A.sink`: drawn back to `S.pool`'s middle and down
  to y -2.6: it lies down in its bed).
- **224-293** the Shadow (§6): `lightOf` (away from `ATMOS[zone].sun`; reeds east, bridge west), `shadowLen`, `shadowW`,
  `casts` (none under water `a.under`, hidden, in the air, dormant, a prop, invisible), `onShadow`, `onShadow11(h, a)`,
  `tipOf(z, h)` (the tip kept on open floor; null in shade), `shadowsTick` (every living hero, this page's and the
  remotes, then every actor near the camera: foes, people, a resting boss; dark 1 while pinned, 0.5 for her own while
  Measured; the pin clocks counted down on every actor; a hero's feet on a foe's line pins it: `pin11` 2 s, `pinAgain11`
  6 s; a boss `pinT11` 3 s, `pinAgain11` 12 s, `pinBy11 = hero`, `dazed >= 0.8`), sound `shadowPin`, bus `pinned11(a, h)`,
  toast `shadow11.first` (`F.shadowSeen11`), also on the first unpinned blow on a Water-shade (`shade11Hit` from combat.js).
  On a guest the same clocks are laid on the puppets for their look and her Plumb-line only (no daze, no sound, no bus).
- **295-368** the Measure (§6): `on('measure11', (target, { tell, by }))` (host/solo): a reed (`reedMesh`) rises at her
  shadow's tip, `teleCircle(r 1.3, tell)`, sound `reedPlant`; at the tell's end her tip still within r and she out of
  shade: `land` (one reed a hero: a newer Measure's reed replaces the one before), else the reed falls. This page's hero:
  `measuredAt(pl, x, z, sec[, m])` (buff `measured`, sound `measured`, bus `measured11(sec)`, toast `measure11.first`
  once); a remote hero on the host: `emit('measureGuest11', peer, x, z, sec)` and a look-only reed. Her step within
  `snap` breaks it (`userData.snap()`, sound `reedSnap`, buff cleared, bus `measured11(0)`, toast `measure11.snap` once);
  run out, dead or gone: the reed falls over. Leaving for any other zone clears `measured` (line 491).
- **370-422** the River's Stones (§7): lanes awake while the river is not calm and their pier unread (pier 0 only while
  the Stoicheio's fight is on; `ln.asleep` kept for readers); every `D11(every)` s one waking lane among the three nearest
  a hero within 26 m: `laneTell(z, ln)` (exported): `teleLine`, `stoneRoll`, toast `stones11.first` (within 14 m), bus
  `stones11(ln)`; at the tell's end 3-5 `stoneMesh(r)` roll to the water (splash), heroes in it: `{ share: 14, pure, push:
  3 down the lane, slow 0.5 s }` (amount 1 so a guest's stand-in passes it on); non-boss foes: 20% of their life and the
  push. Host only.
- **424-467** posts and piers (§8): `post11` (flag, `setPulled`, 3-6 wisps fly north over the camp, checkpoint, toast
  `post11.done`/`post11.all` (n), `q.watersHint` after the third if Asta's song is known, save, re-emit `post11(it, z, n)`);
  `pier11` (flag, `setRead`, `arches[k].setBuilt` over 1.6 s, its lanes asleep, checkpoint, toast, save, re-emit
  `pier11(it, z, n)`). The Reed-men near a pulled post are ai.js's (its own `post11`: `reedHome11`).
- **469-488** the Nine Waters (§12): `spring11` (flag `water11_<k>`, `setClear`, `springRun`, a thread of water, toast
  `water11.done` then `q.waters` (n); all nine: `F.waters11`, `refreshStats()`, `q.watersAll`), bus `water11(it, z, n)`.
- **506-579** the bosses' world side (§9-10): `mastorasReady(k)` (k 1 ring, 2 bread: ready, toast); `ring11`/`bread11`
  given: `setGiven`, `emit('mastorasStop', k, it)`; `mastorasFloor(a)`: reed bare, `G.reedKBare`, toast `reedK.bare`;
  `reedK`: `masonRest` saved, `G.reedKBare` off; `stoicheioLampReady(k)`, `lamp11` lit: `emit('stoicheioLamp', k, it)`;
  `stoicheioFloor`: the stone bare, `G.name11Bare`, toast `name11.bare`; `name11`: `riverRest` saved, `nameCall`, the pool
  calms, every lane sleeps; `bossIntro` → `reedsFight`/`bridgeFight`; `bossRest` → the zone's sky, fight's things put
  away, the rest flag saved again (harmless twice), rest music, the Stoicheio sinks into its pool.
- **581-604** echoes (§12): `echoAt(z, 'mastoras')` inside the Stone-yard's north gap, `'stoicheio'` 4 m from the arena's
  middle away from the pool; `echo11Set(z, k)` / `echo11Clear(z, k)` (ring and bread not given; lamps dark, stone not
  called, the pool awake: the arena's lanes wake for the echo's fight; put back after).
- **606-636** co-op (§13): `snap11(z)` → `[clock tenths, ring|bread bits 1-2, lamps bits 1-2, reed bare, stone bare]`;
  `guest11(z, c)`; `act11Presence(z)` (posts, piers, the calm river, springs from the host's flags).
- **638** `window.__act11` (dev only), merged with ai.js's.

### `src/game/world.js`
- 17-19 imports of gen11, build11, world11. 103-107 `ZONES.reeds` (light 'sun'), `ZONES.bridge` (no light) exactly as §3-4.
  155-158 `READY.dusk = { folk: ['ash'], creatures: 'act11' }`; `zonePacks` already gives [] (act >= 7), unchanged.
  225-226 `genReeds`/`genBridge`. 243 `act11Level`. 308 `act11Zone`. 310 and 432 `riverRoad(z)` in both town places.
  431 `act11Enter`. 435-436 `zoneShadows(!z.light && !z.act11)`. 530-532 the asleep test (`mastoras` until
  `posts11() >= 3`, `stoicheio` until `piers11() >= 3`). 585-588 after `act11` a picked `neroiskios`/`nerovourlo` becomes
  `karavida` (§12: gone from the packs). 599 a big champion's stand-in in Act XI: `karavida`. 693 takeExit comment.
  698 `masonRest: 'd.bridgeShut'`. 806 `ECHO_PROMPT` mastoras, stoicheio. 2084 `act11Tick` in `updateAct`.

### `src/game/combat.js`
- 27-28 `import { SHADOW11, MEASURE11 } from './world11.js'` (read at run time only).
- 96-97 the Plumb-line: a hero's own blow on a foe with `pin11 > 0` or `pinT11 > 0` x1.2 (beside the Kerchief).
- 119-123 (non-puppet branch, beside `armored`/`ward`): `def.shadow11` x0.25 unless pinned, then x1.5 (and `shade11Hit`
  for her own unpinned blow); else pinned x1.35; else a boss's `pinT11` x1.2.
- 215-218 hurtHero: Measured x1.15; `buffs.scale11` x0.85 (beside Seen).
- 581-582 the death puff of a `def.wind` foe uses `def.windColor` when set (and a dim cold glow).

### `src/game/player.js`
- 14 import; 89-91 `moveMul(pl) * (Measured ? MEASURE11.move : 1) * (!airborne && wade11 ? WADE11 : 1)`. Measured runs down
  with every buff (the existing loop, line 41): no new line needed.

### `src/game/skills.js`
- 467-468 the dodge sets `pl.buffs.scale11 = 2` for a hero wearing `riverScale` (beside the Kerchief).

### `src/ui/hud.js`, `icons.js`, `style.css`
- hud 171-172: buff `measured` on the row with class `measured`, its line `hud.measured` (title), icon `ICON.reed`;
  `scale11` drawn as `ICON.scale`. hud 526: `OWN_THEME` += `mastoras`, `stoicheio`.
- icons 54-57: `reed` (a measuring reed with notches), `scale` (a fish-scale).
- style 62-64: `#buffs .bf.measured` (violet dusk glow) and `@keyframes measuredPulse`.

## Provides
- `world11.js`: `act11Zone(z)`, `act11Enter(z)`, `act11Tick(z, dt)`, `riverRoad(z)`, `posts11(F?)`, `piers11(F?)`,
  `waters11(F?)` (counts), `measuredAt(pl, x, z, sec)`, `echo11Set(z, k)`, `echo11Clear(z, k)`, `act11Presence(z)`,
  `snap11(z) → array|null`, `guest11(z, c)`, `SHADOW11`, `MEASURE11`, `STONES11`; and beyond the contract: `WADE11`,
  `wade11(x, z)`, `lee11(x, z)` (bool), `onShadow11(hero, foe)` (bool), `tipOf(z, hero) → {x, z}|null`,
  `laneTell(z, lane)`, `bossAt11(z, 'mastoras'|'stoicheio') → {x, z}|null`.
- Actor fields: `a.pin11`, `a.pinT11`, `a.pinAgain11`, `a.pinBy11` (the hero holding a boss), `a.sh11` (its shadow's length
  this frame, 0 for none), `a.sink11`. Hero: `pl.buffs.measured`, `pl.buffs.scale11`.
- Globals: `G.reedKBare`, `G.name11Bare` (quest lines 75b, 78b: story.js reads them already).
- Bus out: `post11(it, z, n)`, `pier11(it, z, n)`, `water11(it, z, n)`, `mastorasStop(k, it)`, `stoicheioLamp(k, it)`,
  `pinned11(a, h)`, `measured11(sec)` (0 when broken), `stones11(lane)`, `measureGuest11(peer, x, z, sec)`, `quest`,
  `toast`. Bus in: `measure11`, `mastorasReady`, `mastorasFloor`, `stoicheioLampReady`, `stoicheioFloor`, the eight touch
  kinds, `bossIntro`, `bossRest`, `shade11Hit`, `quest`, `zoneEnter`.

## Uses (and the shape assumed)
- L (gen11, read and matching): `S.npcs { ferryman, masons[], apprentice }` / `{ mastoras, masons[] }` with `rot`; `S.posts`,
  `S.springs`, `S.piers [{ k, stone }]`, `S.lamps [{ k, x, z }]`, `S.nameStone`, `S.pool { x, z, r }`, `S.arena`,
  `S.keystone`, `S.yardRing`, `S.yardBread`, `S.bridgeFoot`, `S.reedsBack`, `S.camp`; `L.lanes [{ k, x, z, dir, len, w, pier }]`
  (x, z the top, dir with sin to +x, cos to +z, as gen11 says); `L.wade`, `L.lee11` Uint8 a cell; `L.spots.riverRoad`.
- V (build11, not yet on disk): `shadowSet(max) → { mesh, set(i, x, z, dx, dz, len, w, dark), count(n) }` with (x, z) the
  body's middle and len from there; `reedMesh()` (origin at its foot, `userData.snap()`); `stoneMesh(r)` (r its radius in
  m, 0.35-0.6, origin at its middle); `wispMesh()` (origin at its middle, faces +z; `userData.fade(k)` optional);
  `waterScroll11(dt)`; `lvl.act11`: `posts[{k, setPulled}]`, `springs[{k, setClear}]`, `ring`/`bread {setReady, setGiven}`,
  `piers[{k, setRead}]`, `arches[{k, setBuilt(u)}]`, `lamps[{k, setReady, setLit}]`, `nameStone {setReady, setCalled}`,
  `pool {setCalm}`, `deck {setWhole}` (optional). Every look call is `?.`: a missing handle draws nothing, breaks nothing.
  `ATMOS.reeds`/`bridge` with `sun` (else the contract's [-26, 7, 2] / [24, 8, -2]), `reedsFight`/`bridgeFight`.
- F (ai.js, read): emits `measure11(target, { tell, by })`, `mastorasReady(1|2)`, `mastorasFloor(a)`,
  `stoicheioLampReady(1|2)`, `stoicheioFloor(a)`; handles `mastorasStop`, `reedK`, `stoicheioLamp`, `name11`, `post11`
  (Reed-men home); obeys `a.pin11`; reads `a.pinBy11`; `a.under` for the dived and the homing. data.js: `def.shadow11`,
  `def.wind`, `def.windColor`, legendaries `plumbLine`, `riverScale`, kinds `kalamias`, `neroiskios`, `nerovourlo`,
  `karavida`.
- S (story.js, read): imports `echo11Set`, `echo11Clear`, `posts11`, `piers11`, `bossAt11`; reads `G.reedKBare`,
  `G.name11Bare`; its `post11`/`pier11` listeners skip the touch's own call (no n). text11.js has every key I use (checked).
- A (audio): `shadowPin`, `reedPlant`, `measured`, `reedSnap`, `stoneRoll`, `nameCall`, `lampLight`, `springRun` (unknown
  names are silent until then), themes `reeds`, `bridge`, `mastoras`, `stoicheio`.

## Asks
- **P, `src/net/coop.js`** (not yet touched there):
  - anchor the world10 import: add `import { snap11, guest11, act11Presence, measuredAt } from '../game/world11.js';`
  - anchor `if (z.act10) o.c10 = snap10(z);`: add `if (z.act11) o.c11 = snap11(z);`
  - anchor `if (Array.isArray(o.c10) && G.zone?.act10) guest10(G.zone, o.c10);`: add
    `if (Array.isArray(o.c11) && G.zone?.act11) guest11(G.zone, o.c11);`
  - anchor `if (act === 10) act10Presence(z); else if (act === 9)`: put `if (act === 11) act11Presence(z); else ` before it.
  - `USE_U` += `'post11', 'pier11', 'spring11', 'ring11', 'bread11', 'reedK', 'lamp11', 'name11'`; beside `USE10`:
    `const USE11 = new Set(['post11', 'pier11', 'spring11', 'ring11', 'bread11', 'reedK', 'lamp11', 'name11']);` and in the
    `'u'` handler after the USE10 line: `else if (USE11.has(kind)) { if (it.used) return reject('use'); emit(kind, it, G.zone); }`
  - the Measure: on the host `on('measureGuest11', (peer, x, z, sec) => { if (S.role === 'host') relTo(peer, ['m11', Math.round(x * 10) / 10, Math.round(z * 10) / 10, Math.round(sec * 10) / 10]); });`
    and on the guest, where the reliable ops are read: `else if (op === 'm11') { if (G.zone?.act11 && nums([a[0], a[1], a[2]], 3)) measuredAt(G.player, a[0], a[1], Math.min(8, a[2])); }`
    (op name and the readers as coop.js's own: only the call `measuredAt(G.player, x, z, sec)` is mine).
  - nothing needed for the pins: a guest's page lays them on its puppets itself (look and her Plumb-line).
- **F, `src/game/ai.js`** (optional, for one rule): `onShadow11` and `WADE11`/`wade11`/`lee11` are exported by world11.js;
  ai.js's local `onShadow11(a, p)` uses its own geometry (u < 9.8, v < r x 0.9 + 0.8) while world11 pins by `len` (9 +
  r/2), `near` 0.8 and `body` 1.2 + r/2: consider `import { onShadow11 as onShadowW11 } from './world11.js'` and
  `return a.pinT11 > 0 && a.pinBy11 === p || onShadowW11(p, a);`. Also the boss's 0.8 s stagger only sets `a.dazed`
  (contract); whether a queued move is cut is ai.js's.
- **V, `src/world/build11.js`**: the shapes under Uses; `dark` 0.5 is her own shadow while Measured (draw it a little
  darker, no light at its head, or ignore it). The night fire's light and flames are the look's (world11 adds none).
- **S**: nothing: already aligned (75b/78b, echoes at `bossAt11`, the n-less `post11` skipped).
- **T, `tools/act11.mjs`**: `window.__act11` has `laneTell(z, ln)` (roll a lane at once), `measuredAt`, `tipOf`,
  `onShadow11`, `bossAt11`, the tables; `z.act11.measures[i].t`/`.landed`, `lanes[i].asleep`, `stoneT` (set it to 0.01
  to roll the next lane now).

## Not checked
- Nothing was run in a browser (the lane's rule). build11.js is not on disk yet: until it lands, world.js's and
  world11.js's imports of it fail at load, the whole game with them (as any lane's missing file would).
- What was checked: `node --check` on every file; a plain-node walk of world11.js with each non-pure import stubbed by a
  loader (scratchpad, not in the repo; no three.js, no DOM): 75 checks pass (the zones built, both exits, the people,
  the light's way in both zones, a pin by a step and its clocks, no shadow in shade, a boss's stagger and `pinBy11`, none
  under water, a Measure planted at the tip, landed, broken by a step, dodged, run out, a guest's `measureGuest11`, the
  three posts, the five and nine waters and the blessing, the ring, the bread, the reed, the lamps, the stone, the
  stones' pure share pushed down the lane, a pier's lanes asleep and its arch built, the arena's lane awake only in the
  fight, every lane asleep at `riverRest`, the Stoicheio lying down in its pool, both echoes set and cleared, `snap11` /
  `guest11`, the River Road). combat.js, player.js, skills.js, hud.js lines were not run (they need three.js).
- The look of anything (shadows, reeds, stones, wisps), the sounds, co-op end to end, balance.

## Risks
- **Differs from §6 by a little, on purpose**: a shadow is laid from the body's middle with `len + radius/2` (it begins at
  the body's edge) and its width is capped at 3.4 m; `body` is counted from the edge too (`1.2 + radius/2`). Without it
  the Stoicheio's 9 m shadow lay mostly under its own body (radius 0.8 x 3.2), which a hero cannot stand in.
- A Measure on a hero already in shade plants no reed at all (no shadow to measure), where §6 says "the reed falls".
- One reed a hero: the Master Mason's two Measures 1.2 s apart (last phase) leave at most one reed; the second replaces
  the first if both land.
- The stones also strike non-boss foes for 20% of their life: a kill by them pays as a kill (Act X's boulders hit no foe).
- combat.js and player.js now import world11.js: a cycle through world.js, as light.js already makes; safe while
  world11.js reads no import at load (it reads none).
- The Stoicheio at rest is moved by world11 (toward the pool, down to y -2.6); if ai.js also places its rested body
  (`restBody` does not), they would fight.
- The masons are NPCs on `ashsmith`, a body no NPC used before (its idles from the npc set): if it looks wrong the
  `person('ashsmith', ...)` calls take `'villager'` instead.
- After the act, Water-shades and Water-weeds become Crayfish in the packs (`karavida` must exist in data.js: it does).
- The Master Mason's Reed-men and the Stoicheio's Water-weeds are sent home by ai.js only (`reedHome11`, `weedHome11`):
  a pack Reed-man in the yard that is not one of his calls stays when he stops (as Act X's maids).
