# Christmas Tree Builder: what to expect on the PC tonight

Written by the film team of the remote build after its last read of the render program at tonight's commit (Dec 17, 2026, about 6:43 to 6:55 PM MT), and passed on word for word by the lead at 6:55 PM MT. "The lead" in it is the remote team's lead, who writes the statuses in the build chat. "The paste" and `PASTE-THIS.md` are the text to paste into Claude Code, attached beside this file with tonight's commit already filled in.

Labels: MEASURED (on what machine), READ (in a file, by line), REASONED, ESTIMATE, NOT KNOWN.
Nothing here has run on Windows, in Git Bash or PowerShell, or on Brandon's card.

## (a) What must stand on the PC before the first command

1. Node 20 or newer. Checked by `preflight`: `node must be 20 or newer`. If Node is not there at all the shell
   itself says it does not know `node`; the text has no line for that.
2. git (Git for Windows). Not checked before the clone (the shell's own error). `preflight` prints its version;
   under 2.35 it says `THIS GIT IS OLDER THAN 2.35` and goes on (only the fallback for long names is then closed).
3. ffmpeg with ffprobe and the libx264 encoder on the PATH. Checked by `preflight`:
   `ffmpeg is not on the PATH (winget install Gyan.FFmpeg, then open a new terminal)`, `ffprobe is not on the PATH`,
   `this ffmpeg has no libx264 encoder`.
4. A browser: none beforehand. The step `build` installs its own Chromium (`npx playwright install chromium`).
   If it fails: `the browser's install failed: its whole text is in <log>. Report.`
5. The card's driver: no version is checked. `preflight` prints the card's name and driver as Windows lists them.
   The proof is the step `check`: its line `shot1: renderer ...` must name Brandon's card. Else:
   `NO DRAWING BY THE CARD under any of the sets of words...` (report the lines, try nothing else).
6. Free disk: 72 GB on the drive of `C:\Users\<name>\ctb-film` (4,080 frames of about 15 MB = 60 GB, an ESTIMATE,
   films about 2 GB, 10 GB kept free). Checked by `preflight`:
   `under 72 GB free at <folder>: free some, or name another folder with --home`. Beside it about 0.7 GB for the
   clone and about 1 GB for the modules and the browser: not checked. The drive should be NTFS (else about 30 GB
   more for a while): not checked.
7. The folder `Christmas-Tree-Builder-Perplexity`, cloned with `-c core.autocrlf=false -c core.longpaths=true` and
   set to the COMMIT. Checked: `git status` must name no changed tracked file (the paste), and `preflight` stops
   with `tracked files are changed`, `git knows no file in this folder`, `N tracked files are missing from the
   folder`, `the clone converts line endings`, `the recorder is not the lead's file`.
8. The network: GitHub (clone), npm (`npm ci`), the browser's download, six font files from cdn.fontshare.com.
   Not checked ahead; a failure shows as `npm ci failed`, `the browser's install failed`, `the build failed at`.
9. Windows in English for the sleep setting: else the tool says it could not read the sleep and changes nothing.
10. `gh` signed in: only for sending, at the very end. Not needed for the draw.

## (b) What Brandon does by hand, in the order he meets it

1. He opens Claude Code in the folder where the clone shall lie (or lies) and pastes the lead's copy of
   PASTE-THIS.md. The ONE field the lead fills is line 20, `COMMIT:` (tonight's full hash). The text tells Claude
   Code not to start while that line names no hash.
2. Claude Code's own asking, before it runs a command (REASONED from how Claude Code is set by default; the two
   files do not speak of it; how Brandon's is set: NOT KNOWN). He may meet it for: `git clone`, `git checkout`,
   `git status`, `git config`, the read of PC-RENDER.md, `node tools/pc/film.mjs ready ...`, the opening of the
   pictures, and later `render`. If he answers "yes, and do not ask again" for `git` and for `node tools/pc/film.mjs`
   it will not wait on him in the night. If he walks away while a question is open, everything waits.
3. Only if ffmpeg or Node is missing: `winget install`, Windows may ask his leave in a window, then a NEW terminal
   (REASONED: Claude Code must be started anew to see the new PATH).
4. No browser window opens: the recorder starts the browser without a window (REASONED from the recorder: no word
   for a window is set). The site is served on 127.0.0.1 alone; a firewall question is not expected (NOT KNOWN).
5. During `ready` he waits. THE PC MUST NOT SLEEP during `ready`: the tool sets the sleep to never only when the
   long draw begins (READ, film.mjs 894, in `draw` alone). `ready` may last an hour or more (see c).
6. At the end of `ready` Claude Code shows him the block (between `===== CTB PC READY REPORT: BEGIN` and `END`),
   then frame 1884 (942) at 100 percent FIRST, then the other 20 trial frames. His to say: blocks in the gold ball's
   glass (a stop); the two caps at 1198 and 1884, a KNOWN fault, his alone whether it holds the draw.
7. If the look gate stopped: he is shown the rows and pictures; `--own-picture` only on his yes.
8. The one question of section 5: "May I send the report of this check?" Yes or no.
9. His go for the long draw. If the check's estimate is over 12 hours he is told the hours first.
10. During the long draw: the tool sets the PC's sleep on mains to never and puts it back after the join. The
    screen may be on or off. He may use the PC lightly; he must not give the card to another program (a game, a
    video editor), and he ends the draw only by Ctrl+C in its terminal, never by closing the window.
11. When the film at 30 a second is joined: he plays it whole. At the end: his yes before anything is sent.

## (c) How long each part lasts

Nothing is measured on Windows or on his card. A T4 card stands in below only because the tool holds its seconds.

1. The clone, about 0.7 GB: ESTIMATE 2 to 10 minutes by his line.
2. `preflight`: ESTIMATE under a minute.
3. `npm ci` and the browser: ESTIMATE 2 to 6 minutes (the text says "some minutes").
4. The build: MEASURED about 5 s on this Linux machine with the modules there (5:04:17 to 5:04:22 PM). On the PC
   ESTIMATE under 2 minutes. If the build is not the list's on Windows: one more run of `ready` with `--site remote`,
   ESTIMATE 1 to 3 minutes more.
5. `check`, 14 frames at 3840 by 2160, final tier: the tool's own table of a T4 at 1920 by 1080 (READ, film.mjs 75)
   sums to 212 s for the 14; four times the pixels gives about 14 minutes on a T4 (ESTIMATE). His card: NOT KNOWN.
   Up to three sets of browser words are tried, each costing a start.
6. `detail`, 7 frames alone: ESTIMATE 5 minutes on a T4 at this size.
7. `look`: 18 frames by the card at 960 by 540 (ESTIMATE 1 to 3 minutes), then THE SAME 18 IN SOFTWARE ON THE PC,
   always (READ, film.mjs 614 to 615). MEASURED on this Linux machine in software, under other load, by my own loop
   over the same 18 rows: 53 min 45 s (5:09:43 to 6:03:28 PM). On his PC: NOT KNOWN; ESTIMATE 15 to 60 minutes.
8. `ready` whole: ESTIMATE 40 to 100 minutes. A paste at 8:15 PM may not give a go at 9:00 PM.
9. The long draw: the tool's T4 table at 1920 by 1080 sums to about 7.1 hours for 4,080 frames (REASONED from the
   table; the film WAS drawn on a T4 at that size). Four times the pixels: about 28 hours on a T4 (ESTIMATE). On his
   card: NOT KNOWN until `check` prints `ESTIMATE for the whole film at 60 a second, one browser: N hours`.
   The even frames (the film at 30) are half of it and come first.
10. The joins (three films, x264 at 3840 by 2160 from 4,080 PNG files): NOT KNOWN; ESTIMATE 10 to 30 minutes each.
    MEASURED only with small trial pictures on Linux.
11. One bound to know: the recorder gives a frame 240 s (READ, render.mjs 28; the tool does not change it). The
    slowest trial frames (the twinkle, 42.4 s on a T4 at 1080) are about 170 s on a T4 at 2160 (ESTIMATE). A card
    slower than about two thirds of a T4 would fail there, and the check says so (`THE CHECK DID NOT PASS WHOLE`).

The first ten minutes when all is well: the clone ends and `git status` names nothing; `ready` prints the machine,
the card and its driver, node, the git line with the head, ffmpeg, `free disk at ...: N GB. The plan: 4080 frames of
about 15 MB ... 72 GB`; then `npm ci`, `npx playwright install chromium`, the build and its compare with the list
(102 files); then `=== THE CHECK AT 3840x2160 ...: 14 trial frames, no film ===`, `trying the browser's added
words: --use-angle=d3d11`, and `shot1: renderer <his card's name>; drawn 2; errors 0`.

## (d) The three likeliest failures in the first ten minutes

1. `Filename too long` (git's own words, at the clone or the checkout). Do: the paste's lines once
   (`git config core.longpaths true` and what follows); if git says it again, the fallback once (the sparse line);
   if again, stop and send the lines to the chat. MEASURED on Linux: 564 of 1,522 names are over 190 letters.
2. `ffmpeg is not on the PATH (winget install Gyan.FFmpeg, then open a new terminal)` or
   `under 72 GB free at <folder>: free some, or name another folder with --home`. Do: install and open a new
   terminal; or free the disk, or add `--home D:/ctb-film` (forward slashes) to EVERY command from then on.
3. `THE BUILT SITE IS NOT THE BUILD DRAWN REMOTELY ... THE SECOND WAY ...`. At COMMIT b6bc1780 the build was 0 differ in a Linux
   clone (MEASURED); whether a build on Windows gives the same files is NOT KNOWN. Do: the same command once more with `--site remote`, at once, and say so in the report.
   Before it, for the network: `npm ci failed` / `the browser's install failed`: the same command once more.

Just after the ten minutes: `NO DRAWING BY THE CARD under any of the sets of words`. Do: report the lines above it
whole; try no other word. That one ends tonight's draw until the remote team answers.

## (e) Where the frames and the film stand at the end

1. Frames: `C:\Users\<name>\ctb-film\2160\frames`, 4,080 PNG files (`f00000.png` on), about 60 GB (ESTIMATE, 15 MB
   each, 10 to 16; the check measures one). They stay on the PC "until the remote team says they may go". The tool
   never sends them and never deletes them.
2. Films: `C:\Users\<name>\ctb-film\2160\out`, three files, no sound:
   `Christmas Tree Builder - Silent Picture 30 fps - 3840x2160.mp4` (2,040 frames, made first),
   `... 60 fps - 3840x2160.mp4` (4,080 frames, 68.0 s), `... 60 fps Share - 3840x2160.mp4`.
   Size: about 2 GB together is the tool's own plan figure (READ, film.mjs 273), an ESTIMATE; the Share film is held
   to 45 Mbit a second, so at most about 0.4 GB (REASONED). The true sizes and each sha256 are printed at the join.
3. The report: `C:\Users\<name>\ctb-film\report\REPORT.md`, with `NOTES.md`, the logs and the look gate's pictures.
4. How they come back, each only on Brandon's yes, each needing `gh` signed in:
   `node tools/pc/film.mjs send --size 2160 --brandon-said yes` puts the report on the branch `pc-render` (public)
   and the 21 trial frames (about 0.3 GB, ESTIMATE) into a draft release;
   `node tools/pc/film.mjs publish --size 2160 --brandon-said yes` puts the three films alone into the draft release
   `film-pc-<commit>-2160`. A draft is seen only by those who may push. Without the last word both list and send
   nothing. Neither has run against GitHub (section 10 of the file says so). Whether GitHub takes each film's size:
   not read tonight.
5. If something stopped: `node tools/pc/film.mjs status --size 2160` and the tool's last 40 lines go to the chat.
