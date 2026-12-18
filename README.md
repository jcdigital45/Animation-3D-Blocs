# Animation 3D Blocs : créer des vidéos style Roblox avec Claude, en français

**Crée des histoires animées en 3D avec des personnages en blocs, à partir de ta voix off.** Sans Roblox Studio, sans Blender et sans générateur de vidéos IA. Par **JC DIGITAL**.

<p align="center"><img src="images/exemple.gif" width="270" alt="Exemple d'animation 3D style Roblox créée avec Claude"></p>

▶️ [Voir l'exemple avec le son](images/exemple.mp4)

## Ce que fait le skill
1. Tu choisis ton **univers**, la durée et le format.
2. Claude te propose **10 idées** de titres.
3. Il écrit le **script** en français.
4. Tu envoies ta **voix off** (ta voix ou ElevenLabs).
5. Il crée les **personnages** et le **storyboard**, que tu valides.
6. Il fabrique la **vidéo MP4** en 1080 x 1920, avec sous-titres, musique et bruitages.

## Choisis ton univers
Afrique, Europe ancienne, ville moderne, Asie, désert, neige, plage, forêt, école, espace, ou un mélange.

![16 ambiances au choix](images/univers.jpg)

## Installation

### 1. Télécharge 2 fichiers
- **Ce dépôt** : bouton vert **Code**, puis **Download ZIP**.
- **Le skill original** `blocky-3d-story-video` (fichier `Roblox_Animation.zip`), **chez son créateur**. Le moteur 3D est son travail : il n'est pas inclus ici.

### 2. Demande à Claude de les assembler
Envoie les 2 fichiers à Claude avec ce message :

```
Voici le dépôt Animation 3D Blocs et le skill original blocky-3d-story-video.
Lance assembler.py avec le skill original, puis donne-moi le fichier animation-3d-blocs.skill.
```

Ou toi-même, si tu as Python : `python assembler.py Roblox_Animation.zip`

### 3. Installe et lance
Ajoute `animation-3d-blocs.skill` dans les skills de Claude, puis écris :

```
Crée une histoire animée avec Animation 3D Blocs
```

## Ce qu'il te faut
- **Claude sur ordinateur** (application de bureau ou Claude Code), avec [Node.js](https://nodejs.org) 18 ou plus et [Python](https://www.python.org) 3.10 ou plus.
- Internet et environ 2 Go libres pour la première installation.

**Temps de rendu :** sans carte graphique, l'exemple de 27 secondes a demandé environ 20 minutes. Une carte graphique va plus vite. En cas de coupure, le rendu reprend où il s'était arrêté.

## Questions fréquentes
**Peut-on monétiser les vidéos ?** Tes vidéos sont à toi. La monétisation dépend des règles de la plateforme : raconte des histoires originales, avec ta voix.

**Est-ce officiel ?** Non. Ce projet n'est pas affilié à Roblox. « Roblox » est une marque de Roblox Corporation.

**L'assemblage dit que le skill original a changé ?** Son créateur a publié une nouvelle version. Ouvre une « Issue » ici pour demander la mise à jour.

## Auteurs et licence
| Partie | Auteur | Droits |
|---|---|---|
| Version française, 13 décors, tenues, outils, musique, programme d'assemblage | **JC DIGITAL** (Jean-Claude) | Utiliser et partager, sans modifier ni revendre : [LICENCE.md](LICENCE.md) |
| Moteur 3D d'origine, skill anglais `blocky-3d-story-video` | **Son créateur** (nom et lien à venir) | Tous ses droits lui restent. Son code n'est pas dans ce dépôt : il se télécharge chez lui |
| Police Poppins, sons CC0, Three.js, Remotion | Leurs auteurs | Voir [CREDITS.md](CREDITS.md) |

Merci au créateur du skill anglais, sans qui cette version n'existerait pas. Ne republie pas le skill complet assemblé sans son accord.

## JC DIGITAL
[Chaîne YouTube](https://www.youtube.com/@JCTECH2) · [Site web](https://jcdigitalpro.com)
