#!/usr/bin/env python3
"""Builds assets/v-prison.webp, the prison on the village map, from paintings the game already has: the stone sanitarium house and its
tower, greyed, their crosses gone and every window barred, inside the graveyard's iron fence.
Run from the repo root: python dev/make_prison_art.py   (needs Pillow, numpy; dev-only). Prints the VWIN entry (js/village-art.js)."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
A, K = 'assets/', 4
load = lambda n: Image.open(A + n + '.webp').convert('RGBA')

def poly(size, pts, blur=.8):
    m = Image.new('L', (size[0] * K, size[1] * K), 0); ImageDraw.Draw(m).polygon([(x * K, y * K) for x, y in pts], fill=255)
    return m.resize(size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(blur))

def iron(d, a, b, w=1.7):
    d.line([(a[0] * K, a[1] * K), (b[0] * K, b[1] * K)], fill=(12, 14, 20, 255), width=round((w + 1.2) * K))
    d.line([(a[0] * K, a[1] * K), (b[0] * K, b[1] * K)], fill=(66, 74, 88, 255), width=round(w * .6 * K))

def house():
    im = load('v-sanitarium-2'); a = np.asarray(im).astype(np.float32).copy()
    a[:43, 84:122, 3] = 0  # the cross on the spire
    lum = a[..., :3].mean(-1, keepdims=True); warm = np.clip((a[..., :1] - a[..., 2:3] - 26) / 60, 0, 1)
    cold = (a[..., :3] * .45 + lum * .55) * np.array((.74, .79, .9)); a[..., :3] = cold * (1 - warm) + a[..., :3] * .96 * warm  # grey stone, the light kept
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA'); t = Image.new('RGBA', (im.width * K, im.height * K)); d = ImageDraw.Draw(t)
    d.polygon([(x * K, y * K) for x, y in ((172, 146), (206, 150), (206, 192), (172, 190))], fill=(52, 58, 70, 255), outline=(12, 14, 20, 255), width=K * 2)
    d.polygon([(x * K, y * K) for x, y in ((177, 151), (201, 154), (201, 187), (177, 185))], fill=(9, 10, 15, 255))  # a grating where the wall cross hung
    for x in (183, 189, 195): iron(d, (x, 151), (x, 187))
    iron(d, (177, 169), (201, 171))
    # every lit window: x0, x1, top and bottom at x0, slant to x1
    for x0, x1, y0, y1, s in ((70, 82, 130, 152, 2), (121, 134, 130, 150, -2), (72, 86, 206, 236, 3), (138, 154, 206, 241, 3), (232, 248, 232, 270, 4),
                              (298, 318, 228, 262, -5), (339, 366, 216, 250, -7), (390, 410, 200, 232, -6), (375, 391, 145, 166, -3)):
        for i in (1, 2, 3): f = i / 4; x = x0 + (x1 - x0) * f; iron(d, (x, y0 + s * f - 1), (x, y1 + s * f + 1), 1.5)
        iron(d, (x0, (y0 + y1) / 2), (x1, (y0 + y1) / 2 + s), 1.3)
    im.alpha_composite(t.resize(im.size, Image.LANCZOS)); return im

def prison():
    yard, h = load('v-graveyard'), house(); s = 1.12; Y = yard.resize((round(yard.width * s), round(yard.height * s)), Image.LANCZOS)
    a = np.asarray(yard).astype(np.float32); dark = Image.fromarray((np.clip((92 - a[..., :3].mean(-1)) / 26, 0, 1) * 255).astype(np.uint8))
    band = poly(yard.size, [(25, 88), (45, 88), (122, 150), (250, 204), (318, 186), (420, 158), (532, 84), (552, 170), (326, 302), (240, 278), (28, 202)])
    front = ImageChops.lighter(ImageChops.multiply(dark, band), poly(yard.size, [(119, 118), (162, 118), (162, 250), (119, 246)]))
    front = ImageChops.lighter(front, poly(yard.size, [(200, 146), (244, 146), (244, 272), (200, 268)]))
    F = yard.copy(); F.putalpha(ImageChops.multiply(front, yard.getchannel('A'))); F = F.resize(Y.size, Image.LANCZOS)
    k = .98; H = h.resize((round(h.width * k), round(h.height * k)), Image.LANCZOS)
    foot = poly(H.size, [(x * k, y * k) for x, y in ((40, 0), (470, 0), (462, 252), (250, 316), (120, 290), (40, 268))], 3)  # without its own cobbles
    H.putalpha(ImageChops.multiply(H.getchannel('A'), foot)); W, T = Y.width, 150; out = Image.new('RGBA', (W, T + Y.height + 10)); at = (76, T - 132)
    out.alpha_composite(Y, (0, T)); out.alpha_composite(H, at); out.alpha_composite(F, (0, T)); box = out.getbbox(); out = out.crop(box)
    win = [(76, 141, 2.1), (127, 140, 2.1), (79, 221, 2.4), (146, 223, 2.8), (240, 251, 3), (308, 243, 3.2), (352, 230, 3.6), (400, 214, 3), (383, 154, 2.4)]
    print(f"prison:{{ar:{out.width / out.height:.3f},w:'" + ' '.join(f'{(at[0] + x * k - box[0]) / out.width * 100:.1f},{(at[1] + y * k - box[1]) / out.height * 100:.1f},{r}' for x, y, r in win) + "'}")
    out.save(A + 'v-prison.webp', quality=86, method=6, alpha_quality=90); return out

if __name__ == '__main__':
    print('v-prison', prison().size)
