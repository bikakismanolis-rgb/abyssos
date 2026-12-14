# Act XI, lane S: the story and its text

14 December 2026. Lane S owns `src/game/story.js`, `src/i18n/text11.js` (new), `src/i18n/text.js`, `src/ui/screens.js`,
`src/game/boot.js`, `src/game/state.js`. Nothing else was edited. Checked with `node --check` on all six files, a node
import of `text11.js` and of `text.js` (pure modules), a scan of the names used in the new story block, and a scan of the
keys that `world11.js` (lane R, as it stood at 14 December) and the new story block use. No game, browser or build was run.

## Built

**`src/i18n/text11.js`** (new, 194 lines): `TEXT11` in `text10.js`'s form, `key -> [Greek, English]`, 165 keys.
- 9-16 the Shadow and the Measure: `hud.measured`, `shadow11.first`, `measure11.first`, `measure11.snap`, `stones11.first`,
  and one optional hint `pull11.first` (the Stoicheio's pull, not in the contract).
- 17-27 zones, ways, waypoints: `zone.reeds(.s)`, `zone.bridge(.s)`, `exit.reeds`, `exit.bridge`, `exit.reedsBack`,
  `wp.reeds`, `wp.bridge`, `d.bridgeShut`.
- 28-44 the quests `q.72`-`q.79` with `q.75b` (his reed bare) and `q.78b`; `act11.done/.sub/.next`, `game.sub11`; the two
  rest toasts `q.masonRest`, `q.riverRest`.
- 45-58 posts, piers and the Nine Waters: `post11.pull/.done/.all`, `pier11.read/.done/.all`, `water11.call/.done/.shut`,
  `q.waters`, `q.watersAll`, `q.watersHint`.
- 59-70 the fights' touches: `ring11.give/.ready`, `bread11.give/.ready`, `reedK.take/.bare`, `lamp11.light/.ready`,
  `name11.call` («Φώναξε: Καλλιρρόη»), `name11.bare`.
- 71-89 `mon.*` for the seven kinds and both bosses with their titles; `npc.ferryman`, `npc.mason11`, `npc.apprentice`,
  `npc.mastoras`, `npc.moonMemory`.
- 90-101 the hook `d.hook11`, the villagers `d.cold11`, `d.cold11.b`, Halda `d.halda11.1-5`, `d.halda11.again`,
  `d.home11`, `d.home11.2`.
- 102-125 the Reedbeds: `d.reeds.1-2`; old Stamatis `d.ferryman.1-3`, `.again`, `.after`, `.end`; `d.post.1-3`; the
  masons `d.mason11`, `.b`, `.after`, `.night`, `.night2`, `.end`; young Lias `d.lias.1-3`, `.again`, `.after`, `.end`.
- 126-135 the Master Mason: `d.mastoras`, `.p2`, `.p3`, `.ring`, `.bread`, `.floor`, `.sit`, `.rest` (the contract's
  line), `.after`.
- 136-158 the Bridge: `d.bridge.1-2`; the Master Mason at the night fire `d.mastoras.camp1-3`, `.campAgain`,
  `.campPiers`, `.end`; the three memories `d.memory11.<n>.1-3` (the masons at dusk with bread and salt; the eldest
  calling the river and the water answering; ΚΑΛΛΙΡΡΟΗ on the old keystone and the bridge that stood until the river went
  away); `d.pier.1-3`.
- 159-166 the Stoicheio: `d.stoicheio`, `.p2`, `.p3`, `.lamp`, `.floor`, `.sway`, `.rest` («Καλλιρρόη!»). It has no words:
  every line is narration, and the last is the hero's call.
- 167-171 the end `d.end11.1-4` (the fourth is the contract's «Δεν θέλει ίσκιο το ποτάμι...», said by the Master Mason).
- 172-194 the blessing `boon.h11` and `boon.shadow11b/.bread11b/.name11b` each with `.d`, `.du` (x1.25, rounded down as
  Act X's), `.q`; `leg.plumbLine(.d)`, `leg.riverScale(.d)`; `echo.mastoras`, `echo.stoicheio`, `echo.rise11`,
  `echo.done11`.
- The rules checked by a word scan in both languages: no church word, saint, priest, candle (λυχνάρι, never καντήλι),
  calendar, curse, spell, bride or wife; nobody drowned, swept away, dying or killed; the Skotos never named; the folk song
  never quoted. In Greek the river is «το ποτάμι» and her name «του» (as the contract writes it); in English she is "her".
  Dialog lines: Greek median 106 characters, longest 165 (Act X: 93 and 171).

**`src/i18n/text.js`**: line 6 imports `TEXT11`; line 1436 `Object.assign(TEXT, TEXT11)` after TEXT10. No key of
TEXT11 is in an older table (checked), so nothing older is overwritten.

**`src/ui/screens.js`** line 69: `game.sub11` first in `sub5`. **`src/game/state.js`** line 29: `act11: -1` in a new
hero. **`src/game/boot.js`** 231-232: `hero.act11 ??= -1` and its flag; 277: `'mastoras', 'stoicheio'` in `legBack`'s
list (the bosses' legendaries given back once).

**`src/game/story.js`**:
- 9: `import { echo11Set, echo11Clear, posts11, piers11, bossAt11 } from './world11.js'`.
- 92-98 `questText`: cap 79; `q.74` with `posts11(F)`, `q.75`/`q.75b` on `G.reedKBare`, `q.77` with `piers11(F)`,
  `q.78`/`q.78b` on `G.name11Bare` (both flags are world11's).
- 146-147 `npcName`: a `mason` in `reeds` or `bridge` is `npc.mason11` («Μάστορας»), so Act VII's memory speaker
  `npc.mason` («Γέρος μάστορας») is untouched.
- 160 `npcHasNews` asks `news11` first; 196-197 `talk11` is asked first in the talk dispatch.
- 348, 354, 356 the echo's end (`bridge11`: moon-silver glow, `echo11Clear`, `echo.done11`); 579, 585, 592-594, 601, 604
  the echo's rise (`echo.rise11`, `echo11Set`, the spot from `bossAt11(z, k)`, a moon-silver tint).
- 662 `offerBoons` asks act 11; 692 `actComplete(11)`: `hero.act11`, `flags.act11`, quest 79, the act's panel.
- 3625-3775 the Act XI block:
  - `tell11` (as `tell10`, and takes `[key, who]` lines), `talking11` (a dialog open), `mRest11`/`rRest11` (a rest by
    either name), `owed11` (the next memory not seen to its end), `MOON11`.
  - `news11`: «!» over Halda at 72-78 before her word and after the act before `d.home11`; over Stamatis before his first
    word, Lias before his, the Master Mason at the night fire before his.
  - `talk11`: `ferryman` (a heal, as Elianthe's at Act X's camp; `.1-3` once, `.again`, `.after` once the posts are pulled,
    `.end`); `mason` in the act's zones (two silent lines in turn, `.after`, at the night fire `.night` / `.night2` once a
    pier is read, `.end`); `apprentice` (`d.lias.1-3` once, `.again`, `.after`, `.end`); `mastoras` (a heal: the bread;
    `camp1-3` once, `.campAgain`, `.campPiers`, `.end`); `villager` in Whitecliff during 72-78 (`d.cold11`, `.b`, once each);
    `smith` in Whitecliff: `d.halda11.1-5` whenever `asta11` is not yet had (quest 73, `asta11`), `d.home11`, `d.home11.2`
    once after the act, `d.halda11.again` once during the act, then the forge.
  - `hook11` and the zone entry: at quest 71 with `act10`, 4 s into Whitecliff, waiting while a dialog, panel or scene is
    open: `d.hook11`, quest 72, `call11`. Catch-ups: posts → 75, a rest → 76, piers → 78. Arrivals: the Reedbeds at 72-73
    (`d.reeds.1-2`, quest 74), the Bridge at 76 (`d.bridge.1-2`, quest 77). A memory owed plays again on entry; the end owed
    plays.
  - `post11` (with its count): `d.post.<n>` 2.2 s after, quest 75 after the third.
  - `pier11` (with its count): the memory `memory11(z, n, it)`: the memory sting, a moon-silver glow at the stone, a dialog
    by `moonMemory` of `d.memory11.<n>.1-3`, then `d.pier.<n>`; quest 78 after the third; flags `mem11_<n>` once seen to
    the end.
  - `bossIntro`: the Master Mason → 75, the Stoicheio → 78. `bossRest`: `masonRest` set if missing, quest 76, `q.masonRest`,
    `d.mastoras.after` (spoken by him); `riverRest` set if missing, `q.riverRest`, `end11`.
  - `end11`: `d.end11.1-3` (narration) and `.4` (the Master Mason), then `actComplete(11)` and `q.79`.
  - `?nostory`: every flag and quest moves, no scene or memory plays (`mem11_<n>` set at once), as Act X.

## Provides

- `TEXT11` (`src/i18n/text11.js`).
- Talk kinds answered (story.js `talk`): `ferryman`, `mason`, `apprentice`, `mastoras`, and `smith`/`villager` in town.
  Dialog speakers: `ferryman`, `mason` (named `npc.mason11` in the act's zones), `apprentice`, `mastoras`, `moonMemory`,
  `smith`, `villager`, `narrator`.
- Flags written: `call11`, `asta11`, `ferry11`, `lias11`, `camp11`, `mem11_1..3`, `home11`, `masonRest` (if the kill gave
  only `mastorasRest`), `riverRest` (likewise), `act11` (by `actComplete`).
- Read by the act's lanes: `questText()` (quests 72-79), `npcName(k)`, `npcHasNews(kind, a)`, `offerBoons()` (act 11).
- The boss lines for ai.js (lane F), as Act X's: `say('d.mastoras')` at the intro; `.p2` at 66% (his ring falls: the line
  is "let it fall"), `.p3` at 33% (the masons lay the bread: "take them off the stone!"); `.ring` when the ring is given
  (`mastorasStop` 1); `.bread` when the bread is given (`mastorasStop` 2); `.floor` at 5%; `.sit` every 12 s after 25 s
  at the floor; `.rest` when his reed is taken. The Stoicheio: `d.stoicheio` at the rising, `.p2`, `.p3`, `.lamp` at each
  lamp lit, `.floor`, `.sway`, `.rest` when the name is called. Optional: `pull11.first` once at its first `pull`.

## Uses

- `world11.js` (lane R): `posts11(F)`, `piers11(F)` (counts of `post11_<k>`, `pier11_<k>`); `echo11Set(z, k)`,
  `echo11Clear(z, k)`; `bossAt11(z, kind)` → `{ x, z }` or null (where each boss waits; its own comment says the echo rises
  there). All five exist in `world11.js` as it stood.
- Bus, as world11 emits them: `post11(it, z, n)` and `pier11(it, z, n)` are called twice (the touch's own call with no
  count, then world11's with `n`): story.js ignores the call with no `n`. `bossRest(kind, a)`, `bossIntro(a)` (ai.js).
- `G.reedKBare`, `G.name11Bare`: set and cleared by world11 (`mastorasFloor`, `reedK`, `stoicheioFloor`, `name11`, entry,
  rest, echo clear), which then emits `quest`.
- `z.L.boss` (fallback for the echo's spot); `it.x`, `it.z` on the pier's interact (the memory's glow).
- data.js (lane F): `BOONS[11]` ids `shadow11b`, `bread11b`, `name11b`; `LEG_FROM.mastoras` `plumbLine`,
  `LEG_FROM.stoicheio` `riverScale` (all present as it stood).

## Asks

1. **`src/ui/hud.js` (R)**, anchor `const NARR = /^d\.(leave|k|u|field|forge|answer\.0|ivar\.lamp|altar\.(took|refused)|out|coal|kindle|coast|landing|rite|wake|freeze|far|lit|rise|relight|naming|carve|home|answer5|stone|seal)\b/;`
   text: the same line ending `|stone|seal|stoicheio)\b/;` — so the Stoicheio's lines (narration: it has no words) are
   shown without «», as told; its last line «Καλλιρρόη!» reads as the hero's call either way.
2. **`src/ui/style.css` (R)**, after the line `#dialog[data-who="iceMemory"] .face { ... }` add:
   ```css
   /* Act XI: a foundation stone's memory, in moon-silver */
   #dialog[data-who="moonMemory"] .txt { font-style: italic; color: #e8eef8; }
   #dialog[data-who="moonMemory"] .face { border-color: #c8d4e6; color: #f4f8ff; background: radial-gradient(circle at 50% 35%, #56627a, #0c1018); box-shadow: 0 0 12px rgba(200, 216, 240, .35); }
   ```
3. **`src/ui/panels.js` (P)**, anchor `const sievesBoon = (id) => !!G.hero?.flags?.sieves9All && !!BOONS[9]?.some((b) => b.id === id);`
   add after it: `const watersBoon = (id) => !!G.hero?.flags?.waters11 && !!BOONS[11]?.some((b) => b.id === id);` and in
   `boonDesc` change `|| sievesBoon(id))` to `|| sievesBoon(id) || watersBoon(id))` (the `.du` lines exist). In
   `waypoints()` add `'reeds', 'bridge'` to the `named` set and to the end of `all` (`wp.reeds`, `wp.bridge` exist).
4. **`src/game/ai.js` (F)**, optional: in STOICHEIO's `pull`, the first time in a fight:
   `if (!a.pullSaid) { a.pullSaid = true; emit('toast', t('pull11.first'), 'hint'); }`.

## Not checked

- Nothing was run in a game or browser: no dialog, toast, memory, hook timing, catch-up, echo or act panel was seen.
- The talk kinds' over-head names and prompts (`npcName`) were not seen on a page.
- The boss lines' timing (F) and the moonMemory look (needs ask 2) were not seen.
- Co-op: guests run no story (as Act X: `__real`, `NET.mode === 'guest'`); not tried.

## Risks

- `story.js` imports five names from `world11.js`; if lane R renames or drops one, the game does not load (a module link
  error). All five are there today.
- The Stoicheio's lines go out by ai.js's `say`, which wraps a line in «» unless hud.js's `NARR` knows it (ask 1). Without
  it they read as quoted narration, as Act X's `d.kyra.floor` does.
- The memories play in the order the stones are read (`n`), not by the pier's number, so that the name always comes
  third (§8 writes `d.memory11.<k>`). A memory is saved as seen only at its end, and played again on the next entry if the
  game closed in it.
- A hero who takes the River Road before Halda's word is moved to quest 74 on arriving at the Reedbeds; Halda's word
  (and `asta11`) is still given whenever she is next spoken to. world11 opens the springs from quest 73 on anyway.
- Stamatis and the Master Mason at the night fire heal on talk (a hot cup, the bread), as Elianthe does at Act X's camp;
  Act X's second camp had no heal. Balance may prefer one of them without.
- Already in Act X, not changed (the rule): story.js's `dam10` handler is also called by the touch's own `emit('dam10', it,
  z)` with no count, so 3.4 s after each dam it toasts the raw key `d.dam.NaN`. A one-line fix at the top of that handler,
  `if (n == null) return;`, is the lead's to take or leave. (Act X's `bowls10` x1.25 is also missing from panels.js's
  `boonDesc`.)
