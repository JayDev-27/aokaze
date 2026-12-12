import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io.wavfile import write

R = 48000
N = 56 * R
mix = np.zeros((N, 2))
rng = np.random.default_rng(25)
pi = np.pi
sn = np.sin
ex = np.exp


def add(s, y, g, p=0):
    k = round(s * R)
    if k >= N:
        return
    z = y[: N - k] * g
    mix[k : k + len(z), 0] += z * np.sqrt(1 - p)
    mix[k : k + len(z), 1] += z * np.sqrt(1 + p)


def arr(d):
    return np.arange(int(R * d)) / R


def noise(t, f=700, lo=80):
    return sosfilt(
        butter(2, [lo, f], fs=R, btype="bandpass", output="sos"),
        rng.normal(size=len(t)),
    )


def note(s, n, d, vol, pan=0, kind="harp"):
    f = 440 * 2 ** ((n - 69) / 12)
    t = arr(d + (0.68 if kind in ["flute", "bass", "bow"] else 1.5))
    a = 2 * pi * t * f
    rel = np.maximum(t - d, 0)
    if kind == "bow":
        w = sn(t * 35 + 0.33) * 0.15
        y = (
            sn(a * 1.003 + w)
            + sn(a * 0.997 - w)
            + sn(a * 1.0004)
            + 0.65 * sn(a * 2 + w)
            + 0.3 * sn(a * 3 - w)
            + 0.15 * sn(a * 4.012)
            + 0.12 * sn(a * 5.008 + w)
        ) * 0.36
        y *= (1 - ex(-6 * t)) * ex(-6 * rel)
    elif kind == "bass":
        y = (
            (sn(a) + 0.34 * sn(a * 2) + 0.13 * sn(a * 3) * ex(-3 * t))
            * (1 - ex(-26 * t))
            * ex(-0.62 * t - 13 * rel)
        )
    elif kind == "flute":
        ph = (
            a
            + np.minimum(t * 3, 1) * (0.3 * sn(t * 32) + 0.027 * sn(t * 72))
            + 0.68 * ex(-t * 26)
        )
        y = (
            (
                sn(ph)
                + 0.17 * sn(2 * ph + 0.3)
                + 0.087 * sn(3 * ph)
                + 0.035 * sn(4 * ph)
                + 0.072 * noise(t, 4600, 900)
            )
            * (1 - ex(-42 * t))
            * (0.84 + 0.07 * sn(t * 32) + 0.18 * ex(-5 * t))
            * ex(-15 * rel)
        )
    elif kind == "bell":
        y = (
            (
                sn(a)
                + 0.3 * sn(a * 2.008) * ex(-t * 4)
                + 0.27 * sn(a * 3.94) * ex(-6 * t)
                + 0.09 * sn(a * 5.3) * ex(-9 * t)
            )
            * (1 - ex(-800 * t))
            * ex(-t * 1.86 - 4 * rel)
        )
    else:
        y = (
            (
                sn(a)
                + 0.42 * sn(a * 1.0012)
                + 0.5 * sn(a * 2.001 + 0.1) * ex(-2.3 * t)
                + 0.23 * sn(a * 3.004) * ex(-t * 4)
                + 0.12 * sn(a * 4.013) * ex(-t * 5)
                + 0.08 * sn(a * 5.03) * ex(-t * 9)
                + 0.11 * noise(t, 4200, 340) * ex(-t * 70)
            )
            * (1 - ex(-365 * t))
            * ex(-t * (1.43 + f / 580) - rel * 6)
        )
    y[-600:] *= np.linspace(1, 0, 600)
    add(s, y, vol, pan)


chords = {
    "D": [38, 57, 62, 66, 69, 76],
    "G": [31, 55, 59, 62, 69, 74],
    "A": [33, 52, 57, 61, 64, 71],
    "B": [35, 54, 59, 62, 66, 73],
    "F": [30, 54, 57, 61, 64, 69],
    "E": [40, 55, 59, 62, 66, 71],
    "S": [33, 52, 57, 62, 64, 69],
    "I": [42, 57, 62, 66, 69, 74],
}
prog = "DGAS DIBF GESA BFGS EAGI GABD GS DD".replace(" ", "")
for j, ch in enumerate(prog):
    s = 2 * j
    c = chords[ch]
    soft = 14 <= j < 17
    if j == 27:
        break
    g = 0.78 if j < 3 else 0.67 if soft else 1.12 if 21 <= j < 26 else 0.93
    for k, n in enumerate(c[1:5]):
        note(
            s, n, 1.94 if j != 26 else 3, 0.045 * g, [-0.65, 0.33, -0.21, 0.6][k], "bow"
        )
    if not soft:
        note(s, c[0], 1.68 if j != 26 else 3, 0.124 * g, 0, "bass")
        note(s + 0.99, c[0] + 12, 0.61, 0.04, -0.15, "bass")
    for k, h in enumerate(([1, 2, 3, 5, 4, 3, 2, 3], [1, 3, 4, 2, 5, 4, 3, 2])[j % 2]):
        if soft and k % 2:
            continue
        note(
            s + k * 0.25 + rng.random() * 0.009,
            c[h],
            0.8 if j != 26 else 2.4,
            g * (0.067 if k % 2 == 0 else 0.045),
            -0.44 + 0.12 * h,
        )
        if k in (2, 5) and j in [0, 1, 2, 14, 15, 16, 18, 19, 20, 25, 26]:
            note(s + k * 0.25, c[h] + 12, 1, 0.023, 0.45, "bell")
    if 4 <= j < 14 or 17 <= j <= 25:
        for k in [0, 2, 3.5] if j in [11, 12, 13, 21, 22, 23, 24] else [0, 2]:
            t = arr(0.68)
            add(
                s + 0.5 * k,
                sn(2 * pi * (58 * t + 1.79 * (1 - ex(-t * 36))))
                * ex(-8 * t)
                * (1 - ex(-200 * t)),
                0.14 * g,
            )
        for k in [1, 3]:
            t = arr(0.32)
            add(
                s + 0.5 * k,
                0.52 * noise(t, 6500, 750) * ex(-16 * t)
                + 0.37 * sn(t * 1150) * ex(-33 * t),
                0.088,
                0.11,
            )
        for k in range(8):
            t = arr(0.16)
            add(
                s + 0.25 * k,
                noise(t, 12500, 6300) * ex(-37 * t),
                0.023 if k % 2 else 0.01,
                -0.43 if k % 2 else 0.47,
            )
# Melodic phrases in beats
lines = [
    "74:2 69 76",
    "78:1.5 76:.5 74 71",
    "73:3 69:.5 71:.5",
    "74:2 76 73",
    "69 74 76 78",
    "81:1.5 78:.5 76 74",
    "71:1.5 74:.5 78 81",
    "80:2 76 73",
    "74 71 69 67",
    "71:1.5 74:.5 76:2",
    "81:1.5 79:.5 78 74",
    "76:2 73 69",
    "71 74 78 81",
    "80:2 76 73",
    "74:3 71",
    "69:2 64:2",
    "67:2 71 74",
    "73 76 81:2",
    "83:1.5 81:.5 79 78",
    "76:1.5 74:.5 69:2",
    "71 74 79 81",
    "85:1.5 83:.5 81 76",
    "78 81 83:1.5 81:.5",
    "78:2 76 74",
    "79:1.5 78:.5 74 71",
    "69 74 76:1.5 73:.5",
    "74:5",
]
for j, line in enumerate(lines):
    beat = 0
    for val in line.split():
        n = int(val.split(":")[0])
        d = float(val.split(":")[1]) if ":" in val else 1
        s = 2 * j + 0.5 * beat
        beat += d
        note(s, n, 0.48 * d, 0.079 if j < 4 or j in [14, 15, 16, 26] else 0.052, 0.08)
        if 3 <= j < 14 or 17 <= j < 26:
            note(s + 0.017, n, 0.46 * d, 0.084 if n < 81 else 0.064, -0.12, "flute")
        if (j < 4 or j >= 18 or 14 <= j <= 16) and d > 1:
            note(s + 0.013, n + 12, 1.2, 0.031, 0.21, "bell")
for s, notes in [
    (10.43, [74, 78, 81]),
    (13.27, [74, 81, 86]),
    (18.12, [79, 83, 86]),
    (41.57, [79, 83, 86, 93]),
    (44.6, [78, 83, 86, 90]),
    (53, [81, 86, 90]),
]:
    for j, n in enumerate(notes):
        note(s + 0.078 * j, n, 1.45, 0.053, 0.3 - j * 0.2, "bell")
for s in [0.1, 2.5, 8, 22.5, 29, 34, 36, 45, 48, 50.5, 53]:
    t = arr(2.25)
    z = (
        noise(t, 1200, 170) * ex(-(((t - 0.78) / 0.43) ** 2))
        + noise(t, 4100, 1100) * ex(-(((t - 0.84) / 0.37) ** 2)) * 0.12
    )
    add(max(0, s - 0.83), z, 0.165)
for i in [0, 1]:
    t = arr(2.85)
    ir = rng.normal(size=len(t)) * ex(-t * 2.44) * (1 - ex(-t * 53))
    ir[:1100] = 0
    ir /= np.linalg.norm(ir)
    mix[:, i] += fftconvolve(mix[:, i], ir)[:N] * 0.32
mix = np.tanh(mix * 2.2) * 0.9
mix[-int(R * 2) :] *= np.linspace(1, 0, int(R * 2))[:, None] ** 1.35
write("theme.wav", R, (mix * 32767).astype(np.int16))
