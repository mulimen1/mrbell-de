// BWL Max — Cookie-Banner & Analyse (nur mit Einwilligung). Eigenständig, ohne Abhängigkeiten.
// Gezählt werden nur Ereignisse (z. B. „Quiz erstellt“), nie Inhalte. Ohne Einwilligung wird nichts gesetzt und nichts gesendet.
(function () {
  if (window.BM) return;
  // Google-Ads-/Themen-Landung (?thema=, gclid, utm): schmale Cookie-Leiste am Laptop – Startseite behält das normale Banner
  try { if (/[?&](thema|gclid|gbraid|wbraid|utm_source)=/.test(location.search) || sessionStorage.getItem('bm.adland')) { sessionStorage.setItem('bm.adland', '1'); document.documentElement.classList.add('bm-adland'); } } catch (e) {}
  // Kam dieser Besuch über eine Google-Anzeige? (nur ein Ja/Nein für die Statistik, keine Kennung)
  var GADS = false; try { var q = location.search; if (/[?&](gclid|gbraid|wbraid)=/.test(q) || /[?&]utm_source=(google|gads)(&|$)/i.test(q) && /[?&]utm_medium=[^&]*(cpc|paid|ads)/i.test(q)) sessionStorage.setItem('bm.gads', '1'); GADS = sessionStorage.getItem('bm.gads') === '1'; } catch (e) {}
  var KEY = 'bm.consent', EN = /^en/.test(document.documentElement.lang || '');
  var T = function (de, en) { return EN ? en : de; };
  var get = function () { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  var set = function (v) { try { localStorage.setItem(KEY, v); } catch (e) {} };
  var hasCookie = function () { return /(?:^|;\s*)bm_analyse=a[0-9a-f]{12}/.test(document.cookie); };
  var sec = location.protocol === 'https:' ? '; Secure' : '';
  function setCookie() { var id = 'a'; var r = new Uint8Array(6); crypto.getRandomValues(r); for (var i = 0; i < 6; i++) id += ('0' + r[i].toString(16)).slice(-2); document.cookie = 'bm_analyse=' + id + '; Max-Age=31536000; Path=/; SameSite=Lax' + sec; }
  function delCookie() { document.cookie = 'bm_analyse=; Max-Age=0; Path=/; SameSite=Lax' + sec; }
  var ok = function () { return get() === 'ja' && hasCookie(); };
  // Seite ohne Skript-IDs (Skript-Kennungen fallen raus)
  function seite() { var p = location.pathname.replace(/^\/tutor\/?/, '/'); var h = location.hash.replace(/^#\/?/, '').split('/'); if (h[0] === 'app') { if (h[1] && !/^(neu|trainer)$/.test(h[1])) h[1] = 'skript'; return (p + '#/' + h.slice(0, 3).join('/')).slice(0, 60); } return p.slice(0, 60); }
  // ---------- Google Ads: Conversion-Messung (nur mit Einwilligung) ----------
  // id = Conversion-ID (AW-…), signup/ask = Conversion-Labels. Leer = aus. Gemeldet werden nur zwei Ereignisse, nie Inhalte.
  var ADS = { id: 'AW-18519363266', signup: 'CzMLCK-Jp6MdEMKd3P5E', ask: '4QdyCJOUr6MdEMKd3P5E' };
  var firstUrl = location.href;
  // Einstieg über Anzeige/Themen-Link merken (für diesen Besuch): dann keine Nebenbei-Meldungen wie „In der Bibliothek gespeichert“
  try { if (/[?&](thema|gclid|gbraid|wbraid)=/.test(location.search)) sessionStorage.setItem('bm.adEntry', '1'); } catch (e) {}   // Einstiegs-URL mit Klick-Kennung (gclid) merken, bevor die App die Adresse ändert
  function ads() {
    if (!ADS.id || !ok() || window.gtag) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', ADS.id, { page_location: firstUrl });
    var s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ADS.id); document.head.appendChild(s);
  }
  function conv(label) { if (!ADS.id || !label || !ok()) return; ads(); try { window.gtag('event', 'conversion', { send_to: ADS.id + '/' + label }); } catch (e) {} }
  var sent = {};
  // Ohne Einwilligung: nur die reine Anzahl dieser Trichter-Schritte – ohne Cookie, ohne Kennung, ohne Ort
  var ANON = ['Mini-Check BWL Max erkunden', 'Mini-Check Auflösung geklickt', 'Google-Knopf fehlt', 'Mini-Check Klausuraufgaben', 'Führung gestartet', 'Führung abgeschlossen', 'Führung abgebrochen', 'Max gefragt', 'Anmeldefenster gesehen', 'Anmeldung begonnen', 'Konto erstellt', 'Klausurpfad geklickt', 'Anmeldepflicht', 'Tafel 30 s offen', 'Tafel zu Ende gelesen', 'Verlassen-Hinweis', 'Rückkehrer-Hinweis', 'Rückkehrer-Hinweis geklickt', 'Lernseite geöffnet', 'Lernseite Karte', 'Lernseite Verlassen-Hinweis', 'Mini-Check geprüft', 'Mini-Check angeklickt', 'Länger als 30 Sekunden', 'Gehirn-Seite geöffnet', 'Design-Feedback', 'Design gewechselt'];
  function track(ereignis, detail, once) {
    try { srcStep(ereignis, detail); } catch (e) {}
    if (!ok()) {
      if (ANON.indexOf(ereignis) < 0 || /(?:^|;\s*)mb_intern=1/.test(document.cookie)) return;
      try { fetch('/bm', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify({ ereignis: ereignis, detail: String(detail || '').slice(0, 30), seite: '/', ads: GADS ? 1 : 0 }), keepalive: true, credentials: 'omit' }).catch(function () {}); } catch (e) {}
      return;
    }
    if (ereignis === 'Konto erstellt') conv(ADS.signup);
    if (ereignis === 'Max gefragt') { var fk = 'bm.ads.ask'; var done = false; try { done = !!localStorage.getItem(fk); } catch (e) {} if (!done) { try { localStorage.setItem(fk, '1'); } catch (e) {} conv(ADS.ask); } }
    var k = ereignis + '|' + (detail || ''); if (once && sent[k]) return; sent[k] = 1;
    var body = JSON.stringify({ ereignis: String(ereignis).slice(0, 40), detail: String(detail || '').slice(0, 60), seite: seite(), ads: GADS ? 1 : 0 });
    try { fetch('/bm', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: body, keepalive: true, credentials: 'same-origin' }).catch(function () {}); } catch (e) {}
  }

  // ---------- Banner ----------
  var css = '.bmc{position:fixed;z-index:120;left:20px;bottom:20px;width:min(400px,calc(100vw - 32px));background:var(--panel,#0b0b0c);color:var(--ink,#f5f5f5);border:1px solid var(--line2,#2e2e33);border-radius:22px;padding:20px 20px 18px;box-shadow:0 30px 80px -20px rgba(0,0,0,.55),0 2px 6px rgba(0,0,0,.2);font:400 14.5px/1.5 Geist,-apple-system,"Segoe UI",Helvetica,Arial,sans-serif;animation:bmcin .6s cubic-bezier(.16,1,.3,1) both}'
    + '.bmc.out{animation:bmcout .32s cubic-bezier(.4,0,1,1) forwards}'
    + '@keyframes bmcin{from{opacity:0;transform:translateY(16px) scale(.97)}}@keyframes bmcout{to{opacity:0;transform:translateY(12px) scale(.97)}}'
    + '.bmc h3{margin:0 0 6px;font-size:16px;letter-spacing:-.01em;font-weight:700}.bmc p{margin:0 0 14px;color:var(--ink2,#d4d4d8)}.bmc p a{color:inherit;text-underline-offset:3px}'
    + '.bmc .r{display:grid;grid-template-columns:1fr 1fr;gap:8px}.bmc button{height:44px;border-radius:999px;font:650 14px Geist,-apple-system,sans-serif;cursor:pointer;border:1px solid var(--line2,#2e2e33);background:transparent;color:inherit;transition:transform .15s,filter .15s}'
    + '.bmc button:active{transform:scale(.97)}.bmc button.y{background:var(--inv,#f5f5f5);color:var(--onInv,#000);border-color:var(--inv,#f5f5f5)}.bmc button:hover{filter:brightness(1.08)}'
    + '.bmc .s{display:none}.bmc.bmc-dk{padding:14px 16px}.bmc.bmc-dk h3,.bmc.bmc-dk .l{display:none}.bmc.bmc-dk .s{display:inline}.bmc.bmc-dk p{margin:0 0 10px;font-size:13.5px}.bmc.bmc-dk button{height:38px}'
    // Handy: schmale Leiste unten (über der Navigationsleiste), ein, zwei Zeilen Text + zwei gleich große Knöpfe
    + '@media(max-width:600px),(pointer:coarse) and (max-height:500px){.bmc{left:12px;right:12px;bottom:calc(8px + env(safe-area-inset-bottom,0px));width:auto;max-width:560px;margin:0 auto;padding:18px 16px 16px;border-radius:22px;font-size:14px;line-height:1.45}'
    + 'html.m-boardpage .bmc{bottom:calc(84px + env(safe-area-inset-bottom,0px))!important}.bmc p{margin:0 0 14px;color:var(--ink2,#d4d4d8)}.bmc .r{gap:6px}.bmc button{height:44px;font-size:14px;white-space:nowrap;padding:0 8px}}'
    // Laptop: schmale Leiste unten links (rechts sitzt Max) (über der Tafel, nie über dem Eingabefeld) – eine Zeile Text, zwei kleine Knöpfe
    + '@media(min-width:601px) and (pointer:fine){html.bm-adland .bmc,html.bm-adland .bmc.bmc-dk{left:20px;right:auto;bottom:16px!important;width:auto;max-width:min(640px,calc(100vw - 120px));display:flex;align-items:center;gap:14px;padding:8px 8px 8px 18px;border-radius:999px;font-size:13px;line-height:1.35}'
    + 'html.bm-adland .bmc h3,html.bm-adland .bmc .l,html.bm-adland .bmc.bmc-dk h3,html.bm-adland .bmc.bmc-dk .l{display:none}html.bm-adland .bmc .s,html.bm-adland .bmc.bmc-dk .s{display:inline}html.bm-adland .bmc p,html.bm-adland .bmc.bmc-dk p{margin:0;font-size:13px;flex:1;min-width:0}'
    + 'html.bm-adland .bmc .r{display:flex;gap:6px;flex:none}html.bm-adland .bmc button,html.bm-adland .bmc.bmc-dk button{height:34px;padding:0 14px;font-size:13px;white-space:nowrap}}'
    + '@media (prefers-reduced-motion:reduce){.bmc,.bmc.out{animation:none}}';
  var box = null;
  function legal() { return /(^|\.)bwlmax\.de$/.test(location.hostname) ? '/datenschutz#analyse' : '/tutor/legal/datenschutz.html#analyse'; }
  function close(v) {
    if (v === 'ja') { if (!hasCookie()) setCookie(); set('ja'); track('Analyse erlaubt'); start(); }
    else { set('nein'); delCookie(); }
    if (box) { var b = box; box = null; b.classList.add('out'); setTimeout(function () { b.remove(); }, 340); }
    document.documentElement.classList.remove('bmc-open');
  }
  function open() {
    if (box) return;
    if (!document.getElementById('bmc-css')) { var s = document.createElement('style'); s.id = 'bmc-css'; s.textContent = css; document.head.appendChild(s); }
    box = document.createElement('div'); box.className = 'bmc'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', T('Cookie-Einstellungen', 'Cookie settings'));
    box.innerHTML = '<h3>' + T('Cookies', 'Cookies') + '</h3>'
      + '<p><span class="l">' + T('BWL Max nutzt Cookies, um anonym zu messen, welche Funktionen genutzt werden – damit Max besser wird – und ob unsere Google-Anzeigen ankommen. Was du schreibst oder hochlädst, fließt da nie ein. ', 'BWL Max uses cookies to measure anonymously which features get used – so Max gets better – and whether our Google ads work. What you type or upload never goes into it. ')
      + '</span><span class="s">' + T('Cookies für Nutzungsstatistik und Anzeigenmessung? Deine Inhalte fließen da nie ein. ', 'Cookies for usage stats and ad measurement? Your content never goes into it. ')
      + '</span><a href="' + legal() + '">' + T('Mehr dazu', 'Learn more') + '</a></p>'
      + '<div class="r"><button type="button" data-v="nein">' + T('Ablehnen', 'Decline') + '</button><button type="button" class="y" data-v="ja">' + T('<span class="l">Cookies akzeptieren</span><span class="s">Akzeptieren</span>', '<span class="l">Accept cookies</span><span class="s">Accept</span>') + '</button></div>';
    box.addEventListener('click', function (e) { var b = e.target.closest('button[data-v]'); if (b) close(b.dataset.v); });
    document.body.appendChild(box); document.documentElement.classList.add('bmc-open');
    place();
  }
  // Handy: über der unteren Navigationsleiste der App (auf der Startseite gibt es keine)
  function place() {
    if (!box) return;
    var bb = document.querySelector('.bbar'), r = bb && bb.getBoundingClientRect();
    var mob = matchMedia('(max-width:600px),(pointer:coarse) and (max-height:500px)').matches;
    // Max-Führung (Leiste unten links) aktiv: Banner wird kompakt und sitzt darüber statt darunter
    var dk = document.querySelector('.mx-dock'), dr = dk && dk.getBoundingClientRect(), dock = !!(dr && dr.height && dr.top < innerHeight && dr.left < 440);
    box.classList.toggle('bmc-dk', dock);
    box.style.bottom = dock ? (innerHeight - dr.top + 10) + 'px' : r && r.height && r.top < innerHeight && mob ? (innerHeight - r.top + 8) + 'px' : '';
  }
  new MutationObserver(function () { if (box) place(); }).observe(document.body || document.documentElement, { childList: true });
  addEventListener('resize', place); addEventListener('hashchange', function () { setTimeout(place, 60); });

  // ---------- automatische Ereignisse (nur mit Einwilligung) ----------
  var started = false;
  function start() {
    if (started || !ok()) return; started = true;
    ads();
    var onScroll = function () {
      var land = document.getElementById('landing'); if (land && land.classList.contains('hidden')) return;
      var h = document.documentElement.scrollHeight - innerHeight; if (h < 200) return;
      var p = scrollY / h;
      if (p >= .5) track('Gescrollt', '50 %', true);
      if (p >= .97) track('Gescrollt', '100 %', true);
    };
    addEventListener('scroll', onScroll, { passive: true });
    var lastTab = '';
    var onHash = function () {
      var h = location.hash.replace(/^#\/?/, '').split('/'); if (h[0] !== 'app') return;
      var tab = h[1] === 'trainer' ? 'trainer' : h[1] && h[1] !== 'neu' ? (h[2] || 'uebersicht') : '';
      if (!tab || tab === lastTab) return; lastTab = tab;
      if (tab === 'trainer') track('Trainer geöffnet'); else track('Bereich geöffnet', tab);
    };
    addEventListener('hashchange', onHash); onHash();
  }

  // ---------- Verhalten je Quelle: Google Ads / Google SEO (Lernseiten) / Startseite ----------
  // Pro Tab einmal festgelegt (beim Landen). Jeder Schritt zählt pro Besuch nur einmal → Zahlen = Besucher, die das gemacht haben.
  // Ohne Kennung und ohne Inhalte: nur „Quelle · Schritt“.
  var SRC = 'Start';
  try {
    SRC = sessionStorage.getItem('bm.src') || '';
    if (!SRC) {
      var pth = location.pathname, qs = location.search;
      // Klick aus einer ChatGPT-Antwort (Links haben ?utm_source=chatgpt.com, sonst der Referrer): eigene Quelle
      var GPT = /[?&]utm_source=[^&]*(chatgpt|openai)/i.test(qs) || /chatgpt\.com|openai\.com/i.test(document.referrer || '');
      SRC = GPT ? 'ChatGPT' : /^\/start\/?$/.test(pth) ? (/[?&]utm_source=youtube(&|$)/i.test(qs) ? 'YouTube' : /[?&]utm_source=reddit(&|$)/i.test(qs) ? 'Reddit' : 'Demo')   // Demo-Landingpage bwlmax.de/start
        : GADS || (/[?&]thema=/.test(qs) && !/[?&]utm_source=seo/.test(qs) && !/^\/(tutor\/)?(lernen|ueber|altklausuren)(\/|$)/.test(pth)) ? 'Ads'
        : /^\/(tutor\/)?(lernen|ueber|altklausuren)(\/|$)/.test(pth) || /[?&]utm_source=seo/.test(qs) ? 'SEO' : 'Start';
      sessionStorage.setItem('bm.src', SRC);
    }
  } catch (e) {}
  var lastStep = 'Gelandet', ended = false;
  function post(ereignis, detail) {
    if (/(?:^|;\s*)mb_intern=1/.test(document.cookie)) return;
    var body = JSON.stringify({ ereignis: String(ereignis).slice(0, 40), detail: String(detail || '').slice(0, 30), seite: seite(), ads: GADS ? 1 : 0, src: SRC });
    try { fetch('/bm', { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: body, keepalive: true, credentials: ok() ? 'same-origin' : 'omit' }).catch(function () {}); } catch (e) {}
  }
  function srcEv(name, step) {
    var k = 'bm.sev.' + name; try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (e) {}
    if (step) lastStep = name;
    post(SRC + ' · ' + name, '');
  }
  var STEP = { 'Tafel 30 s offen': 'Tafel 30 s', 'Tafel zu Ende gelesen': 'Tafel zu Ende', 'Mini-Check angeklickt': 'Mini-Check-Knopf', 'Mini-Check geprüft': 'Mini-Check geprüft',
    'Mini-Check Auflösung geklickt': 'Auflösung geklickt', 'Mini-Check Klausuraufgaben': 'Klausuraufgaben-Knopf', 'Mini-Check BWL Max erkunden': 'BWL Max erkunden', 'Klausurpfad geklickt': 'Klausurpfad',
    'Anmeldefenster gesehen': 'Anmeldefenster', 'Verlassen-Hinweis': 'Verlassen-Fenster', 'Lernseite Verlassen-Hinweis': 'Verlassen-Fenster', 'Anmeldung begonnen': 'Anmeldung begonnen', 'Konto erstellt': 'Konto erstellt',
    'Max gefragt': 'Max gefragt', 'Skript hochgeladen': 'Skript hochgeladen', 'Bereich geöffnet': 'Bereich geöffnet', 'Führung gestartet': 'Führung gestartet', 'Google-Knopf fehlt': 'Google-Knopf fehlt',
    'Demo Skript gewählt': 'Demo Skript gewählt', 'Demo erstellt': 'Demo erstellt', 'Demo heruntergeladen': 'Demo heruntergeladen', 'Demo Konto-Knopf': 'Demo Konto-Knopf' };
  function srcStep(ereignis, detail) {
    // Lernseiten (ab 08.12.): jeder Schritt einzeln zählbar – Probeklausur, Knöpfe, Anmeldung
    if (ereignis === 'Lernseite Karte') {
      var d = String(detail || '').split(':').pop();
      var LS = { 'probe-start': 'LS Probe gestartet', 'probe-frei': 'LS Auflösung geklickt', 'probe-angemeldet': 'LS Auflösung frei', 'probe-mail': 'LS Auflösung E-Mail', 'links': 'LS Tafel-Knopf', 'handy': 'LS Tafel-Knopf', 'tafel-zeig': 'LS Tafel-Knopf', 'karte-quiz': 'LS Klausurfragen-Karte', 'karte-karten': 'LS Karteikarten-Karte', 'frag': 'LS Frag Max', 'vollansicht': 'LS Vollbild', 'nur-erklaerung': 'LS Nur Erklärung' };
      // Probeklausuren (Altklausuren-Seiten): ak:<slug>:<schritt>
      var AK = { 'geoeffnet': 'AK geöffnet', 'start': 'AK gestartet', 'tipp': 'AK Tipp', 'abgabe': 'AK abgegeben', 'abgabe-zeit': 'AK abgegeben', 'anmelden': 'AK Anmeldefenster', 'angemeldet': 'AK freigeschaltet', 'loesung': 'AK Lösung gesehen', 'pdf-klick': 'AK PDF-Knopf', 'pdf': 'AK PDF geladen', 'teilen': 'AK geteilt', 'drucken': 'AK gedruckt', 'cta-oben': 'AK Banner-Knopf', 'suche': 'AK Übersicht gesucht' };
      if (/^ak:/.test(String(detail || ''))) { if (AK[d]) srcEv(AK[d], d !== 'tipp'); return; }
      var n2 = LS[d] || (/^probe-\d\/\d$/.test(d) ? 'LS Probe ausgewertet' : /^nav-/.test(d) ? 'LS Kopfleiste' : '');
      if (n2) srcEv(n2, true); return;
    }
    var n = STEP[ereignis]; if (!n) return;
    if (ereignis === 'Anmeldung begonnen' || ereignis === 'Konto erstellt') { srcEv(n, true); if (/google/i.test(detail || '')) srcEv(n + ' (Google)'); else if (/mail/i.test(detail || '')) srcEv(n + ' (E-Mail)'); return; }
    srcEv(n, ereignis !== 'Verlassen-Hinweis' && ereignis !== 'Lernseite Verlassen-Hinweis' && ereignis !== 'Google-Knopf fehlt');
  }
  srcEv('Gelandet', true);
  // Aufenthalt: nur sichtbare Zeit
  var seen = 0, MARK = [[10, '10 s'], [30, '30 s'], [60, '1 Min'], [120, '2 Min'], [300, '5 Min']];
  setInterval(function () { if (document.visibilityState !== 'visible') return; seen++; for (var i = 0; i < MARK.length; i++) if (seen === MARK[i][0]) srcEv('Aufenthalt ' + MARK[i][1]); }, 1000);
  // Wo sie aufhören: beim ersten Verlassen der Seite der letzte erreichte Schritt
  function bye() { if (ended) return; ended = true; var k = 'bm.sev.ende'; try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (e) {} post(SRC + ' · Ende: ' + lastStep, ''); }
  addEventListener('pagehide', bye);
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden' && seen >= 3) bye(); });
  // Wichtige Knöpfe: wer hat was geklickt (pro Besuch einmal)
  var CLICK = [['.rm-tc.rm-tcq', 'Klausurfragen-Karte'], ['.rm-tc.rm-tck', 'Karteikarten-Karte'], ['.rm-tc.rm-tcx', 'Excel-Karte'], ['.rm-tc.rm-tcy', 'Video-Karte'], ['.m-mc-tz', 'Mini-Check-Knopf'], ['.m-mc-go', 'Prüfen'],
    ['.m-mc-lock', 'Auflösung ansehen'], ['.m-mc-tease', 'Klausuraufgaben gesperrt'], ['.m-mc-herob', 'Klausuraufgaben starten'], ['.m-mc-tour', 'BWL Max erkunden'], ['.m-ladcta', 'Klausurpfad-Knopf'],
    ['.topnav [data-tn="tutor"]', 'Oben: Tutor'], ['.topnav [data-tn="faecher"], .topnav [data-tn="bibliothek"]', 'Oben: Fächer'], ['.topnav [data-tn="ueben"]', 'Oben: Lernen'], ['.topnav [data-tn="excel"]', 'Oben: Tools'],
    ['.lm-nav .lm-tutor', 'Oben: Tutor'], ['.lm-nav .lm-orange', 'Oben: Fächer'], ['.lm-nav .lm-lila', 'Oben: Lernen'], ['.lm-nav .lm-pink', 'Oben: Tools'],
    ['.ai-talk', 'Sprich mit Max'], ['.rm-tkb', 'Lerntools'], ['.rm-tlt', 'Lerntool-Kachel'], ['.lm-cta, .navreg, .m-ladcta2', 'Kostenlos starten'], ['.lmx-go', 'Verlassen-Angebot'], ['.lmx-no', 'Verlassen: nein danke'],
    ['.dk .dk-b', 'Lexikon/Rechner'], ['.lalt .llink', 'Schon ein Konto'], ['.lclose, .m-rl-x, .lmx-x', 'Fenster geschlossen'], ['.m-rl-mail', 'Mit E-Mail registrieren'], ['.lbtn', 'Konto erstellen (E-Mail)'],
    ['.rm-mask, .ai-in, .ai-isl textarea, .ai-isl input', 'Eingabefeld'], ['.tc-btn', 'Tafel-Knopf'], ['#landing .hero a, #landing .hero button', 'Start: Hero-Knopf'], ['#landing a, #landing button', 'Start: Knopf']];
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest) return;
    for (var i = 0; i < CLICK.length; i++) { try { if (t.closest(CLICK[i][0])) { srcEv('Klick: ' + CLICK[i][1]); return; } } catch (x) {} }
  }, true);
  window.BM = { track: track, open: open, ok: ok, src: SRC };
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-consent-open]')) { e.preventDefault(); open(); } });
  // Wer nach 30 s noch da ist (auch ohne Einwilligung: reine Anzahl) – der Rest ist „unter 30 s wieder weg“
  setTimeout(function () { track('Länger als 30 Sekunden', '', true); }, 30000);
  var init = function () { var c = get(); if (c === 'ja' && !hasCookie()) setCookie(); if (c !== 'ja' && c !== 'nein') setTimeout(open, 900); else start(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
