"""
APERTURE — hero structure. A 13 m mechanical iris the visitor flies through.

  arc_0..7    housing segments, separate so they can part on scroll (props: mid)
  blade       one iris blade, origin on its pivot; the runtime instances 16 of them
  collar      machined inner collar with 96 louvres
  signal      thin cyan ring, the "live" indicator
  dial_0..2   outer graduated ring in three unequal arcs
  well        one frame of the tunnel behind the iris (instanced by the runtime)
"""
from lib import *

R_PIVOT = 5.0


def build_blade(coll, nu=26, nv=6):
    """Cupped, tapered blade lying along the pivot circle; pivot = object origin."""
    bm = bmesh.new()
    span = math.radians(63)
    top, bot = [], []
    for i in range(nu + 1):
        t = 1 - (1 - i / nu) ** 1.35                  # denser rows towards the tip
        a = span * t - 0.06
        # full width near the pivot, drawn to a rounded point at the tip
        w = 1.62 * (1 - 0.16 * t) * math.sqrt(max(0.0, 1 - max(0.0, (t - 0.62) / 0.38) ** 2.6))
        if t < 0.10:
            w *= math.sqrt(1 - ((0.10 - t) / 0.10) ** 2 * 0.75)
        w = max(w, 0.02)
        lead = 0.16 * math.sin(math.pi * t)           # leading edge bows forward
        cup = -0.62 * t ** 1.7                         # dome towards the viewer
        rt, rb = [], []
        for j in range(nv + 1):
            v = j / nv
            r = R_PIVOT + (v - 0.5) * w - lead
            camber = -0.10 * (1 - (2 * v - 1) ** 2)
            y = cup + camber
            x, z = r * math.cos(a) - R_PIVOT, r * math.sin(a)
            th = 0.045 * (1 - 0.5 * t)
            rt.append(bm.verts.new((x, y - th, z)))
            rb.append(bm.verts.new((x, y + th, z)))
        top.append(rt)
        bot.append(rb)
    for i in range(nu):
        for j in range(nv):
            bm.faces.new((top[i][j], top[i][j + 1], top[i + 1][j + 1], top[i + 1][j]))
            bm.faces.new((bot[i][j], bot[i + 1][j], bot[i + 1][j + 1], bot[i][j + 1]))
        for j, rev in ((0, False), (nv, True)):
            q = (top[i][j], top[i + 1][j], bot[i + 1][j], bot[i][j])
            bm.faces.new(tuple(reversed(q)) if rev else q)
    for i, rev in ((0, True), (nu, False)):
        for j in range(nv):
            q = (top[i][j], top[i][j + 1], bot[i][j + 1], bot[i][j])
            bm.faces.new(tuple(reversed(q)) if rev else q)
    # milled weight-saving slot rendered as a raised spine: gives the blade a machined read
    return add(coll, "blade", bm, "TITANIUM", bevel=0.012, seg=1, angle=50, uv_scale=0.35)


def blade_ring(n=16, phi=43, tilt=5):
    """Neighbours of one blade at rest, in that blade's own space. Mirrors the pose in Hero.tsx."""
    # Blender is Z-up, the runtime Y-up: (x, y, z) -> (x, z, -y)
    c = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))
    local = Matrix.Translation((5, 0, 0)) @ Matrix.Rotation(math.radians(phi), 4, "Z") @ Matrix.Rotation(math.radians(tilt), 4, Vector((.35, 1, 0)).normalized())
    pose = [Matrix.Rotation(TAU * i / n, 4, "Z") @ local for i in range(n)]
    return [c.inverted() @ pose[0].inverted() @ m @ c for m in pose]


def build(lod=0):
    coll = begin("aperture" if lod == 0 else "aperture_lo")
    segs = 22 if lod == 0 else 10
    bev = 2 if lod == 0 else 1

    # --- housing arcs -----------------------------------------------------
    prof = [(4.62, -0.50), (5.04, -0.62), (5.04, -0.40), (5.52, -0.40), (5.52, -0.74),
            (6.16, -0.74), (6.46, -0.46), (6.46, 0.46), (6.16, 0.74), (5.50, 0.74),
            (5.36, 0.40), (4.62, 0.40)]
    gap = math.radians(0.7)
    for k in range(8):
        a0, a1 = k * TAU / 8 + gap, (k + 1) * TAU / 8 - gap
        mid = (a0 + a1) / 2
        bm = bmesh.new()
        lathe(bm, prof, a0, a1, segs)
        add(coll, f"arc_{k}", bm, "GRAPHITE" if k % 2 else "TITANIUM", bevel=0.035, seg=bev,
            props={"mid": mid})
        # cooling ribs in the channel + clamp blocks across the crown
        bm = bmesh.new()
        n = 11 if lod == 0 else 7
        for i in range(n):
            a = a0 + (a1 - a0) * (i + 0.5) / n
            box(bm, (0.40, 0.20, 0.10), (5.28 * math.cos(a), -0.47, 5.28 * math.sin(a)),
                Matrix.Rotation(-a, 3, "Y"))
        for a in (a0 + 0.10, a1 - 0.10):
            box(bm, (0.62, 0.20, 0.26), (5.84 * math.cos(a), -0.78, 5.84 * math.sin(a)),
                Matrix.Rotation(-a, 3, "Y"))
        add(coll, f"ribs_{k}", bm, "TITANIUM" if k % 2 else "GRAPHITE", bevel=0.018, seg=1,
            props={"mid": mid})
        if lod == 0:
            bm = bmesh.new()
            for a in (a0 + 0.10, a1 - 0.10):
                for r in (5.68, 6.00):
                    cyl(bm, 0.055, 0.10, (r * math.cos(a), -0.90, r * math.sin(a)), "Y", 6)
            add(coll, f"bolts_{k}", bm, "TITANIUM", bevel=0.01, seg=1, props={"mid": mid})

    # --- collar + louvres -------------------------------------------------
    bm = bmesh.new()
    lathe(bm, [(4.30, -0.56), (4.60, -0.66), (4.60, 0.42), (4.30, 0.42)], seg=128 if lod == 0 else 64)
    add(coll, "collar", bm, "GRAPHITE", bevel=0.02, seg=1)
    bm = bmesh.new()
    n = 96 if lod == 0 else 48
    for i in range(n):
        a = TAU * i / n
        box(bm, (0.20, 0.84, 0.035), (4.24 * math.cos(a), -0.08, 4.24 * math.sin(a)),
            Matrix.Rotation(-a, 3, "Y") @ Matrix.Rotation(0.5, 3, "X"))
    add(coll, "louvres", bm, "TITANIUM", smooth=False)

    bm = bmesh.new()
    lathe(bm, rect(4.615, 4.637, -0.69, -0.65), seg=160 if lod == 0 else 80)
    ob = add(coll, "signal", bm, "SIGNAL", props={"no_occlude": 1}, uv=None)
    # u = clockwise angle from twelve o'clock: the runtime uses it as the loading gauge
    uvl = ob.data.uv_layers.new(name="UVMap")
    for f in ob.data.polygons:
        ang = [((math.pi / 2 - math.atan2(ob.data.vertices[ob.data.loops[l].vertex_index].co.z,
                                          ob.data.vertices[ob.data.loops[l].vertex_index].co.x)) / TAU) % 1.0
               for l in f.loop_indices]
        if max(ang) - min(ang) > 0.5:
            ang = [x + 1 if x < 0.5 else x for x in ang]
        for l, x in zip(f.loop_indices, ang):
            uvl.data[l].uv = (x, 0)

    # --- outer dial: three unequal arcs with graduations --------------------
    for k, (a0, a1, r, y) in enumerate(((0.35, 2.55, 7.55, -0.9), (2.80, 4.05, 7.95, 0.35), (4.40, 6.35, 8.35, -0.3))):
        bm = bmesh.new()
        lathe(bm, rect(r, r + 0.16, y - 0.16, y + 0.16), a0, a1, 72 if lod == 0 else 30)
        add(coll, f"dial_{k}", bm, "TITANIUM", bevel=0.02, seg=bev)
        bm = bmesh.new()
        step = math.radians(1.5 if lod == 0 else 3)
        c = int((a1 - a0) / step)
        for i in range(1, c):
            a = a0 + step * i
            long = i % 10 == 0
            box(bm, (0.24 if long else 0.11, 0.02, 0.016),
                ((r - (0.12 if long else 0.055)) * math.cos(a), y - 0.12, (r - (0.12 if long else 0.055)) * math.sin(a)),
                Matrix.Rotation(-a, 3, "Y"))
        add(coll, f"ticks_{k}", bm, "IVORY", smooth=False)

    # --- tunnel frame -------------------------------------------------------
    bm = bmesh.new()
    s = 12
    ro = [(5.0 * math.cos(TAU * (i + .5) / s), 5.0 * math.sin(TAU * (i + .5) / s)) for i in range(s)]
    ri = [(4.35 * math.cos(TAU * (i + .5) / s), 4.35 * math.sin(TAU * (i + .5) / s)) for i in range(s)]
    for i in range(s):
        j = (i + 1) % s
        prism(bm, [ri[i], ro[i], ro[j], ri[j]], -0.22, 0.22)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    dup = {}
    for f in list(bm.faces):
        dup.setdefault(tuple(sorted(v.index for v in f.verts)), []).append(f)
    bm.verts.index_update()
    dup = {}
    for f in list(bm.faces):
        dup.setdefault(tuple(sorted(v.index for v in f.verts)), []).append(f)
    bmesh.ops.delete(bm, geom=[f for g in dup.values() if len(g) > 1 for f in g], context="FACES_ONLY")
    add(coll, "well", bm, "GRAPHITE", loc=(0, 3.0, 0), bevel=0.03, seg=1)
    bm = bmesh.new()
    for i in range(s):
        a = TAU * i / s
        if i % 3 == 0:
            box(bm, (0.03, 0.05, 1.5), (4.30 * math.cos(a), 3.0, 4.30 * math.sin(a)), Matrix.Rotation(-a, 3, "Y"))
    add(coll, "well_lamp", bm, "LAMP", smooth=False, props={"no_occlude": 1})

    build_blade(coll, *((44, 12) if lod == 0 else (14, 3)))
    # The blade is instanced at run time, so it is shaded by its neighbours in the ring, not by
    # the parts that happen to share its origin here.
    coll.objects["blade"]["no_occlude"] = 1
    return finish(coll, ao=dict(dist=1.4, rays=24 if lod == 0 else 16, strength=0.95, posed={"blade": blade_ring()}))


result = [build(0), build(1)]
