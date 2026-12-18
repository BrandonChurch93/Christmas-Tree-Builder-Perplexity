# What the film's frames keep from frame to frame: the measure of (1098), and the answers to (1101)

Look builder, 4:31 PM MT, Dec 17 (clock read 23:31 UTC). All draws: second private join (tree 07bebd12, the 61st cut), 640 by 360, 1 sample, 60 a second, words `all,quietbud,twigbrown`. Frames are of 4,080 unless said. Pixels: of 230,400; "over 8" is the count that differs by more than 8 levels of 255.

## 1. The measure ordered in (1098) 3

A: one run in steps of 1, 2640 to 2680. B: the odd frames alone, begun at 2641. C: 2640 drawn first and thrown away, then the odd frames.

| Frame | B against A | C against A |
|---|---|---|
| 2641 | 55,309 differ (24 in 100); over 8: 332; most 102 | 0 |
| 2661 | 54,502 differ (24 in 100); over 8: 306; most 78 | 0 |
| 2679 | 53,132 differ (23 in 100); over 8: 286; most 118 | 0 |

- The difference of B does not die away along the span.
- The even frame 2660 of A is the same as frame 1330 of my 2,040 run: 0 pixels differ. So are 2640 and 2680 (1320 and 1340).
- My means draw at 60 a second.

## 2. The cause: PROVEN, not only reasoned. It is the lamps' far light.

Read: `src/world/lights/pool.ts` 551 to 598 and the note at `src/core/lookSettings.ts` 760. The far light (the lamps' glow on the needles away from each bulb) is made once and then only scaled by one number. It is made again only when it is stale (a new tree) or a lit bulb's hue has moved. So in Chase and Twinkle it holds the pattern of the frame it was made at. The note says in so many words that a film frame drawn first in a page differs from the same frame in a run.

The look word `farfresh` is in the tree (decision (685), point 2): off, outside all, with its own test. With it the far light is made again on every film frame.

Proof by draw, with `farfresh` added to the words:

| Draw | Result |
|---|---|
| 2684 alone against 2684 at the end of a run of 5 | 0 differ |
| 2684 alone with the word against 2684 alone without it | 0 differ |
| Odd frames 2699, 2701, 2703 against the one run 2698 to 2703 | 0 differ at all three |
| Seconds a frame with the word and without | 4.0 to 4.2 both |

So with `farfresh` every frame tested is the frame drawn alone, whatever was drawn before it. In these frames nothing else holds a state. I have not tested the other shots of the film.

## 3. What I said wrong at 4:16 PM MT

- "The tree sits a pixel aside": wrong. Nothing moves. The outline in my difference picture was the light on the beads and balls.
- "S13 alone is the run": true only at 1222 of 2040 (Twinkle, 0 differ). In Candy Cane on Chase, 1252 of 2040 (2504), alone against the run: 33,996 differ (15 in 100), over 8: 18,771, most 179. S13 holds the state as S14 does.
- "A restart should begin at a shot's first frame": not enough. See 4.

## 4. Throwing away the shot's first frame is not enough

The far light is made again at every new look inside a shot. The second tree of S14 begins at 2700. Odd frames 2699, 2701, 2703 drawn as the odd pass would, against the one run:

| Frame | Odd pass against the one run |
|---|---|
| 2701 | 67,771 differ (29 in 100); over 8: 688; most 108 |
| 2703 | 68,155 differ (30 in 100); over 8: 782; most 102 |

So on today's words the odd frames differ from the even frames through every Chase look, and a restart in the middle of a look shows a jump (2684 alone against the run: 116,066 differ, over 8: 46,054).

What a visitor would see at 60 a second: a faint shimmer of the glow on the needles at half the frame rate in the Chase looks, and a jump of that glow where a draw was begun again. Kind: Flicker or pop.

## 5. The two ways out, for the lead to rule

1. Add the word `farfresh` to the PC's words. No code changes; the word is in the cut. Every frame is then its own, in any order, after any restart. It is also the picture every still of today showed, because stills are drawn alone. What changes: in a run, the glow on the needles follows the band of a Chase and does not stay where the band stood at the look's first frame. 2703 with the word against 2703 without, both in a run: 96,431 differ (42 in 100), over 8: 5,093, most 123. A small clip of S13 and S14 with the word is drawing now (begun 23:30 UTC, about 13 minutes) so it can be seen in motion beside today's.
2. Keep today's words. Then the PC must draw, and throw away, the first frame of each look before the odd frames of that look, and before any restart inside it. That is a change to the film's draw tool, not a word.

## 6. Answers to (1101)

### 1. The "step closer": it is the light, not the view. I was wrong.

- a. The view does not step. Best shift between 1274 and 1275 of 2040 (2548 and 2550) in the left wall and fire, the window, the tree and the floor: 0 pixels each. The same at 1214 to 1215 and 1244 to 1245. The whole picture gets brighter in one frame.
- b. Size: the mean level of the whole picture rises about 5 of 255 in one frame (59.0 to 63.8 at 1215; 59.9 to 64.9 at 1245; 58.3 to 62.9 at 1275). The left wall and fire rise 37.5 to 40.2. It eases back over the next 7 to 10 frames (wall: 40.2, 39.4, 38.8, 38.3, 38.0, 37.7, 37.4).
- c. In S14 it stands at 1365 (51.7 to 56.4) and 1395 (76.4 to 84.9) and eases back. It does not stand at 1335 or 1425. It does not stand at 1305 in S13 either. That is the film's own pulse, half a second into the looks its words name. No draw is needed.

### 2. Fade at the look's end: the draw follows the film's words. I was wrong to say "about half".

- Frost at 1288 of 2040 (2576): the tree's part of the picture stands at mean 102.8 with 3,676 pixels over 200. The steady Cool White look that follows (1300 to 1318) stands at mean 74 with about 1,200. So at 1288 Frost is at full, above the steady look after it.
- Deep blue at 1438 (2876): I hold no steady look of the same lamps. Its curve is flat at the top there: the bright pixels rise by 177 and 122 in the last two frames against 2,185 at 1429. That is the top of the wave, not its half.
- My error: I measured the look's end against its first frames, where the look before (pink and white, at full, with the beat's lift) is still on the strand.
- The line for Brandon's list should read: a Fade look is full at its cue while the look before still crosses over, dark at its middle (1274, 1424), and near full again in its last frames. The stills at 1275 and 1425 sat at the darkest frame.
