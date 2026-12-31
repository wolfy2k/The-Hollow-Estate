"""Cuts the superiors out of one painted sheet (docs/ART-PROMPTS-SUPERIORS.md: two rows of four on white) into assets/e-<key>-sup.webp.

Each figure: its cell of the sheet, tools/cutout.py (soft edges where there is mist or thread), the last white specks between legs and
rags taken out, and the colours brought down to those of the other foes (darker, a little greyer, cooler).
Needs Pillow, numpy and scipy. Run:  python dev/make_superiors.py sheet.jpg wolf,ghoul,vodnik,footman,polednice,widow,shade,spinner"""
import os, subprocess, sys, tempfile
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SOFT = {'widow', 'shade', 'spinner'}                 # mist, smoke, threads: half transparent
SPECKS = {'wolf': .55, 'ghoul': 1, 'polednice': .75, 'footman': .5}  # white is a speck only below this share of the height (else .3)
TONE = {'polednice': .72, 'ghoul': .78, 'wolf': .8}  # brightness (else .86)


def specks(a, top):
    """Alpha without the small near-white islands under `top`."""
    rgb, al = a[..., :3].astype(int), a[..., 3].astype(float)
    mn = rgb.min(2)
    lab, n = ndi.label((mn >= 200) & (rgb.max(2) - mn <= 26) & (al > 60))
    size = ndi.sum(np.ones_like(mn), lab, range(1, n + 1))
    y = ndi.center_of_mass(np.ones_like(mn), lab, range(1, n + 1))
    bad = [i + 1 for i in range(n) if 3 <= size[i] <= 900 and y[i][0] > top * a.shape[0]]
    hole = ndi.gaussian_filter(ndi.binary_dilation(np.isin(lab, bad), iterations=1).astype(float), .6)
    return al * (1 - np.clip(hole * 1.4, 0, 1))


def tone(rgb, k):
    c = rgb.astype(float) / 255
    grey = c @ [.299, .587, .114]
    c = grey[..., None] + (c - grey[..., None]) * .95
    c = np.clip((c - .5) * 1.22 + .47, 0, 1) * k * np.array([.95, 1, 1.05])
    return (np.clip(c, 0, 1) * 255).astype('uint8')


def main(sheet, keys):
    im = Image.open(sheet).convert('RGB')
    w, h = im.width / 4, im.height / 2
    for n, key in enumerate(keys):
        x, y = n % 4, n // 4
        with tempfile.TemporaryDirectory() as t:
            src, cut = os.path.join(t, 'a.png'), os.path.join(t, 'b.webp')
            im.crop((round(x * w), round(y * h), round((x + 1) * w), round((y + 1) * h))).save(src)
            subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'cutout.py'), '--ground', src, cut, '720', '900']
                           + (['ghost'] if key in SOFT else []), check=True, stdout=subprocess.DEVNULL)
            a = np.asarray(Image.open(cut).convert('RGBA'))
        out = Image.fromarray(np.dstack([tone(a[..., :3], TONE.get(key, .86)), specks(a, SPECKS.get(key, .3)).astype('uint8')]), 'RGBA')
        out = out.crop(out.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox())
        dst = os.path.join(ROOT, 'assets', f'e-{key}-sup.webp')
        out.save(dst, 'WEBP', quality=88, method=6)
        print(key, out.size, os.path.getsize(dst) // 1024, 'KB')


main(sys.argv[1], sys.argv[2].split(','))
