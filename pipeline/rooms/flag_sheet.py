"""Packs the hearth stone's sheet: one file that holds a measured stone's normal and its tone.

  python3 -B pipeline/rooms/flag_sheet.py --colour diff.png --normal nor_gl.png --arm arm.png \\
    --out public/assets/rooms

In: the collection's own maps of one flat cleft rock face, lossless (the colour in sRGB; the normal for GL, green
up; the file that holds shade, roughness and metal in red, green and blue). Out, at --size pixels a side (1024):

  living-flag-form-<size>.webp   red and green the normal's two ways across the face, blue the tone; linear

The tone is the colour's grey in linear light, with --shade of the scan's own shade in its crevices multiplied in
(0 none, 1 all of it), over its mean and halved: 0.5 is the mean, so a place twice as light as the mean can still
be held. The room's flags keep their own colour; the sheet moves it about that by the tone. The normal's third
part is worked out again where it is read. A scanned face often leans a little as a whole; that lean (the mean of
the normal's two ways) is taken out, so a level flag stays level under the sheet. The size is made from the
source, the normal as a direction and made one long again. It prints what the recipe names: the lean, the tone's
mean before it is set to one half, the share of the picture the halving cuts off, and the file's bytes.
"""
import argparse
import os

import numpy as np
from PIL import Image


def linear(srgb):
    return np.where(srgb <= 0.04045, srgb / 12.92, ((srgb + 0.055) / 1.055) ** 2.4)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--colour', required=True)
    ap.add_argument('--normal', required=True)
    ap.add_argument('--arm', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--size', type=int, default=1024)
    ap.add_argument('--quality', type=int, default=90)
    ap.add_argument('--shade', type=float, default=1.0)
    a = ap.parse_args()
    colour = np.asarray(Image.open(a.colour).convert('RGB')).astype(np.float64) / 255
    normal = np.asarray(Image.open(a.normal).convert('RGB')).astype(np.float64) / 255
    arm = np.asarray(Image.open(a.arm).convert('RGB')).astype(np.float64) / 255
    if colour.shape[0] != colour.shape[1] or colour.shape[0] < a.size:
        raise SystemExit(f'the colour is {colour.shape[:2]}, not a square of {a.size} or more')
    if normal.shape != colour.shape or arm.shape != colour.shape:
        raise SystemExit('the three maps are not of one size')
    grey = (linear(colour) * np.array([0.2126, 0.7152, 0.0722])).sum(-1)
    tone = grey * (1 - a.shade * (1 - arm[..., 0]))
    mean = tone.mean()
    xy = normal[..., :2] * 2 - 1
    lean = xy.mean((0, 1))
    xy = xy - lean
    z = np.sqrt(np.clip(1 - (xy ** 2).sum(-1), 0, 1))
    way = np.dstack([xy, z])
    size = a.size

    def small(plane):
        return np.asarray(Image.fromarray(plane.astype(np.float32), 'F').resize((size, size), Image.LANCZOS)).astype(np.float64)

    w = np.dstack([small(way[..., i]) for i in range(3)])
    w /= np.maximum(np.sqrt((w ** 2).sum(-1, keepdims=True)), 1e-6)
    t = small(tone) / mean * 0.5
    cut = float((t > 1).mean())
    form = np.dstack([w[..., 0] * 0.5 + 0.5, w[..., 1] * 0.5 + 0.5, t])
    os.makedirs(a.out, exist_ok=True)
    path = os.path.join(a.out, f'living-flag-form-{size}.webp')
    Image.fromarray(np.clip(form * 255 + 0.5, 0, 255).astype(np.uint8), 'RGB').save(path, format='WEBP', quality=a.quality, method=6)
    print(f'the lean taken out of the normal: {lean[0]:.4f} {lean[1]:.4f}')
    print(f'the tone in linear light, its mean before it is set to one half: {mean:.4f} (the shade map\'s share {a.shade:.2f}, its mean {arm[..., 0].mean():.4f})')
    print(f'the tone as held: least {t.min():.4f}, most {t.max():.4f}, cut off above one {cut:.6f} of the picture')
    print(f'the normal\'s mean lean from straight up: {np.degrees(np.arccos(np.clip(w[..., 2], -1, 1))).mean():.2f} degrees')
    print(f'{size}: form {os.path.getsize(path)} bytes')


if __name__ == '__main__':
    main()
