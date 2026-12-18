"""Mélange voix, musique et bruitages.
  python scripts/mixer.py projets/<nom> [--musique fichier | --ambiance mystere|joyeux|aventure|tendre|aucune] [--musique-db 13]
La voix garde tout son naturel : on règle seulement son volume. La musique s'efface un peu quand elle parle."""
import argparse, json, os
import numpy as np
from musique import composer
from outils import ecrire_wav, lire_audio
SR = 48000; ap = argparse.ArgumentParser(); ap.add_argument("projet"); ap.add_argument("--musique"); ap.add_argument("--ambiance", default="mystere"); ap.add_argument("--musique-db", type=float, default=13); o = ap.parse_args()
w = json.load(open(os.path.join(o.projet, "words.json"), encoding="utf-8")); n = int((w["speech_end"] + 1.1) * SR); db = lambda x: 10 ** (x / 20); cale = lambda x: np.pad(x[:n], (0, max(0, n - len(x))))
force = lambda x: float(np.sqrt(np.mean(x[np.abs(x) > 2e-3] ** 2))) if (np.abs(x) > 2e-3).any() else 1.0
voix = cale(lire_audio(os.path.join(o.projet, w["voix"]), SR)); voix = voix * (db(-15) / force(voix)); cible = force(voix)
mus = np.zeros(n) if o.ambiance == "aucune" and not o.musique else np.resize(lire_audio(o.musique, SR), n) if o.musique else composer(o.ambiance, n, SR); mus = mus * (cible * db(-o.musique_db) / force(mus)) if mus.any() else mus
pas = SR // 50; e = np.sqrt(np.convolve(np.array([np.mean(voix[i:i + pas] ** 2) for i in range(0, n, pas)]), np.ones(12) / 12, "same")); mus *= np.interp(np.arange(n), np.arange(len(e)) * pas, np.where(e > cible * .15, 1, 1.5))
d = int(1.0 * SR); mus[-d:] *= np.linspace(1, 0, d) ** 1.5; mus[:2400] *= np.linspace(0, 1, 2400); fx, B = np.zeros(n), json.load(open(os.path.join(o.projet, "bruitages.json"), encoding="utf-8")); banque = {}
for b in B:
    s = banque.setdefault(b["son"], lire_audio(f"sons/{b['son']}.wav", SR)); i = int(b["t"] * SR)
    if "duree" in b: k = int(b["duree"] * SR); x = np.take(s, (i + np.arange(k)) % len(s)) * (cible * db(-17) / force(s)); f = min(k // 3, 4800); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
    else: x = s * (.34 / max(1e-6, np.abs(s).max()))
    x = x[:max(0, n - i)] * db(b.get("db", 0)); fx[i:i + len(x)] += x
y = voix + mus + np.tanh(fx * 1.8) / 1.8; c = np.abs(y).max(); y = np.where(np.abs(y) > .8, np.sign(y) * (.8 + .17 * np.tanh((np.abs(y) - .8) / .17)), y); ecrire_wav(os.path.join(o.projet, "son.wav"), y, SR)
print(f"son.wav : {n / SR:.1f} s, musique {o.musique or o.ambiance} à {o.musique_db:.0f} dB sous la voix, {len(B)} bruitages, crête {20 * np.log10(np.abs(y).max()):.1f} dB (avant limite {20 * np.log10(c):.1f})")
