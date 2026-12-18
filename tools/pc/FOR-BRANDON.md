# The film on your PC: one page for Brandon

## What you do

1. On the gaming PC, plugged in, open Claude Code in any folder (the prompt clones into `C:/ctb` by itself).
2. Paste the prompt: everything below the line in `tools/pc/PROMPT.md`. It is one paste.
3. Walk away, and leave the Claude Code window open: it stays at the run to the end and mends what stops.

Claude Code asks nobody on the way. It may mend, replace or go round anything of ours that fails on your PC, and
it writes down each thing it changed and why. It holds only the picture: 3840 by 2160, 60 frames a second, 4,080
frames, the pinned commit, the focus number.

## Three things only you can settle, before you paste

- Permissions. If Claude Code is set to ask you before it runs a command, the run waits at that question until
  you are back. Whether it may run commands without asking is your setting in Claude Code, not ours.
  STATED by Anthropic's page https://code.claude.com/docs/en/permission-modes (read by us on Dec 18, not run by
  us), two ways to start it, and the choice is yours:
  `claude --permission-mode auto` runs "everything, with background safety checks" and is their mode for long
  tasks. It needs a supported model, an organization can turn it off, and from version 2.1.283 on it is the
  starting mode anyway.
  `claude --dangerously-skip-permissions` (the same as `claude --permission-mode bypassPermissions`) asks almost
  nothing and shows a warning the first time. Anthropic says to use it only on an isolated machine.
  Neither is our advice.
- Disk. About 72 GB free on the drive of your user folder (an estimate; the tool reads the disk and says). If
  that drive is small, change the line HOME in the prompt, as `- HOME: D:/ctb-film` (any drive with the room;
  forward slashes, and no space in the name).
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
once draw the same picture faster. It may run through the night and longer. We promise no hours. The first real
figure stands in STATUS.md once the first trial frames are drawn on your card; how many minutes that takes is
NOT KNOWN either. You need not stay for it.

## Known faults that ride into the draw

- The two metal caps: the cap of the red ball (frame 1198 of 4,080) and of the gold ball (frame 1884). At 3840 by
  2160 in software they stood in rounded blocks of about 8 pixels. On a card: NOT KNOWN. Claude Code writes down
  what it sees in those two frames.
- Four words of the film's look (near needles, quiet buds, twig brown, far fresh) are in the film but in none of
  the 18 pictures the card is checked against. Claude Code judges them by eye in 21 trial frames; no number does.
- That is our whole list tonight. Nothing was ever drawn by us on a card.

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

NOT RUN: Windows. A card. The start apart from the terminal on Windows. Keeping the PC awake. Several browsers on
one card.

So the first hour is where a fault is most likely. Claude Code has the freedom to mend it, and the status file
says what it met.
