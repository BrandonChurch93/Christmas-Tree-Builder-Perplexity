// Every word the interface shows that is not a catalogue name. Catalogue names (trees, bulbs, ornaments,
// rooms, themes, steps) live in config/showcase.json and are not repeated here.
//
// Ported word for word from the approved mock (references/drafts/mock, Review 02). The wording on the
// approved screens is not open to tuning (kit/01-BRIEF.md). The `added` block at the end holds the few
// lines a working app needs that no approved screen shows; they are written in the same voice and are
// logged in kit/PROGRESS.md.
//
// Rules for anything written here: no em dashes, no exclamation points, no model or tool names.
// tests/copy.test.ts reads every string in this file against those rules.

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

export const copy = {
  product: {
    name: 'Christmas Tree Builder',
    title: 'Decorate Your Tree',
    description: 'Decorate your own Christmas tree: pick a tree, string the lights, hang every ornament.',
  },

  loader: {
    overline: 'Christmas Tree Builder',
    heading: 'Decorate Your Tree',
    /** The line under the percentage changes as loading passes each mark. */
    stages: [
      { from: 0, text: 'Fluffing the branches' },
      { from: 22, text: 'Untangling the lights' },
      { from: 48, text: 'Unpacking the ornaments' },
      { from: 74, text: 'Stoking the fire' },
      { from: 92, text: 'Finding the star' },
    ],
    ready: 'Ready',
    /**
     * The last stage, where the door waits for the fir's finest needles (decisions (892) point 3, (894) point 7):
     * it stands under the number in place of the stage line. One thanks on the screen at a time: the thanks stands
     * under it already, so this line ends at its first sentence.
     */
    finest: 'One last pass, so the tree holds up when you lean in.',
    /** Said in the notice once the page has opened, where the room's light could not be loaded. */
    lightFailed: "The room's light did not load. Reload the page to try again.",
    percentSign: '%',
    /** Why the visitor waits, shown under the stage line from the first paint and through the whole wait. */
    why: 'We are building a photorealistic Christmas tree right in your browser. That pushes it to its limits, so it takes a little time.',
    /** The thanks, on its own line under the why. */
    thanks: 'Thank you for your patience.',
    tip: 'Turn the room lights out at any time to see your tree glow.',
  },

  panel: {
    label: 'Decorating options',
    heading: 'Decorate your tree',
    railLabel: 'Categories',
    startOver: 'Start over',
    /** The line under the heading: "Fraser Fir · 7.5 ft · Fireside Living Room". */
    meta: (species: string, heightFt: number, room: string): string => `${species} · ${heightFt} ft · ${room}`,
    height: (heightFt: number): string => `${heightFt} ft`,
    surprise: 'Surprise me',
    next: (step: string): string => `Next: ${step}`,
  },

  themes: {
    note: 'Start with a finished look',
  },

  tree: {
    height: 'Height',
    snow: 'Snow',
  },

  lights: {
    /** The amount beside the slider. Its first stop is 0. */
    count: (n: number): string => (n === 0 ? 'No lights' : plural(n, 'light', 'lights')),
    candleCount: (n: number): string => plural(n, 'candle', 'candles'),
    bulb: 'Bulb',
    colour: 'Color',
    custom: 'Custom',
    amount: 'Amount',
    amountLow: 'Sparse',
    amountHigh: 'Lavish',
    motion: 'Motion',
  },

  ornaments: {
    count: (n: number): string => `${n} on tree`,
    fill: 'Fill tree',
    finish: 'Finish',
    colour: 'Color',
    customColour: 'Custom color',
    custom: 'Custom',
    size: 'Size',
    /** The tag beside a picked ornament: "Ribbed" then "Gold, mirror finish". */
    tag: (colour: string, finish: string): string => `${colour}, ${finish.toLowerCase()} finish`,
    selected: 'Selected ornament',
    move: 'Move ornament',
    duplicate: 'Duplicate ornament',
    remove: 'Remove ornament',
  },

  garland: {
    drape: 'Drape',
    rows: 'Rows',
    rowsCount: (n: number): string => plural(n, 'row', 'rows'),
    rowsLow: 'Loose',
    rowsHigh: 'Full',
  },

  topper: {
    size: 'Size',
    glow: 'Soft glow',
  },

  base: {
    gifts: 'Gifts',
    fewer: 'Fewer gifts',
    more: 'More gifts',
    paper: 'Paper',
    wrapping: (n: number): string => `Wrapping ${n}`,
  },

  room: {
    lamps: 'Lamps',
    lampsLow: 'Dark',
    lampsHigh: 'Bright',
    takePhoto: 'Take a photo',
  },

  bar: {
    undo: 'Undo',
    redo: 'Redo',
    lightsOut: 'Lights out',
    lightsOutTurnOff: 'Turn the room lights out',
    lightsOutTurnOn: 'Turn the room lights on',
    photo: 'Take a photo',
    share: 'Share your tree',
    fullScreen: 'Full screen',
    zoomOut: 'Zoom out',
    zoomIn: 'Zoom in',
    zoom: (factor: number): string => `${factor.toFixed(1)}x`,
  },

  hint: {
    rotate: 'Drag to rotate',
    hang: 'Click a branch to hang',
  },

  stats: {
    ornaments: 'Ornaments',
    lights: 'Lights',
    candles: 'Candles',
    colourWheel: 'Color wheel',
  },

  photo: {
    back: 'Decorate',
    backLabel: 'Back to decorating',
    frame: 'Frame',
    frameLabel: (name: string): string => `${name} frame`,
    shutter: 'Take the photo',
    save: 'Save image',
    copyLink: 'Copy link',
    /** The caption under the theme name: "Fraser Fir, 72 ornaments, 800 lights". */
    caption: (species: string, ornaments: number, lights: number): string =>
      `${species}, ${plural(ornaments, 'ornament', 'ornaments')}, ${plural(lights, 'light', 'lights')}`,
  },

  /** Not on an approved screen. Written by the Builder in the same voice; each line is logged. */
  added: {
    hangTouch: 'Tap a branch to hang',
    zoomTouch: 'Pinch to zoom',
    /** The hint until the visitor's first gesture on the tree (decision (1171), C.2): what a drag and two fingers, or the wheel, do. */
    firstTouch: 'Drag to rotate, pinch to zoom',
    firstMouse: 'Drag to rotate, scroll to zoom',
    /** The press that brings the first view back: turn, tilt and closeness together. */
    firstView: 'Back to the first view',
    /** The accessible name of the picture of the tree, which takes the drag, the wheel and the keys. */
    treeLabel: 'Your tree',
    /** What the picture of the tree says once when it takes the focus: its keys. */
    treeKeys:
      'The arrow keys step a marker from branch to branch. Enter hangs the chosen ornament, or selects the one that hangs there. Shift with an arrow key turns the tree, plus and minus move closer, Escape leaves the tree.',
    /**
     * The hint while the picture has the keyboard's focus: what the keys do now, in one short line. No line is longer
     * than the one for carrying: a longer one reached the pill of the counts at the wide tablet's size.
     */
    keysHint: {
      hang: 'Arrow keys choose, Enter hangs',
      select: 'Arrow keys choose, Enter selects',
      carry: 'Arrow keys carry it, Enter drops it',
    },
    /** Hanging by keys alone: what is said aloud at each step of the marker (src/ui/reach.ts). */
    keys: {
      heights: ['At the top', 'Upper branches', 'Middle branches', 'Lower branches', 'At the foot'],
      sides: ['left side', 'middle', 'right side'],
      /** Where the marker is and what is there: "Upper branches, left side. Empty." */
      at: (height: string, side: string, what: string): string => `${height}, ${side}. ${what}`,
      empty: 'Empty.',
      /** An ornament under the marker: "Ribbed. Gold, mirror finish." */
      taken: (design: string, tag: string): string => `${design}. ${tag}.`,
      hung: (design: string): string => `${design} hung.`,
      /** The piece did not fit on the marker's hang point and hangs on the nearest one where it does. */
      hungNear: (design: string): string => `${design} hung on the nearest branch with room.`,
      selected: (design: string): string => `${design} selected. Move, Duplicate and Remove are the next buttons.`,
      removed: 'Removed.',
      carrying: 'Moving. The arrow keys carry it, Enter drops it, Escape puts it back.',
      dropped: 'Dropped here.',
      putBack: 'Put back.',
      edge: 'No branch further that way.',
      turned: 'The tree turns to bring the next branches round.',
      notHere: 'Open Ornaments to hang one here.',
      left: 'Left the tree.',
      none: 'No branch is in reach from here.',
    },
    linkCopied: 'Link copied',
    linkShown: 'Copy this link to share your tree',
    /** Said at the shutter's press, before the photo is drawn: the draw holds the page until it is done (decision (507), point 4). */
    photoMaking: 'Taking the photo',
    photoSaved: 'Photo saved',
    treeFull: 'The tree is full. Take one off to hang another.',
    /** The hint while Move or Copy waits for a click on the tree. */
    moveArmed: 'Click a branch to move it there',
    moveArmedTouch: 'Tap a branch to move it there',
    copyArmed: 'Click a branch to hang a copy',
    copyArmedTouch: 'Tap a branch to hang a copy',
    /**
     * Under the ring of the first ball hung in a visit, whose bar is away until it is pressed (decision (1466), 4).
     * It names the change too (decision (1520), 2): a pressed ball takes what the panel is pressed to.
     */
    pressHung: 'Click an ornament to change, move or remove it',
    pressHungTouch: 'Tap an ornament to change, move or remove it',
    /**
     * The line as it stood before, for a window too narrow to hold the longer one whole on its one line
     * ((1520), 2: the type is not made smaller; src/ui/marker.ts, wordFits).
     */
    pressHungShort: 'Click an ornament to move or remove it',
    pressHungTouchShort: 'Tap an ornament to move or remove it',
    /** Said when Move or Duplicate stops waiting because the design or the step was changed by another control. */
    moveOff: 'Move is off.',
    copyOff: 'Duplicate is off.',
    /** No free hang point is left where this piece fits, anywhere on the tree. */
    noRoom: 'No room left for this one. Take one off, or pick a smaller size.',
    /**
     * Room is left on the tree for this piece, yet none in sight within reach of this tap (decision (1509), point 7;
     * src/scenes/landing.ts, roomLeft). Nothing need come off: another branch, or another side of the tree, has it.
     */
    noneHere: 'No free spot here. Try another branch, or turn the tree.',
    /**
     * A press on the fir that met no branch at all (row 174, ruling (1680), point 4 (c); src/ui/first.ts,
     * noBranchWords). By mouse the white ring shows where a click will hang; a finger has no ring before its tap.
     */
    noBranch: 'No branch right here. Move until the white ring shows, then click.',
    noBranchTouch: 'No branch right here. Tap a little to one side.',
    startOverTitle: 'Start over',
    startOverBody: 'This clears your tree. Undo brings it back.',
    startOverConfirm: 'Start over',
    startOverCancel: 'Keep decorating',
    close: 'Close',
    cannotDrawTitle: 'This browser cannot draw the tree',
    cannotDrawBody: 'Open this page in a current browser to decorate your tree.',
    /** Fill tree hung fewer than a full batch, or an edit moved what hangs. */
    fillAdded: (n: number): string => `${plural(n, 'ornament', 'ornaments')} added`,
    madeSmaller: (n: number): string => `${plural(n, 'ornament', 'ornaments')} made smaller to fit`,
    leftOff: (n: number): string => `${plural(n, 'ornament', 'ornaments')} left off. Undo brings them back.`,
    /** The Lights step on a tree that carries no strand. */
    noStrand: 'This tree carries no strand. The color wheel lights it.',
    sheetLower: 'Lower the options',
    sheetRaise: 'Raise the options',
    sheetWord: 'Options',
    noGarland: 'None',
    lightsOutSwitch: 'Room lights out',
    /** Said aloud when a card chosen for the first time starts to load, and when it is there: "Loading Noble Fir". */
    cardLoading: (name: string): string => `Loading ${name}`,
    cardReady: (name: string): string => `${name} is ready`,
    photoFile: (name: string, width: number, height: number): string => `${name} - Photo - ${width}x${height}.png`,
    /** The photo caption on a tree lit by candles: "Noble Fir, 38 ornaments, 24 candles". */
    captionCandles: (species: string, ornaments: number, candles: number): string =>
      `${species}, ${plural(ornaments, 'ornament', 'ornaments')}, ${plural(candles, 'candle', 'candles')}`,
    /** The photo caption on a tree that carries no strand: "Aluminum 1965, 67 ornaments, color wheel". */
    captionWheel: (species: string, ornaments: number): string => `${species}, ${plural(ornaments, 'ornament', 'ornaments')}, color wheel`,
    review: {
      title: 'Review',
      frameRate: 'Frames a second',
      level: 'Quality level',
      layout: 'Layout',
      triangles: 'Triangles',
      ornaments: 'Ornaments',
      lights: 'Lights',
      /** The Lights line on a tree that carries no strand: "36 in the design, none drawn". */
      lightsNotDrawn: (n: number): string => `${n} in the design, none drawn`,
      undo: 'Undo steps',
      shots: 'Film shots',
      /** One shot of the film in the review menu: "S05 Lights, frames 420 to 539". */
      shotRow: (code: string, name: string, from: number, to: number): string => `${code} ${name}, frames ${from} to ${to}`,
      noShots: 'This page holds no film',
      jumpWaits: 'A press does not jump to a shot yet',
      /** Under the shots where the page can play one. */
      shotPress: 'Press a shot to play it here',
      /** While a shot plays on the page: "Playing S05, frame 431 of 420 to 539". */
      shotNow: (code: string, frame: number, from: number, to: number): string => `Playing ${code}, frame ${frame} of ${from} to ${to}`,
      shotEnd: 'Back to my tree',
      /** A review control (row 94): the switch that loads the page with the real units in place of the stand-ins. */
      realUnits: 'Real units',
      /** A second review control (row 144): it loads the probe page with every real unit on. */
      measure: 'Measure this device',
      /**
       * A third review line (row 157): what the page draws at. "High, 2880 by 1800, 2 to 1"; after the meter stepped,
       * "Medium, 1251 by 1791, 1.5 to 1, stepped at 24 frames a second".
       */
      drawnAt: (level: string, width: number, height: number, ratio = 1, steppedAt: number | null = null): string =>
        `${level.charAt(0).toUpperCase()}${level.slice(1)}, ${width} by ${height}, ${Number(ratio.toFixed(2))} to 1${steppedAt === null ? '' : `, stepped at ${steppedAt < 1 ? 'under 1 frame' : Math.round(steppedAt) === 1 ? '1 frame' : `${Math.round(steppedAt)} frames`} a second`}`,
    },
    /** The probe page (?mode=probe, src/app/probe.ts): it times the tree on a device and shows the result as text. */
    probe: {
      title: 'Speed check',
      loading: 'Getting the tree ready',
      /** While it measures: "Part 2 of 3". */
      running: (part: number, of: number): string => `Measuring how fast this device draws the tree. Keep this page in front. Part ${part} of ${of}.`,
      done: 'Done. Copy the result and paste it into the chat.',
      failed: 'The check stopped early. Copy what is below and paste it into the chat.',
      cannotDraw: 'This browser cannot draw the tree, so nothing was measured. Copy what is below and paste it into the chat.',
      copy: 'Copy result',
      copied: 'Copied',
      refused: 'Copying was not allowed here. The result is selected: copy it by hand and paste it into the chat.',
      /** The way back to the page the probe was asked from by Measure this device (row 144). */
      back: 'Back to my tree',
    },
  },
} as const;

export type Copy = typeof copy;
