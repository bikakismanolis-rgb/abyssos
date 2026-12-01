# Act IX, stage 0: the look gate of the two bosses (1 December)

The design is `docs/act9-design.md`; the owner's questions `act9-briefs/owner-questions-el.md`. This report is the look
gate of the Lame One and the Salamander, on the dev server's creature viewer (`?cview`, SwiftShader, 1x). Shots in `g0/`.

## The Lame One: passes on the boot goblin

`g0/chief.jpg`, left to right: the goblin at x1 as Act I dresses it; at x2.0 under a soot tint (`2a221e:0.7`); the same
with a warm rim (`ffb050:0.35`, how a hearth lights him); the troll at x0.75 under a soot tint (the Fat One).
- At x2.0 the goblin keeps its read (ears, hunch, lit eyes) and stands about the hero's height: big for a goblin, small for
  a boss, which is the character (the host's lame, funny chief, not a goblin king). The warm rim is the look by the
  Square's hearth.
- Still to build in stage C: the code dressing the design names (horned sheepskin hood, spoon necklace, the iron
  fire-shovel in the hand, a limp in the walk as a gait offset, not a new clip).
- The Fat One on the troll at x0.75 reads as a heavy brute beside the goblins; its hood and soot are stage B's.

## The Salamander: no shipped body passes; a code-built body does

Candidates, all under a black tint with a gold rim (`120e0c`/`181410`, `ffa818`/`ffb020`):
- `ashwing` (`g0/ashwing-sal.jpg`): **fails.** Its `walk`, `run` and `idle` are glides with the wings spread wide; only
  `perch` and `attack` fold them. It reads as a dragon whatever its colour, and it has no walking gait to keep.
- `icemaw` (`g0/icemaw-sal.jpg`): **fails.** Long and low as a salamander is, but its head and flippers are a seal's.
- `magmaHound`, `deepworm`, `emberTick` (`g0/sal-alts.jpg`): **fail** (a dog, a worm, a tick).
- A download: a quick search found no rigged, animated salamander under CC0 or CC-BY with its licence plain on the page
  (the paid ones are not allowed; a Sketchfab scan of a fire salamander is unrigged; an itch.io lizard pack names no
  licence). Not pursued further.
- **A code-built body (`src/gfx/salamander9.js`): passes** (`g0/sal9-day.jpg`, `g0/sal9-boss.jpg`). One tube of 40 rings
  of 14 vertices bent along a spine each frame (a travelling wave that grows down the tail), a fire salamander's
  outline (broad flat head, the parotoid swell, a long trunk, a round tapering tail), two big black eyes, four short
  splayed two-part legs swinging in diagonal pairs with the wave. The skin is a code canvas: black and wet (roughness
  0.22), gold blotches in two rows down the back and on the parotoids, the same canvas as the emissive map so the spots
  glow (`setGlow(k)`, a handle for "she cools"). 561 vertices in the body, no texture file. In the viewer: `?cview&only=goblin&ref
  &sal9=6:1&glow=1.5` (scale:speed per copy; `&srot=` turns them).
  - From the play camera's angle (`pitch` 0.85) at x6 beside the hero it reads at once as a fire salamander, which is
    the point of the boss: the real animal of the Greek mountains, made of fire.
  - A trap met: the tube's first winding faced inwards, so the viewer showed the far wall's inside (no spots from
    above, spots on the "wrong" flank from the side). Fixed; anything else built as a tube in code wants the same check.

**The plan of record for the Salamander's body is therefore the code-built one** (the design's "Boss 2" line is updated).
Stage C makes it an actor: an Avatar-shaped adapter (`play(clip)`, `hitAt`, `setTint`, `setRim`, `update`, `group`) whose
clips are poses of the same code (idle, walk, run, the lash, the pulse's swell, the spit's rear-up, the dive's flattening,
the curl at her floor, the shrink), feet planted on the ground by a small two-bone reach instead of the spike's swing,
and toes. The Sparks (`spark9`) are the same body at x0.3.

## Not done in stage 0

- **The night-hamlet perf spike** (a grey-box hamlet of 12 houses, 30 lit windows, three pools at q1 against the Field of
  Ash): moved to stage A's first day, where the hamlet's real ground and the village kit are on hand.
- The owner's word on the six questions; every default is what the design says and what will be built.
