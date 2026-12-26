"""The camp nobody has reached yet (assets/v-camp-cold.webp), made from the lit one (assets/v-camp.webp): the fire is out,
the logs are charred and snowed on, the lanterns are dark and the snow has no warm light on it. Same canvas, same place on the map.
Needs Pillow, numpy and opencv-python. Run: python dev/make_cold_camp.py"""
import os
import cv2
import numpy as np
from PIL import Image

A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
im = np.asarray(Image.open(os.path.join(A, 'v-camp.webp')).convert('RGBA')).copy()
h, w = im.shape[:2]
rgb, alpha = im[..., :3].astype(np.float32), im[..., 3]
yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)

# 1. the flames and their sparks above the ring of stones: painted over with what is around them
warm = (rgb[..., 0] - rgb[..., 2] > 38) & (xx > 255) & (xx < 308) & (yy > 128) & (yy < 190)
warm &= ~((xx > 296) & (yy < 172)) & ~((xx < 264) & (yy < 152))  # the chest and the tent keep their edges
mask = cv2.dilate(warm.astype(np.uint8) * 255, np.ones((5, 5), np.uint8))
rgb = cv2.inpaint(rgb.astype(np.uint8), mask, 5, cv2.INPAINT_TELEA).astype(np.float32)

# 2. warm light off everything: snow back to blue-grey, wood and canvas colder and duller
lum = rgb @ np.array([.3, .59, .11], np.float32)
snow = np.clip((lum - 120) / 50, 0, 1)[..., None]
cold = lum[..., None] * np.array([.84, .93, 1.06], np.float32)
dull = (rgb * .45 + lum[..., None] * .55) * np.array([.74, .84, 1.], np.float32)
rgb = cold * snow + dull * (1 - snow)

# 3. the lamp in the tent and the one by the chest (x, y, radius): out
for x, y, r in ((229, 134, 24), (367, 176, 17)):
    k = np.clip(1.25 - np.hypot(xx - x, yy - y) / r, 0, 1)[..., None] * .8
    rgb = rgb * (1 - k) + np.minimum(rgb, 74) * np.array([.7, .82, 1.], np.float32) * k

# 4. inside the ring: ash and charred logs, a little fresh snow on them
d = np.hypot((xx - 279) / 39, (yy - 203) / 16.5)
k = np.clip((1.06 - d) / .16, 0, 1)[..., None]
l2 = (rgb @ np.array([.3, .59, .11], np.float32))[..., None]
rgb = rgb * (1 - k) + np.clip(l2 * .34 + 8, 0, 70) * np.array([.86, .94, 1.08], np.float32) * k
out = np.dstack([np.clip(rgb, 0, 255).astype(np.uint8), alpha])
layer = out[..., :3].copy()
for x0, y0, x1, y1 in ((262, 197, 275, 191), (283, 190, 293, 197), (255, 207, 261, 205), (291, 208, 300, 210)):
    cv2.line(layer, (x0, y0), (x1, y1), (134, 150, 170), 1, cv2.LINE_AA)
# 5. the stones at the back of the ring, which the flames had hidden
for x, y, a, b in ((258, 184, 7, 5), (271, 181, 7, 5), (285, 181, 8, 5), (299, 184, 7, 5)):
    cv2.ellipse(layer, (x, y), (a, b), 0, 0, 360, (92, 104, 122), -1, cv2.LINE_AA)
    cv2.ellipse(layer, (x, y - 2), (a - 2, b - 3), 0, 0, 360, (186, 203, 224), -1, cv2.LINE_AA)
    cv2.ellipse(layer, (x, y), (a, b), 0, 0, 360, (22, 28, 38), 1, cv2.LINE_AA)
out[..., :3] = layer
Image.fromarray(out).save(os.path.join(A, 'v-camp-cold.webp'), quality=88, method=6)
