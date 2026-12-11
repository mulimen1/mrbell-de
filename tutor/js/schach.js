// BWL-Schach (#/app/schach): echtes Schach gegen Prof. Bilanz – aber Schlagen kostet eine BWL-Frage.
// Richtig = die Figur fällt. Falsch = der Zug verfällt (im Schach: Schlagen ist für diesen Zug gesperrt).
// Der Professor muss beim Schlagen auch antworten und liegt je nach Stufe mal daneben.
// Stufen: Assistent / Professor / Dekan. Abzeichen Bronze / Silber / Gold, Sieg = 1 Dreh am Automaten (1× pro Tag).
// Fragen: rund 20 Themenpakete aus den Lernthemen (data/mc) oder 1× pro Tag ein Quiz aus dem eigenen Skript (KI).
// Rechnen: schach-worker.js (Hintergrund), sonst direkt im Kern (schachkern.js). Stand im Browser („bm.schach“).
import { h, ico, ls, toast } from './util.js';
import { L, EN } from './i18n.js';
import { getAccount } from './api.js';
import * as FP from './fahrplan.js';
import { figFace, myFigNow, pro } from './duellkern.js';
import { Brett, suche, STUFEN, mF, mT, mPr, sqName, istSchlag, istUmwandlung, P, N, B, R, Q, K, W, S } from './schachkern.js';

const weg = () => document.querySelectorAll('body > .sc-ov').forEach(x => x.remove());
const KEY = 'bm.schach', ABZ = 'bm.schachAbz', EIGEN = 'tutor.schachEigen';
const dkey = () => new Date().toLocaleDateString('sv-SE');
const tr = (e, d) => { try { window.BM && window.BM.track(e, d || ''); } catch (x) {} };
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const pick = a => a[Math.floor(Math.random() * a.length)];
const sekFuer = (q, o) => Math.max(15, Math.min(35, Math.round(10 + (String(q).length + o.join('').length) / 25)));
const STUFE = {
  assistent: { n: L('Assistent', 'Assistant'), d: L('Für den Einstieg. Macht Fehler.', 'For starters. Makes mistakes.'), st: 1, abz: 'bronze', c: ['#d08a4a', '#8a4b1c'] },
  professor: { n: L('Professor', 'Professor'), d: L('Spielt solide. Du musst nachdenken.', 'Plays solidly. You’ll have to think.'), st: 2, abz: 'silber', c: ['#b8c2d6', '#6b7790'] },
  dekan: { n: L('Dekan', 'Dean'), d: L('Volle Stärke. Nur für Mutige.', 'Full strength. Only for the brave.'), st: 3, abz: 'gold', c: ['#ffd23f', '#c48a00'] }
};
const ABZN = { bronze: L('Bronze', 'Bronze'), silber: L('Silber', 'Silver'), gold: L('Gold', 'Gold') };
const SPRUCH = {
  start: [L('Soll und Haben – und du hast gleich verloren.', 'Debit and credit – and you’re about to lose.'), L('Ich eröffne. Wie eine Bilanz: ausgeglichen. Noch.', 'I open. Like a balance sheet: balanced. For now.'), L('Schach ist auch nur Kostenrechnung mit Pferden.', 'Chess is just cost accounting with horses.')],
  schlag: [L('Abschreibung auf deine Figur.', 'Write-off on your piece.'), L('Das buche ich als Ertrag.', 'I’ll book that as income.'), L('Außerplanmäßiger Abgang.', 'Unscheduled disposal.')],
  verpatzt: [L('Ähm. Rundungsfehler.', 'Um. Rounding error.'), L('Das war … eine bewusste Investition.', 'That was … a deliberate investment.'), L('Mein Assistent hat das gerechnet.', 'My assistant did the maths.')],
  duSchlag: [L('Gut gebucht. Aber die Prüfung kommt noch.', 'Well booked. But the audit is coming.'), L('Na gut. Die war eh überbewertet.', 'Fine. It was overvalued anyway.')],
  duFalsch: [L('Falsch gebucht – Zug storniert.', 'Wrong entry – move cancelled.'), L('Das hätte im Abschluss Folgen.', 'That would hurt in the year-end close.')],
  schach: [L('Schach! Liquiditätsengpass beim König.', 'Check! Liquidity squeeze for the king.'), L('Schach. Dein König ist unterdeckt.', 'Check. Your king is underfunded.')],
  denk: [L('Ich rechne …', 'Calculating …'), L('Moment, ich prüfe die Bücher …', 'One moment, checking the books …'), L('Hmm. Kapitalwert positiv …', 'Hmm. NPV positive …')]
};

// ---------- Figuren (eigene Zeichnungen, Stil wie BWL Max: dicke Kontur, flach) ----------
const OUT = '#1a181c';
const FIG = {
  [P]: '<circle cx="50" cy="31" r="12"/><path d="M38 72Q39 54 45 45h10q6 9 7 27z"/>',
  [R]: '<path d="M28 20h11v9h6v-9h10v9h6v-9h11v20H28z"/><path d="M33 40h34v32H33z"/>',
  [B]: '<circle cx="50" cy="13" r="5.5"/><path d="M50 19c13 10 16 24 9 35H41c-7-11-4-25 9-35z"/><path d="M41 54h18l3 18H38z"/><path d="M55 28l-9 13" fill="none" stroke-width="4" stroke-linecap="round"/>',
  [N]: '<path d="M33 72c-2-12 4-20 12-27-6 1-11 4-17 3-5-1-7-6-4-11 7-9 14-17 22-21l3-8 5 8c14 4 22 18 19 34-2 9-5 15-5 22z"/><circle cx="47" cy="26" r="3.2" class="aug"/><path d="M58 22c5 7 7 16 6 26" fill="none" stroke-width="3" stroke-linecap="round" class="mn"/>',
  [Q]: '<circle cx="22" cy="27" r="5.5"/><circle cx="36" cy="20" r="5.5"/><circle cx="50" cy="16" r="5.5"/><circle cx="64" cy="20" r="5.5"/><circle cx="78" cy="27" r="5.5"/><path d="M23 31l9 41h36l9-41-14 17-13-27-13 27z"/>',
  [K]: '<path d="M46 6h8v8h8v8h-8v10h-8V22h-8v-8h8z"/><path d="M30 72c-5-14 0-36 20-36s25 22 20 36z"/><path d="M38 52h24" fill="none" stroke-width="4" stroke-linecap="round"/>'
};
const SOCKEL = '<path d="M28 70h44v8H28z"/><path d="M20 78h60a4 4 0 0 1 4 4v6H16v-6a4 4 0 0 1 4-4z"/>';
const figSvg = p => { const t = p & 7, sw = p & 8; return `<svg viewBox="0 0 100 100" class="sc-fs ${sw ? 'sw' : 'ws'}" aria-hidden="true"><g stroke="${OUT}" stroke-width="4" stroke-linejoin="round">${SOCKEL}${FIG[t]}</g></svg>`; };
const NAME = { [P]: L('Bauer', 'pawn'), [N]: L('Springer', 'knight'), [B]: L('Läufer', 'bishop'), [R]: L('Turm', 'rook'), [Q]: L('Dame', 'queen'), [K]: L('König', 'king') };
const medaille = (art, gross) => { const c = { bronze: ['#e3a66b', '#9a5a26'], silber: ['#e5e9f2', '#8a95ab'], gold: ['#ffe066', '#c48a00'] }[art]; return `<svg viewBox="0 0 64 64" class="sc-med${gross ? ' gross' : ''}" aria-hidden="true"><path d="M20 4h10l6 18-8 4zM44 4H34l-6 18 8 4z" fill="#5b3fc4" stroke="${OUT}" stroke-width="2"/><circle cx="32" cy="40" r="19" fill="${c[0]}" stroke="${OUT}" stroke-width="3"/><circle cx="32" cy="40" r="13" fill="none" stroke="${c[1]}" stroke-width="2.5"/><path d="M27 47V34l-2 1M32 47c0-6 6-6 6-10a3.5 3.5 0 0 0-7 0" fill="none" stroke="${c[1]}" stroke-width="0"/><g transform="translate(32 40)"><path d="M0-8l2.4 5 5.4.8-3.9 3.8.9 5.4L0 4.5-4.8 7l.9-5.4L-7.8-2.2l5.4-.8z" fill="${c[1]}"/></g></svg>`; };

// ---------- Fragen ----------
async function themenGruppen() {
  await FP.ladeThemen();
  const out = [];
  for (const [k, b] of Object.entries(FP.katalog())) {
    const th = (b.themen || []).filter(t => t.t); if (!th.length) continue;
    const n = Math.max(1, Math.round(th.length / 10)), gr = Math.ceil(th.length / n);
    for (let i = 0; i < n; i++) { const teil = th.slice(i * gr, (i + 1) * gr); if (!teil.length) continue; const nm = teil.filter(t => !/übung|lösung|klausur|exercise|solution|exam/i.test(t.n)); const sb = nm.length ? nm : teil; out.push({ id: k + '-' + i, n: b.name + (n > 1 ? ' ' + (i + 1) : ''), sub: sb[0].n + (sb.length > 1 ? ' – ' + sb[sb.length - 1].n : ''), themen: teil.map(t => t.t) }); }
  }
  return out;
}
const ladeMc = async t => { const u = p => fetch(`/tutor/data/${p}/${encodeURIComponent(t)}.json?v=1`).then(r => { if (!r.ok) throw 0; return r.json(); });
  try { const j = await (EN ? u('mc-en').catch(() => u('mc')) : u('mc')); return (Array.isArray(j) ? j : []).filter(q => q && q[0] && Array.isArray(q[1]) && q[1].length >= 2).map(q => ({ q: q[0], o: q[1], a: 0, e: q[2] || '' })); } catch (e) { return []; } };

// ---------- Stil ----------
const CSS = `
.sc{max-width:1180px;margin:0 auto;display:grid;grid-template-columns:minmax(0,1fr);gap:18px;padding-bottom:40px}
.sc-hero{position:relative;overflow:hidden;isolation:isolate;display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:24px;align-items:center;padding:30px 34px;border-radius:30px;color:#fff;background:radial-gradient(120% 120% at 85% 0%,#8b6cff 0%,#4c2fc4 45%,#1d1150 100%);box-shadow:0 30px 60px -38px rgba(40,20,120,.8)}
.sc-hero::before{content:"";position:absolute;inset:0;z-index:-1;opacity:.12;background-image:linear-gradient(45deg,#fff 25%,transparent 25%,transparent 75%,#fff 75%),linear-gradient(45deg,#fff 25%,transparent 25%,transparent 75%,#fff 75%);background-size:56px 56px;background-position:0 0,28px 28px;mask-image:linear-gradient(110deg,transparent 35%,#000 90%);-webkit-mask-image:linear-gradient(110deg,transparent 35%,#000 90%)}
.sc-eye{display:inline-flex;align-items:center;gap:8px;font:600 12px/1 var(--mono,ui-monospace,monospace);letter-spacing:.16em;text-transform:uppercase;color:rgba(255,255,255,.85)}
.sc-new{padding:4px 8px;border-radius:999px;background:#ffd23f;color:#3b1600;font:800 10.5px/1 var(--sans);letter-spacing:.06em}
.sc-h1{margin:10px 0 0;font:900 clamp(44px,6vw,72px)/.92 var(--sans);letter-spacing:-.055em}
.sc-h1 em{font-style:normal;background:linear-gradient(100deg,#ffe066,#ffa62b);-webkit-background-clip:text;background-clip:text;color:transparent}
.sc-lead{margin:14px 0 0;max-width:50ch;font:550 16px/1.55 var(--sans);color:rgba(255,255,255,.88)}
.sc-regel{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
.sc-regel span{display:inline-flex;align-items:center;gap:8px;padding:8px 12px;border-radius:14px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.2);font:700 13px/1.25 var(--sans)}
.sc-regel b{display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#ffd23f;color:#3b1600;font:900 12px/1 var(--sans)}
.sc-buehne{position:relative;display:grid;grid-template-columns:1fr auto 1fr;align-items:end;gap:8px;padding:18px 12px 12px;border-radius:26px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16)}
.sc-st{display:grid;justify-items:center;gap:8px;min-width:0}
.sc-f{width:clamp(110px,12vw,150px);aspect-ratio:1}
.sc-st b{padding:5px 12px;border-radius:999px;background:rgba(255,255,255,.16);font:800 13.5px/1.1 var(--sans);white-space:nowrap}
.sc-st.me b{background:#fff;color:#3b22a8}
.sc-vs{align-self:center;margin-bottom:30px;display:grid;place-items:center;width:56px;height:56px;border-radius:50%;background:linear-gradient(160deg,#ffe066,#ff9a1f);color:#3b1600;font:900 20px/1 var(--sans);border:3px solid rgba(255,255,255,.9);animation:scvs 2.2s ease-in-out infinite}
@keyframes scvs{50%{transform:scale(1.08)}}
.sc-bub{position:absolute;right:12px;top:-14px;max-width:60%;padding:8px 12px;border-radius:14px 14px 4px 14px;background:#fff;color:${OUT};border:2px solid ${OUT};font:700 12.5px/1.3 var(--sans);transform:rotate(2deg)}
.sc-card{border-radius:26px;padding:22px;background:var(--panel);border:1px solid var(--line);color:var(--ink)}
.sc-h2{margin:0 0 4px;font:850 21px/1.2 var(--sans);letter-spacing:-.02em}
.sc-sub{margin:0 0 14px;color:var(--mute);font-size:14px;line-height:1.45}
.sc-stufen{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.sc-stufe{position:relative;overflow:hidden;display:grid;gap:6px;justify-items:start;padding:16px 16px 14px;border-radius:20px;border:2px solid var(--line);background:var(--panel);color:var(--ink);text-align:left;font:inherit;cursor:pointer;transition:border-color .15s,transform .15s,box-shadow .15s}
.sc-stufe:hover{transform:translateY(-2px)}
.sc-stufe.on{border-color:#5b3fc4;box-shadow:0 0 0 4px rgba(91,63,196,.15)}
.sc-stufe b{font:850 18px/1.1 var(--sans)}
.sc-stufe small{font:600 13px/1.35 var(--sans);color:var(--mute)}
.sc-stars{display:flex;gap:3px}
.sc-stars i{width:15px;height:15px;background:#d6d0ea;-webkit-mask:var(--star) center/contain no-repeat;mask:var(--star) center/contain no-repeat}
.sc-stars i.on{background:#f59e0b}
.sc{--star:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z'/%3E%3C/svg%3E")}
.sc-abz{position:absolute;right:12px;top:12px;width:40px;opacity:.25;filter:grayscale(1)}
.sc-abz.hat{opacity:1;filter:none}
.sc-med{width:100%;height:auto;display:block}
.sc-med.gross{width:120px}
.sc-themen{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}
.sc-th{display:grid;gap:3px;padding:12px 14px;border-radius:16px;border:2px solid var(--line);background:var(--panel);color:var(--ink);text-align:left;font:inherit;cursor:pointer;transition:border-color .15s,transform .15s}
.sc-th:hover{transform:translateY(-2px)}
.sc-th.on{border-color:#5b3fc4;background:#f5f3ff}
.sc-th b{font:800 14.5px/1.2 var(--sans)}
.sc-th small{font:600 12px/1.3 var(--sans);color:var(--mute);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.sc-th.eigen{border-style:dashed;border-color:#e8772e}
.sc-th.eigen b{color:#c2410c}
.sc-row{display:flex;flex-wrap:wrap;align-items:center;gap:12px 18px;margin-top:16px}
.sc-farbe{display:inline-flex;padding:4px;border-radius:999px;background:var(--panel2,#f4f2fa);border:1px solid var(--line)}
.sc-farbe button{all:unset;cursor:pointer;padding:8px 14px;border-radius:999px;font:750 13.5px/1 var(--sans);color:var(--ink2)}
.sc-farbe button.on{background:#5b3fc4;color:#fff}
.sc-go{position:relative;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;gap:10px;height:58px;padding:0 30px;border:0;border-radius:999px;cursor:pointer;color:#2b1a00;background:linear-gradient(110deg,#f7c948,#f59e0b);font:850 18px/1 var(--sans);box-shadow:0 16px 28px -14px rgba(245,158,11,.9),inset 0 -3px 0 rgba(0,0,0,.1);text-decoration:none}
.sc-go::after{content:"";position:absolute;top:0;bottom:0;width:30%;left:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent);transform:translate3d(-140%,0,0) skewX(-20deg);will-change:transform;pointer-events:none;animation:scshine 2.8s ease-in-out infinite}
@keyframes scshine{0%,55%{transform:translate3d(-140%,0,0) skewX(-20deg)}100%{transform:translate3d(440%,0,0) skewX(-20deg)}}
.sc-go.purple{color:#fff;background:linear-gradient(110deg,#8b6cff,#5b3fc4);box-shadow:0 16px 28px -14px rgba(91,63,196,.85)}
.sc-go.ghost{color:#4c2fc4;background:var(--panel);border:2px solid #c4b5fd;box-shadow:none}
.sc-go.ghost::after,.sc-go.purple::after{display:none}
.sc-go:disabled{opacity:.6;cursor:default}
.sc-go .ico{width:18px;height:18px}
/* Spiel */
.sc-spiel{display:grid;grid-template-columns:auto minmax(300px,1fr);grid-template-areas:"b p" "b i";grid-template-rows:auto 1fr;gap:16px 20px;align-items:start}
.sc-spiel>.sc-brett{grid-area:b}.sc-spiel>.sc-prof{grid-area:p}.sc-spiel>.sc-info{grid-area:i}
.sc-brettw{display:grid;gap:10px}
.sc-brett{position:relative;width:min(calc(100vh - 240px),660px,calc(100vw - 32px));width:min(calc(100dvh - 240px),660px,calc(100vw - 32px));min-width:300px;aspect-ratio:1;border-radius:16px;overflow:hidden;box-shadow:0 26px 50px -30px rgba(40,20,120,.7),0 0 0 6px #2b1878;touch-action:none;user-select:none;-webkit-user-select:none}
.sc-fel{position:absolute;inset:0;display:grid;grid-template-columns:repeat(8,1fr);grid-template-rows:repeat(8,1fr)}
.sc-q{position:relative;background:#efeafd}
.sc-q.d{background:#8c74d9}
.sc-q.last::after{content:"";position:absolute;inset:0;background:rgba(255,214,63,.45)}
.sc-q.sel::after{content:"";position:absolute;inset:0;background:rgba(255,214,63,.65)}
.sc-q.chk::after{content:"";position:absolute;inset:0;background:radial-gradient(circle,rgba(239,68,68,.9) 0,rgba(239,68,68,.5) 40%,transparent 72%)}
.sc-q.ziel::before{content:"";position:absolute;left:50%;top:50%;width:28%;height:28%;transform:translate(-50%,-50%);border-radius:50%;background:rgba(43,24,120,.32);z-index:2}
.sc-q.ziel.schlag::before{width:84%;height:84%;background:none;border:5px solid rgba(220,38,38,.55);box-sizing:border-box}
.sc-q.ziel.schlag .sc-fr{display:grid}
.sc-fr{display:none;position:absolute;right:3%;top:3%;z-index:3;place-items:center;width:30%;height:30%;border-radius:50%;background:#ffd23f;color:#3b1600;font:900 clamp(10px,1.6vw,15px)/1 var(--sans);border:2px solid ${OUT}}
.sc-k{position:absolute;font:700 clamp(9px,1.1vw,12px)/1 var(--sans);color:rgba(43,24,120,.6);pointer-events:none}
.sc-q.d .sc-k{color:rgba(255,255,255,.8)}
.sc-k.r{left:4%;top:4%}.sc-k.f{right:5%;bottom:4%}
.sc-figs{position:absolute;inset:0;pointer-events:none}
.sc-p{position:absolute;width:12.5%;height:12.5%;display:grid;place-items:center;transition:left .28s cubic-bezier(.3,.9,.3,1),top .28s cubic-bezier(.3,.9,.3,1);z-index:4}
.sc-p.drag{transition:none;z-index:20;filter:drop-shadow(0 10px 10px rgba(0,0,0,.35));transform:scale(1.12)}
.sc-p.weg{animation:scweg .45s ease-in forwards}
@keyframes scweg{to{transform:scale(.2) rotate(40deg);opacity:0}}
.sc-fs{width:88%;height:88%;filter:drop-shadow(0 3px 2px rgba(0,0,0,.22))}
.sc-fs.ws g{fill:#fff}.sc-fs.ws .aug{fill:${OUT};stroke:none}
.sc-fs.sw g{fill:#3b2a78}.sc-fs.sw .aug{fill:#fff;stroke:none}.sc-fs.sw .mn{stroke:#9b87e8}
.sc-fs [fill="none"]{fill:none!important}
.sc-pl{display:flex;align-items:center;gap:12px;padding:8px 12px;border-radius:18px;background:var(--panel);border:1px solid var(--line)}
.sc-pl .sc-pf{width:46px;height:46px;flex:none}
.sc-pl b{font:850 15px/1.2 var(--sans)}
.sc-pl small{display:block;font:600 12px/1.2 var(--sans);color:var(--mute)}
.sc-cap{margin-left:auto;display:flex;flex-wrap:wrap;gap:0;max-width:55%;justify-content:flex-end}
.sc-cap svg{width:22px;height:22px;margin-left:-6px}
.sc-cap em{font-style:normal;font:800 12px/22px var(--sans);color:#16a34a;margin-left:4px}
.sc-pl.dran{border-color:#5b3fc4;box-shadow:0 0 0 3px rgba(91,63,196,.15)}
.sc-seite{display:grid;gap:14px;position:sticky;top:12px}
.sc-prof{position:relative;overflow:hidden;isolation:isolate;display:grid;grid-template-columns:auto minmax(0,1fr);gap:14px;align-items:center;padding:16px;border-radius:24px;color:#fff;background:radial-gradient(130% 120% at 0% 0%,#8b6cff 0%,#4c2fc4 55%,#1d1150 100%)}
.sc-prof .sc-pf2{width:110px;height:110px}
.sc-prof>.sc-cap{grid-column:1/-1;max-width:none;justify-content:flex-start;min-height:22px;margin:0;padding:6px 10px;border-radius:12px;background:rgba(0,0,0,.2)}
.sc-prof>.sc-cap:empty::before{content:attr(data-leer);font:650 12px/22px var(--sans);color:rgba(255,255,255,.6)}
.sc-prof>.sc-cap em{color:#86efac}
.sc-prof.dran{box-shadow:0 0 0 3px #ffd23f}
.sc-pl{border:0;padding:0;background:none}
.sc-pl .sc-cap{max-width:60%}
.sc-prof h3{margin:0;font:850 19px/1.15 var(--sans)}
.sc-prof small{font:650 12.5px/1.3 var(--sans);color:rgba(255,255,255,.8)}
.sc-say{position:relative;margin-top:8px;padding:10px 12px;border-radius:4px 14px 14px 14px;background:#fff;color:${OUT};font:700 13.5px/1.35 var(--sans);min-height:20px}
.sc-say:empty{display:none}
.sc-say.denkt::after{content:"";display:inline-block;width:1.2em;text-align:left;animation:scdots 1s steps(4) infinite}
@keyframes scdots{0%{content:""}25%{content:"."}50%{content:".."}75%{content:"..."}}
.sc-info{display:grid;gap:10px;padding:16px;border-radius:22px;background:var(--panel);border:1px solid var(--line)}
.sc-stat{display:flex;align-items:center;gap:10px;font:750 14.5px/1.3 var(--sans)}
.sc-stat i{width:12px;height:12px;border-radius:50%;flex:none;background:#22c55e;box-shadow:0 0 0 4px rgba(34,197,94,.2)}
.sc-stat.op i{background:#f59e0b;box-shadow:0 0 0 4px rgba(245,158,11,.2);animation:scpuls 1s ease-in-out infinite alternate}
@keyframes scpuls{to{transform:scale(1.3)}}
.sc-zl{display:grid;grid-template-columns:auto 1fr 1fr;gap:2px 10px;max-height:190px;overflow:auto;font:650 13.5px/1.55 var(--mono,ui-monospace,monospace);font-variant-numeric:tabular-nums}
.sc-zl span:nth-child(3n+1){color:var(--mute)}
.sc-zl .x{color:#c2410c}
.sc-zl .f{color:#dc2626;text-decoration:line-through}
.sc-mini{display:flex;flex-wrap:wrap;gap:8px}
.sc-mini button{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:6px;padding:8px 12px;border-radius:12px;background:var(--panel2,#f4f2fa);font:750 13px/1 var(--sans);color:var(--ink2)}
.sc-mini button .ico,.sc-mini button svg{width:16px;height:16px}
.sc-tipp{padding:12px 14px;border-radius:16px;background:#fff7db;border:1px solid #f5d27a;color:#5a3300;font:650 13px/1.45 var(--sans)}
/* Frage beim Schlagen */
.sc-ov{position:absolute;inset:0;z-index:30;display:grid;place-items:center;padding:4%;background:rgba(20,10,50,.55);backdrop-filter:blur(2px);animation:scin .25s ease-out}
@keyframes scin{from{opacity:0}}
.sc-fk{width:100%;max-width:560px;max-height:100%;overflow:auto;display:grid;gap:12px;padding:20px;border-radius:24px;background:var(--panel);color:var(--ink);box-shadow:0 30px 60px -20px rgba(0,0,0,.6);animation:scpop .35s cubic-bezier(.3,1.4,.5,1)}
@keyframes scpop{from{transform:scale(.9);opacity:0}}
.sc-fkh{display:flex;align-items:center;gap:10px;font:800 12.5px/1.2 var(--sans);letter-spacing:.06em;text-transform:uppercase;color:#5b3fc4}
.sc-fkh .sc-mf{width:34px;height:34px}
.sc-fkh .sec{margin-left:auto;white-space:nowrap;font-variant-numeric:tabular-nums;color:var(--ink2)}
.sc-fkh .sec.hot{color:#dc2626}
.sc-fq{margin:0;padding:14px 16px;border-radius:16px;background:linear-gradient(160deg,#f6f3ff,#ece6ff);color:#1d1442;font:750 clamp(15.5px,1.9vw,19px)/1.4 var(--sans)}
.sc-tb{height:8px;border-radius:999px;background:var(--panel2,#eeeaf8);overflow:hidden}
.sc-tb b{display:block;height:100%;transform-origin:left;background:linear-gradient(90deg,#8b6cff,#5b3fc4)}
.sc-tb.hot b{background:linear-gradient(90deg,#fb923c,#dc2626)}
.sc-fo{display:grid;gap:8px}
.sc-fo button{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:10px;min-height:48px;padding:8px 12px;border:2px solid var(--line);border-radius:14px;background:var(--panel);color:var(--ink);font:650 14.5px/1.3 var(--sans);text-align:left;cursor:pointer}
.sc-fo button:hover:not(:disabled){border-color:#8b6cff}
.sc-fo button .k{display:grid;place-items:center;width:28px;height:28px;border-radius:9px;background:var(--panel2,#f1eefb);color:#5b3fc4;font:800 13px/1 var(--sans)}
.sc-fo button.denk{animation:scdenk 1.1s ease-in-out infinite}
@keyframes scdenk{50%{border-color:#c4b5fd}}
.sc-fo button.ok{border-color:#22c55e;background:#effdf4}.sc-fo button.ok .k{background:#22c55e;color:#fff}
.sc-fo button.no{border-color:#ef4444;background:#fef2f2}.sc-fo button.no .k{background:#ef4444;color:#fff}
.sc-fo button.pr{border-color:#f59e0b;background:#fff7ed}
.sc-fe{padding:12px 14px;border-radius:14px;font:750 14.5px/1.4 var(--sans)}
.sc-fe.ok{background:#dcfce7;color:#15803d}.sc-fe.no{background:#fee2e2;color:#b91c1c}
.sc-fe small{display:block;margin-top:4px;font-weight:550;color:var(--ink2)}
/* Ergebnis */
.sc-erg{display:grid;justify-items:center;gap:12px;text-align:center}
.sc-erg h3{margin:0;font:900 clamp(32px,5vw,46px)/1 var(--sans);letter-spacing:-.03em}
.sc-erg.win h3{color:#16a34a}.sc-erg.lost h3{color:#dc2626}
.sc-erg p{margin:0;max-width:40ch;color:var(--ink2);line-height:1.5}
.sc-erg .sc-med.gross{animation:scmed 1s cubic-bezier(.3,1.5,.5,1) both}
@keyframes scmed{from{transform:scale(.2) rotate(-30deg);opacity:0}}
.sc-btns{display:flex;flex-wrap:wrap;justify-content:center;gap:10px}
.sc-btns .sc-go{height:50px;font-size:16px;padding:0 22px}
.sc-wahl{display:flex;gap:8px;justify-content:center}
.sc-wahl button{all:unset;cursor:pointer;width:64px;height:64px;border-radius:14px;background:#efeafd;display:grid;place-items:center}
.sc-wahl button:hover{background:#ddd3fb}
@media (max-width:980px){
  .sc-hero{grid-template-columns:1fr;padding:22px 18px;gap:16px;border-radius:26px}
  .sc-spiel{grid-template-columns:1fr;grid-template-areas:"p" "b" "i";grid-template-rows:auto}
  .sc-brett{width:min(calc(100vw - 24px),640px);justify-self:center}
  .sc-seite{position:static}
  .sc-stufen{grid-template-columns:1fr}
}
@media (max-width:980px){
  html.sc-an .asst,html.sc-an .xm-fab,html.sc-an .wd-fab{display:none!important}
  .sc-spiel{gap:10px}
  .sc-prof{gap:4px 10px;padding:10px 12px;border-radius:18px}
  .sc-prof .sc-pf2{width:58px;height:58px;grid-row:span 1}
  .sc-prof h3{font-size:15px}.sc-prof small{font-size:11.5px}
  .sc-say{margin-top:4px;padding:6px 10px;font-size:12.5px}
  .sc-prof>.sc-cap{padding:3px 8px;min-height:18px}.sc-prof>.sc-cap:empty::before{font-size:11px;line-height:18px}
  .sc-cap svg{width:18px;height:18px}
  .sc-ov{position:fixed;z-index:1000;padding:12px;align-items:end}
  .sc-fk{max-height:calc(100dvh - 24px)}
}
@media (max-width:600px){.sc-lead{font-size:15px}.sc-regel span{font-size:12.5px;padding:7px 10px}.sc-card{padding:18px 16px}.sc-f{width:96px}.sc-bub{font-size:11.5px;max-width:70%}.sc-themen{grid-template-columns:1fr 1fr}.sc-prof{grid-template-columns:auto 1fr}.sc-prof .sc-pf2{width:76px;height:76px}.sc-go{width:100%}}
:root[data-theme="dark"] .sc-q{background:#cfc4f3}:root[data-theme="dark"] .sc-q.d{background:#6b55c2}
:root[data-theme="dark"] .sc-fq{background:linear-gradient(160deg,#241c45,#1a1433);color:#f2eeff}
:root[data-theme="dark"] .sc-th.on{background:#2a2540}
@media (prefers-reduced-motion:reduce){.sc *{animation:none!important;transition:none!important}}
`;
let cssOn = false;
const css = () => { if (cssOn) return; cssOn = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); };

// ---------- Rechnen (Worker, sonst direkt) ----------
let worker = null, wid = 0; const warte = new Map();
function rechne(start, zuege, stufe, ohneSchlag) {
  return new Promise(res => {
    const direkt = () => { const b = new Brett(start); zuege.forEach(m => m ? b.make(m) : b.makeNull()); setTimeout(() => res(suche(b, Object.assign({}, STUFEN[stufe], { ohneSchlag })).zug), 20); };
    try {
      if (!worker) { worker = new Worker('/tutor/js/schach-worker.js?v=1', { type: 'module' }); worker.onmessage = e => { const f = warte.get(e.data.id); if (f) { warte.delete(e.data.id); f(e.data); } }; worker.onerror = () => { worker = null; }; }
      const id = ++wid, t = setTimeout(() => { if (warte.has(id)) { warte.delete(id); direkt(); } }, 9000);
      warte.set(id, d => { clearTimeout(t); if (d.fehler || !d.zug && d.zug !== 0) direkt(); else res(d.zug); });
      worker.postMessage({ id, fen: start, zuege, stufe, ohneSchlag: !!ohneSchlag });
    } catch (e) { direkt(); }
  });
}

// ---------- Seite ----------
export function renderSchach(root) {
  css();
  const wrap = h('div', { class: 'sc view-in' }); root.replaceChildren(wrap);
  const ctx = { wrap, alive: true };
  document.documentElement.classList.remove('sc-an'); weg();
  const s = ls.get(KEY, null);
  if (s && !s.ende && s.zuege) spiel(ctx, s); else lobby(ctx);
  return () => { ctx.alive = false; document.documentElement.classList.remove('sc-an'); weg(); import('./quizton.js').then(T => T.stop()).catch(() => {}); };
}

async function lobby(ctx) {
  const { wrap } = ctx;
  document.documentElement.classList.remove('sc-an'); weg();
  const fig = await myFigNow(); if (!ctx.alive) return;
  const abz = ls.get(ABZ, {}) || {};
  const alt = ls.get('bm.schachWahl', {}) || {};
  let stufe = alt.stufe || 'assistent', thema = alt.thema || '', farbe = alt.farbe || 'w';
  const meF = h('div', { class: 'sc-f' }), opF = h('div', { class: 'sc-f' });
  const bub = h('span', { class: 'sc-bub' }, '„' + pick(SPRUCH.start) + '“');
  const stufen = h('div', { class: 'sc-stufen' });
  const malStufen = () => stufen.replaceChildren(...Object.entries(STUFE).map(([k, x]) => h('button', { class: 'sc-stufe' + (stufe === k ? ' on' : ''), type: 'button', onclick: () => { stufe = k; malStufen(); } },
    h('span', { class: 'sc-abz' + (abz[k] ? ' hat' : ''), html: medaille(x.abz) }),
    h('span', { class: 'sc-stars' }, [1, 2, 3].map(i => h('i', { class: i <= x.st ? 'on' : '' }))), h('b', {}, x.n), h('small', {}, x.d),
    h('small', {}, abz[k] ? L(`${ABZN[x.abz]}-Abzeichen · ${abz[k]}× gewonnen`, `${ABZN[x.abz]} badge · won ${abz[k]}×`) : L(`Sieg = ${ABZN[x.abz]}-Abzeichen`, `Win = ${ABZN[x.abz]} badge`)))));
  malStufen();
  const themen = h('div', { class: 'sc-themen' }, h('p', { class: 'sc-sub' }, L('Themen werden geladen …', 'Loading topics …')));
  const eigenFrei = () => pro() || ls.get(EIGEN, '') !== dkey();
  let gruppen = [];
  const malThemen = () => themen.replaceChildren(
    h('button', { class: 'sc-th eigen' + (thema === 'eigen' ? ' on' : ''), type: 'button', onclick: () => { thema = 'eigen'; malThemen(); } }, h('b', {}, L('Aus deinem Skript', 'From your slides')), h('small', {}, pro() ? L('Unbegrenzt mit Ticket', 'Unlimited with ticket') : eigenFrei() ? L('1× pro Tag – heute frei', '1× a day – free today') : L('Heute schon genutzt', 'Used today'))),
    ...gruppen.map(g => h('button', { class: 'sc-th' + (thema === g.id ? ' on' : ''), type: 'button', onclick: () => { thema = g.id; malThemen(); } }, h('b', {}, g.n), h('small', {}, g.sub))));
  themenGruppen().then(g => { gruppen = g; if (!thema || (thema !== 'eigen' && !g.some(x => x.id === thema))) thema = g[0] ? g[0].id : ''; if (ctx.alive) malThemen(); });
  const fb = h('div', { class: 'sc-farbe' });
  const malFarbe = () => fb.replaceChildren(...[['w', L('Weiß', 'White')], ['b', L('Schwarz', 'Black')], ['z', L('Zufall', 'Random')]].map(([k, n]) => h('button', { type: 'button', class: farbe === k ? 'on' : '', onclick: () => { farbe = k; malFarbe(); } }, n)));
  malFarbe();
  const err = h('p', { class: 'sc-sub', style: { color: '#dc2626', margin: 0 } });
  const go = h('button', { class: 'sc-go', type: 'button', onclick: async () => {
    err.textContent = ''; ls.set('bm.schachWahl', { stufe, thema, farbe });
    let fragen = [];
    go.disabled = true;
    try {
      if (thema === 'eigen') fragen = await eigeneFragen(err);
      else { const g = gruppen.find(x => x.id === thema); if (!g) throw new Error(L('Wähle ein Thema.', 'Pick a topic.')); fragen = (await Promise.all(g.themen.map(ladeMc))).flat(); }
      if (fragen.length < 6) throw new Error(L('Für dieses Thema gibt es zu wenige Fragen.', 'Not enough questions for this topic.'));
    } catch (e) { go.disabled = false; if (e.message) err.textContent = e.message; return; }
    const me = farbe === 'z' ? (Math.random() < .5 ? 'w' : 'b') : farbe;
    const neu = { start: new Brett().fen(), zuege: [], me, stufe, thema, tn: thema === 'eigen' ? L('Dein Skript', 'Your slides') : (gruppen.find(x => x.id === thema) || {}).n, fragen: fragen.sort(() => Math.random() - .5).slice(0, 80), fi: 0, log: [], t: Date.now() };
    ls.set(KEY, neu); tr('Schach', 'Start ' + stufe + ' ' + thema);
    spiel(ctx, neu);
  } }, L('Partie starten', 'Start game'), h('span', { html: ico('right') }));
  wrap.replaceChildren(
    h('section', { class: 'sc-hero' },
      h('div', {},
        h('span', { class: 'sc-eye' }, h('span', { html: ico('trophy') }), L('Gegen Prof. Bilanz', 'Against Prof. Bilanz'), h('span', { class: 'sc-new' }, L('Neu', 'New'))),
        h('h1', { class: 'sc-h1' }, 'BWL-', h('em', {}, L('Schach', 'Chess'))),
        h('p', { class: 'sc-lead' }, L('Echtes Schach – aber wer schlagen will, muss eine BWL-Frage richtig beantworten. Falsch? Dann verfällt dein Zug. Der Professor muss auch antworten – und liegt manchmal daneben.', 'Real chess – but to capture, you must answer a business question. Wrong? Your move is lost. The professor has to answer too – and sometimes gets it wrong.')),
        h('div', { class: 'sc-regel' }, h('span', {}, h('b', {}, '1'), L('Schlagen = Frage', 'Capture = question')), h('span', {}, h('b', {}, '2'), L('Falsch = Zug verfällt', 'Wrong = move lost')), h('span', {}, h('b', {}, '3'), L('Sieg = Abzeichen + Dreh', 'Win = badge + spin')))),
      h('div', { class: 'sc-buehne' }, bub,
        h('div', { class: 'sc-st me' }, meF, h('b', {}, L('Du', 'You'))), h('span', { class: 'sc-vs' }, 'VS'), h('div', { class: 'sc-st' }, opF, h('b', {}, 'Prof. Bilanz')))),
    h('section', { class: 'sc-card' }, h('h2', { class: 'sc-h2' }, L('Stufe wählen', 'Choose level')), h('p', { class: 'sc-sub' }, L('Jede Stufe hat ihr eigenes Abzeichen: Bronze, Silber, Gold.', 'Each level has its own badge: bronze, silver, gold.')), stufen),
    h('section', { class: 'sc-card' }, h('h2', { class: 'sc-h2' }, L('Thema der Fragen', 'Question topic')), h('p', { class: 'sc-sub' }, L('Beim Schlagen kommt eine Frage aus diesem Thema – für dich und den Professor.', 'Each capture asks a question from this topic – for you and the professor.')), themen,
      h('div', { class: 'sc-row' }, h('span', { class: 'sc-sub', style: { margin: 0 } }, L('Du spielst', 'You play')), fb, go), err));
  figFace(meF, fig, { follow: true });
  import('./crewfig.js').then(m => m.crewFace(opF, 'bilanz', { sofort: true }).set('smug')).catch(() => {});
}

// 1× pro Tag (Ticket: unbegrenzt) ein Quiz aus dem eigenen Skript – braucht ein Konto (KI)
async function eigeneFragen(err) {
  if (!getAccount()) { try { const m = await import('./account.js'); await m.openAuth({ registerTitle: L('BWL-Schach mit deinem Skript – kostenlos', 'Chess with your slides – free'), sub: L('Mit Google in zwei Klicks. Dann baut Max die Fragen aus deinem Skript.', 'Two clicks with Google. Then Max builds the questions from your slides.'), why: 'Schach', strong: true }); } catch (e) {} if (!getAccount()) throw new Error(''); }
  if (!pro() && ls.get(EIGEN, '') === dkey()) throw new Error(L('Dein Skript-Quiz für heute ist schon verbraucht. Morgen wieder – oder wähle ein Thema.', 'You’ve used today’s slides quiz. Again tomorrow – or pick a topic.'));
  let S0 = null; try { S0 = (await import('./state.js')).S; } catch (e) {}
  const docs = ((S0 && S0.list) || []).filter(d => !d.sample && Array.isArray(d.pages) && d.pages.length && !d.ohneText);
  if (!docs.length) throw new Error(L('Noch kein Skript in deiner Bibliothek – lade zuerst eins hoch.', 'No slides in your library yet – upload some first.'));
  const doc = await new Promise(res => {
    const bg = h('div', { class: 'h5-bg', onclick: e => { if (e.target === bg) { bg.remove(); res(null); } } }, h('div', { class: 'h5-mod hs' }, h('div', { class: 'sc-card', style: { display: 'grid', gap: '10px' } }, h('h2', { class: 'sc-h2' }, L('Welches Skript?', 'Which slides?')), ...docs.slice(0, 20).map(d => h('button', { class: 'sc-th', type: 'button', onclick: () => { bg.remove(); res(d); } }, h('b', {}, d.name))))));
    document.body.appendChild(bg); requestAnimationFrame(() => bg.classList.add('on'));
  });
  if (!doc) throw new Error('');
  err.textContent = L(`Max baut die Fragen aus „${doc.name}“ … (etwa 20 Sekunden)`, `Max is building questions from “${doc.name}” … (about 20 seconds)`);
  const [{ ask }, { forWhole }, { normalize }] = await Promise.all([import('./api.js'), import('./retrieve.js'), import('./quiz.js')]);
  const r = await ask('quiz', { material: forWhole(doc), docName: doc.name, opts: { count: 20, difficulty: 'mittel', types: ['mc'], focus: '' } });
  const fr = (r.data?.questions || []).map(normalize).filter(q => q && q.type === 'mc' && q.options.length >= 3 && q.correct.length === 1)
    .map(q => ({ q: String(q.q || q.question || ''), o: [q.options[q.correct[0]], ...q.options.filter((_, i) => i !== q.correct[0])].slice(0, 4), a: 0, e: String(q.explain || '') })).filter(q => q.q);
  err.textContent = '';
  if (!pro()) ls.set(EIGEN, dkey());
  return fr;
}

// ---------- Die Partie ----------
async function spiel(ctx, g) {
  const { wrap } = ctx;
  document.documentElement.classList.add('sc-an');
  const TON = await import('./quizton.js'); const C = await import('./crewfig.js');
  const me = g.me === 'b' ? S : W, op = me ^ 8;
  const br = new Brett(g.start); g.zuege.forEach(m => m ? br.make(m) : br.makeNull());
  let sel = -1, ziele = [], busy = false, blockiert = !!g.block;
  const save = () => ls.set(KEY, g);
  const ovHin = ov => (matchMedia('(max-width:980px)').matches ? document.body : brett).append(ov);   // Handy: über den ganzen Bildschirm
  const feld = h('div', { class: 'sc-fel' }), figs = h('div', { class: 'sc-figs' });
  const brett = h('div', { class: 'sc-brett' }, feld, figs);
  const meF = h('div', { class: 'sc-pf' }), profF = h('div', { class: 'sc-pf2' });
  const capMe = h('div', { class: 'sc-cap' }), capOp = h('div', { class: 'sc-cap', 'data-leer': L('Prof. Bilanz hat noch nichts geschlagen', 'Prof. Bilanz hasn’t captured anything yet') });
  const plMe = h('div', { class: 'sc-pl' }, meF, h('div', {}, h('b', {}, L('Du', 'You')), h('small', {}, me === W ? L('Weiß', 'White') : L('Schwarz', 'Black'))), capMe);
  const say = h('div', { class: 'sc-say' }, '„' + pick(SPRUCH.start) + '“');
  const stat = h('div', { class: 'sc-stat' }, h('i'), h('span', {}));
  const zl = h('div', { class: 'sc-zl' });
  const ton = TON.tonKnopf('sc-ton'); ton.className = '';
  const plOp = h('div', { class: 'sc-prof' }, profF, h('div', { class: 'sc-pt' }, h('h3', {}, 'Prof. Bilanz'), h('small', {}, STUFE[g.stufe].n + ' · ' + g.tn), say), capOp);
  const seite = h('div', { class: 'sc-info' }, plMe, stat,
      h('div', { class: 'sc-tipp' }, L('Schlagen kostet eine Frage: Felder mit ', 'Capturing costs a question: squares with '), h('b', {}, '?'), L(' kannst du schlagen – nur mit richtiger Antwort.', ' can be captured – only with a correct answer.')),
      zl,
      h('div', { class: 'sc-mini' },
        h('button', { type: 'button', onclick: () => { if (confirmAufgeben()) ende('aufgegeben'); } }, h('span', { html: ico('x') }), L('Aufgeben', 'Resign')),
        h('button', { type: 'button', onclick: () => { g.flip = !g.flip; save(); malen(); } }, h('span', { html: ico('refresh') }), L('Brett drehen', 'Flip board')), ton));
  const confirmAufgeben = () => { const b = document.querySelector('.sc-aufg'); if (b) { b.remove(); return true; } toast(L('Nochmal tippen zum Aufgeben.', 'Tap again to resign.')); const m = h('i', { class: 'sc-aufg' }); document.body.appendChild(m); setTimeout(() => m.remove(), 2500); return false; };
  wrap.replaceChildren(h('div', { class: 'sc-spiel' }, plOp, brett, seite),
    h('a', { class: 'dx-back', href: '#/app/schach', onclick: e => { e.preventDefault(); lobby(ctx); }, style: { justifySelf: 'start', display: 'inline-flex', gap: '6px', alignItems: 'center', color: 'var(--mute)', fontWeight: '700', textDecoration: 'none' } }, h('span', { html: ico('left') }), L('Zur Auswahl (Partie bleibt gespeichert)', 'Back to setup (game is saved)')));
  const fMe = figFace(meF, await myFigNow(), {}), fProf = C.crewFace(profF, 'bilanz', { sofort: true });
  const sprich = (t, denkt) => { say.textContent = denkt ? t.replace(/[.…]+$/, '') : '„' + t + '“'; say.classList.toggle('denkt', !!denkt); };

  // ----- Brett malen -----
  const flip = () => (me === S) !== !!g.flip;
  const pos = sq => { let r = sq >> 4, f = sq & 7; if (flip()) { r = 7 - r; f = 7 - f; } return [f * 12.5, r * 12.5]; };
  const sqAt = (x, y) => { const rc = brett.getBoundingClientRect(); let f = Math.floor((x - rc.left) / rc.width * 8), r = Math.floor((y - rc.top) / rc.height * 8); if (f < 0 || f > 7 || r < 0 || r > 7) return -1; if (flip()) { r = 7 - r; f = 7 - f; } return r * 16 + f; };
  let letzte = null;
  function malen(anim) {
    const last = g.zuege.length ? g.zuege[g.zuege.length - 1] : 0;
    const chk = br.inCheck() ? br.king[br.turn ? 1 : 0] : -1;
    const qs = [];
    for (let vr = 0; vr < 8; vr++) for (let vf = 0; vf < 8; vf++) {
      const r = flip() ? 7 - vr : vr, f = flip() ? 7 - vf : vf, sq = r * 16 + f;
      const z = ziele.find(m => mT(m) === sq);
      const q = h('div', { class: 'sc-q' + ((r + f) % 2 ? ' d' : '') + (last && (mF(last) === sq || mT(last) === sq) ? ' last' : '') + (sq === sel ? ' sel' : '') + (sq === chk ? ' chk' : '') + (z ? ' ziel' + (istSchlag(z) ? ' schlag' : '') : ''), 'data-sq': sq });
      if (vf === 0) q.append(h('span', { class: 'sc-k r' }, String(8 - r)));
      if (vr === 7) q.append(h('span', { class: 'sc-k f' }, 'abcdefgh'[f]));
      if (z && istSchlag(z)) q.append(h('span', { class: 'sc-fr' }, '?'));
      qs.push(q);
    }
    feld.replaceChildren(...qs);
    const els = [];
    for (let sq = 0; sq < 128; sq++) {
      if (sq & 0x88) continue; const p = br.b[sq]; if (!p) continue;
      const [x, y] = pos(sq); const el = h('div', { class: 'sc-p', 'data-sq': sq, html: figSvg(p) }); el.style.left = x + '%'; el.style.top = y + '%';
      if (anim && mT(anim) === sq) { const [x0, y0] = pos(mF(anim)); el.style.left = x0 + '%'; el.style.top = y0 + '%'; requestAnimationFrame(() => requestAnimationFrame(() => { el.style.left = x + '%'; el.style.top = y + '%'; })); }
      els.push(el);
    }
    figs.replaceChildren(...els);
    // geschlagene Figuren + Materialvorteil
    const zaehl = c => { const n = { [P]: 8, [N]: 2, [B]: 2, [R]: 2, [Q]: 1 }; for (let s = 0; s < 128; s++) { if (s & 0x88) continue; const p = br.b[s]; if (p && (p & 8) === c && n[p & 7] != null) n[p & 7]--; } return n; };
    const wert = { [P]: 1, [N]: 3, [B]: 3, [R]: 5, [Q]: 9 };
    const malCap = (el, c) => { const n = zaehl(c); const out = []; let v = 0; for (const t of [Q, R, B, N, P]) for (let i = 0; i < Math.max(0, n[t]); i++) { out.push(h('span', { html: figSvg(t | c) })); v += wert[t]; } el.replaceChildren(...out); return v; };
    const vMe = malCap(capMe, op), vOp = malCap(capOp, me);
    if (vMe > vOp) capMe.append(h('em', {}, '+' + (vMe - vOp))); else if (vOp > vMe) capOp.append(h('em', {}, '+' + (vOp - vMe)));
    plMe.classList.toggle('dran', br.turn === me && !g.ende); plOp.classList.toggle('dran', br.turn === op && !g.ende);
    stat.classList.toggle('op', br.turn === op);
    stat.lastChild.textContent = g.ende ? L('Partie beendet', 'Game over') : br.turn === me ? (br.inCheck() ? L('Du stehst im Schach!', 'You’re in check!') : blockiert ? L('Frage verpatzt – Schlagen ist in diesem Zug gesperrt.', 'Question missed – capturing is blocked this move.') : L('Du bist dran.', 'Your move.')) : L('Prof. Bilanz denkt nach …', 'Prof. Bilanz is thinking …');
    // Zugliste
    const z = []; const b2 = new Brett(g.start); g.zuege.forEach((m, i) => { const nr = Math.floor((i + (b2.turn === S && i === 0 ? 1 : 0)) / 2) + 1; if (b2.turn === W || i === 0) z.push(h('span', {}, nr + '.')); if (i === 0 && b2.turn === S) z.push(h('span', {}, '…')); if (m) { const san = b2.san(m); z.push(h('span', { class: istSchlag(m) ? 'x' : '' }, san)); b2.make(m); } else { z.push(h('span', { class: 'f' }, L('verfällt', 'lost'))); b2.makeNull(); } });
    zl.replaceChildren(...z); zl.scrollTop = zl.scrollHeight;
  }

  // ----- Eingabe: tippen oder ziehen -----
  const meineZuege = () => br.legal().filter(m => !blockiert || !istSchlag(m));
  const waehle = sq => { if (g.ende || busy || br.turn !== me) return; const p = br.b[sq]; if (p && (p & 8) === me) { sel = sq; ziele = meineZuege().filter(m => mF(m) === sq); } else { sel = -1; ziele = []; } malen(); };
  const versuch = async (sq) => {
    const kand = ziele.filter(m => mT(m) === sq); if (!kand.length) { waehle(sq); return; }
    let m = kand[0];
    if (kand.length > 1) { const pr = await umwandlung(); if (!pr) return; m = kand.find(x => mPr(x) === pr) || m; }
    sel = -1; ziele = []; malen();
    if (istSchlag(m)) return duSchlaegst(m);
    ausfuehren(m);
  };
  brett.addEventListener('click', e => { if (drag.moved) return; const sq = sqAt(e.clientX, e.clientY); if (sq < 0) return; if (sel >= 0 && ziele.some(m => mT(m) === sq)) versuch(sq); else waehle(sq); });
  const drag = { el: null, from: -1, moved: false };
  brett.addEventListener('pointerdown', e => {
    if (g.ende || busy || br.turn !== me) return; const sq = sqAt(e.clientX, e.clientY); const p = br.b[sq]; if (!p || (p & 8) !== me) return;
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
  function umwandlung() {
    return new Promise(res => {
      const ov = h('div', { class: 'sc-ov' }, h('div', { class: 'sc-fk' }, h('div', { class: 'sc-fkh' }, L('Umwandeln in …', 'Promote to …')),
        h('div', { class: 'sc-wahl' }, [Q, R, B, N].map(t => h('button', { type: 'button', 'aria-label': NAME[t], html: figSvg(t | me), onclick: () => { ov.remove(); res(t); } }))),
        h('button', { class: 'sc-go ghost', type: 'button', onclick: () => { ov.remove(); res(0); } }, L('Abbrechen', 'Cancel'))));
      ovHin(ov);
    });
  }

  // ----- Fragen -----
  const naechsteFrage = () => { const f = g.fragen[g.fi % g.fragen.length]; g.fi++; save(); return f; };
  function frageFenster({ wer, f, figur, auto }) {
    return new Promise(res => {
      const sek = sekFuer(f.q, f.o);
      const ord = f.o.map((o, i) => [i, Math.random()]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
      const tb = h('div', { class: 'sc-tb' }, h('b')), sec = h('span', { class: 'sec' }, sek + ' s'), fe = h('div');
      const mf = h('span', { class: 'sc-mf' });
      let fertig = false, tm = 0;
      const knoepfe = ord.map((i, k) => h('button', { type: 'button', disabled: !!auto, onclick: () => ende(i) }, h('span', { class: 'k' }, 'ABCD'[k]), h('span', {}, f.o[i])));
      const ov = h('div', { class: 'sc-ov' }, h('div', { class: 'sc-fk' },
        h('div', { class: 'sc-fkh' }, mf, wer === 'du' ? L(`Du willst ${figur} schlagen`, `You want to capture ${figur}`) : L(`Prof. Bilanz will ${figur} schlagen`, `Prof. Bilanz wants to capture ${figur}`), sec),
        h('p', { class: 'sc-fq' }, f.q), tb, h('div', { class: 'sc-fo' }, knoepfe), fe));
      ovHin(ov);
      if (wer === 'du') myFigNow().then(x => figFace(mf, x, {})); else C.crewFace(mf, 'bilanz', { klein: true });
      if (wer === 'du') { ton.dataset.laeuft = '1'; TON.start(); }
      const t0 = Date.now();
      const weg = () => { removeEventListener('blur', onBlur); document.removeEventListener('visibilitychange', onVis); };
      const onBlur = () => { if (!fertig && wer === 'du') ende(-1, L('Fenster gewechselt – zählt als falsch.', 'Switched window – counts as wrong.')); };
      const onVis = () => { if (document.hidden) onBlur(); };
      if (wer === 'du') { addEventListener('blur', onBlur); document.addEventListener('visibilitychange', onVis); }
      function ende(i, grund) {
        if (fertig) return; fertig = true; clearInterval(tm); weg(); TON.setSpannung(false); TON.stop(); ton.dataset.laeuft = '';
        const ok = i === f.a;
        knoepfe.forEach((b, k) => { b.disabled = true; b.classList.remove('denk'); const oi = ord[k]; if (oi === f.a) b.classList.add('ok'); else if (oi === i) b.classList.add(wer === 'du' ? 'no' : 'pr'); });
        if (wer === 'du') TON.sfx(ok ? 'richtig' : 'falsch'); else TON.sfx(ok ? 'gegner' : 'richtig');
        fe.className = 'sc-fe ' + (wer === 'du' ? (ok ? 'ok' : 'no') : (ok ? 'no' : 'ok'));
        fe.replaceChildren(wer === 'du' ? (ok ? L('Richtig! Die Figur fällt.', 'Correct! The piece falls.') : (grund || (i < 0 ? L('Zeit um!', 'Time’s up!') : L('Falsch – dein Zug verfällt.', 'Wrong – your move is lost.')))) : (ok ? L('Prof. Bilanz liegt richtig – er schlägt.', 'Prof. Bilanz is right – he captures.') : L('Prof. Bilanz liegt daneben – sein Zug verfällt!', 'Prof. Bilanz got it wrong – his move is lost!')),
          f.e ? h('small', {}, f.e) : null);
        const weiter = h('button', { class: 'sc-go purple', type: 'button', style: { height: '48px', width: '100%' }, onclick: () => { ov.remove(); res(ok); } }, L('Weiter', 'Continue'), h('span', { html: ico('right') }));
        fe.after(weiter); weiter.focus({ preventScroll: true });
        if (wer !== 'du') setTimeout(() => { if (ov.isConnected) { ov.remove(); res(ok); } }, f.e ? 4200 : 2600);
      }
      if (auto) { sec.textContent = L('überlegt …', 'thinking …'); tb.style.visibility = 'hidden'; knoepfe.forEach(b => b.classList.add('denk')); setTimeout(() => ende(auto.ok ? f.a : pick(f.o.map((_, i) => i).filter(i => i !== f.a))), reduce() ? 300 : 1700); }
      else tm = setInterval(() => { if (!ov.isConnected) { clearInterval(tm); weg(); return; } const left = Math.max(0, sek - (Date.now() - t0) / 1000); tb.firstChild.style.transform = `scaleX(${left / sek})`; sec.textContent = Math.ceil(left) + ' s'; const hot = left <= 5; TON.setSpannung(hot); tb.classList.toggle('hot', hot); sec.classList.toggle('hot', hot); if (left <= 0) ende(-1); }, 100);
    });
  }
  async function duSchlaegst(m) {
    busy = true; const f = naechsteFrage(); const fig = NAME[(br.b[mT(m)] & 7) || P];
    g.pend = 1; save();   // Seite mitten in der Frage verlassen = falsch (siehe unten beim Fortsetzen)
    const ok = await frageFenster({ wer: 'du', f, figur: L(`den ${fig}`, `the ${fig}`) });
    busy = false; delete g.pend; save();
    if (!ctx.alive) return;
    verbucht(ok, m);
  }
  function verbucht(ok, m) {
    if (ok) { fMe.pulse('happy', 1400); fProf.pulse('sad', 1400); sprich(pick(SPRUCH.duSchlag)); g.log.push({ z: g.zuege.length, w: 'du', ok: 1 }); ausfuehren(m); return; }
    g.log.push({ z: g.zuege.length, w: 'du', ok: 0 }); fMe.pulse('sad', 1400); fProf.pulse('happy', 1400); sprich(pick(SPRUCH.duFalsch));
    if (br.inCheck()) {   // im Schach darf man nicht aussetzen: anderer Zug, aber ohne Schlagen
      blockiert = true; g.block = 1; save();
      if (!meineZuege().length) return ende('verloren_block');
      toast(L('Du stehst im Schach – mach einen anderen Zug (ohne Schlagen).', 'You’re in check – make another move (no capturing).'));
      malen(); return;
    }
    aussetzen();
  }
  function aussetzen() { br.makeNull(); g.zuege.push(0); blockiert = false; g.block = 0; save(); malen(); weiterNach(); }
  function ausfuehren(m) {
    const capSq = istSchlag(m) ? (br.b[mT(m)] ? mT(m) : mT(m) + (br.turn === W ? 16 : -16)) : -1;
    if (capSq >= 0) { const el = figs.querySelector(`[data-sq="${capSq}"]`); if (el) el.classList.add('weg'); }
    const el = figs.querySelector(`[data-sq="${mF(m)}"]`);
    if (el) { const [x, y] = pos(mT(m)); el.classList.remove('drag'); el.style.zIndex = 8; el.style.left = x + '%'; el.style.top = y + '%'; }
    br.make(m); g.zuege.push(m); blockiert = false; g.block = 0; save();
    TON.sfx('gegner');
    busy = true;
    setTimeout(() => { busy = false; malen(); if (br.inCheck() && br.turn === me) sprich(pick(SPRUCH.schach)); weiterNach(); }, reduce() ? 0 : 300);
  }
  function weiterNach() {
    const st = br.status();
    if (st) return ende(st);
    if (br.turn === op) setTimeout(profZug, reduce() ? 100 : 500);
  }
  async function profZug(ohneSchlag = false) {
    if (!ctx.alive || g.ende) return;
    busy = true; sprich(pick(SPRUCH.denk), true); malen();
    const t0 = Date.now();
    const m = await rechne(g.start, g.zuege.slice(), g.stufe, ohneSchlag || !!g.block);
    await new Promise(r => setTimeout(r, Math.max(0, 700 - (Date.now() - t0))));
    if (!ctx.alive) return;
    busy = false;
    if (!m) { if (ohneSchlag || g.block) return ende('gewonnen_block'); return ende(br.status() || 'patt'); }
    if (istSchlag(m)) {
      busy = true; const f = naechsteFrage(); const fig = NAME[(br.b[mT(m)] & 7) || P];
      const ok = Math.random() < STUFEN[g.stufe].quote;
      malen(); markiere(m);
      const r = await frageFenster({ wer: 'er', f, figur: L(`deinen ${fig}`, `your ${fig}`), auto: { ok } });
      busy = false; g.log.push({ z: g.zuege.length, w: 'er', ok: r ? 1 : 0 });
      if (!r) { sprich(pick(SPRUCH.verpatzt)); fProf.pulse('sad', 1400); fMe.pulse('happy', 1200);
        if (br.inCheck()) { g.block = 1; save(); return profZug(true); }
        return aussetzen(); }
      sprich(pick(SPRUCH.schlag)); fProf.pulse('happy', 1400); fMe.pulse('sad', 1200);
    } else if (Math.random() < .25) sprich(pick([L('Solide Investition.', 'Solid investment.'), L('Langfristig gedacht.', 'Thinking long-term.'), L('Das ist mein Anlagevermögen.', 'That’s my fixed assets.'), L('Ganz nach Plan. Wie im Budget.', 'All according to plan. Like the budget.')]));
    else { say.classList.remove('denkt'); say.textContent = ''; }
    ausfuehren(m);
  }
  function markiere(m) { feld.querySelectorAll('.sc-q').forEach(q => { const s0 = +q.dataset.sq; if (s0 === mF(m) || s0 === mT(m)) q.classList.add('sel'); }); }

  // ----- Ende -----
  function ende(st) {
    if (g.ende) return; busy = false;
    let erg;   // s = du gewinnst, n = du verlierst, u = remis
    if (st === 'matt') erg = br.turn === me ? 'n' : 's';
    else if (st === 'aufgegeben' || st === 'verloren_block') erg = 'n';
    else if (st === 'gewonnen_block') erg = 's';
    else erg = 'u';
    g.ende = st; g.erg = erg; save(); malen();
    const lv = STUFE[g.stufe];
    let neuAbz = false;
    if (erg === 's') { const a = ls.get(ABZ, {}) || {}; neuAbz = !a[g.stufe]; a[g.stufe] = (a[g.stufe] || 0) + 1; ls.set(ABZ, a); }
    tr('Schach', 'Ende ' + erg + ' ' + g.stufe + ' ' + st);
    TON.sfx(erg === 's' ? 'sieg' : erg === 'n' ? 'niederlage' : 'gegner');
    fMe.set(erg === 's' ? 'happy' : erg === 'n' ? 'sad' : 'smug'); fProf.set(erg === 's' ? 'sad' : erg === 'n' ? 'happy' : 'smug');
    sprich(erg === 's' ? L('Ich prüfe das nochmal mit dem Wirtschaftsprüfer …', 'I’ll double-check that with the auditor …') : erg === 'n' ? L('Matt. Bilanz geschlossen.', 'Checkmate. Books closed.') : L('Remis. Ausgeglichen wie eine gute Bilanz.', 'Draw. Balanced like good books.'));
    const titel = erg === 's' ? L('Gewonnen!', 'You won!') : erg === 'n' ? (st === 'aufgegeben' ? L('Aufgegeben', 'Resigned') : L('Verloren', 'Lost')) : L('Remis', 'Draw');
    const grund = { matt: L('Schachmatt.', 'Checkmate.'), patt: L('Patt – keiner kann mehr ziehen.', 'Stalemate.'), remis50: L('50 Züge ohne Schlagen oder Bauernzug.', '50 moves without capture or pawn move.'), remis3: L('Dreimal dieselbe Stellung.', 'Threefold repetition.'), remisMat: L('Zu wenig Material zum Mattsetzen.', 'Insufficient material.'), aufgegeben: L('Du hast aufgegeben.', 'You resigned.'), verloren_block: L('Im Schach, Frage verpatzt und kein anderer Zug – verloren.', 'In check, question missed and no other move – lost.'), gewonnen_block: L('Der Professor stand im Schach, verpatzte die Frage und hatte keinen anderen Zug.', 'The professor was in check, missed the question and had no other move.') }[st] || '';
    const box = h('div', { class: 'sc-fk sc-erg ' + (erg === 's' ? 'win' : erg === 'n' ? 'lost' : '') },
      erg === 's' ? h('span', { html: medaille(lv.abz, true) }) : null,
      h('h3', {}, titel), h('p', {}, grund + (erg === 's' ? ' ' + (neuAbz ? L(`Neu: dein ${ABZN[lv.abz]}-Abzeichen!`, `New: your ${ABZN[lv.abz]} badge!`) : L(`${ABZN[lv.abz]}-Abzeichen: noch ein Sieg mehr.`, `${ABZN[lv.abz]} badge: one more win.`)) : '')));
    const btns = h('div', { class: 'sc-btns' },
      h('button', { class: 'sc-go purple', type: 'button', onclick: () => { ls.set(KEY, null); lobby(ctx); } }, h('span', { html: ico('refresh') }), L('Neue Partie', 'New game')),
      h('a', { class: 'sc-go ghost', href: '#/app/tutor' }, h('span', { html: ico('home') }), L('Zurück zu „Heute“', 'Back to “Today”')));
    box.append(btns);
    if (erg === 's') import('./los.js').then(LO => { const neu = LO.earnLos(g.stufe === 'dekan' ? 5 : g.stufe === 'professor' ? 4 : 3, 'schach'); box.insertBefore(neu || LO.losCount() ? h('button', { class: 'sc-go', type: 'button', onclick: () => LO.openAutomat() }, h('span', { html: ico('spark') }), L('Am Automaten drehen', 'Spin the machine')) : h('p', {}, L('Deinen Schach-Dreh für heute hast du schon. Das Abzeichen zählt trotzdem.', 'You already got today’s chess spin. The badge still counts.')), btns); }).catch(() => {});
    setTimeout(() => { if (ctx.alive && wrap.isConnected) ovHin(h('div', { class: 'sc-ov' }, box)); }, st === 'aufgegeben' ? 0 : 900);
  }

  malen();
  fProf.set('smug');
  if (g.ende) return ende(g.ende);
  if (g.pend && br.turn === me) { delete g.pend; toast(L('Frage abgebrochen – zählt als falsch.', 'Question abandoned – counts as wrong.'), 4000); return verbucht(false); }
  if (br.turn === op) setTimeout(profZug, 600);
}
