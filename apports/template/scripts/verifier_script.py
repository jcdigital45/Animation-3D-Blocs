"""Contrôle un script français avant l'enregistrement.
  python scripts/verifier_script.py projects/<nom> [--duree 120] [--genre monde|voyage]
Compte les mots, la durée au débit normal (155 mots/min), la longueur des phrases, la structure, et compare avec les autres projets du studio."""
import argparse, glob, os, re, statistics as st
ap = argparse.ArgumentParser(); ap.add_argument("projet"); ap.add_argument("--duree", type=float, default=120); ap.add_argument("--genre", default="monde"); o = ap.parse_args()
lire = lambda p: open(p, encoding="utf-8").read().strip().replace("’", "'")
mots = lambda t: [m for m in t.lower().split() if re.search(r"\w", m)]
t = lire(os.path.join(o.projet, "script.txt")); ph = [p.strip() for p in re.split(r"(?<=[.!?…])\s+", t) if re.search(r"\w", p)]; L = [len(mots(p)) for p in ph]; N = sum(L); soucis = []
def ligne(nom, val, ok, conseil=""):
    print(f"  {'ok      ' if ok else 'À REVOIR'} {nom:28s} {val}{'   ' + conseil if not ok else ''}"); ok or soucis.append(nom)
cible = o.duree / 60 * 155; ou = lambda i: round(sum(L[:i]) / N * 100)
print(f"script : {N} mots, environ {N / 155 * 60:.0f} s lu normalement")
ligne("longueur", f"{N} mots (visé : {cible * .88:.0f} à {cible * 1.12:.0f})", cible * .88 <= N <= cible * 1.12)
ligne("phrase moyenne", f"{st.median(L):.0f} mots (visé : 5 à 9)", 5 <= st.median(L) <= 9.5, "phrases plus courtes" if st.median(L) > 9 else "phrases trop hachées")
ligne("phrase la plus longue", f"{max(L)} mots", max(L) <= 24, f"couper : « {ph[L.index(max(L))][:60]}… »")
ligne("phrases très courtes", f"{sum(x <= 4 for x in L) / len(L) * 100:.0f} % (visé : 15 à 45)", .12 <= sum(x <= 4 for x in L) / len(L) <= .48, "varier le rythme")
if o.genre == "monde" and o.duree < 60: print("  info     structure complète vérifiée seulement à partir de 60 s")
elif o.genre == "monde":
    ligne("ouverture", ph[0][:60], bool(re.match(r"(dans ce (monde|village|pays|royaume)|ici|dans (cette|mon|notre))", ph[0].lower())), "poser le monde dès la 1re phrase : « Dans ce monde, … »")
    b = next((i for i, p in enumerate(ph) if 28 <= ou(i) <= 50 and re.match(r"(et puis|puis|jusqu'|un (jour|soir|matin)|une nuit|ce (jour|soir|matin)|cette (nuit|année)|alors|mais (un|une|ce|cette))", p.lower())), None)
    ligne("le moment qui bascule", "absent" if b is None else f"à {ou(b)} % : {ph[b][:45]}", b is not None, "vers 35-45 % : « Puis une nuit, … »")
    f = any(re.match(r"(et )?(maintenant|aujourd'hui|depuis|désormais)", p.lower()) for p in ph[-6:]); ligne("retour au présent à la fin", "oui" if f else "non", f, "« Maintenant, … » dans les dernières phrases")
    ligne("dernière phrase", f"{L[-1]} mots : {ph[-1][:50]}", L[-1] <= 14 and not ph[-1].endswith(("…", "...")), "courte, complète, avec un clin d'œil au début")
rep = [m for m, n in {w: mots(t).count(w) for w in set(mots(t)) if len(w) > 6}.items() if n >= 6]
if rep: print("  info     mots très répétés :", ", ".join(rep))
g = lambda x: {" ".join(re.findall(r"\w+", x.lower())[i:i + 6]) for i in range(len(re.findall(r"\w+", x)) - 5)}; moi = g(t); deja = []
for p in glob.glob(os.path.join(os.path.dirname(os.path.abspath(o.projet)), "*", "script.txt")):
    if os.path.abspath(os.path.dirname(p)) != os.path.abspath(o.projet) and moi & g(lire(p)): deja.append(os.path.basename(os.path.dirname(p)))
ligne("phrases déjà utilisées", ", ".join(deja) or "aucune", not deja, "reformuler")
print("RÉSULTAT :", "prêt à enregistrer" if not soucis else f"{len(soucis)} point(s) à revoir : " + ", ".join(soucis))
