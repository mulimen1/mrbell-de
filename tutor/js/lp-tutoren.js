// Startseite: BWL Max und BWL Marie vorstellen – beide ziehen sich live um (Accessoires aus dem Kleiderschrank),
// darunter alle Teile als Laufband und die zwei Wege: Tutor anziehen / Gratis-Tagesduell.
import { h, ico } from './util.js';
import { L } from './i18n.js';
import { face, fillAcc, dressFace, wdSrc, preloadMarie } from './face.js';

const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const N = (de, en) => L(de, en);

const LOOKS = {
  max: [
    { style: 'tolle', eyes: 'sonnenbrille', neck: 'kette', top: 'graphit', t: () => [N('Tolle', 'Quiff'), N('Pilotenbrille', 'Aviators'), N('Goldkette', 'Gold chain')] },
    { head: 'cowboy', neck: 'halstuch', top: 'cognac', t: () => [N('Cowboyhut', 'Cowboy hat'), N('Halstuch', 'Bandana')] },
    { head: 'doktorhut', eyes: 'brille', neck: 'fliege', top: 'kobalt', t: () => [N('Doktorhut', 'Grad cap'), N('Hornbrille', 'Glasses'), N('Fliege', 'Bow tie')] },
    { style: 'locken', eyes: 'herz', neck: 'medaille', top: 'bordeaux', t: () => [N('Locken', 'Curls'), N('Herzbrille', 'Heart glasses'), N('Medaille', 'Medal')] },
    { head: 'krone', eyes: 'monokel', neck: 'krawatte', top: 'aubergine', t: () => [N('Krone', 'Crown'), N('Monokel', 'Monocle'), N('Krawatte', 'Tie')] },
    { head: 'wikinger', eyes: 'ski', neck: 'schal', top: 'petrol', t: () => [N('Wikingerhelm', 'Viking helmet'), N('Skibrille', 'Ski goggles'), N('Schal', 'Scarf')] }
  ],
  marie: [
    { head: 'barett', eyes: 'rund', neck: 'perlen', top: 'bordeaux', t: () => [N('Barett', 'Beret'), N('Runde Brille', 'Round glasses'), N('Perlenkette', 'Pearls')] },
    { head: 'katze', eyes: 'herz', neck: 'fliege-punkte', top: 'aubergine', t: () => [N('Katzenohren', 'Cat ears'), N('Herzbrille', 'Heart glasses'), N('Fliege', 'Bow tie')] },
    { head: 'heiligenschein', eyes: 'sonne', neck: 'kette', top: 'graphit', t: () => [N('Heiligenschein', 'Halo'), N('Sonnenbrille', 'Sunglasses'), N('Goldkette', 'Gold chain')] },
    { head: 'kopfhoerer', neck: 'medaille', top: 'kobalt', t: () => [N('Kopfhörer', 'Headphones'), N('Medaille', 'Medal')] },
    { head: 'fischerhut', eyes: 'sonnenbrille', neck: 'halstuch', top: 'petrol', t: () => [N('Fischerhut', 'Bucket hat'), N('Pilotenbrille', 'Aviators'), N('Halstuch', 'Bandana')] },
    { head: 'zylinder', eyes: 'monokel', neck: 'krawatte-streifen', top: 'oliv', t: () => [N('Zylinder', 'Top hat'), N('Monokel', 'Monocle'), N('Krawatte', 'Tie')] }
  ]
};
const STRIP = [['head', 'krone'], ['eyes', 'sonnenbrille'], ['head', 'cowboy'], ['neck', 'kette'], ['head', 'katze'], ['eyes', 'herz'], ['head', 'doktorhut'], ['neck', 'fliege'], ['head', 'wikinger'],
  ['eyes', 'stern'], ['head', 'zylinder'], ['neck', 'perlen'], ['head', 'kopfhoerer'], ['eyes', 'ski'], ['head', 'heiligenschein'], ['neck', 'medaille'], ['head', 'barett'], ['eyes', 'monokel'],
  ['head', 'cap'], ['neck', 'halstuch'], ['head', 'partyhut'], ['eyes', 'brille'], ['head', 'fischerhut'], ['neck', 'schal']];

function wear(el, lk) {
  for (const k of ['style', 'head', 'eyes', 'neck']) { if (lk[k]) el.dataset['mx' + k] = lk[k]; else if (k === 'head') el.dataset.mxhead = 'none'; else delete el.dataset['mx' + k]; }
  fillAcc(el); dressFace(el, lk.top || 'std');
}

function card(who) {
  const marie = who === 'marie';
  const fEl = h('div', { class: 'lpt-face wd-own' });
  const tags = h('div', { class: 'lpt-tags', 'aria-live': 'off' });
  const el = h('article', { class: 'lpt-card', 'data-who': who },
    h('div', { class: 'lpt-stage' }, h('span', { class: 'lpt-glow', 'aria-hidden': 'true' }), h('span', { class: 'lpt-burst', 'aria-hidden': 'true' }, ...Array.from({ length: 10 }, (_, i) => h('i', { style: { '--a': i * 36 + 'deg' } }))), fEl),
    h('div', { class: 'lpt-meta' },
      h('div', { class: 'lpt-name' }, h('b', {}, marie ? 'BWL Marie' : 'BWL Max'), marie ? h('span', { class: 'lpt-new' }, L('Neu', 'New')) : null),
      h('p', {}, marie ? L('Die Klügere. Sagt sie selbst. Erklärt dir BWL mit Stil und null Geduld für Ausreden.', 'The smarter one. Her words. Explains business with style and zero patience for excuses.')
        : L('Rich Kid mit Mittelscheitel. Erklärt dir BWL schneller, als sein Porsche auf 100 ist.', 'Rich kid with a middle part. Explains business faster than his Porsche hits 60.')),
      tags));
  let f = null, i = 0, timer = 0;
  const show = (lk, anim) => {
    wear(fEl, lk);
    tags.replaceChildren(...lk.t().map(x => h('span', {}, x)));
    if (anim) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
  };
  const start = () => {
    f = face(fEl, { follow: true, who });
    show(LOOKS[who][0], false);
    if (reduce()) return;
    const tick = () => { if (document.hidden || !el.isConnected) return; i = (i + 1) % LOOKS[who].length; show(LOOKS[who][i], true); if (f && f.pulse && Math.random() < .5) f.pulse('happy', 900); };
    setTimeout(() => { timer = setInterval(tick, 2600); }, marie ? 1300 : 0);
  };
  return { el, start };
}

export function mount() {
  const land = document.getElementById('landing');
  if (!land || land.querySelector('.lpt')) return;
  const before = land.querySelector('.go-band') || land.querySelector('.selfie');
  if (!before) return;
  const A = card('max'), B = card('marie');
  const strip = h('div', { class: 'lpt-strip', 'aria-hidden': 'true' }, h('div', { class: 'lpt-track' }, ...[...STRIP, ...STRIP].map(([s, id]) => h('span', { class: 'lpt-it' }, h('img', { src: wdSrc(id, s), alt: '', loading: 'lazy', decoding: 'async' })))));
  const sec = h('section', { class: 'lpt', 'aria-labelledby': 'lpt-h' },
    h('div', { class: 'lpt-in' },
      h('div', { class: 'lpt-head' },
        h('div', { class: 'lpt-eye' }, h('span', { class: 'lpt-dot' }), L('Neu: BWL Marie', 'New: BWL Marie')),
        h('h2', { id: 'lpt-h' }, L('Zwei Tutoren. ', 'Two tutors. '), h('span', {}, L('Dein Style.', 'Your style.'))),
        h('p', {}, L('Lern mit BWL Max oder BWL Marie – und zieh deinen Tutor an, wie du willst: Hut, Brille, Kette, Frisur, Oberteil-Farbe. Neue Accessoires gewinnst du gratis im Tagesduell: jeden Tag ein Herausforderer – Sieg = ein Dreh am Automaten.',
          'Learn with BWL Max or BWL Marie – and dress your tutor however you like: hat, glasses, chain, hairstyle, top colour. Win new items for free in the daily duel: a new challenger every day – win = one spin.'))),
      h('div', { class: 'lpt-duo' }, A.el, h('div', { class: 'lpt-vs', 'aria-hidden': 'true' }, h('span', {}, L('oder', 'or'))), B.el),
      strip,
      h('div', { class: 'lpt-facts' },
        h('span', {}, h('b', {}, '30+'), L('Accessoires', 'items')), h('span', {}, h('b', {}, '16'), L('Haarfarben', 'hair colours')), h('span', {}, h('b', {}, '∞'), L('Oberteil-Farben', 'top colours')), h('span', {}, h('b', {}, '1×'), L('Tagesduell am Tag, gratis', 'free daily duel'))),
      h('div', { class: 'lpt-cta' },
        h('button', { class: 'lpt-b1', type: 'button', onclick: () => { try { window.BM && window.BM.track('Startseite: Tutor anziehen', ''); } catch (e) {} import('./wardrobe.js').then(m => m.openWardrobe('startseite')); } }, h('span', { html: ico('hanger') }), L('Tutor wählen & anziehen', 'Pick & dress your tutor')),
        h('button', { class: 'lpt-b2', type: 'button', onclick: () => { try { window.BM && window.BM.track('Startseite: Tagesduell', ''); } catch (e) {} import('./fdt.js').then(m => m.openTagesquiz()); } }, L('Gratis-Tagesduell spielen', 'Play the free daily duel'), h('span', { html: ico('right') })))));
  before.before(sec);
  // Erst bauen, wenn die Sektion in Sicht kommt (Startseite bleibt schnell); Marie erst zeigen, wenn ihre Bilder geladen sind
  const go = () => { preloadMarie().then(() => { A.start(); B.start(); sec.classList.add('on'); }); };
  if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); go(); } }, { rootMargin: '200px' }); io.observe(sec); } else go();
}
