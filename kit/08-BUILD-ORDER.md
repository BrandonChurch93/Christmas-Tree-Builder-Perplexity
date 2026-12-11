# 08 · Build order

Project: Christmas Tree Builder. Kind: interactive 3D piece (also gets a film).

Work the phases in order, marking each in the Phases table of `kit/PROGRESS.md` (format: kit/shared/status.md). A phase ends when every gate line is met with evidence: run `npm run gate -- --phase N`, mark it `done`, commit, push, deploy, deliver the status, start the next phase. A status or a question is never a pause [HOUSE-RULES 7].

Build work has no hour cap; the only clock is the quality clock [HOUSE-RULES 3; kit/shared/quality-bar.md, rules 6 to 10]. No phase has a limit: Brandon stated none.

How a gate line is met:

- Publish or push: done, or the failure logged; after Phase 0 neither holds the build.
- Machine check: green, or logged as a severe open item after `limits.tries` attempts. The parts check is met only when green; a stand-in is ended with its fallback, never logged.
- Quality: by kit/shared/quality-bar.md only, never by "rounds ran out" [HOUSE-RULES 3, 3c].
- Sound: not part of any gate before Phase 6.
- Record: written; a failed lookup records `not found` and what was tried.

Statuses: kit/shared/status.md; HOUSE-RULES 2 to 7, 5a. Waiting on Brandon: HOUSE-RULES 22, 23.

## Before Phase 0, in every task

1. Fetch and merge the build branch. Read `AGENTS.md`, `kit/00-README.md`, `kit/PROGRESS.md`, `kit/addenda/` and `kit/shared/`. Run `npm run refs` and `npm run clock -- --start`.
2. Carry on from the state in `kit/PROGRESS.md`: `complete` follows the stop rule in `AGENTS.md`; an extension or quality check resumes after its last logged step.
3. Never redo a `done` phase. Pick up running jobs and open items. Every working turn ends with a status.

## Phase 0 · Ground truth

Read first: `AGENTS.md`, `kit/05-ARCHITECTURE.md`, `kit/06-ASSETS.md`.

1. The build runs in the planning chat on Brandon's word, in High mode without a team; record that in place of an opener. Tell Partner in one line.
2. `kit/shared/` is copied from studio-workflow; its commit is recorded in `kit/PROGRESS.md`.
3. Write `in progress` under Build and push. If the push fails twice, stop as `AGENTS.md` says.
4. Build `npm run clock`, `npm run refs`, `npm run sizes`, `npm run look`.
5. Prove a delivered message carries attached screenshots and video (already measured in the planning chat on Dec 10, 2026: pictures and a 57 MB video arrived); record the largest file each hand-off way carried.
6. Record the workspace, versions and callable tools; run `npm run caps`; confirm `ffmpeg`; record whether the repo is private and the sound budget [HOUSE-RULES 17].
7. Test whether headless Blender runs here; record the answer and which light baker the build will use.
8. Scaffold Vite, TypeScript, three.js, the config and its validator, seeded random, the sampler, the frame interface and `capture` mode, with a test scene as heavy as the heaviest planned design (a tree's worth of instanced needle twigs at the High budget, 400 lights, 160 mirror ornaments, post on). Build `still`, `budget`, `determinism`, `check:config`, `build`, `hostcheck`. Run `npm run budget` and log seconds per frame at each tier and format, and what a whole film would take here.
9. The quality scale test in kit/shared/quality-bar.md, rule 37, cannot run: the comparison sets are missing and there are no reviewers. Say so in the first status. It never blocks the build.
10. Deploy the scaffold as the live preview and record the address in `kit/PROGRESS.md` and `README.md`.

Brandon receives: the master plan, the first status with approved pictures attached, then the live preview address with the test scene and the measured render budget.
Gate: a push succeeded; `kit/shared/` copied with its commit; workspace, tool and Blender records logged; `refs`, `check:config`, `test`, `build` green; budget logged; deployed or reason logged.
Review stop: no.

## Phase 1 · Screen flow and rough cut

Read first: `kit/01-BRIEF.md`, `references/drafts/`.

Done at planning and approved: the interface mock at five sizes, and Film Draft 02 (Preview 02) with its shot list and cue list.

Builds: port the record into the repo's working files. `cut/shots.json` and `cut/cues.json` from the draft; `cut/SHOTS.md` with lens, move, framing and focus per shot; the catalogue, themes and wording into the config and `src/ui/copy.ts`; the screen flow as a short list in `kit/PROGRESS.md`.

Brandon receives: nothing new; he has the rough cut (Preview 02) and the interface screens.
Gate: `npm run measure -- --cut` green on the ported cut; `check:config` green on catalogue and themes.
Review stop: no.

## Phase 2 · Engine and blockout

Read first: `kit/02-SUBJECT.md`, `kit/05-ARCHITECTURE.md`, `kit/03-METHOD.md` (The interface, The film), the approved `UI-*` and `PL-*` pictures.

Builds: the whole product end to end on stand-ins. Real at blockout: the interface at all five sizes with every step and control, the design state with undo, redo, autosave and share links, hang points and placing, moving and filling, the camera and its limits, photo mode, the preloader, the quality levels, the film timeline with all 21 cameras and cues, and every remaining helper command. Stand-ins: the tree (a rule-grown skeleton with plain twigs), bulbs (plain glowing points), ornaments (plain shapes in the right sizes), trimmings, rooms (grey boxes at the right size with the right openings). Every part is registered as `stand-in`.

Brandon receives: the live address with the working interface on stand-ins, screenshots at desktop and phone size, and a blockout preview of the whole film.
Gate: `test`, `build`, `determinism`, `parts` (register complete), `measure -- --cut` green; the blockout plays from the deployed address at the five sizes; the judged list is written.
Review stop: no.

## Phase 3 · The look sample

Read first: `kit/04-LOOK.md`, `kit/03-METHOD.md`, `kit/07-QUALITY-BAR.md`, the approved `S1e`, `S1-bare`, `S1-lights`, `S1-G`, `S1-out`, `M1`, `M2`, `T1`, `T1c`.

Takes the `look` unit toward the bar: the Fraser fir with real needles at three levels of detail; the micro strand and its glow on the tree and the room; glass balls with cap and hook in mirror, satin and glitter; crystal beads; the gold star; the linen skirt and gifts; the Fireside Living Room with its light layers, fire, window and snow; the post chain and the grade. It holds most of what the project shares, so every later unit reuses what it proves. The quality clock starts when this unit has no placeholder left [quality-bar.md, rule 8].

It writes "Look lock" in `kit/PROGRESS.md`: the settings, what worked and its cost, and recipes for a new species, a new bulb, a new ornament, a new finish, a new room and a new light layer. It also ships the probe page.

Brandon receives: the look sample beside S1e, M1 and M2, a short clip (S10 into S11), the live address showing the real tree, and the probe page to open on his Mac and phone.
Gate: comparison images committed for every `look` key; "Look lock" written; reading and faults in `kit/FAULTS.md`; `measure -- --budget` inside `levels`.
Review stop: no.

## Phase 4 · The remaining units

Read first: "Look lock"; the approved pictures of the unit in hand.

Builds, in this order, each on the look lock: `trees` (noble fir, blue spruce, aluminum, heights, snow); `lights` (five more bulbs, colour sets, motions, amount); `ornaments` (glass and shaped first, then vintage, natural, personal, figures last); `trimmings` (garlands, toppers, bases, gifts, the six themes); `rooms` (cabin, studio, colour wheel, switches, lights out everywhere); `interface` (finish against every approved screen, preloader, selection, photo mode, share). A unit that waits on a long bake or model job does not hold the next one. No unit is marked finished while quality hours remain [quality-bar.md, rule 54].

Brandon receives: each unit's screenshots beside its approved pictures as it lands, on the live address.
Gate: every unit built with no stand-in left; `parts` green; a comparison image for every key in `units`.
Review stop: no.

## Phase 5 · The whole product and the silent film

Read first: `kit/01-BRIEF.md`, `cut/SHOTS.md`, `kit/09-QA-GAUNTLET.md`.

Builds: one whole app, no stand-in path left: one visitor pass at each of the five sizes; shipped size inside `host`; loading order right. One whole film, silent, cut to the grid, all 21 shots with their light cues and interface cues, continuity and one grade. The portfolio loop. Then the build freezes [quality-bar.md, rule 52].

Brandon receives: the live address, and a preview of the whole silent film.
Gate: `test`, `build`, `hostcheck`, `determinism`, `parts`, `measure -- --cut` green; the visitor pass recorded at five sizes; freeze logged; the app opens from the deployed address.
Review stop: no.

## Phase 6 · Music and sound

Opens only when Brandon gives a direct numeric ElevenLabs budget [HOUSE-RULES 17] or supplies a track. Until then it is `waiting for Brandon`, the build carries on with Phase 7's picture work, and every status says so.

Read first: load `user:film-sound` and `user:beat-sync`; `references/drafts/film-draft-02/composition-plan.draft.json`.

Builds: the call plan and its cost, logged before the first call; the track; `cut/MAP.json`; the cut re-timed to the map within `film.cutToleranceFrames`; the mix; whether the app gets sound.

Brandon receives: a preview of the whole film with its music, to listen to.
Gate: the track exists inside the budget; landmarks fall on their accents by measurement; the ledger is exact. How it sounds is his call.
Review stop: no. His ear decides whether the track stands.

## Phase 7 · Quality finish and delivery

Read first: load `user:film-finish`; `kit/09-QA-GAUNTLET.md`; `kit/shared/closing-blocks.md`.

1. Quality work finishes on the frozen build; the last round, in motion, gives the final readings [quality-bar.md, rules 53, 18 to 27; HOUSE-RULES 3c].
2. Ask Brandon for the final resolution (4K, 1080p or both), the frame rate and the render host, and for the exact prompt text of the With Prompt cut. Check fine detail at delivery resolution first [HOUSE-RULES 8 to 10]. Render With Prompt and Without Prompt, the portfolio loop and the screenshot [HOUSE-RULES 11 to 15]. The final film needs the music; if Phase 6 has not opened, render nothing final and say so.
3. Deploy, run the deploy check (HOUSE-RULES, Repos), open the live address in a fresh browser. While the final film renders, make the public review page new from `review/`, the final film on top, published and opened signed out (HOUSE-RULES, Portfolio Live link).
4. Run `kit/09-QA-GAUNTLET.md` and record the evidence, `limits.qaPasses` pass.
5. Write `README.md`: addresses, MacBook Pro render steps, deploy, credits.
6. Send the portfolio package to the portfolio chat with a copy to Partner. Write `complete` under Build.

Brandon receives: the two film cuts, the portfolio looping video and screenshot, named per HOUSE-RULES 12 to 14; the live address; the public review page address; the portfolio package.
Gate: final readings from the frozen build; gauntlet evidence; files delivered with measured sizes; signed-out check done.
Review stop: no.

## REVIEW

Not used: no review stop was asked for. If Brandon asks for one, kit/shared/closing-blocks.md, REVIEW.

## BUILD COMPLETE

kit/shared/closing-blocks.md, BUILD COMPLETE, with the frozen build's readings. Pictures: the hero wide, the gold ball macro, the app on a phone, and the final film.

## BUDGET REPORT

Only when a limit Brandon stated is reached (kit/shared/closing-blocks.md). Quality hours used up below 7 use the quality check instead.

## Extensions

kit/shared/closing-blocks.md, EXTENSION. Log each step number and push, so a later task resumes. Extension limit: none stated.
