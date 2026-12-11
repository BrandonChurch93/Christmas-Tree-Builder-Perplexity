# Main flows

Kept by the lead for the deploy step: the list of what a visitor does on the page and must keep working, written before the live preview is updated and replayed after it. It lies beside `package.json` and is not in `dist/`, so it is never deployed. `npm run uicheck` replays these flows on the built page with real clicks and keys at the five sizes (45 lines on Dec 11, 2026); the deployed address is opened fresh after every deploy and the flows marked (live) are replayed there. Names are as they read on screen.

## The page opens on the designed tree (live)
- Start: index.html
- Steps: wait for the preloader to finish
- Expect: the tree in its room, the panel on Themes, the heading "Fraser Fir · 7.5 ft · Fireside Living Room", the count line with ornaments and lights, no error in the console

## A theme sets the tree, the room and the counts (live)
- Start: the Themes step
- Steps: press a theme card, for example "Scandinavian"
- Expect: the heading and the counts change to the theme's; Undo brings the tree back

## The steps of the panel
- Start: any step
- Steps: press Tree, Lights, Ornaments, Garland, Topper, Base, Room, Themes in turn
- Expect: each step shows its own controls; no name on a card, a chip, a tab or a button is cut short at any of the five sizes

## Lights (live)
- Start: the Lights step
- Steps: move the amount slider with the arrow keys; pick another bulb; press the lights out switch
- Expect: the count line follows the slider; the lamps fade to dark within about a second and the switch says so

## Hang, select, move, copy and remove an ornament (live)
- Start: the Ornaments step, hint "Click a branch to hang"
- Steps: click a branch; click the ornament; drag it; press Move, Copy and Remove from its tag
- Expect: the ornament hangs at the nearest free place; the tag names it and follows it as the tree turns; each change is one Undo step; a press off the tree hangs nothing

## Fill tree, undo and redo
- Start: the Ornaments step
- Steps: press Fill tree; undo and redo by the keys
- Expect: "N ornaments added"; the counts go back and forth

## Turn the tree and move closer
- Start: any step
- Steps: drag on the picture; press the plus key
- Expect: the tree turns; the zoom pill reads 1.2x

## The Aluminum 1965 tree
- Start: the Tree step
- Steps: pick Aluminum 1965, then open Lights
- Expect: "This tree carries no strand. The color wheel lights it."

## Photo mode
- Start: the top bar
- Steps: press "Take a photo"; pick Wide, Square and Tall; press Save image; press Copy link; press Escape
- Expect: the guide has the format's shape; an image of the format's size is saved; "Link copied"; Escape leaves photo mode

## Start over
- Start: the Themes step
- Steps: press Start over, then confirm
- Expect: it asks first; then the bare first tree on the Tree step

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
