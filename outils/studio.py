"""Studio : transforme la description d'un morceau (voir morceaux.py) en audio.mp3 + partition.json."""
import json, subprocess, pathlib, functools
from scipy.signal import fftconvolve, lfilter
from scipy.io import wavfile
import synthe
from synthe import *

RACINE = pathlib.Path(__file__).resolve().parent.parent / "musiques"
LEAD_IN = 0.5
memo = functools.lru_cache(maxsize=4000)

# ---------- instruments supplémentaires ----------
@memo
def corde(m, dur, brillance=.5, tenue=.996, dur_medium=0.0):       # corde pincée (Karplus-Strong)
    f = hz(m); T = SR/f; n = int((dur+.05)*SR); N0 = int(T-.5); fr = T-.5-N0
    x = np.zeros(n); e = rng.uniform(-1, 1, N0+1); e = lfilter([1-(1-brillance)*.9], [1, -(1-brillance)*.9], e); x[:len(e)] = e
    a = np.zeros(N0+3); a[0] = 1; a[N0:N0+3] -= tenue*np.convolve([.5, .5], [1-fr, fr])
    y = lfilter([1], a, x); y /= np.abs(y).max()+1e-9
    return fade(y, .001, .04)
@memo
def archet(m, dur, attaque=.05, vib=.006, k_max=16):               # violon, alto, violoncelle
    n = int((dur+.06)*SR); t = np.arange(n)/SR; f = hz(m)
    ph = 2*np.pi*np.cumsum(f*(1+vib*np.sin(2*np.pi*5.6*t)*np.clip((t-.12)/.2, 0, 1)))/SR
    y = sum(np.sin(k*ph+k*k)*k**-.95*(1.5 if 700 < k*f < 1700 else 1) for k in range(1, k_max) if k*f < 10000)
    return fade(y*adsr(n, attaque, .3, .85, .07), .002, .02)*.5
@memo
def cuivre(m, dur):
    n = int((dur+.03)*SR); t = np.arange(n)/SR; f = hz(m); e = np.minimum(t/.03, 1)*(.45+.55*np.exp(-t*5))
    y = sum(np.sin(2*np.pi*k*f*t+k)*k**-.7*e**(1+k*.16) for k in range(1, 18) if k*f < 9000)
    return fade(np.tanh(y*.7)*np.clip((t[-1]-t)/.04, 0, 1), .003, .01)*.7
@memo
def guitare_sat(m, dur, quinte=False, etouffe=False):
    y = corde(m, dur, .8, .999 if not etouffe else .975)*1.0
    if quinte: y = y + corde(m+7, dur, .8, .999 if not etouffe else .975)*.8 + corde(m+12, dur, .8, .999 if not etouffe else .97)*.5
    y = np.tanh(filt(y, 120, "high")*9); y = filt(filt(y, 4200, "low", 4), 90, "high")
    return fade(y, .001, .03)*.55
@memo
def solo(m, dur):                                                   # guitare solo chantante
    n = int((dur+.04)*SR); t = np.arange(n)/SR; ph = 2*np.pi*np.cumsum(hz(m)*(1-.03*np.exp(-t*45)+.007*np.sin(2*np.pi*5.8*t)*np.clip((t-.15)/.2, 0, 1)))/SR
    y = sum(np.sin(k*ph)/k for k in range(1, 14)); y = np.tanh(y*3.2)
    return fade(filt(y, 4600, "low", 3)*adsr(n, .004, .5, .85, .04), .002, .02)*.5
@memo
def carre(m, dur, rapport=.25):
    n = int(dur*SR); t = np.arange(n)/SR; f = hz(m)
    y = sum(np.sin(np.pi*k*rapport)/k*np.cos(2*np.pi*k*f*t) for k in range(1, 40) if k*f < 11000)
    return fade(y*(.6+.4*np.exp(-t*14)), .002, .012)*.8
@memo
def triangle(m, dur):
    n = int(dur*SR); t = np.arange(n)/SR; return fade(np.tanh(1.6*2/np.pi*np.arcsin(np.sin(2*np.pi*hz(m)*t))), .002, .012)
@memo
def marimba(m, dur):
    t = np.arange(int(max(dur, .45)*SR))/SR; f = hz(m)
    return fade(np.sin(2*np.pi*f*t)*np.exp(-t*6)+.35*np.sin(2*np.pi*4*f*t)*np.exp(-t*16)+.15*np.sin(2*np.pi*2*f*t)*np.exp(-t*5)+.1*np.sin(2*np.pi*9.2*f*t)*np.exp(-t*60), .001, .05)
@memo
def melodica(m, dur):
    n = int((dur+.03)*SR); t = np.arange(n)/SR; ph = 2*np.pi*np.cumsum(hz(m)*(1+.006*np.sin(2*np.pi*5*t)))/SR
    y = sum(np.sin(k*ph)*(1 if k % 2 else .45)/k**1.05 for k in range(1, 14)); return fade(y*adsr(n, .025, .3, .85, .05), .004, .02)*.7
@memo
def orgue(m, dur):
    n = int(dur*SR); t = np.arange(n)/SR; f = hz(m); return fade(sum(a*np.sin(2*np.pi*f*k*t) for k, a in ((.5,.4),(1,1),(2,.6),(3,.4),(4,.25),(6,.12)))*.5, .004, .03)
@memo
def basse_ronde(m, dur, sat=1.6, clair=900):                        # basse polyvalente, toujours avec du sous-grave
    n = int(dur*SR); t = np.arange(n)/SR; f = hz(m)
    y = additive(f, dur, .85, 3, 2600, phase=0); y = np.tanh(y*sat)*.6+.75*np.sin(2*np.pi*f*t)
    return fade(filt(y, clair)*adsr(n, .004, .2, .72, .03), .002, .015)
@memo
def slap(m, dur):
    x = corde(m, dur, .9, .995); n = len(x); t = np.arange(n)/SR; return fade(np.tanh(x*2.2)*.65+.6*np.sin(2*np.pi*hz(m)*t)*np.exp(-t*4), .001, .02)
@memo
def contrebasse(m, dur):
    x = corde(m, dur, .35, .996); n = len(x); t = np.arange(n)/SR; return fade(np.tanh(x*1.8)*.6+.75*np.sin(2*np.pi*hz(m)*t)*np.exp(-t*3), .002, .03)
@memo
def reese(m, dur):
    n = int(dur*SR); t = np.arange(n)/SR; y = sum(additive(hz(m)*(1+d), dur, .9, .3, 3000, phase=p) for d, p in ((-.011, 0), (0, 2), (.012, 4)))
    return fade(filt(np.tanh(y*1.1), 1100)*.5+.7*np.sin(2*np.pi*hz(m)*t), .004, .02)
def accord(fn, gain=1.0): return lambda notes, dur: sum(fn(m, dur) for m in notes)*gain/len(notes)**.7

# ---------- percussions ----------
def grosse_caisse(f=48, chute=170, d=8, sat=2.4, long=.34, clic=.5):
    t = np.arange(int(long*SR))/SR; ph = 2*np.pi*(f*t+(chute/38)*(1-np.exp(-38*t))+3*(1-np.exp(-300*t)))
    return np.tanh(np.sin(ph)*np.exp(-t*d)*sat)*np.clip((long-t)/.06, 0, 1)*.95+filt(rng.normal(size=len(t)), 2500, "high")*np.exp(-t*400)*clic
def caisse_claire(ton=185, d=16, corps=.7):
    t = np.arange(int(.32*SR))/SR; return np.tanh((filt(rng.normal(size=len(t)), 1300, "high")*np.exp(-t*d)*.8+np.sin(2*np.pi*(ton*t+1.2*(1-np.exp(-60*t))))*np.exp(-t*20)*corps)*1.4)
def rim():
    t = np.arange(int(.09*SR))/SR; return (np.sin(2*np.pi*1650*t)+.7*np.sin(2*np.pi*820*t))*np.exp(-t*70)*.8
def bruit8(d, pas): 
    t = np.arange(int(min(.35, 5/d)*SR))/SR; x = np.repeat(rng.choice([-1., 1.], len(t)//pas+1), pas)[:len(t)]; return x*np.exp(-t*d)
def timbale(f=62):
    t = np.arange(int(.8*SR))/SR; return np.tanh((np.sin(2*np.pi*(f*t+.8*(1-np.exp(-30*t))))*np.exp(-t*4.5)+.4*np.sin(2*np.pi*f*1.5*t)*np.exp(-t*7))*1.8)

FORME = [("I",4),("A",8),("M",4),("B0",8),("P",8),("M",4),("B1",8),("B2",8),("F",2)]
COUL = dict(rose="rose", turquoise="turquoise", orange="orange", violet="violet")

def forme_auto(bpm):
    if bpm < 90: return [("I",2),("A",8),("M",2),("B0",8),("P",4),("M",2),("B2",8),("F",2)]
    if bpm < 106: return [("I",4),("A",8),("M",4),("B0",8),("P",4),("M",4),("B2",8),("F",2)]
    if bpm > 160: return [("I",8),("A",8),("M",8),("B0",16),("P",8),("M",8),("B2",16),("F",2)]
    return FORME
def produire(d):
    """d : dictionnaire décrivant le morceau. Écrit musiques/<id>/audio.mp3 et partition.json."""
    synthe.rng = np.random.default_rng(3)
    bpm = d["bpm"]; STEP = 15/bpm; swing = d.get("swing", 0); forme = d.get("forme") or forme_auto(bpm)
    total = sum(n for _, n in forme); N = int((LEAD_IN+(total+1)*16*STEP+4)*SR)
    pos = lambda b, s=0: LEAD_IN+(b*16+s+(swing if s % 2 else 0))*STEP
    bus = {k: np.zeros((N, 2)) for k in ("bat", "bas", "acc", "mel", "fx", "env")}; duck = np.ones(N)
    def put(k, x, t, g=1.0, pan=0.0):
        i = int(round(t*SR)); n = min(len(x), N-i)
        if n <= 0: return
        if x.ndim == 1: a = (pan+1)*np.pi/4; x = np.stack([x*np.cos(a), x*np.sin(a)], 1)*1.2
        bus[k][i:i+n] += x[:n]*g
    kit = d["kit"]; prof = d.get("pompe", .6)
    def coup(nom, t, g=1.0):
        x, gain, pan = kit[nom]; put("bat", x, t, gain*g, pan)
        if nom == "k": i = int(t*SR); n = min(int(.28*SR), N-i); u = np.arange(n)/int(.28*SR); duck[i:i+n] = np.minimum(duck[i:i+n], 1-prof*(1-u)**1.5)
    def batterie(b, motif, sauf=()):
        for nom, l in motif.items():
            if nom in sauf: continue
            for s, c in enumerate(l[(b % (len(l)//16))*16:][:16]):
                if c != ".": coup(nom, pos(b, s), {"x": 1, "o": .6, "-": .35}[c])
    def basse(b, i, cle, g=1.0):
        r = d["rac"][i % 8]; deux = isinstance(r, tuple)
        for s, l, dn in d["basse"][cle]:
            parts = [(s, l)] if not deux or s >= 8 or s+l <= 8.01 else [(s, 8-s), (8, s+l-8)]
            for s2, l2 in parts: put("bas", d["basse_fn"]((r[s2 >= 8] if deux else r)+dn, l2*STEP*.95), pos(b, s2), g)
    def accomp(b, i, cle, g=1.0):
        A = d["acc"][i % 8]; deux = isinstance(A, tuple)
        for pas, l, fn, gain in d["accomp"][cle]:
            lg = l[0] if isinstance(l, tuple) else l
            evts = [(k, s, lg) for k, s in enumerate(pas)]
            if deux: evts = [e for k, s, q in evts for e in ([(k, s, q)] if s >= 8 or s+q <= 9 else [(k, s, 8-s), (k, 8, s+q-8)])]
            for k, s, q in evts:
                a = A[s >= 8] if deux else A
                if isinstance(l, tuple): v = l[1][k % len(l[1])]; x = fn([a[v % len(a)]+12*(v//len(a))], q*STEP)
                else: x = fn(a, q*STEP)
                put("acc", x, pos(b, s), gain*g, 0 if x.ndim == 2 else (.35, -.35)[k % 2]*d.get("large", 1)); put("env", x, pos(b, s), gain*g*.25)
    def melodie(b, notes, voix, g=1.0):
        for fn, tr, gain, pan in voix:
            for s, m, l in notes: x = fn(m+tr, l*STEP*.96); put("mel", x, pos(b, s), gain*g, pan); put("env", x, pos(b, s), gain*g*d.get("reverb", .45))
    motif, hook = d["motif"], d["hook"]
    pause = [[(0, h[0][1], 8), (8, h[-1][1], 8)] if i in (3, 6) else [(0, h[0][1], 12), (12, h[-1][1], 4)] for i, h in enumerate(hook)]
    pause = d.get("pause", pause)
    # ----- partition : on propose des notes, puis on filtre selon le niveau -----
    cand = []                                                       # (temps, force, double ?, tenue, piste imposée, niveau mini)
    def propose(b, pas, double=(), bonus=()):
        trous = set()                                               # mélodie lente : on tape aussi le tempo entre deux notes
        l = sorted(set(pas))+[16]
        for x, y in zip(l, l[1:]):
            for q in range(x+4, y-3, 4): trous.add(q)
        bonus = set(bonus) | trous
        for s in sorted(set(pas) | bonus):
            cand.append(dict(t=pos(b, s), f=0 if s in (0, 8) else 1 if s in (4, 12) else 2 if s % 2 == 0 else 3, dbl=s in double, d=0, p=None, mini=0 if s in pas else 1 if s in trous else 2))
    ban = [[0, "Warm up!", "violet"]]; sec = lambda b, s=0: round(pos(b, s), 3)
    b = 0; vus = {}
    for typ, nb in forme:
        k0 = vus.get(typ, 0); vus[typ] = k0+1
        if typ == "I":
            for i in range(nb):
                batterie(b+i, d["bat"]["A"], () if i >= nb//2 else d.get("intro_sans", ("s", "o", "c")))
                if i >= nb//2: basse(b+i, i, "A", .8)
                accomp(b+i, i, "A", .8)
                if i: propose(b+i, (0, 4, 8, 12))
        elif typ == "A":
            ban.append([sec(b), d["mots"][0], "violet"])
            for i in range(nb):
                batterie(b+i, d["bat"]["A"]); basse(b+i, i, "A"); accomp(b+i, i, "A"); melodie(b+i, motif[i % 8], d["voix"]["A"], .85+.03*(i % 8))
                propose(b+i, [n[0] for n in motif[i % 8]], (0,) if i % 4 == 0 and i else ())
        elif typ == "M":
            ban += [[sec(b), "Get ready…", "turquoise"], [sec(b+nb//2), "Quick feet!", "orange"]]
            n = int(pos(b+nb)*SR)-int(pos(b)*SR); u = np.arange(n)/n; x = rng.normal(size=(n, 2)); y = np.zeros_like(x); zi = None
            for j in range(0, n, 1024):
                sos = butter(2, [400*2**(3.6*u[j]), min(17000, 900*2**(4*u[j]))], "band", fs=SR, output="sos")
                if zi is None: zi = np.zeros((sos.shape[0], 2, 2))
                y[j:j+1024], zi = sosfilt(sos, x[j:j+1024], axis=0, zi=zi)
            put("fx", y*(u**2)[:, None], pos(b), d.get("souffle", .3))
            for i in range(nb):
                q4 = i*4//nb; fin = i == nb-1; lim = 12 if fin else 16; h = 8-nb+i if nb <= 8 else i % 8
                for s in (0, 4, 8, 12)[:2 if fin else 4]: coup("k", pos(b+i, s), .85)
                for s in range(0, lim, (4, 2, 2, 1)[q4]): coup("s", pos(b+i, s), .3+.5*(i*16+s)/(nb*16))
                basse(b+i, h, "A", .7) if not fin else None; accomp(b+i, h, "A", .9); melodie(b+i, [q for q in hook[h] if q[0] < lim], d["voix"]["A"], .8)
                propose(b+i, range(0, lim-2 if fin else 16, (4, 4, 2, 2)[q4]), (), range(0, lim-1, 1) if fin else ())
        elif typ[0] == "B":
            lv = int(typ[1]); coup("c", pos(b)) if "c" in kit else None
            ban.append([sec(b), (d["mots"][1], "Both feet!", "Faster!")[lv], ("rose", "orange", "rose")[lv]])
            for i in range(nb):
                if i == 8 and nb > 8: ban.append([sec(b+8), d["mots"][2], "violet"])
                fin = i == nb-1; batterie(b+i, {k: (v if not fin or k != "s" else v[:-16]+v[-16:-4]+"xoxx") for k, v in d["bat"]["B"].items()})
                basse(b+i, i, "B"); accomp(b+i, i, "B"); melodie(b+i, hook[i % 8], d["voix"]["B"] + (d["voix"].get("plus", []) if lv == 2 else []))
                propose(b+i, [n[0] for n in hook[i % 8]], ((0,) if i % 4 == 0 else (), (0, 8) if i % 2 == 0 else (), (0,) if i % 4 == 0 else ())[lv], (4, 10, 12) if lv == 2 else ())
        elif typ == "P":
            for i in range(nb):
                h = pause[i % 8]; batterie(b+i, d["bat"]["P"]) if i >= nb//2 else coup("k", pos(b+i), .7)
                basse(b+i, i, "P", .9); accomp(b+i, i, "P"); melodie(b+i, h, d["voix"]["P"])
                p = i % 2; l0 = h[0][2]; marge = max(2*STEP, .24)
                ban.append([round(pos(b+i)-(4*STEP if i else 0), 3), ("Hold left", "Hold right")[p], ("rose", "turquoise")[p]])
                cand.append(dict(t=pos(b+i), f=-1, dbl=False, d=l0*STEP-marge, p=p, mini=0))
                if l0 == 12:
                    for s in (4, 6, 8, 10): cand.append(dict(t=pos(b+i, s), f=1 if s in (4, 8) else 2, dbl=False, d=0, p=1-p, mini=1 if s in (4, 8) else 2))
                    cand.append(dict(t=pos(b+i, 12), f=1, dbl=False, d=0, p=1-p, mini=1))
                else: cand.append(dict(t=pos(b+i, 8), f=0, dbl=False, d=8*STEP-marge, p=1-p, mini=1))
        elif typ == "F":
            ban.append([sec(b), "Big finish!", "orange"])
            for i in range(nb): batterie(b+i, d["bat"]["B"]); basse(b+i, (0, 7)[i % 2], "B"); accomp(b+i, (0, 7)[i % 2], "B"); melodie(b+i, hook[(0, 7)[i % 2]], d["voix"]["B"]); propose(b+i, [n[0] for n in hook[(0, 7)[i % 2]]])
        b += nb
    FIN = b; coup("k", pos(FIN)); coup("s", pos(FIN)); coup("c", pos(FIN)) if "c" in kit else None
    a0 = d["acc"][0][0] if isinstance(d["acc"][0], tuple) else d["acc"][0]; r0 = d["rac"][0][0] if isinstance(d["rac"][0], tuple) else d["rac"][0]
    melodie(FIN, [(0, a0[-1]+12, 1.5/STEP), (0, a0[0]+12, 1.5/STEP)], d["voix"]["B"], .8)
    put("bas", d["basse_fn"](r0, 1.2), pos(FIN))
    for pas, l, fn, gain in d["accomp"]["P"][:1]: put("acc", fn(a0, 1.6) if not isinstance(l, tuple) else fn([a0[0]], 1.6), pos(FIN), gain)
    cand.append(dict(t=pos(FIN), f=-1, dbl=True, d=0, p=None, mini=0))
    # ----- mixage : dosage mesuré pour que la basse cogne ET que la mélodie domine -----
    def ir(s, k, fc): t = np.arange(int(s*SR))/SR; h = np.stack([filt(rng.normal(size=len(t)), fc)*np.exp(-t*k) for _ in "LR"], 1); h[:int(.012*SR)] = 0; return h/np.sqrt((h**2).sum(0))
    env = filt(bus["env"], 300, "high"); rev = fftconvolve(env, ir(*d.get("salle", (1.5, 4.6, 6500))), axes=0)[:N]; ech = np.zeros_like(env); dl = int(3*STEP*SR)
    for k in range(1, 5): e = np.zeros_like(env); e[dl*k:] = env[:-dl*k]; ech += (e if k % 2 else e[:, ::-1])*.42**k*np.array([1, .6])
    refs = []; bb = 0
    for typ, nb in forme:
        if typ[0] == "B": refs.append((int(pos(bb)*SR), int(pos(bb+nb)*SR)))
        bb += nb
    i0, i1 = refs[0]; rms = lambda x: np.sqrt((x[i0:i1]**2).mean())+1e-9
    D = duck[:, None]; mel = filt(bus["mel"], 200, "high"); mel += d.get("clair", .7)*filt(mel, 1800, "high", 1); acc = filt(bus["acc"], 180, "high"); acc += .5*filt(acc, 2500, "high", 1)
    acc *= rms(mel)/rms(acc)*10**(d.get("acc_db", -4.5)/20); mus = (mel+acc+.45*rev+d.get("echo", .35)*ech)*(.35+.65*D)
    low = bus["bas"].mean(1, keepdims=True); low = filt(low+.6*filt(low, 180, "high"), 30, "high")*D**1.3; bat = filt(bus["bat"], 30, "high")
    low *= rms(filt(bat, 140))/rms(low)*10**(d.get("basse_db", .5)/20)
    grave = filt(bat+low, 200); mus *= rms(grave)/rms(mus)*10**(d.get("mus_db", -1.0)/20)
    mix = bat+low+mus+bus["fx"]*rms(mus)*2.2; mix = filt(mix, 28, "high")
    fin_s = int((pos(FIN)+3.2)*SR); mix = mix[:fin_s]; mix[:int(LEAD_IN*SR)] = 0
    g = .2/rms(mix)
    for _ in range(6): y = np.tanh(mix*g*1.1); g *= d.get("niveau", .33)/rms(y)     # même volume perçu d'un morceau à l'autre
    mix = np.tanh(mix*g*1.1); mix *= .93/np.abs(mix).max(); r = int(1.2*SR); mix[-r:] *= np.linspace(1, 0, r)[:, None]
    dossier = RACINE/d["id"]; dossier.mkdir(exist_ok=True); wav = f"/tmp/{d['id']}.wav"; wavfile.write(wav, SR, (mix*32767).astype(np.int16))
    subprocess.run(["ffmpeg","-v","error","-y","-i",wav,"-b:a",d.get("debit", "128k"),"-metadata",f"title={d['titre']}",str(dossier/"audio.mp3")], check=True)
    # ----- filtrage de la partition -----
    niveaux = {}
    for niv, (nom, mini) in enumerate((("facile", .42), ("normal", .2), ("difficile", .102))):
        pris = []
        for c in sorted((c for c in cand if c["mini"] <= niv and (niv or c["f"] < 2)), key=lambda c: (c["f"], c["t"])):
            if all(abs(c["t"]-o["t"]) >= mini-1e-6 or (o["p"] is not None and c["p"] is not None and o["p"] != c["p"] and niv) for o in pris if abs(c["t"]-o["t"]) < mini): pris.append(c)
        pris.sort(key=lambda c: c["t"]); notes = []; main = 0; libre = [0, 0]
        for c in pris:
            ecart = max(.2, mini)
            if c["dbl"] and min(c["t"]-libre[0], c["t"]-libre[1]) > ecart: ps = (0, 1)
            else:
                p = c["p"] if c["p"] is not None else main
                if c["t"]-libre[p] < .13: p = 1-p
                if c["t"]-libre[p] < .13: continue
                ps = (p,); main = 1-p
            for p in ps: notes.append([round(c["t"], 4), p, round(c["d"], 4)]); libre[p] = c["t"]+c["d"]
        notes.sort(); niveaux[nom] = notes
        for p in (0, 1):
            l = [n for n in notes if n[1] == p]; assert all(y[0]-x[0]-x[2] > .12 for x, y in zip(l, l[1:])), nom
    bf = lambda x, lo, hi: 0
    y = mix[i0:i1].mean(1); S = np.abs(np.fft.rfft(y))**2; q = np.fft.rfftfreq(len(y), 1/SR)
    print(f"{d['id']:16s} {fin_s/SR:5.0f}s  notes", *[len(v) for v in niveaux.values()], " spectre refrain dB", *[f"{lo}-{hi}:{10*np.log10(S[(q>=lo)&(q<hi)].sum()/S.sum()):.0f}" for lo, hi in ((20,120),(120,500),(500,2000),(2000,6000),(6000,16000))], flush=True)
    ban.sort(key=lambda x: x[0])
    (dossier/"partition.json").write_text(json.dumps(dict(titre=d["titre"], style=d["style"], bpm=bpm, repere=LEAD_IN, duree=round(fin_s/SR, 2), fin=sec(FIN), bannieres=ban, niveaux=niveaux), ensure_ascii=False, separators=(",", ":")))
