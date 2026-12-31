"""Cuts foes out of a magenta chroma sheet (#FF00FF background) into assets/e-<key>.webp.

Painting dark foes on white leaves white dry-brush streaks and paper fringe that show as
artifacts on the game's dark ground; magenta keys out cleanly and any spill is darkened.
Figures are found by themselves and named left to right. Needs Pillow, numpy, scipy.
Run:  python dev/make_foes_chroma.py sheet.webp ghoul,steward,widow"""
import math, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')


def keyed(im):
    """RGBA with magenta removed: alpha from magenta-ness, colour unmixed, spill desaturated."""
    a = np.asarray(im).astype(float)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    m = np.minimum(r, b) - g                       # 255 on the paper, low on the figure
    al = np.clip(1 - (m - 35) / 150, 0, 1)
    al = np.where(m < 35, 1, al)
    safe = np.maximum(al, .08)[..., None]
    rgb = (a - (1 - safe) * np.array([255., 0., 255.])) / safe
    cast = (al > 0) & (np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1] > 5)
    rgb[..., 0] = np.where(cast, rgb[..., 1] + (rgb[..., 0] - rgb[..., 1]) * .05, rgb[..., 0])
    rgb[..., 2] = np.where(cast, rgb[..., 1] + (rgb[..., 2] - rgb[..., 1]) * .45, rgb[..., 2])
    al = ndi.minimum_filter(al * 255, 3) / 255   # shave the 1px keyed rim
    return np.dstack([np.clip(rgb, 0, 255), al * 255]).astype('uint8')


def figures(rgba, names):
    ink = ndi.binary_dilation(rgba[..., 3] > 60, iterations=3)
    lab, n = ndi.label(ink)
    box, size = ndi.find_objects(lab), ndi.sum(ink, lab, range(1, n + 1))
    big = sorted(sorted(range(n), key=lambda i: -size[i])[:len(names)],
                 key=lambda i: (box[i][1].start + box[i][1].stop) / 2)
    small = [i for i in range(n) if i not in big and size[i] > 120]
    mid = lambda i: ((box[i][0].start + box[i][0].stop) / 2, (box[i][1].start + box[i][1].stop) / 2)
    gap = lambda i, j: math.hypot(*(max(box[j][k].start - mid(i)[k], mid(i)[k] - box[j][k].stop, 0) for k in (0, 1)))
    own = {j: [j] for j in big}
    for i in small:
        own[min(big, key=lambda j: gap(i, j))].append(i)
    for name, j in zip(names, big):
        b = [box[i] for i in own[j]]
        y0, y1 = max(0, min(q[0].start for q in b) - 8), max(q[0].stop for q in b) + 8
        x0, x1 = max(0, min(q[1].start for q in b) - 8), max(q[1].stop for q in b) + 8
        mine = np.isin(lab[y0:y1, x0:x1], [i + 1 for i in own[j]])
        out = rgba[y0:y1, x0:x1].copy()
        out[..., 3] = np.where(mine, out[..., 3], 0)
        yield name, out


def main(sheet, names):
    rgba = keyed(Image.open(sheet).convert('RGB'))
    for name, out in figures(rgba, names.split(',')):
        im = Image.fromarray(out, 'RGBA')
        im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox())
        im.thumbnail((720, 900), Image.LANCZOS)
        dst = os.path.join(ROOT, 'assets', f'e-{name}.webp')
        im.save(dst, 'WEBP', quality=88, method=6)
        print(name, im.size, os.path.getsize(dst) // 1024, 'KB')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
