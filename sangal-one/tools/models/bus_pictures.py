"""The pictures of the buses (FR-087, FR-089): paint, grilles, seams, lamps and reflections in the glass.

Painted by this script, no foreign picture. Lettering and numbers are written by the game.
Run from the folder sangal-one, needs Pillow:  pip install pillow
    python3 tools/models/bus_pictures.py
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).parent))
import bus_layout as L  # noqa: E402

FOLDER = Path(__file__).resolve().parents[2] / "public/assets/models/2027/bus"

WHITE, RED, DEEP, GREY = (244, 245, 242), (218, 34, 43), (168, 24, 32), (112, 112, 110)
SEAM, DARK, GLASS_FAR = (176, 180, 181), (22, 26, 29), (40, 56, 66)
YELLOW, GOLD = (255, 203, 5), (196, 154, 0)


def box(face, a, b, low, high):
    """The pixels of a rectangle: from a to b along the face, from low to high."""
    point = {"right": lambda v, z: (1.25, v, z), "left": lambda v, z: (-1.25, v, z),
             "front": lambda v, z: (v, L.HALF_LENGTH, z), "back": lambda v, z: (v, -L.HALF_LENGTH, z)}[face]
    p, q = L.place(face, point(a, low)), L.place(face, point(b, high))
    return [min(p[0], q[0]), min(p[1], q[1]), max(p[0], q[0]), max(p[1], q[1])]


def colours():
    """Paint and the shade of its stripe's edge."""
    return (YELLOW, GOLD) if L.STYLE == "post" else (WHITE, SEAM)


def side(draw, face):
    h = L.HALF_LENGTH
    ends = (-h - 0.1, h + 0.1)
    base, shade = colours()
    draw.rectangle(box(face, *ends, 0, 3.1), base)
    draw.rectangle(box(face, *ends, *L.STRIPE), RED)
    draw.rectangle(box(face, *ends, L.STRIPE[0], L.STRIPE[0] + 0.03), DEEP)
    draw.rectangle(box(face, *ends, 0, 0.50), GREY)
    draw.rectangle(box(face, *ends, L.BELT - 0.03, 2.9), DARK)
    for a, b in L.WINDOWS[1 if face == "right" else -1]:
        draw.rectangle(box(face, a, b, L.BELT, L.WINDOW_TOP), GLASS_FAR)
    if face == "right":
        for door in L.DOORS:
            draw.rectangle(box(face, door - L.DOOR_HALF, door + L.DOOR_HALF, 0.40, L.DOOR_TOP), DARK)
    # Flaps in the lower panel
    count = max(2, round(2 * h / 1.7))
    for i in range(1, count):
        y = -h + 2 * h * i / count
        draw.line(box(face, y, y, 0.50, L.STRIPE[0]), shade, 3)
    draw.line(box(face, *ends, 0.72, 0.72), shade, 2)
    if L.BACK == "end":
        # Grille of the engine
        for i in range(6):
            draw.rectangle(box(face, -h + 0.35, -h + 1.25, 0.66 + i * 0.045, 0.68 + i * 0.045), DARK)
    for axle in L.AXLES:
        draw.ellipse(box(face, axle - L.ARCH - 0.08, axle + L.ARCH + 0.08, L.WHEEL_Z - 0.66, L.WHEEL_Z + 0.66), DARK)


def front(draw, font):
    base, shade = colours()
    low = L.SCREEN[0]
    draw.rectangle(box("front", -1.3, 1.3, 0, 3.1), base)
    draw.rectangle(box("front", -1.3, 1.3, low - 0.15, 2.9), DARK)
    if L.STYLE == "hess":
        draw.rectangle(box("front", -1.3, 1.3, 0.45, 0.57), RED)
    else:
        draw.rectangle(box("front", -1.3, 1.3, low - 0.37, low - 0.15), RED)
        draw.line(box("front", -1.0, 1.0, low - 0.375, low - 0.375), shade, 3)
    draw.rectangle(box("front", -1.3, 1.3, 0, 0.45), GREY)
    if L.STYLE == "man":
        px, py = L.place("front", (0, L.HALF_LENGTH, 0.66))
        draw.text((px, py), "MAN", (96, 102, 108), font=font, anchor="mm")


def back(draw):
    base, shade = colours()
    draw.rectangle(box("back", -1.3, 1.3, 0, 3.1), base)
    draw.rectangle(box("back", -1.3, 1.3, *L.STRIPE), RED)
    draw.rectangle(box("back", -1.3, 1.3, 0, 0.50), GREY)
    draw.rectangle(box("back", -0.96, 0.96, 1.44, 2.56), DARK)
    draw.rectangle(box("back", -0.92, 0.92, 1.48, 2.52), GLASS_FAR)
    draw.rounded_rectangle(box("back", -0.78, 0.78, 0.55, 0.94), 12, outline=shade, width=4)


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


def paint(name, font):
    L.configure(name)
    picture = Image.new("RGBA", (L.SIZE, L.SIZE), colours()[0] + (255,))
    draw = ImageDraw.Draw(picture)
    for face in ("right", "left"):
        side(draw, face)
    front(draw, font)
    back(draw)
    swatches(draw)
    pane, at = glass()
    picture.paste(pane, at)
    out = FOLDER / f"{name}.webp"
    out.parent.mkdir(parents=True, exist_ok=True)
    picture.save(out, quality=92, method=6, exact=True)
    print(out.name, out.stat().st_size // 1024, "KB")


def main():
    try:
        font = ImageFont.truetype("DejaVuSans-Bold.ttf", 36)
    except OSError:
        font = ImageFont.load_default(36)
    for name in L.PARTS:
        paint(name, font)


main()
