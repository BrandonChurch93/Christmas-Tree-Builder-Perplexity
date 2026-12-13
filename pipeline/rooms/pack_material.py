"""Packs a measured material for the room: its colour, and its normal and roughness in one file, at the sizes asked.

  python3 -B pipeline/rooms/pack_material.py --colour diff.png --normal nor_gl.png --arm arm.png --name stone \\
    --sizes 1024,512 --out public/assets/rooms

In: the collection's own maps, lossless (the colour in sRGB; the normal for GL, green up; the file that holds
shade, roughness and metal in red, green and blue). Out, at each size of --sizes in pixels a side (2048, 1024 and
512 if none is given; 1024 is the full set the app ships, 512 the lighter one, 2048 is made only on request):

  living-<name>-colour-<size>.webp   the colour, sRGB
  living-<name>-form-<size>.webp     red and green the normal's two ways across the face, blue the roughness; linear

The normal's third part is worked out again where it is read. A scanned face often leans a little as a whole; that
lean (the mean of the normal's two ways) is taken out, so a flat face of the room stays flat under the material.
With --shade the material's own shade map is multiplied into the colour, in linear light, by the share given
(0 none, 1 all of it): the dark in a seam between two boards is then in the colour, since the room reads no shade map.
Each size is made from the source, the normal as a direction and made one long again. It prints what the
room's settings need: the colour's mean in linear light, and the roughness's mean.
"""
import argparse
import os

import numpy as np
from PIL import Image

SIZES = (2048, 1024, 512)


def linear(srgb):
    return np.where(srgb <= 0.04045, srgb / 12.92, ((srgb + 0.055) / 1.055) ** 2.4)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--colour', required=True)
    ap.add_argument('--normal', required=True)
    ap.add_argument('--arm', required=True)
    ap.add_argument('--name', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--colour-quality', type=int, default=88)
    ap.add_argument('--form-quality', type=int, default=90)
    ap.add_argument('--sizes', default=','.join(str(s) for s in SIZES))
    ap.add_argument('--shade', type=float, default=0.0)
    a = ap.parse_args()
    sizes = tuple(int(s) for s in a.sizes.split(','))
    colour = Image.open(a.colour).convert('RGB')
    normal = np.asarray(Image.open(a.normal).convert('RGB')).astype(np.float64) / 255
    arm = np.asarray(Image.open(a.arm).convert('RGB'))
    rough = Image.fromarray(arm[..., 1])
    if a.shade > 0:
        shade = 1 - a.shade * (1 - arm[..., :1].astype(np.float64) / 255)
        shaded = linear(np.asarray(colour).astype(np.float64) / 255) * shade
        back = np.where(shaded <= 0.0031308, shaded * 12.92, 1.055 * shaded ** (1 / 2.4) - 0.055)
        colour = Image.fromarray(np.clip(back * 255 + 0.5, 0, 255).astype(np.uint8), 'RGB')
        print(f'the shade map taken into the colour: {a.shade:.2f} of it (its mean {arm[..., 0].mean() / 255:.4f})')
    if colour.size[0] < max(sizes) or colour.size[0] != colour.size[1]:
        raise SystemExit(f'the colour is {colour.size}, not a square of {max(sizes)} or more')
    xy = normal[..., :2] * 2 - 1
    lean = xy.mean((0, 1))
    xy = xy - lean
    z = np.sqrt(np.clip(1 - (xy ** 2).sum(-1), 0, 1))
    way = np.dstack([xy, z])
    os.makedirs(a.out, exist_ok=True)
    mean = linear(np.asarray(colour).astype(np.float64) / 255).mean((0, 1))
    print(f'the lean taken out of the normal: {lean[0]:.4f} {lean[1]:.4f}')
    print(f'the colour in linear light, its mean: {mean[0]:.4f} {mean[1]:.4f} {mean[2]:.4f}')
    print(f'the roughness, its mean: {np.asarray(rough).mean() / 255:.4f}')
    for size in sizes:
        c = colour if colour.size[0] == size else colour.resize((size, size), Image.LANCZOS)
        parts = [np.asarray(Image.fromarray(way[..., i].astype(np.float32), 'F').resize((size, size), Image.LANCZOS)) for i in range(3)]
        w = np.dstack(parts).astype(np.float64)
        w /= np.maximum(np.sqrt((w ** 2).sum(-1, keepdims=True)), 1e-6)
        r = np.asarray(rough.resize((size, size), Image.LANCZOS)).astype(np.float64) / 255
        form = np.dstack([w[..., 0] * 0.5 + 0.5, w[..., 1] * 0.5 + 0.5, r])
        f = Image.fromarray(np.clip(form * 255 + 0.5, 0, 255).astype(np.uint8), 'RGB')
        cp = os.path.join(a.out, f'living-{a.name}-colour-{size}.webp')
        fp = os.path.join(a.out, f'living-{a.name}-form-{size}.webp')
        c.save(cp, format='WEBP', quality=a.colour_quality, method=6)
        f.save(fp, format='WEBP', quality=a.form_quality, method=6)
        print(f'{size}: colour {os.path.getsize(cp)} bytes, form {os.path.getsize(fp)} bytes')


if __name__ == '__main__':
    main()
