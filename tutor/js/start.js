// bwlmax.de/start – Landingpage für Besucher aus der Werbung (YouTube, Reddit …): Sofort-Demo ohne Konto.
// Ablauf: Max begrüßt → Demo-Skript wählen → Lernzettel / Karteikarten / Quiz / Podcast wählen →
// das echte Ergebnis baut sich sichtbar auf (die echten Ansichten aus views/) → herunterladen →
// „Mit meinem Skript loslegen“ öffnet die normale Anmeldung (openAuth) → danach Tutor/Upload.
// Kostet pro Besucher nichts: Inhalte liegen fertig in /tutor/data/demo/start.json (gebaut und geprüft mit
// /home/claude/seo/demo_start.py), der Podcast als fertige Audiodateien in /tutor/audio/demo/<skript>/<zeile>.mp3
// (einmalig mit den echten Stimmen Marie & Max vertont). Solange die Demo offen ist (html.bm-demo) sperrt api.js alle KI-Aufrufe für Gäste.
import { h, ico, sleep } from './util.js';
import { face } from './face.js';
import { S, migrate } from './state.js';
import { getAccount, onAccount } from './api.js';
import { L, EN } from './i18n.js';

const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const qs = new URLSearchParams(location.search);
const SRC = (qs.get('utm_source') || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 20);
const SRC_NAME = { youtube: 'YouTube', reddit: 'Reddit' }[SRC] || SRC || 'direkt';   // Quelle der Anzeige (utm_source), geht als Detail an „Anmeldefenster gesehen“
const track = (e, d) => { try { window.BM && window.BM.track(e, d || ''); } catch (x) {} };

// Bereichsfarben exakt wie die Lerntools-Kacheln im Tutor-Raum (.rm-tl [data-ic]) und die Topnav
const F = {
  zettel: { t: L('Lernzettel', 'Study notes'), s: L('mit Mindmap', 'with mind map'), ic: 'note', c: ['#f7c948', '#d18e06'], ink: 'dark', view: () => import('./views/summary.js'), h: L('Ich schreibe deinen Lernzettel …', 'Writing your study notes …'), ok: L('Fertig. Ein Lernzettel, für den andere ein Wochenende brauchen.', 'Done. Study notes others need a whole weekend for.') },
  karten: { t: L('Karteikarten', 'Flashcards'), s: L('mit Wiederholung', 'with spaced repetition'), ic: 'cards', c: ['#3fc1c9', '#0e7f8e'], view: () => import('./views/cards.js'), h: L('Ich schreibe deine Karteikarten …', 'Writing your flashcards …'), ok: L('Karten umdrehen, ehrlich bewerten. Ich merk mir, was wackelt.', 'Flip the cards, rate yourself honestly. I keep track of what’s shaky.') },
  quiz: { t: 'Quiz', s: L('wie in der Klausur', 'like in the exam'), ic: 'quiz', c: ['#9b7cf0', '#5b3fc4'], view: () => import('./views/quizview.js'), h: L('Ich baue dein Quiz …', 'Building your quiz …'), ok: L('Klausurniveau. Wer hier durchkommt, kommt auch durch die echte.', 'Exam level. Pass this and you’ll pass the real one.') },
  podcast: { t: 'Podcast', s: 'Marie & Max', ic: 'headphones', c: ['#f47ba0', '#c8336f'], view: () => import('./views/podcast.js'), h: L('Marie und ich nehmen auf …', 'Marie and I are recording …'), ok: L('Marie erklärt, ich frag dumm nach. Läuft im Gym, in der Bahn, überall.', 'Marie explains, I ask dumb questions. Works at the gym, on the train, anywhere.') },
};
// Lange Fachwörter auf kleinen Kärtchen sauber trennen (weiches Trennzeichen)
const shy = t => EN ? String(t) : String(t).replace('Deckungsbeitragsrechnung', 'Deckungs­beitrags­rechnung').replace('Kapitalwertmethode', 'Kapital­wert­methode');
const ORDER = ['zettel', 'karten', 'quiz', 'podcast'];
// Skript-Farben wie die Bereichsfarben der App (gelb = Lernzettel/Notizen, blau = Tafel, orange = Fächer/Bibliothek)
const FACH = { db: { c: ['#ffe04a', '#ff8a1f'], ink: 'dark', ic: 'calc' }, kw: { c: ['#3cc4ff', '#4b3cf0'], ic: 'chart' }, swot: { c: ['#ff7a8a', '#c42bd6'], ic: 'apps' } };
const fach = k => FACH[k] || FACH.db;

let root = null, data = null, cur = null, fmt = null, made = new Set(), viewClean = null, offAcc = null, busy = 0, offPop = null;
const pick = a => a[Math.floor(Math.random() * a.length)];
const DATA = EN ? '/tutor/data/demo/start.en.json?v=1' : '/tutor/data/demo/start.json?v=1';
let EMB = null;   // eingebettet (Gast-Startseite in der App): { el, onUpload } – sonst eigene Seite bwlmax.de/start

// Gast-Startseite in der App: dieselbe Demo als Tutorial – Beispiel-Skript → Werkzeug → fertiges Ergebnis (ansehen + herunterladen) → eigenes Skript hochladen
export async function mountTutorial(el, { onUpload, onLogin } = {}) {
  EMB = { el, onUpload, onLogin };
  root = h('div', { class: 'bms bms-emb' });
  el.replaceChildren(root);
  if (!schonErstellt()) document.documentElement.classList.add('bm-kopflos');   // Erst nur das Tutorial: Kopfleiste kommt, sobald das erste Ergebnis fertig ist
  document.documentElement.classList.add('bm-demo');   // Beispiele kosten nichts: keine KI-Aufrufe für Gäste, solange das Tutorial offen ist
  const weg = () => { if (root && !root.isConnected) { stopTutorial(); removeEventListener('hashchange', pruef); } };
  const pruef = () => setTimeout(weg, 60);
  addEventListener('hashchange', pruef);
  offAcc = onAccount(a => { if (a) stopTutorial(); });
  helloEmb();
  window.BM_DEMO = { src: 'Gastseite' };
  track('Tutorial geöffnet', 'Gastseite');
  try { data = data || await (await fetch(DATA)).json(); } catch (e) { data = null; }
  if (!root || !root.isConnected) return;
  const st = holStand(), s = st && data && data.skripte.find(x => x.key === st.key);
  if (!s) return pickScript();
  choose(s, true);
  if (st.fmt && F[st.fmt]) { made = new Set((st.made || []).filter(k => F[k])); work(st.fmt); }
  else pickFormat();
}
function schonErstellt() { try { return !!(localStorage.getItem('bm.gastErstellt') || localStorage.getItem('bm.gastGebaut')); } catch (e) { return false; } }
// Erstes Ergebnis fertig: Kopfleiste einblenden (mit kurzem Auftritt) und merken
function kopfZeigen(merken) {
  const H = document.documentElement;
  if (merken) try { localStorage.setItem('bm.gastErstellt', '1'); } catch (e) {}
  if (!H.classList.contains('bm-kopflos')) return;
  H.classList.remove('bm-kopflos');
  if (merken && !RM) { H.classList.add('bm-kopf-neu'); setTimeout(() => H.classList.remove('bm-kopf-neu'), 1400); }
}
export function stopTutorial() {
  if (!EMB) return;
  kopfZeigen(false);
  document.documentElement.classList.remove('bm-demo');
  cleanupView();
  if (S.doc && S.doc.demo) S.doc = null;
  try { delete window.BM_DEMO; } catch (e) {}
  if (offAcc) { try { offAcc(); } catch (e) {} offAcc = null; }
  EMB = null; root = null; cur = null; fmt = null; made = new Set(); ws = null;
}
// Fortschritt oben: 1 Beispiel wählen · 2 Werkzeug · 3 Ergebnis · 4 Dein Skript
let stepsEl = null;
const SCHRITTE = EN ? ['Pick a sample script', 'Pick a tool', 'See the result', 'Upload your script'] : ['Beispiel-Skript wählen', 'Werkzeug wählen', 'Ergebnis ansehen', 'Dein Skript hochladen'];
function fortschritt(n) {
  if (!stepsEl) return;
  [...stepsEl.children].forEach((li, i) => { li.classList.toggle('on', i + 1 === n); li.classList.toggle('done', i + 1 < n); });
}
function helloEmb() {
  const fEl = h('div', { class: 'bms-face' });
  bubbleEl = h('p', { class: 'bms-say', 'aria-live': 'polite' });
  stepsEl = h('ol', { class: 'bmt-steps', 'aria-label': L('So läuft’s', 'How it works') }, SCHRITTE.map((t, i) => h('li', {}, h('span', { class: 'bmt-n' }, String(i + 1)), h('span', { class: 'bmt-t' }, t))));
  const hero = h('section', { class: 'bms-hero bmt-hero' },
    h('div', { class: 'bms-maxrow' }, fEl, h('div', { class: 'bms-bub' }, bubbleEl)),
    h('h1', {}, L('Schau dir an, was ich aus einem Skript baue.', 'See what I build from a script.'), h('span', {}, L(' Erst am Beispiel – dann mit deinem.', ' First a sample – then yours.'))));
  // Oben statt der Kopfleiste (kommt erst nach dem ersten Ergebnis): BWL-Max-Logo · die 4 Schritte · Anmelden
  const top = h('div', { class: 'bmt-top' },
    h('a', { class: 'bmt-brand', href: '/', 'aria-label': 'BWL Max' }, h('img', { src: '/tutor/img/max-fav-96.png?v=20', alt: '', width: 40, height: 40 }), h('b', {}, 'BWL Max')),
    stepsEl,
    h('button', { class: 'bmt-login', type: 'button', onclick: () => EMB && EMB.onLogin ? EMB.onLogin() : cta('Gast: Anmelden', true) }, L('Anmelden', 'Log in')));
  root.append(top, h('main', { class: 'bms-main' }, hero, h('div', { class: 'bms-stage' })));
  bubbleEl.parentElement.style.visibility = 'hidden';
  heroFace = face(fEl, {});
  setTimeout(() => heroFace && heroFace.pulse && heroFace.pulse('smug', 1500), 700);
  say(pick(EN ? ['Hey. Three scripts, all built already – while you were still ordering your oat milk latte. Pick one.', 'Dad says: whoever delegates, wins. From now on you delegate to me. Pick a script.', 'No account, no upload. Click a script and I’ll show you how to pass business school without ever going to a lecture.'] : ['Moin. Drei Skripte, alles schon fertig gebaut – während du noch deinen Hafermilch-Latte bestellt hast. Such dir eins aus.', 'Papa sagt: Wer delegiert, gewinnt. Du delegierst ab jetzt an mich. Such dir ein Skript aus.', 'Kein Konto, kein Upload. Klick ein Skript an und ich zeig dir, wie man BWL besteht, ohne je in der Vorlesung gewesen zu sein.']), 700);
}

export async function mountStart() {
  const H = document.documentElement;
  H.classList.add('bm-start', 'bm-demo');
  try { sessionStorage.setItem('tutor.hintShown', '1'); sessionStorage.setItem('bm.demoSrc', SRC_NAME); } catch (e) {}   // kein „Bleib hier“-Hinweis: die Demo hat ihren eigenen Knopf
  if (root && root.isConnected) return;
  document.title = L('BWL Max – Probier’s aus: Lernzettel, Karteikarten, Quiz & Podcast in Sekunden', 'BWL Max – Try it: study notes, flashcards, quiz & podcast in seconds');
  document.body.style.overflow = '';
  root = h('div', { id: 'bmstart', class: 'bms' });
  document.body.prepend(root);
  offAcc = onAccount(a => { if (a && root) finish(); });
  hello();
  // Max unten rechts wie auf der Startseite (Antwort-Bibliothek zuerst, sonst Gast-Regeln) + Rechner/Lexikon
  import('./assistant.js').then(m => m.mountAssistant && m.mountAssistant()).catch(e => console.warn(e));
  import('./dock.js').then(m => m.mountDock()).catch(e => console.warn(e));
  window.BM_DEMO = { src: SRC_NAME };
  track('Demo geöffnet', SRC_NAME);
  try { data = await (await fetch(DATA)).json(); } catch (e) { data = null; }
  pickScript();
}

export function unmountStart() {
  const H = document.documentElement;
  H.classList.remove('bm-start', 'bm-demo');
  cleanupView();
  if (S.doc && S.doc.demo) S.doc = null;
  try { delete window.BM_DEMO; } catch (e) {}
  if (offAcc) { try { offAcc(); } catch (e) {} offAcc = null; }
  root && root.remove(); root = null; cur = null; fmt = null; made = new Set(); ws = null;
}

// Angemeldet (über den großen Knopf oder irgendwo in der Demo): raus aus der Demo, rein in den Tutor zum Hochladen
function finish() {
  if (EMB) { stopTutorial(); return; }   // Tutorial in der App: die Seite zeichnet sich mit Konto selbst neu
  unmountStart();
  try { sessionStorage.setItem('tutor.stay', String(Date.now())); } catch (e) {}
  if (location.hash !== '#/app/tutor') location.hash = '#/app/tutor';
}

// Demo verlassen: offenes Fenster (Anmeldung) schließen, Demo abbauen, normale Startseite bwlmax.de zeigen
function leave() {
  track('Demo verlassen', made.size ? 'nach Ergebnis' : 'vor Ergebnis');
  if (document.querySelector('.modal-bg')) document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
  document.querySelectorAll('.modal-bg').forEach(m => m.remove());
  unmountStart();
  history.pushState(null, '', '/#/');
  dispatchEvent(new HashChangeEvent('hashchange'));
  window.scrollTo(0, 0);
  // Zurück-Taste führt wieder auf /start: dann die Demo frisch laden
  if (!offPop) { offPop = () => { if (/^\/start\/?$/.test(location.pathname)) location.reload(); }; addEventListener('popstate', offPop); }
}

// ---------- Kopf + Begrüßung ----------
let bubbleEl = null, heroFace = null;
function hello() {
  const mini = h('span', { class: 'mini bms-mini' });
  const top = h('header', { class: 'bms-top' },
    h('div', { class: 'bms-tl' },
      h('a', { class: 'brand bms-brand', href: '/', 'aria-label': L('BWL Max – zur Startseite', 'BWL Max – home'), title: L('Zur Startseite', 'Home'), onclick: e => { e.preventDefault(); leave(); } }, mini, h('span', { class: 'bn' }, 'BWL Max')),
      h('span', { class: 'bms-demo-pill' }, h('i'), L('Demo · ohne Konto', 'Demo · no account'))),
    h('div', { class: 'bms-tc' },
      h('button', { class: 'go-btn bms-topmade', type: 'button', onclick: () => cta('Oben: Mit deinem Skript') }, h('span', { class: 'bms-tmf' }, h('img', { src: '/tutor/img/max-fav-96.png', alt: '', width: 96, height: 96 })), h('span', {}, L('Mit deinem Skript loslegen', 'Start with your script')))),
    h('div', { class: 'bms-tr' },
      h('button', { class: 'navlogin bms-login', type: 'button', onclick: () => cta('Oben: Anmelden', true) }, L('Anmelden', 'Log in')),
      h('button', { class: 'go-btn bms-topgo', type: 'button', onclick: () => cta('Oben: Kostenlos starten') }, L('Kostenlos starten', 'Start for free'))));
  face(mini);
  const fEl = h('div', { class: 'bms-face' });
  bubbleEl = h('p', { class: 'bms-say', 'aria-live': 'polite' });
  const hero = h('section', { class: 'bms-hero' },
    h('div', { class: 'bms-maxrow' }, fEl, h('div', { class: 'bms-bub' }, bubbleEl)),
    h('h1', {}, L('Gute Entscheidung.', 'Good call.'), h('span', {}, L(' Ab hier lernst du mit mir.', ' From here on you learn with me.'))));
  root.append(h('div', { class: 'bms-bg', 'aria-hidden': 'true' }), top, h('main', { class: 'bms-main' }, hero, h('div', { class: 'bms-stage' })));
  heroFace = face(fEl, {});
  setTimeout(() => heroFace && heroFace.pulse && heroFace.pulse('smug', 1500), 700);
  say((EN ? { youtube: 'Straight from YouTube to me? Good call. You learn faster here than at 2× speed.',
    reddit: 'From Reddit to me? Good call. Here the answers are checked – not just upvoted.' } : { youtube: 'Direkt von YouTube zu mir? Gute Entscheidung. Hier lernst du schneller als mit 2×-Wiedergabe.',
    reddit: 'Von Reddit zu mir? Gute Entscheidung. Hier gibt’s Antworten, die geprüft sind – nicht nur hochgevotet.' })[SRC]
    || L('Gute Entscheidung, dass du hier bist. Die anderen sitzen noch an Folie 3.', 'Good call coming here. The others are still on slide 3.'), 500);
}
let sayTok = 0;
async function say(t, delay = 0, mood = 'idle') {
  const my = ++sayTok;
  if (delay) await sleep(delay);
  // Erst schreiben, wenn man Max auch sieht: nicht hinter der großen Begrüßung oder im Hintergrund-Tab
  let wartete = false;
  while (bubbleEl && my === sayTok && (document.querySelector('.ngreet') || document.hidden)) { wartete = true; await sleep(250); }
  if (wartete) await sleep(RM ? 0 : 900);
  if (!bubbleEl || my !== sayTok) return;
  bubbleEl.parentElement.style.visibility = '';
  bubbleEl.parentElement.classList.remove('pop'); void bubbleEl.offsetWidth; bubbleEl.parentElement.classList.add('pop');
  if (RM) { bubbleEl.textContent = t; heroFace && heroFace.set(mood); return; }
  heroFace && heroFace.set('talk');
  for (let i = 0; i <= t.length; i += 2) { if (my !== sayTok) return; bubbleEl.textContent = t.slice(0, i); await sleep(16); }
  bubbleEl.textContent = t;
  heroFace && heroFace.set(mood);
}
const stage = () => root.querySelector('.bms-stage');
const step = (n, title, sub) => h('div', { class: 'bms-sh' }, h('span', { class: 'bms-n' }, String(n)), h('div', {}, h('h2', {}, title), sub ? h('p', {}, sub) : null));
const tint = (c, ink) => ({ '--c1': c[0], '--c2': c[1] });

// ---------- 1. Skript wählen ----------
function pickScript() {
  if (!root) return;
  root.classList.remove('bms-working'); fortschritt(1);
  const st = stage(); if (!st) return;
  cleanupView();
  if (!data) { st.replaceChildren(h('p', { class: 'bms-err' }, L('Die Demo lädt gerade nicht. ', 'The demo isn’t loading right now. '), h('button', { class: 'go-btn', onclick: () => location.reload() }, L('Neu laden', 'Reload')))); return; }
  const cards = data.skripte.map((s, k) => {
    const fc = fach(s.key);
    return h('button', { class: 'bms-doc' + (fc.ink === 'dark' ? ' ink-d' : '') + (cur && cur.key === s.key ? ' on' : ''), type: 'button', style: { ...tint(fc.c), '--k': k }, onclick: () => choose(s) },
      h('span', { class: 'bms-dtop' }, h('span', { class: 'bms-fach' }, s.fach), h('span', { class: 'bms-pdf' }, 'PDF')),
      h('b', { class: 'bms-dt' }, shy(s.titel)),
      h('span', { class: 'bms-dic', 'data-icn': '1', 'aria-hidden': 'true', html: ico(fc.ic) }),
      h('small', { class: 'bms-din' }, L('Drin: ', 'Covers: ') + s.untertitel),
      h('span', { class: 'bms-dfoot' }, h('span', { class: 'bms-fol' }, h('span', { 'data-icn': '1', html: ico('file') }), L(`${s.folien} Folien`, `${s.folien} slides`)), h('span', { class: 'bms-pick' }, L('Auswählen', 'Choose'), h('span', { 'data-icn': '1', html: ico('right') }))));
  });
  st.replaceChildren(h('section', { class: 'bms-s1' },
    step(1, EMB ? L('Such dir ein Beispiel-Skript aus.', 'Pick a sample script.') : L('Such dir ein Skript aus.', 'Pick a script.'), EMB ? L('Echte Vorlesungsfolien, echter Klausurstoff. Alles schon fertig gebaut – du siehst sofort das Ergebnis.', 'Real lecture slides, real exam material. Everything’s already built – you see the result right away.') : L('Echte Vorlesungsfolien, Klausurstoff. Ich mach den Rest.', 'Real lecture slides, exam material. I do the rest.')),
    h('div', { class: 'bms-docs' }, cards),
    h('p', { class: 'bms-note' }, h('span', { html: ico('check') }), EMB ? L('Genau so läuft es danach mit deinem eigenen Skript – nur eben mit deinem Stoff.', 'It works exactly like this with your own script – just with your material.') : L('Kein Konto, keine Wartezeit. Später nimmst du einfach dein eigenes Skript.', 'No account, no waiting. Later you just use your own script.'))));
}

// Gast-Tutorial: Stand merken (Skript, Werkzeug, schon gebaut) – wer kurz zu Klausuren/Bibliothek wechselt, landet beim Zurückkommen wieder dort
function merkStand() { if (!EMB || !cur) return; try { sessionStorage.setItem('bm.tutStand', JSON.stringify({ key: cur.key, fmt, made: [...made] })); } catch (e) {} }
function holStand() { try { return JSON.parse(sessionStorage.getItem('bm.tutStand') || 'null'); } catch (e) { return null; } }
function choose(s, still) {
  cur = s; made = new Set(); fmt = null;
  window.BM_DEMO = { src: SRC_NAME, titel: s.titel, fach: s.fach };
  root.classList.remove('bms-made');
  S.doc = migrate(JSON.parse(JSON.stringify(s.doc)));   // frische Kopie: Fortschritt in der Demo bleibt nur im Speicher
  S.doc.mistakes = [];
  demoAudio(S.doc, s.key);
  if (still) return;
  track('Demo Skript gewählt', s.key);
  merkStand();
  pickFormat();
}

// Podcast mit den echten Stimmen: fertige mp3-Dateien statt KI-Aufruf. Der Player (views/podcast.js) nimmt p.audio[k]
// per Promise.resolve – hier steht pro Zeile ein „Thenable“, das die Datei erst beim Abspielen lädt (und als Base64 liefert).
function demoAudio(doc, key) {
  const p = doc.podcasts && doc.podcasts[0]; if (!p) return;
  if (EN) { p.real = false; delete p.audio; delete p.demoFile; return; }   // Englisch: deutsche Aufnahme passt nicht – die Browser-Stimme liest den englischen Text
  p.real = true; p.voice = 'max'; p.demoFile = `/tutor/audio/demo/${key}/BWL-Max-Podcast-${{ db: 'Deckungsbeitragsrechnung', kw: 'Kapitalwertmethode', swot: 'SWOT-Analyse' }[key] || key}.mp3`;
  const cache = [];
  p.audio = p.lines.map((_, k) => ({ then(ok, bad) {
    cache[k] ||= fetch(`/tutor/audio/demo/${key}/${String(k).padStart(2, '0')}.mp3?v=1`).then(r => { if (!r.ok) throw new Error('Audio fehlt'); return r.arrayBuffer(); })
      .then(b => { const u = new Uint8Array(b); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); })
      .catch(e => { cache[k] = null; throw e; });
    return cache[k].then(ok, bad);
  } }));
}

// ---------- 2. Format wählen ----------
function pickFormat() {
  const st = stage(); fortschritt(2);
  const fc = fach(cur.key);
  const tiles = ORDER.map((k, i) => { const f = F[k]; return h('button', { class: 'bms-fmt' + (f.ink === 'dark' ? ' ink-d' : ''), type: 'button', 'data-k': k, style: { ...tint(f.c), '--k': i }, onclick: e => pressed(e.currentTarget, k) },
    h('span', { class: 'bms-fi', 'data-icn': '1', html: ico(f.ic) }), h('span', { class: 'bms-ft' }, h('b', {}, f.t), h('small', {}, f.s)), h('span', { class: 'bms-fgo', 'data-icn': '1', html: ico('right') })); });
  st.replaceChildren(h('section', { class: 'bms-s2' },
    h('div', { class: 'bms-chosen' }, h('span', { class: 'bms-ci', 'data-icn': '1', style: tint(fc.c), html: ico('file') }), h('span', {}, h('small', {}, L('Dein Skript', 'Your script')), h('b', {}, cur.doc.name)), h('button', { class: 'btn sm bms-change', type: 'button', onclick: () => { pickScript(); stage().scrollIntoView({ block: 'start', behavior: RM ? 'auto' : 'smooth' }); } }, L('Ändern', 'Change'))),
    step(2, L('Was soll ich dir draus bauen?', 'What should I build from it?'), L('Such aus. Dauert bei mir zwei Sekunden – bei deiner Lerngruppe zwei Wochen.', 'Choose. Takes me two seconds – your study group two weeks.')),
    h('div', { class: 'bms-fmts' }, tiles)));
  say(pick(EN ? ['Solid script. I’d have written it better on the yacht, but fine. What should I build?', 'Good choice. Now tell me what you want – I’ve got tennis with Dad’s tax advisor at three.', 'Acceptable. Notes, cards, quiz or podcast? I build all four faster than you find your timetable.'] : ['Solides Skript. Auf der Yacht hätte ich’s besser geschrieben, aber okay. Was soll ich draus bauen?', 'Gute Wahl. Jetzt sag, was du willst – um drei hab ich Tennis mit Papas Steuerberater.', 'Akzeptabel. Zettel, Karten, Quiz oder Podcast? Ich bau alle vier schneller, als du deinen Stundenplan findest.']));
  requestAnimationFrame(() => { const r = st.getBoundingClientRect(); if (r.top > innerHeight * .55 || r.top < 0) st.scrollIntoView({ block: 'start', behavior: RM ? 'auto' : 'smooth' }); });
}
// Gewählte Kachel kurz „drücken“, dann geht’s in die Arbeitsfläche
async function pressed(el, k) {
  if (root.querySelector('.bms-fmt.go')) return;
  el.classList.add('go');
  await sleep(RM ? 0 : 260);
  work(k);
}

// ---------- 3. Arbeitsfläche: Ergebnis in der echten Ansicht ----------
let ws = null;
function work(k) {
  root.classList.add('bms-working');
  const st = stage();
  // Kein Wechsel-Band mehr: wer ein Format gewählt hat, ist in diesem Bereich (nur das Skript lässt sich wechseln)
  const area = h('span', { class: 'bms-area' });
  const body = h('div', { class: 'bms-view' });
  const more = h('div', { class: 'bms-morew' });
  extra = 0;
  const fc = fach(cur.key);
  const sub = h('small', {}, L('Skript wechseln', 'Change script'));
  ws = { body, sub, area, more };
  st.replaceChildren(h('section', { class: 'bms-work' },
    h('div', { class: 'bms-whead' },
      h('button', { class: 'bms-wdoc', type: 'button', title: L('Anderes Skript wählen', 'Pick another script'), onclick: () => { pickScript(); window.scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }); } },
        h('span', { class: 'bms-ci', 'data-icn': '1', style: tint(fc.c), html: ico(fc.ic) }), h('b', {}, cur.titel), sub),
      area,
      h('button', { class: 'bms-dl bms-dl-s', type: 'button', title: L('Als Datei herunterladen – kostenlos, ohne Konto', 'Download as a file – free, no account'), onclick: () => download() }, h('span', { 'data-icn': '1', html: ico('download') }), L('Herunterladen', 'Download')),
      EMB ? h('button', { class: 'go-btn bmt-own bmt-own-s', type: 'button', onclick: () => { track('Tutorial: eigenes Skript oben', ''); hochladen(); } }, h('span', { 'data-icn': '1', html: ico('upload') }), L('Eigenes Skript hochladen', 'Upload your own script')) : null),
    body,
    more,
    band()));
  open(k); fortschritt(3);
  if (EMB) setTimeout(() => { if (EMB) kopfZeigen(true); }, RM ? 0 : 2800);   // nach der „Max erstellt …“-Bühne
  if (EMB) { const t = root.getBoundingClientRect().top; if (t < 0 || t > innerHeight * .4) root.scrollIntoView({ block: 'start', behavior: 'auto' }); } else window.scrollTo({ top: 0, behavior: 'auto' });
}
function cleanupView() { try { viewClean && viewClean(); } catch (e) {} viewClean = null; }

async function open(k, arg) {
  if (!ws) return;
  const my = ++busy;
  cleanupView();
  fmt = k; merkStand();
  { const f0 = F[k]; ws.area.className = 'bms-area' + (f0.ink === 'dark' ? ' ink-d' : ''); for (const [n, v] of Object.entries(tint(f0.c))) ws.area.style.setProperty(n, v); ws.area.replaceChildren(h('span', { class: 'bms-ai', 'data-icn': '1', html: ico(f0.ic) }), h('b', {}, f0.t)); }
  ws.sub.textContent = L('Skript wechseln', 'Change script'); ws.sub.classList.remove('busy');
  const f = F[k], fresh = !made.has(k);
  const inner = h('div', { class: 'bms-vin' });
  const ctx = { doc: S.doc, arg: arg !== undefined ? arg : k === 'quiz' ? 'q-' + S.doc.quizzes[0].id : null, go: (t, x) => (t === fmt ? open(t, x || null) : EMB && F[t] ? open(t, x || null) : cta('Weiter: ' + t)), ask: t => askMax(t) };
  if (fresh) { inner.classList.add('bms-pre'); track('Demo erstellt', `${cur.key} · ${k}`); ws.sub.textContent = f.h; ws.sub.classList.add('busy'); }
  // Vorab: kurz sichtbar „Max erstellt …“ (eigene Bühne in Bereichsfarbe), dann baut sich das Ergebnis auf
  if (fresh && !RM) {
    const NAME = (EN ? { zettel: 'your study notes', karten: 'your flashcards', quiz: 'your quiz', podcast: 'your podcast' } : { zettel: 'deinen Lernzettel', karten: 'deine Karteikarten', quiz: 'dein Quiz', podcast: 'deinen Podcast' })[k] || L('das', 'it');
    const SCHR = (EN ? { zettel: ['Reading the script', 'Pulling out the essentials', 'Writing notes with a mind map'], karten: ['Reading the script', 'Finding exam questions', 'Writing flashcards'], quiz: ['Reading the script', 'Building typical exam questions', 'Double-checking the answers'], podcast: ['Reading the script', 'Writing the conversation', 'Recording the voices'] } : { zettel: ['Skript lesen', 'Das Wichtigste rausziehen', 'Lernzettel mit Mindmap schreiben'], karten: ['Skript lesen', 'Klausurfragen finden', 'Karteikarten schreiben'], quiz: ['Skript lesen', 'Typische Klausurfragen bauen', 'Lösungen nachrechnen'], podcast: ['Skript lesen', 'Gespräch schreiben', 'Stimmen einsprechen'] })[k] || L(['Skript lesen', 'Bauen', 'Prüfen'], ['Reading', 'Building', 'Checking']);
    const mx = h('div', { class: 'bms-mk-face' });
    const fun = h('div', { class: 'bms-mk-fun', 'aria-hidden': 'true' }, [0, 1, 2, 3, 4, 5].map(i => h('span', { style: { '--i': i }, 'data-icn': '1', html: ico(f.ic) })));
    const liste = h('ul', { class: 'bms-mk-ls' }, SCHR.map((t, i) => h('li', { style: { '--i': i } }, h('span', { class: 'bms-mk-ck', 'data-icn': '1', html: ico('check') }), t)));
    const card = h('div', { class: 'bms-mk-c' + (f.ink === 'dark' ? ' ink-d' : ''), style: tint(f.c) },
      h('div', { class: 'bms-mk-top' }, fun, mx, h('span', { class: 'bms-mk-i', 'data-icn': '1', html: ico(f.ic) })),
      h('b', {}, L(`Max erstellt ${NAME} …`, `Max is building ${NAME} …`)), h('small', {}, cur.titel), liste, h('div', { class: 'bms-mk-bar' }, h('i')));
    const stage = h('div', { class: 'bms-mk' }, card);
    ws.body.replaceChildren(stage);
    const mf = face(mx, { follow: false }); mf.set('think');
    const li = [...liste.children];
    const T = [0, 700, 1400];
    T.forEach((t, i) => setTimeout(() => { if (my !== busy) return; li[i].classList.add('on'); if (i) li[i - 1].classList.add('ok'); mf.set(i === 2 ? 'talk' : 'think'); }, t));
    await new Promise(r => setTimeout(r, 2100));
    if (my !== busy) return;
    li[2].classList.add('ok'); mf.set('happy'); card.classList.add('fertig');
    await new Promise(r => setTimeout(r, 520));
    if (my !== busy) return;
  }
  ws.body.replaceChildren(inner);
  if (fresh) { ws.body.style.minHeight = Math.max(560, innerHeight - 120) + 'px'; }
  try {
    const mod = await f.view();
    if (my !== busy) return;
    const out = await mod.render(inner, ctx);
    if (my !== busy) return;
    viewClean = typeof out === 'function' ? out : null;
    // Karteikarten: gleich lernen (Stapel öffnen) statt Übersicht
    if (k === 'karten' && arg == null) { const b = inner.querySelector('.list .li') || inner.querySelector('.vh .btn.primary'); if (b) b.click(); }
    if (k === 'zettel') polishZettel(inner);
  } catch (e) { console.error(e); }
  if (fresh) {
    await build(k, inner, my);
    if (my !== busy) return;
    made.add(k); merkStand();
    ws.body.style.minHeight = '';
    root.classList.add('bms-made');
    ws.sub.textContent = L('Skript wechseln', 'Change script'); ws.sub.classList.remove('busy');
    if (!extra) offerMore();
  } else inner.classList.add('bms-in');
}

// Nach dem ersten Ergebnis: genau EIN weiteres Format anbieten (Podcast immer zuerst). Danach nichts mehr – dann zählt nur noch der Knopf.
let extra = 0;
function offerMore() {
  extra = 1;
  const rest = ['podcast', ...ORDER.filter(x => x !== 'podcast')].filter(x => x !== fmt);
  const tiles = rest.map((k, i) => { const f = F[k]; return h('button', { class: 'bms-fmt' + (f.ink === 'dark' ? ' ink-d' : '') + (i === 0 ? ' bms-top1' : ''), type: 'button', 'data-k': k, style: { ...tint(f.c), '--k': i }, onclick: e => takeMore(e.currentTarget, k) },
    i === 0 ? h('span', { class: 'bms-tip' }, L('Empfohlen', 'Recommended')) : null,
    h('span', { class: 'bms-fi', 'data-icn': '1', html: ico(f.ic) }), h('span', { class: 'bms-ft' }, h('b', {}, f.t), h('small', {}, f.s)), h('span', { class: 'bms-fgo', 'data-icn': '1', html: ico('right') })); });
  ws.more.replaceChildren(h('section', { class: 'bms-more' },
    h('div', { class: 'bms-eye' }, L('Eins geht noch', 'One more')),
    h('h3', {}, L('Soll ich dir noch was draus bauen?', 'Want me to build something else from it?')),
    h('div', { class: 'bms-fmts bms-fmts3' }, tiles)));
}
async function takeMore(el, k) {
  if (extra === 2) return;
  extra = 2;
  el.classList.add('go');
  track('Demo zweites Format', `${cur.key} · ${k}`);
  await sleep(RM ? 0 : 260);
  ws.more.replaceChildren();
  window.scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' });
  open(k);
}

// Lernzettel in der Demo: Kernaussagen als nummerierte Liste, Formeln dezent hervorgehoben (nur Anzeige, Text bleibt gleich)
function polishZettel(inner) {
  const FX = /(?<![\wäöüß])((?:[A-Za-z]{1,2}\d?\*?|\d+))((?:\s*[=−+/>·]\s*(?:[A-Za-z]{1,2}\d?\*?|\d+)(?![\wäöüß]))+)/g;
  inner.querySelectorAll('.zt-tl li > span:last-child').forEach(sp => {
    const t = sp.textContent; if (!FX.test(t)) return; FX.lastIndex = 0;
    const parts = []; let last = 0;
    t.replace(FX, (m, a, b, i) => { parts.push(t.slice(last, i), h('code', { class: 'bms-fx' }, m)); last = i + m.length; return m; });
    parts.push(t.slice(last));
    if (parts.map(x => typeof x === 'string' ? x : x.textContent).join('') === t) sp.replaceChildren(...parts.filter(x => x !== ''));
  });
  const tl = inner.querySelector('.zt-tlh b'); if (tl) tl.prepend(h('span', { class: 'bms-tli', 'data-icn': '1', html: ico('note') }));
}

// Erstell-Animation: das echte Ergebnis baut sich sichtbar auf (ca. 2 s). Überschrift tippt sich, Blöcke und Zeilen
// erscheinen nacheinander, die Mindmap wächst (ihre eigene Aufbau-Animation startet, sobald sie sichtbar wird).
async function build(k, inner, my) {
  const T0 = performance.now();
  const view = inner.querySelector('.view-in') || inner;
  const SUB = { zettel: '.zt-tl li', karten: '.fc-stage > *', quiz: '.qcard > *', podcast: '.script .line' };
  const steps = [];
  for (const c of view.children) {
    const subs = [...c.querySelectorAll(SUB[k])];
    const mm = c.querySelector('.mindmap');
    steps.push({ el: c, mm: !!mm, w: c.matches('.vh, .qwrap, .pod') || c.querySelector('h2') ? 2 : 1 });
    subs.forEach(s => steps.push({ el: s, sub: true, w: .7 }));
  }
  // Mindmap erst ins Layout, wenn sie dran ist (sonst wächst sie unsichtbar)
  steps.forEach(s => { s.el.classList.add('bms-u'); if (s.mm || (s.sub && k !== 'karten')) s.el.classList.add('bms-u-none'); });   // Zeilen erst ins Layout, wenn sie dran sind: die Karte wächst mit
  inner.classList.remove('bms-pre');
  if (RM) { steps.forEach(s => { s.el.style.animation = 'none'; s.el.classList.remove('bms-u', 'bms-u-none'); }); return; }
  const T = 1900, totalW = steps.reduce((a, s) => a + s.w, 0) || 1;
  let below = false;
  for (const s of steps) {
    if (my !== busy) return;
    s.el.classList.remove('bms-u-none'); s.el.classList.add('bms-u-on');
    const head = !s.sub && s.el.querySelector('.vh h2, :scope > h2, .pst-cap b, .q');
    if (head && !below) typeIn(head, 360);
    if (!below && s.el.getBoundingClientRect().top > innerHeight - 40) below = true;   // Rest liegt unter dem Rand: ohne Warten
    if (!below) await sleep(Math.min(320, T * s.w / totalW + (head ? 120 : 0)));
  }
  const rest = 2000 - (performance.now() - T0);
  if (rest > 0) await sleep(rest);
  // Aufräumen ohne Flackern: eigene Einblend-Animationen der Ansicht nicht noch einmal abspielen
  inner.querySelectorAll('.bms-u').forEach(e => { e.style.animation = 'none'; e.classList.remove('bms-u', 'bms-u-on', 'bms-u-none'); });
}
async function typeIn(el, ms) {
  if (el.children.length) return;
  const t = el.textContent; if (!t || t.length > 140) return;
  el.style.minHeight = el.offsetHeight + 'px';
  const n = t.length, st = performance.now();
  el.textContent = '';
  el.classList.add('bms-typing');
  while (true) {
    const p = Math.min(1, (performance.now() - st) / ms);
    el.textContent = t.slice(0, Math.ceil(n * p));
    if (p >= 1) break;
    await new Promise(r => requestAnimationFrame(r));
  }
  el.classList.remove('bms-typing'); el.style.minHeight = '';
}

// „Max fragen“ aus den Ansichten (Begriff antippen, Quizfrage erklären …): direkt an Max unten rechts
async function askMax(t) {
  track('Demo Max gefragt', fmt || '');
  try { const m = await import('./assistant.js'); const a = m.mountAssistant && m.mountAssistant(); if (a && t) return a.ask(String(t)); if (a) return a.open(); } catch (e) { console.warn(e); }
  cta('Max fragen');
}

// ---------- Herunterladen (ohne Konto, ohne KI) ----------
async function download() {
  const E = await import('./export.js');
  const d = S.doc;
  track('Demo heruntergeladen', `${cur.key} · ${fmt}`);
  const P = d.podcasts[0];
  const o = { zettel: () => E.optsSummary(d), karten: () => E.optsDeck(d.decks, d), quiz: () => E.optsQuiz(d.quizzes[0], d), podcast: () => E.optsPodcast(P, d) }[fmt];
  E.pick(o ? o() : []);
}

// ---------- Großer Knopf unter dem Ergebnis ----------
function band() {
  const fEl = h('div', { class: 'bms-bface' });
  const el = h('section', { class: 'bms-band' },
    h('div', { class: 'bms-bl' }, fEl,
      h('div', {}, h('div', { class: 'bms-eye' }, EMB ? L('Schritt 4 · Und jetzt du', 'Step 4 · Your turn') : L('Und jetzt du', 'Your turn')), h('h2', {}, L('Das war mein Beispiel. ', 'That was my sample. '), h('span', {}, L('Jetzt dein Skript.', 'Now your script.'))),
        h('p', {}, EMB ? L('Genau so – nur aus deinen Vorlesungsfolien. Lad dein Skript hoch, such dir aus, was ich bauen soll, und es ist in Minuten fertig. Ein Konto brauchst du erst, wenn dein Ergebnis bereit ist.', 'Exactly like this – just from your lecture slides. Upload your script, pick what I should build, and it’s ready in minutes. You only need an account once your result is ready.') : L('Lad deine Vorlesungsfolien hoch – ich bau dir daraus Lernzettel, Karteikarten, Quiz und Podcast. Genau dein Stoff, genau deine Klausur.', 'Upload your lecture slides – I’ll turn them into study notes, flashcards, a quiz and a podcast. Your material, your exam.')))),
    h('div', { class: 'bms-br' },
      h('button', { class: 'go-btn go-lg bms-hero-btn', type: 'button', onclick: () => EMB ? hochladen() : cta('Hero-Knopf') }, EMB ? L('Mein Skript hochladen', 'Upload my script') : L('Mit meinem Skript loslegen', 'Start with my script')),
      h('small', {}, h('span', { html: ico('check') }), EMB ? L('PDF, PowerPoint, Word oder Foto · kostenlos', 'PDF, PowerPoint, Word or photo · free') : L('Kostenloses Konto · mit Google oder E-Mail · keine Kreditkarte', 'Free account · with Google or email · no credit card'))));
  const fc = face(fEl, {}); setTimeout(() => fc.set('smug'), 300);
  return el;
}

// Tutorial: eigenes Skript hochladen – ab hier normale Gast-Regeln (KI frei für das eine Ergebnis, danach Anmelden)
function hochladen() {
  track('Tutorial: eigenes Skript', fmt || '');
  fortschritt(4);
  const E = EMB; document.documentElement.classList.remove('bm-demo');
  if (E && E.onUpload) E.onUpload();
}

// Anmeldung: die bestehende (Google + E-Mail-Code). Quelle wird mitgegeben (Ereignis „Anmeldefenster gesehen“ · Detail).
async function cta(where, login = false) {
  track('Demo Konto-Knopf', where);
  const { openAuth, openLogin } = await import('./account.js');
  const why = `Demo ${SRC_NAME}`.slice(0, 30);
  // Im Anmeldefenster: deutlich „Zurück zur Demo“ (schließt nur das Fenster)
  let n = 0; const t = setInterval(() => {
    const m = document.querySelector('.modal.login');
    if (m && !m.querySelector('.bms-back')) m.prepend(h('button', { class: 'bms-back', type: 'button', onclick: () => { const x = m.querySelector('.lclose, .mx'); if (x) x.click(); else document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); } }, h('span', { 'data-icn': '1', html: ico('left') }), L('Zurück zur Demo', 'Back to the demo')));
    if (m || ++n > 60) clearInterval(t);
  }, 40);
  const ok = login ? await openLogin({ why }) : await openAuth({
    registerTitle: L('Jetzt mit deinem Skript – kostenlos', 'Now with your script – free'),
    registerSub: L('Kostenloses Konto in 30 Sekunden. Danach lädst du dein Skript hoch und ich bau dir alles aus deinem Stoff.', 'Free account in 30 seconds. Then you upload your script and I build everything from your material.'),
    loginTitle: L('Willkommen zurück', 'Welcome back'), why });
  if (ok && getAccount()) finish();
}
