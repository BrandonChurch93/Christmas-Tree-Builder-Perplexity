# The film on your PC: one page for Brandon

## What you do

1. On the gaming PC, plugged in, open Claude Code in any folder.
2. Paste the prompt: everything below the line in `tools/pc/PROMPT.md`. It is one paste.
3. Walk away.

Claude Code asks nobody on the way. It may mend, replace or go round anything of ours that fails on your PC, and
it writes down each thing it changed and why. It holds only the picture: 3840 by 2160, 60 frames a second, 4,080
frames, the pinned commit, the focus number.

## Three things only you can settle, before you paste

- Permissions. If Claude Code is set to ask you before it runs a command, the run waits at that question until
  you are back. Whether it may run commands without asking is your setting in Claude Code, not ours.
- Disk. About 72 GB free on the drive of your user folder (an estimate; the tool reads the disk and says). If
  that drive is small, change the line HOME in the prompt, as `- HOME: D:/ctb-film` (any drive with the room).
- Focus. The line FOCUS in the prompt says "as the cut has it". To change the focus blur of the six close
  shots, write a number there from 0 to 1 (1 is the same as now, 0.5 half, 0 none). A lower number changes the
  picture and draws faster. It is the one number of the picture that is yours to change at the paste.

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

NOT KNOWN for your card. REASONED from a smaller card (a T4, measured at 1920 by 1080): about 28 hours at 3840 by
2160 with one browser. A stronger card is faster, and the tool tries by itself whether two or three browsers at
once draw the same picture faster. The real figure stands in STATUS.md after the first trial frames.

## What we see, and what stays with you

The film and every frame stay on your PC. The tool pushes only a small report to the branch `pc/render-dec18`:
the status, the logs, what Claude Code changed, its questions, and two small proof sheets. The repository is
public, so those can be read by anyone. We answer on the branch `pc/answers-dec18`; Claude Code reads the answers
when they come and never waits for them.

## What is not proven

Here we ran the whole run from the one command to a proven film, killed it in the middle and took it up again.
That was on Linux, with a stand-in page, in software. It proves how the run behaves. It does not prove your PC.

The list of frames that are black on purpose (the fades) is measured on Preview 07, not on the pinned commit.

NOT RUN: Windows. A card. The start apart from the terminal on Windows. Keeping the PC awake. Several browsers on
one card.

So the first hour is where a fault is most likely. Claude Code has the freedom to mend it, and the status file
says what it met.
