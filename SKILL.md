---
name: animation-3d-blocs
description: Crée en français une histoire animée verticale avec des personnages 3D en blocs (style Roblox) - idées, script, voix off de l'utilisateur, personnages, storyboard, vidéo MP4. L'utilisateur choisit son univers (Afrique, Europe, château, ville moderne, Asie, désert, neige, plage, forêt, mer, école, espace…). À utiliser pour toute demande de vidéo, d'histoire ou de short style Roblox ou à personnages en blocs, d'idées de titres pour ce format, ou quand une voix off est envoyée pour l'un de ces projets.
---

# Animation 3D Blocs

Par **JC DIGITAL**. Utiliser et partager librement, sans modifier ni revendre (`LICENCE.md`).

Histoire racontée en vertical : personnages en blocs au visage expressif, monde 3D éclairé, **un seul mot à l'écran à la fois**, un nouveau plan presque à chaque phrase. Tout est calculé par du code, sans générateur d'images ni de vidéos. Tu écris trois fichiers simples (script, personnages, plans) ; tu ne touches pas au moteur.

**Parle français, simplement, sans jargon.** L'utilisateur n'est pas technicien : ne lui montre ni commande ni message d'erreur. Si une commande échoue, lis `references/depannage.md`, corrige, et dis en une phrase ce qui s'est passé.

## Règles
- Histoires, mondes, noms et personnages **originaux** : ni histoire d'une autre chaîne, ni personnage connu, ni logo. « Style Roblox » décrit un style ; la vidéo n'est jamais présentée comme officielle.
- **Arrête-toi à chaque étape ✋** et attends la réponse. Si l'utilisateur a dit de tout faire d'un coup, choisis toi-même et dis ce que tu as choisi.
- La voix vient de l'utilisateur. Pas de voix de synthèse sans demande.
- **Regarde toujours tes images avant de les montrer.** N'annonce que ce que tu as vérifié. Tu ne peux pas écouter le son : demande-lui de le faire.

## Étape 0 : le studio
1. S'il existe déjà un dossier avec `moteur/` et `projets/`, utilise-le sans rien recopier par-dessus. Sinon, copie `studio/` de ce skill vers `studio-blocs` dans le dossier de travail.
2. Dans `studio-blocs` : `npm install --no-audit --no-fund`, puis `pip install -r requirements.txt` (dans un `.venv` si possible ; dans un espace isolé de Claude, ajoute `--break-system-packages`). `faster-whisper` est facultatif.
3. Lis `lecons.md` s'il existe : ce sont les remarques passées de l'utilisateur, elles priment sur la suite.

Python : `.venv/bin/python` (Windows : `.venv\Scripts\python`) si `.venv` existe, sinon `python3`.

## Étape 1 : les questions ✋
Pose-les **en une seule fois**, avec l'outil de questions s'il existe. Ne redemande pas ce qui est déjà dit.
1. **Univers** : Afrique · Europe et château · Ville moderne · Asie · Désert et Antiquité · Neige · Plage et mer · Forêt (normale ou magique) · École · Espace · Catastrophe · **Mélange, selon l'histoire** (par défaut). Réponse libre acceptée : voir `references/univers.md`.
2. **Durée** : 30 s · 1 min · **2 min** (par défaut).
3. **Départ** : **il me faut des idées** (par défaut) · j'ai un sujet · j'ai un script · ma voix off est prête.
4. **Format** : **vertical 9:16** (par défaut) · 3:4 · horizontal 16:9.

## Étape 2 : les idées ✋
Lis `references/histoires.md`. Propose **10 titres numérotés** dans l'univers choisi, avec une ligne chacun : la règle du monde, le défaut du héros, les décors.

## Étape 3 : le script ✋
Crée `projets/<nom>/` (minuscules, sans espace ni accent) et `script.txt` : uniquement le texte lu, environ **155 mots par minute**, nombres en chiffres. Puis `python scripts/verifier_script.py projets/<nom> --duree 120`. Corrige les lignes « À REVOIR », montre le script dans un bloc à copier, demande l'accord.

## Étape 4 : la voix off ✋
Demande l'enregistrement du script validé : sa voix au téléphone, ou ElevenLabs (« Text to Speech », bouton **Auto-tag** pour les émotions, puis téléchargement). Les mots entre crochets d'Auto-tag ne vont pas dans `script.txt`. Range le fichier dans `projets/<nom>/audio/voix.mp3` (ou .wav, .m4a) :
```
python scripts/caler.py projets/<nom>
python scripts/verifier_voix.py projets/<nom>
```
Résume en une phrase. Pauses trop longues : propose `scripts/raccourcir_pauses.py`, puis relance les deux commandes.

## Étape 5 : les personnages ✋
Écris `personnages.json` (`references/catalogue.md`, partie 1) : 3 à 6 personnages, chacun avec **sa couleur et sa silhouette** (taille, coiffure, accessoire). Puis `node scripts/rendre.mjs projets/<nom> personnages`. Regarde, corrige, montre l'image avec une ligne par personnage.

## Étape 6 : le storyboard ✋
Lis `references/mise-en-scene.md` et le modèle `projets/exemple/plans.py`. Écris `projets/<nom>/plans.py`, puis :
```
python projets/<nom>/plans.py
node scripts/rendre.mjs projets/<nom> planche
```
Passe la **grille de contrôle** de `references/mise-en-scene.md` sur chaque plan et corrige avant de montrer (`--plans 4,9-12` ne refait que ceux-là). Si quelqu'un se déplace, vérifie aussi le début et la fin : `--instant 0` puis `--instant 1`.
Montre la planche et fais corriger **avant** le rendu.

## Étape 7 : le son et la vidéo
1. `python scripts/mixer.py projets/<nom> --ambiance mystere` (ou `joyeux`, `aventure`, `tendre`, `aucune`, ou `--musique fichier` : rappelle alors qu'il doit avoir le droit de l'utiliser).
2. `node scripts/rendre.mjs projets/<nom> video`. Le rendu **reprend où il s'est arrêté**. Si tes commandes ont une durée limite, ajoute `--temps-max 540` et relance tant que le code de sortie est 3. La qualité est choisie selon l'ordinateur. Annonce la durée d'après le temps affiché au premier morceau, jamais avant.
3. `python scripts/controler.py projets/<nom> sortie/<nom>.mp4`, puis regarde `sortie/<nom>_controle.jpg`.

Un plan corrigé ne refait que son morceau. Le son peut changer sans refaire les images : relance `mixer.py`, puis `video`.

## Étape 8 : la livraison
Donne la vidéo, puis dans des blocs à copier : titre (3 à 7 mots, 1 emoji à la fin), description courte, hashtags, mots-clés. Rappelle de déclarer le contenu modifié ou créé par IA si la plateforme le demande. Propose un autre titre de la liste ou une retouche. Note dans `lecons.md`, en une ligne, toute remarque valable pour les prochaines vidéos.

## Fichiers
| Fichier | Quand le lire |
|---|---|
| `references/univers.md` | étapes 1, 2 et 6 : décors, ambiances, réglages |
| `references/histoires.md` | étapes 2 et 3 : titres, structure, ton |
| `references/catalogue.md` | étapes 5 et 6 : tenues, coiffures, visages, gestes, effets, sons |
| `references/mise-en-scene.md` | étape 6 : `plans.py` et grille de contrôle |
| `references/depannage.md` | installation, erreur, image ratée |
