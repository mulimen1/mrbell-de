// BWL-Duell – gemeinsamer Kern (klein): Server-Aufruf, eigene Duelle merken, Figuren zeichnen.
// Genutzt von duell.js (Spiel) und duellteaser.js (Werbekarte auf Heute und in Lernen) – ohne den großen Fragenpool.
import { ls } from './util.js';
import { L } from './i18n.js';
import { face, fillAcc, dressFace, colorFx } from './face.js';
import { getAccount } from './api.js';

const URL_ = window.TUTOR_DUELL || 'https://hub.mrbell.de/n8n/webhook/tutor-duell-3f9a1c';
export const KEY = 'tutor.duelle', EIGEN = 'tutor.duellEigen', PUSH = 'tutor.duellPush';
export const dkey = () => new Date().toLocaleDateString('sv-SE');
export const pro = () => !!(getAccount() && getAccount().pro);
// Mein-Stoff-Duell: ohne Ticket eins pro Tag
export const eigenFrei = () => pro() || ls.get(EIGEN, '') !== dkey();

// ---------- Server ----------
export async function call(op, b = {}) {
  let r, j = null;
  let fig = null; try { const W = await import('./wardrobe.js'); fig = W.myFig(); } catch (e) {}
  const pu = op === 'offen' || String(op).startsWith('pool') ? null : ls.get(PUSH, null);   // Push-Abo (duellpush.js) – im Duell gespeichert
  try { r = await fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op, fig, ...(pu ? { pu } : {}), ...b }) }); }
  catch (e) { throw new Error(L('Keine Verbindung. Prüfe dein Internet und versuche es nochmal.', 'No connection. Check your internet and try again.')); }
  try { j = await r.json(); } catch (e) {}
  if (!j) throw new Error(L('Das Duell ist gerade nicht erreichbar. Versuche es gleich nochmal.', 'The duel is unavailable right now. Try again shortly.'));
  if (!j.ok) throw Object.assign(new Error(j.message || L('Das hat nicht geklappt.', 'That didn’t work.')), { code: j.error });
  return j;
}
// ---------- Eigene Duelle (im Browser, mit Konto auch im Konto) ----------
export const store = () => ls.get(KEY, {}) || {};
export function remember(code, patch) {
  const all = store(); all[code] = Object.assign({ t: Date.now() }, all[code] || {}, patch, { u: Date.now() });
  const ks = Object.keys(all).sort((a, b) => (all[b].u || 0) - (all[a].u || 0)).slice(0, 30); const o = {}; ks.forEach(k => { o[k] = all[k]; }); ls.set(KEY, o);
  if (getAccount()) import('./me.js').then(M => M.updateMe(m => { m.duelle = o; }, { quiet: true })).catch(() => {});
}
export function mergeFromAccount() {
  return import('./me.js').then(M => { const m = M.getMe && M.getMe(); const r = (m && m.duelle) || {}; const all = store(); let ch = false; for (const [c, x] of Object.entries(r)) if (!all[c] || (x.u || 0) > (all[c].u || 0)) { all[c] = x; ch = true; } if (ch) ls.set(KEY, all); }).catch(() => {});
}
// ---------- Figuren: jeder Spieler mit seinem Max/seiner Marie ----------
export function figFace(el, fig, o = {}) {
  const f = fig || {};
  el.classList.add('dx-fig', 'wd-own');
  for (const k of ['style', 'hair', 'head', 'eyes', 'neck', 'face', 'shirt']) { const val = f[k]; if (val) el.dataset['mx' + k] = val; else delete el.dataset['mx' + k]; }
  if (!f.head) el.dataset.mxhead = 'none';
  if (f.hair && /^c-[0-9a-f]{6}$/i.test(f.hair)) colorFx(f.hair.slice(2));
  if (f.top && /^c-[0-9a-f]{6}$/i.test(f.top)) colorFx(f.top.slice(2));
  const fc = face(el, { who: f.p === 'marie' ? 'marie' : 'max', follow: !!o.follow });
  try { fillAcc(el); dressFace(el, f.top || 'std'); } catch (e) {}
  return fc;
}
export async function myFigNow() { try { const W = await import('./wardrobe.js'); return W.myFig(); } catch (e) { return { p: 'max' }; } }
// Klick auf eine Benachrichtigung bei offener App: der Service Worker (sw.js) schickt die Adresse des Duells
try { navigator.serviceWorker && navigator.serviceWorker.addEventListener('message', e => { const u = e.data && e.data.bmNav; if (u && typeof u === 'string') { try { const x = new URL(u); if (x.origin === location.origin && x.hash) location.hash = x.hash; } catch (er) {} } }); } catch (e) {}
