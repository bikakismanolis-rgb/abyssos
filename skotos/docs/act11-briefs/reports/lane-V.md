# Lane V (the look): report

14 December 2026. Files owned and touched: `src/world/build11.js` (new, 1068 lines), `src/world/build.js` (Act XI's
ground lines only), `src/world/atmos.js` (four rows), `src/gfx/fx.js` (the two ambients and their hint table). No other
file was edited. Nothing was rendered (the lane's rule): every number of the look is a first guess for the look gate in
stage E (listed at the end).

## Built

### `src/world/build11.js` (new)
- **1-24** header: what the file makes, every handle and helper.
- **37-49** colours (limestone, new stone, old mossed stone, wood, canvas, reed gold, willow leaf, slate), `K11 = 2.6`
  (metres of drawn shadow a metre of a prop's height: the hero's 1.8 m gives SHADOW11.len's ~4.6), the bridge's sizes
  (`DECK` 5.2 the deck's top, `ARCH_Y` 1.1 the springing, `RING` 0.8 the arch ring, `BW` 3.4 its width), `LAST` (the
  layout built last: shadowSet's default ground).
- **51-74** shared materials and geometry: `mat11` (vertex-coloured flat Lambert under `occlude`: everything solid,
  so the arches, deck, piers, willows, hut, tents dissolve between the camera and the hero as the walls do), `glow11`,
  `glowSpr`, `decal11` (own: a cut mark's colour moves to lit), `geo11` (shared, `userData.shared`: disposeZone leaves it),
  `TRS`, `bakeAt`, `merged` (several baked pieces one draw), `halo`, `groundAt`.
- **75-192** textures made in code, each once: the flood's two tiles (dusk brown-green with rose-gold threads; night
  near-black with silver threads), the Deep Pool's swirl (turns about its centre), foam, a spring's thread, the shade atlas
  (a streak and a soft blob in one tile, no mips so the halves never bleed), the actors' long figure, «ΚΑΛΛΙΡΡΟΗ» cut in
  stone (canvas text, serif), the old foundation stones' masons' marks (strokes, no letters, a wave among them).
- **194-306** the water. `FLOW` (texture lengths a second). `water11()` the materials (all MeshBasic, as Act X's water).
  `waterScroll11(dt)`. `lineProj` (a point's metres along `S.riverLine` and off it). `floodMesh`: a grid of 2 m squares
  over every `L.low`/`L.wade` cell and one square round them at y -0.3 (the banks stand over it and cut its edge), uv along
  the river's middle line so the current follows its bends (~1000 squares, 2000 triangles a zone). `fordMesh`: shallow
  water over the `L.wade` cells at y 0.07, clear at its dry edge. `poolMesh`: the Deep Pool, a turning disc over the flood,
  fading past r. `foamMesh`: foam rings round the bars, thickest at their upstream (west) heads.
- **308-398** the drawn shadows. `shadeBuf`: the props' shadows gathered while the zone is made, laid in one mesh
  (`streak`, `blob`, `band`; vertex alpha each; over the water they lie on its surface). `shadowSet(max, L)` (below).
  `light11(type)`.
- **400-447** the reeds: `reedGeo` (a clump of six blades, three plumes, three leaves; 15 triangles; normals leaned toward
  the west sun) and `reedMat` (sway on `WIND.uTime`, normals kept the clump's whatever its turn and face, occlude's low form
  so reeds between the camera and the hero dissolve from the ground up).
- **449-605** small props: `springProp` (low head stone with a mouth and spout, kerb, choked water and muck; cleared: clear
  water and a thread), `postProp` (stake, notches, the bundle of measured reeds bound in red thread, the dark of the shadows
  held about it; pulled: broken reeds in the mud), `flame11`, `lampProp` (stone post, clay «λυχνάρι», flame and glow when lit,
  its `light` descriptor), `pierParts` (old footing ringed with rough stones filling the blocked r 3.2 disc, the old pier with
  cutwaters up and down the river, a string course, the new pale pier to the deck, the deck and parapets), `span11` (one span:
  the voussoir ring, spandrel, deck and parapets in its own frame; the arch's middle 44% and what stands on it is an instanced
  mesh that `setBuilt(u)` raises out of the flood from both sides in, the keystone last; the timber centering under it until
  closed; masonry abutments of a given depth). The rise is fitted so the ring never pokes through a sloping deck (checked
  numerically for spans 6-30 m and the ramp).
- **606-995** `act11Level(L, lvl)`:
  - **623-844 the Reedbeds**: the flood (dusk); the reedbeds (one InstancedMesh a bed: 0.55 / 0.9 / 1.1 clumps a cell by
    quality, thinner toward the edges, none on the path or within 1.4 m of a post or spring) and their shade; the willows
    (bole within its blocked cell, pollard head, rods, a silvery crown at 5.2-6.3 m, a fringe to ~3.3 m; one mesh a third of
    the valley) and their pools of shade (over `L.shade`'s r 4, a little longer away from the sun); the three posts; the five
    springs; the quarry (cut-stone floor with seams, cut faces stepped into the cliff, shear legs over a block); the cut
    blocks (within their blocked discs); the tents (gen11's `blockR` frame, doors to the camp's middle) and a masons' bench of
    tools with stone stacked (placed clear of the tents, kiln and masons; 6 of 7 test layouts have room); the lime kiln (r 1.3,
    glowing draw-hole, firewood, quicklime, fx smoke emitter on `lvl.emitters`); the Ferryman's Hut (stone under reed thatch,
    an oar, the ferry's rope) and its mooring post with the cut rope at the water's edge; the Stone-yard's rim (a block or two
    a wall cell), chippings; the keystone on its cradle (`userData.setNamed`, `userData.top`); the ring and the bread on flat
    stones (their spots are open floor), the bread's second loaf laid on the keystone when given; the Bridge-foot.
  - **845-989 the Bridge**: the flood (night), fords and stepping stones, foam, the Deep Pool, driftwood and pebbles on the
    bars, a heap of loose stone at each lane's head and scree down it; the bridge on gen11's own records (piers, `S.abutments`
    blocked rectangles: the ramp springs from the north one's face and arch 3 lands on the south one's, the masonry sized to
    them exactly; checked on five seeds), `deck.setWhole`, the bridge's shade band over the same extent as `L.shade`; the
    foundation stones (flat, half in the gravel; their marks lit when read); the two lamps; the name stone (moss until bare,
    the name pale when bare, silver and glowing when called); the four springs; the masons' night fire (build7's hearth, lit;
    gen11 lays its light, so none is added), logs to sit on, two lamps on stakes (flames), stone stacked for the morning.
  - **990-995** the baked shadows (one mesh), `AMB11[type]` (where the ambients find water and lamps), `lvl.act11`.
- **997-1068** `reedMesh`, `stoneMesh`, `blockMesh`, `wispMesh`, `tris11`.

### `src/world/build.js`
- **1219-1235** `ACT11` and `ground11(type)` (after ground10): reeds A meadow gold-going, B gravel as mud and pebbles, P
  dust, W crag warm; bridge A gravel as wet stones, B meadow as dark bank grass, P trail, W crag cold.
- **1391-1394** `act11`; `day7` true for 'reeds' (dusk reads as daylight there: the rock that frames the valley keeps its
  tone under the low sun instead of going black at the screen's corners), the Bridge reads as night (its rock darkens with
  height, as Act IX's); neither frees the code-made layers.
- **1495-1499** by the water: the Reedbeds' B layer up the banks (as the Floors), the Bridge keeps its gravel A by the water,
  on the bars and fords (as the gully). The bed under the flood stays dark (0.42).
- **1573** the ground's chain: `act11 ? ground11(L.type)`.

### `src/world/atmos.js`
- **108-117** `ATMOS.reeds` (dusk: sun [-26, 7, 2], warm orange moonI 1.9, rose-gold hemisphere, thin violet-blue fog,
  `day: true`, heroI 0), `reedsFight` (zoom 1.2), `ATMOS.bridge` (night: moon [24, 8, -2] silver-blue moonI 1.3, deep blue
  fog, heroI 14), `bridgeFight`.

### `src/gfx/fx.js` (the ambients only)
- **446-448** `export const AMB11 = {}` (build11 fills it per zone type: `{ wet(x, z), lamps [{ x, y, z }] }`).
- **565** the rates: reeds 0.05, bridge 0.06 (0.09 on quality 0).
- **594-612** `'reeds'`: midge clouds over the water, reed seed drifting east, a low warm haze (nothing additive).
  `'bridge'`: moonlit spray going with the current (additive), mist low on the water, moths at the masons' fire and lamps,
  cold dust.

## Provides
- `act11Level(L, lvl)` → `lvl.act11` = `{ type, light {dx,dz}, all[], baked,`
  reeds: `posts[{k,x,z,mesh,pulled,setPulled(b)}]`, `springs[{k,x,z,mesh,clear,setClear(b)}]`, `keystone` (Group;
  `userData.setNamed(b)`, `userData.top {x,y,z}`), `ring`, `bread` (`{x,z,mesh,ready,given,setReady(b),setGiven(b)}`),
  `river {mesh,calm,setCalm(b)}` (slows the flood), `reeds` (Group of InstancedMesh), `willows` (Group), `quarry`, `blocks`,
  `tents`, `kiln`, `hut`, `rim`, `foot`;
  bridge: `piers[{k,x,z,stone{x,z},mesh,read,setRead(b)}]`, `arches[{k,mesh,u (getter),setBuilt(u 0..1)}]`, `deck` (Group;
  `deck.setWhole(b)`: true closes every arch), `river`, `pool {x,z,mesh,calm,setCalm(b)}` (also slows the flood, thins the
  fords' water and the foam), `bars`, `fords`, `foam`, `lanes`, `lamps[{k,x,z,mesh,light,ready,lit,setReady(b),setLit(b)}]`
  (`light`: `{x,y,z,color,intensity:14,range:9,flicker}` for `addLight`), `nameStone {x,z,mesh,ready,called,setReady(b),
  setCalled(b)}`, `springs`, `fire {x,z,mesh,light}`, `camp` }.
- `shadowSet(max = 40, L = the last built layout)` → `{ mesh (Group: quads + heads), set(i, x, z, dx, dz, len, w, dark),
  count(n), max, n, L, quads, heads }`. A quad's foot at (x, z), len along (dx, dz), width w, lying on L's ground (clamped
  -0.25..0.6: on the flood's surface over water). `dark` 0..1 mixes it to near black and denser; the small light at its
  head shows only above 0.75 (a pinned shadow; world11's 0.5 for a Measured hero shows none). Upload happens in `count(n)`.
- `reedMesh()` → Group, foot at its origin: `userData.snap()` (top folds over, it sinks; hidden after 0.5 s; world11 hides it
  at 0.9 s), `userData.fall()` (tips over in 1 s, hidden at 1.25 s; world11 uses its own fall), `userData.reset()`.
- `stoneMesh(s = 0.45)` → Mesh of radius s (world11 passes its r 0.35-0.6 and stands it at y = r), `rotation.order` 'YXZ',
  `userData.r`.
- `blockMesh(s = 1)` → a column drum of new stone, radius 0.5 s, axis along x (rolls along z), `userData.setRoll(a)`
  (optional, for the Master Mason's block).
- `wispMesh()` → Group: a dark soft head and a tail of four following where it has been (in its own frame, so world11's
  `rotation.y` is fine); `userData.fade(k)`; its material is own (world11's `hide` disposes it).
- `waterScroll11(dt)`, `light11(type)` → `{dx, dz}` (the same formula as world11's `lightOf`), `tris11(obj)`.
- build.js: `ACT11` (exported set), `ground11` (internal). atmos.js: `ATMOS.reeds`, `reedsFight`, `bridge`, `bridgeFight`.
  fx.js: ambients `'reeds'`, `'bridge'`, `AMB11`.

## Uses
- gen11 (L, read on disk and run in node on 5-7 seeds): `S.riverLine [{x,z,w}]` (upstream first), `L.low`, `L.wade`
  (Uint8), `L.reeds [{x0,z0,x1,z1}]` (cells inclusive, all open floor), `L.trail`, `L.shade`, `S.willows {x,z,r,s}`,
  `S.blocks {x,z,r (blocked radius),s}`, `S.quarry`, `S.tents {x,z,rot}` and `S.hut {x,z,rot}` (gen5 `blockR`'s frame, the
  same as three's `rotation.y`), `S.kiln`, `S.masons {x,z,r}`, `S.npcs`, `S.arena`, `S.rimWall` (cell centres), `S.keystone`,
  `S.yardRing`, `S.yardBread`, `S.bridgeFoot`, `S.posts`, `S.springs`; bridge: `S.piers [{k,x,z,r,stone}]`,
  `S.arches [{k,x0,z0,x1,z1}]` (pier centre to pier centre, arch 3 to the south abutment's centre), `S.abutments
  [{x,z,hw,hd}]`, `S.ramp`, `S.bridgeLine`, `S.bars [{x,z,rx,rz}]`, `L.lanes [{x,z,dir,len,w}]` (x, z the top on the bank;
  dir: sin to +x, cos to +z), `S.pool {x,z,r}`, `S.lamps`, `S.nameStone`, `S.fire` and its light in `L.lights`.
- R (world.js, world11.js, read on disk): `act11Level(L, lvl)` called in `createZone` (world.js 243), before `act11Zone`;
  `shadowSet(SHADOW11.max)` once in `act11Zone` into `z.extra`; `set()` for each body every frame then `count(n)`;
  `waterScroll11(dt)` in `act11Tick`; the `look` handles as listed under Provides (`?.` everywhere); `reedMesh`,
  `stoneMesh(r)`, `wispMesh` shown with `show()` and hidden with `hide()`.
- build.js `bake`, `jitter`, `occlude`, `hash2`, `prism`, `WIND`; build7 `act7Prop('lookHearth')`; gfx `R.quality`,
  `R.time`; textures `tex('dot')`; genlib `groundY`; atmos `ATMOS[type].sun`.

## Asks
- **R, `src/game/world11.js`**, `on('lamp11', ...)`, after `it.look?.setLit?.(true);`: lay the lamp's light, kept so it can
  go: `if (it.look?.light && !it.src) it.src = addLight(it.look.light);` (import `addLight`, `removeLight` from
  `../gfx/gfx.js`). In `act11Enter` (bridge), after `it.look?.setLit?.(done);`: `if (done && it.look?.light) it.src =
  addLight(it.look.light); else it.src = null;` (leaving a zone clears every light). In `echo11Set`, in the lamps' loop:
  `if (it.src) { removeLight(it.src); it.src = null; }`; in `echo11Clear` and `guest11`'s `lay(... setLit(true))`: the same
  `addLight` as above. Without these the lamps burn with no pool of light (the look is otherwise whole).
- **R, `src/game/world11.js`**, `act11Enter`, in `if (z.id === 'reeds') {`: add
  `P11.keystone?.userData?.setNamed?.(!!F.act11); P11.river?.setCalm?.(!!F.act11);` (the masons cut the river's name on the
  keystone at the end; the flood runs slower after the act, §12). The Bridge's flood calms with `pool.setCalm` already.
- **R (optional)**, the Master Mason's rolling `block` (§9), if its look is world11's or ai.js's: `blockMesh(1.1)` is
  there (`m.rotation.y` its way, `m.userData.setRoll(dist / m.userData.r)`, y = `m.userData.r`).
- **T, `tools/act11.mjs`** (optional): `tris11(z.lvl.group)` counts what the zone draws, for the look gate's phone budget.

## Not checked
- Nothing was rendered or run in a browser: not the look of anything, not the shaders' compiles (the reeds' sway and
  normal patches, the shadow quads' `aDark` patch), not the frame rate on a phone, not co-op.
- Checked: `node --check` on the four files; the arch geometry numerically (ring under the deck for spans 6-30 m and the
  ramp); the shade and figure textures' alpha functions (clear at their edges); on real gen11 layouts in node (seeds 1, 7,
  42, 1234, 99999, 5, 77): the bridge's spans (ramp 14-16 m, arches 18-23 m, arch 3 15-16 m), the abutment masonry against
  the blocked rectangles (exact), every lane's head on the bank, the camp's props on floor, gen11's fire light found, the
  masons' bench placement, the reed and willow counts and the flood grid's size.
- Estimated triangles (from those layouts): the Reedbeds ~30k on quality 2 (reeds 6-12k, willows 9-13k, flood 2k, the rest
  ~8k) and ~17k on quality 0; the Bridge ~15k. Draw calls ~50 a zone, about half in view at once (Act X's gully ~40).

## Risks
- **The look is unseen.** Colours, fog, light strengths, the water's tone under ACES, the reeds' glow and the shadows'
  darkness are guesses; the reeds may read too bright or too dense for a foe's shadow on the ground under them to show.
- Drawn shadows lie on the ground under the reed blades: the hero's long shadow on the gold reeds darkens the ground between
  the blades, not the blades. If the store shot wants it on the reeds' tops, the bed density (`[0.55, 0.9, 1.1]`) or the
  reeds' height is the knob.
- The willows' and the bridge's drawn shade covers `L.shade` (the rule's shade) but is a stylised pool and band, not the low
  sun's true 15 m shadow; props' shadows are kept short (K11 2.6, piers 3.6 m) so the drawn shade never promises cover the
  rule does not give.
- Shared module state: `FLOW` and the shared water materials carry the calm state; world11 sets it on every entry
  (`pool.setCalm(done)`), and the Reedbeds' only with the Ask above.
- Props on open floor (the posts, the springs' kerbs, the ring's and bread's flat stones, the foundation stones, the
  hearth's floor, the bench) can be walked into a little; the tall ones are kept inside their blocked cells.
- The deck's height (5.2 m) and the camera's 15 m: the occluder dissolves what is between the camera and the hero, but a
  hero just beside the bridge may see much of it at once; the look gate may want the deck lower (`DECK`, `ARCH_Y`).

## Numbers for the look gate (stage E)
`ATMOS.reeds/bridge` (every field); `ground11`'s tints and hues; the flood tiles' colours, opacity 0.93/0.94, `FLOW`
(0.42 dusk, 0.5 night, calm 0.14/0.16, swirl 0.32), uv 7 m, the water at y -0.3, the fords' 0.62 and 0xc8d8ec, foam 0.7;
the actors' shadows (dusk 0x2a2046 at 0.56, night 0x0c1628 at 0.5, pinned toward 0x0a0614/0x02050a and x1.6 denser, the
head light 0.85 m 0xffd8a0/0xd8e6ff); the baked shadows (0x2a1f3c / 0x0a1222, alphas 0.24-0.45, K11 2.6, willow pools 1.25r x
1.1r moved 0.22r from the sun, the bridge band 4.8 m at 0.3); the reeds (density by quality, 1.0-1.6 m x 0.85-1.25, normal
(-0.45, 0.88, 0.1), sway 0.07); the willows' crown heights; the bridge's `DECK` 5.2, `ARCH_Y` 1.1, `RING` 0.8, `BW` 3.4, hump
0.35, the missing 22% each side, the rise's timing (stones over u 0-0.72, deck 0.55-1); the lamps' light (14, r 9); the halos
(0.5 additive); the ambients' rates and mixes.
