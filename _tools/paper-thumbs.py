#!/usr/bin/env python3
"""Build the card thumbnails for the paper figures.

Reads the images in images/papers/ and writes an 800x400 WebP of each to
images/papers/thumbs/. A paper points at its thumbnail with `thumb:` in its
front matter; without one the card shows the full `image:`.

Usage: python3 _tools/paper-thumbs.py [name ...]        (needs Pillow)

With no names, every image gets a thumbnail. With names (file names without
the extension, e.g. 26-catai-chiea), only those do, so adding a paper leaves
the other thumbnails as they are.
"""
import io
import pathlib
import sys
from PIL import Image, ImageCms

SRC = pathlib.Path(__file__).resolve().parent.parent / "images" / "papers"
OUT = SRC / "thumbs"
OUT.mkdir(exist_ok=True)
ONLY = set(sys.argv[1:])

def flat(im):
    """The picture as a page shows it: its colours in sRGB (a screenshot has
    those of the screen it was taken on, and a copy that lost its profile
    would show them duller), and on white, which figures are drawn for."""
    icc = im.info.get("icc_profile")
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        ground = Image.new("RGB", im.size, (255, 255, 255))
        ground.paste(im, mask=im.split()[-1])
        im = ground
    else:
        im = im.convert("RGB")
    if icc:
        try:
            im = ImageCms.profileToProfile(im, ImageCms.ImageCmsProfile(io.BytesIO(icc)), ImageCms.createProfile("sRGB"))
        except ImageCms.PyCMSError:
            pass
    return im


for path in sorted(SRC.iterdir()):
    if path.suffix.lower() not in (".png", ".jpg", ".jpeg"):
        continue
    if ONLY and path.stem not in ONLY:
        continue
    im = flat(Image.open(path))
    im = im.resize((800, 400), Image.LANCZOS)
    out = OUT / (path.stem + ".webp")
    im.save(out, "WEBP", quality=82, method=6)
    print(f"{out.relative_to(SRC.parent.parent)}  {out.stat().st_size // 1024} KB")

missing = ONLY - {p.stem for p in SRC.iterdir()}
if missing:
    sys.exit("no such image in images/papers/: " + ", ".join(sorted(missing)))
