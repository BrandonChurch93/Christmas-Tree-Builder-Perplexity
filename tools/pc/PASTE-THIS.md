# Paste this into Claude Code on the Windows PC

The PC needs: about 72 GB free on the drive it works on (an estimate; the tool reads the disk and says), Node 20 or
newer, git, and ffmpeg with ffprobe on the PATH (`winget install Gyan.FFmpeg`, then a new terminal).

Brandon, two plain words before you paste:

- Nothing of this has run on Windows yet. Tonight may be its first run there; every step says what it found.
- If you see the words `Filename too long`, the clone has failed (some pictures in the repository have names
  longer than Windows allows without a setting). Do one thing: stop there and send those lines to the chat with
  the remote team. Nothing else is tried.

---

You are on Brandon's Windows PC, the one with the graphics card. The work: draw the film of the Christmas Tree
Builder on this PC's card, frame by frame, and join it with ffmpeg. It is a silent picture of 68 seconds.

- Repository: https://github.com/BrandonChurch93/Christmas-Tree-Builder-Perplexity.git
- COMMIT: NOT-YET-SET (the remote team writes tonight's full hash here; do not start while this line names no hash)
- SIZE: 2160 (3840 by 2160)
- RATE: 60 (4,080 frames)

1. The folder. Some pictures in `out/` have names over Windows' 260 letters; git writes them only with the
   setting `core.longpaths`. (Not run on Windows: if a line here does not do what it says, STOP and report.)
   - If the folder `Christmas-Tree-Builder-Perplexity` is NOT there: `git clone -c core.autocrlf=false
     -c core.longpaths=true` and the address above, go into it, `git checkout COMMIT`.
   - If it IS there from this afternoon: go into it, `git config core.longpaths true`, then `git ls-files`.
     If `git ls-files` prints no line at all, the first clone's checkout failed: `git reset --hard HEAD`, once.
     If it prints lines, reset nothing. Then `git fetch origin`, `git checkout COMMIT`.
   - Either way `git status` must now name no changed tracked file. If it names one: STOP and show it to Brandon.
   This afternoon's trial does not count for tonight's commit: `ready` runs again first, then STOP, then Brandon's go.
   `ready` will run `npm ci` once more tonight (some minutes): that is meant, not a fault.
2. Read `tools/pc/PC-RENDER.md` whole and do as it says, in its order. Choose nothing that it does not name.
3. STEP 1, the trial, draws no film: `node tools/pc/film.mjs ready --size 2160 --rate 60` (sections 3 to 5).
   Then STOP. Show Brandon the block it prints between its two marked lines, name the report's folder, and ask
   him the one question of section 5.
4. The long draw (section 6) begins only when Brandon says go. Do not start it on your own judgement.
5. Send nothing and publish nothing without Brandon's yes. Add no sound. End no program of his.
6. Where a step says STOP, stop and report as section 9 says. Do not mend the tool or the film to get past it.
