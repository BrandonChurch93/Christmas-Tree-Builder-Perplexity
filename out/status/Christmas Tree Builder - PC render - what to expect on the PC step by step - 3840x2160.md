# Christmas Tree Builder: the film on your gaming PC, what you do

The picture: 3840 by 2160, 60 frames a second, 4,080 frames, 68 seconds, silent. Pinned commit (the code it draws): `5d1025ebd62c573c1a18d10401b2787c6bec9e8d`. The text you paste is kept one commit later, at `47955063c1578e390175bfc1ced6e1f85919a0b2`; that commit changes one line of the text and nothing else.

Your part before: the PC plugged in; about 72 GB free on the drive of your user folder (an estimate).

## Start

1. Open a NEW PowerShell window, not as administrator. It opens in your own folder; everything is typed there.
2. Type these four rows, one after the other.

   Row one:

   ```
   claude update
   ```

   Row two:

   ```
   claude -v
   ```

   Go on only if it reads 2.1.319 or newer. If it is still older after the update, use the second form of the fourth row (an older version does not know the setting).

   Row three:

   ```
   Set-Content ctb-claude.json '{ "permissions": { "denyInsteadOfPrompting": true } }' -Encoding ascii
   ```

   Row four:

   ```
   claude --permission-mode auto --settings ctb-claude.json
   ```

   If it says auto mode is not to be had on your account, the second form of the fourth row is:

   ```
   claude --dangerously-skip-permissions --settings ctb-claude.json
   ```

   The second form shows a warning the first time: accept it. If it asks whether you trust the folder, answer yes.
3. Open the attached file "text to paste", select all, copy, and paste it into that window. One paste. The second way, the same text shown plain: [the text as kept at 47955063](https://raw.githubusercontent.com/BrandonChurch93/Christmas-Tree-Builder-Perplexity/47955063c1578e390175bfc1ced6e1f85919a0b2/tools/pc/PROMPT.md) (copy everything below the row of three dashes).
4. Stay until the agent writes BRANDON: THE RUN IS ALIVE (minutes NOT KNOWN; the clone and the packages come first). Then walk away, and leave the window open: the agent on your PC stays at the run to the end and mends what stops. It installs Git, Node and ffmpeg by itself; Windows may then ask for a click (NOT RUN by us), and it is told not to wait there.

If it writes instead that its start was refused: close the window, open a new one, type the second form of the fourth row alone, and paste again.

The agent on your PC asks nobody on the way. It may mend, replace or go round anything of ours that fails on your PC, and it writes down each thing it changed and why. It holds only the picture: 3840 by 2160, 60 frames a second, 4,080 frames, the pinned commit, the focus number.

## When you come back

- The film: `C:\Users\<you>\ctb-film\2160\out\Christmas Tree Builder - Silent Picture 60 fps - 3840x2160.mp4`
- The state, at any time: `C:\Users\<you>\ctb-film\STATUS.md`, with the expected finish as a clock time.
- The proof: `ctb-film\report\PROOF-2160.md`. Each line says TRUE or FALSE.
- If frames are missing at the end, the film is there under a name that says INCOMPLETE.
- Silent by design: the music is laid under it afterwards, on our side, and only once you approve a first take.

If the session ended or the PC restarted: open STATUS.md and type its last row, in any terminal, from any folder. It goes on at the first missing frame. Minutes are lost, no drawn frame.

## How long

NOT KNOWN on your card; we promise none. REASONED, not measured: about 7 and a half hours (6 to 11 and a half). The first real figure stands in STATUS.md once the trial frames are drawn.

## Run by us

- At the pinned commit, Dec 18, 6:37 to 6:49 AM MT, on Linux with no graphics card: every step of the tool on a stand-in picture (960 by 540, 4,080 frames), from a fresh clone and a fresh home folder. It was ended from outside with 80 frames still to draw, then taken up at the first missing frame and brought to its end with its proof (MEASURED by the film builder).
- Not shown by that: Windows, the card, the real picture, a real install of the packages.
- Its stop failed on Linux: the tool said the run was ended while the step that draws lived on. On Windows the stop takes another road (READ in the code, NOT RUN). The agent on your PC has a note on it, on the branch `pc/answers-dec18`: after any stop it looks whether a draw still lives, ends it and starts again; no drawn frame is lost.

## Not run by us

- Anything on Windows. This tool on a graphics card. No frame of 3840 by 2160 on a card. The four rows (stated by the tool's own pages, not run). Keeping the PC awake.
- A restart of Windows by an update ends the draw until the last row of STATUS.md is typed again.
- So the first hour is where a fault is most likely; the agent is free to mend it and writes down what it met.
- The agent's own usage allowance on your account over these hours is NOT KNOWN to us. If it runs out, the draw goes on without the agent; when you are back, the last row of STATUS.md or a new paste takes it up.
- Known to ride into the draw: the metal caps of the red and the gold ball stood in small blocks in software (frames 1198 and 1884 of 4,080); on a card NOT KNOWN.
- The film stays on your PC; a small report goes to the public branch `pc/render-dec18`.

More, and the price of each focus number: [the fuller page in the repository](https://github.com/BrandonChurch93/Christmas-Tree-Builder-Perplexity/blob/47955063c1578e390175bfc1ced6e1f85919a0b2/tools/pc/FOR-BRANDON.md)

## At 60 frames a second: what moves in every frame

READ in the code by the film builder and the rooms builder, not measured: no two neighbouring frames were drawn and set against each other for this list.

- Drawn frame n is drawn at n/60 of a second, with the shutter of 60 a second.
- Moves in EVERY drawn frame: the camera, the focus and the blur of motion; the lamps (twinkle, chase and fade); the colours racing up the tree in shot 5; the ornaments popping on in shot 7; the photo print and the end card; the grain; the fire (the flame, the glow on the brick, the coals) and the snow in the window.
- Moves only in every SECOND drawn frame: the interface alone, in shots 5, 7, 19 and 20 (the panel and its cards, the ring on the chosen card, the tag on the hung ball, the lights-out switch, the photo sign, and their fades). They are short fades; nothing of it travels across the frame. The tag in shot 7 is the one row MEASURED: steady over frames 1200 to 1439 of 4,080 (the rooms builder).
- Stands still on purpose: the picture inside the photo print. It is the photo.
