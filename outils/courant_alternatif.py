"""« Courant alternatif » : électro mélodique, 126 BPM, la mineur.
Génère l'audio (mp3) ET la partition de notes (json) depuis la même grille.
Usage : python3 outils/courant_alternatif.py   (numpy, scipy, ffmpeg)
"""
import json, subprocess, pathlib
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve
from scipy.io import wavfile

SR = 44100
BPM = 126
BEAT = 60 / BPM
STEP = BEAT / 4            # double-croche
LEAD_IN = 0.5              # silence avant le 1er kick (sert de repère de synchro au jeu)
BARS = 56
OUT = pathlib.Path(__file__).resolve().parent.parent / "musiques/courant-alternatif"
rng = np.random.default_rng(7)
N = int((LEAD_IN + BARS * 4 * BEAT + 3) * SR)

def pos(bar, step=0): return LEAD_IN + (bar * 16 + step) * STEP
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def bus(): return np.zeros((N, 2))
def put(b, x, t, g=1.0, pan=0.0):
    i = int(round(t * SR)); n = min(len(x), N - i)
    if n <= 0: return
    a = (pan + 1) * np.pi / 4
    if x.ndim == 1: x = np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.2
    b[i:i + n] += x[:n] * g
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
KICK, CLAP, CH, OH, CR = kick(), clap(), hat(75), hat(14, 6500), crash()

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

# ---------- écriture ----------
F, G, A, C = [53, 57, 60, 64], [55, 59, 62, 67], [57, 60, 64, 67], [52, 55, 60, 64]
CH_DROP, ROOT_DROP = [F, G, A, C] * 2, [41, 43, 45, 48] * 2
CH_VERSE, ROOT_VERSE = [A, F, C, G] * 2, [45, 41, 48, 43] * 2
HOOK = [   # (pas, note, durée en pas)
 [(0,76,3),(3,76,3),(6,72,2),(8,81,3),(11,79,3),(14,76,2)],
 [(0,74,3),(3,74,3),(6,71,2),(8,79,3),(11,76,3),(14,74,2)],
 [(0,76,3),(3,76,3),(6,72,2),(8,81,3),(11,83,3),(14,84,2)],
 [(0,83,4),(4,79,4),(8,76,4),(12,74,2),(14,76,2)],
 [(0,76,3),(3,76,3),(6,72,2),(8,81,3),(11,79,3),(14,76,2)],
 [(0,74,3),(3,76,3),(6,79,2),(8,83,3),(11,81,3),(14,79,2)],
 [(0,81,2),(2,81,2),(4,84,2),(6,83,2),(8,81,2),(10,79,2),(12,76,4)],
 [(0,79,8),(8,76,2),(10,74,2),(12,72,2),(14,74,2)]]
VERSE = [
 [(0,69,4),(4,72,2),(6,76,4),(10,74,2),(12,72,4)],
 [(0,69,4),(4,72,2),(6,77,4),(10,76,2),(12,72,4)],
 [(0,67,4),(4,72,2),(6,76,4),(10,74,2),(12,72,4)],
 [(0,71,4),(4,74,2),(6,79,4),(10,76,2),(12,74,4)],
 [(0,69,4),(4,72,2),(6,76,4),(10,74,2),(12,72,4)],
 [(0,69,4),(4,72,2),(6,77,4),(10,76,2),(12,72,4)],
 [(0,67,4),(4,72,2),(6,76,4),(10,79,2),(12,76,4)],
 [(0,74,4),(4,71,2),(6,74,4),(10,76,2),(12,79,2),(14,80,2)]]
BREAK = [  # longues notes tenues
 [(0,76,12),(12,72,4)], [(0,74,12),(12,71,4)], [(0,72,12),(12,76,4)], [(0,79,8),(8,76,8)],
 [(0,76,12),(12,81,4)], [(0,79,12),(12,74,4)], [(0,76,8),(8,81,8)], [(0,83,12),(12,79,4)]]

# plan : (nom, 1re mesure, nb de mesures)
S = dict(intro=(0,4), verse=(4,8), build1=(12,4), drop1=(16,8), brk=(24,8), build2=(32,4), drop2=(36,8), drop3=(44,8), outro=(52,2))

drums, bassb, synth, wet = bus(), bus(), bus(), bus()
duck = np.ones(N)
def do_kick(t, g=1.0, depth=.8):
    put(drums, KICK, t, .92 * g)
    i = int(t * SR); n = int(.34 * SR); u = np.arange(n) / n
    c = 1 - depth * (1 - u) ** 1.6 * np.clip(1 - 0*u, 0, 1)
    m = min(n, N - i); duck[i:i + m] = np.minimum(duck[i:i + m], c[:m])
def groove(b, hats=2, claps=True, fill=False):
    for q in range(4):
        do_kick(pos(b, q * 4))
        if claps and q % 2: put(drums, CLAP, pos(b, q * 4), .55)
        if hats: put(drums, OH, pos(b, q * 4 + 2), .26, .15)
        if hats > 1:
            for s in range(4): put(drums, CH, pos(b, q * 4 + s) , (.2, .1, .13, .12)[s] , -.25)
    if fill:
        for s, f in ((12,190),(13,160),(14,130),(15,105)): put(drums, tom(f), pos(b, s), .5, (s-13.5)/3)

# intro
for b in range(4):
    for q in range(4): do_kick(pos(b, q*4), .95, .6)
    if b >= 2:
        for q in range(4): put(drums, OH, pos(b, q*4+2), .18, .15)
    for s, m, d in VERSE[b]: put(synth, pluck(m), pos(b, s), .24 + .04*b); put(wet, pluck(m), pos(b, s), .2)
    bs = pos(b); put(bassb, bass(ROOT_VERSE[b]-12, BEAT*3.8) * .5, bs, .5 if b >= 2 else 0)
# couplet
for i in range(8):
    b = 4 + i; groove(b, 1 if i < 4 else 2, True, i == 7)
    for s in (2,6,10,14) if i < 4 else (0,2,3,6,8,10,11,14): put(bassb, bass(ROOT_VERSE[i]-12, STEP*1.8), pos(b, s), .62)
    for s, m, d in VERSE[i]:
        put(synth, pluck(m, .5), pos(b, s), .62, -.12); put(wet, pluck(m, .5), pos(b, s), .34)
        if i >= 4: put(synth, pluck(m+12, .4), pos(b, s), .16, .3)
    put(synth, chord(CH_VERSE[i], BEAT*4, .05, 1800, .3), pos(b), .2)
# montées
def riser(b0, bars):
    d = bars*4*BEAT; n = int(d*SR); u = np.arange(n)/n
    x = np.stack([rng.normal(size=n) for _ in "LR"], 1); y = np.zeros_like(x); blk = 1024; zi = None
    for i in range(0, n, blk):
        sos = butter(2, [400*2**(3.6*u[i]), min(18000, 900*2**(4*u[i]))], "band", fs=SR, output="sos")
        if zi is None: zi = np.zeros((sos.shape[0], 2, 2))
        y[i:i+blk], zi = sosfilt(sos, x[i:i+blk], axis=0, zi=zi)
    put(synth, y * (u**2)[:, None], pos(b0), .34); put(wet, y * (u**2)[:, None], pos(b0), .12)
    ph = 2*np.pi*np.cumsum(220*2**(2*u))/SR
    put(synth, np.sin(ph)*u**2, pos(b0), .07)
def build(b0, hookbars):
    riser(b0, 4)
    for i in range(4):
        b = b0+i; last = i == 3
        for q in range(4 if not last else 2): do_kick(pos(b, q*4), .85, .6)
        step = (4,2,1,1)[i]
        for s in range(0, 16 if not last else 12, step): put(drums, CLAP, pos(b, s), .16 + .3*((i*16+s)/64))
        put(synth, chord(CH_DROP[4+i], BEAT*(4 if not last else 3), .02, 2200+1800*i, .3), pos(b), .26+.04*i)
        for s, m, d in hookbars[i]:
            if last and s >= 12: continue
            put(synth, pluck(m), pos(b, s), .38); put(wet, pluck(m), pos(b, s), .35)
build(12, HOOK[4:8]); build(32, HOOK[4:8])
# drops
def drop(b0, energy):
    put(drums, CR, pos(b0), .34)
    for i in range(8):
        b = b0+i; groove(b, 2, True, i == 7)
        if i == 4: put(drums, CR, pos(b), .2)
        r = ROOT_DROP[i]-12
        for s in range(16):
            if s % 4 == 0: continue
            up = 12 if s in (6, 14) or (energy > 1 and s in (3, 11)) else 0
            put(bassb, bass(r+up, STEP*.92), pos(b, s), .74 if s % 4 == 2 else .56)
        for s in ((0,3,6,8,11,14) if i % 4 != 3 else (0,4,8,12)):
            put(synth, chord(CH_DROP[i], STEP*2.2), pos(b, s), .36)
        for s, m, d in HOOK[i]:
            x = lead(m, STEP*d*.95); put(synth, x, pos(b, s), .56); put(wet, x, pos(b, s), .36)
            if energy > 1: y = lead(m+12, STEP*d*.8); put(synth, y, pos(b, s), .13); put(wet, y, pos(b, s), .14)
        if energy > 1:
            arp = [n+24 for n in CH_DROP[i]]
            for s in range(16): put(synth, pluck(arp[(s*3) % 4], .2), pos(b, s), .15, .6*(-1)**s)
drop(16, 1); drop(36, 1); drop(44, 2)
# pause mélodique
put(drums, CR, pos(24), .26)
for i in range(8):
    b = 24+i
    put(synth, chord(CH_DROP[i], BEAT*4.05, .12, 1500+250*i, .15), pos(b), .3)
    put(bassb, np.sin(2*np.pi*hz(ROOT_DROP[i]-12)*np.arange(int(BEAT*3.9*SR))/SR)*adsr(int(BEAT*3.9*SR), .03, 1, .8, .1), pos(b), .42)
    for k, s in enumerate(range(0, 16, 2)): p = pluck(CH_DROP[i][k % 4]+12, .35); put(synth, p, pos(b, s), .16, .5*(-1)**k); put(wet, p, pos(b, s), .12)
    for s, m, d in BREAK[i]: p = piano(m, d*STEP); put(synth, p, pos(b, s), .44); put(wet, p, pos(b, s), .42); put(synth, piano(m-12, d*STEP), pos(b, s), .16)
    if i >= 4:
        for q in range(4): do_kick(pos(b, q*4), .75, .45); put(drums, CH, pos(b, q*4+2), .22)
    else:
        put(drums, CLAP, pos(b, 8), .26); do_kick(pos(b), .7, .4)
# fin
groove(52, 2); groove(53, 1, True, True)
for i in (0, 1):
    for s, m, d in (HOOK[0], HOOK[6])[i]: x = lead(m, STEP*d*.9); put(synth, x, pos(52+i, s), .36); put(wet, x, pos(52+i, s), .3)
    put(synth, chord((F, G)[i], BEAT*4), pos(52+i), .26)
    for s in (2,3,6,7,10,11,14,15): put(bassb, bass((41,43)[i]-12, STEP*.92), pos(52+i, s), .65)
do_kick(pos(54)); put(drums, CR, pos(54), .4); put(drums, CLAP, pos(54), .5)
x = lead(81, 1.6)+lead(76, 1.6)*.7; put(synth, x*np.exp(-np.arange(len(x))/SR*2)[:, None], pos(54), .4); put(wet, x, pos(54), .4)
put(synth, chord(A, 1.8), pos(54), .34); put(bassb, bass(33, 1.2), pos(54), .7)

# ---------- mixage ----------
ti = np.arange(int(1.7*SR))/SR
ir = np.stack([filt(rng.normal(size=len(ti)), 6500)*np.exp(-ti*4.2) for _ in "LR"], 1); ir[:int(.012*SR)] = 0
ir /= np.sqrt((ir**2).sum(0))
rev = fftconvolve(filt(wet, 300, "high"), ir, axes=0)[:N]
dl = int(3*STEP*SR); ech = np.zeros_like(wet); src = filt(wet, 500, "high")
for k in range(1, 5):
    e = np.zeros_like(wet); e[dl*k:] = src[:-dl*k]; ech += (e if k % 2 else e[:, ::-1]) * .42**k * np.array([1, .6])
duck2 = duck[:, None]
mus = filt(synth + .5*rev + .55*ech, 170, "high")
mus = mus + .9*filt(mus, 1800, "high", 1)          # brillance : la mélodie doit passer sur un haut-parleur de téléphone
bassb = bassb.mean(1, keepdims=True) * np.ones((1, 2))
mix = drums*.8 + .5*filt(drums, 3000, "high", 1) + bassb*.42*duck2**1.3 + mus*1.35*duck2
mix = filt(mix, 28, "high"); mix *= 1.25/np.percentile(np.abs(mix), 99.7)
mix = np.tanh(mix*1.05); mix *= .93/np.abs(mix).max()
i0 = int(LEAD_IN*SR); mix[:i0] = 0
end = int((pos(54)+3.2)*SR); mix = mix[:end]; r = int(1.2*SR); mix[-r:] *= np.linspace(1, 0, r)[:, None]
wavfile.write("/tmp/ca.wav", SR, (mix*32767).astype(np.int16))
subprocess.run(["ffmpeg","-v","error","-y","-i","/tmp/ca.wav","-b:a","192k","-metadata","title=Courant alternatif",str(OUT/"audio.mp3")], check=True)

# ---------- partition ----------
# note = [temps, piste(0 gauche / 1 droite), durée tenue]
def chart(level):
    notes = []; hand = [0]
    def tap(b, s, ln=None, hold=0):
        if ln is None: ln = hand[0]; hand[0] ^= 1
        else: hand[0] = 1-ln
        notes.append([round(pos(b, s), 4), ln, round(hold*STEP, 4)])
    def both(b, s): notes.extend([[round(pos(b, s), 4), 0, 0], [round(pos(b, s), 4), 1, 0]])
    def melody(b, bar, i, dbl=()):
        for s, m, d in bar:
            if level == 0 and s not in (0, 8): continue
            if s in dbl: both(b, s)
            else: tap(b, s)
    for b in range(1, 4):                                  # intro : la grosse caisse
        for s in ((0, 8) if level < 2 else (0, 4, 8, 12)): tap(b, s)
    for i in range(8):                                     # couplet : la mélodie
        melody(4+i, VERSE[i], i, (0,) if i in (4, 6) and level else ())
    for b0 in (12, 32):                                    # montées
        for i in range(3):
            st = ((8,8,4), (4,4,2), (4,2,2))[level][i]
            for s in range(0, 16, st): tap(b0+i, s)
        if level == 0: tap(b0+3, 0); both(b0+3, 8)
        elif level == 1: [tap(b0+3, s) for s in (0,2,4,6,8)]; 
        else: [tap(b0+3, s) for s in range(0, 11)]
    for i in range(8):                                     # drop 1 : le refrain
        melody(16+i, HOOK[i], i, (0,) if (i % 2 == 0 and level) or i % 4 == 0 else ())
    for i in range(8):                                     # pause : notes tenues
        ln = i % 2; h = BREAK[i][0][2]; b = 24+i
        tap(b, 0, ln, h-2)
        if level == 0: continue
        if h == 12:
            for s in ((4, 8) if level == 1 else (4, 6, 8, 10) if i % 2 else (2, 4, 8, 10)): tap(b, s, 1-ln)
            tap(b, 12, 1-ln if level == 1 else ln)
        else: tap(b, 8, 1-ln, 6); level == 2 and tap(b, 12, ln)
    for i in range(8):                                     # drop 2 : les deux pieds
        if i % 2 == 0: melody(36+i, HOOK[i], i, (0, 8) if level else (0,))
        elif i == 7: melody(43, HOOK[7], 7)
        else: melody(36+i, HOOK[i], i)
    for i in range(8):                                     # drop 3 : plus vite
        b = 44+i
        if level == 0: [tap(b, s) for s in (0, 4, 8, 12)[:(4 if i % 2 else 3)]]
        elif level == 1:
            if i % 4 == 3: [tap(b, s) for s in (0, 4, 8, 10, 12, 14)]
            else: melody(b, HOOK[i], i, (0,) if i % 4 == 0 else ())
        else:
            steps = [s for s, _, _ in HOOK[i]]
            extra = {0:(4,), 1:(12,), 2:(4, 12), 3:(2, 6, 10), 4:(4,), 5:(4, 12), 6:(13, 14, 15), 7:(4, 6)}[i]
            for s in sorted(set(steps) | set(extra)): tap(b, s)
    for i in (0, 1): melody(52+i, (HOOK[0], HOOK[6])[i], i)
    both(54, 0)
    notes.sort(); return notes
def sec(b, s=0): return round(pos(b, s), 3)
P, T, O, V = "rose", "turquoise", "orange", "violet"
banners = [[0, "Warm up!", V], [sec(4), "Catch the beat!", V], [sec(12), "Get ready…", T], [sec(14), "Quick feet!", O], [sec(16), "Drop it!", P]]
banners += [[sec(20), "Tap your feet!", V]]
banners += [[sec(24+i) - (BEAT if i else 0), ("Hold left", "Hold right")[i % 2], (P, T)[i % 2]] for i in range(8)]
banners += [[sec(32), "Get ready…", T], [sec(34), "Quick feet!", O], [sec(36), "Both feet!", O], [sec(44), "Faster!", P], [sec(52), "Big finish!", O]]
data = dict(titre="Courant alternatif", style="Électro mélodique", bpm=BPM, repere=LEAD_IN, duree=round(end/SR, 2), fin=sec(54),
            bannieres=banners, niveaux=dict(facile=chart(0), normal=chart(1), difficile=chart(2)))
(OUT/"partition.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
for k, v in data["niveaux"].items():
    for ln in (0, 1):   # contrôle : pas de chevauchement sur une même piste
        l = [n for n in v if n[1] == ln]
        for a, b in zip(l, l[1:]): assert b[0] - a[0] - a[2] > .1, (k, a, b)
    print(k, len(v), "notes, écart mini même piste", round(min(b[0]-a[0] for ln in (0,1) for l in [[n for n in v if n[1]==ln]] for a, b in zip(l, l[1:])), 3))
print("durée", data["duree"])
