// BWL-Duell: 1 gegen 1 wie Quizduell – jeder mit seinem eigenen, angezogenen BWL Max oder BWL Marie.
// Klassik: 6 Runden, je 3 Fragen aus dem festen BWL-Pool (keine KI-Kosten), abwechselnd Thema wählen.
// Mein Stoff: 4 Runden aus Fragen, die Max aus einem eigenen Skript baut (Free: 1 Duell dieser Art pro Tag).
// Ablauf: Runde spielen → Link schicken (WhatsApp, AirDrop, Kopieren) → Gegner spielt nach und legt vor → … Sieger bekommt ein legendäres Accessoire.
import { h, ico, ls, toast, haptic } from './util.js';
import { L, EN } from './i18n.js';
import { getNick } from './nick.js';
import { face, fillAcc, dressFace, colorFx, wdSrc } from './face.js';
import { getAccount } from './api.js';
import { BANK as B1, FACH } from './challenge-bank.js';
import { BANK2 } from './challenge-bank2.js';

const BANK = [...B1, ...BANK2];
const URL_ = window.TUTOR_DUELL || 'https://hub.mrbell.de/n8n/webhook/tutor-duell-3f9a1c';
const KEY = 'tutor.duelle', NAME = 'tutor.duellName', EIGEN = 'tutor.duellEigen', PREIS = 'tutor.duellPreis', SECS = 20;
const T = p => (Array.isArray(p) ? (EN ? p[1] : p[0]) : String(p == null ? '' : p));
const pick = a => a[Math.floor(Math.random() * a.length)];
const track = (e, d) => { try { window.BM && window.BM.track(e, d || ''); } catch (x) {} };
const dkey = () => new Date().toLocaleDateString('sv-SE');
const pro = () => !!(getAccount() && getAccount().pro);

// Fächer: Farbe + Symbol
const FX = { rewe: ['books', '#2f6fd6', '#7fb0ff'], kore: ['calc', '#e8772e', '#ffb37a'], mkt: ['spark', '#d63a8a', '#ff8cc6'], fin: ['euro', '#16a34a', '#6fe0a0'], vwl: ['globe', '#7c3aed', '#c0a4ff'], pers: ['people', '#0f9fa8', '#7fe3ea'], recht: ['scale', '#475569', '#a9b6c8'], mgmt: ['briefcase', '#dc2626', '#ff9b9b'], eigen: ['file', '#5b3fc4', '#b7a6ff'] };
const fx = f => FX[f] || FX.eigen;
// Legendäre Preise für den Sieger (nicht kaufbar, nur per Los oder Duell)
const PRIZES = [['head', 'krone'], ['head', 'heiligenschein'], ['head', 'wikinger'], ['eyes', 'stern'], ['neck', 'kette'], ['neck', 'medaille']];
const PRIZE_NAME = { krone: L('Krone', 'Crown'), heiligenschein: L('Heiligenschein', 'Halo'), wikinger: L('Wikingerhelm', 'Viking helmet'), stern: L('Sternbrille', 'Star glasses'), kette: L('Goldkette', 'Gold chain'), medaille: L('Goldmedaille', 'Gold medal') };

// ---------- Server ----------
async function call(op, b = {}) {
  let r, j = null;
  let fig = null; try { const W = await import('./wardrobe.js'); fig = W.myFig(); } catch (e) {}
  try { r = await fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op, fig, ...b }) }); }
  catch (e) { throw new Error(L('Keine Verbindung. Prüfe dein Internet und versuche es nochmal.', 'No connection. Check your internet and try again.')); }
  try { j = await r.json(); } catch (e) {}
  if (!j) throw new Error(L('Das Duell ist gerade nicht erreichbar. Versuche es gleich nochmal.', 'The duel is unavailable right now. Try again shortly.'));
  if (!j.ok) throw Object.assign(new Error(j.message || L('Das hat nicht geklappt.', 'That didn’t work.')), { code: j.error });
  return j;
}
// ---------- Eigene Duelle (im Browser, mit Konto auch im Konto) ----------
const store = () => ls.get(KEY, {}) || {};
function remember(code, patch) {
  const all = store(); all[code] = Object.assign({ t: Date.now() }, all[code] || {}, patch, { u: Date.now() });
  const ks = Object.keys(all).sort((a, b) => (all[b].u || 0) - (all[a].u || 0)).slice(0, 30); const o = {}; ks.forEach(k => { o[k] = all[k]; }); ls.set(KEY, o);
  if (getAccount()) import('./me.js').then(M => M.updateMe(m => { m.duelle = o; }, { quiet: true })).catch(() => {});
}
function mergeFromAccount() {
  return import('./me.js').then(M => { const m = M.getMe && M.getMe(); const r = (m && m.duelle) || {}; const all = store(); let ch = false; for (const [c, x] of Object.entries(r)) if (!all[c] || (x.u || 0) > (all[c].u || 0)) { all[c] = x; ch = true; } if (ch) ls.set(KEY, all); }).catch(() => {});
}
const myName = () => getNick() || ls.get(NAME, '') || '';
const link = code => location.origin + '/#/app/duell/' + code;
const getQ = (v, id) => (v.m === 'eigen' ? (v.cq || [])[id] : BANK[id]) || { q: '?', o: ['', '', '', ''], a: 0, e: '' };
const fachName = (f, v) => (f === 'eigen' ? (v && v.titel) || L('Dein Stoff', 'Your material') : FACH[f] ? T(FACH[f]) : f);
const ordOf = (code, id) => { let s = 0; for (const c of code + ':' + id) s = (s * 31 + c.charCodeAt(0)) >>> 0; const a = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { s = (s * 1103515245 + 12345) >>> 0; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- Figuren: jeder Spieler mit seinem Max/seiner Marie ----------
function figFace(el, fig, o = {}) {
  const f = fig || {};
  el.classList.add('dx-fig', 'wd-own');
  for (const k of ['style', 'hair', 'head', 'eyes', 'neck', 'face', 'shirt']) { const val = f[k]; if (val) el.dataset['mx' + k] = val; else delete el.dataset['mx' + k]; }
  if (!f.head) el.dataset.mxhead = 'none';
  if (f.hair && /^c-[0-9a-f]{6}$/i.test(f.hair)) colorFx(f.hair.slice(2));
  if (f.top && /^c-[0-9a-f]{6}$/i.test(f.top)) colorFx(f.top.slice(2));
  const fc = face(el, { who: f.p === 'marie' ? 'marie' : 'max', follow: !!o.follow });
  try { fillAcc(el); dressFace(el, f.top || 'std'); } catch (e) {}
  return fc;
}
async function myFigNow() { try { const W = await import('./wardrobe.js'); return W.myFig(); } catch (e) { return { p: 'max' }; } }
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
.dx-arena{position:relative;overflow:hidden;border-radius:30px;padding:26px 22px 22px;color:#fff;background:radial-gradient(120% 90% at 50% 0%,#7c5cf0 0%,#4c2fc4 45%,#22135e 100%);box-shadow:0 30px 60px -36px rgba(40,20,120,.7)}
.dx-arena::before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(115deg,rgba(255,255,255,.05) 0 2px,transparent 2px 22px);pointer-events:none}
.dx-arena::after{content:"";position:absolute;left:50%;top:-40%;width:140%;height:140%;transform:translateX(-50%);background:radial-gradient(closest-side,rgba(255,255,255,.18),transparent 70%);pointer-events:none}
.dx-row{position:relative;z-index:1;display:grid;grid-template-columns:1fr auto 1fr;align-items:end;gap:8px}
.dx-stage{position:relative;display:grid;justify-items:center;gap:8px}
.dx-spot{position:absolute;bottom:34px;width:78%;height:26px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,255,255,.35),transparent);filter:blur(2px)}
.dx-face{position:relative;width:clamp(124px,24vw,200px);aspect-ratio:1;filter:drop-shadow(0 14px 18px rgba(10,0,40,.45))}
.dx-face.fz-marie{margin-bottom:12px}
.dx-stage.dim .dx-face{opacity:.55;filter:grayscale(.6) drop-shadow(0 14px 18px rgba(10,0,40,.35))}
.dx-stage.win .dx-face{animation:dxwin 1.6s cubic-bezier(.16,1,.3,1) infinite alternate}
@keyframes dxwin{to{transform:translateY(-8px) scale(1.04)}}
.dx-ghost{display:grid;place-items:center;border-radius:50%;background:rgba(255,255,255,.1);border:3px dashed rgba(255,255,255,.45);animation:dxpulse 2s ease-in-out infinite}
.dx-ghost span{font:900 64px/1 var(--sans);color:rgba(255,255,255,.85)}
@keyframes dxpulse{50%{transform:scale(1.05);border-color:rgba(255,255,255,.8)}}
.dx-name{display:grid;justify-items:center;gap:2px;text-align:center}
.dx-name b{max-width:16ch;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:6px 14px;border-radius:999px;background:rgba(255,255,255,.16);backdrop-filter:blur(6px);font:800 15px/1.1 var(--sans)}
.dx-stage.me .dx-name b{background:#fff;color:#3b22a8}
.dx-name small{font:600 12px/1.2 var(--sans);opacity:.8}
.dx-mid{display:grid;justify-items:center;gap:6px;padding-bottom:56px}
.dx-vs{display:grid;place-items:center;width:64px;height:64px;border-radius:20px;transform:rotate(-8deg);background:linear-gradient(135deg,#ffd23f,#ff8a00);color:#3b1600;font:900 26px/1 var(--sans);letter-spacing:-.04em;box-shadow:0 12px 24px -10px rgba(255,140,0,.8),inset 0 -4px 0 rgba(0,0,0,.15)}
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
.dx-q{display:grid;gap:14px}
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
.dx-fine{color:var(--mute);font-size:13px;text-align:center}
.dx-arena .dx-fine{color:rgba(255,255,255,.75)}
@media (max-width:720px){
  .dx-modes{grid-template-columns:1fr}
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
  .dx-vs{width:48px;height:48px;font-size:20px;border-radius:15px}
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
  const urlEl = h('span', {}, url.replace(/^https?:\/\/(www\.)?/, ''));
  const cb = h('button', { type: 'button' }, L('Kopieren', 'Copy'));
  const box = h('div', { class: 'dx-link', onclick: () => copy() }, urlEl, cb);
  let rt = 0;
  async function copy() {
    let ok = true; try { await navigator.clipboard.writeText(text + ' ' + url); } catch (e) { ok = false; }
    if (!ok) { try { const r = document.createRange(); r.selectNodeContents(urlEl); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); ok = document.execCommand('copy'); } catch (e) {} }
    if (!ok) { prompt(L('Link kopieren:', 'Copy link:'), url); return; }
    haptic('ok'); track('Duell', 'Link kopiert'); box.classList.add('done'); cb.textContent = L('Kopiert', 'Copied');
    toast(L('Link kopiert – ab in die Lerngruppe damit.', 'Link copied – drop it in your study group.'));
    clearTimeout(rt); rt = setTimeout(() => { box.classList.remove('done'); cb.textContent = L('Kopieren', 'Copy'); }, 2200);
  }
  const sys = async () => { try { await navigator.share({ title: 'BWL-Duell', text, url }); track('Duell', 'Geteilt'); } catch (e) {} };
  return h('div', { class: 'dx-share' },
    h('div', { class: 'row' },
      navigator.share ? h('button', { class: 'dx-go', type: 'button', onclick: sys }, h('span', { html: ico('send') }), L('Senden / AirDrop', 'Send / AirDrop')) : null,
      h('a', { class: 'dx-go dx-wa', href: 'https://wa.me/?text=' + encodeURIComponent(text + ' ' + url), target: '_blank', rel: 'noopener', onclick: () => track('Duell', 'WhatsApp'), style: navigator.share ? null : { gridColumn: '1 / -1' } }, 'WhatsApp')),
    box);
}
function sayRow(fig, text) {
  const el = h('div', { class: 'dx-sf' });
  const row = h('div', { class: 'dx-say' }, el, h('p', {}, text));
  const fc = figFace(el, fig, {});
  return { el: row, fc };
}
function arena({ left, right, mid, head, prize }) {
  return h('section', { class: 'dx-arena' }, h('div', { class: 'dx-row' }, left, mid || h('div', { class: 'dx-mid' }, h('div', { class: 'dx-vs' }, 'VS')), right), head || null, prize || null);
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
    if (!await needAccount(L('BWL-Duell starten – kostenlos', 'Start a business duel – free'), L('Mit Google in zwei Klicks. Dann forderst du deine Kommilitonen heraus.', 'Two clicks with Google. Then challenge your classmates.'))) return;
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
  const mode = (k, c, c2, icon, title, text, chips, label) => {
    const b = h('button', { class: 'dx-go wide', type: 'button', style: { '--c': c, '--c2': c2 }, onclick: e => { e.stopPropagation(); start(k, b); } }, label, h('span', { html: ico('right') }));
    return h('div', { class: 'dx-mode', style: { '--c': c, '--c2': c2 }, role: 'group' }, h('span', { class: 'dx-mi', html: ico(icon) }), h('b', {}, title), h('p', {}, text), h('div', { class: 'dx-chips' }, chips.map(([t, hot]) => h('span', { class: hot ? 'hot' : '' }, t))), b);
  };
  const list = h('div', { class: 'dx-list' });
  wrap.replaceChildren(
    arena({ left: me.el, right: opp.el,
      head: h('div', { class: 'dx-head' }, h('span', { class: 'dx-eb' }, h('span', { html: ico('spark') }), L('BWL-Duell · 1 gegen 1', 'Business duel · 1 vs 1')), h('h1', {}, L('Fordere deine Kommilitonen heraus', 'Challenge your classmates')), h('p', {}, L('Runde für Runde, je drei Fragen, 20 Sekunden pro Frage. Du legst vor, schickst den Link – dein Gegner spielt, wann er will. Mit deinem Max oder deiner Marie, so wie du sie angezogen hast.', 'Round by round, three questions each, 20 seconds per question. You go first, send the link – your opponent plays whenever. With your Max or Marie, dressed the way you like.'))),
      prize: prizeTeaser() }),
    inp ? h('div', { class: 'dx-name-in' }, inp) : null, err,
    h('div', { class: 'dx-modes' },
      mode('bwl', '#5b3fc4', '#8b6cff', 'trophy', L('Klassik-Duell', 'Classic duel'), L('Fertige Klausurfragen aus 8 BWL-Fächern. Abwechselnd wählt ihr das Thema.', 'Ready-made exam questions from 8 business subjects. You take turns picking the topic.'), [[L('6 Runden', '6 rounds'), true], [L('18 Fragen', '18 questions')], [L('8 Fächer', '8 subjects')]], L('Duell starten', 'Start duel')),
      mode('eigen', '#e8772e', '#ffb37a', 'file', L('Mein-Stoff-Duell', 'My-material duel'), L('Max baut die Fragen aus deinem Skript oder deiner Vorlesung. Perfekt für die Lerngruppe vor der Klausur.', 'Max builds the questions from your slides or lecture. Perfect for your study group before the exam.'), [[L('4 Runden', '4 rounds'), true], [pro() ? L('Unbegrenzt mit Ticket', 'Unlimited with ticket') : eigenUsed() ? L('Heute schon genutzt', 'Used today') : L('1× pro Tag gratis', '1× per day free')]], L('Skript wählen', 'Pick slides'))),
    h('div', { class: 'dx-steps' }, [
      [L('Vorlegen', 'Go first'), L('Thema wählen, drei Fragen spielen.', 'Pick a topic, play three questions.')],
      [L('Link schicken', 'Send the link'), L('Per WhatsApp, AirDrop oder kopiert.', 'Via WhatsApp, AirDrop or copied.')],
      [L('Abwechselnd', 'Take turns'), L('Gegner spielt nach und legt vor.', 'Your opponent replays and goes next.')],
      [L('Sieger kassiert', 'Winner takes it'), L('Legendäres Accessoire für die Figur.', 'A legendary item for the character.')]
    ].map(([t, s], i) => h('div', { class: 'dx-step' }, h('b', {}, h('span', {}, String(i + 1)), t), s))),
    list);
  await mergeFromAccount();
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
      if (v.fertig) { st.textContent = my > his ? L('Gewonnen', 'Won') : my < his ? L('Verloren', 'Lost') : L('Unentschieden', 'Draw'); st.className = 'dx-pill ' + (my > his ? 'win' : my < his ? 'lost' : ''); }
      else { st.textContent = w === 'spielen' || w === 'waehlen' ? L('Du bist dran', 'Your turn') : L('Gegner ist dran', 'Their turn'); st.classList.toggle('hot', w === 'spielen' || w === 'waehlen'); }
      if (my != null) sc.textContent = `${my} : ${his}`;
    }).catch(() => { st.textContent = L('Nicht verfügbar', 'Unavailable'); });
  });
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
      const r = await ask('quiz', { material: forWhole(doc), docName: doc.name, opts: { count: 12, difficulty: 'mittel', types: ['mc'], focus: '' } });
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
      h('p', {}, (played ? L(`${host} hat Runde 1 schon gespielt. `, `${host} already played round 1. `) : '') + info + L('. 20 Sekunden pro Frage – wer am Ende mehr richtig hat, gewinnt.', '. 20 seconds per question – most right answers wins.')),
      btn, err, h('small', { class: 'dx-fine' }, getAccount() ? L('Los geht’s – dein Max spielt mit.', 'Let’s go – your Max is in.') : L('Kostenlos mit Google in zwei Klicks.', 'Free with Google in two clicks.'))),
    prize: prizeTeaser() }));
  left.fc && left.fc.set('smug');
}

// ---------- Spielbrett ----------
async function board(ctx, v) {
  const { wrap } = ctx;
  ctx.timers.forEach(t => clearInterval(t)); ctx.timers.clear();
  const me = v.ich, op = 1 - me, P = v.spieler, opp = P[op];
  if (opp) remember(v.code, { gegen: opp.n, m: v.m });
  const myFig = (P[me] && P[me].f) || await myFigNow();
  const sMe = v.stand[me] || 0, sOp = v.stand[op] || 0, done = v.fertig;
  const win = done && sMe > sOp, lost = done && sMe < sOp;
  const L1 = stage(myFig, L('Du', 'You'), { me: true, follow: true, win, dim: lost });
  const R1 = stage(opp ? (opp.f || { p: 'max' }) : null, opp ? opp.n : L('Noch offen', 'Open'), { win: lost, dim: win });
  const scA = h('b', {}, '0'), scB = h('b', {}, '0');
  const curR = v.dran.r != null ? v.dran.r : v.runden.length;
  const mid = h('div', { class: 'dx-mid' }, h('span', { class: 'dx-rd' }, done ? L('Endstand', 'Final') : L(`Runde ${Math.min(v.R, curR + 1)} von ${v.R}`, `Round ${Math.min(v.R, curR + 1)} of ${v.R}`)), h('div', { class: 'dx-score' }, scA, h('span', {}, ':'), scB), h('div', { class: 'dx-vs' }, 'VS'));
  const dots = (side, k) => {
    const x = v.runden[k]; const d = x && x[side];
    return h('span', { class: 'dx-dots' + (side === 'er' ? ' r' : '') }, [0, 1, 2].map(i => {
      let c = 'dx-dot';
      if (d && d.a) { const q = getQ(v, x.q[i]); c += d.a[i] === q.a ? ' ok' : ' bad'; }
      else if (d && d.gespielt) c += ' hid';
      return h('i', { class: c, style: { '--d': (k * 3 + i) * 50 + 'ms' } });
    }));
  };
  const rows = Array.from({ length: v.R }, (_, k) => {
    const x = v.runden[k]; const F = x ? fx(x.f) : null;
    return h('div', { class: 'dx-r' + (x ? '' : ' empty') + (!done && k === curR ? ' now' : '') }, dots('ich', k),
      h('span', { class: 'dx-rl', style: F ? { '--c': F[1], '--c2': F[2] } : null }, F ? h('i', { html: ico(F[0]) }) : null, h('span', { class: 'dx-rt' }, x ? fachName(x.f, v) : L(`Runde ${k + 1}`, `Round ${k + 1}`))), dots('er', k));
  });
  const act = h('div', { class: 'dx-act' });
  const head = done ? h('div', { class: 'dx-res' }, win ? L('Gewonnen!', 'You won!') : lost ? L('Verloren', 'You lost') : L('Unentschieden', 'Draw')) : null;
  wrap.replaceChildren(arena({ left: L1.el, right: R1.el, mid, head }), act,
    h('section', { class: 'dx-card' }, h('div', { class: 'dx-rounds' }, rows)),
    h('a', { class: 'dx-back', href: '#/app/duell' }, h('span', { html: ico('left') }), L('Alle Duelle', 'All duels')));
  countUp(scA, sMe); countUp(scB, sOp);
  const say = (t, state) => { const s = sayRow(myFig, t); act.prepend(s.el); if (state) s.fc.set(state); return s; };
  const w = v.dran.was;
  if (done) {
    L1.fc && L1.fc.set(win ? 'happy' : lost ? 'sad' : 'smug'); R1.fc && R1.fc.set(lost ? 'happy' : win ? 'sad' : 'smug');
    say(win ? pick(L(['Sieg. War klar. Ich hab ja auch mitgespielt.', `${opp.n} hat gerade gelernt, wer hier BWL kann.`, 'Gewonnen. Ich würde sagen: verdient.'], ['Win. Obviously. I was playing, after all.', `${opp.n} just learned who knows business here.`, 'Won. I’d say deserved.']))
      : lost ? pick(L([`Verloren gegen ${opp.n}. Ich tu so, als hätte ich das nicht gesehen.`, 'Niederlage. Passiert. Revanche?', 'Autsch. Ab in den Trainer, dann Revanche.'], [`Lost to ${opp.n}. I’ll pretend I didn’t see that.`, 'A loss. Happens. Rematch?', 'Ouch. Hit the trainer, then rematch.']))
        : pick(L(['Unentschieden. Langweilig. Revanche.', 'Gleichstand. Ich hasse Gleichstand.'], ['A draw. Boring. Rematch.', 'Tied. I hate ties.'])));
    if (win) { const loot = claimPrize(v.code); if (loot) act.append(loot); burst(wrap.querySelector('.dx-arena')); try { (await import('./util.js')).confetti({ n: 90 }); } catch (e) {} }
    act.append(h('div', { class: 'dx-share' }, h('div', { class: 'row' },
      h('button', { class: 'dx-go', type: 'button', onclick: () => rematch(v, opp && opp.n) }, h('span', { html: ico('refresh') }), L('Revanche', 'Rematch')),
      h('a', { class: 'dx-go ghost', href: '#/app/trainer' }, L('Weiter üben', 'Practise')))));
    track('Duell', win ? 'Gewonnen' : lost ? 'Verloren' : 'Unentschieden');
    return;
  }
  if (w === 'waehlen') {
    L1.fc && L1.fc.set('smug');
    if (v.m === 'eigen') {
      say(L('Nächste Runde aus deinem Stoff. Drei Fragen, los.', 'Next round from your material. Three questions, go.'));
      act.append(h('button', { class: 'dx-go', type: 'button', onclick: async e => { btnBusy(e.currentTarget, true); try { const nv = await call('waehlen', { code: v.code, tok: store()[v.code]?.tok, fach: 'eigen' }); play(ctx, nv, nv.dran.r); } catch (er) { toast(er.message); btnBusy(e.currentTarget, false); } } }, L(`Runde ${v.dran.r + 1} spielen`, `Play round ${v.dran.r + 1}`), h('span', { html: ico('right') })));
    } else {
      say(v.runden.length ? pick(L(['Deine Wahl. Nimm was, wo du nicht blank bist.', 'Thema wählen. Ich hätte eine Meinung – aber du machst das schon.'], ['Your pick. Choose something you’re not clueless at.', 'Pick a topic. I have opinions – but you’ve got this.'])) : L('Runde 1. Such dir ein Thema aus, in dem du glänzt.', 'Round 1. Pick a topic you shine at.'));
      act.append(h('button', { class: 'dx-go', type: 'button', onclick: () => choose(ctx, v) }, L(`Runde ${v.dran.r + 1}: Thema wählen`, `Round ${v.dran.r + 1}: pick a topic`), h('span', { html: ico('right') })));
    }
  } else if (w === 'spielen') {
    const x = v.runden[v.dran.r]; L1.fc && L1.fc.set('idle');
    say(x.ch === me ? L('Du hast gewählt, jetzt liefern.', 'You picked it, now deliver.') : L(`${opp ? opp.n : 'Dein Gegner'} hat ${fachName(x.f, v)} gewählt. Mal sehen, ob das Absicht war.`, `${opp ? opp.n : 'Your opponent'} picked ${fachName(x.f, v)}. Let’s see if that was on purpose.`));
    act.append(h('button', { class: 'dx-go', type: 'button', onclick: () => play(ctx, v, v.dran.r) }, L(`Runde ${v.dran.r + 1} spielen`, `Play round ${v.dran.r + 1}`), h('span', { html: ico('right') })));
  } else {
    L1.fc && L1.fc.set('sleep');
    if (!opp) {
      say(L('Vorgelegt. Jetzt brauchst du einen Gegner – schick den Link.', 'Done. Now you need an opponent – send the link.'));
      act.append(shareBox(v.code, v), h('small', { class: 'dx-fine' }, L('Dein Gegner spielt deine Runde nach und ist dann dran. Du siehst es hier, sobald gespielt wurde.', 'Your opponent replays your round and goes next. You’ll see it here once they’ve played.')));
    } else {
      say(pick(L([`${opp.n} ist dran. Angst ist auch eine Strategie.`, `Warten auf ${opp.n}. Ich nutze die Zeit zum Gutaussehen.`, `${opp.n} überlegt noch. Gut so.`], [`${opp.n}’s turn. Fear is a strategy too.`, `Waiting for ${opp.n}. I’ll use the time to look good.`, `${opp.n} is still thinking. Good.`])));
      act.append(h('small', { class: 'dx-fine' }, L(`${opp.n} ist dran. Erinnere ihn mit dem Link:`, `It’s ${opp.n}’s turn. Nudge them with the link:`)), shareBox(v.code, v));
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
  const s = sayRow(myFig, L('Drei Themen, eins nimmst du. Dein Gegner muss es auch spielen.', 'Three topics, you take one. Your opponent has to play it too.'));
  wrap.replaceChildren(h('section', { class: 'dx-card' }, h('div', { class: 'dx-act' }, h('span', { class: 'dx-rd', style: { background: '#ece6ff', color: '#5b3fc4' } }, L(`Runde ${v.dran.r + 1} von ${v.R}`, `Round ${v.dran.r + 1} of ${v.R}`)), h('h2', { class: 'dx-h2' }, L('Wähle dein Thema', 'Pick your topic')), s.el), h('div', { class: 'dx-topics', style: { marginTop: '16px' } }, cards)));
  s.fc.set('smug');
}

// ---------- Eine Runde: 3 Fragen, je 20 Sekunden ----------
async function play(ctx, v, r) {
  const { wrap } = ctx;
  const x = v.runden[r], PK = 'tutor.duellLauf';
  const saved = ls.get(PK, null);
  const ans = saved && saved.c === v.code && saved.r === r ? saved.a.slice(0, 3) : [];
  const myFig = (v.spieler[v.ich] && v.spieler[v.ich].f) || await myFigNow();
  const fEl = h('div', { class: 'dx-sf' });
  const prog = h('div', { class: 'dx-prog' }, [0, 1, 2].map(() => h('i')));
  const ringFg = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  const ring = h('div', { class: 'dx-ring' }); ring.innerHTML = '<svg viewBox="0 0 64 64"><circle class="bg" cx="32" cy="32" r="28"/></svg>'; ringFg.setAttribute('class', 'fg'); ringFg.setAttribute('cx', '32'); ringFg.setAttribute('cy', '32'); ringFg.setAttribute('r', '28'); ring.firstChild.appendChild(ringFg);
  const secs = h('b', {}, String(SECS)); ring.append(secs);
  const box = h('div', { class: 'dx-q' });
  const F = fx(x.f);
  wrap.replaceChildren(h('section', { class: 'dx-card dx-play' },
    h('div', { class: 'dx-ph' }, fEl, h('div', { class: 'dx-pt' }, h('span', { class: 'dx-rl', style: { '--c': F[1], '--c2': F[2] } }, h('i', { html: ico(F[0]) }), L(`Runde ${r + 1} · `, `Round ${r + 1} · `) + fachName(x.f, v)), prog), ring),
    box));
  const fc = figFace(fEl, myFig, {});
  const paint = () => [...prog.children].forEach((d, i) => { d.className = i < ans.length ? (ans[i] === getQ(v, x.q[i]).a ? 'ok' : 'bad') : i === ans.length ? 'cur' : ''; });
  let tm = null;
  const next = () => {
    paint();
    if (ans.length >= 3) return submit();
    const qi = ans.length, id = x.q[qi], q = getQ(v, id), ord = ordOf(v.code, id);
    let done = false;
    const opts = ord.map((orig, k) => h('button', { class: 'dx-opt', type: 'button', style: { '--i': k }, onclick: () => answer(orig, k) }, h('span', { class: 'k' }, 'ABCD'[k]), h('span', {}, T(q.o[orig]))));
    box.replaceChildren(h('h3', {}, T(q.q)), h('div', { class: 'dx-opts' }, opts));
    fc.set('idle');
    const t0 = performance.now(); ring.classList.remove('hot');
    clearInterval(tm);
    const tick = () => { if (!wrap.isConnected) { clearInterval(tm); return; } const left = Math.max(0, SECS - (performance.now() - t0) / 1000); ringFg.style.strokeDashoffset = String(176 * (1 - left / SECS)); secs.textContent = String(Math.ceil(left)); if (left <= 5) ring.classList.add('hot'); if (left <= 0) answer(-1, -1); };
    tick(); tm = setInterval(tick, 100); ctx.timers.add(tm);
    function answer(orig, k) {
      if (done) return; done = true; clearInterval(tm);
      const ok = orig === q.a;
      opts.forEach((b, j) => { b.disabled = true; if (ord[j] === q.a) b.classList.add('ok'); else if (j === k) b.classList.add('bad'); else b.classList.add('dim'); });
      if (k < 0) box.prepend(h('div', { class: 'dx-up' }, L('Zeit um!', 'Time’s up!')));
      haptic(ok ? 'ok' : 'bad'); fc.pulse(ok ? 'happy' : 'sad', 1100);
      ans.push(orig); ls.set(PK, { c: v.code, r, a: ans });
      paint(); [...prog.children].forEach(d => d.classList.remove('cur'));
      setTimeout(next, ok ? 1100 : 1800);
    }
  };
  async function submit() {
    box.replaceChildren(h('div', { class: 'dx-load' }, h('span', { class: 'dx-spin' }), L('Wird gewertet …', 'Scoring …')));
    try { const nv = await call('antwort', { code: v.code, tok: store()[v.code]?.tok, r, a: ans }); ls.set(PK, null); remember(v.code, {}); track('Duell', 'Runde gespielt'); summary(ctx, nv, r); }
    catch (e) { box.replaceChildren(h('p', { class: 'dx-err' }, e.message), h('button', { class: 'dx-go', type: 'button', onclick: submit }, L('Nochmal senden', 'Send again'))); }
  }
  next();
}

// ---------- Rundenergebnis ----------
async function summary(ctx, v, r) {
  const { wrap } = ctx; const me = v.ich, op = 1 - me, x = v.runden[r], opp = v.spieler[op];
  const mine = x.ich ? x.ich.p : 0, his = x.er && x.er.a ? x.er.p : null;
  const myFig = (v.spieler[me] && v.spieler[me].f) || await myFigNow();
  const line = (who, a) => h('div', { class: 'dx-sumrow' }, h('span', {}, who), h('span', { class: 'dx-dots' }, [0, 1, 2].map(i => h('i', { class: 'dx-dot ' + (a ? (a[i] === getQ(v, x.q[i]).a ? 'ok' : 'bad') : 'hid'), style: { '--d': i * 160 + 'ms' } }))));
  const qs = x.q.map((id, i) => { const q = getQ(v, id); const a = x.ich.a[i]; return h('details', { class: 'dx-rev' + (a === q.a ? '' : ' bad') }, h('summary', {}, T(q.q)), h('p', {}, h('b', {}, L('Richtig: ', 'Correct: ') + T(q.o[q.a])), ' ', T(q.e))); });
  const msg = mine === 3 ? pick(L(['Drei von drei. Ich bin fast ein bisschen stolz.', 'Perfekte Runde. So sieht das bei mir jeden Tag aus.'], ['Three out of three. I’m almost a little proud.', 'Perfect round. That’s my every day.']))
    : mine === 0 ? pick(L(['Null. Mutig, das so durchzuziehen.', 'Keine richtig. Wir reden später darüber.'], ['Zero. Bold to commit to that.', 'None right. We’ll talk later.']))
      : pick(L(['Geht so. Da ist noch Luft nach oben – viel Luft.', 'Solide. Nicht beeindruckend, aber solide.'], ['Okay-ish. Room to improve – lots of room.', 'Solid. Not impressive, but solid.']));
  const s = sayRow(myFig, msg);
  const nextLbl = v.fertig ? L('Zum Ergebnis', 'See result') : v.dran.was === 'waehlen' ? (v.m === 'eigen' ? L('Weiter: nächste Runde', 'Next: next round') : L('Weiter: nächstes Thema wählen', 'Next: pick the next topic')) : L('Weiter', 'Continue');
  wrap.replaceChildren(h('section', { class: 'dx-card' }, h('div', { class: 'dx-act' },
    h('span', { class: 'dx-rd', style: { background: '#ece6ff', color: '#5b3fc4' } }, L(`Runde ${r + 1} · `, `Round ${r + 1} · `) + fachName(x.f, v)),
    h('div', { class: 'dx-big' }, `${mine}/3`), s.el,
    h('div', { class: 'dx-sum' }, line(L('Du', 'You'), x.ich.a), line(opp ? opp.n : L('Gegner', 'Opponent'), x.er && x.er.a ? x.er.a : null)),
    his == null ? h('small', { class: 'dx-fine' }, opp ? L(`${opp.n} spielt diese Runde noch.`, `${opp.n} hasn’t played this round yet.`) : L('Dein Gegner spielt diese Runde nach, sobald er den Link hat.', 'Your opponent replays this round once they have the link.')) : null,
    h('div', { class: 'dx-revs' }, qs),
    h('button', { class: 'dx-go', type: 'button', onclick: () => board(ctx, v) }, nextLbl, h('span', { html: ico('right') })))));
  s.fc.set(mine >= 2 ? 'happy' : mine === 1 ? 'smug' : 'sad');
}
