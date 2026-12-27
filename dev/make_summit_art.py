#!/usr/bin/env python3
"""Builds a figure of the Summit from paintings the game already has (no image generator needed):
  assets/e-alpha.webp     the White Alpha: the snowdrift stalker re-coloured frost-white, eyes of ice, a little bigger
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

if __name__ == '__main__':
    alpha_wolf().save(A + 'e-alpha.webp', quality=88, method=6)
    print('wrote assets/e-alpha.webp')
