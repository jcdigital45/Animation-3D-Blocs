"""Contrôle la vidéo finie : taille, durée, images noires ou figées, son. Écrit une planche de contrôle.
  python scripts/controler.py projects/<nom> out/<nom>.mp4"""
import json, os, sys
import cv2, numpy as np
from outils import lire_audio
p, v = sys.argv[1:3]; F = json.load(open(os.path.join(p, "final.json"), encoding="utf-8")); W = json.load(open(os.path.join(p, "words.json"), encoding="utf-8")); att = sum(s["frames"] for s in F["shots"]["shots"])
c = cv2.VideoCapture(v); n = noir = fig = serie = 0; pire = 0; pre = None; deb, x = set(), 0; T = []
for s in F["shots"]["shots"]: deb.add(x + s["frames"] // 2); x += s["frames"]
while True:
    ok, f = c.read()
    if not ok: break
    g = cv2.resize(f, (54, 96)).astype(np.int16); noir += g.mean() < 4
    serie = serie + 1 if pre is not None and np.abs(g - pre).mean() < 0.04 else 0; pire = max(pire, serie); pre = g
    if n in deb: T.append(cv2.resize(f, (180, round(180 * f.shape[0] / f.shape[1]))))
    n += 1
h, w = f.shape[:2] if f is not None else (int(c.get(4)), int(c.get(3))); a = lire_audio(v, 16000); crete = 20 * np.log10(np.abs(a).max() + 1e-9); niv = 20 * np.log10(np.sqrt((a[np.abs(a) > 1e-3] ** 2).mean()) + 1e-9)
S = [("images", f"{n} (attendu {att})", abs(n - att) <= 1), ("taille", f"{w} x {h}", w == F["shots"]["width"]), ("images noires", noir, noir == 0), ("plus long arrêt sur image", f"{pire / 30:.2f} s", pire < 24), ("son", f"niveau {niv:.0f} dB, crête {crete:.1f} dB", niv > -30 and crete < 0), ("durée du son", f"{len(a) / 16000:.1f} s pour {W['speech_end']:.1f} s de parole", len(a) / 16000 >= W["speech_end"] - .15)]
for k, x, ok in S: print(f"  {'ok      ' if ok else 'À REVOIR'} {k:28s} {x}")
C = 12; V = np.zeros_like(T[0]); T += [V] * (-len(T) % min(C, len(T))); C = min(C, len(T)); cv2.imwrite(os.path.splitext(v)[0] + "_controle.jpg", np.vstack([np.hstack(T[i:i + C]) for i in range(0, len(T), C)]))
