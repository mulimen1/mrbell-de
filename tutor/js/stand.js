// Dein Stand je Lerntool (für die Karten auf Heute und Lernen): fällige Karten, Quizzes, Lernzettel, Podcasts, Tafeln, Lernpfad
import { L } from './i18n.js';
import { S } from './state.js';
export function lernStand() {
  const docs = S.list || [], now = Date.now(); let due = 0, cards = 0, qz = 0, zt = 0, pc = 0, bd = 0, chD = 0, chT = 0;
  for (const d of docs) {
    for (const dk of d.decks || []) for (const c of dk.cards || []) { cards++; if ((c.due || 0) <= now) due++; }
    qz += (d.quizzes || []).length; zt += d.summary ? 1 : 0; pc += (d.podcasts || []).length; bd += (d.boards || []).filter(b => b && b.html).length;
    const chs = (d.path && d.path.chapters) || []; chT += chs.length; chD += chs.filter(c => c.done).length;
  }
  return { cards: due ? [L(`${due} fällig`, `${due} due`), 'hot'] : cards ? [L(`${cards} Karten · alles wiederholt`, `${cards} cards · all reviewed`), 'ok'] : null,
    quiz: qz ? [L(`${qz} ${qz === 1 ? 'Quiz' : 'Quizzes'}`, `${qz} quizzes`)] : null, note: zt ? [L(`${zt} Lernzettel`, `${zt} sheets`)] : null,
    headphones: pc ? [L(`${pc} ${pc === 1 ? 'Folge' : 'Folgen'}`, `${pc} episodes`)] : null, board: bd ? [L(`${bd} ${bd === 1 ? 'Tafel' : 'Tafeln'} gespeichert`, `${bd} boards saved`)] : null,
    path: chT ? [L(`${chD} von ${chT} Kapiteln`, `${chD} of ${chT} chapters`), chD >= chT ? 'ok' : ''] : null };
}
