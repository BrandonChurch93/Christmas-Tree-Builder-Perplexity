# The chimney breast's stone: a measured material (trial A)

A draft of the recipe the kit asks for (kit/06-ASSETS.md, Recipes). It is kept here, in the rooms' own folder,
until the lead says where the asset and its recipe go. Nothing of it ships yet: no file from outside is in the
repo, and ASSETS.md holds no row for it.

## The source

- Collection: Poly Haven, https://polyhaven.com (licence page https://polyhaven.com/license, read 2026-12-12:
  "Our assets are all licensed as CC0").
- Asset: Rock 08, https://polyhaven.com/a/rock_08, by Rob Tuytel, published 2018-09-13.
- What it is: one face of weathered tan and grey rock with no joints of its own, measured as 1.5 m by 1.5 m,
  tileable, up to 8192 pixels a side.
- Why this one: the approved lit picture's breast stones are warm grey and tan rough faces in deep dark joints.
  The stones' form, count and joints are the room's own (src/world/rooms/fieldstone.ts); the material gives only
  the surface, so it must be one rock face and not a wall with joints.

## The files fetched (2026-12-12, by curl with the user agent ctb-rooms-builder/1.0)

List of files: https://api.polyhaven.com/files/rock_08

| Map | Size | URL | Bytes | sha256 |
| --- | --- | --- | --- | --- |
| colour | 1k | https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/rock_08/rock_08_diff_1k.jpg | 660,234 | 653c407f1effd9df8ee9366c0f85b585770856121d8810efd11e54e8707a8031 |
| colour | 2k | https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/rock_08/rock_08_diff_2k.jpg | 2,633,011 | 1d55cc7c6357ad30b9486c38f280c6da095a0a07246b2659403a3a36006db521 |
| normal (GL) | 1k | https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/rock_08/rock_08_nor_gl_1k.jpg | 950,962 | b77a9bacd0ff54adfab7c04960b226f57ab187f7a0966e624f15ecc45c5f8f24 |
| normal (GL) | 2k | https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/rock_08/rock_08_nor_gl_2k.jpg | 3,406,692 | 5577d9766de427110c43b4d50be021389599421fd3f0249b1ee07e40bf27738e |
| shade, roughness, metal in one | 1k | https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/rock_08/rock_08_arm_1k.jpg | 165,940 | 41665bec9a56c7fb764e0e1fa09c46e1a334b3b64227ab5a0e5930c936d4f3a7 |
| shade, roughness, metal in one | 2k | https://dl.polyhaven.org/file/ph-assets/Textures/jpg/2k/rock_08/rock_08_arm_2k.jpg | 679,783 | 303b3a9a760e15c45e1edb80c662f2b26def2423d84fafa725e425ba7aeabd96 |

Read off the 1k maps: the colour's mean in linear light is 0.277, 0.209, 0.135 and its light varies by 0.30 of its
mean; the shade map's mean is 0.77; the roughness's mean is 0.52 and it varies by 0.03; the metal is nothing.

## Looked at and not taken

Rock 05 (https://polyhaven.com/a/rock_05, browner, with pale pits) and Rock Boulder Dry
(https://polyhaven.com/a/rock_boulder_dry, pale grey with large round marks) were fetched at 1k as the trial's
two other variants. They stay outside the repo.

## The lossless files the set is made from (fetched 2026-12-12, the same way)

| Map | URL | Bytes | sha256 |
| --- | --- | --- | --- |
| colour, 2k PNG | https://dl.polyhaven.org/file/ph-assets/Textures/png/2k/rock_08/rock_08_diff_2k.png | 8,494,190 | d6d790f123f3c7bc16198391cca6fceea1c0473fbddc273c111aec36f116c7f6 |
| normal (GL), 2k PNG | https://dl.polyhaven.org/file/ph-assets/Textures/png/2k/rock_08/rock_08_nor_gl_2k.png | 7,831,504 | d7f01008d159f013311dfa2b062a6c51bafd181355214c4af6cfeedd50704ed4 |
| shade, roughness, metal, 2k PNG | https://dl.polyhaven.org/file/ph-assets/Textures/png/2k/rock_08/rock_08_arm_2k.png | 5,767,401 | 9719e4c32761e03221350f7cba830be0dead7599aac0919599dcb62daa09bd29 |

## The command (Python 3 with Pillow 13.0.0 and NumPy)

    python3 -B pipeline/rooms/pack_material.py --colour rock_08_diff_2k.png --normal rock_08_nor_gl_2k.png \
      --arm rock_08_arm_2k.png --name stone --out public/world/rooms

It printed: the lean taken out of the normal 0.1484 0.1464; the colour's mean in linear light 0.2788 0.2105
0.1353; the roughness's mean 0.5166. The last two are the settings' stone.map.mean and stone.map.rough.

## What it makes (one take)

| File | Pixels | Bytes |
| --- | --- | --- |
| living-stone-colour-2048.webp | 2048 by 2048 | 1,400,264 |
| living-stone-form-2048.webp | 2048 by 2048 | 1,312,648 |
| living-stone-colour-1024.webp | 1024 by 1024 | 353,222 |
| living-stone-form-1024.webp | 1024 by 1024 | 367,680 |
| living-stone-colour-512.webp | 512 by 512 | 86,256 |
| living-stone-form-512.webp | 512 by 512 | 90,104 |

The colour is WebP at quality 88 (it leaves the source by 2.4 of 255 a channel in the mean). The form file holds
the normal's two ways across the face in red and green and the roughness in blue, WebP at quality 90: the normal
read back leaves the source by 3.5 degrees in the mean, where the source's own mean lean is 15.5 degrees. The
shade map is not used. No file compressed for the graphics card is made: this machine has no tool that writes
one, and the kit asks for proof of the reader first.

## What is not decided

Whether the files ship, where they lie, and which size each level reads. Until then the settings name no files
(stone.map.files is 0) and the room draws its stones by rule.
