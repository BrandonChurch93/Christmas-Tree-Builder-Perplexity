# (213) point 4, the number of my make: INSIDE, where the dark and the tint sit in a bead.
# A bead's FACE is the disc of the beads' half breadth about the bead's middle (the beads as string-read.py finds them), read at quarter dots.
#   a DARK dot    is darker than its own face's middle light by 0.15 or more
#   a TINTED dot  has blue leading the greater of red and green by 15 of 255 or more
#   INSIDE = of all the dark or tinted dots of a pass's faces, how many in 100 lie in the inner half of the face (rho < 0.707, half its area).
# Dots spread evenly give 50. A plain pale ball before a dark tree gives few: its dark is its rim. The +- is the spread when the beads are drawn anew
# from the pass with putting back (300 times).
# usage: python3 tools/trim-string/inside.py views/hero.<tag>.png ...     (see string-read.py's head for the folder the pictures are named from)
import os
HERE = os.path.dirname(os.path.abspath(__file__))
PICTURES = os.environ.get('TRIM_PICTURES', os.path.join(HERE, '..', '..', 'out', 'work', 'trim'))
if os.path.isdir(PICTURES): os.chdir(PICTURES)   # pictures are named from here
import sys, os, importlib.util
import numpy as np
from PIL import Image
from scipy import ndimage as ni
sp = importlib.util.spec_from_file_location('sr', os.path.join(HERE, 'string-read.py')); sr = importlib.util.module_from_spec(sp); sp.loader.exec_module(sr)

def inside(path, pts, name=''):
    o, _ = sr.read(path, pts, 3.0, None, name)
    a = np.asarray(Image.open(path).convert('RGB')).astype(float)
    r = o['halfB']; g = np.arange(-r, r + 0.01, 0.25)
    X, Y = np.meshgrid(g, g); rho = np.hypot(X, Y) / r; face = rho <= 1.0; inner = rho < 0.7071
    v = np.array([np.stack([ni.map_coordinates(a[..., c], [cy + Y, cx + X], order=1) for c in range(3)], axis=-1) for cx, cy, _, _ in o['beadsXY']])
    L = (0.2126 * v[..., 0] + 0.7152 * v[..., 1] + 0.0722 * v[..., 2]) / 255
    T = v[..., 2] - np.maximum(v[..., 0], v[..., 1])
    mid = np.median(L[:, face], axis=1)[:, None, None]
    dark = (L < mid - 0.15) & face; tint = (T >= 15) & face; S = dark | tint
    rng = np.random.default_rng(1); bs = []
    for _ in range(300):
        k = rng.integers(0, len(v), len(v)); bs.append(100 * (S[k] & inner).sum() / max(1, S[k].sum()))
    share = lambda m: 100 * (m & inner).sum() / max(1, m.sum())
    return {'name': name, 'beads': len(v), 'half': r, 'inside': share(S), 'spread': float(np.std(bs)), 'ofFace': 100 * S.sum() / (face.sum() * len(v)),
            'darkInside': share(dark), 'tintInside': share(tint), 'tintOfFace': 100 * tint.sum() / (face.sum() * len(v)),
            'innerLight': float(L[:, inner].mean()), 'outerLight': float(L[:, face & ~inner].mean()),
            'innerDarkest': float(np.sort(L[:, inner].ravel())[:inner.sum() * len(v) // 10].mean()), 'innerLightest': float(np.sort(L[:, inner].ravel())[-(inner.sum() * len(v) // 10):].mean())}

def tell(o):
    return ('%-20s %2d beads | INSIDE %4.1f in 100 (+-%.1f) | the dark or tinted dots are %4.1f %% of the face | the dark alone %4.1f, the tinted alone %4.1f (they are %3.1f %% of the face) | '
            'light of the inner half %.2f, of the outer %.2f | in the inner half the darkest tenth %.2f, the lightest tenth %.2f'
            % (o['name'], o['beads'], o['inside'], o['spread'], o['ofFace'], o['darkInside'], o['tintInside'], o['tintOfFace'], o['innerLight'], o['outerLight'], o['innerDarkest'], o['innerLightest']))

if __name__ == '__main__':
    passes = [l.strip().split('|') for l in open(os.environ.get('PASSES', os.path.join(HERE, 'passes.txt'))) if l.strip()]
    pics = sys.argv[1:]
    jobs = [(n, p, pts) for n, p, pts in passes if n.startswith('S1-G')] + [(n + ' ' + pic.split('/')[-1][5:-4], pic, pts) for pic in pics for n, p, pts in passes if n.startswith('ours')]
    for n, p, pts in jobs:
        if not os.path.exists(p): print('%s: its picture %s is not in %s; not read' % (n, p, os.getcwd())); continue
        print(tell(inside(p, [tuple(float(v) for v in q.split(',')) for q in pts.split()], n)))
