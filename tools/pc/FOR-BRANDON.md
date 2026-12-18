# The film on your PC: one page for Brandon

## What you do

1. On the gaming PC, plugged in, open Claude Code in any folder (the prompt clones into `C:/ctb` by itself).
2. Paste the prompt: everything below the line in `tools/pc/PROMPT.md`. It is one paste.
3. Walk away, and leave the Claude Code window open: it stays at the run to the end and mends what stops.

Claude Code asks nobody on the way. It may mend, replace or go round anything of ours that fails on your PC, and
it writes down each thing it changed and why. It holds only the picture: 3840 by 2160, 60 frames a second, 4,080
frames, the pinned commit, the focus number.

## Four things only you can settle, before you paste

- Permissions. WHAT WE WOULD DO: two lines in PowerShell, in the folder where you start Claude Code.
  `Set-Content ctb-claude.json '{ "permissions": { "denyInsteadOfPrompting": true } }' -Encoding ascii`
  `claude --permission-mode auto --settings ctb-claude.json`
  The first writes a small file of settings for this one session; no other session of yours changes and
  there is nothing to undo. The second starts Claude Code in the mode that runs commands without asking you,
  with the setting that denies what would still have asked you, so that it goes on.
  If Claude Code says auto mode is not to be had on your account, the second line is
  `claude --dangerously-skip-permissions --settings ctb-claude.json`.
  The choice is yours; if you have no time to weigh it, take the two lines.
  What they do not spare you. One: when Claude Code opens in a folder for the first time it asks whether you
  trust the folder; answer it before you walk away. Two: the setting needs Claude Code 2.1.319 or newer;
  `claude -v` says yours and `claude update` brings the newest. Three: after 20 refusals in a row Claude Code
  ends its turn; the draw lives apart and goes on, and the one line under "When you come back" takes up the
  rest. And the setting wants the mode beside it: in a session that asks before each command it would refuse
  nearly every one. So the start line carries both.
  All of this is STATED by Anthropic's pages https://code.claude.com/docs/en/permission-modes and
  https://code.claude.com/docs/en/settings-reference (read by us on Dec 18) and NOT RUN by us; the first line
  is ours for Windows PowerShell, REASONED and NOT RUN on Windows (the sign `>` in its place writes a file
  Claude Code may not read).
  The facts behind it. If Claude Code is set to ask you before it runs a command, the run waits at that
  question until you are back. `claude --permission-mode auto` runs "everything, with background safety
  checks" and is their mode for long tasks. It needs a supported model, an organization can turn it off, and
  from version 2.1.283 on it is the starting mode anyway. Without the setting, after three refusals of its
  checker in a row it asks you, and by the same page that question can wait until you answer.
  `claude --dangerously-skip-permissions` (the same as `claude --permission-mode bypassPermissions`) asks
  almost nothing and shows a warning the first time. Anthropic says to use it only on an isolated machine.
  What matters most: once the draw is started it lives apart from that session (built so and run so on Linux;
  NOT RUN on Windows, where Claude Code proves it once at the start). A waiting session does not stop a running
  draw; it only cannot mend one that stops.
- Disk. About 72 GB free on the drive of your user folder (an estimate; the tool reads the disk and says). If
  that drive is small, change the line HOME in the prompt, as `- HOME: D:/ctb-film` (any drive with the room;
  forward slashes, and no space in the name).
- Focus. The line FOCUS in the prompt says "as the cut has it". To change the focus blur of the six close
  shots, write a number there from 0 to 1 (1 is the same as now, 0.5 half, 0 none). A lower number changes the
  picture and draws faster. It is the one number of the picture that is yours to change at the paste. What each
  number costs, and the line TIME that goes with it, stand under "The price of the focus number" below.
- Windows' own question. If Node, git or ffmpeg is missing, Claude Code installs it, and Windows may then ask
  whether the installer may change the PC: a click only you can give (NOT RUN by us, so "may"). To spare it,
  try these three in a terminal before you paste: `node -v` (20 or newer), `git --version`, `ffmpeg -version`.
  For one that is missing, its line (the names READ on other projects' install pages, not run by us):
  `winget install --id OpenJS.NodeJS.LTS -e`, `winget install --id Git.Git -e`, `winget install --id Gyan.FFmpeg -e`.
  Then open a new terminal, so that it knows them.
  If you can spare ten minutes or so, stay until `STATUS.md` (its place stands below) shows the first trial
  frames drawn. As far as we know nothing of Windows asks after that (NOT RUN; how long it takes on your PC is
  NOT KNOWN).

## When you come back

- The film: `C:\Users\<you>\ctb-film\2160\out\Christmas Tree Builder - Silent Picture 60 fps - 3840x2160.mp4`
- The state, at any time: `C:\Users\<you>\ctb-film\STATUS.md`. It is written anew every half minute and gives the
  expected finish as a clock time, corrected as the draw goes.
- The proof: `ctb-film\report\PROOF-2160.md`. Each line says TRUE or FALSE: the size, the rate, the 4,080 frames,
  the 68 seconds, no frame missing, no black frame that the cut does not explain.
- If frames are missing at the end, the film is there all the same under a name that says INCOMPLETE, and the list
  of gaps is the first thing in STATUS.md.
- If the PC restarted, or Claude Code's session ended and the draw with it: in the repository's folder, one line,
  `node tools/pc/walk.mjs`. It goes on at the first missing frame. Minutes are lost, no drawn frame.
- The film has no sound. Sound stays off until you approve a first take.

## How long

Your card is an RTX 5080 by your word. Nothing of ours was ever drawn on it, so the HOURS on it are NOT KNOWN,
and we promise none. What we have is from a far smaller card, a T4: the seconds a frame, measured shot by shot
at 1920 by 1080 on Dec 16 at the final setting, summed over the film, give 6.9 hours there. That sum is not the
clock of one run. Times 4 for the pixels of 3840 by 2160 is an ESTIMATE (it may be 3 to 6): about 28 hours on
such a card with one browser, 21 to 42. The tool tries by itself whether two or three browsers at once draw
the same picture faster. The first real figure stands in STATUS.md once the trial frames are drawn on your
card; how many minutes that takes is NOT KNOWN either. You need not stay for it.

One figure for your own card, REASONED and not measured: PassMark's own pages give the GeForce RTX 5080 an
average G3D Mark of 35,657 (https://www.videocardbenchmark.net/gpu.php?gpu=GeForce+RTX+5080&id=5721) and the
Tesla T4 9,730 (https://www.videocardbenchmark.net/gpu.php?gpu=Tesla+T4&id=4211), about 3.7 times; by that ratio
alone, with one browser, about 7 and a half hours (about 6 to 11 and a half) in place of 28 (21 to 42). A general
benchmark is no measure of this page: the true figure is the one in STATUS.md after the first trial frames.

If you come back before the end: STATUS.md shows a bar (THE DRAW: so many of 4,080 frames) and the expected
finish. Every frame counted there is safe on the disk. There is nothing to press: the draw goes on by itself.

Where the time goes: a frame is not drawn once. A wide frame is drawn 32 times over and laid together; a close
frame with focus blur up to 256 times. By our count three quarters of all drawings of the film are the focus
blur of the close shots (1,242 of the 4,080 frames, each drawn 256 times).

## The price of the focus number, and the line TIME

The line FOCUS is the one number of the picture that is yours. What each costs, counted by us frame by frame:

| FOCUS | drawings in the whole film | of 100 |
| --- | --- | --- |
| 1, as the cut has it | 417,428 | 100 |
| 0.5, half the blur | 301,650 | 72 |
| 0, none | 177,820 | 43 |

These are shares of drawings; the time follows them roughly, not exactly. Two shots, the last (S21) and S19,
keep their blur at every number: the number does not reach them. And 0.5 buys little in three of the six
shots (S04, S15, S16): they still take 213 drawings a frame in place of 256. What the three numbers look like,
side by side: Screenshots 647 to 650 in `out/status/` (the red ball and the gold ball).

The line TIME says what Claude Code may do about time without asking you. It has two forms.
- `TIME: however long it takes`. This is what stands there, and what silence means: it draws on, never stops
  for time, and its first report says the expected finish.
- `TIME: N hours, then FOCUS x`, for example `TIME: 12 hours, then FOCUS 0`. After the trial, just before the
  long draw, Claude Code reads the expected finish. If it lies more than N hours after the start, it stops the
  run once and starts it again with your number x, and writes both finishes into the report. The price of that
  restart is the trial a second time; how long the trial takes on your card is NOT KNOWN. It does this once.
  After it, it draws on however long it takes, and says so. It never makes the film smaller, slower or shorter
  for time.

## Known faults that ride into the draw

- The two metal caps: the cap of the red ball (frame 1198 of 4,080) and of the gold ball (frame 1884). At 3840 by
  2160 in software they stood in rounded blocks of about 8 pixels. On a card: NOT KNOWN. Claude Code writes down
  what it sees in those two frames.
- Four words of the film's look (near needles, quiet buds, twig brown, far fresh) are in the film but in none of
  the 18 pictures the card is checked against. Claude Code judges them by eye in 21 trial frames; no number does.
- That is our whole list tonight. No frame of 3840 by 2160 was ever drawn by us on a card, and the pinned cut
  was never drawn on any card. Older cuts were drawn on a T4 card at 1920 by 1080 on Dec 16 and 17.

Whether a known fault holds the draw is yours alone. With no word from you it draws as it stands.

## What we see, and what stays with you

The film and every frame stay on your PC. The tool pushes only a small report to the branch `pc/render-dec18`:
the status, the logs, what Claude Code changed, its questions, and two small proof sheets. The repository is
public, so those can be read by anyone. We answer on the branch `pc/answers-dec18`; Claude Code reads the answers
when they come and never waits for them.

## What is not proven

Here we ran the whole run from the one command to a proven film, killed it in the middle and took it up again.
That was on Linux, with a stand-in page, in software. It proves how the run behaves. It does not prove your PC.

The list of frames that are black on purpose (the fades) is measured on Preview 07, not on the pinned commit.

NOT RUN: Windows. This tool on a card (the recorder under it drew the older cuts on the T4). The start apart from
the terminal on Windows. Keeping the PC awake. Several browsers on one card.
Node: built and run on Node 20.20.2 on Linux; under Node 26 on Linux run once (its tests and one small rehearsal,
both whole). On Windows under any Node: NOT RUN; Claude Code may change the Node by itself if it stands in the way.

Claude Code's own permission checks: what we say of them is STATED by Anthropic's pages and NOT RUN by us. By
those pages a session in auto mode can still wait for you after three refused commands in a row; the prompt
tells Claude Code how to keep out of that, and the setting named under Permissions spares it. Whether the
question of trust comes again for the folder Claude Code clones into is NOT FOUND on those pages. A start by
`claude -p` with `--permission-prompts none` never waits, by the same pages; they give no words for such a
start on Windows, so we do not offer it.
A restart of Windows by an update ends the draw until the one line above is given again: nothing of ours
starts it by itself after a restart. No drawn frame is lost.

So the first hour is where a fault is most likely. Claude Code has the freedom to mend it, and the status file
says what it met.
