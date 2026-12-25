"""
ARCHIVE — storage as architecture. PostgreSQL is the building: four glass floors of
records on columns, with relations running between them. SQLite is one sealed block on
the roof: a whole database in one file. Supabase is the cantilever: open terraces with a
live edge. Records carry uv = (column, height) so a scan can pass through them.
"""
from lib import *

FLOORS = [.62, 1.10, 1.58, 2.06]


def slab(c, name, w, d, loc, parent=None):
    bm = bmesh.new(); box(bm, (w - .06, d - .06, .045))
    o = add(c, name, bm, "SMOKE", loc=loc, smooth=False, parent=parent, props={"no_occlude": 1})
    bm = bmesh.new()                                       # polished edge
    for s in (-1, 1):
        box(bm, (w, .03, .06), (0, s * (d / 2 - .015), 0)); box(bm, (.03, d - .06, .06), (s * (w / 2 - .015), 0, 0))
    add(c, name + "_edge", bm, "ALU", bevel=.005, seg=1, parent=o)
    return o


def cell(bm, uv, size, loc, u, v, round_=False):
    before = set(bm.faces)
    cyl(bm, size[0] / 2, size[2], loc, seg=14) if round_ else box(bm, size, loc)
    for f in set(bm.faces) - before:
        for lp in f.loops:
            lp[uv].uv = (u, v)


def build():
    c = begin("e5_archive")
    rnd = random.Random(12)
    W, D = 3.8, 2.8
    bm = bmesh.new()
    box(bm, (5.0, 3.9, .14), (.1, 0, .07)); box(bm, (4.3, 3.3, .14), (0, 0, .21))
    add(c, "plinth", bm, "CERAMIC", bevel=.02, seg=2)
    pg = empty(c, "d_postgresql")
    bm = bmesh.new(); uv = bm.loops.layers.uv.new("UVMap")
    for k, z in enumerate(FLOORS):
        slab(c, f"floor_{k}", W, D, (0, 0, z), pg)
        for i in range(12):
            for j in range(8):
                if rnd.random() < (.16, .26, .34, .62)[k] or (k == 3 and i < 6):
                    continue
                h = rnd.choice((.05, .08, .08, .13, .20))
                cell(bm, uv, (.20, .24, h), (-1.68 + i * .305, -1.16 + j * .33, z + .025 + h / 2), (i + j * .13) / 13.5, z / 3.2)
    add(c, "rec_postgresql", bm, "IVORY", uv=None, smooth=False, parent=pg)
    bm = bmesh.new()
    for x in (-W / 2 + .16, 0, W / 2 - .16):
        for y in (-D / 2 + .14, D / 2 - .14):
            box(bm, (.09, .09, 1.80), (x, y, 1.16))
            for z in FLOORS:
                box(bm, (.15, .15, .10), (x, y, z))
    add(c, "columns", bm, "GRAPHITE", bevel=.008, seg=1, parent=pg)
    bm = bmesh.new(); uv = bm.loops.layers.uv.new("UVMap")  # relations: a key on one floor, its row on another
    for k, (x0, y0, a, x1, y1, b) in enumerate(((-1.4, -1.33, 0, .5, -1.33, 2), (1.2, -1.33, 1, -.6, -1.33, 3), (1.83, -.6, 0, 1.83, .7, 2), (1.83, .2, 1, 1.83, -.9, 3), (-1.83, .5, 0, -1.83, -.7, 2), (-1.83, -.1, 1, -1.83, .9, 3))):
        out = Vector((0, -.16, 0)) if y0 == y1 and abs(y0) > 1.3 else Vector((.16 if x0 > 0 else -.16, 0, 0))
        p, q = Vector((x0, y0, FLOORS[a])), Vector((x1, y1, FLOORS[b]))
        zm = (FLOORS[a] + FLOORS[b]) / 2 + (k % 3 - 1) * .06
        tube(bm, rounded_path([p, p + out, Vector(((p + out).x, (p + out).y, zm)), Vector(((q + out).x, (q + out).y, zm)), q + out, q], .07, 4), .016, 6, uv, k / 6)
    add(c, "relations", bm, "FLOW", uv=None, recalc=False, parent=pg, props={"no_occlude": 1})
    bm = bmesh.new(); frame_xy(bm, W + .5, D + .5, .012)
    add(c, "scan", bm, "SIGNAL", loc=(0, 0, .6), smooth=False, props={"no_occlude": 1})
    # SQLite
    sq = empty(c, "d_sqlite", loc=(-1.05, .10, FLOORS[3] + .03))
    bm = bmesh.new()
    for k in range(5):                                      # pages, bound together
        box(bm, (1.16, 1.16, .20), (0, 0, .13 + k * .225))
    add(c, "sqlite_pages", bm, "CERAMIC", bevel=.016, seg=2, parent=sq)
    bm = bmesh.new()
    for k in range(6):
        box(bm, (1.06, 1.06, .022), (0, 0, .018 + k * .225))
    box(bm, (.30, .03, 1.02), (.30, -.585, .59))
    add(c, "sqlite_spine", bm, "ALU", bevel=.004, seg=1, parent=sq)
    bm = bmesh.new()
    for k in range(5):
        box(bm, (.12, .012, .014), (.30, -.603, .13 + k * .225))
    add(c, "sig_sqlite", bm, "SIGNAL", smooth=False, parent=sq, props={"no_occlude": 1})
    # Supabase
    sb = empty(c, "d_supabase", loc=(1.45, -.25, 0))
    bm = bmesh.new(); uv = bm.loops.layers.uv.new("UVMap")
    for k, (z, w, d, x) in enumerate(((2.62, 3.1, 1.9, .20), (3.12, 2.4, 1.5, .55))):
        slab(c, f"terrace_{k}", w, d, (x, 0, z), sb)
        for i in range(8 - k * 2):
            for j in range(5 - k):
                if rnd.random() < .28:
                    continue
                h = .06 + .10 * rnd.random()
                cell(bm, uv, (.19, 0, h), (x - w / 2 + .28 + i * .36, -d / 2 + .30 + j * .33, z + .025 + h / 2), rnd.random(), z / 3.2, True)
    add(c, "rec_supabase", bm, "ALU", uv=None, parent=sb)
    bm = bmesh.new()
    for k, (z, w, d, x) in enumerate(((2.62, 3.1, 1.9, .20), (3.12, 2.4, 1.5, .55))):
        frame_xy(bm, w + .014, d + .014, .010, (x, 0, z))
    add(c, "sig_supabase", bm, "SIGNAL", smooth=False, parent=sb, props={"no_occlude": 1})
    bm = bmesh.new()
    for x, y in ((-.95, -.75), (-.95, .75), (.25, -.75), (.25, .75)):
        box(bm, (.07, .07, .54), (x, y, 2.34))
    for x, y in ((-.35, -.58), (-.35, .58), (.80, -.58), (.80, .58)):
        box(bm, (.05, .05, .48), (x, y, 2.87))
    add(c, "struts", bm, "TITANIUM", bevel=.006, seg=1, parent=sb)
    return finish(c, ao=dict(dist=.55, rays=20))


def frame_xy(bm, w, d, t, at=(0, 0, 0)):
    x, y, z = at
    for s in (-1, 1):
        box(bm, (w, t, t), (x, y + s * d / 2, z)); box(bm, (t, d, t), (x + s * w / 2, y, z))


result = build()
