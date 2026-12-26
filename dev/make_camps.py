"""The camps of the village map, made from the one painted camp (assets/v-camp.webp) and pieces of other paintings, so that no two
neighbours look alike: -chest (as painted), -sacks (goods instead of the chest), -tents (a second, smaller tent), -coach (a coach
stands by). The flames are a picture of their own (v-camp-fire.webp), so each camp's fire burns as high as the map wants it.
Each also as nobody has reached it yet (-cold): the logs charred, the lanterns dark, no warm light on the snow.
Needs Pillow, numpy and opencv-python. Run: python dev/make_camps.py"""
import os
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
LUM = np.array([.3, .59, .11], np.float32)
TENT = [(100, 0), (118, 0), (118, 12), (205, 42), (204, 36), (222, 36), (222, 50), (243, 82), (270, 110), (258, 118), (263, 143), (245, 152),
        (190, 174), (155, 189), (112, 177), (60, 141), (60, 108), (50, 104)]
CHEST = [(297, 118), (330, 102), (383, 122), (382, 192), (352, 194), (346, 176), (297, 154)]


def load(name):
    return Image.open(os.path.join(A, name + '.webp')).convert('RGBA')


def cut(im, pts):
    """The part of a painting inside an outline, cropped to it."""
    m = Image.new('L', (im.width * 3, im.height * 3), 0)
    ImageDraw.Draw(m).polygon([(x * 3, y * 3) for x, y in pts], fill=255)
    m = m.resize(im.size, Image.Resampling.LANCZOS)
    out = im.copy()
    out.putalpha(Image.fromarray(np.minimum(np.asarray(m), np.asarray(im.split()[3]))))
    xs, ys = [p[0] for p in pts], [p[1] for p in pts]
    return out.crop((min(xs), min(ys), max(xs), max(ys)))


def put(base, piece, x, y, scale=1., flip=False, shade=.5):
    """A piece with its middle foot at (x, y), a soft shadow under it."""
    p = piece.resize((round(piece.width * scale), round(piece.height * scale)), Image.Resampling.LANCZOS)
    if flip:
        p = p.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    sh = Image.new('L', base.size, 0)
    ImageDraw.Draw(sh).ellipse((x - p.width * .5, y - p.width * .13, x + p.width * .56, y + p.width * .07), fill=round(255 * shade))
    sh = np.minimum(np.asarray(sh.filter(ImageFilter.GaussianBlur(4))), np.asarray(base.split()[3]))
    dark = Image.new('RGBA', base.size, (38, 52, 76, 255))
    dark.putalpha(Image.fromarray(sh))
    base.alpha_composite(dark)
    layer = Image.new('RGBA', base.size)
    layer.paste(p, (round(x - p.width / 2), round(y - p.height)))
    base.alpha_composite(layer)


def without_chest(camp):
    """The camp with bare snow where the chest and its lantern stood; the rim of the snow behind them drawn again."""
    a = np.asarray(camp).copy()
    m = np.zeros(a.shape[:2], np.uint8)
    cv2.fillPoly(m, [np.array(CHEST, np.int32)], 255)
    src = a[..., :3].copy()
    src[a[..., 3] < 200] = (190, 205, 222)
    a[..., :3] = np.where(m[..., None] > 0, cv2.inpaint(src, m, 7, cv2.INPAINT_TELEA), a[..., :3])
    rim = np.array([(290, 102), (312, 110), (340, 119), (365, 129), (386, 141)], np.int32)
    above = np.zeros_like(m)
    cv2.fillPoly(above, [np.vstack([rim, [(390, 95), (290, 95)]])], 255)
    a[..., 3] = np.where((above > 0) & (m > 0), 0, a[..., 3])
    line = a[..., :3].copy()
    cv2.polylines(line, [rim], False, (40, 52, 70), 1, cv2.LINE_AA)
    a[..., :3] = line
    return Image.fromarray(a)


def flames_out(camp):
    """No fire and no sparks: painted over with what is around them."""
    a = np.asarray(camp).copy()
    yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    rgb = a[..., :3].astype(np.int32)
    warm = (rgb[..., 0] - rgb[..., 2] > 38) & (xx > 255) & (xx < 308) & (yy > 128) & (yy < 190)
    warm &= ~((xx > 296) & (yy < 172)) & ~((xx < 264) & (yy < 152))  # the chest and the tent keep their edges
    a[..., :3] = cv2.inpaint(a[..., :3].copy(), cv2.dilate(warm.astype(np.uint8) * 255, np.ones((5, 5), np.uint8)), 5, cv2.INPAINT_TELEA)
    return Image.fromarray(a)


def cold(camp, lamps):
    """No warm light: the snow blue-grey, wood and canvas duller, the lamps dark, ash and charred logs in the ring of stones."""
    a = np.asarray(camp)
    rgb, h, w = a[..., :3].astype(np.float32), a.shape[0], a.shape[1]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    lum = (rgb @ LUM)[..., None]
    snow = np.clip((lum - 120) / 50, 0, 1)
    rgb = lum * np.array([.84, .93, 1.06], np.float32) * snow + (rgb * .45 + lum * .55) * np.array([.74, .84, 1.], np.float32) * (1 - snow)
    for x, y, r in lamps:
        k = np.clip(1.25 - np.hypot(xx - x, yy - y) / r, 0, 1)[..., None] * .8
        rgb = rgb * (1 - k) + np.minimum(rgb, 74) * np.array([.7, .82, 1.], np.float32) * k
    k = np.clip((1.06 - np.hypot((xx - 279) / 39, (yy - 203) / 16.5)) / .16, 0, 1)[..., None]
    rgb = rgb * (1 - k) + np.clip((rgb @ LUM)[..., None] * .34 + 8, 0, 70) * np.array([.86, .94, 1.08], np.float32) * k
    layer = np.clip(rgb, 0, 255).astype(np.uint8).copy()
    for x0, y0, x1, y1 in ((262, 197, 275, 191), (283, 190, 293, 197), (255, 207, 261, 205), (291, 208, 300, 210)):  # a little snow
        cv2.line(layer, (x0, y0), (x1, y1), (134, 150, 170), 1, cv2.LINE_AA)
    for x, y, p, q in ((258, 184, 7, 5), (271, 181, 7, 5), (285, 181, 8, 5), (299, 184, 7, 5)):  # the stones the flames had hidden
        cv2.ellipse(layer, (x, y), (p, q), 0, 0, 360, (92, 104, 122), -1, cv2.LINE_AA)
        cv2.ellipse(layer, (x, y - 2), (p - 2, q - 3), 0, 0, 360, (186, 203, 224), -1, cv2.LINE_AA)
        cv2.ellipse(layer, (x, y), (p, q), 0, 0, 360, (22, 28, 38), 1, cv2.LINE_AA)
    return Image.fromarray(np.dstack([layer, a[..., 3]]))


CAMP, SHOP, COACH = load('v-camp'), load('v-shop'), load('v-coach')
SACKS = cut(SHOP, [(32, 252), (40, 228), (52, 222), (50, 203), (75, 192), (108, 200), (109, 226), (120, 225), (133, 232), (134, 262), (128, 273), (108, 275), (58, 276), (50, 266)])
WAGON = cut(COACH, [(30, 200), (38, 178), (32, 166), (48, 170), (52, 140), (88, 130), (150, 146), (150, 178), (160, 190), (172, 205), (172, 224),
                    (207, 250), (207, 264), (190, 264), (150, 234), (130, 246), (108, 250), (92, 240), (88, 226), (60, 220), (50, 230), (34, 220)])
SMALL = cut(CAMP, TENT)


def flames(camp):
    """Only the fire: the bright warm paint above the logs, with a soft edge."""
    a = np.asarray(camp)
    rgb = a[..., :3].astype(np.int32)
    yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    hot = (rgb[..., 0] > 205) & (rgb[..., 0] - rgb[..., 2] > 70) & (xx > 256) & (xx < 306) & (yy > 130) & (yy < 188 - abs(xx - 279) * .25)
    hot = cv2.morphologyEx(hot.astype(np.uint8) * 255, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    soft = cv2.GaussianBlur(hot.astype(np.float32), (0, 0), .9) * np.clip((190 - yy) / 8, 0, 1)
    return Image.fromarray(np.dstack([a[..., :3], np.clip(soft, 0, 255).astype(np.uint8)])).crop((250, 128, 310, 192))


def make(name, extra, lamps):
    camp = flames_out(CAMP)
    if extra:
        camp = without_chest(camp)
        fire = camp.copy()
        extra(camp)
        m = Image.new('L', camp.size, 0)                # what stands behind the fire stays behind its stones
        ImageDraw.Draw(m).polygon([(240, 178), (318, 178), (330, 196), (224, 196)], fill=255)
        camp.paste(fire, (0, 0), m.filter(ImageFilter.GaussianBlur(1)))
    for im, end in ((camp, ''), (cold(camp, lamps), '-cold')):
        im.save(os.path.join(A, f'v-camp-{name}{end}.webp'), quality=88, method=6)


if __name__ == '__main__':
    flames(CAMP).save(os.path.join(A, 'v-camp-fire.webp'), quality=90, method=6)
    make('chest', None, [(229, 134, 24), (367, 176, 17)])
    make('sacks', lambda c: put(c, SACKS, 343, 178, 1.02), [(229, 134, 24)])
    make('tents', lambda c: put(c, SMALL, 334, 172, .6, True), [(229, 134, 24), (292, 151, 15)])
    make('coach', lambda c: put(c, WAGON, 338, 178, .84, True), [(229, 134, 24)])
