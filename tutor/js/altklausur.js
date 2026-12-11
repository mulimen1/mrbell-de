// Probeklausuren (bwlmax.de/altklausuren/…): echte Klausur-Atmosphäre direkt auf der Seite.
// Timer, Antworten eintippen, sofort Punkte und Note. Aufgabe 1 komplett mit Lösung frei,
// Musterlösung aller Aufgaben und PDF mit kostenlosem Konto (Google mit einem Klick, man bleibt auf der Seite).
// Tipps von Max sind vorab geschrieben (keine KI) und werden in der Auswertung offen ausgewiesen.
import { ico } from './util.js';
import { akResults, saveAkResult } from './lib.js';

const tr = (e, d) => { try { window.BM && window.BM.track(e, d); } catch (x) {} };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const acc = () => { try { return JSON.parse(localStorage.getItem('tutor.account') || 'null'); } catch (e) { return null; } };
const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.4"/><path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5"/></svg>';
const CLOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/></svg>';
const BULB = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>';
const PRINT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9V3h10v6M7 17H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2"/><rect x="7" y="14" width="10" height="7" rx="1"/></svg>';
const SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/></svg>';
const CHART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>';
const PDF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2h8l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z"/><path d="M14 2v5h5M12 11v6M9 14l3 3 3-3"/></svg>';
// Notenschlüssel wie an den meisten Hochschulen: bestanden ab 50 %
const NOTEN = [[95, '1,0'], [90, '1,3'], [85, '1,7'], [80, '2,0'], [75, '2,3'], [70, '2,7'], [65, '3,0'], [60, '3,3'], [55, '3,7'], [50, '4,0'], [0, '5,0']];
const note = pct => NOTEN.find(([g]) => pct >= g)[1];
const num = v => { let s = String(v || '').trim().replace(/\s|€|%|h\b/g, ''); if (!s) return NaN; if (/,/.test(s)) s = s.replace(/\./g, '').replace(',', '.'); else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); return parseFloat(s); };
const fmt = n => (Math.round(n * 100) / 100).toLocaleString('de-DE');
const dec = s => { try { return JSON.parse(decodeURIComponent(escape(atob(s)))); } catch (e) { return {}; } };

const CSS = `
.ak-art .ln-eyebrow{color:#6a4ee0}
.ak-bar{position:sticky;top:86px;z-index:30;display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:18px 0 22px;padding:12px 14px;border-radius:18px;background:#fff;border:1.5px solid #e6dfd2;box-shadow:0 14px 30px -24px rgba(40,25,5,.45)}
.ak-clock{display:flex;align-items:center;gap:8px;font:800 26px/1 Geist,system-ui,sans-serif;font-variant-numeric:tabular-nums;letter-spacing:-.02em;color:#0a0a0a;min-width:118px}
.ak-clock svg{width:24px;height:24px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round}
.ak-clock.warn{color:#c2410c}.ak-clock.crit{color:#b42318;animation:akPulse 1s ease-in-out infinite}
@keyframes akPulse{50%{opacity:.55}}
.ak-prev{display:flex;align-items:center;gap:12px;margin:-8px 0 22px;padding:12px 16px;border-radius:16px;background:#f3efff;border:1px solid #ddd3ff;color:#2e2363;font:500 15px/1.4 Geist,system-ui,sans-serif}.ak-prev>span{display:grid;place-items:center;width:34px;height:34px;flex:none;border-radius:11px;background:#6a4ee0}.ak-prev svg{width:18px;height:18px;stroke:#fff;fill:none;stroke-width:2.4;stroke-linecap:round}.ak-prev div{flex:1}.ak-prev a{flex:none;color:#5b3fc4;font-weight:750;text-decoration:none}.ak-prev a:hover{text-decoration:underline}
.ak-prog{flex:1;min-width:120px;height:8px;border-radius:99px;background:#efe9df;overflow:hidden}.ak-prog i{display:block;height:100%;width:0;border-radius:inherit;background:linear-gradient(90deg,#6a4ee0,#2f7cf6);transition:width .4s}
.ak-b{display:inline-flex;align-items:center;gap:7px;height:42px;padding:0 16px;border-radius:999px;border:1.5px solid #e2dacb;background:#fff;color:#18181b;font:750 14.5px/1 Geist,system-ui,sans-serif;cursor:pointer;white-space:nowrap}
.ak-b svg{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.ak-b:hover{border-color:#bfb4a2}.ak-b.go{border:0;color:#fff;background:linear-gradient(110deg,#5b3fc4,#6a4ee0 50%,#2f7cf6);box-shadow:0 10px 24px -12px rgba(91,63,196,.7);height:46px;padding:0 22px;font-size:16px}
.ak-b.ak-lk{color:#5b3fc4;border-color:#d9cffb;background:#f6f3ff}
.ak-deck{margin:8px 0 26px;padding:22px;border-radius:22px;background:#fffdf8;border:1.5px dashed #d8cdb9}
.ak-deck h2{margin:0 0 10px!important;font-size:20px!important}
.ak-deck ul{margin:8px 0 14px;padding-left:20px}.ak-deck li{margin:4px 0}
.ak-pt{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}.ak-pt th,.ak-pt td{border:1px solid #e2dacb;padding:8px 10px;text-align:center}.ak-pt th{background:#f6f1e8;font-weight:750}
.ak-aufg{margin:30px 0;padding-top:6px}
.ak-aufg h2 .ak-pp{font-weight:600;color:#71717a;font-size:.75em}
.ak-t{margin:14px 0;padding:16px 18px;border-radius:18px;background:#fff;border:1.5px solid #ece5d8}
.ak-t.ok{border-color:#9bd3b0;background:#f3fbf6}.ak-t.no{border-color:#f1b4ae;background:#fff6f5}
.ak-q{display:flex;gap:10px;align-items:baseline;line-height:1.55}.ak-q .ak-id{flex:none;font-weight:800;color:#5b3fc4}.ak-q .ak-p{flex:none;margin-left:auto;font-size:13px;color:#71717a;white-space:nowrap}
.ak-in{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:12px}
.ak-num{display:flex;align-items:center;gap:6px}.ak-num input{width:170px;height:44px;padding:0 12px;border-radius:12px;border:1.5px solid #d8cfbf;font:650 17px/1 Geist,system-ui,sans-serif;font-variant-numeric:tabular-nums;background:#fff}
.ak-num input:focus{outline:none;border-color:#6a4ee0;box-shadow:0 0 0 3px rgba(106,78,224,.18)}.ak-num span{font-weight:700;color:#52525b}
.ak-ch{height:42px;padding:0 16px;border-radius:12px;border:1.5px solid #d8cfbf;background:#fff;font:700 14.5px/1 Geist,system-ui,sans-serif;cursor:pointer}
.ak-ch.on{border-color:#6a4ee0;background:#f1edff;color:#3f2a9e}
.ak-ch.r{border-color:#1f7a45!important;background:#e7f6ec!important;color:#14532d}.ak-ch.w{border-color:#b42318!important;background:#fdecec!important;color:#7f1d1d}
.ak-in textarea{width:100%;min-height:92px;padding:12px;border-radius:12px;border:1.5px solid #d8cfbf;font:500 15.5px/1.5 Geist,system-ui,sans-serif;resize:vertical}
.ak-tip{display:inline-flex;align-items:center;gap:6px;margin-left:auto;height:34px;padding:0 12px;border-radius:999px;border:1.5px solid #f0dca6;background:#fffaeb;color:#8a5a00;font:700 13px/1 Geist,system-ui,sans-serif;cursor:pointer}
.ak-tip svg{width:16px;height:16px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round}
.ak-tipx{margin-top:10px;padding:10px 14px;border-radius:12px;background:#fffaeb;border:1px solid #f0dca6;color:#5c4200;font-size:15px;line-height:1.5}
.ak-tipx b{color:#8a5a00}
.ak-mark{font-weight:800;font-size:14px}.ak-mark.r{color:#1f7a45}.ak-mark.w{color:#b42318}
.ak-sol{margin-top:12px;padding:12px 16px;border-radius:14px;background:#f4f1ff;border:1px solid #ddd3fb;line-height:1.6}
.ak-sol>small{display:block;margin-bottom:4px;font:800 11px/1 Geist,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#5b3fc4}
.ak-sol.lk{position:relative;overflow:hidden}.ak-sol.lk .ak-blur{filter:blur(6px);user-select:none;pointer-events:none}
.ak-self{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;align-items:center;font-size:14px;color:#52525b}
.ak-res{margin:26px 0;padding:24px;border-radius:24px;background:linear-gradient(160deg,#fff,#f6f3ff);border:1.5px solid #d9cffb;text-align:center;box-shadow:0 24px 50px -36px rgba(91,63,196,.6)}
.ak-ring{--p:0;position:relative;width:132px;height:132px;margin:0 auto 12px;border-radius:50%;background:conic-gradient(#6a4ee0 calc(var(--p)*1%),#ebe6f8 0)}
.ak-ring::after{content:"";position:absolute;inset:12px;border-radius:50%;background:#fff}
.ak-ring span{position:absolute;inset:0;z-index:1;display:grid;place-items:center;font:850 30px/1 Geist,system-ui,sans-serif}
.ak-res h3{margin:4px 0 6px!important;font-size:24px!important}
.ak-res p{color:#52525b;margin:6px auto 14px!important;max-width:560px}
.ak-gate{margin-top:16px;padding:18px;border-radius:18px;background:#fff;border:1.5px solid #e6dfd2}
.ak-gate b{display:block;font-size:18px;margin-bottom:6px}
.ak-gate ul{list-style:none;padding:0;margin:10px auto 14px;max-width:440px;text-align:left}.ak-gate li{margin:6px 0;padding-left:26px;position:relative}
.ak-gate li::before{content:"";position:absolute;left:2px;top:6px;width:14px;height:8px;border-left:2.5px solid #1f7a45;border-bottom:2.5px solid #1f7a45;transform:rotate(-45deg)}
.ak-gate .ak-g{position:relative;max-width:420px;margin:6px auto 0}.ak-gate .ak-g[hidden]{display:none!important}
.ak-mail{display:block;margin:12px auto 0;border:0;background:none;color:#5b3fc4;font:700 14px Geist,system-ui,sans-serif;text-decoration:underline;cursor:pointer}
.ak-gate small{display:block;margin-top:10px;color:#71717a;font-size:13px}
.ak-cta{display:flex;align-items:center;gap:14px;margin:0 0 18px;padding:14px 16px;border-radius:18px;background:linear-gradient(110deg,#1a5fc4,#2f7cf6);color:#fff}
.ak-cta b{display:block;font-size:16px}.ak-cta span{font-size:13.5px;opacity:.9}.ak-cta button{margin-left:auto;flex:none;height:40px;padding:0 16px;border:0;border-radius:999px;background:#fff;color:#1a5fc4;font:800 14px/1 Geist,system-ui,sans-serif;cursor:pointer}
.ak-toast{position:fixed;left:50%;bottom:28px;z-index:99;transform:translateX(-50%);padding:12px 18px;border-radius:14px;background:#18181b;color:#fff;font:650 14.5px Geist,system-ui,sans-serif;box-shadow:0 14px 30px -12px rgba(0,0,0,.5)}
.ak-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px;margin:16px 0}
.ak-card{display:flex;flex-direction:column;gap:8px;padding:18px;border-radius:20px;background:#fff;border:1.5px solid #ece5d8;text-decoration:none!important;color:#18181b!important;transition:transform .2s,box-shadow .2s}
.ak-card:hover{transform:translateY(-3px);box-shadow:0 18px 34px -24px rgba(40,25,5,.5)}
.ak-card small{font:800 11px/1 Geist,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#6a4ee0}.ak-card b{font-size:18px;line-height:1.25}.ak-card span{font-size:14px;color:#52525b}
.ak-stats{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:22px 0}
.ak-stats>div{padding:18px 14px;border-radius:20px;background:linear-gradient(160deg,#fff,#f4f0ff);border:1.5px solid #e2dafa;text-align:center}
.ak-stats b{display:block;font:850 clamp(28px,4vw,40px)/1 Geist,system-ui,sans-serif;letter-spacing:-.03em;background:linear-gradient(110deg,#5b3fc4,#2f7cf6);-webkit-background-clip:text;background-clip:text;color:transparent}
.ak-stats span{display:block;margin-top:8px;font-size:13.5px;line-height:1.35;color:#52525b}
.ak-steps{display:grid;gap:10px;margin:22px 0}.ak-step{padding:16px 18px;border-radius:18px;background:#fff;border:1.5px solid #ece5d8}.ak-step b{font-size:17px}.ak-step p{margin:6px 0 0!important}
@media (max-width:760px){.ak-stats{grid-template-columns:repeat(2,1fr)}}
.ak-search{width:100%;height:52px;padding:0 18px;border-radius:16px;border:1.5px solid #d8cfbf;font:600 16.5px Geist,system-ui,sans-serif;background:#fff}
.ak-search:focus{outline:none;border-color:#6a4ee0;box-shadow:0 0 0 3px rgba(106,78,224,.18)}
@media (max-width:760px){.ak-bar{top:64px;padding:10px}.ak-clock{font-size:22px;min-width:96px}.ak-b{height:38px;padding:0 12px;font-size:13.5px}.ak-b .ak-bl{display:none}.ak-num input{width:140px}.ak-cta{flex-wrap:wrap}.ak-cta button{margin-left:0}}
@media print{
  .lp-top,.lp-side,.lp-mob,.lp-tbar,.ak-bar,.ak-cta,.ak-res,.ak-tip,.ak-tipx,.ak-sol,.ak-self,.ak-mark,.lp-tm,.bm-dock,.dock,#bm-cookie,.ln-crumbs,.ak-hide-print{display:none!important}
  html.bm-artikel:root body{background:#fff!important}.lp-wrap{display:block!important;padding:0!important}.lp-tafel{box-shadow:none!important;border:0!important;max-width:none!important}
  .ak-t{break-inside:avoid;border:1px solid #bbb;background:#fff!important}.ak-in input,.ak-in .ak-ch{display:none}.ak-in textarea{border:0;border-bottom:1px solid #999;border-radius:0;min-height:120px}
  .ak-num::after{content:"Ergebnis: ________________________";font-weight:600}.ak-aufg{break-before:auto}
  .ak-printfoot{display:block!important;position:fixed;bottom:0;left:0;right:0;text-align:center;font:600 10px Geist,sans-serif;color:#666}
}
.ak-printfoot{display:none}
.ak-float{position:fixed;left:50%;top:92px;z-index:70;display:flex;align-items:center;gap:10px;padding:8px 8px 8px 16px;border-radius:999px;background:#18181b;color:#fff;box-shadow:0 16px 34px -14px rgba(0,0,0,.55);transform:translate(-50%,-20px);opacity:0;pointer-events:none;transition:transform .3s,opacity .3s;font:800 20px/1 Geist,system-ui,sans-serif;font-variant-numeric:tabular-nums}
.ak-float.on{transform:translate(-50%,0);opacity:1;pointer-events:auto}.ak-float.warn{background:#c2410c}.ak-float.crit{background:#b42318}
.ak-float svg{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round}
.ak-float button{height:36px;padding:0 14px;border:0;border-radius:999px;background:#fff;color:#18181b;font:800 14px/1 Geist,system-ui,sans-serif;cursor:pointer}
@media (max-width:760px){.ak-float{top:70px;font-size:17px}}
@media print{.ak-float{display:none!important}}
`;

export function mountAK(art, { slug, who }) {
  const dataEl = document.getElementById('ak-data'); if (!dataEl) return;
  const D = JSON.parse(dataEl.textContent);
  const st0 = document.createElement('style'); st0.textContent = CSS; document.head.appendChild(st0);
  try { const nv = art.querySelector('.akx-nav'), on = nv && nv.querySelector('a.on'); if (on) nv.scrollLeft = Math.max(0, on.offsetLeft - nv.offsetLeft - 24); } catch (e) {}
  const KEY = 'ak.' + slug;
  let S = {}; try { S = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
  S.ans = S.ans || {}; S.tips = S.tips || []; S.self = S.self || {};
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  const T = Object.fromEntries(D.teile.map(t => [t.id, t]));
  const total = D.teile.reduce((s, t) => s + t.p, 0);
  const step = s => tr('Lernseite Karte', `ak:${slug}:${s}`);
  let SOL = null; const sol = () => (SOL = SOL || dec(D.s));
  const toast = (m, ms = 2600) => { const t = document.createElement('div'); t.className = 'ak-toast'; t.textContent = m; document.body.append(t); setTimeout(() => t.remove(), ms); };

  // ---------- Werbung oben: alle Lerntools kostenlos ----------
  if (!acc()) {
    const cta = document.createElement('div'); cta.className = 'ak-cta ak-hide-print';
    cta.innerHTML = `<div><b>Kostenlos: alle Lerntools von BWL Max freischalten</b><span>Klausurplan, Karteikarten, ${who} an der Tafel, Excel-Vorlagen – mit einem Klick.</span></div><button type="button">Jetzt freischalten</button>`;
    cta.querySelector('button').addEventListener('click', () => { step('cta-oben'); auth('Alle Lerntools freischalten'); });
    (art.querySelector('.ln-kurz') || art.querySelector('h1')).after(cta);
  }

  // ---------- Leiste: Timer, Drucken, Teilen, PDF ----------
  const bar = document.createElement('div'); bar.className = 'ak-bar';
  bar.innerHTML = `<div class="ak-clock" aria-live="off">${CLOCK}<span>${D.dauer}:00</span></div><div class="ak-prog" aria-hidden="true"><i></i></div>
    <button class="ak-b go" type="button" data-k="start">Klausur starten</button>
    <button class="ak-b" type="button" data-k="print" title="Drucken">${PRINT}<span class="ak-bl">Drucken</span></button>
    <button class="ak-b" type="button" data-k="share" title="Teilen">${SHARE}<span class="ak-bl">Teilen</span></button>
    <button class="ak-b ak-lk" type="button" data-k="pdf" title="PDF mit Lösung">${PDF}<span class="ak-bl">PDF + Lösung</span></button>`;
  art.querySelector('.ak-deck').before(bar);
  const clock = bar.querySelector('.ak-clock span'), clockW = bar.querySelector('.ak-clock'), prog = bar.querySelector('.ak-prog i'), goB = bar.querySelector('[data-k=start]');
  const fl = document.createElement('div'); fl.className = 'ak-float'; fl.innerHTML = `${CLOCK}<span>${D.dauer}:00</span><button type="button">Abgeben</button>`; document.body.append(fl);
  fl.querySelector('button').addEventListener('click', () => { if (confirmLight('Klausur jetzt abgeben?')) finish(false); });
  let barVis = true; try { new IntersectionObserver(es => { barVis = es[0].isIntersecting; flPaint(); }, { rootMargin: '-90px 0px 0px 0px' }).observe(bar); } catch (e) {}
  const flPaint = () => { fl.classList.toggle('on', !!S.start && !S.done && !barVis); fl.querySelector('span').textContent = clock.textContent; fl.classList.toggle('warn', clockW.classList.contains('warn')); fl.classList.toggle('crit', clockW.classList.contains('crit')); };
  const DUR = D.dauer * 60e3;
  let tick = 0;
  const left = () => S.start ? Math.max(0, DUR - (Date.now() - S.start)) : DUR;
  const paintClock = () => {
    const l = S.done && S.end ? Math.max(0, DUR - (S.end - S.start)) : left(), m = Math.floor(l / 60e3), s = Math.floor(l % 60e3 / 1e3);
    clock.textContent = `${m}:${String(s).padStart(2, '0')}`;
    prog.style.width = `${Math.min(100, 100 - l / DUR * 100)}%`;
    clockW.classList.toggle('warn', !S.done && !!S.start && l < 10 * 60e3); clockW.classList.toggle('crit', !S.done && !!S.start && l < 60e3);
    flPaint();
    if (S.start && !S.done && l <= 0) { toast('Zeit ist um – deine Klausur wird abgegeben.', 3500); finish(true); }
  };
  const run = () => { clearInterval(tick); if (S.start && !S.done) tick = setInterval(paintClock, 1000); paintClock(); };
  const setGo = () => { goB.textContent = S.done ? 'Neuer Versuch' : S.start ? 'Abgeben' : 'Klausur starten'; };
  goB.addEventListener('click', () => {
    if (S.done) { if (!confirmLight('Neuer Versuch? Deine Antworten werden gelöscht.')) return; S = { ans: {}, tips: [], self: {} }; save(); location.reload(); return; }
    if (!S.start) { S.start = Date.now(); save(); step('start'); run(); setGo(); toast(`Los geht’s – ${D.dauer} Minuten. Viel Erfolg!`); art.querySelector('.ak-aufg').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    finish(false);
  });
  function confirmLight(t) { try { return window.confirm(t); } catch (e) { return true; } }
  bar.querySelector('[data-k=print]').addEventListener('click', () => { step('drucken'); window.print(); });
  bar.querySelector('[data-k=share]').addEventListener('click', async () => {
    step('teilen'); const url = location.origin + location.pathname, title = document.title.replace(/\s*\|.*$/, '');
    try { if (navigator.share) { await navigator.share({ title, text: `${title} – mit Timer und Note, kostenlos:`, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(url); toast('Link kopiert – ab in die Lerngruppe damit.'); } catch (e) { window.open('https://wa.me/?text=' + encodeURIComponent(title + ' ' + url), '_blank', 'noopener'); }
  });
  bar.querySelector('[data-k=pdf]').addEventListener('click', () => {
    step('pdf-klick');
    if (acc()) { const u = sol().pdf; if (u) { step('pdf'); const a = document.createElement('a'); a.href = u; a.download = `BWL-Max-${(LP.fach || 'Probeklausur').replace(/[^A-Za-z0-9ÄÖÜäöüß]+/g, '-')}-Probeklausur-${nr}-mit-Loesung.pdf`.replace(/-+/g, '-'); document.body.append(a); a.click(); a.remove(); } return; }
    auth('PDF mit Musterlösung', true);
  });
  const foot = document.createElement('div'); foot.className = 'ak-printfoot'; foot.textContent = `bwlmax.de · ${document.title.replace(/\s*\|.*$/, '')} · weitere Probeklausuren kostenlos auf bwlmax.de/altklausuren`; art.append(foot);

  // ---------- Antwortfelder ----------
  art.querySelectorAll('.ak-t').forEach(el => {
    const t = T[el.dataset.id]; if (!t) return; const box = el.querySelector('.ak-in'); t.el = el;
    if (t.typ === 'zahl') {
      box.innerHTML = `<label class="ak-num"><input type="text" inputmode="decimal" autocomplete="off" aria-label="Ergebnis ${esc(t.id)}" placeholder="Ergebnis"><span>${esc(t.einheit || '')}</span></label>`;
      const i = box.querySelector('input'); i.value = S.ans[t.id] || '';
      i.addEventListener('input', () => { S.ans[t.id] = i.value; autoStart(); save(); });
    } else if (t.typ === 'rf' || t.typ === 'mc') {
      const opts = t.typ === 'rf' ? ['Richtig', 'Falsch'] : t.opts;
      box.innerHTML = opts.map((o, j) => `<button type="button" class="ak-ch" data-j="${j}">${esc(o)}</button>`).join('');
      const paint = () => box.querySelectorAll('.ak-ch').forEach(b => b.classList.toggle('on', String(S.ans[t.id]) === b.dataset.j));
      box.addEventListener('click', e => { const b = e.target.closest('.ak-ch'); if (!b || S.done) return; S.ans[t.id] = b.dataset.j; autoStart(); save(); paint(); });
      paint();
    } else {
      box.innerHTML = `<textarea placeholder="Deine Antwort (wird nach der Lösung selbst bewertet)"></textarea>`;
      const i = box.querySelector('textarea'); i.value = S.ans[t.id] || '';
      i.addEventListener('input', () => { S.ans[t.id] = i.value; autoStart(); save(); });
    }
    if (t.tipp) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'ak-tip'; b.innerHTML = `${BULB}Tipp von ${who}`;
      box.append(b);
      const show = () => { if (el.querySelector('.ak-tipx')) return; const x = document.createElement('div'); x.className = 'ak-tipx'; x.innerHTML = `<b>Tipp von ${who}:</b> ${esc(t.tipp)}`; box.after(x); b.remove(); };
      b.addEventListener('click', () => { if (!S.tips.includes(t.id)) { S.tips.push(t.id); save(); } step('tipp'); show(); });
      if (S.tips.includes(t.id)) show();
    }
  });
  function autoStart() { if (!S.start && !S.done) { S.start = Date.now(); save(); step('start'); run(); setGo(); } }

  // ---------- Auswertung ----------
  const right = t => {
    const v = S.ans[t.id]; if (v == null || v === '') return false;
    if (t.typ === 'zahl') { const n = num(v); return Number.isFinite(n) && Math.abs(n - t.a) <= (t.tol || 0.01) + 1e-9; }
    if (t.typ === 'rf') return (v === '0') === (t.a === true);
    if (t.typ === 'mc') return +v === t.a;
    return false;
  };
  const free = t => t.id.startsWith('1');   // Aufgabe 1 komplett mit Lösung frei
  const res = document.createElement('section'); res.className = 'ak-res'; res.hidden = true;
  art.querySelector('.ak-noten') ? art.querySelector('.ak-noten').before(res) : art.append(res);

  // Ergebnis in die Bibliothek (mit Konto im Konto gesichert, auch Versuche von vor dem Anmelden)
  const LP = window.BM_LP || {}, urlSlug = String(slug).replace(/^ak-/, ''), nr = (urlSlug.match(/-(\d+)$/) || [])[1] || '';
  const kurz = `${LP.fach || ''} · Probeklausur ${nr}`.replace(/^ · /, '');
  function record(v) {
    const old = akResults().find(x => x.slug === urlSlug && x.at === S.start);
    if (old && old.sum === v.sum && old.tips === v.tips && old.note === v.note) return;
    try { saveAkResult({ slug: urlSlug, title: kurz, fach: LP.fach || '', total, dauer: D.dauer, at: S.start, upd: Date.now(), ...v }); } catch (e) {}
  }
  { const prev = akResults().filter(x => x.slug === urlSlug && x.at !== S.start);
    if (prev.length) { const b = prev.reduce((a, x) => (x.pct > a.pct ? x : a)); const p = document.createElement('div'); p.className = 'ak-prev ak-hide-print';
      p.innerHTML = `<span>${CHART}</span><div>Dein bester Versuch bisher: <b>Note ${esc(b.note)}</b> · ${b.sum} von ${b.total} Punkten${prev.length > 1 ? ` · ${prev.length} Versuche` : ''}</div><a href="/#/app/bibliothek/probeklausuren">In der Bibliothek</a>`; bar.after(p); } }
  function finish(auto) {
    if (S.done) return; S.done = true; S.end = Math.min(Date.now(), (S.start || Date.now()) + DUR); save();
    clearInterval(tick); paintClock(); setGo(); step(auto ? 'abgabe-zeit' : 'abgabe'); render(true);
  }
  function score() {
    let auto = 0, autoMax = 0, text = 0, textMax = 0;
    D.teile.forEach(t => { if (t.typ === 'text') { textMax += t.p; text += Math.min(t.p, +S.self[t.id] || 0); } else { autoMax += t.p; if (right(t)) auto += t.p; } });
    return { auto, autoMax, text, textMax, sum: auto + text };
  }
  function render(scroll) {
    const open = !!acc(), sc = score(), P = sol();
    D.teile.forEach(t => {
      const el = t.el; if (!el) return;
      el.querySelectorAll('.ak-mark,.ak-sol,.ak-self').forEach(x => x.remove());
      el.querySelectorAll('input,textarea').forEach(x => { x.readOnly = true; });
      if (t.typ !== 'text') {
        const ok = right(t); el.classList.toggle('ok', ok); el.classList.toggle('no', !ok);
        const m = document.createElement('span'); m.className = 'ak-mark ' + (ok ? 'r' : 'w'); m.textContent = ok ? `✓ richtig · ${t.p} P.` : `✗ ${S.ans[t.id] ? 'falsch' : 'nicht bearbeitet'} · 0 P.`;
        el.querySelector('.ak-in').append(m);
        if (open || free(t)) el.querySelectorAll('.ak-ch').forEach(b => { const j = +b.dataset.j; const corr = t.typ === 'rf' ? (j === 0) === t.a : j === t.a; if (corr) b.classList.add('r'); else if (String(S.ans[t.id]) === b.dataset.j) b.classList.add('w'); });
      }
      const s = document.createElement('div'); s.className = 'ak-sol';
      if (open || free(t)) {
        const corr = t.typ === 'zahl' ? `<p><b>Ergebnis: ${fmt(t.a)} ${esc(t.einheit || '')}</b></p>` : '';
        s.innerHTML = `<small>Musterlösung</small>${corr}${(P.l && P.l[t.id]) || ''}`;
      } else {
        s.classList.add('lk'); s.innerHTML = `<small>${LOCK.replace('<svg', '<svg width="12" height="12" style="stroke:#5b3fc4;fill:none;stroke-width:2.4;vertical-align:-1px"')} Musterlösung mit Rechenweg</small><div class="ak-blur">Rechenweg Schritt für Schritt mit allen Zwischenergebnissen und der richtigen Antwort zu dieser Teilaufgabe.</div>`;
        s.addEventListener('click', () => auth('Musterlösung freischalten'));
      }
      el.append(s);
      if (t.typ === 'text' && (open || free(t))) {
        const self = document.createElement('div'); self.className = 'ak-self';
        self.innerHTML = `Selbst bewerten:` + [0, Math.round(t.p / 2 * 2) / 2, t.p].filter((v, i, a) => a.indexOf(v) === i).map(v => `<button type="button" class="ak-ch${+S.self[t.id] === v ? ' on' : ''}" data-v="${v}">${v === 0 ? 'nicht gewusst' : v === t.p ? 'voll' : 'teilweise'} · ${v} P.</button>`).join('');
        self.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; S.self[t.id] = +b.dataset.v; save(); render(false); });
        el.append(self);
      }
    });
    // Ergebnis-Karte
    const pct = Math.round(sc.sum / total * 100), n = note(pct), pass = pct >= 50;
    const zeit = S.start && S.end ? Math.round((S.end - S.start) / 60e3) : null;
    const tips = S.tips.length;
    if (S.done && S.start) record({ sum: sc.sum, pct, note: n, min: zeit != null ? Math.max(1, zeit) : null, tips });
    res.hidden = false;
    res.innerHTML = `<div class="ak-ring" style="--p:${pct}"><span>${n}</span></div>
      <h3>${sc.sum} von ${total} Punkten · ${pass ? 'bestanden' : 'nicht bestanden'}</h3>
      <p>${zeit != null ? `Bearbeitungszeit ${Math.max(1, zeit)} von ${D.dauer} Minuten. ` : ''}${tips ? `${tips} ${tips === 1 ? 'Tipp' : 'Tipps'} von ${who} genutzt. ` : 'Ganz ohne Tipps. '}${sc.textMax && !open ? `Dazu kommen bis zu ${sc.textMax} Punkte aus den Erklär-Aufgaben – die bewertest du selbst, sobald du die Musterlösung siehst.` : sc.textMax ? 'Erklär-Aufgaben: selbst bewertet.' : ''}</p>
      ${open ? `<button class="ak-b go" type="button" data-k="pdf2">${PDF}PDF mit Musterlösung herunterladen</button>` : `<div class="ak-gate"><b>${pct >= 80 ? 'Stark. Jetzt die letzten Punkte holen.' : pass ? 'Bestanden – jetzt die Punkte holen, die gefehlt haben.' : pct >= 40 ? 'Knapp daneben ist auch daneben. Schau dir an, wo die Punkte liegen.' : 'Gut, dass das jetzt passiert und nicht in der Klausur.'}</b>
        <ul><li>Musterlösung mit Rechenweg zu allen Aufgaben</li><li>Klausur + Lösung als PDF zum Ausdrucken</li><li>${who} erklärt dir jeden Fehler an der Tafel</li></ul>
        <div class="ak-g m-rl-gw"></div><button class="ak-mail" type="button">oder mit E-Mail freischalten</button><small>Kostenlos · kein Abo · keine Kreditkarte</small></div>`}`;
    if (open) res.querySelector('[data-k=pdf2]').addEventListener('click', () => bar.querySelector('[data-k=pdf]').click());
    else {
      const g = res.querySelector('.ak-g');
      import('./google.js').then(m => m.googleButton(g, () => { done(); })).catch(() => { g.hidden = true; });
      res.querySelector('.ak-mail').addEventListener('click', () => auth('Musterlösung freischalten'));
    }
    if (scroll) setTimeout(() => res.scrollIntoView({ behavior: 'smooth', block: 'center' }), 200);
    if (open && !S.solSeen) { S.solSeen = 1; save(); step('loesung'); }
  }
  let pdfAfter = false;
  async function auth(title, pdf) {
    if (pdf) pdfAfter = true;
    step('anmelden');
    try { const m = await import('./account.js'); await m.openAuth({ registerTitle: title, loginTitle: 'Willkommen zurück', registerSub: `Kostenlos – Musterlösung, PDF und alle Lerntools. ${who} erklärt dir danach jeden Fehler.`, why: 'Altklausur', strong: true }); } catch (e) {}
    done();
  }
  function done() {
    if (!acc()) return; step('angemeldet');
    document.querySelectorAll('.ak-cta').forEach(x => x.remove());
    if (S.done) render(false); else toast('Freigeschaltet – nach der Abgabe siehst du alle Lösungen.', 3200);
    if (pdfAfter) { pdfAfter = false; bar.querySelector('[data-k=pdf]').click(); }
  }

  setGo(); run();
  if (S.done) render(false);
  step('geoeffnet');
}

// Übersicht /altklausuren: Suche, Fach-Filter und deine Noten auf den Karten
export function mountAKIndex(art) {
  const st0 = document.createElement('style'); st0.textContent = CSS; document.head.appendChild(st0);
  // Eigene Ergebnisse: Note auf der Karte (letzter Versuch)
  try {
    const last = new Map(); akResults().forEach(r => last.set(r.slug, r));
    art.querySelectorAll('.akx-card[data-slug]').forEach(c => {
      const r = last.get(c.dataset.slug); if (!r) return;
      const b = document.createElement('span'); b.className = 'akx-me' + (r.pct >= 50 ? '' : ' no'); b.textContent = `Deine Note ${r.note}`; c.prepend(b);
      const em = c.querySelector('.akx-cf em'); if (em && em.firstChild) em.firstChild.textContent = 'Nochmal';
    });
  } catch (e) {}
  const q = art.querySelector('.ak-search'); if (!q) return;
  const cards = [...art.querySelectorAll('.akx-card')], groups = [...art.querySelectorAll('.ak-fach')], chips = [...art.querySelectorAll('.akx-chip')], none = art.querySelector('.akx-none');
  let fach = '';
  const apply = () => {
    const v = q.value.trim().toLowerCase();
    cards.forEach(c => { c.hidden = (!!v && !c.dataset.s.includes(v)) || (!!fach && c.dataset.f !== fach); });
    groups.forEach(g => { g.hidden = ![...g.querySelectorAll('.akx-card')].some(c => !c.hidden); });
    if (none) none.hidden = groups.some(g => !g.hidden);
  };
  let tq = 0;
  q.addEventListener('input', () => { apply(); clearTimeout(tq); tq = setTimeout(() => q.value.trim() && tr('Lernseite Karte', 'ak:index:suche'), 1500); });
  chips.forEach(b => b.addEventListener('click', () => {
    fach = b.dataset.f || ''; chips.forEach(x => x.classList.toggle('on', x === b)); apply();
    const box = art.querySelector('#ak-liste'); if (box && box.getBoundingClientRect().top < 0) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
}
