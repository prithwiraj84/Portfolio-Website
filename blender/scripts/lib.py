"""
Shared production library for the portfolio's Blender assets.

Every asset script builds real, named geometry into its own collection, then calls
`finish()` which: applies bevels, box-projects UVs, bakes ray-traced ambient
occlusion into a vertex colour layer ("AO"), writes a .blend source and exports GLB.

Conventions
-----------
* Units are metres. Blender is Z-up; the GLB is Y-up. Front of an asset faces -Y
  in Blender, which becomes +Z (towards the viewer) in three.js.
* Material names are a contract with the web runtime (src/components/three/materials.ts):
    TITANIUM  brushed bright metal        GRAPHITE  dark machined metal
    OBSIDIAN  polished near-black         IVORY     warm ceramic
    GLASS     translucent                 SIGNAL    emissive cyan (data / live state)
    LAMP      emissive warm light         FLOW      metal conduit, UV.x runs along the path
  Used by the toolkit exhibition only (src/components/three/stations/ecosystem):
    ALU       polished aluminium          CERAMIC   gloss black ceramic
    ANODIZED  bronze-grey anodised metal  SMOKE     smoked glass    CRYSTAL  faceted crystal
* FLOW meshes keep authored UVs: u = 0..1 along the conduit, v = random phase.
"""
import math
import os
import random

import bmesh
import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

ROOT = r"E:\Updated Portfolio"
OUT_RAW = os.path.join(ROOT, "blender", "export")
OUT_SRC = os.path.join(ROOT, "blender", "source")
OUT_DATA = os.path.join(ROOT, "public", "models")
FONTS = os.path.join(ROOT, "blender", "fonts")
DATA = os.path.join(ROOT, "blender", "data")
for _p in (OUT_RAW, OUT_SRC, OUT_DATA):
    os.makedirs(_p, exist_ok=True)

TAU = math.tau

# name: (base colour, metallic, roughness, emission, strength, transmission)
MATERIALS = {
    "TITANIUM": ((0.52, 0.53, 0.54), 1.0, 0.30, None, 0, 0),
    "GRAPHITE": ((0.075, 0.078, 0.083), 1.0, 0.42, None, 0, 0),
    "OBSIDIAN": ((0.012, 0.013, 0.015), 0.0, 0.16, None, 0, 0),
    "IVORY": ((0.80, 0.74, 0.64), 0.0, 0.48, None, 0, 0),
    "GLASS": ((0.75, 0.88, 0.92), 0.0, 0.06, None, 0, 0.92),
    "SIGNAL": ((0.02, 0.10, 0.12), 0.0, 0.4, (0.18, 0.80, 0.95), 6.0, 0),
    "LAMP": ((0.10, 0.09, 0.08), 0.0, 0.4, (1.0, 0.86, 0.68), 8.0, 0),
    "FLOW": ((0.30, 0.31, 0.33), 1.0, 0.34, None, 0, 0),
    # Toolkit exhibition only
    "ALU": ((0.80, 0.81, 0.82), 1.0, 0.14, None, 0, 0),
    "CERAMIC": ((0.010, 0.010, 0.012), 0.0, 0.10, None, 0, 0),
    "ANODIZED": ((0.16, 0.145, 0.125), 1.0, 0.36, None, 0, 0),
    "SMOKE": ((0.30, 0.34, 0.37), 0.0, 0.08, None, 0, 0.85),
    "CRYSTAL": ((0.80, 0.92, 0.95), 0.0, 0.03, None, 0, 0.95),
}


def material(name):
    m = bpy.data.materials.get(name)
    if m:
        return m
    col, metal, rough, emit, power, trans = MATERIALS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (*col, 1)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    if emit:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = power
    if trans:
        b.inputs["Transmission Weight"].default_value = trans
    return m


# ------------------------------------------------------------------ scene
def begin(name):
    """Start an asset: a clean collection with the asset's name."""
    old = bpy.data.collections.get(name)
    if old:
        for o in list(old.all_objects):
            bpy.data.objects.remove(o, do_unlink=True)
        for c in list(old.children_recursive):
            bpy.data.collections.remove(c)
        bpy.data.collections.remove(old)
    coll = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(coll)
    random.seed(sum(map(ord, name)))
    return coll


def add(coll, name, bm, mat, loc=None, bevel=0.0, seg=2, angle=30.0, uv="box",
        uv_scale=0.25, smooth=True, parent=None, recalc=True, props=None):
    """Turn a bmesh into a finished object. `bevel` in metres."""
    if recalc:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel > 0:
        lim = math.radians(angle)
        edges = [e for e in bm.edges
                 if len(e.link_faces) == 2 and e.calc_face_angle(0) > lim]
        bmesh.ops.bevel(bm, geom=edges, offset=bevel, offset_type="OFFSET",
                        segments=seg, profile=0.5, affect="EDGES",
                        clamp_overlap=True, harden_normals=False)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(material(mat))
    if smooth:
        shade(me, 40.0)
    if uv == "box":
        box_uv(me, uv_scale)
    ob = bpy.data.objects.new(name, me)
    if loc is not None:
        ob.location = loc
    if parent is not None:
        ob.parent = parent
    for k, v in (props or {}).items():
        ob[k] = v
    coll.objects.link(ob)
    if smooth and bevel > 0:
        w = ob.modifiers.new("WN", "WEIGHTED_NORMAL")
        w.keep_sharp = True
        w.weight = 80
    return ob


def empty(coll, name, loc=(0, 0, 0), rot=(0, 0, 0), parent=None):
    o = bpy.data.objects.new(name, None)
    o.location = loc
    o.rotation_euler = rot
    o.parent = parent
    coll.objects.link(o)
    return o


def shade(me, deg):
    bm = bmesh.new()
    bm.from_mesh(me)
    lim = math.radians(deg)
    for f in bm.faces:
        f.smooth = True
    for e in bm.edges:
        if len(e.link_faces) == 2:
            e.smooth = e.calc_face_angle(0) < lim
    bm.to_mesh(me)
    bm.free()


def box_uv(me, scale):
    layer = me.uv_layers.new(name="UVMap")
    vs, ls = me.vertices, me.loops
    for p in me.polygons:
        n = p.normal
        ax = max(range(3), key=lambda i: abs(n[i]))
        a, b = [(1, 2), (0, 2), (0, 1)][ax]
        for li in p.loop_indices:
            c = vs[ls[li].vertex_index].co
            layer.data[li].uv = (c[a] * scale, c[b] * scale)


# ------------------------------------------------------------ primitives
def box(bm, size, loc=(0, 0, 0), rot=None):
    m = Matrix.Translation(loc)
    if rot is not None:
        m = m @ rot.to_4x4()
    m = m @ Matrix.Diagonal((*size, 1))
    return bmesh.ops.create_cube(bm, size=1, matrix=m)["verts"]


def cyl(bm, r, h, loc=(0, 0, 0), axis="Z", seg=24, r2=None):
    rot = {"Z": Matrix(), "Y": Matrix.Rotation(math.pi / 2, 4, "X"),
           "X": Matrix.Rotation(math.pi / 2, 4, "Y")}[axis]
    return bmesh.ops.create_cone(
        bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2,
        depth=h, matrix=Matrix.Translation(loc) @ rot)["verts"]


def ico(bm, r, loc=(0, 0, 0), sub=2):
    return bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r,
                                      matrix=Matrix.Translation(loc))["verts"]


def lathe(bm, profile, a0=0.0, a1=TAU, seg=64, axis="Y"):
    """Sweep a closed (radius, depth) profile around `axis`. Full or partial."""
    full = abs((a1 - a0) - TAU) < 1e-6
    n = seg if full else seg + 1
    rings = []
    for i in range(n):
        a = a0 + (a1 - a0) * i / seg
        c, s = math.cos(a), math.sin(a)
        if axis == "Y":
            rings.append([bm.verts.new((r * c, d, r * s)) for r, d in profile])
        else:
            rings.append([bm.verts.new((r * c, r * s, d)) for r, d in profile])
    m = len(profile)
    for i in range(seg):
        A, B = rings[i], rings[(i + 1) % n]
        for j in range(m):
            k = (j + 1) % m
            bm.faces.new((A[j], A[k], B[k], B[j]))
    if not full:
        bm.faces.new(rings[0])
        bm.faces.new(list(reversed(rings[-1])))
    return rings


def rect(r0, r1, d0, d1):
    return [(r0, d0), (r1, d0), (r1, d1), (r0, d1)]


def prism(bm, pts, d0, d1, plane="XZ"):
    """Extrude a 2D polygon between two depths."""
    def v(p, d):
        return (p[0], d, p[1]) if plane == "XZ" else (p[0], p[1], d)
    A = [bm.verts.new(v(p, d0)) for p in pts]
    B = [bm.verts.new(v(p, d1)) for p in pts]
    n = len(pts)
    bm.faces.new(A)
    bm.faces.new(list(reversed(B)))
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((A[j], A[i], B[i], B[j]))


def tube(bm, pts, r, sides=6, uv_layer=None, phase=0.0, cap=True):
    """Round tube along a polyline using parallel-transport frames.
    With `uv_layer`, u runs 0..1 along the length and v stores `phase`."""
    pts = [Vector(p) for p in pts]
    n = len(pts)
    seglen = [0.0]
    for i in range(1, n):
        seglen.append(seglen[-1] + (pts[i] - pts[i - 1]).length)
    total = seglen[-1] or 1.0
    t0 = (pts[1] - pts[0]).normalized()
    ref = Vector((0, 0, 1)) if abs(t0.z) < 0.9 else Vector((1, 0, 0))
    nrm = t0.cross(ref).normalized()
    rings = []
    for i in range(n):
        if i == 0:
            t = t0
        elif i == n - 1:
            t = (pts[i] - pts[i - 1]).normalized()
        else:
            t = (pts[i + 1] - pts[i - 1]).normalized()
        nrm = (nrm - t * nrm.dot(t)).normalized()
        bi = t.cross(nrm)
        rr = r(seglen[i] / total) if callable(r) else r
        rings.append([bm.verts.new(pts[i] + (nrm * math.cos(TAU * k / sides) +
                                             bi * math.sin(TAU * k / sides)) * rr)
                      for k in range(sides)])
    for i in range(n - 1):
        for k in range(sides):
            l = (k + 1) % sides
            f = bm.faces.new((rings[i][k], rings[i][l], rings[i + 1][l], rings[i + 1][k]))
            f.smooth = True
            if uv_layer is not None:
                us = (seglen[i], seglen[i], seglen[i + 1], seglen[i + 1])
                for lp, u in zip(f.loops, us):
                    lp[uv_layer].uv = (u / total, phase)
    if cap:
        for ring, rev, u in ((rings[0], True, 0), (rings[-1], False, 1)):
            f = bm.faces.new(list(reversed(ring)) if rev else ring)
            if uv_layer is not None:
                for lp in f.loops:
                    lp[uv_layer].uv = (u, phase)


def bezier(a, b, c, d, n=16):
    a, b, c, d = map(Vector, (a, b, c, d))
    out = []
    for i in range(n + 1):
        t = i / n
        s = 1 - t
        out.append(a * s ** 3 + b * 3 * s * s * t + c * 3 * s * t * t + d * t ** 3)
    return out


def rounded_path(pts, radius, n=5):
    """Polyline with filleted corners — cable and pipe routing."""
    pts = [Vector(p) for p in pts]
    out = [pts[0]]
    for i in range(1, len(pts) - 1):
        p, q, r = pts[i - 1], pts[i], pts[i + 1]
        d1, d2 = (p - q), (r - q)
        k = min(radius, d1.length / 2, d2.length / 2)
        s, e = q + d1.normalized() * k, q + d2.normalized() * k
        for j in range(n + 1):
            t = j / n
            out.append(s * (1 - t) ** 2 + q * 2 * t * (1 - t) + e * t * t)
    out.append(pts[-1])
    return out


def text_mesh(string, font, size, depth, bevel=0.0, align="LEFT", res=8, bres=2):
    """Extruded type as a mesh standing upright (reads from -Y)."""
    cu = bpy.data.curves.new("txt", "FONT")
    cu.body = string
    cu.font = bpy.data.fonts.load(os.path.join(FONTS, font), check_existing=True)
    cu.size = size
    cu.extrude = depth / 2
    cu.bevel_depth = bevel
    cu.bevel_resolution = bres
    cu.align_x = align
    cu.resolution_u = res
    ob = bpy.data.objects.new("txt", cu)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    bpy.data.objects.remove(ob, do_unlink=True)
    bpy.data.curves.remove(cu)
    bm = bmesh.new()
    bm.from_mesh(me)
    bpy.data.meshes.remove(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bmesh.ops.transform(bm, matrix=Matrix.Rotation(math.pi / 2, 4, "X"), verts=bm.verts)
    return bm


def soften(ob):
    """Weighted normals for parts whose bevels came with the mesh (type, lathed parts)."""
    w = ob.modifiers.new("WN", "WEIGHTED_NORMAL")
    w.keep_sharp = True
    w.weight = 80
    return ob


def rrect(w, h, r, n=5, cx=0.0, cz=0.0):
    """Rounded rectangle, counter-clockwise."""
    out = []
    for qx, qz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n)
            out.append((cx + qx * (w / 2 - r) + r * math.cos(a), cz + qz * (h / 2 - r) + r * math.sin(a)))
    return out


def frame(bm, w, h, r, t, d0, d1, n=5, cx=0.0, cz=0.0):
    """Rounded rectangular frame in the XZ plane, `t` thick, between two depths."""
    O, I = rrect(w, h, r, n, cx, cz), rrect(w - 2 * t, h - 2 * t, max(r - t, 0.004), n, cx, cz)
    V = [[bm.verts.new((x, d, z)) for x, z in p] for p, d in ((O, d0), (I, d0), (I, d1), (O, d1))]
    m = len(O)
    for i in range(m):
        j = (i + 1) % m
        for k in range(4):
            a, b = V[k], V[(k + 1) % 4]
            bm.faces.new((a[i], a[j], b[j], b[i]))


def strut(bm, a, b, r, uv, u0, u1, phase, sides=3):
    """Straight string whose u runs u0..u1, so light can travel across many strings in step."""
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    x = d.orthogonal().normalized()
    y = d.cross(x)
    A, B = ([bm.verts.new(p + (x * math.cos(TAU * k / sides) + y * math.sin(TAU * k / sides)) * r) for k in range(sides)] for p in (a, b))
    for k in range(sides):
        l = (k + 1) % sides
        f = bm.faces.new((A[k], A[l], B[l], B[k]))
        f.smooth = True
        for lp, u in zip(f.loops, (u0, u0, u1, u1)):
            lp[uv].uv = (u, phase)


# --------------------------------------------------------------- AO bake
def _hemisphere(n):
    """Cosine-weighted Fibonacci directions around +Z."""
    out = []
    for i in range(n):
        u = (i + 0.5) / n
        r, a = math.sqrt(u), i * math.pi * (3 - math.sqrt(5))
        out.append(Vector((r * math.cos(a), r * math.sin(a), math.sqrt(1 - u))))
    return out


def bake_ao(objs, dist=2.0, rays=24, floor=None, strength=1.0, isolate=False, posed=None):
    """Ray-traced ambient occlusion → per-vertex colour attribute 'AO'.
    isolate=True occludes each part only by itself (for parts that come apart).
    posed={name: [matrix, ...]} occludes a part that is instanced at run time by copies of itself."""
    dg = bpy.context.evaluated_depsgraph_get()
    dirs = _hemisphere(rays)

    def soup(items):
        vs, fs = [], []
        for o in items:
            off, mw = len(vs), o.matrix_world
            vs += [mw @ v.co for v in o.data.vertices]
            fs += [[off + i for i in p.vertices] for p in o.data.polygons]
        if floor is not None:
            off, s = len(vs), 60
            vs += [Vector((-s, -s, floor)), Vector((s, -s, floor)),
                   Vector((s, s, floor)), Vector((-s, s, floor))]
            fs.append([off, off + 1, off + 2, off + 3])
        return BVHTree.FromPolygons(vs, fs)

    def ring(o, mats):
        vs, fs = [], []
        for m in mats:
            off = len(vs)
            vs += [m @ v.co for v in o.data.vertices]
            fs += [[off + i for i in p.vertices] for p in o.data.polygons]
        return BVHTree.FromPolygons(vs, fs)

    dg.update()
    shared = None if isolate else soup([o for o in objs if not o.get("no_occlude")])
    done = {}
    for o in objs:
        me = o.data
        if me.name in done:
            continue
        done[me.name] = True
        copies = (posed or {}).get(o.name)
        tree = ring(o, copies) if copies else soup([o]) if isolate else shared
        mw = o.matrix_world
        rot = mw.to_3x3()
        layer = me.color_attributes.get("AO") or me.color_attributes.new("AO", "BYTE_COLOR", "POINT")
        for v in me.vertices:
            n = (rot @ v.normal).normalized()
            p = mw @ v.co + n * 0.004
            q = Vector((0, 0, 1)).rotation_difference(n)
            occ = 0.0
            for d in dirs:
                hit = tree.ray_cast(p, q @ d, dist)
                if hit[0] is not None:
                    occ += 1.0 - (hit[3] / dist) ** 0.7
            a = max(0.0, 1.0 - strength * occ / rays)
            layer.data[v.index].color = (a, a, a, 1)
        me.color_attributes.active_color = layer
        me.color_attributes.render_color_index = me.color_attributes.find("AO")


# ----------------------------------------------------------------- output
def tri_count(objs):
    return sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in objs if o.type == "MESH")


def finish(coll, ao=None, filename=None):
    """Bake, save the .blend source library, export the raw GLB."""
    name = filename or coll.name
    objs = [o for o in coll.all_objects if o.type == "MESH"]
    bpy.context.view_layer.update()
    if ao is not None:
        bake_ao(objs, **ao)
    bpy.data.libraries.write(os.path.join(OUT_SRC, name + ".blend"), {coll}, compress=True)
    for o in bpy.context.view_layer.objects:
        o.select_set(False)
    for o in coll.all_objects:
        o.select_set(True)
    path = os.path.join(OUT_RAW, name + ".glb")
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", use_selection=True, export_apply=True,
        export_yup=True, export_texcoords=True, export_normals=True,
        export_materials="EXPORT", export_vertex_color="ACTIVE",
        export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True,
        export_animations=False, export_extras=True, export_morph=False)
    bb = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
    dims = [round(max(v[i] for v in bb) - min(v[i] for v in bb), 2) for i in range(3)]
    info = {"asset": name, "objects": len(objs), "tris": tri_count(objs), "dims": dims,
            "kb": round(os.path.getsize(path) / 1024)}
    # Namespace what stays in the session so assets can reuse short node names.
    for o in coll.all_objects:
        if o.data:
            o.data.name = f"{coll.name}.{o.name}"
        o.name = f"{coll.name}.{o.name}"
    return info
