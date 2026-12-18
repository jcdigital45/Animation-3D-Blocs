# Dépannage

| Symptôme | Solution |
|---|---|
| `npm install` échoue | Node.js 18 ou plus, et internet la première fois |
| « Aucun navigateur trouvé » | installer Chrome, ou `npx playwright-core install chromium-headless-shell`, ou donner le chemin : variable `NAVIGATEUR` |
| Espace isolé de Claude, tout téléchargement refusé | dire à l'utilisateur d'utiliser Claude sur ordinateur (application de bureau ou Claude Code) |
| « écoute impossible : calage sur les silences » | normal sans modèle d'écoute. Le texte lu doit être exactement `script.txt` ; vérifie quelques débuts de phrase dans `words.json` |
| Mots en avance ou en retard | le texte diffère de la voix : corrige `script.txt`, relance `caler.py`, puis `plans.py` |
| « introuvable après… » | plans dans le désordre, ou un mot diffère du script |
| « trop court » | deux plans commencent presque au même mot : fusionne-les |
| « … inconnu. Choix : … » | prends un nom de la liste affichée |
| Rendu lent | `--qualite rapide`, foules plus petites, autres logiciels fermés. Sans carte graphique, compter environ 1 seconde par image |
| Image noire, déformée, ou navigateur qui se ferme | `--sans-gpu`, ou mettre à jour le pilote graphique |
| Rendu interrompu | relancer la même commande : les morceaux finis sont gardés |
| Quelque chose cache le héros | change `angle`, ou `graine` dans les réglages du lieu |
| Plan trop sombre ou trop clair | dans `H.lieu(…, retouche={"expose": 1.15})` ; `"lueur"`, `"sature"`, `"soleil": ["#fff0d0", 2.9, [-0.5, 0.8, 0.6]]` (garde le 3e nombre positif) |
| Ombres coupées dans un plan large | `H.lieu(…, ombre={"centre": [0, 0, -15], "etendue": 50})` |
| Python ne trouve pas `cv2` | `pip install -r requirements.txt` avec le même Python |
