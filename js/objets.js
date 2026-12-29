// Tout ce qui se vend dans la boutique. `prix` en éclairs (monnaie du jeu, jamais d'argent réel).
// Baskets : g / d = [couleur, ombre] des pieds gauche et droit.
const B = (id, nom, prix, g, d, plus = {}) => ({ id, nom, prix, type: 'basket', g, d, bout: '#fff6e3', semelle: '#fff6e3', lacets: '#ffcb3d', embleme: 'eclair', ...plus });
export const BASKETS = [
  B('classique', 'Classiques', 0, ['#ff3a72', '#cf1f58'], ['#0fc7c3', '#078f95']),
  B('craie', 'Craie', 300, ['#f7f3ea', '#ff3a72'], ['#f7f3ea', '#0fc7c3'], { bout: '#ffffff', lacets: '#2b1a63' }),
  B('citron', 'Citron vert', 300, ['#ffd83a', '#e09a10'], ['#a8e03a', '#5fa81f'], { lacets: '#ffffff', embleme: 'etoile' }),
  B('nocturne', 'Nocturnes', 500, ['#241f3a', '#ff3a72'], ['#241f3a', '#0fc7c3'], { bout: '#3a3358', semelle: '#120e22', lacets: '#ffffff', embleme: 'lune' }),
  B('bonbon', 'Bonbon', 500, ['#ffb0d0', '#ff6fa8'], ['#cdb8ff', '#9678f0'], { lacets: '#ffffff', embleme: 'coeur' }),
  B('jungle', 'Jungle', 600, ['#3fa35a', '#1f6b3a'], ['#2f8a7a', '#175a50'], { bout: '#e8d9a0', semelle: '#c99a5a', lacets: '#ff8a2a', embleme: 'flamme' }),
  B('lave', 'Lave', 800, ['#ff4a1f', '#a81414'], ['#ff7a1f', '#b8330f'], { bout: '#2a1a1f', semelle: '#2a1a1f', lacets: '#ffd23a', embleme: 'flamme' }),
  B('glacier', 'Glacier', 800, ['#8fd8ff', '#3a8fe0'], ['#c0ecff', '#4aa8f0'], { bout: '#ffffff', semelle: '#e8f8ff', lacets: '#1f4ab0', embleme: 'etoile' }),
  B('retro', 'Rétro 85', 1000, ['#f4ead6', '#ff7a1f'], ['#f4ead6', '#1f3f8a'], { bout: '#d94a2a', semelle: '#fffaf0', lacets: '#1f3f8a', embleme: 'note' }),
  B('arlequin', 'Arlequin', 1000, ['#ffcb3d', '#e0263f'], ['#7a3ae0', '#ffcb3d'], { lacets: '#0fc7c3', bout: '#ffffff', embleme: 'couronne' }),
  B('galaxie', 'Galaxie', 1500, ['#4a1fa8', '#ff4fd0'], ['#1f2fa8', '#4ff0ff'], { bout: '#14103a', semelle: '#b07aff', lacets: '#ffe84a', embleme: 'etoile' }),
  B('chrome', 'Chrome', 1800, ['#d4dcea', '#8a96b0'], ['#d4dcea', '#8a96b0'], { bout: '#f4f8ff', semelle: '#2a3040', lacets: '#ff3a72', metal: true }),
  B('or', 'Or massif', 3000, ['#ffc53a', '#c98a10'], ['#ffc53a', '#c98a10'], { bout: '#fff0b0', semelle: '#fff6e3', lacets: '#ffffff', embleme: 'couronne', metal: true }),
  B('legende', 'Légende', null, ['#17131f', '#ffc53a'], ['#17131f', '#ffc53a'], { bout: '#ffc53a', semelle: '#ffc53a', lacets: '#ffffff', embleme: 'couronne', metal: true, exclusif: 'Termine la tournée' }),
];
const N = (id, nom, prix) => ({ id, nom, prix, type: 'note' });
export const NOTES = [N('eclair', 'Éclair', 0), N('etoile', 'Étoile', 250), N('coeur', 'Cœur', 250), N('lune', 'Lune', 400), N('note', 'Croche', 400), N('flamme', 'Flamme', 600), N('couronne', 'Couronne', 600)];
const E = (id, nom, prix, forme, couleurs) => ({ id, nom, prix, type: 'effet', forme, couleurs });
export const EFFETS = [
  E('confettis', 'Confettis', 0, null, null), E('etoiles', 'Étoiles', 400, 'etoile', ['#ffe84a', '#ffcb3d', '#ffffff']), E('coeurs', 'Cœurs', 400, 'coeur', ['#ff4f8a', '#ff9ac0', '#ffffff']),
  E('bulles', 'Bulles', 500, 'bulle', ['#8ff4ff', '#ffffff', '#c8b0ff']), E('flammes', 'Flammes', 800, 'flamme', ['#ff5a1f', '#ffb03a', '#ffe84a']), E('croches', 'Croches', 800, 'note', ['#b07aff', '#4ff0ff', '#ffffff']), E('or', 'Pluie d’or', 1200, 'piece', ['#ffc53a', '#ffe08a', '#e0a020']),
];
export const TOUS = [...BASKETS, ...NOTES, ...EFFETS], cle = o => o.type + ':' + o.id;
// silhouettes en SVG (viewBox 24) : boutique et interface
export const DESSINS = {
  eclair: 'M13.8 1.5 4.5 13.6h6l-1.8 8.9 9.8-12.6h-6.2z', etoile: 'm12 1.8 3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5L7 14.3l-5.3-5 7.2-.9z', coeur: 'M12 21.5C5 16.6 1.8 13 1.8 8.6 1.8 5.2 4.3 3 7.2 3 9.2 3 11 4 12 5.9 13 4 14.8 3 16.800 3c2.900 0 5.400 2.200 5.400 5.600 0 4.400-3.200 8-10.200 12.900z',
  lune: 'M15.500 1.800A10.300 10.300 0 1 0 22.300 15 8.600 8.600 0 0 1 15.500 1.800z', note: 'M9 3.500 20.500 1v14.700a3.900 3.900 0 1 1-2.800-3.700V6.700l-5.900 1.300v10.900A3.900 3.900 0 1 1 9 15.200z', flamme: 'M12.800 1c.700 4.600 6.700 7.200 6.700 13.300A7.600 7.600 0 0 1 12 22.500a7.600 7.600 0 0 1-7.500-8c0-3.200 1.800-5 3-7.400.900 1 1.500 1.900 1.800 3.100C11.700 8 12.900 5 12.800 1z',
  couronne: 'M2.500 6.500 7 10.800 12 3l5 7.800 4.500-4.300-1.900 13.500H4.400z', bulle: 'M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19zm-3 3.700c1.200-.800 2.600-1 3.600-.700-2 .700-4.300 2.300-5.200 5-.800-1.400.200-3.300 1.600-4.300z', piece: 'M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19zm1 4.200-4 6h2.600l-.700 4.500 4.200-6.200h-2.700z', confettis: 'M3 4h5v5H3zM14 2l5 3-3 5-5-3zM4 15l5-2 2 5-5 2zM15 13h5v5h-5z',
};
export const dessin = (n, c = 'currentColor') => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="${c}"><path d="${DESSINS[n]}"/></svg>`;
