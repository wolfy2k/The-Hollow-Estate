"""The signposts in ink: cuts the painted sheets of their parts into assets/ink-sign.webp (the road: bare oak) and assets/ink-trail.webp
(the Summit: the same oak gone grey, with snow on it) and writes their places into js/data-ink.js. Of the bare sheet's iron lamp it also
makes the party's own lantern in old brass: assets/ink-lantern.webp (js/scene-lantern-art.js).

    python dev/make_ink_sign.py <bare sheet> <snowy sheet> <camp sheet>     # as they came from the painter, 2720 px wide, flat magenta behind; the
    # bare one is the snowy one with the snow taken off, part for part; of the camp's (dev/make_camps.py) only the flag of its post is taken

A board is kept in two pieces, so that it can be any length: the long left part and the tip, whose left edge fades in over it. Each kind
of road has its own wood (TINT), drawn here once. `shade` is the bare outline: the shadow behind a board and the dark over it.
Sizes the game needs to lay the pieces (SIGN_INK in js/scene-signpost-ink.js) are in px of the painted sheet, like here.
"""
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

sys.path.insert(0, str(Path(__file__).parent))
from make_foes_chroma import despill, keyed

ROOT = Path(__file__).resolve().parent.parent
F = .43                                 # px kept of each painted px: about 2.2 px per virtual px on a board
PAD, TIP, FADE = 10, 480, 60            # room for the coloured rim; length of the tip piece; how much of it fades in
BOARDS = {'a': (725, 140, 2479, 481, 236), 'b': (725, 541, 2479, 882, 240)}     # box; where the wood ends and the icicles hang
POST, POST_CUT, POST_LOW = (246, 82, 512, 1482), 1190, 860                      # upper piece to POST_CUT, lower one from POST_LOW
BARE = {'a': (250, 480), 'b': (1240, 1480)}           # the painter gave both boards the same icicles: each loses one bunch
STRAP, BRACKET, LAMP = (851, 952, 968, 1442), (1205, 976, 1761, 1415), (2023, 943, 2349, 1423)
FLAG, SPEAR = (2012, 1030, 2650, 1336), (1964, 926, 2012, 1414)       # on the camp's sheet: the cloth, the rod it is laced to
WINDOW = (2099, 1182, 2280, 1362)       # the lamp's amber window; it is made taller, for the party's flame is
LANTERN = .7                            # px kept of the party's lantern: on the loading screen it is large
BRASS = (10, 7, 4), (72, 48, 20), (140, 99, 44), (222, 184, 112)               # from its ink to its glints
TINT = {'': (.64, .62, .60, None), 'hard': (.66, .46, .42, None), 'loc': (.52, .48, .86, (202, 182, 255)),
        'ms': (.80, .66, .42, (232, 196, 112)), 'hot': (1.08, .92, .66, (255, 215, 106)),
        'back': (.50, .66, .98, None), 'frost': (.64, .80, 1.14, None)}
KINDS = [('a', ''), ('b', ''), ('a', 'hard'), ('b', 'hard'), ('a', 'loc'), ('a', 'ms'), ('a', 'hot'), ('b', 'hot')]


def squeeze(a, y0, y1, k):
    """Rows y0..y1 of a picture made k times as high."""
    mid = Image.fromarray(a[y0:y1]).resize((a.shape[1], max(1, round((y1 - y0) * k))), Image.LANCZOS)
    return np.concatenate([a[:y0], np.asarray(mid), a[y1:]])


def snowy(a):
    """How much of each pixel is snow or ice (pale and blue), 0..1."""
    c = a[..., :3].astype(float)
    return ndi.gaussian_filter(((c[..., 2] >= c[..., 0] - 2) & (c.max(2) > 95)).astype(float), 1.2)[..., None]


def oak(cut, name, snow=True):
    x0, y0, x1, y1, ice = BOARDS[name]
    if not snow:
        return cut[y0:y0 + ice + 12, x0:x1].copy()
    a = cut[y0:y1, x0:x1].copy()
    a[ice:, slice(*BARE[name])] = 0
    return squeeze(a, ice, y1 - y0, .5)


def board(a, kind):
    a = np.pad(a, ((PAD, PAD), (PAD, PAD), (0, 0)))
    if kind == 'shade':
        a[..., :3] = (3, 6, 13)
        return a
    *mul, rim = TINT[kind]
    c, snow = a[..., :3].astype(float), snowy(a)
    a[..., :3] = np.clip(c * (snow * .93 + (1 - snow) * np.array(mul)), 0, 255)
    if rim:                                                     # a thin line of its colour round the black outline
        al = a[..., 3:] / 255.
        out = np.clip(8 - ndi.distance_transform_edt(a[..., 3] < 128), 0, 1)[..., None]
        full = al + out * (1 - al)
        a[..., :3] = (a[..., :3] * al + np.array(rim) * out * (1 - al)) / np.maximum(full, 1e-3)
        a[..., 3:] = full * 255
    return a


def faded(a, axis):
    """The first FADE px come in softly."""
    ramp = np.clip(np.arange(a.shape[axis]) / FADE, 0, 1)
    a = a.copy()
    a[..., 3] = (a[..., 3] * (ramp[None, :] if axis else ramp[:, None])).astype('uint8')
    return a


def two(out, key, a):
    """The long part and the tip. The shade is see-through, so its two meet edge to edge: laid over each other they show a darker band."""
    n = a.shape[1] - PAD - TIP
    tip = faded(a[:, n:], 1)
    if key.endswith('shade'):
        tip[:, FADE:], tip[:, :FADE] = a[:, n + FADE:], 0
    out[key], out[key + '-tip'] = a[:, :n + FADE], tip


def post(out, mul, cut):
    x0, y0, x1, y1 = POST
    c = cut[y0:y1, x0:x1].copy()
    wood = ndi.gaussian_filter(np.clip((c[..., 0].astype(float) - c[..., 2]) / 25, 0, 1), 2)[..., None]       # its iron bands stay iron
    c[..., :3] = c[..., :3] * (.95 * snowy(c) + (1 - snowy(c)) * (wood * np.array(mul) + (1 - wood) * .76))  # as dark as the boards
    out['post'], out['post-foot'] = c[:POST_CUT - y0], faded(c[POST_LOW - y0:], 0)


def road(cut, camp):
    out = iron(cut)
    for key, (x0, y0, x1, y1) in (('flag', FLAG), ('spear', SPEAR)):
        out[key] = camp[y0:y1, x0:x1]
    for name, kind in KINDS + [('a', 'shade'), ('b', 'shade')]:
        two(out, name + (f'-{kind}' if kind else ''), board(oak(cut, name, False), kind))
    post(out, (.76, .76, .76), cut)
    return out


def trail(cut):
    """The Summit: the road's oak gone grey in the frost, its way back a darker plank (sheet iron looked like slate: owner, 2027-01-01)."""
    out = iron(cut)
    for name in 'ab':
        for key, kind in (('', 'frost'), ('-hot', 'hot'), ('-shade', 'shade')):
            two(out, name + key, board(oak(cut, name), kind))
    for key, kind in (('', 'back'), ('-hot', 'hot'), ('-shade', 'shade')):
        two(out, 'back' + key, board(oak(cut, 'b'), kind))
        out['back' + key] = out['back' + key][:, :420]                     # it is always short
    post(out, (.56, .72, 1.02), cut)
    return out


def iron(cut):
    out = {}
    x0, y0, x1, y1 = BRACKET
    out['bracket'] = cut[y0:y1, x0:x1]
    x0, y0, x1, y1 = STRAP
    out['strap'] = cut[y0:y1, x0:x1]
    x0, y0, x1, y1 = LAMP
    lamp = cut[y0:y1, x0:x1].copy()
    wx0, wy0, wx1, wy1 = WINDOW
    lamp[wy0 - y0:wy1 - y0, wx0 - x0:wx1 - x0] = (14, 10, 6, 255)
    out['lamp'] = squeeze(lamp, wy0 - y0, wy1 - y0, 1.35)
    return out


def lantern(cut):
    """The party's lantern: the same lamp in old brass, its iron's greys turned into browns and golds; the window is empty and dark."""
    a = iron(cut)['lamp']
    glass = (a[..., :3] == (14, 10, 6)).all(-1)
    lum = np.clip(a[..., :3].astype(float).min(2) / 150, 0, 1)                  # min: the amber glints of the old window go dark
    for i, col in enumerate(zip(*BRASS)):
        a[..., i] = np.where(glass, a[..., i], np.interp(lum, (0, .3, .62, 1), col))
    small(a, LANTERN).save(ROOT / 'assets/ink-lantern.webp', quality=88, method=6)


def small(a, F=F):
    """Scaled down with the colour weighed by its alpha: no dark or pink rim."""
    f = a.astype(float)
    f[..., :3] *= f[..., 3:] / 255
    size = (max(1, round(a.shape[1] * F)), max(1, round(a.shape[0] * F)))
    ch = [np.asarray(Image.fromarray(f[..., i].astype('float32')).resize(size, Image.LANCZOS)) for i in range(4)]
    al = np.clip(ch[3], 0, 255)
    rgb = [np.clip(c * 255 / np.maximum(al, 1), 0, 255) for c in ch[:3]]
    return Image.fromarray(np.dstack([*rgb, al]).round().astype('uint8'))


def sheet(group, out):
    """Lays the pieces on assets/ink-<group>.webp; returns their lines for js/data-ink.js."""
    pics, width, at, x, y, row = {k: small(a) for k, a in out.items()}, 820, {}, 0, 0, 0
    for key in sorted(pics, key=lambda k: -pics[k].height):
        w, h = pics[key].size
        if x + w > width:
            x, y, row = 0, y + row + 4, 0
        at[key], x, row = (x, y, w, h), x + w + 4, max(row, h)
    im, file = Image.new('RGBA', (width, y + row)), ROOT / f'assets/ink-{group}.webp'
    for key, (x, y, _, _) in at.items():
        im.paste(pics[key], (x, y))
    im.save(file, quality=88, method=6)
    print(file.name, im.size, file.stat().st_size // 1024, 'KB')
    return ''.join(f" '{group}-{k}':['{group}',{','.join(map(str, at[k]))}],\n" for k in sorted(at))


def main():
    bare, snowy_cut, camp = (despill(keyed(Image.open(f).convert('RGB'), ink=True), ink=True) for f in sys.argv[1:4])
    lantern(bare)
    lines, data = sheet('sign', road(bare, camp)) + sheet('trail', trail(snowy_cut)), ROOT / 'js/data-ink.js'
    text = re.sub(r"^ '(sign|trail)-.*\n", '', data.read_text(encoding='utf-8'), flags=re.M)
    i = text.rindex('});')
    head = text[:i].rstrip('\n')
    data.write_bytes((head + ('' if head.endswith(',') else ',') + '\n' + lines + text[i:]).encode('utf-8'))


if __name__ == '__main__':
    main()
