"""Cuts the inked camp and finds out of Gemini's magenta sheets into assets/ink-<group>.webp and writes js/data-ink.js.

A sheet was painted over a picture of today's code-drawn objects, so dev/ink-props/layout.json knows for every object where it stands on
its sheet (as a part of the sheet) and which box of its sprite, in virtual px, that is. The new object is laid onto the same box.
Run:  python dev/make_ink_props.py [folder with the sheets, default dev/ink-props/out]"""
import json, os, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from make_foes_chroma import ROOT, despill, keyed

HERE = os.path.join(ROOT, 'dev', 'ink-props')
PX = 2                                           # px of the picture for one virtual px: as the sprites are baked (CAMP_PX)
GROUP = {'camp': 'camp', 'road': 'road', 'room': 'room', 'mine': 'mine', 'sum1': 'summit', 'sum2': 'summit', 'sum3': 'summit', 'pal': 'camp'}
OWN = {'chest': 'chest', 'room-stocks': 'prison', 'room-ledger': 'prison'}   # on a small sheet of their own: what not every place needs


def cut(im, box):
    """The object whose place on the sheet is `box` (px): its RGBA and its own box on the sheet."""
    x0, y0, x1, y1 = box
    pad = 34
    a, b, c, d = max(0, round(x0) - pad), max(0, round(y0) - pad), min(im.width, round(x1) + pad), min(im.height, round(y1) + pad)
    rgba = np.asarray(im.crop((a, b, c, d))).copy()
    lab, n = ndi.label(ndi.binary_dilation(rgba[..., 3] > 60, iterations=3))
    for i, s in enumerate(ndi.find_objects(lab)):   # a bit of a neighbour that reaches into the margin goes
        my, mx = (s[0].start + s[0].stop) / 2 + b, (s[1].start + s[1].stop) / 2 + a
        if not (x0 - 12 < mx < x1 + 12 and y0 - 12 < my < y1 + 12):
            rgba[..., 3][lab == i + 1] = 0
    out = despill(rgba, '', True)
    q = Image.fromarray(out, 'RGBA').getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
    return Image.fromarray(out, 'RGBA').crop(q), (a + q[0], b + q[1], a + q[2], b + q[3])


def pack(items, width=2048):
    """Shelves: tall ones first."""
    x = y = high = 0
    for it in sorted(items, key=lambda i: -i['im'].height):
        w, h = it['im'].size
        if x + w > width:
            x, y, high = 0, y + high + 4, 0
        it['at'] = (x, y)
        x, high = x + w + 4, max(high, h)
    sheet = Image.new('RGBA', (width, y + high))
    for it in items:
        sheet.paste(it['im'], it['at'])
    return sheet.crop((0, 0, max(i['at'][0] + i['im'].width for i in items), sheet.height))


def sheet_items(job):
    """All objects of one sheet, scaled for the game."""
    src, name, items = job
    raw = Image.open(os.path.join(src, name + '.jpg')).convert('RGB')
    im, out = Image.fromarray(keyed(raw, True), 'RGBA'), []
    for key, v, f in items:
        box = [f[0] * raw.width, f[1] * raw.height, f[2] * raw.width, f[3] * raw.height]
        sx, sy = (box[2] - box[0]) / (v[2] - v[0]), (box[3] - box[1]) / (v[3] - v[1])
        pic, q = cut(im, box)
        at = [v[0] + (q[0] - box[0]) / sx, v[1] + (q[1] - box[1]) / sy, v[0] + (q[2] - box[0]) / sx, v[1] + (q[3] - box[1]) / sy]
        off = [round(p - o, 1) for p, o in zip(at, v)]
        dy = 0 if key in FREE else -off[3]         # what stands on the ground keeps its foot line
        if max(map(abs, off)) > 4:
            print(f'  {name} {key}: {off} virtual px off', flush=True)
        size = [max(1, round((at[2] - at[0]) * PX)), max(1, round((at[3] - at[1]) * PX))]
        out.append({'key': key, 'im': pic.resize(size, Image.LANCZOS), 'v': [at[0], at[1] + dy, at[2] - at[0], at[3] - at[1]]})
    return name, out


def main(src):
    lay = json.load(open(os.path.join(HERE, 'layout.json')))
    groups = {}
    with Pool(4) as pool:
        for name, items in pool.map(sheet_items, [(src, n, i) for n, i in lay.items()], 1):
            for it in items:
                groups.setdefault(OWN.get(it['key']) or GROUP.get(name, GROUP.get(name[:4])), []).append(it)
    rows = []
    for g, items in groups.items():
        sheet = pack(items)
        dst = os.path.join(ROOT, 'assets', f'ink-{g}.webp')
        sheet.save(dst, 'WEBP', quality=88, method=6)
        print(g, sheet.size, os.path.getsize(dst) // 1024, 'KB')
        for i in sorted(items, key=lambda i: i['key']):
            nums = [*i['at'], *i['im'].size, *(round(n, 1) for n in i['v'])]
            shade = i['key'] not in FREE and g in ('room', 'mine', 'chest', 'prison') or i['key'] in ('camp-gear', 'camp-bench')
            rows.append(f" '{i['key']}':['{g}',{','.join(f'{n:g}' for n in nums)}{',1' if shade else ''}],\n")
    with open(os.path.join(ROOT, 'js', 'data-ink.js'), 'w', encoding='utf8', newline='\n') as f:
        f.write("/* The Hollow Estate · js/data-ink.js\n   Where each inked object lies on its sheet assets/ink-<group>.webp (x, y, w, h in px) and where it "
                "goes in its sprite\n   (x, y, w, h in virtual px); 1: it stands indoors or on bare ground and gets a shadow under its foot.\n   Written by dev/make_ink_props.py, never by hand. */\n'use strict';\n"
                "const INK_PROPS=/** @type {Record<string,any[]>} */({\n" + ''.join(rows) + '});\n')


FREE = {'gibbetcage', 'canarycage', 'wellbucket', 'wheel32', 'scarecrowcrow', 'mine-bellbody', 'bellbody', 'room-portrait', 'room-curtain',
        'room-key0', 'room-key1', 'mine-shiftbell'}
if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'out'))
