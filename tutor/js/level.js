// Level & XP (Ben 12.12.2026): Wer aktiv in BWL Max ist, sammelt XP – auch wenn er ein Spiel verliert.
// Jedes Level braucht 50 XP mehr als das vorige. Aufstieg = Drehs am Automaten (los.js), alle 5 Level ein seltenes Accessoire.
// Speicher: me.xp (me.js, mit Konto im Konto) = { p: XP gesamt, l: ausgezahlt bis Level, k: { einmal-Schlüssel: Tag }, d: { t: Tag, todo, akt }, first: erste To-dos }
// Aufruf von überall per import('./level.js').then(m => m.xp(menge, { key, art })) – nichts hier lädt beim Start mit.
import { h, ico } from './util.js';
import { L } from './i18n.js';
import * as M from './me.js';

export const need = n => 100 + 50 * (n - 1);                 // XP von Level n nach n+1
export const startOf = n => { let s = 0; for (let k = 1; k < n; k++) s += need(k); return s; };
export const levelOf = p => { let n = 1; while (p >= startOf(n + 1)) n++; return n; };
// Titel bewusst frech (Ben 12.12.: „provokanter, reißerischer“)
const TITEL = ['', L('Ahnungslos', 'Clueless'), L('Hörsaal-Tourist', 'Lecture tourist'), L('Mitläufer', 'Tag-along'), L('Karteikarten-Junkie', 'Flashcard junkie'), L('Bilanz-Bandit', 'Balance bandit'), L('Klausurkiller', 'Exam killer'), L('Notenhai', 'Grade shark'), L('Prof-Schreck', 'Prof’s nightmare'), L('Dekan-Albtraum', 'Dean’s nightmare'), L('BWL-Gott', 'Business god')];
export const titel = n => TITEL[n] || L(`BWL-Gott ${n - 9}`, `Business god ${n - 9}`);
// Belohnung fürs Erreichen von Level n (nur, was es wirklich gibt)
export const belohnung = n => n < 2 ? { drehs: 0, rare: false } : { drehs: n % 5 === 0 ? 3 : n % 3 === 1 ? 2 : 1, rare: n % 5 === 0 };
export const belohnTxt = n => { const b = belohnung(n); if (!b.drehs) return L('Willkommen', 'Welcome'); return (b.drehs === 1 ? L('1 Dreh', '1 spin') : L(`${b.drehs} Drehs`, `${b.drehs} spins`)) + (b.rare ? L(' + seltenes Accessoire', ' + rare accessory') : ''); };

const tag = () => M.dayKey();
const st = () => { const x = M.getMe().xp; return x && typeof x === 'object' ? x : { p: 0, l: 1, k: {}, d: {}, first: 0 }; };
export const stand = () => { const x = st(), lv = levelOf(x.p || 0), a = startOf(lv); return { p: x.p || 0, lv, inLv: (x.p || 0) - a, need: need(lv), titel: titel(lv) }; };

// XP-Regeln (eine Stelle): Mengen und Tagesgrenzen
const REGEL = {
  todo: { n: 10, tag: 10 },          // To-do abgehakt: +10, höchstens 10 am Tag zählen; die ersten 3 überhaupt +25
  akt: { n: 2, tag: 120 },           // aktive Lernminute: +2, höchstens 120 Min. am Tag
  erstellt: { n: 40 },               // Lernzettel, Quiz, Karten … erstellt
  spiel: { n: 30 }, sieg: { n: 20 }, // Tagesduell, Schach, Duell gespielt (+20 bei Sieg)
  probe: { n: 60 }                   // Probeklausur fertig
};

let wartet = [];
export function xp(menge, { key = '', art = '' } = {}) {
  let plus = 0;
  M.updateMe(m => {
    const x = m.xp && typeof m.xp === 'object' ? m.xp : (m.xp = { p: 0, l: 1, k: {}, d: {}, first: 0 });
    x.k ||= {}; x.d ||= {};
    if (key) { if (x.k[key]) return; x.k[key] = tag(); const ks = Object.keys(x.k); if (ks.length > 400) ks.slice(0, ks.length - 400).forEach(q => delete x.k[q]); }
    if (x.d.t !== tag()) x.d = { t: tag(), todo: 0, akt: 0 };
    let n = menge;
    if (art === 'todo') { if ((x.first || 0) < 3) { x.first = (x.first || 0) + 1; n = 25; } else { if (x.d.todo >= REGEL.todo.tag) return; x.d.todo++; n = REGEL.todo.n; } }
    if (art === 'akt') { if (x.d.akt >= REGEL.akt.tag) return; x.d.akt++; n = REGEL.akt.n; }
    x.p = (x.p || 0) + n; plus = n;
  }, { quiet: true });
  if (!plus) return 0;
  dispatchEvent(new CustomEvent('bm:xp', { detail: { plus, art } }));
  aufstieg();
  return plus;
}
// Bequeme Aufrufe
export const todo = () => xp(0, { art: 'todo' });
export const aktMin = () => xp(0, { art: 'akt' });
export const erstellt = () => xp(REGEL.erstellt.n, { art: 'erstellt' });
// siegXp: eigene Summe bei Sieg (Ben 12.12.: Schach-Sieg = 150 XP)
export const spiel = (key, sieg, siegXp) => xp(sieg ? (siegXp || REGEL.spiel.n + REGEL.sieg.n) : REGEL.spiel.n, { key, art: 'spiel' });
export const probe = key => xp(REGEL.probe.n, { key, art: 'probe' });

// Neue Level auszahlen (einmal je Level, auch auf anderen Geräten nicht doppelt: l steht im Konto)
async function aufstieg() {
  const x = st(), lv = levelOf(x.p || 0); if (lv <= (x.l || 1)) return;
  const von = (x.l || 1) + 1;
  M.updateMe(m => { m.xp.l = lv; }, { quiet: true });
  let LO = null; try { LO = await import('./los.js'); } catch (e) {}
  const neu = [];
  for (let n = von; n <= lv; n++) {
    const b = belohnung(n); let rare = null;
    if (LO && b.drehs) LO.giveLos(b.drehs, 4);
    if (LO && b.rare) { for (const [slot, ids] of Object.entries(LO.RARE)) { const id = ids.find(i => !LO.owns(slot, i)); if (id) { LO.grant(slot, id); rare = [slot, id]; break; } } if (!rare && LO) LO.giveLos(1, 5); }
    neu.push({ n, b, rare });
  }
  try { window.BM && window.BM.track('Level', String(lv)); } catch (e) {}
  wartet.push(...neu); zeigeAufstieg();
}

// ---------- Oberfläche ----------
let cssOn = false;
const CSS = `
.lvl{display:inline-flex;align-items:center;gap:12px;max-width:100%;padding:9px 10px 9px 9px;border-radius:20px;background:var(--panel);border:1px solid color-mix(in srgb,var(--ink) 8%,transparent);box-shadow:0 1px 2px rgba(20,30,70,.05),0 14px 30px -24px rgba(20,40,110,.35);box-sizing:border-box}
.lvl-ring{all:unset;cursor:pointer;--p:0;position:relative;display:grid;place-items:center;width:48px;height:48px;border-radius:50%;flex:none;background:conic-gradient(#2563eb calc(var(--p) * 1%),color-mix(in srgb,#2563eb 14%,var(--panel)) 0)}
.lvl-ring::before{content:"";position:absolute;inset:5px;border-radius:50%;background:var(--panel)}
.lvl-ring b{position:relative;font:900 19px/1 var(--sans);color:var(--ink);font-variant-numeric:tabular-nums}
.lvl-ring:focus-visible,.lvl-b:focus-visible{outline:2px solid #2563eb;outline-offset:3px}
.lvl-tx{all:unset;cursor:pointer;display:grid;gap:5px;width:200px;min-width:0}
.lvl-tx b{font:800 14px/1.1 var(--sans);color:var(--ink);letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lvl-tx small{font:600 11.5px/1.2 var(--sans);color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lvl-bar{height:6px;border-radius:6px;background:color-mix(in srgb,#2563eb 13%,var(--panel));overflow:hidden}.lvl-bar i{display:block;height:100%;border-radius:6px;background:linear-gradient(90deg,#60a5fa,#1d4ed8);transition:width .6s cubic-bezier(.3,1.2,.5,1)}
.lvl-acc{display:flex;padding-left:4px}.lvl-acc i{display:grid;place-items:center;width:30px;height:30px;margin-left:-9px;border-radius:50%;background:var(--panel);border:1.5px solid color-mix(in srgb,#3b82f6 30%,var(--line,#e5e7eb));box-shadow:0 3px 8px -5px rgba(0,0,0,.35)}.lvl-acc i:first-child{margin-left:0}.lvl-acc img{width:21px;height:21px;object-fit:contain}
.lvl-rw{all:unset;cursor:pointer;box-sizing:border-box;display:inline-flex;align-items:center;gap:10px;height:56px;padding:0 16px 0 8px;border-radius:16px;background:linear-gradient(135deg,color-mix(in srgb,#3b82f6 12%,var(--panel)),color-mix(in srgb,#3b82f6 5%,var(--panel)));border:1.5px dashed color-mix(in srgb,#3b82f6 45%,transparent);transition:transform .15s}
.lvl-rw:hover{transform:translateY(-1px)}
.lvl-rwi{display:grid;place-items:center;width:40px;height:40px;border-radius:12px;background:var(--panel);box-shadow:0 4px 10px -6px rgba(29,78,216,.5)}.lvl-rwi svg{width:32px;height:32px}
.lvl-rwt{display:grid;gap:3px}.lvl-rwt small{font:750 10.5px/1 var(--sans);letter-spacing:.07em;text-transform:uppercase;color:#1d4ed8}.lvl-rwt b{font:850 15px/1.1 var(--sans);color:var(--ink);white-space:nowrap}
.lvl-sep{width:1px;align-self:stretch;margin:2px 2px;background:color-mix(in srgb,var(--ink) 8%,transparent)}
.lvl-b{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:8px;height:42px;padding:0 13px 0 6px;border-radius:13px;background:var(--panel);border:1px solid color-mix(in srgb,var(--ink) 10%,transparent);font:750 13.5px/1 var(--sans);color:var(--ink);white-space:nowrap;box-sizing:border-box;transition:transform .15s,box-shadow .15s}
.lvl-b:hover{transform:translateY(-1px);box-shadow:0 8px 16px -12px rgba(15,23,42,.5)}
.lvl-b svg{width:30px;height:30px;flex:none}
.lvl-n{display:grid;place-items:center;min-width:20px;height:20px;padding:0 6px;border-radius:10px;box-sizing:border-box;background:color-mix(in srgb,var(--ink) 8%,transparent);color:var(--mute);font:850 11px/1 var(--sans)}
.lvl-n.an{background:linear-gradient(135deg,#3b82f6,#1d4ed8);color:#fff;box-shadow:0 4px 10px -5px #1d4ed8}
.lvl-hg{display:grid;place-items:center;width:30px;height:30px;border-radius:10px;background:color-mix(in srgb,#3b82f6 12%,var(--panel));color:#1d4ed8}.lvl-hg svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.lvl-sw{position:relative;display:inline-grid;grid-template-columns:1fr 1fr;padding:3px;gap:2px;border-radius:13px;background:color-mix(in srgb,var(--ink) 5%,transparent);isolation:isolate}
.lvl-th{position:absolute;z-index:-1;top:3px;bottom:3px;left:3px;width:calc(50% - 4px);border-radius:10px;background:var(--panel);box-shadow:0 2px 8px -2px rgba(15,23,42,.3);transition:transform .38s cubic-bezier(.3,1.35,.5,1)}
.lvl-sw.marie .lvl-th{transform:translateX(calc(100% + 2px))}
.lvl-sw button{transition:color .25s}.lvl-sw button img{transition:transform .38s cubic-bezier(.3,1.35,.5,1)}.lvl-sw button.on img{transform:scale(1.08)}
.lvl-sw button{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 10px 0 3px;border-radius:10px;font:750 12.5px/1 var(--sans);color:var(--mute)}
.lvl-sw button.on{color:var(--ink)}
.lvl-sw img{width:30px;height:30px;border-radius:50%;object-fit:cover;background:#fff}
.lvl-plus{position:fixed;z-index:9990;pointer-events:none;padding:6px 11px;border-radius:999px;background:linear-gradient(135deg,#3b82f6,#1d4ed8);color:#fff;font:850 13px/1 var(--sans);box-shadow:0 10px 20px -10px #1d4ed8;animation:lvlPlus 1.4s ease forwards}
@keyframes lvlPlus{0%{opacity:0;transform:translateY(6px) scale(.8)}15%{opacity:1;transform:none}75%{opacity:1}100%{opacity:0;transform:translateY(-22px)}}
@media (max-width:900px){.lvl-sw button span{display:none}.lvl-sw button{padding:0 3px}.lvl-tx{width:150px}}
@media (max-width:640px){.lvl{flex-wrap:wrap}.lvl-sep{display:none}.lvl-b span.lvl-t{display:none}}
/* Level-Pfad */
.lvp{width:min(1060px,calc(100vw - 32px));max-height:calc(100vh - 40px);overflow:auto;padding:26px 28px;border-radius:28px;background:var(--panel);box-shadow:0 40px 80px -30px rgba(0,0,0,.45);box-sizing:border-box}
.lvp-bg{position:fixed;inset:0;z-index:9000;display:grid;place-items:center;background:rgba(15,23,42,.38);backdrop-filter:blur(3px);opacity:0;transition:opacity .2s}.lvp-bg.on{opacity:1}
.lvp-h{display:flex;align-items:center;gap:16px;margin-bottom:22px}.lvp-h .lvl-ring{width:60px;height:60px}.lvp-h .lvl-ring b{font-size:24px}
.lvp-h h2{margin:0;font:850 22px/1.1 var(--sans);color:var(--ink);letter-spacing:-.02em}.lvp-h small{display:block;font:600 13px/1.3 var(--sans);color:var(--mute)}
.lvp-h .lvl-bar{width:min(320px,50vw);margin:7px 0 5px}
.lvp-x{all:unset;cursor:pointer;margin-left:auto;display:grid;place-items:center;width:38px;height:38px;border-radius:12px;background:color-mix(in srgb,var(--ink) 6%,transparent);color:var(--ink)}.lvp-x .ico{width:16px;height:16px}
.lvp-path{position:relative;display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:8px;margin-bottom:24px;overflow-x:auto}
.lvp-path::before{content:"";position:absolute;left:6%;right:6%;top:21px;height:4px;border-radius:4px;background:linear-gradient(90deg,#2563eb 0 var(--fill),color-mix(in srgb,var(--ink) 9%,transparent) var(--fill))}
.lvp-n{position:relative;display:grid;justify-items:center;align-content:start;text-align:center;gap:3px}
.lvp-d{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:var(--panel);border:3px solid color-mix(in srgb,var(--ink) 10%,transparent);box-sizing:border-box;font:900 16px/1 var(--sans);color:var(--mute);margin-bottom:6px}.lvp-d .ico{width:18px;height:18px}
.lvp-n.done .lvp-d{background:#2563eb;border-color:#2563eb;color:#fff}.lvp-n.now .lvp-d{border-color:#2563eb;color:#1d4ed8;box-shadow:0 0 0 6px color-mix(in srgb,#3b82f6 18%,transparent)}
.lvp-n b{font:800 13px/1.1 var(--sans);color:var(--ink)}.lvp-n small{font:600 11px/1.2 var(--sans);color:var(--mute)}
.lvp-n em{font-style:normal;margin-top:6px;padding:6px 7px;border-radius:10px;background:color-mix(in srgb,#3b82f6 8%,var(--panel));border:1px solid color-mix(in srgb,#3b82f6 22%,transparent);font:700 11px/1.3 var(--sans);color:#1d4ed8}
.lvp-n.next em{background:linear-gradient(135deg,#3b82f6,#1d4ed8);border-color:#1d4ed8;color:#fff;box-shadow:0 10px 18px -10px #1d4ed8}
.lvp-n.done em,.lvp-n.now em{background:color-mix(in srgb,var(--ink) 4%,transparent);border-color:transparent;color:var(--mute);text-decoration:line-through}
.lvp-n i{font-style:normal;font:600 10.5px/1 var(--sans);color:var(--mute);margin-top:3px}
.lvp-xp{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px}.lvp-xp > b{grid-column:1/-1;font:800 15px/1 var(--sans);color:var(--ink);margin-bottom:2px}
.lvp-xp div{display:flex;flex-direction:column;justify-content:space-between;gap:8px;padding:12px 13px;border-radius:16px;background:color-mix(in srgb,var(--ink) 3%,var(--panel));border:1px solid color-mix(in srgb,var(--ink) 7%,transparent)}
.lvp-xp span{font:750 13px/1.25 var(--sans);color:var(--ink)}.lvp-xp span small{display:block;margin-top:3px;font:550 11.5px/1.3 var(--sans);color:var(--mute)}.lvp-xp strong{font:900 17px/1 var(--sans);color:#1d4ed8}
@media (max-width:760px){.lvp{padding:20px 16px}.lvp-path{grid-template-columns:repeat(8,120px)}.lvp-xp{grid-template-columns:1fr 1fr}}
/* Aufstieg */
.lvu{position:relative;width:min(420px,calc(100vw - 32px));padding:30px 26px 24px;border-radius:28px;background:var(--panel);text-align:center;box-shadow:0 40px 80px -30px rgba(0,0,0,.5);box-sizing:border-box;animation:lvuIn .5s cubic-bezier(.3,1.5,.5,1)}
@keyframes lvuIn{from{transform:scale(.8);opacity:0}}
.lvu .lvl-ring{width:96px;height:96px;margin:0 auto 14px;--p:100}.lvu .lvl-ring::before{inset:8px}.lvu .lvl-ring b{font-size:40px}
.lvu small{display:block;font:800 11px/1 var(--sans);letter-spacing:.12em;text-transform:uppercase;color:#1d4ed8}
.lvu h2{margin:8px 0 6px;font:900 26px/1.1 var(--sans);letter-spacing:-.03em;color:var(--ink)}.lvu p{margin:0 0 18px;font:600 14px/1.45 var(--sans);color:var(--mute)}
.lvu-r{display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-bottom:20px}.lvu-r span{display:inline-flex;align-items:center;gap:8px;padding:9px 13px;border-radius:14px;background:color-mix(in srgb,#3b82f6 9%,var(--panel));font:800 14px/1 var(--sans);color:#1d4ed8}.lvu-r svg{width:28px;height:28px}.lvu-r img{width:28px;height:28px;object-fit:contain}
.lvu-b{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
.lvu-b button{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:7px;height:44px;padding:0 18px;border-radius:14px;font:750 14.5px/1 var(--sans);background:color-mix(in srgb,var(--ink) 7%,transparent);color:var(--ink)}
.lvu-b button.go{background:linear-gradient(135deg,#3b82f6,#1d4ed8);color:#fff;box-shadow:0 12px 22px -12px #1d4ed8}
@media (prefers-reduced-motion:reduce){.lvu,.lvl-plus{animation:none}}
`;
const css = () => { if (cssOn) return; cssOn = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); };
const HANGER = '<svg viewBox="0 0 24 24"><path d="M12 7a2 2 0 1 1 2-2"/><path d="M12 7v1.5L3.5 14.2A1.5 1.5 0 0 0 4.3 17h15.4a1.5 1.5 0 0 0 .8-2.8L12 8.5"/></svg>';
let SLOT = '';
const slot = () => SLOT ? Promise.resolve(SLOT) : import('./fdt.js').then(m => (SLOT = m.SLOT_SVG)).catch(() => '');
const pct = s => Math.max(0, Math.min(100, Math.round(s.inLv / s.need * 100)));

// Leiste auf Heute: Level, Automat, Umkleide, Max/Marie
export function levelLeiste() {
  css();
  const el = h('div', { class: 'lvl' });
  let LO = null, F = null;
  const malen = () => {
    const s = stand(), n = LO ? LO.losCount() : 0, marie = F ? F.PERSONA() === 'marie' : document.documentElement.dataset.persona === 'marie';
    const ring = h('button', { class: 'lvl-ring', type: 'button', style: { '--p': String(pct(s)) }, 'aria-label': L(`Level ${s.lv} – Level-Pfad öffnen`, `Level ${s.lv} – open level path`), onclick: openPfad }, h('b', {}, String(s.lv)));
    el.replaceChildren(...(el._vorne ? [el._vorne] : []), ring,   // _vorne: großer Max ganz links (heuteplan.js, Ben 12.12.)
      h('button', { class: 'lvl-tx', type: 'button', onclick: openPfad, title: L('Level-Pfad: was es pro Level gibt', 'Level path: rewards per level') },
        h('b', {}, L(`Level ${s.lv} · ${s.titel}`, `Level ${s.lv} · ${s.titel}`)),
        h('span', { class: 'lvl-bar' }, h('i', { style: { width: pct(s) + '%' } })),
        h('small', {}, L(`${s.inLv} / ${s.need} XP · noch ${s.need - s.inLv} XP bis Level ${s.lv + 1}`, `${s.inLv} / ${s.need} XP · ${s.need - s.inLv} XP to level ${s.lv + 1}`))),
      // Was der nächste Level bringt – groß und eindeutig (Ben 12.12.)
      h('button', { class: 'lvl-rw', type: 'button', onclick: openPfad, title: L('Alle Belohnungen ansehen', 'See all rewards') }, h('span', { class: 'lvl-rwi lvl-myst', 'aria-hidden': 'true' }, ['cap', 'krone', 'g-sonne'].map(n => h('i', {}, h('img', { src: `/tutor/img/wd/${n}.webp`, alt: '', loading: 'lazy', decoding: 'async' }), h('b', {}, '?')))), h('span', { class: 'lvl-rwt' }, h('small', {}, L(`Level ${s.lv + 1} bringt`, `Level ${s.lv + 1} gives`)), h('b', {}, belohnTxt(s.lv + 1)))),
      h('span', { class: 'lvl-sep' }),
      h('button', { class: 'lvl-b auto', type: 'button', title: n ? L('Am Automaten drehen', 'Spin the machine') : L('Drehs gibt’s für gewonnene Tagesduelle, Schachpartien und jeden Level-Aufstieg', 'Win duels, chess games or level up to get spins'), onclick: () => import('./los.js').then(m => m.openAutomat()) },
        h('span', { html: SLOT }), h('span', { class: 'lvl-t' }, L('Automat', 'Slot machine')), h('span', { class: 'lvl-n' + (n ? ' an' : '') }, String(n))),
      h('button', { class: 'lvl-b umk', type: 'button', onclick: () => import('./wardrobe.js').then(m => m.openWardrobe('heute')) }, h('span', { class: 'lvl-hg', html: HANGER }), h('span', { class: 'lvl-t' }, L('Umkleide', 'Wardrobe')), h('span', { class: 'lvl-acc', 'aria-hidden': 'true' }, ['krone', 'g-sonne', 'cap'].map(n => h('i', {}, h('img', { src: `/tutor/img/wd/${n}.webp`, alt: '', loading: 'lazy', decoding: 'async' }))))),
      h('span', { class: 'lvl-sw' + (marie ? ' marie' : ''), role: 'group', 'aria-label': L('Wer lernt mit dir?', 'Who studies with you?') }, h('i', { class: 'lvl-th', 'aria-hidden': 'true' }),
        h('button', { type: 'button', class: marie ? '' : 'on', 'aria-pressed': String(!marie), onclick: () => wechsel('max') }, h('img', { src: '/tutor/img/max-face-logo.png', alt: '' }), h('span', {}, 'Max')),
        h('button', { type: 'button', class: marie ? 'on' : '', 'aria-pressed': String(marie), onclick: () => wechsel('marie') }, h('img', { src: '/tutor/img/marie-face2-164.png', alt: '' }), h('span', {}, 'Marie'))));
    if (el._extra) el.append(h('span', { class: 'lvl-sep' }), el._extra);   // z. B. das Menü (mission.js)
  };
  // Wechsel Max ↔ Marie (Ben 12.12.: weicher Übergang): Schalter gleitet, Köpfe drehen sich weg und kommen als die andere Figur zurück
  let wechselt = false;
  const wechsel = p => import('./face.js').then(async f => {
    if (f.PERSONA() === p || wechselt) return; wechselt = true;
    const sw = el.querySelector('.lvl-sw'); if (sw) { sw.classList.toggle('marie', p === 'marie'); sw.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', (i === 1) === (p === 'marie'))); }
    const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const koepfe = () => [...document.querySelectorAll('.h5-maxf, .asst-bub, .tdk-f:not(.op)')].filter(k => k.getBoundingClientRect().width > 20);
    const vorher = koepfe();
    if (!ruhig) await Promise.all(vorher.map(k => k.animate([{ transform: 'none', opacity: 1 }, { transform: 'rotateY(90deg) scale(.85)', opacity: .2 }], { duration: 220, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' }).finished.catch(() => {})));
    f.setPersona(p);
    await new Promise(r => setTimeout(r, 60));
    [...new Set([...vorher, ...koepfe()])].forEach(k => { k.getAnimations().forEach(a => a.cancel()); if (!ruhig) k.animate([{ transform: 'rotateY(-90deg) scale(.85)', opacity: .2 }, { transform: 'rotateY(0) scale(1.06)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.9,.3,1)' }); });
    wechselt = false; malen();
  }).catch(() => { wechselt = false; });
  const neu = () => { if (!el.isConnected) { removeEventListener('bm:xp', auf); removeEventListener('bm:los', neu); removeEventListener('bm:persona', neu); return; } malen(); };
  const auf = e => { neu(); const p = e && e.detail && e.detail.plus; if (p && el.isConnected && e.detail.art !== 'akt') { const r = el.querySelector('.lvl-ring').getBoundingClientRect(); if (r.width) { const b = h('span', { class: 'lvl-plus', style: { left: r.left + 'px', top: (r.top - 8) + 'px' } }, `+${p} XP`); document.body.appendChild(b); setTimeout(() => b.remove(), 1500); } } };
  addEventListener('bm:xp', auf); addEventListener('bm:los', neu); addEventListener('bm:persona', neu);
  malen();
  Promise.all([import('./los.js'), import('./face.js'), slot()]).then(([lo, f]) => { LO = lo; F = f; malen(); }).catch(() => {});
  return el;
}

function overlay(inner) {
  const bg = h('div', { class: 'lvp-bg' }, inner);
  const zu = () => { bg.classList.remove('on'); setTimeout(() => bg.remove(), 200); removeEventListener('keydown', key); };
  const key = e => { if (e.key === 'Escape') zu(); };
  bg.addEventListener('click', e => { if (e.target === bg) zu(); }); addEventListener('keydown', key);
  document.body.appendChild(bg); requestAnimationFrame(() => bg.classList.add('on'));
  return zu;
}

// Level-Pfad: pro Level, was es gibt, und wie man XP sammelt
export async function openPfad() {
  css(); await slot();
  const s = stand(), a = Math.max(1, Math.min(s.lv - 3, s.lv)), lv = Array.from({ length: 8 }, (_, i) => a + i);
  const fill = Math.round(Math.max(0, Math.min(1, (s.lv - a + pct(s) / 100) / 7)) * 88 + 6) + '%';
  const XPQ = [[L('To-do erledigt', 'To-do done'), '+10', L('die ersten 3 überhaupt +25', 'your first 3 ever +25')], [L('Etwas erstellen', 'Create something'), '+40', L('Lernzettel, Quiz, Karten …', 'Notes, quiz, cards …')], [L('Aktive Lernzeit', 'Active study time'), L('+2 / Min.', '+2 / min'), L('nur wenn du wirklich dran bist', 'only while you’re really at it')], [L('Tagesduell, Schach, Duell', 'Duel, chess'), '+30', L('auch wenn du verlierst · Sieg 50, Schach-Sieg 150', 'even if you lose · win 50, chess win 150')], [L('Probeklausur', 'Practice exam'), '+60', L('fertig geschrieben', 'finished')]];
  let zu = () => {};
  const box = h('div', { class: 'lvp', role: 'dialog', 'aria-modal': 'true', 'aria-label': L('Level-Pfad', 'Level path') },
    h('div', { class: 'lvp-h' }, h('span', { class: 'lvl-ring', style: { '--p': String(pct(s)) } }, h('b', {}, String(s.lv))),
      h('div', {}, h('h2', {}, L(`Level ${s.lv} · ${s.titel}`, `Level ${s.lv} · ${s.titel}`)), h('span', { class: 'lvl-bar', style: { display: 'block' } }, h('i', { style: { width: pct(s) + '%' } })), h('small', {}, L(`${s.inLv} / ${s.need} XP – noch ${s.need - s.inLv} XP bis Level ${s.lv + 1}`, `${s.inLv} / ${s.need} XP – ${s.need - s.inLv} XP to level ${s.lv + 1}`))),
      h('button', { class: 'lvp-x', type: 'button', 'aria-label': L('Schließen', 'Close'), html: ico('x'), onclick: () => zu() })),
    h('div', { class: 'lvp-path', style: { '--fill': fill } }, lv.map(n => h('div', { class: 'lvp-n' + (n < s.lv ? ' done' : n === s.lv ? ' now' : n === s.lv + 1 ? ' next' : '') },
      h('span', { class: 'lvp-d', html: n < s.lv ? ico('check') : '' }, n < s.lv ? null : String(n)), h('b', {}, L(`Level ${n}`, `Level ${n}`)), h('small', {}, titel(n)), h('em', {}, belohnTxt(n)), h('i', {}, n > 1 ? L(`${need(n - 1)} XP`, `${need(n - 1)} XP`) : '—')))),
    h('div', { class: 'lvp-xp' }, h('b', {}, L('So sammelst du XP', 'How to earn XP')), XPQ.map(([t, n, sub], i) => h('div', {}, h('i', { class: 'lvp-ic', html: ico(['check', 'spark', 'clock', 'trophy', 'exam'][i] || 'star') }), h('span', {}, t, h('small', {}, sub)), h('strong', {}, n)))));
  zu = overlay(box);
}

// Aufstieg feiern (nacheinander, falls mehrere Level auf einmal)
let zeigt = false;
async function zeigeAufstieg() {
  if (zeigt || !wartet.length) return; zeigt = true;
  css(); await slot(); let F = null; try { F = await import('./face.js'); } catch (e) {}
  const all = wartet.splice(0), top = all[all.length - 1].n, drehs = all.reduce((q, x) => q + x.b.drehs, 0), rare = all.filter(x => x.rare);
  let zu = () => {};
  const box = h('div', { class: 'lvu', role: 'dialog', 'aria-modal': 'true' },
    h('span', { class: 'lvl-ring' }, h('b', {}, String(top))), h('small', {}, L('Level geschafft', 'Level up')), h('h2', {}, L(`Level ${top} · ${titel(top)}`, `Level ${top} · ${titel(top)}`)),
    h('p', {}, L('Stark. Dafür gibt’s:', 'Nice. You get:')),
    h('div', { class: 'lvu-r' }, drehs ? h('span', { html: SLOT + (drehs === 1 ? L('1 Dreh', '1 spin') : L(`${drehs} Drehs`, `${drehs} spins`)) }) : null, ...rare.map(x => h('span', {}, h('img', { src: F ? F.wdSrc(x.rare[1], x.rare[0]) : '', alt: '' }), L('Seltenes Accessoire', 'Rare accessory')))),
    h('div', { class: 'lvu-b' }, h('button', { type: 'button', onclick: () => zu() }, L('Später', 'Later')), drehs ? h('button', { class: 'go', type: 'button', onclick: () => { zu(); import('./los.js').then(m => m.openAutomat()); } }, L('Jetzt drehen', 'Spin now')) : null));
  const z0 = overlay(box); zu = () => { z0(); zeigt = false; setTimeout(zeigeAufstieg, 300); };
  try { (await import('./util.js')).confetti({ n: 80 }); } catch (e) {}
}
