# look-rules.py: the measuring rules kept for the near lamp (decisions 601, 606, 611, 614).
# Needs python3 with numpy, scipy and Pillow. Run from the repo's root:
#   python3 tools/look-rules.py pale FRAME.png [...]        the pale share of the green, the 2880 view "a-800nb"
#   python3 tools/look-rules.py catch [-v] NAME=FRAME.png   lit points, lamps, green catches, warm points, white single dots (the approved first)
#   python3 tools/look-rules.py pop DIR/NAME [...]          small bright points gone at the next frame, frames DIR/NAME-0.png .. -10.png
#   python3 tools/look-rules.py run DIR NAME                the turn run at ratio 2, frames DIR/NAME-0.png .. -10.png and their .log
#   python3 tools/look-rules.py state DIR STATE             a word off against on in one state, the frames of tools/look-states.mjs
#   python3 tools/look-rules.py sheet DIR STATE OUT.png     the sheet of that state: word off beside word on, each caption names its bulbs
# The frames are the still tool's: High, 1440x900, ratio 2 (2880 wide), eleven turns a run.
import hashlib, json, os, re, sys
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


def catch_line(r):
    return f"lit points {r['points']} | lamps {r['lamps']} | green catches {r['lime']} | warm points {r['lamps'] + r['catches'] - r['lime']} | white single dots {r['wdots']}"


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
def lum(p, box=RUN):
    A = np.asarray(Image.open(p).convert('RGB').crop(box), dtype=np.float32)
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


# ---- state: a look word off against on, in one state of the page (618 point 6) ----
# Reads DIR/STATE.json, the list tools/look-states.mjs wrote, and the frames DIR/STEM-off-K.png and DIR/STEM-on-K.png
# with their records (.log). For each view: whether word off at the first turn is the file known from 615b95de (where
# one is known); whether on is off to the byte, or how many px differ and where; the draw calls and triangles; and,
# by the kept rules at the frames' own pixels, in the fir's box (the kept one, or where none is kept the one found
# from the word off picture, which the line says): the fir's mean light in its triangle,
# the lit points told apart (catch), the small bright points gone at the next frame (pop: counts a frame, frames a
# tenth of a degree apart), the step, and on the 1440x900 view at ratio 2 the pale share in the pale rule's window.
def sha(p):
    return hashlib.sha256(open(p, 'rb').read()).hexdigest()


def record(p):
    t = open(p).read()
    c = re.search(r'"drawCalls": (\d+)', t)
    n = re.search(r'"trianglesDrawn": (\d+)', t)
    return (c.group(1) if c else '?', n.group(1) if n else '?')


def state_frames(dr, v, w):
    return {k: os.path.join(dr, f"{v['stem']}-{w}-{k}.png") for k in v['turns'] if os.path.exists(os.path.join(dr, f"{v['stem']}-{w}-{k}.png"))}


def find_box(p):
    """The fir's box found from a picture, for a window with no kept box: the largest piece of the picture where
    the green stands before the red and the blue. On the windows with a kept box it finds the same top and foot within
    a few px (the phone at High apart: its top 64 px lower) and stands 2 to 5 parts in 100 of the width inside each
    side: a near read, good for word off against word on in one window, not against another window's numbers."""
    A = np.asarray(Image.open(p).convert('RGB'), dtype=np.float32)
    r, g, b = A[..., 0], A[..., 1], A[..., 2]
    gr = (g > r * 1.05) & (g > b * 1.05)
    d = ndi.uniform_filter(gr.astype(np.float32), size=max(3, round(A.shape[0] / 60))) > 0.35
    lab, n = ndi.label(d)
    if n == 0:
        return None
    k = int(np.argmax(ndi.sum(d, lab, np.arange(1, n + 1)))) + 1
    ys, xs = np.where(lab == k)
    return (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)


def state_box(v, off, on):
    """The view's kept box; where none is kept, the box found from the first picture of word off (of on, if off has none)."""
    if v.get('box'):
        return tuple(v['box']), True
    fs = off or on
    return (find_box(fs[sorted(fs)[0]]) if fs else None), False


def state_word(v, files, box):
    """The numbers of one word in one view: files is {turn: path}."""
    ks = sorted(files)
    L = np.stack([lum(files[k], box) for k in ks])
    h, w = L.shape[1:]
    yy, xx = np.mgrid[0:h, 0:w]
    tri = np.abs(xx - w / 2) <= (yy / h) * w / 2
    out = {'mean': float(L[:, tri].mean()), 'px': int(tri.sum())}
    out['catch'] = catch_read(files[ks[0]], box, box[3] - box[1])
    steps = [i for i in range(len(ks) - 1) if ks[i + 1] - ks[i] == 1]
    if steps:
        d = np.stack([np.abs(L[i + 1] - L[i])[tri] for i in steps])
        pts = []
        px = []
        gpx = []
        for i in steps:
            b, _, n = small_points(L[i], tri)
            nx = ndi.maximum_filter(L[i + 1], size=3)
            pts.append(n)
            px.append(int(b.sum()))
            gpx.append(int((b & (nx < 130)).sum()))
        out.update(step=float(d.mean()), over40=float((d > 40).mean() * 100), points=float(np.mean(pts)), gone=float(np.mean(gpx)), pop=float(np.sum(gpx) / max(np.sum(px), 1) * 100), steps=len(steps))
    if v.get('pale'):
        a, b, c = pale_of(files[ks[0]], 1640, 600)
        out['pale'] = (a / b * 100, c, pale_of(files[ks[0]], 1640, 985, 130, 90)[0])
    return out


def state(dr, name):
    man = json.load(open(os.path.join(dr, name + '.json')))
    print(f"{man['state']} ({man['says']}): the word {man['word']}, off = look {man['looks']['off']}, on = look {man['looks']['on']}")
    for v in man['views']:
        off = state_frames(dr, v, 'off')
        on = state_frames(dr, v, 'on')
        print(f"== {v['stem']}: {v['window'][0]}x{v['window'][1]} at ratio {v['ratio']}, {v['level']} | {v['bulbs']} | turns (tenths of a degree) asked {v['turns']}, off drawn {sorted(off)}, on drawn {sorted(on)}")
        both = sorted(set(off) & set(on))
        if v.get('known') and v['turns'][0] in off:
            is_it = sha(off[v['turns'][0]]) == v['known']
            print(f"   word off at turn {v['turns'][0]} is the file known from 615b95de ({v['known'][:8]}): {'YES' if is_it else 'NO, it is ' + sha(off[v['turns'][0]])[:8] + ': the build or the tool is not what drew the known file; read nothing below as against 615b95de'}")
        for k in both:
            if sha(off[k]) == sha(on[k]):
                print(f"   turn {k}: on is off TO THE BYTE ({sha(on[k])[:8]})")
                continue
            A = np.asarray(Image.open(off[k]).convert('RGB'), dtype=np.int16)
            B = np.asarray(Image.open(on[k]).convert('RGB'), dtype=np.int16)
            if A.shape != B.shape:
                print(f"   turn {k}: the two pictures are not one size: {A.shape} and {B.shape}")
                continue
            D = np.abs(A - B).max(-1)
            ys, xs = np.where(D > 0)
            print(f"   turn {k}: off {sha(off[k])[:8]}, on {sha(on[k])[:8]}: {len(ys)} px differ of {D.size} ({len(ys) / D.size * 100:.2f}%), most by {int(D.max())}, within x {xs.min()} to {xs.max()}, y {ys.min()} to {ys.max()}")
        for w, fs in (('off', off), ('on', on)):
            recs = [record(p[:-4] + '.log') for p in fs.values() if os.path.exists(p[:-4] + '.log')]
            if recs:
                print(f"   {w:3s}: draw calls {sorted(set(r[0] for r in recs))} | triangles {min(r[1] for r in recs)} to {max(r[1] for r in recs)}")
        box, kept = state_box(v, off, on)
        if not box:
            print("   no fir's box is kept for this window and none is found: no number by the rules here, the eye and the px above")
            continue
        if not kept:
            print(f"   no fir's box is kept for this window: found from the picture, {box}, the same for both words: a near read, off against on alone")
        for w, fs in (('off', off), ('on', on)):
            if not fs:
                continue
            r = state_word(v, fs, box)
            line = f"   {w:3s}: fir mean {r['mean']:.1f} ({r['px']} px) | {catch_line(r['catch'])}"
            if 'step' in r:
                line += f" | step {r['step']:.2f}, over 40 a step {r['over40']:.2f}% | small points a frame {r['points']:.0f}, px of them gone at the next frame {r['gone']:.1f} = {r['pop']:.2f}% ({r['steps']} steps)"
            if 'pale' in r:
                line += f" | pale share of the green {r['pale'][0]:.1f}, green's mean light {r['pale'][1]:.1f}, cluster window pale {r['pale'][2]:.1f}%"
            print(line)


# ---- sheet: the state's sheet, word off beside word on at the first turn both have; each caption names its bulbs ----
def sheet(dr, name, out):
    from PIL import ImageDraw, ImageFont
    man = json.load(open(os.path.join(dr, name + '.json')))
    try:
        f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 22)
        g = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 26)
    except OSError:
        f = g = ImageFont.load_default()
    cells = []
    for v in man['views']:
        off = state_frames(dr, v, 'off')
        on = state_frames(dr, v, 'on')
        both = sorted(set(off) & set(on))
        if not both:
            continue
        k = both[0]
        pair = []
        for w, p in (('off', off[k]), ('on', on[k])):
            im = Image.open(p).convert('RGB')
            box = state_box(v, off, on)[0]
            if box:
                x0, y0, x1, y1 = box
                m = round((y1 - y0) * 0.06)
                im = im.crop((max(0, x0 - m), max(0, y0 - m), min(im.width, x1 + m), min(im.height, y1 + m)))
            if im.height > 1000:
                im = im.resize((round(im.width * 1000 / im.height), 1000), Image.LANCZOS)
            same = sha(off[k]) == sha(on[k])
            pair.append((im, f"WORD {w.upper()} (look {man['looks'][w]}), {v['bulbs']}", f"{v['window'][0]}x{v['window'][1]} at ratio {v['ratio']}, {v['level']}, turn {k / 10} deg; file {sha(p)[:8]}{' = off to the byte' if same and w == 'on' else ''}"))
        cells.append(pair)
    if not cells:
        print('no view has a frame of both words: no sheet')
        return
    pad, cap, head = 24, 70, 56
    W = max(sum(c[0].width for c in pair) + pad * 3 for pair in cells)
    W = max(W, 1500)
    H = head + sum(max(c[0].height for c in pair) + cap + pad for pair in cells)
    s = Image.new('RGB', (W, H), (18, 18, 18))
    d = ImageDraw.Draw(s)
    title = f"{os.path.splitext(os.path.basename(out))[0]}  the word {man['word']} in the state {man['state']} ({man['says']}): word off left, word on right"
    d.text((pad, 12), title, font=g if d.textlength(title, font=g) <= W - 2 * pad else f, fill=(240, 240, 240))
    y = head
    for pair in cells:
        x = pad
        for im, a, b in pair:
            d.text((x, y), a, font=f, fill=(240, 240, 240))
            d.text((x, y + 32), b, font=f, fill=(190, 190, 190))
            s.paste(im, (x, y + cap))
            x += max(im.width, 700) + pad
        y += max(c[0].height for c in pair) + cap + pad
    s.save(out)
    print(out, s.size)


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
    elif word == 'state' and len(rest) == 2:
        state(rest[0], rest[1])
    elif word == 'sheet' and len(rest) == 3:
        sheet(rest[0], rest[1], rest[2])
    else:
        print('look-rules.py pale FRAME... | catch [-v] NAME=FRAME... | pop DIR/NAME... | run DIR NAME | state DIR STATE | sheet DIR STATE OUT.png')
