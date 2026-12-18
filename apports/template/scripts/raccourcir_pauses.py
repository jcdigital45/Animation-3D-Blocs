"""Raccourcit les pauses de la voix off sans toucher aux mots. L'original est gardé (audio/originale_voix.*).
  python scripts/raccourcir_pauses.py projects/<nom> [--cible 0.4]     puis relancer caler.py"""
import argparse, json, os
import numpy as np
from outils import ecrire_wav, lire_audio
from caler import silences
ap = argparse.ArgumentParser(); ap.add_argument("projet"); ap.add_argument("--cible", type=float, default=0.4); o = ap.parse_args()
d = json.load(open(os.path.join(o.projet, "words.json"), encoding="utf-8")); src = os.path.join(o.projet, d["voix"]); SR = 48000; a = lire_audio(src, SR)
_, _, blocs = silences(lire_audio(src, 16000)); bornes = [b - x for x, b in blocs if b - x >= 0.15]; k = min(1, o.cible / float(np.median(bornes))) if bornes else 1
out, pos, f = [], 0, int(0.008 * SR)
for x, b in blocs:
    vire = min((b - x) * (1 - k), b - x - 0.16)
    if vire < 0.04: continue
    c = int((x + b) / 2 * SR); r = int(vire * SR) // 2; seg = a[pos:c - r].copy(); seg[-f:] *= np.linspace(1, 0, f); out.append(seg); pos = c + r; a[pos:pos + f] *= np.linspace(0, 1, f)
out.append(a[pos:]); y = np.concatenate(out); dos, nom = os.path.split(src); os.replace(src, os.path.join(dos, "originale_" + nom)); ecrire_wav(os.path.join(dos, "voix.wav"), y, SR)
print(f"{len(a) / SR:.1f} s -> {len(y) / SR:.1f} s. Nouvelle voix : audio/voix.wav. Relance caler.py.")
