"""contact sheet: python sheet.py out.jpg cols a.png b.png ..."""
import sys
from PIL import Image, ImageDraw
out, cols, fs = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
W, H = 560, 373
s = Image.new("RGB", (W * cols, H * -(-len(fs) // cols)))
for i, f in enumerate(fs):
    im = Image.open(f).convert("RGB").resize((W, H), Image.LANCZOS)
    ImageDraw.Draw(im).text((8, 6), f.replace("\\", "/").split("/")[-1], fill=(255, 220, 160))
    s.paste(im, (i % cols * W, i // cols * H))
s.save(out, quality=88)
