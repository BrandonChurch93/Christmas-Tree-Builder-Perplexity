# The gate of decisions (213) point 5 and (216) for each tag's hero picture (views/hero.<tag>.png): the second, third and fourth pass of the string and
# the middle of the three against each bar. The bars are the lead's; none is moved here.
# usage: python3 tools/trim-string/gate.py <tag> ...          LAMPS=off before it gives the reader as it was (see string-read.py's head)
import os
HERE = os.path.dirname(os.path.abspath(__file__))
PICTURES = os.environ.get('TRIM_PICTURES', os.path.join(HERE, '..', '..', 'out', 'work', 'trim'))
if os.path.isdir(PICTURES): os.chdir(PICTURES)   # pictures are named from here
import sys, re, subprocess, os, statistics
BARS = [('heart', 0.70, 0.82), ('across', 8.0, 9.3), ('middle tone', 0.73, 0.83), ('lightest tenth', 0.92, 0.97), ('dark between', 0.44, 0.60), ('over 0.9 %', 12, 24), ('INSIDE', 26.9, 1e9)]
for tag in sys.argv[1:]:
    f = 'views/hero.%s.png' % tag
    a = subprocess.run(['python3', os.path.join(HERE, 'read-all.py'), f], capture_output=True, text=True, env=dict(os.environ, PASSES=os.path.join(HERE, 'passes.txt'))).stdout
    b = subprocess.run(['python3', os.path.join(HERE, 'inside.py'), f], capture_output=True, text=True).stdout
    got = {k: [] for k, _, _ in BARS}
    for l in a.split('\n'):
        if not l.startswith('ours-'): continue
        m = re.search(r'dots along.*\| middle ([0-9.]+).*lightest tenth ([0-9.]+).*dark between ([0-9.]+)', l)
        if m: got['middle tone'].append(float(m.group(1))); got['lightest tenth'].append(float(m.group(2))); got['dark between'].append(float(m.group(3)))
        m = re.search(r'a bead ([0-9.]+) dots across.*a bead\'s middle ([0-9.]+)', l)
        if m: got['across'].append(float(m.group(1))); got['heart'].append(float(m.group(2)))
        m = re.search(r'over 0.9: ([0-9.]+) %', l)
        if m: got['over 0.9 %'].append(float(m.group(1)))
    for l in b.split('\n'):
        m = re.search(r'^ours-\S+ +%s .*INSIDE ([0-9.]+)' % re.escape(tag), l)
        if m: got['INSIDE'].append(float(m.group(1)))
    print(tag)
    for k, lo, hi in BARS:
        v = got[k]; mid = statistics.median(v) if v else None
        print('  %-15s %s | middle %s | bar %s to %s | %s' % (k, ' / '.join('%g' % x for x in v), mid, lo, hi if hi < 1e8 else 'up', 'MET' if mid is not None and lo <= mid <= hi else 'MISSED'))
