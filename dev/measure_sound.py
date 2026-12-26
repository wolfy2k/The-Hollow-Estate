"""Read numbers out of recordings of real players, for js/audio-players.js to build its sounds from (docs/SOUND.md).

The recordings are the VSCO 2 Community Edition (public domain, CC0): https://github.com/sgossner/VSCO-2-CE
Nothing of them is kept: only how loud each harmonic is over time, the noise between them, and how the modes of a drum ring.

  git clone --depth 1 --filter=blob:none --no-checkout https://github.com/sgossner/vsco-2-ce <dir>
  python dev/measure_sound.py <dir>            writes assets/snd/players.js (fetches only the ~150 recordings it needs)

Needs numpy, git and ffmpeg.
"""
import json, os, re, subprocess, sys
import numpy as np

RATE = 44100
CODE = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'  # 0 dB .. -94.5 dB in steps of 1.5
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
FIRST, MORE, TOP = 20, 20, 11000   # harmonics kept one by one, then groups up to TOP Hz
BANDS = np.geomspace(70, 12000, 21)  # noise bands
HELD = [0, .03, .06, .1, .16, .25, .4, .7]
STRUCK = [0, .012, .025, .04, .06, .085, .12, .16, .22, .3, .42, .6, .85]

S, B, W = 'Strings/', 'Brass/', 'Woodwinds/'
#   key: (kind, octave the names are off by, pattern of the file with {n} = note, {d} = strength, {t} = take, notes, strengths soft to loud, takes)
PLAN = {
    'cello': ('held', 12, S + 'Cello Section/susvib/susvib_{n}_{d}_1.wav', 'C1 E1 G1 B1 D2 F2 A2 C3', ['v1', 'v3'], ['']),
    'viola': ('held', 12, S + 'Viola Section/susvib/ViolaEns_susvib_{n}_{d}_1.wav', 'B2 D3 F3 A3', ['v1', 'v2'], ['']),
    'violins': ('held', 12, S + 'Violin Section/susVib/VlnEns_susVib_{n}_{d}.wav', 'C4 E4 G4', ['v1', 'v2'], ['']),
    'bass': ('held', 12, S + 'Solo Contrabass/SusVib/BKCtbss_SusVib_{n}_{d}_rr1.wav', 'F#0 A#0 D1 F#1', ['v1', 'v3'], ['']),
    'violin': ('held', 0, S + 'Solo Violin/Arco Vib/LLVln_ArcoVib_{n}_{d}.wav', 'C4 E4 G4 A4 C5 E5 A5', ['p', 'f'], ['']),
    'horn': ('held', 12, B + 'F Horn/sus/MOHorn_sus_{n}_{d}_1.wav', 'G1 A#1 D2 F2 A2 C3', ['v1', 'v3'], ['']),
    'flute': ('held', 12, W + 'Flute/expvib/LDFlute_expvib_{n}_v1_1.wav', 'C3 E3 A3 C4 E4', [''], ['']),
    'organ': ('held', None, 'Keys/Organ/{d}/Rode_Man3Open_{n}.wav', '01 07 13 19 25 31', ['Loud'], ['']),
    'pedal': ('held', None, 'Keys/Organ/{d}/Rode_Pedal_{n}.wav', '01 07 13', ['Loud'], ['']),
    'celloHit': ('struck', 12, S + 'Cello Section/spic/spic_{n}_{d}_{t}.wav', 'C1 E1 G1 B1 D2 F2 A2 C3', ['v1', 'v2'], ['RR1', 'RR2']),
    'bassHit': ('struck', 12, S + 'Solo Contrabass/Spic/BKCtbss_Spic_{n}_{d}_{t}.wav', 'F#0 A#0 D1 F#1', ['v1'], ['rr1', 'rr2']),
}
DRUMS = {'big': ['Percussion/BDrumNewhit_v3_rr1_Sum.wav', 'Percussion/BDrumNewhit_v6_rr1_Sum.wav'],
         'tenor': ['VSCO 1 Percussion/drums/tenor/tenor_higher/tenorH_mf_1.wav', 'VSCO 1 Percussion/drums/tenor/tenor_higher/tenorH_ff_1.wav']}

# things that are struck, for the effects: name -> (recording, seconds to keep)
THINGS = {'tube': ('Percussion/TB_hit_C4_v4_rr1.wav', 5), 'glock': ('Percussion/Glock/glock_medium_G5.wav', 2.4),
          'triangle': ('Percussion/Triangle6-Hit_v2_rr1_Sum.wav', 2), 'cymbal': ('VSCO 1 Percussion/varMetal/various/Fing_Cymb.wav', 2),
          'anvil': ('Percussion/Anvil_Hit1_v3_Sum.wav', 2), 'iron': ('Percussion/BrakeDrum1_Hammer_v3_Sum.wav', 1.6),
          'blade': ('Miscellania Raw/Misc 1/metal_hit4.wav', 1.6), 'glass': ('Miscellania Raw/Misc 1/glass_break3.wav', 1.2),
          'claves': ('Percussion/Claves1_Hit_v2_rr1_Sum.wav', .5), 'click': ('VSCO 1 Percussion/varWood/wood_click_f.wav', .5),
          'log': ('Percussion/LogDrumLo_MedM_v2_rr1_Sum.wav', .9), 'logHi': ('Percussion/LogDrumHi_MedM_v2_rr1_Sum.wav', .8)}


def code(db):
    return ''.join(CODE[int(np.clip(round(-v / 1.5), 0, 63))] for v in db)


def load(root, path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(root, path), '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, '<f4').astype(float)
    top = np.abs(x).max()
    at = int(np.argmax(np.abs(x) > .02 * top))
    return x[max(0, at - 60):] / top


def pitch(x, guess):
    """The pitch really played, near the one written (Hz)."""
    s = x[int(RATE * .1):int(RATE * 1.6)]
    n = 1 << 18
    m = np.abs(np.fft.rfft(s * np.hanning(len(s)), n))
    fr = np.arange(len(m)) * RATE / n
    best = max(np.geomspace(guess * .96, guess * 1.04, 240), key=lambda f: sum(np.interp(k * f, fr, m) for k in range(1, 9)))
    return float(best)


def spectra(x, f, hop=.005):
    """Loudness (mean square) of every harmonic, and of the noise per Hz between them, over time."""
    w = np.hanning(max(int(RATE * .045), int(RATE * 5 / f)))  # shorter, and the harmonics of a low note run into each other
    n = 1 << 14
    y = np.pad(x, (len(w) // 2, len(w)))
    p = np.array([np.abs(np.fft.rfft(y[i:i + len(w)] * w, n)) ** 2 for i in range(0, len(x), int(RATE * hop))]) * 2 / (n * (w ** 2).sum())
    fr = np.arange(p.shape[1]) * RATE / n
    k = np.arange(1, int(TOP / f) + 1)
    har, noi = np.zeros((len(p), len(k))), np.zeros((len(p), len(k)))
    for i, c in enumerate(k * f):
        q, g = (fr > c - f * .35) & (fr < c + f * .35), (fr > c + f * .42) & (fr < c + f * .58)
        noi[:, i] = p[:, g].mean(1)
        har[:, i] = np.maximum(p[:, q].sum(1) - noi[:, i] * q.sum(), 1e-14)
    # that window blurs the attack: bring the loudness of each moment back from a short one
    short = max(int(RATE * .012), int(RATE * 1.5 / f))
    ms = lambda z, size: np.array([(z[i:i + size] ** 2).mean() for i in range(0, len(x), int(RATE * hop))])
    sharp = ms(np.pad(x, (short // 2, short)), short)
    fix = np.clip((sharp + 1e-9) / ((har.sum(1) + noi.sum(1) * f / fr[1]) + 1e-9), .03, 4)[:, None]
    return har * fix, noi / fr[1] * fix, k * f


def groups(count):
    """Harmonics 1..FIRST alone, the others in MORE groups that grow."""
    if count <= FIRST:
        return [(i, i + 1) for i in range(count)]
    e = np.unique(np.round(np.geomspace(FIRST, count, MORE + 1)).astype(int))
    return [(i, i + 1) for i in range(FIRST)] + list(zip(e[:-1], e[1:]))


def frame(har, noi, at):
    """One moment as text: dB of the harmonics (groups: of one harmonic in it), then of the noise bands."""
    h = [10 * np.log10(har[a:b].mean() * 2 + 1e-12) / 1 for a, b in groups(len(har))]
    mid = np.sqrt(BANDS[:-1] * BANDS[1:])
    n = 10 * np.log10(np.interp(mid, at + (at[0] * .5), noi, left=noi[0] * .5, right=noi[-1] * .4) * (BANDS[1:] - BANDS[:-1]) + 1e-12)
    return np.array(h), n


def tone(x, f, kind):
    har, noi, at = spectra(x, f)
    pick = lambda t, wide: slice(max(0, int((t - wide) / .005)), max(1, int((t + wide) / .005) + 1))
    out = []
    times = HELD if kind == 'held' else [t for t in STRUCK if t < len(x) / RATE - .05]
    for t in times:
        s = pick(t, .02 if t > .1 else .004)
        out.append(frame(har[s].mean(0), noi[s].mean(0), at))
    if kind == 'held':  # four moments of the held part, all equally loud
        end = min(len(x) / RATE * .75, 4.2)
        held = [frame(har[pick(t, .16)].mean(0), noi[pick(t, .16)].mean(0), at) for t in np.linspace(1.1, end, 4)]
        level = lambda q: 10 * np.log10((10 ** (q[0] / 10)).sum())
        mean = np.mean([level(q) for q in held])
        out += [(h - level((h, n)) + mean, n - level((h, n)) + mean) for h, n in held]
    top = max(max(h.max(), n.max()) for h, n in out)
    return {'k': len(at), 'h': len(out[0][0]), 'v': '|'.join(code(h - top) + code(n - top) for h, n in out)}


BODY = [0, .01, .02, .03, .045, .06, .08, .1, .13, .17, .22, .3, .4, .55, .8, 1.2]


def body(x, top=600):
    """How loud everything under `top` is at the moments BODY (dB): a struck skin booms on for a moment before it rings out."""
    spec, half = np.fft.rfft(x), int(RATE * .0125)
    fr = np.fft.rfftfreq(len(x), 1 / RATE)
    low = np.pad(np.fft.irfft(spec * np.clip((top - fr) / 160, 0, 1), len(x)), (half, half))
    w = np.hanning(2 * half)
    part = [low[int(t * RATE):int(t * RATE) + 2 * half] for t in BODY]
    return [round(float(10 * np.log10((p ** 2 * w[:len(p)]).sum() / w.sum() + 1e-9)), 1) for p in part]


def drum(x, count=26, thing=False):
    """A drum: its modes [Hz, dB, seconds to a third] and the noise of stick and skin per band over time. thing = modes up to the top."""
    n, m = 1 << 17, int(RATE * .9)
    if thing:
        x = np.pad(x, (0, int(RATE * 1.5)))
    spec = np.abs(np.fft.rfft(x[:m] * np.exp(-np.arange(m) / RATE * 2), n))
    fr = np.arange(len(spec)) * RATE / n
    left = np.where((fr > (90 if thing else 30)) & (fr < (10800 if thing else 520)), spec, 0)
    if thing:  # only true peaks: the skirts of a strong mode are not modes
        q = int(5 / fr[1])
        top = np.lib.stride_tricks.sliding_window_view(np.pad(spec, q), 2 * q + 1).max(1)
        left = np.where(spec >= top, left, 0)
    w = np.hanning(int(RATE * (.05 if thing else .1)))
    modes, y = [], np.zeros(len(x))
    t = np.arange(len(x)) / RATE
    for _ in range(count):
        i = int(np.argmax(left))
        f = fr[i]
        r = max(4, int((max(f * .012, 14) if thing else max(f * .03, 4)) / fr[1]))
        left[max(0, i - r):i + r] = 0
        o = np.exp(-2j * np.pi * f * np.arange(len(w)) / RATE) * w
        c = np.array([(x[s:s + len(w)] * o).sum() * 2 / w.sum() for s in range(0, min(len(x) - len(w), RATE * 2), 882)])
        e = np.abs(c)
        j = max(6, int(np.argmax(e < e.max() * .04)) or len(e))
        slope, base = np.polyfit(np.arange(j) * .02, np.log(e[:j] + 1e-9), 1)
        tau = -1 / min(slope, -.4)
        modes.append([round(float(f), 1), round(float(20 * np.log10(np.exp(base) + 1e-9)), 1), round(float(tau), 3)])
    z = np.pad(x, (512, 1024))
    ww, rows, edges = np.hanning(1024), [], np.geomspace(150, 12000, 17)
    frq = np.arange(513) * RATE / 1024
    times = [0, .006, .012, .02, .03, .045, .065, .1, .15, .22, .35, .6, 1]
    for t in times:
        i = int(t * RATE)
        p = np.abs(np.fft.rfft(z[i:i + 1024] * ww)) ** 2 * 2 / (1024 * (ww ** 2).sum()) if i + 1024 < len(z) else np.zeros(513)
        rows.append([10 * np.log10((np.median if thing else np.mean)(np.interp(np.linspace(a, b, 24 if thing else 8), frq, p)) * (b - a) / frq[1] + 1e-12) for a, b in zip(edges[:-1], edges[1:])])
    return {'m': modes, 'b': body(x, 20000 if thing else 600), 'v': '|'.join(code(r) for r in rows)}


def main(root, only=''):
    want, jobs = [], []
    here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'snd')
    for key, (kind, off, path, notes, strengths, takes) in ({} if only else PLAN).items():
        for n in notes.split():
            for di, d in enumerate(strengths):
                for ti, t in enumerate(takes):
                    want.append(path.format(n=n, d=d, t=t))
                    jobs.append((key, kind, off, n, di, ti, want[-1]))
    want += [p for v in DRUMS.values() for p in v] + [p for p, _ in THINGS.values()]
    subprocess.run(['git', '-C', root, '-c', 'gc.auto=0', 'checkout', '-q', 'HEAD', '--', *want], check=True)
    out = {}
    for key, kind, off, n, di, ti, path in jobs:
        x = load(root, path)
        if off is None:  # the organ's keys are numbered from C
            midi = 35 + int(n) + (-12 if key == 'pedal' else 0)
        else:
            a = re.match(r'([A-G])(#?)(-?\d)', n)
            midi = NOTE[a[1]] + (a[2] == '#') + 12 * (int(a[3]) + 1) + off
        f = pitch(x, 440 * 2 ** ((midi - 69) / 12))
        e = tone(x, f, kind)
        cents = 1200 * np.log2(f / (440 * 2 ** ((midi - 69) / 12)))
        if abs(cents) > 45:
            print('  odd pitch', path, round(cents))
        out.setdefault(key, {'held': kind == 'held', 'notes': []})['notes'].append({'m': midi, 'd': di, 't': ti, **e})
    drums = {k: [drum(load(root, p)) for p in v] for k, v in DRUMS.items()}
    things = {k: {'s': s, **drum(load(root, p), 36, True)} for k, (p, s) in THINGS.items()}
    if only:  # the measured players and drums stay
        with open(os.path.join(here, 'players.js')) as h:
            old = json.loads(h.read().split('window.PLAYERS=')[1].rstrip().rstrip(';'))
        out, drums = old['tones'], old['drums']
    text = ('/* generated by dev/measure_sound.py from public-domain recordings (VSCO 2 CE, CC0): numbers only, no sound. Do not edit by hand */\n'
            + 'window.PLAYERS=' + json.dumps({'held': HELD, 'struck': STRUCK, 'body': BODY, 'tones': out, 'drums': drums, 'things': things}, separators=(',', ':')).replace('},{', '},\n{') + ';\n')
    os.makedirs(here, exist_ok=True)
    with open(os.path.join(here, 'players.js'), 'w', newline='\n') as h:
        h.write(text)
    print(f'{len(jobs)} notes, {sum(map(len, drums.values()))} drums, {len(things)} things -> assets/snd/players.js, {len(text) / 1000:.0f} kB')


if __name__ == '__main__':
    main(*sys.argv[1:3])  # a second word (things): measure only the struck things again
