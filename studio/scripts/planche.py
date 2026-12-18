"""Assemble les images du storyboard en planches lisibles.  python scripts/planche.py projets/<nom> <dossier d'images> <sortie.jpg>"""
import glob, json, os, re, sys
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
p, dos, out = sys.argv[1:4]; E = json.load(open(os.path.join(p, "etiquettes.json"), encoding="utf-8"))
I = sorted((f for f in glob.glob(os.path.join(dos, "*")) if f.lower().endswith((".jpeg", ".jpg", ".png"))), key=lambda f: int(re.findall(r"\d+", os.path.basename(f))[-1]))
E = [E[int(re.findall(r"\d+", os.path.basename(f))[-1]) - 1] for f in I]   # planche partielle : seulement les plans demandés
W = 270; h, w = cv2.imread(I[0]).shape[:2]; H = round(W * h / w); B = 62; C = 8; PAR = 40
gras = os.path.join(os.path.dirname(__file__), "..", "polices", "Poppins-Bold.ttf"); f1, f2 = ImageFont.truetype(gras, 15), ImageFont.truetype(gras, 12)
for q in range(0, len(I), PAR):
    lot = list(zip(I, E))[q:q + PAR]; c = min(C, len(lot)); S = Image.new("RGB", (c * W, -(-len(lot) // c) * (H + B)), "#14161c"); g = ImageDraw.Draw(S)
    for k, (f, e) in enumerate(lot):
        x, y = k % c * W, k // c * (H + B); S.paste(Image.fromarray(cv2.cvtColor(cv2.resize(cv2.imread(f), (W, H), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2RGB)), (x, y))
        g.text((x + 6, y + H + 4), f"{e['n']}", font=f1, fill="#ffb84d"); g.text((x + 36, y + H + 6), f"{e['t']:.1f} s  ·  {e['lieu']}", font=f2, fill="#9fb0c8")
        t, l, k2 = e["texte"].split(), "", 0
        for m in t:
            if g.textlength(l + " " + m, font=f2) > W - 12:
                g.text((x + 6, y + H + 25 + k2 * 16), l.strip(), font=f2, fill="white"); l, k2 = "", k2 + 1
                if k2 > 1: break
            l += " " + m
        if k2 < 2: g.text((x + 6, y + H + 25 + k2 * 16), l.strip(), font=f2, fill="white")
    nom = out if len(I) <= PAR else re.sub(r"(\.\w+)$", rf"_{q // PAR + 1}\1", out); S.save(nom, quality=88); print("planche :", nom)
