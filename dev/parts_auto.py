"""Helpers that take the hand work out of placing a parts sheet on its painting (dev only, docs/FIGURES.md).
usage:
  python dev/parts_auto.py grid <cls> [cutdir] [--crop x0,y0,x1,y1] [--k K]
        the painting with a 25 px grid in figure px (.tmp/parts-<cls>-grid-paint.jpg; --crop zooms a region, K = zoom)
        and every cut part with a 50 px grid in its own px (.tmp/parts-<cls>-grid-parts-N.jpg): read pins off these
  python dev/parts_auto.py measure <cls>
        the rig's ground, ankles and a first guess of hips and leg lengths from the painting's outline; prints a "rig"
        for dev/parts/<cls>-parts.json (hips hide under clothes: hy and the leg lengths are guesses, check them)
  python dev/parts_auto.py legs <cls> [--force]
        pins every leg part (to: near.h/near.k thigh, near.k/near.a shin, near.a foot) from its own shape: thighs and
        shins by their long axis (a thigh reaches past the knee by "over", default 0.08 of its length), a foot at the
        top of its shoe and scaled to the shoe's length on the painting (near = the left foot); only parts without
        pins unless --force
  python dev/parts_auto.py pins <cls> [name ...] [--write]
        places the visible rigid parts (head, torso, coat, arms) by matching SIFT features between the part and the
        painting (a similarity: move, scale, turn); prints two pins per part, the inliers, and how far it lands from
        the pins already in the file; --write stores them (parts without pins only, or the names given)"""
import json
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from parts_sheet import ROOT, TMP, axis, part_img, pin_matrix, ref_img, rest_joints, spec_of  # noqa: E402


def save_spec(path, spec):
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(spec, f, indent=1)
        f.write('\n')


def gridded(im, k, step, x0=0, y0=0):
    """RGBA PIL image on white, scaled k, with grid lines every step px (red every 100) labelled in source px."""
    bg = Image.new('RGBA', im.size, (255, 255, 255, 255))
    bg.alpha_composite(im)
    out = bg.resize((max(1, int(im.width * k)), max(1, int(im.height * k)))).convert('RGB')
    d = ImageDraw.Draw(out)
    for v in range((x0 // step) * step, x0 + im.width + 1, step):
        X, c = (v - x0) * k, (255, 0, 0) if v % 100 == 0 else (0, 160, 255)
        if X >= 0:
            d.line([(X, 0), (X, out.height)], fill=c)
            d.text((X + 2, 2), str(v), fill=c)
    for v in range((y0 // step) * step, y0 + im.height + 1, step):
        Y, c = (v - y0) * k, (255, 0, 0) if v % 100 == 0 else (0, 160, 255)
        if Y >= 0:
            d.line([(0, Y), (out.width, Y)], fill=c)
            d.text((2, Y + 2), str(v), fill=c)
    return out


def grid(cls, a):
    cut = next((x for x in a if not x.startswith('--') and not x[0].isdigit()), cls + '-s1')
    opt = lambda k, d: a[a.index(k) + 1] if k in a else d
    paint = Image.open(os.path.join(ROOT, 'assets', 'h-%s.webp' % cls)).convert('RGBA')
    x0 = y0 = 0
    if '--crop' in a:
        x0, y0, x1, y1 = (int(v) for v in opt('--crop', '').split(','))
        paint = paint.crop((x0, y0, x1, y1))
    k = float(opt('--k', 1.6 if '--crop' not in a else 3))
    os.makedirs(TMP, exist_ok=True)
    dst = os.path.join(TMP, 'parts-%s-grid-paint.jpg' % cls)
    gridded(paint, k, 25, x0, y0).save(dst, quality=85)
    print('grid: %s' % os.path.relpath(dst, ROOT))
    d = os.path.join(ROOT, 'dev', 'parts', cut)
    files = sorted(f for f in os.listdir(d) if f.startswith('part-'))
    tiles = []
    for f in files:
        t = gridded(Image.open(os.path.join(d, f)).convert('RGBA'), .9, 50)
        ImageDraw.Draw(t).text((t.width - 34, t.height - 14), '#' + f[5:7], fill=(255, 0, 255))
        tiles.append(t)
    rows, row, w = [], [], 0
    for t in tiles:  # rows of at most ~1800 px
        if row and w + t.width > 1800:
            rows.append(row)
            row, w = [], 0
        row.append(t)
        w += t.width + 10
    rows.append(row)
    for i, r in enumerate(rows, 1):
        s = Image.new('RGB', (sum(t.width + 10 for t in r), max(t.height for t in r)), 'white')
        x = 0
        for t in r:
            s.paste(t, (x, 0))
            x += t.width + 10
        dst = os.path.join(TMP, 'parts-%s-grid-parts-%d.jpg' % (cls, i))
        s.save(dst, quality=85)
        print('grid: %s' % os.path.relpath(dst, ROOT))


def feet(alpha):
    """Ground row and the two feet (x ranges) of a painting's alpha: the lowest band split at its emptiest column."""
    H = alpha.shape[0]
    rows = np.nonzero((alpha > 128).sum(1) > 2)[0]
    gy = int(rows.max())
    band = (alpha[gy - int(.06 * H):gy + 1] > 128).sum(0).astype(float)
    xs = np.nonzero(band)[0]
    lo, hi = xs.min(), xs.max()
    mid = band[lo:hi + 1]
    a, b = int(.25 * len(mid)), int(.75 * len(mid))
    cut = lo + a + int(np.argmin(np.convolve(mid, np.ones(5) / 5, 'same')[a:b]))
    return gy, (int(lo), cut), (cut, int(hi))


def measure(cls):
    _, spec = spec_of(cls)
    im = cv2.imread(os.path.join(ROOT, 'assets', spec.get('ref', 'h-%s.webp' % cls)), cv2.IMREAD_UNCHANGED)
    H = im.shape[0]
    gy, f1, f2 = feet(im[..., 3])
    ank = round(.053 * H)
    ax = [round(f[0] + .42 * (f[1] - f[0])) for f in (f1, f2)]  # the ankle sits a little behind the shoe's middle
    hy = round(gy - .5 * H)
    L = gy - ank - hy
    x = round(sum(ax) / 2)
    hx = max(20, round(abs(ax[1] - ax[0]) / 2))
    rig = {'x': x, 'gy': gy, 'hy': hy, 'hx': hx, 'thigh': round(.53 * L), 'shin': L - round(.53 * L) + 2,
           'ank': ank, 'standX': [ax[0] - (x - hx), ax[1] - (x + hx)]}
    print('feet (figure px): near %s, far %s; ground %d' % (f1, f2, gy))
    print('"rig": %s' % json.dumps(rig))
    print('measured: gy, ank (5 %% of the height), ankles; guessed: hy (half the height), thigh/shin 53/47')
    if 'rig' in spec:
        print('in the file: %s' % json.dumps(spec['rig']))


def leg_kind(p):
    to = p.get('to') or []
    if len(to) == 1 and isinstance(to[0], str):
        return 'foot'
    if len(to) == 2 and all(isinstance(t, str) for t in to):
        return 'thigh' if to[0].endswith('.h') else 'shin'
    return None


def legs(cls, force):
    path, spec = spec_of(cls)
    res = spec.get('res', 2)
    paint = cv2.imread(os.path.join(ROOT, 'assets', spec['ref']), cv2.IMREAD_UNCHANGED)
    gy, *shoes = feet(paint[..., 3])
    ank = {}
    for kind in ('thigh', 'shin', 'foot'):
        for n, p in spec['parts'].items():
            if leg_kind(p) != kind or ('pin' in p and not force):
                continue
            img = part_img(cls, p)
            a = img[..., 3] > 128
            if kind == 'foot':
                ys, xs = np.nonzero(a)
                top = ys.min() + .25 * (ys.max() - ys.min())
                px = float(xs[ys <= top].mean())
                p['pin'] = [[round(px), round(ys.min() + .2 * (ys.max() - ys.min()))]]
                side = p['to'][0].split('.')[0]
                f = shoes[0 if side == 'near' else 1]  # the shoe's length on the painting (sheets mix scales)
                p['s'] = round((f[1] - f[0]) * res / float(xs.max() - xs.min()), 3)
                p.setdefault('r', 0)
                # where this shoe's pin puts the ankle so the shoe covers the painting's: rig standX and ank
                ax = f[0] + (px - xs.min()) / (xs.max() - xs.min()) * (f[1] - f[0])
                ank[side] = (round(float(ax)), round(float((ys.max() - p['pin'][0][1]) * p['s'] / res)))
            else:
                c, d, l = axis(a)
                over = p.get('over', .08 if kind == 'thigh' else 0)
                top, bot = c - d * l * .98, c + d * l * (.98 - 2 * over)
                p['pin'] = [[round(float(top[0])), round(float(top[1]))], [round(float(bot[0])), round(float(bot[1]))]]
            print('legs %-8s %-5s pin %s%s' % (n, kind, p['pin'], ' s %.3f' % p['s'] if kind == 'foot' else ''))
    if len(ank) == 2 and 'rig' in spec:
        R = spec['rig']
        sx = [ank['near'][0] - (R['x'] - R['hx']), ank['far'][0] - (R['x'] + R['hx'])]
        print('rig to match the painting\'s shoes: "gy": %d, "ank": %d, "standX": %s (file: %d, %d, %s)' % (
            gy, max(ank['near'][1], ank['far'][1]), sx, R['gy'], R['ank'], R['standX']))
    save_spec(path, spec)


def gray(img, a):
    g = cv2.cvtColor(np.ascontiguousarray(img[..., :3]), cv2.COLOR_BGR2GRAY)
    return g, (a > 128).astype(np.uint8) * 255


def sift_place(ref, img, sift):
    """Similarity part -> painting (2x3, painting at layer px) from SIFT matches, and the inlier count."""
    g1, m1 = gray(img, img[..., 3])
    g2, m2 = gray(ref, ref[..., 3])
    k1, d1 = sift.detectAndCompute(g1, m1)
    k2, d2 = sift.detectAndCompute(g2, m2)
    if d1 is None or d2 is None or len(k1) < 4:
        return None, 0
    good = []
    for m in cv2.BFMatcher().knnMatch(d1, d2, k=2):
        if len(m) == 2 and m[0].distance < .78 * m[1].distance:
            good.append(m[0])
    if len(good) < 4:
        return None, len(good)
    P = np.float32([k1[m.queryIdx].pt for m in good])
    Q = np.float32([k2[m.trainIdx].pt for m in good])
    M, inl = cv2.estimateAffinePartial2D(P, Q, method=cv2.RANSAC, ransacReprojThreshold=6, maxIters=5000)
    return M, int(inl.sum()) if inl is not None else 0


def pins(cls, names, write):
    path, spec = spec_of(cls)
    ref = ref_img(spec)
    res = spec.get('res', 2)
    J = rest_joints(spec['rig']) if 'rig' in spec else {}
    sift = cv2.SIFT_create()
    for n, p in spec['parts'].items():
        if (names and n not in names) or 'paint' in p or leg_kind(p) or 'src' not in p and 'id' not in p:
            continue
        img = part_img(cls, p)
        M, inl = sift_place(ref, img, sift)
        if M is None or inl < 8 or not .05 < np.hypot(*M[:, 0]) / res < 3:  # too few, or collapsed onto one spot
            print('pins %-8s no reliable match (%d inliers): pin it from the grid' % (n, inl))
            continue
        ys, xs = np.nonzero(img[..., 3] > 128)
        cx = float(xs.mean())
        P = [[round(cx), int(ys.min() + 5)], [round(cx), int(ys.max() - 5)]]
        to = [[round(float(v), 1) for v in (M @ [x, y, 1]) / res] for x, y in P]
        k, r = np.hypot(*M[:, 0]) / res, np.degrees(np.arctan2(M[1, 0], M[0, 0]))
        diff = ''
        if 'pin' in p:  # how far the match lands from the hand pins, at the part's corners (figure px)
            H0 = pin_matrix(p, J, res, img.shape)
            h, w = img.shape[:2]
            C = np.array([[0, 0, 1], [w, 0, 1], [0, h, 1], [w, h, 1]], float).T
            diff = '  vs file: %.1f px' % (np.abs((H0 @ C) - (M @ C)).max() / res)
        print('pins %-8s %3d inliers  scale %.3f  turn %+.1f  pin %s to %s%s' % (n, inl, k, r, P, to, diff))
        if write and ('pin' not in p or names):
            p.pop('fit', None)
            p.pop('s', None)
            p.pop('r', None)
            p['pin'], p['to'] = P, to
    if write:
        save_spec(path, spec)


def main():
    a = sys.argv[1:]
    if len(a) < 2:
        print(__doc__)
        return
    cmd, cls, rest = a[0], a[1], a[2:]
    if cmd == 'grid':
        grid(cls, rest)
    elif cmd == 'measure':
        measure(cls)
    elif cmd == 'legs':
        legs(cls, '--force' in rest)
    elif cmd == 'pins':
        pins(cls, [x for x in rest if not x.startswith('--')], '--write' in rest)
    else:
        print(__doc__)


if __name__ == '__main__':
    main()
