"""Draws the rug of the Fireside Living Room as a colour file, knot by knot, from a chart written here.

  python3 -B pipeline/rooms/rug_chart.py --out public/assets/rooms [--flat some/folder]

No picture goes in: every figure is a rule in this file, and one seed makes the same files each time on one
machine. The rug is 2.54 by 1.60 m (the plan's box). A knot is 4 mm a side, a village rug's coarse knot and the
size of the nodes S1e shows, so the chart is 635 knots along the rug and 400 across. Out, sRGB WebP, the rug's
length along the picture's width:

  living-rug-colour-2048.webp   2048 by 1290, about 3.2 pixels a knot (High)
  living-rug-colour-1024.webp   1024 by 645 (Medium)
  living-rug-colour-512.webp     512 by 323 (Low)

THE CHART, from the edge inward, as the approved view S1e lets it be read (a far corner, one short end and a
slant of the field; the rest is carried on by the chart's own rule): a thin edge line; a narrow pale guard with a
chain of small lozenges; the broad band, a pale ground with a dark vine that swings from side to side round a
rosette and through a bud at each swing, dark leaves and dashes; an inner guard of two pale toothed stripes about
a rust stripe; and the field, brick red with darker red brown in broad stepped patches, tone on tone, with a
lozenge lattice of rosettes, filled lozenges and leaves, a gold corner piece with a stepped edge in each corner
and a stepped medallion with two pendants in the middle. The hand's wobble moves every line by up to a knot.

THE PILE. Each knot has its own depth of dye; the wool changes by lot in bands across the rug; a knot's tuft
stands highest at its middle and dips toward the next row; the tufts gather in locks of two or three knots, each
with a lit crown and a dark gap about it, as worn wool pile stands and as S1e shows it; each picture point takes
the yarn of a place up to 0.4 of a knot away, so two yarns meet in a ragged soft edge and not in a straight one;
the pile leans in slow patches; where it is worn thin the tone greys toward the foundation.
"""
import argparse
import os

import numpy as np
from PIL import Image

NX, NY = 635, 400
SIZES = ((2048, 1290), (1024, 645), (512, 323))
SEED = 1216

# Linear light. NAVY to PLUM are the room's fitted colours of the rug by rule (roomSettings.living); the field's
# brick is a little less red than the rule's. The broad band's two yarns are each fitted from its own cut of
# S1e, the ground alone and the figure alone, at two places along the band (S1e's light turns the ground violet
# at the far place and pink at the near one, and the room's light does not): MAUVE, its ground, a dusty plum,
# and INDIGO, its figure, a dark blue a fifth as light as the ground.
# The ground's level was fitted last, under the baked light of b21 at the hero lens: with S1e's mottle smoothed
# by two dots the ground read level with S1e's in light and too blue, so its blue went from 0.225 to 0.178 and
# its red from 0.24 to 0.26. The figure stays: lifted to the number of S1e's near place it read as blue lines.
BRICK, NAVY, ROSE, CREAM, GOLD, PLUM, KIN, OLIVE, RUST, DUSTY, SLATE, PALE, MAUVE, MAROON, INDIGO = range(15)
PALETTE = np.array([
    (0.24, 0.132, 0.091), (0.024, 0.024, 0.042), (0.2, 0.142, 0.146), (0.36, 0.305, 0.24), (0.21, 0.137, 0.07),
    (0.075, 0.042, 0.055), (0.105, 0.042, 0.024), (0.095, 0.075, 0.032), (0.212, 0.118, 0.091),
    (0.31, 0.251, 0.218), (0.105, 0.098, 0.135), (0.252, 0.216, 0.174), (0.26, 0.19, 0.178), (0.165, 0.072, 0.047),
    (0.038, 0.036, 0.072),
])
FOUNDATION = np.array((0.24, 0.2, 0.165))
E1, E2, E3, E4 = 3, 12, 55, 72
# How deep the pile dips between two rows of knots and between two knots of a row, as a share of its light.
TUFT = (0.3, 0.16)
# The locks: worn wool pile gathers into locks of two or three knots, each with a crown that takes the light and
# a gap about it that takes none. They have no side: a gap is darker and a crown lighter alike from every way of
# looking and under every light. LOCK: the pitch in knots of the larger locks and of the smaller ones that lie
# among them, the smaller ones' share, the light left in a gap as a share, how much more a crown takes, how
# sharply the crowns stand out of the gaps.
LOCK = (2.6, 1.7, 0.45, 0.42, 0.87, 1.5)


def srgb(lin):
    lin = np.clip(lin, 0.0, 1.0)
    return np.where(lin <= 0.0031308, lin * 12.92, 1.055 * lin ** (1 / 2.4) - 0.055)


def smooth(rng, shape, cells):
    """Slow noise in 0 to 1: a small sheet of chance numbers drawn up to the shape, bicubic."""
    small = rng.random((cells[1] + 3, cells[0] + 3)).astype(np.float32)
    im = Image.fromarray(small, mode='F').resize((shape[0] + 8, shape[1] + 8), Image.BICUBIC)
    return np.clip(np.asarray(im)[4:-4, 4:-4].T, 0.0, 1.0)


def hash2(a, b, seed):
    h = (a.astype(np.int64) * 374761393 + b.astype(np.int64) * 668265263 + seed * 1442695041) & 0xFFFFFFFF
    h = ((h ^ (h >> 13)) * 1274126177) & 0xFFFFFFFF
    h = h ^ (h >> 16)
    return (h & 0xFFFFFF) / float(1 << 24)


def gem(u, v):
    u, v = np.abs(u), np.abs(v)
    return np.maximum(np.maximum(u, v), 0.72 * (u + v))


def grow(mask, r):
    out = mask.copy()
    for _ in range(r):
        n = out.copy()
        n[1:, :] |= out[:-1, :]
        n[:-1, :] |= out[1:, :]
        n[:, 1:] |= out[:, :-1]
        n[:, :-1] |= out[:, 1:]
        out = n
    return out


def shrink(mask, r):
    return ~grow(~mask, r)


def lattice(X, Y, period):
    """The field's figures: 0 none, 1 line or petal, 2 a rosette's middle, 3 a leaf. And each cell's own number."""
    kind = np.zeros(X.shape, np.int8)
    ca, cb = np.rint(X / period), np.rint(Y / period)
    u, v = X - period * ca, Y - period * cb
    sort = hash2(ca, cb, 3)
    g = gem(u, v)
    lo = np.abs(u) + np.abs(v)
    s, t = (u + v) * 0.7071, (u - v) * 0.7071
    leaf = (np.abs(np.abs(s) - 10) / 2.4 + np.abs(t) / 6.5 <= 1) | (np.abs(np.abs(t) - 10) / 2.4 + np.abs(s) / 6.5 <= 1)
    whole = sort < 0.5
    filled = (sort >= 0.5) & (sort < 0.72)
    kind[leaf & ~filled] = 3
    kind[whole & (lo >= 8) & (lo <= 9)] = 1
    kind[whole & (g <= 3.6)] = 1
    kind[whole & (g <= 1.4)] = 2
    # About one cell in five holds a filled lozenge with a hook at each end in place of the rosette.
    kind[filled & (lo <= 8)] = 1
    kind[filled & (np.abs(np.abs(u) - 10) <= 1) & (np.abs(v) <= 3)] = 1
    kind[filled & (lo <= 3)] = 2
    # The second lattice, between the first: a small rosette and four dots.
    u2 = X - period * (np.floor(X / period) + 0.5)
    v2 = Y - period * (np.floor(Y / period) + 0.5)
    g2 = gem(u2, v2)
    kind[g2 <= 2.3] = 1
    kind[g2 <= 0.8] = 2
    dots = ((np.abs(np.abs(u2) - 5) <= 0.6) & (np.abs(v2) <= 0.6)) | ((np.abs(np.abs(v2) - 5) <= 0.6) & (np.abs(u2) <= 0.6))
    kind[dots] = 1
    return kind, ca, cb


def band(u, v, length, seed):
    """The broad band's figure in its own measures: u along it in knots, v across it (-21 outer edge, 21 inner).
    The ground is pale and the figure dark, as S1e's band reads."""
    out = np.full(u.shape, MAUVE, np.int8)
    phase = u / length
    k = np.rint(phase)
    du = u - k * length
    odd = np.mod(k, 2)
    # Small dark dashes lie in the ground, along the band.
    cu, cv = np.floor(u / 7), np.floor(v / 5)
    pick = hash2(cu, cv, seed)
    dash = (np.abs(u - 7 * cu - 3.5) <= 2.6) & (np.abs(v - 5 * cv - 2.5) <= 1.1) & (pick < 0.42)
    out[dash] = np.where(pick < 0.28, INDIGO, PLUM)[dash]
    # The vine swings from one side of the band to the other, round each rosette, three knots thick.
    swing = 14.0 * (1.0 - 2.0 * np.abs(np.mod(phase, 2.0) - 1.0))
    vine = np.rint(swing)
    out[np.abs(v - vine) <= 1.8] = INDIGO
    # A leaf on the vine at each quarter of a swing, on its outer side.
    q = np.rint(phase * 2.0 - 0.5)
    lu = u - (q + 0.5) * 0.5 * length
    here = np.rint(14.0 * (1.0 - 2.0 * np.abs(np.mod((q + 0.5) * 0.5, 2.0) - 1.0)))
    lv = v - here - 5.5 * np.sign(here)
    leaf = np.abs(lu) / 4.4 + np.abs(lv) / 6.2 <= 1
    tone = hash2(q, q * 0 + 3, seed)
    out[leaf] = np.where(tone < 0.55, INDIGO, np.where(tone < 0.8, PLUM, SLATE))[leaf]
    out[leaf & (np.abs(lu) <= 0.5) & (np.abs(lv) <= 3)] = DUSTY
    # A small bud across the band from the vine at each rosette.
    bv = v + np.where(odd > 0.5, 15.0, -15.0)
    bud = np.abs(du) + np.abs(bv) <= 5.5
    out[bud] = INDIGO
    out[bud & (np.abs(du) + np.abs(bv) <= 2)] = RUST
    # The bud on the vine between two rosettes.
    pu = u - (np.floor(phase) + 0.5) * length
    out[np.abs(pu) / 8.5 + np.abs(v) / 16.5 <= 1] = INDIGO
    out[np.abs(pu) / 4.6 + np.abs(v) / 10 <= 1] = RUST
    out[np.abs(pu) / 2.2 + np.abs(v) / 5 <= 1] = DUSTY
    # The rosette: eight petals about a dark heart.
    g = gem(du, v)
    out[g <= 11.5] = INDIGO
    out[g <= 9] = RUST
    cut = ((np.minimum(np.abs(du), np.abs(v)) <= 0.6) | (np.abs(np.abs(du) - np.abs(v)) <= 0.6)) & (g > 5) & (g <= 9)
    out[cut] = INDIGO
    out[g <= 4.5] = INDIGO
    out[g <= 3] = ROSE
    out[g <= 1.2] = CREAM
    return out


def chart(rng):
    i = np.arange(NX, dtype=np.float64)[:, None] + np.zeros((1, NY))
    j = np.arange(NY, dtype=np.float64)[None, :] + np.zeros((NX, 1))
    x, y = i - (NX - 1) / 2, j - (NY - 1) / 2
    X = np.rint(x + 2.0 * smooth(rng, (NX, NY), (26, 16)) - 1.0)
    Y = np.rint(y + 2.0 * smooth(rng, (NX, NY), (26, 16)) - 1.0)
    ax, ay = np.abs(X), np.abs(Y)
    hx, hy = (NX - 1) / 2, (NY - 1) / 2
    dx0, dy0 = hx - np.abs(x), hy - np.abs(y)
    dx, dy = hx - ax, hy - ay
    edge = np.minimum(dx0, dy0)
    d = np.where(edge < E2, edge, np.maximum(np.minimum(dx, dy), E2))
    longside = dy <= dx

    # The field's grounds: brick red, with darker red brown in broad stepped patches.
    ground = np.full((NX, NY), BRICK, np.int8)
    bx, by = (4 * np.floor(X / 4)).astype(np.int64), (4 * np.floor(Y / 4)).astype(np.int64)
    slow = smooth(rng, (NX, NY), (10, 6))
    patch = slow[np.clip(bx + NX // 2 + 2, 0, NX - 1), np.clip(by + NY // 2 + 2, 0, NY - 1)]
    ground[patch > 0.57] = MAROON
    line = np.full((NX, NY), -1, np.int8)
    fx, fy = hx - E4, hy - E4
    qx, qy = 4 * np.floor(ax / 4) + 2, 4 * np.floor(ay / 4) + 2
    corner = (fx - qx) / 175.0 + (fy - qy) / 119.0 < 1.0
    ground[corner] = GOLD
    ground[corner & (patch > 0.7)] = OLIVE
    line[grow(corner, 1) & ~corner] = NAVY
    line[corner & ~shrink(corner, 1)] = CREAM
    mx, my = 3 * np.floor(ax / 3) + 1.5, 3 * np.floor(ay / 3) + 1.5
    m = mx / 100.0 + my / 70.0
    for reach, tone, rim in ((1.0, PLUM, CREAM), (0.7, RUST, NAVY), (0.4, GOLD, CREAM), (0.15, NAVY, CREAM)):
        inside = m < reach
        ground[inside] = tone
        line[inside] = -1
        line[inside & ~shrink(inside, 1)] = rim
    line[grow(m < 1.0, 1) & ~(m < 1.0)] = NAVY
    px, py = 3 * np.floor(ax / 3) + 1.5, 3 * np.floor(ay / 3) + 1.5
    pend = np.abs(px - 131) / 24.0 + py / 17.0
    for reach, tone, rim in ((1.0, PLUM, CREAM), (0.58, RUST, NAVY), (0.24, CREAM, RUST)):
        inside = pend < reach
        ground[inside] = tone
        line[inside] = -1
        line[inside & ~shrink(inside, 1)] = rim
    line[grow(pend < 1.0, 1) & ~(pend < 1.0) & ~(m < 1.0)] = NAVY
    line[(ay <= 0.6) & (ax > 155) & (ax < 167)] = NAVY

    # The figures on each ground, a darker or paler kin of it.
    kind, ca, cb = lattice(X, Y, 30.0)
    pick = hash2(ca, cb, 7)
    figure = {BRICK: KIN, MAROON: KIN, GOLD: OLIVE, OLIVE: KIN, PLUM: ROSE, RUST: PLUM, NAVY: CREAM, CREAM: RUST}
    leafA = {BRICK: OLIVE, MAROON: OLIVE, GOLD: RUST, OLIVE: RUST, PLUM: SLATE, RUST: NAVY, NAVY: DUSTY, CREAM: RUST}
    heart = {BRICK: ROSE, MAROON: ROSE, GOLD: BRICK, OLIVE: GOLD, PLUM: CREAM, RUST: CREAM, NAVY: RUST, CREAM: NAVY}
    col = ground.copy()
    for g0 in figure:
        on = ground == g0
        col[on & (kind == 1)] = figure[g0]
        col[on & (kind == 3)] = np.where(pick < 0.72, figure[g0], leafA[g0])[on & (kind == 3)]
        col[on & (kind == 2)] = np.where(pick < 0.55, heart[g0], GOLD if g0 in (BRICK, MAROON) else CREAM)[on & (kind == 2)]
    # The medallion's heart: a pale star of eight points.
    star = gem(X, Y)
    col[(star <= 9) & (ground == NAVY)] = CREAM
    col[(star <= 9) & ((np.minimum(ax, ay) <= 0.6) | (np.abs(ax - ay) <= 0.6)) & (star > 4)] = NAVY
    col[star <= 4] = RUST
    col[star <= 1.6] = CREAM
    col[line >= 0] = line[line >= 0]

    # The inner guard: two pale toothed stripes about a rust stripe with small lozenges.
    t = np.where(longside, X, Y)
    g = d - E3
    tooth = np.abs(np.mod(t, 6.0) - 3.0)
    inner = np.full((NX, NY), DUSTY, np.int8)
    inner[(g >= 2) & (g < 6) & (tooth < (g - 2) * 0.8)] = RUST
    inner[(g >= 11) & (g < 15) & (tooth < (14 - g) * 0.8)] = RUST
    mid = (g >= 6) & (g < 11)
    inner[mid] = RUST
    lz = np.abs(np.mod(t, 8.0) - 4.0) + np.abs(g - 8.0)
    inner[mid & (lz <= 2)] = np.where(hash2(np.floor(t / 8.0), g * 0, 9) < 0.5, CREAM, SLATE)[mid & (lz <= 2)]
    inner[mid & (lz <= 0.5)] = NAVY
    inner[(g < 1) | (g >= 16)] = NAVY
    inner[(g == 1) | (g == 15)] = CREAM
    inner[(g == 6) | (g == 10)] = PLUM
    col[(d >= E3) & (d < E4)] = inner[(d >= E3) & (d < E4)]

    # The broad band, with a great rosette in each corner.
    v = d - E2 - 21.5
    seven = (2 * (hx - E3)) / 7.0
    four = (2 * (hy - E3)) / 4.0
    along = band(X, v, seven, 21)
    across = band(Y - 0.5 * four, v, four, 43)
    broad = np.where(longside, along, across)
    in_corner = (dx < E3) & (dy < E3)
    mid_c = E2 + 21.5
    cu, cv = dx - mid_c, dy - mid_c
    cg = gem(cu, cv)
    block = np.full((NX, NY), MAUVE, np.int8)
    block[cg <= 17] = INDIGO
    block[cg <= 15.5] = RUST
    block[(cg <= 15.5) & (cg > 8) & ((np.minimum(np.abs(cu), np.abs(cv)) <= 0.6) | (np.abs(np.abs(cu) - np.abs(cv)) <= 0.6))] = INDIGO
    block[cg <= 8] = INDIGO
    block[cg <= 6.5] = ROSE
    block[cg <= 3.2] = CREAM
    block[cg <= 1.2] = RUST
    sp = (np.abs(np.abs(cu) - 18) <= 1.2) & (np.abs(np.abs(cv) - 18) <= 1.2)
    block[sp] = INDIGO
    broad = np.where(in_corner, block, broad)
    col[(d >= E2) & (d < E3)] = broad[(d >= E2) & (d < E3)]

    # The outer guard: a pale ground between two lines, with a chain of small rust lozenges and dark points.
    te = np.where(dy0 <= dx0, x, y)
    ge = edge - E1
    outer = np.full((NX, NY), DUSTY, np.int8)
    lz = np.abs(np.mod(te, 8.0) - 4.0) + np.abs(ge - 4.0)
    outer[lz <= 2] = RUST
    outer[lz <= 0.5] = NAVY
    outer[(np.abs(np.mod(te + 4.0, 8.0) - 4.0) <= 0.6) & (np.abs(ge - 4.0) <= 0.6)] = PLUM
    outer[(ge < 1) | (ge >= 8)] = NAVY
    outer[(ge == 1) | (ge == 7)] = CREAM
    col[(edge >= E1) & (edge < E2)] = outer[(edge >= E1) & (edge < E2)]
    # The edge: a pale bound line along the long sides, a dark one at the short ends where the fringe begins.
    col[edge < E1] = np.where(dy0 <= dx0, PALE, PLUM)[edge < E1]
    return col


def pile(col, rng):
    """The knots' colours in linear light: each knot's own depth, and the wool's lots in bands across the rug."""
    rgb = PALETTE[col]
    rgb = rgb * np.exp(rng.normal(0.0, 0.085, col.shape))[..., None]
    # A lot of wool lasts 20 to 90 rows of knots; each colour has its own lots.
    for tone in range(len(PALETTE)):
        # The band's dark blue came to the chart last and takes its lots from a seed of its own.
        lots = rng if tone < INDIGO else np.random.default_rng(SEED + 2)
        lot = np.ones(NX)
        at = 0
        while at < NX:
            run = int(lots.integers(14, 60))
            lot[at:at + run] = np.exp(lots.normal(0.0, 0.09 if tone in (BRICK, MAROON, MAUVE, GOLD, RUST) else 0.05))
            at += run
        lot = np.convolve(np.pad(lot, 3, mode='edge'), np.ones(7) / 7.0, mode='valid')
        warm = 1.0 + 0.5 * (lot - 1.0)
        on = col == tone
        rgb[on] = (rgb * lot[:, None, None] * np.stack([warm, np.ones(NX), 1.0 / warm], axis=-1)[:, None, :])[on]
    return rgb


def draw(rgb, rng, size):
    """The picture at twice the size asked, then halved: w along the rug, h across it."""
    w, h = 2 * size[0], 2 * size[1]
    x0 = (np.arange(w)[None, :] + 0.5) / w * NX
    y0 = (np.arange(h)[:, None] + 0.5) / h * NY
    kx = x0 + (rng.random((h, w)) - 0.5) * 0.8
    ky = y0 + (rng.random((h, w)) - 0.5) * 0.8
    out = rgb[np.clip(kx.astype(np.int32), 0, NX - 1), np.clip(ky.astype(np.int32), 0, NY - 1)].astype(np.float32)
    # A knot's tuft stands highest at its middle. The rows of knots lie across the rug with the wefts between
    # them, so the dip between two rows is deeper than the dip between two knots of one row.
    rx, ry = 2.0 * (x0 - np.floor(x0)) - 1.0, 2.0 * (y0 - np.floor(y0)) - 1.0
    tuft = ((1.0 - TUFT[0] * rx * rx - TUFT[1] * ry * ry) / (1.0 - (TUFT[0] + TUFT[1]) / 3.0)).astype(np.float32)
    out *= tuft[..., None]
    out *= locks(rng, w, h)[..., None]
    # Where the pile is worn thin: in slow patches, more toward the middle of the rug than at its bands.
    slow = smooth(rng, (w, h), (9, 6)).T
    fine = smooth(rng, (w, h), (64, 40)).T
    xs = np.abs((np.arange(w)[None, :] + 0.5) / w - 0.5) * 2.0
    ys = np.abs((np.arange(h)[:, None] + 0.5) / h - 0.5) * 2.0
    middle = 1.0 - 0.35 * np.maximum(xs, ys)
    thin = np.clip((0.45 * slow + 0.55 * fine) * middle * 2.6 - 0.95, 0.0, 1.0)
    bare = (rng.random((h, w)) < 0.015 + 0.16 * thin).astype(np.float32) * 0.4
    share = np.maximum(0.1 * thin, bare)[..., None]
    out = out * (1.0 - share) + FOUNDATION.astype(np.float32) * share
    # The pile's lean in slow patches, and the fibres' own small shade.
    lean = 0.93 + 0.14 * smooth(rng, (w, h), (14, 9)).T
    fibre = 1.0 + 0.07 * (rng.random((h, w)).astype(np.float32) - 0.5) * 2.0
    out *= (lean * fibre)[..., None]
    out = out.reshape(h // 2, 2, w // 2, 2, 3).mean(axis=(1, 3))
    return out


def locks(rng, w, h):
    """The share of light each picture point keeps for the lock of pile it lies in: most on a lock's crown, less
    in the soft gap between two locks. The locks are the heights of two slow chance sheets laid together, a
    number each half pitch, the smaller locks from a seed of their own; so no pitch repeats evenly."""
    pitch, small, share, gap, span, sharp = LOCK
    large = smooth(rng, (w, h), (int(2 * NX / pitch), int(2 * NY / pitch))).T
    own = np.random.default_rng(SEED + 1)
    fine = smooth(own, (w, h), (int(2 * NX / small), int(2 * NY / small))).T
    sheet = np.clip(0.5 + 1.5 * ((1.0 - share) * large + share * fine - 0.5), 0.0, 1.0)
    return (gap + span * sheet ** sharp).astype(np.float32)


def halve(lin, size):
    chans = [np.asarray(Image.fromarray(lin[..., c].astype(np.float32), mode='F').resize(size, Image.LANCZOS)) for c in range(3)]
    return np.stack(chans, axis=-1)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', required=True)
    ap.add_argument('--flat', default='')
    ap.add_argument('--quality', type=int, default=88)
    args = ap.parse_args()
    rng = np.random.default_rng(SEED)
    col = chart(rng)
    rgb = pile(col, rng)
    full = draw(rgb, rng, SIZES[0])
    os.makedirs(args.out, exist_ok=True)
    for size in SIZES:
        lin = full if size == SIZES[0] else halve(full, size)
        im = Image.fromarray((srgb(lin) * 255.0 + 0.5).astype(np.uint8), mode='RGB')
        path = os.path.join(args.out, f'living-rug-colour-{size[0]}.webp')
        im.save(path, 'WEBP', quality=args.quality, method=6)
        print(path, im.size, os.path.getsize(path), 'bytes')
        if args.flat:
            os.makedirs(args.flat, exist_ok=True)
            im.save(os.path.join(args.flat, f'rug-{size[0]}.png'))
    field = (np.abs(np.arange(NX) - NX / 2)[:, None] < NX / 2 - E4) & (np.abs(np.arange(NY) - NY / 2)[None, :] < NY / 2 - E4)
    print('mean, linear: whole', np.round(rgb.mean(axis=(0, 1)), 4), 'field', np.round(rgb[field].mean(axis=0), 4), 'bands', np.round(rgb[~field].mean(axis=0), 4))
    print('share of each tone:', ' '.join(f'{t}:{(col == t).mean():.3f}' for t in range(len(PALETTE))))


if __name__ == '__main__':
    main()
