# Lane A (music and sound): report

Files: `src/audio/audio.js` (additions only: 357 lines added, one line changed, where `STING_TRIM` gains `memory11`; no
older theme, sound, trim or limit touched), `tools/audio11.mjs` (new). `node --check` passes on both.

## Built

- **audio.js 2025-2112, the sounds of §12** (end of `SFX`), each in the engine's `(v, t, p, pp)` form:
  - `shadowPin`: a dull knock in the ground (a low sine falling 96 to 44 Hz, earthy low noise, a dark whoosh).
  - `reedPlant`: a reed into mud (a wet suck with fast AM, a soft thud, dry leaves rustling).
  - `measured`: a thin low note (G2 on a triangle, sinking 6%, a faint high partial, a breath of air). A chill, no bell.
  - `reedSnap`: a dry snap, the cane's hollow tock, splinters.
  - `stoneRoll`: stones rolling down a bank (a rolling rumble with AM, nine knocks, clacks, a sub). It serves both the
    River's Stones (world11) and the Master Mason's rolled block (ai.js `rollBlock11`).
  - `riverHiss`: the water drawing back (a hiss sinking 2.8 to 0.65 kHz, gravel rattle, a low suck).
  - `nameCall`: a held voice rising and opening from o to a (196 to 262 Hz), a low chorus on D and A, the water low.
  - `springRun`: a gurgle, then a thread of water running, two soft clear notes rising (A5, D6).
  - The lamps keep Act IV's `lampLight` as it is (a soft whump and a warm glint), as world11 already calls it.
- **audio.js 2133 (`LIMITS`), 2153 (`TRIM`)**: rate limits and trims for the eight sounds.
- **audio.js 2155, 2322-2331, the sting `memory11`**: a memory of the old masons in moon-silver (a low chorus on D, the
  Bridge's own key; open strings under it; two clear notes falling A to D). `STING_TRIM.memory11` 0.85. Optional: story.js
  plays `memory` today, which also works (see Asks).
- **audio.js 2761-2912, the act's instruments** (before `THEMES`): `reed11` (one breath per phrase: the Reedbeds' cane
  pipe, or with `o.zurna` the masons' shawm, brighter and driven), `lyra11` (a bowed line through three body hollows, the
  bow's rasp, growing vibrato, slides, an optional open-string drone), `line11` (plays a `[midi, beats]` phrase on either),
  `pipeLine11` (the pipe's free phrase over the drone: 3-7 notes by step, resting on E, B or G, the Ousak turn F for F#
  on the way down, a quick turn before long notes), `reedDrone11`, `lap11` (the water at the bank), `cricket11`,
  `frog11`, `river11` (the flood's murmur), `waterDrum11` (a slow low drum like water against stone; `deep` for the
  Stoicheio), `hammer11` (the mason's hammer on a chisel), `CALL11` / `CALL11B` (the work song's call in 7/8).
- **audio.js 3942-4044, the four themes** (after Act X's `drakos`), each distinct from Act X's:
  - `reeds`: 63 bpm, no beat, E Aeolian. The cane pipe in free phrases over a reed drone on E, a soft pluck on each
    chord, the water lapping, crickets, now and then a frog. Fight: a frame drum at a slow walk, a low string on E.
  - `bridge`: 54 bpm, D Kurdi (Phrygian). The lyra's phrase with its open string every other chord, the slow water drum
    knocking at the piers, the flood's murmur, a warm strum when the chord turns (the lamps), a cold high note now and
    then (the moon). Fight: the drum closer, a low string on the root.
  - `mastoras`: 7/8 (2+2+3) at 232 eighths, A Hijaz (Phrygian dominant). The hammer on the chisel is the beat (one,
    three, the heave on five); the shawm calls the song every four bars and the masons' voices answer on the bar's chord.
    Phase 2: a low drum and the hammer's light taps. Phase 3: the call a fifth higher, brass on the heave, a string
    ostinato. `MOOD.daze`: the hammer still. `MOOD.rest`: one soft blow, then the rest motif alone.
  - `stoicheio`: 6/8 at 50, D harmonic minor, a chord every two bars. The deep water drum on the two beats, a sub drone,
    a long line rising a chord tone per bar on a dark horn and starting again from the bottom. Phase 2: the water figure
    and a low choir on u. Phase 3: strings double the line, the drum on every turn of the six. `MOOD.daze`: the drum
    still. `MOOD.rest`: one drum, then the rest motif.
  - Boss themes in Act X's form: `int: 'always'`, `MOOD.phase` from hud.js, `MOOD.rest` from world11 (the boss theme
    plays its rest, then world11 starts the zone's theme after 9-10 s), the rest motif untransposed (in key in both).
- **tools/audio11.mjs**: audio10.mjs for the four themes with its thresholds unchanged (12 s offline, incremental, mean
  of two; RMS above 0.0005, peak at most 1.0, within ±3.5 dB of `pass`, a rest only below +3.5; no console error). Also,
  in audio7.mjs's form: each of the eight sounds and the sting is heard (loudest 50 ms above 0.01) and does not clip, and
  each sound sits in the family's band (-25 to -7 dB).

## Levels, as Act X's convention needed (measured, not by ear)

There is no browser on this lane, so I measured with a small Web Audio emulator in Node that runs audio.js's own
`_renderOffline` (outside the repository: `C:\Users\bikak\AppData\Local\Temp\claude\s\808091367574\scratchpad\wa\wa.mjs`,
with `run.mjs` and `smoke.mjs` there). It covers the nodes audio.js uses, automation as the spec defines it, Chromium's
normalised oscillators, the convolver's normalisation, and the compressor's curve and makeup gain. **Calibration**
against Chromium's numbers in `docs/act7-briefs/reports/stageD-audio7.md`: `pass` -18.7 here against -18.9 there; the
deltas to `pass` of boss, town, drained, thaw, thawGreen, tarn, tarnGreen, kallisto, kelados and forest agree within
1.5 dB. Act X's four, which passed in Chromium, land here at floors -2.0/-1.4, gully -1.3/+2.2, kyra -2.7/-1.6 (rest
-7.5), drakos +0.7/+1.2 (rest -9.4).

Act XI, mean of four renders, against `pass` (-18.9 dB):

| theme | dB | delta | | theme | dB | delta |
|---|---|---|---|---|---|---|
| reeds | -18.5 | +0.4 | | mastoras phase 0 | -19.7 | -0.8 |
| reeds, fight | -17.8 | +1.1 | | mastoras phase 2 | -17.8 | +1.0 |
| bridge | -18.7 | +0.2 | | mastoras rest | -23.8 | -4.9 |
| bridge, fight | -18.2 | +0.7 | | stoicheio phase 0 | -18.9 | -0.1 |
| | | | | stoicheio phase 2 | -17.8 | +1.0 |
| | | | | stoicheio rest | -23.9 | -5.1 |

The gains follow Act X's sparse-theme convention: the quiet zone theme carries the larger gain (`reeds` 2.2, as gully's
3.2), `bridge` 1.8, the bosses 1.4 and 1.5 (Act X's 1.5 and 1.3). Each part was balanced by soloing it. Raw peaks (no
compressor or limiter) are within the shipped themes' range: mastoras 0.55-0.66 after its hammer was softened (Act X's
gully fight 0.87, floors 0.56), the others 0.42-0.66. Over 72 s each theme holds steady, with no source left sounding.

Sounds (loudest 50 ms, three renders): shadowPin -10.7..-12.0, reedPlant -15.0, measured -15.1..-15.6, reedSnap
-16.2..-16.5, stoneRoll -10.2..-12.1, riverHiss -12.0..-12.4, nameCall -10.5..-11.3, springRun -14.6..-16.1 (the
shipped sounds' median -13.9 here); sting memory11 -11.0 (memory -9.8, memoryIce -10.2).

Smoke test (emulator): all 49 themes in three moods, all 198 sounds and all 15 stings render with no error and none
is silent.

## Provides

- Themes (`Audio.music(name)`): `reeds`, `bridge`, `mastoras`, `stoicheio`.
- Mood keys read: `phase` 0-2, `rest` 0/1 (both bosses), `daze` 0/1 (both bosses: the hammer and the drum fall still).
- Sounds (`Audio.sfx(name, { x, z, vol })`): `shadowPin`, `reedPlant`, `measured`, `reedSnap`, `stoneRoll`, `riverHiss`,
  `nameCall`, `springRun` (and the shipped `lampLight`).
- Sting (`Audio.sting(name)`): `memory11`.
- Module-level (not exported): `reed11(v, seq, o)`, `lyra11(v, seq, o)`, `line11(th, t, mel, spb, play, o)`,
  `pipeLine11(th, t, ch, scale)`, `reedDrone11(v, t, m, dur, vel)`, `lap11(v, t, d, vel)`, `cricket11(v, t, vel)`,
  `frog11(v, t, vel)`, `river11(v, t, d, vel, top)`, `waterDrum11(v, t, vel, deep)`, `hammer11(v, t, vel)`, `CALL11`,
  `CALL11B`.

## Uses

Nothing from another lane's files. The calls already in place were checked: world.js `ZONES.reeds.music = 'reeds'`,
`ZONES.bridge.music = 'bridge'`; hud.js `OWN_THEME` with `mastoras` and `stoicheio` (so `bossIntro` plays the theme
and `bossPhase` sends `phase`); world11.js `Audio.mood({ rest: 1 })` at each rest, then the zone's theme after 9 or
10 s; the sound names in world11.js (lane R) and ai.js (lane F), which match this file's.

## Asks (both optional: without them everything works as it is)

1. `src/game/world11.js` (lane R). In `give11`, after the line `emit('mastorasStop', k, it);`, add:
   `Audio.mood({ daze: 1 }); later(5, () => Audio.mood({ daze: 0 }));`
   And in `on('lamp11', ...)`, after the line `emit('stoicheioLamp', it.k, it);`, add the same line.
   Effect: while the boss stands stopped for its 5 s, the hammer (or the water drum) falls silent, as Kallisto's drums
   do in Act VII. A theme change clears `daze`.
2. `src/game/story.js` (lane S). In `function memory11(z, n, it)`, the line `Audio.sting('memory');` (just after
   `const p = it?.x != null ? it : G.player;`) becomes `Audio.sting('memory11');`. Effect: the moon-silver memory sting
   in the Bridge's key. Only that one call: the file has other `Audio.sting('memory')` lines for older acts.

## Not checked

- `tools/audio11.mjs` has not been run: it needs Chromium and the dev server (stage E). Its numbers here come from the
  emulator, which agrees with Chromium within about 1.5 dB.
- Nothing has been heard. The owner should listen to the four themes and to `nameCall` before the act ships.
- The real-time path (the live engine's mood pass and timer) has not been run; nor the CPU cost on a phone, though node
  counts per second are like Act X's (the hammer is about 20 nodes a blow, 3-6 blows every 1.8 s).
- `daze` reaches the music only if Ask 1 is added.

## Risks

- The emulator is not Chromium. Every Act XI theme sits within ±1.1 dB of `pass` there, so even at its worst
  calibration error (1.5 dB) each stays inside the gate's ±3.5 dB.
- The emulator's compressor has no 6 ms lookahead, so its post-limiter peaks (0.6-0.98) overstate Chromium's. The gate's
  `peak <= 1.0` cannot fail: the limiter's ceiling is 0.98.
- The hammer's attack is mastoras' loudest moment. It was softened to a raw peak of 0.33 alone, but in Chromium the
  master compressor may still dip a little on each blow, as it does for Act X's drums.
- Older code calls sounds audio.js does not have, so they are silent, as they always were: ai.js `lureTone` and `spit`,
  light.js `torchOut`, world10.js `seedSpill` and `crow`. Not this act's, so not touched.
