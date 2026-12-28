"""Звук для видео-сторис: python3 audio.py most|ves <длительность, с> <выход.wav>. Всё синтезируется, чужой музыки нет."""
import sys
import wave

import numpy as np

SR = 44100
name, dur, out = sys.argv[1], float(sys.argv[2]), sys.argv[3]
mix = np.zeros(int((dur + 2) * SR))
rng = np.random.default_rng(5)


def add(t, s, v=1.0):
    i = int(t * SR)
    if 0 <= i < len(mix):
        n = min(len(s), len(mix) - i)
        mix[i:i + n] += s[:n] * v


def T(d):
    return np.arange(int(d * SR)) / SR


def hz(m):
    return 440 * 2 ** ((m - 69) / 12)


def pluck(m, d=1.0, bright=.5):
    """Струна Карплуса — Стронга."""
    n = int(SR / hz(m))
    buf = rng.uniform(-1, 1, n)
    for _ in range(int(3 * (1 - bright)) + 1):
        buf = (buf + np.roll(buf, 1)) / 2
    res = np.empty(int(d * SR))
    for i in range(0, len(res), n):
        k = min(n, len(res) - i)
        res[i:i + k] = buf[:k]
        buf = .994 * (buf + np.roll(buf, 1)) / 2
    return res * np.minimum(1, (d - T(d)[:len(res)]) * 12)


def mallet(m, d=.5):
    t = T(d)
    return (np.sin(2 * np.pi * hz(m) * t) + .35 * np.sin(2 * np.pi * hz(m) * 3.93 * t) * np.exp(-t * 30)) * np.exp(-t * 8) * np.minimum(1, t * 600)


def thud(d=.7, f=58):
    t = T(d)
    return np.sin(2 * np.pi * (f * t + 5 * (1 - np.exp(-t * 28)))) * np.exp(-t * 7) + .4 * rng.normal(0, 1, len(t)) * np.exp(-t * 60)


def noise(d, a=.01, smooth=3):
    s = rng.normal(0, 1, int(d * SR))
    s = np.convolve(s, np.ones(smooth) / smooth, 'same')
    t = T(d)[:len(s)]
    return s * np.minimum(1, t / a) * np.exp(-np.maximum(0, t - a) * 5 / d)


def whoosh(d=.5):
    s = rng.normal(0, 1, int(d * SR))
    s = np.convolve(s, np.ones(14) / 14, 'same')
    return s * np.sin(np.pi * np.linspace(0, 1, len(s))) ** 2


def slide(f0, f1, d):
    x = np.linspace(0, 1, int(d * SR))
    return np.sin(2 * np.pi * np.cumsum(f0 * (f1 / f0) ** x) / SR) * np.sin(np.pi * x) ** .5


def ping(m, d=1.6):
    t = T(d)
    return sum(np.sin(2 * np.pi * hz(m) * k * t) * v for k, v in ((1, 1), (2.76, .5), (5.4, .25))) * np.exp(-t * 4)


if name == "most":
    cuts = [0, 4.6, 12.0, 16.0, 22.6, 28.8]
    beat = .25                                                     # восьмые, 120 уд/мин
    chords = [(50, [62, 66, 69, 74]), (55, [62, 67, 71, 74]), (57, [61, 64, 69, 73]), (50, [62, 66, 69, 78])]
    mel = [0, 2, 1, 3, 2, 1, 2, 0]
    stop = (cuts[1] + 5.0, cuts[1] + 6.25)
    i = 0
    while i * beat < dur - 1.2:
        t = i * beat
        if not stop[0] < t < stop[1]:
            bass, ch = chords[(i // 8) % 4]
            if i % 4 == 0:
                add(t, pluck(bass - (0 if i % 8 == 0 else 5), .9, .1), .9)
            add(t, pluck(ch[mel[i % 8]], .7), .5)
            if i % 4 == 2:
                for m in ch[:3]:
                    add(t + .008 * (m % 5), pluck(m, .35), .22)
            add(t, noise(.09), .05 if i % 2 else .11)              # стук колёс
            add(t + beat / 2, noise(.05), .035)
        i += 1
    for m in (50, 62, 66, 69, 74):
        add(dur - 1.15, pluck(m, 2.4), .5)
    for c in cuts[1:]:
        add(c - .08, whoosh(.55), 1.1)
    add(stop[0] + .05, slide(520, 240, .4), .22)
    add(cuts[1] + 5.35, whoosh(.7), 1.3)
    add(cuts[1] + 5.98, thud(.5, 80), .5)
    for k in range(5):
        add(cuts[3] + 3.15 + .13 * k * (1 + .12 * k), ping(91 - k % 2, .5), .13)
    add(cuts[3] + 4.55, ping(86), .18)
    add(cuts[4] + .2, noise(1.3, .2, 2), .12)
    add(cuts[5] + 1.95, thud(.5), .8)
    add(cuts[0] + 1.25, slide(740, 735, .35) + slide(880, 874, .35), .06)
else:
    tB, tC, tD, tE, tF = 3.0, 6.6, 11.2, 16.6, 22.8
    beat = .15
    seq = [60, 67, 72, 67, 64, 72, 67, 76, 57, 64, 69, 64, 60, 69, 64, 72]
    i = 0
    while .55 + i * beat < dur - 1.0:
        t = .55 + i * beat
        quiet = any(h - .42 < t < h for h in (tC + .45, tD + 1.0, tE + 1.0))
        if not quiet:
            shift = 0 if (i // 32) % 2 == 0 else 5
            if not (tB + .2 < t < tC):
                add(t, mallet(seq[i % 16] + shift), .3 if i % 4 else .42)
            if i % 4 == 0:
                add(t, thud(.22, 52), .32)
            if i % 4 == 2:
                add(t, noise(.05), .07)
            if i % 8 == 0:
                add(t, pluck(seq[i % 16] - 24 + shift, .6, 0), .8)
        i += 1
    for t in (.55, tC + .45, tD + 1.0, tE + 1.0):
        add(t - .4, slide(900, 260, .4), .08)
        add(t, thud(.9), 1.5)
        add(t, noise(.35, .005, 6), .5)
    t = tB
    while t < tC - .2:                                             # трещотка рулетки
        add(t, mallet(84, .06), .4)
        t += 1 / 9
    for k in range(50):
        add(tC + .5 + (k * .022 if k < 25 else 1.3 + (k - 25) * .022), mallet(72 + k % 25, .12), .13)
    add(tC + 2.3, noise(1.0, .3, 20), .9)
    add(tD + 1.0, slide(180, 700, .9), .1)
    for k in range(24):
        add(tD + 2.3 + k * .035 + .4, thud(.12, 110), .3)
    add(tE + 1.3, slide(260, 780, 2.0), .06)
    add(tE + 3.3, ping(84), .12)
    add(tF, whoosh(.9), 1.2)
    for k, m in enumerate((72, 76, 79)):
        add(tF + 1.05 + k * .2, mallet(m, .6), .5)
    for m in (60, 67, 72, 76):
        add(dur - 1.0, mallet(m, 1.2), .35)

x = mix[:int(dur * SR)]
x = np.tanh(x * 1.1 / np.percentile(np.abs(x), 99.7)) * .8
x[-int(.25 * SR):] *= np.linspace(1, 0, int(.25 * SR))
with wave.open(out, "wb") as w:
    w.setparams((1, 2, SR, 0, "NONE", ""))
    w.writeframes((x * 32767).astype("<i2").tobytes())
