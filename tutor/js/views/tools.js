// Excel-Tools: geprüfte Vorlagen und Excel-Trainer. Klausurplan liegt bei „Meine Klausuren“, Simulator, Rechner und
// Lexikon bei „Lernen“ – die Unterseiten (tools/plan, tools/simulator, tools/lexikon) bleiben unter dieser Adresse.
import { h, ico, ls } from '../util.js';
import { xlEnglisch } from '../xlen.js';
import { L, getOutLang, getUserOutLang } from '../i18n.js';
import { docOut, setDocOut } from '../srclang.js';
import { S, save } from '../state.js';
const fromTools = () => { try { sessionStorage.setItem('tutor.backTo', 'tools'); } catch (e) {} };
export const toolsBack = () => h('a', { class: 'kt-back', href: '#/app/tools' }, h('span', { html: ico('left') }), L('Zurück zu Excel-Tools', 'Back to Excel tools'));

const XLS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.2 1.5h8.3l5.3 5.3v13.7a2 2 0 0 1-2 2H6.2a2 2 0 0 1-2-2V3.5a2 2 0 0 1 2-2z" fill="#179a52"/><path d="M14.5 1.5v3.6a1.7 1.7 0 0 0 1.7 1.7h3.6z" fill="#8fd1ac"/><text x="12" y="17.6" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="6.6" font-weight="700" fill="#fff">XLS</text></svg>';

export function render(root, { sub = '' } = {}) {
  if (sub === 'simulator' || sub === 'plan') return docPick(root, sub);
  if (sub === 'lexikon') return lexikon(root);
  const wrap = h('div', { class: 'view-in kt kx' }); root.appendChild(wrap);
  wrap.addEventListener('click', e => { if (e.target.closest('a[href^="#/app/excel"]')) fromTools(); });
  // kleine Vorschau: Formel + Zellen, die richtige Zelle leuchtet grün
  const xlPrev = h('span', { class: 'rm-xlp big kt-xlp', 'aria-hidden': 'true' },
    h('span', { class: 'rm-xlf' }, h('i', {}, 'fx'), '=BW(8%;5;-B2)+B1'),
    h('span', { class: 'rm-xlg' }, ...['', 'A', 'B', '1', L('Investition', 'Investment'), '-50.000 €', '2', L('Rückflüsse (5 J.)', 'Inflows (5 yrs)'), L('14.000 € p. a.', '€14,000 p.a.'), '3', L('Kapitalwert', 'NPV'), '5.898 €'].map((x, i) => h('i', { class: (i < 3 || i % 3 === 0 ? 'hd' : '') + (i === 11 ? ' hit' : '') }, x))));
  // Neu: kurzer Kopf, dann zwei klare Wege (fertige Datei oder selbst lernen), darunter alle Bereiche als Karten
  const head = h('header', { class: 'x2-head' },
    h('span', { class: 'kx-eye x2-eye' }, h('span', { class: 'kx-xls', html: XLS }), L('Excel-Tools', 'Excel tools')),
    h('h1', {}, L('Excel für die Klausur. ', 'Excel for the exam. '), h('span', {}, L('Fertig gerechnet.', 'Already calculated.'))),
    h('p', {}, L('Was brauchst du gerade? Wähl einfach einen Weg.', 'What do you need right now? Just pick a path.')));
  const wege = h('div', { class: 'x2-ways' });
  const bereiche = h('section', { class: 'x2-sec' });
  wrap.append(wege);   // Ben 12.12.: keine Überschrift auf dem Hintergrund   // Ben 12.12.: „Alle Vorlagen nach Bereich“ raus (Overload)
  const way = (href, cls, ic, eye, t, sub, cta, extra) => h('a', { class: 'x2-way ' + cls, href },
    h('span', { class: 'x2-wi', html: ic }), h('span', { class: 'x2-we' }, eye), h('b', {}, t), h('small', {}, sub), extra || null,
    h('span', { class: 'x2-cta' }, cta, h('span', { html: ico('right') })));
  Promise.all([import('../xl/templates.js'), import('../xl/lessons.js').catch(() => null), import('../api.js')]).then(([T, Ls, A]) => {
    if (!wrap.isConnected) return;
    xlEnglisch(T);
    const { TEMPLATES, CATS } = T, n = k => TEMPLATES.filter(t => t.cat === k).length;
    let tn = 0, tof = 0; try { const x = ls.get('tutor.xltrain', null); tn = Object.keys((x && x.done) || {}).length; tof = Ls ? Ls.LESSONS.length : 0; } catch (e) {}
    const pct = tof ? Math.round(100 * tn / tof) : 0, pro = !!(A.getAccount() && A.getAccount().pro);
    // Ben 12.12.: zwei Bereiche wie überall – Umschalter mittig (Vorlagen | Trainer), darunter EINE große Karte mit Details und Bild
    let art = 'tpl'; try { if (sessionStorage.getItem('tutor.xtArt') === 'trn') art = 'trn'; } catch (e) {}
    const XC = { invest: ['#5aa2f7', '#1a5fc4'], finanz: ['#9b7cf0', '#5b3fc4'], kosten: ['#f39b52', '#d9601c'], controlling: ['#3fc1c9', '#0e7f8e'], rewe: ['#e0b04c', '#a1721b'], logistik: ['#7c8cf5', '#3a48c4'], marketing: ['#ef6fa6', '#c2417a'] };
    const punkt = t => h('li', {}, h('span', { html: ico('check') }), t);
    const tplKarte = () => h('section', { class: 'x3 x3-tpl' },
      h('div', { class: 'x3-l' },
        h('div', { class: 'x3-h' }, h('span', { class: 'x3-i', html: ico('sheet') }), h('div', {}, h('span', { class: 'x3-eye' }, L('Ich brauche eine fertige Datei', 'I need a ready-made file')), h('h2', {}, L(`${TEMPLATES.length} geprüfte Excel-Vorlagen`, `${TEMPLATES.length} checked Excel templates`)))),
        h('ul', { class: 'x3-pk' }, punkt(L('Nur die blauen Felder ausfüllen – Excel rechnet den Rest', 'Fill in the blue cells – Excel does the rest')), punkt(L('Jede Formel nachgerechnet, echte Excel-Formeln', 'Every formula double-checked, real Excel formulas')), punkt(L(`${CATS.filter(([k]) => n(k)).length} Bereiche – von Investition bis Marketing`, `${CATS.filter(([k]) => n(k)).length} areas – from investment to marketing`))),
        h('div', { class: 'x3-cats' }, ...CATS.filter(([k]) => n(k)).map(([k, t]) => { const c = XC[k] || ['#2b8a57', '#1D6F42']; return h('a', { class: 'x3-cat', href: '#/app/excel', style: { '--c1': c[0], '--c2': c[1] }, onclick: () => { try { sessionStorage.setItem('tutor.xlcat', k); } catch (e) {} } }, h('i'), h('span', {}, t), h('b', {}, String(n(k)))); })),
        h('div', { class: 'x3-ft' }, h('a', { class: 'x3-go', href: '#/app/excel' }, L('Vorlage auswählen', 'Pick a template'), h('span', { html: ico('right') })), h('span', { class: 'x3-badge' }, pro ? L(`Alle ${TEMPLATES.length} freigeschaltet`, `All ${TEMPLATES.length} unlocked`) : L('3 Vorlagen kostenlos', '3 templates free')))),
      h('div', { class: 'x3-r' }, h('span', { class: 'x3-vis' }, xlPrev)));
    const lek = Ls ? Ls.LESSONS.slice(0, 4) : [];
    const done = (() => { try { return (ls.get('tutor.xltrain', null) || {}).done || {}; } catch (e) { return {}; } })();
    const keyc = k => h('kbd', {}, k);
    const trnKarte = () => h('section', { class: 'x3 x3-trn' },
      h('div', { class: 'x3-l' },
        h('div', { class: 'x3-h' }, h('span', { class: 'x3-i', html: ico('play') }), h('div', {}, h('span', { class: 'x3-eye' }, L('Ich will Excel selbst können', 'I want to master Excel')), h('h2', {}, L('Excel-Trainer', 'Excel trainer')))),
        h('ul', { class: 'x3-pk' }, punkt(L('Echter Excel-Nachbau direkt im Browser', 'A real Excel replica right in your browser')), punkt(L('Echte Tastenkürzel – Max sagt dir jeden Schritt', 'Real shortcuts – Max guides every step')), punkt(L('Echte BWL-Aufgaben, sofort korrigiert', 'Real business tasks, checked instantly'))),
        h('div', { class: 'x3-prog' }, h('span', { class: 'kx-ring x2-ring', style: { '--p': String(pct) } }, h('b', {}, pct + ' %')), h('span', {}, h('b', {}, tof ? L(`${tn} von ${tof} Lektionen`, `${tn} of ${tof} lessons`) : ''), h('small', {}, tn ? L('Weiter so – die nächste wartet.', 'Keep going – the next one is waiting.') : L('Lektion 1 dauert 3 Minuten.', 'Lesson 1 takes 3 minutes.')))),
        h('ol', { class: 'x3-lek' }, ...lek.map((x, i) => h('li', { class: done[x.id] ? 'ok' : '' }, h('span', {}, done[x.id] ? '' : String(i + 1)), h('b', {}, x.title), h('small', {}, x.desc || '')))),
        h('div', { class: 'x3-ft' }, h('a', { class: 'x3-go', href: '#/app/excel/trainer' }, tn ? L('Weiter üben', 'Keep practising') : L('Erste Lektion starten', 'Start lesson one'), h('span', { html: ico('right') })))),
      h('div', { class: 'x3-r' }, trVis()));
    // Ausschnitt aus dem Trainer (Ben 12.12.): Fenster mit Lektion, Formelleiste, Tabelle, markierte Zelle und Max mit Tipp
    function trVis() {
      const Z = [['', 'A', 'B'], ['1', L('Quartal', 'Quarter'), L('Umsatz', 'Revenue')], ['2', 'Q1', '12.400 €'], ['3', 'Q2', '15.900 €'], ['4', 'Q3', '11.250 €'], ['5', 'Q4', '18.700 €'], ['6', L('Summe', 'Total'), '58.250 €']];
      return h('div', { class: 'xtv', 'aria-hidden': 'true' },
        h('div', { class: 'xtv-top' }, h('span', { class: 'xtv-dots' }, h('i'), h('i'), h('i')), h('b', {}, L('Lektion 3 · SUMME und AutoSumme', 'Lesson 3 · SUM and AutoSum')), h('span', { class: 'xtv-st' }, h('i', { class: 'ok' }), h('i', { class: 'ok' }), h('i', { class: 'an' }), h('i'))),
        h('div', { class: 'xtv-rib' }, ...[L('Start', 'Home'), L('Einfügen', 'Insert'), L('Formeln', 'Formulas'), L('Daten', 'Data')].map((t, k) => h('span', { class: k === 2 ? 'on' : '' }, t))),
        h('div', { class: 'xtv-fx' }, h('span', {}, 'B6'), h('i', {}, 'fx'), h('b', {}, '=SUMME(B2:B5)')),
        h('div', { class: 'xtv-g' }, ...Z.flatMap((r, i) => r.map((c, j) => h('span', { class: (i === 0 || j === 0 ? 'hd' : '') + (i === 1 && j ? ' th' : '') + (j === 2 && i >= 2 && i <= 5 ? ' rng' : '') + (i === 6 && j === 2 ? ' hit' : '') + (i === 6 && j === 1 ? ' th' : '') }, c)))),
        h('div', { class: 'xtv-max' }, h('img', { src: '/tutor/img/max-face-logo.png', alt: '' }), h('span', {}, L('Markiere B6 und drücke ', 'Select B6 and press '), h('kbd', {}, 'Alt'), ' + ', h('kbd', {}, '='), L(' – fertig.', ' – done.'))),
        h('span', { class: 'xtv-ok' }, h('span', { html: ico('check') }), L('Richtig!', 'Correct!')));
    }
    const sw = h('nav', { class: 'ms-sw', 'data-area': 'gruen', 'aria-label': L('Excel-Tools', 'Excel tools') });
    const malSw = () => sw.replaceChildren(
      h('a', { href: '#/app/tools', class: 'ms-sw-i' + (art === 'tpl' ? ' on' : ''), onclick: e => { e.preventDefault(); wahl('tpl'); } }, h('span', { html: ico('sheet') }), h('span', {}, L('Excel-Vorlagen', 'Excel templates'))),
      h('a', { href: '#/app/tools', class: 'ms-sw-i' + (art === 'trn' ? ' on' : ''), onclick: e => { e.preventDefault(); wahl('trn'); } }, h('span', { html: ico('play') }), h('span', {}, L('Excel-Trainer', 'Excel trainer'))));
    const wahl = a => { art = a; try { sessionStorage.setItem('tutor.xtArt', a); } catch (e) {} malSw(); wege.replaceChildren(a === 'trn' ? trnKarte() : tplKarte()); };
    malSw();
    const swG = h('span', { class: 'x3-swg' }, sw); const swRow = h('div', { class: 'view-in ms-swrow x3-sw' }, swG); wrap.before(swRow);
    import('./excel.js').then(E => swG.append(E.tmInfo(E.TM))).catch(() => {});   // i: Microsoft/Excel-Markenhinweis beim Darüberfahren
    wahl(art);
    const IC = { invest: ['chart', 'blau'], finanz: ['euro', 'lila'], kosten: ['calc', 'orange'], controlling: ['briefcase', 'petrol'], rewe: ['books', 'gelb'], logistik: ['path', 'indigo'], marketing: ['spark', 'pink'] };
    import('./me.js').then(({ PAL }) => {
      bereiche.replaceChildren(h('div', { class: 'x2-sh' }, h('h2', {}, L('Alle Vorlagen nach Bereich', 'All templates by area')), h('small', {}, L('Tipp einen Bereich an – die passenden Vorlagen stehen dann direkt oben.', 'Tap an area – the matching templates are shown right away.'))),
        h('div', { class: 'x2-grid' }, CATS.filter(([k]) => n(k)).map(([k, t], i) => { const [ic, fb] = IC[k] || ['sheet', 'gruen']; const [c1, c2] = PAL[fb] || PAL.gruen;
          const ex = TEMPLATES.filter(x => x.cat === k).slice(0, 2).map(x => x.title).join(' · ');
          return h('a', { class: 'x2-cat', href: '#/app/excel', style: { '--t1': c1, '--t2': c2, '--i': String(i) }, onclick: () => { try { sessionStorage.setItem('tutor.xlcat', k); } catch (e) {} } },
            h('span', { class: 'x2-ci', html: ico(ic) }), h('b', {}, t), h('small', {}, ex), h('span', { class: 'x2-cn' }, L(`${n(k)} Vorlagen`, `${n(k)} templates`)), h('span', { class: 'x2-go', html: ico('right') })); })));
    }).catch(() => {});
  }).catch(() => {});
}

// ---------- BWL-Lexikon: eigene Seite mit Suche, Fachgebieten und A–Z ----------
async function lexikon(root) {
  const wrap = h('div', { class: 'view-in kt kt-sub kt-lx' }); root.appendChild(wrap);
  const norm = x => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const q = h('input', { class: 'kt-lxq', type: 'search', placeholder: L('Begriff suchen – z. B. Skonto, Cashflow, Deckungsbeitrag …', 'Search a term – e.g. discount, cash flow …'), 'aria-label': L('Begriff suchen', 'Search term') });
  const cats = h('div', { class: 'kt-lxc' }), out = h('div', { class: 'kt-lxl' }), more = h('button', { class: 'kt-more', type: 'button', hidden: true }, L('Mehr anzeigen', 'Show more'));
  const count = h('small', { class: 'kt-lxn' });
  wrap.append(h('a', { class: 'kt-back kt-backl', href: '#/app/ueben', onclick: () => { try { sessionStorage.setItem('tutor.ubTab', 'check'); } catch (e) {} } }, h('span', { html: ico('left') }), L('Zurück zu Lernen', 'Back to Learn')),
    h('div', { class: 'kt-subhead kt-lex' }, h('span', { class: 'kt-ci', html: ico('book') }), h('div', {}, h('div', { class: 'eyebrow' }, L('BWL-Lexikon', 'Glossary')), h('h1', {}, L('Jeder Begriff. ', 'Every term. '), h('span', {}, L('Klausurtauglich erklärt.', 'Explained for the exam.'))))),
    h('div', { class: 'kt-lxbar' }, h('span', { html: ico('search') }), q, count), cats, out, more);
  let D = [];
  try { D = await (await fetch('/tutor/data/lexikon.json')).json(); } catch (e) { out.append(h('p', { class: 'kt-lead' }, L('Das Lexikon konnte gerade nicht geladen werden.', 'The glossary could not be loaded.'))); return; }
  if (!wrap.isConnected) return;
  D.sort((a, b) => a.t.localeCompare(b.t, 'de'));
  const C = [...new Set(D.map(x => x.c).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'de'));
  let cat = '', lim = 40;
  const chip = (k, t) => h('button', { type: 'button', class: 'chip' + (k === cat ? ' on' : ''), onclick: () => { cat = k; lim = 40; cats.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c.dataset.k === k)); draw(); }, 'data-k': k }, t);
  cats.append(chip('', L('Alle', 'All')), ...C.map(c => chip(c, c)));
  const draw = () => {
    const n = norm(q.value.trim());
    const hit = D.filter(x => (!cat || x.c === cat) && (!n || norm(x.t + ' ' + (x.a || []).join(' ')).includes(n) || (n.length > 3 && norm(x.d).includes(n))));
    hit.sort((a, b) => n ? (norm(b.t).startsWith(n) - norm(a.t).startsWith(n)) : 0);
    count.textContent = hit.length + ' ' + L('Begriffe', 'terms');
    out.replaceChildren(...hit.slice(0, lim).map(x => h('article', { class: 'kt-term' },
      h('div', { class: 'kt-tt' }, h('b', {}, x.t), x.c ? h('span', { class: 'kt-tc' }, x.c) : null),
      h('p', {}, x.d),
      (x.a && x.a.length) ? h('small', { class: 'kt-ta' }, L('Auch: ', 'Also: ') + x.a.join(', ')) : null,
      (x.s && x.s.length) ? h('div', { class: 'kt-ts' }, h('small', {}, L('Siehe auch:', 'See also:')), ...x.s.map(t => h('button', { type: 'button', class: 'kt-tl', onclick: () => { q.value = t; cat = ''; cats.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c.dataset.k === '')); lim = 40; draw(); wrap.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, t))) : null)));
    if (!hit.length) out.append(h('p', { class: 'kt-lead' }, L('Kein Begriff gefunden. Frag Max einfach direkt – er erklärt dir jeden Begriff.', 'No term found. Just ask Max – he explains any term.')));
    more.hidden = hit.length <= lim;
  };
  more.onclick = () => { lim += 60; draw(); };
  q.addEventListener('input', () => { lim = 40; draw(); });
  draw();
}


// ---------- Werkzeug-Studio: Stoff + alle Einstellungen in EINER Karte ----------
// Gilt für Klausur-Simulator, Klausurplan (Klausur-Tools) und Tafel, Lernzettel, Karteikarten, Podcast, Lernpfad (Lernen)
const DIFF = [['leicht', L('Einsteiger', 'Beginner')], ['mittel', L('Mittel', 'Medium')], ['schwer', L('Fortgeschritten', 'Advanced')], ['klausur', L('Klausurniveau', 'Exam level')]];
const LANGS = [['de', 'Deutsch'], ['en', 'English']];
// Jede Einstellung hat ihre eigene Farbe – sonst sieht man nicht, was wozu gehört
const SC = { lang: ['#5aa2f7', '#1a5fc4'], diff: ['#9b7cf0', '#5b3fc4'], len: ['#f39b52', '#d9601c'], art: ['#3fc1c9', '#0e7f8e'], count: ['#f47ba0', '#c8336f'], tone: ['#ff7b7b', '#d63031'], voice: ['#7a8cf7', '#3f4fd6'], style: ['#3fc1c9', '#0e7f8e'], depth: ['#4cc38a', '#1c7a47'],
  minutes: ['#f39b52', '#d9601c'], pass: ['#4cc38a', '#1c7a47'], weekdays: ['#3fc1c9', '#0e7f8e'], goal: ['#f47ba0', '#c8336f'], types: ['#3fc1c9', '#0e7f8e'], qmix: ['#f7c948', '#d18e06'], mix: ['#3fc1c9', '#0e7f8e'], aids: ['#7a8cf7', '#3f4fd6'], exstyle: ['#ff7b7b', '#d63031'] };
const QT = [['mc', 'Multiple Choice'], ['tf', L('Richtig/Falsch', 'True/False')], ['match', L('Zuordnen', 'Matching')], ['order', L('Reihenfolge', 'Ordering')], ['cloze', L('Lückentext', 'Fill in')], ['num', L('Rechenaufgabe', 'Calculation')]];
const T = {
  simulator: { area: 'ueben', tab: 'quiz', target: 'quiz', icon: 'exam', c: ['#9b7cf0', '#5b3fc4'], eyebrow: L('Klausur-Simulator', 'Exam simulator'), h: [L('Probeklausur. ', 'Mock exam. '), L('Wie in echt.', 'Like the real thing.')],
    lead: L('Echte Klausur aus deinem Stoff – mit Zeitlimit, Punkten, Note und Musterlösung.', 'A real exam from your material – time limit, points, grade and model answers.'),
    key: 'tutor.examCfg', def: { diff: 'klausur', minutes: 60, count: 12, pass: .5, silent: true, lang: getOutLang(), mix: 'gemischt', aids: 'rechner', exstyle: 'uni', wish: '' }, cta: L('Klausur starten', 'Start exam'), wish: true, chapters: true },
  plan: { area: 'klausuren', tab: 'plan', target: 'plan', icon: 'calendar', c: ['#f39b52', '#d9601c'], eyebrow: L('Klausurplan', 'Exam plan'), h: [L('Tag für Tag ', 'Day by day '), L('bis zur Klausur.', 'to the exam.')],
    lead: L('Max verteilt deinen Stoff auf die Tage bis zur Klausur – mit Wiederholungen und Probeklausur am Ende.', 'Max spreads your material over the days until the exam – with reviews and a mock exam at the end.'),
    key: 'tutor.planPrefs', def: { exam: new Date(Date.now() + 21 * 864e5).toLocaleDateString('sv-SE'), minutes: 60, weekdays: [0, 1, 2, 3, 4], goal: null, lang: getOutLang() }, cta: L('Plan erstellen', 'Create plan') },
  quiz: { area: 'ueben', tab: 'quiz', target: 'quiz', icon: 'quiz', c: ['#9b7cf0', '#5b3fc4'], eyebrow: 'Quiz', h: [L('Klausurfragen ', 'Exam questions '), L('mit Erklärung.', 'with explanations.')],
    lead: L('Max stellt dir Fragen aus deinem Stoff – in sechs Formaten, jede Antwort erklärt.', 'Max quizzes you on your material – six formats, every answer explained.'),
    key: 'tutor.pers.quiz', def: { count: 8, diff: 'mittel', types: ['mc', 'tf', 'match', 'order', 'cloze', 'num'], qmix: 'gemischt', lang: getOutLang(), wish: '' }, cta: L('Quiz starten', 'Start quiz'), wish: true, chapters: true },
  tafel: { area: 'ueben', tab: 'tutor', target: 'tutor', icon: 'board', c: ['#5aa2f7', '#1a5fc4'], eyebrow: L('An der Tafel erklären', 'Explain on the board'), h: [L('Max erklärt’s ', 'Max explains it '), L('an der Tafel.', 'on the board.')],
    lead: L('Max erklärt dir das Thema an der Tafel – Schritt für Schritt, mit Beispiel. Nachfragen jederzeit.', 'Max explains the topic on the board – step by step, with an example. Ask follow-ups any time.'),
    key: 'tutor.spec.tutor', def: { style: 'schritt', diff: 'mittel', lang: getOutLang(), topic: '', wish: '' }, cta: L('Erklärung starten', 'Start explanation'), wish: true },
  zettel: { area: 'ueben', tab: 'zettel', target: 'zettel', icon: 'note', c: ['#f7c948', '#d18e06'], eyebrow: L('Lernzettel', 'Study sheet'), h: [L('Alles Wichtige ', 'Everything important '), L('auf einer Seite.', 'on one page.')],
    lead: L('Definitionen, Formeln, Rechenwege und typische Klausurfallen – kompakt auf einem Zettel, plus Mindmap.', 'Definitions, formulas, workings and typical exam traps – compact on one sheet, plus a mind map.'),
    key: 'tutor.pers.zettel', def: { len: 'kurz', art: 'mix', diff: 'mittel', lang: getOutLang(), wish: '' }, cta: L('Lernzettel erstellen', 'Create study sheet'), wish: true },
  karten: { area: 'ueben', tab: 'karten', target: 'karten', icon: 'cards', c: ['#3fc1c9', '#0e7f8e'], eyebrow: L('Karteikarten', 'Flashcards'), h: [L('Wiederholen, ', 'Review '), L('bis es sitzt.', 'until it sticks.')],
    lead: L('Karteikarten aus deinem Stoff – mit Wiederholung im richtigen Abstand, damit es bis zur Klausur hängen bleibt.', 'Flashcards from your material – with spaced repetition so it sticks until the exam.'),
    key: 'tutor.pers.karten', def: { count: 16, art: 'mix', diff: 'mittel', lang: getOutLang(), wish: '' }, cta: L('Karteikarten erstellen', 'Create flashcards'), wish: true, chapters: true },
  podcast: { area: 'ueben', tab: 'podcast', target: 'podcast', icon: 'headphones', c: ['#f47ba0', '#c8336f'], eyebrow: 'Podcast', h: [L('Marie & Max ', 'Marie & Max '), L('zum Anhören.', 'to listen to.')],
    lead: L('Marie fragt, Max erklärt. Dein Stoff als Folge für Bahn, Gym oder die Schlange beim Bäcker.', 'Marie asks, Max explains. Your material as an episode for the train, the gym or the bakery queue.'),
    key: 'tutor.pers.podcast', def: { len: 'kurz', lang: getOutLang(), tone: 2, voice: 'max', diff: 'mittel', wish: '' }, cta: L('Podcast erstellen', 'Create podcast'), wish: true, chapters: true },
  lernpfad: { area: 'ueben', tab: 'pfad', target: 'pfad', icon: 'path', c: ['#7a8cf7', '#3f4fd6'], eyebrow: L('Lernpfad', 'Study path'), h: [L('Kapitel für Kapitel ', 'Chapter by chapter '), L('zum Ziel.', 'to the goal.')],
    lead: L('Max teilt deinen Stoff in Kapitel mit kurzen Lektionen und Checks auf – du arbeitest dich Schritt für Schritt durch.', 'Max splits your material into chapters with short lessons and checks – you work through step by step.'),
    key: 'tutor.spec.pfad', def: { depth: 'normal', diff: 'mittel', lang: getOutLang() }, cta: L('Lernpfad erstellen', 'Create study path') },
};
export const docPick = (root, sub) => studio(root, sub);
export const learnPick = (root, kind) => studio(root, kind);
// Als Popup (aus dem Tutor-Raum): gleiche Karte, über der Seite – zu per Klick daneben oder Esc
export function openStudio(kind) {
  if (!T[kind] || document.querySelector('.ks-modal')) return;
  const bg = h('div', { class: 'ks-modal', role: 'dialog', 'aria-modal': 'true' });
  const inner = h('div', { class: 'ks-min' }); bg.append(inner);
  // Deutlich zurück – genau dahin, wo man war (Popup schließt sich)
  const here = /^#\/app\/tutor/.test(location.hash) ? L('Tutor', 'Tutor') : /^#\/app\/ueben/.test(location.hash) ? L('Lernen', 'Learn') : L('vorherigen Seite', 'previous page');
  const backB = h('button', { type: 'button', class: 'bk-pill ks-back', style: { '--bk': '#1a5fc4' }, onclick: () => close() }, h('span', { html: ico('left') }), L('Zurück zu ', 'Back to ') + here);
  const close = () => { bg.classList.add('out'); setTimeout(() => bg.remove(), 220); removeEventListener('keydown', onKey); removeEventListener('hashchange', close); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  bg.addEventListener('click', e => { if (e.target === bg || e.target === inner) close(); });
  addEventListener('keydown', onKey); addEventListener('hashchange', close);
  document.body.append(bg);
  studio(inner, kind, { popup: true });
  inner.querySelector('.kt-studio')?.prepend(backB);
  requestAnimationFrame(() => bg.classList.add('in'));
}
function studio(root, kind, { popup = false } = {}) {
  const K = T[kind]; if (!K) { if (!popup) location.replace('#/app/ueben'); return; }
  const wrap = h('div', { class: 'view-in kt kt-sub kt-studio', style: { '--c1': K.c[0], '--c2': K.c[1] } }); root.appendChild(wrap);
  const st = Object.assign({}, K.def, ls.get(K.key, {}) || {}); st.focus = -1; st.topic = ''; st.wish = st.wish || '';
  st.lang = getUserOutLang() || (LANGS.some(x => x[0] === st.lang) ? st.lang : getOutLang()); st.langPicked = false;
  // Stoff: beliebig viele Quellen – Skripte, Dateien, Themen. Mehrere → Max baut daraus ein Kombi-Skript
  const src = [];   // { k: 'doc'|'file'|'topic', d?, f?, t? }
  try { const t0 = sessionStorage.getItem('tutor.studioTopic'); if (t0) { sessionStorage.removeItem('tutor.studioTopic'); src.push({ k: 'topic', t: t0 }); } } catch (e) {}
  let doc = null;   // genau ein Skript und sonst nichts → direkt damit
  const MAXSRC = 6;
  const docs = S.list.filter(d => !d.sample); const list = (docs.length ? docs : S.list).slice(0, 40);
  // ---- Bausteine ----
  const seg = (opts, k, multi) => { const w = h('div', { class: 'ks-seg' + (multi ? ' ks-multi' : '') + (SC[k] ? ' ks-col' : ''), style: SC[k] ? { '--s1': SC[k][0], '--s2': SC[k][1] } : null }); const on = v => multi ? st[k].includes(v) : String(st[k]) === String(v);
    const paint = () => w.querySelectorAll('button').forEach(b => b.classList.toggle('on', on(JSON.parse(b.dataset.v))));
    opts.forEach(([v, t]) => w.append(h('button', { type: 'button', 'data-v': JSON.stringify(v), onclick: () => { if (multi) st[k] = st[k].includes(v) ? (st[k].length > 1 ? st[k].filter(x => x !== v) : st[k]) : [...st[k], v].sort(); else st[k] = v; if (k === 'lang') st.langPicked = true; paint(); check(); } }, t)));
    paint(); return w; };
  const row = (label, el, cls) => h('div', { class: 'ks-row' + (cls ? ' ' + cls : ''), style: el && el.style && el.style.getPropertyValue('--s1') ? { '--rs1': el.style.getPropertyValue('--s1'), '--rs2': el.style.getPropertyValue('--s2') } : null }, h('label', { class: 'ks-l' }, label), el);
  // ---- Stoff: Drag & Drop, eigene Skripte, Themen – kombinierbar ----
  const fin = h('input', { type: 'file', class: 'sr', multiple: true, accept: '.pdf,.pptx,.docx,.txt,.md,image/*' });
  const dz = h('button', { type: 'button', class: 'ks-drop', onclick: () => fin.click() }, h('span', { class: 'ks-di', html: ico('upload') }), h('span', { class: 'ks-dt' }, h('b', {}, L('Dateien hier reinziehen', 'Drop files here')), h('small', {}, L('oder klicken – PDF, PowerPoint, Word, Text, Foto · mehrere möglich', 'or click – PDF, PowerPoint, Word, text, photo · several allowed'))));
  const full = () => { if (src.length < MAXSRC) return false; note(L(`Maximal ${MAXSRC} Quellen auf einmal.`, `At most ${MAXSRC} sources at once.`)); return true; };
  const noteEl = h('small', { class: 'ks-note', hidden: true });
  const note = t => { noteEl.textContent = t; noteEl.hidden = !t; clearTimeout(note.t); if (t) note.t = setTimeout(() => { noteEl.hidden = true; }, 4000); };
  const addFiles = fs => { for (const f of [...(fs || [])]) { if (full()) break; if (!src.some(x => x.k === 'file' && x.f.name === f.name && x.f.size === f.size)) src.push({ k: 'file', f }); } sync(); };
  fin.addEventListener('change', () => { addFiles(fin.files); fin.value = ''; });
  { let n = 0; dz.addEventListener('dragenter', e => { e.preventDefault(); n++; dz.classList.add('over'); }); dz.addEventListener('dragover', e => e.preventDefault()); dz.addEventListener('dragleave', () => { if (--n <= 0) { n = 0; dz.classList.remove('over'); } }); dz.addEventListener('drop', e => { e.preventDefault(); e.stopPropagation(); n = 0; dz.classList.remove('over'); addFiles(e.dataTransfer.files); }); }
  const docBox = h('div', { class: 'ks-docs' });
  list.forEach(d => docBox.append(h('button', { type: 'button', class: 'ks-doc', 'data-id': d.id, onclick: () => { const i = src.findIndex(x => x.k === 'doc' && x.d.id === d.id); if (i >= 0) src.splice(i, 1); else if (!full()) src.push({ k: 'doc', d }); sync(); } },
    h('span', { class: 'ks-dic', html: ico(d.kind === 'video' ? 'captions' : 'file') }), h('span', { class: 'ks-dn' }, d.name || L('Skript', 'Slides'), h('small', {}, (d.pages || []).length ? (d.pages.length === 1 ? L('1 Seite', '1 page') : L(`${d.pages.length} Seiten`, `${d.pages.length} pages`)) : '')), h('span', { class: 'ks-ok', html: ico('check') }))));
  const topic = h('input', { class: 'ks-in', type: 'text', maxlength: 120, placeholder: L('Thema hinzufügen – z. B. Kapitalwertmethode', 'Add a topic – e.g. net present value'), onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); addTopic(); } } });
  const addTopic = () => { const t = topic.value.trim(); if (!t || full()) return; if (!src.some(x => x.k === 'topic' && x.t.toLowerCase() === t.toLowerCase())) src.push({ k: 'topic', t }); topic.value = ''; sync(); };
  const topicRow = h('div', { class: 'ks-trow' }, topic, h('button', { type: 'button', class: 'ks-add', onclick: addTopic }, h('span', { html: ico('plus') }), L('Hinzufügen', 'Add')));
  const picked = h('div', { class: 'ks-picked' });
  const srcName = x => x.k === 'doc' ? (x.d.name || L('Skript', 'Slides')) : x.k === 'file' ? x.f.name : x.t;
  const srcSub = x => x.k === 'doc' ? L('Skript', 'Slides') + ((x.d.pages || []).length ? ' · ' + x.d.pages.length + (x.d.pages.length === 1 ? L(' Seite', ' page') : L(' Seiten', ' pages')) : '') : x.k === 'file' ? L('Datei · wird beim Start gelesen', 'File · read on start') : L('Thema · Max schreibt ein Kurzskript', 'Topic · Max writes a short script');
  function sync() {
    docBox.querySelectorAll('.ks-doc').forEach(b => b.classList.toggle('on', src.some(x => x.k === 'doc' && x.d.id === b.dataset.id)));
    picked.replaceChildren(...(src.length ? [h('div', { class: 'ks-ph' }, h('b', {}, src.length === 1 ? L('Ausgewählt', 'Selected') : L(`${src.length} Quellen – Max kombiniert sie`, `${src.length} sources – Max combines them`)), src.length > 1 ? h('small', {}, L('zu einem Kombi-Skript', 'into one combined script')) : null),
      ...src.map((x, i) => h('div', { class: 'ks-pi ks-p-' + x.k }, h('span', { class: 'ks-pic', html: ico(x.k === 'doc' ? 'file' : x.k === 'file' ? 'upload' : 'spark') }), h('span', { class: 'ks-pt' }, h('b', {}, srcName(x)), h('small', {}, srcSub(x))),
        h('button', { type: 'button', class: 'ks-prm', 'aria-label': L('Entfernen', 'Remove'), title: L('Entfernen', 'Remove'), onclick: () => { src.splice(i, 1); sync(); } }, L('Entfernen', 'Remove'))))] : [h('div', { class: 'ks-pempty' }, L('Noch nichts ausgewählt – zieh Dateien rein, tipp Skripte an oder füg ein Thema hinzu. Du kannst alles kombinieren.', 'Nothing selected yet – drop files, tap slides or add a topic. You can combine everything.'))]));
    doc = src.length === 1 && src[0].k === 'doc' ? src[0].d : null;
    if (doc && !st.langPicked && LANGS.some(x => x[0] === docOut(doc)) && langSeg) { st.lang = docOut(doc); const n2 = seg(LANGS, 'lang'); langSeg.replaceWith(n2); langSeg = n2; }
    if (typeof drawScope === 'function') drawScope();
    check();
  }
  // ---- Einstellungen ----
  let langSeg = seg(LANGS, 'lang');
  const scopeSel = h('select', { class: 'ks-in', onchange: () => { st.focus = +scopeSel.value; } });
  const scopeRow = row(L('Umfang', 'Scope'), scopeSel); scopeRow.hidden = true;
  function drawScope() { const chs = (K.chapters && doc && doc.path && doc.path.chapters) || []; st.focus = -1; scopeRow.hidden = !chs.length; scopeSel.replaceChildren(h('option', { value: -1 }, L('Ganzes Skript', 'Whole script')), ...chs.map((c, i) => h('option', { value: i }, `${i + 1}. ${c.title || L('Kapitel', 'Chapter')}`))); }
  const wishIn = h('textarea', { class: 'ks-in ks-wish', rows: 2, maxlength: 300, placeholder: L('Extra-Wunsch an Max (optional) – z. B. „mehr Rechenbeispiele“, „Fokus auf Kapitel 3“', 'Extra request for Max (optional) – e.g. “more worked examples”'), oninput: () => { st.wish = wishIn.value; } });
  wishIn.value = st.wish || '';
  const date = h('input', { type: 'date', class: 'ks-in', value: st.exam, min: new Date(Date.now() + 864e5).toLocaleDateString('sv-SE'), oninput: () => { st.exam = date.value; check(); } });
  const silent = h('input', { type: 'checkbox', checked: st.silent || null, onchange: () => { st.silent = silent.checked; } });
  const own = {
    quiz: () => [row(L('Schwierigkeit', 'Difficulty'), seg(DIFF, 'diff')), row(L('Fragen', 'Questions'), seg([[5, '5'], [8, '8'], [12, '12'], [16, '16'], [20, '20']], 'count')),
      row(L('Fragetypen', 'Question types'), seg(QT, 'types', true)), row(L('Art der Fragen', 'Question style'), seg([['gemischt', L('Gemischt', 'Mixed')], ['anwendung', L('Anwendung', 'Applied')], ['definition', L('Begriffe', 'Terms')], ['rechnen', L('Rechnen', 'Calculation')]], 'qmix'))],
    simulator: () => [row(L('Schwierigkeit', 'Difficulty'), seg(DIFF, 'diff')),
      row(L('Aufgabenart', 'Task type'), seg([['gemischt', L('Gemischt', 'Mixed')], ['rechnen', L('Rechenaufgaben', 'Calculations')], ['theorie', L('Theorie', 'Theory')], ['mc', 'Multiple Choice'], ['fall', L('Fallstudie', 'Case study')]], 'mix')),
      row(L('Prüfungsstil', 'Exam style'), seg([['uni', L('Uni', 'University')], ['fh', L('FH / Hochschule', 'Applied sciences')], ['ihk', 'IHK']], 'exstyle')),
      row(L('Hilfsmittel', 'Aids'), seg([['keine', L('Keine', 'None')], ['rechner', L('Taschenrechner', 'Calculator')], ['formel', L('+ Formelsammlung', '+ Formula sheet')]], 'aids')), row(L('Dauer', 'Duration'), seg([[30, '30'], [45, '45'], [60, '60'], [90, '90'], [120, '120 Min.']], 'minutes')), row(L('Aufgaben', 'Tasks'), seg([[8, '8'], [12, '12'], [14, '14']], 'count')), row(L('Bestanden ab', 'Pass mark'), seg([[.4, '40 %'], [.5, '50 %'], [.6, '60 %']], 'pass')),
      row('', h('label', { class: 'ks-chk' }, silent, h('span', {}, L('Klausurbedingungen: keine Hilfe, Auswertung erst am Ende', 'Exam conditions: no help, results at the end'))))],
    plan: () => [row(L('Klausurdatum', 'Exam date'), date), row(L('Pro Tag', 'Per day'), seg([[30, '30 Min.'], [60, '1 Std.'], [90, '1,5 Std.'], [120, '2 Std.'], [180, '3 Std.']], 'minutes')), row(L('Lerntage', 'Study days'), seg([[0, 'Mo'], [1, 'Di'], [2, 'Mi'], [3, 'Do'], [4, 'Fr'], [5, 'Sa'], [6, 'So']], 'weekdays', true)), row(L('Zielnote', 'Target grade'), seg([[null, L('Egal', 'Any')], [.95, '1,0'], [.85, '1,7'], [.75, '2,3'], [.65, '3,0'], [.5, L('Bestehen', 'Pass')]], 'goal'))],
    tafel: () => [row(L('Schwierigkeit', 'Difficulty'), seg(DIFF, 'diff')), row(L('Wie', 'How'), seg([['schritt', L('Schritt für Schritt', 'Step by step')], ['kurz', L('Kurzer Überblick', 'Quick overview')], ['rechnen', L('Mit Rechenaufgabe', 'With a worked task')]], 'style'))],
    zettel: () => [row(L('Schwierigkeit', 'Difficulty'), seg(DIFF, 'diff')), row(L('Länge', 'Length'), seg([['kurz', L('Kurz · 1 Seite', 'Short · 1 page')], ['lang', L('Ausführlich', 'Detailed')]], 'len')), row(L('Schwerpunkt', 'Focus'), seg([['mix', L('Ausgewogen', 'Balanced')], ['begriffe', L('Begriffe', 'Terms')], ['formeln', L('Formeln', 'Formulas')], ['klausur', L('Klausurfokus', 'Exam focus')]], 'art'))],
    karten: () => [row(L('Schwierigkeit', 'Difficulty'), seg(DIFF, 'diff')), row(L('Anzahl', 'Number'), seg([[10, '10'], [16, '16'], [24, '24'], [32, '32']], 'count')), row(L('Schwerpunkt', 'Focus'), seg([['mix', L('Gemischt', 'Mixed')], ['begriffe', L('Begriffe', 'Terms')], ['formeln', L('Formeln', 'Formulas')], ['klausur', L('Klausurfragen', 'Exam questions')]], 'art'))],
    podcast: () => [row(L('Schwierigkeit', 'Difficulty'), seg(DIFF, 'diff')), row(L('Länge', 'Length'), seg([['kurz', L('~5 Min.', '~5 min')], ['lang', L('~10 Min.', '~10 min')]], 'len')), row(L('Ton', 'Tone'), seg([[1, L('Sachlich', 'Factual')], [2, L('Locker', 'Relaxed')], [3, L('Max dreht auf', 'Max goes wild')]], 'tone')), row(L('Max’ Stimme', 'Max’s voice'), seg([['max', L('Beim Aperol', 'Over Aperol')], ['feiern', L('Nach dem Feiern', 'After the party')]], 'voice'))],
    lernpfad: () => [row(L('Schwierigkeit', 'Difficulty'), seg(DIFF, 'diff')), row(L('Tiefe', 'Depth'), seg([['kompakt', L('Kompakt', 'Compact')], ['normal', L('Normal', 'Normal')], ['gruendlich', L('Gründlich', 'Thorough')]], 'depth'))],
  }[kind]();
  const go = h('button', { class: 'ks-go', type: 'button', disabled: true, onclick: () => start() }, h('span', { html: ico(K.icon) }), K.cta);
  const hint = h('small', { class: 'ks-hint' });
  function check() {
    const has = src.length > 0;
    const ok = has && (kind !== 'plan' || (st.exam && st.weekdays.length));
    go.disabled = !ok;
    hint.textContent = !has ? L('Wähl Stoff aus – einzeln oder kombiniert.', 'Choose material – single or combined.') : src.length === 1 ? L('Mit „', 'With “') + srcName(src[0]) + L('“', '”') : L(`Kombiniert aus ${src.length} Quellen`, `Combined from ${src.length} sources`);
  }
  const saveSt = () => { const keep = Object.assign({}, st); delete keep.focus; delete keep.topic; delete keep.langPicked; ls.set(K.key, keep); if (kind === 'podcast') ls.set('tutor.podVoice', st.voice); };
  async function start() {
    saveSt();
    try { sessionStorage.setItem('tutor.backTo', popup && /^#\/app\/tutor/.test(location.hash) ? 'tutor' : K.area === 'klausuren' && !location.hash.startsWith('#/app/ueben') ? 'klausuren' : 'ueben'); } catch (e) {}
    const C = await import('../create.js');
    const o = Object.assign({}, st);
    const prime = id => {
      if (kind === 'simulator') ls.set('tutor.examGo', Date.now());
      else if (kind === 'plan') { try { sessionStorage.setItem('tutor.planPre', JSON.stringify({ at: Date.now(), o: { exam: st.exam, weekdays: st.weekdays, minutes: st.minutes, goal: st.goal } })); } catch (e) {} }
      else if (kind === 'tafel') { const pr = C.specPrompt(o, (doc && doc.name) || st.topic || ''); ls.set('tutor.pendingAsk', { t: pr.t + C.wishHint(o, true), show: pr.show }); }
      else if (kind !== 'lernpfad') C.setCreate(K.tab, id, o);
    };
    const runDoc = d => {
      if (st.lang && st.langPicked) { setDocOut(d, st.lang); save(d); } else if (st.lang && d.outLang !== st.lang) { d.outLang = st.lang; save(d); }
      if (kind === 'lernpfad') C.applySpec('pfad', d, { depth: st.depth });
      prime(d.id);
      location.hash = kind === 'simulator' ? `#/app/${d.id}/quiz/exam` : kind === 'plan' ? `#/app/${d.id}/plan` : kind === 'tafel' ? `#/app/${d.id}/tutor` : `#/app/${d.id}/${K.tab}/auto`;
    };
    if (doc) return runDoc(doc);
    const A = await import('../app.js');
    if (src.length === 1) { prime('*'); ls.set('tutor.target', K.target); if (src[0].k === 'file') A.startUpload([src[0].f]); else A.startTopic(src[0].t); return; }
    // Mehrere Quellen: jede lesen, dann ein Kombi-Skript bauen – mit klaren Quellen-Markierungen, damit Max alles abdeckt
    const box = h('div', { class: 'ks-busy' }), steps = src.map(x => h('li', {}, h('span', { class: 'ks-bi' }), srcName(x)));
    box.append(h('b', {}, L('Max kombiniert deinen Stoff …', 'Max is combining your material …')), h('ol', {}, ...steps), h('small', { class: 'ks-berr' }));
    go.disabled = true; card.classList.add('busy'); card.append(box);
    const fail = msg => { box.querySelector('.ks-berr').textContent = msg; card.classList.remove('busy'); setTimeout(() => { box.remove(); check(); }, 4200); };
    try {
      const [{ readFile }, St, api] = await Promise.all([import('../ingest.js'), import('../state.js'), import('../api.js')]);
      const parts = [];
      for (let i = 0; i < src.length; i++) {
        const x = src[i]; steps[i].classList.add('run');
        let name = srcName(x), pages;
        if (x.k === 'doc') pages = x.d.pages || [];
        else if (x.k === 'file') {
          if (/^image\//.test(x.f.type || '') || /\.(png|jpe?g|webp|heic|heif|gif)$/i.test(x.f.name)) throw new Error(L(`„${x.f.name}“ ist ein Foto – Fotos gehen einzeln, nicht im Kombi-Skript.`, `“${x.f.name}” is a photo – photos work on their own, not in a combined script.`));
          const r = await readFile(x.f); pages = r.pages; name = r.name;
          await St.createDoc({ name: r.name, pages: r.pages, chars: r.chars });   // landet auch einzeln in der Bibliothek
        } else {
          const r = await api.ask('topic', { opts: { topic: x.t, spice: 2 } });
          pages = (r.data?.pages || []).map(String).filter(p => p.trim().length > 20);
          if (pages.length < 1) throw new Error(L(`Zu „${x.t}“ kam kein Text zurück.`, `No text came back for “${x.t}”.`));
          await St.createDoc({ name: String(r.data.title || x.t).slice(0, 80), pages, chars: pages.join('').length, generated: true, topic: x.t });
        }
        if (!pages.length) throw new Error(L(`„${name}“ ist leer.`, `“${name}” is empty.`));
        parts.push({ name, pages });
        steps[i].classList.remove('run'); steps[i].classList.add('ok');
      }
      const pages = parts.flatMap(pp => pp.pages.map((t, j) => `【${L('Quelle', 'Source')}: ${pp.name} · ${L('S.', 'p.')} ${j + 1}】\n${t}`));
      const nm = L('Kombi: ', 'Combined: ') + parts.map(pp => pp.name).join(' + ');
      const d = await St.createDoc({ name: nm.length > 90 ? nm.slice(0, 88) + '…' : nm, pages, chars: pages.join('').length, extra: { combo: parts.map(pp => pp.name) } });
      runDoc(d);
    } catch (e) { steps.forEach(li => li.classList.remove('run')); fail(e.message || L('Das hat nicht geklappt.', 'That didn’t work.')); }
  }
  const inLearn = location.hash.startsWith('#/app/ueben');
  const back = K.area === 'klausuren' && !inLearn ? h('a', { class: 'kt-back kt-backk', href: '#/app/klausuren' }, h('span', { html: ico('left') }), L('Zurück zu Meine Klausuren', 'Back to My exams')) : h('a', { class: 'kt-back kt-backl', href: '#/app/ueben' }, h('span', { html: ico('left') }), L('Zurück zu Lernen', 'Back to Learn'));
  const wishRow = K.wish ? row(L('Extra-Wunsch', 'Extra request'), wishIn, 'ks-full') : null;
  const card = h('section', { class: 'ks-card' });
  if (popup) { wrap.classList.add('ks-pop'); wrap.append(card); } else wrap.append(back, card);
  card.append(
      h('header', { class: 'ks-head' }, h('span', { class: 'ks-ic', html: ico(K.icon) }), h('div', {}, h('div', { class: 'eyebrow' }, K.eyebrow), h('h1', {}, K.h[0], h('span', {}, K.h[1])), h('p', {}, K.lead))),
      h('div', { class: 'ks-cols' },
        h('div', { class: 'ks-col' }, h('h2', { class: 'ks-h' }, L('Dein Stoff', 'Your material')), picked, dz, fin, list.length ? h('div', { class: 'ks-or' }, L('Deine Skripte – mehrere antippen zum Kombinieren', 'Your slides – tap several to combine')) : null, list.length ? docBox : null, h('div', { class: 'ks-or' }, L('Thema', 'Topic')), topicRow, noteEl),
        h('div', { class: 'ks-col' }, h('h2', { class: 'ks-h' }, L('Einstellungen', 'Settings')), h('div', { class: 'ks-rows' }, row(L('Sprache', 'Language'), langSeg), scopeRow, ...own, wishRow))),
      h('footer', { class: 'ks-foot' }, hint, go));
  sync();
}
