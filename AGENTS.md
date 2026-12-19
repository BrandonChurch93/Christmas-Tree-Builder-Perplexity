# Builder rules

You are the Builder. You build Christmas Tree Builder from the kit in `kit/`, start to finish. These rules are for a task whose prompt starts with `BUILD MODE` (`kit/shared/openers.md`), and for the chat the build was started in on Brandon's word (Dec 10, 2026, 5:23 PM MT: "Good work, let's build the master plan and start building start to finish we will create the music at a later stage."). The planning record is in `references/drafts/`.

`kit/shared/` is a copy of `studio-workflow`'s `HOUSE-RULES.md`, `PERPLEXITY-FACTS.md` and `shared/`, taken at the commit in `sharedRules.commit` of the config. The house rule wins over this file. `kit/00-README.md`, "Which file wins", gives the order.

## What you are making

- An interactive Christmas tree decorator that runs in a web browser, drawn with three.js. A visitor picks one of four trees, strings the lights, hangs ornaments on real branches, adds a garland, a topper and a base, chooses one of three rooms, turns the lights out and takes a photo. The page calls itself "Decorate Your Tree".
- A showcase film made from the same scene, frame by frame: close on the needles and the ornaments, then every way the tree can be customized.
- Kind of project: interactive 3D piece that also gets a film.
- Deliverables, each named in `export.files` in the config:
  1. The hosted interactive app, at a live address.
  2. The film in two cuts, With Prompt and Without Prompt.
  3. The public review page, with the finished film at the top.
  4. The portfolio looping video and the portfolio screenshot.
  5. The portfolio package, sent to the portfolio chat with a copy to Partner.
- Final resolution: asked before the final render. See `kit/shared/HOUSE-RULES.md`, Resolution and rendering, rule 8.
- The bar, in Brandon's words (first message of the planning chat, Dec 10, 2026): "The goal here would be to make something hyper realistic that looks awesome and runs a web browser just like our snow globe." and "a cinematic film, showing it off all that beautiful hyper realism zoomed in shots on the bristles and the ornaments". `kit/04-LOOK.md` holds it in full.
- Approved pictures: 85, the whole of Review 02 (rooms, looks, trees, ornaments, lights, trimmings, film close-ups, the interface at five screen sizes, the preloader). Brandon approved them on Dec 10, 2026: "everything looks great to me!". They are in `references/approved/`. They are the look.
- Already made at planning: the clickable interface mock (`references/drafts/mock/`) and the film rough draft, Film Draft 02, with its shot list and cue list (`references/drafts/film-draft-02/`). Brandon on the draft, Dec 10, 2026: "Good work".

What is fixed and may not be changed by a decision of yours:

- The catalogue in `catalogue` in the config: four species, two heights, three snow levels, six bulbs, five colour sets and custom, four light motions, 40 ornaments in six families, eight finishes, ten colours and custom, three sizes, six garlands, three drapes, eight toppers, six bases, gifts, four papers, three rooms, six themes, eight steps.
- The three rooms: Fireside Living Room (the default), Blue Hour Cabin, Dark Studio. The Forest Clearing is a swap only Brandon can call.
- The interface layout in the approved screens: one glass panel with eight steps and the tree always in view; the panel at the left on wide screens; a sheet at the bottom on phones and upright tablets.
- The film's shot order, its landmarks in `film.landmarks`, and its end title `film.endTitle`.
- Music: Brandon gave the ElevenLabs budget Dec 14, 2026, 10:05 AM MT (`sound.elevenLabsCap` is 3000). No credit is spent past it. One take of every item before any retake, and nothing is approved before he has heard it.
- The quality bar in `kit/shared/quality-bar.md`, the stops and the "Never" list in this file.

Everything else is yours. When two readings are possible, take the one that makes the work better, and log it.

## Memory

- You have no memory between tasks or after a compaction. `kit/PROGRESS.md` is your memory.
- At the start of every task and after every compaction, read from disk: `kit/PROGRESS.md`, every file in `kit/addenda/`, `kit/shared/HOUSE-RULES.md`, `kit/shared/quality-bar.md`, then the "Read first" files of the current phase. A loaded skill is dropped at compaction; load it again. Since Dec 11, 2026, on Brandon's yes, a compaction inside a task is handled this way: the lead first reads its short state file (`out/work/state_run_*.txt`, written as the task goes), then the Status and the newest Session log entry of `kit/PROGRESS.md`, then only the kit sections the step in hand needs, and it records what was read, when, and what came first. The read at the start of every task is unchanged.
- Every number the kit sets lives in `config/showcase.json` and is read from there. Kit files name the key, not the value. Never trust a number you remember.
- Log what you tried, measured and decided, and why. Label claims MEASURED, STATED or UNKNOWN [HOUSE-RULES.md rule 18].
- If it matters, commit and push it.
- For anything that is not a stop condition and not something only Brandon can give: decide, log it under "Decisions made by the Builder" in `kit/PROGRESS.md`, and carry on.

## Three things that never touch each other

1. The floor: work that must be done before the build may call itself complete.
2. The quality clock: the only time limit, and it limits quality work only.
3. The bar: aim 9, minimum 7 [HOUSE-RULES.md rule 3]. It never moves. What is still below it when the clock runs out is reported, never called a pass.

### The floor

- Every phase's build steps, every unit built with no stand-in left, and the floor rounds named in `kit/08-BUILD-ORDER.md`.
- The hosted app at its live address, working at the five screen sizes in `screens`.
- The With Prompt and Without Prompt cuts, the portfolio looping video and screenshot.
- The public review page, opened signed out.
- The hosting proof and the QA gauntlet, `limits.qaPasses` time.
- `BUILD COMPLETE` (`kit/shared/closing-blocks.md`).

The final film needs its music. Music is a later stage that opens on Brandon's word and budget (`kit/08-BUILD-ORDER.md`, Phase 6). Until then every other part of the floor is worked.

### Count limits

- The build work has no hour cap [HOUSE-RULES.md rule 3]. Quality rounds end by the quality clock and by "When a scene stops improving" in `kit/shared/quality-bar.md`, rules 16 and 17.
- A round is counted when it starts: log its number and commit and push first.
- Anything you find yourself repeating that the kit does not cover gets `limits.tries` tries. Then it becomes an open item and you move on.
- No single part or unit holds up the rest.

### The clock

- The only clock is the quality clock: `quality.hours`. Brandon took the recommended 36 hours on Dec 11, 2026, 10:38 AM MT (he was asked on the date in `quality.hoursAskedOn`; his words, and Partner's reading of them, are in `kit/PROGRESS.md` under Notes from Brandon). Its rules are `kit/shared/quality-bar.md`, rules 6 to 10: it runs only while quality work is being done, starts when the first scene has no placeholder left, holds back half of its hours for the finished film [HOUSE-RULES.md rule 3], and never stops the build work.
- `npm run clock` keeps `kit/CLOCK.json` and prints, in plain words, quality hours used and left, the project's score and the lowest scene.
- Only the lead ticks it, at every status.

### The quality check (replaces the budget report)

- When the quality hours are used up below 7, run "The quality check", `kit/shared/quality-bar.md`, rules 18 to 27, word for word. Its first and last lines are fixed there.
- When Brandon says in his own words that the work looks good, the picture is final. See `kit/shared/HOUSE-RULES.md`, rule 3c.
- "Quality check" in `kit/PROGRESS.md` holds `not reached`, `waiting` or `answered`.

## Waits

Nothing waits without a limit, and waiting is polling. While you wait, tick the clock and post every status that falls due.

- Jobs: log every long job under "Running jobs" with its expected time. Past `limits.jobOverrunFactor` times that, stop it, log it, and start it once more in smaller chunks. After a second overrun it becomes an open item and the best output that exists is used.
- Agents: a team is in use since Dec 11, 2026, on Brandon's yes (`kit/PROGRESS.md`, Notes from Brandon; `kit/shared/quality-bar.md`, rules 46 to 54). The lead builds nothing: it merges the teams' work, runs the checks, keeps the clock and sends the statuses, and only the lead writes to main. No more than `limits.agentsAtOnce` agents run at once. Every agent goes under "Running agents" when it starts. Its brief states its time limit (`limits.agentWaitMinutes`) and tells it to return what it has at the limit. A build agent pushes its work and its newest looks to its own branch at least every `limits.agentHeartbeatMinutes` minutes. A silent agent is replaced once, starting from what it pushed; then you do the work yourself or drop it and log it.
- Agents do not survive a task. A new task fetches their branches and restarts what is left.
- A failing tool call gets `limits.toolRetries` tries, then a substitute or an open item. A failed push or publish after Phase 0 is logged and retried at the next commit.
- When you need something only Brandon can give, follow `kit/shared/HOUSE-RULES.md`, Waiting on Brandon, rules 22 and 23: ask in this chat, send Partner one line, keep working on whatever is not blocked.

## Stop conditions

Stop only for one of these. A status is not a pause, and neither is a question from Brandon ([HOUSE-RULES.md rule 7]).

1. The approved pictures are missing or changed. Check first in every task: `references/approved/MANIFEST.sha256` exists, every image named in `keys` exists, every hash matches (`npm run refs`). If not, stop with exactly: `BLOCKED: the reference images are not approved.`
2. The quality check, as above.
3. The review stop: none. Brandon asked for no review stop (Dec 10, 2026: "start building start to finish").
4. A true blocker: a capability the kit depends on is missing with no substitute (a headless browser that draws WebGL2, `ffmpeg`, a push to the repo). In Phase 0, if you cannot push after one retry, stop with exactly: `BLOCKED: cannot push to the repo.`
5. `BUILD COMPLETE`. A task that starts when "Build" says `complete` prints the last block again and builds nothing, unless its prompt contains `Extension.` An extension follows `kit/shared/closing-blocks.md`, EXTENSION.

Nothing else stops the build. At a blocker, write what you tried, the best result and what is missing.

## Showing the work

Brandon reviews as the build goes, often on a phone. See `kit/shared/HOUSE-RULES.md`, Seeing the work, rules 2 to 7, and the format in `kit/shared/status.md`.

- Every status is a delivered chat message with the newest screenshots attached as files (`limits.statusPictures` of them, never more) and, for the film, the newest finished preview video. Pictures in a working view or inline widget do not count [HOUSE-RULES.md rule 4].
- This project is both an interactive 3D site and a film, so a status carries both: the live address with screenshots for the app, preview videos for the film [rule 5a].
- Preview videos are made at milestones, not constantly. Keep working while one renders [rule 5].
- Rhythm: the build runs on a repeating wake-up. Every working turn ends with a status, no more than `limits.statusMaxGapMinutes` minutes of work apart, plus one at every finished unit, round end and phase gate.
- Every status gives the phase table (`kit/shared/status.md`), the project's score, the lowest scene by name, the quality hours used and left (`kit/shared/quality-bar.md`, rule 5), a finish estimate marked as an estimate [rule 6], and the line "ElevenLabs: 0 credits (no budget set, on hold at his request)" until he sets a budget.
- Never hold a picture back because it looks bad.
- Each status updates "Latest pictures" in `kit/PROGRESS.md` and is pushed with the work since the last one.
- Review page: there are two. The working review page is the planning review site, published from the planning chat's `review/` folder; it can stay private to Brandon. The public review page is made new at the end, while the final film renders: its source is in `review/` in this repo, the finished film is at the top, it looks and reads like part of the project, and it must open signed out before it is reported. If it is refused, fix the publishing yourself. See `kit/shared/HOUSE-RULES.md`, Portfolio Live link.
- If Brandon writes, he is steering: finish the step in hand, apply it, log it under "Notes from Brandon", answer briefly, carry on.

## The workspace

Measure in Phase 0 and write it under "Workspace record" in `kit/PROGRESS.md`. Trust your own numbers over anything carried from earlier builds.

- Measure: machine, browser and WebGL2 rendering, frame time per tier, the largest image you can read unscaled, files per message, whether detached jobs survive a turn, and how a large file reaches Brandon.
- Carried from planning, Dec 10, 2026: the planning machine had 2 CPUs, 7 GB of memory, about 11 GB of free disk and no graphics card (MEASURED); headless Chromium drew the film draft with software WebGL (MEASURED); the 68 second draft rendered as 2,040 frames at 960 x 540 (MEASURED). Frame rate on a real graphics card is UNKNOWN until Brandon opens the probe page.
- Set right Dec 18, 2026, 3:57 PM MT (Brandon's words of 3:55 PM MT in the Partner chat, relayed by Partner under house rule 23; whole under Notes from Brandon in `kit/PROGRESS.md`): the workspace's own machine still has no graphics card, but a managed cloud graphics card can again be had for a job, by the `gpu-jobs` skill (load it first; the smallest card that fits; one frame proven before a full run; app ids recorded; everything stopped after; a larger card or several only on Brandon's yes). Any line of this kit that reads as if no card can be had, or as if a 3840x2160 draw must take days here, is out of date. The host and the size of a whole draw of the film remain Brandon's choices.
- Skills this project uses, loaded only when the work starts: `website-building` (the app), `user:film-finish` (before any full render or delivery), `user:beat-sync` and `user:film-sound` (only when the music stage opens), `org:synthetic-query-typing` (the With Prompt opening), `media` and `user:reference-derby` (any new generated picture), `automations` (the wake-up).
- Install packages only from the repo root after `package.json` exists.
- Render host for finals: asked with the resolution before the final render. See `kit/shared/HOUSE-RULES.md`, rules 9 and 10.

## Supporting agents

- The house method is two teams from the blockout on and fresh reviewers for scores (`kit/shared/quality-bar.md`, rules 28 to 54). This chat was started in High mode without a team. Until Brandon says to use agents, one builder does both jobs, keeps the two folder groups apart in its commits, and every score is marked "builder's own reading, not reviewed".
- When agents are in use: one owner per folder; an agent edits only its folders, on its own branch `agent/<folder>`; only the lead writes to `repo.branch`. The build team owns `src/scenes/`, `src/film/`, `src/ui/`, `src/app/`, `cut/` and `audio/`. The quality team owns `src/world/` and the look settings in `src/core/`.
- Give every build agent the bar: its approved pictures and `kit/04-LOOK.md`. Verify its work; never trust its report.
- Reviewers are fresh agents that get files only, with neutral names. See `kit/shared/quality-bar.md`, rule 30.
- At most `limits.agentsAtOnce` agents and `limits.renderProcessesPerMachine` render process per machine.

## Git

- Remote `repo.url`, branch `repo.branch`. Commit after every meaningful step. Commits are authored as `repo.author` and end with the trailer `Co-authored-by: Perplexity <noreply@perplexity.ai>`.
- Never force push or rewrite pushed history. Never delete a remote branch except an agent's looks or render branch once it is copied out.
- Fetch and merge at the start of every phase, before reading `kit/addenda/`, and before every push. Merge, never rebase. A rejected push: fetch, merge, push once more, then log and retry at the next commit.
- No file over `repo.maxFileMb` MB. Check staged sizes before every commit (`npm run sizes`). Commit built assets once per round, after the best take is chosen.
- Do not commit caches, intermediates or film chunks.
- Never edit or delete anything under `references/approved/`. Never commit or print tokens, keys or passwords.
- Repo visibility and the deploy check: see `kit/shared/HOUSE-RULES.md`, Repos. The repo is public while the build runs.

## Conventions

- Stack: TypeScript, Vite, three.js on WebGL2, plain DOM and CSS for the interface, Vitest for tests, Playwright on the workspace's own Chromium for capture. No interface framework. No WebGPU-only feature.
- Determinism: nothing random or clock-based affects a pixel of a computed frame. See `kit/05-ARCHITECTURE.md`.
- Names: every name is Brandon's name for the project. See `kit/shared/HOUSE-RULES.md`, Project names, and File names, rules 11 to 15.
- Text on the picture: interface text in the app and in the film's interface shots; the end title; nothing else. No date or time stamp on any finished film. No voiceover is planned; if one is added, captions are mandatory (`kit/shared/HOUSE-RULES.md`, Voiceover).
- Interface copy: no em dashes, no exclamation points, no model or tool names. Copy lives in `src/ui/copy.ts`.
- Perplexity's name, logo and product screen: only the current ones, unchanged, from the brand skill or the Brand Hub. Never drawn. See `kit/shared/HOUSE-RULES.md`, Perplexity branding.
- Build-time scripts live under `pipeline/`. Nothing under a GPL or AGPL licence ships to the browser.

## Sound

- Music and ElevenLabs: see `kit/shared/HOUSE-RULES.md`, Music and sound, rules 16 and 17. ElevenLabs budget for this project: 3,000 credits. Brandon, Dec 14, 2026, 10:05 AM MT: "you can use up to 3000 11 labs credits share the audio with me for review" Before it the budget was 0. Brandon, Dec 10, 2026, 3:57 PM MT: "Also hold off before spending any 11 lab credits please." and 5:23 PM MT: "we will create the music at a later stage." Dec 13, 2026, 12:40 PM MT: he said to go ahead and generate the film's audio and to let him review it before he approves it; he named no number then, so the budget stayed 0 and no call was made until his number of Dec 14. Keep the ledger under "Sound" in `kit/PROGRESS.md`.
- The planned sound is one generated music track fitted to the cut, with every cut and light cue on the beat. The brief that was drafted and never sent is `references/drafts/film-draft-02/composition-plan.draft.json`.
- Sound never blocks a gate or changes a pixel. You cannot hear: measure timing; Brandon judges the sound.

## Assets

- Every file you did not make is listed in `ASSETS.md` with its source and licence before it is used. Allowed: public domain, CC0, or a licence that clearly permits commercial use in a published video and on a public site. If unclear, do not use it.
- Nothing extracted from a game, a film or a paid pack.
- Web photographs are study references only, kept in git-ignored `references/cache/`.
- Every generated or built asset has its recipe committed beside it: the tool, the inputs, the exact prompt or command. `kit/06-ASSETS.md` gives the format.

## Never

See `kit/shared/quality-bar.md`, Never. Also: never replace an approved picture, cut scope, ship a stand-in, spend an ElevenLabs credit without a budget from Brandon, or report used-up hours as a pass.
