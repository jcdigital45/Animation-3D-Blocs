# Mettre en scène : `plans.py`

Modèle complet : `projects/exemple/plans.py`. On donne le **texte dit pendant le plan** ; l'outil trouve les mots et les images.

```python
import sys; sys.path.insert(0, "scripts")
from histoire import *

H = Histoire("projects/cles", noms=["Awa"])                         # noms : mots à garder avec une majuscule
H.lieu("place", "villageAfricain", "GRAND_JOUR", {"baobabX": -5})   # nom, décor, lumière, réglages
H.plan("Dans ce village,", "place", large(0, -6, entree="recule"), [P("awa", 0, 0, 0, "bigHappy", "wave")],
       foule=[foule("afrique", 24, (-9, -46, 9, -12))], sons=["souffle_long"])
H.plan("chaque enfant reçoit", "place", gros(0, 0), [P("awa", 0, 0, 5, ["neutralTalk", ("clé", "bigHappy")], ("clé", "shrugOut"), parle=True)])
H.fin()
```
Pour l'horizontal : `Histoire(…, format="large")` ; pour le 3:4 : `format="portrait"`.

## Règles
- **Un plan par phrase au minimum** ; coupe aussi sur un mot fort. 1,2 à 2,5 s par plan. 2 minutes ≈ 60 à 85 plans.
- Les textes de `H.plan` se suivent dans l'ordre du script. Les premiers mots du plan suffisent.
- Change de taille de plan à chaque coupe : large, moyen, gros. Jamais deux fois de suite le même cadrage.
- Montre **exactement** ce que dit la phrase. Le détail drôle est dans l'image.
- Plans extérieurs : toujours une foule, un effet ou un second personnage derrière.
- Le visage reste au-dessus du mot affiché. Deux personnages : écarte-les de 4 à 5 (x = −2,3 et 2,3), jamais plus en vertical.
- Pour tous les personnages, `tourne=0` regarde la caméra, 90 regarde vers la droite, 180 est de dos.

## `P(qui, x, z, tourne, visage, geste, parle=, vers=, court=, regard=)`
- `visage` : `"smug"` ou `["neutralTalk", ("mot", "scream")]`. `geste` : `"wave"`, `("mot", "armsUp")` ou une liste.
- `parle=True` pour celui qui dit la phrase : sa bouche suit les mots.
- `vers=(x, z)` : il s'y rend en marchant, `court=True` en courant ; filme avec `suivi(x0, z0, x1, z1)`. Marche naturelle : 7 unités par seconde ; course : 14.
- `badge="7"` : un nombre, un mot court ou un emoji qui flotte au-dessus de la tête. `badge=["7", ("mot", "6")]` : il change sur un mot, avec un rebond. `badgeCouleur="#ff5a4a"`. Parfait quand la règle du monde se compte (jours, mensonges, pièces) : c'est le fil visuel de toute l'histoire.
- `regard=(-0.05, 0)` : yeux vers la gauche de l'image. `ombre=False` : sans ombre.

## Caméras (x, z = le sujet)
| Recette | Effet |
|---|---|
| `gros` | visage : réaction, chute |
| `moyen` | un personnage |
| `duo` | deux ou trois personnages (vise le milieu du groupe) |
| `large` | le lieu et la foule |
| `haute` | vue de haut : solitude, carte |
| `basse` | vue d'en bas : menace, grandeur |
| `dos` | par-dessus l'épaule : sujet avec `tourne=180`, ce qu'il voit plus loin vers x − 3 |
| `suivi` | accompagne un marcheur |

Options : `angle` (degrés autour du sujet, −35 à 35), `dist`, `haut`, `vise` (hauteur regardée), `pousse` (avance pendant le plan), `glisse` (tourne), `entree="gauche"|"droite"` (coup de fouet : 1 plan sur 8 au plus), `entree="recule"` (révèle le lieu), `secousse="choc"|"tremble"|"gronde"`.

## Foule
`foule(tenues, nombre, (x0, z0, x1, z1), marche=0.5, humeur="calm")`. Humeurs : `calm`, `worried`, `panic`, `cheer`, `stunned`. `run=True` pour une fuite. Laisse au moins 8 unités entre elle et le héros. Plus de 40 personnes ralentit le rendu.

## Avant de montrer la planche
Pour chaque plan : visage entier et lisible ? mot lisible ? personne coupé au bord sans raison ? décor reconnaissable ? différent du plan d'avant ? Corrige `plans.py`, relance-le, et refais seulement ces plans.
