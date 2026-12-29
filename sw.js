// Mode hors ligne. Code : réseau d'abord (pour recevoir les mises à jour). Musiques, polices, 3D : cache d'abord.
// Si tu remplaces un fichier de musique, de police ou de vendor/, augmente le numéro de version du cache concerné.
// Un morceau est enregistré quand on le joue, ou d'un coup depuis les réglages.
const CACHE = 'tyf-5', MUSIQUE = 'tyf-musique-1';   // les mp3 ont leur propre cache : une mise à jour du code ne les retélécharge pas
const FICHIERS = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'js/jeu.js', 'js/son.js', 'js/monde.js', 'js/decors.js', 'js/decors2.js', 'js/progres.js', 'js/pages.js', 'js/pubs.js', 'js/objets.js', 'confidentialite.html', 'vendor/three.module.min.js', 'vendor/three.core.min.js',
  'polices/lilita-one-latin-400-normal.woff2', 'polices/figtree-latin-wght-normal.woff2', 'icones/icone-180.png', 'icones/icone-192.png', 'musiques/liste.json'];
const BOUTIQUE = ['classique', 'craie', 'citron', 'nocturne', 'bonbon', 'jungle', 'lave', 'glacier', 'retro', 'arlequin', 'galaxie', 'chrome', 'or', 'legende'];
const pochettes = async () => { try { const l = await (await fetch('musiques/liste.json')).json(), c = await caches.open(CACHE); await Promise.allSettled([...l.map(m => `musiques/${m.id}/pochette.webp`), ...BOUTIQUE.map(b => `boutique/${b}.webp`)].map(u => c.add(u))); } catch { /* elles viendront à l'affichage */ } };
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()).then(() => pochettes())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('tyf-') && k !== CACHE && k !== MUSIQUE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  const lourd = /\.(mp3|woff2|png|webp)$|\/vendor\//.test(new URL(r.url).pathname);
  const reseau = () => fetch(r.mode === 'navigate' ? r.url : r, { cache: 'no-cache' }).then(rep => { if (rep.ok) { const k = rep.clone(); e.waitUntil(caches.open(/\.mp3$/.test(r.url) ? MUSIQUE : CACHE).then(c => c.put(r, k))); } return rep; });
  const cache = () => caches.match(r, { ignoreSearch: true });
  e.respondWith(lourd ? cache().then(c => c || reseau()) : reseau().catch(async () => (await cache()) || Response.error()));
});
