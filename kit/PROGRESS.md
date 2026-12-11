# Progress

The Builder's memory. Read it at the start of every task and after every compaction. Keep every section. Write `none` where there is nothing.

## Status

- Build: in progress
- Phase: 0 (Ground truth)
- Review: none asked for
- Quality check: not reached
- Extensions: 0
- Shared rules: `kit/shared/` copied from `studio-workflow` at commit: 165d26f
- Review page: working review page (planning): https://www.perplexity.ai/computer/a/christmas-tree-builder-review-sUZL4Q1sT32PW1PJyXau1Q ; public review page: not made yet (made new in Phase 7)
- Live address: none yet (Phase 0, step 10)
- Repo is private: no. Public while the build runs, by the house rule (Repos)
- Build chat: https://www.perplexity.ai/computer/tasks/be8cdfa9-69b8-4e88-9612-57d3b5750a2f (the planning chat; High mode, no team)
- Partner chat: https://www.perplexity.ai/computer/tasks/bdbb2938-8540-483e-906c-8485c8c301e1
- Wake-up: automation `cc73179e-e642-4118-b06e-7f1e5a06e74d`, "Christmas Tree Builder build wake-up". Every 15 minutes (96 runs a day), delivered into the build chat, first run Dec 10, 2026, 6:15 PM MT, stops Dec 12, 2026, 6:00 PM MT. Running longer needs Brandon's word.
- Phase 0 steps done: 1 (Partner told, Dec 10, 5:52 PM MT), 2, 3 (first push 78cff70). Step 4 in part: `clock`, `refs`, `sizes` built; `look` not yet. Steps 5 to 10 open.

## Latest pictures

none from the build yet. From planning: Review 02 Sheets 01 to 11 (`references/approved/sheets/`), Preview 02 (film rough draft, 960x540, shared in the chat on Dec 10, 2026).

## Clock

Last tick of `npm run clock`.

not ticked yet

## Phases

| Phase | Plain summary (one line) | Brandon receives | Status |
| --- | --- | --- | --- |
| 0 | Ground truth: repo, rules, tools, a heavy test scene, the measured render budget, the first live preview | The master plan, the live preview address, the measured budget | in progress |
| 1 | Screen flow and rough cut: port the approved interface wording, catalogue and Film Draft 02 into working files | Nothing new: he has the rough cut and the screens | pending |
| 2 | Engine and blockout: the whole app and film working end to end on plain stand-in shapes | Live address with the real interface, screenshots, a blockout preview of the film | pending |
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

## Sound

- ElevenLabs budget: 0. Brandon, Dec 10, 2026, 3:57 PM MT: "Also hold off before spending any 11 lab credits please." Dec 10, 2026, 5:23 PM MT: "we will create the music at a later stage."
- Ledger: no calls made, 0 credits spent (planning ledger: `references/drafts/film-draft-02/credit-ledger.json`)
- Drafted and never sent: the music brief, `references/drafts/film-draft-02/composition-plan.draft.json`. STATED by the ElevenLabs pricing page on Dec 10, 2026: about 1,020 credits for one 68 second take.

## Workspace record

Carried from planning, Dec 10, 2026 (re-measure in Phase 0):

- MEASURED: 2 CPUs, 7 GB memory, about 11 GB free disk, no graphics card. Node 20.20.2, npm 10.8.2, Python 3.14.8, ffmpeg present, Blender not installed.
- MEASURED: headless Chromium (Playwright, `channel: 'chromium'`) drew the film draft with software WebGL; 2,040 frames at 960x540 were recorded and encoded.
- MEASURED: a delivered message carried pictures up to 3840 px and a 57 MB video.
- UNKNOWN: frame rate on a real graphics card (needs Brandon's probe); whether headless Blender runs here.

## Tool record

Carried from planning, Dec 10, 2026: image generation, video generation (study only), hosted app deploy, automations, messages to other chats, agents (not used without Brandon's word). No 3D model generation tool.

## Pinned versions

none yet (Phase 0, step 8)

## Render budget

none yet (Phase 0, step 8)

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

- The comparison sets and fresh reviewers are missing, so the rule 37 scale test cannot run.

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

Status, Dec 10, 2026, about 5:58 PM MT: master plan delivered (`docs/Christmas Tree Builder - Master Plan.md`), repo pushed, wake-up set. Decisions asked: quality clock (12, 24 or 36), team or one builder, the wake-up's end date. Attached: the master plan, S1e, M1, M2.

## Push log

- Dec 10, 2026, 5:49 PM MT. `78cff70` to `origin/main`. Repo created public: https://github.com/BrandonChurch93/Christmas-Tree-Builder-Perplexity (MEASURED: `gh repo view` shows PUBLIC, branch main).

## Session log

- Dec 10, 2026, 5:23 PM MT. Brandon asked for the master plan and the build. Kit written from the approved planning record; repo seeded with the shared rules (165d26f), the 85 approved pictures and 11 sheets (pinned), the mock and Film Draft 02.
- Dec 10, 2026, 5:49 PM MT. First commit pushed (78cff70). Readable master plan written to `docs/`. Partner told in one line (mail 90f5ad5d). Wake-up created. First build status delivered with the plan. Next: Phase 0, steps 4 to 10 (the `look` command, workspace record, `npm run caps`, the Blender test, the scaffold with the heavy test scene, the measured render budget, the first live preview).
