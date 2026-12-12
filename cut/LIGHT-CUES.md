# Light cues

Every light cue the cut names (`cut/shots.json`, the Light line and the cues of each shot), with the frames it holds, the name of its value on the timeline or "no value yet", and what draws it today. Written by hand by the film builder; it is the list item 10 owes. Frames are film frames at 30 a second; a shot's frames run from its first to the one before its last number.

A value is a field of the look the film gives for every frame (`src/film/looks.ts`, `lookAt`). "Stand-in" means a part that flags itself with `STAND_IN_FOR` and is replaced later; the last drawing of the cues that are light over the picture belongs to the post chain (row 53, Phase 3).

The draft is the approved Film Draft 02 (`references/drafts/film-draft-02/src/film.js`); where a number is the draft's own, its line is named.

## Cues with a value on the timeline at every frame

| Shot | Frames | Cue | Value | What draws it today |
| --- | --- | --- | --- | --- |
| S01 | 0 to 30 | Picture fades in, over half the way to the second cue | `dark` | Stand-in: a black sheet over the picture, normal blend (`src/scenes/blockout.ts`) |
| S03 | 240 to 300 | The chase climbs the string to the top | `strands` | Stand-in bulbs (`src/world/lights/standin.ts`) |
| S03 | 300 on | Every bulb pulses when the chase reaches the top: 0.8, dying at rate 5 | `lift` | Stand-in bulbs, times (1 + lift), and the stand-in tree glow on the room |
| S03 | 330 on | Sparkle pass: the motion is Twinkle | `motion` | Stand-in bulbs |
| S04 | 360, 375, 390, 405 | Each bulb flares as its cut lands: 0.9, dying at rate 6 | `lift` | Stand-in bulbs and tree glow |
| S05 | 435, 450, 465 | Each new colour races up the string over 0.7 of the gap to the next cue | `strands` | Stand-in bulbs |
| S06 | 510 on | A glint off the glass as the ball seats: 0.25, dying at rate 8 | `flash`, warm white | Stand-in: light added over the picture by the gloss's rule (`flashLight`, `src/scenes/blockout.ts`) |
| S07 | 600 to 712 | The string lifts a touch on each pop: 0.15, eighths then sixteenths | `lift` | Stand-in bulbs and tree glow |
| S09 | 810 on | The star lights: a flash of 0.35 dying at rate 5 | `flash`, warm white | Stand-in: light added over the picture |
| S09 | 810 on | A pulse runs through the tree: 0.6, dying at rate 4 | `lift` | Stand-in bulbs and tree glow (all bulbs at once, not running down) |
| S10 | 900 to 945 | The lights surge through the bar of the riser, 0 to 1 | `lift` | Stand-in bulbs and tree glow |
| S10 | 945 to 960 | Every light goes out: one beat of black | `dark`, `strands`, `lift` | Stand-in black sheet |
| S11 | 960 on | The drop: a flash of 0.9 dying at rate 3.5 | `flash`, warm white | Stand-in: light added over the picture |
| S11 | 960, 990, 1020, 1050 | A pulse of light on each cue: 0.8 at rate 3.5 on the drop, then 0.5 at rate 7 | `lift` | Stand-in bulbs and tree glow |
| S12 | 1080 to 1140 | The lights run on Chase | `motion` | Stand-in bulbs |
| S12 | 1140 on | The lights switch to Twinkle | `motion` | Stand-in bulbs |
| S13 | 1230, 1260, 1290 | On each theme the new light colour races up the tree over 0.6 of the gap | `strands` | Stand-in bulbs |
| S14 | 1350, 1380, 1410 | After each swap the lights race back up the new tree in 0.6 s | `strands` | Stand-in bulbs |
| S15 | 1440 on | The colour wheel's beam flares as the whip pan lands: 0.3, dying at rate 6 | `flash`, warm white | Stand-in: light added over the picture |
| S17 | 1560 to 1620 | Cool white lights twinkle | `motion` (by the cabin's edit) | Stand-in bulbs |
| S18 | 1635, 1650 | The snow lifts the lights as each level lands: 0.4, dying at rate 6 | `lift` | Stand-in bulbs and tree glow |
| S19 | 1680 to 1740 | The room lamps fade down from the switch to the second cue | `lamps` | Stand-in room lamps (`room-lamps`, `src/scenes/blockout.ts`) |
| S19 to S21 | 1680 to 2040 | The lights breathe on Fade; the lamps stay out from 1800 | `motion`, `lamps` | Stand-in bulbs, stand-in room lamps |
| S20 | 1890 on | The photo: a white flash dying at rate 9, and the picture holds | `flash`, white; `heldAt` | Stand-in: light added over the picture |
| S20, S21 | 1891 to 1942 | The frame becomes a print; a gloss of light crosses it from frame 1905 and has crossed by frame 1938 | `print` | Stand-in sheets and gloss (`film-photo-print`, `src/scenes/photoPrint.ts`) |
| S21 | 1920 to 2040 | The title lands (whole on frame 1943), soft lights drift and twinkle behind it, one glint runs through the words | `card`, `cardSeconds` | Stand-in card (`film-end-card`, `src/scenes/endCard.ts`) |
| S21 | 1980 to 2040 | Picture fades out | `dark` | Stand-in black sheet |

### The two colours of the flash

Both are the draft's own, from `film.js` line 279, which adds `rgba(255,255,255,fl)` while the picture is held as a photo and `rgba(255,236,200,fl)` otherwise:

- white (255, 255, 255) while the picture is held: the photo of S20;
- warm white (255, 236, 200) for the cues of S06, S09, S11 and S15.

The look's `flash` is the share of that colour that is added, and the scene adds as much light as shows the draft's value on a black ground (the gloss's rule). Whether the last drawing stands in the scene or after the grade is settled with row 53 in Phase 3; until then it stands in the scene.

## The lights' clock

The lights' clock in the film is the film's. The stand-in lights are a function of the clock they are handed (`src/world/lights/standin.ts`); the app hands them its own, and the film hands them the look's `lightClock`, a value at every frame worked out from the cut's beats (`src/film/looks.ts`), at its own call in `src/scenes/blockout.ts`. It is the film's time, held from the photo on, but for two motions:

| Shot | Frames | Cue | Value | What draws it today |
| --- | --- | --- | --- | --- |
| S12 | 1080 to 1140 | A band of light climbs the string every beat: at the bottom on frames 1080, 1095, 1110 and 1125, at the top a beat later | `lightClock`, with `motion` | Stand-in bulbs |
| S19, S20 | 1710 to 1890 | The Fade swell, one a bar, at its brightest on frames 1770 and 1830 and on the photo, frame 1890 | `lightClock`, with `motion` | Stand-in bulbs |
| S19 | 1680 to 1710 | The lights wait at their brightest until the first whole swell before the photo starts, so no light drops on the cut | `lightClock` | Stand-in bulbs |
| S20, S21 | 1890 to 2040 | The lights stop with the photo, at their brightest | `lightClock`, `heldAt` | Stand-in bulbs |

Known and not mended: the stand-in's swell goes down to 0.3 of the bulbs' glow, where the draft's (`film.js` line 60) goes 0.16 either side of 1 and eases in over 1.5 s from frame 1710; the depth is the stand-in's own and stands as a known difference, with no change asked of the stand-in. When the real lights are built their Fade takes its depth from the cue; that is the look sample's work.

## Cues with a value on the timeline, and nothing to draw them yet

Each has its value at every frame in the look's `fx` (`src/film/looks.ts`, `LookFx`), 0 where the cue is not on, with the draft's own numbers and a test (`tests/film-fx.test.ts`). Nothing draws them: the drawing is the post chain's (row 53, Phase 3), and the draft's own drawing is named for it.

| Shot | Frames | Cue | Value | What draws it today |
| --- | --- | --- | --- | --- |
| S07 | 600 to 719 | Every ornament lands with a small sparkle: all of them sparkle (a share of 1), each for 0.36 s from the moment its group lands, falling in a straight line from 1 to 0; the value is the sparkle of the group that landed last, and a group a step older has the same line read a step later (`film.js` line 98 and line 239). Known difference: the draft lands its last group a sixteenth after the cut's third cue (its 16 sixteenths from bar 12); ours land as the cut says, the last on frame 712 | `fx.pops`, `fx.pop` | Nothing. The draft draws a four-point glint at each ornament's upper left (`film.js` line 239) |
| S09 | 810 to 839 | The star's rays and a streak across the lens: from the frame the star seats a strength that comes up to 1.5 in a tenth of a second, and a burst of 1.5 on that frame dying at rate 5; the rays stand turned 0.26 radians and turn on 0.22 a second of the film (`film.js` line 71 and line 102) | `fx.star`, `fx.starBurst`, `fx.starTurn` | Nothing. The draft draws a glow, two rings of 6 rays and a streak at the star (`film.js` line 246 to 248); its rays also shimmer, 0.86 + 0.14 sin(5.3 t), which is left to the drawing |
| S11 | 960 to 1079 | Rays of light out of the tree on the drop: a strength of 0.6 dying at rate 2.3, with a pulse added on every beat after the first, 0.14 of 0.55 on a beat a cue lands on (frames 990, 1020, 1050) and 0.14 of 0.26 on a beat between, dying at rate 7; the rays stand turned 0.2 radians and turn on 0.1 a second (`film.js` line 114) | `fx.burst`, `fx.burstTurn` | Nothing. The draft draws a glow and 20 rays about the tree at 1.2 m up (`film.js` line 220, `fx.burst`) |
| S13 | 1230 to 1243, 1260 to 1273, 1290 to 1303 | A band of light wipes across the tree on each theme after the first: it crosses from the tree's left to its right in 0.45 s, with a strength of 0.26 times the sine of a half turn over its way, strongest in the middle (`film.js` line 121). The first theme is on the tree as the shot opens and has no band, as in the draft | `fx.wipe`, `fx.wipeAt` | Nothing. The draft draws a soft upright band in the tree's light colour, cut to the tree's outline (`film.js` line 222 to 224) |
| S15 | 1440 to 1499 | The colour wheel in the studio: its colour at every frame, red, amber, green and blue for half a second each from the film's start, held for 0.72 of that and eased to the next (`film.js` line 50 and 51; red on frame 1440, amber on 1455, green on 1470, blue on 1485). Its beam flares by 0.9 over its standing strength of 1 a fifth of a second in, on frame 1446 as the whip pan lands, dying at rate 4. The wheel's own glow stands at 1, the foil's sparkle at 1.4 and the star's rays at 1, the star having seated in S09 (`film.js` line 130 to 132) | `fx.wheel`, `fx.beamFlare`, `fx.wheelFlare`, `fx.foil`, `fx.star`, `fx.starBurst`, `fx.starTurn` | Nothing but the flash above. The draft lights the room by the beam (`rooms.js`), draws a glow and a streak at the wheel with a streak at each of the two spots above (`film.js` line 216 and 217), up to 90 glints on the foil in white mixed 0.55 with the wheel's colour (line 242 to 244) and the star's rays (line 246 to 248) |
| S16 | 1500 to 1559 | Glints run along the foil needles at a strength of 1, in the colour wheel's colour of the frame: the wheel turns on from S15 by the film's seconds, red on frame 1500, amber on 1515, green on 1530, blue on 1545 (`film.js` line 133 to 136, line 50 and 51) | `fx.foilMacro`, `fx.wheel` | Nothing. The draft draws up to 46 four-point glints along the needles of its close-up twig, in white mixed 0.5 with the wheel's colour, each flickering by its own noise (`film.js` line 254 to 256) |
| S11, S12, S13, S14, S15, S17, S19, S20, S21 | 960 to 1499, 1560 to 1619, 1680 to 2039 | The star's rays stand on after the shot the star seats in, at the draft's strength for each shot: S11 1 with 1.2 more on the drop dying at rate 3.5 and the beat's pulse whole; S12 1.1 with 0.4 more on every beat dying at rate 7; S13 0.8 with 0.8 more on each theme dying at rate 6; S14 0.8; S15 1; S17 1 with 0.6 more a fifth of a second in, dying at rate 4; S19 from 0.8 to 1.5 as the lamps go down, times the breath of Fade; S20 1.5 times the breath (`film.js`, the word `star:` in each case, and `breath`, line 60). The burst and the turn go on from S09's sums to the photo, frame 1890; from there the draft holds its state at the photo's second, so all three stand as on that frame to the film's end, through S21 (the row of S20, S21 below). S16 and S18 have none in the draft: two close-ups | `fx.star`, `fx.starBurst`, `fx.starTurn` | Nothing. The draft's drawing is S09's (`film.js` line 246 to 248) |
| S02, S03, S05, S07, S11, S12, S13, S14, S19, S20, S21 | 120 to 359, 420 to 479, 600 to 719, 960 to 1439, 1680 to 2039 | The fireplace flares through the lens, at the draft's strength for each shot: S02 0.9, S03 0.6, S05 0.4, S07 0.5, S11 1.1, S12 1.3, S13 0.5, S14 0.5, S19 0.5 rising by 0.8 as the lamps go down, S20 1.3, held from the photo, frame 1890, to the film's end through S21 (`film.js`, the word `fire:` in each case). The draft multiplies it by the fire's own flicker and by how clear of the tree the hearth stands; those two belong to the drawing and are not on the timeline | `fx.fire` | Nothing. The draft's drawing: a flare at the hearth, in the living room alone (`film.js` line 214) |
| S08, S11, S12, S13, S14, S17 | 720 to 779, 960 to 1409, 1560 to 1619 | Glints come and go on the ornaments as the lens or the tree turns, at the draft's strength for each shot: S08 0.5, S11 0.7, S12 1, S13 0.4, S14 0.4 on the three green trees and nothing from frame 1410, where the aluminum tree comes in and its foil sparkles instead, S17 0.6 (`film.js`, the word `glints:` in each case). Each ornament's own flash, by the bearing of the lens and the film's seconds, belongs to the drawing and is not on the timeline | `fx.glints` | Nothing. The draft's drawing: a glint on each ornament that faces the lens, not in the close-ups (`film.js` line 236 to 240) |
| S14 | 1410 to 1439 | The aluminum tree sparkles in the wheel's colours: from the frame the fourth tree comes in, the foil's sparkle stands at the draft's 1 and the wheel's colour turns by the film's seconds, as in S15 and S16 (`film.js`, case 'S14', `i === 3`: `st.wheel = wheelCol(t)`, `foil: 1`). The ornaments' glints are gone on these frames | `fx.foil`, `fx.wheel` | Nothing. The draft's drawing is S15's sparkle over the tree (`film.js` line 242 to 244) |
| S01, S02 | 0 to 239 | Dust drifts in the air: 1.7 in S01, 0.5 in S02. In S01 one band of firelight crosses the needles: it comes in at the left at frame 45, is strongest, 0.26, half way over between frames 76 and 77, and is gone at frame 108 (`film.js`, cases 'S01' and 'S02': `dust:`, `sweep: { u: (lt - 1.5) / 2.1, a: 0.26 }`, drawn at `a * sin(pi u)`) | `fx.dust`, `fx.sweep`, `fx.sweepAt` | Nothing. The draft's drawing: 22 motes, and a slanted band in the colour 1, 0.78, 0.5 (`film.js` line 210 to 212) |
| S03, S08 | 240 to 299, 720 to 779 | A spark leads: in S03 it stands at the head of the chase as the string lights, at the share 1.06 times the seconds into the shot over 2, so at the top from frame 297, and is gone at frame 300 where every bulb pulses; in S08 it rides the garland's tip as the garland is drawn on from the top in 1.85 s, slow at both ends, with a shimmer along the beads behind it (`film.js`, `st.chase`, `st.garland` and `head:` in cases 'S03' and 'S08') | `fx.head`, `fx.headAt` | Nothing; the garland shows whole from the shot's first frame and nothing draws it on. The draft's drawing: five glints at the chase's head, seven at the garland's tip and a run of glints along the beads (`film.js` line 226 to 233) |
| S01, S06, S10 | 0 to 119, 480 to 599, 840 to 959 | A soft pool of warm light leaks into the lens: in S01 from off the bottom left, the fire's side, at 0.27; in S06 from off the top right at 0.1, 0.2 as the ball seats on frame 510 and dying back at rate 4.5; in S10 over the middle of the frame, nothing until the riser starts on frame 900, then up to 0.3 as the square of the seconds over 1.5, with a flicker of a tenth. In S10 a streak opens across the frame with it, up to 0.5, growing from 300 to 1060 px long and 7 to 16 px thick in the draft's frame of 960 by 540. Both go out over the last two frames before frame 945, where every light goes out (`film.js`, `leak:` in cases 'S01', 'S06', 'S10' and `streaks:` in case 'S10') | `fx.leak`, `fx.leakAt`, `fx.leakRadius`, `fx.leakColour`, `fx.streak`, `fx.streakLength`, `fx.streakThick` | Nothing. The draft's drawing: a round glow, a little stronger or weaker with the fire's flicker, and a streak (`film.js` line 208 and 209) |
| S06, S19 | 480 to 599, 1680 to 1799 | A glint off the glass of the red ball, with a short streak through it: in S06 at 0.3 and 20 px across in the draft's frame, 1.2 and 66 px as the ball seats on frame 510, dying back at rate 4.5; in S19 at 0.45 and 30 px on the shot's first frame, gone smoothly by frame 1734, 0.45 of the way through the shot, as the lens pulls back from the ball (`film.js`, `ballGlint:` in cases 'S06' and 'S19'). This is the draft's own glint; the `flash` of S06 in the first table is the stand-in's | `fx.ballGlint`, `fx.ballGlintRadius` | Nothing. The draft's drawing: a glint on the ball's upper left and a streak five radii long, only while the ball is in the frame (`film.js` line 252 and 253) |
| S04 | 360 to 419 | A star of light on the bulb in the close-up, with a streak through it: whole as each bulb's cut lands, on frames 360, 375, 390 and 405, dying at rate 7 until the next; warm white and 70 px across in the draft's frame on the first bulb, red and 120 px on the second, warm white and 110 px on the third, amber and 120 px on the fourth (`film.js`, `bulbStar:` in case 'S04'). This is the draft's own star; the `lift` of S04 in the first table is the stand-in's | `fx.bulbStar`, `fx.bulbStarRadius`, `fx.bulbStarColour` | Nothing. The draft's drawing: a glint on the one bulb in the frame, 0.45 to 1.3 of the radius by the strength, and a streak 520 px long (`film.js` line 250 and 251) |
| S17 | 1560 to 1619 | The cabin's stove flares through the lens, at 0.8 (`film.js`, `stove:` in case 'S17'). The draft multiplies it by the stove's own flicker; that is the drawing's | `fx.stove` | Nothing. The draft's drawing: a flare at the stove's place, only in the cabin and only while the stove is in the frame (`film.js` line 215) |
| S18 | 1620 to 1679 | The snow sparkles as each level lands: no snow for the first half second, a dusting, 0.45, from frame 1635 and heavy snow, 1, from frame 1650, each eased in over a tenth of a second with a burst of sparkle on its cut dying at rate 5; the shimmer runs at 1 and slows to 0.3 for the hush from frame 1665 (`film.js`, `snow:` in case 'S18') | `fx.snowLevel`, `fx.snowBurst`, `fx.snowRate` | Nothing. The draft's drawing: a glint on each point of snow that has landed, by a noise of the film's seconds times the rate, plus the burst (`film.js` line 257 and 258) |
| S20, S21 | 1890 to 2039 | From the photo on the light over the picture is held with the picture: every value in `fx` stands as it stood on the photo's frame, 1890, to the film's end, so the star's rays (1.5 times the breath at its fullest) and the fire's flare (1.3) neither turn nor breathe on under the print and the card (`film.js`, `tg = SNAP` and `state(tg)` in `frame`) | every value in `fx`, with `heldAt` | Nothing |

## Cues with no value yet, and nothing drawn

The draft draws each of these in its `drawFx` (`film.js`, about lines 193 to 260); the name in brackets is the draft's.

| Shot | Frames | Cue | Value | What draws it today |
| --- | --- | --- | --- | --- |
| S02 | 120 to 240 | Moonlight in shafts through the window. The dust in the air and the fire's flare across the lens have their values now (`fx.dust`, `fx.fire`, in the table above) | no value yet | Nothing |
| S03 | 300 on | The room glows as every bulb pulses | no value yet | In part: the stand-in tree glow follows `lift` |
| S05 | 420 to 480 | The glow on the walls and floor changes with the colour | no value yet | In part: the stand-in tree glow takes the lights' colour |
| S06 | 480 to 600 | The lights behind the ball shimmer as soft discs | no value yet | Nothing |
| S17 | 1560 to 1620 | Blue moonlight in shafts through the big window. The stove's flare has its value now (`fx.stove`, in the table above) | no value yet | Nothing |
| S19 | 1680 to 1800 | Moonlight shows as the lamps go; the tree lights the walls and floor | no value yet | In part: the stand-in tree glow |

The standing lights of each room (the fire, the moon, the stove) are the rooms builder's; the film owes only their cues.
