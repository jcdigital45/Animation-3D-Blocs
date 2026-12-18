"""Écrire les plans d'une vidéo sans compter les mots ni les images.

Un fichier projects/<nom>/plans.py décrit le film, puis :  python projects/<nom>/plans.py   ->  story.json

  import sys; sys.path.insert(0, "scripts")
  from histoire import *
  H = Histoire("projects/cles", noms=["Awa"])
  H.lieu("place", "villageAfricain", "GRAND_JOUR")
  H.plan("Dans ce village, chaque enfant", "place", large(0, -4, haut=9), [P("awa", 0, 0)], foule=[foule("afrique", 30, (-9, -46, 9, -10))])
  H.fin()

Le 1er argument d'un plan est le texte dit pendant ce plan (ou seulement ses premiers mots). Les repères donnés à un geste,
un visage ou un son sont aussi des mots du texte : ("clé", "bigHappy"). Repère du sol : x vers la droite, z vers la caméra."""
import json, math, os, re, sys, unicodedata

def simple(m): return "".join(c for c in unicodedata.normalize("NFD", m.lower().replace("œ", "oe").replace("’", "'")) if c.isalnum())
def _liste(x): return x if isinstance(x, list) else [x]

# ---- caméra : chaque recette donne les clés d'un plan. angle = degrés autour du sujet (0 = de face, + = vers la droite)
def camera(x, z, dist, haut, vise, pousse=.16, angle=0, fov=47, glisse=0, entree=None, secousse=None, monte=0):
    def pos(d, a, h): a = math.radians(a); return [round(x + math.sin(a) * d, 2), round(h, 2), round(z + math.cos(a) * d, 2)]
    c = [round(x, 2), vise, round(z, 2)]; k0 = {"u": 0, "pos": pos(dist, angle, haut), "target": c}; k1 = {"u": 1, "pos": pos(dist * (1 - pousse), angle + glisse, haut + monte), "target": c, "ease": "linear"}; keys = [k0, k1]
    if entree in ("gauche", "droite"):                      # coup de fouet : la caméra arrive en tournant
        s = 9 if entree == "droite" else -9; a = math.radians(angle)
        keys = [{"f": -1, "pos": k0["pos"], "target": [round(x + s * math.cos(a), 2), vise, round(z - s * math.sin(a), 2)]}, {"f": 5, "pos": k0["pos"], "target": c, "ease": "easeOutCubic"}, k1]
    if entree == "recule": k0["pos"] = pos(dist * .32, angle, 4.3); keys = [k0, {"u": .5, "pos": pos(dist, angle, haut), "target": c, "ease": "easeOutQuad"}, {"u": 1, "pos": pos(dist * 1.04, angle + glisse, haut), "target": c, "ease": "linear"}]
    r = {"fov": fov, "keys": keys}
    if secousse: r["shake"] = [{"choc": {"f0": 0, "f1": 12, "ampDeg": [.6, .6], "mode": "alt", "decay": .75}, "tremble": {"f0": 0, "f1": 60, "ampDeg": [.2, .3], "mode": "random"}, "gronde": {"f0": 0, "f1": 60, "ampDeg": [.05, .5], "mode": "alt", "bursts": 2}}[secousse]]
    return r
def gros(x=0, z=0, angle=8, **k):   return camera(x, z, **{"dist": 8, "haut": 4.6, "vise": 4.25, "pousse": .06, "angle": angle, **k})
def moyen(x=0, z=0, angle=10, **k): return camera(x, z, **{"dist": 12, "haut": 4.5, "vise": 3.7, "angle": angle, **k})
def duo(x=0, z=0, angle=12, **k):   return camera(x, z, **{"dist": 15, "haut": 4.8, "vise": 3.6, "angle": angle, **k})
def large(x=0, z=0, angle=14, **k): return camera(x, z, **{"dist": 27, "haut": 8, "vise": 4.5, "pousse": .2, "angle": angle, **k})
def haute(x=0, z=0, angle=20, **k): return camera(x, z, **{"dist": 40, "haut": 26, "vise": 2, "pousse": .18, "angle": angle, **k})
def basse(x=0, z=0, angle=10, **k): return camera(x, z, **{"dist": 10, "haut": 1.4, "vise": 4.4, "pousse": .1, "angle": angle, **k})
def dos(x=0, z=0, angle=14, **k):   return camera(x, z, **{"dist": 12, "haut": 5.8, "vise": 4.3, "pousse": .1, "angle": angle, **k})   # sujet de dos : lui donner tourne=180, mettre ce qu'il regarde plus loin, à gauche (x - 3)
def suivi(x0, z0, x1, z1, angle=35, dist=13, haut=4.8, vise=3.6, fov=47):                                                     # accompagne un marcheur
    a = math.radians(angle); d = [math.sin(a) * dist, math.cos(a) * dist]
    return {"fov": fov, "keys": [{"u": u, "pos": [round(x + d[0], 2), haut, round(z + d[1], 2)], "target": [x, vise, z], **({"ease": "linear"} if u else {})} for u, x, z in ((0, x0, z0), (1, x1, z1))]}

def P(qui, x=0, z=0, tourne=0, visage="neutralTalk", geste=None, parle=False, vers=None, court=False, regard=None, badge=None, **k):
    """Un personnage. visage : "v" ou ["v", ("mot", "v2")] ; geste : "wave" ou ("mot", "wave") ou une liste ; vers=(x, z) : il s'y rend."""
    return {"qui": qui, "pos": [x, z], "yaw": None if vers and tourne == 0 else tourne, "visage": visage, "geste": geste, "parle": parle, "vers": vers, "court": court, "regard": regard, "badge": badge, "plus": k}
def foule(tenues, n, zone, regarde=0, marche=.5, humeur="calm", **k): return {"palette": tenues, "count": n, "area": list(zone), "facing": regarde, "walk": marche, "bothWays": True, "mood": humeur, **k}
def objet(forme, pos, taille, couleur, **k): return {"shape": forme, "pos": list(pos), "size": list(taille), "color": couleur, **k}

class Histoire:
    def __init__(s, projet, noms=(), majuscules=(), format="vertical", **haut):
        s.p = os.path.normpath(projet); s.mots = json.load(open(os.path.join(s.p, "words.json"), encoding="utf-8"))["words"]; s.S = [simple(m["w"]) for m in s.mots]
        s.lieux, s.plans, s.i = {}, [], 0; s.haut = {"audio": f"audio/{os.path.basename(s.p)}.wav", "names": list(noms), "sfx": list(majuscules), "format": format, **haut}
        s.cast = json.load(open(os.path.join(s.p, "cast.json"), encoding="utf-8")); s.sons = {f[:-4] for f in os.listdir("sfx") if f.endswith(".wav")} | {"hit", "whoosh"}
    def lieu(s, nom, decor, lumiere, reglages=None, ombre=None, **plus): s.lieux[nom] = {"set": decor, "look": lumiere, **({"setParams": reglages} if reglages else {}), "shadow": ombre or {"focus": [0, 0, -10], "extent": 36}, **plus}
    def _cherche(s, texte, depuis, jusque=None):
        q = [simple(m) for m in texte.split() if simple(m)]; n = len(q)
        for i in range(depuis, (jusque or len(s.S)) - n + 1):
            if s.S[i:i + n] == q: return i, i + n
        return None
    def plan(s, texte, lieu, cam, qui=(), foule=(), effets=(), sons=(), objets=(), **plus):
        t = s._cherche(texte, s.i)
        if not t: sys.exit(f"plan {len(s.plans) + 1} : « {texte} » introuvable après « {' '.join(m['w'] for m in s.mots[max(0, s.i - 5):s.i])} ». Vérifie le texte et l'ordre des plans.")
        if s.plans and t[0] - s.plans[-1]["_fin"] > 8: print(f"  attention : {t[0] - s.plans[-1]['_fin']} mots entre les plans {len(s.plans)} et {len(s.plans) + 1} restent sur le plan {len(s.plans)}")
        s.plans.append({"cue": 0 if not s.plans else t[0], "_fin": t[1], "_": (lieu, cam, _liste(qui) if not isinstance(qui, tuple) else list(qui), list(foule), list(effets), _liste(sons) if not isinstance(sons, tuple) or (sons and isinstance(sons[0], str)) else list(sons), list(objets), plus)}); s.i = t[1]
    def fin(s):
        R = []
        for n, p in enumerate(s.plans):
            a, b = p["cue"], s.plans[n + 1]["cue"] if n + 1 < len(s.plans) else len(s.mots); lieu, cam, qui, fl, ef, so, ob, plus = p["_"]
            if lieu not in s.lieux: sys.exit(f"plan {n + 1} : lieu « {lieu} » inconnu ({', '.join(s.lieux)})")
            def quand(m, clef):
                if isinstance(m, (int, float)): return {clef: int(m)}
                r = s._cherche(m, a, b)
                if not r: sys.exit(f"plan {n + 1} : le repère « {m} » n'est pas dans « {' '.join(x['w'] for x in s.mots[a:b])} »")
                return {"word": r[0]}
            A = []
            for q in qui:
                if q["qui"] not in s.cast: sys.exit(f"plan {n + 1} : personnage « {q['qui']} » absent de cast.json")
                V = _liste(q["visage"]); f = [{"f": 0, "v": V[0] if isinstance(V[0], str) else V[0][1]}] + [{**quand(x[0], "f"), "v": x[1]} for x in V[1:]]
                duree = s.mots[min(b, len(s.mots) - 1)]["t"] - s.mots[a]["t"]
                if len(f) == 1 and duree > 1.6: f.append({"f": int(duree * 15), "v": {"neutralTalk": "dotSmile", "bigHappy": "happyArcs", "worried": "nervous", "blank": "worried", "smug": "dotSmile", "happyArcs": "bigHappy", "nervous": "worried", "angryTalk": "angryFrown", "laugh": "bigHappy", "deadpan": "blank"}.get(f[0]["v"], f[0]["v"])})   # personne ne garde un visage figé
                G = [{"clip": "runLeaning" if q["court"] else "walk", "at": -100}] if q["vers"] else []
                for g in ([] if q["geste"] is None else _liste(q["geste"])): G.append({"clip": g, "at": -2} if isinstance(g, str) else {"clip": g[1], **quand(g[0], "at")})
                A.append({"character": q["qui"], "pos": q["pos"], **({"yaw": q["yaw"]} if q["yaw"] is not None else {}), "faces": f, **({"clips": G} if G else {}), **({"talk": True} if q["parle"] else {}), **({"to": list(q["vers"])} if q["vers"] else {}), **({"badge": [{"f": 0, "v": str(B[0])}] + [{**quand(x[0], "f"), "v": str(x[1])} for x in B[1:]]} if (B := _liste(q["badge"]) if q["badge"] is not None else None) else {}), **({"look": list(q["regard"])} if q["regard"] else {}), **q["plus"]})
            SO = []
            for x in so:
                x = {"type": x, "at": 0} if isinstance(x, str) else dict(x) if isinstance(x, dict) else {"type": x[1], **quand(x[0], "at"), **(x[2] if len(x) > 2 else {})}
                if x["type"] not in s.sons: sys.exit(f"plan {n + 1} : son « {x['type']} » absent de sfx/ ({', '.join(sorted(s.sons))})")
                SO.append(x)
            E = [dict(e) for e in ef] + ([{"type": "props", "items": ob}] if ob else [])
            R.append({"id": f"{n + 1:03d}", "cue": a, **json.loads(json.dumps(s.lieux[lieu])), "actors": A, "camera": cam, **({"crowds": fl} if fl else {}), **({"vfx": E} if E else {}), **({"sfx": SO} if SO else {}), **plus})
        json.dump({**s.haut, "shots": R}, open(os.path.join(s.p, "story.json"), "w", encoding="utf-8"), indent=1, ensure_ascii=False)
        L = [s.mots[min(R[i + 1]["cue"], len(s.mots) - 1)]["t"] - s.mots[r["cue"]]["t"] for i, r in enumerate(R[:-1])]
        print(f"{len(R)} plans, {sum(L) / max(1, len(L)):.1f} s en moyenne, {len({r['set'] for r in R})} décors -> {s.p}/story.json")
        longs = [f"{i + 1} ({l:.1f} s)" for i, l in enumerate(L) if l > 4.5]
        if longs: print("  plans longs, à couper si possible :", ", ".join(longs))
