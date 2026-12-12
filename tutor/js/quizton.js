// Quizmusik fürs Tagesduell – komplett im Browser erzeugt (Web Audio, keine Musikdateien, keine Lizenzen).
// Ruhiger Lo-Fi-Loop während der Fragen (E-Piano-Akkorde, weicher Beat, sparsame Melodie), in den letzten Sekunden etwas schneller mit leisem Ticken,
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
  musik = ctx.createGain(); musik.gain.value = 0.0;
  filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 2300; filt.Q.value = 0.6;   // warm, nicht schrill
  musik.connect(filt); filt.connect(master);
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
function kick(t, vol = 0.32) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(115, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.16); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26); o.connect(g); g.connect(musik); o.start(t); o.stop(t + 0.3); }
// weiche Snare/Rim: gefiltertes Rauschen (Bandpass)
function rim(t, vol = 0.05) {
  if (!rauschBuf) rauschen(t, 0.001, { vol: 0.0001 });
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = rauschBuf; f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 0.9;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  s.connect(f); f.connect(g); g.connect(musik); s.start(t); s.stop(t + 0.14);
}
// warmer E-Piano-Akkord: je Ton zwei leicht verstimmte Sinus-/Dreieck-Stimmen, weicher Einsatz
function akkord(t, noten, dauer, vol = 0.026) {
  for (const n of noten) for (const [typ, cent] of [['sine', -6], ['triangle', 6]]) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = typ; o.frequency.setValueAtTime(hz(n), t); o.detune.value = cent;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.06); g.gain.exponentialRampToValueAtTime(vol * 0.55, t + dauer * 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    o.connect(g); g.connect(musik); o.start(t); o.stop(t + dauer + 0.05);
  }
}
let filt = null;
// Lo-Fi-Loop zum Nachdenken: Fmaj7 – Em7 – Dm7 – Cmaj7, ruhiger Beat, sparsame Melodie; in den letzten Sekunden etwas schneller
const AKK = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]], BASS = [41, 40, 38, 36];
const MEL = [[72, -1, -1, 69, -1, 67, -1, -1], [-1, 67, -1, 64, -1, -1, 62, -1], [65, -1, -1, 62, -1, 60, -1, -1], [-1, 64, -1, 67, -1, -1, 64, -1]];
function plane() {
  const bpm = spannung ? 100 : 84, s16 = 60 / bpm / 4;
  if (filt) filt.frequency.setTargetAtTime(spannung ? 4200 : 2300, ctx.currentTime, 0.4);
  while (naechste < ctx.currentTime + 0.15) {
    const st = schritt % 64, takt = Math.floor(st / 16), i = st % 16;
    const t = naechste + (i % 2 === 1 ? s16 * 0.16 : 0);   // leichter Swing
    if (i === 0 || i === 10) kick(t, i === 0 ? 0.32 : 0.22);
    if (i === 4 || i === 12) rim(t, 0.05);
    if (i % 2 === 0 || spannung) rauschen(t, 0.035, { vol: i % 4 === 2 ? 0.022 : 0.013, hp: 8500 });
    if (i === 0) akkord(t, AKK[takt], s16 * 16);
    if (i === 0 || i === 7) ton(t, BASS[takt], s16 * (i === 0 ? 6 : 4), { typ: 'sine', vol: 0.13, att: 0.02 });
    if (i % 2 === 0) { const n = MEL[takt][i / 2]; if (n > 0 && (schritt % 128) >= 64) ton(t, n, s16 * 3, { typ: 'triangle', vol: 0.03, att: 0.01 }); }
    if (spannung && i % 4 === 0) ton(t, 88, 0.025, { typ: 'sine', vol: 0.025, ziel: master });   // leises Ticken
    naechste += s16; schritt++;
  }
}
export function start() {
  if (!tonAn() || !init()) return;
  if (laeuft) return; laeuft = true; spannung = false; schritt = 0; naechste = ctx.currentTime + 0.06;
  musik.gain.cancelScheduledValues(ctx.currentTime); musik.gain.setTargetAtTime(0.6, ctx.currentTime, 0.6);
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
  if (art === 'richtig') { ton(t, 76, 0.16, { typ: 'triangle', vol: 0.12, ziel: z }); ton(t + 0.09, 83, 0.28, { typ: 'triangle', vol: 0.12, ziel: z }); ton(t + 0.09, 88, 0.3, { typ: 'triangle', vol: 0.1, ziel: z }); }
  else if (art === 'falsch') { ton(t, 52, 0.32, { typ: 'triangle', vol: 0.12, ziel: z, glide: -5 }); ton(t, 47, 0.34, { typ: 'triangle', vol: 0.06, ziel: z, glide: -5 }); }
  else if (art === 'runde') { rauschen(t, 0.5, { vol: 0.18, hp: 1200, ziel: z }); [60, 64, 67, 72].forEach((n, i) => ton(t + i * 0.07, n, 0.2, { typ: 'triangle', vol: 0.07, ziel: z })); }
  else if (art === 'gegner') ton(t, 71, 0.12, { typ: 'triangle', vol: 0.08, ziel: z });
  else if (art === 'sieg') { [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => ton(t + i * 0.09, n, 0.35, { typ: 'triangle', vol: 0.08, ziel: z })); ton(t + 0.7, 84, 0.9, { typ: 'triangle', vol: 0.12, ziel: z }); ton(t + 0.7, 88, 0.9, { typ: 'triangle', vol: 0.1, ziel: z }); }
  else if (art === 'niederlage') [67, 64, 60, 55].forEach((n, i) => ton(t + i * 0.18, n, 0.3, { typ: 'triangle', vol: 0.1, ziel: z }));
  else if (art === 'zeit') ton(t, 45, 0.5, { typ: 'triangle', vol: 0.12, ziel: z, glide: -7 });
}
// Ton-Knopf (Lautsprecher) – fürs Tagesduell
export function tonKnopf(cls = 'td-ton') {
  const b = document.createElement('button'); b.type = 'button'; b.className = cls;
  const mal = () => { const an = tonAn(); b.setAttribute('aria-label', an ? 'Ton aus' : 'Ton an'); b.title = an ? 'Ton aus' : 'Ton an';
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/>${an ? '<path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' : '<path d="M16 9.5l5 5M21 9.5l-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'}</svg>`; };
  b.onclick = () => { const an = !tonAn(); setTon(an); if (an && b.dataset.laeuft === '1') start(); mal(); };
  mal(); return b;
}
