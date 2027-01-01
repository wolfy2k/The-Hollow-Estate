"""The camp fire's flames in ink: a flip-book of N pictures that closes in a loop, written to assets/ink-fire.webp.

    python dev/make_fire.py [<preview.png>]

Nobody painted them: a field of heat, torn by noise that climbs through it, is cut into a few flat tones with a dark contour, as an inker
would do it. So every picture follows from the one before (painted flames would jump). The game shows them one after the other
(campFlames in js/scene-camp-art.js, where COLS, N and the cell's size stand again in FIRE_BOOK).
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = Path(__file__).resolve().parent.parent
N, COLS, W, H, SS = 20, 10, 120, 150, 3         # pictures, in a row, cell px, drawn SS times as large
INK = (58, 12, 6)
TONES = [(.0, (176, 44, 16)), (.17, (232, 98, 24)), (.40, (252, 168, 52)), (.66, (255, 232, 156))]      # from this heat on, this colour
rnd = np.random.default_rng(7)


def noise(cells_x, cells_y):
    """Smooth noise 0..1 as a function of x and y; it repeats after cells_y."""
    grid = rnd.random((cells_y, cells_x))

    def at(x, y):
        return ndi.map_coordinates(grid, [y % cells_y, x % cells_x], order=3, mode='grid-wrap')
    return at


WARP, FINE, TEAR = noise(16, 4), noise(16, 6), noise(24, 8)


def heat(u):
    """The field at moment u (0..1) of the loop; x -1..1, y 0 (the logs) .. 1 (the top)."""
    y, x = np.mgrid[0:H * SS, 0:W * SS].astype(float)
    x, y = (x / (W * SS) - .5) * 2, 1 - y / (H * SS) - .07
    up = np.clip(y, 0, 1)
    bend = (WARP(x * 1.3 + 5, y * 2.2 - u * 4) - .5) * .7 + (FINE(x * 2.4 + 3, y * 4 - u * 6) - .5) * .4
    xx = x + bend * up ** .8
    body = 1 - np.abs(xx) / (.86 * np.clip(1 - up, .03, 1) ** .55)
    licks = TEAR(xx * 5.6 + 11, y * 1.9 - u * 8) - .5                        # long upright rags: the tongues
    foot = .07 * TEAR(x * 7 + 2, np.zeros_like(x) + u * 8)                   # it sits raggedly on the logs
    return .9 * body - .95 * up ** 1.15 + licks * (.45 + 1.15 * up) - .1 - np.clip((foot - y) * 9, 0, 2) - np.clip(up - .8, 0, 1) * 4 \
        - np.clip(np.abs(x) - .5 + .2 * up, 0, 1) * 2.2                       # nothing licks out sideways, past the legs of the tripod


def picture(u):
    f = ndi.gaussian_filter(heat(u), SS * .9)
    parts, n = ndi.label(f > 0)             # what is torn off and too small to ink goes, and what lies beside the fire
    for i, (rows, _) in enumerate(ndi.find_objects(parts), 1):
        size = (parts == i).sum() / SS ** 2
        if size < 26 or (size < 900 and rows.stop > .62 * H * SS):
            f[parts == i] = -.2
    a = np.zeros((*f.shape, 4))
    for level, col in TONES:
        a[f > level] = (*col, 255)
    gy, gx = np.gradient(f)
    far = f / np.maximum(np.hypot(gx, gy), 1e-4) / SS                        # about px to the contour
    a[(f > 0) & (far < 1.5)] = (*INK, 255)
    for level, _ in TONES[1:3]:                                             # a broken line between the tones, where the fire turns
        line = np.abs(f - level) / np.maximum(np.hypot(gx, gy), 1e-4) / SS < .42
        a[line & (gx > 0)] = (150, 40, 14, 255) if level < .3 else (214, 96, 24, 255)
    a[..., :3] *= a[..., 3:] / 255
    b = a.reshape(H, SS, W, SS, 4).mean((1, 3))
    b[..., :3] = b[..., :3] * 255 / np.maximum(b[..., 3:], 1)
    return Image.fromarray(np.clip(b, 0, 255).round().astype('uint8'))


def main():
    book = Image.new('RGBA', (COLS * W, -(-N // COLS) * H))
    for i in range(N):
        book.paste(picture(i / N), (i % COLS * W, i // COLS * H))
    file = ROOT / 'assets/ink-fire.webp'
    book.save(file, quality=86, method=6)
    print(file.name, book.size, file.stat().st_size // 1024, 'KB')
    if len(sys.argv) > 1:
        back = Image.new('RGBA', book.size, (74, 62, 54, 255))
        back.alpha_composite(book)
        back.save(sys.argv[1])


if __name__ == '__main__':
    main()
