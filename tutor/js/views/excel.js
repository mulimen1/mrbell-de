// Excel-Vorlagen & Generator: 10 geprüfte Vorlagen mit echten Formeln (nur blaue Felder ausfüllen)
// und ein Generator, der aus der Aufgabe eine Tabelle baut – jede Formel wird vor dem Download im Browser nachgerechnet.
import { vertrauenBtn } from '../vertrauen.js';
import { h, ico, toast, ls } from '../util.js';
import { L, EN as UI_EN } from '../i18n.js';
import { getAccount, ask } from '../api.js';
import { TEMPLATES, CATS, byId } from '../xl/templates.js';
import * as XLT from '../xl/templates.js';
import { xlEnglisch } from '../xlen.js';
xlEnglisch(XLT);   // Seite auf Englisch: Vorlagen-Namen englisch
import { calc, engine, toXlsx, download, show, deFormula, colL, colN, split, bounds, labelOf, sortRefs, FMT, DE } from '../xl/core.js';

// Eigenes Tabellen-Symbol (kein Microsoft-Logo): grünes Quadrat mit Raster
export const XL_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.2 1.5h8.3l5.3 5.3v13.7a2 2 0 0 1-2 2H6.2a2 2 0 0 1-2-2V3.5a2 2 0 0 1 2-2z" fill="#179a52"/><path d="M14.5 1.5v3.6a1.7 1.7 0 0 0 1.7 1.7h3.6z" fill="#8fd1ac"/><text x="12" y="17.6" text-anchor="middle" font-size="7.4" font-weight="800" fill="#fff" font-family="Arial,Helvetica,sans-serif" letter-spacing="-.2">XLS</text></svg>';
const icoXL = (cls = '') => h('span', { class: 'xl-ic ' + cls, html: XL_ICON });
const DOWNLOAD_NEEDS_ACCOUNT = true;            // Vorschau für alle, Download mit kostenlosem Konto
const GEN_FREE = 1, GEN_PRO = 25;               // Generator: so viele KI-Dateien pro Tag (ohne Pro: 1)
const DL_FREE = 2, DL_PRO = 200;                // Downloads pro Tag (ohne Pro: 2)
const isPro = () => { const a = getAccount(); return !!(a && (a.pro || /pro/i.test(a.plan || ''))); };
// Free: 3 Vorlagen darf man sich selbst dauerhaft freischalten, alle anderen gibt's mit dem Semesterticket
const XL_FREE = 3;
const xlMine = () => { const a = getAccount(); return a && Array.isArray(a.xl) ? a.xl : []; };
const xlOpen = id => isPro() || xlMine().includes(id);
const openTicket = () => import('../abo.js').then(m => m.openAbo());
function xlSlots() {
  const mine = xlMine(), left = Math.max(0, XL_FREE - mine.length);
  // Drei Ticket-Plätze: belegt (grün, mit Namen) oder frei (gestrichelt). Rechts der Weg zu allen 60.
  return h('div', { class: 'xl-slots xs2' },
    h('div', { class: 'xs2-l' },
      h('div', { class: 'xs2-k' }, h('span', { class: 'xs2-n' }, String(mine.length)), h('span', { class: 'xs2-of' }, `/ ${XL_FREE}`)),
      h('div', { class: 'xl-slots-t' }, h('b', {}, left ? L(`Wähl dir ${left === XL_FREE ? '' : 'noch '}${left} ${left === 1 ? 'Vorlage' : 'Vorlagen'} gratis aus`, `Pick ${left} more free ${left === 1 ? 'template' : 'templates'}`) : L('Deine 3 Gratis-Vorlagen sind gewählt', 'Your 3 free templates are picked')),
        h('small', {}, left ? L('Einmal gewählt, gehören sie dir – für immer.', 'Once picked, they’re yours – forever.') : L(`Die anderen ${TEMPLATES.length - XL_FREE} gibt’s mit dem Semesterticket.`, `The other ${TEMPLATES.length - XL_FREE} come with the semester ticket.`)))),
    h('div', { class: 'xl-slots-r' }, [0, 1, 2].map(i => { const id = mine[i], t = id && byId(id); return t ? h('a', { class: 'xl-slot on', href: '#/app/excel/' + t.id, title: t.title }, h('span', { class: 'xs2-ck', html: ico('check') }), h('i', {}, t.title)) : h('span', { class: 'xl-slot' }, h('span', { class: 'xs2-num' }, String(i + 1)), h('i', {}, L('Platz frei', 'Free slot'))); }),
      h('button', { class: 'btn primary sm xl-slots-b', type: 'button', onclick: openTicket }, h('span', { html: ico('star') }), L(`Alle ${TEMPLATES.length} freischalten`, `Unlock all ${TEMPLATES.length}`))));
}
function dlCap() { const d = new Date().toDateString(); const s = ls.get('tutor.xldl', null); const used = s && s.d === d ? s.n : 0; const max = isPro() ? DL_PRO : DL_FREE; return { used, max, left: Math.max(0, max - used), use: () => ls.set('tutor.xldl', { d, n: used + 1 }) }; }
// Kontingent aufgebraucht: kurz erklären und Pro anbieten
async function proWall(what) { const { modal } = await import('../util.js'); const a = await modal({ title: L('Für heute aufgebraucht', 'Used up for today'), text: what + L(' Mit Pro geht’s ohne Tageslimit weiter – oder morgen wieder kostenlos.', ' With Pro there’s no daily limit – or come back tomorrow for free.'), actions: [{ label: L('Morgen weiter', 'Tomorrow'), value: 'no' }, { label: L('Pro ansehen', 'See Pro'), value: 'pro', primary: true }] }); if (a === 'pro') { try { (await import('../abo.js')).openAbo(); } catch (e) {} } }               // Generator: so viele Dateien pro Tag

// Marken-Hinweis als kleines i neben der Überschrift (Hover/Klick öffnet die Erklärung daneben)
export const tmInfo = txt => { const pop = h('span', { class: 'tm-pop', role: 'tooltip' }, txt); const b = h('button', { class: 'tm-i', type: 'button', 'aria-label': L('Hinweis zu Marken', 'Trademark notice'), 'aria-expanded': 'false', onclick: e => { e.stopPropagation(); const on = !w.classList.contains('on'); w.classList.toggle('on', on); b.setAttribute('aria-expanded', String(on)); if (on) setTimeout(() => addEventListener('click', () => { w.classList.remove('on'); b.setAttribute('aria-expanded', 'false'); }, { once: true }), 0); } }, 'i'); const place = () => { const r = b.getBoundingClientRect(), W = Math.min(300, innerWidth - 24); pop.style.width = W + 'px'; let x = r.right + 10, y = r.top + r.height / 2 - 40; if (x + W > innerWidth - 12) { x = Math.max(12, Math.min(r.left + r.width / 2 - W / 2, innerWidth - W - 12)); y = r.bottom + 8; } const o = w.getBoundingClientRect(); pop.style.left = (x - o.left) + 'px'; pop.style.top = (Math.max(8, y) - o.top) + 'px'; }; const w = h('span', { class: 'tm-w', onmouseenter: place }, b, pop); b.addEventListener('click', place); b.addEventListener('focus', place); return w; };
export const TM = L('Microsoft und Excel sind Marken der Microsoft Corporation. BWL Max steht in keiner Verbindung zu Microsoft und wird von Microsoft weder unterstützt noch gesponsert.', 'Microsoft and Excel are trademarks of Microsoft Corporation. BWL Max is not affiliated with, endorsed or sponsored by Microsoft.');
export function render(root, { arg = '' } = {}) {
  const tpl = arg && arg !== 'generator' && arg !== 'trainer' ? byId(arg) : null;
  const wrap = h('div', { class: 'view-in xl nomath' + (tpl ? ' xl-detail' : '') }); root.appendChild(wrap);   // geöffnete Vorlage: kurzer Kopf, Tabelle sofort im Blick
  const tab = arg === 'trainer' ? 'train' : 'tpl';   // Generator ist abgeschaltet (KI-Dateien nicht 100 % garantierbar) – alter Link landet bei den Vorlagen
  const head = h('header', { class: 'xl-head' },
    h('div', { class: 'eyebrow' }, L('Excel-Helfer · Vorlagen & Trainer', 'Excel helper · templates & trainer')),
    h('h1', {}, icoXL('big'), L('Fertige Excel-Dateien. Echte Formeln.', 'Ready-made Excel files. Real formulas.'), tmInfo(TM)),
    h('p', { class: 'xl-sub' }, L(`Nimm eine der ${TEMPLATES.length} geprüften Vorlagen und trag nur die blauen Felder ein – Excel rechnet den Rest. Und im Trainer lernst du Excel selbst, Schritt für Schritt mit Max.`, `Pick one of ${TEMPLATES.length} checked templates and fill in the blue cells – Excel does the rest. Or describe your task and Max builds the file. Every formula is checked first.`)));

  const tabs = h('div', { class: 'xl-tabs', role: 'tablist' },
    h('a', { class: 'xl-tab' + (tab === 'tpl' ? ' on' : ''), href: '#/app/excel', role: 'tab' }, h('span', { html: ico('library') }), L('Vorlagen', 'Templates'), h('b', {}, String(TEMPLATES.length))),
    h('a', { class: 'xl-tab xl-tr' + (tab === 'train' ? ' on' : ''), href: '#/app/excel/trainer', role: 'tab' }, h('span', { html: ico('play') }), L('Trainer', 'Trainer'), h('b', { class: 'xl-new' }, L('NEU', 'NEW'))));
  const body = h('div', { class: 'xl-body' });
  // Ben 12.12.: Kopf, Umschalter und (in der Galerie) Suche in EINER Karte
  head.append(h('div', { class: 'vt-row left' }, vertrauenBtn('excel')));
  const topR = h('div', { class: 'xl-topr' }, tpl ? null : xlVis());
  const top = h('section', { class: 'xl-top' }, h('div', { class: 'xl-topl' }, head), topR, h('div', { class: 'xl-topf' }, tabs));
  wrap.append(top, body, h('p', { class: 'foot-tm' }, TM));
  if (tpl) openTemplate(body, tpl);
  else if (tab === 'train') { body.append(h('p', { class: 'xl-sub' }, L('Excel wird geladen …', 'Loading Excel …'))); Promise.all([import('../xl/trainer.js'), import('../face.js'), import('../xl/lang.js'), UI_EN ? import('../xl/lessons-en.js') : null]).then(([m, F, XG, LE]) => { XG.setXlEn(UI_EN); return m.trainer(body, { app: true, key: 'tutor.xltrain', lessons: LE || undefined, face: F.face, toast, track: (a, b) => { if (window.BM) window.BM.track(a, b); }, tplHref: id => '#/app/excel/' + id, full: (el, on) => { const w = el.closest('.xl'); if (w) w.classList.toggle('xt-full', on); if (on) scrollTo({ top: 0, behavior: 'smooth' }); } }); }).catch(() => body.replaceChildren(h('p', {}, L('Der Trainer konnte nicht geladen werden – bitte neu laden.', 'Could not load the trainer – please reload.')))); }
  else gallery(body, topR);
}

// kleine Tabelle als Bild: blaue Felder = Eingabe, grün = Formel rechnet
function xlVis() {
  const Z = [['', 'A', 'B', 'C'], ['1', 'Menge', 'Preis', 'Umsatz'], ['2', 'i:1.200', 'i:4,50 €', 'f:5.400 €'], ['3', 'i:950', 'i:6,20 €', 'f:5.890 €'], ['4', 'Summe', '', 'f:11.290 €']];
  return h('div', { class: 'xl-vis', 'aria-hidden': 'true' },
    h('div', { class: 'xl-vfx' }, h('b', {}, 'fx'), h('span', {}, '=B2*C2')),
    h('div', { class: 'xl-vg' }, ...Z.flatMap((r, i) => r.map((c, j) => { const t = c.startsWith('i:') ? 'in' : c.startsWith('f:') ? 'fo' : (i === 0 || j === 0) ? 'hd' : i === 1 ? 'th' : ''; return h('span', { class: 'xl-vc ' + t }, c.replace(/^[if]:/, '')); }))),
    h('div', { class: 'xl-vlg' }, h('span', {}, h('i', { class: 'in' }), L('Deine Eingabe', 'Your input')), h('span', {}, h('i', { class: 'fo' }), L('Excel rechnet', 'Excel calculates'))));
}

// ---------- Galerie ----------
function gallery(body, slot) {
  // Immer genau ein Bereich (Start: Investition) – weniger Karten auf einmal, ruhigeres Scrollen. Die Suche geht über alle 60.
  const n = k => TEMPLATES.filter(t => !k || t.cat === k).length;
  const cats = CATS.filter(([k]) => n(k));
  let cat = (() => { let s = ''; try { s = sessionStorage.getItem('tutor.xlcat') || ''; } catch (e) {} return cats.some(([k]) => k === s) ? s : (cats[0] ? cats[0][0] : ''); })(), q = '', first = true;
  const grid = h('div', { class: 'xl-grid' });
  // Bereiche als Karten (Ben 12.12.: wenige große, hochwertige Karten statt kleiner Chips)
  const XC = { invest: ['#5aa2f7', '#1a5fc4'], finanz: ['#9b7cf0', '#5b3fc4'], kosten: ['#f39b52', '#d9601c'], controlling: ['#3fc1c9', '#0e7f8e'], rewe: ['#e0b04c', '#a1721b'], logistik: ['#7c8cf5', '#3a48c4'], marketing: ['#ef6fa6', '#c2417a'] };
  const XI = { invest: 'chart', finanz: 'calc', kosten: 'sheet', controlling: 'tune', rewe: 'file', logistik: 'path', marketing: 'spark' };
  const norm = x => String(x).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const search = h('input', { class: 'xa-in', type: 'search', placeholder: L('Vorlage suchen – z. B. Kapitalwert, BAB, Skonto …', 'Search templates – e.g. NPV, cost centre …'), 'aria-label': L('Vorlage suchen', 'Search templates'), oninput: () => { q = norm(search.value.trim()); malAreas(); draw(); } });
  const stat = (b, t) => h('span', {}, h('b', {}, String(b)), t);
  const hero = h('section', { class: 'xa-hero' },
    h('div', { class: 'xa-hl' }, h('span', { class: 'xa-badge' }, icoXL('big')),
      h('div', {}, h('h2', {}, L(`${TEMPLATES.length} geprüfte Excel-Vorlagen`, `${TEMPLATES.length} checked Excel templates`)),
        h('p', {}, L('Bereich wählen, Vorlage öffnen, nur die blauen Felder ausfüllen – Excel rechnet den Rest.', 'Pick an area, open a template, fill in the blue cells – Excel does the rest.')))),
    h('label', { class: 'xa-such' }, h('span', { html: ico('search') }), search),
    h('div', { class: 'xa-stats' }, stat(TEMPLATES.length, L('Vorlagen', 'templates')), stat(cats.length, L('Bereiche', 'areas')), stat('100 %', L('Formeln geprüft', 'formulas checked'))));
  const areas = h('div', { class: 'xa-areas' });
  const kopf = h('div', { class: 'xa-kopf' });
  const malAreas = () => areas.replaceChildren(...cats.map(([k, t]) => { const ts = TEMPLATES.filter(x => x.cat === k); const [c1, c2] = XC[k] || ['#2b8a57', '#1D6F42'];
    return h('button', { class: 'xa-a' + (k === cat && !q ? ' on' : ''), type: 'button', 'data-xa': k, style: { '--c1': c1, '--c2': c2 }, onclick: () => { cat = k; try { sessionStorage.setItem('tutor.xlcat', k); } catch (x) {} if (q) { q = ''; search.value = ''; } malAreas(); draw(); kopf.scrollIntoView({ behavior: 'smooth', block: 'start' }); } },
      h('span', { class: 'xa-i', html: ico(XI[k] || 'sheet') }), h('span', { class: 'xa-n' }, String(ts.length)), h('b', {}, t), h('small', {}, ts.slice(0, 3).map(x => x.title).join(' · ')),
      h('span', { class: 'xa-go' }, k === cat && !q ? L('Ausgewählt', 'Selected') : L('Vorlagen ansehen', 'View templates'), h('span', { html: ico(k === cat && !q ? 'check' : 'right') }))); }));
  malAreas();
  const empty = h('p', { class: 'xl-empty', hidden: true }, L('Keine Vorlage gefunden – frag Max, welche Vorlage zu deiner Aufgabe passt.', 'No template found – ask Max which template fits your task.'));
  const draw = () => {
    const list = TEMPLATES.filter(t => q ? norm(t.title + ' ' + t.desc + ' ' + t.id).includes(q) : t.cat === cat);
    empty.hidden = !!list.length;
    { const ck = CATS.find(c => c[0] === cat) || ['', '']; const [c1, c2] = XC[cat] || ['#2b8a57', '#1D6F42']; kopf.style.setProperty('--c1', c1); kopf.style.setProperty('--c2', c2);
      kopf.replaceChildren(h('i'), h('b', {}, q ? L(`${list.length} Treffer in allen Bereichen`, `${list.length} result${list.length === 1 ? '' : 's'} across all areas`) : ck[1]), q ? null : h('small', {}, L(`${list.length} Vorlagen`, `${list.length} templates`))); }
    // Vorschaubilder erst nach Max' Flug und in kleinen Häppchen rechnen – sonst ruckelt der Wechsel aus dem Tutor
    const slots = [];
    const lockAll = !!getAccount() && !isPro(), freeLeft = Math.max(0, XL_FREE - xlMine().length);
    grid.replaceChildren(...list.map((t, i) => h('a', { class: 'xl-card' + (lockAll && !xlOpen(t.id) ? ' xl-lockc' : '') + (lockAll && xlOpen(t.id) ? ' xl-mine' : ''), 'data-cat': t.cat, href: '#/app/excel/' + t.id, style: { '--d': (Math.min(i, 12) * 40) + 'ms' } },
      lockAll ? (xlOpen(t.id) ? h('span', { class: 'xl-tag mine' }, h('span', { html: ico('check') }), L('Deine', 'Yours')) : h('span', { class: 'xl-tag' + (freeLeft ? ' can' : '') }, h('span', { html: ico('lock') }), freeLeft ? L('Gratis freischaltbar', 'Free to unlock') : L('Ticket', 'Ticket'))) : null,
      (() => { const ph = h('div', { class: 'xl-thumb xl-thph' }); slots.push([ph, t]); return ph; })(), h('div', { class: 'xl-cmeta' }, h('span', { class: 'xl-ccat' }, (CATS.find(c => c[0] === t.cat) || [, ''])[1]), h('b', {}, t.title), h('p', {}, t.desc),
        h('span', { class: 'xl-cgo' }, icoXL(), L('Öffnen & ausfüllen', 'Open & fill in'), h('span', { html: ico('right') }))))));
    // Vorschaubild erst, wenn die Karte gleich ins Bild kommt – einzeln, nie während eines Scroll-Frames, und nur einmal gebaut
    if (grid._io) grid._io.disconnect();
    const byEl = new Map(slots.map(([ph, t]) => [ph, t]));
    const queue = []; let busy = false;
    const flush = () => { busy = false; const ph = queue.shift(); if (!ph) return; const t = byEl.get(ph); if (ph.isConnected && t) ph.replaceWith(thumb(t)); if (queue.length) { busy = true; requestAnimationFrame(() => setTimeout(flush, 0)); } };
    const io = grid._io = 'IntersectionObserver' in window ? new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); queue.push(e.target); } if (queue.length && !busy) { busy = true; setTimeout(flush, first0 ? 900 : 0); first0 = false; } }, { rootMargin: '250px 0px' }) : null;
    let first0 = first; first = false;
    if (io) slots.forEach(([ph]) => io.observe(ph)); else slots.forEach(([ph, t]) => ph.replaceWith(thumb(t)));
  };
  draw();
  if (slot) { hero.querySelector('.xa-hl')?.remove(); slot.after(hero); hero.classList.add('xa-intop'); }
  body.append(slot ? null : hero, getAccount() && !isPro() ? xlSlots() : null, areas, kopf, grid, empty);
}
// Mini-Tabellenbild für die Karte (aus der echten Vorlage)
const THUMBS = new Map();
function thumb(t) {
  const c = THUMBS.get(t.id); if (c) return c.cloneNode(true);
  const el = thumbBuild(t); THUMBS.set(t.id, el); return el.cloneNode(true);
}
function thumbBuild(t) {
  const s = t.build(), { rows, cols } = bounds(s.cells), R = Math.min(rows, 14), C = Math.min(cols, 6);
  const g = h('div', { class: 'xl-thumb', style: { gridTemplateColumns: `repeat(${C}, 1fr)` } });
  for (let r = 3; r <= R; r++) for (let c = 1; c <= C; c++) { const x = s.cells[colL(c) + r]; g.append(h('i', { class: x ? 'k-' + (x.s || 'txt') : '' })); }
  return h('div', { class: 'xl-thw' }, h('div', { class: 'xl-thbar' }, icoXL(), h('span', {}, t.file)), g);
}

// ---------- Vorlage öffnen ----------
function openTemplate(body, t) {
  document.title = t.title + ' · Excel · BWL Max';
  const back = h('a', { class: 'xl-back', href: '#/app/excel' }, h('span', { html: ico('left') }), L('Alle Vorlagen', 'All templates'));
  const sv = sheetView(t.build(), { title: t.title, file: t.file, keys: t.key, src: 'Vorlage', tid: t.id });
  if (xlOpen(t.id)) { body.append(back, sv); return; }
  if (!getAccount()) {
    const gcard = h('div', { class: 'xl-lockcard' },
      h('span', { class: 'tkp-badge' }, h('span', { html: ico('lock') }), L('Mit kostenlosem Konto', 'With a free account')),
      h('h2', {}, L(`${XL_FREE} Vorlagen gratis aussuchen`, `Pick ${XL_FREE} templates for free`)),
      h('p', {}, L(`Mit kostenlosem Konto suchst du dir ${XL_FREE} Vorlagen aus – die gehören dann dauerhaft dir: ausfüllen, rechnen lassen, herunterladen. Alle ${TEMPLATES.length} gibt's mit dem Semesterticket.`, `With a free account you pick ${XL_FREE} templates – they're yours for good: fill in, calculate, download. All ${TEMPLATES.length} come with the semester ticket.`)),
      h('div', { class: 'lp-b' }, h('button', { class: 'btn primary lg', type: 'button', onclick: () => import('../account.js').then(m => m.openLogin({ why: 'Excel-Vorlage' })).then(() => { if (getAccount()) { body.replaceChildren(); openTemplate(body, t); } }) }, L('Kostenloses Konto · 30 Sekunden', 'Free account · 30 seconds'))));
    body.append(back, h('div', { class: 'xl-lockwrap' }, h('div', { class: 'xl-lockbg', inert: '', 'aria-hidden': 'true' }, sv), gcard));
    return;
  }
  const left = Math.max(0, XL_FREE - xlMine().length);
  const err = h('p', { class: 'xl-lerr', role: 'alert' });
  const unlock = h('button', { class: 'btn primary lg', type: 'button', onclick: async () => {
    unlock.disabled = true; err.textContent = '';
    try { await ask('xl', { opts: { tpl: t.id, unlock: true } }); toast(L(`„${t.title}“ gehört jetzt dir ✓`, `“${t.title}” is yours now ✓`)); body.replaceChildren(); openTemplate(body, t); }
    catch (e) { unlock.disabled = false; if (e && e.code === 'cap') { const { apiError } = await import('../ui.js'); return apiError(e); } err.textContent = e && e.message || L('Das hat nicht geklappt.', 'That didn’t work.'); }
  } }, h('span', { html: ico('lock') }), L(`Gratis freischalten · noch ${left} von ${XL_FREE}`, `Unlock for free · ${left} of ${XL_FREE} left`));
  const card = h('div', { class: 'xl-lockcard' },
    h('span', { class: 'tkp-badge' }, h('span', { html: ico('lock') }), left ? L('Noch nicht freigeschaltet', 'Not unlocked yet') : L('Semesterticket', 'Semester ticket')),
    h('h2', {}, left ? L('Diese Vorlage freischalten?', 'Unlock this template?') : L('Alle Vorlagen mit dem Semesterticket', 'All templates with the semester ticket')),
    h('p', {}, left ? L(`Du kannst dir ${XL_FREE} Vorlagen gratis aussuchen – sie gehören dann dauerhaft dir. Alle ${TEMPLATES.length} gibt's mit dem Semesterticket.`, `You can pick ${XL_FREE} templates for free – they're yours for good. All ${TEMPLATES.length} come with the semester ticket.`) : L(`Deine ${XL_FREE} freien Vorlagen sind vergeben. Mit dem Semesterticket nutzt du alle ${TEMPLATES.length} – ausfüllen, rechnen lassen, herunterladen.`, `Your ${XL_FREE} free templates are taken. With the semester ticket you get all ${TEMPLATES.length} – fill in, calculate, download.`)),
    h('div', { class: 'lp-b' }, left ? unlock : null, h('button', { class: 'btn lg' + (left ? '' : ' primary'), type: 'button', onclick: openTicket }, left ? L(`Alle ${TEMPLATES.length} mit Ticket`, `All ${TEMPLATES.length} with a ticket`) : L('Semesterticket holen · 39 €', 'Get the semester ticket · €39'))),
    err);
  body.append(back, h('div', { class: 'xl-lockwrap' }, h('div', { class: 'xl-lockbg', inert: '', 'aria-hidden': 'true' }, sv), card));
}

// ---------- Tabellen-Vorschau (wie Excel, live gerechnet) ----------
export function sheetView(spec, { title, file, keys = [], src = '', tid = '' }) {
  const base = JSON.parse(JSON.stringify(spec.cells));
  let cells = JSON.parse(JSON.stringify(spec.cells)), values = {}, sel = null, page = 'sheet';
  const { rows, cols } = bounds(cells);
  const nameBox = h('span', { class: 'xl-nb' }, 'A1'), fxBox = h('span', { class: 'xl-fx' });
  const keyRow = h('div', { class: 'xl-keys' });
  const tableWrap = h('div', { class: 'xl-scroll' }), exWrap = h('div', { class: 'xl-scroll xl-exs', hidden: true });
  const chartBox = spec.chart ? h('div', { class: 'xl-chart' }) : null;
  const tdOf = {};
  // Zusammengeführte Zellen
  const span = {}, covered = new Set();
  (spec.merges || []).forEach(m => { const [a, b] = m.split(':'); const A = split(a), B = split(b); if (!A || !B) return; span[a] = { cs: B.c - A.c + 1, rs: B.r - A.r + 1 }; for (let r = A.r; r <= B.r; r++) for (let c = A.c; c <= B.c; c++) if (r !== A.r || c !== A.c) covered.add(colL(c) + r); });
  const widths = (spec.cols || []).map(w => Math.max(54, Math.round(w * 7.4)));
  const table = h('table', { class: 'xl-t' });
  const cg = h('colgroup', {}, h('col', { style: { width: '42px' } }), [...Array(cols)].map((_, k) => h('col', { style: { width: (widths[k] || 110) + 'px' } })));
  const thead = h('tr', {}, h('th', { class: 'xl-corner' }), [...Array(cols)].map((_, k) => h('th', { class: 'xl-ch', 'data-c': k + 1 }, colL(k + 1))));
  const tb = h('tbody');
  for (let r = 1; r <= rows; r++) {
    const tr = h('tr', {}, h('th', { class: 'xl-rh', 'data-r': r }, String(r)));
    for (let c = 1; c <= cols; c++) {
      const ref = colL(c) + r; if (covered.has(ref)) continue;
      const x = cells[ref] || {}, sp = span[ref] || {};
      const td = h('td', { class: 'xs-' + (x.s || 'empty') + (x.fmt && x.fmt !== 'txt' && ['in', 'out', 'res', 'tot'].includes(x.s) ? ' num' : ''), colspan: sp.cs > 1 ? sp.cs : null, rowspan: sp.rs > 1 ? sp.rs : null, 'data-ref': ref });
      if (x.s === 'in') {
        const inp = h('input', { class: 'xl-in', type: 'text', inputmode: x.fmt === 'txt' ? 'text' : 'decimal', 'aria-label': (labelOf(cells, ref) || ref) + ' (' + ref + ')', spellcheck: 'false' });
        inp.addEventListener('focus', () => { select(ref); inp.value = rawOf(cells[ref].v, x.fmt); inp.select(); });
        inp.addEventListener('blur', () => commit(ref, inp));
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); inp.blur(); moveNext(ref); } else if (e.key === 'Escape') { inp.value = rawOf(cells[ref].v, x.fmt); inp.blur(); } });
        td.append(inp);
      }
      td.addEventListener('mousedown', () => select(ref));
      tdOf[ref] = td; tr.append(td);
    }
    tb.append(tr);
  }
  table.append(cg, h('thead', {}, thead), tb);
  tableWrap.append(table);
  const inputs = sortRefs(Object.keys(cells).filter(k => cells[k].s === 'in'));
  function moveNext(ref) { const i = inputs.indexOf(ref); const n = inputs[i + 1]; if (n) { const el = tdOf[n] && tdOf[n].querySelector('input'); if (el) el.focus(); } }
  function select(ref) {
    if (sel && tdOf[sel]) tdOf[sel].classList.remove('sel'); sel = ref; if (tdOf[ref]) tdOf[ref].classList.add('sel');
    const p = split(ref); table.querySelectorAll('.xl-ch.on, .xl-rh.on').forEach(e => e.classList.remove('on'));
    const ch = table.querySelector('.xl-ch[data-c="' + p.c + '"]'), rh = table.querySelector('.xl-rh[data-r="' + p.r + '"]'); if (ch) ch.classList.add('on'); if (rh) rh.classList.add('on');
    nameBox.textContent = ref; const x = cells[ref];
    fxBox.textContent = !x ? '' : x.f != null ? deFormula(x.f) : x.v == null ? '' : typeof x.v === 'number' ? rawOf(x.v, x.fmt) : String(x.v);
    fxBox.classList.toggle('isf', !!(x && x.f != null));
  }
  function commit(ref, inp) {
    const x = cells[ref], v = parseIn(inp.value, x.fmt, x.v);
    if (v === null) { inp.classList.add('bad'); setTimeout(() => inp.classList.remove('bad'), 900); toast(L('Das ist keine Zahl – bitte z. B. 50.000 oder 8 % eingeben.', 'That’s not a number – try e.g. 50,000 or 8 %.')); }
    else {
      let nv = v;
      if (typeof nv === 'number') { if (x.fmt === 'int' || x.fmt === 'stk') nv = Math.round(nv); if (x.min != null && nv < x.min) { nv = x.min; toast(L('Mindestens ', 'At least ') + show(x.min, x.fmt)); } if (x.max != null && nv > x.max) { nv = x.max; toast(L('Höchstens ', 'At most ') + show(x.max, x.fmt)); } }
      if (nv !== x.v) { x.v = nv; recalc(true); }
    }
    inp.value = show(x.v, x.fmt);
    if (sel === ref) select(ref);
  }
  async function recalc(flash) {
    const r = await calc(cells); const old = values; values = r.values;
    for (const [ref, td] of Object.entries(tdOf)) {
      const x = cells[ref]; if (!x) continue;
      if (x.s === 'in') { const el = td.querySelector('input'); if (el && document.activeElement !== el) el.value = show(x.v, x.fmt); continue; }
      const v = x.f != null ? values[ref] : x.v, txt = show(v, x.fmt);
      if (td.textContent !== txt) { td.textContent = txt; if (flash && x.f != null && old[ref] !== undefined) { td.classList.remove('flash'); void td.offsetWidth; td.classList.add('flash'); } }
      td.classList.toggle('neg', typeof v === 'number' && v < -5e-10 && FMT[x.fmt] && FMT[x.fmt].neg);
      td.classList.toggle('err', !!(v && typeof v === 'object' && v.error));
    }
    keyRow.replaceChildren(...keys.filter(k => cells[k]).map(k => h('div', { class: 'xl-key' }, h('small', {}, labelOf(cells, k) || k), h('b', {}, show(values[k], cells[k].fmt)))));
    if (chartBox) drawChart();
    return r;
  }
  function drawChart() {
    const ch = spec.chart, vals = rg => { const [a, b] = rg.split(':'); const A = split(a), B = split(b), out = []; for (let r = A.r; r <= B.r; r++) out.push(+values[colL(A.c) + r] || 0); return out; };
    const X = vals(ch.x), S = ch.series.map(([n, rg]) => [n, vals(rg)]); const all = S.flatMap(s => s[1]).concat([0]);
    const mx = Math.max(...all, 1), mn = Math.min(...all), W = 640, H = 220, P = 34, xs = i => P + (W - 2 * P) * i / Math.max(1, X.length - 1), ys = v => H - P - (H - 2 * P) * (v - mn) / Math.max(1e-9, mx - mn);
    const cols2 = ['#1D6F42', '#1F3A5F'];
    chartBox.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Diagramm">' + [0, .25, .5, .75, 1].map(f => { const v = mn + (mx - mn) * f; return '<line x1="' + P + '" x2="' + (W - P) + '" y1="' + ys(v) + '" y2="' + ys(v) + '" stroke="var(--line)"/><text x="' + (P - 6) + '" y="' + (ys(v) + 4) + '" text-anchor="end" font-size="10" fill="var(--mute)">' + Math.round(v / 1000) + 'k</text>'; }).join('')
      + S.map(([n, v], k) => '<polyline fill="none" stroke="' + cols2[k % 2] + '" stroke-width="2.6" stroke-linejoin="round" points="' + v.map((y, i) => xs(i) + ',' + ys(y)).join(' ') + '"/>').join('')
      + '</svg><div class="xl-leg">' + S.map(([n], k) => '<span><i style="background:' + cols2[k % 2] + '"></i>' + n + '</span>').join('') + '<span class="xl-legn">' + L('Schnittpunkt = Break-even', 'Crossing = break-even') + '</span></div>';
  }
  // Zweites Blatt: So rechnet die Datei
  function drawExplain() {
    const list = sortRefs(Object.keys(cells).filter(k => cells[k].f != null));
    exWrap.replaceChildren(h('table', { class: 'xl-ex' }, h('thead', {}, h('tr', {}, ['Zelle', 'Was', 'Formel', 'Ergebnis'].map(t => h('th', {}, t)))),
      h('tbody', {}, list.map(k => h('tr', {}, h('td', { class: 'r' }, k), h('td', {}, labelOf(cells, k), (spec.explain && spec.explain[k]) ? h('small', {}, spec.explain[k]) : null), h('td', { class: 'f' }, deFormula(cells[k].f)), h('td', { class: 'v' }, show(values[k], cells[k].fmt)))))));
  }
  const tabSheet = h('button', { type: 'button', class: 'xl-st on', onclick: () => setPage('sheet') }, spec.name || 'Rechnung');
  const tabEx = h('button', { type: 'button', class: 'xl-st', onclick: () => setPage('ex') }, L('So rechnet die Datei', 'How the file calculates'));
  function setPage(p) { page = p; tabSheet.classList.toggle('on', p === 'sheet'); tabEx.classList.toggle('on', p === 'ex'); tableWrap.hidden = p !== 'sheet'; exWrap.hidden = p !== 'ex'; if (p === 'ex') drawExplain(); }
  const dlBtn = h('button', { type: 'button', class: 'btn xl-dl', onclick: () => doDownload() }, h('span', { html: ico('download') }), L('Herunterladen (.xlsx)', 'Download (.xlsx)'));
  const resetBtn = h('button', { type: 'button', class: 'btn ghost', onclick: () => { cells = JSON.parse(JSON.stringify(base)); recalcInputs(); recalc(true); toast(L('Beispielwerte wiederhergestellt', 'Example values restored')); } }, h('span', { html: ico('refresh') }), L('Zurücksetzen', 'Reset'));
  function recalcInputs() { for (const ref of inputs) { const el = tdOf[ref] && tdOf[ref].querySelector('input'); if (el) el.value = show(cells[ref].v, cells[ref].fmt); } }
  async function doDownload() {
    if (DOWNLOAD_NEEDS_ACCOUNT && !getAccount()) {
      const { openAuth } = await import('../account.js');
      await openAuth({ registerTitle: L('Excel-Datei kostenlos herunterladen', 'Download the Excel file for free'), registerSub: L('Mit kostenlosem Konto lädst du alle Vorlagen herunter – dauert 20 Sekunden.', 'With a free account you can download every template – takes 20 seconds.'), title: L('Anmelden zum Herunterladen', 'Sign in to download') });
      if (!getAccount()) return;
    }
    // Zählt als Erstellung (Free: 2 pro Tag, am ersten Tag 3) – der Server entscheidet; ohne Verbindung geht der Download trotzdem
    let left = null;
    try { const r = await ask('xl', { opts: { tpl: tid } }); left = r && typeof r.left === 'number' ? r.left : null; }
    catch (e) { if (e && ['cap', 'limit', 'need_account'].includes(e.code)) { const { apiError } = await import('../ui.js'); await apiError(e); return; } }
    dlBtn.disabled = true; const t0 = dlBtn.lastChild.textContent; dlBtn.lastChild.textContent = L('Datei wird gebaut …', 'Building file …');
    try {
      const r = await recalc(false);
      const blob = await toXlsx({ title, file, sheet: Object.assign({}, spec, { cells }), values: r.values, explain: spec.explain });
      download(blob, file); toast(left == null ? L('Excel-Datei ist heruntergeladen ✓', 'Excel file downloaded ✓') : L(`Excel-Datei ist heruntergeladen ✓ · heute noch ${left} ${left === 1 ? 'freie Erstellung' : 'freie Erstellungen'}`, `Excel file downloaded ✓ · ${left} free ${left === 1 ? 'creation' : 'creations'} left today`));
      try { if (window.BM) window.BM.track('Excel heruntergeladen', src || 'Vorlage'); } catch (e) {}
    } catch (e) { toast(L('Das Herunterladen hat nicht geklappt. Bitte nochmal versuchen.', 'Download failed. Please try again.')); }
    dlBtn.disabled = false; dlBtn.lastChild.textContent = t0;
  }
  const win = h('div', { class: 'xl-win' },
    h('div', { class: 'xl-wbar' }, icoXL(), h('b', {}, file), src ? h('span', { class: 'xl-src' }, src) : null, h('span', { style: { flex: 1 } }), resetBtn, dlBtn),
    h('div', { class: 'xl-fbar' }, nameBox, h('i', {}, 'fx'), fxBox),
    tableWrap, exWrap,
    h('div', { class: 'xl-tabsb' }, tabSheet, tabEx, h('span', { class: 'xl-hint' }, h('i', { class: 'xl-sw' }), L('Blau = deine Eingabe · tipp rein, alles rechnet live', 'Blue = your input · type and everything recalculates'))));
  const el = h('div', { class: 'xl-view' }, keyRow, win, chartBox);
  engine().then(() => recalc(false)).then(() => select(inputs[0] || 'A1')).catch(() => toast(L('Rechenmodul konnte nicht geladen werden.', 'Could not load the calculation module.')));
  return el;
}
// Zahl für das Eingabefeld (ohne Tausenderpunkte, Prozent als Prozentwert)
function rawOf(v, fmt) {
  if (typeof v !== 'number') return v == null ? '' : String(v);
  if (fmt && fmt.startsWith('pct')) return String(+(v * 100).toFixed(6)).replace('.', ',') + ' %';
  return String(+v.toFixed(6)).replace('.', ',');
}
// Eingabe lesen: 50.000 | 50000,5 | 8 % | 0,08 | 1.200,50 € → Zahl ; Text bleibt Text
function parseIn(s, fmt, old) {
  s = String(s || '').trim();
  if (fmt === 'txt' || typeof old === 'string') return s;
  if (!s) return 0;
  const pct = /%/.test(s);
  let t = s.replace(/[€\s]|Stück|Jahre|EUR/gi, '').replace(/%/g, '');
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t)) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d+(,\d+)?$/.test(t)) t = t.replace(',', '.');
  else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) t = t.replace(/,/g, '');
  if (!/^-?\d*\.?\d+(e-?\d+)?$/i.test(t)) return null;
  let n = parseFloat(t); if (!isFinite(n)) return null;
  if (fmt && fmt.startsWith('pct') && (pct || Math.abs(n) > 1)) n = n / 100;
  return n;
}

// ---------- Generator ----------
const EXAMPLES = [
  L('Investition: Anschaffung 120.000 €, Laufzeit 6 Jahre, Rückflüsse 25.000 € pro Jahr, Restwert 10.000 €, Kalkulationszins 7 %. Kapitalwert, interner Zinsfuß und Annuität.', 'Investment: 120,000 € cost, 6 years, 25,000 € inflows per year, 10,000 € salvage value, 7 % rate. NPV, IRR and annuity.'),
  L('Kredit über 25.000 € mit 6,5 % Zinsen und 60 Monatsraten – Tilgungsplan pro Monat, Gesamtzinsen.', 'Loan of 25,000 € at 6.5 % with 60 monthly payments – monthly schedule, total interest.'),
  L('Plankostenrechnung: Plankosten 80.000 €, davon fix 30.000 €, Planbeschäftigung 2.000 Stunden, Istbeschäftigung 1.800 Stunden, Istkosten 76.000 € – Soll-Ist-Vergleich mit Verbrauchs- und Beschäftigungsabweichung.', 'Flexible budget: planned cost 80,000 €, 30,000 € fixed, planned 2,000 hours, actual 1,800 hours, actual cost 76,000 € – variance analysis.'),
  L('Optimale Bestellmenge: Jahresbedarf 12.000 Stück, bestellfixe Kosten 120 €, Einstandspreis 8 €, Lagerhaltungskostensatz 15 %. Andler-Formel und Kostenvergleich für 5 Bestellmengen.', 'EOQ: annual demand 12,000 units, order cost 120 €, unit price 8 €, holding rate 15 %. Andler formula and cost table for 5 order sizes.')
];
function genCap() { const d = new Date().toDateString(); const s = ls.get('tutor.xlgen', null); const used = s && s.d === d ? s.n : 0; const acc = getAccount(); const max = isPro() ? GEN_PRO : GEN_FREE; return { used, max, left: Math.max(0, max - used), use: () => ls.set('tutor.xlgen', { d, n: used + 1 }) }; }

function generator(body) {
  const ta = h('textarea', { class: 'xl-ta', rows: 5, maxlength: 1500, placeholder: L('Beschreib deine Aufgabe mit allen Zahlen – z. B. „Kapitalwert einer Maschine: Anschaffung 50.000 €, 5 Jahre, Rückflüsse 14.000 € pro Jahr, Zins 6 %“', 'Describe your task with all numbers – e.g. “NPV of a machine: 50,000 € cost, 5 years, 14,000 € inflows per year, 6 % rate”') });
  const KINDS = [['', L('Automatisch', 'Automatic')], ['Investition & Finanzierung', L('Investition & Finanzierung', 'Investment & finance')], ['Kosten- & Leistungsrechnung', L('Kostenrechnung', 'Cost accounting')], ['Rechnungswesen & Bilanz', L('Bilanz & GuV', 'Balance sheet & P&L')], ['Statistik & Mathe', L('Statistik & Mathe', 'Statistics & maths')], ['Controlling & Planung', L('Controlling & Planung', 'Controlling & planning')]];
  let kind = '';
  const kinds = h('div', { class: 'xl-cats' }, KINDS.map(([k, t]) => h('button', { type: 'button', class: 'chip' + (k === kind ? ' on' : ''), onclick: e => { kind = k; kinds.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c === e.currentTarget)); } }, t)));
  const ex = h('div', { class: 'xl-exm' }, h('small', {}, L('Beispiele:', 'Examples:')), EXAMPLES.map((t, i) => h('button', { type: 'button', class: 'linkbtn', onclick: () => { ta.value = t; ta.focus(); } }, [L('Investition', 'Investment'), L('Tilgungsplan', 'Loan schedule'), L('Soll-Ist-Vergleich', 'Variance analysis'), L('Bestellmenge', 'Order quantity')][i])));
  const capEl = h('small', { class: 'xl-cap' });
  const go = h('button', { type: 'button', class: 'btn xl-dl xl-go', onclick: () => run() }, h('span', { html: ico('spark') }), L('Excel generieren', 'Generate Excel'));
  const status = h('div', { class: 'xl-status', hidden: true, role: 'status' });
  const out = h('div', { class: 'xl-out' });
  const drawCap = () => { const c = genCap(); capEl.textContent = c.left ? L(`Heute noch ${c.left} von ${c.max} kostenlos`, `${c.left} of ${c.max} free today`) : L('Für heute aufgebraucht – morgen geht’s weiter, mit Pro sofort', 'Used up for today – back tomorrow, or right away with Pro'); go.disabled = false; go.classList.toggle('xl-capped', !c.left); };
  drawCap();
  body.append(h('div', { class: 'xl-gen' },
    h('label', { class: 'xl-lab' }, L('1 · Was soll die Datei rechnen?', '1 · What should the file calculate?')), ta, ex,
    h('label', { class: 'xl-lab' }, L('2 · Bereich (optional)', '2 · Area (optional)')), kinds,
    h('div', { class: 'xl-gorow' }, go, capEl)), status, out);
  // Zuletzt generierte Dateien
  const recent = ls.get('tutor.xlgen.list', []) || [];
  if (recent.length) out.append(h('div', { class: 'xl-recent' }, h('b', {}, L('Deine letzten Dateien', 'Your recent files')), recent.map((r, i) => h('button', { type: 'button', class: 'chip', onclick: () => showResult(r.spec, r.title, r.file) }, icoXL(), r.title))));

  // Von Max geschickt: Aufgabe steht schon drin, der Generator legt sofort los
  setTimeout(() => { let t = ''; try { t = sessionStorage.getItem('tutor.xlgen.task') || ''; sessionStorage.removeItem('tutor.xlgen.task'); } catch (e) {} if (t.trim().length >= 15) { ta.value = t.trim(); run(); } else if (t.trim()) { ta.value = t.trim(); ta.focus(); } }, 300);
  const STEPS = [L('Max liest deine Aufgabe …', 'Max reads your task …'), L('Baut die Tabelle mit Eingaben und Formeln …', 'Builds the sheet with inputs and formulas …'), L('Rechnet jede Formel nach …', 'Checks every formula …'), L('Zweite Prüfung: rechnet die Ergebnisse unabhängig nach …', 'Second check: recalculates the results independently …')];
  function step(i, extra) { status.hidden = false; status.replaceChildren(...STEPS.map((t, k) => h('div', { class: 'xl-step' + (k < i ? ' done' : k === i ? ' now' : '') }, h('i'), k === i && extra ? extra : t))); }
  async function run() {
    const text = ta.value.trim();
    if (text.length < 15) { toast(L('Beschreib die Aufgabe etwas genauer – am besten mit allen Zahlen.', 'Describe the task in a bit more detail – ideally with all numbers.')); ta.focus(); return; }
    const c = genCap(); if (!c.left) { drawCap(); proWall(L(`Ohne Pro baut dir Max ${GEN_FREE} Excel-Datei pro Tag mit KI. Die 60 Vorlagen kannst du weiter nutzen.`, `Without Pro, Max builds ${GEN_FREE} AI Excel file a day. The 60 templates stay available.`)); return; }
    go.disabled = true; out.replaceChildren(); step(0);
    try {
      const E = await engine();
      let spec = null, errs = [], raw = '';
      let checked = false, verifies = 0;
      for (let attempt = 0; attempt < 4 && !(spec && checked); attempt++) {
        step(attempt ? 2 : 1, attempt ? L('Max korrigiert die Tabelle …', 'Max is fixing the sheet …') : null);
        raw = await aiText(attempt ? repairPrompt(text, kind, raw, errs) : genPrompt(text, kind, E));
        step(2);
        const res = await toSpec(raw, E);
        if (!res.ok) { spec = null; errs = res.errors; continue; }
        spec = res.spec;
        // Doppelte Prüfung: zweiter, unabhängiger Durchgang rechnet die Ergebnisse ohne die Tabelle nach und prüft die Fachlogik
        if (verifies >= 2) { checked = true; break; }
        step(3); verifies++;
        const v = await verify(text, spec, E).catch(() => null);
        if (!v) { checked = true; spec.check = 'formeln'; break; }   // Prüfer nicht erreichbar: Formeln sind trotzdem nachgerechnet
        if (v.ok) { checked = true; spec.check = 'doppelt'; break; }
        errs = v.problems; console.debug('[xlgen] Prüfung:', errs);
        if (attempt === 3) { spec = null; break; }
      }
      if (!spec) throw new Error(L('Die Tabelle hat die Prüfung nicht bestanden: ', 'The sheet did not pass the check: ') + errs.slice(0, 2).join(' · '));
      c.use(); drawCap(); status.hidden = true;
      const list = [{ spec, title: spec.title, file: spec.file, at: Date.now() }].concat((ls.get('tutor.xlgen.list', []) || []).filter(x => x.title !== spec.title)).slice(0, 10);
      ls.set('tutor.xlgen.list', list);
      showResult(spec, spec.title, spec.file);
      try { if (window.BM) window.BM.track('Excel generiert', kind || 'Automatisch'); } catch (e) {}
    } catch (e) {
      status.hidden = false; status.replaceChildren(h('div', { class: 'xl-err' }, h('b', {}, L('Das hat nicht geklappt.', 'That didn’t work.')), h('span', {}, e.message || ''), h('button', { type: 'button', class: 'btn sm', onclick: () => run() }, L('Nochmal versuchen', 'Try again'))));
    }
    drawCap();
  }
  function showResult(spec, title, file) {
    out.replaceChildren(h('div', { class: 'xl-gnote' }, h('span', { html: ico('check') }), spec.check === 'doppelt' ? L('Doppelt geprüft: alle Formeln nachgerechnet und die Ergebnisse unabhängig ein zweites Mal gerechnet ✓', 'Double-checked: every formula recalculated and the results computed a second time independently ✓') : L('Alle Formeln nachgerechnet · Rechenweg bitte einmal kurz prüfen', 'Every formula recalculated · please double-check the method')), sheetView(spec, { title, file, keys: spec.keys, src: 'Generator' }));
    out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
// Zweite Prüfung: unabhängige Nachrechnung der Ergebnisse + Fachlogik
async function verify(task, spec, E) {
  const { values } = E.evaluate(spec.cells);
  const inputs = Object.keys(spec.cells).filter(k => spec.cells[k].s === 'in').map(k => `${k} ${labelOf(spec.cells, k) || ''} = ${spec.cells[k].v}`).slice(0, 60);
  const forms = sortRefs(Object.keys(spec.cells).filter(k => spec.cells[k].f != null)).map(k => `${k} [${labelOf(spec.cells, k) || ''}] = ${spec.cells[k].f}`).slice(0, 90);
  const res = spec.keys.map(k => ({ k, l: labelOf(spec.cells, k) || k, v: values[k] }));
  const prompt = `[Excel-Prüfung. Antworte AUSSCHLIESSLICH mit einem JSON-Objekt, ohne Text, ohne Markdown, ohne Tafel.
Aufgabe des Studenten: „${task.slice(0, 1200).replace(/[\u0000-\u001f]/g, ' ')}“
Eingaben der Tabelle:\n${inputs.join('\n')}
Formeln der Tabelle:\n${forms.join('\n')}
Rechne die folgenden Ergebnisse SELBST und unabhängig von den Formeln nach – so, wie es in einer deutschen BWL-Klausur richtig wäre, Schritt für Schritt im Kopf, mit den Zahlen der Aufgabe: ${res.map(r => `${r.k} („${r.l}“)`).join(', ')}.
Prüfe außerdem: Setzt die Tabelle die Aufgabe fachlich richtig um (richtige Methode, richtige Basis, Vorzeichen, Perioden, Prozent als Dezimalzahl)? Fehlt etwas Wichtiges, das die Aufgabe verlangt?
Format: {"werte":{"B9":8973.09},"fachlich_ok":true,"probleme":["konkreter Fehler mit Zelle und richtiger Formel"]}
Bei Text-Ergebnissen (z. B. „vorteilhaft“) gib den Text an. Nur echte Fehler melden – keine Stilfragen.]`;
  const t = String(await aiText(prompt) || '').replace(/```(json)?/gi, '');
  const j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
  const problems = (Array.isArray(j.probleme) ? j.probleme : []).map(x => String(x).slice(0, 300)).filter(Boolean);
  const w = j.werte || {};
  for (const r of res) {
    const a = r.v, b = typeof w[r.k] === 'string' ? parseFloat(String(w[r.k]).replace(/\./g, '').replace(',', '.').replace(/[^\d.\-e]/gi, '')) : w[r.k];
    if (typeof a === 'number' && typeof b === 'number' && isFinite(b)) {
      const tol = Math.max(0.05, Math.abs(a) * 0.005);
      // Prozent vs. Dezimal nicht als Fehler werten
      if (Math.abs(a - b) > tol && Math.abs(a * 100 - b) > tol * 100) problems.push(`${r.k} („${r.l}“): Tabelle ergibt ${a}, unabhängige Nachrechnung ergibt ${b} – Formel prüfen und korrigieren`);
    }
  }
  return { ok: j.fachlich_ok !== false && !problems.length, problems: problems.length ? problems : ['Fachliche Umsetzung passt nicht zur Aufgabe'] };
}
async function aiText(prompt) {
  const r = await ask('chat', { messages: [{ role: 'user', content: prompt }], opts: { voice: false, assistant: true, entry: true } });
  return String(r.text || '');
}
// SUMMEWENN (3 Argumente) und Vergleiche in SUMMENPRODUKT rechnet die Vorschau-Engine nicht wie Excel – der Generator nutzt SUMMEWENNS
const BANNED = /^(SUMIF|AVERAGEIF)$/;
function genPrompt(task, kind, E) {
  const fns = [...E.SUPPORTED].filter(f => !BANNED.test(f)).sort().join(', ');
  return `[Excel-Auftrag. Antworte AUSSCHLIESSLICH mit einem einzigen JSON-Objekt – kein Text davor oder danach, kein Markdown, keine Codeblöcke, keine Tafel.
Baue eine saubere, klausurtaugliche Excel-Tabelle für diese Aufgabe eines BWL- oder Wiwi-Studenten${kind ? ` (Bereich: ${kind})` : ''}:
„${task.replace(/[\u0000-\u001f]/g, ' ')}“
Format:
{"titel":"Kurzer Titel","datei":"Kurzer_Dateiname.xlsx","blatt":"Blattname","spalten":[34,16,16,16],"zellen":[["A1","t","Titel"],["A2","u","Blaue Felder ausfüllen – alles andere rechnet Excel."],["A4","a","Eingaben"],["A5","l","Anschaffungsauszahlung"],["B5","e",50000,"eur"],["A6","l","Zinssatz"],["B6","e",0.06,"pct"],["A8","a","Ergebnis"],["A9","l","Kapitalwert"],["B9","r","NPV(B6,B12:B16)-B5","eur"]],"verbinden":["A1:D1"],"erklaerung":{"B9":"Kurzer Satz, was die Formel macht"}}
Zelltypen: t Titel, u Untertitel, a Abschnittsüberschrift, k Tabellenkopf, l Beschriftung, x Text, e Eingabe (Zahl aus der Aufgabe), f Formel, r wichtigstes Ergebnis (1–4 Stück, Formel), s Summenformel, h Hinweis.
Zahlenformate (4. Wert): eur, eur0, pct (0.08 = 8 %), pct1, num, int, f4, x2, yrs, stk, txt.
Regeln:
- Formeln in englischer Excel-Schreibweise, Komma als Trenner, ohne „=“: z. B. NPV(B6,C10:C14)+B9, IF(B5>0,"ja","nein"), PMT(B6/12,B7,-B5).
- Nur diese Funktionen: ${fns}.
- Nur Bezüge auf dieses Blatt, Spalten A bis H, Zeilen 1 bis 80. Keine Kreisbezüge, keine leeren Bezüge in Rechnungen.
- Jede Zahl aus der Aufgabe wird eine Eingabe (e). Alles andere wird mit Formeln berechnet, nichts von Hand ausrechnen. Prozente als Dezimalzahl.
- Aufbau: Titel (A1), Untertitel (A2), Abschnitt „Eingaben“, dann die Rechnung (Zeitreihen als Tabelle mit Kopfzeile k, eine Zeile pro Periode, höchstens 60 Perioden), dann Abschnitt „Ergebnis“ mit r-Zellen. Beschriftungen in Spalte A, Werte ab Spalte B.
- Fachlich korrekt nach deutschem Uni-Standard (Investitionsrechnung, Kosten- und Leistungsrechnung, HGB). Fehlen Angaben, setz sinnvolle Beispielwerte als Eingabe und schreib einen Hinweis (h), dass man sie ersetzen soll.
- Bedingte Summen nur mit SUMIFS(Summenbereich,Kriterienbereich,Kriterium), keine Vergleiche innerhalb von SUMPRODUCT.
- Anzahlen (Jahre, Perioden, Stück) als Eingabe im Format int, Geldbeträge eur, Sätze pct.
- Bevor du antwortest: Rechne jedes Ergebnis einmal im Kopf nach und prüfe jeden Zellbezug (zeigt er wirklich auf die gemeinte Zeile/Spalte?).
- Höchstens 220 Zellen.]`;
}
function repairPrompt(task, kind, raw, errs) {
  return `[Excel-Auftrag – Korrektur. Deine letzte Tabelle für „${task.slice(0, 600)}“ hatte diese Fehler:
${errs.slice(0, 8).map(e => '- ' + e).join('\n')}
Hier ist sie: ${String(raw).slice(0, 9000)}
Gib die KOMPLETTE korrigierte Tabelle zurück – AUSSCHLIESSLICH als ein JSON-Objekt im gleichen Format, ohne Text, ohne Markdown. Englische Funktionsnamen, Komma als Trenner, ohne „=“.]`;
}
// KI-Antwort → geprüftes Tabellenmodell
const TYPE = { t: 'title', u: 'sub', a: 'sec', k: 'th', l: 'lab', x: 'txt', e: 'in', f: 'out', r: 'res', s: 'tot', h: 'note' };
const EN = Object.fromEntries(Object.entries(DE).map(([e, d]) => [d, e]));
function normFormula(f) {
  let s = String(f || '').trim().replace(/^=/, ''), out = '', i = 0;
  while (i < s.length) {
    if (s[i] === '"') { const j = s.indexOf('"', i + 1); const k = j < 0 ? s.length : j + 1; out += s.slice(i, k); i = k; continue; }
    const m = /^[A-ZÄÖÜ][A-ZÄÖÜ0-9.]*(?=\s*\()/.exec(s.slice(i)); if (m) { out += EN[m[0]] || m[0]; i += m[0].length; continue; }
    const n = /^\d+,\d+/.exec(s.slice(i)); if (n && s.includes(';')) { out += n[0].replace(',', '.'); i += n[0].length; continue; }
    out += s[i] === ';' ? ',' : s[i]; i++;
  }
  return out;
}
async function toSpec(raw, E) {
  const errors = [];
  let j = null; const txt = String(raw || '').replace(/```(json)?/gi, '');
  const a = txt.indexOf('{'), b = txt.lastIndexOf('}');
  try { j = JSON.parse(txt.slice(a, b + 1)); } catch (e) { return { ok: false, errors: ['Antwort war kein gültiges JSON'] }; }
  if (!j || !Array.isArray(j.zellen) || !j.zellen.length) return { ok: false, errors: ['„zellen“ fehlt'] };
  const cells = {}; let maxC = 1;
  for (const z of j.zellen.slice(0, 400)) {
    if (!Array.isArray(z) || z.length < 3) continue;
    const ref = String(z[0] || '').toUpperCase().replace(/\$/g, ''), p = split(ref), s = TYPE[String(z[1] || '').toLowerCase()];
    if (!p || p.c > 8 || p.r > 80 || !s) { errors.push('Ungültige Zelle ' + ref); continue; }
    const fmt = FMT[z[3]] ? z[3] : undefined; maxC = Math.max(maxC, p.c);
    if (s === 'out' || s === 'res' || s === 'tot') {
      const f = normFormula(z[2]);
      if (!f || /[!\[\]{}]|https?:|INDIRECT|OFFSET/i.test(f)) { errors.push(ref + ': unzulässige Formel'); continue; }
      if (/\b(SUMIF|AVERAGEIF)\s*\(/i.test(f)) { errors.push(ref + ': SUMIF/AVERAGEIF nicht erlaubt – nutze SUMIFS(Summenbereich,Kriterienbereich,Kriterium)'); continue; }
      if (/SUMPRODUCT\s*\([^)]*[<>=]/i.test(f)) { errors.push(ref + ': keine Vergleiche in SUMPRODUCT – nutze SUMIFS oder COUNTIFS'); continue; }
      cells[ref] = { f, s, fmt };
    } else if (s === 'in') {
      let v = z[2]; if (typeof v === 'string') { const n = parseFloat(v.replace(/\./g, '').replace(',', '.').replace(/[^\d.\-e]/gi, '')); v = isFinite(n) ? n : v; }
      cells[ref] = { v, s, fmt: fmt || (typeof v === 'number' ? 'num' : 'txt') };
    } else cells[ref] = { v: z[2] == null ? '' : String(z[2]).slice(0, 240), s };
  }
  if (!Object.values(cells).some(c => c.s === 'in')) errors.push('Keine Eingabezelle (e)');
  if (!Object.values(cells).some(c => c.s === 'res')) errors.push('Kein Ergebnis (r)');
  // Rechnen + prüfen
  const r = E.evaluate(cells);
  r.errors.forEach(e => errors.push(e.ref + ': ' + e.msg));
  for (const [k, c] of Object.entries(cells)) if (c.f != null) {
    const v = r.values[k];
    if (v && typeof v === 'object' && v.error) errors.push(`${k} (${c.f}) ergibt ${v.error}`);
    for (const ref of E.refsOf(c.f)) { const p = split(ref); if (p && (p.c > 8 || p.r > 80)) errors.push(`${k} verweist auf ${ref} außerhalb der Tabelle`); }
  }
  if (errors.length) return { ok: false, errors: [...new Set(errors)] };
  const { cols } = bounds(cells), ncol = Math.max(cols, maxC);
  const merges = (Array.isArray(j.verbinden) ? j.verbinden : []).map(String).filter(m => /^[A-H]\d{1,2}:[A-H]\d{1,2}$/i.test(m)).map(m => m.toUpperCase());
  // Titel, Untertitel und Abschnitte über die ganze Breite
  for (const [k, c] of Object.entries(cells)) if (['title', 'sub', 'sec', 'note'].includes(c.s) && split(k).c === 1 && !merges.some(m => m.startsWith(k + ':'))) { const p = split(k); let free = true; for (let cc = 2; cc <= ncol; cc++) if (cells[colL(cc) + p.r] && cells[colL(cc) + p.r].s !== 'sec') free = false; if (free && ncol > 1) { merges.push(k + ':' + colL(ncol) + p.r); if (c.s === 'sec') for (let cc = 2; cc <= ncol; cc++) cells[colL(cc) + p.r] = { v: null, s: 'sec' }; } }
  const colsW = (Array.isArray(j.spalten) ? j.spalten : []).slice(0, 8).map(n => Math.min(60, Math.max(8, +n || 14)));
  while (colsW.length < ncol) colsW.push(colsW.length ? 16 : 34);
  const title = String(j.titel || 'Excel-Rechnung').slice(0, 80);
  const file = (String(j.datei || title).replace(/\.xlsx$/i, '').replace(/[^\wäöüÄÖÜß-]+/g, '_').replace(/_+/g, '_').slice(0, 60) || 'BWL_Max') + '.xlsx';
  const explain = {}; if (j.erklaerung && typeof j.erklaerung === 'object') for (const [k, v] of Object.entries(j.erklaerung)) if (cells[String(k).toUpperCase()]) explain[String(k).toUpperCase()] = String(v).slice(0, 300);
  const keys = sortRefs(Object.keys(cells).filter(k => cells[k].s === 'res')).slice(0, 4);
  return { ok: true, spec: { name: String(j.blatt || 'Rechnung').replace(/[\\/?*[\]:]/g, '').slice(0, 28) || 'Rechnung', cols: colsW, cells, merges, explain, keys, title, file } };
}
