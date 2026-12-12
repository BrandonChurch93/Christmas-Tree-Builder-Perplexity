# Packs the baked light masters (bake_room.py) into the sheets the page loads: each layer halved in size, its grain
# smoothed inside each piece of the sheet (never across two pieces), and stored as an 8 bit PNG of the square root of
# the light over the layer's range. Prints the bytes and the error against the float master, in stops.
# Run: python3 pipeline/rooms/pack_light.py <room.json> <masters dir> <sheets dir> <settings .ts to write>
# Needs numpy, scipy and Pillow on the machine that bakes; none of them reaches the browser.
import sys, json, os, hashlib
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

room = json.load(open(sys.argv[1]))
masters, sheets, module = sys.argv[2], sys.argv[3], sys.argv[4]
LAYERS = ["fire", "tree", "lamps", "window"]
os.makedirs(sheets, exist_ok=True)
SIGMA = 2.0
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
    n = m.shape[0] // 2
    half = m.reshape(n, 2, n, 2, 3).mean(axis=(1, 3))
    smooth = np.zeros_like(half)
    inside = np.zeros((n, n), dtype=bool)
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
    # Two texels of the nearest piece round every piece, so a soft read at an edge never meets black.
    _, near = ndi.distance_transform_edt(~inside, return_indices=True)
    grown = ndi.binary_dilation(inside, iterations=2)
    filled = np.where(grown[:, :, None], smooth[near[0], near[1]], 0)
    top = float(smooth[inside].max())
    code = np.clip(np.rint(np.sqrt(np.clip(filled / top, 0, 1)) * 255), 0, 255).astype(np.uint8)
    path = os.path.join(sheets, f"living-light-{layer}.png")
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
with open(module, "w") as f:
    f.write("// Written by pipeline/rooms/pack_light.py: what the baked light sheets in public/world/rooms/ hold. Not edited by hand.\n")
    f.write("/** The plan the sheets were baked from (lightKey in ./lightSheet.ts); the page reads them only when its plan has this key. */\n")
    f.write(f"export const LIVING_LIGHT_KEY = {json.dumps(room['key'])};\n")
    f.write(f"export const LIVING_LIGHT_SIZE = {n};\n")
    f.write("/** Each layer's file and the light a full texel stands for: light = (texel squared) times range. */\n")
    f.write("export const LIVING_LIGHT = {\n")
    for layer in LAYERS:
        f.write(f"  {layer}: {{ file: '{facts[layer]['file']}', range: {facts[layer]['range']:.6f} }},\n")
    f.write("} as const;\n")
json.dump({"size": n, "total": total, "layers": facts}, open(os.path.join(masters, "pack.json"), "w"), indent=1)
