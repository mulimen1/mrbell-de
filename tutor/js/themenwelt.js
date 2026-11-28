// Lernen → „Alle Themen“: die 210 fertigen Themen nach Bereich, mit eigenem Fortschritt – jedes sofort an der Tafel oder als Klausurfragen.
// Kein Upload nötig. Gehört ein Bereich zu einem eigenen Fach mit Fahrplan, läuft beim Lernen die Fahrplan-Leiste mit.
import { h, ico } from './util.js';
import { L } from './i18n.js';
import * as M from './me.js';
import * as FP from './fahrplan.js';

const FARBE = { kostenrechnung: ['#f39b52', '#d9601c', 'calc'], rechnungswesen: ['#9b7cf0', '#5b3fc4', 'books'], investitionsrechnung: ['#3fc1c9', '#0e7f8e', 'chart'], finanzierung: ['#5aa2f7', '#1a5fc4', 'euro'], marketing: ['#f47ba0', '#c8336f', 'spark'], statistik: ['#7a8cf7', '#3f4fd6', 'chart'], vwl: ['#4cc38a', '#1c7a47', 'globe'], management: ['#f7c948', '#d18e06', 'briefcase'] };
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss');

export function themenWelt() {
  const box = h('div', { class: 'tw' });
  FP.ladeThemen().then(() => zeichne());
  let offenK = null, q = '';
  const such = h('input', { class: 'field tw-in', type: 'search', placeholder: L('Thema suchen – z. B. Kapitalwert, BAB, Elastizität', 'Search a topic – e.g. NPV, elasticity'), 'aria-label': L('Thema suchen', 'Search topic'), autocomplete: 'off', enterkeyhint: 'search' });
  such.addEventListener('input', () => { q = such.value.trim(); liste(); });
  const kopf = h('div', { class: 'tw-h' }, h('div', { class: 'tw-ht' }, h('b', { class: 'tw-big' }), h('span', {}, L('Jedes Thema mit Tafel, Mini-Check und Klausurfragen. Ohne Upload, sofort.', 'Every topic with a board, mini check and exam questions. No upload, instant.'))), h('label', { class: 'tw-sw' }, h('span', { html: ico('search') }), such));
  const grid = h('div', { class: 'tw-grid' }), panel = h('div', { class: 'tw-panel' });
  box.append(kopf, grid, panel);

  function fachZu(k) { return (M.getMe().faecher || []).find(f => f.klausur && FP.bereicheFuer(f.name).includes(k) && FP.planFuer(f)) || null; }
  function erledigt() { const s = new Set(); for (const f of M.getMe().faecher || []) for (const x of ((f.fp || {}).done || [])) s.add(x); return s; }
  function zeile(t, k, done, f) {
    const quiz = FP.themaHref(t, null).replace(/&utm/, '&ziel=quiz&utm');
    return h('li', { class: 'tw-t' + (done.has(t.s) ? ' done' : '') },
      h('span', { class: 'tw-tc', html: done.has(t.s) ? ico('check') : '' }),
      h('span', { class: 'tw-tn' }, t.n, k && q ? h('small', {}, (FP.katalog()[k] || {}).name || '') : null),
      h('a', { class: 'tw-a', href: FP.themaHref(t, f), onclick: () => f && FP.fixiere(f) }, h('span', { html: ico('board') }), h('span', { class: 'tw-al' }, L('Tafel', 'Board'))),
      h('a', { class: 'tw-a q', href: quiz }, h('span', { html: ico('quiz') }), h('span', { class: 'tw-al' }, L('Fragen', 'Questions'))));
  }
  function liste() {
    const kat = FP.katalog(), done = erledigt();
    grid.hidden = !!q;
    if (q) {
      const n = norm(q), treffer = [];
      for (const [k, b] of Object.entries(kat)) for (const t of b.themen || []) if (norm(t.n).includes(n) || norm(t.t).includes(n.replace(/\s+/g, '-'))) treffer.push([t, k]);
      panel.replaceChildren(treffer.length
        ? h('ol', { class: 'tw-list' }, treffer.slice(0, 40).map(([t, k]) => zeile(t, k, done, fachZu(k))))
        : h('p', { class: 'tw-leer' }, L(`Kein fertiges Thema zu „${q}“. `, `No ready topic for “${q}”. `), h('a', { href: (location.pathname.startsWith('/tutor') ? '/tutor/' : '/') + '?q=' + encodeURIComponent(q) + '&utm_source=app&utm_medium=themenwelt' }, L('Frag Max direkt', 'Ask Max directly'))));
      return;
    }
    if (!offenK || !kat[offenK]) { panel.replaceChildren(); return; }
    const b = kat[offenK], f = fachZu(offenK), [c1, c2] = FARBE[offenK] || ['#9b7cf0', '#5b3fc4'];
    panel.replaceChildren(h('div', { class: 'tw-pn', style: { '--c1': c1, '--c2': c2 } },
      h('div', { class: 'tw-pnh' }, h('b', {}, b.name), f ? h('a', { class: 'tw-fp', href: '#/app/faecher/' + f.id }, L(`Zum Fahrplan ${f.name}`, `Plan: ${f.name}`), h('span', { html: ico('right') })) : h('button', { class: 'tw-fp', type: 'button', onclick: () => import('./startwiz.js').then(m => m.oeffnen({ fach: b.name })) }, L('Als Klausur planen', 'Plan as exam'), h('span', { html: ico('right') }))),
      h('ol', { class: 'tw-list' }, (b.themen || []).map(t => zeile(t, null, done, f)))));
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) panel.firstChild.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.16,1,.3,1)' });
  }
  function zeichne() {
    const kat = FP.katalog(), done = erledigt();
    const alle = Object.values(kat).reduce((a, b) => a + (b.themen || []).length, 0);
    kopf.querySelector('.tw-big').textContent = L(`${alle} Themen`, `${alle} topics`);
    grid.replaceChildren(...Object.entries(kat).map(([k, b], i) => {
      const [c1, c2, ic] = FARBE[k] || ['#9b7cf0', '#5b3fc4', 'books'];
      const n = (b.themen || []).length, d = (b.themen || []).filter(t => done.has(t.s)).length;
      return h('button', { class: 'tw-b' + (offenK === k ? ' on' : ''), type: 'button', style: { '--c1': c1, '--c2': c2, '--i': String(i) }, 'aria-expanded': String(offenK === k), onclick: () => { offenK = offenK === k ? null : k; zeichne(); if (offenK) setTimeout(() => panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 60); } },
        h('span', { class: 'tw-bi', html: ico(ic) }), h('b', {}, b.name), h('small', {}, d ? L(`${d} von ${n} sicher`, `${d} of ${n} secure`) : L(`${n} Themen`, `${n} topics`)),
        h('span', { class: 'tw-bb' }, h('i', { style: { width: (n ? Math.max(d ? 6 : 0, Math.round(100 * d / n)) : 0) + '%' } })));
    }));
    liste();
  }
  let sah = false; const off = M.onMe(() => { if (box.isConnected) { sah = true; zeichne(); } else if (sah) off(); });
  return box;
}
