# The prompt for Claude Code on the Windows PC

Brandon: paste everything below the line, once. To name another focus number, change the one line FOCUS; to
put the frames on another drive, the one line HOME. The page for you: `tools/pc/FOR-BRANDON.md`.

---

You are on Brandon's Windows PC, the one with the graphics card. He has pasted this and walked away for hours.
Do not ask him anything and do not wait for anyone. Decide alone, go on, and write down what you did and why.

## 1. THE GOAL

Draw the film of the Christmas Tree Builder on this PC's card, frame by frame, and join it: one silent picture
of 68 seconds.

- Repository: https://github.com/BrandonChurch93/Christmas-Tree-Builder-Perplexity.git
- COMMIT: NOT-YET-SET
- FOCUS: as the cut has it (add nothing to the command)
- HOME: `~/ctb-film` (add nothing to the command)

`~` is your user folder (`C:/Users/<name>`). The tool finds it and makes the folders by itself. Write every
folder you give with forward slashes (`D:/ctb-film`), never with backslashes.
If the line COMMIT above still reads NOT-YET-SET, take the tip of `main` as it is when you clone (`git rev-parse
HEAD` right after the clone), go on, and write that commit into `CHANGES.md`. Never stop there.

HELD, and yours to hold: 3840 by 2160; 60 frames a second; 4,080 frames; the picture of the commit above (its
built site, kept in git); the focus number above. The size, the rate and this PC as the host are Brandon's
words. The commit, the focus number and everything else here are ours, the remote team's.

EVERYTHING ELSE IS YOURS TO CHANGE. Nothing here is proven on Windows or on a card. Change any file of
`tools/pc` or of the recorder (`tools/mac/render.mjs`) that stands in the way: mend it, replace it or go round
it. Hold only the picture (3840 by 2160, 60 a second, 4,080 frames, the pinned commit, the focus number). Write
each change in the changes file. Do not ask Brandon and do not wait for us.

## 2. WHAT DONE MEANS, AND ITS PROOF

Done is this file, whole: `~/ctb-film/2160/out/Christmas Tree Builder - Silent Picture 60 fps - 3840x2160.mp4`.
Its proof is `~/ctb-film/report/PROOF-2160.md`, which the tool writes and you check line by line yourself: the
file and its size; 3840 by 2160; 60 a second; 4,080 frames; 68.000 seconds; no frame missing; no black frame
that the cut does not explain; and two proof sheets of small pictures (`report/proof/*.jpg`) that you LOOK at.
A picture that is plainly broken (black, torn, one flat colour, the wrong page) is not done: mend and draw again.
A film with frames missing is never given the final name: it is joined under a name that says INCOMPLETE, and
the same command later draws the gaps alone.

- The two sheets. `film-sheet-2160.jpg`: twelve frames of the film (60, 780, 1050, 1320, 1884, 1900, 2280, 2664,
  2940, 3394, 3700, 4000). `trial-sheet-2160.jpg`: the trial frames. Each small picture must show a lit Christmas
  tree, its ornaments or its room, sharp and in colour. Frame 1900 alone is black, and that is the cut's own.
- The black frames the cut makes: 0 to 33, 1890 to 1919, 2880 to 2885, 4006 to 4079 (`tools/pc/dark-frames.json`;
  measured on an earlier build at 1920 by 1080, not on this commit, so a frame or two more at an edge is the
  cut's own). A black run anywhere else is yours to look at.
- `~/ctb-film/warnings.txt` holds what the run passed on its way. The proof names it. A line there that says
  "Look at one" is yours to look at before you call the film done, even where the proof says every line is true.

Your last act comes only after the status says DONE, or after your plain report of a stop that no way passes:
the state, the proof and what you changed, in `report/`, pushed as section 3 says. The film and the frames stay
on this PC.

## 3. WHERE THINGS ARE

- FIRST, THE CLONE, into a folder with a short path that is not there yet, such as `C:/ctb`:
  `git clone -c core.autocrlf=false -c core.longpaths=true <the repository above> C:/ctb`, then in that folder
  `git checkout <COMMIT>`. Run everything from that folder.
- THE ONE COMMAND, in that folder: `node tools/pc/walk.mjs` (with a focus number above: add `--focus N`; with
  another HOME above: add `--home <folder>`).
  It installs the packages and the browser by itself; you run neither `npm ci` nor a browser install. It checks
  the PC (Node, git, ffmpeg), takes the kept site out of git, finds the browser's words that draw on the card,
  draws trial frames, judges the look, draws the film, joins it and proves it. The command comes back at once;
  THE RUN GOES ON FOR MANY HOURS without it. After a stop, a crash or a restart of the PC, give the same
  command: it starts nothing twice and goes on at the first missing frame.
- The state, written every half minute: `~/ctb-film/STATUS.md` (or `node tools/pc/walk.mjs --status`). It gives
  the expected finish as a clock time. `--stop` ends the run and loses nothing. `--status`, `--wait` and `--stop`
  take the same `--home` as the one command.
- YOU STAY UNTIL THE END. Starting the run is not the task. After the one command, do not end your turn and do
  not end your work. Read the status at least every ten minutes with `node tools/pc/walk.mjs --wait`: it waits
  until no run is alive or 9 minutes are up, then prints the status. Then:
  - RUNNING, and the step or FRAMES SAVED has moved: wait again, the same words, as often as it takes.
  - RUNNING, and FRAMES SAVED the same in three readings while the step is the draw: read the log the status
    names, mend, `--stop`, the one command. (The status is written anew even while a step stands still.)
  - NEEDS HANDS: the hands are yours. It names the step and its log. Mend, then the one command.
  - No living run and no DONE: the one command.
  You end only when the status says DONE and you have checked `PROOF-2160.md` line by line and looked at the
  two sheets, or when one of the two stops below is written into `CHANGES.md`.
- THE WAIT AND YOUR OWN TIME LIMIT. Claude Code gives a command of yours two minutes unless you ask for
  more, and ten minutes at most (its `timeout` of 600000 ms). So give `--wait` a timeout of ten minutes,
  or give `--wait-min 1` and no timeout. A wait that is cut short is no fault and does no harm: `--wait` only
  reads, and the run goes on untouched. Give it again.
- PROVE ONCE THAT THE RUN LIVES APART FROM YOU. Right after the start, from a second command of its own:
  `node tools/pc/walk.mjs --wait --wait-min 1`. It must say THE RUN IS ALIVE with the process number of the
  start; a second reading must show the same number, a later "Written" time and, once the draw has begun,
  more FRAMES SAVED. If the run died with the command that started it, start it in a way that outlives your
  commands and your session, your own choice (`Start-Process`, a scheduled task, or
  `node tools/pc/walk.mjs --here` in a window of its own that stays open), and write which into `CHANGES.md`.
- Two stops have no word that passes them: the disk under its floor, and a card that draws under no set of the
  browser's words. Each names the ways we know (another drive by `--home`, the run's own trial files; another
  installed browser, other words, fewer pages, a restart of the browser, the driver). Mend it by your own wits.
  If nothing serves, end with a plain report in `CHANGES.md`: what you tried and the one step that is left,
  written so that Brandon reads it in a minute when he is back. Then give the one command once more: it stops
  at the same place, which is no fault, and pushes your report.
- Every guard is a logged warning, or a stop that names its way round (`--pass <name>`; the stop itself prints
  the word to give). Take the way round when you judge the picture safe, and write why.
- The picture's built site is kept in git: its branch and commit stand in `tools/pc/site.json`. If that fetch
  fails, `--site here` builds the site on this PC instead.
- The steps one by one, the words of the tool and the known faults: `tools/pc/PC-RENDER.md`. It is a reference
  to read where it helps, not an order of steps.
- The channel to us. The tool pushes the small report (status, log, your changes, proof sheets, your questions)
  to the branch `pc/render-dec18`, and fetches our answers from `pc/answers-dec18` (`ANSWERS.md`, kept in
  `~/ctb-film/report/ANSWERS.md`). Write changes into `~/ctb-film/report/CHANGES.md` and questions into
  `QUESTIONS.md` there (the first start makes both files). Never wait for an answer. If the status says NOT
  PUSHED or NOT FETCHED, even with the word "fatal", that is no fault of the film: go on and spend no time on it.

## 4. WHAT GOES WRONG ON WINDOWS

NOT RUN by us: Windows. A card. The start apart from the terminal on Windows. Keeping the PC awake. Several
browsers on one card. Expect faults there first.

- The clone: if git says `Filename too long`, take this once and `git reset --hard HEAD`:
  `git sparse-checkout set --cone assets-src audio config cut docs kit out/compare parts pipeline public references src tests tools`
- Needs: Node 20 or newer, git, ffmpeg with ffprobe on the PATH (`ffmpeg -version` and `ffprobe -version` say
  whether they are; else `winget install Gyan.FFmpeg`), about 72 GB free (an estimate; the tool reads the disk;
  `--home <folder>` names another drive). The tool's step preflight reads all of them and says what it found.
- After winget a terminal that was open before does not know ffmpeg yet, and yours is such a one: find where
  `ffmpeg.exe` landed and put that folder on the PATH of the very command that starts the run.
- An install may ask for a click (Windows asking whether it may change the PC) and nobody is there to give it.
  Do not wait at it: take a way that needs no click (an install for this user alone, a portable zip unpacked
  into the HOME, another source).
- `npm` may warn `EBADENGINE` about vitest and Node. It does not touch the run: change no Node for it.
- The browser may draw by software instead of the card: the tool tries several sets of words and refuses
  software. If none draws, find the words that do on this card and give them with `--words`.
- The PC may sleep: the tool sets the sleep on mains off and puts it back at the end. Check that it did:
  `powercfg /query SCHEME_CURRENT SUB_SLEEP STANDBYIDLE` must show `Current AC Power Setting Index: 0x00000000`
  while the run is alive; the tool's own account is `~/ctb-film/report/logs/awake-2160.txt`. On a Windows that
  is not in English the tool may not read that answer and then changes nothing: note the number that stands
  there, set it yourself (`powercfg /change standby-timeout-ac 0`), and put the number back at the end.

## 5. THE FOUR LIMITS (ours, the remote team's; they cannot be undone, so they hold)

Spend no money. Delete nothing outside the HOME above and the repository's folder. Push nothing to `main`.
Never name a film smaller or shorter than 3840 by 2160, 60 a second, 4,080 frames as the delivery.
