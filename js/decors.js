// Un décor par morceau : couleurs, astre, ambiance, chapeaux du public et construction de la rue.
// `construire(o)` remplit un tronçon de 26 unités ; o.eq… = panneaux lumineux qui suivent la musique.
import * as T from '../vendor/three.module.min.js';
const L = 26, PI = Math.PI;
const cyl = (a, b, h, n = 12) => new T.CylinderGeometry(a, b, h, n), sph = (r, a = 14, b = 10) => new T.SphereGeometry(r, a, b), cone = (r, h, n = 8) => new T.ConeGeometry(r, h, n), ico = (r, d = 0) => new T.IcosahedronGeometry(r, d);
const NEON = ['#ffcb3d', '#ff7fa6', '#5df0ea'];
const deux = f => { for (const s of [-1, 1]) f(s); };

function lampes({ m, M }, zs, mat, globe) { deux(s => { for (const z of zs) m.push([cyl(.07, .1, 4.6, 8), mat, M(s * 4.05, 2.3, -z)], [sph(.34), globe, M(s * 4.05, 4.75, -z)], [cyl(.2, .26, .3, 10), mat, M(s * 4.05, 4.42, -z)]); }); }
function guirlande({ m, M }, z, h, coul) { for (let i = 0; i <= 14; i++) { const u = i / 14 * 2 - 1; m.push([sph(.17, 10, 8), coul[i % coul.length], M(u * 5, h + u * u * 2, -z)]); } }
function portique({ m, M, boite }, z, c, spots) {
  deux(s => m.push([boite(.34, 9, .34), c, M(s * 5.2, 4.5, -z)])); m.push([boite(10.8, .36, .36), c, M(0, 8.9, -z)]);
  for (let i = 0; i < 6; i++) m.push([cyl(.2, .34, .55), '#120a24', M(-3.75 + i * 1.5, 8.45, -z, .5)], [cyl(.3, .3, .06, 14), spots[i % spots.length], M(-3.75 + i * 1.5, 8.2, -z + .15, .5)]);
}
function enceinte({ m, M, boite, eq }, s, x, y, z, l, h, coffre, cone_, led, c0 = 0) {      // caisse de son + bande lumineuse
  m.push([boite(1.6, h, l), coffre, M(x + s * .8, y + h / 2, z)]); const r = Math.min(l, h) * .34;
  m.push([cyl(r, r, .12, 22), '#0c0a14', M(x - s * .03, y + h / 2, z, 0, 0, PI / 2)], [cyl(r * .86, r * .5, .14, 22), cone_, M(x - s * .06, y + h / 2, z, 0, 0, PI / 2)], [sph(r * .32), '#0c0a14', M(x - s * .1, y + h / 2, z)]);
  if (led) for (let j = 0; j < 5; j++) eq(x - s * .05, y + .12 + j * (h - .2) / 5, z - l / 2 + .06, .16, (h - .2) / 5 - .07, led, c0 % 8, j / 5);
}

export const DECORS = {
  'courant-alternatif': {
    ciel: ['#2b1a63', '#5a2a8c', '#c0508f', '#ff9a6b'], brume: '#c0508f', astre: { c: '#ffd98a', r: 9, y: 10 }, route: '#5746a8', trottoir: '#e79a78', bord: '#ffe3bd', chapeau: 'casque', jambe: ['#f59a1b', '#ffe08a'],
    construire(o) {
      const { m, M, boite, alea, choix, eq, PISTE } = o;
      deux(s => { let z = 0;
        for (let k = 0; k < 4; k++) {            // façades-égaliseurs
          const l = L / 4, h = 7 + alea() * 6, x = s * 8, mur = choix(['#4a2f9c', '#7a2f8f', '#1c6d9b', '#a13a7c', '#33439f', '#c4545c']);
          m.push([boite(6, h, l - .25), mur, M(x + s * 3, h / 2, -z - l / 2)], [boite(6.5, .4, l), '#2f1d70', M(x + s * 3, h, -z - l / 2)]);
          const nr = Math.floor((h - 3.2) / 1.05), lc = (l - 1) / 4, ton = choix([...NEON, '#ffe9a8']), d = Math.floor(alea() * 4);
          for (let i = 0; i < 4; i++) for (let j = 0; j < nr; j++) eq(x - s * .04, 3 + j * 1.05, -z - .5 - (i + 1) * lc + .14, lc - .28, .74, ton, (i + d) % 8, j / nr);
          const st = choix(['#ff3a72', '#0fc7c3', '#ff7a1f', '#ffcb3d']);
          m.push([boite(1.3, .16, l - 1.1), st, M(x - s * .6, 2.35, -z - l / 2, 0, 0, s * .35)], [boite(.1, 1.7, l - 1.6), '#ffdf9a', M(x, .98, -z - l / 2)]);
          if (alea() > .45) m.push([cyl(.7, .7, .3, 20), '#1f1147', M(x - s * .7, 4.2, -z - .4, PI / 2)], [cyl(.4, .4, .36, 18), st, M(x - s * .7, 4.2, -z - .38, PI / 2)]);
          z += l;
        }
        for (const zz of [11, 24]) m.push([cyl(.12, .16, 1.3, 8), '#6b3a55', M(s * 6.9, .8, -zz)], [ico(.95, 2), choix(['#1b9e8a', '#2bb673']), M(s * 6.9, 2.1, -zz)]);
      });
      lampes(o, [6, 19], '#2f1d70', '#fff0b8'); portique(o, 6, '#3a2387', PISTE); guirlande(o, 18, 6.2, NEON);
    } },

  'sous-sol': {
    ciel: ['#07060d', '#0c0a18', '#1b0f22', '#3a1020'], brume: '#1a0d1c', loin: [16, 74], astre: { c: '#ff2d2d', r: 5, y: 6.5 }, route: '#34314a', trottoir: '#5a5668', bord: '#c9f53b', tirets: '#c9f53b', terre: '#17141f', lumiere: ['#d8dcff', '#4a3a70', 1.7, '#ffffff', 2.2], chapeau: 'capuche', jambe: ['#3b3a4a', '#c9f53b'], ambiance: ['#8f86b8', .3],
    construire(o) {
      const { m, M, boite, eq, eqZ, alea } = o;
      deux(s => {
        m.push([boite(1, 10, L), '#3c3a4d', M(s * 9.4, 5, -L / 2)]); for (let k = 0; k < 4; k++) m.push([boite(.2, 9.4, .25), '#24222f', M(s * 8.85, 4.8, -k * 6.5)]);
        for (const z of [1, 14]) m.push([boite(.95, 10, .95), '#4d4a5e', M(s * 7.3, 5, -z)], [boite(1.0, .9, 1.0), '#e8c21a', M(s * 7.3, 1.3, -z)], [boite(1.02, .28, 1.02), '#17141f', M(s * 7.3, 1.3, -z)]);
        m.push([cyl(.28, .28, L, 10), '#a4342f', M(s * 8.2, 8.3, -L / 2, PI / 2)], [cyl(.18, .18, L, 10), '#6d6a7e', M(s * 7.7, 8.8, -L / 2, PI / 2)]);
        for (const z0 of [4.2, 17.4]) for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) enceinte(o, s, s * 7.4, .15 + j * 1.95, -z0 - i * 2.3, 2.15, 1.85, '#1c1a26', j ? '#ff3b3b' : '#c9f53b', '#c9f53b', i * 3 + j);
        for (let i = 0; i < 8; i++) for (let j = 0; j < 9; j++) eq(s * 8.7, .6 + j * .8, -9.4 - i * .52, .2, .62, i % 2 ? '#ff3b3b' : '#c9f53b', i, j / 9);
      });
      for (const z of [0, 6.5, 13, 19.5]) { m.push([boite(19, .6, .5), '#2a2836', M(0, 9.6, -z)]); for (let i = 0; i < 12; i++) eqZ(-4.6 + i * .78, 8.9, -z + .3, .6, .26, z % 13 ? '#ff3b3b' : '#f4f7ff', i % 8, .25 + (i % 3) * .12); }
    } },

  'antre-du-roi': {
    ciel: ['#061521', '#0b2b3a', '#17596a', '#7fd0c8'], brume: '#12404e', loin: [20, 84], astre: { c: '#d9fff2', r: 7, y: 9 }, route: '#3d4470', trottoir: '#5c6a80', bord: '#c9a24a', tirets: '#f3dd9a', terre: '#1c3040', lumiere: ['#cfeaff', '#3d4a80', 1.9, '#ffe2a8', 2.3], chapeau: 'lutin', jambe: ['#7a4a2b', '#e9c46a'], ambiance: ['#ffb04a', 1.1],
    construire(o) {
      const { m, M, eq, alea, choix } = o, roche = ['#2f4a5c', '#3a5870', '#28414f', '#45607a'];
      deux(s => {
        for (let k = 0; k < 9; k++) { const h = 4 + alea() * 8; m.push([cone(1.6 + alea() * 1.3, h, 6), choix(roche), M(s * (9.8 + alea() * 3), h / 2 - .3, -k * 2.9 - alea(), 0, alea() * 3)]); const b = 3 + alea() * 4; m.push([cone(.9 + alea(), b, 6), choix(roche), M(s * (6 + alea() * 5), 13 - b / 2, -k * 2.9, PI, alea() * 3)]); }
        for (let i = 0; i < 12; i++) {           // grandes orgues
          const h = 3.4 + 3.6 * Math.abs(Math.sin(i / 11 * PI)), z = -3 - i * .78; m.push([cyl(.31, .31, h, 14), '#d9a93c', M(s * 7.6, h / 2 + .6, z)], [cone(.31, .55, 14), '#a8781f', M(s * 7.6, .5, z, PI)], [cyl(.33, .33, .12, 14), '#fff0b8', M(s * 7.6, h + .6, z)]);
          for (let j = 0; j < 7; j++) eq(s * 7.27, 1.5 + j * (h - 1.4) / 7, z - .09, .18, (h - 1.4) / 7 - .12, '#7dffe0', i % 8, j / 7);
        }
        m.push([new T.BoxGeometry(1.4, .7, 10), '#5a3a22', M(s * 7.7, .3, -7.3)]);
        for (const z of [16, 22.5]) { for (let i = 0; i < 4; i++) { const h = 1.4 + alea() * 1.9; m.push([cyl(.02, .38, h, 5), choix(['#58e6d2', '#8b7bff', '#ff86c8']), M(s * (6.9 + alea()), h / 2 + .1, -z + i * .5, (alea() - .5) * .7, 0, (alea() - .5) * .8)]); } }
        for (const z of [13, 25]) m.push([cyl(.09, .14, 3.2, 8), '#5a3a22', M(s * 4.05, 1.6, -z)], [cyl(.32, .16, .4, 10), '#33220f', M(s * 4.05, 3.3, -z)], [cone(.3, 1, 8), '#ff8a1f', M(s * 4.05, 3.95, -z)], [cone(.17, .65, 8), '#ffe68a', M(s * 4.05, 3.85, -z + .16)]);
      });
      m.push([new T.TorusGeometry(8.6, 1.3, 6, 16, PI), '#28414f', M(0, 0, -14)]); for (let i = 0; i < 9; i++) { const a = PI * (i + .5) / 9, h = 1.2 + alea() * 1.4; m.push([cone(.5, h, 6), '#3a5870', M(Math.cos(a) * 7.2, Math.sin(a) * 7.2 - (i > 1 && i < 7 ? h * .3 : 0), -14, 0, 0, a + PI / 2)]); }
    } },

  'poussiere': {
    ciel: ['#3d5ea8', '#f2a65a', '#ff8a4a', '#ffd58a'], brume: '#f0a468', loin: [34, 100], astre: { c: '#fff1b8', r: 11, y: 7 }, route: '#6b4a5e', trottoir: '#c98a55', bord: '#f3d3a0', tirets: '#ffe9c4', terre: '#d98f55', lumiere: ['#fff1d8', '#c07a50', 2.1, '#ffe0a8', 2.4], chapeau: 'cowboy', jambe: ['#3e66b0', '#a9c4ee'], ambiance: ['#ffe2b0', .35],
    construire(o) {
      const { m, M, boite, eq, alea, choix } = o;
      deux(s => {
        for (const [z, l, h] of [[0, 8, 5.4], [8.4, 6, 4.4]]) {   // façades de bois
          const x = s * 8, c = choix(['#9c4f34', '#7d5a3c', '#b8743f', '#5f7f7a', '#a8433c']), zc = -z - l / 2;
          m.push([boite(5, h, l - .2), c, M(x + s * 2.5, h / 2, zc)], [boite(.35, 1.7, l + .1), c, M(x, h + .5, zc)], [boite(.5, .25, l + .4), '#f3d3a0', M(x, h + 1.4, zc)], [boite(2, .16, l), '#5a3526', M(x - s * .9, 2.8, zc, 0, 0, s * .16)], [boite(1.9, .22, l), '#8a5a3a', M(x - s * .9, .22, zc)]);
          for (let i = 0; i <= 3; i++) m.push([boite(.16, 2.7, .16), '#5a3526', M(x - s * 1.7, 1.45, -z - .3 - i * (l - .6) / 3)]);
          for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) eq(x - s * .05, 3.1 + j * .52, -z - .55 - (i + 1) * (l - 1) / 4 + .2, (l - 1) / 4 - .3, .4, '#ffe58a', i * 2, j / 4);
          m.push([boite(.1, 1.8, 1.3), '#ffd98a', M(x - s * .02, 1.2, zc)]);
        }
        const g = (x, z, k) => { m.push([new T.CapsuleGeometry(.36 * k, 2.4 * k, 5, 12), '#3f8f55', M(x, 1.6 * k, z)]); for (const t of [-1, 1]) m.push([new T.CapsuleGeometry(.22 * k, .5 * k, 4, 10), '#3f8f55', M(x + t * .62 * k, (1.5 + t * .25) * k, z, 0, 0, PI / 2)], [new T.CapsuleGeometry(.22 * k, .8 * k, 4, 10), '#4aa263', M(x + t * .95 * k, (2 + t * .25) * k, z)]); };
        g(s * 7.6, -17, 1.1); g(s * 9.6, -21, 1.5); g(s * 13, -19, 1.2);
        for (let i = 0; i < 5; i++) m.push([boite(.16, 1.2, .16), '#7d5238', M(s * 6.7, .7, -15.6 - i * 2.4)]); for (const y of [.65, 1.05]) m.push([boite(.1, .14, 10), '#9a6844', M(s * 6.7, y, -20.4)]);
        for (const z of [15, 24]) m.push([cyl(.42, .42, 1, 14), '#8a4f2e', M(s * 7.4, .7, -z)], [cyl(.45, .45, .12, 14), '#3a2a24', M(s * 7.4, .95, -z)]);
        const h = 7 + alea() * 6; m.push([cyl(4.5, 6.5, h, 8), '#c0603c', M(s * (26 + alea() * 8), h / 2 - .3, -10)], [cyl(4.6, 4.6, .8, 8), '#e58a55', M(s * 30, h - .6, -10)]);
      });
      lampes(o, [9.5], '#4a2c20', '#fff3c4'); guirlande(o, 3, 5.4, ['#ffe58a', '#fff3c4']);
    } },

  'boule-a-facettes': {
    ciel: ['#12062e', '#3a0d5e', '#8f1f8a', '#ff5fa8'], brume: '#5a1470', loin: [22, 84], astre: { c: '#e9ecff', r: 7.5, y: 13, facettes: true }, route: '#3b2472', trottoir: '#7a2f9c', bord: '#ffd24a', tirets: '#ffe9ff', terre: '#23103f', lumiere: ['#ffe2ff', '#7a3ac0', 2.1, '#fff0d8', 2.3], chapeau: 'afro', jambe: ['#f4f0ff', '#ffcb3d'], ambiance: ['#ffffff', .5],
    construire(o) {
      const { m, M, boite, eq, eqSol } = o, C = ['#ff4fa0', '#ffd24a', '#45e6ff', '#9d6bff', '#ff8a3a', '#5dffa8'];
      deux(s => {
        for (let i = 0; i < 16; i++) for (let j = 0; j < 6; j++) eq(s * 7.6, .5 + j * 1.15, -i * 1.625 - 1.5, 1.4, .98, C[(i + j * 2) % 6], (i * 3 + j) % 8, .1 + ((i * 7 + j * 5) % 11) / 16);   // mur de dalles
        m.push([boite(.5, 7.6, L), '#1b0b38', M(s * 7.9, 3.9, -L / 2)], [boite(.7, .3, L), '#ffd24a', M(s * 7.8, 7.7, -L / 2)]);
        for (let i = 0; i < 16; i++) eqSol(s * 3.05, -i * 1.625 - 1.5, .8, 1.4, C[(i + (s > 0 ? 3 : 0)) % 6], i % 8, .12 + (i % 4) * .1);   // piste de danse
        for (const z of [4, 17]) { m.push([cyl(.05, .05, 3, 6), '#cfc7e8', M(s * 4.6, 10.2, -z)], [ico(.85, 1), '#f2f4ff', M(s * 4.6, 8.2, -z)]); m.push([cyl(.5, .62, 1.3, 16), '#ffd24a', M(s * 4.1, .75, -z)], [cyl(.35, .35, .2, 16), '#ff4fa0', M(s * 4.1, 1.5, -z)]); }
      });
      for (let i = 0; i < 5; i++) m.push([new T.TorusGeometry(8.2 - i * .42, .2, 6, 36, PI), C[i], M(0, 1.6, -11)]);
    } },

  'vertige': {
    ciel: ['#02030f', '#07103a', '#1a1f7a', '#6a3fd0'], brume: '#12135a', loin: [30, 100], astre: { c: '#ff9d5c', r: 10, y: 14, anneau: '#ffd9a8' }, route: '#2c2f7a', trottoir: '#5a63c8', bord: '#8ff4ff', tirets: '#8ff4ff', lumiere: ['#dfe6ff', '#4a3fd0', 2, '#ffffff', 2.4], chapeau: 'antenne', jambe: ['#e6e9ff', '#ff7a3a'], ambiance: ['#ffffff', .05, 1],
    construire(o) {
      const { m, M, boite, eq, alea, choix } = o;
      deux(s => {
        for (let k = 0; k < 7; k++) { const r = .3 + alea() * 1.1; m.push([ico(r, 0), choix(['#7a6f9c', '#5c5688', '#9a86b0']), M(s * (8 + alea() * 12), -2 + alea() * 11, -k * 3.7, alea() * 6, alea() * 6)]); }
        const r = 1.6 + alea() * 2.2, y = 4 + alea() * 6, x = s * (14 + alea() * 6), c = choix(['#ff6fa8', '#45d6c8', '#ffc24a', '#8f7bff']); m.push([sph(r, 26, 18), c, M(x, y, -13)]); if (alea() > .4) m.push([new T.TorusGeometry(r * 1.6, r * .13, 5, 36), '#ffe6c0', M(x, y, -13, 1.2, .3)]);
        for (const z of [5, 18]) {               // satellites à panneaux-égaliseurs
          m.push([boite(.5, 5.2, 4.8), '#1a1d52', M(s * 7.9, 3.6, -z)], [cyl(.5, .7, 1.6, 12), '#c8cdf0', M(s * 8, .4, -z)], [cone(.7, .9, 12), '#ff7a3a', M(s * 8, 6.7, -z)]);
          for (let i = 0; i < 6; i++) for (let j = 0; j < 8; j++) eq(s * 7.62, 1.25 + j * .6, -z - 2.2 + i * .74, .62, .46, i % 2 ? '#7df0ff' : '#b38bff', i + (z > 9 ? 2 : 0), j / 8);
        }
        m.push([boite(3, .5, L * .96), '#363c9a', M(s * 6, -.4, -L / 2)]);
      });
      for (const z of [11]) { m.push([new T.TorusGeometry(6.4, .28, 6, 6), '#8ff4ff', M(0, 4.2, -z, 0, 0, PI / 6)], [new T.TorusGeometry(7, .2, 6, 6), '#ff7a3a', M(0, 4.2, -z - .3, 0, 0, PI / 6)]); }
    } },

  'calle-sol': {
    ciel: ['#1f8fe0', '#5cc4f2', '#bdeefc', '#fff3cf'], brume: '#c4ecf4', loin: [40, 105], astre: { c: '#fff3a0', r: 7, y: 17 }, route: '#4b5590', trottoir: '#f2cf92', bord: '#ffffff', tirets: '#ffffff', terre: '#f7dca4', lumiere: ['#ffffff', '#e0b890', 2.2, '#fff6d8', 2.5], chapeau: 'paille', jambe: ['#ff8f4a', '#ffffff'],
    construire(o) {
      const { m, M, boite, eq, alea, choix } = o;
      const palmier = (x, z, h, inc) => { for (let i = 0; i < 6; i++) m.push([cyl(.17, .23, h / 6 + .06, 8), i % 2 ? '#a9744a' : '#93613c', M(x + inc * (i / 6) ** 2 * 2, h * (i + .5) / 6, z, 0, 0, -inc * i / 6 * .5)]); const tx = x + inc * 1.8;
        for (let k = 0; k < 8; k++) { const a = k / 8 * 2 * PI; m.push([sph(1, 10, 6), k % 2 ? '#2fae5f' : '#249552', new T.Matrix4().multiplyMatrices(M(tx, h + .1, z, 0, a, 0), M(1.25, -.3, 0, 0, 0, -.42, 1.45, .09, .36))]); } for (const d of [-.2, .2]) m.push([sph(.2), '#7a4a2b', M(tx + d, h - .2, z + .15)]); };
      deux(s => {
        palmier(s * 6.7, -5, 6.2, s * -.5); palmier(s * 7.2, -18.5, 7.4, s * -.7); palmier(s * 11, -12, 6.6, s * .4);
        if (s < 0) { let z = 0; for (let k = 0; k < 4; k++) { const l = 6.5, h = 3.6 + alea() * 2.4, x = -9, c = ['#ff7aa0', '#ffc94f', '#5fd4c4', '#ff9a5c', '#b48bff'][(k + Math.floor(alea() * 3)) % 5];
          m.push([boite(5, h, l - .5), c, M(x - 2.5, h / 2, -z - l / 2)], [boite(5.4, .3, l - .1), '#ffffff', M(x - 2.5, h, -z - l / 2)], [boite(1.4, .14, l - 1.4), choix(['#ff5a5a', '#2fb7d8']), M(x + .6, 2.1, -z - l / 2, 0, 0, -.3)]);
          for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) eq(x + .04, 2.4 + j * (h - 2.7) / 4, -z - .9 - (i + 1) * 1.15 + .15, .85, (h - 2.7) / 4 - .08, '#fffbe0', i * 2, j / 4); z += l; } }
        else { m.push([boite(80, .1, L), '#22b4d6', M(s * 53, .02, -L / 2)], [boite(1.1, .12, L), '#e9fbff', M(s * 13, .03, -L / 2)], [boite(.5, .12, L), '#8fe3f0', M(s * 15.4, .04, -L / 2)]);
          for (const z of [3, 10, 16, 23]) m.push([cyl(.06, .06, 2.6, 6), '#ffffff', M(9.6, 1.3, -z)], [cone(1.6, .8, 10), choix(['#ff5a7a', '#ffc12e', '#7a5cff', '#ff8a3a']), M(9.6, 2.8, -z)], [boite(1, .14, 1.9), '#ffffff', M(10.6, .4, -z - .4, .12)]);
          for (let i = 0; i < 3; i++) m.push([sph(1, 14, 10), ['#ff5a7a', '#ffc12e', '#2fc4a0'][i], M(8, 1.35, -7.5 - i * .7, .15, 0, 0, .1, 1.3, .3)]);
          for (let j = 0; j < 3; j++) enceinte(o, 1, 7.4, .1 + j * 1.35, -13.2, 1.8, 1.3, '#ff8a3a', '#fff3cf', '#fffbe0', j * 2); m.push([boite(.2, .2, .2), '#fff', M(8, .2, -13)]); }
      });
      guirlande(o, 21, 5.6, ['#ff5a7a', '#ffc12e', '#2fc4a0', '#ffffff']); deux(s => m.push([cyl(.08, .1, 7.6, 8), '#ffffff', M(s * 5, 3.8, -21)]));
    } },

  'pixel-rush': {
    ciel: ['#0b0f3d', '#1c2a8a', '#2f59d9', '#5de0ff'], brume: '#2747b8', loin: [30, 96], astre: { c: '#fff36b', r: 7, y: 13, pixels: true }, route: '#3a3f7d', trottoir: '#c9743a', bord: '#ffe36b', tirets: '#ffffff', terre: '#2fb457', lumiere: ['#ffffff', '#5a78e0', 2.2, '#ffffff', 2], chapeau: 'cube', jambe: ['#5b6cff', '#ffffff'], ambiance: ['#ffffff', .2, 1],
    construire(o) {
      const { m, M, boite, eq, alea, choix, eclair } = o, b = (t, c, x, y, z) => m.push([boite(t, t, t), c, M(x, y, z)]);
      deux(s => {
        for (let k = 0; k < 13; k++) { const n = 1 + Math.floor(alea() * 3); for (let j = 0; j < n; j++) b(1.94, j === n - 1 ? '#45d870' : '#a35a2f', s * 13, .9 + j * 2, -k * 2 - 1); if (alea() > .5) b(1.94, '#45d870', s * 15.1, n * 2 + .9, -k * 2 - 1); }
        for (const z of [3, 16]) {               // tours crénelées
          m.push([boite(2.6, 7, 4.6), '#6a5bd8', M(s * 8.9, 3.5, -z)]); for (let i = 0; i < 3; i++) m.push([boite(2.6, .8, .9), '#8a7bff', M(s * 8.9, 7.4, -z - 1.8 + i * 1.8)]);
          for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) eq(s * 7.56, .7 + j * .66, -z - 2.1 + i * .7, .56, .52, j > 6 ? '#ff4f6b' : j > 4 ? '#ffe36b' : '#5dff8a', i + (z > 9 ? 2 : 0), j / 9);
        }
        for (const z of [9.5, 23]) { m.push([boite(.6, 1.8, .6), '#a35a2f', M(s * 8, .9, -z)], [boite(2.4, 1.2, 2.4), '#1fae4f', M(s * 8, 2.3, -z)], [boite(1.6, 1.1, 1.6), '#45d870', M(s * 8, 3.4, -z)], [boite(.8, .8, .8), '#7dffa0', M(s * 8, 4.3, -z)]); }
        for (const z of [7, 20]) { m.push([boite(.95, .95, .95), '#ffc21f', M(s * 4.3, 4.6, -z)]); const e = eclair(.6, .08); m.push([e, '#ffffff', M(s * 4.3, 4.6, -z + .5)]); }
        const y = 9 + alea() * 4, x = s * (9 + alea() * 6), z = -6 - alea() * 14; for (const [dx, dy, t] of [[-1.3, 0, 1.5], [0, .4, 2.1], [1.5, 0, 1.5]]) m.push([boite(t, t * .8, 1.2), '#eaf6ff', M(x + dx, y + dy, z)]);
      });
    } },

  'larsen': {
    ciel: ['#0a0408', '#2a0710', '#7a1414', '#ff5a1f'], brume: '#3a0d14', loin: [22, 84], astre: { c: '#ffb03a', r: 6, y: 8 }, route: '#41374f', trottoir: '#574a5c', bord: '#ff8a1f', tirets: '#f2ecec', terre: '#1b1218', lumiere: ['#ffe6da', '#7a3a4a', 1.9, '#ffd9a8', 2.6], chapeau: 'crete', jambe: ['#2b2a33', '#8a8794'], ambiance: ['#ff9a3a', 1.6],
    construire(o) {
      const { m, M, boite, eq, eclair, alea } = o;
      deux(s => {
        for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) {   // mur d'amplis
          const z = -1.6 - i * 2.35 - (i > 2 ? 9.5 : 0), y = .1 + j * 2.1; m.push([boite(1.7, 2, 2.2), '#1d1a20', M(s * 8.3, y + 1, z)], [boite(.08, 1.35, 1.95), '#4a434d', M(s * 7.42, y + .8, z)], [boite(.1, .3, 1.95), '#d8a13a', M(s * 7.42, y + 1.72, z)]);
          for (let k = 0; k < 5; k++) m.push([sph(.07, 8, 6), '#141216', M(s * 7.35, y + 1.72, z - .7 + k * .35)]);
          for (let k = 0; k < 5; k++) eq(s * 7.36, y + .22, z - .85 + k * .36, .24, 1.15, ['#ff4a1f', '#ffb03a'][k % 2], (k + i) % 8, j / 3.4);
        }
        for (const z of [9.4, 11.6]) m.push([cyl(.42, .55, .5, 10), '#2b2a33', M(s * 7, .4, -z)], [cone(.5, 2.6, 9), '#ff5a1f', M(s * 7, 1.9, -z)], [cone(.32, 1.8, 9), '#ffb03a', M(s * 6.85, 1.55, -z + .2)], [cone(.16, 1, 9), '#fff0a8', M(s * 6.72, 1.2, -z + .32)]);
        for (const z of [8, 13]) for (const d of [-.35, .35]) m.push([boite(.12, 11, .12), '#8a8794', M(s * 5.4 + d, 5.5, -z)]); for (let i = 0; i < 9; i++) for (const z of [8, 13]) m.push([boite(.95, .08, .08), '#8a8794', M(s * 5.4, .8 + i * 1.2, -z, 0, 0, i % 2 ? .8 : -.8)]);
        const e = eclair(3.4, .3); m.push([e, '#ffcb3d', M(s * 9.6, 9.4, -10.5, 0, s * -.5, s * -.15)]);
      });
      portique(o, 8, '#6e6a78', ['#ff4a1f', '#fff0a8']); m.push([boite(11.6, .2, .2), '#8a8794', M(0, 8.2, -13)]);
    } },

  'lagon-dub': {
    ciel: ['#0b2a3f', '#14606a', '#3fae7a', '#ffd36b'], brume: '#2a8a78', loin: [24, 88], astre: { c: '#ffe9a0', r: 8, y: 9 }, route: '#4a4478', trottoir: '#6f8f4a', bord: '#ffcf5a', tirets: '#fff3c4', terre: '#1fa59a', lumiere: ['#f2ffe8', '#3a7a78', 2, '#ffe9b0', 2.3], chapeau: 'feuille', jambe: ['#2f9e62', '#ffcf5a'], ambiance: ['#fff27a', .45],
    construire(o) {
      const { m, M, boite, alea, choix } = o, V = ['#1f8f55', '#2fb068', '#177048', '#58c26a'];
      deux(s => {
        m.push([boite(3, .5, L), '#4f7a3c', M(s * 9.6, .02, -L / 2)]);
        for (let k = 0; k < 8; k++) { const x = s * (7.6 + alea() * 2.6), z = -k * 3.2 - alea(), n = 5; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + alea(); m.push([sph(1, 10, 6), choix(V), new T.Matrix4().multiplyMatrices(M(x, .5, z, 0, a, 0), M(.7, .75, 0, 0, 0, .85, 1.25, .07, .42))]); } }
        for (const z of [2, 13.5]) { const h = 9 + alea() * 3, x = s * 9.2; m.push([cyl(.4, .85, h, 9), '#5f4632', M(x, h / 2, -z)]); for (let i = 0; i < 5; i++) m.push([ico(1.7 + alea(), 1), choix(V), M(x + (alea() - .5) * 4 - s, h + (alea() - .5) * 1.8, -z + (alea() - .5) * 4, 0, 0, 0, 1, .62, 1)]); m.push([cyl(.04, .04, 4.5, 5), '#58c26a', M(x - s * 1.7, h - 2.4, -z + .6)]); }
        for (const z of [7.5, 20.5]) { for (let j = 0; j < 3; j++) for (const d of [-1.15, 1.15]) enceinte(o, s, s * 7.0, .3 + j * 1.75, -z + d, 2.15, 1.66, ['#a8433c', '#e0a52e', '#2f8a4f'][j], '#fff3c4', '#fff27a', j * 2 + (d > 0 ? 1 : 0)); m.push([boite(2.2, .2, 5.2), '#6b4a2e', M(s * 7.6, 5.75, -z)]); }
        for (const z of [4.6, 16, 24]) { const h = .5 + alea() * .5; m.push([cyl(.12, .17, h, 8), '#fff3e0', M(s * 6.6, h / 2 + .15, -z)], [new T.SphereGeometry(.45, 14, 8, 0, 2 * PI, 0, PI / 2), choix(['#ff6f91', '#ffb03a', '#9d7bff']), M(s * 6.6, h + .1, -z)]); }
      });
      lampes(o, [11], '#4a3524', '#ffe27a'); guirlande(o, 11, 6.4, ['#ffe27a', '#ff8a5c', '#7dffb8']);
    } },
};

export function chapeau(nom, M, c1, c2) {        // accessoires du public
  switch (nom) {
    case 'cowboy': return [[cyl(.62, .62, .06, 18), '#8a5a34', M(0, 1.58, 0, 0, 0, .06)], [cyl(.27, .35, .36, 14), '#a26c40', M(0, 1.77, 0)], [cyl(.355, .36, .08, 14), c2, M(0, 1.64, 0)]];
    case 'lutin': return [[cone(.42, .95, 12), c2, M(0, 1.98, 0, 0, 0, .14)], [new T.TorusGeometry(.4, .08, 8, 18), '#f4f0e4', M(0, 1.52, 0, PI / 2)], [sph(.11), '#f4f0e4', M(-.07, 2.45, 0)]];
    case 'afro': return [[ico(.62, 2), ['#3a1f2e', '#5a2a7a', '#7a2f4a'][c1.charCodeAt(1) % 3], M(0, 1.72, -.08)], [new T.TorusGeometry(.45, .06, 8, 20), c2, M(0, 1.5, .02, PI / 2 - .25)]];
    case 'antenne': return [-1, 1].flatMap(s => [[cyl(.03, .03, .5, 6), '#dfe6ff', M(s * .2, 1.86, 0, 0, 0, s * -.35)], [sph(.11), c2, M(s * .29, 2.12, 0)]]);
    case 'paille': return [[cyl(.66, .7, .06, 20), '#f2d58a', M(0, 1.56, 0)], [sph(.36, 14, 8), '#f7e0a0', M(0, 1.58, 0, 0, 0, 0, 1, .85, 1)], [cyl(.37, .37, .09, 16), c2, M(0, 1.64, 0)]];
    case 'cube': return [[new T.BoxGeometry(.78, .34, .78), c2, M(0, 1.66, 0)], [new T.BoxGeometry(.5, .1, .4), c2, M(0, 1.55, .5)], [new T.BoxGeometry(.2, .2, .05), '#ffffff', M(0, 1.68, .4)]];
    case 'crete': return Array.from({ length: 5 }, (_, i) => [cone(.13, .55 - Math.abs(i - 2) * .06, 6), c2, M(0, 1.82 - Math.abs(i - 2) * .07, .28 - i * .16, .3 - i * .22)]);
    case 'feuille': return [0, 1, 2, 3, 4].map(i => [sph(1, 8, 6), i % 2 ? '#2fb068' : '#58c26a', new T.Matrix4().multiplyMatrices(M(0, 1.62, 0, 0, i * 1.257, 0), M(.28, .08, 0, 0, 0, .35, .36, .05, .17))]).concat([[sph(.14), c2, M(0, 1.75, 0)]]);
    case 'capuche': return [[new T.TorusGeometry(.42, .13, 10, 20), '#2b2938', M(0, 1.32, .06, .15)], [sph(.5, 14, 10), '#2b2938', M(0, 1.36, -.16, 0, 0, 0, 1, 1, .72)]];
    default: return [...[-1, 1].map(s => [cyl(.17, .17, .14, 14), c2, M(s * .45, 1.25, 0, 0, 0, PI / 2)]), [new T.TorusGeometry(.46, .055, 8, 20, PI), c2, M(0, 1.27, 0)]];
  }
}
