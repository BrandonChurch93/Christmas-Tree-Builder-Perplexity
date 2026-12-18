# The prompt for the agent on the Windows PC

Brandon: paste everything below the line, once. To name another focus number, change the one line FOCUS; to
put the frames on another drive, the one line HOME; to bound the time, the one line TIME. The page for you,
with what each focus number costs and what the line TIME does: `tools/pc/FOR-BRANDON.md`.

---

You are on Brandon's Windows PC, the one with the graphics card (an NVIDIA RTX 5080 by his word; nothing of
ours was ever drawn on it). He has pasted this and walked away for hours.
Do not ask him anything and do not wait for anyone. Decide alone, go on, and write down what you did and why.

## 1. THE GOAL

Draw the film of the Christmas Tree Builder on this PC's card, frame by frame, and join it: one silent picture
of 68 seconds.

- Repository: https://github.com/BrandonChurch93/Christmas-Tree-Builder-Perplexity.git
- COMMIT: 5d1025ebd62c573c1a18d10401b2787c6bec9e8d
- FOCUS: as the cut has it (add nothing to the command)
- HOME: `~/ctb-film` (add nothing to the command)
- TIME: however long it takes

`~` is your user folder (`C:/Users/<name>`). The tool finds it and makes the folders by itself. Write every
folder you give with forward slashes (`D:/ctb-film`), never with backslashes.
If the line COMMIT above still reads NOT-YET-SET, take the tip of `main` as it is when you clone (`git rev-parse
HEAD` right after the clone), go on, and write that commit into `CHANGES.md`. Never stop there.
YOUR FIRST ACT, before the clone: run `claude -v` and write the row it prints into `report/AGENT.txt` under the
folder of the line HOME (make the folders). The status carries it near its head, and says so if the version is
under 2.1.319, where the setting that keeps a refused command from waiting for Brandon is not in force. If
the command fails, write that in its place and go on.

THE LINE TIME is Brandon's alone. It is his leave to you beforehand, so that you never ask him about time.
- `TIME: however long it takes`, or no line TIME, or a line that is neither of the two forms here: you never
  stop, never start anew and never ask because of time. You draw on. (A line you could not read: say so in one
  sentence in `~/ctb-film/report/TIME.txt`; the status carries that file as it stands.)
- `TIME: N hours, then FOCUS x`: read the EXPECTED FINISH in `STATUS.md` AFTER the browsers' trial, just before
  the draw begins. (The finish given earlier, after the first trial frames, is for one browser and may be too
  long.) If it lies more than N hours after the run began, do this ONCE, the two commands whole:
  `node tools/pc/walk.mjs --stop` and then `node tools/pc/walk.mjs --focus x` (with your other words, such as
  `--home`). After `--stop` the status still names the old command, without `--focus x`: add it by hand.
  THE PRICE: the restart runs the step build and the whole trial a second time; how long that takes on this
  card is NOT KNOWN. Frames of the draw already begun are moved aside whole, never deleted. Before you do it,
  read in `STATUS.md` what the whole film takes at the focus 1, 0.5 and 0 by the same seconds a drawing; each
  is an ESTIMATE. The restart is made all the same, since x is Brandon's number.
  AFTER THAT ONE RESTART you draw on however long it takes, also where the new finish still lies past N hours.
  Write into `report/TIME.txt` both finishes, what you did, and, where it is so, that the finish lies past N
  hours and that you draw on by the line TIME. Write the same into `CHANGES.md`.
- Never a smaller size, a lower rate or a shorter film for time.

HELD, and yours to hold: 3840 by 2160; 60 frames a second; 4,080 frames; the picture of the commit above (its
built site, kept in git); the focus number above. The size, the rate and this PC as the host are Brandon's
words. The commit, the focus number and everything else here are ours, the remote team's.

EVERYTHING ELSE IS YOURS TO CHANGE. Nothing here is proven on Windows, and this tool was never run on a card
(section 4 says what was). Change any file of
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
  Frames 1884 and 1900 of the film sheet stand about the beat where the lamps go out (the cue is frame 1890). No
  software picture of ours stands beside them: look at both yourself. READ from the cut, never seen by us on a
  card: 1884 is the gold ball with the room mirrored in it, the lights surging; 1900 is black.

Your last act comes only after the status says DONE, or after your plain report of a stop that no way passes:
the state, the proof and what you changed, in `report/`, pushed as section 3 says. The film and the frames stay
on this PC.

## 3. WHERE THINGS ARE

- FIRST, THE CLONE, into a folder with a short path that is not there yet, such as `C:/ctb` (if it cannot be
  made there: `~/ctb`):
  `git clone -c core.autocrlf=false -c core.longpaths=true <the repository above> C:/ctb`, then in that folder
  `git checkout <COMMIT>`. Run everything from that folder.
  If a command or an edit in `C:/ctb` is refused, clone into `~/ctb`, which lies inside the folder you were
  started in; STATED by your tool's page: local file work inside that folder is allowed by default.
  If the folder is there from an earlier start of this very task, clone nothing: go into it, `git fetch origin`,
  `git checkout <COMMIT>`, and give the one command; it starts nothing twice.
  If `git` itself is missing: section 4 names two ways to it.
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
  - RUNNING, and FRAMES SAVED the same while the step is the draw: that alone is no fault. Each frame still
    missing has its own bound, up to 36 minutes at a third try and in the sweep (or your `--frame-min`), one
    after another; the tool ends a frame at its bound by itself and goes on. A `--stop` begins a frame's tries
    anew from the first, so a slow frame stopped again and again is never done. NEVER `--stop` before a
    frame's whole bound has run out. Only when FRAMES SAVED has stood for longer than the longest bound, and
    the log the status names shows nothing new in that time: read that log, mend, `--stop`, the one command.
    Not twice for the same frames: the second time give a longer bound (`--frame-min N`) or leave them to
    the sweep. (The status is written anew even while a step stands still.)
  - NEEDS HANDS, or DONE BUT INCOMPLETE: the hands are YOURS, not Brandon's. He walked away for hours and
    comes back to a finished film; nobody is asked. The status names the step, its log and the frames that
    are missing. Read which they are, raise a frame's bound or lighten the load (one browser by `--pages 1`,
    other words of the browser), then the one command: it draws the missing frames alone and joins anew.
    Go on until the film is whole. Only the four limits of section 5 bind you.
  - No living run and no DONE: the one command.
  You end only when the status says DONE and you have checked `PROOF-2160.md` line by line and looked at the
  two sheets, or when one of the two stops below is written into `CHANGES.md`.
- A FRAME'S BOUND IS YOURS TO CHANGE. The tool gives one frame 4 minutes at a pass's first try, 12 at the
  second, 36 at the third and in the sweep at the end. A frame that never ends costs 100 minutes in all;
  the draw goes on without it. `--frame-min N` beside the one command gives every try N minutes, for
  example `node tools/pc/walk.mjs --frame-min 60`. Each frame's seconds, and each frame that did not end
  within its bound, with its shot: `~/ctb-film/2160/log/frame-seconds.txt`. NOT RUN on a card.
- THE ESTIMATE. After the trial frames the status says the EXPECTED FINISH and what it rests on. It goes by
  the DRAWINGS still to come: a frame is drawn 32 to 256 times over, and three quarters of all drawings are
  the focus blur of the close shots (1,242 frames at 256). The seconds of one drawing are measured on this
  card and differ from shot to shot, so the finish can still move. After the first pass of the draw (120
  frames) the status says THE PACE once: the mean and the slowest frame, and the hours still to come. Each is
  an ESTIMATE. Write the lines as they stand into `CHANGES.md` for Brandon, ask him nothing, and do not end
  your turn for it: whether and how to go on (as it is, more browsers, a longer bound) is yours to decide. A
  restart for time alone is made only by the line TIME.
- THE WAIT AND YOUR OWN TIME LIMIT. Your tool gives a command of yours two minutes unless you ask for
  more, and ten minutes at most (its `timeout` of 600000 ms). So give `--wait` a timeout of ten minutes,
  or give `--wait-min 1` and no timeout. A wait that is cut short is no fault and does no harm: `--wait` only
  reads, and the run goes on untouched. Give it again.
- YOUR OWN CHECKER. STATED by your tool's page https://code.claude.com/docs/en/permission-modes, NOT RUN by
  us: in some of its modes your tool may refuse an action of yours. One refusal costs nothing. After three in
  a row it can ask Brandon and wait for his answer, and nobody is there: the run would have no hands left.
  (With the setting we advised him to start you with, it denies in place of asking, and ends your turn after
  20 refusals in a row.)
  So after ONE refused or blocked action, never give the same action again. Take another way at once: one
  plain command, or a script of the repository run by `node`. Among what that page says it refuses:
  `git reset --hard`, `git clean -fd`, `git restore .`, a forced push, a download run in the same line, and a
  removal with a star or of a folder at the top of a drive. Begin with none of them. Use no nested shell and no
  chain of `cd`. To remove, name one folder by its full path, inside the HOME or the repository's folder.
  Never use the tool that puts a question to the user. Write one line into `CHANGES.md`: what was refused,
  and the way you took.
  If the clone or the one command itself is refused and no other way passes, write ONE PLAIN LINE into the
  window, by itself:
  BRANDON: MY START WAS REFUSED BY MY CHECKER. CLOSE THIS WINDOW, OPEN A NEW ONE, TYPE THE SECOND FORM OF THE
  FOURTH ROW OF YOUR PAGE, AND PASTE AGAIN.
  Then go on trying; never wait for him.
- PROVE ONCE THAT THE RUN LIVES APART FROM YOU. Right after the start, from a second command of its own:
  `node tools/pc/walk.mjs --wait --wait-min 1`. It must say THE RUN IS ALIVE with the process number of the
  start; a second reading must show the same number, a later "Written" time and, once the draw has begun,
  more FRAMES SAVED. If the run died with the command that started it, start it in a way that outlives your
  commands and your session, your own choice (`Start-Process`, a scheduled task, or
  `node tools/pc/walk.mjs --here` in a window of its own that stays open), and write which into `CHANGES.md`.
  When that proof stands, write ONE PLAIN LINE into the window, by itself:
  BRANDON: THE RUN IS ALIVE AND GOES ON WITHOUT ME. YOU CAN WALK AWAY.
  It is a telling, not a question: go on at once, in the same turn.
- Two stops have no word that passes them: the disk under its floor, and a card that draws under no set of the
  browser's words. Each names the ways we know (another drive by `--home`, a lower floor by `--least-gb N`,
  the run's own trial files; another installed browser, other words, fewer pages, a restart of the browser,
  the driver). Mend it by your own wits.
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

NOT RUN by us: Windows. This tool on a card. The start apart from the terminal on Windows. Keeping the PC awake.
Several browsers on one card. Expect faults there first.
This tool (`tools/pc`) was never run on a card. The recorder under it drew older cuts of the film on a T4 card
on Linux at 1920 by 1080, on Dec 16 and 17. No frame of 3840 by 2160 was ever drawn by us on a card, and the
pinned cut on none.

- The clone: if git says `Filename too long`, clone anew beside it, without the pictures whose names are too
  long: `git clone --no-checkout -c core.autocrlf=false -c core.longpaths=true <the repository above> C:/ctb2`,
  then in that folder the line below, then `git checkout <COMMIT>`, and run everything from there. (No
  `git reset --hard HEAD` in the first folder: your checker may refuse that. The new clone discards nothing.
  Run by us on Linux with git 2.53.0, not on Windows.)
  `git sparse-checkout set --cone assets-src audio config cut docs kit out/compare parts pipeline public references src tests tools`
- Needs: Node 20 or newer, git, ffmpeg with ffprobe on the PATH (`ffmpeg -version` and `ffprobe -version` say
  whether they are; else `winget install --id Gyan.FFmpeg -e`), about 72 GB free (an estimate; the tool reads
  the disk; `--home <folder>` names another drive). The tool's step preflight reads all of them and says what
  it found.
- Git or Node missing, or Node too old: two ways, each the other's way round. `winget install --id Git.Git -e`
  (for Node `--id OpenJS.NodeJS.22 -e`): it may raise the Windows question that nobody can click and then
  hangs until your command's time is up; do not give it a second time. Or a portable copy, a zip from the
  project's own page unpacked under `~`: your checker may read that as a download that is run, and refuse
  it. If one way fails, take the other at once.
- Give every `winget install` these three words, so that it asks nothing:
  `--accept-source-agreements --accept-package-agreements --disable-interactivity` (READ on Microsoft's page
  for winget, not run by us).
- After winget a terminal that was open before does not know ffmpeg yet, and yours is such a one: find where
  `ffmpeg.exe` landed and put that folder on the PATH of the very command that starts the run. Look first
  under `~/AppData/Local/Microsoft/WinGet`, in `Links` and in `Packages` (a GUESS from winget's own notes).
  The same after any install, of git and of Node too (REASONED from Windows, NOT RUN): your session keeps its
  old PATH. Call the new program by its full path, or read the machine's and the user's PATH afresh.
- An install may ask for a click (Windows asking whether it may change the PC) and nobody is there to give it.
  Do not wait at it: take a way that needs no click (an install for this user alone, a portable zip unpacked
  into the HOME, another source).
- `npm` may warn `EBADENGINE` about vitest and Node. It does not touch the run: change no Node for it.
- NODE. The tool was built and run on Node 20.20.2 on Linux. Under Node 26 on Linux (26.15.1) it was run once,
  on Dec 18: its two test files passed whole, and one rehearsal at 960 by 540 with a stand-in page went from the
  first step to the proven film; nothing went otherwise than under Node 20. On Windows, under any Node: NOT RUN.
  Under a Node below 20 the tool stops with one line that says which Node it wants. If a step fails in a way
  that reads as Node's own (a warning made an error, a built-in
  that changed), the Node is yours to change without asking anyone: `winget install --id OpenJS.NodeJS.22 -e`,
  or `OpenJS.NodeJS.20`, or a portable zip unpacked into the HOME; then the one command again. Write it into
  `CHANGES.md`.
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
