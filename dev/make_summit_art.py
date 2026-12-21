#!/usr/bin/env python3
"""Builds the two figures of the Ještěd Summit from paintings the game already has (no image generator needed):
  assets/e-alpha.webp     the White Alpha: the snowdrift stalker re-coloured frost-white, eyes of ice, a little bigger
  assets/e-krakonos.webp  Krakonoš: the antlered warden turned storm-grey, antlers taken off, a wide felt hat with snow on the
                          brim and a long white beard put on, rime on everything that faces up
Run from the repo root: python dev/make_summit_art.py   (needs Pillow and numpy; dev-only)"""
import math, random
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
A = 'assets/'
INK = (6, 9, 13, 255)
def load(n): return Image.open(A + n + '.webp').convert('RGBA')
def arr(im): return np.asarray(im).astype(np.float32)
def img(a): return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')

def ramp(a, lo, mid, hi, gamma=.85, scale=150.):
    """Repaint by luminance through three colours: keeps the painted light, drops the old hues."""
    l = a[..., :3] @ np.array([.3, .5, .2], np.float32); n = np.clip(l / scale, 0, 1)[..., None] ** gamma
    lo, mid, hi = (np.array(c, np.float32) for c in (lo, mid, hi))
    return np.where(n < .5, lo + (mid - lo) * n * 2, mid + (hi - mid) * (n * 2 - 1))

def rime(a, strength=.7, depth=4):
    """Snow and rime on every edge that faces up: pixels with open air a few px above them."""
    al = a[..., 3] > 40; up = np.zeros_like(al)
    for d in range(1, depth + 1): up |= np.roll(al, d, axis=0) == 0
    m = (al & up).astype(np.float32)
    m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.1))).astype(np.float32) / 255
    m = (m * strength)[..., None]
    a[..., :3] = a[..., :3] * (1 - m) + np.array([236, 244, 252], np.float32) * m
    return a

def glow_eyes(a, src, col):
    """Where the painting's eyes glowed (bright, saturated cyan-green), glow again in `col`."""
    s = src[..., :3]; sat = s.max(-1) - s.min(-1); hot = ((s[..., 1] > 150) & (sat > 60) & (src[..., 3] > 100)).astype(np.float32)
    g = np.asarray(Image.fromarray((hot * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3))).astype(np.float32) / 255
    g = np.clip(g * 2.2, 0, 1)[..., None]
    a[..., :3] = a[..., :3] * (1 - g) + np.array(col, np.float32) * g
    return a

def alpha_wolf():
    src = arr(load('e-wolf')); a = src.copy()
    a[..., :3] = ramp(src, (16, 22, 34), (138, 156, 180), (246, 250, 255), .7, 140)
    a = rime(a, .55, 3); a = glow_eyes(a, src, (170, 236, 255))
    im = img(a); w, h = im.size
    return im.resize((int(w * 1.1), int(h * 1.1)), Image.LANCZOS)

def strip_antlers(im):
    """Clear the antlers and their drips above and beside the skull; the staff (x < 100) stays."""
    a = np.asarray(im).copy(); H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W]
    skull = ((xx - 236) / 42.) ** 2 + ((yy - 160) / 52.) ** 2 < 1
    cut = (xx >= 100) & (((yy < 140) & ~skull) | ((xx >= 130) & (xx < 188) & (yy < 206) & (yy >= 118)))
    a[cut, 3] = 0
    return Image.fromarray(a, 'RGBA')

def feather(m, r): return np.asarray(m.filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255

def shade(lum, cols):
    """Colour a luminance field (0..1) through a list of colours, evenly spaced."""
    cols = np.array(cols, np.float32); n = len(cols) - 1; t = np.clip(lum, 0, 1) * n; i = np.clip(t.astype(int), 0, n - 1)
    f = (t - i)[..., None]; return cols[i] * (1 - f) + cols[i + 1] * f

def paint(base, mask, rgb, ink=2.2):
    """Lay a painted part (feathered mask, rgb field) on `base` with an ink rim, in place."""
    m = feather(mask, .9); rim = np.clip(feather(mask.filter(ImageFilter.MaxFilter(5)), 1.2) - m, 0, 1) * ink
    b = arr(base); a = np.clip(m + rim, 0, 1)[..., None]
    col = rgb * (m / np.maximum(m + rim, 1e-4))[..., None] + np.array(INK[:3], np.float32) * (rim / np.maximum(m + rim, 1e-4))[..., None]
    b[..., :3] = b[..., :3] * (1 - a) + col * a; b[..., 3] = np.maximum(b[..., 3], a[..., 0] * 255)
    return img(b)

def grain(shape, rnd, k=.1):
    n = np.asarray(Image.fromarray(np.uint8(np.random.default_rng(rnd.randint(0, 999)).integers(0, 255, shape)))
                   .filter(ImageFilter.GaussianBlur(.8))).astype(np.float32) / 255
    return (n - .5) * k

def beard_part(W, H, rnd):
    """A long beard from the jaw over the chest: strand texture, lit from the upper left, darker in the folds and the tip."""
    m = Image.new('L', (W, H), 0); d = ImageDraw.Draw(m)
    d.polygon([(208, 186), (266, 184), (270, 214), (250, 236), (226, 236), (206, 214)], fill=255)  # the root along the jaw
    for i in range(30):  # locks of hair: tapered, longest in the middle, swaying to the chin's line
        x0 = 206 + 60 * i / 29 + rnd.uniform(-3, 3); c = 1 - abs(x0 - 237) / 34; ln = 60 + 120 * c * rnd.uniform(.7, 1.05)
        w = rnd.uniform(7, 12); sw = rnd.uniform(-8, 8); tx = x0 + (237 - x0) * .45 + sw
        d.polygon([(x0 - w / 2, 192), (x0 + w / 2, 192), ((x0 + tx) / 2 + w * .45, 192 + ln * .55), (tx + 1, 192 + ln),
                   ((x0 + tx) / 2 - w * .45, 192 + ln * .55)], fill=255)
    for s2 in (-1, 1): d.line([(236, 191), (236 + s2 * 16, 189), (236 + s2 * 30, 199), (236 + s2 * 37, 220)], fill=255, width=7)
    st = Image.new('L', (W, H), 128); ds = ImageDraw.Draw(st)
    for i in range(140):
        x0 = rnd.uniform(196, 284); y0 = rnd.uniform(184, 230); ln = rnd.uniform(40, 170); b = rnd.uniform(-10, 10)
        v = int(rnd.choice([40, 70, 200, 230, 250])); pts = [(x0 + b * math.sin(t * 2.2) + (238 - x0) * t * .3, y0 + ln * t) for t in np.linspace(0, 1, 9)]
        ds.line(pts, fill=v, width=1)
    tex = (np.asarray(st.filter(ImageFilter.GaussianBlur(.5))).astype(np.float32) - 128) / 128
    yy, xx = np.mgrid[0:H, 0:W]; lum = .86 - (yy - 186) / 190 * .42 - (xx - 214) / 90 * .2 + tex * .2 + grain((H, W), rnd, .12)
    return m, shade(lum, [(28, 34, 46), (96, 106, 124), (176, 186, 202), (232, 238, 248)])

def hat_part(W, H, rnd):
    """A wide felt hat with a drooping brim and a low dented crown, tilted with the head; snow on the brim and in the dent."""
    cx, by, tilt = 236, 126, -.07; R = lambda x, y: (cx + (x - cx) * math.cos(tilt) - (y - by) * math.sin(tilt),
                                                     by + (x - cx) * math.sin(tilt) + (y - by) * math.cos(tilt))
    brim = [R(cx + 96 * math.cos(t), by + 15 * math.sin(t) + 9 * math.cos(t) ** 2) for t in np.linspace(0, 2 * math.pi, 60)]
    crown = [R(x, y) for x, y in [(cx - 44, by), (cx - 42, by - 34), (cx - 30, by - 54), (cx - 8, by - 50), (cx + 4, by - 58),
                                  (cx + 30, by - 54), (cx + 42, by - 32), (cx + 44, by)]]
    m = Image.new('L', (W, H), 0); d = ImageDraw.Draw(m); d.polygon(brim, fill=255); d.polygon(crown, fill=255)
    yy, xx = np.mgrid[0:H, 0:W]; u = (xx - cx) / 96.
    lum = .46 - u * .2 - (yy - (by - 60)) / 90 * .14 + grain((H, W), rnd, .1)
    under = Image.new('L', (W, H), 0); ImageDraw.Draw(under).polygon([R(cx + 96 * math.cos(t), by + 15 * math.sin(t) + 9 * math.cos(t) ** 2)
                                                                       for t in np.linspace(0, math.pi, 30)], fill=255)
    lum -= feather(under, 2) * .22
    band = Image.new('L', (W, H), 0); ImageDraw.Draw(band).polygon([R(cx - 43, by - 2), R(cx + 43, by - 2), R(cx + 42, by - 13), R(cx - 42, by - 13)], fill=255)
    rgb = shade(lum, [(8, 10, 16), (34, 38, 50), (66, 72, 90), (112, 120, 140)])
    bd = feather(band, .7)[..., None]; rgb = rgb * (1 - bd) + np.array([72, 30, 36], np.float32) * (1 + lum[..., None] * .4) * bd
    snow = Image.new('L', (W, H), 0); ds = ImageDraw.Draw(snow)
    for i in range(26):  # lumps along the upper edge of the brim and in the crown's dent
        t = rnd.uniform(math.pi * 1.06, math.pi * 1.94); x, y = R(cx + 92 * math.cos(t), by + 13 * math.sin(t) + 8 * math.cos(t) ** 2 - 2)
        r = rnd.uniform(3, 8); ds.ellipse([x - r * 1.6, y - r, x + r * 1.6, y + r * .5], fill=255)
    for x in range(int(cx - 30), int(cx + 30), 6):
        X, Y = R(x, by - 55 + abs(x - cx) * .08); ds.ellipse([X - 6, Y - 4, X + 6, Y + 2], fill=255)
    sm = feather(snow, .8)[..., None] * (m and 1); sm = sm * feather(m, .5)[..., None]
    rgb = rgb * (1 - sm) + shade(.8 - (yy - by) / 60 * .2 + grain((H, W), rnd, .08), [(150, 164, 186), (220, 230, 244), (250, 252, 255)]) * sm
    return m, rgb

def krakonos():
    src = load('e-warden'); base = strip_antlers(src); a = arr(base)
    a[..., :3] = ramp(a, (10, 13, 20), (86, 96, 118), (214, 226, 242), .82, 150)
    a = rime(a, .45, 4); a = glow_eyes(a, arr(src), (180, 226, 255))
    im = img(a); W, H = im.size; rnd = random.Random(15)
    im = paint(im, *beard_part(W, H, rnd), ink=1.1); im = paint(im, *hat_part(W, H, rnd))
    return im

def poly(d, k, pts, fill, ink=None, w=2):
    d.polygon([(x * k, y * k) for x, y in pts], fill=fill)
    if ink: d.line([(x * k, y * k) for x, y in pts + pts[:1]], fill=ink, width=int(w * k), joint='curve')

def glow(S, x, y, r, col, a):
    g = Image.new('RGBA', S, (0, 0, 0, 0)); yy, xx = np.mgrid[0:S[1], 0:S[0]]
    f = np.clip(1 - np.hypot(xx - x, yy - y) / r, 0, 1) ** 2 * a; b = np.zeros((S[1], S[0], 4), np.float32)
    b[..., :3] = col; b[..., 3] = f * 255; return img(b)

def rock_texture(S, rnd):
    """A field (~1 on average) of painted rock: ridged noise at a few scales, cracked along the slope."""
    g = np.random.default_rng(rnd.randint(0, 999)); out = np.zeros((S[1], S[0]), np.float32)
    for cell, w in ((90, .5), (40, .3), (16, .2)):
        n = g.random((S[1] // cell + 2, S[0] // cell + 2)).astype(np.float32)
        n = np.asarray(Image.fromarray(n, 'F').resize((S[0] + cell * 2, S[1] + cell * 2), Image.BICUBIC))[:S[1], :S[0]]
        out += (1 - np.abs(n - .5) * 2) * w
    ridge = np.asarray(Image.fromarray(np.uint8(np.clip(out * 255, 0, 255))).filter(ImageFilter.FIND_EDGES)).astype(np.float32) / 255
    return .75 + out * .5 - np.clip(ridge * 3, 0, .35)

def paint_texture(im, rnd):
    """Brush the flat facets with rock grain: strong on rock, faint on snow, none on the lit glass and flame."""
    a = arr(im); S = im.size; T = rock_texture(S, rnd); lum = a[..., :3].mean(-1) / 255; warm = (a[..., 0] - a[..., 2]) > 60
    k = np.where(lum > .8, .22, .62); k = np.where(warm, 0, k); f = 1 + (T - 1) * k + grain((S[1], S[0]), rnd, .08)
    a[..., :3] *= f[..., None]; return img(a)

def village():
    """assets/v-summit.webp: the peak on the village map. A snowed crag with its summit cross, the waymarked path, a lit hermit's hut."""
    S = (640, 700); k = 3; rnd = random.Random(15); t = Image.new('RGBA', (S[0] * k, S[1] * k), (0, 0, 0, 0)); d = ImageDraw.Draw(t)
    ink = (16, 18, 28, 255); dark, mid, lit = (52, 58, 78, 255), (92, 100, 124, 255), (150, 160, 184, 255)
    sil = [(14, 640), (70, 520), (120, 470), (168, 380), (214, 330), (250, 250), (286, 200), (318, 110), (334, 92), (352, 118),
           (384, 190), (420, 230), (452, 300), (500, 360), (540, 440), (590, 520), (628, 640), (520, 680), (320, 690), (110, 680)]
    poly(d, k, sil, dark, ink, 4)
    for f in ([(334, 92), (318, 110), (286, 200), (250, 250), (214, 330), (250, 360), (300, 300), (330, 200)],
              [(214, 330), (168, 380), (120, 470), (170, 470), (250, 360)], [(70, 520), (120, 470), (170, 470), (150, 560), (60, 600)],
              [(330, 200), (300, 300), (250, 360), (300, 420), (346, 330)], [(250, 360), (170, 470), (240, 520), (300, 420)]):
        poly(d, k, f, lit if f[0][0] > 300 or f[0][0] == 214 else mid)
    for f in ([(352, 118), (384, 190), (370, 260), (346, 330), (330, 200)], [(420, 230), (452, 300), (430, 380), (384, 330), (370, 260)]):
        poly(d, k, f, (66, 72, 96, 255))
    sn, sh = (232, 240, 252, 255), (178, 194, 222, 255)
    for f in ([(334, 92), (352, 118), (362, 150), (344, 140), (330, 168), (318, 150), (306, 150), (318, 110)],
              [(286, 200), (300, 214), (318, 206), (330, 230), (296, 250), (262, 262), (250, 250)],
              [(214, 330), (240, 336), (268, 330), (248, 362), (222, 372), (190, 360)],
              [(120, 470), (160, 462), (200, 470), (176, 492), (134, 494), (100, 500)],
              [(384, 190), (402, 214), (420, 230), (404, 246), (386, 236)], [(452, 300), (476, 322), (500, 360), (470, 350), (448, 330)],
              [(14, 640), (60, 600), (150, 590), (260, 560), (360, 580), (460, 560), (560, 590), (628, 640), (590, 670), (480, 690),
               (320, 696), (160, 690), (50, 672)]):
        poly(d, k, f, sn)
    poly(d, k, [(60, 650), (200, 632), (330, 642), (480, 628), (596, 656), (480, 688), (320, 694), (160, 688)], sh)
    for x, y, h in ((40, 640, 70), (70, 652, 92), (586, 636, 84), (612, 648, 62), (556, 660, 58)):  # spruces at the foot
        for i in range(4):
            w = h * (.42 - i * .08); yy = y - i * h * .22
            poly(d, k, [(x - w, yy), (x, yy - h * .36), (x + w, yy)], (30, 46, 44, 255), ink, 2)
            poly(d, k, [(x - w * .7, yy - h * .1), (x, yy - h * .34), (x + w * .5, yy - h * .14)], sn)
    path = [(300, 676), (250, 620), (310, 560), (236, 500), (290, 430), (250, 370), (300, 300), (290, 230), (330, 140)]
    d.line([(x * k, y * k) for x, y in path], fill=(132, 146, 176, 255), width=6 * k, joint='curve')
    d.line([(x * k, y * k) for x, y in path], fill=(206, 216, 236, 255), width=3 * k, joint='curve')
    for (x, y), h in zip(path[1:-1], (30, 26, 22, 20, 17, 15, 13)):  # red-white-red waymark poles
        d.line([(x + 8) * k, y * k, (x + 8) * k, (y - h) * k], fill=ink, width=4 * k)
        for i, c in enumerate(((176, 40, 36, 255), (236, 236, 236, 255), (176, 40, 36, 255))):
            d.line([(x + 8) * k, (y - h + i * h / 6) * k, (x + 8) * k, (y - h + (i + 1) * h / 6) * k], fill=c, width=2 * k)
    cx = 334  # the summit cross
    for w, c in ((9, ink), (5, (70, 52, 40, 255))):
        d.line([cx * k, 96 * k, cx * k, 10 * k], fill=c, width=w * k); d.line([(cx - 26) * k, 34 * k, (cx + 26) * k, 34 * k], fill=c, width=w * k)
    d.line([(cx - 27) * k, 30 * k, (cx + 27) * k, 30 * k], fill=sn, width=2 * k); d.line([(cx - 3) * k, 8 * k, (cx + 3) * k, 8 * k], fill=sn, width=2 * k)
    hx, hy = 430, 560  # the hermit's hut
    poly(d, k, [(hx, hy), (hx + 110, hy - 6), (hx + 112, hy + 64), (hx - 2, hy + 70)], (84, 80, 86, 255), ink, 3)
    for i in range(5):
        for j in range(4): x0 = hx + 6 + j * 26 + (i % 2) * 12; y0 = hy + 8 + i * 12; d.line([x0 * k, y0 * k, (x0 + 18) * k, y0 * k], fill=(56, 52, 60, 255), width=k)
    poly(d, k, [(hx - 16, hy + 6), (hx + 50, hy - 52), (hx + 128, hy), (hx + 112, hy + 6), (hx + 50, hy - 36), (hx, hy + 10)], (50, 40, 38, 255), ink, 3)
    poly(d, k, [(hx - 20, hy + 2), (hx + 50, hy - 58), (hx + 132, hy - 4), (hx + 118, hy - 2), (hx + 50, hy - 42), (hx - 4, hy + 6)], sn, (70, 84, 116, 255), 1.5)
    poly(d, k, [(hx + 22, hy + 22), (hx + 42, hy + 21), (hx + 42, hy + 42), (hx + 22, hy + 43)], (255, 196, 104, 255), ink, 2.5)
    poly(d, k, [(hx + 66, hy + 18), (hx + 90, hy + 17), (hx + 90, hy + 69), (hx + 66, hy + 70)], (36, 28, 26, 255), ink, 2.5)
    bx, by = 130, 586  # a lit weather-cross beacon on the lower slope
    d.line([bx * k, by * k, bx * k, (by - 62) * k], fill=ink, width=6 * k); d.line([(bx - 16) * k, (by - 46) * k, (bx + 16) * k, (by - 46) * k], fill=ink, width=6 * k)
    d.line([bx * k, by * k, bx * k, (by - 62) * k], fill=(80, 60, 46, 255), width=3 * k)
    poly(d, k, [(bx - 9, by - 62), (bx + 9, by - 62), (bx + 5, by - 72), (bx - 5, by - 72)], (60, 56, 60, 255), ink, 2)
    d.polygon([(bx - 6) * k, (by - 72) * k, bx * k, (by - 96) * k, (bx + 6) * k, (by - 72) * k], fill=(255, 170, 70, 255))
    d.polygon([(bx - 3) * k, (by - 72) * k, bx * k, (by - 86) * k, (bx + 3) * k, (by - 72) * k], fill=(255, 236, 170, 255))
    out = paint_texture(t.resize(S, Image.LANCZOS), rnd)
    for x, y, r, c, al in ((hx + 32, hy + 32, 60, (255, 178, 84), .55), (bx, by - 80, 70, (255, 170, 80), .7), (bx, by - 80, 22, (255, 230, 170), .8),
                           (cx, 40, 90, (200, 220, 255), .18)): out.alpha_composite(glow(S, x, y, r, c, al))
    out = out.filter(ImageFilter.UnsharpMask(1.4, 60, 2)); lit_ = [(hx + 32, hy + 32, 2.6), (bx, by - 80, 2.4)]
    box = out.getbbox(); out = out.crop(box); out = out.resize((round(out.width * 660 / out.height), 660), Image.LANCZOS)
    print('VWIN', ' '.join(f'{(x - box[0]) / (box[2] - box[0]) * 100:.1f},{(y - box[1]) / (box[3] - box[1]) * 100:.1f},{r}' for x, y, r in lit_))
    out.save(A + 'v-summit.webp', quality=88, method=6); return out

if __name__ == '__main__':
    alpha_wolf().save(A + 'e-alpha.webp', quality=88, method=6)
    krakonos().save(A + 'e-krakonos.webp', quality=88, method=6)
    v = village(); print('wrote assets/e-alpha.webp, assets/e-krakonos.webp, v-summit', v.size, round(v.width / v.height, 3))
