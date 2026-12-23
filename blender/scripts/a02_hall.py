"""
HALL — modular nave the whole journey is built from.

  pier      monolithic wall slab with shadow joints and a recessed reveal
  beam      overhead lintel spanning the nave
  lamp      continuous skylight strip segment (one bay long)
  shaft     square frame for the vertical descent (capabilities)
  portal    threshold frame between rooms
Every module is one bay (6 m) deep and is instanced by the runtime.
"""
from lib import *


def jointed_slab(bm, w, d, h, courses, reveal=0.05, jd=0.05):
    """A stack of blocks with shadow gaps: reads as cast monolith, costs few tris."""
    z = 0
    for c in courses:
        box(bm, (w, d, c - reveal), (0, 0, z + (c - reveal) / 2))
        z += c
    box(bm, (w - jd * 2, d - jd * 2, h), (0, 0, h / 2))


def subdivide_long(bm, target=1.2):
    for _ in range(5):
        es = [e for e in bm.edges if e.calc_length() > target * 1.6]
        if not es:
            break
        bmesh.ops.subdivide_edges(bm, edges=es, cuts=1, use_grid_fill=True)


def build():
    coll = begin("hall")

    bm = bmesh.new()
    jointed_slab(bm, 2.6, 3.4, 17.0, [1.1, 4.4, 4.4, 4.4, 2.7])
    # vertical fin that catches the key light along the nave edge
    box(bm, (0.36, 0.5, 17.0), (-1.48, -1.2, 8.5))
    add(coll, "pier", bm, "OBSIDIAN", bevel=0.03, seg=1)
    o = coll.objects["pier"]
    bm = bmesh.new()
    bm.from_mesh(o.data)
    subdivide_long(bm)
    bm.to_mesh(o.data)
    bm.free()

    bm = bmesh.new()
    box(bm, (26, 0.9, 1.5), (0, 0, 16.2))
    box(bm, (26, 0.5, 0.25), (0, 0, 15.35))
    add(coll, "beam", bm, "GRAPHITE", bevel=0.03, seg=1)

    bm = bmesh.new()
    box(bm, (0.42, 5.0, 0.06), (0, 3.0, 15.1))
    add(coll, "lamp", bm, "LAMP", smooth=False, props={"no_occlude": 1})

    # vertical shaft: chamfered square frame, open centre
    bm = bmesh.new()
    a, b, ch = 9.0, 7.6, 1.6

    def octo(s, c):
        return [(s, -s + c), (s, s - c), (s - c, s), (-s + c, s), (-s, s - c), (-s, -s + c), (-s + c, -s), (s - c, -s)]
    O, I = octo(a, ch), octo(b, ch * 0.7)
    rings = [[bm.verts.new((x, y, z)) for x, y in P] for P, z in ((O, -0.3), (O, 0.3), (I, 0.3), (I, -0.3))]
    for r in range(4):
        A, B = rings[r], rings[(r + 1) % 4]
        for i in range(8):
            j = (i + 1) % 8
            bm.faces.new((A[i], A[j], B[j], B[i]))
    add(coll, "shaft", bm, "GRAPHITE", loc=(60, 0, 0), bevel=0.05, seg=2)
    bm = bmesh.new()
    for s in (-1, 1):
        box(bm, (0.05, 9.0, 0.04), (60 + s * (b + 0.02), 0, -0.32))
    add(coll, "shaft_lamp", bm, "LAMP", smooth=False, props={"no_occlude": 1})

    # threshold portal
    bm = bmesh.new()
    for s in (-1, 1):
        box(bm, (5.0, 1.2, 15), (s * 7.4, 0, 0))
    box(bm, (9.8, 1.2, 4.2), (0, 0, 5.4))
    box(bm, (9.8, 1.2, 4.2), (0, 0, -5.4))
    add(coll, "portal", bm, "OBSIDIAN", loc=(100, 0, 0), bevel=0.05, seg=2)
    o = coll.objects["portal"]
    bm = bmesh.new()
    bm.from_mesh(o.data)
    subdivide_long(bm)
    bm.to_mesh(o.data)
    bm.free()

    for o in coll.objects:
        if o.type == "MESH" and not o.data.uv_layers:
            box_uv(o.data, 0.25)
    return finish(coll, ao=dict(dist=3.2, rays=24, strength=0.9, floor=0.0))


result = build()
