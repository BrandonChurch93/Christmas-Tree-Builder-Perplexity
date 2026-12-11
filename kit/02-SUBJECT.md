# 02 · The subject

Project: Christmas Tree Builder.

This file describes what is built. `kit/03-METHOD.md` says how to build it. Where words here and an approved image disagree, the approved image wins, except on a settled difference (`kit/06-ASSETS.md`). Every name and count is in `catalogue` in the config.

## The world and subject

One Christmas tree stands in one room at night. Everything a visitor adds is a real object with a size, a weight and a place: a bulb sits on its wire, an ornament hangs from a hook on a branch and swings when it lands, a garland sags between the branch tips that hold it, a present sits on the floor and throws a shadow. The single rule that holds the world together: nothing floats, nothing passes through anything, and every light that glows also lights what is near it.

Brandon, Dec 10, 2026, 9:54 AM MT: "something hyper realistic that looks awesome". And for the film: "zoomed in shots on the bristles and the ornaments".

- Consistency: the same tree shape for the same species and height on every visit and every machine; the same room for the same name; a design opened from a link is the design that was saved.
- Scale: real sizes, in metres. The tall tree is 7.5 ft (2.29 m) and the short one 6 ft (1.83 m), each about 1.3 to 1.5 m across at the base (the aluminum tree narrower). A Fraser fir needle is 12 to 25 mm long. A medium ball is 67 mm across; small 50 mm; large 90 mm. A micro bulb is 5 mm across; a C9 is 28 mm across and 64 mm long; a globe is 40 mm. The rooms are about 5.5 m by 4.5 m with a 2.7 m ceiling.
- Backdrop: always a room, never an empty void. Even the Dark Studio has a floor that reflects and edges that fall away into the dark.

## Core parts and behaviour

### The tree (unit `look` for Fraser, unit `trees` for the rest)

| Part | Approved reference(s) | What it is and how it looks | What moves or changes |
| --- | --- | --- | --- |
| Fraser Fir | T1, T1c, S1-bare, M1 | Dense and classic. Flat needles 12 to 25 mm, dark glossy green on top, two silver-white bands underneath, blunt notched tips, swept forward and upward so the top of each twig is brush-like. Grey-brown bark, fine reddish hairs on young twigs, small resin-brown buds at the tips. Even tiers with full skirts | Twigs sway a few millimetres when the tree is turned or an ornament lands |
| Noble Fir | T2, T2c | Open tiers with clear gaps between layers, stiff branches. Blue-green needles 25 to 35 mm, curved up like hockey sticks, so the twig is bare underneath. The best tree for showing ornaments | Same |
| Blue Spruce | T3, T3c, M5 | Full and conical. Stiff four-sided needles 20 to 30 mm, sharp, radiating all round the twig from small woody pegs, silver blue with a waxy bloom that rubs off toward the trunk | Same |
| Aluminum 1965 | T4, T4c, M4, S4 | A mid-century foil tree: a silver pole, straight wire branches set at an upward angle, each wrapped in thin foil strips about 55 mm long, with a pom-pom burst at the tip. No strand of lights; it is lit by a turning colour wheel | Foil strips shimmer and glint as the wheel turns |
| Heights | S4, UI-D2 | 6 ft and 7.5 ft for every species | The tree and everything on it re-fit when the height changes |
| Snow (flocking) | TFw, TFc, M5, S1-W | None, Light, Heavy. Snow sits on the upper side of twigs and needles, thicker at the tips, soft and granular with small sparkles; heavy snow bridges needles and rounds the branch | Changes with one control; the film shows all three on one twig |
| Trunk and stand | S1-bare | A real trunk visible between tiers, in a stand hidden by the base | none |

### The lights (unit `lights`)

| Part | Approved reference(s) | What it is and how it looks | What moves or changes |
| --- | --- | --- | --- |
| The strand | S1-lights, L1 | Green twisted wire wound round the tree from the bottom up, resting on the branches and dipping between them, a bulb every few inches, pushed a little way into the tree | Amount slider from Sparse to Lavish re-strings it |
| Micro | L1, S1-lights | Small pointed clear bulb in a green socket; the glass, the filament point of light and the socket all read | all bulbs: on, off, motion |
| Classic C9 | L1, S1-M | Large painted or ceramic-look bulb, 64 mm, in a green socket; glows through its own paint | |
| Globe | L1 | Round 40 mm bulb, soft and even | |
| Bubble | M3, L1 | Mid-century bubble light: a liquid-filled glass tube above a two-colour base, small bubbles rising | Bubbles rise |
| Icicle | L1 | Long clear drop that catches the light along its length | |
| Candle | L1, S3 | Clip-on candle with a flame-shaped bulb and a small drip tray | Flame flickers gently |
| Colour sets | L2 | Warm White, Cool White, Multicolor, Candy Cane, Frost, and a custom colour | A new colour races up the strand from the bottom |
| Motion | S1-lights | Steady; Twinkle (single bulbs blink at random); Fade (the whole strand breathes slowly); Chase (a band of light climbs the strand) | Runs on the app clock |
| The glow | S1-out, S1-P | Every bulb lights the needles, ornaments and wire near it, and the whole tree lights the room | With lights out, this is the main light in the picture |

### The ornaments (unit `ornaments`)

40 designs in six families (`catalogue.ornamentFamilies`), each in any of eight finishes where the design allows, ten colours and a custom colour, three sizes. Every ornament has a cap, a loop and a wire hook that goes over a twig.

| Family | Approved reference(s) | What it is and how it looks |
| --- | --- | --- |
| Glass | O1, O1g, O2, M1, M2 | Blown glass balls: mercury, matte, a painted night sky, ribbed, quilted, a snow scene. Thin walls, a pinched neck under a crimped brass cap, tiny flaws that make it glass and not plastic |
| Shaped | O3 | Teardrop, spire, onion, icicle, bell, acorn, star, heart: blown or cast shapes with the same caps |
| Figures | O4 | Nutcracker, reindeer, gingerbread, Santa, snowman, angel, rocking horse, robin: small painted figures in wood, felt, glass and biscuit |
| Natural | O5 | Pine cone, dried orange slice, cinnamon bundle, berries, wood star, straw star, hung on twine |
| Vintage | O6 | Mid-century indented reflector, stencilled ball, starburst, clip-on glass bird, striped top, glass cone, with worn paint and faded caps |
| Personal | O7 | Photo frame, year, first Christmas, tiny snow globe, handprint, monogram. The text and picture on these are neutral placeholders a visitor can change where the design allows |

| Finish | What it has to read as |
| --- | --- |
| Mirror | A true mirror: the room, the fire, the tree and the other ornaments are in it |
| Satin | Soft wide highlight, colour deep |
| Glitter | Thousands of separate glints that turn on and off as the camera moves |
| Mercury | Antique silvering: mottled, speckled, darker patches |
| Crackle | Fine cracked glaze over colour |
| Frosted | Etched glass, light glows through it |
| Pearl | Soft sheen with a faint second colour |
| Clear | Clear glass you can see through, with the back wall of the ball visible |

- Hanging: an ornament hangs from a hang point under a twig, never inside a branch, never touching another ornament. It lands with a small swing and settles. Heavy ones bend their twig a little.
- Limit: `catalogue.ornamentMax` on one tree.

### The trimmings (unit `trimmings`)

| Part | Approved reference(s) | What it is and how it looks | What moves or changes |
| --- | --- | --- | --- |
| Garlands | G1, S1-G | Wood beads, crystal beads, popcorn, tinsel, velvet ribbon, plaid ribbon. Each rests on the branch tips and sags between them under its own weight | Drape: Spiral, Swag, Cascade. Rows from Loose to Full |
| Toppers | P1, S1e | Gold star, lit star, angel, velvet bow, snowflake, glass spire, punched star, starburst, seated on the leader with a visible fixing | Size; a soft glow switch |
| Bases | B1 | Linen skirt, velvet skirt, basket collar, zinc collar, wood crate, fur with gifts. Cloth has real folds; fur has depth | |
| Gifts | B1, S1e | Wrapped boxes in four papers with ribbon and bows, stacked naturally, none identical | Count from the counter |
| Themes | S1e, S3, S4, S1-W, S1-R, S1-M | Six whole-tree looks (`catalogue.themes`) | One click restyles tree, lights, ornaments, garland, topper, base and room |

### The rooms (unit `look` for the living room, unit `rooms` for the rest)

| Room | Approved reference(s) | What it is and how it looks | What moves or changes |
| --- | --- | --- | --- |
| Fireside Living Room | S1e, S1-bare, S1-out | Stone hearth with a fire at the left, dark bookshelves, the tree centre right, a window with blue snowfall, a leather armchair, a rug, a dark wood floor, warm lamps | Fire lit; snow falling; lamps from Dark to Bright |
| Blue Hour Cabin | S3 | Pine walls, a wood stove, a big window on a snowy forest at blue hour, simple furniture, pale wood | Stove lit; snow falling; lamps |
| Dark Studio | S4 | A black stage with a glossy floor and a turning colour wheel on a stand | Colour wheel; floor reflections; lamps |
| Lights out | S1-out | Room lamps off in any room: the tree and the fire or stove are the light | The switch in the top bar |

### States and how they change

- Order of a first visit: preloader, then the Classic Red and Gold tree in the living room, already beautiful, with the panel open on Themes.
- Transition rules: a species or height change turns the tree once and swaps at the moment it faces away, lights racing back up the new tree. A room change is a short dip through dark. A theme change runs its parts in order over under a second: tree, lights, ornaments, garland, topper, base. Never show a half-built tree, a missing texture or an ornament in mid-air without a hook.
- Motion rules: everything that moves by itself (twinkle, fire, snow, bubbles, sway, swing) is a function of the app clock, so the film can replay it exactly.
- Fit rules: ornaments keep clear of each other and of the wire; the garland lies outside the lights; the topper covers the leader; the base hides the stand; gifts sit outside the skirt's edge and never cut into each other.

## The app

See `kit/shared/HOUSE-RULES.md`, Portfolio Live link (the Live link goes to this interactive page) and Seeing the work (rule 5a).

### Layout and controls

- First view: the tree, finished and lit, with the panel beside it. No menu hides it. The preloader is option A (`defaults.preloader`): a tree drawn in string lights that fills as assets load, with the title and a quiet line of progress (PL-A1 to PL-A5).
- Wide screens (the rule is in `references/drafts/mock/mock.js`: wide when the aspect is at least 1.2, the width at least 1600 and the height at least 820): one glass panel at the left with the title, the eight steps and the open step's controls; the tree right of centre; a top bar of pills at the right (Undo, Redo, Lights out, camera, share, full screen); hints at the bottom.
- Laptop and landscape tablet (compact): the same panel, narrower and denser.
- Upright tablet and phone (aspect below 1.2): a sheet at the bottom with the steps as a row of icons and the controls above them; it can be dragged down so the tree fills the screen. Sizes in `screens`; minimum touch target `screens.minTouchPx` px.
- Gestures: on the tree, one finger or the mouse rotates, two fingers or the wheel move closer; on the sheet, a drag scrolls the sheet. A drag that starts on an ornament moves the ornament.
- Controls and states: every control works by keyboard, has an accessible name, shows focus, and has rest, hover, focus, pressed, selected, loading and disabled states.
- Interface surfaces are never pure black or pure white. Copy lives in `src/ui/copy.ts`; no em dashes, no exclamation points.

### What a visitor can do

- Apply a theme. Press "Surprise me" for a tasteful random tree.
- Choose a species, a height, a snow level.
- Choose a bulb, a colour set or a custom colour, an amount, a motion.
- Pick an ornament design, finish, colour and size, then click a branch to hang it; drag one to move it; select one to see its tag and Move, Copy, Remove; press "Fill tree" to dress the whole tree in the current choices.
- Choose a garland, its drape and rows; a topper, its size and glow; a base, gifts and paper; a room, its switches and lamps.
- Rotate and move close. Turn the lights out. Go full screen.
- Undo and redo every change. A design saves itself in the browser.
- Take a photo: choose Wide, Square or Tall, press the shutter, save the picture, copy a share link that reopens the same design.
- Response: a control answers within a frame; a change that needs loading shows progress on the control, never a frozen picture.
- Reduced motion: no camera drift, no swing, no races or pops; changes cross-fade; lights stay on Steady unless chosen.
- No WebGL: a plain page with the portfolio screenshot and one sentence.
- Review menu for Brandon: opened by a key not in the tab order; shows frame rate, quality level, counts, and jumps to any film shot.

### Performance and sound in the app

- Quality levels (`levels`): probe `levels.probeFrames` frames at start, step down below `levels.stepDownBelowFps`. A lower level draws fewer and simpler needles far from the camera, smaller reflections and softer glow. It never changes what the tree is, how many ornaments it carries or what a share link shows.
- Loading: the preloader loads the default tree, room and theme. Other species, rooms and ornament families load when first chosen, with progress on the card.
- Sound: none until the music stage decides it.

## The units

A unit is one part of the project judged together. Each has 4 fixed stills and 1 fixed clip (`kit/shared/quality-bar.md`, rules 29, 51, 54), written into the judged list in `kit/PROGRESS.md` when the unit is first built.

| Unit | Built in | What it covers | Approved key(s) | Fixed stills and clip |
| --- | --- | --- | --- | --- |
| `look` | Phase 3 | Fraser fir, Classic Red and Gold, Fireside Living Room: the shared look and every core system | S1e, S1-bare, S1-lights, S1-G, S1-out, M1, M2, T1, T1c | Hero wide (S1e); lights out (S1-out); hook and needles macro (M1); gold ball macro (M2). Clip: S10 into S11 |
| `trees` | Phase 4 | The other three species, heights, snow | T2, T2c, T3, T3c, T4, T4c, TFw, TFc, M4, M5 | Noble close (T2c); spruce close (T3c); foil macro (M4); heavy snow macro (M5). Clip: S14 |
| `lights` | Phase 4 | Six bulbs, colour sets, amount, motions | L1, L2, M3, S1-M | Bulb row (L1); bubble light macro (M3); multicolor C9 tree (S1-M); candy cane wide (L2). Clip: S03 |
| `ornaments` | Phase 4 | 40 designs, finishes, colours, sizes | O1, O1g, O2 to O7 | Finish row (O1); glass family (O2); figures (O4); vintage (O6). Clip: S06 |
| `trimmings` | Phase 4 | Garlands, toppers, bases, gifts, themes | G1, P1, B1, S1-W, S1-R | Garland close (G1); topper row (P1); base and gifts (B1); Rustic Lodge wide (S1-R). Clip: S13 |
| `rooms` | Phase 4 | Cabin, studio, lamps, switches, lights out everywhere | S3, S4, S1-P | Cabin wide (S3); studio wide (S4); lights out upright (S1-P); studio floor close. Clip: S15 to S17 |
| `interface` | Phase 4 | Preloader, panel and sheet at five sizes, selection, photo mode, share | PL-A*, UI-D*, UI-N*, UI-TL*, UI-TP*, UI-P* | Desktop Ornaments (UI-D5); laptop (UI-N1); upright tablet (UI-TP3); phone (UI-P4). Clip: a visitor pass on desktop |
| `film` | Phase 5 | All 21 shots in motion, the portfolio loop | all | S01 frame; S11 frame; S19 frame; S21 frame. Clip: the whole film |

## Framing checks

Tested from the config by `npm run measure`:

- Hero wide: the tree's height fills 62 to 78 percent of the frame height and its trunk line sits between 55 and 68 percent of the frame width on wide screens.
- Interface shots and the wide layout: no part of the tree's silhouette is under the panel.
- Macro shots: the focused subject is at least 8 percent of the frame width from every edge.
- Phone: with the sheet at rest the whole tree from topper to base is visible above it.
- The card: the tree stays inside the centred 4:3 and square crops for every frame of the loop.

## Settled differences and rejected directions

- Settled differences: none. Only Brandon adds one.
- Decided at planning and logged: the preloader is option A; both heights are 6 ft and 7.5 ft (a "7 ft" label on the cabin screen is a slip in the mock, not a third height); the Forest Clearing is not built.
- Rejected or changed directions: Film Draft 01 had too little light play. Brandon, Dec 10, 2026, 3:57 PM MT: "I wish it had more like lighting effects in it though." Film Draft 02 added the spark-led chase, the pulses, the colour races, the shafts of moonlight, the streaks and the glints, and he answered "Good work". The film never drifts back toward a plain, evenly lit cut.
