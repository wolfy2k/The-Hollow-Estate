"""The houses of the village with their lights out: assets/v-<id>.webp -> assets/v-<id>-dark.webp.
Finds the light painted into a picture (yellow glass, lanterns, the forge) and the warm glow it throws on walls and snow;
the glass becomes dark and bluish, its frames stay, walls and snow get the cold of the night. Same size, same outline.
    python tools/lightsout.py                every house
    python tools/lightsout.py tavern-3 ...   only these
    python tools/lightsout.py --sheet=x.png [names]   lit and dark side by side, writes no asset
Needs pillow and numpy. Run it again after a house picture has changed."""
import glob
import os
import re
import sys

import numpy as np
from PIL import Image, ImageFilter

HOUSES = ('abbey', 'archive', 'board', 'coach', 'guild', 'sanitarium', 'shop', 'smith', 'tavern', 'graveyard')
# Light on what is no glass (plaster, ground, straw): x, y and radius in % of the picture's width.
WALLS = {
    'coach': '38,38.5,9', 'coach-1': '39.6,39.6,9 74,43,8', 'coach-2': '38,39,9 73.4,42,8', 'coach-3': '39.6,38,9 74,42,8',
    'guild': '41,45,12', 'guild-1': '41.5,42,12', 'guild-2': '41,42,11', 'guild-3': '41,50,12 14.6,50,7',
    'sanitarium': '32.5,45.5,10', 'sanitarium-1': '35,45,5 46,45.5,9', 'sanitarium-2': '35,45,5 45,46,8',
    'sanitarium-3': '33,48,6 44.5,48.5,8', 'board': '31,53,13',
    'smith-1': '74.7,61,9 32,59,9', 'smith-2': '75,62.6,9 38,60,9', 'smith-3': '35,61,9'}
# The forge: its fire has died down to embers.
FIRES = {'smith': '43,49,10', 'smith-1': '42,49,11 72,50,11', 'smith-2': '42,49,11 72,50,11', 'smith-3': '42,50,11'}
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')


def ramp(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def blur(m, r):
    return np.asarray(Image.fromarray((np.clip(m, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))) / 255


def mix(a, b, k):
    return a + (b - a) * k[..., None]


def spots(name):
    """The windows of this picture as VWIN (js/village-art.js) has them: x, y and size in % of it."""
    js = open(os.path.join(ROOT, '..', 'js', 'village-art.js'), encoding='utf8').read()
    m = re.search(r"\n '?%s'?:\{ar:[\d.]+,w:((?:'[^']*'\s*\+?\s*)+)" % re.escape(name), js)
    text = ''.join(re.findall(r"'([^']*)'", m.group(1))) if m else ''
    return [tuple(float(v) for v in p.split(',')) for p in text.split()]


def dark(im, name):
    a = np.asarray(im.convert('RGBA')).astype(float) / 255
    c, alpha = a[..., :3], a[..., 3]
    r, g, b = c[..., 0], c[..., 1], c[..., 2]
    top, low = c.max(2), c.min(2)
    sat = (top - low) / np.maximum(top, 1e-3)
    lum = c @ np.array([.3, .59, .11])
    unit = im.width / 500
    h, w = lum.shape
    yy, xx = np.mgrid[0:h, 0:w]
    known = np.zeros((h, w))  # round a window we know of, fainter light counts too
    for x, y, s in spots(name):
        d = np.hypot(xx - x * w / 100, yy - y * h / 100) / (max(s, 1.2) * w / 100 * 1.15)
        known = np.maximum(known, 1 - ramp(d, .75, 1.15))

    def rings(text):
        m = np.zeros((h, w))
        for p in text.split():
            x, y, s = (float(v) * w / 100 for v in p.split(','))
            m = np.maximum(m, 1 - ramp(np.hypot(xx - x, yy - y) / s, .8, 1.1))
        return m

    wall, fire = rings(WALLS.get(name, '')), rings(FIRES.get(name, ''))
    solid = alpha > .5
    # 1. the light itself: bright and yellow to orange
    sure = ramp(top, .58, .74) * ramp(sat, .32, .46) * ramp(r - b, .2, .32)
    faint = ramp(top, .5, .66) * ramp(r - b, .1, .2) * known
    lit = np.maximum(sure, faint) * solid
    beside = np.clip(blur(lit, 2.2 * unit) * 2.4, 0, 1)
    lit = np.maximum(lit, beside * ramp(top, .55, .7) * ramp(r - b, .05, .13) * solid)  # the white hearts of bright panes
    near = np.clip(blur(lit, 3.2 * unit) * 2.6, 0, 1)
    wide = np.clip(blur(lit, 17 * unit) * 4.5, 0, 1)  # as far as its glow reaches on the walls
    warm = ramp(r - b, .04, .16)
    # 2. walls and wood in its glow: the same stuff without the lamp, the nearer the more
    cold = c * mix(np.full((h, w, 3), [.46, .58, .84]), np.full((h, w, 3), [.56, .65, .98]), wall)
    out = mix(c, cold, warm * np.clip(wide * .6 + near * .4, 0, 1))
    # 3. snow in lamplight: back to the blue of the rest
    snow = warm * ramp(top, .55, .75) * (1 - ramp(sat, .42, .58)) * (1 - near * .6 * (1 - wall))
    out = mix(out, np.stack([lum * .84, lum * .93, lum * 1.06], 2), snow * .85)
    # 4. the glass: dark, with a faint sheen of the night where it was brightest; a wall lit orange is no glass
    shade = ramp(lum, .42, .92)
    glass = np.stack([.10 + .10 * shade, .125 + .13 * shade, .17 + .17 * shade], 2)
    pane = ramp(g / np.maximum(r, 1e-3), .62, .76) * (1 - wall) * (1 - fire)
    out = mix(out, glass, np.clip(lit * 1.25, 0, 1) * pane)
    # 5. embers: a dull red where the fire was hottest, soot around it
    heat = ramp(r - b, .15, .6) * fire
    embers = np.stack([.13 + .34 * ramp(lum, .55, .85), .085 + .09 * ramp(lum, .55, .85), .07 + .02 * lum], 2)
    out = mix(out, embers, np.clip(np.maximum(heat, lit * fire), 0, 1) * .92)
    return Image.fromarray((np.clip(np.dstack([out, alpha]), 0, 1) * 255).round().astype('uint8'), 'RGBA')


def names():
    return sorted(os.path.basename(p)[2:-5] for h in HOUSES for p in glob.glob(f'{ROOT}/v-{h}*.webp') if not p.endswith('-dark.webp'))


if __name__ == '__main__':
    want = [x for x in sys.argv[1:] if not x.startswith('--')] or names()
    sheet = next((x[8:] for x in sys.argv if x.startswith('--sheet=')), '')
    pics = [(n, Image.open(f'{ROOT}/v-{n}.webp').convert('RGBA')) for n in want]
    if not sheet:
        for n, im in pics:
            dark(im, n).save(f'{ROOT}/v-{n}-dark.webp', quality=88, method=6, alpha_quality=95)
        print(f'lightsout: {len(pics)} pictures')
        sys.exit()
    W, H, cols = 460, 400, 4
    page = Image.new('RGBA', (W * cols, H * -(-len(pics) * 2 // cols)), (150, 165, 186, 255))
    for i, (n, im) in enumerate(pics):
        for j, p in enumerate((im, dark(im, n))):
            p = p.copy()
            p.thumbnail((W, H))
            k = i * 2 + j
            page.alpha_composite(p, (k % cols * W, k // cols * H))
    page.convert('RGB').save(sheet)
