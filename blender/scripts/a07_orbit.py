"""
ORBIT — Multi-temporal LULC. A pin globe (instanced from Natural Earth data), an
Earth-observation satellite and six analytical sheets that lift off the surface.
"""
from lib import *


def satellite():
    c = begin("satellite")
    bm = bmesh.new(); box(bm, (0.9, 1.3, 0.9))
    for z in (-0.3, 0, 0.3):
        box(bm, (0.94, 1.1, 0.05), (0, 0, z))
    add(c, "bus", bm, "TITANIUM", bevel=0.02, seg=2)
    bm = bmesh.new(); box(bm, (0.7, 0.03, 0.7), (0, 0.67, 0)); box(bm, (0.7, 0.03, 0.7), (0, -0.67, 0))
    add(c, "foil", bm, "IVORY", bevel=0.01, seg=1)
    bm = bmesh.new()                                         # imaging payload, looks down -Z
    cyl(bm, 0.30, 0.50, (0, -0.2, -0.68), seg=40); cyl(bm, 0.36, 0.08, (0, -0.2, -0.92), seg=40)
    cyl(bm, 0.12, 0.34, (0, 0.42, -0.6), seg=24)
    add(c, "payload", bm, "GRAPHITE", bevel=0.015, seg=2)
    bm = bmesh.new(); cyl(bm, 0.25, 0.02, (0, -0.2, -0.965), seg=40)
    add(c, "lens", bm, "SIGNAL")
    for s in (-1, 1):
        w = empty(c, f"wing_{'l' if s < 0 else 'r'}", loc=(s * 0.45, 0, 0))
        bm = bmesh.new()
        for i in range(3):
            x = s * (0.95 + i * 1.22)
            box(bm, (1.16, 0.045, 1.0), (x, 0, 0))
        add(c, f"frame_{s}", bm, "TITANIUM", bevel=0.01, seg=1, parent=w)
        bm = bmesh.new()
        for i in range(3):
            for a in range(6):
                for b in range(5):
                    box(bm, (0.165, 0.012, 0.172), (s * (0.95 + i * 1.22) - 0.46 + a * 0.184, -0.028, -0.38 + b * 0.19))
        add(c, f"cells_{s}", bm, "OBSIDIAN", smooth=False, parent=w)
        bm = bmesh.new(); cyl(bm, 0.035, 0.45, (s * 0.2, 0, 0), "X", 12)
        add(c, f"boom_{s}", bm, "GRAPHITE", parent=w)
    bm = bmesh.new()                                         # dish
    prof = [(0.0001, 0.02), (0.12, 0.03), (0.26, 0.09), (0.38, 0.18), (0.385, 0.17), (0.26, 0.07), (0.12, 0.01), (0.0001, 0.0)]
    lathe(bm, prof, seg=40, axis="Z"); cyl(bm, 0.02, 0.3, (0, 0, 0.12), seg=8)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-4)
    bmesh.ops.transform(bm, matrix=Matrix.Translation((0.1, 0.25, 0.55)) @ Matrix.Rotation(0.5, 4, "X"), verts=bm.verts)
    add(c, "dish", bm, "IVORY")
    return finish(c, ao=dict(dist=0.5, rays=20))


def strata():
    """Six curved analytical sheets for a unit-radius patch; runtime offsets them radially."""
    c = begin("strata")
    R, half = 5.0, math.radians(17)
    n = 28
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    V = []
    for j in range(n + 1):
        row = []
        for i in range(n + 1):
            a, b = (i / n * 2 - 1) * half, (j / n * 2 - 1) * half
            d = Vector((math.tan(a), -1, math.tan(b))).normalized()
            row.append(bm.verts.new(d * R + Vector((0, R, 0))))
        V.append(row)
    for j in range(n):
        for i in range(n):
            f = bm.faces.new((V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]))
            for lp, (a, b) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                lp[uv].uv = (a / n, b / n)
    add(c, "sheet", bm, "GLASS", uv=None, recalc=False)
    bm = bmesh.new()
    edge = [Vector(V[0][i].co) if False else None for i in range(0)]
    def pt(i, j):
        a, b = (i * 2 - 1) * half, (j * 2 - 1) * half
        return Vector((math.tan(a), -1, math.tan(b))).normalized() * R + Vector((0, R, 0))
    for path in ([(t / 20, 0) for t in range(21)], [(t / 20, 1) for t in range(21)], [(0, t / 20) for t in range(21)], [(1, t / 20) for t in range(21)]):
        tube(bm, [pt(*p) for p in path], 0.014, 5)
    for i in (0, 1):
        for j in (0, 1):
            ico(bm, 0.035, pt(i, j), 2)
    add(c, "sheet_frame", bm, "TITANIUM", recalc=False)
    return finish(c, ao=dict(dist=0.1, rays=4, strength=0.0))


result = [satellite(), strata()]
