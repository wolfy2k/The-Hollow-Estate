"""Cut a sprite from a white-background render into a transparent, tightly cropped webp,
or build a low-token dark-backdrop contact sheet to inspect cutouts in one image read.
Usage:
  python tools/cutout.py in.jpg out.webp maxW maxH [ghost]
  python tools/cutout.py --canvas in.png out.webp W H   (keep the canvas and its margin, resize to exactly W x H: house level pictures)
  python tools/cutout.py --ground in.png out.webp maxW maxH   (keep the painted snow patch: no removal of pale smears at the foot; also with --canvas)
  python tools/cutout.py --sheet [.tmp/cutouts.webp] [assets/v-*.webp ...]   (needs pillow; numpy+scipy for cutting)"""
import glob, math, os, sys
from PIL import Image, ImageDraw


def make_sheet(argv):
    out_path = '.tmp/cutouts.webp'
    patterns = []
    for a in argv:
        if not patterns and (a.endswith('.webp') or a.endswith('.png')) and (a.startswith('.tmp') or '/' in a or '\\' in a) and not glob.glob(a):
            out_path = a
        else:
            patterns.append(a)
    if not patterns:
        patterns = ['assets/v-*.webp']
    files = []
    for p in patterns:
        matched = sorted(glob.glob(p))
        files.extend(matched if matched else ([p] if os.path.exists(p) else []))
    if len(patterns) == 1 and patterns[0] == 'assets/v-*.webp':
        files = [f for f in files if not f.endswith('v-snow.webp')]
    if not files:
        print('SHEET ERROR: no matching files')
        sys.exit(1)
    cols = min(4, max(1, math.ceil(math.sqrt(len(files)))))
    rows = math.ceil(len(files) / cols)
    cw, ch, bar, pad = 250, 210, 22, 8
    sheet = Image.new('RGBA', (cols * cw + (cols + 1) * pad, rows * (ch + bar) + (rows + 1) * pad), (5, 8, 14, 255))
    draw = ImageDraw.Draw(sheet)
    for idx, fp in enumerate(files):
        col, row = idx % cols, idx // cols
        x0, y0 = pad + col * (cw + pad), pad + row * (ch + bar + pad)
        # Left half = actual .village dark backdrop (#060b13) to expose white halos; right half = subtle dark checker
        draw.rectangle([x0, y0, x0 + cw - 1, y0 + bar + ch - 1], fill=(6, 11, 19, 255), outline=(44, 54, 70, 255))
        for cy in range(y0 + bar, y0 + bar + ch, 16):
            for cx in range(x0 + cw // 2, x0 + cw, 16):
                if ((cx // 16) + (cy // 16)) % 2 == 0:
                    draw.rectangle([cx, cy, min(x0 + cw - 2, cx + 15), min(y0 + bar + ch - 2, cy + 15)], fill=(18, 25, 38, 255))
        im = Image.open(fp).convert('RGBA')
        orig_w, orig_h = im.size
        im.thumbnail((cw - 16, ch - 16), Image.LANCZOS)
        sheet.alpha_composite(im, (x0 + (cw - im.width) // 2, y0 + bar + (ch - im.height) // 2))
        label = f"{os.path.basename(fp)} ({orig_w}x{orig_h})"
        draw.text((x0 + 6, y0 + 5), label[:32], fill=(232, 207, 148, 255))
    os.makedirs(os.path.dirname(out_path) or '.', exist_ok=True)
    sheet.convert('RGB').save(out_path, 'WEBP' if out_path.endswith('.webp') else 'PNG', quality=84, method=6)
    print(f"SHEET {out_path} ({sheet.width}x{sheet.height}, {len(files)} sprites)")


if len(sys.argv) > 1 and sys.argv[1] == '--sheet':
    make_sheet(sys.argv[2:])
    sys.exit(0)

import numpy as np
from scipy import ndimage as ndi

canvas = '--canvas' in sys.argv   # keep the whole canvas (transparent margin) and resize it to exactly maxW x maxH
ground = '--ground' in sys.argv   # the picture stands on a painted snow patch: keep all of it
sys.argv = [x for x in sys.argv if x not in ('--canvas', '--ground')]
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
H = mn.shape[0]; sat = a.max(axis=2) - mn
if not ground: alpha[(np.arange(H)[:, None] > H * .84) & (mn >= 165) & (sat < 40)] = 0
# un-premultiply from white where translucent
al = np.maximum(alpha, .02)[..., None]
rgb = np.clip((a - 255 * (1 - al)) / al, 0, 255)
rgb = np.where(alpha[..., None] < 1, rgb, a)
out = Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8), 'RGBA')
if canvas:
    out = out.resize((mw, mh), Image.LANCZOS)
else:
    out = out.crop(out.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox())
    out.thumbnail((mw, mh), Image.LANCZOS)
out.save(dst, 'WEBP', quality=88, method=6)
print(dst, out.size)
