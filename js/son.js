// Tout ce qui touche au son : chargement, lecture, horloge précise, bruitages.
let ctx, maitre, analyseur, bins, tampon = null, source = null, t0 = 0, p0 = 0, allure = 1, decalHorloge = null, bruit;
export const niveaux = new Float32Array(8);

export async function demarrer() {              // à appeler depuis un appui (exigence d'iOS)
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    maitre = ctx.createGain(); analyseur = ctx.createAnalyser();
    analyseur.fftSize = 512; analyseur.smoothingTimeConstant = .72; bins = new Uint8Array(analyseur.frequencyBinCount);
    maitre.connect(analyseur); maitre.connect(ctx.destination);
    bruit = ctx.createBuffer(1, ctx.sampleRate * .08, ctx.sampleRate);
    const d = bruit.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* le mode silencieux coupera le son */ }
  if (ctx.state !== 'running') await ctx.resume();
  decalHorloge = null;
}
export async function charger(id, donnees, repere, volume = 1) {
  maitre.gain.value = volume; if (tampon?.id === id) return;
  tampon = null; tampon = await ctx.decodeAudioData(donnees.slice(0)); tampon.id = id;   // copie : le décodage vide l'original
  // Selon le navigateur, le décodage ajoute quelques ms de vide : on se recale sur le 1er kick.
  const c = tampon.getChannelData(0); let i = 0;
  while (i < c.length && Math.abs(c[i]) < .03) i++;
  tampon.correction = i / tampon.sampleRate - repere;
  if (Math.abs(tampon.correction) > .2) tampon.correction = 0;
}
export function jouer(depuis, dans, vitesse = 1) {   // lance le morceau à `depuis` s, dans `dans` s
  arreter();
  source = ctx.createBufferSource(); source.buffer = tampon; source.connect(maitre); allure = source.playbackRate.value = vitesse;
  const quand = ctx.currentTime + dans, p = depuis + tampon.correction;
  source.start(quand, Math.max(0, p));
  t0 = quand; p0 = depuis;
}
export function arreter() { if (source) { try { source.stop(); } catch { /* déjà arrêté */ } source.disconnect(); source = null; } }
// extrait du catalogue : un seul à la fois
let extrait = null, jeton = 0;
export function stopExtrait() { jeton++; if (extrait) { const { s, g } = extrait; extrait = null; g.gain.setTargetAtTime(0, ctx.currentTime, .03); s.onended = null; s.stop(ctx.currentTime + .15); } }
export async function jouerExtrait(url, fin) {   // renvoie une fonction de progression 0-1, ou null si on a changé d'avis entre-temps
  await demarrer(); stopExtrait(); const j = jeton; maitre.gain.value = 1;
  const r = await fetch(url); if (!r.ok) throw new Error('extrait'); const b = await ctx.decodeAudioData(await r.arrayBuffer()); if (j !== jeton) return null;
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.connect(g).connect(maitre); s.start(); const t = ctx.currentTime;
  extrait = { s, g }; s.onended = () => { extrait = null; fin(); }; return () => (ctx.currentTime - t) / b.duration;
}
const latence = () => ctx.outputLatency || ctx.baseLatency || 0;
function horloge(ms) {                           // currentTime avance par à-coups : on le lisse
  const brut = ctx.currentTime - performance.now() / 1000;
  if (decalHorloge === null || Math.abs(brut - decalHorloge) > .06) decalHorloge = brut;
  else decalHorloge += (brut - decalHorloge) * .05;
  return ms / 1000 + decalHorloge;
}
export const temps = (ms = performance.now()) => (horloge(ms) - t0 - latence()) * allure + p0;   // position entendue
export function fondre() { if (source) { const s = source; source = null; maitre.gain.setTargetAtTime(0, ctx.currentTime, .15); setTimeout(() => { try { s.stop(); } catch { /* déjà arrêté */ } s.disconnect(); maitre.gain.value = 1; }, 700); } }
export const muet = v => { if (ctx) v ? ctx.suspend() : ctx.resume(); };
export function fanfare(grave) {                 // petit jingle : gain, achat, trophée
  if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime; (grave ? [523, 659] : [523, 659, 784, 1047]).forEach((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t + i * .07); g.gain.linearRampToValueAtTime(.22, t + i * .07 + .01); g.gain.exponentialRampToValueAtTime(.001, t + i * .07 + .3); o.connect(g).connect(ctx.destination); o.start(t + i * .07); o.stop(t + i * .07 + .32); });
}
export const actif = () => ctx && ctx.state === 'running';

export function analyser() {
  if (!analyseur) return niveaux;
  analyseur.getByteFrequencyData(bins);
  const bornes = [1, 2, 4, 7, 12, 20, 34, 60, 110];
  for (let k = 0; k < 8; k++) { let s = 0; for (let i = bornes[k]; i < bornes[k + 1]; i++) s += bins[i];
    niveaux[k] = Math.pow(s / (bornes[k + 1] - bornes[k]) / 255, 2.2) * 1.15; }
  return niveaux;
}
export function pasFrappe(droite, force) {
  if (!ctx) return;
  const t = ctx.currentTime, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = bruit; f.type = 'bandpass'; f.frequency.value = droite ? 2500 : 1900; f.Q.value = .8;
  g.gain.setValueAtTime(force, t); g.gain.exponentialRampToValueAtTime(.001, t + .07);
  s.connect(f).connect(g).connect(ctx.destination); s.start(t);
}
export function toc(quand, aigu) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.value = aigu ? 1400 : 950; g.gain.setValueAtTime(.5, quand); g.gain.exponentialRampToValueAtTime(.001, quand + .07);
  o.connect(g).connect(ctx.destination); o.start(quand); o.stop(quand + .08); return o;
}
export const maintenant = () => ctx.currentTime;
export const entendu = ms => horloge(ms) - latence();
