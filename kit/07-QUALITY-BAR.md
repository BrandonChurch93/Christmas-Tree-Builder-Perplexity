# 07 · The quality bar

Project: Christmas Tree Builder

## The standard

A strong finished result is a tree that could be a photograph: from across the room it sits in real light in a real room, and from an inch away the needles, the hook, the glass and the bulb all hold. It runs smoothly in a browser, and anyone can dress a tree in a minute without being told how. The film makes a person scrolling past stop on the needles and stay for the drop.

The approved references are the 85 pictures in `references/approved/` (`keys` in the config, titles in `references/approved/KEYS.md`). The hero is `S1e`; the close-up bar is `M1`, `M2` and `T1c`.

See `kit/shared/quality-bar.md` for the quality method. Read "scene" as a unit from `units` in the config, and use the whole product in use and the whole film where the method says "whole film."

## Three kinds of automated check

### Machine checks

Test the current build before asking anyone to judge it. Fix failed checks before judging the affected work; if no fix is available, record the failure and what is blocked. Do not relabel a placeholder as finished.

| Command | From phase | Pass evidence |
| --- | --- | --- |
| `npm run refs` | 0 | Every approved picture exists and matches its hash |
| `npm run check:config` | 0 | Config valid; every reference resolves |
| `npm test` | 0 | All tests green |
| `npm run build` | 0 | Static site in `dist/` with no error |
| `npm run sizes`, `npm run hostcheck` | 0 | No committed file over `repo.maxFileMb`; shipped sizes inside `host` |
| `npm run determinism` | 2 | Frame B after frame A equals B alone, for three shots |
| `npm run parts` | 2 | Register complete; from Phase 4, no stand-in left in the units claimed built |
| `npm run measure -- --budget` | 3 | Triangles, draw calls and texture memory inside `levels` for the heaviest design |
| `npm run measure -- --cut` | 2 | No gap or overlap; every landmark on its frame |

### Measures

Run the measures for the unit being judged. Record measured results separately from opinions. When a measure fails, log what it found and investigate the cause; do not change the work just to improve a number.

| Measure | Threshold | What it catches |
| --- | --- | --- |
| Framing | The checks in `kit/02-SUBJECT.md`, Framing checks | A tree too small, off its mark, or under the panel |
| Shimmer | Mean frame-to-frame change over a 24-frame slow move stays inside a band set on the look sample | Needle crawl and flicker |
| Black and white clipping | Under 0.5 percent of pixels at pure black; clipping only on listed bright cores | Crushed shadows, blown lights |
| Banding | No run of identical values longer than a set length across the dark wall gradient | Banding after grade |
| Overlap | Zero intersections between ornaments, garland, wire, gifts in a filled tree | Parts passing through each other |
| Reflection match | In the M2 still, the hearth, window and tree are present in the mirror ball at the right bearings | Fake or stale reflections |
| Interface | No clipped or overlapping text at the five sizes; touch targets at least `screens.minTouchPx`; focus visible; contrast of text on glass at least 4.5 to 1 | Layout faults |
| Compression | The stress encode keeps the needles and the dark walls free of blocks | Social-media compression faults |

### Deliverable checks

| Check | Phase | Expected evidence |
| --- | --- | --- |
| Live address opens in a fresh browser at the five sizes | 2, 5, 7 | Five stills |
| Blockout plays from the deployed address | 2 | A preview video and the address |
| Probe page returns copyable results | 3 | The page; Brandon's results when he sends them |
| Silent film at preview size, 2,040 frames | 5 | The file, its frame count and length measured |
| Finals: both cuts, loop, screenshot, named by the house rule | 7 | `ffprobe` lines and file sizes |
| Public review page opens signed out with the film at the top | 7 | A still from a fresh browser |

### Sound checks

Not applicable until the music stage opens. Then: track length against the cut, accents against the landmarks within `film.cutToleranceFrames`, loudness and true peak against `sound`, no clipping. How it sounds is `UNKNOWN` until Brandon listens. See `kit/shared/HOUSE-RULES.md`, Music and sound.

## Freshness

Keep the source revision with each still, clip and measure. When a shared change can affect a previously judged unit, compare fresh evidence with the kept evidence. Record any regression on the carried fault list; no fixed number of fixes applies.

## Judged stills and frames

The fixed stills and clip for each unit are in `kit/02-SUBJECT.md`, The units, and are copied with exact cameras into "Judged list" in `kit/PROGRESS.md` when a unit is first built. Each still is captured at `formats.hd` at the `preview` tier and beside its approved key with `npm run compare`.

The route through the whole product: open the live address; wait for the preloader; apply each theme; change species, height and snow; change bulb, colour, amount and motion; hang, move, copy and remove an ornament; fill the tree; set garland, topper, base and gifts; visit each room and flip its switches; lights out; photo; share link opened in a fresh browser. Once on desktop, once on a phone size, once on an upright tablet size. The whole-film cut is the newest preview of all 21 shots.

See `kit/shared/quality-bar.md`, rules 28 to 37 and 51 to 53.

## Packs

Use neutral file names, consistent formatting and full-detail crops where they show a fault. Send files, not repo access. Keep the key to the names private until the reviews are in.

## The critics

See `kit/shared/quality-bar.md`, rules 28 to 37.

What is missing, stated plainly: the comparison sets (`anchors/` with Delivered and Sent back pictures, and `anchors/SENT-BACK.md`) do not exist in `studio-workflow` at commit `sharedRules.commit`, and, though Brandon said yes to a team on Dec 11, 2026, no agent has been set to review yet, so there are no fresh reviewers so far. By rule 37, until that is fixed the build uses rule 35 and Brandon's eye:

- A placeholder anywhere in a unit holds its score at 4 or less. An open severe fault holds it at 6 or less.
- Above that, the builder gives its own reading against the approved picture and marks it "builder's own reading, not reviewed". It is never reported as a reviewed score.
- Brandon's word on a picture is the score that counts [HOUSE-RULES 3c].
- If Brandon brings in agents or the sets appear, the full method starts at the next round and the earlier readings are marked superseded.

### The severity scale

See `kit/shared/quality-bar.md`, rules 38 to 45. Until there are two fresh reviewers, the builder lists faults itself at phone size and normal speed first, then paused at full size, and marks each "found by the builder".

Kinds added for this project: needles read as cards; lights glow without lighting; reflection does not match the room; ornament or garland floats or cuts into a branch; repeated twig pattern visible; interface text clipped or overlapping.

### R1 · Match

Compare the same views against their approved pictures. Look for meaningful differences in design, light and composition.

### R2 · Jury (retired)

Do not run the old blind photo test.

### R3 · Surface and detail

Check detail at delivery size: needles, bark, cap and hook, glass, bulb, snow, fabric, floor. Look for softness, stretching, seams or flat material.

### R4 · Motion

Check clarity, continuity and timing in motion: shimmer, popping levels of detail, swing, twinkle, the camera's weight, the whip pans.

### R4 blockout · Early layout only

Check framing, movement, pacing and use before judging finish.

### R5 · The whole

Check that the tree, the room, the interface and the film feel like one product, and that the four species and three rooms sit at one standard.

### R6 · Scroll stop

Check what the first two seconds show and whether they give a reason to keep watching with the sound off.

### R7 · Compression

Check the delivered encode for detail loss in the needles, banding in the walls and blocks in the dark.

### R8 · Interface

Check legibility, focus, layout, feedback and whether someone can dress a tree without help, at the five sizes.

### The pick · Not part of any round

The portfolio screenshot is the hero wide of the Classic Red and Gold tree at S1e's framing, with no interface. If a different frame is clearly stronger, show both to Brandon and let him choose.

## The pass bar

See `kit/shared/quality-bar.md`, rules 1 to 5 and 11 to 15, and `kit/shared/HOUSE-RULES.md`, Seeing the work. Use the exact QUALITY CHECK in shared rules 18 to 27.

Quality hours: 36, taken by Brandon on Dec 11, 2026, 10:38 AM MT from the choice of 12, 24 or 36 [HOUSE-RULES 3]. He was asked on Dec 10, 2026; his words, and Partner's reading of them, are in `kit/PROGRESS.md` under Notes from Brandon. The clock starts when the first scene has no placeholder left.

## What to do with a critic's issues

Fix the cause, not the symptom. See `kit/shared/quality-bar.md`, rules 38 to 45, for adding, closing or declining faults. Record work outside the current phase for the phase that owns it.

Approved departures from the reference: none.

## Rounds and their limits

Log the judged revision, checks, evidence, findings and next action in `kit/PROGRESS.md`. Resume an interrupted round from its saved evidence rather than restarting it. See `kit/shared/quality-bar.md`, rules 6 to 10 and 46 to 54, and `kit/shared/HOUSE-RULES.md`, Seeing the work. For the status format see `kit/shared/status.md`.

Review stop: none. Brandon, Dec 10, 2026, 5:23 PM MT: "let's build the master plan and start building start to finish".

Other limits Brandon gave: no ElevenLabs credits until he sets a budget (Dec 10, 2026, 3:57 PM MT: "Also hold off before spending any 11 lab credits please."); music at a later stage (5:23 PM MT). The film is finished silent first and re-timed to the music when it exists.

## The plateau rule

See `kit/shared/quality-bar.md`, rules 16 and 17.

## The record round

See `kit/shared/quality-bar.md`, rules 52 to 54, and `kit/shared/HOUSE-RULES.md`, Seeing the work, for Brandon's acceptance. If a later fix affects what was judged, refresh the affected evidence.
