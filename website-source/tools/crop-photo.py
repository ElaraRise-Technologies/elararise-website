"""Team photo crop for build.ps1 on machines without Windows GDI+ (Linux, macOS).

Same square head-and-shoulders crop as the GDI+ path in build.ps1:
  python3 crop-photo.py <source.jpg> <out.jpg> [cx ey fw]
cx, ey, fw are the optional "face" values from team.json.
Needs Pillow (pip install pillow).
"""
import sys

from PIL import Image


def main() -> None:
    src, out = sys.argv[1], sys.argv[2]
    face = [float(v) for v in sys.argv[3:6]] if len(sys.argv) >= 6 else None
    with Image.open(src) as img:
        img = img.convert("RGB")
        w, h = img.size
        if face:
            cx, ey, fw = face
        else:
            cx, ey, fw = w / 2, h * 0.38, min(w, h) / 2
        c = min(min(fw * 2.0, w), h)
        left = max(0, min(cx - c / 2, w - c))
        top = max(0, min(ey - 0.42 * c, h - c))
        box = (int(left), int(top), int(left) + int(c), int(top) + int(c))
        img.crop(box).resize((600, 600), Image.BICUBIC).save(out, "JPEG", quality=88)


if __name__ == "__main__":
    main()
