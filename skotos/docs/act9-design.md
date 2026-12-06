# Act IX: «Οι Δώδεκα Νύχτες» / "The Twelve Nights"

Started 6 December on the owner's word («δες πού βρισκόμαστε στο Σκότος και προχώρησε»; the handoff's next phase was
Act IX, from its story). His standing rule from Act VIII holds: do not stop to ask, build the recommendation, and he
judges it in the playable game. The five decisions that are his are in `act9-briefs/owner-questions-el.md`, each with
the default that is built.

The base is the systems proposal the Act VII judges kept for "a winter update or a later act"
(`act7-briefs/proposal-systems.md`, `decisions.md`), brought up to date with what Acts VII and VIII shipped. Where
this file differs from that proposal, this file wins.

## What the earlier acts already took (so Act IX does not repeat it)

- The Names, the Call and the Seven Fires are live (Act VII); the eighth Name, the echoes and the Good Nights (Act VIII).
- The giant asleep under the mountain is Kelados (Act VII). The proposal's Gremos is not built.
- The sleepless master is Ragna (Act VIII), and the hero's own sleep was Act VII's. Nobody in this act is sleepless
  by choice: the host cannot sleep because its home is lit.
- Two daylight acts in a row. Act IX is night again, on purpose, and its second zone is warm, not blue.

## Spine

Midwinter, a year after the hero lit the bottom of the Gates. The Order's students keep the seven peaks in turns with
the North. On the first of the twelve nights the fires of the Ridge go out one after the other. The kallikantzaroi
(the game has called its goblins «Καλικάντζαρος» since Act I) come up every year for twelve nights and go back down.
This year they come as a host and do not go back: the First's fire, relit under the mountains, shines up through the
cracks into the Hollow where they live, and those who have lived all their lives in the dark cannot sleep in the
light. So they put out every fire they can reach, to make a dark to sleep in. The hero did that to them.

Halda knows the old ways: a fire kept all night, and a sieve at the door, because a kallikantzaros must count the
holes and cannot count past two. The hero climbs the Ridge by night against the north wind, relights the three fires
and walls them against the wind, drives Mandrakoukos off the High Fire above them, and goes down the hole the host came out of.
In the Hollow the hero covers the cracks one by one, and the caverns go dark, and their people lie down. In the
Sawpit, at the root that holds the mountain, the Lame Chief stands between the fire-bearer and the small ones who
have not slept for a year. He is not killed. The last crack is covered, and then the hero does the one thing left:
puts Halda's lid on the Cradle, and stands in the dark with them until they sleep. «Άσ' τους μια τρύπα σκοτεινή.
Κι αυτοί κάπου πρέπει να κοιμούνται.» Nobody dies in this act; the first act in which the dark is not the enemy.

## Slots

| slot | choice |
|---|---|
| Zone 1 | `ridge`, «Η Ράχη των Φωτιών» / "The Ridge of Fires", level 52. Night, snow, the north wind, an aurora. The beacon road along the spine above Whitecliff: the Keepers' Hut (the camp), three peak fires in their bowls, sieve posts, the High Fire's terrace above them (Mandrakoukos's arena), the hole |
| Zone 2 | `hollow`, «Η Κουφάλα» / "The Hollow", level 55. Under the roots: warm amber light coming up through cracks in the floor, brown earth and root. Three caverns, each with its crack; a crack covered puts its cavern in the dark (the hero's own light returns) and its people lie down. Then the Sawpit (the Lame Chief's arena) |
| Boss 1 | **Mandrakoukos** (Ο Μαντρακούκος), the host's fire-stamper, on the boot troll, soot-dark. He stamps the High Fire out; lit by hand in the fight, it draws him off the hero to stamp it out again, and every blow tells more on him on the way. Beaten (`spare`), he sits down in the snow and the fire burns for good |
| Boss 2 | **The Lame Chief** (Ο Κουτσός), on the boot goblin at ×2.3. «Μετράει ως το τρία. Γι' αυτό είναι αρχηγός.» Four cracks in the Sawpit's floor: in their light he is quick and angry, in the dark he calms. He is not killed: at his floor the last crack is covered by hand and he sits down (`spare`) |
| Mechanic 1 | **The North Wind** (Ο Βοριάς): Act V's gusts (`z.gust`, cold.js) with one new input, a heading. In a gust, out of the lee: Cold rises, the hero drifts downwind, shots carry downwind and fall short upwind, small foes are blown about. The lee is behind any rock, in a fire's warm ring, behind a raised windbreak |
| Mechanic 2 | **Keep the fire** (Κράτα τη φωτιά): Bank and Wake's hearth with one new input, the wind. A relit fire is a warm ring and a checkpoint, and the Call is made at it; a gust presses it small until its windbreak is raised by hand |
| Mechanic 3 | **The Sieve** (Το Κόσκινο): a sieve hung on a post makes every kallikantzaros within 12 m stop and count the holes for a few seconds (once a post a visit). The Chief can count to three, so he ends a count early |
| Zone 2's rule | **Cover the light**: the Vigil House the other way round. Each crack covered by hand (a touch a blow breaks) darkens its cavern; its kallikantzaroi that are not fighting lie down and sleep (noise wakes them) |
| Cap | Nothing new on the plan of record. Not built: a ninth Name |
| Optional, later | Blessing ×3, two echoes, two first-fall legendaries (as Act VIII built them after its release); Vows on the Shadow Gates stay a later patch |

Levels 52 and 55 follow Act VIII's 46 and 49. The balance rules are Act VII's contract's (the boss law, heavy blows
as shares of her life, Wanderer as pace), with Act VIII's measured rows as the anchor (`HAZ9` starts from `HAZ8`).

## Quests

| q | Greek / English | flags |
|---|---|---|
| 56 | «Οι φωτιές της Ράχης σβήνουν. Μίλα με τη Χάλντα» / "The fires of the Ridge are going out. Speak with Halda" | `call9` |
| 57 | «Ανέβα στη Ράχη: άναψε τις φωτιές και στήσε τους ανεμοφράχτες ({0}/3)» / "Climb the Ridge: relight the fires and raise their windbreaks ({0}/3)" | `fire9_1..3`, `break9_1..3` |
| 58 | «Διώξε τον Μαντρακούκο από την Ψηλή Φωτιά» / "Drive Mandrakoukos off the High Fire" | `mandraRest` |
| 59 | «Κατέβα στην Κουφάλα, από την τρύπα που ανέβηκαν» / "Go down into the Hollow, by the hole they came up" | |
| 60 | «Σκέπασε τις χαραμάδες του φωτός ({0}/3)» / "Cover the cracks of light ({0}/3)" | `crack1..3` |
| 61 | «Βρες τον Κουτσό στο Πριονιστήρι» / "Find the Lame Chief in the Sawpit" | `chiefRest` |
| 62 | «Σκέπασε την Κούνια. Άφησέ τους το σκοτάδι» / "Cover the Cradle. Leave them the dark" | `dark9`, `act9` |
| 63 | «Δώδεκα νύχτες, εφτά φωτιές, και μια τρύπα σκοτεινή. Οι Σκιοπύλες σε περιμένουν» / "Twelve nights, seven fires, and one hole left dark. The Shadow Gates await" | end state |

## Rules that bind the build

1. **Phone-first, no new rendering system**: gen7's frame and ground kit under night rows of `ATMOS`; props made in
   code (build9.js); no download. Every creature is on a body the game already loads.
2. **The wind never throws the hero off anything and never takes control away**: the drift is a slow push while a
   gust blows, never during a dodge, a blink, a leap or a touch; a wall stops it.
3. **Folk, not church**: the twelve nights are never named after a feast; no holy water, no cross, no priest. The
   sieve, the fire kept all night and the counting are the whole of the lore used. The comic folk names
   (Mandrakoukos) are kept; nothing crude.
4. **The kallikantzaroi are not evil here.** They are loud, quick and frightened. Their lines say what they want:
   dark, and sleep. The two bosses are spared. The hero's last act is to give something up for a minute, not to win.
5. **Cold with care**: nobody freezes to death on screen; the keepers of the three fires are found alive in the hut.
6. The boss law, tests that stay true, `SAVE_FMT` and co-op `VER` bumped only in the release commit: as Act VII's
   contract.

## Stages

- **0** this file and the owner's questions.
- **A** the ground: `gen9.js` (both layouts), the night snow and the warm earth on the ground kit, props `build9.js`,
  the zones plumbed and walkable (`?auto=ridge`).
- **B** the wind, the fires and their windbreaks, the sieve, the host's kinds and packs.
- **C** the Hollow's cracks and sleepers, Mandrakoukos, the Lame Chief.
- **D** the story from the hook to the last line, music.
- **E** tests (`tools/act9.mjs`, `check-act9.mjs`), a first balance pass, the older acts' regression, both builds,
  the report. Publishing only on the owner's word.

Each stage ends with a report in `docs/act9-briefs/reports/`.
