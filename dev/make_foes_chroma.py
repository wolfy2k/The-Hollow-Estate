"""Cuts foes out of a magenta chroma sheet (#FF00FF or near it; the ground is measured) into assets/e-<key>.webp.

Painting dark foes on white leaves white dry-brush streaks and paper fringe that show as
artifacts on the game's dark ground; magenta keys out cleanly and any spill is darkened.
Figures are found by themselves and named left to right. Needs Pillow, numpy, scipy.
Run:  python dev/make_foes_chroma.py sheet.webp ghoul,steward,widow
      python dev/make_foes_chroma.py --despill widow,vodnik     (takes the last magenta out of finished pictures)
      python dev/make_foes_chroma.py sheet.png ghoul,vodnik --ink     (a sheet drawn in ink like the heroes)"""
import math, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
COLD = {'spinner', 'warden', 'bride', 'vodnik', 'widow', 'krakonos'}
LAMP = {'miner': (0, 0, .165, .1)}                # the cold glow in front of a lamp: x0, y0, x1, y1


INK = 7         # px of an inked sheet (Gemini's) from the edge inwards where magenta can have got in
FROST = {'ghoul': .8, 'footman': .6, 'footman-sup': .6, 'spinner-sup': .6}      # frozen foes that came back without their cold: how much of it they get again


def near_edge(al):
    return ndi.distance_transform_edt(np.pad(al > .8, 1))[1:-1, 1:-1] < INK


def tone(rgba, name):
    """Last touches to the colour of an inked foe: cold back on the frozen ones, the Widow's gown wine red instead of pink."""
    a = rgba.astype(float)
    c = a[..., :3]
    light = (c @ [.3, .59, .11])[..., None]
    if name in FROST:
        ice = light * np.array([.84, 1.04, 1.17])
        k = FROST[name] * np.clip((light - 18) / 70, 0, 1)
        a[..., :3] = c * (1 - k) + ice * k
    if name == 'widow':
        red = np.clip((c[..., 0] - c[..., 1:].max(2)) / 60, 0, 1)[..., None]
        a[..., :3] = c * (1 - red * np.array([.38, .42, .52]))
    return np.clip(a, 0, 255).astype('uint8')


def keyed(im, ink=False):
    """RGBA with magenta removed: alpha from magenta-ness, colour unmixed, spill desaturated (ink: only at the edge, for there red and
    violet inside a figure are meant)."""
    a = np.asarray(im).astype(float)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    rim = np.concatenate([a[:8].reshape(-1, 3), a[-8:].reshape(-1, 3)])
    paper = np.median(rim, 0)                      # painters rarely hit #FF00FF: hot pink left a red haze round everybody
    full = min(paper[0], paper[2]) - paper[1]
    if full < 100:
        sys.exit(f'the ground is not magenta: {paper}')
    m = (np.minimum(r, b) - g) * 255 / full        # 255 on the paper, low on the figure
    al = np.clip(1 - (m - 35) / 150, 0, 1)
    al = np.where(m < 35, 1, al)
    safe = np.maximum(al, .08)[..., None]
    rgb = (a - (1 - safe) * paper) / safe
    cast = (al > 0) & (np.minimum(rgb[..., 0], rgb[..., 2]) - rgb[..., 1] > 5)
    if ink:
        cast &= near_edge(al)
    rgb[..., 0] = np.where(cast, rgb[..., 1] + (rgb[..., 0] - rgb[..., 1]) * .05, rgb[..., 0])
    rgb[..., 2] = np.where(cast, rgb[..., 1] + (rgb[..., 2] - rgb[..., 1]) * .45, rgb[..., 2])
    al = ndi.minimum_filter(al * 255, 3) / 255   # shave the 1px keyed rim
    return np.dstack([np.clip(rgb, 0, 255), al * 255]).astype('uint8')


def despill(rgba, name='', ink=False):
    """Magenta mixed into the paint itself (veils, beards, loose strands) gets the colour of the clean paint around it; its light and
    dark stay. The foes in COLD wear nothing warm, so an orange strand at their edge is spill too."""
    a = rgba.astype(float)
    c, al = a[..., :3], a[..., 3]
    r, g, b = c[..., 0], c[..., 1], c[..., 2]
    bad = (np.minimum(r, b) - g > 2) & (b > r * .8)
    if name in COLD:
        rim = ndi.distance_transform_edt(np.pad(al > 200, 1))[1:-1, 1:-1] < 5
        bad |= rim & (r - np.maximum(g, b) > 4) | (r > g - 3) & (b - g > 6)
    bad &= al > 0
    if ink:
        bad &= near_edge(al / 255)
    good = ((al > 200) & ~ndi.binary_dilation(bad, iterations=2)).astype(float)
    near = sum(w * ndi.gaussian_filter(np.dstack([c * good[..., None], good]), (s, s, 0)) for s, w in ((6, 1), (30, 1e-3)))
    near = near[..., :3] / np.maximum(near[..., 3:], 1e-9)
    weigh = np.array([.3, .59, .11])
    paint = near * ((c @ weigh) / np.maximum(near @ weigh, 1))[..., None]
    soft = np.clip(ndi.gaussian_filter(bad.astype(float), .7) * 1.6, 0, 1)[..., None]
    a[..., :3] = np.clip(c * (1 - soft) + paint * soft, 0, 255)
    if name in LAMP:                            # a glow keyed out of magenta comes out green and violet
        h, w = al.shape
        x0, y0, x1, y1 = [round(v * n) for v, n in zip(LAMP[name], (w, h, w, h))]
        spot = a[y0:y1, x0:x1, :3]
        spot[:] = np.clip(spot.max(2, keepdims=True) * np.array([.84, .97, 1]), 0, 255)
    return a.astype('uint8')


def headroom(rgba):
    """A puppet's strings: only a short piece above the head stays and fades upwards, or the empty air makes him small on stage."""
    al = rgba[..., 3].astype(float)
    top = np.where(ndi.binary_opening(al > 128, iterations=3).any(1))[0][0]
    cut = max(0, top - round(al.shape[0] * .05))
    out = rgba[cut:].copy()
    out[..., 3] = out[..., 3] * np.clip(np.arange(len(out))[:, None] / max(1, top - cut), 0, 1)
    return out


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


def save(name, out):
    im = Image.fromarray(out, 'RGBA')
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox())
    im.thumbnail((720, 900), Image.LANCZOS)
    dst = os.path.join(ROOT, 'assets', f'e-{name}.webp')
    im.save(dst, 'WEBP', quality=88, method=6)
    print(name, im.size, os.path.getsize(dst) // 1024, 'KB')


def main(sheet, names, ink=False):
    names = names.split(',')
    if sheet == '--despill':
        found = ((n, np.asarray(Image.open(os.path.join(ROOT, 'assets', f'e-{n}.webp')).convert('RGBA'))) for n in names)
    else:
        found = figures(keyed(Image.open(sheet).convert('RGB'), ink), names)
    for name, out in found:
        out = despill(out, name, ink)
        if ink:
            out = tone(out, name)
        save(name, headroom(out) if name == 'marionette' else out)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], '--ink' in sys.argv)
