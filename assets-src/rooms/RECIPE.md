# The rooms' loaded assets: how each is made

The recipe the kit asks for (kit/06-ASSETS.md, Recipes), one section a material. The loaded files lie in
public/assets/rooms/. Each has its row in ASSETS.md. The script that makes them is pipeline/rooms/pack_material.py.

Sizes for every material: the 1024 set is the full set (the film and High), the 512 set the lighter one (Medium
and Low). A 2048 set is not shipped; the same command with `--sizes 2048` makes it.

## The chimney breast's stone

### Files

| File | Pixels | Bytes | What it holds |
| --- | --- | --- | --- |
| public/assets/rooms/living-stone-colour-1024.webp | 1024 by 1024 | 353,222 | the colour, sRGB |
| public/assets/rooms/living-stone-form-1024.webp | 1024 by 1024 | 367,680 | red and green the normal's two ways across the face, blue the roughness; linear |
| public/assets/rooms/living-stone-colour-512.webp | 512 by 512 | 86,256 | the colour, sRGB |
| public/assets/rooms/living-stone-form-512.webp | 512 by 512 | 90,104 | as the form above |

### Tool and version

pipeline/rooms/pack_material.py, run by Python 3.14.8 with Pillow 13.0.0 and NumPy 2.5.5. The inputs were fetched
by curl with the user agent ctb-rooms-builder/1.0.

### Inputs

- Collection: Poly Haven, https://polyhaven.com (licence page https://polyhaven.com/license, read 2026-12-12:
  "Our assets are all licensed as CC0").
- Asset: Rock 08, https://polyhaven.com/a/rock_08, by Rob Tuytel, published 2018-09-13. One face of weathered tan
  and grey rock with no joints of its own, measured as 1.5 m by 1.5 m, tileable. List of its files:
  https://api.polyhaven.com/files/rock_08

The lossless files the set is made from (fetched 2026-12-12):

| Map | URL | Bytes | sha256 |
| --- | --- | --- | --- |
| colour, 2k PNG | https://dl.polyhaven.org/file/ph-assets/Textures/png/2k/rock_08/rock_08_diff_2k.png | 8,494,190 | d6d790f123f3c7bc16198391cca6fceea1c0473fbddc273c111aec36f116c7f6 |
| normal (GL), 2k PNG | https://dl.polyhaven.org/file/ph-assets/Textures/png/2k/rock_08/rock_08_nor_gl_2k.png | 7,831,504 | d7f01008d159f013311dfa2b062a6c51bafd181355214c4af6cfeedd50704ed4 |
| shade, roughness, metal, 2k PNG | https://dl.polyhaven.org/file/ph-assets/Textures/png/2k/rock_08/rock_08_arm_2k.png | 5,767,401 | 9719e4c32761e03221350f7cba830be0dead7599aac0919599dcb62daa09bd29 |

The sources are not kept in the repo.

### Command

    python3 -B pipeline/rooms/pack_material.py --colour rock_08_diff_2k.png --normal rock_08_nor_gl_2k.png \
      --arm rock_08_arm_2k.png --name stone --sizes 1024,512 --out public/assets/rooms

It printed: the lean taken out of the normal 0.1484 0.1464; the colour's mean in linear light 0.2788 0.2105
0.1353; the roughness's mean 0.5166. The last two are the settings' stone.map.mean and stone.map.rough
(src/world/rooms/roomSettings.ts). Run again on 2026-12-12 it made the same four files, byte for byte.

The colour is WebP at quality 88 (at 2048 pixels it leaves the source by 2.4 of 255 a channel in the mean). The
form file is WebP at quality 90: at 2048 pixels the normal read back leaves the source by 3.5 degrees in the mean,
where the source's own mean lean is 15.5 degrees. The shade map is not used. No file compressed for the graphics
card is made yet; that waits for its own proof.

### Takes

One take of the kept material. Two other materials were fetched and tried in the room and not kept; they stay
outside the repo: Rock 05 (https://polyhaven.com/a/rock_05, browner, with pale pits) and Rock Boulder Dry
(https://polyhaven.com/a/rock_boulder_dry, pale grey with large round marks).

### Why kept

The approved lit picture's breast stones are warm grey and tan rough faces in deep dark joints. The stones' form,
count and joints are the room's own (src/world/rooms/fieldstone.ts); the material gives only the surface, so it
must be one rock face and not a wall with joints. Rock 08 is that, and its tone sits nearest the approved stones'.
The 1024 set is the full set because at the hero lens it leaves the 2048 set by 0.58 of 255 in the mean on the
breast (measured), for a quarter of the bytes and of the memory.

### Date

Fetched and packed Dec 12, 2026.
