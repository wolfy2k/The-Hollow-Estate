"""Find the warm lit windows of a house picture and print a VWIN entry (js/village-art.js).
Usage: python tools/winfind.py assets/v-tavern-2.webp [more.webp ...]
Prints  <id>:{ar:<w/h>,w:'x,y,r ...'}  with x, y in % of the picture, r in % of its width, at most 10 windows, largest first.
The id is the file name without 'v-' and '.webp'; a level picture ('tavern-2') is printed quoted, as an object key must be.
Needs pillow; uses numpy + scipy when present (fast), else a slower pure-python fallback."""
import math, os, sys
from collections import deque
from PIL import Image

MAX_WIN = 10
R_SCALE = 1.9  # VWIN's r is the glow radius, about 1.9x the lit pane's own equivalent radius (measured on today's pictures)


def warm_mask(img):
    """True where a pixel is opaque, bright and orange-yellow (candle light), as a list of rows of 0/1."""
    w, h = img.size
    px = img.load()
    return [[1 if _warm(px[x, y]) else 0 for x in range(w)] for y in range(h)]


def _warm(p):
    r, g, b, a = p
    return a > 200 and r > 205 and g > 120 and b < r * .68 and r - b > 70 and g < r + 1


def components(mask, w, h):
    """[(area, cx, cy)] of 8-connected clusters of the mask."""
    try:
        import numpy as np
        from scipy import ndimage
        arr = np.array(mask, dtype=bool)
        lab, n = ndimage.label(arr, structure=np.ones((3, 3)))
        out = []
        for i, sl in enumerate(ndimage.find_objects(lab), 1):
            ys, xs = np.nonzero(lab[sl] == i)
            out.append((len(xs), float(xs.mean() + sl[1].start), float(ys.mean() + sl[0].start)))
        return out
    except ImportError:
        seen = [[False] * w for _ in range(h)]
        out = []
        for y in range(h):
            for x in range(w):
                if not mask[y][x] or seen[y][x]:
                    continue
                q, pts = deque([(x, y)]), []
                seen[y][x] = True
                while q:
                    cx, cy = q.popleft()
                    pts.append((cx, cy))
                    for dx in (-1, 0, 1):
                        for dy in (-1, 0, 1):
                            nx, ny = cx + dx, cy + dy
                            if 0 <= nx < w and 0 <= ny < h and mask[ny][nx] and not seen[ny][nx]:
                                seen[ny][nx] = True
                                q.append((nx, ny))
                out.append((len(pts), sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts)))
        return out


def entry(path):
    img = Image.open(path).convert('RGBA')
    w, h = img.size
    min_area = max(6, w * h // 25000)
    comps = [c for c in components(warm_mask(img), w, h) if c[0] >= min_area]
    comps.sort(key=lambda c: -c[0])
    items = ['%s,%s,%s' % (_n(c[1] / w * 100), _n(c[2] / h * 100), _n(math.sqrt(c[0] / math.pi) / w * 100 * R_SCALE)) for c in comps[:MAX_WIN]]
    key = os.path.basename(path)[:-5]
    key = key[2:] if key.startswith('v-') else key
    key = "'%s'" % key if '-' in key else key
    return '%s:{ar:%s,w:\'%s\'}' % (key, _n(w / h, 3), ' '.join(items))


def _n(v, d=2):
    return ('%.' + str(d) + 'f') % v if d != 2 else ('%.2f' % v).rstrip('0').rstrip('.')


if __name__ == '__main__':
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    for p in sys.argv[1:]:
        print(entry(p))
