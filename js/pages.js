// Écrans hors partie : tournée, défis, boutique, profil, annonces maison, messages.
import * as P from './progres.js';
import * as Pubs from './pubs.js';
import { BASKETS, NOTES, EFFETS, TOUS, cle, dessin } from './objets.js';

const $ = s => document.querySelector(s), nb = n => n.toLocaleString('fr-FR');
let jeu;                                          // { catalogue, niveau, changerNiveau, choisir, lancer, aller, porter, jingle }
export const ECLAIR = dessin('eclair', '#ffcb3d'), ETOILE = v => dessin('etoile', v ? '#ffcb3d' : '#5a4699');
export const troisEtoiles = n => `<span class="etoiles" aria-label="${n} étoile${n > 1 ? 's' : ''} sur 3">${[1, 2, 3].map(i => ETOILE(n >= i)).join('')}</span>`;
const morceau = id => jeu.catalogue().find(m => m.id === id), image = id => `musiques/${id}/pochette.webp`;
const prix = n => `<span class="prix">${ECLAIR}${nb(n)}</span>`;

// ---------- messages ----------
const file = []; let affiche = false;             // un message à la fois, les autres attendent leur tour
export function message(titre, texte = '', icone = '') { file.push([titre, texte, icone]); if (!affiche) suivant(); }
function suivant() {
  const m = file.shift(); affiche = !!m; if (!m) return; const [titre, texte, icone] = m;
  const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = `${icone}<span><b></b><i></i></span>`; t.querySelector('b').textContent = titre.replace(/ ([!?:])/g, '\u00a0$1'); t.querySelector('i').textContent = texte.replace(/ ([!?:])/g, '\u00a0$1');
  $('#toasts').append(t); setTimeout(() => { t.classList.add('part'); setTimeout(() => { t.remove(); suivant(); }, 260); }, file.length ? 1700 : 2600);
}
const jauge = (n, but, nom) => `<div class="jauge" role="progressbar" aria-valuenow="${n}" aria-valuemax="${but}" aria-label="${nom}"><i style="transform:scaleX(${Math.min(1, n / but)})"></i></div>`;
export function entete() {                        // monnaie, niveau et pastilles des onglets
  const n = P.niveauJoueur(); for (const e of document.querySelectorAll('.solde')) e.innerHTML = ECLAIR + nb(P.S.eclairs);
  $('#niv').textContent = n.n; $('#niv-titre').textContent = P.titre(n.n); $('#niv-jauge i').style.transform = `scaleX(${n.reste / n.cout})`;
  const a = P.alertes(); for (const b of document.querySelectorAll('#onglets button')) b.classList.toggle('alerte', !!a[b.dataset.page]);
}

// ---------- tournée ----------
function tournee() {
  const tot = P.totalEtoiles(), prochaine = P.ETAPES.find(e => e.requis > tot);
  $('#p-tournee').innerHTML = `<p class="intro"><b>${tot} / 150 étoiles.</b> ${prochaine ? `Encore ${prochaine.requis - tot} pour débloquer « ${prochaine.nom} ».` : 'Toutes les étapes sont ouvertes.'}</p>
  <div class="choix-niveau" role="radiogroup" aria-label="Difficulté">${[['facile', 'Facile'], ['normal', 'Normal'], ['difficile', 'Difficile']].map(([k, v]) => `<button role="radio" aria-checked="${k === jeu.niveau()}" data-n="${k}">${v}</button>`).join('')}</div>
  <p class="aide gauche">Rang B : 1 étoile. Rang A : 2 étoiles. Rang S : 3 étoiles. La difficulté est à ton choix.</p>
  ${P.ETAPES.map(e => { const n = P.etoilesEtape(e), ferme = e.requis > tot, pris = P.S.coffres.includes(e.i), pret = !pris && n >= P.COFFRE.etoiles;
    return `<section class="etape${ferme ? ' ferme' : ''}"><header><h3>${e.nom}</h3><span class="compte">${ETOILE(true)}${n} / 15</span></header>
    ${ferme ? `<p class="aide gauche">S’ouvre à ${e.requis} étoiles.</p>` : `<ul>${e.morceaux.map(id => `<li><button data-jouer="${id}"><img src="${image(id)}" alt="" loading="lazy" width="72" height="54"><span><strong>${morceau(id).titre}</strong><small>${morceau(id).style}</small></span>${troisEtoiles(P.etoiles(id))}</button></li>`).join('')}</ul>
    <button class="coffre" data-coffre="${e.i}" ${pret ? '' : 'disabled'}>${pris ? 'Récompense reçue' : pret ? `Ouvrir la récompense ${prix(P.COFFRE.gain)}` : `Récompense à ${P.COFFRE.etoiles} étoiles ${prix(P.COFFRE.gain)}`}</button>`}</section>`; }).join('')}`;
}

// ---------- défis ----------
function defis() {
  const j = P.jour(), d = P.defiDu(j.date, jeu.catalogue()), m = morceau(d.id), mod = P.MODIFS[d.modif], fait = P.S.defis.includes(j.date), fin = new Date(); fin.setHours(24, 0, 0, 0); const min = Math.max(1, Math.round((fin - Date.now()) / 6e4));
  $('#p-defis').innerHTML = `<section class="defi"><img src="${image(d.id)}" alt="" width="360" height="270"><div><h3>Défi du jour</h3><p class="titre">${m.titre}</p><p>${m.style}</p></div></section>
  <dl class="regles"><div><dt>Niveau</dt><dd>${d.niveau === 'facile' ? 'Facile' : 'Normal'}</dd></div><div><dt>Règle</dt><dd><b>${mod.nom}.</b> ${mod.texte}</dd></div><div><dt>Objectif</dt><dd><b>${d.objectif.texte}</b></dd></div><div><dt>Gain</dt><dd>${fait ? 'Déjà gagné aujourd’hui' : prix(P.gainDefi())}</dd></div></dl>
  <button class="gros" id="relever">${fait ? 'Rejouer le défi' : 'Relever le défi'}</button>
  <p class="aide">${fait ? 'Défi réussi. ' : ''}Prochain défi dans ${min >= 60 ? Math.floor(min / 60) + ' h ' : ''}${min % 60} min.</p>
  <div class="semaine" aria-label="Sept derniers jours">${[-6, -5, -4, -3, -2, -1, 0].map(n => { const k = P.jourRelatif(n), ok = P.S.defis.includes(k); return `<span class="${ok ? 'ok' : ''}${n ? '' : ' auj'}"><i>${ok ? dessin('eclair', '#1f1147') : ''}</i>${new Date(k + 'T12:00').toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '')}</span>`; }).join('')}</div>
  <p class="aide">${P.S.serie > 1 ? `Série en cours : ${P.S.serie} jours. ` : ''}Chaque jour d’affilée ajoute 30 éclairs, jusqu’à 300.</p>
  <h3>Missions du jour</h3><ul class="missions">${P.missions().map(x => `<li><div><strong>${x.texte}</strong>${jauge(x.n, x.but, x.texte)}<small>${nb(x.n)} / ${nb(x.but)}</small></div><button data-mission="${x.i}" ${x.finie && !x.prise ? '' : 'disabled'}>${x.prise ? 'Reçu' : prix(x.gain)}</button></li>`).join('')}</ul>`;
}

// ---------- boutique ----------
let rayon = 'basket', essai = null;
const RAYONS = { basket: ['Baskets', BASKETS], note: ['Notes', NOTES], effet: ['Effets', EFFETS], bonus: ['Bonus'] };
function boutique() {
  $('#rayons').innerHTML = Object.entries(RAYONS).map(([k, [n]]) => `<button data-r="${k}" aria-pressed="${k === rayon}">${n}</button>`).join('');
  const z = $('#etal'), b = $('#acheter'); z.classList.toggle('bonus', rayon === 'bonus'); b.hidden = rayon === 'bonus';
  if (rayon === 'bonus') {
    const j = P.jour(); jeu.porter(P.tenue()); $('#b-nom').textContent = 'Éclairs et bonus'; $('#b-etat').textContent = 'Tout se gagne en jouant. Rien ne s’achète avec de l’argent.';
    z.innerHTML = `<div class="offre"><div><strong>Cadeau du jour</strong><small>Un cadeau par jour, plus gros avec ta série de défis.</small></div><button data-bonus="cadeau" ${j.cadeau ? 'disabled' : ''}>${j.cadeau ? 'Reçu' : 'Ouvrir'}</button></div>
    <div class="offre"><div><strong>Regarder une annonce</strong><small>${P.PUBS_JOUR - j.pubs} sur ${P.PUBS_JOUR} disponibles aujourd’hui.</small></div><button data-bonus="pub" ${j.pubs >= P.PUBS_JOUR || !Pubs.disponible() ? 'disabled' : ''}>${prix(P.GAIN_PUB)}</button></div>
    <div class="offre"><div><strong>Sans interruption</strong><small>Plus aucune annonce entre les parties. Les annonces avec récompense restent à ton choix.</small></div><button data-bonus="sanspub" ${P.S.sansPub ? 'disabled' : ''}>${P.S.sansPub ? 'Activé' : prix(P.PRIX_SANS_PUB)}</button></div>`; return;
  }
  const l = RAYONS[rayon][1]; if (!essai || essai.type !== rayon) essai = l.find(P.equipe);
  z.innerHTML = l.map(o => `<button class="objet${o === essai ? ' vu' : ''}" data-o="${o.id}" aria-label="${o.nom}">${o.type === 'basket' ? `<img src="boutique/${o.id}.webp" alt="" width="180" height="135">` : `<span class="dessin">${dessin(o.type === 'note' ? o.id : o.forme || 'confettis', o.couleurs?.[0] || '#fff6e3')}</span>`}<strong>${o.nom}</strong><small>${P.equipe(o) ? 'Porté' : P.possede(o) ? 'À toi' : o.exclusif ? 'Exclusif' : prix(o.prix)}</small></button>`).join('');
  jeu.porter(P.tenue({ [rayon]: essai.id }));
  const manque = essai.prix - P.S.eclairs, a = P.possede(essai); $('#b-nom').textContent = essai.nom; b.disabled = P.equipe(essai) || !a && (essai.prix === null || manque > 0);
  $('#b-etat').textContent = a ? (P.equipe(essai) ? 'Équipé en ce moment.' : 'Déjà dans ta collection.') : essai.exclusif ? essai.exclusif + ' pour les gagner.' : manque > 0 ? `Il te manque ${nb(manque)} éclairs.` : 'Essaie avant d’acheter.';
  b.innerHTML = P.equipe(essai) ? 'Équipé' : a ? 'Équiper' : essai.prix === null ? 'À gagner en tournée' : `Acheter ${prix(essai.prix)}`;
}
export function quitterBoutique() { essai = null; jeu.porter(P.tenue()); }

// ---------- profil ----------
function profil() {
  const s = P.S.stats, n = P.niveauJoueur(), h = Math.floor(s.temps / 3600), m = Math.round(s.temps % 3600 / 60);
  $('#p-profil').innerHTML = `<section class="carte-joueur"><b>${n.n}</b><div><h3>${P.titre(n.n)}</h3>${jauge(n.reste, n.cout, 'Progression du niveau')}<small>${nb(n.reste)} / ${nb(n.cout)} points vers le niveau ${n.n + 1}</small></div></section>
  <dl class="chiffres">${[['Morceaux terminés', nb(s.parties)], ['Morceaux découverts', `${s.morceaux.length} / 50`], ['Étoiles', `${P.totalEtoiles()} / 150`], ['Meilleur combo', nb(s.combo)], ['Notes jouées', nb(s.notes)], ['Perfect', nb(s.perfect)], ['Défis réussis', nb(s.defis)], ['Meilleure série', `${P.S.meilleureSerie} j`], ['Temps de jeu', h ? `${h} h ${m}` : `${m} min`]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
  <h3>Trophées <span class="compte">${P.S.trophees.length} / ${P.TROPHEES.length}</span></h3>
  <ul class="trophees">${P.TROPHEES.map(t => { const ok = P.S.trophees.includes(t.id), v = Math.min(t.but, t.val()); return `<li class="${ok ? 'ok' : ''}"><span class="medaille">${dessin('couronne')}</span><div><strong>${t.nom}</strong><small>${t.texte}</small>${ok ? '' : t.but > 1 ? jauge(v, t.but, t.nom) + `<small>${nb(v)} / ${nb(t.but)}</small>` : ''}</div>${ok ? '' : prix(t.gain)}</li>`; }).join('')}</ul>
  <button class="second" id="vers-reglages">Réglages et sauvegarde</button><p class="aide"><a href="confidentialite.html">Confidentialité et crédits</a></p>`;
}

// ---------- annonces maison ----------
/** Présente un contenu du jeu. Renvoie true si l'annonce est allée au bout. */
function annonce({ recompense }) {
  return new Promise(fini => {
    const c = jeu.catalogue(), jamais = c.filter(m => !P.S.stats.morceaux.includes(m.id)), m = (jamais.length ? jamais : c)[Math.floor(Math.random() * (jamais.length || c.length))], b = BASKETS.filter(o => o.prix && !P.possede(o)), o = b[Math.floor(Math.random() * b.length)];
    const x = o && Math.random() < .45 ? { img: `boutique/${o.id}.webp`, t: `Baskets ${o.nom}`, d: 'À essayer dans la boutique, avec les éclairs gagnés en jouant.', a: 'Voir en boutique', f: () => { rayon = 'basket'; essai = o; jeu.aller('boutique'); } } : { img: image(m.id), t: m.titre, d: `${m.style}. ${jamais.length ? 'Tu ne l’as pas encore joué.' : 'Et si tu battais ton record ?'}`, a: 'Choisir ce morceau', f: () => { jeu.choisir(m.id); jeu.aller('menu'); } };
    const z = $('#annonce'), duree = recompense ? 5 : 3; let reste = duree;
    z.innerHTML = `<section class="panneau"><p class="mention">Annonce maison</p><img src="${x.img}" alt="" width="360" height="270"><h2>${x.t}</h2><p>${x.d}</p>${recompense ? '' : `<button class="second" id="an-voir">${x.a}</button>`}<button class="gros" id="an-fermer" disabled></button></section>`; z.hidden = false;
    const f = $('#an-fermer'), maj = () => { f.textContent = reste ? `${recompense ? 'Récompense dans' : 'Continuer dans'} ${reste} s` : recompense ? 'Recevoir ma récompense' : 'Continuer'; f.disabled = reste > 0; }; maj();
    const t = setInterval(() => { if (document.hidden) return; reste--; maj(); if (!reste) { clearInterval(t); f.focus(); } }, 1000);
    const clore = v => { clearInterval(t); z.hidden = true; z.innerHTML = ''; fini(v); }; f.onclick = () => clore(true); const v = $('#an-voir'); if (v) v.onclick = () => { clore(false); jeu.detour(x.f); };
  });
}

// ---------- navigation ----------
const RENDU = { tournee, defis, boutique, profil };
export function afficher(ecran) { entete(); RENDU[ecran]?.(); }
export function initialiser(api) {
  jeu = api; Pubs.preparer({ afficher: annonce, couper: api.muet });
  $('#onglets').onclick = e => { const b = e.target.closest('button'); if (b) jeu.aller(b.dataset.page); };
  $('#p-tournee').onclick = e => {
    const n = e.target.closest('[data-n]'), j = e.target.closest('[data-jouer]'), c = e.target.closest('[data-coffre]');
    if (n) { jeu.changerNiveau(n.dataset.n); tournee(); } else if (j) jeu.lancer({ mode: 'tournee', id: j.dataset.jouer, niveau: jeu.niveau(), retour: 'tournee' });
    else if (c) { const g = P.ouvrirCoffre(P.ETAPES[c.dataset.coffre]); if (g) { jeu.jingle(); message(`+${g} éclairs`, P.S.coffres.length === P.ETAPES.length ? 'Tournée terminée : les baskets Légende sont à toi !' : 'Récompense d’étape', ECLAIR); trophees(); tournee(); entete(); } }
  };
  $('#p-defis').onclick = e => {
    if (e.target.closest('#relever')) { const d = P.defiDu(P.jour().date, jeu.catalogue()); return jeu.lancer({ mode: 'defi', id: d.id, niveau: d.niveau, modif: d.modif, defi: d, retour: 'defis' }); }
    const m = e.target.closest('[data-mission]'); if (m) { const g = P.prendreMission(+m.dataset.mission); if (g) { jeu.jingle(); message(`+${g} éclairs`, 'Mission accomplie', ECLAIR); defis(); entete(); } }
  };
  $('#rayons').onclick = e => { const r = e.target.dataset.r; if (r) { rayon = r; essai = null; boutique(); $('#etal').scrollTop = 0; } };
  $('#etal').onclick = async e => {
    const o = e.target.closest('[data-o]'), b = e.target.closest('[data-bonus]')?.dataset.bonus;
    if (o) { essai = RAYONS[rayon][1].find(x => x.id === o.dataset.o); const h = $('#etal').scrollTop; boutique(); $('#etal').scrollTop = h; return; }
    let g = 0, t = ''; if (b === 'cadeau') { g = P.prendreCadeau(); t = 'Cadeau du jour'; } if (b === 'pub' && await Pubs.recompense('boutique')) { g = P.gainPub(); t = 'Merci d’avoir regardé'; }
    if (b === 'sanspub') { if (P.acheterSansPub()) { jeu.jingle(); message('Sans interruption', 'Plus d’annonce entre les parties.', ECLAIR); } else message('Pas assez d’éclairs', `Il t’en manque ${nb(P.PRIX_SANS_PUB - P.S.eclairs)}.`); }
    if (g) { jeu.jingle(); message(`+${g} éclairs`, t, ECLAIR); } boutique(); entete();
  };
  $('#acheter').onclick = () => { if (!essai) return; const o = essai; if (P.possede(o)) P.equiper(o); else if (P.acheter(o)) { P.equiper(o); jeu.jingle(); message(o.nom, 'Ajouté à ta collection et équipé.', dessin('etoile', '#ffcb3d')); trophees(); } boutique(); entete(); };
  $('#p-profil').onclick = e => { if (e.target.closest('#vers-reglages')) jeu.aller('reglages', 'profil'); };
}
export function trophees(liste = P.verifierTrophees()) { for (const t of liste) message(`Trophée : ${t.nom}`, `${t.texte}. +${t.gain} éclairs`, dessin('couronne', '#ffcb3d')); }
