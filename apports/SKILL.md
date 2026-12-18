---
name: animation-3d-blocs
description: Crée en français une histoire animée verticale avec des personnages 3D en blocs (style Roblox) - idées, script, voix off de l'utilisateur, personnages, storyboard, vidéo MP4. L'utilisateur choisit son univers (Afrique, Europe, ville moderne, Asie, désert, neige, plage, forêt, école, espace…). À utiliser pour toute demande de vidéo, d'histoire ou de short style Roblox ou à personnages en blocs, d'idées de titres pour ce format, ou quand une voix off est envoyée pour l'un de ces projets.
---

# Animation 3D Blocs

Version française par **JC DIGITAL**. Licence : `LICENCE.md` ; origine du moteur : `CREDITS.md`.

Histoire racontée, en vertical : personnages en blocs au visage dessiné, monde 3D texturé, **un seul mot à l'écran à la fois**, un nouveau plan presque à chaque phrase. Tout est calculé par du code (Three.js + Remotion) : aucun générateur d'images ou de vidéos. Tu écris des fichiers de données, pas du code de moteur.

**Parle français, simplement, sans jargon.** L'utilisateur n'est pas technicien : ne lui montre ni commande ni message d'erreur brut. Quand une commande échoue, lis `references/depannage.md`, corrige, et dis en une phrase ce qui s'est passé.

## Règles
- Histoires, mondes, personnages et noms **originaux**. Ne recopie jamais l'histoire, le titre ou un personnage d'une chaîne existante, ni un logo. « Style Roblox » décrit un style : ne présente jamais la vidéo comme officielle.
- **Arrête-toi à chaque étape ✋** et attends la réponse. Si l'utilisateur a dit de tout faire d'un coup, choisis toi-même et dis ce que tu as choisi.
- Pas de voix de synthèse sans demande : la voix vient de l'utilisateur.
- Tu ne peux pas écouter le son : dis où sont les bruitages et demande-lui d'écouter.
- N'annonce un résultat que si tu l'as vérifié (image regardée, contrôle lancé).

## Étape 0 : le studio
Le studio est un dossier de travail qui garde le moteur et tous les projets.
1. S'il existe déjà (un dossier avec `scripts/rendre.mjs` et `projects/`), utilise-le, sans jamais recopier `template/` par-dessus.
2. Sinon, copie `template/` vers `studio-blocs`, puis, dans ce dossier :
   `npm install --no-audit --no-fund` ; puis `pip install -r requirements.txt` (dans un environnement `.venv` si possible ; dans un espace isolé de Claude, ajoute `--break-system-packages`). `faster-whisper` est facultatif : s'il ne s'installe pas, continue sans.
3. Lis `lecons.md` s'il existe : ce sont les remarques déjà faites par l'utilisateur. Elles passent avant ce qui suit.

Python : utilise `.venv/bin/python` (Windows : `.venv\Scripts\python`) si `.venv` existe, sinon `python3`.

## Étape 1 : les questions ✋
Pose-les **en une seule fois**, avec l'outil de questions s'il existe. Chaque question a un choix par défaut.
1. **Univers** : Afrique · Europe ancienne · Ville moderne · Asie · Désert et Orient · Neige · Plage · Forêt (normale ou magique) · École · Espace · **Mélange, selon l'histoire** (par défaut). Réponse libre acceptée : lis `references/univers.md` pour trouver ou composer le décor.
2. **Durée** : 30 s · 1 min · **2 min** (par défaut).
3. **Départ** : **il me faut des idées** (par défaut) · j'ai déjà un sujet · j'ai déjà un script · ma voix off est prête.
4. **Format** : **vertical 9:16** (par défaut) · 3:4 · horizontal 16:9.

Ne repose pas une question dont la réponse est déjà donnée. L'univers choisi décide des décors, des tenues, des couleurs de peau variées, des noms et des exemples du script.

## Étape 2 : les idées ✋
Lis `references/histoires.md`. Propose **10 titres numérotés** dans l'univers choisi, avec une ligne chacun : la règle du monde, le défaut du héros, les décors. Attends le numéro.

## Étape 3 : le script ✋
Crée `projects/<nom>/` (`nom` en minuscules, sans espace ni accent) et écris `script.txt` : uniquement le texte lu. Vise **155 mots par minute** (2 min ≈ 310 mots). Nombres en chiffres. Puis :
`python scripts/verifier_script.py projects/<nom> --duree 120`
Corrige les lignes « À REVOIR », puis montre le script dans un bloc à copier, avec la durée estimée. Demande l'accord.

## Étape 4 : la voix off ✋
Demande l'enregistrement du script validé : sa propre voix au téléphone, ou ElevenLabs (texte collé dans « Text to Speech », bouton **Auto-tag** pour ajouter les émotions, puis téléchargement). Les mots entre crochets ajoutés par Auto-tag ne vont **pas** dans `script.txt`. Range le fichier dans `projects/<nom>/audio/voix.mp3` (ou .wav, .m4a), puis :
```
python scripts/caler.py projects/<nom>
python scripts/verifier_voix.py projects/<nom>
```
Résume le résultat en une ou deux phrases. Pauses trop longues : propose `scripts/raccourcir_pauses.py` (il ne retire que du silence), puis relance les deux commandes. Si `caler.py` dit qu'il a travaillé « par silences », vérifie que le texte lu est exactement celui du script.

## Étape 5 : les personnages ✋
Écris `projects/<nom>/cast.json` (options : `references/catalogue.md`, partie 1) : 3 à 6 personnages, chacun avec **une couleur à lui**. Puis `node scripts/rendre.mjs projects/<nom> personnages` et `… visages`. Regarde les images, corrige, montre-les avec une ligne par personnage.

## Étape 6 : le storyboard ✋
Lis `references/mise-en-scene.md` et le modèle `projects/exemple/plans.py`. Écris `projects/<nom>/plans.py`, puis :
```
python projects/<nom>/plans.py
node scripts/rendre.mjs projects/<nom> planche
```
**Regarde toi-même la planche** et corrige avant de la montrer : visage caché par le mot ou coupé, quelqu'un devant la caméra, plan vide, image trop sombre, même plan deux fois de suite. Reprends seulement les plans corrigés avec `--plans 4,9-12`. Pour les plans où quelqu'un se déplace, vérifie aussi le début et la fin : `--plans 7 --instant 0.1`, puis `--instant 0.9`.
Montre la planche finale et propose de corriger ce qui ne plaît pas **avant** le rendu : c'est l'étape longue, elle ne doit se faire qu'une fois.

## Étape 7 : le son et le rendu
1. `python scripts/mixer.py projects/<nom> --ambiance mystere` (ou `joyeux`, `aventure`, `tendre`, `aucune`, ou `--musique fichier`). S'il donne une musique, rappelle qu'il doit avoir le droit de l'utiliser.
2. `node scripts/rendre.mjs projects/<nom> video`
   - Le rendu se fait par morceaux et **reprend où il s'est arrêté**. Si tes commandes ont une durée limite, ajoute `--temps-max 540` et relance la même commande tant que le code de sortie est 3.
   - Les réglages de l'ordinateur sont choisis tout seuls : `haute` avec une carte graphique, `rapide` sans. Donne une durée estimée d'après le temps par image affiché au premier morceau, jamais avant.
3. `python scripts/controler.py projects/<nom> out/<nom>.mp4`, puis regarde `out/<nom>_controle.jpg`. Corrige les lignes « À REVOIR ».

Changer seulement le son : relance `mixer.py` puis `rendre.mjs … video` ; les images déjà faites sont gardées.

## Étape 8 : la livraison
Donne la vidéo, puis, dans des blocs à copier : un titre (3 à 7 mots, 1 emoji à la fin), une description courte, des hashtags et des mots-clés. Rappelle de cocher « contenu modifié ou généré par IA » si la plateforme le demande. Propose la suite : un autre titre de la liste, ou une retouche.
Si l'utilisateur a fait une remarque valable pour toutes ses vidéos, note-la en une ligne dans `lecons.md`.

## Fichiers
| Fichier | Quand le lire |
|---|---|
| `references/univers.md` | étapes 1, 2 et 6 : les décors par univers, leurs réglages |
| `references/histoires.md` | étapes 2 et 3 : titres, structure, ton |
| `references/catalogue.md` | étapes 5 et 6 : tenues, coiffures, visages, gestes, effets, sons |
| `references/mise-en-scene.md` | étape 6 : écrire `plans.py` |
| `references/depannage.md` | installation, erreur, image ratée |
| `CREDITS.md`, `LICENCE.md` | origine du moteur et des sons, droits d'utilisation |
