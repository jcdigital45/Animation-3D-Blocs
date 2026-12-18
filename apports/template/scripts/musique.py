"""Musique de fond synthétisée, libre de droits : kalimba, basse douce, nappe et petites percussions."""
import numpy as np
STYLES = {  # tempo, accords (demi-tons depuis do3), percussions, densité de la kalimba
    "mystere": (84, [[9, 12, 16], [5, 9, 12], [2, 5, 9], [4, 8, 11]], .5, .45), "joyeux": (108, [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]], 1, .75),
    "aventure": (120, [[9, 12, 16], [7, 11, 14], [5, 9, 12], [7, 11, 14]], 1, .6), "tendre": (72, [[5, 9, 12], [0, 4, 7], [9, 12, 16], [7, 11, 14]], .2, .5)}
def composer(style, n, SR):
    if style not in STYLES: raise SystemExit(f"ambiance inconnue : {style}. Choix : {', '.join(STYLES)}, aucune")
    bpm, acc, perc, dens = STYLES[style]; r = np.random.default_rng(len(style) * 7); y = np.zeros(n + SR * 3, np.float32); d8 = 30 / bpm; hz = lambda s: 130.81 * 2 ** (s / 12)
    def pose(t, w, g): i = int(t * SR); w = w[: max(0, len(y) - i)]; y[i:i + len(w)] += w * g
    def note(f, dur, k): t = np.arange(int(dur * SR)) / SR; return (np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-t * 6) + .12 * np.sin(2 * np.pi * 5.4 * f * t) * np.exp(-t * 22)) * np.exp(-t * k) * np.minimum(1, t * 400)
    tt = np.arange(int(d8 * 8 * SR * 1.15)) / SR; env = np.minimum(1, tt / .5) * np.minimum(1, (tt[-1] - tt) / .6)
    f_ = 95 * np.exp(-np.arange(int(.22 * SR)) / SR * 16) + 55; grave = np.sin(2 * np.pi * np.cumsum(f_) / SR) * np.exp(-np.arange(len(f_)) / SR * 17); b = r.standard_normal(int(.06 * SR)); sec = np.diff(b, prepend=0) * np.exp(-np.arange(len(b)) / SR * 70)
    tape = note(330, .12, 34); T, m, k = n / SR, 0.0, 0
    while m < T:
        a = acc[k % 4]
        pose(m, sum(np.sin(2 * np.pi * hz(s) * tt + i) + .3 * np.sin(4 * np.pi * hz(s) * 1.002 * tt) for i, s in enumerate(a)) * env, .05)
        for q, s in ((0, a[0] - 12), (3, a[0] - 12), (6, a[2] - 24)): pose(m + q * d8, note(hz(s), .9, 4), .2)
        for q in range(8):
            t = m + q * d8 + r.uniform(0, .008)
            if r.random() < dens or q == 0: pose(t, note(hz(a[int(r.integers(3))] + 12 * int(r.integers(1, 3))), 1.1, 4.2), .11 * r.uniform(.7, 1))
            if perc > .3 or k % 2: 
                if q in (0, 3, 6): pose(t, grave, .34 * perc)
                if q % 2: pose(t, sec, .05 * perc)
                if perc >= 1 and q in (2, 5, 7): pose(t, tape, .07)
        m += 8 * d8; k += 1
    return y[:n]
