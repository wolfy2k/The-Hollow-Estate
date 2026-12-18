"""Cut the walk sheets dev/walk/<class>-sheet.webp (transparent grids, read left to right, top to bottom) into
assets/h-<class>-w0..wN.webp and print the WALK_ANIM entries for js/data-classes.js.
usage: python dev/make_walk_frames.py [class ...]   (no class: every sheet; --timing: only re-print the WALK_ANIM entries)
A class without a standing sprite assets/h-<class>.webp gets one made from the sheet's first frame (the standing pose).
Optional dev/walk/<class>-loop.webp (4 x 3 = 12 frames, one seamless walk loop drawn like the sheet) replaces the
sheet's 8-frame loop; the sheet's start and stop frames stay (frames: start, the 12 loop frames, stop).
Two sheet layouts (SHEETS below):
  4 x 4 = walk start (4 frames, from the standing pose into the first stride), walk loop (8 frames = one gait cycle of
          two steps, footfalls at loop frames 0 and 4), walk stop (4 frames, from a stride back to standing);
  4 x 3 = an older 12-frame loop only (no start/stop; the game cross-fades standing <-> walking instead).
Every frame of a hero shares one canvas with the standing sprite assets/h-<class>.webp: the same height and scale,
feet on the bottom edge, and the torso at the same x offset from the centre as on the standing sprite (drawSprite
centres and bottom-aligns images). Scale: the first start frame (the standing pose) matches the standing sprite's ink
height; a loop-only sheet matches its median frame. Frames are bottom-aligned one by one (the planted foot is on the
ground line) and torso-aligned horizontally. Colours are matched to the standing sprite."""
import os
import sys

import numpy as np
import scipy.ndimage as nd
from PIL import Image, ImageFilter

# class: (cols, rows, start frames, stop frames, step = one step as a share of the standing sprite height, measured)
SHEETS = {'alchemist': (4, 4, 4, 4, .42), 'cantor': (4, 4, 4, 4, .38),
          'hunter': (4, 4, 4, 4, .43), 'knight': (4, 4, 4, 4, .40), 'warden': (4, 4, 4, 4, .44), 'witch': (4, 4, 4, 4, .40),
          'reaver': (4, 4, 4, 4, .42), 'hussite': (4, 4, 4, 4, .42), 'pilgrim': (4, 4, 4, 4, .40),
          'nun': (4, 4, 4, 4, .40), 'zealot': (4, 4, 4, 4, .41), 'harpooner': (4, 4, 4, 4, .43)}
STAND_H = 630   # height of a standing sprite made from a sheet (the painted ones are 596-640 px, cropped to the ink)
INK = 40


def torso_x(a):
    """Mean x of ink in the 20-50 % band of the figure's height (the body, not weapons or a flying cloak)."""
    ys, _ = np.nonzero(a)
    top, bot = ys.min(), ys.max()
    band = a[top + int((bot - top) * .2):top + int((bot - top) * .5)]
    return float(np.nonzero(band)[1].mean())


def cells(sheet, COLS, ROWS):
    """The 12 frames as RGBA arrays, each cleaned to its biggest connected figure (plus pieces touching it)."""
    arr = np.asarray(sheet)
    h, w = arr.shape[:2]
    cw, ch = w / COLS, h / ROWS
    out = []
    for r in range(ROWS):
        for c in range(COLS):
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


def color_match(frames, stand):
    """Shift every frame's ink colours to the standing sprite's per-channel mean and spread (one shared transform per
    hero, so the frames stay consistent with each other and the swap to standing does not change the palette)."""
    sa = stand[..., 3] > 200
    s_rgb = stand[..., :3][sa].astype(float)
    allp = np.concatenate([f[..., :3][f[..., 3] > 200] for f in frames]).astype(float)
    sm, ss = s_rgb.mean(0), s_rgb.std(0) + 1e-3
    wm, ws = allp.mean(0), allp.std(0) + 1e-3
    out = []
    for f in frames:
        g = f.astype(float)
        g[..., :3] = np.clip((g[..., :3] - wm) / ws * ss + sm, 0, 255)
        out.append(g.astype(np.uint8))
    return out


def leg_change(frames, metas):
    """How much the lower body changes from each frame to the next (cyclic), on torso/bottom-registered crops."""
    crops = []
    for f, m in zip(frames, metas):
        h = m[1] - m[0]
        x0 = int(m[4] - h * .3)
        c = Image.fromarray(f, 'RGBA').crop((x0, m[1] - int(h * .45), x0 + int(h * .6), m[1] + 1)).resize((96, 72))
        a = np.asarray(c).astype(float)
        crops.append(np.concatenate([a[..., :3] * a[..., 3:] / 255, a[..., 3:]], 2))
    return [float(np.abs(crops[i] - crops[(i + 1) % len(crops)]).mean()) for i in range(len(crops))]


def make_stand(cls, cols, rows):
    """assets/h-<cls>.webp from the sheet's first frame: cropped to its ink, scaled to STAND_H, sharpened."""
    f = cells(Image.open(f'dev/walk/{cls}-sheet.webp').convert('RGBA'), cols, rows)[0]
    ys, xs = np.nonzero(f[..., 3] > 8)
    im = Image.fromarray(f, 'RGBA').crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    im = im.resize((round(im.width * STAND_H / im.height), STAND_H), Image.LANCZOS)
    im = im.filter(ImageFilter.UnsharpMask(radius=1.6, percent=70, threshold=2))
    im.save(f'assets/h-{cls}.webp', quality=92, method=6)
    print(f'{cls:10s} standing sprite made from the first frame: {im.width}x{im.height}')


def main(only):
    out = {}
    for cls, (cols, rows, n_start, n_stop, step) in SHEETS.items():
        if only and cls not in only:
            continue
        if not os.path.exists(f'assets/h-{cls}.webp'):
            make_stand(cls, cols, rows)
        stand = np.asarray(Image.open(f'assets/h-{cls}.webp').convert('RGBA'))
        sa = stand[..., 3] > INK
        sys_, _ = np.nonzero(sa)
        s_inkh = sys_.max() - sys_.min() + 1
        s_bottom = stand.shape[0] - 1 - sys_.max()        # empty rows under the feet on the standing sprite
        s_off = torso_x(sa) - stand.shape[1] / 2           # torso offset from the image centre
        frames = color_match(cells(Image.open(f'dev/walk/{cls}-sheet.webp').convert('RGBA'), cols, rows), stand)
        metas = [meta(f) for f in frames]
        inkh = float(metas[0][1] - metas[0][0] + 1) if n_start else float(np.median([m[1] - m[0] + 1 for m in metas]))
        k = s_inkh / inkh
        ks = [k] * len(frames)
        loop_path = f'dev/walk/{cls}-loop.webp'
        if n_start and os.path.exists(loop_path):
            # a separate, finer walk loop (4 x 3 = 12 frames) replaces the sheet's 8-frame loop; start and stop stay.
            # Its scale: its median ink height matches the replaced loop's (the same figure mid-stride).
            lo, hi = n_start, len(frames) - n_stop
            lf = color_match(cells(Image.open(loop_path).convert('RGBA'), 4, 3), stand)
            lm = [meta(f) for f in lf]
            kl = k * np.median([m[1] - m[0] + 1 for m in metas[lo:hi]]) / np.median([m[1] - m[0] + 1 for m in lm])
            frames, metas = frames[:lo] + lf + frames[hi:], metas[:lo] + lm + metas[hi:]
            ks = [k] * lo + [kl] * len(lf) + [k] * n_stop
        H = stand.shape[0]   # exactly the standing sprite's height: drawSprite sizes by image height (a taller frame clips)
        # canvas width: wide enough for every frame's ink on both sides of the torso line
        left = max((m[4] - m[2]) * kk for m, kk in zip(metas, ks))
        right = max((m[3] - m[4]) * kk for m, kk in zip(metas, ks))
        half_l, half_r = left - s_off, right + s_off       # torso sits at centre + s_off
        W = int(np.ceil(2 * max(half_l, half_r))) + 4
        for old in os.listdir('assets'):   # a loop of another length may leave stale frames behind
            if old.startswith(f'h-{cls}-w') and old.endswith('.webp'):
                os.remove(f'assets/{old}')
        for i, (f, m, k) in enumerate(zip(frames, metas, ks)):
            im = Image.fromarray(f, 'RGBA')
            im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
            im = im.filter(ImageFilter.UnsharpMask(radius=1.6, percent=70, threshold=2))  # it was upscaled ~1.3x
            canvas = Image.new('RGBA', (W, H), (0, 0, 0, 0))
            px = round(W / 2 + s_off - m[4] * k)
            py = round(H - 1 - s_bottom - m[1] * k)
            canvas.paste(im, (px, py), im)
            canvas.save(f'assets/h-{cls}-w{i}.webp', quality=92, method=6)
        print(f'{cls:10s} stand {stand.shape[1]}x{H}  walk {W}x{H}  scale {ks[0]:.2f}  frames {len(frames)}')
        out[cls] = (n_start, n_stop, step, hi_lo(len(frames), n_start, n_stop))
    print_anim(out)


def meta(f):
    """(top, bottom, left, right, torso x) of a frame's ink."""
    a = f[..., 3] > INK
    ys, xs = np.nonzero(a)
    return (ys.min(), ys.max(), xs.min(), xs.max(), torso_x(a))


def hi_lo(n, n_start, n_stop):
    return n - n_start - n_stop


def loop_timing(cls, n_start, n_loop):
    """Where each loop frame starts in the cycle (0..1): in proportion to how much the lower body changes before the
    next frame, measured on the cut frames. AI sheets come in near-duplicate pairs (a pose jump, then a hold); even
    timing shows that as jump-hold-jump, this timing as an even stride."""
    F = []
    for i in range(n_start, n_start + n_loop):
        a = np.asarray(Image.open(f'assets/h-{cls}-w{i}.webp').convert('RGBA').resize((160, 400))).astype(float)
        F.append(np.concatenate([a[..., :3] * a[..., 3:] / 255, a[..., 3:]], 2)[200:])
    ch = np.array([np.abs(F[i] - F[(i + 1) % n_loop]).mean() for i in range(n_loop)])
    ch = np.maximum(ch, ch.mean() * .35)
    return np.concatenate([[0], np.cumsum(ch)[:-1]]) / ch.sum()


def print_anim(out):
    print('\n// WALK_ANIM entries for js/data-classes.js')
    for cls, (n_start, n_stop, step, n_loop) in out.items():
        t = loop_timing(cls, n_start, n_loop)
        print(f" {cls}:{{start:{n_start},stop:{n_stop},step:{step},loop:[{','.join(f'{x:.3f}'.rstrip('0').rstrip('.') or '0' for x in t)}]}},")

if __name__ == '__main__':
    if '--timing' in sys.argv:   # only re-print WALK_ANIM from the frames already in assets/ (no re-cut)
        n = {c: len([f for f in os.listdir('assets') if f.startswith(f'h-{c}-w')]) for c in SHEETS}
        print_anim({c: (v[2], v[3], v[4], n[c] - v[2] - v[3]) for c, v in SHEETS.items() if n[c]})
    else:
        main([a for a in sys.argv[1:] if not a.startswith('-')])
