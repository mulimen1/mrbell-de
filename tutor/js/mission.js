// „Heute“ (Startseite mit Konto): oben Max mit Begrüßung und Spruch, daneben der große „Los geht’s“-/„Weiter geht’s“-Knopf;
// darunter die Serie-Karte (Flamme, Verlauf der letzten 7 Tage, Lernzeit/Karten/Trefferquote), dann Fahrplan, Tageschallenge und Lerntools.
import { h, ico } from './util.js';
import { L, LOCALE } from './i18n.js';
import * as M from './me.js';
import * as FP from './fahrplan.js';
import { getNick, nextSpruch } from './nick.js';
import * as SP from './sprueche.js';
import { S } from './state.js';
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

// Weitermachen: nächstes Fahrplan-Thema, sonst das zuletzt benutzte Skript – sonst „Los geht’s“ (Auswahl im Start-Fenster)
function weiter(nx) {
  const np = nx.mitPlan;
  if (np && np.P.heuteOffen.length) { const t = np.P.heuteOffen[0]; return { titel: L('Weiter geht’s', 'Keep going'), sub: t.n, go: () => { FP.fixiere(np.f); location.href = FP.themaHref(t, np.f); } }; }
  try {
    const own = (S && S.list || []).filter(d => !d.sample).sort((a, b) => (b.used || 0) - (a.used || 0));
    if (own[0] && own[0].used && Date.now() - own[0].used < 14 * 864e5) return { titel: L('Fortsetzen', 'Continue'), sub: own[0].name, go: () => { location.hash = '#/app/' + own[0].id + '/hub'; } };
  } catch (e) {}
  return null;
}

export function heuteSeite({ heute, frage }) {
  const box = h('div', { class: 'hs' });
  let spruch = ''; try { spruch = nextSpruch(); } catch (e) {}
  const top = h('header', { class: 'hs-top' });
  const serie = h('section', { class: 'hs-serie' });
  box.append(top, serie, h('div', { class: 'hs-grid' }, h('div', { class: 'hs-main' }, heute, frage), h('aside', { class: 'hs-side' }, lerntools())));
  const los = () => import('./startwiz.js').then(m => m.oeffnen({ los: true }));
  let anim = true;
  const draw = () => {
    const nx = naechstes(), w = weiter(nx), e = nx.erste;
    const cdS = e ? SP.countdownSatz(tageBis(e.klausur)) : '';
    top.replaceChildren(
      h('button', { class: 'hs-max', type: 'button', 'aria-label': L('Max – neuer Spruch', 'Max – new line'), onclick: ev => { try { spruch = nextSpruch(); } catch (x) {} const b = top.querySelector('.hs-sp'); if (b) { b.textContent = spruch; b.animate([{ transform: 'scale(.92)', opacity: .3 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,1.4,.4,1)' }); } ev.currentTarget.animate([{ transform: 'rotate(-10deg)' }, { transform: 'rotate(8deg)' }, { transform: 'none' }], { duration: 420 }); } }, h('img', { src: '/tutor/img/max-face-logo.png', alt: '', width: 64, height: 64 })),
      h('div', { class: 'hs-ht' }, h('h1', {}, gruss()), spruch ? h('p', { class: 'hs-sp' }, spruch + (cdS ? ' ' + cdS : '')) : null),
      h('div', { class: 'hs-cta' },
        w ? h('button', { class: 'hs-los weiter', type: 'button', onclick: w.go }, h('span', { class: 'hs-lbt' }, h('b', {}, w.titel), h('small', {}, w.sub)), h('span', { class: 'hs-lp', html: ico('play') }))
          : h('button', { class: 'hs-los', type: 'button', onclick: los }, h('span', { class: 'hs-lbt' }, h('b', {}, L('Los geht’s', 'Let’s go')), h('small', {}, L('Stoff reinziehen, Fach wählen, loslegen', 'Drop your material, pick a subject, go'))), h('span', { class: 'hs-lp', html: ico('play') })),
        w ? h('button', { class: 'hs-anders', type: 'button', onclick: los }, L('oder etwas anderes', 'or something else')) : null));
    zeichneSerie(e);
  };
  // Serie-Karte: Flamme + Wochenstreifen, Verlauf der letzten 7 Tage, daneben Lernzeit, Karten, Trefferquote
  function zeichneSerie(e) {
    import('./views/fortschritt.js').then(F => {
      const { p, items } = F.kennzahlen();
      const by = k => items.find(x => x.k === k);
      const tage = [...Array(7)].map((_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (6 - i)); const k = M.dayKey(d); return { k, m: p.days[k] || 0, lab: d.toLocaleDateString(LOCALE, { weekday: 'short' }).replace('.', ''), heute: i === 6 }; });
      const max = Math.max(30, ...tage.map(x => x.m));
      const W = 560, H = 140, X = i => 20 + i * ((W - 40) / 6), Y = m => H - 22 - (m / max) * (H - 46);
      const pts = tage.map((x, i) => [X(i), Y(x.m)]);
      const linie = pts.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join(' ');
      const flaeche = linie + ` L ${X(6)} ${H - 22} L ${X(0)} ${H - 22} Z`;
      const svg = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="hsg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
        <path d="${flaeche}" fill="url(#hsg)"/><path class="hs-ln" d="${linie}" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/>
        ${pts.map((q, i) => `<circle cx="${q[0]}" cy="${q[1]}" r="${tage[i].heute ? 6.5 : 4.5}" fill="${tage[i].m ? '#fff' : 'rgba(255,255,255,.45)'}" ${tage[i].heute ? 'stroke="rgba(255,255,255,.45)" stroke-width="6"' : ''}/>`).join('')}
        ${tage.map((x, i) => `<text x="${X(i)}" y="${H - 4}" text-anchor="middle">${x.lab}</text>`).join('')}</svg>`;
      const st = by('serie') || { txt: String(p.st), sub: '' };
      const mini = ['woche', 'karten', 'quote'].map(k => by(k)).filter(Boolean);
      serie.replaceChildren(
        h('a', { class: 'hs-sl', href: '#/app/fortschritt' },
          h('span', { class: 'hs-fl2' + (p.st ? '' : ' aus'), html: FLAMME }),
          h('div', {}, h('b', { class: 'hs-sn' }, String(p.st)), h('span', { class: 'hs-sx' }, p.st === 1 ? L('Tag Serie', 'day streak') : L('Tage Serie', 'day streak')), h('small', {}, st.sub))),
        h('div', { class: 'hs-chart' }, h('div', { class: 'hs-ch' }, h('b', {}, L('Deine letzten 7 Tage', 'Your last 7 days')), h('small', {}, L(`${tage.filter(x => x.m).length} von 7 Tagen gelernt`, `${tage.filter(x => x.m).length} of 7 days studied`))), h('div', { class: 'hs-svg', html: svg })),
        h('div', { class: 'hs-mini' }, mini.map(m => h('a', { class: 'hs-m', href: '#/app/fortschritt' }, h('span', { class: 'hs-mi', html: ico(m.ic) }), h('span', {}, h('b', {}, m.txt), h('small', {}, m.t)), m.bar != null ? h('i', { class: 'hs-mb' }, h('i', { style: { width: Math.max(4, Math.round(100 * m.bar)) + '%' } })) : null))));
      if (anim && !matchMedia('(prefers-reduced-motion: reduce)').matches) { serie.classList.add('anim'); const n = serie.querySelector('.hs-sn'), ziel = p.st, t0 = performance.now(); const step = t => { const x = Math.min(1, (t - t0) / 900); n.textContent = String(Math.round(ziel * (1 - Math.pow(1 - x, 3)))); if (x < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
      anim = false;
    }).catch(() => {});
  }
  draw();
  if (!FP.themenGeladen()) FP.ladeThemen().then(draw);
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
