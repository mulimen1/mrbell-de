// Fahrplan-Leiste: Wer aus dem Klausur-Fahrplan an die Tafel kommt (?fp=<Fach>&fps=<Thema>), sieht oben im Gespräch,
// wo er im heutigen Paket steht – und schließt das Thema mit einem Tipp ab („Sitzt – weiter“), das nächste öffnet sich direkt.
import { h, ico, toast } from './util.js';
import { L } from './i18n.js';
import * as M from './me.js';
import * as FP from './fahrplan.js';
import { PAL } from './views/me.js';

const CSS = `
.fpl{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:12px;margin:0 auto 10px;width:100%;max-width:560px;box-sizing:border-box;padding:10px 10px 10px 12px;border-radius:20px;background:var(--panel,#fff);border:1px solid color-mix(in srgb,var(--c2) 26%,var(--line,#e5e5e5));box-shadow:0 16px 34px -24px var(--c2);text-align:left;animation:fpl-in .45s cubic-bezier(.16,1,.3,1)}
@keyframes fpl-in{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}
.fpl-ring{position:relative;width:44px;height:44px;border-radius:50%;background:conic-gradient(var(--c2) calc(var(--p)*1%),color-mix(in srgb,var(--c2) 14%,transparent) 0);display:grid;place-items:center}
.fpl-ring::before{content:"";position:absolute;inset:5px;border-radius:50%;background:var(--panel,#fff)}
.fpl-ring b{position:relative;font:800 12.5px/1 var(--sans,system-ui);color:var(--c2);font-variant-numeric:tabular-nums}
.fpl-m{display:grid;gap:2px;min-width:0}
.fpl-m small{font:700 10.5px/1.2 var(--mono,monospace);letter-spacing:.08em;text-transform:uppercase;color:var(--c2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.fpl-m b{font-size:14.5px;line-height:1.25;color:var(--ink,#111);overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.fpl-a{display:flex;align-items:center;gap:6px}
.fpl-go{display:inline-flex;align-items:center;gap:6px;height:40px;padding:0 14px;border:0;border-radius:999px;cursor:pointer;color:#fff;font:750 14px var(--sans,system-ui);background:linear-gradient(115deg,var(--c2),var(--c1));box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 10px 20px -12px var(--c2);white-space:nowrap;transition:transform .15s,filter .15s}
.fpl-go:hover{transform:translateY(-1px);filter:brightness(1.05)}
.fpl-go .ico{width:16px;height:16px}
.fpl-x{width:30px;height:30px;border:0;border-radius:50%;background:transparent;color:var(--mute,#777);cursor:pointer;display:grid;place-items:center}
.fpl-x:hover{background:var(--panel2,#f1f1f3);color:var(--ink,#111)}
.fpl-x .ico{width:15px;height:15px}
.fpl-l{font:650 12.5px var(--sans,system-ui);color:var(--mute,#777);text-decoration:none;white-space:nowrap}
.fpl-l:hover{color:var(--ink,#111);text-decoration:underline}
.fpl.ok .fpl-ring{background:linear-gradient(135deg,#4cc38a,#1c7a47)}.fpl.ok .fpl-ring::before{display:none}.fpl.ok .fpl-ring b{color:#fff}
@media (max-width:600px){.fpl{grid-template-columns:auto minmax(0,1fr);margin:0 12px 8px;width:auto}.fpl-a{grid-column:1/-1;justify-content:space-between}.fpl-go{flex:1;justify-content:center}}
.fpl.fix{position:fixed;z-index:9000;left:10px;right:10px;top:calc(env(safe-area-inset-top,0px) + 68px);width:auto;max-width:none;margin:0;grid-template-columns:auto minmax(0,1fr) auto;padding:8px 8px 8px 10px;gap:10px;border-radius:18px;box-shadow:0 18px 36px -18px rgba(0,0,0,.35)}
.fpl.fix .fpl-ring{width:38px;height:38px}.fpl.fix .fpl-ring b{font-size:11.5px}
.fpl.fix .fpl-m b{-webkit-line-clamp:1;font-size:14px}.fpl.fix .fpl-a{grid-column:auto}.fpl.fix .fpl-l{display:none}.fpl.fix .fpl-go{flex:none;height:38px;padding:0 12px;font-size:13.5px}
@media (max-width:760px){body.fpl-on .ai-board{padding-top:62px!important}}
@media (prefers-reduced-motion:reduce){.fpl{animation:none}.fpl-go{transition:none}}
`;

export function mount() {
  const q = new URLSearchParams(location.search);
  const fid = q.get('fp'), slug = q.get('fps');
  if (!fid || !slug || q.get('ziel') === 'quiz') return;
  try { if (sessionStorage.getItem('bm.fpx') === fid + ':' + slug) return; } catch (e) {}
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  let el = null, geschlossen = false;   // Nutzer hat die Leiste geschlossen – bleibt für dieses Thema weg (sonst baut der Takt sie neu auf)
  const onTutor = () => /^#\/app\/tutor\b/.test(location.hash || '') || !location.hash;
  const build = () => {
    const f = (M.getMe().faecher || []).find(x => x.id === fid); if (!f) return null;
    const P = FP.planFuer(f); if (!P) return null;
    const cur = P.themen.find(t => t.s === slug); if (!cur) return null;
    const [c1, c2] = PAL[f.farbe] || PAL.blau;
    const imPaket = P.heute.includes(cur), erledigt = P.done.has(cur.s);
    const next = P.heuteOffen.find(t => t.s !== cur.s);
    const nr = P.heute.filter(t => P.done.has(t.s)).length + (erledigt ? 0 : 1);
    const pct = imPaket ? Math.round(100 * P.heute.filter(t => P.done.has(t.s)).length / P.heute.length) : P.anteil;
    const box = h('div', { class: 'fpl' + (erledigt ? ' ok' : ''), style: { '--c1': c1, '--c2': c2, '--p': String(pct) }, role: 'region', 'aria-label': L('Klausur-Fahrplan', 'Exam plan') });
    const ring = h('span', { class: 'fpl-ring', title: L('Heutiges Paket', 'Today’s set') }, erledigt ? h('b', { html: ico('check') }) : h('b', {}, imPaket ? `${nr}/${P.heute.length}` : P.anteil + '%'));
    const mid = h('div', { class: 'fpl-m' }, h('small', {}, imPaket ? L(`Heute · ${f.name}`, `Today · ${f.name}`) : L(`Fahrplan · ${f.name}`, `Plan · ${f.name}`)), h('b', {}, cur.n));
    const goNext = t => { location.href = FP.themaHref(t, f); };
    const fertigLink = () => { try { sessionStorage.setItem('bm.fpFeier', f.id); } catch (e) {} location.href = (location.pathname.startsWith('/tutor') ? '/tutor/' : '/') + '#/app/faecher/' + f.id; };
    const btn = erledigt
      ? (next ? h('button', { class: 'fpl-go', type: 'button', onclick: () => { FP.fixiere(f); goNext(next); } }, L('Weiter: ', 'Next: ') + (next.n.length > 22 ? next.n.slice(0, 21) + '…' : next.n), h('span', { html: ico('right') }))
        : h('button', { class: 'fpl-go', type: 'button', onclick: fertigLink }, L('Zum Fahrplan', 'Back to plan'), h('span', { html: ico('right') })))
      : h('button', { class: 'fpl-go', type: 'button', onclick: () => {
          FP.markiere(f, cur.s, true);
          try { window.BM && window.BM.track('Fahrplan Thema sitzt', cur.s); } catch (e) {}
          if (next) { toast(L(`Abgehakt. Weiter mit „${next.n}“.`, `Ticked off. Next: ${next.n}`)); setTimeout(() => goNext(next), 650); }
          else if (imPaket) fertigLink();
          else { toast(L('Abgehakt.', 'Ticked off.')); redraw(); }
        } }, h('span', { html: ico('check') }), next ? L('Sitzt – weiter', 'Got it – next') : imPaket ? L('Sitzt – Tag geschafft', 'Got it – day done') : L('Sitzt', 'Got it'));
    const zu = h('a', { class: 'fpl-l', href: (location.pathname.startsWith('/tutor') ? '/tutor/' : '/') + '#/app/faecher/' + f.id }, L('Fahrplan', 'Plan'));
    const x = h('button', { class: 'fpl-x', type: 'button', 'aria-label': L('Leiste schließen', 'Close'), html: ico('x'), onclick: () => { try { sessionStorage.setItem('bm.fpx', fid + ':' + slug); } catch (e) {} geschlossen = true; box.remove(); el = null; document.body.classList.remove('fpl-on'); const top = document.querySelector('.room .rm-col .rm-topic'); if (top) top.style.display = ''; } });
    box.append(ring, mid, h('div', { class: 'fpl-a' }, btn, zu, x));
    return box;
  };
  const place = () => {
    if (geschlossen) return;
    if (!onTutor()) { if (el && !el.hidden) el.hidden = true; document.body.classList.remove('fpl-on'); return; }
    const col = document.querySelector('.room .rm-col');
    if (!col) return;
    // Handy mit offener Tafel: die Gesprächsspalte ist verdeckt – dann schwebt die Leiste oben über der Tafel
    const fix = innerWidth <= 760 || !col.offsetParent || col.getBoundingClientRect().height < 40;
    if (el && el.isConnected && el.classList.contains('fix') !== fix) { el.remove(); el = null; }
    if (!el || !el.isConnected) { el = build(); if (!el) return; const top = col.querySelector('.rm-topic'); if (top) top.style.display = 'none'; if (fix) { el.classList.add('fix'); document.body.appendChild(el); } else col.prepend(el); }
    document.body.classList.toggle('fpl-on', !!(el && fix));
    if (el.hidden) el.hidden = false;
  };
  const redraw = () => { if (el) el.remove(); el = null; place(); };
  FP.ladeThemen().then(() => {
    place();
    setInterval(place, 700);   // Raum und Tafel bauen sich nach dem Laden auf, Tafel kann auf- und zugehen   // Raum baut sich nach dem Laden auf
    addEventListener('hashchange', () => setTimeout(place, 150));
    // nur neu zeichnen, wenn sich am Fahrplan dieses Fachs etwas geändert hat (nicht bei XP o. Ä.)
    const sig = () => { const f = (M.getMe().faecher || []).find(x => x.id === fid); return JSON.stringify(f && f.fp && [f.fp.done, f.fp.tag]); };
    let alt = sig();
    M.onMe(() => { const n = sig(); if (n === alt) return; alt = n; if (el && el.isConnected) redraw(); });
  });
}
