"""Draws the rug of the Fireside Living Room as a colour file, knot by knot, from a chart written here.

  python3 -B pipeline/rooms/rug_chart.py --out public/assets/rooms [--flat some/folder]

No picture goes in: every figure is a rule in this file, and one seed makes the same files each time on one
machine. The rug is 2.54 by 1.60 m (the plan's box). A knot is 2.67 mm a side, so the chart is 951 knots along
the rug and 599 across. Out, sRGB WebP, the rug's length along the picture's width:

  living-rug-colour-2048.webp   2048 by 1290, about 2.15 pixels a knot (High)
  living-rug-colour-1024.webp   1024 by 645 (Medium)
  living-rug-colour-512.webp     512 by 323 (Low)

THE CHART, from the edge inward, as the approved view S1e lets it be read (a far corner, one short end and a
slant of the field; the rest is carried on by the chart's own rule): a thin edge line; a narrow pale guard with a
chain of small lozenges; the broad band, blue black, with a pale vine that swings from side to side round a
rosette and through a bud at each swing; an inner guard of two pale toothed stripes about a rust stripe; and the
field, brick red, tone on tone, with a lozenge lattice of rosettes and four leaves, a gold corner piece with a
stepped edge in each corner and a stepped medallion with two pendants in the middle. The hand's wobble moves every line
by up to a knot and a half.

THE PILE. Each knot has its own depth of dye; the wool changes by lot in bands across the rug; each picture
point takes the yarn of a place up to half a knot away, so two yarns meet in a ragged soft edge and not in a
straight one; the pile leans in slow patches; where it is worn thin the tone greys toward the foundation.
"""
import argparse
import os

import numpy as np
from PIL import Image

NX, NY = 951, 599
SIZES = ((2048, 1290), (1024, 645), (512, 323))
SEED = 1216

# Linear light. The first six are the room's fitted colours of the rug by rule (roomSettings.living).
BRICK, NAVY, ROSE, CREAM, GOLD, PLUM, KIN, OLIVE, RUST, DUSTY, SLATE, PALE = range(12)
PALETTE = np.array([
    (0.27, 0.138, 0.091), (0.022, 0.024, 0.045), (0.2, 0.142, 0.146), (0.36, 0.305, 0.24), (0.21, 0.137, 0.07),
    (0.075, 0.042, 0.055), (0.115, 0.045, 0.024), (0.095, 0.075, 0.032), (0.212, 0.118, 0.091),
    (0.31, 0.251, 0.218), (0.105, 0.098, 0.135), (0.252, 0.216, 0.174),
])
FOUNDATION = np.array((0.24, 0.2, 0.165))
E1, E2, E3, E4 = 4, 18, 82, 108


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
    g = gem(u, v)
    lo = np.abs(u) + np.abs(v)
    kind[(lo >= 12) & (lo <= 13)] = 1
    s, t = (u + v) * 0.7071, (u - v) * 0.7071
    leaf = (np.abs(np.abs(s) - 15) / 3.2 + np.abs(t) / 9.5 <= 1) | (np.abs(np.abs(t) - 15) / 3.2 + np.abs(s) / 9.5 <= 1)
    kind[leaf] = 3
    kind[g <= 5] = 1
    kind[(g <= 5) & ((np.abs(u) <= 0.5) | (np.abs(v) <= 0.5)) & (g > 2)] = 0
    kind[g <= 2] = 2
    # The second lattice, between the first: a small rosette and four dots.
    u2 = X - period * (np.floor(X / period) + 0.5)
    v2 = Y - period * (np.floor(Y / period) + 0.5)
    g2 = gem(u2, v2)
    kind[g2 <= 3.2] = 1
    kind[g2 <= 1] = 2
    dots = ((np.abs(np.abs(u2) - 7.5) <= 1) & (np.abs(v2) <= 1)) | ((np.abs(np.abs(v2) - 7.5) <= 1) & (np.abs(u2) <= 1))
    kind[dots] = 1
    return kind, ca, cb


def band(u, v, length, seed):
    """The broad band's figure in its own measures: u along it in knots, v across it (-32 outer edge, 32 inner)."""
    out = np.full(u.shape, NAVY, np.int8)
    phase = u / length
    k = np.rint(phase)
    du = u - k * length
    odd = np.mod(k, 2)
    # The vine swings from one side of the band to the other, round each rosette, 2 knots thick.
    swing = 21.0 * (1.0 - 2.0 * np.abs(np.mod(phase, 2.0) - 1.0))
    vine = np.rint(swing)
    cu, cv = np.floor(u / 7), np.floor(v / 7)
    dot = (np.abs(u - 7 * cu - 3.5) <= 1) & (np.abs(v - 7 * cv - 3.5) <= 1) & (hash2(cu, cv, seed) < 0.2)
    out[dot] = np.where(hash2(cu, cv, seed + 5) < 0.6, DUSTY, RUST)[dot]
    out[np.abs(v - vine) <= 1.2] = DUSTY
    # A leaf on the vine at each quarter of a swing, on the side away from the rosette.
    q = np.rint(phase * 2.0 - 0.5)
    lu = u - (q + 0.5) * 0.5 * length
    here = np.rint(21.0 * (1.0 - 2.0 * np.abs(np.mod((q + 0.5) * 0.5, 2.0) - 1.0)))
    lv = v - here - 8.0 * np.sign(here)
    leaf = np.abs(lu) / 4.5 + np.abs(lv) / 7.5 <= 1
    tone = hash2(q, q * 0 + 3, seed)
    out[leaf] = np.where(tone < 0.4, ROSE, np.where(tone < 0.7, SLATE, GOLD))[leaf]
    out[leaf & (np.abs(lu) <= 0.6)] = DUSTY
    # A small bud across the band from the vine at each rosette.
    bv = v + np.where(odd > 0.5, 22.0, -22.0)
    bud = np.abs(du) + np.abs(bv) <= 6
    out[bud] = DUSTY
    out[bud & (np.abs(du) + np.abs(bv) <= 3)] = RUST
    # The bud on the vine between two rosettes.
    pu = u - (np.floor(phase) + 0.5) * length
    palm = np.abs(pu) / 10 + np.abs(v) / 22
    out[palm <= 1] = DUSTY
    out[np.abs(pu) / 6.5 + np.abs(v) / 16 <= 1] = RUST
    out[(np.abs(pu) / 6.5 + np.abs(v) / 16 <= 1) & (np.abs(pu) <= 0.6)] = PLUM
    out[np.abs(pu) / 2.6 + np.abs(v) / 7 <= 1] = CREAM
    # The rosette: eight petals about a rust heart.
    g = gem(du, v)
    out[g <= 14] = DUSTY
    out[g <= 12.5] = ROSE
    cut = ((np.minimum(np.abs(du), np.abs(v)) <= 0.6) | (np.abs(np.abs(du) - np.abs(v)) <= 0.6)) & (g > 7.5) & (g <= 12.5)
    out[cut] = NAVY
    out[g <= 6.5] = NAVY
    out[g <= 5] = RUST
    out[g <= 2] = CREAM
    return out


def chart(rng):
    i = np.arange(NX, dtype=np.float64)[:, None] + np.zeros((1, NY))
    j = np.arange(NY, dtype=np.float64)[None, :] + np.zeros((NX, 1))
    x, y = i - (NX - 1) / 2, j - (NY - 1) / 2
    X = np.rint(x + 3.0 * smooth(rng, (NX, NY), (26, 16)) - 1.5)
    Y = np.rint(y + 3.0 * smooth(rng, (NX, NY), (26, 16)) - 1.5)
    ax, ay = np.abs(X), np.abs(Y)
    hx, hy = (NX - 1) / 2, (NY - 1) / 2
    dx0, dy0 = hx - np.abs(x), hy - np.abs(y)
    dx, dy = hx - ax, hy - ay
    edge = np.minimum(dx0, dy0)
    d = np.where(edge < E2, edge, np.maximum(np.minimum(dx, dy), E2))
    longside = dy <= dx

    # The field's grounds.
    ground = np.full((NX, NY), BRICK, np.int8)
    line = np.full((NX, NY), -1, np.int8)
    fx, fy = hx - E4, hy - E4
    qx, qy = 6 * np.floor(ax / 6) + 3, 6 * np.floor(ay / 6) + 3
    zx, zy = (fx - qx) / 262.0, (fy - qy) / 178.0
    corner = zx + zy < 1.0
    ground[corner] = GOLD
    line[grow(corner, 2) & ~corner] = NAVY
    line[corner & ~shrink(corner, 2)] = CREAM
    mx, my = 5 * np.floor(ax / 5) + 2.5, 5 * np.floor(ay / 5) + 2.5
    m = mx / 150.0 + my / 105.0
    for reach, tone, rim in ((1.0, PLUM, CREAM), (0.7, RUST, NAVY), (0.4, GOLD, CREAM), (0.15, NAVY, CREAM)):
        inside = m < reach
        ground[inside] = tone
        line[inside] = -1
        line[inside & ~shrink(inside, 2)] = rim
    line[grow(m < 1.0, 2) & ~(m < 1.0)] = NAVY
    px, py = 4 * np.floor(ax / 4) + 2, 4 * np.floor(ay / 4) + 2
    pend = np.abs(px - 196) / 36.0 + py / 25.0
    for reach, tone, rim in ((1.0, PLUM, CREAM), (0.58, RUST, NAVY), (0.24, CREAM, RUST)):
        inside = pend < reach
        ground[inside] = tone
        line[inside] = -1
        line[inside & ~shrink(inside, 2 if reach > 0.5 else 1)] = rim
    line[grow(pend < 1.0, 2) & ~(pend < 1.0) & ~(m < 1.0)] = NAVY
    line[(ay <= 1) & (ax > 232) & (ax < 250)] = NAVY

    # The figures on each ground, a darker or paler kin of it.
    kind, ca, cb = lattice(X, Y, 44.0)
    pick = hash2(ca, cb, 7)
    figure = {BRICK: KIN, GOLD: OLIVE, PLUM: ROSE, RUST: PLUM, NAVY: CREAM, CREAM: RUST}
    leafA = {BRICK: OLIVE, GOLD: RUST, PLUM: SLATE, RUST: NAVY, NAVY: DUSTY, CREAM: RUST}
    heart = {BRICK: ROSE, GOLD: BRICK, PLUM: CREAM, RUST: CREAM, NAVY: RUST, CREAM: NAVY}
    col = ground.copy()
    for g0 in figure:
        on = ground == g0
        col[on & (kind == 1)] = figure[g0]
        col[on & (kind == 3)] = np.where(pick < 0.72, figure[g0], leafA[g0])[on & (kind == 3)]
        col[on & (kind == 2)] = np.where(pick < 0.55, heart[g0], GOLD if g0 == BRICK else CREAM)[on & (kind == 2)]
    # The medallion's heart: a pale star of eight points.
    star = gem(X, Y)
    col[(star <= 13) & (ground == NAVY)] = CREAM
    col[(star <= 13) & ((np.minimum(ax, ay) <= 0.6) | (np.abs(ax - ay) <= 0.6)) & (star > 6)] = NAVY
    col[star <= 6] = RUST
    col[star <= 2.5] = CREAM
    col[line >= 0] = line[line >= 0]

    # The inner guard: two pale toothed stripes about a rust stripe with small lozenges.
    t = np.where(longside, X, Y)
    g = d - E3
    tooth = np.abs(np.mod(t, 8.0) - 4.0)
    inner = np.full((NX, NY), DUSTY, np.int8)
    inner[(g >= 2) & (g < 9) & (tooth < (g - 2) * 0.62)] = RUST
    inner[(g >= 17) & (g < 24) & (tooth < (23 - g) * 0.62)] = RUST
    mid = (g >= 9) & (g < 17)
    inner[mid] = RUST
    lz = np.abs(np.mod(t, 12.0) - 6.0) + np.abs(g - 12.5)
    inner[mid & (lz <= 3)] = np.where(hash2(np.floor(t / 12.0), g * 0, 9) < 0.5, CREAM, SLATE)[mid & (lz <= 3)]
    inner[mid & (lz <= 1)] = NAVY
    inner[(g < 2) | (g >= 24)] = NAVY
    inner[(g == 2) | (g == 23)] = CREAM
    inner[(g == 9) | (g == 16)] = PLUM
    col[(d >= E3) & (d < E4)] = inner[(d >= E3) & (d < E4)]

    # The broad band, with a great rosette in each corner.
    v = d - E2 - 32.0
    seven = (2 * (hx - E3)) / 7.0
    four = (2 * (hy - E3)) / 4.0
    along = band(X, v, seven, 21)
    across = band(Y - 0.5 * four, v, four, 43)
    broad = np.where(longside, along, across)
    in_corner = (dx < E3) & (dy < E3)
    cg = gem(dx - 50, dy - 50)
    block = np.full((NX, NY), NAVY, np.int8)
    block[cg <= 24] = DUSTY
    block[cg <= 22.5] = RUST
    block[(cg <= 22.5) & (cg > 12) & ((np.minimum(np.abs(dx - 50), np.abs(dy - 50)) <= 0.6) | (np.abs(np.abs(dx - 50) - np.abs(dy - 50)) <= 0.6))] = NAVY
    block[cg <= 12] = NAVY
    block[cg <= 10.5] = ROSE
    block[cg <= 5] = CREAM
    block[cg <= 2] = RUST
    sp = (np.abs(np.abs(dx - 50) - 26) <= 2) & (np.abs(np.abs(dy - 50) - 26) <= 2)
    block[sp] = DUSTY
    broad = np.where(in_corner, block, broad)
    col[(d >= E2) & (d < E3)] = broad[(d >= E2) & (d < E3)]

    # The outer guard: a pale ground between two lines, with a chain of small rust lozenges and dark points.
    te = np.where(dy0 <= dx0, x, y)
    ge = edge - E1
    outer = np.full((NX, NY), DUSTY, np.int8)
    lz = np.abs(np.mod(te, 12.0) - 6.0) + np.abs(ge - 6.5)
    outer[lz <= 3.5] = RUST
    outer[lz <= 1] = NAVY
    outer[(np.abs(np.mod(te + 6.0, 12.0) - 6.0) <= 1) & (np.abs(ge - 6.5) <= 1)] = PLUM
    outer[(ge < 1) | (ge >= 13)] = NAVY
    outer[(ge == 1) | (ge == 12)] = CREAM
    col[(edge >= E1) & (edge < E2)] = outer[(edge >= E1) & (edge < E2)]
    # The edge: a pale bound line along the long sides, a dark one at the short ends where the fringe begins.
    col[edge < E1] = np.where(dy0 <= dx0, PALE, PLUM)[edge < E1]
    return col


def pile(col, rng):
    """The knots' colours in linear light: each knot's own depth, and the wool's lots in bands across the rug."""
    rgb = PALETTE[col]
    rgb = rgb * np.exp(rng.normal(0.0, 0.065, col.shape))[..., None]
    # A lot of wool lasts 20 to 90 rows of knots; each colour has its own lots.
    for tone in range(len(PALETTE)):
        lot = np.ones(NX)
        at = 0
        while at < NX:
            run = int(rng.integers(20, 90))
            lot[at:at + run] = np.exp(rng.normal(0.0, 0.075 if tone in (BRICK, NAVY, GOLD, RUST) else 0.045))
            at += run
        lot = np.convolve(np.pad(lot, 3, mode='edge'), np.ones(7) / 7.0, mode='valid')
        warm = 1.0 + 0.5 * (lot - 1.0)
        on = col == tone
        rgb[on] = (rgb * lot[:, None, None] * np.stack([warm, np.ones(NX), 1.0 / warm], axis=-1)[:, None, :])[on]
    return rgb


def draw(rgb, rng, size):
    """The picture at twice the size asked, then halved: w along the rug, h across it."""
    w, h = 2 * size[0], 2 * size[1]
    kx = (np.arange(w)[None, :] + 0.5) / w * NX + (rng.random((h, w)) - 0.5) * 0.95
    ky = (np.arange(h)[:, None] + 0.5) / h * NY + (rng.random((h, w)) - 0.5) * 0.95
    out = rgb[np.clip(kx.astype(np.int32), 0, NX - 1), np.clip(ky.astype(np.int32), 0, NY - 1)].astype(np.float32)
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
