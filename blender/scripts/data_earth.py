"""Natural Earth 1:50m land (public domain) -> pin globe instance data.
Writes public/models/earth-{hi,lo}.bin : Float32 [x, y, z, height] per land pin (unit sphere, Y-up)."""
import json, math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__))
topo = json.load(open(os.path.join(HERE, "../data/land-50m.json")))
sx, sy = topo["transform"]["scale"]; tx, ty = topo["transform"]["translate"]
arcs = []
for a in topo["arcs"]:
    x = y = 0; out = []
    for dx, dy in a:
        x += dx; y += dy; out.append((x * sx + tx, y * sy + ty))
    arcs.append(out)
def ring(ids):
    pts = []
    for i in ids:
        seg = arcs[i] if i >= 0 else arcs[~i][::-1]
        pts += seg[1:] if pts else seg
    return pts
W, H = 4096, 2048
img = Image.new("L", (W, H), 0); d = ImageDraw.Draw(img)
px = lambda r: [((lon + 180) / 360 * W, (90 - lat) / 180 * H) for lon, lat in r]
geoms = topo["objects"]["land"]; geoms = geoms.get("geometries", [geoms])
for g in geoms:
    for poly in (g["arcs"] if g["type"] == "MultiPolygon" else [g["arcs"]]):
        d.polygon(px(ring(poly[0])), fill=255)
        for hole in poly[1:]:
            d.polygon(px(ring(hole)), fill=0)
mask = np.asarray(img) > 127
inland = np.asarray(img.filter(ImageFilter.GaussianBlur(26)), dtype=np.float32) / 255
# schematic relief: principal mountain systems as (lon, lat) spines with a peak weight
spines = [([(72, 36), (78, 32), (84, 28.5), (92, 28), (97, 28)], 1.0, 4.5), ([(78, 36), (90, 34), (100, 33)], .75, 6),
          ([(-72, 8), (-77, -2), (-76, -12), (-69, -20), (-70, -33), (-72, -48)], .9, 3), ([(-150, 63), (-130, 57), (-118, 49), (-110, 41), (-105, 34)], .7, 5),
          ([(6, 45), (11, 46.5), (15, 47)], .55, 2.5), ([(38, 9), (36, 0), (35, -8), (29, -29)], .5, 4), ([(42, 43), (48, 40), (54, 36), (46, 34)], .5, 3),
          ([(70, 41), (80, 43), (90, 48)], .65, 4), ([(8, 61), (15, 66)], .4, 3), ([(-5, 32), (6, 35)], .4, 2.5), ([(147, -36), (149, -30)], .3, 3), ([(-40, 72)], .6, 11)]
def relief(lon, lat):
    h = 0
    for pts, w, s in spines:
        best = 1e9
        for k in range(max(1, len(pts) - 1)):
            a = pts[k]; b = pts[min(k + 1, len(pts) - 1)]
            c = math.cos(math.radians(lat))
            ax, ay, bx, by = (a[0] - lon) * c, a[1] - lat, (b[0] - lon) * c, b[1] - lat
            dx, dy = bx - ax, by - ay; L = dx * dx + dy * dy
            t = 0 if L == 0 else max(0, min(1, -(ax * dx + ay * dy) / L))
            best = min(best, math.hypot(ax + t * dx, ay + t * dy))
        h = max(h, w * math.exp(-(best / s) ** 2))
    return h
rng = np.random.default_rng(3)
def pins(n, name):
    out = []
    for i in range(n):
        y = 1 - 2 * (i + .5) / n; r = math.sqrt(1 - y * y); a = i * math.pi * (3 - math.sqrt(5))
        x, z = r * math.cos(a), r * math.sin(a)
        lat, lon = math.degrees(math.asin(y)), math.degrees(math.atan2(-z, x))
        u, v = int((lon + 180) / 360 * W) % W, min(H - 1, int((90 - lat) / 180 * H))
        if mask[v, u]:
            out.append((x, y, z, .16 + .34 * inland[v, u] ** 2 * (.7 + .3 * rng.random()) + .9 * relief(lon, lat)))
    p = os.path.join(HERE, "../../public/models", name); np.asarray(out, "<f4").tofile(p); print(name, len(out), os.path.getsize(p))
pins(20000, "earth-hi.bin"); pins(8000, "earth-lo.bin")
