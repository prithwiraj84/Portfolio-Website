"""
LEDGER — a theatre of figures. MS Excel is the curved wall of cells at the back; Power BI
is the bank of bars it feeds, on four steps, with two glass area charts between them. The
bar and its cap are one-metre units, instanced and re-sized by the runtime as the data
changes shape. Angles run from -100 to 100 degrees around +Y (the back).
"""
from lib import *

SPAN = math.radians(200)
WALL = math.radians(132)


def at(r, a, z=0.0):
    """a = 0 is the back (+Y)."""
    return Vector((r * math.sin(a), r * math.cos(a), z))


def arc_prism(bm, r0, r1, z0, z1, a0, a1, seg):
    rings = []
    for i in range(seg + 1):
        a = a0 + (a1 - a0) * i / seg
        rings.append([bm.verts.new(at(r, a, z)) for r, z in ((r0, z0), (r1, z0), (r1, z1), (r0, z1))])
    for i in range(seg):
        for k in range(4):
            bm.faces.new((rings[i][k], rings[i][(k + 1) % 4], rings[i + 1][(k + 1) % 4], rings[i + 1][k]))
    bm.faces.new(rings[0]); bm.faces.new(list(reversed(rings[-1])))


def curve(a, k):
    u = a / SPAN + .5
    return (.55 + .75 * u + .28 * math.sin(u * 9.0 + 1.1) + .10 * math.sin(u * 21)) if k == 0 else (.95 - .25 * u + .30 * math.sin(u * 6.5 + 3.9) + .08 * math.sin(u * 17 + 1))


def build():
    c = begin("e7_ledger")
    bm = bmesh.new()                                        # four steps
    for i in range(4):
        r0 = .55 + i * .56
        arc_prism(bm, r0, r0 + .56 + (.12 if i == 3 else 0), 0, .10 + i * .13, -SPAN / 2, SPAN / 2, 56)
    add(c, "steps", bm, "CERAMIC", bevel=.012, seg=2)
    bm = bmesh.new()                                        # degree marks along the rim
    for i in range(101):
        a = -SPAN / 2 + SPAN * i / 100
        l = .16 if i % 10 == 0 else .07
        box(bm, (.010, l, .008), at(2.90 + l / 2, a, .008), Matrix.Rotation(-a, 3, "Z"))
    lathe_arc(bm, 2.88, .008, -SPAN / 2, SPAN / 2)
    add(c, "scale", bm, "ALU", smooth=False, props={"no_occlude": 1})
    bm = bmesh.new(); box(bm, (.125, .30, 1), (0, 0, .5))
    add(c, "bar", bm, "ANODIZED", smooth=False)
    bm = bmesh.new(); box(bm, (.140, .315, .035), (0, 0, .0175))
    add(c, "cap", bm, "ALU", bevel=.006, seg=1)
    for k, r in enumerate((1.11, 2.23)):                    # area charts, in glass, with a polished line on top
        n = 72
        a0, a1 = -SPAN / 2 + .06, SPAN / 2 - .06
        A = [a0 + (a1 - a0) * i / n for i in range(n + 1)]
        base = .10 + (k * 2 + 1) * .13
        bm = bmesh.new()
        lo = [bm.verts.new(at(r, a, base)) for a in A]
        hi = [bm.verts.new(at(r, a, base + .35 + curve(a, k) * (.9 + .35 * k))) for a in A]
        for i in range(n):
            bm.faces.new((lo[i], lo[i + 1], hi[i + 1], hi[i]))
        pts = [v.co.copy() for v in hi]
        o = empty(c, f"area_{k}", loc=(0, 0, base))
        for v in bm.verts:
            v.co.z -= base
        add(c, f"sheet_{k}", bm, "SMOKE", parent=o, recalc=False, props={"no_occlude": 1})
        bm = bmesh.new(); uv = bm.loops.layers.uv.new("UVMap")
        tube(bm, [p - Vector((0, 0, base)) for p in pts], .016, 6, uv, k * .4)
        add(c, f"line_{k}", bm, "FLOW", uv=None, recalc=False, parent=o, props={"no_occlude": 1})
    # the wall of cells
    R, COLS, ROWS, Z0, CH = 3.55, 18, 9, .55, .335
    wall = empty(c, "wall")
    bm = bmesh.new()
    for j in range(ROWS + 1):
        lathe_arc(bm, R, Z0 + j * CH, -WALL / 2, WALL / 2, .014 if j not in (0, ROWS, ROWS - 1) else .024)
    for i in range(COLS + 1):
        a = -WALL / 2 + WALL * i / COLS
        box(bm, (.022, .03, ROWS * CH), at(R, a, Z0 + ROWS * CH / 2), Matrix.Rotation(-a, 3, "Z"))
    for i in range(0, COLS + 1, 6):
        a = -WALL / 2 + WALL * i / COLS
        box(bm, (.07, .10, Z0 + ROWS * CH), at(R + .07, a, (Z0 + ROWS * CH) / 2), Matrix.Rotation(-a, 3, "Z"))
    add(c, "lattice", bm, "TITANIUM", smooth=False, parent=wall)
    rnd = random.Random(5)
    bm = bmesh.new(); uv = bm.loops.layers.uv.new("UVMap")
    cw = WALL / COLS * R
    for i in range(COLS):
        for j in range(ROWS):
            head = j == ROWS - 1 or i == 0
            if not head and rnd.random() < .56:
                continue
            a = -WALL / 2 + WALL * (i + .5) / COLS
            w = cw - .07 if head else (cw - .07) * rnd.choice((.45, .7, .7, 1))
            before = set(bm.faces)
            box(bm, (w, .035 if head else .06, CH - .09), at(R, a, Z0 + (j + .5) * CH) + Matrix.Rotation(-a, 3, "Z") @ Vector((-(cw - .07 - w) / 2, 0, 0)), Matrix.Rotation(-a, 3, "Z"))
            for f in set(bm.faces) - before:
                for lp in f.loops:
                    lp[uv].uv = ((i + .5) / COLS, (j + .5) / ROWS)
    add(c, "cells", bm, "IVORY", uv=None, smooth=False, parent=wall)
    return finish(c, ao=dict(dist=.5, rays=16))


def lathe_arc(bm, r, z, a0, a1, t=.010, seg=48):
    arc_prism(bm, r - t, r + t, z - t * .8, z + t * .8, a0, a1, seg)


result = build()
