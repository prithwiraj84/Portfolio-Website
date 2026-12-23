"""Runner used through Blender MCP: import run; result = run.assets("a01_aperture", ...)"""
import contextlib, importlib, io, json, os, sys, time, traceback
HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)


def assets(*names):
    import lib
    importlib.reload(lib)
    out = []
    for f in names:
        t = time.time()
        try:
            ns = {"__name__": "asset"}
            with contextlib.redirect_stdout(io.StringIO()):
                src = open(os.path.join(HERE, f + ".py"), encoding="utf-8").read()
                exec(compile(src, f, "exec"), ns)
            res = ns["result"]
            out.append({"script": f, "sec": round(time.time() - t, 1), "result": res})
            log = os.path.join(HERE, "..", "manifest.json")
            data = json.load(open(log)) if os.path.exists(log) else {}
            for r in res if isinstance(res, list) else [res]:
                data[r["asset"]] = r
            json.dump(data, open(log, "w"), indent=2, sort_keys=True)
        except Exception:
            out.append({"script": f, "error": traceback.format_exc()[-1400:]})
    return {"assets": out}
