"""
BURR — the narrative object. A 5x5x5 interlocking puzzle cube that comes apart as
the visitor learns how the work is built, and returns at the end with one piece
missing. Each piece has its origin at its own centroid, so the runtime explodes the
cube by scaling centroid positions. `piece_key` is the missing piece.
"""
from lib import *

N, S = 5, 0.64


def partition():
    """Grow 5–8-voxel pieces from seeds; returns {voxel: piece_id}."""
    rnd = random.Random(11)
    c = N // 2
    core = {(x, y, z) for x in (c,) for y in (c,) for z in (c,)}
    free = {(x, y, z) for x in range(N) for y in range(N) for z in range(N)} - core
    dirs = [(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)]
    own, pid = {}, 0

    def nb(v):
        return [(v[0] + d[0], v[1] + d[1], v[2] + d[2]) for d in dirs]

    # The key piece is authored: a clean L on the front top right corner.
    key = [(4, 0, 4), (4, 0, 3), (3, 0, 4), (4, 1, 4)]
    for v in key:
        own[v] = 0
        free.discard(v)
    pid = 1
    while free:
        seed = min(free, key=lambda v: (sum(n in free for n in nb(v)), rnd.random()))
        size, piece = rnd.randint(5, 8), [seed]
        free.discard(seed)
        while len(piece) < size:
            cand = [n for v in piece for n in nb(v) if n in free]
            if not cand:
                break
            # prefer long arms over blobs: fewer neighbours already in the piece
            pick = min(cand, key=lambda v: (sum(n in piece for n in nb(v)), rnd.random()))
            piece.append(pick)
            free.discard(pick)
        if len(piece) < 3:      # merge crumbs into a neighbour
            tgt = next((own[n] for v in piece for n in nb(v) if own.get(n)), None)
            if tgt:
                for v in piece:
                    own[v] = tgt
                continue
        for v in piece:
            own[v] = pid
        pid += 1
    return own, pid


def build():
    coll = begin("burr")
    own, count = partition()
    ids = sorted(set(own.values()))
    mats = ["TITANIUM", "TITANIUM", "GRAPHITE", "TITANIUM", "GRAPHITE", "TITANIUM", "IVORY"]
    faces = {(1, 0, 0): [(1, 0, 0), (1, 1, 0), (1, 1, 1), (1, 0, 1)],
             (-1, 0, 0): [(0, 0, 0), (0, 0, 1), (0, 1, 1), (0, 1, 0)],
             (0, 1, 0): [(0, 1, 0), (0, 1, 1), (1, 1, 1), (1, 1, 0)],
             (0, -1, 0): [(0, 0, 0), (1, 0, 0), (1, 0, 1), (0, 0, 1)],
             (0, 0, 1): [(0, 0, 1), (1, 0, 1), (1, 1, 1), (0, 1, 1)],
             (0, 0, -1): [(0, 0, 0), (0, 1, 0), (1, 1, 0), (1, 0, 0)]}
    half = N * S / 2
    for n, pid in enumerate(ids):
        vox = [v for v, p in own.items() if p == pid]
        ctr = Vector([sum(v[i] + .5 for v in vox) / len(vox) * S - half for i in range(3)])
        bm = bmesh.new()
        for v in vox:
            for d, quad in faces.items():
                if own.get((v[0] + d[0], v[1] + d[1], v[2] + d[2])) == pid:
                    continue
                bm.faces.new([bm.verts.new(Vector([(v[i] + q[i]) * S - half for i in range(3)]) - ctr) for q in quad])
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
        bmesh.ops.dissolve_limit(bm, angle_limit=0.02, verts=bm.verts, edges=bm.edges)
        mat = "SIGNAL" if False else ("IVORY" if pid == 0 else mats[n % len(mats)])
        add(coll, "piece_key" if pid == 0 else f"piece_{n:02d}", bm, mat, loc=ctr, bevel=0.028, seg=2,
            uv_scale=0.5, props={"voxels": len(vox)})
    bm = bmesh.new()
    box(bm, (S * .92,) * 3)
    add(coll, "core", bm, "SIGNAL", bevel=0.06, seg=2)
    return finish(coll, ao=dict(dist=0.9, rays=24, isolate=True, strength=0.9))


result = build()
