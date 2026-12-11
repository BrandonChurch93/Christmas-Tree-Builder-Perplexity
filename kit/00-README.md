# 00 · Read me first

For the Builder of Christmas Tree Builder, who has no memory of the planning. `AGENTS.md` holds the rules of work; this folder holds the project. Where the kit is silent, make the better call and log it.

## Reading order

1. `AGENTS.md`
2. This file
3. `kit/shared/`: `HOUSE-RULES.md`, `quality-bar.md`, `status.md`, `openers.md`, `closing-blocks.md`, `PERPLEXITY-FACTS.md`, copied at the commit in `sharedRules.commit`
4. `kit/01-BRIEF.md`: what is built, what Brandon receives at the end, and how the film plays, cuts and sounds
5. `kit/02-SUBJECT.md`: the tree, the lights, the ornaments, the trimmings, the rooms, the app and its screens, the units
6. `kit/03-METHOD.md` to `kit/09-QA-GAUNTLET.md`, in number order
7. `kit/PROGRESS.md`: your memory
8. `kit/addenda/`: every change made after the kit was written
9. The planning record in `references/drafts/`: `mock/` (the clickable interface the approved screens were captured from), `film-draft-02/` (the approved rough cut: shot list, cue list, the music brief that was never sent), `prompts/` (how every approved picture was asked for), `review-02-page-text.txt` (the words of the page Brandon approved)

`kit/10-KICKOFF.md` is for Brandon. You do not act on it.

## Which file wins

The first that covers the topic wins (`studio-workflow` README):

1. What Brandon says in the chat today.
2. `kit/shared/HOUSE-RULES.md`, then the rest of `kit/shared/`.
3. The kit: the newest addendum in `kit/addenda/` first, then the table below.
4. Anything an assistant came up with.

| Topic | The file that wins |
| --- | --- |
| Any number, id, name or file path | `config/showcase.json` |
| Rules of work: memory, waits, stops, statuses, git | `AGENTS.md` |
| What the film or the app shows, and in what order | `kit/01-BRIEF.md` |
| What a thing is, what it looks like, what moves | `kit/02-SUBJECT.md` |
| How a picture should look | The approved picture, then `kit/04-LOOK.md` |
| A point listed as settled in the config | The kit. On that point it beats the approved picture |
| How a part is made | `kit/03-METHOD.md` |
| Whether something passes; the quality clock | `kit/shared/quality-bar.md`, then `kit/07-QUALITY-BAR.md` |
| What happens in which phase | `kit/08-BUILD-ORDER.md` |
| A measurement of this workspace | Your own Phase 0 record |

- Words and an approved picture disagree: the picture wins.
- Two approved pictures disagree: for how the finished tree and the living room look, `S1e` wins; for close detail, the close-up wins (`M1` to `M5`, `T1c` to `T4c`); for the interface, the desktop screens `UI-D*` win on wording and the screen-size pictures win on layout at their size.
- An approved picture shows an option that the catalogue in the config does not list (an extra swatch, a different count): the catalogue wins, because the catalogue is what Brandon approved in words on the page. Log it once under "Decisions made by the Builder".

## Working protocol

1. Check stop condition 1 in `AGENTS.md`.
2. Fetch and merge. Read `kit/PROGRESS.md`, every addendum and `kit/shared/`. Post the opening status.
3. Work the current phase of `kit/08-BUILD-ORDER.md`: re-read its "Read first" files, do its steps, verify its gate with evidence.
4. At a gate: log, commit, push, deploy, post the status, and go on without waiting unless `AGENTS.md` says stop.

## Vocabulary

| Word | Meaning |
| --- | --- |
| Scene | One part of the film. In the app, one screen or one named unit (`kit/shared/quality-bar.md`) |
| Unit | A piece that gets its own quality rounds. The list is `units` in the config: look, trees, lights, ornaments, trimmings, rooms, interface, film |
| Part | One thing that can be built on its own, listed in `parts/PARTS.json` with the units that use it |
| Stand-in | A placeholder part. Never shipped |
| Fallback | A simpler finished technique for a part. `kit/03-METHOD.md` |
| Key | One approved picture, listed in `keys` in the config |
| Round | One pass of build, checks, scoring and fixes on one unit |
| Open item | Something still wrong when its loop ended. Logged and reported, never called a pass |
| Species | One of the four trees: Fraser Fir, Noble Fir, Blue Spruce, Aluminum 1965 |
| Twig | The smallest repeated piece of a tree: one short shoot with its needles. A tree is a few thousand twigs on a branch skeleton |
| Hang point | A place on a branch where an ornament can hang, with a direction and a clearance |
| Strand | One string of lights, a path wound around the tree with a bulb every few inches |
| Step | One of the eight tabs of the panel: Themes, Tree, Lights, Ornaments, Garland, Topper, Base, Room |
| Theme | A saved whole-tree state a visitor applies in one click |
| Design | The whole state of one decorated tree: everything a share link carries |
| Light layer | One baked set of room lighting (lamps, fire or stove, window, tree glow) that can be dimmed on its own |
| Lights out | The switch that turns the room lamps off so only the tree and the fire glow |
| Clean shot | A film shot with no interface on it |
| Interface shot | A film shot that shows the real panel being used |
