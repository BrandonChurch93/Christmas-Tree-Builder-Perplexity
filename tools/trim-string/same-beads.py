# THE READING AT THE BEADS' OWN MIDDLES. The reader (string-read.py) finds a bead where the beads' own dots are broadest across the line, so a blot
# inside a bead splits it for the reader, and a drawing that changes the beads' faces changes WHICH places are read. The beads themselves stand at
# the same places in every drawing of ours (the same string, the same lens). So the beads were found ONCE, by the reader as it was (LAMPS=off, reach
# 3.0), on the first view of the beads' first drawing, and their middles and half breadths are kept in beads-first.txt beside this file. Each
# picture named is read at THOSE middles and on THOSE faces, lamps and all (nothing is left out here; a lamp before a bead is read as that bead):
#   heart           the middle light of the beads' middles                      INSIDE   as inside.py
#   the face        how it is made up: body, blot (blue leads by 15 of 255 or more), white (lighter than 0.9)
# and, for the gate's other five, their near kin on the same faces (NOT the band's numbers; the bars were set for the band's):
#   across          twice the half breadth kept in the file (the first drawing's; the picture named does not move it)
#   middle tone     the middle light of all dots of the faces                   lightest tenth  the mean of the lightest tenth of those dots
#   over 0.9        the share of those dots lighter than 0.9
#   dark between    the mean, over each two neighbouring beads (middles under 1.6 middle steps apart), of the lowest light on the straight way between
# usage: python3 tools/trim-string/same-beads.py views/hero.<tag>.png ...      (see string-read.py's head for the folder the pictures are named from)
#        BEADS_FROM=<picture> before it finds the beads anew on that picture and writes beads-first.txt over.
import os
HERE = os.path.dirname(os.path.abspath(__file__))
PICTURES = os.environ.get('TRIM_PICTURES', os.path.join(HERE, '..', '..', 'out', 'work', 'trim'))
if os.path.isdir(PICTURES): os.chdir(PICTURES)   # pictures are named from here
import sys, statistics, importlib.util
import numpy as np
from PIL import Image
from scipy import ndimage as ni

KEPT = os.path.join(HERE, 'beads-first.txt')
if os.environ.get('BEADS_FROM'):
    os.environ['LAMPS'] = 'off'   # the beads' places are found by the reader as it was: ALL of them, a lamp before one or not
    sp = importlib.util.spec_from_file_location('sr', os.path.join(HERE, 'string-read.py')); sr = importlib.util.module_from_spec(sp); sp.loader.exec_module(sr)
    with open(KEPT, 'w') as out:
        for l in open(os.path.join(HERE, 'passes.txt')):
            if not l.startswith('ours'): continue
            n, _, pts = l.strip().split('|')
            o, _ = sr.read(os.environ['BEADS_FROM'], [tuple(float(v) for v in q.split(',')) for q in pts.split()], 3.0, None, n)
            out.write('%s|%r|%s\n' % (n, float(o['halfB']), ' '.join('%r,%r' % (b[0], b[1]) for b in o['beadsXY'])))
beads = [(n, float(r), [tuple(float(v) for v in q.split(',')) for q in pts.split()]) for n, r, pts in (l.strip().split('|') for l in open(KEPT) if l.strip())]
BARS = [('heart', 0.70, 0.82), ('across', 8.0, 9.3), ('middle tone', 0.73, 0.83), ('lightest tenth', 0.92, 0.97), ('dark between', 0.44, 0.60), ('over 0.9 %', 12, 24), ('INSIDE', 26.9, 1e9)]
for pic in sys.argv[1:]:
    a = np.asarray(Image.open(pic).convert('RGB')).astype(float)
    lum = (0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]) / 255
    got = {k: [] for k, _, _ in BARS}
    for n, r, C in beads:
        g = np.arange(-r, r + 0.01, 0.25); X, Y = np.meshgrid(g, g); rho = np.hypot(X, Y) / r; face = rho <= 1.0; inner = rho < 0.7071
        v = np.array([np.stack([ni.map_coordinates(a[..., c], [cy + Y, cx + X], order=1) for c in range(3)], axis=-1) for cx, cy in C])
        L = (0.2126 * v[..., 0] + 0.7152 * v[..., 1] + 0.0722 * v[..., 2]) / 255
        k = len(g) // 2; hearts = L[:, k, k]
        T = v[..., 2] - np.maximum(v[..., 0], v[..., 1])
        mid = np.median(L[:, face], axis=1)[:, None, None]
        S = ((L < mid - 0.15) | (T >= 15)) & face
        blot = (T >= 15) & face; white = (L > 0.9) & face & ~blot; body = face & ~blot & ~white
        nf = face.sum() * len(v)
        print('%-12s %-6s %2d beads of the first drawing, half breadth %.1f | heart: middle %.2f, mean %.2f | INSIDE %.1f | face %.2f = body %.1f %% at %.2f + blot %.1f %% at %.2f + white %.1f %% at %.2f'
              % (n, pic.split('/')[-1][5:-4], len(v), r, np.median(hearts), hearts.mean(), 100 * (S & inner).sum() / max(1, S.sum()), L[:, face].mean(),
                 100 * body.sum() / nf, L[body].mean(), 100 * blot.sum() / nf, L[blot].mean() if blot.any() else 0, 100 * white.sum() / nf, L[white].mean() if white.any() else 0))
        F = np.sort(L[:, face].ravel())
        steps = [np.hypot(C[i + 1][0] - C[i][0], C[i + 1][1] - C[i][1]) for i in range(len(C) - 1)]; ms = statistics.median(steps)
        lows = []
        for i, s in enumerate(steps):
            if s > 1.6 * ms: continue
            t = np.linspace(0, 1, max(3, int(s * 4)))
            lows.append(ni.map_coordinates(lum, [C[i][1] + t * (C[i + 1][1] - C[i][1]), C[i][0] + t * (C[i + 1][0] - C[i][0])], order=1).min())
        got['heart'].append(round(float(np.median(hearts)), 2)); got['across'].append(round(2 * r, 1)); got['middle tone'].append(round(float(np.median(F)), 2))
        got['lightest tenth'].append(round(float(F[-max(1, len(F) // 10):].mean()), 2)); got['dark between'].append(round(float(np.mean(lows)), 2))
        got['over 0.9 %'].append(round(100 * float((F > 0.9).mean()))); got['INSIDE'].append(round(100 * (S & inner).sum() / max(1, S.sum()), 1))
    print(pic.split('/')[-1][5:-4], 'at the beads\' own middles (heart and INSIDE as the gate\'s; the other five are their kin on the faces)')
    for kx, lo, hi in BARS:
        m = statistics.median(got[kx])
        print('  %-15s %s | middle %s | bar %s to %s | %s' % (kx, ' / '.join('%g' % x for x in got[kx]), m, lo, hi if hi < 1e8 else 'up', 'MET' if lo <= m <= hi else 'MISSED'))
