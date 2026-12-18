"""Trace a painted figure (assets/<src>.webp) into runtime vector art: assets/fig/<name>.js (see docs/FIGURES.md).
usage: python dev/trace_figure.py [name ...]      (no name: every figure in dev/figures.json)
needs: pip install numpy scipy pillow opencv-python-headless

The painting is posterised into K colours (k-means in Lab, chroma weighted) ordered dark to light. Every pixel goes to
one part (the first polygon of dev/figures.json that holds it; the rest to the last part). Each part becomes nested
colour layers: layer i is every pixel of the part whose colour rank is >= i, so drawing the layers in order paints each
pixel its own colour and two neighbouring colours never leave a gap. Layer outlines are traced (OpenCV contours,
Douglas-Peucker) and written as zigzag base-64 varints: one string per layer, sub-paths separated by spaces, the first
point absolute and the rest as deltas. The runtime (pkFig* in js/scene-paint.js) decodes and fills them with even-odd
smooth curves, moving each part with the walk rig."""
import json
import os
import sys

import cv2
import numpy as np
from scipy.cluster.vq import kmeans2

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'


def enc(v):
    v = (v << 1) if v >= 0 else ((-v << 1) - 1)
    out = ''
    while v >= 32:
        out += ALPHA[32 + (v & 31)]
        v >>= 5
    return out + ALPHA[v]


def palette(im, opaque, k, cw):
    """k-means colours of the opaque pixels: (rank per pixel, hex colours dark to light)."""
    lab = cv2.cvtColor(np.ascontiguousarray(im[..., :3]), cv2.COLOR_BGR2LAB).astype(np.float32)
    lab[..., 1:] = (lab[..., 1:] - 128) * cw + 128
    cent, lbl = kmeans2(lab[opaque], k, minit='++', seed=1, iter=25)
    order = np.argsort(cent[:, 0])
    rank = np.empty(k, int)
    rank[order] = np.arange(k)
    idx = np.full(opaque.shape, -1, int)
    idx[opaque] = rank[lbl]
    rgb = np.array([im[..., 2::-1][opaque][lbl == order[r]].mean(0) if (lbl == order[r]).any() else cent[order[r]] * 0
                    for r in range(k)]).round().astype(int)  # each colour is its pixels' true mean (keeps the tints)
    return idx, ['#%02x%02x%02x' % tuple(c) for c in rgb]


def part_masks(spec, opaque):
    """One boolean mask per part: first polygon wins, the last part takes the rest; each grown by spec grow px."""
    h, w = opaque.shape
    taken = np.zeros((h, w), bool)
    masks = []
    for p in spec['parts']:
        if 'poly' in p or 'polys' in p:
            m = poly_mask((h, w), p.get('polys', [p.get('poly')])) & opaque & ~taken
        else:
            m = opaque & ~taken
        taken |= m
        masks.append(m)
    return masks


def grown(mask, opaque, r):
    """A part mask grown by r px into its neighbours (never past the painting's silhouette)."""
    return cv2.dilate(mask.astype(np.uint8), np.ones((2 * r + 1, 2 * r + 1), np.uint8)).astype(bool) & opaque


def trace(mask, eps, blur, sub=2):
    """Encoded outline string of a mask ('' when empty), traced at sub-pixel precision: the mask is upscaled sub x
    with linear filtering and cut at half, so edges are smooth and unbiased (coordinates are stored x sub)."""
    m = mask.astype(np.uint8) * 255
    if blur > 1:
        m = cv2.medianBlur(m, blur)
    m = cv2.resize(m, None, fx=sub, fy=sub, interpolation=cv2.INTER_LINEAR)
    m = (m > 127).astype(np.uint8)
    cs, _ = cv2.findContours(m, cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE)
    subs = []
    for c in cs:
        if abs(cv2.contourArea(c)) < 1.5 * sub * sub:
            continue
        p = cv2.approxPolyDP(c, eps * sub, True).reshape(-1, 2)
        if len(p) < 3:
            continue
        s, px, py = '', 0, 0
        for x, y in p.tolist():
            s += enc(x - px) + enc(y - py)
            px, py = x, y
        subs.append(s)
    return ' '.join(subs)


def poly_mask(shape, polys):
    m = np.zeros(shape, np.uint8)
    for q in polys:
        cv2.fillPoly(m, [np.array(q, np.int32)], 1)
    return m.astype(bool)


def build_layers(name, spec):
    """A figure from a parts sheet: every part is its own complete layer (dev/parts_sheet.py build writes
    dev/<layers>/layer-<part>.png at res x the figure), so nothing is cut or invented: each layer is posterised and
    traced on its own, at the layers' resolution."""
    res = spec.get('res', 2)
    d = os.path.join(ROOT, 'dev', spec['layers'])
    parts, npts = {}, 0
    h, w = cv2.imread(os.path.join(d, 'layer-%s.png' % next(n for n in spec['draw'] if n not in spec.get('solid', {}))),
                      cv2.IMREAD_UNCHANGED).shape[:2]
    for n in spec['draw']:
        if n in spec.get('solid', {}):  # a flat shadow (e.g. the crevice behind a shield), figure-pixel polygon
            q = spec['solid'][n]
            m = poly_mask((h, w), [np.array(q['poly'], float) * res])
            parts[n] = [[q['color']], [[0, trace(m, spec.get('eps', 1.0), 1)]]]
            continue
        im = cv2.imread(os.path.join(d, 'layer-%s.png' % n), cv2.IMREAD_UNCHANGED)
        h, w = im.shape[:2]
        own = im[..., 3] > 110
        k = spec.get('k_part', {}).get(n, spec.get('k', 40))
        idx, pal = palette(im, own, k, spec.get('chroma', 1.4))
        layers = []
        for i in range(k):
            s = trace(own & (idx >= i), spec.get('eps', 1.0), spec.get('blur', 1))
            if s:
                layers.append([i, s])
                npts += len(s) // 2
        parts[n] = [pal, layers]
    write(name, spec, {'w': w // res, 'h': h // res, 'sub': 2 * res, 'draw': spec['draw'], 'parts': parts}, npts,
          'dev/%s' % spec['layers'])


def write(name, spec, data, npts, src):
    out = os.path.join(ROOT, 'assets', 'fig', name + '.js')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    body = json.dumps(data, separators=(',', ':'))
    with open(out, 'w', newline='\n') as f:
        f.write(f'/* generated by dev/trace_figure.py from {src}: do not edit by hand */\n')
        f.write(f'(window.FIG=window.FIG||{{}})[{json.dumps(name)}]={body};\n')
    print(f'{name:10s} {data["w"]}x{data["h"]}  ~{npts} points  {os.path.getsize(out) // 1024} KB  -> assets/fig/{name}.js')


def build(name, spec):
    if 'layers' in spec:
        return build_layers(name, spec)
    im = cv2.imread(os.path.join(ROOT, 'assets', spec['src']), cv2.IMREAD_UNCHANGED)
    h, w = im.shape[:2]
    opaque = im[..., 3] > 110
    masks = part_masks(spec, opaque)
    names = [p['name'] for p in spec['parts']]
    draw = spec.get('draw', names[::-1])  # draw order, first = bottom
    parts, npts, done = {}, 0, {}
    for p, mask in zip(spec['parts'], masks):
        z = draw.index(p['name'])
        below = np.zeros_like(mask)  # parts drawn under this one: the only ones its cut may reach into
        for q, m in zip(spec['parts'], masks):
            if draw.index(q['name']) < z:
                below |= m
        img, own = im.copy(), mask
        img[..., 3][own] = 255
        k = p.get('k', spec.get('k', 40))  # every part has its own palette, so a small warm lantern keeps its oranges
        rmax = p.get('reach', 3)
        reach = [grown(own, own | below, r) for r in range(1, rmax + 1)]
        idx, pal = palette(img, reach[-1], k, spec.get('chroma', 1.4))
        layers = []
        for i in range(k):
            # lighter layers reach further past the part's cut (1 -> rmax px) into the parts beneath, so where parts meet
            # every pixel's own colour is the outermost one and the cut blends into the same paint, never a dark seam
            s = trace(reach[round(i * (rmax - 1) / max(1, k - 1))] & (idx >= i), spec.get('eps', 1.0), spec.get('blur', 1))
            if s:
                layers.append([i, s])
                npts += len(s) // 2
        parts[p['name']] = [pal, layers]
    write(name, spec, {'w': w, 'h': h, 'sub': 2, 'draw': draw, 'parts': parts}, npts, 'assets/' + spec['src'])


def main():
    specs = json.load(open(os.path.join(ROOT, 'dev', 'figures.json')))
    names = [a for a in sys.argv[1:] if not a.startswith('-')] or list(specs)
    for n in names:
        build(n, specs[n])


if __name__ == '__main__':
    main()
