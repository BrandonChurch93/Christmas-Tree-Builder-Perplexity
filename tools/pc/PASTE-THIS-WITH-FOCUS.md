# Paste this into Claude Code on the Windows PC: the film with the number FOCUS

NOT RUN: the number FOCUS has not run with the real recorder, on a graphics card, on Windows or at 3840 by 2160. It
ran only with a stand-in recorder on Linux. The trial frames of step 1 are its first pictures by this tool.

This text is for one case only: Brandon has asked for another focus blur in the six close shots (shots 1, 4, 6, 10, 15
and 16) than the film has. It stands beside the text without FOCUS (`tools/pc/PASTE-THIS.md`), which stays true for
its own commit. At this text's commit the trial (`ready`) runs again whole, 40 to 100 minutes by an ESTIMATE, before
any go: a trial that passed at another commit does not count here.

The PC needs: about 72 GB free on the drive it works on (an estimate; the tool reads the disk and says), Node 20 or
newer, git, and ffmpeg with ffprobe on the PATH (`winget install Gyan.FFmpeg`, then a new terminal).

Brandon, two plain words before you paste:

- Nothing of this has run on Windows yet. Tonight may be its first run there; every step says what it found.
- If you see the words `Filename too long`, the clone has failed (some pictures in the repository have names
  longer than Windows allows without a setting). Claude Code then takes the fallback of step 1 below, once: a
  checkout without those pictures (the film needs none of them). If the words come again after that, do one
  thing: stop there and send those lines to the chat with the remote team.

---

You are on Brandon's Windows PC, the one with the graphics card. The work: draw the film of the Christmas Tree
Builder on this PC's card, frame by frame, and join it with ffmpeg. It is a silent picture of 68 seconds.

- Repository: https://github.com/BrandonChurch93/Christmas-Tree-Builder-Perplexity.git
- COMMIT: NOT-YET-SET (the remote team writes tonight's full hash here; do not start while this line names no hash)
- SIZE: 2160 (3840 by 2160)
- RATE: 60 (4,080 frames)
- FOCUS: NOT-YET-SET (Brandon's number, written here by the remote team: 1 the focus blur as it stands, 0.5 half
  of it, 0 none; do not start while this line names no number, and choose none yourself)

1. The folder. Some pictures in `out/` have names over Windows' 260 letters; git writes them only with the
   setting `core.longpaths`. (Not run on Windows: if a line here does not do what it says, STOP and report.)
   Type each line as it stands: they are the same in Git Bash and in PowerShell.
   - If the folder `Christmas-Tree-Builder-Perplexity` is NOT there: `git clone -c core.autocrlf=false
     -c core.longpaths=true` and the address above, go into it, `git checkout COMMIT`.
   - If it IS there from this afternoon: go into it, `git config core.longpaths true`, then `git ls-files`.
     If `git ls-files` prints no line at all, the first clone's checkout failed: `git reset --hard HEAD`, once.
     If it prints lines, reset nothing. Then `git fetch origin`, `git checkout COMMIT`.
   - THE FALLBACK, only if git still says `Filename too long` with that setting on (git 2.35 or newer): in the
     folder, the next line as it stands, then `git reset --hard HEAD` once, `git checkout COMMIT`. It leaves the
     status pictures of `out/status` out and nothing else. Say in your report that you took it.
     `git sparse-checkout set --cone assets-src audio config cut docs kit out/compare parts pipeline public references src tests tools`
   - Either way `git status` must now name no changed tracked file. If it names one: STOP and show it to Brandon.
   This afternoon's trial does not count for tonight's commit: `ready` runs again first, then STOP, then Brandon's go.
   `ready` runs `npm ci` (some minutes) unless the folder's node_modules was made from this same
   package-lock.json, and says in one line which. Either is meant, not a fault.
2. Read `tools/pc/PC-RENDER.md` whole and do as it says, in its order. Choose nothing that it does not name.
3. STEP 1, the trial, draws no film: `node tools/pc/film.mjs ready --size 2160 --rate 60 --focus FOCUS`
   (sections 3 to 5), with the number above in the place of FOCUS. Add `--focus FOCUS` in the same way to every
   command of `PC-RENDER.md` that names `--size`.
   If the build stops with `THE BUILT SITE IS NOT THE BUILD DRAWN REMOTELY` and names THE SECOND WAY, take it
   without waiting: the same command with `--site remote` added, and say in your report that you took it.
   Then STOP. Show Brandon the block it prints between its two marked lines, name the report's folder, and ask
   him the one question of section 5. The block's line that begins `focus` says the number in force and the most
   focus blur each of the six shots is drawn with. Show him the close frame `f01198.jpg` of the report's folder
   `trial-2160` (shot 6), and with it `f00780.jpg` (shot 4) and `f01884.jpg` (shot 10): the focus he judges there
   is the focus of the film.
   At a FOCUS below 1, ONE CHECK MORE before you show him the block (`PC-RENDER.md`, section 4, THE ONE PROOF): it
   is the only proof on this PC that the number reached the page, and the tool does not make it. In the block's
   table read the two numbers in brackets at the end of the rows `shot1`, `S06`, `S10`, `L3` and `L4twinkle`
   (shots 1, 6, 10, 15 and 16; shot 4 has no row) and say them to Brandon beside the number in force. At 0.5 they
   must lie from 32 to 66 in `shot1` and `S06` and from 32 to 213 in the other three; at 0 every one must be 32.
   A 256 in any of the five at 0.5 or at 0 means the number did not reach the page: STOP, no go, report. For
   another number section 4 gives the rule. (REASONED from the code, not measured on a card.)
   At a stop of the look gate: show Brandon the rows it names and the pictures of each (the card's and the one
   drawn remotely), and wait. The word `--own-picture` is typed only on his yes, never on your own judgement.
4. The long draw (section 6) begins only when Brandon says go. Do not start it on your own judgement. Its command
   carries the same `--focus FOCUS`. If Brandon wants another number after the trial, `ready` runs again with it.
5. Send nothing and publish nothing without Brandon's yes. Add no sound. End no program of his.
6. Where a step says STOP, stop and report as section 9 says. Do not mend the tool or the film to get past it.
