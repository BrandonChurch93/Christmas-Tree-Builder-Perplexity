# Christmas Tree Builder: the film on the PC, report

Written 2026-12-18 20:48:59 UTC by tools/pc/film.mjs on Windows_NT 10.0.26300.

## Steps

- THE SITE (build-2160): FETCHED: THE REMOTE BUILD'S OWN FILES, commit a3501d10a4dd98ce086dff559e7395c53db1fdef
- preflight-2160: passed, 2026-12-18 18:39:05 UTC; {"head":"5d1025ebd62c573c1a18d10401b2787c6bec9e8d","focus":0.5,"freeGb":1175.3,"needGb":71.8,"rate":60,"system":"Windows_NT 10.0.26300 (Windows 11 Home) x64","node":"24.13.0","ffmpeg":"ffmpeg version 9.1-full_build-www.gyan.dev Copyright (c) 200","prompt":null,"music":null}
- build-2160: passed, 2026-12-18 18:39:10 UTC; {"head":"5d1025ebd62c573c1a18d10401b2787c6bec9e8d","focus":0.5,"files":102,"same":true,"way":"FETCHED: THE REMOTE BUILD'S OWN FILES","site":"a3501d10a4dd98ce086dff559e7395c53db1fdef","hereDiffer":null,"key":"7c2936f3d6b65019"}
- check-2160: passed, 2026-12-18 18:35:34 UTC; {"head":"5d1025ebd62c573c1a18d10401b2787c6bec9e8d","focus":0.5,"renderer":"ANGLE (NVIDIA, Vulkan 1.4.351 (NVIDIA NVIDIA GeForce RTX 5080 (0x00002C02)), NVIDIA)","words":"--use-angle=vulkan --enable-features=Vulkan","rate":60,"table":[{"name":"shot1","draw":3.81,"save":0.41,"samples":"66,66","lost":0,"errors":0},{"name":"S06","draw":3.95,"save":0.41,"samples":"66,66","lost":0,"errors":0},{"name":"L3","draw":11.75,"save":0.37,"samples":"213,213","lost":0,"errors":0},{"name":"L4twinkle","draw":11.2,"save":0.37,"samples":"213,213","lost":0,"errors":0},{"name":"S10","draw":10.87,"save":0.38,"samples":"213,213","lost":0,"errors":0},{"name":"S21","draw":19.07,"save":0.32,"samples":"256,256","lost":0,"errors":0},{"name":"wide","draw":2.5,"save":0.4,"samples":"32,32","lost":0,"errors":0}],"filmGb":58,"hours":6.1,"frameMb":14.5,"saved":14,"lost":0,"errors":0}
- detail-2160: passed, 2026-12-18 18:36:42 UTC; {"head":"5d1025ebd62c573c1a18d10401b2787c6bec9e8d","focus":0.5,"frames":[780,1198,1884,2280,2684,2850,3394],"secs":{"780":11.72,"1198":4.95,"1884":11.96,"2280":3.65,"2684":3.63,"2850":3.49,"3394":7.21}}
- look-2160: passed, 2026-12-18 18:39:04 UTC; {"head":"5d1025ebd62c573c1a18d10401b2787c6bec9e8d","focus":0.5,"whole":false,"remoteFrames":18,"softwareAsItWas":0,"softwareLines":0,"broken":[]}
- pages-2160: passed, 2026-12-18 18:42:07 UTC; {"head":"5d1025ebd62c573c1a18d10401b2787c6bec9e8d","focus":0.5,"chosen":3,"speedup":1.62}
- draw-2160: passed, 2026-12-18 20:41:19 UTC; {"head":"5d1025ebd62c573c1a18d10401b2787c6bec9e8d","focus":0.5,"rate":60,"missing":0,"browsers":3}
- join-2160: passed, 2026-12-18 20:48:36 UTC; {"head":"5d1025ebd62c573c1a18d10401b2787c6bec9e8d","focus":0.5,"rate":60}
- proof-2160: NOT PASSED, 2026-12-18 20:48:59 UTC; {"head":"5d1025ebd62c573c1a18d10401b2787c6bec9e8d","focus":0.5,"rate":60,"tests":[{"name":"the film is there under its final name","yes":true,"what":"Christmas Tree Builder - Silent Picture 60 fps - 3840x2160.mp4"},{"name":"the picture is 3840 by 2160","yes":true,"what":"3840 by 2160"},{"name":"the rate is 60 a second","yes":true,"what":"60/1"},{"name":"the film has 4080 frames","yes":true,"what":"4080"},{"name":"the film is 68 seconds long","yes":true,"what":"68 s"},{"name":"no frame is missing","yes":true,"what":"4080 of 4080 saved"},{"name":"no frame is empty or cut short","yes":true,"what":"every frame is a PNG written to its end"},{"name":"no black frame is left unexplained","yes":false,"what":"52 black frames of the draw are on the list of the cut's own (tools/pc/dark-frames.json); 0 more were black in a second drawing alone as well, so they are the film's own (all: 0 to 4 (5 frames); 1890 to 1919 (30 frames); 4063 to 4079 (17 frames)); 0 black with no second drawing; the film itself read"},{"name":"the sheet of twelve frames is made, under 3 MB","yes":true,"what":"12 frames, 0.54 MB"}]}

## pages-2160: the browsers' trial

- 1 at once: 74.5 s
- 2 at once: 46.6 s, the same picture to the bit
- 3 at once: 46.1 s, the same picture to the bit
- chosen: 3

## look-2160: the frames

- f270-preview: whole 46.2 dB, worst square 33.8 dB at 420,300
- f599-all-preview: whole 31.7 dB, worst square 27.5 dB at 0,0
- f878-all-preview: whole 37.6 dB, worst square 31.5 dB at 180,0
- f990-preview: whole 41.2 dB, worst square 30.9 dB at 480,300
- f990-all-preview: whole 30.3 dB, worst square 21 dB at 180,300
- f1100-preview: whole 42.3 dB, worst square 32.4 dB at 360,300
- f1100-all-preview: UNDER A FLOOR OR NOT DRAWN whole 29.8 dB, worst square 17.3 dB at 0,300
- f1770-preview: whole 38.2 dB, worst square 30.2 dB at 480,300
- f1830-preview: whole 40.7 dB, worst square 29.2 dB at 600,300
- f1830-all-preview: whole 31.9 dB, worst square 22.6 dB at 780,120
- f1890-preview: whole 58.5 dB, worst square 50.5 dB at 540,240
- f1896-preview: whole 40.8 dB, worst square 30.4 dB at 540,240
- f1919-preview: whole 39.7 dB, worst square 29 dB at 540,240
- f1925-preview: whole 40 dB, worst square 29.5 dB at 540,240
- f1938-preview: whole 41.6 dB, worst square 31 dB at 540,240
- f1942-preview: whole 42.4 dB, worst square 32.5 dB at 240,180
- f1943-preview: whole 42.4 dB, worst square 32.4 dB at 240,180
- f1980-preview: whole 42.8 dB, worst square 32.5 dB at 480,240

## The agent's notes

(none: report/NOTES.md is not written)
