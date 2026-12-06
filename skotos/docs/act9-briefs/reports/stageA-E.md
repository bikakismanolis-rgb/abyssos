# Act IX, stages A to E: what was built, what was checked, what is owed (6 December)

On the owner's word of 6 December («δες πού βρισκόμαστε στο Σκότος και προχώρησε»). The plan is `docs/act9-design.md`;
the five decisions that are his, each with the default that is built, are `docs/act9-briefs/owner-questions-el.md`.
Everything is on the branch `ccr-0ee96e45-njhdvv`. Nothing is published: `main` and the artifact are still v29.

## What is in the game

- **The way in**: the Ridge Path out of Whitecliff's north side, there once Act VIII is done. The hook plays in the
  village (quest 56).
- **Zone 1, the Ridge of Fires** (`ridge`, level 52; `gen9.js` `genRidge`, 104 x 196): night, snow, an aurora. The
  Keepers' Hut (Halda, a waypoint), the beacon road up the spine, three peak fires, four sieve posts, cover boulders,
  the terrace of the High Fire, the hole.
- **The North Wind**: Act V's gust clock (40 s: a warning at 29, the gust 32 to 40) with a heading (it blows west).
  In a gust, out of the lee: the Cold rises (Act V's meter), the hero drifts downwind (`HAZ9.drift`, 1.0 to 2.1 m/s by
  difficulty; never during a dodge, a skill or a touch; a wall stops it), the host's small ones are blown about, a shot
  carries 30% faster downwind and as much slower upwind, an unwalled fire's ring is pressed to 2.2 m. The lee: a rock or
  a raised windbreak within 2.7 m upwind, or a fire's warm ring.
- **Keep the fire**: a peak fire is lit by hand (1 s; a warm ring of 5 m, the place she wakes), then its windbreak is
  raised by hand (2 s; three cells east of the hearth close, the ring is 7 m and no gust presses it). Walled, the Call
  is made at it. Flags `fire9_1..3`, `break9_1..3`.
- **The Sieve**: a sieve hung on a post (once a post a visit) makes every kallikantzaros within 12 m stop, turn to it
  and count aloud («1… 2… 1…») for `HAZ9.sieve` seconds (10 on Wanderer to 6 on Skotos). A blow does not break the
  count. A boss counts to three and for a third of the time.
- **The host**: five kinds on bodies the game already loads. Kallikantzaros Snuffer, Marksman (the aimed bolt),
  Ash-Mother (heals), North-Wind Wolf (the long pounce), Pagano (a troll). Six pack tables.
- **Mandrakoukos** (`mandra`, the boot troll, spared): asleep until the three fires are kept. The club, a sweep, thrown
  snow that carries Cold, the host called from his second phase. The High Fire at the terrace's centre is lit by hand
  in the fight: it is warm, it draws him off the hero, every blow tells x1.4 on him while it burns, and he stamps it
  out (6 m, 1.5 s); it can be lit again after 6 s. Beaten, he sits down and the High Fire burns for good.
- **Zone 2, the Hollow** (`hollow`, level 55; `genHollow`, 96 x 184): warm light coming up through cracks in the
  floor. Three caverns, each with a crack that is covered by hand (1.5 s, a blow breaks it; flags `crack1..3`):
  the cavern goes dark while she stands in it, and its people who are not fighting lie down and sleep (a step within
  3 m, a blow or a loud noise wakes one; woken, it stays up).
- **The Lame Chief** (`chief`, the boot goblin at x2.3, spared): asleep until the three caverns are dark. He counts
  to three (three rings where she stands, the third the widest), the Saw (a line), a lame hop, the crutch, the host
  from his second phase. The Sawpit's four small cracks are his light: each one covered by hand slows him and his
  moves and makes blows tell more (to x0.7 speed and x1.35 with all four); from his second phase he hops to a covered
  one and kicks its lid off. Blows do not take him below a twentieth of his life: there the great crack is covered
  by hand (2 s) and he sits down.
- **The ending**: at the nest under the great root the hero covers her own Cradle (3 s). The Hollow is all dark for
  16 s, the five small ones lie down one by one, four lines are read, the act's panel opens while it is still dark.
  Nobody is killed in the act.
- **The story**: quests 56 to 63, the hook, Halda at the hut, a line at each fire and each crack, both bosses' lines,
  the ending, a line in the village afterwards. Greek first, then English (`src/i18n/text9.js`, 91 keys).
- **Music**: four themes written for the act (`ridge`, `hollow`, `mandra`, `chief`). The ambient sounds are borrowed
  (the Farthest Light's wind on the Ridge, the crypt's under the roots).
- **Co-op**: the hero's `act9` travels in the world state; a guest's hand on a fire, a sieve or a crack goes through
  the host (`USE_DONE`); a guest's page follows the host's fires and cracks (`act9Presence`).

## What was checked, and how

| check | result |
|---|---|
| `node tools/check-act9.mjs 400` (both layouts: every spot reachable, counts) | 400 layouts, 0 hard faults |
| `tools/act9.mjs fire` (lit, walled, guttering, the drift, the lee, a later visit) | pass, 8 beats |
| `tools/act9.mjs sieve` (the count, standing still, the post spent) | pass, 5 beats |
| `tools/act9.mjs mandra` (asleep till the fires are kept, the High Fire, the stamp, the rest) | pass, 7 beats |
| `tools/act9.mjs hollow` (a crack, the dark, the sleepers, the Chief's pits, the kick, the floor, the Cradle) | pass, 10 beats |
| `tools/act9.mjs story` (the whole act from the hook in Whitecliff to the panel, quests 55 to 63) | pass, 11 beats |
| pictures of both zones (`tools/act9.mjs look`) | looked at: night on the Ridge, warm earth in the Hollow |
| older acts: `scenario.mjs combat, ranger, ending, holes, skotos, coast`; `act8.mjs play8, ragna` | all pass |
| `npm run build` and `npm run build:artifact` | both build |
| the artifact build under the strict CSP, both new zones, a desktop and a phone context (Pixel 7) | no CSP violation, no page error, the zones load and the clock runs |

## Balance: a first pass only

`tools/balance-act.mjs` knows `ridge`, `hollow`, `mandra`, `chief`. The plan is small (`docs/act9-briefs/balance/`):
three classes, Wanderer, Warden and Hero, two runs a cell, level 55 (52 on Wanderer), Mastery 10 to 14.

- First runs (`runs-first.jsonl`): the host's packs fell in 1.2 s (ranger, mage) to 4 s (warden) and took a twentieth
  of her life. Changed: `HAZ9` life x1.5 and blows x1.2 over Act VIII's row; Mandrakoukos's life 2000 to 1650 (the
  warden took over six minutes at him on Hero).
- After (`runs.jsonl`, zones and Mandrakoukos): a pack 1.3 to 3.6 s for the ranger and the mage, 3 to 8 s for the
  warden; lowest life mostly above 70%; no death in 54 runs. Mandrakoukos: about 1 minute on Wanderer, 1 to 2 on
  Warden, 2.5 to 6 on Hero. The Lame Chief (first runs, not changed): 1 to 2.5 minutes on Wanderer, 1.5 to 3 on
  Warden, 2 to 4.5 on Hero. No death at either.
- The bot lights the High Fire when it stands by the cold hearth and covers a pit it stands by; it does not use the
  sieve, the lee or the windbreaks.

## After the release (v31, 6 December)

Built on the owner's word, and tested (`tools/act9.mjs leave`, `asta`, `echo9`: 3, 7 and 9 beats pass): Mandrakoukos
walks down the hole; the ninth Name (Asta); the act's blessing; the two echoes. The list below is as it stood at v30;
of it, first-fall legendaries and the act's own ambient sound are still not built.

## Not built

- The ninth Name (the plan's stretch).
- A blessing, echoes of the two bosses, first-fall legendaries (the plan lists them as later, as Act VIII's were).
- Ambient sound of the act's own.
- Mandrakoukos does not walk down the hole: he sits by the fire and stays there.

## Not checked

- **A person has not played it.** Every check above is a script or a bot. How the wind feels on a phone, whether the
  sieve is fun, whether the ending lands: the owner's to judge.
- Nightmare, Ash and Skotos: no balance run. Two runs a cell elsewhere is a first look, not a measurement.
- Co-op in Act IX: the code paths are written after Act VIII's; no two-page run was made.
- A phone: both zones open in a phone-sized touch context under the strict CSP; nothing was played there by touch, and
  no frame time was measured.
- The older acts' other scenarios (about a hundred): eight were run, the ones nearest to what changed.
- The release steps: `SAVE_FMT` and co-op `VER` are not bumped (the release commit's), nothing is published.
