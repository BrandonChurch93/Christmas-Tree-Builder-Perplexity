# 06 · Assets

Project: Christmas Tree Builder.

## The approved images

Brandon approved the whole of Review 02 on Dec 10, 2026, 12:50 PM MT: "everything looks great to me!" The page had 85 pictures from reference rounds 2 and 3 and the interface captures.
Pinned by SHA-256 hash in `references/approved/MANIFEST.sha256`. Titles are in `references/approved/KEYS.md`; ids and paths are `keys` in the config.

| File or folder | Target for |
| --- | --- |
| `S1e.jpg` | The hero: the finished tree and the Fireside Living Room |
| `S1-bare.jpg`, `S1-lights.jpg`, `S1-G.jpg`, `S1-out.jpg`, `S1-P.jpg` | The same tree bare, lights only, with garland, lights out, lights out upright |
| `S1-W.jpg`, `S1-R.jpg`, `S1-M.jpg` | Winter White, Rustic Lodge, Retro Rainbow |
| `S3.jpg`, `S4.jpg` | Blue Hour Cabin with the Scandinavian theme; Dark Studio with the 1950s Vintage theme |
| `T1.jpg` to `T4.jpg`, `T1c.jpg` to `T4c.jpg` | The four species, whole and close |
| `TFw.jpg`, `TFc.jpg` | Snow: heavy on a whole tree; the three levels close |
| `L1.jpg`, `L2.jpg` | Bulbs; colour sets |
| `O1.jpg`, `O1g.jpg`, `O2.jpg` to `O7.jpg` | Finishes in red and gold; the six ornament families |
| `G1.jpg`, `P1.jpg`, `B1.jpg` | Garlands, toppers, bases |
| `M1.jpg` to `M5.jpg` | Film close-ups: the hook on a twig, the room in a gold ball, the bubble light, foil under the colour wheel, the snowy spruce tip |
| `UI-D1.jpg` to `UI-D12.jpg` | The interface on desktop, every step and state |
| `UI-N*.jpg`, `UI-TL*.jpg`, `UI-TP*.jpg`, `UI-P*.jpg` | The interface on laptop, landscape tablet, upright tablet and phone |
| `PL-A1.jpg` to `PL-A5.jpg` | Preloader option A at the five sizes |
| `PL-B1.jpg`, `PL-B2.jpg`, `S6.jpg` | Not built: preloader option B and the Forest Clearing stay as swaps Brandon can call |
| `sheets/Sheet-01` to `Sheet-11` | Overviews for statuses; not critic targets |

- Never regenerate, replace or alter approved images. Verify hashes every task (`npm run refs`).
- Frame usage: reference only. They are never drawn whole in the app or the film. The interface pictures are captures of the mock with a reference picture behind the panel; the build replaces that picture with the real scene.
- `references/drafts/` holds the planning record. Read only.

### Settled differences

- `settled` and `settledAll` in the config list intentional differences from approved images; there the kit wins, elsewhere the image wins. Both are empty.
- Only Brandon adds a settled line. Log any unforeseen conflict in `kit/PROGRESS.md` and stay closest to the approved image.

## Generated and working pictures

- Scope: working keys (`references/working/`), item sheets for single ornaments and props (`references/items/`), and material maps and painted details (`assets-src/<part>/`).
- Pass approved images as references. Cap: `limits.takesPerAsset` takes per asset.
- Not critic targets unless Brandon approves them. Attach kept images in delivered status messages (`kit/shared/HOUSE-RULES.md`, Seeing the work, rule 4).
- Forbidden content: no real people, no real brands or logos, no readable book titles, no text that was not asked for, no faces in the photo frame ornament other than a neutral drawn placeholder.

## Terms of the tools

- In Phase 0, log the output terms of each image tool in `ASSETS.md` (tool, URL, date, video and web rights). Label claims per `kit/shared/HOUSE-RULES.md`, Reporting.
- Prefer models that clearly allow these outputs. Keep approved images; flag clear restrictions under "For Brandon to decide" in `kit/PROGRESS.md` without blocking work.

## Music and sounds

- See `kit/shared/HOUSE-RULES.md`, Music and sound.
- Nothing is generated until Brandon sets a budget. When he does, each kept generated sound gets a row in `ASSETS.md` and a committed record in `audio/records/<cue-id>.md` (tool and model, prompt, settings and seed, credits, takes, measured length, loudness and peak, listening status `UNKNOWN`, date).

## Built assets

### Sizes and formats

- Geometry: compressed binary glTF for models; small custom binaries for grown trees (skeleton, twig placements, hang points, density volume).
- Textures: GPU-compressed (KTX2) where Phase 0 proves the transcoder works in software and on real cards, with WebP or PNG beside it as the fallback; colour in sRGB, data linear; a full set for film and High, a lighter set for Medium and Low.
- Baked light: HDR light maps per room and layer, stored in a compact HDR format that decodes on every target.
- Size cap: every committed file under `repo.maxFileMb` MB; every shipped file under `host.maxFileMb` MB; first load under `host.firstLoadMaxMb` MB (`kit/shared/PERPLEXITY-FACTS.md`, Hosting limits).

### Recipes

Every loaded asset has a committed text recipe in `assets-src/<part>/RECIPE.md` (files, tool and version, inputs, prompt or command, takes, why kept, date) sufficient to rebuild it. Assets made by a script in `pipeline/` name the script and its arguments.

## Third-party files

### Where to look

- Public domain and CC0 collections first: Poly Haven (materials, models, sky and backdrop images) and ambientCG (materials). Fonts: Satoshi and Boska as already used in the approved interface, served from the app, with their licence recorded; if their terms do not clearly allow this use, switch to a SIL Open Font License pair that matches and log it under "For Brandon to decide".
- Icons: Lucide (ISC licence), as in the approved interface.

### Rules

- Log every external file in `ASSETS.md` (file, URL, licence, credit, date) before use.
- Only public domain, CC0 or commercial-use licences for these deliverables. No ripped assets, uncleared paid packs, or real brands or logos. Inspect before shipping.

## What is committed

See `kit/shared/HOUSE-RULES.md`, Repos and Portfolio Live link.

| Committed | Not committed |
| --- | --- |
| Scripts, configs, recipes, prompts, sound records, scorecards, logs | Unkept takes, caches, checkpoints, render frames (`out/work/`) |
| Loaded assets (`public/assets/`, `public/fonts/`) under the cap | Large films and full clips (delivered in the chat and on the review page) |
| Working keys and sheets with manifests, kept stills | Web study photos (`references/cache/`), files over the cap |

Commit built binaries at unit and phase milestones, not while tuning.
