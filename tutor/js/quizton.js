// Quizmusik fürs Tagesduell – komplett im Browser erzeugt (Web Audio, keine Musikdateien, keine Lizenzen).
// Spannungs-Loop während der Fragen (Bass, Beat, Arpeggio), in den letzten Sekunden schneller mit Ticken,
// dazu kurze Klänge: richtig, falsch, Rundenstart, Sieg, Niederlage. Ton an/aus merkt sich der Browser („bm.ton“).
import { ls } from './util.js';

let ctx = null, master = null, musik = null, timer = 0, schritt = 0, naechste = 0, spannung = false, laeuft = false;
export const tonAn = () => ls.get('bm.ton', 'an') !== 'aus';
export function setTon(an) { ls.set('bm.ton', an ? 'an' : 'aus'); if (!an) stop(); if (master) master.gain.setTargetAtTime(an ? 0.9 : 0, ctx.currentTime, 0.05); }
function init() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return true; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
  try { ctx = new AC(); } catch (e) { return false; }
  master = ctx.createGain(); master.gain.value = tonAn() ? 0.9 : 0;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 4;
  master.connect(comp); comp.connect(ctx.destination);
  musik = ctx.createGain(); musik.gain.value = 0.0; musik.connect(master);
  return true;
}
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
function ton(t, note, dauer, { typ = 'triangle', vol = 0.2, ziel = musik, glide = 0, att = 0.005 } = {}) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = typ; o.frequency.setValueAtTime(hz(note), t); if (glide) o.frequency.exponentialRampToValueAtTime(hz(note + glide), t + dauer);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  o.connect(g); g.connect(ziel); o.start(t); o.stop(t + dauer + 0.02);
}
let rauschBuf = null;
function rauschen(t, dauer, { vol = 0.08, hp = 7000, ziel = musik } = {}) {
  if (!rauschBuf) { rauschBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate); const d = rauschBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = rauschBuf; f.type = 'highpass'; f.frequency.value = hp;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
  s.connect(f); f.connect(g); g.connect(ziel); s.start(t); s.stop(t + dauer + 0.02);
}
function kick(t) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14); g.gain.setValueAtTime(0.55, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18); o.connect(g); g.connect(musik); o.start(t); o.stop(t + 0.2); }

// Loop: a-Moll, 4 Takte (Am – F – C – E), 16tel-Raster
const BASS = [45, 41, 48, 40], ARP = [[57, 60, 64, 69], [53, 57, 60, 65], [55, 60, 64, 67], [52, 56, 59, 64]];
function plane() {
  const bpm = spannung ? 138 : 112, s16 = 60 / bpm / 4;
  while (naechste < ctx.currentTime + 0.12) {
    const t = naechste, st = schritt % 64, takt = Math.floor(st / 16), i = st % 16;
    if (i % 4 === 0) kick(t);
    if (i % 2 === 0) rauschen(t, 0.04, { vol: i % 4 === 2 ? 0.07 : 0.035 });
    if (spannung && i % 2 === 1) rauschen(t, 0.03, { vol: 0.05, hp: 9000 });
    if (i === 0 || i === 6 || i === 10) ton(t, BASS[takt], s16 * 3.2, { typ: 'sawtooth', vol: 0.09 });
    if (i % 2 === 0) ton(t, ARP[takt][(i / 2) % 4] + (st >= 32 && i >= 8 ? 12 : 0), s16 * 1.6, { typ: 'square', vol: 0.028 });
    if (spannung && i % 4 === 0) ton(t, 93, 0.03, { typ: 'square', vol: 0.05, ziel: master });   // Ticken
    naechste += s16; schritt++;
  }
}
export function start() {
  if (!tonAn() || !init()) return;
  if (laeuft) return; laeuft = true; spannung = false; schritt = 0; naechste = ctx.currentTime + 0.06;
  musik.gain.cancelScheduledValues(ctx.currentTime); musik.gain.setTargetAtTime(0.75, ctx.currentTime, 0.4);
  clearInterval(timer); timer = setInterval(() => { if (document.hidden) return; plane(); }, 40);
}
export function stop() {
  laeuft = false; clearInterval(timer);
  if (ctx && musik) { musik.gain.cancelScheduledValues(ctx.currentTime); musik.gain.setTargetAtTime(0, ctx.currentTime, 0.15); }
}
export function setSpannung(an) { spannung = !!an; }
export function sfx(art) {
  if (!tonAn() || !init()) return;
  const t = ctx.currentTime + 0.01, z = master;
  if (art === 'richtig') { ton(t, 76, 0.16, { typ: 'square', vol: 0.12, ziel: z }); ton(t + 0.09, 83, 0.28, { typ: 'square', vol: 0.12, ziel: z }); ton(t + 0.09, 88, 0.3, { typ: 'triangle', vol: 0.1, ziel: z }); }
  else if (art === 'falsch') { ton(t, 52, 0.32, { typ: 'sawtooth', vol: 0.12, ziel: z, glide: -5 }); ton(t, 47, 0.34, { typ: 'square', vol: 0.06, ziel: z, glide: -5 }); }
  else if (art === 'runde') { rauschen(t, 0.5, { vol: 0.18, hp: 1200, ziel: z }); [60, 64, 67, 72].forEach((n, i) => ton(t + i * 0.07, n, 0.2, { typ: 'square', vol: 0.07, ziel: z })); }
  else if (art === 'gegner') ton(t, 71, 0.12, { typ: 'triangle', vol: 0.08, ziel: z });
  else if (art === 'sieg') { [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => ton(t + i * 0.09, n, 0.35, { typ: 'square', vol: 0.08, ziel: z })); ton(t + 0.7, 84, 0.9, { typ: 'triangle', vol: 0.12, ziel: z }); ton(t + 0.7, 88, 0.9, { typ: 'triangle', vol: 0.1, ziel: z }); }
  else if (art === 'niederlage') [67, 64, 60, 55].forEach((n, i) => ton(t + i * 0.18, n, 0.3, { typ: 'triangle', vol: 0.1, ziel: z }));
  else if (art === 'zeit') ton(t, 45, 0.5, { typ: 'sawtooth', vol: 0.12, ziel: z, glide: -7 });
}
// Ton-Knopf (Lautsprecher) – fürs Tagesduell
export function tonKnopf(cls = 'td-ton') {
  const b = document.createElement('button'); b.type = 'button'; b.className = cls;
  const mal = () => { const an = tonAn(); b.setAttribute('aria-label', an ? 'Ton aus' : 'Ton an'); b.title = an ? 'Ton aus' : 'Ton an';
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/>${an ? '<path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' : '<path d="M16 9.5l5 5M21 9.5l-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'}</svg>`; };
  b.onclick = () => { const an = !tonAn(); setTon(an); if (an && b.dataset.laeuft === '1') start(); mal(); };
  mal(); return b;
}
