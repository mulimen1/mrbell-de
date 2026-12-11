// Immer da, neben Max: Taschenrechner und BWL-Lexikon. Öffnen sich als kleines Fenster (Handy: von unten),
// man bleibt genau da, wo man ist. Rechnen mit expr-eval (MIT), eigene Vorverarbeitung für %, Grad, ×/÷, Komma.
import { h, ico, ls } from './util.js';
import { L } from './i18n.js';
import { XMAS } from './face.js';
// Nur schreiben, wenn sich etwas ändert: place() läuft alle 0,7 s – jedes „hidden“ neu setzen ließ wegen :has(…[hidden])-Regeln die ganze Seite neu berechnen (Ruckeln)
const setHid = (el, v) => { if (el.hidden !== v) el.hidden = v; };
const setSt = (el, k, v) => { if (el.style[k] !== v) el.style[k] = v; };
const tgc = (el, c, v) => { v = !!v; if (el.classList.contains(c) !== v) el.classList.toggle(c, v); };

let mounted = false, dock, panel = null, which = '', xmB = null, wdB = null;
const CSS_V = 11;

export const HANGER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7.6V7a2 2 0 1 0-2-2"/><path d="M12 7.6 3.4 13.9c-.9.7-.4 2.1.7 2.1h15.8c1.1 0 1.6-1.4.7-2.1z"/></svg>';
const ICON = {
  calc: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="2.8" width="14" height="18.4" rx="2.6"/><rect x="8" y="5.8" width="8" height="3.6" rx=".8"/><path d="M8.6 13h.01M12 13h.01M15.4 13h.01M8.6 16.6h.01M12 16.6h.01M15.4 16.6h.01"/></svg>',
  lex: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z"/><path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3"/><path d="M9.2 12.6 11 7.4h.1l1.8 5.2M9.8 11h2.6"/><path d="M14.6 9.2h2"/></svg>'
};

// Kurzes Antippen spürbar machen: Android vibriert, iPhone (iOS 18+) über den unsichtbaren Schalter-Trick
let hapEl = null;
export function haptic() {
  try {
    if (navigator.vibrate && navigator.vibrate(7)) return;
    if (!hapEl) { const id = 'bm-hap'; hapEl = h('label', { for: id, 'aria-hidden': 'true', style: { position: 'fixed', left: '-99px', top: '0', width: '1px', height: '1px', overflow: 'hidden', opacity: '0' } }, h('input', { type: 'checkbox', id, switch: '', tabindex: '-1' })); document.body.appendChild(hapEl); }
    hapEl.click();
  } catch (e) {}
}

export function mountDock() {
  if (mounted) return; mounted = true;
  if (!document.querySelector('link[data-dock]')) document.head.appendChild(h('link', { rel: 'stylesheet', href: '/tutor/css/dock.css?v=' + CSS_V, 'data-dock': '1' }));
  const b = (k, label) => h('button', { type: 'button', class: 'dk-b', 'data-k': k, 'aria-label': label, title: label, 'aria-expanded': 'false', onclick: () => toggle(k) }, h('span', { class: 'dk-ic', html: ICON[k] }), h('span', { class: 'dk-l' }, label === L('Taschenrechner', 'Calculator') ? L('Rechner', 'Calculator') : L('Lexikon', 'Glossary')));
  dock = h('div', { class: 'dk', role: 'toolbar', 'aria-label': L('Werkzeuge', 'Tools') }, b('lex', L('BWL-Lexikon', 'Business glossary')), b('calc', L('Taschenrechner', 'Calculator')));   // nebeneinander über Max: links Lexikon, rechts Rechner
  // Dezember bis 6. Januar: Weihnachts-Max (Mütze) – Max bekommt Bart und fragt dich nach deinem Wunschzettel
  // Kleiderbügel: Max umziehen (Kleiderschrank)
  // Kleiderbügel hier raus (unten rechts zu voll) – Kleiderschrank gibt es neben dem großen Max auf Heute, in den Einstellungen und per Rechtsklick auf Max
  // Dezember bis 6. Januar: eigener Knopf links neben Max (Mütze + Bart) – Weihnachts-Max mit Wunschzettel-Fragen
  if (XMAS()) { xmB = h('button', { type: 'button', class: 'xm-fab', 'aria-label': L('Weihnachts-Max', 'Christmas Max'), title: L('Ho ho ho!', 'Ho ho ho!'), onclick: () => { haptic(); import('./xmas.js').then(m => m.playXmas('knopf')); } },
    h('img', { src: '/tutor/img/xmas-btn.webp?v=1', alt: '', width: 40, height: 40, decoding: 'async' }));
    // Rechtsklick (lange drücken): Knopf ausblenden – im Max-Menü wieder einschaltbar
    xmB.addEventListener('contextmenu', e => { e.preventDefault(); import('./xmas.js').then(m => { m.setXmas(false); import('./util.js').then(u => u.toast(L('Weihnachts-Max ist aus. Im Max-Menü (Rechtsklick auf Max) holst du ihn zurück.', 'Christmas Max is off. Bring him back from Max’s menu (right-click Max).'))); }); });
    document.body.appendChild(xmB);
    const xmSync = () => { let off = false; try { off = localStorage.getItem('tutor.xmas.off') === '1'; } catch (e) {} tgc(xmB, 'xm-gone', off); };
    xmSync(); addEventListener('bm:xmas', xmSync); }
  // Ankleideraum: kleiner Knopf links neben Max (unter der Mütze, falls die da ist)
  wdB = h('button', { type: 'button', class: 'wd-fab', 'aria-label': L('Ankleideraum', 'Dressing room'), title: L('Ankleideraum', 'Dressing room'), html: HANGER, onclick: () => { haptic(); import('./wardrobe.js').then(m => m.openWardrobe('knopf')); } });
  document.body.appendChild(wdB);
  document.body.appendChild(dock);
  place(); setInterval(() => { if (!document.hidden) place(); }, 700); addEventListener('resize', place);
  // Max öffnet/schließt: sofort nachziehen (nicht erst beim nächsten Takt)
  const watch = () => { const a = document.querySelector('.asst'); if (!a) return setTimeout(watch, 600); new MutationObserver(() => { place(); setTimeout(place, 120); setTimeout(place, 420); }).observe(a, { attributes: true, attributeFilter: ['class'] }); };
  watch();
  // Vorladen, damit sich beides sofort und flüssig öffnet: Code im Leerlauf, Lexikon-Daten beim Drüberfahren/Antippen
  const idle = window.requestIdleCallback || (f => setTimeout(f, 1500));
  // Lexikon-Daten (~170 KB) nur am Laptop mit gutem Netz vorladen – am Handy erst beim Antippen (spart Datenvolumen und Ladezeit)
  const gutesNetz = (() => { const c = navigator.connection; return !(c && (c.saveData || /2g|3g/.test(c.effectiveType || ''))); })();
  idle(() => { import('./calc.js').catch(() => {}); if (!MOB.matches && gutesNetz) import('./lexikon.js').then(m => setTimeout(() => m.preload(), 4000)).catch(() => {}); });
  const lexB = dock.querySelector('[data-k="lex"]');
  ['pointerenter', 'pointerdown', 'focus'].forEach(t => lexB.addEventListener(t, () => import('./lexikon.js').then(m => m.preload()).catch(() => {}), { once: true }));
  addEventListener('keydown', e => { if (e.key === 'Escape' && panel) close(); });
}

// Dock folgt Max’ Kopf (der lässt sich verschieben); ist Max weg, sitzt es unten rechts
// Handy: Dock nur, wenn Max offen ist – dann als zwei kleine Knöpfe direkt über seinem Chatfeld
const MOB = matchMedia('(max-width: 600px)');
// Weihnachtsknopf: immer links neben Max' Kopf, mittig auf seiner Höhe; ist Max nicht zu sehen, ist auch der Knopf weg
function placeXm() {
  if (!xmB && !wdB) return;
  const bub = document.querySelector('.asst:not(.open):not(.off) .asst-bub');
  let r = null;
  if (bub) { const cs = getComputedStyle(bub), rr = bub.getBoundingClientRect(); if (rr.width > 20 && cs.opacity !== '0' && cs.visibility !== 'hidden' && cs.display !== 'none') r = rr; }
  // Spricht Max gerade (Hinweis „Klick mich“, Spruch, Spaßfrage): Weihnachtsknopf so lange ganz weg – kein Hin- und Herspringen
  const shown = el => { if (!el || el.hidden) return false; const tr = el.getBoundingClientRect(), tc = getComputedStyle(el); return tr.width > 10 && tc.display !== 'none' && tc.visibility !== 'hidden' && +tc.opacity > .05; };
  let talk = false;
  if (r && ([...document.querySelectorAll('.asst .asst-tip, .asst-quip, .h5-qb, .xm-card')].some(shown) || document.querySelector('.asst.quipping'))) talk = true;
  const lx = r ? r.left : 0;
  const modal = !!document.querySelector('body > .modal-bg');
  const xmOn = !!xmB && !xmB.classList.contains('xm-gone');
  if (xmB) { setHid(xmB, !r || modal); tgc(xmB, 'xm-off', talk); }
  if (wdB) { setHid(wdB, !r || modal); tgc(wdB, 'xm-off', talk); }
  if (!r) return;
  // Beide Knöpfe übereinander, zusammen mittig auf Max' Kopfhöhe (Mütze oben, Bügel unten); ohne Mütze sitzt der Bügel allein mittig
  const sz = (xmB && xmB.offsetWidth) || (wdB && wdB.offsetWidth) || 44, gap = 8, mid = innerHeight - r.bottom + r.height / 2;
  const right = Math.round(innerWidth - lx + 12) + 'px';
  if (xmOn && wdB) {
    setSt(xmB, 'right', right); setSt(xmB, 'bottom', Math.round(mid + gap / 2) + 'px');
    setSt(wdB, 'right', right); setSt(wdB, 'bottom', Math.round(mid - gap / 2 - sz) + 'px');
  } else {
    const b = xmOn ? xmB : wdB; if (b) { setSt(b, 'right', right); setSt(b, 'bottom', Math.round(mid - sz / 2) + 'px'); }
  }
}
function place() {
  if (!dock) return;
  placeXm();
  if (MOB.matches) {
    const isl = document.querySelector('.asst.open .ai-isl');
    const rr = isl && isl.getBoundingClientRect();
    const on = !!(rr && rr.width > 100 && rr.top > 80 && getComputedStyle(isl).display !== 'none') || !!panel;
    tgc(dock, 'row', true); tgc(dock, 'hide', !on);
    if (rr && rr.width > 100) {
      // „Verlauf ansehen“ sitzt auch über dem Chatfeld – dann kommen Rechner/Lexikon eine Reihe darüber
      const mh = document.querySelector('.asst.open .m-hist:not([hidden])'), hr = mh && getComputedStyle(mh).display !== 'none' && mh.getBoundingClientRect();
      if (hr && hr.height) {   // gleiche Reihe wie „Verlauf“: links Verlauf, rechts Rechner/Lexikon
        setSt(dock, 'right', Math.round(Math.max(8, innerWidth - rr.right + 6)) + 'px'); setSt(dock, 'bottom', Math.round((parseFloat(getComputedStyle(isl).bottom) || 0) + isl.offsetHeight + Math.max(0, rr.top - hr.bottom)) + 'px'); return;
      }
      // Fest über dem Chatfeld verankert (aus Layout-Werten, nicht aus der Bildschirmlage): springt nicht beim Ziehen/Scrollen
      // und nicht, wenn Safari seine Leisten ein- oder ausblendet
      const ib = parseFloat(getComputedStyle(isl).bottom) || 0;
      setSt(dock, 'right', Math.round(Math.max(8, innerWidth - rr.right + 6)) + 'px'); setSt(dock, 'bottom', Math.round(ib + isl.offsetHeight + 8) + 'px');
    }
    return;
  }
  tgc(dock, 'row', false); tgc(dock, 'hide', false);
  if (document.documentElement.classList.contains('mx-dress')) return;   // Max zieht sich gerade um – Dock bleibt stehen
  // Laptop mit Tafel im Tutor: Eingabe sitzt links, die Tafel geht bis ganz unten – Rechner/Lexikon über die Eingabe (rechte Kante)
  const side = document.querySelector('.room.dock-side .rm-comp');
  tgc(dock, 'dk-side', !!side);   // Max' Chatverlauf liegt dort drüber – Knöpfe müssen klickbar bleiben
  if (side) { const cr = side.getBoundingClientRect(); if (cr.width > 100) { const fo = side.parentElement && side.parentElement.querySelector(':scope > .rm-focus'), fr = fo && fo.getBoundingClientRect(); const top = fr && fr.height > 4 && fr.bottom <= cr.top + 4 && fr.right > cr.right - 120 ? Math.min(cr.top, fr.top) : cr.top;   // über der „Verbunden mit …“-Zeile, nicht darauf
    const rr = Math.round(innerWidth - cr.right), bb = Math.round(innerHeight - top + 10); setSt(dock, 'right', rr + 'px'); setSt(dock, 'bottom', bb + 'px'); if (panel) { panel.style.setProperty('--dr', rr + 'px'); panel.style.setProperty('--db', bb + 'px'); } return; } }
  // Laptop, Chat mit Max offen: Rechner/Lexikon links neben die Chat-Leiste (nicht dahinter); Verlauf offen → kurz weg
  const isl = document.querySelector('.asst.open:not(.stage) .ai-isl'), ir = isl && getComputedStyle(isl).display !== 'none' ? isl.getBoundingClientRect() : null;
  if (ir && ir.width > 100) {
    tgc(dock, 'dk-weg', !!isl.closest('.asst.feed-open'));
    const dw0 = dock.offsetWidth || 96, dh0 = dock.offsetHeight || 44;
    let rt, bt;
    if (ir.left - dw0 - 12 > 8) { rt = innerWidth - ir.left + 10; bt = innerHeight - ir.bottom + Math.max(0, (ir.height - dh0) / 2); }
    else { rt = Math.max(8, innerWidth - ir.right + 6); bt = innerHeight - ir.top + 10; }   // zu wenig Platz links: oben rechts über die Leiste
    setSt(dock, 'right', Math.round(rt) + 'px'); setSt(dock, 'bottom', Math.round(bt) + 'px');
    if (panel) { panel.style.setProperty('--dr', Math.round(rt) + 'px'); panel.style.setProperty('--db', Math.round(bt) + 'px'); }
    return;
  }
  tgc(dock, 'dk-weg', false);
  const bub = document.querySelector('.asst-bub');
  let r = null;
  if (bub) { const cs = getComputedStyle(bub); const rr = bub.getBoundingClientRect(); if (rr.width > 20 && cs.opacity !== '0' && cs.visibility !== 'hidden' && cs.display !== 'none' && !bub.closest('.off')) r = rr; }
  if (!r) { const qm = document.querySelector('.h5-qm'); if (qm) { const rq = qm.getBoundingClientRect(); if (rq.width > 20) r = rq; } }   // „Heute“: Max unten rechts – Rechner/Lexikon darüber
  const dw = dock.offsetWidth || 44, dh = dock.offsetHeight || 96;
  let right, bottom;
  if (r) {
    right = Math.max(6, innerWidth - r.right + (r.width - dw) / 2);
    bottom = innerHeight - r.top + 10;
    if (r.top - dh - 10 < 70) bottom = innerHeight - r.bottom - dh - 10 < 0 ? 16 : innerHeight - r.bottom - dh - 10;   // Max ganz oben: Dock darunter
  } else { right = 16; bottom = 18; }
  setSt(dock, 'right', Math.round(right) + 'px'); setSt(dock, 'bottom', Math.round(bottom) + 'px');
  if (panel) { panel.style.setProperty('--dr', Math.round(right) + 'px'); panel.style.setProperty('--db', Math.round(bottom) + 'px'); }
}

function toggle(k) { haptic(); if (which === k) { close(); return; } open(k); }
function close() {
  if (!panel) return; const p = panel; panel = null; which = '';
  p.classList.remove('in'); p.classList.add('out'); setTimeout(() => p.remove(), 260);
  dock.querySelectorAll('.dk-b').forEach(x => x.setAttribute('aria-expanded', 'false'));
}
async function open(k) {
  if (panel) { panel.remove(); panel = null; }
  which = k;
  dock.querySelectorAll('.dk-b').forEach(x => x.setAttribute('aria-expanded', String(x.dataset.k === k)));
  const head = h('div', { class: 'dkp-h' }, h('span', { class: 'dkp-i', html: ICON[k] }), h('b', {}, k === 'calc' ? L('Rechner', 'Calculator') : L('BWL-Lexikon', 'Business glossary')),
    h('button', { type: 'button', class: 'dkp-x', 'aria-label': L('Schließen', 'Close'), html: ico('x'), onclick: () => { haptic(); close(); } }));
  const body = h('div', { class: 'dkp-b' });
  const p = h('div', { class: 'dkp dkp-' + k + ' pre', role: 'dialog', 'aria-label': k === 'calc' ? L('Taschenrechner', 'Calculator') : L('BWL-Lexikon', 'Business glossary') }, h('i', { class: 'dkp-grab', 'aria-hidden': 'true' }), head, body);
  panel = p;
  // Erst fertig bauen (unsichtbar), dann in einem Rutsch einblenden – kein Ruckeln, kein Nachladen im Bild
  document.body.appendChild(p); place();
  const build = (async () => {
    if (k === 'calc') (await import('./calc.js')).calculator(body);
    else await (await import('./lexikon.js')).lexikon(body, { close });
  })().catch(e => console.warn(e));
  await Promise.race([build, new Promise(r => setTimeout(r, 650))]);   // langsames Netz: trotzdem zügig zeigen
  if (panel !== p) return;
  requestAnimationFrame(() => requestAnimationFrame(() => { p.classList.remove('pre'); p.classList.add('in'); }));
}
