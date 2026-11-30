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
