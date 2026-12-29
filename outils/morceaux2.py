"""40 morceaux : 24 airs du domaine public réarrangés, 16 compositions originales « dans l'esprit de ».
Mélodies : suite de « note.durée » (durée en doubles-croches, r = silence), 8 mesures de 16.
Usage : python3 outils/morceaux2.py [id…]"""
import sys, copy, re
from studio import *
import morceaux as M1

DEMI = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def nn(x): m = re.fullmatch(r"([A-G])([#b]?)(\d)", x); return DEMI[m[1]]+{"#": 1, "b": -1, "": 0}[m[2]]+12*(int(m[3])+1)
def mel(txt, tr=0):
    t = 0; ms = [[] for _ in range(8)]
    for tok in txt.replace("|", " ").split():
        if "x" in tok: tok, k = tok.split("x"); k = int(k)
        else: k = 1
        for _ in range(k):
            n, l = tok.split("."); l = int(l)
            if n != "r": ms[t//16].append((t % 16, nn(n)+tr, l))
            t += l
    assert t == 128, (txt[:40], t); assert all(ms), "mesure vide"; return ms
def acc1(n):
    m = re.fullmatch(r"([A-G])([#b]?)(m?)(7?)", n); f = (DEMI[m[1]]+{"#": 1, "b": -1, "": 0}[m[2]]) % 12
    iv = [0, 3 if m[3] else 4, 7]+([10] if m[4] else []); notes = sorted(55+((f+i-55) % 12) for i in iv); r = 28+((f-28) % 12); return notes, r
def accords(txt):
    A, R = [], []
    for c in txt.split("|"):
        l = [acc1(x) for x in c.split()]
        A.append(l[0][0] if len(l) == 1 else (l[0][0], l[1][0])); R.append(l[0][1] if len(l) == 1 else (l[0][1], l[1][1]))
    assert len(A) == 8, txt; return A, R
def arpege(A, motif): return [[(s, (a[s >= 8] if isinstance(a, tuple) else a)[k % len(a[0] if isinstance(a, tuple) else a)]+12*(k//len(a[0] if isinstance(a, tuple) else a)), l) for s, k, l in motif] for a in A]

ch, oh, cr, cl = hat(75), hat(15, 6500), crash(), clap()
x4 = "x...x...x...x..."; ct = "..x...x...x...x."; c8 = "o.-.o.-.o.-.o.-."; c16 = "o---o---o---o---"; s24 = "....x.......x..."
pl = lambda m, l: pluck(m, .42); pi = lambda m, l: piano(m, l); vio = lambda m, l: archet(m, l, .03); viol = lambda m, l: archet(m, l, .1); pizz = lambda m, l: corde(m, .35, .55, .988)
nyl = lambda m, l: corde(m, max(l, .4), .55, .995); sup = lambda f=5000, a=.006, d=.6: (lambda n, l: chord(n, l, a, f, d)); nappe = ((0,), 15.8, sup(2400, .12, .12), .7)
@memo
def siffle(m, l): n = int((l+.05)*SR); t = np.arange(n)/SR; ph = 2*np.pi*np.cumsum(hz(m)*(1+.009*np.sin(2*np.pi*5.5*t)*np.clip(t/.2, 0, 1)))/SR; return fade((np.sin(ph)+.12*np.sin(2*ph)+.05*filt(rng.normal(size=n), 3000, "high"))*adsr(n, .04, .3, .85, .06), .004, .03)*.8
@memo
def robot(m, l): n = int(l*SR); t = np.arange(n)/SR; y = np.tanh(additive(hz(m), l, .8, .2, 8000, phase=0)*1.5); a = sosfilt(butter(2, [500, 1100], "band", fs=SR, output="sos"), y); b = sosfilt(butter(2, [1500, 2600], "band", fs=SR, output="sos"), y); w = .5+.5*np.sin(2*np.pi*3.2*t-1.2); return fade((a*(1-w)+b*w*1.4+.25*y)*adsr(n, .01, .3, .9, .03), .003, .015)*.9
@memo
def cloche(m, l): t = np.arange(int(max(l, .8)*SR))/SR; f = hz(m); return fade(sum(a*np.sin(2*np.pi*f*k*t)*np.exp(-t*d) for k, a, d in ((1, 1, 3), (2.01, .5, 4), (3.02, .3, 6), (4.6, .2, 9)))*.6, .001, .1)
@memo
def sitar(m, l): x = corde(m, max(l, .4), .98, .997); return fade(np.tanh(x*3)*.6+.3*filt(np.tanh(x*8), 2500, "high"), .001, .04)
@memo
def b808(m, l): n = int(l*SR); t = np.arange(n)/SR; ph = 2*np.pi*(hz(m)*t+1.4*(1-np.exp(-35*t))); return fade(np.tanh(np.sin(ph)*2.6)*np.exp(-t*1.1)*np.clip((l-t)/.05, 0, 1), .002, .02)
def kit(k=(50, 170, 7.5, 3, .34, .5), **p):
    d = dict(k=(grosse_caisse(*k), 1, 0), s=(cl, .55, 0), h=(ch, .15, -.3), o=(oh, .28, .15), c=(cr, .36, 0)); d.update(p); return d
rb = lambda sat=2, cl_=900: (lambda m, l: basse_ronde(m, l, sat, cl_))
roul = [(s, 1.8 if s % 4 == 2 else .92, 0) for s in range(16) if s % 4]; contreb = [(s, 1.8, 0) for s in (2, 6, 10, 14)]; octv = [(s, 1.7, 12 if s % 4 == 2 else 0) for s in range(0, 16, 2)]; croch = [(s, 1.8, 0) for s in range(0, 16, 2)]
lng = [(0, 15.5, 0)]; synco = (0, 3, 6, 10, 12)

S = {}   # styles : tout sauf la mélodie et les accords
S["techno"] = dict(kit=kit((49, 210, 5.5, 4, .38)), bat=dict(A=dict(k=x4, s=s24, h=c8, o=ct), B=dict(k=x4, s=s24, h=c16, o=ct), P=dict(k=x4, o=ct)), basse_fn=rb(3, 1300), basse=dict(A=contreb, B=roul, P=lng),
  accomp=dict(A=[nappe], B=[((3, 6, 11, 14), 1.8, sup(6500, .004, 2), .6)], P=[nappe]), voix=dict(A=[(pl, 0, .9, 0)], B=[(lead, 0, .8, 0), (lead, -12, .3, 0)], P=[(lead, 0, .7, 0)], plus=[(lead, 12, .25, 0)]), pompe=.75)
S["hard"] = dict(kit=kit((52, 260, 5, 6, .36, .7)), bat=dict(A=dict(k=x4, s=s24, o=ct), B=dict(k=x4, s=s24, h=c16, o=ct), P=dict(k=x4)), basse_fn=rb(4, 1500), basse=dict(A=contreb, B=contreb, P=lng),
  accomp=dict(A=[nappe], B=[((2, 6, 10, 14), 1.7, sup(7000, .004, 1), .7)], P=[nappe]), voix=dict(A=[(pl, 0, .9, 0)], B=[(lead, 0, .9, 0), (lead, 12, .35, 0), (lead, -12, .3, 0)], P=[(lead, 0, .5, 0), (cloche, 0, .4, 0)], plus=[(lambda m, l: carre(m, l, .5), 0, .3, 0)]), pompe=.75, clair=.9)
S["house"] = dict(kit=kit(), bat=dict(A=dict(k=x4, o=ct, h=c8), B=dict(k=x4, s=s24, h=c16, o=ct), P=dict(k="x.......x.......", o=ct)), basse_fn=rb(2, 900), basse=dict(A=contreb, B=[(0, 1.5, 0), (3, 1.5, 0), (6, 1.8, 0), (8, 1, 0), (10, 1.8, 7), (14, 1.8, 12)], P=lng),
  accomp=dict(A=[(synco, 2, accord(pi), .7)], B=[(synco, 2.4, accord(pi), .7), (synco, 2, sup(5500, .005, 1.5), .5)], P=[nappe]), voix=dict(A=[(pl, 0, .9, 0)], B=[(lead, 0, .7, 0), (pi, 0, .5, 0)], P=[(pi, 0, .9, 0)], plus=[(pl, 12, .4, .2)]), pompe=.65)
S["euro"] = dict(kit=kit(), bat=dict(A=dict(k=x4, o=ct), B=dict(k=x4, s=s24, h=c16, o=ct), P=dict(k=x4, o=ct)), basse_fn=rb(2.6, 1300), basse=dict(A=contreb, B=[(s, 1.8, 0) for s in (2, 6, 10)]+[(14, .9, 0), (15, .9, 12)], P=lng),
  accomp=dict(A=[(synco, 1.6, sup(4000, .004, 2), .6)], B=[(synco, 2, sup(7000, .004, 1.2), .7), (tuple(range(16)), (1, (0, 1, 2, 3, 4, 3, 2, 1)), accord(pl), .3)], P=[nappe]), voix=dict(A=[(lambda m, l: carre(m, l, .3), 0, .8, 0)], B=[(lead, 0, .85, 0), (lambda m, l: carre(m, l, .3), 0, .3, 0)], P=[(lead, 0, .6, 0)], plus=[(lead, 12, .3, 0)]), pompe=.6)
S["trap"] = dict(kit=kit((46, 190, 6, 3, .36), s=(caisse_claire(210, 14, .9), .7, 0), r=(rim(), .25, .3)), bat=dict(A=dict(k="x.........x.....", s="........x.......", h="o.o.o.o.o.o.o.o."), B=dict(k="x.....x...x.....x..x......x.....", s="........x.......", h="o.o.o-o.o.oooo-.o.o.o.o-o-o-oooo", r="...x......x..x.."), P=dict(k="x...............", h="o...o...o...o...")),
  basse_fn=b808, basse=dict(A=[(0, 9, 0), (10, 5, 0)], B=[(0, 5.5, 0), (6, 3.8, 0), (10, 3, 12), (13, 2.8, 0)], P=lng), accomp=dict(A=[(tuple(range(0, 16, 2)), (2, (0, 1, 2, 3)), accord(cloche), .4)], B=[(tuple(range(0, 16, 2)), (2, (0, 1, 2, 3, 4, 3, 2, 1)), accord(cloche), .5), nappe], P=[nappe]),
  voix=dict(A=[(cloche, 0, .9, 0)], B=[(lead, 0, .55, 0), (cloche, 0, .7, 0)], P=[(viol, 0, .8, 0)], plus=[(viol, 12, .3, .2)]), pompe=.5, reverb=.6)
S["dnb"] = {k: v for k, v in M1.M["dnb"].items() if k in ("kit", "bat", "basse_fn", "basse", "accomp", "pompe")}; S["dnb"]["voix"] = dict(A=[(vio, 0, .9, 0)], B=[(vio, 0, .6, -.1), (lead, 0, .55, 0)], P=[(viol, 0, .9, 0)], plus=[(vio, 12, .3, .2)])
S["perreo"] = {k: v for k, v in M1.M["reggaeton"].items() if k in ("kit", "bat", "basse_fn", "basse", "accomp", "pompe", "clair")}; S["perreo"]["voix"] = dict(A=[(nyl, 0, .9, 0)], B=[(nyl, 0, .8, 0), (lead, 0, .45, 0)], P=[(nyl, 0, .9, 0)], plus=[(melodica, 0, .4, .2)])
S["rock"] = {k: v for k, v in M1.M["rock"].items() if k in ("kit", "bat", "basse_fn", "basse", "pompe", "acc_db", "mus_db", "reverb", "voix")}
S["country"] = {k: v for k, v in M1.M["country"].items() if k in ("kit", "bat", "basse_fn", "basse", "accomp", "pompe", "echo", "voix")}
S["disco"] = {k: v for k, v in M1.M["disco"].items() if k in ("kit", "bat", "basse_fn", "basse", "accomp", "pompe", "voix")}
S["swing"] = dict(swing=.3, kit=kit((52, 150, 9), s=(caisse_claire(220, 20), .45, 0), p=(cl, .4, 0)), bat=dict(A=dict(k=x4, s=s24, h="o..oo..oo..oo..o"), B=dict(k=x4, s=s24, p=s24, h="o..oo..oo..oo..o", o=ct), P=dict(k="x.......x.......", h="o..oo..oo..oo..o")), basse_fn=contrebasse, basse=dict(A=[(0, 3, 0), (4, 3, 7), (8, 3, 12), (12, 3, 7)], B=[(0, 2, 0), (3, 1, 0), (4, 3, 7), (8, 2, 12), (11, 1, 12), (12, 3, 7)], P=lng),
  accomp=dict(A=[((4, 12), 1.5, accord(pi), .7)], B=[((4, 7, 12, 15), 1.5, accord(pi), .7), ((2, 10), 1.4, accord(cuivre), .5)], P=[((0, 8), 7, accord(pi), .6)]), voix=dict(A=[(pi, 0, .9, 0)], B=[(cuivre, 0, .7, -.1), (pi, 0, .6, 0), (lead, -12, .25, 0)], P=[(cuivre, 0, .6, 0)], plus=[(pi, 12, .4, .2)]), pompe=.55, echo=.2)
S["synthwave"] = dict(kit=kit((50, 150, 8), s=(caisse_claire(170, 9, .8), .65, 0)), bat=dict(A=dict(k=x4, s=s24, h=c8), B=dict(k=x4, s=s24, h=c16), P=dict(k="x.......x.......", s="............x...")), basse_fn=rb(2.4, 1200), basse=dict(A=croch, B=octv, P=lng),
  accomp=dict(A=[nappe], B=[nappe, (tuple(range(16)), (1, (0, 1, 2, 3, 2, 1, 3, 2)), accord(lambda m, l: carre(m, l, .3)), .35)], P=[nappe]), voix=dict(A=[(lambda m, l: carre(m, l, .5), 0, .7, 0)], B=[(lead, 0, .8, 0), (cloche, 0, .3, 0)], P=[(lead, 0, .6, 0)], plus=[(lead, 12, .25, 0)]), pompe=.5, reverb=.6)
S["epique"] = dict(kit=kit((48, 130, 6, 2.4, .4), s=(caisse_claire(170, 13, .9), .55, 0), t=(timbale(58), .6, 0), g=(tom(120), .5, -.2)), bat=dict(A=dict(t="x..x..x.x..x..x.", h=c8, k="x.......x......."), B=dict(k=x4, s=s24, t="x..x..x.x..x..x.", g="..x..x....x..x.x", h=c16), P=dict(k="x.......x.......", t="x.......x.....xx")), basse_fn=rb(1.8, 800), basse=dict(A=[(0, 3, 0), (3, 3, 0), (6, 2, 0), (8, 3, 0), (11, 3, 0), (14, 2, 7)], B=[(0, 3, 0), (3, 3, 0), (6, 2, 12), (8, 3, 0), (11, 3, 0), (14, 2, 7)], P=lng),
  accomp=dict(A=[(tuple(range(0, 16, 2)), 1.4, accord(lambda m, l: archet(m, l, .012)), .6)], B=[(tuple(range(0, 16, 2)), 1.4, accord(lambda m, l: archet(m, l, .012)), .6), ((0, 8), 6, accord(cuivre), .7)], P=[((0,), 15.5, accord(lambda m, l: archet(m, l, .3)), .8)]), voix=dict(A=[(vio, -12, .8, 0), (vio, 0, .4, .2)], B=[(vio, 0, .7, -.2), (cuivre, 0, .6, .1), (lead, 0, .3, 0)], P=[(viol, 0, .9, 0)], plus=[(vio, 12, .4, .2)]), pompe=.45, salle=(2.6, 2.4, 6000))
S["kpop"] = dict(kit=kit((50, 200, 7, 4, .3)), bat=dict(A=dict(k=x4, s=s24, h=c8), B=dict(k=x4, s=s24, h=c16, o=ct), P=dict(k=x4)), basse_fn=rb(3.5, 1500), basse=dict(A=[(0, 1.6, 0), (2, .9, 0), (3, .9, 0), (6, 1.6, 0), (8, 1.6, 0), (11, .9, 0), (14, 1.6, 0)], B=[(0, 1.6, 0), (2, .9, 0), (3, .9, 12), (6, 1.6, 0), (8, 1.6, 0), (10, .9, 0), (11, .9, 12), (14, 1.6, 0)], P=lng),
  accomp=dict(A=[((2, 6, 10, 14), 1.2, sup(5000, .004, 3), .5)], B=[((0, 3, 6, 8, 11, 14), 1.4, sup(8000, .003, 2), .7)], P=[nappe]), voix=dict(A=[(lambda m, l: carre(m, l, .2), 0, .8, 0)], B=[(lambda m, l: carre(m, l, .4), 0, .6, 0), (lead, 0, .7, 0)], P=[(lead, 0, .6, 0)], plus=[(lead, 12, .3, 0)]), pompe=.6)
S["afro"] = dict(kit=kit((50, 150, 8), s=(rim(), .5, 0), t=(tom(240), .45, .35), g=(tom(150), .5, -.35), r=(rim(), .25, .3)), bat=dict(A=dict(k=x4, s="...x..x...x.x...", g="..x..x....x..x.."), B=dict(k=x4, s="...x..x...x.x...", g="..x..x....x..x.x", t="x..x..x.x..x.xx.", h=c16, o=ct), P=dict(k="x.......x.......", g="..x..x....x..x..")), basse_fn=rb(1.8, 700), basse=dict(A=[(0, 3, 0), (3, 3, 0), (6, 2, 7), (10, 2, 12), (12, 3, 7)], B=[(0, 3, 0), (3, 3, 0), (6, 2, 7), (8, 2, 0), (10, 2, 12), (12, 2, 7), (14, 2, 0)], P=lng),
  accomp=dict(A=[(tuple(range(0, 16, 2)), (2, (0, 2, 1, 3)), accord(nyl), .5)], B=[((0, 3, 6, 10, 12), 1.8, accord(nyl), .7), ((2, 6, 10, 14), 1.3, sup(5000, .004, 2), .5)], P=[nappe]), voix=dict(A=[(marimba, 0, 1, 0)], B=[(marimba, 0, .8, 0), (lead, 0, .5, 0), (cuivre, 0, .3, .2)], P=[(melodica, 0, .8, 0)], plus=[(marimba, 12, .4, .2)]), pompe=.5, clair=1)
S["bhangra"] = dict(kit=kit((48, 160, 7), t=(tom(300), .5, .3), g=(tom(95), .65, -.2)), bat=dict(A=dict(k=x4, g="x..x..x...x.x...", t="..x..x..x..x..x."), B=dict(k=x4, s=s24, g="x..x..x...x.x...", t="..x.xx..x.xx..xx", h=c16), P=dict(k="x.......x.......", t="..x..x..x..x..x.")), basse_fn=rb(2.4, 900), basse=dict(A=[(0, 3, 0), (3, 3, 0), (6, 2, 0), (10, 2, 0), (12, 3, 7)], B=[(0, 2.8, 0), (3, 2.8, 0), (6, 2, 12), (8, 2, 0), (10, 2, 0), (12, 3, 7)], P=lng),
  accomp=dict(A=[(tuple(range(0, 16, 2)), (2, (0, 2, 0, 1)), accord(sitar), .4)], B=[((0, 3, 6, 10, 12), 1.6, sup(6000, .004, 2), .6), (tuple(range(16)), (1, (0, 2, 1, 2)), accord(sitar), .3)], P=[nappe]), voix=dict(A=[(sitar, 0, 1, 0)], B=[(sitar, 0, .7, 0), (lead, 0, .65, 0)], P=[(melodica, 0, .8, 0)], plus=[(vio, 12, .35, .2)]), pompe=.5)
S["ska"] = dict(kit=kit((54, 150, 10), s=(caisse_claire(210, 17, .9), .7, 0)), bat=dict(A=dict(k="x.......x.......", s=s24, h=c8), B=dict(k=x4, s=s24, h=c16, o=ct), P=dict(k="x.......x.......", s="............x...")), basse_fn=slap, basse=dict(A=[(0, 3, 0), (4, 3, 4), (8, 3, 7), (12, 3, 9)], B=[(0, 1.8, 0), (2, 1.8, 0), (4, 1.8, 4), (6, 1.8, 4), (8, 1.8, 7), (10, 1.8, 7), (12, 1.8, 9), (14, 1.8, 7)], P=lng),
  accomp=dict(A=[((2, 6, 10, 14), 1, accord(lambda m, l: corde(m, .16, .9, .98)), .8)], B=[((2, 6, 10, 14), 1, accord(lambda m, l: corde(m, .16, .9, .98)), .8), ((2, 6, 10, 14), 1.2, accord(orgue), .5)], P=[((0,), 15, accord(orgue), .6)]), voix=dict(A=[(cuivre, -12, .8, 0)], B=[(cuivre, 0, .9, -.1), (cuivre, -12, .5, .2)], P=[(melodica, 0, .8, 0)], plus=[(lead, 0, .3, 0)]), pompe=.35, reverb=.3)
S["espion"] = dict(kit=kit((50, 150, 8), s=(caisse_claire(200, 18), .5, 0), r=(rim(), .35, .3), g=(tom(130), .4, -.3)), bat=dict(A=dict(k="x..x..x.x..x..x.", r=s24, h=c16), B=dict(k=x4, s=s24, h=c16, g="..x..x....x..xx.", o=ct), P=dict(k="x.......x.......", r=s24)), basse_fn=contrebasse, basse=dict(A=[(0, 2, 0), (3, 2, 0), (6, 2, 3), (8, 2, 0), (11, 2, 7), (14, 2, 6)], B=[(0, 1.8, 0), (2, 1.8, 0), (4, 1.8, 7), (6, 1.8, 0), (8, 1.8, 0), (10, 1.8, 0), (12, 1.8, 7), (14, 1.8, 10)], P=lng),
  accomp=dict(A=[((0, 8), 7, accord(lambda m, l: corde(m, l, .85, .998)), .5)], B=[((0, 3, 10), 1.6, accord(cuivre), .8), nappe], P=[((0,), 15.5, accord(viol), .7)]), voix=dict(A=[(lambda m, l: corde(m, l+.3, .9, .998), -12, 1, 0)], B=[(cuivre, 0, .7, 0), (lambda m, l: corde(m, l+.2, .9, .998), -12, .7, .2), (lead, 0, .3, 0)], P=[(viol, 0, .8, 0)], plus=[(vio, 12, .35, .2)]), pompe=.45, reverb=.6)
S["western"] = dict(kit=kit((50, 130, 7), s=(caisse_claire(180, 14, .9), .6, 0), g=(tom(110), .5, -.2), t=(timbale(55), .5, 0)), bat=dict(A=dict(k="x.......x.......", g="..xx..xx..xx..xx", h=c8), B=dict(k=x4, s=s24, g="..xx..xx..xx..xx", t="x.......x......."), P=dict(k="x.......x.......", t="x...............")), basse_fn=contrebasse, basse=dict(A=[(0, 3, 0), (4, 3, 7), (8, 3, 0), (12, 3, 7)], B=[(0, 1.8, 0), (2, .9, 0), (3, .9, 0), (4, 1.8, 7), (6, 1.8, 0), (8, 1.8, 0), (10, .9, 0), (11, .9, 0), (12, 1.8, 7), (14, 1.8, 7)], P=lng),
  accomp=dict(A=[((0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15), 1, accord(lambda m, l: corde(m, .2, .8, .985)), .5)], B=[((0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15), 1, accord(lambda m, l: corde(m, .2, .85, .985)), .6), ((0,), 15.5, accord(viol), .5)], P=[((0,), 15.5, accord(viol), .7)]), voix=dict(A=[(siffle, 0, 1, 0)], B=[(cuivre, 0, .7, -.1), (siffle, 0, .5, 0), (lambda m, l: corde(m, l+.3, .9, .998), -12, .6, .2)], P=[(siffle, 0, 1, 0)], plus=[(vio, 12, .4, .2)]), pompe=.35, reverb=.7)

L = []
def ajoute(id, titre, style, fam, bpm, st, ac, m, mots, tr=0, libre=True, **plus):
    """libre=True : air du domaine public, le couplet joue déjà le thème ; sinon couplet en arpèges."""
    d = dict(S[st]); A, R = accords(ac) if not tr else accords_tr(ac, tr); d.update(id=id, titre=titre, style=style, famille=fam, bpm=bpm, acc=A, rac=R, mots=mots); d["hook"] = mel(m, tr)
    moy = np.mean([n[1] for x in d["hook"] for n in x])
    d["motif"] = [[(s, n-(12 if moy > 77 else 0), l) for s, n, l in x] for x in d["hook"]] if libre else arpege(A, plus.pop("arp", [(0, 3, 3), (3, 4, 3), (6, 5, 4), (10, 4, 2), (12, 3, 4)]))
    if st == "rock": d["accomp"] = dict(A=[((0, 2, 4, 6, 8, 10, 12, 14), 1.7, saq, .7)], B=[((0, 4, 8, 12), 3.8, plein, .8)], P=[((0,), 15.5, plein, .6)])
    d.update(plus); L.append(d)
def accords_tr(ac, tr):
    A, R = accords(ac); f = lambda a: tuple(f(x) for x in a) if isinstance(a, tuple) else sorted(55+((n+tr-55) % 12) for n in a) if isinstance(a, list) else 28+((a+tr-28) % 12); return [f(a) for a in A], [f(r) for r in R]
def fondamentale(n):                                               # retrouve la fondamentale d'un accord de 3 sons
    for r in n:
        iv = {(x-r) % 12 for x in n}
        if 7 in iv and (3 in iv or 4 in iv): return r
    return n[0]
def grave(n): r = 40+((fondamentale(n)-40) % 12); return r
saq = lambda n, l: guitare_sat(grave(n), l, True, True); plein = lambda n, l: guitare_sat(grave(n), l, True)
cn, cp, cm, cr_ = "classique", "electro", "monde", "rock"

# ===== Airs du domaine public =====
ajoute("toccata", "Toccata", "Hardstyle, d’après Bach", cn, 150, "hard", "Dm|Dm A|Dm|Dm|Dm|Dm A|Dm|Gm A",
 "A5.1 G5.1 A5.6 G5.1 F5.1 E5.1 D5.1 C#5.2 D5.2 | D5.8 A4.2 E4.2 C#4.2 D4.2 | A5.1 G5.1 A5.1 F5.1 A5.1 E5.1 A5.1 D5.1 A5.1 C#5.1 A5.1 D5.1 A5.1 E5.1 A5.1 F5.1 | A5.1 A4.1 A5.1 B4.1 A5.1 C#5.1 A5.1 D5.1 A5.1 E5.1 A5.1 F5.1 A5.1 D5.1 A5.1 E5.1 | A5.1 G5.1 A5.6 G5.1 F5.1 E5.1 D5.1 C#5.2 D5.2 | D5.8 A4.2 E4.2 C#4.2 D4.2 | A5.1 G5.1 A5.1 F5.1 A5.1 E5.1 A5.1 D5.1 A5.1 C#5.1 A5.1 D5.1 A5.1 E5.1 A5.1 F5.1 | A5.2 G5.2 F5.2 E5.2 D5.4 C#5.4", ("Awaken!", "Full organ!", "Holy bass!"))
ajoute("destin", "Le Destin", "Techno, d’après Beethoven", cn, 136, "techno", "Cm|G|Cm|Cm|G|G|Cm|G",
 "r.2 G5.2 G5.2 G5.2 Eb5.8 | r.2 F5.2 F5.2 F5.2 D5.8 | r.2 G4.2 G4.2 G4.2 Eb4.2 Ab4.2 Ab4.2 Ab4.2 | G4.2 Eb5.2 Eb5.2 Eb5.2 C5.8 | r.2 G4.2 G4.2 G4.2 D4.2 Ab4.2 Ab4.2 Ab4.2 | G4.2 F5.2 F5.2 F5.2 D5.8 | r.2 G5.2 G5.2 F5.2 Eb5.2 G5.2 G5.2 F5.2 | Eb5.4 C5.4 G5.8", ("Knock knock!", "Destiny!", "Thunder!"))
ajoute("orage-ete", "Orage d’été", "Drum & bass, d’après Vivaldi", cn, 172, "dnb", "Gm|D|Gm|Gm D|Gm D|Gm D|Gm Cm|Cm D",
 "G5.1x8 G5.1 F5.1 Eb5.1 D5.1 C5.1 Bb4.1 A4.1 G4.1 | A5.1x8 A5.1 G5.1 F#5.1 Eb5.1 D5.1 C5.1 Bb4.1 A4.1 | Bb5.1x8 Bb5.1 A5.1 G5.1 F5.1 Eb5.1 D5.1 C5.1 Bb4.1 | D5.2 G5.2 Bb5.2 G5.2 A5.2 F#5.2 D5.4 | D6.1x4 C6.1x4 Bb5.1x4 A5.1x4 | Bb5.1x4 A5.1x4 G5.1x4 F#5.1x4 | G5.1x4 F5.1x4 Eb5.1x4 D5.1x4 | C5.1x4 Bb4.1x4 A4.1x4 D5.4", ("Dark clouds!", "Storm!", "Lightning!"))
ajoute("elise", "Lettre à Élise", "House, d’après Beethoven", cn, 124, "house", "Am|Am E|E Am|Am|Am E|E Am|C G|Am E",
 "E5.2 D#5.2 E5.2 D#5.2 E5.2 B4.2 D5.2 C5.2 | A4.6 C4.2 E4.2 A4.2 B4.4 | r.2 E4.2 G#4.2 B4.2 C5.4 r.2 E4.2 | E5.2 D#5.2 E5.2 D#5.2 E5.2 B4.2 D5.2 C5.2 | A4.6 C4.2 E4.2 A4.2 B4.4 | r.2 E4.2 C5.2 B4.2 A4.8 | B4.2 C5.2 D5.2 E5.2 G4.2 F5.2 E5.2 D5.2 | F4.2 E5.2 D5.2 C5.2 E4.2 D5.2 C5.2 B4.2", ("Dear Elise…", "Love letter!", "Signed!"), tr=3)
ajoute("marche-turque", "Marche turque", "Electro house, d’après Mozart", cn, 126, "euro", "Am|Am|Em|Em|C G|C G|Am E|Am E",
 "C5.4 D5.1 C5.1 B4.1 C5.1 E5.4 F5.1 E5.1 D#5.1 E5.1 | B5.1 A5.1 G#5.1 A5.1 B5.1 A5.1 G#5.1 A5.1 C6.4 A5.2 C6.2 | B5.2 A5.2 G5.2 A5.2 B5.2 A5.2 G5.2 A5.2 | B5.2 A5.2 G5.2 F#5.2 E5.4 E5.2 F5.2 | G5.2 G5.2 A5.1 G5.1 F5.1 E5.1 D5.4 E5.2 F5.2 | G5.2 G5.2 A5.1 G5.1 F5.1 E5.1 D5.4 C5.2 D5.2 | E5.2 E5.2 F5.1 E5.1 D5.1 C5.1 B4.4 C5.2 D5.2 | E5.2 E5.2 F5.1 E5.1 D5.1 C5.1 B4.4 B4.1 A4.1 G#4.1 A4.1", ("March!", "Rock me!", "Left, right!"))
ajoute("habanera", "Habanera", "Reggaeton, d’après Bizet", cn, 96, "perreo", "Dm|Dm|A|Dm A|Dm|Dm|A|Dm",
 "D5.4 C#5.4 C5.3 C5.1 B4.4 | Bb4.4 A4.4 G#4.4 G4.4 | F4.3 G4.1 A4.4 G4.3 F4.1 E4.4 | F4.4 G4.4 A4.8 | D5.4 C#5.4 C5.3 C5.1 B4.4 | Bb4.4 A4.4 G4.4 F4.4 | E4.3 F4.1 G4.4 F4.3 E4.1 C#4.4 | D4.12 r.4", ("Ole!", "Amor!", "Toreador!"), tr=7)
ajoute("joie", "Hymne à la joie", "Punk rock, d’après Beethoven", cn, 156, "rock", "D|A|D|A|D|A|D|A D",
 "F#5.4 F#5.4 G5.4 A5.4 | A5.4 G5.4 F#5.4 E5.4 | D5.4 D5.4 E5.4 F#5.4 | F#5.6 E5.2 E5.8 | F#5.4 F#5.4 G5.4 A5.4 | A5.4 G5.4 F#5.4 E5.4 | D5.4 D5.4 E5.4 F#5.4 | E5.6 D5.2 D5.8", ("One, two!", "Joy!", "Louder!"))
ajoute("danse-hongroise", "Danse hongroise", "Balkan beat, d’après Brahms", cn, 132, "ska", "Gm|D Gm|Cm Gm|D Gm|Gm|D Gm|Cm Gm|D Gm",
 "D5.6 G5.2 Bb5.6 G5.2 | F#5.6 G5.1 A5.1 G5.8 | Eb5.3 F5.1 Eb5.4 D5.8 | C5.3 D5.1 C5.2 Bb4.2 A4.2 D5.2 G4.4 | D5.6 G5.2 Bb5.6 G5.2 | F#5.6 G5.1 A5.1 G5.8 | Eb5.3 F5.1 Eb5.4 D5.8 | C5.3 D5.1 C5.2 Bb4.2 A4.2 F#5.2 G5.4", ("Hey!", "Hopa!", "Spin!"))
ajoute("lac-des-cygnes", "Le Lac des cygnes", "Trap, d’après Tchaïkovski", cn, 140, "trap", "Am|Am|Am F|Am E|Am|Am|Am F|Am",
 "E5.8 A4.2 B4.2 C5.2 D5.2 | E5.6 C5.2 E5.6 C5.2 | E5.6 A4.2 C5.2 A4.2 F4.2 C5.2 | A4.10 D5.2 C5.2 B4.2 | E5.8 A4.2 B4.2 C5.2 D5.2 | E5.6 C5.2 E5.6 C5.2 | E5.6 A4.2 C5.2 A4.2 F4.2 C5.2 | A4.12 r.4", ("On your toes!", "Black swan!", "Pirouette!"), tr=2)
ajoute("susanna", "Oh! Susanna", "Bluegrass, d’après Foster", cr_, 126, "country", "C|C G|C|G C|F|C G|C|G C",
 "E5.2 G5.2 G5.3 A5.1 G5.2 E5.2 C5.3 D5.1 | E5.2 E5.2 D5.2 C5.2 D5.6 C5.1 D5.1 | E5.2 G5.2 G5.3 A5.1 G5.2 E5.2 C5.3 D5.1 | E5.2 E5.2 D5.2 D5.2 C5.8 | F5.4 F5.4 A5.2 A5.4 A5.2 | G5.2 G5.2 E5.2 C5.2 D5.6 C5.1 D5.1 | E5.2 G5.2 G5.3 A5.1 G5.2 E5.2 C5.3 D5.1 | E5.2 E5.2 D5.2 D5.2 C5.6 C5.1 D5.1", ("All aboard!", "Banjo time!", "Full steam!"))
ajoute("cotton", "Cotton-Eyed Joe", "Country dance, traditionnel", cr_, 134, "country", "A|D|A|E A|A|A|A|E A",
 "E4.4 A4.4 C#5.2 A4.2 C#5.2 A4.2 | B4.4 C#5.4 D5.8 | E4.4 A4.4 C#5.2 A4.2 C#5.2 A4.2 | B4.2 A4.2 G#4.2 B4.2 A4.8 | F#5.4 E5.4 E5.2 D5.2 C#5.2 E5.2 | F#5.4 E5.4 A5.6 G#5.2 | F#5.4 E5.4 C#5.4 A4.2 C#5.2 | B4.2 A4.2 G#4.2 B4.2 A4.8", ("Swing it!", "Hoedown!", "Heel, toe!"), tr=5)
ajoute("entertainer", "The Entertainer", "Électro-swing, d’après Joplin", cr_, 128, "swing", "C|C|C|G C|C|C|D|G",
 "E5.2 C6.4 E5.2 C6.4 E5.2 C6.2 | C6.10 C6.2 D6.2 D#6.2 | E6.2 C6.2 D6.2 E6.4 B5.2 D6.4 | C6.12 D5.2 D#5.2 | E5.2 C6.4 E5.2 C6.4 E5.2 C6.2 | C6.12 A5.2 G5.2 | F#5.2 A5.2 C6.2 E6.4 D6.2 C6.2 A5.2 | D6.12 D5.2 D#5.2", ("Showtime!", "Swing!", "Razzle dazzle!"), tr=-2)
ajoute("cancan", "Can-can", "Eurodance, d’après Offenbach", cn, 144, "euro", "C G|C|G|C G|C G|C|G|G C",
 "C5.8 D5.2 F5.2 E5.2 D5.2 | G5.4 G5.4 G5.2 A5.2 E5.2 F5.2 | D5.4 D5.4 D5.2 F5.2 E5.2 D5.2 | C5.2 C6.2 B5.2 A5.2 G5.2 F5.2 E5.2 D5.2 | C5.8 D5.2 F5.2 E5.2 D5.2 | G5.4 G5.4 G5.2 A5.2 E5.2 F5.2 | D5.4 D5.4 D5.2 F5.2 E5.2 D5.2 | C5.2 G5.2 D5.2 E5.2 C5.8", ("Oh là là!", "Kick it!", "Higher!"))
ajoute("korobeiniki", "Korobeïniki", "Eurodance, traditionnel russe", cm, 142, "hard", "E|Am|E|Am|Dm|C|E|Am",
 "E5.4 B4.2 C5.2 D5.4 C5.2 B4.2 | A4.4 A4.2 C5.2 E5.4 D5.2 C5.2 | B4.6 C5.2 D5.4 E5.4 | C5.4 A4.4 A4.8 | r.2 D5.4 F5.2 A5.4 G5.2 F5.2 | E5.6 C5.2 E5.4 D5.2 C5.2 | B4.4 B4.2 C5.2 D5.4 E5.4 | C5.4 A4.4 A4.8", ("Let’s go!", "Stack it up!", "Speed up!"), tr=2)
ajoute("petite-nuit", "Petite musique de nuit", "Disco, d’après Mozart", cn, 122, "disco", "G|G|D|D|G|D|G|D",
 "G5.4 r.2 D5.2 G5.4 r.2 D5.2 | G5.2 D5.2 G5.2 B5.2 D6.8 | C6.4 r.2 A5.2 C6.4 r.2 A5.2 | C6.2 A5.2 F#5.2 A5.2 D5.8 | G5.4 G5.6 B5.2 A5.2 G5.2 | G5.2 F#5.2 F#5.6 A5.2 C6.2 F#5.2 | A5.2 G5.2 G5.6 B5.2 A5.2 G5.2 | G5.2 F#5.2 F#5.4 A5.2 C6.2 D6.4", ("Good evening!", "Wolfgang!", "Encore!"))
ajoute("canon", "Canon", "Trance, d’après Pachelbel", cn, 132, "euro", "D A|Bm F#m|G D|G A|D A|Bm F#m|G D|G A",
 "F#5.8 E5.8 | D5.8 C#5.8 | B4.8 A4.8 | B4.8 C#5.8 | A5.2 F#5.1 G5.1 A5.2 F#5.1 G5.1 A5.1 A4.1 B4.1 C#5.1 D5.1 E5.1 F#5.1 G5.1 | F#5.2 D5.1 E5.1 F#5.2 F#4.1 G4.1 A4.1 B4.1 A4.1 G4.1 A4.1 F#4.1 G4.1 A4.1 | G4.2 B4.1 A4.1 G4.2 F#4.1 E4.1 F#4.1 E4.1 D4.1 E4.1 F#4.1 G4.1 A4.1 B4.1 | G4.2 B4.1 A4.1 B4.2 C#5.1 D5.1 A4.1 B4.1 C#5.1 D5.1 E5.1 F#5.1 G5.1 A5.1", ("Float…", "Fly!", "Higher!"), tr=3)
ajoute("guillaume-tell", "Guillaume Tell", "Hardstyle, d’après Rossini", cn, 148, "hard", "E|E B|E|B E|E|E B|E|B E",
 "B4.1 B4.1 B4.2 B4.1 B4.1 B4.2 B4.1 B4.1 E5.2 F#5.2 G#5.2 | B4.1 B4.1 B4.2 B4.1 B4.1 E5.2 G#5.1 G#5.1 F#5.2 D#5.2 B4.2 | B4.1 B4.1 B4.2 B4.1 B4.1 B4.2 B4.1 B4.1 E5.2 F#5.2 G#5.2 | E5.1 G#5.1 B5.3 A5.1 G#5.1 F#5.1 E5.2 G#5.2 E5.4 | B4.1 B4.1 B4.2 B4.1 B4.1 B4.2 B4.1 B4.1 E5.2 F#5.2 G#5.2 | B4.1 B4.1 B4.2 B4.1 B4.1 E5.2 G#5.1 G#5.1 F#5.2 D#5.2 B4.2 | B4.1 B4.1 B4.2 B4.1 B4.1 B4.2 B4.1 B4.1 E5.2 F#5.2 G#5.2 | E5.1 G#5.1 B5.3 A5.1 G#5.1 F#5.1 E5.2 G#5.2 E5.4", ("Aim!", "Bullseye!", "Gallop!"))
ajoute("bella-ciao", "Bella ciao", "Deep house, traditionnel italien", cm, 124, "house", "Am|Am|Am|Am|Dm|Am|E|Am",
 "C5.4 A4.6 E4.2 A4.2 B4.2 | C5.4 A4.6 E4.2 A4.2 B4.2 | C5.4 B4.2 A4.2 C5.4 B4.2 A4.2 | E5.4 E5.4 E5.2 E5.2 D5.2 E5.2 | F5.4 F5.6 F5.2 E5.2 D5.2 | F5.4 E5.6 E5.2 D5.2 C5.2 | B4.4 E5.4 B4.4 C5.4 | A4.10 E4.2 A4.2 B4.2", ("Ciao!", "Bella!", "Clap clap!"), tr=3)
ajoute("drunken-sailor", "Drunken Sailor", "Folk punk, chant de marins", cr_, 138, "rock", "Dm|C|Dm|C Dm|Dm|C|Dm|C Dm",
 "A5.2 A5.1 A5.1 A5.2 A5.1 A5.1 A5.2 D5.2 F5.2 A5.2 | G5.2 G5.1 G5.1 G5.2 G5.1 G5.1 G5.2 C5.2 E5.2 G5.2 | A5.2 A5.1 A5.1 A5.2 A5.1 A5.1 A5.2 B5.2 C6.2 D6.2 | C6.2 A5.2 G5.2 E5.2 D5.4 D5.4 | A5.4 A5.4 A5.2 D5.2 F5.2 A5.2 | G5.4 G5.4 G5.2 C5.2 E5.2 G5.2 | A5.4 A5.4 A5.2 B5.2 C6.2 D6.2 | C6.2 A5.2 G5.2 E5.2 D5.4 D5.4", ("Ahoy!", "Heave ho!", "All hands!"))
ajoute("vive-le-vent", "Vive le vent", "Future house, d’après Pierpont", cm, 126, "house", "C|C|C|C|F|C|D|G",
 "E5.4 E5.4 E5.8 | E5.4 E5.4 E5.8 | E5.4 G5.4 C5.6 D5.2 | E5.12 r.4 | F5.4 F5.4 F5.6 F5.2 | F5.4 E5.4 E5.4 E5.2 E5.2 | E5.4 D5.4 D5.4 E5.4 | D5.8 G5.8", ("Ho ho ho!", "Snow time!", "Sleigh!"), tr=2)
ajoute("saints", "When the Saints", "Brass house, gospel traditionnel", cm, 124, "swing", "C|C|C|G|C|F|C G|C",
 "G5.8 r.2 C5.2 E5.2 F5.2 | G5.8 r.2 C5.2 E5.2 F5.2 | G5.4 E5.4 C5.4 E5.4 | D5.8 r.2 E5.2 E5.2 D5.2 | C5.6 C5.2 E5.4 G5.2 G5.2 | F5.8 r.4 E5.2 F5.2 | G5.4 E5.4 C5.4 D5.4 | C5.10 C5.2 E5.2 F5.2", ("March in!", "Hallelujah!", "Second line!"), tr=2)
ajoute("kalinka", "Kalinka", "Psytrance, d’après Larionov", cm, 146, "techno", "B7|B7 Em|B7|B7 Em|G|G|C A7|D B7",
 "A5.4 F#5.2 G5.2 A5.4 F#5.2 G5.2 | A5.4 G5.2 F#5.2 E5.4 B5.2 B5.2 | A5.3 G5.1 F#5.2 G5.2 A5.4 F#5.2 G5.2 | A5.4 G5.2 F#5.2 E5.4 B5.4 | B5.2 D6.2 C6.2 B5.1 A5.1 G5.4 D5.4 | B5.2 D6.2 C6.2 B5.1 A5.1 G5.4 D5.4 | E5.4 E5.2 F#5.2 A5.2 G5.2 F#5.2 E5.2 | D5.4 D5.4 D5.4 B5.4", ("Kalinka!", "Faster, faster!", "Davai!"))
ajoute("cucaracha", "La Cucaracha", "Cumbia électro, traditionnel mexicain", cm, 104, "perreo", "F|F|F|C|C|C|C|F",
 "F5.6 A5.4 C5.2 C5.2 C5.2 | F5.6 A5.10 | F5.4 F5.2 E5.2 E5.2 D5.2 D5.4 | C5.10 C5.2 C5.2 C5.2 | E5.6 G5.4 C5.2 C5.2 C5.2 | E5.6 G5.10 | C6.4 D6.2 C6.2 Bb5.2 A5.2 G5.4 | F5.10 C5.2 C5.2 C5.2", ("Arriba!", "Fiesta!", "Andale!"))
ajoute("printemps", "Le Printemps", "Tropical house, d’après Vivaldi", cn, 118, "afro", "E|E|E B|E B|E|E|A B|E",
 "G#5.2 G#5.2 G#5.2 F#5.1 E5.1 B5.6 B5.1 A5.1 | G#5.2 G#5.2 G#5.2 F#5.1 E5.1 B5.6 B5.1 A5.1 | G#5.2 A5.1 B5.1 A5.2 G#5.2 F#5.6 E5.2 | G#5.2 A5.1 B5.1 A5.2 G#5.2 F#5.4 r.2 E5.2 | B5.2 A5.1 G#5.1 A5.2 B5.2 C#6.2 B5.4 E5.2 | B5.2 A5.1 G#5.1 A5.2 B5.2 C#6.2 B5.4 E5.2 | C#6.2 B5.2 A5.2 G#5.2 F#5.2 G#5.2 F#5.4 | E5.14 E5.2", ("Wake up!", "Bloom!", "Butterflies!"))

# ===== Compositions originales =====
o = dict(libre=False)
ajoute("pavillon-noir", "Pavillon noir", "Épopée pirate", "cinema", 146, "epique", "Dm|Dm|Gm|A|Dm|Gm|Dm A|Dm",
 "D5.4 F5.2 A5.4 G5.2 F5.2 G5.2 | A5.6 D6.6 C6.4 | Bb5.4 A5.2 G5.4 F5.2 G5.2 A5.2 | E5.10 C#5.2 D5.2 E5.2 | F5.4 A5.2 D6.4 E6.2 D6.2 C6.2 | Bb5.6 G5.6 Bb5.4 | A5.3 A5.3 G5.2 F5.3 E5.3 C#5.2 | D5.12 r.4", ("Set sail!", "Boarding!", "Cannonballs!"), arp=[(0, 3, 3), (3, 3, 3), (6, 4, 2), (8, 5, 3), (11, 4, 3), (14, 3, 2)], **o)
ajoute("verano-lento", "Verano lento", "Pop latino à la guitare", cm, 90, "perreo", "Em|C|G|D|Em|C|G|D",
 "r.2 B4.2 E5.2 F#5.2 G5.3 F#5.3 E5.2 | E5.6 G5.2 F#5.3 E5.3 C5.2 | D5.3 D5.3 B4.2 D5.3 G5.3 F#5.2 | F#5.3 E5.3 D5.4 A4.2 B4.2 D5.2 | E5.3 B5.3 A5.2 G5.3 F#5.3 G5.2 | A5.3 G5.3 E5.6 G5.2 F#5.2 | G5.3 B5.3 A5.2 G5.3 D5.3 E5.2 | F#5.8 r.2 A5.2 G5.2 F#5.2", ("Suave…", "Caliente!", "Otra vez!"), arp=[(0, 3, 2), (2, 4, 1), (3, 5, 3), (6, 4, 2), (8, 6, 3), (11, 5, 3), (14, 4, 2)], **o)
ajoute("seoul-express", "Séoul Express", "K-pop électro", "pop", 132, "kpop", "Bm|Bm|G|A|Bm|D|Em|F#",
 "B4.2 B4.1 D5.1 r.2 B4.2 E5.2 D5.2 B4.2 A4.2 | B4.2 B4.1 D5.1 r.2 F#5.2 E5.2 D5.2 E5.4 | G5.2 F#5.2 r.2 D5.2 B4.2 D5.2 G5.4 | A5.2 A5.2 r.2 E5.2 C#5.2 E5.2 A5.4 | B5.3 B5.3 A5.2 F#5.4 D5.2 F#5.2 | A5.3 A5.3 F#5.2 D5.4 F#5.2 A5.2 | G5.2 G5.2 B5.2 G5.2 E5.2 G5.2 B5.4 | C#6.2 r.2 A#5.2 r.2 F#5.2 F#5.2 F#5.4", ("Next stop!", "Go go go!", "Superstar!"), arp=[(0, 3, 2), (2, 3, 1), (3, 5, 3), (6, 4, 2), (8, 3, 2), (11, 5, 2), (14, 4, 2)], **o)
ajoute("chrome", "Chrome", "French touch robotique", "electro", 122, "house", "Am|F|C|G|Am|F|C|G",
 "A5.3 C6.3 A5.2 G5.3 E5.3 G5.2 | A5.3 F5.3 A5.2 C6.4 B5.2 A5.2 | G5.3 E5.3 G5.2 C6.3 B5.3 G5.2 | B5.6 A5.2 G5.4 D5.4 | E6.3 C6.3 A5.2 E6.3 D6.3 C6.2 | C6.3 A5.3 F5.2 C6.4 D6.4 | E6.3 D6.3 C6.2 G5.3 A5.3 C6.2 | D6.6 B5.2 G5.4 A5.2 B5.2", ("Booting…", "Beep boop!", "Overclock!"), voix=dict(A=[(robot, -12, 1, 0)], B=[(robot, 0, .9, 0), (robot, -12, .5, 0), (lead, 0, .3, 0)], P=[(robot, 0, .9, 0)], plus=[(pl, 12, .4, .2)]), **o)
ajoute("tribunes", "Tribunes", "Rock de stade", cr_, 108, "rock", "Em|G|D|A|Em|G|C|B",
 "E5.4 G5.2 E5.2 B4.4 D5.4 | G5.4 B5.2 G5.2 D5.8 | F#5.4 A5.2 F#5.2 D5.4 E5.4 | E5.6 C#5.2 A4.8 | B5.4 B5.2 A5.2 G5.4 E5.4 | D6.4 B5.2 A5.2 G5.8 | C6.4 B5.2 G5.2 E5.4 G5.4 | F#5.4 D#5.4 B5.8", ("Stand up!", "Crowd goes wild!", "Encore!"), **o)
ajoute("blouson-rouge", "Blouson rouge", "Pop-funk années 80", "pop", 116, "disco", "Gm|Gm|Eb|F|Gm|Bb|Cm|D",
 "G5.2 Bb5.2 G5.2 r.2 F5.2 D5.2 F5.2 G5.2 | r.2 D5.2 F5.2 G5.6 Bb5.4 | G5.2 Bb5.2 G5.2 r.2 Eb5.2 G5.2 Bb5.4 | A5.3 F5.3 C5.2 F5.4 G5.2 A5.2 | Bb5.3 A5.3 G5.2 D6.4 C6.2 Bb5.2 | D6.3 Bb5.3 F5.2 Bb5.4 C6.4 | Eb6.3 D6.3 C6.2 G5.4 Bb5.2 C6.2 | A5.6 F#5.2 D5.4 F#5.2 A5.2", ("Slide!", "Who’s there?", "Spin around!"), **o)
ajoute("neons-84", "Néons 84", "Synthwave", "electro", 118, "synthwave", "Dm|Bb|F|C|Dm|Bb|F|C",
 "A5.6 F5.2 D5.4 E5.2 F5.2 | D5.6 F5.2 Bb5.8 | A5.4 C6.4 A5.4 F5.4 | G5.10 E5.2 F5.2 G5.2 | A5.6 D6.2 C6.4 A5.2 G5.2 | F5.6 G5.2 F5.4 D5.4 | C6.4 A5.4 F5.4 A5.4 | G5.6 C6.2 E6.4 C6.4", ("Start your engine!", "Night drive!", "Turbo!"), **o)
ajoute("paillettes", "Paillettes", "Pop disco scandinave", "pop", 120, "disco", "C|G|Am|F|C|G|F G|C",
 "E5.4 G5.2 E5.2 C6.4 B5.2 A5.2 | B5.6 G5.2 D5.4 G5.4 | C6.4 B5.2 A5.2 E5.4 A5.4 | A5.3 G5.3 F5.2 C6.8 | E6.4 D6.2 C6.2 G5.4 C6.4 | D6.3 C6.3 B5.2 G5.4 B5.4 | A5.2 C6.2 F6.4 D6.2 B5.2 G5.4 | C6.12 G5.4", ("Glitter!", "Take the stage!", "Douze points!"), voix=dict(A=[(pi, 0, .9, 0)], B=[(vio, 0, .5, -.2), (pi, 0, .8, 0), (lead, 0, .4, 0)], P=[(vio, 0, .7, 0), (pi, 0, .5, 0)], plus=[(cloche, 12, .3, .2)]), **o)
ajoute("ibiza", "Île blanche", "Trance d’été", "electro", 138, "euro", "Em|C|G|D|Em|C|G|D",
 "B5.2 E5.2 G5.2 B5.2 r.2 E5.2 G5.2 B5.2 | C6.2 E5.2 G5.2 C6.2 r.2 B5.2 G5.2 E5.2 | D6.2 G5.2 B5.2 D6.2 r.2 G5.2 B5.2 D6.2 | A5.2 F#5.2 D5.2 A5.2 r.2 B5.2 A5.2 F#5.2 | E6.2 B5.2 G5.2 E6.2 r.2 D6.2 B5.2 G5.2 | E6.2 C6.2 G5.2 E6.2 r.2 D6.2 C6.2 G5.2 | D6.2 B5.2 G5.2 D6.2 r.2 E6.2 D6.2 B5.2 | F#6.4 E6.4 D6.4 A5.4", ("Sunset!", "Hands up!", "All night!"), **o)
ajoute("zenith", "Zénith", "Big room festival", "electro", 128, "techno", "Gm|Gm|Eb|F|Gm|Gm|Cm|D",
 "G5.3 G5.3 G5.2 Bb5.2 A5.2 G5.2 D5.2 | G5.3 G5.3 G5.2 D6.2 C6.2 Bb5.4 | G5.3 G5.3 Eb5.2 Bb5.2 A5.2 G5.4 | F5.3 F5.3 A5.2 C6.4 A5.4 | G5.3 G5.3 G5.2 Bb5.2 A5.2 G5.2 D5.2 | D6.3 D6.3 D6.2 F6.2 Eb6.2 D6.4 | Eb6.3 D6.3 C6.2 Bb5.2 C6.2 G5.4 | A5.2 A5.2 A5.2 A5.2 C6.4 D6.4", ("Jump!", "Hands up!", "Mainstage!"), **o)
ajoute("savane", "Savane", "Afro-pop", cm, 122, "afro", "G|D|Em|C|G|D|Em|C",
 "D5.3 G5.3 G5.2 B5.3 A5.3 G5.2 | A5.3 F#5.3 D5.2 F#5.6 A5.2 | B5.3 B5.3 G5.2 E5.3 G5.3 A5.2 | G5.3 E5.3 C5.2 E5.8 | D6.3 D6.3 B5.2 G5.3 B5.3 D6.2 | C6.2 A5.2 F#5.4 A5.2 D6.2 A5.4 | B5.3 G5.3 E5.2 G5.3 B5.3 A5.2 | G5.6 E5.2 G5.8", ("Sunrise!", "Run wild!", "Drum circle!"), **o)
ajoute("bombay", "Bombay Express", "Bhangra pop", cm, 104, "bhangra", "D|D|Gm|D|D|Gm|Cm|D",
 "D5.2 Eb5.2 F#5.4 F#5.2 G5.2 F#5.2 Eb5.2 | D5.4 F#5.2 A5.2 G5.2 F#5.2 Eb5.2 F#5.2 | G5.3 A5.3 Bb5.2 A5.2 G5.2 F#5.2 G5.2 | A5.6 G5.2 F#5.2 Eb5.2 D5.4 | A5.3 A5.3 Bb5.2 A5.2 G5.2 F#5.4 | G5.2 Bb5.2 D6.4 C6.2 Bb5.2 A5.2 G5.2 | C6.2 Bb5.2 A5.2 G5.2 Eb5.2 F#5.2 G5.4 | F#5.2 G5.2 F#5.2 Eb5.2 D5.8", ("Balle balle!", "Chalo!", "Big dance!"), **o)
ajoute("minuit-808", "Minuit 808", "Trap", "pop", 142, "trap", "Am|F|Dm|E|Am|F|Dm|E",
 "E5.6 C5.2 A4.4 B4.2 C5.2 | C5.6 A4.2 F5.8 | D5.4 F5.4 E5.4 D5.4 | B4.8 G#4.4 B4.4 | A5.6 E5.2 C5.4 D5.2 E5.2 | F5.6 C5.2 A5.8 | F5.4 E5.4 D5.4 A4.4 | G#5.8 E5.4 B4.4", ("Midnight!", "Drop the 808!", "Skrrt!"), **o)
ajoute("cuivres-chauds", "Cuivres chauds", "Ska festif", cr_, 150, "ska", "Bb|Gm|Eb|F|Bb|Gm|Eb|F",
 "F5.4 D5.2 F5.2 Bb5.4 F5.4 | D5.4 G5.2 F5.2 D5.8 | Eb5.4 G5.2 Bb5.2 C6.4 Bb5.4 | A5.6 G5.2 F5.8 | D6.4 Bb5.2 D6.2 C6.2 Bb5.2 F5.4 | Bb5.4 G5.2 Bb5.2 D6.8 | C6.2 Bb5.2 G5.2 Eb5.2 G5.4 Bb5.4 | C6.4 A5.4 F5.8", ("Pick it up!", "Skank!", "Horns up!"), **o)
ajoute("mission", "Mission secrète", "Espionnage big band", "cinema", 126, "espion", "Em|Em|Am|Am|Em|C|B|Em",
 "E5.2 r.2 E5.2 G5.2 r.2 F#5.2 D#5.4 | E5.6 B5.2 Bb5.2 A5.2 G5.4 | A5.2 r.2 A5.2 C6.2 r.2 B5.2 G#5.4 | A5.6 E6.2 Eb6.2 D6.2 C6.4 | B5.4 G5.2 E5.2 D#5.2 E5.2 F#5.2 G5.2 | C6.6 B5.2 A5.4 F#5.4 | B5.2 r.2 B5.2 D#6.2 r.2 F#6.2 D#6.4 | E6.12 r.4", ("Sneak in!", "Alarm!", "Escape!"), **o)
ajoute("duel", "Duel au soleil", "Western cinématique", "cinema", 112, "western", "Dm|C|Bb|A|Dm|C|Bb|A",
 "D5.4 A5.8 G5.2 F5.2 | E5.4 G5.8 F5.2 E5.2 | D5.4 F5.4 Bb5.6 A5.2 | A5.8 G#5.2 A5.2 E5.4 | D6.6 C6.2 A5.4 F5.4 | E6.6 D6.2 C6.4 G5.4 | F5.3 G5.3 A5.2 Bb5.4 D6.4 | C#6.8 A5.8", ("High noon!", "Draw!", "Last bullet!"), **o)

if __name__ == "__main__":
    k, n = (int(x) for x in sys.argv[1].split("/")) if len(sys.argv) > 1 and "/" in sys.argv[1] else (0, 1)
    ids = [a for a in sys.argv[1:] if "/" not in a]
    for i, d in enumerate(L):
        if i % n == k and (not ids or d["id"] in ids): produire(d)
