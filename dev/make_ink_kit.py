"""The furniture of the rooms in ink: cuts the painted sheet of loose things into assets/ink-kit.webp and writes their places into
js/data-ink.js (run it again after make_ink_props.py, which writes that file anew).

    python dev/make_ink_kit.py <sheet>      # as it came from the painter: 2720 px wide, flat magenta behind, two rows of four

A thing stands on (0, 0) of its sprite, the middle of its foot; `high` is its height in virtual px. They are kept darker and duller than
the finds: they stand in the background, and the chest is what one clicks.
"""
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

sys.path.insert(0, str(Path(__file__).parent))
from make_foes_chroma import despill, keyed
from make_ink_sign import small

ROOT = Path(__file__).resolve().parent.parent
PX = 2                                          # px of the picture for one virtual px, as in make_ink_props.py
DARK, DULL = .66, .08                           # how much of its light it keeps; how much of its colour goes
# name: middle of the thing on the sheet, height in virtual px, how far its foot's middle lies from its own middle (share of its width)
THINGS = {'coats': ((386, 500), 172, 0), 'coats2': ((1050, 500), 168, -.1), 'sack': ((1700, 600), 62, 0), 'sack2': ((2310, 660), 48, 0),
          'sacks': ((435, 1240), 62, .06), 'crate': ((1200, 1266), 46, 0), 'coffer': ((1835, 1270), 46, 0), 'books': ((2360, 1334), 30, 0)}


def things(sheet):
    cut = despill(keyed(Image.open(sheet).convert('RGB'), ink=True), ink=True)
    lab, _ = ndi.label(ndi.binary_dilation(cut[..., 3] > 60, iterations=6))
    for name, ((x, y), high, off) in THINGS.items():
        near = lab[y - 60:y + 60, x - 60:x + 60]
        part = lab == np.bincount(near[near > 0]).argmax()
        a = np.where(part[..., None], cut, 0).astype('uint8')
        a = a[np.ix_(part.any(1), part.any(0))]
        solid = a[..., 3] > 60
        a = a[np.ix_(solid.any(1), solid.any(0))]
        c = a[..., :3].astype(float)
        c = c * (1 - DULL) + c.mean(2, keepdims=True) * DULL
        a[..., :3] = np.clip(c * DARK, 0, 255)
        yield name, small(a, high * PX / a.shape[0]), off


def main(sheet):
    pics = sorted(things(sheet), key=lambda p: -p[1].height)
    im, x, lines = Image.new('RGBA', (sum(p.width + 4 for _, p, _ in pics) - 4, pics[0][1].height)), 0, []
    for name, p, off in pics:
        im.paste(p, (x, 0))
        w, h = p.width / PX, p.height / PX
        nums = [x, 0, p.width, p.height, round(-w / 2 + w * off, 1), round(-h, 1), round(w, 1), round(h, 1)]
        lines.append(f" 'kit-{name}':['kit',{','.join(f'{n:g}' for n in nums)}],\n")
        x += p.width + 4
    file, data = ROOT / 'assets/ink-kit.webp', ROOT / 'js/data-ink.js'
    im.save(file, quality=88, method=6)
    print(file.name, im.size, file.stat().st_size // 1024, 'KB')
    text = re.sub(r"^ 'kit-.*\n", '', data.read_text(encoding='utf-8'), flags=re.M)
    i = text.rindex('});')
    head = text[:i].rstrip('\n')
    data.write_bytes((head + ('' if head.endswith(',') else ',') + '\n' + ''.join(sorted(lines)) + text[i:]).encode('utf-8'))


if __name__ == '__main__':
    main(sys.argv[1])
