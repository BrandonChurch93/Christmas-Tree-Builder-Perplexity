# Christmas Tree Builder: the film on the gaming PC. A REFERENCE

This file is a reference. It is not an order of steps and it gives no orders. The prompt (`tools/pc/PROMPT.md`)
says what is wanted; read here whatever helps. Written by the remote team on Dec 18, 2026.

HELD, and nothing else: 3840 by 2160; 60 frames a second; 4,080 frames; the picture of the pinned commit (its built
site, kept in git); the focus number of the prompt. The size, the rate and this PC as the host are Brandon's words.
The rest is ours, and all of it is yours to mend, replace or go round: every file of `tools/pc` and the recorder
(`tools/mac/render.mjs`). Write each change, with its reason, into `~/ctb-film/report/CHANGES.md`. Nobody is asked
and nothing waits.

NOT RUN by us, anywhere: Windows. This tool on a card. The start apart from the terminal on Windows. Keeping the
PC awake. Several browsers on one card. Every line of this file about those five is REASONED or READ, never
measured. The recorder under this tool drew older cuts of the film on a T4 card on Linux at 1920 by 1080, on Dec 16
and 17. No frame of 3840 by 2160 was ever drawn by us on a card, and the pinned cut on none.

## 1. The one command

```
node tools/pc/walk.mjs
```

With no word it draws 3840 by 2160 at 60 a second, focus as the cut has it, into `~/ctb-film`
(`C:\Users\<name>\ctb-film`). It starts the run apart from the terminal and comes back at once. Run again, it
starts nothing twice: a live run answers with its status; after a stop, a crash or a restart of the PC the same
command goes on at the first missing frame, and the trial is not drawn again at the same commit and focus.

| word | what it does |
|---|---|
| `--status` | prints `~/ctb-film/STATUS.md` |
| `--wait` | waits until no run is alive or 9 minutes are up (`--wait-min N`), then prints the status; starts and ends nothing |
| `--stop` | ends the run and puts the PC's sleep back; nothing is lost |
| `--here` | the run in this terminal, which must stay open (when the start apart fails) |
| `--again` | the trial steps once more, though they passed |
| `--focus N` | 0 to 1: the focus blur of the six close shots (1, 4, 6, 10, 15, 16); 1 or no word is the cut's own |
| `--home <folder>` | another folder than `~/ctb-film`; forward slashes (`--home D:/films`) |
| `--pages N` | N browsers at once, with no trial (1 forbids more than one) |
| `--pass <name>[,<name>]` | passes the named guard as a logged warning (section 4) |
| `--words "<flags>"` | the browser's added words, when you know which draw on this card |
| `--frame-min <N>` | gives one frame N minutes at every try of a pass, in place of 4, 12 and 36 (section 3, step 9) |
| `--site here` or `--site remote` | build the site on this PC, or take the kept site out of git (the run's first way) |
| `--software-pictures` | also draws the 18 look frames in software on this PC (54 minutes on our machine; for the report only) |
| `--recorder <file>` | another recorder than `tools/mac/render.mjs` (a mended copy); started by hand, the recorder wants `CTB_OUT` and `CTB_REC` set, else it writes under `/tmp/ctb`, which Windows has not) |
| `--least-gb N` | the free disk kept, in GB (10) |
| `--size 1080`, `--rate 30` | a smaller film; not what is wanted, of use for a trial of your own |

A rehearsal with no card: `node tools/pc/rehearse.mjs` sets one up (a stand-in page of 960 by 540, a copy of the
recorder that does not refuse software, a channel on the machine itself) and prints its one command. It shows how
the run behaves; it proves nothing of the picture, of Windows or of a card.

`node tools/pc/film.mjs <step> ...` runs one step alone in the terminal, with the same words; `film` runs them all
there. The steps: clear, awake, preflight, build, check, detail, look, pages, draw, join, proof, status, asleep.

## 2. What the run does

1. clear: ends browsers a killed run left behind (those with `ctb-film-pass` in their command line; no other).
2. awake: on Windows, reads the sleep on mains with `powercfg`, keeps the old value in a file, sets it to never.
3. preflight: Node 20 or newer, git, ffmpeg with libx264, ffprobe, the clone, the recorder's sum, the free disk.
4. build: `npm ci` unless `node_modules` was made from this `package-lock.json`; the browser's install
   (`npx playwright install chromium`); then THE SITE. First the kept site: the one branch named in
   `tools/pc/site.json` is fetched alone and shallow (`git fetch --depth 1 origin <branch>`) and its files are taken
   out of git byte for byte into `dist/`. They are held against `tools/pc/dist-sums.json`, file by file. If the
   kept site cannot be fetched, or is not the list's, the run builds the site on this PC by itself and holds that
   against the list; only when both differ does it stop (section 4, `site`).
5. check: finds the browser's added words under which the CARD draws (on Windows it tries `--use-angle=d3d11`,
   `--use-angle=gl`, then none) and draws 14 trial frames, each alone. The recorder refuses a software drawer.
6. detail: 7 close frames, each alone. For the eye; a failure here is a warning.
7. look: the look gate (section 5).
8. pages: a trial of 24 frames with 1, 2 and 3 browsers. More than one is chosen only if every frame is the same to
   the bit and the draw is at least a tenth faster. If the trial itself would take over 30 minutes it is not run,
   and one browser draws. Its expected length is said before it starts.
9. draw: 13 spans of the film, the even frames first and then the odd, each pass a fresh browser. Frames already
   saved are passed by. A pass that fails is drawn up to three times, the second and third with one browser; then
   it is noted and the draw goes on. One sweep at the end tries what is still missing once more. One frame is
   given 4 minutes at the first try, 12 at the second, 36 at the third and in the sweep; from the second try on
   a frame is tried once, in a fresh browser. Each frame's seconds stand in `log/frame-seconds.txt`.
10. join: ffmpeg makes the films. With a frame missing, the film is joined under a name that says INCOMPLETE and
    the count, the nearest drawn frame held in each gap. The same command later draws the gaps alone and joins
    under the final name.
11. proof: reads the joined film and writes `report/PROOF-<size>.md`, each line TRUE or FALSE, and two sheets.
12. asleep: puts the PC's sleep back. It runs at every end of the run, and at `--stop`.

THE TIME. `STATUS.md` gives the expected finish as a clock time of this PC. It is reckoned from the trial's seconds
a frame, and corrected after every pass by what the passes took. The join is added as an estimate of ours
(25 minutes at 2160). REASONED from a T4 card at 1920 by 1080 (the seconds a frame measured there shot by shot on
Dec 16 at the tier final, summed over the film: 6.9 hours; not one run by the clock): times 4 for the pixels, an
ESTIMATE (3 to 6), about 28 hours at 3840 by 2160 with one browser on such a card, 21 to 42. Brandon's card is an
RTX 5080 by his word; nothing of ours was ever drawn on it, and no hours are promised for it (FOR-BRANDON.md gives
one figure by a general benchmark, REASONED, not measured: about 7 and a half hours with one browser, 6 to 11 and a half).
THE FINISH GOES BY THE DRAWINGS TO COME: a frame is drawn 32 to 256 times over (`tools/pc/counts.json`, at the
focus 1, 0.5 and 0; held to the page's own rule by `tests/film-pc-counts.test.ts`), at the seconds of one drawing
measured on this card. Three quarters of all drawings are the focus blur of the close shots (1,242 frames at
256). Where a drawn frame took another count than the table, or the focus is none of the three, the status says
so and gives the cruder figure by frames. After the browsers' trial the status also gives the whole film at the
focus 1, 0.5 and 0 by the same seconds a drawing, each an ESTIMATE.

BY SHOT, at the focus 1 (counted on the pinned cut's page rule, `tools/pc/counts.json`; shares of drawings: the time
follows them roughly, not exactly):

| Shot | Frames | Drawings a frame | Drawings | Share of all |
| --- | ---: | ---: | ---: | ---: |
| S01 | 240 | 256 | 61,440 | 14.7% |
| S02 | 240 | 32 | 7,680 | 1.8% |
| S03 | 240 | 32 | 7,680 | 1.8% |
| S04 | 120 | 256 | 30,720 | 7.4% |
| S05 | 120 | 32 | 3,840 | 0.9% |
| S06 | 240 | 256 | 61,440 | 14.7% |
| S07 | 240 | 32 | 7,680 | 1.8% |
| S08 | 120 | 32 | 3,840 | 0.9% |
| S09 | 120 | 32 | 3,840 | 0.9% |
| S10 | 240 | 132 to 256 | 59,128 | 14.2% |
| S11 | 240 | 32 | 7,680 | 1.8% |
| S12 | 240 | 32 | 7,680 | 1.8% |
| S13 | 240 | 32 | 7,680 | 1.8% |
| S14 | 240 | 32 | 7,680 | 1.8% |
| S15 | 120 | 256 | 30,720 | 7.4% |
| S16 | 120 | 256 | 30,720 | 7.4% |
| S17 | 120 | 32 | 3,840 | 0.9% |
| S18 | 120 | 32 | 3,840 | 0.9% |
| S19 | 240 | 32 to 140 | 11,484 | 2.8% |
| S20 | 240 | 32 | 7,680 | 1.8% |
| S21 | 240 | 32 to 256 | 51,136 | 12.3% |
| all | 4,080 | 32 to 256 | 417,428 | 100% |

WHAT SHORTENS THE DRAW WITHOUT CHANGING THE PICTURE: several browsers at once (step 8, or `TOOL pages=N` in
ANSWERS.md, or `--pages N`), where the card has the memory for it. Nothing else of ours does. A lower focus number
draws faster and changes the picture: it is Brandon's alone, by the prompt's line FOCUS.

BLACK FRAMES. The cut is black in four places: frames 0 to 39, 1884 to 1925, 2874 to 2891 and 4000 to 4079
(`tools/pc/dark-frames.json`; MEASURED on an earlier film drawn on a card, with 6 frames of margin, not on the pinned
commit). A black frame there is right. A black frame elsewhere is drawn once more, alone: black again, it is kept
and a warning names it; not black, the second drawing takes its place. The proof reads the whole joined film and
names every black frame that neither the list nor the draw's record explains. A WARNING OF BLACK FRAMES (a line
`frames-black` in `warnings.txt`, with the words "Look at one") means: frames that are black, lie in none of the
four places and were black again when drawn alone. Open one: if the film should not be black there, the card's
drawing is wrong, and the frame is yours to draw again.
In the rehearsal alone, frames 3000 and 3001 are black on purpose (its stand-in page makes them so, to try this
warning): two such warnings there, of 3000 and of 3001, are right and say nothing of the film.

## 3. Where things lie

| what | where |
|---|---|
| the film | `~/ctb-film/2160/out/Christmas Tree Builder - Silent Picture 60 fps - 3840x2160.mp4` |
| beside it | `... 30 fps - 3840x2160.mp4` (the even frames, a whole film) and `... 60 fps Share - 3840x2160.mp4` (smaller) |
| the frames | `~/ctb-film/2160/frames/f00000.png` to `f04079.png` (about 15 MB each, an ESTIMATE: 60 GB) |
| trial frames | `~/ctb-film/2160/check/` (each drawn alone; none goes into the film) |
| the state | `~/ctb-film/STATUS.md`, written every half minute; `~/ctb-film/2160/status.json` |
| warnings | `~/ctb-film/warnings.txt`, one line each |
| the report | `~/ctb-film/report/`: `logs/` (one file a step, `walk.txt` for the run), `state.json`, `REPORT.md`, `PROOF-2160.md`, `proof/` (two sheets under 3 MB), `look/` (the gate's pictures), `trial-2160/` |
| yours | `~/ctb-film/report/CHANGES.md` (what you changed and why), `QUESTIONS.md`, `notes/` |
| ours | `~/ctb-film/report/ANSWERS.md`, a copy of the answers branch |
| broken frames | `~/ctb-film/2160/broken/` (moved there, never deleted) |

Needs: about 72 GB free at 2160 (frames 60 GB, films 2 GB, 10 GB kept free); the tool reads the disk and says. The
clone is about 0.7 GB; `node_modules` and the browser about 1 GB more. Keep `--home` on an NTFS disk.

THE CHANNEL. The run pushes the small report (status, logs, your changes and questions, the proof and its sheets;
no frame and no film) to the branch `pc/render-dec18`, which it makes itself: after the build, after the trial, at
each stop of the draw, each hour and at the end. At each push it fetches `ANSWERS.md` from the root of the branch
`pc/answers-dec18`. One line of that file is read by the tool itself: `TOOL pages=N` alone on a line (N from 1 to
6) sets the browsers at once from the next pass on. The rest is for you to read. It never waits for an answer; if
it cannot push or fetch, STATUS.md says so and the run goes on. The repository is public: put no token, password
or private path into the report. The film and the frames stay on this PC.

## 4. The guards

No guard waits for a person. In the walk-away run a guard is a logged warning and the run goes on; in a step run
alone it is a stop that names its word, `--pass <name>`. Pass one when you judge the picture safe, and write why.

| name | what it found | what it risks |
|---|---|---|
| `changed-files` | tracked files are changed on this PC | a changed file of `src/` changes the picture; of `tools/pc`, nothing |
| `autocrlf` | the clone converts line endings | a site built here will not be the list's; the kept site is not touched |
| `recorder` | the recorder is not the pinned commit's file | yours to change; say in CHANGES.md what the change does to a frame |
| `site-kept` | the kept site could not be fetched | the site is built here and held against the list |
| `site-list` | no list of sums is in the commit | the kept site is taken as it is |
| `check` | fewer than 14 trial frames, or lost contexts | the draw retries each pass three times anyway |
| `detail` | a close frame was not drawn | for the eye alone |
| `look` | rows of the look gate under a floor | section 5 |
| `look-software` | no software picture on this PC | nothing; the gate stands on the remote pictures |
| `build-not-passed`, `check-not-passed`, `look-not-passed` | a trial step has not passed here | the draw goes without that knowledge |
| `build-head`, `check-head`, `look-head` | a trial step passed at another commit | the same |
| `trial-focus` | the trial was drawn at another focus | the same |
| `head` | git names no commit | frames are tied to the site's key alone |
| `old-frames` | frames of another picture lie in the folder | they are MOVED aside into `~/ctb-film/2160/aside-*` (nothing is deleted) and the film is drawn anew; the folder keeps its disk, up to 60 GB, until you remove it |

TWO STOPS THE RUN DOES NOT PASS BY ITSELF, both about the picture:

- `site`: neither the kept site nor a site built here is the list's. The stop names what you may do alone: the
  other way; a newer site branch (`git fetch origin`, then `tools/pc/site.json` of the commit you were given); read
  the file of names that differ, mend what you can explain, or take the sums anew
  (`node tools/pc/film.mjs sums --write tools/pc/dist-sums.json`) and write which names differed and why; or go on
  with `--pass site`, and the report then says the film is not proven to be the pinned commit's picture.
- `look-broken`: the card's picture is plainly broken (section 5). The run tries the browser's next set of words
  by itself, up to all of them; then it is yours: other words (`--words`), the browser, the driver. `--pass
  look-broken` goes on, if you have looked and the picture is whole.

Other stops say that a thing is missing or broken (Node, git, ffmpeg, the network, the clone, a full disk, no word
under which the card draws) and name the mend. Two have no word that passes them, and each names the ways known:

- a disk under the floor: another drive with `--home` (what is drawn may be moved there whole); the run's own
  files it needs no longer (`check` and `pages` once those steps and the look gate have passed, `broken`, `again`,
  any `aside-*`); a lower floor with `--least-gb N` where the rest fits. Nothing outside `~/ctb-film` and the
  repository's folder is deleted to make room.
- a card that draws under no set of words: other words (`--words`); another installed browser (a copy of the
  recorder whose line `chromium.launch` says `channel: 'chrome'` or `'msedge'`, named with `--recorder`); fewer
  pages (`--pages 1`); a restart of the browser; the driver, Windows' graphics setting, a remote-desktop session.

Neither waits for a person. If no way serves, the run ends, and `CHANGES.md` says what was tried and the one step
that is left, in words read in a minute.

If `STATUS.md` says NEEDS HANDS, the run has ended and names the step and its log. The hands are yours.

## 5. The look gate, and what it does not cover

The film's 18 pinned frames (`cut/pins.json`) are drawn by the card at the preview tier, 960 by 540, and set beside
the same frames drawn by us in software (`tools/pc/look/`, 18 pictures with their sums). For each row the tool
writes the whole picture's dB, the worst square's dB and where it lies, and four pictures into `report/look/`.

- Floors: 30 dB whole, 20 dB in the worst square. They are a guide STATED by us; no card was ever measured
  against them. A row under a floor is a warning (`look`), not a stop.
- PLAINLY BROKEN: a row not drawn, black where ours is not, or under 15 dB as a whole (also STATED, not
  measured). That is the stop `look-broken` above.
- The judgement is yours. Open the pairs: the tree, the room, the lights and the ornaments all there and in the
  same place; no black, white or magenta patch; nothing missing or doubled; the colours agree. Grain and soft edges
  may differ a little between a card and software.
- `--own-picture <row>[,<row>]` sets a named row beside this PC's own software picture instead, under the same
  floors. It is another reference, not a skipped check. Yours to use; write why.

WHAT A PASSED GATE DOES NOT SAY. The 18 rows are drawn with their own words (none, or `all`). No row is drawn with
`nearneedle`, `quietbud`, `twigbrown` or `farfresh`, which the film itself is drawn with
(`look=all,nearneedle,quietbud,twigbrown,farfresh`). A passed gate says nothing of those four. The 21 trial frames
(14 of the check, 7 of detail) ARE drawn with the film's words, at the film's size: judge those by eye.

The trial frames, each drawn alone into `~/ctb-film/2160/check/` (on the grid of 60): 60, 120, 1050, 1140, 1830,
1832, 2924, 2940, 3014, 3016, 4000, 4002 (close shots), 2664, 2666 (wide); and 780, 1198 (the red ball's gold cap
at its closest), 1884 (into the gold ball, the closest glass), 2280, 2684, 2850 (the lamps of the light show),
3394. Look for: needles sharp, not crawling into dots; glass clean, no banding and no blocks; hooks, caps and wire
whole; lamps round with a smooth glow; no stair-steps on edges; no square blocks in the soft background.

KNOWN ON DEC 17, and not looked at by us on a card: at 3840 by 2160 the metal cap of the red ball (frame 1198) and
of the gold ball (frame 1884) stood in rounded blocks of about 8 pixels in software. Whether the pinned commit
still shows them on a card is NOT KNOWN. They do not hold the draw, unless Brandon says otherwise: whether a known
fault holds the long draw is his alone, and with no word from him it draws as it stands. He is not there to give
one: draw on and ask nobody. That is no judgement of ours that they are good. Write what you see in frames 1198 and 1884 at 100 percent into `report/notes/`, so that
we read it.

## 6. Windows: what is known to go wrong

- THE CLONE. `git clone -c core.autocrlf=false -c core.longpaths=true <address>`, then `git checkout <commit>`.
  Some pictures in `out/status` have names over Windows' 260 letters; git writes them only with `core.longpaths`.
  If git still says `Filename too long` (git 2.35 or newer is needed for this line), leave those pictures out; no
  step opens one. Clone anew into a second folder with `git clone --no-checkout` and the same two `-c` words,
  and give there: `git sparse-checkout set --cone assets-src audio config cut docs kit out/compare parts pipeline public references src tests tools`
  then `git checkout <commit>`. Preflight then says in one line that the checkout is sparse; it is no stop.
  (Run by us on Linux with git 2.53.0, not on Windows. No `git reset --hard` in the first folder: Claude Code's
  own checker may refuse it, STATED by its page on permission modes, NOT RUN by us.)
- THE SHELL. Git Bash turns a word that begins with a slash into a Windows path, and loses an unquoted backslash;
  PowerShell lets a backslash before a closing quote eat the words after it. So: forward slashes in `--home`.
- STARTING PROGRAMS. Node cannot start `.cmd` files such as `node_modules/.bin/tsc` without a shell. The tool
  runs tsc and vite by node itself, and `npm` and `npx` through the shell. If a start fails with `EINVAL` or
  `ENOENT`, that is the place.
- THE START APART FROM THE TERMINAL. The run is started detached and hidden. If no `~/ctb-film/run.json` appears
  within 10 seconds the tool says so: use `--here` in a terminal that stays open, or `Start-Process`, or a
  scheduled task. If your own session ends its children, the run must not be one of them.
- A RUN ENDED FROM OUTSIDE (the terminal closed, Task Manager). Its recorder and browser may draw on to the end of
  their span. The step clear ends them at the next start; it finds them by `ctb-film-pass` in the command line.
- THE PC'S SLEEP. Read and set by `powercfg`. A Windows in another language than English may not be read: the
  tool says so and changes nothing; then keep the PC awake your own way and say how in CHANGES.md. Lines in
  capitals (`COULD NOT BE SET TO NEVER`, `COULD NOT BE PUT BACK`) say the PC did not take the setting.
- THE CARD. The browser may fall back to a software drawer (SwiftShader, llvmpipe, the Microsoft Basic Render
  Driver); the recorder refuses those. On a PC with two cards the browser may take the weak one: the Windows
  setting "Graphics, high performance" for the browser's program, or other words by `--words`.
- THE NETWORK. A build on this PC fetches six font files from cdn.fontshare.com; `npm ci` and the browser's
  install need it too. The kept site needs git alone.
- A VIRUS SCANNER reading each frame as it is saved slows the draw: the seconds a frame of the trial tell.
- A DISK without hard links (exFAT, FAT32): the 30 a second film is then made from copies, about 30 GB more.
- A picture of `~/ctb-film` open in a viewer while the trial runs again: the folder cannot be cleared (`EBUSY`).
- Ctrl+C: the tool stops when a child ends with the code 0xC000013A; whether Node reports just that is unread.
- A WARNING WRITTEN TWICE (any system, seen on Linux). One warning may stand twice in `~/ctb-film/warnings.txt`,
  word for word. It is one warning, and the proof counts it once. Why it is written twice is not known.

## 7. What is measured, and where

MEASURED on Linux, in software, with a stand-in page (a flat picture that names its frame, 960 by 540): the one
command from its first step to the proven film; killed with -9 in the middle of the draw and taken up by the same
command at the first missing frame; a black frame on the cut's list kept, one on no list drawn again; the browsers'
trial; `TOOL pages=N` obeyed; the channel pushed to a repository on that machine. That proves the run's conduct. It
does not prove the picture, a card or Windows.

MEASURED by tests without a browser (`node --test tools/pc/guards.test.mjs tools/pc/walk.test.mjs`): each guard and
its word; the kept site taken out byte for byte and held against the list; the draw's passes, retries and the
frames' record; the run's order of steps, its ends, the start apart from the terminal on Linux, `--stop`, a remote
that cannot be reached. The tests are not run on Windows.

MEASURED on a T4 card on Linux, by the recorder under an earlier tool: frames of every kind of shot at 1920 by
1080 (their seconds summed over the film: 6.9 hours; 3.8 MB a frame). No frame of 3840 by 2160 from a card is
known to us.

NOT KNOWN: which words let this card draw; the seconds a frame; a frame's size at 3840 by 2160; whether a card's
picture sits over the gate's floors beside a software picture; whether a site built on Windows is the list's;
everything in section 6.
