"""Draw dev/walk/guide.png: a 12-frame walk-cycle mannequin (4 x 3 grid, side view facing right) to attach to Gemini
as a pose guide. RED = the near leg (closer to the viewer), BLUE = the far leg; arms swing opposite to the legs, the
head stays nearly level. Frame 1: red leg in front (contact), 4: passing, 7: blue leg in front, 10: passing.
usage: python dev/walk_guide.py"""
import math

from PIL import Image, ImageDraw, ImageFont

CELL, COLS, ROWS, N = 400, 4, 3, 12
THIGH, SHIN, FOOT = 78, 76, 30
NEAR, FAR, BODY, ARM_N, ARM_F = (214, 40, 40), (40, 90, 214), (110, 110, 110), (240, 140, 140), (140, 170, 240)


def leg(t):
    """(hip angle, knee flex) in degrees at gait phase t (0 = this leg's heel strike, in front)."""
    hip = 26 * math.cos(2 * math.pi * t)
    if t < .5:
        knee = 12 * math.sin(math.pi * t / .5)                 # stance: a slight bend mid-stance
    else:
        knee = 8 + 57 * math.sin(math.pi * (t - .5) / .5) ** 1.3   # swing: the foot clears the ground
    return hip, knee


def joints(hx, hy, t):
    hip, knee = leg(t)
    a = math.radians(hip)
    kx, ky = hx + THIGH * math.sin(a), hy + THIGH * math.cos(a)
    b = math.radians(hip - knee)
    ax, ay = kx + SHIN * math.sin(b), ky + SHIN * math.cos(b)
    f = 0 if t < .5 else min(1, (knee - 8) / 30)   # flat on the ground in stance, hanging off the shin in swing
    fa = (1 - f) * math.pi / 2 + f * (b + math.pi / 2 - .25)
    return (hx, hy), (kx, ky), (ax, ay), (ax + FOOT * math.sin(fa), ay + FOOT * math.cos(fa))


def lowest(t):
    return max(joints(0, 0, t)[2][1], joints(0, 0, (t + .5) % 1)[2][1])


def draw_leg(d, pts, col):
    d.line(pts, fill=col, width=16, joint='curve')
    for p in pts[:3]:
        d.ellipse((p[0] - 8, p[1] - 8, p[0] + 8, p[1] + 8), fill=col)


def frame(d, ox, oy, i, font):
    t = i / N
    ground = oy + CELL - 40
    drop = max(lowest(k / N) for k in range(N))
    hy = ground - drop - 2 * (lowest(t) - min(lowest(k / N) for k in range(N))) / 3   # a third of the natural bob
    hx = ox + CELL / 2 - 10
    far, near = joints(hx, hy, (t + .5) % 1), joints(hx, hy, t)
    sh = (hx + 8, hy - 120)
    swing = math.radians(-24 * math.cos(2 * math.pi * t))         # the near arm swings against the near leg
    d.line([sh, (sh[0] + 70 * math.sin(-swing), sh[1] + 70 * math.cos(swing))], fill=ARM_F, width=12)
    draw_leg(d, far, FAR)
    d.line([(hx, hy), sh], fill=BODY, width=30)
    d.ellipse((sh[0] - 22, sh[1] - 66, sh[0] + 26, sh[1] - 18), fill=BODY)
    d.polygon([(sh[0] + 26, sh[1] - 46), (sh[0] + 40, sh[1] - 40), (sh[0] + 26, sh[1] - 34)], fill=BODY)   # nose: facing
    draw_leg(d, near, NEAR)
    d.line([sh, (sh[0] + 70 * math.sin(swing), sh[1] + 70 * math.cos(swing))], fill=ARM_N, width=12)
    d.line([(ox + 20, ground + 1), (ox + CELL - 20, ground + 1)], fill=(170, 170, 170), width=2)
    d.text((ox + 14, oy + 10), str(i + 1), fill=(60, 60, 60), font=font)


def main():
    im = Image.new('RGB', (CELL * COLS, CELL * ROWS), (255, 255, 255))
    d = ImageDraw.Draw(im)
    try:
        font = ImageFont.truetype('arial.ttf', 36)
    except OSError:
        font = ImageFont.load_default()
    for i in range(N):
        frame(d, (i % COLS) * CELL, (i // COLS) * CELL, i, font)
    im.save('dev/walk/guide.png')
    print('dev/walk/guide.png')


if __name__ == '__main__':
    main()
