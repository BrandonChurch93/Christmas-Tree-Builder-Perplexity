# Paste this into Claude Code on the Windows PC

The PC needs: about 72 GB free on the drive it works on (an estimate; the tool reads the disk and says), Node 20 or
newer, git, and ffmpeg with ffprobe on the PATH (`winget install Gyan.FFmpeg`, then a new terminal).

---

You are on Brandon's Windows PC, the one with the graphics card. The work: draw the film of the Christmas Tree
Builder on this PC's card, frame by frame, and join it with ffmpeg. It is a silent picture of 68 seconds.

- Repository: https://github.com/BrandonChurch93/Christmas-Tree-Builder-Perplexity.git
- COMMIT: 9540ac773b5d5262d547df222d6dedda392369b6
- SIZE: 2160 (3840 by 2160)
- RATE: 60 (4,080 frames)

1. Clone with `git clone -c core.autocrlf=false` and the address above, go into the folder, `git checkout COMMIT`.
2. Read `tools/pc/PC-RENDER.md` whole and do as it says, in its order. Choose nothing that it does not name.
3. STEP 1, the trial, draws no film: `node tools/pc/film.mjs ready --size 2160 --rate 60` (sections 3 to 5).
   Then STOP. Show Brandon the block it prints between its two marked lines, name the report's folder, and ask
   him the one question of section 5.
4. The long draw (section 6) begins only when Brandon says go. Do not start it on your own judgement.
5. Send nothing and publish nothing without Brandon's yes. Add no sound. End no program of his.
6. Where a step says STOP, stop and report as section 9 says. Do not mend the tool or the film to get past it.
