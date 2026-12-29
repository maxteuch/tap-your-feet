// Publicités. Deux emplacements : `interstitiel` (entre deux parties) et `recompense` (choisie par le joueur).
//
// Aujourd'hui : annonces « maison » qui présentent le jeu lui-même. Aucun traceur, aucun revenu.
// Pour de vraies pubs Google (AdSense H5 Games Ads) :
//   1. héberger le jeu ailleurs que sur GitHub Pages, sur ton propre nom de domaine ;
//   2. faire accepter le site et la demande « H5 Games Ads » dans AdSense, et y activer le message de consentement (RGPD) ;
//   3. coller ton identifiant ci-dessous, et compléter confidentialite.html.
const EDITEUR = '';                               // exemple : 'ca-pub-1234567890123456'
const TEST = true;                                // true : annonces de test Google. Passer à false une fois le site validé.
const FREQUENCE = 4;                              // un interstitiel toutes les 4 parties, jamais avant la 4e

import { S } from './progres.js';
let prete = false, depuis = 0, maison = null, son = () => {};
export const reelles = !!EDITEUR;
/** afficher(contexte) → Promise<true si vue jusqu'au bout> : annonce maison ; couper(bool) : coupe ou rétablit le son. */
export function preparer({ afficher, couper }) {
  maison = afficher; son = couper; if (!EDITEUR) return;
  window.adsbygoogle = window.adsbygoogle || []; window.adBreak = window.adConfig = o => window.adsbygoogle.push(o);
  const s = document.createElement('script'); s.async = true; s.crossOrigin = 'anonymous'; s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + EDITEUR;
  if (TEST) s.dataset.adbreakTest = 'on'; s.dataset.adFrequencyHint = '120s'; document.head.append(s);
  window.adConfig({ preloadAdBreaks: 'on', sound: 'on', onReady: () => { prete = true; } });
}
export function partieFinie() { depuis++; }
export async function interstitiel() {
  if (S.sansPub || S.stats.parties < 4 || depuis < FREQUENCE) return; depuis = 0;
  if (prete && navigator.onLine) return new Promise(ok => window.adBreak({ type: 'next', name: 'entre-deux-parties', beforeAd: () => son(true), afterAd: () => son(false), adBreakDone: () => ok() }));
  if (!reelles) await maison({ recompense: false });
}
export async function recompense(nom) {           // true si la récompense est méritée
  if (prete && navigator.onLine) return new Promise(ok => { let vue = false; window.adBreak({ type: 'reward', name: nom, beforeAd: () => son(true), afterAd: () => son(false), beforeReward: montrer => montrer(), adDismissed: () => { vue = false; }, adViewed: () => { vue = true; }, adBreakDone: () => ok(vue) }); });
  return reelles ? false : maison({ recompense: true });
}
export const disponible = () => reelles ? prete && navigator.onLine : true;
