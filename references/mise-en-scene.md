# Mettre en scène : `plans.py`

Modèle complet : `projets/exemple/plans.py`. On écrit le **texte dit pendant le plan** (ses premiers mots suffisent) ; l'outil trouve les mots et les images.

```python
import sys; sys.path.insert(0, "scripts")
from histoire import *

H = Histoire("projets/cles", noms=["Awa"], forts=["clé", "jamais"])   # noms : majuscule gardée · forts : mots en jaune
H.lieu("place", "villageAfricain", "GRAND_JOUR", {"baobabX": -5})     # nom, décor, ambiance, réglages
H.plan("Dans ce village,", "place", large(0, -5, entree="recule"), [P("awa", visage="joie", geste="salue")],
       [foule("afrique", 24, (-9, -46, 9, -13))], sons=["souffle_long"])
H.plan("chaque enfant reçoit", "place", gros(), [P("awa", tourne=5, visage=["parle", ("clé", "joie")], tient="cle", parle=True)])
H.fin()
```
Ordre : texte, lieu, caméra, personnages, foules, puis `effets=`, `objets=`, `sons=`. Autre format : `Histoire(…, format="large")` ou `"portrait"`.

## Personnages : `P(qui, x, z, tourne=, visage=, geste=, …)`
- `tourne` : 0 regarde la caméra, 90 vers la droite, 180 de dos.
- `visage="malin"` ou `["parle", ("mot", "choc")]` ; même forme pour `geste` et `badge`.
- `parle=True` : sa bouche suit les mots. `regard=(-0.15, 0)` : yeux vers la gauche de l'image. `tient="cle"`.
- `vers=(x, z)` : il y marche pendant le plan ; `court=True` ; étapes : `vers=[("mot", (2, 0)), …]`. Filme avec `suivi(x0, z0, x1, z1)`. Marche naturelle : 5 unités par seconde ; course : 12.
- `badge="7"` : nombre, mot court ou emoji au-dessus de la tête ; `badge=["7", ("mot", "6")]` le change avec un rebond. Parfait quand la règle du monde se compte.

## Caméras : `recette(x, z, angle, …)` où (x, z) est le sujet
`gros` visage · `moyen` une personne · `duo` deux ou trois · `large` le lieu · `haute` vue de haut · `basse` vue d'en bas, menace · `dos` par-dessus l'épaule (sujet `tourne=180`, ce qu'il voit vers x − 3 et plus loin) · `insert` un objet · `suivi`.

Options : `angle` (−35 à 35), `dist`, `haut`, `vise` (hauteur regardée), `avance` (0.16), `glisse` (tourne autour), `penche` (malaise, 4 à 8), `entree="recule"` (révèle le lieu), `"plonge"` (arrive du ciel), `"gauche"` ou `"droite"` (coup de fouet, 1 plan sur 8 au plus), `secousse="choc"`, `"gronde"` ou `"tremble"` avec `secousse_sur="mot"` dans `H.plan`.

## Foules : `foule(tenues, nombre, (x0, z0, x1, z1), …)`
`marche` (0 à 1), `humeur` (`calme`, `joie`, `moqueurs`, `inquiets`, `panique`, `sideres`, `faches`, `tristes`), `court=True`, `fete` (0 à 1), `regarde` (degrés). Garde 12 unités entre elle et le héros, et 30 personnes au plus.

## Ce qui fait un beau film
- **Un plan par phrase au minimum**, 1,2 à 2,5 s. 2 minutes ≈ 60 à 85 plans. Coupe aussi sur un mot fort.
- Change de taille de plan à chaque coupe : large, moyen, gros.
- Montre exactement ce que dit la phrase, et mets le détail drôle dans l'image.
- Une réaction (`gros`) après chaque surprise.
- Profondeur : héros devant, quelqu'un ou quelque chose à mi-distance, foule ou décor au fond.
- Un effet ou un mouvement dans chaque plan de plus de 1,5 s.
- Ouvre chaque nouveau lieu par un plan `large` ou `haute`.
- Le premier plan décide de tout : mouvement, couleur vive, visage net dès la première image.

## Grille de contrôle de la planche
1. Visage entier, lisible, au-dessus du mot affiché ?
2. Personne coupé au bord, personne caché derrière un bras ou un autre ? (deux personnages : x = −2,2 et 2,2 au plus en vertical ; trois : recule avec `dist=19`)
3. Décor reconnaissable, plan jamais vide ?
4. Différent du plan d'avant ?
5. L'image raconte-t-elle la phrase sans le son ?
