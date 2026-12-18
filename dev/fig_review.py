"""Dev only: review a hero's walk frames rendered by `node dev/fig_walk.cjs <cls>` (outside the game).
usage: python dev/fig_review.py <cls> [--video] [--dir .tmp/fig/<cls>] [--crop x0,y0,x1,y1 [--frames 0,4,15]]
Writes into the frame dir:
  sheet.png      every frame on magenta (any see-through hole or loose sliver shows hot pink)
  legs-<a>.png   zoomed crops of hips and legs, 8 frames a sheet, on magenta
  gaps.txt       the gap check: see-through pockets enclosed by the figure and loose pieces, per frame, that the standing
                 frame (f00) does not have; prints a one-line summary
  crop.png       (--crop, figure px) that region of the frames given (default every 4th), side by side on magenta,
                 zoomed to ~600 px tall: a joint or a gap looked at closely; only this is written
  walk.mp4       (--video) the knight alone on white, ~1080 px tall: start, three loops, stop at walking pace, then the
                 same at half speed."""
import json
import os
import shutil
import subprocess
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
MAG = (255, 0, 255)


def load(d):
    meta = json.load(open(os.path.join(d, 'meta.json')))
    fr = [Image.open(os.path.join(d, 'f%02d.png' % i)).convert('RGBA') for i in range(meta['n'])]
    return meta, fr


def on(bg, im):
    b = Image.new('RGBA', im.size, bg + (255,))
    b.alpha_composite(im)
    return b.convert('RGB')


def label(im, t):
    g = ImageDraw.Draw(im)
    g.rectangle([0, 0, 8 * len(t) + 8, 16], fill=(0, 0, 0))
    g.text((4, 2), t, fill=(255, 255, 255))
    return im


def grid(ims, cols, path):
    w, h = ims[0].size
    rows = (len(ims) + cols - 1) // cols
    s = Image.new('RGB', (w * cols, h * rows), (40, 40, 40))
    for i, im in enumerate(ims):
        s.paste(im, ((i % cols) * w, (i // cols) * h))
    s.save(path)


def pockets_all(a, thr=40, min_area=6):
    """See-through pockets (transparent areas enclosed by the figure) and loose pieces (opaque bits apart from the
    main body) of one frame's alpha: lists of (area, x, y, w, h)."""
    solid = (a > thr).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(1 - solid, connectivity=4)
    h, w = a.shape
    holes = []
    for i in range(1, n):
        x, y, bw, bh, ar = st[i]
        if x == 0 or y == 0 or x + bw == w or y + bh == h or ar < min_area:
            continue  # touches the frame edge: the outside, not a pocket
        holes.append((int(ar), int(x), int(y), int(bw), int(bh)))
    n, lab, st, _ = cv2.connectedComponentsWithStats(solid, connectivity=8)
    big = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA])) if n > 1 else 0
    loose = [(int(st[i][4]), int(st[i][0]), int(st[i][1]), int(st[i][2]), int(st[i][3]))
             for i in range(1, n) if i != big and st[i][4] >= min_area]
    return holes, loose


def gap_check(meta, fr, d, hole_max=600):
    """Holes = enclosed see-through pockets up to hole_max figure px (a gap in armour or cloth); bigger enclosed
    spaces are openings between limbs (normal) and are not counted. Loose = opaque bits apart from the body."""
    s = meta['scale']
    min_area = int(6 * s * s)
    cap = hole_max * s * s

    def pockets(a, min_area):
        h, l = pockets_all(a, min_area=min_area)
        return [p for p in h if p[0] <= cap], l
    base_h, base_l = pockets(np.array(fr[0])[..., 3], min_area=min_area)
    nb_h, nb_l = len(base_h), len(base_l)
    lines, bad = [], 0
    for i, im in enumerate(fr):
        h, l = pockets(np.array(im)[..., 3], min_area=min_area)
        new_h = sorted(h, reverse=True)[:max(0, len(h) - nb_h)] if len(h) > nb_h else []
        big_h = [p for p in h if p[0] > max([q[0] for q in base_h] + [0]) * 1.5 + min_area]
        new_l = l if len(l) > nb_l else []
        if new_h or big_h or new_l:
            bad += 1
            fmt = lambda ps: ', '.join('%d px @%d,%d' % (p[0] // (s * s), p[1] // s, p[2] // s) for p in ps[:6])
            lines.append('f%02d holes %d (rest %d)%s  loose %d (rest %d)%s' % (
                i, len(h), nb_h, (': ' + fmt(sorted(h, reverse=True))) if new_h or big_h else '',
                len(l), nb_l, (': ' + fmt(sorted(l, reverse=True))) if new_l else ''))
    open(os.path.join(d, 'gaps.txt'), 'w').write('\n'.join(lines) + '\n')
    print('gaps: %s (%d of %d frames flagged; rest pose: %d holes, %d loose)%s' % (
        'OK' if not bad else 'CHECK', bad, len(fr), nb_h, nb_l, '' if not bad else ' -> gaps.txt'))
    for ln in lines[:8]:
        print('  ' + ln)


def review(meta, fr, d):
    s = meta['scale']
    small = [label(on(MAG, im).resize((im.width // (2 * s), im.height // (2 * s)), Image.LANCZOS), 'f%02d' % i) for i, im in enumerate(fr)]
    grid(small, 8, os.path.join(d, 'sheet.png'))
    # hips and legs: the lower 60 % of the frame at full render scale, 8 a sheet
    W, H = fr[0].size
    box = (0, int(H * .4), W, H)
    crops = [label(on(MAG, im.crop(box)), 'f%02d' % i) for i, im in enumerate(fr)]
    for a in range(0, len(crops), 8):
        grid(crops[a:a + 8], 4, os.path.join(d, 'legs-%02d.png' % a))


def video(meta, fr, d, height=1080, fps=20):
    s = meta['scale']
    A = meta['anim'] or {}
    st, sp = A.get('start', 4), A.get('stop', 4)
    lp = meta['n'] - st - sp
    seq = list(range(st)) + list(range(st, st + lp)) * 3 + list(range(st + lp, meta['n'])) + [0] * (fps // 2)
    W, H = fr[0].size
    k = height / H
    size = (int(W * k) // 2 * 2 + 240, height + 80)
    tmp = os.path.join(d, 'vid')
    os.makedirs(tmp, exist_ok=True)
    for f in os.listdir(tmp):
        os.remove(os.path.join(tmp, f))
    big = {}
    j = 0
    for slow in (1, 2):
        for i in seq:
            if i not in big:
                im = fr[i].resize((int(W * k), height), Image.LANCZOS)
                b = Image.new('RGB', size, (255, 255, 255))
                b.paste(im, ((size[0] - im.width) // 2, 40), im)
                big[i] = b
            for _ in range(slow):
                big[i].save(os.path.join(tmp, '%05d.png' % j))
                j += 1
    out = os.path.join(d, 'walk.mp4')
    if not shutil.which('ffmpeg'):  # no ffmpeg: OpenCV's MPEG-4 writer (larger file, plays everywhere)
        vw = cv2.VideoWriter(out, cv2.VideoWriter_fourcc(*'mp4v'), fps, size)
        for i in range(j):
            vw.write(cv2.imread(os.path.join(tmp, '%05d.png' % i)))
        vw.release()
        print('video: %s (%d frames, %.1f s, OpenCV)' % (os.path.relpath(out, ROOT), j, j / fps))
        return
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(fps), '-i', os.path.join(tmp, '%05d.png'),
                    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', out], check=True)
    print('video: %s (%d frames, %.1f s)' % (os.path.relpath(out, ROOT), j, j / fps))


def crop(meta, fr, d, box, frames):
    """One region of several frames side by side (figure px; the frames carry the rig's padding on both sides)."""
    s = meta['scale']
    fw = Image.open(os.path.join(ROOT, 'assets', 'h-%s.webp' % meta['cls'])).width
    pad = (meta['w'] - fw) / 2
    x0, y0, x1, y1 = box
    k = max(1.0, 600 / ((y1 - y0) * s))
    tiles = []
    for i in frames:
        c = fr[i].crop((int((x0 + pad) * s), int(y0 * s), int((x1 + pad) * s), int(y1 * s)))
        c = on(MAG, c).resize((int(c.width * k), int(c.height * k)), Image.LANCZOS)
        tiles.append(label(c, 'f%02d' % i))
    out = Image.new('RGB', (sum(t.width + 6 for t in tiles), tiles[0].height), (40, 40, 40))
    x = 0
    for t in tiles:
        out.paste(t, (x, 0))
        x += t.width + 6
    dst = os.path.join(d, 'crop.png')
    out.save(dst)
    print('crop: %s (%d frames)' % (os.path.relpath(dst, ROOT), len(tiles)))


def main():
    a = sys.argv[1:]
    cls = next((x for x in a if not x.startswith('-')), 'knight')
    d = a[a.index('--dir') + 1] if '--dir' in a else os.path.join(ROOT, '.tmp', 'fig', cls)
    meta, fr = load(d)
    if '--crop' in a:
        box = [float(v) for v in a[a.index('--crop') + 1].split(',')]
        fs = a[a.index('--frames') + 1] if '--frames' in a else ','.join(str(i) for i in range(0, meta['n'], 4))
        crop(meta, fr, d, box, [int(v) for v in fs.split(',')])
        return
    review(meta, fr, d)
    gap_check(meta, fr, d)
    if '--video' in a:
        video(meta, fr, d)


if __name__ == '__main__':
    main()
