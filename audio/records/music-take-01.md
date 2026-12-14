# Music take 1

Status: NOT APPROVED. Not heard by anyone yet. How it sounds is UNKNOWN until Brandon listens; a model cannot hear. Shared with him for review on Dec 14, 2026 as "Christmas Tree Builder - Music Take 01 - 68 second instrumental at 120 beats a minute", with Preview 05 (the blockout film of Preview 04, picture unchanged, with the take laid under it from the first frame), a file with a click on every beat of the measured grid, and Screenshot 389 (the beat map).

## How it was made

- Dec 14, 2026, 10:08 AM MT: one paid call to ElevenLabs, the service's music model with the id `music_v2_5`, from a composition plan of eight chunks (Intro 8 s, Lights 8 s, Groove 12 s, Build 4 s, Drop 8 s, Swaps 8 s, Rooms 8 s, Outro 12 s; 120 beats a minute, four beats to the bar, D major), seed 20261213, the sound asked as 48 kHz 16 bit stereo, the song stored at the service so parts can be mended later (song id `s3so36pVNKrRSFw4tpIz`). The answer came at the first try, http 200, in 10.7 s.
- The body as sent, word for word: `audio/records/music-take-01-body.json`.
- Cost: 935 credits, MEASURED by the account's used count read free of charge just before and just after the call (73,302 and 74,237; another project on the same account could add to that difference). STATED before the call by the service's pricing page: about 1,020. Budget: 3,000 credits by Brandon's word of Dec 14, 2026, 10:05 AM MT. Running total 935, 2,065 left.
- Rule kept: no second take before Brandon has heard this one.

## Files

On the build machine only, never committed (the ignore file holds the takes folder and every sound file under `audio/`):

- `audio/takes/music-take-01.pcm`: the answer untouched, 13,056,000 bytes, sha256 `fae79889beac3d7216f92a8b93b9b8435fcb38f7903157e862ca76e0a2d41942`.
- `audio/takes/music-take-01.wav`: the same samples with a header, sha256 `39204f43befab60b6a6173ef4cc40695ab04dec690afcd721c2ce6661f137bff` (the hash the map holds).
- For listening only, both 1.5 dB lower than the take: the shared mp3 and the sound of Preview 05.

Committed: `audio/map/take-01/map.json` and `map.png` (the map), this record and the body as sent.

## Measured

All MEASURED on Dec 14, 2026 by the loudness meter and the mapping script of the beat skill, none of it by ear.

- Length 68.000 s. Loudness -12.5 LUFS, loudness range 17.1 LU, true peak -0.3 dB as it came. The targets are -14 LUFS and a true peak under -1 dB. Lowered by 1.5 dB it reads -14.2 LUFS with its peak at -1.9 dB (the mp3) and -14.1 LUFS with its peak at -1.6 dB (the sound of Preview 05).
- Tempo 120.011 beats a minute, constant, fitted through 17 low hits within 1.55 ms (4.26 ms at worst). Bar 1 at 0.0023 s. 28 bars with hits, then a tail of 12.003 s. Every bar line lies within 3 ms of the film's grid of exactly 120 beats a minute (REASONED from the fitted bar length of 1.999816 s): a tenth of a frame at 30 frames a second, so nothing is stretched and no cut moves for tempo.
- Gates of the map: the grid fit passes, the hits pass (thin margins: the low hits by 0.01 dB at 10.2 and 22.4, the snare by 0.72 dB at 27.1 and 15.4), the bar count closes. UNKNOWN: the agreement of two trackers (one ran and read 119.993, the second is not installed), the click track by ear until a person listens, the recording check until a recording exists.

## The plan against the take

- Intro, bars 1 to 4: one struck sound at the very start (the first half second at -17 dB, so no fade in from silence), then it dies away to -61 dB by 8 s. The mapping script finds nothing new in bars 2 to 4, where the plan asked one chime a bar.
- Lights, bars 5 to 8: bar 5 is the quietest of the piece (-61 to -74 dB from 8 to 10 s), where the plan asked a climbing run. A quiet sound enters at 6.1 (10.0 s, -43 dB) and rises to -34 dB in bar 8. No pulse and no bell on each beat is found.
- Groove, bars 9 to 14: a low hit on every beat from 9.1 (16.0 s), soft in bar 9 and full from bar 10. No clap is found on beats 2 and 4.
- Build, bars 15 and 16: the level climbs (-22.6 dB in bar 14, -20.1 dB in bar 15, -18.6 dB in bar 16). The stop on the last beat of bar 16 is missing: the low hit plays on 16.4 and the level holds.
- Drop, bars 17 to 20: lands on 17.1 (32.0 s) at -12.2 dB; with 21.1 and 25.1 (-12.3 dB and -12.1 dB) it is one of the three loudest eighth notes of the piece. Whether a choir sings, and whether it sings words, is UNKNOWN till heard. If it sings words, the plan's own note says a retake drops the choir.
- Swaps and Rooms, bars 21 to 28: the first beats of bars 21 and 25 (40.0 s and 48.0 s) are as loud as the drop's. The last low hit is on 28.3; no low hit on 28.4, though the other sound rings on at the same level.
- Outro, 56 s to 68 s: no drum. New sound starts on the first beat of bars 30, 31, 32 and 33 (58, 60, 62 and 64 s, read from the level by half seconds). It fades from 64.5 s and is silent by 67.5 s (-81 dB, then -90 dB to the end): no cut off ending.

## The cue sheet against the map

The lint of `cut/cues.json` (60 cues, written against a plain 120 grid) ends with 28 cues that do not find what they expect, 32 that do:

- 14 in bars 2 to 8, where the take has no hits: 2.1, 3.1, 4.4, 5.1, 6.1, 6.3, 7.1, 7.2, 7.3, 7.4, 8.1, 8.2, 8.3, 8.4.
- 2 in bar 9 (9.1 and 9.3), where the low hit is there but soft.
- 1 at 16.4, where a stop was expected and the low hit plays.
- 1 at 23.3, a hat where a low hit was expected, and 3 off beat cues with nothing new (12.4+, 24.4+, 26.4+).
- 7 in the outro (29.1, 30.1, 30.3, 31.1, 31.3, 32.3, 33.1), which the hit finder does not read; by the level, new sound starts at 30.1, 31.1 and 33.1 and not at 30.3, 31.3 or 32.3.

Nothing in the cut changes before Brandon has heard the take and said which way to go: keep it and move the cuts to it, or one retake with firmer words for the pulse in bars 5 to 8 and the stop before the drop (about the cost of this take, REASONED).
