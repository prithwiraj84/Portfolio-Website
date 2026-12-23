"""
CONDUIT — professional experience as a data pipeline. It starts at a monumental
2026 and runs on, uncapped, because the role is current. Six lines, six bodies of
work: each surfaces from the bundle at its own junction.
"""
from lib import *


def build():
    c = begin("conduit")
    for i, ch in enumerate("2026"):
        bm = text_mesh(ch, "HostGrotesk-600.ttf", 7.6, 1.5, bevel=0.04, res=6)
        xs = [v.co.x for v in bm.verts]
        ctr = (min(xs) + max(xs)) / 2
        for v in bm.verts:
            v.co.x -= ctr
        add(c, f"num_{i}", bm, "TITANIUM", loc=(-6.9 + i * 4.75, -5.6, 0.02), uv_scale=.3)
    # bundle: hex-packed, travelling along +X behind then beside the numerals
    lanes = [(TAU * k / 6 + .52) for k in range(6)]
    R = .42
    X0, X1 = -13.0, 66.0
    for k, a in enumerate(lanes):
        y, z = -2.6 + R * math.cos(a), 2.4 + R * math.sin(a)
        jx = 15.0 + k * 7.0
        up = k % 2 == 0
        zt = 4.3 if up else 0.85
        pts = [(X0, y, z), (jx - 3.0, y, z), (jx - 1.2, -3.5, zt), (jx + 1.8, -3.5, zt), (jx + 3.6, y, z), (X1, y, z)]
        bm = bmesh.new()
        uv = bm.loops.layers.uv.new("UVMap")
        path = rounded_path(pts, 1.1, 8)
        dense = [path[0]]
        for p in path[1:]:
            n = max(1, int((p - dense[-1]).length / 1.2))
            s = dense[-1].copy()
            dense += [s.lerp(p, (i + 1) / n) for i in range(n)]
        tube(bm, dense, .13, 12, uv, k / 6)
        add(c, f"line_{k}", bm, "FLOW", uv=None, recalc=False, props={"no_occlude": 0})
        bm = bmesh.new()                                     # junction body
        cyl(bm, .30, 1.5, (0, 0, 0), "X", 32); cyl(bm, .38, .16, (-.68, 0, 0), "X", 32); cyl(bm, .38, .16, (.68, 0, 0), "X", 32)
        add(c, f"junction_{k}", bm, "GRAPHITE", loc=(jx + .3, -3.5, zt), bevel=.02, seg=2)
        bm = bmesh.new(); cyl(bm, .31, .10, (0, 0, 0), "X", 32)
        add(c, f"window_{k}", bm, "SIGNAL", loc=(jx + .3, -3.5, zt))
    bm = bmesh.new()                                         # collars and stands
    for i in range(12):
        x = -10 + i * 6.6
        for r0, r1, w in ((.60, .74, .22),):
            for rr in lathe(bm, rect(r0, r1, -w / 2, w / 2), seg=40, axis="Y"):
                for v in rr:
                    v.co = Vector((v.co.y + x, v.co.x - 2.6, v.co.z + 2.4))
        box(bm, (.16, .5, 1.72), (x, -2.6, .86)); box(bm, (.6, 1.1, .08), (x, -2.6, .04))
    add(c, "collars", bm, "GRAPHITE", bevel=.015, seg=1)
    return finish(c, ao=dict(dist=1.6, rays=20, floor=0.0))


result = build()
