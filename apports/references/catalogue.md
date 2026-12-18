# Catalogue

1. Personnages · 2. Visages · 3. Gestes · 4. Lumières · 5. Effets · 6. Sons

## 1. Personnages (`cast.json`)
```json
{ "awa": { "skin": "#8a5836",
           "hair": { "style": "tresses", "color": "#17120f" },
           "outfit": { "torso": { "kind": "wax", "color": "#f2b81c", "color2": "#1f5a8a" },
                       "sleeves": { "color": "#f2b81c", "length": 0.45 },
                       "jupe": { "length": 0.75 },
                       "legs": { "color": "#8a5836", "shoes": "#3a2014" } } } }
```
Clés en minuscules, sans accent. Toutes les couleurs sont au format `#rrggbb`.

| Champ | Choix |
|---|---|
| `skin` | clair `#f0d0b0`, `#e8c6a2` · mat `#d7a07c`, `#c98f66` · brun `#9c663e`, `#8a5836` · foncé `#6b4228`. Plus foncé que cela, le visage se lit mal la nuit |
| `hair.style` | `sidePart` (raie), `bob` (carré), `long`, `ponytail`, `tufts` (petites touffes), `bun` (chignon), `curly`, `spikyTop`, `afro`, `tresses`, `bald` · couvre-chefs : `foulard`, `chechia`, `beanie` (bonnet), `chapeauPaille`, `rainHat`, `couronne`, `casqueEspace` |
| `torso.kind` | `plain` {color} · `stripes` {color, color2, bands} · `plaid` {color, color2} · `varsity` {color, strip, trim} · `coat` {color, trim} · `wax` {color, color2, color3} · `boubou` {color, trim} · `uniforme` {color, trim} · `combinaison` {color, trim} |
| `sleeves` | `color`, `length` 0 à 1, `cuff` (poignet rayé). Même couleur que le haut : le motif wax continue sur les manches |
| `jupe` | `length` 0.2 à 1, `color` (sinon, même tissu que le haut) : robe, pagne, bas de boubou |
| `legs` | `color`, `length` (moins de 1 = short), `shoes`. Avec une jupe sans pantalon : couleur de la peau |

Le personnage principal porte une couleur que personne d'autre n'a. Les lumières chaudes tirent le jaune vers l'orange.

## 2. Visages
| Nom | À utiliser pour |
|---|---|
| `neutralTalk` | raconter · `bigHappy` grande joie · `laugh` rire · `happyArcs` content · `dotSmile` doux |
| `smug` | malin, « le plus bizarre… » · `angryTalk` énoncer la règle · `angryFrown` désapprouver · `grittedAngry` rage |
| `hollowShock` | mauvaise nouvelle · `scream` panique · `worried` inquiet · `nervous` très inquiet · `blank` sidéré |
| `disgust` | dégoût · `deadpan` blasé |

Personne ne garde le même visage plus d'une seconde environ. Les clignements sont automatiques.

## 3. Gestes
`rest`, `shrugOut` (bras écartés), `handUpQuick` (main levée vite), `pointUp` (montre en haut), `armsUp` (deux bras levés), `wave` (salut), `reachForward` (tend la main), `presentPlate` (présente), `castForward` (lance), `castUpBoth`, `cheerLoop` (fête), `walk`, `runLeaning` (marche et course : utilise plutôt `vers=`).

## 4. Lumières
| Nom | Ambiance |
|---|---|
| `GRAND_JOUR` | ciel bleu, soleil : le monde normal |
| `SOIR_DORE` | coucher de soleil : le doute, l'émotion |
| `NUIT_BLEUE` | nuit claire, visages lisibles : le danger, le mystère |
| `NIGHT_EMBER` | nuit rouge : feu, catastrophe |
| `DUSK_MAGENTA` | crépuscule rose · `RAIN_OVERCAST` gris, avec l'effet `rain` |
| `INTERIEUR_CLAIR` | classe, maison · `ESPACE` ciel noir |
| `DAY_SUN`, `DAY_COOL` | jour plus doux, réglages d'origine |

Parcours qui marche : jour pour le monde, soir pour la bascule, nuit pour la catastrophe, jour pour la fin.
Retouche dans un lieu : `lookOverrides={"lights": {"hemi": {"sky": "#…", "ground": "#…", "intensity": 1.6}, "key": {"color": "#…", "intensity": 2, "from": [-0.5, 0.8, 0.7], "shadow": True}}}`. `from` doit rester du côté de la caméra (z positif), sinon les visages sont noirs.

## 5. Effets (`effets=[{...}]`)
| `type` | Réglages utiles |
|---|---|
| `flocons` | `count`, `size`, `color`, `vitesse` (négative = monte : lucioles, bulles), `box`, `centre`. Aussi pétales et poussière magique |
| `rain` | `count` 3200 : avec `RAIN_OVERCAST` |
| `embers` | étincelles : `count` 200 à 450, `size` 0.15, `box`, `centre` |
| `flame` | `pos`, `size` (3 au plus la nuit) |
| `fireballs` | boules de feu dans le ciel : `count`, `from`, `velocity`, `every` |
| `jet` | flamme lancée : `from`, `dir`, `length`, `start` |
| `steam` | fumée, vapeur : `pos`, `count`, `color`, `opacity` |
| `cloud` | petit nuage : `pos`, `size`, `rain`, `appear` ; `"follow": 0` pour suivre le 1er personnage |
| `water` | eau : `pos`, `size` [largeur, longueur], `deep`, `light` |

Objets simples : `objets=[objet("box", (x, y, z), (l, h, p), "#8a5a34"), objet("cyl", (x, y, z), (rayon, hauteur), "#…", glow=1.5)]`.

## 6. Sons (`sons=[…]`)
Ponctuation : `pop_doux`, `pop`, `pop_grave`, `pop_cloche`, `clic`, `souffle_court`, `souffle`, `souffle_long`, `transition`, `montee` (1,8 s), `montee_peur` (5 s), `horloge`, `argent`, `revelation`, `magie`, `boing`, `rate`, `porte`, `tam_tam`, `hit` (choc grave), `whoosh`.
Monde : `feu`, `pluie`, `pluie_forte`, `tonnerre`, `goutte`, `plouf`, `vapeur`, `foule_joie`, `foule_panique`.

- Au début du plan : `sons=["transition"]`. Sur un mot : `("clé", "pop")`. Réglé : `("porte", "porte", {"gain": -6})`.
- Fond continu pendant le plan : `{"type": "pluie", "at": 0, "dur": "shot", "gain": -4}`.
- Une montée doit **finir** sur la révélation : `{"type": "montee", "at": 0, "lead": 1.8}` sur le plan d'après.
- Environ un son par plan, jamais deux fois de suite le même. `transition` aux changements de lieu. Laisse un vrai silence avant le plus grand choc.
- L'utilisateur peut ajouter ses propres sons : un fichier `.wav` dans `sfx/`.
