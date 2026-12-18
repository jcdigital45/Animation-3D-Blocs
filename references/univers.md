# Les univers

Dans tous les décors, le sujet se place près de (0, 0), la caméra est devant (+z), le lieu s'étend vers le fond (−z). Le couloir entre x = −8 et 8 est libre. Un personnage mesure 5,3.

| Univers | Décors | Foule | Ambiances conseillées |
|---|---|---|---|
| Afrique | `villageAfricain`, `marcheAfricain`, `rueAfricaine`, `courEcole` | `afrique` | `GRAND_JOUR`, `SOIR_DORE`, `NUIT_BLEUE` |
| Europe, château | `rueEurope`, `courChateau`, `campagne` | `europe`, `chateau` | `GRAND_JOUR`, `MATIN_ROSE`, `NUIT_BLEUE` |
| Ville moderne | `villeModerne`, `quartier`, `maison` | `ville` | `GRAND_JOUR`, `NUIT_BLEUE`, `PLUIE` |
| Asie | `villageAsiatique` | `asie` | `MATIN_ROSE`, `SOIR_DORE` |
| Désert, Antiquité | `desert`, `temple` | `desert` | `GRAND_JOUR`, `SOIR_DORE` |
| Neige | `villageNeige` + `"neige": true` | `neige` | `GRAND_JOUR`, `NUIT_BLEUE` |
| Plage et mer | `plage`, `fondMarin` | `afrique`, `ville` | `GRAND_JOUR` ; `SOUS_MARIN` pour `fondMarin` |
| Forêt | `foret`, ou `{"magique": true}` | au choix | `GRAND_JOUR` ; `MAGIE` ou `NUIT_BLEUE` |
| École | `courEcole`, `salleClasse` | `ecole` | `GRAND_JOUR` ; `INTERIEUR` |
| Espace | `espace` | `espace` | `ESPACE` |
| Catastrophe | `volcan`, ou tout décor avec `NUIT_FEU` | au choix | `NUIT_FEU` |
| Maison | `maison` | aucune | `INTERIEUR`, `INTERIEUR_NUIT` + `"nuit": true` |

**Mélange** : 3 ou 4 décors de plusieurs univers si l'histoire le justifie. Une histoire de 2 minutes a besoin d'au moins 4 lieux ou ambiances ; le même décor de jour, au soir et de nuit compte pour trois.

## Réglages
| Décor | Réglages |
|---|---|
| tous | `graine` (autre disposition) · `neige: true` |
| `villageAfricain` | `baobabX`, `baobab` (taille) · `sol`, `solSombre` (couleurs) |
| `marcheAfricain`, `quartier`, `courEcole` | `allume` (0 à 1) ; école : `mur`, `bas`, `toit`, `drapeau: [3 couleurs]`, `matX` |
| `rueAfricaine`, `villeModerne`, `villageAsiatique`, `villageNeige`, `temple`, `volcan` | `nuit: true` · `allume` |
| `rueEurope` | `nuit: true`, `allume`, `murs: [couleurs]`, `fontaineX` |
| `courChateau` | `pierre`, `pierreSombre`, `banniere`, `embleme`, `toit` (couleurs) · `tapis: false` · `torches: false` · `nuit` |
| `campagne` | `moulinX` |
| `maison` | `mur`, `bas`, `rideaux`, `canape` · `fenetreX` · `table: [x, z]` · `nuit: true`. Pièce : x de −17 à 17, z de −12 à 20 |
| `salleClasse` | `tableau: "texte\nsur 2 lignes"` · `tables: false` · `mur`, `bas`. Pièce : x de −16 à 16, z de −12 à 20 |
| `desert` | `pyramides: false` · `maisons: false` |
| `plage` | `mer` (couleur) · `eau: {…}` (réglages de l'effet `eau`) |
| `foret` | `magique: true` |
| `volcan` | `eruption: true` · `maisons: false` · `volcanX` |
| `espace` | `sol`, `solSombre`, `roche`, `planete` (couleurs) · `fuseeX` |

## Ambiances
`GRAND_JOUR` soleil et nuages · `MATIN_ROSE` doux · `SOIR_DORE` coucher de soleil, émotion · `NUIT_BLEUE` lune et étoiles, visages lisibles · `NUIT_FEU` danger · `PLUIE` gris (ajoute l'effet `pluie`) · `MAGIE` violet · `SOUS_MARIN` · `ESPACE` · `INTERIEUR` · `INTERIEUR_NUIT`.

Parcours qui marche : jour pour le monde, soir pour le doute, nuit pour la bascule et la catastrophe, jour pour la fin.

## Un univers qui n'est pas dans la liste
Pars du décor le plus proche et change couleurs, ambiance, effets et `objet(…)`. Mars = `espace` avec un sol orange ; monde de bonbons = `foret` magique, tenues roses, `confettis` ; pirates = `plage` avec des tonneaux et un drapeau noir. N'ajoute un décor dans `moteur/decors.js` que si l'histoire l'exige : une fonction `(c) => {…}` inscrite dans `LIEUX`, avec les pièces déjà prêtes (`arbre`, `facade`, `rangees`, `semer`…) et `c.r()` au lieu de `Math.random()`.

Adapte les tenues au lieu et mélange peaux, âges et coiffures. Évite les caricatures : chaque univers a ses enfants malins, ses inventeurs et ses chefs.
