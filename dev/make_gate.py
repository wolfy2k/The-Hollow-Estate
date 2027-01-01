"""The Road Gate's own snow and paving brought to the tone of the village map, their edge running out into it, so that the picture no longer
lies on the road like a sticker (owner, 2027-01-01). Towers, arch and gates keep every pixel.

    python dev/make_gate.py <folder>        # with v-gate.webp and v-gate-port.webp as painted: git show 8aa7bc5:assets/v-gate.webp

Needs Pillow, numpy and scipy."""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi

A = Path(__file__).resolve().parent.parent / 'assets'
TONE, EDGE = np.array([.80, .775, .76]), 30         # what the snow and the paving are multiplied by; px over which they run out
# what stands on the ground, in px of the pictures
STAND = {'v-gate': [[(112, 0), (236, 0), (236, 128), (227, 160), (196, 172), (160, 172), (128, 160), (128, 120)],
                    [(130, 250), (146, 150), (164, 132), (194, 112), (194, 248), (163, 250),
                     (162, 200), (161, 255), (163, 340), (150, 336), (138, 312), (122, 312), (112, 296), (114, 250)],
                    [(72, 372), (80, 350), (92, 336), (105, 328), (122, 306), (134, 306), (150, 328), (167, 334), (181, 347), (189, 368),
                     (186, 398), (187, 462), (180, 477), (160, 497), (128, 500), (112, 496), (96, 481), (86, 463), (84, 402)]],
         'v-gate-port': [[(28, 155), (62, 155), (62, 0), (460, 0), (460, 155), (494, 155), (494, 262), (455, 276), (440, 292), (400, 299), (366, 284),
                          (366, 262), (306, 262), (306, 130), (214, 130), (214, 262), (154, 262), (154, 284), (120, 299), (80, 292), (62, 276),
                          (28, 262)]]}


def main():
    for name, shapes in STAND.items():
        a = np.asarray(Image.open(Path(sys.argv[1]) / f'{name}.webp').convert('RGBA')).astype(float)
        m = Image.new('L', (a.shape[1], a.shape[0]), 0)
        for s in shapes:
            ImageDraw.Draw(m).polygon(s, fill=255)
        keep = np.asarray(m.filter(ImageFilter.GaussianBlur(1.2))).astype(float)[..., None] / 255
        out = ndi.distance_transform_edt(np.pad(a[..., 3] > 128, 1))[1:-1, 1:-1]
        edge = np.clip(ndi.gaussian_filter(out, 3) / EDGE, 0, 1)[..., None]
        a[..., :3] *= keep + (1 - keep) * TONE
        a[..., 3:] *= keep + (1 - keep) * edge * edge * (3 - 2 * edge)
        Image.fromarray(np.clip(a, 0, 255).round().astype('uint8')).save(A / f'{name}.webp', quality=90, method=6)


if __name__ == '__main__':
    main()
