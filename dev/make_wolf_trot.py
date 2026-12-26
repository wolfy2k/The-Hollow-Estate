"""The wolf that trots across the road on the village map (assets/v-wolf.webp): 12 poses side by side, made from the painted wolf
(assets/e-wolf.webp). Every leg is cut out and turned at the hip and at the wrist or hock, in diagonal pairs; then all is darkened
to a night figure, with the glint of an eye. It faces right, like the people of the map (js/village-wilds.js).
Needs Pillow, numpy and opencv-python. Run: python dev/make_wolf_trot.py"""
import math
import os
import cv2
import numpy as np
from PIL import Image

A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')
POSES, SWING, PAD, CELL = 12, 27, 50, (148, 100)
src = np.asarray(Image.open(os.path.join(A, 'e-wolf.webp')).convert('RGBA')).astype(np.float32)
src[..., :3] *= src[..., 3:] / 255                      # premultiplied: no light fringe when parts are turned
src = cv2.copyMakeBorder(src, PAD, PAD + 20, PAD, PAD, cv2.BORDER_CONSTANT, value=(0, 0, 0, 0))
H, W = src.shape[:2]
# outline of the leg, hip, wrist or hock, how far forward it reaches in the painting (degrees), phase, near side?, bend when lifted
LEGS = [
    ([(165, 175), (222, 185), (224, 240), (150, 325), (110, 368), (30, 368), (60, 325), (110, 285), (170, 225)], (196, 190), (112, 302), 38, 0, False, 48),
    ([(362, 165), (440, 165), (425, 205), (418, 235), (450, 270), (440, 300), (415, 360), (345, 360), (350, 330), (405, 310), (412, 280), (362, 235)],
     (402, 172), (430, 272), 7, .5, False, -26),
    ([(438, 165), (506, 170), (528, 225), (566, 258), (592, 365), (528, 368), (535, 335), (552, 320), (530, 280), (478, 245), (455, 215)],
     (478, 180), (556, 264), -25, 0, True, -26),
    ([(238, 170), (292, 180), (318, 215), (290, 250), (225, 330), (205, 382), (125, 386), (140, 350), (190, 325), (200, 295), (240, 225)],
     (264, 190), (204, 302), 28, .5, True, 48),
]


def turn(img, at, deg):
    """Turned about a point, forward (the painting faces left) when deg > 0."""
    m = cv2.getRotationMatrix2D((float(at[0] + PAD), float(at[1] + PAD)), -deg, 1)
    return cv2.warpAffine(img, m, (W, H), flags=cv2.INTER_LINEAR)


def over(a, b):
    return b + a * (1 - b[..., 3:] / 255)


def poly(pts, soft=3):
    m = np.zeros((H, W), np.uint8)
    cv2.fillPoly(m, [np.array(pts, np.int32) + PAD], 255)
    return cv2.GaussianBlur(m, (soft, soft), 0)[..., None].astype(np.float32) / 255


body, parts = src.copy(), []
for pts, hip, knee, reach, phase, near, bend in LEGS:
    leg = src * poly(pts)
    yy = np.arange(H, dtype=np.float32)[:, None, None] - PAD
    low = np.clip((yy - knee[1]) / 6 + .5, 0, 1)        # below the wrist or hock
    parts.append((leg * (1 - low), leg * low, hip, knee, reach, phase, near, bend))
    body *= 1 - poly(pts) * np.clip((yy - hip[1] - 8) / 14, 0, 1)   # the body keeps the top of the leg

n, lab, st, _ = cv2.connectedComponentsWithStats((body[..., 3] > 40).astype(np.uint8))
body *= (lab == 1 + int(np.argmax(st[1:, 4])))[..., None]  # loose drops of ice go

sheet = Image.new('RGBA', (CELL[0] * POSES, CELL[1]))
for i in range(POSES):
    t = i / POSES
    back, front = np.zeros_like(src), np.zeros_like(src)
    for up, low, hip, knee, reach, phase, near, bend in parts:
        a = 2 * math.pi * (t + phase)
        swing = SWING * math.cos(a) - reach
        lift = max(0., math.sin(a + math.pi))           # the half in which the paw travels forward
        leg = turn(over(turn(low, knee, -bend * lift), up), hip, swing + 7 * lift)
        deep = int(np.nonzero(leg[..., 3].max(1) > 120)[0][-1]) - (PAD + 361)
        if deep > 0:                                    # no paw sinks into the ground
            leg = np.roll(leg, -deep, 0)
        if near:
            front = over(front, leg)
        else:
            leg[..., :3] *= .62
            back = over(back, leg)
    bob = int(round(5 * math.cos(4 * math.pi * t)))
    fig = over(over(back, np.roll(body, bob, 0)), front)
    al = fig[..., 3:] / 255
    lum = (fig[..., :3] @ np.array([.3, .59, .11], np.float32))[..., None]
    night = np.array([15, 21, 31], np.float32) * al + lum * np.array([.26, .33, .42], np.float32)
    ex, ey = 70 + PAD, 108 + PAD + bob
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    glint = np.clip(1.3 - np.hypot(xx - ex, yy - ey) / 9, 0, 1)[..., None]
    night = night * (1 - glint) + np.array([236, 178, 88], np.float32) * glint * al
    shade = np.clip(1 - np.hypot((xx - PAD - 320) / 300, (yy - PAD - 362) / 26), 0, 1)[..., None] ** .7 * 105
    out = np.dstack([night, fig[..., 3]])
    out = over(np.dstack([np.zeros((H, W, 3), np.float32), shade]), out)
    rgb = out[..., :3] / np.maximum(out[..., 3:] / 255, 1e-3)
    pic = Image.fromarray(np.clip(np.dstack([rgb, out[..., 3]]), 0, 255).astype(np.uint8)).transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    sheet.paste(pic.resize(CELL, Image.Resampling.LANCZOS), (i * CELL[0], 0))
sheet.save(os.path.join(A, 'v-wolf.webp'), quality=86, method=6)
print(sheet.size, 'cell of', W, H)
