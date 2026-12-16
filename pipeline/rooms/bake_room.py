# The living room's light, baked: one sheet for each light layer (fire, tree, lamps, window), each holding the light
# that arrives on the room's big surfaces (direct and bounced, with no surface colour in it), with every other layer
# dark. The room is the plan's own boxes; the sheet's layout is the app's own (tools/room-bake.mjs writes room.json).
# Each emitter is white, so the page can colour and dim its layer; the lamps keep their own colours.
# The layers: fire, tree, window, and each lamp by itself (lamp0, lamp1, and lampx for the unseen half's own).
# Run: blender -b --factory-startup --python pipeline/rooms/bake_room.py -- <room.json> <out dir> <size px> <samples> <layers> [adaptive]
# The same command gives the same bytes (seed 0, CPU). The float sheets it writes are masters and are not committed.
# The sixth word is the adaptive sampling: "off" bakes every texel with the whole count of samples; a number is the
# noise threshold at which a texel may stop early. With no sixth word the baker's own setting stands, as in every
# bake up to b21: adaptive sampling on at threshold 0.01, so that the samples are a cap and not a count.
import bpy, bmesh, sys, time, json, os, hashlib
import numpy as np

args = sys.argv[sys.argv.index("--") + 1:]
room = json.load(open(args[0]))
out, size, samples, layers = args[1], int(args[2]), int(args[3]), args[4].split(",")
adaptive = args[5] if len(args) > 5 else None
os.makedirs(out, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = samples
if adaptive == "off":
    scene.cycles.use_adaptive_sampling = False
elif adaptive is not None:
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = float(adaptive)
scene.cycles.use_denoising = False
scene.cycles.seed = 0
scene.cycles.use_animated_seed = False
scene.cycles.max_bounces = 6
scene.cycles.diffuse_bounces = 4
scene.render.threads_mode = "AUTO"
scene.render.bake.margin = 4
world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[1].default_value = 0.0

def at(p):
    """The plan's measure (x along the back wall, y up, z out) in Blender's axes."""
    return (p[0], -p[2], p[1])

def material(label, base, emit=False):
    m = bpy.data.materials.new(label)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*base, 1)
    b.inputs["Roughness"].default_value = 0.9
    if emit:
        b.inputs["Emission Color"].default_value = (1, 1, 1, 1)
        b.inputs["Emission Strength"].default_value = 0.0
    return m

def strength(m, value):
    m.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = value

def link(label, bm, mats):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(label)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(label, me)
    scene.collection.objects.link(ob)
    for m in mats:
        me.materials.append(m)
    return ob

def boxes(label, spans, mat):
    bm = bmesh.new()
    for lo, hi in spans:
        c = [bm.verts.new(at((x, y, z))) for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])]
        for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
            bm.faces.new([c[i] for i in f])
    return link(label, bm, [mat])

def prism(label, corners, y0, y1, mat):
    # An upright block over a flat outline: corners are (x, z) round the outline, from y0 up to y1.
    bm = bmesh.new()
    low = [bm.verts.new(at((x, y0, z))) for x, z in corners]
    high = [bm.verts.new(at((x, y1, z))) for x, z in corners]
    n = len(corners)
    bm.faces.new(low)
    bm.faces.new(list(reversed(high)))
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new([low[i], high[i], high[j], low[j]])
    return link(label, bm, [mat])

W, D, H = room["size"]["width"], room["size"]["depth"], room["size"]["height"]
side = room["sheet"]["side"]
COLOUR = {"floor": (0.12, 0.07, 0.045), "ceiling": (0.47, 0.42, 0.345), "chair top": (0.1, 0.05, 0.03), "chair west": (0.1, 0.05, 0.03), "chair east": (0.1, 0.05, 0.03), "chair north": (0.1, 0.05, 0.03), "chair south": (0.1, 0.05, 0.03), "back": (0.55, 0.5, 0.42), "left": (0.55, 0.5, 0.42), "right": (0.55, 0.5, 0.42)}
STONE = (0.3, 0.27, 0.24)
LINEN = (0.42, 0.375, 0.325)
IN = 0.004

# The sheet: every piece a flat face a hair inside the room, cut round its holes, with its place on the sheet.
# Where the room file holds the armchair as drawn (bake b23), the chair's five pieces are a mesh of their own, the
# planes of the plan's box round the drawn chair: they take the light that arrives there and stand in no ray's way,
# so they shade neither the floor nor the chair inside them.
as_drawn = room.get("chair")
bm_room = bmesh.new()
bm_chair = bmesh.new()
uv_room = bm_room.loops.layers.uv.new("sheet")
uv_chair = bm_chair.loops.layers.uv.new("sheet")
mats = []
for i, g in enumerate(room["sheet"]["regions"]):
    bm, uv = (bm_chair, uv_chair) if as_drawn and g["name"].startswith("chair ") else (bm_room, uv_room)
    mats.append(material("sheet " + g["name"], LINEN if g["name"].startswith("drape") else COLOUR.get(g["name"], STONE)))
    lu = sum(c * c for c in g["u"]) ** 0.5
    lv = sum(c * c for c in g["v"]) ** 0.5
    du = [c / lu for c in g["u"]]
    dv = [c / lv for c in g["v"]]
    rects = [(0.0, lu, 0.0, lv)]
    for h in g["holes"]:
        cut = []
        for a0, a1, b0, b1 in rects:
            h0, h1, k0, k1 = max(h[0], a0), min(h[1], a1), max(h[2], b0), min(h[3], b1)
            if h0 >= h1 or k0 >= k1:
                cut.append((a0, a1, b0, b1))
                continue
            cut += [r for r in ((a0, h0, b0, b1), (h1, a1, b0, b1), (h0, h1, b0, k0), (h0, h1, k1, b1)) if r[1] - r[0] > 1e-6 and r[3] - r[2] > 1e-6]
        rects = cut
    for a0, a1, b0, b1 in rects:
        vs = []
        for a, b in ((a0, b0), (a1, b0), (a1, b1), (a0, b1)):
            p = [g["at"][k] + du[k] * a + dv[k] * b + g["facing"][k] * 0.002 for k in range(3)]
            vs.append((bm.verts.new(at(p)), ((g["sheet"][0] + a) / side, (g["sheet"][1] + b) / side)))
        f = bm.faces.new([v for v, _ in vs])
        f.material_index = i
        f.normal_update()
        if sum(x * y for x, y in zip(f.normal, at(g["facing"]))) < 0:
            f.normal_flip()
        # Each corner takes its own place on the sheet by its point, not by its turn in the face: turning a face to
        # look into the room changes the order of its corners, and a place given by order then lands on the wrong one.
        place = {v: t for v, t in vs}
        for loop in f.loops:
            loop[uv].uv = place[loop.vert]
def sheet_of(label, bm):
    me = bpy.data.meshes.new(label)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(label, me)
    scene.collection.objects.link(ob)
    for m in mats:
        me.materials.append(m)
    return ob

sheet = sheet_of("sheet", bm_room)
chair_sheet = None
if as_drawn:
    chair_sheet = sheet_of("sheet of the chair", bm_chair)
    chair_sheet.visible_diffuse = False
    chair_sheet.visible_glossy = False
    chair_sheet.visible_transmission = False
    chair_sheet.visible_volume_scatter = False
    chair_sheet.visible_shadow = False
else:
    bm_chair.free()

def span(name):
    b = next((x for x in room["boxes"] if x["name"] == name), None)
    if not b:
        return None
    return ([b["at"][k] - b["size"][k] / 2 for k in range(3)], [b["at"][k] + b["size"][k] / 2 for k in range(3)])

# The things that stand in the light: the chimney breast round its firebox, the hearth stone, and the plan's other boxes.
breast, mouth, slab = span("hearth"), span("firebox"), span("hearth slab")
fire_mat = material("fire", (0, 0, 0), True)
if breast and mouth:
    x0, x1, proud = breast[0][0] + IN, breast[1][0] - IN, breast[1][2] - IN
    f0, f1, fy, fh = mouth[0][0], mouth[1][0], (slab[1][1] if slab else mouth[0][1]), mouth[1][1]
    back = max(0.08, breast[1][2] - room["fireboxDepth"])
    boxes("breast", [((x0, 0, 0), (f0, fh, proud)), ((f1, 0, 0), (x1, fh, proud)), ((x0, fh, 0), (x1, H, proud))], material("stone", STONE))
    boxes("firebrick", [((f0, 0, 0), (f1, fh, back)), ((f0, 0, back), (f1, fy, proud))], material("firebrick", (0.5, 0.38, 0.28)))
    mid = (f0 + f1) / 2
    # The firebox's cheeks are splayed to face the fire: a wedge of firebrick stands in each back corner, from the
    # mouth's side at the front to so far in from it at the back. A room file without a splay has none.
    splay = room.get("fireboxSplay", 0)
    if splay > 0:
        brick = material("firebrick cheeks", (0.5, 0.38, 0.28))
        prism("cheek left", [(f0, proud - 0.02), (f0 + splay, back), (f0, back)], fy, fh, brick)
        prism("cheek right", [(f1, proud - 0.02), (f1, back), (f1 - splay, back)], fy, fh, brick)
    # The logs on the grate stand in the light as dark boxes: they shade the hearth stone before the mouth.
    if room.get("logs"):
        boxes("logs", [(tuple(b["lo"]), tuple(b["hi"])) for b in room["logs"]], material("logs", (0.03, 0.022, 0.016)))
    # The fire: a glowing box where the drawn flame's body stands, by shares of the plan's firebox (the room file
    # holds it, from the settings). A room file without one keeps the fixed box of the bakes before.
    fb = room.get("fire")
    if fb:
        boxes("fire", [(tuple(fb["lo"]), tuple(fb["hi"]))], fire_mat)
    else:
        boxes("fire", [((mid - 0.22, fy + 0.02, back + 0.1), (mid + 0.22, fy + 0.3, back + 0.28))], fire_mat)
if slab:
    boxes("slab", [((slab[0][0] + IN, 0, slab[0][2]), (slab[1][0] - IN, slab[1][1] - IN, slab[1][2] - IN))], material("slab", STONE))
TONE = {"mantel": (0.2, 0.12, 0.07), "armchair": (0.15, 0.07, 0.04), "wood stack": (0.3, 0.2, 0.11)}
for b in room["boxes"]:
    if b["name"] in ("hearth", "firebox", "hearth slab"):
        continue
    if b["name"] == "armchair" and as_drawn:
        continue
    lo, hi = span(b["name"])
    lo = [lo[0] + IN, lo[1] + IN, lo[2] + IN]
    hi = [hi[0] - IN, hi[1] - IN, hi[2] - IN]
    boxes(b["name"], [(lo, hi)], material(b["name"], TONE.get(b["name"], (0.03, 0.028, 0.026))))

# The armchair as the page draws it: its feet, its leather and its throw, each a mesh of the drawn triangles, in
# the tone the box had (the leather), the dark of the other things (the feet) and the wool's own colour (the throw).
def drawn(label, flat, mat):
    pts = [at(flat[i:i + 3]) for i in range(0, len(flat), 3)]
    me = bpy.data.meshes.new(label)
    me.from_pydata(pts, [], [(i, i + 1, i + 2) for i in range(0, len(pts), 3)])
    me.update()
    me.materials.append(mat)
    ob = bpy.data.objects.new(label, me)
    scene.collection.objects.link(ob)
    return ob

if as_drawn:
    drawn("armchair leather", as_drawn["leather"], material("armchair", TONE["armchair"]))
    drawn("armchair feet", as_drawn["feet"], material("armchair feet", (0.03, 0.028, 0.026)))
    drawn("armchair throw", as_drawn["throw"], material("armchair throw", tuple(as_drawn["throwColour"])))

# The drapes, where the room has them: slices of cloth that stand off the wall as far as their folds do.
if room.get("drapes"):
    boxes("drapes", [(b["lo"], b["hi"]) for b in room["drapes"]], material("drapes", LINEN))

# The tree: a dark cone that stands in the light; in its own layer its skin shines.
tree_mat = material("tree", (0.03, 0.06, 0.03), True)
bm = bmesh.new()
tx, tz = room["tree"]
tip = bm.verts.new(at((tx, 2.3, tz)))
import math
ring = [bm.verts.new(at((tx + 0.8 * math.cos(k / 24 * 2 * math.pi), 0.25, tz + 0.8 * math.sin(k / 24 * 2 * math.pi)))) for k in range(24)]
for k in range(24):
    bm.faces.new([tip, ring[k], ring[(k + 1) % 24]])
bm.faces.new(ring)
link("tree", bm, [tree_mat])

# The tree's own lights, where the room's settings give them: many small lights spread evenly over the cone's skin
# from the lowest limbs to near the top, a little way off it, each shining all round and falling off with the
# distance. The cone is then dark in every layer and shades the far side. With no such settings the skin shines.
tree_lights = []
tl = room.get("treeLights")
if tl:
    far, near = 2.3 - tl["low"], 2.3 - tl["high"]
    for i in range(tl["count"]):
        u = (i + 0.5) / tl["count"]
        down = math.sqrt(far * far - u * (far * far - near * near))
        r = 0.8 * down / 2.05 + tl["out"]
        turn = i * 2.39996323
        d = bpy.data.lights.new(f"tree light {i}", "POINT")
        d.energy = tl["watts"] / tl["count"]
        # Toward the top the lights are fewer on the strand: above a height each gives less, down to a share at the top.
        up = 2.3 - down
        if "topFrom" in tl and up > tl["topFrom"]:
            d.energy *= 1.0 + (tl["topShare"] - 1.0) * min(1.0, (up - tl["topFrom"]) / max(tl["high"] - tl["topFrom"], 1e-6))
        d.shadow_soft_size = 0.02
        ob = bpy.data.objects.new(f"tree light {i}", d)
        ob.location = at((tx + r * math.cos(turn), 2.3 - down, tz + r * math.sin(turn)))
        scene.collection.objects.link(ob)
        tree_lights.append(ob)
        # Where the light sits: its bearing round the trunk in degrees (0 looks at the room's open front, 90 at the
        # right wall, -90 at the left), its height, and its whole light.
        ob["bearing"] = math.degrees(math.atan2(math.cos(turn), math.sin(turn)))
        ob["up"] = up
        ob["whole"] = d.energy


def smoothstep(lo, hi, x):
    t = min(1.0, max(0.0, (x - lo) / (hi - lo)))
    return t * t * (3.0 - 2.0 * t)


def tree_side(side, ob):
    # The tree's lights in two parts that add up to the whole, by where each light sits: tree-room is the lights
    # low on the tree that look into the room (round the bearing treeSides.toward, whole within spread[0] degrees
    # of it and none past spread[1]; whole below below[0] metres and none above below[1]), tree-walls is the rest.
    # The two run into each other, so no line shows on the floor. The pack weighs them by the settings.
    ts = room["treeSides"]
    off = abs((ob["bearing"] - ts["toward"] + 180.0) % 360.0 - 180.0)
    toward = (1.0 - smoothstep(ts["spread"][0], ts["spread"][1], off)) * (1.0 - smoothstep(ts["below"][0], ts["below"][1], ob["up"]))
    return toward if side == "room" else 1.0 - toward


# The window: a pale sheet outside each opening, shining in.
window_mat = material("window", (0, 0, 0), True)
for o in room["openings"]:
    a0, a1, y0, y1 = o["from"] - 0.2, o["to"] + 0.2, o["sill"] - 0.2, o["head"] + 0.2
    if o["wall"] == "back":
        boxes("night " + o["name"], [((a0, y0, -0.3), (a1, y1, -0.28))], window_mat)
    elif o["wall"] == "left":
        boxes("night " + o["name"], [((-0.3, y0, a0), (-0.28, y1, a1))], window_mat)
    else:
        boxes("night " + o["name"], [((W + 0.28, y0, a0), (W + 0.3, y1, a1))], window_mat)

# The lamps: two soft lights where the settings put them, each of its own colour.
lamps = []
for i, l in enumerate(room["lamps"]):
    # A lamp with "up" throws its light upward out of its shade in a wide cone, from its own height: the ceiling
    # takes it and gives it back to the walls. One without shines all ways.
    up = l.get("up")
    d = bpy.data.lights.new(f"lamp {i}", "SPOT" if up else "POINT")
    d.energy = 400.0
    if up:
        d.spot_size = math.radians(up["cone"])
        d.spot_blend = up["blend"]
    d.color = l["colour"] if max(l["colour"]) <= 1 else [c / max(l["colour"]) for c in l["colour"]]
    d.energy *= max(l["colour"])
    d.shadow_soft_size = 0.15
    ob = bpy.data.objects.new(f"lamp {i}", d)
    ob.location = at(l["at"])
    if up:
        ob.rotation_euler = (math.pi, 0.0, 0.0)
    scene.collection.objects.link(ob)
    lamps.append(ob)

# The half of the room the lens stands in: never drawn, and here closed with plain walls, a floor and a ceiling in
# the room's own colours, so that the light a real room sends back from there is not lost through an open front.
# It may hold one broad soft lamp of its own, which is a layer by itself.
unseen = room.get("unseen")
if unseen:
    far = D + unseen["depth"]
    boxes("unseen floor", [((0, -0.05, D), (W, 0, far))], material("unseen floor", COLOUR["floor"]))
    boxes("unseen ceiling", [((0, H, D), (W, H + 0.05, far))], material("unseen ceiling", COLOUR["ceiling"]))
    boxes("unseen walls", [((-0.05, 0, D), (0, H, far)), ((W, 0, D), (W + 0.05, H, far)), ((-0.05, 0, far), (W + 0.05, H, far + 0.05))], material("unseen walls", COLOUR["back"]))
    l = unseen["lamp"]
    d = bpy.data.lights.new("lamp x", "POINT")
    d.energy = 400.0 * max(l["colour"])
    d.color = [c / max(l["colour"]) for c in l["colour"]]
    d.shadow_soft_size = 0.5
    ob = bpy.data.objects.new("lamp x", d)
    ob.location = at(l["at"])
    scene.collection.objects.link(ob)
    lamps.append(ob)

ON = {"fire": 120.0, "tree": 3.0, "window": 6.0}
# The fire's whole light is held. The bakes up to b17 had a fixed box, 0.44 m wide, 0.28 m high and 0.18 m deep
# (this file before the box went by shares of the firebox), at the strength above. A box by shares has another
# area, so its strength is that strength times the old box's area over its own: all the light it gives stays
# what the fixed box gave, and only where it falls changes.
FIRE_BEFORE = (0.44, 0.28, 0.18)
def box_area(w, h, d):
    return 2 * (w * h + w * d + h * d)
fire_notes = None
if room.get("fire"):
    f_lo, f_hi = room["fire"]["lo"], room["fire"]["hi"]
    area_before = box_area(*FIRE_BEFORE)
    area_now = box_area(*[f_hi[i] - f_lo[i] for i in range(3)])
    fire_notes = {"strength_before": ON["fire"], "area_before_m2": area_before, "area_now_m2": area_now, "strength_now": ON["fire"] * area_before / area_now}
    ON["fire"] = fire_notes["strength_now"]
    print("FIRE", json.dumps(fire_notes), flush=True)
res_chair = {"triangles": {k: len(as_drawn[k]) // 9 for k in ("feet", "leather", "throw")}} if as_drawn else None
res = {"blender": bpy.app.version_string, "size": size, "samples": samples, "seed": 0, "threads": scene.render.threads, "key": room["key"], "layers": {}}
res["adaptive"] = {"on": bool(scene.cycles.use_adaptive_sampling), "threshold": float(scene.cycles.adaptive_threshold), "least": int(scene.cycles.adaptive_min_samples), "word": adaptive}
if fire_notes:
    res["fire"] = fire_notes
if res_chair:
    res["chair"] = res_chair
bpy.ops.object.select_all(action="DESELECT")
sheet.select_set(True)
if chair_sheet:
    chair_sheet.select_set(True)
bpy.context.view_layer.objects.active = sheet
for name in layers:
    # A layer named with "-direct" after it (tree-direct, window-direct) is the same layer with the light that comes
    # straight from its source only, by the same seed and samples: the whole layer less this one is its bounced
    # light, which the pack may then weigh by itself.
    layer, direct = (name[:-7], True) if name.endswith("-direct") else (name, False)
    side = None
    if layer in ("tree-walls", "tree-room"):
        layer, side = "tree", layer[5:]
    strength(fire_mat, ON["fire"] if layer == "fire" else 0.0)
    strength(tree_mat, ON["tree"] if layer == "tree" and not tree_lights else 0.0)
    for ob in tree_lights:
        share = tree_side(side, ob) if side else 1.0
        ob.data.energy = ob["whole"] * share
        ob.hide_render = layer != "tree" or share <= 0.0
    strength(window_mat, ON["window"] if layer == "window" else 0.0)
    # The lamps are baked apart: layer lamp0 is the first lamp alone, lamp1 the second, lampx the unseen half's own.
    for ob in lamps:
        ob.hide_render = layer != ob.name.replace(" ", "")
    layer = name
    img = bpy.data.images.new(f"light-{layer}", size, size, float_buffer=True)
    for m in mats:
        nt = m.node_tree
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = img
        nt.nodes.active = tex
    t = time.time()
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT"} if direct else {"DIRECT", "INDIRECT"})
    seconds = round(time.time() - t, 2)
    px = np.empty(size * size * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    rgb = px.reshape(size, size, 4)[:, :, :3]
    np.save(os.path.join(out, f"master-{layer}.npy"), rgb.astype(np.float16))
    res["layers"][layer] = {"seconds": seconds, "pixels_sha256": hashlib.sha256(rgb.tobytes()).hexdigest(), "mean": float(rgb.mean()), "max": float(rgb.max())}
    print("LAYER", layer, json.dumps(res["layers"][layer]), flush=True)
json.dump(res, open(os.path.join(out, "bake-" + "-".join(layers) + ".json"), "w"), indent=1)
print("BAKE", json.dumps(res))
