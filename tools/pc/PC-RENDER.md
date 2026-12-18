# Christmas Tree Builder: render the film on the gaming PC

> READ THIS FIRST (Dec 18, 2026). This file is a REFERENCE now, not an order of steps. The prompt
> (`tools/pc/PROMPT.md`) rules. THE ONE COMMAND is `node tools/pc/walk.mjs`: it runs every step below by itself,
> apart from the terminal, and goes on at the first missing frame when it is run again. Where this file still
> says STOP, report, ask Brandon, Brandon's go, or choose nothing yourself, those are the words of the handoff of
> Dec 17 and hold no longer: decide alone, go on, and write what you did and why into
> `~/ctb-film/report/CHANGES.md`. Held is the picture alone: 3840 by 2160, 60 a second, 4,080 frames, the pinned
> commit's built site, the focus number.
>
> THE KEPT SITE. The built site lies in git on one branch of its own, named with its commit in
> `tools/pc/site.json`. The tool fetches that ONE branch alone and shallow (`git fetch --depth 1 origin <branch>`),
> so the PC does not pull every older site. A clone need not hold any other site branch.

You are an agent (Claude Code) on Brandon's Windows PC, the one with a graphics card. This file is all you need. One
tool beside it, `tools/pc/film.mjs`, runs every step, logs it and writes a report. Run the commands as they stand, in
order. Where a step says STOP, stop and report (section 9).

Three marks stand in the commands. Brandon's two pasted lines give their values; if one is not given, ask him, and
choose none yourself.

- `COMMIT`: the commit to draw (a hash of 40 letters).
- `SIZE`: `2160` (3840 by 2160) or `1080` (1920 by 1080).
- `RATE`: `60` or `30` frames a second.
- `FOCUS`: ONLY when Brandon's pasted text gives one. A number from 0 to 1 for the focus blur of the six close shots
  (shots 1, 4, 6, 10, 15 and 16): `1` as it stands, `0.5` half of it, `0` none. When the text gives none, add nothing
  to any command and pass this by. When it gives one, add `--focus FOCUS` to EVERY command of this file that names
  `--size` (ready, render, and any step run alone), the same number each time. NOT RUN with the real recorder, on a
  card, on Windows or at 3840 by 2160: only with a stand-in recorder (section 10).

Every line of this file that speaks of Windows is UNKNOWN: nothing here has run on Windows. What was MEASURED on Linux
is named in section 10.

## 1. What you are making

A silent picture of the film, 68 seconds: 4,080 frames at 60 a second (2,040 at 30), drawn frame by frame by the
graphics card and joined by ffmpeg. No sound: sound stays off until Brandon approves the first take.

- `Christmas Tree Builder - Silent Picture 30 fps - <size>.mp4`: the even frames, made first. A whole film on its own.
- `Christmas Tree Builder - Silent Picture 60 fps - <size>.mp4` and `... 60 fps Share - <size>.mp4`: at RATE 60 alone.
- `report/REPORT.md` with every step's log, the trial frames and the look gate's pictures.

All of it lies in the folder `ctb-film` in the user's own folder (`C:\Users\<name>\ctb-film`); `--home <folder>` on
every command names another, on another disk. Preflight prints the folder it will use, and the tool prints the
whole path of every file it names: take a path from there, never from a variable of the shell.

Claude Code on Windows types a line in Git Bash or in PowerShell (its own pages; which of the two is not known
here). So every line of this file is written to be the same in both, and yours must be:
- no word that begins with a slash (Git Bash turns it into a Windows path);
- a folder for `--home` with forward slashes (`--home D:/films`, `--home "D:/my films"`), or in double quotes with
  NO backslash at its end (`--home "D:\my films"`). An unquoted backslash is lost in Git Bash; a backslash before
  the closing quote eats the words after it in PowerShell. The tool stops at both marks and says so.
(REASONED from those pages and Node's; not run in Git Bash or PowerShell.)

Two steps, with Brandon between them.

- Step 1 draws no film: set up once (section 3), `ready` (section 4), your judgement and his (section 5). STOP there.
- Step 2 is the long draw: `render` (section 6), look (section 7), publish (section 8). It begins only when Brandon
  says go. You start no long draw on your own judgement.

Nothing leaves the PC without Brandon's yes: not the report, not a frame, not a film.

## 2. Rules

- Edit nothing of the app: not `src/`, `public/`, `config/`, `cut/`, `tests/`, `tools/` outside `tools/pc/`, and never
  `tools/mac/render.mjs` (the recorder; the tool checks its sum and refuses a changed one). If a picture is wrong,
  stop and report; it is mended at the source.
- You may mend `tools/pc/film.mjs`, and only for a Windows path, quoting or shell fault. Never change a floor, a
  frame number, a word of the film or the order of steps; never skip a step or remove a check. Write each mend, with
  its reason and the lines changed, into `report\NOTES.md` in the film's folder; the report takes that file in.
- Never commit to `main` and never push to it. Only the step `send` pushes, and only the report, to the branch
  `pc-render`; it and `publish` run only with Brandon's yes. The repository is public: what goes to that branch
  anyone can read.
- Print, log or write no token or password. Do not run `gh auth status`.
- End no program but the tool's own browser. If another render or a game runs, say so in the report and wait.
- Keep the whole text of every error. Stop and report rather than work round a fault.
- Ask Brandon only for a password, a sign-in, a system prompt, a mark that was not given, the one question of
  section 5 (may the report go), his go for section 6, and his yes for section 8.

## 3. Set up (once)

Needs: Node 20 or newer, git, and ffmpeg with ffprobe and the libx264 encoder on the PATH
(`winget install Gyan.FFmpeg`, then open a new terminal). `gh`, signed in to an account that may push to the
repository, is needed for sending alone (sections 5 and 8).
Free disk, read by the tool before anything is drawn (frames are kept until the film is approved):

| SIZE and RATE | frames | a frame | frames in all | needed with films and 10 GB kept free |
|---|---|---|---|---|
| 1080 at 60 | 4,080 | 3.8 MB, MEASURED on a T4 card's frames | 15 GB | 28 GB |
| 1080 at 30 | 2,040 | 3.8 MB | 8 GB | 20 GB |
| 2160 at 60 | 4,080 | 15 MB, an ESTIMATE (10 to 16) | 60 GB | 72 GB |
| 2160 at 30 | 2,040 | 15 MB, an ESTIMATE | 30 GB | 42 GB |

Both sizes at 60 on one disk: 75 GB of frames, 87 GB needed. The check measures a frame's size at SIZE on its trial
frames and prints the film's by it. The clone is about 0.7 GB, `node_modules` and the browser about 1 GB more.

Clone with no conversion of line endings (the built site is compared file by file) and with long paths on (some
pictures in `out/` have names over Windows' 260 letters; Git for Windows writes them only with `core.longpaths`):

```
git clone -c core.autocrlf=false -c core.longpaths=true https://github.com/BrandonChurch93/Christmas-Tree-Builder-Perplexity.git
cd Christmas-Tree-Builder-Perplexity
git checkout COMMIT
```

If the folder is already there from an earlier trial, do not clone again. In it: `git config core.longpaths true`,
then `git ls-files`. Only if that prints no line at all (the mark of a clone whose checkout failed, on Windows with
the words `Filename too long`): `git reset --hard HEAD`, once. In every other folder reset nothing. Then
`git fetch origin`, `git checkout COMMIT`, and `git status` must name no changed tracked file; one that is named is
a STOP shown to Brandon. A trial at an earlier commit does not count: run `ready` again. (Not run on Windows.)

THE FALLBACK, only if `Filename too long` is still said with `core.longpaths` on: a checkout that leaves
`out/status` out (607 status pictures, the only names over 70 letters; no step of this tool opens one). It needs
git 2.35 or newer (`git --version`; the line is in Git's own page from 2.35.0 on). Every other tracked folder is
named in the line, so nothing else is left out. A new clone:

```
git clone --no-checkout -c core.autocrlf=false -c core.longpaths=true https://github.com/BrandonChurch93/Christmas-Tree-Builder-Perplexity.git
cd Christmas-Tree-Builder-Perplexity
git sparse-checkout set --cone assets-src audio config cut docs kit out/compare parts pipeline public references src tests tools
git checkout COMMIT
```

A folder that is there, its checkout failed: in it, `git config core.longpaths true`, then
`git sparse-checkout set --cone assets-src audio config cut docs kit out/compare parts pipeline public references src tests tools`,
then `git ls-files`; only if that prints no line at all, `git reset --hard HEAD`, once. Then `git fetch origin`,
`git checkout COMMIT`, and `git status` must name no changed tracked file. Preflight then says in one line that the
checkout is sparse and how many files it leaves out; it is no stop. Say in your report that you took the fallback.
(Tried on Linux with git 2.53: a new clone by these lines, and a stand-in for the failed checkout. NOT RUN in Git
Bash or PowerShell.)

Everything below is run in that folder. `npm ci` and the browser's install are done by the tool's step `build`.

The look gate's frames drawn remotely come with the clone: 18 pictures, 960 by 540, 14 MB in all, in
`tools/pc/look/`, with their sums in `tools/pc/look/look-sums.json`. The tool reads them from there and checks each
by its sum. Nothing is fetched from anywhere else. (`--look-from <folder>` names another folder, if one is given.)

## 4. Ready: the machine, the build, the trial, the look (draws no film)

```
node tools/pc/film.mjs ready --size SIZE --rate RATE
```

With a `FOCUS` in the pasted text: the same line with `--focus FOCUS` at its end. The check, the close frames and the
block then each say one line that begins `focus`, with the number and the most focus blur each of the six shots is
drawn with; that line goes to Brandon with the block. A `ready` that passed at another commit or with another number
does not count: it runs again.

THE ONE PROOF ON THIS PC THAT THE NUMBER REACHED THE PAGE (only at a FOCUS below 1; the tool does not make this check,
you do). REASONED from the code (`src/capture/api.ts`, `src/film/lens.ts`), not measured on a card. In the block,
under `seconds a frame at the final tier`, each row ends with two numbers in brackets: the samples its two trial
frames were drawn with. A frame takes the larger of 32 and the lens points its focus blur needs, at most 256. Read
five rows and say their numbers to Brandon beside the `focus` line:

| row | shot | the cut's bound | no FOCUS, or 1 | at 0.5 | at 0 |
|---|---|---|---|---|---|
| `shot1` | 1 | 0.0167 | up to 256 | 32 to 66 | 32 |
| `S06` | 6 | 0.0167 | up to 256 | 32 to 66 | 32 |
| `S10` | 10 | 0.03 | up to 256 | 32 to 213 | 32 |
| `L3` | 15 | 0.03 | up to 256 | 32 to 213 | 32 |
| `L4twinkle` | 16 | 0.03 | up to 256 | 32 to 213 | 32 |

- A number above its row's most, and plainly a 256 at 0.5 or at 0, means the number did NOT reach the page: STOP,
  no go, report (section 9).
- For another number the most a row may say is the larger of 32 and N, where N is 3.1416 times the square of
  (bound times FOCUS times 1920 divided by 3.5), rounded up, and never over 256.
- Where that most is itself 256 the row proves nothing. So at a FOCUS above 0.54 read `shot1` and `S06` alone; at a
  FOCUS above 0.98 this check proves nothing at all: say so to Brandon in those words.
- A `?` in place of a number: the count is not known. Say so; the check is not made.
- Shot 4 has no row: its frame 780 is one of the seven close frames, whose lines carry no samples. The rows `S21`
  and `wide` are not touched by FOCUS.

If Brandon gave a With Prompt text or a music file, add `--prompt "<text>"` (or `--prompt-file <file>`) and
`--music <file>`. They are written into the report and used by no step: the picture made here is silent.
A text that holds a double quote, a `$` or a backtick goes by `--prompt-file`: PowerShell would change it.

It runs five steps and stops at the first that fails. Each can be run alone by its name in place of `ready`.
At its end, passed or not, it prints ONE BLOCK between two marked lines (`===== CTB PC READY REPORT: BEGIN` and
`END`), under 60 lines, with the home folder written as `~`. `node tools/pc/film.mjs block --size SIZE --rate RATE`
prints it again.

1. `preflight`: the machine, the graphics card as Windows lists it, the busiest programs (shown on the screen
   alone, written nowhere; none is ended), node, git,
   that no tracked file is changed, the recorder's sum, ffmpeg, and the free disk against the table above.
2. `build`: `npm ci`, the browser, the review build (by node itself: `tools/fonts.mjs`, `tsc`, `vite build`), then the built site's files against `tools/pc/dist-sums.json`,
   the list of the build drawn remotely. A file that differs: STOP. Draw nothing with another build.
   The compare is blind to three things and no more: the commit's short hash in the pages, the scripts' hashed
   names, and the numbers of the two picture counters (`nextScreenshot`, `nextPreview`) in the built script.
   THE SECOND WAY, when the stop names it: the same command once more with `--site remote` added
   (`node tools/pc/film.mjs ready --size SIZE --rate RATE --site remote`). Nothing is built then: the tool takes the
   remote build's own files out of git (one commit, named by its 40 letters in `tools/pc/site.json`), holds each
   against the same list of sums, and draws from them. Take it without waiting for an answer; say in your report
   that you took it, with the names that differed (the tool keeps them: `report\build-differ.txt`, and a line in
   capitals in the block). The long draw needs no word for it: it draws from the site that `ready` left.
   `npm ci` runs again whenever `package-lock.json` is not the one `node_modules` was made from (its sum is kept in
   `node_modules`).
3. `check`: 14 trial frames of the film at SIZE, final tier. It tries the browser's added words `--use-angle=d3d11`,
   `--use-angle=gl`, then none, and keeps the first set under which the card draws. The recorder refuses every
   software drawer by itself. It prints what draws (read that line: it must name the graphics card), seconds a frame
   beside a T4 card's, an estimate of the whole film in hours, and a frame's size on disk. No drawing by the card,
   a lost context or an error: STOP.
4. `detail`: seven more frames whole at SIZE, each drawn alone (section 5, B).
5. `look`: the look gate's numbers (section 5, A).

## 5. The look gate (the one judgement you make)

Nothing long is drawn until both parts pass.

A. The same frames drawn here and there. The film's 18 pinned frames (`cut/pins.json`) are drawn by this card, at the
preview tier, 960 by 540, and set beside the same frames drawn remotely in software. For each the tool prints the
whole picture's dB, the worst square's dB and where it lies, and writes into `report\look\`:
`<frame>-remote-left-card-right.jpg`, `<frame>-difference-x8.jpg`, `<frame>-worst-remote.jpg`,
`<frame>-worst-card.jpg`. Floors: 30 dB whole, 20 dB in the worst square. They are a STATED guide; no card has been
measured against them. Under a floor: STOP and report the numbers and pictures; do not lower a floor.
The tool also draws the 18 frames in software on this PC and prints how many match the pins to the bit; that number
is for the report and stops nothing.

THE WORD `--own-picture` (Brandon's alone). At a stop of this gate the tool names, for each row that did not pass,
where three pictures lie on this PC: the card's, the one drawn remotely, and this PC's own software picture. Show
Brandon those rows and the pictures, and WAIT. Never type the word on your own judgement. Only on his yes, and
only for the rows he names, each by the name the gate prints, with commas between:
`node tools/pc/film.mjs look --size SIZE --own-picture f599-all-preview,f990-preview`, then
`node tools/pc/film.mjs block --size SIZE`. There is no short way to name all rows. A named row is set beside this
PC's own software picture under the SAME floors: it is another reference, never a skipped check. That picture
counts only if it was drawn in this very run of the gate: an older one of a named row is removed first, and one
that cannot be removed does not count (close the program that holds it open, then run the step again). If the
picture cannot be drawn, or lies under a floor, the row fails and no film is drawn. For each named row the tool prints,
and writes into its record and the report, one line: the row, its two numbers beside the remote picture, its two
numbers beside this PC's own picture, and that the word was typed. A row not named is judged as before.

Then open every pair yourself. PASS only if, in each: the tree, the room, the lights and the ornaments are all there
and in the same place; no black, white or magenta patch; no part missing or doubled; the colours agree (glass, brass,
needles, lamps' warmth); grain and soft edges may differ a little. One pair in doubt: STOP and report it.

B. Fine detail at SIZE. Open the trial's frames in `report\trial-SIZE\` at full size. Frames on the grid of 60, with
the same frame on the grid of 30 in brackets:

- close shots of the trial: 60 (30), 120 (60), 1050 (525), 1140 (570), 1830 (915), 1832 (916), 2924 (1462),
  2940 (1470), 3014 (1507), 3016 (1508), 4000 (2000), 4002 (2001); wide: 2664 (1332), 2666 (1333)
- seven more: 780 (390), 1198 (599, the red ball's gold cap at its closest), 1884 (942, into the gold ball, the
  closest glass), 2280 (1140), 2684 (1342) and 2850 (1425) (the lamps of the light show), 3394 (1697)

These 21 frames are each drawn ALONE, into `SIZE\check`. They are for your eye and Brandon's only. None of them
goes into the film: the long draw reads and writes `SIZE\frames` alone and takes nothing from `SIZE\check`. A frame
drawn alone may differ a little from the same frame of the film (2664, 2666, 2684 and 2850 lie in such a shot).
The three frames 1198, 2684 and 2850 were added on Dec 17; how long this card takes for them is not known.

Look for: needles sharp and not crawling into dots; the glass balls' small pits and gleam clean, no banding; hooks,
caps and wire whole; lamps round, their glow smooth; no stair-steps on edges; no square blocks in the soft background.
A fault you can point at: STOP and report the frame's number in both counts.

FRAME 1884 (942) FIRST, BEFORE THE LONG DRAW. Open `SIZE\check\f01884.png` (the PNG, not the JPG beside the trial)
at 100 percent, own pixels, and show it to Brandon. The camera is inside the reach of the gold ball: the glass fills
much of the picture. Look for BLOCKS in the gold ball: small squares or a checker of 5 to 8 pixels in the glass
where it should be smooth, most of all near the bright gleam and along the rim. At 3840 by 2160 the film had them;
a cure was made on Dec 17 and was seen remotely only in software at a lower tier. His card is the FIRST to draw
this cure at the final tier. Blocks seen: STOP, draw no film, send the PNG with the report. No blocks: say so in
`report\NOTES.md` in one line, with Brandon's word.

A KNOWN FAULT, IN TONIGHT'S FILM: THE TWO CAPS. Tell Brandon this before he looks, in these words. At 3840 by 2160
the metal cap of the red ball in frame 1198 (599) and the metal cap of the gold ball in frame 1884 (942) STAND IN
ROUNDED BLOCKS of about 8 pixels, where the metal should be smooth. For 1198 this is MEASURED remotely (a pair of
stills in software: 76,484 of 8,294,400 pixels differ, all of them inside the cap); for 1884 it is seen BY EYE.
A cure is in trial: it clears the cap at 1198 but for one small patch, it is not checked, and it is NOT in
tonight's draw. So the film drawn tonight has these blocks on the caps wherever a cap comes this close (frames
1020 to 1199 and 1764 to 1919, by a reckoning). At 1920 by 1080 the caps were not looked at.
This is not the fault to look for in the gold ball's GLASS above: blocks in the glass are new and are a STOP;
blocks on the two caps are known. Whether the known fault holds the long draw is BRANDON'S ALONE to say. Show him
both PNGs at 100 percent, say what is written here, and wait for his word. Do not decide it for him and do not
talk it smaller. Write his word into `report\NOTES.md`.

C. The end of step 1. In this order:

1. Write your verdict for A and B, pair by pair where one is in doubt, into `report\NOTES.md`.
2. Show Brandon the block, and the folder where the 21 frames lie at SIZE (`SIZE\check` in the film's folder; the block prints its whole path).
   His own eye on his own screen is the first judge of the fine detail.
3. Ask him once, in plain words: "May I send the report of this check? It would go to two places. The report
   folder (logs, numbers, the look gate's pictures; no film) to a branch named pc-render of the repository, which
   anyone can read; your home folder's name is written as ~ in it and the list of running programs is not in it.
   The 21 frames your card drew, as PNG at full size, to a draft release, which only people who may push to the
   repository can see." Run `node tools/pc/film.mjs send --size SIZE` first, without the word: it lists what would
   go, with sizes, and sends nothing.
4. On his yes, and only then: `node tools/pc/film.mjs send --size SIZE --brandon-said yes`. On a no, or on no
   answer, send nothing; he can copy the block into the remote team's chat himself.
5. STOP. Section 6 begins only when Brandon says go.

## 6. Render (the long step)

Only when Brandon has said go, after the report of step 1 was read:

```
node tools/pc/film.mjs render --size SIZE --rate RATE --brandon-said go
```

With a `FOCUS` in the pasted text: the same line with `--focus FOCUS` at its end, the number `ready` ran with. The
film is drawn with the focus Brandon judged in the trial frames and with no other: at another number the tool stops
before a frame (`WERE DRAWN AT THE FOCUS`), and frames begun at one number are never joined by frames of another
(`Frames of two focuses are never mixed`). At either stop: change nothing, report its lines (section 9).

- Without that last word the tool draws nothing.
- The build, the check and the look gate must have passed at the very commit that is checked out: a pass at another
  commit does not count, the tool STOPS and says to run `ready` again.
- When it starts it writes the commit's full hash to `ctb-film\SIZE\frames-head.txt`; if frames lie in
  `ctb-film\SIZE\frames` from another commit, or with no such record, it STOPS and names both: frames of two commits
  are never mixed, and nothing is deleted by the tool or by you. Report.
- TONIGHT IT DRAWS BY SPANS (ruled on Dec 17, 2026). Without a word the tool draws by the 13 spans, the even
  frames and then the odd, each pass straight into `ctb-film\SIZE\frames` (see THE DRAW BY SPANS below, with its
  risks). The draw by shots, told in the bullets from here down to the free disk, is the OTHER way: only with the
  word `--by-shots`, NOT RUN with the real recorder, and only on the remote team's word or Brandon's.
- THE DRAW BY SHOTS (with `--by-shots`) goes in units. A unit is one shot's even frames or one shot's odd frames: 21 even units, then at
  RATE 60 21 odd units. Each unit is one fresh browser begun at its shot's first frame. An odd unit draws the
  shot's first frame first and throws it away. Why: a frame begun in the middle of a shot is not always the frame
  of a run (measured in the light show's second shot on Dec 17, 2026; the cause is not known).
- A unit is drawn into the scratch folder `ctb-film\SIZE\run`, which the tool empties when a unit begins. Its
  frames enter `ctb-film\SIZE\frames` only when the unit was drawn whole in one run: no lost context, no browser
  opened again, no error, every frame saved. Else none of them is kept and the unit is drawn again from its shot's
  first frame. After 3 draws that were not whole the unit is SET ASIDE and the draw goes on with the next unit.
- The tool prints one line a unit, with its seconds and its seconds a frame: tell Brandon the pace from them.
- When every even unit has had its turn the even frames are joined at once into the film at 30 a second. At RATE 60
  the odd units follow and the two are joined into the film at 60. At RATE 30 it ends with the first.
- If units were set aside, the last line names every one of them, the tool ends with an error, and no film is
  joined. Run the same command once more: it draws only the units that do not stand whole.
- It can be stopped (Ctrl+C) and started again with the same command at any time. It begins again at the first
  unit that does not stand whole in `SIZE\frames`, at that shot's first frame, never inside a shot. A unit that
  stands whole is passed by. A unit that was being drawn when it stopped is drawn again whole (120 frames at most).
- It reads the free disk before each unit and stops under 10 GB.
- WHICH WAY STANDS WITHOUT A WORD is set in the tool (`DRAW_BY`), and the draw's first lines say which it is:
  `THE DRAW BY SHOTS` or `THE DRAW BY SPANS`. The other way is one word on the same command: `--by-spans` or
  `--by-shots`. Give never both. Tonight `DRAW_BY` is `spans`.
- A SHOT IN STEPS OF 1 UNDER THE DRAW BY SPANS. The tool holds a list of shots that are drawn even and odd frames
  together, in steps of 1 (`SHOTS_IN_STEPS_OF_1`). TONIGHT THE LIST IS EMPTY: this pass is in the tool, inert. Under the draw by spans
  a shot of that list is drawn FIRST, as ONE pass from its first frame to its end, straight into `SIZE\frames`; its
  line begins `both-S..`. The spans then draw only what is not saved. If that pass is not whole (a lost context, a
  reopened browser, an error, a frame not saved) NONE of its frames is kept and the tool stops with `WAS NOT DRAWN
  WHOLE IN ONE PASS`: run the same command once more. NOT RUN, on any machine: the real recorder passing by the
  saved frames inside a span (a scratch copy did so once by hand, section 10); a named shot that lies across two spans (S19, S21); a stop inside the named pass.
  There are no 3 tries and no set aside there, as under the spans. Never run on Windows or on a card.
- THE DRAW BY SPANS, WHICH STANDS TONIGHT: it draws by 13 spans as before Dec 17. Stopped (Ctrl+C) and started
  again with the same command, it draws only the frames that are not saved. If it fails on this PC (a stop it does
  not name, or the same stop twice): report first; the draw by shots (`--by-shots`) only on the remote team's word
  or Brandon's. WHAT IT RISKS, said plainly: a draw begun again by it begins at the first missing
  frame, in the middle of a shot; after a lost context it goes on in the middle of a shot; and two of its spans
  begin in the middle of a shot (frames 3428 and 3885). WHAT IS MEASURED of it, remotely in software at 640 by 360, and no more: in the light show
  (2400 to 2879), with `farfresh` in the film's words (it is, section 10), a frame drawn alone equals the frame of
  a run; frames 3428 and 3885, each first in a fresh browser, equal the run; in S05 (840 to 959) a frame begun
  after the race of the lamps has begun (frame 900) differs from the run on single lamps of the tree, up to 15 px
  of 230,400, by at most 21 levels of 255. The other shots: not known, or being measured tonight. S05 has
  its own paragraph below.
  Do not mix the two ways in one draw without saying so: a unit whose frames the draw by spans left whole is
  passed by the draw by shots. Say in your report which way drew the film.
- S05 (840 to 959) UNDER THE DRAW BY SPANS. MEASURED remotely in software (640 by 360, 1 sample, tonight's words
  with `farfresh`): this tool's own two passes in S05, the even from 840 and the odd from 841, each a fresh browser
  in steps of 2, against a run in steps of 1 from 840: 0 px unlike in each of 39 even frames (840 to 916) and 38
  odd frames (841 to 915). At 3840 by 2160 and on a card: NOT KNOWN. A frame of S05 begun alone differs only
  inside a race of the lamps (904: 2 px; 908: 13; 912: 15; 940: 3, of 230,400) and equals the run at 870, 900,
  926 and 956. IF A PASS WAS BEGUN AGAIN INSIDE S05 (the line of `even-04` or `odd-04`, the span 840 to 960, shows
  fewer than 60 frames to draw, or a browser opened again): say so in your report and do no more. Delete nothing
  and draw nothing again by your own judgment. The remote team patches S05 after the draw, with S07.
- It reads the PC's sleep on mains (`powercfg`), keeps the old value in `ctb-film\sleep-before.txt`, sets sleep to
  never, and puts the old value back after the join. If you stop for good before the end, put it back yourself:
  `node tools/pc/film.mjs asleep`. Leave the screen on or off as it is; do not lock the card to another program.
- `node tools/pc/film.mjs status --size SIZE` says how many frames are saved, and the commit recorded for them beside
  the commit checked out.

The hours are the check's estimate; say it to Brandon before you start if it is over 12.

WHY SOME SHOTS TAKE MUCH LONGER, so that a slow unit is not taken for a fault. At the final tier a frame is drawn
from 32 samples, or from as many as its lens blur needs, at most 256 (eight times the work). REASONED by a read of
the film's cameras remotely, not measured on a card: 256 samples a frame in S01 (frames 0 to 239), S04 (720 to
839), S06 (960 to 1199), S15 (2880 to 2999), S16 (3000 to 3119) and S21 from frame 3886; 133 to 256 in S10 (1680
to 1919); 32 to 140 in S19 (3360 to 3599); 32 in the other 13 shots. Over the film that is 3.2 times the work of 32
samples on every frame. The check's estimate counts this already: it measures a pair of frames of S01, S06, S10,
S15, S16 and S21 on THIS card and counts each of those shots at its own seconds, and the 13 plain shots at theirs.
Two places it counts by another shot's seconds: S04 (at the mean of S15 and S16) and the first 68 frames of S19 (at
S10's, which is too high). It does NOT count what the draw by shots adds: one frame drawn and thrown away for each
of the 21 odd units, and 42 starts of the browser. The line the draw prints for each unit tells the true pace.

FOR BRANDON, in one sentence (REASONED): the shots with the open lens take up to eight times a plain frame's
draws, about 3.2 times a plain film in all, and the hours of the long draw are known only once the trial has
measured his own card.

## 7. Look at what was made

- The tool prints each film's frames, size, rate, colour tags and sha256. At 60: 4,080 frames, 68.0 s. At 30: 2,040.
- Play the film at 30 a second as soon as it is joined, whole, before the odd frames are far along. Look for a
  flicker between frames, a frame from another shot, a black frame, a jump at a cut.
- Write what you saw into `report\NOTES.md`, with the time of each fault in seconds.

## 8. Publish (only on Brandon's yes)

The film stays on the PC until Brandon says otherwise. When he says yes:

```
node tools/pc/film.mjs publish --size SIZE --brandon-said yes
```

Without the last word it lists the films and their sizes and sends nothing. With it, it uploads the films alone to
the draft release `film-pc-<commit>-<size>` (the one of section 5, made if it is not there). A draft is seen only
by those who may push to the repository, and it makes no tag; the release's notes say so. Making anything public is
Brandon's own click on GitHub, never yours. It does not touch `main`, your folder or its branch.
To send the report of the render as well, ask him again, then run the `send` of section 5 once more.

Then tell Brandon in a few lines: done or not, what drew (the card's name), the hours the draw took, and anything
in `NOTES.md`.

## 9. If you have to stop

Stop when a step says STOP, when a command fails twice the same way, or when a judgement is in doubt. Then:

1. Change nothing more. Leave the frames where they are.
2. If the draw had begun: `node tools/pc/film.mjs asleep`.
3. Write into `report\NOTES.md`: the step, the command, the whole error, what you tried (at most one retry).
4. Tell Brandon: which step, the one line that failed, and the path of `report\REPORT.md` as the tool printed it.

### If it stops

Each stop the tool can print, by its own first words, and the one thing to do. "Report" means section 9's four
points; "the same command" means the command that stopped, unchanged.

| The tool says | Do this one thing |
|---|---|
| `name the size` / `name the rate` | Add the word Brandon chose (`--size`, `--rate`) and run the same command. |
| `node must be 20 or newer` | Ask Brandon to install Node 20 or newer; new terminal; the same command. |
| `ffmpeg is not on the PATH` / `ffprobe is not on the PATH` / `this ffmpeg has no libx264 encoder` | `winget install Gyan.FFmpeg`, a new terminal, the same command. |
| `Filename too long` (git's own words, at the clone or a checkout) | First `git config core.longpaths true` and the lines of section 3. If git says it again with that set: the fallback of section 3, a checkout without `out/status` (git 2.35 or newer). If that fails too: stop, and send the lines. |
| `--home was read as` | Type the folder with forward slashes (`D:/folder`), or in double quotes with no backslash at its end. |
| `git knows no file in this folder` | `git config core.longpaths true`, `git reset --hard HEAD`, `git status` clean, the same command. |
| `N tracked files are missing from the folder` | `git config core.longpaths true`, `git restore out`, the same command. |
| `tracked files are changed` | Report the names. Put nothing back yourself. |
| `the clone converts line endings` | Clone anew into a fresh folder as section 3 says; leave the old folder as it is. |
| `the recorder is not at` / `the recorder is not the lead's file` | Report. The recorder is never edited. |
| `under N GB free at` (preflight) | Ask Brandon: free the disk, or a folder on a bigger disk by `--home` on every command. |
| `npm ci failed` / `the browser's install failed` / `the build failed at` / `the build left no dist/index.html` | The same command once more (the network); if it stops again, report with the log it names. |
| `THE BUILT SITE IS NOT THE BUILD DRAWN REMOTELY` | Draw nothing with that build. If the stop names THE SECOND WAY: the same command once more with `--site remote` added, and say in your report that you took it. If it names none: report its lines. |
| `THE FETCHED SITE IS NOT THE LIST'S EITHER` / `the commit ... holds no file under dist/` / `tools/pc/site.json does not name` / `the second way is not open` | Report its lines. Draw nothing. Mend nothing. |
| `the site's commit ... is not in this clone and could not be fetched` / `git could not read` | The same command once more (the network); if it stops again, report. |
| `--site knows one word, remote` | Type it so: `--site remote`. |
| `no build at dist/` / `no check has passed at this size` / `has not passed at this size` | Run `ready` with the same size and rate. |
| `NO DRAWING BY THE CARD` | Report the lines above it whole. Try no other word. |
| `THE CHECK DID NOT PASS WHOLE` / `a close frame was not drawn` | Report the table. Draw no film. |
| `no software picture could be taken either` | Report with `report\logs\look-software.txt`. |
| `THE LOOK'S NUMBERS DID NOT PASS` | Report its lines with the pictures of `report\look`. Show Brandon the rows it names and their pictures, and wait (section 5, the word). Draw no film. |
| `--own-picture names ...` / `--own-picture is read by the look gate alone` | The word was typed wrongly; nothing was done. Name rows as the gate prints them, on `look` or `ready` only, and only on Brandon's yes. |
| `THE LONG DRAW BEGINS ONLY ON BRANDON'S WORD` | Ask Brandon. On his go add `--brandon-said go`. |
| `PASSED AT ANOTHER COMMIT, so it does not count` | Run `ready` again with the same size and rate, show Brandon the block, wait for his go. |
| `WERE DRAWN AT THE FOCUS` | The draw's `--focus` is not the number the trial frames were drawn with. Give the draw that number, as the stop's own line says; a new number needs `ready` again, the block to Brandon, and his go. |
| `Frames of two focuses are never mixed` | Change nothing, delete nothing. Report the stop's lines; the remote team says what is moved away. |
| `--focus takes ONE number from 0 to 1` | The number was typed wrongly. Type the pasted text's FOCUS as it stands (`1`, `0.5`, `0`); choose none yourself. |
| `frames lie in ... begun at the commit` / `no record says which commit drew them` | Report both heads. Move and delete nothing. |
| `git names no commit here` | Report. |
| `under 10 GB free` (the draw) | Report. The frames saved stay; after the disk is freed the same command goes on. |
| `NOT WHOLE at try` | Nothing to do: the tool draws the unit again by itself. Note the line for your report. |
| `UNITS WERE SET ASIDE AND ARE NOT DRAWN` | The same command once more. If units are set aside again: report the last 40 lines of each log it names. Fix nothing. (Units are of the draw by shots, `--by-shots`; tonight's draw by spans has none.) |
| `cut/shots.json could not be read` / `cut/shots.json: ` / `the list of shots in steps of 1 names` | Report. Draw nothing. |
| `drew no frame` | Report the last 40 lines of the log it names. Fix nothing. |
| `frames are still not saved after their passes` | The same command once more; if they stay missing, report. |
| `frames are not saved, so no film is joined` / `even frames are not saved` | The same `render` command again: it draws only what is missing. |
| `ffmpeg could not make` | Report its text. The frames stay; nothing is drawn twice. |
| `STOPPED by the key` | The same command goes on where it left; if not now, `node tools/pc/film.mjs asleep`. |
| `THE PC'S SLEEP ON MAINS STAYS SET TO NEVER` | Go on with the same command, or put it back: `node tools/pc/film.mjs asleep`. |
| `COULD NOT BE SET TO NEVER` / `COULD NOT BE PUT BACK` (no stop: the tool goes on) | Tell Brandon the line: Settings, System, Power, the sleep when plugged in, is his to set. |
| `THE TOOL ITSELF FAILED in the step` | A Windows path, quoting or shell fault: mend `tools/pc/film.mjs` alone (section 2), note it, the same command. `EBUSY` or `EPERM` on a file: close the program that shows it, the same command. Else report. |
| `this step runs only on Brandon's yes` | Ask him once, in plain words, with the lines it printed. |
| `THE REPORT WAS NOT SENT` / `gh could not make the draft release` / `NOT SENT:` / `is NOT a draft` | Report. Send nothing by another way. |
| `no trial frame is drawn at this size` / `no film is joined at this size` | `ready` first, or `render` first. |

When none of these fits: send back to the chat with the remote team the tool's last 40 lines and what
`node tools/pc/film.mjs status --size SIZE` prints. Change nothing more.

## 10. What is known and not known

THE FOCUS (the word `--focus`), Dec 17, 2026. NOT RUN with the real recorder, on a card, on Windows or at 3840 by
2160. What is known of it: with a stand-in recorder (`node --test tools/pc/guards.test.mjs`, on Linux) the word reaches
every pass of the six bounded shots as the page's address word `blur` (the shot's own bound times the number) and no
other pass; with no word, or at 1, every address is the one of the commit b6bc1780, character for character. The page
reads `blur` in place of the cut's bound (READ in `src/film/lens.ts`); the app, its build, the list of sums and the
pinned pictures are those of b6bc1780, unchanged. So the trial frames of `ready` at the number asked are the first
pictures of it by this tool: Brandon judges them before his go.

MEASURED on Linux, Dec 17, 2026, in a fresh clone at 99d63a8c (the fifty-eighth cut):

- `preflight` ran whole and stopped on the free disk it read (under 1 GB against 72 GB needed), as it should.
- `build` ran (the review build) and its 102 files matched the list in `tools/pc/dist-sums.json`, 0 differ; the same
  compare tells the fifty-seventh cut's build apart (2 files differ).
- `join` made the 30 and 60 a second films from 4,080 small trial pictures (2,040 and 4,080 frames, 68.0 s, tagged
  bt709) and refused when one frame was missing, naming it.
- The film's words: `look=all,nearneedle,quietbud,twigbrown,farfresh`, read against the cut's own list of words.
- The look gate's picture code, with a stand-in for the card (each remote frame enlarged, with noise): 18 of 18
  frames read from `tools/pc/look/` by their sums, set side by side and measured. The block, and the refusals of
  `send` and `render` without Brandon's word (`publish` asks by the same lines; it was not run).
- The guards, by `node --test tools/pc/guards.test.mjs` (a stand-in repository, no card, no browser, 25 tests in all; these
  are six of them): the
  draw's head record (also one ending in CR LF) and its two stops, the stop on a pass of another commit, `npm ci`
  anew on a changed lock, the stop by the key (a child ended by SIGINT ends the tool), the line on the PC's sleep,
  and preflight's three lines on changed, missing and unknown files.
- The tracked names: 564 of 1,522 paths are over 190 letters, the longest 266, all in `out/status`; none holds a
  letter Windows forbids, a reserved name, a twin by case or a link.
- The fallback of section 3, on Linux with git 2.53, a new clone by its lines: 607 tracked files left out, all in
  `out/status`; `git status` names nothing; the build is 0 differ of 102. A stand-in for the failed checkout: the
  same lines give a clean folder without the long names. A test holds the line against the repository's folders
  and fails when a tracked folder is added that the line does not name.
- The second way (`--site remote`): the site's commit was made from a build that is the list's, 102 files, 10.4 MB,
  none over 1.8 MB. By the stand-in (25 tests in all): one byte spoiled in the built site stops as before and names
  the second way; with the word the files are fetched, taken out byte for byte, and are 0 differ of the list; a
  commit that is nowhere, or a site that is not the list's, is a stop.
- The sums blind to the two picture counters (after the draw of Dec 17, which is at b6bc1780 and does not have
  this): `config/showcase.json` holds `nextScreenshot` and `nextPreview`, the built script carries both, and they
  rise with each picture kept on `main`. Their numbers are now taken out before a file is summed, as the commit's
  short hash is. By the stand-in (1 of the 25 tests): a build that differs in those two numbers alone is 0 differ
  of the list; another number of the same script is a stop; with the change taken out of the tool that test fails.
  MEASURED on Linux, Dec 17: the list made anew from the site's own 102 files (ff2532f3, where the script reads
  641) differs from the list before in one name, `assets/index.js`; the review build at main's 04cc901e, where the
  script reads 644, is 0 differ of 102 against it, and so is the site fetched by the second way. A frame drawn from
  each of the two builds was not compared.
- The word `--own-picture`, by the stand-in alone (6 of the 25 tests; small grey pictures stand for the card's, the
  remote and this PC's own; no card, no browser): without the word the gate judges as before; a named row passes by
  this PC's own picture and its line is in the record; a named row whose own picture is under a floor, or is not
  drawn, fails; so does one with an older own picture lying there and a failed software still in this run,
  whether the older picture could be removed or not; a row not named is judged as before; the word with no row, with `all`, with a row that is not the
  gate's, or on another step, is refused. It has not been typed at a real look gate, on any machine.

UNKNOWN until you run it:

- Everything on Windows: paths, quoting, `powershell` and `powercfg` calls, `npm ci`, the browser's install, whether
  a build on Windows gives the same files as the list (if not: STOP; the remote team decides).
- The guards on Windows: their test is not run there; `git rev-parse HEAD` and the file writes are plain, but unread.
- The clone with `core.longpaths` and the lines for a folder that is there: read in Git for Windows' own page and
  tried on Linux with a stand-in for the failed checkout; never run on Windows.
- The build by node itself (in place of `npm run build`, whose `.bin` files Node cannot start on Windows).
- Ctrl+C on Windows: the tool stops when a child ends with the code 0xC000013A, read in Microsoft's list of codes;
  whether Node reports just that code is unread.

- The draw by shots (section 6), written on Dec 17: it has run against a STAND-IN recorder alone (the guards' test).
  The real recorder has never run under it: not remotely (the recorder refuses every software drawer, and this
  tool draws at 1920 by 1080 and 3840 by 2160 only), not on a card, not on Windows. The move of a unit's files from
  `SIZE\run` into `SIZE\frames` on Windows is unread; if a move fails the tool stops with Node's own error: run the
  same command again, the unit is drawn again whole.
- WHICH WAY DRAWS TONIGHT (ruled Dec 17): BY SPANS, without a word. The draw by shots is the other way, by
  `--by-shots`: NOT RUN with the real recorder. The list of shots in steps of 1 is EMPTY, so the named pass of
  section 6 is in the tool, inert, NOT RUN.
- A pass that finds frames saved was RUN ONCE, remotely, by hand, on Dec 17: a scratch copy of the recorder
  (one line changed, so that it takes a software drawer), the preview tier, 1920 by 1080, in software. A pass over
  frames 1436 to 1443 in steps of 2 found 1436 and 1438 saved, left both files untouched, and drew 1440 first in
  a fresh browser, then 1442. It shows the pass by saved frames; it shows neither the named pass, nor a card, nor
  Windows.
- The report's log of the draw (in its folder `logs`) names which way drew the film and, for each pass, how many
  frames it had to draw, how many contexts were lost and how often the browser was opened again. It does NOT name
  the frame at which a pass began again in the middle of a shot.
- S07, before frame 1320: KNOWN, the caption's right end may differ between the even and the odd frames (remotely
  21 to 27 px at 640 by 360, by where a run began; at 3840 by 2160 NOT KNOWN). S07 is drawn again by the patch.
- The word `farfresh` (in the film's words since Dec 17): with it a frame drawn alone was MEASURED the same as the
  frame of a run in the light show's two shots, remotely, in software. Its seconds a frame on a card: not measured;
  the trial's seconds on a T4 card and the megabytes a frame in this file were measured WITHOUT the word. The look
  gate's 18 pinned frames and the 18 pictures in `tools/pc/look/` are drawn without it too (their own words are
  none or `all`): the gate sets like beside like, and does not judge the far light made again. The 21 frames of the
  trial and of fine detail are drawn WITH the film's words: judge them by eye (section 5, B).
- The look gate's 18 rows as pinned tonight: drawn remotely on the build of 7259581f (the sixty-first cut), each
  by its own words. The 13 rows with no word came out as they were pinned before, 0 px unlike. The 5 rows with
  `all` moved and are pinned anew with their pictures (rows 599, 878, 990, 1100 and 1830 of `cut/pins.json`). No
  row is drawn with `nearneedle`, `quietbud`, `twigbrown` or `farfresh`: a passed gate says nothing of those four.
- Frame 1884 (942) with the cure for the blocks in the gold ball: seen remotely in software at a lower tier only.
  At the final tier it was never drawn (a remote try was ended unfinished after 84 minutes). Your card is the first.
- The two caps (section 5, B): KNOWN, the blocks are in tonight's film at 3840 by 2160. Not known: how they look
  on a card at the final tier (remotely they were drawn in software at a lower tier), and at 1920 by 1080.
- Which shell Claude Code types a line in on this PC (Git Bash or PowerShell: both are there with Git for
  Windows). The lines of this file are written to be the same in both; NONE HAS RUN in either.
- The fallback (the checkout without `out/status`) and the second way (`--site remote`) on Windows: never run there.
  The second way starts git alone (`git cat-file`, `git ls-tree`, `git fetch`), by name, with no shell.

RISKS on Windows, listed and not mended:

- Ending the tool from outside (the terminal closed, Task Manager, a command ended by Claude Code) instead of
  Ctrl+C: its recorder and browser may draw on to the end of their unit (or span). Before the same command is started again,
  see that no `node` or `chrome` program with `ctb-film-pass` in its command line is left; end none but those.
- A disk that knows no second name for a file (exFAT, FAT32): the film at 30 a second is then made from copies of
  the 2,040 even frames, about 30 GB more for a while at 2160. Keep `--home` on an NTFS disk.
- A Windows in another language than English: the sleep on mains is then not read and not changed; the tool says so,
  and you see that the PC does not sleep. Where it is read, the tool reads it once more after each change and says
  in capitals if the PC did not take it (`COULD NOT BE SET TO NEVER`, `COULD NOT BE PUT BACK`).
- The build fetches six font files from cdn.fontshare.com (`tools/fonts.mjs`, each by its sum): it needs the network.
- The tool's Windows lines (`npm` through the shell, `powershell`, `powercfg`) are tried on Linux alone, by a copy
  of the tool told it is on Windows, with stand-ins for those programs: its own lines, not Windows.
- A picture of `ctb-film` open in a viewer while `ready` runs again: the folder cannot be cleared (`EBUSY`, `EPERM`).
- The software pictures of the look gate (`tools/film-pins.mjs`, the repository's own) on Windows: if they fail, the
  gate still stands on the 18 frames drawn remotely, and says so.
- A virus scanner reading each frame as it is saved: the seconds a frame of the check tell.
- Which of the browser's added words lets the card draw on this PC, and the seconds a frame.
- `check`, `detail`, `look`, `draw` on any card by this tool: the recorder under it has drawn the film on a T4 card
  on Linux at 1920 by 1080; no frame of 3840 by 2160 from a card is known to the writer of this file.
- A frame's size at 3840 by 2160 (the estimate is 15 MB) and so the disk for it.
- Whether a card's picture sits over the look gate's floors beside a software picture; the floors are a guide.
- `send` and `publish` against GitHub: whether `gh` makes, finds and fills a draft release as written. Here `send`
  pushed the report to a trial repository on this machine (84 files, the report alone, no branch made in the clone)
  and stopped where `gh` had no GitHub to speak to.
- Whether software on Windows draws the pinned frames to the bit.
