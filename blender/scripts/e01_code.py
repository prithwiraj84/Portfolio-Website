"""
CODE — programming, as a compositor would set it. Five lines of type metal, one real
line in each language, held between two laminated braces. Line nodes are l_<slug>; each
carries `end`, where the caret waits.
"""
from lib import *

MONO = "IBMPlexMono-Medium.ttf"
LINES = [("c", "int *p = &x;", 0.0, -.30), ("python", "def run(self):", .42, .22), ("java", "new Thread();", .84, -.12),
         ("javascript", "() => render", .42, .34), ("typescript", "type Id<T>", 0.0, -.02)]
SIZE, PITCH = .40, .70


def glyph(c, name, s, size, depth, mat, loc=(0, 0, 0), bevel=.012, res=3, bres=1, parent=None, center=True, **props):
    bm = text_mesh(s, MONO, size, depth, bevel, res=res, bres=bres)
    if center:
        xs, zs = [v.co.x for v in bm.verts], [v.co.z for v in bm.verts]
        off = Vector(((min(xs) + max(xs)) / 2, 0, (min(zs) + max(zs)) / 2))
        for v in bm.verts:
            v.co -= off
    ob = soften(add(c, name, bm, mat, loc=loc, parent=parent, props=props))
    while ob.data.uv_layers:                                                # type is untextured: no coordinates to ship
        ob.data.uv_layers.remove(ob.data.uv_layers[0])
    return ob


def build():
    c = begin("e1_code")
    for side, ch, x in (("open", "{", -2.95), ("close", "}", 2.95)):
        for k, mat in enumerate(("TITANIUM", "CERAMIC", "TITANIUM")):       # laminated: three plates, one brace
            glyph(c, f"{side}_{k}", ch, 4.3, .17, mat, (x, (k - 1) * .27, 2.55), bevel=.028, res=4, bres=1)
    top = 2.55 + PITCH * 2
    for i, (slug, text, indent, dy) in enumerate(LINES):
        n = len(text) * SIZE * .6
        z = top - i * PITCH
        x0 = -1.98 + indent
        o = empty(c, f"l_{slug}", loc=(x0, dy, z))
        o["end"] = n + .16
        bm = bmesh.new()                                                    # slug: body, foot, nick
        prism(bm, [(0, -.24), (.05, -.29), (.17, -.29), (.17, -.20), (.36, -.20), (.36, -.29), (.50, -.29), (.55, -.24), (.55, .25), (0, .25)], 0, n + .34, "XZ")
        bmesh.ops.transform(bm, matrix=Matrix(((0, 1, 0, -.12), (1, 0, 0, 0), (0, 0, 1, 0), (0, 0, 0, 1))), verts=bm.verts)
        add(c, f"slug_{slug}", bm, "CERAMIC", bevel=.014, seg=2, parent=o)
        g = glyph(c, f"type_{slug}", text, SIZE, .11, "ALU", (.05, -.045, -.105), bevel=.006, res=1, bres=0, parent=o, center=False)
        g["no_occlude"] = 1
        bm = bmesh.new()                                                    # the line's own rule, lit when chosen
        box(bm, (n + .20, .014, .014), ((n + .34) / 2, -.008, -.215))
        add(c, f"sig_{slug}", bm, "SIGNAL", smooth=False, parent=o, props={"no_occlude": 1})
    bm = bmesh.new(); box(bm, (.17, .05, .36), (.085, -.045, 0))
    add(c, "caret", bm, "SIGNAL", smooth=False, props={"no_occlude": 1})
    for k, (s, size, loc, rz, ry, mat) in enumerate([(";", 1.5, (2.2, -1.5, .62), .5, .25, "TITANIUM"), ("[", 1.25, (-3.95, .9, 4.35), .7, -.3, "ALU"),
                                                    ("=>", 1.0, (3.95, 1.0, 4.35), -.55, .16, "ALU"), ("*", 1.1, (-3.75, -1.0, .7), -.4, .3, "TITANIUM"), ("#", .8, (.7, 1.3, .42), .3, -.2, "TITANIUM")]):
        g = glyph(c, f"frag_{k}", s, size, .20, mat, loc, bevel=.02, res=3)
        g.rotation_euler = (0, ry, rz)
        g["no_occlude"] = 1
    return finish(c, ao=dict(dist=.8, rays=20))


result = build()
