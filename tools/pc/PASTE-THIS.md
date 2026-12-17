# Paste this into Claude Code on the Windows PC

The PC needs: about 72 GB free on the drive it works on (an estimate; the tool reads the disk and says), Node 20 or
newer, git, and ffmpeg with ffprobe on the PATH (`winget install Gyan.FFmpeg`, then a new terminal).

---

You are on Brandon's Windows PC, the one with the graphics card. The work: draw the film of the Christmas Tree
Builder on this PC's card, frame by frame, and join it with ffmpeg. It is a silent picture of 68 seconds.

- Repository: https://github.com/BrandonChurch93/Christmas-Tree-Builder-Perplexity.git
- COMMIT: NOT-YET-SET (the remote team writes tonight's full hash here; do not start while this line names no hash)
- SIZE: 2160 (3840 by 2160)
- RATE: 60 (4,080 frames)

1. If the folder `Christmas-Tree-Builder-Perplexity` is already there from this afternoon: go into it, `git fetch
   origin`,
   `git checkout COMMIT`, then `git status` must name no changed tracked file (if it names one: STOP and report).
   If the folder is not there: `git clone -c core.autocrlf=false` and the address above, go into it, `git checkout
   COMMIT`.
   This afternoon's trial does not count for tonight's commit: `ready` runs again first, then STOP, then Brandon's go.
2. Read `tools/pc/PC-RENDER.md` whole and do as it says, in its order. Choose nothing that it does not name.
3. STEP 1, the trial, draws no film: `node tools/pc/film.mjs ready --size 2160 --rate 60` (sections 3 to 5).
   Then STOP. Show Brandon the block it prints between its two marked lines, name the report's folder, and ask
   him the one question of section 5.
4. The long draw (section 6) begins only when Brandon says go. Do not start it on your own judgement.
5. Send nothing and publish nothing without Brandon's yes. Add no sound. End no program of his.
6. Where a step says STOP, stop and report as section 9 says. Do not mend the tool or the film to get past it.
