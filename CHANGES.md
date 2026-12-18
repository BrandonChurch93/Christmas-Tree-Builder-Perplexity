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
