# 09 · QA gauntlet

Project: Christmas Tree Builder

Run the acceptance list on the frozen build. Log pass, fail or not applicable with a command result, file, image or tested address under "QA results" in `kit/PROGRESS.md`.

Cap on full QA passes: none stated by Brandon; the kit runs `limits.qaPasses`.

After fixes, recheck what changed. Report remaining failures and what was tried; a failed required check stays open and blocks a finished claim. If progress stops, surface the blocker rather than running the same checks again. For readiness and below-minimum decisions, see `kit/07-QUALITY-BAR.md` and `kit/shared/HOUSE-RULES.md`, Seeing the work. See `kit/shared/closing-blocks.md` for handoff.

## The product

On the live address, in a fresh browser, at each size in `screens`. Evidence: a still per line per size, or a recorded pass.

1. The preloader shows, fills and gives way to the finished default tree. Nothing flashes unstyled.
2. Each of the six themes applies in one click and matches its approved picture in kind.
3. Each species, both heights, three snow levels.
4. Each bulb, each colour set, a custom colour, the amount at both ends, each motion.
5. Pick a design, finish, colour and size; hang it; move it; copy it; remove it; undo and redo each.
6. Fill tree, then Surprise me. No ornament touches another or cuts into a branch.
7. Each garland with each drape; rows at both ends. Each topper, size, glow. Each base; gifts at 0 and at the maximum; each paper.
8. Each room, each switch, lamps at both ends. Lights out in each room.
9. Rotate, move close to macro distance, back out. The camera never enters a wall, the floor or the tree.
10. Photo: Wide, Square, Tall; the saved picture opens and matches the view; the share link opens the same design in a fresh browser.
11. Reload: the design returns. A broken share code opens a repaired design, not an error.
12. Keyboard only: every control reachable, named and visibly focused. Reduced motion honoured.
13. No WebGL: the plain page shows.
14. Frame rate: Brandon's probe results recorded for his Mac and phone, or `UNKNOWN` with the date he was asked.
15. No console errors through the whole pass.

## The picture

1. Every key in `units` has a fresh comparison image from the frozen build.
2. `npm run parts`: no stand-in left; fallbacks listed.
3. The fine-detail check at delivery resolution before any full render: needles in S01, S06 and S18; glitter; the dark walls; the foil in S16 [HOUSE-RULES 10].
4. Faults, declined issues and fallbacks are logged in `kit/FAULTS.md` and `kit/PROGRESS.md`.

## The film, sound and card

1. Both cuts exist, play, and are named by the house rule; frame count equals length times rate; no date or time stamp anywhere.
2. The music and the first scene fade in. The end title reads "Decorate Your Tree".
3. Every landmark falls on its frame; with music, on its accent within `film.cutToleranceFrames`.
4. Loudness and true peak inside `sound`. How it sounds: Brandon's call.
5. The With Prompt cut uses Brandon's exact prompt text and the current Perplexity product look from the brand source.
6. The portfolio loop is inside `card.seconds`, loops with no visible seam, has no interface, text or sound; the screenshot is named by the house rule.
7. The stress encode shows no blocks in the needles or the dark walls.

## Hosting and the machine

1. A clean clone, `npm ci`, `npm run build`, `npm run hostcheck`: sizes inside `host`.
2. The deploy check passes (kit/shared/HOUSE-RULES.md, Repos).
3. The live address and the public review page open signed out in a fresh browser; the film at the top of the review page plays.
4. `render:local -- --test` instructions are in `README.md` and were run once where a machine with a graphics card was available; otherwise marked `UNKNOWN`.

## The repo

1. `README.md` has the addresses, the render steps, the deploy steps and the credits.
2. `ASSETS.md` lists every file not made here, with source and licence; every built asset has its recipe.
3. `references/approved/` matches its manifest.
4. `kit/PROGRESS.md` holds the decisions, the open items and the final readings.
5. No secret is tracked; no file is over `repo.maxFileMb`; the intended revision is pushed.
