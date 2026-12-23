"""CIPHER — cybersecurity minor. A combination cylinder: seven keyed rings on one shaft;
it only opens when every ring agrees (the runtime aligns them on scroll)."""
from lib import *


def build():
    c = begin("cipher")
    n = 12
    for k in range(7):
        bm = bmesh.new()
        prof = []
        for i in range(n):                                   # faceted ring with one open keyway
            for da in (.06, TAU / n - .06):
                a = TAU * i / n + da
                r = 1.10 if i else .93
                prof.append((r * math.cos(a), r * math.sin(a)))
        inner = [(.62 * math.cos(math.atan2(y, x)), .62 * math.sin(math.atan2(y, x))) for x, y in prof]
        w = .40
        ring = [[bm.verts.new((d, x, y)) for x, y in P] for P, d in ((prof, -w / 2), (prof, w / 2), (inner, w / 2), (inner, -w / 2))]
        m = len(prof)
        for q in range(4):
            A, B = ring[q], ring[(q + 1) % 4]
            for i in range(m):
                j = (i + 1) % m
                bm.faces.new((A[i], A[j], B[j], B[i]))
        ob = add(c, f"ring_{k}", bm, "IVORY" if k == 3 else ("TITANIUM" if k % 2 == 0 else "GRAPHITE"), loc=((k - 3) * .46, 0, 0), bevel=.02, seg=2)
        bm = bmesh.new()
        for i in range(1, n):
            a = TAU * (i + .5) / n
            for t in range((i * 5 + k * 3) % 4 + 1):
                box(bm, (.035, .03, .10), (-.09 + t * .06, 1.075 * math.cos(a), 1.075 * math.sin(a)), Matrix.Rotation(a, 3, "X"))
        add(c, f"code_{k}", bm, "GRAPHITE" if k % 2 == 0 else "IVORY", smooth=False, parent=ob)
    bm = bmesh.new(); cyl(bm, .56, 4.4, axis="X", seg=48)
    for s in (-1, 1):
        cyl(bm, .98, .34, (s * 1.98, 0, 0), "X", 48); cyl(bm, .72, .22, (s * 2.24, 0, 0), "X", 48)
    add(c, "shaft", bm, "GRAPHITE", bevel=.03, seg=2)
    bm = bmesh.new(); box(bm, (3.3, .05, .03), (0, .965, .25))
    add(c, "keyway", bm, "SIGNAL")
    return finish(c, ao=dict(dist=.5, rays=20))


result = build()
