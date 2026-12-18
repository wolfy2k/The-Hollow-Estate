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
        if 'copy' in p or 'under' in p:  # built from other parts' pixels in build
            masks.append(np.zeros((h, w), bool))
            continue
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


def sim(a0, b0, a1, b1):
    """2x3 map (rotation, scale, move) carrying segment a0->b0 onto a1->b1."""
    a0, b0, a1, b1 = (np.array(v, float) for v in (a0, b0, a1, b1))
    u, v = b0 - a0, b1 - a1
    k = np.hypot(*v) / max(1e-6, np.hypot(*u))
    r = np.arctan2(v[1], v[0]) - np.arctan2(u[1], u[0])
    c, s = k * np.cos(r), k * np.sin(r)
    M = np.array([[c, -s, 0], [s, c, 0]], float)
    M[:, 2] = a1 - M[:, :2] @ a0
    return M


def warp_leg(img, mask, src, dst):
    """A leg (image + mask) moved bone by bone from joints src {h,k,a} onto joints dst: the thigh band above the knee,
    the shin down to the ankle, the foot below it."""
    h, w = mask.shape
    ys = np.arange(h)[:, None].repeat(w, 1)
    out, om = np.zeros_like(img), np.zeros((h, w), bool)
    foot = lambda j: [j['a'][0] + 40, j['a'][1]]
    bands = [(sim(src['h'], src['k'], dst['h'], dst['k']), ys < dst['k'][1]),
             (sim(src['k'], src['a'], dst['k'], dst['a']), (ys >= dst['k'][1]) & (ys < dst['a'][1] - 4)),
             (sim(src['a'], foot(src), dst['a'], foot(dst)), ys >= dst['a'][1] - 4)]
    for M, band in bands:
        wi = cv2.warpAffine(img, M, (w, h), flags=cv2.INTER_LINEAR)
        wm = cv2.warpAffine(mask.astype(np.uint8), M, (w, h), flags=cv2.INTER_NEAREST).astype(bool)
        out[band] = wi[band]
        om |= wm & band
    return out, om


def extend(img, own, hidden, d=(0, 1), reach=90, mirror=False):
    """Fill hidden pixels with the first own pixel found in direction d (0,1: straight below, a plate continued up
    under a cover; -1,0: to the left, a cape continued in under the body)."""
    out = img.copy()
    got = np.zeros_like(own)
    h, w = own.shape
    for y, x in zip(*np.nonzero(hidden)):
        for i in range(1, reach):
            yy, xx = y + d[1] * i, x + d[0] * i
            if not (0 <= yy < h and 0 <= xx < w):
                break
            if own[yy, xx]:
                my, mx = y + d[1] * 2 * i, x + d[0] * 2 * i  # mirror: the shading continues across the edge
                if mirror and 0 <= my < h and 0 <= mx < w and own[my, mx]:
                    yy, xx = my, mx
                out[y, x] = img[yy, xx]
                got[y, x] = True
                break
    return out, got


def underpaint(im, own, above, p, done):
    """The part's own painting with its hidden area (under parts drawn over it) filled, so a limb that moves out from
    under a tabard or a sword is whole: from a template part warped onto this one's joints (p['template']), else by
    continuing its own paint upward, then inpainting what is left. Returns (image, part mask incl. the hidden)."""
    out = im.copy()
    have = own.copy()
    hidden = poly_mask(own.shape, p.get('fill', [])) & above  # only what parts drawn over it cover: the rest pose holds
    t = p.get('template')
    if t:
        timg, tm = warp_leg(done[t['from']][0], done[t['from']][1], t['src'], t['dst'])
        if t.get('noblue'):  # cloth of another part seen between the template's plates: shadow instead
            b, g, r = (timg[..., i].astype(int) for i in range(3))
            blue = tm & (b > r + 18) & (b >= g)
            timg[..., :3][blue] = (timg[..., :3][blue] * .35).astype(np.uint8)
        tone = np.array(t.get('tone', [1, 1, 1]), float)[::-1]
        if t.get('replace'):  # the whole limb is the template: its main body only, never stray strips around it
            n, lab, st, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(tm.astype(np.uint8), cv2.MORPH_OPEN,
                                                                               np.ones((5, 5), np.uint8)))
            take = lab == (1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))) if n > 1 else tm
            own = np.zeros_like(own)  # none of the painted limb's own scraps: they would fly loose
            have = take.copy()
        else:
            take = tm & ~own & above
        out[..., :3][take] = np.clip(timg[..., :3][take] * tone, 0, 255).astype(np.uint8)
        have |= take
        hidden = hidden & ~have
    if hidden.any():
        ext, got = extend(out, have, hidden, p.get('ext', (0, 1)), mirror=p.get('mirror', False))
        out[got] = ext[got]
        if p.get('shade'):  # invented paint under a cover sits in its shadow, darker the further from painted paint
            dist = cv2.distanceTransform((~have).astype(np.uint8), cv2.DIST_L2, 5)
            k = np.clip(1 - dist / p.get('fade', 40), 0, 1) * (1 - p['shade']) + p['shade'] * .45
            out[..., :3][got] = (out[..., :3][got] * k[got][:, None]).astype(np.uint8)
        have |= got
        rest = hidden & ~got
        if rest.any():
            src = out[..., :3].copy()
            src[~have] = 0
            out[..., :3] = np.where(rest[..., None], cv2.inpaint(src, (~have).astype(np.uint8), 9, cv2.INPAINT_TELEA),
                                    out[..., :3])
            have |= rest
    out[..., 3] = np.where(have, 255, out[..., 3])
    return out, have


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
        if 'under' in p:  # a dark silhouette of those parts beneath everything: a gap opened by motion shows shadow
            u = np.zeros_like(mask)
            for q in p['under']:
                u |= masks[names.index(q)]
            u = cv2.erode(u.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool)
            for q in p.get('under_top', []):  # upper legs too, down to under_y: shadow between the thighs
                m = masks[names.index(q)].copy()
                m[p.get('under_y', 500):] = False
                u |= m
            if 'under_fill' in p:  # and the crotch between them
                u |= poly_mask(u.shape, p['under_fill']) & ~np.zeros_like(u)
            parts[p['name']] = [[p.get('color', '#121316')], [[0, trace(u, 1.5, 3)]]]
            continue
        if 'copy' in p:
            mask = masks[names.index(p['copy'])]
        z = draw.index(p['name'])
        below = np.zeros_like(mask)  # parts drawn under this one: the only ones its cut may reach into
        above = np.zeros_like(mask)
        for q, m in zip(spec['parts'], masks):
            if draw.index(q['name']) < z:
                below |= m
            elif draw.index(q['name']) > z:
                above |= m
        img, own = underpaint(im, mask, above, p, done)
        done[p['name']] = (img, mask)  # a template is the painted part only, never its invented paint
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
