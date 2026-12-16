# Packs the baked light masters (bake_room.py) into the sheets the page loads: each layer halved in size (or kept at
# the master's size, by the fifth word), its grain
# smoothed inside each piece of the sheet (never across two pieces), and stored as an 8 bit PNG of the square root of
# the light over the layer's range. Prints the bytes and the error against the float master, in stops.
# Run: python3 pipeline/rooms/pack_light.py <room.json> <masters dir> <sheets dir> <settings .ts to write> [shrink] [set] [smooth]
# shrink is the whole number a master's side is divided by: 2 where it is not given (every bake up to b20), 1 keeps
# the master's own size.
# set names a second set of sheets that lies beside the first (bake b24: near, the room as drawn with the window
# nearer the tree): the files are then living-light-<set>-<layer>.png and the module's names end in _<SET>. With no
# sixth word the files and the names are the first set's, as they always were.
# smooth is the width of the smoothing in texels of the packed sheet: 2 where it is not given, as it always was. A
# smaller copy of a set (a sheet of half the side, for the low level) is packed with twice the shrink and half the
# smooth, so the smoothing covers the same width of wall and the same share of the bake's grain.
# Needs numpy, scipy and Pillow on the machine that bakes; none of them reaches the browser.
import sys, json, os, hashlib
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

room = json.load(open(sys.argv[1]))
masters, sheets, module = sys.argv[2], sys.argv[3], sys.argv[4]
LAYERS = ["fire", "tree", "lamps", "window"]
# THE PACK STOPS HERE if the bake lacks the measure layer (the tree's light straight from the tree, baked apart: see
# the end of this file). Nothing is written then, and no number is carried over from an older bake.
sides = room.get("treeSides") or {}
walls, toward = sides.get("walls", 1), sides.get("room", 1)
for name in ["tree-direct"] + (["tree-room-direct"] if (walls, toward) != (1, 1) else []):
    if not os.path.exists(os.path.join(masters, f"master-{name}.npy")):
        raise SystemExit(f"pack_light: the bake lacks master-{name}.npy; bake the layer {name} on this plan (bake_room.py) before packing")
os.makedirs(sheets, exist_ok=True)
SHRINK = int(sys.argv[5]) if len(sys.argv) > 5 else 2
SET = sys.argv[6] if len(sys.argv) > 6 else ""
SIGMA = float(sys.argv[7]) if len(sys.argv) > 7 else 2.0
if SET and not SET.isalpha():
    raise SystemExit(f"pack_light: a set's name is letters only, not {SET!r}")
FILE = f"living-light-{SET}-" if SET else "living-light-"
NAME = f"_{SET.upper()}" if SET else ""
# The ceiling's piece lies low in the 8 bit files, where one step of the root is 2.3 to 5.4 per cent of a layer's
# light and stands as flat terraces (sharpness.md, Decision (370) point 2). Where the pack rounds it, the root is
# scattered by up to half a step either way, by a rule of the texel's own place (no chance, the same bytes every
# time), so that a terrace's edge is spread over its neighbours and the mean stays. No other piece is scattered.
SCATTER = ["ceiling"]
def scatter(x0, y0, x1, y1, turn):
    ys, xs = np.mgrid[y0:y1, x0:x1].astype(np.float64)
    out = np.zeros((y1 - y0, x1 - x0, 3), dtype=np.float64)
    for c in range(3):
        a = 0.06711056 * (xs + 17.0 * c + 31.0 * turn) + 0.00583715 * (ys + 59.0 * c + 7.0 * turn)
        out[:, :, c] = np.modf(52.9829189 * np.modf(a)[0])[0] - 0.5
    return out.astype(np.float32)
side = room["sheet"]["side"]
facts = {}
total = 0
for layer in LAYERS:
    if layer == "lamps":
        # The lamps were baked apart; the sheet is their sum, each by its share from the room's settings.
        parts = [(f"lamp{i}", share) for i, share in enumerate(room["lampShare"])]
        if room.get("unseen") and room["unseen"]["share"] > 0:
            parts.append(("lampx", room["unseen"]["share"]))
        m = sum(share * np.load(os.path.join(masters, f"master-{name}.npy")).astype(np.float32) for name, share in parts)
    else:
        m = np.load(os.path.join(masters, f"master-{layer}.npy")).astype(np.float32)
        # A layer may be packed with its bounced light weighed by itself (the room's settings, baked.bounce): the
        # light straight from the source, baked apart as <layer>-direct, plus so many times the rest. 1 is the
        # bake as it is and needs no second master.
        k = (room.get("bounce") or {}).get(layer, 1)
        if k != 1:
            direct = np.load(os.path.join(masters, f"master-{layer}-direct.npy")).astype(np.float32)
            m = direct + k * np.maximum(m - direct, 0)
        # The tree's lights may be weighed by where they sit (the room's settings, baked.treeSides): the lights low
        # on the tree that look into the room, baked again by themselves as tree-room, weigh "room", and the rest
        # weigh "walls". The whole is the two together, so the layer is walls times the whole plus (room less
        # walls) times tree-room. 1 and 1 are the bake as it is and need no second master. The bounce is then not
        # weighed apart as well.
        sides = room.get("treeSides") or {}
        walls, toward = sides.get("walls", 1), sides.get("room", 1)
        if layer == "tree" and (walls, toward) != (1, 1):
            if k != 1:
                raise SystemExit("pack_light: the tree's layer is weighed by its sides or by its bounce, not by both")
            m = walls * m + (toward - walls) * np.load(os.path.join(masters, "master-tree-room.npy")).astype(np.float32)
    n = m.shape[0] // SHRINK
    half = m.reshape(n, SHRINK, n, SHRINK, 3).mean(axis=(1, 3))
    smooth = np.zeros_like(half)
    inside = np.zeros((n, n), dtype=bool)
    off = np.zeros_like(half)
    for g in room["sheet"]["regions"]:
        lu = sum(c * c for c in g["u"]) ** 0.5
        lv = sum(c * c for c in g["v"]) ** 0.5
        x0, y0 = int(np.floor(g["sheet"][0] / side * n)), int(np.floor(g["sheet"][1] / side * n))
        x1, y1 = int(np.ceil((g["sheet"][0] + lu) / side * n)), int(np.ceil((g["sheet"][1] + lv) / side * n))
        mask = np.ones((y1 - y0, x1 - x0), dtype=np.float32)
        for h in g["holes"]:
            hx0, hx1 = int(np.ceil(h[0] / side * n)), int(np.floor(h[1] / side * n))
            hy0, hy1 = int(np.ceil(h[2] / side * n)), int(np.floor(h[3] / side * n))
            mask[max(hy0, 0):hy1, max(hx0, 0):hx1] = 0
        weight = np.maximum(ndi.gaussian_filter(mask, SIGMA, mode="constant"), 1e-6)
        part = half[y0:y1, x0:x1]
        for c in range(3):
            smooth[y0:y1, x0:x1, c] = np.where(mask > 0, ndi.gaussian_filter(part[:, :, c] * mask, SIGMA, mode="constant") / weight, 0)
        inside[y0:y1, x0:x1] |= mask > 0
        if g["name"] in SCATTER:
            # With the two texels round the piece, which hold the piece's own light.
            sx0, sy0, sx1, sy1 = max(x0 - 2, 0), max(y0 - 2, 0), min(x1 + 2, n), min(y1 + 2, n)
            off[sy0:sy1, sx0:sx1] = scatter(sx0, sy0, sx1, sy1, LAYERS.index(layer))
    # Two texels of the nearest piece round every piece, so a soft read at an edge never meets black.
    _, near = ndi.distance_transform_edt(~inside, return_indices=True)
    grown = ndi.binary_dilation(inside, iterations=2)
    filled = np.where(grown[:, :, None], smooth[near[0], near[1]], 0)
    top = float(smooth[inside].max())
    code = np.clip(np.rint(np.sqrt(np.clip(filled / top, 0, 1)) * 255 + off), 0, 255).astype(np.uint8)
    path = os.path.join(sheets, f"{FILE}{layer}.png")
    Image.fromarray(code[::-1]).save(path, optimize=True)
    size = os.path.getsize(path)
    total += size
    back = (code.astype(np.float32) / 255) ** 2 * top
    floor = top * 1e-4
    lit = inside[:, :, None] & (smooth > top * 1e-3)
    stops = np.abs(np.log2((back + floor) / (smooth + floor)))[lit]
    raw = np.abs(np.log2((back + floor) / (half + floor)))[lit]
    facts[layer] = {
        "file": os.path.basename(path), "bytes": size, "range": top, "sha256": hashlib.sha256(open(path, "rb").read()).hexdigest(),
        "stops_mean": float(stops.mean()), "stops_worst": float(stops.max()), "stops_mean_to_unsmoothed": float(raw.mean()),
    }
    print(f"{layer}: {size} bytes, range {top:.4f}, against the smoothed float master mean {stops.mean():.4f} worst {stops.max():.3f} stops; against the unsmoothed master mean {raw.mean():.3f} stops")
print(f"total {total} bytes ({total / 1e6:.2f} MB), {n} px a side")
# The measure layer: the tree's light come round the room, which is the tree's layer as the sheet weighs it less
# the same light straight from the tree, baked apart as tree-direct (and tree-room-direct where the tree's sides
# are weighed). Nothing of it is shipped as a sheet. Its mean on each drape's face is written into the module, and
# the page gives the second drape's rest light as the first's times its face over the first's, so a new bake moves
# it. A bake that lacks the direct layer stops the pack at its start (above), before any file is written.
def master(name):
    return np.load(os.path.join(masters, f"master-{name}.npy")).astype(np.float32)
round_room = walls * np.maximum(master("tree") - master("tree-direct"), 0)
if (walls, toward) != (1, 1):
    round_room = round_room + (toward - walls) * np.maximum(master("tree-room") - master("tree-room-direct"), 0)
n = round_room.shape[0] // SHRINK
round_half = round_room.reshape(n, SHRINK, n, SHRINK, 3).mean(axis=(1, 3))
come_round = {}
for g in room["sheet"]["regions"]:
    if not (g["name"].startswith("drape ") and g["name"].endswith(" face")):
        continue
    lu = sum(c * c for c in g["u"]) ** 0.5
    lv = sum(c * c for c in g["v"]) ** 0.5
    # Whole texels inside the face only, so no texel of a neighbour or of the margin is in the mean.
    x0, y0 = int(np.ceil(g["sheet"][0] / side * n)), int(np.ceil(g["sheet"][1] / side * n))
    x1, y1 = int(np.floor((g["sheet"][0] + lu) / side * n)), int(np.floor((g["sheet"][1] + lv) / side * n))
    come_round[g["name"]] = round(float(round_half[y0:y1, x0:x1].astype(np.float64).mean()), 6)
    print(f"the tree's light come round the room on {g['name']}: {come_round[g['name']]:.6f} ({(x1 - x0) * (y1 - y0)} texels)")
with open(module, "w") as f:
    f.write("// Written by pipeline/rooms/pack_light.py: what the baked light sheets in public/world/rooms/ hold. Not edited by hand.\n")
    if SET == "near":
        f.write(f"// The second set ({SET}), which lies beside the first (livingLight.ts): the room as drawn with the window nearer the tree.\n")
    elif SET:
        f.write(f"// The set {SET}, which lies beside the first (livingLight.ts): {n} px a side, shrink {SHRINK}, smooth {SIGMA:g}.\n")
    f.write("/** The plan the sheets were baked from (lightKey in ./lightSheet.ts); the page reads them only when its plan has this key. */\n")
    f.write(f"export const LIVING_LIGHT{NAME}_KEY = {json.dumps(room['key'])};\n")
    f.write(f"export const LIVING_LIGHT{NAME}_SIZE = {n};\n")
    f.write("/** Each layer's file and the light a full texel stands for: light = (texel squared) times range. */\n")
    f.write(f"export const LIVING_LIGHT{NAME} = {{\n")
    for layer in LAYERS:
        f.write(f"  {layer}: {{ file: '{facts[layer]['file']}', range: {facts[layer]['range']:.6f} }},\n")
    f.write("} as const;\n")
    f.write("/** The tree's light come round the room (its layer as the sheet weighs it, less the light straight from the tree),\n")
    f.write(" * the mean on each drape's face. Measured by the pack from the bake's direct layer; no sheet holds it. */\n")
    f.write(f"export const LIVING_TREE_ROUND{NAME} = {{\n")
    for name, value in come_round.items():
        f.write(f"  '{name}': {value:.6f},\n")
    f.write("} as const;\n")
json.dump({"size": n, "shrink": SHRINK, "total": total, "layers": facts, "treeRound": come_round}, open(os.path.join(masters, "pack.json"), "w"), indent=1)
