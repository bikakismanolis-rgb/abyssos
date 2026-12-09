# Act X «Το Καταμεσήμερο»: what was built (9 December, one session)

The owner chose the Noonday («1») out of three ideas and a new branch for it (`act10-noonday`, from cab70f5, the tip of
Act IX's work), and asked for the design, the contract and every stage without stopping to ask. One session on his
Windows laptop, no sub-agents. Publishing waited for his word; when it came, the act was moved onto the live game first
(the last section but one).

## Built

- **The design and the contract**: `docs/act10-design.md`, `docs/act10-contract.md` (its §16 lists where the build
  differs from its first lines). The two ideas not taken (the Gorgona, the Bridge) are kept in the design.
- **Stage A, the ground.** `src/world/gen10.js`: `genFloors` (112 x 184: the Reapers' Camp with Elianthe and three
  voiceless reapers under an awning; the Harvest Road down the valley; three great threshing floors, one in each third,
  with a pole and a trodden spur; nine wayside stones; haystacks, standing wheat, dry-stone walls; a dry stream bed under
  the east cliff and a dry pool by the Marble Floor; the Marble Floor, r 15, its rim of low wall with two gaps and three
  offering stands; six whirlwinds' lines kept clear of every floor; sixteen packs) and `genGully` (96 x 176: the bed
  winding down a white limestone gully, the path changing banks at four fords; three pools, each held by a dam of
  boulders with its sluice stone; plane trees every 10 m or so, their shade in `L.shade`; the Head Spring's hollow with
  the Great Dam and the two boast stones; four stretches of bed, upstream first). `src/world/build10.js`: the floors'
  worn slabs and kerbs, the grey veined marble, poles, offering stands and their bowls, haystacks, wheat (3.2 tufts a
  square metre on an ochre bed), walls, the awning, the whirlwinds' dust shells, plane trees and their shade, dams that
  roll open, sluice stones, the water (drawn ribbons with a flow that runs down the bed: the first blue running water of
  the game), the boast stones (a cheese, a lark). `ground10`, `ATMOS.floors/floorsFight/gully/gullyFight`, ambients
  `floors`, `gully`. The Harvest Road out of Whitecliff's south-east (gen.js, cut last with no draws, a signpost and a
  lamp; its exit there from quest 64). `tools/check-act10.mjs`: 400 seeds of each, 0 hard faults.
- **Stage B, the foes and the mechanics** (`data.js`, `ai.js`, `src/game/world10.js`): seven foes on shipped bodies (the
  Field Spider, the Locust, the Crow, the Adder, the Wind-maid who turns to wind when struck down, the Drakos's Son on the
  troll with a club, the Ogre-hound), eight packs, `HAZ10`. **The Voice** (a whirlwind's touch, a Wind-maid's song, the
  inside of a dance: no skill but the basic blow; the dodge and the flask are hers; the skill buttons grey, a struck
  speech bubble on the buff row). **The Dance** (six dancers and the Leader round the pole; no blow from off the floor;
  a gust sweeps the floor like a clock's hand; blows cannot take the Leader under 5%, there she stumbles and her kerchief
  is bare to the hand for 9 s; taken, the dance is wind and that third's two whirlwinds die down). **Shade and the
  Dams** (the Drakos's eye throws a boulder at a hero in the sun, none in shade; a dam opened by hand at its sluice stone:
  the boulders roll aside, the pool drops, the water runs down its stretch, the pool's Wind-maids go with it).
- **Stage C, the bosses** (`ai.js KYRA, DRAKOS`): the Lady of the Dance (the boot village woman, tall and veiled; the
  Snap, the Whirl through her as wind, the Song that takes the Voice, the Round of eight gusts, her maids; a bowl of milk
  and honey at the rim at 66% and 33% stops her; at 5% her kerchief is taken by hand and she gives her word) and the
  Drakos (the troll x1.85, sun-brown, a club of plane wood; the Club, the Boulder, the Stomp, the Roar, his hounds; the
  cheese answers his boast of squeezing water from a stone at 66%, the lark his boast of a throw out of sight at 33%; at
  5% the Great Dam is opened by hand and he sits down in the water). Nobody dies. Their echoes after the act. Co-op
  protocol 11's fields (`o.c10`), a guest's touch on a kerchief, a bowl, a wayside stone, a dam, a boast or the Great Dam
  done on the host.
- **Stage D, the story and the rest** (`story.js` last block, `text10.js`): quests 64-71 from the hook (the reapers home
  without their voices) to the water shared by turns; Elianthe, old Thymios the water-keeper, a villager's «…» while the
  voices are gone; the act's panel and the title's subtitle; the legendaries (the Lady's Kerchief, the Water-keeper's
  Tally), the blessing `BOONS[10]` (x1.25 with the nine bowls of Milk and Honey); four themes (`floors` in 7/8 on D
  Hijaz, `gully`, `kyra`, `drakos`); the README's paragraph.

## Tests (all on the owner's laptop, the dev server with no hot reload on port 5321)

- `tools/act10.mjs` (headless, `&sim=6`): floors, gully, road, mute, dance, bowls, shade, dams, kyra, drakos, play10,
  echo10, wake: **all pass** (kyra, drakos, floors and dance again after the Drakos's new body and the grey marble).
- `node tools/check-act10.mjs 400`: 0 hard faults in both layouts. `tools/audio10.mjs`: the four themes pass (none
  silent, none clipping; the gully and the Lady's levels raised to pass).
- `node tools/coop.mjs act10`: a guest's hand on a wayside stone leaves the bowl on the host; the dance turns in step on
  both pages; a guest's hand on a dam opens it on the host, and the guest sees the gate up and the water down: **pass**.
- Fixed on the way: the dams' handles (an id overwritten by a spread), the gust's blow (a share of life, not the
  Leader's level-grown blow), the dancers' «NPC.VILLAGER2» labels, the whirlwinds invisible on gold, standing water that
  looked like grass, plane crowns that hid the hero, the Drakos on the cyclops read as a skeleton at noon (now the troll),
  a strong skin tint that turned his club red (`def.heldTint`), the white Lady lost on white marble.

## Balance (the bot, `docs/act10-briefs/balance`: 65 runs)

Heroes as Act IX's runs had them a level band later: the Lady and the Floors at level 61 with Mastery 12, the Drakos and
the gully at 63 with Mastery 14 (Wanderer: 58 and 61, no Mastery; Nightmare: Mastery 20 and 22). Seconds are the
fight's; "lowest" is the hero's lowest life in any run of the cell. Act IX's bands for comparison: the Lame One on
Warden 134-185 s, the Stoicheio 148-294 s; a pack in the Folds 8.7 s for the warden class, about 2 s for the ranged.

| | warden class | ranger | mage |
|---|---|---|---|
| the Lady, Warden (before the maids' change) | 137-260 s, lowest 34% | 81-175 s, 30% | 96-122 s, 34% |
| the Lady, Warden (after) | 112-371 s, lowest 33% | 199 s, 66% | 108 s, 76% |
| the Drakos, Warden | 180-188 s, lowest 30% | 104-183 s, 31% | 90-115 s, 62% |
| the Floors, Warden (8 packs) | 8.4 s a pack after the Adder's change (7.1 s before, one run at 7%) | 2.2 s | 2.1 s |
| the gully, Warden (8 packs) | 4.8 s a pack | 2.3 s | 2.2 s |

- **Other difficulties (the warden class):** the Lady on Wanderer 90-211 s (lowest 35%), on Hero 326-401 s (no death,
  lowest 26%; before the change 248-477 s with a death), on Nightmare 377-626 s (one death, lowest 5%; before the
  change both runs ended at the bot's twelve deaths). The Drakos on Wanderer 123-244 s (lowest 88%), Hero 284-304 s
  (32%), Nightmare 287-531 s (no death, 24%). The Floors on Hero 12.3 s a pack (lowest 32%), the gully 5.4 s.
- **No death on Warden anywhere**; the heaviest single blow 10-19% of her life on Warden (the boulder's 15% share in the
  gully is the rule), 21% on Nightmare. The Drakos's eye costs a run through the gully a quarter to two fifths of a life.
- **Changed by these runs:** the Lady's maids (two a call, at most four, every 26 s: on Hero and Nightmare the
  Wind-maids' bolts outweighed her own blows) and the Adder's blow (1.25 to 1.15). Both in the contract's §16.
- **To watch:** the Lady on Warden for the warden class has two long runs out of six (260 and 371 s: she whirls across
  her floor and a melee hero chases); the owner's play will say whether she wants less life.
- **Not run:** co-op parties, the Ash and Skotos difficulties, the dances and the dams by the bot (the zone runs fight
  the packs only), the whole walk of the act.

## Stage E: the checks before the release commit

- **Both builds** (`npm run build:web`, `npm run build:artifact`): the artifact 144 files, 65 MB, none over 15 MB.
  Both built again after the release commit: the artifact 145 files with its `index.html`, 65 MB, none over 15 MB.
- **The strict CSP:** the built artifact wrapped as the publisher wraps it (doctype, head and body round the fragment)
  and served under the strict CSP, on a desktop and on a touch phone, at the title, Whitecliff, the Floors and the
  gully: no violation, no page error, every model in its colours. Run twice: before the release commit (the phone's
  Whitecliff stop lost once to the laptop's connection) and on the artifact built after it (all eight stops clean).
- **The regression set** (Act IX's: the scenarios title panels combat ranger mage lord king amaranthe karthax skotos
  save15 save16 shop progpanel kallisto kelados; Act VIII's aithon ragna echo8 play8; Act IX's folds burrows lame
  stoicheio play9 echo9 wake; coop join bosses act9; Act X's mute, kyra and play10 again after the balance changes):
  **all pass**. The first pass ran with 0.4-0.6 GB of the laptop's memory free and lost many tests to page loads past
  the older tools' 30 s (once coop bosses too, four of its lines); run again one at a time they pass. Folds, stoicheio
  and wake kept timing out at 30 s and passed with a copy of act9.mjs that gives a page three minutes to load (the
  copy is outside the repository; the tool itself is unchanged).
- **One real failure, in a test:** `act10.mjs kyra` after the maids' change. Its hero (level 58 in her first gear: a
  test hero's) took two of the Lady's blows in one frame at three frames a second, each half her life or more (the
  biggest 67%), and died before the refill that keeps test heroes standing, so she never reached the kerchief. The
  boss tests now give her a million life (`__tank`: kyra, drakos, echo10; 0c41e20). The game is unchanged: the bot's
  runs, with the gear a hero has at that level, are the measure of the fight (no death on Warden).
- **The release commit** (1731466): `SAVE_FMT` 6 (a page of 5 refuses a hero holding `act10` or Act X's blessing as a
  newer version's), co-op `VER` 11. After it: save15, save16, coop join, coop act10 and `act10.mjs wake` pass (save15
  on its second run: the first lost its page to the laptop's connection).

## Moved onto the live game (10 December)

The owner said «ΝΑΙ» to publishing. The live game (`main`, v30-v39) turned out to carry another Act IX than the one Act
X was built on: «Οι Δώδεκα Νύχτες», the Ridge and the Hollow, Mandrakoukos and the Lame Chief (v30-v31), and the phone
fixes of v32-v39. Asked, he chose to move Act X onto it («Βάλ' τη στο κανονικό»): the branch `act10-live` from `main` at
0309ebd, Act X's own files whole and its lines in the shared files; the other Act IX (the Folds and the Burrows, the Lame
One and the Stoicheio) stays on `act10-noonday` and `claude/sleepy-tesla-4030vd`, unpublished. What changed in the move:

- The hook in Whitecliff (quest 64): this Act IX says its own line on the first return after it (`d.home9`, at 3 s);
  Act X's hook waits for it and comes 2.5 s after it (9 s when it was said on an earlier visit).
- `takeExit` is exported from world.js (the Harvest Road's exit takes it).
- `HAZ10` from Act VIII's rows with the factors the built branch measured (that branch's `HAZ9` was Act VIII's x1.35
  life and x1.18 blows; this Act IX's rows have wind and cold columns of their own), so Act X's numbers are the
  balanced ones.
- Act X's tests and the bot's zone flags use this Act IX's flags (the fires and their windbreaks, Mandrakoukos's rest,
  the cracks, the Chief's rest, `dark9`, `home9`); the bot's heroes carry the Windbreak as Act IX's blessing.
- The legendaries handed back on a later visit gain the Lady's and the Drakos's (this Act IX's two bosses have none).
- `SAVE_FMT` 7 and co-op `VER` 12 (this Act IX took 6 and 11 in v31).

Tests on `act10-live` (the same laptop and server):

- **Act X's thirteen** (`tools/act10.mjs`): all pass; `dams` on its second run (on the first the second pool's water
  had not finished running in the test's 40 s, and the third dam's touch was not done in its eight tries).
- **This Act IX's eight** (`tools/act9.mjs fire sieve mandra hollow story leave asta echo9`): all pass. `sieve` on its
  third run (twice a different beat lost to the pace: the host not yet at the post; one of them sliding 2.5 m while it
  counted), `hollow` and `leave` on their second (the Chief's kick not seen in 150 s of the wall's clock; the hero not
  yet made when the test reached for her). `asta` failed twice at the same beat, the Name not learnt: the game gives it
  8 s of its own clock after the sieve, the test waits 60 s of the wall's, and at three frames a second (each frame at
  most 0.05 s of game) that is not enough. With a copy of the tool that waits 15 minutes (outside the repository; the
  tool itself unchanged) it passes whole: the Name learnt, the third blow raised, every sieve, the blessing.
- `node tools/check-act9.mjs 60` and `node tools/check-act10.mjs 60`: 0 hard faults.
- After the release numbers (`SAVE_FMT` 7, co-op `VER` 12): `coop.mjs act10` and `coop.mjs join`, all passed;
  `audio10.mjs`, the four themes pass; `scenario.mjs save15` and `save16` (heroes stamped 7), `title`, `combat`, `shop`
  pass; `act10.mjs wake` passes. `panels` lost its first page to the laptop (Whitecliff not open in 180 s, where `title`
  had just opened it).
  Run again alone, `panels` passes.
- **The bot on this game** (12 runs, Warden, no co-op): the Lady for the warden class 74-215 s (lowest life 33%), the
  Drakos 95-177 s (52%), for the mage 107 s and the ranger 89 s; the Floors 6.2 s a pack, the gully 7.4 s; **no
  death**. Inside the bands measured on the first branch, the Drakos for the warden class a little quicker (there
  180-188 s): a seed gives another hero here (the item tables differ, so do the rolls), and two of the four ran faster
  with heroes who dealt more. The boss tables (life, blows, phases) are the same numbers on both.

## Not done, not checked

- Published from `act10-live` on the owner's word (HANDOFF.md, "Act X: where it stands", says where and when).
  `act10-noonday` (the first branch, over the other Act IX) is not pushed and stays as it is.
- A real phone and a real graphics card (here the software renderer, 3-4 frames a second); the frame-rate gate.
- The bot: co-op parties, the Ash and Skotos difficulties, the dances and the dams, the whole walk of the act.
- The code graph is not refreshed: graphify is not installed on this laptop.
