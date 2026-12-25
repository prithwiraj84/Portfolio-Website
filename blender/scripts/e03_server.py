"""
SERVER — a rack drawn as a twisting tower. Three kinds of module, one per framework:
thin blades (FastAPI), a single sealed drum (Flask), hexagonal cells (Node.js). Modules
are instanced by the runtime, which owns the twist. Their unit is the local origin.
"""
from lib import *


def poly(n, r, a0=0.0):
    return [(r * math.cos(a0 + TAU * i / n), r * math.sin(a0 + TAU * i / n)) for i in range(n)]


def chamfer(w, ch):
    h = w / 2
    return [(h, -h + ch), (h, h - ch), (h - ch, h), (-h + ch, h), (-h, h - ch), (-h, -h + ch), (-h + ch, -h), (h - ch, -h)]


def build():
    c = begin("e3_server")
    # FastAPI: two plates with a finned slot between them
    bm = bmesh.new()
    prism(bm, chamfer(2.1, .24), -.10, -.035, "XY"); prism(bm, chamfer(2.1, .24), .035, .10, "XY"); prism(bm, chamfer(1.86, .22), -.05, .05, "XY")
    add(c, "fast_body", bm, "CERAMIC", bevel=.010, seg=2)
    bm = bmesh.new()
    for q in range(4):
        R = Matrix.Rotation(q * math.pi / 2, 3, "Z")
        for i in range(15):
            if q == 0 and 5 < i < 9:
                continue
            box(bm, (.030, .10, .075), R @ Vector((-.70 + i * .10, -.985, 0)), R)
        for s in (-1, 1):
            cyl(bm, .035, .012, R @ Vector((s * .74, -.90, .104)), seg=10)
    add(c, "fast_trim", bm, "ANODIZED", smooth=False)
    bm = bmesh.new(); box(bm, (.26, .02, .022), (0, -1.0, 0))
    add(c, "fast_led", bm, "SIGNAL", smooth=False, props={"no_occlude": 1})
    # Flask: a sealed drum, everything in one part
    bm = bmesh.new()
    prof = [(.40, -.40), (1.02, -.40), (1.08, -.34)]
    for k in range(6):
        z = -.26 + k * .105
        prof += [(1.08, z - .025), (.96, z - .015), (.96, z + .040), (1.08, z + .050)]
    prof += [(1.08, .34), (1.02, .40), (.40, .40)]
    lathe(bm, prof, seg=72, axis="Z")
    add(c, "flask_body", bm, "ANODIZED", loc=(0, 0, 0))
    bm = bmesh.new()
    for i in range(12):
        a = TAU * i / 12
        box(bm, (.09, .20, .70), (1.02 * math.sin(a), -1.02 * math.cos(a), 0), Matrix.Rotation(a, 3, "Z"))
    add(c, "flask_trim", bm, "CERAMIC", bevel=.012, seg=2)
    bm = bmesh.new(); lathe(bm, rect(1.03, 1.095, -.012, .012), -.32 - math.pi / 2, .32 - math.pi / 2, 16, "Z")
    add(c, "flask_led", bm, "SIGNAL", loc=(0, 0, .0), props={"no_occlude": 1})
    # Node.js: hexagonal cells with a port in every face
    bm = bmesh.new()
    prism(bm, poly(6, 1.22), -.13, .13, "XY")
    o = add(c, "node_body", bm, "TITANIUM", bevel=.030, seg=2)
    bm = bmesh.new()
    for q in range(6):
        R = Matrix.Rotation(q * math.pi / 3, 3, "Z")
        f = 1.22 * math.cos(math.pi / 6)
        for x in (-.32, 0, .32):
            cyl_v = cyl(bm, .070, .05, (x, -f - .012, 0), "Y", 16)
            for v in cyl_v:
                v.co = R @ v.co
    add(c, "node_trim", bm, "CERAMIC", bevel=.006, seg=1)
    bm = bmesh.new()
    for q in range(6):
        R = Matrix.Rotation(q * math.pi / 3, 3, "Z")
        vs = cyl(bm, .026, .02, (0, -1.22 * math.cos(math.pi / 6) - .040, 0), "Y", 10)
        for v in vs:
            v.co = R @ v.co
    add(c, "node_led", bm, "SIGNAL", smooth=False, props={"no_occlude": 1})
    # light that leaks between modules
    bm = bmesh.new(); cyl(bm, .93, .035, seg=48)
    add(c, "gap", bm, "LAMP", props={"no_occlude": 1})
    # plinth, crown, and four risers that follow the twist
    bm = bmesh.new()
    prism(bm, chamfer(3.5, .5), 0, .14, "XY"); prism(bm, chamfer(2.9, .4), .14, .28, "XY")
    add(c, "plinth", bm, "CERAMIC", bevel=.02, seg=2)
    bm = bmesh.new()
    prism(bm, chamfer(1.7, .2), 0, .08, "XY")
    for sx in (-1, 1):
        for sy in (-1, 1):
            cyl(bm, .022, .70, (sx * .55, sy * .55, .42), seg=8)
    lathe(bm, rect(.76, .80, .72, .76), seg=48, axis="Z")
    add(c, "crown", bm, "TITANIUM", bevel=.006, seg=1)
    bm = bmesh.new(); uv = bm.loops.layers.uv.new("UVMap")
    clips = bmesh.new()
    top = 5.05
    for k in range(4):
        pts = []
        for i in range(41):
            t = i / 40
            a = math.radians(45 + 90 * k + 118 * t)
            r = 1.62 - .22 * smooth01(t * 6) + .0 * t
            pts.append((r * math.cos(a), r * math.sin(a), .16 + (top - .16) * t))
        tube(bm, pts, .036, 7, uv, k * .27)
        tube(bm, [(p[0] * 1.075, p[1] * 1.075, p[2]) for p in pts], .018, 5, uv, k * .27 + .13)
        for i in range(5, 41, 7):
            x, y, z = pts[i]
            a = math.atan2(y, x)
            box(clips, (.30, .075, .05), (x * .955, y * .955, z), Matrix.Rotation(a, 3, "Z"))
    add(c, "risers", bm, "FLOW", uv=None, recalc=False, props={"no_occlude": 1})
    add(c, "clips", clips, "TITANIUM", bevel=.008, seg=1, props={"no_occlude": 1})
    return finish(c, ao=dict(dist=.5, rays=20, isolate=True))


def smooth01(t):
    t = min(1, max(0, t))
    return t * t * (3 - 2 * t)


result = build()
