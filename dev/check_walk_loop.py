"""Quick numeric check of a walk sheet before it goes into the game (see docs/WALK-ANIMATION.md).
usage: python dev/check_walk_loop.py <sheet.webp|png> [cols rows]
Default 4 x 5 (a hero's walk source: start 4, loop 12, stop 4); 4 x 3 = a 12-frame loop on its own.
Prints per frame: figure height, ground line and foot spread (feet widest = a contact, narrow = passing), then for the
loop: the lower-body change from each frame to the next (the last one is the seam back to the loop's first frame),
how much the figure bobs up and down, and whether the two contacts differ (the other leg in front) or look alike
(the same leg twice, which reads as limping). Ends with a verdict. Reference: the witch, which walks well
(bob about 2 %). dev/make_walk_frames.py damps a bob up to 7 % down to 2 % (shorter legs), so only more than that fails."""
import sys

import numpy as np
import scipy.ndimage as nd
from PIL import Image

BOB_MAX = 7.0        # % of the figure height: the cutter damps up to this to 2 % (BOB + BOB_SQUASH there)
CONTACT_MIN = .55    # contact-to-contact change as a share of the mean frame-to-frame change
DUP_MAX = 8.0        # a frame-to-frame change below this is a duplicate frame


def measure(a, ink, r, c, cw, ch):
    """(height, ground, spread, lower-body crop) of the figure in one cell."""
    cell = ink[r * ch:(r + 1) * ch, c * cw:(c + 1) * cw]
    lab, n = nd.label(cell, np.ones((3, 3)))
    sz = nd.sum(cell, lab, range(1, n + 1))
    b = lab == np.argmax(sz) + 1
    ys, _ = np.nonzero(b)
    top, bot = ys.min(), ys.max()
    h = bot - top
    tx = np.nonzero(b[top + int(h * .2):top + int(h * .5)])[1].mean()
    fx = np.nonzero(b[bot - int(h * .06):bot + 1].any(0))[0]
    x0 = int(tx - h * .35)
    crop = a[r * ch:(r + 1) * ch, c * cw:(c + 1) * cw][bot - int(h * .45):bot + 1, max(0, x0):x0 + int(h * .7)]
    im = np.asarray(Image.fromarray(crop).resize((140, 90))).astype(float)
    return h, bot, fx.max() - fx.min(), np.concatenate([im[..., :3] * im[..., 3:] / 255, im[..., 3:]], 2)


def verdict(hs, sp, F):
    """Loop summary lines and the problems found."""
    n = len(F)
    d = [float(np.abs(F[i] - F[(i + 1) % n]).mean()) for i in range(n)]
    print(' loop: change to next frame (last = seam):', [round(x, 1) for x in d])
    bob = (max(hs) - min(hs)) / np.median(hs) * 100
    i1 = int(np.argmax(sp))
    i2 = max((j for j in range(n) if min((j - i1) % n, (i1 - j) % n) >= n // 3), key=lambda j: sp[j])
    contact = float(np.abs(F[i1] - F[i2]).mean()) / np.mean(d)
    narrow = [j for j in range(n) if sp[j] < sp[(j - 1) % n] and sp[j] <= sp[(j + 1) % n] and sp[j] < .6 * max(sp)]
    print(f' loop: bob {bob:.1f} % (the cutter damps it to 2 % up to {BOB_MAX:.0f} %), contacts frames {i1 + 1}/{i2 + 1} differ {contact:.2f}x'
          f' the mean change, feet together at frames {[j + 1 for j in narrow]}')
    bad = []
    if bob > BOB_MAX:
        bad.append(f'bobs {bob:.1f} % up and down (more than the cutter can damp, max {BOB_MAX:.0f} %)')
    if contact < CONTACT_MIN:
        bad.append('both contacts look alike: probably the same leg in front twice (limping)')
    if len(narrow) != 2:
        bad.append(f'{len(narrow)} passing poses in the loop instead of 2 (uneven or {len(narrow)}-step loop)')
    if min(d) < DUP_MAX:
        bad.append(f'a duplicate frame (change {min(d):.1f} after loop frame {int(np.argmin(d)) + 1})')
    return bad


def main(path, cols=4, rows=5):
    a = np.asarray(Image.open(path).convert('RGBA'))
    al = a[..., 3]
    H, W = al.shape
    clear = (al < 16).mean()
    print(f'{path}: {W}x{H}, transparent {round(clear * 100)} %' + ('   <-- NOT TRANSPARENT' if clear < .3 else ''))
    ink = al > 40
    cw, ch = W // cols, H // rows
    M = []
    for r in range(rows):
        for c in range(cols):
            M.append(measure(a, ink, r, c, cw, ch))
            h, bot, s, _ = M[-1]
            print(f' frame {len(M):2d}: height {h:4d}  ground {bot:4d}  spread {s:4d}')
    loop = M[4:16] if rows == 5 else M
    bad = verdict([m[0] for m in loop], [m[2] for m in loop], [m[3] for m in loop])
    if clear < .3:
        bad.insert(0, 'background not transparent')
    print(' VERDICT: ' + ('OK' if not bad else 'REJECT\n  - ' + '\n  - '.join(bad)))


if __name__ == '__main__':
    main(sys.argv[1], *[int(x) for x in sys.argv[2:4]])
