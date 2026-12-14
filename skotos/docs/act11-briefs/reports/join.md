# Act XI, the join (stage E, first step): report

14 December 2026. The eight lanes' reports (L, V, R, F, S, A, P, T: none missing) read with the contract; every Ask applied,
the lanes reconciled name by name, the static checks run. No git command that changes anything was run; no dev server,
browser or Playwright was started. Every edit below is in a file a lane had already changed, except two new tools.

## 1. The asks, one by one

| from → to | ask | done |
|---|---|---|
| L → R | world.js lines 17, 225-226, 698, `riverRoad` in both town places must stay | checked: all there |
| L → V | the act's zones must keep the code-made layers (`day7`), and `ground11` in the ground chain | V had already done it its own way: `day7` true for `reeds` only (the Bridge reads as night), and `!act11` keeps `freeCodeLayers()` off for both; `act11 ? ground11(L.type)` in the chain. The intent holds; V's code decides (the contract is silent on `day7`) |
| L → V | notes for the drawing (fords over `L.wade`, piers' r 3.2 feet, abutments, the far bank, river widths) | V's report: `fordMesh` over `L.wade`, piers filling r 3.2, abutment masonry exact on 5 seeds. Nothing to do |
| V → R | lamps' pools of light: `addLight` when lit and on every entry after the rest, taken away for an echo, laid again after it and on a guest | world11.js: `addLight`/`removeLight` imported; `act11Enter` (bridge) lays `it.src` for each lit lamp (leaving a zone clears every light); new `lampLight11(it, on)` used by `on('lamp11')`, `echo11Set` (off), `echo11Clear` (on), `guest11`'s lamp lay (on); it only lays a light in the zone the page stands in, never twice |
| V → R | `act11Enter` reeds: `keystone.userData.setNamed(act11)`, `river.setCalm(act11)` | added |
| V → R (optional) | the Master Mason's rolling block on `blockMesh(1.1)` | ai.js: `rollBlock11` now draws build11's drum (`import { blockMesh } from '../world/build11.js'`, run time only; ai.js already loaded build11 through world11, so no new load order); it stands at y = r and turns `run / r` about its axis (it rolls, no longer a box spinning at 10 rad/s); the plain BoxGeometry/MeshStandardMaterial are gone |
| V → T (optional) | `tris11` for the phone budget | tools/act11.mjs: an info beat in `reeds` and in `bridge` (`level` and `extra` triangles) |
| R → P | coop.js: imports, `o.c11`, `guest11`, `act11Presence`, `USE_U`/`USE11`, the Measure on a guest | P had done all of it (its own op shape, integer tenths: R said the readers are coop.js's). Checked line by line |
| R → F (optional) | the pull's shadow test by world11's `onShadow11` | F had done it (`onShadowW11`) |
| R → V, S, T | shapes; nothing; handles | nothing to do (V matched the shapes; T reads the handles) |
| F → S | `hud.drawn11` | text11.js: added beside `hud.measured` («Το ποτάμι σε τραβά!» / "The river draws you!") |
| F → R, P, T | nothing; the walking-home Reed-man and the block on a guest (optional); test notes | P had done the Reed-man (snapshot bit 65536); the block is not mirrored (cosmetic, left) |
| S → R | hud.js `NARR`: `…|stone|seal|stoicheio)\b` | added (the Stoicheio's lines are told, not quoted) |
| S → R | style.css: the `moonMemory` dialog in moon-silver | added after `iceMemory` |
| S → P | panels.js `watersBoon` and the two waypoints | P had done it |
| S → F (optional) | the first pull's hint `pull11.first` | ai.js STOICHEIO `pull`: once a fight (`a.pullSaid`), a `hint` toast as the tell begins |
| A → R | `Audio.mood({ daze: 1 })` for the 5 s stops, `daze: 0` after | world11.js: in `give11` (ring, bread) and in `on('lamp11')` (host's page; a guest's music is not stilled: its touch is done on the host) |
| A → S | `memory11` sting for the foundation stones' memories | story.js `memory11()`: `Audio.sting('memory11')` (that one call only) |
| P → R (R1) | a guest sees the River's Stones roll; no second splash on her page | world11.js: `on('stonesGuest11', (z, k))` after `laneTell`, as P wrote it; the splash at a stone's end skipped on a guest (`NET.mode !== 'guest'`) |
| P → R (R2) | `reedFollow` ignores a removed boss | `&& !b.removed` |
| P → lead | §16: the co-op shapes as built | drafted in §6 below, for the lead to put in the contract |
| T | none | — |

## 2. Reconciled across the lanes (and what changed)

- **Exports and imports** (contract §2.1): every name exists and is imported under its own name: gen11 `genReeds`/`genBridge`
  (world.js); build11 `act11Level` (world.js), `shadowSet`, `reedMesh`, `stoneMesh`, `wispMesh`, `waterScroll11` (world11),
  `blockMesh` (ai.js, new), `tris11` (act11.mjs, page side); build.js `ACT11`, `ground11`; atmos.js `reeds`, `reedsFight`,
  `bridge`, `bridgeFight`; fx.js ambients `reeds`, `bridge`, `AMB11`; world11's sixteen names (world.js, story.js, coop.js,
  combat.js, player.js, ai.js); data.js `HAZ11`, `BOSS11_DMG`, the nine rows, the eight packs, `BOONS[11]`, the two
  legendaries and `LEG_FROM`; ai.js `MASTORAS`, `STOICHEIO`, `measurer`, `weed11` in the AI table; `TEXT11` (text.js);
  audio.js the four themes, eight sounds and `memory11`; coop.js `o.c11`; wake.js `reeds`, `bridge`. The production build
  confirms it (a missing export fails it).
- **The bus** (§6-13), 22 events, every emit against every listener (`bus` script, §3): the shapes match. `post11` and
  `pier11` are emitted twice by design (the touch's own word with no count, then world11's with `n`): ai.js and story.js
  skip the n-less one, world11 skips the second by `it.used`. `measured11` and `water11` have no listener in src (told for
  the tests and the bot, as §6 and §12 say). The bot's direct `emit('reedK' | 'name11' | 'lamp11', it, zone)` match.
- **Interact kinds** `post11 pier11 spring11 ring11 bread11 reedK lamp11 name11`: world11 makes each with its prompt key and
  touch, listens to each, and coop.js's `USE_U`/`USE11` carry the same eight; `reedK` is found by kind on a guest
  (`FOLLOW11`), the rest by place. A guest's `'u'` is refused on `it.used` or `it.shut`, as world11's own `use()`.
- **`z.act11` and `lvl.act11` fields**: every field read anywhere in src and tools (world11, coop.js, story.js, act11.mjs,
  coop.mjs, balance-act.mjs) is one world11's `act11Zone` or build11's `act11Level` makes (`fields` script).
- **The layout's fields** the other lanes read (`S.npcs` with `rot`, posts k 1-3, springs k 1-5 and 6-9, piers with their
  stones, arches k 1-3, lamps k 1-2, the name stone, the pool's and arena's r, `L.lanes` with unique `k` (co-op names a lane
  by it) and `pier` 0-3, `L.wade`/`L.lee11` as bytes, `exit.town` in the Reedbeds' layout and `exit.reedsBack` in the
  Bridge's, the fire's light): all present on 30 seeds of each zone (`layout` script). The Bridge-foot's exit is world11's
  (pushed in `act11Zone`, before she is placed, so an arrival from the Bridge finds it).
- **Text keys**: 229 distinct keys the act's code uses (written literally on the added lines and in the new files, plus
  77 in the families the code builds, some of them also written literally: `d.post.<n>`, `d.pier.<n>`,
  `d.memory11.<n>.<i>`, `boon.<id>(.d|.du|.q)`, `leg.<id>(.d)`, `mon.<kind>`, `zone.`, `wp.`, `npc.`,
  `act11.done|sub|next`, `q.72`-`q.79`, `q.75b`, `q.78b`, `echo.*`): none missing. TEXT11: 166 keys, each Greek and
  English, the `{0}` slots the same in both, none over an older key, every one named by some code.
- **Kinds, packs, ais, bodies, sounds**: the nine rows' ais are in the AI table, their bodies in `CAST` (or the Ash set) with
  a stand-in, their `sfx`/`dieSfx` in `ATK_SFX`/audio.js; the six pack tags gen11 lays (40 seeds each) and the two calls are
  in `PACKS` with kinds that exist; `spawnMonster('kalamias' | 'nerovourlo')` exist; the 25 sound names on the act's lines
  are all in audio.js (none silent); stings `memory11`, `memory`; themes `reeds`, `bridge`, `mastoras`, `stoicheio`.
- **Flags**: set and read under one name across world11, ai.js, story.js, world.js, stats.js, panels.js, coop.js and the
  tools: `call11 asta11 ferry11 lias11 camp11 home11 act11 mem11_<n> post11_<k> pier11_<k> water11_<k> waters11 watersHint11
  masonRest riverRest mastorasRest stoicheioRest shadowSeen11 measureSeen11 snapSeen11 stonesSeen11` (the generic spare kill
  writes `<kind>Rest`; world11 and story.js read either name of each rest).
- **Changed by the joiner, where the contract decides**:
  - *The Nine Waters' shut rule*: §12 says shut until `asta11` (or `act11`); world11 also opened them from quest 73, so a
    hero who takes the River Road before Halda's word (moved to quest 74 by story.js) had them open without Asta's song.
    Now `shut = !(asta11 || act11)` (T had flagged it; its `waters` test asks the shut state at 71 and calls the waters
    with `asta11`: both still hold; its comment corrected).
  - *An echo's sky*: §12 says the echo's things are put back after; the echo's rise sets the fight's sky (`bossIntro`,
    zoom 1.2) and an echo's end emits no `bossRest`, so the zoomed fight sky stayed until she left. `echo11Clear` now puts
    the zone's own sky back (Act IX's `echo9Clear` does the same; Act X's does not, left as it is).
  - *`shadowSet(SHADOW11.max, z.L)`*: world11 passes the zone's own layout (build11's default is the layout it built
    last, which is the same one only while nothing else was built between).
- **Kept as built, by the template rule** ("Act X is the template for everything"): the stones' "push of 3 m" is the game's
  push unit (`push: 3`, about 0.4 m, as Act X's whirlwind's "push of 3 m" is `push: MUTE10.push` = 3). See §5.

## 3. The checks, and what they said

All run on the final tree (after every edit above).

1. `node --check` on every changed and new .js/.mjs file: **38 files, 0 failed** (and the two new tools).
2. **Unresolved names, scope by scope** (`node tools/check-scope.mjs`, new): every identifier resolved up its chain of
   scopes in the 40 files: **0 unresolved** (planted cases are caught: a name from another function, a catch or loop
   variable out of its block, a missing shorthand). This is what `node --check` and the bundler do not see.
3. **Text keys** (`node tools/check-keys11.mjs`, new, the script the brief asked for):
   ```
   keys the act's code uses: 229 (77 of them from the families built by hand)
   missing from every table: none
   found in the older tables only (shared keys): 63
   TEXT11: 166 keys; malformed: none; over an older key: none; named by no code: none
   ```
4. The bus, the fields, the kinds, the layout (scripts kept outside the repo, in the session's scratchpad `join11/`:
   `bus11.mjs`, `fields11.mjs`, `kinds11.mjs`, `layout11.mjs`): 22 events matched; every field read is made; 9 rows, 8
   packs, 25 sounds, 4 themes, 2 stings, no fault; every layout field present on 30 seeds of each zone.
5. `node tools/check-act11.mjs 400` (58.7 s):
   ```
   reeds: 400 layouts; willows 13.0, reedbeds 6.8, packs 16.0, cut blocks 5.0 a layout; springs 9.1 m apart at the least; posts 3.6 m from water at the most; the path 11.0 m from it at the least; tries 1.00
   bridge: 400 layouts; lanes 9.2 (1.8 in the arena, 8.3 m long), packs 11.0, fords 13.5 m, wading cells 124 a layout; lee cells 17 a pier at the least; tries 1.00
   400 layouts of each, 0 hard faults {}
   ```
6. `node tools/check-act10.mjs 60` (6.5 s): `floors: 60 layouts; stacks 18.0, wheat 4.5, packs 16.0 a layout` /
   `gully: 60 layouts; planes 12.0, packs 9.9 a layout` / `60 layouts of each, 0 hard faults {}`.
7. data.js in node: `SAVE_FMT 7`; 117 kinds, the act's nine at indexes 108-116; against the committed data.js, 0 of the
   108 older kinds moved (co-op names a kind by its index), 0 older packs or blessings changed, `HAZ10` the same;
   ```
   nychteri   caveBat     bat       hp 0.55 dmg 0.65 speed 7.2   scale 1.15
   kalamias   rootling    measurer  hp 1.3  dmg 0.9  speed 4.6   scale 2.2
   karavida   hullLouse   melee     hp 1.6  dmg 1.1  speed 4.8   scale 1.5
   neroiskios ashSpear    melee     hp 1.5  dmg 1.15 speed 4.4   shadow11, wind 0x101820
   petras     stonewarden brute     hp 5    dmg 2.2  speed 3.4   scale 0.6
   pyrgali    amberMoth   bat       hp 0.45 dmg 0.55 speed 6.8   scale 1.1
   nerovourlo skotosHand  weed11    hp 2.2  dmg 0.9  speed 0
   mastoras   ashsmith    mastoras  hp 2450 dmg 2.5  speed 4.2 r 0.7  boss, spare, scale 1.4
   stoicheio  deepworm    stoicheio hp 2750 dmg 2.6  speed 0   r 0.8  boss, spare, scale 3.2
   PACKS reeds [kalamias 1.4, karavida 2, nychteri 1.5]  reedsBats [nychteri 1]  reedsShades [neroiskios 1.5, karavida 1.2]
         bridge [petras 0.8, karavida 2, neroiskios 1.2]  bridgeMoths [pyrgali 1]  bridgeWeed [nerovourlo 1.6, karavida 1]
         masonCall [kalamias 1]  stoicheioCall [nerovourlo 1]
   HAZ11 hp 3.5 / 4.19 x5, dmg 2.64 / 1.75 x5 (HAZ10's x1.1 / x1.08); HAZ_ACT[11] === HAZ11; BOSS11_DMG [0.75,1,1,1,1,1];
   zoneAct({act11}) 11
   BOONS[11] shadow11b {dmgPct 12, move 4}, bread11b {lifePct 12, resRegen 10}, name11b {cdr 8, armorPct 8}
   LEGENDARIES plumbLine (amulet, 0.2), riverScale (chest, 0.15); LEG_FROM mastoras plumbLine, stoicheio riverScale
   ```
8. `npm run build:web` (production): **exit 0**, 281 modules, built in 23.5 s; **no error and no warning from the act**
   (no missing export, no bad import). Its only line besides the sizes is the environment's: `build:web:
   VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY is not set: this build has no co-op` (no `.env.web.local` in this checkout).
   The act is in the bundle (`stonesGuest11`, `measureGuest11`, `shadows11`, `reedK.take`, `memory11`, `moonMemory` in
   the boot and text chunks and the CSS).

## 4. What is left (not settled here)

- **Contract §16**: the as-built lines are drafted in §6; the lead writes them in.
- **The release commit** (stage E's last): `SAVE_FMT` 8, co-op `VER` 13, save.js `newer` for `act11` and `boons[10]`.
- **Browser stage, not run** (the brief's rule): `tools/act11.mjs` (14 tests), `tools/coop.mjs act11`, `tools/audio11.mjs`,
  the bot (`balance-act.mjs --plan act11|act11b`), the older acts' regression, both builds under the strict CSP, a phone.
- **Numbers for the bot and the owner**: the Stoicheio's radius 0.8 (§10 says 1.8: F's reasons, data.js 361); Wanderer's
  boss pace x1.25 (`pace11`, not a contract number); the stones' push in the game's units (~0.4 m, §5); every *first pass*.
- **No lee cell in the arena** (L): in the Stoicheio's pull only a pin on its shadow holds her on the beach. A stage E call.
- **Older acts, found by the lanes, not changed** (the rule: their behaviour stays; the lead's to take): story.js's `dam10`
  handler toasts `d.dam.NaN` on the touch's own n-less call (one line: `if (n == null) return;`); panels.js has no
  `bowlsBoon` (Act X's blessing never shows `.du`); coop.js `ZONE_BOSS` lacks `ridge: 'mandra', hollow: 'chief', floors:
  'kyra', gully: 'drakos'` (a guest is paid those bosses as plain monsters); Act X's `kerchiefK` has the follow problem
  `reedK` had on a guest; Acts VIII-X's hint flags live in the host's flags on a guest's page; Act X's echo leaves the
  fight sky on after it.
- **Not lane work, found in the tree**: tools/act8.mjs, act9.mjs, act10.mjs and scenario.mjs carry the `GL=d3d11` launch
  (no lane owns them; harmless, the lead's); `.nohmr.local.mjs` (untracked, a local Vite config without HMR) should stay
  out of the commit.
- **The Supabase keys** for `build:web` are not in this checkout (the release build needs them for co-op).
- The tests launch Playwright from `/opt/node22/...`: it resolves to `D:\opt\node22` here, so run them from drive D.

## 5. Where the browser is most likely to fail

1. **build11's patched shaders**: the actors' shadow quads (`aDark` instanced attribute, the `map_fragment` mix, shared
   program key `shadow11`) and the reeds' sway/normal patch inside `occlude`. The chunks they patch exist in three r186's
   Basic and Lambert shaders (checked), but nothing has compiled them: a failed compile hides every drawn shadow or every
   reedbed (three logs a shader error).
2. **The Ash set as people**: the masons and the Master Mason at the fire are NPCs on `ashsmith` (no NPC used that body
   before): idles from the npc set may not exist on that rig; `person()` falls back to a villager only if `spawnNpc` throws.
3. **The Stoicheio's body**: under the ground at y -9 until its wake, its rise, the worm's clips (`spit`, `sink`, `attack2`,
   `bite`) at x3.2, the dive's circle and rise on open floor, the pull stopped at the pool's edge by `pullHero`.
4. **Finding a shadow to stand on**: `onShadow` (from the body's edge, `near` 0.8, `body` 1.2 + r/2), shadows under
   willows and the bridge absent, a foe's shadow under the gold reeds maybe unreadable (V's risk); the pins' x1.35 and the
   Water-shades' x0.25 make them hard to read if the shadows do not show.
5. **The Measure**: the reed at the tip of her shadow kept on floor, its ring, the snap within 0.9 m, the HUD row
   (`#buffs .bf.measured`, `ICON.reed`), a Measure on a co-op guest (`m11`).
6. **New in the join, unseen**: the lamps' pools of light (`addLight` with build11's descriptor), the rolling drum
   (`blockMesh` turning about its x axis on `rotation.order 'YXZ'`: if its axis is not across its way it slides instead of
   rolling), the echo's sky put back, the guest's look-only stones (`s11` → `stonesGuest11`), `pull11.first`.
7. **The River's Stones**: short lanes on the bars (3-6 m), the tell line along each, the push of ~0.4 m (T's `stones` test
   asks only that she moved down the lane).
8. **The story's timing**: the hook 4 s into Whitecliff waiting on dialogs and panels; the memories in read order with
   `mem11_<n>` saved at their end; the catch-ups; Halda's word after a River Road taken early (now the waters wait for it).
9. **The look**: the dusk and night rows, `ground11`'s hues, the flood at y -0.3 under the banks, the fords' water, the
   5.2 m deck against the 15 m camera and the occluder, the arches rising (`setBuilt`), ~30k triangles on the Reedbeds at
   quality 2.
10. **Sound**: nothing heard; the hammer's attack in `mastoras`; the `daze` mood now reaching both boss themes.

## 6. For the lead: contract §16, as built (draft)

- **Co-op** (P): `o.c11 = [clock tenths % 100000, ring 2 | bread 4, lamps (1 << k), reed bare 0/1, name stone bare 0/1]`;
  reliable events to a guest `['m11', x*10, z*10, sec*10]` (to her alone), `['s11', lane k]` (every guest: her page rolls
  the stones, look only), `['p11']` (the Shadow's first word, once a game); snapshot monster bit 65536 (a Reed-man walking
  home: drawn, no target); `ZONE_BOSS` reeds `mastoras`, bridge `stoicheio`; `reedK` matched by kind on the host
  (`FOLLOW11`); a guest's `'u'` refused on `used` or `shut`; `OWN_FLAG` keeps the four Act XI hint flags in her own record;
  `VER` 13 in the release commit.
- **The Shadow** (R): laid from the body's middle with `len + radius / 2` (it begins at the body's edge), its width capped
  at 3.4 m; `body` counted from the edge (1.2 + r/2). A Measure on a hero already in shade plants no reed; one reed a hero
  (a newer Measure's replaces the one before). The stones strike non-boss foes too (20% of their life and the push).
  Every "push of N m" of §6-10 is the game's push unit (as Act X's): about N/8 m on a hero, N/7 on a foe.
- **Foes** (F): the Stoicheio's radius 0.8 (2.56 m at x3.2; §10's 1.8 would have kept a hero 5.8 m off a 2.7 m body);
  Wanderer's boss moves x1.25 apart (`pace11`); one blow through both 66% and 33% readies both the ring and the bread
  (both lamps); the Water-shade is the Ash set's spearman with no spear, the Faded's claw and walk; the weed's hold is the
  game's amber root; `masonRest`/`riverRest` are set by ai.js before the spare kill (and by world11 and story.js: harmless).
- **The Nine Waters**: shut until `asta11` or `act11` (§12 as written; the joiner removed world11's opening at quest 73).
- **The story** (S): the memories play in the order the stones are read (`n`: the name always third), not by pier number;
  Stamatis and the Master Mason at the fire heal on talk; `pull11.first` (a key beyond §11) is the Stoicheio's first-pull
  hint; the Stoicheio's lines are told without «» (hud.js `NARR`).
- **The look** (V): `day7` for the Reedbeds only (the Bridge's rock darkens with height, as Act IX's), both keep the
  code-made layers; the Master Mason's block is build11's column drum (`blockMesh(1.1)`); the lamps' light (intensity 14,
  range 9) is laid by world11 while they burn.
- **Echoes**: `echo11Clear` also puts the zone's own sky back.
- **The ways**: the Bridge-foot's exit (`exit.bridge`, locked `masonRest`) is world11's, not the layout's; the Bridge's way
  back (`exit.reedsBack`) is gen11's.
- **Tools**: `tools/check-keys11.mjs` and `tools/check-scope.mjs` (new, plain node) re-run the key and scope checks after
  any later edit.
