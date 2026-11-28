// „Heute“ (Startseite mit Konto): ein Dashboard über die ganze Breite statt Chatfeld.
// Oben Begrüßung mit Max, Serie und Countdown; links der Fahrplan von heute und die Tagesfrage, rechts die drei Tagesziele
// und die Schnellwege. Kein Punktesystem – Fortschritt zeigt sich an echten Dingen (Themen, Tagespaket, Serie).
import { h, ico } from './util.js';
import { L, LOCALE } from './i18n.js';
import * as M from './me.js';
import * as FP from './fahrplan.js';
import * as XP from './xp.js';
import { getNick, nextSpruch } from './nick.js';
import * as SP from './sprueche.js';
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
    { t: L('Tageschallenge lösen', 'Solve the daily challenge'), ok: XP.erledigtHeute('frage'), go: () => { const e = document.querySelector('.fdt'); if (e) { e.scrollIntoView({ behavior: 'smooth', block: 'center' }); e.classList.add('ping'); setTimeout(() => e.classList.remove('ping'), 1200); } } },
    { t: L('Ein Thema an der Tafel lernen', 'Learn one topic on the board'), ok: XP.erledigtHeute('tafel'), go: () => { if (np && np.P.heuteOffen[0]) { FP.fixiere(np.f); location.href = FP.themaHref(np.P.heuteOffen[0], np.f); } else { try { sessionStorage.setItem('tutor.ubTab', 'themen'); } catch (e) {} location.hash = '#/app/ueben'; } } },
    np ? { t: L(`Tagespaket ${np.f.name}`, `Today’s set: ${np.f.name}`), sub: `${np.P.heute.length - np.P.heuteOffen.length} / ${np.P.heute.length}`, ok: !np.P.heuteOffen.length, go: () => { location.hash = '#/app/faecher/' + np.f.id; } }
      : { t: L('Klausur-Fahrplan anlegen', 'Create your exam plan'), sub: L('20 Sekunden', '20 seconds'), ok: false, go: () => import('./startwiz.js').then(m => m.oeffnen()) }
  ];
}

export function heuteSeite({ heute, frage }) {
  const box = h('div', { class: 'hs' });
  let spruch = ''; try { spruch = nextSpruch(); } catch (e) {}
  let zSatz = '', zSatzKey = -1;
  const hero = h('header', { class: 'hs-hero' });
  const ziel = h('section', { class: 'hs-ziele' });
  const kpis = h('div', { class: 'hs-kpis' });
  box.append(hero, kpis, h('div', { class: 'hs-grid' }, h('div', { class: 'hs-main' }, heute, frage), h('aside', { class: 'hs-side' }, ziel, lerntools())));
  let kpiAnim = true;
  // Fortschritt wie auf der Fortschritt-Seite: die 4 gewählten Kennzahlen als farbige Kacheln, die erste mit Wochenstreifen
  const FARBEN = [['#ff9f43', '#e8590c', 'flamme'], ['#5aa2f7', '#1a5fc4'], ['#3fc1c9', '#0e7f8e'], ['#9b7cf0', '#5b3fc4']];
  function zeichneKpis() {
    import('./views/fortschritt.js').then(F => {
      const { p, items } = F.kennzahlen();
      const mon = new Date(); mon.setHours(0, 0, 0, 0); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
      const woche = [...Array(7)].map((_, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); const k = M.dayKey(d); return { an: !!p.days[k], heute: k === M.dayKey() }; });
      kpis.replaceChildren(...items.map((it, i) => { const [a, b] = FARBEN[i % 4];
        const wert = h('b', {}, kpiAnim && !matchMedia('(prefers-reduced-motion: reduce)').matches && typeof it.v === 'number' ? (it.txt.replace(/[\d.,]+/, '0')) : it.txt);
        const el = h('a', { class: 'hs-kpi', href: '#/app/fortschritt', style: { '--a1': a, '--a2': b, '--i': String(i) } },
          h('div', { class: 'hs-kh' }, h('span', { class: 'hs-ki', html: it.k === 'serie' ? FLAMME : ico(it.ic) }), h('span', {}, it.t)),
          wert, h('small', {}, it.sub),
          it.k === 'serie' ? h('div', { class: 'hs-wk' }, woche.map((d, j) => h('i', { class: (d.an ? 'an' : '') + (d.heute ? ' heute' : ''), title: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'][j] }))) : it.bar != null ? h('div', { class: 'hs-kbar' }, h('i', { style: { width: Math.max(3, Math.round(100 * it.bar)) + '%' } })) : null);
        if (kpiAnim && typeof it.v === 'number' && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const t0 = performance.now() + i * 80; const step = t => { if (!wert.isConnected && t - t0 > 2000) return; const x = Math.min(1, Math.max(0, (t - t0) / 900)), e = 1 - Math.pow(1 - x, 3); const v = it.v * e; wert.textContent = it.txt.replace(/[\d.,]+/, (/,/.test(it.txt) ? (Math.round(v * 10) / 10).toLocaleString('de-DE') : String(Math.round(v)))); if (x < 1) requestAnimationFrame(step); else wert.textContent = it.txt; }; requestAnimationFrame(step); }
        return el; }));
      kpiAnim = false;
    }).catch(() => {});
  }
  const draw = () => {
    const nx = naechstes(), se = XP.serie(), q = ziele(nx), fertig = q.filter(x => x.ok).length, alle = fertig === q.length;
    const status = alle ? L('Alles für heute geschafft. Stark.', 'All done for today. Nice.')
      : nx.mitPlan && nx.mitPlan.P.heuteOffen.length ? L(`Heute dran: ${nx.mitPlan.P.heuteOffen.length} ${nx.mitPlan.P.heuteOffen.length === 1 ? 'Thema' : 'Themen'} ${nx.mitPlan.f.name}, ca. ${nx.mitPlan.P.minuten} Min.`, `Today: ${nx.mitPlan.P.heuteOffen.length} topics, about ${nx.mitPlan.P.minuten} min.`)
      : fertig ? L(`Noch ${q.length - fertig} ${q.length - fertig === 1 ? 'Ziel' : 'Ziele'} für heute.`, `${q.length - fertig} goals left today.`)
      : L('Drei kurze Ziele für heute – los geht’s.', 'Three quick goals for today – let’s go.');
    const e = nx.erste, [c1, c2] = e ? (PAL[e.farbe] || PAL.blau) : ['#9b7cf0', '#5b3fc4'];
    const cdS = e ? SP.countdownSatz(tageBis(e.klausur)) : '';
    hero.replaceChildren(
      h('button', { class: 'hs-max', type: 'button', 'aria-label': L('Max – neuer Spruch', 'Max – new line'), onclick: ev => { try { spruch = nextSpruch(); } catch (x) {} const b = hero.querySelector('.hs-sp'); if (b) { b.textContent = spruch; b.animate([{ transform: 'scale(.92)', opacity: .3 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,1.4,.4,1)' }); } ev.currentTarget.animate([{ transform: 'rotate(-10deg)' }, { transform: 'rotate(8deg)' }, { transform: 'none' }], { duration: 420 }); } }, h('img', { src: '/tutor/img/max-face-logo.png', alt: '', width: 76, height: 76 })),
      h('div', { class: 'hs-ht' }, h('h1', {}, gruss()), spruch ? h('p', { class: 'hs-sp' }, spruch) : null, h('p', { class: 'hs-st' }, status + (cdS ? ' ' + cdS : ''))),
      h('div', { class: 'hs-hr' },
        e ? h('a', { class: 'hs-cd', href: '#/app/faecher/' + e.id, style: { '--c1': c1, '--c2': c2 } }, h('b', {}, String(tageBis(e.klausur))), h('span', {}, h('small', {}, tageBis(e.klausur) === 1 ? L('Tag bis', 'day to') : L('Tage bis', 'days to')), h('em', {}, e.name)))
          : h('button', { class: 'hs-cd leer', type: 'button', onclick: () => import('./startwiz.js').then(m => m.oeffnen()) }, h('span', { html: ico('plus') }), h('span', {}, h('small', {}, L('Nächste Klausur', 'Next exam')), h('em', {}, L('eintragen', 'add'))))));
    zeichneKpis();
    if (zSatzKey !== fertig) { zSatz = SP.zieleSatz(fertig, q.length); zSatzKey = fertig; }
    ziel.className = 'hs-ziele' + (alle ? ' voll' : '');
    ziel.replaceChildren(
      h('div', { class: 'hs-zh' }, h('div', {}, h('span', { class: 'hs-eye' }, L('Tagesziele', 'Daily goals')), h('b', {}, zSatz)),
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

// Lerntools als farbige Kacheln (öffnen dieselben Werkzeuge wie früher die Lerntools im Tutor)
export function lerntools() {
  const T = [['board', 'tafel', L('Tafel', 'Board'), L('Max erklärt dir jedes Thema', 'Max explains any topic'), '#5aa2f7', '#1a5fc4'], ['note', 'zettel', L('Lernzettel', 'Study sheet'), L('Alles auf einer Seite', 'All on one page'), '#f7c948', '#d18e06'],
    ['cards', 'karten', L('Karteikarten', 'Flashcards'), L('Bis es sitzt', 'Until it sticks'), '#3fc1c9', '#0e7f8e'], ['quiz', 'quiz', 'Quiz', L('Mit Erklärung', 'Explained'), '#9b7cf0', '#5b3fc4'],
    ['headphones', 'podcast', 'Podcast', L('Zum Anhören', 'To listen to'), '#f47ba0', '#c8336f'], ['path', 'lernpfad', L('Lernpfad', 'Study path'), L('Kapitel für Kapitel', 'Chapter by chapter'), '#7a8cf7', '#3f4fd6']];
  return h('section', { class: 'hs-lt' }, h('div', { class: 'hs-lth' }, h('span', { class: 'hs-eye' }, L('Lerntools', 'Study tools')), h('a', { class: 'hs-ltm', href: '#/app/ueben' }, L('Alle', 'All'), h('span', { html: ico('right') }))),
    h('div', { class: 'hs-ltg' }, T.map(([ic, sk, t, sub, a, b], i) => h('button', { class: 'hs-t', type: 'button', style: { '--a1': a, '--a2': b, '--i': String(i) }, onclick: () => import('./views/tools.js').then(m => m.openStudio(sk)) },
      h('span', { class: 'hs-ti', html: ico(ic) }), h('b', {}, t), h('small', {}, sub)))));
}
