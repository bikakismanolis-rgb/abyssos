# v26: the warden's damage and the bosses of the three top difficulties (30 November)

The owner's word after the Act VIII campaign («Διόρθωσε δυσκολία και ανέβασέ τα»). Three numbers changed, nothing else.
All runs: `tools/balance-act.mjs`, Act VIII's two bosses and zones, on the owner's laptop (so compare with the rows
below, not with the 24 November campaign, run on another machine). Runs: `docs/act8-briefs/balance/v26/` (W: the warden
at 1.4; B: the old warden, same machine; R: ranger and mage, same machine; K: the warden at 1.6; N: the top difficulties
before; N2, N3: after each step). Sum any of them with `node docs/act8-briefs/balance/sum.mjs <file>`.

## 1. The warden class: damage x1.6 (`CLASSES.warden.dmg`, stats.js `dmgMult`)

For the whole game, every difficulty. Medians, seconds to the boss's rest (level 52, Mastery 6 / 10):

| | old | x1.4 | x1.6 | ranger | mage |
|---|---|---|---|---|---|
| Aithon, Warden | 219 | 177 | 151 | 112 | 74 |
| Ragna, Warden | 326 | 195 | 175 | 101 | 94 |
| Aithon, Hero | 658 | 440 | 343 | 161 | 166 |
| Ragna, Hero | 691 | 452 | 338 | 266 | 168 |

A pack in the House on Hero: 22.5 s before (the campaign), 9.4 s at x1.4. At x1.6 no warden run at Warden or Hero had
a death (at x1.4, three of six at Ragna on Hero). She is still the slowest and the toughest. Acts I-VII were not
measured again: she is faster there too, by the same factor.

## 2. Bosses from Nightmare up: `DIFFS[d].bossHp`, `bossDmg` (actors.js spawnMonster)

A boss's life uses `bossHp` in `hp`'s place and its blows are x `bossDmg`; packs keep the difficulty's numbers.

| | life (was) | blows |
|---|---|---|
| Nightmare | 3.0 (3.6) | x0.9 |
| Ash | 4.5 (7) | x0.75 |
| Skotos | 6.0 (11) | x0.7 |

The profile: level 52, Mastery 40 / 70 / 100 (the campaign's 6-10 was not a hero who has reached these), no Names,
three runs a cell. Medians s (deaths in the three runs; runs not laid to rest in 900 s):

| | before | after |
|---|---|---|
| Aithon, Nightmare, warden / ranger / mage | 661 / 454 / 312 (0 deaths) | 503 / 416 / 208 (0) |
| Ragna, Nightmare | 613 (4) / 261 (4) / 422 (8) | 286 (12, one run) / 279 (0) / 259 (4) |
| Aithon, Ash | 900 (3 not rested) / 481 / 531 (7) | 350 (0) / 309 (0) / 349 (2) |
| Ragna, Ash | 781 (24) / 758 (8) / 457 (20) | 677 (34) / 474 (17) / 362 (18) |
| Aithon, Skotos | (one run: 598, 12 deaths) | 373 (1) / 637 (12) / 438 (11) |
| Ragna, Skotos | (one run: 477, 12 deaths) | 592 (36) / 491 (36) / 528 (26) |

**Known, not mended: Ragna on Ash and Skotos still kills the bot in nearly every run.** Her harm there is many small
blows (her fire, her bolts, the areas: 100-400 hits a fight), not one heavy one, so `bossDmg` moved it little. It
wants a look at her own rules on those two difficulties (the shutters' pace, the fire's tick), with the owner's word,
not a third cut of the table. The bot has no Names and gets up where it fell; a player starts the fight again.

Not measured: Acts I-VII's bosses on the three top difficulties (they take the same factors), co-op, the zones.

## 3. v27, the same day: Ragna's own blows on Ash and Skotos (`RAGNA_DMG`, actors.js spawnMonster)

The owner: «πάμε στα επόμενα». With the table above she took twice Aithon's toll of life a minute (300-900 hits a
fight against his 50-120), so her blows are x0.6 on Ash and x0.55 on Skotos, on top of `bossDmg`; nothing below Ash
and none of her rules changed. Runs N4 (three a cell), deaths in the nine runs: Ash 69 -> 29, Skotos 98 -> 66.
Medians s: Ash 664 / 278 / 452 (warden / ranger / mage), Skotos 679 / 546 / 576.
**Still open:** the warden class on Skotos has no death for the first 6-8 minutes and then dies over and over at the
floor (her last twentieth, by the Flame; the bot stops at 12 deaths). Likely the fight's length (potions spent before
the end), not her blows: not confirmed. Left for the owner's play before another change.
Tests after it: `act8.mjs ragna echo8 play8`, `coop.mjs act8`, `scenario.mjs combat`: pass; both builds; the strict CSP
check, desktop and phone: clean.

## 4. v28, the same day: Ragna's students take the bosses' numbers (ai.js RAGNA `rollcall`)

The owner: «φτιάξε τα αυτά» (the warden at Ragna on Skotos, the deaths on Ash). **Section 3's reading was wrong:** the
deaths do not come at her floor. On Skotos the warden had no death in her first phase and died from the moment the
second began, the Roll-call. And the bot's `src` names the nearest foe at work, not the one whose blow it was: the rows
"ragna @projectiles updateProjs" and "ragna @projectiles updateAreas" (most of the fight's harm) are her students'
arrows and their fire. The students were spawned as a pack's creatures: full `DIFFS.hp` and `dmg` (x11 and x5.4 on
Skotos, and `HAZ8`'s on top), none of the bosses' factors, up to four of them standing.
Now a student she calls takes `bossHp` in `hp`'s place, `bossDmg`, and `RAGNA_DMG` (so: from Nightmare up). The same
creatures in the House's halls are untouched.
Runs N5 (three a cell). Deaths in the nine runs: Ash 29 -> 4 (warden 0, ranger 0, mage 4 in one run), Skotos 66 -> 35
(warden 17, ranger 1, mage 17), Nightmare 12 (was 16 at v26).
**Times at Ragna are noise at three runs a cell for the warden class:** the same three Nightmare jobs gave 527 / 630 /
620 s with the change (N6) and 191 / 243 / 666 s without it (N7). So nothing is claimed of her times here.
**Still open:** the warden class on Skotos did not lay her to rest in 900 s in any of three runs (17-28% of her life
left, 2-8 deaths each). Whether that is the bot or the class wants more runs a cell (six at least) and a look at
whether the bot fights her in the daylight pools as a player would.
Tests: `act8.mjs ragna echo8 play8`, `coop.mjs act8`: pass; both builds; the strict CSP check, desktop and phone: clean.

## 5. v29, the same evening: Ragna's life on Skotos (`RAGNA_HP`), and the daylight in the bot

The owner asked for the long count. Runs S (12 warden runs on Skotos, 6 of the ranger, the mage and the warden on Ash),
L (the same with the bot fighting her in the daylight pools, `job.sun`) and H (Skotos after the change).

| Ragna, Skotos | S (v28) | L (v28, the bot in the light) | H (v29) |
|---|---|---|---|
| warden: median s; not rested in 900 s | 830; 6 of 12 | 836; 5 of 12 | 772; 4 of 12 |
| ranger | 483 | 582 | 436 |
| mage | 426 | 561 | 359 |

- **The daylight (`job.sun`):** the bot walked about 300 s of a fight to the pools and she stood in daylight about 100 s of
  800: no gain, so it stays an option of the bot, off by default.
- **v29:** her life x0.8 on Skotos only (`RAGNA_HP`). The warden class gained less than the ranged: even in her first phase
  (no students yet) it takes two to three times the mage's time, and it spends 90-230 s of a fight out of her telegraphs
  (the mage 35-75). That is how she fights a melee hero (the Rule's 24 m line and push, the rings, the Rod), not a number.
  Deaths are few now (the warden: none in six runs of twelve). 900 s is the bot's limit, not the game's.
- **Left for the owner:** if the warden's 13-16 minutes at her on Skotos is too long, the lever is one of her moves
  against a hero at her side (the Rod's cadence, the Rule's push), not her life again.
Tests: `act8.mjs ragna echo8 play8`, `coop.mjs act8`: pass; both builds; the strict CSP check, desktop and phone: clean.

## 6. 1 December: the warden at every boss of Acts I-VII on Ash and Skotos (no change)

`balance/v26/mkA.mjs`, `runs-A.jsonl`: the warden, level 52, Mastery 70 on Ash and 100 on Skotos, two runs a boss and
difficulty; the mage once on Skotos to compare. Seconds to rest / deaths:

| Boss | Warden, Ash | Warden, Skotos | Mage, Skotos |
|---|---|---|---|
| weaver | 29 / 41 (0, 0) | 42 / 63 (1, 1) | 38 (2) |
| barrowLord | 46 / 113 (0, 0) | 44 / 86 (0, 1) | 67 (4) |
| stonewarden | 60 / 50 (0, 0) | 64 / 63 (0, 0) | 32 (1) |
| moltenKing | 106 / 42 (2, 1) | 143 / 178 (3, 4) | 28 (1) |
| silverhorn | 43 / 74 (0, 0) | 68 / 97 (0, 0) | 39 (1) |
| amaranthe | 91 / 97 (0, 0) | 122 / 92 (1, 0) | 72 (3) |
| ivar | 66 / 67 (0, 0) | 79 / 64 (1, 0) | 35 (0) |
| karthax | 51 / 57 (0, 0) | 76 / 114 (1, 2) | 47 (0) |
| tower | 150 / 87 (0, 0) | 135 / 131 (0, 0) | 88 (0) |
| skotos | 308 / 275 (0, 0) | 321 / 632 (0, 0) | 243 (0) |
| ketos | 149 / 149 (0, 0) | 174 / 166 (0, 0) | 239 (1) |
| shade | 313 / 252 (0, 1) | 457 / 275 (1, 0) | 300 (1) |
| kallisto | 491 / 632 (0, 0) | 292 / 685 (0, 0) | 358 (0) |
| kelados | 763 / 322 (0, 0) | 269 / 825 (0, 0) | 492 (3) |

Every boss laid to rest, deaths few (the Molten King's 3-4 on Skotos the most). Act VII's two are the longest
(4.5-14 minutes, noisy), but long for the mage too: the size of those fights on the top difficulties, not the warden.
Ragna (section 5) stays the one fight where the warden falls far behind the other classes. Nothing changed.
