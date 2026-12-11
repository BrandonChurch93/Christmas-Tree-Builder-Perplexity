# Christmas Tree Builder: Master Plan

Written Thursday, December 10, 2026 (Mountain Time), from the planning record Brandon approved the same day. This is the readable version. The working version the build follows is the kit in the repo (`AGENTS.md`, `kit/`, `config/showcase.json`).

## 1. What is being built

A decorate-your-own Christmas tree that runs in a web browser, and a showcase film made from the same scene.

A visitor picks a tree, strings the lights, hangs ornaments one at a time or all at once, winds a garland, sets a topper, dresses the base, picks a room, turns the room lights out and takes a photo. The page calls itself "Decorate Your Tree".

The bar is the one Brandon set in his first message: "something hyper realistic that looks awesome and runs a web browser just like our snow globe", with a film of "zoomed in shots on the bristles and the ornaments". So it has to look like a photograph of a real tree in a real room from across the room, and still hold when the camera is an inch from a needle, a wire hook and a glass ball with the whole room in it.

## 2. What Brandon receives at the end

1. The hosted interactive app at a live address (the portfolio's "Try it out" link).
2. The film in two cuts: `Christmas Tree Builder - With Prompt - <Resolution>` and `Christmas Tree Builder - Without Prompt - <Resolution>`.
3. A public review page ("How it's made") with the finished film at the top, made new at the end and checked signed out.
4. `Christmas Tree Builder - Portfolio Looping Video - <Resolution>` and `Christmas Tree Builder - Portfolio Screenshot - <Resolution>`.
5. The portfolio package (description, tags, addresses, loop, screenshot), sent to the portfolio chat with a copy to Partner.

## 3. The product

### The eight steps

Themes, Tree, Lights, Ornaments, Garland, Topper, Base, Room. Each is one section of the panel. Photo mode, undo, redo, autosave and a share link sit around them.

### Everything a visitor can choose

| Group | Choices |
| --- | --- |
| Trees | 4 species: Fraser Fir, Noble Fir, Blue Spruce, Aluminum 1965. 2 heights: 6 ft and 7.5 ft. 3 snow levels: None, Light, Heavy |
| Bulbs | 6 styles: Micro, Classic C9, Globe, Bubble, Icicle, Candle |
| Light colours | Warm White, Cool White, Multicolor, Candy Cane, Frost, and Custom |
| Light amount | 50 to 800 bulbs, starting at 400 |
| Light motion | Steady, Twinkle, Fade, Chase |
| Ornaments | 40 designs in 6 families: Glass (6), Shaped (8), Figures (8), Natural (6), Vintage (6), Personal (6). Up to 160 on one tree |
| Ornament finish | 8: Mirror, Satin, Glitter, Mercury, Crackle, Frosted, Pearl, Clear. 10 colours and custom. 3 sizes |
| Garlands | 6: Wood Beads, Crystal Beads, Popcorn, Tinsel, Velvet Ribbon, Plaid Ribbon. 3 drapes: Spiral, Swag, Cascade. 2 to 9 rows |
| Toppers | 8: Gold Star, Lit Star, Angel, Velvet Bow, Snowflake, Glass Spire, Punched Star, Starburst. 3 sizes |
| Bases | 6: Linen Skirt, Velvet Skirt, Basket Collar, Zinc Collar, Wood Crate, Fur and Gifts. 0 to 8 gifts in 4 papers |
| Rooms | 3: Fireside Living Room (the default), Blue Hour Cabin, Dark Studio. Each has a lights-out state |
| Themes | 6 one-click looks: Classic Red and Gold, Scandinavian, 1950s Vintage, Winter White, Rustic Lodge, Retro Rainbow |
| Photo | 3 frames: Wide, Square, Tall |

### Screens

Five sizes, all approved as pictures: desktop 1920x1080, laptop 1440x900, tablet on its side 1194x834, tablet upright 834x1194, phone 390x844. Wide screens get the side panel; upright screens get the bottom sheet. Every touch target is at least 44 px.

### Loading and speed

- A preloader (the string-light tree, option A) loads everything up front so nothing stalls while a visitor decorates.
- Three quality levels: High for computers with a real graphics card, Medium for tablets and thin laptops, Low for phones. A short test at start picks the level; the target is 60 frames a second, and the app steps down a level if it falls below 42.
- A design lives in its link and in the browser. No accounts, no uploads, no server.

## 4. The film

68 seconds, 21 shots, cut on a grid of 120 beats a minute (Film Draft 02, the cut Brandon saw as Preview 02). Every frame is computed from the same scene the app draws. Nothing is a screen recording and nothing comes from a video model.

| Part | Bars | What happens |
| --- | --- | --- |
| Arrival | 1 to 4 | Out of black and blur onto the needles, then a crane up the bare tree |
| Lights | 5 to 8 | 400 bulbs light in a spiral; four bulb styles in macro; the string changes colour on each beat |
| Dressing | 9 to 16 | The first ornament is hung; ornaments fill in on the beat; the garland draws itself; the star seats; a long push into one gold ball; every light goes out |
| The drop | 17 to 20 | Smash cut to the finished tree; a low orbit past the presents |
| Every way it changes | 21 to 28 | Four themes, four species, the Dark Studio and the colour wheel, the Blue Hour Cabin, snow on the branches |
| The photo | 29 to 34 | The switch flips, the lamps fade, the camera pulls back and takes the picture; the title |

Fixed moments: first bulb at bar 5, the groove at bar 9, one beat of black at 16.4, the drop at bar 17, lights out at bar 29, the photo at 32.3, the title at bar 33.

The music comes at a later stage, on Brandon's word. When a track exists the cut is re-timed to it so each of those moments lands on its accent. Until then the film is built silent on the grid, and the picture work never waits on sound.

## 5. How it is made, in plain words

- The app is TypeScript and [three.js](https://threejs.org) in the browser, built with Vite, with the interface in plain HTML and CSS. No game engine, no plug-in.
- The tree is grown by rule, one rule set per species, and saved at build time as a small file per species and height: the branch skeleton, where every twig sits, where an ornament can hang, and how dense the foliage is at each point. The browser draws tens of thousands of twigs with real needle shapes, in three levels of detail that cross-fade so close-ups hold and phones still run.
- Needles have a top and an underside, let light glow through, and are shaded by how deep they sit in the tree. That is what makes a fir look like a fir rather than a green cone.
- The lights are one wire wound around the tree with a real bulb shape at each socket. Their glow lands on the needles and the room. Position along the wire is known, so a chase or a colour change can race up the strand.
- Ornaments are modelled, not pictures: turned shapes for balls and spires, sculpted shapes for figures, with eight finishes. Mirror finishes reflect the actual room, and the ornament nearest the camera gets its own sharp reflection. They hang on hooks and swing to rest.
- The rooms are real sets with their light stored in layers (lamps, fire or stove, window, the tree's own glow), so the dimmer and the lights-out switch are true changes of light, not a darkening filter.
- The camera has depth of field, glow, glints, a film tone curve, a grade and fine grain. In the film, each frame is averaged from many samples for clean edges and motion blur.
- Free-to-use materials and backdrops come only from CC0 libraries ([Poly Haven](https://polyhaven.com), [ambientCG](https://ambientcg.com)), each listed in `ASSETS.md` before it is used.
- Every part starts as a plain stand-in and is replaced by the real thing. A register lists which is which, so a stand-in is never called finished.

## 6. The quality bar

- Aim 9, minimum 7, by the house rules. The 85 approved pictures are the reference, pinned so they cannot drift. The hero is the wide shot of the Classic tree in the living room; the close-up bar is the needle macro, the gold ball macro and the twig close-up.
- Each unit is put beside its approved pictures at the same framing and judged on match, surface and detail, motion, the whole, and the interface.
- Machine checks run before anyone judges: the scene fits the speed budget, nothing passes through anything else, the mirror ball reflects the right room, no text is clipped at any size, the film's cuts land on their frames, the same frame always renders the same.
- The quality clock (12, 24 or 36 hours, Brandon's pick) starts when the look sample has no stand-in left. Half is held back for the finished film. If the reading is below 7 when the hours run out, the build stops and asks, with the exact quality check message.
- Until fresh reviewers and the comparison sets exist, every score is the builder's own reading and is labelled that way.

## 7. The phases

| Phase | What happens | Brandon receives |
| --- | --- | --- |
| 0. Ground truth | Repo, rules, tools, a test scene as heavy as the heaviest tree, the measured render budget, the first live preview | This plan, the live preview address, the measured budget |
| 1. Screen flow and rough cut | Done at planning. The approved wording, catalogue and Film Draft 02 are moved into working files | Nothing new: he has the rough cut and the screens |
| 2. Engine and blockout | The whole app and the whole film working end to end on plain stand-in shapes: every control, share links, photo mode, all 21 cameras | The live address with the real interface, screenshots, a blockout preview of the film |
| 3. Look sample | One finished slice taken to the bar: Fraser fir, Classic Red and Gold, Fireside Living Room | The sample beside his approved pictures, a short clip, a test page for his Mac and phone |
| 4. Remaining units | Three more trees, all bulbs, all 40 ornaments, trimmings and themes, two more rooms, the finished interface | Each unit beside its approved pictures as it lands |
| 5. Whole product and silent film | One finished app at five sizes, all 21 shots cut to the grid, the portfolio loop, then the build freezes | The live address and a preview of the whole silent film |
| 6. Music and sound | The track, the film re-timed to it, the mix. Opens only when he sets a credit budget or supplies a track | The film with its music, to listen to |
| 7. Quality finish and delivery | Final renders, the public review page, the checks, the portfolio package | Both cuts, the loop, the screenshot, the live address, the review page |

There are no review stops. A status with the newest pictures arrives at least every 45 minutes of work and at every finished unit and phase, and the build keeps going after each one.

## 8. Decisions for Brandon

Needed now:

- The quality clock: 12, 24 or 36 hours. Recommendation: 36. Close-up realism across four species, 40 ornaments and three rooms is the whole point, and half the hours are held for the finished film.
- A team of agents, or one builder. This chat is in High mode, so the build is running with one builder until he says otherwise. A team would mostly speed up Phase 4, where the units are independent.
- The wake-up's end date. It is set to stop on Saturday, December 12, 2026 at 6:00 PM MT and needs his word to run longer.

Needed later:

- The ElevenLabs credit budget, before Phase 6. Until then: 0 credits, no calls, not even tests. For scale, the [ElevenLabs pricing page](https://elevenlabs.io/pricing) puts one 68 second music take at about 1,020 credits (stated by the page, not measured).
- Before the final render: resolution (4K, 1080p or both), frame rate (30 as drafted, or 60), where it renders (cloud or his MacBook Pro), and the exact text typed in the With Prompt opening.
- Whether to connect the repo to Vercel, and when the repo goes private after the build is complete.

## 9. Risks and how each is handled

| Risk | Handling |
| --- | --- |
| A tree with real needles is heavy for a phone | Three levels of detail and three quality levels, with hard budgets checked by a command from Phase 3 on |
| The build machine has no graphics card, so film frames render in software | Phase 0 measures seconds per frame before anything is promised. Previews stay small and cheap; the final can render on his MacBook Pro |
| Generated-looking greenery | The look sample (Phase 3) proves needles, glow and glass on one tree before the other three species are built on it |
| Sculpted figures (nutcracker, reindeer and the rest) are the hardest shapes to model by rule | They are built last in the ornaments unit. A 3D-from-picture tool on a rented graphics card is an option, but it costs money, so it is only used on his word |
| The hosted site has size limits | Budgets in the config: the first load and the whole site are checked by a command before each deploy |
| No reviewers or comparison sets yet | Scores are labelled as the builder's own reading and capped by the house rule until they exist |
| Music is not made yet | The film is cut to a fixed grid with named landmark frames, so a track can be fitted later without rebuilding shots |

## 10. Timing

Estimate, not a measurement. It firms up twice: when Phase 0 measures how long a frame takes to render, and when Phase 3 shows how long one unit takes to reach the bar.

- Phase 0 and 1: the first working day.
- Phase 2: about one more day.
- Phase 3: one to two days.
- Phase 4: three to five days with one builder; less with a team.
- Phase 5: about one day.
- Phase 7: the quality hours he picks, plus the final render.

That puts the silent film and finished app roughly one to two weeks out with one builder. Phase 6 depends on when he opens it.

## 11. Rules the build runs under

- Brandon's house rules in [studio-workflow](https://github.com/BrandonChurch93/studio-workflow), copied into the repo at commit 165d26f.
- No ElevenLabs credits until he gives a number.
- Every status is a delivered message with the newest pictures attached, times in Mountain Time, and claims labelled MEASURED, STATED or UNKNOWN.
- The repo is public while the build runs and goes private when it is complete: [Christmas-Tree-Builder-Perplexity](https://github.com/BrandonChurch93/Christmas-Tree-Builder-Perplexity).
- Once he says a picture looks good, it is final.

## Sources

- Planning record and approved pictures: [Christmas Tree Builder review page](https://www.perplexity.ai/computer/a/christmas-tree-builder-review-sUZL4Q1sT32PW1PJyXau1Q)
- House rules: https://github.com/BrandonChurch93/studio-workflow
- Project repo: https://github.com/BrandonChurch93/Christmas-Tree-Builder-Perplexity
- ElevenLabs pricing: https://elevenlabs.io/pricing
- three.js: https://threejs.org
- Poly Haven (CC0): https://polyhaven.com
- ambientCG (CC0): https://ambientcg.com
