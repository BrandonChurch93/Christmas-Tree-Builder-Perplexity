# 01 · The brief: what is built and what Brandon receives

Project: Christmas Tree Builder.
Project type: interactive 3D piece + film.

This file states what is built, what Brandon receives at the end, and how the film plays, cuts and sounds. The subject itself is in `kit/02-SUBJECT.md`.

## What it is

A decorate-your-own Christmas tree that runs in a web browser. A visitor chooses a tree, strings the lights, hangs ornaments one by one or all at once, winds a garland, sets a topper, dresses the base, picks a room, turns the room lights out and takes a photo they can save or share as a link. It should look like a photograph of a real tree in a real room, from across the room and from an inch away.

A showcase film is made from the same scene: it opens on the needles, lights the tree, dresses it on the beat, reveals it, then shows every way it can be changed.

Brandon, Dec 10, 2026, 9:54 AM MT:

> It's a interactive Christmas tree decorator similar to some of the other projects. I've done here like the PC builder. This will literally be a decorate your own Christmas tree, a few different trees, selection options, tons of decorations and light options where you can really customize your own Christmas tree I think it'd be a fun project. The goal here would be to make something hyper realistic that looks awesome and runs a web browser just like our snow globe.

> Additionally, we need to make a cinematic film, showing it off all that beautiful hyper realism zoomed in shots on the bristles and the ornaments and so on the film that we make will be our own to choreograph and show off the different ways you can customize the tree

- Every film frame is computed from the same scene the app draws; nothing is a screen recording or made by a video generation model.
- Product modes: a live interactive app, plus a showcase film.

## The idea

It looks real close up. Anyone can make a pretty tree from across the room; this one holds when the camera is an inch from a needle, a wire hook and a glass ball with the whole room in it. Then one click changes everything.

## The viewer

- Primary viewer: someone scrolling on a phone with the sound off. Hook window `film.hookSeconds` seconds.
- Secondary viewer: a visitor to Brandon's portfolio who clicks "Try it out" and decorates a tree on a laptop or a phone. They look for it to feel fast, obvious and real.
- Third: Brandon and the people he shows it to, who look for whether it stands beside his finished work.

## Rules for the opening

- Brandon's film preference (house rules): the music and the first scene fade in. So frame 0 is black and out of focus, and the picture arrives with the music over the first bar. Something is already moving as it arrives: the camera slides along the twig and a band of firelight crosses the needles.
- Something visibly changes inside the first `film.hookSeconds` seconds: the needles come into focus.
- Prompt opening (`With Prompt` cut): yes. See `kit/03-METHOD.md`, The prompt opening, and `kit/shared/openers.md`, Showcase film. Exact prompt text: not set. It is Brandon's and is asked before the final render (`intro.prompt` in the config). It joins the body without re-timing the body.

## Shot by shot

The full list with camera, light and cue words is `cut/shots.json`; the cue list is `cut/cues.json`. Both are Film Draft 02, which Brandon saw as Preview 02. Positions are bar.beat at `film.bpm`.

| Shot | Bars | Kind | What happens | Approved key(s) |
| --- | --- | --- | --- | --- |
| S01 Needles, first light | 1.1 to 3.1 | clean | Macro slide along a bare Fraser fir twig, out of blur into focus, firelight behind | T1c, M1 |
| S02 The bare tree | 3.1 to 5.1 | clean | Low crane up to the hero framing of the undecorated tree, moonlight in shafts | S1-bare |
| S03 Lights on | 5.1 to 7.1 | clean | 400 bulbs light in a spiral from the bottom up over one bar, a spark leading; all pulse at the top | S1-lights |
| S04 Bulb styles | 7.1 to 8.1 | clean | Four locked macros, one per beat: Micro, C9, Globe, Bubble | L1, M3 |
| S05 Light colours | 8.1 to 9.1 | interface | The string changes colour on each beat, each colour racing up from the bottom | L2 |
| S06 The first ornament | 9.1 to 11.1 | clean | A red glass ball is lowered onto a branch, seats with a glint, swings to rest | M1, T1c |
| S07 Ornaments fill in | 11.1 to 13.1 | interface | Ornaments pop on in eighths, then sixteenths | G1, S1e |
| S08 Garland | 13.1 to 14.1 | clean | A bead garland draws itself around the tree from the top down | G1 |
| S09 The star | 14.1 to 15.1 | clean | From the floor looking up: the star comes down, seats on beat 3 and lights | S1e |
| S10 Into the gold ball | 15.1 to 17.1 | clean | Long push into one gold ball until the mirrored room fills the frame; every light goes out on 16.4 | M2 |
| S11 The tree | 17.1 to 19.1 | clean | Smash cut out of black on the drop: everything at once, hero wide, slow push | S1e, S1-G |
| S12 Hero orbit | 19.1 to 21.1 | clean | Low orbit past the presents; lights on Chase, then Twinkle | S1e |
| S13 Themes | 21.1 to 23.1 | interface | One click restyles the whole tree, four themes, one every two beats | S1e, S1-W, S1-R, S1-M |
| S14 Tree types | 23.1 to 25.1 | interface | The tree itself changes, four species, one every two beats | T1, T2, T3, T4 |
| S15 Dark Studio | 25.1 to 26.1 | clean | Whip pan lands on the aluminum tree on a glossy black floor under a colour wheel | S4 |
| S16 Foil and colour wheel | 26.1 to 27.1 | clean | Macro slide across foil tips as the wheel turns | M4 |
| S17 Blue Hour Cabin | 27.1 to 28.1 | clean | Whip pan lands in the cabin, a sideways move past the window | S3 |
| S18 Snow on the branches | 28.1 to 29.1 | clean | Three snow levels on one twig, then one beat of stillness | M5, TFc |
| S19 Lights out | 29.1 to 31.1 | interface | The switch flips; the lamps fade; only the tree and the fire glow | S1-out |
| S20 The photo | 31.1 to 33.1 | interface | The pull back rises to a high wide; the camera button takes the picture on 32.3 | S1-out, S1e |
| S21 End card | 33.1 to 35.1 | clean | The title "Decorate Your Tree" over soft lights; fade out | none |

- Shortest shot: `film.minShotBeats` beat. Maximum shots: `film.maxShots`.
- Continuity rules: the orbit keeps its direction from S07 into S08. The tree stays right of centre in every interface shot so the panel has room at the left. S19 and S20 are one continuous pull back. The ornaments placed in S07 are the ones on the tree in S11.

## Timing

- Length: `film.minSeconds` to `film.maxSeconds`, target `film.seconds` seconds at `film.fps` frames a second. The frame rate for the finals is asked with the resolution (`film.frameRateNote`).
- Until the music exists, cut to the grid: `film.bpm` beats a minute, `film.beatsPerBar` beats in a bar, `film.bars` bars.
- Once a track is locked, `cut/MAP.json` drives every cut and event. Write `cut/CUTLIST.json` (by frame) and `cut/CUES.md` (in words).
- Fixed landmarks (`film.landmarks`): the first bulb lights at 5.1; the groove enters at 9.1; one beat of black and silence at 16.4; the drop at 17.1; the lights-out switch at 29.1; the photo at 32.3; the end title at 33.1.
- Cut tolerance: within `film.cutToleranceFrames` frame of an accent. Hard cuts only, except the soft transitions in `film.softTransitions`.
- Fitting priorities, highest first: the drop; the photo snap; the lights-on chase; the ornament pops; the theme and tree swaps; the whip pans; everything else.

## The camera

- It moves like a real camera on real grip: a slider, a crane, a dolly, a slow orbit. It has weight, eases in and out, and never turns faster than a person could. The two whip pans are the only fast moves.
- Near things pass in front of far things in every moving shot: a branch tip, a present, the arm of the chair.
- Macro shots hold focus on one thing and let the lights behind go to soft discs.
- Clean shots show no interface. Interface shots show the real panel at the wide-screen layout, used by an unseen visitor: the picked tile, the switch, the button respond on the beat. No pointer is drawn.
- The Builder writes `cut/SHOTS.md` with lens, move, framing and focus for every shot.
- In the app: drag to rotate, scroll or pinch to move closer, down to macro distance. The camera never passes through a wall, the floor or the tree.

## The soundtrack

- See `kit/shared/HOUSE-RULES.md`, Music and sound.
- See `kit/shared/HOUSE-RULES.md`, Voiceover. No voiceover is planned.
- Music source: one generated track fitted to the cut, made at a later stage. Brandon, Dec 10, 2026, 12:50 PM MT: "Once we have that picked out we can use 11 labs to generate an audio track matching all the different camera switches and things that happened so everything lands on beat, impactful, and cinematically." Then, 5:23 PM MT: "we will create the music at a later stage."
- Sound effects and ambience: decided at the music stage with him. The cue list already marks where each accent falls.
- ElevenLabs credit budget: 3,000. Brandon, Dec 14, 2026, 10:05 AM MT: "you can use up to 3000 11 labs credits share the audio with me for review" Before it the budget was 0. Brandon, Dec 10, 2026, 3:57 PM MT: "Also hold off before spending any 11 lab credits please."
- Mix: deterministic offline mix from `cut/CUTLIST.json` at `sound.sampleRate`, `sound.loudnessLufs`, true peak under `sound.truePeakDb`. Every frame reads with the sound off.

## Deliverables

- See `kit/shared/HOUSE-RULES.md`, File names.
- See `kit/shared/HOUSE-RULES.md`, Resolution and rendering: ask Brandon before the final render (4K only, 1080p only, or both); a render on his MacBook Pro fits in about 150 GB and its files are deleted afterward.
- See `kit/shared/HOUSE-RULES.md`, Portfolio Live link: the Live link reads "Try it out" and goes to the interactive page; the film still gets its public review page, "How it's made".

Brandon receives at the end:

1. The hosted interactive app at its live address.
2. The film: `export.files.withPrompt` and `export.files.withoutPrompt`.
3. The public review page, with the finished film at the top.
4. `export.files.portfolioLoop` and `export.files.portfolioScreenshot`.
5. The portfolio package (description, tags, review page address, card loop, screenshot), sent to the portfolio chat with a copy to Partner.

## The card (portfolio card)

See `kit/shared/HOUSE-RULES.md`, File names (portfolio files).

- Length and format: within `card.seconds` seconds at `card.fps` frames a second, no interface, no text, no sound.
- Source: a seamless loop made for the card: a slow orbit of the finished Classic Red and Gold tree in the Fireside Living Room with the lights on Twinkle, where the frame after the last matches frame 0. Starting key: S1e.
- Framing: the tree stays inside the centred 4:3 and square crops (`card.crops`).
- Web copy: `card.webWidth` px wide, at most `card.webMaxMb` MB, plus frame 0 as the card still.

## Not in this project

- No people, no pets, no real brands, no real logos on gifts, ornaments or books.
- No text in the film body other than the app's own interface and the end title.
- No voiceover. No vertical cut unless Brandon asks.
- No video-generation frames. No screen recording.
- No accounts, no saving to a server, no uploads. A design lives in its link and in the browser.
- No fourth room, no fifth species, no outdoor scene.
- No sound in the app until the music stage decides it.

## What the Builder may tune

- Open to tuning: camera numbers, easing, where a shot holds, the exact frame of a non-fixed cut within tolerance, which ornaments sit where in a theme, the order ornaments pop on, item order inside a panel section.
- Not open to tuning: the shot order, the rules for the opening, the fixed landmarks, the end title, the catalogue, the wording on the approved screens, the exact prompt text, and anything Brandon says in review.
- Log every tuning decision in `kit/PROGRESS.md`.
