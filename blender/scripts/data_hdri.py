"""LAB HDRI — the light the metal reflects. A dark hall with a long warm skylight, cool
side slots and one ivory wall, path-traced to an equirectangular panorama."""
import bpy, math, os
HERE = os.path.dirname(os.path.abspath(__file__))
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
sc = bpy.context.scene
def mat(name, col, power=0, rough=.5):
    m = bpy.data.materials.new(name); m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value = (*col, 1); p.inputs["Roughness"].default_value = rough
    if power: p.inputs["Emission Color"].default_value = (*col, 1); p.inputs["Emission Strength"].default_value = power
    return m
def panel(loc, size, m):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o = bpy.context.object; o.scale = size; o.data.materials.append(m)
wall = mat("wall", (.05, .052, .057), 0, .55)
panel((0, 0, -4.2), (60, 60, .2), mat("floor", (.02, .021, .024), 0, .25)); panel((0, 0, 14.5), (60, 60, .2), wall)
for s in (-1, 1):
    for i in range(-5, 6): panel((s * 12, i * 6, 5), (2.4, 3.4, 19), wall)
    panel((s * 16, 0, 5), (.2, 60, 19), wall)
panel((0, 30, 5), (40, .2, 20), wall); panel((0, -30, 5), (40, .2, 20), wall)
warm, cool, key = (1, .86, .69), (.62, .83, 1), (1, .93, .83)
panel((0, 0, 12.8), (1.1, 44, .05), mat("sky", warm, 26))
panel((-9.6, -9, 5.5), (.05, 3.2, 11), mat("key", key, 15)); panel((-9.8, 9, 6.5), (.05, .7, 13), mat("slot", warm, 22))
panel((10, -4, 4), (.05, .5, 13), mat("coolslot", cool, 16)); panel((10, 12, 5), (.05, .5, 13), mat("coolslot2", cool, 9))
panel((5, -19, 9), (7, .05, 2.2), mat("front", key, 5)); panel((-3, 22, 6), (9, .05, 9), mat("back", warm, 2.2))
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
next(n for n in w.node_tree.nodes if n.type == "BACKGROUND").inputs[0].default_value = (.004, .0042, .005, 1)
c = bpy.data.cameras.new("c"); c.type = "PANO"
if hasattr(c, "panorama_type"): c.panorama_type = "EQUIRECTANGULAR"
else: c.cycles.panorama_type = "EQUIRECTANGULAR"
co = bpy.data.objects.new("c", c); sc.collection.objects.link(co); co.location = (0, 0, 1); co.rotation_euler = (math.pi / 2, 0, 0); sc.camera = co
sc.render.engine = "CYCLES"; cp = bpy.context.preferences.addons["cycles"].preferences; cp.compute_device_type = "OPTIX"; cp.get_devices()
for d in cp.devices: d.use = d.type == "OPTIX"
sc.cycles.device = "GPU"; sc.cycles.samples = 384; sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 512, 256, 100
sc.view_settings.view_transform = "Raw"
sc.render.image_settings.file_format = "HDR"; sc.render.filepath = os.path.join(HERE, "../../public/textures/lab.hdr"); bpy.ops.render.render(write_still=True)
sc.view_settings.view_transform = "AgX"; sc.render.image_settings.file_format = "PNG"; sc.render.filepath = os.path.join(HERE, "../previews/lab_hdri.png")
bpy.data.images["Render Result"].save_render(sc.render.filepath)
