"""Put new frames (e.g. from Gemini) into a hero's walk source dev/walk/<class>.webp. See docs/WALK-ANIMATION.md.
usage: python dev/put_walk_loop.py <class> <loop.png>          a 4 x 3 walk loop -> rows 2-4 (start and stop stay)
       python dev/put_walk_loop.py <class> <ends.png> --ends   a 4 x 2 strip: walk start -> row 1, walk stop -> row 5
New figures are scaled to the source's loop: a loop by its median height, an ends strip by its two stride frames
(the last start frame and the first stop frame) against the loop's median height. Each is placed centred on its
torso with its feet on the loop's ground line. Then cut it: python dev/make_walk_frames.py <class>"""
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, 'dev')
import make_walk_frames as M  # noqa: E402


def height(m):
    return m[1] - m[0]


def place(out, frames, metas, rows, k, ground, cw, ch):
    """Paste frames (4 per target row) into the given source rows, cleared first."""
    for r in rows:
        out.paste(Image.new('RGBA', (out.width, ch), (0, 0, 0, 0)), (0, r * ch))
    for i, (f, m) in enumerate(zip(frames, metas)):
        im = Image.fromarray(f, 'RGBA')
        im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        r, c = rows[i // 4], i % 4
        cell = Image.new('RGBA', (cw, ch), (0, 0, 0, 0))
        cell.paste(im, (round(cw / 2 - m[4] * k), round(ground - m[1] * k)), im)
        out.paste(cell, (c * cw, r * ch))


def main(cls, path, ends):
    src = Image.open(f'dev/walk/{cls}.webp').convert('RGBA')
    cw, ch = src.width // M.COLS, src.height // M.ROWS
    om = [M.meta(f) for f in M.cells(src)[M.N_START:M.N_START + M.N_LOOP]]
    loop_h = np.median([height(m) for m in om])
    ground = int(np.median([m[1] for m in om]))
    new = M.cells(Image.open(path).convert('RGBA'), 4, 2 if ends else 3)
    nm = [M.meta(f) for f in new]
    if ends:   # the strides that meet the loop: start frame 4 and stop frame 1
        k = loop_h / np.mean([height(nm[3]), height(nm[4])])
        rows = [0, M.ROWS - 1]
    else:
        k = loop_h / np.median([height(m) for m in nm])
        rows = [1, 2, 3]
    out = src.copy()
    place(out, new, nm, rows, k, ground, cw, ch)
    out.save(f'dev/walk/{cls}.webp', quality=92, method=6)
    what = 'walk start and stop' if ends else 'loop'
    print(f'{cls}: new {what} in dev/walk/{cls}.webp (scale {k:.2f}); now run python dev/make_walk_frames.py {cls}')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], '--ends' in sys.argv)
