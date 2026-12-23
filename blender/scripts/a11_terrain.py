"""
TERRAIN + OPTIC — research. A low-orbit view across modelled relief, read by a
multispectral sensor head. The relief is procedural and is captioned as such.
"""
from lib import *
import numpy as np
from mathutils import noise as mn


def height(x, y):
    p = Vector((x * .11 + 3.1, y * .11 - 1.7, 0))
    ridge = mn.ridged_multi_fractal(p, 1.0, 2.1, 6, .9, 2.0)
    base = mn.fractal(p * 1.7 + Vector((9, 4, 0)), 1.0, 2.0, 5)
    m = max(0, min(1, (mn.noise(p * .55 + Vector((2, 7, 0))) + .35) * 1.4))
    h = ridge * .95 * m + base * .30
    # river: meandering valley cut to a flat bed
    rx = 3.2 * math.sin(y * .19 + .6) + 1.3 * math.sin(y * .47) - 2.0
    d = abs(x - rx)
    v = 1 - math.exp(-(d / 2.6) ** 2)
    h = h * v + .05 * v
    return max(h, .012 if d > .42 + .16 * math.sin(y * .8) else 0.0), d


def terrain(n, name):
    c = begin(name)
    S = 34.0
    bm = bmesh.new()
    uv = bm.loops.layers.uv.new("UVMap")
    V = []
    for j in range(n + 1):
        row = []
        for i in range(n + 1):
            x, y = (i / n - .5) * S, (j / n - .5) * S
            h, _ = height(x, y)
            row.append(bm.verts.new((x, y, h - (x * x + y * y) * .0024)))   # slight planetary curvature
        V.append(row)
    for j in range(n):
        for i in range(n):
            f = bm.faces.new((V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]))
            f.smooth = True
            for lp, (a, b) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                lp[uv].uv = (a / n, b / n)
    add(c, "relief", bm, "GRAPHITE", uv=None, recalc=False, smooth=False)
    for p in c.objects["relief"].data.polygons:
        p.use_smooth = True
    return finish(c, ao=dict(dist=2.4, rays=14, strength=1.1))


def optic():
    c = begin("optic")
    bm = bmesh.new()                                         # telescope barrel looking down
    cyl(bm, .62, 1.3, (0, 0, .15), seg=56); cyl(bm, .70, .14, (0, 0, .62), seg=56); cyl(bm, .70, .10, (0, 0, -.2), seg=56)
    add(c, "barrel", bm, "GRAPHITE", bevel=.02, seg=2)
    bm = bmesh.new()
    lathe(bm, [(.60, -.50), (.78, -.86), (.82, -.86), (.66, -.48)], seg=56, axis="Z")
    add(c, "hood", bm, "TITANIUM", bevel=.008, seg=1)
    bm = bmesh.new()
    for v in ico(bm, .56, (0, 0, 0), 4):
        v.co = Vector((v.co.x, v.co.y, v.co.z * .28 - .52))
    add(c, "glass", bm, "GLASS", props={"no_occlude": 1})
    bm = bmesh.new()                                         # filter wheel: six bands
    lathe(bm, rect(.30, 1.05, .80, .92), seg=60, axis="Z")
    add(c, "wheel", bm, "TITANIUM", bevel=.015, seg=2)
    bm = bmesh.new()
    for k in range(6):
        a = TAU * k / 6
        cyl(bm, .20, .06, (.74 * math.cos(a), .74 * math.sin(a), .93), seg=28)
    add(c, "filters", bm, "IVORY", bevel=.01, seg=1)
    bm = bmesh.new(); box(bm, (1.1, .9, .7), (0, 0, 1.4))
    for i in range(11):
        box(bm, (.035, 1.06, .56), (-.5 + i * .1, 0, 1.4))
    add(c, "electronics", bm, "GRAPHITE", bevel=.01, seg=1)
    bm = bmesh.new()                                         # yoke
    for s in (-1, 1):
        prism(bm, [(-.22, -.2), (.22, -.2), (.16, 2.1), (-.16, 2.1)], s * .98 - .06, s * .98 + .06)
        cyl(bm, .16, .3, (0, s * .85, .2), "Y", 24)
    box(bm, (.34, 2.1, .14), (0, 0, 2.12))
    add(c, "yoke", bm, "TITANIUM", bevel=.018, seg=2)
    bm = bmesh.new(); lathe(bm, rect(.795, .815, -.885, -.865), seg=64, axis="Z")
    add(c, "scan", bm, "SIGNAL")
    return finish(c, ao=dict(dist=.6, rays=20))


result = [terrain(190, "terrain"), terrain(96, "terrain_lo"), optic()]
