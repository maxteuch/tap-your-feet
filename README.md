# Tap Your Feet

Jeu de rythme en PWA : on tape à gauche et à droite de l'écran avec les pouces, les baskets suivent.

**Jouer :** https://maxteuch.github.io/tap-your-feet/
(sur iPhone : ouvrir dans Safari, Partager, « Sur l'écran d'accueil »)

## Organisation

| Fichier | Rôle |
|---|---|
| `js/jeu.js` | règles, score, déroulé d'une partie, réglages |
| `js/pages.js` | tournée, défis, boutique, profil, annonces maison |
| `js/progres.js` | monnaie, niveaux, missions, défi du jour, trophées, sauvegarde |
| `js/objets.js` | articles de la boutique et leurs prix |
| `js/pubs.js` | emplacements publicitaires et branchement de Google |
| `js/monde.js` | décor 3D, baskets, notes |
| `js/decors.js`, `js/decors2.js` | un décor par morceau (même identifiant que le dossier) |
| `js/son.js` | lecture audio et synchronisation |
| `musiques/<morceau>/` | `audio.mp3`, `extrait.mp3`, `pochette.webp` et `partition.json` (notes et bannières) |
| `musiques/liste.json` | morceaux affichés dans le menu |
| `outils/synthe.py` | instruments partagés par les nouveaux morceaux |
| `outils/studio.py` | moteur de composition : son, mixage, partition |
| `outils/morceaux.py`, `outils/morceaux2.py` | 8 + 40 morceaux décrits en données |
| `outils/extraits.py` | extraits de 14 s du catalogue |
| `outils/vignette.html` | page qui sert à photographier les pochettes |
| `outils/<morceau>.py` | compose l'audio et la partition ensemble |
| `sw.js` | mode hors ligne |

Pas d'étape de build : ce qui est dans le dépôt est ce qui tourne.

- Tester en local : `python3 -m http.server`, puis http://localhost:8000
- Pilote automatique : interrupteur du menu, ou `?auto` dans l'adresse (aucun record enregistré)
- Ajouter un morceau : créer son dossier, l'inscrire dans `musiques/liste.json`, et lui donner un décor dans `js/decors.js`
- Dans `partition.json`, une note = `[temps en s, piste (0 gauche, 1 droite), durée tenue en s]`
- Après avoir remplacé une musique, une police ou `vendor/`, augmenter la version `CACHE` dans `sw.js`

## Activer de vraies publicités

Aujourd'hui, le jeu n'affiche que des annonces maison. Pour en tirer un revenu :

1. Héberger le jeu ailleurs : les conditions de GitHub Pages excluent les sites à but commercial.
2. Créer un compte AdSense, faire valider le site et demander l'accès à « H5 Games Ads ».
3. Activer dans AdSense le message de consentement (RGPD).
4. Renseigner `EDITEUR` en haut de `js/pubs.js`, tester, puis passer `TEST` à `false`.
5. Compléter `confidentialite.html` et ajouter tes mentions légales.

## Crédits

Toutes les musiques sont générées par code. Compositions originales, sauf 25 airs du domaine public réarrangés (Bach, Beethoven, Bizet, Brahms, Foster, Grieg, Joplin, Larionov, Mozart, Offenbach, Pachelbel, Pierpont, Rossini, Tchaïkovski, Vivaldi et airs traditionnels). [three.js](https://threejs.org) (MIT), polices Lilita One et Figtree (SIL OFL).
