"""
CLOUD — compute hung from the ceiling. Three glass contour plates, cut like the isolines
of a cloud, carry two regions of modules; one rail climbs from the floor into them, through
four gates: commit, build, test, release. Module positions and the rail's path travel with
the file as custom properties, in Blender axes.
"""
from lib import *

# circles whose union is the cloud's plan: (x, y, r)
PLAN = [(-1.75, .10, 1.05), (-.75, -.45, 1.05), (.25, .35, 1.25), (1.35, -.20, 1.05), (2.20, .15, .75), (-.55, .70, .85), (.55, -.70, .75)]
PLATES = [(4.10, 1.0, (0, 0)), (4.85, .80, (.15, .05)), (5.50, .52, (-.10, .10))]


def radius(a, k=1.0):
    """Star-shaped outline of the union, seen from its middle, slightly smoothed."""
    def ray(a):
        best = 0
        dx, dy = math.cos(a), math.sin(a)
        for x, y, r in PLAN:
            b = x * dx + y * dy
            q = b * b - (x * x + y * y - r * r)
            if q > 0:
                best = max(best, b + math.sqrt(q))
        return best
    return k * sum(ray(a + d * .05) for d in (-2, -1, 0, 1, 2)) / 5


def inside(x, y, k, off):
    x, y = x - off[0], y - off[1]
    return math.hypot(x, y) < radius(math.atan2(y, x), k)


def build():
    c = begin("e6_cloud")
    n = 110
    for i, (z, k, off) in enumerate(PLATES):
        pts = [(off[0] + radius(TAU * j / n, k) * math.cos(TAU * j / n), off[1] + radius(TAU * j / n, k) * math.sin(TAU * j / n)) for j in range(n)]
        bm = bmesh.new(); prism(bm, pts, -.02, .02, "XY")
        o = add(c, f"plate_{i}", bm, "SMOKE", loc=(0, 0, z), smooth=False, props={"no_occlude": 1})
        bm = bmesh.new()
        ins = [(x - off[0], y - off[1]) for x, y in pts]
        V = [[bm.verts.new((off[0] + x * s, off[1] + y * s, d)) for x, y in ins] for s, d in ((1.0, -.035), (1.014, -.035), (1.014, .035), (1.0, .035))]
        for j in range(n):
            for q in range(4):
                bm.faces.new((V[q][j], V[(q + 1) % 4][j], V[(q + 1) % 4][(j + 1) % n], V[q][(j + 1) % n]))
        add(c, f"rim_{i}", bm, "ALU", parent=o)
    # one module, instanced: a chamfered body with a recessed face and four feet
    bm = bmesh.new()
    box(bm, (1, 1, .92))
    add(c, "module", bm, "IVORY", bevel=.055, seg=2)
    bm = bmesh.new()
    for s in (-1, 1):
        for i in range(5):
            box(bm, (.60, .03, .05), (0, s * .505, -.22 + i * .11)); box(bm, (.03, .60, .05), (s * .505, 0, -.22 + i * .11))
    add(c, "vents", bm, "CERAMIC", smooth=False)
    rnd = random.Random(21)
    mods, taken = [], []
    for i, (z, k, off) in enumerate(PLATES):
        for hang in (1, -1):                               # some stand on a plate, some hang under it
            want = ((30, 17, 9), (17, 9, 4))[hang < 0][i]
            tries = 0
            while want and tries < 4000:
                tries += 1
                a, r = rnd.random() * TAU, math.sqrt(rnd.random())
                x, y = off[0] + r * radius(a, k) * math.cos(a), off[1] + r * radius(a, k) * math.sin(a)
                s = rnd.choice((.20, .26, .26, .34, .34, .46)) * (1 if hang > 0 else .8)
                if not all(inside(x + dx * s * .62, y + dy * s * .62, k * .97, off) for dx in (-1, 1) for dy in (-1, 1)):
                    continue
                if any(t[0] == (i, hang) and max(abs(t[1] - x), abs(t[2] - y)) < (t[3] + s) * .54 for t in taken):
                    continue
                if i == 0 and hang < 0 and math.hypot(x - .35, y) < .75:      # the rail arrives here
                    continue
                taken.append(((i, hang), x, y, s))
                mods.append([round(x, 3), round(y, 3), round(z + hang * (s * .46 + .03), 3), s, 0 if x < .18 else 1])
                want -= 1
    o = empty(c, "data")
    o["mods"] = [v for m in mods for v in m]
    # cables to the ceiling
    bm = bmesh.new()
    for x, y in ((-1.8, .2), (-.7, .9), (-.5, -.9), (.6, 1.0), (.9, -.8), (2.1, .1)):
        cyl(bm, .009, 9.0, (x, y, 4.5), seg=5)
    for x, y in ((-.4, .1), (.5, .35), (.1, -.35)):
        cyl(bm, .012, 1.5, (x, y, .7), seg=6)
    add(c, "cables", bm, "TITANIUM", loc=(0, 0, 4.10), props={"no_occlude": 1})
    # the rail: ground to cloud
    ctl = [(-3.5, -1.9, .32), (-1.9, -2.5, .34), (.6, -2.6, .55), (2.7, -1.9, 1.35), (3.1, .2, 2.35), (1.7, 1.3, 3.0), (.35, .55, 3.45), (.35, .0, 4.06)]
    pts = spline([Vector(p) for p in ctl], 14)
    o["path"] = [round(v, 3) for p in pts for v in p]
    bm = bmesh.new()
    L, R = [], []
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        s = t.cross(Vector((0, 0, 1)))
        s = s.normalized() if s.length > .05 else Vector((1, 0, 0))
        L.append(p + s * .17); R.append(p - s * .17)
        if i % 3 == 0:
            up = s.cross(t)
            box(bm, (.44, .05, .03), p - up * .03, Matrix((s, t, up)).transposed())
    for q in (L, R):
        tube(bm, q, .022, 6)
    add(c, "rail", bm, "TITANIUM", props={"no_occlude": 1})
    bm = bmesh.new(); uv = bm.loops.layers.uv.new("UVMap")
    tube(bm, [p - Vector((0, 0, .05)) for p in pts], .014, 5, uv, .2)
    add(c, "pipeline", bm, "FLOW", uv=None, recalc=False, props={"no_occlude": 1})
    # posts under the low half of the rail
    bm = bmesh.new()
    for i in (6, 20, 32, 44):
        p = pts[i]
        cyl(bm, .028, p.z - .04, (p.x, p.y, (p.z - .04) / 2), seg=8); cyl(bm, .16, .05, (p.x, p.y, .025), seg=20)
    box(bm, (1.15, .85, .14), (-3.45, -1.85, .07)); box(bm, (.80, .60, .08), (-3.45, -1.85, .18))
    add(c, "dock", bm, "CERAMIC", bevel=.01, seg=1)
    # four gates
    for g, i in enumerate((12, 28, 46, 66)):
        p, t = pts[i], (pts[i + 1] - pts[i - 1]).normalized()
        s = t.cross(Vector((0, 0, 1))).normalized()
        q = Matrix((s, t, s.cross(t))).transposed()
        o = empty(c, f"gate_{g}", loc=p)
        o.rotation_euler = q.to_euler()
        bm = bmesh.new(); frame(bm, .86, .86, .10, .07, -.06, .06, 4, cz=.20)
        add(c, f"gate_body_{g}", bm, "ALU", bevel=.008, seg=1, parent=o)
        bm = bmesh.new(); frame(bm, .73, .73, .06, .014, -.068, -.05, 4, cz=.20)
        add(c, f"gate_sig_{g}", bm, "SIGNAL", smooth=False, parent=o, props={"no_occlude": 1})
    # container
    bm = bmesh.new()
    box(bm, (.27, .52, .27))
    for i in range(8):
        for s in (-1, 1):
            box(bm, (.018, .028, .22), (s * .140, -.21 + i * .06, 0))
        box(bm, (.22, .028, .018), (0, -.21 + i * .06, .140))
    for sx in (-1, 1):
        for sy in (-1, 1):
            box(bm, (.035, .035, .30), (sx * .135, sy * .255, 0))
    add(c, "cargo", bm, "ANODIZED", loc=(0, 0, 0), smooth=False)
    return finish(c, ao=dict(dist=.4, rays=16, isolate=True))


def spline(p, n):
    out = []
    for i in range(len(p) - 1):
        a, b, c, d = p[max(i - 1, 0)], p[i], p[i + 1], p[min(i + 2, len(p) - 1)]
        for k in range(n):
            t = k / n
            out.append(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out + [p[-1]]


result = build()
