"""
CONSOLE — the engineering toolkit as a machinist's tray. Every technology is a
machined key engraved with its own name, racked with its discipline. Key nodes are
named k_<slug>; the runtime raises them on hover/selection.
"""
from lib import *

ROWS = [
    [("PROGRAMMING", ["C", "Python", "Java", "JavaScript", "TypeScript"]), ("FRONTEND", ["React", "Next.js", "HTML", "CSS"])],
    [("BACKEND", ["FastAPI", "Flask", "Node.js"]), ("AI", ["LangGraph", "Groq", "OpenAI", "Anthropic", "Gemini", "OpenRouter"])],
    [("DATABASE", ["PostgreSQL", "SQLite", "Supabase"]), ("CLOUD & DEVOPS", ["AWS", "Oracle Cloud", "Docker", "GitHub CI/CD"]), ("DATA", ["Power BI", "MS Excel"])],
]
MAT = {"PROGRAMMING": "TITANIUM", "FRONTEND": "IVORY", "BACKEND": "GRAPHITE", "AI": "TITANIUM",
       "DATABASE": "GRAPHITE", "CLOUD & DEVOPS": "TITANIUM", "DATA": "IVORY"}


def slug(s):
    return "".join(ch if ch.isalnum() else "-" for ch in s.lower()).strip("-")


def label(s, size, h=.03):
    bm = text_mesh(s, "HostGrotesk-500.ttf", size, h, align="CENTER", res=2)
    bmesh.ops.transform(bm, matrix=Matrix.Rotation(-math.pi / 2, 4, "X"), verts=bm.verts)
    ys = [v.co.y for v in bm.verts]
    return bm


def build():
    c = begin("console")
    KH, D, GAP, PAD, TG = .62, 1.7, .10, .26, .38
    y = 3.0
    for row in ROWS:
        widths = [[max(1.25, .30 * len(t) + .55) for t in ts] for _, ts in row]
        trays = [sum(w) + GAP * (len(w) - 1) + PAD * 2 for w in widths]
        x = -(sum(trays) + TG * (len(trays) - 1)) / 2
        for (name, ts), ws, tw in zip(row, widths, trays):
            cx = x + tw / 2
            bm = bmesh.new()                                 # tray: base + rim
            box(bm, (tw, D + PAD * 2 + .5, .16), (0, -.25, -.06))
            for s in (-1, 1):
                box(bm, (.09, D + PAD * 2 + .5, .5), (s * (tw / 2 - .045), -.25, .18))
                # the front rim is low so the engraved cluster name reads from the camera
                box(bm, (tw, .09, .5 if s > 0 else .16), (0, -.25 + s * (D / 2 + PAD + .25 - .045), .18 if s > 0 else .01))
            add(c, f"tray_{slug(name)}", bm, "OBSIDIAN", loc=(cx, y, 0), bevel=.02, seg=1)
            bm = label(name, .24, .02)
            xs = [v.co.x for v in bm.verts]
            off = -tw / 2 + PAD - min(xs)
            for v in bm.verts:
                v.co.x += off
            add(c, f"label_{slug(name)}", bm, "IVORY", loc=(cx, y - D / 2 - PAD - .14, .05), smooth=False, uv=None, recalc=False, props={"no_occlude": 1})
            kx = x + PAD
            for t, w in zip(ts, ws):
                m = MAT[name]
                bm = bmesh.new(); box(bm, (w, D, KH), (0, 0, KH / 2))
                k = add(c, f"k_{slug(t)}", bm, m, loc=(kx + w / 2, y, .05), bevel=.05, seg=2, uv_scale=.5, props={"tech": t, "cluster": name})
                bm = label(t, .36)
                add(c, f"n_{slug(t)}", bm, "IVORY" if m == "GRAPHITE" else "GRAPHITE", loc=(0, -.10, KH + .004), smooth=False, uv=None, recalc=False, parent=k, props={"no_occlude": 1})
                bm = bmesh.new(); box(bm, (w - .4, .045, .02), (0, D / 2 - .2, KH + .004))
                add(c, f"s_{slug(t)}", bm, "SIGNAL", smooth=False, parent=k, props={"no_occlude": 1})
                kx += w + GAP
            x += tw + TG
        y -= D + PAD * 2 + .5 + .3
    return finish(c, ao=dict(dist=.7, rays=20))


result = build()
