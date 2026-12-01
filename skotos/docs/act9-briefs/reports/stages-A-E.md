# Act IX «Οι Δώδεκα Νύχτες»: what was built (1 December, one session)

The owner chose the Twelve Nights («1») and asked for the design, the contract and every stage without stopping to ask.
One session on his Windows laptop, no sub-agents. Branch `claude/sleepy-tesla-4030vd` (restarted from `main` at 415edc0).
**Not on `main`, not in the artifact:** publishing waits for his word.

## Built

- **The design and the contract**: `docs/act9-design.md`, `docs/act9-contract.md` (its §16 lists where the build differs
  from its first lines).
- **Stage A, the ground.** `src/world/gen9.js`: `genFolds` (112 x 184: the Shepherds' Camp with Halda, the path, twelve
  huts, three of them great with a yard and three holes, nine small with one; six or seven empty sheepfolds; about 28
  holes and 20 sacks of seed; pines and rocks on the rims; the Great Fold, a ring of wall with two gaps and three roosters
  on posts, two holes and two torches; the Great Hole south of it, reached only through the Fold) and `genBurrows`
  (96 x 176: the Hole's Foot, three caves each with a crack of light, a coil across each passage out on rows no cave
  reaches, the Great Crack's cave with three side cracks; straw beds, heaps of stolen things, sacks).
  `src/world/build9.js`: build7's huts with snow on the roof and a doorway that glows once the fire is awake, banked
  lookout hearths with a cover stone, roosters (on a great hut's ridge, on a post by a small one, on the Fold's posts), the
  Fold's wall with snow on its cope, holes, the Great Hole with warm light rising, torches; the cracks (a jagged strip of
  white-gold light, a soft glow, a rim of dark stones, Halda's lid hidden until laid), the coils (a thick stone-grey tube
  that sinks into the floor), beds and heaps. `ground9` (the rime pack's snow, warm-tinted; the deep pack's cave stone),
  `ATMOS.folds/foldsFight/foldsDawn/burrows/burrowsDark/burrowsFight`, ambients `folds`, `burrows`, `burrowsDark`.
  The Shepherds' Path out of Whitecliff's south-west (gen.js, cut last with no draws, a signpost and a lamp; its exit there
  from quest 56). `tools/check-act9.mjs`.
- **Stage B, the foes and the mechanics** (`data.js`, `ai.js`, `src/game/world9.js`): seven foes on shipped bodies (the
  καλικάντζαρος, the Slinger, the Sootface, the Pilferer who steals gold and runs for a hole, the Wolfkin, the Shag on the
  troll, the Creeper on the deep worm), eight packs, `HAZ9`. **Hold till the Crow** (a great hearth woken starts a raid of
  40 s on Warden from its holes; a foe at the hearth 2 s snuffs it; at the end the rooster crows and every καλικάντζαρος
  within 30 m runs for its hole and goes under). **The Seeds** (a burst sack: every counter in 5 m sits and counts 4 s,
  hit x1.3, «ένα», «δύο» over it; the Lame One 1.5 s). **The Lids** (a crack lidded by hand: the cave dark, its
  καλικάντζαροι asleep where they stand, woken by a blow, a loud thing near or a hero close; the coil sinks and its way
  opens). The καλικάντζαροι shun an open crack's light.
- **Stage C, the bosses** (`ai.js LAME, STOICHEIO`): the Lame One (the troll's body, black, Halda's hammer; the limp, the
  Hammer, the Hop, Soot, the Snuff, the Chimneys; roosters at 66% and 33%, their crow makes him cower; at 5% the third
  rooster and the dawn: he runs and drops into the Great Hole) and the Stoicheio (the deep worm at 2.6; Bite, Tail, Venom,
  the Rise, the Coil with one opening, its Brood; side cracks lidded by hand slow it; at 5% the Great Crack is bare and,
  lidded by hand, it sleeps). Their echoes after the act. Co-op protocol 10's fields (`o.c9`), a guest's touch on a
  hearth, a crack, a rooster, a side crack or the Great Crack done on the host.
- **Stage D, the story and the rest** (`story.js` last block, `text9.js`): quests 56-63 from the hook (the first snow,
  Halda's tools gone) to Halda's hammer at home; lines at each crow and each lid; the end (the host home in the dark, the
  Lame One asleep counting); the act's panel, the title's subtitle `game.sub9`. The blessing `BOONS[9]` (the Log, the
  Crow, the Dark Hole), x1.25 with the Twelve Fires. The two legendaries (the Sieve, Scaleskin) and what they do. Four
  themes (`folds`, `burrows`, `lame`, `stoicheio`) and two sounds (`crow`, `seedSpill`).

## Tests (all on the owner's laptop, the dev server with no hot reload on port 5321)

`tools/act9.mjs` with `&sim=6` (see the contract's §16): `folds`, `burrows`, `road`, `raid`, `seeds`, `lids`, `lame`,
`stoicheio`, `play9` (the whole act with its story, 14 beats, from the hook to Halda's hammer), `echo9`, `twelve`: **all
pass**. `node tools/check-act9.mjs 300`: 300 layouts of each zone, 0 hard faults. `tools/audio9.mjs`: pass. `node
tools/coop.mjs act9`: pass. `check-act8.mjs 60`: still 0 faults (gen.js's town lane changes no other layout).

## Balance (the bot, Warden difficulty, three runs a cell)

Three passes, 90 runs (`docs/act9-briefs/balance/plan1-3.json`, `runs1-3.jsonl`): level 55 at the Folds and the Lame
One, 57 at the Burrows and the Stoicheio, Mastery 6 / 8, gear four levels behind, every earlier boss's legendary, no
Names. A boss run ends at its rest; the bot wakes a ready rooster 6 s after it is ready, lids a side crack every 25 s and
the Great Crack 6 s after the Stoicheio's floor.

- **Pass 1** (the contract's first numbers): the Lame One far too gentle (lowest life 73-91%), the Stoicheio right
  (35-80%) but one blow at 20%; the zones light (packs 1.4-1.7 s for the ranged classes, lowest life near 90%), as Act
  VIII's were.
- **Pass 2** (the Lame One's blows 2.2 → 2.7, the Coil x1.6 → x1.45, `HAZ9` life x1.35 and blows x1.25 over Act VIII):
  the Lame One too hard (the mage down to 4%, a blow of 22%), a warden at 21% in the Folds.
- **Pass 3, what stands** (the Lame One's blows 2.5 and his Hop x1.35 → x1.25, the Rise x1.4 → x1.3, `HAZ9` blows x1.18):

| where | warden | ranger | mage |
|---|---|---|---|
| the Lame One | 155 s, lowest 34% | 97 s, lowest 73% | 114 s, lowest 38% |
| the Stoicheio | 210 s, lowest 78% (worst 35%) | 133 s, 85% | 141 s, 81% (worst 32%) |
| a pack in the Folds | 9.4 s, lowest 75% | 2.0 s, 95% | 2.1 s, 84% |
| a pack in the Burrows (pass 2) | 5.3 s, 87% | 3.4 s, 88% | 1.9 s, 79% |

No death in any run on Warden. The biggest single blow: 17% at the Lame One, 18-21% at the Stoicheio (one mage run at
21%: the rule is "never over 20%", so the Stoicheio's Venom or Rise may want a last trim). The ranged classes still clear
the zones' packs in about 2 s (Act VIII's were 1-3 s): under Act VII's 8-14 s band, the same open item as Act VIII's.
**Not run:** the other five difficulties, co-op parties, the raids (the bot fights packs and bosses, not a raid).

## The same evening, after the owner's «συνέχισε» («ό,τι προτείνεις αυτό να κάνεις»)

- **The Stoicheio's Bite and Tail** x1.15 / x1.2 → x1.05 / x1.05 (the 21% blow of pass 3 came from them).
- **The other difficulties** (`runs4.jsonl`, `runs5.jsonl`). Hero (level 55/57, Mastery 6/8): the Lame One 159-277 s,
  the Stoicheio 112-276 s, lowest life 20-58%, no death; a pack in the Folds 9.7 s for the warden, 1.5-2.7 s for the
  ranged. Wanderer (level 52/54, no Mastery): a mage took a blow of 27% of her life at the Stoicheio, so the two bosses'
  blows are x0.75 on Wanderer (`BOSS9_DMG`, actors.js); after it: the Lame One 62-122 s, the Stoicheio 86-217 s, lowest
  life 80-87%, the biggest blow 15%. Nightmare (one run a cell, level 55/57 with Mastery 14, `runs6.jsonl`): every
  boss laid to rest, 5.5-15 minutes; the ranger died 10 times at the Lame One, the warden 5 at the Stoicheio (891 s, near
  the bot's 900 s limit); the biggest blow 34%. Like Act VIII's campaign, this says the profile is under-levelled there, as
  a player who has really reached Nightmare has far more Mastery; no number was changed for it. Not run: Ash, Skotos.
- **The Sootface** now snuffs a raid's hearth from 6 m in sight, half as fast as one at the hearth (the contract said
  so; it did nothing before).
- **The raid reads better:** a ring round the hearth, warm gold while it holds and red as they snuff it; a word the first
  time one is at the hearth («Σβήνουν τη φωτιά!»); the seconds to the crow every five (and the last three). A guest sees
  the ring too.
- **The twelve keepers:** a hut whose fire she held has a shepherd at its hearth on her next visit (a boot villager), who
  says which night of the twelve is theirs (six lines). Halda at the Shepherds' Camp has her own word while the act lasts.
- **The look:** the coils are a serpent's body now (thinner to both ends, which go into the floor, dark diamond scales,
  a pale belly); the Stoicheio at rest sinks into the floor round the Great Crack instead of standing; the Lame One runs
  to the Great Hole on his own legs (his rest clip `hit`, his run animated). The Folds' snow whiter (it read as sand by the
  hero's warm light).

## Before 17:00 («συνέχισε μη σταματάς, μέχρι τις 5»)

- **Continue in the act's zones** (`act9.mjs wake`, new): a save in the Folds and in the Burrows writes where she stands,
  and Continue (its button names the zone) wakes her there with what she did kept: passes. (A hero above level 50 is
  refused as a newer version's: the tests' heroes for it are level 50.)
- **A rough weight check** (not `perf7`: one sample each, the software renderer, 960 x 540, no packs; frames a second):
  q0 the Field of Ash 1.0 (still loading its pack, likely), the Folds 3.3, the Burrows 5.8; q1 the Field 2.5, the Folds
  2.5, the Burrows 3.8. The Folds about as heavy as the Field, the Burrows lighter. The real gate (`perf7`'s method, many
  cycles, alone) was not run.
- **A party of two** (the bot's `--coop 2`, one run a cell, Warden, `runs7-coop2.jsonl`): the Lame One 78-168 s, the
  Stoicheio 97-172 s, no death, lowest life 60-92%: the co-op scaling holds for the act's bosses.

## Not done, known

- **The owner has not seen it.** Every check is a test's or the bot's; nothing was played by hand.
- The look was checked in the tests' pictures only (on SwiftShader, at q0 and q1): the night is darker and warmer than
  the first try, the καλικάντζαροι read black with a warm rim, the Burrows gold then dark. No phone.
- No store pictures, no Greek reading by the owner of the act's lines.
- The coils are a stone-grey tube, not a modelled serpent; the Stoicheio is the deep worm's body, grown.
- The format bumps (`SAVE_FMT` 5, co-op `VER` 10) are in the last commit of this session, so the branch is ready to
  publish; nothing is published.
