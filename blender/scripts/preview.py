"""
Studio preview renders, run headless so the interactive session stays free:
  blender --background --factory-startup --python preview.py -- <asset> <out.png> [az el zoom] [key=value ...]
"""
import bpy, math, os, sys
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
argv = sys.argv[sys.argv.index("--") + 1:]
asset, out = argv[0], argv[1]
az, el, zoom = (float(x) for x in (argv[2:5] + ["-30", "18", "1"][len(argv[2:5]):]))
opt = dict(a.split("=") for a in argv[5:])
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
src = os.path.join(HERE, "..", "source", asset + ".blend")
with bpy.data.libraries.load(src, link=False) as (a, b): b.collections = a.collections
sc = bpy.context.scene
for c in b.collections: sc.collection.children.link(c)
bpy.context.view_layer.update()

if asset == "pinfield":                      # stand up the pin screen from its height field
    import array
    C, R = 116, 40; h = open(os.path.join(HERE, "../../public/models/pinfield.bin"), "rb").read()
    off = C * R if opt.get("word", "serif") == "serif" else 0; pin = bpy.data.objects["pin"]
    for j in range(R):
        for i in range(C):
            o = pin.copy(); sc.collection.objects.link(o); o.location = ((i - 57.5) * .1, -.62 * h[off + j * C + i] / 255 + .12, (j - 19.5) * .1)
    pin.hide_render = True
if asset.startswith("aperture"):            # assemble the instanced iris for the preview
    phi = math.radians(float(opt.get("phi", 47)))
    blade = bpy.data.objects["blade"]
    for i in range(16):
        t = math.tau * i / 16
        o = blade.copy(); sc.collection.objects.link(o)
        o.matrix_world = (Matrix.Rotation(-t, 4, "Y") @ Matrix.Translation((5, 0, 0)) @
                          Matrix.Rotation(-phi, 4, "Y") @ Matrix.Rotation(math.radians(float(opt.get("tilt", 5))), 4, (0.35, 0, 1)))
    blade.hide_render = True

def put(name, loc, rz=0.0):
    o = bpy.data.objects[name].copy(); sc.collection.objects.link(o)
    o.location = loc; o.rotation_euler[2] += rz; o.hide_render = False
if asset == "hall":                          # seven bays, as instanced in stations/Hero.tsx
    for i in range(7):
        put("pier", (12.4, i * 6, 0)); put("pier", (-12.4, i * 6, 0), math.pi); put("beam", (0, i * 6, 0)); put("lamp", (0, i * 6, 0))
    for o in ("shaft", "shaft_lamp", "portal", "pier", "beam", "lamp"): bpy.data.objects[o].hide_render = True
if asset == "d5_cloud":                      # the container stack, with its vacancies
    for y in range(4):
        for z in range(3):
            for x in range(3):
                if (x * 7 + y * 13 + z * 5) % 11 not in (4, 9): put("container", ((x - 1) * 1.3, (1 - z) * .6, (y - 1.5) * .6))
    bpy.data.objects["container"].hide_render = True
if asset == "strata":                        # six index sheets lifting off the surface
    for i in range(1, 6): put("sheet", (0, -i * .62, 0)); put("sheet_frame", (0, -i * .62, 0))
if asset == "e3_server":                     # the tower, twisted as stations/ecosystem/Server.tsx does it
    z, i = .28, 0
    for kind, n, pitch in (("node", 5, .35), ("flask", 1, .92), ("fast", 7, .285)):
        for k in range(n):
            for part in ("body", "trim", "led"): put(f"{kind}_{part}", (0, 0, z + pitch / 2), math.radians(9 * i))
            put("gap", (0, 0, z + pitch)); z += pitch; i += 1
    put("crown", (0, 0, z + .02), math.radians(9 * i))
    for o in ("node_body", "node_trim", "node_led", "flask_body", "flask_trim", "flask_led", "fast_body", "fast_trim", "fast_led", "gap", "crown"): bpy.data.objects[o].hide_render = True
if asset == "e6_cloud":                      # modules on their plates, containers on the rail
    d = bpy.data.objects["data"]; m, pth = list(d["mods"]), list(d["path"])
    for i in range(0, len(m), 5):
        for part in ("module", "vents"):
            put(part, m[i:i + 3]); o = sc.collection.objects[-1]; o.scale = (m[i + 3],) * 3
    for i in range(6, len(pth) // 3 - 4, 15):
        a, b = Vector(pth[i * 3:i * 3 + 3]), Vector(pth[i * 3 + 3:i * 3 + 6]); put("cargo", a + Vector((0, 0, .2)))
        sc.collection.objects[-1].rotation_euler = (b - a).to_track_quat("Y", "Z").to_euler()
    for o in ("module", "vents", "cargo", "cables"): bpy.data.objects[o].hide_render = True
if asset == "e7_ledger":                     # bars on four steps
    for r in range(4):
        n = (13, 21, 29, 37)[r]
        for k in range(n):
            u = (k + .5) / n; a = math.radians(200) * (u - .5); R = .83 + r * .56
            h = .16 + (.5 + .5 * math.sin(u * 9 + r * 1.7)) * (.35 + .28 * r) + .12 * ((k * 7) % 5) / 5
            for part, z in (("bar", 0), ("cap", h)):
                put(part, (R * math.sin(a), R * math.cos(a), .10 + r * .13 + z), -a)
                if part == "bar": sc.collection.objects[-1].scale[2] = h
    for o in ("bar", "cap"): bpy.data.objects[o].hide_render = True
bpy.context.view_layer.update()            # copies need world matrices before framing

objs = [o for o in sc.objects if o.type == "MESH" and not o.hide_render]
if "only" in opt:
    keep = opt["only"].split(",")
    for o in objs: o.hide_render = not any(o.name.startswith(k) for k in keep)
    objs = [o for o in objs if not o.hide_render]
bb = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
lo = Vector([min(v[i] for v in bb) for i in range(3)]); hi = Vector([max(v[i] for v in bb) for i in range(3)])
ctr, rad = (lo + hi) / 2, (hi - lo).length / 2

w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True
bg = next(n for n in w.node_tree.nodes if n.type == "BACKGROUND")
bg.inputs[0].default_value = (0.012, 0.013, 0.015, 1); bg.inputs[1].default_value = 1
def area(d, size, power, col, sy=None):
    l = bpy.data.lights.new("a", "AREA"); l.energy = power * rad * rad; l.color = col
    l.shape = "RECTANGLE"; l.size = size * rad; l.size_y = (sy or size) * rad
    o = bpy.data.objects.new("a", l); sc.collection.objects.link(o)
    o.location = ctr + Vector(d) * rad
    o.rotation_euler = (ctr - o.location).to_track_quat("-Z", "Y").to_euler()
area((-1.6, -1.4, 1.9), .7, 60, (1, .88, .74), 2.4); area((2.2, -.4, .7), .35, 34, (.75, .9, 1), 2.6)
area((.2, 2.2, 1.2), 2.2, 40, (1, .93, .84), .4); area((0, -2.6, -.4), 2.4, 5, (.9, .95, 1))
me = bpy.data.meshes.new("floor"); s = rad * 8
me.from_pydata([(-s, -s, 0), (s, -s, 0), (s, s, 0), (-s, s, 0)], [], [(0, 1, 2, 3)])
fl = bpy.data.objects.new("floor", me); fl.location = (ctr.x, ctr.y, lo.z - .02 * rad); sc.collection.objects.link(fl)
m = bpy.data.materials.new("floor"); m.use_nodes = True
p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
p.inputs["Base Color"].default_value = (.018, .019, .021, 1); p.inputs["Roughness"].default_value = .28
me.materials.append(m)
if opt.get("floor") == "0": fl.hide_render = True

cam = bpy.data.cameras.new("c"); cam.lens = 62; co = bpy.data.objects.new("c", cam); sc.collection.objects.link(co)
A, E = math.radians(az), math.radians(el)
co.location = ctr + Vector((math.sin(A) * math.cos(E), -math.cos(A) * math.cos(E), math.sin(E))) * rad * 3.3 / zoom
cam.clip_end = 1000
co.rotation_euler = (ctr - co.location).to_track_quat("-Z", "Y").to_euler(); sc.camera = co

sc.render.engine = "CYCLES"
cp = bpy.context.preferences.addons["cycles"].preferences
cp.compute_device_type = "OPTIX"; cp.get_devices()
for d in cp.devices: d.use = d.type == "OPTIX"
sc.cycles.device = "GPU"; sc.cycles.samples = int(opt.get("s", 48)); sc.cycles.use_denoising = True
sc.cycles.max_bounces = 6
sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"
sc.view_settings.exposure = float(opt.get("ev", 0))
sc.render.resolution_x, sc.render.resolution_y = 1200, 800
sc.render.resolution_percentage = int(opt.get("pct", 70))
sc.render.filepath = out; sc.render.image_settings.file_format = "PNG"
bpy.ops.render.render(write_still=True)
