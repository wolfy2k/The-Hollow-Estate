"""Cut each hero's walk source dev/walk/<class>.webp into assets/h-<class>-w0..w19.webp and assets/h-<class>.webp,
and write the class's WALK_ANIM line in js/data-classes.js (see docs/WALK-ANIMATION.md).
usage: python dev/make_walk_frames.py [class ...]   (no class: every hero; --timing: only re-time the frames already cut)
The source is one transparent grid, 4 columns x 5 rows, read left to right, top to bottom:
  row 1     walk start (4 frames): frame 1 is the standing pose, frames 2-4 step off into the stride;
  rows 2-4  walk loop (12 frames, one seamless gait cycle);
  row 5     walk stop (4 frames): from a stride back to the standing pose.
Frame 1 also becomes the standing / combat sprite assets/h-<class>.webp (STAND_H px of figure), so standing and walking
are one drawing. Every frame shares that sprite's canvas (drawSprite centres and bottom-aligns images, and sizes them by
image height): the same scale, feet on the bottom edge, torso at the same x offset from the centre. A frame drawn taller
than the standing pose gets empty rows on top of every image instead of losing its head."""
import os
import re
import sys

import numpy as np
import scipy.ndimage as nd
from PIL import Image, ImageFilter

# class: (step = one step as a share of the standing sprite height, steps = steps in the 12-frame loop)
HEROES = {'alchemist': (.42, 2), 'cantor': (.38, 2), 'hunter': (.43, 2), 'knight': (.40, 2), 'warden': (.44, 2),
          'witch': (.40, 2), 'reaver': (.42, 2), 'hussite': (.42, 2), 'pilgrim': (.40, 2), 'nun': (.40, 2),
          'zealot': (.41, 2), 'harpooner': (.43, 2)}
COLS, ROWS, N_START, N_LOOP, N_STOP = 4, 5, 4, 12, 4
STAND_H = 630   # figure height of the standing sprite (the painted ones were 596-640 px, cropped to the ink)
INK = 40
BOB = .02         # the loop's head bob is damped to this share of the figure height (the witch walks with ~2 %) ...
BOB_SQUASH = .05  # ... by shortening the legs of its taller frames by at most this share of the figure height
HIP = .55         # the legs: the rows below this share of the figure height


def upper_body(f, m, k):
    """The upper 45 % of a frame (head, torso, held items: the same in every frame of a walk) scaled by k, top-centred
    on the torso, as a premultiplied float array of a fixed size."""
    top, cut = m[0], m[0] + int((m[1] - m[0]) * .45)
    im = Image.fromarray(f[top:cut], 'RGBA')
    im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.BILINEAR)
    a = np.asarray(im).astype(float)
    a = np.concatenate([a[..., :3] * a[..., 3:] / 255, a[..., 3:]], 2)
    out = np.zeros((260, 360, 4))
    x0 = 180 - int(m[4] * k)
    sx, dx = max(0, -x0), max(0, x0)
    w, h = min(a.shape[1] - sx, 360 - dx), min(260, a.shape[0])
    out[:h, dx:dx + w] = a[:h, sx:sx + w]
    return out


def sizes(frames, metas):
    """The scale that brings each frame to the middle loop frame's size (AI frames differ by 1-3 %): the scale that
    best matches its upper body, searched over .90-1.10. Measured on the upper body, not the height, so the legs
    (and the bob) do not count."""
    ref = N_START + N_LOOP // 2
    R = upper_body(frames[ref], metas[ref], .5)
    out = []
    for f, m in zip(frames, metas):
        d = [(np.abs(upper_body(f, m, .5 * s) - R).mean(), s) for s in np.arange(.90, 1.1001, .005)]
        out.append(min(d)[1])   # a frame drawn bigger needs a smaller scale
    return out


def squashes(hs):
    """Rows to take off the legs of each loop frame so the head rises at most BOB of the figure height (AI sheets bob
    3-6 %; Gemini will not draw it level). Shortening the legs keeps the figure's size and its feet on the ground."""
    loop = hs[N_START:N_START + N_LOOP]
    lo, rng = min(loop), max(loop) - min(loop)
    f = min(1, BOB * np.median(loop) / rng) if rng else 1
    out = [0] * len(hs)
    for i, h in enumerate(loop):
        out[N_START + i] = int(round(min((h - lo) * (1 - f), BOB_SQUASH * h)))
    return out


def squash(im, d):
    """Shorten an ink-cropped frame by d rows, all taken from the legs (below HIP)."""
    if d <= 0:
        return im
    hip = round(im.height * HIP)
    out = Image.new('RGBA', (im.width, im.height - d), (0, 0, 0, 0))
    out.paste(im.crop((0, 0, im.width, hip)), (0, 0))
    out.paste(im.crop((0, hip, im.width, im.height)).resize((im.width, im.height - hip - d), Image.LANCZOS), (0, hip))
    return out


def torso_x(a):
    """Mean x of ink in the 20-50 % band of the figure's height (the body, not weapons or a flying cloak)."""
    ys, _ = np.nonzero(a)
    top, bot = ys.min(), ys.max()
    band = a[top + int((bot - top) * .2):top + int((bot - top) * .5)]
    return float(np.nonzero(band)[1].mean())


def cells(sheet, cols=COLS, rows=ROWS):
    """The frames of a cols x rows grid (default: the 20 of a walk source) as RGBA arrays, each cleaned to its
    biggest connected figure (plus pieces touching it)."""
    arr = np.asarray(sheet)
    h, w = arr.shape[:2]
    cw, ch = w / cols, h / rows
    out = []
    for r in range(rows):
        for c in range(cols):
            cell = arr[int(r * ch):int((r + 1) * ch), int(c * cw):int((c + 1) * cw)].copy()
            ink = cell[..., 3] > 8
            lab, n = nd.label(ink, structure=np.ones((3, 3)))
            if n > 1:  # keep the figure, drop specks bleeding in from a neighbour cell
                sizes = nd.sum(ink, lab, range(1, n + 1))
                keep = np.zeros(n + 1, bool)
                keep[1:] = sizes >= max(60, sizes.max() * .002)
                cell[..., 3] = np.where(keep[lab], cell[..., 3], 0)
            out.append(cell)
    return out


def meta(f):
    """(top, bottom, left, right, torso x) of a frame's ink."""
    a = f[..., 3] > INK
    ys, xs = np.nonzero(a)
    return (ys.min(), ys.max(), xs.min(), xs.max(), torso_x(a))


def scaled(f, k):
    im = Image.fromarray(f, 'RGBA')
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    return im.filter(ImageFilter.UnsharpMask(radius=1.6, percent=70, threshold=2))


def make_stand(cls, f, k, H):
    """assets/h-<cls>.webp from frame 1: cropped to its ink, scaled by k, bottom-aligned on a canvas at least H px
    high. Returns (width, height, torso offset from the centre)."""
    ys, xs = np.nonzero(f[..., 3] > 8)
    im = scaled(f[ys.min():ys.max() + 1, xs.min():xs.max() + 1], k)
    H = max(H, im.height)
    canvas = Image.new('RGBA', (im.width, H), (0, 0, 0, 0))
    canvas.paste(im, (0, H - im.height), im)
    canvas.save(f'assets/h-{cls}.webp', quality=92, method=6)
    a = np.asarray(canvas)[..., 3] > INK
    return canvas.width, H, torso_x(a) - canvas.width / 2


def cut(cls):
    frames = cells(Image.open(f'dev/walk/{cls}.webp').convert('RGBA'))
    metas = [meta(f) for f in frames]
    k = STAND_H / (metas[0][1] - metas[0][0] + 1)
    sz = sizes(frames, metas)
    ks = [k * s / sz[0] for s in sz]                     # every frame at the standing frame's size
    hs = [(m[1] - m[0] + 1) * kk for m, kk in zip(metas, ks)]
    ds = squashes(hs)
    over = max(h - d for h, d in zip(hs, ds)) - STAND_H
    pad = int(np.ceil(over)) + 2 if over > -2 else 0
    sw, H, s_off = make_stand(cls, frames[0], k, STAND_H + pad)
    # canvas width: wide enough for every frame's ink on both sides of the torso line (torso at centre + s_off)
    left = max((m[4] - m[2]) * kk for m, kk in zip(metas, ks)) - s_off
    right = max((m[3] - m[4]) * kk for m, kk in zip(metas, ks)) + s_off
    W = int(np.ceil(2 * max(left, right))) + 4
    for old in os.listdir('assets'):
        if old.startswith(f'h-{cls}-w') and old.endswith('.webp'):
            os.remove(f'assets/{old}')
    for i, (f, m, kk, d) in enumerate(zip(frames, metas, ks, ds)):
        im = squash(scaled(f[m[0]:m[1] + 1], kk), d)    # ink rows only: the bottom edge is the feet
        canvas = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        canvas.paste(im, (round(W / 2 + s_off - m[4] * kk), H - im.height), im)
        canvas.save(f'assets/h-{cls}-w{i}.webp', quality=92, method=6)
    print(f'{cls:10s} stand {sw}x{H}  walk {W}x{H}  scale {k:.2f}  sizes {min(sz) / sz[0]:.3f}-{max(sz) / sz[0]:.3f}'
          f'  legs shortened up to {max(ds)} px' + (f'  ({pad} empty rows on top)' if pad else ''))


def loop_timing(cls):
    """Where each loop frame starts in the cycle (0..1): in proportion to how much the lower body changes before the
    next frame, measured on the cut frames. AI sheets come in near-duplicate pairs (a pose jump, then a hold); even
    timing shows that as jump-hold-jump, this timing as an even stride."""
    F = []
    for i in range(N_START, N_START + N_LOOP):
        a = np.asarray(Image.open(f'assets/h-{cls}-w{i}.webp').convert('RGBA').resize((160, 400))).astype(float)
        F.append(np.concatenate([a[..., :3] * a[..., 3:] / 255, a[..., 3:]], 2)[200:])
    ch = np.array([np.abs(F[i] - F[(i + 1) % N_LOOP]).mean() for i in range(N_LOOP)])
    ch = np.maximum(ch, ch.mean() * .35)
    return np.concatenate([[0], np.cumsum(ch)[:-1]]) / ch.sum()


def num(x, digits):
    s = f'{x:.{digits}f}'.rstrip('0').rstrip('.')
    return '0' if s in ('', '0') else s.lstrip('0') if s.startswith('0.') else s


def write_anim(cls):
    """Replace the class's line in WALK_ANIM (js/data-classes.js) with the new timing."""
    step, steps = HEROES[cls]
    loop = ','.join(num(x, 3) for x in loop_timing(cls))
    line = (f' {cls}:{{start:{N_START},stop:{N_STOP},step:{f"{step:.2f}".lstrip("0")}'
            + (f',steps:{steps}' if steps != 2 else '') + f',loop:[{loop}]}}')
    path = 'js/data-classes.js'
    src = open(path, encoding='utf8', newline='').read()
    src, n = re.subn(r'^ ' + cls + r':\{start:[^\n]*?\}(,?)$', lambda m: line + m.group(1), src, flags=re.M)
    if not n:
        print(f'{cls:10s} NOT in WALK_ANIM: add this line by hand:\n{line},')
        return
    open(path, 'w', encoding='utf8', newline='').write(src)


def main(args):
    only = [a for a in args if not a.startswith('-')]
    for cls in HEROES:
        if only and cls not in only or not os.path.exists(f'dev/walk/{cls}.webp'):
            continue
        if '--timing' not in args:
            cut(cls)
        write_anim(cls)
    print('WALK_ANIM updated in js/data-classes.js')


if __name__ == '__main__':
    main(sys.argv[1:])
