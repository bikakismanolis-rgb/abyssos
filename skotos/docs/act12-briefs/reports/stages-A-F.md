# Act XII «Τα Κουδούνια»: what was built (28 December, one session)

The owner asked to go on with the game («μπορείς σε παρακαλώ να συνεχίσεις με το σκότος;»), with v42 live and its fix list
closed. Of the ideas kept on 14 December (the Gorgona, the Bells) the Bells was taken, with the rule of the house: build it
whole without stopping to ask, say at the end what was done. One session in the cloud, on `claude/hopeful-shannon-0w9oy8`
from `main` (eddc987, v42). Published as v43 the same day on his word (the artifact; `docs/HANDOFF.md`).

## Built

- **The design and the contract**: `docs/act12-design.md`, `docs/act12-contract.md` (its §15 lists where the build differs).
  The Gorgona is still kept. Nothing was downloaded: every new body and prop is code, or a body the game already ships.
- **What the act is**: quests 80-87, the end of winter, daybreak. Whitecliff under snow at midday, asleep. Halda's belt of
  bells; the Almond Path out of Whitecliff's east to **the Almond Terraces** (`almonds`, level 70, first light): Morfo, the
  mask, three sleeping fields, five of the Nine Sleepyheads, the Dancing Ground with **the Bear** (`arkouda`, spared: the drum
  at 66%, the mirror at 33%, the mask taken off by hand at his floor; under it Argyris). Up to **Winterfold** (`winterfold`,
  level 73, the blue hour): sheep breathing under the snow, laden firs, three heralds asleep in their folds (the swallows, the
  bees, the South Wind), four Sleepyheads, the Yard with **Old Winter** (`cheimonas`, spared: two almond trees rung open at 66%
  and 33%, a flowering branch put in his hand at his floor as the sun comes up). The Bells: every dodge rings them. The Mask:
  worn, the mummers take her for one of theirs. Drowsiness. Nobody dies. After: spring in both zones, two echoes, two
  legendaries (Argyris's Bells, Winter's Cloak), the act's blessing, the Nine Sleepyheads (x1.25).
- **Where**: `src/world/gen12.js`, `src/world/build12.js`, `src/game/world12.js`, `src/game/drowse12.js`, `src/i18n/text12.js`,
  `src/ui/goals.js`; the foes and both bosses in `ai.js`; clothes and masks in `models.js`; the story's last block in `story.js`;
  four themes and fourteen sounds in `audio.js`; co-op in `net/coop.js`.
- **For the older acts, met on the way and mended**: the quest star and arrow for the goals of Acts VI to XI (they had none);
  hoods and cowls drawn from their inside only (Alkyone, Tamarisk, the harpooner, Leif, the Lady of the Threshing Floors);
  a fall at a boss's floor that left the fight with no end (Ragna, the Lame Chief, the Lady, the Drakos: the last touch never
  came back; and what a fight had made ready was lost in Acts VIII to XI); names over people's heads readable on bright ground.

## Tests

The dev server with no hot reload on port 5321, Playwright, the software renderer.

- `tools/act12.mjs`: almonds, winterfold, path, bells, firs, mask, nap, band, fields, heralds, sleepy, bear, winter, fall,
  panels12, play12 (the whole act with its story), echo12, wake: all pass.
- `tools/coop.mjs act12a, act12b, act12c, act12d, act12e` (two pages), join, world, bosses, act10, act11: pass.
- `tools/audio12.mjs`, `tools/audio11.mjs`: pass (loudness, peaks, no clipping, each sound within its limits).
- `tools/check-act12.mjs 60`: no fault in 60 layouts. `check-keys12`, `check-scope`: nothing missing.
- **Older acts again**: `act8` ragna, play8, echo8; `act9` hollow, mandra, story, leave, echo9; `act10` kyra, drakos, play10, echo10;
  `act11` mastoras, stoicheio, shadow, measure, bridge, play11, echo11, wake; `scenario` save15, save16, title, panels, combat, shop,
  hook5, hook6, hook7, ending7, kallisto, kelados, echo, echo4, echo6, echo7, ivar, tower, ketos, weaver, mage: pass. `act9
  hollow` failed twice in loaded runs (nobody in the cavern was asleep yet when it looked) and passed every other time, eight
  on each version side by side: the test's luck with who chased her out of the cave.
- **A fall in a fight**, before and after, at the boss's floor: Ragna, the Chief, the Lady, the Drakos: the last touch shut
  before, open now; the Master Mason, the Stoicheio, the Bear, Old Winter: open. The same fall in each of the nine echoes of
  Acts VIII to XII: every one can be ended (the Chief's could not on v42).

## The review (one read-only agent on the whole diff, with fresh eyes)

Fifteen findings, fourteen confirmed in the code and one by its arithmetic; all fixed the same day. The serious: the Lame
Chief's echo had no end after a fall (older than this act); Morfo's soup healed without limit in the Bear's ring, and her
prompt hid the drum's; a nod did not hold her (an attack button woke her). The rest: a field asleep again on the host stood
open for a guest; no bar, music or fight's sky after a fall (every act); a guest's page never left an echo's fight; the mask's
first blow was spent by a pet and not by a whirl; a guest mage's bells refused over a slow line; Winter's echo lost its trees
if left before it woke; `Object.hasOwn` missing on older browsers; Argyris did not kneel; Morfo's words were out of date once
he was free; the flour's cloud did not reach guests; a guest's x1.25 followed the host's; a late guest saw bare trees in the
morning yard.

## Balance (the playing bot)

Warden, Mastery 20-22, levels 72 and 75. Seconds and her lowest life:

| | warden | ranger | mage |
|---|---|---|---|
| the Bear (2600 life) | 101-180 s, 45-92% | 84-98 s, 50-76% | 91-122 s, 36-81% |
| Old Winter (2900) | 100-173 s, 34-90% | 83-120 s, 38-67% | 63-96 s, 31-81% |
| the Bear (2450, final; one run each) | 138 s, 30% | 73 s, 83% | 63 s, 19% |
| Old Winter (2680, final; one run each) | 124 s, 61% | 89 s, 8% | 73 s, 23% |

No death on Warden. With the first numbers of life: Wanderer 104-173 s, never under 89%. Hero 244-304 s, 27-63%. Nightmare:
the Bear 213-294 s (mage, 3 deaths and 0), 291-508 s (warden, 1 and 0); Old Winter 293-374 s (ranger, 1 and 0), 400-462 s
(warden, 0). Ash: 726 s and 556 s (1 death). For scale, Act XI's Master Mason on Nightmare: 279-317 s, 1 to 3 deaths. The bosses'
life was then cut by about 7%. Packs after `HAZ12` was raised: the Terraces 3.4 s (ranger), 15.9 s (warden), Hero 20.4 s;
Winterfold 3.2 s (mage), 6.5 s (warden), Hero 6.7 s; her life 75-99%.

## Cost (triangles a frame at quality 0, the phone's)

The Terraces about 120 thousand; Winterfold 192, then about 150 with lighter sheep, loads and drifts. For scale Whitecliff 171.

## The builds

`npm run build:artifact`: 145 files, 65 MB, the largest 3.8 MB. Under the strict CSP, wrapped as the publisher wraps it: the
title, Whitecliff, the Terraces and Winterfold on a desktop, the title and both zones on a touch phone's context: no violation,
no error, no white model.

## Not done, not checked

- A real phone, and a real graphics card: everything ran on the software renderer.
- The owner's play and his reading of the Greek; the music was measured, not heard.
- Two real players; the bot with parties. Skotos (the last difficulty) was not run.
