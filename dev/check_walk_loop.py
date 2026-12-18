"""Quick numeric check of a walk-loop sheet before it goes into the game (see docs/WALK-ANIMATION.md).
usage: python dev/check_walk_loop.py <sheet.webp|png> [cols rows]   (default 4 x 3)
Prints per frame: figure height, ground line and foot spread (feet widest = a contact, narrow = passing), then the
lower-body change from each frame to the next (the last one is the loop seam back to frame 1).
A good loop: transparent background, steady height, spread alternating wide -> narrow -> wide with the same number
of frames per step, no change near 0 (a duplicate frame) and no change far above the rest (a jump)."""
import sys

import numpy as np
import scipy.ndimage as nd
from PIL import Image


def main(path, cols=4, rows=3):
    a = np.asarray(Image.open(path).convert('RGBA'))
    al = a[..., 3]
    H, W = al.shape
    print(f'{path}: {W}x{H}, transparent {round((al < 16).mean() * 100)} %'
          + ('   <-- NOT TRANSPARENT, reject' if (al < 16).mean() < .3 else ''))
    ink = al > 40
    cw, ch = W // cols, H // rows
    F = []
    for r in range(rows):
        for c in range(cols):
            cell = ink[r * ch:(r + 1) * ch, c * cw:(c + 1) * cw]
            lab, n = nd.label(cell, np.ones((3, 3)))
            sz = nd.sum(cell, lab, range(1, n + 1))
            b = lab == np.argmax(sz) + 1
            ys, xs = np.nonzero(b)
            top, bot = ys.min(), ys.max()
            h = bot - top
            tx = np.nonzero(b[top + int(h * .2):top + int(h * .5)])[1].mean()
            fx = np.nonzero(b[bot - int(h * .06):bot + 1].any(0))[0]
            print(f' frame {r * cols + c + 1:2d}: height {h:4d}  ground {bot:4d}  spread {fx.max() - fx.min():4d}')
            x0 = int(tx - h * .35)
            crop = a[r * ch:(r + 1) * ch, c * cw:(c + 1) * cw][bot - int(h * .45):bot + 1, max(0, x0):x0 + int(h * .7)]
            im = np.asarray(Image.fromarray(crop).resize((140, 90))).astype(float)
            F.append(np.concatenate([im[..., :3] * im[..., 3:] / 255, im[..., 3:]], 2))
    n = len(F)
    d = [round(float(np.abs(F[i] - F[(i + 1) % n]).mean()), 1) for i in range(n)]
    print(' change to next frame (last = seam back to frame 1):', d)


if __name__ == '__main__':
    main(sys.argv[1], *[int(x) for x in sys.argv[2:4]])
