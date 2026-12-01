# Act IX: «Οι Δώδεκα Νύχτες» / "The Twelve Nights"

Started 1 December on the owner's word («1», out of three ideas: the Twelve Nights, the Dreams of the House, Pherousa's
Day). His standing rule, as for Act VIII: **write the design and the contract, then go through the stages (ground, people
and foes, bosses, balance, tests) without stopping to ask; report at the end what was done, what works, what does not,
what was not checked.** He reads short plain Greek with no technical words. **Publishing only on his word**; the artifact
is updated in place, never a new one. Every name and number is in `docs/act9-contract.md`; where the two differ, the
contract wins.

The idea was first written for Act VII (`act7-briefs/proposal-systems.md`, "The Twelve Nights") and kept "for a winter
update or a later act" (`act7-briefs/decisions.md`, `judge-1.md`). This act keeps its folk core (the καλικάντζαροι, the
twelve nights, a fire kept awake, the rooster, the counting) and drops what later acts already took (the peaks' fires
and the Names are Act VII's; the wind and the Vows stay unbuilt).

## The act in ten lines

1. Midwinter, a year after the halcyon days. The first snow. Out of Halda's chimney, black footprints in the snow; her
   tools are gone. (Act I's villager, `text.js:337`: «Η Χάλντα λέει πως οι καλικάντζαροι έκλεψαν τα εργαλεία της. Εγώ
   λέω πως τα έχασε.» She was right.)
2. Twelve nights a year the καλικάντζαροι come up from under the earth. A fire kept awake all night keeps them out of a
   house. This year they are a host: their dark under the mountains is lit (the hero relit Pherousa's fire at the Gates'
   bottom, Act VI), and since the autumn every fire in the North is banked at night (Act VIII).
3. Nobody is made sleepless again. «Η ανάπαυση είναι να κοιμάσαι κι άλλος να κρατά το φως» (Pherousa, `d.first.7`):
   twelve nights, twelve keepers, each sleeps eleven.
4. Two zones at night, the first warm night of the game: `folds` «Τα Χειμαδιά» (level 52), the shepherds' winter
   folds up the Shepherds' Path from Whitecliff, and `burrows` «Τα Λαγούμια» (55), the καλικάντζαροι's home under them.
5. In the Folds the hero wakes the hearths of three great huts and holds each until its rooster crows; burst sacks of
   seed make the καλικάντζαροι sit down and count.
6. Boss 1, «Ο Κουτσός», the Captain of the Host, in the Great Fold: three roosters; at the last crow, dawn, he dives
   into the Great Hole. He is not killed.
7. In the Burrows the light of Pherousa's fire comes up through three cracks. The hero lays Halda's lids on them: each
   cave goes dark, its καλικάντζαροι lie down to sleep, and the great body that blocks the way slides deeper.
8. Boss 2, «Το Στοιχειό του Βουνού», the mountain's guardian serpent, who sleeps the winter coiled in the dark and this
   year could not: at the end the Great Crack is lidded by hand and it sleeps. Not killed.
9. The Lame One comes home last, lays Halda's hammer at the hero's feet, sits down with a sack of seed and falls asleep
   counting. Nobody dies in this act.
10. No download. No new rendering system. Shipped bodies only (the goblin, the wolf, the troll, the deep worm), shipped
    props (Act VII's huts, folds and hearths, Act VIII's walls), the rime pack's snow and the deep pack's stone.

## Why this act, and what it closes

Acts VII-IX are the game's sleep trilogy: first the hero sleeps (VII, «Ώστε ξύπνησες.»), then the Order learns to (VIII),
now the dark itself gets somewhere to sleep. The act's last thought: darkness is not the enemy; the Skotos was named and
sleeps, a fire is banked under ash, and the καλικάντζαροι and the mountain's serpent need a dark to sleep in. Light
above, light below (Act VI's creed), and between them a dark for those who sleep in the dark.

It also pays off three things the shipped game holds: the word «Καλικάντζαρος» on Act I's goblins (`mon.goblin`) and
Halda's tools; Act VI's lit Gates' bottom (warm air rising: `act6.next`); Act VIII's banked fires.

## The look (lesson 5: not a third blue act)

Night with snow tends to blue. This act's night is **warm**: the light that matters is fire. Lit doorways of the huts,
hearths' pools, torches on the folds' gateposts, the rooster's lantern on each great hut; the snow is a warm grey under
it (ground tint toward 0xd8d0c8, not the coast's blue-white), the sky a dark warm violet-grey with stars, no aurora, no
moonlit blue ice. The Burrows are gold while the cracks are open (Pherousa's fire seen from far above it: white-gold
light, motes rising) and go black-brown as they are lidded, the hero's own light then the only one. Store screenshots,
if any: the lit huts in snow, the gold cracks.

## Slots

| slot | choice |
|---|---|
| Zone 1 | `folds`, «Τα Χειμαδιά» / "The Winter Folds", level 52, night. A snowy valley: the Shepherds' Path down its middle, twelve huts (three great with yards and roosters, nine small), stone sheepfolds, holes in the snow, seed sacks, the Great Fold (boss 1) and the Great Hole beside it (the way down) |
| Zone 2 | `burrows`, «Τα Λαγούμια» / "The Burrows", level 55. The Hole's Foot (waypoint), three caves each with a crack of gold light, passages blocked by the serpent's coils until the cave before is dark, the Great Crack's cave (boss 2) |
| Boss 1 | «Ο Κουτσός, ο Καπετάνιος του Ασκεριού» / "the Lame One, Captain of the Host", on the troll's body, black and shaggy, with Halda's hammer. Three roosters; dawn sends him down the Great Hole (`spare`) |
| Boss 2 | «Το Στοιχειό του Βουνού» / "the Stoicheio of the Mountain", on the deep worm's body at four times its size. Side cracks lidded slow it; at its floor the Great Crack is lidded by hand and it sleeps (`spare`) |
| Mechanic 1 | **Η Βάρδια ως το Λάλημα / Hold till the Crow**: waking a great hut's hearth starts a raid from the holes; a καλικάντζαρος who stands at the hearth for 2 s snuffs it; at the end of the raid the hut's rooster crows and they flee. On Act VIII's hearths and Act IV/V's waves |
| Mechanic 2 | **Οι Σπόροι / The Seeds**: a sack of seed burst by a blow or a shot spills a ring; every καλικάντζαρος in it sits and counts (dazed, and hit harder). On the shipped breakable props and daze |
| Mechanic 3 | **Τα Καπάκια / The Lids**: a crack's light keeps its cave awake; a lid laid by hand darkens it, its καλικάντζαροι lie down asleep (they wake to noise: Act VII/VIII's sleepers) and the coil that blocks the next passage withdraws. Act VIII's Bank and Wake, the other way round |
| Cap | Nothing new (the eight Names stand). The act is played at the cap; its own reason to play on is the Twelve Fires and the echoes |
| Optional | **Οι Δώδεκα Φωτιές / The Twelve Fires**: the nine small huts' hearths beside the three great ones, each woken and held through a short raid; all twelve, the act's blessing x1.25 |
| After the act | the echoes of the Lame One and the Stoicheio (once a day each), their first-fall legendaries, the act's blessing |

Levels 52 and 55 follow Act VIII's 46 and 49. Damage anchor: Act VIII as shipped (v29) x1.15-1.3; lowest life and deaths
are the real gate; a boss fight lands 4-10 blows on Warden, each 12-18% of the hero's life, never over 20%; bosses of
2-4 minutes; telegraphs never change by difficulty; Wanderer really easier (pace and blows, not only numbers).

## The rules of the act (all required)

1. **Folk, not feast.** The game never names a feast, a saint, a church, holy water or a calendar: only «οι δώδεκα
   νύχτες». The καλικάντζαροι cannot help counting; no reason is given (never "they cannot say three").
2. **Mischief, not murder.** The καλικάντζαροι put out fires, steal, spoil and frighten; no child is taken, no house
   burns, no animal is hurt on screen. The sheepfolds are empty (the shepherds and their flocks went down to Whitecliff
   for the twelve nights).
3. **They flee, they are not slaughtered** at the crow: a rooster's crow sends every καλικάντζαρος near it down a hole.
   In fights they fall as foes always have (the game's law since Act I), but the story's two bosses are spared.
4. **The dark is not evil.** The Skotos stays asleep and is never named in this act's lines; nothing in the Burrows is
   its. The cracks show Pherousa's fire, which keeps burning under the lids.
5. Nothing is linked, kindled, sacrificed or cursed (canon §4 of earlier acts). Karthax unnamed; Isarn gone.
6. The Στοιχειό is a guardian of a place, as in the folk tales: neither a dragon nor a devil; it sleeps the winter.

## Stages

- **0** this file, the contract, the look check of the night and of the three new bodies (the καλικάντζαρος's coat, the
  Lame One, the Stoicheio).
- **A** the ground: `gen9.js` (both layouts), `ground9`, `build9.js`, the zones plumbed and walkable (`?auto=folds`,
  `?auto=burrows`), the Shepherds' Path out of Whitecliff.
- **B** the foes (seven kinds on shipped bodies) and the three mechanics.
- **C** the Lame One and the Stoicheio on the boss law, their echoes, co-op rules.
- **D** the story from the hook to the last line, audio, the blessing, the legendaries, the Twelve Fires.
- **E** balance (the bot), every scenario of the act and a regression of the older ones, both builds, the strict CSP,
  the format bumps in the last commit. Publishing waits for the owner.

Each stage ends with a report in `docs/act9-briefs/reports/`.
