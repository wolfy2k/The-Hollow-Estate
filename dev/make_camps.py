"""The camps of the village map, laid from the painted sheet of their parts (snow with a ring of stones, a dark and an ochre tent as on
the road, coach, chest, goods), so that no two neighbours look alike: -chest, -sacks, -tents (both tents), -coach. The flames are a
picture of their own (v-camp-fire.webp, not made here), so each camp's fire burns as high as the map wants it; v-camp.webp is the
first one with its fire in it, for the road map and the lists. Each also as nobody has reached it yet (-cold): no warm light.

    python dev/make_camps.py <sheet>        # as it came from the painter, 2720 px wide, flat magenta behind (its flag: make_ink_sign.py)

Needs Pillow, numpy, scipy and opencv-python."""
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi

sys.path.insert(0, str(Path(__file__).parent))
from make_foes_chroma import despill, keyed

A = Path(__file__).resolve().parent.parent / 'assets'
SIZE, FIRE = (420, 282), (279, 203)      # the middle of the ring of stones: .vcamp-fire in css/village.css burns there
PARTS = {'snow': (80, 288, 1034, 772), 'dark': (1086, 85, 1811, 875), 'ochre': (1896, 87, 2621, 877), 'coach': (110, 875, 692, 1437),
         'chest': (807, 1011, 1267, 1396), 'sacks': (1363, 1013, 1847, 1387)}
RING = (742, 515, 168, 104)              # on the sheet: middle and half size of the stones with the soot round them
LAMP = (220, 560)                        # the lantern in the door of a tent, from the tent's corner
SNOW = (1.3, 1.24, 1.17)                 # the painted snow brought to the tone of the map's
LUM = np.array([.3, .59, .11], np.float32)
# what stands where: part, middle of its foot, scale; what is further back first
LOOKS = {'chest': [('ochre', 112, 200, .245), ('chest', 352, 176, .165)],
         'sacks': [('dark', 112, 200, .245), ('sacks', 350, 176, .17)],
         'tents': [('dark', 222, 150, .18), ('ochre', 104, 206, .235)],
         'coach': [('dark', 108, 200, .24), ('coach', 340, 178, .225)]}


def scaled(a, k):
    """Scaled with the colour weighed by its alpha: no dark or pink rim."""
    f = a.astype(np.float32)
    f[..., :3] *= f[..., 3:] / 255
    f = cv2.resize(f, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
    f[..., :3] = f[..., :3] * 255 / np.maximum(f[..., 3:], 1)
    return Image.fromarray(np.clip(f, 0, 255).round().astype(np.uint8))


def ground(cut):
    """The trodden snow, its ring of stones brought to size, its edge running out into the snow of the map."""
    x0, y0, x1, y1 = PARTS['snow']
    a, (cx, cy, rx, ry) = cut[y0:y1, x0:x1].copy(), RING
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
    d = np.hypot((xx - cx) / rx, (yy - cy) / ry)
    ring = a.copy()
    ring[..., 3] = ring[..., 3] * np.clip((1 - d) / .12, 0, 1)
    left, wide = round(cx - 1.45 * rx - x0), round(2.9 * rx)             # bare snow from the left end over the ring and its soot
    side = cv2.resize(a[:, 130:430], (wide, a.shape[0]), interpolation=cv2.INTER_LINEAR)
    k = np.clip((1.42 - d[:, left:left + wide]) / .2, 0, 1)[..., None]
    a[:, left:left + wide, :3] = a[:, left:left + wide, :3] * (1 - k) + side[:, ::-1, :3] * k
    a[..., :3] = np.clip(a[..., :3] * np.array(SNOW), 0, 255)
    s = .435
    snow, stones = scaled(a, s), scaled(ring, .33)
    im = Image.new('RGBA', SIZE)
    im.paste(snow, (2, SIZE[1] - snow.height - 4))
    b = np.asarray(im).copy()
    edge = np.clip(ndi.distance_transform_edt(np.pad(b[..., 3] > 128, 1))[1:-1, 1:-1] / 16, 0, 1)
    b[..., 3] = b[..., 3] * edge ** .8
    im = Image.fromarray(b)
    im.alpha_composite(stones, (round(FIRE[0] - (cx - x0) * .33), round(FIRE[1] - (cy - y0) * .33)))
    return im


def shade(im, x, y, w, dark=.5):
    """A soft shadow on the snow under something w wide whose middle foot is at (x, y)."""
    m = Image.new('L', SIZE, 0)
    ImageDraw.Draw(m).ellipse((x - w * .5, y - w * .17, x + w * .56, y + w * .07), fill=round(255 * dark))
    m = np.minimum(np.asarray(m.filter(ImageFilter.GaussianBlur(4))), np.asarray(im)[..., 3])
    im.alpha_composite(Image.fromarray(np.dstack([np.full((*m.shape, 3), (18, 24, 36), np.uint8), m])))


def near(x, y, r, flat=1.):
    yy, xx = np.mgrid[0:SIZE[1], 0:SIZE[0]].astype(np.float32)
    return np.clip(1 - np.hypot(xx - x, (yy - y) / flat) / r, 0, 1)[..., None]


def lit(im, lamps):
    """The fire and the lanterns on what stands round them; embers under the logs."""
    a = np.asarray(im).astype(np.float32)
    k = near(*FIRE, 120, .62) ** 1.3
    c = a[..., :3] * (1 + k * np.array([1.05, .58, .1], np.float32))
    c += near(FIRE[0], FIRE[1] - 4, 30, .5) * np.array([170, 72, 10], np.float32)
    for x, y, r in lamps:
        c += near(x, y, r) ** 1.5 * np.array([120, 66, 14], np.float32)
    return Image.fromarray(np.dstack([np.clip(c, 0, 255), a[..., 3]]).astype(np.uint8))


def cold(im, lamps):
    """No warm light: the colours duller and blue, the lanterns dark."""
    a = np.asarray(im).astype(np.float32)
    rgb = a[..., :3]
    rgb = (rgb * .5 + (rgb @ LUM)[..., None] * .5) * np.array([.84, .94, 1.08], np.float32)
    for x, y, r in lamps:
        k = np.clip(near(x, y, r * 1.5) * 3, 0, 1)
        rgb = rgb * (1 - k) + np.minimum(rgb, 52) * np.array([.75, .86, 1.], np.float32) * k
    return Image.fromarray(np.dstack([np.clip(rgb, 0, 255), a[..., 3]]).astype(np.uint8))


def main():
    cut = despill(keyed(Image.open(sys.argv[1]).convert('RGB'), ink=True), ink=True)
    base = ground(cut)
    for name, things in LOOKS.items():
        im, lamps = base.copy(), []
        for part, x, y, k in things:
            x0, y0, x1, y1 = PARTS[part]
            p = scaled(cut[y0:y1, x0:x1], k)
            left, top = round(x - p.width / 2), round(y - p.height)
            shade(im, x, y, p.width)
            im.alpha_composite(p, (left, top))
            if part in ('dark', 'ochre'):
                lamps.append((left + LAMP[0] * k, top + LAMP[1] * k, 90 * k))
            if part == 'chest':
                lamps.append((left + 412 * k, top + 290 * k, 70 * k))
        for pic, end in ((lit(im, lamps), ''), (cold(im, lamps), '-cold')):
            pic.save(A / f'v-camp-{name}{end}.webp', quality=88, method=6)
        if name == 'chest':
            whole = lit(im, lamps)
            whole.alpha_composite(Image.open(A / 'v-camp-fire.webp').convert('RGBA'), (250, 134))
            whole.save(A / 'v-camp.webp', quality=88, method=6)


if __name__ == '__main__':
    main()
