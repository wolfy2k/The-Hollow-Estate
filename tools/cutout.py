"""Cut a sprite from a white-background render into a transparent, tightly cropped webp.
Usage: python tools/cutout.py in.jpg out.webp maxW maxH [ghost]   (needs pillow, numpy, scipy; dev-only)"""
import sys, numpy as np
from PIL import Image
from scipy import ndimage as ndi
src, dst, mw, mh = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
ghost = len(sys.argv) > 5
a = np.asarray(Image.open(src).convert('RGB')).astype(np.float32)
mn = a.min(axis=2)
thr = 150 if ghost else 232
lab, _ = ndi.label(mn >= thr)
border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
bg = np.isin(lab, list(border))
if True:   # enclosed pockets of pure paper white (between ropes, legs, arms) are background too
    sat0 = a.max(axis=2) - mn
    l2, n2 = ndi.label((mn >= 244) & (sat0 <= 8))
    sizes = ndi.sum(np.ones_like(mn), l2, range(1, n2 + 1))
    bg |= np.isin(l2, [i + 1 for i, z in enumerate(sizes) if z > 30])
    if not ghost: bg = ndi.binary_dilation(bg, iterations=1) & (mn >= 200) | bg
alpha = np.ones(mn.shape, np.float32)
if ghost:   # soft alpha: darker/more saturated = more opaque
    alpha[bg] = np.clip((250 - mn[bg]) / 100, 0, 1)
else:
    band = ndi.binary_dilation(bg, iterations=3) & ~bg
    alpha[bg] = 0
    alpha[band] = np.clip((250 - mn[band]) / 70, .35, 1)
    alpha = ndi.gaussian_filter(alpha, .7)
    alpha[bg] = 0
# pale ground-shadow smears at the feet
H=mn.shape[0]; sat=a.max(axis=2)-mn
alpha[(np.arange(H)[:,None]>H*.84)&(mn>=165)&(sat<40)]=0
# un-premultiply from white where translucent
al = np.maximum(alpha, .02)[..., None]
rgb = np.clip((a - 255 * (1 - al)) / al, 0, 255)
rgb = np.where(alpha[..., None] < 1, rgb, a)
out = Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8), 'RGBA')
out = out.crop(out.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox())
out.thumbnail((mw, mh), Image.LANCZOS)
out.save(dst, 'WEBP', quality=88, method=6)
print(dst, out.size)
