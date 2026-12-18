# The film drawn on Brandon's MacBook Pro: the text he pastes

Decisions (852) and (853), Dec 16, 2026. Written by the film builder for the lead. By the pattern of the film finish skill's Mac render handoff: two steps, step 2 sent only after step 1's report is read. Nothing here has run on a Mac.

## For the lead, before it goes out

1. Three files lie tracked in one folder, `tools/mac/`, in one commit on top of 73acc983:
   - `tools/mac/render.mjs`: your recorder, a copy of `out/work/gpu/render/render.mjs` (that file's sha256: `5c3e34059a27bdff98c8616eed4da9b12049e4e624b04c7d87571b08b8e0c5cc`) that differs from it by one word alone, `CTB_FRAME_TRIES`, added Dec 18 for the PC's draw (decision (1249)): where the word is not given, as here, a frame is tried as it always was. The copy's sha256: `ffef789c717c4a65041e680276efea0c34b0cde3b1ac09384146c467816b52c1`. The check prints the sum of the copy it finds.
   - `tools/mac/film.sh`: the wrapper. It ends no program but its own browser: every browser it opens carries the word `--ctb-film-pass=p<number of the run>p`, and a browser left behind is ended by that word alone (decision (853), mend A).
   - `tools/mac/MAC-RENDER-HANDOFF.md`: this text.
2. Set the film's words in ONE line of `film.sh`, the line that begins `QUERY=`. It holds decision (832)'s words and the two of decision (912) today: `look=all,nearneedle,quietbud,twigbrown,roundblade,bladegreen`, with `format=hd`, `scene=blockout` and `fps=60`. The two new words belong to the fifty-fifth cut; a build that does not know a word passes it by, so a copy of `film.sh` with the four older words goes on working as it did.
3. Fill the mark `HEAD-OF-MAIN-AFTER-THE-53RD-CUT` in both texts below (three places) with the whole hash of a pushed commit that holds the three files. The mark is the lead's to fill.
4. The texts are the two blocks below. Send the first; read its report; then send the second.

## Step 1, the check (draws no film)

```
You are helping render a film on this Mac. Another agent leads the project remotely and cannot see this
machine. Work on your own. Ask me only for a password or a system permission prompt.

Rules
- Do not edit any file in the project repo, and do not fix code, build or shader errors yourself. Capture the
  full error text; the remote team fixes it at the source.
- Do not commit or push anything.
- Do not quit, stop or end any other program on this Mac, whatever it is.
- Run only the commands below, in this order. Do not try other flags, other tools or another browser.
- If a command fails, stop there and report the whole error text. Do not go on to the next command.

Step 1: check (draws no film)

1. Record these, each with its output:
   sw_vers
   sysctl -n machdep.cpu.brand_string
   sysctl -n hw.memsize
   node -v
   ffmpeg -version | head -1
   df -h ~
   pmset -g batt | head -1
   Node must be 20 or newer and ffmpeg must be present. If one is missing: brew install node ffmpeg
   The Mac must be on its charger.
   Say also whether another render or other heavy job runs on this Mac now, and name it:
   ps -Ao pcpu,comm | sort -rn | head -8
   Do not end it. If one runs, say so first in the report: the check's seconds are worth little on a shared chip.

2. See that this Mac's git reaches the project. The repo is private:
   git ls-remote https://github.com/BrandonChurch93/Christmas-Tree-Builder-Perplexity.git HEAD
   If this fails, stop at once and report the whole error. Do not try another way in.

3. Get the project and build it, starting from the home folder:
   cd ~
   git clone https://github.com/BrandonChurch93/Christmas-Tree-Builder-Perplexity.git
      (if the folder exists already, skip the clone)
   cd ~/Christmas-Tree-Builder-Perplexity
   git fetch origin
   git checkout --detach HEAD-OF-MAIN-AFTER-THE-53RD-CUT
   git rev-parse HEAD
      (this must print HEAD-OF-MAIN-AFTER-THE-53RD-CUT; if not, stop and report)
   npm ci
   npx playwright install chromium
   VITE_CTB_REVIEW=1 npm run build
      (with that word before it, exactly so: it is the build that has drawn this film before)
   ls dist/index.html tools/mac/film.sh tools/mac/render.mjs
      (all three must be listed; if not, stop and report)

4. Run the check. It draws 14 single frames at 1920 by 1080 and no film. It takes about 10 minutes when the
   first way of drawing works, and up to 30 if it has to try all three. Start it detached, so that it does not
   end with a command's time limit:
   mkdir -p ~/ctb-film
   screen -dmS ctbcheck sh -c 'cd ~/Christmas-Tree-Builder-Perplexity && sh tools/mac/film.sh check > ~/ctb-film/check.log 2>&1'
   Then look once a minute until the last line begins with "=== END OF THE CHECK" or with "STOPPED":
   tail -3 ~/ctb-film/check.log
   Do not start it a second time while it runs (screen -ls shows ctbcheck while it does).

Report for step 1: print one block I can copy, with the outputs of 1 (the chip, the memory, and whether another heavy job ran), the result of 2, the commit hash of 3
and whether npm ci, the browser install and the build each ended without error, and then the WHOLE of
~/ctb-film/check.log:
   cat ~/ctb-film/check.log
Say also that the 14 trial pictures lie in the folder "CTB Mac check" on the Desktop, for me to attach in the
chat with the remote team. Then stop and wait. Draw no film.
```

## Step 2, the draw (sent separately, after the check's report is read)

```
This follows the check you ran on this Mac for the Christmas Tree Builder film. The remote team has read its
report. Now the film is drawn: 4,080 frames at 1920 by 1080, the even ones first, then the odd, then one
silent film. It runs for hours.

Rules, as before
- Do not edit any file in the project repo, and do not fix code, build or shader errors yourself. Capture the
  full error text; the remote team fixes it at the source.
- Do not commit or push anything.
- Do not quit, stop or end any other program on this Mac, whatever it is.
- Run only the commands below. Do not try other flags.
- Lay no music or sound on the film. The remote team lays the sound.

Step 2: draw

5. The Mac stays on its charger, with the lid open, until the film is joined. Check, then start the draw
   detached and kept awake:
   pmset -g batt | head -1
   cd ~/Christmas-Tree-Builder-Perplexity && git rev-parse HEAD && df -h ~
      (the hash must be HEAD-OF-MAIN-AFTER-THE-53RD-CUT; if not, stop and report)
   screen -dmS ctbfilm sh -c 'cd ~/Christmas-Tree-Builder-Perplexity && caffeinate -is sh tools/mac/film.sh draw >> ~/ctb-film/draw.log 2>&1'

6. Watch it every 30 minutes, with these three lines and no others:
   screen -ls
   tail -4 ~/ctb-film/draw.log
   cd ~/Christmas-Tree-Builder-Perplexity && sh tools/mac/film.sh status
   The frames lie outside the repo, in ~/ctb-film/frames, about 3.8 MB each, about 16 GB for the whole film.
   The draw stops itself if the free disk falls under 10 GB.

7. If it stops (the log's last line begins with "STOPPED", or screen -ls no longer shows ctbfilm before the
   log says "=== THE FILM IS JOINED"): run the screen line of 5 once more, exactly as it is. Every frame
   already saved is kept and skipped; only the missing ones are drawn. If it stops a second time at the same
   place, do not start it a third time: report the last 40 lines of ~/ctb-film/draw.log and, if the log names
   one, the last 40 lines of the pass's own log in ~/ctb-film/log/.

8. When the even frames are whole, the log says "THE EVEN FRAMES ARE WHOLE" and a film at 30 frames a second
   is copied to the Desktop, folder "Christmas Tree Builder". Tell me at once when that file is there: it is a
   whole film already. The draw goes on with the odd frames by itself.

9. When the log says "=== THE FILM IS JOINED", the folder "Christmas Tree Builder" on the Desktop holds:
   Christmas Tree Builder - Silent Picture 30 fps - 1920x1080.mp4
   Christmas Tree Builder - Silent Picture 60 fps - 1920x1080.mp4
   Christmas Tree Builder - Silent Picture 60 fps Share - 1920x1080.mp4
   The join is made by the script with this command, once for each film (crf 18 for the 30, 16 for the 60, 20
   with "-maxrate 20M -bufsize 40M" for the Share):
   ffmpeg -y -loglevel error -framerate 60 -start_number 0 -i ~/ctb-film/frames/f%05d.png -frames:v 4080 -an
     -r 60 -c:v libx264 -preset medium -crf 16
     -vf scale=out_color_matrix=bt709:out_range=tv,format=yuv420p,setparams=color_primaries=bt709:color_trc=iec61966-2-1:colorspace=bt709:range=tv
     -colorspace bt709 -color_primaries bt709 -color_trc iec61966-2-1 -color_range tv -movflags +faststart <file>
   Do not run it yourself. If the frames are whole and only the join failed, run:
   cd ~/Christmas-Tree-Builder-Perplexity && sh tools/mac/film.sh join >> ~/ctb-film/draw.log 2>&1

10. Check each of the three files:
   ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames,pix_fmt,color_space,color_transfer,color_primaries,color_range:format=duration,size -of compact "<file>"
   The 60 must read 1920, 1080, 60/1 and 4080 frames; the 30 must read 30/1 and 2040 frames.

Cleanup: none yet. The frames in ~/ctb-film/frames stay until the remote team says they may go.

Report for step 2: print one block with the last 40 lines of ~/ctb-film/draw.log, the three ffprobe lines,
   ls -l ~/Desktop/"Christmas Tree Builder"/
   df -h ~
and the hours it took. Say that the three films lie in the folder "Christmas Tree Builder" on the Desktop.
```

## The disk plan, in numbers

- Frames: 4,080 PNG files of about 3.8 MB (MEASURED on the card's frames of j03: 3.74 to 3.96 MB) = about 15.5 GB, in `~/ctb-film/frames`.
- The three films: under 1 GB together (ESTIMATE; the card's share film of r01 was 97.8 MB, MEASURED).
- The clone with its tools and the browser: about 2.5 GB (MEASURED here: 0.4 GB of git, 1.7 GB of node_modules, 0.4 GB of the browser).
- So about 19 GB in all. The check stops under 40 GB free; the draw stops itself under 10 GB free. Well under the pattern's 150 GB.

## How a stop goes on

The recorder skips a frame already saved (render.mjs, line 129). The wrapper draws the film in its 13 spans, even frames first, one browser to a span, and before each span counts what is missing: a span that is whole is passed over. So the same command goes on where it left, and no frame is drawn twice.

## How the silent film comes back

The Share copy (about 100 MB) Brandon attaches in the chat, as he does the 14 trial pictures. The fine copy (size not known, likely 200 to 600 MB) by a way that needs no account of ours: a release on his own private repo, made in his browser (Releases, Draft a new release, drag the file onto it; GitHub takes 2 GB a file), which the lead fetches with gh.
