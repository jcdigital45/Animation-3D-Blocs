#!/usr/bin/env python3
"""Animation 3D Blocs (JC DIGITAL) - assemble le skill complet.

  python assembler.py Roblox_Animation.zip        ->  animation-3d-blocs.skill

Le fichier donné est le skill original « blocky-3d-story-video » (.zip ou .skill), téléchargé chez son créateur.
Son code n'est pas dans ce dépôt : ce programme y ajoute les apports de JC DIGITAL. Aucune installation nécessaire."""
import hashlib, io, json, os, sys, zipfile

ici = os.path.dirname(os.path.abspath(__file__)); sha = lambda b: hashlib.sha256(b).hexdigest(); NOM = "animation-3d-blocs"

def ouvrir(donnees):
    """Cherche le skill original, même s'il est rangé dans un autre zip."""
    try: z = zipfile.ZipFile(io.BytesIO(donnees))
    except zipfile.BadZipFile: return None
    for n in z.namelist():
        if n.endswith("template/src/engine/Engine.ts"): r = n[: -len("template/src/engine/Engine.ts")]; return lambda p: z.read(r + p)
    for n in z.namelist():
        if n.lower().endswith((".skill", ".zip")) and (f := ouvrir(z.read(n))): return f
    return None

def main():
    if len(sys.argv) < 2: sys.exit(__doc__)
    if not os.path.isfile(sys.argv[1]): sys.exit(f"Fichier introuvable : {sys.argv[1]}")
    with open(sys.argv[1], "rb") as f: lire = ouvrir(f.read())
    if not lire: sys.exit("Ce fichier ne contient pas le skill « blocky-3d-story-video ». Vérifie que tu as pris le bon.")
    with open(os.path.join(ici, "recette.json"), encoding="utf-8") as f: R = json.load(f)
    sortie, ecarts = {}, []
    def original(p, attendu):
        try: b = lire(p)
        except KeyError: b = b""
        if sha(b) != attendu: ecarts.append(p)
        return b
    for p, s in R["garder"].items(): sortie[p] = original(p, s)
    for p, m in R["modifier"].items():
        b = original(m["depuis"], m["sha_origine"])
        if p in ecarts or m["depuis"] in ecarts: continue
        t = b.decode("utf-8").replace("\r\n", "\n")
        for i, j, ajout in reversed(m["retouches"]): t = t[:i] + ajout + t[j:]
        sortie[p] = t.encode("utf-8")
        if sha(sortie[p]) != m["sha_final"]: sys.exit(f"Erreur d'assemblage sur {p}. Préviens JC DIGITAL : jcdigital45@gmail.com")
    if ecarts: sys.exit("Le skill original a changé depuis cette version (" + ", ".join(ecarts[:5]) + ").\nPréviens JC DIGITAL pour une mise à jour : jcdigital45@gmail.com")
    base = os.path.join(ici, "apports")
    for d, _, fs in os.walk(base):
        for f in fs:
            q = os.path.join(d, f)
            with open(q, "rb") as h: sortie[os.path.relpath(q, base).replace(os.sep, "/")] = h.read()
    cible = os.path.abspath(sys.argv[2] if len(sys.argv) > 2 else NOM + ".skill")
    with zipfile.ZipFile(cible, "w", zipfile.ZIP_DEFLATED) as z:
        for p in sorted(sortie): z.writestr(f"{NOM}/{p}", sortie[p])
    print(f"C'est prêt : {cible} ({len(sortie)} fichiers)")

if __name__ == "__main__": main()
