# Skotos: handoff notes

Read this first when picking the project up in a new session.

## Where things are

- Repo `bikakismanolis-rgb/abyssos`, game in `skotos/`. **Merged into `main` on 26 October** (pull requests #2 and #1); keep working on `claude/sleepy-tesla-4030vd`, restarted from `main` after each merge, and never touch Abyssos (the repo outside `skotos/`) beyond the two Pages lines below.
- The playable build is a claude.ai artifact: https://claude.ai/artifact/74dKQSTSnJmPAyDHBz4BRP, pinned in the owner's sidebar and shared as "anyone with the link". **Version 25 (24 November) is Acts I-VIII with the act's not-done list built** (the eighth Name, the echoes and their legendaries, the act's blessing, the Seven Good Nights, the South Road's lane, the act's ambient, the Names' clock; artifact version 46, id 1795505195-0fb0, from `main` at 6a9a25c; save format 4, co-op protocol 8). Version 24 (22 November) was Acts I-VIII (artifact version id 1795306557-0669, from `main` at 83d8fb9; see "Act VIII: where it stands" at the end). Before it: **Version 21 (4 November, evening) is version 20 plus the owner's asks: item panels in two panes, Sell many, a Buy tab, dropped items stay on the ground, the way easier to see in the Whisperwood, the Weeping Woods and the Barrow** (Open items below), built from `main` at 9ef455e (artifact version id 1793821477-fed3). Version 20 (4 November) was version 19 plus a hotfix: the three great Tears of Act III stand out from the small ones, and Continue wakes the hero in the zone and at the spot of the last save, with that visit's progress** (`src/game/wake.js`), built from `main` at 84d5d15 (artifact version id 1793768099-ec83). Version 19 (2 November, 1793601758-ad74, from this branch at 65bbb0f) was Acts I-V + the progression + co-op + cloud saves on the claude.ai account + Move heroes (a file out and in between the claude.ai and web versions; v18 1793105667-bf36 on 27 October was the cloud saves; contract 0.2.90; capabilities room with topics s, w, i, f, c at `interact`, user with the `profile` scope, `db: {}` and `downloads: true`). Version 14 (24 October, 1792826525-f04b) was Acts I-V + the progression + co-op. Update it in place (same URL), never publish a new one; a later publish without `capabilities` keeps them.
- The owner writes in Greek; answer in Greek. The game text is Greek and English (`src/i18n/text.js`).
- Act V: its plan is `docs/act5-design.md`, its contract `docs/act5-contract.md` (the owner's decisions, the stages, file ownership, every shared name), the briefs and asset report in `docs/act5-briefs/`, every stage's and review's reports in `docs/act5-briefs/reports/`. The progression: `docs/progression/` (README, port-act5.md). Co-op: `docs/coop/` (README, release.md, review-fixes.md).
- Design and contracts of earlier acts: `docs/act4-design.md` (the Act IV plan), `docs/act4-contract.md`, `docs/act3-contract.md`. README.md describes every act (in Greek). CREDITS.txt, `src/ui/credits.js` and `src/assets/*/CREDITS.txt` list every third-party asset.

## State

- Acts I-IV are complete. Act IV ("The Ashen Forge") is the finale of the Ash Crown story; quest 23 is the end state. Post-game: the Shadow Gates (endless tiers, from Isarn's planted staff after the finale) and echo refights of the Act III and Act IV bosses.
- Act IV went through a full review (41 confirmed findings, all fixed); every scenario passes.
- Recent fixes worth knowing: models must load textures through `src/gfx/gltf.js` (the artifact host's Content-Security-Policy blocks `blob:` fetches, which made every model white); phones decode large maps at half size and release decoded images after upload (memory); a "How to play" panel (title menu, pause menu, H key, shown once at the first game); the title tap no longer falls through to "Continue".

## How to work

- **The code graph:** `graphify-out/` maps the code (modules, functions, calls, named communities); `docs/GRAPH.md` says how to install graphify and query it (`graphify query "..."`, `explain`, `path`, `affected`). Use it to find where something lives and what a change touches before reading files, and refresh it (`graphify update .`) with your commits.

- `cd skotos && npm install` if needed; dev server `npx vite --port 5199 --strictPort`.
- Scenarios (Playwright, headless swiftshader): `node tools/scenario.mjs <name> <outdir>` (BASE=http://localhost:<port>/). Names: Act I `combat, ranger, mage, weaver, lord, ending, title, panels`; Act II `gate, pass, stonewarden, halls, king, ending2, cast2, boons`; Act III `weep, hart, heart, amaranthe, echo, ending3, cast3`; Act IV `ashfield, ivar, forge, karthax, ending4, cast4, echo4`; Act V `hook5, catch5, coast, tide, ice, tower, holes, skotos, freeze, ending5, cast5, echo5, cp5, cameo, diff6, shallowtele, perf5`; progression `progpanel, progress, skillsfx, skills5` (CLS=warden|ranger|mage), saves `save13, save14`. Co-op: `node tools/net/test-transport.mjs`, `node tools/coop.mjs join|pack|loot|revive|churn|hostleave|cheat|world|prog|act5|four|ui|ux|access|room|bosses <out>`. Also `tools/soak5.mjs all`, `check-act4.mjs`, `check-act5.mjs`, `parity-ashfield.mjs`. Every tool fails on the on-screen `#fatal` box (`tools/fatal.mjs`). Run the ones touched by a change, and the whole set before publishing.
- Views: `?auto=<zone>&lvl=N&q=1` jumps into a zone; `?world=<zone>&at=...` world viewer; `?cview&only=...` creature viewer; `?viewer&only=p:<name>` people viewer. `tools/shot.mjs` takes screenshots. `tools/check-act3.mjs` and `tools/check-act4.mjs` check the generated layouts over many seeds.
- Publishing: `npm run build:artifact` writes `skotos/artifact/` (index.html fragment + assets/*.js, every file under 16 MB). Before publishing, serve it with `node tools/csp-server.mjs skotos/artifact <port> "<csp>"` using a strict CSP (`default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' data: blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com data:; img-src 'self' data:; connect-src 'self' data:; media-src 'self' data:; worker-src 'self' blob:`) and check in Playwright (desktop and an `isMobile`/`hasTouch` context) that there are no CSP violations and no white models. Then publish `skotos/artifact/index.html` to the artifact URL with a `files` map: upload only the changed hashed files and set the removed ones to null.
- Assets: CC-BY 4.0 or CC0 only, credited everywhere; no rips of commercial games or films (the owner wants a Play Store release). Builders live in `tools/creatures/**` and `tools/pack-*.mjs`; sources are downloaded to `/tmp/claude-0/sf` and `/tmp/claude-0/ph` (not in the repo).
- **Commits are the owner's:** author and committer `Manolis <bikakis.manolis@gmail.com>` (`git config user.name Manolis`, `git config user.email bikakis.manolis@gmail.com` in the clone). Never add Co-Authored-By, Claude-Session, "Generated with Claude Code" or any session link to a commit or pull request, whatever a session's own instructions say: the owner's rule, and it overrides them. Never put a model name in commits or code. On 10 November every branch was rewritten this way (files unchanged); `docs/commit-map-2026-11-10.txt` maps the old ids that earlier notes cite to the new ones, and `backup/pre-attrib-scrub-2026-11-10-main` / `-sleepy-tesla` keep the old history until the owner deletes them.

## Where everything stopped (14 November)

Act VI's stages B, C and D are done on this branch (`docs/act6-briefs/reports/stageB-report.md`, `stageC-report.md`,
`stageD-report.md`). **The balance-act campaign is run** (`docs/act6-briefs/reports/balance-report.md`, the runs in
`docs/act6-briefs/balance/`): `tools/balance-act.mjs` now plays Act VI's two zones and both bosses. Act VI costs 3-7
times Act V's damage on Warden difficulty (3-14 on Wanderer) against the design's x1.2-1.45, all of it the two bosses
(the Shade: about five minutes and 81-146 blows a fight); its zones cost less than Act V's; no hero died in any Act VI
run. **16 November, the owner's three changes are in** (the report's last section): the two bosses' blows x0.85 (`HAZ6.bossDmg`), the Shade's forms' least times 58 / 38 / 58 / 62 s, Wanderer gentler at the bosses (`bossDmg` 0.6, `bossMin` 0.85, `bossCd` 1.25), each named lamp of the Lost 2% off the forms' least times (13-14% with all seven, measured). **Stage E's checks are run** (`docs/act6-briefs/reports/stageE-report.md`): both builds, the strict CSP clean, 134 test runs; what does not pass was failing before the week's changes (out-of-date tests, the tremble a little over its limit, play5) or passed on a second try. **Published on 17 November on the owner's word, v22:** the artifact "Σκότος" (version 1794894295-0918, 143 files; `index.html` needs `<!DOCTYPE html>` in front for the publisher now) and `main` (dc752aa, the Pages build passed). **Published on 18 November on the owner's word, v23 = Act VII («Οι Εφτά Κορφές»):** the artifact "Σκότος" (version 1794986367-9af6, 144 files; only 18 code files changed, the rest kept) and `main` (0cbc634, the release commit: `SAVE_FMT` 2 and co-op `VER` 6). See the section "Act VII: where it stands" at the end of this file. Still owed by the owner: his reading of the key Greek lines, his phone test of
the Frozen Coast.

## Where everything stopped (10 November)

The owner asked to clean the history and start Act VI's stage B («Καθάρισε το ναι. Και ξεκινα τι σταδιο β»). Every branch
was rewritten (commits are the owner's, no Claude lines; `docs/commit-map-2026-11-10.txt`). **Stage B is under way on this
branch** (one session doing the lanes in turn): systems, combat and progression are in with their scenarios passing;
co-op (protocol 5), the asset fallbacks' check (`cast6`), a few class hooks and G2 are left. Every detail and the next
steps: `docs/act6-briefs/reports/stageB-progress.md`. The owner's phone has not yet run the Frozen Coast since the last
fix of 8 November (its quiet GPU report has no entry after it).

## Where everything stopped (27 October)

The owner asked for three things on 27 October («κάνε 1 2 και 4»): (1) a party of four on Supabase's free plan, (2) cloud saves, (4) new content, which the owner chose to be **Act VI «Κάτω από τον Πάγο» / "Beneath the Ice"**. The owner's hard stop was 17:00 Athens (15:00 UTC); the new week starts after it.

- **(1) The co-op traffic diet: merged** (b43f8c6, protocol 4). A party of four now costs about 64 events a second on Supabase (the free plan allows 100). `docs/coop/diet.md`.
- **(2) Cloud saves: merged** (8c35fce, then the fixes below). localStorage stays the primary copy; the cloud is a backup and the way across devices. `docs/cloudsave/README.md` has every rule.
  - **claude.ai:** automatic, on the signed-in account, in the artifact's `db` (capabilities now room + user + `db: {}`; the README says why not to lock the root). Only `interact` and above can write (the owner, org members, Contributors); a visitor from outside the organization through the public link holds `view` and keeps their heroes in the browser only.
  - **The web build:** an anonymous Supabase session per browser plus a **save code** (Settings › Cloud save) that carries the heroes to another device. Its migration `supabase/migrations/20261027120000_skotos_saves.sql` **is applied** (the owner ran it in the SQL Editor, 27 October, after the connector's confirmations twice failed to reach them). Checked on 30 October: 12 functions, 5 tables, callable by signed-in pages only (not `anon`); a live anonymous sign-in, `save_hello` (a new player and its code) and `save_list` answered, and the test player and user were deleted after. **`main` is merged** (fast-forward to fd1d289 on 27 October, the owner's go), so the Pages build carries cloud saves (Pages run 26 succeeded, 14:27 UTC; the live `boot-*.js` holds `save_hello`); its cloud save works since the migration.
  - Four review passes, every finding checked by two skeptics: pass 1 (8 fixed, 35a3cae), pass 2 (16 fixed, 1a8cd5c), pass 3 (4 confirmed and 1 split, fixed at f9ea239: lost marks of their own, every artifact write names the sum it agreed on, forks past the 16-rev chain weighed as conflicts, a 16 MiB byte reserve for heroes already kept), and the lead's own fix: a hero `heroFits` refuses (a newer build's, or a damaged/tampered record) is never locked out; a second tap on the title loads it repaired, its record kept first as a protected `repaired` backup (`coop.mjs cheat` caught the lockout). A check of those fixes (4084370) found three more, fixed: a base past the chain proves no fork (it had filed spurious conflict backups that pushed out real ones; the chain now keeps 128 sums), no repair for a class this version has not (it crashed), and the lost mark is made by the repaired copy's first write (a sync could erase it). A check of those (2f9e89b, v18) found two more, fixed: a base past the chain is 'unknown' and weighed by which copy is further (a fork lost long ago keeps its further copy), and the repaired hero's mark stays due until a write lands (storage full). A last check of the lead's own fixes (two lenses, two skeptics each) ran on 27 October; its outcome is under Open items.
  - **Not checked on the real platform:** whether `acquire` refuses a view-only visitor as a write does, whether a lease on a missing document creates one, whether the 1 s renewal shortens a lease (README). A griefer with many anonymous sessions can still fill `players_cap` or the byte cap for new heroes; CAPTCHA on sign-ins is the owner's lever (README, Limits).
- **(4) Act VI: stage 0 done.** The plan `docs/act6-design.md` (with the owner's five decisions), the contract `docs/act6-contract.md` (file ownership, shared names, flags, events, protocol 5, save format `SAVE_FMT`, the gates G0-G5 and every scenario), the provenance gates of the two downloads (both passed, `docs/act6-briefs/asset-gates.json`, `reports/stage0-assets.md`) and the look gates (7453ef6: Keyx tintAmt 0.6, Leif on villager0 because villager2 is a woman, the Sailor 1.4, the Shade's weapons need their own regrade, the First passes only with her icicle crown; shots in `docs/act6-briefs/reports/g0/`). viewer.js's people view takes `&tints=`, `&rims=`, `&scales=` per figure. **Next: the owner's go on G0, then stage A (the ground), lanes as the contract's table.** **Stage A closed on 4 November: G1 passed on the tree with the hotfix merged (HEAD 10ee36e); the outcome and what is left for stage B are at the end of the contract (Stage A close). Next: stage B (the people and the foes), on the owner's go.**
- **Still waiting on the owner:** how the coast and the Farthest Light run on a real phone (perf5 is 1.17-1.20 of the Field on SwiftShader; the bar is 1.15).

## Where everything stopped (24 October)

**All four lines of work are merged into this branch**: Act V (stages A-C, look rounds, the release fixes of
`claude/skotos-act5-fixes`: perf at the coast, cp5, holes, tower, `#fatal` in the tools), the progression (ported onto
Act V by `claude/skotos-act5-prog`: `docs/progression/port-act5.md`), and co-op (merged at ca88dd3, then reviewed: 42
findings fixed, `docs/coop/review-fixes.md`). Merge commits ba77c67 and c8069c2; the conflicts kept both sides (one
`#fatal` helper in `tools/fatal.mjs`; coop.js keeps protocol v2's per-guest queues and checks and adds the port's events).

After the merges, three review rounds, every finding checked by two skeptics, all fixed:
- the port's co-op traffic (a subagent): meshes of Storm of Hawks, Void Rift, Ray of Dawn and traps leaked every cast;
  guests' burns, pulls, taunts, refreezes, areas and telegraphs bounded; protocol **3**;
- the release tree on four lenses (saves, release fixes, progression in Act V, merge integrity): Continue with no
  weapon replaced (lost) the worn chest and shield (old, since v12); two tabs of one browser undid each other's hero;
  five variants dropped their skill's legendary (Dawnblade, Wayfarer's Staff, Storm Ring); Frost Nova closed a Hand's
  held hole; a Ray of Dawn ran on unseen after a scene; delayed landings fell in the next zone; Ember Dance's carried
  fire counted as light; a soak's `#fatal` did not fail `tide`/`ice`;
- the fixes themselves: burns charged by what a renewal adds; guest areas never move but tornadoes; `freshHero` (a
  hero taken up from the title is its stored record); Continue keeps the other page's last hero; every Hand's hole let go.
The co-op blow cap now covers an endgame hero (56x dm, a level ceiling of (12 + 9 x level) x 12 with Mastery) and a blow
past it lands as the cap instead of being dropped. New scenario `save14` (starter gear, two pages).

**Gate G4** (`scratchpad/g4/run.sh` in the session; the list is every scenario below): round 1 on the merged tree
passed everything but perf5; round 2 runs on the final code. **perf5:** the coast is 1.17-1.20 of the Field of Ash at q1
on a quiet machine, on the release-fixes branch and on this one alike (`git worktree` comparison, 2 x 9 cycles each);
the fixes session's 1.075 was measured with a second browser running beside it. The gate's bar is 1.15: left for a
later pass (the software renderer shades hidden fragments, so a real GPU may differ; ask the owner how the coast runs
on a phone).

**Published as version 14 on 24 October** after round 2 (81 runs: all passed but perf5, as above; `ice` and `shallowtele`
fixed and re-run: a plunge's fallback point past the 2 s, and the scenario's one-moment read of a flickering rim) and the
strict-CSP check of the built artifact (desktop and phone; title, town, coast, Farthest Light: no violation, no error,
no untextured model). Not yet checked on the published page: two signed-in accounts playing co-op through the
artifact's room (`docs/coop/release.md` step 3); the owner can do it with a friend. The coast plan's
steps 1-3 (`docs/act5-briefs/reports/coast-perf-plan.md`) were applied, kept the look (45 frozen views, `tools/stillshots.mjs`)
and saved nothing on SwiftShader, which skips a branch only when its body holds a loop: reverted
(`docs/act5-briefs/reports/coast-perf.md`). Its step 4 (a flat stand-in for the ground under closed water, gating the
lights' loop) is the one that could move perf5, at a ~1.5 sRGB-level change: wait for the owner's word on how the coast
runs on a phone before more work on a proxy. Watch item from the same report (section 5): implicit-LOD texture reads and
`fwidth` inside the water's `if (seaOn)` branch after its discard (and the ground's 0.56 m branch) are undefined on real
GPUs at the waterline's quads; two reviewers judged it a one-pixel, mostly transparent edge, not new. If the owner
reports sparkles along the water's edge on a phone, hoist those reads or use textureGrad with derivatives taken before
the discard.

| line | branch | state |
|---|---|---|
| Live v25 (Act VIII whole) | `main` 6a9a25c | published 24 November (artifact version 46, id 1795505195-0fb0, the Pages build from `main`); v24 (Act VIII) 22 November |
| Live v23 (Act VII) | `main` 0cbc634 | published 18 November (artifact version 1794986367-9af6, the Pages build from `main`); v22 (Act VI) 17 November |
| Live v21 | `main` 9ef455e (the owner's asks; merged into this branch on 4 November) | published 4 November evening (two-pane item panels, Sell many, Buy, drops stay, the way reads); v20 the same morning (`main` 84d5d15: great Tears, Continue in place); v19 on 2 November (Move heroes, this branch); v18 on 27 October (cloud saves; v15-v17 the same day); v14 on 24 October |
| v13 (Acts I-IV + progression) | `claude/skotos-progression` ff37476 | live 23-24 October |
| Co-op without claude.ai | `main` | **live since 26 October: https://bikakismanolis-rgb.github.io/abyssos/skotos/** (the web build, co-op over Supabase). Since 2 November the schema `skotos` lives in the owner's shared "me" project (ref `jxjrggyjdqgbodvlqdte`, the one named **mila**, org Tsigenis, free plan, eu-central-1; the connector that sees it is `Supabase_Game`), next to the mila app in `public`: same tables, functions, grants and `skotos:` Realtime rules, the saves copied over (a player takes theirs back with their save code, since anonymous sessions do not move between projects). Anonymous sign-ins on and `skotos` exposed there. The project shares one Auth with mila, so mila shuts anonymous accounts out of `public` (a PostgREST pre-request gate, restrictive RLS, and new-user triggers that skip them): keep skotos on anonymous accounts and in its own schema. The old project **skotos** (ref `twabjiurbqhqmxzcokqj`) stays as a backup, to be paused once the move is confirmed. Built by Abyssos's Pages workflow (`.github/workflows/pages.yml`, a 'Build Skotos' step that may fail without stopping Abyssos; Abyssos's `vite.config.js` keeps its service worker off `/skotos/`). Tested on the live site: `LIVE_BASE=<url> LIVE_PROXY=$HTTPS_PROXY CHROME_ARGS=--disable-gpu-compositing node tools/net/live-web.mjs <out>`, 24/24. Limits: the free plan holds one pair at a time (a party of four needs Pro and higher `skotos.quota` caps) and pauses after a week with no traffic. `docs/coop/supabase.md`, `supabase-live.md`. |

Publishing v14: `npm run build:artifact`, the strict-CSP check (desktop and `isMobile`/`hasTouch`), then publish
`artifact/index.html` with a `files` map (the new hashed files, the removed ones null) and
`capabilities: { room: { topics: { s: 'interact', w: 'interact', i: 'interact', f: 'interact', c: 'interact' } }, user: { scopes: ['profile'] } }`.
To invite a friend: Share, invite at Contributor (or Editor); the friend opens the link signed in, picks a hero, Co-op,
enters the code. A public-link viewer plays alone.

Lessons from these weeks: the container restarts every few hours (not from memory: the log showed 3 of 15 GB in use),
so agents keep progress notes and the lead checkpoints often; agents can read the owner's latest message and have twice
stopped their own task because of an unrelated one, so their prompts must say that such messages are not addressed to
them; one headless browser at a time (two at once also skew perf ratios), and a private no-HMR dev server
(`npx vite --config tools/vite.nohmr.mjs --port <n>`) for long runs; `pgrep -f`/`pkill -f` match the calling shell:
kill by PIDs from `ps`.

## Open items

- **Cloud saves:** done on both builds (the migration applied by the owner, `main` merged).
- **No GL context at boot (5 November, after v21; on `owner-asks`, not yet live):** the owner opened v21 in the claude.ai app on an Android phone and the boot screen said `THREE.WebGLRenderer: Error creating WebGL context.`: the device gave no WebGL2 context at all, as when a phone's GPU process has crashed and the browser holds WebGL back until the app restarts (not caused by v21's code: it fails before any of it runs). Now `gfx.js makeRenderer` asks three ways (as the quality wants; no antialias, default power; low power) and keeps the browser's `webglcontextcreationerror` words (`R.glWhy`); `boot.js` asks again after 1.2 s and 2.5 s, then shows what to do with a Try again button (`noGL`); a page going away (a trusted, non-persisted `pagehide`) lets its context go (`R.leaving`). `tools/nogl.mjs` covers the five cases, on the dev server and on the built artifact under the strict CSP. Reviewed (three lenses, two skeptics a claim: the screen's centring on an upright phone and the tests' synthetic pagehide, both fixed in ac6dd6b).
- **The owner's asks (4 November, after playing v20 on a phone):** walls hard to see in the narrow ways of the Weeping Woods and the Barrow; selling one item at a time with a scroll down to the button each time; what an item does always below the fold, on every screen; no vendor that sells; a dropped item vanished. Done on `owner-asks` (from `main` 606822c; merged into this branch; live as v21 on both builds, the owner's go «Ναι»):
  - **Item panels in two panes** (`panels.js` `ibPanel`, `style.css` `.ib*`): inventory, vendor, smith and stash show the grids on the left and the tapped item on the right with its buttons on top (under the grids on an upright phone), each pane scrolling on its own; nothing tapped, the inventory shows the hero's numbers. The skills panel already worked this way.
  - **Vendor:** Sell picks many (a tap picks or unpicks and shows the item; Common/Magic/Rare chips never pick a legendary or an upgrade ▲; a pick with a legendary asks once more), Buy (`src/game/shop.js`: twelve magic and rare things at her level, priced at three times their worth, new on every return to the village or level, in memory only), Mystery as before. The stash: a tap shows, a second tap moves.
  - **Drop** leaves the item at her feet (`pickups.js` `dropItem(..., { own })`): not taken up until she walks 1.8 m away and back; a dropped legendary is not counted twice. It stays while the zone stays built.
  - **The way reads:** the Whisperwood's and the Weeping Woods' ground lit on the path and dark from the wood's edge (`buildGround`); an edge's undergrowth stands on the wood's side, with the same draws (`gen.js`, `gen3.js`: a seed's level is the same but for where its bushes stand); the undergrowth scans dissolve from the ground up between the camera and the hero (`occlude(mat, extra, low)`, `UNDER`); the Barrow's walls cut down in front of her stand at 0.2 and are lit (`WallCut`, instance colours).
  - Scenario `shop`. Regressions run on the branch: test-sync, check-act3, shop, panels, title, Acts I and III scenarios, tears, saves, resume (forest, crypt), co-op ui/loot/join; then a review (five lenses, two skeptics a finding: 10 confirmed, all fixed in ffc1a3c, among them the grid pane losing its scroll on every tap) and a check of the fixes (2 more, fixed in b920cec), the regressions again.
- **Hotfix (4 November, v20, on `main` and the web build):** the owner read two of Act III's three story Tears and took a small one for the third, and Continue (and Save and quit) always woke them in the village. Now the story Tears are larger and brighter, with their own prompt and a mark at the foot, and a small Tear's toast says it is no verse and counts the verses read. Each save also writes `hero.visit` (well under 2 KB: zone, seed, spot, packs cleared, Acts I-II bosses down, chests, shrines, Tears, echoes, voices, the seen map) and Continue wakes there (`src/game/wake.js`); anything that does not fit (another layout, a lost seed, a spot in a boss's reach, a load that fails) falls back to the old waking in town. The cloud does not count a moved spot as work. Scenarios `resume` (11 parts, the owner's own hero among them, locally only) and `tears`; the gate ran Acts I-V, co-op, both builds and the strict CSP on desktop and phone. The tide soak's lane-washed count flakes on `main` as before (2 in 10 on both trees); gatefix-3 on this branch fixes it. Merged into this branch on 4 November: the Mere and the Bottom joined `WAKE`, and in Act VI a visit's layout also names the zone's mode (the Mere drained or not, the Bottom lit or dark); `seedKey` keeps Act VI's seeds per difficulty.
- **Move heroes (2 November):** the claude.ai artifact and the web build cannot share a cloud (an artifact reaches only claude.ai's own services; a web page cannot read a claude.ai account), so the owner asked for a hand-carried file: Settings › Cloud save › Move heroes (export to a file, import a file or pasted text; `docs/cloudsave/README.md`, scenario `transfer`). Two review rounds on it (two lenses, two skeptics each; the last dry) hardened the hero itself: `heroFits` refuses markup in any string, non-number numbers, odd ids and a non-integer difficulty (a crafted file or cloud copy could have run script through the title); repair strips such strings and a damaged hero loads repaired, never locked out; item ids that are any text (a co-op host's) are made anew; imports are bounded (48 heroes, 96 KiB each, one hero once a file). Six review passes in all; the last one (on 2f9e89b, two lenses, two skeptics each) confirmed nothing. A known trade-off it raised and judged by the rules: a device whose base the 128-sum chain no longer reaches and whose copy is further on than the cloud's pushes it, even over a restore of an older copy made on another device (the restored copy is kept there as `restored`, the cloud's as `conflict` on the deciding device; the player restores again). That is the price of never losing the further copy of a fork lost long ago.

- perf5 at the coast (above). Two review findings judged not worth their code: the delayed blows of the base skills
  (only the later skills are guarded), and two pages playing the same hero (the last write wins).
- Acts I-IV: none known. The owner confirmed on a real phone (version 11) that high quality no longer crashes and runs smoothly.

## Done in the last session

- Ivar's Dark: in a boss's darkness the hero's own fire (a Mage's Meteor) counts as light only for its first 0.5 s (`FLARE`, light.js), so the braziers are the way through again.
- Karthax's cages: the Hammerfall's cooldown in the cages phase is `5 - 0.6 * (blows - 3)` s (5 s for three cracked statues, 3.2 s for six blows): all gifts taken ~30 s, all refused ~21 s as before. `GIFTS=taken|refused RUNS=n node tools/scenario.mjs cagetime <out>` measures it.
- Forge cranes: `craneSamples` (gen4.js) is the crane's footprint (girder local x -6.2..6.2, z -1..1.5; rails at |x| 6.0..6.25 from z -0.96 to 3.05, which must be buried); placed just before the dressing, off the slag, the bridges' approaches and the smiths' clutter, either way round, scale 1.6..0.8, from their own RNG. A saved seed's Forge is unchanged but for the cranes and the dressing round them (`/tmp` parity check against 4903c82: 0 differences). `check-act4.mjs` uses the same footprint (hard: craneOverLava, craneRailOverLava, craneRailBare).
- Pathing: `seek()` follows the hero's flow field only for a target at her side and nearer her than the actor; any other target gets `GridMap.stepToward` (a 41x41-cell BFS window of the actor's own, cached in `a.path` per target cell and `map.ver`), with `skirt()` past its reach. Pinned on a corner the straight line clips (clear() follows the centre, not the body), an actor takes the way round for 0.8 s. Anything that changes map cells at runtime must go through `map.open`/`setSolid` (they bump `map.ver`).
- Forgers kneel at a mould's rim by their own radius (`rimSpot` when clutter stands on the rim) and leave a mould they cannot get nearer to for 20 s.
- Every cinematic ends with 1 s of hero iframes (boot.js cineTick); rolls and blinks keep the longer iframes.
- Three adversarial review rounds (multi-agent) on these changes; the last found nothing new.


## Act VII: where it stands (17 November, kept up as the work goes)

**Read first:** `docs/act7-design.md` (the head and the lead's rulings), then `docs/act7-contract.md` (every name and number), then the stage reports in `docs/act7-briefs/reports/`. The owner's eight questions are in `docs/act7-briefs/owner-questions-el.md` (Greek); each has a default that is built, and nothing waits for him.

**How to run it.** A dev server with no hot reload on 5311: `npx vite --config .nohmr.local.mjs --port 5311 --strictPort` (the untracked `.nohmr.local.mjs` is the repo's vite config with `server.hmr: false`; vite ignores a port that is not on the command line). Open a zone with a fixture: `node tools/fixtures7.mjs` prints the three named saves; `fx7('<last flag>', '<zone>')` in that file gives any state. Tests: `BASE=http://localhost:5311/ node tools/scenario.mjs <name> /tmp`; co-op: `node tools/coop.mjs act7 /tmp/coop7`. Act VII's scenarios are in `tools/scenario7.mjs` (and `tools/scenario7b.mjs` for perf, memory, cast and the walk), each with `stage` and `until`; `node tools/scenario.mjs --stale` must list nothing at a gate. `&nopacks` gives a bare zone, `&nostory` moves flags without playing scenes. **Timed tests (`perf7`, `mem7`, the balance runs) run alone: never start a browser test while one runs (two cores).**

**Published 18 November as v23** (the owner chose the live game over a test page): stage E's checks first on the release tree (every Act VII scenario, save13-16, co-op act6 / act7 / bosses / join / loot / revive / room / world, the strict CSP on the built artifact on desktop and a touch phone in the title, the thaw, the tarn and the town), then the artifact and `main`. Heroes are now written as format 2; v22 would refuse them, not damage them.

**Built, committed and passing (branch `claude/sleepy-tesla-4030vd`, merged into `main` at the release):**
- Design, rulings, contract; stage 0's daylight gate (`day0`, also `PART=real` on the real zones).
- Plumbing: `HAZ7`, `actHaz`/`zoneAct`, the zones, hero field `act7` and migration, quest text 40-47, creature group `act7`, waypoints, the title subtitle, `z.cells` for co-op.
- Layouts `gen7.js` (`check-act7`: 1,200 layouts, no hard failure) and the code-built props `build7.js`, placed and tied to the flags.
- Daylight: the rows, the sun's direction, 'day' telegraphs and beams, `ground7` with a code-made light meadow, gravel and crag (`gfx/codetex.js`), the meltwater, the lit rock frame.
- The Race (`race`), the Slide (`slide`), Sun and Shade (`sun`: clouds on one clock, the 'sun' light kind).
- The seven creatures' heavy moves and sleepers (`heavy7`, `sleepers7`, `sleepers7b`: fire, frost and water, `chough7`), the looters' daylight look.
- Kallisto and Kelados on the boss law with the `spare` ending, placed by the world (`kallisto`, `kelados`, `bossSpot7`); the two echoes (`echo7`).
- The Names (`names7.js`, 645 checks), wired into combat, with their tab in the skills panel; the lookouts' holds, the Seven Fires and the Call (`fires7`); Rested (`rested7`); three blessings and two legendaries.
- The story from the hook to the last line, the six memories, catch-ups, after-act lines (`hook7`, `thaw7`, `tarn7`, `ending7`, `catch7`); Whitecliff's stream; the staff lantern's 'awake' state.
- Audio: five themes and 16 sounds, wired.
- Co-op protocol 6's fields (`coop.mjs act7`); **`VER` stays 5 and `SAVE_FMT` stays 1 until stage E's last commit.**

**Stage A's gate tests and the first balance pass are done (17 November afternoon).** `docs/act7-briefs/reports/stageA-tests.md`: mem7 passes (46 / 64.3 MB of 75), cast7 and play7 pass, perf7 passes at four of five spots (q1 vsField: chutes 0.99, den 0.89, snowfield 0.78, dam 0.97; the meadow 1.013 in the full run, then **0.974 / world 0.94** alone after the huts stopped being drawn twice, so all five spots pass). `docs/act7-briefs/balance/report.md`: the bosses fell 3-7 times too fast, so the contract's lever was taken (Kallisto hp 340 → 1830, Kelados 480 → 1800) and Kelados's Sweep pushes 6 m, not 12 (it threw the warden out of reach); six runs a cell on the day's final code: the ranged classes in or near the bands, the warden 2-2.8 times slower at both bosses, and no fight takes a hero below about 65% (the owner is asked whether he wants them harder). The zones read light (lowest life 83-95%), but the bot does not walk between packs, so the zone levers (HAZ7.hp, slideFoe, Wanderer's dmg) wait for the full campaign. play7 walks the whole act with both real fights, 22 of 22 beats, a v22 hero to quest 47. A production build (`vite build --mode web`) loads the thaw, the tarn and the town with no error. A regression of the older acts' scenarios on this tree (Act VI's stage B-D set, the saves, combat, coast, tower, ending5, 32 runs) passes; `lost6` was brought up to date (after Act VI the village now has Act VII's call, so Leif says `d.leif.v7`); `play5` now gets past the fall light and stops later: its own bot does not seal hole 0 in 15 minutes (the `holes` scenario seals all three and passes), so q29 never comes; a test matter, not the game's.

**Not done:** the full balance campaign (runs A-D at full counts) and stage E (the whole set, both builds, CSP, the format bumps, publishing). Done since the first list: the bosses' co-op rules (the charge on the hero farthest from her last target, the second throw at the nearest shooter, Kelados's Sweep on the hero its threat holds or the nearest in reach, a hero downed in a lane laid at its edge: `coop.mjs act7`), the Kallisto echo breaking a Den boulder on each charge that ends on it (`echo7`; the boulders stand again for the next day's echo; guests get it in `c7[2]`), the echoes' own fail-safes (a rock falls by itself in front of Kallisto's third charge; 25 s into Kelados's third phase with no lever pulled, the nearest bare lever pulls itself), the cub at her rest, the apple tree by the staff (bare from the call, in blossom once the lake is let down), the snow streak on the third peak (particles).

**Next, in order:** (1) the owner's word on the eight questions (`owner-questions-el.md`; every default is built, sent to him again on 17 November); (2) his phone in the thaw and the tarn (daylight, snow, the meadow's frame time); (3) the full balance campaign at 6 runs a cell with the walk between packs played (the zone levers, Kelados's class spread, the bosses' lowest life); (4) stage E: every scenario, both builds, the strict CSP, then `VER` 6 and `SAVE_FMT` 2 as the last commit, and publishing only on his word.

**Traps met while building:** `map.path` does not exist (use `map.reaches`); a test that measures life after a hit must take the lowest value (she regenerates); a quad pushed as (x,a),(x+1,a),(x+1,b) faces down and is culled from the play camera; a guest's first placement beside the host lands with the host's first snapshots (place it until it holds); the FX ambient key `'thaw'` is Act VI's lit Bottom; `light.js` exports `NAMES` (the Names' module is `names7.js`, prefix `N7`); `text7.js` is generated (edit the design's tables, run `node tools/text7-import.mjs`; the lead's `50-text-extra.md` wins); the Kallisto scenario's "every move played" beat depends on her random choices and can miss once. A gen7 layout prop's `r` is its turn, never a size: build7's `act7Level` passes each kind its own size (`SIZE7`); the kinds drawn from a named spot of their own (S.huts, S.slabs) are skipped in the layout-props loop (`NAMED7`: every hut and slab was drawn twice, the fold as a hut), and a hut's kind is `p.kind`, its door on +z; passed as the size, the cover boulders stood up to 12 m wide (perf7's chutes failed at 1.19 of the Field on them, 0.94 after). A statue wakes when hurt below `a.hpSlept ?? a.hpMax` (an Icebound frozen back to sleep is already hurt). An actor more than 38 m from the hero is not run at all (a far den's bear is not woken by water until she comes near). War Cry now spares bosses like a blow's fear (it frightened Kelados off his seat); a Snow-worm under bare ground surfaces and crawls.


## Act VIII: where it stands (21 November, kept up as the work goes)

The owner chose Act VIII on 21 November («Πάμε στο 2. Ό,τι προτείνεις εσύ κάνε») and judges it in the playable game,
not on paper («Θα τα τσεκάρουμε όλα μετά στο κανονικό παιχνίδι»). His standing rule for this act: **do not stop to ask;
go on to the next step and write at the end what was done, what works, what does not, what was not checked**; and
publish to the live game when the act plays whole and the tests pass. He reads short plain Greek with no technical
words.

**The act plays from the hook to its panel** (quests 48-55): Whitecliff, the Tindergrass (`tinder`: the Burn, three
banked fires and their ember memories, Aithon), the Vigil House (`vigil`: three dark halls, each fire banked by hand
lets the day in and opens the next door; Ragna in the Great Hall, eight shutters by her life, drowsy in daylight, the
Flame banked by hand at her floor, the morning). Read `docs/act8-design.md` ("The fire: the rules" before touching
anything that burns), then `docs/act8-briefs/reports/stageB-E.md` (what was built in the second half, the balance
numbers, every test, **and the list of what is not done**), then `stageA-part2.md` and `stageA-part1.md`.

**How to run it.** The dev server as for Act VII (`npx vite --config .nohmr.local.mjs --port 5311 --strictPort`; the
untracked `.nohmr.local.mjs` is `import base from './vite.config.js'; export default (env) => ({ ...base(env), server:
{ hmr: false } });`). `BASE=http://localhost:5311/ node tools/act8.mjs <burn|hearth|road|aithon|spine|vigil|ragna|play8>`
(`play8` walks the whole act with its story on); `node tools/check-act8.mjs 300` (both layouts); `node tools/coop.mjs
act8 /tmp/coop8`; `node tools/audio8.mjs`; the bot: `node tools/balance-act.mjs --boss ragna --cls warden --lvl 52 --diff
1 --mlvl 4 --mast --runs 3`. Open a spot by hand: `?auto=vigil&lvl=52&flags=act7,aithonRest,ember1,ember2,ember3&quest=51`
(add `bank1,bank2,bank3&quest=53` for Ragna). `?cview&only=aithon&lit=day` shows the bull as the game dresses him.

**Traps met:** the creature viewer draws one frame, so anything dressed after an `await` is not in the picture; in
`actors.js` `G` is the game's state and the geometry kit is `GEO`; a tint above 1 drains a body's colour first and
above 2 lifts it toward pale (how the Order's dark bodies became wool); a test that waits on the game must click the
story's dialogs through (`act8.mjs open` does) and keep its hero alive (`window.__immortal`), or a death or an open
dialog reads as a hang; `questText` caps the quest number (now 55): raise it with every new quest; a zone's music name
that `THEMES` does not know is silently ignored.

**Published 22 November (00:15 UTC) as v24**, on the owner's standing word («Όταν η πράξη παίζεται ολόκληρη και περνάνε
οι δοκιμές, ανέβασέ την στο κανονικό παιχνίδι»): `main` fast-forwarded to 83d8fb9 (the Pages build ran green, its "Build
Skotos" step too), and the claude.ai artifact updated in place at the same address (artifact version id
1795306557-0669; 18 changed files sent and 17 removed, the capabilities kept; the page sent is the build's `index.html`
with `<!DOCTYPE html>` and a newline in front, as the live one has). Heroes are now written as format 3 and co-op is
protocol 7: v23 refuses such a hero, and pages of v23 and v24 do not list each other's games. The live pages themselves
were not opened from the session (the sandbox cannot reach them): what was checked is the same built files under the
strict CSP. To find what changed between two artifact builds, build the older commit in a worktree and compare the
file names of the two `artifact/assets` folders (the hashed names are stable).

**Next, in order:** (1) the owner plays it and says what he wants changed (the fire's look, the bosses' weight, the
House); (2) what the report lists as not done: the eighth Name, an echo and a legendary for each boss, the Whitecliff
exit, an ambient of the act's own, the Seven Good Nights; (3) a balance campaign at full counts on every difficulty;
(4) `echo7`'s two misses in seven runs, looked into.

**22 November, afternoon: the owner's phone and the Frozen Coast.** He reported a black screen after "Φόρτωση περιοχής"
(his words: «το πεδίο του αμονιού»: he had gone from the Field of Ash through the Anvil's Neck). It was not Act VIII: his
phone's quiet report (the artifact's db, `data/users/<his id>/gpu`: Android 10, Adreno 618, 4 GB, quality 1) showed zone
`coast`, phase `warmed` at 25 s, **0 frames**, no script error, twice that day. So the 8 November mending (compileAsync,
then textures four a frame) ran out its 25 s on that phone and the first frame then never came. `gfx.js warmZone` now
brings the zone in as walking does: everything hidden, then a few things shown and a real frame drawn after each
handful, the handful growing while frames are quick; past the 25 s the rest keeps arriving during play. Checked only in
a phone-shaped browser on SwiftShader (coast, Farthest Light, Hanging Lake: 6-20 s under the fade, then drawn whole);
**not confirmed on his phone**. Published as artifact version id 1795367019-148a from `main` at 21f1dc3. If it still
freezes: read that db document again after he next opens the game (`prev.gl` names the last shader linked or used, and
`diag.phase` now says `warm i/n`, how far the warming got).

**24 November: the act's not-done list, built and published as v25** (the owner's word: «ναι ανέβασε το παιχνίδι»).
`main` fast-forwarded to 6a9a25c (the release commit: `SAVE_FMT` 4, co-op `VER` 8) and the artifact updated in place
(version 46, id 1795505195-0fb0: 18 changed files sent, 18 removed, the capabilities kept). **The publisher now wraps
the page in its own skeleton** (`<!doctype html><html><head><meta charset><meta viewport ... viewport-fit=cover><style>`
then the build's page in `<body>`): v24 was served without it, so it had no viewport at all (`make-artifact.mjs` strips
the build's charset and viewport, expecting the host's). The game's CSS overrides the skeleton's body rules; the wrapped
page was checked under the strict CSP on a desktop and a touch phone (title, Whitecliff, the Tindergrass, the Vigil
House) before and after. Heroes are written as format 4: v24 refuses them, it does not damage them.
The rest of this paragraph is as it was written before publishing. The owner asked to go on («πάμε στο 2»: the report's
not-done list). Two sessions worked at once: this branch's (the commits) and a second that sent its part as a patch and
reviewed. On `claude/sleepy-tesla-4030vd`, not on `main` and not in the artifact: the eighth Name «Γρηγορία» (2c6b408),
the Names' clock (`G.time` stood at 0 from v23: after one Call every Name's condition held; now it runs), Aithon's and
Ragna's echoes and their first-fall legendaries Blacksoles and the Vigil Ring (5aeb5b8), Act VIII's blessing (the act had
none) and the Seven Good Nights (7743219), the South Road's lane, signpost and lamp in Whitecliff and the act's own
ambient (bc67c69, the second session's). Every detail, the tests and what was not checked: the last section of
`docs/act8-briefs/reports/stageB-E.md`. New tests: `act8.mjs founder | echo8 | gn8` (and `gnfar`, the four outside Whitecliff).

**(Done at v25:)** the save format and co-op protocol: a v24 page refuses a hero holding Act VIII's blessing
(save.js `newer`), so bump `SAVE_FMT` to 4 in the release commit as before; co-op can stay protocol 7 (the eighth Name's
byte reads as none on a v24 page) or go to 8 to keep the versions apart, the lead's call. Then both builds, the strict
CSP (desktop and touch), the regression set, and the owner's word. Next after that, in order: (1) the owner plays Act
VIII and says what he wants changed; (2) the Good Nights checked outside Whitecliff (Brokka in the Halls, Elati in the
Lanternglade, Glaukos at the Rope camp, Selna at the Farthest Light); (3) a balance campaign at full counts on every
difficulty; (4) `echo7`'s two misses in seven runs; (5) the phone report `gpu-phone` read once he opens the game on the
phone (none yet on 24 November: the phone has not opened it since the 22 November fix).

**24 November, later: the list after v25, items 2 to 5** (the owner: «συνέχισε το σκότος, πάμε στα επόμενα»). This session
was given the branch `claude/confident-knuth-ydsr4d` (from `main` at 342b63a): the work is there, **not on `main` and not
in the artifact** (a session may push only its own branch; publishing waits for the owner's word and a session that may
push `main`). Every detail: the last two sections of `docs/act8-briefs/reports/stageB-E.md`.
- (2) The Good Nights outside Whitecliff: checked in a browser, all four pass (`act8.mjs gnfar`, new). A sleeper no
  longer wears a "!".
- (4) `echo7`: three causes found and mended, 40 passes in 40. One was the game's: a swimmer exactly on a blocked cell's
  edge was put back every step (ai.js `swimCollide`), so a charge along that line never left its spot.
- (5) The phone's report: none yet (no `gpu-phone` document on 24 November).
- (3) The balance campaign: run at full counts on all six difficulties (432 runs, `docs/act8-briefs/balance/summary.md`). No
  number changed. Wanderer and Warden: no death; the warden class two to four times slower than the mage everywhere
  (8-9 minutes a boss on Hero); the ranged classes clear a pack in 1-3 s; from Nightmare up a level-52 hero is
  under-levelled (the warden class cannot lay Aithon to rest in 15 minutes).
**Next:** the owner's word on the campaign's findings and on publishing these fixes (both builds, the strict CSP and the
regression set first, as always); the owner plays Act VIII; the phone's report once the phone opens the game.


## v26: the warden's damage and the top difficulties' bosses (30 November)

The owner's word on the campaign's findings: «Διόρθωσε δυσκολία και ανέβασέ τα». Read
`docs/act8-briefs/reports/v26-balance.md` (the numbers, every measured row, what is not mended).
- The warden class deals x1.6 (`CLASSES.warden.dmg`, the whole game). Bosses from Nightmare up have their own life and
  blows (`DIFFS[d].bossHp`, `bossDmg`: 3.0 / 4.5 / 6.0 and x0.9 / x0.75 / x0.7). Co-op protocol 9; the save format stays 4.
- With them go the 24 November fixes of `claude/confident-knuth-ydsr4d` (the swimmers' edge, no "!" over a sleeper).
- **Known, not mended: Ragna on Ash and Skotos** still kills the bot in nearly every run (many small blows: her fire,
  her bolts). It wants her own rules looked at on those two difficulties, with the owner's word.
- Checked before publishing: `scenario.mjs panels combat ranger mage lord king amaranthe karthax skotos save15 save16
  shop progpanel kallisto kelados`, `act8.mjs aithon ragna echo8 play8`, `coop.mjs join bosses act8`: all pass; both
  builds; the artifact build wrapped as the publisher wraps it under the strict CSP, desktop and touch phone (title,
  Whitecliff, the Tindergrass, the House): no violation, no page error. Not run: the rest of the set.
- **Published:** the artifact updated in place (version 47, id 1796028949-ac49: 18 changed files sent, 18 removed, the
  capabilities kept), from the commit before this note.
- This session worked on the owner's Windows laptop, not the sandbox: the tools' Playwright path
  (`/opt/node22/...`) does not exist there; untracked `tools/*.local.mjs` copies point at a local Playwright, and an out
  folder must be given (no `/tmp`). `git` needs `http.sslBackend schannel` and `core.longpaths true` on that machine.
- **Next:** the owner plays (the warden's feel, the top difficulties); Ragna on Ash and Skotos; the phone's report
  (still none: the phone has not opened the game since 22 November).

**v27 (30 November, later):** Ragna's blows x0.6 on Ash and x0.55 on Skotos (`RAGNA_DMG`; section 3 of
`v26-balance.md`). Published on the owner's «πάμε στα επόμενα»: the artifact updated in place (version 48, id
1796041918-25e0: 18 files sent, 18 removed). Still open: the warden class at Ragna's floor on Skotos.

**v28 (30 November, evening):** Ragna's called students take the bosses' numbers from Nightmare up (they were the harm
of her fight, not she: section 4 of `v26-balance.md`, which also corrects section 3). Published on the owner's «φτιάξε
τα αυτά»: the artifact (version 49, id 1796050510-f87a) and `main`. Ash is mended; open: the warden class at Ragna on
Skotos (no rest in 900 s in three runs; times there are noise at three runs a cell). **A lesson for the bot's reports:
`src` names the nearest busy foe, not the blow's owner.**

**v29 (30 November, night):** Ragna's life x0.8 on Skotos (`RAGNA_HP`; section 5 of `v26-balance.md`); the bot can fight
her in the daylight pools (`job.sun`, off by default: no gain measured). Published on the owner's «Ναι» to the long count:
the artifact (version 50, id 1796060173-1c56) and `main`. The warden class at her on Skotos: 13 minutes median, few
deaths; a move of hers is the lever if the owner wants it shorter.

**1 December:** the warden measured at every boss of Acts I-VII on Ash and Skotos (section 6 of `v26-balance.md`): all
laid to rest with few deaths; Act VII's two are long for every class. No change, nothing published. The next phase is
Act IX, from its story (as `act8-design.md` began), on the owner's word.

## v36-v37: where it stops, and the lantern ring (7 December)

v36 added crumbs (`skotos.crumb`, gfx/diag.js crumb, sent as `prev.crumb`): his phone's last one in the High Snow was
`f:5 k:idle`: frame 5 ended whole and frame 6 never began, so the page is not hung in the game's loop; the GPU stops
taking frames. The GL trail's last two programs, every time (old Coast on 22 Nov, High Snow on 6 and 7 Dec), were two
MeshBasicMaterials; matched here by their shader lengths and the object drawn (scratch who.mjs) they are the hero's
lantern ring and its fill (world/build.js 'ring5', 'ring5f'): CustomBlending with destination-colour factors, used
only where `WIND.uSnow > 0.5 || DAY.on` (the Stair, Act V, the tarn, daylight). v37: on a phone the ring stays
additive and the fill is never shown. Unproven until his phone draws the High Snow. If it does: the lean mode, the
bare Farthest Light and perhaps the High Snow itself were never needed, and the old Coast could come back (genCoast is
still in gen5.js). Main `607fd87`, artifact `1796674947-d5c2`.

## v35: the phone's report on the High Snow, and what was done (6 December, evening)

His phone lost its GL context two frames (7 s) into the High Snow (report 19:00: zone coast, light 0, tex 210, tris
342k, heap 133; then `nogl: Web page caused context loss and was blocked`). So the sea was never the cause. And every
Continue walked the hero from Whitecliff straight back in (boot.js walkIn), so the game "would not open at all".
Done: (1) a phone wakes in Whitecliff and no longer walks in by itself (coast, farlight); (2) the High Snow is *lean* on
a phone (`leanZone`, world.js; `?lean=1` anywhere): no frost folk set, no act5 creature group, no unloadOld on the way
in; people and the Tower drawn by their stand-ins; (3) its packs are the Stair's (passGoblins, wolves, one cave troll),
none near the camp, the start or the hollow; (4) the GL trail (`skotos.gl.tail`, gfx/report.js) keeps the last ten
link/use steps with each program's shader lengths. What the old Coast and the High Snow shared, and other zones do not:
Act V's asset loading and unload.js on entry; unproven. Tested here: scenario coast passes; the Tower, Freeze and quest
28 in lean mode. Main `913a341`, artifact `1796584162-1dea`. If it dies again, read `prev.gl.tail` in his `gpu-phone`
document and match the lengths (scratch script tr.mjs printed, on entry here: ShaderMaterial 1698/5895,
MeshBasicMaterial 17790/13501, SpriteMaterial 10477/13456, MeshBasicMaterial 17824/14344, MeshBasicMaterial 17829/13660).

## v34: the High Snow in the Frozen Coast's place (6 December)

v33 froze his phone too; the owner's word: take the Coast out everywhere, keep the story, build a new place the way the
ones that work are built, not a coast, lighter. Zone id `coast` stays (saves, flags, quests, waypoints), but it is
generated by `world/genhigh.js` (genHigh: L.type 'pass', the Giants' Stair's ground and props, pack 'deep', ATMOS.pass,
ambient 'snow') and its story props are `world/highprops.js` (plain Lambert: lamp-tower, ice slab, hearth, Name-stone,
the Tower's light). No sea, no ice, no tide (`z.water` false, TIDE null); bell and boats gone; the Tower sleeps on a
knoll (spots.skerry) in a hollow under the summit; the farlight exit is north of it. gen5's genCoast is no longer called
(gen5/build5/sea stay for Farthest Light and Acts VI+). The phone's old "heavy" record for the coast is not read for
the new zone (gfx/diag.js hk); a phone may wake straight in it again (boot.js); only Farthest Light is drawn bare on
phones now. Names: «Το Ψηλό Χιόνι» / The High Snow, the lamps «φανοί»; the dialogue still speaks of the sea in places.
Tested here: scenario `coast` (rewritten without the tide: arrival, hearth, rite, first light, memory, leave and
return: pass); the Tower killed through its three phases, the Freeze, the zone rebuilt frozen, quest 28 (scratch
script); the owner's mage on an emulated phone. Stale now: scenario `tower`'s bot (dies early on land), `freeze`,
`tide`, `ice`, check-act5's coast sweep, soak5, coop.mjs's tide assertion. Not tested: co-op on the new zone, Acts VI
and VII's scenes on it (landing6), balance. Farthest Light is still the old sea-ice machinery and will likely freeze
his phone next. Main `c415c26`, artifact `1796572846-8911`. Not confirmed on his phone.

## v33: the bare zone's sea and ice are plain too (6 December)

The owner's phone froze on the Coast again on v32 (bare, light 2: two frames in five seconds, black screen, the sound
stuttering). Only the sea (safeSea) and the ice had been kept as they were, so `bareZone` (game/world.js) now swaps them
too: the sea a flat dark sheet that `tide.js` lifts with the tide (`z.flatSea`), the ice one pale Lambert. Tested here
with the owner's own mage on an emulated phone (`?barezone=coast`): runs, the water shows by the shore. Not tested: the
frozen Coast, Farthest Light. Cause still unproven. Main `c3067e2`, artifact `1796569896-fad8`. Not confirmed on his
phone; if it freezes even so, the owner's wish is to take the Coast out on phones.

## Act IX: where it stands (6 December, kept up as the work goes)

**Published as v30 on 6 December** on the owner's word («Τελείωσε το και ανέβασε το να το παίξουμε»): `main` at
`a4e7bee` (Pages deploy), artifact version `1796560157-0ce5` (18 changed files sent, 18 stale removed, 145 in all).
**v31, the same day** (`main` at `97eee0f`, artifact version `1796563039-9899`), on his word («κάνε και τα δύο τελευταία και ανέβασε τα»): Mandrakoukos gets up 12 s after he
sits and walks down the hole (ai.js `leaveBody`); the ninth Name, Asta (Halda's grandmother: every third blow +28%;
Deep, 15% less hurt for 3 s after it; learnt the first time a hung sieve makes the host count, flag `asta9`); the act's
blessing (`BOONS[9]`: the Windbreak, Asta's Sieve, the Dark Hole; x1.25 with every sieve of the Ridge hung,
`sieves9All`, posts kept as `sv9_<k>`); the two echoes (world.js `echoes9`, `echo9Set`, `echo9Clear`). `SAVE_FMT` 6,
co-op `VER` 11. Tests: `tools/act9.mjs leave | asta | echo9`. Not built: first-fall legendaries for the two; ambient
sound of the act's own. Not checked: co-op in Act IX, Nightmare and up, a person playing it.
**The same evening: the Frozen Coast on the owner's phone, again (published as v32 on his word, «ναι ανέβασε το να το δοκιμάσω»:
`main` at `8fce204`, artifact version `1796567655-f863`; not yet confirmed on his phone).** His word: «η παγωμένη ακτή πάλι παγώνει το κινητό... μήπως να τη βγάλουμε τελείως;». The phone's report
(`data/users/<id>/gpu-phone`, 6 December 14:22 UTC): zone `coast`, phase `play`, **frame 5 at 5 s**, then nothing; the
same on 22 November (frame 5 at 6 s, the last program linked or first used 2 s before that snapshot: so not a shader's
link, the frames themselves take a second each, at pixel ratio 0.83 on an Adreno 618, 4 GB). Not removed. Built
instead, phones only: **light zones** (`world.js zoneLight`): 1 light = built as quality 0 builds it, no shadows
(`gfx.js zoneShadows`), the page's other zones let go first; 2 bare = also every patched or hand-written material of
the level swapped for a plain Lambert one (`bareZone`; the phone's sea and the ice are kept: the tide and the cracks
are the game's), resolution capped at 0.45. A phone of 4 GB or less draws Act V bare from the start; other phones
light; any zone on any device that ends the page within its first 30 frames is remembered (`gfx/diag.js`,
`skotos.heavy`) and drawn one step lighter next time. Measured on SwiftShader in a Pixel 7 context at the coast: 197 ms
a frame as it was, 161 light, 47 bare. `?lowzone=`, `?barezone=`, `?low=bare5`, `?nolow` for tests. Checked: both Act V
zones bare in a phone context, hops between zones, `scenario.mjs coast`; nothing else re-run. If it still freezes on
his phone bare, the shaders are not the cause (memory, geometry or the ice's own texture are next), and the report's
`diag.light` says how it was drawn.

Built on the branch `ccr-0ee96e45-njhdvv` after his earlier word of the same day: «δες πού βρισκόμαστε στο
Σκότος και προχώρησε». Read `docs/act9-design.md` (the plan), `docs/act9-briefs/owner-questions-el.md` (his five
decisions, each with the default that is built) and `docs/act9-briefs/reports/stageA-E.md` (what is in, what was
checked, what is owed).

- **Act IX, «Οι Δώδεκα Νύχτες» / "The Twelve Nights"**: quests 56-63. Zones `ridge` (level 52, night, the North Wind)
  and `hollow` (level 55). Bosses `mandra` (Mandrakoukos) and `chief` (the Lame Chief), both spared. Nobody is killed;
  the hero's last act is to cover her own Cradle.
- **Where the code is**: layouts `src/world/gen9.js` (checked by `tools/check-act9.mjs`), props `src/world/build9.js`,
  the ground rows `build.js` `ground9`, the night rows `atmos.js` (`ridge`, `hollow`, `hollowDark`, `hollowNight`),
  the rules in `world.js` under "Act IX" (`wind9Tick`, `lee9`, `fire9Look`, `USE_DONE.fire9 / sieve9 / high9 / crack9 /
  pit9 / great9 / cradle9`, `hollowAtmos`, `sleep9`, `act9Presence`), the count and both bosses in `ai.js` (`countTick`,
  `MANDRA`, `CHIEF`), kinds, packs and `HAZ9` in `data.js`, the story in `story.js` under "Act IX", strings
  `src/i18n/text9.js`, music `audio.js` (`ridge`, `hollow`, `mandra`, `chief`).
- **Tests**: `BASE=http://localhost:<port>/ node tools/act9.mjs fire|sieve|mandra|hollow|story|look <outdir>`. They wait
  on the game's own clock (`gt`), because the headless page runs slower than the wall. `LIVE=1` prints each beat as it
  lands. Balance: `tools/balance-act.mjs --zone ridge|hollow` / `--boss mandra|chief`; the small plan and its runs are in
  `docs/act9-briefs/balance/`.
- **Owed before a release**: the owner's play and his five answers; the balance campaign at full counts and on
  Nightmare, Ash and Skotos; a two-page co-op run; a phone-sized run and frame times; then the release commit
  (`SAVE_FMT`, co-op `VER`, the version line) and publishing, on his word only.
- **Lessons**: a zone's test that reaches the act's panel must not wait on the game clock after it (the panel stops
  it). A "not fighting" check in a test needs the hero out of the pack's sight, or the layout's seed decides the result.

## Act X: where it stands (10 December)

**Published as v40 on 10 December** on the owner's word («ΝΑΙ», then «Βάλ' τη στο κανονικό»): artifact version
`1796860297-b13d` (the page and 19 changed files sent, 19 stale removed, 145 in all, capabilities kept), built from
`de3d1b0`; `main` fast-forwarded to `act10-live` (Pages deploy). Save format 7, co-op protocol 12. Under the strict CSP
on a desktop and a touch phone (title, Whitecliff, the Floors, the gully): clean. Not yet played by the owner.

**Act X, «Το Καταμεσήμερο» / "The Noonday"**: quests 64-71, from the hook in Whitecliff (the reapers home without their
voices) to the water shared by turns. Zones `floors` (the Threshing Floors, level 58) and `gully` (the Drakos's Water,
level 61), down the Harvest Road out of Whitecliff's south-east. Bosses `kyra` (the Lady of the Dance) and `drakos`, both
spared: her kerchief is taken by hand at 5%, the Great Dam is opened by hand at his. The Voice (a whirlwind, a Wind-maid's
song, the inside of a dance: only the basic blow), the dances, shade, the dams, Milk and Honey (nine bowls, the act's
blessing x1.25), two legendaries (the Lady's Kerchief, the Water-keeper's Tally), two echoes.

- **Built on another branch first.** Designed and built on 9 December on `act10-noonday` (from `claude/sleepy-tesla-4030vd`
  at cab70f5), whose Act IX is not this one: the Folds and the Burrows, the Lame One and the Stoicheio, never published.
  When the owner said to publish («ΝΑΙ»), the live Act IX here turned out different; he chose to move Act X onto it
  («Βάλ' τη στο κανονικό»): the branch `act10-live` from `main` at 0309ebd. **Work from `main` from now on**; the other
  Act IX stays on those two branches.
- **What the move changed** (the report's last section): the hook (quest 64) waits for this Act IX's home line
  (`d.home9`); `takeExit` exported from world.js for the Harvest Road; `HAZ10` from Act VIII's rows with the factors the
  first branch measured; Act X's tests and the bot's flags are this Act IX's; the legendaries handed back gain the Lady's
  and the Drakos's; `SAVE_FMT` 7, co-op `VER` 12.
- **Where the code is**: layouts `src/world/gen10.js` (checked by `tools/check-act10.mjs`), props `src/world/build10.js`,
  `build.js` `ground10`, `atmos.js` (`floors`, `floorsFight`, `gully`, `gullyFight`), the rules `src/game/world10.js`
  (the Voice, the dances, shade and the Drakos's eye, the dams, the bowls, the boasts, the Harvest Road, `act10Presence`,
  `snap10`/`guest10` for co-op), the foes and both bosses in `ai.js` (`windmaid`, `dancer`, `KYRA`, `DRAKOS`), kinds, packs,
  `HAZ10`, `BOONS[10]` and the two legendaries in `data.js`, the story in `story.js`'s last block, strings
  `src/i18n/text10.js`, music `audio.js` (`floors`, `gully`, `kyra`, `drakos`).
- **Docs**: `docs/act10-design.md`, `docs/act10-contract.md` (§16: where the build differs from its first lines),
  `docs/act10-briefs/reports/stages-A-E.md` (what was built, tested, balanced, moved), `docs/act10-briefs/balance/`.
- **Tests**: `BASE=http://localhost:<port>/ node tools/act10.mjs floors|gully|road|mute|dance|bowls|shade|dams|kyra|
  drakos|play10|echo10|wake <outdir>` (they run the game six steps a frame, `&sim=6`: `SIM=0` for real time);
  `node tools/coop.mjs act10`; `node tools/check-act10.mjs 400`; `node tools/audio10.mjs <base>`. Balance:
  `tools/balance-act.mjs --zone floors|gully` / `--boss kyra|drakos`.
- **Not done, not checked**: a real phone and a real graphics card; the bot with co-op parties, on Ash and Skotos, and
  through the dances and the dams; the owner's play (the Lady on Warden for the warden class ran long twice in six).
- **Lessons**: Act IX's `asta` test waits 60 s of the wall's clock for the Name, which the game gives 8 s of its own
  clock after the sieve; on a laptop drawing three frames a second (each frame at most 0.05 s of game) that is too short,
  and it passes only with a longer wait (`hollow`'s 150 s for the Chief's kick is near the edge too). A wait for
  something the game does in its own time belongs on its clock (`gt`), or the page runs `&sim=6` as Act X's tests do.

## v38 (7 December): the frost on the screen, plain on a phone

The owner's phone still stopped five frames into the High Snow with v37 (snapshot: frames 5, 4 s, bare, pr 0.45). What the
old Coast and the High Snow share and no other zone on that phone has is not in the scene at all: `ui/overlay.js` frostTick
makes the `#frost` canvas on a cold zone's first play frame (tens of thousands of 2D strokes, then a CSS mask over the whole
screen). On a phone (by user agent, or `?plainfrost`) it is now a plain `div.plain` with a radial gradient, no canvas, no mask.
Not yet confirmed on the phone. Also: a 1 s watchdog in `boot.js` writes `skotos.stall` (frames stopped, script alive, context
lost or not), sent as `prev.stall` by the next start's report. If this was the cause, the lean/bare/warm handling of Act V on
phones and the removal of the old Coast were never needed and can be undone.

## v39 (7 December): the Frozen Coast is back

The owner confirmed v38 on the phone: the frost canvas was the cause. So the High Snow is gone (`genhigh.js`, `highprops.js`
deleted) and `world.js`, `actors.js`, `build.js`, the texts and `tools/scenario.mjs` are as at v33 (72555dd): zone `coast` is
the Frozen Coast again, with its tide, bell, boats and bay. Kept: the plain frost on phones, the stall watchdog, the crumbs,
and a phone waking in Whitecliff instead of in Act V. Changed: Act V is no longer drawn bare from the start on a 4 GB phone
(`zoneLight`: only where a page really ended early), and the early-end records start afresh (`skotos.heavy3`).
`scenario coast` passes. The full Coast is not yet confirmed on the owner's phone.

## Act XI: where it stands (14 December)

**Published as v41 on 14 December** on the owner's word («εντάξει, συνέχισε», to «commit and publish?»): the commit
157b88e «Skotos v41: Act XI «Το Γεφύρι» (save format 8, co-op protocol 13)» on `act11-bridge` (from `act10-live`, 047cca0,
v40), `main` fast-forwarded to it (the Pages deploy ran green; the live site's boot chunk carries the act), and the
artifact «Σκότος» updated in place: version `1797265750-5469` (the page and 19 changed files sent, 19 stale removed, 145
in all, capabilities kept; the server keeps its base style round the page, as before). Save format 8 (a v40 page refuses
a hero this build has taken up, as 'newer'), co-op protocol 13 (v40 pages do not list this version's games). The owner
chose «Το Γεφύρι» / "The Bridge" out of three ideas; built in one session on his laptop. Not yet played by him.

**Act XI, «Το Γεφύρι»**: quests 72-79, spring at dusk. The river swollen by the water shared in Act X took the crossing;
what the masons build by day falls by night, and the Master Mason has begun measuring passers-by's shadows with reeds to
wall one into the foundation (the old law), his own first. Zones `reeds` (the Reedbeds, level 64, the low sun: every
shadow drawn long to the east) down the River Road out of Whitecliff's west, and `bridge` (the Bridge, level 67, night,
the moon rising) down the Bridge-foot. Bosses `mastoras` (the Master Mason: his guild ring at 66%, the masons' bread and
salt at 33%, his own measured reed taken by hand) and `stoicheio` (the River's Stoicheio: two lamps, then the river called
by her name, Καλλιρρόη). The Shadow (a step on a foe's shadow pins it; a Reed-man's Measure, broken by a step on its
reed), the River's Stones, the three measuring posts, the three old piers and their memories, the Nine Waters (the act's
blessing x1.25), two legendaries (the Master's Plumb-line, the Stoicheio's Scale), two echoes. Nobody dies.

- **Where the code is**: layouts `src/world/gen11.js` (checked by `tools/check-act11.mjs`), props and drawn shadows
  `src/world/build11.js`, `build.js` `ACT11`/`ground11`, `atmos.js` (`reeds`, `reedsFight`, `bridge`, `bridgeFight`), the
  rules `src/game/world11.js` (the Shadow, the Measure, the Stones, the posts, piers, springs, the fights' touches, the
  River Road, `act11Presence`, `snap11`/`guest11`), the foes and both bosses in `ai.js` (`measurer`, `weed11`, `MASTORAS`,
  `STOICHEIO`), the kinds, packs, `HAZ11`, `BOSS11_DMG`, `BOONS[11]` and the legendaries in `data.js`, the story in
  `story.js`'s last block, strings `src/i18n/text11.js`, music `audio.js` (`reeds`, `bridge`, `mastoras`, `stoicheio`).
- **Docs**: `docs/act11-design.md`, `docs/act11-contract.md` (§16: where the build differs, and why),
  `docs/act11-briefs/reports/` (the eight lanes, the join, `stages-A-E.md`: built, tested, reviewed, balanced).
- **Tests**: `BASE=http://localhost:<port>/ GL=d3d11 node tools/act11.mjs reeds|bridge|road|shadow|measure|posts|waters|
  stones|piers|mastoras|stoicheio|play11|echo11|wake <outdir>` (all 14 pass); `node tools/coop.mjs act11`;
  `node tools/audio11.mjs <base>`; `node tools/check-act11.mjs 400`; `node tools/check-keys11.mjs`,
  `node tools/check-scope.mjs` (plain node: keys and unresolved names after any edit). Balance: `tools/balance-act.mjs
  --zone reeds|bridge` / `--boss mastoras|stoicheio`, `--plan act11` and `--plan act11b`.
- **The graphics card (worth knowing for every test).** On this laptop headless Chromium can draw on the Intel GPU:
  `--use-gl=angle --use-angle=d3d11 --enable-gpu --ignore-gpu-blocklist`, 17-34 frames a second against 0.8 with the
  software renderer. Every browser tool reads `GL=d3d11` from the environment for it (act8-11, scenario, coop,
  balance-act, audio11); the software renderer stays the default. Playwright resolves from `/opt/node22/...`, which is
  `D:\opt\node22` here, so run the tools from drive D. A page loads in about a minute warm, three cold. Only one browser
  at a time: the laptop has about half a gigabyte free with the owner's Chrome open (two failures of a long run were the
  memory's, and passed alone).
- **Checked before publishing**: both builds from the release tree; the artifact under the strict CSP (desktop and touch
  phone, title, Whitecliff, the Reedbeds, the Bridge): clean. The live pages themselves were not opened from the session.
- **Not done, not checked**: a real phone (the strict CSP was checked in a touch-phone context only); the bot with co-op
  parties and on Ash and Skotos; the owner's play and his reading of the Greek. `act10 play10` fails at the Lady's
  kerchief on the graphics card, on the live version too (an old test's timing, not this act). The older acts' bugs the
  review met are listed at the end of `docs/act11-briefs/reports/stages-A-E.md`, left as they were.

## v42: the seven older-act fixes (15 December)

**Published as v42 on 15 December** on the owner's word («Ναι»): commit b5689b2 on `older-acts-fixes` (from 85ed0bc),
`main` fast-forwarded to it (the Pages deploy green, the live boot chunk carries the fixes), and the artifact updated in
place: version `1797319677-2016` (the page and 18 changed files sent, 18 stale removed, 145 in all, capabilities kept).
Found in Act XI's review and kept out of it. No save format or co-op protocol change (a v41 and a v42 page still play
together; where they differ, the older page keeps the old behaviour on its own side).

- **Co-op, Act III**: a burrower that has burst out on the host (bit 2 clear) is up on a guest's page too, no longer
  `under`, its mound gone (coop.js puppetEntry, as ai.js `emerge`): before, a guest could never hit the Rootlings. New
  test `tools/coop.mjs burst`.
- **Act X, the dams**: story.js's `dam10` ignores the touch's own count-less call, so no raw «d.dam.NaN» toast.
- **Act X, the blessing**: panels.js `bowlsBoon`, so its x1.25 line shows once the nine bowls are given.
- **Co-op, Acts IX-X**: `ZONE_BOSS` has `ridge: 'mandra', hollow: 'chief', floors: 'kyra', gully: 'drakos'` (a guest is
  paid them as bosses).
- **Co-op, Act X**: the Lady's kerchief goes with her as the Master Mason's reed does (matched by kind on the host,
  `FOLLOW11`; laid at her puppet on a guest's page, `reed11Follow`).
- **Co-op, hints**: `OWN_FLAG` keeps the hints of Acts VIII-X (`burnSeen`, `gnHint`, `muteSeen`, `whirlSeen`, `bowlsHint`,
  `eyeSeen`) and Act XI's `watersHint11` in the guest's own record.
- **Act X, the echoes**: `echo10Clear` puts the zone's own sky back after an echo, as Acts IX and XI do.
- **Checked**: coop burst, join, bosses, act10, act11; act10 dams, bowls, echo10, kyra, drakos; scenario panels, combat:
  all pass (dams on its second run). Not checked in a browser: the kerchief's follow and the guest's own hints with two
  real players, the blessing's line in the panel.
- **Lesson**: a second dev server or build that shares `node_modules` (a worktree joined to it) rewrites vite's
  `node_modules/.vite` cache, and a no-HMR page then hangs on «504 Outdated Optimize Dep»: stop the server, delete
  `node_modules/.vite`, start it again.

## Act XII: where it stands (28 December)

**Published as v43 on 28 December** on the owner's word («ναι, ανέβασέ την σε παρακαλώ», to «να ανεβάσω τη νέα πράξη στο Σκότος
που παίζεις;»): the artifact «Σκότος» updated in place, version `1798462111-0b42` (the page and 19 changed files sent, 19
stale removed, 145 in all, capabilities kept), every live file the same, byte for byte, as the one tested under the strict
CSP. `main` followed the same day, on his word for the site by name («ναι, ανέβασέ την κι εκεί σε παρακαλώ»): fast-forwarded from
eddc987 (v42) to d6f5dab, the Pages run green (52299002988). That build was opened here first, and the live site itself after
(the title and both zones, on a desktop and in a touch phone's context): clean. Branch `claude/hopeful-shannon-0w9oy8`. Save format 9, co-op protocol 14 (a v42 page refuses a hero this build has taken up, as 'newer', and does not
list its games). The owner asked to go on with the game; the Bells was the idea recommended out of the two left (the Gorgona
stays kept). Built in one session in the cloud. Not yet played by him.

**Act XII, «Τα Κουδούνια» / "The Bells"**: quests 80-87, the end of winter, daybreak. She taught the world to sleep (VII-IX);
now somebody must wake it. Whitecliff at midday, under snow, asleep. Zones `almonds` (the Almond Terraces, level 70, first
light) out of Whitecliff's east, and `winterfold` (level 73, the blue hour) above it. Bosses `arkouda` (the Bear: old Argyris
under a mask he put on for one night thirty winters ago; the drum at 66%, the mirror at 33%, the mask taken off by hand) and
`cheimonas` (Old Winter: two almond trees rung open, a flowering branch put in his hand as the sun comes up). Three
mechanics: the Bells (every dodge rings them: trees open, packed snow cracks, laden firs let go, sleepers wake), the Mask (the
mummers take her for one of theirs; her first blow from behind it x1.6), Drowsiness (full, she nods off). The Nine
Sleepyheads (the act's blessing x1.25), two legendaries (Argyris's Bells, Winter's Cloak), two echoes. Nobody dies.

- **Where the code is**: layouts `src/world/gen12.js` (`tools/check-act12.mjs`), props `src/world/build12.js`, `build.js`
  `ACT12`/`ground12`/`whiteTown12`, `atmos.js`, the rules `src/game/world12.js`, the drowsiness `src/game/drowse12.js`, foes and
  bosses in `ai.js` (`butt12`, `flour12`, `snowman12`, `ARKOUDA`, `CHEIMONAS`), rows in `data.js` (`HAZ12`, `BOSS12_DMG`), clothes and
  masks in `models.js`, the story in `story.js`'s last block, strings `src/i18n/text12.js`, music and sounds in `audio.js`.
- **Docs**: `docs/act12-design.md`, `docs/act12-contract.md` (§15: where the build differs), and
  `docs/act12-briefs/reports/stages-A-F.md` (tests, balance, the review, what was not checked).
- **Tests**: `BASE=http://localhost:<port>/ node tools/act12.mjs almonds|winterfold|path|bells|firs|mask|nap|band|fields|heralds|sleepy|
  bear|winter|fall|panels12|play12|echo12|wake <outdir>`; `node tools/coop.mjs act12a|act12b|act12c|act12d|act12e`; `node
  tools/audio12.mjs <base>`; `node tools/check-act12.mjs 60`; `node tools/check-keys12.mjs`; `node tools/check-scope.mjs`. Balance:
  `tools/balance-act.mjs --boss arkouda|cheimonas`, `--zone almonds|winterfold`, `--plan act12|act12b`.
- **For every act, mended here**: the quest star and arrow point at the goals of Acts VI to XII (`src/ui/goals.js`; from quest 31
  on there was none); a fall in a boss's fight, or a zone left in the middle of one, no longer loses what the fight had made
  ready, nor the last touch at its floor (state.js `standing`/`fighting`, each act's enter), nor its bar, music and sky (bus
  `bossBack`); echoes likewise (the Lame Chief's could not be ended after a fall); hoods and cowls the right way out (models.js
  `cloth`); names over the world dark-edged, the goal's line on a dark strip over snow (`body.white`).
- **Publishing from files** (the artifact server's `publish_files`): `npm run build:artifact`, the strict-CSP check, `list_files` of
  slug `311871d1-e3ea-4d73-b2e6-1a259cc66436`, then only the files whose name or sha256 differ (all 145 together pass its 64 MiB
  a call), the stale names in `remove`, over the live `base_version`, with `shared_live` public and the title. It serves the page
  as sent, with no skeleton round it: `tools/make-artifact.mjs` now writes the whole page itself (doctype, viewport, a phone's safe
  areas). The page carries a `claude:search` line (index.html), which that server asks of every page.
- **Opening the live site in a test browser**: shut the cloud's host off first (`page.route(/supabase\.co/, (r) => r.abort())`). A
  `?auto=` hero is kept, and a kept hero signs the browser in and is uploaded (`&cloud=off` stops the saves, not co-op's own
  sign-in). v43's first check did not, and left two empty players in `skotos.save_players` (no hero had time to be written).
  Removed the same day on the owner's word, the count in `skotos.save_quota` with them; the seven anonymous sign-ins of those
  visits (`auth.users`, shared with his other projects) were left, as any visitor's are.
- **The two places are published apart**: the artifact is the one he plays, `main` is the site. Ask for each by name; while only one
  has a release that moves the save format, a hero taken up there is refused in the other as a newer version's.
- **Not done, not checked**: a real phone and a real graphics card; the music by ear; two real players; the bot in parties and on
  Skotos; the owner's play and his reading of the Greek.
