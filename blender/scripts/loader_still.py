"""Front-on orthographic still of the closed iris: the loader's metallic object, framed to
land exactly on the live 3D ring when the scene takes over."""
import bpy, math, os
from mathutils import Matrix, Vector
HERE = os.path.dirname(os.path.abspath(__file__))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
with bpy.data.libraries.load(os.path.join(HERE, "../source/aperture.blend")) as (a, b): b.collections = a.collections
sc = bpy.context.scene
for c in b.collections: sc.collection.children.link(c)
bl = bpy.data.objects["blade"]
for i in range(16):
    o = bl.copy(); sc.collection.objects.link(o)
    o.matrix_world = Matrix.Rotation(-math.tau * i / 16, 4, "Y") @ Matrix.Translation((5, 0, 0)) @ Matrix.Rotation(-math.radians(50), 4, "Y") @ Matrix.Rotation(math.radians(5), 4, (.35, 0, 1))
for k in ("blade", "well", "well_lamp", "signal"): bpy.data.objects[k].hide_render = True
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
nt = w.node_tree; bg = next(n for n in nt.nodes if n.type == "BACKGROUND")
env = nt.nodes.new("ShaderNodeTexEnvironment"); env.image = bpy.data.images.load(os.path.join(HERE, "../../public/textures/lab.hdr")); nt.links.new(env.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = .5
cam = bpy.data.cameras.new("c"); cam.type = "ORTHO"; cam.ortho_scale = 17.2; co = bpy.data.objects.new("c", cam); sc.collection.objects.link(co)
co.location = (0, -40, 0); co.rotation_euler = (math.pi / 2, 0, 0); sc.camera = co
sc.render.engine = "CYCLES"; cp = bpy.context.preferences.addons["cycles"].preferences; cp.compute_device_type = "OPTIX"; cp.get_devices()
for d in cp.devices: d.use = d.type == "OPTIX"
sc.cycles.device = "GPU"; sc.cycles.samples = 64; sc.cycles.use_denoising = True; sc.render.film_transparent = True
sc.view_settings.view_transform = "AgX"; sc.render.resolution_x = sc.render.resolution_y = 900
sc.render.image_settings.file_format = "PNG"; sc.render.image_settings.color_mode = "RGBA"; sc.render.filepath = os.path.join(HERE, "../previews/loader_iris.png"); bpy.ops.render.render(write_still=True)
