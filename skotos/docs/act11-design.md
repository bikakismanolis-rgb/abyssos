# Act XI: «Το Γεφύρι» / "The Bridge"

Started 14 December on the owner's word («μπορείς να φτιάξεις την επόμενη πίστα στο skotow?»). Out of three ideas (the
Bridge, the Gorgona, the Bells) he chose **the Bridge**, as it was put to him: spring, at dusk; the water let free in Act X
swelled the plain's river and took the crossing; the masons build a bridge, but what they build by day falls at night, and
they have begun to measure passers-by's shadows in secret to make it stand; a new play with shadows (strike the foe's
shadow, guard your own); the Master Mason and the river's Stoicheio; nobody dies.

His standing rule, as for Acts VIII to X: **write the design and the contract, then go through the stages without
stopping to ask; report at the end what was done, what works, what does not, what was not checked.** He reads short plain
Greek with no technical words. **Publishing only on his word**; the artifact is updated in place, never a new one. Every
name and number is in `docs/act11-contract.md`; where the two differ, the contract wins.

The two ideas not taken, kept for a later act: **the Gorgona** (as `act10-design.md` keeps it: summer at sea, «Ζει ο
βασιλιάς;», her king the Barrow Lord of Act I; it wants a body the game does not ship) and **the Bells** («Τα Κουδούνια»:
the end of winter, a spring that will not come because three acts have taught the world to sleep; the hero wears the bells
and the mask of the mummers and wakes the fields one by one, almond trees flowering where she passes; the mask lets her
walk among the foes as one of them; the Bear with her keeper and Old Winter).

## The act in ten lines

1. Spring, a year after the twelve nights and nine months after the Noonday. The Head Spring runs again by turns (Act X)
   and the snow of the seven peaks comes down (Act VII): the plain's river, dry for three hundred years, is in flood. It
   took the old ford on the road south-west of Whitecliff.
2. The villages of the plain called a band of masons from the south to build a bridge on the old piers. Forty days they
   have built, and every night the river takes back what the day laid.
3. The old masons' law forbids it, but the Master Mason has begun to **measure shadows**: with a reed, in secret, the
   shadows of passers-by, to wall the measures into the keystone. A measured shadow is only a measure while it is not
   walled in: the carter comes up to Whitecliff cold at dusk and frightened, nothing worse.
4. Halda, the smith, knows the masons' old law and her grandmother Asta's song of the nine waters of the plain («τα εννιά
   νερά με τ' όνομά τους»). She sends the hero down the River Road.
5. Two zones: `reeds` «Οι Καλαμιώνες» (level 64) at dusk, the river's east bank, reedbeds gold in the low sun, the quarry,
   the masons' camp and the Stone-yard; `bridge` «Το Γεφύρι» (67) at night with the moon rising, the half-built bridge
   over the flood, three old piers on gravel bars, the Deep Pool under the great arch.
6. At dusk every shadow is long. **The Shadow**: step on a foe's shadow and it is pinned; the Reed-men and the Master
   Mason measure hers, and a measured hero is slow until she steps on the reed. The Water-shades are hurt only through
   their shadow.
7. On the Reedbeds the hero pulls the measured reeds from the three measuring posts, and the shadows fly home. Boss 1,
   «Ο Πρωτομάστορας», at the Stone-yard: he measured his own shadow first and means to wall it in himself tonight. At his
   floor she takes his reed by hand. He sits on the keystone: «Ο δάσκαλός μου έλεγε: ρώτα το ποτάμι.»
8. At night **the river calls its stones**: lanes down the banks light up and stones roll to the water. On each old pier
   the hero reads the old foundation stone, a memory of the masons of three hundred years ago who asked the river by her
   name; with each, an arch of the new bridge stands for the night.
9. Boss 2, «Το Στοιχειό του Ποταμού», a great serpent of the river rising from the Deep Pool. It is not killed: at its
   floor the hero calls the river by her name, «Καλλιρρόη», and it lies down in its bed.
10. The masons carve the river's name on the keystone instead of a shadow. «Δεν θέλει ίσκιο το ποτάμι. Θέλει να το
    φωνάζουν με τ' όνομά του.» Nobody dies in this act. No download, no new rendering system.

## Why this act, and what it opens

Act X gave the water back and said that nobody owns it. This act is that water's next spring: water that comes back
after three hundred years is wild, and a people that has forgotten a river must learn its name again. It pays off the
water let down (Act VII) and shared (Act X), the plain's name (Act VIII), the Names (Act VII-IX: a name is what makes a
person, and here a place), Asta (Act IX). It stands on the folk song of the bridge that falls each night and its walled-in
bride, and turns it: the old belief is the danger, the older courtesy (ask the river, call it by its name) is the way.

## The look (dusk, then night)

Zone 1 is the game's first dusk: a low sun in the west, warm orange light, long blue-violet shadows that all point east,
the reedbeds gold, the quarry's pale stone pink, the river brown-green and high. Zone 2 is night with a large low moon
rising in the east: the shadows now point west; the new bridge's pale stone in moonlight; the masons' lamps and their
fire amber on the bank; the river dark with silver. **Every shadow the game uses is drawn** (a soft dark shape on the
ground), never the renderer's shadow map: phones without shadows play the same act. Store screenshots: the hero's long
shadow on the gold reeds; the half-built arches over the flood under the moon.

## Slots

| slot | choice |
|---|---|
| Zone 1 | `reeds`, «Οι Καλαμιώνες» / "The Reedbeds", level 64, dusk. The river's east bank from the Ferryman's Hut (the camp) south: reedbeds along the water, willows, three measuring posts, the quarry under the east cliff, five of the Nine Waters, the masons' camp, the Stone-yard (boss 1), the Bridge-foot |
| Zone 2 | `bridge`, «Το Γεφύρι» / "The Bridge", level 67, night. The masons' night fire on the north bank, the river in flood across the zone, three old piers on gravel bars joined by fords, the half-built bridge above them, the lanes of the banks, four of the Nine Waters, the Deep Pool and its beach (boss 2) |
| Boss 1 | «Ο Πρωτομάστορας» / "The Master Mason", on the Ash set's smith (`ashsmith`), big, lime-white, a hammer. His ring at 66% and the masons' bread and salt at 33% stop him; at 5% his own measured reed is taken by hand (`spare`) |
| Boss 2 | «Το Στοιχειό του Ποταμού» / "The River's Stoicheio", a great serpent on the deep worm's body (x3.2, river-dark). It dives and rises; lamps lit on the piers at 66% and 33% stop it; at 5% the river is called by her name at the water's edge (`spare`) |
| Mechanic 1 | **Ο Ίσκιος / The Shadow**: drawn long shadows. A hero on a foe's shadow pins it (rooted, harmed more); the Measure (a reed planted at the tip of her own shadow, a ring told 1.4 s) leaves her Measured (slow, harmed more) until she steps on the reed. The Water-shades are hurt only when pinned |
| Mechanic 2 | **Τα Πετράδια του Ποταμού / The River's Stones** (zone 2): lanes down the banks to the water light up and stones roll down them; caught: a blow and a push toward the water, never into it. A lane by a read pier sleeps |
| Mechanic 3 | **Τα Καλάμια και τα Θεμέλια / The Reeds and the Foundations**: the three measuring posts (zone 1) and the three old piers (zone 2), each done by a long touch that a blow breaks, guarded by the river's creatures |
| Cap | Nothing new. Its reasons to play on: the Nine Waters and the echoes |
| Optional | **Τα Εννιά Νερά / The Nine Waters**: nine spring basins (five on the Reedbeds, four at the Bridge). Each is cleared and called by its name from Asta's song (a touch a blow breaks). All nine: the act's blessing x1.25 |
| After the act | the echoes of the Master Mason and the Stoicheio (once a day each), their first-fall legendaries, the act's blessing, the bridge standing by day and by night, the river in its bed |

Levels 64 and 67 follow Act X's 58 and 61. Damage anchor: Act X as built x1.08-1.1; lowest life and deaths are the real
gate; a boss fight lands 4-10 blows on Warden, each 12-18% of the hero's life, never over 20%; bosses of 2-4 minutes;
telegraphs never change by difficulty; Wanderer really easier (pace and blows, not only numbers).

## The rules of the act (all required)

1. **Folk, not feast.** No saint, church, priest, holy water, candle or calendar. The bread and salt are a guest's
   courtesy, not a rite. The oil lamps are «λυχνάρια», never «καντήλια».
2. **Nobody is taken.** No bride or wife is walled in, no child is measured, and nobody measured sickens or dies on
   screen or in text: a measured shadow makes a person cold at dusk and comes home when its reed is pulled. The Master
   Mason measured his own shadow first, and he is saved from himself. The folk song is the shadow behind the act and is
   never quoted or retold; no curse is spoken.
3. **They are not slaughtered.** The masons are never fought. The river's creatures go back to the water: a Water-shade
   struck down flows away as a shadow (no body), the Reed-men drop their reeds and walk into the water, the stone-folk lie
   down as stones. The Master Mason and the Stoicheio are spared.
4. **Water is handled with care** (Acts VII and X): the flood takes no house, nobody is drowned or swept away, on screen
   or in text; the old ferry was lost empty; a push toward the water always stops at its edge. The water "comes up",
   "draws back", "lies down in its bed".
5. **The Skotos is not named.** Nothing is linked, kindled, sacrificed or cursed. The river's name is a name, not a spell.
6. The boss law, tests that stay true, `SAVE_FMT` and co-op `VER` bumped only in the release commit (Act VII's contract).

## Stages

- **0** this file, the contract.
- **A-D in lanes** (the contract's §2: each lane owns its files): the ground (`gen11.js`, `check-act11.mjs`, the River
  Road), the look (`build11.js`, `ground11`, the rows of light, the ambients), the act's rules (`world11.js` and its
  hooks), the foes and bosses (`data.js`, `ai.js`), the story and its text (`story.js`, `text11.js`), the music and
  sounds, co-op and waking in place, the tests (`tools/act11.mjs`).
- **E** joining the lanes and the tests in a browser one at a time, balance (the bot), a regression of the older acts,
  both builds, the strict CSP, a review, the format bumps in the last commit. Publishing waits for the owner.

The report: `docs/act11-briefs/reports/stages-A-E.md`.
