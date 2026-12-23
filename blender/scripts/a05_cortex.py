"""
CORTEX — Omnivra. A central intelligence orchestrating six departments, each a dome
of worker agents. ~420 nodes, all wired.

  nucleus / nucleus_cage   central orchestrator
  hub_0..5                 department hubs (frontend, backend, database, devops, qa, marketing)
  trunks                   FLOW: orchestrator <-> hub buses
  filaments                FLOW: hub <-> worker and worker <-> worker links
  nodes_metal/glass/signal merged worker nodes
"""
from lib import *

HUBS = [(-5.6, -1.2, 2.5), (-3.3, 2.2, -3.6), (0.4, -2.6, 5.0), (3.6, 1.6, -4.0), (6.0, -1.6, 1.4), (-0.2, 4.2, 1.2)]


def build(lod=0):
    c = begin("cortex" if lod == 0 else "cortex_lo")
    rnd = random.Random(21)
    per = 68 if lod == 0 else 30
    fil, tr = bmesh.new(), bmesh.new()
    fuv, tuv = fil.loops.layers.uv.new("UVMap"), tr.loops.layers.uv.new("UVMap")
    nodes = {"metal": bmesh.new(), "glass": bmesh.new(), "signal": bmesh.new()}
    O = Vector((0, 0, 0))
    for h, p in enumerate(HUBS):
        p = Vector(p)
        out = p.normalized()
        side = out.orthogonal().normalized()
        for k in range(3):                                   # three-core bus per department
            q = Matrix.Rotation(TAU * k / 3, 3, out) @ side
            pts = bezier(q * 0.55 + out * 0.8, out * 2.4 + q * 1.2, p - out * 2.0 + q * 0.7, p + q * 0.22, 26 if lod == 0 else 12)
            tube(tr, pts, 0.040, 8 if lod == 0 else 5, tuv, (h + k / 3) / 6)
        # worker dome: Fibonacci cap in three shells facing away from the core
        ws = []
        for i in range(per):
            t = (i + .5) / per
            z = 1 - 1.35 * t
            a = i * math.pi * (3 - math.sqrt(5))
            r = math.sqrt(max(0, 1 - z * z))
            d = out * z + (side * math.cos(a) + out.cross(side) * math.sin(a)) * r
            shell = (1.35, 1.95, 2.5)[i % 3] * (1 + 0.07 * rnd.uniform(-1, 1))
            w = p + d * shell
            ws.append(w)
            kind = "signal" if rnd.random() < 0.085 else ("glass" if i % 3 == 2 and rnd.random() < 0.5 else "metal")
            size = {"signal": 0.040, "glass": 0.105, "metal": 0.040 + 0.050 * rnd.random()}[kind]
            ico(nodes[kind], size, w, 2 if lod == 0 and kind == "glass" else 1)
            mid = p + d * shell * 0.5 + out * 0.12
            tube(fil, bezier(p + d * 0.36, mid, mid, w, 6 if lod == 0 else 3), 0.0075, 4 if lod == 0 else 3, fuv, rnd.random(), cap=False)
        for i, w in enumerate(ws):                           # lateral links between neighbours
            near = sorted(range(len(ws)), key=lambda j: (ws[j] - w).length)[1:3]
            for j in near:
                if j > i:
                    tube(fil, [w, ws[j]], 0.0052, 3, fuv, rnd.random(), cap=False)
        bm = bmesh.new()
        lathe(bm, rect(0.30, 0.40, -0.05, 0.05), seg=40, axis="Z")
        lathe(bm, rect(0.44, 0.47, -0.11, 0.11), seg=40, axis="Z")
        ob = add(c, f"hub_{h}", bm, "TITANIUM", loc=p, bevel=0.012, seg=2)
        ob.rotation_mode = "QUATERNION"
        ob.rotation_quaternion = out.to_track_quat("Z", "Y")
        bm = bmesh.new(); ico(bm, 0.24, sub=1)
        add(c, f"hubcore_{h}", bm, "GRAPHITE", bevel=0.02, seg=2, angle=10, parent=ob)
    add(c, "trunks", tr, "FLOW", uv=None, recalc=False)
    add(c, "filaments", fil, "FLOW", uv=None, recalc=False, props={"no_occlude": 1})
    add(c, "nodes_metal", nodes["metal"], "TITANIUM")
    add(c, "nodes_glass", nodes["glass"], "GLASS", props={"no_occlude": 1})
    add(c, "nodes_signal", nodes["signal"], "SIGNAL", props={"no_occlude": 1})
    bm = bmesh.new(); ico(bm, 0.78, sub=2)
    add(c, "nucleus", bm, "GRAPHITE", bevel=0.02, seg=1, angle=5)
    bm = bmesh.new()
    b2 = bmesh.new(); ico(b2, 1.12, sub=1)
    for e in b2.edges:
        a, b = e.verts[0].co, e.verts[1].co
        x = (b - a).normalized(); n = ((a + b) / 2).normalized(); y = n.cross(x).normalized()
        box(bm, ((b - a).length + .03, 0.05, 0.09), (a + b) / 2, Matrix((x, y, n)).transposed())
    b2.free()
    add(c, "nucleus_cage", bm, "TITANIUM", bevel=0.01, seg=1)
    bm = bmesh.new(); lathe(bm, rect(0.80, 0.83, -0.02, 0.02), seg=64, axis="Z")
    add(c, "nucleus_ring", bm, "SIGNAL", props={"no_occlude": 1})
    return finish(c, ao=dict(dist=0.6, rays=12, strength=0.8))


result = [build(0), build(1)]
