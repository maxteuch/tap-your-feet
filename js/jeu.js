// Règles du jeu, écrans et réglages.
import * as Son from './son.js';
import * as Monde from './monde.js';
import * as P from './progres.js';
import * as Pages from './pages.js';
import * as Pubs from './pubs.js';

const $ = s => document.querySelector(s), corps = document.body;
const COULEURS = { rose: '#ff3a72', turquoise: '#08a3a6', orange: '#ff7a1f', violet: '#5b35b5' };
const FENETRES = { facile: [.075, .13, .19], normal: [.055, .1, .15], difficile: [.045, .085, .125] };   // tolérance en secondes
const JUGES = [['Perfect!', 300, 1], ['Great!', 200, .8], ['Nice!', 100, .5]];
const PALIERS = { 10: 'Nice groove!', 25: 'On fire!', 50: 'Unstoppable!', 100: 'Electric!', 150: 'High voltage!', 200: 'Superstar!', 300: 'Legendary!' };

const { memoire, records } = P;
let niveau = memoire.lire('niveau', 'normal'), reglages = { sons: true, decalage: 0, defile: 1, ...memoire.lire('reglages', {}) };
if (!FENETRES[niveau]) niveau = 'normal';
let pilote = new URLSearchParams(location.search).has('auto');   // jamais mémorisé : au prochain lancement, c'est le joueur qui joue

/** Partie en cours : { mode: libre|tournee|defi|tuto, id, niveau, modif, defi, retour } */
let ctx = null, regles = {}, detour = null, retourReglages = 'menu';
let catalogue = [], morceau = null, partition = null, charge = null, ecran = 'menu', notes = [], partie = null, position = 0, enCompte = false;
const PLEINS = ['catalogue', 'tournee', 'defis', 'profil'];   // écrans opaques : inutile de dessiner la 3D derrière
const ecranVers = e => { if (ecran === 'boutique' && e !== 'boutique') Pages.quitterBoutique(); ecran = e; corps.dataset.ecran = e; Monde.modeMenu(!['jeu', 'pause', 'resultat'].includes(e), e === 'boutique' ? { danse: false, vue: 2.35 } : {});
  for (const b of document.querySelectorAll('#onglets button')) b.setAttribute('aria-current', b.dataset.page === e ? 'page' : 'false'); if (e !== 'jeu') Pages.afficher(e); };

// ---------- chargement ----------
const telecharger = async m => {                  // partition + audio du morceau choisi
  const [a, b] = await Promise.all(['partition.json', 'audio.mp3'].map(f => fetch(`musiques/${m.id}/${f}`)));
  if (!a.ok || !b.ok) throw new Error('téléchargement'); return [await a.json(), await b.arrayBuffer()];
};
const chargement = (async () => {
  const r = await fetch('musiques/liste.json'); if (!r.ok) throw new Error('liste'); catalogue = await r.json();
  prendre(Math.max(0, catalogue.findIndex(m => m.id === memoire.lire('morceau', ''))));
})(); chargement.catch(() => {});
function choisir(id) { const i = catalogue.findIndex(m => m.id === id); if (i >= 0 && catalogue[i] !== morceau) prendre(i); }
function prendre(i) { morceau = catalogue[i]; charge = telecharger(morceau); charge.catch(() => {}); Monde.changerDecor(morceau.id); majMenu(); }

// ---------- catalogue ----------
const FAMILLES = { tous: 'Tous', electro: 'Électro', classique: 'Classique', pop: 'Pop', rock: 'Rock et folk', monde: 'Monde', cinema: 'Cinéma' };
let filtre = 'tous', ecoute = null;               // ecoute : { id, avance } pendant un extrait
const duree = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const meilleur = P.meilleurRang;
function ouvrirCatalogue() {
  if (!morceau) return;
  $('#filtres').innerHTML = Object.entries(FAMILLES).map(([k, v]) => `<button data-f="${k}" aria-pressed="${k === filtre}">${v}</button>`).join('');
  $('#grille').innerHTML = catalogue.map(m => { const r = meilleur(m.id); return `<article class="carte${m === morceau ? ' actif' : ''}" data-id="${m.id}">
    <div class="image"><button class="choix" aria-label="Choisir ${m.titre}"><img src="musiques/${m.id}/pochette.webp" alt="" loading="lazy" width="360" height="270"></button>${r ? `<span class="badge" aria-label="Meilleur rang ${r}">${r}</span>` : ''}
    <button class="ecoute" aria-label="Écouter un extrait de ${m.titre}"><svg class="anneau" viewBox="0 0 48 48"><circle cx="24" cy="24" r="21"/></svg><svg class="lire" viewBox="0 0 24 24"><path d="M7 3.5v17L21 12z"/></svg><svg class="stop" viewBox="0 0 24 24"><path d="M5 5h14v14H5z"/></svg></button></div>
    <button class="choix" tabindex="-1"><strong>${m.titre}</strong><small>${m.style}</small><small>${duree(m.duree)}, ${m.bpm} BPM</small></button></article>`; }).join('');
  filtrer(); ecranVers('catalogue'); $('.carte.actif')?.scrollIntoView({ block: 'center' });
}
function filtrer() { for (const c of document.querySelectorAll('.carte')) c.hidden = filtre !== 'tous' && catalogue.find(m => m.id === c.dataset.id).famille !== filtre; for (const b of document.querySelectorAll('#filtres button')) b.setAttribute('aria-pressed', b.dataset.f === filtre); }
function finEcoute() { ecoute = null; for (const c of document.querySelectorAll('.joue,.attend')) { c.classList.remove('joue', 'attend'); c.querySelector('.anneau').style.strokeDashoffset = 132; } }
function couperEcoute() { Son.stopExtrait(); finEcoute(); }
async function ecouter(carte) {
  const id = carte.dataset.id, memeCarte = ecoute?.id === id; couperEcoute(); if (memeCarte) return;
  const moi = ecoute = { id }; carte.classList.add('attend');
  try { const avance = await Son.jouerExtrait(`musiques/${id}/extrait.mp3`, finEcoute); if (ecoute !== moi || !avance) return; moi.avance = avance; moi.anneau = carte.querySelector('.anneau'); carte.classList.remove('attend'); carte.classList.add('joue'); }
  catch { if (ecoute === moi) finEcoute(); }
}
$('#grille').addEventListener('click', e => {
  const carte = e.target.closest('.carte'); if (!carte) return; if (e.target.closest('.ecoute')) return ecouter(carte);
  if (!e.target.closest('.choix')) return; couperEcoute(); const i = catalogue.findIndex(m => m.id === carte.dataset.id); if (catalogue[i] !== morceau) { prendre(i); memoire.ecrire('morceau', morceau.id); } ecranVers('menu');
});
$('#filtres').addEventListener('click', e => { const f = e.target.dataset.f; if (f) { filtre = f; filtrer(); $('#grille').scrollTop = 0; } });
$('#morceau').onclick = ouvrirCatalogue; $('#btn-fermer-cat').onclick = () => { couperEcoute(); ecranVers('menu'); };

function majMenu() {
  if (morceau) { $('#m-titre').textContent = morceau.titre; $('#m-style').textContent = morceau.style; $('#pochette').src = `musiques/${morceau.id}/pochette.webp`; }
  $('#astuce').hidden = !pilote;
  for (const b of document.querySelectorAll('#niveaux button')) b.setAttribute('aria-checked', b.dataset.n === niveau);
  const r = morceau && records[morceau.id + ':' + niveau]; $('#record').textContent = r ? `Record ${r.score.toLocaleString('fr-FR')} (${r.rang})` : 'Pas encore de record';
}

// ---------- déroulé d'une partie ----------
async function lancer(c) {                        // sans argument : recommence la partie en cours
  if (c) ctx = c; if (!ctx || corps.classList.contains('charge')) return; corps.classList.add('charge');
  try {
    await Son.demarrer(); await chargement; choisir(ctx.id); const m = morceau; if (!charge) charge = telecharger(m); const [part, son] = await charge;
    partition = ctx.mode === 'tuto' ? leconDe(part) : part; await Son.charger(m.id, son, part.repere, m.volume);
  } catch (e) { console.error(e); charge = null; corps.classList.remove('charge'); Pages.message('Morceau indisponible', navigator.onLine ? 'Le chargement a échoué. Réessaie dans un instant.' : 'Tu es hors ligne et ce morceau n’est pas encore téléchargé.'); ecranVers(ctx.retour); return; }
  corps.classList.remove('charge');
  regles = { vitesse: 1, defile: 1, vies: 0, ...P.MODIFS[ctx.modif] }; const auto = pilote && ctx.mode === 'libre';
  Monde.regler({ vitesse: regles.defile * reglages.defile, invisibles: regles.fantome });
  corps.classList.toggle('pilote', auto); corps.classList.toggle('lecon', ctx.mode === 'tuto');
  notes = partition.niveaux[ctx.niveau].map(([t, p, d]) => ({ t, p: regles.miroir ? 1 - p : p, d, etat: 0 }));
  notes.forEach((n, i) => { for (const v of [notes[i - 1], notes[i + 1]]) if (v && v.t === n.t) n.double = true; });
  partie = { score: 0, combo: 0, max: 0, juges: [0, 0, 0, 0], tenu: [null, null], tenues: 0, auto, iBan: 0, finBan: 0, poids: 0 };
  premiere = 0; majScore(); majVies(); $('#consigne').textContent = ''; $('#jugement').style.opacity = 0; $('#banniere').classList.remove('vu'); $('#tenue').classList.remove('vu');
  [0, 1].forEach(i => { Monde.poser(i, false); doigts[i].clear(); });
  navigator.wakeLock?.request('screen').catch(() => {});
  depart(-.3);
}
const majVies = () => { const v = $('#vies'); v.hidden = !regles.vies; if (regles.vies) v.textContent = `${Math.max(0, regles.vies - partie.juges[3])} erreurs permises`.replace(/^(0|1) erreurs permises/, '$1 erreur permise'); };

// ---------- tutoriel : quelques mesures du premier morceau, avec des notes choisies ----------
function leconDe(part) {
  const t = 60 / part.bpm, m = (mesure, temps) => +(part.repere + (mesure * 4 + temps) * t).toFixed(4), n = [];
  for (const b of [2, 3]) for (const q of [0, 2]) n.push([m(b, q), 0, 0]);
  for (const b of [5, 6]) for (const q of [0, 2]) n.push([m(b, q), 1, 0]);
  for (const b of [8, 9]) for (const q of [0, 2]) n.push([m(b, q), 0, 0], [m(b, q), 1, 0]);
  n.push([m(11, 0), 0, 3 * t], [m(12, 0), 1, 3 * t]); for (let q = 0; q < 8; q++) n.push([m(14, q), q % 2, 0]); n.push([m(16, 0), 0, 0], [m(16, 0), 1, 0]);
  const c = [[0, 'Bienvenue ! Regarde les pastilles arriver sur la route.'], [m(1, 0), 'Rose : tape à gauche quand elle entre dans l’anneau.'], [m(4, 0), 'Turquoise : tape à droite.'], [m(7, 0), 'Reliées par un trait : tape des deux côtés en même temps.'], [m(10, 0), 'Avec une traînée : appuie et garde le doigt posé jusqu’au bout.'], [m(13, 0), 'À toi de jouer, en alternant !']];
  return { ...part, fin: m(16, 1), bannieres: [[m(14, 0), 'Your turn!', 'rose']], consignes: c, niveaux: { facile: n } };
}
function depart(depuis) {                         // décompte 3-2-1 puis musique ; la route défile déjà
  ecranVers('jeu'); const pas = .55; enCompte = true;
  const p = Math.max(0, depuis), avance = p - depuis; Son.jouer(p, 3 * pas + avance / regles.vitesse, regles.vitesse);
  dernierCompte = 0; compteFin = p; pasCompte = pas * regles.vitesse;
}
let dernierCompte = 0, compteFin = 0, pasCompte = .55, premiere = 0;

function mettreEnPause() {
  if (ecran !== 'jeu') return;
  position = Math.max(-.3, Son.temps()); if (enCompte) position = Math.min(position, compteFin);
  Son.arreter(); relacherTout(); ecranVers('pause'); $('#compte').style.opacity = 0;
}
async function reprendre() { await Son.demarrer(); for (const n of partie.tenu) if (n) n.tenu = false; partie.tenu = [null, null]; depart(Math.max(0, position - .4)); }
function aller(page) { Monde.regler({}); majMenu(); ecranVers(page); }
function quitter() { Son.arreter(); partie = null; notes = []; corps.classList.remove('lecon'); aller(ctx?.retour || 'menu'); }
/** Après une partie : annonce éventuelle, puis la suite prévue (ou ce que l'annonce a proposé). */
async function ensuite(suite) { detour = null; await Pubs.interstitiel(); const f = detour || suite; detour = null; f(); }

// ---------- appuis ----------
const doigts = [new Set(), new Set()], decale = () => reglages.decalage / 1000 * regles.vitesse, fenetres = () => FENETRES[ctx.niveau].map(x => x * regles.vitesse);
function heure(e) { const n = performance.now(), t = e?.timeStamp; return t && n - t >= 0 && n - t < 150 ? t : n; }
function appuyer(i, id, ms, visee) {            // visee : note jouée par le pilote automatique
  doigts[i].add(id); Monde.poser(i, true); if (!partie) return;
  const t = visee ? visee.t : Son.temps(ms) - decale(), f = fenetres();
  let cible = visee || null;
  for (let k = premiere; !cible && k < notes.length; k++) { const n = notes[k]; if (n.t - t > f[2]) break; if (n.p === i && !n.etat && !n.rate && Math.abs(n.t - t) <= f[2]) { cible = n; break; } }
  if (reglages.sons) Son.pasFrappe(i, cible ? .5 : .16);
  if (!cible) return;
  const e = Math.abs(cible.t - t), j = e <= f[0] ? 0 : e <= f[1] ? 1 : 2;
  cible.etat = 1; partie.juges[j]++; partie.poids += JUGES[j][2]; partie.combo++; partie.max = Math.max(partie.max, partie.combo);
  partie.score += JUGES[j][1] * multiplicateur();
  if (cible.d) { cible.tenu = true; cible.points = 0; partie.tenu[i] = cible; }
  Monde.eclat(i, j ? 1 : 2); juger(JUGES[j][0], cible.double ? '#ffcb3d' : i ? '#4fe6e2' : '#ff86ab');
  const palier = PALIERS[partie.combo]; if (palier && !partie.tenu[0] && !partie.tenu[1]) banniere(palier, 'orange', 1.3);
  majScore(true);
}
function relacher(i, id) {
  doigts[i].delete(id); if (doigts[i].size) return; Monde.poser(i, false);
  const n = partie?.tenu[i]; if (!n) return; const t = Son.temps() - decale();
  if (n.t + n.d - t > .22) { n.tenu = false; partie.tenu[i] = null; casser('Too soon!'); } else finTenue(i);
}
function finTenue(i) { const n = partie.tenu[i]; partie.tenues++; n.tenu = false; partie.tenu[i] = null; partie.score += 200 * multiplicateur(); Monde.eclat(i, 2); juger('Perfect!', i ? '#4fe6e2' : '#ff86ab'); majScore(); }
function relacherTout() { [0, 1].forEach(i => { doigts[i].clear(); Monde.poser(i, false); }); }
const multiplicateur = () => Math.min(4, 1 + Math.floor(partie.combo / 15));
function casser(mot) { partie.combo = 0; juger(mot, '#d9cdf8'); majScore(); }

const toile = $('#scene');
toile.addEventListener('pointerdown', e => { if (ecran !== 'jeu') return; e.preventDefault(); if (partie.auto) return; const i = e.clientX < innerWidth / 2 ? 0 : 1; appuyer(i, e.pointerId, heure(e)); });
const lacher = e => { for (const i of [0, 1]) if (doigts[i].has(e.pointerId)) relacher(i, e.pointerId); };
addEventListener('pointerup', lacher); addEventListener('pointercancel', lacher);
for (const n of ['touchstart', 'touchmove']) toile.addEventListener(n, e => e.preventDefault(), { passive: false });
for (const n of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(n, e => e.preventDefault());
const TOUCHES = { ArrowLeft: 0, KeyF: 0, ArrowRight: 1, KeyJ: 1 };
addEventListener('keydown', e => { if (e.code === 'Escape') return mettreEnPause(); const i = TOUCHES[e.code]; if (i === undefined || e.repeat || ecran !== 'jeu' || partie.auto) return; e.preventDefault(); appuyer(i, e.code, heure(e)); });
addEventListener('keyup', e => { const i = TOUCHES[e.code]; if (i !== undefined && doigts[i].has(e.code)) relacher(i, e.code); });

// ---------- affichage ----------
const jug = $('#jugement'), ban = $('#banniere'), comboB = $('#combo b');
const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
function pop(el, a, b, ms) { el.getAnimations().forEach(x => x.cancel()); return el.animate(calme ? a.map(({ transform, ...r }) => r) : a, { duration: ms, easing: b, fill: 'forwards' }); }
function juger(mot, c) { jug.textContent = mot; jug.style.color = c; pop(jug, [{ opacity: 1, transform: 'scale(.6) rotate(-4deg)' }, { opacity: 1, transform: 'scale(1.12) rotate(-3deg)', offset: .18 }, { opacity: 1, transform: 'scale(1) rotate(-3deg)', offset: .65 }, { opacity: 0, transform: 'scale(1) rotate(-3deg)' }], 'ease-out', 620); }
function majScore(rebond) {
  $('#score b').textContent = partie.score.toLocaleString('fr-FR'); const m = multiplicateur(); $('#multi').textContent = m > 1 ? '×' + m : '';
  comboB.textContent = partie.combo; $('#combo').classList.toggle('vide', partie.combo < 2);
  if (rebond) pop(comboB, [{ transform: 'scale(1.2)' }, { transform: 'scale(1)' }], 'ease-out', 160);
}
function banniere(texte, couleur, duree) { ban.firstElementChild.textContent = texte; ban.style.setProperty('--fond', COULEURS[couleur]); ban.classList.add('vu'); partie.finBan = Son.temps() + duree; }

function boucleJeu(t) {
  const f = fenetres(), tj = t - decale();
  if (enCompte) {
    const reste = Math.ceil((compteFin - t) / pasCompte), c = $('#compte');
    if (reste !== dernierCompte) { dernierCompte = reste; if (reste > 0 && reste <= 3) { c.textContent = reste; pop(c, [{ opacity: 0, transform: 'scale(1.7)' }, { opacity: 1, transform: 'scale(1)', offset: .3 }, { opacity: 1, offset: .8 }, { opacity: 0, transform: 'scale(.8)' }], 'ease-out', 550); } }
    if (t >= compteFin) enCompte = false;
  }
  if (partie.auto) for (const n of notes) { if (!n.etat && !n.rate && tj >= n.t - .008) appuyer(n.p, 'auto', 0, n); if (n.etat && !n.fini && tj > n.t + Math.max(.1, n.d + .02)) { n.fini = true; relacher(n.p, 'auto'); } }
  while (premiere < notes.length && notes[premiere].t + notes[premiere].d < tj - 1) premiere++;
  for (let k = premiere; k < notes.length && notes[k].t < tj; k++) { const n = notes[k]; if (!n.etat && !n.rate && tj - n.t > f[2]) { n.rate = true; partie.juges[3]++; casser('Miss!'); majVies(); if (regles.vies && partie.juges[3] >= regles.vies) return terminer(true); } }
  const jauge = $('#tenue'); let tenue = null;
  for (const i of [0, 1]) { const n = partie.tenu[i]; if (!n) continue; tenue = n;
    const u = Math.floor((tj - n.t) / (15 / partition.bpm)); if (u > n.points) { partie.score += 25 * (u - n.points) * multiplicateur(); n.points = u; Monde.semer(i, 2); majScore(); }
    if (tj >= n.t + n.d) finTenue(i); }
  jauge.classList.toggle('vu', !!tenue); if (tenue) { jauge.style.setProperty('--fond', COULEURS[tenue.p ? 'turquoise' : 'rose']); jauge.firstElementChild.style.transform = `scaleX(${Math.min(1, Math.max(0, (tj - tenue.t) / tenue.d))})`; }
  if (partition.consignes) { const c = partition.consignes.findLast ? partition.consignes.findLast(x => t >= x[0]) : partition.consignes.filter(x => t >= x[0]).pop(); if (c && $('#consigne').textContent !== c[1]) $('#consigne').textContent = c[1]; }
  const b = partition.bannieres[partie.iBan]; if (b && t >= b[0]) { partie.iBan++; banniere(b[1], b[2], 2.4); }
  if (partie.finBan && t > partie.finBan) { partie.finBan = 0; ban.classList.remove('vu'); }
  $('#progression i').style.transform = `scaleX(${Math.min(1, Math.max(0, t / partition.fin))})`;
  if (t > partition.fin + 2.4) terminer();
}
function terminer(perdu = false) {
  if (perdu || ctx.mode === 'tuto') Son.fondre(); else Son.arreter(); relacherTout(); const p = partie, total = notes.length, precision = p.poids / total * 100; notes = []; partie = null;
  if (ctx.mode === 'tuto') { corps.classList.remove('lecon'); if (!P.S.tuto) { P.S.tuto = true; P.gagner(100); Son.fanfare(); Pages.message('+100 éclairs', 'Leçon terminée. Choisis ton premier morceau.', Pages.ECLAIR); } return aller('menu'); }
  const rang = !p.juges[3] && precision >= 97 ? 'S+' : precision >= 93 ? 'S' : precision >= 84 ? 'A' : precision >= 70 ? 'B' : precision >= 50 ? 'C' : 'D';
  const cle = ctx.id + ':' + ctx.niveau, compte = !p.auto && !perdu && ctx.mode !== 'defi', record = compte && p.score > (records[cle]?.score || 0), avantE = P.etoiles(ctx.id);
  if (record || compte && P.RANGS.indexOf(rang) > P.RANGS.indexOf(records[cle]?.rang)) { const a = records[cle]; records[cle] = { score: Math.max(p.score, a?.score || 0), rang: !a || P.RANGS.indexOf(rang) > P.RANGS.indexOf(a.rang) ? rang : a.rang }; memoire.ecrire('records', records); }
  const r = { ...ctx, rang, precision, max: p.max, juges: p.juges, tenues: p.tenues, record, perdu, duree: partition.fin }, gain = p.auto ? null : P.finPartie(r), nE = P.etoiles(ctx.id); if (!p.auto) Pubs.partieFinie();
  $('#rang').textContent = perdu ? '' : rang; $('#rang').hidden = perdu; $('#r-etoiles').innerHTML = perdu || p.auto ? '' : Pages.troisEtoiles(P.etoilesRang(rang));
  $('#r-titre').textContent = p.auto ? 'Pilote automatique' : perdu ? 'Trop de notes ratées' : gain.defi ? 'Défi réussi !' : ctx.mode === 'defi' && !P.defiReussi(ctx.defi.objectif, r) ? 'Objectif manqué' : !p.juges[3] ? 'Full combo!' : record ? 'Nouveau record !' : precision >= 70 ? 'Bien joué !' : 'Encore un essai ?';
  $('#r-morceau').textContent = `${morceau.titre}, ${{ facile: 'facile', normal: 'normal', difficile: 'difficile' }[ctx.niveau]}${ctx.modif ? ', ' + P.MODIFS[ctx.modif].nom.toLowerCase() : ''}`;
  $('#r-score').textContent = p.score.toLocaleString('fr-FR');
  $('#r-detail').innerHTML = [['Précision', precision.toFixed(1).replace('.', ',') + ' %'], ['Combo max', p.max], ['Ratées', p.juges[3]], ['Perfect', p.juges[0]], ['Great', p.juges[1]], ['Nice', p.juges[2]]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('#r-note').hidden = !p.auto; $('#r-gains').hidden = p.auto; $('#btn-partager').hidden = p.auto || perdu;
  if (gain) {
    const total = gain.eclairs + gain.defi; $('#r-eclairs').innerHTML = `${Pages.ECLAIR}+${total}`; $('#r-xp').textContent = `+${gain.xp} XP`;
    const d = $('#btn-doubler'); d.hidden = perdu || !Pubs.disponible(); d.disabled = false; d.textContent = 'Doubler (annonce)'; d.onclick = async () => { d.disabled = true; if (await Pubs.recompense('doubler')) { P.gagner(gain.eclairs); Son.fanfare(); $('#r-eclairs').innerHTML = `${Pages.ECLAIR}+${total + gain.eclairs}`; d.textContent = 'Doublé !'; Pages.entete(); } else d.disabled = false; };
    if (gain.niveau) Pages.message(`Niveau ${gain.niveau} !`, `${P.titre(gain.niveau)}. +100 éclairs`, Pages.ECLAIR); if (nE > avantE && ctx.mode === 'tournee') Pages.message(`+${nE - avantE} étoile${nE - avantE > 1 ? 's' : ''}`, 'Pour ta tournée', Pages.ETOILE(true)); Pages.trophees(gain.trophees);
    if (gain.defi || gain.niveau || gain.trophees.length) Son.fanfare();
  }
  resume = `${rang} sur « ${morceau.titre} » dans Tap Your Feet : ${p.score.toLocaleString('fr-FR')} points, combo de ${p.max}. Tu fais mieux ?`;
  ecranVers('resultat');
}
let resume = '';
$('#btn-partager').onclick = async () => {
  const url = location.origin + location.pathname;
  try { if (navigator.share) await navigator.share({ text: resume, url }); else { await navigator.clipboard.writeText(`${resume} ${url}`); Pages.message('Copié', 'Colle ton score où tu veux.'); } } catch { /* partage annulé */ }
};

// ---------- boutons ----------
const jouerLibre = () => { if (morceau) lancer({ mode: 'libre', id: morceau.id, niveau, retour: 'menu' }); }, lecon = () => lancer({ mode: 'tuto', id: 'courant-alternatif', niveau: 'facile', retour: 'menu' });
$('#btn-jouer').onclick = jouerLibre; $('#btn-recommencer').onclick = () => lancer(); $('#btn-rejouer').onclick = () => ensuite(() => lancer());
$('#btn-pause').onclick = mettreEnPause; $('#btn-reprendre').onclick = reprendre; $('#btn-quitter').onclick = quitter; $('#btn-menu').onclick = () => ensuite(quitter);
$('#opt-pilote').checked = pilote; $('#opt-pilote').onchange = e => { pilote = e.target.checked; majMenu(); };
$('#niveaux').onclick = e => { const n = e.target.dataset.n; if (n) { niveau = n; memoire.ecrire('niveau', n); majMenu(); } };
const majReglages = () => { $('#opt-sons').checked = reglages.sons; $('#dec').textContent = `${reglages.decalage} ms`; for (const b of document.querySelectorAll('#defile button')) b.setAttribute('aria-checked', +b.dataset.v === reglages.defile); memoire.ecrire('reglages', reglages); };
$('#btn-reglages').onclick = () => ouvrirReglages('menu');
$('#defile').onclick = e => { const v = +e.target.dataset.v; if (v) { reglages.defile = v; majReglages(); } };
function ouvrirReglages(retour) { retourReglages = retour; majReglages(); $('#installer').hidden = !!(navigator.standalone || matchMedia('(display-mode: standalone)').matches) || !/iPhone|iPad/.test(navigator.userAgent); ecranVers('reglages'); }
$('#btn-fermer').onclick = () => ecranVers(retourReglages);
$('#btn-lecon').onclick = lecon;
$('#opt-sons').onchange = e => { reglages.sons = e.target.checked; majReglages(); };
const bouger = d => { reglages.decalage = Math.max(-300, Math.min(500, reglages.decalage + d)); majReglages(); };
$('#dec-moins').onclick = () => bouger(-5); $('#dec-plus').onclick = () => bouger(5);

// réglage automatique : écart médian entre les « toc » et les appuis
let cal = null;
const stopCal = () => { cal?.sons.forEach(o => { try { o.stop(); } catch { /* fini */ } }); cal = null; };
$('#btn-calibrer').onclick = async () => { await Son.demarrer(); const t = Son.maintenant() + .8; cal = { t, ecarts: [], sons: [] }; for (let i = 0; i < 40; i++) cal.sons.push(Son.toc(t + i * .6, i % 4 === 0)); $('#cal-zone b').textContent = '0 / 12'; ecranVers('calibrage'); };
$('#cal-annuler').onclick = () => { stopCal(); ecranVers('reglages'); };
$('#cal-zone').addEventListener('pointerdown', e => {
  if (!cal) return; e.preventDefault(); const x = Son.entendu(heure(e)) - cal.t, k = Math.round(x / .6); if (k < 0) return;
  cal.ecarts.push(x - k * .6); $('#cal-zone b').textContent = `${cal.ecarts.length} / 12`;
  if (cal.ecarts.length >= 12) { const l = cal.ecarts.slice(2).sort((a, b) => a - b); reglages.decalage = Math.round((l[4] + l[5]) / 2 * 200) * 5; stopCal(); majReglages(); ecranVers('reglages'); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden) { mettreEnPause(); if (ecoute) couperEcoute(); if (cal) { stopCal(); ecranVers('reglages'); } } });
addEventListener('resize', () => Monde.redimensionner());

// ---------- boucle d'affichage ----------
Monde.creer(toile);
let avant = performance.now(), lent = 0, images = 0, reduit = false; const vide = new Float32Array(8);
function tour(ms) {
  const dt = Math.min(.05, Math.max(0, (ms - avant) / 1000)); images++; if (images > 60) { lent = lent * .98 + (ms - avant) * .02; if (lent > 24 && !reduit) { reduit = true; Monde.qualite(1.4); } } avant = ms;
  let t = 0, tb = ms / 1000 * 1.9, niv = vide;
  if (ecran === 'jeu') { if (!Son.actif() && !enCompte) mettreEnPause(); t = Son.temps(); boucleJeu(t); niv = Son.analyser(); tb = Math.max(0, (t - partition.repere) * partition.bpm / 60); if (t < partition.repere) niv = attente(ms); }
  else { niv = attente(ms); if (ecran === 'pause') t = position; }
  if (ecoute?.avance) ecoute.anneau.style.strokeDashoffset = 132 * (1 - Math.min(1, ecoute.avance()));
  const vitrine = ecran === 'boutique' ? demo(ms) : null;
  if (!PLEINS.includes(ecran)) Monde.image(ecran === 'pause' ? 0 : dt, vitrine || notes, vitrine ? ms / 1000 : t - (ecran === 'jeu' ? decale() : 0), tb, niv, ecran === 'jeu' ? 1 : ecran === 'pause' ? 0 : .22);
  requestAnimationFrame(tour);
}
// vitrine de la boutique : le jeu tape seul pour montrer la tenue essayée
let demoK = 0; const demoNotes = [];
function demo(ms) {
  const pas = .62, k = Math.floor(ms / 1000 / pas); if (k !== demoK) { demoK = k; const i = k % 2; Monde.poser(i, true); Monde.eclat(i, 2); setTimeout(() => Monde.poser(i, false), 260); }
  demoNotes.length = 0; for (let j = 1; j < 6; j++) demoNotes.push({ t: (k + j) * pas, p: (k + j) % 2, d: 0, etat: 0 }); return demoNotes;
}
const dodo = new Float32Array(8);
function attente(ms) { for (let i = 0; i < 8; i++) dodo[i] = .45 + .35 * Math.sin(ms / 480 + i * 1.1) * Math.cos(ms / 900 + i); return dodo; }
if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});

// tout garder pour jouer hors ligne (chaque morceau joué est déjà conservé automatiquement)
$('#btn-tout').onclick = async () => {
  const b = $('#btn-tout'); b.disabled = true; let n = 0, rates = 0; await chargement.catch(() => {});
  for (const m of catalogue) {
    for (const f of ['partition.json', 'extrait.mp3', 'audio.mp3']) { const u = `musiques/${m.id}/${f}`; try { if (!await caches.match(u)) { const r = await fetch(u); if (!r.ok) throw 0; await r.arrayBuffer(); } } catch { rates++; } }
    b.textContent = `Téléchargement ${++n} / ${catalogue.length}`;
  }
  b.textContent = rates ? 'Reprendre le téléchargement' : 'Tous les morceaux sont téléchargés'; b.disabled = !rates;
};

// ---------- sauvegarde ----------
$('#btn-exporter').onclick = async () => {
  const f = new File([P.exporter()], `tap-your-feet-${P.dateCle()}.json`, { type: 'application/json' });
  try { if (navigator.canShare?.({ files: [f] })) { await navigator.share({ files: [f] }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
$('#fichier').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const t = await f.text(); JSON.parse(t); if (!confirm('Remplacer la progression de cet appareil par celle du fichier ?')) return; P.importer(t); location.reload(); } catch { Pages.message('Fichier refusé', 'Ce n’est pas une sauvegarde de Tap Your Feet.'); }
};
$('#btn-effacer').onclick = () => { if (confirm('Effacer ta progression, tes éclairs, tes achats et tes records ? C’est définitif.')) { P.toutEffacer(); location.reload(); } };
navigator.storage?.persist?.().catch(() => {});

// ---------- démarrage ----------
Pages.initialiser({ catalogue: () => catalogue, niveau: () => niveau, changerNiveau: n => { niveau = n; memoire.ecrire('niveau', n); majMenu(); }, choisir: id => { choisir(id); memoire.ecrire('morceau', id); }, lancer, porter: t => Monde.changerTenue(t), jingle: Son.fanfare, muet: Son.muet, detour: f => { detour = f; },
  aller: async (e, retour) => { if (e === 'reglages') return ouvrirReglages(retour); await chargement.catch(() => {}); if (catalogue.length) aller(e); } });
Monde.changerTenue(P.tenue());
const accueil = $('#bienvenue'); accueil.hidden = P.S.tuto;
$('#bv-lecon').onclick = () => { accueil.hidden = true; lecon(); }; $('#bv-passer').onclick = () => { accueil.hidden = true; P.S.tuto = true; P.sauver(); };
majMenu(); ecranVers('menu'); requestAnimationFrame(tour);
$('#niv-carte').onclick = () => aller('profil');
