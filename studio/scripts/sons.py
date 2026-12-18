"""Fabrique les bruitages de ponctuation du studio (synthèse, libres de droits).  python scripts/sons.py"""
import os
import numpy as np
from outils import ecrire_wav
SR = 48000; r = np.random.default_rng(5); T = lambda d: np.arange(int(d * SR)) / SR; lis = lambda x, k: np.convolve(x, np.ones(k) / k, "same")
def glis(f0, f1, d, k): t = T(d); f = f0 * (f1 / f0) ** (t / d); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * k) * np.minimum(1, t * 900)
def souffle(d, c=.5, k0=70, k1=8): t = T(d) / d; b = r.standard_normal(len(t)); e = np.where(t < c, t / c, (1 - t) / (1 - c)) ** 1.8; return (lis(b, k0) * 5 * (1 - e) + lis(b, k1) * 1.6 * e) * e
def cloche(f, d, k=5): t = T(d); return sum(np.sin(2 * np.pi * f * h * t) * np.exp(-t * k * (1 + i * .7)) / (1 + i) for i, h in enumerate((1, 2.01, 2.76, 5.4)))
def monte(d, p=2.2): t = T(d) / d; b = lis(r.standard_normal(len(t)), 12); s = np.sin(2 * np.pi * np.cumsum(90 * 2 ** (t * 3)) / SR) + .5 * np.sin(2 * np.pi * np.cumsum(91.5 * 2 ** (t * 3)) / SR); return (b * 1.6 + s * .35) * t ** p * np.minimum(1, (1 - t) * 60)
def ensemble(d, *q): y = np.zeros(int(d * SR)); [y.__setitem__(slice(int(t * SR), int(t * SR) + len(w[: len(y) - int(t * SR)])), y[int(t * SR):int(t * SR) + len(w)] + w[: len(y) - int(t * SR)] * g) for t, w, g in q]; return y
tic = lambda f: glis(f, f * .6, .03, 120)
S = {"pop_doux": glis(420, 760, .12, 26), "pop": glis(300, 900, .16, 22), "pop_grave": glis(180, 420, .2, 18), "pop_cloche": ensemble(.9, (0, glis(400, 900, .12, 24), 1), (.04, cloche(1180, .8), .4)),
 "clic": ensemble(.12, (0, tic(2400), 1), (.05, tic(1700), .6)), "souffle_court": souffle(.22), "souffle": souffle(.55), "souffle_long": souffle(1.0, .6), "transition": ensemble(.9, (0, souffle(.7, .7), 1), (.45, cloche(660, .45, 8), .3)),
 "montee": monte(1.8), "montee_peur": monte(5.0, 2.8) + ensemble(5.0, *[(i * .6, glis(60, 45, .4, 9), .5 + i * .06) for i in range(8)]), "horloge": ensemble(3.0, *[(i * .5, tic(1900 if i % 2 else 2500), 1) for i in range(6)]),
 "argent": ensemble(.9, (0, tic(2600), .7), (.07, cloche(1975, .4), .6), (.17, cloche(2637, .7), .8)), "revelation": ensemble(1.6, *[(i * .07, cloche(f, 1.4, 3), .5) for i, f in enumerate((523, 659, 784, 1047, 1319))]),
 "magie": ensemble(1.5, *[(i * .06, cloche(1200 * 2 ** (int(r.integers(0, 5)) * 3 / 12), .7, 8), .35) for i in range(14)]), "boing": (lambda t: np.sin(2 * np.pi * np.cumsum(170 + 80 * np.sin(2 * np.pi * 9 * t)) / SR) * np.exp(-t * 6))(T(.6)),
 "rate": ensemble(1.3, *[(i * .3, glis(f, f * .94, .3 if i < 3 else .4, 3) + .4 * glis(f * 2, f * 1.88, .3 if i < 3 else .4, 4), .7) for i, f in enumerate((311, 294, 277, 262))]), "porte": ensemble(.7, (0, glis(120, 60, .3, 14), 1), (0, lis(r.standard_normal(4000), 20) * np.exp(-np.arange(4000) / 600), 1.2), (.12, tic(700), .5)),
 "choc": glis(120, 42, .5, 8) + np.pad(lis(r.standard_normal(3000), 30) * np.exp(-np.arange(3000) / 500) * 1.5, (0, int(.5 * SR) - 3000)), "fouet": souffle(.4, .62, 50, 5), "pas": ensemble(1.2, *[(i * .3, lis(r.standard_normal(2400), 25) * np.exp(-np.arange(2400) / 320), 1 if i % 2 else .8) for i in range(4)]), "tam_tam": ensemble(1.6, *[(t, glis(f, f * .55, .32, 11), g) for t, f, g in ((0, 190, 1), (.28, 260, .7), (.42, 260, .7), (.7, 190, 1), (.98, 300, .7), (1.12, 260, .7), (1.26, 190, .9))])}
os.makedirs("sons", exist_ok=True)
for k, w in S.items(): ecrire_wav(f"sons/{k}.wav", w / np.abs(w).max() * .8, SR)
print(len(S), "bruitages :", ", ".join(S))
