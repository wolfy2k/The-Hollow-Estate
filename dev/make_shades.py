"""Bakes the shadows of announced attacks (js/scene-omens.js): assets/shade-<foe>.webp from the foe's own picture.

A shade is the foe's outline as light would throw it: crisp near the feet, softer the higher it falls, wider towards the top, uneven like
smoke, dissolving downwards (four-legged ones also towards the tail). Black with alpha only; the scene decides how strong it is.
Needs Pillow and numpy. Run:  python dev/make_shades.py [foe ...]   (no names = all of FOE_KINDS). Prints the SHADES table for scene-omens.js."""
import math, os, re, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ART = os.path.join(ROOT, 'assets')
WORK, OUT = 900, 520          # working height, height of the finished file
BEASTS = {'wolf', 'hound', 'wolf-sup', 'hound-sup'}    # four legs: only the head and shoulders stay
rng = np.random.default_rng(7)


def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def noise(h, w, cell, octaves=4):
    out, amp, total = np.zeros((h, w)), 1.0, 0.0
    for o in range(octaves):
        c = max(4, cell / 2 ** o)
        g = Image.fromarray((rng.random((int(h / c) + 3, int(w / c) + 3)) * 255).astype('uint8'))
        out += amp * np.asarray(g.resize((w, h), Image.BICUBIC), float) / 255
        total += amp
        amp *= .5
    return out / total


def remap(a, dy, dx):
    """a sampled at (y+dy, x+dx), bilinear."""
    h, w = a.shape
    y, x = np.mgrid[0:h, 0:w]
    y, x = np.clip(y + dy, 0, h - 1.001), np.clip(x + dx, 0, w - 1.001)
    i, j = y.astype(int), x.astype(int)
    f, g = y - i, x - j
    return (a[i, j] * (1 - f) + a[i + 1, j] * f) * (1 - g) + (a[i, j + 1] * (1 - f) + a[i + 1, j + 1] * f) * g


def blur(a, r):
    return np.asarray(Image.fromarray((a * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(float(r))), float) / 255


def soften(m, near, far, mottle, warp, fade, graded=True):
    h, w = m.shape
    m = remap(m, (noise(h, w, 90, 3) - .5) * warp * 2, (noise(h, w, 90, 3) - .5) * warp * 2)
    d = (1 - np.mgrid[0:h, 0:w][0] / h if graded else np.zeros_like(m)) * 5
    layers = np.stack([blur(m, r) for r in np.linspace(near, far, 6)])
    i = np.minimum(4, d.astype(int))
    f = d - i
    m = np.take_along_axis(layers, i[None], 0)[0] * (1 - f) + np.take_along_axis(layers, (i + 1)[None], 0)[0] * f
    m *= 1 - mottle * ss(.35, .75, noise(h, w, 150))
    y, x = np.mgrid[0:h, 0:w]
    m *= fade(x / w, y / h, noise(h, w, 120))
    return np.clip(m + (rng.random((h, w)) - .5) * .012 * (m > .01), 0, 1)   # grain against banding


def save(name, m):
    h, w = m.shape
    a = np.zeros((h, w, 4), 'uint8')
    a[..., :3] = (9, 8, 14)
    a[..., 3] = (m * 255).astype('uint8')
    im = Image.fromarray(a)
    im = im.resize((round(w * OUT / h), OUT), Image.LANCZOS)
    path = os.path.join(ART, f'shade-{name}.webp')
    im.save(path, quality=55, alpha_quality=70, method=6)
    return im.size, os.path.getsize(path)


def outline(key, h):
    im = Image.open(os.path.join(ART, f'e-{key}.webp')).convert('RGBA')
    a = np.asarray(im.split()[3].resize((round(im.width * h / im.height), h), Image.LANCZOS), float)
    return np.clip((a - 70) * 1.9, 0, 255) / 255


def foe(key):
    beast = key in BEASTS
    a = np.pad(outline(key, 760 if beast else WORK), 60 if beast else ((60, 60), (150, 150)))
    h, w = a.shape
    feet = a[int(h * .82):h - 60].sum(0)
    ax = float((feet * np.arange(w)).sum() / max(1, feet.sum()))
    if beast:
        m = soften(a, 4, 6.5, .24, 5, lambda x, y, n: (1 - ss(.34, .80, x + (n - .5) * .42)) * (1 - ss(.50, .86, y + (n - .5) * .35)))
    else:                                       # thrown from below: the higher, the wider
        x = np.arange(w)
        for y in range(h):
            z = 1.06 + .34 * (1 - y / h)
            a[y] = np.interp((x - ax) / z + ax, x, a[y], left=0, right=0)
        m = soften(a, 2.5, 6, .24, 6, lambda x, y, n: 1 - ss(.62, .98, y + (n - .5) * .35))
    size, kb = save(key, m)
    print(f" {key}:{ax / w:.3f},", '//', size, f'{kb / 1024:.0f} KB')


if __name__ == '__main__':
    src = open(os.path.join(ROOT, 'js', 'data-enemies.js'), encoding='utf8').read()
    kinds = re.search(r'const FOE_KINDS=\{(.*?)\};', src, re.S).group(1)
    names = sys.argv[1:] or [k for group in re.findall(r"'([a-z ]+)'", kinds) for k in group.split()]
    if not sys.argv[1:]:                        # and the superiors with a picture of their own
        names += [k + '-sup' for k in re.search(r"const SUP_ART='([a-z ]+)'", src).group(1).split()]
    for key in names:
        foe(key)
