# (1119) 4, (1122), (1128), (1131): a frame begun in the middle of a shot against a run

Clock when written: 01:34 UTC Dec 18 (6:34 PM MT Dec 17). All MEASURED by the look builder.
Limits: 640 by 360 (window 1920 by 1080, ratio 1/3, headless Chromium, no graphics card), 1 sample, tonight's words with farfresh, the 61st cut's tree (join 2). Frames in the count of 4080. Errors 0 in every run.
"Alone" is a fresh browser whose first drawn frame is that frame.

| Shot | Frame alone | Against | Px that differ | Where |
|---|---|---|---|---|
| S05 | 870, 900, 926, 956 | run from the shot's first frame 840, steps of 2 | 0 each | |
| S05 | 904 | same run | 2, by 1 level | 2 lamps on the tree |
| S05 | 908 | same run | 13, by 1 level | 8 lamps on the tree |
| S05 | 912 | same run | 15, 1 over 8 levels, most 21 | 3 spots on the tree, 13 px in one lamp at x 433 to 442, y 121 to 128 |
| S05 | 940 | same run | 3, by 1 level | 3 lamps on the tree |
| S06 | 1036 | run from the shot's first frame 960, steps of 4 | 0 | |
| S06 | 1036 | run from 1016, steps of 2 | 0 | |
| S08 | 1440 (the shot's first frame) | run out of S07, 1432 on, steps of 2 | 0 | |
| S08 | 1516 | run from the shot's first frame 1440, steps of 2 | 0 | |
| S08 | 1516 | run from 1496, steps of 2 | 0 | |
| S10 | 1820 | run from 1796, steps of 2 (the riser's cue at 1800) | 0 | |
| S10 | 1820 | coarse run from the shot's first frame 1680, steps of 20 (8 frames) | 0 | |
| S10 | 1800 of the coarse run | the same frame of the run from 1796 | 0 | |
| S11 | 1936 | run from 1916, steps of 2, through the cut at 1920 | 0 | |

Count: S05 8 frames alone, 4 at 0 px. S06 1 frame against 2 runs, 0 px. S08 2 frames, 0 px. S10 1 frame against 2 runs, 0 px. S11 1 frame, 0 px.
With the 14 places of W1103-wider-measure.md every one of the 21 shots has at least one place measured; no shot has more than the frames named, and S11 has no run from before 1916.

## S05, the one state found

- It lives only while a look races up the string after a cue (cues at 870, 900, 930): 0 px at the cue itself and once the race has ended (926, 956). It does not stay to the cut.
- Size: at most 15 px of 230,400, on single lamps, none on the interface. No eye sees it at this size.
- Runs agree with one another: from 840, from 868 and from 896, 0 px at 900, 904, 908, 912.

## The PC's own two passes in S05 ((1131) 2)

- Steps of 1 from 840 to 916 (77 frames).
- Even pass from 840 in steps of 2: 39 frames (840 to 916) against it: 0 px each.
- Odd pass by spans (a fresh browser whose first frame is 841): 38 frames (841 to 915): 0 px each.
- Odd pass by shots (840 drawn first and thrown away, then 841 on): 38 frames: 0 px each. For the record; that way does not draw tonight.

## Seconds a frame here (no graphics card), for what it is worth

S10 1796 to 1820: 47 s. S06 1016 to 1036: 22 s; S06 960 on: 5 s at first. Other shots about 3 s.

## Not shown

3840 by 2160, a graphics card, the final tier with 32 samples, any frame not named above.

## (1133) 3, read in the code, not built

- The two numbers are two fields of one setting (lights.motionFill: wide, least) under the one word showfill (src/world/lights/motion.ts, shownLevel). wide is read by Chase alone; least by Chase and by Fade.
- The higher least without the wider head: yes, by one number (wide back to 0.10), no new code.
- For Fade alone: not as written; least is shared. It needs one line (Chase keeps its own least) or a second word.
- The first 7 frames (of 2040) of a Twinkle look after a Chase look: the new look races up the string from the foot (src/film/looks.ts, race); the lamps above the front still burn in the Chase look, which the fill makes brighter. Measured: the px that differ shrink upward frame by frame (lowest y 352, 353, 352, 332, 271, 148, 65 at 1380 to 1386) and are 0 from 1387.
