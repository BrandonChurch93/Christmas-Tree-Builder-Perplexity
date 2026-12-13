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

## Still to write here

The command that makes the shipped set from these files, the sizes of the full set and of the lighter set, the
takes, and the date, once the trial is ruled on.
