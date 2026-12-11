// Weihnachts-Max: Knopf mit Mütze neben Max. Antippen → Max bekommt Rauschebart, fragt „Was darf’s sein?“,
// man wählt, Max antwortet frech. 10 Runden, der Reihe nach (gemerkt im Browser), danach geht’s von vorn los.
import { h, ico } from './util.js';
import { L, EN } from './i18n.js';

const R_DE = [
  ['Ho ho ho! Was darf’s dieses Weihnachten sein? Porsche oder Aston Martin? Oder bist du so ein E-Auto-Versager?', [
    ['Porsche 911', 'Gute Wahl. Steht schon unterm Baum – auf deinem Handy-Hintergrund.'],
    ['Aston Martin', 'Aston Martin. James Bond fährt ihn. Du fährst ihn … im Traum. Aber mit Stil.'],
    ['E-Auto', 'Wusste ich’s doch. Reichweiten-Versager. Lad lieber dein Hirn auf, die Klausur kommt.']]],
  ['Ho ho ho! Warst du dieses Jahr brav?', [
    ['Ja, sehr', 'Lüg den Weihnachtsmann nicht an. Ich seh deine Bildschirmzeit.'],
    ['Naja …', 'Ehrlich. Gefällt mir. Gibt trotzdem nur Kohle – die zum Heizen.'],
    ['Ich hab gelernt!', 'Haha. Der war gut. Ich hab dein Lernprotokoll gesehen.']]],
  ['Ho ho ho! Was wünschst du dir: Rolex, Aktiendepot oder Bestehen in Kostenrechnung?', [
    ['Rolex', 'Eine Rolex. Damit du genau siehst, wie spät es für deine Klausurvorbereitung ist.'],
    ['Aktiendepot', 'Ein Depot. Erste Position: deine Note. Leider im Minus.'],
    ['Bestehen', 'Das einzige Geschenk, das selbst ich nicht kaufen kann. Aber ich helf dir. Ausnahmsweise.']]],
  ['Ho ho ho! Wo feierst du Weihnachten?', [
    ['Sylt', 'Sylt. Wie bescheiden. Ich bin in Gstaad, aber gut.'],
    ['St. Moritz', 'St. Moritz. Endlich jemand mit Niveau. Ski heil – Bilanz nicht vergessen.'],
    ['Bei Mama', 'Gratis essen, Wäsche gewaschen. Betriebswirtschaftlich unschlagbar. Respekt.']]],
  ['Ho ho ho! Was soll unterm Baum liegen?', [
    ['Neues iPhone', 'Noch ein iPhone. Damit du noch effizienter nicht lernst.'],
    ['MacBook', 'Ein MacBook. Damit du in der Vorlesung stilvoller Netflix schaust.'],
    ['Lernzettel', 'Lernzettel?! Du bist mein Lieblingskunde. Mach ich dir – sogar ohne Schornstein.']]],
  ['Ho ho ho! Was trinkst du an Heiligabend?', [
    ['Glühwein', 'Glühwein. Klassisch. Mein Butler macht den mit Dom Pérignon.'],
    ['Champagner', 'Champagner. Endlich redest du meine Sprache.'],
    ['Kakao', 'Kakao. Süß. Wie deine Hoffnung, ohne Lernen zu bestehen.']]],
  ['Ho ho ho! Welche Aktie soll ich dir ins Depot legen?', [
    ['Nvidia', 'Nvidia. Gute Wahl – die rechnen eh alles für mich.'],
    ['Tesla', 'Tesla. Mutig für einen Reichweiten-Versager.'],
    ['Bitcoin', 'Bitcoin. Schwankt mehr als deine Lernmotivation. Und das heißt was.']]],
  ['Ho ho ho! Was schenkst du deinen Eltern?', [
    ['Gutschein', 'Ein Gutschein. Die Kapitulation unter den Geschenken.'],
    ['Teures Parfum', 'Parfum, bezahlt von ihrem Geld. Respekt, das ist Kreislaufwirtschaft.'],
    ['Gute Noten', 'Gute Noten. Das teuerste Geschenk – kostet dich nämlich Zeit. Fangen wir an?']]],
  ['Ho ho ho! Wie kommst du nach Hause: Rentier, Privatjet oder Deutsche Bahn?', [
    ['Rentier', 'Rentier. Nachhaltig. Aber die Lieferzeit ist eine Katastrophe.'],
    ['Privatjet', 'Privatjet. Natürlich. Ich hab drei, der vierte ist in der Inspektion.'],
    ['Deutsche Bahn', 'Deutsche Bahn? Dann kommst du an, wenn die Klausur schon vorbei ist.']]],
  ['Ho ho ho! Dein Vorsatz fürs neue Jahr?', [
    ['Mehr lernen', 'Sagst du jedes Jahr. Diesmal glaub ich dir – ich pass ja auf.'],
    ['Mehr Sport', 'Mehr Sport. Bis zum 7. Januar. Ich kenn dich.'],
    ['Reich werden', 'Schritt 1: BWL bestehen. Schritt 2: so werden wie ich. Schritt 1 machen wir jetzt.']]]
];
const R_EN = [
  ['Ho ho ho! What will it be this Christmas? Porsche or Aston Martin? Or are you one of those EV losers?', [
    ['Porsche 911', 'Good choice. It’s already under the tree – as your phone wallpaper.'],
    ['Aston Martin', 'Aston Martin. James Bond drives one. You drive one … in your dreams. But with style.'],
    ['EV', 'Knew it. Range anxiety. Better charge your brain, the exam is coming.']]],
  ['Ho ho ho! Have you been good this year?', [
    ['Yes, very', 'Don’t lie to Santa. I can see your screen time.'],
    ['Well …', 'Honest. I like it. Still only getting coal – the heating kind.'],
    ['I studied!', 'Haha. Good one. I’ve seen your study log.']]],
  ['Ho ho ho! What do you wish for: a Rolex, a stock portfolio or passing cost accounting?', [
    ['Rolex', 'A Rolex. So you can see exactly how late it is for your exam prep.'],
    ['Portfolio', 'A portfolio. First position: your grade. Sadly in the red.'],
    ['Passing', 'The only gift even I can’t buy. But I’ll help you. Just this once.']]],
  ['Ho ho ho! Where are you spending Christmas?', [
    ['Sylt', 'Sylt. How modest. I’m in Gstaad, but fine.'],
    ['St. Moritz', 'St. Moritz. Finally someone with standards. Enjoy the slopes – don’t forget the balance sheet.'],
    ['At Mum’s', 'Free food, laundry done. Unbeatable business case. Respect.']]],
  ['Ho ho ho! What should be under the tree?', [
    ['New iPhone', 'Another iPhone. So you can not-study even more efficiently.'],
    ['MacBook', 'A MacBook. So you can watch Netflix in lectures with more style.'],
    ['Study sheets', 'Study sheets?! You’re my favourite customer. I’ll make them – no chimney needed.']]],
  ['Ho ho ho! What are you drinking on Christmas Eve?', [
    ['Mulled wine', 'Mulled wine. Classic. My butler makes it with Dom Pérignon.'],
    ['Champagne', 'Champagne. Finally you speak my language.'],
    ['Hot chocolate', 'Hot chocolate. Sweet. Like your hope of passing without studying.']]],
  ['Ho ho ho! Which stock should I put in your portfolio?', [
    ['Nvidia', 'Nvidia. Good pick – they do all my maths anyway.'],
    ['Tesla', 'Tesla. Bold for someone with range anxiety.'],
    ['Bitcoin', 'Bitcoin. Swings more than your motivation. And that says something.']]],
  ['Ho ho ho! What are you giving your parents?', [
    ['Gift card', 'A gift card. The surrender of all presents.'],
    ['Expensive perfume', 'Perfume, paid with their money. Respect – that’s the circular economy.'],
    ['Good grades', 'Good grades. The most expensive gift – it costs you time. Shall we start?']]],
  ['Ho ho ho! How are you getting home: reindeer, private jet or Deutsche Bahn?', [
    ['Reindeer', 'Reindeer. Sustainable. But the delivery time is a disaster.'],
    ['Private jet', 'Private jet. Obviously. I have three, the fourth is in for service.'],
    ['Deutsche Bahn', 'Deutsche Bahn? You’ll arrive after the exam is over.']]],
  ['Ho ho ho! Your New Year’s resolution?', [
    ['Study more', 'You say that every year. This time I believe you – I’m watching.'],
    ['More sport', 'More sport. Until 7 January. I know you.'],
    ['Get rich', 'Step 1: pass business studies. Step 2: become like me. Let’s do step 1 now.']]]
];
const R = EN ? R_EN : R_DE;
const KEY = 'tutor.xmas.i', OFF = 'tutor.xmas.off';
// Aus = Knopf weg. Automatisch aus, sobald alle 10 Runden gespielt sind; im Max-Menü (Rechtsklick) wieder einschaltbar
export const xmasOn = () => { try { return localStorage.getItem(OFF) !== '1'; } catch (e) { return true; } };
export function setXmas(on) { try { on ? localStorage.removeItem(OFF) : localStorage.setItem(OFF, '1'); if (on) localStorage.setItem(KEY, '0'); } catch (e) {} dispatchEvent(new CustomEvent('bm:xmas', { detail: on })); }

const CSS = `
.xm-card { position: fixed; z-index: 2147483001; width: min(330px, calc(100vw - 24px)); padding: 15px 16px 14px; border-radius: 20px; background: #fffaf3; color: #2a1405; border: 2px solid #d4202c; box-shadow: 0 22px 50px -18px rgba(90,10,10,.55); font: 600 14.5px/1.42 var(--sans, system-ui); animation: xmin .5s cubic-bezier(.34,1.56,.64,1) both; }
.xm-card::before { content: ""; position: absolute; left: -2px; right: -2px; top: -2px; height: 10px; border-radius: 20px 20px 0 0; background: repeating-linear-gradient(135deg, #d4202c 0 10px, #fff 10px 20px); }
.xm-card.out { animation: xmout .3s ease both; }
.xm-card p { margin: 6px 0 0; }
.xm-card .xm-r { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 11px; }
.xm-card .xm-o { border: 0; border-radius: 99px; padding: 8px 13px; background: #d4202c; color: #fff; font: 700 13px/1 var(--sans, system-ui); cursor: pointer; box-shadow: 0 6px 14px -8px rgba(212,32,44,.9); transition: transform .15s; }
.xm-card .xm-o:hover { transform: translateY(-2px); }
.xm-card .xm-o:nth-child(2) { background: #1d6b3a; box-shadow: 0 6px 14px -8px rgba(29,107,58,.9); }
.xm-card .xm-o:nth-child(3) { background: #2a1405; }
.xm-card .xm-o:focus-visible, .xm-card .xm-x:focus-visible { outline: 2px solid #2a1405; outline-offset: 2px; }
.xm-card .xm-x { position: absolute; top: 12px; right: 10px; width: 26px; height: 26px; border: 0; border-radius: 50%; background: transparent; color: #8a6a55; display: grid; place-items: center; cursor: pointer; }
.xm-card .xm-x svg, .xm-card .xm-x .ico { width: 15px; height: 15px; }
.xm-card .xm-n { font: 700 10.5px/1 var(--mono, ui-monospace, monospace); letter-spacing: .12em; text-transform: uppercase; color: #d4202c; padding-right: 26px; }
.xm-card .xm-more { margin-top: 10px; border: 0; background: none; padding: 0; color: #d4202c; font: 700 13px/1 var(--sans, system-ui); text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
@keyframes xmin { from { opacity: 0; transform: translateY(8px) scale(.86); } }
@keyframes xmout { to { opacity: 0; transform: translateY(4px) scale(.92); } }
.xm-snow { position: fixed; inset: 0; pointer-events: none; z-index: 2147483000; overflow: hidden; }
.xm-snow i { position: absolute; top: -12px; width: var(--s); height: var(--s); border-radius: 50%; background: #fff; box-shadow: 0 0 6px rgba(255,255,255,.9), 0 0 1px rgba(0,0,0,.25); opacity: .95; animation: xmfall var(--d) linear var(--w) forwards; }
@keyframes xmfall { to { transform: translate(var(--x), 105vh); opacity: .2; } }
.face .fz-bart { transform-box: fill-box; transform-origin: 50% 0; animation: xmbart .55s cubic-bezier(.34,1.56,.64,1) both; }
@keyframes xmbart { from { transform: scaleY(.2); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .xm-card, .face .fz-bart { animation: none; } .xm-snow { display: none; } }
`;
let styled = false, card = null, endT = 0, prevHead = null;
const H = document.documentElement;

function target() {
  // Zuerst Max unten rechts (dort sitzt der Weihnachtsknopf), sonst der größte sichtbare Max
  const ab = document.querySelector('.asst:not(.open):not(.off) .asst-bub'); if (ab) { const r = ab.getBoundingClientRect(), cs = getComputedStyle(ab); if (r.width > 20 && cs.opacity !== '0' && cs.visibility !== 'hidden') return ab; }
  let best = null, area = 0;
  document.querySelectorAll('.face').forEach(f => {
    if (f.closest('.modal-bg, .dt, .dx')) return;   // Duell-Figuren sind nicht Max – die Karte gehört an den echten Max
    const el = f.closest('.asst-bub') || f, r = el.getBoundingClientRect();
    if (r.width < 36 || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) { const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.2) return; }
    if (r.width * r.height > area) { area = r.width * r.height; best = el; }
  });
  return best;
}
function place(c, el) {
  const r = el ? el.getBoundingClientRect() : { left: innerWidth - 24, right: innerWidth - 24, top: innerHeight - 24, bottom: innerHeight - 24, width: 0, height: 0 };
  const w = c.offsetWidth, hh = c.offsetHeight;
  if (r.left - w - 14 > 8) { c.style.left = Math.round(r.left - w - 14) + 'px'; c.style.top = Math.round(Math.min(innerHeight - hh - 8, Math.max(8, r.top + r.height / 2 - hh / 2))) + 'px'; }
  else { c.style.left = Math.round(Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2))) + 'px'; c.style.top = Math.round(r.top - hh - 14 > 8 ? r.top - hh - 14 : Math.min(innerHeight - hh - 8, r.bottom + 14)) + 'px'; }
}
const pulse = (el, s, ms) => { try { (el && (el.classList.contains('face') ? el : el.querySelector('.face')))?.__face?.pulse?.(s, ms); } catch (e) {} };
function snow() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const s = h('div', { class: 'xm-snow', 'aria-hidden': 'true' });
  for (let i = 0; i < 46; i++) { const f = document.createElement('i'); f.style.cssText = `left:${Math.random() * 100}vw;--s:${4 + Math.random() * 7}px;--d:${3.2 + Math.random() * 2.6}s;--w:${Math.random() * 1.6}s;--x:${Math.round(Math.random() * 80 - 40)}px`; s.appendChild(f); }
  document.body.appendChild(s); setTimeout(() => s.remove(), 7000);
}
function end() {
  clearTimeout(endT);
  if (card) { const c = card; card = null; c.classList.add('out'); setTimeout(() => c.remove(), 320); }
  delete H.dataset.mxbeard; H.classList.remove('xm-on');
  if (prevHead !== null) { if (prevHead) H.dataset.mxhead = prevHead; else delete H.dataset.mxhead; prevHead = null; }
}

export function playXmas(from = '') {
  if (!styled) { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); styled = true; }
  if (card) { end(); return; }
  let i = 0; try { i = (+localStorage.getItem(KEY) || 0) % R.length; localStorage.setItem(KEY, String(i + 1)); } catch (e) {}
  const [q, opts] = R[i];
  try { window.BM && window.BM.track('Weihnachts-Max', String(i + 1) + (from ? ' · ' + from : '')); } catch (e) {}
  // Auf Heute: an den großen Max oben (dort sitzt der Knopf), nicht an irgendeine Figur mitten auf der Seite
  const hm = from === 'heute' ? document.querySelector('#view .h5 .h5-max') : null;
  const el = hm && hm.getBoundingClientRect().width ? hm : target();
  prevHead = H.dataset.mxhead || '';
  H.dataset.mxhead = 'santa'; H.dataset.mxbeard = 'bart'; H.classList.add('xm-on');
  snow(); pulse(el, 'talk', 1600);
  const body = h('div', {}, h('p', {}, q), h('div', { class: 'xm-r' }, opts.map(([o, a]) => h('button', { type: 'button', class: 'xm-o', onclick: () => answer(o, a) }, o))));
  card = h('div', { class: 'xm-card', role: 'dialog', 'aria-label': L('Weihnachts-Max', 'Christmas Max') },
    h('div', { class: 'xm-n' }, L(`Weihnachts-Max · ${i + 1} von ${R.length}`, `Christmas Max · ${i + 1} of ${R.length}`)),
    h('button', { type: 'button', class: 'xm-x', 'aria-label': L('Schließen', 'Close'), html: ico('x'), onclick: end }), body);
  document.body.appendChild(card); place(card, el);
  setTimeout(() => card && card.querySelector('.xm-o')?.focus({ preventScroll: true }), 80);
  const onKey = e => { if (e.key === 'Escape') { end(); removeEventListener('keydown', onKey); } };
  addEventListener('keydown', onKey);
  endT = setTimeout(end, 40000);
  function answer(o, a) {
    if (!card) return;
    try { window.BM && window.BM.track('Weihnachts-Max Antwort', `${i + 1}: ${o}`); } catch (e) {}
    const last = i === R.length - 1;
    body.replaceChildren(h('p', {}, a), last ? h('p', { class: 'xm-fin' }, L('Das waren alle 10. Frohe Weihnachten! Der Knopf verschwindet jetzt – im Max-Menü kannst du mich wieder holen.', 'That was all 10. Merry Christmas! The button disappears now – bring me back from Max’s menu.'))
      : h('button', { type: 'button', class: 'xm-more', onclick: () => { end(); setTimeout(() => playXmas('nochmal'), 380); } }, L('Noch eine Runde', 'Another round')));
    if (last) setTimeout(() => setXmas(false), 1500);
    place(card, target()); pulse(target(), 'smug', 2200);
    clearTimeout(endT); endT = setTimeout(end, 9000);
  }
}
