# Phase 0 self-test: does headless Blender render and bake on this machine?
# Run: blender -b --factory-startup --python pipeline/blender/selftest.py -- <out dir>
import bpy, sys, time, json, os

out = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else "/tmp/bltest"
os.makedirs(out, exist_ok=True)
res = {"blender": bpy.app.version_string}

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = 32
scene.cycles.use_denoising = False
scene.render.resolution_x, scene.render.resolution_y = 480, 270
scene.render.threads_mode = "AUTO"

# floor, a box, a warm emitter and a camera
bpy.ops.mesh.primitive_plane_add(size=6)
floor = bpy.context.object
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 0.5))
box = bpy.context.object
bpy.ops.mesh.primitive_uv_sphere_add(radius=0.15, location=(1.2, -0.8, 1.2))
lamp = bpy.context.object

def mat(name, base=None, emit=None, strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    if base: b.inputs["Base Color"].default_value = (*base, 1)
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = strength
    return m

floor.data.materials.append(mat("floor", (0.6, 0.55, 0.5)))
box.data.materials.append(mat("box", (0.7, 0.1, 0.1)))
lamp.data.materials.append(mat("lamp", (0, 0, 0), (1.0, 0.7, 0.4), 60.0))

cam_d = bpy.data.cameras.new("cam")
cam = bpy.data.objects.new("cam", cam_d)
scene.collection.objects.link(cam)
cam.location = (3.2, -3.2, 2.2)
cam.rotation_euler = (1.15, 0, 0.785)
scene.camera = cam
world = bpy.data.worlds.new("w"); scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[1].default_value = 0.02

t = time.time()
scene.render.filepath = os.path.join(out, "render.png")
bpy.ops.render.render(write_still=True)
res["render_480x270_32spp_s"] = round(time.time() - t, 2)

# bake the floor's diffuse light into a 256 px float image
img = bpy.data.images.new("bake", 256, 256, float_buffer=True)
nt = floor.data.materials[0].node_tree
tex = nt.nodes.new("ShaderNodeTexImage"); tex.image = img
nt.nodes.active = tex
bpy.ops.object.select_all(action="DESELECT")
floor.select_set(True); bpy.context.view_layer.objects.active = floor
scene.cycles.samples = 64
t = time.time()
bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"})
res["bake_256px_64spp_s"] = round(time.time() - t, 2)
img.filepath_raw = os.path.join(out, "bake.exr"); img.file_format = "OPEN_EXR"; img.save()
px = list(img.pixels)
res["bake_mean"] = round(sum(px[0::4]) / (len(px) / 4), 5)
res["bake_max"] = round(max(px[0::4]), 4)
try:
    res["denoiser_oidn"] = "OPENIMAGEDENOISE" in [i.identifier for i in scene.cycles.bl_rna.properties["denoiser"].enum_items]
except Exception as e:
    res["denoiser_oidn"] = "unknown: " + str(e)[:80]
res["threads"] = scene.render.threads
json.dump(res, open(os.path.join(out, "result.json"), "w"), indent=1)
print("SELFTEST", json.dumps(res))
