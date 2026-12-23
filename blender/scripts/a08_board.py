"""
BOARD — ESP32 NAS. The actual device enlarged to architectural scale: an ESP32 dev
kit wired over SPI to a microSD module (CS 5, MOSI 23, MISO 19, SCK 18), serving
three role terminals over its own access point.
"""
from lib import *


def flat_text(c, name, s, size, loc, mat="IVORY", h=0.02, parent=None, align="CENTER"):
    bm = text_mesh(s, "IBMPlexMono-Medium.ttf", size, h, align=align, res=3)
    bmesh.ops.transform(bm, matrix=Matrix.Rotation(-math.pi / 2, 4, "X"), verts=bm.verts)
    return add(c, name, bm, mat, loc=loc, smooth=False, uv=None, recalc=False, props={"no_occlude": 1})


def build():
    c = begin("board")
    # --- ESP32 dev kit ---------------------------------------------------
    L, W = 11.0, 5.6
    bm = bmesh.new(); box(bm, (L, W, 0.22))
    add(c, "pcb", bm, "OBSIDIAN", loc=(0, 0, 0.75), bevel=0.05, seg=2)
    top = 0.86
    bm = bmesh.new(); box(bm, (3.7, 3.5, 0.12), (-2.9, 0, top + .06))
    add(c, "module", bm, "GRAPHITE", bevel=0.02, seg=1)
    bm = bmesh.new(); box(bm, (3.0, 3.1, 0.34), (-2.6, 0, top + .26))
    add(c, "shield", bm, "TITANIUM", bevel=0.06, seg=3)
    flat_text(c, "t_shield", "ESP32", 0.62, (-2.6, 0.18, top + .435), "GRAPHITE")
    flat_text(c, "t_shield2", "WROOM-32", 0.26, (-2.6, -0.42, top + .435), "GRAPHITE")
    bm = bmesh.new()                                         # meandered PCB antenna
    uv = bm.loops.layers.uv.new("UVMap")
    pts = [(-4.62, -1.5, top + .15)]
    for i in range(7):
        y = -1.5 + i * 0.44
        x0, x1 = (-4.62, -4.22) if i % 2 == 0 else (-4.22, -4.62)
        pts += [(x1, y, top + .15), (x1, y + .44, top + .15)]
    tube(bm, pts, 0.035, 5, uv, 0.0)
    add(c, "antenna", bm, "FLOW", uv=None, recalc=False)
    bm = bmesh.new()                                         # header pins + sockets
    for s in (-1, 1):
        box(bm, (10.2, 0.5, 0.5), (0, s * 2.45, 0.40))
    add(c, "sockets", bm, "GRAPHITE", bevel=0.02, seg=1)
    bm = bmesh.new()
    for s in (-1, 1):
        for i in range(19):
            x = -4.77 + i * 0.53
            box(bm, (0.14, 0.14, 1.5), (x, s * 2.45, 0.62))
            cyl(bm, 0.17, 0.05, (x, s * 2.45, top + .02), seg=12)
    add(c, "pins", bm, "TITANIUM", smooth=False)
    bm = bmesh.new(); box(bm, (1.5, 1.7, 0.66), (4.95, 0, top + .33))
    add(c, "usb", bm, "TITANIUM", bevel=0.12, seg=3)
    bm = bmesh.new(); box(bm, (0.2, 1.3, 0.36), (5.66, 0, top + .33))
    add(c, "usb_in", bm, "OBSIDIAN", smooth=False)
    bm = bmesh.new()
    for x, y, w, d, h in [(1.2, 0.7, 1.0, 1.0, .20), (2.9, -0.8, 0.8, 0.55, .2), (0.9, -1.1, .55, .4, .16), (2.7, .95, .5, .9, .22), (2.0, -1.5, .3, .2, .12)]:
        box(bm, (w, d, h), (x, y, top + h / 2))
    add(c, "chips", bm, "GRAPHITE", bevel=0.02, seg=1)
    bm = bmesh.new()
    rnd = random.Random(5)
    for i in range(26):
        x, y = rnd.uniform(0.1, 4.0), rnd.choice([-1.85, -1.65, 1.65, 1.85, 0.0, -.3])
        box(bm, (0.2, 0.11, 0.08) if rnd.random() < .5 else (0.11, 0.2, 0.08), (x, y, top + .04))
    add(c, "passives", bm, "IVORY", smooth=False)
    bm = bmesh.new()
    for y in (-1.45, 1.45):
        box(bm, (.55, .55, .22), (4.45, y, top + .11)); cyl(bm, .15, .16, (4.45, y, top + .28), seg=20)
    add(c, "buttons", bm, "TITANIUM", bevel=0.015, seg=1)
    bm = bmesh.new(); box(bm, (.22, .13, .10), (3.6, 1.55, top + .05))
    add(c, "led", bm, "SIGNAL")

    # --- microSD module ----------------------------------------------------
    sx, sy = -10.6, -3.2
    bm = bmesh.new(); box(bm, (4.0, 4.4, 0.2), (sx, sy, 0.6))
    add(c, "sd_pcb", bm, "OBSIDIAN", bevel=0.05, seg=2)
    bm = bmesh.new(); box(bm, (2.7, 2.7, 0.32), (sx - .35, sy - .2, .86))
    add(c, "sd_slot", bm, "TITANIUM", bevel=0.05, seg=2)
    bm = bmesh.new()
    prism(bm, [(-1.0, -1.35), (1.0, -1.35), (1.0, .9), (.72, 1.2), (.72, 1.35), (-1.0, 1.35)], -.06, .06, "XY")
    add(c, "sd_card", bm, "IVORY", loc=(sx - .35, sy - 1.9, .86), bevel=0.03, seg=2)
    bm = bmesh.new(); box(bm, (0.5, 3.4, .45), (sx + 1.65, sy, .84))
    add(c, "sd_head", bm, "GRAPHITE", bevel=0.02, seg=1)
    # SPI bus: four routed conductors, real pin assignments
    for k, (lab, pin, gx) in enumerate([("CS", "5", -1.06), ("MOSI", "23", -4.24), ("MISO", "19", -2.12), ("SCK", "18", -1.59)]):
        y0 = sy + 1.2 - k * 0.8
        lane = -4.05 - k * 0.42
        pts = rounded_path([(sx + 1.95, y0, .88), (sx + 2.9 + k * .35, y0, .88), (sx + 2.9 + k * .35, lane, .5), (gx, lane, .5), (gx, -2.75, .5), (gx, -2.6, .62)], .32)
        bm = bmesh.new()
        uv = bm.loops.layers.uv.new("UVMap")
        tube(bm, pts, .062, 8, uv, k * .27)
        add(c, f"spi_{k}", bm, "FLOW", uv=None, recalc=False)
        flat_text(c, f"t_spi_{k}", f"{lab} {pin}", .24, (gx + .1, lane + .1, .56), align="LEFT")

    # --- storage: files as a city of slabs behind the board -----------------
    bm, b2 = bmesh.new(), bmesh.new()
    for i in range(15):
        for j in range(4):
            if rnd.random() < .84:
                h = .3 + 2.1 * rnd.random() ** 2.2 * (1 + j * .5)
                tgt = b2 if rnd.random() < .16 else bm
                box(tgt, (.86, .62, h), (-8.4 + i * 1.15, 5.2 + j * .95, h / 2))
    add(c, "blocks", bm, "GRAPHITE", bevel=.025, seg=1)
    add(c, "blocks_iv", b2, "IVORY", bevel=.025, seg=1)

    # --- three role terminals on the access point -----------------------------
    for k, (role, x, y, mat, h) in enumerate([("ADMIN", 11.2, 3.0, "IVORY", 2.0), ("USER", 12.4, -1.4, "TITANIUM", 1.4), ("VIEWER", 10.6, -5.6, "GRAPHITE", .9)]):
        bm = bmesh.new()
        for i in range(3 - k):                               # privilege = number of tiers
            box(bm, (2.4 - i * .55, 2.4 - i * .55, .42), (x, y, .21 + i * .44))
        add(c, f"role_{k}", bm, mat, bevel=.04, seg=2)
        z = .42 + (2 - k) * .44
        flat_text(c, f"t_role_{k}", role, .34, (x, y - 1.75, .02))
        bm = bmesh.new(); box(bm, (.34, .34, .05), (x, y, z + .03))
        add(c, f"role_led_{k}", bm, "SIGNAL")
        bm = bmesh.new()
        uv = bm.loops.layers.uv.new("UVMap")
        tube(bm, rounded_path([(5.7, .2 - k * .2, .12), (7.2 + k * .3, .2 - k * .2, .12), (7.2 + k * .3, y, .12), (x - 1.3, y, .12)], .5), .05, 6, uv, k * .31)
        add(c, f"net_{k}", bm, "FLOW", uv=None, recalc=False)
    return finish(c, ao=dict(dist=1.4, rays=20, floor=0.0))


result = build()
