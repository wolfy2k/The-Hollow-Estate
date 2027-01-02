"""The furniture of the rooms in ink: cuts painted sheets of loose things into assets/ink-<group>.webp and writes their places into
js/data-ink.js (run it again after make_ink_props.py, which writes that file anew).

    python dev/make_ink_kit.py kit <sheet>                  # as it came from the painter, flat magenta behind: the estate's rooms
    python dev/make_ink_kit.py hall <wall> <floor>          # servants' room, gallery, Steward's room, empty room
    python dev/make_ink_kit.py pit <chapel> <mine>          # the Drowned Mine: the saint's chapel; tools, cart, timber, silver
    python dev/make_ink_kit.py fall <sheet>                 # what came down, in every place of rooms: blocked passages, rubble, tally board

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
DARK, DULL, COLD = .66, .08, (.93, 1, 1.13)   # how much of its light it keeps; how much of its colour goes; the tint of SILVER
SILVER = 'ingots', 'bars', 'bars2'              # colder and with more contrast: under the warm lamps it looked like stone
# group: for each of its sheets {name: middle of the thing on the sheet, height in virtual px, how far its foot's middle lies from its own
# middle (share of its width), how much of its light it keeps if not DARK}
GROUPS = {'kit': [{'coats': ((386, 500), 172, 0), 'coats2': ((1050, 500), 168, -.1), 'sack': ((1700, 600), 62, 0), 'sack2': ((2310, 660), 48, 0),
          'sacks': ((435, 1240), 62, .06), 'crate': ((1200, 1266), 46, 0), 'coffer': ((1835, 1270), 46, 0), 'books': ((2360, 1334), 30, 0)}],
          'pit': [{'saint': ((411, 850), 172, 0, .84), 'banner': ((1052, 567), 236, 0), 'memorial': ((1701, 765), 206, 0),
                   'votives': ((2319, 765), 170, 0)},
                  {'tools': ((391, 298), 84, 0), 'tools2': ((1015, 298), 92, 0), 'cart': ((1681, 510), 78, 0),
                   'barrel': ((2322, 496), 66, 0), 'timbers': ((405, 1191), 52, 0), 'ingots': ((1020, 1219), 42, 0, .8),
                   'bars': ((1667, 1276), 34, 0, .94), 'bars2': ((2333, 1247), 42, 0, .9)}],
          'hall': [{'dresser': ((386, 1158), 290, 0), 'clock': ((911, 1251), 300, 0), 'keybanner': ((1293, 600), 290, 0, .84),
                    'pegs': ((1735, 577), 140, 0), 'pegs2': ((2362, 577), 100, 0)},
                   {'chair': ((595, 460), 66, 0, .76), 'table': ((1153, 344), 78, 0, .74), 'frame': ((2074, 367), 100, 0),
                    'sheet': ((456, 1112), 104, 0, .6), 'sheet2': ((2269, 1065), 74, 0, .6)}],
          'fall': [{'ruin': ((465, 800), 270, 0, .56), 'cavein': ((1340, 800), 270, 0, .9), 'tallies': ((2228, 549), 150, 0, .8),
                    'heap': ((465, 1293), 54, 0, .56), 'heap2': ((1340, 1293), 52, 0, .62), 'spoil': ((2223, 1293), 56, 0, .8)}]}


def things(sheet, table):
    cut = despill(keyed(Image.open(sheet).convert('RGB'), ink=True), ink=True)
    lab, _ = ndi.label(ndi.binary_dilation(cut[..., 3] > 60, iterations=6))
    for name, ((x, y), high, off, *lit) in table.items():
        near = lab[y - 60:y + 60, x - 60:x + 60]
        part = lab == np.bincount(near[near > 0]).argmax()
        a = np.where(part[..., None], cut, 0).astype('uint8')
        a = a[np.ix_(part.any(1), part.any(0))]
        solid = a[..., 3] > 60
        a = a[np.ix_(solid.any(1), solid.any(0))]
        c = a[..., :3].astype(float)
        c = c * (1 - DULL) + c.mean(2, keepdims=True) * DULL
        if name in SILVER:
            k = np.clip(c.mean(2, keepdims=True) / 150, 0, 1) ** .7         # the inked shadows stay, the faces shine
            c = c * (.72 + .5 * k) * np.array(COLD)
        if name == 'tallies':                                              # the brass tags catch the lamps, the wood does not
            r, g, b = np.moveaxis(c, 2, 0)
            c[(g > .8 * r) & (r - b > 52) & (r > 115)] *= 1.45, 1.35, .9
        a[..., :3] = np.clip(c * (lit[0] if lit else DARK), 0, 255)
        yield name, small(a, high * PX / a.shape[0]), off


def main(group, *sheets):
    found = [t for sheet, table in zip(sheets, GROUPS[group]) for t in things(sheet, table)]
    pics = sorted(found, key=lambda p: -p[1].height)
    im, x, lines = Image.new('RGBA', (sum(p.width + 4 for _, p, _ in pics) - 4, pics[0][1].height)), 0, []
    for name, p, off in pics:
        im.paste(p, (x, 0))
        w, h = p.width / PX, p.height / PX
        nums = [x, 0, p.width, p.height, round(-w / 2 + w * off, 1), round(-h, 1), round(w, 1), round(h, 1)]
        lines.append(f" '{group}-{name}':['{group}',{','.join(f'{n:g}' for n in nums)}],\n")
        x += p.width + 4
    file, data = ROOT / f'assets/ink-{group}.webp', ROOT / 'js/data-ink.js'
    im.save(file, quality=88, method=6)
    print(file.name, im.size, file.stat().st_size // 1024, 'KB')
    text = re.sub(rf"^ '{group}-.*\n", '', data.read_text(encoding='utf-8'), flags=re.M)
    i = text.rindex('});')
    head = text[:i].rstrip('\n')
    data.write_bytes((head + ('' if head.endswith(',') else ',') + '\n' + ''.join(sorted(lines)) + text[i:]).encode('utf-8'))


if __name__ == '__main__':
    main(*sys.argv[1:])
