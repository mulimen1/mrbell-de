// BWL-Schach (#/app/schach, Einladung #/app/schach/<CODE>): echtes Schach, Schlagen kostet eine BWL-Frage.
// Gegen Prof. Bilanz (läuft im Browser, Kern in schachkern.js, rechnet im Worker) oder gegen Kommilitonen
// (Hub: /api/bwlmax/schach, ohne Konto, Zug um Zug mit Push oder Blitz live). Richtig = Figur fällt,
// falsch/Zeit um/Fenster gewechselt = Zug verfällt; im Schach ist stattdessen Schlagen für diesen Zug gesperrt.
// Ohne Konto: alles mit fertigen Themen spielbar, Partien und Verlauf nur bis zum Schließen (sessionStorage).
import { h, ico, ls, toast } from './util.js';
import { L, EN } from './i18n.js';
import { getAccount } from './api.js';
import * as FP from './fahrplan.js';
import { figFace, myFigNow, pro } from './duellkern.js';
import { Brett, suche, STUFEN, mF, mT, mPr, istSchlag, P, N, B, R, Q, K, W, S } from './schachkern.js';
import { figurenBereit, figSvg, miniBrett, schachBild, START } from './schachfig.js';

const API = window.TUTOR_SCHACH || 'https://hub.mrbell.de/api/bwlmax/schach';
const SITE = 'https://www.bwlmax.de/#/app/schach/';
const KEY = 'bm.schach', ABZ = 'bm.schachAbz', HIST = 'bm.schachHist', FR = 'bm.schachFr', EIGEN = 'tutor.schachEigen', WAHL = 'bm.schachWahl', NAME = 'tutor.duellName';
const dkey = () => new Date().toLocaleDateString('sv-SE');
const tr = (e, d) => { try { window.BM && window.BM.track(e, d || ''); } catch (x) {} };
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const pick = a => a[Math.floor(Math.random() * a.length)];
const sekFuer = (q, o) => Math.max(15, Math.min(35, Math.round(10 + (String(q).length + o.join('').length) / 25)));
const gast = () => !getAccount();
// Speicher: mit Konto dauerhaft, als Gast nur bis zum Schließen
const sp = {
  get(k, d) { try { const v = (gast() ? sessionStorage : localStorage).getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { const s = gast() ? sessionStorage : localStorage; if (v == null) s.removeItem(k); else s.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
// Gerade angemeldet: was als Gast gespielt wurde, übernehmen
function gastUebernehmen() {
  if (gast()) return;
  for (const k of [KEY, ABZ, HIST, FR]) {
    try {
      const v = sessionStorage.getItem(k); if (v == null) continue;
      let neu = JSON.parse(v); const alt = JSON.parse(localStorage.getItem(k) || 'null');
      if (k === HIST && Array.isArray(alt)) neu = [...neu, ...alt.filter(x => !neu.some(y => y.id === x.id))].slice(0, 60);
      else if ((k === FR || k === ABZ) && alt) neu = Object.assign({}, alt, neu);
      else if (k === KEY && alt) neu = alt;
      localStorage.setItem(k, JSON.stringify(neu)); sessionStorage.removeItem(k);
    } catch (e) {}
  }
}
const kontoSync = () => { if (gast()) return; import('./me.js').then(M => M.updateMe(m => { m.schach = { h: (sp.get(HIST, []) || []).slice(0, 40), a: sp.get(ABZ, {}) }; }, { quiet: true })).catch(() => {}); };
function kontoHolen() {
  if (gast()) return;
  return import('./me.js').then(M => { const m = M.getMe && M.getMe(); const r = m && m.schach; if (!r) return; const h0 = sp.get(HIST, []) || []; const all = [...h0, ...(r.h || []).filter(x => !h0.some(y => y.id === x.id))].sort((a, b) => b.d - a.d).slice(0, 60); sp.set(HIST, all); const a0 = sp.get(ABZ, {}) || {}; for (const [k, v] of Object.entries(r.a || {})) a0[k] = Math.max(a0[k] || 0, v || 0); sp.set(ABZ, a0); }).catch(() => {});
}

const STUFE = {
  assistent: { n: L('Assistent', 'Assistant'), d: L('Für den Einstieg. Macht Fehler.', 'For starters. Makes mistakes.'), st: 1, abz: 'bronze' },
  professor: { n: L('Professor', 'Professor'), d: L('Spielt solide. Du musst nachdenken.', 'Plays solidly. You’ll have to think.'), st: 2, abz: 'silber' },
  dekan: { n: L('Dekan', 'Dean'), d: L('Volle Stärke. Nur für Mutige.', 'Full strength. Only for the brave.'), st: 3, abz: 'gold' }
};
const ABZN = { bronze: L('Bronze', 'Bronze'), silber: L('Silber', 'Silver'), gold: L('Gold', 'Gold') };
const TEMPO = {
  ohne: { n: L('Ohne Uhr', 'No clock'), s: L('in Ruhe denken', 'take your time'), tc: null },
  zug: { n: L('Zug um Zug', 'Turn by turn'), s: L('ziehen, wann ihr Zeit habt', 'move whenever you like'), tc: null },
  b3: { n: L('Blitz 3+2', 'Blitz 3+2'), s: L('3 Min + 2 s pro Zug', '3 min + 2 s per move'), tc: [180000, 2000] },
  b5: { n: L('Blitz 5+3', 'Blitz 5+3'), s: L('5 Min + 3 s pro Zug', '5 min + 3 s per move'), tc: [300000, 3000] }
};
const BFARBE = { rechnungswesen: '#2f6b4f', kostenrechnung: '#b4542d', investitionsrechnung: '#2b6cb0', finanzierung: '#7b4bc4', marketing: '#c2417a', management: '#a1721b', vwl: '#0f766e', statistik: '#475569' };
const SPRUCH = {
  start: [L('Soll und Haben – und du hast gleich verloren.', 'Debit and credit – and you’re about to lose.'), L('Ich eröffne. Wie eine Bilanz: ausgeglichen. Noch.', 'I open. Like a balance sheet: balanced. For now.'), L('Schach ist auch nur Kostenrechnung mit Pferden.', 'Chess is just cost accounting with horses.')],
  schlag: [L('Abschreibung auf deine Figur.', 'Write-off on your piece.'), L('Das buche ich als Ertrag.', 'I’ll book that as income.'), L('Außerplanmäßiger Abgang.', 'Unscheduled disposal.')],
  verpatzt: [L('Ähm. Rundungsfehler.', 'Um. Rounding error.'), L('Das war … eine bewusste Investition.', 'That was … a deliberate investment.'), L('Mein Assistent hat das gerechnet.', 'My assistant did the maths.')],
  duSchlag: [L('Gut gebucht. Aber die Prüfung kommt noch.', 'Well booked. But the audit is coming.'), L('Na gut. Die war eh überbewertet.', 'Fine. It was overvalued anyway.')],
  duFalsch: [L('Falsch gebucht – Zug storniert.', 'Wrong entry – move cancelled.'), L('Das hätte im Abschluss Folgen.', 'That would hurt in the year-end close.')],
  schach: [L('Schach! Liquiditätsengpass beim König.', 'Check! Liquidity squeeze for the king.'), L('Schach. Dein König ist unterdeckt.', 'Check. Your king is underfunded.')],
  ruhig: [L('Solide Investition.', 'Solid investment.'), L('Langfristig gedacht.', 'Thinking long-term.'), L('Das ist mein Anlagevermögen.', 'That’s my fixed assets.'), L('Ganz nach Plan. Wie im Budget.', 'All according to plan. Like the budget.')],
  denk: [L('Ich rechne …', 'Calculating …'), L('Moment, ich prüfe die Bücher …', 'One moment, checking the books …'), L('Hmm. Kapitalwert positiv …', 'Hmm. NPV positive …')]
};
const NAMEF = { [P]: L('Bauer', 'pawn'), [N]: L('Springer', 'knight'), [B]: L('Läufer', 'bishop'), [R]: L('Turm', 'rook'), [Q]: L('Dame', 'queen'), [K]: L('König', 'king') };
const WERT = { [P]: 1, [N]: 3, [B]: 3, [R]: 5, [Q]: 9 };
const medaille = (art, gross) => { const c = { bronze: ['#e3a66b', '#9a5a26'], silber: ['#eef1f6', '#8a95ab'], gold: ['#ffe066', '#c48a00'] }[art]; return `<svg viewBox="0 0 64 64" class="sc-med${gross ? ' gross' : ''}" aria-hidden="true"><path d="M20 4h10l6 18-8 4zM44 4H34l-6 18 8 4z" fill="#2f6b4f" stroke="#14201a" stroke-width="2"/><circle cx="32" cy="40" r="19" fill="${c[0]}" stroke="#14201a" stroke-width="3"/><circle cx="32" cy="40" r="13" fill="none" stroke="${c[1]}" stroke-width="2.5"/><path d="M32 32l2.4 5 5.4.8-3.9 3.8.9 5.4L32 44.5 27.2 47l.9-5.4-3.9-3.8 5.4-.8z" fill="${c[1]}"/></svg>`; };
const uhrText = ms => { ms = Math.max(0, ms); if (ms < 10000) return (ms / 1000).toFixed(1).replace('.', ','); const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

// ---------- Fragen ----------
async function themenGruppen() {
  await FP.ladeThemen();
  const out = [];
  for (const [k, b] of Object.entries(FP.katalog())) {
    const th = (b.themen || []).filter(t => t.t); if (!th.length) continue;
    const n = Math.max(1, Math.round(th.length / 10)), gr = Math.ceil(th.length / n);
    for (let i = 0; i < n; i++) {
      const teil = th.slice(i * gr, (i + 1) * gr); if (!teil.length) continue;
      const nm = teil.filter(t => !/übung|lösung|klausur|exercise|solution|exam/i.test(t.n)), sb = nm.length ? nm : teil;
      out.push({ id: k + '-' + i, b: k, bn: b.name, n: b.name + (n > 1 ? ' ' + (i + 1) : ''), sub: sb.slice(0, 3).map(t => t.n).join(' · '), anz: teil.length, themen: teil.map(t => t.t) });
    }
  }
  return out;
}
const ladeMc = async t => { const u = p => fetch(`/tutor/data/${p}/${encodeURIComponent(t)}.json?v=1`).then(r => { if (!r.ok) throw 0; return r.json(); });
  try { const j = await (EN ? u('mc-en').catch(() => u('mc')) : u('mc')); return (Array.isArray(j) ? j : []).filter(q => q && q[0] && Array.isArray(q[1]) && q[1].length >= 2).map(q => ({ q: q[0], o: q[1], a: 0, e: q[2] || '' })); } catch (e) { return []; } };
const fragenAus = async themen => (await Promise.all(themen.map(ladeMc))).flat().sort(() => Math.random() - .5).slice(0, 80);

// ---------- Server (Kommilitonen) ----------
async function rufe(op, b = {}) {
  let fig = null; try { const Wd = await import('./wardrobe.js'); fig = Wd.myFig(); } catch (e) {}
  const pu = ls.get('tutor.duellPush', null);
  let r, j = null;
  try { r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op, fig, ...(pu ? { pu } : {}), ...b }) }); }
  catch (e) { throw new Error(L('Keine Verbindung. Prüfe dein Internet und versuche es nochmal.', 'No connection. Check your internet and try again.')); }
  try { j = await r.json(); } catch (e) {}
  if (!j) throw new Error(L('Schach ist gerade nicht erreichbar. Versuche es gleich nochmal.', 'Chess is unavailable right now. Try again shortly.'));
  if (!j.ok) throw Object.assign(new Error(j.message || L('Das hat nicht geklappt.', 'That didn’t work.')), { code: j.error });
  return j;
}
const freunde = () => sp.get(FR, {}) || {};
const merkFreund = (code, patch) => { const a = freunde(); a[code] = Object.assign({}, a[code] || {}, patch, { u: Date.now() }); const ks = Object.keys(a).sort((x, y) => a[y].u - a[x].u).slice(0, 30); const o = {}; ks.forEach(k => { o[k] = a[k]; }); sp.set(FR, o); };

// ---------- Rechnen (Worker, sonst direkt) ----------
let worker = null, wid = 0; const warte = new Map();
function rechne(start, zuege, stufe, ohneSchlag) {
  return new Promise(res => {
    const direkt = () => { const b = new Brett(start); zuege.forEach(m => m ? b.make(m) : b.makeNull()); setTimeout(() => res(suche(b, Object.assign({}, STUFEN[stufe], { ohneSchlag })).zug), 20); };
    try {
      if (!worker) { worker = new Worker('/tutor/js/schach-worker.js?v=1', { type: 'module' }); worker.onmessage = e => { const f = warte.get(e.data.id); if (f) { warte.delete(e.data.id); f(e.data); } }; worker.onerror = () => { worker = null; }; }
      const id = ++wid, t = setTimeout(() => { if (warte.has(id)) { warte.delete(id); direkt(); } }, 9000);
      warte.set(id, d => { clearTimeout(t); if (d.fehler || (!d.zug && d.zug !== 0)) direkt(); else res(d.zug); });
      worker.postMessage({ id, fen: start, zuege, stufe, ohneSchlag: !!ohneSchlag });
    } catch (e) { direkt(); }
  });
}

// ---------- Stil: weiße Karten, grün umrahmt, Brett weiß/salbeigrün, Seite mit feinem Schachmuster ----------
const CSS = `
html.sc-page .main{background-image:linear-gradient(rgba(36,74,54,.055) 1px,transparent 1px),linear-gradient(90deg,rgba(36,74,54,.055) 1px,transparent 1px),conic-gradient(rgba(36,74,54,.035) 25%,transparent 0 50%,rgba(36,74,54,.035) 0 75%,transparent 0);background-size:64px 64px,64px 64px,128px 128px;background-position:-1px -1px,-1px -1px,0 0}
:root[data-theme="dark"] html.sc-page .main,html[data-theme="dark"].sc-page .main{background-image:linear-gradient(rgba(180,230,200,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(180,230,200,.05) 1px,transparent 1px),conic-gradient(rgba(180,230,200,.03) 25%,transparent 0 50%,rgba(180,230,200,.03) 0 75%,transparent 0)}
.sc{--sg:#2f6b4f;--sg2:#3e8a63;--sgt:#e9f2ec;--srand:rgba(47,107,79,.32);--sschatten:0 24px 48px -30px rgba(25,75,50,.55),0 3px 0 rgba(47,107,79,.07);--hell:#f1f3ea;--dunkel:#7da386;--rahmen:#1e2b24;
  --star:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z'/%3E%3C/svg%3E");
  max-width:1240px;margin:0 auto;display:grid;grid-template-columns:minmax(0,1fr);gap:20px;padding-bottom:48px;color:var(--ink)}
.sc-k{position:relative;background:var(--panel);border:1.5px solid var(--srand);border-radius:26px;box-shadow:var(--sschatten);padding:24px}
.sc-eye{display:inline-flex;align-items:center;gap:8px;font:700 11.5px/1 var(--mono,ui-monospace,monospace);letter-spacing:.16em;text-transform:uppercase;color:var(--sg)}
.sc-eye .ico{width:15px;height:15px}
.sc-neu{padding:4px 8px;border-radius:999px;background:#ffd23f;color:#3b1600;font:800 10.5px/1 var(--sans);letter-spacing:.06em}
.sc-h2{margin:0;font:850 22px/1.2 var(--sans);letter-spacing:-.02em}
.sc-sub{margin:4px 0 0;color:var(--mute);font:550 14px/1.45 var(--sans)}
.sc-kopf{display:flex;flex-wrap:wrap;align-items:end;justify-content:space-between;gap:8px 16px;margin-bottom:16px}
/* Hero */
.sc-hero{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);gap:30px;align-items:center;padding:34px 38px;overflow:hidden}
.sc-h1{margin:12px 0 0;font:900 clamp(40px,5.4vw,66px)/.95 var(--sans);letter-spacing:-.05em;text-wrap:balance}
.sc-h1 em{font-style:normal;color:var(--sg)}
.sc-lead{margin:14px 0 0;max-width:52ch;font:550 16.5px/1.55 var(--sans);color:var(--ink2)}
.sc-regel{display:flex;flex-wrap:wrap;gap:8px;margin-top:18px}
.sc-regel span{display:inline-flex;align-items:center;gap:8px;padding:8px 12px 8px 8px;border-radius:14px;background:var(--sgt);color:#1d3d2c;font:750 13.5px/1.2 var(--sans)}
.sc-regel b{display:grid;place-items:center;width:24px;height:24px;border-radius:8px;background:var(--sg);color:#fff;font:900 12px/1 var(--sans)}
.sc-vis{position:relative;justify-self:center;width:min(100%,360px);transform:rotate(-4deg);transition:transform .4s cubic-bezier(.2,.9,.3,1)}
.sc-hero:hover .sc-vis{transform:rotate(-2deg) scale(1.02)}
.sc-vis .scm{box-shadow:0 0 0 7px var(--rahmen),0 34px 60px -26px rgba(15,40,28,.7);border-radius:12px}
.sc-vis .sc-vq{position:absolute;display:grid;place-items:center;width:15%;aspect-ratio:1;border-radius:50%;background:#ffd23f;color:#3b1600;border:3px solid var(--rahmen);font:900 clamp(14px,2vw,22px)/1 var(--sans);animation:scvq 2.4s ease-in-out infinite}
@keyframes scvq{50%{transform:translateY(-6px) rotate(8deg)}}
.sc-vis .sc-vf{position:absolute;right:-6%;bottom:-8%;width:34%;filter:drop-shadow(0 10px 18px rgba(0,0,0,.25))}
/* Gegner-Wahl */
.sc-modi{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.sc-modus{all:unset;box-sizing:border-box;cursor:pointer;position:relative;display:grid;grid-template-columns:auto 1fr;gap:6px 16px;align-items:center;padding:18px 20px;border-radius:22px;background:var(--panel);border:2px solid var(--line);transition:border-color .15s,box-shadow .15s,transform .15s}
.sc-modus:hover{transform:translateY(-2px)}
.sc-modus.on{border-color:var(--sg);box-shadow:0 0 0 4px rgba(47,107,79,.14),var(--sschatten)}
.sc-modus .sc-mf{grid-row:span 2;width:76px;height:76px}
.sc-modus b{font:850 19px/1.15 var(--sans)}
.sc-modus small{font:600 13.5px/1.4 var(--sans);color:var(--mute)}
.sc-modus .sc-hak{position:absolute;right:14px;top:14px;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;border:2px solid var(--line);color:transparent}
.sc-modus.on .sc-hak{background:var(--sg);border-color:var(--sg);color:#fff}
.sc-modus .sc-hak .ico{width:15px;height:15px}
.sc-opt{display:grid;gap:18px;margin-top:20px}
.sc-ol{font:800 12px/1 var(--sans);letter-spacing:.08em;text-transform:uppercase;color:var(--mute);margin-bottom:10px}
.sc-stufen{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.sc-stufe,.sc-tempo{all:unset;box-sizing:border-box;cursor:pointer;position:relative;display:grid;gap:4px;padding:14px 16px;border-radius:18px;border:2px solid var(--line);background:var(--panel);transition:border-color .15s,background .15s}
.sc-stufe:hover,.sc-tempo:hover{border-color:var(--srand)}
.sc-stufe.on,.sc-tempo.on{border-color:var(--sg);background:var(--sgt)}
:root[data-theme="dark"] .sc-stufe.on,:root[data-theme="dark"] .sc-tempo.on{background:rgba(47,107,79,.22)}
.sc-stufe b,.sc-tempo b{font:850 16.5px/1.15 var(--sans)}
.sc-stufe small,.sc-tempo small{font:600 12.5px/1.35 var(--sans);color:var(--mute)}
.sc-stars{display:flex;gap:3px}
.sc-stars i{width:14px;height:14px;background:#d4dcd6;-webkit-mask:var(--star) center/contain no-repeat;mask:var(--star) center/contain no-repeat}
.sc-stars i.on{background:#f0a719}
.sc-abz{position:absolute;right:10px;top:10px;width:34px;opacity:.28;filter:grayscale(1)}
.sc-abz.hat{opacity:1;filter:none}
.sc-med{width:100%;height:auto;display:block}.sc-med.gross{width:118px}
.sc-tempi{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.sc-zeile{display:flex;flex-wrap:wrap;align-items:center;gap:12px 22px}
.sc-farbe{display:inline-flex;padding:4px;border-radius:999px;background:var(--panel2,#f3f5f1);border:1px solid var(--line)}
.sc-farbe button{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:7px;padding:8px 14px;border-radius:999px;font:750 13.5px/1 var(--sans);color:var(--ink2)}
.sc-farbe button.on{background:var(--sg);color:#fff}
.sc-farbe i{width:14px;height:14px;border-radius:50%;border:2px solid currentColor}
.sc-farbe i.w{background:#fff}.sc-farbe i.b{background:#1d2420}.sc-farbe i.z{background:linear-gradient(90deg,#fff 50%,#1d2420 50%)}
.sc-name{height:46px;padding:0 16px;border-radius:14px;border:2px solid var(--line);background:var(--panel);color:var(--ink);font:650 15px/1 var(--sans);min-width:220px}
.sc-name:focus{outline:none;border-color:var(--sg)}
/* Themen */
.sc-quelle{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px}
.sc-qu{all:unset;box-sizing:border-box;cursor:pointer;display:grid;grid-template-columns:auto 1fr;grid-template-areas:"i b" "i s";gap:3px 14px;align-items:center;padding:16px 18px;border-radius:20px;border:2px solid var(--line);background:var(--panel);transition:border-color .15s,box-shadow .15s,transform .15s}
.sc-qu:hover{transform:translateY(-2px)}
.sc-qu .sc-qi{grid-area:i;display:grid;place-items:center;width:52px;height:52px;border-radius:16px;color:#fff;background:linear-gradient(140deg,#3e8a63,#2f6b4f);box-shadow:0 10px 18px -10px #2f6b4f}
.sc-qu .sc-qi .ico{width:24px;height:24px}
.sc-qu b{grid-area:b;font:850 17px/1.2 var(--sans)}.sc-qu small{grid-area:s;font:600 13px/1.4 var(--sans);color:var(--mute)}
.sc-qu.on{border-color:var(--sg);box-shadow:0 0 0 4px rgba(47,107,79,.14)}
.sc-qu.eigen .sc-qi{background:linear-gradient(140deg,#ffb37a,#e8772e);box-shadow:0 10px 18px -10px #e8772e}
.sc-qu.eigen.on{border-color:#e8772e;box-shadow:0 0 0 4px rgba(232,119,46,.16)}
.sc-unb svg{width:100%;height:100%}
.sc-vis .scv{transform:none}
.sc-bereiche{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px}
.sc-ber{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:8px;padding:9px 14px;border-radius:999px;border:1.5px solid var(--line);font:750 13.5px/1 var(--sans);color:var(--ink2);background:var(--panel)}
.sc-ber i{width:10px;height:10px;border-radius:50%;background:var(--c)}
.sc-ber.on{border-color:var(--c);background:color-mix(in srgb,var(--c) 12%,var(--panel));color:var(--ink)}
.sc-ber.eigen{--c:#e8772e}
.sc-themen{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}
.sc-th{all:unset;box-sizing:border-box;cursor:pointer;position:relative;overflow:hidden;display:grid;gap:6px;align-content:start;min-height:112px;padding:16px 16px 14px;border-radius:18px;border:2px solid var(--line);background:var(--panel);transition:transform .15s,border-color .15s,box-shadow .15s}
.sc-th::before{content:"";position:absolute;left:0;top:0;bottom:0;width:5px;background:var(--c)}
.sc-th:hover{transform:translateY(-2px);border-color:color-mix(in srgb,var(--c) 45%,var(--line))}
.sc-th.on{border-color:var(--c);box-shadow:0 0 0 4px color-mix(in srgb,var(--c) 16%,transparent)}
.sc-th b{font:850 16px/1.2 var(--sans)}
.sc-th small{font:600 12.5px/1.4 var(--sans);color:var(--mute);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.sc-th em{font-style:normal;justify-self:start;margin-top:auto;padding:4px 9px;border-radius:999px;background:color-mix(in srgb,var(--c) 12%,transparent);color:var(--c);font:800 11.5px/1 var(--sans)}
.sc-th .sc-hak2{position:absolute;right:12px;top:12px;display:none;place-items:center;width:24px;height:24px;border-radius:50%;background:var(--c);color:#fff}
.sc-th.on .sc-hak2{display:grid}.sc-th .sc-hak2 .ico{width:14px;height:14px}
.sc-drop{display:grid;grid-template-columns:auto 1fr;gap:6px 18px;align-items:center;padding:24px;border-radius:20px;border:2.5px dashed #e8a26b;background:#fff8f1;cursor:pointer;transition:background .15s,border-color .15s,transform .15s}
.sc-drop.drag{background:#ffeedd;border-color:#e8772e;transform:scale(1.01)}
:root[data-theme="dark"] .sc-drop{background:rgba(232,119,46,.08)}
.sc-drop .sc-di{grid-row:span 2;display:grid;place-items:center;width:64px;height:64px;border-radius:18px;background:linear-gradient(140deg,#ffb37a,#e8772e);color:#fff}
.sc-drop .sc-di .ico{width:30px;height:30px}
.sc-drop b{font:850 17px/1.2 var(--sans)}
.sc-drop small{font:600 13.5px/1.4 var(--sans);color:var(--mute)}
.sc-docs{display:grid;gap:8px;margin-top:14px}
.sc-such{height:42px;padding:0 14px;border-radius:12px;border:1.5px solid var(--line);background:var(--panel);color:var(--ink);font:600 14px/1 var(--sans)}
.sc-doc{all:unset;cursor:pointer;display:grid;grid-template-columns:auto 1fr auto;gap:12px;align-items:center;padding:10px 14px;border-radius:14px;border:1.5px solid var(--line);background:var(--panel)}
.sc-doc:hover{border-color:#e8a26b}.sc-doc.on{border-color:#e8772e;background:#fff8f1}
:root[data-theme="dark"] .sc-doc.on{background:rgba(232,119,46,.1)}
.sc-doc .ico{width:20px;height:20px;color:#e8772e}
.sc-doc b{font:750 14.5px/1.3 var(--sans);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sc-doc small{font:600 12px/1 var(--sans);color:var(--mute)}
.sc-lock{display:flex;flex-wrap:wrap;align-items:center;gap:12px 16px;padding:18px 20px;border-radius:18px;background:var(--sgt);color:#1d3d2c;font:650 14.5px/1.45 var(--sans)}
.sc-lock .ico{width:22px;height:22px}
/* Knöpfe */
.sc-go{position:relative;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;gap:10px;height:58px;padding:0 30px;border:0;border-radius:999px;cursor:pointer;color:#2b1a00;background:linear-gradient(110deg,#f7c948,#f59e0b);font:850 18px/1 var(--sans);box-shadow:0 16px 28px -14px rgba(245,158,11,.9),inset 0 -3px 0 rgba(0,0,0,.1);text-decoration:none;white-space:nowrap}
.sc-go::after{content:"";position:absolute;top:0;bottom:0;width:30%;left:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent);transform:translate3d(-140%,0,0) skewX(-20deg);will-change:transform;pointer-events:none;animation:scshine 2.8s ease-in-out infinite}
@keyframes scshine{0%,55%{transform:translate3d(-140%,0,0) skewX(-20deg)}100%{transform:translate3d(440%,0,0) skewX(-20deg)}}
.sc-go.gruen{color:#fff;background:linear-gradient(110deg,#3e8a63,#2f6b4f);box-shadow:0 16px 28px -14px rgba(47,107,79,.85),inset 0 -3px 0 rgba(0,0,0,.12)}
.sc-go.ghost{color:var(--sg);background:var(--panel);border:2px solid var(--srand);box-shadow:none}
.sc-go.rot{color:#fff;background:linear-gradient(110deg,#ef4444,#c81e1e);box-shadow:0 14px 26px -14px rgba(200,30,30,.8)}
.sc-go.ghost::after,.sc-go.gruen::after,.sc-go.rot::after{display:none}
.sc-go:disabled{opacity:.6;cursor:default}
.sc-go .ico{width:18px;height:18px}
.sc-start{display:flex;flex-wrap:wrap;align-items:center;gap:12px 18px;margin-top:6px}
.sc-err{margin:0;color:#dc2626;font:650 14px/1.4 var(--sans)}
.sc-err:empty{display:none}
/* Laufende Partien + Verlauf */
.sc-lauf{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}
.sc-lk{all:unset;box-sizing:border-box;cursor:pointer;display:grid;grid-template-columns:72px 1fr;gap:14px;align-items:center;padding:12px;border-radius:18px;border:1.5px solid var(--line);background:var(--panel);transition:transform .15s,border-color .15s}
.sc-lk:hover{transform:translateY(-2px);border-color:var(--srand)}
.sc-lk .scm{box-shadow:0 0 0 2px var(--rahmen);border-radius:6px}
.sc-lk b{font:800 15px/1.25 var(--sans)}
.sc-lk small{display:block;font:600 12.5px/1.35 var(--sans);color:var(--mute)}
.sc-chip{display:inline-flex;align-items:center;gap:6px;margin-top:6px;padding:4px 9px;border-radius:999px;font:800 11.5px/1 var(--sans)}
.sc-chip.dran{background:color-mix(in srgb,#1a5fc4 10%,var(--panel));color:#1a4a8a}.sc-chip.s{background:#dcfce7;color:#166534}.sc-chip.n{background:#fee2e2;color:#991b1b}.sc-chip.u{background:#e5e7eb;color:#374151}.sc-chip.w{background:var(--sgt);color:#1d3d2c}
.sc-stats{display:grid;grid-template-columns:repeat(5,1fr);gap:10px;margin-bottom:16px}
.sc-stat{padding:14px 16px;border-radius:18px;background:var(--sgt);color:#1d3d2c}
:root[data-theme="dark"] .sc-stat{background:rgba(47,107,79,.2);color:var(--ink)}
.sc-stat b{display:block;font:900 26px/1 var(--sans);font-variant-numeric:tabular-nums}
.sc-stat small{font:700 12px/1.3 var(--sans);opacity:.8}
.sc-bar{display:flex;height:10px;border-radius:999px;overflow:hidden;background:#e5e7eb;margin-bottom:16px}
.sc-bar i{display:block;height:100%}.sc-bar .s{background:#22c55e}.sc-bar .u{background:#9ca3af}.sc-bar .n{background:#ef4444}
.sc-leer{padding:22px;border-radius:18px;border:2px dashed var(--line);color:var(--mute);font:600 14.5px/1.5 var(--sans);text-align:center}
/* Spiel */
.sc-spiel{display:grid;grid-template-columns:minmax(230px,1fr) auto minmax(250px,1fr);gap:18px;align-items:start}
.sc-seite{display:grid;gap:14px;align-content:start}
.sc-brettw{position:relative;justify-self:center;padding:9px}
.sc-brett{position:relative;width:min(calc(100vh - 230px),620px,calc(100vw - 640px));width:min(calc(100dvh - 230px),620px,calc(100vw - 640px));min-width:300px;aspect-ratio:1;border-radius:12px;overflow:hidden;box-shadow:0 0 0 8px var(--rahmen),0 0 0 9px rgba(255,255,255,.1),0 40px 70px -34px rgba(15,40,28,.75);touch-action:none;user-select:none;-webkit-user-select:none}
.sc-fel{position:absolute;inset:0;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr)}
.sc-q{position:relative;background:var(--hell)}
.sc-q.d{background:var(--dunkel)}
.sc-q.last::after,.sc-q.sel::after{content:"";position:absolute;inset:0;background:rgba(246,214,90,.5)}
.sc-q.sel::after{background:rgba(246,214,90,.72)}
.sc-q.chk::after{content:"";position:absolute;inset:0;background:radial-gradient(circle,rgba(239,68,68,.95) 0,rgba(239,68,68,.55) 38%,transparent 72%)}
.sc-q.ziel::before{content:"";position:absolute;left:50%;top:50%;width:30%;height:30%;transform:translate(-50%,-50%);border-radius:50%;background:rgba(20,45,32,.3);z-index:2}
.sc-q.ziel.schlag::before{width:86%;height:86%;background:none;border:5px solid rgba(214,158,20,.75);box-sizing:border-box}
.sc-fr{position:absolute;right:3%;top:3%;z-index:6;display:grid;place-items:center;width:30%;height:30%;border-radius:50%;background:#ffd23f;color:#3b1600;font:900 clamp(10px,1.5vw,15px)/1 var(--sans);border:2px solid var(--rahmen);box-shadow:0 3px 6px rgba(0,0,0,.25)}
.sc-ko{position:absolute;font:800 clamp(9px,1.05vw,12px)/1 var(--sans);color:rgba(30,60,42,.7);pointer-events:none}
.sc-q.d .sc-ko{color:rgba(255,255,255,.85)}
.sc-ko.r{left:5%;top:5%}.sc-ko.f{right:6%;bottom:4%}
.sc-figs{position:absolute;inset:0;pointer-events:none}
.sc-p{position:absolute;width:12.5%;height:12.5%;display:grid;place-items:center;transition:left .26s cubic-bezier(.3,.9,.3,1),top .26s cubic-bezier(.3,.9,.3,1);z-index:4}
.sc-p>svg{width:86%;height:86%}
.sc-p.drag{transition:none;z-index:20;transform:scale(1.14)}
.sc-p.weg{animation:scweg .45s ease-in forwards}
@keyframes scweg{to{transform:scale(.2) rotate(40deg);opacity:0}}
.sc-sp{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:center;padding:14px;border-radius:22px;background:var(--panel);border:1.5px solid var(--srand);box-shadow:var(--sschatten);transition:box-shadow .2s,border-color .2s}
.sc-sp.dran{border-color:var(--sg);box-shadow:0 0 0 4px rgba(47,107,79,.16),var(--sschatten)}
.sc-sp .sc-av{width:58px;height:58px}
.sc-sp b{display:block;font:850 16.5px/1.2 var(--sans)}
.sc-sp small{display:block;font:650 12.5px/1.3 var(--sans);color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sc-sp b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sc-uhr{min-width:86px;padding:9px 12px;border-radius:12px;background:#eef1ec;color:#1d2420;font:800 22px/1 var(--mono,ui-monospace,monospace);text-align:center;font-variant-numeric:tabular-nums}
.sc-uhr.an{background:var(--rahmen);color:#fff}
.sc-uhr.knapp{background:#dc2626;color:#fff;animation:scpuls .8s ease-in-out infinite alternate}
@keyframes scpuls{to{opacity:.75}}
.sc-say{grid-column:1/-1;position:relative;padding:10px 14px;border-radius:4px 16px 16px 16px;background:var(--sgt);color:#1d3d2c;font:700 14px/1.4 var(--sans)}
.sc-say:empty{display:none}
.sc-say.denkt::after{content:"";display:inline-block;width:1.2em;text-align:left;animation:scdots 1s steps(4) infinite}
@keyframes scdots{0%{content:""}25%{content:"."}50%{content:".."}75%{content:"..."}}
.sc-gesch{display:grid;gap:8px;padding:14px;border-radius:20px;background:var(--panel);border:1.5px solid var(--line)}
.sc-gesch .t{display:flex;justify-content:space-between;align-items:center;font:800 12px/1 var(--sans);letter-spacing:.06em;text-transform:uppercase;color:var(--mute)}
.sc-gesch .t em{font-style:normal;padding:3px 8px;border-radius:999px;background:#dcfce7;color:#166534;letter-spacing:0}
.sc-gesch .f{display:flex;flex-wrap:wrap;gap:2px;min-height:34px}
.sc-gesch .f span{width:34px;height:34px;animation:screin .35s cubic-bezier(.3,1.5,.5,1) both}
@keyframes screin{from{transform:scale(.3);opacity:0}}
.sc-gesch .f:empty::before{content:attr(data-leer);font:600 13px/34px var(--sans);color:var(--mute)}
.sc-info{display:grid;gap:12px;padding:16px;border-radius:22px;background:var(--panel);border:1.5px solid var(--line)}
.sc-status{display:flex;align-items:center;gap:10px;font:800 15px/1.3 var(--sans)}
.sc-status i{width:12px;height:12px;border-radius:50%;flex:none;background:#22c55e;box-shadow:0 0 0 4px rgba(34,197,94,.2)}
.sc-status.op i{background:#f59e0b;box-shadow:0 0 0 4px rgba(245,158,11,.2)}
.sc-status.warn i{background:#dc2626;box-shadow:0 0 0 4px rgba(220,38,38,.2)}
.sc-zl{display:grid;grid-template-columns:34px 1fr 1fr;gap:0;max-height:220px;overflow:auto;border-radius:12px;background:var(--panel2,#f6f7f4);font:650 13.5px/1 var(--mono,ui-monospace,monospace);font-variant-numeric:tabular-nums}
.sc-zl span{padding:7px 8px}.sc-zl span:nth-child(6n+1),.sc-zl span:nth-child(6n+2),.sc-zl span:nth-child(6n+3){background:rgba(47,107,79,.06)}
.sc-zl .nr{color:var(--mute)}.sc-zl .x{color:#b45309;font-weight:800}.sc-zl .f{color:#dc2626;text-decoration:line-through}
.sc-zl:empty::before{content:attr(data-leer);grid-column:1/-1;padding:12px;color:var(--mute);font-family:var(--sans)}
.sc-mini{display:flex;flex-wrap:wrap;gap:8px}
.sc-mini button{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:7px;padding:9px 13px;border-radius:12px;background:var(--panel2,#f3f5f1);border:1px solid var(--line);font:750 13px/1 var(--sans);color:var(--ink2)}
.sc-mini button:hover{border-color:var(--srand)}
.sc-mini button .ico,.sc-mini button svg{width:16px;height:16px}
.sc-mini button.rot{color:#b91c1c}
.sc-tipp{padding:12px 14px;border-radius:16px;background:#fff8e1;border:1px solid #f3d27a;color:#5a3300;font:650 13px/1.45 var(--sans)}
.sc-top{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;margin-bottom:-4px}
.sc-tb1,.sc-tb2{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:7px;height:40px;padding:0 15px 0 11px;border-radius:999px;background:var(--panel);border:1.5px solid var(--srand);color:var(--sg);font:800 14px/1 var(--sans);box-shadow:0 8px 18px -14px rgba(25,75,50,.6);transition:transform .15s,box-shadow .15s}
.sc-tb1:hover,.sc-tb2:hover{transform:translateY(-1px);box-shadow:0 12px 22px -14px rgba(25,75,50,.8)}
.sc-tb1 .ico,.sc-tb2 .ico{width:17px;height:17px}
.sc-tbh{margin-left:auto;font:650 12.5px/1 var(--sans);color:var(--mute)}
@media (max-width:600px){.sc-tbh{display:none}}
.sc-zur{justify-self:start;display:inline-flex;gap:6px;align-items:center;color:var(--mute);font-weight:700;text-decoration:none}
/* Einladung + Warten */
.sc-ein{display:grid;gap:14px;justify-items:center;text-align:center}
.sc-ein h3{margin:0;font:900 clamp(24px,3vw,32px)/1.1 var(--sans);letter-spacing:-.02em;text-wrap:balance}
.sc-ein p{margin:0;max-width:44ch;color:var(--ink2);font:550 15px/1.5 var(--sans)}
.sc-teilen{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;width:100%}
.sc-teilen button,.sc-teilen a{all:unset;box-sizing:border-box;cursor:pointer;display:grid;justify-items:center;gap:6px;padding:14px 8px;border-radius:16px;border:1.5px solid var(--line);background:var(--panel);font:750 13px/1.2 var(--sans);color:var(--ink)}
.sc-teilen button:hover,.sc-teilen a:hover{border-color:var(--sg)}
.sc-teilen .ti{display:grid;place-items:center;width:42px;height:42px;border-radius:12px;color:#fff}
.sc-teilen .ti svg,.sc-teilen .ti .ico{width:22px;height:22px}
.sc-link{display:flex;align-items:center;gap:8px;width:100%;padding:8px 8px 8px 14px;border-radius:14px;background:var(--panel2,#f3f5f1);font:650 13px/1.3 var(--mono,ui-monospace,monospace);color:var(--ink2);overflow:hidden}
.sc-link .sc-go{width:auto!important;flex:none}
.sc-link span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:left}
.sc-vsz{display:flex;align-items:center;justify-content:center;gap:18px}
.sc-vsz .sc-av{width:96px;height:96px}
.sc-vsz .vs{display:grid;place-items:center;width:52px;height:52px;border-radius:50%;background:linear-gradient(160deg,#ffe066,#ff9a1f);border:3px solid #fff;color:#3b1600;font:900 18px/1 var(--sans);box-shadow:0 8px 18px -8px rgba(0,0,0,.35)}
.sc-fakten{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
/* Overlays: Frage, Umwandlung, Aufgeben, Ergebnis */
.sc-ov{position:absolute;inset:0;z-index:30;display:grid;place-items:center;padding:4%;background:rgba(12,26,18,.55);backdrop-filter:blur(2px);-webkit-backdrop-filter:blur(2px);animation:scin .25s ease-out}
.sc-ov.voll{position:fixed;z-index:1000;padding:16px}
@keyframes scin{from{opacity:0}}
.sc-fk{width:100%;max-width:560px;max-height:100%;overflow:auto;display:grid;gap:12px;padding:22px;border-radius:24px;background:var(--panel);color:var(--ink);border:1.5px solid var(--srand);box-shadow:0 30px 60px -20px rgba(0,0,0,.6);animation:scpop .35s cubic-bezier(.3,1.4,.5,1)}
@keyframes scpop{from{transform:scale(.9);opacity:0}}
.sc-fkh{display:flex;align-items:center;gap:10px;font:800 12.5px/1.25 var(--sans);letter-spacing:.06em;text-transform:uppercase;color:var(--sg)}
.sc-fkh .sc-mf{width:36px;height:36px;flex:none}
.sc-fkh .sec{margin-left:auto;white-space:nowrap;font-variant-numeric:tabular-nums;color:var(--ink2)}
.sc-fkh .sec.hot{color:#dc2626}
.sc-fq{margin:0;padding:15px 17px;border-radius:16px;background:var(--sgt);color:#14261c;font:750 clamp(15.5px,1.9vw,19px)/1.4 var(--sans)}
:root[data-theme="dark"] .sc-fq{background:rgba(47,107,79,.25);color:var(--ink)}
.sc-tb{height:8px;border-radius:999px;background:var(--panel2,#eef1ec);overflow:hidden}
.sc-tb b{display:block;height:100%;transform-origin:left;background:linear-gradient(90deg,#3e8a63,#2f6b4f)}
.sc-tb.hot b{background:linear-gradient(90deg,#fb923c,#dc2626)}
.sc-fo{display:grid;gap:8px}
.sc-fo button{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:10px;min-height:50px;padding:8px 12px;border:2px solid var(--line);border-radius:14px;background:var(--panel);color:var(--ink);font:650 14.5px/1.3 var(--sans);text-align:left;cursor:pointer}
.sc-fo button:hover:not(:disabled){border-color:var(--sg2)}
.sc-fo button .k{display:grid;place-items:center;width:28px;height:28px;border-radius:9px;background:var(--sgt);color:var(--sg);font:800 13px/1 var(--sans)}
.sc-fo button.denk{animation:scdenk 1.1s ease-in-out infinite}
@keyframes scdenk{50%{border-color:var(--sg2)}}
.sc-fo button.ok{border-color:#22c55e;background:#effdf4}.sc-fo button.ok .k{background:#22c55e;color:#fff}
.sc-fo button.no{border-color:#ef4444;background:#fef2f2}.sc-fo button.no .k{background:#ef4444;color:#fff}
.sc-fo button.pr{border-color:#f59e0b;background:#fff7ed}
.sc-fe{padding:12px 14px;border-radius:14px;font:750 14.5px/1.4 var(--sans)}
.sc-fe:empty{display:none}
.sc-fe.ok{background:#dcfce7;color:#15803d}.sc-fe.no{background:#fee2e2;color:#b91c1c}
.sc-fe small{display:block;margin-top:4px;font-weight:550;color:var(--ink2)}
.sc-erg{justify-items:center;text-align:center;gap:12px}
.sc-erg h3{margin:0;font:900 clamp(32px,5vw,46px)/1 var(--sans);letter-spacing:-.03em}
.sc-erg.win h3{color:#16a34a}.sc-erg.lost h3{color:#dc2626}
.sc-erg p{margin:0;max-width:42ch;color:var(--ink2);line-height:1.5}
.sc-erg .sc-med.gross{animation:scmed 1s cubic-bezier(.3,1.5,.5,1) both}
@keyframes scmed{from{transform:scale(.2) rotate(-30deg);opacity:0}}
.sc-ezahl{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:100%}
.sc-ezahl div{padding:10px;border-radius:14px;background:var(--sgt);color:#1d3d2c}
.sc-ezahl b{display:block;font:900 22px/1 var(--sans)}.sc-ezahl small{font:700 11.5px/1.2 var(--sans)}
.sc-sichern{display:grid;gap:8px;width:100%;padding:14px;border-radius:16px;background:#fff8e1;border:1px solid #f3d27a;color:#5a3300;font:650 13.5px/1.45 var(--sans);text-align:left}
.sc-btns{display:flex;flex-wrap:wrap;justify-content:center;gap:10px}
.sc-btns .sc-go{height:50px;font-size:16px;padding:0 22px}
.sc-wahl{display:flex;gap:8px;justify-content:center}
.sc-wahl button{all:unset;cursor:pointer;width:68px;height:68px;border-radius:14px;background:var(--hell);display:grid;place-items:center}
.sc-wahl button:hover{background:#dfe8dc}.sc-wahl button svg{width:80%;height:80%}
/* Nachspielen */
.sc-nach{display:flex;align-items:center;justify-content:center;gap:10px}
.sc-nach button{all:unset;cursor:pointer;display:grid;place-items:center;width:46px;height:46px;border-radius:14px;background:var(--panel2,#f3f5f1);border:1px solid var(--line)}
.sc-nach button .ico{width:20px;height:20px}.sc-nach span{min-width:90px;text-align:center;font:800 14px/1 var(--sans);font-variant-numeric:tabular-nums}
@media (max-width:1100px){.sc-brett{width:min(calc(100dvh - 330px),620px,calc(100vw - 80px))}.sc-spiel{grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-areas:"o m" "b b" "i i"}.sc-spiel>.sc-links{grid-area:o}.sc-spiel>.sc-rechts{grid-area:m}.sc-spiel>.sc-brettw{grid-area:b}}
@media (max-width:980px){
  html.sc-an .asst,html.sc-an .xm-fab,html.sc-an .wd-fab{display:none!important}
  .sc-hero{grid-template-columns:1fr;padding:24px 20px;gap:22px}
  .sc-vis{width:min(80%,300px)}
  .sc-modi{grid-template-columns:1fr}
  .sc-stufen,.sc-tempi{grid-template-columns:1fr}
  .sc-stats{grid-template-columns:repeat(3,1fr)}
  .sc-spiel{grid-template-columns:1fr;grid-template-areas:none;gap:10px}
  .sc-spiel>*{grid-area:auto!important}
  .sc-brett{width:min(calc(100vw - 46px),620px);min-width:0}.sc-brettw{padding:8px}
  .sc-sp{padding:10px 12px;border-radius:18px}.sc-sp .sc-av{width:44px;height:44px}.sc-uhr{font-size:18px;min-width:70px}
  .sc-gesch{padding:8px 12px}.sc-gesch .t{display:none}.sc-gesch .f span{width:24px;height:24px}.sc-gesch .f{min-height:24px}.sc-gesch .f:empty::before{line-height:24px;font-size:12px}
  .sc-ov{position:fixed;z-index:1000;padding:12px;align-items:end}
  .sc-fk{max-height:calc(100dvh - 24px)}
}
@media (max-width:600px){.sc-quelle{grid-template-columns:1fr}.sc-k{padding:18px 16px;border-radius:22px}.sc-lead{font-size:15px}.sc-themen{grid-template-columns:1fr 1fr}.sc-th{min-height:100px;padding:12px}.sc-go{width:100%}.sc-stats{grid-template-columns:repeat(2,1fr)}.sc-teilen{grid-template-columns:1fr 1fr 1fr}.sc-name{width:100%}}
@media (prefers-reduced-motion:reduce){.sc *{animation:none!important;transition:none!important}}
`;
let cssOn = false;
const css = () => { if (cssOn) return; cssOn = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); figurenBereit(); };

// ---------- Seite ----------
const ovWeg = () => document.querySelectorAll('body > .sc-ov').forEach(x => x.remove());
function aufraeumen(ctx) { (ctx.stopp || []).splice(0).forEach(f => { try { f(); } catch (e) {} }); document.documentElement.classList.remove('sc-an'); ovWeg(); import('./quizton.js').then(T => T.stop()).catch(() => {}); }
export function renderSchach(root, { code = '' } = {}) {
  css(); gastUebernehmen();
  document.documentElement.classList.add('sc-page');
  const wrap = h('div', { class: 'sc view-in' }); root.replaceChildren(wrap);
  const ctx = { wrap, alive: true, stopp: [] };
  const c = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  // #/app/schach = Übersicht; /weiter = laufende Partie gegen den Prof; /freund = Übersicht mit „Gegen Kommilitonen“; sonst Einladungscode
  if (c === 'WEITER') { const s = sp.get(KEY, null); if (s && !s.ende && s.zuege) profSpiel(ctx, s); else lobby(ctx); }
  else if (c === 'FREUND' || c === 'PROF') { ls.set(WAHL, Object.assign({}, ls.get(WAHL, {}) || {}, { modus: c === 'FREUND' ? 'freund' : 'prof' })); Promise.resolve(lobby(ctx)).then(() => setTimeout(() => { const z = ctx.wrap.querySelector('#sc-gegen'); if (z && ctx.alive) z.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 350)); }   // Ben 12.12.: direkt im Start-Bereich landen
  else if (c) freundSpiel(ctx, c);
  else lobby(ctx);
  return () => { ctx.alive = false; aufraeumen(ctx); document.documentElement.classList.remove('sc-page'); };
}
const zurLobby = ctx => { if (location.hash !== '#/app/schach') { ctx.alive = false; aufraeumen(ctx); location.hash = '#/app/schach'; } else lobby(ctx); };
// Leiste über jeder Partie: zur Schach-Übersicht oder zu Heute
const partieLeiste = ctx => h('div', { class: 'sc-top' },
  h('button', { class: 'sc-tb1', type: 'button', onclick: () => zurLobby(ctx) }, h('span', { html: ico('left') }), L('Schach-Übersicht', 'Chess overview')),
  h('a', { class: 'sc-tb2', href: '#/app/tutor' }, h('span', { html: ico('home') }), L('Heute', 'Today')),
  h('span', { class: 'sc-tbh' }, L('Deine Partie wird automatisch gespeichert', 'Your game is saved automatically')));
const stern = n => h('span', { class: 'sc-stars' }, [1, 2, 3].map(i => h('i', { class: i <= n ? 'on' : '' })));
const knopf = (cls, txt, icon, onclick, extra = {}) => h('button', Object.assign({ class: 'sc-go ' + cls, type: 'button', onclick }, extra), icon ? h('span', { html: ico(icon) }) : null, txt);

async function lobby(ctx) {
  const { wrap } = ctx; aufraeumen(ctx);
  await kontoHolen();
  const fig = await myFigNow(); if (!ctx.alive) return;
  const W0 = ls.get(WAHL, {}) || {};
  let modus = W0.modus || 'prof', stufe = W0.stufe || 'assistent', tempoP = W0.tempoP || 'ohne', tempoF = W0.tempoF || 'zug', farbe = W0.farbe || 'w', thema = W0.thema || '', ber = W0.ber || '', eigenDoc = null;
  const merk = () => ls.set(WAHL, { modus, stufe, tempoP, tempoF, farbe, thema: thema === 'eigen' ? '' : thema, ber: ber === 'eigen' ? '' : ber });
  const abz = sp.get(ABZ, {}) || {};

  // Hero: worum es geht + Brett als Bild
  const vis = h('div', { class: 'sc-vis', 'aria-hidden': 'true', html: schachBild(EN) });
  const hero = h('section', { class: 'sc-k sc-hero' },
    h('div', {},
      h('span', { class: 'sc-eye' }, h('span', { html: ico('trophy') }), L('BWL-Schach', 'Business chess'), h('span', { class: 'sc-neu' }, L('Neu', 'New'))),
      h('h1', { class: 'sc-h1' }, L('Schlagen darfst du nur, ', 'You may only capture '), h('em', {}, L('wenn du’s weißt.', 'if you know it.'))),
      h('p', { class: 'sc-lead' }, L('Echtes Schach mit BWL-Fragen: Willst du eine Figur schlagen, kommt eine Klausurfrage. Richtig – die Figur fällt. Falsch – dein Zug verfällt. Gegen Prof. Bilanz oder gegen deine Kommilitonen.', 'Real chess with business questions: to capture a piece, answer an exam question. Right – the piece falls. Wrong – your move is lost. Against Prof. Bilanz or your classmates.')),
      h('div', { class: 'sc-regel' }, h('span', {}, h('b', {}, '1'), L('Schlagen = Frage', 'Capture = question')), h('span', {}, h('b', {}, '2'), L('Falsch = Zug verfällt', 'Wrong = move lost')), h('span', {}, h('b', {}, '3'), L('Sieg = Abzeichen + Dreh', 'Win = badge + spin')))),
    vis);
  import('./crewfig.js').then(m => m.crewFace(vis.querySelector('.scv-prof'), 'bilanz', { sofort: true })).catch(() => {});

  // Laufende Partien
  const laufBox = h('div', { class: 'sc-lauf' });
  const lauf = h('section', { class: 'sc-k', hidden: true }, h('div', { class: 'sc-kopf' }, h('div', {}, h('h2', { class: 'sc-h2' }, L('Laufende Partien', 'Games in progress')), h('p', { class: 'sc-sub' }, L('Hier geht’s weiter, wo du aufgehört hast.', 'Pick up where you left off.')))), laufBox);
  const laufen = [];
  const sg = sp.get(KEY, null);
  if (sg && sg.zuege && !sg.ende) { const b0 = new Brett(sg.start); sg.zuege.forEach(m => m ? b0.make(m) : b0.makeNull()); laufen.push(h('button', { class: 'sc-lk', type: 'button', onclick: () => profSpiel(ctx, sp.get(KEY, null)) }, h('div', { html: miniBrett(b0.fen(), { schwarzUnten: sg.me === 'b' }) }), h('div', {}, h('b', {}, 'Prof. Bilanz · ' + STUFE[sg.stufe].n), h('small', {}, (TEMPO[sg.tempo || 'ohne'] || TEMPO.ohne).n + ' · ' + (sg.tn || '')), h('span', { class: 'sc-chip dran' }, L('Weiterspielen', 'Continue'))))); }
  const fr = freunde();
  for (const [c, x] of Object.entries(fr).slice(0, 8)) {
    if (x.ende) continue;
    const chip = h('span', { class: 'sc-chip w' }, '…'), brett = h('div', { html: miniBrett(x.fen || START, { schwarzUnten: x.me === 'b' }) });
    laufen.push(h('a', { class: 'sc-lk', href: '#/app/schach/' + c }, brett, h('div', {}, h('b', { class: 'sc-lkn' }, x.geg ? L('gegen ', 'vs ') + x.geg : L('Offene Herausforderung', 'Open challenge')), h('small', {}, (TEMPO[x.tempo] || TEMPO.zug).n + (x.tn ? ' · ' + x.tn : '')), chip)));
    rufe('sehen', { code: c, tok: x.tok }).then(v => { if (!ctx.alive) return; const b0 = new Brett(); v.zuege.forEach(m => m ? b0.make(m) : b0.makeNull()); brett.innerHTML = miniBrett(b0.fen(), { schwarzUnten: v.farbe === 'b' }); const g2 = v.spieler[1 - v.ich]; merkFreund(c, { fen: b0.fen(), geg: g2 && g2.n, ende: !!v.ende }); const nm = brett.parentElement && brett.parentElement.querySelector('.sc-lkn'); if (nm) nm.textContent = g2 ? L('gegen ', 'vs ') + g2.n : L('Offene Herausforderung', 'Open challenge'); chip.className = 'sc-chip ' + (v.ende ? 'u' : !g2 ? 'w' : v.dran === v.farbe ? 'dran' : 'w'); chip.textContent = v.ende ? L('Beendet', 'Finished') : !g2 ? L('Wartet auf Gegner', 'Waiting for opponent') : v.dran === v.farbe ? L('Du bist dran', 'Your move') : L('Gegner ist dran', 'Opponent’s move'); }).catch(e => { if (e.code === 'weg') { const a = freunde(); delete a[c]; sp.set(FR, a); } chip.textContent = L('nicht erreichbar', 'unavailable'); });
  }
  if (laufen.length) { laufBox.append(...laufen); lauf.hidden = false; }

  // Gegner + Optionen
  const opt = h('div', { class: 'sc-opt' });
  const mProf = h('div', { class: 'sc-mf' }), mFr = h('div', { class: 'sc-mf' });
  const modi = h('div', { class: 'sc-modi' });
  const malModi = () => modi.replaceChildren(
    h('button', { class: 'sc-modus' + (modus === 'prof' ? ' on' : ''), type: 'button', onclick: () => { modus = 'prof'; merk(); malModi(); malOpt(); malStart(); } }, mProf, h('b', {}, L('Gegen Prof. Bilanz', 'Against Prof. Bilanz')), h('small', {}, L('Sofort los. 3 Stufen, Abzeichen von Bronze bis Gold.', 'Start right away. 3 levels, badges from bronze to gold.')), h('span', { class: 'sc-hak', html: ico('check') })),
    h('button', { class: 'sc-modus' + (modus === 'freund' ? ' on' : ''), type: 'button', onclick: () => { modus = 'freund'; merk(); malModi(); malOpt(); malStart(); } }, mFr, h('b', {}, L('Gegen deine Kommilitonen', 'Against your classmates')), h('small', {}, L('Per Link, WhatsApp oder AirDrop herausfordern. Ohne Konto.', 'Challenge via link, WhatsApp or AirDrop. No account needed.')), h('span', { class: 'sc-hak', html: ico('check') })));
  malModi();
  import('./crewfig.js').then(m => m.crewFace(mProf, 'bilanz', { klein: true })).catch(() => {});
  mFr.classList.add('sc-unb'); mFr.innerHTML = UNBEKANNT;
  const nameIn = h('input', { class: 'sc-name', placeholder: L('Dein Name (sieht dein Gegner)', 'Your name (shown to your opponent)'), maxlength: '20', value: ls.get(NAME, '') || (getAccount() && (getAccount().nick || getAccount().name) || '') });
  const tempoWahl = (liste, cur, set) => h('div', { class: 'sc-tempi' }, liste.map(k => h('button', { class: 'sc-tempo' + (cur === k ? ' on' : ''), type: 'button', onclick: () => { set(k); merk(); malOpt(); } }, h('b', {}, TEMPO[k].n), h('small', {}, TEMPO[k].s))));
  const farbWahl = () => h('div', { class: 'sc-farbe' }, [['w', L('Weiß', 'White')], ['b', L('Schwarz', 'Black')], ['z', L('Zufall', 'Random')]].map(([k, n]) => h('button', { type: 'button', class: farbe === k ? 'on' : '', onclick: () => { farbe = k; merk(); malOpt(); } }, h('i', { class: k }), n)));
  function malOpt() {
    if (modus === 'prof') opt.replaceChildren(
      h('div', {}, h('div', { class: 'sc-ol' }, L('Stufe', 'Level')), h('div', { class: 'sc-stufen' }, Object.entries(STUFE).map(([k, x]) => h('button', { class: 'sc-stufe' + (stufe === k ? ' on' : ''), type: 'button', onclick: () => { stufe = k; merk(); malOpt(); } },
        h('span', { class: 'sc-abz' + (abz[k] ? ' hat' : ''), html: medaille(x.abz) }), stern(x.st), h('b', {}, x.n), h('small', {}, x.d),
        h('small', {}, abz[k] ? L(`${ABZN[x.abz]} · ${abz[k]}× gewonnen`, `${ABZN[x.abz]} · won ${abz[k]}×`) : L(`Sieg = ${ABZN[x.abz]}-Abzeichen`, `Win = ${ABZN[x.abz]} badge`)))))),
      h('div', {}, h('div', { class: 'sc-ol' }, L('Tempo', 'Time control')), tempoWahl(['ohne', 'b3', 'b5'], tempoP, k => { tempoP = k; })),
      h('div', { class: 'sc-zeile' }, h('div', {}, h('div', { class: 'sc-ol' }, L('Du spielst', 'You play')), farbWahl())));
    else opt.replaceChildren(
      h('div', {}, h('div', { class: 'sc-ol' }, L('Tempo', 'Time control')), tempoWahl(['zug', 'b3', 'b5'], tempoF, k => { tempoF = k; }),
        h('p', { class: 'sc-sub' }, tempoF === 'zug' ? L('Jeder zieht, wann er Zeit hat. Du bekommst eine Nachricht, wenn du dran bist.', 'Each of you moves whenever you like. You get a notification when it’s your turn.') : L('Live: Ihr spielt gleichzeitig. Während einer BWL-Frage bleibt die Uhr stehen.', 'Live: you both play at the same time. The clock stops during a business question.'))),
      h('div', { class: 'sc-zeile' }, h('div', {}, h('div', { class: 'sc-ol' }, L('Dein Name', 'Your name')), nameIn), h('div', {}, h('div', { class: 'sc-ol' }, L('Du spielst', 'You play')), farbWahl())));
  }
  malOpt();
  const setup = h('section', { class: 'sc-k', id: 'sc-gegen', style: { scrollMarginTop: '90px' } }, h('div', { class: 'sc-kopf' }, h('div', {}, h('h2', { class: 'sc-h2' }, L('Gegen wen spielst du?', 'Who are you playing?')))), modi, opt);

  // Themen
  const quelle = h('div', { class: 'sc-quelle' }), berBox = h('div', { class: 'sc-bereiche' }), themenBox = h('div', { class: 'sc-themen' }, h('p', { class: 'sc-sub' }, L('Themen werden geladen …', 'Loading topics …')));
  let gruppen = [];
  const bereiche = () => [...new Map(gruppen.map(g => [g.b, g.bn])).entries()];
  function malThemen() {
    quelle.replaceChildren(
      h('button', { class: 'sc-qu' + (ber !== 'eigen' ? ' on' : ''), type: 'button', onclick: () => { if (ber === 'eigen') { ber = (gruppen[0] || {}).b || ''; thema = (gruppen.find(g => g.b === ber) || {}).id || ''; merk(); malThemen(); malStart(); } } }, h('span', { class: 'sc-qi', html: ico('library') }), h('b', {}, L('Fertige BWL-Themen', 'Ready-made topics')), h('small', {}, L(`${gruppen.length} Themenpakete aus 8 Fächern – sofort los, ohne Konto`, `${gruppen.length} topic packs from 8 subjects – start now, no account`))),
      h('button', { class: 'sc-qu eigen' + (ber === 'eigen' ? ' on' : ''), type: 'button', onclick: () => { ber = 'eigen'; thema = 'eigen'; malThemen(); malStart(); } }, h('span', { class: 'sc-qi', html: ico('upload') }), h('b', {}, L('Dein eigener Stoff', 'Your own material')), h('small', {}, L('Skript hochladen oder aus der Bibliothek – Max baut die Fragen', 'Upload slides or pick from your library – Max builds the questions'))));
    berBox.hidden = ber === 'eigen';
    berBox.replaceChildren(...bereiche().map(([k, n]) => h('button', { class: 'sc-ber' + (ber === k ? ' on' : ''), type: 'button', style: { '--c': BFARBE[k] || '#2f6b4f' }, onclick: () => { ber = k; if (!gruppen.some(g => g.id === thema && g.b === k)) thema = (gruppen.find(g => g.b === k) || {}).id || ''; merk(); malThemen(); malStart(); } }, h('i'), n)),
      );
    if (ber === 'eigen') return themenBox.replaceChildren(eigenFeld());
    themenBox.replaceChildren(...gruppen.filter(g => g.b === ber).map(g => h('button', { class: 'sc-th' + (thema === g.id ? ' on' : ''), type: 'button', style: { '--c': BFARBE[g.b] || '#2f6b4f' }, onclick: () => { thema = g.id; merk(); malThemen(); malStart(); } },
      h('b', {}, g.n), h('small', {}, g.sub), h('em', {}, L(`${g.anz} Themen`, `${g.anz} topics`)), h('span', { class: 'sc-hak2', html: ico('check') }))));
  }
  // Eigener Stoff: Datei hineinziehen oder ein Skript aus der Bibliothek wählen (Konto nötig, ohne Ticket 1× pro Tag)
  function eigenFeld() {
    if (gast()) return h('div', { class: 'sc-lock', style: { gridColumn: '1/-1' } }, h('span', { html: ico('lock') }), h('span', { style: { flex: '1', minWidth: '220px' } }, h('b', {}, L('Schach mit deinem eigenen Skript', 'Chess with your own slides')), h('br'), L('Max baut die Fragen aus deinem Skript. Dafür brauchst du ein kostenloses Konto – alle fertigen Themen gehen auch ohne.', 'Max builds the questions from your slides. For that you need a free account – all ready-made topics work without one.')),
      knopf('gruen', L('Kostenlos anmelden', 'Sign up free'), 'user', () => import('./account.js').then(m => m.openAuth({ registerTitle: L('BWL-Schach mit deinem Skript – kostenlos', 'Chess with your slides – free'), sub: L('Mit Google in zwei Klicks.', 'Two clicks with Google.'), why: 'Schach', strong: true })).then(() => { if (!gast()) malThemen(); }).catch(() => {})));
    if (!pro() && ls.get(EIGEN, '') === dkey()) return h('div', { class: 'sc-lock', style: { gridColumn: '1/-1' } }, h('span', { html: ico('clock') }), L('Dein Skript-Quiz für heute ist verbraucht. Morgen wieder – mit Ticket unbegrenzt. Die fertigen Themen gehen immer.', 'You’ve used today’s slides quiz. Again tomorrow – unlimited with a ticket. Ready-made topics always work.'));
    const datei = h('input', { type: 'file', accept: '.pdf,.pptx,.docx,.txt,.md', hidden: true });
    const info = h('small', {}, eigenDoc ? L(`Gewählt: ${eigenDoc.name}`, `Selected: ${eigenDoc.name}`) : L('PDF, PowerPoint oder Word hier hineinziehen – oder klicken. Max baut daraus die Fragen.', 'Drop a PDF, PowerPoint or Word file here – or click. Max builds the questions from it.'));
    const drop = h('div', { class: 'sc-drop', role: 'button', tabindex: '0', onclick: () => datei.click(), onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); datei.click(); } } }, h('span', { class: 'sc-di', html: ico('file') }), h('b', {}, eigenDoc ? eigenDoc.name : L('Skript hineinziehen', 'Drop your slides')), info, datei);
    const lies = async f => { if (!f) return; info.textContent = L('Lese die Datei …', 'Reading the file …'); try { const I = await import('./ingest.js'); const d = await I.readFile(f); eigenDoc = { name: d.name, pages: d.pages }; thema = 'eigen'; malThemen(); malStart(); } catch (e) { info.textContent = e.message || String(e); } };
    datei.onchange = () => lies(datei.files[0]);
    ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('drag'); }));
    drop.addEventListener('dragleave', () => drop.classList.remove('drag'));
    drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('drag'); lies(e.dataTransfer && e.dataTransfer.files[0]); });
    const liste = h('div', { class: 'sc-docs' });
    import('./state.js').then(St => {
      const docs = ((St.S && St.S.list) || []).filter(d => !d.sample && Array.isArray(d.pages) && d.pages.length && !d.ohneText);
      if (!docs.length) return;
      const such = h('input', { class: 'sc-such', placeholder: L('Skript in deiner Bibliothek suchen …', 'Search your library …') });
      const box = h('div', { class: 'sc-docs' });
      const mal = () => { const q = such.value.trim().toLowerCase(); box.replaceChildren(...docs.filter(d => !q || String(d.name).toLowerCase().includes(q)).slice(0, 8).map(d => h('button', { class: 'sc-doc' + (eigenDoc && eigenDoc.id === d.id ? ' on' : ''), type: 'button', onclick: () => { eigenDoc = d; thema = 'eigen'; malThemen(); malStart(); } }, h('span', { html: ico('file') }), h('b', {}, d.name), h('small', {}, L(`${d.pages.length} Seiten`, `${d.pages.length} pages`))))); };
      such.oninput = mal; mal();
      liste.replaceChildren(h('div', { class: 'sc-ol', style: { marginTop: '6px' } }, L('… oder aus deiner Bibliothek', '… or from your library')), docs.length > 6 ? such : null, box);
    }).catch(() => {});
    return h('div', { style: { gridColumn: '1/-1' } }, drop, liste);
  }
  themenGruppen().then(g => { gruppen = g; if (!gruppen.some(x => x.id === thema)) { thema = ''; } if (!ber || (ber !== 'eigen' && !gruppen.some(x => x.b === ber))) ber = (gruppen[0] || {}).b || ''; if (!thema && ber !== 'eigen') thema = (gruppen.find(x => x.b === ber) || {}).id || ''; if (ctx.alive) { malThemen(); malStart(); } });
  const err = h('p', { class: 'sc-err' });
  const startBox = h('div', { class: 'sc-start' });
  function malStart() {
    const g = gruppen.find(x => x.id === thema);
    const was = thema === 'eigen' ? (eigenDoc ? eigenDoc.name : '') : g ? g.n : '';
    startBox.replaceChildren(knopf(modus === 'prof' ? '' : 'gruen', modus === 'prof' ? L('Partie starten', 'Start game') : L('Herausforderung erstellen', 'Create challenge'), modus === 'prof' ? 'right' : 'share', los),
      h('span', { class: 'sc-sub', style: { margin: 0 } }, (was ? L('Fragen aus: ', 'Questions from: ') + was : L('Wähle oben ein Thema.', 'Pick a topic above.')) + (modus === 'prof' ? '' : L(' · Danach schickst du deinen Kommilitonen den Link – per WhatsApp, AirDrop oder kopiert.', ' · Then you send your classmates the link – WhatsApp, AirDrop or copied.'))));
  }
  const themaK = h('section', { class: 'sc-k' }, h('div', { class: 'sc-kopf' }, h('div', {}, h('h2', { class: 'sc-h2' }, L('Woraus kommen die Fragen?', 'Where do the questions come from?')), h('p', { class: 'sc-sub' }, L('Jedes Schlagen bringt eine Frage aus diesem Thema – für dich und deinen Gegner.', 'Every capture brings a question from this topic – for you and your opponent.')))), quelle, berBox, themenBox,
    h('div', { style: { marginTop: '20px', display: 'grid', gap: '10px' } }, startBox, err));
  malStart();

  async function los(e) {
    const btn = e.currentTarget; err.textContent = ''; merk();
    let fragen = [], tn = '', th = null;
    btn.disabled = true;
    try {
      if (thema === 'eigen') { if (!eigenDoc) throw new Error(L('Wähle zuerst dein Skript.', 'Pick your slides first.')); fragen = await eigeneFragen(eigenDoc, err); tn = eigenDoc.name; }
      else { const g = gruppen.find(x => x.id === thema); if (!g) throw new Error(L('Wähle ein Thema.', 'Pick a topic.')); fragen = await fragenAus(g.themen); tn = g.n; th = { id: g.id, n: g.n, themen: g.themen }; }
      if (fragen.length < 6) throw new Error(L('Für dieses Thema gibt es zu wenige Fragen.', 'Not enough questions for this topic.'));
    } catch (x) { btn.disabled = false; err.textContent = x.message || ''; return; }
    const col = farbe === 'z' ? (Math.random() < .5 ? 'w' : 'b') : farbe;
    if (modus === 'prof') {
      const T = TEMPO[tempoP] || TEMPO.ohne;
      const neu = { start: START, zuege: [], me: col, stufe, thema, tn, tempo: tempoP, uhr: T.tc ? [T.tc[0], T.tc[0]] : null, lt: Date.now(), fragen, fi: 0, log: [], t: Date.now() };
      sp.set(KEY, neu); tr('Schach', 'Start Prof ' + stufe + ' ' + tempoP);
      return profSpiel(ctx, neu);
    }
    const name = nameIn.value.trim(); if (!name) { btn.disabled = false; err.textContent = L('Gib zuerst deinen Namen ein – dein Gegner will wissen, gegen wen er spielt.', 'Enter your name first – your opponent wants to know who they’re playing.'); nameIn.focus(); return; }
    ls.set(NAME, name);
    try {
      const v = await rufe('neu', { name, tempo: tempoF, farbe, ...(thema === 'eigen' ? { cq: fragen.slice(0, 40), titel: tn } : { th }) });
      merkFreund(v.code, { tok: v.tok, me: v.farbe, tempo: tempoF, tn, fen: START });
      tr('Schach', 'Herausforderung ' + tempoF);
      location.hash = '#/app/schach/' + v.code;
    } catch (x) { btn.disabled = false; err.textContent = x.message; }
  }

  wrap.replaceChildren(hero, lauf, setup, themaK, verlaufKarte(ctx));
}

// 1× pro Tag (Ticket: unbegrenzt) Fragen aus dem eigenen Skript – braucht ein Konto (KI)
async function eigeneFragen(doc, err) {
  if (gast()) throw new Error(L('Für dein eigenes Skript brauchst du ein kostenloses Konto.', 'You need a free account for your own slides.'));
  if (!pro() && ls.get(EIGEN, '') === dkey()) throw new Error(L('Dein Skript-Quiz für heute ist schon verbraucht.', 'You’ve used today’s slides quiz.'));
  err.textContent = L(`Max baut die Fragen aus „${doc.name}“ … (etwa 20 Sekunden)`, `Max is building questions from “${doc.name}” … (about 20 seconds)`);
  err.style.color = 'var(--sg)';
  try {
    const [{ ask }, { forWhole }, { normalize }] = await Promise.all([import('./api.js'), import('./retrieve.js'), import('./quiz.js')]);
    const r = await ask('quiz', { material: forWhole(doc), docName: doc.name, opts: { count: 20, difficulty: 'mittel', types: ['mc'], focus: '' } });
    const fr = (r.data?.questions || []).map(normalize).filter(q => q && q.type === 'mc' && q.options.length >= 3 && q.correct.length === 1)
      .map(q => ({ q: String(q.q || q.question || ''), o: [q.options[q.correct[0]], ...q.options.filter((_, i) => i !== q.correct[0])].slice(0, 4), a: 0, e: String(q.explain || '') })).filter(q => q.q);
    if (!pro()) ls.set(EIGEN, dkey());
    return fr;
  } finally { err.textContent = ''; err.style.color = ''; }
}

// ---------- Ansicht einer Partie (gegen den Prof und gegen Kommilitonen gleich) ----------
// cfg: { me: W|S, br, zuege(), gegner: { n, sub, face(el) }, ich: { n, sub }, tc, darf(), legal(), onZug(m), onAufgeben(), sagt }
async function spielAnsicht(ctx, cfg) {
  const { wrap } = ctx;
  document.documentElement.classList.add('sc-an');
  const TON = await import('./quizton.js'); const C = await import('./crewfig.js');
  const me = cfg.me, op = me ^ 8, br = cfg.br;
  let sel = -1, ziele = [], flip = !!cfg.flip;
  const feld = h('div', { class: 'sc-fel' }), figs = h('div', { class: 'sc-figs' });
  const brett = h('div', { class: 'sc-brett' }, feld, figs);
  const brettW = h('div', { class: 'sc-brettw' }, brett);
  const avOp = h('div', { class: 'sc-av' }), avMe = h('div', { class: 'sc-av' });
  const uhrOp = h('div', { class: 'sc-uhr', hidden: !cfg.tc }), uhrMe = h('div', { class: 'sc-uhr', hidden: !cfg.tc });
  const say = h('div', { class: 'sc-say' });
  const spOp = h('div', { class: 'sc-sp' }, avOp, h('div', {}, h('b', {}, cfg.gegner.n), h('small', {}, cfg.gegner.sub)), uhrOp, cfg.sagt ? say : null);
  const spMe = h('div', { class: 'sc-sp' }, avMe, h('div', {}, h('b', {}, cfg.ich.n), h('small', {}, cfg.ich.sub)), uhrMe);
  const gOp = h('div', { class: 'f', 'data-leer': L('Noch nichts geschlagen', 'Nothing captured yet') }), gMe = h('div', { class: 'f', 'data-leer': L('Noch nichts geschlagen', 'Nothing captured yet') });
  const plusOp = h('em', { hidden: true }), plusMe = h('em', { hidden: true });
  const geschOp = h('div', { class: 'sc-gesch' }, h('div', { class: 't' }, h('span', {}, L(`${cfg.gegner.n} hat geschlagen`, `${cfg.gegner.n} captured`)), plusOp), gOp);
  const geschMe = h('div', { class: 'sc-gesch' }, h('div', { class: 't' }, h('span', {}, L('Du hast geschlagen', 'You captured')), plusMe), gMe);
  const stat = h('div', { class: 'sc-status' }, h('i'), h('span', {}));
  const zl = h('div', { class: 'sc-zl', 'data-leer': L('Noch keine Züge.', 'No moves yet.') });
  const ton = TON.tonKnopf(''); ton.className = '';
  const aufgebenK = h('button', { type: 'button', class: 'rot', onclick: () => aufgebenFragen() }, h('span', { html: ico('flag') }), L('Aufgeben', 'Resign'));
  const extra = h('div', { class: 'sc-mini' });
  const info = h('div', { class: 'sc-info' }, stat,
    h('div', { class: 'sc-tipp' }, L('Felder mit ', 'Squares with '), h('b', {}, '?'), L(' kannst du schlagen – aber nur mit richtiger Antwort auf eine BWL-Frage.', ' can be captured – but only with a correct answer to a business question.')),
    zl, h('div', { class: 'sc-mini' }, aufgebenK, h('button', { type: 'button', onclick: () => { flip = !flip; malen(); } }, h('span', { html: ico('refresh') }), L('Brett drehen', 'Flip board')), ton), extra);
  const links = h('div', { class: 'sc-seite sc-links' }, spOp, geschOp);
  const rechts = h('div', { class: 'sc-seite sc-rechts' }, spMe, geschMe, info);
  wrap.replaceChildren(partieLeiste(ctx), h('div', { class: 'sc-spiel' }, links, brettW, rechts));
  cfg.gegner.face(avOp);
  const fMe = figFace(avMe, await myFigNow(), {});
  const fOp = avOp._face || { pulse() {}, set() {} };
  const sprich = (t, denkt) => { if (!cfg.sagt) return; say.textContent = !t ? '' : denkt ? t.replace(/[.…]+$/, '') : '„' + t + '“'; say.classList.toggle('denkt', !!denkt); };

  // ----- Brett malen -----
  const unten = () => (me === S) !== flip;
  const pos = sq => { let r = sq >> 4, f = sq & 7; if (unten()) { r = 7 - r; f = 7 - f; } return [f * 12.5, r * 12.5]; };
  const sqAt = (x, y) => { const rc = brett.getBoundingClientRect(); let f = Math.floor((x - rc.left) / rc.width * 8), r = Math.floor((y - rc.top) / rc.height * 8); if (f < 0 || f > 7 || r < 0 || r > 7) return -1; if (unten()) { r = 7 - r; f = 7 - f; } return r * 16 + f; };
  const zaehl = c => { const n = { [P]: 8, [N]: 2, [B]: 2, [R]: 2, [Q]: 1 }; for (let s = 0; s < 128; s++) { if (s & 0x88) continue; const p = br.b[s]; if (p && (p & 8) === c && n[p & 7] != null) n[p & 7]--; } return n; };
  let altG = [-1, -1];
  function malen() {
    const zg = cfg.zuege(); const last = zg.length ? zg[zg.length - 1] : 0;
    const chk = br.inCheck() ? br.king[br.turn ? 1 : 0] : -1;
    const qs = [];
    for (let vr = 0; vr < 8; vr++) for (let vf = 0; vf < 8; vf++) {
      const r = unten() ? 7 - vr : vr, f = unten() ? 7 - vf : vf, sq = r * 16 + f;
      const z = ziele.find(m => mT(m) === sq);
      const q = h('div', { class: 'sc-q' + ((r + f) % 2 ? ' d' : '') + (last && (mF(last) === sq || mT(last) === sq) ? ' last' : '') + (sq === sel ? ' sel' : '') + (sq === chk ? ' chk' : '') + (z ? ' ziel' + (istSchlag(z) ? ' schlag' : '') : '') });
      if (vf === 0) q.append(h('span', { class: 'sc-ko r' }, String(8 - r)));
      if (vr === 7) q.append(h('span', { class: 'sc-ko f' }, 'abcdefgh'[f]));
      if (z && istSchlag(z)) q.append(h('span', { class: 'sc-fr' }, '?'));
      qs.push(q);
    }
    feld.replaceChildren(...qs);
    const els = [];
    for (let sq = 0; sq < 128; sq++) { if (sq & 0x88) continue; const p = br.b[sq]; if (!p) continue; const [x, y] = pos(sq); const el = h('div', { class: 'sc-p', 'data-sq': sq, html: figSvg(p) }); el.style.left = x + '%'; el.style.top = y + '%'; els.push(el); }
    figs.replaceChildren(...els);
    // Geschlagene Figuren neben dem Brett + Materialvorteil
    const malG = (el, c) => { const n = zaehl(c); const out = []; let v = 0; for (const t of [Q, R, B, N, P]) for (let i = 0; i < Math.max(0, n[t]); i++) { out.push(h('span', { title: NAMEF[t], html: figSvg(t | c) })); v += WERT[t]; } el.replaceChildren(...out); return [v, out.length]; };
    const [vMe, nMe] = malG(gMe, op), [vOp, nOp] = malG(gOp, me);
    if (altG[0] >= 0 && nMe === altG[0] && nOp === altG[1]) { gMe.querySelectorAll('span').forEach(s => { s.style.animation = 'none'; }); gOp.querySelectorAll('span').forEach(s => { s.style.animation = 'none'; }); }
    else { [...gMe.children].slice(0, Math.max(0, altG[0])).forEach(s => { s.style.animation = 'none'; }); [...gOp.children].slice(0, Math.max(0, altG[1])).forEach(s => { s.style.animation = 'none'; }); }
    altG = [nMe, nOp];
    plusMe.hidden = !(vMe > vOp); plusMe.textContent = '+' + (vMe - vOp); plusOp.hidden = !(vOp > vMe); plusOp.textContent = '+' + (vOp - vMe);
    spMe.classList.toggle('dran', br.turn === me && !cfg.ende()); spOp.classList.toggle('dran', br.turn === op && !cfg.ende());
    // Zugliste: Nr. | Weiß | Schwarz
    const z = []; const b2 = new Brett(cfg.start || START); let nr = 1;
    zg.forEach((m, i) => { if (b2.turn === W) z.push(h('span', { class: 'nr' }, nr + '.')); else if (i === 0) z.push(h('span', { class: 'nr' }, nr + '.'), h('span', {}, '…'));
      if (m) { z.push(h('span', { class: istSchlag(m) ? 'x' : '' }, b2.san(m))); b2.make(m); } else { z.push(h('span', { class: 'f' }, L('verfällt', 'lost'))); b2.makeNull(); }
      if (b2.turn === W) nr++; });
    zl.replaceChildren(...z); zl.scrollTop = zl.scrollHeight;
  }
  const status = (t, art) => { stat.className = 'sc-status' + (art ? ' ' + art : ''); stat.lastChild.textContent = t; };
  const animZug = (m, cb) => {
    const capSq = istSchlag(m) ? (br.b[mT(m)] ? mT(m) : mT(m) + (br.turn === W ? 16 : -16)) : -1;
    if (capSq >= 0) { const el = figs.querySelector(`[data-sq="${capSq}"]`); if (el) el.classList.add('weg'); }
    const el = figs.querySelector(`[data-sq="${mF(m)}"]`);
    if (el) { const [x, y] = pos(mT(m)); el.classList.remove('drag'); el.style.zIndex = 8; el.style.left = x + '%'; el.style.top = y + '%'; }
    TON.sfx('gegner');
    setTimeout(cb, reduce() ? 0 : 280);
  };

  // ----- Eingabe: tippen oder ziehen -----
  const waehle = sq => { if (!cfg.darf()) return; const p = br.b[sq]; if (p && (p & 8) === me) { sel = sq; ziele = cfg.legal().filter(m => mF(m) === sq); } else { sel = -1; ziele = []; } malen(); };
  const versuch = async sq => {
    const kand = ziele.filter(m => mT(m) === sq); if (!kand.length) { waehle(sq); return; }
    let m = kand[0];
    if (kand.length > 1) { const pr = await umwandlung(); if (!pr) { malen(); return; } m = kand.find(x => mPr(x) === pr) || m; }
    sel = -1; ziele = []; malen();
    cfg.onZug(m);
  };
  const drag = { el: null, from: -1, moved: false };
  brett.addEventListener('click', e => { if (drag.moved) return; const sq = sqAt(e.clientX, e.clientY); if (sq < 0) return; if (sel >= 0 && ziele.some(m => mT(m) === sq)) versuch(sq); else waehle(sq); });
  brett.addEventListener('pointerdown', e => {
    if (!cfg.darf()) return; const sq = sqAt(e.clientX, e.clientY); const p = br.b[sq]; if (!p || (p & 8) !== me) return;
    waehle(sq); drag.from = sq; drag.moved = false; drag.el = figs.querySelector(`[data-sq="${sq}"]`); drag.x = e.clientX; drag.y = e.clientY;
    try { brett.setPointerCapture(e.pointerId); } catch (x) {}
  });
  brett.addEventListener('pointermove', e => {
    if (!drag.el) return; if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
    drag.moved = true; const rc = brett.getBoundingClientRect(); drag.el.classList.add('drag');
    drag.el.style.left = ((e.clientX - rc.left) / rc.width * 100 - 6.25) + '%'; drag.el.style.top = ((e.clientY - rc.top) / rc.height * 100 - 6.25) + '%';
  });
  brett.addEventListener('pointerup', e => {
    if (!drag.el) return; const el = drag.el; drag.el = null;
    if (!drag.moved) return; setTimeout(() => { drag.moved = false; }, 0);
    el.classList.remove('drag'); const sq = sqAt(e.clientX, e.clientY);
    if (sq >= 0 && ziele.some(m => mT(m) === sq)) versuch(sq); else malen();
  });
  const ovHin = ov => { if (matchMedia('(max-width:980px)').matches) { ov.classList.add('voll'); document.body.append(ov); } else brett.append(ov); return ov; };
  function umwandlung() {
    return new Promise(res => {
      const ov = h('div', { class: 'sc-ov' }, h('div', { class: 'sc-fk' }, h('div', { class: 'sc-fkh' }, L('Umwandeln in …', 'Promote to …')),
        h('div', { class: 'sc-wahl' }, [Q, R, B, N].map(t => h('button', { type: 'button', 'aria-label': NAMEF[t], html: figSvg(t | me), onclick: () => { ov.remove(); res(t); } }))),
        h('button', { class: 'sc-go ghost', type: 'button', onclick: () => { ov.remove(); res(0); } }, L('Abbrechen', 'Cancel'))));
      ovHin(ov);
    });
  }
  // Aufgeben: echtes Fenster mit Rückfrage
  function aufgebenFragen() {
    if (cfg.ende()) return;
    const ov = h('div', { class: 'sc-ov voll' });
    const zu = () => ov.remove();
    ov.append(h('div', { class: 'sc-fk sc-erg', role: 'dialog', 'aria-modal': 'true' },
      h('div', { class: 'sc-av', style: { width: '84px', height: '84px' } }),
      h('h3', { style: { fontSize: '28px' } }, L('Wirklich aufgeben?', 'Really resign?')),
      h('p', {}, L(`Die Partie gegen ${cfg.gegner.n} ist dann verloren. Noch ist nichts entschieden – ein guter Zug kann alles drehen.`, `You’ll lose the game against ${cfg.gegner.n}. Nothing is decided yet – one good move can turn it around.`)),
      h('div', { class: 'sc-btns' }, knopf('gruen', L('Weiterspielen', 'Keep playing'), 'right', zu), knopf('rot', L('Ja, aufgeben', 'Yes, resign'), 'flag', () => { zu(); cfg.onAufgeben(); }))));
    ov.addEventListener('click', e => { if (e.target === ov) zu(); });
    document.body.append(ov);
    cfg.gegner.face(ov.querySelector('.sc-av'));
    const esc = e => { if (e.key === 'Escape') { zu(); removeEventListener('keydown', esc); } }; addEventListener('keydown', esc);
    ov.querySelector('.sc-go.gruen').focus();
  }
  // ----- Frage beim Schlagen -----
  function frageFenster({ wer, f, figur, auto, gegnerName }) {
    return new Promise(res => {
      const sek = sekFuer(f.q, f.o);
      const ord = f.o.map((o, i) => [i, Math.random()]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
      const tb = h('div', { class: 'sc-tb' }, h('b')), sec = h('span', { class: 'sec' }, sek + ' s'), fe = h('div', { class: 'sc-fe' });
      const mf = h('span', { class: 'sc-mf' });
      let fertig = false, tm = 0;
      const knoepfe = ord.map((i, k) => h('button', { type: 'button', disabled: !!auto, onclick: () => ende(i) }, h('span', { class: 'k' }, 'ABCD'[k]), h('span', {}, f.o[i])));
      const ov = h('div', { class: 'sc-ov' }, h('div', { class: 'sc-fk' },
        h('div', { class: 'sc-fkh' }, mf, wer === 'du' ? L(`Du willst ${figur} schlagen`, `You want to capture ${figur}`) : L(`${gegnerName} will ${figur} schlagen`, `${gegnerName} wants to capture ${figur}`), sec),
        h('p', { class: 'sc-fq' }, f.q), tb, h('div', { class: 'sc-fo' }, knoepfe), fe));
      ovHin(ov);
      if (wer === 'du') { myFigNow().then(x => figFace(mf, x, {})); ton.dataset.laeuft = '1'; TON.start(); } else cfg.gegner.face(mf, true);
      const t0 = Date.now();
      const los = () => { removeEventListener('blur', onBlur); document.removeEventListener('visibilitychange', onVis); };
      const onBlur = () => { if (!fertig && wer === 'du') ende(-1, L('Fenster gewechselt – zählt als falsch.', 'Switched window – counts as wrong.')); };
      const onVis = () => { if (document.hidden) onBlur(); };
      if (wer === 'du') { addEventListener('blur', onBlur); document.addEventListener('visibilitychange', onVis); }
      function ende(i, grund) {
        if (fertig) return; fertig = true; clearInterval(tm); los(); TON.setSpannung(false); TON.stop(); ton.dataset.laeuft = '';
        const ok = i === f.a;
        knoepfe.forEach((b, k) => { b.disabled = true; b.classList.remove('denk'); const oi = ord[k]; if (oi === f.a) b.classList.add('ok'); else if (oi === i) b.classList.add(wer === 'du' ? 'no' : 'pr'); });
        TON.sfx(wer === 'du' ? (ok ? 'richtig' : 'falsch') : (ok ? 'gegner' : 'richtig'));
        fe.className = 'sc-fe ' + (wer === 'du' ? (ok ? 'ok' : 'no') : (ok ? 'no' : 'ok'));
        fe.replaceChildren(wer === 'du' ? (ok ? L('Richtig! Die Figur fällt.', 'Correct! The piece falls.') : (grund || (i < 0 ? L('Zeit um!', 'Time’s up!') : L('Falsch – dein Zug verfällt.', 'Wrong – your move is lost.')))) : (ok ? L(`${gegnerName} liegt richtig – die Figur fällt.`, `${gegnerName} is right – the piece falls.`) : L(`${gegnerName} liegt daneben – sein Zug verfällt!`, `${gegnerName} got it wrong – the move is lost!`)),
          f.e ? h('small', {}, f.e) : null);
        const weiter = knopf('gruen', L('Weiter', 'Continue'), 'right', () => { ov.remove(); res(ok); }); weiter.style.cssText = 'height:48px;width:100%';
        fe.after(weiter); weiter.focus({ preventScroll: true });
        if (wer !== 'du') setTimeout(() => { if (ov.isConnected) { ov.remove(); res(ok); } }, f.e ? 4200 : 2600);
      }
      ctx.stopp.push(() => { if (!fertig) { fertig = true; clearInterval(tm); los(); } ov.remove(); });
      if (auto) { sec.textContent = L('überlegt …', 'thinking …'); tb.style.visibility = 'hidden'; knoepfe.forEach(b => b.classList.add('denk')); setTimeout(() => ende(auto.ok ? f.a : pick(f.o.map((_, i) => i).filter(i => i !== f.a))), auto.ms != null ? auto.ms : (reduce() ? 300 : 1700)); }
      else tm = setInterval(() => { if (!ov.isConnected) { clearInterval(tm); los(); return; } const left = Math.max(0, sek - (Date.now() - t0) / 1000); tb.firstChild.style.transform = `scaleX(${left / sek})`; sec.textContent = Math.ceil(left) + ' s'; const hot = left <= 5; TON.setSpannung(hot); tb.classList.toggle('hot', hot); sec.classList.toggle('hot', hot); if (left <= 0) ende(-1); }, 100);
    });
  }
  // ----- Uhren -----
  const uhren = (u, laeuft) => { if (!u) return; const iMe = me === W ? 0 : 1; uhrMe.textContent = uhrText(u[iMe]); uhrOp.textContent = uhrText(u[1 - iMe]);
    uhrMe.classList.toggle('an', laeuft === me); uhrOp.classList.toggle('an', laeuft === op); uhrMe.classList.toggle('knapp', u[iMe] < 20000 && laeuft === me); uhrOp.classList.toggle('knapp', u[1 - iMe] < 20000 && laeuft === op); };
  return { brett, malen, status, sprich, animZug, frageFenster, uhren, ovHin, fMe, fOp, TON, extra, aufgebenK, ton, reset: () => { sel = -1; ziele = []; } };
}

// ---------- Ergebnis + Verlauf ----------
function verlaufEintrag(e) {
  const hst = sp.get(HIST, []) || [];
  if (hst.some(x => x.id === e.id)) return;
  import('./level.js').then(m => m.spiel('sch:' + e.id, e.erg === 's', 150)).catch(() => {});
  sp.set(HIST, [e, ...hst].slice(0, 60)); kontoSync();
}
const GRUND = {
  matt: L('Schachmatt.', 'Checkmate.'), patt: L('Patt – keiner kann mehr ziehen.', 'Stalemate.'), remis50: L('50 Züge ohne Schlagen oder Bauernzug.', '50 moves without capture or pawn move.'),
  remis3: L('Dreimal dieselbe Stellung.', 'Threefold repetition.'), remisMat: L('Zu wenig Material zum Mattsetzen.', 'Insufficient material.'), aufgabe: L('Aufgegeben.', 'Resigned.'),
  block: L('Im Schach, Frage verpatzt und kein anderer Zug.', 'In check, question missed and no other move.'), zeit: L('Die Zeit ist abgelaufen.', 'Time ran out.')
};
// Ergebnisfenster: erg 's' | 'n' | 'u'
function ergebnisZeigen(V, { erg, grund, titelZusatz, abzeichen, zahlen, revanche, preis, uebersicht }) {
  const box = h('div', { class: 'sc-fk sc-erg ' + (erg === 's' ? 'win' : erg === 'n' ? 'lost' : '') },
    erg === 's' && abzeichen ? h('span', { html: medaille(abzeichen, true) }) : null,
    h('h3', {}, erg === 's' ? L('Gewonnen!', 'You won!') : erg === 'n' ? L('Verloren', 'Lost') : L('Remis', 'Draw')),
    h('p', {}, (grund || '') + (titelZusatz ? ' ' + titelZusatz : '')),
    h('div', { class: 'sc-ezahl' }, zahlen.map(([w, t]) => h('div', {}, h('b', {}, w), h('small', {}, t)))));
  if (gast()) box.append(h('div', { class: 'sc-sichern' }, h('b', {}, erg === 's' ? L('Dein Sieg ist nur bis zum Schließen gespeichert.', 'Your win is only saved until you close the page.') : L('Deine Partien sind nur bis zum Schließen gespeichert.', 'Your games are only saved until you close the page.')),
    L('Mit einem kostenlosen Konto behältst du Abzeichen, Verlauf und Statistik – auf jedem Gerät.', 'With a free account you keep badges, history and stats – on every device.'),
    knopf('gruen', L('Kostenlos sichern', 'Save for free'), 'user', () => import('./account.js').then(m => m.openAuth({ registerTitle: L('Sichere deine Schach-Erfolge – kostenlos', 'Save your chess progress – free'), sub: L('Mit Google in zwei Klicks.', 'Two clicks with Google.'), why: 'Schach', strong: true })).then(() => { if (!gast()) { gastUebernehmen(); kontoSync(); box.querySelector('.sc-sichern')?.remove(); toast(L('Gesichert.', 'Saved.')); } }).catch(() => {}))));
  const btns = h('div', { class: 'sc-btns' }, revanche ? knopf('gruen', L('Revanche', 'Rematch'), 'refresh', revanche) : null, knopf('ghost', L('Zur Übersicht', 'Overview'), 'left', () => { ov.remove(); uebersicht(); }));
  box.append(btns);
  if (preis) import('./los.js').then(LO => { const neu = LO.earnLos(preis, 'schach'); box.insertBefore(neu || LO.losCount() ? knopf('', L('Am Automaten drehen', 'Spin the machine'), 'spark', () => LO.openAutomat()) : h('p', {}, L('Deinen Schach-Dreh für heute hast du schon. Das Ergebnis zählt trotzdem.', 'You already got today’s chess spin. The result still counts.')), btns); }).catch(() => {});
  const ov = h('div', { class: 'sc-ov voll' }, box); ov.addEventListener('click', e => { if (e.target === ov) ov.remove(); });
  setTimeout(() => document.body.append(ov), 700);
  return ov;
}
function verlaufKarte(ctx) {
  const hst = sp.get(HIST, []) || [];
  const k = h('section', { class: 'sc-k' });
  const s = hst.filter(x => x.erg === 's').length, n = hst.filter(x => x.erg === 'n').length, u = hst.filter(x => x.erg === 'u').length;
  const fr = hst.reduce((a, x) => [a[0] + ((x.fr || [])[0] || 0), a[1] + ((x.fr || [])[1] || 0)], [0, 0]);
  let serie = 0, best = 0; [...hst].reverse().forEach(x => { if (x.erg === 's') { serie++; best = Math.max(best, serie); } else serie = 0; });
  const abz = sp.get(ABZ, {}) || {};
  k.append(h('div', { class: 'sc-kopf' }, h('div', {}, h('h2', { class: 'sc-h2' }, L('Deine Partien', 'Your games')), h('p', { class: 'sc-sub' }, gast() ? L('Ohne Konto nur bis zum Schließen gespeichert.', 'Without an account only saved until you close the page.') : L('Alle Partien mit Ergebnis, Fragen und Endstellung.', 'All games with result, questions and final position.'))),
    h('div', { class: 'sc-abzr', style: { display: 'flex', gap: '6px' }, title: L('Abzeichen: Assistent, Professor, Dekan', 'Badges: assistant, professor, dean') }, ['assistent', 'professor', 'dekan'].map(st => h('span', { style: { width: '40px', opacity: abz[st] ? 1 : .25, filter: abz[st] ? 'none' : 'grayscale(1)' }, html: medaille(STUFE[st].abz) })))));
  if (!hst.length) { k.append(h('div', { class: 'sc-leer' }, L('Noch keine Partie gespielt. Deine erste Partie erscheint hier – mit Endstellung, Fragen und Ergebnis.', 'No games yet. Your first game shows up here – with final position, questions and result.'))); return k; }
  const alle = s + n + u;
  k.append(h('div', { class: 'sc-stats' },
    h('div', { class: 'sc-stat' }, h('b', {}, String(alle)), h('small', {}, L('Partien', 'Games'))),
    h('div', { class: 'sc-stat' }, h('b', {}, String(s)), h('small', {}, L('Siege', 'Wins'))),
    h('div', { class: 'sc-stat' }, h('b', {}, alle ? Math.round(s / alle * 100) + ' %' : '–'), h('small', {}, L('Siegquote', 'Win rate'))),
    h('div', { class: 'sc-stat' }, h('b', {}, fr[0] + fr[1] ? Math.round(fr[0] / (fr[0] + fr[1]) * 100) + ' %' : '–'), h('small', {}, L('Fragen richtig', 'Questions right'))),
    h('div', { class: 'sc-stat' }, h('b', {}, String(best)), h('small', {}, L('Beste Serie', 'Best streak')))),
    h('div', { class: 'sc-bar', title: `${s} / ${u} / ${n}` }, h('i', { class: 's', style: { width: s / alle * 100 + '%' } }), h('i', { class: 'u', style: { width: u / alle * 100 + '%' } }), h('i', { class: 'n', style: { width: n / alle * 100 + '%' } })));
  const liste = h('div', { class: 'sc-lauf' });
  const zeige = anz => liste.replaceChildren(...hst.slice(0, anz).map(x => h('button', { class: 'sc-lk', type: 'button', onclick: () => nachspielen(ctx, x) },
    h('div', { html: miniBrett(x.fen, { schwarzUnten: x.me === 'b' }) }),
    h('div', {}, h('b', {}, L('gegen ', 'vs ') + x.geg + (x.stufe ? ' · ' + STUFE[x.stufe].n : '')),
      h('small', {}, new Date(x.d).toLocaleDateString(EN ? 'en-GB' : 'de-DE', { day: 'numeric', month: 'short' }) + ' · ' + (TEMPO[x.tempo] || TEMPO.ohne).n + ' · ' + L(`${x.zl || 0} Züge`, `${x.zl || 0} moves`)),
      h('small', {}, L(`Fragen: ${(x.fr || [0, 0])[0]} richtig, ${(x.fr || [0, 0])[1]} falsch`, `Questions: ${(x.fr || [0, 0])[0]} right, ${(x.fr || [0, 0])[1]} wrong`)),
      h('span', { class: 'sc-chip ' + x.erg }, x.erg === 's' ? L('Sieg', 'Win') : x.erg === 'n' ? L('Niederlage', 'Loss') : L('Remis', 'Draw'), x.grund ? ' · ' + (GRUND[x.grund] || '').replace(/\.$/, '') : '')))));
  zeige(6);
  k.append(liste);
  if (hst.length > 6) { const mehr = h('button', { class: 'sc-go ghost', type: 'button', style: { marginTop: '14px', height: '46px' }, onclick: () => { zeige(60); mehr.remove(); } }, L(`Alle ${hst.length} Partien zeigen`, `Show all ${hst.length} games`)); k.append(mehr); }
  return k;
}
// Partie aus dem Verlauf nachspielen (Zug für Zug)
async function nachspielen(ctx, x) {
  aufraeumen(ctx);
  const br = new Brett(x.start || START); let i = 0; const zg = x.zuege || [];
  const zeigeBis = n => { br.load(x.start || START); for (let k = 0; k < n; k++) zg[k] ? br.make(zg[k]) : br.makeNull(); i = n; V.malen(); stand.textContent = `${n} / ${zg.length}`; };
  const V = await spielAnsicht(ctx, { me: x.me === 'b' ? S : W, br, zuege: () => zg.slice(0, i), start: x.start, tc: null, sagt: false, gegner: { n: x.geg, sub: x.stufe ? STUFE[x.stufe].n : L('Kommilitone', 'Classmate'), face: (el, klein) => { if (x.typ === 'prof') import('./crewfig.js').then(C => { el._face = C.crewFace(el, 'bilanz', { klein: !!klein }); }); else el._face = figFace(el, x.gfig || null, {}); } }, ich: { n: L('Du', 'You'), sub: x.me === 'b' ? L('Schwarz', 'Black') : L('Weiß', 'White') }, darf: () => false, legal: () => [], ende: () => true, onZug() {}, onAufgeben() {} });
  V.aufgebenK.remove();
  const stand = h('span', {});
  V.extra.replaceChildren(h('div', { class: 'sc-nach' }, h('button', { type: 'button', 'aria-label': L('Anfang', 'Start'), onclick: () => zeigeBis(0), html: ico('left') + ico('left') }), h('button', { type: 'button', 'aria-label': L('Zurück', 'Back'), onclick: () => zeigeBis(Math.max(0, i - 1)), html: ico('left') }), stand, h('button', { type: 'button', 'aria-label': L('Vor', 'Forward'), onclick: () => zeigeBis(Math.min(zg.length, i + 1)), html: ico('right') }), h('button', { type: 'button', 'aria-label': L('Ende', 'End'), onclick: () => zeigeBis(zg.length), html: ico('right') + ico('right') })));
  V.status(L('Nachspielen: ', 'Replay: ') + (x.erg === 's' ? L('Sieg', 'Win') : x.erg === 'n' ? L('Niederlage', 'Loss') : L('Remis', 'Draw')) + (x.grund ? ' · ' + GRUND[x.grund] : ''));
  const key = e => { if (e.key === 'ArrowLeft') zeigeBis(Math.max(0, i - 1)); if (e.key === 'ArrowRight') zeigeBis(Math.min(zg.length, i + 1)); };
  addEventListener('keydown', key); ctx.stopp.push(() => removeEventListener('keydown', key));
  zeigeBis(zg.length);
}

// ---------- Partie gegen Prof. Bilanz ----------
async function profSpiel(ctx, g) {
  aufraeumen(ctx);
  const C = await import('./crewfig.js');
  const me = g.me === 'b' ? S : W, op = me ^ 8;
  const br = new Brett(g.start); g.zuege.forEach(m => m ? br.make(m) : br.makeNull());
  let busy = false, blockiert = !!g.block, pausiert = false;
  const save = () => sp.set(KEY, g);
  const tc = (TEMPO[g.tempo || 'ohne'] || TEMPO.ohne).tc;
  const V = await spielAnsicht(ctx, { me, br, zuege: () => g.zuege, start: g.start, tc, sagt: true,
    gegner: { n: 'Prof. Bilanz', sub: STUFE[g.stufe].n + ' · ' + g.tn, face: (el, klein) => { el._face = C.crewFace(el, 'bilanz', { klein: !!klein, sofort: !klein }); } },
    ich: { n: L('Du', 'You'), sub: (me === W ? L('Weiß', 'White') : L('Schwarz', 'Black')) + (tc ? ' · ' + TEMPO[g.tempo].n : '') },
    darf: () => !busy && !g.ende && br.turn === me, legal: () => br.legal().filter(m => !blockiert || !istSchlag(m)), ende: () => !!g.ende,
    onZug: m => istSchlag(m) ? duSchlaegst(m) : ausfuehren(m), onAufgeben: () => ende('aufgabe') });
  if (!ctx.alive) return;
  const fProf = () => document.querySelector('.sc-links .sc-av')?._face || { pulse() {}, set() {} };
  // ----- Uhr (nur Blitz) -----
  const ix = c => (c === W ? 0 : 1);
  const commit = () => { if (!tc || g.ende || pausiert || g.zuege.length < 2) { g.lt = Date.now(); return; } g.uhr[ix(br.turn)] -= Date.now() - g.lt; g.lt = Date.now(); };
  const pause = () => { commit(); pausiert = true; };
  const weiter = () => { pausiert = false; g.lt = Date.now(); };
  const bonus = seite => { if (tc && g.zuege.length > 2) g.uhr[ix(seite)] += tc[1]; };
  if (tc) {
    const t = setInterval(() => {
      if (!ctx.alive || g.ende) return; const u = g.uhr.slice(); if (!pausiert && g.zuege.length >= 2) u[ix(br.turn)] -= Date.now() - g.lt;
      V.uhren(u, pausiert ? -1 : br.turn);
      if (u[ix(br.turn)] <= 0 && !pausiert && g.zuege.length >= 2) { g.uhr = u; g.uhr[ix(br.turn)] = 0; ende('zeit', br.turn === me ? 'n' : 's'); }
    }, 100);
    ctx.stopp.push(() => clearInterval(t));
  }
  const naechsteFrage = () => { const f = g.fragen[g.fi % g.fragen.length]; g.fi++; save(); return f; };
  const statusMalen = () => V.status(g.ende ? L('Partie beendet', 'Game over') : br.turn === me ? (br.inCheck() ? L('Du stehst im Schach!', 'You’re in check!') : blockiert ? L('Frage verpatzt – Schlagen ist in diesem Zug gesperrt.', 'Question missed – capturing is blocked this move.') : L('Du bist dran.', 'Your move.')) : L('Prof. Bilanz denkt nach …', 'Prof. Bilanz is thinking …'), br.turn === me ? (br.inCheck() ? 'warn' : '') : 'op');
  const malen = () => { V.malen(); statusMalen(); };

  async function duSchlaegst(m) {
    busy = true; const f = naechsteFrage(); const fig = NAMEF[(br.b[mT(m)] & 7) || P];
    g.pend = 1; save(); pause();
    const ok = await V.frageFenster({ wer: 'du', f, figur: L(`den ${fig}`, `the ${fig}`) });
    weiter(); busy = false; delete g.pend; save();
    if (!ctx.alive) return;
    verbucht(ok, m);
  }
  function verbucht(ok, m) {
    if (ok) { V.fMe.pulse('happy', 1400); fProf().pulse('sad', 1400); V.sprich(pick(SPRUCH.duSchlag)); g.log.push({ z: g.zuege.length, w: 'du', ok: 1 }); ausfuehren(m); return; }
    g.log.push({ z: g.zuege.length, w: 'du', ok: 0 }); V.fMe.pulse('sad', 1400); fProf().pulse('happy', 1400); V.sprich(pick(SPRUCH.duFalsch));
    if (br.inCheck()) {   // im Schach darf man nicht aussetzen: anderer Zug, aber ohne Schlagen
      blockiert = true; g.block = 1; save();
      if (!br.legal().some(x => !istSchlag(x))) return ende('block', 'n');
      toast(L('Du stehst im Schach – mach einen anderen Zug (ohne Schlagen).', 'You’re in check – make another move (no capturing).'));
      malen(); return;
    }
    aussetzen();
  }
  function aussetzen() { commit(); const s0 = br.turn; br.makeNull(); g.zuege.push(0); bonus(s0); blockiert = false; g.block = 0; save(); malen(); weiterNach(); }
  function ausfuehren(m) {
    commit(); busy = true;
    V.animZug(m, () => {
      const s0 = br.turn; br.make(m); g.zuege.push(m); bonus(s0); blockiert = false; g.block = 0; g.lt = Date.now(); save();
      busy = false; malen(); if (br.inCheck() && br.turn === me) V.sprich(pick(SPRUCH.schach)); weiterNach();
    });
  }
  function weiterNach() { const st = br.status(); if (st) return ende(st, st === 'matt' ? (br.turn === me ? 'n' : 's') : 'u'); if (br.turn === op) setTimeout(profZug, reduce() ? 100 : 450); }
  async function profZug(ohneSchlag = false) {
    if (!ctx.alive || g.ende) return;
    busy = true; V.sprich(pick(SPRUCH.denk), true); malen();
    const t0 = Date.now();
    const m = await rechne(g.start, g.zuege.slice(), g.stufe, ohneSchlag || !!g.block);
    await new Promise(r => setTimeout(r, Math.max(0, (tc ? 350 : 700) - (Date.now() - t0))));
    if (!ctx.alive || g.ende) return;
    busy = false;
    if (!m) { if (ohneSchlag || g.block) return ende('block', 's'); return ende(br.status() || 'patt', br.status() === 'matt' ? 's' : 'u'); }
    if (istSchlag(m)) {
      busy = true; const f = naechsteFrage(); const fig = NAMEF[(br.b[mT(m)] & 7) || P];
      const ok = Math.random() < STUFEN[g.stufe].quote;
      pause();
      const r = await V.frageFenster({ wer: 'er', f, figur: L(`deinen ${fig}`, `your ${fig}`), auto: { ok }, gegnerName: 'Prof. Bilanz' });
      weiter(); busy = false; g.log.push({ z: g.zuege.length, w: 'er', ok: r ? 1 : 0 });
      if (!ctx.alive) return;
      if (!r) { V.sprich(pick(SPRUCH.verpatzt)); fProf().pulse('sad', 1400); V.fMe.pulse('happy', 1200);
        if (br.inCheck()) { g.block = 1; save(); return profZug(true); }
        return aussetzen(); }
      V.sprich(pick(SPRUCH.schlag)); fProf().pulse('happy', 1400); V.fMe.pulse('sad', 1200);
    } else if (Math.random() < .3) V.sprich(pick(SPRUCH.ruhig)); else V.sprich('');
    ausfuehren(m);
  }

  function ende(grund, erg) {
    if (g.ende) return; busy = false; commit();
    erg = erg || (grund === 'aufgabe' ? 'n' : 'u');
    g.ende = grund; g.erg = erg; save(); malen();
    const lv = STUFE[g.stufe];
    let neuAbz = false;
    if (erg === 's') { const a = sp.get(ABZ, {}) || {}; neuAbz = !a[g.stufe]; a[g.stufe] = (a[g.stufe] || 0) + 1; sp.set(ABZ, a); }
    tr('Schach', 'Ende Prof ' + erg + ' ' + g.stufe + ' ' + grund);
    V.TON.sfx(erg === 's' ? 'sieg' : erg === 'n' ? 'niederlage' : 'gegner');
    V.fMe.set(erg === 's' ? 'happy' : erg === 'n' ? 'sad' : 'smug'); fProf().set(erg === 's' ? 'sad' : erg === 'n' ? 'happy' : 'smug');
    V.sprich(erg === 's' ? L('Ich prüfe das nochmal mit dem Wirtschaftsprüfer …', 'I’ll double-check that with the auditor …') : erg === 'n' ? L('Bilanz geschlossen. Nächstes Semester wieder?', 'Books closed. Again next semester?') : L('Remis. Ausgeglichen wie eine gute Bilanz.', 'Draw. Balanced like good books.'));
    const du = g.log.filter(x => x.w === 'du'), fr = [du.filter(x => x.ok).length, du.filter(x => !x.ok).length];
    verlaufEintrag({ id: 'p' + g.t, d: Date.now(), typ: 'prof', geg: 'Prof. Bilanz', stufe: g.stufe, me: g.me, erg, grund, fen: br.fen(), start: g.start, zuege: g.zuege, zl: g.zuege.filter(Boolean).length, fr, tn: g.tn, tempo: g.tempo || 'ohne' });
    sp.set(KEY, null);
    ergebnisZeigen(V, { erg, grund: GRUND[grund] || '', abzeichen: lv.abz, titelZusatz: erg === 's' ? (neuAbz ? L(`Neu: dein ${ABZN[lv.abz]}-Abzeichen!`, `New: your ${ABZN[lv.abz]} badge!`) : L(`${ABZN[lv.abz]}-Abzeichen: ein Sieg mehr.`, `${ABZN[lv.abz]} badge: one more win.`)) : '',
      zahlen: [[String(g.zuege.filter(Boolean).length), L('Züge', 'Moves')], [`${fr[0]}/${fr[0] + fr[1]}`, L('Fragen richtig', 'Questions right')], [lv.n, L('Stufe', 'Level')]],
      revanche: () => { document.querySelectorAll('body > .sc-ov').forEach(x => x.remove()); const neu = { start: START, zuege: [], me: g.me, stufe: g.stufe, thema: g.thema, tn: g.tn, tempo: g.tempo, uhr: tc ? [tc[0], tc[0]] : null, lt: Date.now(), fragen: g.fragen.sort(() => Math.random() - .5), fi: 0, log: [], t: Date.now() }; sp.set(KEY, neu); profSpiel(ctx, neu); },
      preis: erg === 's' ? (g.stufe === 'dekan' ? 5 : g.stufe === 'professor' ? 4 : 3) : 0, uebersicht: () => zurLobby(ctx) });
  }

  malen();
  if (tc) V.uhren(g.uhr, br.turn);
  V.sprich(g.zuege.length ? '' : pick(SPRUCH.start));
  fProf().set && fProf().set('smug');
  if (g.pend && br.turn === me) { delete g.pend; toast(L('Frage abgebrochen – zählt als falsch.', 'Question abandoned – counts as wrong.'), 4000); return verbucht(false); }
  if (br.turn === op) setTimeout(profZug, 600);
}

// ---------- Partie gegen Kommilitonen (Server) ----------
const UNBEKANNT = '<svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="38" fill="#eef1ee" stroke="#cfd8d2" stroke-width="2" stroke-dasharray="5 5"/><circle cx="40" cy="31" r="13" fill="#c4ccc7"/><path d="M16 68c3-13 13-20 24-20s21 7 24 20" fill="#c4ccc7"/><circle cx="58" cy="22" r="11" fill="#ffd23f" stroke="#1e2b24" stroke-width="2"/><text x="58" y="27" text-anchor="middle" font-size="14" font-weight="900" font-family="system-ui" fill="#3b1600">?</text></svg>';
const WA = '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.7-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.3z"/></svg>';
function teilenFeld(code, name, tn) {
  const url = SITE + code;
  const text = L(`${name} fordert dich zu BWL-Schach heraus! Echtes Schach – aber schlagen darfst du nur mit der richtigen BWL-Antwort.${tn ? ' Thema: ' + tn + '.' : ''}`, `${name} challenges you to business chess! Real chess – but you may only capture with the right answer.${tn ? ' Topic: ' + tn + '.' : ''}`);
  const kopiert = () => { try { navigator.clipboard.writeText(url); toast(L('Link kopiert.', 'Link copied.')); } catch (e) { prompt('Link', url); } };
  return h('div', { style: { display: 'grid', gap: '10px', width: '100%' } },
    h('div', { class: 'sc-teilen' },
      h('button', { type: 'button', onclick: async () => { if (navigator.share) { try { await navigator.share({ title: L('BWL-Schach', 'Business chess'), text, url }); tr('Schach', 'Teilen'); } catch (e) {} } else kopiert(); } }, h('span', { class: 'ti', style: { background: '#2f6b4f' }, html: ico('share') }), L('Teilen / AirDrop', 'Share / AirDrop')),
      h('a', { href: 'https://wa.me/?text=' + encodeURIComponent(text + ' ' + url), target: '_blank', rel: 'noopener', onclick: () => tr('Schach', 'WhatsApp') }, h('span', { class: 'ti', style: { background: '#25d366' }, html: WA }), 'WhatsApp'),
      h('button', { type: 'button', onclick: kopiert }, h('span', { class: 'ti', style: { background: '#475569' }, html: ico('link') }), L('Link kopieren', 'Copy link'))),
    h('div', { class: 'sc-link' }, h('span', {}, url), h('button', { class: 'sc-go ghost', type: 'button', style: { height: '36px', padding: '0 14px', fontSize: '13px' }, onclick: kopiert }, L('Kopieren', 'Copy'))));
}
function pushFeld(wer) {
  const slot = h('div', {});
  import('./duellpush.js').then(PU => {
    if (!PU.kannPush()) return;
    const an = () => slot.replaceChildren(h('span', { class: 'sc-chip w', style: { margin: 0 } }, h('span', { html: ico('bell') }), L(`Wir sagen dir Bescheid, wenn ${wer} gezogen hat`, `We’ll tell you when ${wer} has moved`)));
    if (Notification.permission === 'granted' && ls.get('tutor.duellPush', null)) return an();
    if (Notification.permission === 'denied') return;
    const b = h('button', { type: 'button', onclick: async () => { b.disabled = true; try { await PU.abonnieren(); for (const [c, x] of Object.entries(freunde())) if (x.tok && !x.ende) rufe('sehen', { code: c, tok: x.tok }).catch(() => {}); an(); toast(L('Benachrichtigung ist an.', 'Notifications are on.')); } catch (e) { b.disabled = false; toast(e.message); } } }, h('span', { html: ico('bell') }), L(`Benachrichtigen, wenn ${wer} gezogen hat`, `Notify me when ${wer} has moved`));
    slot.replaceChildren(h('div', { class: 'sc-mini' }, b));
  }).catch(() => {});
  return slot;
}
async function freundSpiel(ctx, code) {
  aufraeumen(ctx);
  const { wrap } = ctx;
  const fehlerK = (t, msg) => wrap.replaceChildren(h('section', { class: 'sc-k sc-ein' }, h('h3', {}, t), h('p', {}, msg), knopf('gruen', L('Eigene Partie starten', 'Start your own game'), 'right', () => zurLobby(ctx))));
  wrap.replaceChildren(h('section', { class: 'sc-k sc-ein' }, h('p', {}, L('Partie wird geladen …', 'Loading game …'))));
  let x = freunde()[code] || {};
  let v;
  try { v = await rufe('sehen', { code, tok: x.tok }); } catch (e) { return fehlerK(L('Partie nicht gefunden', 'Game not found'), e.message); }
  if (!ctx.alive) return;
  if (v.ich < 0) {
    if (!v.frei) return fehlerK(L('Hier spielen schon zwei', 'Two people are already playing'), L('Starte deine eigene Partie und fordere jemanden heraus.', 'Start your own game and challenge someone.'));
    return einladung(ctx, code, v);
  }
  return freundPartie(ctx, code, v);
}
// Einladung annehmen – klare Ansage, wer herausfordert, und ein großer Knopf
async function einladung(ctx, code, v) {
  const { wrap } = ctx;
  const g = v.spieler[0], fig = await myFigNow(); if (!ctx.alive) return;
  document.documentElement.classList.add('sc-an');
  const avG = h('div', { class: 'sc-av' }), avI = h('div', { class: 'sc-av' });
  const nameIn = h('input', { class: 'sc-name', placeholder: L('Dein Name', 'Your name'), maxlength: '20', value: ls.get(NAME, '') || (getAccount() && (getAccount().nick || getAccount().name) || '') });
  const err = h('p', { class: 'sc-err' });
  const meinCol = g.col === 'w' ? L('Schwarz', 'Black') : L('Weiß', 'White');
  const btn = knopf('', L('Herausforderung annehmen', 'Accept challenge'), 'right', async () => {
    const name = nameIn.value.trim(); if (!name) { err.textContent = L('Gib zuerst deinen Namen ein.', 'Enter your name first.'); nameIn.focus(); return; }
    ls.set(NAME, name); btn.disabled = true;
    try { const nv = await rufe('beitreten', { code, name }); merkFreund(code, { tok: nv.tok, me: nv.farbe, tempo: nv.tempo, tn: nv.th && nv.th.n, geg: g.n, fen: START }); tr('Schach', 'Angenommen'); freundPartie(ctx, code, nv); }
    catch (e) { btn.disabled = false; err.textContent = e.message; }
  });
  wrap.replaceChildren(h('section', { class: 'sc-k sc-ein', style: { padding: '34px 24px' } },
    h('span', { class: 'sc-eye' }, h('span', { html: ico('trophy') }), L('Herausforderung', 'Challenge')),
    h('h3', { style: { fontSize: 'clamp(28px,4vw,42px)' } }, L(`${g.n} fordert dich zu BWL-Schach heraus!`, `${g.n} challenges you to business chess!`)),
    h('div', { class: 'sc-vsz' }, h('div', { style: { display: 'grid', justifyItems: 'center', gap: '6px' } }, avG, h('b', {}, g.n)), h('span', { class: 'vs' }, 'VS'), h('div', { style: { display: 'grid', justifyItems: 'center', gap: '6px' } }, avI, h('b', {}, L('Du', 'You')))),
    h('p', {}, L('Echtes Schach – aber schlagen darfst du nur, wenn du die BWL-Frage richtig beantwortest. Falsch? Dann verfällt dein Zug.', 'Real chess – but you may only capture if you answer the business question correctly. Wrong? Your move is lost.')),
    h('div', { class: 'sc-fakten' }, h('span', { class: 'sc-chip w' }, (TEMPO[v.tempo] || TEMPO.zug).n), h('span', { class: 'sc-chip w' }, L('Du spielst ', 'You play ') + meinCol), v.th ? h('span', { class: 'sc-chip w' }, L('Thema: ', 'Topic: ') + v.th.n) : null, h('span', { class: 'sc-chip w' }, L('Ohne Konto', 'No account needed'))),
    h('div', { class: 'sc-zeile', style: { justifyContent: 'center' } }, nameIn, btn), err));
  figFace(avG, g.f || null, {}); figFace(avI, fig, { follow: true });
  nameIn.addEventListener('keydown', e => { if (e.key === 'Enter') btn.click(); });
}
async function freundPartie(ctx, code, v) {
  aufraeumen(ctx);
  const x0 = freunde()[code] || {};
  const me = v.farbe === 'b' ? S : W;
  const br = new Brett(); v.zuege.forEach(m => m ? br.make(m) : br.makeNull());
  let busy = false, zuletzt = v, logN = v.log.length, bekannt = v.zuege.length, rx = Date.now(), endeGezeigt = false;
  const gName = () => (zuletzt.spieler[1 - zuletzt.ich] || {}).n || L('Dein Gegner', 'Your opponent');
  const fragen = v.cq && v.cq.length ? v.cq.slice().sort(() => Math.random() - .5) : await fragenAus((v.th && v.th.themen) || []);
  if (!ctx.alive) return;
  let fi = 0; const naechste = () => fragen[(fi++) % Math.max(1, fragen.length)] || { q: L('Wofür steht BWL?', 'What does BWL stand for?'), o: [L('Betriebswirtschaftslehre', 'Business administration'), L('Bundeswirtschaftsleitung', 'Federal economic directorate'), L('Buchungs-Wert-Liste', 'Booking value list')], a: 0, e: '' };
  const tc = v.tc;
  const V = await spielAnsicht(ctx, { me, br, zuege: () => zuletzt.zuege, start: START, tc, sagt: false,
    gegner: { n: gName(), sub: (TEMPO[v.tempo] || TEMPO.zug).n + (v.th ? ' · ' + v.th.n : ''), face: (el) => { el._face = figFace(el, (zuletzt.spieler[1 - zuletzt.ich] || {}).f || null, {}); } },
    ich: { n: (zuletzt.spieler[zuletzt.ich] || {}).n || L('Du', 'You'), sub: me === W ? L('Weiß', 'White') : L('Schwarz', 'Black') },
    darf: () => !busy && !zuletzt.ende && !!zuletzt.spieler[1] && zuletzt.dran === zuletzt.farbe,
    legal: () => br.legal().filter(m => !zuletzt.block || !istSchlag(m)), ende: () => !!zuletzt.ende,
    onZug: m => zieh(m), onAufgeben: async () => { try { anwenden(await rufe('aufgeben', { code, tok: x0.tok })); } catch (e) { toast(e.message); } } });
  if (!ctx.alive) return;
  const warteBox = h('div', {});
  V.extra.replaceChildren(warteBox);
  const statusMalen = () => {
    const z = zuletzt;
    if (z.ende) return V.status(L('Partie beendet', 'Game over'));
    if (!z.spieler[1]) return V.status(L('Warte auf deinen Gegner – schick ihm den Link.', 'Waiting for your opponent – send them the link.'), 'op');
    if (z.dran === z.farbe) return V.status(br.inCheck() ? L('Du stehst im Schach!', 'You’re in check!') : z.block ? L('Frage verpatzt – Schlagen ist in diesem Zug gesperrt.', 'Question missed – capturing is blocked this move.') : L('Du bist dran.', 'Your move.'), br.inCheck() ? 'warn' : '');
    V.status(z.frage ? L(`${gName()} beantwortet gerade eine Frage …`, `${gName()} is answering a question …`) : L(`${gName()} ist dran …`, `${gName()} to move …`), 'op');
  };
  let warteOv = null;
  const warten = () => {
    if (zuletzt.spieler[1]) { if (warteOv) { warteOv.remove(); warteOv = null; } return; }
    if (warteOv) return;
    const me0 = zuletzt.spieler[zuletzt.ich];
    warteOv = V.ovHin(h('div', { class: 'sc-ov' }, h('div', { class: 'sc-fk sc-ein' }, h('h3', {}, L('Fordere jetzt jemanden heraus', 'Challenge someone now')), h('p', {}, L('Schick den Link an deine Kommilitonen. Die Partie startet, sobald jemand annimmt – ohne Konto.', 'Send the link to your classmates. The game starts as soon as someone accepts – no account needed.')), teilenFeld(code, me0.n, zuletzt.th && zuletzt.th.n), pushFeld(L('jemand angenommen hat', 'someone accepts')))));
  };
  function anwenden(nv, ohneAnim) {
    if (!ctx.alive || !nv) return;
    const alt = zuletzt; zuletzt = nv; rx = Date.now();
    // neue Züge des Gegners: letzten animieren
    const neuZ = nv.zuege.slice(bekannt);
    const fertig = () => {
      br.load(START); nv.zuege.forEach(m => m ? br.make(m) : br.makeNull()); bekannt = nv.zuege.length;
      for (const l of nv.log.slice(logN)) { if (l.c !== nv.farbe) { if (l.ok) toast(L(`${gName()} hat die Frage richtig – und schlägt.`, `${gName()} got the question right – and captures.`)); else toast(L(`${gName()} hat die Frage verpatzt – sein Zug verfällt!`, `${gName()} missed the question – the move is lost!`)); } }
      logN = nv.log.length;
      V.reset(); V.malen(); statusMalen(); warten();
      const b0 = new Brett(); nv.zuege.forEach(m => m ? b0.make(m) : b0.makeNull());
      merkFreund(code, { fen: b0.fen(), geg: (nv.spieler[1 - nv.ich] || {}).n || '', ende: !!nv.ende });
      if (nv.ende && !endeGezeigt) zeigeEnde();
    };
    const letzter = neuZ.length && neuZ[neuZ.length - 1];
    if (!ohneAnim && letzter && neuZ.length === 1 && alt.zuege.length === bekannt) { V.animZug(letzter, fertig); }
    else fertig();
    if (!alt.spieler[1] && nv.spieler[1]) { toast(L(`${gName()} hat angenommen – los geht’s!`, `${gName()} accepted – let’s go!`)); V.TON.sfx('runde'); const av = document.querySelector('.sc-links .sc-av'); if (av) { av.replaceChildren(); figFace(av, nv.spieler[1 - nv.ich].f || null, {}); } const nb = document.querySelector('.sc-links .sc-sp b'); if (nb) nb.textContent = gName(); }
  }
  async function zieh(m) {
    busy = true;
    try {
      if (istSchlag(m)) {
        const f = naechste(); const fig = NAMEF[(br.b[mT(m)] & 7) || P];
        if (tc) rufe('frage', { code, tok: x0.tok }).catch(() => {});
        const ok = await V.frageFenster({ wer: 'du', f, figur: L(`den ${fig}`, `the ${fig}`) });
        if (!ctx.alive) return;
        V.fMe.pulse(ok ? 'happy' : 'sad', 1400);
        if (ok) { await new Promise(r => V.animZug(m, r)); }
        const nv = await rufe('zug', { code, tok: x0.tok, m, ok });
        anwenden(nv, true);
        if (!ok && nv.block) toast(L('Du stehst im Schach – mach einen anderen Zug (ohne Schlagen).', 'You’re in check – make another move (no capturing).'));
      } else {
        await new Promise(r => V.animZug(m, r));
        anwenden(await rufe('zug', { code, tok: x0.tok, m }), true);
      }
    } catch (e) { toast(e.message); try { anwenden(await rufe('sehen', { code, tok: x0.tok }), true); } catch (x) {} }
    finally { busy = false; statusMalen(); }
  }
  function zeigeEnde() {
    endeGezeigt = true;
    const z = zuletzt, sieg = z.ende.sieg, erg = !sieg ? 'u' : sieg === z.farbe ? 's' : 'n';
    const meine = z.log.filter(l => l.c === z.farbe), fr = [meine.filter(l => l.ok).length, meine.filter(l => !l.ok).length];
    verlaufEintrag({ id: 'f' + code, d: Date.now(), typ: 'freund', geg: gName(), gfig: (z.spieler[1 - z.ich] || {}).f || null, me: z.farbe, erg, grund: z.ende.w, fen: br.fen(), start: START, zuege: z.zuege, zl: z.zuege.filter(Boolean).length, fr, tn: z.th && z.th.n, tempo: z.tempo });
    V.TON.sfx(erg === 's' ? 'sieg' : erg === 'n' ? 'niederlage' : 'gegner');
    V.fMe.set(erg === 's' ? 'happy' : erg === 'n' ? 'sad' : 'smug');
    ergebnisZeigen(V, { erg, grund: GRUND[z.ende.w] || '', titelZusatz: erg === 's' ? L(`Du hast ${gName()} geschlagen.`, `You beat ${gName()}.`) : erg === 'n' ? L(`${gName()} hat gewonnen.`, `${gName()} won.`) : '',
      zahlen: [[String(z.zuege.filter(Boolean).length), L('Züge', 'Moves')], [`${fr[0]}/${fr[0] + fr[1]}`, L('Fragen richtig', 'Questions right')], [(TEMPO[z.tempo] || TEMPO.zug).n, L('Tempo', 'Time control')]],
      revanche: () => { document.querySelectorAll('body > .sc-ov').forEach(o => o.remove()); ls.set(WAHL, Object.assign({}, ls.get(WAHL, {}) || {}, { modus: 'freund', tempoF: z.tempo })); zurLobby(ctx); },
      preis: erg === 's' ? 3 : 0, uebersicht: () => zurLobby(ctx) });
  }
  // Uhr + Abfragen: live alle ~1 s, Zug um Zug alle 4 s (nur solange die Seite offen ist)
  const tick = setInterval(() => {
    if (!ctx.alive || !tc) return; const z = zuletzt; if (!z.uhr) return;
    const u = z.uhr.slice(); const laeuft = !z.ende && z.spieler[1] && z.zuege.length >= 2 && !z.frage && !(busy && z.dran === z.farbe && document.querySelector('.sc-fq'));
    if (laeuft) u[z.dran === 'w' ? 0 : 1] -= Date.now() - rx;
    V.uhren(u, z.ende ? -1 : (z.dran === 'w' ? W : S));
  }, 100);
  let laeuft = false;
  const abfragen = async () => { if (!ctx.alive || laeuft || busy || document.hidden) return; laeuft = true; try { anwenden(await rufe('sehen', { code, tok: x0.tok })); } catch (e) {} laeuft = false; };
  const poll = setInterval(() => { const z = zuletzt; if (z.ende) return; const meins = z.spieler[1] && z.dran === z.farbe; if (tc ? true : !meins) abfragen(); }, tc ? 1000 : 4000);
  const sicht = () => { if (!document.hidden) abfragen(); };
  document.addEventListener('visibilitychange', sicht);
  ctx.stopp.push(() => { clearInterval(tick); clearInterval(poll); document.removeEventListener('visibilitychange', sicht); });
  if (!tc) { const pf = pushFeld(gName()); V.extra.append(pf); }
  anwenden(v, true);
}
