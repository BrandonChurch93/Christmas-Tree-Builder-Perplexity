# The film on your PC: one page for Brandon

## What you do

1. On the gaming PC, plugged in, open a NEW PowerShell window, not as administrator. It opens in your own
   folder. Everything below is typed there: the small file of row three is written there and read from there
   by row four.
2. Type these four rows, one after the other:
   `claude update`
   `claude -v`
   Go on only if it reads 2.1.319 or newer. If it is still older after the update, use the second form of
   the fourth row (an older version does not know the setting).
   `Set-Content ctb-claude.json '{ "permissions": { "denyInsteadOfPrompting": true } }' -Encoding ascii`
   `claude --permission-mode auto --settings ctb-claude.json`
   If it says auto mode is not to be had on your account, the second form of the fourth row is
   `claude --dangerously-skip-permissions --settings ctb-claude.json`.
   The second form shows a warning the first time: accept it.
   If it asks whether you trust the folder, answer yes.
3. Paste the prompt. It comes to you as a file whose whole content is the prompt: open it, select all, copy,
   and paste. It is one paste. (The second way: everything below the line in `tools/pc/PROMPT.md`.)
4. Stay until the agent writes BRANDON: THE RUN IS ALIVE (minutes NOT KNOWN; the clone and the packages come
   first). Then walk away, and leave the window open: the agent on your PC stays at the run to the end and
   mends what stops.
   If it writes instead that its start was refused: close the window, open a new one, type the second form of
   the fourth row alone, and paste again.

The agent on your PC is the program of row four. It asks nobody on the way. It may mend, replace
or go round anything of ours that fails on your PC, and it writes down each thing it changed and why. It holds
only the picture: 3840 by 2160, 60 frames a second, 4,080 frames, the pinned commit, the focus number.

## Four things only you can settle, before you paste

- Permissions. WHAT WE WOULD DO is the four rows above. The choice is yours; if you have no time to weigh it,
  take them.
  Row three writes a small file of settings for this one session; no other session of yours changes and
  there is nothing to undo. Row four starts the agent in the mode that runs commands without asking you, with
  the setting that denies what would still have asked you, so that it goes on.
  THE VERSION IS THE ONE GUARD. The setting needs version 2.1.319 or newer. An older version takes the file
  without a word, and the setting then does nothing (MEASURED by us on Linux with version 2.1.311). So rows
  one and two come first: the first brings the newest, the second says which you have.
  The agent also writes its version near the head of `STATUS.md`, and the status says in capitals if the
  setting is not in force.
  What the rows do not spare you. One: when the agent opens in a folder for the first time it asks whether
  you trust the folder; answer yes before you walk away. Two: after 20 refusals in a row the agent ends its
  turn; the draw lives apart and goes on, and the one row under "When you come back" takes up the rest. And
  the setting wants the mode beside it: in a session that asks before each command it would refuse nearly
  every one. So row four carries both.
  All of this is STATED by the tool's own pages https://code.claude.com/docs/en/permission-modes,
  https://code.claude.com/docs/en/settings-reference and https://code.claude.com/docs/en/cli-reference (read by
  us on Dec 18) and NOT RUN by us; row three is ours for Windows PowerShell, REASONED and NOT RUN on Windows
  (the sign `>` in its place writes a file the agent may not read).
  The facts behind it. If the agent is set to ask you before it runs a command, the run waits at that
  question until you are back. `claude --permission-mode auto` runs "everything, with background safety
  checks" and is their mode for long tasks. It needs a supported model, an organization can turn it off, and
  from version 2.1.283 on it is the starting mode anyway. Without the setting, after three refusals of its
  checker in a row it asks you, and by the same page that question can wait until you answer.
  `claude --dangerously-skip-permissions` (the same as `claude --permission-mode bypassPermissions`) asks
  almost nothing and shows a warning the first time. Its maker says to use it only on an isolated machine.
  What matters most: once the draw is started it lives apart from that session (built so and run so on Linux;
  NOT RUN on Windows, where the agent proves it once at the start). A waiting session does not stop a running
  draw; it only cannot mend one that stops.
- Disk. About 72 GB free on the drive of your user folder (an estimate; the tool reads the disk and says). If
  that drive is small, change the line HOME in the prompt, as `- HOME: D:/ctb-film` (any drive with the room;
  forward slashes, and no space in the name).
- Focus. The line FOCUS in the prompt says "as the cut has it". To change the focus blur of the six close
  shots, write a number there from 0 to 1 (1 is the same as now, 0.5 half, 0 none). A lower number changes the
  picture and draws faster. It is the one number of the picture that is yours to change at the paste. What each
  number costs, and the line TIME that goes with it, stand under "The price of the focus number" below.
- Node, git and ffmpeg. If one is missing the agent installs it by itself; the prompt gives it two ways to
  each. Windows may then ask whether the installer may change the PC: a click only you can give (NOT RUN by
  us, so "may"); the agent is told not to wait at it and to take a way that needs no click.
  Only if you would rather do it yourself, before you paste: try `node -v` (20 or newer), `git --version`,
  `ffmpeg -version`. For one that is missing, its row (the names READ on other projects' install pages, not
  run by us):
  `winget install --id OpenJS.NodeJS.LTS -e`, `winget install --id Git.Git -e`, `winget install --id Gyan.FFmpeg -e`.
  Then open a new PowerShell window, so that it knows them.
  Stay until the agent writes BRANDON: THE RUN IS ALIVE, as step 4 says. As far as we know nothing of
  Windows asks after the first trial frames are drawn (NOT RUN; how long that takes on your PC is NOT KNOWN).

## When you come back

- The film: `C:\Users\<you>\ctb-film\2160\out\Christmas Tree Builder - Silent Picture 60 fps - 3840x2160.mp4`
- The state, at any time: `C:\Users\<you>\ctb-film\STATUS.md`. It is written anew every half minute and gives the
  expected finish as a clock time, corrected as the draw goes.
- The proof: `ctb-film\report\PROOF-2160.md`. Each line says TRUE or FALSE: the size, the rate, the 4,080 frames,
  the 68 seconds, no frame missing, no black frame that the cut does not explain.
- If frames are missing at the end, the film is there all the same under a name that says INCOMPLETE, and the list
  of gaps is the first thing in STATUS.md.
- If the PC restarted, or the agent's session ended and the draw with it: open `STATUS.md` and type its last
  row, in any terminal and from any folder. It goes on at the first missing frame. Minutes are lost, no drawn
  frame.
- The film is silent by design. The music is laid under it afterwards, on our side, and only once you approve
  a first take.

## How long

Your card is an RTX 5080 by your word. Nothing of ours was ever drawn on it, so the HOURS on it are NOT KNOWN,
and we promise none. Our one figure for it is REASONED and not measured: about 7 and a half hours with one
browser (about 6 to 11 and a half).
What it rests on: the seconds a frame measured shot by shot on a far smaller card (a T4, Dec 16, at 1920 by
1080, at the final setting), times 4 for the pixels of 3840 by 2160 (an ESTIMATE; it may be 3 to 6), divided
by 3.7, the ratio of the two cards on PassMark's own pages: an average G3D Mark of 35,657 for the GeForce
RTX 5080 (https://www.videocardbenchmark.net/gpu.php?gpu=GeForce+RTX+5080&id=5721) and 9,730 for the Tesla T4
(https://www.videocardbenchmark.net/gpu.php?gpu=Tesla+T4&id=4211). A general benchmark is no measure of this
page. The true figure is the one in STATUS.md once the trial frames are drawn on your card; how many minutes
that takes is NOT KNOWN either. You need not stay for it. The tool tries by itself whether two or three
browsers at once draw the same picture faster.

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

The line TIME says what the agent may do about time without asking you. It has two forms.
- `TIME: however long it takes`. This is what stands there, and what silence means: it draws on, never stops
  for time, and its first report says the expected finish.
- `TIME: N hours, then FOCUS x`, for example `TIME: 12 hours, then FOCUS 0`. After the trial, just before the
  long draw, the agent reads the expected finish. If it lies more than N hours after the start, it stops the
  run once and starts it again with your number x, and writes both finishes into the report. The price of that
  restart is the trial a second time; how long the trial takes on your card is NOT KNOWN. It does this once.
  After it, it draws on however long it takes, and says so. It never makes the film smaller, slower or shorter
  for time.

## Known faults that ride into the draw

- The two metal caps: the cap of the red ball (frame 1198 of 4,080) and of the gold ball (frame 1884). At 3840 by
  2160 in software they stood in rounded blocks of about 8 pixels. On a card: NOT KNOWN. The agent writes down
  what it sees in those two frames.
- Four words of the film's look (near needles, quiet buds, twig brown, far fresh) are in the film but in none of
  the 18 pictures the card is checked against. The agent judges them by eye in 21 trial frames; no number does.
- That is our whole list tonight. No frame of 3840 by 2160 was ever drawn by us on a card, and the pinned cut
  was never drawn on any card. Older cuts were drawn on a T4 card at 1920 by 1080 on Dec 16 and 17.

Whether a known fault holds the draw is yours alone. With no word from you it draws as it stands.

## What we see, and what stays with you

The film and every frame stay on your PC. The tool pushes only a small report to the branch `pc/render-dec18`:
the status, the logs, what the agent changed, its questions, and two small proof sheets. The repository is
public, so those can be read by anyone. We answer on the branch `pc/answers-dec18`; the agent reads the answers
when they come and never waits for them.

## What is not proven

Here we ran the whole run from the one command to a proven film, killed it in the middle and took it up again.
That was on Linux, with a stand-in page, in software. It proves how the run behaves. It does not prove your PC.

The list of frames that are black on purpose (the fades) is measured on Preview 07, not on the pinned commit.

NOT RUN: Windows. This tool on a card (the recorder under it drew the older cuts on the T4). The start apart from
the terminal on Windows. Keeping the PC awake. Several browsers on one card.
Node: built and run on Node 20.20.2 on Linux; under Node 26 on Linux run once (its tests and one small rehearsal,
both whole). On Windows under any Node: NOT RUN; the agent may change the Node by itself if it stands in the way.

The agent's own permission checks: what we say of them is STATED by the tool's own pages and NOT RUN by us. By
those pages a session in auto mode can still wait for you after three refused commands in a row; the prompt
tells the agent how to keep out of that, and the setting named under Permissions spares it. Whether the
question of trust comes again for the folder the agent clones into is NOT FOUND on those pages. A start by
`claude -p` with `--permission-prompts none` never waits, by the same pages; they give no words for such a
start on Windows, so we do not offer it.
A restart of Windows by an update ends the draw until the last row of `STATUS.md` is typed again: nothing of
ours starts it by itself after a restart. No drawn frame is lost.
The agent's own usage allowance on your account over these hours is NOT KNOWN to us. If it runs out, the draw
goes on without the agent; when you are back, the last row of `STATUS.md` or a new paste takes it up.

So the first hour is where a fault is most likely. The agent has the freedom to mend it, and the status file
says what it met.
