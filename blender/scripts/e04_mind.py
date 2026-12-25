"""
MIND — a layered network drawn out into a horn. Thirteen rings of nodes, woven by straight
strings, widen from a single point to a mouth that opens on a crystal core. uv.x runs from
tip to mouth across every part, so a thought can travel through all the layers in step.
Six crystals, one per model provider or framework, hang around the core: g_<slug>.
"""
import sys
from lib import *

LO = globals().get("LO", False)
RINGS, N = (10, 16) if LO else (13, 24)


def path(t):
    a, b, c, d = map(Vector, ((3.3, .9, .75), (4.5, 1.5, 5.6), (1.1, 2.2, 6.9), (-1.05, -.75, 3.55)))
    s = 1 - t
    return a * s ** 3 + b * 3 * s * s * t + c * 3 * s * t * t + d * t ** 3


def radius(t):
    return .10 + 2.45 * t ** 2.05


def frames():
    ts = [(i / (RINGS - 1)) ** .92 for i in range(RINGS)]
    out, nrm = [], None
    for t in ts:
        p = path(t)
        tan = (path(min(1, t + .01)) - path(max(0, t - .01))).normalized()
        nrm = tan.cross(Vector((0, 0, 1))).normalized() if nrm is None else (nrm - tan * nrm.dot(tan)).normalized()
        out.append((t, p, tan, nrm.copy(), tan.cross(nrm)))
    return out


def ring_pt(f, a, k=1.0):
    t, p, _, n, b = f
    r = radius(t) * k
    return p + n * (r * math.cos(a)) + b * (r * math.sin(a))


def set_uv(bm, faces, u, v):
    uv = bm.loops.layers.uv.active
    for f in faces:
        for lp in f.loops:
            lp[uv].uv = (u, v)


def gem(bm, r, lo, hi, n=6, waist=.35, twist=0.0, skew=(0, 0), loc=(0, 0, 0), q=None):
    """Cut crystal: two points, two girdles."""
    rnd = random.Random(int(r * 997) + n)
    M = Matrix.Translation(loc) @ (q.to_matrix().to_4x4() if q else Matrix())
    v = lambda x, y, z: bm.verts.new(M @ Vector((x, y, z)))
    A = [v(r * rnd.uniform(.88, 1.08) * math.cos(TAU * i / n), r * rnd.uniform(.88, 1.08) * math.sin(TAU * i / n), -waist * lo) for i in range(n)]
    B = [v(r * rnd.uniform(.84, 1.02) * math.cos(TAU * i / n + twist), r * rnd.uniform(.84, 1.02) * math.sin(TAU * i / n + twist), waist * hi) for i in range(n)]
    p, q2 = v(skew[0] * .4, skew[1] * .4, -lo), v(skew[0], skew[1], hi)
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((A[j], A[i], p)); bm.faces.new((B[i], B[j], q2))
        bm.faces.new((A[i], A[j], B[j])); bm.faces.new((A[i], B[j], B[i]))


def build():
    c = begin("e4_mind" + ("_lo" if LO else ""))
    F = frames()
    # nodes: larger towards the mouth
    bm = bmesh.new(); bm.loops.layers.uv.new("UVMap")
    for i, f in enumerate(F):
        n = N if i > 2 else N // 2
        for j in range(n):
            a = TAU * (j + .5 * (i % 2)) / n
            before = set(bm.faces)
            ico(bm, .026 + .055 * f[0] ** 1.3, ring_pt(f, a), sub=1 if (i < RINGS - 3 or LO) else 2)
            set_uv(bm, set(bm.faces) - before, f[0], (j * .618) % 1)
    add(c, "nodes", bm, "TITANIUM", uv=None)
    # strings: straight lines only; the curve is what they leave behind
    bm = bmesh.new(); uv = bm.loops.layers.uv.new("UVMap")
    for i in range(RINGS - 1):
        f, g = F[i], F[i + 1]
        n = N if i > 1 else N // 2
        for j in range(n):
            a = TAU * (j + .5 * (i % 2)) / n
            for s in ((1, -1) if i > 1 else (1,)):
                b = a + s * TAU * 1.5 / N
                strut(bm, ring_pt(f, a), ring_pt(g, b), .0065 + .004 * g[0], uv, f[0], g[0], (j * .618 + .31 * s) % 1)
    add(c, "strings", bm, "FLOW", uv=None, recalc=False, props={"no_occlude": 1})
    # hoops
    bm = bmesh.new(); uv = bm.loops.layers.uv.new("UVMap")
    for i, f in enumerate(F):
        k = 24 if i < 4 else (36 if LO else 60)
        last = i == RINGS - 1
        w = .045 if last else .012 + .006 * f[0]
        R = []
        for j in range(k):
            a = TAU * j / k
            rad = (ring_pt(f, a) - f[1]).normalized()
            p = ring_pt(f, a)
            t = f[2]
            R.append([bm.verts.new(p + rad * w + t * w), bm.verts.new(p - rad * w + t * w), bm.verts.new(p - rad * w - t * w), bm.verts.new(p + rad * w - t * w)])
        for j in range(k):
            for q in range(4):
                fc = bm.faces.new((R[j][q], R[j][(q + 1) % 4], R[(j + 1) % k][(q + 1) % 4], R[(j + 1) % k][q]))
                for lp in fc.loops:
                    lp[uv].uv = (f[0], j / k)
    add(c, "hoops", bm, "ALU", uv=None)
    # the core
    m = F[-1]
    core = m[1] + m[2] * .55
    o = empty(c, "core", loc=core)
    o["axis"] = [round(m[2].x, 4), round(m[2].z, 4), round(-m[2].y, 4)]     # way out of the mouth, three.js axes
    bm = bmesh.new(); gem(bm, .52, 1.02, 1.24, 7, .34, .35, (.10, -.06))
    add(c, "crystal", bm, "CRYSTAL", smooth=False, parent=o, props={"no_occlude": 1})
    bm = bmesh.new(); gem(bm, .13, .52, .62, 4, .2)
    add(c, "filament", bm, "SIGNAL", smooth=False, parent=o, props={"no_occlude": 1})
    for k, r in enumerate((.98, 1.14)):
        bm = bmesh.new(); lathe(bm, rect(r - .012, r + .012, -.03, .03), seg=48 if LO else 84, axis="Z")
        for s in (0, 1):
            cyl(bm, .045, .10, ((r + .03) * (1 if s else -1), 0, 0), "X", 12)
        add(c, f"gimbal_{k}", bm, "ALU", parent=o)
    # six crystals, six cuts
    up, side = m[4], m[3]
    slugs = ["langgraph", "groq", "openai", "anthropic", "gemini", "openrouter"]
    for k, slug in enumerate(slugs):
        a = TAU * k / 6 + .32
        p = core + (side * math.cos(a) + up * math.sin(a)) * (1.95 + .16 * (k % 2)) + m[2] * (.45 + .25 * ((k * 2) % 3))
        o = empty(c, f"g_{slug}", loc=p)
        bm = bmesh.new()
        if slug == "langgraph":                            # three shards joined: a graph
            for q, (x, z) in enumerate(((-.17, -.10), (.18, -.06), (0, .20))):
                gem(bm, .13, .20, .24, 5, .3, loc=(x, 0, z), q=Vector((x, .2, z + .1)).to_track_quat("Z", "Y"))
        elif slug == "groq":                               # one fast needle
            gem(bm, .12, .50, .50, 4, .08)
        elif slug == "openai":                             # twisted hexagon
            gem(bm, .25, .26, .26, 6, .62, .52)
        elif slug == "anthropic":                          # cut sphere
            ico(bm, .27, sub=1)
        elif slug == "gemini":                             # twins
            for s in (-1, 1):
                gem(bm, .125, .34, .30, 5, .4, loc=(s * .145, 0, s * .05), q=Vector((s * .22, 0, 1)).to_track_quat("Z", "Y"))
        else:                                              # one point, four ways out
            for d in ((1, 0, -.35), (-.5, .86, -.35), (-.5, -.86, -.35), (0, 0, 1)):
                v = Vector(d).normalized()
                gem(bm, .09, .06, .38, 4, .2, loc=v * .04, q=v.to_track_quat("Z", "Y"))
        add(c, f"gem_{slug}", bm, "CRYSTAL", smooth=False, parent=o, props={"no_occlude": 1})
        bm = bmesh.new(); uv = bm.loops.layers.uv.new("UVMap")
        b0 = core + (p - core).normalized() * .60
        mid = (p + b0) / 2 + m[2] * .42
        tube(bm, bezier(p + (core - p).normalized() * .22, mid, mid, b0, 14), .011, 5, uv, k / 6)
        add(c, f"link_{slug}", bm, "FLOW", uv=None, recalc=False, props={"no_occlude": 1})
    # cradle: the horn stands on its own tail
    bm = bmesh.new()
    lathe(bm, [(0.02, 0), (1.25, 0), (1.25, .10), (.95, .16), (.02, .16)], seg=64, axis="Z")
    for v in bm.verts:
        v.co += Vector((3.3, .9, 0))
    add(c, "base", bm, "CERAMIC", bevel=0)
    bm = bmesh.new()
    cyl(bm, .10, .62, (3.3, .9, .44), seg=20, r2=.05)
    add(c, "stem", bm, "ALU", bevel=0)
    return finish(c, ao=dict(dist=.6, rays=16))


result = build()
