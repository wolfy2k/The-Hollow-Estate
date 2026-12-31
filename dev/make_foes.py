"""Cuts foes out of one painted sheet (docs/ART-PROMPTS-FOES.md: rows of dark figures on white) into assets/e-<key>.webp.

The figures are found by themselves (not by equal cells) and named in reading order, rows parted by a slash. Each is unmixed from the white
paper at its edge, keeps its own colours, and gets the repairs its painting needs (`clean`, `mist`). Two that touch must be parted first.
The superiors have dev/make_superiors.py. Needs Pillow, numpy and scipy. Run:  python dev/make_foes.py sheet.jpg servant,revenant/hound,leech"""
import math, multiprocessing, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
MIST = {'shade': (.56, .36, .62), 'bride': (.74, .5, .62), 'steward': (0, .8, .84), 'widow': (.25, .72, .8), 'ratcatcher': (.35, .82, .88)}   # right of x and under y, or anywhere under the last: pale paint is mist, half transparent

PAPER = {'doll': 243, 'servant': 236}   # white from here on is paper (else 226)
HOLE = {'doll': 250, 'servant': 250}     # and a hole inside the figure must hold one pixel this white (else 236)


def figures(im, rows):
    """One picture per name, the neighbours painted over with white. Loose bits belong to the nearest figure."""
    a = np.asarray(im).copy()
    ink = ndi.binary_dilation(a.min(2) < 236, iterations=4)
    lab, n = ndi.label(ink)
    box, size = ndi.find_objects(lab), ndi.sum(ink, lab, range(1, n + 1))
    big = sorted(sorted(range(n), key=lambda i: -size[i])[:sum(map(len, rows))], key=lambda i: box[i][0].stop)
    small = [i for i in range(n) if i not in big and size[i] > 150]
    mid = lambda i: ((box[i][0].start + box[i][0].stop) / 2, (box[i][1].start + box[i][1].stop) / 2)
    gap = lambda i, j: math.hypot(*(max(box[j][k].start - mid(i)[k], mid(i)[k] - box[j][k].stop, 0) for k in (0, 1)))
    own = {j: [j] for j in big}
    for i in small:
        own[min(big, key=lambda j: gap(i, j))].append(i)
    for row in rows:
        line, big = sorted(big[:len(row)], key=lambda i: mid(i)[1]), big[len(row):]
        for name, j in zip(row, line):
            b = [box[i] for i in own[j]]
            y0, y1 = max(0, min(q[0].start for q in b) - 12), max(q[0].stop for q in b) + 12
            x0, x1 = max(0, min(q[1].start for q in b) - 12), max(q[1].stop for q in b) + 12
            mine = np.isin(lab[y0:y1, x0:x1], [i + 1 for i in own[j]])
            yield name, Image.fromarray(np.where(mine[..., None], a[y0:y1, x0:x1], 255).astype('uint8'))


def mist(out, src, right, under, low):
    """Pale paint there lets the ground through; small flames that float by themselves stay solid."""
    h, w = src.shape[:2]
    c = src.astype(float)
    mn = c.min(2)
    y, x = np.mgrid[0:h, 0:w]
    zone = np.clip(np.maximum(np.minimum(x / w - right, y / h - under), y / h - low) / .04, 0, 1) * (mn > 100)
    lab, n = ndi.label(mn < 236)
    size = ndi.sum(np.ones_like(mn), lab, range(1, n + 1))
    flame = ndi.binary_fill_holes((lab > 0) & (lab != 1 + int(np.argmax(size))) & (x / w < right + .2) & (y / h < low + .08) & ~small(mn < 236, 12))
    soft = np.clip((249 - mn) / 135, 0, 1)
    al = out[..., 3] / 255 * (1 - zone) + soft * zone
    solid = ndi.gaussian_filter(flame.astype(float), .8)
    al = np.where(ndi.binary_dilation(flame, iterations=2), np.maximum(solid, soft), al)
    m = np.maximum(al, .08)[..., None]
    new = np.clip((c - 255 * (1 - m)) / m, 0, 255)
    where = ((zone > 0) | (al != out[..., 3] / 255))[..., None]
    out[..., :3] = np.where(where, new, out[..., :3])
    out[..., 3] = al * 255
    return out


def matte(im, name):
    """A dark figure off white paper. Paper is what is white, also in small holes; an edge pixel is unmixed: how much paper shows through it."""
    a = np.asarray(im).astype(float)
    mn = a.min(2)
    lab, n = ndi.label(mn >= PAPER.get(name, 226))
    size = ndi.sum(np.ones_like(mn), lab, range(1, n + 1))
    rim = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]])))
    top = ndi.maximum(mn, lab, range(1, n + 1))
    keep = [i + 1 for i in range(n) if i + 1 in rim or (size[i] > 5 and top[i] >= HOLE.get(name, 236))]
    bg = np.isin(lab, keep) & (lab > 0)
    band = ndi.binary_dilation(bg, iterations=3) & ~bg
    far = np.where(bg | band, 999, mn)
    dark = np.minimum(ndi.minimum_filter(far, 13), 150)              # how dark the figure is just inside
    dark = np.where(dark >= 150, ndi.minimum_filter(mn, 7), dark)    # a thin string has no inside
    al = np.where(bg, 0, np.where(band, np.clip((248 - mn) / np.maximum(248 - dark, 40), 0, 1), 1))
    m = np.maximum(al, .08)[..., None]
    rgb = np.where(band[..., None], np.clip((a - 255 * (1 - m)) / m, 0, 255), a)
    return np.dstack([rgb, al * 255]).astype('uint8')


def small(mask, limit):
    lab, n = ndi.label(mask)
    z = ndi.sum(mask, lab, range(1, n + 1))
    return np.isin(lab, [i + 1 for i, v in enumerate(z) if v < limit])


def edge(al):
    return ndi.distance_transform_edt(np.pad(al > 128, 1))[1:-1, 1:-1]


def clean(out, name):
    """What the painting still has of the old cut-out: blue and purple fringe, bright dust along the edge; a puppet's strings fade upwards."""
    al = out[..., 3].astype(float)
    if name in ('servant', 'revenant'):
        c = out[..., :3].astype(float)
        med = np.dstack([ndi.median_filter(c[..., k], 7) for k in range(3)])
        r, g, b = c[..., 0], c[..., 1], c[..., 2]
        for _ in range(3):
            d = edge(al)
            al[(d < 7) & (b > g + 13) & (b > 62) & ((name == 'revenant') | (r > g))] = 0
            al[(d < 5) & small((c.min(2) > 110) & (d < 9), 40)] = 0
        d = edge(al)
        dust = small((c.max(2) > med.max(2) + 36) & (d < 24), 45)
        dust = ndi.gaussian_filter(ndi.binary_dilation(dust).astype(float), .6)[..., None]
        out[..., :3] = np.clip(c * (1 - dust) + med * dust, 0, 255)
        al[small(al > 60, 60)] = 0
        al = np.minimum(al, ndi.gaussian_filter(al, .8) * 1.25)
    if name == 'doll':                          # the old painting ended in the middle of her bonnet: round it off, with an ink line
        y0 = np.where((al > 128).any(1))[0][0]
        flat = np.where(al[y0 + 2] > 128)[0]
        mid, half = (flat[0] + flat[-1]) / 2, (flat[-1] - flat[0]) / 2 + 4
        x0, x1 = round(mid - half - 16), round(mid + half + 16)
        x, y = np.arange(x0, x1 + 1), np.arange(al.shape[0])[:, None]
        arc = y0 + 2 + half * .32 * np.abs((x - mid) / half) ** 2.4
        inside = np.clip(y - arc, 0, 1)
        ink = np.clip((y - arc) / 5, 0, 1)[..., None]
        near = (y < y0 + half * .6)
        al[:, x0:x1 + 1] = np.where(near, al[:, x0:x1 + 1] * inside, al[:, x0:x1 + 1])
        out[:, x0:x1 + 1, :3] = np.where(near[..., None], out[:, x0:x1 + 1, :3] * ink + (1 - ink) * 14, out[:, x0:x1 + 1, :3])
    if name == 'marionette':
        solid = al > 128
        thick = ndi.binary_dilation(ndi.binary_opening(solid, iterations=4), iterations=6)
        top = np.where(ndi.binary_opening(solid, iterations=8).any(1))[0][0] - 25
        y = np.arange(al.shape[0])[:, None]
        al = np.where(thick, al, al * np.clip((y - top) / (al.shape[0] * .16), 0, 1))
        al[:max(0, top)] = 0
    if name in ('ghoul', 'steward', 'krakonos', 'widow', 'ratcatcher'):
        c = out[..., :3].astype(float)
        lum, sat = c.mean(2), c.max(2) - c.min(2)
        band = (edge(al) <= 2.5) & (al > 10) & (lum > 30) & (sat < 55)   # white paper left on the rim
        c *= np.where(band, 30 / np.maximum(lum, 1), 1)[..., None]
        al = np.where(band & (al < 170), al * .55, al)
        if name == 'widow':   # pale mist paint low on the dress: dark teal, not white
            y = np.arange(al.shape[0])[:, None] / al.shape[0]
            x = np.arange(al.shape[1])[None, :] / al.shape[1]
            hand = (x > .32) & (x < .58) & (y > .5) & (y < .72)
            misty = (y > .58) & ~hand & (al > 10) & (lum > 42) & (sat < 55)
            teal = np.dstack([lum * .07, lum * .18, lum * .22])
            c = np.where(misty[..., None], teal, c)
        out[..., :3] = np.clip(c, 0, 255)
    out[..., 3] = np.clip(al, 0, 255)
    return out


def one(job):
    name, im = job
    out = clean(matte(im, name), name)
    if name in MIST:
        out = mist(out, np.asarray(im), *MIST[name])
    out = Image.fromarray(out, 'RGBA')
    out = out.crop(out.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox())
    out.thumbnail((720, 900), Image.LANCZOS)
    dst = os.path.join(ROOT, 'assets', f'e-{name}.webp')
    out.save(dst, 'WEBP', quality=88, method=6)
    return f'{name} {out.size} {os.path.getsize(dst) // 1024} KB'


def main(sheet, names):
    jobs = list(figures(Image.open(sheet).convert('RGB'), [r.split(',') for r in names.split('/')]))
    with multiprocessing.Pool(4) as pool:
        print('\n'.join(pool.map(one, jobs)))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
