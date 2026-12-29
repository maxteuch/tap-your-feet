// Le décor 3D : rue, façades-égaliseurs, public, baskets, notes. Aucune règle de jeu ici.
import * as T from '../vendor/three.module.min.js';

export const VITESSE = 15;                       // unités par seconde : la route avance au rythme des notes
const COUL = { rose: '#ff3a72', turquoise: '#0fc7c3', soleil: '#ffcb3d', craie: '#fff6e3', encre: '#1f1147' };
const PISTE = [COUL.rose, COUL.turquoise], X = [-1.12, 1.12];
let rendu, scene, camera, pieds = [], anneaux = [], ondes = [], troncons = [], public_ = [], matFenetres;
let pastilles = [], barres, trainees = [], confettis, defile = 0, menu = true, vueMenu = 1, secousse = 0;
const particules = [], NB = 140, tmp = new T.Object3D(), cacher = new T.Matrix4().makeScale(0, 0, 0);

// ---------- outils de géométrie ----------
let graine = 11; const alea = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
const choix = l => l[Math.floor(alea() * l.length)];
function fusion(morceaux) {                      // assemble des formes colorées en un seul objet (rapide sur mobile)
  const p = [], n = [], c = [], idx = []; let base = 0;
  for (const [geo, coul, m] of morceaux) {
    const g = geo.clone(); if (m) g.applyMatrix4(m);
    const a = g.attributes.position, b = g.attributes.normal, k = new T.Color(coul);
    for (let i = 0; i < a.count; i++) { p.push(a.getX(i), a.getY(i), a.getZ(i)); n.push(b.getX(i), b.getY(i), b.getZ(i)); c.push(k.r, k.g, k.b); }
    if (g.index) for (const i of g.index.array) idx.push(i + base); else for (let i = 0; i < a.count; i++) idx.push(i + base);
    base += a.count;
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(idx); return g;
}
const M = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(sx, sy, sz));
const boite = (l, h, p) => new T.BoxGeometry(l, h, p);
function eclair(taille, ep) {
  const s = new T.Shape([[.12, .62], [-.36, -.06], [-.05, -.06], [-.14, -.62], [.36, .1], [.06, .1]].map(([x, y]) => new T.Vector2(x * taille, y * taille)));
  return new T.ExtrudeGeometry(s, { depth: ep, bevelEnabled: true, bevelSize: .05 * taille, bevelThickness: ep * .4, bevelSegments: 2 });
}
const lisse = (pts, k) => {                      // interpolation douce d'un profil [[z, v1, v2…]…]
  let i = 0; while (i < pts.length - 2 && k > pts[i + 1][0]) i++;
  const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)], u = (k - b[0]) / (c[0] - b[0]);
  return b.map((_, j) => .5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u ** 3));
};
function coque(profil, z0, z1, { larg = 1, haut = 0, bas = 0, exp = 2.3, nz = 26, na = 22 } = {}) {   // forme galbée le long de z
  const p = [], idx = [];
  for (let i = 0; i <= nz; i++) {
    const z = z0 + (z1 - z0) * (1 - Math.cos(Math.PI * i / nz)) / 2, [, w, h, dx] = lisse(profil, z);
    for (let j = 0; j <= na; j++) {
      const a = Math.PI * j / na, ca = Math.cos(a), sa = Math.sin(a);
      p.push(dx + Math.sign(ca) * Math.abs(ca) ** (2 / exp) * w * larg, bas + (h + haut - bas) * sa ** (2 / exp), z);
    }
  }
  const r = na + 1;
  for (let i = 0; i < nz; i++) for (let j = 0; j < na; j++) { const a = i * r + j; idx.push(a, a + r, a + 1, a + 1, a + r, a + r + 1); }
  for (const i of [0, nz]) for (let j = 1; j < na; j++) { const a = i * r; i ? idx.push(a, a + j, a + j + 1) : idx.push(a, a + j + 1, a + j); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(idx);
  // l'ordre des faces doit pointer vers l'extérieur
  const [a, b, c] = [0, 1, 2].map(k => new T.Vector3().fromArray(p, idx[(nz >> 1) * na * 6 + (na >> 1) * 6 + k] * 3));
  if (b.sub(a).cross(c.sub(a)).y < 0) for (let k = 0; k < idx.length; k += 3) [idx[k + 1], idx[k + 2]] = [idx[k + 2], idx[k + 1]];
  g.setIndex(idx); g.computeVertexNormals(); return g;
}

// ---------- basket montante, jambe ----------
function basket(cote) {
  const s = cote ? -1 : 1, base = PISTE[cote], sombre = cote ? '#078f95' : '#cf1f58';
  //          z     demi-larg  haut   dévers
  const pr = [[-1.0, .04, .2, .05], [-.93, .3, .36, .05], [-.7, .47, .47, .04], [-.35, .55, .56, .02], [.1, .53, .7, 0], [.55, .47, .92, 0], [.95, .44, 1.16, 0], [1.3, .43, 1.22, 0], [1.6, .36, 1.0, 0], [1.76, .1, .6, 0]]
    .map(([z, w, h, d]) => [z, w, h, d * s]);
  const contour = [];
  for (let i = 0; i <= 40; i++) { const z = -1 + 2.76 * (1 - Math.cos(Math.PI * i / 40)) / 2, [, w, , d] = lisse(pr, z); contour.push([d + w, z, 1]); }
  const forme = k => { const s2 = new T.Shape(); const pts = [...contour.map(([x, z]) => [x * k, -z]), ...contour.map(([x, z], i) => { const [, w, , d] = lisse(pr, z); return [(d - w) * k, -z]; }).reverse()]; s2.setFromPoints(pts.map(q => new T.Vector2(...q))); return s2; };
  const semelle = (ep, b) => { const g = new T.ExtrudeGeometry(forme(1), { depth: ep, bevelEnabled: true, bevelSize: b, bevelThickness: .035, bevelSegments: 3 }); g.rotateX(-Math.PI / 2); return g; };
  const m = [
    [semelle(.1, .1), sombre, M(0, .035, 0)], [semelle(.15, .13), COUL.craie, M(0, .16, 0)],
    [coque(pr, -.995, 1.755, { bas: .3 }), base],
    [coque(pr, -1.0, -.42, { bas: .3, larg: 1.05, haut: .035, nz: 14 }), COUL.craie],
    [coque(pr, 1.15, 1.76, { bas: .3, larg: 1.05, haut: -.12, nz: 14 }), sombre],
    [coque(pr, -.36, 1.0, { bas: .4, larg: .5, haut: .05, exp: 2.6 }), COUL.craie],
  ];
  for (let i = 0; i < 5; i++) {                  // lacets
    const z = -.2 + i * .235, [, w, h, d] = lisse(pr, z), l = .34 - i * .008, pts = [];
    for (let j = 0; j <= 6; j++) { const u = j / 6 * 2 - 1; pts.push(new T.Vector3(d + u * l, h + .1 - Math.abs(u) ** 2.4 * .15, z + u * .05 * (i % 2 ? 1 : -1))); }
    m.push([new T.TubeGeometry(new T.CatmullRomCurve3(pts), 10, .052, 7), COUL.soleil]);
    for (const u of [-1, 1]) m.push([new T.SphereGeometry(.07, 8, 6), sombre, M(d + u * l, h - .05, z + u * .05 * (i % 2 ? 1 : -1))]);
  }
  for (const c of [-1, 1]) m.push([eclair(.52, .05), COUL.soleil, M(c * .475, .68, .82, 0, c * Math.PI / 2, c * -.35)]);
  // chaussette et jambe, penchées vers le joueur (objet séparé : elle bouge moins que le pied)
  const pied = m.splice(0);
  const inc = 1.24, ax = new T.Vector3(0, Math.cos(inc), Math.sin(inc)), o = new T.Vector3(0, .92, 1.12);
  const tube = (d, l, r0, r1, c) => m.push([new T.CylinderGeometry(r1, r0, l, 26, 1), c, M(0, o.y + ax.y * (d + l / 2), o.z + ax.z * (d + l / 2), inc)]);
  m.push([new T.TorusGeometry(.37, .1, 10, 26), sombre, M(0, 1.0, 1.32, Math.PI / 2 + 1.0)]);
  tube(0, .5, .36, .37, COUL.craie); tube(.5, .1, .375, .38, base); tube(.6, .09, .375, .38, COUL.craie); tube(.69, .1, .38, .385, base); tube(.79, .5, .38, .4, COUL.craie);
  const cu = d => M(0, o.y + ax.y * d, o.z + ax.z * d, Math.PI / 2 + inc);
  m.push([new T.TorusGeometry(.5, .13, 12, 30), '#ffe08a', cu(1.12)]);
  tube(1.12, .28, .62, .63, '#ffe08a'); m.push([new T.TorusGeometry(.56, .075, 10, 30), '#ffe08a', cu(1.4)]);
  tube(1.38, 3.2, .56, .74, '#f59a1b');
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .62 }), chaussure = new T.Mesh(fusion(pied), mat), jambe = new T.Mesh(fusion(m), mat);
  const pivot = new T.Group(); pivot.add(chaussure, jambe);
  for (const o of [chaussure, jambe]) { o.castShadow = o.receiveShadow = true; o.geometry.translate(0, 0, -1.6); }     // pivot au talon
  pivot.position.x = X[cote] * 1.02; pivot.rotation.y = s * -.03;
  return { pivot, chaussure, jambe, appui: 0, cible: 0, impact: 0 };
}

// ---------- décor ----------
const LONG = 26, NB_TR = 4;
function troncon() {
  const m = [], f = { p: [], c: [], col: [], rang: [], idx: [] };
  const fenetre = (x, y, z, l, h, coul, col, rang, s) => {
    const b = f.p.length / 3, k = new T.Color(coul);
    f.p.push(x, y, z, x, y, z + l, x, y + h, z + l, x, y + h, z);
    for (let i = 0; i < 4; i++) { f.c.push(k.r, k.g, k.b); f.col.push(col); f.rang.push(rang); }
    f.idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  for (const s of [-1, 1]) {
    let z = 0;
    for (let k = 0; k < 4; k++) {                // façades : chaque colonne de fenêtres est une bande d'égaliseur
      const l = LONG / 4, h = 7 + alea() * 6, x = s * 8, mur = choix(['#4a2f9c', '#7a2f8f', '#1c6d9b', '#a13a7c', '#33439f', '#c4545c']);
      m.push([boite(6, h, l - .25), mur, M(x + s * 3, h / 2, -z - l / 2)], [boite(6.5, .4, l), '#2f1d70', M(x + s * 3, h, -z - l / 2)]);
      const nc = 4, nr = Math.floor((h - 3.2) / 1.05), lc = (l - 1) / nc, ton = choix(['#ffcb3d', '#ff7fa6', '#5df0ea', '#ffe9a8']), d = Math.floor(alea() * 4);
      for (let i = 0; i < nc; i++) for (let j = 0; j < nr; j++) fenetre(x - s * .04, 3 + j * 1.05, -z - .5 - (i + 1) * lc + .14, lc - .28, .74, ton, (i + d) % 8, j / nr, s);
      const store = choix(['#ff3a72', '#0fc7c3', '#ff7a1f', '#ffcb3d']);   // boutique
      m.push([boite(1.3, .16, l - 1.1), store, M(x - s * .6, 2.35, -z - l / 2, 0, 0, s * .35)], [boite(.1, 1.7, l - 1.6), '#ffdf9a', M(x, .98, -z - l / 2)]);
      if (alea() > .45) m.push([new T.CylinderGeometry(.7, .7, .3, 20), '#1f1147', M(x - s * .7, 4.2, -z - .4, Math.PI / 2, 0, 0)], [new T.CylinderGeometry(.4, .4, .36, 18), store, M(x - s * .7, 4.2, -z - .38, Math.PI / 2, 0, 0)]);
      z += l;
    }
    m.push([boite(5, .22, LONG), '#e79a78', M(s * 6.1, .08, -LONG / 2)], [boite(.28, .26, LONG), '#ffe3bd', M(s * 3.62, .1, -LONG / 2)]);
    for (const zz of [6, 19]) {                  // lampadaires et arbres
      m.push([new T.CylinderGeometry(.07, .1, 4.6, 8), '#2f1d70', M(s * 4.05, 2.3, -zz)], [new T.SphereGeometry(.34, 14, 10), '#fff0b8', M(s * 4.05, 4.75, -zz)], [new T.CylinderGeometry(.2, .26, .3, 10), '#2f1d70', M(s * 4.05, 4.42, -zz)]);
      m.push([new T.CylinderGeometry(.12, .16, 1.3, 8), '#6b3a55', M(s * 6.9, .8, -zz - 5)], [new T.IcosahedronGeometry(.95, 2), choix(['#1b9e8a', '#2bb673']), M(s * 6.9, 2.1, -zz - 5)]);
    }
  }
  for (let i = 0; i < 5; i++) m.push([boite(.13, .02, 2.7), '#f4ecff', M(0, .015, -LONG * (i + .5) / 5)]);
  for (const zz of [6]) {                        // portique de scène avec guirlande
    for (const s of [-1, 1]) m.push([boite(.34, 9, .34), '#3a2387', M(s * 5.2, 4.5, -zz)]);
    m.push([boite(10.8, .36, .36), '#3a2387', M(0, 8.9, -zz)]);
    for (let i = 0; i < 6; i++) m.push([new T.CylinderGeometry(.2, .34, .55, 12), '#1f1147', M(-3.75 + i * 1.5, 8.45, -zz, .5)], [new T.CylinderGeometry(.3, .3, .06, 14), PISTE[i % 2], M(-3.75 + i * 1.5, 8.2, -zz + .15, .5)]);
    for (let i = 0; i <= 14; i++) { const u = i / 14 * 2 - 1; m.push([new T.SphereGeometry(.17, 10, 8), ['#ffcb3d', '#ff7fa6', '#5df0ea'][i % 3], M(u * 5, 6.2 + u * u * 2, -zz - 12)]); }
  }
  const g = new T.Group(); g.add(new T.Mesh(fusion(m), new T.MeshLambertMaterial({ vertexColors: true })));
  const fg = new T.BufferGeometry();
  fg.setAttribute('position', new T.Float32BufferAttribute(f.p, 3)); fg.setAttribute('color', new T.Float32BufferAttribute(f.c, 3));
  fg.setAttribute('col', new T.Float32BufferAttribute(f.col, 1)); fg.setAttribute('rang', new T.Float32BufferAttribute(f.rang, 1)); fg.setIndex(f.idx);
  g.add(new T.Mesh(fg, matFenetres)); return g;
}
function spectateur(i) {                         // petits fans au casque audio
  const [corps, casque] = [['#ff8f5a', '#0fc7c3'], ['#8d6bff', '#ffcb3d'], ['#45c9a5', '#ff3a72'], ['#ffc94f', '#5b35b5'], ['#ff86b0', '#1f7fc4']][i];
  const prof = [[0, 0], [.4, .02], [.47, .3], [.42, .8], [.44, 1.15], [.36, 1.5], [.16, 1.68], [0, 1.7]].map(q => new T.Vector2(...q));
  const m = [[new T.LatheGeometry(prof, 18), corps]];
  for (const s of [-1, 1]) {
    m.push([new T.SphereGeometry(.12, 10, 8), '#fff', M(s * .15, 1.2, .37, 0, 0, 0, 1, 1.15, .6)], [new T.SphereGeometry(.06, 8, 6), COUL.encre, M(s * .14, 1.2, .455)]);
    m.push([new T.CapsuleGeometry(.09, .5, 4, 8), corps, M(s * .55, 1.18, .02, 0, 0, s * -.55)]);
    m.push([new T.CylinderGeometry(.17, .17, .14, 14), casque, M(s * .45, 1.25, 0, 0, 0, Math.PI / 2)]);
  }
  m.push([new T.TorusGeometry(.46, .055, 8, 20, Math.PI), casque, M(0, 1.27, 0)]);
  m.push([new T.TorusGeometry(.1, .025, 6, 12, Math.PI), COUL.encre, M(0, 1.03, .42, 0, 0, Math.PI)]);
  return fusion(m);
}

// ---------- mise en place ----------
export function creer(canvas) {
  rendu = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  rendu.shadowMap.enabled = true; rendu.shadowMap.type = T.PCFSoftShadowMap;
  scene = new T.Scene(); const brume = new T.Color('#c0508f'); scene.fog = new T.Fog(brume, 26, 92); scene.background = brume;
  camera = new T.PerspectiveCamera(60, 1, .1, 200);
  scene.add(new T.HemisphereLight('#ffe9ff', '#6a4bb0', 2.1));
  const sol = new T.DirectionalLight('#fff0d0', 2.3); sol.position.set(3.5, 9, 3); sol.target.position.set(0, 0, 0);
  sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); Object.assign(sol.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 }); sol.shadow.radius = 5; sol.shadow.bias = -.002; sol.shadow.normalBias = .03;
  scene.add(sol, sol.target);
  // ciel du soir et grande lune
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#2b1a63'); g.addColorStop(.45, '#5a2a8c'); g.addColorStop(.8, '#c0508f'); g.addColorStop(1, '#ff9a6b'); x.fillStyle = g; x.fillRect(0, 0, 4, 256);
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
  const ciel = new T.Mesh(new T.PlaneGeometry(260, 70), new T.MeshBasicMaterial({ map: tex, fog: false })); ciel.position.set(0, 32, -98); scene.add(ciel);
  const lune = new T.Mesh(new T.CircleGeometry(9, 48), new T.MeshBasicMaterial({ color: '#ffd98a', fog: false })); lune.position.set(0, 10, -96); scene.add(lune);
  const route = new T.Mesh(new T.PlaneGeometry(7.2, 130), new T.MeshLambertMaterial({ color: '#5746a8' })); route.rotation.x = -Math.PI / 2; route.position.z = -55; route.receiveShadow = true; scene.add(route);

  matFenetres = new T.ShaderMaterial({
    side: T.DoubleSide, uniforms: { niv: { value: new Float32Array(8) }, brume: { value: brume } },
    vertexShader: 'attribute vec3 color;attribute float col;attribute float rang;uniform float niv[8];varying vec3 vC;varying float vP;void main(){int k=int(col+.5);float n=0.;for(int i=0;i<8;i++){if(i==k)n=niv[i];}float a=smoothstep(rang-.02,rang+.1,n);vC=mix(color*.16+vec3(.03,.015,.08),color,a);vec4 p=modelViewMatrix*vec4(position,1.);vP=-p.z;gl_Position=projectionMatrix*p;}',
    fragmentShader: 'uniform vec3 brume;varying vec3 vC;varying float vP;void main(){gl_FragColor=vec4(mix(vC,brume,smoothstep(26.,92.,vP)),1.);\n#include <colorspace_fragment>\n}' });
  for (let i = 0; i < NB_TR; i++) { const t = troncon(); troncons.push(t); scene.add(t); }

  const matP = new T.MeshLambertMaterial({ vertexColors: true });
  for (let v = 0; v < 5; v++) {
    const im = new T.InstancedMesh(spectateur(v), matP, 13); im.frustumCulled = false; scene.add(im);
    public_.push({ im, l: Array.from({ length: 13 }, (_, i) => { const s = (i + v) % 2 ? 1 : -1; return { x: s * (4.55 + alea() * 1.7), z: (i + alea() * .8) * LONG * NB_TR / 13, s, ph: alea(), t: .85 + alea() * .4 }; }) });
  }
  for (const i of [0, 1]) {
    const p = basket(i); pieds.push(p); scene.add(p.pivot);
    const mat = new T.MeshStandardMaterial({ color: PISTE[i], roughness: .45, emissive: PISTE[i], emissiveIntensity: .25 });
    const a = new T.Mesh(new T.TorusGeometry(.93, .085, 14, 60), mat); a.rotation.x = Math.PI / 2; a.position.set(X[i], .1, 0); a.castShadow = true; scene.add(a); anneaux.push(a);
    for (const d of [-.72, .72]) { const l = new T.Mesh(boite(.045, .02, 100), new T.MeshBasicMaterial({ color: PISTE[i] })); l.position.set(X[i] + d, .02, -46); scene.add(l); }
    // notes : pastilles avec un éclair
    const prof = [[0, 0], [.6, 0], [.68, .06], [.68, .13], [.6, .19], [.5, .19], [.47, .15], [0, .15]].map(q => new T.Vector2(...q));
    const e = eclair(.5, .05); e.scale(1.05, 1.45, 1); e.rotateX(-Math.PI / 2);
    const im = new T.InstancedMesh(fusion([[new T.LatheGeometry(prof, 32), PISTE[i]], [e, '#fff', M(0, .16, 0)]]), new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, emissive: PISTE[i], emissiveIntensity: .12 }), 40);
    im.frustumCulled = false; im.castShadow = true; scene.add(im); pastilles.push(im);
    const tr = new T.InstancedMesh(boite(1, .05, 1), new T.MeshBasicMaterial({ color: i ? '#4fe6e2' : '#ff6d97', transparent: true, opacity: .88 }), 6); tr.frustumCulled = false; scene.add(tr); trainees.push(tr);
  }
  barres = new T.InstancedMesh(boite(1.1, .07, .13), new T.MeshBasicMaterial({ color: COUL.soleil }), 20); barres.frustumCulled = false; scene.add(barres);
  for (let i = 0; i < 6; i++) { const o = new T.Mesh(new T.RingGeometry(.86, 1, 48), new T.MeshBasicMaterial({ transparent: true, depthWrite: false })); o.rotation.x = -Math.PI / 2; o.visible = false; o.vie = 0; scene.add(o); ondes.push(o); }
  confettis = new T.InstancedMesh(boite(.1, .1, .02), new T.MeshBasicMaterial(), NB); confettis.frustumCulled = false; scene.add(confettis);
  for (let i = 0; i < NB; i++) { particules.push({ vie: 0 }); confettis.setMatrixAt(i, cacher); confettis.setColorAt(i, new T.Color('#fff')); }
  redimensionner();
}
let ratio = 2; export function qualite(r) { ratio = r; redimensionner(); }
export function redimensionner() {
  const l = innerWidth, h = innerHeight; rendu.setPixelRatio(Math.min(devicePixelRatio, ratio)); rendu.setSize(l, h, false);
  const a = l / h; camera.aspect = a; const demi = Math.tan(17.5 * Math.PI / 180);
  camera.fov = 2 * Math.atan(Math.max(Math.min(demi / a, .74), .58)) * 180 / Math.PI;
  if (demi / a > .74) camera.recul = demi / a / .74; else camera.recul = 1;
}

// ---------- actions déclenchées par le jeu ----------
export function poser(i, bas) { const p = pieds[i]; p.cible = bas ? 1 : 0; if (bas) p.impact = 1; }
let iOnde = 0, iPart = 0;
export function eclat(i, force = 1) {
  const o = ondes[iOnde++ % 6]; o.visible = true; o.vie = 1; o.force = force; o.material.color.set(force > 1 ? '#fff' : i ? '#a8f7f4' : '#ffc0d4'); o.position.set(X[i], .13, 0);
  anneaux[i].flash = 1; semer(i, force > 1 ? 16 : 9);
}
export function semer(i, n) {
  for (let k = 0; k < n; k++) {
    const q = particules[iPart], a = Math.random() * 6.28; q.vie = .55 + Math.random() * .35; q.x = X[i] + Math.cos(a) * .8; q.z = Math.sin(a) * .8; q.y = .15; q.vx = Math.cos(a) * 1.8; q.vz = Math.sin(a) * 1.8; q.vy = 3 + Math.random() * 3; q.r = Math.random() * 6;
    confettis.setColorAt(iPart, new T.Color([PISTE[i], COUL.soleil, '#fff'][k % 3])); iPart = (iPart + 1) % NB;
  }
  confettis.instanceColor.needsUpdate = true;
}
export function modeMenu(v) { menu = v; }

/** notes : [{t, p, d, etat, double}] visibles ; t : position dans le morceau ; tb : temps en battements */
export function image(dt, notes, t, tb, niv, roule) {
  defile += roule * VITESSE * dt;
  const total = LONG * NB_TR;
  troncons.forEach((g, i) => { g.position.z = ((defile + LONG * (NB_TR - 1 - i)) % total) - total + LONG + 8; });
  matFenetres.uniforms.niv.value.set(niv);
  const b = tb - Math.floor(tb), rebond = Math.max(0, Math.sin(b * Math.PI));
  for (const { im, l } of public_) {
    l.forEach((s, i) => {
      const u = ((tb + (s.ph > .5 ? 1 : 0)) % 2) / 2, saut = roule ? rebond * (.18 + s.ph * .4) : rebond * .12;
      tmp.position.set(s.x, .18 + saut, ((s.z + defile) % total) - total + 10); tmp.rotation.set(0, s.s * -.75 , Math.sin(u * 6.28) * .1);
      tmp.scale.set(s.t, s.t * (1 + saut * .15), s.t); tmp.updateMatrix(); im.setMatrixAt(i, tmp.matrix);
    }); im.instanceMatrix.needsUpdate = true;
  }
  // baskets : pointe levée au repos, claquée au sol quand on tape
  pieds.forEach((p, i) => {
    if (menu) { const temps = Math.floor(tb) % 2 === i; p.cible = temps && b < .35 ? 1 : 0; if (temps && b < .1 && p.appui < .3) p.impact = 1; }
    p.appui += (p.cible - p.appui) * (1 - Math.exp(-dt * (p.cible ? 55 : 13)));
    p.impact *= Math.exp(-dt * 14);
    const leve = 1 - p.appui;
    p.chaussure.rotation.x = leve * .3 + (leve > .9 ? rebond * .025 : 0); p.jambe.rotation.x = .16 + leve * .06;
    p.pivot.position.y = leve * .2; p.pivot.position.z = 2.0 - p.appui * .1;
    p.pivot.scale.set(.91 * (1 + p.impact * .08), .91 * (1 - p.impact * .12), .91);
    const a = anneaux[i]; a.flash = (a.flash || 0) * Math.exp(-dt * 9); a.scale.setScalar(1 + a.flash * .12 - p.appui * .03); a.material.emissiveIntensity = .25 + a.flash * .9;
  });
  // notes
  const n = [0, 0], nt = [0, 0]; let nb = 0;
  for (const o of notes) {
    const z = o.tenu ? 0 : -(o.t - t) * VITESSE; if (z > 4 || z < -80) continue;
    const i = o.p, tete = !(o.etat > 0) || o.tenu;
    if (tete && n[i] < 40) { const k = o.rate ? .8 : 1; tmp.position.set(X[i], .04, z); tmp.rotation.set(0, 0, 0); tmp.scale.setScalar(k); tmp.updateMatrix(); pastilles[i].setMatrixAt(n[i]++, tmp.matrix); }
    if (o.d && !(o.etat > 0 && !o.tenu) && nt[i] < 6) {
      const fin = -(o.t + o.d - t) * VITESSE, l = z - fin; if (l > .05) { tmp.position.set(X[i], .035, (z + fin) / 2); tmp.scale.set(o.tenu ? 1.05 : .8, 1, l); tmp.updateMatrix(); trainees[i].setMatrixAt(nt[i]++, tmp.matrix); }
    }
    if (o.double && !o.p && !(o.etat > 0) && !o.rate && nb < 20) { tmp.position.set(0, .13, z); tmp.scale.setScalar(1); tmp.updateMatrix(); barres.setMatrixAt(nb++, tmp.matrix); }
  }
  for (const i of [0, 1]) { pastilles[i].count = n[i]; pastilles[i].instanceMatrix.needsUpdate = true; trainees[i].count = nt[i]; trainees[i].instanceMatrix.needsUpdate = true; }
  barres.count = nb; barres.instanceMatrix.needsUpdate = true;
  for (const o of ondes) if (o.visible) { o.vie -= dt * 3.2; if (o.vie <= 0) o.visible = false; else { o.scale.setScalar(1 + (1 - o.vie) * (.45 + .25 * o.force)); o.material.opacity = o.vie * .8; } }
  particules.forEach((q, i) => {
    if (q.vie <= 0) return; q.vie -= dt; q.vy -= 13 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.r += dt * 9;
    if (q.vie <= 0) return confettis.setMatrixAt(i, cacher);
    tmp.position.set(q.x, Math.max(.05, q.y), q.z); tmp.rotation.set(q.r, q.r * .7, 0); tmp.scale.setScalar(Math.min(1, q.vie * 4)); tmp.updateMatrix(); confettis.setMatrixAt(i, tmp.matrix);
  }); confettis.instanceMatrix.needsUpdate = true;
  // caméra
  vueMenu += ((menu ? 1 : 0) - vueMenu) * (1 - Math.exp(-dt * 5));
  const r = camera.recul; camera.position.set(0, 4.2 * r, 6.1 * r); camera.rotation.set(-(25.6 + vueMenu * 11) * Math.PI / 180, 0, 0); camera.updateProjectionMatrix();
  rendu.render(scene, camera);
}
