# Les univers

Dans tous les décors, le sujet se place près de (0, 0), la caméra est devant (+z) et le lieu s'étend vers le fond (−z). Le couloir entre x = −8 et x = 8 est libre. 1 unité ≈ 35 cm ; un personnage mesure 5,2.

## Quel décor pour quel univers
| Univers | Décors (`decor`) | Foule | Lumières conseillées |
|---|---|---|---|
| Afrique | `villageAfricain`, `marcheAfricain`, `rueAfricaine`, `courEcole` | `afrique` | `GRAND_JOUR`, `SOIR_DORE`, `NUIT_BLEUE` |
| Europe ancienne | `rueEurope`, `rueEuropeClaire`, `courChateau`, `courChateauClair`, `placeMur`, `royaumesVusDuCiel` | `fire`, `water` | `DAY_SUN`, `DUSK_MAGENTA`, `NIGHT_EMBER` |
| Ville moderne | `villeModerne`, `quartier` | `ville` | `GRAND_JOUR`, `SOIR_DORE`, `NUIT_BLEUE` |
| Asie | `villageAsiatique` | `asie` | `GRAND_JOUR`, `SOIR_DORE`, `NUIT_BLEUE` |
| Désert et Orient | `desert` | `desert` | `GRAND_JOUR`, `SOIR_DORE` |
| Neige | `villageNeige` | `neige` | `GRAND_JOUR`, `NUIT_BLEUE` |
| Plage et îles | `plage` | `afrique` ou `ville` | `GRAND_JOUR`, `SOIR_DORE` |
| Forêt | `foret`, ou avec `{"magique": true}` | aucune, ou au choix | `GRAND_JOUR`, `NUIT_BLEUE` |
| École | `courEcole`, `salleClasse` | `ecole` | `GRAND_JOUR`, `INTERIEUR_CLAIR` |
| Espace | `espace` | `espace` | `ESPACE` |
| Volcan, catastrophe | `volcano`, `champNuit` | au choix | `NIGHT_EMBER` |
| Maison | `cuisine` | aucune | `INTERIEUR_CLAIR` |

**Mélange** : 3 ou 4 décors de plusieurs univers, si l'histoire le justifie (un voyage, un portail, des pays différents). Une histoire de 2 minutes a besoin d'au moins 4 lieux ou ambiances ; le même décor de jour, au coucher du soleil et de nuit compte pour trois.

## Réglages
| Décor | Réglages |
|---|---|
| tous les nouveaux | `seed` : autre disposition · `chute: true` : flocons qui tombent |
| `villageAfricain` | `sol`, `solSombre` (couleurs) · `baobab` (taille, 1.25) · `baobabX` |
| `marcheAfricain`, `quartier` | `allume` : part de fenêtres éclairées, 0 à 1 |
| `rueAfricaine`, `villeModerne` | `nuit: true` (lampadaires allumés) · `allume` |
| `villageAsiatique`, `villageNeige` | `nuit: true` (lanternes, fenêtres) · `portiqueZ` |
| `desert` | `pyramides: false` · `maisons: false` (dunes seules) |
| `plage` | `mer`, `sol` (couleurs) · `eau: {…}` (effet `water`) |
| `foret` | `magique: true` : feuillage bleu et violet, champignons lumineux |
| `espace` | `sol`, `solSombre`, `roche` (autre planète) · `planete` (couleur) · `fuseeX` |
| `courEcole` | `mur`, `bas`, `toit`, `drapeau: ["#…","#…","#…"]` (3 couleurs) · `matX` |
| `salleClasse` | `tableau: "texte\nsur 2 lignes"` · `mur`, `bas` · `tables: false`. La pièce va de x = −16 à 16 et de z = −12 à 20 |
| `rueEurope`, `rueEuropeClaire` | `flames: false` · `houses: {"lit": 0.6, "wall": "#…", "roofColor": "#…", "sides": ["left", "right"]}` |
| `cuisine` | `chairs: []`, `table: null` ; acteurs vers (−4, −3), caméra vers (9, 4.5, 2.5) |
| `courChateau` | `carpet: null`, `torches: false`, `banner`, `stone`, `roof` ; mur à z = −22 |
| `volcano` | `erupt: true`, `lavaGlow: 3` ; caméra près de l'origine visant (0, 60, −240) |
| `royaumesVusDuCiel` | vue aérienne sans personnages, caméra à 180 de haut |

## Un univers qui n'est pas dans la liste
1. Pars du décor le plus proche et change ses couleurs, sa lumière et ses effets. Exemples : Mars = `espace` avec un sol orange ; monde de bonbons = `foret` magique, sols et tenues roses ; fond de la mer = `foret` magique avec `NUIT_BLEUE` et des `flocons` bleus qui montent (`vitesse` négative).
2. Ajoute des `objet(…)` simples (caisse, puits, barque, portail).
3. Seulement si l'histoire l'exige, ajoute un décor dans `src/engine/sets/univers.ts` : une fonction `(c) => { … }` inscrite dans `LIEUX`, avec les pièces déjà prêtes (`arbre`, `palmier`, `facade`, `rangees`, `semer`…). Aucun hasard non semé : utilise `c.r()`, jamais `Math.random()`. Préviens l'utilisateur que cela prend plus de temps.

## Tenues et personnages
Mélange les peaux, les âges et les coiffures. Adapte la tenue au lieu : pagne et boubou (`wax`, `boubou` + `jupe`), uniforme (`uniforme`), manteau (`coat`) et bonnet à la neige, combinaison et `casqueEspace` dans l'espace. Évite les caricatures : un village n'est pas pauvre par principe, une ville africaine est une ville, et chaque univers a ses enfants malins, ses inventeurs et ses chefs.
