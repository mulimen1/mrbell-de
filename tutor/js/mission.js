// „Heute“ (Startseite mit Konto): oben Max mit Begrüßung und Spruch, daneben der große „Los geht’s“-/„Weiter geht’s“-Knopf;
// darunter die Serie-Karte (Flamme, Verlauf der letzten 7 Tage, Lernzeit/Karten/Trefferquote), dann Fahrplan, Tageschallenge und Lerntools.
import { h, ico } from './util.js';
import { L, LOCALE } from './i18n.js';
import * as M from './me.js';
import * as FP from './fahrplan.js';
import { getNick, nextSpruch } from './nick.js';
import * as SP from './sprueche.js';
import { S, onChange } from './state.js';
import { reife } from './reife.js';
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

const schoen = n => String(n || '').replace(/\.(pdf|pptx?|docx?|txt|key|odp)$/i, '').replace(/[{}\[\]]/g, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();
// Weitermachen: nächstes Fahrplan-Thema, sonst das zuletzt benutzte Skript – sonst „Los geht’s“ (Auswahl im Start-Fenster)
function weiter(nx) {
  const np = nx.mitPlan;
  if (np && np.P.heuteOffen.length) { const t = np.P.heuteOffen[0]; return { titel: L('Weiter geht’s', 'Keep going'), sub: t.n, go: () => { FP.fixiere(np.f); location.href = FP.themaHref(t, np.f); } }; }
  try {
    const own = (S && S.list || []).filter(d => !d.sample).sort((a, b) => (b.used || 0) - (a.used || 0));
    if (own[0] && own[0].used && Date.now() - own[0].used < 14 * 864e5) return { titel: L('Fortsetzen', 'Continue'), sub: schoen(own[0].name), go: () => { location.hash = '#/app/' + own[0].id + '/hub'; } };
  } catch (e) {}
  return null;
}

export function heuteSeite({ heute, frage }) {
  const box = h('div', { class: 'hs' });
  let spruch = ''; try { spruch = nextSpruch(); } catch (e) {}
  const top = h('header', { class: 'hs-top' });
  const serie = h('section', { class: 'hs-sk' });
  const faecher = h('section', { class: 'hf' }), zuletzt = h('section', { class: 'hz' });
  box.append(top, serie, faecher, h('div', { class: 'hs-grid' }, h('div', { class: 'hs-main' }, heute, frage), h('aside', { class: 'hs-side' }, zuletzt)), lerntools());
  zeichneFaecher(faecher); zeichneZuletzt(zuletzt);
  { let sah2 = false; const off2 = onChange(() => { if (box.isConnected) { sah2 = true; zeichneZuletzt(zuletzt); zeichneFaecher(faecher); } else if (sah2) off2(); }); }
  const los = () => import('./startwiz.js').then(m => m.oeffnen({ los: true }));
  let anim = true;
  const draw = () => {
    const nx = naechstes(), w = weiter(nx), e = nx.erste;
    const cdS = e ? SP.countdownSatz(tageBis(e.klausur)) : '';
    top.replaceChildren(
      h('button', { class: 'hs-max', type: 'button', 'aria-label': L('Max – neuer Spruch', 'Max – new line'), onclick: ev => { try { spruch = nextSpruch(); } catch (x) {} const b = top.querySelector('.hs-sp'); if (b) { b.textContent = spruch; b.animate([{ transform: 'scale(.92)', opacity: .3 }, { transform: 'none', opacity: 1 }], { duration: 320, easing: 'cubic-bezier(.2,1.4,.4,1)' }); } ev.currentTarget.animate([{ transform: 'rotate(-10deg)' }, { transform: 'rotate(8deg)' }, { transform: 'none' }], { duration: 420 }); } }, h('img', { src: '/tutor/img/max-face-logo.png', alt: '', width: 64, height: 64 })),
      h('div', { class: 'hs-ht' }, h('h1', {}, gruss()), spruch ? h('p', { class: 'hs-sp' }, spruch + (cdS ? ' ' + cdS : '')) : null),
      h('div', { class: 'hx-cw' },
        h('button', { class: 'hx-cta' + (w ? ' w' : ''), type: 'button', onclick: w ? w.go : los },
          h('span', { class: 'hx-ct' }, h('b', {}, w ? w.titel : L('Los geht’s', 'Let’s go')), h('small', {}, w ? w.sub : L('Stoff reinziehen, Fach wählen, loslegen', 'Drop your material, pick a subject, go'))),
          h('span', { class: 'hx-cp', html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" fill="currentColor"/></svg>' })),
        w ? h('button', { class: 'hx-alt', type: 'button', onclick: los }, L('oder etwas anderes', 'or something else')) : null));
    zeichneSerie(e);
  };
  // Serie-Karte: Flamme + Wochenstreifen, Verlauf der letzten 7 Tage, daneben Lernzeit, Karten, Trefferquote
  function zeichneSerie(e) {
    import('./views/fortschritt.js').then(F => {
      const { p, items } = F.kennzahlen();
      const by = k => items.find(x => x.k === k);
      const tage = [...Array(7)].map((_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (6 - i)); const k = M.dayKey(d); return { k, m: p.days[k] || 0, lab: d.toLocaleDateString(LOCALE, { weekday: 'short' }).replace('.', ''), heute: i === 6 }; });
      const max = Math.max(20, ...tage.map(x => x.m)) * 1.18;
      const W = 720, H = 230, L0 = 14, R0 = 14, T0 = 34, B0 = 34;
      const X = i => L0 + i * ((W - L0 - R0) / 6), Y = m => T0 + (H - T0 - B0) * (1 - m / max);
      const pts = tage.map((x, i) => [X(i), Y(x.m)]);
      // weiche Kurve (Catmull-Rom → Bézier), ohne über die Nulllinie zu schwingen
      const yMax = H - B0;
      let kurve = `M ${pts[0][0]} ${pts[0][1]}`;
      for (let i = 0; i < pts.length - 1; i++) { const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2; const c1 = [p1[0] + (p2[0] - p0[0]) / 6, Math.min(yMax, p1[1] + (p2[1] - p0[1]) / 6)], c2 = [p2[0] - (p3[0] - p1[0]) / 6, Math.min(yMax, p2[1] - (p3[1] - p1[1]) / 6)]; kurve += ` C ${c1[0].toFixed(1)} ${c1[1].toFixed(1)}, ${c2[0].toFixed(1)} ${c2[1].toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`; }
      const flaeche = kurve + ` L ${X(6)} ${yMax} L ${X(0)} ${yMax} Z`;
      const fmt = m => m >= 60 ? (Math.round(m / 6) / 10).toLocaleString(LOCALE) + ' h' : m + ' Min.';
      const gitter = [0.25, 0.5, 0.75].map(f => `<line x1="${L0}" x2="${W - R0}" y1="${(T0 + (H - T0 - B0) * f).toFixed(1)}" y2="${(T0 + (H - T0 - B0) * f).toFixed(1)}"/>`).join('');
      const svg = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">
        <defs>
          <linearGradient id="skA" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#2f7cf6" stop-opacity=".28"/><stop offset="1" stop-color="#2f7cf6" stop-opacity="0"/></linearGradient>
          <linearGradient id="skL" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#5aa2f7"/><stop offset=".6" stop-color="#2f7cf6"/><stop offset="1" stop-color="#6a5cf0"/></linearGradient>
          <filter id="skG" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        </defs>
        <g class="sk-grid">${gitter}<line class="base" x1="${L0}" x2="${W - R0}" y1="${yMax}" y2="${yMax}"/></g>
        <path class="sk-area" d="${flaeche}" fill="url(#skA)"/>
        <path class="sk-line" d="${kurve}" fill="none" stroke="url(#skL)" stroke-width="4" stroke-linecap="round" filter="url(#skG)" pathLength="1"/>
        ${pts.map((q, i) => `<g class="sk-pt${tage[i].heute ? ' heute' : ''}${tage[i].m ? ' an' : ''}" style="--i:${i}">${tage[i].heute ? `<circle class="sk-puls" cx="${q[0]}" cy="${q[1]}" r="9"/>` : ''}<circle cx="${q[0]}" cy="${q[1]}" r="${tage[i].heute ? 7 : 5}"/>${tage[i].m ? `<text class="sk-val" x="${i === 6 ? q[0] - 4 : i === 0 ? q[0] + 4 : q[0]}" y="${q[1] - 16}" text-anchor="${i === 6 ? 'end' : i === 0 ? 'start' : 'middle'}">${fmt(tage[i].m)}</text>` : ''}</g>`).join('')}
        ${tage.map((x, i) => `<text class="sk-lab${x.heute ? ' heute' : ''}" x="${X(i)}" y="${H - 8}" text-anchor="middle">${x.heute ? L('Heute', 'Today') : x.lab}</text>`).join('')}
      </svg>`;
      const st = by('serie') || { sub: '' };
      const mini = ['woche', 'karten', 'quote'].map(k => by(k)).filter(Boolean);
      const wochenTage = (() => { const mon = new Date(); mon.setHours(0, 0, 0, 0); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7)); return [...Array(7)].map((_, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); const k = M.dayKey(d); return { an: !!p.days[k], heute: k === M.dayKey(), lab: ['M', 'D', 'M', 'D', 'F', 'S', 'S'][i] }; }); })();
      const zahl = (v, txt) => h('b', { 'data-v': String(v), 'data-t': txt }, txt);
      serie.replaceChildren(
        h('a', { class: 'sk-streak', href: '#/app/fortschritt' },
          h('div', { class: 'sk-fl' + (p.st ? '' : ' aus') }, h('span', { html: FLAMME })),
          h('div', { class: 'sk-sv' }, zahl(p.st, String(p.st)), h('span', {}, p.st === 1 ? L('Tag Serie', 'day streak') : L('Tage Serie', 'day streak')), h('small', {}, st.sub)),
          h('div', { class: 'sk-wk' }, wochenTage.map((d, i) => h('span', { class: (d.an ? 'an' : '') + (d.heute ? ' heute' : ''), style: { '--i': String(i) } }, h('i'), h('small', {}, d.lab))))),
        h('div', { class: 'sk-chart' }, h('div', { class: 'sk-ch' }, h('div', {}, h('span', { class: 'sk-eye' }, L('Aktivität', 'Activity')), h('b', {}, L('Deine letzten 7 Tage', 'Your last 7 days'))), h('span', { class: 'sk-pill' }, h('i'), L(`${tage.filter(x => x.m).length}/7 Tage aktiv`, `${tage.filter(x => x.m).length}/7 days active`))), h('div', { class: 'sk-svg', html: svg })),
        h('div', { class: 'sk-mini' }, mini.map((m, i) => h('a', { class: 'sk-m', href: '#/app/fortschritt', style: { '--i': String(i) } }, h('span', { class: 'sk-mi', html: ico(m.ic) }), h('span', { class: 'sk-mt' }, zahl(m.v, m.txt), h('small', {}, m.t)), m.bar != null ? h('span', { class: 'sk-mb' }, h('i', { style: { '--w': Math.max(3, Math.round(100 * m.bar)) + '%' } })) : null))));
      if (anim && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        serie.classList.remove('anim'); void serie.offsetWidth; serie.classList.add('anim'); setTimeout(() => serie.classList.remove('anim'), 2600);
        serie.querySelectorAll('b[data-v]').forEach((b, j) => { const ziel = +b.dataset.v, txt = b.dataset.t; if (!isFinite(ziel) || !ziel) return; const t0 = performance.now() + 150 + j * 90; const step = t => { const x = Math.min(1, Math.max(0, (t - t0) / 1000)), e = 1 - Math.pow(1 - x, 4), v = ziel * e; b.textContent = txt.replace(/[\d.,]+/, /,/.test(txt) ? (Math.round(v * 10) / 10).toLocaleString(LOCALE) : String(Math.round(v))); if (x < 1) requestAnimationFrame(step); else b.textContent = txt; }; requestAnimationFrame(step); });
      } else serie.classList.add('fertig');
      anim = false;
    }).catch(() => {});
  }
  draw();
  if (!FP.themenGeladen()) FP.ladeThemen().then(draw);
  let sah = false; const off = M.onMe(() => { if (box.isConnected) { sah = true; draw(); zeichneFaecher(faecher); } else if (sah) off(); });
  return box;
}

// Lerntools als farbige Kacheln (öffnen dieselben Werkzeuge wie früher die Lerntools im Tutor)
export function lerntools({ gast = false } = {}) {
  const T = [['board', 'tafel', L('Tafel', 'Board'), L('Max erklärt dein Thema', 'Max explains your topic'), '#5aa2f7', '#1a5fc4'], ['note', 'zettel', L('Lernzettel', 'Study sheet'), L('Alles auf einer Seite', 'All on one page'), '#f7c948', '#d18e06'],
    ['cards', 'karten', L('Karteikarten', 'Flashcards'), L('Bis es sitzt', 'Until it sticks'), '#3fc1c9', '#0e7f8e'], ['quiz', 'quiz', 'Quiz', L('Klausurfragen mit Erklärung', 'Exam questions explained'), '#9b7cf0', '#5b3fc4'],
    ['headphones', 'podcast', 'Podcast', L('Dein Stoff zum Anhören', 'Your material as audio'), '#f47ba0', '#c8336f'], ['path', 'lernpfad', L('Lernpfad', 'Study path'), L('Kapitel für Kapitel', 'Chapter by chapter'), '#7a8cf7', '#3f4fd6']];
  const auf = sk => gast ? import('./account.js').then(m => m.openAuth({ registerTitle: L('Kostenlos starten', 'Start for free'), why: 'Lerntool' })) : import('./views/tools.js').then(m => m.openStudio(sk));
  return h('section', { class: 'hl' },
    h('div', { class: 'hl-h' }, h('div', {}, h('span', { class: 'sk-eye' }, L('Lerntools', 'Study tools')), h('b', {}, gast ? L('Alles entsteht aus deinem eigenen Stoff', 'Everything is built from your own material') : L('Aus deinem Stoff machen', 'Make from your material'))), gast ? null : h('a', { class: 'hl-all', href: '#/app/ueben' }, L('Alle Lernbereiche', 'All study areas'), h('span', { html: ico('right') }))),
    h('div', { class: 'hl-g' }, T.map(([ic, sk, t, sub, a, b], i) => h('button', { class: 'hl-t', type: 'button', style: { '--a1': a, '--a2': b, '--i': String(i) }, onclick: () => auf(sk) },
      h('span', { class: 'hl-i', html: ico(ic) }), h('b', {}, t), h('small', {}, sub)))));
}

// Deine Fächer: eine Karte pro Fach – Countdown, Stand, Skripte; Dateien direkt draufziehen
function zeichneFaecher(el) {
  const fs = (M.getMe().faecher || []).slice().sort((a, b) => (a.klausur || '9') < (b.klausur || '9') ? -1 : 1);
  if (!fs.length) { el.replaceChildren(); el.hidden = true; return; }
  el.hidden = false;
  const byId = id => S.list.find(d => d.id === id);
  const karten = fs.slice(0, 6).map((f, i) => {
    const [c1, c2] = PAL[f.farbe] || PAL.blau;
    const ds = (f.docs || []).map(byId).filter(Boolean);
    const t = f.klausur && f.klausur >= dkey() ? tageBis(f.klausur) : null;
    let pct = null, lab = '';
    if (ds.length) { const r = reife(ds, f.klausur ? new Date(f.klausur + 'T08:00').getTime() : 0); if (r.hasData) { pct = r.score; lab = L('Prüfungsreife', 'Readiness'); } }
    if (pct == null) { const P = FP.planFuer(f); if (P) { pct = P.anteil; lab = L('Fahrplan', 'Plan'); } }
    const ring = h('span', { class: 'hf-ring', style: { '--p': String(pct || 0), '--c1': c1, '--c2': c2 } }, h('b', {}, pct == null ? '–' : pct + '%'));
    const card = h('a', { class: 'hf-c', href: '#/app/faecher/' + f.id, style: { '--c1': c1, '--c2': c2, '--i': String(i) } },
      h('div', { class: 'hf-top' }, h('span', { class: 'hf-dot' }), h('b', {}, f.name), ring),
      h('div', { class: 'hf-cd' }, t == null ? h('small', {}, L('Kein Termin', 'No date')) : [h('strong', {}, String(t)), h('small', {}, t === 1 ? L('Tag bis zur Klausur', 'day to the exam') : L('Tage bis zur Klausur', 'days to the exam'))]),
      h('div', { class: 'hf-ft' }, h('span', { class: 'hf-docs' + (ds.length ? '' : ' leer') }, h('span', { html: ico(ds.length ? 'file' : 'upload') }), ds.length ? L(`${ds.length} ${ds.length === 1 ? 'Skript' : 'Skripte'}`, `${ds.length} files`) : L('Skript reinziehen', 'Drop your slides')), pct != null ? h('small', {}, lab) : null));
    import('./drop.js').then(DZ => DZ.fachAblage(card, f)).catch(() => {});
    return card;
  });
  el.replaceChildren(
    h('div', { class: 'hl-h' }, h('div', {}, h('span', { class: 'sk-eye' }, L('Deine Fächer', 'Your subjects')), h('b', {}, L('Zieh dein Skript direkt auf ein Fach', 'Drop your slides right onto a subject'))), h('a', { class: 'hl-all', href: '#/app/klausuren' }, L('Alle Klausuren', 'All exams'), h('span', { html: ico('right') }))),
    h('div', { class: 'hf-g' }, ...karten, h('button', { class: 'hf-c hf-neu', type: 'button', onclick: () => import('./startwiz.js').then(m => m.oeffnen()) }, h('span', { class: 'hf-plus', html: ico('plus') }), h('b', {}, L('Fach hinzufügen', 'Add subject')), h('small', {}, L('Termin rein, Plan steht', 'Add the date, plan is ready')))));
}

// Zuletzt gelernt: deine Skripte mit dem, was schon daraus gebaut ist – ein Tipp, weiter
function zeichneZuletzt(el) {
  const own = (S.list || []).filter(d => !d.sample).sort((a, b) => Math.max(b.used || 0, b.created || 0) - Math.max(a.used || 0, a.created || 0)).slice(0, 4);
  const now = Date.now();
  const zeile = (d, i) => {
    const f = M.fachOf(d.id), [c1, c2] = f ? (PAL[f.farbe] || PAL.blau) : ['#5aa2f7', '#1a5fc4'];
    const cards = (d.decks || []).flatMap(k => k.cards || []), due = cards.filter(c => (c.due || 0) <= now && (c.reps || 0) > 0).length;
    const chips = [cards.length ? L(`${cards.length} Karten`, `${cards.length} cards`) : null, (d.quizzes || []).length ? L(`${d.quizzes.length} Quiz`, `${d.quizzes.length} quiz`) : null, d.summary ? L('Lernzettel', 'Sheet') : null, (d.podcasts || []).length ? 'Podcast' : null].filter(Boolean);
    return h('a', { class: 'hz-r', href: due ? `#/app/${d.id}/karten` : `#/app/${d.id}/hub`, style: { '--c1': c1, '--c2': c2, '--i': String(i) } },
      h('span', { class: 'hz-i', html: ico(d.kind === 'video' ? 'captions' : 'file') }),
      h('span', { class: 'hz-t' }, h('b', {}, d.name), h('small', {}, [f ? f.name : null, ...chips].filter(Boolean).join(' · ') || L('Noch nichts gebaut – leg los', 'Nothing built yet – start'))),
      due ? h('span', { class: 'hz-due' }, L(`${due} fällig`, `${due} due`)) : h('span', { class: 'hz-g', html: ico('right') }));
  };
  el.replaceChildren(
    h('div', { class: 'hl-h' }, h('div', {}, h('span', { class: 'sk-eye' }, L('Dein Stoff', 'Your material')), h('b', {}, own.length ? L('Zuletzt gelernt', 'Recently studied') : L('Noch kein Skript', 'No slides yet'))), own.length ? h('a', { class: 'hl-all', href: '#/app/bibliothek' }, L('Bibliothek', 'Library'), h('span', { html: ico('right') })) : null),
    own.length ? h('div', { class: 'hz-l' }, own.map(zeile)) : null,
    h('label', { class: 'hz-drop', for: 'fileApp' }, h('span', { class: 'hz-di', html: ico('upload') }), h('span', {}, h('b', {}, L('Neuen Stoff reinziehen', 'Drop new material')), h('small', {}, L('PDF, PowerPoint, Word, Foto – oder klicken', 'PDF, PowerPoint, Word, photo – or click')))));
}

// Ohne Konto: Willkommensseite im selben Look – kurz erklärt, ein großer Knopf, kein Chatfeld
export function gastSeite({ tour }) {
  const box = h('div', { class: 'hs hs-gast' });
  const konto = (why) => import('./account.js').then(m => m.openAuth({ registerTitle: L('Kostenlos starten', 'Start for free'), registerSub: L('Mit Google in zwei Klicks. Danach lädst du dein Skript hoch und Max baut dir alles für die Klausur.', 'Two clicks with Google. Then upload your slides and Max builds everything for your exam.'), why: why || 'Willkommen' }));
  const SCHRITTE = [
    ['upload', L('Skript reinziehen', 'Drop your slides'), L('Folien, Skript, Altklausur oder Foto – egal welches Fach.', 'Slides, notes, past exam or a photo – any subject.')],
    ['spark', L('Max baut dir alles', 'Max builds everything'), L('Tafel-Erklärungen, Lernzettel, Karteikarten, Quiz und Podcast – nur aus deinem Stoff.', 'Board explanations, sheets, flashcards, quiz and podcast – only from your material.')],
    ['klausur', L('Plan bis zur Klausur', 'Plan to the exam'), L('Termin rein – du siehst jeden Tag, was dran ist, und ob du im Plan bist.', 'Add the date – every day you see what’s next and whether you’re on track.')]
  ];
  box.append(
    h('header', { class: 'hs-top' },
      h('span', { class: 'hs-max gast' }, h('img', { src: '/tutor/img/max-face-logo.png', alt: '', width: 64, height: 64 })),
      h('div', { class: 'hs-ht' }, h('h1', {}, L('Willkommen bei BWL Max.', 'Welcome to BWL Max.')), h('p', { class: 'hs-sp' }, L('Du gibst mir dein Skript, ich mach dir daraus alles für die Klausur. Kostenlos.', 'Give me your slides, I turn them into everything you need for the exam. Free.'))),
      h('div', { class: 'hx-cw' },
        h('button', { class: 'hx-cta', type: 'button', onclick: () => konto('Los geht’s') }, h('span', { class: 'hx-ct' }, h('b', {}, L('Los geht’s', 'Let’s go')), h('small', {}, L('Kostenlos · mit Google in 2 Klicks', 'Free · two clicks with Google'))), h('span', { class: 'hx-cp', html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" fill="currentColor"/></svg>' })),
        tour ? h('button', { class: 'hx-alt', type: 'button', onclick: tour }, L('Erst kurz rumführen lassen', 'Show me around first')) : h('button', { class: 'hx-alt', type: 'button', onclick: () => import('./account.js').then(m => m.openAuth({})) }, L('Ich hab schon ein Konto', 'I already have an account')))),
    h('section', { class: 'hs-sk hs-how' },
      h('div', { class: 'hw-h' }, h('span', { class: 'sk-eye' }, L('So funktioniert’s', 'How it works')), h('b', {}, L('In drei Schritten zur Klausur', 'Three steps to your exam'))),
      h('ol', { class: 'hw-s' }, SCHRITTE.map(([ic, t, s], i) => h('li', { style: { '--i': String(i) } }, h('span', { class: 'hw-n' }, String(i + 1)), h('span', { class: 'hw-i', html: ico(ic) }), h('b', {}, t), h('small', {}, s))))),
    lerntools({ gast: true }));
  return box;
}
