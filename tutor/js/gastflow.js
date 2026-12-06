// Eigenes Skript ohne Konto: eine eigene, geführte Seite statt Fenster über der App.
// 1 Skript hochladen → 2 Max ordnet ein (Fach änderbar) → 3 auswählen, was gebaut wird (mit Einstellungen) → 4 „wird erstellt“ → mit Konto öffnen.
// Das Erste wird sofort gebaut (Gast-Regeln wie bisher), der Rest wartet in einer Schlange und kommt nach dem Anmelden mit einem Klick.
import { h, ico, ls } from './util.js';
import { L } from './i18n.js';
import { getAccount } from './api.js';
import * as M from './me.js';

const STEPS = () => [L('Skript hochladen', 'Upload slides'), L('Max ordnet ein', 'Max sorts it'), L('Auswählen', 'Choose'), L('Fertig – mit Konto öffnen', 'Done – open with account')];
export function stepper(n) {
  return h('ol', { class: 'gf-steps', 'aria-label': L('So läuft’s', 'How it works') }, STEPS().map((t, i) => h('li', { class: i + 1 === n ? 'on' : i + 1 < n ? 'done' : '' }, h('span', { class: 'gf-n' }, i + 1 < n ? h('span', { html: ico('check') }) : String(i + 1)), h('span', { class: 'gf-t' }, t))));
}
const track = (e, d) => { try { window.BM && window.BM.track(e, d || ''); } catch (x) {} };

// ---------- Seite 1: hochladen ----------
export function renderEigenes(root) {
  const gast = !getAccount();
  const wrap = h('div', { class: 'view-in gf' }); root.appendChild(wrap);
  const inp = h('input', { type: 'file', class: 'sr', accept: '.pdf,.pptx,.docx,.txt,.md,.png,.jpg,.jpeg,.webp,.heic,.heif,application/pdf,image/*' });
  const los = fs => {
    if (!fs || !fs.length) return;
    if (gast) {
      let schon = false; try { schon = !!localStorage.getItem('bm.gastGebaut'); } catch (e) {}
      if (schon) return import('./account.js').then(m => m.openAuth({ registerTitle: L('Dein erstes Ergebnis wartet schon', 'Your first result is waiting'), registerSub: L('Kostenlos anmelden – dann öffnest du es und baust aus so vielen Skripten, wie du willst.', 'Sign up for free – then open it and build from as many slides as you like.'), why: 'Gast-Limit' }));
      ls.set('tutor.target', 'gast');
    }
    track('Eigenes Skript hochgeladen', gast ? 'Gast' : 'Konto');
    import('./app.js').then(m => m.startUpload(fs));
  };
  inp.addEventListener('change', () => { const fs = [...inp.files]; inp.value = ''; los(fs); });
  const zone = h('label', { class: 'gf-drop', tabindex: '0', role: 'button', 'aria-label': L('Skript auswählen', 'Choose slides') }, inp,
    h('span', { class: 'gf-dic', html: ico('upload') }),
    h('b', {}, L('Skript hier reinziehen', 'Drop your slides here')),
    h('span', { class: 'gf-or' }, L('oder', 'or')),
    h('span', { class: 'gf-pick' }, L('Datei auswählen', 'Choose a file')),
    h('small', {}, L('PDF, PowerPoint, Word oder Text · bis 1.000 Seiten', 'PDF, PowerPoint, Word or text · up to 1,000 pages')));
  zone.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inp.click(); } });
  ['dragenter', 'dragover'].forEach(t => zone.addEventListener(t, e => { e.preventDefault(); zone.classList.add('on'); }));
  ['dragleave', 'drop'].forEach(t => zone.addEventListener(t, () => zone.classList.remove('on')));
  zone.addEventListener('drop', e => { e.preventDefault(); los([...(e.dataTransfer.files || [])]); });
  const max = h('span', { class: 'gf-max' }, h('img', { src: '/tutor/img/max-face-logo.png', srcset: '/tutor/img/max-face-hd.webp?v=1 2x', alt: '', width: 72, height: 72 }));
  wrap.append(
    h('header', { class: 'gf-head' }, max,
      h('div', {}, h('h1', {}, L('Dein Skript. ', 'Your slides. '), h('span', {}, L('Dein Lernstoff.', 'Your study kit.'))),
        h('p', {}, L('Lad deine Vorlesungsfolien hoch. Ich erkenne, was es ist, sortiere es ins richtige Fach – und du suchst aus, was ich dir daraus baue.', 'Upload your lecture slides. I recognise what they are, file them under the right subject – and you choose what I build from them.')))),
    zone,
    h('ul', { class: 'gf-trust' },
      h('li', {}, h('span', { html: ico('lock') }), L('Deine Datei bleibt auf deinem Gerät – nur Ausschnitte gehen an die KI', 'Your file stays on your device – only excerpts go to the AI')),
      h('li', {}, h('span', { html: ico('clock') }), L('Erstes Ergebnis in etwa einer Minute', 'First result in about a minute')),
      gast ? h('li', {}, h('span', { html: ico('check') }), L('Kostenlos – ein Konto brauchst du erst zum Öffnen', 'Free – you only need an account to open it')) : null),
    null);
  return () => {};
}

// ---------- Seite 3: auswählen, was gebaut wird ----------
const TOOLS = () => [
  { k: 'zettel', t: L('Lernzettel', 'Study sheet'), s: L('mit Mindmap', 'with mind map'), ic: 'note', c: ['#f7c948', '#d18e06'], ink: 'dark', o: { len: 'kurz', art: 'mix' },
    spec: [['len', L('Länge', 'Length'), [['kurz', L('Kompakt', 'Compact')], ['lang', L('Ausführlich', 'Detailed')]]]] },
  { k: 'karten', t: L('Karteikarten', 'Flashcards'), s: L('mit Wiederholung', 'with spaced repetition'), ic: 'cards', c: ['#3fc1c9', '#0e7f8e'], o: { focus: -1, count: 16, art: 'mix' },
    spec: [['count', L('Anzahl', 'Number'), [[10, '10'], [16, '16'], [24, '24']]], ['art', L('Schwerpunkt', 'Focus'), [['mix', L('Gemischt', 'Mixed')], ['begriffe', L('Begriffe', 'Terms')], ['klausur', L('Klausurfragen', 'Exam questions')]]]] },
  { k: 'quiz', t: L('Quiz', 'Quiz'), s: L('wie in der Klausur', 'like the exam'), ic: 'quiz', c: ['#9b7cf0', '#5b3fc4'], o: { focus: -1, count: 8, diff: 'mittel', types: ['mc', 'tf', 'match', 'order', 'cloze', 'num'] },
    spec: [['count', L('Fragen', 'Questions'), [[5, '5'], [8, '8'], [12, '12']]], ['diff', L('Niveau', 'Level'), [['leicht', L('Leicht', 'Easy')], ['mittel', L('Mittel', 'Medium')], ['klausur', L('Klausur', 'Exam')]]]] },
  { k: 'podcast', t: 'Podcast', s: L('Marie & Max', 'Marie & Max'), ic: 'headphones', c: ['#f47ba0', '#c8336f'], o: { focus: -1, len: 'kurz', lang: 'de', tone: 2, voice: 'max' },
    spec: [['len', L('Länge', 'Length'), [['kurz', L('~5 Min.', '~5 min')], ['lang', L('~10 Min.', '~10 min')]]]] },
];
const TYP = { vorlesung: L('Vorlesung', 'Lecture'), uebung: L('Übung', 'Exercise'), altklausur: L('Altklausur', 'Past exam'), mitschrift: L('Mitschrift', 'Notes'), buch: L('Buch', 'Book'), sonstiges: L('Lernstoff', 'Material') };
const clean = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);

export function wahl(view, res, P) {
  return new Promise(resolve => {
    const me = M.getMe();
    const ex = M.findFach(res.fach_vorhanden) || M.findFach(res.fach) || (res.titel ? M.guessFach(res.titel) : null);
    const sug = res.fach && !ex ? clean(res.fach, 60) : '';
    const st = { fach: ex ? ex.id : sug ? 'new' : '', tools: { karten: true, quiz: true }, o: {} };
    const T = TOOLS(); T.forEach(t => { st.o[t.k] = Object.assign({}, t.o); if (t.k === 'podcast' && res.srcLang === 'en') st.o.podcast.lang = 'en'; });
    const name = h('input', { class: 'gf-name', value: clean(res.titel || P.name, 80), maxlength: 80, spellcheck: 'false', 'aria-label': L('Name des Skripts', 'Name of the slides') });
    const newName = h('input', { class: 'field', value: '', maxlength: 60, placeholder: L('Name des neuen Fachs', 'New subject name'), hidden: true });
    const fach = h('select', { class: 'field gf-fach', 'aria-label': L('Fach', 'Subject') }, h('option', { value: '' }, L('– keinem Fach –', '– no subject –')),
      me.faecher.map(f => h('option', { value: f.id, selected: st.fach === f.id || null }, f.name)),
      sug ? h('option', { value: 'new', selected: st.fach === 'new' || null }, L(`Neues Fach: ${sug}`, `New subject: ${sug}`)) : null,
      h('option', { value: 'new2' }, L('+ Anderes Fach …', '+ Other subject …')));
    fach.addEventListener('change', () => { st.fach = fach.value; newName.hidden = st.fach !== 'new2'; if (!newName.hidden) newName.focus(); });
    const seiten = P.n || (P.text && P.text.pages ? P.text.pages.length : 0);
    const erkannt = h('section', { class: 'gf-card gf-erk' },
      h('div', { class: 'gf-eh' }, h('span', { class: 'gf-ok', html: ico('check') }),
        h('div', {}, h('small', {}, L('Erkannt', 'Recognised')), h('b', {}, (TYP[res.typ] || TYP.sonstiges) + (ex ? ' · ' + ex.name : sug ? ' · ' + sug : '') + (seiten ? (seiten === 1 ? L(' · 1 Seite', ' · 1 page') : L(` · ${seiten} Seiten`, ` · ${seiten} pages`)) : '')))),
      h('label', { class: 'gf-row' }, h('span', {}, L('Name', 'Name')), name),
      h('label', { class: 'gf-row' }, h('span', {}, L('Fach', 'Subject')), h('div', { class: 'gf-fw' }, fach, newName)),
      h('small', { class: 'gf-hint' }, L('Stimmt was nicht? Einfach ändern – geht auch später.', 'Something off? Just change it – works later too.')));

    const tiles = h('div', { class: 'gf-tools' });
    const sum = h('p', { class: 'gf-sum', 'aria-live': 'polite' });
    const go = h('button', { class: 'gf-go', type: 'button' });
    const seg = (t, key, opts) => {
      const w = h('div', { class: 'gf-seg', role: 'radiogroup', 'aria-label': key });
      const paint = () => w.querySelectorAll('button').forEach(b => { const on = String(st.o[t.k][key]) === b.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-checked', on ? 'true' : 'false'); });
      opts.forEach(([v, lab]) => w.appendChild(h('button', { type: 'button', role: 'radio', 'data-v': String(v), onclick: e => { e.stopPropagation(); st.o[t.k][key] = v; paint(); draw(); } }, lab)));
      paint(); return w;
    };
    const draw = () => {
      tiles.replaceChildren(...T.map(t => {
        const on = !!st.tools[t.k];
        return h('div', { class: 'gf-tool' + (on ? ' on' : '') + (t.ink === 'dark' ? ' ink-d' : ''), style: { '--c1': t.c[0], '--c2': t.c[1] } },
          h('button', { class: 'gf-th', type: 'button', 'aria-pressed': on ? 'true' : 'false', onclick: () => { st.tools[t.k] = !on; draw(); } },
            h('span', { class: 'gf-ti', html: ico(t.ic) }), h('span', { class: 'gf-tt' }, h('b', {}, t.t), h('small', {}, t.s)),
            h('span', { class: 'gf-tc', html: on ? ico('check') : ico('plus') })),
          on ? h('div', { class: 'gf-spec' }, t.spec.map(([key, lab, opts]) => h('div', { class: 'gf-sr' }, h('span', {}, lab), seg(t, key, opts)))) : null);
      }));
      const sel = T.filter(t => st.tools[t.k]);
      sum.textContent = sel.length ? L('Max baut: ', 'Max builds: ') + sel.map(t => t.t + (t.k === 'karten' ? ` (${st.o.karten.count})` : t.k === 'quiz' ? ` (${st.o.quiz.count} ${L('Fragen', 'questions')})` : '')).join(' · ') : L('Wähl mindestens eins aus.', 'Pick at least one.');
      go.disabled = !sel.length;
      go.replaceChildren(h('span', { html: ico('spark') }), sel.length > 1 ? L(`Jetzt ${sel.length} Sachen erstellen`, `Create ${sel.length} things now`) : L('Jetzt erstellen', 'Create now'));
    };
    draw();
    go.addEventListener('click', () => {
      const sel = T.filter(t => st.tools[t.k]); if (!sel.length) return;
      track('Gast-Auswahl', sel.map(t => t.k).join('+'));
      resolve({ name: name.value.trim(), fach: st.fach === 'new2' ? (newName.value.trim() ? 'new' : '') : st.fach, newFach: st.fach === 'new' ? sug : st.fach === 'new2' ? clean(newName.value, 60) : '', tools: sel.map(t => ({ k: t.k, t: t.t, o: Object.assign({}, st.o[t.k]) })) });
    });
    const gast = !getAccount();
    view.replaceChildren(h('div', { class: 'view-in gf' },
      h('header', { class: 'gf-head small' }, h('span', { class: 'gf-max' }, h('img', { src: '/tutor/img/max-face-logo.png', srcset: '/tutor/img/max-face-hd.webp?v=1 2x', alt: '', width: 72, height: 72 })),
        h('div', {}, h('h1', {}, L('Gelesen. ', 'Read it. '), h('span', {}, L('Was soll ich dir bauen?', 'What should I build?'))),
          h('p', {}, L('Such dir aus, was du brauchst, und stell es ein. Alles nur aus deinem Stoff.', 'Pick what you need and set it up. All from your own material.')))),
      erkannt,
      h('section', { class: 'gf-card' }, h('h2', {}, L('Was soll ich dir bauen?', 'What should I build?')), tiles),
      h('div', { class: 'gf-cta' }, sum, go,
        h('small', {}, h('span', { html: ico('check') }), gast ? L('Kostenlos · ein Konto brauchst du erst, wenn es fertig ist', 'Free · you only need an account once it’s ready') : L('Dauert etwa eine Minute pro Sache', 'Takes about a minute each')))));
    window.scrollTo({ top: 0 });
  });
}

// ---------- Warteschlange: was nach dem Ersten noch gebaut werden soll ----------
export function schlange() { const q = ls.get('tutor.gastQueue', null); return q && q.doc && Array.isArray(q.tools) && q.tools.length && Date.now() - (q.at || 0) < 7 * 864e5 ? q : null; }
export function restText() {
  const q = schlange(); if (!q) return '';
  const n = q.tools.map(t => t.t); const s = n.length > 1 ? n.slice(0, -1).join(', ') + L(' und ', ' and ') + n[n.length - 1] : n[0];
  return L(`Danach baue ich dir noch ${s} – und aus jedem weiteren Skript alles, was du brauchst.`, `Then I’ll also build ${s} – and everything you need from every other set of slides.`);
}
// Nach dem Anmelden: „Als Nächstes“ – ein Klick pro Werkzeug, Einstellungen bleiben
export function weiterLeiste() {
  const q = schlange(); if (!q || !getAccount()) return;
  document.querySelector('.gf-next')?.remove();
  const bar = h('div', { class: 'gf-next', role: 'region', 'aria-label': L('Als Nächstes', 'Next') },
    h('b', {}, L('Als Nächstes aus deinem Skript:', 'Next from your slides:')),
    q.tools.map(t => h('button', { class: 'gf-nb', type: 'button', onclick: async () => {
      const rest = q.tools.filter(x => x !== t); ls.set('tutor.gastQueue', rest.length ? Object.assign({}, q, { tools: rest }) : null);
      bar.remove(); const C = await import('./create.js'); C.setCreate(t.k, q.doc, t.o); location.hash = `#/app/${q.doc}/${t.k}/auto`;
    } }, h('span', { html: ico('spark') }), L(`${t.t} erstellen`, `Create ${t.t}`))),
    h('button', { class: 'gf-nx', type: 'button', 'aria-label': L('Später', 'Later'), html: ico('x'), onclick: () => bar.remove() }));
  document.body.appendChild(bar);
}
