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
- FOCUS: as the cut has it (no word)
- HOME: `~/ctb-film` (no word)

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
the same command later draws the gaps alone. Your last act: the state, the proof and what you changed, in
`report/`, pushed as section 3 says. The film and the frames stay on this PC.

## 3. WHERE THINGS ARE

- THE ONE COMMAND, in the repository's folder: `node tools/pc/walk.mjs` (with a focus number above: add `--focus N`;
  with another HOME above: add `--home <folder>`, forward slashes).
  It starts the run apart from your terminal and comes back at once. It checks the PC, takes the kept site out
  of git, finds the browser's words that draw on the card, draws trial frames, judges the look, draws the film,
  joins it and proves it. Run it again whenever you like: it starts nothing twice, and after a stop, a crash or
  a restart of the PC it goes on at the first missing frame.
- The state, written every half minute: `~/ctb-film/STATUS.md` (or `node tools/pc/walk.mjs --status`). It gives
  the expected finish as a clock time. `--stop` ends the run and loses nothing.
- STAY AT THE RUN. The one command comes back at once; the run then goes on for many hours, and a stop in any
  hour needs your hands. Stay at the run until the film is proven or your plain report is written, and never end
  your work before. Look at the status at least every ten minutes: `node tools/pc/walk.mjs --wait` waits until
  no run is alive or 9 minutes are up, then prints the status (`--wait-min N` for a shorter wait, where your
  shell ends a command sooner). Then wait again.
- If STATUS.md says NEEDS HANDS, the hands are yours: it names the step and its log. Mend, then the one command.
- Two stops have no word that passes them: the disk under its floor, and a card that draws under no set of the
  browser's words. Each names the ways we know (another drive by `--home`, the run's own trial files; another
  installed browser, other words, fewer pages, a restart of the browser, the driver). Mend it by your own wits.
  If nothing serves, end with a plain report in `CHANGES.md`: what you tried and the one step that is left,
  written so that Brandon reads it in a minute when he is back.
- Every guard is a logged warning, or a stop that names its way round (`--pass <name>`). Take the way round
  when you judge the picture safe, and write why.
- The steps one by one, the words of the tool and the known faults: `tools/pc/PC-RENDER.md`. It is a reference
  to read where it helps, not an order of steps.
- The channel to us. The tool pushes the small report (status, log, your changes, proof sheets, your questions)
  to the branch `pc/render-dec18`, and fetches our answers from `pc/answers-dec18` (`ANSWERS.md`, kept in
  `~/ctb-film/report/ANSWERS.md`). Write changes into `~/ctb-film/report/CHANGES.md` and questions into
  `QUESTIONS.md` there. Never wait for an answer. If it cannot push, go on.

## 4. WHAT GOES WRONG ON WINDOWS

NOT RUN by us: Windows. A card. The start apart from the terminal on Windows. Keeping the PC awake. Several
browsers on one card. Expect faults there first.

- The clone: `git clone -c core.autocrlf=false -c core.longpaths=true`, then `git checkout` the commit. If git
  says `Filename too long`, take this once and `git reset --hard HEAD`:
  `git sparse-checkout set --cone assets-src audio config cut docs kit out/compare parts pipeline public references src tests tools`
- Needs: Node 20 or newer, git, ffmpeg with ffprobe on the PATH (`winget install Gyan.FFmpeg`, then a new
  terminal), about 72 GB free (an estimate; the tool reads the disk; `--home <folder>` names another drive).
- If the run does not start apart from the terminal: `node tools/pc/walk.mjs --here` in a terminal that stays
  open, or start it your own way so that it outlives your session.
- The browser may draw by software instead of the card: the tool tries several sets of words and refuses
  software. If none draws, find the words that do on this card and give them with `--words`.
- The PC may sleep: the tool sets the sleep on mains off and puts it back at the end. Check that it did.

## 5. THE FOUR LIMITS (ours, the remote team's; they cannot be undone, so they hold)

Spend no money. Delete nothing outside `~/ctb-film` and the repository's folder. Push nothing to `main`. Never
name a film smaller or shorter than 3840 by 2160, 60 a second, 4,080 frames as the delivery.
