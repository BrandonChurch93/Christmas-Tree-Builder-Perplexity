"""Draws the sheet of book spines of the Fireside Living Room, by rule, from one seed.

  python3 -B pipeline/rooms/spines_sheet.py --out public/assets/rooms [--flat some/folder]

No picture goes in: every figure is a rule in this file. The approved view S1e was looked at for what its spines
carry (raised bands, thin gilt rules, a few lines of small lettering, a label on some, pale rubbed joints and
heads); none of its dots is in the files. Out, linear WebP without loss:

  living-spines-form-1024.webp   1024 by 1024 (High, the film, and until the scene tells a level)
  living-spines-form-512.webp     512 by 512 (Medium and Low)

THE SHEET holds 32 spines, 16 across and 2 up, each in a cell of 64 by 512 points of the large file. The lower
row is 16 leather bindings, the upper row 16 cloth ones. A spine is drawn on the inner 56 by 496 points and its
edge is carried on into the cell's margin, so a smaller size of the sheet does not take the next spine's tone.
A spine's head is toward the picture's top.

THE THREE CHANNELS. Red: the binding's tone, 0.5 where the binding keeps its own colour, lighter where it is
rubbed or a band is lit, darker in a band's shade, in a crack and in printed ink. Green: gilt, the rules, the
ornaments and the lettering stamped in gold (a rule holds 0.55 of the lettering's gold). Blue: a label, the leather or paper piece that carries a title.
The room gives every book its own colour, its label's colour and the gilt's; the sheet holds no colour.

THE LETTERING spells nothing. Each mark is a few strokes chosen by the seed in a box of 3 to 6 by 5 to 10 points,
a stem, a half stem, a bar; marks stand in groups with gaps as words do. No title, no name and no maker's mark
is written or copied.

A LEATHER SPINE: five or six compartments parted by raised bands, each band lit above and shaded below as the
rule in the room drew it; on some a thin gilt fillet either side of every band; in the second compartment from
the head two or three lines of marks between two gilt rules, on six in ten on a label; on some a second small label or a gilt
tool (a lozenge, a flower of four petals, a cross of dots) in the other compartments; double rules at head and
tail on some; the head rubbed pale and ragged, the tail a little darker, the two joints scuffed in runs, the
bands' crowns rubbed, a slow mottle, and on a few a thin crack or two down the back.

A CLOTH SPINE: flat; sunned, so paler to the head; a slow blotch; and one of five dresses: gilt lettering between
two gilt rules with a short line below and one near the tail; the same in ink; a paper label with ink lines;
lettering that runs up the spine; rules and a row of dots at head and tail with a small tool between. The ends
are frayed pale and the joints rubbed.

The mean of red over all spines is set to 0.5, so the books keep their mean tone; what the labels cover is
printed, for the room's own share of a label's colour.
"""
import argparse
import hashlib
import os

import numpy as np
from PIL import Image

SEED = 1217
COLS, ROWS = 16, 2
CELL_W, CELL_H = 64, 512
PAD_X, PAD_Y = 4, 8
RULE_GOLD = 0.55
W, H = CELL_W - 2 * PAD_X, CELL_H - 2 * PAD_Y


class Chance:
    """One stream of chance numbers from a seed: whole-number steps only, the same on every machine."""

    def __init__(self, seed):
        self.s = (seed * 2654435761 + 12345) & 0xFFFFFFFF or 1

    def step(self):
        s = self.s
        s ^= (s << 13) & 0xFFFFFFFF
        s ^= s >> 17
        s ^= (s << 5) & 0xFFFFFFFF
        self.s = s
        return s

    def one(self):
        return self.step() / 4294967296.0

    def whole(self, lo, hi):
        """A whole number from lo to hi, both taken in."""
        return lo + self.step() % (hi - lo + 1)

    def yes(self, share):
        return self.one() < share

    def pick(self, things):
        return things[self.step() % len(things)]


def lattice(ix, iy, seed):
    """A chance number in 0 to 1 for each whole point of a grid."""
    h = (ix.astype(np.uint64) * 374761393 + iy.astype(np.uint64) * 668265263 + np.uint64(seed) * 2246822519) & 0xFFFFFFFF
    h = ((h ^ (h >> 13)) * 1274126177) & 0xFFFFFFFF
    h = h ^ (h >> 16)
    return h.astype(np.float64) / 4294967296.0


def slow(seed, sx, sy):
    """A slow chance field over one spine, 0 to 1: points sx and sy apart, eased between."""
    y, x = np.mgrid[0:H, 0:W].astype(np.float64)
    x /= sx
    y /= sy
    x0, y0 = np.floor(x), np.floor(y)
    fx, fy = x - x0, y - y0
    fx = fx * fx * (3 - 2 * fx)
    fy = fy * fy * (3 - 2 * fy)
    a, b = lattice(x0, y0, seed), lattice(x0 + 1, y0, seed)
    c, d = lattice(x0, y0 + 1, seed), lattice(x0 + 1, y0 + 1, seed)
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


def fine(seed):
    """A chance number for every point of one spine."""
    y, x = np.mgrid[0:H, 0:W]
    return lattice(x, y, seed)


class Spine:
    """One spine: tone (1 keeps the binding's colour), gilt and label, each H rows by W, row 0 at the head."""

    def __init__(self, chance, seed):
        self.c = chance
        self.seed = seed
        self.tone = np.ones((H, W))
        self.gilt = np.zeros((H, W))
        self.label = np.zeros((H, W))

    # Rows are counted from the head. A box is taken in at both ends and cut to the spine.
    def box(self, layer, x0, y0, x1, y1, value=1.0):
        x0, y0, x1, y1 = max(0, x0), max(0, y0), min(W - 1, x1), min(H - 1, y1)
        if x1 >= x0 and y1 >= y0:
            layer[y0:y1 + 1, x0:x1 + 1] = value

    def rule(self, y, inset=3, layer=None, value=1.0):
        """A thin rule across the spine. A gilt rule holds less gold than the lettering: it is the first to rub off."""
        layer = self.gilt if layer is None else layer
        self.box(layer, inset, y, W - 1 - inset, y, value * RULE_GOLD if layer is self.gilt else value)

    def mark(self, layer, x, y, w, h, value, turned=False, t=1):
        """One mark that reads as a letter: two to four strokes, each t points thick, in a box w by h."""
        strokes = self.c.whole(2, 4)
        kinds = ['left', 'right', 'top', 'foot', 'mid', 'half-left', 'half-right', 'stem']
        seen = set()
        for _ in range(strokes):
            k = self.c.pick(kinds)
            if k in seen:
                continue
            seen.add(k)
            half = h // 2
            if k == 'left': a = (0, 0, t - 1, h - 1)
            elif k == 'right': a = (w - t, 0, w - 1, h - 1)
            elif k == 'top': a = (0, 0, w - 1, t - 1)
            elif k == 'foot': a = (0, h - t, w - 1, h - 1)
            elif k == 'mid': a = (0, half, w - 1, half + t - 1)
            elif k == 'half-left': a = (0, half, t - 1, h - 1)
            elif k == 'half-right': a = (w - t, 0, w - 1, half)
            else: a = (w // 2, 0, w // 2 + t - 1, h - 1)
            if turned:
                self.box(layer, x + a[1], y + (w - 1 - a[2]), x + a[3], y + (w - 1 - a[0]), value)
            else:
                self.box(layer, x + a[0], y + a[1], x + a[2], y + a[3], value)

    def line(self, layer, y, w, h, value, most=None, least=3, room=None, t=1):
        """A line of marks in groups, set in the middle of the spine; gives back the row under it."""
        room = W - 10 if room is None else room
        pitch = w + t
        fits = max(least, room // pitch)
        count = self.c.whole(least, min(fits, most or fits))
        gaps = set()
        if count >= 5 and self.c.yes(0.7):
            gaps.add(self.c.whole(2, count - 2))
        wide = count * pitch - t + 2 * t * len(gaps)
        x = (W - wide) // 2
        for i in range(count):
            if i in gaps:
                x += 2 * t
            self.mark(layer, x, y, w, h, value, t=t)
            x += pitch
        return y + h

    def up_line(self, layer, x, y0, y1, w, h, value):
        """Marks that run up the spine, from row y1 toward the head at y0, in groups."""
        y = y1
        while y - h > y0:
            if self.c.yes(0.14):
                y -= 5
                continue
            self.mark(layer, x, y - w, h, w, value, turned=True)
            y -= w + 1

    def tool(self, cx, cy, r):
        """A small gilt tool: a lozenge, a flower of four petals or a cross of dots."""
        kind = self.c.whole(0, 2)
        for dy in range(-r, r + 1):
            for dx in range(-r, r + 1):
                far = abs(dx) + abs(dy)
                on = False
                if kind == 0:
                    on = far == r or far <= 1
                elif kind == 1:
                    on = (abs(dx) <= 1 and abs(dy) <= r and abs(dy) >= 2) or (abs(dy) <= 1 and abs(dx) <= r and abs(dx) >= 2) or far == 0
                else:
                    on = (dx % 3 == 0 and dy % 3 == 0 and far <= r)
                if on:
                    self.box(self.gilt, cx + dx, cy + dy, cx + dx, cy + dy)

    def wear(self, leather):
        """The slow mottle, the rubbed joints, the rubbed head and the darker tail."""
        s = self.seed
        self.tone *= 1 + (0.16 if leather else 0.12) * (slow(s + 1, 22, 60) - 0.5) + 0.08 * (slow(s + 2, 7, 16) - 0.5)
        y = np.arange(H, dtype=np.float64)[:, None]
        x = np.arange(W, dtype=np.float64)[None, :]
        # Sunned cloth: paler to the head.
        if not leather:
            self.tone *= 1.05 - 0.1 * (y / H)
        # The joints: pale scuffs in runs down both edges, three points in.
        run = slow(s + 3, 1000, 14)
        edge = np.minimum(x, W - 1 - x)
        scuff = (edge < 4) * (run > 0.45) * (fine(s + 4) > 0.3)
        self.tone += (0.8 if leather else 0.55) * scuff * (1 - edge / 4)
        # Cloth wears along its threads: thin paler and darker lines down the spine.
        if not leather:
            self.tone *= 1 + 0.1 * (slow(s + 10, 1.5, 120) - 0.5)
        # The head: rubbed pale, with a ragged foot. The tail: a little darker, and rubbed at its very end.
        ragged = 8 + 14 * slow(s + 5, 6, 1000)
        head = np.clip((ragged - y) / ragged, 0, 1)
        self.tone += (0.85 if leather else 0.6) * head * (0.4 + 0.6 * fine(s + 6))
        tail = np.clip((y - (H - 1 - 30)) / 30, 0, 1)
        self.tone *= 1 - 0.14 * tail
        low = 4 + 8 * slow(s + 7, 6, 1000)
        self.tone += 0.5 * np.clip((y - (H - 1 - low)) / low, 0, 1) * (fine(s + 8) > 0.4)
        # Small pale flecks all over, a few, where the surface is chipped.
        self.tone += 0.35 * (fine(s + 9) > (0.992 if leather else 0.996))

    def title(self, layer, y, value, big):
        """Two or three lines of marks from row y; gives back the row under the last."""
        for i in range(self.c.whole(2, 3)):
            if i == 0 and big:
                y = self.line(layer, y, 6, 10, value, most=5, t=2) + 4
            else:
                y = self.line(layer, y, 4 if i == 0 else 3, 7 if i == 0 else 5, value) + 3
        return y - 3

    def leather(self):
        c = self.c
        parts = c.pick([5, 5, 6])
        fillets = c.yes(0.55)
        tooled = c.yes(0.6)
        labelled = c.yes(0.6)
        second = labelled and c.yes(0.5)
        ends = c.yes(0.5)
        cracked = c.yes(0.3)
        step = H / parts
        y = np.arange(H, dtype=np.float64)[:, None]
        # A crack or two down the back, before the bands so that a band stands over it.
        if cracked:
            for _ in range(c.whole(1, 2)):
                x = c.whole(8, W - 9)
                for row in range(c.whole(0, H // 3), c.whole(H // 2, H - 1)):
                    x = min(W - 4, max(3, x + c.pick([-1, 0, 0, 0, 0, 0, 0, 1])))
                    self.tone[row, x] *= 0.72
        for i in range(parts):
            top, foot = int(round(i * step)) + (5 if i else 9), int(round((i + 1) * step)) - (5 if i < parts - 1 else 9)
            mid = (top + foot) // 2
            if i == 1 or (second and i == 3):
                # A label between two gilt rules, with its lines of marks in gold; on four in ten the marks are
                # stamped straight into the leather between the two rules.
                if labelled:
                    self.box(self.label, 3, top + 1, W - 4, foot - 1)
                self.rule(top + 3, 5)
                self.rule(foot - 3, 5)
                if i == 1:
                    lines = c.whole(2, 3)
                    large = c.yes(0.6)
                    high = (10 if large else 7) + (lines - 1) * 9
                    at = mid - high // 2
                    for n in range(lines):
                        if n == 0 and large:
                            at = self.line(self.gilt, at, 6, 10, 1.0, most=5, room=W - 12, t=2) + 4
                        else:
                            at = self.line(self.gilt, at, 4 if n == 0 else 3, 7 if n == 0 else 5, 1.0, room=W - 14) + 4
                else:
                    self.line(self.gilt, mid - 3, 3, 5, 1.0, most=5, room=W - 14)
            elif tooled:
                self.tool(W // 2, mid, c.pick([5, 6, 7]))
                if c.yes(0.4):
                    for cx in (9, W - 10):
                        self.box(self.gilt, cx, top + 4, cx, top + 5)
                        self.box(self.gilt, cx, foot - 5, cx, foot - 4)
        if ends:
            for row in (5, 8, H - 9, H - 6):
                self.rule(row, 3)
        self.wear(True)
        # The raised bands, over all: lit above, shaded below, their crowns rubbed in places; a fillet either side.
        for i in range(1, parts):
            at = i * step
            near = y - at
            ridge = np.clip(1 - np.abs(near) / 5.0, 0, 1)
            self.tone *= 1 + ridge * np.where(near < 0, 0.4, -0.34)
            self.gilt *= 1 - np.clip(1.4 * ridge, 0, 1)
            self.label *= 1 - np.clip(1.4 * ridge, 0, 1)
            crown = (np.abs(near + 1.5) < 1.5) * (slow(self.seed + 20 + i, 5, 1000) > 0.55)
            self.tone += 0.3 * crown
            if fillets:
                self.rule(int(round(at)) - 7, 2)
                self.rule(int(round(at)) + 7, 2)

    def cloth(self, dress):
        c = self.c
        ink = 0.3
        if dress in (0, 1):
            # Lettering between two rules, in gold (0) or in ink (1), a short line lower and one near the tail.
            layer, value = (self.gilt, 1.0) if dress == 0 else (self.tone, ink)
            top = c.whole(46, 84)
            self.rule(top, 5, layer, value)
            foot = self.title(layer, top + 6, value, c.yes(0.6))
            self.rule(foot + 5, 5, layer, value)
            if c.yes(0.7):
                self.rule(foot + 8, 5, layer, value)
            if c.yes(0.6):
                self.line(layer, c.whole(H // 2, H // 2 + 60), 3, 5, value, most=7)
            if c.yes(0.5):
                self.tool(W // 2, c.whole(250, 300), c.pick([4, 5, 6])) if dress == 0 else None
            self.line(layer, H - c.whole(34, 46), 3, 5, value, most=6)
            if c.yes(0.5):
                self.rule(H - 22, 5, layer, value)
        elif dress == 2:
            # A paper label with ink lines.
            top = c.whole(50, 90)
            high = c.whole(58, 84)
            self.box(self.label, 5, top, W - 6, top + high)
            self.rule(top + 4, 9, self.tone, ink)
            at = top + 10
            for n in range(c.whole(2, 4)):
                if at + 7 > top + high - 6:
                    break
                at = self.line(self.tone, at, 3, 5, ink, room=W - 20) + 4
            self.rule(top + high - 4, 9, self.tone, ink)
        elif dress == 3:
            # Lettering that runs up the spine, in gold or in ink, with a rule at each end of it.
            layer, value = (self.gilt, 1.0) if c.yes(0.5) else (self.tone, ink)
            y0, y1 = c.whole(40, 70), c.whole(H - 150, H - 80)
            big = c.yes(0.5)
            w, h = (5, 9) if big else (4, 7)
            self.up_line(layer, (W - h) // 2, y0, y1, w, h, value)
            self.rule(y0 - 8, 5, layer, value)
            self.rule(y1 + 8, 5, layer, value)
            self.line(layer, H - 40, 3, 5, value, most=5)
        else:
            # Rules and a row of dots at head and tail, a small tool between, and one line of marks.
            for a, b in ((14, 17), (H - 18, H - 15)):
                self.rule(a, 3)
                self.rule(b, 3)
            for row in (24, H - 25):
                for x in range(5, W - 5, 4):
                    self.box(self.gilt, x, row, x + 1, row + 1)
            self.title(self.gilt, c.whole(60, 100), 1.0, c.yes(0.5))
            self.tool(W // 2, c.whole(230, 330), c.pick([5, 6, 7]))
        self.wear(False)
        # Stamped gold wears off with the cloth: thinner where the cloth is rubbed.
        self.gilt *= np.clip(1.3 - 0.6 * slow(self.seed + 30, 9, 30), 0, 1)


def draw():
    """The whole sheet at its large size: rows from the picture's top, three channels in 0 to 1."""
    tone = np.ones((ROWS * CELL_H, COLS * CELL_W))
    gilt = np.zeros_like(tone)
    label = np.zeros_like(tone)
    inner = []
    for cell in range(COLS * ROWS):
        chance = Chance(SEED * 97 + cell)
        s = Spine(chance, SEED * 131 + cell * 61)
        if cell < COLS:
            s.leather()
        else:
            s.cloth([0, 0, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4][cell - COLS])
        inner.append(s)
    mean = float(np.mean([s.tone.mean() for s in inner]))
    for cell, s in enumerate(inner):
        col, row = cell % COLS, cell // COLS
        # The lower row of the sheet as the room reads it is the picture's lower half.
        y0 = (ROWS - 1 - row) * CELL_H
        x0 = col * CELL_W
        for layer, src in ((tone, s.tone / mean), (gilt, s.gilt), (label, s.label)):
            layer[y0:y0 + CELL_H, x0:x0 + CELL_W] = np.pad(src, ((PAD_Y, PAD_Y), (PAD_X, PAD_X)), mode='edge')
    rgb = np.stack([np.clip(tone / 2, 0, 1), np.clip(gilt, 0, 1), np.clip(label, 0, 1)], axis=-1)
    return rgb, inner, mean


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', required=True)
    ap.add_argument('--flat', default='')
    args = ap.parse_args()
    rgb, inner, mean = draw()
    large = Image.fromarray((rgb * 255 + 0.5).astype(np.uint8), 'RGB')
    os.makedirs(args.out, exist_ok=True)
    for size in (1024, 512):
        im = large if size == 1024 else large.resize((size, size), Image.BOX)
        path = os.path.join(args.out, f'living-spines-form-{size}.webp')
        im.save(path, 'WEBP', lossless=True, quality=100, method=6)
        with open(path, 'rb') as f:
            data = f.read()
        print(f'{path}: {im.size[0]} by {im.size[1]}, {len(data)} bytes, sha256 {hashlib.sha256(data).hexdigest()}')
        if args.flat:
            os.makedirs(args.flat, exist_ok=True)
            im.save(os.path.join(args.flat, f'spines-{size}.png'))
    a = np.asarray(large).astype(np.float64) / 255
    kinds = (('leather', inner[:COLS]), ('cloth', inner[COLS:]))
    print(f'the drawn points: sha256 {hashlib.sha256(np.asarray(large).tobytes()).hexdigest()}')
    print(f'mean of red over the sheet {a[..., 0].mean():.4f} (tone {2 * a[..., 0].mean():.4f}); the tone before it was set to 1: {mean:.4f}')
    for name, cells in kinds:
        print(f'{name}: gilt covers {np.mean([s.gilt.mean() for s in cells]):.4f}, a label covers {np.mean([s.label.mean() for s in cells]):.4f}, spines with a label {sum(1 for s in cells if s.label.max() > 0)} of {len(cells)}')


if __name__ == '__main__':
    main()
