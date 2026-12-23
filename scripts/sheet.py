"""python scripts/sheet.py out.jpg cols cellWidth a.png b.png ... : contact sheet for visual QA"""
import sys, os
from PIL import Image, ImageDraw
out, cols, W, fs = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4:]
ims = [Image.open(f).convert("RGB") for f in fs]; H = max(int(W * i.height / i.width) for i in ims)
s = Image.new("RGB", (W * cols, H * -(-len(fs) // cols)))
for i, (f, im) in enumerate(zip(fs, ims)):
    im = im.resize((W, int(W * im.height / im.width)), Image.LANCZOS); ImageDraw.Draw(im).text((6, 4), os.path.basename(f), fill=(255, 120, 60)); s.paste(im, (i % cols * W, i // cols * H))
s.save(out, quality=86)
