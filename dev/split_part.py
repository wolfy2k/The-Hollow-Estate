"""Split a traced part that was painted as one piece (a weapon with the forearms that hold it) so the rig can bend the arms.
usage: python dev/split_part.py [name ...]     (no name: every dev/parts/<name>-split.json)
needs: pip install shapely

Works on assets/fig/<name>.js in place, after dev/trace_figure.py has written it (tracing again undoes the split: run this again).
The spec, in figure pixels: "part": the piece to cut; "cut": {new part: polygon of what goes to it}, the rest stays;
"drop": polygons of the piece that are thrown away (painted ragged; a fill replaces them);
"fill": [{"from": polygon, "by": [[dx, dy], ...]}]: clean stretches of the piece copied to where the hands hid it;
"trim": {part: polygon}: a part cut down to the polygon (a stump under a joint), the new edge inked like the painted ones;
"copy": {new part: {"of": part, "keep": polygon, "tone": brightness}}: a part made out of another one (a far sleeve), inked too;
"draw": the new drawing order."""
import glob
import json
import os
import re
import sys

from shapely import affinity
from shapely.geometry import Polygon
from shapely.ops import unary_union

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'


def enc(v):
    v = (v << 1) if v >= 0 else ((-v << 1) - 1)
    out = ''
    while v >= 32:
        out += ALPHA[32 + (v & 31)]
        v >>= 5
    return out + ALPHA[v]


def decode(s):
    """One layer string -> list of rings of integer points (figure pixels x sub)."""
    rings = []
    for sub in s.split(' '):
        nums, v, sh = [], 0, 0
        for ch in sub:
            c = ALPHA.index(ch)
            if c >= 32:
                v |= (c - 32) << sh
                sh += 5
                continue
            v |= c << sh
            nums.append(-((v + 1) >> 1) if v & 1 else v >> 1)
            v = sh = 0
        x = y = 0
        ring = []
        for i in range(0, len(nums) - 1, 2):
            x += nums[i]
            y += nums[i + 1]
            ring.append((x, y))
        rings.append(ring)
    return rings


def region(rings):
    """The area a layer covers: rings turning one way fill, the other way they are holes."""
    ps = [(Polygon(r), r) for r in rings if len(r) > 2]
    ps.sort(key=lambda p: -p[0].area)
    sign = lambda r: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, r[1:] + r[:1])) > 0
    out = Polygon()
    for p, r in ps:
        p = p.buffer(0)
        out = out.union(p) if sign(r) == sign(ps[0][1]) else out.difference(p)
    return out


def encode(area):
    """Area -> layer string (outer rings one way, holes the other), '' when nothing is left of it."""
    subs = []
    for g in getattr(area, 'geoms', [area]):
        if g.geom_type != 'Polygon' or g.area < 6:
            continue
        for k, r in enumerate([g.exterior, *g.interiors]):
            pts = [(round(x), round(y)) for x, y in list(r.simplify(.6).coords)[:-1]]
            if len(pts) < 3:
                continue
            ccw = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pts, pts[1:] + pts[:1])) > 0
            if ccw != (k == 0):
                pts.reverse()
            x = y = 0
            s = ''
            for a, b in pts:
                s += enc(a - x) + enc(b - y)
                x, y = a, b
            subs.append(s)
    return ' '.join(subs)


def keep(layers, pal, p, k):
    """Layers cut down to the area p, with a dark line along the cut."""
    ls = [(c, region(decode(s)).intersection(p)) for c, s in layers]
    ink = min(range(len(pal)), key=lambda i: sum(int(pal[i][j:j + 2], 16) for j in (1, 3, 5)))
    return ls + [(ink, unary_union([a for _, a in ls]).intersection(p.exterior.buffer(2 * k)))]


def split(name):
    path = os.path.join(ROOT, 'assets', 'fig', name + '.js')
    src = open(path, encoding='utf-8').read()
    m = re.match(r'(?s)(.*?\["%s"\]=)(\{.*\})(;?\s*)$' % name, src)
    fig = json.loads(m.group(2))
    spec = json.load(open(os.path.join(ROOT, 'dev', 'parts', name + '-split.json'), encoding='utf-8'))
    if any(n in fig['parts'] for n in spec['cut']):
        print(name, 'is split already')
        return
    k = fig.get('sub', 1)
    poly = lambda pts: Polygon([(x * k, y * k) for x, y in pts]).buffer(0)
    pal, layers = fig['parts'][spec['part']]
    layers = [(c, region(decode(s))) for c, s in layers]
    put = lambda n, pal, ls: fig['parts'].__setitem__(n, [pal, [[c, s] for c, s in ((c, encode(a)) for c, a in ls) if s]])
    cuts = {n: poly(p) for n, p in spec['cut'].items()}
    for n, p in cuts.items():
        put(n, pal, [(c, a.intersection(p)) for c, a in layers])
    gone = unary_union([*cuts.values(), *map(poly, spec.get('drop', []))])
    fills = [(poly(f['from']), f['by']) for f in spec.get('fill', [])]
    put(spec['part'], pal, [(c, unary_union([a.difference(gone)] + [
        affinity.translate(a.difference(gone).intersection(p), dx * k, dy * k) for p, by in fills for dx, dy in by])) for c, a in layers])
    for n, p in spec.get('trim', {}).items():
        put(n, fig['parts'][n][0], keep(fig['parts'][n][1], fig['parts'][n][0], poly(p), k))
    for n, c in spec.get('copy', {}).items():
        cp, cl = fig['parts'][c['of']]
        tone = ['#' + ''.join('%02x' % round(int(h[i:i + 2], 16) * c['tone']) for i in (1, 3, 5)) for h in cp]
        put(n, tone, keep(cl, cp, poly(c['keep']), k))
    fig['draw'] = spec['draw']
    open(path, 'w', encoding='utf-8', newline='\n').write(m.group(1) + json.dumps(fig, separators=(',', ':')) + m.group(3))
    print(name, 'split:', ', '.join([*cuts, *spec.get('copy', {})]))


for f in sys.argv[1:] or [os.path.basename(p)[:-11] for p in sorted(glob.glob(os.path.join(ROOT, 'dev', 'parts', '*-split.json')))]:
    split(f)
