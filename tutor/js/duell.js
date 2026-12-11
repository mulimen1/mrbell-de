// BWL-Duell: 1 gegen 1 wie Quizduell – jeder mit seinem eigenen, angezogenen BWL Max oder BWL Marie.
// Klassik: 6 Runden, je 3 Fragen aus dem festen BWL-Pool (keine KI-Kosten), abwechselnd Thema wählen.
// Mein Stoff: 4 Runden aus Fragen, die Max aus einem eigenen Skript baut (Free: 1 Duell dieser Art pro Tag).
// Ablauf: Runde spielen → Link schicken (WhatsApp, AirDrop, Kopieren) → Gegner spielt nach und legt vor → … Sieger bekommt ein legendäres Accessoire.
import { h, ico, ls, toast, haptic } from './util.js';
import { L, EN } from './i18n.js';
import { getNick } from './nick.js';
import { wdSrc } from './face.js';
import { call, store, remember, mergeFromAccount, figFace, myFigNow, dkey, pro, EIGEN } from './duellkern.js';
import { getAccount } from './api.js';
import { CREW, heute, annehmen, laufendOffen, MAX_PARALLEL, poolAdd, poolDel } from './duellcrew.js';
import { BANK as B1, FACH } from './challenge-bank.js';
import { BANK2 } from './challenge-bank2.js';

const BANK = [...B1, ...BANK2];
const NAME = 'tutor.duellName', PREIS = 'tutor.duellPreis', WARN = 'tutor.duellWarn';
// Zeit pro Frage – genug zum Nachdenken, zu knapp, um die Frage nebenbei in eine KI zu kopieren; nach Länge von Frage + Antworten (15–35 s)
const sekFuer = q => Math.max(15, Math.min(35, Math.round(10 + (T(q.q).length + q.o.map(T).join('').length) / 25)));
const T = p => (Array.isArray(p) ? (EN ? p[1] : p[0]) : String(p == null ? '' : p));
const pick = a => a[Math.floor(Math.random() * a.length)];
const track = (e, d) => { try { window.BM && window.BM.track(e, d || ''); } catch (x) {} };

// Fächer: Farbe + Symbol
const FX = { rewe: ['books', '#2f6fd6', '#7fb0ff'], kore: ['calc', '#e8772e', '#ffb37a'], mkt: ['spark', '#d63a8a', '#ff8cc6'], fin: ['euro', '#16a34a', '#6fe0a0'], vwl: ['globe', '#7c3aed', '#c0a4ff'], pers: ['people', '#0f9fa8', '#7fe3ea'], recht: ['scale', '#475569', '#a9b6c8'], mgmt: ['briefcase', '#dc2626', '#ff9b9b'], eigen: ['file', '#5b3fc4', '#b7a6ff'] };
const fx = f => FX[f] || FX.eigen;
// Legendäre Preise für den Sieger (nicht kaufbar, nur per Los oder Duell)
const PRIZES = [['head', 'krone'], ['head', 'heiligenschein'], ['head', 'wikinger'], ['eyes', 'stern'], ['neck', 'kette'], ['neck', 'medaille']];
const PRIZE_NAME = { krone: L('Krone', 'Crown'), heiligenschein: L('Heiligenschein', 'Halo'), wikinger: L('Wikingerhelm', 'Viking helmet'), stern: L('Sternbrille', 'Star glasses'), kette: L('Goldkette', 'Gold chain'), medaille: L('Goldmedaille', 'Gold medal') };

const myName = () => getNick() || ls.get(NAME, '') || '';
// Ergebnis aus meiner Sicht: s = Sieg, n = Niederlage, u = unentschieden (Disqualifikation entscheidet vor Punkten)
const ergebnis = v => { if (!v.fertig) return ''; if (v.dq != null) return v.dq === v.ich ? 'n' : 's'; const a = v.stand[v.ich], b = v.stand[1 - v.ich]; return a > b ? 's' : a < b ? 'n' : 'u'; };
const link = code => location.origin + '/#/app/duell/' + code;
const getQ = (v, id) => (v.m === 'eigen' ? (v.cq || [])[id] : BANK[id]) || { q: '?', o: ['', '', '', ''], a: 0, e: '' };
const fachName = (f, v) => (f === 'eigen' ? (v && v.titel) || L('Dein Stoff', 'Your material') : FACH[f] ? T(FACH[f]) : f);
const ordOf = (code, id) => { let s = 0; for (const c of code + ':' + id) s = (s * 31 + c.charCodeAt(0)) >>> 0; const a = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { s = (s * 1103515245 + 12345) >>> 0; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- Figuren: jeder Spieler mit seinem Max/seiner Marie (figFace in duellkern.js) ----------
function stage(fig, name, o = {}) {
  const el = h('div', { class: 'dx-face' });
  const wrap = h('div', { class: 'dx-stage' + (o.me ? ' me' : '') + (o.win ? ' win' : '') + (o.dim ? ' dim' : '') }, h('div', { class: 'dx-spot' }), el, h('div', { class: 'dx-name' }, h('b', {}, name), o.sub ? h('small', {}, o.sub) : null));
  const fc = fig ? figFace(el, fig, o) : null;
  if (!fig) { el.classList.add('dx-ghost'); el.append(h('span', {}, '?')); }
  return { el: wrap, fc };
}

// ---------- Stil ----------
const CSS = `
.dx{max-width:920px;margin:0 auto;display:grid;gap:16px;padding-bottom:40px}
.dx-arena{position:relative;overflow:hidden;contain:layout paint style;border-radius:30px;padding:26px 22px 22px;color:#fff;background:radial-gradient(120% 90% at 50% 0%,#7c5cf0 0%,#4c2fc4 45%,#22135e 100%);box-shadow:0 30px 60px -36px rgba(40,20,120,.7)}
.dx-arena::after{content:"";position:absolute;left:50%;top:-40%;width:140%;height:140%;transform:translateX(-50%);background:radial-gradient(closest-side,rgba(255,255,255,.18),transparent 70%);pointer-events:none}
.dx-row{position:relative;z-index:1;display:grid;grid-template-columns:1fr auto 1fr;align-items:end;gap:8px}
.dx-stage{position:relative;display:grid;justify-items:center;gap:8px}
.dx-spot{position:absolute;bottom:34px;width:78%;height:26px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,255,255,.35),transparent);filter:blur(2px)}
.dx-face{position:relative;width:clamp(124px,24vw,200px);aspect-ratio:1}
.dx-face.fz-marie{margin-bottom:12px}
.dx-stage.dim .dx-face{opacity:.5}
.dx-stage.win .dx-face{animation:dxwin 1.6s cubic-bezier(.16,1,.3,1) infinite alternate}
@keyframes dxwin{to{transform:translateY(-8px) scale(1.04)}}
.dx-ghost{display:grid;place-items:center;border-radius:50%;background:rgba(255,255,255,.1);border:3px dashed rgba(255,255,255,.45);animation:dxpulse 2s ease-in-out infinite}
.dx-ghost span{font:900 64px/1 var(--sans);color:rgba(255,255,255,.85)}
@keyframes dxpulse{50%{transform:scale(1.05)}}
.dx-name{display:grid;justify-items:center;gap:2px;text-align:center}
.dx-name b{max-width:16ch;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:6px 14px;border-radius:999px;background:rgba(255,255,255,.16);font:800 15px/1.1 var(--sans)}
.dx-stage.me .dx-name b{background:#fff;color:#3b22a8}
.dx-name small{font:600 12px/1.2 var(--sans);opacity:.8}
.dx-mid{display:grid;justify-items:center;gap:6px;padding-bottom:56px}
.dx-vs{display:flex;align-items:center;justify-content:center;width:62px;height:62px;border-radius:50%;background:linear-gradient(160deg,#ffe066,#ff9a1f);color:#3b1600;font:900 24px/1 var(--sans);letter-spacing:0;text-indent:.02em;border:3px solid rgba(255,255,255,.85);box-shadow:0 10px 22px -10px rgba(255,140,0,.9)}
.dx-score{display:flex;align-items:center;gap:10px;font:900 clamp(36px,7vw,54px)/1 var(--sans);letter-spacing:-.04em;font-variant-numeric:tabular-nums;text-shadow:0 6px 18px rgba(0,0,0,.25)}
.dx-score span{opacity:.6;font-size:.6em}
.dx-rd{padding:5px 12px;border-radius:999px;background:rgba(255,255,255,.16);font:700 12.5px/1 var(--sans);letter-spacing:.04em;text-transform:uppercase}
.dx-head{position:relative;z-index:1;text-align:center;display:grid;justify-items:center;gap:8px;margin-top:14px}
.dx-eb{display:inline-flex;align-items:center;gap:8px;padding:6px 12px;border-radius:999px;background:rgba(255,255,255,.14);font:750 12.5px/1 var(--sans);letter-spacing:.05em;text-transform:uppercase}
.dx-head h1{margin:0;font:850 clamp(26px,4.6vw,40px)/1.05 var(--sans);letter-spacing:-.035em;max-width:20ch;text-wrap:balance}
.dx-head p{margin:0;max-width:52ch;opacity:.88;line-height:1.5;font-size:15.5px}
.dx-prize{position:relative;z-index:1;display:flex;align-items:center;justify-content:center;gap:12px;margin:16px auto 0;padding:7px 16px 7px 8px;width:max-content;max-width:100%;border-radius:999px;background:rgba(0,0,0,.22);font:700 13.5px/1.25 var(--sans)}
.dx-prize i{display:flex;gap:4px;flex:none}
.dx-prize img{width:34px;height:34px;padding:4px;box-sizing:border-box;object-fit:contain;border-radius:50%;background:radial-gradient(closest-side,rgba(255,214,90,.45),rgba(255,255,255,.1));filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}
.dx-card{position:relative;border-radius:26px;padding:22px;background:var(--panel);border:1px solid var(--line);color:var(--ink)}
.dx-modes{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.dx-mode{position:relative;overflow:hidden;display:grid;gap:10px;align-content:start;padding:22px;border-radius:26px;background:var(--panel);border:1.5px solid var(--line);color:var(--ink);text-align:left;font:inherit;cursor:pointer;transition:transform .18s,box-shadow .18s,border-color .18s}
.dx-mode:hover{transform:translateY(-3px);border-color:var(--c);box-shadow:0 22px 40px -28px var(--c)}
.dx-mode::after{content:"";position:absolute;right:-50px;top:-50px;width:150px;height:150px;border-radius:50%;background:var(--c);opacity:.1}
.dx-mi{display:grid;place-items:center;width:52px;height:52px;border-radius:17px;color:#fff;background:linear-gradient(135deg,var(--c2),var(--c));box-shadow:0 12px 20px -12px var(--c)}
.dx-mi .ico{width:26px;height:26px}
.dx-mode b{font:800 20px/1.15 var(--sans);letter-spacing:-.02em}
.dx-mode p{margin:0;color:var(--ink2);font-size:14.5px;line-height:1.45}
.dx-chips{display:flex;flex-wrap:wrap;gap:6px}
.dx-chips span{padding:5px 10px;border-radius:999px;background:var(--panel2,#f4f4f5);border:1px solid var(--line);font:650 12.5px/1 var(--sans);color:var(--ink2)}
.dx-chips span.hot{background:color-mix(in srgb,var(--c) 12%,var(--panel));border-color:color-mix(in srgb,var(--c) 40%,transparent);color:var(--c)}
.dx-go{display:inline-flex;align-items:center;justify-content:center;gap:10px;height:52px;padding:0 24px;border:0;border-radius:999px;color:#fff;background:linear-gradient(135deg,var(--c2,#8b6cff),var(--c,#5b3fc4));font:800 16px/1 var(--sans);cursor:pointer;box-shadow:0 14px 26px -14px var(--c,#5b3fc4);transition:transform .15s,filter .15s;text-decoration:none}
.dx-go:hover{transform:translateY(-2px);filter:brightness(1.06)}
.dx-go:disabled{opacity:.6;cursor:wait;transform:none}
.dx-go .ico{width:20px;height:20px}
.dx-go.wide{width:100%}
.dx-go.white{background:#fff;color:#3b22a8;box-shadow:0 14px 26px -14px rgba(0,0,0,.5)}
.dx-go.ghost{background:var(--panel);color:var(--ink);border:1.5px solid var(--line);box-shadow:none}
.dx-steps{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
.dx-step{display:grid;gap:6px;padding:14px;border-radius:20px;background:var(--panel);border:1px solid var(--line);font-size:13.5px;line-height:1.4;color:var(--ink2)}
.dx-step b{display:flex;align-items:center;gap:8px;color:var(--ink);font:750 14.5px/1.2 var(--sans)}
.dx-step b span{display:grid;place-items:center;width:24px;height:24px;flex:none;border-radius:50%;background:#5b3fc4;color:#fff;font:800 12.5px/1 var(--sans)}
.dx-h2{margin:6px 2px 0;font:800 19px/1.2 var(--sans);letter-spacing:-.02em;color:var(--ink)}
.dx-list{display:grid;gap:10px}
.dx-li{display:grid;grid-template-columns:auto 1fr auto auto;align-items:center;gap:14px;padding:12px 16px 12px 12px;border-radius:20px;background:var(--panel);border:1px solid var(--line);color:var(--ink);text-decoration:none;transition:border-color .15s,transform .15s}
.dx-li:hover{border-color:#8b6cff;transform:translateY(-1px)}
.dx-li .dx-mini{width:52px;height:52px;border-radius:16px;background:linear-gradient(160deg,#ece6ff,#d8ccff);overflow:hidden}
.dx-li .dx-mini .face{width:100%;height:100%}
.dx-li-t{display:grid;gap:3px;min-width:0}
.dx-li-t b{font:750 15.5px/1.2 var(--sans);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dx-li-t small{color:var(--mute);font-size:13px}
.dx-pill{padding:6px 12px;border-radius:999px;font:750 12.5px/1 var(--sans);background:var(--panel2,#f4f4f5);color:var(--ink2);white-space:nowrap}
.dx-pill.hot{background:#5b3fc4;color:#fff;animation:dxpulse 1.8s ease-in-out infinite}
.dx-pill.win{background:#dcfce7;color:#15803d}.dx-pill.lost{background:#fee2e2;color:#b91c1c}
.dx-sc{font:850 17px/1 var(--sans);font-variant-numeric:tabular-nums;color:var(--ink)}
.dx-name-in{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
.dx-starts{position:relative;z-index:1;display:grid;grid-template-columns:1fr 1fr;gap:14px;width:100%;margin:8px 0 0}
.dx-start{position:relative;overflow:hidden;display:grid;grid-template-columns:auto 1fr;align-items:center;gap:6px 14px;padding:16px 18px;border:0;border-radius:22px;cursor:pointer;font:inherit;text-align:left;background:#fff;color:#1d1442;box-shadow:0 18px 30px -20px rgba(10,0,40,.7);transition:transform .15s,box-shadow .15s}
.dx-start:hover{transform:translateY(-3px);box-shadow:0 22px 34px -18px rgba(10,0,40,.75)}
.dx-start:disabled{opacity:.6;cursor:wait;transform:none}
.dx-start::after{content:"";position:absolute;right:-40px;top:-40px;width:120px;height:120px;border-radius:50%;background:var(--c);opacity:.1}
.dx-start .dx-mi{grid-row:span 2;width:48px;height:48px;border-radius:15px}
.dx-start .dx-mi .ico{width:24px;height:24px}
.dx-start > b{font:800 18px/1.15 var(--sans);letter-spacing:-.02em}
.dx-start > p{margin:0;font:550 13.5px/1.4 var(--sans);color:#4a4466}
.dx-start .dx-chips{grid-column:1 / -1;margin-top:4px}
.dx-start .dx-chips span{background:#f4f2fa;border-color:#e6e1f3;color:#4a4466}
.dx-start .dx-chips span.hot{background:color-mix(in srgb,var(--c) 12%,#fff);border-color:color-mix(in srgb,var(--c) 40%,transparent);color:var(--c)}
.dx-start .dx-cta{grid-column:1 / -1;display:flex;align-items:center;justify-content:center;gap:8px;height:46px;margin-top:6px;border-radius:999px;color:#fff;background:linear-gradient(135deg,var(--c2),var(--c));font:800 15.5px/1 var(--sans)}
.dx-start .dx-cta .ico{width:18px;height:18px}
.dx-arena.lobby .dx-face{width:clamp(96px,14vw,140px)}
.dx-arena.lobby .dx-head{margin-top:8px}
.dx-arena.lobby .dx-head h1{max-width:none;font-size:clamp(24px,3.6vw,34px)}
.dx-arena.lobby .dx-mid{padding-bottom:40px}
.dx-arena .dx-name-in input{border-color:rgba(255,255,255,.4)}
.dx-name-in input{height:52px;width:min(260px,100%);padding:0 18px;border-radius:999px;border:1.5px solid var(--line);background:var(--panel);color:var(--ink);font:600 16px var(--sans)}
.dx-err{color:#dc2626;font-weight:650;min-height:1.2em;margin:4px 0 0;text-align:center}
.dx-rounds{display:grid;gap:8px}
.dx-r{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:10px;padding:10px 12px;border-radius:18px;background:var(--panel2,#f6f6f7);border:1px solid var(--line)}
.dx-r.empty{opacity:.5;border-style:dashed;background:transparent}
.dx-r.now{border-color:#8b6cff;background:color-mix(in srgb,#8b6cff 8%,var(--panel));opacity:1}
.dx-dots{display:flex;gap:6px}.dx-dots.r{justify-content:flex-end}
.dx-dot{width:22px;height:22px;border-radius:50%;background:var(--line);animation:dxpop .4s cubic-bezier(.16,1,.3,1) both;animation-delay:var(--d,0ms)}
.dx-dot.ok{background:#22c55e;box-shadow:inset 0 -3px 0 rgba(0,0,0,.15)}.dx-dot.bad{background:#ef4444;box-shadow:inset 0 -3px 0 rgba(0,0,0,.15)}.dx-dot.hid{background:#c7c2d6}
@keyframes dxpop{from{transform:scale(0)}}
.dx-rl{display:inline-flex;align-items:center;gap:8px;padding:6px 12px;border-radius:999px;background:var(--panel);border:1px solid var(--line);font:700 13px/1.1 var(--sans);color:var(--ink);max-width:26ch;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dx-rt{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dx-rl i{display:grid;place-items:center;width:22px;height:22px;flex:none;border-radius:8px;color:#fff;background:linear-gradient(135deg,var(--c2),var(--c))}
.dx-rl i .ico{width:13px;height:13px}
.dx-act{display:grid;gap:12px;justify-items:center;text-align:center}
.dx-say{display:flex;align-items:center;gap:12px;max-width:560px;margin:0 auto;text-align:left}
.dx-say .dx-sf{width:64px;height:64px;flex:none}
.dx-say p{margin:0;padding:12px 16px;border-radius:18px 18px 18px 6px;background:var(--panel2,#f4f4f5);border:1px solid var(--line);font:600 15px/1.45 var(--sans);color:var(--ink)}
.dx-share{display:grid;gap:10px;width:min(460px,100%)}
.dx-share .row{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.dx-wa{--c:#16a34a;--c2:#4ade80}
.dx-link{display:flex;align-items:center;gap:10px;padding:10px 10px 10px 16px;border-radius:16px;border:1.5px dashed var(--line);background:var(--panel);cursor:pointer;text-align:left}
.dx-link span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:600 14px var(--sans);color:var(--ink2)}
.dx-link button{height:36px;padding:0 14px;border-radius:999px;border:0;background:var(--ink);color:var(--panel);font:750 13.5px var(--sans);cursor:pointer}
.dx-link.done{border-color:#22c55e;border-style:solid}
.dx-topics{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.dx-topic{position:relative;overflow:hidden;display:grid;justify-items:center;gap:12px;padding:26px 14px 20px;border-radius:24px;border:0;cursor:pointer;color:#fff;background:linear-gradient(160deg,var(--c2),var(--c));font:inherit;box-shadow:0 18px 30px -20px var(--c);animation:dxin .5s cubic-bezier(.16,1,.3,1) both;animation-delay:calc(var(--i) * 90ms);transition:transform .18s}
.dx-topic:hover{transform:translateY(-4px) rotate(-1deg)}
.dx-topic::after{content:"";position:absolute;inset:auto -30% -60% auto;width:160px;height:160px;border-radius:50%;background:rgba(255,255,255,.14)}
.dx-topic i{display:grid;place-items:center;width:62px;height:62px;border-radius:20px;background:rgba(255,255,255,.22)}
.dx-topic i .ico{width:32px;height:32px}
.dx-topic b{font:800 17px/1.2 var(--sans);text-align:center}
.dx-topic small{opacity:.85;font:650 12.5px var(--sans)}
.dx-topic.on{transform:scale(1.05)}.dx-topic.off{opacity:.35;transform:scale(.96)}
@keyframes dxin{from{opacity:0;transform:translateY(18px) scale(.96)}}
.dx-play{display:grid;gap:14px}
.dx-ph{display:flex;align-items:center;gap:14px}
.dx-ph .dx-sf{width:62px;height:62px;flex:none}
.dx-ph .dx-pt{flex:1;min-width:0;display:grid;gap:8px;justify-items:start}
.dx-ph .dx-rl{max-width:100%}
.dx-prog{width:100%}
.dx-prog{display:flex;gap:6px}.dx-prog i{flex:1;height:8px;border-radius:99px;background:var(--line)}
.dx-prog i.ok{background:#22c55e}.dx-prog i.bad{background:#ef4444}.dx-prog i.cur{background:#8b6cff}
.dx-ring{position:relative;width:62px;height:62px;flex:none}
.dx-ring svg{width:100%;height:100%;transform:rotate(-90deg)}
.dx-ring circle{fill:none;stroke-width:7}.dx-ring .bg{stroke:var(--line)}.dx-ring .fg{stroke:#5b3fc4;stroke-linecap:round;stroke-dasharray:176;transition:stroke .3s}
.dx-ring.hot .fg{stroke:#ef4444}
.dx-ring b{position:absolute;inset:0;display:grid;place-items:center;font:850 20px/1 var(--sans);color:var(--ink);font-variant-numeric:tabular-nums}
.dx-q{display:grid;gap:14px;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.dx-q h3{margin:0;padding:22px;border-radius:24px;background:linear-gradient(160deg,#f6f3ff,#ece6ff);color:#1d1442;font:750 clamp(18px,2.6vw,22px)/1.35 var(--sans);letter-spacing:-.01em}
:root[data-theme="dark"] .dx-q h3{background:linear-gradient(160deg,#241c45,#1a1433);color:#f2eeff}
.dx-opts{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.dx-opt{display:flex;align-items:center;gap:12px;min-height:64px;padding:12px 14px;border-radius:18px;border:1.5px solid var(--line);background:var(--panel);color:var(--ink);font:650 15px/1.35 var(--sans);text-align:left;cursor:pointer;animation:dxin .4s cubic-bezier(.16,1,.3,1) both;animation-delay:calc(var(--i) * 60ms);transition:border-color .15s,transform .15s,background .15s}
.dx-opt:hover:not(:disabled){border-color:#8b6cff;transform:translateY(-2px)}
.dx-opt .k{display:grid;place-items:center;width:30px;height:30px;flex:none;border-radius:10px;background:var(--panel2,#f4f4f5);font:800 13px var(--sans)}
.dx-opt.ok{background:#22c55e;border-color:#22c55e;color:#fff}.dx-opt.ok .k{background:rgba(255,255,255,.25)}
.dx-opt.bad{background:#ef4444;border-color:#ef4444;color:#fff;animation:dxshake .4s}.dx-opt.bad .k{background:rgba(255,255,255,.25)}
.dx-opt.dim{opacity:.45}
@keyframes dxshake{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
.dx-up{justify-self:center;padding:6px 14px;border-radius:999px;background:#ef4444;color:#fff;font:800 14px var(--sans)}
.dx-big{font:900 64px/1 var(--sans);letter-spacing:-.04em}
.dx-sum{display:grid;gap:8px;width:min(420px,100%)}
.dx-sumrow{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;border-radius:16px;background:var(--panel2,#f6f6f7)}
.dx-sumrow span{font:700 14.5px var(--sans)}
.dx-revs{display:grid;gap:8px;width:100%;text-align:left}
.dx-rev{border-radius:16px;border:1px solid var(--line);background:var(--panel);padding:2px 14px}
.dx-rev summary{cursor:pointer;padding:10px 0;font:650 14.5px/1.4 var(--sans);list-style:none;display:flex;gap:10px}
.dx-rev summary::before{content:"";width:10px;height:10px;flex:none;margin-top:6px;border-radius:50%;background:#22c55e}
.dx-rev.bad summary::before{background:#ef4444}
.dx-rev p{margin:0 0 12px;color:var(--ink2);font-size:14px;line-height:1.5}
.dx-res{font:900 clamp(30px,6vw,46px)/1 var(--sans);letter-spacing:-.04em;text-align:center;position:relative;z-index:1;margin-top:12px}
.dx-loot{display:grid;justify-items:center;gap:10px;padding:22px;border-radius:26px;text-align:center;color:#3b1600;background:radial-gradient(120% 100% at 50% 0%,#fff2b8,#ffd23f 55%,#ff9f1c);box-shadow:0 24px 40px -26px rgba(255,140,0,.9);animation:dxin .6s cubic-bezier(.16,1,.3,1) both}
.dx-loot img{width:120px;height:120px;object-fit:contain;filter:drop-shadow(0 10px 14px rgba(120,60,0,.35));animation:dxwin 1.4s ease-in-out infinite alternate}
.dx-loot b{font:900 22px/1.1 var(--sans);letter-spacing:-.02em}
.dx-loot small{font:800 11.5px/1 var(--sans);letter-spacing:.12em;text-transform:uppercase;padding:5px 10px;border-radius:999px;background:rgba(59,22,0,.12)}
.dx-loot p{margin:0;max-width:40ch;font:600 14.5px/1.45 var(--sans)}
.dx-docs{display:grid;gap:8px;max-height:46vh;overflow:auto}
.dx-doc{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:16px;border:1.5px solid var(--line);background:var(--panel);color:var(--ink);font:650 15px/1.3 var(--sans);text-align:left;cursor:pointer}
.dx-doc:hover{border-color:#8b6cff}
.dx-doc i{display:grid;place-items:center;width:38px;height:38px;flex:none;border-radius:12px;background:#ece6ff;color:#5b3fc4}
.dx-doc i .ico{width:20px;height:20px}
.dx-load{display:grid;justify-items:center;gap:12px;padding:40px 10px;text-align:center;color:var(--ink2);font-weight:650}
.dx-spin{width:34px;height:34px;border-radius:50%;border:4px solid var(--line);border-top-color:#5b3fc4;animation:dxsp 1s linear infinite}
@keyframes dxsp{to{transform:rotate(360deg)}}
.dx-back{display:inline-flex;align-items:center;gap:6px;color:var(--mute);font:650 14px var(--sans);text-decoration:none;justify-self:center}
.dx-burst{position:absolute;left:50%;top:40%;pointer-events:none;z-index:3}
.dx-burst i{position:absolute;width:10px;height:14px;border-radius:3px;background:hsl(calc(var(--h) * 120 + 40) 95% 58%);animation:dxb 1.6s cubic-bezier(.16,1,.3,1) forwards;animation-delay:var(--d)}
@keyframes dxb{to{transform:translate(var(--x),var(--y)) rotate(var(--r));opacity:0}}
.dx-turn{position:relative;overflow:hidden;contain:layout paint style;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:20px 28px;padding:28px 32px;border-radius:30px;background:var(--panel);border:1px solid var(--line);color:var(--ink);box-shadow:0 24px 50px -38px rgba(40,20,120,.55)}
.dx-turn::before{content:"";position:absolute;right:-90px;bottom:-110px;width:330px;height:330px;border-radius:50%;background:var(--tc,#8b6cff);opacity:.13;pointer-events:none}
.dx-turn::after{content:"";position:absolute;right:120px;top:-60px;width:140px;height:140px;border-radius:50%;background:var(--tc,#8b6cff);opacity:.06;pointer-events:none}
.dx-tl{position:relative;z-index:1;display:grid;gap:12px;justify-items:start;min-width:0}
.dx-eye{font:600 11.5px/1 var(--mono,ui-monospace,monospace);letter-spacing:.16em;text-transform:uppercase;color:var(--tc,#5b3fc4)}
.dx-turn h2{margin:0;font:850 clamp(28px,3.6vw,42px)/1.02 var(--sans);letter-spacing:-.045em;text-wrap:balance;color:var(--ink)}
.dx-turn h2 em{font-style:normal;color:var(--tc,#5b3fc4)}
.dx-quip{margin:0;max-width:46ch;font:550 15.5px/1.5 var(--sans);color:var(--ink2)}
.dx-quip::before{content:"Max: ";font-weight:800;color:var(--ink)}
.dx-tf{position:relative;z-index:1;width:clamp(120px,15vw,170px);aspect-ratio:1;}
.dx-hero{display:inline-flex;align-items:center;justify-content:center;gap:12px;height:62px;padding:0 30px 0 10px;border:0;border-radius:999px;cursor:pointer;color:#2b1a00;background:linear-gradient(110deg,#f7c948,#f59e0b);font:850 18px/1 var(--sans);letter-spacing:-.01em;box-shadow:0 18px 30px -16px rgba(245,158,11,.85),inset 0 -3px 0 rgba(0,0,0,.1);transition:transform .15s,filter .15s;text-decoration:none}
.dx-hero:hover{transform:translateY(-2px) scale(1.01);filter:brightness(1.04)}
.dx-hero:disabled{opacity:.6;cursor:wait;transform:none}
.dx-hero i{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.55)}
.dx-hero i .ico{width:22px;height:22px}
.dx-hero > .ico{width:20px;height:20px}
.dx-hero.purple{color:#fff;background:linear-gradient(110deg,#8b6cff,#5b3fc4);box-shadow:0 18px 30px -16px rgba(91,63,196,.85),inset 0 -3px 0 rgba(0,0,0,.12)}
.dx-hero.purple i{background:rgba(255,255,255,.2)}
.dx-tbtns{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.dx-turn .dx-fine{text-align:left}
.dx-sc2{position:relative;overflow:hidden;border-radius:30px;background:var(--panel);border:1px solid var(--line);color:var(--ink);box-shadow:0 24px 50px -38px rgba(40,20,120,.55)}
.dx-sban{position:relative;overflow:hidden;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:18px;padding:26px 30px;color:#fff;background:linear-gradient(135deg,var(--c),color-mix(in srgb,var(--c) 62%,#140a3a))}
.dx-sban::after{content:"";position:absolute;right:-70px;top:-90px;width:260px;height:260px;border-radius:50%;background:rgba(255,255,255,.14)}
.dx-sban .dx-eye{color:rgba(255,255,255,.85)}
.dx-sbig{display:flex;align-items:baseline;gap:6px;margin-top:6px;font:900 clamp(56px,8vw,84px)/.9 var(--sans);letter-spacing:-.05em}
.dx-sbig span{font-size:.45em;opacity:.7;letter-spacing:-.02em}
.dx-sban .dx-dots{margin-top:12px;gap:8px}
.dx-sban .dx-dot{width:28px;height:28px;border:3px solid rgba(255,255,255,.85)}
.dx-sban .dx-quip{color:rgba(255,255,255,.92);margin-top:12px}
.dx-sban .dx-quip::before{color:#fff}
.dx-sban .dx-tf{width:clamp(110px,14vw,150px)}
.dx-sbody{display:grid;gap:18px;padding:24px 30px 30px}
.dx-vsrow{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.dx-vsbox{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px;border-radius:18px;background:var(--panel2,#f6f5fa);border:1px solid var(--line)}
.dx-vsbox b{font:800 15px/1.2 var(--sans);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dx-vsbox small{display:block;color:var(--mute);font:600 12px/1.3 var(--sans)}
.dx-rvs{display:grid;gap:10px}
.dx-rvh{margin:4px 0 0;font:600 11.5px/1 var(--mono,ui-monospace,monospace);letter-spacing:.16em;text-transform:uppercase;color:var(--mute)}
.dx-rv{display:grid;grid-template-columns:auto 1fr;gap:4px 14px;padding:16px 18px;border-radius:20px;background:var(--panel);border:1.5px solid var(--line)}
.dx-rv > i{grid-row:span 3;display:grid;place-items:center;width:40px;height:40px;border-radius:13px;color:#fff;background:linear-gradient(135deg,#4ade80,#16a34a)}
.dx-rv.bad > i{background:linear-gradient(135deg,#fb7185,#dc2626)}
.dx-rv > i .ico{width:20px;height:20px}
.dx-rv > b{font:750 15.5px/1.4 var(--sans)}
.dx-rv .ok{font:650 14px/1.45 var(--sans);color:#15803d}
.dx-rv .no{font:600 14px/1.45 var(--sans);color:#b91c1c}
.dx-rv .no s{opacity:.85}
.dx-rv p{margin:2px 0 0;font:500 13.5px/1.5 var(--sans);color:var(--ink2)}
.dx-sfoot{display:flex;justify-content:center;padding-top:4px}
.dx-sh{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;width:100%}
.dx-st{position:relative;overflow:hidden;display:grid;justify-items:start;align-content:start;gap:12px;padding:16px 16px 18px;border-radius:22px;border:1.5px solid color-mix(in srgb,var(--c) 20%,var(--line));background:var(--panel);color:var(--ink);text-align:left;font:inherit;cursor:pointer;text-decoration:none;box-shadow:0 14px 26px -24px var(--c);transition:transform .16s,border-color .16s,box-shadow .16s}
.dx-st::after{content:"";position:absolute;right:-46px;bottom:-56px;width:128px;height:128px;border-radius:50%;background:var(--c);opacity:.13;transition:transform .3s}
.dx-st:hover{transform:translateY(-3px);border-color:var(--c);box-shadow:0 20px 32px -20px var(--c)}
.dx-st:hover::after{transform:scale(1.15)}
.dx-st > i{position:relative;z-index:1;display:grid;place-items:center;width:46px;height:46px;border-radius:15px;color:#fff;background:linear-gradient(135deg,var(--c2),var(--c));box-shadow:0 10px 18px -10px var(--c)}
.dx-st > i .ico{width:22px;height:22px}
.dx-stt{position:relative;z-index:1;display:grid;gap:3px}
.dx-stt b{font:800 16px/1.15 var(--sans);letter-spacing:-.01em}
.dx-stt small{font:550 12.5px/1.35 var(--sans);color:var(--mute)}
.dx-st.done{border-color:#22c55e;--c:#16a34a;--c2:#4ade80}
.dx-url{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:8px 14px;border-radius:999px;background:var(--panel2,#f4f2fa);border:1px dashed var(--line);font:550 12.5px/1.2 var(--mono,ui-monospace,monospace);color:var(--mute)}
.dx-turn .dx-share{width:min(600px,100%);justify-items:start}
.dx-acts{display:grid;gap:16px}
.dx-fine{color:var(--mute);font-size:13px;text-align:center}
.dx-arena .dx-fine{color:rgba(255,255,255,.75)}
.dx-of{display:grid;gap:12px;scroll-margin-top:80px}
.dx-oh{display:flex;align-items:flex-end;justify-content:space-between;gap:12px 18px;flex-wrap:wrap}
.dx-oh p{margin:4px 2px 0;max-width:60ch;color:var(--mute);font-size:14px;line-height:1.45}
.dx-oz{flex:none;padding:7px 12px;border-radius:999px;background:var(--panel);border:1px solid var(--line);font:750 12.5px/1 var(--sans);color:var(--ink2);font-variant-numeric:tabular-nums}
.dx-oz.voll{background:#fff1e6;border-color:#fdba74;color:#c2410c}
.dx-ofull{margin:0;padding:12px 16px;border-radius:16px;background:#fff7ed;border:1px solid #fed7aa;color:#9a3412;font:600 14px/1.45 var(--sans)}
.dx-ocs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.dx-oc{position:relative;display:grid;grid-template-rows:auto 1fr auto;gap:12px;padding:12px 12px 16px;border-radius:26px;background:var(--panel);border:1px solid var(--line);color:var(--ink);box-shadow:0 22px 40px -36px rgba(40,20,120,.6);transition:transform .18s,box-shadow .18s,border-color .18s}
.dx-oc:not(.an):hover{transform:translateY(-3px);border-color:#b7a6ff;box-shadow:0 26px 44px -30px rgba(91,63,196,.55)}
.dx-oc.an{opacity:.78}
.dx-och{position:relative;display:grid;place-items:center;padding:16px 0 4px;border-radius:20px;background:radial-gradient(110% 100% at 50% 0%,#8b6cff 0%,#5636d6 55%,#2b1878 100%);overflow:hidden}
.dx-ocf{width:116px;aspect-ratio:1}
.dx-ocf.fz-marie{margin-bottom:8px}
.dx-live{position:absolute;left:10px;top:10px;display:inline-flex;align-items:center;gap:7px;padding:6px 11px 6px 9px;border-radius:999px;background:rgba(255,255,255,.95);color:#15803d;font:800 12px/1 var(--sans);letter-spacing:.02em}
.dx-live i{position:relative;width:9px;height:9px;border-radius:50%;background:#22c55e}
.dx-live i::after{content:"";position:absolute;inset:-4px;border-radius:50%;border:2px solid #22c55e;animation:dxlive 1.8s ease-out infinite}
@keyframes dxlive{0%{transform:scale(.5);opacity:1}100%{transform:scale(1.7);opacity:0}}
.dx-live.an{color:#475569}.dx-live.an i{background:#94a3b8}.dx-live.an i::after{display:none}
.dx-oct{display:grid;gap:3px;padding:0 6px;min-width:0}
.dx-oct b{font:850 17px/1.2 var(--sans);letter-spacing:-.015em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dx-oct small{font:600 13px/1.35 var(--sans);color:var(--mute)}
.dx-ocm{margin-top:6px;justify-self:start;padding:4px 9px;border-radius:999px;background:var(--panel2,#f4f2fa);font:700 11.5px/1.2 var(--sans);color:var(--ink2)}
.dx-ob{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:48px;margin:0 4px;border:0;border-radius:999px;cursor:pointer;color:#2b1a00;background:linear-gradient(110deg,#f7c948,#f59e0b);font:850 16px/1 var(--sans);box-shadow:0 14px 24px -14px rgba(245,158,11,.85),inset 0 -3px 0 rgba(0,0,0,.1);transition:transform .15s,filter .15s;text-decoration:none}
.dx-ob:hover:not(:disabled){transform:translateY(-2px);filter:brightness(1.04)}
.dx-ob .ico{width:18px;height:18px}
.dx-ob:disabled{cursor:not-allowed;filter:grayscale(.8);opacity:.55}
.dx-ob.busy{opacity:.7}
.dx-ob.done{background:var(--panel2,#f4f2fa);color:var(--ink);box-shadow:none;border:1px solid var(--line);font-size:14.5px}
.dx-warn{display:grid;justify-items:center;gap:12px;padding:10px 6px 4px;text-align:center}
.dx-warn .dx-wi{display:grid;place-items:center;width:64px;height:64px;border-radius:20px;color:#fff;background:linear-gradient(135deg,#fb923c,#dc2626);box-shadow:0 16px 28px -14px rgba(220,38,38,.8)}
.dx-warn .dx-wi .ico{width:30px;height:30px}
.dx-warn .dx-wn{display:flex;gap:6px}
.dx-warn .dx-wn i{width:30px;height:8px;border-radius:999px;background:var(--line)}
.dx-warn .dx-wn i.on{background:#dc2626}
.dx-warn small{font:800 12px/1 var(--sans);letter-spacing:.12em;text-transform:uppercase;color:#dc2626}
.dx-q .dx-warn h3{margin:0;padding:0;background:none;color:var(--ink);font:850 24px/1.15 var(--sans);letter-spacing:-.02em}
:root[data-theme="dark"] .dx-q .dx-warn h3{background:none}
.dx-warn p{margin:0;max-width:46ch;color:var(--ink2);line-height:1.5}
.dx-gate{display:grid;gap:10px;justify-items:start;padding:16px 18px;border-radius:20px;background:linear-gradient(135deg,#f5f3ff,#ede9fe);border:1px solid #ddd6fe;color:#2e1f7a}
.dx-gate b{font:800 16px/1.3 var(--sans)}
.dx-gate p{margin:0;font-size:14px;line-height:1.45;color:#4c3d99}
.dx-push:empty{display:none}
.dx-pbtn{display:inline-flex;align-items:center;gap:9px;height:44px;padding:0 18px 0 14px;border-radius:999px;border:1.5px solid #c4b5fd;background:#f5f3ff;color:#4c2fc4;font:750 14.5px/1 var(--sans);cursor:pointer;transition:background .15s,border-color .15s}
.dx-pbtn:hover:not(:disabled){background:#ede9fe;border-color:#8b6cff}
.dx-pbtn .ico,.dx-pon .ico{width:18px;height:18px}
.dx-pon{display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border-radius:999px;background:#dcfce7;color:#15803d;font:700 13.5px/1.3 var(--sans)}
.dx-pt2{display:flex;align-items:flex-start;gap:10px;font:600 13.5px/1.4 var(--sans);color:var(--ink2);cursor:pointer;text-align:left}
.dx-pt2 input{width:20px;height:20px;margin:0;flex:none;accent-color:#16a34a}
@media (max-width:860px){.dx-ocs{grid-template-columns:1fr}.dx-oc{grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto auto;align-items:center;gap:10px 14px;padding:10px}.dx-och{grid-row:span 2;width:96px;padding:12px 0 0;border-radius:18px}.dx-ocf{width:84px}.dx-live{left:50%;top:auto;bottom:6px;transform:translateX(-50%);padding:4px 8px 4px 7px;font-size:10.5px}.dx-live i{width:7px;height:7px}.dx-oct{padding:0}.dx-ocm{display:none}.dx-ob{margin:0;height:44px;font-size:15px}}
@media (max-width:720px){
  .dx-turn{grid-template-columns:1fr;padding:22px 20px;gap:14px}
  .dx-turn .dx-tf{position:absolute;right:12px;top:14px;width:78px}
  .dx-turn .dx-tl{padding-right:0}
  .dx-turn .dx-eye{padding-right:84px;line-height:1.4;letter-spacing:.1em}
  .dx-rd{white-space:nowrap;font-size:10.5px;padding:5px 9px}
  .dx-turn h2{font-size:27px;padding-right:84px}
  .dx-hero{width:100%;height:58px;font-size:17px}
  .dx-tbtns{width:100%}
  .dx-sban{padding:20px;grid-template-columns:1fr auto}
  .dx-sban .dx-tf{width:84px}
  .dx-sbody{padding:18px 16px 22px}
  .dx-vsrow{grid-template-columns:1fr}
  .dx-modes{grid-template-columns:1fr}
  .dx-starts{grid-template-columns:1fr 1fr;gap:10px}
  .dx-start{grid-template-columns:1fr;justify-items:start;align-content:start;padding:14px;gap:8px}
  .dx-start .dx-mi{grid-row:auto;width:40px;height:40px;border-radius:13px}
  .dx-start .dx-mi .ico{width:20px;height:20px}
  .dx-start > b{font-size:16px}
  .dx-start > p{display:none}
  .dx-start .dx-chips{margin-top:0}
  .dx-start .dx-chips span:not(:first-child){display:none}
  .dx-start .dx-cta{width:100%;height:42px;margin-top:2px;font-size:14px}
  .dx-arena.lobby .dx-face{width:92px}
  .dx-arena.lobby .dx-mid{padding-bottom:34px}
  .dx-arena.lobby .dx-head{gap:6px}
  .dx-arena.lobby .dx-head h1{font-size:23px}
  .dx-steps{grid-template-columns:1fr 1fr;gap:8px}
  .dx-step{padding:12px;font-size:12.5px}
  .dx-r{grid-template-columns:auto minmax(0,1fr) auto;gap:6px;padding:8px}
  .dx-r .dx-rl{justify-self:center;max-width:100%;padding:5px 9px;font-size:12px}
  .dx-dots{gap:4px}
  .dx-dot{width:16px;height:16px}
  .dx-topics{grid-template-columns:1fr}
  .dx-topic{grid-template-columns:auto 1fr;justify-items:start;align-items:center;text-align:left;padding:16px}
  .dx-topic b{text-align:left}
  .dx-opts{grid-template-columns:1fr}
  .dx-arena{padding:20px 12px 18px;border-radius:24px}
  .dx-mid{padding-bottom:48px}
  .dx-vs{width:48px;height:48px;font-size:18px}
  .dx-li{grid-template-columns:auto 1fr auto}
  .dx-li .dx-sc{display:none}
}
@media (prefers-reduced-motion:reduce){.dx *{animation:none!important;transition:none!important}}
`;
let cssOn = false;
const css = () => { if (cssOn) return; cssOn = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); };

// ---------- kleine Bausteine ----------
const btnBusy = (b, on) => { b.disabled = on; };
function nameField(onEnter) {
  const inp = h('input', { type: 'text', maxlength: '20', autocomplete: 'nickname', placeholder: L('Dein Name', 'Your name'), value: myName() });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') onEnter(); });
  return inp;
}
function shareBox(code, v) {
  const myN = myName() || L('Ich', 'I');
  const url = link(code);
  const text = v && v.m === 'eigen'
    ? L(`${myN} fordert dich zum BWL-Duell heraus – Fragen aus „${v.titel || 'unserem Stoff'}“. Wer weiß mehr?`, `${myN} challenges you to a business duel – questions from “${v.titel || 'our material'}”. Who knows more?`)
    : L(`${myN} fordert dich zum BWL-Duell heraus. 6 Runden, wer weiß mehr?`, `${myN} challenges you to a business duel. 6 rounds – who knows more?`);
  const urlEl = h('span', { class: 'dx-url' }, url.replace(/^https?:\/\/(www\.)?/, ''));
  const COPY = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="8.5" y="8.5" width="11" height="11" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 8.5V6a2 2 0 0 0-2-2H6.5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const tile = (tag, c, c2, icon, title, sub, attrs) => { const b = h('b', {}, title); const el = h(tag, { class: 'dx-st', style: { '--c': c, '--c2': c2 }, ...attrs }, h('i', { html: icon }), h('span', { class: 'dx-stt' }, b, h('small', {}, sub))); el._b = b; return el; };
  const cpy = tile('button', '#334155', '#64748b', COPY, L('Link kopieren', 'Copy link'), L('für Gruppenchat & Co.', 'for group chats & more'), { type: 'button', onclick: () => copy() });
  let rt = 0;
  async function copy() {
    let ok = true; try { await navigator.clipboard.writeText(text + ' ' + url); } catch (e) { ok = false; }
    if (!ok) { try { const r = document.createRange(); r.selectNodeContents(urlEl); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); ok = document.execCommand('copy'); } catch (e) {} }
    if (!ok) { prompt(L('Link kopieren:', 'Copy link:'), url); return; }
    haptic('ok'); track('Duell', 'Link kopiert'); cpy.classList.add('done'); cpy._b.textContent = L('Kopiert', 'Copied');
    toast(L('Link kopiert – ab in die Lerngruppe damit.', 'Link copied – drop it in your study group.'));
    clearTimeout(rt); rt = setTimeout(() => { cpy.classList.remove('done'); cpy._b.textContent = L('Link kopieren', 'Copy link'); }, 2200);
  }
  const sys = async () => { try { await navigator.share({ title: 'BWL-Duell', text, url }); track('Duell', 'Geteilt'); } catch (e) {} };
  return h('div', { class: 'dx-share' },
    h('div', { class: 'dx-sh' },
      tile('a', '#16a34a', '#4ade80', ico('chat'), 'WhatsApp', L('an Freunde oder die Gruppe', 'to friends or the group'), { href: 'https://wa.me/?text=' + encodeURIComponent(text + ' ' + url), target: '_blank', rel: 'noopener', onclick: () => track('Duell', 'WhatsApp') }),
      navigator.share ? tile('button', '#5b3fc4', '#8b6cff', ico('send'), L('Senden', 'Send'), L('AirDrop, iMessage, Mail …', 'AirDrop, iMessage, mail …'), { type: 'button', onclick: sys }) : null,
      cpy),
    urlEl);
}
function sayRow(fig, text) {
  const el = h('div', { class: 'dx-sf' });
  const row = h('div', { class: 'dx-say' }, el, h('p', {}, text));
  const fc = figFace(el, fig, {});
  return { el: row, fc };
}
function arena({ left, right, mid, head, prize, cls = '' }) {
  return h('section', { class: 'dx-arena' + (cls ? ' ' + cls : '') }, h('div', { class: 'dx-row' }, left, mid || h('div', { class: 'dx-mid' }, h('div', { class: 'dx-vs' }, 'VS')), right), head || null, prize || null);
}
function prizeTeaser() {
  return h('div', { class: 'dx-prize' }, h('i', {}, ...['krone', 'heiligenschein', 'wikinger'].map(id => h('img', { src: wdSrc(id, 'head'), alt: '', decoding: 'async' }))), h('span', {}, L('Wer gewinnt, bekommt ein legendäres Accessoire für seine Figur', 'The winner gets a legendary item for their character')));
}
async function needAccount(title, sub) {
  if (getAccount()) return true;
  try { const m = await import('./account.js'); await m.openAuth({ registerTitle: title, loginTitle: title, registerSub: sub, sub, why: 'Duell', strong: true }); } catch (e) {}
  return !!getAccount();
}

// ---------- Einstieg ----------
export function renderDuell(root, { code = '' } = {}) {
  css();
  const wrap = h('div', { class: 'dx view-in' }); root.replaceChildren(wrap);
  const ctx = { wrap, timers: new Set(), alive: true };
  const cleanup = () => { ctx.alive = false; ctx.timers.forEach(t => clearInterval(t)); ctx.timers.clear(); };
  code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  if (code) openDuel(ctx, code); else lobby(ctx);
  return cleanup;
}

// ---------- Lobby ----------
async function lobby(ctx) {
  const { wrap } = ctx;
  const fig = await myFigNow();
  if (!ctx.alive) return;
  const err = h('p', { class: 'dx-err' });
  const inp = myName() ? null : nameField(() => {});
  const eigenUsed = () => !pro() && (ls.get(EIGEN, '') === dkey());
  async function start(mode, btn) {
    err.textContent = '';
    // Klassik geht ohne Konto (Runde 1 vorlegen, danach anmelden); Mein Stoff braucht die KI → Konto
    if (mode === 'eigen' && !await needAccount(L('Mein-Stoff-Duell starten – kostenlos', 'Start a my-material duel – free'), L('Mit Google in zwei Klicks. Dann baut Max das Quiz aus deinem Skript.', 'Two clicks with Google. Then Max builds the quiz from your slides.'))) return;
    const name = (inp && inp.value.trim()) || myName();
    if (!name) { err.textContent = L('Erst einen Namen – dein Gegner will wissen, wen er gleich schlägt.', 'Name first – your opponent wants to know who they’re about to beat.'); inp && inp.focus(); return; }
    ls.set(NAME, name);
    if (mode === 'eigen') return stoff(ctx, name);
    btnBusy(btn, true);
    try { const v = await call('neu', { name }); remember(v.code, { tok: v.tok, me: name, m: 'bwl' }); track('Duell', 'Gestartet'); location.hash = '#/app/duell/' + v.code; }
    catch (e) { err.textContent = e.message; btnBusy(btn, false); }
  }
  const me = stage(fig, myName() || L('Du', 'You'), { me: true, follow: true });
  const opp = stage(null, L('Dein Gegner', 'Your opponent'), {});
  const sb = (k, c, c2, icon, title, text, chips, cta) => { const b = h('button', { class: 'dx-start', type: 'button', style: { '--c': c, '--c2': c2 }, onclick: () => start(k, b) }, h('span', { class: 'dx-mi', html: ico(icon) }), h('b', {}, title), h('p', {}, text), h('span', { class: 'dx-chips' }, chips.map(([t, hot]) => h('span', { class: hot ? 'hot' : '' }, t))), h('span', { class: 'dx-cta' }, cta, h('span', { html: ico('right') }))); return b; };
  const list = h('div', { class: 'dx-list' });
  const offen = h('section', { class: 'dx-of', id: 'offen' });
  wrap.replaceChildren(
    arena({ left: me.el, right: opp.el,
      head: h('div', { class: 'dx-head' }, h('span', { class: 'dx-eb' }, h('span', { html: ico('spark') }), L('BWL-Duell · 1 gegen 1', 'Business duel · 1 vs 1')), h('h1', {}, L('Fordere deine Kommilitonen heraus', 'Challenge your classmates')),
        inp ? h('div', { class: 'dx-name-in' }, inp) : null,
        h('div', { class: 'dx-starts' },
          sb('bwl', '#5b3fc4', '#8b6cff', 'trophy', L('Klassik-Duell', 'Classic duel'), L('Fertige Klausurfragen aus 8 BWL-Fächern. Abwechselnd wählt ihr das Thema.', 'Ready-made exam questions from 8 business subjects. You take turns picking the topic.'), [[L('6 Runden', '6 rounds'), true], [L('18 Fragen', '18 questions')], [L('8 Fächer', '8 subjects')]], L('Duell starten', 'Start duel')),
          sb('eigen', '#e8772e', '#ffb37a', 'file', L('Mein-Stoff-Duell', 'My-material duel'), L('Max baut die Fragen aus deinem Skript. Perfekt für die Lerngruppe vor der Klausur.', 'Max builds the questions from your slides. Perfect for your study group before the exam.'), [[L('4 Runden', '4 rounds'), true], [pro() ? L('Unbegrenzt mit Ticket', 'Unlimited with ticket') : eigenUsed() ? L('Heute schon genutzt', 'Used today') : L('1× pro Tag gratis', '1× per day free')]], L('Skript wählen', 'Pick slides'))),
        err),
      prize: prizeTeaser(), cls: 'lobby' }),
    offen,
    h('div', { class: 'dx-steps' }, [
      [L('Vorlegen', 'Go first'), L('Thema wählen, drei Fragen spielen.', 'Pick a topic, play three questions.')],
      [L('Link schicken', 'Send the link'), L('Per WhatsApp, AirDrop oder kopiert.', 'Via WhatsApp, AirDrop or copied.')],
      [L('Abwechselnd', 'Take turns'), L('Gegner spielt nach und legt vor.', 'Your opponent replays and goes next.')],
      [L('Sieger kassiert', 'Winner takes it'), L('Legendäres Accessoire für die Figur.', 'A legendary item for the character.')]
    ].map(([t, s], i) => h('div', { class: 'dx-step' }, h('b', {}, h('span', {}, String(i + 1)), t), s))),
    list);
  // Von der Werbekarte (Heute / Lernen) direkt gestartet
  { let st = ''; try { st = sessionStorage.getItem('tutor.duellStart') || ''; sessionStorage.removeItem('tutor.duellStart'); } catch (e) {} if (st) { const b = wrap.querySelectorAll('.dx-start')[st === 'eigen' ? 1 : 0]; if (b) setTimeout(() => b.click(), 60); } }
  await mergeFromAccount();
  if (!ctx.alive) return;
  offeneKarten(ctx, offen, () => { const n = (inp && inp.value.trim()) || myName(); if (!n) { err.textContent = L('Erst einen Namen – dein Gegner will wissen, gegen wen er spielt.', 'Name first – your opponent wants to know who they’re playing.'); inp && inp.focus(); inp && inp.scrollIntoView({ block: 'center', behavior: 'smooth' }); return ''; } ls.set(NAME, n); return n; });
  if (location.hash.endsWith('#offen') || (() => { try { const o = sessionStorage.getItem('tutor.duellOffenZiel'); sessionStorage.removeItem('tutor.duellOffenZiel'); return o; } catch (e) { return ''; } })()) setTimeout(() => offen.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
  const mine = Object.entries(store()).filter(([, x]) => x.tok).slice(0, 12);
  if (!mine.length || !ctx.alive) return;
  list.append(h('h2', { class: 'dx-h2' }, L('Deine Duelle', 'Your duels')));
  mine.forEach(([c, x]) => {
    const mini = h('div', { class: 'dx-mini' }), st = h('span', { class: 'dx-pill' }, '…'), sc = h('b', { class: 'dx-sc' }), sub = h('small', {}, x.m === 'eigen' ? L('Mein-Stoff-Duell', 'My-material duel') : L('Klassik-Duell', 'Classic duel'));
    const nm = h('b', {}, x.gegen ? L('gegen ', 'vs ') + x.gegen : L('Wartet auf Gegner', 'Waiting for opponent'));
    list.append(h('a', { class: 'dx-li', href: '#/app/duell/' + c }, mini, h('span', { class: 'dx-li-t' }, nm, sub), st, sc));
    call('sehen', { code: c, tok: x.tok }).then(v => {
      const o = v.spieler[1 - v.ich]; if (o) { remember(c, { gegen: o.n }); nm.textContent = L('gegen ', 'vs ') + o.n; figFace(mini.appendChild(h('div')), o.f || { p: 'max' }); }
      const w = v.dran.was, my = v.stand[v.ich], his = v.stand[1 - v.ich];
      const erg = ergebnis(v);
      remember(c, { dran: !v.fertig && (w === 'spielen' || w === 'waehlen') ? 1 : 0, fertig: v.fertig ? 1 : 0, erg, st: [my, his], of: (o && o.f) || null });
      if (v.fertig) { st.textContent = erg === 's' ? L('Gewonnen', 'Won') : erg === 'n' ? (v.dq === v.ich ? L('Disqualifiziert', 'Disqualified') : L('Verloren', 'Lost')) : L('Unentschieden', 'Draw'); st.className = 'dx-pill ' + (erg === 's' ? 'win' : erg === 'n' ? 'lost' : ''); }
      else { st.textContent = w === 'spielen' || w === 'waehlen' ? L('Du bist dran', 'Your turn') : L('Gegner ist dran', 'Their turn'); st.classList.toggle('hot', w === 'spielen' || w === 'waehlen'); }
      if (my != null) sc.textContent = `${my} : ${his}`;
    }).catch(() => { st.textContent = L('Nicht verfügbar', 'Unavailable'); });
  });
}

// ---------- Offene Herausforderungen: jeden Tag drei zur Auswahl (echte Spieler zuerst, dann Max' Crew) ----------
async function offeneKarten(ctx, box, nameHolen) {
  const zeichnen = t => {
    if (!ctx.alive) return;
    const lauf = laufendOffen(), voll = lauf >= MAX_PARALLEL;
    const karten = t.list.map((x, k) => {
      const crew = x.t === 'c' ? CREW[x.id] : null;
      const fEl = h('div', { class: 'dx-ocf' });
      const sub = crew ? crew.r : L('Klassik-Duell · Runde 1 vorgelegt', 'Classic duel · round 1 played');
      const btn = x.an
        ? h('a', { class: 'dx-ob done', href: '#/app/duell/' + x.an }, h('span', { html: ico('check') }), L('Angenommen · zum Duell', 'Accepted · open duel'))
        : h('button', { class: 'dx-ob', type: 'button', disabled: voll, onclick: async e => {
            const b = e.currentTarget; const name = nameHolen(); if (!name) return;
            b.disabled = true; b.classList.add('busy');
            try { const r = await annehmen(k, name); track('Duell', 'Offen angenommen ' + (crew ? 'Crew' : 'Spieler')); history.replaceState(null, '', '#/app/duell/' + r.code); play(ctx, r.v, r.v.dran.r != null ? r.v.dran.r : 0); }
            catch (er) { toast(er.message); if (er.code === 'ersetzt') zeichnen(await heute()); else { b.disabled = false; b.classList.remove('busy'); } }
          } }, L('Annehmen', 'Accept'), h('span', { html: ico('right') }));
      const el = h('article', { class: 'dx-oc' + (x.an ? ' an' : '') },
        h('div', { class: 'dx-och' }, fEl, h('span', { class: 'dx-live' + (x.an ? ' an' : '') }, h('i'), x.an ? L('Angenommen', 'Accepted') : L('Offen', 'Open'))),
        h('div', { class: 'dx-oct' }, h('b', {}, x.n), h('small', {}, sub),
          h('span', { class: 'dx-ocm' }, L('6 Runden · fordert dich heraus', '6 rounds · challenges you'))),
        btn);
      figFace(fEl, x.f || { p: 'max' }, {}).set(x.an ? 'happy' : 'smug');
      return el;
    });
    box.replaceChildren(
      h('div', { class: 'dx-oh' },
        h('div', {}, h('h2', { class: 'dx-h2' }, L('Offene Herausforderungen', 'Open challenges')),
          h('p', {}, L(`Jeden Tag drei zur Auswahl. Höchstens ${MAX_PARALLEL} gleichzeitig – oben startest du dein eigenes Duell für Freunde.`, `Three to pick from every day. Up to ${MAX_PARALLEL} at once – start your own duel for friends above.`))),
        h('span', { class: 'dx-oz' + (voll ? ' voll' : '') }, L(`${lauf} / ${MAX_PARALLEL} laufend`, `${lauf} / ${MAX_PARALLEL} running`))),
      voll ? h('p', { class: 'dx-ofull' }, L(`Du spielst schon ${MAX_PARALLEL} Duelle aus offenen Herausforderungen. Beende eins, dann geht die nächste.`, `You’re already playing ${MAX_PARALLEL} duels from open challenges. Finish one to take the next.`)) : null,
      h('div', { class: 'dx-ocs' }, karten));
  };
  box.replaceChildren(h('div', { class: 'dx-load' }, h('span', { class: 'dx-spin' }), L('Herausforderungen werden geladen …', 'Loading challenges …')));
  zeichnen(await heute());
}

// ---------- Mein Stoff: Skript wählen, Max baut 12 Fragen ----------
async function stoff(ctx, name) {
  const { wrap } = ctx;
  if (!pro() && ls.get(EIGEN, '') === dkey()) {
    const box = h('section', { class: 'dx-card' }, h('div', { class: 'dx-act' },
      h('h2', { class: 'dx-h2' }, L('Heute schon ein Mein-Stoff-Duell gestartet', 'Already started a my-material duel today')),
      h('p', {}, L('Kostenlos geht ein Duell aus eigenem Stoff pro Tag. Mit dem Semesterticket so viele du willst – oder jetzt ein Klassik-Duell.', 'Free gets one duel from your own material per day. With the semester ticket as many as you like – or play a classic duel now.')),
      h('a', { class: 'dx-go', href: '#/app/duell', onclick: () => setTimeout(() => lobby(ctx), 0) }, L('Zurück zur Auswahl', 'Back to the choice'))));
    wrap.replaceChildren(box); return;
  }
  let S = null; try { S = (await import('./state.js')).S; } catch (e) {}
  const docs = ((S && S.list) || []).filter(d => !d.sample && Array.isArray(d.pages) && d.pages.length && !d.ohneText);
  const err = h('p', { class: 'dx-err' });
  const pickDoc = d => build(d);
  wrap.replaceChildren(h('section', { class: 'dx-card' }, h('div', { class: 'dx-act' },
    h('span', { class: 'dx-mi', style: { '--c': '#e8772e', '--c2': '#ffb37a' }, html: ico('file') }),
    h('h2', { class: 'dx-h2' }, L('Aus welchem Stoff soll das Duell sein?', 'Which material should the duel use?')),
    h('p', {}, L('Max liest das Skript und baut daraus 12 Klausurfragen mit je vier Antworten – für 4 Runden.', 'Max reads the slides and builds 12 exam questions with four answers each – for 4 rounds.'))),
    docs.length ? h('div', { class: 'dx-docs' }, docs.slice(0, 30).map(d => h('button', { class: 'dx-doc', type: 'button', onclick: () => pickDoc(d) }, h('i', { html: ico('file') }), h('span', {}, d.name)))) : h('p', { class: 'dx-fine' }, L('Noch kein Skript in deiner Bibliothek.', 'No slides in your library yet.')),
    h('div', { class: 'dx-act', style: { marginTop: '14px' } }, h('label', { class: 'dx-go ghost', for: 'fileApp' }, h('span', { html: ico('upload') }), L('Neues Skript hochladen', 'Upload new slides')), h('small', { class: 'dx-fine' }, L('Nach dem Hochladen hier wieder „Mein-Stoff-Duell“ wählen.', 'After uploading, pick “my-material duel” here again.')), err,
      h('a', { class: 'dx-back', href: '#/app/duell', onclick: e => { e.preventDefault(); lobby(ctx); } }, h('span', { html: ico('left') }), L('Zurück', 'Back')))));
  async function build(doc) {
    const ld = h('div', { class: 'dx-load' }, h('span', { class: 'dx-spin' }), h('b', {}, L(`Max baut dein Duell aus „${doc.name}“ …`, `Max is building your duel from “${doc.name}” …`)), h('small', {}, L('Das dauert etwa 20 Sekunden.', 'This takes about 20 seconds.')));
    wrap.replaceChildren(h('section', { class: 'dx-card' }, ld));
    try {
      const [{ ask }, { forWhole }, { normalize }] = await Promise.all([import('./api.js'), import('./retrieve.js'), import('./quiz.js')]);
      const r = await ask('quiz', { material: forWhole(doc), docName: doc.name, opts: { count: 15, difficulty: 'mittel', types: ['mc'], focus: '' } });
      const cq = (r.data?.questions || []).map(normalize).filter(q => q && q.type === 'mc' && q.options.length >= 4 && q.correct.length === 1 && q.correct[0] < 4)
        .map(q => ({ q: String(q.q || q.question || ''), o: q.options.slice(0, 4), a: q.correct[0], e: String(q.explain || (q.why && q.why[q.correct[0]]) || '') })).filter(q => q.q);
      if (cq.length < 6) throw new Error(L('Aus diesem Skript sind zu wenige Fragen entstanden. Versuche es nochmal oder nimm ein anderes.', 'Too few questions came out of these slides. Try again or pick another.'));
      const v = await call('neu', { name, m: 'eigen', cq, titel: doc.name });
      if (!pro()) ls.set(EIGEN, dkey());
      remember(v.code, { tok: v.tok, me: name, m: 'eigen' }); track('Duell', 'Gestartet eigen');
      location.hash = '#/app/duell/' + v.code;
    } catch (e) {
      wrap.replaceChildren(h('section', { class: 'dx-card' }, h('div', { class: 'dx-act' }, h('p', { class: 'dx-err' }, e.message || L('Das hat nicht geklappt.', 'That didn’t work.')), h('button', { class: 'dx-go', type: 'button', onclick: () => stoff(ctx, name) }, L('Nochmal', 'Try again')))));
    }
  }
}

// ---------- Ein Duell öffnen ----------
async function openDuel(ctx, code) {
  const { wrap } = ctx;
  wrap.replaceChildren(h('div', { class: 'dx-load' }, h('span', { class: 'dx-spin' }), L('Duell wird geladen …', 'Loading duel …')));
  await mergeFromAccount();
  const mine = store()[code];
  let v;
  try { v = await call('sehen', { code, tok: mine && mine.tok }); }
  catch (e) { return wrap.replaceChildren(h('section', { class: 'dx-card' }, h('div', { class: 'dx-act' }, h('h2', { class: 'dx-h2' }, L('Duell nicht gefunden', 'Duel not found')), h('p', {}, e.message), h('a', { class: 'dx-go', href: '#/app/duell' }, L('Eigenes Duell starten', 'Start your own duel'))))); }
  if (!ctx.alive) return;
  if (v.ich < 0) return v.frei ? invite(ctx, v) : full(ctx);
  board(ctx, v);
}
function full(ctx) {
  ctx.wrap.replaceChildren(h('section', { class: 'dx-card' }, h('div', { class: 'dx-act' }, h('h2', { class: 'dx-h2' }, L('Hier spielen schon zwei', 'Two are already playing')), h('p', {}, L('Dieses Duell ist voll. Starte dein eigenes und fordere jemanden heraus.', 'This duel is full. Start your own and challenge someone.')), h('a', { class: 'dx-go', href: '#/app/duell' }, L('Eigenes Duell starten', 'Start your own duel')))));
}

// ---------- Herausgefordert: annehmen (Konto in zwei Klicks) ----------
async function invite(ctx, v) {
  const host = v.spieler[0] ? v.spieler[0].n : L('Jemand', 'Someone');
  const fig = await myFigNow();
  const err = h('p', { class: 'dx-err' });
  const played = v.runden.length;
  const btn = h('button', { class: 'dx-go white', type: 'button', onclick: () => go() }, L('Herausforderung annehmen', 'Accept challenge'), h('span', { html: ico('right') }));
  async function go() {
    err.textContent = '';
    if (!await needAccount(L(`${host} fordert dich heraus – kostenlos annehmen`, `${host} challenges you – accept for free`), L('Mit Google in zwei Klicks. Dann geht es direkt ins Duell – mit deinem eigenen BWL Max.', 'Two clicks with Google. Then straight into the duel – with your own BWL Max.'))) return;
    let name = myName();
    if (!name) { name = (prompt(L('Wie heißt du?', 'What’s your name?'), '') || '').trim().slice(0, 20); if (!name) return; ls.set(NAME, name); }
    btnBusy(btn, true);
    try { const r = await call('beitreten', { code: v.code, name }); remember(v.code, { tok: r.tok, me: name, gegen: host, m: r.m }); track('Duell', 'Angenommen'); if (r.dran.was === 'spielen') play(ctx, r, r.dran.r); else board(ctx, r); }
    catch (e) { err.textContent = e.message; btnBusy(btn, false); if (e.code === 'voll') full(ctx); }
  }
  const left = stage(v.spieler[0] && v.spieler[0].f || { p: 'max' }, host, { sub: L('fordert dich heraus', 'challenges you') });
  const right = stage(fig, L('Du?', 'You?'), { me: true, follow: true });
  const info = v.m === 'eigen' ? L(`${v.R} Runden mit Fragen aus „${v.titel}“`, `${v.R} rounds with questions from “${v.titel}”`) : L(`${v.R} Runden, je 3 Fragen aus 8 BWL-Fächern`, `${v.R} rounds, 3 questions each from 8 business subjects`);
  ctx.wrap.replaceChildren(arena({ left: left.el, right: right.el,
    head: h('div', { class: 'dx-head' }, h('span', { class: 'dx-eb' }, h('span', { html: ico('spark') }), 'BWL-Duell'),
      h('h1', {}, L(`${host} fordert dich heraus`, `${host} challenges you`)),
      h('p', {}, (played ? L(`${host} hat Runde 1 schon gespielt. `, `${host} already played round 1. `) : '') + info + L('. Jede Frage hat ein Zeitlimit – wer am Ende mehr richtig hat, gewinnt.', '. Every question is timed – most right answers wins.')),
      btn, err, h('small', { class: 'dx-fine' }, getAccount() ? L('Los geht’s – dein Max spielt mit.', 'Let’s go – your Max is in.') : L('Kostenlos mit Google in zwei Klicks.', 'Free with Google in two clicks.'))),
    prize: prizeTeaser() }));
  left.fc && left.fc.set('smug');
}

// Eigenes Klassik-Duell (Runde 1 vorgelegt, noch kein Gegner) auch als offene Herausforderung zeigen – Standard: an
function poolToggle(v) {
  const x = store()[v.code] || {}, name = myName() || x.me || '';
  const cb = h('input', { type: 'checkbox' }); cb.checked = x.pool == null ? true : !!x.pool;
  if (x.pool == null && name) poolAdd(v.code, name, v.m).catch(() => {});
  cb.onchange = () => { if (cb.checked) poolAdd(v.code, name, v.m).catch(() => { cb.checked = false; }); else poolDel(v.code); track('Duell', cb.checked ? 'Offen an' : 'Offen aus'); };
  return h('label', { class: 'dx-pt2' }, cb, h('span', {}, L('Auch als offene Herausforderung zeigen – dann kann jemand anderes auf BWL Max annehmen. Sichtbar sind nur dein Name und deine Figur.', 'Also show as an open challenge – then someone else on BWL Max can accept. Only your name and character are visible.')));
}
// Benachrichtigung, wenn der Gegner gespielt hat (Web-Push, duellpush.js)
function pushBtn(v, wer) {
  const slot = h('div', { class: 'dx-push' });
  import('./duellpush.js').then(P => P.pushKnopf(slot, v.code, wer)).catch(() => {});
  return slot;
}
// Aktions-Karte im Stil der Lern-App: Augenbraue, große Zeile mit Farbe, Max-Spruch, Hero-Knopf, eigene Figur
function turnCard({ eye, title, accent, quip, fig, state, color = '#5b3fc4', body = [] }) {
  const fEl = h('div', { class: 'dx-tf' });
  const el = h('section', { class: 'dx-turn', style: { '--tc': color } },
    h('div', { class: 'dx-tl' }, h('span', { class: 'dx-eye' }, eye), h('h2', {}, title, accent ? h('em', {}, accent) : null), quip ? h('p', { class: 'dx-quip' }, quip) : null, ...body), fEl);
  const fc = figFace(fEl, fig, {}); if (state) fc.set(state);
  return el;
}
function heroBtn(label, icon, onclick, cls = '') {
  return h('button', { class: 'dx-hero' + (cls ? ' ' + cls : ''), type: 'button', onclick }, h('i', { html: ico(icon) }), label, icon === 'right' ? null : h('span', { html: ico('right') }));
}

// ---------- Spielbrett ----------
async function board(ctx, v) {
  const { wrap } = ctx;
  ctx.timers.forEach(t => clearInterval(t)); ctx.timers.clear();
  const me = v.ich, op = 1 - me, P = v.spieler, opp = P[op];
  if (opp) remember(v.code, { gegen: opp.n, m: v.m });
  const myFig = (P[me] && P[me].f) || await myFigNow();
  const sMe = v.stand[me] || 0, sOp = v.stand[op] || 0, done = v.fertig;
  const erg = ergebnis(v), win = erg === 's', lost = erg === 'n', dq = v.dq != null;
  const crew = opp && opp.crew ? CREW[opp.crew] : null;
  if (opp && store()[v.code]?.pool) poolDel(v.code);   // Gegner gefunden: aus den offenen Herausforderungen nehmen
  const L1 = stage(myFig, L('Du', 'You'), { me: true, follow: true, win, dim: lost });
  const R1 = stage(opp ? (opp.f || { p: 'max' }) : null, opp ? opp.n : L('Noch offen', 'Open'), { win: lost, dim: win });
  const scA = h('b', {}, '0'), scB = h('b', {}, '0');
  const curR = v.dran.r != null ? v.dran.r : v.runden.length;
  const mid = h('div', { class: 'dx-mid' }, h('span', { class: 'dx-rd' }, done ? L('Endstand', 'Final') : L(`Runde ${Math.min(v.R, curR + 1)} von ${v.R}`, `Round ${Math.min(v.R, curR + 1)} of ${v.R}`)), h('div', { class: 'dx-score' }, scA, h('span', {}, ':'), scB), h('div', { class: 'dx-vs' }, 'VS'));
  const dots = (side, k) => {
    const x = v.runden[k]; const d = x && x[side];
    return h('span', { class: 'dx-dots' + (side === 'er' ? ' r' : '') }, [0, 1, 2].map(i => {
      let c = 'dx-dot';
      if (d && d.a) { const q = getQ(v, ((side === 'er' && d.q) || x.q)[i]); c += d.a[i] === q.a ? ' ok' : ' bad'; }
      else if (d && d.gespielt) c += ' hid';
      return h('i', { class: c, style: { '--d': (k * 3 + i) * 50 + 'ms' } });
    }));
  };
  const rows = Array.from({ length: v.R }, (_, k) => {
    const x = v.runden[k]; const F = x ? fx(x.f) : null;
    return h('div', { class: 'dx-r' + (x ? '' : ' empty') + (!done && k === curR ? ' now' : '') }, dots('ich', k),
      h('span', { class: 'dx-rl', style: F ? { '--c': F[1], '--c2': F[2] } : null }, F ? h('i', { html: ico(F[0]) }) : null, h('span', { class: 'dx-rt' }, x ? fachName(x.f, v) : L(`Runde ${k + 1}`, `Round ${k + 1}`))), dots('er', k));
  });
  const act = h('div', { class: 'dx-acts' });
  const head = done ? h('div', { class: 'dx-res' }, win ? L('Gewonnen!', 'You won!') : lost ? (dq ? L('Disqualifiziert', 'Disqualified') : L('Verloren', 'You lost')) : L('Unentschieden', 'Draw')) : null;
  wrap.replaceChildren(arena({ left: L1.el, right: R1.el, mid, head }), act,
    h('section', { class: 'dx-card' }, h('div', { class: 'dx-rounds' }, rows)),
    h('a', { class: 'dx-back', href: '#/app/duell' }, h('span', { html: ico('left') }), L('Alle Duelle', 'All duels')));
  countUp(scA, sMe); countUp(scB, sOp);
  const w = v.dran.was, R = v.R, rn = (v.dran.r != null ? v.dran.r : v.runden.length) + 1;
  remember(v.code, { m: v.m, dran: !done && (w === 'spielen' || w === 'waehlen') ? 1 : 0, fertig: done ? 1 : 0, erg, st: [sMe, sOp], of: (opp && opp.f) || null, ...(opp ? { gegen: opp.n } : {}) });
  const put = o => act.append(turnCard({ fig: myFig, ...o }));
  if (done) {
    L1.fc && L1.fc.set(win ? 'happy' : lost ? 'sad' : 'smug'); R1.fc && R1.fc.set(lost ? 'happy' : win ? 'sad' : 'smug');
    const quip = win ? pick(L(['Sieg. War klar. Ich hab ja auch mitgespielt.', `${opp.n} hat gerade gelernt, wer hier BWL kann.`, 'Gewonnen. Ich würde sagen: verdient.'], ['Win. Obviously. I was playing, after all.', `${opp.n} just learned who knows business here.`, 'Won. I’d say deserved.']))
      : lost ? pick(L([`Verloren gegen ${opp.n}. Ich tu so, als hätte ich das nicht gesehen.`, 'Niederlage. Passiert. Revanche?', 'Autsch. Ab in den Trainer, dann Revanche.'], [`Lost to ${opp.n}. I’ll pretend I didn’t see that.`, 'A loss. Happens. Rematch?', 'Ouch. Hit the trainer, then rematch.']))
        : pick(L(['Unentschieden. Langweilig. Revanche.', 'Gleichstand. Ich hasse Gleichstand.'], ['A draw. Boring. Rematch.', 'Tied. I hate ties.']));
    if (dq) put(v.dq === me
      ? { eye: L('Disqualifiziert · Verwarnung 3 von 3', 'Disqualified · warning 3 of 3'), title: L('Duell verloren – ', 'Duel lost – '), accent: L('dreimal die Seite verlassen.', 'left the page three times.'), quip: L('Regeln sind Regeln. Beim nächsten Duell bleibst du einfach dran.', 'Rules are rules. Next duel, just stay on the page.'), state: 'sad', color: '#dc2626',
        body: [h('div', { class: 'dx-tbtns' }, heroBtn(L('Neues Duell', 'New duel'), 'refresh', e => { e.currentTarget.disabled = true; rematch(v, opp && opp.n); }))] }
      : { eye: L(`${opp.n} wurde disqualifiziert`, `${opp.n} was disqualified`), title: L('Gewonnen – ', 'You won – '), accent: L('kampflos.', 'by default.'), quip: L(`${opp.n} hat dreimal die Seite verlassen. Sieg ist Sieg.`, `${opp.n} left the page three times. A win is a win.`), state: 'happy', color: '#16a34a',
        body: [h('div', { class: 'dx-tbtns' }, heroBtn(L('Neues Duell', 'New duel'), 'refresh', e => { e.currentTarget.disabled = true; rematch(v, opp && opp.n); }))] });
    else put({ eye: L(`Endstand ${sMe} : ${sOp} gegen ${opp.n}`, `Final ${sMe} : ${sOp} vs ${opp.n}`), title: win ? L('Wer traut sich ', 'Who dares the ') : lost ? L('Das schreit nach ', 'That calls for a ') : L('Gleichstand. ', 'Tied. '), accent: win ? L('an die Revanche?', 'rematch?') : lost ? L('Revanche.', 'rematch.') : L('Nochmal?', 'Again?'), quip, state: win ? 'happy' : lost ? 'sad' : 'smug', color: win ? '#16a34a' : lost ? '#dc2626' : '#5b3fc4',
      body: [h('div', { class: 'dx-tbtns' }, heroBtn(L('Revanche starten', 'Start rematch'), 'refresh', e => { e.currentTarget.disabled = true; rematch(v, opp && opp.n); }), h('a', { class: 'dx-go ghost', href: '#/app/trainer' }, L('Weiter üben', 'Practise')))] });
    if (win) { const loot = claimPrize(v.code); if (loot) act.prepend(loot); burst(wrap.querySelector('.dx-arena')); try { (await import('./util.js')).confetti({ n: 90 }); } catch (e) {} }
    track('Duell', win ? 'Gewonnen' : lost ? 'Verloren' : 'Unentschieden');
    return;
  }
  const eyeTurn = L(`Du bist dran · Runde ${rn} von ${R}`, `Your turn · round ${rn} of ${R}`);
  if (w === 'waehlen') {
    L1.fc && L1.fc.set('smug');
    if (v.m === 'eigen') {
      put({ eye: eyeTurn, title: L('Nächste Runde aus ', 'Next round from '), accent: v.titel || L('deinem Stoff', 'your material'), quip: L('Drei Fragen, jede mit Zeitlimit. Los.', 'Three questions, each one timed. Go.'), state: 'smug', color: '#e8772e',
        body: [heroBtn(L(`Runde ${rn} starten`, `Start round ${rn}`), 'file', async e => { const b = e.currentTarget; b.disabled = true; try { const nv = await call('waehlen', { code: v.code, tok: store()[v.code]?.tok, fach: 'eigen' }); play(ctx, nv, nv.dran.r); } catch (er) { toast(er.message); b.disabled = false; } })] });
    } else {
      put({ eye: eyeTurn, title: L('Wähle dein ', 'Pick your '), accent: L('Thema.', 'topic.'), quip: v.runden.length ? pick(L(['Deine Wahl. Nimm was, wo du nicht blank bist.', 'Ich hätte eine Meinung – aber du machst das schon.'], ['Your pick. Choose something you’re not clueless at.', 'I have opinions – but you’ve got this.'])) : L('Runde 1. Such dir ein Thema aus, in dem du glänzt. Dein Gegner muss es auch spielen.', 'Round 1. Pick a topic you shine at. Your opponent has to play it too.'), state: 'smug',
        body: [heroBtn(L('Thema wählen', 'Pick a topic'), 'spark', () => choose(ctx, v))] });
    }
  } else if (w === 'spielen') {
    const x = v.runden[v.dran.r], F = fx(x.f); L1.fc && L1.fc.set('idle');
    put({ eye: eyeTurn, title: L('Jetzt kommt ', 'Up next: '), accent: fachName(x.f, v) + '.', quip: x.ch === me ? L('Du hast gewählt, jetzt liefern.', 'You picked it, now deliver.') : L(`${opp ? opp.n : 'Dein Gegner'} hat das gewählt. Mal sehen, ob das Absicht war.`, `${opp ? opp.n : 'Your opponent'} picked this. Let’s see if that was on purpose.`), state: 'idle', color: F[1],
      body: [heroBtn(L(`Runde ${rn} spielen`, `Play round ${rn}`), F[0], () => play(ctx, v, v.dran.r))] });
  } else {
    L1.fc && L1.fc.set('sleep');
    const gast = !getAccount();
    // Gast: Runde 1 ist gespielt – mit Konto kann der Gegner nachspielen und das Duell bleibt gespeichert
    const gate = (titel, text) => h('div', { class: 'dx-gate' }, h('b', {}, titel), h('p', {}, text),
      heroBtn(L('Kostenlos anmelden', 'Sign up free'), 'right', async e => { const b = e.currentTarget; b.disabled = true; if (await needAccount(L('Runde gespielt – jetzt kostenlos anmelden', 'Round played – sign up free now'), L('Mit Google in zwei Klicks. Dein Duell und dein Spielstand bleiben gespeichert.', 'Two clicks with Google. Your duel and score stay saved.'))) { remember(v.code, {}); board(ctx, v); } else b.disabled = false; }, 'purple'));
    if (!opp) {
      put(gast
        ? { eye: L('Runde 1 vorgelegt', 'Round 1 done'), title: L('Runde gespielt – ', 'Round played – '), accent: L('jetzt anmelden.', 'now sign up.'), quip: L('Starke Vorlage. Jetzt fehlt nur noch ein Gegner.', 'Strong start. Now all you need is an opponent.'), state: 'smug', color: '#16a34a',
          body: [gate(L('Kostenlos anmelden, damit dein Gegner nachspielen kann', 'Sign up free so your opponent can replay'), L('Mit Google in zwei Klicks. Danach bekommst du deinen Link für WhatsApp, AirDrop & Co.', 'Two clicks with Google. Then you get your link for WhatsApp, AirDrop & more.'))] }
        : { eye: L('Runde 1 vorgelegt', 'Round 1 done'), title: L('Jetzt fehlt dein ', 'Now you need an '), accent: L('Gegner.', 'opponent.'), quip: L('Schick den Link – wer ihn öffnet, spielt deine Runde nach und ist dann dran.', 'Send the link – whoever opens it replays your round and goes next.'), state: 'smug', color: '#16a34a',
          body: [shareBox(v.code, v), v.m !== 'eigen' ? poolToggle(v) : null, pushBtn(v, null), h('small', { class: 'dx-fine' }, L('Du siehst es hier, sobald gespielt wurde.', 'You’ll see it here once they’ve played.'))] });
    } else if (crew) {
      put({ eye: L(`${opp.n} ist dran`, `${opp.n}’s turn`), title: L('Warten auf ', 'Waiting for '), accent: opp.n + '.', quip: L(`${opp.n} spielt mal nach Minuten, mal nach ein paar Stunden. Schau einfach später wieder rein.`, `${opp.n} sometimes plays within minutes, sometimes after a few hours. Just check back later.`), state: 'sleep',
        body: [pushBtn(v, opp.n), gast ? gate(L('Runde gespielt – jetzt kostenlos anmelden', 'Round played – sign up free now'), L('Damit dein Duell auf all deinen Geräten gespeichert bleibt.', 'So your duel stays saved on all your devices.')) : null] });
    } else {
      put({ eye: L(`${opp.n} ist dran`, `${opp.n}’s turn`), title: L('Warten auf ', 'Waiting for '), accent: opp.n + '.', quip: pick(L(['Angst ist auch eine Strategie.', 'Ich nutze die Zeit zum Gutaussehen.', 'Überlegt noch. Gut so.'], ['Fear is a strategy too.', 'I’ll use the time to look good.', 'Still thinking. Good.'])), state: 'sleep',
        body: [pushBtn(v, opp.n), gast ? gate(L('Runde gespielt – jetzt kostenlos anmelden', 'Round played – sign up free now'), L('Damit dein Duell auf all deinen Geräten gespeichert bleibt.', 'So your duel stays saved on all your devices.')) : h('small', { class: 'dx-fine' }, L('Erinnere deinen Gegner mit dem Link:', 'Nudge your opponent with the link:')), gast ? null : shareBox(v.code, v)] });
    }
    const t = setInterval(async () => {
      if (!ctx.alive || !wrap.isConnected) { clearInterval(t); return; }
      if (document.visibilityState !== 'visible') return;
      try { const nv = await call('sehen', { code: v.code, tok: store()[v.code]?.tok }); if (nv.dran.was !== 'warten' || (nv.spieler[op] && !opp) || nv.fertig) { haptic('ok'); board(ctx, nv); } } catch (e) {}
    }, 12000);
    ctx.timers.add(t);
  }
}
// Sieger: ein legendäres Accessoire, das man noch nicht hat (einmal pro Duell)
function claimPrize(code) {
  const got = ls.get(PREIS, {}) || {};
  let item = got[code];
  if (!item) {
    let own = []; try { own = JSON.parse(localStorage.getItem('tutor.wd.own') || '[]') || []; } catch (e) {}
    const free = PRIZES.filter(([s, id]) => !own.includes(s + ':' + id));
    if (!free.length) return h('div', { class: 'dx-loot' }, h('small', {}, L('Champion', 'Champion')), h('b', {}, L('Du hast schon alle legendären Teile', 'You already own every legendary item')), h('p', {}, L('Mehr gibt es gerade nicht zu holen. Respekt.', 'Nothing left to win right now. Respect.')));
    item = pick(free); got[code] = item; ls.set(PREIS, got);
    import('./los.js').then(m => m.grant(item[0], item[1])).catch(() => {});
    track('Duell', 'Preis ' + item[1]);
  }
  const [slot, id] = item;
  return h('div', { class: 'dx-loot' }, h('small', {}, L('Legendär · Siegerpreis', 'Legendary · Winner’s prize')), h('img', { src: wdSrc(id, slot), alt: '' }), h('b', {}, PRIZE_NAME[id] || id), h('p', {}, L('Gehört jetzt dir – für immer, auch ohne Ticket.', 'It’s yours now – forever, even without a ticket.')),
    h('button', { class: 'dx-go white', type: 'button', onclick: () => import('./wardrobe.js').then(m => m.openWardrobe('duell', { slot, id })) }, L('Jetzt anziehen', 'Wear it now')));
}
async function rematch(v, oppName) {
  const name = myName() || L('Ich', 'Me');
  try {
    const b = v.m === 'eigen' ? { name, m: 'eigen', cq: v.cq, titel: v.titel } : { name };
    const nv = await call('neu', b); remember(nv.code, { tok: nv.tok, me: name, revFor: oppName, m: nv.m }); track('Duell', 'Revanche'); location.hash = '#/app/duell/' + nv.code;
  } catch (e) { toast(e.message); }
}
function countUp(el, to) {
  if (!to) { el.textContent = '0'; return; }
  const t0 = performance.now(), dur = 700;
  const step = t => { const p = Math.min(1, (t - t0) / dur); el.textContent = String(Math.round(to * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(step); else el.animate([{ transform: 'scale(1.25)' }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.16,1,.3,1)' }); };
  requestAnimationFrame(step);
}
function burst(host) {
  if (!host || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = h('div', { class: 'dx-burst', 'aria-hidden': 'true' }); host.appendChild(box);
  for (let i = 0; i < 30; i++) box.appendChild(h('i', { style: { '--x': (Math.random() * 2 - 1) * 220 + 'px', '--y': -(Math.random() * 180 + 60) + 'px', '--r': Math.random() * 540 + 'deg', '--d': Math.random() * 180 + 'ms', '--h': Math.floor(Math.random() * 3) } }));
  setTimeout(() => box.remove(), 2200);
}

// ---------- Thema wählen (3 Fächer zur Wahl) ----------
async function choose(ctx, v) {
  const { wrap } = ctx;
  const myFig = (v.spieler[v.ich] && v.spieler[v.ich].f) || await myFigNow();
  let busy = false;
  const cards = v.dran.angebot.map((f, i) => { const F = fx(f); return h('button', { class: 'dx-topic', type: 'button', style: { '--i': i, '--c': F[1], '--c2': F[2] }, onclick: e => go(f, e.currentTarget) }, h('i', { html: ico(F[0]) }), h('b', {}, fachName(f, v)), h('small', {}, L('3 Fragen', '3 questions'))); });
  async function go(f, el) {
    if (busy) return; busy = true; el.classList.add('on'); cards.forEach(c => c !== el && c.classList.add('off')); haptic('tap');
    try { const nv = await call('waehlen', { code: v.code, tok: store()[v.code]?.tok, fach: f }); track('Duell', 'Thema ' + f); setTimeout(() => nv.dran.was === 'spielen' ? play(ctx, nv, nv.dran.r) : board(ctx, nv), 380); }
    catch (e) { toast(e.message); busy = false; el.classList.remove('on'); cards.forEach(c => c.classList.remove('off')); }
  }
  wrap.replaceChildren(turnCard({ fig: myFig, state: 'smug', eye: L(`Runde ${v.dran.r + 1} von ${v.R} · du wählst`, `Round ${v.dran.r + 1} of ${v.R} · your pick`), title: L('Welches Thema ', 'Which topic '), accent: L('nimmst du?', 'do you take?'), quip: L('Drei zur Wahl. Dein Gegner muss es auch spielen – nimm, wo du stark bist.', 'Three to choose from. Your opponent has to play it too – pick your strength.') }),
    h('div', { class: 'dx-topics' }, cards));
}

// ---------- Eine Runde: 3 Fragen, jede mit Zeitlimit (15–35 s je nach Länge) ----------
// Wer während einer offenen Frage die Seite verlässt (Tab wechseln, App wechseln, neu laden), bekommt eine Verwarnung
// und eine Ersatzfrage mit frischer Zeit. Bei 3 von 3 ist das ganze Duell verloren (disqualifiziert).
const warnOf = c => (ls.get(WARN, {}) || {})[c] || 0;
function setWarn(c, n) { const w = ls.get(WARN, {}) || {}; w[c] = n; const ks = Object.keys(w); if (ks.length > 40) delete w[ks[0]]; ls.set(WARN, w); }
function ersatzId(v, x, ers) {
  const used = new Set(v.runden.flatMap(y => [...(y.q || []), ...((y.er && y.er.q) || [])]));
  Object.values(ers).forEach(id => used.add(id));
  if (v.m === 'eigen') { for (let id = v.R * 3; id < (v.cq || []).length; id++) if (!used.has(id)) return id; return null; }
  const c = BANK.map((q, id) => (q.f === x.f && !used.has(id) ? id : -1)).filter(id => id >= 0);
  return c.length ? pick(c) : null;
}
async function play(ctx, v, r) {
  const { wrap } = ctx;
  const x = v.runden[r], PK = 'tutor.duellLauf';
  const saved = ls.get(PK, null);
  const mine = saved && saved.c === v.code && saved.r === r;
  const ans = mine ? saved.a.slice(0, 3) : [];
  const ers = (mine && saved.e) || {};
  const qid = qi => (ers[qi] != null ? ers[qi] : x.q[qi]);
  const save = o => ls.set(PK, Object.assign({ c: v.code, r, a: ans, e: ers }, o));
  const myFig = (v.spieler[v.ich] && v.spieler[v.ich].f) || await myFigNow();
  const fEl = h('div', { class: 'dx-sf' });
  const prog = h('div', { class: 'dx-prog' }, [0, 1, 2].map(() => h('i')));
  const ringFg = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  const ring = h('div', { class: 'dx-ring' }); ring.innerHTML = '<svg viewBox="0 0 64 64"><circle class="bg" cx="32" cy="32" r="28"/></svg>'; ringFg.setAttribute('class', 'fg'); ringFg.setAttribute('cx', '32'); ringFg.setAttribute('cy', '32'); ringFg.setAttribute('r', '28'); ring.firstChild.appendChild(ringFg);
  let SECS = 15;
  const secs = h('b', {}, ''); ring.append(secs);
  const box = h('div', { class: 'dx-q' });
  ['copy', 'cut', 'contextmenu'].forEach(t => box.addEventListener(t, e => e.preventDefault()));   // Fragen nicht in eine KI kopieren
  const F = fx(x.f);
  wrap.replaceChildren(h('section', { class: 'dx-card dx-play' },
    h('div', { class: 'dx-ph' }, fEl, h('div', { class: 'dx-pt' }, h('span', { class: 'dx-rl', style: { '--c': F[1], '--c2': F[2] } }, h('i', { html: ico(F[0]) }), L(`Runde ${r + 1} · `, `Round ${r + 1} · `) + fachName(x.f, v)), prog), ring),
    box));
  const fc = figFace(fEl, myFig, {});
  const paint = () => [...prog.children].forEach((d, i) => { d.className = i < ans.length ? (ans[i] === getQ(v, qid(i)).a ? 'ok' : 'bad') : i === ans.length ? 'cur' : ''; });
  let tm = null, offen = false, ende = false;
  // Seite verlassen, während eine Frage offen ist → Verwarnung
  const onVis = () => {
    if (ende || !wrap.isConnected) { document.removeEventListener('visibilitychange', onVis); return; }
    if (document.visibilityState === 'hidden') {
      if (!offen) return;
      offen = false; clearInterval(tm);
      const n = warnOf(v.code) + 1; setWarn(v.code, n); save({ qi: ans.length, pend: 1 });
      track('Duell', 'Verwarnung ' + n);
    } else { const sv = ls.get(PK, null); if (sv && sv.c === v.code && sv.r === r && sv.pend) warnScreen(sv.qi); }
  };
  document.addEventListener('visibilitychange', onVis);
  function warnScreen(qi) {
    clearInterval(tm); offen = false;
    const n = warnOf(v.code);
    ring.classList.remove('hot'); secs.textContent = ''; ringFg.style.strokeDashoffset = '0'; fc.set('sad');
    if (n >= 3) return disq();
    const btn = heroBtn(L('Ersatzfrage starten', 'Start replacement question'), 'right', () => {
      const id = ersatzId(v, x, ers);
      if (id == null) { ans.push(-1); save({}); return next(); }   // keine Ersatzfrage mehr übrig: diese zählt als falsch
      ers[qi] = id; save({ qi, t: Date.now() }); haptic('tap'); next();
    }, 'purple');
    box.replaceChildren(h('div', { class: 'dx-warn', role: 'alert' },
      h('span', { class: 'dx-wi', html: ico('alert') }),
      h('small', {}, L(`Verwarnung ${n} von 3`, `Warning ${n} of 3`)),
      h('span', { class: 'dx-wn' }, [1, 2, 3].map(k => h('i', { class: k <= n ? 'on' : '' }))),
      h('h3', {}, L('Mögliches Schummeln erkannt', 'Possible cheating detected')),
      h('p', {}, n >= 2
        ? L('Du hast BWL Max schon zum zweiten Mal während einer Frage verlassen. Die Frage wird ersetzt. Beim dritten Mal ist das ganze Duell verloren.', 'You left BWL Max during a question for the second time. The question gets replaced. The third time, you lose the whole duel.')
        : L('Du hast BWL Max während einer Frage verlassen. Diese Frage wird ersetzt – du bekommst eine neue mit voller Zeit. Beim dritten Mal ist das ganze Duell verloren.', 'You left BWL Max during a question. This question gets replaced – you get a new one with full time. The third time, you lose the whole duel.')),
      btn));
  }
  async function disq() {
    ende = true; document.removeEventListener('visibilitychange', onVis);
    box.replaceChildren(h('div', { class: 'dx-warn', role: 'alert' }, h('span', { class: 'dx-wi', html: ico('alert') }), h('small', {}, L('Verwarnung 3 von 3', 'Warning 3 of 3')), h('span', { class: 'dx-wn' }, [1, 2, 3].map(() => h('i', { class: 'on' }))),
      h('h3', {}, L('Disqualifiziert', 'Disqualified')), h('p', {}, L('Du hast die Seite dreimal während einer Frage verlassen. Dieses Duell ist verloren.', 'You left the page three times during a question. This duel is lost.')), h('span', { class: 'dx-spin' })));
    track('Duell', 'Disqualifiziert');
    try { const nv = await call('aufgeben', { code: v.code, tok: store()[v.code]?.tok }); ls.set(PK, null); setTimeout(() => board(ctx, nv), 1600); }
    catch (e) { box.append(h('p', { class: 'dx-err' }, e.message), h('button', { class: 'dx-go', type: 'button', onclick: disq }, L('Nochmal', 'Try again'))); }
  }
  const next = () => {
    paint();
    if (ans.length >= 3) return submit();
    const qi = ans.length, id = qid(qi), q = getQ(v, id), ord = ordOf(v.code, id);
    // Neu geladen oder zurückgekommen, nachdem die Seite während der Frage verlassen wurde
    const sv = ls.get(PK, null), same = sv && sv.c === v.code && sv.r === r && sv.qi === qi;
    if (same && sv.pend) return warnScreen(qi);
    SECS = sekFuer(q);
    let done = false;
    const opts = ord.map((orig, k) => h('button', { class: 'dx-opt', type: 'button', style: { '--i': k }, onclick: () => answer(orig, k) }, h('span', { class: 'k' }, 'ABCD'[k]), h('span', {}, T(q.o[orig]))));
    box.replaceChildren(h('h3', {}, T(q.q)), h('div', { class: 'dx-opts' }, opts));
    fc.set('idle');
    // Startzeit der Frage merken: Neu laden bringt keine neue Zeit
    const st0 = same && sv.t ? sv.t : Date.now();
    if (!(same && sv.t)) save({ qi, t: st0 });
    const t0 = performance.now() - Math.min(SECS * 1000, Date.now() - st0); ring.classList.remove('hot');
    clearInterval(tm); offen = true;
    const tick = () => { if (!wrap.isConnected) { clearInterval(tm); return; } const left = Math.max(0, SECS - (performance.now() - t0) / 1000); ringFg.style.strokeDashoffset = String(176 * (1 - left / SECS)); secs.textContent = String(Math.ceil(left)); if (left <= 5) ring.classList.add('hot'); if (left <= 0) answer(-1, -1); };
    tick(); tm = setInterval(tick, 100); ctx.timers.add(tm);
    function answer(orig, k) {
      if (done) return; done = true; offen = false; clearInterval(tm);
      const ok = orig === q.a;
      opts.forEach((b, j) => { b.disabled = true; if (ord[j] === q.a) b.classList.add('ok'); else if (j === k) b.classList.add('bad'); else b.classList.add('dim'); });
      if (k < 0) box.prepend(h('div', { class: 'dx-up' }, L('Zeit um!', 'Time’s up!')));
      haptic(ok ? 'ok' : 'bad'); fc.pulse(ok ? 'happy' : 'sad', 1100);
      ans.push(orig); save({});   // nächste Frage setzt ihre eigene Startzeit
      paint(); [...prog.children].forEach(d => d.classList.remove('cur'));
      setTimeout(next, ok ? 1100 : 1800);
    }
  };
  async function submit() {
    ende = true; document.removeEventListener('visibilitychange', onVis);
    box.replaceChildren(h('div', { class: 'dx-load' }, h('span', { class: 'dx-spin' }), L('Wird gewertet …', 'Scoring …')));
    try {
      const nv = await call('antwort', { code: v.code, tok: store()[v.code]?.tok, r, a: ans, ers: Object.keys(ers).length ? ers : undefined, v: warnOf(v.code) });
      ls.set(PK, null); remember(v.code, {}); track('Duell', 'Runde gespielt'); summary(ctx, nv, r);
    }
    catch (e) { box.replaceChildren(h('p', { class: 'dx-err' }, e.message), h('button', { class: 'dx-go', type: 'button', onclick: submit }, L('Nochmal senden', 'Send again'))); }
  }
  next();
}

// ---------- Rundenergebnis ----------
async function summary(ctx, v, r) {
  const { wrap } = ctx; const me = v.ich, op = 1 - me, x = v.runden[r], opp = v.spieler[op];
  const mine = x.ich ? x.ich.p : 0, his = x.er && x.er.a ? x.er.p : null;
  const myFig = (v.spieler[me] && v.spieler[me].f) || await myFigNow();
  const F = fx(x.f);
  const dotsOf = (a, ids) => h('span', { class: 'dx-dots' }, [0, 1, 2].map(i => h('i', { class: 'dx-dot ' + (a ? (a[i] === getQ(v, (ids || x.q)[i]).a ? 'ok' : 'bad') : 'hid'), style: { '--d': i * 160 + 'ms' } })));
  const msg = mine === 3 ? pick(L(['Drei von drei. Ich bin fast ein bisschen stolz.', 'Perfekte Runde. So sieht das bei mir jeden Tag aus.'], ['Three out of three. I’m almost a little proud.', 'Perfect round. That’s my every day.']))
    : mine === 0 ? pick(L(['Null. Mutig, das so durchzuziehen.', 'Keine richtig. Wir reden später darüber.'], ['Zero. Bold to commit to that.', 'None right. We’ll talk later.']))
      : pick(L(['Geht so. Da ist noch Luft nach oben – viel Luft.', 'Solide. Nicht beeindruckend, aber solide.'], ['Okay-ish. Room to improve – lots of room.', 'Solid. Not impressive, but solid.']));
  const fEl = h('div', { class: 'dx-tf' });
  const vsBox = (who, sub, a, ids) => h('div', { class: 'dx-vsbox' }, h('span', {}, h('b', {}, who), h('small', {}, sub)), dotsOf(a, ids));
  const qs = x.q.map((id, i) => {
    const q = getQ(v, id), a = x.ich.a[i], ok = a === q.a;
    return h('div', { class: 'dx-rv' + (ok ? '' : ' bad') }, h('i', { html: ico(ok ? 'check' : 'x') }), h('b', {}, T(q.q)),
      h('span', { class: 'ok' }, L('Richtig: ', 'Correct: ') + T(q.o[q.a])),
      ok ? (q.e ? h('p', {}, T(q.e)) : null) : h('span', { class: 'no' }, a < 0 ? L('Keine Antwort – Zeit abgelaufen', 'No answer – time ran out') : [L('Deine Antwort: ', 'Your answer: '), h('s', {}, T(q.o[a]))]),
      !ok && q.e ? h('p', { style: { gridColumn: '2' } }, T(q.e)) : null);
  });
  const nextLbl = v.fertig ? L('Zum Endstand', 'See final score') : v.dran.was === 'waehlen' ? (v.m === 'eigen' ? L('Nächste Runde', 'Next round') : L('Nächstes Thema wählen', 'Pick the next topic')) : v.dran.was === 'spielen' ? L('Weiter zur nächsten Runde', 'On to the next round') : L('Weiter', 'Continue');
  const go = heroBtn(nextLbl, v.fertig ? 'trophy' : 'right', () => board(ctx, v), 'purple');
  wrap.replaceChildren(h('section', { class: 'dx-sc2' },
    h('div', { class: 'dx-sban', style: { '--c': F[1], '--c2': F[2] } },
      h('div', { style: { position: 'relative', zIndex: 1 } }, h('span', { class: 'dx-eye' }, L(`Runde ${r + 1} · `, `Round ${r + 1} · `) + fachName(x.f, v)), h('div', { class: 'dx-sbig' }, String(mine), h('span', {}, L('/3 richtig', '/3 right'))), dotsOf(x.ich.a), h('p', { class: 'dx-quip' }, msg)),
      fEl),
    h('div', { class: 'dx-sbody' },
      h('div', { class: 'dx-vsrow' }, vsBox(L('Du', 'You'), L(`${mine} von 3`, `${mine} of 3`), x.ich.a),
        vsBox(opp ? opp.n : L('Dein Gegner', 'Your opponent'), his == null ? (opp ? L('spielt diese Runde noch', 'still has to play this') : L('spielt nach, sobald er den Link hat', 'replays once they get the link')) : L(`${his} von 3`, `${his} of 3`), x.er && x.er.a ? x.er.a : null, x.er && x.er.q)),
      h('p', { class: 'dx-rvh' }, L('Die Fragen dieser Runde', 'This round’s questions')),
      h('div', { class: 'dx-rvs' }, qs),
      h('div', { class: 'dx-sfoot' }, go))));
  const sfc = figFace(fEl, myFig, {});
  sfc.set(mine >= 2 ? 'happy' : mine === 1 ? 'smug' : 'sad');
}
