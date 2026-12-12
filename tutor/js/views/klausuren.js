// Meine Klausuren: alle Prüfungen des Semesters an einem Ort.
// Ganz oben die nächste Klausur groß (Countdown, Prüfungsreife, was jetzt dran ist), darunter der Zeitstrahl
// der Klausurphase und alle weiteren Klausuren als Karten. „Klausur anlegen“ ist ein geführtes Fenster:
// Fach, Art, Datum, Wunschnote, Unterlagen – danach geht's direkt auf die Fach-Seite zum Lernplan.
// Ohne Konto: Beispiel-Klausuren zum Ansehen, Anlegen öffnet das Konto-Fenster.
import { h, ico, toast, modal, uid } from '../util.js';
import { L, LOCALE } from '../i18n.js';
import { S } from '../state.js';
import * as M from '../me.js';
import { reife } from '../reife.js';
import { planSummary, dkey } from './plan.js';
import { PAL } from './me.js';
import { getAccount, onAccount } from '../api.js';
import { klSwitch } from '../msswitch.js';
import * as FP from '../fahrplan.js';
import { akResults } from '../lib.js';

const DAY = 864e5;
const dparse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const between = (a, b) => Math.round((dparse(b) - dparse(a)) / DAY);
const addDays = (k, n) => { const d = dparse(k); d.setDate(d.getDate() + n); return dkey(d); };
const fmt = (k, o) => dparse(k).toLocaleDateString(LOCALE, o);
const docById = id => S.list.find(d => d.id === id);
const EXAM = ['klausur', 'test'];
const NOTEN = ['1,0', '1,3', '1,7', '2,0', '2,3', '2,7', '3,0'];
const VORSCHLAG = ['Kostenrechnung', 'Buchführung', 'Investition & Finanzierung', 'Mikroökonomik', 'Makroökonomik', 'Statistik', 'Wirtschaftsmathematik', 'Marketing', 'Bilanzierung', 'Controlling'];
const AUTO = ['blau', 'lila', 'orange', 'petrol', 'pink', 'indigo', 'gruen', 'rot'];

// Semester-Name: Oktober–März Wintersemester, April–September Sommersemester
export function semester(d = new Date()) {
  const y = d.getFullYear(), m = d.getMonth() + 1;
  if (m >= 4 && m <= 9) return L(`Sommersemester ${y}`, `Summer term ${y}`);
  const a = m >= 10 ? y : y - 1;
  return L(`Wintersemester ${a}/${String(a + 1).slice(2)}`, `Winter term ${a}/${String(a + 1).slice(2)}`);
}

// Nächste Klausur/Test je Fach (nur kommende). Für den Countdown oben in der Leiste.
export function nextExam() {
  const today = dkey();
  let best = null;
  for (const f of M.getMe().faecher || []) for (const t of M.termineOf(f)) if (EXAM.includes(t.art || 'klausur') && t.datum >= today && (!best || t.datum < best.t.datum)) best = { f, t };
  return best ? Object.assign(best, { days: between(today, best.t.datum) }) : null;
}

// Alles, was eine Klausur-Karte braucht
function examOf(f, t, today) {
  const ds = (f.docs || []).map(docById).filter(Boolean);
  const days = between(today, t.datum);
  const rf = reife(ds, new Date(t.datum + 'T08:00').getTime());
  const planned = f.plan ? ds.filter(d => d.plan && d.plan.fach === f.id) : [];
  let done = 0, total = 0, expected = 0;
  for (const d of planned) { const p = planSummary(d); if (p) { done += p.done; total += p.total; expected += p.expected; } }
  const behind = Math.max(0, expected - done);
  // Ohne Skripte trägt der Klausur-Fahrplan aus den Lernthemen (siehe fahrplan.js) – kein „Unterlagen fehlen“ als Sackgasse
  const fp = !ds.length ? FP.planFuer(f) : null;
  if (fp) {
    const n = fp.heuteOffen.length, erl = fp.themen.length - fp.offen.length;
    const st = !fp.offen.length ? { k: 'fertig', t: L('Alle Themen durch', 'All topics done'), go: L('Klausurfragen üben', 'Practise exam questions') }
      : !n ? { k: 'fertig', t: L('Heute geschafft', 'Done for today'), go: L('Weiterlernen', 'Keep going') }
      : { k: 'kurs', t: L(`Heute ${n} ${n === 1 ? 'Thema' : 'Themen'} · ca. ${fp.minuten} Min.`, `${n} ${n === 1 ? 'topic' : 'topics'} today · ~${fp.minuten} min`), go: L('Jetzt lernen', 'Study now') };
    const start = n ? fp.heuteOffen[0] : null;   // „Jetzt lernen“ startet direkt das heutige Thema
    if (start) st.go = L('Los: ', 'Go: ') + (start.n.length > 26 ? start.n.slice(0, 25) + '…' : start.n);
    const tt = FP.tempoText(fp, L); if (tt && st.k === 'kurs' && tt.k === 'hinten') st.k = 'hinten';
    if (tt && n) st.t += ' · ' + tt.t;
    return { f, t, ds, days, rf, done: erl, total: fp.themen.length, einheit: L('Themen', 'topics'), fp, st, href: '#/app/faecher/' + f.id, start: start ? FP.themaHref(start, f) : null };
  }
  const st = !ds.length ? { k: 'stoff', t: L('Unterlagen fehlen', 'Material missing'), go: L('Skripte hinzufügen', 'Add slides') }
    : !planned.length || !total ? { k: 'plan', t: L('Noch kein Lernplan', 'No study plan yet'), go: L('Lernplan erstellen', 'Create study plan') }
    : behind ? { k: 'hinten', t: L(`${behind} ${behind === 1 ? 'Einheit' : 'Einheiten'} im Rückstand`, `${behind} ${behind === 1 ? 'unit' : 'units'} behind`), go: L('Aufholen', 'Catch up') }
    : done >= total ? { k: 'fertig', t: L('Plan erledigt', 'Plan done'), go: L('Wiederholen', 'Review') }
    : { k: 'kurs', t: L('Auf Kurs', 'On track'), go: L('Jetzt lernen', 'Study now') };
  return { f, t, ds, days, rf, done, total, st, href: '#/app/faecher/' + f.id };
}

// Beispiel-Klausuren für Gäste (nur Anzeige)
function demo(today) {
  const mk = (name, farbe, icon, d, score, done, total, k) => ({
    demo: true, f: { id: 'demo-' + name, name, farbe, icon, zielnote: k === 'kurs' ? '1,7' : '' }, t: { art: 'klausur', datum: addDays(today, d), zeit: '10:00' }, ds: [1, 2], days: d,
    rf: { hasData: true, score, themen: 12, fest: Math.round(12 * score / 100) }, done, total, href: '',
    st: k === 'kurs' ? { k, t: L('Auf Kurs', 'On track'), go: L('Jetzt lernen', 'Study now') } : { k, t: L('Noch kein Lernplan', 'No study plan yet'), go: L('Lernplan erstellen', 'Create study plan') } });
  return [mk(L('Kostenrechnung', 'Cost accounting'), 'orange', 'calc', 12, 64, 11, 20, 'kurs'), mk(L('Statistik', 'Statistics'), 'lila', 'chart', 26, 18, 0, 0, 'plan'), mk(L('Marketing', 'Marketing'), 'petrol', 'spark', 41, 5, 0, 0, 'plan')];
}

const tone = d => (d <= 7 ? 'hot' : d <= 21 ? 'warm' : 'cool');
const cdLabel = d => (d === 0 ? L('Heute', 'Today') : d === 1 ? L('Morgen', 'Tomorrow') : L(`${d} Tage`, `${d} days`));
const colors = f => PAL[f.farbe] || PAL.blau;
const badge = (f, cls = 'kl-badge') => h('span', { class: cls, style: { '--c1': colors(f)[0], '--c2': colors(f)[1] }, html: f.icon ? ico(f.icon) : '' }, f.icon ? null : (f.kurz || f.name).slice(0, 3).toUpperCase());
const when = x => fmt(x.t.datum, { weekday: 'long', day: 'numeric', month: 'long' }) + (x.t.zeit ? L(` · ${x.t.zeit} Uhr`, ` · ${x.t.zeit}`) : '');

export function render(root, { tab = '' } = {}) {
  kxCss();
  const wrap = h('div', { class: 'view-in kl' });
  root.appendChild(wrap);
  { const sw = klSwitch(tab === 'probe' ? 'probe' : 'klausuren'); if (sw) root.insertBefore(sw, wrap); }
  // Ben 12.12.: Probeklausuren sind ein eigener Reiter (wie Lernen | Bibliothek), „Meine Klausuren“ zeigt nur deine Klausuren
  if (tab === 'probe') { const draw = () => { if (!wrap.isConnected) return; wrap.replaceChildren(probeSec(M.getMe().faecher || [], draw) || h('p', { class: 'kx-meta' }, L('Probeklausuren werden geladen …', 'Loading practice exams …'))); }; const off1 = M.onMe(draw); draw(); return () => off1(); }
  const draw = () => {
    if (!wrap.isConnected) return;
    const today = dkey(), acc = getAccount();
    const me = M.getMe(), fs = me.faecher || [];
    const up = [], past = [], noDate = [];
    for (const f of fs) {
      const ts = M.termineOf(f).filter(t => EXAM.includes(t.art || 'klausur'));
      const next = ts.find(t => t.datum >= today);
      if (next) up.push(examOf(f, next, today));
      else if (ts.length && between(ts[ts.length - 1].datum, today) <= 60) past.push({ f, t: ts[ts.length - 1] });
      else noDate.push(f);
    }
    up.sort((a, b) => a.days - b.days);
    const isDemo = !up.length && !fs.length && !acc;
    const list = isDemo ? demo(today) : up;
    wrap.classList.toggle('kl-demo', isDemo);
    // Ben 12.12.: alles in EINER großen Karte (.kl-one), Bereiche darin nur durch Linien getrennt
    wrap.replaceChildren(head(list, isDemo), h('div', { class: 'kl-one' },
      isDemo ? demoBand() : null,
      list.length ? hero(list[0], isDemo) : empty(),
      list.length > 1 || (list.length && list[0].days > 0) ? line(list, today) : null,
      list.length > 1 ? h('section', { class: 'kl-sec' }, h('h2', { class: 'kx-h2' }, L('Danach', 'After that')), h('div', { class: 'kx-grid' }, ...list.slice(1).map(x => card(x, isDemo)), addCard())) : list.length ? h('div', { class: 'kx-grid' }, addCard()) : null,
      noDate.length ? h('section', { class: 'kl-sec' }, h('h2', { class: 'kl-h2' }, L('Ohne Termin', 'No date yet')), h('div', { class: 'kl-chips' }, ...noDate.map(f => h('button', { class: 'kl-chip', type: 'button', onclick: () => anlegen({ fach: f }) }, badge(f, 'kl-cbadge'), h('span', {}, f.name), h('em', {}, L('Datum eintragen', 'Add date')))))) : null,
      isDemo ? null : probeHinweis(),
      past.length ? h('section', { class: 'kl-sec kl-past' }, h('h2', { class: 'kl-h2' }, L('Geschafft', 'Done')), h('div', { class: 'kl-chips' }, ...past.map(p => h('a', { class: 'kl-chip done', href: '#/app/faecher/' + p.f.id }, h('span', { class: 'kl-ck', html: ico('check') }), h('span', {}, p.f.name), h('em', {}, fmt(p.t.datum, { day: 'numeric', month: 'short' })))))) : null));
  };
  const off1 = M.onMe(() => draw()), off2 = onAccount(() => draw());
  if (!KAT) { KAT = []; fetch('/tutor/altklausuren/katalog.json').then(r => r.json()).then(j => { KAT = j.klausuren || []; draw(); }).catch(() => {}); }   // für „Probeklausur schreiben“ in den Karten
  draw();
  if (!FP.themenGeladen()) FP.ladeThemen().then(draw);
  return () => { off1(); off2(); };
}

// Probeklausuren (bwlmax.de/altklausuren): eigene Ergebnisse und passende Klausuren zum Üben – mit Timer und Note
let KAT = null;
const nrm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
// Kleiner Verweis auf den Reiter „Probeklausuren“ (statt der ganzen Liste auf „Meine Klausuren“)
function probeHinweis() {
  return h('a', { class: 'kx-planb', href: '#/app/klausuren/probe', style: { '--c1': '#f39b52', '--c2': '#c2410c' } },
    h('span', { class: 'kx-pbi', html: ico('exam') }),
    h('span', { class: 'kx-pbt' }, h('b', {}, L('Probeklausuren schreiben', 'Write practice exams')), h('small', {}, L('Komplette Klausuren mit Timer, Punkten und Note – passend zu deinen Fächern.', 'Full exams with timer, points and grade – matching your subjects.'))),
    h('span', { class: 'kx-pbg' }, L('Zu den Probeklausuren', 'To practice exams'), h('span', { html: ico('right') })));
}
function probeSec(fs, again) {
  kxCss();
  if (!KAT) { KAT = []; fetch('/tutor/altklausuren/katalog.json').then(r => r.json()).then(j => { KAT = j.klausuren || []; again(); }).catch(() => {}); }
  if (!KAT.length) return null;
  const res = akResults(), last = new Map(), best = new Map();
  res.forEach(r => { last.set(r.slug, r); const b = best.get(r.slug); if (!b || r.pct > b.pct) best.set(r.slug, r); });
  // Fächer mit Klausurtermin zuerst (passende Probeklausuren), dann der Rest
  const meine = fs.map(f => { const n = nextOf(f); return { f, n }; }).filter(x => x.n).sort((a, b) => a.n.datum < b.n.datum ? -1 : 1);
  const gruppen = new Map(); KAT.forEach(k => { if (!gruppen.has(k.fach)) gruppen.set(k.fach, []); gruppen.get(k.fach).push(k); });
  const zuFach = fach => meine.find(m => passtName(m.f.name, fach));
  const reihen = [...gruppen.entries()].map(([fach, ks]) => ({ fach, ks: ks.sort((a, b) => a.nr - b.nr), m: zuFach(fach) })).sort((a, b) => (!!b.m - !!a.m) || (a.m && b.m ? (a.m.n.datum < b.m.n.datum ? -1 : 1) : 0));
  const geschrieben = new Set(res.map(r => r.slug)).size;
  const besteNote = [...best.values()].filter(r => r.note).sort((a, b) => b.pct - a.pct)[0];
  const today = dkey();
  const reihe = ({ fach, ks, m }) => { const [c1, c2] = ks[0].farbe || ['#8b5cf6', '#5b3fc4'];
    return h('div', { class: 'kx-pr' + (m ? ' passt' : ''), style: { '--c1': c1, '--c2': c2 } },
      h('div', { class: 'kx-prk' }, h('span', { class: 'kx-badge' }, (ks[0].kurz || fach).slice(0, 3).toUpperCase()), h('span', {}, h('b', {}, fach), m ? h('small', { class: 'kx-passt' }, h('span', { html: ico('exam') }), L(`Deine Klausur in ${between(today, m.n.datum)} Tagen`, `Your exam in ${between(today, m.n.datum)} days`)) : h('small', {}, L(`${ks.length} Probeklausuren · je ${ks[0].dauer} Min.`, `${ks.length} practice exams · ${ks[0].dauer} min each`)))),
      h('div', { class: 'kx-prt' }, ...ks.map(k => { const r = best.get(k.slug);
        return h('a', { class: 'kx-pt' + (r ? ' fertig' : ''), href: '/altklausuren/' + k.slug, title: k.themen || '' },
          h('span', { class: 'kx-ptn' }, String(k.nr)),
          h('span', { class: 'kx-ptt' }, h('b', {}, L(`Klausur ${k.nr}`, `Exam ${k.nr}`)), h('small', {}, r ? L(`Note ${r.note} · ${r.sum}/${r.total} P.`, `Grade ${r.note} · ${r.sum}/${r.total} pts`) : (k.themen || '').split(',').slice(1, 3).join(',').trim() || L(`${k.punkte} Punkte`, `${k.punkte} points`))),
          h('span', { class: 'kx-ptg' }, r ? L('Nochmal', 'Again') : L('Starten', 'Start'), h('span', { html: ico('right') }))); }))); };
  const blatt = h('div', { class: 'kx-blatt', 'aria-hidden': 'true' },
    h('div', { class: 'kx-bk' }, h('b', {}, L('Probeklausur', 'Practice exam')), h('span', { class: 'kx-bt' }, h('span', { html: ico('clock') }), '90:00')),
    h('div', { class: 'kx-bz' }, h('i'), h('i', { class: 'k' }), h('i'), h('i', { class: 'm' }), h('i'), h('i', { class: 'k' })),
    h('div', { class: 'kx-bp' }, h('span', {}, L('Aufgabe 2', 'Task 2')), h('b', {}, '18 / 20 P.')),
    h('span', { class: 'kx-stempel' }, h('small', {}, L('Note', 'Grade')), '1,7'));
  return h('section', { class: 'kx-pk', id: 'probeklausuren' },
    h('div', { class: 'kx-pkh' },
      h('div', { class: 'kx-pkt' },
        h('span', { class: 'kx-eye' }, h('span', { html: ico('exam') }), L('Probeklausuren', 'Practice exams')),
        h('h2', {}, L('Schreib die Klausur, bevor sie zählt.', 'Write the exam before it counts.')),
        h('p', {}, L('Komplette Klausuren nach dem Muster echter Uni-Klausuren: Timer, Punkte, Note und Musterlösung. Wenn du hängst, gibt’s zu jeder Teilaufgabe einen Tipp.', 'Full exams modelled on real university exams: timer, points, grade and model answers. Stuck? Every part has a hint.')),
        h('div', { class: 'kx-pks' },
          h('span', {}, h('b', {}, String(KAT.length)), L('Probeklausuren', 'practice exams')),
          h('span', {}, h('b', {}, String(geschrieben)), L('geschrieben', 'written')),
          besteNote ? h('span', {}, h('b', {}, besteNote.note), L('beste Note', 'best grade')) : null),
        h('a', { class: 'kx-pka', href: '/altklausuren' }, L('Alle Probeklausuren ansehen', 'See all practice exams'), h('span', { html: ico('right') }))),
      blatt),
    h('div', { class: 'kx-prs' }, ...reihen.map(reihe)));
}
const passtName = (a, b) => { const x = nrm(a), y = nrm(b); if (!x || !y) return false; const w = y.split(' ')[0]; return x.includes(w) || y.includes(x.split(' ')[0]); };
function probeFuer(name) {
  if (!KAT || !KAT.length) return null;
  const ks = KAT.filter(k => passtName(name, k.fach)).sort((a, b) => a.nr - b.nr); if (!ks.length) return null;
  const done = new Set(akResults().map(r => r.slug));
  return ks.find(k => !done.has(k.slug)) || ks[0];
}

// Gäste: unübersehbar sagen, dass das hier nur ein Beispiel ist – und wie es zu den eigenen Klausuren kommt
function demoBand() {
  return h('div', { class: 'kl-demoband', role: 'note' },
    h('span', { class: 'kl-dbi', html: ico('bulb') }),
    h('div', {}, h('b', {}, L('Das ist ein Beispiel', 'This is an example')), h('p', {}, L('Diese Klausuren sind ausgedacht und zeigen nur, wie dein Semester hier aussieht. Leg deine eigene Klausur an – dann plant Max rückwärts bis zu deinem Termin.', 'These exams are made up and only show how your term looks here. Add your own exam – then Max plans backwards to your date.'))),
    h('button', { class: 'kl-dbgo', type: 'button', onclick: () => anlegen() }, h('span', { html: ico('plus') }), L('Eigene Klausur anlegen', 'Add my own exam')));
}
function head(list, isDemo) {
  const n = list.length;
  const sub = isDemo ? L('So sieht dein Semester aus, sobald deine Klausuren drin sind.', 'This is how your term looks once your exams are in.')
    : n ? L(`${n} ${n === 1 ? 'Klausur' : 'Klausuren'} · die nächste ${list[0].days === 0 ? 'heute' : list[0].days === 1 ? 'morgen' : 'in ' + list[0].days + ' Tagen'}`, `${n} ${n === 1 ? 'exam' : 'exams'} · next one ${list[0].days === 0 ? 'today' : list[0].days === 1 ? 'tomorrow' : 'in ' + list[0].days + ' days'}`)
    : L('Leg deine Klausuren an – Max plant rückwärts bis zum Termin.', 'Add your exams – Max plans backwards to the date.');
  // Ben 12.12.: keine Überschrift mehr auf dem Hintergrund – nur noch der Knopf „Klausur anlegen“
  if (isDemo || document.documentElement.dataset.nv) return isDemo ? null : h('header', { class: 'kl-head kl-head-k' }, h('button', { class: 'kl-new', type: 'button', onclick: () => anlegen() }, h('span', { html: ico('plus') }), L('Klausur anlegen', 'Add exam')));
  return h('header', { class: 'kl-head' },
    h('div', { class: 'kl-ht' }, h('div', { class: 'kl-eyebrow' }, semester()), h('h1', {}, isDemo ? L('Beispiel-Semester', 'Example term') : L('Meine Klausuren', 'My exams')), h('p', {}, sub)),
    isDemo ? null : h('button', { class: 'kl-new', type: 'button', onclick: () => anlegen() }, h('span', { html: ico('plus') }), L('Klausur anlegen', 'Add exam')));
}

function ring(rf, big, fp) {
  const useFp = !(rf && rf.hasData) && fp;
  const p = rf && rf.hasData ? rf.score : useFp ? fp.anteil : 0;
  const lab = useFp ? L('Fahrplan', 'Plan') : L('Prüfungsreife', 'Readiness');
  return h('div', { class: 'kl-ring' + (big ? ' big' : ''), style: { '--p': String(p) }, title: lab },
    h('div', {}, h('b', {}, rf && rf.hasData || useFp ? p + ' %' : '–'), h('small', {}, lab)));
}

function go(x, isDemo) {
  if (isDemo) return anlegen();
  location.hash = x.href;
}

function hero(x, isDemo) {
  kxCss();
  const sub = [x.ds.length ? L(`${x.ds.length} ${x.ds.length === 1 ? 'Skript' : 'Skripte'}`, `${x.ds.length} ${x.ds.length === 1 ? 'set of slides' : 'sets of slides'}`) : null,
    x.rf.themen ? L(`${x.rf.fest} von ${x.rf.themen} Themen sitzen`, `${x.rf.fest} of ${x.rf.themen} topics stick`) : null,
    x.f.zielnote ? L(`Ziel ${x.f.zielnote}`, `Goal ${x.f.zielnote}`) : null].filter(Boolean);
  const pk = isDemo ? null : probeFuer(x.f.name);
  const [c1, c2] = colors(x.f);
  const lernen = () => { if (x.start && !isDemo) { FP.fixiere(x.f); location.href = x.start; return; } go(x, isDemo); };
  return dz(x, isDemo, h('section', { class: 'kx-hero', 'data-tone': tone(x.days), style: { '--c1': c1, '--c2': c2 }, onclick: e => { if (!e.target.closest('button, a')) go(x, isDemo); } },
    isDemo ? h('span', { class: 'kl-demob' }, L('Beispiel', 'Example')) : null,
    h('div', { class: 'kx-cd' }, h('span', { class: 'kx-cdk' }, fmt(x.t.datum, { month: 'short' }).replace('.', '')), h('b', {}, String(x.days)), h('small', {}, x.days === 0 ? L('Heute!', 'Today!') : x.days === 1 ? L('Tag noch', 'day left') : L('Tage noch', 'days left'))),
    h('div', { class: 'kx-mid' },
      h('span', { class: 'kx-eye' }, h('span', { html: ico('exam') }), x.t.art === 'test' ? L('Nächster Test', 'Next test') : L('Nächste Klausur', 'Next exam')),
      h('h2', {}, x.f.name),
      h('p', { class: 'kx-when' }, when(x)),
      h('span', { class: 'kx-pill', 'data-k': x.st.k }, h('i'), x.st.t),
      x.total ? h('div', { class: 'kx-prog' }, h('div', { class: 'kx-bar' }, h('i', { style: { width: Math.max(2, Math.round(100 * x.done / x.total)) + '%' } })), h('small', {}, x.einheit ? L(`${x.done} von ${x.total} Themen im Fahrplan`, `${x.done} of ${x.total} topics in the plan`) : L(`${x.done} von ${x.total} Einheiten`, `${x.done} of ${x.total} units`))) : null,
      sub.length ? h('p', { class: 'kx-meta' }, sub.join(' · ')) : null,
      h('div', { class: 'kx-btns' },
        h('button', { class: 'kx-go', type: 'button', onclick: lernen }, x.st.go, h('span', { html: ico('right') })),
        pk ? h('a', { class: 'kx-pkb', href: '/altklausuren/' + pk.slug }, h('span', { html: ico('clock') }), L(`Probeklausur schreiben · ${pk.dauer} Min.`, `Write a practice exam · ${pk.dauer} min`)) : null)),
    ring(x.rf, true, x.fp), h('span', { class: 'kx-pf', 'aria-hidden': 'true', html: ico('right') })));
}

// Neues Karten-Design (Ben 12.12.2026): große weiße Karten im BWL-Max-Stil, Farbe nur als Akzent (Streifen, Zahlen, Icons, Schatten)
let kxOn = false;
function kxCss() {
  if (kxOn) return; kxOn = true;
  const st = document.createElement('style'); st.textContent = `
.kx-hero{padding-bottom:34px!important;position:relative;overflow:hidden;overflow:clip;isolation:isolate;display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:28px;align-items:center;padding:30px 32px;border-radius:30px;background:var(--panel);border:1.5px solid color-mix(in srgb,var(--c2) 24%,var(--line));box-shadow:0 34px 70px -40px color-mix(in srgb,var(--c2) 80%,transparent);cursor:pointer;margin-bottom:18px}
/* BWL-Max-Karte: kein Farbstreifen, unten rechts heller Halbkreis (wie die Lernen-Karten) */
.kx-hero,.kx-card,.kx-pk{background:radial-gradient(96px at calc(100% - 30px) calc(100% + 4px),color-mix(in srgb,var(--c1) 26%,var(--panel)) 98.5%,transparent 100%) no-repeat,var(--panel)!important;border:1px solid color-mix(in srgb,var(--ink) 7%,transparent)!important;box-shadow:0 1px 2px rgba(20,30,70,.05),0 16px 34px -26px rgba(20,40,110,.4)!important}
.kx-pf{position:absolute;right:18px;bottom:18px;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:var(--c2);color:#fff;box-shadow:0 8px 16px -8px var(--c2)}.kx-pf .ico{width:18px;height:18px}

.kx-cd{display:grid;justify-items:center;align-content:center;width:150px;height:160px;border-radius:26px;background:linear-gradient(170deg,color-mix(in srgb,var(--c1) 14%,var(--panel)),var(--panel));border:1.5px solid color-mix(in srgb,var(--c1) 30%,var(--line));box-shadow:0 18px 30px -22px var(--c2)}
.kx-cdk{font:800 12px/1 var(--sans);letter-spacing:.14em;text-transform:uppercase;color:var(--c2)}
.kx-cd b{font:900 78px/.95 var(--sans);letter-spacing:-.05em;background:linear-gradient(160deg,var(--c1),var(--c2));-webkit-background-clip:text;background-clip:text;color:transparent;margin:6px 0 2px}
.kx-cd small{font:750 13px/1 var(--sans);color:var(--mute)}
.kx-hero[data-tone="hot"] .kx-cd{animation:kxpuls 2.6s ease-in-out infinite}
@keyframes kxpuls{50%{box-shadow:0 18px 34px -16px var(--c2)}}
.kx-mid{min-width:0;display:grid;gap:9px;justify-items:start}
.kx-eye{display:inline-flex;align-items:center;gap:7px;font:800 12.5px/1 var(--sans);letter-spacing:.1em;text-transform:uppercase;color:var(--c2)}
.kx-eye .ico{width:16px;height:16px}
.kx-hero h2{margin:0;font:900 clamp(30px,3.4vw,44px)/1.02 var(--sans);letter-spacing:-.04em;color:var(--ink)}
html:root body .kx-when{margin:0;font:650 15px/1.3 var(--sans);color:var(--mute)}
.kx-pill{display:inline-flex;align-items:center;gap:8px;padding:7px 12px;border-radius:999px;font:750 13px/1.2 var(--sans);background:color-mix(in srgb,var(--c1) 12%,var(--panel));color:color-mix(in srgb,var(--c2) 85%,var(--ink))}
.kx-pill i{width:8px;height:8px;border-radius:50%;background:var(--c2)}
.kx-pill[data-k="fertig"] i{background:#22c55e}.kx-pill[data-k="hinten"] i,.kx-pill[data-k="stoff"] i{background:#f59e0b}
.kx-prog{display:grid;gap:6px;width:min(420px,100%)}
.kx-bar{height:9px;border-radius:9px;background:color-mix(in srgb,var(--c1) 14%,var(--panel));overflow:hidden}
.kx-bar i{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,var(--c1),var(--c2))}
.kx-prog small,.kx-meta{font:650 12.5px/1.3 var(--sans);color:var(--mute);margin:0}
.kx-btns{display:flex;flex-wrap:wrap;gap:10px;margin-top:6px}
.kx-go{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:8px;height:48px;padding:0 20px;border-radius:15px;color:#fff;background:linear-gradient(110deg,var(--c1),var(--c2));font:850 15px/1 var(--sans);box-shadow:0 14px 26px -14px var(--c2);transition:transform .15s;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;box-sizing:border-box}
.kx-go:hover{transform:translateY(-1px)}.kx-go .ico{width:16px;height:16px;flex:none}
.kx-go.sm{height:42px;padding:0 16px;font-size:14px;border-radius:13px}
.kx-pkb{display:inline-flex;align-items:center;gap:8px;height:48px;padding:0 18px;border-radius:15px;border:1.5px solid color-mix(in srgb,#d9601c 35%,var(--line));background:color-mix(in srgb,#d9601c 7%,var(--panel));color:#c2410c;font:800 14.5px/1 var(--sans);text-decoration:none;box-sizing:border-box}
.kx-pkb:hover{border-color:#d9601c;background:color-mix(in srgb,#d9601c 12%,var(--panel))}.kx-pkb .ico{width:16px;height:16px}
:root[data-theme="dark"] .kx-pkb{color:#fdba74}
.kx-hero .kl-ring.big{--c:var(--c2)}
.kx-h2{margin:8px 0 14px;font:900 24px/1.1 var(--sans);letter-spacing:-.03em;color:var(--ink)}
.kx-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:18px}
.kx-card{position:relative;overflow:hidden;overflow:clip;display:grid;gap:12px;align-content:start;padding:26px 24px 22px;border-radius:26px;background:var(--panel);border:1.5px solid color-mix(in srgb,var(--c2) 20%,var(--line));box-shadow:0 26px 50px -36px color-mix(in srgb,var(--c2) 75%,transparent);cursor:pointer;transition:transform .18s,box-shadow .18s;text-align:left}
.kx-card:hover{transform:translateY(-3px);box-shadow:0 30px 56px -34px color-mix(in srgb,var(--c2) 85%,transparent)}
.kx-ct{display:flex;align-items:center;justify-content:space-between;gap:10px}
.kx-badge{display:grid;place-items:center;width:52px;height:52px;border-radius:16px;color:#fff;background:linear-gradient(140deg,var(--c1),var(--c2));font:900 14px/1 var(--sans);letter-spacing:.02em;box-shadow:0 12px 20px -12px var(--c2)}
.kx-badge .ico{width:24px;height:24px}
.kx-cdc{display:inline-flex;align-items:baseline;gap:5px;padding:7px 13px;border-radius:13px;background:color-mix(in srgb,var(--c1) 12%,var(--panel));font:750 13px/1 var(--sans);color:var(--mute)}
.kx-cdc b{font:900 22px/1 var(--sans);color:var(--c2)}
.kx-card h3{margin:4px 0 0;font:900 23px/1.15 var(--sans);letter-spacing:-.03em;color:var(--ink)}
html:root body .kx-card .kx-when{font-size:13.5px}
.kx-rf{display:grid;gap:6px}.kx-rft{display:flex;justify-content:space-between;font:700 12.5px/1 var(--sans);color:var(--mute)}.kx-rft b{color:var(--ink)}
.kx-card .kx-pill{justify-self:start}
.kx-cf{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:4px;padding-right:56px}
.kx-pkl{display:inline-flex;align-items:center;gap:6px;height:42px;padding:0 14px;border-radius:13px;border:1.5px solid color-mix(in srgb,#d9601c 30%,var(--line));color:#c2410c;font:800 13.5px/1 var(--sans);text-decoration:none;box-sizing:border-box}
.kx-pkl:hover{border-color:#d9601c}.kx-pkl .ico{width:15px;height:15px}
:root[data-theme="dark"] .kx-pkl{color:#fdba74}
.kx-add{all:unset;box-sizing:border-box;cursor:pointer;display:grid;place-items:center;align-content:center;gap:8px;min-height:240px;padding:24px;border-radius:26px;border:2px dashed color-mix(in srgb,#d9601c 35%,var(--line));background:color-mix(in srgb,#f39b52 5%,var(--panel));text-align:center;transition:border-color .15s,transform .15s}
.kx-add::before{display:none}
.kx-add:hover{border-color:#d9601c;transform:translateY(-2px)}
.kx-addi{display:grid;place-items:center;width:58px;height:58px;border-radius:50%;color:#fff;background:linear-gradient(140deg,#f39b52,#d9601c);box-shadow:0 14px 24px -14px #d9601c}.kx-addi .ico{width:26px;height:26px}
.kx-add b{font:900 19px/1.2 var(--sans);color:var(--ink)}.kx-add small{font:600 13px/1.4 var(--sans);color:var(--mute);max-width:26ch}
.kx-pk{--c1:#f39b52;--c2:#c2410c;position:relative;overflow:hidden;overflow:clip;isolation:isolate;display:grid;gap:24px;margin:30px 0 22px;padding:32px;border-radius:30px;background:var(--panel);border:1.5px solid color-mix(in srgb,var(--c2) 22%,var(--line));box-shadow:0 34px 70px -42px color-mix(in srgb,var(--c2) 80%,transparent)}

.kx-pkh{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(260px,.9fr);gap:30px;align-items:center}
.kx-pkt{display:grid;gap:12px;justify-items:start}
.kx-pkt h2{margin:0;font:900 clamp(28px,3.2vw,40px)/1.05 var(--sans);letter-spacing:-.04em;color:var(--ink);text-wrap:balance}
.kx-pkt p{margin:0;max-width:58ch;font:550 15.5px/1.55 var(--sans);color:var(--mute)}
.kx-pks{display:flex;flex-wrap:wrap;gap:10px}
.kx-pks span{display:grid;gap:2px;padding:10px 16px;border-radius:16px;background:color-mix(in srgb,var(--c1) 10%,var(--panel));font:700 12px/1.2 var(--sans);color:var(--mute)}
.kx-pks b{font:900 24px/1 var(--sans);color:var(--c2)}
.kx-pka{display:inline-flex;align-items:center;gap:8px;height:50px;padding:0 22px;border-radius:15px;color:#fff;background:linear-gradient(110deg,var(--c1),var(--c2));font:850 15px/1 var(--sans);text-decoration:none;box-shadow:0 14px 26px -14px var(--c2)}
.kx-pka:hover{transform:translateY(-1px)}.kx-pka .ico{width:16px;height:16px}
.kx-blatt{position:relative;justify-self:center;width:min(300px,100%);padding:20px 20px 24px;border-radius:18px;background:#fff;border:1px solid #e5e7eb;box-shadow:0 30px 50px -26px rgba(120,50,10,.35),0 2px 0 #eee;transform:rotate(2.5deg);transition:transform .4s cubic-bezier(.34,1.56,.64,1)}
.kx-pk:hover .kx-blatt{transform:rotate(-1deg) translateY(-4px)}
.kx-bk{display:flex;justify-content:space-between;align-items:center;padding-bottom:12px;border-bottom:2px solid #f1f1f4}
.kx-bk b{font:900 15px/1 var(--sans);color:#111}
.kx-bt{display:inline-flex;align-items:center;gap:5px;padding:6px 9px;border-radius:9px;background:#fff4ec;color:#c2410c;font:800 13px/1 ui-monospace,Menlo,monospace}.kx-bt .ico{width:13px;height:13px}
.kx-bz{display:grid;gap:9px;padding:14px 0}
.kx-bz i{display:block;height:8px;border-radius:8px;background:#eef0f4;width:92%}.kx-bz i.k{width:64%}.kx-bz i.m{width:78%;background:#fde3cf}
.kx-bp{display:flex;align-items:center;gap:10px;padding-right:70px;font:700 12.5px/1 var(--sans);color:#6b7280}
.kx-bp b{padding:6px 9px;border-radius:9px;background:#ecfdf3;color:#15803d;font:800 12.5px/1 var(--sans);white-space:nowrap}
.kx-stempel{position:absolute;right:-18px;bottom:-22px;display:grid;place-items:center;align-content:center;width:84px;height:84px;border-radius:50%;border:3px solid #16a34a;color:#16a34a;background:#fff;font:900 26px/1 var(--sans);transform:rotate(-14deg);box-shadow:0 10px 20px -12px rgba(22,163,74,.6)}
.kx-stempel small{font:800 10px/1 var(--sans);letter-spacing:.1em;text-transform:uppercase}
.kx-prs{display:grid;gap:12px}
.kx-pr{display:grid;grid-template-columns:minmax(220px,.8fr) minmax(0,2fr);gap:16px;align-items:center;padding:14px;border-radius:22px;border:1px solid var(--line);background:var(--panel)}
.kx-pr.passt{border-color:color-mix(in srgb,var(--c2) 40%,var(--line));background:color-mix(in srgb,var(--c1) 6%,var(--panel));box-shadow:0 16px 30px -24px var(--c2)}
.kx-prk{display:flex;align-items:center;gap:12px;min-width:0}
.kx-prk .kx-badge{width:46px;height:46px;border-radius:14px;font-size:13px;flex:none}
.kx-prk b{display:block;font:850 16px/1.2 var(--sans);color:var(--ink)}
.kx-prk small{display:flex;align-items:center;gap:5px;margin-top:3px;font:650 12.5px/1.3 var(--sans);color:var(--mute)}
.kx-prk small.kx-passt{color:#be123c;font-weight:800}.kx-prk small .ico{width:13px;height:13px}
:root[data-theme="dark"] .kx-prk small.kx-passt{color:#fda4af}
.kx-prt{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.kx-pt{display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto auto;gap:4px 10px;align-items:center;padding:12px 14px;border-radius:16px;border:1.5px solid var(--line);background:var(--panel);text-decoration:none;color:inherit;transition:transform .15s,border-color .15s,box-shadow .15s}
.kx-pt:hover{transform:translateY(-2px);border-color:var(--c2);box-shadow:0 14px 24px -18px var(--c2)}
.kx-ptn{grid-row:1/3;display:grid;place-items:center;width:38px;height:38px;border-radius:50%;font:900 16px/1 var(--sans);color:var(--c2);background:color-mix(in srgb,var(--c1) 14%,var(--panel))}
.kx-pt.fertig .kx-ptn{color:#fff;background:linear-gradient(140deg,#4ade80,#16a34a)}
.kx-ptt{min-width:0}.kx-ptt b{display:block;font:800 14.5px/1.2 var(--sans);color:var(--ink)}
.kx-ptt small{display:block;font:600 12px/1.3 var(--sans);color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.kx-ptg{grid-column:2;display:inline-flex;align-items:center;gap:4px;font:800 12.5px/1 var(--sans);color:var(--c2)}.kx-ptg .ico{width:13px;height:13px}
.kx-planb{display:flex;align-items:center;gap:16px;padding:20px 22px;border-radius:24px;background:var(--panel);border:1.5px solid color-mix(in srgb,#d9601c 22%,var(--line));text-decoration:none;color:inherit;box-shadow:0 22px 44px -36px #d9601c;margin-bottom:22px}
.kx-planb:hover{border-color:#d9601c}
.kx-pbi{display:grid;place-items:center;width:52px;height:52px;border-radius:16px;color:#fff;background:linear-gradient(140deg,#f39b52,#d9601c);flex:none}.kx-pbi .ico{width:24px;height:24px}
.kx-pbt{flex:1;min-width:0}.kx-pbt b{display:block;font:850 17px/1.2 var(--sans);color:var(--ink)}.kx-pbt small{display:block;margin-top:4px;font:600 13.5px/1.4 var(--sans);color:var(--mute)}
.kx-pbg{display:inline-flex;align-items:center;gap:6px;height:44px;padding:0 18px;border-radius:13px;color:#fff;background:linear-gradient(110deg,#f39b52,#d9601c);font:800 14px/1 var(--sans);white-space:nowrap}.kx-pbg .ico{width:15px;height:15px}
@media (max-width:980px){.kx-pr{grid-template-columns:1fr}.kx-pkh{grid-template-columns:1fr}.kx-blatt{display:none}}
@media (max-width:760px){.kx-hero{grid-template-columns:auto minmax(0,1fr);padding:22px 18px;gap:16px 18px;border-radius:24px}.kx-cd{width:96px;height:108px;border-radius:20px}.kx-cd b{font-size:50px}.kx-mid{grid-column:1/-1;grid-row:2}.kx-hero h2{font-size:28px}.kx-hero .kl-ring{grid-row:1;grid-column:2;justify-self:end;width:100px;height:100px}.kx-hero .kl-ring b{font-size:20px}
  .kx-btns{width:100%}.kx-go,.kx-pkb{flex:1 1 100%;justify-content:center}
  .kx-grid{grid-template-columns:1fr}.kx-pk{padding:22px 16px;border-radius:24px}.kx-prt{grid-template-columns:1fr}.kx-planb{flex-wrap:wrap}.kx-pbg{width:100%;justify-content:center}}
@media (prefers-reduced-motion:reduce){.kx-hero[data-tone="hot"] .kx-cd{animation:none}}
`; document.head.appendChild(st);
}

// Zeitstrahl: heute bis zur letzten Klausur, jede Klausur ein Punkt
function line(list, today) {
  const last = Math.max(14, list[list.length - 1].days);
  const span = last + Math.max(2, Math.round(last * 0.06));
  const pos = d => (100 * d / span).toFixed(2) + '%';
  // Wochen-Striche
  const ticks = [];
  for (let d = 7; d < span; d += 7) ticks.push(h('i', { class: 'kl-tick', style: { left: pos(d) } }));
  return h('section', { class: 'kl-line', 'aria-label': L('Zeitstrahl Klausurphase', 'Exam timeline') },
    h('div', { class: 'kl-lhead' }, h('h2', { class: 'kl-h2' }, L('Deine Klausurphase', 'Your exam phase')), h('small', {}, L(`${last} Tage bis zur letzten Klausur`, `${last} days to the last exam`))),
    h('div', { class: 'kl-track' },
      h('div', { class: 'kl-rail' }, ...ticks, h('i', { class: 'kl-fill', style: { width: pos(list[0].days) } })),
      h('span', { class: 'kl-today', style: { left: '0%' } }, h('b', {}, L('Heute', 'Today'))),
      ...list.map((x, i) => h('span', { class: 'kl-dot' + (i % 2 ? ' low' : ''), 'data-tone': tone(x.days), style: { left: pos(x.days), '--c1': colors(x.f)[0], '--c2': colors(x.f)[1] }, title: x.f.name },
        h('i'), h('b', {}, x.f.kurz || (x.f.name.length > 16 ? x.f.name.slice(0, 15) + '…' : x.f.name)), h('small', {}, fmt(x.t.datum, { day: 'numeric', month: 'short' }))))));
}

// Dateien auf eine Klausur-Karte ziehen = Lernstoff landet in diesem Fach
function dz(x, isDemo, el) { if (!isDemo && x.f && x.f.id) import('../drop.js').then(DZ => DZ.fachAblage(el, x.f)).catch(() => {}); return el; }
function card(x, isDemo) {
  const pk = isDemo ? null : probeFuer(x.f.name);
  const fpv = !x.rf.hasData && x.fp, v = x.rf.hasData ? x.rf.score : fpv ? x.fp.anteil : 0;
  const lernen = () => { if (x.start && !isDemo) { FP.fixiere(x.f); location.href = x.start; return; } go(x, isDemo); };
  return dz(x, isDemo, h('article', { class: 'kx-card', 'data-tone': tone(x.days), style: { '--c1': colors(x.f)[0], '--c2': colors(x.f)[1] }, onclick: e => { if (!e.target.closest('button, a')) go(x, isDemo); } },
    isDemo ? h('span', { class: 'kl-demob' }, L('Beispiel', 'Example')) : null,
    h('div', { class: 'kx-ct' }, badge(x.f, 'kx-badge'), h('span', { class: 'kx-cdc' }, h('b', {}, String(x.days)), x.days === 1 ? L('Tag', 'day') : L('Tage', 'days'))),
    h('h3', {}, x.f.name),
    h('p', { class: 'kx-when' }, M.artName(x.t.art) + ' · ' + fmt(x.t.datum, { weekday: 'short', day: 'numeric', month: 'short' }) + (x.t.zeit ? ' · ' + x.t.zeit : '') + (x.f.zielnote ? L(` · Ziel ${x.f.zielnote}`, ` · goal ${x.f.zielnote}`) : '')),
    h('div', { class: 'kx-rf' }, h('div', { class: 'kx-rft' }, h('span', {}, fpv ? L('Fahrplan', 'Plan') : L('Prüfungsreife', 'Readiness')), h('b', {}, x.rf.hasData || fpv ? v + ' %' : '–')), h('div', { class: 'kx-bar' }, h('i', { style: { width: Math.max(2, v) + '%' } }))),
    h('span', { class: 'kx-pill', 'data-k': x.st.k }, h('i'), x.st.t),
    h('div', { class: 'kx-cf' }, h('button', { class: 'kx-go sm', type: 'button', onclick: lernen }, x.st.go, h('span', { html: ico('right') })),
      pk ? h('a', { class: 'kx-pkl', href: '/altklausuren/' + pk.slug, title: L('Probeklausur schreiben', 'Write a practice exam') }, h('span', { html: ico('clock') }), L('Probeklausur', 'Practice exam')) : null),
    h('span', { class: 'kx-pf', 'aria-hidden': 'true', html: ico('right') })));
}

// Klausurplan aus dem eigenen Skript (vorher unter „Tools“): Skript wählen, Termin setzen – Max plant jeden Tag
function planBanner() {
  return h('a', { class: 'kx-planb', href: '#/app/tools/plan' },
    h('span', { class: 'kx-pbi', html: ico('calendar') }),
    h('span', { class: 'kx-pbt' }, h('b', {}, L('Klausurplan aus deinem Skript', 'Exam plan from your slides')), h('small', {}, L('Skript rein, Termin wählen – Max verteilt den Stoff auf jeden Tag bis zur Klausur.', 'Add your slides, pick the date – Max spreads the material over every day until the exam.'))),
    h('span', { class: 'kx-pbg' }, L('Plan erstellen', 'Create plan'), h('span', { html: ico('right') })));
}
function addCard() {
  return h('button', { class: 'kx-card kx-add', type: 'button', onclick: () => anlegen() }, h('span', { class: 'kx-addi', html: ico('plus') }), h('b', {}, L('Klausur anlegen', 'Add exam')), h('small', {}, L('Fach, Datum, Wunschnote – fertig. Max plant rückwärts.', 'Subject, date, target grade – done. Max plans backwards.')));
}

// Noch keine Klausur: links in drei Schritten zum Lernplan (Fach antippen öffnet Datum + Zeit pro Tag), rechts eine Vorschau, wie es danach aussieht
function empty() {
  const acc = !!getAccount();
  const wiz = fach => acc || document.documentElement.dataset.nv ? import('../startwiz.js').then(m => m.oeffnen(fach ? { fach } : undefined)) : anlegen();
  const step = (n, t) => h('li', {}, h('b', {}, String(n)), h('span', {}, t));
  const tile = ([n, , ic, fb], k) => h('button', { class: 'e2-t', type: 'button', style: { '--i': String(k), '--t1': (PAL[fb] || PAL.blau)[0], '--t2': (PAL[fb] || PAL.blau)[1] }, onclick: () => wiz(n) }, h('span', { class: 'e2-ti', html: ico(ic) }), h('span', { class: 'e2-tn' }, n), h('span', { class: 'e2-tg', html: ico('right') }));
  // Vorschau: Beispiel, klar als solches beschriftet
  const tage = 23, reife = 64;
  const prev = h('div', { class: 'e2-prev', 'aria-hidden': 'true' },
    h('span', { class: 'e2-pl' }, L('So sieht das danach aus', 'This is what you’ll get')),
    h('div', { class: 'e2-pc' },
      h('div', { class: 'e2-pt' }, h('span', { class: 'e2-pbad', html: ico('calc') }), h('span', {}, h('b', {}, 'Kostenrechnung'), h('small', {}, L('Klausur · Fr., 10:00', 'Exam · Fri, 10:00'))), h('span', { class: 'e2-pex' }, L('Beispiel', 'Example'))),
      h('div', { class: 'e2-pm' },
        h('div', { class: 'e2-cd' }, h('b', {}, String(tage)), h('small', {}, L('Tage', 'days'))),
        h('div', { class: 'e2-ring', style: { '--p': String(reife) } }, h('b', {}, reife + ' %'), h('small', {}, L('bereit', 'ready')))),
      h('div', { class: 'e2-today' }, h('span', { class: 'e2-tdl' }, L('Heute dran', 'Today')), h('b', {}, L('Kapitel 3 · Zuschlagskalkulation', 'Chapter 3 · Overhead costing')), h('small', {}, L('25 Min · 12 Karten · 1 Quiz', '25 min · 12 cards · 1 quiz'))),
      h('div', { class: 'e2-days' }, ...Array.from({ length: 14 }, (_, k) => h('i', { class: k < 4 ? 'ok' : k === 4 ? 'now' : '' })))));
  return h('section', { class: 'kl-e2' },
    h('div', { class: 'e2-l' },
      h('span', { class: 'e2-eye' }, L('In 30 Sekunden zum Lernplan', 'Your study plan in 30 seconds')),
      h('h2', {}, acc ? L('Welche Klausur schreibst du als Nächstes?', 'Which exam is next?') : L('Wann ist deine erste Klausur?', 'When is your first exam?')),
      h('p', {}, L('Fach antippen, Datum wählen – Max rechnet rückwärts, was du jeden Tag lernen musst. Ohne Upload.', 'Tap your subject, pick the date – Max works out backwards what to study each day. No upload.')),
      h('ol', { class: 'e2-steps' }, step(1, L('Fach', 'Subject')), step(2, L('Datum', 'Date')), step(3, L('Plan steht', 'Plan ready'))),
      h('div', { class: 'e2-grid' }, ...FP.FACH_CHIPS.map(tile), h('button', { class: 'e2-t more', type: 'button', onclick: () => anlegen() }, h('span', { class: 'e2-ti', html: ico('plus') }), h('span', { class: 'e2-tn' }, L('Eigenes Fach anlegen', 'Add your own subject')), h('span', { class: 'e2-tg', html: ico('right') }))),
      h('p', { class: 'e2-hint' }, h('span', { html: ico('clock') }), L('Je früher du sie einträgst, desto weniger musst du pro Tag lernen.', 'The earlier you add it, the less you need to study per day.')),
      h('button', { class: 'e2-more', type: 'button', onclick: () => anlegen() }, L('Mit Uhrzeit und Wunschnote anlegen', 'Add with time and target grade'), h('span', { html: ico('right') }))),
    prev);
}

// ---------- Klausur anlegen ----------
export async function anlegen({ fach = null } = {}) {
  if (!getAccount() && !document.documentElement.dataset.nv) {   // Ben 12.12.2026: Klausuren anlegen geht auch ohne Konto (keine KI) – liegt erst im Browser, beim Anmelden im Konto
    const { openAuth } = await import('../account.js');
    const ok = await openAuth({ title: L('Deine Klausuren anlegen – kostenlos', 'Add your exams – free'), registerTitle: L('Deine Klausuren anlegen – kostenlos', 'Add your exams – free'), sub: L('Countdown, Prüfungsreife und Lernplan bis zum Termin. Mit Google in zwei Klicks.', 'Countdown, readiness and a study plan to the date. Two clicks with Google.'), why: 'Klausuren', strong: true });
    if (!ok || !getAccount()) return;
  }
  const today = dkey();
  const fsAll = M.getMe().faecher || [];
  let art = 'klausur', note = (fach && fach.zielnote) || '';
  const name = h('input', { class: 'field kl-fname', value: fach ? fach.name : '', maxlength: 60, placeholder: L('z. B. Kostenrechnung', 'e.g. Cost accounting'), autocomplete: 'off' });
  const pick = n => { name.value = n; name.dispatchEvent(new Event('input')); date.focus(); };
  const own = fsAll.filter(f => !nextOf(f)).map(f => f.name);
  const sugg = h('div', { class: 'kl-sugg' }, ...[...own, ...VORSCHLAG.filter(v => !fsAll.some(f => f.name.toLowerCase() === v.toLowerCase()))].slice(0, 8).map(v => h('button', { type: 'button', class: 'kl-s', onclick: () => pick(v) }, v)));
  const artSeg = h('div', { class: 'kl-seg' }, ...[['klausur', L('Klausur', 'Exam')], ['test', L('Test', 'Test')]].map(([v, t]) => h('button', { type: 'button', class: v === art ? 'on' : '', onclick: e => { art = v; artSeg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === e.currentTarget)); } }, t)));
  const date = h('input', { class: 'field', type: 'date', min: today, value: fach ? '' : '' });
  const zeit = h('input', { class: 'field kl-zeit', type: 'time', step: 900, 'aria-label': L('Uhrzeit (optional)', 'Time (optional)') });
  const quick = h('div', { class: 'kl-sugg' }, ...[[7, L('in 1 Woche', 'in 1 week')], [14, L('in 2 Wochen', 'in 2 weeks')], [28, L('in 4 Wochen', 'in 4 weeks')], [56, L('in 8 Wochen', 'in 8 weeks')]].map(([n, t]) => h('button', { type: 'button', class: 'kl-s', onclick: () => { date.value = addDays(today, n); date.dispatchEvent(new Event('input')); } }, t)));
  const live = h('div', { class: 'kl-live' });
  const drawLive = () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date.value) || date.value < today) { live.replaceChildren(); return; }
    const d = between(today, date.value);
    let wd = 0; for (let k = today; k < date.value; k = addDays(k, 1)) { const g = dparse(k).getDay(); if (g !== 0 && g !== 6) wd++; }
    live.replaceChildren(h('b', {}, cdLabel(d)), h('span', {}, d === 0 ? L('Heute – dann zählt jede Minute.', 'Today – every minute counts.') : L(`bis zur Klausur · ${wd} Lerntage (Mo–Fr)`, `to the exam · ${wd} study days (Mon–Fri)`)));
  };
  date.addEventListener('input', drawLive); date.addEventListener('change', drawLive);
  const noteRow = h('div', { class: 'kl-sugg kl-noten' }, ...[...NOTEN, L('Bestehen', 'Pass')].map(n => h('button', { type: 'button', class: 'kl-s' + (n === note ? ' on' : ''), onclick: e => { note = note === n ? '' : n; noteRow.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === e.currentTarget && !!note)); } }, n)));
  const docs = S.list.filter(d => !d.sample);
  const chosen = new Set(fach ? fach.docs || [] : []);
  const docRow = docs.length ? h('div', { class: 'kl-docs' }, ...docs.slice(0, 24).map(d => { const b = h('button', { type: 'button', class: 'kl-doc' + (chosen.has(d.id) ? ' on' : ''), onclick: () => { chosen.has(d.id) ? chosen.delete(d.id) : chosen.add(d.id); b.classList.toggle('on', chosen.has(d.id)); } }, h('span', { html: ico('file') }), d.name.length > 34 ? d.name.slice(0, 33) + '…' : d.name); return b; })) : null;
  const step = (n, t, ...kids) => h('div', { class: 'kl-step' }, h('div', { class: 'kl-sn' }, String(n)), h('div', { class: 'kl-sb' }, h('label', { class: 'kl-sl' }, t), ...kids));
  const body = h('div', { class: 'kl-form' },
    step(1, L('Welches Fach?', 'Which subject?'), name, sugg),
    step(2, L('Wann ist es so weit?', 'When is it?'), artSeg, h('div', { class: 'kl-dt' }, date, zeit), quick, live),
    step(3, L('Welche Note willst du?', 'What grade are you aiming for?'), noteRow, h('small', { class: 'kl-hint' }, L('Optional. Wer ein Ziel aufschreibt, zieht es eher durch.', 'Optional. Writing down a goal makes you more likely to hit it.'))),
    docRow ? step(4, L('Welche Unterlagen gehören dazu?', 'Which material belongs to it?'), docRow, h('small', { class: 'kl-hint' }, L('Neue Skripte kannst du gleich danach hochladen.', 'You can upload new slides right after.'))) : null);
  const r = await modal({ title: fach ? L(`Klausur: ${fach.name}`, `Exam: ${fach.name}`) : L('Klausur anlegen', 'Add exam'), body, cls: 'kl-modal',
    actions: [{ label: L('Abbrechen', 'Cancel'), value: null }, { label: L('Klausur anlegen', 'Add exam'), value: 'ok', primary: true }],
    onAction: v => {
      if (v !== 'ok') return;
      if (name.value.trim().length < 2) { name.classList.add('bad'); name.focus(); return false; }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date.value) || date.value < today) { date.classList.add('bad'); date.focus(); toast(L('Wann ist die Klausur? Datum fehlt noch.', 'When is the exam? Date is missing.')); return false; }
    } });
  if (r !== 'ok') return;
  const n = name.value.trim().slice(0, 60);
  let f = fach ? M.getMe().faecher.find(x => x.id === fach.id) : M.findFach(n);
  f = f ? JSON.parse(JSON.stringify(f)) : { id: uid(), created: Date.now(), name: n, kurz: '', ects: '', docs: [], farbe: AUTO[[...n].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 0) % AUTO.length] };
  if (!fach && f.name.toLowerCase() !== n.toLowerCase() && !M.getMe().faecher.some(x => x.id === f.id)) f.name = n;
  M.addTerminTo(f, Object.assign({ art, datum: date.value }, zeit.value ? { zeit: zeit.value } : {}));
  if (note) f.zielnote = note;
  const ids = [...chosen];
  if (ids.length) {
    M.updateMe(m => { m.faecher.forEach(x => { if (x.id !== f.id) x.docs = (x.docs || []).filter(id => !ids.includes(id)); }); });
    f.docs = [...new Set([...(f.docs || []), ...ids])];
  }
  M.saveFach(f);
  const d = between(today, date.value);
  toast(d === 0 ? L(`${f.name} ist heute – viel Erfolg!`, `${f.name} is today – good luck!`) : L(`Drin. Noch ${d} ${d === 1 ? 'Tag' : 'Tage'} bis ${f.name} – jetzt den Lernplan bauen.`, `Added. ${d} ${d === 1 ? 'day' : 'days'} to ${f.name} – now build the plan.`), 4200);
  location.hash = '#/app/faecher/' + f.id;
}
function nextOf(f) { const today = dkey(); return M.termineOf(f).find(t => EXAM.includes(t.art || 'klausur') && t.datum >= today) || null; }
