"""Turn a hero's parts sheet (separate painted body parts on white, docs/PARTS-SHEET.md) into the layers the tracer
reads (dev only).
usage:
  python dev/parts_sheet.py ref <cls> [...]        the reference for a brief: assets/h-<cls>.webp at 2x on white,
        dev/parts/<cls>-reference-white.png (attach it to dev/parts/<cls>-brief.md)
  python dev/parts_sheet.py cut <sheet.png> <cls>   cut the sheet into parts by its white gaps:
        dev/parts/<cls>/part-NN.png (transparent), dev/parts/<cls>/cut.json, .tmp/parts-<cls>-contact.png (numbered)
  python dev/parts_sheet.py fit <cls> [name ...]    place every named part on the painting: scale, turn and move it to
        where it matches assets/h-<cls>.webp best (stored as "fit" in dev/parts/<cls>-parts.json, hand-editable)
  python dev/parts_sheet.py build <cls>             draw the placed parts into figure-sized layers
        dev/parts/<cls>/layer-<name>.png, the assembled sprite, an onion skin against the painting and the joints
        measured from the leg parts (.tmp/parts-<cls>-*.png)
dev/parts/<cls>-parts.json: {"ref": "h-knight.webp", "res": 2, "draw": [names bottom first],
  "parts": {"<name>": {"id": N, "fit": {"s":, "r":, "x":, "y":}}}} (r degrees; x, y where the part's centre lands in
  figure pixels). A part {"paint": [[x, y], ...]} is cut from the painting by that polygon (figure px), in place;
  "erase": [[x, y], ...] clears that polygon (figure px) from a placed part. Write "id" by reading the contact sheet; "fit" is filled by the fit step."""
import json
import os
import sys

import cv2
import numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
TMP = os.path.join(ROOT, '.tmp')


def rd(p):
    return cv2.imread(p, cv2.IMREAD_UNCHANGED)


def background(im):
    """White (or transparent) background of a sheet: near-white pixels connected to the border, plus enclosed pure
    white pockets bigger than a chain link's eye (they are background seen through a part)."""
    h, w = im.shape[:2]
    if im.shape[2] == 4 and (im[..., 3] < 20).mean() > .2:
        return im[..., 3] < 20
    c = im[..., :3].astype(int)
    lo, hi = c.min(2), c.max(2)
    near = ((lo >= 228) & (hi - lo < 16)).astype(np.uint8)
    # flood from the border through white wider than a bevel highlight only (a thin white rim on a shield touching
    # the sheet through a break in its outline stays paint), then grow back over the antialiased edge
    wide = cv2.morphologyEx(near, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    n, lab = cv2.connectedComponents(wide, connectivity=4)
    edge = set(np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])) - {0}
    bg = np.isin(lab, list(edge))
    for _ in range(4):
        bg = (cv2.dilate(bg.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool) & near.astype(bool)) | bg
    pure = ((lo >= 244) & (hi - lo < 10)).astype(np.uint8) & ~bg
    n, lab, st, _ = cv2.connectedComponentsWithStats(pure.astype(np.uint8), connectivity=4)
    k = np.ones((7, 7), np.uint8)
    for i in range(1, n):
        if st[i][4] < 0.00005 * h * w:
            continue
        m = lab == i
        ring = cv2.dilate(m.astype(np.uint8), k).astype(bool) & ~m
        thick = cv2.distanceTransform(m.astype(np.uint8), cv2.DIST_L2, 3).max()
        # ink all round and a real opening (a ring's eye): the sheet seen through it; a highlight fades into the
        # steel or is a thin bright line between two inked edges (a rim's bevel)
        if np.median(lo[ring]) < 110 and thick >= 5:
            bg |= m
    return bg


def unwhite(im, bg):
    """RGBA part pixels: opaque inside, the antialiased rim's white taken out (alpha from how white it is, colour
    decontaminated), background transparent."""
    rgb = im[..., :3].astype(np.float32)
    fg = ~bg
    rim = fg & cv2.dilate(bg.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool)
    a = np.where(fg, 1.0, 0.0).astype(np.float32)
    white = rgb.min(2) / 255
    a[rim] = np.clip((1 - white[rim]) / .35, 0, 1)
    k = np.maximum(a, 1e-3)[..., None]
    col = np.clip((rgb - (1 - a[..., None]) * 255) / k, 0, 255)
    col = np.where(rim[..., None], col, rgb)
    return np.dstack([col, a * 255]).astype(np.uint8)


def cut(sheet, cls):
    im = rd(sheet)
    if im.shape[2] == 3:
        im = np.dstack([im, np.full(im.shape[:2], 255, np.uint8)])
    bg = background(im)
    fg = (~bg).astype(np.uint8)
    H, W = fg.shape
    n, lab, st, cen = cv2.connectedComponentsWithStats(fg, connectivity=8)
    area = st[:, 4].copy()
    area[0] = 0
    big = area >= 0.002 * fg.sum()  # parts; smaller bits join the nearest part (chain links, loose rivets)
    big[0] = False
    ids = np.nonzero(big)[0]
    dist = [cv2.distanceTransform((lab != i).astype(np.uint8), cv2.DIST_L2, 3) for i in ids]
    owner = {i: i for i in ids}
    dropped = []
    for i in range(1, n):
        if big[i] or area[i] < 3:
            continue
        m = lab == i
        d = [float(D[m].min()) for D in dist]
        j = int(np.argmin(d))
        if d[j] <= 0.03 * max(H, W):
            owner[i] = ids[j]
        else:
            dropped.append((int(area[i]), int(cen[i][0]), int(cen[i][1])))
    rgba = unwhite(im, bg)
    out = os.path.join(ROOT, 'dev', 'parts', cls)
    os.makedirs(out, exist_ok=True)
    for f in os.listdir(out):
        if f.startswith('part-'):
            os.remove(os.path.join(out, f))
    parts = []
    order = sorted(ids, key=lambda i: (st[i][1] // (H // 6), st[i][0]))  # reading order, rows of a sixth
    for k, i in enumerate(order, 1):
        m = np.isin(lab, [j for j, o in owner.items() if o == i])
        ys, xs = np.nonzero(m)
        x0, y0, x1, y1 = xs.min() - 2, ys.min() - 2, xs.max() + 3, ys.max() + 3
        x0, y0 = max(0, x0), max(0, y0)
        p = rgba[y0:y1, x0:x1].copy()
        p[..., 3][~m[y0:y1, x0:x1]] = 0
        name = 'part-%02d.png' % k
        cv2.imwrite(os.path.join(out, name), p)
        touch = cv2.dilate(m.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
        parts.append({'id': k, 'file': name, 'box': [int(x0), int(y0), int(x1 - x0), int(y1 - y0)],
                      'area': int(m.sum()), 'edge': bool(touch[0].any() or touch[-1].any() or touch[:, 0].any()
                                                          or touch[:, -1].any())})
    json.dump({'sheet': os.path.relpath(sheet, ROOT), 'size': [W, H], 'parts': parts, 'dropped': dropped},
              open(os.path.join(out, 'cut.json'), 'w'), indent=1)
    contact(cls, im, parts)
    print('cut: %d parts from %s (%dx%d)%s' % (len(parts), sheet, W, H,
                                              '; dropped specks: %s' % dropped[:6] if dropped else ''))
    for p in parts:
        print('  %2d  box %s  area %d%s' % (p['id'], p['box'], p['area'], '  TOUCHES THE SHEET EDGE (cut off?)'
                                             if p['edge'] else ''))


def contact(cls, im, parts):
    s = min(1.0, 1600 / max(im.shape[:2]))
    c = cv2.resize(np.ascontiguousarray(im[..., :3]), None, fx=s, fy=s, interpolation=cv2.INTER_AREA)
    for p in parts:
        x, y, w, h = (int(v * s) for v in p['box'])
        cv2.rectangle(c, (x, y), (x + w, y + h), (255, 0, 255), 2)
        cv2.putText(c, str(p['id']), (x + 4, y + 30), cv2.FONT_HERSHEY_SIMPLEX, 1.1, (255, 0, 255), 3)
    os.makedirs(TMP, exist_ok=True)
    cv2.imwrite(os.path.join(TMP, 'parts-%s-contact.png' % cls), c)


def spec_of(cls):
    p = os.path.join(ROOT, 'dev', 'parts', cls + '-parts.json')
    return p, json.load(open(p))


def part_img(cls, p):
    """A cut part: p["src"] ("<dir>/part-NN.png" under dev/parts, parts of several sheets can mix) or p["id"]."""
    return rd(os.path.join(ROOT, 'dev', 'parts', p['src'] if 'src' in p else '%s/part-%02d.png' % (cls, p['id'])))


def placed(img, s, r, x, y, W, H):
    """img (RGBA) scaled s, turned r degrees about its centre, centre put at x, y in a W x H canvas."""
    h, w = img.shape[:2]
    M = cv2.getRotationMatrix2D((w / 2, h / 2), -r, s)
    M[:, 2] += (x - w / 2, y - h / 2)
    return cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)


def ref_img(spec):
    """The painting at the layers' resolution (res x the figure), BGRA."""
    im = rd(os.path.join(ROOT, 'assets', spec['ref']))
    r = spec.get('res', 2)
    return cv2.resize(im, None, fx=r, fy=r, interpolation=cv2.INTER_CUBIC)


def match(ref, refa, tmpl, ta):
    """Best spot of a template on the painting: mean squared Lab difference over the template's alpha (the
    painting's background is a colour no part has, so a part hanging off the body scores badly). Returns
    (score = 1 - rms/100, x, y of the top-left)."""
    if tmpl.shape[0] >= ref.shape[0] or tmpl.shape[1] >= ref.shape[1] or ta.sum() < 50:
        return -9, 0, 0
    R = cv2.matchTemplate(ref, tmpl, cv2.TM_SQDIFF, mask=np.dstack([ta] * 3)) / (3 * float(ta.sum()))
    R = np.nan_to_num(R, nan=1e9, posinf=1e9)
    mn, _, loc, _ = cv2.minMaxLoc(R)
    return 1 - np.sqrt(max(mn, 0)) / 100, loc[0], loc[1]


def fit_one(ref, refa, img, s0, srange, rrange, q):
    """Search scale x turn x place at 1/q resolution, then refine at full; returns dict s, r, x, y (centre), score."""
    def prep(im, s, r, k):
        h, w = im.shape[:2]
        sc = s * k
        M = cv2.getRotationMatrix2D((w / 2, h / 2), -r, sc)
        c = abs(M[0, 0]), abs(M[0, 1])
        W, H = int(w * c[0] + h * c[1]) + 2, int(w * c[1] + h * c[0]) + 2
        M[:, 2] += (W / 2 - w / 2, H / 2 - h / 2)
        t = cv2.warpAffine(im, M, (W, H), flags=cv2.INTER_AREA if sc < 1 else cv2.INTER_LINEAR)
        a = (t[..., 3] > 200).astype(np.float32)
        lab = cv2.cvtColor(np.ascontiguousarray(t[..., :3]), cv2.COLOR_BGR2LAB).astype(np.float32)
        return lab, a, W, H

    def run(rf, rfa, k, ss, rs):
        best = (-99, 0, 0, 0, 0, 0, 0)
        for s in ss:
            for r in rs:
                lab, a, W, H = prep(img, s, r, k)
                sc, x, y = match(rf, rfa, lab, a)
                if sc > best[0]:
                    best = (sc, s, r, x, y, W, H)
        return best
    small = cv2.resize(ref, None, fx=1 / q, fy=1 / q, interpolation=cv2.INTER_AREA)
    smalla = cv2.resize(refa, None, fx=1 / q, fy=1 / q, interpolation=cv2.INTER_AREA)
    sc, s, r, x, y, W, H = run(small, smalla, 1 / q, np.linspace(s0 * (1 - srange), s0 * (1 + srange), 13),
                               np.arange(-rrange, rrange + .1, 3))
    cx, cy = (x + W / 2) * q, (y + H / 2) * q
    # refine at full resolution in a window about the coarse spot
    best = (sc, s, r, cx, cy)
    for s2 in np.linspace(s * .97, s * 1.03, 5):
        for r2 in np.arange(r - 2, r + 2.1, .5):
            lab, a, W2, H2 = prep(img, s2, r2, 1)
            x0, y0 = int(cx - W2 / 2 - 3 * q), int(cy - H2 / 2 - 3 * q)
            x0, y0 = max(0, x0), max(0, y0)
            win = ref[y0:y0 + H2 + 6 * q, x0:x0 + W2 + 6 * q]
            wa = refa[y0:y0 + H2 + 6 * q, x0:x0 + W2 + 6 * q]
            sc2, x, y = match(win, wa, lab, a)
            if sc2 > best[0]:
                best = (sc2, s2, r2, x0 + x + W2 / 2, y0 + y + H2 / 2)
    sc, s, r, cx, cy = best
    return {'s': round(float(s), 4), 'r': round(float(r), 2), 'x': round(float(cx), 1), 'y': round(float(cy), 1),
            'score': round(float(sc), 3)}


def fit(cls, names):
    path, spec = spec_of(cls)
    ref = ref_img(spec)
    refa = (ref[..., 3] > 110).astype(np.float32)
    refl = cv2.cvtColor(np.ascontiguousarray(ref[..., :3]), cv2.COLOR_BGR2LAB).astype(np.float32)
    refl[refa == 0] = (255, 0, 0)  # background: a colour no part has
    s0 = spec.get('scale', 1.0)
    for n, p in spec['parts'].items():
        if names and n not in names:
            continue
        img = part_img(cls, p)
        p['fit'] = fit_one(refl, refa, img, p.get('s0', s0), p.get('srange', spec.get('srange', .25)),
                           p.get('rrange', 36), 4)
        print('fit %-10s %s' % (n, p['fit']))
    json.dump(spec, open(path, 'w'), indent=1)


def axis(mask):
    """Principal axis of a mask: (centre, unit direction pointing down, half length)."""
    ys, xs = np.nonzero(mask)
    P = np.c_[xs, ys].astype(float)
    c = P.mean(0)
    w, v = np.linalg.eigh(np.cov((P - c).T))
    d = v[:, 1] if v[1, 1] >= 0 else -v[:, 1]
    t = (P - c) @ d
    return c, d, (t.max() - t.min()) / 2


def joints(L, res, side):
    """Hip, knee and ankle of a leg from its thigh, shin and foot layers (figure pixels)."""
    th, sh, ft = (L.get(side + k) for k in ('thigh', 'shin', 'foot'))
    if th is None or sh is None:
        return None
    c1, d1, l1 = axis(th[..., 3] > 128)
    c2, d2, l2 = axis(sh[..., 3] > 128)
    hip = c1 - d1 * l1 * .9
    knee = (c1 + d1 * l1 * .85 + c2 - d2 * l2 * .8) / 2
    if ft is not None:
        ys, xs = np.nonzero(ft[..., 3] > 128)
        ank = np.array([xs.mean(), ys.min() + (ys.max() - ys.min()) * .35])
        gy = ys.max()
    else:
        ank, gy = c2 + d2 * l2 * .9, None
    f = lambda v: [round(float(v[0]) / res, 1), round(float(v[1]) / res, 1)]
    return {'h': f(hip), 'k': f(knee), 'a': f(ank), 'gy': None if gy is None else round(float(gy) / res, 1)}


def rest_joints(R):
    """The rig's standing pose (pkPose(0) in js/scene-paint-rig.js): hip, knee, ankle of each leg, figure px."""
    gA = R['gy'] - R['ank']
    out = {}
    for side, off, sx in (('near', -R['hx'], R['standX'][0]), ('far', R['hx'], R['standX'][1])):
        h = np.array([R['x'] + off, R['hy']], float)
        t = np.array([h[0] + sx, gA], float)
        d = min(np.hypot(*(t - h)), (R['thigh'] + R['shin']) * .999)
        t = h + (t - h) / np.hypot(*(t - h)) * d
        base = np.arctan2(*(t - h)[::-1])
        c = np.arccos(np.clip((R['thigh'] ** 2 + d * d - R['shin'] ** 2) / (2 * R['thigh'] * d), -1, 1))
        js = [h + R['thigh'] * np.array([np.cos(base + k), np.sin(base + k)]) for k in (-c, c)]
        out[side] = {'h': h, 'k': max(js, key=lambda j: j[0]), 'a': t}
    return out


def pin_matrix(p, J, res, shape):
    """2x3 map of a part from its pins: "pin" part points, "to" figure points ([x, y] or "near.k" style joint names);
    two pins give scale and turn, one pin takes "s" and "r" (degrees, clockwise). "sx" narrows the part first."""
    to = [np.array(J[t.split('.')[0]][t.split('.')[1]] if isinstance(t, str) else t, float) * res for t in p['to']]
    sx = p.get('sx', 1.0)
    cx = shape[1] / 2
    pre = lambda q: np.array([cx + (q[0] - cx) * sx, q[1]], float)
    P = [pre(q) for q in p['pin']]
    if len(P) == 2:
        u, v = P[1] - P[0], to[1] - to[0]
        k = np.hypot(*v) / np.hypot(*u)
        r = np.arctan2(v[1], v[0]) - np.arctan2(u[1], u[0])
    else:
        k, r = p['s'], np.radians(p.get('r', 0))
    c, s_ = k * np.cos(r), k * np.sin(r)
    S = np.array([[c, -s_], [s_, c]])
    M = np.zeros((2, 3))
    M[:, :2] = S @ np.diag([sx, 1.0])
    M[:, 2] = to[0] - M[:, :2] @ np.array(p['pin'][0], float)
    return M


def tone(img, t):
    """Recolour a part: t = [r, g, b] multipliers and an optional "sat" (1 keeps the colour, 0 grey)."""
    out = img.astype(np.float32)
    if 'sat' in t:
        g = out[..., :3].mean(2, keepdims=True)
        out[..., :3] = g + (out[..., :3] - g) * t['sat']
    out[..., :3] *= np.array(t.get('mul', [1, 1, 1]), np.float32)[::-1]
    return np.clip(out, 0, 255).astype(np.uint8)


def build(cls):
    path, spec = spec_of(cls)
    ref = ref_img(spec)
    H, W = ref.shape[:2]
    res = spec.get('res', 2)
    out = os.path.join(ROOT, 'dev', 'parts', cls)
    os.makedirs(out, exist_ok=True)
    L = {}
    J = rest_joints(spec['rig']) if 'rig' in spec else {}
    for n, p in spec['parts'].items():
        if 'paint' in p:  # a part cut from the painting itself, in place: a rigid part the sheet drew in another pose
            m = np.zeros((H, W), np.uint8)
            cv2.fillPoly(m, [np.round(np.array(p['paint'], float) * res).astype(np.int32)], 255)
            L[n] = ref.copy()
            L[n][..., 3] = np.minimum(L[n][..., 3], m)
            cv2.imwrite(os.path.join(out, 'layer-%s.png' % n), L[n])
            continue
        img = part_img(cls, p)
        if p.get('nowhite'):  # cloth and lanterns have no white: white in them is the sheet between tatters or links
            c = img[..., :3].astype(int)
            w = (c.min(2) >= 200) & (c.max(2) - c.min(2) < 24)
            if isinstance(p['nowhite'], list):  # only inside [x0, y0, x1, y1] (part px): a pale cloth's torn hem
                x0, y0, x1, y1 = p['nowhite']
                box = np.zeros_like(w)
                box[y0:y1, x0:x1] = True
                w &= box
            w = cv2.dilate(w.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool) & (c.min(2) >= 150)
            img = img.copy()
            img[..., 3][w] = 0
        trim = p.get('trim', spec.get('trim', 0))
        if trim:  # a sheet saved as JPG leaves a pale hairline outside the ink: shave that many part px off the edge
            a = cv2.copyMakeBorder(img[..., 3], 1, 1, 1, 1, cv2.BORDER_CONSTANT, value=0)
            img = img.copy()
            img[..., 3] = cv2.erode(a, np.ones((3, 3), np.uint8), iterations=trim)[1:-1, 1:-1]
        if 'tone' in p:
            img = tone(img, p['tone'])
        if 'pin' in p:
            L[n] = cv2.warpAffine(img, pin_matrix(p, J, res, img.shape), (W, H), flags=cv2.INTER_AREA,
                                  borderMode=cv2.BORDER_CONSTANT, borderValue=0)
        elif p.get('fit'):
            f = p['fit']
            L[n] = placed(img, f['s'], f['r'], f['x'], f['y'], W, H)
        else:
            print('build: %s has no pins and no fit' % n)
            continue
        if 'erase' in p:  # figure-px polygon cleared from the placed part (a bit the painting hides, like an elbow)
            m = np.zeros((H, W), np.uint8)
            cv2.fillPoly(m, [np.round(np.array(p['erase'], float) * res).astype(np.int32)], 255)
            L[n][..., 3][m > 0] = 0
        cv2.imwrite(os.path.join(out, 'layer-%s.png' % n), L[n])
    comp = np.zeros((H, W, 4), np.float32)
    for n in spec.get('draw', list(L)):
        if n not in L:
            continue
        a = L[n][..., 3:].astype(np.float32) / 255
        comp[..., :3] = comp[..., :3] * (1 - a) + L[n][..., :3] * a
        comp[..., 3:] = comp[..., 3:] * (1 - a) + a * 255
    comp = comp.astype(np.uint8)
    cv2.imwrite(os.path.join(out, 'assembled.png'), comp)
    white = lambda im: (im[..., :3] * (im[..., 3:] / 255) + 255 * (1 - im[..., 3:] / 255)).astype(np.uint8)
    onion = cv2.addWeighted(white(ref), .5, white(comp), .5, 0)
    side = np.hstack([white(ref), white(comp), onion])
    cv2.imwrite(os.path.join(TMP, 'parts-%s-assembled.png' % cls), cv2.resize(side, None, fx=.5, fy=.5,
                                                                             interpolation=cv2.INTER_AREA))
    J = {s: joints(L, res, s) for s in ('near_', 'far_')}
    print('build: %d layers %dx%d (x%d) -> dev/parts/%s/; side by side .tmp/parts-%s-assembled.png' % (
        len(L), W, H, res, cls, cls))
    print('joints (figure px): %s' % json.dumps(J))


def ref(classes):
    """assets/h-<cls>.webp scaled 2x (Lanczos) and flattened on white: the picture Muse sees beside the brief."""
    for cls in classes:
        im = rd(os.path.join(ROOT, 'assets', 'h-%s.webp' % cls))
        im = cv2.resize(im, (im.shape[1] * 2, im.shape[0] * 2), interpolation=cv2.INTER_LANCZOS4)
        a = np.clip(im[:, :, 3:4].astype(np.float32) / 255, 0, 1)
        out = im[:, :, :3].astype(np.float32) * a + 255 * (1 - a)
        dst = os.path.join(ROOT, 'dev', 'parts', '%s-reference-white.png' % cls)
        cv2.imwrite(dst, np.clip(out, 0, 255).astype(np.uint8))
        print(dst, out.shape[1], 'x', out.shape[0])


def main():
    a = sys.argv[1:]
    if not a:
        print(__doc__)
        return
    if a[0] == 'cut':
        cut(a[1], a[2])
    elif a[0] == 'fit':
        fit(a[1], a[2:])
    elif a[0] == 'ref':
        ref(a[1:])
    elif a[0] == 'build':
        build(a[1])


if __name__ == '__main__':
    main()
