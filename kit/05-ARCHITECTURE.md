# 05 · Architecture

What every phase relies on. Inner workings are the builder's choice; a better structure is allowed if it keeps these names and rules, and is logged.

Project: Christmas Tree Builder. Kind: interactive 3D piece (also gets a film).

## Stack

- TypeScript, Vite, three.js on WebGL2, Vitest. Plain DOM and CSS for the interface. No interface framework, no WebGPU-only feature, no physics engine (the motions are closed-form).
- A headless browser driver (Playwright) on the workspace's own Chromium; installing never downloads one.
- `ffmpeg` and `ffprobe` for video and sound.
- Build-time tools live under `pipeline/`: the tree grower, the ornament and trimming model makers, the room builder and light baker, texture makers. Node scripts first; Python or headless Blender only where Phase 0 shows they run.
- Phase 0 pins every version in `package.json` and logs them under "Pinned versions". Start from the newest stable three.js at install and stay on it; move up only for a bug that blocks work.
- One render path in every mode and on every machine: the same scene graph, materials and post chain; modes differ only in who asks for a frame and how many samples it averages.

## Folders

One owner per folder, so agents can work at once if Brandon brings them in. From the blockout on, the build side and the quality side own separate folders; a change across the line goes in `kit/REQUESTS.md`. See kit/shared/quality-bar.md, Two teams.

```
config/showcase.json  every number, id, name and path the kit sets
src/core/          renderer, sampler, seeded random, time, post  (quality side: look settings)
src/world/tree/    grower reader, twigs, needles, snow, sway     (quality side)
src/world/lights/  strand, bulbs, glow volume, motions            (quality side)
src/world/ornaments/  finishes, reflections, hanging              (quality side)
src/world/trim/    garlands, toppers, bases, gifts                (quality side)
src/world/rooms/   sets, light layers, fire, snow, colour wheel   (quality side)
src/scenes/        the design to scene builder, cameras, framing  (build side)
src/film/          timeline, shots, cues, end card, loop          (build side)
src/ui/  src/app/  interface, state, copy, share link, photo      (build side)
src/capture/       the frame interface
public/            what ships: fonts, models, textures, baked light
pipeline/          build-time makers and bakers, with recipes
parts/PARTS.json   the parts register
cut/               shot list, cue list, later the music map and cut list
audio/             music and sound, when the music stage opens
tools/             helper commands
references/        approved/ and drafts/, never rewritten
review/            the public review page, made at the end
deliver/           files for Brandon; large films ignored by git
out/               kept stills and clips; out/work/ ignored by git
kit/shared/        house rules and shared files
```

## The config

- `config/showcase.json` holds every number, id, name and path, validated at startup (`src/core/config.ts`) and by `npm run check:config`. No other file repeats its values.
- Startup fails loudly on a missing key, a reference to a unit, key, species, room or theme that does not exist, a missing approved picture, a theme that names something outside the catalogue, a film whose bars and frames disagree, or a landmark off the grid.
- `quality.aim` 9, `quality.minimum` 7 [HOUSE-RULES 3]. `quality.hours`: not picked. Brandon picks 12, 24 or 36; he was asked on Dec 10, 2026. The slot stays empty until he answers.
- The config name, README heading, package name, page title and every exported file prefix are the project name. See kit/shared/HOUSE-RULES.md, Project names.
- Keys the builder may tune, each change logged: `levels` (from measurements), `tiers.look` and `tiers.preview`, `limits.chunkMinutes`, `export.nextPreview`, `export.nextScreenshot`, counts and placements inside a theme that keep its approved look. Any other key changes only on Brandon's word.

## The state

- The screen is a function of the design, the view (camera, open step, selection, lights out, photo mode) and time. The design is one plain object: species, height, snow; bulb, colours, amount, motion; ornaments (each: hang point, design, finish, colour, size); garland, drape, rows; topper, size, glow; base, gifts, paper; room, switches, lamps.
- A design enters by the address (a compact share code after `#d=`), by a theme, or from the browser's saved copy. Bad or old input is repaired, never refused: unknown ids fall back to the default, counts are clamped, ornaments whose hang point no longer exists move to the nearest free one.
- Every change goes through one function that records undo and redo and saves.
- Load order and memory: first the default tree, room and theme; the rest on first use. In `capture`, everything a frame needs is loaded before the frame is drawn.

## Determinism

A computed frame is a pure function of its index (or its state), the format, the tier and the committed inputs.

- No `Math.random`, `Date.now` or `performance.now` in anything that reaches a pixel. One seeded generator (`seed`), a named stream per system.
- Film time is frame index divided by frame rate. Motion is a function of time, so any frame renders alone and in any order.
- Frame B after frame A equals B on a fresh load; `npm run determinism` proves it.
- Phase 0 measures cross-machine difference where a second machine is available (same still, PSNR logged). Two machines share a shot only above `limits.minPsnrDb`.
- A frame averages `tiers.<tier>.samples` samples (pixel, lens, shutter), accumulated in linear light, with grading once after.
- Sound never changes a pixel.

## Placeholders

- `parts/PARTS.json` lists every part with its unit, state (`stand-in`, `built`, `fallback`) and file hash. Nothing is removed from it.
- A stand-in flags itself in code and in the `standins` view. The parts check passes only when the state is not `stand-in`, the hash changed since it was one, and no flagged pixel or code path remains. A relabel never passes. Placeholder scoring: kit/shared/quality-bar.md, rule 35.

## The frame interface

One object on `window`, `__CTB`, with at least: `ready` (a promise); `info()` (frame rate, format, tier, hashes, versions, stand-ins, counts); `setFormat(name or size)`; `setDiagnostic(view)`; `setDesign(design)` and `setView(view)`; `still(spec)` (draws one clean still of a design and camera at a tier and resolves when drawn); `frame(index, tier)` (draws one film frame and resolves when drawn); `film()` (frame count, shots, key frames); `filmState(frame)` (camera, shot, cues, interface state, without drawing).

## Modes

Set by `?mode=`: `live` (what a visitor uses; the live address opens it), `autopilot` (plays the film in real time for a look, never for recording), `capture` (draws only when asked; used by every helper command and the final render), `probe` (measures frame rate at each level on a real graphics card and ends in copyable text for Brandon). The review menu opens with a key in `live`.

## The helper commands

Scripts in `tools/`, run through npm. The names are fixed because the phases call them; the builder builds them as their phase needs them. This project adds `refs` (verifies the approved pictures against the manifest), `sizes` (staged file sizes against `repo.maxFileMb`), `check:config`, `parts` (the parts check), `trees`, `models`, `bake` (run the makers in `pipeline/`), and `probe` (opens the probe page locally).

| Command | What it gives |
| --- | --- |
| `build`, `caps`, `budget` | The static site; graphics limits; seconds per frame and render time estimates |
| `clock`, `look`, `status` | The quality clock; the look log; status screenshots and preview |
| `still`, `crops`, `compare`, `sheet`, `seq` | A frame; full-size crops; frame beside approved picture; contact sheets; frame runs |
| `measure`, `pack`, `gate`, `determinism` | Measures; reviewer packs; a phase's pass or fail lines; repeatability proof |
| `audiomap`, `cut`, `mix`, `animatic` | Music map, cut list, soundtrack, rough cut |
| `film`, `loop`, `stress`, `render:local` | Film in chunks; portfolio loop; compression check; final render on the MacBook Pro |
| `keep`, `review`, `hostcheck` | Copy outputs to tracked folders; the review page; clean-build size check |

- Outputs go to `out/work/`; only `keep` and `status` write to tracked folders. Each output carries a record (code hashes, format, tier, machine) and is reused only while it matches.
- A command that can outrun one step (`limits.chunkMinutes` minutes) works in resumable chunks, detached, with a log.
- Every render checks free disk (`limits.minFreeDiskGb` GB) and deletes frames once their chunk is encoded.

### The quality clock

`npm run clock`, the first command built, keeps `kit/CLOCK.json` by kit/shared/quality-bar.md, rules 6 to 10 and 24 to 25. It logs build time per phase as a measurement only: build work has no hour cap [HOUSE-RULES 3]. A tick after a restart adds no time. While `quality.hours` is not picked it reports hours used and says the limit is not picked. The script decides nothing.

### Status pictures

`npm run status` gathers the newest screenshots (`limits.statusPictures`, longest edge `limits.statusPictureLongEdge` px), the newest finished preview and the live address, and the status lines. It never waits for a render. Delivery: kit/shared/status.md and kit/shared/HOUSE-RULES.md, rules 4 to 6.

## Recording and rendering

- Recording is frame-exact: each frame drawn alone in `capture` at the film's rate, never screen-recorded. Before and after, check frame count equals length times rate.
- Cloud machines record in software [PERPLEXITY-FACTS]. Never lighten a scene to fit a render.
- Chunks are cut at shot boundaries and encoded with final settings so they join without re-encoding; sound is added at the join.
- Resolution, local render space, detail check, file names: kit/shared/HOUSE-RULES.md, rules 8 to 15. Load `user:film-finish` before any full render.
- `render:local` runs from a fresh clone on Brandon's MacBook Pro with Chrome and its graphics card: `--test` (one still with PSNR, a few seconds, stop), then `--go` (whole film, resumable).
- Formats and encoding: finals in `formats.uhd` and/or `formats.hd` as Brandon chooses, H.264 high profile, yuv420p, constant quality near lossless for the master with a web copy beside it; previews in `formats.preview`.
- The rough cut exists: Film Draft 02 (`references/drafts/film-draft-02/`). The music map is checked two ways that need no ears when a track exists; until then the grid in `film` stands.

## Hosting and the live address

- Live address: during the build, a Perplexity-hosted app deployed from the build chat (address in `kit/PROGRESS.md`). At the end, Vercel from the repo, connected by Brandon. `npm run build` on a clean clone with only the repo's packages makes the whole static site: relative paths, no server code, no outside calls.
- `vercel.json` names build and output; `.vercelignore` lists what must not ship. Deploy check: kit/shared/HOUSE-RULES.md, Repos.
- Limits: `host` in the config (total size, largest file, first load, build minutes). Browsers: current Chrome, Safari, Firefox and Edge; iPhone and iPad Safari; Android Chrome. `hostcheck` measures the sizes.
- After each deploy, open the live address in a fresh browser and keep a still. A sign-in wall means it is not public [PERPLEXITY-FACTS].
- The review page is plain HTML where everything plays, never part of the app. The public one is made new at the end from `review/` in this repo, in the project's own fonts, colours and wording: the finished film at the top, then how it was made (the approved pictures beside the built ones, the tree, the lights, the ornaments, the rooms, the interface at each size), then the links. kit/shared/HOUSE-RULES.md, Portfolio Live link.

## Tests

Config failure cases; repeatable random, sampling and motion; the clock; the cut list has no gap or overlap and its landmarks sit on their frames; a design survives share code, save and reload unchanged; repair of bad share codes; undo and redo return to the same design; the tree grower gives the same bytes twice; no two ornaments in a filled tree overlap; every theme names only catalogue items; the layout rule picks the right layout at the five sizes.
