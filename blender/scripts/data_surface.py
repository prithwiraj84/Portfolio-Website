"""Tileable micro-surface maps (FFT-filtered noise, seamless by construction).
  brushed: directional grain for titanium      cast: isotropic mottling for stone/obsidian floors
Outputs a packed ORM-style WebP (G = roughness) and a tangent normal map per surface."""
import os, numpy as np
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../public/textures")
N = 1024; rng = np.random.default_rng(7)
fy, fx = np.meshgrid(np.fft.fftfreq(N) * N, np.fft.fftfreq(N) * N, indexing="ij")
def noise(filt):
    a = np.fft.ifft2(np.fft.fft2(rng.standard_normal((N, N))) * filt).real
    return (a - a.mean()) / a.std()
def normal(h, k):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k
    n = np.dstack([-dx, dy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True); return n
def save(name, rough, h, k, q):
    r = np.clip(rough, 0, 1) * 255
    Image.fromarray(np.dstack([np.full_like(r, 255), r, np.full_like(r, 255)]).astype("u1")).resize((512, 512), Image.LANCZOS).save(f"{OUT}/{name}-rough.webp", quality=q)
    Image.fromarray(((normal(h, k) * .5 + .5) * 255).astype("u1")).resize((512, 512), Image.LANCZOS).save(f"{OUT}/{name}-normal.webp", quality=q)
    print(name, [os.path.getsize(f"{OUT}/{name}-{s}.webp") for s in ("rough", "normal")])
streak = noise(np.exp(-(fx / 5) ** 2 - (fy / 260) ** 2) * (np.abs(fy) > 3)); fine = noise(np.exp(-(fx / 22) ** 2 - (fy / 420) ** 2))
r = np.hypot(fx, fy); cloud = noise(np.exp(-(r / 7) ** 2)); smudge = noise(1 / (1 + (r / 3) ** 2.2))
save("brushed", .80 + .035 * streak + .02 * cloud, streak + .5 * fine, .016, 84)
grain = noise(np.exp(-(r / 190) ** 2) * (r > 24)); mott = noise(1 / (1 + (r / 5) ** 2.4)); scr = noise(np.exp(-((fx + fy * .3) / 60) ** 2 - ((fy - fx * .3) / 4) ** 2))
save("cast", .72 + .028 * mott + .022 * grain + .03 * np.maximum(scr - 1.6, 0), .5 * grain + mott * .8, .055, 84)
# Floor: 4 x 4 honed slabs per tile, each finished slightly differently, with open joints
n4 = N // 4; idx = np.arange(N); cx, cy = np.meshgrid(idx // n4, idx // n4); tone = rng.uniform(-.075, .075, (4, 4))[cy, cx]
ex = np.minimum(idx % n4, n4 - 1 - idx % n4); jd = np.minimum(*np.meshgrid(ex, ex)); joint = np.clip(1 - jd / 2.6, 0, 1)
save("floor", np.clip(.42 + tone + .035 * mott + .018 * grain + .05 * np.maximum(scr - 1.2, 0) + .5 * joint, 0, 1), -14 * np.clip(1 - jd / 4., 0, 1) + .25 * grain + mott * .5, .06, 86)
