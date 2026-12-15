# The next room: a plan in numbers (Decision (426) point 5(b))

A plan and no build. Written on head 212115c of agent/rooms-plan on Dec 14, 2026, from the kit
(08-BUILD-ORDER, Phase 4; 02-SUBJECT; 03-METHOD, The rooms; 04-LOOK; cut/SHOTS.md), the approved pictures S3,
S4, M4 and S1-P opened whole, and the room's own code. No view was drawn and the lock was not taken. Each number
says how it is known: MEASURED, STATED, REASONED, ESTIMATE or UNKNOWN. "Rows" are the uniform rows of a
program's text as tests/room-programs.test.ts packs them. A megabyte on the card is 1,048,576 bytes, the page's
own unit; four bytes a pixel, a third more where a file carries its smaller levels.

## 1. Which first: the Dark Studio

| | Dark Studio (S4) | Blue Hour Cabin (S3) |
| --- | --- | --- |
| the plan's stand-in today (MEASURED in Node) | 9 pieces, 108 triangles | 21 pieces, 252 triangles |
| real pieces to build (counted off the picture) | 7 | 16 |
| files to find and clear before a commit | 0 | 4: pine cladding, pale floor boards, a fleece (or by rule), a forest at blue hour with depth. None found yet |
| the bake | none for the first piece; the light is two cones and one beam on two planes, exact by rule | the whole recipe: seven masters, the pack, new places on the sheets; the bake's tool reads the living room alone today (tools/room-bake.mjs lines 17 and 18) |
| the living room's code used as it stands | plan.ts, pieces.ts, the door in standin.ts, the room's calls (setLamps, setSwitches, setTime, setTreeGlow, setQuality, ready), the three levels | the same, and it WANTS the surface text, the sheets' reading, the fire's sheets, the window's view, the snowfall, the lights in the glass, the candles, the split logs: all of these live inside living.ts (5,248 lines) and roomSettings.living (1,754 lines) and would first be lifted into shared files with the living room's pinned pictures the same to the byte |
| programs | a text of its own; the largest program about 70 rows (ESTIMATE) of the 208 allowed; the living room's text stays at 250 | the living room's text grows by new kinds (cladding, stove glass, fleece): 6 to 16 rows (ESTIMATE), at the edge of the band of 16 |
| picture read (MEASURED on the approved file) | mean level 39.9 of 255; 68.8% of the picture under level 32, 38.6% under 16; darkest percent 3.3 | mean level 102.8; 29.7% of the picture is window (blue led); darkest percent 5.7 |
| what the film asks | S15, frames 1440 to 1499: whip pan, then an orbit of about 10 degrees; the tree's reflection in the lower third; the wheel's beam from one side, flaring at 25.1. S16, frames 1500 to 1559: 100 mm on the foil, the wheel's colours as soft discs behind, red at 26.1, green at 26.3. S14's last cue (24.3) wants the wheel's colours on the foil in the living room | S17, frames 1560 to 1619: whip pan, then a dolly of about 0.4 m past the window with a window post in the foreground, "blue moonlight in shafts". S18, frames 1620 to 1679: 100 mm on a twig, the room a blur |
| on the tree and not mine | the aluminum tree (a stand-in today), vintage balls | the blue spruce and its snow, the candle bulb (stand-ins today), the wicker base |

Why the studio first:

1. It is the smaller by half and needs no file, no bake and no change to the living room's text, so it puts
   nothing of release A's room at risk.
2. It brings the two things the product has nowhere yet and others wait on: the floor's mirrored draw, and the
   wheel's colour by the clock (the foil of S14, S16 and M4 reads it).
3. The cabin's long jobs (finding and clearing four files, lifting the living room's code into shared files, the
   bake) can run beside it, by the build order's own rule that a unit waiting on a long job does not hold the next.
4. Each room carries 4 s of the film (120 frames), so the film does not decide it.

Against it, said plainly: the build order's text names the cabin first; S4 cannot be judged whole until the
aluminum tree is real; and the studio's hardest piece (the mirror) is the one that reaches into the other
builders' materials.

## 2. The studio's pieces, in order

A sitting is one job at the lock. How long one view of the studio draws is UNKNOWN until the first (the living
room's hero draws in about 23 s). All rows, megabytes, triangles and hours below are ESTIMATES unless marked.

| # | piece | approved picture | sittings | rows it adds | card MB, High / Medium / Low | triangles and draws |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | The stage: black floor, back and side walls, the far half, the two spots' pools by rule, the lamps (the room's own default is Dark, 8 of 100), lights out, three levels | S4 | 2 | 30 | 0 / 0 / 0 | 60; 3 draws |
| 2 | The wheel as a thing: foot, pole, yoke, drum, six leaves in a rim with a hub, turning by the app's clock | S4, columns 0.33 to 0.52 | 2 | 8, a program of its own | 0 | 2,500; 5 draws |
| 3 | The wheel's light on floor and wall, its colour by the clock, and one function that hands that colour out | S4, M4 | 3 | 12 | 0 | 0 |
| 4 | The floor's mirror: the scene drawn once more from under the floor into a picture of the room's own at half the drawing's size, softer with distance; the second switch | S4; the unit's judged "studio floor close" | 3 and one timed gate | 10 | 23.7 / 8.3 / 1.5 | the rest of the page drawn twice: see section 3 |
| 5 | The spots' shafts in the air and the tree's shadow on the floor, from one small picture taken at the spot's place and taken again only when the tree changes | S4 | 3 | 10 | 8.0 / 2.0 / 2.0 | 200; 2 draws |
| 6 | The film's frames (S15, S16), the darkest percent's check, Medium and Low | S4, M4 | 3 and one timed gate | 0 | 0 | 0 |
| 7 | The register's rows, the comparison pictures for the keys S4 and S1-P (S1-P is the living room upright with the lamps out and needs no new room) | S4, S1-P | 2 | 0 | 0 | 0 |

In all: 18 sittings and two timed gates; the studio's largest program (the floor) about 70 rows of 208; no file
shipped, so the host's 4.21 MB of 95 moves only by the script (UNKNOWN, some tens of kilobytes); about 30
working hours (ESTIMATE; the living room's hours ran well past my first guess, so this one may too).

## 3. The cost against the budget

The level's limits (config/showcase.json): triangles 2,600,000 / 1,200,000 / 450,000; draws 260 / 200 / 140;
texture 320 / 180 / 96 MB.

- The living room as built (MEASURED in Node, this head): 47,313 triangles at High and Medium, 41,443 at Low;
  54 draws at each. Its textures on the card (REASONED from the files' pixels): 41.3 MB at High (boards' colour
  21.3, three files of 1024 at 5.3, four sheets at 1.0), 9.3 MB at Medium and Low.
- The page's first view in the living room (MEASURED, first-view.md, older heads): 401,871 triangles and 229
  draws at High; 356,729 and 231 at Low. So the rest of the page is about 354,600 triangles and 175 draws at
  High, 315,300 and 177 at Low (REASONED). Medium's count was never read by me: UNKNOWN.
- The studio by itself: about 2,800 triangles and 10 draws. With the mirror the rest of the page is drawn twice:
  about 712,000 triangles at High (of 2,600,000); about 633,000 at Low (of 450,000: OVER by about 183,000);
  about 360 draws at every level (of 260, 200 and 140).
- Said beside it: by my tool's count the living room's page already reads 229 draws at High and 231 at Low. Whether
  my tool's count is the budget's measure is UNKNOWN to me; `npm run measure -- --budget` was not run.
- Textures: the studio holds about 31.7 / 10.3 / 3.5 MB where the living room holds 41.3 / 9.3 / 9.3. Whether the
  page's count takes in a picture the room draws into, and whether leaving a room frees its files on the card,
  are both UNKNOWN.
- The frame's time with the mirror at ratio 2: UNKNOWN until piece 4's timed gate.

So the mirror at Low needs a ruling before piece 4: a thinner tree in the mirror, or no mirrored tree at Low
and the wheel's and the bulbs' streaks by rule alone.

## 4. What must change outside the room's folders for a visitor to switch rooms

The rows the lead would write, as far as the code was read:

1. `src/app/release.ts`, `RELEASE.rooms`: the room's id beside 'living'. The one line that offers it.
2. `src/core/lookSettings.ts`, `roomLight`: a light for the studio (the tree takes the living room's wherever
   none is handed), its first lamp following the wheel's colour by the clock.
3. `src/scenes/blockout.ts`: the tree, the strand and the trimmings are handed the light of the room in hand
   (they are handed none today and take the living room's); the stand-in's `treeLift` falls away for a real room.
   The room itself already comes through `buildStandInRoom(roomPlan(id))` at line 958 and is told its level and
   waited for, so the door needs no row: it is one line in the room's own standin.ts.
4. A rule for what may not stand in the mirror's draw (the selection's ring, the photo's print, the end card):
   a layer or a list, named by the scene's owner.
5. The register's rows room-studio, colour-wheel and room-switches, at the cut.
6. NOT READ: whether the interface's room step wires the two switches and the lamps for each room today, and
   whether the page keeps two rooms in hand through a change of room.

Of the other three builders:

- The look builder: the studio's light on the tree; the bloom's halo round the wheel's leaves (S4 shows one about
  a tenth of the picture wide); a word that the needles', the foil's and the bulbs' materials draw rightly from a
  mirrored lens (the faces' winding turns; anything that reads the screen's own dots or the lens's distance).
- The film and dressing builder: the layer the balls' own pictures are taken on, so the floor draws no mirror
  inside them; the same word for the ornaments' materials in the mirror; the wheel's flare at 25.1 by a call of
  the room; that S15's and S16's lenses stand inside the shell (plan.ts says the farthest stands 6.69 m deep).
- The interface builder: the room step's tile and switches for the studio; the tree's base in S4 is a bare
  three-legged stand.
- The aluminum tree, whoever builds it: S4, S15, S16 and M4 are judged on it.

One question on the picture: S4's wheel has six leaves in pink, violet, teal and a pale one. kit/03-METHOD.md
says four colours and S16's cue says red, amber, green, blue. Which governs is the lead's.

## 5. The first piece behind a word that is off

Piece 1, the stage, with pieces 2 and 3 close behind: `studio.ts` and its settings, a door in standin.ts for
`plan.id === 'studio'` behind a word of its own that is off and is not part of `all`, a test file of its own, and
the views tool given the room. Nothing outside the room's folders is touched and the living room's text is not
opened. ESTIMATE: four working hours after the lead's word; with a word at Thursday Dec 17, 8:00 AM MT, pushed
green by Thursday Dec 17, 12:00 noon MT. The whole studio: about 30 working hours after that word.

## 6. Three risks, worst first

1. The mirror. Every other builder's material is drawn a second time from under the floor: draws about double
   (about 360 of 260, 200 and 140 by my tool's count), Low's triangles pass the limit by about 183,000, a material
   may draw wrongly from a mirrored lens, the balls' own pictures may call it again, and a picture the room draws
   into is new to the capture's bit for bit rule. Its time at ratio 2 is UNKNOWN.
2. S4 is not the room's to match alone. What fills S4 is the aluminum tree, the vintage balls, the foil's sparkle
   and the bloom, none of them the room's and the tree a stand-in today. The room's own share is the dark: 68.8%
   of S4 under level 32. Its wall reads level 78 in the pool between the wheel and the tree and 9 to 12 across
   the left fifth of the picture (MEASURED on S4), where it moves 4 levels in 320 dots at 1600 wide: one step
   each 80 dots, so bands may show on an 8 bit screen unless the finish's grain covers them (UNKNOWN). METHOD's
   own test wants no surface pure black in the darkest percent (S4's reads 3.3).
3. The cabin waits and is the larger. Its forest fills 29.7% of S3 and S17 moves 0.4 m past it, so a flat picture
   would show as flat; its four files are not found; and the lift of the living room's code into shared files
   opens the release's pinned room. If nobody starts those while the studio is built, the cabin begins two to three
   days later with all of it still ahead.

## What was not read or run

No view, no bake, no timed gate. Not read: the interface's room step, the capture's rule for a picture a room
draws into, the page's counts at Medium, `npm run measure -- --budget`, the look's and the ornaments' materials
for their behaviour from a mirrored lens, and the film's lenses in the studio.
