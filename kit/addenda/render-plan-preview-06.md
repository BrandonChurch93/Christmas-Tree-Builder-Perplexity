# Render plan: Preview 06, the film at 1920 by 1080 and 60 frames a second

Written by the lead on Dec 16, 2026, in the hundred-and-tenth run, for Brandon's word of 11:00 AM MT, Dec 16 (word for word under "Notes from Brandon" in `kit/PROGRESS.md`). This is a preview of the current look from start to finish. It is not the final film: the final film's resolution and where it is drawn stay Brandon's to say.

## What is drawn

- The whole cut: 21 shots, 68.0 seconds, 120 beats a minute. At 60 frames a second that is 4,080 frames (the film's grid today is 2,040 frames at 30).
- Size 1920 by 1080, the final tier (32 samples a frame).
- Source: the newest checked build (the fifty-second cut) with the film builder's step to 60 frames a second merged in a private copy and built in the normal way. The exact head is named in the status that delivers the film. STATED by its builder: the step to 60 frames stands near 12:20 PM MT, Dec 16.
- Sound: music take 1 laid under the picture at no new credit, and kept beside it as its own file. No With Prompt cut.

## Where

- ONE managed graphics card, a Tesla T4, by Brandon's words "Use one." Several pages share the one card. No larger card and no second card without his word.
- MEASURED by the probe of 11:13 to 11:19 AM MT, Dec 16 (its files are in `out/work/gpu/probe`): the browser there draws by the card (ANGLE on the NVIDIA card, OpenGL ES 3.2), not in software; no context was lost and no page error came; a frame at the final tier takes 1.4 s in the mean with its saving (0.8 s to draw, 0.6 s to save; frames with the interface about 2 s); the card's own use was 1.9 in 100 in the mean and 700 MiB at the most, so the cost is the processor's.

## How

- Offline, frame by frame, each frame asked by its number. Even frames first, then odd, so a film at 30 frames a second stands as a checkpoint after the first pass.
- Clean frames come from the page's own picture. Frames of the six interface shots (5, 7, 13, 14, 19, 20) are taken as pictures of the page with its animations stilled.
- PNG frames stay on the card's temporary disk (about 15 GB at 2.5 to 4.6 MB a frame). Only the films, a list of sums, a record and a sheet are committed to the job's store, under `render/r01`.
- Encoded at 60 frames a second as H.264, yuv420p, with fast start.
- One representative unit first on the 60 frames build (a few frames of each kind of shot), then the whole.
- Submitted once. Never submitted again to learn a status: progress is read from the job's own lines.

## Time and spend

- ESTIMATE: 4,080 frames at 1.4 s are about 96 minutes on one page; with six pages on the one card about 20 to 30 minutes of drawing, then the encode.
- MEASURED at 11:20 AM MT, Dec 16: the recorded spend on the card this period reads 3,769 of a cap of 50,000 credits. The reading may lag.

## Delivery

- Files come back through the job's own return, in parts, each with its sha256. MEASURED twice: the file command cannot read this store.
- The film is named "Christmas Tree Builder - Preview 06 - (a plain description) - 1920x1080" and shared in the chat, with the open defects named by shot.

## Open defects seen on the probe's sheet (Screenshot 528)

- Shot 4: flat cream bulbs close to the lens.
- Shots 13 to 18: Themes, the tree types, the Dark Studio and the Cabin are stand-ins (release A holds one room and one tree).
- The lights: not judged.
