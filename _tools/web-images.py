#!/usr/bin/env python3
"""Write the lighter copies of the site's pictures that its pages show.

For each picture below, a WebP of the size it is shown at goes to images/web/,
under the picture's own path: images/people/adit-gupta.jpg becomes
images/web/people/adit-gupta.webp. A page that shows a picture through
_includes/web-image.html gets the copy if there is one and the picture itself
if there is not, so nothing breaks when this has not been run. The originals
stay as they are, and are what a share card points at.

  images/papers/*, images/papers/figures/*   the figure on a paper's page
  images/people/*                            the faces beside the authors
  images/news/*                              the photos of the news

Usage: python3 _tools/web-images.py            (needs Pillow)

Only what is missing or older than its picture is written. The cards'
thumbnails are another tool's: _tools/paper-thumbs.py.
"""
import io
import pathlib
from PIL import Image, ImageCms

IMAGES = pathlib.Path(__file__).resolve().parent.parent / "images"
WEB = IMAGES / "web"

# folder, greatest width, square or not, quality
SETS = [
    ("papers", 1600, False, 86),
    ("papers/figures", 1600, False, 86),
    ("people", 112, True, 86),
    ("news", 880, False, 82),
]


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


def lighter(im, width):
    """The picture at that width, or at the next one down where its height
    comes out whole. The page keeps the picture's place by the proportions of
    the original, and with others the text below would shift by a fraction of
    a pixel when the copy arrives."""
    if im.width <= width:
        return im
    def off(w):
        h = im.height * w / im.width
        return round(abs(h - round(h)), 3)
    width = min(range(width, int(width * 0.85), -1), key=off)
    return im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)


before = after = 0
for folder, width, square, quality in SETS:
    for path in sorted((IMAGES / folder).iterdir()):
        if path.suffix.lower() not in (".png", ".jpg", ".jpeg", ".webp") or path.stem.endswith("-og"):
            continue
        out = WEB / folder / (path.stem + ".webp")
        if not out.exists() or out.stat().st_mtime < path.stat().st_mtime:
            im = flat(Image.open(path))
            if square:
                side = min(im.size)
                left, top = (im.width - side) // 2, (im.height - side) // 2
                im = im.crop((left, top, left + side, top + side)).resize((width, width), Image.LANCZOS)
            else:
                im = lighter(im, width)
            out.parent.mkdir(parents=True, exist_ok=True)
            im.save(out, "WEBP", quality=quality, method=6)
            print(f"{out.relative_to(IMAGES.parent)}  {path.stat().st_size // 1024} KB -> {out.stat().st_size // 1024} KB")
        before += path.stat().st_size
        after += out.stat().st_size
print(f"in all: {before // 1024} KB of pictures, {after // 1024} KB of copies")
