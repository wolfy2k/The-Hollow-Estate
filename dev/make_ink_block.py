"""What blocks a way, in ink (js/scene-block.js): the rubble and the snow slide, each in five stages from the whole heap (0) to the way
dug through it (4). Writes assets/ink-rubble.webp and assets/ink-slide.webp and their places into js/data-ink.js.

    python dev/make_ink_block.py        # needs only assets/ink-room.webp (its painted rubble is taken apart along
                                        # its own ink lines) and assets/ink-road.webp (the boulders of the cairn)

The snow has no painting: it is drawn here in the same hand (thick ink, flat shadow, hatching), with painted boulders and a beam in it.
A painted slide may take its place any time, stage for stage, on the same box. Everything is in virtual px, the ground line at 0, up is minus.
"""
import math
import re
from multiprocessing import Pool
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
PX, SS = 2, 3                            # px per virtual px kept; the masks of the rubble are cut this much finer
INK = (7, 9, 14, 255)

# ---- the rubble: what lies lower than these lines is still there at the stage (px of the picture, 517 x 280) ----
KEEP = {1: [(0, 0), (149, 62), (168, 55), (172, 50), (251, 64), (262, 52), (330, 49), (352, 48), (364, 53), (368, 92), (381, 90), (517, 90)],
        2: [(0, 110), (79, 128), (89, 112), (167, 98), (173, 122), (181, 122), (197, 101), (306, 102), (309, 118), (345, 112), (364, 104),
            (381, 90), (448, 106), (517, 110)],
        3: [(0, 168), (45, 176), (57, 168), (125, 172), (137, 162), (235, 157), (238, 170), (251, 156), (361, 153), (364, 179), (391, 178),
            (393, 164), (418, 148), (492, 165), (494, 206), (517, 214)]}
GAP = [(122, 172), (137, 150), (365, 140), (363, 178), (348, 184), (341, 200), (344, 250), (341, 258), (196, 258), (186, 244), (122, 236)]


def rubble(box=(487, 630, 1004, 910)):
    pic, out = Image.open(ROOT / 'assets/ink-room.webp').convert('RGBA').crop(box), []
    for n in range(5):
        m = Image.new('L', (pic.width * SS, pic.height * SS), 0 if n else 255)
        d = ImageDraw.Draw(m)
        up = lambda pts: [(x * SS, y * SS) for x, y in pts]
        if n:
            d.polygon(up(KEEP[min(n, 3)] + [(517, 280), (0, 280)]), fill=255)
        if n == 4:
            d.polygon(up(GAP), fill=0)
        a = np.asarray(pic).copy()
        a[..., 3] = (a[..., 3] * (np.asarray(m.resize(pic.size, Image.LANCZOS)) / 255.)).astype('uint8')
        out.append((Image.fromarray(a), 15.2, 50.6, pic.width / PX, pic.height / PX))
    return out


# ---- the slide ----
W, H, CX, GY = 372, 196, 186, 176        # its box; where 0,0 of the drawing lies in it
S = PX * 2                               # drawn at twice the size it is kept in


def at(p):
    return ((p[0] + CX) * S, (p[1] + GY) * S)


def crust(pts, rng, rough=2.6, step=9):
    """The edge of packed snow through the points: short straight breaks, never a soft bow."""
    out = []
    for p, q in zip(pts, pts[1:] + pts[:1]):
        n = max(1, int(math.hypot(q[0] - p[0], q[1] - p[1]) / step))
        for i in range(n):
            j = rough if i else rough * .4
            out.append((p[0] + (q[0] - p[0]) * i / n + rng.uniform(-j, j), p[1] + (q[1] - p[1]) * i / n + rng.uniform(-j, j)))
    return out


def mask(pts):
    m = Image.new('L', (W * S, H * S), 0)
    ImageDraw.Draw(m).polygon([at(p) for p in pts], fill=255)
    return np.asarray(m, float) / 255


def pen(d, pts, w, col=INK, thin=True):
    """An ink line; thin: it swells in the middle and runs out fine."""
    n = len(pts) - 1
    for i in range(n):
        (x0, y0), (x1, y1) = at(pts[i]), at(pts[i + 1])
        for u in np.linspace(0, 1, max(2, int(math.hypot(x1 - x0, y1 - y0) / 2))):
            r = w * S / 2 * (.25 + .75 * math.sin(math.pi * (i + u) / n) if thin else 1)
            x, y = x0 + (x1 - x0) * u, y0 + (y1 - y0) * u
            d.ellipse([x - r, y - r, x + r, y + r], fill=col)


def moved(m, dx, dy):
    return np.roll(m, (int(dy * S), int(dx * S)), (0, 1))


def snow(pts, rng, marks=6):
    """A slab of packed snow: lit from the upper left, a broad flat shadow with a broken edge, pen strokes down its far side."""
    body = crust(pts, rng)
    m, xs, ys = mask(body), [p[0] for p in body], [p[1] for p in body]
    lft, rgt, top, low = min(xs), max(xs), min(ys), max(ys)
    u = np.clip((np.arange(H * S) / S - GY - top) / (low - top), 0, 1)[:, None, None]
    mix = lambda a, b: np.array(a) * (1 - u) + np.array(b) * u
    rgb = np.broadcast_to(mix((208, 220, 234), (150, 168, 194)), (H * S, W * S, 3)).copy()
    shade = mask(crust([(lft - 9, low + 9), *[(lft + (rgt - lft) * f, low - (low - top) * g) for f, g in ((.1, .16), (.34, .3), (.52, .24), (.68, .46), (.78, .84))], (rgt + 9, top - 9), (rgt + 9, low + 9)], rng, 3.4, 8))[..., None]
    rgb = rgb * (1 - shade) + mix((116, 135, 166), (70, 86, 114)) * shade
    rim = (m * (1 - moved(m, 2.6, 3)))[..., None] * (1 - shade)
    rgb = rgb * (1 - rim) + np.array((244, 249, 255)) * rim
    im = Image.fromarray(np.dstack([rgb, np.full(m.shape, 255.)]).astype('uint8'))
    d = ImageDraw.Draw(im)
    wide, tall = rgt - lft, low - top
    for i in range(marks):                                                   # hatching that falls with the slope
        x, y, n = rgt - wide * (.05 + .3 * i / marks) + rng.uniform(-3, 3), low - tall * rng.uniform(.18, .5), rng.uniform(7, 15)
        pen(d, [(x, y), (x - n * .25, y + n * .5), (x - n * .62, y + n)], 1.5, (16, 24, 40, 255))
    for i in range(marks // 4):                                              # a crack in the crust, falling away from the light
        x, y, n, v = lft + wide * rng.uniform(.2, .5), top + tall * rng.uniform(.2, .4), rng.uniform(12, 26), rng.uniform(.5, 1.1)
        pen(d, [(x, y), (x + n * .3, y + n * .22 * v), (x + n * .42, y + n * .5 * v), (x + n * .8, y + n * .66 * v), (x + n, y + n * v)], 1.5, (52, 68, 96, 255))
    for i in range(marks // 2):                                              # dents the light catches
        x, y = lft + wide * rng.uniform(.12, .6), top + tall * rng.uniform(.3, .75)
        pen(d, [(x, y), (x + 4, y + 1.6), (x + 9, y + .6)], 1.3, (120, 140, 172, 255))
    im.putalpha(Image.fromarray((m * 255).astype('uint8')))
    pen(ImageDraw.Draw(im), body + body[:1], 2.7, thin=False)
    return im


BOULDER = [(0, 244), (0, 180), (14, 166), (40, 158), (72, 160), (92, 172), (102, 200), (104, 244)]


def boulder():
    """A snowy boulder from the foot of the painted cairn."""
    pal = Image.open(ROOT / 'assets/ink-road.webp').convert('RGBA').crop((1387, 447, 1805, 691))
    m = Image.new('L', pal.size)
    ImageDraw.Draw(m).polygon(BOULDER, fill=255)
    im = Image.composite(pal, Image.new('RGBA', pal.size), m)
    return im.crop(im.getchannel('A').getbbox())


def laid(pic, x, y, w, turn=0, flip=False):
    """A painted piece, w wide, its foot in the middle at (x, y)."""
    if flip:
        pic = pic.transpose(Image.FLIP_LEFT_RIGHT)
    pic = pic.resize((round(w * S), round(w * S * pic.height / pic.width)), Image.LANCZOS).rotate(turn, Image.BICUBIC, expand=True)
    im = Image.new('RGBA', (W * S, H * S))
    px, py = at((x, y))
    im.paste(pic, (round(px - pic.width / 2), round(py - pic.height)))
    return im


# each part: what it is, the last stage it is still seen at, its shape; from the back to the front
HEAP = [
    ('beam', 1, (104, -58, 62, 8)),
    ('snow', 0, [(-66, -58), (-58, -96), (-30, -118), (-16, -142), (18, -152), (34, -138), (56, -132), (70, -102), (96, -86), (104, -50), (20, -30)], 9),
    ('snow', 1, [(-138, -30), (-128, -62), (-104, -76), (-94, -98), (-62, -102), (-48, -84), (-20, -82), (2, -54), (0, -18), (-70, -12)], 8),
    ('rock', 1, (-6, -46, 50, 0)),
    ('snow', 1, [(10, -28), (18, -70), (42, -96), (70, -104), (84, -86), (110, -80), (124, -58), (150, -48), (158, -22), (80, -6)], 8),
    ('rock', 2, (74, -34, 46, 1)),
    ('snow', 2, [(-92, -14), (-86, -44), (-62, -62), (-44, -74), (-18, -70), (-4, -52), (30, -58), (52, -74), (80, -54), (104, -44), (110, -10), (0, 0)], 9),
    ('rock', 4, (-136, -14, 50, 1)), ('rock', 4, (138, -10, 56, 0)),
    ('snow', 4, [(-180, 3), (-172, -14), (-150, -26), (-136, -42), (-108, -44), (-92, -30), (-74, -24), (-64, 5), (-116, 12)], 6),
    ('snow', 4, [(68, 5), (76, -18), (96, -28), (108, -40), (132, -34), (146, -18), (166, -12), (180, 4), (122, 13)], 7),
    ('snow', 3, [(-108, 5), (-96, -18), (-74, -34), (-50, -30), (-30, -42), (4, -36), (20, -24), (46, -38), (74, -30), (92, -12), (106, 6), (20, 14), (-54, 13)], 10),
    *[('snow', last, [(x - r, y), (x - r * .7, y - r * .8), (x + r * .2, y - r * 1.15), (x + r * .9, y - r * .5), (x + r, y + r * .2), (x - r * .2, y + r * .4)], 1)
      for last, x, y, r in ((4, -152, 12, 10), (4, -92, 15, 7), (3, -58, 15, 9), (3, 34, 16, 11), (4, 92, 14, 9), (4, 150, 13, 11), (4, -122, 16, 4), (3, 8, 17, 4), (4, 122, 17, 4))],
]


def part(job):
    i, (kind, _, shape, *more), stone, beam = job
    rng = np.random.default_rng(70 + i)
    if kind == 'snow':
        return snow(shape, rng, more[0])
    return laid(beam, *shape) if kind == 'beam' else laid(stone, *shape[:3], 0, bool(shape[3]))


def slide():
    room = Image.open(ROOT / 'assets/ink-room.webp').convert('RGBA').crop((487, 630, 1004, 910))
    cut = Image.new('L', room.size)
    ImageDraw.Draw(cut).polygon([(324, 50), (386, 12), (404, 18), (398, 42), (366, 62), (350, 49)], fill=255)
    beam = Image.composite(room, Image.new('RGBA', room.size), cut).crop((320, 10, 406, 62))
    stone, out = boulder(), []
    with Pool(4) as pool:
        parts = pool.map(part, [(i, h, stone, beam) for i, h in enumerate(HEAP)])
    for n in range(5):
        im = Image.new('RGBA', (W * S, H * S))
        for (_, last, *_), p in zip(HEAP, parts):
            if last >= n:
                im.alpha_composite(p)
        out.append((im.resize((W * PX, H * PX), Image.LANCZOS), 0, 0, W, H))
    return out


def sheet(group, pics):
    """Trims the stages, lays them on one sheet; returns their lines for js/data-ink.js."""
    cut, width, x, y, row, lines = [], 0, 0, 0, 0, ''
    for im, vx, vy, vw, _ in pics:
        b = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
        k = vw / im.width
        cut.append((im.crop(b), vx + b[0] * k, vy + b[1] * k, k))
    width = max(c[0].width for c in cut) * 2 + 4
    spot = []
    for im, *_ in cut:
        if x + im.width > width:
            x, y, row = 0, y + row + 4, 0
        spot.append((x, y))
        x, row = x + im.width + 4, max(row, im.height)
    out, file = Image.new('RGBA', (width, y + row)), ROOT / f'assets/ink-{group}.webp'
    for n, ((im, vx, vy, k), (px, py)) in enumerate(zip(cut, spot)):
        out.paste(im, (px, py))
        nums = [px, py, *im.size, round(vx, 1), round(vy, 1), round(im.width * k, 1), round(im.height * k, 1)]
        lines += f" 'block-{group}{n}':['{group}',{','.join(f'{v:g}' for v in nums)},1],\n"
    out.save(file, quality=88, method=6)
    print(file.name, out.size, file.stat().st_size // 1024, 'KB')
    return lines


def main():
    lines, data = sheet('rubble', rubble()) + sheet('slide', slide()), ROOT / 'js/data-ink.js'
    text = re.sub(r"^ 'block-.*\n", '', data.read_text(encoding='utf-8'), flags=re.M)
    i = text.rindex('});')
    data.write_bytes((text[:i] + lines + text[i:]).encode('utf-8'))


if __name__ == '__main__':
    main()
