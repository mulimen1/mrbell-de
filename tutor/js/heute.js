// Tutor-Start: „Heute“-Karte. Statt 0-Serie und 0-Einträgen steht oben, was heute für die nächste Klausur dran ist –
// ein Satz, ein Knopf. Grundlage ist der Klausur-Fahrplan (fahrplan.js); Fächer mit eigenem Lernplan aus Skripten
// verweisen auf ihre Fach-Seite.
import { h, ico } from './util.js';
import { L } from './i18n.js';
import * as M from './me.js';
import * as FP from './fahrplan.js';
import { PAL } from './views/me.js';

const dkey = (d = new Date()) => d.toLocaleDateString('sv-SE');
const tageBis = iso => Math.round((new Date(iso + 'T00:00') - new Date(dkey() + 'T00:00')) / 864e5);

function naechste() {
  const heute = dkey();
  return (M.getMe().faecher || []).filter(f => f.klausur && f.klausur >= heute).sort((a, b) => (a.klausur < b.klausur ? -1 : 1));
}

export function heuteKarte() {
  const slot = h('div', { class: 'hk-slot' });
  const draw = () => {
    const fs = naechste();
    let f = null, P = null;
    for (const x of fs) { const p = (x.docs || []).length ? null : FP.planFuer(x); if (p) { f = x; P = p; break; } if ((x.docs || []).length) { f = x; break; } }
    if (!f) { slot.replaceChildren(startKarte()); return; }
    const [c1, c2] = PAL[f.farbe] || PAL.blau, tage = tageBis(f.klausur);
    const art = f.klausurArt === 'test' ? L('Test', 'Test') : L('Klausur', 'Exam');
    const wann = tage === 0 ? L(`${art} heute`, `${art} today`) : tage === 1 ? L(`${art} morgen`, `${art} tomorrow`) : L(`${art} am `, `${art} on `) + new Date(f.klausur + 'T00:00').toLocaleDateString(L('de-DE', 'en-GB'), { weekday: 'short', day: 'numeric', month: 'short' });
    const fachHref = '#/app/faecher/' + f.id;
    let titel, sub, btn, erst = null;
    if (!P) {
      titel = L(`Dein Lernplan für ${f.name}`, `Your plan for ${f.name}`); sub = wann;
      btn = h('a', { class: 'hk-go', href: fachHref }, L('Weiterlernen', 'Continue'), h('span', { html: ico('right') }));
    } else if (!P.offen.length) {
      titel = L(`${f.name}: alle Themen durch`, `${f.name}: all topics done`); sub = wann + L(' · jetzt Klausurfragen', ' · now exam questions');
      btn = h('a', { class: 'hk-go', href: FP.themaHref(P.themen[0], f).replace(/&utm/, '&ziel=quiz&utm') }, L('Klausurfragen üben', 'Practise exam questions'), h('span', { html: ico('right') }));
    } else if (!P.heuteOffen.length) {
      titel = L(`Für heute geschafft in ${f.name}`, `Done for today in ${f.name}`); sub = wann + ' · ' + L(`${P.anteil} % vom Fahrplan`, `${P.anteil}% of the plan`);
      btn = h('a', { class: 'hk-go ghost', href: fachHref }, L('Ein Thema vorziehen', 'Pull one forward'), h('span', { html: ico('right') }));
    } else {
      const t = P.heuteOffen[0], n = P.heuteOffen.length;
      titel = L(`Heute für ${f.name}: ${n} ${n === 1 ? 'Thema' : 'Themen'}`, `Today for ${f.name}: ${n} ${n === 1 ? 'topic' : 'topics'}`);
      const tt = FP.tempoText(P, L);
      sub = wann + ' · ' + L(`ca. ${P.minuten} Min.`, `about ${P.minuten} min`) + (tt ? ' · ' + tt.t : P.anteil ? ' · ' + L(`${P.anteil} % geschafft`, `${P.anteil}% done`) : '');
      erst = h('span', { class: 'hk-n' }, h('em', {}, L('Als Erstes', 'First up')), t.n);
      btn = h('a', { class: 'hk-go', href: FP.themaHref(t, f), onclick: () => FP.fixiere(f) }, L('Los geht’s', 'Let’s go'), h('span', { html: ico('right') }));
    }
    const karte = h('section', { class: 'hk', style: { '--c1': c1, '--c2': c2 } },
      h('a', { class: 'hk-cd', href: fachHref, 'aria-label': f.name }, h('b', {}, String(tage)), h('small', {}, tage === 1 ? L('Tag', 'day') : L('Tage', 'days'))),
      h('div', { class: 'hk-mid' }, h('b', { class: 'hk-t' }, titel), erst, h('small', { class: 'hk-s' }, sub),
        P ? h('span', { class: 'hk-bar' }, h('i', { style: { width: Math.max(3, P.anteil) + '%' } })) : null),
      h('div', { class: 'hk-act' }, btn, h('a', { class: 'hk-all', href: fachHref }, P ? L('Ganzer Fahrplan', 'Full plan') : L('Zum Fach', 'Open subject'))));
    slot.replaceChildren(karte); import('./drop.js').then(DZ => DZ.fachAblage(karte, f)).catch(() => {});
  };
  draw();
  if (!FP.themenGeladen()) FP.ladeThemen().then(draw);
  const off = M.onMe(() => { if (slot.isConnected) draw(); else off(); });
  return slot;
}

// Noch keine Klausur mit Termin: Start-Karte – ein Tipp aufs Fach, dann Termin und Tempo (start.js)
function startKarte() {
  const ohneTermin = (M.getMe().faecher || []).find(x => !x.klausur || x.klausur < dkey());
  const auf = fach => import('./startwiz.js').then(m => m.oeffnen({ fach }));
  if (ohneTermin) return h('section', { class: 'hk hk-start', style: { '--c1': '#9b7cf0', '--c2': '#5b3fc4' } },
    h('span', { class: 'hk-cd', html: ico('calendar') }),
    h('div', { class: 'hk-mid' }, h('b', { class: 'hk-t' }, L(`Wann ist ${ohneTermin.name}?`, `When is ${ohneTermin.name}?`)), h('small', { class: 'hk-s' }, L('Termin rein – dann steht dein Fahrplan in Sekunden.', 'Add the date – your plan is ready in seconds.'))),
    h('div', { class: 'hk-act' }, h('button', { class: 'hk-go', type: 'button', onclick: () => auf(ohneTermin.name) }, L('Termin eintragen', 'Add date'), h('span', { html: ico('right') }))));
  return h('section', { class: 'hk hk-start hk-pick', style: { '--c1': '#9b7cf0', '--c2': '#5b3fc4' } },
    h('div', { class: 'hk-ph' }, h('div', { class: 'hk-mid' }, h('span', { class: 'hk-eye' }, L('Dein erstes Ziel', 'Your first goal')), h('b', { class: 'hk-t' }, L('Schalte deinen Klausur-Fahrplan frei', 'Unlock your exam plan')), h('small', { class: 'hk-s' }, L('Welche Klausur schreibst du als Nächstes?', 'Which exam is next?')))),
    h('div', { class: 'hk-chips' }, FP.FACH_CHIPS.slice(0, 7).map(([n, , ic], i) => h('button', { class: 'hk-chip', type: 'button', style: { '--i': String(i) }, onclick: () => auf(n) }, h('span', { class: 'hk-ci', html: ico(ic) }), h('span', {}, n))),
      h('button', { class: 'hk-chip mehr', type: 'button', onclick: () => auf('') }, h('span', { class: 'hk-ci', html: ico('plus') }), h('span', {}, L('Anderes Fach', 'Other subject')))));
}
