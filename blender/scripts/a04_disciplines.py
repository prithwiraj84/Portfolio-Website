"""
DISCIPLINES — six kinetic sculptures, one per engineering capability. Every moving
part is a separate node; the runtime drives them from scroll progress.

  d1_ai        geodesic cortex: open lattice > ceramic shards > glass > core
  d2_stack     five product layers on guide rods; explodes along Z
  d3_backend   concentric tumblers whose gates align to let a request through
  d4_database  platter stack with an index arm and one lit sector
  d5_cloud     container lattice in a deployment frame
  d6_agents    orrery: one director, six agents on geared orbits
"""
from lib import *


def dual(sub, r):
    """Goldberg dual of an icosphere: hex/pent lattice as (verts, edges)."""
    bm = bmesh.new()
    ico(bm, 1.0, sub=sub)
    bm.faces.ensure_lookup_table()
    v = [f.calc_center_median().normalized() * r for f in bm.faces]
    e = [(a.link_faces[0].index, a.link_faces[1].index) for a in bm.edges]
    cells = [[f.index for f in vv.link_faces] for vv in bm.verts]
    nrm = [vv.co.normalized() for vv in bm.verts]
    bm.free()
    return v, e, cells, nrm


def d1():
    c = begin("d1_ai")
    v, e, _, _ = dual(3, 1.75)
    cut = Vector((0.55, -0.75, 0.45)).normalized()          # window into the interior
    keep = lambda p: p.normalized().dot(cut) < 0.66
    bm = bmesh.new()
    for a, b in e:
        if keep(v[a]) and keep(v[b]):
            d = v[b] - v[a]
            m = (v[a] + v[b]) / 2
            q = d.to_track_quat("X", "Z").to_matrix()
            n = m.normalized()
            x = d.normalized()
            y = n.cross(x).normalized()
            q = Matrix((x, y, n)).transposed()
            box(bm, (d.length + 0.02, 0.028, 0.075), m, q)
    add(c, "lattice", bm, "TITANIUM", smooth=False)
    v, _, cells, nrm = dual(2, 1.0)
    bm = bmesh.new()
    rnd = random.Random(4)
    for idx, n in zip(cells, nrm):
        if n.dot(cut) > 0.35 or rnd.random() < 0.22:
            continue
        ctr = sum((v[i] for i in idx), Vector()) / len(idx)
        t = n.orthogonal().normalized()
        s = n.cross(t)
        idx = sorted(idx, key=lambda i: math.atan2((v[i] - ctr).dot(s), (v[i] - ctr).dot(t)))
        lift = 1.18 + rnd.random() * 0.12
        a = [bm.verts.new((ctr + (v[i] - ctr) * 0.86) * lift) for i in idx]
        b = [bm.verts.new((ctr + (v[i] - ctr) * 0.86) * (lift + 0.07)) for i in idx]
        bm.faces.new(a)
        bm.faces.new(list(reversed(b)))
        for i in range(len(idx)):
            j = (i + 1) % len(idx)
            bm.faces.new((a[j], a[i], b[i], b[j]))
    add(c, "shards", bm, "IVORY", bevel=0.012, seg=1)
    bm = bmesh.new(); ico(bm, 0.80, sub=4)
    add(c, "orb", bm, "GLASS", props={"no_occlude": 1})
    v, e, _, _ = dual(2, 0.52)
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    rnd = random.Random(2)
    for a, b in e:
        tube(bm, [v[a], v[b]], 0.012, 4, uv, rnd.random(), cap=False)
    add(c, "synapse", bm, "FLOW", uv=None, recalc=False)
    bm = bmesh.new(); ico(bm, 0.20, sub=3)
    add(c, "core", bm, "SIGNAL")
    return finish(c, ao=dict(dist=0.8, rays=20))


def d2():
    c = begin("d2_stack")
    W, D = 3.5, 2.3

    def plate(name, z, h, mat, holes=(), bevel=0.03):
        """Slab with rectangular windows, built as grid cells."""
        xs = sorted({-W / 2, W / 2, *[q for x0, x1, _, _ in holes for q in (x0, x1)]})
        ys = sorted({-D / 2, D / 2, *[q for _, _, y0, y1 in holes for q in (y0, y1)]})
        bm = bmesh.new()
        cells = {}
        for i in range(len(xs) - 1):
            for j in range(len(ys) - 1):
                cx, cy = (xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2
                cells[i, j] = not any(a < cx < b and p < cy < q for a, b, p, q in holes)
        V = {}
        def vert(i, j, k):
            return V.setdefault((i, j, k), bm.verts.new((xs[i], ys[j], (-h / 2, h / 2)[k]))) if (i, j, k) not in V else V[i, j, k]
        for (i, j), on in cells.items():
            if not on:
                continue
            bm.faces.new((vert(i, j, 0), vert(i, j + 1, 0), vert(i + 1, j + 1, 0), vert(i + 1, j, 0)))
            bm.faces.new((vert(i, j, 1), vert(i + 1, j, 1), vert(i + 1, j + 1, 1), vert(i, j + 1, 1)))
            for di, dj, a, b in ((-1, 0, (i, j + 1), (i, j)), (1, 0, (i + 1, j), (i + 1, j + 1)),
                                 (0, -1, (i, j), (i + 1, j)), (0, 1, (i + 1, j + 1), (i, j + 1))):
                if not cells.get((i + di, j + dj)):
                    bm.faces.new((vert(*a, 0), vert(*b, 0), vert(*b, 1), vert(*a, 1)))
        bmesh.ops.dissolve_limit(bm, angle_limit=0.01, verts=bm.verts, edges=bm.edges)
        return add(c, name, bm, mat, loc=(0, 0, z), bevel=bevel, seg=2)

    zs = [1.1, 0.55, 0.0, -0.55, -1.1]
    # 1 interface: a layout made physical (nav, hero, sidebar, cards)
    p = plate("layer_0", zs[0], 0.09, "IVORY",
              [(-1.55, 1.55, 0.78, 1.0), (-1.55, -0.75, -0.95, 0.62), (-0.55, 1.55, -0.1, 0.62),
               (-0.55, 0.38, -0.95, -0.28), (0.58, 1.55, -0.95, -0.28)])
    bm = bmesh.new()
    for x0, x1, y0, y1 in [(-1.5, -0.8, -0.9, 0.57), (-0.5, 1.5, -0.05, 0.57), (-0.5, 0.33, -0.9, -0.33)]:
        box(bm, (x1 - x0, y1 - y0, 0.03), ((x0 + x1) / 2, (y0 + y1) / 2, 0))
    add(c, "glass_0", bm, "GLASS", parent=p, props={"no_occlude": 1})
    bm = bmesh.new(); box(bm, (0.42, 0.12, 0.05), (-1.28, 0.89, 0))
    add(c, "cta_0", bm, "SIGNAL", parent=p)
    # 2 components: a field of keyed blocks
    p = plate("layer_1", zs[1], 0.10, "TITANIUM")
    bm = bmesh.new()
    rnd = random.Random(8)
    for i in range(9):
        for j in range(6):
            if rnd.random() < 0.72:
                box(bm, (0.26, 0.24, 0.05 + 0.12 * rnd.random()), (-1.4 + i * 0.35, -0.88 + j * 0.35, 0.09))
    add(c, "blocks_1", bm, "GRAPHITE", bevel=0.012, seg=1, parent=p)
    # 3 services: comb of rails with live requests running through
    p = plate("layer_2", zs[2], 0.10, "GRAPHITE")
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    for j in range(7):
        y = -0.9 + j * 0.3
        tube(bm, [(-1.6, y, 0.10), (1.6, y, 0.10)], 0.045, 8, uv, (j * 0.37) % 1)
    add(c, "rails_2", bm, "FLOW", uv=None, recalc=False, parent=p)
    # 4 data: recessed platters
    p = plate("layer_3", zs[3], 0.10, "TITANIUM")
    bm = bmesh.new()
    for x in (-1.1, 0, 1.1):
        for k in range(3):
            cyl(bm, 0.44 - 0.03 * k, 0.05, (x, 0, 0.09 + k * 0.07), seg=40)
    add(c, "platters_3", bm, "GRAPHITE", bevel=0.01, seg=1, parent=p)
    # 5 infrastructure: finned heat-sink base
    p = plate("layer_4", zs[4], 0.18, "GRAPHITE")
    bm = bmesh.new()
    for i in range(23):
        box(bm, (0.05, D - 0.2, 0.26), (-1.6 + i * 0.1455, 0, -0.2))
    add(c, "fins_4", bm, "TITANIUM", smooth=False, parent=p)
    bm = bmesh.new()
    for x in (-1, 1):
        for y in (-1, 1):
            cyl(bm, 0.035, 5.4, (x * (W / 2 - 0.09), y * (D / 2 - 0.09), 0), seg=12)
    add(c, "rods", bm, "TITANIUM", bevel=0.01, seg=1, props={"no_occlude": 1})
    return finish(c, ao=dict(dist=0.5, rays=20))


def d3():
    c = begin("d3_backend")
    for k, (r0, r1, d) in enumerate(((0.62, 0.92, 0.95), (1.0, 1.32, 0.75), (1.40, 1.74, 0.55), (1.82, 2.20, 0.38))):
        g = 0.20 / r1 * 1.15                               # constant-width gate
        bm = bmesh.new()
        prof = [(r0, -d / 2), (r1 - 0.09, -d / 2), (r1 - 0.09, -d / 2 + 0.09), (r1, -d / 2 + 0.09),
                (r1, d / 2), (r0, d / 2)]
        lathe(bm, prof, math.pi / 2 + g, math.pi / 2 + TAU - g, 72)
        o = add(c, f"tumbler_{k}", bm, "TITANIUM" if k % 2 == 0 else "GRAPHITE", bevel=0.018, seg=2)
        bm = bmesh.new()
        n = 24 + k * 12
        for i in range(n):
            a = math.pi / 2 + g * 1.7 + (TAU - g * 3.4) * i / (n - 1)
            box(bm, (0.09, 0.05, 0.022), ((r0 + 0.12) * math.cos(a), -d / 2 - 0.012, (r0 + 0.12) * math.sin(a)),
                Matrix.Rotation(-a, 3, "Y"))
        add(c, f"marks_{k}", bm, "IVORY" if k % 2 else "GRAPHITE", smooth=False, parent=o)
    bm = bmesh.new()
    cyl(bm, 0.50, 1.15, axis="Y", seg=48); cyl(bm, 0.30, 1.28, axis="Y", seg=48)
    add(c, "hub", bm, "GRAPHITE", bevel=0.03, seg=2)
    bm = bmesh.new(); cyl(bm, 0.12, 0.05, (0, -0.66, 0), "Y", 32)
    add(c, "status", bm, "SIGNAL")
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    tube(bm, [(0, 0, 3.3), (0, 0, 1.9), (0, 0, 1.0), (0, 0, 0.52)], 0.055, 10, uv, 0.0)
    add(c, "request", bm, "FLOW", uv=None, recalc=False, props={"no_occlude": 1})
    return finish(c, ao=dict(dist=0.6, rays=24))


def d4():
    c = begin("d4_database")
    for k in range(7):
        bm = bmesh.new()
        gap = 0.0 if k in (0, 6) else math.radians(52)
        prof = [(0.34, -0.09), (1.50, -0.09), (1.56, -0.03), (1.56, 0.03), (1.50, 0.09)]
        for r in (1.36, 1.22, 1.08, 0.94, 0.80, 0.66):      # recorded tracks
            prof += [(r, 0.09), (r - 0.02, 0.066), (r - 0.05, 0.066), (r - 0.07, 0.09)]
        prof += [(0.34, 0.09)]
        lathe(bm, prof, gap / 2, TAU - gap / 2 if gap else TAU, 80, axis="Z")
        add(c, f"platter_{k}", bm, ("TITANIUM", "GRAPHITE")[k % 2], loc=(0, 0, (k - 3) * 0.36), bevel=0, props={"no_occlude": 0})
    bm = bmesh.new()
    lathe(bm, rect(0.50, 1.50, 0.095, 0.115), 0.62, 1.30, 24, axis="Z")
    add(c, "sector", bm, "SIGNAL", parent=c.objects["platter_4"])
    bm = bmesh.new()
    cyl(bm, 0.30, 3.0, seg=40); cyl(bm, 0.42, 0.16, (0, 0, 1.45), seg=40); cyl(bm, 0.42, 0.16, (0, 0, -1.45), seg=40)
    add(c, "spindle", bm, "GRAPHITE", bevel=0.025, seg=2)
    piv = empty(c, "arm", loc=(2.05, -0.35, 0))
    bm = bmesh.new()
    cyl(bm, 0.11, 2.9, seg=20)
    for k in range(6):
        z = (k - 2.5) * 0.36
        prism(bm, [(-1.35, -0.03), (0, -0.10), (0.14, 0), (0, 0.10), (-1.35, 0.03)], z - 0.02, z + 0.02, "XY")
    add(c, "heads", bm, "TITANIUM", bevel=0.008, seg=1, parent=piv)
    return finish(c, ao=dict(dist=0.6, rays=20))


def d5():
    c = begin("d5_cloud")
    bm = bmesh.new()                                         # corrugated container
    L, H, Dp = 1.12, 0.50, 0.50
    box(bm, (L - 0.05, Dp - 0.05, H - 0.05))
    for sx in (-1, 1):
        for sy in (-1, 1):
            box(bm, (0.05, 0.05, H), (sx * (L / 2 - 0.025), sy * (Dp / 2 - 0.025), 0))
    for sz in (-1, 1):
        for sy in (-1, 1):
            box(bm, (L, 0.05, 0.05), (0, sy * (Dp / 2 - 0.025), sz * (H / 2 - 0.025)))
    for i in range(9):
        for sy in (-1, 1):
            box(bm, (0.05, 0.022, H - 0.1), (-0.44 + i * 0.11, sy * (Dp / 2 - 0.02), 0))
    add(c, "container", bm, "TITANIUM", loc=(0, 0, 6), smooth=False)
    F = (3.9, 1.9, 2.5)
    bm = bmesh.new()
    t = 0.07
    for sy in (-1, 1):
        for sz in (-1, 0, 1):
            box(bm, (F[0], t, t), (0, sy * F[1] / 2, sz * F[2] / 2))
        for i in range(4):
            box(bm, (t, t, F[2]), (-F[0] / 2 + i * F[0] / 3, sy * F[1] / 2, 0))
    for sz in (-1, 0, 1):
        for i in range(4):
            box(bm, (t, F[1], t), (-F[0] / 2 + i * F[0] / 3, 0, sz * F[2] / 2))
    add(c, "frame", bm, "GRAPHITE", bevel=0.01, seg=1)
    bm = bmesh.new()                                         # gantry that places containers
    box(bm, (0.16, F[1] + 0.5, 0.16), (0, 0, 0))
    for sy in (-1, 1):
        box(bm, (0.30, 0.12, 0.24), (0, sy * (F[1] / 2 + 0.15), -0.12))
    box(bm, (0.5, 0.34, 0.10), (0, 0, -0.14))
    add(c, "gantry", bm, "IVORY", loc=(0, 0, F[2] / 2 + 0.42), bevel=0.012, seg=1)
    bm = bmesh.new(); box(bm, (0.30, 0.02, 0.03), (0, -0.18, -0.14))
    add(c, "gantry_led", bm, "SIGNAL", parent=c.objects["gantry"])
    return finish(c, ao=dict(dist=0.4, rays=20, isolate=True))


def d6():
    c = begin("d6_agents")
    bm = bmesh.new(); ico(bm, 0.62, sub=1)
    add(c, "director", bm, "TITANIUM", bevel=0.03, seg=2, angle=10)
    bm = bmesh.new(); lathe(bm, rect(0.72, 0.76, -0.02, 0.02), seg=80, axis="Z")
    add(c, "halo", bm, "SIGNAL")
    shapes = ["box", "cyl", "octa", "ring", "tri", "stack"]
    for k in range(6):
        r = 1.15 + 0.27 * k
        orb = empty(c, f"orbit_{k}", rot=(math.radians(-14 + 9 * ((k * 2) % 5)), math.radians(12 - 8 * (k % 4)), 0))
        bm = bmesh.new(); lathe(bm, rect(r - 0.012, r + 0.012, -0.012, 0.012), seg=110, axis="Z")
        add(c, f"track_{k}", bm, "TITANIUM", parent=orb)
        rot = empty(c, f"agent_{k}", rot=(0, 0, k * 2.4), parent=orb)
        bm = bmesh.new()
        s, L = shapes[k], (r, 0, 0)
        if s == "box":
            box(bm, (0.24,) * 3, L)
        elif s == "cyl":
            cyl(bm, 0.13, 0.26, L, seg=28)
        elif s == "octa":
            bmesh.ops.create_cone(bm, cap_ends=False, segments=4, radius1=0.19, radius2=0, depth=0.19, matrix=Matrix.Translation((r, 0, 0.095)))
            bmesh.ops.create_cone(bm, cap_ends=False, segments=4, radius1=0, radius2=0.19, depth=0.19, matrix=Matrix.Translation((r, 0, -0.095)))
            bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
        elif s == "ring":
            for rr in lathe(bm, rect(0.10, 0.18, -0.07, 0.07), seg=36, axis="Z"):
                for v in rr:
                    v.co += Vector(L)
        elif s == "tri":
            cyl(bm, 0.18, 0.20, L, seg=3)
        else:
            for i in range(3):
                box(bm, (0.26, 0.26, 0.055), (r, 0, -0.09 + i * 0.09))
        add(c, f"body_{k}", bm, "IVORY" if k in (1, 4) else ("GRAPHITE" if k == 3 else "TITANIUM"), bevel=0.012, seg=2, parent=rot)
        bm = bmesh.new()
        uv = bm.loops.layers.uv.new("UVMap")
        tube(bm, [(0.60, 0, 0), (r * 0.6 + 0.2, 0, 0), (r - 0.12, 0, 0)], 0.011, 6, uv, k / 6)
        add(c, f"link_{k}", bm, "FLOW", uv=None, recalc=False, parent=rot)
    return finish(c, ao=dict(dist=0.5, rays=20))


result = [d1(), d2(), d3(), d4(), d5(), d6()]
