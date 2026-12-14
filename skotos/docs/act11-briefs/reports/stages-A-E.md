# Act XI «Το Γεφύρι»: what was built (14 December, one session)

The owner asked for "the next level" («μπορείς να φτιάξεις την επόμενη πίστα στο skotos?») and chose the Bridge out of
three ideas («Το Γεφύρι», the one recommended), with the rule of the house: build it whole without stopping to ask, say at
the end what was done. One session on his Windows laptop, on a new branch `act11-bridge` from `act10-live` (047cca0, v40).
Nothing is committed or published: both wait for his word.

## Built

- **The design and the contract**: `docs/act11-design.md`, `docs/act11-contract.md` (its §16 lists where the build
  differs from its first lines, and why). The two ideas not taken (the Gorgona, the Bells) are kept in the design.
- **Eight lanes at once, then a join** (a workflow of nine agents; every lane owned its own files, `docs/act11-contract.md`
  §2): the ground (`src/world/gen11.js`, `tools/check-act11.mjs`, the River Road in `gen.js`), the look
  (`src/world/build11.js`, `build.js` `ACT11`/`ground11`, `atmos.js`, `fx.js`), the rules (`src/game/world11.js` and the
  act's lines in `world.js`, `combat.js`, `player.js`, `skills.js`, `hud.js`, `icons.js`, `style.css`), the foes and bosses
  (`data.js`, `ai.js`, `actors.js`, `creatures.js`, `stats.js`), the story and text (`story.js`, `src/i18n/text11.js`,
  `text.js`, `boot.js`, `state.js`, `screens.js`), the music (`audio.js`, `tools/audio11.mjs`), co-op (`coop.js`, `wake.js`,
  `panels.js`, `tools/coop.mjs act11`) and the tests (`tools/act11.mjs`, `tools/balance-act.mjs`). Each lane's report is
  `docs/act11-briefs/reports/lane-<X>.md`; the join's is `join.md` (every Ask applied, names and keys reconciled, the static
  checks, and two new tools: `tools/check-keys11.mjs`, `tools/check-scope.mjs`).
- **What the act is**: quests 72-79. The River Road out of Whitecliff's west to **the Reedbeds** (`reeds`, level 64, dusk:
  the low sun in the west, every shadow drawn long to the east): old Stamatis the ferryman, the masons' camp and young Lias,
  the quarry, three measuring posts at the river's bends, five of the Nine Waters, the Stone-yard with **the Master Mason**
  (`mastoras`, spared: his guild ring at 66%, the masons' bread and salt at 33%, his own measured reed taken by hand at his
  floor). Down the Bridge-foot to **the Bridge** (`bridge`, level 67, night, the moon rising in the east): the River's
  Stones rolling down the banks, three old piers whose foundation stones hold the old masons' memories (the third gives the
  river's name), four of the Nine Waters, the Deep Pool with **the River's Stoicheio** (`stoicheio`, spared: two lamps at
  66% and 33%, the river called by her name, Καλλιρρόη, at its floor). The Shadow: a step on a foe's shadow pins it; a
  Reed-man's Measure plants a reed at the tip of hers, broken by a step on it. Nobody dies. After: two echoes, two
  legendaries (the Master's Plumb-line, the Stoicheio's Scale), the act's blessing, and the Nine Waters (x1.25).

## Tests (the owner's laptop, the dev server with no hot reload on port 5341, the browser on the graphics card)

- **The graphics card.** Headless Chromium with `--use-gl=angle --use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist`
  draws on the laptop's Intel UHD 620: 17-34 frames a second against 0.8 on the software renderer. Every browser tool now
  takes `GL=d3d11` from the environment (act8-11, scenario, coop, balance-act, audio11); the software renderer stays their
  default. A test of 1-7 minutes there took an hour or more before.
- **Static:** `node --check` on every changed file; `tools/check-scope.mjs` (no unresolved name); `tools/check-keys11.mjs`
  (229 keys used, none missing; 166 in TEXT11); `node tools/check-act11.mjs 400` (0 hard faults in both layouts);
  `node tools/check-act10.mjs 60` (0); data.js against the live one (none of the 108 older kinds moved).
- **`tools/act11.mjs`, all 14 pass**: reeds, bridge, road, shadow, measure, posts, waters, stones, piers, mastoras,
  stoicheio, play11 (the whole act with its story, from the hook to the panel and Halda at home), echo11, wake. Their first
  runs failed in four places, all the tests' own: a hero dying at `&sim=6` past the refill (now `__tank`), a word looked
  for before its 0.3 s, a foe's first blow taken at full life (a Name of the Seven adds to that one), the stones' first
  word given by a lane she was not in. A debug run showed the game right in each.
- **`tools/coop.mjs act11`: pass** (a guest's hand on a post and on a pier, a host's Reed-man measuring the guest).
  **`tools/audio11.mjs`: pass** (the four themes within ±1.3 dB of the reference, the rests about -5 dB, the eight new
  sounds -11 to -21 dB).
- **The older acts**: scenario title, panels, combat, save15, save16, shop, progpanel; act10 floors, gully, road, kyra,
  drakos, echo10, wake; act9 fire, mandra, hollow; act8 burn, ragna, road; coop join, bosses, act10: **all pass** (kyra
  and coop bosses on their second run: the first lost the page to the laptop's memory, a screenshot timed out). **act10
  play10 fails** at the Lady's kerchief («her kerchief taken: quest 68»), and fails the same way on the live version
  (047cca0, run in a worktree on port 5342 with the same tool): an old test's timing on the graphics card, not this act.

## The review (two workflows of read-only agents)

- **Six lenses, then adversarial verification** (rules, foes, story, co-op, look, older acts): 20 findings, 19 confirmed,
  all fixed: a co-op guest could never hit the Stoicheio (its puppet stayed `under`); a stop in the 0.6 s of a Dive's sink
  left it under the beach; a pin's stagger held a boss's told move and loosed it after its telegraph had gone; the Pull
  struck within 34 m of the pool while its tell drew the 15 m beach; a Reed-man sent home could die of a burn and pay loot;
  on the host a guest far from the host never pinned; a guest's page never pinned a boss puppet (her Plumb-line); the
  stones stopped for a whole party while the host had a panel open, and were not drawn on a guest's page during an echo;
  a guest saw a lamp lit that was never lit; a guest's share of the stones was 11% on Wanderer, not 14%; old Stamatis kept
  his «!» after the act; first talks after the work said what was not so; the flood's current tore in panels; four lines
  of Greek (a pronoun with nothing to point at, a case, a name's letters, the master «gone to the river» while he sat on
  the keystone). The older acts' bugs they met are left as they were (below).
- **Three fresh readers after the fixes** (the stage E edits, the Greek, and what the design promised): 21 findings,
  all taken. The Master Mason at rest now walks to the keystone and sits by it, and goes down to the night fire a while
  after (a Reedbeds kept in memory held him twice); when the river lies down every Water-weed and Water-shade of the zone
  goes back to the water; a Reed-man struck down walks into the water (design rule 3); the Nine Waters have their names
  from Asta's song (the design promised them, nothing named them); a lit lamp turns the Stoicheio to the flame; a pin in a
  Dive's sink no longer cancels the Dive; the Plumb's blue ring goes with a cut move; the rolling drum keeps the dusk's
  colour after a trip to the Bridge; the stones test asks the bank to tell a lane by itself again. And the Greek: the posts
  were «τα τρία μέτρα» (three metres: now «παλούκια»), the Scale's line read as a penalty, three lines repeated the toast
  shown with them, «three hundred years» said of both the bridge and the river's absence, the carter «by the forge» where
  nobody stands, Stamatis's stake still by his hut, «tonight nothing falls» while stones still fell, the stone creatures
  named «Πετράς» (a stone-cutter: now «Κοτρώνι»), the bread «on the keystone» while it lay beside it, and the river «it»
  in four English lines.

## The look gate

Pictures of both zones at a dozen places each, with the act's cost beside Act X's and Whitecliff's.

- **The Reedbeds** read as noon at first (a bright yellow-green ground): the ground's hues a darker gold-olive, the dusk's
  row lower from the sky and stronger from the low sun (`ATMOS.reeds` hemi 0.84, sun 2.3, exposure 0.96), the masons'
  tents linen instead of white, the quarry's floor rough rock with some cut slabs instead of a paved square, a reedbed's
  own shade fainter. **The Bridge**: the limestone too white under the moon and the hero's light (now two palettes, cream
  at dusk and a cool grey at night); the whole bridge dissolving round her (the Bridge now takes the occluder's Act V form:
  a round hole, only what stands between her and the camera). The flood's current is laid along a smoothed river line.
- **Cost** at the start (triangles a frame / draw calls): the Reedbeds 98k / 33 at quality 0 and 107k / 35 at 2; the
  Bridge 133k / 58 and 134k / 58; Act X's Floors 159k / 46 and 244k / 69; Whitecliff 171k / 93 and 544k / 248.

## Balance (the bot, 36 runs, `&nostory`)

Heroes a level band past Act X's: the Master Mason and the Reedbeds at 66 with Mastery 16, the Stoicheio and the Bridge
at 69 with Mastery 18 (Wanderer 64 and 67, no Mastery; Nightmare Mastery 24 and 26). "Lowest" is her lowest life.

| | warden class | ranger | mage |
|---|---|---|---|
| the Master Mason, Warden (first pass) | 78-167 s, lowest 81% | 126 s, 88% | 63 s, 84% |
| the Master Mason, Warden (blows x1.2) | 109-137 s, lowest 32% | 97 s, 73% | 102 s, 62% |
| the Stoicheio, Warden (first pass) | 170-187 s, lowest 77% | 146 s, 82% | 70 s, 81% |
| the Stoicheio, Warden (blows x1.2) | 133-175 s, lowest 35% | 171 s, 78% | 134 s, 78% |
| the Reedbeds, Warden (8 packs) | 8.8 s a pack, lowest 77% | 2.5 s, 96% | |
| the Bridge, Warden (8 packs) | 3.5 s a pack, lowest 96% | 2.4 s, 86% | |

- **Other difficulties (the warden class, first pass):** the Master Mason on Wanderer 108-148 s (lowest 92%), Hero
  327-396 s (31%), Nightmare 126-347 s (28%); the Stoicheio on Wanderer 168 s (81%), Hero 160-290 s (22%), Nightmare
  305-336 s (29%). The Reedbeds on Hero 7.8 s a pack (63%), the Bridge 5.3-6.2 s (72%).
- **No death anywhere.** On Hero and Nightmare the two match Act X's pair (the Lady 326-626 s, lowest 5-26%; the Drakos
  284-531 s, 24-32%); on Warden they came out much gentler (Act X: lowest 30-76%), so **Warden's boss blows x1.2**
  (`BOSS11_DMG`, data.js). The Measure found the bot 9-25 times a Master Mason fight and it stepped on its reed about half
  of them; it pinned the bosses 2-7 times a fight.
- **Not run:** co-op parties, the Ash and Skotos difficulties, the whole walk of the act by the bot.

## The release checks (the final tree: `SAVE_FMT` 8, co-op `VER` 13)

- scenario save15 (fmt 8, 11 blessings), save16, title, panels, combat, shop; coop join, act11, act10; act11 wake and
  play11; act10 kyra and wake; act9 mandra; audio11: **all pass**.
- **Both builds**: `npm run build:web` (the bundle builds; this checkout has no Supabase keys, so its co-op is off: the
  Pages workflow has them) and `npm run build:artifact` (`skotos/artifact/`: index.html and 144 assets, 65 MB, none over
  15 MB).
- **The strict CSP** (the artifact as the publisher wraps it, `<!DOCTYPE html>` in front, served by `tools/csp-server.mjs`
  with the HANDOFF's policy): desktop and a touch phone (`isMobile`, `hasTouch`), the title, Whitecliff, the Reedbeds and the
  Bridge: no CSP violation, no page error, the models in their colours. (The desktop title passed on its third run: the
  first lost a screenshot to the laptop's memory, the second two Google Fonts requests to the network.)
- **To publish** (against the v40 artifact, built again from 047cca0 to compare): the page and 19 changed files to send,
  19 stale ones to remove (`null`), 145 files in all, the capabilities kept.

## Older acts' bugs met on the way, left as they were

The rule for this act was that the older acts behave as before; these are the owner's to take or leave (each a line or
two): on a guest's page Act III's Rootlings stay `under` after they burst (coop.js puppetEntry never clears it); story.js's
`dam10` handler toasts the raw key `d.dam.NaN` on the touch's own call; panels.js has no `bowlsBoon` (Act X's blessing
never shows its .du line); coop.js `ZONE_BOSS` lacks the bosses of Acts IX-X (a guest is paid them as plain monsters); Act
X's kerchief has the follow problem the Master Mason's reed had on a guest; Acts VIII-X's hint flags live in the host's
flags on a guest's page; Act X's echo leaves the fight's sky on after it.
