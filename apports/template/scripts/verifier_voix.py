"""Contrôle la voix off après le calage.  python scripts/verifier_voix.py projects/<nom>"""
import json, os, sys
import numpy as np
from outils import lire_audio
p = sys.argv[1]; d = json.load(open(os.path.join(p, "words.json"), encoding="utf-8")); m = d["words"]; a = lire_audio(os.path.join(p, d["voix"]), 16000)
deb, dur = m[0]["t"], d["speech_end"] - m[0]["t"]; debit = len(m) / dur * 60
trous = [m[i + 1]["t"] - m[i]["end"] for i in range(len(m) - 1)]; pauses = [t for t in trous if t >= 0.15]; med = float(np.median(pauses)) if pauses else 0.0
n = len(a) // 1600; db = 20 * np.log10(np.sqrt((a[: n * 1600].reshape(n, 1600) ** 2).mean(axis=1) + 1e-12)); voix = np.median(db[db > -40]) if (db > -40).any() else -60; bruit = np.percentile(db, 5)
soucis = []
def ligne(nom, val, ok, conseil=""):
    print(f"  {'ok      ' if ok else 'À REVOIR'} {nom:22s} {val}{'   ' + conseil if not ok else ''}"); ok or soucis.append(nom)
print(f"voix off : {len(m)} mots, {dur:.1f} s de parole")
ligne("débit", f"{debit:.0f} mots/min (normal : 140 à 185)", 130 <= debit <= 200, "trop lent" if debit < 130 else "trop pressé")
ligne("pauses", f"{med:.2f} s en moyenne (idéal : 0,30 à 0,50)", med <= 0.6, "propose de les raccourcir : scripts/raccourcir_pauses.py")
ligne("début", f"{deb:.2f} s avant le premier mot", deb < 0.6, "couper le silence du début")
ligne("niveau", f"{voix:.0f} dB", voix > -35, "voix enregistrée trop bas")
ligne("saturation", f"{(np.abs(a) > 0.985).mean() * 100:.3f} %", (np.abs(a) > 0.985).mean() < 0.0005, "la voix sature : baisser le micro")
ligne("bruit de fond", f"{voix - bruit:.0f} dB sous la voix", voix - bruit > 20, "pièce ou micro bruyant")
print("RÉSULTAT :", "bonne voix off" if not soucis else "à revoir : " + ", ".join(soucis))
