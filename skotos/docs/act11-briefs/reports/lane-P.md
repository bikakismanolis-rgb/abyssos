# Lane P: co-op and waking in place (Act XI)

14 December 2026. Files: `src/net/coop.js` (all but `VER`), `src/game/wake.js`, `src/ui/panels.js`, `tools/coop.mjs`
(its `act11` test). Built from the contract §1, §2.2, §6 (Co-op), §9-10 (Co-op), §13, as Act X's lines in the same
places. `node --check` passes on all four. Nothing was run in a browser (stage E).

## Built

**`src/net/coop.js`** (line numbers as the file stands now)
- **47-48** imports `act11Presence, guest11, snap11, measuredAt, SHADOW11` from world11.js (beside Act X's world10 line).
- **59-61** the protocol history: "13: Act XI's fields ... 'm11' ...". `VER` stays **12** (the release commit moves it).
- **614** `worldOf`: `a[10] = h.act11 ?? -1`.
- **683-685** `sendSnap`: `o.c11 = snap11(z)` on the host in an Act XI zone.
- **765-767** `actorEntry`: a Reed-man sent home (ai.js `reedHome11`, `a.home11`) is no longer sent as hidden (bit 2);
  it gets a new bit **65536** instead, so a guest sees it walk into the water (F's optional ask). Any other `a.under`
  is still bit 2, as before.
- **854-855** guestEvent `'h'`: a guest's blow on a Water-shade whose shadow is not held asks for the Shadow's hint
  once (`hint11`, below).
- **897-899** guestEvent `'u'`: the thing is found by kind alone for `FOLLOW11` (`reedK`, the Master Mason's reed, which
  follows him and so sits a moment apart on the two pages); every other kind is still found by place (0.6 m). The
  stand-in's reach of it (3 m or r + 0.6) is still the check.
- **909-911** guestEvent `'u'`: `USE11` kinds are done on the host by world11's own event, `emit(kind, it, G.zone)`, as
  Act X's `USE10`. Refused when `it.used` or `it.shut` (a basin before Asta's song).
- **953-962** host side, beside the Drink:
  - `on('measureGuest11', (peer, x, z, sec))` sends `['m11', x*10, z*10, min(sec, 15)*10]` (integers) to that guest
    alone (`relTo(peer, ...)`, the reliable queue, as a hit or a raise).
  - `on('stones11', (ln))` sends `['s11', ln.k]` to every guest (a lane of the River's Stones told; see Asks R1).
  - `hint11(P)` and `on('pinned11', (a, h))`: when a guest's stand-in pins a foe, or (above) her blow finds an unheld
    Water-shade, `['p11']` once a game per guest.
- **1011** `guestTick`: `reed11Follow()` each frame in the host's zone.
- **1016-1018** `WORLD` has `'act11'`; `OWN_FLAG` also keeps `shadowSeen11`, `measureSeen11`, `snapSeen11`,
  `stonesSeen11` in the guest's own record (hints given once; before this they would sit in the host's flags on her
  page and come back with every new world message).
- **1045** `onWorld`: `act11: act(a[10])`.
- **1066** `presenceAgain`: `if (act === 11) act11Presence(z); else if (act === 10) ...`.
- **1167** `onSnap`: `guest11(G.zone, o.c11)` (its five numbers made finite first).
- **1202-1207** `reed11Follow()`: on a guest's page the Master Mason is the host's puppet, not `z.boss` (a guest never
  spawns the boss), so world11's `reedFollow` does not move his reed there; this lays `z.act11.reed` at the living
  `mastoras` puppet. Without it the guest's reed waits at the arena's middle.
- **1264** `ZONE_BOSS`: `reeds: 'mastoras', bridge: 'stoicheio'` (a guest is paid the spared bosses as bosses, as Act
  VII-VIII's are).
- **1366-1378** `relEvent` on the guest:
  - `'m11'`: in the host's Act XI zone, alive, the reed within 24 m of her: `measuredAt(G.player, x, z, sec)` (her own
    reed planted, the buff, the toast once; her step on it is her own page's).
  - `'s11'`: `emit('stonesGuest11', G.zone, k)` on her page's bus (look only; nothing listens yet: Asks R1).
  - `'p11'`: `shadow11.first` once (her own `shadowSeen11`).
- **1393-1400** `NET.h.hitPuppet`: the shown bar and number of a guest's blow on a puppet follow the shadow rule by the
  pins world11 lays on her puppets (Water-shade x0.25, held x1.5; a held foe x1.35; a staggered boss x1.2). The blow
  sent is unchanged: the host's own count lands it. Factor 1 for everything outside Act XI.
- **1447-1448** `puppetEntry`: bit 65536 sets `a.under` (no target: actors.js `foes` skips it).
- **1630-1633** `USE_U` += `post11, pier11, spring11, ring11, bread11, reedK, lamp11, name11`; `USE11` the same eight;
  `FOLLOW11 = { reedK }`.

**`src/game/wake.js` 12-15**: `reeds`, `bridge` in `WAKE`, with a comment. Nothing else: the posts, piers and waters are
hero flags; the checkpoint is world11's (`act11Enter`: the camp, or the last post pulled or pier read); the two bosses
come back whole, as Act X's (no `ASLEEP` entry, as Act X's Lady: a save within 32 m of a boss's spot wakes at the retry
spot).

**`src/ui/panels.js`**
- **38-40** `watersBoon` (flags.waters11 and `BOONS[11]`) in `boonDesc`: the blessing reads its `.du` line once the Nine
  Waters are called (stats.js already gives x1.25). S asked for exactly this.
- **225, 229** `reeds`, `bridge` in the waypoints' `named` set and at the end of `all` (`wp.reeds`, `wp.bridge` exist).

**`tools/coop.mjs`**
- **4-5** `act11` in the names.
- **1720-1823** `async act11()`, Act X's helpers (`party`, `place`, `put`, `until`, `shot`), Act X-style fixtures
  (F9, F10 as tools/act11.mjs; RE, BR):
  1. Reedbeds (`quest=74`, `nopacks`, `nostory`): the guest's hand on post 1 (stand-in within 3 m, `it.use()`):
     `post11_k` on the host, then on the guest the flag and `it.used`.
  2. An open place in the low light (open floor along her shadow, no shade, no deep or wading cell, at least 40 m from
     the host, clear of posts, springs, camps and the arena), the guest there; a real `kalamias` spawned on the host 8 m
     to her side across the light, taunted to her stand-in (`tauntBy`, as a Challenge) with `measT = 1`. Then on the
     guest: `buffs.measured > 0` and a landed reed of hers in `z.act11.measures`; a picture (`act11-measured.png`) and
     `#buffs .bf.measured` on her row; her step onto the reed breaks it (buff gone), waiting up to twice more for another
     Measure if the first ran out.
  3. Bridge (`quest=77`, stones held: `act11.stoneT = 999` on the host): on the guest the pier is unread and `it.arch`
     exists (its `setBuilt` is wrapped to record u); the guest's hand on pier 1's stone: `pier11_k` on the host, then on
     the guest the flag, `it.used` and the arch raised to u > 0.95 (or `arch.u`).

## Provides

- Wire (protocol 13, all in coop.js): `o.c11` (world11's `snap11` array); world message `a[10]` = `hero.act11`; a guest's
  `'u'` for the eight kinds; reliable events to a guest `['m11', x10, z10, sec10]`, `['s11', k]`, `['p11']`; snapshot
  monster flag bit **65536** (a Reed-man walking home).
- Bus, on a guest's page: `stonesGuest11 (z, k)`: a lane k of the River's Stones the host has told.
- Bus listeners on the host: `measureGuest11`, `stones11`, `pinned11`.
- `wake.js`: `WAKE` has `reeds`, `bridge`. `panels.js`: the two waypoints, `watersBoon`.
- `tools/coop.mjs`: scenario `act11` (`node tools/coop.mjs act11 <outdir>`, BASE as the others).

## Uses (the shapes assumed)

- world11.js (R): `snap11(z)` → `[clock tenths, ring 2 | bread 4, lamps 1 << k, reed bare 0/1, name bare 0/1]` and
  `guest11(z, c)` reading the same; `act11Presence(z)`; `measuredAt(pl, x, z, sec)` with no fifth argument plants her own
  reed; `SHADOW11.{shade, shadePinned, take, boss.take}`; bus `measureGuest11(peer, x, z, sec)` (world11 `land`),
  `stones11(ln)` with `ln.k`, `pinned11(a, h)` (h the hero who pinned); the events `post11, pier11, spring11, ring11,
  bread11, reedK, lamp11, name11` each `(it, z)` and doing the deed on the host; `it.used`, `it.shut` (springs);
  `z.act11.reed` (the Master Mason's, `kind 'reedK'`). Tests also read `z.act11.{posts, piers, measures, lanes, light,
  stoneT, wisps}`, a measure's `{ target, x, z, landed, gone, reed }`, a pier's `it.arch.setBuilt`.
- ai.js (F): `measurer` targets `targetOf(a)` (so a taunt holds it on the guest), `a.measT`; `reedHome11` sets
  `a.home11` and `a.under`. data.js: `MONSTERS.kalamias`, `mastoras`, `stoicheio` (boss), `def.shadow11`.
- text11.js (S): `wp.reeds`, `wp.bridge`, `shadow11.first`, the `.du` lines of `BOONS[11]`. hud.js (R):
  `#buffs .bf.measured`. world.js (R): `ZONES.reeds/bridge.act === 11`. stats.js (F): `F.waters11` x1.25.

## Asks

**R1, `src/game/world11.js`** (so a guest sees the stones that strike her; today she sees only the tell line and the
splashes, which the fx mirror carries). Anchor: after the closing `}` of `export function laneTell(z, ln) { ... }`, add:
```js
// (co-op, a guest's page: a lane the host has told, net/coop.js 's11': its stones seen rolling down it here, look only:
// the blows are the host's; her first word of them too)
on('stonesGuest11', (z, k) => {
  const A = z?.act11, ln = A?.lanes.find((q) => q.k === k); if (!ln || A.calm || G.zone !== z) return;
  const pl = G.player, F = G.hero.flags;
  if (pl && !F.stonesSeen11 && laneDist(ln, pl.x, pl.z) < 14) { F.stonesSeen11 = true; later(0.2, () => emit('toast', t('stones11.first'), 'quest')); }
  later(D11(STONES11.tell), () => {
    if (G.zone !== z || !z.act11) return;
    shake(0.15);
    const n = rand.int(3, 5);
    for (let i = 0; i < n; i++) { const r = rand.range(0.35, 0.6), m = show(z, stoneMesh(r)); if (!m) continue; m.visible = false; m.position.set(ln.x, r, ln.z); m.rotation.order = 'YXZ'; m.rotation.y = ln.dir; A.rolling.push({ m, ln, r, off: rand.range(-ln.w * 0.32, ln.w * 0.32), t: -i * 0.14, dur: Math.max(0.45, ln.len / 12) }); }
  });
});
```
and in `stonesTick`, anchor `if (u >= 1) { s.done = true; if (G.zone === z) {`, make it `if (G.zone === z && NET.mode !==
'guest') {` (the host's splash already reaches a guest as fx; without this she gets two).

**R2, `src/game/world11.js`** (defensive). Anchor `function reedFollow(z) {`: add `&& !b.removed` after `!b.dead`, so
a stale local boss on a guest's page never pulls the reed away from coop.js's `reed11Follow`.

**Lead, stage E, `docs/act11-contract.md` §16**: write down the co-op shapes as built: `o.c11`'s second field is ring 2 |
bread 4 (bits 1 and 2 as `1 << k`); the three reliable events `m11`, `s11`, `p11`; the monster bit 65536; `VER` 13 in
the release commit.

## Not checked

- Nothing was run: no browser, no game, no `coop.mjs act11` (stage E). Only `node --check` on the four files.
- The test's open place, the real Reed-man's Measure on a stand-in, `reedMesh` on a `norender` page, the HUD row
  drawn by `shot`, and build11's arch handle (`it.arch.setBuilt`) are assumed from the code as it is today.
- A guest's touch on the ring, the bread, the lamps, the name stone and the reed (only posts and piers are in the test);
  the reed matched by kind; the Measure from the Master Mason (the same path as the Reed-man's); a guest's wake (a guest
  keeps no visit, as before).

## Risks

- coop.js now imports five names from world11.js. If R renames or drops one, the module link fails and the game does not
  load (story.js has the same risk). All five are there today.
- The stones stay unseen on a guest until R1 is in; `'s11'` is harmless meanwhile (a few bytes every 8-12 s while a guest
  is there).
- A guest's touch on `reedK` is found by kind; the reach check (stand-in within 3.6 m of the host's reed, so of the
  Master Mason) is what keeps it honest.
- The guest's bar and number for a blow on a puppet now follow the shadow rule by her own page's pins (an estimate);
  the host's life comes back with the next snapshot as before.
- The test needs a real `measurer` to Measure a taunted stand-in within ~30 s, and the 6 s Measure (Warden) to last
  through a picture; it waits again for another Measure if the first runs out.
- Found while reading, older acts, not changed (the rule: their behaviour stays): `ZONE_BOSS` has no `ridge`, `hollow`,
  `floors`, `gully`, so a guest is paid Acts IX-X's bosses as ordinary monsters and loses most of their items (a one-line
  fix: `ridge: 'mandra', hollow: 'chief', floors: 'kyra', gully: 'drakos'`, the zones' `bossSpot` kinds); Act X's
  `kerchiefK` has the same follow problem `reedK` had (a guest's copy waits at the arena's middle and is matched by
  place); panels.js has no `bowlsBoon` (Act X's blessing never reads `.du`, S found it too); a guest's hint flags of
  Acts VIII-X (`eyeSeen`, `muteSeen`, `whirlSeen` ...) still live in the host's flags on her page. The lead's to take.
- Not done (F's optional, cosmetic): the Master Mason's rolling cut block is ai.js's own mesh and is not mirrored; a guest
  sees its tell, dust and end through the fx mirror only.
