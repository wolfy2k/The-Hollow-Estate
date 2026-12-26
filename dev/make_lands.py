"""What stands by the road in the regions of the Mountain Road (assets/v-lands.webp, one sheet), cut out of other paintings of the
village map. Every piece brings its own shadow, which follows its foot (no oval under it), and fades into the snow there.
Prints the table VLAND_SHEET for js/village-lands.js. Needs Pillow, numpy and opencv-python. Run: python dev/make_lands.py"""
import os
import cv2
import numpy as np
from PIL import Image
from make_camps import A, cut, load

PAD = 12  # room around a piece for its shadow (VLAND_PAD)
FLANK = [(34, 232), (52, 190), (86, 168), (94, 126), (117, 111), (134, 116), (143, 134), (141, 170), (141, 200), (134, 236), (128, 260),
         (56, 262)]
# name: painting, outline, height of the soft foot (px), how far the warm colours are taken out (0..1)
PIECES = {
    'crag': ('v-mine', [(340, 232), (344, 220), (355, 200), (357, 176), (372, 156), (396, 141), (430, 128), (456, 114), (482, 114), (505, 128),
                        (535, 132), (556, 148), (562, 190), (562, 250), (540, 254), (512, 250), (490, 246), (430, 239), (366, 232), (352, 238)], 7, .3),
    'dome': ('v-goldmine', [(122, 110), (126, 84), (136, 72), (140, 54), (165, 38), (195, 34), (215, 14), (245, 4), (280, 8), (330, -2), (370, 4),
                            (387, 18), (402, 30), (427, 40), (450, 50), (464, 74), (474, 100), (476, 114), (455, 126), (430, 119), (400, 132), (380, 138),
                            (345, 143), (325, 150), (300, 132), (285, 122), (262, 116), (240, 118), (215, 112), (196, 104), (170, 98), (145, 104)], 7, 1),
    'cliff': ('v-goldmine', FLANK, 6, .9),
    'hut': ('v-abbey', [(97, 231), (118, 208), (155, 167), (165, 161), (220, 149), (262, 137), (284, 131), (300, 149), (322, 177), (336, 202), (333, 212),
                        (333, 280), (328, 288), (250, 318), (226, 340), (212, 346), (200, 336), (178, 336), (160, 344), (140, 338), (112, 322), (110, 238)], 5, 1),
    'chapel': ('v-graveyard', [(292, 110), (293, 60), (290, 51), (304, 30), (302, 10), (314, 2), (326, 10), (324, 24), (352, 15), (360, 8), (366, 18),
                               (384, 64), (377, 72), (378, 113), (338, 127), (300, 120)], 5, .2),
    'grave': ('v-rumour', [(199, 334), (205, 292), (214, 280), (232, 277), (244, 292), (244, 338), (224, 346), (206, 338)], 5, .2),
    'column': ('v-rumour', [(112, 236), (120, 227), (134, 222), (147, 226), (158, 236), (166, 240), (166, 296), (177, 304), (177, 326), (190, 336),
                            (191, 345), (206, 352), (205, 363), (170, 376), (140, 389), (95, 373), (74, 359), (76, 345), (88, 338), (88, 330), (100, 326),
                            (100, 306), (110, 296)], 5, .2),
}


def source(name, im):
    a = np.asarray(im).copy()
    if name == 'hut':       # nobody is at home: dark windows
        rgb = a[..., :3].astype(np.int32)
        lit = cv2.dilate(((rgb[..., 0] > 165) & (rgb[..., 0] - rgb[..., 2] > 62)).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
        a[lit, :3] = (rgb[lit].mean(1, keepdims=True) * np.array([.16, .2, .27])).astype(np.uint8)
    if name == 'column':    # snow on the broken top
        cv2.polylines(a, [np.array([(112, 237), (120, 229), (134, 224), (147, 228), (158, 238), (166, 242)], np.int32)], False, (206, 222, 238, 255), 5, cv2.LINE_AA)
    return Image.fromarray(a)


def twin(p):
    """A cliff from one flank: its mirror image, lower, leans against the cut side."""
    q = p.transpose(Image.Transpose.FLIP_LEFT_RIGHT).resize((round(p.width * .92), round(p.height * .74)), Image.Resampling.LANCZOS)
    out = Image.new('RGBA', (p.width + q.width - 40, p.height))
    out.paste(q, (p.width - 40, p.height - q.height), q)
    out.alpha_composite(p)
    return out


def night(piece, foot, less):
    """Warm paint towards the grey of its light, the foot dissolving into the snow, and a shadow that follows it."""
    a = np.pad(np.asarray(piece).astype(np.float32), ((PAD, PAD), (PAD, PAD), (0, 0)))
    rgb, h, w = a[..., :3], a.shape[0], a.shape[1]
    lum = (rgb @ np.array([.3, .59, .11], np.float32))[..., None]
    warm = np.clip((rgb[..., :1] - rgb[..., 2:3]) / 40, 0, 1) * less
    a[..., :3] = rgb * (1 - warm) + lum * np.array([.9, .97, 1.08], np.float32) * warm
    solid = a[..., 3] > 120
    yy = np.arange(h, dtype=np.float32)[:, None]
    has = solid.any(0)
    low = np.where(has, h - 1 - np.argmax(solid[::-1], 0), 0).astype(np.float32)
    xs = np.nonzero(has)[0]
    line = cv2.GaussianBlur(np.interp(np.arange(w), xs, low[xs]).astype(np.float32)[None], (0, 0), 3)[0]
    a[..., 3] *= np.clip((line + 1.2 * np.sin(np.arange(w) * .55) - yy) / foot, 0, 1) ** .8
    # the shadow: a thin band along the foot, thinner towards both ends, a little to the right (the moon is on the left)
    end = np.clip(np.minimum(np.arange(w) - xs[0], xs[-1] - np.arange(w)) / (len(xs) * .22), 0, 1)
    band = ((yy > line - foot * 1.6) & (yy < line + 1 + 3 * end)).astype(np.float32) * end * has
    band = cv2.GaussianBlur(np.roll(band, 3, 1), (0, 0), 3.2)
    sh, al = np.clip(band * .62, 0, 1)[..., None], a[..., 3:] / 255
    out = al + sh * (1 - al)
    a[..., :3] = (a[..., :3] * al + np.array([14, 24, 42], np.float32) * sh * (1 - al)) / np.maximum(out, 1e-4)
    a[..., 3:] = out * 255
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


W, done, table = 800, [], []
x = y = row = 0
for name, (src, pts, foot, less) in sorted(PIECES.items(), key=lambda q: -(max(p[1] for p in q[1][1]) - min(p[1] for p in q[1][1]))):
    im = cut(source(name, load(src)), [(px, max(0, py)) for px, py in pts])
    p = night(twin(im) if name == 'cliff' else im, foot, less)
    if x + p.width > W:
        x, y, row = 0, y + row, 0
    done.append((p, x, y))
    table.append(f"{name}:[{x},{y},{p.width},{p.height}]")
    x, row = x + p.width, max(row, p.height)
sheet = Image.new('RGBA', (W, y + row))
for p, px, py in done:
    sheet.paste(p, (px, py))
sheet.save(os.path.join(A, 'v-lands.webp'), quality=88, method=6)
print(sheet.size, '\nconst VLAND_SHEET={' + ','.join(table) + '};')
