"""Gives the foes' pictures more light and dark (hue, outline and size stay), so that they do not look flat beside the heroes.

Always works from the pictures as they are in a git commit, never from its own result, so running it again changes nothing.
Needs Pillow and numpy. Run:  python dev/foe_contrast.py <commit> all | key,key [strength]
Done 2026-12-31 from ece34c80 for `all`, from 23861e3b for steward,krakonos,revenant. KEEP: not in `all` (bright enough already, or
painted anew since; those are named one by one)."""
import glob, io, os, subprocess, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
KEEP = {'alpha', 'polednice', 'polednice-sup', 'perkmistr', 'steward', 'krakonos', 'revenant'}
KNEE = .13                                      # darker than this gets darker, lighter gets lighter


def lift(rgba, k):
    a = rgba.astype(float)
    c = a[..., :3] / 255
    t = (c @ [.3, .59, .11])[..., None]
    n = np.where(t < KNEE, t * (np.maximum(t, 1e-4) / KNEE) ** (.55 * k), t + (t - KNEE) * .75 * k * (1 - t))
    a[..., :3] = np.clip(c * n / np.maximum(t, 1e-3), 0, 1) * 255
    return a.round().astype('uint8')


def one(job):
    commit, key, k = job
    raw = subprocess.run(['git', 'show', f'{commit}:assets/e-{key}.webp'], cwd=ROOT, check=True, capture_output=True).stdout
    out = Image.fromarray(lift(np.asarray(Image.open(io.BytesIO(raw)).convert('RGBA')), k), 'RGBA')
    dst = os.path.join(ROOT, 'assets', f'e-{key}.webp')
    out.save(dst, 'WEBP', quality=88, method=6)
    return f'{key} {os.path.getsize(dst) // 1024} KB'


if __name__ == '__main__':
    commit, names = sys.argv[1:3]
    keys = [os.path.basename(p)[2:-5] for p in sorted(glob.glob(os.path.join(ROOT, 'assets', 'e-*.webp')))]
    keys = [k for k in keys if k not in KEEP] if names == 'all' else names.split(',')
    with Pool(4) as pool:
        print(', '.join(pool.map(one, [(commit, k, float((sys.argv[3:] or [1])[0])) for k in keys])))
