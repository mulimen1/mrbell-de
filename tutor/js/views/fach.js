// Fach-Seite: alles für eine Prüfung an einem Ort – Countdown, Prüfungsreife, Lernplan fürs ganze Fach,
// Lernwerkzeuge über alle Skripte des Fachs und die Skripte selbst. Der Plan wird lokal berechnet (keine KI-Kosten);
// nur fehlende Lernpfade (Kapitel) kosten einmalig Einheiten.
import { h, ico, toast, modal, ls, uid } from '../util.js';
import { L, LOCALE } from '../i18n.js';
import { S, save } from '../state.js';
import * as M from '../me.js';
import { reife } from '../reife.js';
import { dueCards } from './cards.js';
import { buildPlan, planSummary, dkey } from './plan.js';
import { generatePath } from './path.js';
import { loading, apiError } from '../ui.js';
import { PAL, editFach } from './me.js';
import * as FP from '../fahrplan.js';

const DAY = 864e5;
const pad = n => String(n).padStart(2, '0');
const dparse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (k, n) => { const d = dparse(k); d.setDate(d.getDate() + n); return dkey(d); };
const between = (a, b) => Math.round((dparse(b) - dparse(a)) / DAY);
const fmt = (k, o) => dparse(k).toLocaleDateString(LOCALE, o);
const WEEK = [1, 2, 3, 4, 5, 6, 0];
const wdName = i => new Date(2024, 0, i === 0 ? 7 : i).toLocaleDateString(LOCALE, { weekday: 'short' }).replace('.', '');
const minFmt = m => m >= 60 ? L(`${Math.floor(m / 60)} Std.${m % 60 ? ' ' + (m % 60) + ' Min.' : ''}`, `${Math.floor(m / 60)} h${m % 60 ? ' ' + (m % 60) + ' min' : ''}`) : L(`${m} Min.`, `${m} min`);
const studyDays = (from, exam, wd) => { let n = 0; for (let k = from; k < exam; k = addDays(k, 1)) if (wd.includes(dparse(k).getDay())) n++; return n; };
const docById = id => S.list.find(d => d.id === id);
// Plan-Aufgabe → Werkzeug des Skripts
const KIND = {
  lesson: { ico: 'board', go: t => 'pfad/' + t.chapter }, explain: { ico: 'bulb', go: t => 'pfad/' + t.chapter },
  quiz: { ico: 'quiz', go: t => 'quiz/k' + t.chapter }, cards: { ico: 'cards', go: () => 'karten' },
  mock: { ico: 'exam', go: () => 'quiz/exam' }, mistakes: { ico: 'refresh', go: () => 'quiz/fehler' }, sheet: { ico: 'brain', go: () => 'zettel' },
};

// Klausurtermin des Fachs setzen (wie im Fach-Fenster: alter Haupttermin raus, neuer rein)
function setExam(f, iso) {
  const old = f.klausur ? { art: f.klausurArt || 'klausur', datum: f.klausur } : null;
  f.termine = M.termineOf(f).filter(t => !(old && t.datum === old.datum && t.art === old.art)).map(t => (t.id === 'k' ? Object.assign({}, t, { id: uid() }) : t));
  f.klausur = ''; f.klausurArt = '';
  if (iso) M.addTerminTo(f, { art: old ? old.art : 'klausur', datum: iso }); else M.syncKlausur(f);
}

// Lernplan fürs ganze Fach: jedes Skript bekommt seinen Teil der Tageszeit (nach offenen Kapiteln), alle auf dasselbe Datum
function planDocs(f, ds, opts) {
  const w = ds.map(d => Math.max(1, (d.path?.chapters || []).filter(c => !c.done).length));
  const tot = w.reduce((a, b) => a + b, 0);
  ds.forEach((d, i) => {
    const m = Math.max(15, Math.round(opts.minutes * w[i] / tot / 5) * 5);
    const old = d.plan && d.plan.fach === f.id ? d.plan : null;
    d.plan = buildPlan(d, { exam: opts.exam, weekdays: opts.weekdays, minutes: m, goal: null }, old);
    d.plan.fach = f.id;
    save(d);
  });
  f.plan = { exam: opts.exam, weekdays: [...opts.weekdays], minutes: opts.minutes, docs: ds.map(d => d.id), created: f.plan?.created || Date.now(), updated: Date.now() };
}

export function render(root, { id } = {}) {
  const wrap = h('div', { class: 'view-in fsx' });
  root.appendChild(wrap);
  // Ganze Fach-Seite nimmt Dateien an: reinziehen = Lernstoff landet in diesem Fach
  { const f0 = M.getMe().faecher.find(x => x.id === id); if (f0) import('../drop.js').then(DZ => DZ.fachAblage(wrap, f0)).catch(() => {}); }
  let editPlan = false;
  const draw = () => {
    if (!wrap.isConnected) return;
    const f = M.getMe().faecher.find(x => x.id === id);
    if (!f) { location.replace(document.documentElement.dataset.nv ? '#/app/klausuren' : '#/app/faecher'); return; }
    document.title = f.name + ' · BWL Max';
    const c = PAL[f.farbe] || PAL.orange;
    wrap.style.setProperty('--c1', c[0]); wrap.style.setProperty('--c2', c[1]);
    const ds = (f.docs || []).map(docById).filter(Boolean);
    const today = dkey();
    const iso = f.klausur && f.klausur >= today ? f.klausur : null;
    const days = iso ? between(today, iso) : null;
    const rf = reife(ds, iso ? new Date(iso + 'T08:00').getTime() : 0);
    const P = FP.planFuer(f);
    wrap.replaceChildren(hero(f, ds, rf, iso, days, P), ...study(f, ds, iso, P), tools(f, ds), scripts(f, ds));
  };

  // ---------- Kopf: Name, Countdown, Prüfungsreife ----------
  function hero(f, ds, rf, iso, days, P) {
    const dateIn = h('input', { type: 'date', class: 'field fsx-date', value: iso || '', min: dkey(), 'aria-label': L('Klausurtermin', 'Exam date') });
    dateIn.addEventListener('change', () => {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIn.value)) return;
      setExam(f, dateIn.value);
      // Plan läuft schon: auf das neue Datum umrechnen (Erledigtes bleibt)
      if (f.plan) { const ds2 = (f.plan.docs || []).map(docById).filter(d => d && d.path); if (ds2.length) planDocs(f, ds2, Object.assign({}, f.plan, { exam: dateIn.value })); }
      M.saveFach(f); toast(L('Termin gespeichert.', 'Date saved.'));
    });
    const art = M.artName(f.klausurArt || 'klausur');
    const count = iso
      ? h('div', { class: 'fsx-cd' }, h('b', {}, String(days)), h('span', {}, h('small', {}, days === 1 ? L('Tag bis zur', 'day until the') : L('Tage bis zur', 'days until the')), h('em', {}, art + ' · ' + fmt(iso, { weekday: 'short', day: 'numeric', month: 'short' }))))
      : h('div', { class: 'fsx-cd none' }, h('span', { class: 'fsx-cdi', html: ico('calendar') }), h('span', {}, h('em', {}, L('Wann ist die Klausur?', 'When is the exam?')), h('small', {}, L('Datum eintragen – dann plant Max rückwärts.', 'Add the date – Max plans backwards from it.'))));
    const fpR = !rf.hasData && P;   // ohne Skript-Daten zeigt der Ring den Fahrplan-Fortschritt
    const ring = h('div', { class: 'fsx-ring' + (fpR ? ' fp-r' : ''), style: { '--p': (rf.hasData ? rf.score : fpR ? P.anteil : 0) + '' }, title: fpR ? L('Fahrplan geschafft', 'Plan done') : L('Prüfungsreife', 'Exam readiness') },
      h('div', {}, h('b', {}, rf.hasData ? rf.score + ' %' : fpR ? P.anteil + ' %' : '–'), h('small', {}, fpR ? L('Fahrplan', 'Plan') : L('Prüfungsreife', 'Readiness'))));
    return h('section', { class: 'fsx-hero' + (P && !ds.length ? ' has-fp' : '') },
      h('div', { class: 'fsx-top' },
        h('a', { class: 'fsx-back', href: document.documentElement.dataset.nv ? '#/app/klausuren' : '#/app/faecher' }, h('span', { html: ico('left') }), document.documentElement.dataset.nv ? L('Meine Klausuren', 'My exams') : L('Alle Fächer', 'All subjects')),
        h('button', { class: 'fsx-edit', type: 'button', onclick: () => editFach(f) }, h('span', { html: ico('tune') }), L('Fach bearbeiten', 'Edit subject'))),
      h('div', { class: 'fsx-main' },
        f.icon ? h('span', { class: 'fsx-badge', html: ico(f.icon) }) : h('span', { class: 'fsx-badge' }, (f.kurz || f.name).slice(0, 3).toUpperCase()),
        h('div', { class: 'fsx-tt' }, h('h1', {}, f.name),
          h('p', {}, [ds.length ? L(`${ds.length} ${ds.length === 1 ? 'Skript' : 'Skripte'}`, `${ds.length} ${ds.length === 1 ? 'set of slides' : 'sets of slides'}`) : P ? L(`Fahrplan aus ${P.themen.length} Lernthemen`, `Plan from ${P.themen.length} topics`) : L('Noch keine Skripte', 'No slides yet'), f.ects ? f.ects + ' ECTS' : null, rf.themen ? L(`${rf.fest} von ${rf.themen} Themen sitzen`, `${rf.fest} of ${rf.themen} topics secure`) : null].filter(Boolean).join(' · '))),
        ring),
      h('div', { class: 'fsx-exam', onclick: e => { if (!e.target.closest('label') && matchMedia('(max-width: 760px)').matches) { try { dateIn.showPicker(); } catch (x) { dateIn.focus(); } } } }, count, h('label', { class: 'fsx-dl' }, h('span', {}, iso ? L('ändern', 'change') : L('Datum', 'Date')), dateIn)));
  }

  // ---------- Jetzt dran + Lernpfad (Hauptteil) ----------
  const head = (t, s, extra) => h('div', { class: 'fsx-h' }, h('div', {}, h('h2', {}, t), s ? h('p', {}, s) : null), extra || null);
  function study(f, ds, iso, P) {
    if (!ds.length && P) return [fahrplan(f, P), h('section', { class: 'fsx-card fsx-up2' }, h('div', {}, h('b', {}, L('Noch genauer mit deinen Unterlagen', 'Even sharper with your material')), h('p', {}, L('Lad Skripte oder Altklausuren hoch – dann plant Max genau mit deinem Stoff.', 'Upload slides or past exams – then Max plans with exactly your material.'))),
      h('button', { class: 'btn', type: 'button', onclick: () => editFach(f) }, h('span', { html: ico('upload') }), L('Skripte hinzufügen', 'Add slides')))];
    if (!ds.length) return [h('section', { class: 'fsx-card fsx-plan' }, head(L('Leg los mit deinen Unterlagen', 'Start with your material'), L('Skripte, Folien, Fotos oder Screenshots – Max macht daraus deinen Lernpfad bis zur Klausur.', 'Slides, PDFs, photos or screenshots – Max turns them into your study path to the exam.')),
      h('button', { class: 'btn primary lg fsx-cta', type: 'button', onclick: () => editFach(f) }, h('span', { html: ico('upload') }), L('Skripte hinzufügen', 'Add slides')))];
    const planned = f.plan ? ds.filter(d => d.plan && d.plan.fach === f.id) : [];
    if (!f.plan || !planned.length || editPlan) return [planForm(f, ds, iso, head)];
    const today = dkey();
    if (today >= f.plan.exam) return [h('section', { class: 'fsx-card fsx-plan' }, head(L('Klausur geschafft?', 'Exam done?'), L('Trag deine Note ein oder leg einen neuen Termin fest.', 'Add your grade or set a new date.')),
      h('div', {}, h('button', { class: 'btn', type: 'button', onclick: () => { editPlan = true; draw(); } }, L('Neuen Plan erstellen', 'Create a new plan'))))];
    // Alle Aufgaben aller Skripte
    const all = []; let done = 0, total = 0, expected = 0;
    for (const d of planned) {
      const p = planSummary(d); if (!p) continue;
      done += p.done; total += p.total; expected += p.expected;
      for (const day of d.plan.days) for (const t of day.tasks) if (!t.missed) all.push({ t, d, date: day.date });
    }
    const RANK = { lesson: 0, mock: 0, quiz: 1, explain: 2, mistakes: 3, cards: 4, sheet: 5 };
    const open = all.filter(x => !x.t.done).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0) || (RANK[a.t.kind] ?? 9) - (RANK[b.t.kind] ?? 9));
    const todayOpen = open.filter(x => x.date <= today), todayDone = all.filter(x => x.t.done && (x.t.doneAt === today || x.date === today));
    const nowT = todayOpen[0] || open[0];
    const behind = expected - done;
    return [nowCard(f, nowT, todayOpen, todayDone, planned.length > 1, today), pathCard(f, planned, all, ds.filter(d => !planned.includes(d)), behind, today)];
  }

  // ---------- Klausur-Fahrplan ohne Skript (aus den BWL-Max-Themen) ----------
  let feierFach = null;
  function fahrplan(f, P) {
    const fertig = !P.offen.length;
    const tag = d => { const t = new Date(d + 'T00:00'), heute = new Date(dkey() + 'T00:00'); const n = Math.round((t - heute) / DAY); return n === 0 ? L('Heute', 'Today') : n === 1 ? L('Morgen', 'Tomorrow') : t.toLocaleDateString(LOCALE, { weekday: 'short', day: 'numeric', month: 'short' }); };
    const go = (t) => h('a', { class: 'fp-go', href: FP.themaHref(t, f), onclick: () => FP.fixiere(f) }, L('An der Tafel lernen', 'Learn on the board'), h('span', { html: ico('right') }));
    const tick = (t) => { const an = P.done.has(t.s); return h('button', { class: 'fp-tick' + (an ? ' on' : ''), type: 'button', 'aria-pressed': String(an), title: an ? L('Doch noch nicht sicher', 'Not sure yet') : L('Sitzt schon', 'Already know it'), onclick: () => { const vor = P.heuteOffen.length; FP.markiere(f, t.s, !an); if (!an && vor === 1 && P.heuteOffen[0] === t) feierFach = f.id; draw(); }, html: ico('check') }); };
    const head1 = h('div', { class: 'fp-h' },
      h('div', {}, h('div', { class: 'fp-eyer' }, h('span', { class: 'fp-eye' }, L('Dein Klausur-Fahrplan', 'Your exam plan')), (() => { const tt = FP.tempoText(P, L); return tt && !fertig ? h('span', { class: 'fp-tempo', 'data-k': tt.k }, h('i'), tt.t) : null; })()),
        h('h2', {}, fertig ? L('Alle Themen durch. Jetzt Generalprobe.', 'All topics done. Time for the dress rehearsal.') : P.iso ? L(`${P.offen.length} Themen bis zu${f.klausurArt === 'test' ? 'm Test' : 'r Klausur'} – heute ${P.heute.length}.`, `${P.offen.length} topics to go – ${P.heute.length} today.`) : L(`${P.offen.length} Themen – trag den Termin ein, dann takte ich sie dir.`, `${P.offen.length} topics – add the date and I’ll pace them.`)),
        h('p', {}, L(`${P.themen.length - P.offen.length} von ${P.themen.length} Themen aus ${P.bereiche.join(' & ')} erledigt${P.iso ? ' · der letzte Tag bleibt für die Generalprobe' : ''}.`, `${P.themen.length - P.offen.length} of ${P.themen.length} topics from ${P.bereiche.join(' & ')} done${P.iso ? ' · the last day is for the dress rehearsal' : ''}.`))));
    const knapp = P.iso && P.passt < P.offen.length ? h('p', { class: 'fp-knapp' }, h('span', { html: ico('clock') }), L(`Knapp: In ${P.lernTage} ${P.lernTage === 1 ? 'Lerntag passen' : 'Lerntagen passen'} ${P.passt} von ${P.offen.length} offenen Themen. Hak ab, was schon sitzt – dann rückt der Rest nach.`, `Tight: ${P.passt} of ${P.offen.length} open topics fit into ${P.lernTage} study days. Tick off what you already know and the rest moves up.`)) : null;
    const bar = h('div', { class: 'fp-bar' }, h('i', { style: { width: Math.max(2, P.anteil) + '%' } }));
    const heuteFertig = !fertig && !P.heuteOffen.length;
    const erster = P.heuteOffen[0];
    const heute = fertig
      ? h('div', { class: 'fp-today done' }, h('b', {}, L('Stark. Teste dich jetzt mit Klausurfragen.', 'Strong. Now test yourself with exam questions.')), h('a', { class: 'btn primary lg fsx-cta', href: FP.themaHref(P.themen[0], f).replace(/&utm/, '&ziel=quiz&utm') }, L('Klausurfragen starten', 'Start exam questions'), h('span', { html: ico('right') })))
      : h('div', { class: 'fp-today' + (heuteFertig ? ' geschafft' : '') },
        h('div', { class: 'fp-tl' }, h('span', {}, heuteFertig ? L('Für heute geschafft', 'Done for today') : L('Heute dran', 'Today')), h('small', {}, heuteFertig ? L(`${P.heute.length} von ${P.heute.length} abgehakt`, `${P.heute.length} of ${P.heute.length} ticked off`) : L(`ca. ${P.minuten} Min.`, `about ${P.minuten} min`))),
        h('ol', { class: 'fp-list' }, P.heute.map(t => h('li', { class: P.done.has(t.s) ? 'done' : '' }, tick(t), h('span', { class: 'fp-n' }, t.n), t === erster ? null : go(t)))),
        heuteFertig
          ? h('div', { class: 'fp-row' },
            h('button', { class: 'btn primary lg fsx-cta fp-main', type: 'button', onclick: () => { const n = FP.vorziehen(f); if (n) { draw(); toast(L(`„${n.n}“ vorgezogen.`, `Pulled forward: ${n.n}`)); } } }, L('Ein Thema vorziehen', 'Pull one topic forward'), h('span', { html: ico('right') })),
            h('a', { class: 'fsx-link', href: FP.themaHref(P.heute[0], f).replace(/&utm/, '&ziel=quiz&utm') }, L('Mit Klausurfragen festigen', 'Lock it in with exam questions')))
          : h('a', { class: 'btn primary lg fsx-cta fp-main', href: FP.themaHref(erster, f), onclick: () => FP.fixiere(f) }, L(`Los geht’s: ${erster.n}`, `Let’s go: ${erster.n}`), h('span', { html: ico('right') })));
    const bald = P.tagePlan.slice(1, 4).filter(d => d.themen.length).map(d => h('div', { class: 'fp-day' }, h('b', {}, tag(d.datum)), h('span', {}, d.themen.map(t => t.n).join(' · '))));
    const alle = h('details', { class: 'fp-all' }, h('summary', {}, L(`Alle ${P.themen.length} Themen`, `All ${P.themen.length} topics`)),
      h('ol', { class: 'fp-list all' }, P.themen.map(t => h('li', { class: P.done.has(t.s) ? 'done' : '' }, tick(t), h('span', { class: 'fp-n' }, t.n), go(t)))));
    // Tagespaket gerade voll geworden: kurzer Abschluss-Moment (einmal)
    let feiern = false; try { if (feierFach === f.id || sessionStorage.getItem('bm.fpFeier') === f.id) { feiern = heuteFertig; feierFach = null; sessionStorage.removeItem('bm.fpFeier'); } } catch (e) {}
    if (feiern && !matchMedia('(prefers-reduced-motion: reduce)').matches) { heute.classList.add('fp-party'); heute.prepend(h('div', { class: 'fp-burst', 'aria-hidden': 'true' }, ...Array.from({ length: 14 }, (_, i) => h('i', { style: { '--a': (i * 360 / 14) + 'deg', '--d': (60 + (i % 3) * 22) + 'px' } })))); setTimeout(() => heute.classList.remove('fp-party'), 2600); }
    if (feiern) setTimeout(() => toast(L('Tagespaket geschafft. Morgen geht’s entspannt weiter.', 'Today’s set done. Tomorrow continues relaxed.')), 300);
    return h('section', { class: 'fsx-card fp' }, head1, bar, knapp, heute, bald.length ? h('div', { class: 'fp-next' }, ...bald) : null, alle);
  }

  function nowCard(f, x, todayOpen, todayDone, multi, today) {
    if (!x) return h('section', { class: 'fsx-now done' }, h('span', { class: 'fsx-nowi', html: ico('check') }), h('div', {}, h('b', {}, L('Alles aus dem Plan erledigt.', 'Everything in the plan is done.')), h('small', {}, L('Wiederhol mit Karteikarten oder schreib eine Probeklausur.', 'Review with flashcards or take a mock exam.'))));
    const k = KIND[x.t.kind] || KIND.lesson, isToday = x.date <= today;
    const rest = todayOpen.filter(y => y !== x), restMin = rest.reduce((a, y) => a + y.t.minutes, 0);
    const go = `#/app/${x.d.id}/${k.go(x.t)}`;
    return h('section', { class: 'fsx-now' },
      h('div', { class: 'fsx-nowl' }, h('span', { class: 'fsx-nowlab' }, isToday ? (todayDone.length ? L('Weiter geht’s', 'Up next') : L('Jetzt dran', 'Do this now')) : (todayDone.length ? L(`Für heute geschafft · als Nächstes am ${fmt(x.date, { weekday: 'short', day: 'numeric', month: 'short' })}`, `Done for today · next up on ${fmt(x.date, { weekday: 'short', day: 'numeric', month: 'short' })}`) : L(`Heute frei · nächster Lerntag ${fmt(x.date, { weekday: 'short', day: 'numeric', month: 'short' })}`, `Day off · next study day ${fmt(x.date, { weekday: 'short', day: 'numeric', month: 'short' })}`))),
        h('div', { class: 'fsx-nowt' }, h('span', { class: 'fsx-nowi', html: ico(k.ico) }), h('div', {}, h('b', {}, x.t.label || ''), h('small', {}, [minFmt(x.t.minutes), multi ? x.d.name : null].filter(Boolean).join(' · ')))),
        rest.length ? h('p', { class: 'fsx-nowr' }, L(`Danach heute noch ${rest.length} ${rest.length === 1 ? 'Aufgabe' : 'Aufgaben'} · ${minFmt(restMin)}`, `Then ${rest.length} more today · ${minFmt(restMin)}`)) : isToday ? h('p', { class: 'fsx-nowr' }, L('Danach ist dein Tag erledigt.', 'Then you’re done for today.')) : null),
      h('div', { class: 'fsx-nowb' },
        h('a', { class: 'btn primary lg fsx-cta', href: go }, isToday ? L('Los geht’s', 'Let’s go') : L('Trotzdem jetzt lernen', 'Study it now anyway'), h('span', { html: ico('right') })),
        h('button', { class: 'fsx-link', type: 'button', onclick: () => { x.t.done = true; x.t.auto = false; x.t.doneAt = dkey(); save(x.d); draw(); toast(L('Abgehakt.', 'Ticked off.')); } }, h('span', { html: ico('check') }), L('Schon erledigt', 'Already done'))));
  }

  function pathCard(f, planned, all, missing, behind, today) {
    // Kapitel aller Skripte als ein Weg; Datum = geplanter Tag der Lektion
    const rows = []; let chDone = 0, chTotal = 0, current = null;
    for (const d of planned) {
      const chs = d.path?.chapters || [];
      chs.forEach((c, i) => {
        chTotal++; if (c.done) chDone++;
        const les = all.find(x => x.d === d && x.t.kind === 'lesson' && x.t.chapter === i);
        const isDone = c.done || (les && les.t.done);
        const r = { d, c, i, done: isDone, date: les ? les.date : null };
        if (!isDone && !current) { current = r; r.cur = true; }
        rows.push(r);
      });
    }
    chDone = rows.filter(r => r.done).length;
    const mock = all.filter(x => x.t.kind === 'mock').sort((a, b) => a.date < b.date ? -1 : 1)[0];
    const multi = planned.length > 1;
    let lastDoc = null;
    const items = [];
    for (const r of rows) {
      if (multi && r.d !== lastDoc) { items.push(h('div', { class: 'fsx-pdoc' }, h('span', { html: ico(r.d.src === 'bild' ? 'camera' : 'file') }), r.d.name)); lastDoc = r.d; }
      const when = r.done ? L('erledigt', 'done') : r.date ? (r.date <= today ? L('heute', 'today') : fmt(r.date, { weekday: 'short', day: 'numeric', month: 'short' })) : '';
      items.push(h('div', { class: 'fsx-st2' + (r.done ? ' done' : '') + (r.cur ? ' cur' : '') },
        h('span', { class: 'fsx-dot', html: r.done ? ico('check') : '' }),
        h('a', { class: 'fsx-stx', href: `#/app/${r.d.id}/pfad/${r.i}` }, h('b', {}, r.c.title), h('small', {}, when + (r.c.weight === 3 && !r.done ? L(' · klausurwichtig', ' · key for the exam') : ''))),
        r.done ? h('a', { class: 'fsx-mini2', href: `#/app/${r.d.id}/quiz/k${r.i}` }, L('Quiz', 'Quiz')) : h('a', { class: 'fsx-mini2' + (r.cur ? ' on' : ''), href: `#/app/${r.d.id}/pfad/${r.i}` }, r.cur ? L('Starten', 'Start') : L('Öffnen', 'Open'))));
    }
    if (mock) items.push(h('div', { class: 'fsx-st2 goal' + (mock.t.done ? ' done' : '') }, h('span', { class: 'fsx-dot', html: ico(mock.t.done ? 'check' : 'exam') }),
      h('a', { class: 'fsx-stx', href: `#/app/${mock.d.id}/quiz/exam` }, h('b', {}, L('Probeklausur', 'Mock exam')), h('small', {}, mock.t.done ? L('erledigt', 'done') : fmt(mock.date, { weekday: 'short', day: 'numeric', month: 'short' }))), h('span')));
    items.push(h('div', { class: 'fsx-st2 goal exam' }, h('span', { class: 'fsx-dot', html: ico('trophy') }),
      h('div', { class: 'fsx-stx' }, h('b', {}, M.artName(f.klausurArt || 'klausur')), h('small', {}, fmt(f.plan.exam, { weekday: 'long', day: 'numeric', month: 'long' }))), h('span')));
    const status = behind >= 2 ? h('span', { class: 'fsx-stt warn' }, L(`${behind} Aufgaben im Rückstand`, `${behind} tasks behind`)) : h('span', { class: 'fsx-stt ok' }, L('im Plan', 'on track'));
    return h('section', { class: 'fsx-card fsx-path' },
      head(L('Dein Lernpfad', 'Your study path'), null, h('button', { class: 'fsx-link', type: 'button', onclick: () => { editPlan = true; draw(); } }, h('span', { html: ico('tune') }), L('Plan anpassen', 'Adjust plan'))),
      h('div', { class: 'fsx-prog' }, h('div', { class: 'fsx-bar' }, h('i', { style: { width: (chTotal ? Math.round(100 * chDone / chTotal) : 0) + '%' } })),
        h('div', { class: 'fsx-pl' }, h('span', {}, L(`${chDone} von ${chTotal} Kapiteln`, `${chDone} of ${chTotal} chapters`)), status)),
      missing.length ? h('div', { class: 'fsx-note' }, h('span', {}, L(`${missing.length === 1 ? '„' + missing[0].name + '“ ist' : missing.length + ' Skripte sind'} noch nicht im Lernpfad.`, `${missing.length === 1 ? '“' + missing[0].name + '” isn’t' : missing.length + ' sets of slides aren’t'} in the path yet.`)),
        h('button', { class: 'btn sm', type: 'button', onclick: () => { editPlan = true; draw(); } }, L('Aufnehmen', 'Add'))) : null,
      h('div', { class: 'fsx-road' }, items));
  }

  function planForm(f, ds, iso, head) {
    const today = dkey(), prefs = ls.get('tutor.planPrefs', {}) || {};
    const st = { exam: f.plan?.exam > today ? f.plan.exam : iso || addDays(today, 21), weekdays: new Set(f.plan?.weekdays || prefs.weekdays || [1, 2, 3, 4, 5]), minutes: f.plan?.minutes || prefs.minutes || 60 };
    const info = h('div', { class: 'fsx-feas' });
    const upd = () => {
      const n = studyDays(today, st.exam, [...st.weekdays]), need = ds.filter(d => !d.path).length;
      info.replaceChildren(h('b', {}, st.exam > today ? L(`${n} Lerntag${n === 1 ? '' : 'e'} · ${minFmt(n * st.minutes)} Lernzeit bis zur Klausur`, `${n} study day${n === 1 ? '' : 's'} · ${minFmt(n * st.minutes)} until the exam`) : L('Wähl ein Datum nach heute.', 'Pick a date after today.')),
        h('span', {}, need ? L(`Max teilt vorher ${need === 1 ? 'ein Skript' : need + ' Skripte'} in Kapitel (je 2 Einheiten). Der Plan selbst ist kostenlos.`, `Max first splits ${need === 1 ? 'one set of slides' : need + ' sets of slides'} into chapters (2 units each). The plan itself is free.`) : L('Lektionen, Quizze, Karteikarten, Probeklausur – Tag für Tag. Kostenlos.', 'Lessons, quizzes, flashcards, mock exam – day by day. Free.')));
      go.disabled = !(st.exam > today);
    };
    const date = h('input', { type: 'date', class: 'field', value: st.exam, min: addDays(today, 1), 'aria-label': L('Klausurtermin', 'Exam date') });
    date.addEventListener('change', () => { if (/^\d{4}-\d{2}-\d{2}$/.test(date.value)) { st.exam = date.value; upd(); } });
    const wd = h('div', { class: 'fsx-chips' }, WEEK.map(i => h('button', { type: 'button', class: 'chip' + (st.weekdays.has(i) ? ' on' : ''), onclick: e => { if (st.weekdays.has(i)) { if (st.weekdays.size > 1) st.weekdays.delete(i); } else st.weekdays.add(i); e.currentTarget.classList.toggle('on', st.weekdays.has(i)); upd(); } }, wdName(i))));
    const mins = h('div', { class: 'fsx-chips' }, [30, 45, 60, 90, 120].map(m => h('button', { type: 'button', class: 'chip' + (m === st.minutes ? ' on' : ''), onclick: e => { st.minutes = m; mins.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === e.currentTarget)); upd(); } }, minFmt(m))));
    const go = h('button', { class: 'btn primary lg fsx-cta', type: 'button', onclick: () => create() }, h('span', { html: ico('calendar') }), f.plan ? L('Plan aktualisieren', 'Update plan') : L('Lernplan erstellen', 'Create study plan'));
    const box = h('section', { class: 'fsx-card fsx-plan' },
      head(f.plan ? L('Plan anpassen', 'Adjust plan') : L('Dein Lernplan für ' + f.name, 'Your study plan for ' + f.name), L('Drei Angaben – Max verteilt alle Skripte des Fachs auf deine Tage bis zur Klausur.', 'Three answers – Max spreads all slides of this subject across your days until the exam.'),
        f.plan ? h('button', { class: 'fsx-link', type: 'button', onclick: () => { editPlan = false; draw(); } }, L('Abbrechen', 'Cancel')) : null),
      h('div', { class: 'fsx-form' },
        h('label', { class: 'fsx-f' }, h('span', {}, L('Klausur am', 'Exam on')), date),
        h('div', { class: 'fsx-f' }, h('span', {}, L('Lerntage', 'Study days')), wd),
        h('div', { class: 'fsx-f' }, h('span', {}, L('Zeit pro Tag', 'Time per day')), mins)),
      h('div', { class: 'fsx-go2' }, info, go));
    async function create() {
      const opts = { exam: st.exam, weekdays: [...st.weekdays].sort(), minutes: st.minutes };
      ls.set('tutor.planPrefs', { weekdays: opts.weekdays, minutes: opts.minutes });
      const need = ds.filter(d => !d.path);
      if (need.length) {
        const ld = loading(box, need.length === 1 ? L('Ich teile dein Skript in Kapitel …', 'Splitting your slides into chapters …') : L(`Ich teile ${need.length} Skripte in Kapitel …`, `Splitting ${need.length} sets of slides into chapters …`), L(['Lese die Skripte', 'Finde die Kapitel', 'Gewichte für die Klausur', 'Danach plane ich deine Tage'], ['Reading the slides', 'Finding the chapters', 'Weighting for the exam', 'Then I plan your days']), 'path');
        try { for (const d of need) await ld.race(generatePath(d)); ld.stop(); }
        catch (e) { ld.stop(false); draw(); apiError(e, () => create()); return; }
      }
      const ready = ds.filter(d => d.path);
      if (!ready.length) { toast(L('Ich konnte keine Kapitel erkennen.', 'I couldn’t find any chapters.')); draw(); return; }
      if (opts.exam !== f.klausur) setExam(f, opts.exam);
      planDocs(f, ready, opts);
      M.saveFach(f);
      try { window.BM && window.BM.track('Erstellt', 'Fach-Lernplan'); } catch (e) {}
      editPlan = false; draw();
      toast(L('Dein Lernplan steht. Heute geht’s los.', 'Your plan is ready. Let’s start today.'), 3600);
    }
    upd();
    return box;
  }

  // ---------- Werkzeuge: schmale Leiste über alle Skripte des Fachs ----------
  function tools(f, ds) {
    if (!ds.length) return h('span');
    const pick = async (title, path, cand = ds) => {
      if (cand.length === 1) { location.hash = `#/app/${cand[0].id}/${path}`; return; }
      const v = await modal({ title, text: L('Für welches Skript?', 'For which slides?'), actions: [...cand.map(d => ({ label: d.name.length > 40 ? d.name.slice(0, 39) + '…' : d.name, value: d.id })), { label: L('Abbrechen', 'Cancel'), value: null }] });
      if (v) location.hash = `#/app/${v}/${path}`;
    };
    const due = ds.map(d => [d, dueCards(d).length]).sort((a, b) => b[1] - a[1]);
    const dueN = due.reduce((a, x) => a + x[1], 0);
    const mis = ds.filter(d => d.mistakes?.length), misN = mis.reduce((a, d) => a + d.mistakes.length, 0);
    const askMax = () => { ls.set('tutor.room.focus', ds.map(d => d.id)); ls.set('tutor.room.focusAt', Date.now()); ls.set('tutor.attach.room', null); location.hash = '#/app/tutor'; };
    const it = (ic, tone, t, n, on) => h('button', { class: 'fsx-tb', type: 'button', 'data-tone': tone, onclick: on }, h('span', { class: 'fsx-tbi', html: ico(ic) }), h('span', {}, t), n ? h('em', {}, n) : null);
    return h('section', { class: 'fsx-tools2' },
      h('div', { class: 'fsx-sub' }, L('Frei lernen', 'Study freely')),
      h('div', { class: 'fsx-tbar' },
        it('chat', 'yellow', L('Max fragen', 'Ask Max'), null, askMax),
        it('cards', 'blue', L('Karteikarten', 'Flashcards'), dueN || null, () => dueN ? (location.hash = `#/app/${due[0][0].id}/karten`) : pick(L('Karteikarten', 'Flashcards'), 'karten')),
        it('quiz', 'purple', 'Quiz', null, () => pick('Quiz', 'quiz')),
        it('exam', 'pink', L('Probeklausur', 'Mock exam'), null, () => pick(L('Probeklausur', 'Mock exam'), 'quiz/exam')),
        it('brain', 'orange', L('Lernzettel', 'Study sheet'), null, () => pick(L('Lernzettel', 'Study sheet'), 'zettel')),
        it('pod', 'cyan', 'Podcast', null, () => pick('Podcast', 'podcast')),
        misN ? it('refresh', 'red', L('Fehler', 'Mistakes'), misN, () => pick(L('Fehler wiederholen', 'Review mistakes'), 'quiz/fehler', mis)) : null));
  }

  // ---------- Skripte (eingeklappt) ----------
  function scripts(f, ds) {
    if (!ds.length) return h('span');
    const det = h('details', { class: 'fsx-card fsx-docsx' },
      h('summary', {}, h('span', { class: 'fsx-sumt' }, L(`Skripte (${ds.length})`, `Slides (${ds.length})`)), h('span', { class: 'fsx-go', html: ico('down') })),
      h('div', { class: 'fsx-docs' }, ds.map(d => {
        const ch = d.path?.chapters || [], dn = ch.filter(c => c.done).length, r = reife([d]);
        return h('a', { class: 'fsx-doc', href: `#/app/${d.id}/hub` }, h('span', { class: 'fsx-di', html: ico(d.src === 'bild' ? 'camera' : 'file') }),
          h('span', { class: 'fsx-dt' }, h('b', {}, d.name), h('small', {}, [L(`${d.pages.length} ${d.pages.length === 1 ? 'Seite' : 'Seiten'}`, `${d.pages.length} page${d.pages.length === 1 ? '' : 's'}`), ch.length ? L(`${dn}/${ch.length} Kapitel`, `${dn}/${ch.length} chapters`) : null, r.cards ? L(`${r.cards} Karten`, `${r.cards} cards`) : null].filter(Boolean).join(' · '))),
          ch.length ? h('span', { class: 'fsx-mini' }, h('i', { style: { width: Math.round(100 * dn / ch.length) + '%' } })) : null,
          h('span', { class: 'fsx-go', html: ico('right') }));
      }), h('button', { class: 'btn sm fsx-add', type: 'button', onclick: () => editFach(f) }, h('span', { html: ico('plus') }), L('Skript hinzufügen', 'Add slides'))));
    return det;
  }

  const off = M.onMe(() => draw());
  const onVis = () => { if (document.visibilityState === 'visible') draw(); };
  document.addEventListener('visibilitychange', onVis);
  draw();
  if (!FP.themenGeladen()) FP.ladeThemen().then(draw);
  return () => { off(); document.removeEventListener('visibilitychange', onVis); };
}
