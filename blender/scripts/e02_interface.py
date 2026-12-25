"""
INTERFACE — a web page taken apart on an optical bench. Four plates share one layout:
window (Next.js), components (React), column grid (CSS), document skeleton (HTML).
Layer nodes are p_<slug>; the runtime slides them along the track.
"""
from lib import *

W, H, ZC = 4.3, 2.9, 2.15
Y = {"next-js": -1.35, "react": -.45, "css": .45, "html": 1.35}
TILES = [(-1.62, -.17, .78, 2.22), (.42, .42, 2.98, 1.04), (-.66, -.83, .82, .90), (.42, -.83, .98, .90), (1.50, -.83, .82, .90)]


def plate(c, slug):
    p = empty(c, f"p_{slug}", loc=(0, Y[slug], ZC))
    bm = bmesh.new()                                       # carrier: foot on the track, two uprights
    box(bm, (.62, .16, .12), (0, 0, -ZC + .21))
    for s in (-1, 1):
        box(bm, (.05, .05, ZC - H / 2 - .22), (s * .20, 0, -(ZC + H / 2) / 2 - .12))
    box(bm, (1.5, .07, .05), (0, 0, -H / 2 - .02))
    add(c, f"foot_{slug}", bm, "GRAPHITE", bevel=.01, seg=1, parent=p)
    bm = bmesh.new(); box(bm, (W - .5, .012, .012), (0, -.055, -H / 2 + .012))
    add(c, f"sig_{slug}", bm, "SIGNAL", smooth=False, parent=p, props={"no_occlude": 1})
    return p


def build():
    c = begin("e2_interface")
    # -- the window
    p = plate(c, "next-js")
    bm = bmesh.new()
    frame(bm, W, H, .17, .055, -.05, .05, 6)
    box(bm, (W - .1, .05, .022), (0, 0, H / 2 - .40))
    frame(bm, 2.1, .19, .09, .018, -.03, .03, 5, cz=H / 2 - .225)
    for i in range(3):
        cyl(bm, .052, .07, (-W / 2 + .26 + i * .17, 0, H / 2 - .225), "Y", 20)
    add(c, "window", bm, "ALU", bevel=.006, seg=1, parent=p)
    bm = bmesh.new(); box(bm, (W - .1, .02, .34), (0, .01, H / 2 - .225))
    add(c, "titlebar", bm, "SMOKE", smooth=False, parent=p, props={"no_occlude": 1})
    bm = bmesh.new(); box(bm, (.62, .012, .02), (-.62, -.01, H / 2 - .225))
    add(c, "address", bm, "SIGNAL", smooth=False, parent=p, props={"no_occlude": 1})
    # -- components
    p = plate(c, "react")
    for i, (x, z, w, h) in enumerate(TILES):
        bm = bmesh.new(); prism(bm, rrect(w - .03, h - .03, .09, 5), -.022, .022)
        t = add(c, f"tile_{i}", bm, "SMOKE", loc=(x, 0, z), smooth=False, parent=p, props={"no_occlude": 1})
        bm = bmesh.new()
        frame(bm, w, h, .10, .020, -.045, .045, 5)
        if i == 0:                                         # sidebar: avatar and links
            cyl(bm, .15, .05, (0, -.04, .78), "Y", 28)
            for k in range(5):
                box(bm, (.46 - .07 * (k % 3), .03, .035), (-.02, -.04, .40 - k * .20))
        elif i == 1:                                       # hero: headline and a call to action
            for k, l in enumerate((1.5, 1.05)):
                box(bm, (l, .03, .10), (-1.27 + l / 2, -.04, .25 - k * .20))
            prism(bm, rrect(.56, .17, .08, 4, -.99, -.24), -.055, -.01)
            frame(bm, .84, .70, .07, .016, -.05, -.01, 4, cx=.92)
        else:                                              # cards: a figure and two lines
            for k in range(4):
                if i == 3:
                    box(bm, (.09, .03, .12 + .09 * ((k * 3) % 4)), (-.27 + k * .18, -.04, .02 + .045 * ((k * 3) % 4)))
            if i != 3:
                cyl(bm, .13, .04, (-.16 if i == 2 else .16, -.04, .16), "Y", 24)
            box(bm, (.52, .03, .03), (-.02, -.04, -.20)); box(bm, (.36, .03, .03), (-.10, -.04, -.29))
        add(c, f"ink_{i}", bm, "ALU", bevel=0, parent=t)
    # -- the twelve-column grid
    p = plate(c, "css")
    bm = bmesh.new()
    cw = (W - .3) / 12
    for i in range(12):
        box(bm, (cw - .10, .035, H - .34), (-(W - .3) / 2 + cw * (i + .5), 0, .02))
    add(c, "columns", bm, "SMOKE", smooth=False, parent=p, props={"no_occlude": 1})
    bm = bmesh.new()
    prism(bm, rrect(cw * 5 - .10, .84, .20, 8, -(W - .3) / 2 + cw * 2.5, .62), -.05, .05)
    prism(bm, rrect(cw * 3 - .10, .84, .42, 10, (W - .3) / 2 - cw * 1.5, -.60), -.05, .05)
    add(c, "shapes", bm, "IVORY", bevel=.012, seg=2, parent=p)
    bm = bmesh.new()
    for z in (H / 2 - .09, -H / 2 + .10):
        box(bm, (W - .3, .03, .012), (0, 0, z))
        for i in range(13):
            box(bm, (.012, .03, .10), (-(W - .3) / 2 + cw * i, 0, z))
    add(c, "ruler", bm, "TITANIUM", smooth=False, parent=p)
    # -- the skeleton
    p = plate(c, "html")
    bm = bmesh.new()
    boxes = [(0, 0, W - .1, H - .1), (0, 1.13, W - .4, .34), (-1.62, -.12, .70, 1.88), (.42, .42, 2.98, .80), (0, -1.24, W - .4, .20)]
    boxes += [(x, -.56, .82, .72) for x in (-.66, .42, 1.50)] + [(-.55, .42, .80, .54), (.92, .42, 1.6, .54)]
    for x, z, w, h in boxes:
        for s in (-1, 1):
            box(bm, (w, .05, .022), (x, 0, z + s * h / 2)); box(bm, (.022, .05, h), (x + s * w / 2, 0, z))
        for sx in (-1, 1):                                 # a stud at every corner: one node, one element
            for sz in (-1, 1):
                box(bm, (.06, .09, .06), (x + sx * w / 2, 0, z + sz * h / 2))
    add(c, "skeleton", bm, "TITANIUM", smooth=False, parent=p)
    # -- the bench
    bm = bmesh.new()
    box(bm, (1.05, 4.3, .10), (0, 0, .05))
    add(c, "bench", bm, "CERAMIC", bevel=.02, seg=2)
    bm = bmesh.new()
    for s in (-1, 1):
        box(bm, (.07, 4.1, .06), (s * .20, 0, .13))
    for i in range(41):
        box(bm, (.16 if i % 5 else .28, .012, .008), (.40 if i % 5 else .34, -2 + i * .1, .103))
    add(c, "track", bm, "ALU", smooth=False)
    return finish(c, ao=dict(dist=.5, rays=16))


result = build()
