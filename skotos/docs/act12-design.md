# Act XII: «Τα Κουδούνια» / "The Bells"

Started 28 December on the owner's word («μπορείς σε παρακαλώ να συνεχίσεις με το σκότος;»), with v42 live and its fix
list closed. Of the three ideas he was shown on 14 December he took the Bridge (Act XI); two were kept for later, the
Gorgona and **the Bells**. The Bells is built now: it needs no body the game does not ship, and it closes the round of the
year and of the day (midnight in Act IX, noon in Act X, dusk in Act XI, **daybreak** here). The Gorgona stays kept.

His standing rule, as for Acts VIII to XI: **write the design and the contract, then go through the stages without
stopping to ask; report at the end what was done, what works, what does not, what was not checked.** He reads short plain
Greek with no technical words. **Publishing only on his word**; the artifact is updated in place, never a new one. Every
name and number is in `docs/act12-contract.md`; where the two differ, the contract wins.

## The act in ten lines

1. The end of the winter after the Bridge. By every count it should be spring, and it is snowing. In Whitecliff nobody
   wakes before noon.
2. Three acts taught the world to sleep again (VII-IX). In the thousand years of the fires nothing slept deep, so spring
   came by itself and nobody noticed. Now the earth sleeps as it should, and nobody remembers that it must be **woken**.
3. Someone used to: the Bell-men («οι Κουδουνάτοι»). At winter's end they hung their flocks' bells on themselves, put on
   masks and went over the fields ringing until the almond trees opened. Thirty winters ago the last band went up to the
   Almond Terraces and did not come down.
4. Halda casts the hero a belt of bells (and falls asleep). The Almond Path opens out of Whitecliff's east.
5. Two zones: `almonds` «Οι Μυγδαλιές» (level 70), snowed terraces in first light, three sleeping fields; `winterfold` «Το
   Χειμαδιό» (73), the high fold where Winter himself winters, in the blue hour before sunrise.
6. **One verb: ring.** Every dodge rings the bells. The ring opens almond trees, cracks a Snowman, brings a laden fir's snow
   down on whoever stands under it, throws off the hero's own drowsiness, and wakes the sleepers in earshot, friend or foe.
7. **The mask.** Morfo, who has followed the lost band for thirty winters, gives the hero one of theirs. While she wears it
   the foes take her for one of their own; her first blow from behind it lands hard and pulls it off.
8. Boss 1, «Η Αρκούδα» on the Dancing Ground: the band's leader, Argyris, who put the Bear's mask on for one night and never
   took it off. At his floor the hero takes it off him by hand. «Μόρφω; Γιατί άσπρισαν τα μαλλιά σου;» «Χιόνι είναι. Θα
   λιώσει.»
9. Boss 2, «Ο Γερο-Χειμώνας» in his yard. He is not wicked: he covers the sleepers every night, and he has only ever seen
   the world asleep. Everyone tells him about the spring; he has never seen it. Two almond trees are rung awake in the fight,
   the sky lightens with each third of his life, and at his floor the hero puts a flowering branch in his hand as the sun
   comes up. He gets up and goes, by himself, looking back once.
10. «Όποιος μαθαίνει κάποιον να κοιμάται, χρωστάει να είναι εκεί το πρωί.» Nobody dies. No download, no new rendering
    system.

## Why this act, and what it pays off

It is the morning of the sleep trilogy. Act VII gave the hero her own sleep, Act VIII the sleepless, Act IX the dark ones;
each said that sleep is owed. This one says what comes after: whoever teaches someone to sleep owes it to them to be there
in the morning. It is again a consequence of her own deed (IX the fire she lit, X the lake she let down, XI the water she
shared). It pays off the bells and the Names (a face, as a name, is what makes a person), and it gives the last season its
own person instead of a monster.

Its ground is the real custom of the bell-wearers at winter's end (Skyros, Naxos, the North), with its Bear led on a rope,
its masks, its flour and its drum; and the tale of the winter that lends itself a few more days. Told as folk, never as a
feast of any calendar.

## The look (one long daybreak)

The game's first dawn. **The Almond Terraces**: snow in first light, blue in the hollows and rose on what faces east, bare
dark almond trees; where a field is woken the snow draws back in a ring, spring grass comes up and the trees stand in pink
blossom. **Winterfold**: the blue hour, deep snow, firs bent under their load, white mounds of sleeping sheep that breathe;
in the last fight the sky goes from blue to rose to gold, a step at each third of Winter's life, and at the end the sun is
up. After the act both zones are in morning, thawed and in flower. Store screenshots: the hero among pink almond trees on
the snow; Old Winter looking at a flowering branch at sunrise.

## Slots

| slot | choice |
|---|---|
| Zone 1 | `almonds`, «Οι Μυγδαλιές» / "The Almond Terraces", level 70, first light. Morfo's Hut (the camp) at the north end, the path down through snowed terraces and dry-stone walls, three sleeping fields each round its old almond tree, five of the Nine Sleepyheads, the Dancing Ground (boss 1) and the way up behind it |
| Zone 2 | `winterfold`, «Το Χειμαδιό» / "Winterfold", level 73, the blue hour. Argyris and Morfo's fire (the camp), firs bent under snow, sleeping flocks, three round stone folds where Winter keeps spring's heralds asleep (the swallows, the bees, the South Wind in its skin bag), four of the Sleepyheads, Winter's Yard (boss 2) |
| Boss 1 | «Η Αρκούδα» / "The Bear", on the bear's body, dark, a collar of bells. He dances to the drum. The drum at 66% and the mirror at 33% stop him; at 5% the mask is taken off by hand (`spare`), and an old man is kneeling there |
| Boss 2 | «Ο Γερο-Χειμώνας» / "Old Winter", on the Wayfarer's body, twice a man, white, a shepherd's crook. Everything he does is tucking in: a blanket of snow, a hush, a lullaby, his flock of snow. Two almond trees rung awake at 66% and 33% stop him; at 5% the branch is put in his hand (`spare`) |
| Mechanic 1 | **Τα Κουδούνια / The Bells**: every dodge rings. No new button. What the ring reaches: an almond tree opens; a Snowman's packed snow cracks; a laden fir drops its load; the hero's drowsiness falls; sleepers wake |
| Mechanic 2 | **Η Μάσκα / The Mask**: five quiet seconds and it is on. Foes do not notice her until she is close; the Magpies are not fooled and cry out. The first blow from behind it lands x1.6 |
| Mechanic 3 | **Η Νύστα / Drowsiness**: snow-moths' dust, Winter's blankets and hush make her drowsy. At the full she nods off for a moment; a blow wakes her, a ring prevents it |
| Cap | Nothing new. Its reasons to play on: the Nine Sleepyheads and the echoes |
| Optional | **Οι Εννιά Υπναράδες / The Nine Sleepyheads**: a tortoise, a hedgehog, a lizard, a snail, a cicada, a frog, a dormouse, a badger, a crocus. Each is woken gently by hand and has something to say about it. All nine: the act's blessing x1.25 |
| After the act | the echoes of the Bear and of Old Winter (once a day each), their first-fall legendaries, the act's blessing; both zones in flower, the band at the fire with their faces bare |

Levels 70 and 73 follow Act XI's 64 and 67. Damage anchor: Act XI as built x1.06-1.08; lowest life and deaths are the real
gate; a boss fight lands 4-10 blows on Warden, each 12-18% of the hero's life, never over 20%; bosses of 2-4 minutes;
telegraphs never change by difficulty; Wanderer really easier (pace and blows, not only numbers).

## The rules of the act (all required)

1. **Folk, not feast.** No saint, church, priest, fast or carnival, no month and no calendar. The masked are «οι
   Κουδουνάτοι», "the Bell-men"; the season is "the end of winter".
2. **Nobody is taken and nobody dies.** A Bell-man struck down loses his mask, blinks, and runs home; the Snow Wolves and the
   Snowmen are snow and fall as snow; a Magpie flies off. The Bear and Old Winter are spared.
3. **The Bear is a man, and Morfo's rope was so that he would not get lost.** No animal is made to dance in this act; the
   dancing bear of the old fairs is never spoken of.
4. **Old Winter is kind.** He is never called evil, by anyone. He tucks in; he hushes. What he does wrong is not knowing what
   time it is. Nobody froze to death, on screen or in text.
5. **Sleep is not the enemy.** Nothing the trilogy said is taken back: the act is about waking, gently.
6. **The Skotos is not named.** Nothing is linked, kindled, sacrificed or cursed. Isarn gone; Karthax unnamed.
7. The boss law, tests that stay true, `SAVE_FMT` and co-op `VER` bumped only in the release commit (Act VII's contract).

## Stages

- **0** this file, the contract.
- **A** the ground: `gen12.js`, `check-act12.mjs`, the Almond Path, `ground12` with its waking rings, the skies, both zones
  walkable.
- **B** the look: `build12.js` (the almond trees and their blossom, the laden firs, the flock, the masks, the Sleepyheads).
- **C** the rules and the foes: `world12.js`, `data.js`, `ai.js`, the snowman's body.
- **D** the two bosses on the boss law, their echoes, legendaries, the blessing.
- **E** the story and its text, the music and sounds, co-op and waking in place.
- **F** the tests in a browser, balance (the bot), a regression of the older acts, both builds, the strict CSP, a review, the
  format bumps in the last commit. Publishing waits for the owner.

The report: `docs/act12-briefs/reports/stages-A-F.md`. The idea not taken, still kept: **the Gorgona** (`act10-design.md`).
