// Progression du joueur : monnaie, niveaux, missions, défi du jour, tournée, trophées, sauvegarde. Aucun affichage ici.
import { TOUS, cle } from './objets.js';

export const memoire = {
  lire(c, d) { try { return JSON.parse(localStorage.getItem('tyf-' + c)) ?? d; } catch { return d; } },
  ecrire(c, v) { try { localStorage.setItem('tyf-' + c, JSON.stringify(v)); } catch { /* navigation privée */ } },
};
export const records = memoire.lire('records', {});
export const RANGS = ['D', 'C', 'B', 'A', 'S', 'S+'];
const NIVEAUX = ['facile', 'normal', 'difficile'];

const VIDE = { eclairs: 100, xp: 0, objets: [], equipe: { basket: 'classique', note: 'eclair', effet: 'confettis' }, trophees: [], coffres: [], defis: [], serie: 0, meilleureSerie: 0, tuto: false, sansPub: false, jour: null,
  stats: { parties: 0, notes: 0, perfect: 0, tenues: 0, combo: 0, temps: 0, fullcombo: 0, morceaux: [], gagnes: 0, defis: 0, sPlus: 0 } };
const lu = memoire.lire('progres', {});
export const S = { ...VIDE, ...lu, equipe: { ...VIDE.equipe, ...lu.equipe }, stats: { ...VIDE.stats, ...lu.stats } };
if (!lu.stats && Object.keys(records).length) { S.tuto = true; S.stats.morceaux = [...new Set(Object.keys(records).map(k => k.split(':')[0]))]; }   // joueur d'avant la boutique
export const sauver = () => memoire.ecrire('progres', S);

// ---------- dates et hasard du jour (identique pour tout le monde) ----------
const p2 = n => String(n).padStart(2, '0');
export const dateCle = (d = new Date()) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
export const jourRelatif = n => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() + n); return dateCle(d); };
function hasard(texte) { let h = 2166136261; for (const c of texte) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }

// ---------- niveaux ----------
const cout = n => 150 + 75 * (n - 1);
export function niveauJoueur(xp = S.xp) { let n = 1, r = xp; while (r >= cout(n)) r -= cout(n++); return { n, reste: r, cout: cout(n) }; }
export const TITRES = [[1, 'Débutant'], [3, 'Tapeur'], [6, 'Danseur'], [10, 'Groover'], [15, 'Virtuose'], [22, 'Star'], [30, 'Légende']];
export const titre = n => TITRES.findLast?.(t => n >= t[0])[1] ?? TITRES.filter(t => n >= t[0]).pop()[1];
export function gagner(n) { S.eclairs += n; S.stats.gagnes += n; sauver(); }

// ---------- étoiles et tournée ----------
export const etoilesRang = r => ({ 'S+': 3, S: 3, A: 2, B: 1 })[r] || 0;
export const meilleurRang = id => NIVEAUX.map(n => records[id + ':' + n]?.rang).filter(Boolean).sort((a, b) => RANGS.indexOf(b) - RANGS.indexOf(a))[0];
export const etoiles = id => etoilesRang(meilleurRang(id));
export const ETAPES = [
  ['Le garage', ['courant-alternatif', 'habanera', 'verano-lento', 'cucaracha', 'calle-sol']], ['La fête du village', ['bella-ciao', 'susanna', 'poussiere', 'lagon-dub', 'tribunes']],
  ['Le marché de Noël', ['vive-le-vent', 'elise', 'saints', 'neons-84', 'chrome']], ['Le tour du monde', ['bombay', 'savane', 'danse-hongroise', 'kalinka', 'boule-a-facettes']],
  ['Le club', ['sous-sol', 'zenith', 'paillettes', 'mission', 'minuit-808']], ['Le grand théâtre', ['destin', 'lac-des-cygnes', 'printemps', 'petite-nuit', 'antre-du-roi']],
  ['Le Far West', ['duel', 'cotton', 'entertainer', 'blouson-rouge', 'drunken-sailor']], ['Le festival', ['seoul-express', 'korobeiniki', 'ibiza', 'joie', 'cancan']],
  ['Le stade', ['larsen', 'cuivres-chauds', 'pixel-rush', 'marche-turque', 'pavillon-noir']], ['La légende', ['canon', 'guillaume-tell', 'toccata', 'vertige', 'orage-ete']],
].map(([nom, morceaux], i) => ({ i, nom, morceaux, requis: i * 6 }));
export const totalEtoiles = () => ETAPES.reduce((s, e) => s + e.morceaux.reduce((t, m) => t + etoiles(m), 0), 0);
export const etoilesEtape = e => e.morceaux.reduce((t, m) => t + etoiles(m), 0);
export const COFFRE = { etoiles: 10, gain: 200 };
export function ouvrirCoffre(e) {
  if (S.coffres.includes(e.i) || etoilesEtape(e) < COFFRE.etoiles) return 0;
  S.coffres.push(e.i); if (S.coffres.length === ETAPES.length) posseder('basket:legende'); gagner(COFFRE.gain); return COFFRE.gain;
}

// ---------- boutique ----------
export const possede = o => o.prix === 0 || S.objets.includes(cle(o));
const posseder = c => { if (!S.objets.includes(c)) S.objets.push(c); sauver(); };
export function acheter(o) { if (possede(o) || o.prix === null || S.eclairs < o.prix) return false; S.eclairs -= o.prix; posseder(cle(o)); return true; }
export function equiper(o) { if (!possede(o)) return; S.equipe[o.type] = o.id; sauver(); }
export const equipe = o => S.equipe[o.type] === o.id;
export const tenue = (essai = {}) => Object.fromEntries(['basket', 'note', 'effet'].map(t => [t, TOUS.find(o => o.type === t && o.id === (essai[t] || S.equipe[t])) || TOUS.find(o => o.type === t && o.prix === 0)]));
export const PRIX_SANS_PUB = 1500;
export function acheterSansPub() { if (S.sansPub || S.eclairs < PRIX_SANS_PUB) return false; S.eclairs -= PRIX_SANS_PUB; S.sansPub = true; sauver(); return true; }

// ---------- missions du jour ----------
const MISSIONS = [
  [[['parties', 2, 'Termine 2 morceaux'], ['perfect', 120, 'Réussis 120 Perfect'], ['tenues', 10, 'Tiens 10 notes longues'], ['combo', 30, 'Atteins un combo de 30']], 40],
  [[['parties', 4, 'Termine 4 morceaux'], ['perfect', 350, 'Réussis 350 Perfect'], ['tenues', 25, 'Tiens 25 notes longues'], ['combo', 80, 'Atteins un combo de 80'], ['varies', 3, 'Joue 3 morceaux différents']], 60],
  [[['rangA', 2, 'Obtiens 2 rangs A ou mieux'], ['combo', 150, 'Atteins un combo de 150'], ['difficile', 1, 'Termine un morceau en difficile'], ['records', 2, 'Bats 2 records'], ['defi', 1, 'Réussis le défi du jour']], 90],
];
export function jour() {
  const d = dateCle(); if (S.jour?.date === d) return S.jour;
  S.jour = { date: d, c: {}, varies: [], pris: [], cadeau: false, pubs: 0 };
  if (S.serie && !S.defis.includes(d) && !S.defis.includes(jourRelatif(-1))) S.serie = 0;
  sauver(); return S.jour;
}
export function missions() {
  const j = jour(), h = hasard('missions' + j.date), vues = new Set();
  return MISSIONS.map(([l, gain], i) => { const libres = l.filter(m => !vues.has(m[0])), [c, but, texte] = libres[Math.floor(h() * libres.length)]; vues.add(c); const n = Math.min(but, j.c[c] || 0); return { i, texte, but, n, gain, finie: n >= but, prise: j.pris.includes(i) }; });
}
export function prendreMission(i) { const m = missions()[i]; if (!m.finie || m.prise) return 0; S.jour.pris.push(i); gagner(m.gain); return m.gain; }
export function prendreCadeau() { const j = jour(); if (j.cadeau) return 0; j.cadeau = true; const n = 25 + Math.min(S.serie, 7) * 5; gagner(n); return n; }
export const PUBS_JOUR = 3, GAIN_PUB = 60;
export function gainPub() { const j = jour(); if (j.pubs >= PUBS_JOUR) return 0; j.pubs++; gagner(GAIN_PUB); return GAIN_PUB; }

// ---------- défi du jour ----------
export const MODIFS = {
  turbo: { nom: 'Turbo', texte: 'La musique joue 15 % plus vite.', vitesse: 1.15 }, miroir: { nom: 'Miroir', texte: 'La gauche et la droite sont inversées.', miroir: true },
  fantome: { nom: 'Notes fantômes', texte: 'Les notes disparaissent juste avant l’arrivée.', fantome: true }, fragile: { nom: 'Fragile', texte: 'Quinze notes ratées et c’est fini.', vies: 15 },
  fusee: { nom: 'Fusée', texte: 'Les notes arrivent deux fois plus vite, au même rythme.', defile: 1.9 },
};
export function defiDu(date, catalogue) {
  const h = hasard('defi' + date), m = catalogue[Math.floor(h() * catalogue.length)], cles = Object.keys(MODIFS), modif = cles[Math.floor(h() * cles.length)], wk = [0, 6].includes(new Date(date + 'T12:00').getDay());
  const o = modif === 'fragile' ? { type: 'finir', texte: 'Va jusqu’au bout du morceau' } : [{ type: 'precision', val: wk ? 82 : 75, texte: `Termine avec ${wk ? 82 : 75} % de précision` }, { type: 'combo', val: wk ? 90 : 60, texte: `Atteins un combo de ${wk ? 90 : 60}` }, { type: 'ratees', val: wk ? 12 : 20, texte: `Rate au maximum ${wk ? 12 : 20} notes` }][Math.floor(h() * 3)];
  return { date, id: m.id, niveau: !wk && ETAPES.findIndex(e => e.morceaux.includes(m.id)) >= 6 ? 'facile' : 'normal', modif, objectif: o };
}
export const defiReussi = (o, r) => !r.perdu && (o.type === 'finir' || o.type === 'precision' && r.precision >= o.val || o.type === 'combo' && r.max >= o.val || o.type === 'ratees' && r.juges[3] <= o.val);
export const gainDefi = (serie = S.serie) => 120 + 30 * Math.min(6, serie);
function validerDefi() {
  const d = jour().date; if (S.defis.includes(d)) return 0;
  const g = gainDefi(); S.serie = S.defis.includes(jourRelatif(-1)) ? S.serie + 1 : 1; S.meilleureSerie = Math.max(S.meilleureSerie, S.serie); S.defis = [...S.defis, d].slice(-60); S.stats.defis++; gagner(g); return g;
}

// ---------- trophées ----------
const T = (id, nom, texte, gain, test, but, val) => ({ id, nom, texte, gain, test, but, val });
const cpt = (id, nom, texte, gain, but, val) => T(id, nom, texte, gain, () => val() >= but, but, val);
export const TROPHEES = [
  cpt('premier', 'Premier pas', 'Termine un morceau', 30, 1, () => S.stats.parties), cpt('dix', 'Échauffé', 'Termine 10 morceaux', 80, 10, () => S.stats.parties), cpt('cent', 'Infatigable', 'Termine 100 morceaux', 400, 100, () => S.stats.parties),
  cpt('combo100', 'Électrique', 'Combo de 100', 80, 100, () => S.stats.combo), cpt('combo250', 'Haute tension', 'Combo de 250', 250, 250, () => S.stats.combo), cpt('full', 'Sans accroc', 'Termine un morceau sans rater une note', 200, 1, () => S.stats.fullcombo),
  cpt('splus', 'La perfection', 'Obtiens un rang S+', 300, 1, () => S.stats.sPlus), cpt('perf', 'Métronome', '5 000 Perfect au total', 300, 5000, () => S.stats.perfect), cpt('curieux', 'Curieux', 'Joue 10 morceaux différents', 100, 10, () => S.stats.morceaux.length),
  cpt('collection', 'Tour de piste', 'Joue les 50 morceaux', 600, 50, () => S.stats.morceaux.length), cpt('defi1', 'Relevé !', 'Réussis un défi du jour', 60, 1, () => S.stats.defis), cpt('serie7', 'Semaine parfaite', 'Réussis 7 défis d’affilée', 350, 7, () => S.meilleureSerie),
  cpt('etoiles30', 'En tournée', 'Gagne 30 étoiles', 150, 30, totalEtoiles), cpt('etoiles150', 'Tête d’affiche', 'Gagne les 150 étoiles', 1500, 150, totalEtoiles), cpt('style', 'Sapé', 'Possède 5 paires de baskets', 150, 5, () => 1 + S.objets.filter(o => o.startsWith('basket:')).length), cpt('niveau10', 'Groover', 'Atteins le niveau 10', 200, 10, () => niveauJoueur().n),
];
export function verifierTrophees() { const neufs = TROPHEES.filter(t => !S.trophees.includes(t.id) && t.test()); for (const t of neufs) { S.trophees.push(t.id); gagner(t.gain); } return neufs; }

// ---------- fin de partie ----------
const GAINS = { D: 8, C: 15, B: 25, A: 35, S: 45, 'S+': 60 }, POIDS = { facile: .7, normal: 1, difficile: 1.4 };
/** r : { id, niveau, rang, precision, max, juges, tenues, record, perdu, mode, defi, duree } ; renvoie ce qui a été gagné. */
export function finPartie(r) {
  const j = jour(), st = S.stats, c = j.c, plus = (k, n) => { c[k] = (c[k] || 0) + n; }, avant = niveauJoueur().n;
  const nouveau = !st.morceaux.includes(r.id) && !r.perdu;
  st.notes += r.juges[0] + r.juges[1] + r.juges[2]; st.perfect += r.juges[0]; st.tenues += r.tenues; st.combo = Math.max(st.combo, r.max); st.temps += r.duree;
  plus('perfect', r.juges[0]); plus('tenues', r.tenues); c.combo = Math.max(c.combo || 0, r.max);
  if (!r.perdu) {
    st.parties++; plus('parties', 1); if (nouveau) st.morceaux.push(r.id); if (!j.varies.includes(r.id)) { j.varies.push(r.id); plus('varies', 1); }
    if (!r.juges[3]) st.fullcombo++; if (r.rang === 'S+') st.sPlus++; if (RANGS.indexOf(r.rang) >= 3) plus('rangA', 1); if (r.niveau === 'difficile') plus('difficile', 1); if (r.record) plus('records', 1);
  }
  const eclairs = r.perdu ? 5 : Math.round(GAINS[r.rang] * POIDS[r.niveau]) + (nouveau ? 20 : 0), xp = Math.round((r.precision + r.max / 5) * POIDS[r.niveau] * (r.perdu ? .4 : 1));
  gagner(eclairs); S.xp += xp;
  let defi = 0; if (r.mode === 'defi' && defiReussi(r.defi.objectif, r) && r.defi.date === j.date) { defi = validerDefi(); if (defi) plus('defi', 1); }
  const apres = niveauJoueur().n, montee = apres - avant; if (montee > 0) gagner(100 * montee);
  sauver(); return { eclairs, xp, nouveau, defi, niveau: montee > 0 ? apres : 0, trophees: verifierTrophees() };
}
export const alertes = () => { const j = jour(); return { defis: !S.defis.includes(j.date) || missions().some(m => m.finie && !m.prise), boutique: !j.cadeau, tournee: ETAPES.some(e => !S.coffres.includes(e.i) && etoilesEtape(e) >= COFFRE.etoiles) }; };

// ---------- copie de sauvegarde ----------
const CLES = ['progres', 'records', 'reglages', 'niveau', 'morceau'];
export const exporter = () => JSON.stringify({ jeu: 'tap-your-feet', version: 1, date: dateCle(), donnees: Object.fromEntries(CLES.map(k => [k, memoire.lire(k, null)])) });
export function importer(texte) {
  const d = JSON.parse(texte); if (d.jeu !== 'tap-your-feet' || typeof d.donnees?.progres?.eclairs !== 'number' || typeof d.donnees.records !== 'object') throw new Error('fichier inconnu');
  for (const k of CLES) if (d.donnees[k] != null) memoire.ecrire(k, d.donnees[k]);
}
export function toutEffacer() { for (const k of CLES) try { localStorage.removeItem('tyf-' + k); } catch { /* rien à effacer */ } }
