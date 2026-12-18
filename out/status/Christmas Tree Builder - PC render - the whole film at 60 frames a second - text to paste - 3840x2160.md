# Paste this into Claude Code on the Windows PC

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
- COMMIT: b6bc17803b9d12329aae01bc29da927ecb6cba22
  Stay on exactly this commit for the whole job: after `git checkout COMMIT` git says `HEAD detached`, which is
  right, so check out no branch (not `main` either, though it is newer), and run no `git pull`, `merge`, `rebase` or
  `switch`, because the lists, the site and the pinned pictures were measured at this commit and at no other.
- SIZE: 2160 (3840 by 2160)
- RATE: 60 (4,080 frames)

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
3. STEP 1, the trial, draws no film: `node tools/pc/film.mjs ready --size 2160 --rate 60` (sections 3 to 5).
   If the build stops with `THE BUILT SITE IS NOT THE BUILD DRAWN REMOTELY` and names THE SECOND WAY, take it
   without waiting: the same command with `--site remote` added, and say in your report that you took it.
   Then STOP. Show Brandon the block it prints between its two marked lines, name the report's folder, and ask
   him the one question of section 5.
   At a stop of the look gate: show Brandon the rows it names and the pictures of each (the card's and the one
   drawn remotely), and wait. The word `--own-picture` is typed only on his yes, never on your own judgement.
4. The long draw (section 6) begins only when Brandon says go. Do not start it on your own judgement.
5. Send nothing and publish nothing without Brandon's yes. Add no sound. End no program of his.
6. Where a step says STOP, stop and report as section 9 says. Do not mend the tool or the film to get past it.
