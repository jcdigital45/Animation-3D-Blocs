# Catalogue

1. Personnages · 2. Visages · 3. Gestes · 4. Effets et objets · 5. Sons

## 1. Personnages (`personnages.json`)
```json
{ "awa": { "peau": "#8f5c3a", "taille": 0.9, "coiffure": ["tresses", "#17120f"],
           "haut": { "motif": "wax", "couleur": "#f6bd1e", "couleur2": "#1f5a8a" },
           "manches": { "longueur": 0.42 }, "jupe": { "longueur": 0.75 }, "chaussures": "#e0482e",
           "accessoires": ["lunettes", ["sac", "#c8402a"]] } }
```
Noms en minuscules, sans accent. Couleurs `#rrggbb`.

| Champ | Choix |
|---|---|
| `peau` | clair `#f0d0b0`, `#e4bd98` · mat `#d7a07c`, `#c98f66` · brun `#a56c42`, `#8f5c3a` · foncé `#7a4c2e`. Pas plus foncé : le visage se lirait mal la nuit |
| `taille` | enfant 0.85 à 0.92 · adulte 1 · grand 1.1 |
| `coiffure` | `courte`, `raie`, `carre`, `longue`, `queue`, `couettes`, `chignon`, `afro`, `boucles`, `pics`, `crete`, `tresses`, `chauve` · `foulard`, `voile`, `chechia`, `bonnet`, `casquette`, `paille`, `chapeau`, `casque_chantier`, `couronne`, `casque_espace` |
| `haut.motif` | `uni`, `rayures` (+ `bandes`), `carreaux`, `pois`, `wax` (+ `couleur3`), `boubou`, `chemise`, `veste`, `costume`, `manteau`, `salopette`, `combinaison`, `robe_royale`. `couleur2` = motif, broderie, boutons ou T-shirt |
| `manches` | `longueur` 0 à 1 · `couleur` · `gants` (couleur) |
| `bas` | `couleur`, `longueur` (moins de 1 = short), `motif` |
| `jupe` | `longueur` 0.4 à 1, `couleur` : jupe, robe, pagne, boubou |
| `accessoires` | `lunettes`, `barbe`, `sac`, `collier`, `cape`, `echarpe`, avec une couleur au choix |

Le héros porte une couleur vive que personne d'autre n'a. On doit reconnaître chacun à sa silhouette.

## 2. Visages
`parle` raconter · `joie` · `rire` · `content` · `doux` · `fier` · `malin` · `regle` énoncer l'interdit · `fache` · `rage` · `inquiet` · `nerveux` · `panique` · `choc` · `sidere` · `vide` yeux noirs, inquiétant · `triste` · `pleure` · `degout` · `blase` · `pense` · `emerveille` · `amoureux` · `dort`

Clignements, respiration et bouche qui parle sont automatiques. Planche : `node scripts/rendre.mjs projets/<nom> visages`.

## 3. Gestes
`ecarte` · `main_levee` · `montre_haut` · `montre` (devant soi) · `bras_leves` · `salue` · `tend` · `presente` · `lance` · `pense` · `facepalme` · `hanches` · `applaudit` · `fete` · `danse` · `tremble` · `abattu` · `saute` · `assis` · `a_terre`. Pour marcher ou courir : `vers=`.

Objets en main (`tient="cle"` ou `["cle", "#c0c0c0"]`) : `cle`, `livre`, `telephone`, `fleur`, `torche`, `baton`, `epee`, `lance`.

## 4. Effets : `effet("nom", réglage=…)`
| Nom | Réglages utiles |
|---|---|
| `lucioles`, `petales`, `confettis`, `bulles`, `braises`, `flocons` | `nombre`, `taille`, `couleur`, `boite`, `centre`, `vitesse` |
| `etincelles` | `pos`, `debut` (mot ou image), `rayon`, `couleurs` : apparition, magie |
| `flamme` | `pos`, `taille`, `lumiere` |
| `fumee`, `poussiere` | `pos`, `couleur`, `haut`, `large`, `force` |
| `nuage` | petit nuage de pluie : `pos` (0, 7.6, 0), `debut`, `pluie=False` ; `suit=0` suit le 1er personnage |
| `pluie` · `eclair` (`debut`) | avec l'ambiance `PLUIE` ou `NUIT_BLEUE` |
| `rayon` | faisceau de lumière : `pos`, `couleur`, `rayon`, `debut` |
| `meteores` | `nombre`, `de`, `vitesse`, `taille` |
| `eau` | `pos`, `surface` (largeur, longueur), `fond`, `clair` |

Place les étincelles à côté ou derrière un visage (z plus petit), jamais devant.

`objets=[objet("boite", (x, y, z), (l, h, p), "#8a5a34"), objet("boule", (0, 6, 0), (1,), "#ffe14a", lueur=2, flotte=True)]`. Formes : `boite`, `tube` (rayon, hauteur), `boule` (rayon), `cone` (rayon, hauteur), `anneau` (rayon, épaisseur). `tourne=(x, y, z)` en degrés, `flotte=True` pour un objet magique.

## 5. Sons
Ponctuation : `pop_doux`, `pop`, `pop_grave`, `pop_cloche`, `clic`, `souffle_court`, `souffle`, `souffle_long`, `fouet`, `transition`, `montee` (1,8 s), `montee_peur` (5 s), `choc`, `pas`, `horloge`, `argent`, `revelation`, `magie`, `boing`, `rate`, `porte`, `tam_tam`.
Monde : `feu`, `pluie`, `pluie_forte`, `tonnerre`, `goutte`, `plouf`, `vapeur`, `foule_joie`, `foule_panique`.

- Début du plan : `"transition"`. Sur un mot : `("clé", "pop")`. Réglé : `("porte", "porte", {"db": -6})`.
- Fond pendant tout le plan : `{"son": "pluie", "fond": True, "db": -4}`.
- Une montée **finit** sur la révélation : `{"son": "montee", "avant": 1.8}` sur le plan de la révélation.
- Environ un son par plan, jamais deux fois de suite le même. L'utilisateur peut ajouter ses `.wav` dans `sons/`.
