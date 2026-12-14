# The passes of passes.txt read with string-read.py: S1-G's two (where its picture stands in the pictures' folder), and ours' three on each
# picture named. Prints for each pass the string's line, the beads, a bead outward and the beads' own dots.
# usage: python3 tools/trim-string/read-all.py views/hero.<tag>.png ...     (see string-read.py's head for the folder the pictures are named from)
#        SHOW=1 writes each pass's trace to /tmp/trace-<pass>.png. PASSES=<file> names another list of passes.
import os
HERE = os.path.dirname(os.path.abspath(__file__))
PICTURES = os.environ.get('TRIM_PICTURES', os.path.join(HERE, '..', '..', 'out', 'work', 'trim'))
if os.path.isdir(PICTURES): os.chdir(PICTURES)   # pictures are named from here
import sys, importlib.util
sp = importlib.util.spec_from_file_location('sr', os.path.join(HERE, 'string-read.py')); sr = importlib.util.module_from_spec(sp); sp.loader.exec_module(sr)
passes = [l.strip().split('|') for l in open(os.environ.get('PASSES', os.path.join(HERE, 'passes.txt'))) if l.strip()]
pics = sys.argv[1:]
jobs = [(n, p, pts) for n, p, pts in passes if n.startswith('S1-G')] + [(n + ' ' + pic.split('/')[-1][5:-4], pic, pts) for pic in pics for n, p, pts in passes if n.startswith('ours')]
for n, p, pts in jobs:
    if not os.path.exists(p): print('%s: its picture %s is not in %s; not read' % (n, p, os.getcwd())); continue
    o, _ = sr.read(p, [tuple(float(v) for v in q.split(',')) for q in pts.split()], 3.0, ('/tmp/trace-' + n.replace(' ', '-') + '.png') if os.environ.get('SHOW') else None, n)
    print(sr.tell(o))
    print(sr.tell_beads(o)); print(sr.tell_rings(o)); print(sr.tell_glass(o)); print()
