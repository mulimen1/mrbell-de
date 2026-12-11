// BWL Max – Service Worker nur für Benachrichtigungen (BWL-Duell: „Du bist dran“).
// Kein Fetch-Handler, kein Cache: die App lädt wie immer direkt vom Netz.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'BWL Max', {
    body: d.body || '',
    icon: '/tutor/img/max-face-logo.png',
    badge: '/tutor/img/max-face-logo.png',
    tag: d.tag || 'bwlmax',
    renotify: true,
    data: { url: d.url || '/#/app/duell' }
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  // Nur den Teil nach # übernehmen und auf der eigenen Adresse öffnen (bwlmax.de leitet auf www weiter)
  const ziel = new URL((e.notification.data && e.notification.data.url) || '/#/app/duell', self.location.origin);
  const url = self.location.origin + '/' + (ziel.hash || '#/app/duell');
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) {
      if (new URL(c.url).origin === self.location.origin) { c.postMessage({ bmNav: url }); return c.focus(); }
    }
    return self.clients.openWindow(url);
  }));
});
