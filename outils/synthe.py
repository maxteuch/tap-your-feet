"""Instruments de synthèse partagés par les scripts de composition (numpy, scipy)."""
import numpy as np
from scipy.signal import butter, sosfilt

SR = 44100
rng = np.random.default_rng(7)

def hz(m): return 440 * 2 ** ((m - 69) / 12)
def filt(x, f, kind="low", o=2): return sosfilt(butter(o, f, kind, fs=SR, output="sos"), x, axis=0)
def fade(x, a=.002, r=.01):
    na, nr = int(a * SR), int(r * SR); x = x.copy()
    x[:na] *= np.linspace(0, 1, na); x[-nr:] *= np.linspace(1, 0, nr); return x

# ---------- instruments ----------
def additive(f, dur, bright=1.0, dark=0.0, top=12000, odd=False, phase=None):
    """Dent de scie à bande limitée ; `dark` fait décroître vite les aigus (= enveloppe de filtre)."""
    t = np.arange(int(dur * SR)) / SR
    y = np.zeros_like(t); k = 1
    while k * f < top and k <= 60:
        if not (odd and k % 2 == 0):
            ph = rng.uniform(0, 6.28) if phase is None else phase
            y += np.sin(2 * np.pi * k * f * t + ph) / k ** bright * np.exp(-t * dark * (k - 1))
        k += 1
    return y
def supersaw(f, dur, dark=0.0, top=11000, voices=7, spread=.011):
    L = 0; R = 0
    for i in range(voices):
        d = (i / (voices - 1) * 2 - 1)
        v = additive(f * (1 + d * spread), dur, 1.0, dark, top)
        L = L + v * (1 - .7 * d) ; R = R + v * (1 + .7 * d)
    return np.stack([L, R], 1) / voices
def adsr(n, a, d, s, r):
    t = np.arange(n) / SR; T = n / SR
    e = np.minimum(t / a, 1) * (s + (1 - s) * np.exp(-np.maximum(t - a, 0) / d))
    return e * np.clip((T - t) / r, 0, 1)

def kick():
    t = np.arange(int(.34 * SR)) / SR
    ph = 2 * np.pi * (48 * t + (170 / 38) * (1 - np.exp(-38 * t)) + (900/300)*(1-np.exp(-300*t)))
    y = np.sin(ph) * np.exp(-t * 8.5) * np.clip((.34 - t) / .06, 0, 1)
    click = filt(rng.normal(size=len(t)), 2500, "high") * np.exp(-t * 420) * .5
    return np.tanh(y * 2.4) * .95 + click
def clap():
    t = np.arange(int(.32 * SR)) / SR
    e = sum(np.exp(-np.maximum(t - d, 0) * 160) * (t >= d) for d in (0, .011, .021)) * .5 + np.exp(-t * 17) * .75
    y = sosfilt(butter(2, [900, 7500], "band", fs=SR, output="sos"), rng.normal(size=len(t))) * e
    return y + np.sin(2 * np.pi * 195 * t) * np.exp(-t * 32) * .5
def hat(decay, hp=7500):
    t = np.arange(int(min(.4, 6 / decay) * SR)) / SR
    return filt(rng.normal(size=len(t)), hp, "high", 4) * np.exp(-t * decay)
def tom(f):
    t = np.arange(int(.3 * SR)) / SR
    return np.sin(2 * np.pi * (f * t + 2.2 * (1 - np.exp(-30 * t)))) * np.exp(-t * 12)
def crash():
    t = np.arange(int(2.6 * SR)) / SR
    n = np.stack([filt(rng.normal(size=len(t)), 4200, "high") for _ in "LR"], 1)
    return n * np.exp(-t * 2.1)[:, None]

def pluck(m, dur=.42):
    y = additive(hz(m), dur, 1.0, 5.5, 9000, phase=0) + .5 * additive(hz(m) * 1.005, dur, 1, 7, 9000)
    return fade(y * np.exp(-np.arange(len(y)) / SR * 7), .001, .03) * .5
def bass(m, dur):
    n = int(dur * SR); t = np.arange(n) / SR
    y = additive(hz(m), dur, .95, 3.2, 3800, phase=0) + .6 * additive(hz(m) * 1.007, dur, .95, 3.6, 3000, phase=1)
    y = np.tanh(y * 1.5) * .55 + .5 * np.sin(2 * np.pi * hz(m) * t)
    return fade(y * adsr(n, .003, .25, .7, .02), .002, .012)
def lead(m, dur):
    x = supersaw(hz(m), dur, .9, 10000, 7, .009) + .45 * supersaw(hz(m + 12), dur, 2, 11000, 5, .007)
    sq = additive(hz(m), dur, 1.0, 1.2, 8000, odd=True, phase=0)
    x = x + .3 * sq[:, None]
    return x * adsr(len(x), .004, .16, .55, .05)[:, None]
def chord(notes, dur, a=.006, top=7000, dark=.5):
    x = sum(supersaw(hz(m), dur, dark, top, 5, .012) for m in notes) / len(notes) ** .7
    return x * adsr(len(x), a, .5, .8, .06)[:, None]
def piano(m, dur):
    y = additive(hz(m), dur + .6, 1.35, 2.2, 7000, phase=0) + .35 * additive(hz(m) * 1.003, dur + .6, 1.4, 2.6, 6000)
    e = np.exp(-np.arange(len(y)) / SR * 1.7)
    return fade(y * e, .002, .4) * .6
