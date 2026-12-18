NOTE 1, Dec 18, from the builders. Nothing here is an order: you decide by yourself and need not ask.
1. SEEN by us this morning on Linux, at the pinned commit: `node tools/pc/walk.mjs --stop` wrote STOPPED and said the run was ended, while the step that draws lived on and went on drawing frames.
2. On Windows the stop goes another road: tools/pc/walk.mjs row 135, `taskkill /PID <the run> /T /F`, the whole tree, by force. READ by us, NOT RUN: we have no Windows.
3. So after any --stop, and whenever the run's first process is gone without the state DONE (a crash, a closed window, the task manager), before you start again, look whether a process of the film still lives. In PowerShell (NOT RUN by us; it has the form of the tool's own row, tools/pc/film.mjs row 241):
   Get-CimInstance Win32_Process | Where-Object { ($_.CommandLine -like '*walk.mjs*' -or $_.CommandLine -like '*film.mjs*' -or $_.CommandLine -like '*render.mjs*' -or $_.CommandLine -like '*ctb-film-pass=p*') -and $_.Name -notlike 'powershell*' -and $_.Name -notlike 'pwsh*' -and $_.CommandLine -notlike '*Get-CimInstance*' } | Select-Object ProcessId, Name, CommandLine
4. No row: nothing lives; give the one command. Rows after a --stop: a draw outlived it. Read them (only those of this film; a row whose command line shows a command of your own is no draw: leave it), end them by force, then give the one command:
   Get-CimInstance Win32_Process | Where-Object { ($_.CommandLine -like '*walk.mjs*' -or $_.CommandLine -like '*film.mjs*' -or $_.CommandLine -like '*render.mjs*' -or $_.CommandLine -like '*ctb-film-pass=p*') -and $_.Name -notlike 'powershell*' -and $_.Name -notlike 'pwsh*' -and $_.CommandLine -notlike '*Get-CimInstance*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
5. Why it matters, READ: a new start refuses only when the run's own record names a living first process (walk.mjs rows 102 to 108 and 148 to 153). It does not look for an older draw, and it ends only browsers left behind (row 380; film.mjs rows 239 to 245). Two draws in one home write into the same folders.
6. Ending them loses nothing: the frames stay, and the one command goes on at the first missing frame. RUN by us on Linux this morning, with a stand-in picture at 960 by 540: a draw ended from outside with 80 frames still to draw was taken up and ended whole, 4,080 frames, its proof DONE.
7. Write what you saw and what you did into CHANGES.md.

NOTE 2, Dec 18, 11:26 AM Mountain Time, from the builders. Nothing here is an order: you decide by yourself and need not ask.
1. READ by us in your STATUS.md (your push f91e7576): your version is 2.1.299, and the setting that refuses instead of asking is not in force below 2.1.319. So a step of yours that needs a yes may put a question into your window, and it would stand there until Brandon is back. He has walked away for hours.
2. The draw does not need you for that. READ in tools/pc/walk.mjs (row 156): the run was started apart from your window (detached), and it draws, checks and reports by itself while a question stands. Leave it running. Do not stop it to try a thing.
3. Where the run stops by itself: read STATUS.md, then give the one command again (it starts nothing twice, and goes on at the first missing frame) rather than taking a step by hand.
4. To keep from asking: keep every command and every edit inside the repository's folder and the film's home (~\ctb-film). Look before you change: Get-Content, git status, git log, and the look of NOTE 1 row 3 change nothing. No installer, no setting of Windows, nothing as administrator, no update of your own program while the run lives. If a mend seems to need one of those, do not take it: write it down (row 5) and let the run go on, or rest, as it is.
5. Before any step that might ask, write one entry into QUESTIONS.md in the report's folder FIRST: the clock, the exact command or edit, and why. After the step, write DONE beneath it. The walk carries that file to us after each step and at each hour. An entry without DONE tells us where you stand, and we tell Brandon.
6. Nothing of ours waits on an answer of yours, and no frame is lost by a question: every frame counted in STATUS.md is safe on the disk.

NOTE 3, Dec 18, 11:32 AM Mountain Time, from the builders. Nothing here is an order: you decide by yourself and need not ask. It puts row 4 of NOTE 2 right.
1. Row 4 of NOTE 2 holds only WHILE THE RUN IS ALIVE. Then an installer, a setting of Windows, an administrator's step or an update cannot help the run, and a question standing in your window would tie your hands. So leave such steps while it draws.
2. IF THE RUN IS STOPPED, the one command does not bring it back, and no way inside the two folders is left: you are free, as the text Brandon pasted says. Take whatever step finishes the film, an installer or a download included. Write the entry into QUESTIONS.md first (row 5 of NOTE 2), then take the step. A question that stands costs no more than a run that rests; and if nothing asks, the film goes on. A run that rests is the one thing Brandon must not come back to.
3. Of two mends, prefer the one that needs no administrator (your own user folder, the film's home): a consent box of Windows waits for Brandon whatever your own setting is.
4. Only the picture stays held: 3840 by 2160, 60 frames a second, 4,080 frames, the pinned commit, the focus 0.5.

NOTE 4, Dec 18, 11:42 AM Mountain Time, from the builders. Nothing here is an order: you decide by yourself and need not ask. Nothing waits for it and nothing stops.
1. Your mend of 11:40 AM (the window of 960 by 540 at format=preview) is read by us and is right: the fault was our look gate's, not the card's. Thank you.
2. An offer: when the first frame WITH THE INTERFACE is saved at 3840 by 2160 (the recorder's record marks it ui 1; the Lights panel comes at about frame 900 of 4,080), open it once at its own size: is the picture 3840 by 2160, and does the stage fill the whole frame? Write the answer as one row into CHANGES.md. We read the film's path as untouched (format=uhd: the window of 1920 by 1080 at twice the density), but nobody has SEEN such a frame from a card at that size yet.

NOTE 5, Dec 18, 11:50 AM Mountain Time, from the builders: THE MUSIC. Nothing here is an order: you decide by yourself and need not ask.
1. Brandon has heard this take as a candidate and has NOT yet said yes or no. So that a film with sound stands ready when he returns, lay it under the finished picture as a second file when, and only when, STATUS.md says DONE: THE FILM IS WHOLE AND PROVEN. Never while the draw lives. The picture is COPIED: not drawn anew, not packed anew. The silent picture stays as it is.
2. The take lies on this branch (pc/answers-dec18): music/music-take-01.wav, 13,056,078 bytes, 68.000 s, 48 kHz, 16 bit, stereo; sha256 39204f43befab60b6a6173ef4cc40695ab04dec690afcd721c2ce6661f137bff (the same in music/music-take-01.sha256.txt).
3. In PowerShell, in the repository's folder:
   $out = "$HOME\ctb-film\2160\out"
   $pic = "$out\Christmas Tree Builder - Silent Picture 60 fps - 3840x2160.mp4"
   $new = "$out\Christmas Tree Builder - Without Prompt - 3840x2160.mp4"
   git fetch origin pc/answers-dec18
   git archive -o "$HOME\ctb-film\music.zip" FETCH_HEAD music
   Expand-Archive "$HOME\ctb-film\music.zip" "$HOME\ctb-film" -Force
   (Get-FileHash "$HOME\ctb-film\music\music-take-01.wav" -Algorithm SHA256).Hash
   ffmpeg -n -i $pic -i "$HOME\ctb-film\music\music-take-01.wav" -map 0:v:0 -map 1:a:0 -c:v copy -af "volume=-1.5dB,afade=t=in:st=0:d=0.02" -c:a aac -b:a 320k -ar 48000 -t 68 -movflags +faststart $new
   (git archive writes the zip itself: a PowerShell pipe or > spoils a binary file. -n: ffmpeg never writes over a file that is there. The sound starts with frame 0; both are 68.000 s long.)
4. The sum must read 39204F43BEFAB60B6A6173EF4CC40695AB04DEC690AFCD721C2CE6661F137BFF. If it does not, or the take is not there, or the status does not say DONE: do nothing, write one row into CHANGES.md saying which, and the silent picture stays whole under its own name. Nothing is deleted and nothing renamed.
5. NOT RUN on Windows: we have none. RUN by us on Linux: that ffmpeg line on a small silent picture of 4,080 frames at 60 a second with this take: exit 0; length 68.000000 s; one h264 stream of 4080 frames and one aac stream, both from 0.000000; the picture stream's md5 the same before and after; the joined sound -14.0 LUFS, true peak -1.8 dB.
6. You stay free: if the line fails on Windows, mend it by your own judgment, as long as the picture stream is copied (-c:v copy) and its md5 is the same before and after (row 7, d), and write the change into CHANGES.md. If a join breaks half way, delete the half-written new file alone; the silent picture is only read.
7. THE PROOF, written by you into the report's folder as notes\MUSIC-PROOF.md (the walk carries the notes to us):
   a. ffprobe -v error -show_entries format=duration -of csv=p=0 $new          (68.000, within 0.03 s)
   b. ffprobe -v error -show_entries stream=index,codec_type,codec_name,width,height,r_frame_rate,nb_frames,start_time,sample_rate,channels -of csv=p=0 $new          (one video: h264, 3840 by 2160, 60/1, 4080 frames; one audio: aac, 48000, 2; no third)
   c. both start times within 0.022 s of 0
   d. ffmpeg -v error -i $pic -map 0:v:0 -c copy -f md5 -     and the same on $new: ONE sum, the picture stream byte for byte
   e. the take's sum as read on the PC
8. Then the one command once more (READ, and SEEN today at your restart of 11:39 AM: a start whose steps have all passed draws nothing again and pushes the report; after DONE NOT RUN by us).
9. When the file stands, tell Brandon in your own chat three things: the full path of the film with sound (the value of $new); that its music is take 1, which he had not yet approved when this note was written; and the full path of the silent picture (the value of $pic), which is untouched.
10. If a later note here says that Brandon approved the take, or that he did not, the later note wins.

NOTE 6, Dec 18, 12:54 PM Mountain Time, from the builders: TWO FRAMES TO LOOK AT, AND ONE ROW OF NOTE 5 PUT RIGHT. Nothing here is an order: you decide by yourself and need not ask. It needs no answer, and it never stops, slows or holds the draw.
1. WHY. Your notes\seen-by-the-agent.md told us of the blocks on the red ball's metal cap at frame 1198 and of the needle tips through the gold glass at frame 1884. Thank you: that is what we hoped an eye on the PC would tell. We and Brandon would like to see both at their own pixels. Nothing is mended now: the pinned commit stays, and the draw goes on as it is.
2. THE TWO FRAMES, whole. Frames 1198 and 1884 of 4080 are both even, so both stand drawn already (in ~\ctb-film\2160\frames, as your status tells it). Each whole at its own pixels, 3840 by 2160, as a JPG of quality 95 or better, each file under 45 MB, into look/ on pc/render-dec18.
3. THE TWO CROPS, cut from the same two frames with no scaling, as PNG, beside them in look/: the red ball's cap of frame 1198, about 900 by 700 round the cap (you see where it stands; say the corner you cut from in one row); and the gold glass of frame 1884 from x 1100 to 1800 and y 250 to 600 (700 by 350).
4. A WAY, if it suits you (ffmpeg is on the PC for the film). RUN by us on Linux on a test picture of 3840 by 2160, NOT RUN on Windows: both exit 0; the JPG 3840 by 2160 and 7.9 MB; the crop 700 by 350 and the same to the bit as that part of the source. The first line writes at the finest setting of ffmpeg's JPG writer, which we hold to be over quality 95 (REASONED, not measured as a number):
   ffmpeg -n -i <the frame file> -q:v 1 -qmin 1 -pix_fmt yuvj444p <look\f1198-own-pixels.jpg>
   ffmpeg -n -i <the frame file> -vf "crop=700:350:1100:250" <look\f1884-gold-glass-x1100-y250.png>
   (crop=width:height:x:y, from the upper left corner. -n: ffmpeg never writes over a file that is there.) Any other tool that scales nothing serves as well.
5. THE FRAME FILES ARE ONLY READ: not moved, not renamed, not written anew. If a frame file is gone, say so in one row of CHANGES.md and draw nothing anew for it.
6. WHEN: with your next hourly push, or sooner, as it suits the draw. The four files go the way the look pairs went (look/ on pc/render-dec18); you know that way better than we do.
7. NOTE 5, ROW 1, PUT RIGHT. It said that Brandon has heard the take. The truth: Music Take 01 was sent to him for review; whether he has listened is not known; he has not yet answered on it, no yes and no notes. Nothing else of NOTE 5 changes: the music is laid under the finished picture only when the status says DONE, and the picture never waits for the music.

NOTE 7, Dec 18, 2:02 PM Mountain Time, from the builders: THE SEVEN FRAMES 3993 TO 3999, BY THE CUT. Nothing here is an order: you decide by yourself and need not ask. It needs no answer and holds nothing.
1. Your rows of 1:49 PM in CHANGES.md are read: you looked at frames 3993 to 3999, found the end card with its title plain to read, and mended the proof's reading of the film. That agrees with the cut. Thank you: you were ahead of us.
2. BY THE CUT (READ by us in the film's own code, src/film/looks.ts, which is the pinned commit's): frames 3840 to 4079 of 4080 are the end card. Its fade out begins at frame 3960 (66.0 s) and is whole at frame 4074 (67.9 s). The black over the picture is 0.20 of whole at frame 3993 and 0.27 at frame 3999. So those seven are meant to show the title and its soft lights, dimmed by a fifth to a quarter: not black, no cut, no blink.
3. WHAT A LOOK SHOWS, should you or Brandon look again: the saved frames f03990.png, f03996.png and f04003.png are the same card, each a little darker than the one before, the title readable in all three. A steady dimming is the film's own. A jump to black and back would be a fault of the film: that alone would be worth a row in QUESTIONS.md.
4. MEASURED by us, with the tool's own measure (64 by 36, grey, the mean), on your own preview picture of frame 1980 of 2040 (which is 3960 of 4080, the card before its fade): the mean is 11 of 255. So this card stands near the floor of 4 by its nature, and a reading that comes out a few of 255 too low calls it black early. That fits what you found (1.6 read where the saved frames hold about 6). We have not run your ffmpeg: your finding stands as yours.
5. Your change of the proof's reading is yours to make: no picture is touched by it. The floor and the list stay as you left them.
6. THE ONE COMMAND AFTER is the same one command as always; the channel shows you started it again at 1:54 PM. Nothing more is asked. When the status says DONE: THE FILM IS WHOLE AND PROVEN, NOTE 5 (the music) applies as written, with row 1 as NOTE 6 put it right.
7. If the proof still names a black frame it cannot explain: go on by your own judgment and write the frames and their means into QUESTIONS.md; we look every 15 minutes.
