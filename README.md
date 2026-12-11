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

- Live preview: not deployed yet
- Public review page: made at the end

## Commands

```
npm run refs     check the approved pictures against their manifest
npm run clock    the quality clock
npm run sizes    no committed file over the cap
```

More are added as the build reaches them (`kit/05-ARCHITECTURE.md`, The helper commands).

## Credits

Built with Perplexity Computer. Third-party files and their licences are listed in `ASSETS.md`.
