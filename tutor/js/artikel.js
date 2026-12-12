// Lernseite (bwlmax.de/lernen/…) im Look der App, aber als eigene Seite: Kopfleiste wie in der App, Punkte-Hintergrund,
// links Max/Marie mit Karten und „Frag Max“, rechts der Erklärtext als Tafel. Oben eine Probeklausur (3 Aufgaben):
// Ergebnis sofort, Auflösung und Lösungswege mit kostenlosem Konto (Anmeldung direkt hier, man bleibt auf der Seite).
// Unten rechts Lexikon und Taschenrechner. Jeder Knopf führt nahtlos in die App zum Thema.
import { ico, ls } from './util.js';
import { face, PERSONA, tutorFace } from './face.js';

const tr = (e, d) => { try { window.BM && window.BM.track(e, d); } catch (x) {} };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const XLS = '<svg class="lp-xls" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.2 1.5h8.3l5.3 5.3v13.7a2 2 0 0 1-2 2H6.2a2 2 0 0 1-2-2V3.5a2 2 0 0 1 2-2z" fill="#179a52"/><path d="M14.5 1.5v3.6a1.7 1.7 0 0 0 1.7 1.7h3.6z" fill="#8fd1ac"/><text x="12" y="17.2" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="6.6" fill="#fff">XLS</text></svg>';
const LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.4"/><path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5"/></svg>';
const BOARD = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>';
const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none"/></svg>';

const CSS = `
html.bm-artikel:root{background:#ebe4d8!important}html.bm-artikel:root body,html.bm-artikel:root[data-theme] body{background:#ebe4d8 radial-gradient(rgba(0,0,0,.3) 1.3px,transparent 1.7px) 0 0/22px 22px fixed!important;color:#0a0a0a}
html.bm-artikel .ba-top,html.bm-artikel .ba-card,html.bm-artikel .ba-bar{display:none!important}
.lp-top{position:sticky;top:0;z-index:60;display:flex;align-items:center;gap:14px;padding:16px max(20px,calc((100vw - 1500px)/2));font-family:Geist,system-ui,sans-serif;transition:background .25s,box-shadow .25s}
.lp-top{transition:transform .35s cubic-bezier(.16,1,.3,1),opacity .25s,background .25s,box-shadow .25s}.lp-side{transition:top .35s cubic-bezier(.16,1,.3,1)}
.lp-top.sc{background:rgba(235,228,216,.86);-webkit-backdrop-filter:saturate(1.3) blur(14px);backdrop-filter:saturate(1.3) blur(14px);box-shadow:0 10px 30px -22px rgba(60,40,10,.45)}
.lp-brand{flex:none;display:flex;align-items:center;gap:9px;text-decoration:none;color:#0a0a0a;font:850 19px/1 Geist,system-ui,sans-serif;letter-spacing:-.025em}

.lp-nav{flex:1;min-width:0;display:flex;gap:10px}
.lp-tn{flex:1 1 0;min-width:0;display:flex;align-items:center;justify-content:center;gap:10px;height:58px;padding:0 18px;border-radius:999px;color:#fff!important;text-decoration:none!important;font:800 18px/1 Geist,system-ui,sans-serif;letter-spacing:-.01em;white-space:nowrap;box-shadow:inset 0 1px 0 rgba(255,255,255,.35),inset 0 -2px 0 rgba(0,0,0,.12),0 12px 24px -16px rgba(0,0,0,.5);transition:transform .18s cubic-bezier(.16,1,.3,1),filter .18s;position:relative;overflow:hidden}
.lp-tn::after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.28) 45%,transparent 60%);transform:translateX(-120%);transition:transform .7s}
.lp-tn:hover{transform:translateY(-2px);filter:brightness(1.06)}.lp-tn:hover::after{transform:translateX(120%)}
.lp-tn .ico{width:24px;height:24px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.lp-tn .lp-ib,html.bm-artikel:root .lp-top .lp-tn .lp-ib{display:grid;place-items:center;width:36px;height:36px;border-radius:12px;background:rgba(255,255,255,.22)!important;background-image:none!important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.25)}
.lp-tn .lp-ib.lp-ibx,html.bm-artikel:root .lp-top .lp-tn .lp-ib.lp-ibx{background:#fff!important;box-shadow:0 4px 10px -4px rgba(0,0,0,.35)}.lp-ib.lp-ibx .lp-xls{width:28px;height:28px;padding:0;background:none}
.lp-tutor{background:linear-gradient(110deg,#1a5fc4,#1f6fe0 38%,#2a7fe8 72%,#7bb0f1)}
.lp-tf{width:44px;height:44px;border-radius:50%;background:#fff;flex:none;overflow:hidden;margin-left:-8px}
.lp-tf{display:grid;place-items:center}.lp-tf .face{width:100%;height:100%;margin:0}.lp-tf .face>svg{transform:scale(.82);transform-origin:50% 58%}
.lp-or{background:linear-gradient(110deg,#c2500f,#e0681f 40%,#f39b52)}
.lp-li{background:linear-gradient(110deg,#4a30b0,#6a4ee0 42%,#9b7cf0);box-shadow:inset 0 0 0 2px rgba(255,255,255,.9),0 0 0 2.5px #fff,0 0 0 4.5px #6a4ee0,0 14px 26px -14px #6a4ee0}
.lp-gr{background:linear-gradient(110deg,#0d6b38,#179a52 45%,#4cc38a)}
.lp-xls{width:26px;height:26px;background:#fff;border-radius:7px;padding:2px}
.lp-new{font:800 11px/1 Geist,sans-serif;letter-spacing:.06em;background:#fff;color:#0d6b38;padding:5px 8px;border-radius:999px}
.lp-cta{flex:none;display:inline-flex;align-items:center;height:52px;padding:0 22px;border-radius:999px;background:#fff;color:#1a5fc4!important;text-decoration:none!important;font:800 16px/1 Geist,sans-serif;box-shadow:0 0 0 1.5px rgba(26,95,196,.25),0 12px 24px -16px rgba(26,95,196,.6);transition:transform .18s}
.lp-cta:hover{transform:translateY(-2px)}
.lp-wrap{display:grid;grid-template-columns:minmax(360px,430px) minmax(0,1fr);gap:30px;max-width:1500px;margin:6px auto 60px;padding:0 max(20px,calc((100vw - 1500px)/2));align-items:start;font-family:Geist,system-ui,sans-serif}
.lp-side{position:sticky;top:100px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:14px;padding:4px 0 20px;height:calc(100vh - 110px);min-height:560px}
.bm-wm{margin:0 0 2px;font:900 34px/1 Geist,system-ui,sans-serif;letter-spacing:-.02em;color:#0a0a0a;text-align:center;display:flex;align-items:center;justify-content:center;gap:5px}.bm-wm b{font-weight:900;background:linear-gradient(110deg,#1a5fc4,#2f7cf6 55%,#5aa2f7);-webkit-background-clip:text;background-clip:text;color:transparent}
.lp-for{margin:0;font:900 28px/1.05 Geist,sans-serif;letter-spacing:-.035em;text-align:center}.lp-for span{color:#6f6a62}
.lp-side .lp-face{margin-top:30px}.lp-face{width:124px;height:124px;filter:drop-shadow(0 14px 18px rgba(60,40,10,.25))}
.lp-face .face{width:100%;height:100%}
.lp-bub{position:relative;width:100%;background:#fff;border-radius:24px;padding:16px 20px;text-align:center;box-shadow:0 20px 40px -26px rgba(60,40,10,.55)}
.lp-bub::before{content:"";position:absolute;top:-9px;left:50%;width:18px;height:18px;background:#fff;transform:translateX(-50%) rotate(45deg);border-radius:4px}
.lp-bub b{display:block;font:800 19px/1.25 Geist,sans-serif;letter-spacing:-.02em;margin-bottom:6px}
.lp-bub span{display:block;color:#52525b;font-size:15px;line-height:1.45}
.lp-bub .lp-gpt{display:inline-flex;width:auto;color:#fff;font-size:12px;line-height:1;align-items:center;gap:6px;margin-bottom:10px;padding:5px 11px;border-radius:999px;background:#0a0a0a;color:#fff;font:700 12px/1 Geist,sans-serif;letter-spacing:.02em}
.lp-go{display:flex;align-items:center;justify-content:center;gap:10px;width:auto;height:50px;padding:0 24px;border-radius:999px;color:#fff!important;text-decoration:none!important;font:800 16px/1 Geist,sans-serif;letter-spacing:-.01em;background:linear-gradient(110deg,#1a5fc4,#2f7cf6 55%,#5aa2f7);box-shadow:inset 0 1px 0 rgba(255,255,255,.35),0 12px 22px -14px #1a5fc4;position:relative;overflow:hidden;transition:transform .18s}
.lp-go::after{content:none}
.lp-go:hover{transform:translateY(-2px)}.lp-side .lp-go,.lp-mob .lp-go{align-self:center}
.lp-go svg{width:20px;height:20px}
@keyframes lpShine{0%,55%{transform:translateX(-120%)}85%,100%{transform:translateX(120%)}}
.lp-free{margin:-4px 0 0;color:#6f6a62;font-size:13.5px;text-align:center}.lp-free b{color:#0a0a0a}
.lp-cards{display:grid;grid-template-columns:1fr 1fr;gap:12px;width:100%}
.lp-card{display:flex;flex-direction:column;gap:5px;padding:13px 14px;border-radius:20px;background:#fff;text-decoration:none!important;color:#0a0a0a!important;border:1.5px solid #e4dcf8;box-shadow:0 16px 30px -24px rgba(60,40,10,.6);transition:transform .18s,box-shadow .18s;position:relative}
.lp-card:hover{transform:translateY(-3px);box-shadow:0 22px 34px -22px rgba(60,40,10,.6)}
.lp-card.k{border-color:#cdeee9}
.lp-ci{display:grid;place-items:center;width:36px;height:36px;border-radius:13px;color:#fff;background:linear-gradient(135deg,#6a4ee0,#9b7cf0)}
.lp-card.k .lp-ci{background:linear-gradient(135deg,#0f9b8e,#36c2b2)}
.lp-ci .ico{width:22px;height:22px;stroke:#fff;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.lp-card b{font:800 15.5px/1.25 Geist,sans-serif;color:#4a30b0}.lp-card.k b{color:#0b7a70}
.lp-card small{color:#71717a;font-size:13px;line-height:1.4}
.lp-ask{display:flex;align-items:center;gap:8px;width:100%;padding:8px 8px 8px 18px;border-radius:999px;background:#fff;box-shadow:0 16px 30px -22px rgba(60,40,10,.6);border:1.5px solid #e7e1d6}
.lp-ask input{flex:1;min-width:0;border:0;outline:0;background:transparent;font:500 15.5px/1.3 Geist,sans-serif;color:#0a0a0a}
.lp-ask button{flex:none;height:44px;padding:0 18px;border:0;border-radius:999px;cursor:pointer;color:#fff;font:800 15px/1 Geist,sans-serif;background:linear-gradient(110deg,#1a5fc4,#2f7cf6)}
.lp-tafel{min-width:0;background:#fff;border-radius:28px;box-shadow:0 30px 60px -34px rgba(60,40,10,.55),0 0 0 1px rgba(0,0,0,.04);overflow:hidden}
.lp-tbar{display:flex;align-items:center;gap:12px;padding:14px 18px 14px 22px;border-bottom:1px solid #f0ece4;background:linear-gradient(#fff,#fdfbf8)}
.lp-tbar>svg{width:22px;height:22px;flex:none;stroke:#0a0a0a;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.lp-tbar b{flex:1;min-width:0;font:750 16px/1.2 Geist,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lp-zeig{flex:none;display:inline-flex;align-items:center;gap:8px;height:42px;padding:0 18px;border-radius:999px;color:#fff!important;text-decoration:none!important;font:800 15px/1 Geist,sans-serif;background:linear-gradient(110deg,#1a5fc4,#2f7cf6);box-shadow:0 10px 20px -12px #1a5fc4}
.lp-zeig svg{width:14px;height:14px}
.lp-fs[hidden]{display:none!important}
.lp-tfs{flex:none;display:grid;place-items:center;width:42px;height:42px;border-radius:12px;border:1.5px solid #e7e1d6;background:#fff;cursor:pointer;color:#0a0a0a}.lp-tfs:hover{background:#f4f1ea}.lp-tfs .ico{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
html.lp-only .lp-top,html.lp-only .lp-side,html.lp-only .lp-mob{display:none!important}html.lp-only .lp-wrap{grid-template-columns:minmax(0,1fr);max-width:1100px;margin-top:20px}.lp-fs{flex:none;display:grid;place-items:center;width:52px;height:52px;border-radius:16px;border:1.5px solid #e7e1d6;background:#fff;box-shadow:0 10px 20px -16px rgba(60,40,10,.5);cursor:pointer;color:#0a0a0a;transition:background .15s}.lp-fs:hover{background:#f4f1ea}.lp-fs .ico{width:20px;height:20px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}

.lp-tafel .seo-art{max-width:none!important;margin:0!important;padding:26px clamp(20px,3.4vw,46px) 40px!important;background:transparent!important;border:0!important;box-shadow:none!important;border-radius:0!important}
.lp-test{margin:26px 0;padding:22px;border-radius:24px;background:linear-gradient(160deg,#f3efff,#faf8ff 55%,#fff);border:2px solid #d9cffb;box-shadow:0 18px 40px -30px rgba(74,48,176,.6)}
.lp-test .lp-th{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin-bottom:16px}
.lp-tag{display:inline-flex;align-items:center;gap:6px;padding:6px 11px;border-radius:999px;background:linear-gradient(110deg,#4a30b0,#6a4ee0);color:#fff;font:800 11.5px/1 Geist,sans-serif;letter-spacing:.08em}
.lp-test h3{flex:1 1 100%;margin:0!important;font:850 23px/1.2 Geist,sans-serif!important;letter-spacing:-.025em;color:#1c1340}
.lp-test .lp-th small{color:#6b6390;font-size:14px}
.lp-q{padding:14px 0;border-top:1px solid #e6defd}
.lp-q p.lp-qt{margin:0 0 10px!important;font:650 16px/1.45 Geist,sans-serif;color:#0a0a0a}
.lp-os{display:grid;gap:8px}
.lp-o{display:flex;align-items:center;gap:12px;width:100%;text-align:left;padding:12px 14px;border-radius:14px;border:1.5px solid #e4e4e7;background:#fff;cursor:pointer;font:500 15.5px/1.35 Geist,sans-serif;color:#0a0a0a;transition:border-color .15s,background .15s,transform .15s}
.lp-o:hover:not(:disabled){border-color:#6a4ee0;transform:translateX(2px)}
.lp-o .k{flex:none;display:grid;place-items:center;width:28px;height:28px;border-radius:9px;background:#f4f4f5;font:800 13px/1 Geist,sans-serif;color:#52525b}
.lp-o.on{border-color:#6a4ee0;background:#f3efff}.lp-o.on .k{background:#6a4ee0;color:#fff}
.lp-o.ok{border-color:#1f7a45;background:#e7f6ec}.lp-o.ok .k{background:#1f7a45;color:#fff}
.lp-o.no{border-color:#b42318;background:#fdecec}.lp-o.no .k{background:#b42318;color:#fff}
.lp-o.hid{filter:blur(0);background:#f6f3ff;border-color:#d9cffb}.lp-o.hid .k{background:#bdb0f3;color:#fff}
.lp-o:disabled{cursor:default}
.lp-why{margin:10px 0 0!important;padding:12px 14px;border-radius:12px;background:#fff;border:1px solid #ece7fd;color:#3f3f46;font-size:15px;line-height:1.55}
.lp-why.blur{filter:blur(5px);user-select:none;pointer-events:none}
.lp-cf{display:flex;justify-content:flex-end;padding-top:10px}.lp-cf[hidden],.lp-sum[hidden]{display:none!important}
.lp-check{height:52px;padding:0 26px;border:0;border-radius:999px;cursor:pointer;color:#fff;font:850 16px/1 Geist,sans-serif;background:linear-gradient(110deg,#4a30b0,#6a4ee0 55%,#9b7cf0);box-shadow:0 14px 26px -14px #4a30b0}
.lp-check:disabled{opacity:.45;cursor:default;box-shadow:none}
.lp-sum{margin-top:16px;padding:18px;border-radius:20px;background:#fff;border:1.5px solid #d9cffb;text-align:center}
.lp-score{display:flex;align-items:center;justify-content:center;gap:14px;margin:0 0 6px!important}
.lp-ring{--p:0;width:74px;height:74px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(#6a4ee0 calc(var(--p)*1%),#ece7fd 0);font:900 22px/1 Geist,sans-serif;color:#1c1340;position:relative}
.lp-ring::before{content:"";position:absolute;inset:8px;border-radius:50%;background:#fff}.lp-ring span{position:relative}
.lp-score b{font:850 20px/1.25 Geist,sans-serif;text-align:left;letter-spacing:-.02em}
.lp-sum p{margin:6px 0 14px!important;color:#52525b;font-size:15px;line-height:1.5}
.lp-unlock{display:inline-flex;align-items:center;justify-content:center;gap:10px;min-height:56px;padding:0 26px;border:0;border-radius:999px;cursor:pointer;color:#fff;font:850 17px/1 Geist,sans-serif;background:linear-gradient(110deg,#1a5fc4,#2f7cf6 55%,#5aa2f7);box-shadow:0 16px 30px -14px #1a5fc4;position:relative;overflow:hidden}
.lp-unlock::after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.32) 45%,transparent 60%);animation:lpShine 3s ease-in-out infinite}
.lp-unlock svg{width:20px;height:20px;stroke:#fff;fill:none;stroke-width:2.2}
.lp-sum .lp-unlock{margin:0 auto!important;width:fit-content;max-width:100%}
.lp-sum small{display:block;margin-top:10px;color:#71717a;font-size:13px}
.lp-sum .lp-g{position:relative;max-width:420px;margin:4px auto 0}.lp-sum .lp-g[hidden]{display:none!important}
.lp-mail{display:block;margin:12px auto 0;padding:6px 10px;border:0;background:none;color:#5b3fc4;font:700 14px/1.2 Geist,sans-serif;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.lp-next{display:inline-flex;margin-top:12px;font:800 15px/1 Geist,sans-serif;color:#4a30b0!important}
.lp-tm{margin:0;padding:14px clamp(20px,3.4vw,46px) 22px;border-top:1px solid #f0ece4;color:#8a857c;font-size:12.5px;line-height:1.5}
.lp-mob{display:none}
.lp-top *,.lp-wrap *,.lp-top,.lp-wrap{box-sizing:border-box}
.lp-go svg,.lp-zeig svg,.lp-unlock svg{display:inline-block;flex:none}
.lp-go,.lp-zeig,.lp-unlock{display:flex!important;flex-direction:row!important;align-items:center!important;justify-content:center!important}.lp-zeig{display:inline-flex!important}
.seo-art section.lp-test{margin:26px 0;padding:22px}
.seo-art .lp-mob{margin:16px 0 18px}
@media (max-width:1099px){
 .lp-top{gap:10px;padding:10px 12px}
 .lp-brand,.lp-cta{display:none}
 .lp-nav{overflow-x:auto;scrollbar-width:none;gap:8px;padding:4px 2px 6px}.lp-nav::-webkit-scrollbar{display:none}
 .lp-tn{flex:0 0 auto;height:46px;font-size:15px;padding:0 14px;gap:8px}.lp-tf{width:34px;height:34px;margin-left:-6px}.lp-tn .lp-ib{width:28px;height:28px;border-radius:9px}.lp-tn .ico{width:19px;height:19px}.lp-new{display:none}
 .lp-tutor{margin-left:5px}
 .lp-wrap{grid-template-columns:1fr;padding:0 10px;margin-top:4px;gap:0}
 .lp-side{display:none}
 .lp-tafel{border-radius:24px}
 .lp-tbar{padding:10px 12px 10px 16px}.lp-zeig{height:38px;padding:0 14px;font-size:14px}
 .lp-mob{display:flex;flex-direction:column;gap:12px;margin:18px 0}
 .lp-mob .lp-mrow{display:flex;align-items:center;gap:12px}
 .lp-mob .lp-face{width:80px;height:80px;flex:none}
 .lp-mob .lp-bub{text-align:left;padding:14px 16px;border:1.5px solid #ece6db;box-shadow:none}
 .lp-mob .lp-bub::before{top:50%;left:-9px;transform:translateY(-50%) rotate(45deg);border-left:1.5px solid #ece6db;border-bottom:1.5px solid #ece6db}
 .lp-mob .lp-bub b{font-size:17px}.lp-mob .lp-bub span{font-size:14.5px}
 .lp-test{margin:20px -6px;padding:18px 14px}.lp-test h3{font-size:20px!important}
}
html.ak-full .lp-side,html.ak-full .lp-mob{display:none!important}html.ak-full .lp-wrap{grid-template-columns:minmax(0,1fr)!important;max-width:1500px}html.ak-full .lp-tafel .seo-art{max-width:none!important;padding:40px clamp(20px,4vw,60px) 44px!important}
@media (prefers-reduced-motion:reduce){.lp-go::after,.lp-unlock::after{animation:none}.lp-tn,.lp-card,.lp-go{transition:none}}
`;

export function mountArtikel(lp) {
  const art = document.getElementById('seo-art');
  if (!art || document.querySelector('.lp-top')) return;
  const slug = lp.slug || '', thema = lp.thema || slug || 'bwl';
  const full = String(lp.title || '').split(/[:|–]/)[0].trim() || (art.querySelector('h1') || {}).textContent || 'BWL';
  // Thema ohne Anhängsel („Abschreibung Übungen mit Lösungen“ → „Abschreibung“)
  const ak = lp.ak || '';
  // Probeklausuren: ganze Seitenbreite für die Klausur – Kopfleiste bleibt, keine linke Max-Spalte
  if (ak) document.documentElement.classList.add('ak-full');
  const name = ak && lp.fach ? lp.fach : full.replace(/\s+(Übungen|Aufgaben|Klausuraufgaben|Klausur)\b.*$/i, '').replace(/\s+(einfach erklärt|berechnen|erklärt|lernen)\b.*$/i, '').replace(/\s*\([^)]*\)\s*$/, '').trim() || full;
  const marie = PERSONA() === 'marie', who = marie ? 'Marie' : 'Max';
  const q0 = location.search;
  const gpt = /[?&]utm_source=[^&]*(chatgpt|openai)/i.test(q0) || /chatgpt\.com|openai\.com/i.test(document.referrer || '');
  const src = gpt ? 'chatgpt' : 'seo';
  const U = w => `utm_source=${src}&utm_medium=lernen&utm_campaign=${encodeURIComponent(slug)}-${w}&lpthema=${encodeURIComponent(name)}&lpback=${encodeURIComponent('/lernen/' + slug)}`;
  const base = w => `/?thema=${encodeURIComponent(thema)}&${U(w)}`;
  const app = (route, w) => `/?${U(w)}#/app/${route}`;
  const tool = k => `/?${U(k)}&lptool=1#/app/ueben/${k}`;
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  document.body.style.overflow = '';
  tr('Lernseite geöffnet', slug);
  if (gpt) tr('Lernseite ChatGPT', slug);

  // ---------- Kopfleiste wie in der App ----------
  const top = document.createElement('header'); top.className = 'lp-top';
  const ib = n => `<span class="lp-ib">${ico(n)}</span>`;
  const KAL = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 9.6h17M8 3v4M16 3v4"/><text x="12" y="18.2" text-anchor="middle" font-size="7.6" font-weight="800" font-family="system-ui,sans-serif" fill="currentColor" stroke="none">${new Date().getDate()}</text></svg>`;   // „Heute“ wie in der App (Ben 12.12.): Kalenderblatt statt Max-Logo
  top.innerHTML = `    <nav class="lp-nav" aria-label="Bereiche">
      <a rel="nofollow" class="lp-tn lp-tutor" href="${base('nav')}" data-lp="nav-tutor"><span class="lp-ib">${KAL}</span>Heute</a>
      <a rel="nofollow" class="lp-tn lp-or" href="${app('klausuren', 'nav')}" data-lp="nav-klausuren">${ib('exam')}Meine Klausuren</a>
      <a rel="nofollow" class="lp-tn lp-li" href="${app('ueben', 'nav')}" data-lp="nav-lernen">${ib('brain')}Lernen &amp; Bibliothek</a>
      <a rel="nofollow" class="lp-tn lp-gr" href="${app('tools', 'nav')}" data-lp="nav-excel"><span class="lp-ib lp-ibx">${XLS}</span>Excel-Tools<span class="lp-new">NEU</span></a>
    </nav><button class="lp-fs" type="button" aria-label="Vollbild" title="Vollbild">${ico('expand')}</button>`;
  document.body.prepend(top);
  // Beim Lesen verschwindet die Kopfleiste, ganz oben ist sie wieder da
  const onSc = () => { const v = scrollY > 8; if (top.classList.contains('sc') !== v) top.classList.toggle('sc', v); }; const D0 = document.documentElement; addEventListener('scroll', onSc, { passive: true }); onSc();

  // ---------- Links: Max/Marie, Karten, Frag Max ----------
  const hi = ak === 'exam' ? `${esc(name)}-Klausur? Ich drück dir die Daumen.` : ak ? 'Klausur-Training wie an der Uni.' : gpt ? `Von ChatGPT hier? Gute Wahl.` : `„${esc(name)}“? Kriegen wir hin.`;
  const sub = ak === 'exam' ? 'Timer an, Handy weg. Wenn du hängst, hab ich bei jeder Teilaufgabe einen Tipp für dich.' : ak ? 'Eigene Probeklausuren nach dem Muster echter Uni-Klausuren – mit Timer, Punkten und Note.' : gpt ? `Ich rechne dir „${esc(name)}“ an der Tafel vor – kostenlos, ohne Anmeldung.`
    : `Ich rechne es dir an der Tafel vor – kostenlos, ohne Anmeldung.`;
  const cards = ak ? `<div class="lp-cards">
      <a class="lp-card" href="/altklausuren" data-lp="ak-alle"><span class="lp-ci">${ico('exam')}</span><b>Alle Probeklausuren</b><small>Nach Fach suchen, jede mit Timer und Note</small></a>
      <a class="lp-card k" href="${app('klausuren', 'ak')}" rel="nofollow" data-lp="ak-plan"><span class="lp-ci">${ico('cards')}</span><b>Klausurplan &amp; Lerntools</b><small>Kostenlos freischalten, bis zur Klausur durchgetaktet</small></a>
    </div>` : `<div class="lp-cards">
      <a class="lp-card" href="${tool('quiz')}" rel="nofollow" data-lp="karte-quiz"><span class="lp-ci">${ico('exam')}</span><b>Klausurfragen zu ${esc(name)}</b><small>Auf Klausurniveau, mit Musterlösung</small></a>
      <a class="lp-card k" href="${tool('karten')}" rel="nofollow" data-lp="karte-karten"><span class="lp-ci">${ico('cards')}</span><b>Karteikarten &amp; Podcast</b><small>Zum Wiederholen, in Sekunden fertig</small></a>
    </div>`;
  const goBtn = w => ak === 'exam' ? `<a class="lp-go lp-akgo" href="#ak-start" data-lp="ak-${w}">${PLAY}Klausur starten</a>` : ak ? `<a class="lp-go" href="#ak-liste" data-lp="ak-${w}">${PLAY}Probeklausur auswählen</a>` : `<a class="lp-go" rel="nofollow" href="${base(w)}" data-lp="${w}">${PLAY}Mit ${who} an der Tafel lernen</a>`;
  const free = '';
  const ask = ak ? '' : `<form class="lp-ask" data-lp="frag"><input type="text" maxlength="300" placeholder="z. B. Erklär mir ${esc(name)} an einem Beispiel" aria-label="Frag ${who}"><button type="submit">Frag ${who}</button></form>`;
  const side = document.createElement('aside'); side.className = 'lp-side'; side.setAttribute('aria-label', `Mit ${who} lernen`);
  side.innerHTML = `<div class="bm-wm" aria-hidden="true">BWL <b>Max</b></div><h2 class="lp-for">Für BWL- &amp; Wiwi-<span>Studenten.</span></h2><div class="lp-face"></div>
    <div class="lp-bub">${gpt ? '<span class="lp-gpt">Von ChatGPT empfohlen</span>' : ''}<b>${hi}</b><span>${sub}</span></div>${goBtn('links')}${free}${cards}${ask}`;

  // ---------- Rechts: der Erklärtext als Tafel ----------
  const wrap = document.createElement('div'); wrap.className = 'lp-wrap';
  const tafel = document.createElement('main'); tafel.className = 'lp-tafel';
  tafel.innerHTML = `<div class="lp-tbar">${BOARD}<b>${esc(full)}</b><a class="lp-zeig" rel="nofollow" href="${base('tafel')}" data-lp="tafel-zeig">${PLAY}${who} zeigt’s dir</a><button class="lp-tfs" type="button" aria-label="Nur die Erklärung groß" title="Nur die Erklärung groß">${ico('expand')}</button></div><div class="lp-tbody"></div>`;
  art.before(wrap); wrap.append(side, tafel); tafel.querySelector('.lp-tbody').append(art);
  // Markenhinweis (Excel, YouTube werden nur als Wort genannt, keine fremden Logos)
  tafel.insertAdjacentHTML('beforeend', '<p class="lp-tm">Microsoft und Excel sind Marken der Microsoft Corporation, YouTube ist eine Marke von Google LLC. BWL Max steht in keiner Verbindung zu diesen Unternehmen und wird von ihnen weder unterstützt noch gesponsert.</p>');

  // Vollansicht (oben rechts an der Tafel): nur die Tafel über den ganzen Bildschirm, wo der Browser es kann echtes Vollbild
  const fsB = top.querySelector('.lp-fs'), D = document.documentElement;
  const fsOn = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const fsSet = on => { fsB.innerHTML = ico(on ? 'shrink' : 'expand'); fsB.setAttribute('aria-label', on ? 'Vollansicht beenden' : 'Vollansicht'); fsB.title = fsB.getAttribute('aria-label'); };
  fsB.addEventListener('click', () => {
    const on = !fsOn(); fsSet(on); tr('Lernseite Karte', slug + ':vollansicht');
    try { if (on) { const rq = D.requestFullscreen || D.webkitRequestFullscreen; if (rq) rq.call(D); } else if (fsOn()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) {}
  });
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(ev => document.addEventListener(ev, () => fsSet(fsOn())));
  if (!(D.requestFullscreen || D.webkitRequestFullscreen)) fsB.hidden = true;
  // Nur die Erklärung groß: Kopfleiste und linke Spalte weg, Tafel über die ganze Breite (zurück mit demselben Knopf oder Esc)
  const tfs = tafel.querySelector('.lp-tfs');
  const only = on => { D.classList.toggle('lp-only', on); tfs.innerHTML = ico(on ? 'shrink' : 'expand'); tfs.title = on ? 'Zurück zur normalen Ansicht' : 'Nur die Erklärung groß'; tfs.setAttribute('aria-label', tfs.title); };
  tfs.addEventListener('click', () => { const on = !D.classList.contains('lp-only'); only(on); tr('Lernseite Karte', slug + ':nur-erklaerung'); tafel.scrollIntoView({ block: 'start' }); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && D.classList.contains('lp-only')) only(false); });
  // Handy: Max/Marie und der Start-Knopf direkt unter der Kurzfassung (dort, wo man ohne Scrollen hinschaut)
  const mob = document.createElement('div'); mob.className = 'lp-mob';
  mob.innerHTML = `<div class="lp-mrow"><div class="lp-face"></div><div class="lp-bub">${gpt ? '<span class="lp-gpt">Von ChatGPT empfohlen</span>' : ''}<b>${hi}</b><span>${sub}</span></div></div>${goBtn('handy')}${free}`;
  const kurz = art.querySelector('.ln-kurz'), meta = art.querySelector('.ln-meta');
  (art.querySelector('h1') || meta || kurz).after(mob);

  // ---------- Probeklausur (aus dem Mini-Quiz der Seite) ----------
  if (!ak) probe(art, { slug, thema, name, who, U, after: kurz || mob });
  else import('./altklausur.js').then(m => { if (ak === 'exam') m.mountAK(art, { slug, who }); else m.mountAKIndex(art); }).catch(() => {});
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('.lp-akgo'); if (!a) return; e.preventDefault(); const b = document.querySelector('.ak-bar [data-k=start]'); if (b && /starten/.test(b.textContent)) b.click(); else (document.querySelector('.ak-bar') || art).scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  // Karten und „Frag Max“ am Handy nach der Probeklausur
  const mob2 = document.createElement('div'); mob2.className = 'lp-mob'; mob2.innerHTML = cards + ask;
  (art.querySelector('.lp-test') || mob).after(mob2);

  // Gesichter: lebendig, in der gewählten Persona
  document.querySelectorAll('.lp-face, .lp-tf').forEach(el => { try { face(el, { follow: !el.classList.contains('lp-tf') }); } catch (e) { const t = tutorFace(); el.innerHTML = `<img src="${t.src}" alt="" style="width:100%;height:100%">`; } });

  // Frag Max: Frage mitnehmen in die App, dort antwortet Max sofort an der Tafel
  document.querySelectorAll('.lp-ask').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault(); const v = f.querySelector('input').value.trim();
    ls.set('tutor.pendingAsk', v ? `${v} (Thema: ${name})` : `Erklär mir „${name}“ von Grund auf – mit Beispiel an der Tafel.`);
    tr('Lernseite Karte', slug + ':frag'); location.href = `/?${U('frag')}#/app/tutor`;
  }));
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('[data-lp]'); if (a && a.tagName === 'A') tr('Lernseite Karte', slug + ':' + a.dataset.lp); });

  // Unten rechts: Lexikon und Taschenrechner (wie in der App)
  import('./dock.js').then(m => m.mountDock()).catch(() => {});
}

function probe(art, { slug, thema, name, who, U, after }) {
  const sec = art.querySelector('.ln-quiz') && art.querySelector('.ln-quiz').closest('section');
  const raw = [...art.querySelectorAll('.ln-quiz .ln-q')].map(el => ({
    q: (el.querySelector('p.q') || {}).innerHTML || '', r: +el.dataset.r,
    o: [...el.querySelectorAll('ol > li')].map(li => li.innerHTML),
    e: (el.querySelector('details p.e') || {}).innerHTML || ''
  })).filter(x => x.q && x.o.length > 1);
  if (!raw.length) return;
  const box = document.createElement('section'); box.className = 'lp-test'; box.id = 'probetest'; box.setAttribute('aria-label', 'Probeklausur');
  box.innerHTML = `<div class="lp-th"><span class="lp-tag">${LOCK.replace('<svg', '<svg width="12" height="12" style="stroke:#fff;fill:none;stroke-width:2.4"')} PROBEKLAUSUR</span><small>${raw.length} Aufgaben · 60 Sekunden · Ergebnis sofort</small><h3>Wärst du bei „${esc(name)}“ klausurbereit?</h3></div>`
    + raw.map((x, i) => `<div class="lp-q" data-r="${x.r}"><p class="lp-qt">${x.q.replace(/^\s*\d+\.\s*/, `<b>${i + 1}.</b> `)}</p><div class="lp-os">${x.o.map((o, j) => `<button class="lp-o" type="button"><span class="k">${'ABCD'[j]}</span><span>${o}</span></button>`).join('')}</div><div class="lp-why" hidden>${x.e}</div></div>`).join('')
    + '<div class="lp-cf"><button class="lp-check" type="button" disabled>Auswerten</button></div><div class="lp-sum" hidden></div>';
  after.after(box);
  // Das alte Mini-Quiz mit offenen Lösungen fällt weg – die Probeklausur ersetzt es (Inhaltsverzeichnis zeigt dorthin)
  if (sec) sec.remove();
  art.querySelectorAll('a[href="#quiz"]').forEach(a => { a.setAttribute('href', '#probetest'); a.textContent = 'Probeklausur: ' + raw.length + ' Aufgaben'; });

  const qs = [...box.querySelectorAll('.lp-q')].map(el => ({ el, r: +el.dataset.r, pick: -1, btns: [...el.querySelectorAll('.lp-o')], why: el.querySelector('.lp-why') }));
  const go = box.querySelector('.lp-check'), sum = box.querySelector('.lp-sum');
  const acc = () => { try { return JSON.parse(localStorage.getItem('tutor.account') || 'null'); } catch (e) { return null; } };
  let started = false;
  qs.forEach(q => q.btns.forEach((b, i) => b.addEventListener('click', () => {
    if (box.classList.contains('done')) return;
    if (!started) { started = true; tr('Lernseite Karte', slug + ':probe-start'); }
    q.pick = i; q.btns.forEach((x, j) => x.classList.toggle('on', j === i));
    go.disabled = qs.some(x => x.pick < 0);
  })));
  const reveal = () => {
    box.classList.add('open');
    qs.forEach(q => {
      q.btns.forEach(b => b.classList.remove('ok', 'no', 'hid', 'on'));
      q.btns[q.pick].classList.add(q.pick === q.r ? 'ok' : 'no'); q.btns[q.r].classList.add('ok');
      q.why.hidden = false; q.why.classList.remove('blur');
    });
    sum.querySelectorAll('.lp-lock').forEach(x => x.remove());
    const a = document.createElement('a'); a.className = 'lp-next'; a.href = `/?thema=${encodeURIComponent(thema)}&ziel=quiz&${U('probe-weiter')}`;
    a.textContent = 'Weiter mit echten Klausuraufgaben →'; sum.append(a);
  };
  const result = () => {
    if (box.classList.contains('done')) return;
    box.classList.add('done');
    const n = qs.length, score = qs.filter(q => q.pick === q.r).length;
    tr('Lernseite Karte', `${slug}:probe-${score}/${n}`);
    // Eigene Antwort zeigt sofort richtig/falsch – welche stattdessen richtig ist und warum, kommt mit dem Konto
    qs.forEach(q => { q.btns.forEach(b => { b.disabled = true; b.classList.remove('on'); }); q.btns[q.pick].classList.add(acc() ? 'hid' : q.pick === q.r ? 'ok' : 'no'); q.why.hidden = false; q.why.classList.add('blur'); });
    go.parentElement.hidden = true;
    const msg = score === n ? 'Stark. Alles richtig – fast.' : score === n - 1 ? 'Knapp. Eine hat dich erwischt.' : score ? 'Da geht noch was.' : 'Gut, dass das jetzt passiert und nicht in der Klausur.';
    sum.innerHTML = `<div class="lp-score"><span class="lp-ring" style="--p:${Math.round(score / n * 100)}"><span>${score}/${n}</span></span><b>${score} von ${n} richtig.<br>${msg}</b></div>`;
    sum.hidden = false;
    if (acc()) { reveal(); return; }
    const falsch = n - score;
    sum.insertAdjacentHTML('beforeend', `<p class="lp-lock">${falsch ? `${falsch === 1 ? 'Eine Antwort war' : falsch + ' Antworten waren'} falsch. Welche richtig gewesen wäre und den kompletten Lösungsweg siehst du mit deinem kostenlosen Konto – ein Klick mit Google, du bleibst auf dieser Seite.` : 'Den kompletten Lösungsweg zu jeder Aufgabe siehst du mit deinem kostenlosen Konto – ein Klick mit Google, du bleibst auf dieser Seite.'}</p>
      <div class="m-rl-gw lp-g lp-lock"></div><button class="lp-mail lp-lock" type="button">oder mit E-Mail freischalten</button><small class="lp-lock">Kostenlos · kein Abo · keine Kreditkarte</small>`);
    const done = () => { if (!acc()) return; tr('Lernseite Karte', slug + ':probe-angemeldet'); reveal(); setTimeout(() => box.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300); };
    // Google-Knopf direkt im Ergebnis: ein Klick statt erst Fenster öffnen
    const gEl = sum.querySelector('.lp-g');
    import('./google.js').then(m => m.googleButton(gEl, () => { try { window.BM && window.BM.track('Anmeldung begonnen', 'Google'); } catch (x) {} done(); })).catch(() => { gEl.hidden = true; });
    // Klick in Googles Rahmen sieht die Seite nicht direkt – der Fokus wandert dabei ins iframe
    let gSeen = false; const gClick = () => setTimeout(() => { if (!gSeen && gEl.contains(document.activeElement)) { gSeen = true; tr('Lernseite Karte', slug + ':probe-frei'); } }, 0);
    window.addEventListener('blur', gClick);
    sum.querySelector('.lp-mail').addEventListener('click', async () => {
      tr('Lernseite Karte', slug + ':probe-mail');
      try {
        const m = await import('./account.js');
        await m.openAuth({ registerTitle: 'Auflösung freischalten', loginTitle: 'Willkommen zurück', registerSub: `Kostenlos – dann siehst du sofort, welche richtig war und warum. ${who} erklärt dir danach jeden Fehler.`, why: 'Lernseite Probeklausur', strong: true });
      } catch (e) {}
      done();
    });
  };
  go.addEventListener('click', result);
}
