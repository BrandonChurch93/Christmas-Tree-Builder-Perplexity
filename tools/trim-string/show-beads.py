# For looking at what the reader takes for a bead and for a lamp: each pass of passes.txt at 6 times, the lamps edged red, the kept beads ringed cyan
# and numbered, each lamp on the string boxed red at its middle on the line (L), the places of the line not read ticked magenta.
# usage: python3 tools/trim-string/show-beads.py views/hero.<tag>.png <out-prefix> [reader.py]     writes <out-prefix>-<pass>.png
#        python3 tools/trim-string/show-beads.py S1-G <out-prefix>                                  the same for S1-G's two passes
import os
HERE = os.path.dirname(os.path.abspath(__file__))
PICTURES = os.environ.get('TRIM_PICTURES', os.path.join(HERE, '..', '..', 'out', 'work', 'trim'))
if os.path.isdir(PICTURES): os.chdir(PICTURES)   # pictures are named from here
import sys, importlib.util
import numpy as np
from PIL import Image, ImageDraw
rp = sys.argv[3] if len(sys.argv) > 3 else os.path.join(HERE, 'string-read.py')
sp = importlib.util.spec_from_file_location('sr', rp); sr = importlib.util.module_from_spec(sp); sp.loader.exec_module(sr)
passes = [l.strip().split('|') for l in open(os.path.join(HERE, 'passes.txt')) if l.strip() and (l.startswith('ours') or sys.argv[1] == 'S1-G')]
K = 6
for n, pp, pts in passes:
    if (sys.argv[1] == 'S1-G') != n.startswith('S1-G'): continue
    pic = pp if sys.argv[1] == 'S1-G' else sys.argv[1]; im = Image.open(pic).convert('RGB')
    P = [tuple(float(v) for v in q.split(',')) for q in pts.split()]
    o, _ = sr.read(pic, P, 3.0, None, n)
    xs = [p[0] for p in P]; ys = [p[1] for p in P]; box = (int(min(xs)) - 14, int(min(ys)) - 14, int(max(xs)) + 14, int(max(ys)) + 14)
    arr = np.asarray(im).copy(); lm = o['_lamp']
    edge = lm & ~(np.roll(lm, 1, 0) & np.roll(lm, -1, 0) & np.roll(lm, 1, 1) & np.roll(lm, -1, 1)); arr[edge] = (255, 0, 0)
    v = Image.fromarray(arr).crop(box).resize(((box[2] - box[0]) * K, (box[3] - box[1]) * K), Image.NEAREST); g = ImageDraw.Draw(v); r = o['halfB'] * K
    lx, ly = o['_line']
    for q in np.flatnonzero(o['_struck']): g.point(((lx[q] - box[0] + 0.5) * K, (ly[q] - box[1] + 0.5) * K), fill=(255, 0, 255))
    for j, b in enumerate(o['beadsXY']):
        cx, cy = (b[0] - box[0] + 0.5) * K, (b[1] - box[1] + 0.5) * K
        g.ellipse((cx - r, cy - r, cx + r, cy + r), outline=(0, 255, 255)); g.text((cx - 4, cy - r - 12), str(j), fill=(255, 255, 0))
    for j, b in enumerate(o.get('leftOut', [])):
        cx, cy = (b[0] - box[0] + 0.5) * K, (b[1] - box[1] + 0.5) * K
        g.rectangle((cx - r, cy - r, cx + r, cy + r), outline=(255, 60, 60)); g.text((cx - 4, cy + r + 2), 'L' + str(j), fill=(255, 60, 60))
    v.save('%s-%s.png' % (sys.argv[2], n)); print(n, v.size, len(o['beadsXY']), 'beads, half breadth %.1f' % o['halfB'], '| lamps on the string', len(o.get('leftOut', [])))
