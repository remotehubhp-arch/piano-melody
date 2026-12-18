"""Tạo icon PWA từ bộ nhận diện Piano Melody (vuông xanh + nốt nhạc trắng)."""
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "assets" / "icons"
OUT.mkdir(parents=True, exist_ok=True)


def draw_icon(size: int, maskable: bool = False) -> Image.Image:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    s = size / 64
    pad = 8 if maskable else 2
    rect = [pad * s, pad * s, (64 - pad) * s, (64 - pad) * s]
    d.rounded_rectangle(rect, radius=16 * s, fill="#2563EB")

    # Nốt nhạc (đơn giản hoá từ SVG gốc)
    white = (255, 255, 255, 255)
    scale_note = 0.74 if maskable else 1.0
    off_x = (64 - 64 * scale_note) / 2 * s
    off_y = (64 - 64 * scale_note) / 2 * s

    def sc(v):
        return v * s * scale_note

    def pt(x, y):
        return (off_x + sc(x), off_y + sc(y))

    d.ellipse([pt(23.2, 37.5), pt(33.4, 47.7)], fill=white)
    d.ellipse([pt(35.2, 34.0), pt(45.4, 44.2)], fill=white)
    d.rounded_rectangle([pt(27.6, 16), pt(30.8, 43)], radius=1.6 * s, fill=white)
    d.rounded_rectangle([pt(39.6, 13), pt(42.8, 40)], radius=1.6 * s, fill=white)
    d.polygon([pt(27.6, 16), pt(42.8, 13), pt(42.8, 17), pt(27.6, 20)], fill=white)
    d.rounded_rectangle([pt(39.6, 12), pt(51, 15.4)], radius=1.6 * s, fill=white)
    return img


for name, size, maskable in [
    ("icon-192.png", 192, False),
    ("icon-512.png", 512, False),
    ("icon-180.png", 180, False),
    ("icon-maskable-512.png", 512, True),
]:
    draw_icon(size, maskable).save(OUT / name)
    print(name, size)
