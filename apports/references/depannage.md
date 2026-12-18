# Dépannage

| Symptôme | Solution |
|---|---|
| `npm install` échoue | vérifier Node.js 18 ou plus, et internet. Hors ligne : impossible la première fois |
| « could not find Chrome / browser » | `npx remotion browser ensure`. Navigateur déjà présent : variable `NAVIGATEUR=/chemin/vers/chrome-headless-shell` |
| Espace isolé de Claude, téléchargement refusé | le navigateur de `/opt/pw-browsers` est trouvé tout seul. Sinon : `npx playwright install chromium-headless-shell`. Si tout est bloqué, dire à l'utilisateur d'utiliser Claude sur ordinateur (application de bureau ou Claude Code) |
| « écoute impossible : calage sur les silences » | normal sans modèle d'écoute. Le texte lu doit être exactement `script.txt`. Vérifier deux ou trois débuts de phrase dans `words.json` |
| Les mots arrivent trop tôt ou trop tard | texte différent de la voix : corriger `script.txt`, relancer `caler.py`, puis `plans.py` |
| « texte introuvable » dans `plans.py` | les plans ne sont pas dans l'ordre, ou un mot diffère du script |
| « starts at frame … not after » | deux plans commencent presque au même mot : en supprimer un |
| Rendu lent | `--qualite rapide` ; moins de monde dans les foules ; fermer les autres logiciels. Sans carte graphique, compter plusieurs secondes par image |
| Rendu interrompu, navigateur fermé | relancer la même commande : les morceaux finis sont gardés |
| Images noires | `--gl swangle` (calcul sans carte graphique), ou mettre à jour le pilote graphique |
| Visage trop sombre | lumière derrière le personnage : voir `from` dans le catalogue, partie 4 |
| Visage derrière le mot | caméra plus loin, ou `vise` plus bas |
| Quelque chose cache le héros | changer `angle`, ou `seed` dans les réglages du lieu |
| Feu ou ciel tout blanc | `size` plus petit ; `lookOverrides={"post": …}` avec moins de `bloom` |
| Python ne trouve pas `cv2` | `pip install -r requirements.txt` avec le même Python |
