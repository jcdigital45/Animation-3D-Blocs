"""Cale les mots du script sur la voix off (français par défaut).
  python scripts/caler.py projects/<nom> [--voix fichier] [--langue fr] [--sans-ia]
Lit script.txt et audio/voix.*  ->  écrit words.json : un temps de début et de fin par mot du script.
Avec faster-whisper, les mots sont écoutés ; sinon le calage se fait sur les silences (le texte doit être exactement ce qui est lu)."""
import argparse, bisect, difflib, glob, json, os, re, sys, unicodedata
import numpy as np
from outils import lire_audio

F = 16000
def simple(m):
    m = unicodedata.normalize("NFD", m.lower().replace("œ", "oe").replace("æ", "ae"))
    return "".join(c for c in m if c.isalnum())
def syllabes(m):
    s = simple(m)
    if s.isdigit(): return 2.2 * len(s)
    v = len(re.findall(r"[aeiouy]+", s))
    if v > 1 and re.search(r"[^aeiouy]e(s|nt)?$", s): v -= 1      # e muet
    return 0.9 * max(1, v) + 0.2 * len(s)

def silences(a):
    n = F // 100
    e = np.sqrt(np.mean(a[: len(a) // n * n].reshape(-1, n) ** 2, axis=1) + 1e-12)
    db = np.convolve(20 * np.log10(e), np.ones(3) / 3, "same")
    bas, haut = np.percentile(db, 5), np.percentile(db, 90)
    muet = db < max(bas + 0.3 * (haut - bas), haut - 38)
    actif = np.flatnonzero(~muet)
    if not len(actif): sys.exit("La voix off est vide ou trop faible.")
    deb, fin, i, blocs = actif[0], actif[-1] + 1, actif[0], []
    while i < fin:
        j = i
        while j < fin and muet[j]: j += 1
        if j - i >= 12: blocs.append((i / 100, j / 100))
        i = max(j, i + 1)
    return deb / 100, fin / 100, blocs

def par_silences(a, mots):
    """Programmation dynamique : les fins de phrase tombent sur les silences, les mots se partagent la parole selon leurs syllabes."""
    deb, fin, blocs = silences(a)
    phrases, cur = [], []
    for i, m in enumerate(mots):
        cur.append(i)
        if re.search(r"[.!?…:]+[»”\"]?$", m): phrases.append(cur); cur = []
    if cur: phrases.append(cur)
    cum = np.cumsum([0.0] + [b - x for x, b in blocs]); parle = fin - deb - cum[-1]
    w = np.array([syllabes(m) for m in mots]); p = np.array([w[x].sum() for x in phrases]); att = p / p.sum() * parle
    pos = np.array([x - deb - cum[k] for k, (x, _) in enumerate(blocs)]); N, K = len(phrases), len(blocs); bornes = []
    if N > 1 and K >= N - 1:
        bonus = np.minimum([b - x for x, b in blocs], 0.9) * 1.6; C = np.full((N, K), 1e18); P = np.zeros((N, K), int)
        C[0] = (pos - att[0]) ** 2 / (att[0] + 0.3) - bonus
        for i in range(1, N - 1):
            for k in range(i, K):
                c = C[i - 1, :k] + (pos[k] - pos[:k] - att[i]) ** 2 / (att[i] + 0.3); j = int(np.argmin(c)); C[i, k] = c[j] - bonus[k]; P[i, k] = j
        k = int(np.argmin(C[N - 2] + (parle - pos - att[-1]) ** 2 / (att[-1] + 0.3)))
        for i in range(N - 2, -1, -1): bornes.append(blocs[k]); k = P[i, k]
        bornes.reverse()
    else:
        for x in np.cumsum(att)[:-1]: t = float(deb + x + cum[int(np.searchsorted(pos, x))]); bornes.append((t, t))
    debs, fins, res = [deb] + [b for _, b in bornes], [x for x, _ in bornes] + [fin], [None] * len(mots)
    for ph, d, f in zip(phrases, debs, fins):
        dedans = [(x, b) for x, b in blocs if x > d + 0.02 and b < f - 0.02]; W = w[ph]; tot = f - d - sum(b - x for x, b in dedans); cu = np.concatenate([[0], np.cumsum(W) / W.sum() * tot])
        virg = [i + 1 for i, m in enumerate(ph[:-1]) if mots[m][-1] in ",;"]; anc = [(0, d, d)]; vu, t0 = 0.0, d
        for x, b in dedans:
            vu += x - t0; t0 = b
            cand = [i for i in virg if i > anc[-1][0] and abs(cu[i] - vu) < 0.8] or [i for i in range(anc[-1][0] + 1, len(ph)) if abs(cu[i] - vu) < 0.5]
            if cand: anc.append((min(cand, key=lambda i: abs(cu[i] - vu)), x, b))
        anc.append((len(ph), f, f))
        for (i, _, b), (j, x, _) in zip(anc, anc[1:]):
            s, t = W[i:j].sum(), b
            for k in range(i, j): q = t + W[k] / s * max(0.02, x - b); res[ph[k]] = (t, q); t = q
    return res, fin, 0

def par_ecoute(a, mots, langue):
    from faster_whisper import WhisperModel
    segs, _ = WhisperModel("small", device="cpu", compute_type="int8").transcribe(a, word_timestamps=True, vad_filter=False, language=langue)
    entendu = [(simple(w.word), w.start, w.end) for s in segs for w in s.words]
    # alignement lettre par lettre : insensible aux coupures « l'eau » / « l' eau », « aujourd'hui », traits d'union
    ha, ht = "", []
    for m, d, f in entendu:
        for k in range(len(m)): ht.append((d + (f - d) * k / len(m), d + (f - d) * (k + 1) / len(m)))
        ha += m
    sa, qui = "", []
    for i, m in enumerate(mots): s = simple(m); sa += s; qui += [i] * len(s)
    res = [None] * len(mots)
    for x, y, n in difflib.SequenceMatcher(None, sa, ha, autojunk=False).get_matching_blocks():
        if n < 2 and n != 0 and len(simple(mots[qui[x]])) > 1: continue
        for k in range(n):
            i, (d, f) = qui[x + k], ht[y + k]; res[i] = (min(d, res[i][0]), max(f, res[i][1])) if res[i] else (d, f)
    perdus = [i for i, t in enumerate(res) if t is None]; fin = silences(a)[1]
    ok = [i for i, t in enumerate(res) if t is not None]
    if not ok: raise RuntimeError("aucun mot reconnu")
    for i in perdus:
        q = bisect.bisect(ok, i); p0, n0 = (ok[q - 1] if q else None), (ok[q] if q < len(ok) else None)
        t0, t1 = res[p0][1] if p0 is not None else 0.0, res[n0][0] if n0 is not None else fin
        serie = [k for k in perdus if (p0 is None or k > p0) and (n0 is None or k < n0)]; pas = max(0.02, (t1 - t0) / len(serie)); res[i] = (t0 + serie.index(i) * pas, t0 + (serie.index(i) + 1) * pas)
    if perdus: print("  mots devinés (mal entendus) :", ", ".join(mots[i] for i in perdus[:12]))
    return res, fin, len(perdus)

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("projet"); ap.add_argument("--voix"); ap.add_argument("--langue", default="fr"); ap.add_argument("--sans-ia", action="store_true"); o = ap.parse_args()
    voix = o.voix or next(iter(sorted(glob.glob(os.path.join(o.projet, "audio", "voix.*")))), None)
    if not voix: sys.exit(f"Voix off absente : mets-la dans {o.projet}/audio/voix.mp3 (ou .wav, .m4a)")
    mots = []
    for m in open(os.path.join(o.projet, "script.txt"), encoding="utf-8").read().replace("’", "'").split():
        if simple(m) or m in ("%", "€", "$"): mots.append(m)
        elif mots: mots[-1] += m                          # « mens ? » : la ponctuation isolée rejoint son mot
    a = lire_audio(voix, F); methode = "silences"
    if not o.sans_ia:
        try: res, fin, perdus = par_ecoute(a, mots, o.langue); methode = "écoute"
        except Exception as e: print(f"  écoute impossible ({type(e).__name__}) : calage sur les silences")
        else:
            if perdus > 0.25 * len(mots): print(f"  ATTENTION : {perdus} mots sur {len(mots)} non reconnus. Le script est-il bien le texte lu ?")
    if methode == "silences": res, fin, _ = par_silences(a, mots)
    t = 0.0; out = []
    for m, (d, f) in zip(mots, res): d = max(d, t + 0.001); f = max(f, d + 0.04); out.append({"w": m, "t": round(float(d), 3), "end": round(float(f), 3)}); t = d
    json.dump({"speech_end": round(float(max(fin, out[-1]["end"])), 3), "words": out, "voix": os.path.relpath(voix, o.projet).replace("\\", "/"), "methode": methode}, open(os.path.join(o.projet, "words.json"), "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    print(f"{len(mots)} mots calés par {methode}, parole jusqu'à {fin:.2f} s -> {o.projet}/words.json")
