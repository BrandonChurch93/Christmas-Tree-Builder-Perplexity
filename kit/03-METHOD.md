# 03 · How each part is made

Project: Christmas Tree Builder.

This file sets what must be true of any technique, how parts are tracked and fall back, and the planned method for each part. If you find a better technique that meets the same bar, use it and log it in `kit/PROGRESS.md`.

Starting baseline: the interface mock in `references/drafts/mock/` (layout, tokens, wording, the layout rule) and the film draft in `references/drafts/film-draft-02/` (timeline, shots, cues, the look of each light effect in rough form). Port their structure and words; do not ship their code as is. The 3D is built from scratch.

## What has to be true of any technique

- Match the approved images first in design, colour, light, scale and mood. Where words and an approved image disagree, the image wins except on settled differences (`kit/06-ASSETS.md`).
- Real 3D and real motion: near things pass far things, surfaces react to light, and every judged frame has visible motion even with the camera still (twinkle, fire, snow, sway). Never slide a flat image in place of a 3D object except at the last resort of the fallback chain.
- Pure function of frame or state: the same frame number or state gives the same pixels on any machine, in any order, on any day. Noise and randomness depend on frame and sample index and a fixed seed (`seed`), never a wall clock.
- Portable rendering: WebGL2 core and only the extensions Phase 0 proves portable, so software rendering in the cloud matches Brandon's MacBook Pro.
- Stable at delivery resolution: check fine detail at delivery size before any full render (`kit/shared/HOUSE-RULES.md`, Resolution and rendering). Needles are the risk: no shimmer, crawl or flicker across frames.
- It has to run live. Every technique has a version that holds `levels.targetFps` on the level it is meant for, inside the budgets in `levels`. The film may add samples and resolution; it may not use a different tree.
- Two-team folder ownership: `kit/shared/quality-bar.md`, Two teams (rules 46 to 49), as far as `AGENTS.md`, Supporting agents, applies it.

## The parts register and fallback chain

`parts/PARTS.json` lists every part, its unit, its state (`stand-in`, `built`, `fallback`), its files and the hash of its stand-in files. Phase 2 creates it with every part as `stand-in`.

- A stand-in is a plain unlit placeholder that flags itself in code and data so the `standins` diagnostic view and the parts check find it. A placeholder anywhere in a scene holds its score at 4 or less [quality-bar.md, rule 35].
- The quality clock starts when the first scene has no placeholder left in it [quality-bar.md, rule 8]. Build work itself has no hour cap [HOUSE-RULES.md, 3].

| Part or group | Unit | Method section |
| --- | --- | --- |
| Renderer, post, sampler, frame interface | look | The renderer |
| Fraser fir skeleton, twigs, needles, bark, trunk, stand | look | The tree |
| Micro strand, wire, glow volume, room glow | look | The lights |
| Glass balls, cap, hook, mirror, satin and glitter finishes | look | The ornaments |
| Crystal beads, gold star, linen skirt, gifts | look | The trimmings |
| Fireside Living Room, fire, window snow, lamps, light layers | look | The rooms |
| Noble fir, blue spruce, aluminum tree, heights, snow | trees | The tree |
| Five more bulbs, colour sets, motions, amount | lights | The lights |
| 34 more designs, five more finishes, colours, sizes | ornaments | The ornaments |
| Five more garlands, drapes, seven more toppers, five more bases, papers, themes | trimmings | The trimmings |
| Blue Hour Cabin, Dark Studio, colour wheel, switches | rooms | The rooms |
| Preloader, panel, sheet, pills, selection, photo mode, share link | interface | The interface |
| Timeline, cameras, light cues, interface cues, end card, loop | film | The film |

### The fallback chain

A fallback is taken only when the planned technique fails `limits.tries` tries, or when a scene has 2 rounds in a row with no gain and changing how it is made requires stepping down [quality-bar.md, rule 16]. Try in order, `limits.tries` tries each:

1. The part's named fallback, written in its section below.
2. General fallback (visual parts): plain geometry in the right silhouette with generated colour, roughness and height or normal maps, lit by the scene.
3. Last resort (visual parts): the simplest honest shape or approved-image projection that holds under the camera, with at least one real moving layer. For motion, light or code parts, step 1 is the last step and must always be buildable.

A part finished via fallback is marked `fallback` with what was tried, logged as an open item, and judged like any other part.

## Part-by-part methods

### The renderer

- Planned: one forward renderer on three.js with our own materials. Linear HDR colour target; depth pre-pass for the tree so needle shading is paid once per pixel; then lit passes; then post in a fixed order: depth of field, glow, streaks and glints, tone curve, grade, grain and dither. Film and photo frames average jittered samples (`tiers`) across pixel, lens and shutter in linear light, graded once after.
- Depth of field: a lens blur gathered in post from depth, with the brightest sources spread as clean lens-shaped discs, so the lights behind a macro go to soft discs at any sample count. Film frames may add true lens samples on top.
- Verification test: `npm run determinism` (frame B after frame A equals B alone); a fixed still at each tier compared by PSNR on two machines; the `depth`, `normals` and `ids` views.
- Named fallback: three.js standard materials with the same passes at lower cost; lens blur from depth only.

### The tree

- Planned: a tree is grown by rule from its species numbers and the seed: a trunk, whorls of main branches at the tier spacing of the species, side branches, then a few thousand twigs. The grown tree is written once at build time by a script in `pipeline/` into a small binary per species and height (skeleton, twig placements, hang points, a density volume), so every browser shows the same tree and loading is fast.
- Twigs are instanced. Each species has a handful of twig models made by rule: a stem with bark, buds, and every needle as real geometry with the right cross-section, curve, twist and tip. Three levels of detail: full needles near the camera; a lighter needle mesh in the middle distance; a few crossed needle cards far away. The level is chosen per twig from its size on screen, with a short cross-fade by dither so nothing pops.
- Needle shading: our own material. Top and underside differ (the silver bands on the fir, the waxy bloom on the spruce). A glossy stripe along each needle, light glowing through thin needles from behind, colour that varies by twig age and position, darker toward the trunk. Shade inside the crown comes from the density volume, not from a flat darkening.
- Sway: twigs lean a few millimetres from a noise field on the app clock and from impulses (a turn, an ornament landing), in the vertex stage.
- Aluminum 1965: wire branches from a pole at a fixed angle, each carrying instanced foil strips and a pom-pom tip; a metal material with a stretched highlight along each strip and sparkles that follow the colour wheel.
- Snow: a snow level adds snow geometry on the upper side of twigs (instanced caps per twig model) and turns the tops of needles white in the needle material, with a granular surface and sparkles. Heavy snow uses fuller caps that bridge the needles.
- Hang points: computed when the tree is grown, under twigs near branch ends, each with a drop direction and a clear radius, so ornaments hang where a person would hang them.
- Verification test: counts inside `levels`; each species beside its approved picture at the same framing (`npm run compare`); the macro check at delivery size for shimmer over a 24-frame move; the `ids` view shows three levels with no gap.
- Named fallback: needle cards at every level (crossed textured cards baked from the real needle model), with the real needle mesh kept only for the film's macro twigs.

### The lights

- Planned: the strand is a path wound up the tree over the grown branches, resting on them and sagging between, pushed in by a set depth; bulbs sit on it at even spacing. The amount slider changes turns and spacing. Wire and sockets are real geometry; bulbs are instanced models per style with a bright core and a glass shell.
- Glow on the tree: a small 3D texture around the tree holds the light arriving from all bulbs, in a few groups so motions can play without rebuilding it; it also carries how far up the strand the nearest bulb is, so a chase or a colour race can run up the tree in the shader. Each twig also knows its nearest bulbs, so needles beside a bulb get that bulb's own colour and blink. Rebuilt only when the strand, the amount or the colours change.
- Glow on the room: one of the room's light layers is the tree's glow, tinted by the strand's average colour and scaled by its brightness, so lights out works.
- Motions: Steady, Twinkle (per-bulb random blink), Fade (whole strand breathes), Chase (a band climbs the strand), all functions of the app clock. The film's light cues (the spark-led turn on, the pulses, the surge, the cut to black) drive the same controls.
- Bubble lights have a liquid tube with rising bubbles; candles have a flame that flickers; the colour wheel is a turning four-colour spotlight.
- Verification test: with the room lamps off, the tree alone lights needles, ornaments and floor in a still that matches S1-out in mood; a bulb count check; each motion plotted over two bars.
- Named fallback: no 3D texture; each twig is lit by its nearest bulbs only, plus one soft tree-wide glow; motions unchanged.

### The ornaments

- Planned: shapes are made by rule in `pipeline/` and written as compressed models: turned profiles for balls, teardrops, spires, onions, bells, acorns, cones and reflectors; cut and bevelled outlines for stars, hearts, gingerbread and wood pieces; sculpted volumes (smooth blends of simple solids, then meshed and smoothed) for the figures, the bird, the pine cone and the bow. Every ornament gets the shared cap, loop and wire hook.
- Finishes are eight materials on one shader family: mirror, satin, glitter (separate glints from a stable sparkle field in object space), mercury (mottled silvering), crackle, frosted, pearl, clear (two glass walls with what is behind bent through). Painted designs (night sky, stencil, stripes, faces) use small textures painted by rule or generated and cleaned, mapped without stretching.
- Reflections are of the real room: cube captures of the room and tree, corrected for the room's walls, refreshed when the room, lights or tree change. The ornament nearest the camera, the selected one and every film macro get their own capture from where they hang, so the mirror ball really shows the room, the fire and the tree.
- Hanging: the hook goes over the twig at the hang point; the ornament is a damped pendulum that swings when it lands and when the tree turns. Dragging slides it between hang points. "Fill tree" spreads the current choices over free hang points evenly, larger ones lower, none touching.
- Verification test: each family beside its approved sheet; a mirror ball still where the hearth, window and tree are recognisable in the reflection (M2); a no-touch check over a filled tree; glitter stable over a 24-frame move.
- Named fallback: figures as simpler turned and cut shapes with painted detail; one shared room capture for all ornaments except film macros.
- Named alternative for the figures, only on Brandon's word because it may cost money: models made from the approved pictures by an image-to-3D model on a rented graphics card, then cleaned and textured.

### The trimmings

- Planned: garlands follow a path that rests on branch tips and hangs between them as a real hanging curve; beads, popcorn and berries are instanced models along it; ribbons are folded strips with soft creases; tinsel is thousands of thin foil strands with the foil material. Three drapes are three path rules.
- Toppers are made like ornaments and seat on the leader; the lit star adds a bulb and its glow to the lights.
- Skirts are cloth discs with folds from a height rule and a real fabric weave up close; the fur base uses layered shells; collars and the crate are simple solids with good materials; gifts are boxes with paper, ribbon and a bow, placed by a packing rule so none cut into each other.
- Themes are saved designs in the config; applying one sets every part and fills the tree by rule with that theme's ornaments.
- Verification test: each group beside its approved sheet; garland never passes through a branch or an ornament in a filled tree; gifts never intersect.
- Named fallback: garlands as plain bead chains on the spiral path; skirts as smooth cones with a fabric texture.

### The rooms

- Planned: each room is a real 3D set at real size: walls, floor, ceiling, hearth or stove, window, shelves, a chair, a rug, lamps. Geometry is made by rule in `pipeline/` plus cleared models where they are clearly better (CC0 only, `kit/06-ASSETS.md`). Surfaces use cleared CC0 material scans or generated maps.
- Lighting is baked in layers so it can change live: lamps, fire or stove, window, and the tree's glow, each a light map that the app dims and tints. The fire flickers by modulating its layer. The bake is done at build time: a path tracer in `pipeline/`, or headless Blender if Phase 0 shows it runs here. The tree takes room light from a small set of baked light probes per layer, shaded by its density volume, plus one real shadowed light per room where a hard shadow matters.
- The window shows a real view: a backdrop with depth, falling snow as particles on the app clock, and light through the window that can show as shafts in the air with drifting dust.
- The Dark Studio floor reflects the tree by a mirrored draw; the colour wheel is a real turning disc with a spotlight through it.
- Verification test: each room beside its approved picture; lights out in each room; no surface pure black on a calibrated check of the frame's darkest percent.
- Named fallback: fewer props, light maps from one bounce only, a flat backdrop outside the window.

### The film

- Planned: `src/film/` reads `cut/shots.json` and `cut/cues.json` (later `cut/MAP.json`), turns bar.beat into frames, and for any frame gives the design, the camera, the light cue values and the interface state. Every shot is the app in a scripted state, drawn in `capture`.
- Interface shots draw the real panel over the picture at the wide layout; its state at each frame is set from the film clock, never from a browser timer or a style transition.
- Light effects from Film Draft 02 are real parts of the scene: the spark that leads the chase, the pulses, the colour races, shafts of moonlight, dust in the air, lens streaks, rays at the drop, glints on glass and foil, the photo flash and the print.
- Verification test: no gap or overlap in the shot list; every landmark in `film.landmarks` falls on its frame; `npm run animatic` plays the whole cut at the lowest tier.
- Named fallback: none needed; a shot whose effect fails keeps its camera and loses the effect, logged as an open item.

### Determinism and motion caching

- Everything that moves is closed-form in time (twinkle, fade, chase, fire, snow, bubbles, sway noise) or a damped motion solved exactly from its start (pendulums), so any frame renders alone.
- Fast thin things (the spark, snow in a whip pan) are drawn as streaks across the shutter so low sample counts do not break them into dots.
- The card loop uses closed paths and periods that divide the loop length exactly, so the frame after the last matches frame 0.

## Sound and music

- See `kit/shared/HOUSE-RULES.md`, Music and sound (rule 17: no ElevenLabs credits spent, not even tests, until Brandon sets a direct budget) and Voiceover.
- Until the music stage, the film is silent and cut to the grid. The music stage (Phase 6) loads `user:film-sound` and `user:beat-sync`, plans every call and its cost in `kit/PROGRESS.md` before the first call, generates inside the budget, maps the track (`npm run audiomap` writes `cut/MAP.json`), and re-times the cut to the map.
- Cut and mix (`npm run cut`, `npm run mix`): deterministic offline mix from `cut/CUTLIST.json` at `sound.sampleRate`, `sound.loudnessLufs`, true peak under `sound.truePeakDb`.
- Listening limit: a model cannot hear a mix (`PERPLEXITY-FACTS.md`). Verify length, clipping, loudness and where the accents fall by measurement, label how it sounds `UNKNOWN`, and ask Brandon to listen.

## The prompt opening

- In Phase 0, find the workspace skill that renders the product prompt screen (`org:synthetic-query-typing` or the current equivalent) and log its name.
- Drive all typing and build steps from the film clock, never wall timers, so frame-by-frame rendering is exact.
- The prompt text is Brandon's (`intro.prompt`). Never invent it.
- Named fallback if no skill is found after `limits.tries` checks: a plain dark prompt page matching the product look, noted in `BUILD COMPLETE`.

## The live picture

- The app draws the same scene and shaders as computed frames.
- Performance budgets: `levels` in the config (triangles, draw calls, texture memory, pixel ratio per level), set from Phase 0's `npm run budget` and corrected by Brandon's probe results. Cloud sandboxes have no graphics card (`PERPLEXITY-FACTS.md`), so the app is built to budgets and a probe page reports real frame rates on Brandon's machines. (Set right Dec 18, 2026: the sandbox itself still has none; a managed cloud graphics card can be had for a job by the `gpu-jobs` skill, see `AGENTS.md`.)
- Progressive loading: the preloader loads what the first view needs; the rest loads on first use; the frame never stalls while it does.
- Deployment: the repo builds and deploys cleanly to Vercel (`npm run build` to static `dist/`). During the build the live preview is hosted from the build chat. See `kit/shared/HOUSE-RULES.md`, Repos.

## The interface

- Stack: plain HTML and CSS over the canvas, small TypeScript modules, no framework. Tokens, fonts (Satoshi for the interface, Boska for display, both served from the app), icons and wording come from the approved mock.
- All interface motion used in film shots runs on the app clock, with fonts loaded before capture.
- Never draw interface pixels in clean film frames.
- Named fallback: plain unstyled accessible controls in the same layout with the same labels.

## Where image generation and other tools help

- Image generation: painted ornament details, gift papers, book spines without titles, the window backdrops, fabric and bark maps, and working keys (`references/working/`, never critic targets). Always pass approved images as references. Limit: `limits.takesPerAsset` takes per asset.
- Study references: real photographs in `references/cache/` (never committed, never shipped), limit `limits.studySources`: needles of each species at macro, blown glass ornaments, incandescent bulbs, bubble lights, aluminum trees.
- Video models: motion study only, never for a shipped frame.
- Headless Blender: build-time only, for baking room light and checking a hard case against a path-traced frame, if Phase 0 shows it runs. Image-to-3D: only as written under The ornaments.
- Tuning cap per part per round: `limits.tuningLooksPerPartPerRound` low-tier looks.
- Attach generated working pictures as files in delivered status messages (`kit/shared/HOUSE-RULES.md`, Seeing the work, rule 4).
