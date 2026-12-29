# Tap Your Feet

Jeu de rythme en PWA : on tape à gauche et à droite de l'écran avec les pouces, les baskets suivent.

**Jouer :** https://maxteuch.github.io/tap-your-feet/
(sur iPhone : ouvrir dans Safari, Partager, « Sur l'écran d'accueil »)

## Organisation

| Fichier | Rôle |
|---|---|
| `js/jeu.js` | règles, score, écrans, réglages |
| `js/monde.js` | décor 3D, baskets, notes |
| `js/decors.js` | un décor par morceau (même identifiant que le dossier) |
| `js/son.js` | lecture audio et synchronisation |
| `musiques/<morceau>/` | `audio.mp3` et `partition.json` (notes et bannières) |
| `musiques/liste.json` | morceaux affichés dans le menu |
| `outils/synthe.py` | instruments partagés par les nouveaux morceaux |
| `outils/studio.py`, `outils/morceaux.py` | moteur de composition, et 8 morceaux décrits en données |
| `outils/<morceau>.py` | compose l'audio et la partition ensemble |
| `sw.js` | mode hors ligne |

Pas d'étape de build : ce qui est dans le dépôt est ce qui tourne.

- Tester en local : `python3 -m http.server`, puis http://localhost:8000
- Pilote automatique : interrupteur du menu, ou `?auto` dans l'adresse (aucun record enregistré)
- Ajouter un morceau : créer son dossier, l'inscrire dans `musiques/liste.json`, et lui donner un décor dans `js/decors.js`
- Dans `partition.json`, une note = `[temps en s, piste (0 gauche, 1 droite), durée tenue en s]`
- Après avoir remplacé une musique, une police ou `vendor/`, augmenter la version `CACHE` dans `sw.js`

## Crédits

Musiques originales générées par code, sauf le thème de « L'antre du roi » (Edvard Grieg, 1875, domaine public). [three.js](https://threejs.org) (MIT), polices Lilita One et Figtree (SIL OFL).
