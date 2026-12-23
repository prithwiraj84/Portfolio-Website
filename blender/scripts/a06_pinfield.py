"""
PINFIELD — AI Humanizer Pro. A pin screen that re-forms the same word: first in a
monospaced machine voice, then in a human italic. Pins are instanced by the runtime
from height fields sampled here off real extruded type.
"""
from lib import *
from array import array

COLS, ROWS, P = 116, 40, 0.1


def sample(word, font, width, dy=0.0):
    bm = text_mesh(word, font, 1.0, 0.2)
    xs = [v.co.x for v in bm.verts]; zs = [v.co.z for v in bm.verts]
    k = width / (max(xs) - min(xs))
    cx, cz = (max(xs) + min(xs)) / 2, (max(zs) + min(zs)) / 2
    for v in bm.verts:
        v.co = Vector(((v.co.x - cx) * k, v.co.y, (v.co.z - cz) * k + dy))
    tree = BVHTree.FromBMesh(bm)
    out = []
    S = 4
    for j in range(ROWS):
        for i in range(COLS):
            hit = 0
            for a in range(S):
                for b in range(S):
                    x = (i - (COLS - 1) / 2 + (a + .5) / S * 1.5 - .75) * P
                    z = (j - (ROWS - 1) / 2 + (b + .5) / S * 1.5 - .75) * P
                    if tree.ray_cast(Vector((x, -5, z)), Vector((0, 1, 0)))[0] is not None:
                        hit += 1
            out.append(hit / (S * S))
    bm.free()
    return out


def build():
    c = begin("pinfield")
    mono = sample("human", "IBMPlexMono-Medium.ttf", 10.0)
    serif = sample("human", "InstrumentSerif-Italic.ttf", 9.6)
    data = array("B", [int(round(255 * v)) for v in mono + serif])
    with open(os.path.join(OUT_DATA, "pinfield.bin"), "wb") as f:
        data.tofile(f)
    W, H = COLS * P, ROWS * P
    bm = bmesh.new()
    r = 0.046
    prof = [(r * math.cos(TAU * (i + .5) / 6), r * math.sin(TAU * (i + .5) / 6)) for i in range(6)]
    tip = [(x * .72, z * .72) for x, z in prof]
    A = [bm.verts.new((x, 1.0, z)) for x, z in prof]
    B = [bm.verts.new((x, 0.02, z)) for x, z in prof]
    C = [bm.verts.new((x, 0.0, z)) for x, z in tip]
    for i in range(6):
        j = (i + 1) % 6
        bm.faces.new((A[i], A[j], B[j], B[i])); bm.faces.new((B[i], B[j], C[j], C[i]))
    bm.faces.new(C)
    add(c, "pin", bm, "TITANIUM", loc=(0, 0, 6), smooth=False, props={"no_occlude": 1})
    bm = bmesh.new()
    t, d = 0.34, 1.5
    for s in (-1, 1):
        box(bm, (W + t * 2 + 0.1, d, t), (0, 0.55, s * (H / 2 + t / 2 + .05)))
        box(bm, (t, d, H + 0.1), (s * (W / 2 + t / 2 + .05), 0.55, 0))
    add(c, "bezel", bm, "GRAPHITE", bevel=0.03, seg=2)
    bm = bmesh.new()
    for s in (-1, 1):
        for i in range(9):
            cyl(bm, 0.05, 0.05, ((i - 4) * W / 8.2, -0.21, s * (H / 2 + t / 2 + .05)), "Y", 6)
    add(c, "screws", bm, "TITANIUM", bevel=0.008, seg=1)
    bm = bmesh.new(); box(bm, (W + .1, 0.05, H + .1), (0, 1.1, 0))
    add(c, "back", bm, "OBSIDIAN", smooth=False)
    return finish(c, ao=dict(dist=0.5, rays=16))


result = build()
