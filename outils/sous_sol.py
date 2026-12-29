"""« Sous-sol » : techno lourde et mélodique, 136 BPM, sol mineur. Génère audio.mp3 et partition.json.
Usage : python3 outils/sous_sol.py
"""
import json, subprocess, pathlib
import numpy as np
from scipy.signal import fftconvolve
from scipy.io import wavfile
from synthe import *

BPM, LEAD_IN, BARS = 136, 0.5, 63
BEAT = 60 / BPM; STEP = BEAT / 4
OUT = pathlib.Path(__file__).resolve().parent.parent / "musiques/sous-sol"
N = int((LEAD_IN + BARS*4*BEAT + 3)*SR)
def pos(b, s=0): return LEAD_IN + (b*16 + s)*STEP
def bus(): return np.zeros((N, 2))
def put(b, x, t, g=1.0, pan=0.0):
    i = int(round(t*SR)); n = min(len(x), N-i)
    if n <= 0: return
    if x.ndim == 1: a = (pan+1)*np.pi/4; x = np.stack([x*np.cos(a), x*np.sin(a)], 1)*1.2
    b[i:i+n] += x[:n]*g

# ---------- sons propres à ce morceau ----------
def gros_kick():
    t = np.arange(int(.40*SR))/SR
    ph = 2*np.pi*(49*t + (210/42)*(1-np.exp(-42*t)) + 3.2*(1-np.exp(-320*t)))
    y = np.tanh(np.sin(ph)*np.exp(-t*6)*4.2)                       # saturation = impact audible sur téléphone
    y *= np.exp(-t*3.5)*np.clip((.40-t)/.08, 0, 1)
    return y*.95 + filt(rng.normal(size=len(t)), 2200, "high")*np.exp(-t*300)*.55
def basse(m, dur, brillance=1.0):
    n = int(dur*SR); t = np.arange(n)/SR; f = hz(m)
    y = additive(f, dur, .8, 2.2/brillance, 2600, phase=0) + .7*additive(f*1.006, dur, .8, 2.4/brillance, 2200, phase=1)
    y = np.tanh(y*2.6)*.6 + .6*np.sin(2*np.pi*f*t)
    return fade(filt(y, 1500)*adsr(n, .003, .12, .6, .02), .002, .012)
def acide(m, dur=.3, ouvert=1.0):
    f = hz(m); y = additive(f, dur, .75, 7/ouvert, 7000, phase=0); t = np.arange(len(y))/SR
    y += .5*np.sin(2*np.pi*f*6*t)*np.exp(-t*30)                    # petite résonance
    return fade(np.tanh(y*1.8)*np.exp(-t*6), .001, .03)*.5
def meneur(m, dur):
    x = supersaw(hz(m), dur, 1.2, 9500, 7, .008) + .5*supersaw(hz(m-12), dur, 1.2, 7000, 5, .008)
    car = additive(hz(m), dur, .9, 1.5, 8500, odd=True, phase=0)
    return np.tanh((x + .4*car[:, None])*1.1)*adsr(len(x), .003, .14, .5, .04)[:, None]
KICK, CLAP, CH, OH, CR = gros_kick(), clap(), hat(80, 8000), hat(16, 6800), crash()

# ---------- écriture ----------
Gm, Bb, Fa, Cm, Re, Eb = [55,58,62,67], [53,58,62,65], [53,57,60,65], [55,60,63,67], [54,57,62,66], [55,58,63,67]
ACC, RAC = [Gm,Gm,Bb,Fa,Gm,Gm,Cm,Re], [31,31,34,29,31,31,36,38]
g1 = [(0,79,2),(2,79,1),(3,82,3),(6,81,2),(8,79,2),(10,79,1),(11,74,3),(14,77,2)]
g2 = [(0,79,2),(2,79,1),(3,82,3),(6,84,2),(8,86,2),(10,84,1),(11,82,3),(14,81,2)]
HOOK = [g1, g2,
 [(0,82,2),(2,82,1),(3,86,3),(6,84,2),(8,82,2),(10,82,1),(11,77,3),(14,79,2)],
 [(0,81,4),(4,84,4),(8,81,2),(10,77,1),(11,79,3),(14,81,2)], g1, g2,
 [(0,87,2),(2,87,1),(3,86,3),(6,84,2),(8,82,2),(10,84,1),(11,79,3),(14,82,2)],
 [(0,81,4),(4,78,4),(8,74,2),(10,78,2),(12,81,2),(14,84,2)]]
MOTIF = [[(0,67,3),(3,67,3),(6,70,4),(10,69,2),(12,62,4)], [(0,67,3),(3,67,3),(6,72,4),(10,70,2),(12,69,4)],
         [(0,70,3),(3,70,3),(6,74,4),(10,72,2),(12,65,4)], [(0,69,3),(3,69,3),(6,72,4),(10,70,2),(12,69,4)]]*2
ACC_P, RAC_P = [Eb,Fa,Gm,Gm,Cm,Eb,Fa,Re], [39,41,43,43,36,39,41,38]
PAUSE = [[(0,79,12),(12,77,4)], [(0,81,12),(12,84,4)], [(0,82,12),(12,79,4)], [(0,74,8),(8,77,8)],
         [(0,84,12),(12,82,4)], [(0,87,12),(12,86,4)], [(0,84,8),(8,81,8)], [(0,78,12),(12,81,4)]]

drums, low, synth, wet, grond = bus(), bus(), bus(), bus(), bus()
duck = np.ones(N)
def frappe(t, g=1.0, prof=.92, rumble=True):
    put(drums, KICK, t, g); put(grond, KICK, t, g if rumble else 0)
    i = int(t*SR); n = min(int(.30*SR), N-i); u = np.arange(n)/int(.30*SR)
    duck[i:i+n] = np.minimum(duck[i:i+n], 1-prof*(1-u)**1.4)
def rythme(b, clap_=True, ch=True, ride=False, fill=False):
    for q in range(4):
        if not (fill and q == 3): frappe(pos(b, q*4))
        put(drums, OH, pos(b, q*4+2), .34, .12)
        if clap_ and q % 2: put(drums, CLAP, pos(b, q*4), .62)
        if ch:
            for s in (1, 3): put(drums, CH, pos(b, q*4+s), .2, -.3)
        if ride: put(drums, OH, pos(b, q*4), .13, -.35); put(drums, CH, pos(b, q*4+2), .22, .35)
    if fill:
        for s, f in ((12,170),(13,170),(14,125),(15,95)): put(drums, np.tanh(tom(f)*2.5), pos(b, s), .55, (s-13.5)/3)
def roule(b, r, br=1.0, g=.8):                                      # basse roulante entre les kicks
    for q in range(4):
        for s, a in ((1,.62),(2,1),(3,.8)): put(low, basse(r + (12 if (q, s) in ((1,3),(3,2)) else 0), STEP*.95, br), pos(b, q*4+s), g*a)
def montee(b0, bars=4):
    n = int(bars*4*BEAT*SR); u = np.arange(n)/n; x = np.stack([rng.normal(size=n) for _ in "LR"], 1); y = np.zeros_like(x); zi = None
    for i in range(0, n, 1024):
        sos = butter(2, [350*2**(3.8*u[i]), min(17000, 900*2**(4*u[i]))], "band", fs=SR, output="sos")
        if zi is None: zi = np.zeros((sos.shape[0], 2, 2))
        y[i:i+1024], zi = sosfilt(sos, x[i:i+1024], axis=0, zi=zi)
    put(synth, y*(u**2)[:, None], pos(b0), .4); put(synth, np.sin(2*np.pi*np.cumsum(196*2**(2*u))/SR)*u**2, pos(b0), .09)
def mel(b, notes, f, g, r):
    for s, m, d in notes: x = f(m, STEP*d*.95); put(synth, x, pos(b, s), g); put(wet, x, pos(b, s), r)

for b in range(4):                                                  # intro
    for q in range(4): frappe(pos(b, q*4)); b and put(drums, OH, pos(b, q*4+2), .1*b, .12)
    if b >= 2: roule(b, 31, .5, .5)
    mel(b, MOTIF[b], lambda m, d: acide(m-12, .3, .5+.2*b), .3, .2)
for i in range(8):                                                  # couplet
    b = 4+i; rythme(b, True, i >= 4, False, i == 7); roule(b, RAC[i], .7+.05*i)
    mel(b, MOTIF[i], lambda m, d: acide(m, .34, .8+.12*i), .5, .34)
    if i >= 4: mel(b, MOTIF[i], lambda m, d: acide(m-12, .3, 1), .28, .1)
def prepa(b0):                                                      # montées
    montee(b0)
    for i in range(4):
        b = b0+i; fin = i == 3
        for q in range(4 if not fin else 2): frappe(pos(b, q*4), .85, .7, i < 2)
        for s in range(0, 12 if fin else 16, (4,2,1,1)[i]): put(drums, CLAP, pos(b, s), .16+.4*((i*16+s)/64))
        put(synth, chord(ACC[4+i], BEAT*(3 if fin else 4), .02, 1600+1700*i, .3), pos(b), .26+.05*i)
        mel(b, [n for n in HOOK[4+i] if not (fin and n[0] >= 12)], lambda m, d: acide(m-12, .3, 1+.5*i), .5, .35)
prepa(12); prepa(40)
def lache(b0, force):                                               # refrains
    put(drums, CR, pos(b0), .42)
    for i in range(8):
        b = b0+i; rythme(b, True, True, force > 0, i == 7); roule(b, RAC[i], 1.1)
        for s in ((3,6,11,14) if i % 4 != 3 else (0,4,8,12)): put(synth, chord(ACC[i], STEP*1.8, .004, 6500, 2), pos(b, s), .36)
        mel(b, HOOK[i], meneur, .62, .3)
        if force > 1:
            mel(b, HOOK[i], lambda m, d: lead(m+12, d*.8), .15, .14)
            for s in range(16): put(synth, acide(ACC[i][(s*3) % 4]+12, .16, 1.4), pos(b, s), .13, .6*(-1)**s)
lache(16, 0); lache(24, 1); lache(44, 1); lache(52, 2)
put(drums, CR, pos(32), .3)
for i in range(8):                                                  # pause : grandes nappes
    b = 32+i
    put(synth, chord(ACC_P[i], BEAT*4.05, .1, 1500+350*i, .12), pos(b), .36)
    n = int(BEAT*3.9*SR); put(low, np.tanh(2*np.sin(2*np.pi*hz(RAC_P[i]-12)*np.arange(n)/SR))*adsr(n, .02, 1, .8, .1), pos(b), .5)
    mel(b, PAUSE[i], lambda m, d: meneur(m, d)*np.clip(1-np.arange(int(d*SR))/SR/d*.4, 0, 1)[:, None], .46, .5)
    for k, s in enumerate(range(0, 16, 2)): p = acide(ACC_P[i][k % 4], .25, .8); put(synth, p, pos(b, s), .2, .5*(-1)**k); put(wet, p, pos(b, s), .16)
    if i < 4: frappe(pos(b), .75, .5, False); put(drums, CLAP, pos(b, 8), .3)
    else:
        for q in range(4): frappe(pos(b, q*4), .8, .6, False); put(drums, CH, pos(b, q*4+2), .28)
for i in (0, 1):                                                    # fin
    b = 60+i; rythme(b, True, True, True, i == 1); roule(b, (31, 29)[i], 1.1); mel(b, (HOOK[0], HOOK[3])[i], meneur, .6, .3); put(synth, chord((Gm, Fa)[i], BEAT*4), pos(b), .26)
FIN = 62; frappe(pos(FIN)); put(drums, CR, pos(FIN), .45); put(drums, CLAP, pos(FIN), .6)
x = (meneur(79, 1.7)+meneur(74, 1.7)*.7)*np.exp(-np.arange(int(1.7*SR))/SR*2)[:, None]; put(synth, x, pos(FIN), .5); put(wet, x, pos(FIN), .5); put(low, basse(31, 1.3), pos(FIN), .9)

# ---------- mixage ----------
def ir(d, k, fc): t = np.arange(int(d*SR))/SR; h = np.stack([filt(rng.normal(size=len(t)), fc)*np.exp(-t*k) for _ in "LR"], 1); h[:int(.012*SR)] = 0; return h/np.sqrt((h**2).sum(0))
rev = fftconvolve(filt(wet, 300, "high"), ir(1.6, 4.5, 6000), axes=0)[:N]
# grondement : l'écho grave du kick, écrasé par le kick lui-même (signature techno)
rum = fftconvolve(grond, ir(.55, 7, 400), axes=0)[:N]; rum = np.tanh(filt(filt(rum, 150, "low", 3), 32, "high")*.9).mean(1, keepdims=True)
dl = int(3*STEP*SR); src = filt(wet, 500, "high"); ech = np.zeros_like(wet)
for k in range(1, 5): e = np.zeros_like(wet); e[dl*k:] = src[:-dl*k]; ech += (e if k % 2 else e[:, ::-1])*.4**k*np.array([1, .6])
D = duck[:, None]
mus = filt(synth + .5*rev + .5*ech, 170, "high"); mus = mus + .8*filt(mus, 1800, "high", 1)
low = low.mean(1, keepdims=True); low = low + .7*filt(low, 180, "high")   # les harmoniques portent la basse sur petit haut-parleur
mix = drums*.95 + (low*.62 + rum*.5)*D**1.4 + mus*1.18*(.25+.75*D)
mix = filt(mix, 30, "high"); mix *= 1.12/np.percentile(np.abs(mix), 99.7); mix = np.tanh(mix*1.1); mix *= .93/np.abs(mix).max()
mix[:int(LEAD_IN*SR)] = 0; end = int((pos(FIN)+3.2)*SR); mix = mix[:end]; r = int(1.2*SR); mix[-r:] *= np.linspace(1, 0, r)[:, None]
wavfile.write("/tmp/sous-sol.wav", SR, (mix*32767).astype(np.int16))
subprocess.run(["ffmpeg","-v","error","-y","-i","/tmp/sous-sol.wav","-b:a","192k","-metadata","title=Sous-sol",str(OUT/"audio.mp3")], check=True)

# ---------- partition ----------
def partition(niv):
    notes, main = [], [0]
    def tap(b, s, p=None, tenue=0):
        if p is None: p = main[0]
        main[0] = 1-p; notes.append([round(pos(b, s), 4), p, round(tenue*STEP, 4)])
    def deux(b, s): notes.extend([[round(pos(b, s), 4), p, 0] for p in (0, 1)])
    def melodie(b, l, d=(), plus=()):
        pas = sorted({s for s, _, _ in l} | set(plus))
        if niv == 0: pas = [s for s in pas if s in (0, 8) or s in plus]
        if niv == 1: pas = [s for s in pas if s-1 not in pas]    # sans les doubles-croches collées
        for s in pas: deux(b, s) if s in d else tap(b, s)
    for b in range(1, 4): [tap(b, s) for s in ((0, 8) if niv < 2 else (0, 4, 8, 12))]
    for i in range(8): melodie(4+i, MOTIF[i], (0,) if niv and i in (4, 6) else ())
    for b0 in (12, 40):
        for i in range(3): [tap(b0+i, s) for s in range(0, 16, ((8,8,4),(4,4,2),(4,2,2))[niv][i])]
        if niv: [tap(b0+3, s) for s in (range(0, 9, 2) if niv == 1 else range(0, 11))]
        else: tap(b0+3, 0); deux(b0+3, 8)
    for i in range(16): melodie(16+i, HOOK[i % 8], (0,) if i % (4 if niv == 0 or i < 8 else 2) == 0 else ())
    for i in range(8):
        p = i % 2; t = PAUSE[i][0][2]; b = 32+i; tap(b, 0, p, t-2)
        if not niv: continue
        if t == 12: [tap(b, s, 1-p) for s in ((4, 8) if niv == 1 else (4, 6, 8, 10))]; tap(b, 12, 1-p if niv == 1 else p)
        else: tap(b, 8, 1-p, 6); niv == 2 and tap(b, 12, p)
    for i in range(16):
        d = () if i % 2 else ((0, 8) if niv and i < 8 else (0,)); plus = ((4,), (), (12,) if i % 4 < 3 else ())[niv] if i >= 8 else ()   # « Faster! »
        melodie(44+i, HOOK[i % 8], d, plus)
    for i in (0, 1): melodie(60+i, (HOOK[0], HOOK[3])[i])
    deux(FIN, 0); notes.sort(); return notes
def sec(b, s=0): return round(pos(b, s), 3)
P, T, O, V = "rose", "turquoise", "orange", "violet"
ban = [[0,"Warm up!",V],[sec(4),"Feel the bass!",V],[sec(12),"Get ready…",T],[sec(14),"Quick feet!",O],[sec(16),"Drop it!",P],[sec(24),"Stomp!",V]]
ban += [[round(sec(32+i)-(BEAT if i else 0), 3), ("Hold left","Hold right")[i % 2], (P, T)[i % 2]] for i in range(8)]
ban += [[sec(40),"Get ready…",T],[sec(42),"Quick feet!",O],[sec(44),"Both feet!",O],[sec(52),"Faster!",P],[sec(60),"Big finish!",O]]
d = dict(titre="Sous-sol", style="Techno lourde", bpm=BPM, repere=LEAD_IN, duree=round(end/SR, 2), fin=sec(FIN), bannieres=ban, niveaux=dict(facile=partition(0), normal=partition(1), difficile=partition(2)))
for k, v in d["niveaux"].items():
    ec = []
    for p in (0, 1):
        l = [n for n in v if n[1] == p]
        for a, b in zip(l, l[1:]): assert b[0]-a[0]-a[2] > .1, (k, a, b); ec.append(b[0]-a[0])
    ts = sorted({n[0] for n in v}); print(k, len(v), "notes ; mini même pied", round(min(ec), 3), "; mini entre pieds", round(min(b-a for a, b in zip(ts, ts[1:])), 3))
(OUT/"partition.json").write_text(json.dumps(d, ensure_ascii=False, separators=(",", ":"))); print("durée", d["duree"])
