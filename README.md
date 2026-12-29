# Tap Your Feet

Jeu de rythme en PWA : on tape à gauche et à droite de l'écran avec les pouces, les baskets suivent.

**Jouer :** https://maxteuch.github.io/tap-your-feet/
(sur iPhone : ouvrir dans Safari, Partager, « Sur l'écran d'accueil »)

## Organisation

| Fichier | Rôle |
|---|---|
| `js/jeu.js` | règles, score, écrans, réglages |
| `js/monde.js` | décor 3D, baskets, notes |
| `js/son.js` | lecture audio et synchronisation |
| `musiques/<morceau>/` | `audio.mp3` et `partition.json` (notes et bannières) |
| `outils/<morceau>.py` | compose l'audio et la partition ensemble |
| `sw.js` | mode hors ligne |

Pas d'étape de build : ce qui est dans le dépôt est ce qui tourne.

- Tester en local : `python3 -m http.server`, puis http://localhost:8000
- Laisser le jeu jouer seul : ajouter `?auto` à l'adresse
- Dans `partition.json`, une note = `[temps en s, piste (0 gauche, 1 droite), durée tenue en s]`
- Après avoir remplacé une musique, une police ou `vendor/`, augmenter la version `CACHE` dans `sw.js`

## Crédits

Musique originale générée par code. [three.js](https://threejs.org) (MIT), polices Lilita One et Figtree (SIL OFL).
