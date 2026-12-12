# The bake probe (brief 2, ruling 6): one light layer, the fire, baked onto the hearth and the floor of the living
# room, to learn the seconds a layer costs. The room is plain boxes at the plan's sizes; the light is the firebox's
# glow alone. What is baked is the light that arrives (direct and bounced), with no surface colour in it.
# Run: blender -b --factory-startup --python pipeline/rooms/bake_probe.py -- <out dir> <size px> <samples> [name]
import bpy, bmesh, sys, time, json, os, hashlib

args = sys.argv[sys.argv.index("--") + 1:]
out, size, samples = args[0], int(args[1]), int(args[2])
name = args[3] if len(args) > 3 else "probe"
os.makedirs(out, exist_ok=True)

# The plan in metres (x along the back wall, z out from it, y up). Blender's own axes: x, -z, y.
ROOM = (5.5, 4.5, 2.7)
BREAST = (2.74, 4.50, 0.52)          # from x, to x, how proud
FIREBOX = (3.02, 4.22, 0.21, 0.88)   # from x, to x, its floor, its head
FIREBOX_DEEP = 0.4
SLAB = (2.62, 4.45, 0.21, 1.05)      # from x, to x, its top, its front
MANTEL = (2.70, 4.54, 1.26, 1.41, 0.74)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = samples
scene.cycles.use_denoising = False
scene.cycles.seed = 0
scene.cycles.use_animated_seed = False
scene.cycles.max_bounces = 4
scene.cycles.diffuse_bounces = 3
scene.render.threads_mode = "AUTO"
scene.render.bake.margin = 4

def at(p):
    return (p[0], -p[2], p[1])

def material(label, base, emit=None, strength=0.0):
    m = bpy.data.materials.new(label)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*base, 1)
    b.inputs["Roughness"].default_value = 0.9
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = strength
    return m

def boxes(label, spans, mat):
    """One mesh of boxes, each from one corner to the other in the plan's measure."""
    bm = bmesh.new()
    for lo, hi in spans:
        c = [bm.verts.new(at((x, y, z))) for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])]
        for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
            bm.faces.new([c[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(label)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(label, me)
    scene.collection.objects.link(ob)
    me.materials.append(mat)
    return ob

W, D, H = ROOM
x0, x1, proud = BREAST
f0, f1, fy, fh = FIREBOX
back = proud - FIREBOX_DEEP
stone = material("stone", (0.3, 0.27, 0.24))
hearth = boxes("hearth", [
    ((x0, 0, 0), (f0, fh, proud)), ((f1, 0, 0), (x1, fh, proud)), ((x0, fh, 0), (x1, H, proud)),
    ((f0, 0, 0), (f1, fh, back)), ((f0, 0, back), (f1, fy, proud)),
    ((SLAB[0], 0, proud), (SLAB[1], SLAB[2], SLAB[3])),
    ((MANTEL[0], MANTEL[2], proud), (MANTEL[1], MANTEL[3], MANTEL[4])),
], stone)
floor = boxes("floor", [((0, -0.1, 0), (W, 0, D + 1.5))], material("floor", (0.12, 0.07, 0.045)))
boxes("shell", [((0, 0, -0.1), (W, H, 0)), ((-0.1, 0, 0), (0, H, D + 1.5)), ((W, 0, 0), (W + 0.1, H, D + 1.5)), ((0, H, 0), (W, H + 0.1, D + 1.5))], material("plaster", (0.55, 0.5, 0.42)))
mid = (f0 + f1) / 2
boxes("fire", [((mid - 0.22, fy + 0.02, back + 0.1), (mid + 0.22, fy + 0.3, back + 0.28))], material("fire", (0, 0, 0), (1.0, 0.42, 0.1), 120.0))
world = bpy.data.worlds.new("w")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[1].default_value = 0.0

res = {"blender": bpy.app.version_string, "size": size, "samples": samples, "threads": scene.render.threads, "layers": {}}
for ob in (hearth, floor):
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(island_margin=0.01)
    bpy.ops.object.mode_set(mode="OBJECT")
    img = bpy.data.images.new(f"{name}-{ob.name}", size, size, float_buffer=True)
    nt = ob.data.materials[0].node_tree
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    nt.nodes.active = tex
    t = time.time()
    bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"})
    seconds = round(time.time() - t, 2)
    path = os.path.join(out, f"{name}-fire-{ob.name}.exr")
    img.filepath_raw = path
    img.file_format = "OPEN_EXR"
    img.save()
    import numpy as np
    px = np.empty(size * size * 4, dtype=np.float32)
    img.pixels.foreach_get(px)
    np.save(os.path.join(out, f"{name}-fire-{ob.name}.npy"), px.reshape(size, size, 4)[:, :, :3].astype(np.float16))
    res["layers"][ob.name] = {
        "seconds": seconds, "bytes": os.path.getsize(path), "sha256": hashlib.sha256(open(path, "rb").read()).hexdigest(),
        "pixels_sha256": hashlib.sha256(px.tobytes()).hexdigest(), "mean": float(px.reshape(-1, 4)[:, 0].mean()), "max": float(px.reshape(-1, 4)[:, 0].max()),
        "triangles": sum(len(p.vertices) - 2 for p in ob.data.polygons),
    }
json.dump(res, open(os.path.join(out, f"{name}.json"), "w"), indent=1)
print("PROBE", json.dumps(res))
