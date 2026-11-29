// Cloudflare Turnstile: unsichtbarer Bot-Check vor allem, was eine Mail verschickt (Konto erstellen, Passwort neu, Code erneut).
// Echte Nutzer sehen meist nichts – nur bei Verdacht erscheint ein kleines Kästchen zum Anklicken.
// Lädt das Skript nicht (Werbeblocker, Netz), geht es ohne Token weiter – dann entscheidet der Server.
const SITE_KEY = '0x4AAAAAAFiffux79CZmPIES';
let loading = null;
function load() {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!loading) loading = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.async = true;
    s.onload = () => (window.turnstile ? res(window.turnstile) : rej(new Error('ts')));
    s.onerror = () => { loading = null; rej(new Error('ts')); };
    document.head.appendChild(s);
  });
  return loading;
}
// Vorladen, sobald ein Formular aufgeht – dann ist der Check beim Klick schon fertig
export function preload() { load().catch(() => {}); }

// Frisches Einmal-Token. host: Element im Formular, in dem das Kästchen bei Bedarf erscheint.
// Fehler beim Check (Netz, kurzer Cloudflare-Aussetzer) lässt Turnstile selbst neu versuchen – erst nach mehreren
// Fehlschlägen geben wir auf (vorher: beim ersten Fehler sofort leeres Token → Server lehnt ab → „Sicherheitscheck hat nicht geklappt“).
const tr = (e, d) => { try { window.BM && window.BM.track(e, d); } catch (x) {} };
export async function token(host) {
  let ts;
  try { ts = await load(); } catch (e) { tr('Sicherheitscheck', 'skript-fehlt'); return ''; }
  return new Promise(resolve => {
    let id = null, done = false, fehler = 0;
    const fin = v => { if (done) return; done = true; clearTimeout(tm); try { if (id !== null) ts.remove(id); } catch (e) {} resolve(v || ''); };
    // Braucht jemand die Klick-Aufgabe, hat er dafür bis zu 2 Minuten
    const tm = setTimeout(() => { tr('Sicherheitscheck', 'zeit'); fin(''); }, 120000);
    try {
      id = ts.render(host, {
        sitekey: SITE_KEY, appearance: 'interaction-only', execution: 'render', retry: 'auto', 'retry-interval': 1500, 'refresh-expired': 'auto', 'refresh-timeout': 'auto',
        language: document.documentElement.lang === 'en' ? 'en' : 'de',
        callback: t => fin(t),
        'error-callback': code => { fehler++; tr('Sicherheitscheck', 'fehler-' + code); if (fehler >= 4) fin(''); return true; },   // retry: 'auto' versucht es selbst erneut
        'unsupported-callback': () => { tr('Sicherheitscheck', 'browser'); fin(''); }
      });
    } catch (e) { fin(''); }
  });
}
// Anfrage mit Check: lehnt der Server das Token ab (abgelaufen, Aussetzer), einmal still mit frischem Token wiederholen
const checkFehler = e => /sicherheits|captcha|turnstile|security check/i.test(String((e && e.message) || '') + ' ' + String((e && e.code) || ''));
export async function mitCheck(host, fn) {
  try { return await fn(await token(host)); }
  catch (e) { if (!checkFehler(e)) throw e; tr('Sicherheitscheck', 'nochmal'); return await fn(await token(host)); }
}
