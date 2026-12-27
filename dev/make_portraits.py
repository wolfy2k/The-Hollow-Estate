"""The small pictures of the hero portraits (portraitHTML, js/ui-widgets.js): assets/pt-<class>.webp from assets/h-<class>.webp, and
the dimmed hall behind them, assets/hall-s.webp. A phone unpacks a picture whole before it shows it 40 px wide: the hall alone was
10 MB. Run it after a new hero or a repainted one:  python dev/make_portraits.py   (needs Pillow)"""
import glob
import os

from PIL import Image

ASSETS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
TALL = 320  # enough for the largest portrait (74x96 css px, cropped) on a phone's screen

Image.open(f'{ASSETS}/hall.webp').convert('RGB').resize((240, 160), Image.LANCZOS).save(f'{ASSETS}/hall-s.webp', quality=82, method=6)
for f in sorted(glob.glob(f'{ASSETS}/h-*.webp')):
    im = Image.open(f).convert('RGBA')
    # premultiplied, or the edge of the figure takes on the colour of what is see-through
    small = im.convert('RGBa').resize((round(im.width * TALL / im.height), TALL), Image.LANCZOS).convert('RGBA')
    small.save(f'{ASSETS}/pt-{os.path.basename(f)[2:]}', quality=88, method=6, alpha_quality=95)
    print(os.path.basename(f), im.size, '->', small.size)
