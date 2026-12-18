"""Mise en scène : on écrit le texte dit pendant chaque plan, l'outil trouve les mots et les images.

Dans projets/<nom>/plans.py :
  import sys; sys.path.insert(0, "scripts")
  from histoire import *
  H = Histoire("projets/cles", noms=["Awa"])
  H.lieu("place", "villageAfricain", "GRAND_JOUR")
  H.plan("Dans ce village,", "place", large(0, -5, entree="recule"), [P("awa", visage="joie", geste="salue")], foules=[foule("afrique", 24, (-9, -46, 9, -12))], sons=["souffle"])
  H.fin()
Les repères d'un geste, d'un visage ou d'un son sont des mots du plan : ("clé", "joie")."""
import json, math, os, sys, unicodedata

IPS = 30
def simple(m): return "".join(c for c in unicodedata.normalize("NFD", m.lower().replace("œ", "oe")) if c.isalnum())
def _l(x): return [] if x is None else list(x) if isinstance(x, list) else [x]

# ---- caméras. angle : degrés autour du sujet (0 = de face, + = vers la droite)
def camera(x=0, z=0, dist=12, haut=4.5, vise=3.7, avance=.16, angle=0, champ=47, glisse=0, monte=0, entree=None, secousse=None, penche=0):
    def pos(d, a, h): a = math.radians(a); return [round(x + math.sin(a) * d, 2), round(h, 2), round(z + math.cos(a) * d, 2)]
    c, fin = [round(x, 2), vise, round(z, 2)], pos(dist * (1 - avance), angle + glisse, haut + monte); cles = [{"u": 0, "pos": pos(dist, angle, haut), "vise": c}, {"u": 1, "pos": fin, "vise": c}]
    if entree in ("gauche", "droite"): s, a = (9 if entree == "droite" else -9), math.radians(angle); cles = [{"f": -1, "pos": cles[0]["pos"], "vise": [round(x + s * math.cos(a), 2), vise, round(z - s * math.sin(a), 2)]}, {"f": 6, "pos": cles[0]["pos"], "vise": c, "allure": "freine"}, cles[1]]
    elif entree == "recule": cles = [{"u": 0, "pos": pos(dist * .3, angle, 4.4), "vise": [c[0], 4, c[2]]}, {"u": .55, "pos": pos(dist, angle, haut), "vise": c, "allure": "freine"}, {"u": 1, "pos": pos(dist * 1.05, angle + glisse + 2, haut), "vise": c}]
    elif entree == "plonge": cles = [{"u": 0, "pos": pos(dist * 1.9, angle - 14, haut * 2.6 + 6), "vise": c}, {"u": .6, "pos": pos(dist, angle, haut), "vise": c, "allure": "freine"}, cles[1]]
    r = {"champ": champ, "cles": cles}
    if penche: r["penche"] = penche
    if secousse: r["secousse"] = {"genre": secousse, "debut": 0, "force": {"choc": 1.3, "tremble": .28, "gronde": .6}[secousse]}
    return r
def _recette(**base): return lambda x=0, z=0, angle=base.pop("angle", 10), **k: camera(x, z, angle=angle, **{**base, **k})
gros = _recette(dist=8.4, haut=4.8, vise=4.3, avance=.08, angle=8); moyen = _recette(dist=12.5, haut=4.6, vise=3.75, angle=10); duo = _recette(dist=15.5, haut=4.9, vise=3.6, angle=10); large = _recette(dist=27, haut=8.5, vise=4.6, avance=.2, angle=14)
haute = _recette(dist=26, haut=18, vise=2.4, avance=.14, angle=18); basse = _recette(dist=10, haut=1.5, vise=4.4, avance=.1, angle=10); dos = _recette(dist=12, haut=5.9, vise=4.3, avance=.1, angle=14); insert = _recette(dist=5, haut=3.6, vise=3, avance=.1, angle=16)
def suivi(x0, z0, x1, z1, angle=32, dist=13.5, haut=4.9, vise=3.6, champ=47):
    a = math.radians(angle); return {"champ": champ, "cles": [{"u": u, "pos": [round(x + math.sin(a) * dist, 2), haut, round(z + math.cos(a) * dist, 2)], "vise": [x, vise, z]} for u, x, z in ((0, x0, z0), (1, x1, z1))]}

def P(qui, x=0, z=0, tourne=None, visage="parle", geste=None, parle=False, vers=None, court=False, badge=None, regard=None, tient=None, **plus): return {"qui": qui, "x": x, "z": z, "tourne": tourne, "visage": visage, "geste": geste, "parle": parle, "vers": vers, "court": court, "badge": badge, "regard": regard, "tient": tient, "plus": plus}
def foule(tenues, nombre, zone, **k): return {"tenues": tenues, "nombre": nombre, "zone": list(zone), **k}
def effet(nom, **k): return {"effet": nom, **k}
def objet(forme, pos, taille, couleur, **k): return {"forme": forme, "pos": list(pos), "taille": list(taille), "couleur": couleur, **k}
VIVANT = {"parle": "doux", "joie": "content", "content": "joie", "rire": "joie", "doux": "content", "malin": "doux", "regle": "fache", "fache": "regle", "inquiet": "nerveux", "nerveux": "inquiet", "choc": "panique", "panique": "choc", "sidere": "inquiet", "triste": "pleure", "blase": "malin", "pense": "malin", "emerveille": "joie", "fier": "joie", "vide": "vide", "rage": "fache"}
FORMATS = {"vertical": (1080, 1920), "portrait": (1080, 1440), "carre": (1080, 1080), "large": (1920, 1080)}

class Histoire:
    def __init__(s, projet, noms=(), forts=(), majuscules=(), format="vertical", fin=1.1, **haut):
        s.p = os.path.normpath(projet); lire = lambda f: json.load(open(os.path.join(s.p, f), encoding="utf-8")); w = lire("words.json"); s.mots, s.duree = w["words"], w["speech_end"]; s.S = [simple(m["w"]) for m in s.mots]; s.persos = lire("personnages.json")
        s.noms, s.forts, s.maj = {simple(n): n for n in noms}, {simple(m) for m in forts}, {simple(m) for m in majuscules}; s.taille, s.reste, s.haut, s.lieux, s.plans, s.i = FORMATS[format], fin, haut, {}, [], 0; s.sons = {f[:-4] for f in os.listdir("sons") if f.endswith(".wav")}
    def im(s, i): return round(s.mots[i]["t"] * IPS)
    def texte(s, a, b): return " ".join(m["w"] for m in s.mots[a:b])
    def lieu(s, nom, decor, lumiere, reglages=None, **k): s.lieux[nom] = {"decor": decor, "lumiere": lumiere, "reglages": reglages or {}, **k}
    def _ou(s, t, a, b=None):
        q = [x for x in map(simple, t.split()) if x]
        return next(((i, i + len(q)) for i in range(a, (b or len(s.S)) - len(q) + 1) if s.S[i:i + len(q)] == q), None)
    def plan(s, texte, lieu, cam, qui=(), foules=(), effets=(), objets=(), sons=(), **k):
        t = s._ou(texte, s.i); n = len(s.plans) + 1
        if not t: sys.exit(f"plan {n} : « {texte} » introuvable après « {s.texte(max(0, s.i - 5), s.i)} ». Vérifie le texte et l'ordre des plans.")
        if lieu not in s.lieux: sys.exit(f"plan {n} : lieu « {lieu} » inconnu. Déjà créés : {', '.join(s.lieux)}")
        s.plans.append([0 if n == 1 else t[0], lieu, cam, list(qui) if isinstance(qui, (list, tuple)) else [qui], list(foules), list(effets), list(objets), list(sons), k]); s.i = t[1]
    def _affiche(s, m):
        t = m.replace("’", "'").strip(" .,;:!?…«»\"“”()[]-–—"); c = simple(t)
        if c in s.maj: return t.upper()
        if c in s.noms: return s.noms[c]
        if "'" in t and simple(t.split("'", 1)[1]) in s.noms: a, b = t.split("'", 1); return a.lower() + "'" + s.noms[simple(b)]
        return t.lower()
    def fin(s):
        total, film, bruits, etiq = round((s.duree + s.reste) * IPS), [], [], []
        for n, (a, lieu, cam, qui, foules, effets, objets, sons, k) in enumerate(s.plans):
            b = s.plans[n + 1][0] if n + 1 < len(s.plans) else len(s.mots); f0 = 0 if n == 0 else s.im(a); f1 = total if n + 1 == len(s.plans) else s.im(b); D = f1 - f0
            if D < 6: sys.exit(f"plan {n + 1} : {D} images seulement, trop court. Fusionne-le avec un voisin.")
            def quand(m):
                if isinstance(m, (int, float)): return int(m)
                r = s._ou(m, a, b)
                if not r: sys.exit(f"plan {n + 1} : le repère « {m} » n'est pas dans « {s.texte(a, b)} »")
                return s.im(r[0]) - f0
            etapes = lambda x, c: [{"f": quand(q[0]) if isinstance(q, tuple) else (-30 if c == "g" else 0), c: q[1] if isinstance(q, tuple) else q} for q in _l(x)]
            acteurs = []
            for q in qui:
                if q["qui"] not in s.persos: sys.exit(f"plan {n + 1} : personnage « {q['qui']} » absent de personnages.json ({', '.join(s.persos)})")
                v = etapes(q["visage"], "v")
                if len(v) == 1 and D > 48 and not q["plus"].get("fige"): v.append({"f": int(D * .6), "v": VIVANT.get(v[0]["v"], v[0]["v"])})     # personne ne garde un visage figé
                A = {"qui": q["qui"], "pos": [q["x"], q["z"]], "visages": sorted(v, key=lambda e: e["f"]), "gestes": sorted(etapes(q["geste"], "g"), key=lambda e: e["f"]), **q["plus"]}
                if q["tourne"] is not None: A["tourne"] = q["tourne"]
                if q["parle"]: A["parle"] = [[max(0, s.im(i) - f0), max(s.im(i) - f0 + 3, round(s.mots[i]["end"] * IPS) - f0)] for i in range(a, b)]
                if q["vers"]: A["chemin"] = [{"f": 0, "pos": A["pos"]}] + ([{"f": quand(m) if isinstance(m, str) else m, "pos": list(p)} for m, p in q["vers"]] if isinstance(q["vers"], list) else [{"f": D - 1, "pos": list(q["vers"])}])
                if q["court"]: A["court"] = True
                if q["badge"] is not None: A["badge"] = [{**e, "v": str(e["v"])} for e in etapes(q["badge"], "v")]
                for c in ("regard", "tient"):
                    if q[c]: A[c] = q[c]
                acteurs.append(A)
            C = {**cam, "cles": [{**{i: j for i, j in c.items() if i != "u"}, "f": c["f"] if "f" in c else round(c["u"] * (D - 1))} for c in cam["cles"]]}
            if "secousse" in C and isinstance(k.get("secousse_sur"), str): C["secousse"] = {**C["secousse"], "debut": quand(k["secousse_sur"])}
            E = [{**e, **({"debut": quand(e["debut"])} if "debut" in e else {})} for e in effets] + ([{"effet": "objets", "liste": objets}] if objets else [])
            film.append({"images": D, **s.lieux[lieu], "acteurs": acteurs, "foules": foules, "effets": E, "camera": C, **{i: j for i, j in k.items() if i != "secousse_sur"}}); etiq.append({"n": n + 1, "t": f0 / IPS, "lieu": film[-1]["decor"], "texte": s.texte(a, b)})
            for x in sons:
                x = {"son": x} if isinstance(x, str) else dict(x) if isinstance(x, dict) else {"son": x[1], "sur": x[0], **(x[2] if len(x) > 2 else {})}; t = (f0 + quand(x.pop("sur", 0))) / IPS
                if x["son"] not in s.sons: sys.exit(f"plan {n + 1} : son « {x['son']} » absent du dossier sons/ ({', '.join(sorted(s.sons))})")
                if x.pop("fond", False): x["duree"] = D / IPS
                bruits.append({**x, "t": round(max(0, t - x.pop("avant", 0)), 3)})
        mots = [{"t": s._affiche(m["w"]), "f": s.im(i) if i else min(2, s.im(0)), **({"fort": 1} if {simple(m["w"]), simple(m["w"].replace("’", "'").split("'")[-1])} & s.forts else {})} for i, m in enumerate(s.mots)]
        for nom, x in (("film.json", {"largeur": s.taille[0], "hauteur": s.taille[1], "personnages": s.persos, "plans": film, "mots": mots, **s.haut}), ("bruitages.json", sorted(bruits, key=lambda x: x["t"])), ("etiquettes.json", etiq)): json.dump(x, open(os.path.join(s.p, nom), "w", encoding="utf-8"), ensure_ascii=False)
        L = [p["images"] / IPS for p in film]; print(f"{len(film)} plans, {sum(L) / len(L):.1f} s en moyenne, {len({p['decor'] for p in film})} décors, {len(bruits)} bruitages, {total / IPS:.1f} s")
        longs = [f"{i + 1} ({x:.1f} s)" for i, x in enumerate(L) if x > 4.5]
        if longs: print("  plans longs, à couper si possible :", ", ".join(longs))
