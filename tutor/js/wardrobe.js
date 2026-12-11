// Max' Kleiderschrank: Haarfarbe, Kopf (Krone, Kopfhörer, Mütze, Weihnachtsmütze), Brille, Hals, Pulli.
// Anprobieren darf jeder (Vorschau im Fenster), anziehen nur mit Ticket – dann trägt Max das überall auf BWL Max.
// Gespeichert auf dem Gerät (tutor.look) und in „Mein Bereich“ (look). Im Dezember trägt Max ohne eigene Wahl die Weihnachtsmütze.
import { h, ico, toast } from './util.js';
import { L } from './i18n.js';
import { getAccount, onAccount } from './api.js';
import { heuteGespielt, SLOT_SVG } from './fdt.js';
import { face, XMAS, dressFace, setOutfit, fillAcc, wdSrc, PERSONA, setPersona, colorFx, preloadMarie } from './face.js';
import { accentChoices, getAccent } from './theme.js';
import { canWear, isRare, isNew, newOnes, seen, losCount, openAutomat } from './los.js';

const KEY = 'tutor.look', TRY = 'tutor.look.try', OFF = 'tutor.look.off';
// An/Aus: Max ganz ohne Outfit (auch ohne Weihnachtsmütze); die Auswahl bleibt gespeichert
export const lookOn = () => { try { return localStorage.getItem(OFF) !== '1'; } catch (e) { return true; } };
export function setLookOn(on) { try { on ? localStorage.removeItem(OFF) : localStorage.setItem(OFF, '1'); } catch (e) {} applyLook(); }
const H = document.documentElement;
const isPro = () => !!(getAccount() && getAccount().pro);
const load = k => { try { return JSON.parse(localStorage.getItem(k) || 'null') || null; } catch (e) { return null; } };
const save = (k, v) => { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch (e) {} };
const accOutfit = () => getAccent() || 'std';
const marieHair = id => !id || id === 'braun' ? '' : id.startsWith('c-') ? id : (SWATCH[id] ? 'c-' + colorFx(SWATCH[id].slice(1)) : '');

export const NAMES = {
  style: { mlang: ['Lang glatt', 'Long straight'], mwellen: ['Wellen', 'Waves'], mlocken: ['Locken', 'Curls'], mzopf: ['Pferdeschwanz', 'Ponytail'], mseitenzopf: ['Seitenzopf', 'Side braid'], mzoepfe: ['Zwei Zöpfe', 'Two braids'], mpony: ['Pony', 'Bangs'], mdutt: ['Halber Dutt', 'Half-up bun'], std: ['Klassisch', 'Classic'], seitenscheitel: ['Seitenscheitel', 'Side part'], undercut: ['Undercut', 'Undercut'], fade: ['Fade', 'Fade'], tolle: ['Tolle', 'Quiff'], pony: ['Pony', 'Fringe'], messy: ['Messy', 'Messy'], lockenkurz: ['Locken kurz', 'Short curls'], locken: ['Locken', 'Curls'], buzz: ['Buzzcut', 'Buzz cut'], banker: ['Banker', 'Banker'], surfer: ['Surfer', 'Surfer'], bun: ['Man Bun', 'Man bun'], iro: ['Irokese', 'Mohawk'], dreads: ['Dreads', 'Dreads'], afro: ['Afro', 'Afro'], lang: ['Lang glatt', 'Long straight'], wellen: ['Wellen', 'Waves'], lockenlang: ['Locken lang', 'Long curls'], ponylang: ['Pony lang', 'Long fringe'], bob: ['Bob', 'Bob'], pixie: ['Pixie', 'Pixie'], zopf: ['Pferdeschwanz', 'Ponytail'], dutt: ['Dutt', 'Bun'], zoepfe: ['Zöpfe', 'Braids'], spacebuns: ['Space Buns', 'Space buns'] },
  hair: { dunkelblond: ['Dunkelblond', 'Dark blond'], rot: ['Rot', 'Red'], grau: ['Grau', 'Grey'], weiss: ['Weiß', 'White'], lila: ['Lila', 'Purple'], gruen: ['Grün', 'Green'], tuerkis: ['Türkis', 'Turquoise'], orange: ['Orange', 'Orange'], blond: ['Blond', 'Blond'], braun: ['Braun', 'Brown'], schwarz: ['Schwarz', 'Black'], kupfer: ['Kupfer', 'Copper'], platin: ['Platin', 'Platinum'], pink: ['Pink', 'Pink'], blau: ['Blau', 'Blue'], mint: ['Mint', 'Mint'] },
  head: { none: ['Ohne', 'None'], santa: ['Weihnachtsmütze', 'Santa hat'], krone: ['Krone', 'Crown'], kopfhoerer: ['Kopfhörer', 'Headphones'], muetze: ['Beanie', 'Beanie'], cap: ['Cap', 'Cap'], doktorhut: ['Doktorhut', 'Grad cap'], zylinder: ['Zylinder', 'Top hat'], fischerhut: ['Fischerhut', 'Bucket hat'], cowboy: ['Cowboyhut', 'Cowboy hat'], barett: ['Barett', 'Beret'], partyhut: ['Partyhut', 'Party hat'], stirnband: ['Stirnband', 'Headband'], heiligenschein: ['Heiligenschein', 'Halo'], katze: ['Katzenohren', 'Cat ears'], wikinger: ['Wikingerhelm', 'Viking helmet'], lorbeer: ['Lorbeerkranz', 'Laurel wreath'], blumenkranz: ['Blumenkranz', 'Flower crown'], hibiskus: ['Hibiskuskranz', 'Hibiscus crown'], tiara: ['Tiara', 'Tiara'], schleife: ['Haarschleife', 'Hair bow'], hase: ['Hasenohren', 'Bunny ears'], rentier: ['Rentiergeweih', 'Reindeer antlers'], ohrenschuetzer: ['Ohrenschützer', 'Earmuffs'] },
  eyes: { none: ['Ohne', 'None'], brille: ['Hornbrille', 'Horn-rims'], rund: ['Runde Brille', 'Round glasses'], sonnenbrille: ['Pilotenbrille', 'Aviators'], sonne: ['Sonnenbrille', 'Sunglasses'], herz: ['Herzbrille', 'Heart glasses'], stern: ['Sternbrille', 'Star glasses'], ski: ['Skibrille', 'Ski goggles'], monokel: ['Monokel', 'Monocle'], cateye: ['Cat-Eye-Brille', 'Cat-eye glasses'], klar: ['Nerdbrille', 'Nerd glasses'], skiweiss: ['Skibrille weiß', 'White ski goggles'], schnorchel: ['Taucherbrille', 'Snorkel mask'], schlafmaske: ['Schlafmaske', 'Sleep mask'] },
  face: { none: ['Ohne', 'None'], bandana: ['Wildwest-Tuch', 'Outlaw bandana'], opmaske: ['OP-Maske', 'Face mask'], katzenmaske: ['Katzenmaske', 'Cat mask'], creolen: ['Creolen', 'Hoop earrings'], perlenohr: ['Perlenohrringe', 'Pearl earrings'] },
  neck: { none: ['Ohne', 'None'], fliege: ['Fliege rot', 'Red bow tie'], 'fliege-schwarz': ['Fliege schwarz', 'Black bow tie'], 'fliege-punkte': ['Fliege gepunktet', 'Dotted bow tie'], krawatte: ['Krawatte', 'Tie'], 'krawatte-streifen': ['Krawatte gestreift', 'Striped tie'], 'krawatte-schmal': ['Krawatte schmal', 'Skinny tie'], kette: ['Goldkette', 'Gold chain'], perlen: ['Perlenkette', 'Pearls'], halstuch: ['Halstuch', 'Bandana'], schal: ['Schal', 'Scarf'], medaille: ['Medaille', 'Medal'] },
  shirt: { none: ['Klassischer Kragen', 'Classic collar'], hemd: ['Hemd', 'Shirt'], hemdkrawatte: ['Hemd mit Krawatte', 'Shirt & tie'], anzug: ['Anzug', 'Suit'], polo: ['Polo', 'Polo'], rolli: ['Rollkragen', 'Turtleneck'], strick: ['Strickpulli', 'Knit sweater'], hoodie: ['Hoodie', 'Hoodie'], trikot: ['Trikot', 'Jersey'] },
};
const TOPC = [['#ffffff', 'Weiß', 'White'], ['#f5e6c8', 'Beige', 'Beige'], ['#ffd23f', 'Gelb', 'Yellow'], ['#ff8fb1', 'Rosa', 'Pink'], ['#7dd3fc', 'Hellblau', 'Light blue'], ['#a3e635', 'Limette', 'Lime'], ['#6b4f3a', 'Braun', 'Brown'], ['#9ca3af', 'Grau', 'Grey']];
const SWATCH = { dunkelblond: '#b98a4e', rot: '#b8321f', grau: '#9a9a9a', weiss: '#f4f1ea', lila: '#8b5cf6', gruen: '#2fbf71', tuerkis: '#14b8c4', orange: '#f28c28', blond: '#e2b36a', braun: '#7a4c2a', schwarz: '#2b2420', kupfer: '#c9622c', platin: '#ece4d4', pink: '#f08bc4', blau: '#5b8cff', mint: '#6fd3b5' };
const LINE = {
  style: { std: ['Mittelscheitel. Zeitlos. Wie mein Kontostand.', 'Middle part. Timeless. Like my bank balance.'], locken: ['Locken. Ich seh aus wie ein Kunststudent mit Treuhandfonds.', 'Curls. I look like an art student with a trust fund.'], buzz: ['Buzzcut. Effizienz pur. Spart morgens 20 Minuten Lernzeit.', 'Buzz cut. Pure efficiency. Saves 20 minutes of study time.'], tolle: ['Tolle. Ich hab gerade drei Start-ups gegründet. Gedanklich.', 'Quiff. I just founded three start-ups. Mentally.'], bun: ['Man Bun. Ich mach jetzt Yoga und Venture Capital.', 'Man bun. I do yoga and venture capital now.'], surfer: ['Surfer. Klausur? Welle verpasst.', 'Surfer. Exam? Missed the wave.'], banker: ['Banker-Look. Wall Street ruft. Ich geh nicht ran.', 'Banker look. Wall Street is calling. I won’t pick up.'], iro: ['Irokese. Rebell. Aber mit Einser-Schnitt.', 'Mohawk. Rebel. But with straight A’s.'], afro: ['Afro. Mehr Volumen als mein Depot. Knapp.', 'Afro. More volume than my portfolio. Barely.'] },
  hair: { blond: ['Blond. Das Original. Unschlagbar.', 'Blond. The original. Unbeatable.'], braun: ['Braun. Seriös. Fast wie ein Steuerberater.', 'Brown. Serious. Almost like a tax advisor.'], schwarz: ['Schwarz. Sehr mysteriös. Sehr Wirtschaftsprüfer.', 'Black. Very mysterious. Very auditor.'], kupfer: ['Kupfer. Ich seh aus wie ein Ire mit Aktiendepot.', 'Copper. I look like an Irishman with a stock portfolio.'], platin: ['Platin. Wie meine Kreditkarte.', 'Platinum. Like my credit card.'], pink: ['Pink. Mein Vater würde mich enterben.', 'Pink. My father would disinherit me.'], blau: ['Blau. Ich bin jetzt offiziell ein Anime-Charakter.', 'Blue. I’m officially an anime character now.'], mint: ['Mint. Frisch wie dein Lernplan am Montag.', 'Mint. Fresh like your study plan on Monday.'] },
  head: { none: ['Ohne alles. Mein Gesicht reicht ja eigentlich.', 'Nothing. My face is enough, honestly.'], santa: ['Ho ho ho. Ich bring Klausurnoten statt Geschenke.', 'Ho ho ho. I bring grades instead of presents.'], krone: ['Krone. Endlich angemessen.', 'Crown. Finally appropriate.'], kopfhoerer: ['Kopfhörer auf. Ich hör trotzdem, dass du nicht lernst.', 'Headphones on. I can still hear you not studying.'], muetze: ['Mütze. Erstsemester-Look, aber teuer.', 'Beanie. Freshman look, but expensive.'], cap: ['Cap verkehrt rum. Ich bin jetzt 2009.', 'Backwards cap. It’s 2009 now.'], doktorhut: ['Doktorhut. Schon mal üben für den Abschluss. Deinen, nicht meinen.', 'Grad cap. Practising for graduation. Yours, not mine.'] },
  eyes: { none: ['Ohne Brille. Ich seh auch so alles.', 'No glasses. I see everything anyway.'], brille: ['Brille. IQ plus 20. Mindestens.', 'Glasses. Plus 20 IQ. At least.'], sonnenbrille: ['Sonnenbrille. Die Zukunft ist so hell wie mein Schnitt.', 'Sunglasses. The future is as bright as my GPA.'] },
  neck: { none: ['Schlicht. Understatement ist auch ein Statement.', 'Plain. Understatement is a statement too.'], fliege: ['Fliege. Ich geh heute auf den Wirtschaftsball.', 'Bow tie. I’m off to the business ball.'], krawatte: ['Krawatte. Erstes Praktikum bei der Bank meines Vaters.', 'Tie. First internship at my father’s bank.'], kette: ['Goldkette. Kein Kommentar zu meinem Depot.', 'Gold chain. No comment on my portfolio.'] },
  top: ['Steht mir. Mir steht alles.', 'Suits me. Everything suits me.']
};
const TEASE = [['Steht mir, oder? Mit dem Ticket trag ich das überall.', 'Suits me, right? With the ticket I wear it everywhere.'], ['Sag nichts. Ich weiß. Nur mit Ticket.', 'Don’t say it. I know. Ticket only.']];

// Max so anziehen, wie gespeichert (nur mit Ticket); sonst Standard – im Dezember mit Weihnachtsmütze
// BWL Marie: nur lange Frisuren, eigene Haarfarbe (Standard braun) – gespeichert als styleM/hairM, getrennt von Max
// Maries lange Frisuren kommen als neue, passend gezeichnete Bilder – bis dahin nur ihre eigenen Haare
export const MARIE_ST = ['std', 'mlang', 'mwellen', 'mlocken', 'mzopf', 'mseitenzopf', 'mzoepfe', 'mpony', 'mdutt'];
// Passt das Teil zur Figur? Lange Frisuren (Marie) nur für BWL Marie, kurze nur für BWL Max
export const fitsPersona = (slot, id, marie = PERSONA() === 'marie') => slot !== 'style' || id === 'std' || (marie ? MARIE_ST.includes(id) : OKST_ALL.includes(id));
const OKST_ALL = ['std', 'locken', 'buzz', 'tolle', 'banker', 'afro', 'seitenscheitel', 'undercut', 'fade', 'pony'];   // nur kurze Frisuren (Max)
export function applyLook() {
  const on = lookOn(), pro = isPro(), lk0 = on ? (load(KEY) || {}) : {}, lk = {};
  for (const [k, v] of Object.entries(lk0)) if (canWear(k, v, pro)) lk[k] = v;
  const set = (k, v) => { if (v && v !== 'none') H.dataset[k] = v; else delete H.dataset[k]; };
  if (lk.hair && lk.hair.startsWith('c-')) colorFx(lk.hair.slice(2));
  set('mxhair', lk.hair && lk.hair !== 'blond' ? lk.hair : '');
  const marie = PERSONA() === 'marie';
  set('mxstyle', !marie && lk.style && OKST_ALL.includes(lk.style) && lk.style !== 'std' ? lk.style : '');
  if (marie) { const ms = lk.styleM && MARIE_ST.includes(lk.styleM) && lk.styleM !== 'std' ? lk.styleM : ''; set('mxstyle', ms); set('mxhair', ms ? marieHair(lk.hairM || 'braun') : ''); if (lk.hairM && lk.hairM.startsWith('c-')) colorFx(lk.hairM.slice(2)); }
  set('mxshirt', lk.shirt && lk.shirt !== 'none' ? lk.shirt : '');
  set('mxhead', (lk.head === 'capback' ? 'cap' : lk.head) || (on && XMAS() ? 'santa' : ''));   // „Cap rückwärts“ gibt es nicht mehr (sah von vorne wie der Hinterkopf aus) – wer sie hat, trägt die Cap
  if (!on) H.dataset.mxhead = 'none';   // „none“ hält auch die automatische Weihnachtsmütze fern
  set('mxeyes', lk.eyes); set('mxneck', lk.neck); set('mxface', lk.face);
  const top = lk.top && lk.top !== 'auto' ? lk.top : '';
  if ((H.dataset.mxtop || '') !== top) { set('mxtop', top); setOutfit(accOutfit()); }
}
applyLook();
addEventListener('bm:persona', () => applyLook());
// Meine Figur, wie sie gerade aussieht (für das Duell: der Gegner sieht dich so)
export function myFig() {
  const d = H.dataset, f = { p: PERSONA() === 'marie' ? 'marie' : 'max' };
  for (const k of ['style', 'hair', 'head', 'eyes', 'neck', 'face', 'shirt']) if (d['mx' + k]) f[k] = d['mx' + k];
  const top = d.mxtop || accOutfit(); if (top && top !== 'std') f.top = top;
  return f;
}
let lastPro = null;
onAccount(a => {
  const pro = !!(a && a.pro);
  // Gerade das Ticket gekauft und vorher etwas anprobiert: dieses Outfit anziehen
  if (pro && lastPro === false) { const t = load(TRY); if (t && !load(KEY)) { save(KEY, t); sync(t); setTimeout(() => toast(L('Max trägt jetzt dein Outfit.', 'Max is wearing your outfit now.')), 1200); } }
  if (pro && !load(KEY)) import('./me.js').then(M => { const m = M.getMe && M.getMe(); if (m && m.look && !load(KEY)) { save(KEY, m.look); applyLook(); } }).catch(() => {});
  lastPro = pro; applyLook();
});
const sync = lk => import('./me.js').then(M => M.updateMe(m => { m.look = lk; }, { quiet: true })).catch(() => {});

// Alles, was man im Los gewinnen kann (für los.js)
export function losItems() {
  const out = [];
  for (const id of OKST_ALL) if (id !== 'std') out.push({ slot: 'style', id, name: L(...NAMES.style[id]) });
  for (const id of MARIE_ST) if (id !== 'std') out.push({ slot: 'style', id, name: L(...NAMES.style[id]) + ' (Marie)' });
  for (const slot of ['head', 'eyes', 'neck', 'face']) for (const id of Object.keys(NAMES[slot])) if (id !== 'none' && id !== 'santa') out.push({ slot, id, name: L(...NAMES[slot][id]), rare: isRare(slot, id) });
  return out;
}

function icon(slot, id) {
  if (slot === 'hair') return h('i', { class: 'wd-sw', style: { '--c': SWATCH[id] } });
  if (slot === 'top') return h('i', { class: 'wd-sw wd-swt', style: { '--c': id.c } });
  if (id === 'none') return slot === 'shirt' ? h('i', { class: 'wd-sw wd-swt', style: { '--c': '#2a7fe8' } }) : h('i', { class: 'wd-none' });
  return h('i', { class: 'wd-ico' + (slot === 'style' ? ' wd-ico-h' : '') + (slot === 'shirt' ? ' wd-ico-s' : '') }, h('img', { src: slot === 'style' && id === 'std' ? (PERSONA() === 'marie' ? '/tutor/img/marie-face2-164.png' : '/tutor/img/max-hair.webp?v=2') : wdSrc(id, slot), alt: '', loading: 'lazy', decoding: 'async' }));
}

export function openWardrobe(from = '', focus = null) {
  if (document.querySelector('.wd-bg')) return;
  try { window.BM && window.BM.track('Kleiderschrank geöffnet', from || 'direkt'); } catch (e) {}
  const pro = isPro();
  const saved = load(KEY) || {};
  const OKST = OKST_ALL;
  const cur = { shirt: saved.shirt || 'none', style: OKST.includes(saved.style) ? saved.style : 'std', hair: saved.hair || 'blond', head: saved.head || (XMAS() ? 'santa' : 'none'), eyes: saved.eyes || 'none', neck: saved.neck || 'none', face: saved.face || 'none', top: saved.top || 'auto', styleM: MARIE_ST.includes(saved.styleM) ? saved.styleM : 'std', hairM: saved.hairM || 'braun' };
  const K = sl => PERSONA() === 'marie' && (sl === 'style' || sl === 'hair') ? sl + 'M' : sl;
  if (!pro) { const t = load(TRY); if (t) { Object.assign(cur, t); if (!OKST.includes(cur.style)) cur.style = 'std'; } }
  let tab = PERSONA() === 'marie' && MARIE_ST.length < 2 ? 'head' : 'style', tries = 0;
  // Neu gewonnen: direkt diesen Reiter zeigen (und das Teil gleich anprobieren)
  { const fits = k => { const [sl, id] = k.split(':'); return fitsPersona(sl, id) && (PERSONA() !== 'marie' || sl !== 'shirt'); };
    const nk = focus && fits(focus.slot + ':' + focus.id) ? focus.slot + ':' + focus.id : newOnes().find(fits); if (nk) { const [sl, id] = nk.split(':'); tab = sl; if (focus && nk === focus.slot + ':' + focus.id) cur[K(sl)] = id; } }

  const fEl = h('div', { class: 'wd-face' });
  const bubble = h('div', { class: 'wd-say', hidden: true });
  const stage = h('div', { class: 'wd-stage' }, h('div', { class: 'wd-spot' }), fEl, h('div', { class: 'wd-floor' }), bubble,
    pro ? null : h('span', { class: 'wd-lockchip' }, h('span', { html: ico('lock') }), L('Vorschau', 'Preview')));
  let f = face(fEl, { follow: true, who: PERSONA() });
  // Max ↔ Marie: gilt sofort überall (keine Ticket-Sperre – das ist die Figur, kein Outfit)
  const persona = k => {
    if (PERSONA() === k) return;
    setPersona(k);
    try { window.BM && window.BM.track('Figur gewechselt', k); } catch (e) {}
    const swapF = () => { fEl.classList.remove('fz-marie'); f.dead = true; f = face(fEl, { follow: true, who: k }); fEl.classList.add('wd-own'); paintFace(); };
    k === 'marie' ? preloadMarie().then(swapF) : swapF();
    box.querySelectorAll('.wd-pb').forEach(b => { const on = b.dataset.k === k; b.classList.toggle('on', on); b.setAttribute('aria-checked', on ? 'true' : 'false'); });
    if (!tabsNow().some(([t]) => t === tab)) tab = 'head'; drawTabs(); drawGrid();
    say(L('Hi, ich bin Marie. Ab jetzt hilft dir die Klügere.', 'Hi, I’m Marie. From now on the smarter one helps you.'));
  };
  fEl.classList.add('wd-own');
  const paintFace = () => {
    const mar = PERSONA() === 'marie';
    for (const k of ['style', 'hair', 'head', 'eyes', 'neck', 'face', 'shirt']) {
      let v = cur[K(k)]; if (k === 'hair' && mar) v = marieHair(v);
      const off = (k === 'style' && v === 'std') || (k === 'hair' && mar && (cur.styleM === 'std' || !v)) || (k === 'shirt' && v === 'none') || ((k === 'face' || k === 'neck' || k === 'eyes') && v === 'none');
      if (off) delete fEl.dataset['mx' + k]; else fEl.dataset['mx' + k] = v; }
    fillAcc(fEl);
    dressFace(fEl, cur.top === 'auto' ? accOutfit() : cur.top);
  };
  paintFace();

  let sayT = 0;
  // Sprechblase direkt über dem Kopf (über Hut/Krone), Zipfel zeigt auf die Figur
  const placeSay = () => { if (bubble.hidden) return; const sr = stage.getBoundingClientRect(), fr = fEl.getBoundingClientRect(); if (!fr.height) return;
    const hut = fEl.dataset.mxhead && fEl.dataset.mxhead !== 'none' ? fr.height * .3 : 0;
    const top = Math.max(10, fr.top - sr.top - hut - bubble.offsetHeight - 6);
    bubble.style.top = top + 'px'; bubble.style.left = Math.max(10, Math.min(sr.width - bubble.offsetWidth - 10, fr.left - sr.left + fr.width / 2 - bubble.offsetWidth / 2)) + 'px';
    bubble.style.setProperty('--tip', (fr.left - sr.left + fr.width / 2 - parseFloat(bubble.style.left)) + 'px'); };
  addEventListener('resize', placeSay);
  const say = t => { bubble.textContent = t; bubble.hidden = false; placeSay(); bubble.classList.remove('pop'); void bubble.offsetWidth; bubble.classList.add('pop'); clearTimeout(sayT); sayT = setTimeout(() => { bubble.hidden = true; }, 4200); };

  const TABS = [['style', L('Frisur', 'Hairstyle')], ['hair', L('Haarfarbe', 'Hair colour')], ['head', L('Kopf', 'Head')], ['eyes', L('Brille', 'Eyes')], ['neck', L('Hals', 'Neck')], ['face', L('Gesicht', 'Face')], ['shirt', L('Oberteil', 'Top')], ['top', L('Oberteil-Farbe', 'Top colour')]];
  const tabs = h('div', { class: 'wd-tabs', role: 'tablist' });
  const grid = h('div', { class: 'wd-grid' });
  const options = slot => {
    if (slot === 'top') return [{ id: 'pick', name: L('Eigene Farbe', 'Own colour'), pick: true }, { id: 'auto', name: L('Wie deine Farbe', 'Like your colour'), auto: true }].concat(accentChoices().map(a => ({ id: a.id || 'std', name: L(a.de, a.en), c: a.c })), TOPC.map(([hx, de, en]) => ({ id: 'c-' + hx.slice(1), name: L(de, en), c: hx })));
    if (slot === 'hair') return [{ id: 'pick', name: L('Eigene Farbe', 'Own colour'), pick: true }].concat(['blond', 'dunkelblond', 'braun', 'schwarz', 'rot', 'kupfer', 'orange', 'grau', 'platin', 'weiss', 'pink', 'lila', 'blau', 'tuerkis', 'mint', 'gruen'].map(id => ({ id, name: L(...NAMES.hair[id]) })));
    // Neue Frisuren und Oberteile erst wieder zeigen, wenn sie in hoher Auflösung da sind (die ersten Bilder waren zu klein)
    const HIDE = { style: ['bun', 'iro', 'surfer', 'lockenkurz', 'dreads', 'messy', 'lang', 'wellen', 'zopf', 'dutt', 'bob', 'ponylang', 'zoepfe', 'lockenlang', 'spacebuns', 'pixie'] };
    // Max trägt nur kurze Frisuren, Marie nur lange (ihre kommen als eigene Bilder)
    const LONG = ['surfer', 'dreads', 'bun', 'lang', 'wellen', 'lockenlang', 'ponylang', 'bob', 'pixie', 'zopf', 'dutt', 'zoepfe', 'spacebuns'];
    if (slot === 'style' && PERSONA() === 'marie') return MARIE_ST.map(id => ({ id, name: id === 'std' ? L('Ihre eigenen', 'Her own') : L(...NAMES.style[id]) }));
    const o = (slot === 'head' ? Object.keys(NAMES.head).filter(k => k !== 'santa' || XMAS()) : Object.keys(NAMES[slot])).filter(k => !(HIDE[slot] || []).includes(k) && !(slot === 'style' && (LONG.includes(k) || !fitsPersona('style', k))));
    return o.map(id => ({ id, name: slot === 'shirt' && id === 'none' && PERSONA() === 'marie' ? L('Blauer Blazer', 'Blue blazer') : L(...NAMES[slot][id]) }));
  };
  const isDefault = (slot, id) => (slot === 'hair' && PERSONA() === 'marie' && id === 'braun') || id === ({ shirt: 'none', style: 'std', hair: 'blond', head: XMAS() ? 'santa' : 'none', eyes: 'none', neck: 'none', top: 'auto' })[slot] || id === 'none';
  const tabsNow = () => TABS.filter(([k]) => PERSONA() !== 'marie' || MARIE_ST.length > 1 || (k !== 'style' && k !== 'hair'));   // Marie: ihre eigenen langen Haare (Langhaar-Frisuren folgen)
  const drawTabs = () => tabs.replaceChildren(...tabsNow().map(([k, n]) => h('button', { type: 'button', role: 'tab', class: 'wd-tab' + (k === tab ? ' on' : ''), 'aria-selected': k === tab ? 'true' : 'false', onclick: () => { tab = k; drawTabs(); drawGrid(); } }, n)));
  const sorted = slot => { const o = options(slot); return o.filter(x => isNew(slot, x.id)).concat(o.filter(x => !isNew(slot, x.id))); };
  const drawGrid = () => grid.replaceChildren(...sorted(tab).map(o => h('button', { type: 'button', 'data-id': o.id, class: 'wd-t' + (isNew(tab, o.id) ? ' wd-new' : '') + (isRare(tab, o.id) ? ' wd-rare' : '') + (cur[K(tab)] === o.id || (o.pick && (cur[K(tab)] || '').startsWith('c-') && !options(tab).some(x => x.id === cur[K(tab)])) ? ' on' : ''), 'aria-pressed': cur[K(tab)] === o.id ? 'true' : 'false', onclick: () => pickIt(tab, o.id) },
    o.pick ? pickTile(tab) : o.auto ? h('i', { class: 'wd-sw wd-auto', style: { '--c': (accentChoices().find(a => (a.id || 'std') === accOutfit()) || {}).c || '#2a7fe8' } }) : icon(tab, tab === 'top' ? o : o.id),
    h('span', {}, o.name),
    isNew(tab, o.id) ? h('b', { class: 'wd-newb' }, L('NEU', 'NEW')) : isRare(tab, o.id) && !canWear(tab, o.id, pro) ? h('b', { class: 'wd-losb' }, L('Automat', 'Spin')) : !canWear(tab, o.id, pro) ? h('b', { class: 'wd-lk', html: ico('lock') }) : null)));
  // Eigene Farbe: Farbwähler des Systems, jede Farbe möglich
  const pickTile = slot => { const cv = (cur[K(slot)] || '').startsWith('c-') ? '#' + cur[K(slot)].slice(2) : (slot === 'hair' ? '#e2b36a' : '#2a7fe8');
    const inp = h('input', { type: 'color', value: cv, class: 'wd-cpick', 'aria-label': L('Eigene Farbe', 'Own colour'), onclick: e => e.stopPropagation(), oninput: e => { const hx = colorFx(e.target.value); cur[K(slot)] = 'c-' + hx; paintFace(); }, onchange: e => { const hx = colorFx(e.target.value); pickIt(slot, 'c-' + hx); } });
    return h('i', { class: 'wd-sw wd-rainbow' }, inp); };
  function pickIt(slot, id) {
    if (id === 'pick') { grid.querySelector('.wd-cpick')?.click(); return; }
    if (id.startsWith('c-')) colorFx(id.slice(2));
    if (isNew(slot, id)) seen(slot, id);
    cur[K(slot)] = id; paintFace(); drawGrid(); requestAnimationFrame(placeSay);
    tries++;
    const ln = slot === 'top' || slot === 'shirt' || id.startsWith('c-') ? LINE.top : ((LINE[slot] || {})[id] || LINE.top);
    say(!pro && tries % 3 === 0 ? L(...TEASE[(tries / 3) % 2 | 0]) : L(...ln));
    try { f.pulse && f.pulse(tries % 2 ? 'happy' : 'smug', 1400); } catch (e) {}
    if (!pro) save(TRY, cur);
    paintCta();
  }

  const close = () => { bg.remove(); document.removeEventListener('keydown', onKey); removeEventListener('resize', placeSay); clearTimeout(sayT); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  const reset = h('button', { type: 'button', class: 'wd-reset' }, L('Zurücksetzen', 'Reset'));
  reset.onclick = () => { Object.assign(cur, { shirt: 'none', style: 'std', hair: 'blond', head: XMAS() ? 'santa' : 'none', eyes: 'none', neck: 'none', face: 'none', top: 'auto', styleM: 'std', hairM: 'braun' }); paintFace(); drawGrid(); say(L('Zurück zum Original. Mutig.', 'Back to the original. Bold.')); if (!pro) save(TRY, null); paintCta(); };
  const cta = h('button', { type: 'button', class: 'btn primary wd-cta' });
  const ctaSub = h('small', { class: 'wd-ctasub' });
  const blocked = () => ['style', 'hair', 'head', 'eyes', 'neck', 'face', 'top'].filter(k => !canWear(k, cur[K(k)], pro));
  const paintCta = () => {
    const b = blocked(); cta.classList.toggle('wd-cta-los', !!b.length && b.every(k => isRare(k, cur[K(k)])));
    if (b.length && b.every(k => isRare(k, cur[K(k)]))) { cta.replaceChildren(h('span', { html: ico('spark') }), L('Nur am Automaten zu gewinnen', 'Only from the machine')); ctaSub.textContent = losCount() ? L('Du hast einen Dreh offen – dreh jetzt.', 'You have a spin – spin now.') : L('Gewinne das Tagesduell – dann darfst du am Automaten drehen.', 'Win the daily duel to spin the machine.'); return; }
    if (pro || !b.length) { cta.replaceChildren(h('span', { html: ico('check') }), L('So anziehen', 'Put it on')); ctaSub.textContent = L('Max trägt das dann überall auf BWL Max.', 'Max then wears it everywhere on BWL Max.'); return; }
    const any = ['shirt', 'style', 'hair', 'head', 'eyes', 'neck', 'face', 'top'].some(k => !isDefault(k, cur[K(k)]));
    cta.replaceChildren(h('span', { html: ico('lock') }), any ? L('Outfit anziehen – mit Ticket', 'Put this on – with ticket') : L('Mit Ticket freischalten', 'Unlock with ticket'));
    ctaSub.textContent = L('Semesterticket 39 € · kein Abo · dein Outfit bleibt gespeichert', 'Semester ticket €39 · no subscription · your outfit is kept');
  };
  cta.onclick = async () => {
    const b = blocked();
    if (b.length && b.every(k => isRare(k, cur[K(k)]))) { if (losCount()) { close(); openAutomat(); } else { close(); document.querySelector('.h5-ch')?.click(); } return; }
    if (b.length) {
      save(TRY, cur);
      try { window.BM && window.BM.track('Kleiderschrank → Ticket', [cur.style, cur.hair, cur.head, cur.eyes, cur.neck, cur.top].join('/')); } catch (e) {}
      close(); (await import('./abo.js')).openAbo({ ticket: 'semester' }); return;
    }
    const lk = { ...cur }; save(KEY, lk); save(TRY, null); sync(lk); close();
    for (const [k, v] of Object.entries(lk)) seen(k, v);
    try { window.BM && window.BM.track('Max umgezogen', [lk.style, lk.hair, lk.head, lk.eyes, lk.neck, lk.top].join('/')); } catch (e) {}
    const d = await import('./dress.js').catch(() => null);
    if (d && d.dressLook) d.dressLook(applyLook, L('Na? Besser als vorher. Gib’s zu.', 'Well? Better than before. Admit it.')); else applyLook();
  };
  paintCta();

  const onSw = h('button', { type: 'button', class: 'wd-sw2' + (lookOn() ? ' on' : ''), role: 'switch', 'aria-checked': lookOn() ? 'true' : 'false', 'aria-label': L('Outfit tragen', 'Wear outfit') }, h('i'));
  onSw.onclick = () => { const on = !lookOn(); setLookOn(on); onSw.classList.toggle('on', on); onSw.setAttribute('aria-checked', on ? 'true' : 'false'); say(on ? L('Wieder angezogen. Gott sei Dank.', 'Dressed again. Thank god.') : L('Ganz klassisch. Auch schön. Also, ich.', 'Plain classic. Also nice. I mean, me.')); };
  // Gratis-Weg zu neuen Accessoires: Tagesduell – groß und klar, mit Knopf direkt hinein (auch ohne Konto)
  const dailyCard = () => {
    const done = heuteGespielt();
    return h('button', { type: 'button', class: 'wd-daily' + (done ? ' done' : ''), onclick: () => { close(); import('./fdt.js').then(F => F.openTagesquiz()); } },
      h('span', { class: 'wd-dsl', html: SLOT_SVG }),
      h('span', { class: 'wd-dtx' }, h('small', {}, done ? L('Heute schon gespielt', 'Played today') : L('Gratis · jeden Tag · ohne Konto', 'Free · every day · no account')),
        h('b', {}, done ? L('Morgen wartet das nächste Accessoire', 'Tomorrow brings the next item') : L('Tagesduell gewinnen, am Automaten drehen', 'Win the daily duel, spin the machine')),
        h('em', {}, done ? L('Nochmal reinschauen: dein Ergebnis von heute', 'Have a look: today’s result') : L('3 Runden gegen Max’ Crew · Sieg = 1 Dreh · jeder Dreh ein Accessoire', '3 rounds vs Max’s crew · win = 1 spin · every spin an item'))),
      h('span', { class: 'wd-dgo' }, done ? L('Ansehen', 'View') : L('Spielen', 'Play'), h('span', { html: ico('right') })));
  };
  const box = h('div', { class: 'modal wd', role: 'dialog', 'aria-modal': 'true', 'aria-label': L('Max umziehen', 'Dress up Max') },
    h('button', { class: 'wd-x', type: 'button', 'aria-label': L('Schließen', 'Close'), html: ico('x'), onclick: close }),
    stage,
    h('div', { class: 'wd-side' },
      h('div', { class: 'wd-eyebrow' }, pro ? L('Dein Ticket · Kleiderschrank', 'Your ticket · Wardrobe') : L('Kleiderschrank', 'Wardrobe')),
      h('h3', { class: 'wd-title' }, L('Zieh Max an, ', 'Dress Max '), h('span', {}, L('wie du willst', 'your way'))),
      h('p', { class: 'wd-lead' }, pro ? L('Frisur, Krone, Brille, Goldkette – such dir was aus. Max trägt es danach überall.', 'Hair, crown, glasses, gold chain – pick anything. Max wears it everywhere after.') : L('Probier alles an. Gewinnen kostet nichts: Jeden Tag ein Tagesduell – gewinnst du, drehst du am Automaten.', 'Try everything on. Winning is free: a daily duel every day – win it and spin the machine.')),
      h('div', { class: 'wd-pers', role: 'radiogroup', 'aria-label': L('Figur', 'Character') }, ...[['max', 'BWL Max'], ['marie', 'BWL Marie']].map(([k, n]) => h('button', { type: 'button', role: 'radio', 'data-k': k, class: 'wd-pb' + (PERSONA() === k ? ' on' : ''), 'aria-checked': PERSONA() === k ? 'true' : 'false', onclick: () => persona(k) }, n))),
      h('div', { class: 'wd-onrow' }, h('span', {}, h('b', {}, L('Outfit tragen', 'Wear outfit')), h('small', {}, L('Aus: Max ganz klassisch, auch ohne Mütze', 'Off: classic Max, no hat either'))), onSw),
      !losCount() ? dailyCard() : null,
      losCount() ? h('button', { type: 'button', class: 'wd-los', onclick: () => { close(); openAutomat(); } }, h('span', { class: 'wd-losi', html: ico('spark') }), h('span', {}, h('b', {}, losCount() === 1 ? L('Du hast 1 Dreh offen', 'You have 1 spin') : L(`Du hast ${losCount()} Drehs offen`, `You have ${losCount()} spins`)), h('small', {}, L('Jetzt am Automaten drehen und ein neues Accessoire gewinnen', 'Spin now and win a new item'))), h('span', { html: ico('right') })) : null,
      tabs, grid,
      h('div', { class: 'wd-foot' }, h('div', { class: 'wd-ctaw' }, cta, ctaSub), reset)));
  const bg = h('div', { class: 'modal-bg wd-bg', onclick: e => { if (e.target === bg) close(); } }, box);
  document.body.appendChild(bg); document.addEventListener('keydown', onKey);
  drawTabs(); drawGrid();
  setTimeout(() => say(pro ? L('Mach mich hübsch. Noch hübscher, meine ich.', 'Make me pretty. Prettier, I mean.') : L('Neue Klamotten! Probier ruhig alles an.', 'New clothes! Go ahead, try everything on.')), 450);
}
