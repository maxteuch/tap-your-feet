// Règles du jeu, écrans et réglages.
import * as Son from './son.js';
import * as Monde from './monde.js';

const $ = s => document.querySelector(s), corps = document.body;
const COULEURS = { rose: '#ff3a72', turquoise: '#08a3a6', orange: '#ff7a1f', violet: '#5b35b5' };
const FENETRES = { facile: [.075, .13, .19], normal: [.055, .1, .15], difficile: [.045, .085, .125] };   // tolérance en secondes
const JUGES = [['Perfect!', 300, 1], ['Great!', 200, .8], ['Nice!', 100, .5]];
const PALIERS = { 10: 'Nice groove!', 25: 'On fire!', 50: 'Unstoppable!', 100: 'Electric!', 150: 'High voltage!', 200: 'Superstar!', 300: 'Legendary!' };

// ---------- mémoire locale ----------
const memoire = { lire(c, d) { try { return JSON.parse(localStorage.getItem('tyf-' + c)) ?? d; } catch { return d; } }, ecrire(c, v) { try { localStorage.setItem('tyf-' + c, JSON.stringify(v)); } catch { /* navigation privée */ } } };
let niveau = memoire.lire('niveau', 'normal'), reglages = { sons: true, decalage: 0, ...memoire.lire('reglages', {}) }, records = memoire.lire('records', {});
if (!FENETRES[niveau]) niveau = 'normal';
let pilote = new URLSearchParams(location.search).has('auto');   // jamais mémorisé : au prochain lancement, c'est le joueur qui joue

let catalogue = [], morceau = null, partition = null, charge = null, ecran = 'menu', notes = [], partie = null, position = 0, enCompte = false;
const ecranVers = e => { ecran = e; corps.dataset.ecran = e; Monde.modeMenu(!['jeu', 'pause', 'resultat'].includes(e)); };

// ---------- chargement ----------
const telecharger = async m => {                  // partition + audio du morceau choisi
  const [a, b] = await Promise.all(['partition.json', 'audio.mp3'].map(f => fetch(`musiques/${m.id}/${f}`)));
  if (!a.ok || !b.ok) throw new Error('téléchargement'); return [await a.json(), await b.arrayBuffer()];
};
const chargement = (async () => {
  const r = await fetch('musiques/liste.json'); if (!r.ok) throw new Error('liste'); catalogue = await r.json();
  prendre(Math.max(0, catalogue.findIndex(m => m.id === memoire.lire('morceau', ''))));
})(); chargement.catch(() => {});
function prendre(i) { morceau = catalogue[i]; charge = telecharger(morceau); charge.catch(() => {}); Monde.changerDecor(morceau.id); majMenu(); }

// ---------- catalogue ----------
const FAMILLES = { tous: 'Tous', electro: 'Électro', classique: 'Classique', pop: 'Pop', rock: 'Rock et folk', monde: 'Monde', cinema: 'Cinéma' }, ORDRE = ['S+', 'S', 'A', 'B', 'C', 'D'];
let filtre = 'tous', ecoute = null;               // ecoute : { id, avance } pendant un extrait
const duree = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const meilleur = id => ORDRE.find(r => Object.keys(FENETRES).some(n => records[id + ':' + n]?.rang === r));
function ouvrirCatalogue() {
  if (!morceau || $('#btn-jouer').disabled) return;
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
  $('#astuce').textContent = pilote ? 'Le jeu joue tout seul. Le score ne sera pas enregistré.' : 'Tape à gauche et à droite de l’écran avec tes pouces.';
  for (const b of document.querySelectorAll('#niveaux button')) b.setAttribute('aria-checked', b.dataset.n === niveau);
  const r = morceau && records[morceau.id + ':' + niveau]; $('#record').textContent = r ? `Record ${r.score.toLocaleString('fr-FR')} (${r.rang})` : 'Pas encore de record';
}

// ---------- déroulé d'une partie ----------
async function lancer() {
  const b = $('#btn-jouer'); b.disabled = true; b.textContent = 'Chargement…';
  try { await Son.demarrer(); await chargement; const m = morceau; if (!charge) charge = telecharger(m); const [part, son] = await charge; partition = part; await Son.charger(m.id, son, partition.repere, m.volume); if (ecran === 'menu' && m !== morceau) throw new Error('morceau changé'); }
  catch (e) { console.error(e); charge = null; $('#astuce').textContent = 'Le morceau n’a pas pu être chargé. Vérifie ta connexion, puis recharge la page.'; b.disabled = false; b.textContent = 'Jouer'; return; }
  b.disabled = false; b.textContent = 'Jouer';
  const brut = partition.niveaux[niveau];
  corps.classList.toggle('pilote', pilote);
  notes = brut.map(([t, p, d]) => ({ t, p, d, etat: 0 }));
  notes.forEach((n, i) => { for (const v of [notes[i - 1], notes[i + 1]]) if (v && v.t === n.t) n.double = true; });
  partie = { score: 0, combo: 0, max: 0, juges: [0, 0, 0, 0], tenu: [null, null], auto: pilote, iBan: 0, finBan: 0, poids: 0 };
  premiere = 0; majScore(); $('#jugement').style.opacity = 0; $('#banniere').classList.remove('vu'); $('#tenue').classList.remove('vu');
  [0, 1].forEach(i => { Monde.poser(i, false); doigts[i].clear(); });
  navigator.wakeLock?.request('screen').catch(() => {});
  depart(-.3);
}
function depart(depuis) {                         // décompte 3-2-1 puis musique ; la route défile déjà
  ecranVers('jeu'); const pas = .55; enCompte = true;
  const p = Math.max(0, depuis), avance = p - depuis; Son.jouer(p, 3 * pas + avance);
  dernierCompte = 0; compteFin = p; pasCompte = pas;
}
let dernierCompte = 0, compteFin = 0, pasCompte = .55, premiere = 0;

function mettreEnPause() {
  if (ecran !== 'jeu') return;
  position = Math.max(-.3, Son.temps()); if (enCompte) position = Math.min(position, compteFin);
  Son.arreter(); relacherTout(); ecranVers('pause'); $('#compte').style.opacity = 0;
}
async function reprendre() { await Son.demarrer(); for (const n of partie.tenu) if (n) n.tenu = false; partie.tenu = [null, null]; depart(Math.max(0, position - .4)); }
function quitter() { Son.arreter(); partie = null; notes = []; majMenu(); ecranVers('menu'); }

// ---------- appuis ----------
const doigts = [new Set(), new Set()];
function heure(e) { const n = performance.now(), t = e?.timeStamp; return t && n - t >= 0 && n - t < 150 ? t : n; }
function appuyer(i, id, ms, visee) {            // visee : note jouée par le pilote automatique
  doigts[i].add(id); Monde.poser(i, true); if (!partie) return;
  const t = visee ? visee.t : Son.temps(ms) - reglages.decalage / 1000, f = FENETRES[niveau];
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
  const n = partie?.tenu[i]; if (!n) return; const t = Son.temps() - reglages.decalage / 1000;
  if (n.t + n.d - t > .22) { n.tenu = false; partie.tenu[i] = null; casser('Too soon!'); } else finTenue(i);
}
function finTenue(i) { const n = partie.tenu[i]; n.tenu = false; partie.tenu[i] = null; partie.score += 200 * multiplicateur(); Monde.eclat(i, 2); juger('Perfect!', i ? '#4fe6e2' : '#ff86ab'); majScore(); }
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
  const f = FENETRES[niveau], tj = t - reglages.decalage / 1000;
  if (enCompte) {
    const reste = Math.ceil((compteFin - t) / pasCompte), c = $('#compte');
    if (reste !== dernierCompte) { dernierCompte = reste; if (reste > 0 && reste <= 3) { c.textContent = reste; pop(c, [{ opacity: 0, transform: 'scale(1.7)' }, { opacity: 1, transform: 'scale(1)', offset: .3 }, { opacity: 1, offset: .8 }, { opacity: 0, transform: 'scale(.8)' }], 'ease-out', pasCompte * 1000); } }
    if (t >= compteFin) enCompte = false;
  }
  if (partie.auto) for (const n of notes) { if (!n.etat && !n.rate && tj >= n.t - .008) appuyer(n.p, 'auto', 0, n); if (n.etat && !n.fini && tj > n.t + Math.max(.1, n.d + .02)) { n.fini = true; relacher(n.p, 'auto'); } }
  while (premiere < notes.length && notes[premiere].t + notes[premiere].d < tj - 1) premiere++;
  for (let k = premiere; k < notes.length && notes[k].t < tj; k++) { const n = notes[k]; if (!n.etat && !n.rate && tj - n.t > f[2]) { n.rate = true; partie.juges[3]++; casser('Miss!'); } }
  const jauge = $('#tenue'); let tenue = null;
  for (const i of [0, 1]) { const n = partie.tenu[i]; if (!n) continue; tenue = n;
    const u = Math.floor((tj - n.t) / (15 / partition.bpm)); if (u > n.points) { partie.score += 25 * (u - n.points) * multiplicateur(); n.points = u; Monde.semer(i, 2); majScore(); }
    if (tj >= n.t + n.d) finTenue(i); }
  jauge.classList.toggle('vu', !!tenue); if (tenue) { jauge.style.setProperty('--fond', COULEURS[tenue.p ? 'turquoise' : 'rose']); jauge.firstElementChild.style.transform = `scaleX(${Math.min(1, Math.max(0, (tj - tenue.t) / tenue.d))})`; }
  const b = partition.bannieres[partie.iBan]; if (b && t >= b[0]) { partie.iBan++; banniere(b[1], b[2], 2.4); }
  if (partie.finBan && t > partie.finBan) { partie.finBan = 0; ban.classList.remove('vu'); }
  $('#progression i').style.transform = `scaleX(${Math.min(1, Math.max(0, t / partition.fin))})`;
  if (t > partition.fin + 2.4) terminer();
}
function terminer() {
  Son.arreter(); relacherTout(); const p = partie, total = notes.length, prec = p.poids / total * 100;
  const rang = !p.juges[3] && prec >= 97 ? 'S+' : prec >= 93 ? 'S' : prec >= 84 ? 'A' : prec >= 70 ? 'B' : prec >= 50 ? 'C' : 'D';
  const cle = morceau.id + ':' + niveau, record = !p.auto && p.score > (records[cle]?.score || 0); if (record) { records[cle] = { score: p.score, rang }; memoire.ecrire('records', records); }
  $('#rang').textContent = rang; $('#r-titre').textContent = p.auto ? 'Pilote automatique' : p.juges[3] === 0 ? 'Full combo!' : record ? 'Nouveau record !' : prec >= 70 ? 'Bien joué !' : 'Encore un essai ?';
  $('#r-score').textContent = p.score.toLocaleString('fr-FR');
  $('#r-detail').innerHTML = [['Précision', prec.toFixed(1).replace('.', ',') + ' %'], ['Combo max', p.max], ['Ratées', p.juges[3]], ['Perfect', p.juges[0]], ['Great', p.juges[1]], ['Nice', p.juges[2]]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('#r-note').hidden = !p.auto;
  notes = []; partie = null; ecranVers('resultat');
}

// ---------- boutons ----------
$('#btn-jouer').onclick = $('#btn-rejouer').onclick = $('#btn-recommencer').onclick = lancer;
$('#btn-pause').onclick = mettreEnPause; $('#btn-reprendre').onclick = reprendre; $('#btn-quitter').onclick = $('#btn-menu').onclick = quitter;
$('#opt-pilote').checked = pilote; $('#opt-pilote').onchange = e => { pilote = e.target.checked; majMenu(); };
$('#niveaux').onclick = e => { const n = e.target.dataset.n; if (n) { niveau = n; memoire.ecrire('niveau', n); majMenu(); } };
const majReglages = () => { $('#opt-sons').checked = reglages.sons; $('#dec').textContent = `${reglages.decalage} ms`; memoire.ecrire('reglages', reglages); };
$('#btn-reglages').onclick = () => { majReglages(); $('#installer').hidden = !!(navigator.standalone || matchMedia('(display-mode: standalone)').matches) || !/iPhone|iPad/.test(navigator.userAgent); ecranVers('reglages'); };
$('#btn-fermer').onclick = () => ecranVers('menu');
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
Monde.creer(toile); majMenu(); ecranVers('menu');
let avant = performance.now(), lent = 0, images = 0, reduit = false; const vide = new Float32Array(8);
function tour(ms) {
  const dt = Math.min(.05, Math.max(0, (ms - avant) / 1000)); images++; if (images > 60) { lent = lent * .98 + (ms - avant) * .02; if (lent > 24 && !reduit) { reduit = true; Monde.qualite(1.4); } } avant = ms;
  let t = 0, tb = ms / 1000 * 1.9, niv = vide;
  if (ecran === 'jeu') { if (!Son.actif() && !enCompte) mettreEnPause(); t = Son.temps(); boucleJeu(t); niv = Son.analyser(); tb = Math.max(0, (t - partition.repere) * partition.bpm / 60); if (t < partition.repere) niv = attente(ms); }
  else { niv = attente(ms); if (ecran === 'pause') t = position; }
  if (ecoute?.avance) ecoute.anneau.style.strokeDashoffset = 132 * (1 - Math.min(1, ecoute.avance()));
  if (ecran !== 'catalogue') Monde.image(ecran === 'pause' ? 0 : dt, notes, t - (ecran === 'jeu' ? reglages.decalage / 1000 : 0), tb, niv, ecran === 'jeu' ? 1 : ecran === 'pause' ? 0 : .22);
  requestAnimationFrame(tour);
}
const dodo = new Float32Array(8);
function attente(ms) { for (let i = 0; i < 8; i++) dodo[i] = .45 + .35 * Math.sin(ms / 480 + i * 1.1) * Math.cos(ms / 900 + i); return dodo; }
requestAnimationFrame(tour);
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
