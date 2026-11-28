// „Heute“ (Startseite mit Konto): ein Dashboard über die ganze Breite statt Chatfeld.
// Oben Begrüßung mit Max, Serie und Countdown; links der Fahrplan von heute und die Tagesfrage, rechts die drei Tagesziele
// und die Schnellwege. Kein Punktesystem – Fortschritt zeigt sich an echten Dingen (Themen, Tagespaket, Serie).
import { h, ico } from './util.js';
import { L, LOCALE } from './i18n.js';
import * as M from './me.js';
import * as FP from './fahrplan.js';
import * as XP from './xp.js';
import { getNick } from './nick.js';
import { PAL } from './views/me.js';

const dkey = (d = new Date()) => d.toLocaleDateString('sv-SE');
const FLAMME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1.2 3.4 4.8 5.6 4.8 10.2A4.8 4.8 0 0 1 12 17a4.8 4.8 0 0 1-4.8-4.8c0-1.9.9-3.2 1.9-4.2.2 1.6 1 2.6 2 3 0-3.4-.6-6 .9-9Z" fill="currentColor"/><path d="M12 22a6.5 6.5 0 0 1-6.5-6.5c0-1.2.3-2.2.8-3.1A6.2 6.2 0 0 0 12 19.5a6.2 6.2 0 0 0 5.7-7.1c.5.9.8 1.9.8 3.1A6.5 6.5 0 0 1 12 22Z" fill="currentColor" opacity=".55"/></svg>';

function naechstes() {
  const t = dkey();
  const fs = (M.getMe().faecher || []).filter(f => f.klausur && f.klausur >= t).sort((a, b) => (a.klausur < b.klausur ? -1 : 1));
  const mitPlan = fs.map(f => ({ f, P: (f.docs || []).length ? null : FP.planFuer(f) })).find(x => x.P) || null;
  return { erste: fs[0] || null, mitPlan };
}
const tageBis = iso => Math.round((new Date(iso + 'T00:00') - new Date(dkey() + 'T00:00')) / 864e5);
function gruss() {
  const st = new Date().getHours(), nick = (() => { try { return getNick() || ''; } catch (e) { return ''; } })();
  const g = st < 5 ? L('Gute Nacht', 'Good night') : st < 11 ? L('Guten Morgen', 'Good morning') : st < 17 ? L('Hallo', 'Hi') : L('Guten Abend', 'Good evening');
  return g + (nick ? ', ' + nick : '') + '.';
}

function ziele(nx) {
  const np = nx.mitPlan;
  return [
    { t: L('Tagesfrage beantworten', 'Answer the daily question'), ok: XP.erledigtHeute('frage'), go: () => { const e = document.querySelector('.fdt'); if (e) { e.scrollIntoView({ behavior: 'smooth', block: 'center' }); e.classList.add('ping'); setTimeout(() => e.classList.remove('ping'), 1200); } } },
    { t: L('Ein Thema an der Tafel lernen', 'Learn one topic on the board'), ok: XP.erledigtHeute('tafel'), go: () => { if (np && np.P.heuteOffen[0]) { FP.fixiere(np.f); location.href = FP.themaHref(np.P.heuteOffen[0], np.f); } else { try { sessionStorage.setItem('tutor.ubTab', 'themen'); } catch (e) {} location.hash = '#/app/ueben'; } } },
    np ? { t: L(`Tagespaket ${np.f.name}`, `Today’s set: ${np.f.name}`), sub: `${np.P.heute.length - np.P.heuteOffen.length} / ${np.P.heute.length}`, ok: !np.P.heuteOffen.length, go: () => { location.hash = '#/app/faecher/' + np.f.id; } }
      : { t: L('Klausur-Fahrplan anlegen', 'Create your exam plan'), sub: L('20 Sekunden', '20 seconds'), ok: false, go: () => import('./startwiz.js').then(m => m.oeffnen()) }
  ];
}

export function heuteSeite({ heute, frage }) {
  const box = h('div', { class: 'hs' });
  const hero = h('header', { class: 'hs-hero' });
  const ziel = h('section', { class: 'hs-ziele' });
  box.append(hero, h('div', { class: 'hs-grid' }, h('div', { class: 'hs-main' }, heute, frage), h('aside', { class: 'hs-side' }, ziel, schnellwege())));
  const draw = () => {
    const nx = naechstes(), se = XP.serie(), q = ziele(nx), fertig = q.filter(x => x.ok).length, alle = fertig === q.length;
    const status = alle ? L('Alles für heute geschafft. Stark.', 'All done for today. Nice.')
      : nx.mitPlan && nx.mitPlan.P.heuteOffen.length ? L(`Heute dran: ${nx.mitPlan.P.heuteOffen.length} ${nx.mitPlan.P.heuteOffen.length === 1 ? 'Thema' : 'Themen'} ${nx.mitPlan.f.name}, ca. ${nx.mitPlan.P.minuten} Min.`, `Today: ${nx.mitPlan.P.heuteOffen.length} topics, about ${nx.mitPlan.P.minuten} min.`)
      : fertig ? L(`Noch ${q.length - fertig} ${q.length - fertig === 1 ? 'Ziel' : 'Ziele'} für heute.`, `${q.length - fertig} goals left today.`)
      : L('Drei kurze Ziele für heute – los geht’s.', 'Three quick goals for today – let’s go.');
    const e = nx.erste, [c1, c2] = e ? (PAL[e.farbe] || PAL.blau) : ['#9b7cf0', '#5b3fc4'];
    hero.replaceChildren(
      h('img', { class: 'hs-max', src: '/tutor/img/max-face-logo.png', alt: '', width: 76, height: 76 }),
      h('div', { class: 'hs-ht' }, h('h1', {}, gruss()), h('p', {}, status)),
      h('div', { class: 'hs-hr' },
        h('div', { class: 'hs-fl' + (se.heute ? ' an' : '') + (se.n ? '' : ' null'), title: se.n ? L(`${se.n} Lerntage in Folge`, `${se.n}-day streak`) : L('Lern heute etwas und starte deine Serie', 'Learn something today to start your streak') },
          h('span', { html: FLAMME }), se.n ? h('span', {}, h('b', {}, String(se.n)), h('small', {}, se.n === 1 ? L('Tag Serie', 'day streak') : L('Tage Serie', 'day streak'))) : h('span', {}, h('b', { class: 'klein' }, L('Serie', 'Streak')), h('small', {}, L('heute starten', 'start today')))),
        e ? h('a', { class: 'hs-cd', href: '#/app/faecher/' + e.id, style: { '--c1': c1, '--c2': c2 } }, h('b', {}, String(tageBis(e.klausur))), h('span', {}, h('small', {}, tageBis(e.klausur) === 1 ? L('Tag bis', 'day to') : L('Tage bis', 'days to')), h('em', {}, e.name)))
          : h('button', { class: 'hs-cd leer', type: 'button', onclick: () => import('./startwiz.js').then(m => m.oeffnen()) }, h('span', { html: ico('plus') }), h('span', {}, h('small', {}, L('Nächste Klausur', 'Next exam')), h('em', {}, L('eintragen', 'add'))))));
    ziel.className = 'hs-ziele' + (alle ? ' voll' : '');
    ziel.replaceChildren(
      h('div', { class: 'hs-zh' }, h('div', {}, h('span', { class: 'hs-eye' }, L('Tagesziele', 'Daily goals')), h('b', {}, alle ? L('Alles geschafft', 'All done') : L(`${fertig} von ${q.length} erledigt`, `${fertig} of ${q.length} done`))),
        h('div', { class: 'hs-ring', style: { '--p': String(Math.round(100 * fertig / q.length)) } }, alle ? h('b', { html: ico('check') }) : h('b', {}, `${fertig}/${q.length}`))),
      h('ol', { class: 'hs-q' }, q.map((x, i) => h('li', {}, h('button', { class: 'hs-qi' + (x.ok ? ' ok' : ''), type: 'button', style: { '--i': String(i) }, disabled: x.ok, onclick: x.go },
        h('span', { class: 'hs-qc', html: x.ok ? ico('check') : String(i + 1) }), h('span', { class: 'hs-qt' }, x.t, x.sub && !x.ok ? h('small', {}, x.sub) : null), x.ok ? null : h('span', { class: 'hs-qg', html: ico('right') }))))));
  };
  draw();
  if (!FP.themenGeladen()) FP.ladeThemen().then(draw);
  const onXp = () => { if (box.isConnected) draw(); else removeEventListener('bm:xp', onXp); };
  addEventListener('bm:xp', onXp);
  let sah = false; const off = M.onMe(() => { if (box.isConnected) { sah = true; draw(); } else if (sah) off(); });
  return box;
}

export function schnellwege() {
  const tile = (cls, ic, t, sub, attrs) => h(attrs.for ? 'label' : 'a', Object.assign({ class: 'hs-sw ' + cls }, attrs), h('span', { class: 'hs-swi', html: ico(ic) }), h('span', { class: 'hs-swt' }, h('b', {}, t), h('small', {}, sub)), h('span', { class: 'hs-swg', html: ico('right') }));
  return h('nav', { class: 'hs-sws', 'aria-label': L('Schnellwege', 'Shortcuts') },
    tile('a', 'board', L('Thema an der Tafel', 'Topic on the board'), L('210 Themen, sofort erklärt', '210 topics, explained instantly'), { href: '#/app/ueben', onclick: () => { try { sessionStorage.setItem('tutor.ubTab', 'themen'); } catch (e) {} } }),
    tile('b', 'exam', L('Probeklausur', 'Mock exam'), L('mit Zeit und Punkten', 'timed, with points'), { href: '#/app/ueben', onclick: () => { try { sessionStorage.setItem('tutor.ubTab', 'sim'); } catch (e) {} } }),
    tile('c', 'upload', L('Skript hochladen', 'Upload slides'), L('Max lernt mit deinem Stoff', 'Max learns your material'), { for: 'fileApp' }));
}
