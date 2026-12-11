# Progress

The Builder's memory. Read it at the start of every task and after every compaction. Keep every section. Write `none` where there is nothing.

## Status

- Build: in progress
- Phase: 2 (Engine and blockout). Phase 0 gate closed Dec 10, 2026, 6:57 PM MT. Phase 1 gate closed Dec 10, 2026, 7:15 PM MT
- Review: none asked for
- Quality check: not reached
- Extensions: 0
- Shared rules: `kit/shared/` copied from `studio-workflow` at commit: 165d26f
- Review page: working review page (planning): https://www.perplexity.ai/computer/a/christmas-tree-builder-review-sUZL4Q1sT32PW1PJyXau1Q ; public review page: not made yet (made new in Phase 7)
- Live address: https://www.perplexity.ai/computer/a/christmas-tree-builder-VNt8RHxHR6qYhUdR640vKA (first deployed Dec 10, 2026, 6:37 PM MT from `dist/`; private to Brandon until he shares it; today it shows the Phase 0 test scene, a stand-in). Deploy again from the same folder to update it. Not redeployed on Dec 10, 2026, 7:24 PM MT: nothing a visitor sees has changed since Phase 0; the next deploy comes with the blockout.
- Repo is private: no. Public while the build runs, by the house rule (Repos)
- Build chat: https://www.perplexity.ai/computer/tasks/be8cdfa9-69b8-4e88-9612-57d3b5750a2f (the planning chat; High mode, no team)
- Partner chat: https://www.perplexity.ai/computer/tasks/bdbb2938-8540-483e-906c-8485c8c301e1
- Wake-up: automation `cc73179e-e642-4118-b06e-7f1e5a06e74d`, "Christmas Tree Builder build wake-up". Every 15 minutes (96 runs a day), delivered into the build chat, first run Dec 10, 2026, 6:15 PM MT, stops Dec 12, 2026, 6:00 PM MT. Running longer needs Brandon's word.
- Phase 0 steps done: all ten. Gate: push succeeded; `kit/shared/` at 165d26f; workspace, tool and Blender records below; `refs`, `check:config`, `test`, `build` green; budget below; deployed.
- Phase 1 gate (MEASURED Dec 10, 2026, 7:15 PM MT, `npm run gate -- --phase 1`): `npm run measure -- --cut` green, 14 of 14 checks; `npm run check:config` green. Also green: `npm test` (40 tests in 5 files), `typecheck`, `build`, `refs`. The catalogue in the config equals the approved mock on all 14 lists (designs, finishes, bulbs, light colours, garlands, toppers, bases, snow, trees, themes, rooms, colours, papers, steps).
- Phase 2 so far (MEASURED Dec 10, 2026, 7:21 PM MT): the film timeline and the layout rule are built, tested and pushed (items 1 and 2 of the Phase 2 work list). `npm test` 53 tests in 7 files, `typecheck` and `build` green. In the built page under software WebGL: `__CTB.film()` gives 21 shots, 2,040 frames and 60 cue frames; `filmState` names the right shot, bar and beat at 12 checked frames (0, 239, 240, 479, 480, 945, 959, 960, 1680, 1890, 1920, 2039) and refuses frame 2040; frame 960 drawn twice gives the same picture; no page errors. The cameras are still the test scene's own move (a stand-in), and `film()` says so.

## Latest pictures

From the build, Dec 10, 2026 (all three show stand-ins, not the look):

- `out/status/Christmas Tree Builder - Screenshot 01 - Phase 0 test scene stand-in - 1600x900.jpg` (the heavy test scene, whole tree, preview tier)
- `out/status/Christmas Tree Builder - Screenshot 02 - Phase 0 test scene close-up stand-in - 1600x900.jpg` (twigs, bulbs and mirror balls close up, preview tier)
- `out/status/Christmas Tree Builder - Screenshot 03 - Blender self-test render - 480x270.png` (headless Blender, Cycles on the processor)

From planning: Review 02 Sheets 01 to 11 (`references/approved/sheets/`), Preview 02 (film rough draft, 960x540, shared in the chat on Dec 10, 2026). Newest preview video: Preview 02 (not new).

## Clock

Last tick of `npm run clock`.

```
Clock at Thu, Dec 10, 7:24 PM MT
Build phase: 2. Build time so far (a measurement, not a limit): 1 h (phase 0: 0.67 h, phase 1: 0.18 h, phase 2: 0.15 h)
Quality hours: 0 used. The limit is not picked yet (Brandon picks 12, 24 or 36).
Quality work running: no (not started: a placeholder is still in every unit)
Project reading: none yet (builder's own reading, not reviewed)
Quality check: not reached. Last status: Thu, Dec 10, 7:24 PM MT.
```

## Phases

| Phase | Plain summary (one line) | Brandon receives | Status |
| --- | --- | --- | --- |
| 0 | Ground truth: repo, rules, tools, a heavy test scene, the measured render budget, the first live preview | The master plan, the live preview address, the measured budget | done Dec 10, 2026 |
| 1 | Screen flow and rough cut: port the approved interface wording, catalogue and Film Draft 02 into working files | Nothing new: he has the rough cut and the screens | done Dec 10, 2026 |
| 2 | Engine and blockout: the whole app and film working end to end on plain stand-in shapes | Live address with the real interface, screenshots, a blockout preview of the film | in progress |
| 3 | Look sample: the real Fraser fir, lights, glass ornaments and living room, taken to the bar | The sample beside his approved pictures, a short clip, a probe page for his Mac and phone | pending |
| 4 | Remaining units: three more trees, all bulbs, all 40 ornaments, trimmings, two more rooms, the finished interface | Each unit beside its approved pictures as it lands | pending |
| 5 | Whole product and silent film: one finished app, all 21 shots cut to the grid, the portfolio loop, then freeze | The live address and a preview of the whole silent film | pending |
| 6 | Music and sound: the track, the film re-timed to it, the mix | The film with its music, to listen to | waiting for Brandon (opens on his budget) |
| 7 | Quality finish and delivery: final renders, review page, checks, portfolio package | Both film cuts, the loop, the screenshot, the live address, the review page | pending |

## Units

| Unit | State | Rounds run | Score | Lowest of the five | Commit | What ended its loop |
| --- | --- | --- | --- | --- | --- | --- |
| look | not started | 0 | | | | |
| trees | not started | 0 | | | | |
| lights | not started | 0 | | | | |
| ornaments | not started | 0 | | | | |
| trimmings | not started | 0 | | | | |
| rooms | not started | 0 | | | | |
| interface | not started | 0 | | | | |
| film | not started | 0 | | | | |

### Parts

Parts not built yet, with state and why.

All. `parts/PARTS.json` is created in Phase 2.

## Screen flow

What a visitor meets, in order (Phase 1; from the approved mock and Review 02):

1. Preloader (option A, the string-light tree): the name, the title, a strand of bulbs that light as the percentage climbs, five status lines, one tip. It ends on "Ready" and fades into the room.
2. First view: the Classic Red and Gold tree (Fraser fir, 7.5 ft, Fireside Living Room) with the panel open on Themes. Wide screens (shape at least 1.2, at least 1600 by 820) get the glass panel at the left with the step list beside it; smaller landscape screens get the same panel with the steps as icons over labels; upright tablets and phones (shape under 1.2) get a sheet at the bottom with the steps along its lower edge.
3. Eight steps in one panel, each ending in "Next": Themes, Tree, Lights, Ornaments, Garland, Topper, Base, Room. Any step opens from the step list at any time. "Surprise me" sits on every step; Ornaments has "Fill tree" in its place.
4. Ornaments: choose a design, a finish, a colour and a size, then click a branch to hang it. A hung ornament can be picked, then moved, duplicated or removed. "Fill tree" hangs a full set at once.
5. Always on screen: undo and redo, the Lights out switch, the camera button, share, full screen (wide screens), the hint, the ornament and light counts, zoom.
6. Lights out: the room lamps fade and the tree glows. It works in every step and in photo mode.
7. Photo mode, from the camera button or "Take a photo" at the end of Room: the panel steps aside; frame guides Wide, Square and Tall; the shutter; save image; copy link; "Decorate" goes back.
8. A shared link carries the whole design. Opening it shows the preloader, then that tree.
9. Start over asks first, then clears the tree back to the first view. Undo brings it back.

Wording: `src/ui/copy.ts`. The film's shots: `cut/SHOTS.md`.

## Phase 2 work list

In order. An item is done only when its tests are green and it is pushed. Read first, still to do before item 5: reload the website skill and read its game notes (`game/game.md`, `game/game-testing.md`), and look at the approved `UI-*` and `PL-*` pictures. Read on Dec 10, 2026: `kit/02-SUBJECT.md`, `kit/05-ARCHITECTURE.md`, `kit/03-METHOD.md`.

1. Done (`7ba4d0d`). Film timeline, `src/film/timeline.ts`: for any frame, its shot, its place on the grid, the cues that have landed and the next one. `__CTB.film()` and `filmState()` read it. 8 tests.
2. Done (`dadbf56`). Layout rule, `src/ui/layout.ts`: wide, compact, sheet (tablet or phone) and the interface scale, ported from the mock. 5 tests.
3. Design state, `src/app/design.ts`: the design object (`kit/05-ARCHITECTURE.md`, The state), the first-visit design from the default theme, repair of bad or old input, the share code after `#d=`. Tests: a design survives share code, save and reload unchanged; bad codes are repaired; every theme names only catalogue items. Note: finishes, garlands, toppers, bases, sizes and papers are plain names in the catalogue, so a name is its own id; a theme gives an ornament count, not a list, so the theme's ornaments are placed by the fill rule once hang points exist (item 5).
4. History, `src/app/history.ts`: one change function that records undo and redo and saves to the browser (storage calls wrapped). Tests: undo and redo return to the same design.
5. Stand-in world, `src/world/`: a rule-grown tree skeleton with plain twigs and hang points for each species and height (same bytes twice), bulbs as glowing points on a wound strand, ornaments as plain shapes at the right sizes, garland, topper, base and gifts, three rooms as grey boxes at the right size with the right openings. Each flags itself as a stand-in. `parts/PARTS.json` with every part as `stand-in`, and `npm run parts`.
6. Design to scene, `src/scenes/`: build the scene from a design; place, move, copy, remove and fill (test: no two ornaments in a filled tree overlap); `setDesign` and `setView` made real; theme, species, height and room changes with their transition rules on the app clock.
7. Camera: rotate, move closer, limits, the framing rule for each layout, reduced motion.
8. Interface, `src/ui/`: tokens, fonts and icons from the mock (record the font licence before they ship); the panel and the sheet with all eight steps and every control at the five sizes; top bar, hints, counts, selection tag; photo mode with save and copy link; the preloader; the review menu; the page for no WebGL.
9. Quality levels: probe at start, step down.
10. Film: the 21 cameras from `cut/shots.json`, light and interface cues read from the timeline, the end card, the loop; `npm run animatic`.
11. Remaining helper commands: `status`, `parts`, `review`, `determinism` on three shots, the framing checks in `measure`.
12. Judged list written; `npm run gate -- --phase 2` green; deploy; the blockout plays from the deployed address at the five sizes; screenshots at desktop and phone size kept; Preview 03 (the blockout film, 960x540).

## Sound

- ElevenLabs budget: 0. Brandon, Dec 10, 2026, 3:57 PM MT: "Also hold off before spending any 11 lab credits please." Dec 10, 2026, 5:23 PM MT: "we will create the music at a later stage."
- Ledger: no calls made, 0 credits spent (planning ledger: `references/drafts/film-draft-02/credit-ledger.json`)
- Drafted and never sent: the music brief, `references/drafts/film-draft-02/composition-plan.draft.json`. STATED by the ElevenLabs pricing page on Dec 10, 2026: about 1,020 credits for one 68 second take.

## Workspace record

Re-measured Dec 10, 2026, 6:20 PM MT (Phase 0, step 6):

- MEASURED: 2 CPUs, 7 GB memory, 20 GB disk with about 9 GB free after the installs, no graphics card. Ubuntu 26.04.1, Node 20.20.2, npm 10.8.2, Python 3.14.8 (numpy 2.5.5), ffmpeg 8.0.1, `xvfb-run` present, `sudo` works.
- MEASURED (`npm run caps`, `out/work/caps.json`): headless Chromium 159 through Playwright 1.65.1 (`channel: 'chromium'`) draws WebGL 2 in software: "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)". Largest texture 8192, largest 3D texture 2048, 4x multisampling, half-float and float render targets with blending, 6 draw buffers, anisotropic filtering, S3TC, ETC, ASTC and BPTC texture formats reported. A 3840x2160 frame draws in one piece.
- MEASURED: the same frame gives the same pixels on a fresh load and after other frames (`npm run determinism`, frames 120 and 777, green).
- MEASURED: headless Blender 4.5.17 LTS runs here (see Blender record).
- MEASURED: `npm install` needs `--legacy-peer-deps` and `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1` (the cached Chromium is used).
- MEASURED, hand-off ways and the largest file each carried: a delivered chat message carried pictures up to 3840 px wide and a 57 MB video (planning, Dec 10, 2026); the hosted app deploy carried the review page and the 0.6 MB scaffold; the repo carries files up to its 45 MB cap (largest today 4.6 MB).
- UNKNOWN: frame rate on a real graphics card (needs Brandon's probe; `?mode=probe` on the live address prints it as copyable text).
- MEASURED Dec 10, 2026, 7:14 PM MT: on Node 20.20.2 the test runner (vitest 5.1.2) crashed while printing a failed test, because Node 20 has no `Map.groupBy`. `npm test` now loads `tools/lib/node20.mjs` first; a test failed on purpose then printed its own failure and exit code 1. Always run tests through `npm test`.

### Blender record (Phase 0, step 7)

- MEASURED Dec 10, 2026, 6:25 PM MT: Blender 4.5.17 LTS runs headless at `/home/user/tools/blender-4.5.17-linux-x64/blender` (outside the repo; fetched by `pipeline/blender/get-blender.sh` from the Berkeley mirror, 360 MiB, sha256 b7d09d1aa7c346fed1e56390e815dbf1589d47324734fbad9e2007fe75ca0b8d; download.blender.org answers 403 from here).
- MEASURED (`pipeline/blender/selftest.py`): Cycles on the processor, 2 threads. A 480x270 render at 32 samples took 7.76 s; a 256 px light bake at 64 samples took 7.18 s. The OpenImageDenoise denoiser is not available in this build on this machine.
- Decision: the light baker is headless Blender (Cycles on the processor). Bakes are small and few, so the speed is enough.

## Tool record

Recorded Dec 10, 2026 (Phase 0, step 6). Callable from this chat:

- MEASURED in use: image generation (Nano Banana Pro for the references), video generation (study only, at planning), hosted app deploy (`deploy_website`), file sharing into the chat, automations (create, look up, suppress a run's notice, pause), messages to other chats (Partner), web search and page fetch, a sandbox browser, GitHub through `gh` and `git`, history and memory look-ups (memory is read only by the house rule).
- Available and not used: agents (not without Brandon's word), phone calls, connectors beyond GitHub.
- Not available: a 3D model generation tool; a graphics card.
- Local tools in the workspace: headless Chromium (Playwright), ffmpeg 8.0.1, Blender 4.5.17 LTS, Python 3.14.8 with numpy.

## Pinned versions

Exact versions in `package.json` and `package-lock.json` (Phase 0, step 8):

| Package | Version |
| --- | --- |
| three | 0.187.0 |
| @types/three | 0.187.0 |
| vite | 8.4.2 |
| typescript | 7.0.2 |
| vitest | 5.1.2 |
| playwright | 1.65.1 (Chromium 159, build 1255, from the cache) |

Outside npm: Node 20.20.2, Blender 4.5.17 LTS, ffmpeg 8.0.1, Python 3.14.8.

## Render budget

Render budget, measured Dec 10, 2026, 6:49 PM MT on this workspace (2 CPUs, 7.8 GB, graphics: ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)).
Test scene: 2,384,210 triangles, 400 bulbs, 160 mirror ornaments, one shadowed light, post on. Film: 2040 frames.

| Format | Size | Look (1 sample, 4x smoothed) | Preview (4) | Final (32) | Each extra sample | Whole film: look | preview | final |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| preview | 960x540 | 10.39 s | 11.82 s | 81.1 s | 2.53 s | 5.9 h | 6.7 h | 46.0 h |
| hd | 1920x1080 | 16.85 s | 20.39 s | 155.7 s | 4.53 s | 9.5 h | 11.6 h | 88.2 h |
| uhd | 3840x2160 | 33.49 s | 54.26 s | 389.3 s (worked out) | 12.01 s | 19.0 h | 30.7 h | 220.6 h |

Seconds are per frame. "Worked out" means the cost per sample was measured and multiplied, not drawn in full.

Look tier re-measured at 6:55 PM MT, after one-sample smoothing was dropped in software (1 sample, unsmoothed): preview 960x540 5.50 s a frame (whole film 3.1 h); hd 1920x1080 6.47 s a frame (whole film 3.7 h); uhd 3840x2160 15.58 s a frame (whole film 8.8 h).

What the numbers mean (MEASURED on the test scene, which is as heavy as the heaviest planned design):

- This workspace draws with the processor. A finished-quality 4K film (2,040 frames at the final tier) cannot be rendered here in a useful time. The final render needs a real graphics card. The render host is asked before the final render (Phase 7); nothing is decided now.
- Working previews are possible here: a whole-film pass at 960x540 on the look tier runs in the background in chunks (`limits.chunkMinutes`).
- The time per sample grows slowly with picture size, so triangle count, not pixel count, is what costs here. Lighter detail levels for far shots will speed up both the previews here and the live app.
- Single judging stills at the delivery size are affordable here.
- UNKNOWN: seconds per frame on a real graphics card. The probe page gives the live frame rate on Brandon's machines.

## Judged list

none yet (written in Phase 2 from `kit/02-SUBJECT.md`, The units)

## Look lock

none

## Decisions made by the Builder

- Dec 10, 2026. The build runs in the planning chat, because Brandon said to start building there. No `BUILD MODE` opener exists; `AGENTS.md` records his words in its place.
- Dec 10, 2026. One builder, no agents: the chat is in High mode and agents are not used without Brandon's word. The two-team split is kept as folder ownership only. He is asked whether to bring a team in.
- Dec 10, 2026. Scores are the builder's own reading, capped by rule 35, until fresh reviewers and the comparison sets exist (`anchors/` is missing from studio-workflow at 165d26f).
- Dec 10, 2026. Preloader option A (the string-light tree). He approved the page with both options and did not pick; A was shown at all five sizes and B at two. B stays a swap.
- Dec 10, 2026. Heights are 6 ft and 7.5 ft for every species. The "7 ft" on the cabin screen is a slip in the mock.
- Dec 10, 2026. Three rooms: Fireside Living Room (default), Blue Hour Cabin, Dark Studio. The Forest Clearing (S6) is not built.
- Dec 10, 2026. Eight phases, with music as its own phase (6) that opens only on his budget, so the picture work never waits on sound.
- Dec 10, 2026. The film is 68 s at 30 frames a second on a 120 beats a minute grid (Film Draft 02) until a track exists; then it is re-timed to the track's map.
- Dec 10, 2026. Repo is public while the build runs, per the house rule on repos (Brandon: "No have all these repos private. It just caused a whole bunch of problems. It would just keep everything public until it's fully complete?").
- Dec 10, 2026. The wake-up runs every 15 minutes with an end date; extending it needs his word (Snow Globe precedent).
- Dec 10, 2026. Where an approved picture shows an option the catalogue does not list, the catalogue wins (`kit/00-README.md`).
- Dec 10, 2026. Config rule: a theme may carry 0 lights and no garland or drape (1950s Vintage, approved S4), and clip-on candles are counted singly off the strand's step of 50 (Scandinavian, 24 candles, approved S3). All other bulb counts sit on the catalogue step.
- Dec 10, 2026. Config rule: every approved picture key belongs to a unit or is listed in `notUsedKeys`. The validator enforces it.
- Dec 10, 2026. The helper commands load the app's own TypeScript through Vite's loader, so no number or rule is written twice.
- Dec 10, 2026. Sampling: a frame is the average of jittered samples in linear light (sub-pixel shift, a point on the lens, a moment in the shutter). Shadows are drawn once per frame. A one-sample frame is smoothed by 4x multisampling on a graphics card, and left unsmoothed in software, where multisampling was measured at about four times the cost of a plain sample.
- Dec 10, 2026. Draw counts in every report are those of a frame's first sample, shadow pass included (what one live frame costs). The test scene holds 2,384,210 triangles and draws 4,584,410 with its shadow pass, in 15 draw calls.
- Dec 10, 2026. The light baker is headless Blender 4.5.17 LTS, Cycles on the processor.
- Dec 10, 2026. Status pictures are kept in `out/status/` as JPEG at 1600 px on the long edge (`limits.statusPictureLongEdge`), named by the house file rule.
- Dec 10, 2026 (Phase 1). The working `cut/shots.json` carries a camera plan per shot (`lens`: focal length, f-stop, rig, move, framing, focus). `cut/SHOTS.md` is written from it by `npm run cut` and is never edited by hand. Everything not open to tuning (shot order, names, positions, rooms, cues) is compared with Film Draft 02 by `npm run measure -- --cut` on every run.
- Dec 10, 2026 (Phase 1). Focal lengths are stated for a 36 mm wide sensor (`src/film/lens.ts`). Macro shots are 100 mm (S06 85 mm, S10 60 mm), interface shots 35 mm, hero wides 28 mm, the low and high wides 20 to 24 mm, the end card 85 mm at f/1.4. A wide shot has no distance written down: the camera stands where the framing rule puts it (tree 62 to 78 percent of frame height, trunk line 55 to 68 percent of frame width). These are starting numbers, open to tuning.
- Dec 10, 2026 (Phase 1). Every orbit travels the same way, the camera moving to its right, so S07 into S08 keeps its direction by construction.
- Dec 10, 2026 (Phase 1). A cue takes the frame on its hit, or the frame before when the hit falls between two frames, never the frame after (the cue sheet's cutting rule). MEASURED: 3 of the 60 cues fall between frames at 30 frames a second (12.4+, 24.4+, 26.4+).
- Dec 10, 2026 (Phase 1). The one beat of black before the drop is checked as a `quiet` cue one beat ahead of `film.landmarks.dropFrame` (frame 945), so no new number went into the config.
- Dec 10, 2026 (Phase 1). Interface wording: every line on the approved screens is in `src/ui/copy.ts` word for word; catalogue names stay in the config. Thirteen lines that no approved screen shows were written in the same voice, in the `added` block: "Tap a branch to hang", "Pinch to zoom", "Link copied", "Copy this link to share your tree", "Photo saved", "The tree is full. Take one off to hang another.", "Start over", "This clears your tree. Undo brings it back.", "Start over" (button), "Keep decorating", "Close", "This browser cannot draw the tree", "Open this page in a current browser to decorate your tree." `tests/copy.test.ts` reads every line against the copy rules.
- Dec 10, 2026 (Phase 1). `npm run cut` exists from Phase 1 and writes the shot sheet; it gains the cut list and `cut/CUES.md` when a track is locked. `npm run gate -- --phase N` runs a phase's machine lines and lists the lines that need evidence by hand; it never marks those passed.
- Dec 10, 2026 (Phase 2). The app carries its own cut: `cut/shots.json` is bundled and the timeline is built from it once at startup, so a cut that does not fit the film stops the page at startup, not in the middle of a render. Until the 21 film cameras exist, `filmState` marks its camera `standIn: true` and `film()` says so in words.
- Dec 10, 2026 (Phase 2). The layout rule's numbers (shape 1.2, 1600 by 820, sheet width 600, and the limits of the interface scale) are named constants in `src/ui/layout.ts`, taken from `setLayout` in the approved mock. The config has no slot for them and its keys change only on Brandon's word. The five sizes the rule is tested at come from `screens` in the config.
- Dec 10, 2026 (Phase 2). The live preview is redeployed when what a visitor sees changes. It was not redeployed for the timeline and the layout rule.
- Dec 10, 2026 (Phase 2). The phase is worked in the order of the Phase 2 work list, so each wake-up run takes the next item without planning it again.

## Notes from Brandon

- Dec 10, 2026, 9:54 AM MT: the idea. "The goal here would be to make something hyper realistic that looks awesome and runs a web browser just like our snow globe." A cinematic film with "zoomed in shots on the bristles and the ornaments".
- Dec 10, 2026, 10:06 AM MT: "I like your recommendation for switchable rooms. I think that's the way to do it. Maybe we have three different options? I like your recommendation on the four species of trees, ornaments, the bulbs, the extras, everything you have here sounds pretty good." He asked for the interface, references for everything, a preloader, and every screen size.
- Dec 10, 2026, 12:50 PM MT: "I asked you not to stop working, anyways everything looks great to me!" He asked for a low-fidelity rough draft of the film, then an audio track matched to it.
- Dec 10, 2026, 3:57 PM MT: "Video looks great. I wish it had more like lighting effects in it though. Also hold off before spending any 11 lab credits please. Go ahead and update the video"
- Dec 10, 2026, 5:23 PM MT: "Good work, let's build the master plan and start building start to finish we will create the music at a later stage."

## Probe results

none (the probe page ships in Phase 3)

## Declined issues

none

## Open items

- The comparison sets and fresh reviewers are missing, so the rule 37 scale test cannot run. Said in the status of Dec 10, 2026, 6:57 PM MT. It never blocks the build.
- The final film cannot be rendered in this workspace at finished quality (see Render budget). The render host is asked before the final render.
- Frame rate on real graphics cards is UNKNOWN until Brandon opens the probe page (Phase 3).

## Review items not done

none

## For Brandon to decide

- Quality clock: 12, 24 or 36 hours. Asked Dec 10, 2026. Builder's recommendation: 36, because close-up realism across four species, 40 ornaments and three rooms is the point, and half is held for the finished film.
- A team of agents, or one builder. Asked Dec 10, 2026.
- The wake-up's end date, if the build needs longer than it allows.
- Later: the ElevenLabs budget (Phase 6); final resolution, frame rate, render host and the exact With Prompt text (Phase 7); connecting the repo to Vercel.

## Running jobs

none

## Running agents

none

## Rounds

none

## Final scores

none

## QA results

none

## Failed QA items

none

## Last report block

Status, Dec 10, 2026, 7:24 PM MT: Phase 1 complete (Screen flow and rough cut). MEASURED: `measure -- --cut` 14 of 14 checks green on the 21-shot, 2,040-frame cut, every landmark on its frame, equal to Film Draft 02 on order, names, positions, rooms and cues; `check:config` green; the catalogue equals the approved mock on all 14 lists; 53 tests green. Phase 2 opened: the film timeline and the layout rule built, tested and pushed. Attached: the shot sheet (`cut/SHOTS.md`, shared as "Christmas Tree Builder - Shot Sheet"). No new pictures or video, said in one line. Said again: the rule 37 scale test cannot run; the final film needs a real graphics card; frame rate on real graphics cards is UNKNOWN until the probe page. Reading: none yet, no unit scored; quality hours 0 used, limit not picked. Finish estimate given: one to two weeks with one builder (estimate). Decisions still open: quality clock (12, 24 or 36), team or one builder, the wake-up's end date. Renders 0, ElevenLabs 0 credits.

## Push log

- Dec 10, 2026, 5:49 PM MT. `78cff70` to `origin/main`. Repo created public: https://github.com/BrandonChurch93/Christmas-Tree-Builder-Perplexity (MEASURED: `gh repo view` shows PUBLIC, branch main).
- Dec 10, 2026, 5:53 PM MT. `f77b6d2` and `1a09f89` (readable master plan, wake-up and first push recorded).
- Dec 10, 2026, 6:36 PM MT. `3f119c8` (Phase 0 scaffold).
- Dec 10, 2026, 6:57 PM MT. `f1f017d` (Phase 0 records, budget, status pictures and the live address).
- Dec 10, 2026, 7:15 PM MT. `aedbf4a` (Phase 1: the cut on the grid, the shot sheet, the interface wording).
- Dec 10, 2026, 7:16 PM MT. `8f10d52` (Phase 1 gate closed; screen flow and decisions recorded).
- Dec 10, 2026, 7:20 PM MT. `7ba4d0d` (Phase 2: the film timeline behind the frame interface).
- Dec 10, 2026, 7:21 PM MT. `dadbf56` (Phase 2: the layout rule).
- Dec 10, 2026, 7:24 PM MT. Run records, the Phase 2 work list and the Phase 1 status (this commit).

## Session log

- Dec 10, 2026, 5:23 PM MT. Brandon asked for the master plan and the build. Kit written from the approved planning record; repo seeded with the shared rules (165d26f), the 85 approved pictures and 11 sheets (pinned), the mock and Film Draft 02.
- Dec 10, 2026, 5:49 PM MT. First commit pushed (78cff70). Readable master plan written to `docs/`. Partner told in one line (mail 90f5ad5d). Wake-up created. First build status delivered with the plan. Next: Phase 0, steps 4 to 10 (the `look` command, workspace record, `npm run caps`, the Blender test, the scaffold with the heavy test scene, the measured render budget, the first live preview).
- Dec 10, 2026, 6:19 PM MT (wake-up run). Rules re-read. Workspace re-measured. Blender 4.5.17 LTS installed outside the repo and self-tested. Scaffold written: one render path, the frame interface with capture mode, the heavy test scene, seeded random, the sampler, the config validator, 22 tests, and the commands `build`, `still`, `caps`, `budget`, `determinism`, `check:config`, `hostcheck`, `look`, `keep`. `caps`, `determinism` and `budget` run; scaffold deployed as the live preview; image tool terms logged in `ASSETS.md`. Phase 0 gate closed; Phase 1 opened. Next: Phase 1 (write `cut/SHOTS.md`, `src/ui/copy.ts`, the screen flow list, `npm run measure -- --cut`), then Phase 2 (read the website skill's game notes first).
- Dec 10, 2026, 7:04 PM MT (wake-up run). Rules and records re-read. Phase 1 built: the grid, lens and cut modules in `src/film/`; a camera plan for each of the 21 shots in `cut/shots.json`; `cut/SHOTS.md` written by `npm run cut`; `npm run measure -- --cut` (14 checks) and `npm run gate`; `src/ui/copy.ts` with every line of the approved screens; the screen flow list. A failing test crashed the test runner's own report on Node 20 (`Map.groupBy is not a function`); fixed by loading `tools/lib/node20.mjs` first and proven with a test failed on purpose. Phase 1 gate closed 7:15 PM MT. Phase 2 opened: its three kit files read; the film timeline built and put behind the frame interface; the layout rule ported from the mock; 53 tests green; the built page checked under software WebGL. Not redeployed: nothing a visitor sees changed. Status "Phase 1 complete" delivered 7:24 PM MT with the shot sheet attached; no new pictures. Working tree clean at the end of the run. Next: the Phase 2 work list from item 3 (the design state), then 4; before item 5 reload the website skill, read its game notes and look at the approved `UI-*` and `PL-*` pictures.
