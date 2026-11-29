// Übersicht eines Skripts – ruhig und klar: oben EIN Weg „Weiterlernen“ (genau dort, wo man war), darunter die Werkzeuge in einer Reihe,
// unten eine schmale Zeile, um Max etwas zu fragen. Keine Kachel-Wand, keine doppelten Reiter.
import { h, ico, ago } from '../util.js';
import { face } from '../face.js';
import { mastery, save } from '../state.js';
import { generatePath, pathPending } from './path.js';
import { apiError, typePlaceholder, isGuest } from '../ui.js';
import { dueCards } from './cards.js';
import { L, LOCALE } from '../i18n.js';
import { planSummary, naechsterSchritt } from './plan.js';
import * as M from '../me.js';

const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" fill="currentColor"/></svg>';

export async function render(root, ctx) {
  const { doc, arg } = ctx;
  const wrap = h('div', { class: 'view-in hb' });
  root.appendChild(wrap);
  // Direkt nach dem Upload: Lernpfad im Hintergrund bauen (vor dem Zeichnen, damit „wird gebaut“ gleich stimmt)
  let gen = null;
  if (arg === 'neu' && !doc.path && !pathPending(doc) && !doc.autoPathTried && !isGuest()) {
    doc.autoPathTried = true; save(doc);
    history.replaceState(null, '', `#/app/${doc.id}/hub`);
    gen = generatePath(doc);
  }
  const neu = () => { if (wrap.isConnected) { wrap.remove(); render(root, { ...ctx, arg: null }); } };
  const m = mastery(doc);
  const P = doc.path;
  const due = dueCards(doc).length;
  const lastQuiz = doc.quizzes[doc.quizzes.length - 1];
  const best = lastQuiz && lastQuiz.results?.length ? Math.round(100 * Math.max(...lastQuiz.results.map(r => r.score))) : null;
  const ps = planSummary(doc);
  const nx = naechsterSchritt(doc);
  const fachK = M.fachOf(doc.id)?.klausur || '';
  const fmt = iso => new Date(iso + 'T12:00').toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' });

  // 1) Weiterlernen – ein Knopf, genau an die richtige Stelle
  const bauen = pathPending(doc);
  const ziel = nx ? () => { location.hash = nx.href; } : P ? () => ctx.go('quiz') : () => ctx.go('pfad');
  const eye = nx ? (nx.weiter ? L('Da hast du aufgehört', 'Where you left off') : ps && ps.todayOpen && ps.todayOpen.length ? L('Heute dran', 'Up today') : L('Als Nächstes', 'Up next'))
    : P ? L('Lernpfad geschafft', 'Study path done') : L('Los geht’s', 'Let’s start');
  const titel = nx ? nx.label : P ? L('Teste dich mit einem Quiz', 'Test yourself with a quiz') : bauen ? L('Dein Lernpfad wird gerade gebaut …', 'Your study path is being built …') : L('Lernpfad aus deinem Skript', 'Study path from your slides');
  const sub = nx ? nx.sub : P ? L('Alle Kapitel durch – jetzt festigen.', 'All chapters done – now lock it in.') : bauen ? L('Kapitel, Lektionen und Aufgaben – dauert etwa eine Minute.', 'Chapters, lessons and exercises – takes about a minute.') : isGuest() ? L('Kapitel für Kapitel, mit Lektionen an der Tafel – mit kostenlosem Konto.', 'Chapter by chapter with whiteboard lessons – with a free account.') : L('Kapitel für Kapitel, mit Lektionen an der Tafel.', 'Chapter by chapter with whiteboard lessons.');
  const knopf = nx ? L('Weiterlernen', 'Keep learning') : P ? L('Quiz starten', 'Start quiz') : bauen ? null : L('Lernpfad erstellen', 'Create study path');
  const rechts = ps && ps.daysLeft >= 0
    ? h('button', { class: 'hb-pl', type: 'button', onclick: e => { e.stopPropagation(); ctx.go('plan'); } },
        h('span', { class: 'hb-n' }, h('b', {}, String(ps.daysLeft)), h('small', {}, ps.daysLeft === 1 ? L('Tag bis zur Klausur', 'day to the exam') : L('Tage bis zur Klausur', 'days to the exam'))),
        h('span', { class: 'hb-bar' }, h('i', { style: { width: Math.max(3, Math.round(ps.frac * 100)) + '%' } })),
        h('small', { class: 'hb-pt' }, L(`${Math.round(ps.frac * 100)} % erledigt · Klausurplan`, `${Math.round(ps.frac * 100)}% done · exam plan`), h('span', { html: ico('right') })))
    : h('button', { class: 'hb-pl leer', type: 'button', onclick: e => { e.stopPropagation(); ctx.go('plan'); } },
        h('span', { class: 'hb-ring', style: { '--p': m } }, h('b', {}, m + '%')),
        h('small', { class: 'hb-pt' }, fachK ? L(`Klausur am ${fmt(fachK)} · Plan erstellen`, `Exam on ${fmt(fachK)} · create plan`) : L('Klausurdatum eintragen · Plan', 'Add exam date · plan'), h('span', { html: ico('right') })));
  const hero = h('section', { class: 'hb-go', role: 'button', tabindex: 0, onclick: () => { if (knopf) ziel(); }, onkeydown: e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget && knopf) { e.preventDefault(); ziel(); } } },
    h('div', { class: 'hb-gl' },
      h('span', { class: 'hb-eye' }, eye),
      h('h3', {}, titel),
      h('p', {}, sub),
      knopf ? h('span', { class: 'hb-btn' }, h('span', { class: 'hb-pp', html: PLAY }), knopf) : h('span', { class: 'spinner' })),
    rechts);

  // 2) Werkzeuge – eine Reihe, jedes mit kurzem Stand
  const n = P ? P.chapters.filter(c => c.done).length : 0;
  const T = [
    ['path', L('Lernpfad', 'Study path'), P ? L(`${n} von ${P.chapters.length} Kapiteln`, `${n} of ${P.chapters.length} chapters`) : bauen ? L('wird gebaut …', 'being built …') : L('Kapitel & Lektionen', 'Chapters & lessons'), () => ctx.go('pfad'), '#7a8cf7', '#3f4fd6'],
    ['cards', L('Karteikarten', 'Flashcards'), due ? L(`${due} fällig`, `${due} due`) : doc.decks.length ? L('alles wiederholt', 'all reviewed') : L('aus deinem Skript', 'from your slides'), () => ctx.go('karten'), '#3fc1c9', '#0e7f8e', due],
    ['quiz', 'Quiz', doc.mistakes.length ? L(`${doc.mistakes.length} Fehler offen`, `${doc.mistakes.length} mistakes open`) : best != null ? L(`zuletzt ${best} %`, `last ${best}%`) : L('6 Fragetypen', '6 question types'), () => ctx.go('quiz', doc.mistakes.length ? 'fehler' : null), '#9b7cf0', '#5b3fc4', doc.mistakes.length],
    ['brain', L('Lernzettel', 'Study sheet'), doc.summary ? L('fertig', 'ready') : L('alles auf einer Seite', 'all on one page'), () => ctx.go('zettel'), '#f7c948', '#d18e06'],
    ['pod', 'Podcast', doc.podcasts.length ? L(`${doc.podcasts.length} Folge(n)`, `${doc.podcasts.length} episode(s)`) : L('zum Anhören', 'to listen to'), () => ctx.go('podcast'), '#f47ba0', '#c8336f'],
    ['exam', L('Probeklausur', 'Mock exam'), fachK || ps?.exam ? L(`Klausur ${fmt(fachK || ps.exam)}`, `exam ${fmt(fachK || ps.exam)}`) : L('mit Zeit & Note', 'timed & graded'), () => ctx.go('quiz', 'exam'), '#f2709c', '#b8325f']];
  const tools = h('section', { class: 'hb-tools' }, T.map(([ic, t, s, go, a1, a2, badge], i) => h('button', { class: 'hb-t', type: 'button', style: { '--a1': a1, '--a2': a2, '--i': String(i) }, onclick: go },
    h('span', { class: 'hb-ti', html: ico(ic) }), h('b', {}, t), h('small', {}, s), badge ? h('span', { class: 'hb-badge' }, String(badge)) : null)));

  // 3) Max fragen – eine schmale Zeile
  const f = h('div', { class: 'face' });
  const inp = h('input', { class: 'hb-in', type: 'text', 'aria-label': L('Frag Max zu deinem Skript', 'Ask Max about your slides') });
  const ask = h('form', { class: 'hb-ask', onsubmit: e => { e.preventDefault(); const t = inp.value.trim(); if (t) ctx.ask(t); else ctx.go('tutor'); } },
    f, inp, h('button', { class: 'hb-send', type: 'submit', 'aria-label': L('Fragen', 'Ask'), html: ico('send') }));
  typePlaceholder(inp, L('Frag Max etwas zu deinem Skript …', 'Ask Max anything about your slides …'), (P?.chapters?.length ? P.chapters.map(c => L('Erklär mir „' + c.title + '“', 'Explain “' + c.title + '”')) : []).concat(L(['Fass das Skript in 5 Punkten zusammen', 'Was ist am wichtigsten für die Klausur?'], ['Summarise the slides in 5 points', 'What matters most for the exam?'])), L('z. B. ', 'e.g. '));

  wrap.append(
    h('div', { class: 'vh hb-h' }, h('div', {}, h('div', { class: 'eyebrow' }, L(`${doc.pages.length} Seiten · hinzugefügt ${ago(doc.created)}`, `${doc.pages.length} pages · added ${ago(doc.created)}`)), h('h2', {}, P?.title || doc.name))),
    hero, tools, ask);
  face(f, {});

  // Lernpfad fertig gebaut → Übersicht neu
  if (gen) gen.then(neu).catch(e => { neu(); if (e.code === 'limit') apiError(e); });
  else if (bauen) { const t = setInterval(() => { if (!wrap.isConnected) return clearInterval(t); if (!pathPending(doc)) { clearInterval(t); neu(); } }, 2500); }
}
