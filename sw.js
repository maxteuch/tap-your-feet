// Mode hors ligne. Code : réseau d'abord (pour recevoir les mises à jour). Musiques, polices, 3D : cache d'abord.
// Si tu remplaces un fichier de musique, de police ou de vendor/, augmente le numéro de version.
const CACHE = 'tyf-2';
const FICHIERS = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'js/jeu.js', 'js/son.js', 'js/monde.js', 'vendor/three.module.min.js', 'vendor/three.core.min.js',
  'polices/lilita-one-latin-400-normal.woff2', 'polices/figtree-latin-wght-normal.woff2', 'icones/icone-180.png', 'icones/icone-192.png', 'musiques/liste.json', 'musiques/sous-sol/partition.json', 'musiques/sous-sol/audio.mp3', 'musiques/courant-alternatif/partition.json', 'musiques/courant-alternatif/audio.mp3'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k.startsWith('tyf-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  const lourd = /\.(mp3|woff2|png)$|\/vendor\//.test(new URL(r.url).pathname);
  const reseau = () => fetch(r.mode === 'navigate' ? r.url : r, { cache: 'no-cache' }).then(rep => { if (rep.ok) { const k = rep.clone(); caches.open(CACHE).then(c => c.put(r, k)); } return rep; });
  const cache = () => caches.match(r, { ignoreSearch: true });
  e.respondWith(lourd ? cache().then(c => c || reseau()) : reseau().catch(async () => (await cache()) || Response.error()));
});
