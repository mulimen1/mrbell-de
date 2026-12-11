// BWL-Duell: Benachrichtigung, wenn der Gegner gespielt hat (Web-Push).
// Das Abo (Endpunkt + Schlüssel des Browsers) wird mit jedem Duell-Aufruf mitgeschickt (duellkern.js) und im Duell gespeichert;
// ein Skript auf dem Server (/opt/duell/push.py) schickt die Nachricht, sobald du dran bist.
import { h, ico, ls, toast } from './util.js';
import { L } from './i18n.js';
import { call, store, PUSH } from './duellkern.js';

const VAPID = 'BD45AwIxRLIjEf3HRJHuxJM4dbGozIs1a6YcXm0kM78kvxX86ILnxPtqw1UvNaDgscFzSn4_c_OBjIWD1qzbIYo';
const ios = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export const kannPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && window.isSecureContext;
const b64 = s => { const p = '='.repeat((4 - s.length % 4) % 4); const r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, c => c.charCodeAt(0)); };

const aktiv = reg => reg.active ? Promise.resolve() : new Promise(r => { const w = reg.installing || reg.waiting; if (!w) return r(); w.addEventListener('statechange', () => { if (w.state === 'activated') r(); }); setTimeout(r, 8000); });
async function registrieren() {
  try { return await navigator.serviceWorker.register('/sw.js', { scope: '/' }); }
  catch (e) { return navigator.serviceWorker.register('/tutor/sw.js', { scope: '/tutor/' }); }
}
export async function abonnieren() {
  // Erst fragen (direkt im Klick – Safari und Firefox wollen das so), dann Service Worker und Abo
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw Object.assign(new Error(L('Benachrichtigungen sind nicht erlaubt.', 'Notifications are not allowed.')), { code: perm });
  const reg = await registrieren();
  await aktiv(reg);
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(VAPID) });
  const j = sub.toJSON(); const pu = { endpoint: j.endpoint, keys: { p256dh: j.keys.p256dh, auth: j.keys.auth } };
  ls.set(PUSH, pu);
  // In allen laufenden Duellen hinterlegen
  await Promise.all(Object.entries(store()).filter(([, x]) => x.tok && !x.fertig).slice(0, 12).map(([c, x]) => call('tick', { code: c, tok: x.tok }).catch(() => {})));
  return pu;
}

// Knopf im Warte-Zustand: „Benachrichtigen, wenn X gespielt hat“
export function pushKnopf(slot, code, wer) {
  if (!kannPush()) {
    if (ios() && !standalone()) slot.replaceChildren(h('small', { class: 'dx-fine' }, L('Tipp: Über „Teilen → Zum Home-Bildschirm“ bekommst du auf dem iPhone eine Nachricht, wenn du dran bist.', 'Tip: Use “Share → Add to Home Screen” to get notified on iPhone when it’s your turn.')));
    return;
  }
  const an = () => slot.replaceChildren(h('span', { class: 'dx-pon' }, h('span', { html: ico('bell') }), wer ? L(`Wir sagen dir Bescheid, sobald ${wer} gespielt hat`, `We’ll let you know once ${wer} has played`) : L('Wir sagen dir Bescheid, sobald dein Gegner gespielt hat', 'We’ll let you know once your opponent has played')));
  if (Notification.permission === 'granted' && ls.get(PUSH, null)) { an(); return; }
  if (Notification.permission === 'denied') { slot.replaceChildren(h('small', { class: 'dx-fine' }, L('Benachrichtigungen sind in deinem Browser für BWL Max blockiert.', 'Notifications are blocked for BWL Max in your browser.'))); return; }
  const b = h('button', { class: 'dx-pbtn', type: 'button', onclick: async () => {
    b.disabled = true;
    try { await abonnieren(); try { window.BM && window.BM.track('Duell', 'Push an'); } catch (e) {} an(); toast(L('Benachrichtigung ist an.', 'Notifications are on.')); }
    catch (e) { b.disabled = false; if (e.code === 'denied') pushKnopf(slot, code, wer); else toast(e.message || L('Das hat nicht geklappt.', 'That didn’t work.')); }
  } }, h('span', { html: ico('bell') }), wer ? L(`Benachrichtigen, wenn ${wer} gespielt hat`, `Notify me when ${wer} has played`) : L('Benachrichtigen, wenn mein Gegner gespielt hat', 'Notify me when my opponent has played'));
  slot.replaceChildren(b);
}
