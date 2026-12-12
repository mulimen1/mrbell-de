// Tagesduell (ersetzt das Tagesquiz, Ben 11.12.2026): jeden Tag EIN Herausforderer aus Max' Crew, 3 Runden à 3 echte Klausurfragen
// (data/mc/<thema>.json; Themen aus deinem Lernplan wie beim alten Tagesquiz, sonst aus allen Themen), am Stück in ein paar Minuten.
// Nach jeder Antwort siehst du, was der Gegner getippt hat (seine Figur sitzt auf seiner Antwort). Stärke des Gegners wechselt täglich (Sterne).
// Sieg = ein Dreh am Automaten (los.js). Seite verlassen während einer offenen Frage = Verwarnung + Ersatzfrage, 3/3 = verloren.
// Läuft ganz im Browser (Stand in localStorage „bm.tdu“), die Antworten der Crew sind pro Tag fest ausgewürfelt.
import { h, ico, ls } from './util.js';
import { L, EN } from './i18n.js';
import * as M from './me.js';
import * as FP from './fahrplan.js';
import * as XP from './xp.js';
import { CREW } from './duellcrew.js';
import { figFace, myFigNow } from './duellkern.js';

export const SLOT_SVG = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="13" y="4" width="32" height="11" rx="5.5" fill="#ff5d7a"/><rect x="17" y="7" width="24" height="5" rx="2.5" fill="#fff" opacity=".9"/><rect x="7" y="13" width="44" height="47" rx="10" fill="#fff"/><rect x="11" y="20" width="36" height="21" rx="5" fill="#1d3aa6"/><g class="c2-r"><rect x="14" y="23" width="9" height="15" rx="2.5" fill="#fff"/><rect x="24.5" y="23" width="9" height="15" rx="2.5" fill="#fff"/><rect x="35" y="23" width="9" height="15" rx="2.5" fill="#fff"/><circle cx="18.5" cy="30.5" r="2.6" fill="#ff5d7a"/><path d="M29 27.6l1 2.1 2.3.3-1.7 1.6.4 2.3-2-1.1-2 1.1.4-2.3-1.7-1.6 2.3-.3z" fill="#2f6fe8"/><circle cx="39.5" cy="30.5" r="2.6" fill="#22c55e"/></g><rect x="14" y="46" width="30" height="7" rx="3.5" fill="#dfe8ff"/><g class="c2-lever"><path d="M51 36h5V19" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="56" cy="15" r="5" fill="#ff5d7a"/></g></svg>';
const dkey = (d = new Date()) => d.toLocaleDateString('sv-SE');
const hash = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const rng = s => { let x = hash(s) || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
const tr = (e, d) => { try { window.BM && window.BM.track(e, d); } catch (x) {} };
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const ST = 'bm.tdu', R = 3, Q = 3, N = R * Q;

// ---------- Der Herausforderer des Tages (für alle gleich) ----------
const tagNr = tag => Math.floor(Date.parse(tag + 'T12:00:00Z') / 864e5);
// Wahrscheinlichkeit für 0/1/2/3 richtige pro Runde je nach Stärke: stark, aber schlagbar
const W = { 1: [.06, .3, .46, .18], 2: [.03, .18, .5, .29], 3: [.02, .1, .46, .42] };
export function tagesGegner(tag = dkey()) {
  const ids = Object.keys(CREW), n = tagNr(tag);
  const id = ids[((n * 5 + 3) % ids.length + ids.length) % ids.length];
  return Object.assign({ id, st: [2, 3, 1, 2, 3, 2, 1][((n % 7) + 7) % 7] }, CREW[id]);
}
const sterne = n => h('span', { class: 'td-st', 'aria-label': L(`Stärke ${n} von 3`, `Strength ${n} of 3`) }, [1, 2, 3].map(k => h('i', { class: k <= n ? 'on' : '' })));
const staerkeWort = n => [L('Schlagbar', 'Beatable'), L('Stark', 'Strong'), L('Sehr stark', 'Very strong')][n - 1];
// Richtig/falsch des Gegners pro Frage: pro Runde wird ausgewürfelt, wie viele er richtig hat, dann welche
function gegnerRichtig(tag, g) {
  const out = [];
  for (let r = 0; r < R; r++) {
    const rn = rng(tag + ':' + g.id + ':' + r); let u = rn(), n = 0; const w = W[g.st]; while (n < 3 && u > w[n]) { u -= w[n]; n++; }
    const idx = [0, 1, 2].map(k => [rn(), k]).sort((a, b) => a[0] - b[0]).slice(0, n).map(x => x[1]);
    for (let k = 0; k < Q; k++) out.push(idx.includes(k));
  }
  return out;
}

// ---------- Themen: aus deinem Lernplan, sonst aus allen (wie beim Tagesquiz) ----------
const THS = 'bm.fdtTh';
const themenZuletzt = tag => new Set((ls.get(THS, []) || []).filter(x => x.d < tag && x.d >= dkey(new Date(Date.now() - 21 * 864e5))).map(x => x.t));
const merkeThemen = (tag, themen) => { try { const s2 = (ls.get(THS, []) || []).filter(x => x.d !== tag); themen.filter(Boolean).forEach(t => s2.push({ t, d: tag })); ls.set(THS, s2.slice(-80)); } catch (e) {} };
const fuerHeute = (arr, tag, key, salz = 0) => { if (!arr.length) return null; const z = themenZuletzt(tag); const frei = arr.filter(x => !z.has(key(x))); const l = frei.length ? frei : arr; return l[(tagNr(tag) * 7 + salz) % l.length]; };
function waehle(tag) {
  for (const f of (M.getMe().faecher || []).filter(x => x.klausur && x.klausur >= tag).sort((a, b) => (a.klausur < b.klausur ? -1 : 1))) {
    const P = FP.planFuer(f); if (!P) continue;
    const pool = P.themen.filter(t => t.t && P.done.has(t.s));
    const t = pool.length ? fuerHeute(pool, tag, x => x.t) : P.heute.find(x => x.t) || fuerHeute(P.themen.filter(x => x.t), tag, x => x.t);
    if (t) return { t, f };
  }
  const alle = Object.values(FP.katalog()).flatMap(b => b.themen || []).filter(x => x.t);
  return alle.length ? { t: fuerHeute(alle, tag, x => x.t), f: null } : null;
}
const lade = async t => { const u = p => fetch(`/tutor/data/${p}/${encodeURIComponent(t.t)}.json?v=1`).then(r => { if (!r.ok) throw 0; return r.json(); });
  try { const j = await (EN ? u('mc-en').catch(() => u('mc')) : u('mc')); return (Array.isArray(j) ? j : []).filter(q => q && q[0] && Array.isArray(q[1]) && q[1].length >= 2); } catch (e) { return []; } };
// Drei Runden-Themen + Reserve-Thema (für Ersatzfragen), für den Tag fest
async function themenDesTages(tag) {
  await FP.ladeThemen();
  const w = waehle(tag); if (!w) return null;
  const kat = FP.katalog(), bereich = Object.values(kat).find(b => (b.themen || []).some(x => x.s === w.t.s));
  const andere = ((bereich && bereich.themen) || []).filter(x => x.t && x.s !== w.t.s);
  const alle = Object.values(kat).flatMap(b => b.themen || []).filter(x => x.t && x.s !== w.t.s);
  const liste = [w.t];
  for (const [arr, salz] of [[andere, 3], [andere, 11], [alle, 5], [alle, 17], [alle, 23]]) { const t = fuerHeute(arr.filter(x => !liste.some(y => y.s === x.s)), tag, x => x.t, salz); if (t) liste.push(t); if (liste.length >= R + 1) break; }
  return { w, themen: liste };
}

// ---------- Stil ----------
const CSS = `
.td{position:relative;display:grid;gap:14px;padding:18px;border-radius:24px;background:var(--panel);border:1px solid var(--line);color:var(--ink);box-shadow:0 18px 40px -30px rgba(20,10,60,.55);text-align:left;overflow:hidden;-webkit-user-select:none;user-select:none}
.td-h{display:flex;align-items:center;gap:8px;font:600 11.5px/1 var(--mono,ui-monospace,monospace);letter-spacing:.16em;text-transform:uppercase;color:#a86f05;padding-right:44px}
.td-h .ico{width:15px;height:15px}
.td-i{all:unset;text-transform:none;cursor:pointer;display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:var(--panel2,#f4f4f5);color:var(--ink2);font:800 11px/1 var(--sans);letter-spacing:0}
.td-sb{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;padding:14px 12px 12px;border-radius:20px;color:#fff;background:radial-gradient(120% 120% at 50% 0%,#f2b733 0%,#c98a06 48%,#6b4300 100%)}
.td-p{display:grid;justify-items:center;gap:6px;min-width:0}
.td-f{width:78px;aspect-ratio:1}
.td-f.fz-marie{margin-bottom:6px}
.td-p b{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:4px 11px;border-radius:999px;background:rgba(255,255,255,.16);font:800 13px/1.1 var(--sans)}
.td-p.me b{background:#fff;color:#3b22a8}
.td-dots{display:flex;gap:7px}
.td-dots span{display:flex;gap:3px}
.td-dots i{width:9px;height:9px;border-radius:50%;background:rgba(255,255,255,.22)}
.td-dots i.ok{background:#4ade80}.td-dots i.no{background:#f87171}.td-dots i.cur{box-shadow:0 0 0 2px #ffd23f}
.td-mid{display:grid;justify-items:center;gap:6px}
.td-rd{padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.16);font:750 11px/1 var(--sans);letter-spacing:.06em;text-transform:uppercase;white-space:nowrap}
.td-sc{font:900 38px/1 var(--sans);letter-spacing:-.04em;font-variant-numeric:tabular-nums;display:flex;gap:6px;align-items:center}
.td-sc i{font-style:normal;opacity:.55;font-size:.6em}
.td-st{display:inline-flex;gap:3px}
.td-st i{width:13px;height:13px;background:rgba(255,255,255,.3);-webkit-mask:var(--star) center/contain no-repeat;mask:var(--star) center/contain no-repeat}
.td-st i.on{background:#ffd23f}
.td{--star:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z'/%3E%3C/svg%3E")}
.td-b{display:grid;gap:12px}
.td-in{display:grid;gap:10px;justify-items:start}
.td-in h3{margin:0;font:850 clamp(21px,3vw,26px)/1.15 var(--sans);letter-spacing:-.02em;text-wrap:balance}
.td-in h3 em{font-style:normal;color:#a86f05}
.td-in p{margin:0;color:var(--ink2);line-height:1.5;font-size:14.5px}
.td-meta{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.td-chip{display:inline-flex;align-items:center;gap:6px;padding:6px 11px;border-radius:999px;background:var(--panel2,#f4f4f5);border:1px solid var(--line);font:700 12.5px/1.2 var(--sans);color:var(--ink2)}
.td-chip.str{background:#6b4300;border-color:#6b4300;color:#fff}
.td-prize{display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;padding:10px 14px;border-radius:16px;background:linear-gradient(110deg,#fff7db,#ffe9b0);border:1px solid #f5d27a;color:#5a3300;font:700 13.5px/1.35 var(--sans)}
.td-prize svg{width:40px;height:40px;flex:none}
.td-go{display:inline-flex;align-items:center;justify-content:center;gap:10px;height:54px;padding:0 26px;border:0;border-radius:999px;cursor:pointer;color:#2b1a00;background:linear-gradient(110deg,#f7c948,#f59e0b);font:850 17px/1 var(--sans);box-shadow:0 16px 28px -14px rgba(245,158,11,.9),inset 0 -3px 0 rgba(0,0,0,.1);transition:transform .15s,filter .15s;text-decoration:none}
.td-go:hover{transform:translateY(-2px);filter:brightness(1.04)}
.td-go .ico{width:18px;height:18px}
.td-go.purple{color:#fff;background:linear-gradient(110deg,#f2b733,#a86f05);box-shadow:0 16px 28px -14px rgba(201,138,6,.75),inset 0 -3px 0 rgba(0,0,0,.12)}
.td-lk{display:inline-flex;align-items:center;gap:6px;color:#a86f05;font:750 14px/1.2 var(--sans);text-decoration:none}
.td-lk:hover{text-decoration:underline}.td-lk .ico{width:15px;height:15px}
.td-qh{display:flex;align-items:center;justify-content:space-between;gap:10px;font:750 12.5px/1.2 var(--sans);color:var(--mute)}
.td-q{margin:0;padding:16px 18px;border-radius:18px;background:linear-gradient(160deg,#f6f3ff,#ece6ff);color:#1d1442;font:750 17.5px/1.4 var(--sans)}
.td-time{position:relative;height:8px;border-radius:999px;background:var(--panel2,#eeeaf8);overflow:hidden}
.td-time b{position:absolute;inset:0;transform-origin:left;background:linear-gradient(90deg,#f2b733,#a86f05);border-radius:inherit}
.td-time.hot b{background:linear-gradient(90deg,#fb923c,#dc2626)}
.td-time.aus{opacity:.35}
.td-o{display:grid;gap:9px}
.td-ob{position:relative;display:grid;grid-template-columns:auto 1fr;align-items:center;gap:12px;min-height:52px;padding:10px 14px;border:1.5px solid var(--line);border-radius:16px;background:var(--panel);color:var(--ink);font:650 15px/1.35 var(--sans);text-align:left;cursor:pointer;transition:border-color .15s,background .15s,transform .15s}
.td-ob:hover:not(:disabled){border-color:#f2b733;transform:translateY(-1px)}
.td-ob .k{display:grid;place-items:center;width:30px;height:30px;border-radius:10px;background:var(--panel2,#f4f4f5);font:800 13px/1 var(--sans);color:#a86f05}
.td-ob.ok{border-color:#22c55e;background:#effdf4}.td-ob.ok .k{background:#22c55e;color:#fff}
.td-ob.no{border-color:#ef4444;background:#fef2f2}.td-ob.no .k{background:#ef4444;color:#fff}
.td-ob:disabled{cursor:default}
.td-ob.dim{opacity:.55}
.td-ob.has-badge{padding-right:96px}
.td-bd{position:absolute;top:50%;display:grid;place-items:center;width:38px;height:38px;margin-top:-19px;border-radius:50%;background:#fff;border:2px solid #f2b733;box-shadow:0 6px 14px -8px rgba(120,80,0,.5);animation:tdpop .35s cubic-bezier(.16,1,.3,1) both}
.td-bd.me{right:10px;border-color:#2563eb}.td-bd.op{right:10px;border-color:#f59e0b}
.td-bd > div{width:34px;height:34px}
@keyframes tdpop{from{transform:scale(.3);opacity:0}}
.td-fb{display:grid;gap:10px}
.td-vd{display:flex;flex-wrap:wrap;gap:8px}
.td-vd span{display:inline-flex;align-items:center;gap:6px;padding:6px 11px;border-radius:999px;font:750 13px/1.2 var(--sans)}
.td-vd .ok{background:#dcfce7;color:#15803d}.td-vd .no{background:#fee2e2;color:#b91c1c}
.td-why{font-size:14px;color:var(--ink2);line-height:1.5}
.td-why summary{cursor:pointer;font-weight:750;color:#a86f05}
.td-why p{margin:6px 0 0}
.td-rb{display:grid;justify-items:center;gap:10px;padding:16px;border-radius:18px;background:var(--panel2,#f6f6f7);text-align:center}
.td-rb small{font:700 12px/1 var(--sans);letter-spacing:.1em;text-transform:uppercase;color:var(--mute)}
.td-rb b{font:900 28px/1 var(--sans);letter-spacing:-.03em}
.td-end{display:grid;justify-items:center;gap:12px;text-align:center;padding:6px 0 4px}
.td-end h3{margin:0;font:900 clamp(28px,4.5vw,36px)/1.05 var(--sans);letter-spacing:-.03em}
.td-end.win h3{color:#16a34a}.td-end.lost h3{color:#dc2626}
.td-end p{margin:0;max-width:44ch;color:var(--ink2);line-height:1.5}
.td-ee{padding:6px 14px;border-radius:999px;background:var(--panel2,#f4f4f5);font:800 12.5px/1 var(--sans);letter-spacing:.06em;text-transform:uppercase;color:var(--mute)}
.td-end.win .td-ee{background:#dcfce7;color:#15803d}.td-end.lost .td-ee{background:#fee2e2;color:#b91c1c}
.td-ers{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;width:100%}
.td-er{position:relative;overflow:hidden;display:grid;gap:4px;justify-items:start;padding:12px 14px;border-radius:18px;color:#fff;text-align:left;background:linear-gradient(150deg,var(--c),var(--c2));animation:tdrk .5s cubic-bezier(.16,1,.3,1) calc(var(--i) * 110ms + 200ms) both}
.td-er small{font:750 11px/1 var(--sans);letter-spacing:.12em;text-transform:uppercase;opacity:.8}
.td-ert{font:700 13px/1.25 var(--sans);opacity:.95;display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}
.td-er b{font:900 30px/1 var(--sans);letter-spacing:-.03em}
.td-erd{display:grid;gap:4px}.td-erd span{display:flex;gap:4px}.td-erd i{width:10px;height:10px;border-radius:50%;background:rgba(255,255,255,.35)}.td-erd i.ok{background:#4ade80}.td-erd i.no{background:#fca5a5}
.td-er em{font-style:normal;font:800 11.5px/1 var(--sans);padding:4px 8px;border-radius:999px;background:rgba(0,0,0,.22)}
.td-er.du em{background:#ffd23f;color:#3b1600}
.td-es{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;width:100%}
.td-es > div{display:grid;gap:4px;justify-items:center;padding:12px 8px;border-radius:16px;background:var(--panel2,#f6f6f7);border:1px solid var(--line)}
.td-es b{font:900 22px/1 var(--sans);letter-spacing:-.02em;color:var(--ink)}
.td-es b.st i{background:#d6d0ea}.td-es b.st i.on{background:#f59e0b}
.td-es b.st .td-st i{width:15px;height:15px}
.td-es small{font:650 12px/1.2 var(--sans);color:var(--mute)}
.td-fb > .td-go{margin-left:auto}
@media (max-width:900px){.td-ers{grid-template-columns:1fr}.td-er{grid-template-columns:auto 1fr auto;align-items:center;gap:8px}.td-er .td-erd,.td-er em{display:none}.td-es{grid-template-columns:repeat(2,1fr)}}
.td-btns{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;width:100%}
.td-btns .td-go{flex:1 1 260px;max-width:340px;white-space:nowrap}
.td-end > .td-ers,.td-end > .td-es{justify-self:stretch}
.td-go.ghost{color:#9a6704;background:var(--panel);border:2px solid #f3d27a;box-shadow:none}
.td-go.ghost:hover{background:#f5f3ff}
:root[data-theme="dark"] .td-go.ghost{color:#f3d27a;border-color:#a86f05}
.td-lnks{display:flex;flex-wrap:wrap;justify-content:center;gap:10px 20px}
.td-warn{display:grid;justify-items:center;gap:10px;padding:8px 4px;text-align:center}
.td-warn .wi{display:grid;place-items:center;width:58px;height:58px;border-radius:18px;color:#fff;background:linear-gradient(135deg,#fb923c,#dc2626)}
.td-warn .wi .ico{width:28px;height:28px}
.td-warn small{font:800 12px/1 var(--sans);letter-spacing:.12em;text-transform:uppercase;color:#dc2626}
.td-warn h3{margin:0;font:850 22px/1.2 var(--sans)}
.td-warn p{margin:0;max-width:44ch;color:var(--ink2);line-height:1.5}
.td-burst{position:absolute;left:50%;top:30%;pointer-events:none}
.td-burst i{position:absolute;width:8px;height:12px;border-radius:2px;background:hsl(calc(var(--h)*60 + 40),90%,60%);animation:tdb 1.2s cubic-bezier(.16,1,.3,1) forwards;transform:translate(0,0)}
@keyframes tdb{to{transform:translate(var(--x),var(--y)) rotate(var(--r));opacity:0}}
:root[data-theme="dark"] .td-q{background:linear-gradient(160deg,#241c45,#1a1433);color:#f2eeff}
:root[data-theme="dark"] .td-ob.ok{background:#0f2a1a}:root[data-theme="dark"] .td-ob.no{background:#2a1212}
:root[data-theme="dark"] .td-prize{background:linear-gradient(110deg,#3a2c08,#4a3409);border-color:#7a5a14;color:#ffe7a8}
:root[data-theme="dark"] .td-bd{background:#1b1a22}
.h5-mod.td-mod{width:min(1180px,100%);height:min(820px,calc(100dvh - 32px));max-height:none;overflow:hidden;border-radius:30px;background:var(--panel)}
.h5-mod.td-mod > .fdt-slot{height:100%}
.td-stt{display:none}
.td-main{position:relative;display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0}
.td-fb{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;position:relative}
.td-vd .rd{background:#fef3c7;color:#9a6704}
.td-why{position:relative}
.td-why summary{display:inline-flex;align-items:center;gap:4px;padding:6px 12px;border-radius:999px;background:var(--panel2,#f4f4f5);font:750 13px/1.2 var(--sans);list-style:none}
.td-why summary::-webkit-details-marker{display:none}
.td-why[open] p{position:absolute;left:0;bottom:calc(100% + 8px);z-index:6;width:min(520px,80vw);margin:0;padding:14px 16px;border-radius:16px;background:var(--panel);border:1px solid var(--line);box-shadow:0 20px 40px -20px rgba(20,10,60,.5);font-size:14.5px;line-height:1.5;color:var(--ink)}
.td-mod .td{height:100%;box-sizing:border-box;border:0;border-radius:0;padding:0;gap:0;box-shadow:none;grid-template-columns:minmax(300px,.38fr) 1fr;grid-template-rows:1fr;display:grid}
.td-mod .td-sb{border-radius:0;grid-template-columns:1fr;grid-template-rows:auto 1fr auto 1fr;align-content:stretch;align-items:center;justify-items:center;padding:26px 20px;gap:8px}
.td-mod .td-stt{display:flex;align-items:center;gap:8px;align-self:start;font:700 12px/1 var(--mono,ui-monospace,monospace);letter-spacing:.18em;text-transform:uppercase;color:rgba(255,255,255,.85)}
.td-mod .td-stt .ico{width:16px;height:16px}
.td-mod .td-p{gap:8px}
.td-mod .td-f,.td-mod .td.gross .td-f{width:clamp(110px,15vh,160px)}
.td-mod .td-p b{font-size:15px;padding:6px 14px}
.td-mod .td-dots i{width:11px;height:11px}
.td-mod .td-mid{gap:10px}
.td-mod .td-sc{font-size:clamp(48px,8vh,72px);text-shadow:0 8px 24px rgba(0,0,0,.25)}
.td-mod .td-rd{font-size:12.5px;padding:6px 12px}
.td-mod .td.gross .td-sc{display:none}
.td-mod .td-vs{width:64px;height:64px;font-size:22px}
.td-mod .td-main{padding:22px 30px 24px;gap:14px;overflow:hidden}
.td-mod .td-h{padding-right:44px;min-height:34px}
.td-mod .td-h .td-hl{display:none}
.td-mod .td-main > .td-b{flex:1;min-height:0;display:flex;flex-direction:column;gap:14px;overflow:auto}
.td-mod .td-main > .td-b > .td-b{flex:1;display:flex;flex-direction:column;gap:14px;min-height:0}
.td-mod .td-qh{font-size:14px}
.td-mod .td-q{font-size:clamp(19px,2.8vh,25px);line-height:1.35;padding:22px 26px;border-radius:22px;letter-spacing:-.01em}
.td-mod .td-time{height:10px}
.td-mod .td-o{gap:12px}
.td-mod .td-ob{min-height:clamp(56px,8vh,70px);font-size:clamp(15.5px,2.1vh,18px);padding:10px 18px;border-radius:18px;border-width:2px}
.td-mod .td-ob .k{width:38px;height:38px;border-radius:12px;font-size:15px}
.td-mod .td-bd{width:46px;height:46px;margin-top:-23px}.td-mod .td-bd > div{width:42px;height:42px}
.td-mod .td-bd.op.two{right:62px!important}
.td-mod .td-ob.has-badge{padding-right:116px}
.td-mod .td-fb{margin-top:auto}
.td-mod .td-fb .td-go{height:56px;padding:0 30px;font-size:17px}
.td-mod .td-in{gap:14px;align-content:center;flex:1}
.td-mod .td-in h3{font-size:clamp(26px,3.8vh,36px)}
.td-mod .td-in p{font-size:16px}
.td-mod .td-bub{justify-self:start;font-size:16px;padding:14px 18px;border-radius:18px}
.td-mod .td-bub::before{display:none}
.td-mod .td-rk{padding:16px 18px 18px;min-height:96px}
.td-mod .td-rk b{font-size:38px}
.td-mod .td-rk span{font-size:14.5px}
.td-mod .td-end{flex:1;align-content:center;gap:14px}
.td-mod .td-end h3{font-size:clamp(34px,6vh,54px)}
.td-mod .td-end p{font-size:17px}
.td-mod .td-end .td-go{width:min(420px,100%)}
.td-mod .td-warn{flex:1;align-content:center}
.td-mod .td-spl{left:30px;right:30px;top:76px;bottom:24px;min-height:0}
.td-mod .td-spl b{font-size:clamp(34px,6vh,52px)}
@media (max-width:900px){
  .h5-bg:has(.td-mod){padding:0}
  .h5-mod.td-mod{width:100%;height:100dvh;border-radius:0}
  .td-mod .td{grid-template-columns:1fr;grid-template-rows:auto 1fr}
  .td-mod .td-sb{grid-template-columns:1fr auto 1fr;grid-template-rows:auto;padding:14px 12px 12px;gap:6px}
  .td-mod .td-stt{display:none}
  .td-mod .td-f,.td-mod .td.gross .td-f{width:74px}
  .td-mod .td-sc{font-size:38px}
  .td-mod .td-vs{width:46px;height:46px;font-size:17px}
  .td-mod .td-p b{font-size:13px;padding:4px 10px;max-width:120px}
  .td-mod .td-dots i{width:7px;height:7px}
  .td-mod .td-main{padding:12px 14px 14px;gap:10px}
  .td-mod .td-q{font-size:17px;padding:14px 16px}
  .td-mod .td-ob{min-height:52px;font-size:15px;padding:8px 12px}
  .td-mod .td-ob .k{width:32px;height:32px}
  .td-mod .td-fb .td-go{width:100%;height:52px}
  .td-mod .td-spl{left:14px;right:14px;top:60px;bottom:14px}
  .td-mod .td-in h3{font-size:24px}
  .td-mod .td-rds{grid-template-columns:1fr}
  .td-mod .td-rk{min-height:0;grid-template-columns:auto auto 1fr;align-items:center;gap:10px;padding:10px 14px}
  .td-mod .td-rk b{font-size:24px}
  .td-mod .td-bub{border-radius:16px}.td-mod .td-bub::before{display:none}
}
.td-h .td-ton{margin-left:auto}
.td-ton{all:unset;cursor:pointer;display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:var(--panel2,#f4f4f5);color:#a86f05}
.td-ton svg{width:18px;height:18px}
.h5-mod .td-h{padding-right:44px}
.td-sb{position:relative;overflow:hidden;isolation:isolate}
.td-sb::before{content:"";position:absolute;inset:-40%;z-index:-1;background:conic-gradient(from 0deg,transparent 0 20%,rgba(255,255,255,.12) 25%,transparent 30% 70%,rgba(255,255,255,.1) 75%,transparent 80%);animation:tdrot 14s linear infinite}
@keyframes tdrot{to{transform:rotate(360deg)}}
.td.gross .td-sb{padding:22px 12px 16px}
.td.gross .td-f{width:122px}
.td-f{transition:width .45s cubic-bezier(.16,1,.3,1)}
.td-vs{position:relative;display:grid;place-items:center;width:46px;height:46px;border-radius:50%;background:linear-gradient(160deg,#ffe066,#ff9a1f);color:#3b1600;font:900 17px/1 var(--sans);border:3px solid #fff}
.td-vs::after{content:"";position:absolute;inset:-14px;z-index:-1;border-radius:50%;background:radial-gradient(closest-side,rgba(255,214,90,.55),rgba(255,214,90,0));animation:tdglow 2s ease-in-out infinite}
@keyframes tdglow{0%,100%{opacity:.35;transform:scale(.85)}50%{opacity:1;transform:scale(1.1)}}
.td-blitz{position:absolute;top:50%;width:34px;height:4px;margin-top:-2px;border-radius:4px;background:linear-gradient(90deg,transparent,#ffe066);opacity:0;transform:scaleX(.18);will-change:transform,opacity}
.td-blitz.l{right:100%;transform-origin:right}.td-blitz.r{left:100%;transform-origin:left;background:linear-gradient(270deg,transparent,#ffe066)}
.td.gross .td-blitz{animation:tdblitz 2s ease-in-out infinite}
@keyframes tdblitz{0%,60%,100%{opacity:0;transform:scaleX(.18)}70%{opacity:1;transform:scaleX(1)}85%{opacity:.4}}
.td:not(.gross) .td-vs{display:none}
.td.gross .td-sc{display:none}
.td-sc span{display:inline-block}
.td-sc span.bump{animation:tdbump .5s cubic-bezier(.3,1.6,.5,1)}
@keyframes tdbump{40%{transform:scale(1.45);color:#ffe066}}
.td-bub{position:relative;justify-self:end;max-width:min(420px,92%);margin-top:-2px;padding:11px 15px;border-radius:16px 4px 16px 16px;background:#fff;border:2px solid #1a181c;color:#1a181c;font:650 14.5px/1.4 var(--sans);box-shadow:0 10px 22px -16px rgba(20,10,60,.6);min-height:20px}
.td-bub::before{content:"";position:absolute;right:28px;top:-10px;width:16px;height:16px;background:#fff;border-left:2px solid #1a181c;border-top:2px solid #1a181c;transform:rotate(45deg)}
.td-bub b{margin-right:6px;color:#a86f05;font-weight:850}
.td-in{justify-items:stretch}
.td-in h3{margin-top:4px}
.td-rds{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.td-rk{position:relative;overflow:hidden;display:grid;gap:2px;padding:12px 14px 14px;border-radius:18px;color:#fff;background:linear-gradient(150deg,var(--c),var(--c2));box-shadow:0 12px 22px -16px var(--c2);animation:tdrk .5s cubic-bezier(.16,1,.3,1) calc(var(--i) * 90ms + 150ms) both}
.td-rk::after{content:"";position:absolute;right:-22px;bottom:-30px;width:80px;height:80px;border-radius:50%;background:rgba(255,255,255,.12)}
.td-rk small{font:750 11px/1 var(--sans);letter-spacing:.12em;text-transform:uppercase;opacity:.8}
.td-rk b{font:900 30px/1 var(--sans)}
.td-rk span{font:700 13px/1.3 var(--sans)}
@keyframes tdrk{from{opacity:0;transform:translateY(14px) scale(.96)}}
.td-prize{display:flex;align-items:center;gap:14px}
.td-prize > span:last-child{display:grid;gap:2px}
.td-prize b{font:850 15px/1.25 var(--sans)}
.td-prize small{font:600 12.5px/1.35 var(--sans);opacity:.85}
.td-reel{display:flex;gap:4px;padding:5px;border-radius:12px;background:#1d3aa6;flex:none}
.td-reel i{display:grid;place-items:center;width:40px;height:40px;border-radius:8px;background:#fff;overflow:hidden}
.td-reel img{width:32px;height:32px;object-fit:contain}
.td-reel.roll img{animation:tdroll .4s ease-in-out}
.td-reel.roll i:nth-child(2) img{animation-delay:.06s}.td-reel.roll i:nth-child(3) img{animation-delay:.12s}
@keyframes tdroll{0%{transform:none}45%{transform:translateY(-130%);opacity:.2}55%{transform:translateY(130%);opacity:.2}100%{transform:none}}
.td-go.gross{width:100%;height:60px;font-size:18px;position:relative;overflow:hidden}
.td-go.gross::after{content:"";position:absolute;top:0;bottom:0;width:30%;left:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent);transform:translate3d(-140%,0,0) skewX(-20deg);will-change:transform;pointer-events:none;animation:tdshine 2.6s ease-in-out infinite}
@keyframes tdshine{0%,55%{transform:translate3d(-140%,0,0) skewX(-20deg)}100%{transform:translate3d(440%,0,0) skewX(-20deg)}}
.td.splash .td-b{opacity:0}
.td-spl{position:absolute;left:18px;right:18px;bottom:18px;top:auto;min-height:190px;display:grid;place-content:center;justify-items:center;gap:6px;border-radius:22px;color:#fff;background:linear-gradient(140deg,var(--c),var(--c2));box-shadow:0 20px 40px -24px var(--c2);animation:tdspl .5s cubic-bezier(.16,1,.3,1) both;z-index:5;text-align:center}
.td-spl small{font:800 12px/1 var(--sans);letter-spacing:.18em;text-transform:uppercase;opacity:.85}
.td-spl b{font:900 clamp(26px,5vw,36px)/1.1 var(--sans);letter-spacing:-.03em;padding:0 12px;animation:tdsplb .6s cubic-bezier(.3,1.5,.5,1) .1s both}
.td-spl span{padding:5px 12px;border-radius:999px;background:rgba(0,0,0,.2);font:800 14px/1 var(--sans)}
.td-spl.aus{animation:tdsplo .3s ease-in forwards}
@keyframes tdspl{from{opacity:0;transform:scale(.85) rotate(-2deg)}}
@keyframes tdsplb{from{opacity:0;transform:translateY(16px) scale(.8)}}
@keyframes tdsplo{to{opacity:0;transform:scale(1.06)}}
.td-sek{font-variant-numeric:tabular-nums;font-weight:800}
.td-sek.hot{color:#dc2626;animation:tdpuls .5s ease-in-out infinite alternate}
.td-time.hot{animation:tdpuls .5s ease-in-out infinite alternate}
@keyframes tdpuls{to{transform:scale(1.04)}}
.td-ob{animation:tdob .4s cubic-bezier(.16,1,.3,1) calc(var(--i) * 70ms) both}
@keyframes tdob{from{opacity:0;transform:translateY(10px)}}
.td-ob.no{animation:tdshake .4s}
@keyframes tdshake{20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}
.td-ob.ok{animation:tdokp .45s cubic-bezier(.3,1.6,.5,1)}
@keyframes tdokp{40%{transform:scale(1.03)}}
.td-denkt{display:flex;align-items:center;gap:10px;justify-content:center;font:700 13px/1.2 var(--sans);color:var(--mute);opacity:0;height:0;overflow:hidden;transition:opacity .2s}
.td-denkt.an{opacity:1;height:22px}
.td-denkt span{display:flex;gap:4px}
.td-denkt i{width:7px;height:7px;border-radius:50%;background:#f59e0b;animation:tddot 1s ease-in-out infinite}
.td-denkt i:nth-child(2){animation-delay:.15s}.td-denkt i:nth-child(3){animation-delay:.3s}
@keyframes tddot{50%{transform:translateY(-5px);opacity:.5}}
.td-wn{display:flex;gap:6px}.td-wn i{width:30px;height:8px;border-radius:999px;background:var(--line)}.td-wn i.on{background:#dc2626}
.td-bd.op.two{right:52px!important}
.td.ende.sieg .td-sb{background:radial-gradient(120% 120% at 50% 0%,#4ade80 0%,#16a34a 45%,#0f5a2c 100%)}
.td.ende.nied .td-sb{background:radial-gradient(120% 120% at 50% 0%,#f2b733 0%,#9a6704 48%,#4a2f00 100%)}
.td-end h3{animation:tdsplb .6s cubic-bezier(.3,1.5,.5,1) both}
/* Karte oben rechts auf Heute */
.tk{position:relative;overflow:hidden;isolation:isolate;display:flex;flex-direction:column;gap:10px;padding:18px;border-radius:var(--h5-r,26px);color:#fff;cursor:pointer;background:radial-gradient(130% 90% at 50% 0%,#f2b733 0%,#c98a06 45%,#4a2f00 100%);box-shadow:0 22px 44px -26px rgba(40,20,120,.8);transition:transform .18s;outline:none}
.tk:hover,.tk:focus-visible{transform:translateY(-3px)}
.tk::before{content:"";position:absolute;inset:-40%;z-index:-1;background:conic-gradient(from 0deg,transparent 0 20%,rgba(255,255,255,.1) 25%,transparent 30% 70%,rgba(255,255,255,.08) 75%,transparent 80%);animation:tdrot 16s linear infinite}
.tk::after{content:"";position:absolute;right:-90px;bottom:-110px;width:260px;height:260px;border-radius:50%;z-index:-1;background:radial-gradient(closest-side,rgba(255,214,90,.3),transparent)}
.tk-top{display:flex;align-items:center;justify-content:space-between;gap:8px}
.tk-eye{display:inline-flex;align-items:center;gap:8px;font:700 11.5px/1 var(--mono,ui-monospace,monospace);letter-spacing:.16em;text-transform:uppercase;color:rgba(255,255,255,.9)}
.tk-eye i{position:relative;width:8px;height:8px;border-radius:50%;background:#4ade80}
.tk-eye i::after{content:"";position:absolute;inset:-4px;border-radius:50%;border:2px solid #4ade80;animation:tkpuls 1.8s ease-out infinite}
@keyframes tkpuls{0%{transform:scale(.5);opacity:1}100%{transform:scale(1.7);opacity:0}}
.tk-st{display:inline-flex;padding:5px 8px;border-radius:999px;background:rgba(0,0,0,.22)}
.tk-st span{display:inline-flex;gap:2px}
.tk-st i{width:12px;height:12px;background:rgba(255,255,255,.3);-webkit-mask:var(--star) center/contain no-repeat;mask:var(--star) center/contain no-repeat}
.tk-st i.on{background:#ffd23f}
.tk{--star:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z'/%3E%3C/svg%3E")}
.tk-stage{position:relative;display:grid;place-items:center;margin:-4px 0 -6px}
.tk-f{position:relative;z-index:1;width:150px}
.tk-tro{position:absolute;left:50%;top:50%;width:210px;height:210px;transform:translate(-50%,-50%);color:#fff;opacity:.13;pointer-events:none}
.tk-tro svg{width:100%;height:100%}
.tk-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.tk-stats span{display:grid;justify-items:center;gap:2px;padding:7px 4px;border-radius:12px;background:rgba(0,0,0,.18);font:650 10.5px/1.15 var(--sans);color:rgba(255,255,255,.8);text-align:center}
.tk-stats b{font:900 17px/1 var(--sans);color:#fff}
.tk-bub{position:absolute;left:-4px;top:6px;max-width:58%;padding:7px 10px;border-radius:12px 12px 12px 3px;background:#fff;color:#1a181c;border:2px solid #1a181c;font:700 11.5px/1.3 var(--sans);transform:rotate(-3deg);box-shadow:0 8px 16px -10px rgba(0,0,0,.6);animation:tkbub 4s ease-in-out infinite}
@keyframes tkbub{0%,100%{transform:rotate(-3deg) translateY(0)}50%{transform:rotate(-2deg) translateY(-3px)}}
.tk-n{display:grid;gap:3px;text-align:center}
.tk-n b{font:900 22px/1.1 var(--sans);letter-spacing:-.02em;text-wrap:balance}
.tk-n small{font:600 12.5px/1.3 var(--sans);color:rgba(255,255,255,.82)}
.tk-pz{display:flex;align-items:center;gap:10px;padding:6px 10px 6px 6px;border-radius:14px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.18);font:750 12.5px/1.25 var(--sans)}
.tk-pz svg{width:34px;height:34px;flex:none}
.tk-go{position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;gap:8px;height:48px;border-radius:999px;color:#2b1a00;background:linear-gradient(110deg,#f7c948,#f59e0b);font:850 16px/1 var(--sans);box-shadow:0 14px 24px -14px rgba(245,158,11,.9),inset 0 -3px 0 rgba(0,0,0,.1)}
.tk-go .ico{width:17px;height:17px}
.tk-go::after{content:"";position:absolute;top:0;bottom:0;width:30%;left:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent);transform:translate3d(-140%,0,0) skewX(-20deg);will-change:transform;pointer-events:none;animation:tdshine 3s ease-in-out infinite}
.tk-go.ghost{color:#fff;background:rgba(255,255,255,.14);box-shadow:none;border:1px solid rgba(255,255,255,.3)}
.tk-go.ghost::after{display:none}
@media (max-width:760px){.tk{display:grid;grid-template-columns:110px 1fr;grid-template-areas:"top top" "stage n" "stage pz" "st st" "go go";align-items:center;gap:8px 12px;padding:16px}.tk-top{grid-area:top}.tk-stage{grid-area:stage;margin:0}.tk-f{width:110px}.tk-n{grid-area:n;text-align:left}.tk-pz{grid-area:pz}.tk-stats{grid-area:st}.tk-go{grid-area:go}.tk-tro{width:130px;height:130px}.tk-n b{font-size:19px}.tk-bub{display:none}}
@media (max-width:600px){.td.gross .td-f{width:92px}.td-rds{grid-template-columns:1fr;gap:6px}.td-rk{grid-template-columns:auto auto 1fr;align-items:center;gap:10px;padding:10px 14px}.td-rk b{font-size:22px}.td-rk span{font-size:13.5px}.td-bub{font-size:13.5px}.td-reel i{width:34px;height:34px}.td-reel img{width:28px;height:28px}}
@media (prefers-reduced-motion:reduce){.td-sb::before,.tk::before,.tk-go::after,.td-go.gross::after{animation:none}}
@media (max-width:600px){.td{padding:14px;gap:12px}.td-f{width:62px}.td-sc{font-size:30px}.td-q{font-size:16px;padding:14px}.td-ob{font-size:14.5px}.td-go{width:100%}.td-dots{gap:5px}.td-dots i{width:7px;height:7px}}
@media (prefers-reduced-motion:reduce){.td *{animation:none!important;transition:none!important}}
`;
let cssOn = false;
const css = () => { if (cssOn) return; cssOn = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); };
// Zeit pro Frage: genug zum Nachdenken, zu knapp, um die Frage nebenbei in eine KI zu kopieren (15–35 s nach Länge)
const sekFuer = (q, o) => Math.max(15, Math.min(35, Math.round(10 + (String(q).length + o.join('').length) / 25)));

// ---------- Stand ----------
const stand = () => { const s = ls.get(ST, null); return s && s.d === dkey() ? s : null; };
export const heuteGespielt = () => { const s = stand(); return !!(s && s.fertig); };
// Kurzer Stand für Karten (Heute): '' = noch nicht gespielt
export function tagesStatus() {
  const s = stand(); if (!s) return '';
  if (!s.fertig) return L('Läuft – weiterspielen', 'In progress – continue');
  return s.erg === 's' ? L(`Gewonnen ${s.me} : ${s.op}`, `Won ${s.me} : ${s.op}`) : s.erg === 'n' ? L(`Verloren ${s.me} : ${s.op}`, `Lost ${s.me} : ${s.op}`) : L(`Unentschieden ${s.me} : ${s.op}`, `Draw ${s.me} : ${s.op}`);
}
function serie() { const d = ls.get('bm.fdtTage', []) || []; let n = 0; const x = new Date(); if (!d.includes(dkey(x))) x.setDate(x.getDate() - 1); while (d.includes(dkey(x))) { n++; x.setDate(x.getDate() - 1); } return n; }

// ---------- Das Spiel ----------
const REEL = ['krone2', 'kopfhoerer2', 'g-herz', 'cowboy', 'g-pilot', 'zylinder', 'muetze2', 'doktorhut2', 'katze', 'g-stern', 'wikinger', 'partyhut', 'n-kette', 'g-ski'].map(f => '/tutor/img/wd/' + f + '.webp?v=1');
const RFARBE = [['#f2b733', '#9a6704'], ['#2f6fd6', '#1d4fa8'], ['#e8772e', '#c2410c']];
export function frageDesTages() {
  css();
  const slot = h('div', { class: 'fdt-slot' });
  (async () => {
    const tag = dkey(), g = tagesGegner(tag);
    const TT = await themenDesTages(tag); if (!TT) return;
    const runden = [];
    for (const t of TT.themen) { if (runden.length >= R + 1) break; const fr = await lade(t); if (fr.length >= Q) runden.push({ t, fr: fr.slice(0, Q) }); }
    if (runden.length < R) return;
    const reserve = runden[R] ? runden[R].fr.map(q => ({ t: runden[R].t, q })) : [];
    const plan = runden.slice(0, R);
    const s = stand() || { d: tag, g: g.id, a: [], e: {}, w: 0 };
    const save = () => { ls.set(ST, s); };
    const opOk = gegnerRichtig(tag, g);
    const meFig = await myFigNow();
    const [{ crewFace, SPRUCH }, TON] = await Promise.all([import('./crewfig.js'), import('./quizton.js')]);
    const frage = i => { const e = s.e[i]; return e != null && reserve[e] ? reserve[e].q : plan[Math.floor(i / Q)].fr[i % Q]; };
    const reihe = (q, i) => q[1].map((o, k) => ({ o, k: hash(tag + ':' + i + ':' + o + k) })).sort((a, b) => a.k - b.k).map(x => x.o);
    const opWahl = (q, i) => { if (opOk[i]) return q[1][0]; const f = q[1].slice(1); return f[hash(tag + g.id + i) % f.length]; };
    const meOk = i => s.a[i] != null && s.a[i] === frage(i)[1][0];
    const punkte = () => { let me = 0, op = 0; for (let i = 0; i < s.a.length; i++) { if (meOk(i)) me++; if (opOk[i]) op++; } return { me, op }; };

    // ----- Bühne: du gegen den Herausforderer -----
    const meF = h('div', { class: 'td-f' }), opF = h('div', { class: 'td-f td-cf' });
    const dMe = h('div', { class: 'td-dots' }), dOp = h('div', { class: 'td-dots' });
    const scMe = h('span', {}, '0'), scOp = h('span', {}, '0'), rd = h('span', { class: 'td-rd' });
    const vs = h('span', { class: 'td-vs' }, h('i', { class: 'td-blitz l' }), 'VS', h('i', { class: 'td-blitz r' }));
    const tafel = h('div', { class: 'td-sb' },
      h('div', { class: 'td-p me' }, meF, h('b', {}, L('Du', 'You')), dMe),
      h('div', { class: 'td-mid' }, rd, h('div', { class: 'td-sc' }, scMe, h('i', {}, ':'), scOp), vs, sterne(g.st)),
      h('div', { class: 'td-p op' }, opF, h('b', {}, g.n), dOp));
    const fMe = figFace(meF, meFig, { follow: true }), fOp = crewFace(opF, g.id, { sofort: true });
    let altP = { me: -1, op: -1 };
    const malTafel = (cur = -1) => {
      const p = punkte();
      if (p.me !== altP.me) { scMe.textContent = String(p.me); if (altP.me >= 0) { scMe.classList.remove('bump'); void scMe.offsetWidth; scMe.classList.add('bump'); } }
      if (p.op !== altP.op) { scOp.textContent = String(p.op); if (altP.op >= 0) { scOp.classList.remove('bump'); void scOp.offsetWidth; scOp.classList.add('bump'); } }
      altP = p;
      const dots = (el, ok) => el.replaceChildren(...[0, 1, 2].map(r => h('span', {}, [0, 1, 2].map(k => { const i = r * Q + k; return h('i', { class: i < s.a.length ? (ok(i) ? 'ok' : 'no') : i === cur ? 'cur' : '' }); }))));
      dots(dMe, meOk); dots(dOp, i => opOk[i]);
      const r = Math.min(R, Math.floor((s.fertig ? N - 1 : cur >= 0 ? cur : Math.max(0, s.a.length - 1)) / Q) + 1);
      rd.textContent = s.fertig ? L('Endstand', 'Final') : s.a.length || cur >= 0 ? L(`Runde ${r}/${R}`, `Round ${r}/${R}`) : L('Heute', 'Today');
    };
    const body = h('div', { class: 'td-b' });
    const ton = TON.tonKnopf('td-ton');
    tafel.prepend(h('div', { class: 'td-stt' }, h('span', { html: ico('trophy') }), L('Tagesduell', 'Daily duel')));
    const main = h('div', { class: 'td-main' },
      h('div', { class: 'td-h' }, h('span', { class: 'td-hl', html: ico('trophy') }), h('span', { class: 'td-hl' }, L('Tagesduell', 'Daily duel')), h('button', { class: 'td-i', type: 'button', 'aria-label': L('Spielregeln', 'Rules'), onclick: () => import('./los.js').then(m => m.openRules()) }, 'i'), ton),
      body);
    const card = h('section', { class: 'td' }, tafel, main);
    ['copy', 'cut', 'contextmenu'].forEach(t => card.addEventListener(t, e => { if (!e.target.closest('details')) e.preventDefault(); }));   // Fragen nicht in eine KI kopieren
    const zeige = (el, art = 'auf') => { if (body.firstChild && !reduce()) el.animate(art === 'seite' ? [{ opacity: 0, transform: 'translateX(28px)' }, { opacity: 1, transform: 'none' }] : [{ opacity: 0, transform: 'translateY(12px) scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.16,1,.3,1)' }); body.replaceChildren(el); };
    const musikAn = () => { ton.dataset.laeuft = '1'; TON.start(); };
    const musikAus = () => { ton.dataset.laeuft = ''; TON.stop(); TON.setSpannung(false); };
    // Kleine Figuren, die auf die gewählten Antworten springen
    const bMe = h('span', { class: 'td-bd me', title: L('Deine Antwort', 'Your answer') }, h('div')), bOp = h('span', { class: 'td-bd op', title: L(`Antwort von ${g.n}`, `${g.n}’s answer`) }, h('div'));
    figFace(bMe.firstChild, meFig, {}); crewFace(bOp.firstChild, g.id, { klein: true });

    // ----- Einstieg -----
    function intro() {
      card.classList.add('gross'); malTafel(); fOp.set('smug'); fMe.set('idle');
      const sp = (SPRUCH[g.id] || [''])[tagNr(tag) % (SPRUCH[g.id] || ['']).length];
      const bub = h('div', { class: 'td-bub' }, h('b', {}, g.n + ':'), h('span', {}));
      const reel = h('span', { class: 'td-reel', 'aria-hidden': 'true' }, ...[0, 1, 2].map(k => h('i', {}, h('img', { src: REEL[(tagNr(tag) + k * 3) % REEL.length], alt: '', decoding: 'async' }))));
      const go = h('button', { class: 'td-go gross', type: 'button', onclick: () => { tr('Tagesduell', 'Start ' + g.id); merkeThemen(tag, plan.map(x => x.t.t)); save(); card.classList.remove('gross'); musikAn(); TON.sfx('runde'); los(); } }, L('Duell annehmen', 'Accept the duel'), h('span', { html: ico('right') }));
      zeige(h('div', { class: 'td-in' },
        bub,
        h('h3', {}, L('Heute: 3 Runden gegen ', 'Today: 3 rounds vs '), h('em', {}, g.n)),
        h('p', {}, g.r + ' · ' + L(`${staerkeWort(g.st)}. Je 3 Klausurfragen mit Zeitlimit – nach jeder Antwort siehst du, was ${g.n} getippt hat.`, `${staerkeWort(g.st)}. 3 timed exam questions per round – after each answer you see what ${g.n} picked.`)),
        h('div', { class: 'td-rds' }, plan.map((x, k) => h('div', { class: 'td-rk', style: { '--c': RFARBE[k][0], '--c2': RFARBE[k][1], '--i': k } }, h('small', {}, L('Runde', 'Round')), h('b', {}, String(k + 1)), h('span', {}, x.t.n)))),
        h('div', { class: 'td-prize' }, reel, h('span', {}, h('b', {}, L('Sieg = 1 Dreh am Automaten', 'Win = 1 spin on the machine')), h('small', {}, L('Je mehr du richtig hast, desto seltener das Accessoire.', 'The more you get right, the rarer the item.')))),
        go));
      // Spruch wird getippt
      const ziel = bub.lastChild; let k = 0; const tip = () => { if (!bub.isConnected && k) return; ziel.textContent = '„' + sp.slice(0, k) + (k < sp.length ? '' : '“'); if (k++ < sp.length) setTimeout(tip, reduce() ? 0 : 28); };
      setTimeout(tip, 450);
      // Walzen laufen
      let n = 0; const imgs = reel.querySelectorAll('img'); const tR = setInterval(() => { if (!reel.isConnected) return clearInterval(tR); if (document.hidden) return; reel.classList.remove('roll'); void reel.offsetWidth; reel.classList.add('roll'); setTimeout(() => { n++; imgs.forEach((im, j) => { im.src = REEL[(tagNr(tag) + n + j * 3) % REEL.length]; }); }, 200); }, 1800);
    }

    // ----- Fair Play: Seite verlassen, in ein anderes Fenster klicken oder Bildschirmfoto-Taste, während eine Frage offen ist -----
    let offen = false, tm = 0, ende = false;
    const verwarnen = grund => { if (!offen) return; offen = false; clearInterval(tm); s.w = (s.w || 0) + 1; s.pend = 1; s.wg = grund; save(); tr('Tagesduell', 'Verwarnung ' + s.w + ' ' + grund); };
    const onVis = () => {
      if (ende || !slot.isConnected) { weg(); return; }
      if (document.visibilityState === 'hidden') verwarnen('tab');
      else if (s.pend) warn();
    };
    const onBlur = () => { if (ende || !slot.isConnected) { weg(); return; } if (offen) { verwarnen('fenster'); warn(); } };
    const onKey = e => { if (!offen) return; const k = e.key || ''; if (k === 'PrintScreen' || (e.metaKey && e.shiftKey && /^[345#$%]$/.test(k))) { verwarnen('foto'); warn(); } };
    const weg = () => { document.removeEventListener('visibilitychange', onVis); removeEventListener('blur', onBlur); removeEventListener('keydown', onKey, true); removeEventListener('keyup', onKey, true); };
    document.addEventListener('visibilitychange', onVis); addEventListener('blur', onBlur); addEventListener('keydown', onKey, true); addEventListener('keyup', onKey, true);
    function warn() {
      clearInterval(tm); offen = false; TON.setSpannung(false);
      const n = s.w || 0, i = s.a.length;
      if (n >= 3) { s.dq = 1; s.pend = 0; save(); return ergebnis(); }
      TON.sfx('falsch');
      const go = h('button', { class: 'td-go purple', type: 'button', onclick: () => {
        const benutzt = new Set(Object.values(s.e)); const k = reserve.findIndex((_, j) => !benutzt.has(j));
        if (k < 0) { s.a.push(null); s.pend = 0; s.q0 = null; save(); return weiter(); }   // keine Ersatzfrage mehr: zählt als falsch
        s.e[i] = k; s.pend = 0; s.q0 = { i, t: Date.now() }; save(); frageZeigen(i);
      } }, L('Ersatzfrage starten', 'Start replacement question'), h('span', { html: ico('right') }));
      fMe.set('sad'); fOp.set('smug');
      const was = s.wg === 'foto' ? L('Du hast während einer Frage ein Bildschirmfoto versucht.', 'You tried to take a screenshot during a question.') : s.wg === 'fenster' ? L('Du hast während einer Frage in ein anderes Fenster geklickt.', 'You clicked into another window during a question.') : L('Du hast BWL Max während einer Frage verlassen.', 'You left BWL Max during a question.');
      zeige(h('div', { class: 'td-warn', role: 'alert' }, h('span', { class: 'wi', html: ico('alert') }), h('small', {}, L(`Verwarnung ${n} von 3`, `Warning ${n} of 3`)),
        h('span', { class: 'td-wn' }, [1, 2, 3].map(k => h('i', { class: k <= n ? 'on' : '' }))),
        h('h3', {}, L('Mögliches Schummeln erkannt', 'Possible cheating detected')),
        h('p', {}, was + ' ' + L('Die Frage wird ersetzt – du bekommst eine neue mit voller Zeit. Beim dritten Mal ist das Duell verloren.', 'It gets replaced – you get a new one with full time. The third time, you lose the duel.')), go));
    }

    // ----- Runden-Einblendung -----
    function splash(r, weiterFn) {
      const t = plan[r].t, p = punkte();
      card.classList.add('splash');
      const el = h('div', { class: 'td-spl', style: { '--c': RFARBE[r][0], '--c2': RFARBE[r][1] } }, h('small', {}, L(`Runde ${r + 1} von ${R}`, `Round ${r + 1} of ${R}`)), h('b', {}, t.n), r ? h('span', {}, `${p.me} : ${p.op}`) : h('span', {}, L('Los geht’s', 'Let’s go')));
      main.append(el); TON.sfx('runde');
      setTimeout(() => { el.classList.add('aus'); card.classList.remove('splash'); setTimeout(() => el.remove(), 300); weiterFn(); }, reduce() ? 300 : 1250);
    }

    // ----- Fragen -----
    function los() { if (s.fertig) return ergebnis(); if (s.pend) return warn(); if (s.a.length >= N) return ergebnis(); const i = s.a.length; if (i % Q === 0 && !s.q0) splash(i / Q, () => frageZeigen(i)); else frageZeigen(i); }
    function frageZeigen(i) {
      const q = frage(i), [text, , erkl] = q, opts = reihe(q, i), richtig = q[1][0], sek = sekFuer(text, q[1]);
      if (!(s.q0 && s.q0.i === i)) { s.q0 = { i, t: Date.now() }; save(); }
      musikAn(); TON.setSpannung(false);
      malTafel(i); fMe.set('idle'); fOp.set('idle');
      const bar = h('b'), num = h('span', { class: 'td-sek' }, String(sek));
      const zeit = h('div', { class: 'td-time', role: 'timer' }, bar);
      const fuss = h('div', { class: 'td-fb' });
      const denkt = h('div', { class: 'td-denkt' }, h('span', {}, h('i'), h('i'), h('i')), L(`${g.n} hat schon getippt …`, `${g.n} has already answered …`));
      let fertig = false;
      const knoepfe = opts.map((o, k) => h('button', { class: 'td-ob', type: 'button', 'data-v': o, style: { '--i': k }, onclick: e => antwort(o, e.currentTarget) }, h('span', { class: 'k' }, 'ABCD'[k]), h('span', {}, o)));
      const r = Math.floor(i / Q), rt = (s.e[i] != null && reserve[s.e[i]] ? reserve[s.e[i]].t : plan[r].t);
      zeige(h('div', { class: 'td-b' },
        h('div', { class: 'td-qh' }, h('span', {}, L(`Frage ${i % Q + 1}/${Q} · ${rt.n}`, `Question ${i % Q + 1}/${Q} · ${rt.n}`) + (s.e[i] != null ? L(' · Ersatzfrage', ' · replacement') : '')), num),
        h('p', { class: 'td-q' }, text), zeit, h('div', { class: 'td-o' }, knoepfe), denkt, fuss), i % Q ? 'seite' : 'auf');
      function antwort(o, btn) {
        if (fertig) return; fertig = true; offen = false; clearInterval(tm); zeit.classList.add('aus'); TON.setSpannung(false);
        const ok = o === richtig, ow = opWahl(q, i), ook = opOk[i];
        knoepfe.forEach(b => { b.disabled = true; if (b.dataset.v === richtig) b.classList.add('ok'); else if (b === btn) b.classList.add('no'); else if (b.dataset.v !== ow) b.classList.add('dim'); });
        if (btn) { btn.classList.add('has-badge'); btn.appendChild(bMe); bMe.classList.remove('flog'); }
        TON.sfx(o == null ? 'zeit' : ok ? 'richtig' : 'falsch');
        if (ok && btn && !reduce()) { const r0 = btn.getBoundingClientRect(), cr = card.getBoundingClientRect(); const bu = h('div', { class: 'td-burst', style: { left: (r0.left - cr.left + 30) + 'px', top: (r0.top - cr.top + r0.height / 2) + 'px' } }); for (let j = 0; j < 14; j++) bu.appendChild(h('i', { style: { '--x': (Math.cos(j / 14 * 6.28) * 70) + 'px', '--y': (Math.sin(j / 14 * 6.28) * 50) + 'px', '--r': (j * 40) + 'deg', '--h': j % 6 } })); card.appendChild(bu); setTimeout(() => bu.remove(), 1300); }
        s.a.push(o == null ? null : o); s.q0 = null; save();
        fMe.pulse(ok ? 'happy' : 'sad', 1400);
        try { navigator.vibrate && navigator.vibrate(ok ? 18 : [30, 40, 30]); } catch (e) {}
        // Gegner-Antwort: seine Figur fliegt von oben auf seine Wahl
        denkt.classList.add('an');
        setTimeout(() => {
          if (!body.contains(denkt)) return;
          denkt.remove();
          const bo = knoepfe.find(b => b.dataset.v === ow);
          if (bo) { bo.classList.add('has-badge'); bo.appendChild(bOp); bOp.classList.toggle('two', bo === btn);
            if (!reduce()) { const a0 = opF.getBoundingClientRect(), b0 = bOp.getBoundingClientRect(); bOp.animate([{ transform: `translate(${a0.left + a0.width / 2 - b0.left - b0.width / 2}px,${a0.top + a0.height / 2 - b0.top - b0.height / 2}px) scale(2.2)`, opacity: .2 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1.15)' }); } }
          TON.sfx('gegner'); fOp.pulse(ook ? 'happy' : 'sad', 1400); malTafel();
          const letzte = s.a.length % Q === 0, p = punkte();
          fuss.replaceChildren(
            h('div', { class: 'td-vd' }, h('span', { class: ok ? 'ok' : 'no' }, o == null ? L('Du: Zeit um', 'You: time’s up') : ok ? L('Du: richtig', 'You: correct') : L('Du: falsch', 'You: wrong')), h('span', { class: ook ? 'ok' : 'no' }, `${g.n}: ` + (ook ? L('richtig', 'correct') : L('falsch', 'wrong'))),
              letzte ? h('span', { class: 'rd' }, L(`Runde ${s.a.length / Q} vorbei · `, `Round ${s.a.length / Q} done · `) + (p.me > p.op ? L('du führst', 'you lead') : p.me < p.op ? L(`${g.n} führt`, `${g.n} leads`) : L('Gleichstand', 'tied'))) : null,
              erkl ? h('details', { class: 'td-why' }, h('summary', {}, L('Warum?', 'Why?')), h('p', {}, erkl)) : null),
            h('button', { class: 'td-go purple', type: 'button', onclick: weiter }, s.a.length >= N ? L('Zum Ergebnis', 'See result') : letzte ? L(`Runde ${s.a.length / Q + 1} starten`, `Start round ${s.a.length / Q + 1}`) : L('Nächste Frage', 'Next question'), h('span', { html: ico('right') })));
          fuss.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'ease-out' });
        }, reduce() ? 0 : 650);
      }
      const tick = () => {
        if (!slot.isConnected) { clearInterval(tm); musikAus(); weg(); return; }
        const left = Math.max(0, sek - (Date.now() - s.q0.t) / 1000);
        bar.style.transform = `scaleX(${left / sek})`; num.textContent = String(Math.ceil(left)) + ' s';
        const heiss = left <= 5; if (zeit.classList.contains('hot') !== heiss) { zeit.classList.toggle('hot', heiss); num.classList.toggle('hot', heiss); TON.setSpannung(heiss); }
        if (left <= 0) antwort(null, null);
      };
      offen = true; tick(); if (!fertig) tm = setInterval(tick, 100);
    }
    function weiter() { if (s.a.length >= N) return ergebnis(); const i = s.a.length; if (i % Q === 0) splash(i / Q, () => frageZeigen(i)); else frageZeigen(i); }

    // ----- Ergebnis -----
    function ergebnis() {
      ende = true; offen = false; clearInterval(tm); weg(); musikAus();
      const p = punkte(); const op = p.op;
      const erg = s.dq ? 'n' : p.me > p.op ? 's' : p.me < p.op ? 'n' : 'u';
      const neu = !s.fertig; s.fertig = 1; s.me = p.me; s.op = op; s.erg = erg; save();
      card.classList.remove('gross'); card.classList.add('ende', erg === 's' ? 'sieg' : erg === 'n' ? 'nied' : 'unent');
      malTafel();
      fMe.set(erg === 's' ? 'happy' : erg === 'n' ? 'sad' : 'smug'); fOp.set(erg === 's' ? 'sad' : erg === 'n' ? 'happy' : 'smug');
      if (neu) { TON.sfx(erg === 's' ? 'sieg' : 'niederlage'); const d = ls.get('bm.fdtTage', []) || []; if (!d.includes(tag)) { d.push(tag); ls.set('bm.fdtTage', d.slice(-60)); } XP.gib('frage', 1); tr('Tagesduell', erg + ' ' + p.me + ':' + op + ' ' + g.id); if (erg === 's') ls.set('bm.tduSiege', (ls.get('bm.tduSiege', 0) || 0) + 1); }
      dispatchEvent(new Event('bm:tdu'));
      // Auswertung: jede Runde einzeln + Zahlen
      const rTiles = plan.map((x, r) => { let a = 0, b = 0; const dm = [], dg = []; for (let k = 0; k < Q; k++) { const i = r * Q + k; if (i >= s.a.length) continue; const m = meOk(i), o2 = opOk[i]; a += m; b += o2; dm.push(m); dg.push(o2); }
        const sieger = a > b ? L('Runde an dich', 'Your round') : a < b ? L(`Runde an ${g.n}`, `${g.n}’s round`) : L('Unentschieden', 'Tied');
        return h('div', { class: 'td-er' + (a > b ? ' du' : a < b ? ' er' : ''), style: { '--c': RFARBE[r][0], '--c2': RFARBE[r][1], '--i': r } },
          h('small', {}, L(`Runde ${r + 1}`, `Round ${r + 1}`)), h('span', { class: 'td-ert' }, (s.e && Object.keys(s.e).length ? x.t.n : x.t.n)),
          h('b', {}, `${a} : ${b}`), h('span', { class: 'td-erd' }, h('span', {}, dm.map(v => h('i', { class: v ? 'ok' : 'no' }))), h('span', {}, dg.map(v => h('i', { class: v ? 'ok' : 'no' })))), h('em', {}, sieger)); });
      let best = 0, cur = 0; for (let i = 0; i < s.a.length; i++) { if (meOk(i)) { cur++; best = Math.max(best, cur); } else cur = 0; }
      const quote = Math.round(100 * p.me / Math.max(1, s.a.length));
      const stats = h('div', { class: 'td-es' },
        h('div', {}, h('b', {}, quote + ' %'), h('small', {}, L('Trefferquote', 'Hit rate'))),
        h('div', {}, h('b', {}, String(best)), h('small', {}, L('beste Serie', 'best streak'))),
        h('div', {}, h('b', {}, String(serie())), h('small', {}, L('Tage in Folge', 'day streak'))),
        h('div', {}, h('b', { class: 'st' }, sterne(g.st)), h('small', {}, staerkeWort(g.st))));
      const el = h('div', { class: 'td-end ' + (erg === 's' ? 'win' : erg === 'n' ? 'lost' : '') },
        h('span', { class: 'td-ee' }, L(`Endstand ${p.me} : ${op} gegen ${g.n}`, `Final ${p.me} : ${op} vs ${g.n}`)),
        h('h3', {}, s.dq ? L('Disqualifiziert', 'Disqualified') : erg === 's' ? L('Gewonnen!', 'You won!') : erg === 'n' ? L('Verloren', 'Lost') : L('Unentschieden', 'Draw')),
        h('p', {}, s.dq ? L('Du hast dreimal während einer Frage geschummelt. Morgen wartet ein neuer Herausforderer.', 'You cheated three times during a question. A new challenger is waiting tomorrow.')
          : erg === 's' ? L(`Du hast ${g.n} geschlagen. Dein Preis: ein Dreh am Automaten.`, `You beat ${g.n}. Your prize: a spin on the machine.`)
            : erg === 'n' ? L(`${g.n} war heute stärker. Morgen wartet ein neuer Herausforderer – und eine neue Chance auf den Automaten.`, `${g.n} was stronger today. A new challenger is waiting tomorrow – and a new chance to spin.`)
              : L(`${p.me} : ${op}. Knapp – für den Automaten brauchst du einen Sieg. Morgen nochmal.`, `${p.me} : ${op}. Close – you need a win to spin. Try again tomorrow.`)));
      el.append(h('div', { class: 'td-ers' }, rTiles), stats);
      if (!s.dq) import('./level.js').then(m => m.spiel('tdu:' + new Date().toLocaleDateString('sv-SE'), erg === 's')).catch(() => {});
      if (erg === 's') import('./los.js').then(LO => {
        LO.earnLos(p.me >= 9 ? 5 : p.me >= 7 ? 4 : p.me >= 5 ? 3 : 2, 'tag');
        el.insertBefore(LO.losCount() ? h('button', { class: 'td-go gross', type: 'button', onclick: () => { document.querySelector('.h5-bg')?.click(); LO.openAutomat(); } }, h('span', { html: ico('spark') }), L('Am Automaten drehen', 'Spin the machine'))
          : h('p', {}, L('Deinen Dreh von heute hast du schon genutzt.', 'You’ve already used today’s spin.')), el.querySelector('.td-btns'));
        if (neu && !reduce()) { const b = h('div', { class: 'td-burst', style: { left: '50%', top: '22%' } }); for (let j = 0; j < 34; j++) b.appendChild(h('i', { style: { '--x': (Math.random() * 2 - 1) * 260 + 'px', '--y': -(Math.random() * 180 + 30) + 'px', '--r': Math.random() * 540 + 'deg', '--h': j % 6 } })); card.appendChild(b); setTimeout(() => b.remove(), 1700); }
      }).catch(() => {});
      const zu = () => document.querySelector('.h5-bg')?.click();
      el.append(h('div', { class: 'td-btns' },
        h('a', { class: 'td-go purple', href: '#/app/duell/freund', onclick: () => { tr('Tagesduell', 'Ende: Kommilitonen'); zu(); } }, h('span', { html: ico('people') }), L('Kommilitonen herausfordern', 'Challenge classmates')),
        h('a', { class: 'td-go ghost', href: '#/app/tutor', onclick: () => { tr('Tagesduell', 'Ende: Heute'); zu(); } }, h('span', { html: ico('home') }), L('Zurück zu „Heute“', 'Back to “Today”'))));
      zeige(el);
    }

    slot.replaceChildren(card);
    if (s.fertig) ergebnis(); else if (s.a.length || s.pend || s.q0) los(); else intro();
  })();
  return slot;
}

// ---------- Karte oben rechts auf „Heute“: der Herausforderer des Tages ----------
const TROPHY = '<svg viewBox="0 0 64 64" aria-hidden="true"><path fill="currentColor" d="M18 6h28v6h10v6c0 9-6 16-14 17-2 5-5 8-8 9v8h9v7H21v-7h9v-8c-3-1-6-4-8-9-8-1-14-8-14-17v-6h10zm-4 12c0 5 3 9 6 10-1-3-2-7-2-10zm32 0c0 3-1 7-2 10 3-1 6-5 6-10z"/></svg>';
export function tagesKarte() {
  css();
  const g = tagesGegner();
  const fEl = h('div', { class: 'tk-f' });
  const card = h('div', { class: 'tk', role: 'button', tabindex: '0', 'aria-label': L(`Tagesduell gegen ${g.n}`, `Daily duel vs ${g.n}`) });
  let LO = null, fc = null;
  const malen = () => {
    const st = tagesStatus(), done = heuteGespielt(), sv = stand(), drehs = LO ? LO.losCount() : 0;
    const win = sv && sv.erg === 's', lost = sv && sv.erg === 'n';
    const sp = (window.__crewSpruch && window.__crewSpruch[g.id]) || [];
    card.classList.toggle('done', done);
    card.replaceChildren(
      h('div', { class: 'tk-top' }, h('span', { class: 'tk-eye' }, h('i'), L('Tagesduell', 'Daily duel')), h('span', { class: 'tk-st' }, sterne(g.st))),
      h('div', { class: 'tk-stage' }, h('span', { class: 'tk-tro', html: TROPHY }), fEl, sp.length && !done ? h('span', { class: 'tk-bub' }, '„' + sp[tagNr(dkey()) % sp.length] + '“') : null),
      h('div', { class: 'tk-n' }, h('b', {}, done ? g.n : L(`${g.n} fordert dich heraus!`, `${g.n} challenges you!`)), h('small', {}, done ? st : g.r + ' · ' + L('3 Runden à 3 Klausurfragen', '3 rounds of 3 exam questions'))),
      h('div', { class: 'tk-stats' }, h('span', {}, h('b', {}, String(serie())), L('Tage in Folge', 'day streak')), h('span', {}, h('b', {}, String(ls.get('bm.tduSiege', 0) || 0)), L('Siege', 'wins')), h('span', {}, h('b', {}, String((ls.get('bm.fdtTage', []) || []).length)), L('Duelle', 'duels'))),
      h('div', { class: 'tk-pz', html: SLOT_SVG + `<span>${done ? (win ? (drehs ? L('Dein Dreh wartet!', 'Your spin is ready!') : L('Gewonnen – Dreh genutzt', 'Won – spin used')) : L('Morgen neuer Herausforderer', 'New challenger tomorrow')) : L('Sieg = 1 Dreh am Automaten', 'Win = 1 spin')}</span>` }),
      h('span', { class: 'tk-go' + (done && !(win && drehs) ? ' ghost' : '') }, done ? (win && drehs ? L('Am Automaten drehen', 'Spin the machine') : L('Ergebnis ansehen', 'View result')) : st ? L('Weiterspielen', 'Continue') : L('Herausforderung annehmen', 'Accept challenge'), h('span', { html: ico('right') })));
    fc && fc.set(done ? (lost ? 'happy' : win ? 'sad' : 'smug') : 'smug');
  };
  const oeffnen = () => { const sv = stand(); if (sv && sv.fertig && sv.erg === 's' && LO && LO.losCount()) return LO.openAutomat(); tr('Heute', 'Tagesduell-Karte'); openTagesquiz(); };
  card.addEventListener('click', oeffnen); card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); oeffnen(); } });
  import('./crewfig.js').then(m => { window.__crewSpruch = m.SPRUCH; fc = m.crewFace(fEl, g.id, { hoverEl: card }); malen(); }).catch(() => {});
  import('./los.js').then(m => { LO = m; malen(); }).catch(() => {});
  const neu = () => { if (card.isConnected) malen(); else { removeEventListener('bm:tdu', neu); removeEventListener('bm:los', neu); } };
  addEventListener('bm:tdu', neu); addEventListener('bm:los', neu);
  malen();
  return card;
}

// Große Tagesduell-Arena auf Heute (Ben 12.12.2026: „zu langweilig“ → große Karte): du gegen den Herausforderer des Tages,
// VS in der Mitte, Countdown bis zum nächsten Gegner, Preis, Serie. Weiße BWL-Max-Karte, Farbe nur als Akzent.
const TDA_CSS = `
.tda{--star:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z'/%3E%3C/svg%3E");--a:#7c3aed;--b:#1a5fc4;position:relative;overflow:hidden;overflow:clip;isolation:isolate;display:grid;gap:18px;padding:24px 28px 26px;border-radius:30px;background:var(--panel);border:1.5px solid color-mix(in srgb,var(--a) 24%,var(--line));box-shadow:0 34px 70px -40px color-mix(in srgb,var(--a) 80%,transparent);cursor:pointer;transition:transform .2s,box-shadow .2s}
.tda:hover{transform:translateY(-2px);box-shadow:0 40px 80px -40px color-mix(in srgb,var(--a) 90%,transparent)}
.tda::before{content:"";position:absolute;inset:0 0 auto;height:6px;background:linear-gradient(90deg,var(--b),#f7c948 50%,var(--a))}
.tda::after{content:"";position:absolute;inset:0;z-index:-1;background:radial-gradient(60% 90% at 12% 70%,color-mix(in srgb,var(--b) 10%,transparent),transparent 70%),radial-gradient(60% 90% at 88% 60%,color-mix(in srgb,var(--a) 13%,transparent),transparent 70%)}
.tda-top{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.tda-eye{display:inline-flex;align-items:center;gap:9px;font:850 12.5px/1 var(--sans);letter-spacing:.12em;text-transform:uppercase;color:var(--a)}
.tda-eye i{width:9px;height:9px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 0 rgba(34,197,94,.6);animation:tdalive 1.8s infinite}
@keyframes tdalive{70%{box-shadow:0 0 0 9px rgba(34,197,94,0)}100%{box-shadow:0 0 0 0 rgba(34,197,94,0)}}
.tda-cd{display:inline-flex;align-items:center;gap:8px;padding:8px 13px;border-radius:12px;background:color-mix(in srgb,var(--a) 8%,var(--panel));font:700 12.5px/1 var(--sans);color:var(--mute)}
.tda-cd b{font:850 14px/1 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--ink);font-variant-numeric:tabular-nums}
.tda-cd .ico{width:15px;height:15px;color:var(--a)}
.tda-stage{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:10px}
.tda-p{display:grid;justify-items:center;gap:8px;text-align:center;min-width:0}
.tda-fig{position:relative;width:150px;height:150px;display:grid;place-items:center}
.tda-fig::before{content:"";position:absolute;inset:14px;border-radius:50%;background:radial-gradient(circle at 50% 60%,color-mix(in srgb,var(--c) 22%,var(--panel)),transparent 70%)}
.tda-me .tda-fig{--c:var(--b)}.tda-op .tda-fig{--c:var(--a);width:190px;height:190px}
.tda-fig > div{position:relative;width:100%;height:100%}
.tda-p b{font:900 19px/1.15 var(--sans);color:var(--ink);letter-spacing:-.02em}
.tda-p small{font:650 12.5px/1.3 var(--sans);color:var(--mute)}
.tda-p .td-st i{background:color-mix(in srgb,var(--mute) 30%,transparent)}.tda-p .td-st i.on{background:#f5b301}
.tda-bub{position:absolute;top:-6px;left:50%;transform:translateX(-115%) rotate(-3deg);z-index:2;min-width:160px;max-width:220px;padding:9px 13px;border-radius:14px 14px 4px 14px;background:var(--panel);border:1.5px solid color-mix(in srgb,var(--a) 30%,var(--line));font:750 13px/1.35 var(--sans);color:var(--ink);box-shadow:0 12px 22px -14px var(--a);text-align:left}
.tda-vs{position:relative;display:grid;justify-items:center;gap:8px}
.tda-vs b{position:relative;display:grid;place-items:center;width:92px;height:92px;border-radius:50%;font:900 34px/1 var(--sans);letter-spacing:-.04em;color:#fff;background:linear-gradient(140deg,var(--b),var(--a));box-shadow:0 18px 34px -14px var(--a),inset 0 2px 0 rgba(255,255,255,.35)}
.tda-vs b::after{content:"";position:absolute;inset:-10px;border-radius:50%;border:2px solid color-mix(in srgb,var(--a) 30%,transparent);animation:tdaring 2.4s ease-out infinite}
@keyframes tdaring{0%{transform:scale(.85);opacity:1}100%{transform:scale(1.35);opacity:0}}
.tda-vs small{font:800 12px/1.3 var(--sans);color:var(--mute);text-align:center;max-width:14ch}
.tda-h{margin:0;text-align:center;font:900 clamp(24px,2.6vw,34px)/1.1 var(--sans);letter-spacing:-.035em;color:var(--ink);text-wrap:balance}
.tda-h em{font-style:normal;background:linear-gradient(100deg,#f7c948,var(--a));-webkit-background-clip:text;background-clip:text;color:transparent}
.tda-foot{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:14px;align-items:center}
.tda-stats{display:flex;gap:8px}
.tda-stats span{display:grid;justify-items:center;gap:2px;min-width:66px;padding:9px 10px;border-radius:14px;background:color-mix(in srgb,var(--b) 7%,var(--panel));font:700 11px/1.2 var(--sans);color:var(--mute)}
.tda-stats b{font:900 20px/1 var(--sans);color:var(--ink)}
.tda-pz{display:flex;align-items:center;gap:10px;justify-self:center;padding:10px 16px;border-radius:16px;background:linear-gradient(100deg,#fff7e6,#ffefd6);border:1px solid #fcd9a3;font:800 14px/1.25 var(--sans);color:#7a4a00}
.tda-pz svg{width:30px;height:30px;flex:none}
:root[data-theme="dark"] .tda-pz{background:rgba(245,158,11,.12);border-color:rgba(245,158,11,.3);color:#fcd34d}
.tda-go{all:unset;cursor:pointer;position:relative;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;gap:9px;height:56px;padding:0 26px;border-radius:17px;color:#fff;background:linear-gradient(110deg,var(--b),var(--a));font:900 16.5px/1 var(--sans);box-shadow:0 18px 30px -16px var(--a);white-space:nowrap;transition:transform .15s}
.tda-go::after{content:"";position:absolute;top:0;bottom:0;left:0;width:30%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.45),transparent);transform:translate3d(-140%,0,0) skewX(-20deg);animation:tdaglanz 3.2s ease-in-out infinite}
@keyframes tdaglanz{0%,60%{transform:translate3d(-140%,0,0) skewX(-20deg)}100%{transform:translate3d(440%,0,0) skewX(-20deg)}}
.tda-go .ico{width:18px;height:18px}
.tda-go.ghost{color:var(--a);background:color-mix(in srgb,var(--a) 9%,var(--panel));box-shadow:none}.tda-go.ghost::after{display:none}
.tda-erg{justify-self:center;display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border-radius:999px;font:850 14px/1 var(--sans)}
.tda-erg.s{background:#dcfce7;color:#166534}.tda-erg.n{background:#fee2e2;color:#991b1b}
@media (max-width:860px){.tda-foot{grid-template-columns:1fr}.tda-stats{justify-content:center}.tda-go{width:100%;box-sizing:border-box}}
@media (max-width:760px){.tda{padding:20px 14px 20px;border-radius:24px}.tda-fig{width:96px;height:96px}.tda-op .tda-fig{width:120px;height:120px}.tda-vs b{width:60px;height:60px;font-size:22px}.tda-vs small{display:none}.tda-p b{font-size:15px}.tda-bub{display:none}.tda-h{font-size:24px}}
.tda.tda{border:1px solid color-mix(in srgb,var(--ink) 7%,transparent);border-radius:26px;box-shadow:0 1px 2px rgba(20,30,70,.05),0 14px 30px -24px rgba(20,40,110,.35);background:radial-gradient(86px at calc(100% - 28px) calc(100% + 4px),#fde7b0 98.5%,transparent 100%) no-repeat,var(--panel)}
:root[data-theme="dark"] .tda.tda{background:radial-gradient(86px at calc(100% - 28px) calc(100% + 4px),rgba(245,158,11,.22) 98.5%,transparent 100%) no-repeat,var(--panel)}
.tda.tda::before,.tda.tda::after{display:none}
.tda.tda:hover{transform:translateY(-3px);box-shadow:0 20px 40px -24px rgba(40,30,90,.5)}
.tda-sq{display:grid;place-items:center;width:48px;height:48px;border-radius:15px;flex:none;color:#fff;background:linear-gradient(135deg,#f7c948,#d18e06);box-shadow:0 8px 18px -10px #d18e06}
.tda-sq svg{width:24px;height:24px}
.tda-tl{display:flex;align-items:center;gap:12px;min-width:0}
.tda-tl b{display:block;font:800 19px/1.15 var(--sans);letter-spacing:-.02em;color:var(--ink)}
.tda-tl small{display:flex;align-items:center;gap:7px;margin-top:3px;font:600 12.5px/1.2 var(--sans);color:var(--mute)}
.tda-tl small i{width:7px;height:7px;border-radius:50%;background:#22c55e;animation:tdalive 1.8s infinite}
.tda.tda .tda-cd{background:color-mix(in srgb,var(--ink) 5%,transparent)}.tda.tda .tda-cd .ico{color:var(--mute)}
.tda.tda .tda-h{text-align:left;font-size:clamp(22px,2.2vw,28px)}
.tda.tda .tda-h em{background:none;color:var(--ink);-webkit-text-fill-color:currentColor}
.tda.tda .tda-fig::before{background:radial-gradient(circle at 50% 62%,color-mix(in srgb,var(--ink) 6%,var(--panel)),transparent 70%)}
.tda.tda .tda-vs b{background:var(--ink);color:var(--panel);box-shadow:0 14px 26px -14px rgba(15,23,42,.7)}
.tda.tda .tda-vs b::after{border-color:color-mix(in srgb,var(--ink) 18%,transparent)}
.tda.tda .tda-pz{justify-self:start;padding:0;background:none;border:0;color:var(--mute);font:650 13.5px/1.3 var(--sans);gap:9px}
.tda.tda .tda-pz svg{width:26px;height:26px}
.tda.tda .tda-pz span b{color:var(--ink)}
.tda.tda .tda-go{background:var(--ink);color:var(--panel);box-shadow:0 12px 24px -14px rgba(15,23,42,.7);height:50px;border-radius:15px;font-size:15.5px}
.tda.tda .tda-go::after{display:none}
.tda.tda .tda-go.ghost{background:color-mix(in srgb,var(--ink) 6%,transparent);color:var(--ink)}
.tda.tda .tda-stats span{background:color-mix(in srgb,var(--ink) 4%,transparent)}
.tda-pf{position:absolute;right:16px;bottom:16px;display:grid;place-items:center;width:42px;height:42px;border-radius:50%;background:#d18e06;color:#fff;box-shadow:0 8px 16px -8px #d18e06}
.tda-pf .ico{width:18px;height:18px}
.tda.tda .tda-foot{padding-right:58px}
.tda.tda .tda-top{flex-wrap:nowrap}
@container (max-width:640px){.tda.tda .tda-cd{font-size:0;gap:6px;padding:7px 10px}.tda.tda .tda-cd b{font-size:13.5px}.tda.tda .tda-cd .ico{width:14px;height:14px}}
@container (max-width:640px){.tda{padding:20px 20px 22px;gap:14px;align-content:space-between}.tda-h{font-size:clamp(21px,5.4cqi,27px)}.tda-fig{width:100px;height:100px}.tda-op .tda-fig{width:126px;height:126px}.tda-vs b{width:60px;height:60px;font-size:21px}.tda-vs b::after{inset:-7px}.tda-vs small{display:none}.tda-bub{display:none}.tda-p b{font-size:15.5px}.tda-p small{font-size:12px}.tda-stats{display:none}.tda-foot{grid-template-columns:1fr;gap:10px}.tda.tda .tda-pz{justify-self:start;justify-content:flex-start}.tda.tda .tda-go{width:100%;box-sizing:border-box}.tda-cd{padding:6px 10px}}
@media (prefers-reduced-motion:reduce){.tda *{animation:none!important}}
`;
let tdaCss = false;
export function tagesArena() {
  css(); if (!tdaCss) { tdaCss = true; const st = document.createElement('style'); st.textContent = TDA_CSS; document.head.appendChild(st); }
  const g = tagesGegner();
  const meF = h('div'), opF = h('div');
  const card = h('section', { class: 'tda', role: 'button', tabindex: '0', 'aria-label': L(`Tagesduell gegen ${g.n}`, `Daily duel vs ${g.n}`) });
  const cdB = h('b');
  let LO = null, fc = null, nick = '';
  try { nick = (JSON.parse(localStorage.getItem('tutor.account') || 'null') || {}).nick || ''; } catch (e) {}
  const bis = () => { const n = new Date(), m = new Date(n); m.setHours(24, 0, 0, 0); const s = Math.max(0, Math.floor((m - n) / 1000)); return [s / 3600 | 0, (s / 60 | 0) % 60, s % 60].map(x => String(x).padStart(2, '0')).join(':'); };
  const malen = () => {
    const st = tagesStatus(), done = heuteGespielt(), sv = stand(), drehs = LO ? LO.losCount() : 0;
    const win = sv && sv.erg === 's', lost = sv && sv.erg === 'n';
    const sp = (window.__crewSpruch && window.__crewSpruch[g.id]) || [];
    cdB.textContent = bis();
    card.replaceChildren(
      h('div', { class: 'tda-top' }, h('span', { class: 'tda-tl' }, h('span', { class: 'tda-sq', html: TROPHY }), h('span', {}, h('b', {}, L('Tagesduell', 'Daily duel')), h('small', {}, h('i'), L('Heute · 3 Runden à 3 Fragen', 'Today · 3 rounds of 3 questions')))), h('span', { class: 'tda-cd' }, h('span', { html: ico('clock') }), L('Neuer Gegner in', 'New opponent in'), cdB)),
      h('h2', { class: 'tda-h' }, ...(done ? [win ? L('Du hast ', 'You beat ') : lost ? L('Knapp verloren gegen ', 'You lost to ') : '', h('em', {}, g.n), win ? L(' geschlagen!', '!') : lost ? '' : ''] : [h('em', {}, g.n), L(' fordert dich heraus!', ' challenges you!')])),
      h('div', { class: 'tda-stage' },
        h('div', { class: 'tda-p tda-me' }, h('div', { class: 'tda-fig' }, meF), h('b', {}, nick || L('Du', 'You')), h('small', {}, L(`Serie: ${serie()} ${serie() === 1 ? 'Tag' : 'Tage'}`, `Streak: ${serie()} day${serie() === 1 ? '' : 's'}`))),
        h('div', { class: 'tda-vs' }, h('b', {}, 'VS'), h('small', {}, L('3 Runden · 9 Klausurfragen', '3 rounds · 9 exam questions'))),
        h('div', { class: 'tda-p tda-op' }, h('div', { class: 'tda-fig' }, opF, sp.length && !done ? h('span', { class: 'tda-bub' }, '„' + sp[tagNr(dkey()) % sp.length] + '“') : null), h('b', {}, g.n), h('small', {}, g.r), sterne(g.st))),
      done && sv && sv.erg ? h('span', { class: 'tda-erg ' + (win ? 's' : 'n') }, win ? L('Gewonnen', 'Won') : L('Verloren – morgen wartet ein neuer Gegner', 'Lost – new opponent tomorrow')) : null,
      h('div', { class: 'tda-foot' },
        h('div', { class: 'tda-stats' }, h('span', {}, h('b', {}, String(ls.get('bm.tduSiege', 0) || 0)), L('Siege', 'wins')), h('span', {}, h('b', {}, String((ls.get('bm.fdtTage', []) || []).length)), L('Duelle', 'duels'))),
        h('div', { class: 'tda-pz', html: SLOT_SVG + `<span>${done ? (win ? (drehs ? L('Dein Dreh wartet!', 'Your spin is ready!') : L('Gewonnen – Dreh genutzt', 'Won – spin used')) : L('Morgen neuer Herausforderer', 'New challenger tomorrow')) : L('Sieg = 1 Dreh am Automaten', 'Win = 1 spin')}</span>` }),
        h('span', { class: 'tda-go' + (done && !(win && drehs) ? ' ghost' : '') }, done ? (win && drehs ? L('Am Automaten drehen', 'Spin the machine') : L('Ergebnis ansehen', 'View result')) : st ? L('Weiterspielen', 'Continue') : L('Herausforderung annehmen', 'Accept challenge'), h('span', { html: ico('right') }))), h('span', { class: 'tda-pf', 'aria-hidden': 'true', html: ico('right') }));
    fc && fc.set && fc.set(done ? (lost ? 'happy' : win ? 'sad' : 'smug') : 'smug');
  };
  const oeffnen = () => { const sv = stand(); if (sv && sv.fertig && sv.erg === 's' && LO && LO.losCount()) return LO.openAutomat(); tr('Heute', 'Tagesduell-Arena'); openTagesquiz(); };
  card.addEventListener('click', oeffnen); card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); oeffnen(); } });
  import('./crewfig.js').then(m => { window.__crewSpruch = m.SPRUCH; fc = m.crewFace(opF, g.id, { hoverEl: card }); malen(); }).catch(() => {});
  myFigNow().then(f => { try { figFace(meF, f, { follow: true }); } catch (e) {} }).catch(() => {});
  import('./los.js').then(m => { LO = m; malen(); }).catch(() => {});
  const neu = () => { if (card.isConnected) malen(); else { removeEventListener('bm:tdu', neu); removeEventListener('bm:los', neu); } };
  addEventListener('bm:tdu', neu); addEventListener('bm:los', neu);
  const tick = setInterval(() => { if (!card.isConnected) { if (card.dataset.da) clearInterval(tick); return; } card.dataset.da = '1'; if (!document.hidden && !document.documentElement.classList.contains('is-scr')) cdB.textContent = bis(); }, 1000);
  malen();
  return card;
}

// Kompakte Tagesduell-Karte für Heute (Ben 12.12.2026: rechts oben halbe Höhe, darunter Schach): BWL-Max-Kartenstil
// (weiß, Gold-Icon, Halbkreis mit Pfeil), du VS Herausforderer, Countdown, Preis, ein Knopf.
// Quiz-Bild wie beim Schachbrett (Ben 12.12.: „Visualisierung mit nem Quiz“): Fragekarte, du und der Herausforderer sitzen auf euren Antworten
function tdkVis(g, meF, opF, erg) {
  const A = [L('Umlaufvermögen', 'Current assets'), L('Eigenkapital', 'Equity'), L('Anlagevermögen', 'Fixed assets')];
  const opImg = () => h('img', { src: `/tutor/img/crew/${g.id}.webp`, alt: '', loading: 'lazy', decoding: 'async' });
  return h('div', { class: 'tdk-vis', 'aria-hidden': 'true' },
    h('div', { class: 'tdk-q' },
      h('div', { class: 'tdk-qk' }, h('span', {}, L('Frage 4/9', 'Q 4/9')), h('i', {}, h('b'))),
      h('b', { class: 'tdk-qf' }, L('Forderungen – wohin?', 'Receivables – where?')),
      ...A.map((t, i) => h('span', { class: 'tdk-qa' + (i === 0 ? ' ok' : i === 2 ? ' nein' : '') }, h('em', {}, 'ABC'[i]), h('span', {}, t),
        i === 0 ? h('span', { class: 'tdk-qd du' }, L('Du', 'You')) : i === 2 ? h('span', { class: 'tdk-qd' }, opImg()) : null))),
    h('div', { class: 'tdk-vs' }, h('div', { class: 'tdk-f' }, meF), h('span', { class: 'tdk-v' }, 'VS'), h('div', { class: 'tdk-f op' }, opF)),
    erg ? h('span', { class: 'tdk-erg ' + erg }, erg === 's' ? L('Sieg', 'Win') : L('Knapp', 'Close')) : null);
}
const TDK_CSS = `
.tdk{position:relative;overflow:hidden;overflow:clip;display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:12px;padding:20px 22px 20px;border-radius:26px;cursor:pointer;box-sizing:border-box;border:1px solid color-mix(in srgb,var(--ink) 7%,transparent);box-shadow:0 1px 2px rgba(20,30,70,.05),0 14px 30px -24px rgba(20,40,110,.35);background:radial-gradient(84px at calc(100% - 28px) calc(100% + 4px),#fde7b0 98.5%,transparent 100%) no-repeat,var(--panel);transition:transform .2s,box-shadow .2s}
:root[data-theme="dark"] .tdk{background:radial-gradient(84px at calc(100% - 28px) calc(100% + 4px),rgba(245,158,11,.22) 98.5%,transparent 100%) no-repeat,var(--panel)}
.tdk:hover{transform:translateY(-3px);box-shadow:0 20px 40px -24px rgba(40,30,90,.5)}
.tdk-top{display:flex;align-items:center;gap:12px}
.tdk-sq{display:grid;place-items:center;width:46px;height:46px;border-radius:14px;flex:none;color:#fff;background:linear-gradient(135deg,#f7c948,#d18e06);box-shadow:0 8px 18px -10px #d18e06}.tdk-sq svg{width:23px;height:23px}
.tdk-t{flex:1;min-width:0}.tdk-t b{display:block;font:800 18px/1.15 var(--sans);letter-spacing:-.02em;color:var(--ink)}
.tdk-t small{display:flex;align-items:center;gap:7px;margin-top:3px;font:600 12.5px/1.2 var(--sans);color:var(--mute)}
.tdk-t small i{width:7px;height:7px;border-radius:50%;background:#22c55e;animation:tdalive 1.8s infinite}
.tdk-cd{display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border-radius:10px;background:color-mix(in srgb,var(--ink) 5%,transparent);font:800 13px/1 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--ink);font-variant-numeric:tabular-nums}.tdk-cd .ico{width:14px;height:14px;color:var(--mute)}
.tdk-b{display:grid;grid-template-columns:auto minmax(0,1fr);gap:18px;align-items:center}
.tdk .tdk-b{grid-template-columns:minmax(0,1fr) 232px;gap:12px}
.tdk .tdk-tx{order:-1}
.tdk-vis{position:relative;width:232px;height:164px}
.tdk-q{position:absolute;right:2px;top:14px;width:148px;padding:10px 10px 9px;border-radius:14px;background:var(--panel);border:1px solid color-mix(in srgb,var(--ink) 10%,transparent);box-shadow:0 18px 30px -20px rgba(120,80,10,.55),0 2px 0 color-mix(in srgb,var(--ink) 5%,transparent);transform:rotate(3deg);display:grid;gap:5px;box-sizing:border-box}
.tdk-qk{display:flex;align-items:center;gap:7px;font:800 8.5px/1 var(--sans);letter-spacing:.08em;text-transform:uppercase;color:#b7791f}
.tdk-qk i{flex:1;height:4px;border-radius:4px;background:color-mix(in srgb,#f7c948 25%,transparent);overflow:hidden}.tdk-qk i b{display:block;width:62%;height:100%;border-radius:4px;background:linear-gradient(90deg,#f7c948,#d18e06)}
.tdk-qf{font:800 12px/1.2 var(--sans);color:var(--ink);letter-spacing:-.01em;margin-bottom:1px}
.tdk-qa{position:relative;display:flex;align-items:center;gap:6px;height:21px;padding:0 6px;border-radius:7px;background:color-mix(in srgb,var(--ink) 4.5%,transparent);font:650 9.5px/1 var(--sans);color:var(--ink)}
.tdk-qa em{font-style:normal;display:grid;place-items:center;width:13px;height:13px;border-radius:4px;background:var(--panel);font:800 8px/1 var(--sans);color:var(--mute);flex:none}
.tdk-qa.ok{background:#dcfce7;color:#166534}.tdk-qa.ok em{color:#16a34a}
.tdk-qa.nein{background:#fee2e2;color:#991b1b}.tdk-qa.nein em{color:#dc2626}
.tdk-qd{position:absolute;right:-7px;top:50%;display:grid;place-items:center;width:22px;height:22px;margin-top:-11px;border-radius:50%;overflow:hidden;background:var(--panel);border:2px solid #dc2626;box-shadow:0 4px 8px -4px rgba(0,0,0,.4)}
.tdk-qd img{width:120%;height:120%;object-fit:cover;object-position:50% 20%}
.tdk-qd.du{width:auto;padding:0 6px;border-radius:999px;border-color:#16a34a;background:#16a34a;color:#fff;font:800 8.5px/1 var(--sans)}
.tdk .tdk-vs{position:absolute;left:0;top:0;bottom:0;z-index:2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0}
.tdk .tdk-f,.tdk .tdk-f.op{width:80px;height:80px}.tdk .tdk-f.op{order:-1}.tdk .tdk-vs > .tdk-f:not(.op){order:1}
.tdk .tdk-v{width:28px;height:28px;margin:-10px 0;z-index:2;font-size:9.5px;box-shadow:0 0 0 3px var(--panel)}
.tdk-erg{position:absolute;right:0;bottom:0;z-index:3;padding:5px 9px;border-radius:999px;font:800 10.5px/1 var(--sans);color:#fff;background:#16a34a;transform:rotate(-6deg);box-shadow:0 6px 12px -6px rgba(0,0,0,.4)}.tdk-erg.n{background:#64748b}
.tdk-vs{display:flex;align-items:flex-end;gap:2px}
.tdk-f{position:relative;width:100px;height:100px}.tdk-f.op{width:100px;height:100px}
.tdk-f > div{width:100%;height:100%}
.tdk-v{display:grid;place-items:center;width:38px;height:38px;margin:0 -4px 20px;border-radius:50%;background:var(--ink);color:var(--panel);font:900 13px/1 var(--sans);z-index:2;box-shadow:0 0 0 4px var(--panel)}
.tdk-tx{display:grid;gap:8px;justify-items:start;min-width:0}
.tdk-h{margin:0;font:850 19px/1.15 var(--sans);letter-spacing:-.025em;color:var(--ink);text-wrap:balance}
.tdk-pz{display:flex;align-items:center;gap:10px;margin-right:52px;padding:8px 10px 8px 8px;border-radius:14px;background:color-mix(in srgb,var(--ink) 3.5%,var(--panel));border:1px solid color-mix(in srgb,var(--ink) 7%,transparent)}
.tdk-pz > svg{width:34px;height:34px;flex:none}
.tdk-pzt{display:grid;gap:1px;min-width:0}.tdk-pzt b{font:800 13px/1.2 var(--sans);color:var(--ink)}.tdk-pzt small{font:600 11.5px/1.25 var(--sans);color:var(--mute)}
.tdk-acc{display:flex;margin-left:auto;padding-left:6px}.tdk-acc i{display:grid;place-items:center;width:30px;height:30px;margin-left:-8px;border-radius:50%;background:var(--panel);border:1.5px solid color-mix(in srgb,#d18e06 35%,var(--line));box-shadow:0 4px 10px -6px rgba(0,0,0,.3)}.tdk-acc img{width:22px;height:22px;object-fit:contain}
.tdk-go{display:inline-flex;align-items:center;gap:7px;height:42px;padding:0 18px;border-radius:13px;background:var(--ink);color:var(--panel);font:750 14px/1 var(--sans);box-shadow:0 10px 20px -12px rgba(15,23,42,.7)}.tdk-go .ico{width:15px;height:15px}
.tdk-bt{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.tdk-fr{display:inline-flex;align-items:center;height:42px;padding:0 16px;border-radius:13px;box-sizing:border-box;font:750 14px/1 var(--sans);text-decoration:none;color:#9a6704;background:var(--panel);border:1.5px solid color-mix(in srgb,#d18e06 40%,transparent)}
.tdk-fr:hover{background:color-mix(in srgb,#f7c948 12%,var(--panel))}
.tdk .tdk-go{background:linear-gradient(135deg,#f2b733,#c98a06);color:#fff;text-decoration:none;white-space:nowrap;box-shadow:0 10px 20px -12px #c98a06}.tdk .tdk-go:hover{filter:brightness(1.06)}.tdk .tdk-fr{white-space:nowrap}
.tdk-go.ghost{background:color-mix(in srgb,var(--ink) 7%,transparent);color:var(--ink);box-shadow:none}
.tdk-pf{position:absolute;right:15px;bottom:15px;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:#d18e06;color:#fff;box-shadow:0 8px 16px -8px #d18e06}.tdk-pf .ico{width:17px;height:17px}
@media (max-width:520px){.tdk-b,.tdk .tdk-b{grid-template-columns:1fr;padding-right:0}.tdk .tdk-tx{order:0;padding-right:50px}.tdk-vis{justify-self:center}}
@media (prefers-reduced-motion:reduce){.tdk *{animation:none!important}}
`;
let tdkCss = false;
export function tagesKompakt() {
  css(); if (!tdkCss) { tdkCss = true; const st = document.createElement('style'); st.textContent = TDK_CSS; document.head.appendChild(st); }
  const g = tagesGegner(), meF = h('div'), opF = h('div'), cdB = h('span');
  const card = h('section', { class: 'tdk', role: 'button', tabindex: '0', 'aria-label': L(`Tagesduell gegen ${g.n}`, `Daily duel vs ${g.n}`) });
  let LO = null, fc = null;
  const bis = () => { const n = new Date(), m = new Date(n); m.setHours(24, 0, 0, 0); const s = Math.max(0, Math.floor((m - n) / 1000)); return [s / 3600 | 0, (s / 60 | 0) % 60, s % 60].map(x => String(x).padStart(2, '0')).join(':'); };
  const malen = () => {
    const st = tagesStatus(), done = heuteGespielt(), sv = stand(), drehs = LO ? LO.losCount() : 0, win = sv && sv.erg === 's', lost = sv && sv.erg === 'n';
    cdB.textContent = bis();
    card.replaceChildren(
      h('div', { class: 'tdk-top' }, h('span', { class: 'tdk-sq', html: TROPHY }), h('span', { class: 'tdk-t' }, h('b', {}, L('Tagesduell', 'Daily duel')), h('small', {}, h('i'), L('3 Runden · Sieg = 1 Dreh', '3 rounds · win = 1 spin'))), h('span', { class: 'tdk-cd', title: L('Neuer Gegner in', 'New opponent in') }, h('span', { html: ico('clock') }), cdB)),
      h('div', { class: 'tdk-b' },
        tdkVis(g, meF, opF, done ? (win ? 's' : lost ? 'n' : '') : ''),
        h('div', { class: 'tdk-tx' },
          h('h3', { class: 'tdk-h' }, done ? (win ? L(`${g.n} geschlagen!`, `You beat ${g.n}!`) : lost ? L(`Knapp verloren gegen ${g.n}`, `Lost to ${g.n}`) : g.n) : L(`${g.n} fordert dich heraus!`, `${g.n} challenges you!`)),
          // Ben 12.12.: der Hauptknopf ist immer gefüllt (Gold) – ist das Tagesduell gespielt, heißt er „Partie starten“ (gegen Kommilitonen), „Ergebnis“ wird zweitrangig
          done && !(win && drehs)
            ? h('div', { class: 'tdk-bt' },
              h('a', { class: 'tdk-go', href: '#/app/duell/freund', onclick: e => { e.stopPropagation(); tr('Heute', 'Tagesduell kompakt: Partie starten'); }, onkeydown: e => e.stopPropagation() }, L('Partie starten', 'Start a game'), h('span', { html: ico('right') })),
              h('span', { class: 'tdk-fr' }, L('Ergebnis', 'Result')))
            : h('div', { class: 'tdk-bt' },
              h('span', { class: 'tdk-go' }, done ? L('Am Automaten drehen', 'Spin the machine') : st ? L('Weiterspielen', 'Continue') : L('Duell annehmen', 'Accept duel'), h('span', { html: ico('right') })),
              h('a', { class: 'tdk-fr', href: '#/app/duell/freund', onclick: e => { e.stopPropagation(); tr('Heute', 'Tagesduell kompakt: Kommilitonen'); }, onkeydown: e => e.stopPropagation() }, L('Kommilitonen', 'Classmates'))))),
      h('span', { class: 'tdk-pz', html: SLOT_SVG + `<span class="tdk-pzt"><b>${done ? (win ? (drehs ? L('Dein Dreh wartet!', 'Your spin is ready!') : L('Gewonnen – Dreh genutzt', 'Won – spin used')) : L('Morgen neuer Herausforderer', 'New challenger tomorrow')) : L('Sieg = 1 Dreh am Automaten', 'Win = 1 spin on the slot machine')}</b><small>${L('Gewinn Accessoires für deinen Max', 'Win accessories for your Max')}</small></span><span class="tdk-acc" aria-hidden="true">${['krone', 'g-sonne', 'cap'].map(n => `<i><img src="/tutor/img/wd/${n}.webp" alt="" loading="lazy" decoding="async"></i>`).join('')}</span>` }),
      h('span', { class: 'tdk-pf', 'aria-hidden': 'true', html: ico('right') }));
    fc && fc.set && fc.set(done ? (lost ? 'happy' : win ? 'sad' : 'smug') : 'smug');
  };
  const oeffnen = () => { const sv = stand(); if (sv && sv.fertig && sv.erg === 's' && LO && LO.losCount()) return LO.openAutomat(); tr('Heute', 'Tagesduell kompakt'); openTagesquiz(); };
  // Bild wächst mit der Karte (Ben 12.12.: Figuren größer) – Höhe und Breite begrenzen
  try { new ResizeObserver(([e]) => { const W = e.contentRect.width, H = e.contentRect.height; if (!W || !H || !card.closest('.h5-rechts')) return; const hoch = H > 240, z = Math.max(.72, Math.min(1.3, (H - 66) / 150, (W - 50 - 12 - (hoch ? 200 : 268)) / 232)); card.style.setProperty('--z', z.toFixed(3)); card.classList.toggle('hoch', hoch); }).observe(card); } catch (e) {}
  card.addEventListener('click', oeffnen); card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); oeffnen(); } });
  import('./crewfig.js').then(m => { fc = m.crewFace(opF, g.id, { hoverEl: card }); malen(); }).catch(() => {});
  myFigNow().then(f => { try { figFace(meF, f, { follow: true }); } catch (e) {} }).catch(() => {});
  import('./los.js').then(m => { LO = m; malen(); }).catch(() => {});
  const neu = () => { if (card.isConnected) malen(); else { removeEventListener('bm:tdu', neu); removeEventListener('bm:los', neu); } };
  addEventListener('bm:tdu', neu); addEventListener('bm:los', neu);
  const tick = setInterval(() => { if (!card.isConnected) { if (card.dataset.da) clearInterval(tick); return; } card.dataset.da = '1'; if (!document.hidden && !document.documentElement.classList.contains('is-scr')) cdB.textContent = bis(); }, 1000);
  malen();
  return card;
}

// Tagesduell als Fenster – von überall (Heute, Kleiderschrank, Startseite, Duell-Seite), mit und ohne Konto
export function openTagesquiz() {
  const zu = () => { bg.classList.remove('on'); setTimeout(() => bg.remove(), 250); removeEventListener('keydown', esc); import('./quizton.js').then(T => T.stop()).catch(() => {}); };
  const esc = e => { if (e.key === 'Escape') zu(); };
  const card = h('div', { class: 'h5-mod hs td-mod', role: 'dialog', 'aria-modal': 'true', 'aria-label': L('Tagesduell', 'Daily duel') }, h('button', { class: 'h5-x', type: 'button', 'aria-label': L('Schließen', 'Close'), html: ico('x'), onclick: zu }), frageDesTages());
  const bg = h('div', { class: 'h5-bg', onclick: e => { if (e.target === bg) zu(); } }, card);
  document.body.appendChild(bg); addEventListener('keydown', esc); requestAnimationFrame(() => bg.classList.add('on'));
  tr('Tagesduell geöffnet', '');
}
export const openTagesduell = openTagesquiz;
