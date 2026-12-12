// Üben: alle Trainer an einem Ort – Max führt Station für Station durch die BWL (wie beim Excel-Trainer),
// dazu Excel-Trainer, alle Themen einzeln und Prüfen & Wettkampf.
import { h, ico, ls } from '../util.js';
import { L } from '../i18n.js';
import { libSwitch } from '../msswitch.js';
import { S, onChange } from '../state.js';
import { face } from '../face.js';

// Reihenfolge des geführten Wegs: von den Grundlagen des Rechnungswesens bis zur VWL
const PATH = ['buchung', 'tkonten', 'bilanz', 'abschreibung', 'kennzahlen', 'kalkulation', 'breakeven', 'kapitalwert', 'finanzierung', 'lager', 'produktion', 'marketing', 'markt', 'makro'];
const GOAL = 5;   // so viele richtige Aufgaben pro Station
const KEY = 'tutor.ueben.path';
const stats = () => { try { return JSON.parse(localStorage.getItem('tutor.trainer.v1') || '{}') || {}; } catch (e) { return {}; } };
const solved = id => (stats()[id] || {}).correct | 0;
const state = () => { const s = ls.get(KEY, null); return s && typeof s.i === 'number' ? s : { i: 0, base: solved(PATH[0]), done: [] }; };
const setState = s => ls.set(KEY, s);
// Test (nur Bens Konto): jede Trainer-Karte bekommt ihre eigene Icon-Farbe nach Fachgebiet
const TONE = { buchung: 'blue', tkonten: 'blue', bilanz: 'blue', abschreibung: 'blue', kennzahlen: 'cyan', lager: 'cyan', kalkulation: 'orange', breakeven: 'orange', kapitalwert: 'yellow', finanzierung: 'yellow', produktion: 'pink', marketing: 'red', markt: 'purple', makro: 'indigo' };
const fromHere = () => { try { sessionStorage.setItem('tutor.backTo', 'ueben'); } catch (e) {} };

async function trainers() { const m = await import('../trainer.js'); return m.TRAINERS; }

export async function render(root, { sub = '' } = {}) {
  if (sub === 'pfad') return guided(root);
  if (['tafel', 'zettel', 'karten', 'podcast', 'lernpfad', 'quiz', 'simulator'].includes(sub)) { const m = await import('./tools.js'); return m.learnPick(root, sub); }
  const wrap = h('div', { class: 'view-in ub' }); root.appendChild(wrap);
  { const sw = libSwitch('lernen'); if (sw) root.insertBefore(sw, wrap); }
  // Ben 12.12.: keine Überschrift mehr auf dem Hintergrund – sie steht in der Studio-Karte (lernStudio)
  const T = await trainers(); if (!wrap.isConnected) return;
  const BEN = !!document.documentElement.dataset.nv;
  if (BEN) wrap.classList.add('nvp-ub');
  const byId = id => T.find(t => t.id === id);
  const st = state(), cur = byId(PATH[Math.min(st.i, PATH.length - 1)]);
  const all = stats(), total = Object.values(all).reduce((a, s) => a + (s.correct | 0), 0);
  const doneN = Math.min(st.i, PATH.length);
  const fEl = h('span', { class: 'ub-face' });
  const finished = st.i >= PATH.length;
  let xl = { n: 0, of: 0 };
  try { const x = ls.get('tutor.xltrain', null); const m = await import('../xl/lessons.js'); xl = { n: Object.keys((x && x.done) || {}).length, of: m.LESSONS.length }; } catch (e) {}
  if (!wrap.isConnected) return;

  const svg = d => `<svg viewBox="0 0 24 24" class="ico" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  // Trainer-Karten im Stil des Trainer-Bereichs: Symbol, Fach, Titel, Beschreibung, Stand
  const tcard = (x, i) => { const s = all[x.id] || {}, k = PATH.indexOf(x.id);
    return h('a', Object.assign({ class: 'tr-card ub-tc', href: '#/app/trainer/' + x.id, onclick: fromHere, style: `animation-delay:${i * 25}ms` }, BEN ? { 'data-tone': TONE[x.id] || 'blue' } : {}),
      h('div', { class: 'tr-ico', html: svg(x.icon || '') }), h('div', { class: 'eyebrow' }, x.area), h('h3', null, x.title), h('p', null, x.desc),
      h('span', { class: 'ub-ltgo', html: ico('right') }), h('div', { class: 'tr-card-f' }, s.attempts ? [h('span', null, L(`${s.correct | 0} gelöst`, `${s.correct | 0} solved`)), h('span', null, L(`Serie ${s.streak | 0}`, `Streak ${s.streak | 0}`))] : h('span', null, L('Noch nicht geübt', 'Not practised yet')), k >= 0 && k < doneN ? h('span', { class: 'ub-ok' }, '✓') : null)); };
  // Prüfen & Wettkampf: rechte Spalte
  const pcard = (ic, t, sub2, go, tone) => h(typeof go === 'string' ? 'a' : 'button', Object.assign({ class: 'ub-pc' + (tone ? ' ' + tone : ''), 'data-lt': ic }, typeof go === 'string' ? { href: go, onclick: fromHere } : { type: 'button', onclick: go }),
    h('span', { class: 'ub-pci', html: ico(ic) }), h('span', { class: 'ub-pct' }, h('b', {}, t), h('small', {}, sub2)), h('span', { class: 'ub-pcg', html: ico('right') }));

  const { XL_ICON: XL } = await import('./excel.js');
  // Prüfungssimulation: Klausur-Simulator und Quiz – wie in der echten Prüfung
  const big = (ic, t, sub, go, hot, key) => h('button', { class: 'ub-sim' + (hot ? ' hot' : ''), 'data-lt': key, type: 'button', onclick: () => { fromHere(); go(); } }, h('span', { class: 'ub-pci', html: ic }), h('span', { class: 'ub-pct' }, h('b', {}, t), h('small', {}, sub)), h('span', { class: 'ub-pcg', html: ico('right') }));
  const quizGo = () => { let id = null; try { const f = JSON.parse(localStorage.getItem('tutor.room.focus') || '[]'); id = f[0]; } catch (e) {} import('../state.js').then(st => { const d = id && st.S.list.find(x => x.id === id); if (d) location.hash = `#/app/${d.id}/quiz`; else import('../app.js').then(m => m.tryFeature('quiz')); }); };
  const sim = h('div', { class: 'ub-simrow' },
    big(ico('exam'), L('Klausur-Simulator', 'Exam simulator'), L('Mit Zeit, Punkten und Notenschlüssel – wie in echt', 'With time, points and grading – like the real thing'), () => { location.hash = '#/app/ueben/simulator'; }, true, 'exam'),
    big(ico('quiz'), 'Quiz', L('Klausurfragen mit Erklärung zu jeder Antwort', 'Exam questions with every answer explained'), () => { location.hash = '#/app/ueben/quiz'; }, false, 'quiz'));
  // Excel-Trainer als eigene Trainer-Karte
  const xlCard = h('a', { class: 'tr-card ub-tc ub-xlc', href: '#/app/excel/trainer', onclick: fromHere },
    h('div', { class: 'tr-ico', html: XL }), h('div', { class: 'eyebrow' }, 'Excel'), h('h3', null, L('Excel-Trainer', 'Excel trainer')), h('p', null, L('Echter Excel-Nachbau, echte Tastenkürzel, echte BWL-Aufgaben – Max führt dich Schritt für Schritt.', 'A real Excel replica, real shortcuts, real business tasks – Max guides you step by step.')),
    h('span', { class: 'ub-ltgo', html: ico('right') }), h('div', { class: 'tr-card-f' }, h('span', null, xl.of ? L(`${xl.n} von ${xl.of} Lektionen`, `${xl.n} of ${xl.of} lessons`) : L('Noch nicht geübt', 'Not practised yet'))));
  // Trainer: bei Ben als eigener, voll breiter Bereich unter Lernweg und Seitenspalte (drei Spalten statt zwei)
  const trSec = [h('div', { class: 'ln-gh ub-h ub-h2' + (BEN ? ' nvp-trh' : '') }, h('h2', {}, 'Trainer'), h('span', { class: 'eyebrow' }, L(`${T.length + 1} Themen`, `${T.length + 1} topics`))),
    h('div', { class: 'tr-grid ub-tgrid' }, PATH.map(byId).filter(Boolean).concat(T.filter(x => !PATH.includes(x.id))).map(tcard), xlCard)];
  const left = h('div', { class: 'ub-left' },
    h('header', { class: 'ub-hero' },
      h('div', { class: 'ub-greet' }, fEl, h('div', { class: 'uv-bub' },
        BEN ? h('div', { class: 'nvp-ubtag' }, h('span', { class: 'nvp-ubtagi', html: ico('path') }), finished ? L('Geführter Lernweg · geschafft', 'Guided path · done') : L(`Geführter Lernweg · Station ${doneN + 1} von ${PATH.length}`, `Guided path · station ${doneN + 1} of ${PATH.length}`)) : null,
        h('b', {}, finished ? L('Alle Stationen geschafft. Respekt – jetzt kommt die Klausur.', 'All stations done. Respect – bring on the exam.') : doneN ? L(`Weiter geht’s: Station ${doneN + 1} von ${PATH.length} – ${cur.title}.`, `Let’s go on: station ${doneN + 1} of ${PATH.length} – ${cur.title}.`) : L('Ich führ dich durch die BWL – Station für Station, bis es sitzt.', 'I’ll guide you through business – station by station, until it sticks.')),
        h('small', {}, total ? L(`${total} Aufgaben gelöst · ${GOAL} richtige pro Station`, `${total} tasks solved · ${GOAL} correct per station`) : L(`${PATH.length} Stationen · je ${GOAL} richtige Aufgaben · sofort korrigiert`, `${PATH.length} stations · ${GOAL} correct tasks each · instant feedback`)))),
      h('div', { class: 'ub-path' }, PATH.map((id, k) => h('span', { class: 'ub-dot' + (k < doneN ? ' ok' : k === doneN ? ' cur' : ''), title: byId(id)?.title || id }))),
      h('div', { class: 'ub-cta' },
        h('a', { class: 'btn primary lg', href: '#/app/ueben/pfad', onclick: fromHere }, h('span', { html: ico('play') }), finished ? L('Nochmal von vorn', 'Start over') : doneN ? L(`Weiter: ${cur.title}`, `Continue: ${cur.title}`) : L('Geführt starten', 'Start guided')),
        h('a', { class: 'btn lg', href: '#/app/excel/trainer', onclick: fromHere }, h('span', { class: 'ub-xl', html: XL }), L('Excel-Trainer', 'Excel trainer'), xl.of ? h('small', { class: 'ub-xln' }, `${xl.n}/${xl.of}`) : null))),
    h('div', { class: 'ln-gh ub-h ub-hs' }, h('h2', {}, L('Aus deinem Stoff lernen', 'Learn from your material')), h('span', { class: 'eyebrow' }, L('Max baut es dir in Sekunden', 'Max builds it in seconds'))),
    h('div', { class: 'ub-lt' }, [
      ['board', L('An der Tafel erklären', 'Explain on the board'), L('Schritt für Schritt', 'Step by step')],
      ['note', L('Lernzettel', 'Study sheet'), L('Alles auf einer Seite', 'All on one page')],
      ['quiz', 'Quiz', L('Klausurfragen mit Erklärung', 'Exam questions, explained')],
      ['cards', L('Karteikarten', 'Flashcards'), L('Bis es sitzt', 'Until it sticks')],
      ['headphones', 'Podcast', L('Marie & Max', 'Marie & Max')],
      ['path', L('Lernpfad', 'Study path'), L('Kapitel für Kapitel', 'Chapter by chapter')],
    ].map(([ic, t, sub]) => h('button', { class: 'ub-ltc', type: 'button', 'data-lt': ic, onclick: () => { if (ic === 'pen') { location.hash = '#/app/mitschrift'; return; } location.hash = '#/app/ueben/' + ({ board: 'tafel', note: 'zettel', quiz: 'quiz', cards: 'karten', headphones: 'podcast', path: 'lernpfad' })[ic]; } }, h('span', { class: 'ub-lti', html: ico(ic) }), h('b', {}, t), h('small', {}, sub), h('span', { class: 'ub-ltgo', html: ico('right') })))),
    h('div', { class: 'ln-gh ub-h' }, h('h2', {}, L('Prüfungssimulation', 'Exam simulation')), h('span', { class: 'eyebrow' }, L('Wie in der echten Klausur', 'Like the real exam'))),
    sim,
    ...(BEN ? [] : trSec));
  // Prüfen: irgendwas aus der BWL hochladen (Foto, Screenshot, PDF deiner Lösung) – Max korrigiert
  const upIn = h('input', { type: 'file', class: 'sr', accept: 'image/*,application/pdf,.pdf,.doc,.docx,.ppt,.pptx,.txt', multiple: true });
  const check = fs => { fs = [...(fs || [])]; if (!fs.length) return; fromHere(); ls.set('tutor.target', 'check'); import('../app.js').then(m => m.startUpload(fs)); };
  upIn.addEventListener('change', () => { check(upIn.files); upIn.value = ''; });
  const upCard = h('button', { class: 'ub-up', 'data-lt': 'upload', type: 'button', onclick: () => upIn.click() },
    h('span', { class: 'ub-pci', html: ico('upload') }), h('span', { class: 'ub-pct' }, h('b', {}, L('Lösung prüfen lassen', 'Get your answer checked')), h('small', {}, L('Foto, Screenshot oder PDF – egal welches BWL-Thema. Max korrigiert Schritt für Schritt.', 'Photo, screenshot or PDF – any business topic. Max corrects it step by step.'))), upIn);
  { let n = 0; upCard.addEventListener('dragenter', e => { if (!e.dataTransfer?.types?.includes('Files')) return; e.preventDefault(); n++; upCard.classList.add('over'); }); upCard.addEventListener('dragover', e => e.preventDefault()); upCard.addEventListener('dragleave', () => { if (--n <= 0) { n = 0; upCard.classList.remove('over'); } }); upCard.addEventListener('drop', e => { e.preventDefault(); n = 0; upCard.classList.remove('over'); check(e.dataTransfer?.files); }); }
  const wk = [h('div', { class: 'ln-gh ub-h ub-h2' + (BEN ? ' nvp-wkh' : '') }, h('h2', {}, L('Wettkampf', 'Compete'))),
    pcard('spark', L('BWL-Duell', 'Business duel'), L('1 gegen 1 – wer weiß mehr?', '1 vs 1 – who knows more?'), '#/app/duell', 'hot'),
    pcard('trophy', L('Wochen-Challenge', 'Weekly challenge'), L('Jede Woche neu – mit Rangliste', 'New every week – with a leaderboard'), '#/app/challenge')];
  const right = h('aside', { class: 'ub-right' },
    h('div', { class: 'ln-gh ub-h' }, h('h2', {}, L('Prüfen', 'Check'))),
    upCard,
    pcard('camera', L('Buchungssätze fotografieren', 'Photograph booking entries'), L('Auf Papier lösen, Foto machen – Max prüft', 'Solve on paper, snap it – Max checks'), '#/app/trainer/buchung'),
    pcard('calc', L('Rechner', 'Calculators'), L('Exakt gerechnet, mit Rechenweg', 'Exact, with the workings'), '#/app/rechner'),
    pcard('book', L('BWL-Lexikon', 'Glossary'), L('Über 1.000 Fachbegriffe, klausurtauglich erklärt', 'Over 1,000 terms, exam-ready'), '#/app/tools/lexikon'),
    ...(BEN ? [] : wk));
  // Test Ben: Wettkampf links unter der Prüfungssimulation (zwei Karten nebeneinander) – beide Spalten etwa gleich hoch
  if (BEN) left.append(wk[0], h('div', { class: 'ub-simrow nvp-wkrow' }, wk[1], wk[2]));
  if (BEN) {
    // Lernen neu: Unter-Bereiche oben (wie die Bereiche im Header), wichtigstes zuerst
    const hero = left.querySelector('.ub-hero'), grid = left.querySelector('.ub-lt');
    grid.classList.add('ub-big');
    const DESC = { board: L('Max erklärt jedes Thema Schritt für Schritt – mit Beispiel und Rechenweg.', 'Max explains any topic step by step – with example and workings.'), note: L('Alles Wichtige auf einer Seite, plus Mindmap.', 'Everything important on one page, plus a mind map.'), cards: L('Wiederholen mit System, bis es sitzt.', 'Systematic review until it sticks.'), quiz: L('Sechs Fragetypen, jede Antwort erklärt – wie in der Klausur.', 'Six question types, every answer explained – like the exam.'), headphones: L('Marie & Max zum Anhören – für Bahn und Gym.', 'Marie & Max to listen to – for train and gym.'), path: L('Kapitel für Kapitel mit Lektionen und Checks.', 'Chapter by chapter with lessons and checks.'), pen: L('Tippen oder Foto – Max macht daraus eine saubere Mitschrift.', 'Type or snap a photo – Max turns it into clean notes.') };
    grid.querySelectorAll('.ub-ltc').forEach(c => { const sm = c.querySelector('small'); if (sm && DESC[c.dataset.lt]) sm.textContent = DESC[c.dataset.lt]; });
    // Kacheln zeigen deinen Stand (nur wenn es schon etwas gibt): fällige Karten, Quizzes, Lernzettel, Podcasts, Tafeln, Lernpfad
    const paintChips = () => { try {
      grid.querySelectorAll('.ub-ltn').forEach(e => e.remove());
      const docs = S.list || [], now = Date.now(); let due = 0, cards = 0, qz = 0, zt = 0, pc = 0, bd = 0, chD = 0, chT = 0;
      for (const d of docs) {
        for (const dk of d.decks || []) for (const c of dk.cards || []) { cards++; if ((c.due || 0) <= now) due++; }
        qz += (d.quizzes || []).length; zt += d.summary ? 1 : 0; pc += (d.podcasts || []).length; bd += (d.boards || []).filter(b => b && b.html).length;
        const chs = (d.path && d.path.chapters) || []; chT += chs.length; chD += chs.filter(c => c.done).length;
      }
      const ST = { cards: due ? [L(`${due} fällig`, `${due} due`), 'hot'] : cards ? [L(`${cards} Karten · alles wiederholt`, `${cards} cards · all reviewed`), 'ok'] : null,
        quiz: qz ? [L(`${qz} ${qz === 1 ? 'Quiz' : 'Quizzes'}`, `${qz} quizzes`)] : null, note: zt ? [L(`${zt} ${zt === 1 ? 'Lernzettel' : 'Lernzettel'}`, `${zt} sheets`)] : null,
        headphones: pc ? [L(`${pc} ${pc === 1 ? 'Folge' : 'Folgen'}`, `${pc} episodes`)] : null, board: bd ? [L(`${bd} ${bd === 1 ? 'Tafel' : 'Tafeln'} gespeichert`, `${bd} boards saved`)] : null,
        path: chT ? [L(`${chD} von ${chT} Kapiteln`, `${chD} of ${chT} chapters`), chD >= chT ? 'ok' : ''] : null };
      grid.querySelectorAll('.ub-ltc').forEach(c => { const st = ST[c.dataset.lt]; if (st) c.appendChild(h('span', { class: 'ub-ltn' + (st[1] ? ' ' + st[1] : '') }, st[0])); });
    } catch (e) {} };
    paintChips();
    { let seen = false; const off = onChange(() => { if (grid.isConnected) { seen = true; paintChips(); } else if (seen) off(); }); }
    // Aus der Vorlesung: Live-Mitschrift und YouTube-Transkript – eigene, hervorgehobene Reihe
    const lec = (href, ic, t, sub, c) => h('a', { class: 'ub-lec', 'data-lt': href.includes('video') ? 'video' : 'pen', href, style: { '--l1': c[0], '--l2': c[1] } }, h('span', { class: 'ub-leci', html: ic }), h('span', { class: 'ub-lect' }, h('b', {}, t), h('small', {}, sub)), h('span', { class: 'ub-lecg', html: ico('right') }));
    const YT = '<svg viewBox="0 0 24 24" class="ico" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="4" fill="currentColor"/><path d="M10 9v6l5-3z" fill="#d63031"/></svg>';
    const lecRow = h('div', { class: 'ub-lecs' }, h('div', { class: 'ub-lech' }, L('Aus der Vorlesung', 'From the lecture')),
      lec('#/app/mitschrift', ico('pen'), L('Mitschrift erstellen', 'Create notes'), L('In der Vorlesung tippen oder Tafel fotografieren – Max macht daraus eine saubere Mitschrift.', 'Type in the lecture or snap the board – Max turns it into clean notes.'), ['#7a8cf7', '#3f4fd6']),
      lec('#/app/video', YT, L('YouTube-Video → Lernstoff', 'YouTube video → study material'), L('Link rein – Transkript, Lernzettel, Karteikarten und Quiz raus.', 'Paste a link – get transcript, study sheet, flashcards and quiz.'), ['#ff6b6b', '#d63031']));
    const guide = h('aside', { class: 'ub-guide' }, hero);
    // einmal merken: beim Anzeigen wandern die Karten in den Reiter – beim zweiten Öffnen wäre „right“ sonst leer
    const checkKarten = [...right.children].filter(e => !e.classList.contains('ub-h') && !e.classList.contains('ln-gh'));
    const SECS = [
      ['stoff', 'brain', L('Aus deinem Stoff', 'From your material'), ['#9b7cf0', '#5b3fc4'], () => [h('div', { class: 'ub-sl ub-sl-full' }, grid, lec('#/app/video', YT, L('YouTube-Video → Lernstoff', 'YouTube video → study material'), L('Link rein – Transkript, Lernzettel, Karteikarten und Quiz raus. Perfekt für Vorlesungsaufzeichnungen.', 'Paste a link – get transcript, study sheet, flashcards and quiz. Perfect for lecture recordings.'), ['#ff6b6b', '#d63031']))]],
      ['vl', 'board', L('Aus der Vorlesung', 'From the lecture'), ['#38bdf8', '#0369a1'], () => [lecRow]],
      ['sim', 'exam', L('Probeklausur', 'Mock exam'), ['#fb7185', '#be123c'], () => [sim]],
      ['check', 'check', L('Prüfen & Nachschlagen', 'Check & look up'), ['#2dd4bf', '#0f766e'], () => [h('div', { class: 'ub-grid2' }, ...checkKarten)]],
      ['wk', 'trophy', L('BWL-Duell & Wettkampf', 'Duel & compete'), ['#f7c948', '#b7791f'], () => [duellKarte(), h('div', { class: 'ub-simrow' }, wk[2])]],
      ['tr', 'path', 'Trainer', ['#5aa2f7', '#1f5fd0'], () => [h('div', { class: 'ub-trtop' }, guide), ...trSec.slice(1)]],
    ];
    // BWL-Duell als große Karte (dieselbe wie auf Heute)
    function duellKarte() { const w = h('div', { class: 'ub-du' }); import('../duellteaser.js').then(m => w.replaceChildren(m.duellTeaser({ wo: 'lernen' }), m.schachTeaser())).catch(() => {}); return w; }
    let cur = 'stoff';   // Lernen startet bei „Aus deinem Stoff“
    try { const w = sessionStorage.getItem('tutor.ubTab'); if (w && SECS.some(x => x[0] === w)) cur = w; } catch (e) {}
    const body = h('div', { class: 'ub-body' });
    const tabs = h('nav', { class: 'ub-tabs', 'aria-label': L('Bereiche in Lernen', 'Sections in Learn') }, ...SECS.map(([k, ic, t, c]) => h('button', { type: 'button', class: 'ub-tab', 'data-k': k, style: { '--t1': c[0], '--t2': c[1] }, onclick: () => show(k) }, h('span', { class: 'ub-ti', html: ico(ic) }), h('span', {}, t))));
    const show = k => { cur = k; try { sessionStorage.setItem('tutor.ubTab', k); } catch (e) {} tabs.querySelectorAll('.ub-tab').forEach(b => b.classList.toggle('on', b.dataset.k === k)); const S2 = SECS.find(x => x[0] === k); body.replaceChildren(h('div', { class: 'ub-sec', style: { '--t1': S2[3][0], '--t2': S2[3][1] } }, h('h2', { class: 'ub-sh' }, S2[2]), ...S2[4]())); };
    // Ben 12.12.2026: Lernen neu – oben das Studio (Skript reinziehen oder aus der Bibliothek wählen → aussuchen, was Max baut),
    // darunter wenige große Karten; ein Klick öffnet den Bereich darunter. Alles führt in die App, nie auf Lern-/Anzeigenseiten.
    lxCss();
    const karten = h('div', { class: 'lx-k' }, ...[
      ['vl', 'board', L('Aus der Vorlesung', 'From the lecture'), L('Mitschrift und YouTube-Video → Lernstoff', 'Notes and YouTube → study material'), ['#38bdf8', '#0369a1']],
      ['sim', 'exam', L('Probeklausur', 'Mock exam'), L('Klausur-Simulator und Quiz – wie in echt', 'Exam simulator and quiz – like the real thing'), ['#fb7185', '#be123c']],
      ['check', 'check', L('Prüfen & Nachschlagen', 'Check & look up'), L('Lösung prüfen, Rechner, Lexikon', 'Check answers, calculators, glossary'), ['#2dd4bf', '#0f766e']],
      ['wk', 'trophy', L('Duell & Wettkampf', 'Duel & compete'), L('BWL-Duell, Schach, Wochen-Challenge', 'Duel, chess, weekly challenge'), ['#f7c948', '#b7791f']],
      ['tr', 'path', 'Trainer', L('Geführt üben – sofort korrigiert', 'Guided practice – instantly checked'), ['#5aa2f7', '#1f5fd0']],
    ].map(([k, ic, t, sub, c]) => h('button', { class: 'lx-kc', type: 'button', 'data-k': k, style: { '--c1': c[0], '--c2': c[1] }, onclick: () => { const on = cur !== k || !body.childElementCount; if (on) { show(k); karten.querySelectorAll('.lx-kc').forEach(b => b.classList.toggle('on', b.dataset.k === k)); requestAnimationFrame(() => body.scrollIntoView({ behavior: 'smooth', block: 'start' })); } else { body.replaceChildren(); cur = ''; karten.querySelectorAll('.lx-kc').forEach(b => b.classList.remove('on')); } } },
      h('span', { class: 'lx-sq', html: ico(ic) }), h('b', {}, t), h('small', {}, sub), h('span', { class: 'lx-pf', html: ico('right') }))));
    cur = '';
    wrap.replaceChildren(lernStudio());   // Ben 12.12.: die fünf Bereichs-Karten darunter raus (Overload)
  } else wrap.replaceChildren(h('div', { class: 'ub-cols' }, left, right));
  face(fEl, {});
}

// Geführter Weg: Max oben, darunter der Trainer der aktuellen Station im Übungsmodus
async function guided(root) {
  const T = await trainers(), trMod = await import('../trainer.js');
  let st = state();
  if (st.i >= PATH.length) { st = { i: 0, base: solved(PATH[0]), done: [] }; setState(st); }
  const wrap = h('div', { class: 'view-in ub-g' }); root.appendChild(wrap);
  const fEl = h('span', { class: 'ub-gface' }), txt = h('b'), sub = h('small'), bar = h('i'), next = h('button', { class: 'btn primary', type: 'button', hidden: true });
  const skip = h('button', { class: 'linkbtn', type: 'button' }, L('Station überspringen', 'Skip station'));
  const guide = h('div', { class: 'ub-guide' }, fEl, h('div', { class: 'ub-gt' }, txt, sub, h('div', { class: 'ub-gbar' }, bar)), next, skip);
  const body = h('div', { class: 'ub-gbody' });
  wrap.append(h('a', { class: 'view-back', href: '#/app/ueben' }, h('span', { html: ico('left') }), L('Zurück zum Training', 'Back to training')), guide, body);
  const fc = face(fEl, {});
  let iv = 0;
  const draw = () => {
    const id = PATH[st.i], t = T.find(x => x.id === id);
    trMod.renderTrainer(body, { kind: id });
    // Übungsmodus statt „Entdecken“ – geführt wird geübt
    setTimeout(() => body.querySelector('.tr-mode[data-k="practice"]')?.click(), 30);
    body.querySelector('.tr-back')?.remove();
    next.hidden = true; skip.hidden = false;
    const tick = () => {
      if (!wrap.isConnected) return clearInterval(iv);
      const n = Math.max(0, solved(id) - st.base), done = n >= GOAL;
      txt.textContent = done ? L(`Station ${st.i + 1} geschafft – ${t.title} sitzt.`, `Station ${st.i + 1} done – ${t.title} sticks.`) : L(`Station ${st.i + 1} von ${PATH.length}: ${t.title}`, `Station ${st.i + 1} of ${PATH.length}: ${t.title}`);
      sub.textContent = done ? (st.i + 1 < PATH.length ? L(`Als Nächstes: ${T.find(x => x.id === PATH[st.i + 1])?.title}`, `Next: ${T.find(x => x.id === PATH[st.i + 1])?.title}`) : L('Das war die letzte Station.', 'That was the last station.')) : L(`${n} von ${GOAL} richtig – lies kurz die Erklärung, dann los.`, `${n} of ${GOAL} correct – skim the explanation, then go.`);
      bar.style.width = Math.min(100, n / GOAL * 100) + '%';
      if (done && next.hidden) {
        next.hidden = false; skip.hidden = true;
        next.textContent = st.i + 1 < PATH.length ? L('Nächste Station', 'Next station') : L('Fertig', 'Done');
        try { fc.pulse && fc.pulse('happy', 1800); } catch (e) {}
        import('../util.js').then(m => m.confetti && m.confetti({ n: 60, ms: 1400 })).catch(() => {});
      }
    };
    clearInterval(iv); tick(); iv = setInterval(tick, 900);
  };
  const advance = () => {
    st.done = [...new Set([...(st.done || []), PATH[st.i]])]; st.i++;
    if (st.i >= PATH.length) { setState(st); location.hash = '#/app/ueben'; return; }
    st.base = solved(PATH[st.i]); setState(st); draw();
    wrap.closest('.view')?.scrollTo?.({ top: 0, behavior: 'smooth' });
  };
  next.addEventListener('click', advance);
  skip.addEventListener('click', advance);
  draw();
  return () => clearInterval(iv);
}

// ---------- Lernen-Studio (Ben 12.12.2026) ----------
const LX_TOOLS = () => [
  ['tafel', 'board', L('An der Tafel', 'On the board'), L('Schritt für Schritt erklärt', 'Explained step by step'), ['#5aa2f7', '#1a5fc4'], 'tutor', 'tutor'],
  ['zettel', 'note', L('Lernzettel', 'Study sheet'), L('Alles auf einer Seite', 'All on one page'), ['#f7c948', '#d18e06'], 'zettel', 'zettel'],
  ['quiz', 'quiz', 'Quiz', L('Klausurfragen mit Erklärung', 'Exam questions, explained'), ['#fb7185', '#be123c'], 'quiz', 'quiz'],
  ['karten', 'cards', L('Karteikarten', 'Flashcards'), L('Wiederholen, bis es sitzt', 'Review until it sticks'), ['#3fc1c9', '#0e7f8e'], 'karten', 'karten'],
  ['podcast', 'headphones', 'Podcast', L('Marie & Max zum Anhören', 'Marie & Max to listen to'), ['#f47ba0', '#c8336f'], 'podcast', 'podcast'],
  ['lernpfad', 'path', L('Lernpfad', 'Study path'), L('Kapitel für Kapitel', 'Chapter by chapter'), ['#7a8cf7', '#3f4fd6'], 'pfad', 'pfad'],
];
function lernStudio() {
  let dateien = null, doc = null;
  const fin = h('input', { type: 'file', multiple: true, hidden: true, accept: '.pdf,.ppt,.pptx,.doc,.docx,.txt,.md,image/*' });
  const wahl = h('div', { class: 'lx-wahl', hidden: true });
  const drop = h('div', { class: 'lx-drop', role: 'button', tabindex: '0', onclick: () => fin.click(), onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fin.click(); } } },
    h('span', { class: 'lx-di', html: ico('upload') }), h('b', {}, L('Skript hier reinziehen', 'Drop your slides here')), h('small', {}, L('PDF, PowerPoint, Word, Fotos – oder klicken', 'PDF, PowerPoint, Word, photos – or click')), fin);
  const docs = (S.list || []).filter(d => d && !d.sample).sort((a, b) => (b.used || b.t || 0) - (a.used || a.t || 0)).slice(0, 6);
  const bib = docs.length ? h('div', { class: 'lx-bib' }, h('small', {}, L('Oder aus deiner Bibliothek:', 'Or from your library:')), ...docs.map(d => h('button', { class: 'lx-doc', type: 'button', 'data-id': d.id, onclick: () => { doc = doc && doc.id === d.id ? null : d; dateien = null; malen(); } }, h('span', { html: ico('file') }), String(d.name || '').replace(/\.(pdf|pptx?|docx?|txt|md)$/i, '').slice(0, 34))), h('a', { class: 'lx-alle', href: '#/app/bibliothek' }, L('Alle', 'All'), h('span', { html: ico('right') }))) : null;
  const tools = h('div', { class: 'lx-tg' });
  const quelle = () => dateien ? (dateien.length === 1 ? dateien[0].name : L(`${dateien.length} Dateien`, `${dateien.length} files`)) : doc ? doc.name : '';
  const bauen = ([kind, , , , , tab, target]) => {
    try { sessionStorage.setItem('tutor.backTo', 'ueben'); } catch (e) {}
    try { window.BM && window.BM.track('Lernen-Studio', kind + (dateien ? ' Datei' : doc ? ' Bibliothek' : ' ohne Stoff')); } catch (e) {}
    if (!dateien && !doc) { location.hash = '#/app/ueben/' + kind; return; }   // ohne Stoff: das Werkzeug-Studio fragt nach Thema/Datei
    import('../create.js').then(C => {
      if (kind !== 'tafel' && kind !== 'lernpfad') C.setCreate(tab, dateien ? '*' : doc.id, C.quickOpts(tab));
      if (dateien) { ls.set('tutor.target', target); import('../app.js').then(A => A.startUpload(dateien)); return; }
      location.hash = kind === 'tafel' ? `#/app/${doc.id}/tutor` : `#/app/${doc.id}/${tab}/auto`;
    }).catch(() => { location.hash = '#/app/ueben/' + kind; });
  };
  const malen = () => {
    const q = quelle();
    wahl.hidden = !q; wahl.replaceChildren(h('span', { class: 'lx-wi', html: ico('check') }), h('span', {}, h('small', {}, L('Dein Stoff', 'Your material')), h('b', {}, q)), h('button', { class: 'lx-wx', type: 'button', 'aria-label': L('Auswahl entfernen', 'Clear'), html: ico('x'), onclick: () => { dateien = null; doc = null; malen(); } }));
    drop.hidden = !!q;
    bib && bib.querySelectorAll('.lx-doc').forEach(b => b.classList.toggle('on', !!doc && b.dataset.id === doc.id));
    tools.classList.toggle('bereit', !!q);
    tools.replaceChildren(...LX_TOOLS().map(t => h('button', { class: 'lx-t', type: 'button', style: { '--c1': t[4][0], '--c2': t[4][1] }, onclick: () => bauen(t) }, h('span', { class: 'lx-ti', html: ico(t[1]) }), h('span', { class: 'lx-tt' }, h('b', {}, t[2]), h('small', {}, t[3])), h('span', { class: 'lx-tg2', html: ico('right') }))))
    // Ben 12.12.: die besten Lerntools auch hier (Lösung prüfen nimmt den gewählten Stoff direkt)
    tools.append(...MEHR.filter(m => ['check', 'exam', 'pen', 'video'].includes(m[0])).map(m => { const el = mTile(m[0] === 'check' && dateien ? [...m.slice(0, 4), () => { ls.set('tutor.target', 'check'); import('../app.js').then(A => A.startUpload(dateien)); }] : m); el.classList.remove('lx-m'); el.classList.add('lx-tx'); return el; }));
  };
  const nehmen = fs => { fs = [...(fs || [])]; if (!fs.length) return; dateien = fs; doc = null; malen(); };
  fin.addEventListener('change', () => { nehmen(fin.files); fin.value = ''; });
  ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('drag'); }));
  drop.addEventListener('dragleave', () => drop.classList.remove('drag'));
  drop.addEventListener('drop', e => { e.preventDefault(); e.stopPropagation(); drop.classList.remove('drag'); nehmen(e.dataTransfer && e.dataTransfer.files); });
  const card = h('section', { class: 'lx-st' },
    h('div', { class: 'lxs-l' },
      h('div', { class: 'lx-h' }, h('span', { class: 'lx-sq', style: { '--c1': '#9b7cf0', '--c2': '#5b3fc4' }, html: ico('brain') }), h('div', {}, h('h2', { class: 'lx-big' }, L('Lade deinen Stoff hoch ', 'Upload your material '), h('em', {}, L('und lege los.', 'and get going.'))), h('p', {}, L('Skript rein, aussuchen, fertig – Max baut es in Sekunden.', 'Add your slides, pick, done – Max builds it in seconds.')))),
      drop, wahl, bib),
    h('div', { class: 'lxs-r' }, h('div', { class: 'lx-rh' }, h('b', {}, L('Was soll Max daraus machen?', 'What should Max make?')), h('small', {}, L('Ohne Stoff fragt Max nach Thema oder Datei.', 'Without material, Max asks for a topic or file.'))), tools));
  // Ben 12.12.: ALLE Lerntools in der Karte – unter dem Studio, volle Breite
  const chk = h('input', { type: 'file', hidden: true, multiple: true, accept: 'image/*,application/pdf,.pdf,.doc,.docx,.ppt,.pptx,.txt' });
  chk.addEventListener('change', () => { const fs = [...(chk.files || [])]; chk.value = ''; if (!fs.length) return; try { sessionStorage.setItem('tutor.backTo', 'ueben'); } catch (e) {} ls.set('tutor.target', 'check'); import('../app.js').then(A => A.startUpload(fs)); });
  const MEHR = [
    ['pen', L('Mitschrift', 'Lecture notes'), L('Vorlesung live mitschreiben', 'Take notes live in class'), ['#60a5fa', '#2563eb'], '#/app/mitschrift'],
    ['video', L('Video zu Text', 'Video to text'), L('Vorlesungsvideo als Transkript', 'Lecture video as transcript'), ['#f87171', '#dc2626'], '#/app/video'],
    ['check', L('Lösung prüfen', 'Check my answer'), L('Foto oder PDF – Max korrigiert', 'Photo or PDF – Max corrects'), ['#4ade80', '#16a34a'], () => chk.click()],
    ['camera', L('Buchungssätze', 'Booking entries'), L('Auf Papier lösen, Foto machen', 'Solve on paper, snap it'), ['#fbbf24', '#d97706'], '#/app/trainer/buchung'],
    ['school', 'Trainer', L('BWL-Aufgaben, sofort korrigiert', 'Business tasks, checked instantly'), ['#818cf8', '#4f46e5'], '#/app/trainer'],
    ['sheet', L('Excel-Trainer', 'Excel trainer'), L('Echte Tastenkürzel, echte Aufgaben', 'Real shortcuts, real tasks'), ['#34d399', '#15803d'], '#/app/excel/trainer'],
    ['exam', L('Probeklausuren', 'Practice exams'), L('Mit Timer, Note und Lösung', 'With timer, grade and solution'), ['#fb923c', '#ea580c'], '#/app/klausuren/probe'],
    ['calc', L('Rechner', 'Calculators'), L('Exakt gerechnet, mit Rechenweg', 'Exact, with the workings'), ['#94a3b8', '#475569'], '#/app/rechner'],
    ['book', L('BWL-Lexikon', 'Glossary'), L('Über 1.000 Fachbegriffe', 'Over 1,000 terms'), ['#a78bfa', '#6d28d9'], '#/app/tools/lexikon'],
    ['spark', L('BWL-Duell', 'Business duel'), L('1 gegen 1 mit Kommilitonen', '1 vs 1 with classmates'), ['#f2b733', '#c98a06'], '#/app/duell'],
    ['schach', L('BWL-Schach', 'Business chess'), L('Schlagen nur mit richtiger Antwort', 'Capture only if you know it'), ['#5c8f74', '#2f5e47'], '#/app/schach'],
    ['trophy', L('Wochen-Challenge', 'Weekly challenge'), L('Jede Woche neu, mit Rangliste', 'New every week, with leaderboard'), ['#f472b6', '#be185d'], '#/app/challenge'],
  ];
  const mehr = h('div', { class: 'lx-mehr' },
    h('div', { class: 'lx-rh' }, h('b', {}, L('Alle Lerntools', 'All study tools')), h('small', {}, L('Mitschreiben, prüfen, trainieren, gegeneinander spielen.', 'Take notes, check, train, play against each other.'))),
    h('div', { class: 'lx-mg' }, MEHR.map(m => mTile(m))), chk);
  card.append(mehr);
  function mTile([ic, t, sub, c, ziel]) {
      const sq = h('span', { class: 'lx-ti', html: ic === 'schach' ? '' : ico(ic) });
      if (ic === 'schach') import('../schachfig.js').then(F => { F.figurenBereit(); sq.innerHTML = F.figSvg(2); }).catch(() => { sq.innerHTML = ico('flag'); });
      const inner = [sq, h('span', { class: 'lx-tt' }, h('b', {}, t), h('small', {}, sub)), h('span', { class: 'lx-tg2', html: ico('right') })];
      const mark = () => { try { sessionStorage.setItem('tutor.backTo', 'ueben'); window.BM && window.BM.track('Lernen-Studio', 'Tool ' + ic); } catch (e) {} };
      return typeof ziel === 'function'
        ? h('button', { class: 'lx-t lx-m', type: 'button', style: { '--c1': c[0], '--c2': c[1] }, onclick: () => { mark(); ziel(); } }, ...inner)
        : h('a', { class: 'lx-t lx-m', href: ziel, style: { '--c1': c[0], '--c2': c[1] }, onclick: mark }, ...inner);
  }
  // Datei irgendwo auf die Karte ziehen
  card.addEventListener('dragover', e => { if (e.dataTransfer?.types?.includes('Files')) e.preventDefault(); });
  card.addEventListener('drop', e => { if (!e.dataTransfer?.files?.length) return; e.preventDefault(); nehmen(e.dataTransfer.files); });
  malen();
  return card;
}
let lxOn = false;
function lxCss() {
  if (lxOn) return; lxOn = true;
  const st = document.createElement('style'); st.textContent = `
.lx-st{position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:26px;padding:26px;border-radius:28px;background:var(--panel);border:1px solid color-mix(in srgb,var(--ink) 7%,transparent);box-shadow:0 1px 2px rgba(20,30,70,.05),0 18px 40px -28px rgba(20,40,110,.45);margin-bottom:18px}
.lxs-l{display:grid;gap:14px;align-content:start;min-width:0}
.lx-h{display:flex;align-items:center;gap:14px}
.lx-sq{display:grid;place-items:center;width:52px;height:52px;border-radius:16px;flex:none;color:#fff;background:linear-gradient(135deg,var(--c1),var(--c2));box-shadow:0 8px 18px -10px var(--c2)}.lx-sq .ico{width:24px;height:24px}
.lx-h h2{margin:0;font:850 24px/1.15 var(--sans);letter-spacing:-.03em;color:var(--ink)}.lx-h p{margin:4px 0 0;font:550 14px/1.45 var(--sans);color:var(--mute)}
.lx-drop{display:grid;justify-items:center;align-content:center;gap:6px;min-height:170px;padding:20px;border-radius:20px;border:2px dashed color-mix(in srgb,#5b3fc4 30%,var(--line));background:color-mix(in srgb,#9b7cf0 4%,var(--panel));text-align:center;cursor:pointer;transition:border-color .15s,background .15s,transform .15s}
.lx-drop:hover,.lx-drop.drag{border-color:#5b3fc4;background:color-mix(in srgb,#9b7cf0 9%,var(--panel))}.lx-drop.drag{transform:scale(1.01)}
.lx-di{display:grid;place-items:center;width:52px;height:52px;border-radius:50%;color:#fff;background:linear-gradient(135deg,#9b7cf0,#5b3fc4);box-shadow:0 10px 20px -12px #5b3fc4;margin-bottom:4px}.lx-di .ico{width:24px;height:24px}
.lx-drop b{font:800 17px/1.2 var(--sans);color:var(--ink)}.lx-drop small{font:550 13px/1.3 var(--sans);color:var(--mute)}
.lx-wahl{display:flex;align-items:center;gap:12px;padding:14px 16px;border-radius:18px;background:color-mix(in srgb,#22c55e 8%,var(--panel));border:1.5px solid color-mix(in srgb,#22c55e 35%,var(--line))}
.lx-wahl[hidden],.lx-drop[hidden]{display:none}
.lx-wi{display:grid;place-items:center;width:38px;height:38px;border-radius:12px;background:#22c55e;color:#fff;flex:none}.lx-wi .ico{width:18px;height:18px;stroke-width:3}
.lx-wahl > span:nth-child(2){flex:1;min-width:0}.lx-wahl small{display:block;font:700 11px/1 var(--sans);letter-spacing:.06em;text-transform:uppercase;color:#15803d}.lx-wahl b{display:block;margin-top:4px;font:750 15px/1.25 var(--sans);color:var(--ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lx-wx{all:unset;cursor:pointer;display:grid;place-items:center;width:32px;height:32px;border-radius:9px;color:var(--mute)}.lx-wx:hover{background:color-mix(in srgb,var(--ink) 6%,transparent)}.lx-wx .ico{width:16px;height:16px}
.lx-bib{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.lx-bib > small{width:100%;font:650 12.5px/1.2 var(--sans);color:var(--mute)}
.lx-doc{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:7px;max-width:100%;padding:8px 12px;border-radius:11px;background:var(--panel);border:1px solid color-mix(in srgb,var(--ink) 10%,transparent);font:650 13px/1.2 var(--sans);color:var(--ink);box-sizing:border-box}
.lx-doc .ico{width:14px;height:14px;color:#5b3fc4;flex:none}.lx-doc:hover{border-color:#5b3fc4}.lx-doc.on{border-color:#22c55e;background:color-mix(in srgb,#22c55e 8%,var(--panel))}
.lx-alle{display:inline-flex;align-items:center;gap:4px;font:700 13px/1 var(--sans);color:#5b3fc4;text-decoration:none;padding:8px 4px}.lx-alle .ico{width:13px;height:13px}
.lxs-r{display:grid;gap:12px;align-content:start;min-width:0}
.lx-rh b{display:block;font:800 17px/1.2 var(--sans);color:var(--ink)}.lx-rh small{display:block;margin-top:3px;font:550 12.5px/1.3 var(--sans);color:var(--mute)}
.lx-tg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.lx-t{all:unset;cursor:pointer;position:relative;display:flex;align-items:center;gap:12px;padding:14px;border-radius:18px;background:radial-gradient(44px at calc(100% - 14px) calc(100% + 2px),color-mix(in srgb,var(--c1) 26%,var(--panel)) 98%,transparent 100%) no-repeat,var(--panel);border:1px solid color-mix(in srgb,var(--ink) 8%,transparent);box-shadow:0 10px 22px -20px rgba(20,40,110,.5);transition:transform .15s,box-shadow .15s,border-color .15s;box-sizing:border-box;min-width:0}
.lx-t:hover{transform:translateY(-2px);border-color:color-mix(in srgb,var(--c2) 40%,transparent);box-shadow:0 16px 28px -20px var(--c2)}
.lx-ti{display:grid;place-items:center;width:44px;height:44px;border-radius:14px;flex:none;color:#fff;background:linear-gradient(135deg,var(--c1),var(--c2));box-shadow:0 8px 16px -10px var(--c2)}.lx-ti .ico{width:21px;height:21px}
.lx-tt{flex:1;min-width:0}.lx-tt b{display:block;font:800 15px/1.2 var(--sans);color:var(--ink)}.lx-tt small{display:block;margin-top:3px;font:550 12.5px/1.3 var(--sans);color:var(--mute)}
.lx-tg2{display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:var(--c2);color:#fff;flex:none}.lx-tg2 .ico{width:13px;height:13px}
.lx-tg.bereit .lx-t{animation:lxda .5s ease-out backwards}.lx-tg.bereit .lx-t:nth-child(2){animation-delay:.04s}.lx-tg.bereit .lx-t:nth-child(3){animation-delay:.08s}.lx-tg.bereit .lx-t:nth-child(4){animation-delay:.12s}.lx-tg.bereit .lx-t:nth-child(5){animation-delay:.16s}.lx-tg.bereit .lx-t:nth-child(6){animation-delay:.2s}
@keyframes lxda{from{opacity:.3;transform:translateY(6px)}}
.lx-k{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:14px;margin-bottom:18px}
.lx-kc{all:unset;cursor:pointer;position:relative;display:grid;align-content:start;gap:8px;min-height:180px;padding:20px 18px;border-radius:24px;box-sizing:border-box;background:radial-gradient(64px at calc(100% - 22px) calc(100% + 3px),color-mix(in srgb,var(--c1) 26%,var(--panel)) 98.5%,transparent 100%) no-repeat,var(--panel);border:1px solid color-mix(in srgb,var(--ink) 7%,transparent);box-shadow:0 1px 2px rgba(20,30,70,.05),0 14px 30px -24px rgba(20,40,110,.35);transition:transform .15s,box-shadow .15s,border-color .15s}
.lx-kc:hover{transform:translateY(-3px);box-shadow:0 20px 40px -24px rgba(40,30,90,.5)}
.lx-kc.on{border-color:var(--c2);box-shadow:0 0 0 2px color-mix(in srgb,var(--c2) 30%,transparent),0 20px 40px -24px var(--c2)}
.lx-kc .lx-sq{width:48px;height:48px;border-radius:15px;margin-bottom:4px}
.lx-kc b{font:800 16px/1.2 var(--sans);color:var(--ink)}.lx-kc small{font:550 12.5px/1.35 var(--sans);color:var(--mute);padding-right:30px}
.lx-pf{position:absolute;right:13px;bottom:13px;display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:var(--c2);color:#fff}.lx-pf .ico{width:15px;height:15px;transition:transform .2s}
.lx-kc.on .lx-pf .ico{transform:rotate(90deg)}
html:root body :is(.lx-ti,.lx-tg2,.lx-sq,.lx-pf,.lx-di,.lx-wi){display:grid!important;place-items:center!important}
html:root body :is(.lx-ti,.lx-tg2,.lx-sq,.lx-pf,.lx-di,.lx-wi),html:root body :is(.lx-ti,.lx-tg2,.lx-sq,.lx-pf,.lx-di,.lx-wi) .ico{color:#fff!important;stroke:#fff!important}
@media (max-width:1100px){.lx-k{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (max-width:860px){.lx-st{grid-template-columns:1fr;padding:20px 16px;border-radius:24px}.lx-k{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media (max-width:520px){.lx-tg{grid-template-columns:1fr}.lx-kc{min-height:150px}}
@media (prefers-reduced-motion:reduce){.lx-st *,.lx-k *{animation:none!important;transition:none!important}}
`; document.head.appendChild(st);
}
