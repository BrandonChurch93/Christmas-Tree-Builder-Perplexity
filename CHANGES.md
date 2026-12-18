# CHANGES made on this PC

One entry a change: the file, what was changed, why, and what it did. Written by the PC's agent; carried to the branch by tools/pc/walk.mjs.

## Dec 18, 2026, the agent on the PC

- 11:20 AM. Started: node tools/pc/walk.mjs --focus 0.5, at 5d1025eb, from C:/ctb. The run outlived the command that started it (same process, later status time).
- 11:31 AM. STOPPED THE TRIAL. Under --use-angle=d3d11 the card drew frames 60 and 120, then S06, L3, L4twinkle and S10 saved no frame: each time the browser's GPU process ended with exit code -1073741819 (0xC0000005). Windows logged no driver reset. Suspected, under test: Chromium's own GPU watchdog. No process was found alive after --stop.
- One command of mine was refused by the checker (a test script with a removal by a shell variable). Way taken: no removal at all, new empty folders instead.
- 11:33 AM. THE BROWSER'S WORDS CHANGED TO VULKAN; no file of the repository was changed. Each tried alone on frame 1050 at 3840x2160, tier final:
  --use-angle=d3d11: the GPU process crashes (0xC0000005), at the tier preview too; frame 780 draws. With --disable-gpu-watchdog: the same crash, so the watchdog is NOT the cause. The cause inside Direct3D 11 is not known.
  --use-angle=gl --disable-gpu-watchdog: no WebGL2 at all (GPU process exit code 34).
  --use-angle=vulkan --enable-features=Vulkan: DRAWS, 6.7 s, 66 samples, no lost context.
  The command from now on: node tools/pc/walk.mjs --focus 0.5 --words "--use-angle=vulkan --enable-features=Vulkan"
  The trial frames of these tests lie in ~/ctb-film/2160/wordtest*; none goes into the film.
- 11:40 AM. tools/mac/render.mjs, row 150, CHANGED: the window is 960x540 when the address says format=preview (1920x1080 as before for everything else). Why: the look gate called 5 rows plainly broken. I looked: the card's pictures were right, but frames with the interface are saved as a picture of the whole window, so the 960x540 page stood small in a 1920x1080 one. The film (format=uhd) is drawn exactly as before. The gate was then run again in full and did not stop; no --pass word was used. Its rows: report/notes/look-again.txt.
- 11:42 AM. THE DRAW BEGAN, three browsers at once, chosen by the tool's own trial (74.5 s with one, 46.6 s with two, 46.1 s with three; every frame the same to the bit). THE FILM IS DRAWN BY SPANS, the tool's standing way. Finish estimated then: 3:44 PM by this PC's clock.
- 11:45 AM. THE PACE, as the status gives it, each an ESTIMATE: after 120 frames the mean 1.4 s a frame (draw and save, 3 browsers at once), the slowest 5.2 s (frame 8, S01); 2.6 hours of drawing still to come; EXPECTED FINISH Fri, Dec 18, 2:44 PM by this PC's clock. The line TIME says however long it takes: nothing was restarted for time.
- THE RUN LIVES APART: process 44964 went on after the command that started it had ended, with later status times and 120 frames saved.
- 11:48 AM. tools/mac/render.mjs, the function within, CHANGED: its timer is ended when the race ends. Why: the pass even-02 (3 browsers) aborted after 192 of 240 frames, exit 134, "JavaScript heap out of memory" at 4.1 GB. Each frame's picture text (about 20 MB) was held by its timer until the 4 minutes of its bound ran out. Proven apart on the old and the new function before the change (30 pictures of 20 MB; the bound and the errors still work). The picture is not touched. The run was not stopped: each pass starts the recorder anew. Nothing was lost: the 192 frames stood, one half-written file (624) was moved to broken by the tool and drawn again.
- 12:01 PM. The memory mend holds in the draw itself: even-06, 240 frames with 3 browsers, was whole at its first try, no error (the same length of pass had aborted at 192 frames before the mend).
- 12:15 PM. SEEN, nothing changed: frames 1680 to 1702 (even, the first of S10) took 1 or 2 drawings more than tools/pc/counts.json says (frame 1680: 133, the table 132). Only the estimate goes by that table, so the status gives its cruder figure. Black frames kept so far: 0, 2, 4 and 1890 to 1918 (even), all on the cut's list.
- 12:40 PM. SEEN, nothing changed: frames 2880, 2882, 2884 are NOT black on this commit (mean 48, 60, 43 of 255), and of the fade in only 0, 2, 4 (even) count as black (frame 10: 5.6; 20: 23; 34: 47). The list of dark frames was measured on an earlier build; it allows black there and does not ask for it.
- 1:06 PM. THE INTERFACE FRAME, asked in NOTE 4: frame 930 (ui 1) opened at its own size: the picture is 3840 by 2160 and the stage fills the whole frame, all four corners; the panel, the buttons and the text are sharp. The draw: 2,951 of 4,080 frames, every pass since the memory mend whole at its first try.
