// Lernseite als Artikel (Google-Suche, Links, Googlebot): Der Erklärtext ist die Seite. Max kommt als Einladung dazu –
// oben eine schlanke Leiste, nach der Kurzfassung die Max-Karte (Tafel live), nach dem Mini-Quiz die Klausurfragen,
// am Handy beim Lesen eine kleine Leiste unten. Alles führt in den App-Einstieg zum Thema (?thema=…), dort geht's ohne Konto los.
const tr = (e, d) => { try { window.BM && window.BM.track(e, d); } catch (x) {} };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const CSS = `
.ba-top{position:sticky;top:0;z-index:40;display:flex;align-items:center;gap:12px;height:56px;padding:0 max(16px,calc((100vw - 980px)/2));background:rgba(255,255,255,.92);-webkit-backdrop-filter:saturate(1.4) blur(12px);backdrop-filter:saturate(1.4) blur(12px);border-bottom:1px solid #ececef;font-family:Geist,system-ui,sans-serif}
.ba-logo{display:flex;align-items:center;gap:9px;color:#0a0a0a;text-decoration:none;font:800 17px/1 Geist,system-ui,sans-serif;letter-spacing:-.02em}
.ba-logo img{width:30px;height:30px;border-radius:50%}
.ba-sp{flex:1}
.ba-nav{display:flex;gap:4px}.ba-nav a{color:#3f3f46;text-decoration:none;font:600 14px/1 Geist,system-ui,sans-serif;padding:9px 10px;border-radius:999px}.ba-nav a:hover{background:#f4f4f5;color:#0a0a0a}
.ba-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:42px;padding:0 18px;border-radius:999px;border:0;cursor:pointer;text-decoration:none;font:750 15px/1 Geist,system-ui,sans-serif;color:#fff;background:linear-gradient(110deg,#1a5fc4,#2f7cf6 55%,#5aa2f7);box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 10px 22px -12px #1a5fc4;transition:transform .15s,filter .15s;white-space:nowrap}
.ba-btn:hover{transform:translateY(-1px);filter:brightness(1.05)}
.seo-art a.ba-btn,a.ba-btn{color:#fff!important;text-decoration:none!important;border-bottom:0!important}.seo-art a.ba-btn.ghost,a.ba-btn.ghost{color:#0a0a0a!important}
.ba-btn.ghost{background:#fff;color:#0a0a0a;border:1.5px solid #d4d4d8;box-shadow:none}
.ba-btn.sm{height:38px;padding:0 15px;font-size:14px}
.ba-card{display:grid;grid-template-columns:auto 1fr;gap:16px 18px;align-items:center;margin:28px 0;padding:22px 22px 20px;border-radius:22px;background:linear-gradient(135deg,#eef5ff,#f7faff 60%,#fff);border:1px solid #d6e5fb;font-family:Geist,system-ui,sans-serif}
.ba-card.q{background:linear-gradient(135deg,#fff4ec,#fffaf6 60%,#fff);border-color:#f6dcc8}
.ba-face{width:64px;height:64px;border-radius:50%;background:#fff;box-shadow:0 8px 20px -10px rgba(26,95,196,.5);display:grid;place-items:center;overflow:hidden}
.ba-face img{width:58px;height:58px}
.ba-card h3{margin:0 0 4px!important;font:800 19px/1.25 Geist,system-ui,sans-serif!important;letter-spacing:-.015em;color:#0a0a0a}
.ba-card p{margin:0!important;color:#3f3f46;font-size:15.5px;line-height:1.5}
.ba-card .ba-row{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:10px}
.ba-pts{display:flex;flex-wrap:wrap;gap:6px 14px;margin:8px 0 0!important;padding:0!important;list-style:none;color:#3f3f46;font-size:14px}
.ba-pts li{display:flex;align-items:center;gap:6px;margin:0!important}.ba-pts li::before{content:"";width:7px;height:7px;border-radius:50%;background:#2f7cf6}
.ba-card.q .ba-pts li::before{background:#e0681f}
.ba-card.q .ba-btn:not(.ghost){background:linear-gradient(110deg,#c2500f,#e0681f 45%,#f39b52);box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 10px 22px -12px #d9601c}
.ba-bar{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:45;display:flex;align-items:center;gap:10px;padding:10px 10px 10px 14px;border-radius:18px;background:#0a0a0a;color:#fff;box-shadow:0 18px 40px -16px rgba(0,0,0,.55);font:600 14px/1.3 Geist,system-ui,sans-serif;transform:translateY(140%);transition:transform .35s cubic-bezier(.16,1,.3,1)}
.ba-bar.on{transform:none}
.ba-bar img{width:34px;height:34px;border-radius:50%;background:#fff;flex:none}
.ba-bar span{flex:1;min-width:0}
.ba-bar .ba-btn{height:38px;padding:0 14px;font-size:14px}
.ba-bar .ba-x{flex:none;width:30px;height:30px;border:0;border-radius:50%;background:rgba(255,255,255,.12);color:#fff;font-size:18px;line-height:1;cursor:pointer}
@media (min-width:761px){.ba-bar{display:none}}
@media (max-width:760px){.ba-nav{display:none}.ba-top .ba-btn{height:38px;padding:0 14px;font-size:14px}.ba-card{grid-template-columns:1fr;padding:18px}.ba-face{width:52px;height:52px}.ba-face img{width:47px;height:47px}.ba-card .ba-btn{flex:1}}
@media (prefers-reduced-motion:reduce){.ba-bar{transition:none}.ba-btn{transition:none}}
`;

export function mountArtikel(lp) {
  const art = document.getElementById('seo-art');
  if (!art || document.querySelector('.ba-top')) return;
  const slug = lp.slug || '', thema = lp.thema || slug || 'bwl';
  const name = String(lp.title || '').split(/[:|–]/)[0].trim() || (art.querySelector('h1') || {}).textContent || 'BWL';
  const base = `/?thema=${encodeURIComponent(thema)}&utm_source=seo&utm_medium=lernen&utm_campaign=${encodeURIComponent(slug)}`;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  document.body.style.overflow = '';
  tr('Lernseite geöffnet', slug);
  const link = (cls, href, txt, k) => `<a class="${cls}" href="${href}" rel="nofollow" data-ba="${k}">${txt}</a>`;

  // Oben: schlanke Leiste
  const top = document.createElement('header'); top.className = 'ba-top';
  top.innerHTML = `<a class="ba-logo" href="/"><img src="/tutor/img/max-fav-96.png" alt="" width="30" height="30">BWL Max</a><span class="ba-sp"></span>
    <nav class="ba-nav" aria-label="Bereiche"><a href="/lernen">Alle Themen</a><a href="/tools/excel-vorlagen">Excel-Vorlagen</a><a href="/rechner/statistik-rechner">Rechner</a></nav>
    ${link('ba-btn sm', base + '-leiste', 'Mit Max lernen', 'leiste')}`;
  document.body.prepend(top);

  // Nach der Kurzfassung (sonst nach dem ersten Abschnitt): Max erklärt live an der Tafel
  const card = document.createElement('aside'); card.className = 'ba-card'; card.setAttribute('aria-label', 'Mit Max weiterlernen');
  card.innerHTML = `<div class="ba-face"><img src="/tutor/img/max-face-logo.png" srcset="/tutor/img/max-face-hd.webp?v=1 2x" alt="" width="58" height="58"></div>
    <div><h3>Lieber live erklärt bekommen?</h3><p>Max erklärt dir „${esc(name)}“ Schritt für Schritt an der Tafel, mit Beispiel und deinen Rückfragen. Danach prüft dich ein Mini-Check, ob es sitzt.</p>
    <ul class="ba-pts"><li>kostenlos</li><li>ohne Anmeldung starten</li><li>in 10 Sekunden da</li></ul></div>
    <div class="ba-row">${link('ba-btn', base + '-karte', 'Mit Max an der Tafel lernen', 'tafel')}${link('ba-btn ghost', base + '-karte&ziel=quiz', 'Klausurfragen üben', 'quiz1')}</div>`;
  const anker = art.querySelector('.ln-kurz') || art.querySelector('.lg-toc') || art.querySelector('h2');
  if (anker) (anker.closest('section') && anker.closest('section') !== art ? anker.closest('section') : anker).after(card);

  // Nach dem Mini-Quiz (sonst vor den häufigen Fragen): echte Klausurfragen
  const h2s = [...art.querySelectorAll('h2')];
  const quizH = h2s.find(h => /mini-quiz|teste dich/i.test(h.textContent)), faqH = h2s.find(h => /häufige fragen|faq/i.test(h.textContent));
  const q = document.createElement('aside'); q.className = 'ba-card q'; q.setAttribute('aria-label', 'Klausurfragen üben');
  q.innerHTML = `<div class="ba-face"><img src="/tutor/img/max-face-logo.png" srcset="/tutor/img/max-face-hd.webp?v=1 2x" alt="" width="58" height="58"></div>
    <div><h3>Lust auf mehr? Probier die echten Klausurfragen.</h3><p>Aufgaben zu „${esc(name)}“ auf Klausurniveau, mit Lösungsweg. Liegst du daneben, erklärt Max dir genau deinen Fehler.</p>
    <ul class="ba-pts"><li>mit Lösungsweg</li><li>Fehler erklärt</li><li>Fortschritt wird gespeichert</li></ul></div>
    <div class="ba-row">${link('ba-btn', base + '-quiz&ziel=quiz', 'Klausurfragen starten', 'quiz2')}</div>`;
  const nachQuiz = quizH ? (() => { let n = quizH, last = quizH; while ((n = n.nextElementSibling) && n.tagName !== 'H2') last = n; return last; })() : null;
  if (nachQuiz) nachQuiz.after(q); else if (faqH) faqH.before(q); else art.append(q);

  // Handy: kleine Leiste unten, sobald man liest (wegklickbar, kommt in dieser Sitzung nicht wieder)
  let weg = false; try { weg = sessionStorage.getItem('ba.bar') === '1'; } catch (e) {}
  if (!weg) {
    const bar = document.createElement('div'); bar.className = 'ba-bar'; bar.setAttribute('role', 'complementary');
    bar.innerHTML = `<img src="/tutor/img/max-face-logo.png" srcset="/tutor/img/max-face-hd.webp?v=1 2x" alt="" width="34" height="34"><span>Max erklärt dir „${esc(name)}“ an der Tafel</span>${link('ba-btn', base + '-bar', 'Los', 'bar')}<button class="ba-x" type="button" aria-label="Schließen">×</button>`;
    document.body.append(bar);
    bar.querySelector('.ba-x').addEventListener('click', () => { bar.remove(); try { sessionStorage.setItem('ba.bar', '1'); } catch (e) {} });
    const chk = () => { const h = document.documentElement.scrollHeight - innerHeight; const p = h > 0 ? scrollY / h : 0; bar.classList.toggle('on', p > 0.18 && p < 0.92); };
    addEventListener('scroll', chk, { passive: true }); chk();
  }
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('[data-ba]'); if (a) tr('Lernseite Karte', slug + ':' + a.dataset.ba); });
}
