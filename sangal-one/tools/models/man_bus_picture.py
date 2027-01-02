"""The picture of the MAN bus (FR-087, FR-089): paint, grilles, seams, lamps and reflections in the glass.

Painted by this script, no foreign picture. Lettering and numbers are written by the game.
Run from the folder sangal-one, needs Pillow:  pip install pillow
    python3 tools/models/man_bus_picture.py
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).parent))
import bus_layout as L  # noqa: E402

OUT = Path(__file__).resolve().parents[2] / "public/assets/models/2027/bus/man.webp"

WHITE, RED, DEEP, GREY = (244, 245, 242), (218, 34, 43), (168, 24, 32), (112, 112, 110)
SEAM, DARK, GLASS_FAR = (176, 180, 181), (22, 26, 29), (40, 56, 66)
STRIPE = (1.00, 1.34)


def box(face, a, b, low, high):
    """The pixels of a rectangle: from a to b along the face, from low to high."""
    point = {"right": lambda v, z: (1.25, v, z), "left": lambda v, z: (-1.25, v, z),
             "front": lambda v, z: (v, 6.0, z), "back": lambda v, z: (v, -6.0, z)}[face]
    p, q = L.place(face, point(a, low)), L.place(face, point(b, high))
    return [min(p[0], q[0]), min(p[1], q[1]), max(p[0], q[0]), max(p[1], q[1])]


def side(draw, face):
    ends = (-6.1, 6.1)
    draw.rectangle(box(face, *ends, 0, 3.1), WHITE)
    draw.rectangle(box(face, *ends, *STRIPE), RED)
    draw.rectangle(box(face, *ends, STRIPE[0], STRIPE[0] + 0.03), DEEP)
    draw.rectangle(box(face, *ends, 0, 0.50), GREY)
    draw.rectangle(box(face, *ends, L.BELT - 0.03, 2.9), DARK)
    for a, b in L.WINDOWS[1 if face == "right" else -1]:
        draw.rectangle(box(face, a, b, L.BELT, L.WINDOW_TOP), GLASS_FAR)
    if face == "right":
        for door in L.DOORS:
            draw.rectangle(box(face, door - L.DOOR_HALF, door + L.DOOR_HALF, 0.40, L.DOOR_TOP), DARK)
    # Flaps in the lower panel
    for y in (5.2, 2.2, 1.1, -0.9, -1.9, -3.55, -5.3):
        draw.line(box(face, y, y, 0.50, STRIPE[0]), SEAM, 3)
    draw.line(box(face, *ends, 0.72, 0.72), SEAM, 2)
    # Grille of the engine at the back
    for i in range(6):
        draw.rectangle(box(face, -5.65, -4.75, 0.66 + i * 0.045, 0.68 + i * 0.045), DARK)
    for axle in L.AXLES:
        draw.ellipse(box(face, axle - L.ARCH - 0.08, axle + L.ARCH + 0.08, L.WHEEL_Z - 0.66, L.WHEEL_Z + 0.66), DARK)
    # Filler cap
    draw.ellipse(box(face, -3.62, -3.44, 0.74, 0.92), outline=SEAM, width=3)


def front(draw, font):
    draw.rectangle(box("front", -1.3, 1.3, 0, 3.1), WHITE)
    draw.rectangle(box("front", -1.3, 1.3, 1.02, 2.9), DARK)
    draw.rectangle(box("front", -1.3, 1.3, 0.80, 1.02), RED)
    draw.rectangle(box("front", -1.3, 1.3, 0, 0.45), GREY)
    px, py = L.place("front", (0, 6.0, 0.66))
    draw.text((px, py), "MAN", (96, 102, 108), font=font, anchor="mm")
    draw.line(box("front", -1.0, 1.0, 0.795, 0.795), SEAM, 3)


def back(draw):
    draw.rectangle(box("back", -1.3, 1.3, 0, 3.1), WHITE)
    draw.rectangle(box("back", -1.3, 1.3, *STRIPE), RED)
    draw.rectangle(box("back", -1.3, 1.3, 0, 0.50), GREY)
    draw.rectangle(box("back", -0.96, 0.96, 1.44, 2.56), DARK)
    draw.rectangle(box("back", -0.92, 0.92, 1.48, 2.52), GLASS_FAR)
    draw.rounded_rectangle(box("back", -0.78, 0.78, 0.55, 0.94), 12, outline=SEAM, width=4)


def swatches(draw):
    for name, colour in L.COLOURS.items():
        left, top = L.field(name)
        draw.rectangle([left, top, left + L.FIELD - 1, top + L.FIELD - 1],
                       ((colour >> 16) & 255, (colour >> 8) & 255, colour & 255))


def glass():
    """See-through blue grey, brighter towards the sky, with slanting reflections."""
    left, top, width, height = L.GLASS
    pane = Image.new("RGBA", (width, height))
    draw = ImageDraw.Draw(pane)
    for row in range(height):
        sky = max(0.0, 1 - row / (height * 0.75))
        tone = (int(34 + 96 * sky), int(50 + 112 * sky), int(62 + 124 * sky), int(92 + 40 * sky))
        draw.line([(0, row), (width, row)], tone)
    shine = Image.new("L", (width, height), 0)
    stripes = ImageDraw.Draw(shine)
    for start in range(-height, width, 190):
        for offset, wide, strength in ((0, 46, 70), (70, 14, 45)):
            x = start + offset
            stripes.polygon([(x, height), (x + wide, height), (x + wide + height * 0.6, 0), (x + height * 0.6, 0)],
                            strength)
    white = Image.new("RGBA", (width, height), (225, 238, 250, 190))
    return Image.composite(white, pane, shine), (left, top)


def main():
    picture = Image.new("RGBA", (L.SIZE, L.SIZE), WHITE + (255,))
    draw = ImageDraw.Draw(picture)
    try:
        font = ImageFont.truetype("DejaVuSans-Bold.ttf", 36)
    except OSError:
        font = ImageFont.load_default(36)
    for face in ("right", "left"):
        side(draw, face)
    front(draw, font)
    back(draw)
    swatches(draw)
    pane, at = glass()
    picture.paste(pane, at)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    picture.save(OUT, quality=92, method=6, exact=True)
    print(OUT, OUT.stat().st_size // 1024, "KB")


main()
