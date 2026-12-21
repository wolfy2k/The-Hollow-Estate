#!/usr/bin/env python3
"""Builds the two figures of the Drowned Mine from paintings the game already has (no image generator needed):
  assets/e-perkmistr.webp  the mine-master: the bog hulk turned to rock, silver ore crystals, a miner's helmet and lamp, a great pick
  assets/e-permonik.webp   a mine gnome: the frozen miner re-proportioned (big head, short body) with an amber lamp
Run from the repo root: python dev/make_mine_art.py   (needs Pillow, numpy, opencv; dev-only)"""
import math, random
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFilter, ImageChops
A = 'assets/'
INK = (6, 9, 13, 255)
def load(n): return Image.open(A + n + '.webp').convert('RGBA')
def arr(im): return np.asarray(im).astype(np.float32)
def img(a): return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')
def mask_poly(size, pts, feather=1.2):
    m = Image.new('L', (size[0] * 3, size[1] * 3), 0)
    ImageDraw.Draw(m).polygon([(x * 3, y * 3) for x, y in pts], fill=255)
    return m.resize(size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(feather))
def cut(im, pts, feather=1.2):
    o = im.copy(); o.putalpha(ImageChops.multiply(im.getchannel('A'), mask_poly(im.size, pts, feather))); return o

def stone(im):
    """Moss and bark -> cold slate: keep the painted light, drop the green, lift the highlights to silver."""
    a = arr(im); l = a[..., :3] @ np.array([.3, .5, .2], np.float32); n = np.clip(l / 150, 0, 1)
    lo, mid, hi = np.array([7, 9, 14]), np.array([74, 80, 100]), np.array([226, 236, 250]); n = n[..., None] ** .82
    c = np.where(n < .5, lo + (mid - lo) * n * 2, mid + (hi - mid) * (n * 2 - 1))
    green = np.clip((a[..., 1] - np.maximum(a[..., 0], a[..., 2]) - 2) / 14, 0, 1)[..., None]
    c = c * (1 - green * .55) + (c * .55 + np.array([24, 66, 74])) * green * .55  # what was moss is now verdigris
    a[..., :3] = c * .9 + a[..., :3] * .1
    return img(a)

def shard(d, x, y, ang, ln, w, rnd, k):
    """One ore crystal from its root (x,y): three facets, inked."""
    ca, sa = math.cos(ang), math.sin(ang); P = lambda t, s: ((x + ca * ln * t - sa * w * s) * k, (y + sa * ln * t + ca * w * s) * k)
    tip, l0, r0, l1, r1 = P(1, rnd.uniform(-.1, .1)), P(-.1, -.5), P(-.1, .5), P(.72, -.42), P(.66, .46)
    ridge, rt = P(-.1, .08), P(.7, .02); v = rnd.uniform(.82, 1.1)
    c = lambda r, g, b: (int(min(255, r * v)), int(min(255, g * v)), int(min(255, b * v)), 255)
    d.polygon([l0, l1, tip, r1, r0], fill=INK)
    d.line([l0, l1, tip, r1, r0, l0], fill=INK, width=int(4 * k / 2))
    d.polygon([l0, l1, rt, ridge], fill=c(150, 186, 204)); d.polygon([l1, tip, rt], fill=c(226, 242, 250))
    d.polygon([ridge, rt, r1, r0], fill=c(48, 78, 100)); d.polygon([rt, tip, r1], fill=c(92, 134, 158))
    d.line([l0, l1, tip], fill=(255, 255, 255, 230), width=max(1, int(k * .7)))

def cluster(size, spots, seed, k=3):
    rnd = random.Random(seed); im = Image.new('RGBA', (size[0] * k, size[1] * k), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for x, y, ang, ln, n in spots:
        order = sorted(range(n), key=lambda i: -abs(i - (n - 1) / 2))
        for i in order:
            o = i - (n - 1) / 2
            shard(d, x + o * ln * .17, y + abs(o) * 4, ang + o * .24 + rnd.uniform(-.1, .1), ln * (1 - abs(o) * .2) * rnd.uniform(.8, 1.08), ln * .24, rnd, k)
    im = im.resize(size, Image.LANCZOS); a = arr(im); n = cv2.resize(np.random.RandomState(seed).rand(size[1] // 5, size[0] // 3).astype(np.float32), size)
    a[..., :3] *= (.66 + .5 * n)[..., None]; return img(a)  # painterly mottling, so the facets sit with the brushwork

def glow(size, x, y, r, col, a):
    yy, xx = np.mgrid[0:size[1], 0:size[0]]; d = np.sqrt((xx - x) ** 2 + (yy - y) ** 2) / r
    g = np.clip(1 - d, 0, 1) ** 2 * a; o = np.zeros((size[1], size[0], 4), np.float32); o[..., :3] = col; o[..., 3] = g * 255; return img(o)

def amber(im, box):
    """Turn the teal lamp inside `box` to warm light."""
    a = arr(im); x0, y0, x1, y1 = box; r = a[y0:y1, x0:x1]
    t = np.clip((np.minimum(r[..., 1], r[..., 2]) - r[..., 0] - 12) / 40, 0, 1)[..., None]; l = r[..., :3].max(-1, keepdims=True) / 255
    warm = np.concatenate([255 * np.minimum(1, l * 1.25), 205 * l ** 1.1, 110 * l ** 1.7], -1)
    r[..., :3] = r[..., :3] * (1 - t) + warm * t; return img(a)

def perkmistr():
    hulk, miner = stone(load('e-hulk')), amber(load('e-miner'), (0, 15, 70, 100)); OX, OY = 142, 34; S = (hulk.width + OX, hulk.height + OY)
    out = Image.new('RGBA', S, (0, 0, 0, 0))
    # the great pick: its head on the ground, the haft up through the fist
    pk = miner.crop((0, 345, 118, 590)); m = Image.new('RGBA', (560, 300), (0, 0, 0, 0))
    haft = pk.crop((54, 100, 110, 138)).resize((430, 40), Image.LANCZOS); m.alpha_composite(haft, (62, 125)); m.alpha_composite(pk.crop((0, 0, 60, 245)).resize((72, 296), Image.LANCZOS), (0, 2))
    m = m.rotate(57, expand=True, resample=Image.BICUBIC); bb = m.getbbox(); m = m.crop(bb)
    out.alpha_composite(m, (0, S[1] - m.height - 2))
    back = cluster(S, [(OX + 300, OY + 96, -1.75, 104, 4), (OX + 420, OY + 104, -1.25, 118, 5), (OX + 520, OY + 190, -.75, 84, 4), (OX + 596, OY + 300, -.45, 52, 3)], 5)
    out.alpha_composite(back); out.alpha_composite(hulk, (OX, OY))
    out.alpha_composite(cluster(S, [(OX + 352, OY + 120, -1.6, 60, 4), (OX + 470, OY + 164, -1.05, 52, 4), (OX + 262, OY + 604, -2.2, 34, 3), (OX + 560, OY + 430, -.4, 36, 3), (OX + 128, OY + 420, -2.1, 34, 3)], 9))
    hel = cut(miner, [(6, 18), (40, 18), (66, 30), (92, 0), (150, 0), (186, 44), (180, 56), (140, 58), (112, 70), (84, 88), (60, 98), (30, 110), (34, 96), (62, 80), (14, 84)], .8).crop((0, 0, 190, 112))
    hel = hel.resize((int(190 * 1.18), int(112 * 1.18)), Image.LANCZOS).rotate(-4, expand=True, resample=Image.BICUBIC); hx, hy = OX + 24, OY + 22
    sh = Image.new('RGBA', S, (0, 0, 0, 0)); s0 = Image.new('RGBA', hel.size, (2, 4, 8, 255)); s0.putalpha(hel.getchannel('A').point(lambda v: int(v * .7))); sh.alpha_composite(s0, (hx + 4, hy + 12))
    sh = sh.filter(ImageFilter.GaussianBlur(5)); sh.putalpha(ImageChops.multiply(sh.getchannel('A'), out.getchannel('A'))); out.alpha_composite(sh); out.alpha_composite(hel, (hx, hy))
    # eyes: molten silver instead of bog green
    out.alpha_composite(glow(S, OX + 120, OY + 170, 30, (255, 214, 130), .9)); out.alpha_composite(glow(S, OX + 120, OY + 170, 8, (255, 250, 230), 1))
    out.alpha_composite(glow(S, hx + 44, hy + 60, 74, (255, 190, 96), .34))
    bb = out.getbbox(); out = out.crop(bb); h = 880; out = out.resize((round(out.width * h / out.height), h), Image.LANCZOS)
    out.save(A + 'e-perkmistr.webp', quality=86, method=6, alpha_quality=90); return out

def permonik():
    m = amber(load('e-miner'), (0, 15, 70, 100)); a = arr(m); H, W = a.shape[:2]
    # vertical remap: head and helmet keep their size, coat and legs are pressed together; the head also grows sideways
    keys_src, keys_dst = [0, 165, 300, 600, 720, 900], [0, 206, 290, 420, 466, 560]
    ys = np.interp(np.arange(560), keys_dst, keys_src).astype(np.float32); nw = 430; mx = np.zeros((560, nw), np.float32)
    for y in range(560):
        s = float(np.interp(y, [0, 190, 290, 560], [1.22, 1.2, 1.04, .98])); cx = float(np.interp(y, [0, 200, 300], [110, 120, 200])); ox = float(np.interp(y, [0, 200, 300], [150, 160, 215]))
        mx[y] = cx + (np.arange(nw) - ox) / s
    pre = a.copy(); pre[..., :3] *= a[..., 3:] / 255; o = cv2.remap(pre, mx, np.repeat(ys[:, None], nw, 1), cv2.INTER_AREA if False else cv2.INTER_CUBIC, borderValue=(0, 0, 0, 0))
    al = np.maximum(o[..., 3:], 1); o[..., :3] = o[..., :3] / al * 255
    g = o[..., :3]; l = g.mean(-1, keepdims=True); o[..., :3] = np.clip(g * .62 + l * np.array([.46, .38, .3]) * 1.0, 0, 255) * 1.08  # earth and rust, not ice
    im = img(o); im.alpha_composite(glow(im.size, 62, 60, 70, (255, 190, 96), .32)); im = im.crop(im.getbbox())
    im.save(A + 'e-permonik.webp', quality=86, method=6, alpha_quality=90); return im

def wood(d, k, x0, y0, x1, y1, w, rnd, snow=True):
    """Inked round timber with a lit side, grain and a lip of snow when it lies flat enough."""
    ln = math.hypot(x1 - x0, y1 - y0); nx, ny = -(y1 - y0) / ln, (x1 - x0) / ln; P = lambda t, s: ((x0 + (x1 - x0) * t + nx * s) * k, (y0 + (y1 - y0) * t + ny * s) * k)
    quad = lambda a, b: [P(0, a), P(1, a), P(1, b), P(0, b)]
    d.polygon(quad(-w / 2 - 1.6, w / 2 + 1.6), fill=(14, 14, 20, 255)); flip = 1 if nx + ny * .5 < 0 else -1
    for i in range(5):
        t = i / 5; c = [int(v * (1.18 - .82 * t) * rnd.uniform(.92, 1.08)) for v in (116, 84, 60)]; a, b = (w / 2 - w * t, w / 2 - w * (t + .21)); d.polygon(quad(a * flip, b * flip), fill=(*c, 255))
    for _ in range(3): o = rnd.uniform(-.35, .35) * w; d.line([P(.05, o), P(.95, o + rnd.uniform(-1, 1))], fill=(38, 26, 20, 255), width=max(1, int(k * .6)))
    if snow and abs(x1 - x0) > abs(y1 - y0) * .8:
        up = -1 if ny > 0 else 1; pts = [P(0, up * w * .35)] + [P(t / 10, up * (w * .62 + rnd.uniform(0, w * .35))) for t in range(11)] + [P(1, up * w * .35)]; d.polygon(pts, fill=(222, 233, 247, 255))

def mottle(im, seed, lo=.8, hi=1.14, n=9):
    a = arr(im); r = np.random.RandomState(seed).rand(im.height // n + 1, im.width // n + 1).astype(np.float32); m = cv2.resize(r, im.size, interpolation=cv2.INTER_CUBIC); a[..., :3] *= (lo + (hi - lo) * m)[..., None]; return img(a)

def fractal(size, seed, base=90, oct=5, stretch=1.0):
    """Smooth 0..1 noise in several octaves (stretch > 1 = brush strokes running sideways)."""
    out = np.zeros((size[1], size[0]), np.float32); amp = tot = 0; r = np.random.RandomState(seed); a = 1.0
    for o in range(oct):
        c = max(2, base / 2 ** o); g = r.rand(int(size[1] / c) + 3, int(size[0] / c / stretch) + 3).astype(np.float32)
        out += a * cv2.resize(g, size, interpolation=cv2.INTER_CUBIC); tot += a; a *= .55
    return np.clip(out / tot, 0, 1)

def mound(size, pts, seed):
    """Snowed-over hill: ragged melted edge, brushed blue shade lit from the upper left, crags breaking through."""
    m = Image.new('L', size, 0); ImageDraw.Draw(m).polygon(pts, fill=255); soft = np.asarray(m.filter(ImageFilter.GaussianBlur(26)), np.float32) / 255
    edge = np.clip((soft + (fractal(size, seed, 60) - .5) * .95 - .42) * 9, 0, 1)
    h = soft * 150 + fractal(size, seed + 1, 130) * 120 + fractal(size, seed + 2, 34, 4, 2.2) * 26
    gy, gx = np.gradient(cv2.GaussianBlur(h, (0, 0), 1.6)); lit = np.clip(.55 - gx * .17 - gy * .13, 0, 1)
    lit = np.floor(lit * 7 + fractal(size, seed + 3, 9, 2, 3) * .9) / 7.4  # flat brush steps, like the painted roofs
    a = np.zeros((size[1], size[0], 4), np.float32); a[..., :3] = np.array((80, 94, 124)) * (1 - lit[..., None]) + np.array((236, 240, 246)) * lit[..., None]
    steep = np.clip((fractal(size, seed + 5, 70, 4) - .6) * 12, 0, 1) * np.clip((soft - .5) * 4, 0, 1); rock = np.array((50, 54, 68)) * (.55 + lit[..., None] * .95)  # bare crags
    a[..., :3] = a[..., :3] * (1 - steep[..., None]) + rock * steep[..., None]
    rim = np.clip(cv2.morphologyEx(edge, cv2.MORPH_GRADIENT, np.ones((3, 3))), 0, 1)[..., None] + np.clip(cv2.morphologyEx(steep, cv2.MORPH_GRADIENT, np.ones((3, 3))) * .8, 0, 1)[..., None]
    a[..., :3] = a[..., :3] * (1 - np.clip(rim, 0, 1) * .6) + np.array((24, 30, 48)) * np.clip(rim, 0, 1) * .6; a[..., 3] = edge * 255; return img(a)

def village():
    """assets/v-mine.webp: the pit head on the village map. A timber headframe over a snowed hill, the lit adit, the winding house."""
    S = (640, 700); k = 3; rnd = random.Random(4); out = Image.new('RGBA', S, (0, 0, 0, 0))
    out.alpha_composite(mound(S, [(10, 600), (60, 490), (130, 410), (210, 350), (330, 318), (450, 340), (550, 400), (616, 500), (612, 580), (540, 640), (330, 664), (90, 650)], 7))
    t = Image.new('RGBA', (S[0] * k, S[1] * k), (0, 0, 0, 0)); d = ImageDraw.Draw(t); L = lambda a, b, w, sn=True: wood(d, k, *a, *b, w, rnd, sn)
    bl, br, fl, fr = (262, 400), (398, 392), (214, 470), (446, 462); tb = [(296, 128), (372, 126), (284, 146), (386, 144)]  # feet and head of the four legs
    mid = lambda a, b, f: (a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f)
    for a, b in ((bl, tb[0]), (br, tb[1])): L(a, b, 13)
    for f in (.2, .48, .74): L(mid(bl, tb[0], f), mid(br, tb[1], f), 9)
    L((470, 520), (356, 170), 15); L((520, 500), (384, 160), 13)  # raking back-stays
    for a, b in ((fl, tb[2]), (fr, tb[3])): L(a, b, 17)
    for f in (.16, .44, .72): L(mid(fl, tb[2], f), mid(fr, tb[3], f), 12)
    for f, g in ((.16, .44), (.44, .72)): L(mid(fl, tb[2], f), mid(fr, tb[3], g), 8, False); L(mid(fr, tb[3], f), mid(fl, tb[2], g), 8, False)
    cx, cy, r = 335, 104, 48  # the winding wheel
    for w, c in ((13, (14, 14, 20)), (8, (86, 66, 52)), (2, (190, 150, 110))): d.ellipse([(cx - r - w / 2) * k, (cy - r - w / 2) * k, (cx + r + w / 2) * k, (cy + r + w / 2) * k], outline=(*c, 255), width=int(w * k))
    for i in range(8): a = i * math.pi / 4 + .2; L((cx, cy), (cx + math.cos(a) * (r - 3), cy + math.sin(a) * (r - 3)), 4, False)
    d.ellipse([(cx - 9) * k, (cy - 9) * k, (cx + 9) * k, (cy + 9) * k], fill=(96, 104, 120, 255), outline=(14, 14, 20, 255), width=k * 2)
    L((268, 152), (402, 150), 16)
    for a in (292, 378): L((a, 150), (a + (6 if a < 335 else -6), 56), 10)
    roof = [(246, 62), (334, 8), (424, 60), (400, 74), (336, 36), (268, 76)]; d.polygon([(x * k, y * k) for x, y in roof], fill=(58, 50, 54, 255), outline=(14, 14, 20, 255)); d.polygon([(x * k, y * k) for x, y in [(242, 60), (334, 2), (428, 58), (416, 62), (335, 18), (258, 66)]], fill=(228, 238, 250, 255), outline=(60, 74, 104, 255))
    d.line([(335 * k, 150 * k), (335 * k, 400 * k)], fill=(24, 24, 30, 255), width=k * 2)
    out.alpha_composite(mottle(t.resize(S, Image.LANCZOS), 3, .78, 1.12, 5))
    p = Image.new('RGBA', (S[0] * k, S[1] * k), (0, 0, 0, 0)); d = ImageDraw.Draw(p); L = lambda a, b, w, sn=True: wood(d, k, *a, *b, w, rnd, sn)  # the adit
    d.polygon([(x * k, y * k) for x, y in [(424, 604), (436, 484), (540, 478), (556, 600)]], fill=(20, 14, 12, 255))
    for i in range(4): f = .2 * i; L((430 + 22 * i, 602 - 9 * i), (442 + 18 * i, 488 + 9 * i), 9 - i, False); L((550 - 20 * i, 600 - 9 * i), (534 - 16 * i, 484 + 9 * i), 9 - i, False)
    L((418, 606), (434, 476), 18); L((560, 602), (542, 470), 18); L((408, 474), (570, 466), 22)
    for a in (470, 506): d.line([(a * k, 560 * k), ((a - 22 + (a - 488) * 1.6) * k, 652 * k)], fill=(18, 20, 28, 255), width=k * 4); d.line([(a * k, 560 * k), ((a - 22 + (a - 488) * 1.6) * k, 652 * k)], fill=(134, 120, 116, 255), width=k * 2)
    p = mottle(p.resize(S, Image.LANCZOS), 5, .8, 1.12, 5); out.alpha_composite(p); out.alpha_composite(glow(S, 490, 552, 72, (255, 178, 84), .95)); out.alpha_composite(glow(S, 490, 560, 30, (255, 226, 160), .9)); out.alpha_composite(glow(S, 478, 636, 110, (255, 170, 84), .3))
    hut = load('v-smith'); hut = hut.resize((int(hut.width * .74), int(hut.height * .74)), Image.LANCZOS); out.alpha_composite(hut, (6, 404))
    out = out.filter(ImageFilter.UnsharpMask(1.4, 60, 2)); a = arr(out); lum = a[..., :3].mean(-1, keepdims=True); warm = np.clip((a[..., :1] - a[..., 2:3]) / 90, 0, 1); cold = a[..., :3] * np.array([.8, .87, 1.0]) * .93; a[..., :3] = cold * (1 - warm) + a[..., :3] * warm
    out = img(a); lit = [(6 + x * 3.826, 404 + y * 2.797, r) for x, y, r in ((28.4, 60.4, 2.2), (36.4, 66.3, 2.6), (43.9, 68.4, 4.2), (68.1, 66.5, 3.8), (71.4, 81.8, 2.6))] + [(490, 552, 5)]
    box = out.getbbox(); out = out.crop(box); out = out.resize((round(out.width * 660 / out.height), 660), Image.LANCZOS); print('VWIN', ' '.join(f'{(x - box[0]) / (box[2] - box[0]) * 100:.1f},{(y - box[1]) / (box[3] - box[1]) * 100:.1f},{r}' for x, y, r in lit)); out.save(A + 'v-mine.webp', quality=88, method=6); return out

if __name__ == '__main__':
    p, q = perkmistr(), permonik(); print('perkmistr', p.size, 'permonik', q.size)
    v = village(); print('v-mine', v.size, round(v.width / v.height, 3)); V = Image.new('RGB', (1400, 730), (120, 140, 176)); V.paste(v, (10, 10), v); m = load('v-estate'); V.paste(m, (700, 4), m); V.save('.tmp/vmine.png')
    W = Image.new('RGB', (1500, 900), (44, 50, 62)); W.paste(p, (10, 10), p); W.paste(q, (880, 320), q); p.thumbnail((300, 300)); W.paste(p, (1200, 10), p); W.save('.tmp/mineart.png')
