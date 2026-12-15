# look-rules.py: the measuring rules kept for the near lamp (decisions 601, 606, 611, 614).
# Needs python3 with numpy, scipy and Pillow. Run from the repo's root:
#   python3 tools/look-rules.py pale FRAME.png [...]        the pale share of the green, the 2880 view "a-800nb"
#   python3 tools/look-rules.py catch [-v] NAME=FRAME.png   lit points, lamps, green catches, warm points, white single dots (the approved first)
#   python3 tools/look-rules.py pop DIR/NAME [...]          small bright points gone at the next frame, frames DIR/NAME-0.png .. -10.png
#   python3 tools/look-rules.py run DIR NAME                the turn run at ratio 2, frames DIR/NAME-0.png .. -10.png and their .log
# The frames are the still tool's: High, 1440x900, ratio 2 (2880 wide), eleven turns a run.
import os, re, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

W3 = np.array([0.2126, 0.7152, 0.0722], np.float32)
APPROVED = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'references', 'approved', 'S1e.jpg')
AB = (1285, 195, 2020, 1215)    # the approved's fir
F2 = (1340, 370, 2170, 1430)    # the fir of the 2880 view a-800nb
RUN = (1480, 300, 2390, 1440)   # the fir of the first view at ratio 2


# ---- pale: the pale-green rule (601) ----
def pale_of(p, x, y, w=270, h=618):
    A = np.asarray(Image.open(p).convert('RGB').crop((x, y, x + w, y + h)), dtype=float)
    r, g, b = A[..., 0], A[..., 1], A[..., 2]
    L = 0.2126 * r + 0.7152 * g + 0.0722 * b
    gr = (g > r) & (g > b)
    return (gr & (L >= 100) & (L < 200)).mean() * 100, gr.mean() * 100, L[gr].mean()


def pale(paths):
    for p in paths:
        a, b, c = pale_of(p, 1640, 600)
        k = pale_of(p, 1640, 985, 130, 90)[0]
        print(f"{p[-22:]}: pale share of the green {a / b * 100:.1f} | green's mean light {c:.1f} | cluster window pale {k:.1f}%")


# ---- catch: lamps and catches told apart (606 point 5, 611 point 6) ----
# A lit point is a peak of 170 or more, 70 over its ground, in the fir's triangle. It is a LAMP if its light
# smoothed over 1.5 px is 200 or more; every other lit point is a CATCH. A catch is GREEN if in the 3x3 at its
# peak the green stands before the red and the blue (a lit needle). WARM POINTS are lamps and catches not green.
# SINGLE DOTS are places of light 225 or over that are 1 or 2 px; WHITE if the blue is 0.85 of the red or more.
def fir(path, box, H=530):
    im = Image.open(path).convert('RGB').crop(box)
    if im.height != H:
        im = im.resize((round(im.width * H / im.height), H), Image.LANCZOS)
    return im


def lit_points(im, floor=170, rise=70):
    a = np.asarray(im, dtype=np.float32)
    L = a @ W3
    h, w = L.shape
    yy, xx = np.mgrid[0:h, 0:w]
    tri = np.abs(xx - w / 2) <= (yy / h) * w / 2 + 6
    Ls = ndi.gaussian_filter(L, 0.7)
    ground = ndi.median_filter(L, size=15)
    pk = (Ls == ndi.maximum_filter(Ls, size=5)) & (Ls >= floor) & (Ls - ground >= rise) & tri
    ys, xs = np.where(pk)
    return list(zip(ys.tolist(), xs.tolist()))


def catch_read(p, box, H):
    f = fir(p, box, H=H)
    pts = lit_points(f)
    a = np.asarray(f, dtype=np.float32)
    L = a @ W3
    h, w = L.shape
    Ls = ndi.gaussian_filter(L, 0.7)
    L15 = ndi.gaussian_filter(L, 1.5)
    ground = ndi.median_filter(L, size=15)
    m5 = np.stack([ndi.uniform_filter(a[..., c], 5) for c in range(3)], -1)
    m3 = np.stack([ndi.uniform_filter(a[..., c], 3) for c in range(3)], -1)
    lamps = 0
    area = []
    warm = []
    lime = 0
    for y, x in pts:
        if L15[y, x] >= 200:
            lamps += 1
            continue
        g = ground[y, x]
        half = g + (Ls[y, x] - g) / 2
        y0, y1, x0, x1 = max(0, y - 10), min(h, y + 11), max(0, x - 10), min(w, x + 11)
        lab, _ = ndi.label(Ls[y0:y1, x0:x1] >= half)
        area.append(int((lab == lab[y - y0, x - x0]).sum()))
        c = m5[y, x]
        warm.append((c[0] - c[2]) / max(c[0], 1))
        q = m3[y, x]
        lime += int(q[1] > q[0] and q[1] > q[2])
    yy, xx = np.mgrid[0:h, 0:w]
    tri = np.abs(xx - w / 2) <= (yy / h) * w / 2 + 6
    br = (L >= 225) & tri
    lab, n = ndi.label(br)
    idx = np.arange(1, n + 1)
    ar = np.array(ndi.sum(br, lab, idx))
    sm = ar <= 2
    rr = np.array(ndi.mean(a[..., 0], lab, idx))
    bb = np.array(ndi.mean(a[..., 2], lab, idx))
    area = np.array(area)
    warm = np.array(warm)
    hard = area <= 3
    white = warm < 0.25
    return dict(points=len(pts), lamps=lamps, catches=len(area), soft=int((~hard).sum()), hard=int(hard.sum()),
                salt=int((hard & white).sum()), area=area, wm=warm, lime=lime,
                dots=int(sm.sum()), wdots=int((sm & (bb >= 0.85 * rr)).sum()))


def catch_show(n, p, b=F2, H=1060, wide=False):
    r = catch_read(p, b, H)
    print(f"{n:10s} lit points {r['points']:4d} | lamps {r['lamps']:3d} | catches {r['catches']:3d} | soft {r['soft']:3d} | hard {r['hard']:3d} | salt {r['salt']:3d} | GREEN catches {r['lime']:3d} | WARM points (lamps + catches not green) {r['lamps'] + r['catches'] - r['lime']:3d} | single dots {r['dots']:3d}, white {r['wdots']:3d}")
    if wide:
        print('   area px 10,25,50,75,90:', np.percentile(r['area'], [10, 25, 50, 75, 90]).round(1),
              '| warmth 10,25,50,75,90:', np.percentile(r['wm'], [10, 25, 50, 75, 90]).round(2))


def catch(args):
    wide = '-v' in args
    catch_show('approved', APPROVED, AB, 1020, wide)
    for a in args:
        if a != '-v':
            n, p = a.split('=')
            catch_show(n, p, wide=wide)


# ---- the frames of a turn run ----
def lum(p):
    A = np.asarray(Image.open(p).convert('RGB').crop(RUN), dtype=np.float32)
    return 0.2126 * A[..., 0] + 0.7152 * A[..., 1] + 0.0722 * A[..., 2]


def frames(stem):
    L = np.stack([lum(f'{stem}-{k}.png') for k in range(11)])
    h, w = L.shape[1:]
    yy, xx = np.mgrid[0:h, 0:w]
    return L, np.abs(xx - w / 2) <= (yy / h) * w / 2


def small_points(Lk, tri):
    b = (Lk > 190) & tri
    lab, m = ndi.label(b)
    sz = ndi.sum(b, lab, np.arange(1, m + 1))
    ok = np.zeros(m + 1, bool)
    ok[1:] = sz <= 4
    return ok[lab], lab, int(ok.sum())


# ---- pop: small bright points (over 190, 4 px or fewer) gone at the next frame (under 130 in the 3x3), as counts (614 point 2) ----
def pop(stems):
    for a in stems:
        L, tri = frames(a)
        pts = []
        gone = []
        px = []
        gpx = []
        for k in range(10):
            b, lab, n = small_points(L[k], tri)
            nx = ndi.maximum_filter(L[k + 1], size=3)
            g = b & (nx < 130)
            pts.append(n)
            px.append(int(b.sum()))
            gpx.append(int(g.sum()))
            gl = np.unique(lab[g])
            gone.append(len(gl[gl > 0]))
        print(f"{a}: small points a frame {np.mean(pts):.0f} ({np.mean(px):.0f} px) | px of them gone at the next frame {np.mean(gpx):.1f} = {np.sum(gpx) / np.sum(px) * 100:.2f}% | points with a px gone {np.mean(gone):.1f}")


# ---- run: the turn run at ratio 2 ----
def run(dr, n):
    stem = os.path.join(dr, n)
    L, tri = frames(stem)
    N = int(tri.sum())
    D = np.diff(L, axis=0)
    d = D[:, tri]
    a = np.abs(d)
    rng = (L.max(0) - L.min(0))[tri]
    tw = ((d[:-1] > 40) & (d[1:] < -40)) | ((d[:-1] < -40) & (d[1:] > 40))
    nb = []
    hold = []
    gone = []
    for k in range(10):
        b, _, m = small_points(L[k], tri)
        nx = ndi.maximum_filter(L[k + 1], size=3)
        nb.append(m)
        hold.append((nx[b] > 190).mean() * 100)
        gone.append((nx[b] < 130).mean() * 100)
    calls = set()
    tris = set()
    for k in range(11):
        t = open(f'{stem}-{k}.log').read()
        calls.add(re.search(r'"drawCalls": (\d+)', t).group(1))
        tris.add(re.search(r'"trianglesDrawn": (\d+)', t).group(1))
    print(f"{n}: px {N} | mean {L[:, tri].mean():.1f} | step {a.mean():.2f} | over 40 a step {(a > 40).mean() * 100:.2f}% | over 100 a step {(a > 100).mean() * 100:.2f}% | swing over 100 {(rng > 100).mean() * 100:.2f}% over 150 {(rng > 150).mean() * 100:.2f}% | twinkling {tw.any(0).mean() * 100:.2f}% | small points {np.mean(nb):.0f}, hold {np.mean(hold):.1f}%, pop {np.mean(gone):.2f}%")
    print(f"   draw calls {sorted(calls)} | triangles {min(tris)} to {max(tris)}")


if __name__ == '__main__':
    word, rest = (sys.argv[1] if len(sys.argv) > 1 else ''), sys.argv[2:]
    if word == 'pale':
        pale(rest)
    elif word == 'catch':
        catch(rest)
    elif word == 'pop':
        pop(rest)
    elif word == 'run' and len(rest) == 2:
        run(rest[0], rest[1])
    else:
        print('look-rules.py pale FRAME... | catch [-v] NAME=FRAME... | pop DIR/NAME... | run DIR NAME')
