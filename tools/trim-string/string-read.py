# The beads from far (decision (132) point 4b): the string's tones in a picture at the hero's scale.
# A pass of the string is named by a few places read off the picture by eye; the line through them is then drawn in
# to the string itself (at each half dot along it, the lightest place within `reach` dots across, the run of those
# evened by a running middle), and the picture is read along that line:
#   middle tone        the middle one of all the readings along the string
#   lightest tenth     the mean of the lightest tenth of them
#   beads              the mean of the tops (one for each bead: the lightest place within a bead's step)
#   dark between       the mean of the lowest place between each two tops
# A light is the dot's own numbers (0.2126, 0.7152, 0.0722) over 255, as in the other reads.
# usage: string-read.py name picture.png "x,y x,y ..." [reach] [out.png]
#
# A MEASURING TOOL (decision (248) point 2b). No page, build step or test reads it; it reads pictures already taken.
# HOW IT IS CALLED, from the repo's root (each file's own head says the rest):
#   python3 tools/trim-string/gate.py <tag> ...                    the seven numbers of the gate for views/hero.<tag>.png, against the bars
#   python3 tools/trim-string/read-all.py views/hero.<tag>.png     every line of the reader for each pass of passes.txt
#   python3 tools/trim-string/inside.py views/hero.<tag>.png       INSIDE alone, with its spread
#   python3 tools/trim-string/same-beads.py views/hero.<tag>.png   the reading at the beads' own middles (beads-first.txt)
#   python3 tools/trim-string/show-beads.py views/hero.<tag>.png <out-prefix>      what the reader takes for a lamp and for a bead, drawn
#   LAMPS=off before any of them: the reader as it was before the cure.
# Pictures are named from the pictures' folder: out/work/trim of the repo (git-ignored), or the folder TRIM_PICTURES names; where neither
# stands, from where the tool is called. A picture is a first view of 1600 by 893 as tools/trim-views.mjs takes its hero (4 samples), the
# passes of passes.txt having been read off that view by eye: another view, size or seat of the tree wants its own passes.
# WHAT IT NEEDS ON THE HOST: python3 (written and run on 3.14; nothing newer than 3.8 is used), and the libraries numpy, scipy (ndimage alone)
# and Pillow (PIL: Image, ImageDraw). Read on numpy 2.5, scipy 1.18, Pillow 13.0. Nothing of node, nothing of the build.
# HOW A LAMP IS TOLD, in one line: 6 or more touching dots whose red leads blue by 60 and green leads blue by 35 of 255 at a light of 0.6 or
# more, with what they enclose and one dot round them.
# ITS WEAKNESSES:
#   - a blot inside a bead splits it for the reader: the beads are found where the beads' own dots are broadest across the line, so a drawing
#     that changes the faces changes which places are read (same-beads.py is the reading set beside it for that);
#   - a dim lamp, under a light of 0.6 or of fewer than 6 glow dots, is not told and is read as string;
#   - a red ball before the string is not left out (it is neither as light nor as yellow as a lamp); a gold one is;
#   - the passes are a few places read by eye, three passes of one view: the middle of three is told, not a spread;
#   - S1-G's two passes read only where its picture (far/s1g-hero-scale.png, S1-G scaled 0.524 so its tree is as tall as the hero's) stands
#     in the pictures' folder; it is not in the repo.
#
# THE CURE (decisions (245) point 2 and (247) point 5a): A LAMP IS NOT READ AS A BEAD. A lamp is told by its yellow glow:
# a dot whose red leads its blue by 60 or more of 255 and whose green leads its blue by 35 or more, at a light of 0.6
# or more, is a glow dot (a bead's dot in the same room leads by about 25 and 10; a lamp's glow by about 100 and 70);
# 6 or more of them touching are a lamp, with what they enclose (the lamp's white middle) and one dot round them.
# The string is not traced through a lamp, and A LAMP'S DOTS ARE NOT READ: no tone is taken where the traced line
# lies on a lamp (within a dot and a half across), no dot of the band or of the beads' own dots that is a lamp's,
# no bead whose face (the disc of the beads' half breadth about its middle) holds a dot of a lamp, and no gap but
# between two kept beads. The reader says how much it left out.
# A gold ornament before the string, where it is as light and as yellow, is left out the same way: it is no bead either.
# LAMPS=off in the environment gives the reader as it was (every number of before, to the last figure).
import sys, os
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ni

def read(path, pts, reach=3.0, show=None, name=''):
    im = Image.open(path).convert('RGB')
    a = np.asarray(im).astype(float)
    white = a.min(axis=2)
    cure = os.environ.get('LAMPS', 'on') != 'off'
    lamp = np.zeros(white.shape, bool)
    if cure:
        Lall = (0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]) / 255
        t_rb, t_gb, t_l, t_n = [float(v) for v in os.environ.get('LAMP_RULE', '60,35,0.6,6').split(',')]   # the rule; another only to try how firmly it stands
        glow = (a[..., 0] - a[..., 2] >= t_rb) & (a[..., 1] - a[..., 2] >= t_gb) & (Lall >= t_l)
        lab, nl = ni.label(glow, structure=np.ones((3, 3)))
        if nl:
            big = np.flatnonzero(np.bincount(lab.ravel())[1:] >= t_n) + 1
            glow = np.isin(lab, big)
        lamp = ni.binary_dilation(ni.binary_fill_holes(ni.binary_dilation(glow, structure=np.ones((3, 3)))), structure=np.ones((3, 3)))
        white = np.where(lamp, 0.0, white)   # the line is not drawn in to a lamp
    pts = np.array(pts, float)
    seg = np.hypot(*np.diff(pts, axis=0).T)
    s = np.concatenate([[0], np.cumsum(seg)])
    t = np.arange(0, s[-1], 0.5)
    x = np.interp(t, s, pts[:, 0]); y = np.interp(t, s, pts[:, 1])
    dx = np.gradient(x); dy = np.gradient(y); n = np.hypot(dx, dy); nx, ny = -dy / n, dx / n
    offs = np.arange(-reach, reach + 0.01, 0.5)
    w = np.stack([ni.map_coordinates(ni.gaussian_filter(white, 0.8), [y + o * ny, x + o * nx], order=1) for o in offs])
    best = offs[np.argmax(w, axis=0)]
    best = ni.median_filter(best, size=13, mode='nearest')
    best = ni.uniform_filter1d(best, 7, mode='nearest')
    px, py = x + best * nx, y + best * ny
    rgb = np.stack([ni.map_coordinates(a[..., c], [py, px], order=1) for c in range(3)], axis=1)
    lum = (0.2126 * rgb[:, 0] + 0.7152 * rgb[:, 1] + 0.0722 * rgb[:, 2]) / 255
    # the cure: the places along the line where the line itself lies on a lamp (within a dot and a half across)
    H0, W0 = white.shape
    so = np.arange(-1.5, 1.51, 0.5)
    struck = lamp[np.clip(np.round(py[None, :] + so[:, None] * ny[None, :]).astype(int), 0, H0 - 1), np.clip(np.round(px[None, :] + so[:, None] * nx[None, :]).astype(int), 0, W0 - 1)].any(axis=0)
    ok = ~struck
    clear = lambda i, j: bool(ok[max(0, i):j + 1].all())
    # tops: the lightest place within a window; the window from the string's own rhythm (the strongest return of its light)
    d = lum - ni.uniform_filter1d(lum, 41, mode='nearest')
    ac = np.correlate(d, d, 'full')[len(d) - 1:]
    # the first return of the light after it has fallen below nothing: 2 to 20 dots between beads
    lo = next((i for i in range(2, 40) if ac[i] < 0), 4)
    step = (lo + int(np.argmax(ac[lo:max(lo + 1, 40)]))) * 0.5
    win = max(3, int(round(step / 0.5 * 0.7)) | 1)
    tops = [i for i in range(len(lum)) if lum[i] == lum[max(0, i - win // 2):i + win // 2 + 1].max() and d[i] > 0]
    tops = [i for k, i in enumerate(tops) if k == 0 or i - tops[k - 1] > 1]
    lows = [int(tops[k] + np.argmin(lum[tops[k]:tops[k + 1] + 1])) for k in range(len(tops) - 1) if clear(tops[k], tops[k + 1])]
    tops = [i for i in tops if ok[i]]
    # the string as a band: at each top the bead's breadth across (where its white has fallen half way to the ground
    # beside it); the band is the middle one of those breadths wide, and every dot in it is read
    wide = []
    far_o = np.arange(-8, 8.01, 0.5)
    for i in tops:
        prof = ni.map_coordinates(white, [py[i] + far_o * ny[i], px[i] + far_o * nx[i]], order=1)
        ground = np.percentile(prof, 20); half = ground + (prof[len(prof) // 2] - ground) / 2
        l = len(prof) // 2; r = l
        while l > 0 and prof[l] > half: l -= 1
        while r < len(prof) - 1 and prof[r] > half: r += 1
        wide.append((r - l) * 0.5)
    breadth = float(np.median(wide)) if wide else 0.0
    bo = np.arange(-breadth / 2, breadth / 2 + 0.01, 0.5)
    band = np.stack([np.stack([ni.map_coordinates(a[..., c], [py + o * ny, px + o * nx], order=1) for c in range(3)], axis=1) for o in bo]).reshape(-1, 3)
    if cure:   # the band's dots that lie on a lamp are not read
        band = band[~np.stack([lamp[np.clip(np.round(py + o * ny).astype(int), 0, H0 - 1), np.clip(np.round(px + o * nx).astype(int), 0, W0 - 1)] for o in bo]).reshape(-1)]
    bl = (0.2126 * band[:, 0] + 0.7152 * band[:, 1] + 0.0722 * band[:, 2]) / 255
    bord = np.argsort(bl); bt = max(1, len(bl) // 10)
    # the beads' own dots: within the band and a dot and a half beside it, every dot of the picture that is neither
    # needle nor lamp: little colour (its least number over 0.7 of its greatest) and a light over 0.3
    H, W = white.shape
    near = np.zeros((H, W), bool)
    for o in np.arange(-breadth / 2 - 1.5, breadth / 2 + 1.51, 0.5):
        near[np.clip(np.round(py + o * ny).astype(int), 0, H - 1), np.clip(np.round(px + o * nx).astype(int), 0, W - 1)] = True
    near &= ~lamp
    L = (0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]) / 255
    glass = near & (a.min(axis=2) > 0.7 * a.max(axis=2)) & (L > 0.3)
    gl = L[glass]; grgb = a[glass]; gord = np.argsort(gl); gt = max(1, len(gl) // 10)
    # bead and gap by the string's own breadth: at each half dot along, how many of the beads' dots lie across
    # (8 dots to each side) and where their middle is; a bead is where that breadth is greatest within 2.5 dots to
    # each side, a gap the narrowest place between two beads. Read at each: the picture's light on the string's
    # middle line (the mean of three places, half a dot apart, across).
    ao = np.arange(-8, 8.01, 0.5)
    gy = np.clip(np.round(py[None, :] + ao[:, None] * ny[None, :]).astype(int), 0, H - 1)
    gx = np.clip(np.round(px[None, :] + ao[:, None] * nx[None, :]).astype(int), 0, W - 1)
    on = glass[gy, gx]
    # only the run of beads' dots that holds the traced line (a lamp or a second pass beside it is left out)
    mid = len(ao) // 2
    for j in range(on.shape[1]):
        col = on[:, j]
        k0 = mid if col[mid] else (mid - 1 if col[mid - 1] else (mid + 1 if col[mid + 1] else None))
        keep = np.zeros_like(col)
        if k0 is not None:
            l = k0
            while l >= 0 and col[l]: keep[l] = True; l -= 1
            r = k0
            while r < len(col) and col[r]: keep[r] = True; r += 1
        on[:, j] = keep
    across = on.sum(axis=0) * 0.5
    centre = np.where(across > 0, (on * ao[:, None]).sum(axis=0) / np.maximum(1, on.sum(axis=0)), 0.0)
    sm = ni.uniform_filter1d(across, 3, mode='nearest')
    beads_at = [i for i in range(len(sm)) if sm[i] >= 2 and sm[i] == sm[max(0, i - 5):i + 6].max()]
    beads_at = [i for k, i in enumerate(beads_at) if k == 0 or i - beads_at[k - 1] > 2]
    found = len(beads_at)
    gaps_at = [int(beads_at[k] + np.argmin(sm[beads_at[k]:beads_at[k + 1] + 1])) for k in range(len(beads_at) - 1)]
    if cure and beads_at:
        # a bead is kept only if no dot of a lamp lies in its face (the disc of the beads' half breadth about its middle);
        # a gap only between two kept beads, and not where the line lies on a lamp
        def free(i, rb):
            yy, xx = np.mgrid[-int(rb) - 1:int(rb) + 2, -int(rb) - 1:int(rb) + 2]; disc = np.hypot(yy, xx) <= rb
            cx, cy = px[i] + centre[i] * nx[i], py[i] + centre[i] * ny[i]
            return not lamp[np.clip(int(round(cy)) + yy[disc], 0, H - 1), np.clip(int(round(cx)) + xx[disc], 0, W - 1)].any()
        all_at = list(beads_at); kept = [True] * len(all_at)
        for _ in range(3):   # the half breadth is the kept beads' own, so it is taken again until it stands
            now = [i for k, i in enumerate(all_at) if kept[k]]
            if not now: break
            rb = float(np.median(sm[now])) / 2
            new = [kept[k] and free(i, rb) for k, i in enumerate(all_at)]
            if new == kept: break
            kept = new
        gaps_at = [g for k, g in enumerate(gaps_at) if kept[k] and kept[k + 1] and ok[g]]
        beads_at = [i for k, i in enumerate(all_at) if kept[k]]
    def on_line(i):
        v = [[ni.map_coordinates(a[..., c], [[py[i] + (centre[i] + o) * ny[i]], [px[i] + (centre[i] + o) * nx[i]]], order=1)[0] for c in range(3)] for o in (-0.5, 0, 0.5)]
        return np.mean(v, axis=0)
    heart = np.array([on_line(i) for i in beads_at]); gap = np.array([on_line(i) for i in gaps_at])
    lumof = lambda v: (0.2126 * v[:, 0] + 0.7152 * v[:, 1] + 0.0722 * v[:, 2]) / 255
    # a bead from its middle outward: rings at shares of its half breadth, twelve places round each, over all beads
    half_b = float(np.median(sm[beads_at])) / 2 if beads_at else 0.0
    rings = []
    for share in (0.0, 0.3, 0.6, 0.9, 1.3):
        got = []
        for i in beads_at:
            cx, cy = px[i] + centre[i] * nx[i], py[i] + centre[i] * ny[i]
            ang = np.arange(12) * np.pi / 6
            got.append(np.mean([[ni.map_coordinates(a[..., c], [[cy + share * half_b * np.sin(t)], [cx + share * half_b * np.cos(t)]], order=1)[0] for c in range(3)] for t in (ang if share > 0 else ang[:1])], axis=0))
        got = np.array(got)
        rings.append((share, float(np.median(lumof(got))), '%3.0f,%3.0f,%3.0f' % tuple(np.median(got, axis=0))))
    whole_len = len(lum)
    # the lamps on the string: each run of places left out, its middle and its length
    runs = []; j = 0
    while j < len(struck):
        if struck[j]:
            k = j
            while k + 1 < len(struck) and struck[k + 1]: k += 1
            runs.append(((j + k) // 2, (k - j + 1) * 0.5)); j = k + 1
        else: j += 1
    left_xy = [(float(px[m]), float(py[m]), ln) for m, ln in runs]
    tops_show = list(tops)
    if struck.any():
        lum_all = lum; keep = np.flatnonzero(ok); remap = {int(v): q for q, v in enumerate(keep)}
        lum = lum[ok]; rgb = rgb[ok]; tops = [remap[i] for i in tops]; lows = [remap[i] for i in lows]
    order = np.argsort(lum); tenth = max(1, len(lum) // 10)
    f = lambda v: '%3.0f,%3.0f,%3.0f' % tuple(v)
    out = {
        'name': name, 'dots': whole_len / 2, 'step': step, 'tops': len(tops),
        'cured': cure, 'lamps': len(runs), 'leftDots': float(struck.sum() * 0.5), 'leftOut': left_xy, 'beadsFound': found,
        'middle': float(np.median(lum)), 'middleRgb': f(rgb[np.argsort(lum)[len(lum) // 2 - 3:len(lum) // 2 + 4]].mean(0)),
        'lightest': float(lum[order[-tenth:]].mean()), 'lightestRgb': f(rgb[order[-tenth:]].mean(0)),
        'darkest': float(lum[order[:tenth]].mean()), 'darkestRgb': f(rgb[order[:tenth]].mean(0)),
        'top': float(lum[tops].mean()), 'topRgb': f(rgb[tops].mean(0)),
        'between': float(lum[lows].mean()) if lows else float('nan'), 'betweenRgb': f(rgb[lows].mean(0)) if lows else '',
        'mean': float(lum.mean()), 'meanRgb': f(rgb.mean(0)),
        'breadth': breadth, 'rings': rings,
        'beads': len(beads_at), 'pitch': float(np.median(np.diff(beads_at)) * 0.5) if len(beads_at) > 1 else 0.0,
        'beadAcross': float(np.median(sm[beads_at])), 'gapAcross': float(np.median(sm[gaps_at])) if gaps_at else 0.0,
        'heart': float(np.median(lumof(heart))), 'heartRgb': f(np.median(heart, axis=0)),
        'gap': float(np.median(lumof(gap))) if gaps_at else 0.0, 'gapRgb': f(np.median(gap, axis=0)) if gaps_at else '',
        'gapLow': float(np.sort(lumof(gap))[:max(1, len(gap) // 4)].mean()) if gaps_at else 0.0,
        'glassDots': int(glass.sum()), 'glassShare': float(glass.sum() / max(1, near.sum())),
        'glassMiddle': float(np.median(gl)), 'glassMiddleRgb': f(grgb[gord[len(gl) // 2 - 5:len(gl) // 2 + 6]].mean(0)),
        'glassLightest': float(gl[gord[-gt:]].mean()), 'glassLightestRgb': f(grgb[gord[-gt:]].mean(0)),
        'glassDarkest': float(gl[gord[:gt]].mean()), 'glassDarkestRgb': f(grgb[gord[:gt]].mean(0)),
        'glassMean': float(gl.mean()), 'glassMeanRgb': f(grgb.mean(0)),
        'glassPct': [float(v) for v in np.percentile(gl, [30, 50, 70, 80, 85, 90, 95])], 'glassPctB': [float(v) for v in np.percentile(grgb[:, 2] / 255.0, [50, 80, 90])], 'glassPctR': [float(v) for v in np.percentile(grgb[:, 0] / 255.0, [50, 80, 90])],
        'glassWhite': float((gl > 0.9).mean()), 'glassGrey': float((gl < 0.7).mean()),
        'glassBlue': float((grgb[:, 2] > grgb[:, 0] + 8).mean()),
        'bandMiddle': float(np.median(bl)), 'bandMiddleRgb': f(band[bord[len(bl) // 2 - 5:len(bl) // 2 + 6]].mean(0)),
        'bandLightest': float(bl[bord[-bt:]].mean()), 'bandLightestRgb': f(band[bord[-bt:]].mean(0)),
        'bandDarkest': float(bl[bord[:bt]].mean()), 'bandDarkestRgb': f(band[bord[:bt]].mean(0)),
        'bandMean': float(bl.mean()), 'bandMeanRgb': f(band.mean(0)),
        'bandWhite': float((bl > 0.9).mean()), 'bandDark': float((bl < 0.5).mean()),
        # for the readers beside this file: each bead's middle in the picture and the beads' half breadth, and the gaps' places
        'beadsXY': [(float(px[i] + centre[i] * nx[i]), float(py[i] + centre[i] * ny[i]), float(dx[i] / n[i]), float(dy[i] / n[i])) for i in beads_at], 'halfB': half_b,
        'gapsXY': [(float(px[i] + centre[i] * nx[i]), float(py[i] + centre[i] * ny[i])) for i in gaps_at],
    }
    out['_glass'] = glass; out['_lamp'] = lamp; out['_struck'] = struck; out['_line'] = (px, py)
    if show:
        k = 4
        box = (int(px.min()) - 12, int(py.min()) - 12, int(px.max()) + 12, int(py.max()) + 12)
        v = im.crop(box).resize(((box[2] - box[0]) * k, (box[3] - box[1]) * k), Image.NEAREST)
        g = ImageDraw.Draw(v)
        for i in range(0, len(px), 2):
            g.point(((px[i] - box[0] + 0.5) * k, (py[i] - box[1] + 0.5) * k - 3 * k), fill=(255, 0, 255))
        for i in tops_show:
            g.line([((px[i] - box[0] + 0.5) * k, (py[i] - box[1] + 0.5) * k - 5 * k), ((px[i] - box[0] + 0.5) * k, (py[i] - box[1] + 0.5) * k - 3.5 * k)], fill=(0, 255, 255))
        v.save(show)
    return out, lum

def tell_cure(o):
    if not o['cured']: return ''
    return ' | LAMPS: %d on the string, %.0f of %.0f dots along not read, %d of %d beads kept' % (o['lamps'], o['leftDots'], o['dots'], o['beads'], o['beadsFound'])

def tell(o):
    return ('%-14s %4.0f dots along, a bead every %4.1f dots (%d tops) | middle %.2f (%s) | lightest tenth %.2f (%s) | tops %.2f (%s) | dark between %.2f (%s) | darkest tenth %.2f (%s) | mean %.2f (%s)'
            % (o['name'], o['dots'], o['step'], o['tops'], o['middle'], o['middleRgb'], o['lightest'], o['lightestRgb'], o['top'], o['topRgb'], o['between'], o['betweenRgb'], o['darkest'], o['darkestRgb'], o['mean'], o['meanRgb']) + tell_cure(o))

def tell_band(o):
    return ('%-14s band %.1f dots broad | middle %.2f (%s) | lightest tenth %.2f (%s) | darkest tenth %.2f (%s) | mean %.2f (%s) | share over 0.9: %.0f %% | share under 0.5: %.0f %%'
            % (o['name'], o['breadth'], o['bandMiddle'], o['bandMiddleRgb'], o['bandLightest'], o['bandLightestRgb'], o['bandDarkest'], o['bandDarkestRgb'], o['bandMean'], o['bandMeanRgb'], 100 * o['bandWhite'], 100 * o['bandDark']))

def tell_glass(o):
    return ('%-14s beads %d dots (%.0f %% of the band and its edge) | middle %.2f (%s) | lightest tenth %.2f (%s) | darkest tenth %.2f (%s) | mean %.2f (%s) | over 0.9: %.0f %% | under 0.7: %.0f %% | bluer than red by more than 8: %.0f %%'
            % (o['name'], o['glassDots'], 100 * o['glassShare'], o['glassMiddle'], o['glassMiddleRgb'], o['glassLightest'], o['glassLightestRgb'], o['glassDarkest'], o['glassDarkestRgb'], o['glassMean'], o['glassMeanRgb'], 100 * o['glassWhite'], 100 * o['glassGrey'], 100 * o['glassBlue']))

def tell_beads(o):
    return ('%-14s %d beads, the middle step %.1f dots | a bead %.1f dots across, the narrowest between two %.1f | a bead\'s middle %.2f (%s) | between two beads %.2f (%s), the darkest quarter of those %.2f'
            % (o['name'], o['beads'], o['pitch'], o['beadAcross'], o['gapAcross'], o['heart'], o['heartRgb'], o['gap'], o['gapRgb'], o['gapLow']))

def tell_rings(o):
    return '%-14s a bead outward (share of its half breadth: light, colour): ' % o['name'] + ' | '.join('%.1f: %.2f (%s)' % r for r in o['rings'])

if __name__ == '__main__':
    name, path, pts = sys.argv[1], sys.argv[2], [tuple(float(v) for v in p.split(',')) for p in sys.argv[3].split()]
    reach = float(sys.argv[4]) if len(sys.argv) > 4 else 3.0
    o, _ = read(path, pts, reach, sys.argv[5] if len(sys.argv) > 5 else None, name)
    print(tell(o))
    print(tell_band(o))
    print(tell_glass(o))
    print(tell_beads(o))
    print(tell_rings(o))
