#!/usr/bin/env python3
"""Build the card thumbnails for the paper figures.

Reads every image in images/papers/ and writes an 800x400 WebP of it to
images/papers/thumbs/. A paper points at its thumbnail with `thumb:` in its
front matter; without one the card shows the full `image:`.

Usage: python3 _tools/paper-thumbs.py        (needs Pillow)
"""
import pathlib
from PIL import Image

SRC = pathlib.Path(__file__).resolve().parent.parent / "images" / "papers"
OUT = SRC / "thumbs"
OUT.mkdir(exist_ok=True)

for path in sorted(SRC.iterdir()):
    if path.suffix.lower() not in (".png", ".jpg", ".jpeg"):
        continue
    im = Image.open(path)
    if im.mode in ("RGBA", "LA", "P"):
        # Figures are drawn for a white page, and the card gives them a white mat.
        im = im.convert("RGBA")
        flat = Image.new("RGB", im.size, (255, 255, 255))
        flat.paste(im, mask=im.split()[-1])
        im = flat
    else:
        im = im.convert("RGB")
    im = im.resize((800, 400), Image.LANCZOS)
    out = OUT / (path.stem + ".webp")
    im.save(out, "WEBP", quality=82, method=6)
    print(f"{out.relative_to(SRC.parent.parent)}  {out.stat().st_size // 1024} KB")
