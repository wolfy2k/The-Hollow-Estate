"""What stands by the road in the regions of the Mountain Road (assets/v-lands.webp, one sheet), cut out of other paintings of the
village map: rocks, ore heap and cart (v-mine, v-goldmine), chapel and gravestones (v-graveyard, v-rumour, v-abbey-1), logs and
stump (v-mine, v-lodge). Every piece fades into the snow at its foot. Prints the table VLAND_SHEET for js/village-lands.js.
Needs Pillow, numpy and opencv-python. Run: python dev/make_lands.py"""
import os
import cv2
import numpy as np
from PIL import Image
from make_camps import A, cut, load

# name: painting, outline, height of the soft foot (px), how far the warm colours are taken out (0..1)
PIECES = {
    'crag': ('v-mine', [(340, 232), (344, 220), (355, 200), (357, 176), (372, 156), (396, 141), (430, 128), (456, 114), (482, 114), (505, 128),
                        (535, 132), (556, 148), (562, 190), (562, 250), (540, 254), (512, 250), (490, 246), (430, 239), (366, 232), (352, 238)], 11, .3),
    'rocks': ('v-goldmine', [(57, 252), (60, 222), (82, 217), (88, 207), (106, 201), (121, 209), (131, 232), (124, 260), (62, 263)], 8, .9),
    'boulder': ('v-goldmine', [(281, 298), (283, 283), (298, 268), (320, 265), (334, 282), (338, 312), (312, 314), (288, 304)], 8, .8),
    'heap': ('v-mine', [(378, 484), (404, 460), (440, 442), (474, 446), (506, 466), (524, 488), (508, 512), (450, 524), (408, 512), (380, 498)], 10, .4),
    'cart': ('v-mine', [(258, 442), (300, 413), (333, 430), (328, 462), (326, 477), (311, 487), (296, 491), (262, 483)], 4, 0),
    'logs': ('v-mine', [(42, 486), (50, 452), (78, 442), (140, 460), (160, 488), (128, 518), (100, 514), (62, 514)], 6, 0),
    'stump': ('v-lodge', [(374, 366), (372, 336), (386, 328), (383, 319), (391, 317), (397, 324), (411, 311), (418, 315), (402, 331), (411, 341), (416, 361), (404, 372), (384, 372)], 6, .1),
    'butt': ('v-lodge', [(374, 366), (372, 336), (380, 331), (395, 330), (410, 335), (412, 345), (416, 361), (404, 372), (384, 372)], 6, .1),
    'chapel': ('v-graveyard', [(292, 110), (293, 60), (290, 51), (304, 30), (302, 10), (314, 2), (326, 10), (324, 24), (352, 15), (360, 8), (366, 18), (384, 64), (377, 72), (378, 113),
                               (338, 127), (300, 120)], 8, .2),
    'stone1': ('v-graveyard', [(165, 134), (166, 98), (176, 87), (192, 87), (202, 104), (203, 130), (182, 142)], 6, .4),
    'stone2': ('v-graveyard', [(335, 184), (337, 154), (350, 140), (366, 146), (372, 164), (371, 190), (350, 192)], 6, .6),
    'stone3': ('v-graveyard', [(296, 188), (296, 164), (306, 155), (318, 158), (321, 188), (308, 195)], 5, .5),
    'grave': ('v-rumour', [(199, 334), (205, 292), (214, 280), (232, 277), (244, 292), (244, 338), (224, 346), (206, 338)], 7, .2),
    'ruin': ('v-abbey-1', [(208, 298), (222, 290), (248, 297), (258, 308), (262, 322), (278, 322), (288, 334), (300, 354), (284, 366), (250, 356), (208, 346)], 6, .4),
}


def night(piece, foot, less):
    """Warm paint towards the grey of its light, and the foot dissolving into the snow."""
    a = np.asarray(piece).astype(np.float32).copy()
    rgb, h = a[..., :3], a.shape[0]
    lum = (rgb @ np.array([.3, .59, .11], np.float32))[..., None]
    warm = np.clip((rgb[..., :1] - rgb[..., 2:3]) / 40, 0, 1) * less
    a[..., :3] = rgb * (1 - warm) + lum * np.array([.9, .97, 1.08], np.float32) * warm
    solid = cv2.GaussianBlur((a[..., 3] > 120).astype(np.float32), (0, 0), .8)
    low = np.array([np.nonzero(solid[:, x] > .5)[0].max(initial=0) for x in range(a.shape[1])], np.float32)
    low = cv2.GaussianBlur(low[None], (0, 0), 3)[0]
    yy = np.arange(h, dtype=np.float32)[:, None]
    wob = 1.2 * np.sin(np.arange(a.shape[1]) * .55)
    a[..., 3] *= np.clip((low + wob - yy) / foot, 0, 1) ** .8
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


W, x, y, row, table, done = 620, 0, 0, 0, [], []
def no_axe(im):
    """The chopping block without the axe in it."""
    a = np.asarray(im).copy()
    m = np.zeros(a.shape[:2], np.uint8)
    cv2.fillPoly(m, [np.array([(381, 316), (399, 320), (420, 308), (420, 324), (400, 334), (396, 340), (386, 337)], np.int32)], 255)
    a[..., :3] = cv2.inpaint(a[..., :3].copy(), m, 3, cv2.INPAINT_TELEA)
    return Image.fromarray(a)


for name, (src, pts, foot, less) in PIECES.items():
    im = no_axe(load(src)) if name == 'butt' else load(src)
    p = night(cut(im, pts), foot, less)
    if x + p.width > W:
        x, y, row = 0, y + row + 2, 0
    done.append((p, x, y))
    table.append(f"{name}:[{x},{y},{p.width},{p.height}]")
    x, row = x + p.width + 2, max(row, p.height)
sheet = Image.new('RGBA', (W, y + row))
for p, px, py in done:
    sheet.paste(p, (px, py))
sheet.save(os.path.join(A, 'v-lands.webp'), quality=88, method=6)
print(sheet.size, '\nconst VLAND_SHEET={' + ','.join(table) + '};')
