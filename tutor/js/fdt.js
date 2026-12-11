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
.td-h{display:flex;align-items:center;gap:8px;font:600 11.5px/1 var(--mono,ui-monospace,monospace);letter-spacing:.16em;text-transform:uppercase;color:#5b3fc4;padding-right:44px}
.td-h .ico{width:15px;height:15px}
.td-i{all:unset;text-transform:none;cursor:pointer;display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:var(--panel2,#f1eefb);color:var(--ink2);font:800 11px/1 var(--sans);letter-spacing:0}
.td-sb{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;padding:14px 12px 12px;border-radius:20px;color:#fff;background:radial-gradient(120% 120% at 50% 0%,#8b6cff 0%,#5636d6 48%,#2b1878 100%)}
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
.td-in h3 em{font-style:normal;color:#5b3fc4}
.td-in p{margin:0;color:var(--ink2);line-height:1.5;font-size:14.5px}
.td-meta{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.td-chip{display:inline-flex;align-items:center;gap:6px;padding:6px 11px;border-radius:999px;background:var(--panel2,#f4f2fa);border:1px solid var(--line);font:700 12.5px/1.2 var(--sans);color:var(--ink2)}
.td-chip.str{background:#2b1878;border-color:#2b1878;color:#fff}
.td-prize{display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;padding:10px 14px;border-radius:16px;background:linear-gradient(110deg,#fff7db,#ffe9b0);border:1px solid #f5d27a;color:#5a3300;font:700 13.5px/1.35 var(--sans)}
.td-prize svg{width:40px;height:40px;flex:none}
.td-go{display:inline-flex;align-items:center;justify-content:center;gap:10px;height:54px;padding:0 26px;border:0;border-radius:999px;cursor:pointer;color:#2b1a00;background:linear-gradient(110deg,#f7c948,#f59e0b);font:850 17px/1 var(--sans);box-shadow:0 16px 28px -14px rgba(245,158,11,.9),inset 0 -3px 0 rgba(0,0,0,.1);transition:transform .15s,filter .15s;text-decoration:none}
.td-go:hover{transform:translateY(-2px);filter:brightness(1.04)}
.td-go .ico{width:18px;height:18px}
.td-go.purple{color:#fff;background:linear-gradient(110deg,#8b6cff,#5b3fc4);box-shadow:0 16px 28px -14px rgba(91,63,196,.85),inset 0 -3px 0 rgba(0,0,0,.12)}
.td-lk{display:inline-flex;align-items:center;gap:6px;color:#5b3fc4;font:750 14px/1.2 var(--sans);text-decoration:none}
.td-lk:hover{text-decoration:underline}.td-lk .ico{width:15px;height:15px}
.td-qh{display:flex;align-items:center;justify-content:space-between;gap:10px;font:750 12.5px/1.2 var(--sans);color:var(--mute)}
.td-q{margin:0;padding:16px 18px;border-radius:18px;background:linear-gradient(160deg,#f6f3ff,#ece6ff);color:#1d1442;font:750 17.5px/1.4 var(--sans)}
.td-time{position:relative;height:8px;border-radius:999px;background:var(--panel2,#eeeaf8);overflow:hidden}
.td-time b{position:absolute;inset:0;transform-origin:left;background:linear-gradient(90deg,#8b6cff,#5b3fc4);border-radius:inherit}
.td-time.hot b{background:linear-gradient(90deg,#fb923c,#dc2626)}
.td-time.aus{opacity:.35}
.td-o{display:grid;gap:9px}
.td-ob{position:relative;display:grid;grid-template-columns:auto 1fr;align-items:center;gap:12px;min-height:52px;padding:10px 14px;border:1.5px solid var(--line);border-radius:16px;background:var(--panel);color:var(--ink);font:650 15px/1.35 var(--sans);text-align:left;cursor:pointer;transition:border-color .15s,background .15s,transform .15s}
.td-ob:hover:not(:disabled){border-color:#8b6cff;transform:translateY(-1px)}
.td-ob .k{display:grid;place-items:center;width:30px;height:30px;border-radius:10px;background:var(--panel2,#f1eefb);font:800 13px/1 var(--sans);color:#5b3fc4}
.td-ob.ok{border-color:#22c55e;background:#effdf4}.td-ob.ok .k{background:#22c55e;color:#fff}
.td-ob.no{border-color:#ef4444;background:#fef2f2}.td-ob.no .k{background:#ef4444;color:#fff}
.td-ob:disabled{cursor:default}
.td-ob.dim{opacity:.55}
.td-ob.has-badge{padding-right:96px}
.td-bd{position:absolute;top:50%;display:grid;place-items:center;width:38px;height:38px;margin-top:-19px;border-radius:50%;background:#fff;border:2px solid #8b6cff;box-shadow:0 6px 14px -8px rgba(40,20,120,.6);animation:tdpop .35s cubic-bezier(.16,1,.3,1) both}
.td-bd.me{right:10px;border-color:#5b3fc4}.td-bd.op{right:52px;border-color:#f59e0b}
.td-bd > div{width:34px;height:34px}
.td-ob .td-bd.op:only-of-type{right:10px}
@keyframes tdpop{from{transform:scale(.3);opacity:0}}
.td-fb{display:grid;gap:10px}
.td-vd{display:flex;flex-wrap:wrap;gap:8px}
.td-vd span{display:inline-flex;align-items:center;gap:6px;padding:6px 11px;border-radius:999px;font:750 13px/1.2 var(--sans)}
.td-vd .ok{background:#dcfce7;color:#15803d}.td-vd .no{background:#fee2e2;color:#b91c1c}
.td-why{font-size:14px;color:var(--ink2);line-height:1.5}
.td-why summary{cursor:pointer;font-weight:750;color:#5b3fc4}
.td-why p{margin:6px 0 0}
.td-rb{display:grid;justify-items:center;gap:10px;padding:16px;border-radius:18px;background:var(--panel2,#f6f4fd);text-align:center}
.td-rb small{font:700 12px/1 var(--sans);letter-spacing:.1em;text-transform:uppercase;color:var(--mute)}
.td-rb b{font:900 28px/1 var(--sans);letter-spacing:-.03em}
.td-end{display:grid;justify-items:center;gap:12px;text-align:center;padding:6px 0 4px}
.td-end h3{margin:0;font:900 clamp(28px,4.5vw,36px)/1.05 var(--sans);letter-spacing:-.03em}
.td-end.win h3{color:#16a34a}.td-end.lost h3{color:#dc2626}
.td-end p{margin:0;max-width:44ch;color:var(--ink2);line-height:1.5}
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
.h5-mod.td-mod{width:min(640px,100%)}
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
    const frage = i => { const e = s.e[i]; return e != null && reserve[e] ? reserve[e].q : plan[Math.floor(i / Q)].fr[i % Q]; };
    const reihe = (q, i) => q[1].map((o, k) => ({ o, k: hash(tag + ':' + i + ':' + o + k) })).sort((a, b) => a.k - b.k).map(x => x.o);
    // Antwort des Gegners: richtig oder eine feste falsche
    const opWahl = (q, i) => { if (opOk[i]) return q[1][0]; const f = q[1].slice(1); return f[hash(tag + g.id + i) % f.length]; };
    const meOk = i => s.a[i] != null && s.a[i] === frage(i)[1][0];
    const punkte = () => { let me = 0, op = 0; for (let i = 0; i < s.a.length; i++) { if (meOk(i)) me++; if (opOk[i]) op++; } return { me, op }; };

    // Anzeigetafel: Du gegen den Herausforderer, Punkte, Runde x/3, Punkte je Frage
    const meF = h('div', { class: 'td-f' }), opF = h('div', { class: 'td-f' });
    const dMe = h('div', { class: 'td-dots' }), dOp = h('div', { class: 'td-dots' });
    const scMe = h('span', {}, '0'), scOp = h('span', {}, '0'), rd = h('span', { class: 'td-rd' });
    const tafel = h('div', { class: 'td-sb' },
      h('div', { class: 'td-p me' }, meF, h('b', {}, L('Du', 'You')), dMe),
      h('div', { class: 'td-mid' }, rd, h('div', { class: 'td-sc' }, scMe, h('i', {}, ':'), scOp), sterne(g.st)),
      h('div', { class: 'td-p' }, opF, h('b', {}, g.n), dOp));
    const fMe = figFace(meF, meFig, { follow: true }), fOp = figFace(opF, g.f, {});
    const malTafel = (cur = -1) => {
      const p = punkte(); scMe.textContent = String(p.me); scOp.textContent = String(p.op);
      const dots = (el, ok) => el.replaceChildren(...[0, 1, 2].map(r => h('span', {}, [0, 1, 2].map(k => { const i = r * Q + k; return h('i', { class: i < s.a.length ? (ok(i) ? 'ok' : 'no') : i === cur ? 'cur' : '' }); }))));
      dots(dMe, meOk); dots(dOp, i => opOk[i]);
      const r = Math.min(R, Math.floor((s.fertig ? N - 1 : cur >= 0 ? cur : Math.max(0, s.a.length - 1)) / Q) + 1);
      rd.textContent = s.fertig ? L('Endstand', 'Final') : s.a.length || cur >= 0 ? L(`Runde ${r}/${R}`, `Round ${r}/${R}`) : L(`${R} Runden`, `${R} rounds`);
    };
    const body = h('div', { class: 'td-b' });
    const card = h('section', { class: 'td' },
      h('div', { class: 'td-h' }, h('span', { html: ico('trophy') }), L('Tagesduell', 'Daily duel'), h('button', { class: 'td-i', type: 'button', 'aria-label': L('Spielregeln', 'Rules'), onclick: () => import('./los.js').then(m => m.openRules()) }, 'i')),
      tafel, body);
    ['copy', 'cut', 'contextmenu'].forEach(t => card.addEventListener(t, e => { if (!e.target.closest('details')) e.preventDefault(); }));   // Fragen nicht in eine KI kopieren
    const zeige = el => { if (body.firstChild && !reduce()) el.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.16,1,.3,1)' }); body.replaceChildren(el); };

    // Kleine Figuren, die auf die gewählte Antwort springen (werden pro Frage nur umgehängt)
    const bMe = h('span', { class: 'td-bd me', title: L('Deine Antwort', 'Your answer') }, h('div')), bOp = h('span', { class: 'td-bd op', title: L(`Antwort von ${g.n}`, `${g.n}’s answer`) }, h('div'));
    figFace(bMe.firstChild, meFig, {}); figFace(bOp.firstChild, g.f, {});

    // ----- Einstieg -----
    function intro() {
      malTafel(); fOp.set('smug');
      const n0 = serie();
      zeige(h('div', { class: 'td-in' },
        h('h3', {}, h('em', {}, g.n), L(' fordert dich heraus', ' challenges you')),
        h('p', {}, g.r + ' · ' + L(`${R} Runden à ${Q} Klausurfragen, jede mit Zeitlimit. Nach jeder Antwort siehst du, was ${g.n} getippt hat.`, `${R} rounds of ${Q} exam questions, each timed. After every answer you see what ${g.n} picked.`)),
        h('div', { class: 'td-meta' }, h('span', { class: 'td-chip str' }, sterne(g.st), staerkeWort(g.st)), ...plan.map((x, k) => h('span', { class: 'td-chip' }, `${k + 1} · ${x.t.n}`))),
        h('div', { class: 'td-prize', html: SLOT_SVG + `<span>${L('Gewinnst du, drehst du am Automaten – je mehr richtig, desto seltener das Accessoire.', 'Win and you spin the machine – the more you get right, the rarer the item.')}</span>` }),
        h('button', { class: 'td-go', type: 'button', onclick: () => { tr('Tagesduell', 'Start ' + g.id); merkeThemen(tag, plan.map(x => x.t.t)); save(); los(); } }, L('Duell annehmen', 'Accept the duel'), h('span', { html: ico('right') })),
        n0 >= 2 ? h('small', { class: 'td-lk', style: { color: 'var(--mute)' } }, L(`${n0} Tage in Folge gespielt`, `${n0}-day streak`)) : null));
    }

    // ----- Fair Play: Seite verlassen während einer offenen Frage -----
    let offen = false, tm = 0, ende = false;
    const onVis = () => {
      if (ende || !slot.isConnected) { document.removeEventListener('visibilitychange', onVis); return; }
      if (document.visibilityState === 'hidden') { if (!offen) return; offen = false; clearInterval(tm); s.w = (s.w || 0) + 1; s.pend = 1; save(); tr('Tagesduell', 'Verwarnung ' + s.w); }
      else if (s.pend) warn();
    };
    document.addEventListener('visibilitychange', onVis);
    function warn() {
      clearInterval(tm); offen = false;
      const n = s.w || 0, i = s.a.length;
      if (n >= 3) { s.dq = 1; s.pend = 0; save(); return ergebnis(); }
      const go = h('button', { class: 'td-go purple', type: 'button', onclick: () => {
        const benutzt = new Set(Object.values(s.e)); const k = reserve.findIndex((_, j) => !benutzt.has(j));
        if (k < 0) { s.a.push(null); s.pend = 0; s.q0 = null; save(); return weiter(); }   // keine Ersatzfrage mehr: zählt als falsch
        s.e[i] = k; s.pend = 0; s.q0 = { i, t: Date.now() }; save(); frageZeigen(i);
      } }, L('Ersatzfrage starten', 'Start replacement question'), h('span', { html: ico('right') }));
      fMe.set('sad');
      zeige(h('div', { class: 'td-warn', role: 'alert' }, h('span', { class: 'wi', html: ico('alert') }), h('small', {}, L(`Verwarnung ${n} von 3`, `Warning ${n} of 3`)),
        h('h3', {}, L('Mögliches Schummeln erkannt', 'Possible cheating detected')),
        h('p', {}, L('Du hast BWL Max während einer Frage verlassen. Die Frage wird ersetzt – du bekommst eine neue mit voller Zeit. Beim dritten Mal ist das Duell verloren.', 'You left BWL Max during a question. It gets replaced – you get a new one with full time. The third time, you lose the duel.')), go));
    }

    // ----- Fragen -----
    function los() { if (s.fertig) return ergebnis(); if (s.pend) return warn(); if (s.a.length >= N) return ergebnis(); frageZeigen(s.a.length); }
    function frageZeigen(i) {
      const q = frage(i), [text, , erkl] = q, opts = reihe(q, i), richtig = q[1][0], sek = sekFuer(text, q[1]);
      if (!(s.q0 && s.q0.i === i)) { s.q0 = { i, t: Date.now() }; save(); }
      malTafel(i); fMe.set('idle'); fOp.set('idle');
      const bar = h('b'), num = h('span', {}, String(sek));
      const zeit = h('div', { class: 'td-time', role: 'timer' }, bar);
      const fuss = h('div', { class: 'td-fb' });
      let fertig = false;
      const knoepfe = opts.map((o, k) => h('button', { class: 'td-ob', type: 'button', 'data-v': o, onclick: e => antwort(o, e.currentTarget) }, h('span', { class: 'k' }, 'ABCD'[k]), h('span', {}, o)));
      const r = Math.floor(i / Q), rt = (s.e[i] != null && reserve[s.e[i]] ? reserve[s.e[i]].t : plan[r].t);
      zeige(h('div', { class: 'td-b' },
        h('div', { class: 'td-qh' }, h('span', {}, L(`Runde ${r + 1}/${R} · ${rt.n}`, `Round ${r + 1}/${R} · ${rt.n}`) + (s.e[i] != null ? L(' · Ersatzfrage', ' · replacement') : '')), num),
        h('p', { class: 'td-q' }, text), zeit, h('div', { class: 'td-o' }, knoepfe), fuss));
      function antwort(o, btn) {
        if (fertig) return; fertig = true; offen = false; clearInterval(tm); zeit.classList.add('aus');
        const ok = o === richtig, ow = opWahl(q, i), ook = opOk[i];
        knoepfe.forEach(b => { b.disabled = true; const v = b.dataset.v; if (v === richtig) b.classList.add('ok'); else if (b === btn) b.classList.add('no'); else if (v !== ow) b.classList.add('dim'); });
        // Figuren auf die Antworten: deine und die des Gegners
        const bo = knoepfe.find(b => b.dataset.v === ow);
        if (btn) { btn.classList.add('has-badge'); btn.appendChild(bMe); }
        if (bo) { bo.classList.add('has-badge'); bo.appendChild(bOp); bOp.style.right = bo === btn ? '52px' : '10px'; }
        s.a.push(o == null ? null : o); s.q0 = null; save();
        fMe.pulse(ok ? 'happy' : 'sad', 1200); fOp.pulse(ook ? 'happy' : 'sad', 1200);
        try { navigator.vibrate && navigator.vibrate(ok ? 18 : [30, 40, 30]); } catch (e) {}
        malTafel();
        const letzte = s.a.length % Q === 0, p = punkte();
        fuss.replaceChildren(
          h('div', { class: 'td-vd' }, h('span', { class: ok ? 'ok' : 'no' }, o == null ? L('Du: Zeit um', 'You: time’s up') : ok ? L('Du: richtig', 'You: correct') : L('Du: falsch', 'You: wrong')), h('span', { class: ook ? 'ok' : 'no' }, `${g.n}: ` + (ook ? L('richtig', 'correct') : L('falsch', 'wrong')))),
          erkl ? h('details', { class: 'td-why' }, h('summary', {}, L('Warum?', 'Why?')), h('p', {}, erkl)) : null,
          letzte ? h('div', { class: 'td-rb' }, h('small', {}, L(`Runde ${s.a.length / Q} vorbei`, `Round ${s.a.length / Q} done`)), h('b', {}, `${p.me} : ${p.op}`), h('span', {}, p.me > p.op ? L('Du führst.', 'You’re ahead.') : p.me < p.op ? L(`${g.n} führt.`, `${g.n} is ahead.`) : L('Gleichstand.', 'Tied.'))) : null,
          h('button', { class: 'td-go purple', type: 'button', onclick: weiter }, s.a.length >= N ? L('Zum Ergebnis', 'See result') : letzte ? L(`Runde ${s.a.length / Q + 1} starten`, `Start round ${s.a.length / Q + 1}`) : L('Nächste Frage', 'Next question'), h('span', { html: ico('right') })));
      }
      const tick = () => {
        if (!slot.isConnected) { clearInterval(tm); return; }
        const left = Math.max(0, sek - (Date.now() - s.q0.t) / 1000);
        bar.style.transform = `scaleX(${left / sek})`; num.textContent = String(Math.ceil(left)) + ' s'; zeit.classList.toggle('hot', left <= 5);
        if (left <= 0) antwort(null, null);
      };
      offen = true; tick(); if (!fertig) tm = setInterval(tick, 100);
    }
    function weiter() { if (s.a.length >= N) return ergebnis(); frageZeigen(s.a.length); }

    // ----- Ergebnis -----
    function ergebnis() {
      ende = true; offen = false; clearInterval(tm); document.removeEventListener('visibilitychange', onVis);
      const p = punkte(); const op = s.dq ? Math.max(p.op, 1) : p.op;
      const erg = s.dq ? 'n' : p.me > p.op ? 's' : p.me < p.op ? 'n' : 'u';
      const neu = !s.fertig; s.fertig = 1; s.me = p.me; s.op = op; s.erg = erg; save();
      malTafel();
      fMe.set(erg === 's' ? 'happy' : erg === 'n' ? 'sad' : 'smug'); fOp.set(erg === 's' ? 'sad' : erg === 'n' ? 'happy' : 'smug');
      if (neu) { const d = ls.get('bm.fdtTage', []) || []; if (!d.includes(tag)) { d.push(tag); ls.set('bm.fdtTage', d.slice(-60)); } XP.gib('frage', 1); tr('Tagesduell', erg + ' ' + p.me + ':' + op + ' ' + g.id); if (erg === 's') ls.set('bm.tduSiege', (ls.get('bm.tduSiege', 0) || 0) + 1); }
      dispatchEvent(new Event('bm:tdu'));
      const el = h('div', { class: 'td-end ' + (erg === 's' ? 'win' : erg === 'n' ? 'lost' : '') },
        h('h3', {}, s.dq ? L('Disqualifiziert', 'Disqualified') : erg === 's' ? L('Gewonnen!', 'You won!') : erg === 'n' ? L('Verloren', 'Lost') : L('Unentschieden', 'Draw')),
        h('p', {}, s.dq ? L('Du hast die Seite dreimal während einer Frage verlassen. Morgen wartet ein neuer Herausforderer.', 'You left the page three times during a question. A new challenger is waiting tomorrow.')
          : erg === 's' ? L(`${p.me} : ${op} gegen ${g.n}. Dein Preis: ein Dreh am Automaten.`, `${p.me} : ${op} against ${g.n}. Your prize: a spin on the machine.`)
            : erg === 'n' ? L(`${p.me} : ${op} gegen ${g.n}. Morgen wartet ein neuer Herausforderer – und eine neue Chance auf den Automaten.`, `${p.me} : ${op} against ${g.n}. A new challenger is waiting tomorrow – and a new chance to spin.`)
              : L(`${p.me} : ${op}. Knapp – für den Automaten brauchst du einen Sieg. Morgen nochmal.`, `${p.me} : ${op}. Close – you need a win to spin. Try again tomorrow.`)));
      if (erg === 's') import('./los.js').then(LO => {
        LO.earnLos(p.me >= 9 ? 5 : p.me >= 7 ? 4 : p.me >= 5 ? 3 : 2, 'tag');
        el.insertBefore(LO.losCount() ? h('button', { class: 'td-go', type: 'button', onclick: () => { document.querySelector('.h5-bg')?.click(); LO.openAutomat(); } }, h('span', { html: ico('spark') }), L('Am Automaten drehen', 'Spin the machine'))
          : h('p', {}, L('Deinen Dreh von heute hast du schon genutzt.', 'You’ve already used today’s spin.')), el.children[2] || null);
        if (!reduce()) { const b = h('div', { class: 'td-burst' }); for (let j = 0; j < 26; j++) b.appendChild(h('i', { style: { '--x': (Math.random() * 2 - 1) * 200 + 'px', '--y': -(Math.random() * 160 + 40) + 'px', '--r': Math.random() * 540 + 'deg', '--h': j % 6 } })); card.appendChild(b); setTimeout(() => b.remove(), 1600); }
      }).catch(() => {});
      el.append(h('div', { class: 'td-lnks' },
        h('a', { class: 'td-lk', href: '#/app/duell', onclick: () => document.querySelector('.h5-bg')?.click() }, L('Kommilitonen herausfordern', 'Challenge classmates'), h('span', { html: ico('right') })),
        h('a', { class: 'td-lk', href: FP.themaHref(plan[0].t, TT.w.f), onclick: () => document.querySelector('.h5-bg')?.click() }, L(`${plan[0].t.n} an der Tafel`, `${plan[0].t.n} on the board`), h('span', { html: ico('right') }))));
      zeige(el);
    }

    slot.replaceChildren(card);
    if (s.fertig) ergebnis(); else if (s.a.length || s.pend || s.q0) los(); else intro();
  })();
  return slot;
}

// Tagesduell als Fenster – von überall (Heute, Kleiderschrank, Startseite, Duell-Seite), mit und ohne Konto
export function openTagesquiz() {
  const zu = () => { bg.classList.remove('on'); setTimeout(() => bg.remove(), 250); removeEventListener('keydown', esc); };
  const esc = e => { if (e.key === 'Escape') zu(); };
  const card = h('div', { class: 'h5-mod hs td-mod', role: 'dialog', 'aria-modal': 'true', 'aria-label': L('Tagesduell', 'Daily duel') }, h('button', { class: 'h5-x', type: 'button', 'aria-label': L('Schließen', 'Close'), html: ico('x'), onclick: zu }), frageDesTages());
  const bg = h('div', { class: 'h5-bg', onclick: e => { if (e.target === bg) zu(); } }, card);
  document.body.appendChild(bg); addEventListener('keydown', esc); requestAnimationFrame(() => bg.classList.add('on'));
  tr('Tagesduell geöffnet', '');
}
export const openTagesduell = openTagesquiz;
