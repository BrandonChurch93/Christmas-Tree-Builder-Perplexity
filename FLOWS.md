# Main flows

Kept by the lead for the deploy step: the list of what a visitor does on the page and must keep working, written before the live preview is updated and replayed after it. It lies beside `package.json` and is not in `dist/`, so it is never deployed. `npm run uicheck` replays these flows on the built page with real clicks and keys at the five sizes (45 lines on Dec 11, 2026); the deployed address is opened fresh after every deploy and the flows marked (live) are replayed there. Names are as they read on screen.

Brought up to date Dec 18, 2026, before the eleventh release build went to the live address (main at `47955063`, the 66th checked copy): the release list has seven steps and no Themes step; the tree turns and zooms by default at every size; the phone's sheet is as tall as its step. The flows marked (live) are those replayed at the deployed address.

## The page opens on the designed tree (live)
- Start: index.html
- Steps: wait for the preloader to finish (it says why the visitor waits and thanks them)
- Expect: the tree in its room, the panel on the Tree step, the heading with the tree, its height and the room ("Fraser Fir · 7.5 ft · Fireside Living Room" at a first visit), the count line with ornaments and lights, no review control, no error in the console

## A height sets the tree and the counts (live)
- Start: the Tree step
- Steps: press the other height (6 ft or 7.5 ft)
- Expect: the heading and the count line change to that height

## The steps of the panel (live)
- Start: any step
- Steps: press Tree, Lights, Ornaments, Garland, Topper, Base, Room in turn
- Expect: the seven steps in that order and no Themes step; each step shows its own controls; no name on a card, a chip, a tab or a button is cut short at any of the five sizes

## Lights (live)
- Start: the Lights step; the lights out switch in the top bar
- Steps: move the amount slider with the arrow keys; pick another bulb; press the lights out switch
- Expect: the count line follows the slider; the lamps fade to dark within about a second and the switch says so

## Hang, select, copy and remove an ornament (live)
- Start: the Ornaments step, hint "Click a branch to hang"
- Steps: click or tap a free branch once; click the ornament; press Move, Copy and Remove from its tag (on a phone: its bar of Move, Copy and Remove)
- Expect: the ornament hangs at the nearest free place at the first press; the tag names it and follows it as the tree turns; each change is one Undo step; a press off the tree hangs nothing

## Glass and Shaped in the Ornaments step (live)
- Start: the Ornaments step
- Steps: press the Glass pill, then the Shaped pill
- Expect: one pill is lit; the list shows that family's ornaments and no name is cut short

## Fill tree, undo and redo
- Start: the Ornaments step
- Steps: press Fill tree; undo and redo by the keys
- Expect: "N ornaments added"; the counts go back and forth

## Turn the tree and move closer, by default at every size (live)
- Start: any step, with nothing chosen first: no mode to enter
- Steps: drag on the picture with the mouse or one finger; turn the wheel, pinch with two fingers, press the Zoom in and Zoom out buttons, press the plus key
- Expect: the drag turns the tree; the wheel, the pinch, the buttons and the key zoom, and the zoom pill follows; a drag begun on a hung ornament turns the tree and the ornament stays where it hangs; Zoom in at the nearest view and Zoom out at the farthest are dimmed and say so

## The phone's sheet (live)
- Start: a phone (390 by 844), any step
- Steps: press each step; lower the sheet by its grip and raise it again
- Expect: the sheet is as tall as its step's content and the tree takes the free room above it; the grip lowers the sheet to a bar with the same row of steps, and raises it again; a fresh visitor finds the sheet up

## The Aluminum 1965 tree (review builds; not in the release list)
- Start: the Tree step
- Steps: pick Aluminum 1965, then open Lights
- Expect: "This tree carries no strand. The color wheel lights it."

## A theme sets the tree, the room and the counts (review builds; not in the release list)
- Start: the Themes step
- Steps: press a theme card, for example "Scandinavian"
- Expect: the heading and the counts change to the theme's; Undo brings the tree back

## Photo mode
- Start: the top bar
- Steps: press "Take a photo"; pick Wide, Square and Tall; press Save image; press Copy link; press Escape
- Expect: the guide has the format's shape; an image of the format's size is saved; "Link copied"; Escape leaves photo mode

## Start over
- Start: the Start over control (at the foot of the rail on the wide layout)
- Steps: press Start over, then confirm
- Expect: it asks first ("This clears your tree. Undo brings it back."); then the bare first tree on the Tree step

## A reload keeps the design
- Start: any design
- Steps: reload the page
- Expect: the same tree, room and counts

## Reduced motion and the keyboard
- Start: a browser set to reduced motion; then the Tab key
- Expect: transitions end at once and the tree does not sway; every stop of the Tab key has a name and shows the focus

## The Phase 0 test scene (live)
- Start: index.html?scene=test
- Expect: the test scene still draws (used by `npm run livecheck`)
