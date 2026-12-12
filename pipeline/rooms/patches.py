"""The room's light by measure: the mean colour of nine named patches in the approved pictures and in ours.

  python3 pipeline/rooms/patches.py [views folder] [table.json] [picture.jpg]

Reads references/approved/S1e.jpg, S1-out.jpg and S1-bare.jpg (never written) and the study views corner.png,
corner-out.png and, where it is there, corner-bare.png (npm run room:views -- --only corner,corner-out,corner-bare). A patch is a rectangle in shares of the picture: left, top, right,
bottom. The patches of the approved pictures and of ours are named apart, because the two rooms do not lie pixel on
pixel. Prints each patch's mean colour as the picture stores it (sRGB, 0 to 255) and its light (linear, 0 to 1).
Needs Pillow and numpy on the machine that measures; nothing here is shipped.
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
VIEWS = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "out", "work", "rooms", "views")
TABLE = sys.argv[2] if len(sys.argv) > 2 else None
PICTURE = sys.argv[3] if len(sys.argv) > 3 else None

PATCHES = {
    "plaster right of the tree": {"approved": (0.645, 0.10, 0.685, 0.22), "ours": (0.625, 0.10, 0.672, 0.22)},
    "plaster beside the window": {"approved": (0.765, 0.67, 0.80, 0.76), "ours": (0.76, 0.66, 0.80, 0.76)},
    "ceiling": {"approved": (0.44, 0.005, 0.58, 0.035), "ours": (0.46, 0.005, 0.56, 0.04)},
    "floor in front of the hearth": {"approved": (0.28, 0.88, 0.42, 0.96), "ours": (0.268, 0.89, 0.408, 0.96)},
    "stone above the mantel": {"approved": (0.24, 0.08, 0.40, 0.24), "ours": (0.226, 0.08, 0.389, 0.24)},
    "rug": {"approved": (0.72, 0.92, 0.80, 0.985), "ours": (0.69, 0.945, 0.79, 0.99)},
    "left drape": {"approved": (0.69, 0.12, 0.74, 0.50), "ours": (0.685, 0.12, 0.748, 0.50)},
    "right drape": {"approved": (0.91, 0.06, 0.99, 0.45), "ours": (0.94, 0.10, 0.995, 0.50)},
    "books left of the hearth": {"approved": (0.005, 0.10, 0.13, 0.50), "ours": (0.005, 0.10, 0.116, 0.50)},
}
PICTURES = [
    ("S1e", os.path.join(ROOT, "references", "approved", "S1e.jpg"), "approved"),
    ("ours, lights on", os.path.join(VIEWS, "corner.png"), "ours"),
    ("S1-out", os.path.join(ROOT, "references", "approved", "S1-out.jpg"), "approved"),
    ("ours, lights out", os.path.join(VIEWS, "corner-out.png"), "ours"),
]
# The bare state (the tree dark, the lamps on) is measured where its view is there: S1-bare is framed a little
# apart from S1e, so the plaster right of the tree has a rectangle of its own in it.
BARE = {"plaster right of the tree": (0.63, 0.10, 0.675, 0.21)}
if os.path.exists(os.path.join(VIEWS, "corner-bare.png")):
    PICTURES += [("S1-bare", os.path.join(ROOT, "references", "approved", "S1-bare.jpg"), "bare"), ("ours, bare", os.path.join(VIEWS, "corner-bare.png"), "ours")]


def linear(c):
    c = c / 255.0
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def measure(path, which):
    a = np.asarray(Image.open(path).convert("RGB")).astype(np.float64)
    h, w = a.shape[:2]
    out = {}
    for name, where in PATCHES.items():
        l, t, r, b = BARE.get(name, where["approved"]) if which == "bare" else where[which]
        part = a[round(t * h):round(b * h), round(l * w):round(r * w)]
        mean = part.reshape(-1, 3).mean(axis=0)
        lin = linear(part).reshape(-1, 3).mean(axis=0)
        out[name] = {"rgb": [round(float(v)) for v in mean], "light": round(float(0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]), 4),
                     "warm": round(float(lin[0] / max(lin[2], 1e-6)), 2)}
    return out


table = {label: measure(path, which) for label, path, which in PICTURES}
print("patch".ljust(30) + "".join(label.rjust(30) for label, _, _ in PICTURES))
for name in PATCHES:
    print(name.ljust(30) + "".join(("%3d %3d %3d  %.3f  %5.2f" % (*table[l][name]["rgb"], table[l][name]["light"], table[l][name]["warm"])).rjust(30) for l, _, _ in PICTURES))
print("each cell: red green blue as stored (0 to 255), light (linear, 0 to 1), red over blue (linear)")
if TABLE:
    json.dump(table, open(TABLE, "w"), indent=1)
if PICTURE:
    tiles = []
    for label, path, which in PICTURES:
        im = Image.open(path).convert("RGB")
        im = im.resize((800, round(im.size[1] * 800 / im.size[0])), Image.LANCZOS)
        d = ImageDraw.Draw(im)
        for name, where in PATCHES.items():
            l, t, r, b = BARE.get(name, where["approved"]) if which == "bare" else where[which]
            d.rectangle([l * im.size[0], t * im.size[1], r * im.size[0], b * im.size[1]], outline=(255, 255, 0), width=2)
        d.rectangle([0, 0, 190, 16], fill=(0, 0, 0))
        d.text((4, 2), label, fill=(255, 255, 255))
        tiles.append(im)
    w, h = tiles[0].size
    sheet = Image.new("RGB", (w * 2, h * ((len(tiles) + 1) // 2)))
    for k, im in enumerate(tiles):
        sheet.paste(im.resize((w, h)), ((k % 2) * w, (k // 2) * h))
    sheet.save(PICTURE, quality=86)
