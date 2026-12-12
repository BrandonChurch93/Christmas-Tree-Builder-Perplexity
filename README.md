# Christmas Tree Builder

An interactive Christmas tree decorator that runs in a web browser, and the showcase film made from the same scene. The page calls itself "Decorate Your Tree".

Choose one of four trees, string the lights, hang ornaments on real branches, add a garland, a topper and a base, pick one of three rooms, turn the lights out and take a photo.

Status: in build. Phase and progress are in `kit/PROGRESS.md`.

## Where things are

| Path | What it is |
| --- | --- |
| `AGENTS.md` | The Builder's rules of work |
| `kit/` | The master plan: brief, subject, method, look, architecture, assets, quality bar, build order, QA |
| `kit/PROGRESS.md` | The build's memory: phases, decisions, records |
| `config/showcase.json` | Every number, id, name and path |
| `references/approved/` | The 85 approved reference pictures, pinned by hash |
| `references/drafts/` | The planning record: interface mock, film rough draft, prompts |
| `cut/` | The film's shot list and cue list |
| `tools/` | Helper commands |

## Addresses

- Live preview: https://www.perplexity.ai/computer/a/christmas-tree-builder-VNt8RHxHR6qYhUdR640vKA (private to Brandon until he shares it; today it shows the Phase 0 test scene, a stand-in)
- Public review page: made at the end

## Commands

```
npm run refs          check the approved pictures against their manifest
npm run clock         the quality clock
npm run sizes         no committed file over the cap
npm run check:config  validate config/showcase.json
npm test              unit tests
npm run build         type check, then the static site into dist/
npm run still         draw one frame in capture mode (format, tier, frame or time, camera)
npm run caps          what the graphics layer of this machine supports
npm run budget        seconds per frame at each tier and format, and a whole film
npm run determinism   the same frame gives the same pixels, fresh or after another frame
npm run hostcheck     the built site against the host's size limits
npm run look          a counted tuning still for one part
```

Page modes: `?mode=live` (default), `?mode=capture` (frames drawn on request through `window.__CTB`), `?mode=probe` (frame rate as copyable text), with `?level=high|medium|low`.

Review addresses of the interface, both in the shipped page and neither changing a design: `?loader=62` holds the preloader at that share, so it can be pictured beside the approved one; `?busy=species:noble:40` holds one card as loading at 40 per cent, so the loading state can be pictured (`node tools/ui-check.mjs --busy`).

More are added as the build reaches them (`kit/05-ARCHITECTURE.md`, The helper commands).

## Credits

Built with Perplexity Computer. Third-party files and their licences are listed in `ASSETS.md`.
