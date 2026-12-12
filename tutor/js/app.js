import * as MMA from './maxmode.js';
// App-Rahmen: Seitenleiste mit Skripten, Tabs, Upload, Kontingent
import { $, $$, h, ico, toast, modal, ago, ls } from './util.js';
import { face } from './face.js';
import { S, refreshList, openDoc, createDoc, removeDoc, lastDocId, save, onChange, SAMPLE, mastery } from './state.js';
import { ACCEPT } from './ingest.js';
import { onQuota, currentQuota, ask, getAccount, onAccount } from './api.js';
import { accountChip, refreshAccount, openLogin, openAccount, openAuth } from './account.js';
import { getOutLang, setOutLang, L, LOCALE, lang, setLang } from './i18n.js';
import { canSwitch } from './skin.js';
import { landingTopic } from './themen.js';
import { lines as maxLines, getSpice } from './max.js';
import { apiError, thought, isPhone, overlayBusy, LAPTOP_LINE, adsLanding } from './ui.js';
import { exportAll, importAll, wipe } from './db.js';
import { applyThemeButtons } from './theme.js';
import { feedbackButton, openFeedback } from './feedback.js';
import { fly } from './flight.js';
import { homeBeta } from './beta.js';
import { looseBoards } from './lib.js';
import './wardrobe.js';
import './los.js';
import './persona.js';

const TABS = [
  ['hub', L('Übersicht', 'Overview'), 'home'],
  ['plan', L('Klausurplan', 'Exam plan'), 'calendar'],
  ['tutor', 'Max', 'chat'],
  ['pfad', L('Lernpfad', 'Study path'), 'path'],
  ['quiz', 'Quiz', 'quiz'],
  ['karten', L('Karten', 'Flashcards'), 'cards'],
  ['podcast', 'Podcast', 'pod'],
  ['zettel', L('Lernzettel', 'Study sheet'), 'brain'],
];
const VIEWS = {
  hub: () => import('./views/hub.js'),
  plan: () => import('./views/plan.js'),
  tutor: () => import('./views/tutor.js'),
  pfad: () => import('./views/path.js'),
  quiz: () => import('./views/quizview.js'),
  karten: () => import('./views/cards.js'),
  podcast: () => import('./views/podcast.js'),
  zettel: () => import('./views/summary.js'),
};

let shell = null;
let current = { key: '', cleanup: null };
// Vorherige Seite (für „Zurück“ auf Seiten ohne Reiter)
let prevHash = '', curHash = location.hash;
addEventListener('hashchange', () => { prevHash = curHash; curHash = location.hash; });
// Aus dem Klausur-Fahrplan an die Tafel: Leiste „Sitzt – weiter“ (fpleiste.js)
// Drag & Drop überall in der App (drop.js)
import('./drop.js').then(m => m.ueberall()).catch(() => {});
if (/[?&]fp=/.test(location.search)) import('./fpleiste.js').then(m => m.mount()).catch(() => {});
if (/[?&](thema|q)=/.test(location.search) && !/[?&](gclid|gbraid|wbraid)=/.test(location.search)) setTimeout(() => { if (getAccount()) import('./xp.js').then(m => m.gib('tafel', m.PUNKTE.tafel)).catch(() => {}); }, 6000);
let asstMod = null;   // schwebender Max (für den Kopf-Flug zwischen Tutor-Raum und unten rechts)

// Alles, was „mit Max reden“ heißt, läuft über den schwebenden Max (wenn er nicht ausgeblendet ist)
export async function viaMax(fn) {
  try {
    const m = await import('./assistant.js');
    if (!m.isAssistantEnabled()) return false;
    const a = m.mountAssistant(); if (!a || !a.ask) return false;
    document.querySelector('#app .app.sideopen')?.classList.remove('sideopen');
    fn(a); return true;
  } catch (e) { console.warn(e); return false; }
}
export const talkToMax = async () => { if (!(await import('./maxmode.js')).voiceOn()) { location.hash = '#/app/tutor'; return; }   // ohne Sprache: einfach in den Tutor (tippen)
 if (!getAccount()) { const ok = await openAuth({ title: L('Gespräch mit Max freischalten', 'Unlock talking to Max'), registerTitle: L('Gespräch mit Max freischalten', 'Unlock talking to Max'), sub: L('Kostenloses Konto – mit Google in zwei Klicks. Danach redest du einfach los.', 'Free account – two clicks with Google. Then just start talking.'), why: 'Sprechen', strong: true }); if (!ok || !getAccount()) return; } if (!(await viaMax(a => a.talk()))) { const { openVoice } = await import('./voice.js'); openVoice({}); } };
export function go(path) { location.hash = '#/app' + (path ? '/' + path : ''); }

function buildShell() {
  const root = $('#app');
  const fileIn = h('input', { type: 'file', class: 'sr', accept: ACCEPT, id: 'fileApp', multiple: true });
  fileIn.addEventListener('change', () => { if (fileIn.files.length) { const fs = [...fileIn.files]; if (!(window.__bmStage && window.__bmStage(fs))) startUpload(fs); } fileIn.value = ''; });   // Startseite: Datei erst zeigen, dann wählen, was daraus wird
  // Screenshot einfügen (⌘V / Strg+V) – landet direkt in der Einordnung
  document.addEventListener('paste', e => {
    if (!location.hash.startsWith('#/app') || current.key === 'ingest') return;
    const a = document.activeElement; if (a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return;
    const fs = [...(e.clipboardData?.files || [])].filter(f => /^image\/|pdf/.test(f.type));
    if (!fs.length) return;
    e.preventDefault(); startUpload(fs.map((f, i) => f.name && f.name !== 'image.png' ? f : new File([f], `Screenshot ${new Date().toLocaleDateString(LOCALE)}${fs.length > 1 ? ' ' + (i + 1) : ''}.png`, { type: f.type })));
  });
  const quotaEl = h('div', { class: 'quota', hidden: true });
  const faceEl = h('span', { class: 'mini', style: { width: '28px', height: '28px' } });
  const isMob = () => matchMedia('(max-width: 760px)').matches;
  const tool = (tag, attrs, ic, label, extra) => h(tag, Object.assign({ class: 'doc-item' }, tag === 'button' ? { type: 'button' } : {}, attrs), h('span', { html: ico(ic) }), h('span', { class: 'nm' }, label), extra || null);
  // Links: nur noch Neuer Stoff + Werkzeuge (offen, nicht versteckt)
  const side = h('aside', { class: 'side' },
    h('div', { class: 'top' },
      h('a', { class: 'brand', href: '#/' }, faceEl, 'BWL Max', h('small', {}, 'Beta')),
      h('span', { style: { flex: 1 } }),
      // Sprache + Hell/Dunkel stehen oben neben der Suche; am Handy hier
      h('span', { class: 'side-mobset' }, langSwitch(), h('button', { class: 'iconbtn', 'data-theme-toggle': '', 'aria-label': L('Hell/Dunkel', 'Light/Dark') })),
      h('button', { class: 'iconbtn side-col', type: 'button', 'aria-label': L('Seitenleiste einklappen', 'Collapse sidebar'), title: L('Einklappen (Strg/⌘ + \\)', 'Collapse (Ctrl/⌘ + \\)'), html: ico('sidebar'), onclick: () => setSide(false) })),
    h('div', { class: 'scroll' },
      h('label', { class: 'btn primary side-new', for: 'fileApp' }, h('span', { html: ico('plus') }), L('Neuer Stoff', 'Add material')), fileIn,
      h('div', { class: 'grp' }, 'Tools'),
      h('div', { class: 'side-tools' },
        homeBeta() || !MMA.voiceOn() ? null : tool('button', { onclick: () => talkToMax() }, 'mic', L('Sprich mit mir', 'Talk to me')),
        // Testdesign (nur Bens Konto): schlanke Liste – Trainer, Rechner, Challenge, Duell, Fortschritt
        document.documentElement.dataset.nv ? null : tool('button', { onclick: () => topicPrompt() }, 'bulb', L('Ich erklär dir ein Thema', 'I’ll explain a topic')),
        document.documentElement.dataset.nv ? null : tool('button', { onclick: () => examTool(), 'data-nav': 'exam' }, 'exam', L('Klausur-Simulator', 'Exam simulator')),
        ...(document.documentElement.dataset.nv ? [] : [
        tool('a', { href: homeBeta() ? '#/app/ueben' : '#/app/trainer', 'data-nav': 'trainer' }, 'whistle', L('BWL-Trainer', 'Business trainer')),
        document.documentElement.dataset.nv ? null : tool('a', { href: '#/app/trainer/buchung', 'data-nav': 'foto', onclick: () => setTimeout(() => toast(L('Löse die Aufgabe auf Papier und tipp unten auf „Foto deiner Lösung“ – ich trag sie ein und du prüfst.', 'Solve it on paper and tap “Photo of your solution” below – I’ll fill it in and you check.'), 5200), 400) }, 'camera', L('Fotocheck Buchungssätze', 'Photo check: entries')),
        tool('a', { href: '#/app/rechner', 'data-nav': 'rechner' }, 'calc', L('Rechner', 'Calculators')),
        tool('a', { href: '#/app/challenge', 'data-nav': 'challenge' }, 'trophy', L('Wochen-Challenge', 'Weekly challenge'), h('span', { class: 'lockb', 'data-lockb': '', html: ico('lock') })),
        tool('a', { href: '#/app/duell', 'data-nav': 'duell' }, 'spark', L('BWL-Duell', 'Business duel')),
        tool('a', { href: '#/app/schach', 'data-nav': 'schach' }, 'trophy', L('BWL-Schach', 'Business chess'), h('span', { class: 'newb' }, L('Neu', 'New')))]),
        document.documentElement.dataset.nv && !document.documentElement.dataset.nv ? tool('a', { href: '#/app/fortschritt', 'data-nav': 'fortschritt' }, 'chart', L('Fortschritt', 'Progress')) : null,
        ...(document.documentElement.dataset.nv ? sideExtras(tool) : []))),
    // Unten: klein und ruhig – Sprache, Konto, Menü; Kündigen bleibt sichtbar (§ 312k BGB)
    h('div', { class: 'bottom' }, ...(sideExtras.bottom || []), quotaEl,
      h('button', { class: 'side-fb', type: 'button', onclick: () => openFeedback() }, h('span', { class: 'side-fb-i', html: ico('chat') }), h('span', {}, h('b', {}, L('Feedback geben', 'Give feedback')), h('small', {}, L('Was fehlt? Was nervt? Wir lesen alles.', 'Missing something? Annoyed? We read it all.')))),
      outLangSwitch(),
      h('div', { class: 'side-acc' }, accountChip(), sideMenuBtn()),
      h('div', { class: 'side-fine' }, h('button', { type: 'button', onclick: e => openSideMenu(e.currentTarget, 'recht') }, L('Rechtliches', 'Legal')), h('span', {}, '·'), h('a', { href: legalHref('kuendigen') }, L('Verträge kündigen', 'Cancel contracts')))));
  // Oben: die festen Bereiche – immer da, auch mit eingeklappter Seitenleiste
  const navA = (key, href, ic, label) => h('a', { class: 'tn', href, 'data-tn': key }, h('span', { html: ico(ic) }), h('span', { class: 'tn-l' }, label));
  // Erster Bereich: mit Konto „Mission“ (Tagesmission, Level, Fahrplan), ohne Konto weiter „Tutor“
  function tutorLabel() { const el = h('span', { class: 'tn-l' }); const set = () => { el.textContent = document.documentElement.dataset.nv ? L('Heute', 'Today') : 'Tutor'; }; set(); onAccount(set); return el; }
  // „Meine Klausuren“: eigenes Klausur-Symbol und der Countdown bis zur nächsten Klausur direkt im Knopf
  const klNav = () => {
    const cd = h('small', { class: 'tn-cd', hidden: true });
    const rg = h('span', { class: 'tn-rg', hidden: true });   // heutiges Fahrplan-Paket als kleiner Ring (offene Ringe wollen geschlossen werden)
    const a = h('a', { class: 'tn tn-kl', href: '#/app/klausuren', 'data-tn': 'faecher' }, h('span', { html: ico('klausur') }), h('span', { class: 'tn-l' }, L('Meine Klausuren', 'My exams')), cd, rg);
    const ring = (K, x) => import('./fahrplan.js').then(FP => {
      if (!x || !FP.themenGeladen()) { rg.hidden = true; if (x && !FP.themenGeladen()) FP.ladeThemen().then(() => ring(K, K.nextExam())); return; }
      const P = (x.f.docs || []).length ? null : FP.planFuer(x.f);
      if (!P || !P.heute.length || !P.offen.length) { rg.hidden = true; return; }
      const n = P.heute.length - P.heuteOffen.length, voll = !P.heuteOffen.length;
      rg.hidden = false; rg.classList.toggle('voll', voll); rg.style.setProperty('--p', String(Math.round(100 * n / P.heute.length)));
      rg.innerHTML = voll ? ico('check') : ''; rg.title = voll ? L('Heute geschafft', 'Done for today') : L(`Heute ${n} von ${P.heute.length} Themen`, `Today ${n} of ${P.heute.length} topics`);
    }).catch(() => {});
    const paint = () => import('./views/klausuren.js').then(K => { const x = K.nextExam(); ring(K, x); cd.hidden = !x; if (x) { cd.textContent = x.days === 0 ? L('heute', 'today') : x.days === 1 ? L('morgen', 'tmrw') : L(`${x.days} T.`, `${x.days} d`); a.title = L(`Nächste: ${x.f.name} in ${x.days} Tagen`, `Next: ${x.f.name} in ${x.days} days`); } }).catch(() => {});
    import('./me.js').then(Mx => Mx.onMe(paint)).catch(() => {}); paint(); setInterval(paint, 30 * 6e4);
    return a;
  };
  // Tutor-Knopf: der lebendige Max (blinzelt, schaut mit), mit demselben Outfit wie überall
  const tnFi = h('span', { class: 'tn-fi' }); face(tnFi, { follow: true });
  { let t = 0; tnFi.addEventListener('pointerenter', () => { if (Date.now() - t < 900) return; t = Date.now(); try { tnFi.__face.pulse('happy', 1300); } catch (x) {} }); }
  const tnFace = h('span', { class: 'tn-face tn-face-anim' }, tnFi);
  // „Heute“ (angemeldet, neues Design): Kalenderblatt mit heutigem Datum statt Max-Gesicht (Ben 12.12.)
  const tnKal = h('span', { class: 'tn-kal', 'aria-hidden': 'true', html: `<svg class="ico" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 9.6h17M8 3v4M16 3v4"/><text x="12" y="18.2" text-anchor="middle" font-size="7.6" font-weight="800" font-family="system-ui,sans-serif" fill="currentColor" stroke="none">${new Date().getDate()}</text></svg>` });   // Strich-Icon wie die anderen Reiter
  const tnPunkt = h('span', { class: 'tn-punkt', 'aria-hidden': 'true' });
  const tnIcon = h('span', { class: 'tn-ic' }, tnFace, tnKal, tnPunkt);
  const tnSet = () => { const heute = !!document.documentElement.dataset.nv;   // auch Gäste: „Heute“ mit Kalenderblatt statt Max-Logo (Ben 12.12.)
  tnFace.hidden = heute; tnKal.hidden = !heute; tnPunkt.hidden = !!getAccount() || !!ls.get('bm.heuteKlick', 0); };
  tnSet(); onAccount(tnSet);
  const topnav = h('nav', { class: 'topnav', 'aria-label': L('Bereiche', 'Sections') },
    h('a', { class: 'tn tn-tutor', href: '#/app/tutor', 'data-tn': 'tutor', onclick: e => { ls.set('bm.heuteKlick', 1); tnPunkt.hidden = true; tutorFromAd(e); } }, tnIcon, tutorLabel()), h('span', { class: 'tn-sep', 'aria-hidden': 'true' }),
    homeBeta() ? navA('ueben', '#/app/ueben', document.documentElement.dataset.nv ? 'brain' : 'whistle', document.documentElement.dataset.nv ? L('Lernen & Bibliothek', 'Learn & library') : L('Training', 'Training')) : navA('lernen', '#/app/lernen', 'spark', L('Lernen', 'Learn')),
    navA('mitschrift', '#/app/mitschrift', 'pen', L('Mitschrift', 'Notes')),
    document.documentElement.dataset.nv ? klNav() : navA('faecher', '#/app/faecher', 'brain', L('Fächer', 'Subjects')),
    homeBeta() ? h('a', { class: 'tn tn-lib', href: '#/app/bibliothek', 'data-tn': 'bibliothek' }, h('span', { html: ico('library') }), h('span', { class: 'tn-l tn-l2' }, h('span', {}, L('Bibliothek', 'Library')), h('small', { class: 'tn-cnt', hidden: true }))) : navA('bibliothek', '#/app/bibliothek', 'library', L('Bibliothek', 'Library')),
    // Transkript: Untertitel-Symbol, Wort, YouTube-Logo (in weißer Kachel)
    h('a', { class: 'tn tn-vid tn-flow', href: '#/app/video', 'data-tn': 'video', title: L('YouTube-Video → Lernzettel, Mitschrift, Karteikarten', 'YouTube video → study sheet, notes, flashcards') }, h('span', { class: 'tn-lead', html: ico('captions') }), h('span', { class: 'tn-l' }, L('Transkript', 'Transcribe')), h('span', { class: 'tn-brands', 'aria-hidden': 'true' }, h('img', { src: '/tutor/img/brands/video-play.svg?v=2', alt: '', width: 13, height: 13, class: 'tn-b tn-b-youtube' })), h('span', { class: 'tn-new' }, L('NEU', 'NEW'))),
    h('a', { class: 'tn tn-xl', href: document.documentElement.dataset.nv ? '#/app/tools' : '#/app/excel', 'data-tn': 'excel', title: L('Excel-Helfer: 60 geprüfte Vorlagen & Trainer', 'Excel helper: 60 checked templates & trainer') }, h('span', { html: ico('sheet') }), h('span', { class: 'tn-l' }, document.documentElement.dataset.nv ? L('Excel-Tools', 'Excel tools') : L('Excel-Helfer', 'Excel helper')), h('span', { class: 'tn-xlic', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.2 1.5h8.3l5.3 5.3v13.7a2 2 0 0 1-2 2H6.2a2 2 0 0 1-2-2V3.5a2 2 0 0 1 2-2z" fill="#179a52"/><path d="M14.5 1.5v3.6a1.7 1.7 0 0 0 1.7 1.7h3.6z" fill="#8fd1ac"/><text x="12" y="17.6" text-anchor="middle" font-size="7.4" font-weight="800" fill="#fff" font-family="Arial,Helvetica,sans-serif" letter-spacing="-.2">XLS</text></svg>' }), h('span', { class: 'tn-new tn-xlnew' }, L('NEU', 'NEW'))));
  const title = h('button', { class: 'db-title', type: 'button', onclick: e => openDocSwitch(e.currentTarget) });
  const tabs = h('nav', { class: 'tabs', role: 'tablist' });
  const backEl = h('a', { class: 'db-back', href: '#/app/lernen', hidden: true, title: L('Zurück zu Lernen', 'Back to Learn') }, h('span', { html: ico('left') }), h('span', {}, L('Lernen', 'Learn')));
  const docbar = h('div', { class: 'docbar', hidden: true }, backEl, title, tabs);
  const sideBtn = h('button', { class: 'iconbtn side-tog', type: 'button', 'aria-label': L('Seitenleiste', 'Sidebar'), title: L('Tools ein-/ausblenden (Strg/⌘ + \\)', 'Show/hide tools (Ctrl/⌘ + \\)'), html: ico('sidebar'), onclick: () => { if (isMob()) app.classList.toggle('sideopen'); else setSide(app.classList.contains('side-closed')); } });
  // Vollbild: ganze Lern-App ohne Browser-Leisten (nur wo der Browser es kann, z. B. nicht am iPhone)
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const fsOk = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  const fsBtn = fsOk ? h('button', { class: 'iconbtn fs-tog', type: 'button', 'aria-label': L('Vollbild', 'Full screen'), title: L('Vollbild', 'Full screen'), html: ico('expand'), onclick: () => {
    const de = document.documentElement;
    try { if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); else { const r = (de.requestFullscreen || de.webkitRequestFullscreen).call(de, { navigationUI: 'hide' }); if (r && r.catch) r.catch(() => toast(L('Vollbild ist in diesem Browser gerade nicht möglich.', 'Full screen isn’t available in this browser right now.'))); } } catch (e) {}
  } }) : null;
  if (fsBtn) { const upd = () => { const on = !!fsEl(); fsBtn.innerHTML = ico(on ? 'shrink' : 'expand'); const t = on ? L('Vollbild beenden', 'Exit full screen') : L('Vollbild', 'Full screen'); fsBtn.title = t; fsBtn.setAttribute('aria-label', t); fsBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); document.documentElement.classList.toggle('is-fs', on); }; document.addEventListener('fullscreenchange', upd); document.addEventListener('webkitfullscreenchange', upd); }
  const view = h('main', { class: 'view', id: 'view' });
  const palBtn = h('button', { class: 'pal-btn', type: 'button', 'aria-label': L('Suchen', 'Search'), title: L('Suchen und Befehle (⌘K)', 'Search and commands (⌘K)'), onclick: () => import('./palette.js').then(m => m.openPalette()) }, h('span', { html: ico('search') }), h('span', { class: 'pal-btx' }, L('Suchen', 'Search')), h('kbd', {}, /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? '⌘K' : 'Strg K'));
  // Feedback ist immer einen Klick entfernt (oben rechts, in der Seitenleiste und im Menü)
  const fbTop = h('button', { class: 'fb-top', type: 'button', title: L('Was fehlt, was nervt, deine Idee – wir lesen alles', 'What’s missing, what’s annoying, your idea – we read everything'), 'aria-label': 'Feedback', onclick: () => openFeedback() }, h('span', { html: ico('chat') }));
  const topset = h('div', { class: 'topset' }, fbTop, langSwitch(), h('button', { class: 'iconbtn', 'data-theme-toggle': '', 'aria-label': L('Hell/Dunkel', 'Light/Dark') }));
  // Handy: statt Leiste unten kleine Knöpfe rechts oben – Tools, (Suche = palBtn), Konto
  const accBtn = h('button', { class: 'm-act m-acc', type: 'button', 'aria-label': L('Konto', 'Account'), html: ico('lock'), onclick: () => getAccount() ? openAccount() : openAuth() });
  const mActs = h('div', { class: 'm-acts' }, h('button', { class: 'm-act m-tools', type: 'button', 'aria-label': 'Tools', html: ico('sidebar'), onclick: () => app.classList.toggle('sideopen') }), accBtn);
  // Laptop: oben rechts nur EIN grüner Knopf – klappt ein kleines Menü in der Ecke auf (Suchen, Fortschritt, Max einstellen, Feedback, Sprache, Farbe, Hell/Dunkel)
  const cPanel = h('div', { class: 'tc-panel', role: 'menu', hidden: true });
  const cBtn = h('button', { class: 'tc-btn', type: 'button', 'aria-haspopup': 'true', 'aria-expanded': 'false', 'aria-label': L('Menü', 'Menu'), title: L('Suchen, Fortschritt, Einstellungen', 'Search, progress, settings'), html: ico('menu') });
  // Offenes Menü liegt über der Tafel (die Leiste bekommt solange eine höhere Ebene)
  const cSet = v => { cPanel.hidden = !v; cBtn.setAttribute('aria-expanded', String(v)); cBtn.classList.toggle('on', v); cBtn.closest('.topbar')?.classList.toggle('tc-open', v); };
  const cRow = (ic, label, fn, extra) => h('button', { class: 'tc-row', type: 'button', role: 'menuitem', onclick: () => { cSet(false); fn(); } }, h('span', { class: 'tc-ic', html: ico(ic) }), h('span', {}, label), extra || null);
  cPanel.append(
    cRow('search', L('Suchen', 'Search'), () => import('./palette.js').then(m => m.openPalette()), h('kbd', {}, /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? '⌘K' : 'Strg K')),
    Object.assign(cRow('chart', L('Zahlen', 'Numbers'), () => { location.hash = '#/app/zahlen'; }), { hidden: true, className: 'tc-row tc-zahlen' }),
    cRow('trophy', L('Fortschritt', 'Progress'), () => { location.hash = '#/app/fortschritt'; }),
    cRow('clock', L('Letztes Gespräch', 'Last conversation'), () => { const go = () => { const b = document.querySelector('.rm-old'); if (b && !b.hidden) { if (!b.classList.contains('on')) b.click(); } else toast(L('Noch kein früheres Gespräch.', 'No earlier conversation yet.')); }; if (location.hash !== '#/app/tutor') { location.hash = '#/app/tutor'; setTimeout(go, 900); } else go(); }),
    cRow('tune', L('Max einstellen', 'Configure Max'), () => import('./maxcfg.js').then(m => m.openMaxCfg())),
    cRow('file', L('Skripte', 'Slides'), () => { const go = () => { const b = document.querySelector('.rm-corner .rm-skb, .rm-skb'); if (b) b.click(); }; if (location.hash !== '#/app/tutor') { location.hash = '#/app/tutor'; setTimeout(go, 900); } else go(); }),
    cRow('chat', L('Feedback geben', 'Give feedback'), () => openFeedback()),
    canSwitch() && cRow('spark', document.documentElement.dataset.nv ? L('Altes Design (Testphase)', 'Old design (test phase)') : L('Neues Design testen', 'Try the new design'), () => import('./skin.js').then(m => m.switchDesign())),
    Object.assign(cRow('sidebar', L('Werkzeuge', 'Tools'), () => app.classList.toggle('sideopen')), { className: 'tc-row tc-mob' }),
    Object.assign(cRow('lock', L('Konto', 'Account'), () => getAccount() ? openAccount() : openAuth()), { className: 'tc-row tc-mob' }),
    h('div', { class: 'tc-set' }, h('span', { class: 'tc-setl' }, L('Sprache · Farbe · Modus', 'Language · colour · mode')), h('div', { class: 'tc-setc' }, langSwitch(), h('button', { class: 'iconbtn', type: 'button', 'data-theme-toggle': '', 'aria-label': L('Hell/Dunkel', 'Light/Dark') }))));
  cBtn.addEventListener('click', e => { e.stopPropagation(); cSet(cPanel.hidden); });
  document.addEventListener('click', e => { if (!cPanel.hidden && !e.target.closest('.tcorner')) cSet(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !cPanel.hidden) cSet(false); });
  // Hell/Dunkel direkt neben dem Menü (Testdesign, nur data-nv sichtbar)
  const tcTheme = h('button', { class: 'iconbtn tc-theme', type: 'button', 'data-theme-toggle': '', 'data-no-accent': '', 'aria-label': L('Hell/Dunkel', 'Light/Dark'), title: L('Hell/Dunkel', 'Light/Dark') });
  const tcorner = h('div', { class: 'tcorner' }, tcTheme, cBtn, cPanel);
  // Leiste einklappbar (Laptop): mehr Platz für Tafel & Lernen – oben mittig bleibt ein kleiner Griff zum Wiederholen
  const tbSet = v => { document.documentElement.classList.toggle('tb-hide', v); ls.set('tutor.tbHide', v ? 1 : 0); dispatchEvent(new Event('resize')); };
  const tbBtn = h('button', { class: 'iconbtn tb-fold', type: 'button', title: L('Leiste einklappen – mehr Platz', 'Collapse bar – more space'), 'aria-label': L('Leiste einklappen', 'Collapse bar'), html: '<svg class="ico" viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></svg>', onclick: () => tbSet(true) });
  // Leiste einklappen gibt's nicht mehr – oben bleibt immer alles sichtbar
  document.documentElement.classList.remove('tb-hide'); ls.set('tutor.tbHide', 0);
  // Gäste: oben rechts immer „Kostenlos anmelden“ (html.bm-guest)
  const tbLogin = h('button', { class: 'tb-login', type: 'button', onclick: () => { try { window.BM && window.BM.track('Anmelden oben', ''); } catch (x) {} openAuth({ why: 'Kopfleiste', strong: true }); } }, h('span', { html: ico('user') }), h('span', { class: 'tb-lt' }, L('Kostenlos anmelden', 'Sign up free')), h('span', { class: 'tb-lm' }, L('Anmelden', 'Sign up')));
  const main = h('div', { class: 'main' }, h('div', { class: 'topbar' }, sideBtn, topnav, fsBtn, palBtn, mActs, topset, tbLogin, tcorner), docbar, view);
  const bbar = bottomBar(() => app);
  // Linke Leiste: standardmäßig zu – sie öffnet sich nur, wenn man sie selbst aufmacht (dann bleibt sie offen, bis man sie schließt)
  const app = h('div', { class: 'app' + (ls.get('tutor.sideOpenManual', false) === true ? '' : ' side-closed') }, side, main, bbar);
  function setSide(open) { app.classList.toggle('side-closed', !open); ls.set('tutor.sideOpenManual', !!open); sideBtn.setAttribute('aria-expanded', open ? 'true' : 'false'); }
  document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key === '\\' && location.hash.startsWith('#/app')) { e.preventDefault(); if (isMob()) app.classList.toggle('sideopen'); else setSide(app.classList.contains('side-closed')); } });
  app.addEventListener('click', e => { if (app.classList.contains('sideopen') && !e.target.closest('.side') && !e.target.closest('.side-tog') && !e.target.closest('.bb-side') && !e.target.closest('.m-tools')) app.classList.remove('sideopen'); });
  root.replaceChildren(app);
  face(faceEl, {}); 
  shell = { root, app, side, title, tabs, docbar, topnav, view, quotaEl, backEl };
  onQuota(renderQuota);
  // Gründer-Konto: dieses Gerät zählt nie in den Zahlen mit (Cookie gilt auch auf den Lernseiten, ein Jahr)
  onAccount(a => { if (a) import('./views/zahlen.js').then(m => { if (m.isAdmin(a)) document.cookie = 'mb_intern=1; max-age=31536000; path=/; secure; samesite=lax'; }).catch(() => {}); });
  onAccount(a => { accBtn.classList.toggle('in', !!a); accBtn.setAttribute('aria-label', a ? L('Dein Konto', 'Your account') : L('Anmelden oder Konto erstellen', 'Sign in or create account')); renderQuota(currentQuota()); import('./views/zahlen.js').then(m => { const z = cPanel.querySelector('.tc-zahlen'); if (z) z.hidden = !m.isAdmin(a); }); });
  refreshAccount();
  phoneShell(topnav, app);
  mobileTip();
  onChange(renderList);
  // Bibliothek oben: wie viel man schon erstellt hat (Karteikarten-Stapel, Quiz, Lernzettel, Podcasts, Tafeln) – zählt mit
  const libCount = () => {
    const el = document.querySelector('.topnav .tn-cnt'); if (!el) return;
    let n = 0;
    try { for (const d of S.list) { n += (d.decks || []).filter(x => (x.cards || []).length).length + (d.quizzes || []).length + (d.summary ? 1 : 0) + (d.podcasts || []).length + (d.boards || []).filter(b => b && b.html).length; } n += looseBoards().filter(b => b && b.html).length; } catch (e) {}
    const was = +(el.dataset.n || 0); el.dataset.n = String(n);
    if (el.hidden !== !n) el.hidden = !n; if (el.textContent !== String(n)) { el.textContent = String(n); el.title = L(`${n} erstellt`, `${n} created`); }   // nur bei Änderung schreiben (läuft alle 4 s)
    if (n > was && was) el.animate([{ transform: 'scale(1.35)', color: 'var(--inv)' }, { transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.3,1.6,.5,1)' });
  };
  onChange(() => setTimeout(libCount, 50)); setTimeout(libCount, 300); addEventListener('storage', libCount); setInterval(libCount, 4000);
  applyThemeButtons();
  // Schwebender Max-Assistent (überall in der App)
  import('./assistant.js').then(m => { asstMod = m; m.mountAssistant && m.mountAssistant(); }).catch(e => console.warn(e));
  import('./dock.js').then(m => m.mountDock()).catch(e => console.warn(e));
}

// Klausur-Simulator aus den Werkzeugen: welches Skript?
export async function examTool() {
  const own = S.list.filter(d => !d.sample);
  const docs = own.length ? own : S.list;
  if (docs.length === 1) { location.hash = `#/app/${docs[0].id}/quiz/exam`; return; }
  if (!docs.length) {
    await modal({ eyebrow: L('Klausur-Simulator', 'Exam simulator'), title: L('Erst den Stoff, dann die Klausur', 'Material first, then the exam'), text: L('Lad dein Skript hoch – oder lass mich ein Kurzskript zu deinem Thema schreiben. Daraus baue ich dir eine Probeklausur mit Zeit, Punkten und Notenschlüssel.', 'Upload your slides – or let me write a short script on your topic. I’ll turn it into a mock exam with time, points and a grading key.'),
      body: h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } }, h('label', { class: 'btn primary', for: 'fileApp', onclick: () => document.querySelector('.modal-bg')?.remove() }, h('span', { html: ico('upload') }), L('Skript oder Video hochladen', 'Upload slides or video')), h('button', { class: 'btn', type: 'button', onclick: () => { document.querySelector('.modal-bg')?.remove(); ls.set('tutor.target', 'quiz'); topicPrompt(); } }, L('Thema nennen', 'Name a topic'))), actions: [] });
    return;
  }
  const sorted = docs.slice().sort((a, b) => (b.used || 0) - (a.used || 0));
  await modal({ eyebrow: L('Klausur-Simulator', 'Exam simulator'), title: L('Für welches Skript?', 'Which slides?'), body: h('div', { class: 'ds-list' }, sorted.slice(0, 12).map(d => h('a', { class: 'ds-i', href: `#/app/${d.id}/quiz/exam`, onclick: () => document.querySelector('.modal-bg')?.remove() }, h('span', { html: ico('file') }), h('span', { class: 'nm' }, d.name), h('small', {}, d.pages.length + L(' S.', ' p.'))))), actions: [] });
}
// Skript wechseln: Klick auf den Namen in der Skript-Leiste
function openDocSwitch(anchor) {
  document.querySelector('.sidemenu')?.remove();
  const docs = S.list.slice().sort((a, b) => (b.used || 0) - (a.used || 0));
  const menu = h('div', { class: 'sidemenu ds-menu', role: 'menu' },
    h('div', { class: 'sm-h' }, L('Skript wechseln', 'Switch slides')),
    docs.slice(0, 10).map(d => h('a', { class: 'sm-it' + (S.doc && S.doc.id === d.id ? ' on' : ''), href: `#/app/${d.id}/hub` }, h('span', { html: ico('file') }), h('span', { class: 'nm' }, d.name))),
    h('div', { class: 'sm-sep' }),
    h('a', { class: 'sm-it', href: '#/app/bibliothek' }, h('span', { html: ico('right') }), L('Bibliothek öffnen', 'Open library')),
    h('label', { class: 'sm-it', for: 'fileApp' }, h('span', { html: ico('plus') }), L('Neuer Stoff', 'Add material')));
  document.body.appendChild(menu);
  const r = anchor.getBoundingClientRect();
  menu.style.left = Math.max(8, Math.min(innerWidth - menu.offsetWidth - 8, r.left)) + 'px';
  menu.style.top = (r.bottom + 6) + 'px';
  const close = () => { menu.classList.add('out'); setTimeout(() => menu.remove(), 150); document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', esc); };
  const outside = e => { if (!menu.contains(e.target) && !anchor.contains(e.target)) close(); };
  const esc = e => { if (e.key === 'Escape') close(); };
  setTimeout(() => { document.addEventListener('pointerdown', outside, true); document.addEventListener('keydown', esc); }, 0);
  menu.querySelectorAll('a, label').forEach(a => a.addEventListener('click', () => close()));
}

// Kein Dauer-Zähler „KI heute x / 40“ – das wirkt billig. Knapp: leiser Hinweis am Eingabefeld.
// Aufgebraucht: unten links eine warme Semesterticket-Karte – nur dann.
function renderQuota() {
  if (!shell?.quotaEl) return;
  const q = currentQuota(), acc = getAccount();
  const left = q && q.limit ? Math.max(0, q.limit - (q.used || 0)) : null;
  const show = left === 0 && !(acc && acc.pro);
  const el = shell.quotaEl;
  el.hidden = !show;
  if (!show) { el.replaceChildren(); return; }
  el.className = 'quota qx';
  el.replaceChildren(
    h('div', { class: 'qx-top' }, h('b', { class: 'ic-lt' }, L('Semesterticket', 'Semester ticket')), h('span', { class: 'qx-dot', 'aria-hidden': 'true' })),
    h('div', { class: 'qx-h' }, L('Für heute aufgebraucht', 'Used up for today')),
    h('div', { class: 'qx-s' }, L('Neue Antworten ab 0:00 Uhr. Hochladen und speichern geht immer.', 'New answers from midnight. Uploading and saving always works.')),
    h('button', { class: 'qx-go', type: 'button', onclick: () => (acc ? import('./ic.js').then(m => m.innerCircle({ reason: L('Für heute sind deine Antworten aufgebraucht.', 'You’ve used up today’s answers.') })) : openAuth({ title: L('Mehr mit kostenlosem Konto', 'More with a free account'), registerTitle: L('Mehr mit kostenlosem Konto', 'More with a free account') })) },
      h('span', {}, acc ? L('Ohne Limit weiterlernen', 'Keep learning without limits') : L('Kostenloses Konto holen', 'Get a free account')), h('span', { class: 'qx-ar', html: ico('right') })),
    acc ? null : h('div', { class: 'm-laptop' }, LAPTOP_LINE()));
}

// Woher kam man? „Lernen“ oder „Bibliothek“ – dann gibt’s oben einen Weg zurück
const LERN_TOOLS = ['karten', 'quiz', 'zettel', 'podcast', 'pfad', 'plan', 'exam'];
export function lernLast() {
  try { const h = sessionStorage.getItem('tutor.lernLast'); if (!h || h === '#/app/lernen') return null; const id = h.split('/')[2]; return S.list.some(d => d.id === id) ? h : null; } catch (e) { return null; }
}
const BACK = { tutor: ['#/app/tutor', document.documentElement.dataset.nv ? L('Heute', 'Today') : L('Tutor', 'Tutor')], tools: ['#/app/tools', L('Excel-Tools', 'Excel tools')], klausuren: ['#/app/klausuren', L('Meine Klausuren', 'My exams')], lernen: ['#/app/lernen', L('Lernen', 'Learn')], video: ['#/app/video', L('Transkript', 'Transcribe')], bibliothek: ['#/app/bibliothek', L('Bibliothek', 'Library')], ueben: ['#/app/ueben', L('Lernen', 'Learn')] };
function backTarget() { try { const k = sessionStorage.getItem('tutor.backTo'); return BACK[k] ? { key: k, href: k === 'bibliothek' ? '#/app/bibliothek/' + (ls.get('tutor.bib.tab', 'alles') || 'alles') : BACK[k][0], label: BACK[k][1] } : null; } catch (e) { return null; } }
function backToLearn() { return backTarget()?.key === 'lernen'; }
function renderList() {
  if (!shell) return;
  const hs = location.hash;
  const inDoc = !!(S.doc && hs.includes(S.doc.id));
  const tn = { ueben: hs.startsWith('#/app/ueben') || (backTarget()?.key === 'ueben' && /^#\/app\/(trainer|excel\/trainer|challenge|duell|schach|rechner)/.test(hs)), tutor: hs.startsWith('#/app/tutor'), lernen: hs.startsWith('#/app/lernen') || backToLearn(), faecher: hs.startsWith('#/app/faecher') || hs.startsWith('#/app/stundenplan'), mitschrift: hs.startsWith('#/app/mitschrift'), bibliothek: hs.startsWith('#/app/bibliothek') || (inDoc && !backToLearn() && backTarget()?.key !== 'video'), gemerkt: hs.startsWith('#/app/gemerkt'), fortschritt: hs.startsWith('#/app/fortschritt'), zahlen: hs.startsWith('#/app/zahlen') , video: hs.startsWith('#/app/video') || (inDoc && backTarget()?.key === 'video'), excel: (hs.startsWith('#/app/excel') || hs.startsWith('#/app/tools')) && !/^#\/app\/tools\/(plan|lexikon|simulator)/.test(hs)};
  if (window.BM_LP && tn.tutor) { tn.tutor = false; tn.ueben = true; tn.lernen = true; }   // Lern-/Anzeigenseiten gehören zu „Lernen“, nicht zu „Heute“ (Ben 12.12.)
  if (document.documentElement.dataset.nv) { tn.faecher = tn.faecher || hs.startsWith('#/app/klausuren') || hs.startsWith('#/app/tools/plan'); tn.ueben = (tn.ueben || !!tn.bibliothek || hs.startsWith('#/app/bibliothek') || /^#\/app\/(trainer|challenge|duell|schach|mitschrift|rechner|tools\/lexikon|tools\/simulator)/.test(hs)) && !tn.faecher; }   // Test: vier Bereiche
  document.documentElement.dataset.area = ['tutor', 'faecher', 'ueben', 'excel'].find(k => tn[k]) || '';   // Bereichsfarbe für Punkt-Überschriften
  $$('[data-tn]', shell.topnav).forEach(a => { const on = !!tn[a.dataset.tn]; a.classList.toggle('on', on); a.setAttribute('aria-current', on ? 'page' : 'false'); });
  requestAnimationFrame(navIntoView);
  $$('[data-nav="trainer"]', shell.side).forEach(a => a.classList.toggle('on', hs.startsWith('#/app/trainer') && !hs.startsWith('#/app/trainer/buchung')));
  $$('[data-nav="foto"]', shell.side).forEach(a => a.classList.toggle('on', hs.startsWith('#/app/trainer/buchung')));
  $$('[data-nav="challenge"]', shell.side).forEach(a => a.classList.toggle('on', hs.includes('/challenge')));
  $$('[data-nav="duell"]', shell.side).forEach(a => a.classList.toggle('on', hs.startsWith('#/app/duell')));
  $$('[data-nav="schach"]', shell.side).forEach(a => a.classList.toggle('on', hs.startsWith('#/app/schach')));
  $$('[data-nav="rechner"]', shell.side).forEach(a => a.classList.toggle('on', hs.startsWith('#/app/rechner')));
  $$('[data-nav="exam"]', shell.side).forEach(a => a.classList.toggle('on', /\/(exam|probeklausur)\b/.test(hs)));   // Quiz-Reiter ist nicht der Klausur-Simulator
  $$('[data-lockb]', shell.side).forEach(x => { x.hidden = !!getAccount(); });
}
// Skript-Leiste (Name + Reiter) nur im Skript
function docbar(on) { shell.docbar.hidden = !on; shell.app.classList.toggle('in-doc', !!on); }

function renderTabs(docId, tab) {
  shell.tabs.replaceChildren(...TABS.map(([k, label, ic]) =>
    h('a', { class: 'tab' + (k === tab ? ' on' : ''), href: `#/app/${docId}/${k}`, role: 'tab', 'aria-selected': k === tab ? 'true' : 'false' }, h('span', { html: ico(ic), style: { display: 'contents' } }), h('span', {}, label))));
  // aktiven Reiter nur dann ins Bild holen, wenn er nicht schon ganz sichtbar ist
  requestAnimationFrame(() => {
    const t = shell.tabs, on = t.querySelector('.on');
    if (!on || t.scrollWidth <= t.clientWidth + 2) { t.scrollLeft = 0; return; }
    const l = on.offsetLeft - t.offsetLeft, r = l + on.offsetWidth;
    if (l < t.scrollLeft || r > t.scrollLeft + t.clientWidth) t.scrollLeft = Math.max(0, l - (t.clientWidth - on.offsetWidth) / 2);
  });
  shell.tabs.classList.remove('hidden');
}

// Gäste sehen eine aufgeräumte Oberfläche (keine Timer/Serie/Fortschritt/Einstellungen/Skripte/Session, oben rechts nichts)
try { onAccount(a => document.documentElement.classList.toggle('bm-guest', !a)); document.documentElement.classList.toggle('bm-guest', !getAccount()); } catch (e) {}
export async function mountApp(parts) {
  if (!shell) { buildShell(); await refreshList(); import('./mslink.js').then(m => { m.linkMitschriften(); import('./me.js').then(M => { let t = 0; M.onMe(() => { clearTimeout(t); t = setTimeout(m.linkMitschriften, 300); }); }); }).catch(() => {}); }
  shell.app.classList.remove('sideopen');
  let [a, b, c] = parts;
  // Erst nutzen, Konto später (Ben, 11.12.2026): diese Bereiche sind ohne Konto offen – angemeldet wird erst beim Erstellen/Speichern (Server meldet need_account → Anmeldefenster)
  const OFFEN_GAST = new Set(['ueben', 'mitschrift', 'video', 'excel', 'tools', 'rechner', 'trainer', 'challenge', 'duell', 'schach']);
  // Alte Adressen (Mein Bereich mit Unterseiten) auf die neuen Bereiche umleiten
  const OLD = { faecher: 'faecher', stats: 'fortschritt', favs: 'bibliothek/gemerkt', plan: 'stundenplan' };
  // Gemerkt wohnt jetzt in der Bibliothek
  if (a === 'gemerkt') { location.replace('#/app/bibliothek/gemerkt'); return; }
  if (a === 'me' && b && OLD[b]) { location.replace('#/app/' + OLD[b]); return; }
  // Eigener Stoff ohne Konto (hochgeladenes Skript, Upload-Seite) ist frei: gesperrt wird erst das fertig Gebaute (ui.js gastSperre)
  // Excel-Tools-Übersicht ist ohne Konto frei – erst Vorlagen (#/app/excel) und Trainer brauchen ein Konto
  // Ohne Konto gibt's nur den Tutor-Raum (Themen-Tafel + Max) und „Meine Klausuren“ zum Ansehen (Beispiel-Klausuren, Anlegen braucht ein Konto). Jeder andere Bereich: erst kostenloses Konto, danach geht's genau dorthin
  if (!getAccount() && !document.documentElement.dataset.nv && a && a !== 'tutor' && a !== 'klausuren' && a !== 'neu' && a !== 'eigenes' && !S.list.some(d => d.id === a) && !(a === 'me' && !b) && !(a === 'tools' && !b) && !(a === 'duell' && b) && !OFFEN_GAST.has(a) && !(a === 'rechner' && window.BM_RS) && !document.documentElement.classList.contains('bm-gotour')) {   // öffentliche Rechner-Seiten (bwlmax.de/rechner/…): Rechner ohne Konto
    // Sneak Peek: Bereich kurz zeigen (nicht klickbar), dann unscharf + Anmeldefenster passend zum Bereich – man bleibt hier
    const A = authFor(a, b);
    const NM = { tutor: L('zum Tutor', 'to the tutor'), bibliothek: L('zur Bibliothek', 'to the library'), faecher: L('zu den Fächern', 'to subjects'), ueben: L('zu Lernen', 'to Learn'), tools: L('zu den Excel-Tools', 'to Excel tools'), excel: L('zum Excel-Helfer', 'to the Excel helper'), rechner: L('zu den Rechnern', 'to the calculators'), mitschrift: L('zur Mitschrift', 'to notes'), video: L('zum Transkript', 'to transcripts') };
    let th = ''; try { th = sessionStorage.getItem('tutor.lastTopic') || (landingTopic() || {}).name || ''; } catch (e) {}
    const pk = (prevHash.match(/^#\/app\/([^/?]+)/) || [])[1];
    const back = (!pk || pk === 'tutor') && th && th !== 'BWL' ? { label: L(`Zurück zu ${th}`, `Back to ${th}`), href: '#/app/tutor' } : pk === 'tutor' && th && th !== 'BWL' ? { label: L(`Zurück zu ${th}`, `Back to ${th}`), href: prevHash } : pk && NM[pk] ? { label: L('Zurück ', 'Back ') + NM[pk], href: prevHash } : { label: L('Zurück zum Tutor', 'Back to the tutor'), href: '#/app/tutor' };
    let lpb = null; try { lpb = JSON.parse(sessionStorage.getItem('tutor.lpBack') || 'null'); } catch (e) {}
    const back2 = lpb && /^\/lernen\/[a-z0-9-]+$/.test(lpb.href) ? { label: L(`Zurück zu ${lpb.name}`, `Back to ${lpb.name}`), href: lpb.href } : back;
    import('./roomlock.js').then(m => m.lockArea({ t: A.t, s: A.s, back: back2 })).catch(() => {});
  }
  // Aus „Lernen“ gekommen? Dann gibt’s oben „← Lernen“ – bis man woanders hin wechselt
  let bkTools = false; try { bkTools = sessionStorage.getItem('tutor.backTo') === 'tools'; } catch (e) {}
  if (!a || ['tutor', 'ueben', 'faecher', 'klausuren', 'mitschrift', 'skripte', 'bibliothek', 'gemerkt', 'fortschritt', 'me', 'stundenplan', 'lernen', 'zahlen', 'video', 'excel', 'tools'].includes(a) && !(bkTools && (a === 'excel'))) { try { sessionStorage.removeItem('tutor.backTo'); } catch (e) {} }
  const back = backTarget(), fromLearn = !!back;
  // Wo man in „Lernen“ zuletzt war (Übersicht oder ein Werkzeug wie Karteikarten) – „Lernen“ oben bringt einen genau dorthin zurück
  try { if (a === 'lernen') sessionStorage.setItem('tutor.lernLast', '#/app/lernen'); else if (a && LERN_TOOLS.includes(b) && S.list.some(d => d.id === a)) sessionStorage.setItem('tutor.lernLast', `#/app/${a}/${b}`); } catch (e) {}
  shell.backEl.hidden = !back;
  if (back) { shell.backEl.href = back.href; shell.backEl.title = L('Zurück zu ', 'Back to ') + back.label; shell.backEl.lastChild.textContent = back.label; }
  const backLink = () => h('a', { class: 'view-back', href: back ? back.href : '#/app/lernen' }, h('span', { html: ico('left') }), L('Zurück zu ', 'Back to ') + (back ? back.label : L('Lernen', 'Learn')));
  // Seiten ohne eigenen Reiter oben (z. B. Fortschritt, Stundenplan): immer ein „Zurück“ dorthin, wo man herkam
  const NAVA = ['lernen', 'ueben', 'mitschrift', 'faecher', 'klausuren', 'bibliothek', 'video', 'excel', 'tools', 'zahlen', 'tutor', 'neu'];
  const genBack = () => h('button', { class: 'view-back', type: 'button', onclick: () => { const p = prevHash; location.hash = p && p !== location.hash ? p : '#/app/tutor'; } }, h('span', { html: ico('left') }), L('Zurück', 'Back'));
  const page = (key, ttl, fn) => { docbar(false); shell.title.textContent = ttl; document.title = window.BM_LP && window.BM_LP.title && a === 'tutor' ? window.BM_LP.title : a === 'rechner' && window.BM_RS && window.BM_RS.title ? window.BM_RS.title : ttl + ' · BWL Max'; renderList(); return show(key, fromLearn && !(a === 'rechner' && b) ? async root => { const c2 = await fn(root); if (backTarget() && root.isConnected && !root.querySelector('.view-back')) root.prepend(backLink()); return c2; } : !NAVA.includes(a) && b ? async root => { const c2 = await fn(root); if (root.isConnected && !root.querySelector('.view-back, [class*="-back"], a[href="#/app/' + a + '"]')) root.prepend(genBack()); return c2; } : fn); };   // nur ein Zurück je Ebene: Startseiten aus der Seitenleiste brauchen keins, Unterseiten mit eigenem „Alle …“ auch nicht
  if (a === 'trainer') return page('trainer:' + (b || ''), L('BWL-Trainer', 'Business trainer'), async root => {
    const { renderTrainer } = await import('./trainer.js');
    const wrap = h('div', { class: 'view-in' }); root.appendChild(wrap);
    renderTrainer(wrap, { kind: b, onAsk: text => askTutorAbout(text) });
  });
  if (a === 'rechner') return page('rechner:' + (b || ''), L('Rechner', 'Calculators'), async root => { const { render } = await import('./views/rechner.js'); return render(root, { arg: b || '', onAsk: t => viaMax(m => m.ask(t)).then(ok => { if (!ok) askTutorAbout(t, { confirm: false }); }) }); });
  if (a === 'challenge') return page('challenge', L('Wochen-Challenge', 'Weekly challenge'), async root => { const { renderChallenge } = await import('./challenge.js'); renderChallenge(root, { onLogin: () => openAuth({ title: L('Anmelden für die Challenge', 'Sign in for the challenge'), registerTitle: L('Kostenloses Konto für die Challenge', 'Free account for the challenge') }) }); });
  if (a === 'schach') return page('schach:' + (b || ''), L('BWL-Schach', 'Business chess'), async root => { const { renderSchach } = await import('./schach.js'); return renderSchach(root, { code: b || '' }); });
  if (a === 'duell') return page('duell:' + (b || ''), L('BWL-Duell', 'Business duel'), async root => { const { renderDuell } = await import('./duell.js'); return renderDuell(root, { code: b || '' }); });
  // Zahlen ist Bens internes Dashboard – alle anderen landen im Tutor
  if (a === 'zahlen') { const z = await import('./views/zahlen.js'); if (!z.isAdmin(getAccount())) { location.replace('#/app/tutor'); return; } }
  if (a === 'zahlen') return page('zahlen', L('Zahlen', 'Numbers'), async root => { const { render } = await import('./views/zahlen.js'); return render(root); });
  if (a === 'mitschrift') return page('mitschrift:' + (b || ''), L('Mitschrift', 'Notes'), async root => { const { render } = await import('./views/mitschrift.js'); return render(root, { id: b || '' }); });
  if (a === 'ueben') return page('ueben:' + (b || ''), document.documentElement.dataset.nv ? L('Lernen', 'Learn') : L('Training', 'Training'), async root => { const { render } = await import('./views/ueben.js'); return render(root, { sub: b || '' }); });
  if (a === 'lernen' && homeBeta()) { location.replace('#/app/tutor'); return; }   // Lernen steckt jetzt im Tutor
  if (a === 'lernen') return page('lernen', L('Lernen', 'Learn'), async root => { const { render } = await import('./views/lernen.js'); return render(root); });
  if (a === 'skripte') { location.replace('#/app/bibliothek/unterlagen'); return; }
  if (a === 'video') return page('video', L('Transkript', 'Transcribe'), async root => { const { render } = await import('./views/video.js'); return render(root); });
  if (a === 'tools') return page('tools:' + (b || ''), L('Excel-Tools', 'Excel tools'), async root => { const { render } = await import('./views/tools.js'); return render(root, { sub: b || '' }); });
  if (a === 'excel') return page('excel:' + (b || ''), L('Excel-Vorlagen & Trainer', 'Excel templates & trainer'), async root => { const { render } = await import('./views/excel.js'); return render(root, { arg: b || '' }); });
  if (a === 'eigenes') return page('eigenes', L('Dein Skript', 'Your slides'), async root => { const G = await import('./gastflow.js'); return G.renderEigenes(root); });
  if (a === 'klausuren') return page(b === 'probe' ? 'klausuren-probe' : 'klausuren', b === 'probe' ? L('Probeklausuren', 'Practice exams') : L('Meine Klausuren', 'My exams'), async root => { const { render } = await import('./views/klausuren.js'); return render(root, { tab: b === 'probe' ? 'probe' : '' }); });
  if (a === 'bibliothek') return page('bibliothek', L('Bibliothek', 'Library'), async root => { const { render } = await import('./views/bibliothek.js'); return render(root, { tab: b || '' }); });
  // Tutor-Raum: die Startseite. Wer von woanders kommt, dem fliegt Max von unten rechts entgegen.
  if (!a || (a === 'me' && !b)) { location.replace('#/app/tutor'); return; }
  if (a === 'tutor') {
    let arrive = null;
    if (current.key && current.key !== 'room' && asstMod && asstMod.isAssistantEnabled() && !document.querySelector('.ngreet, .asst.covered, .asst.off, .asst.nobub')) {
      try { const ap = asstMod.mountAssistant(); const r = ap && ap.bubFaceRect(); if (r && r.width && r.top < innerHeight && r.left < innerWidth) arrive = r; } catch (e) {}
    }
    if (current.key !== 'room') shell.app.classList.add('side-closed');   // im Raum ist links Platz für die Fächer
    // Handy ohne Konto: der große Tutor-Raum ist der Konto-Moment (Themenseiten und Max unten rechts bleiben frei)
    // Ben 12.12.2026: Gäste landen ohne Sperre und ohne Intro direkt auf „Heute“ (wie mit Konto) – gesperrt ist nur, was KI braucht (Server: need_account → Anmeldung)
    if (!document.documentElement.dataset.nv) { if (!ls.get('tutor.pendingAsk', null) && !/(^|\s)(m-boardpage|m-eboot)(\s|$)/.test(document.documentElement.className)) import('./roomlock.js').then(m => m.lockRoom()).catch(() => {});
    import('./gotour.js').then(m => { if (m.goMode()) m.goSplash(); }).catch(() => {}); }
    return page('room', 'Tutor', async root => { const { render } = await import('./views/room.js'); return render(root, { arrive }); });
  }
  // Mein Bereich (nur Heute) und die festen Bereiche oben
  const SUBS = { me: ['', L('Mein Bereich', 'My space')], faecher: ['faecher', L('Fächer & Noten', 'Subjects & grades')], fortschritt: ['stats', L('Fortschritt', 'Progress')], stundenplan: ['plan', L('Stundenplan', 'Timetable')] };
  if (a === 'faecher' && b) return page('fach:' + b, L('Fach', 'Subject'), async root => { const { render } = await import('./views/fach.js'); return render(root, { id: b }); });
  if (SUBS[a]) { const [sub, ttl] = SUBS[a]; return page('me:' + sub, ttl, async root => { const { render } = await import('./views/me.js'); return render(root, { sub, onLogin: () => openLogin({ title: L('Anmelden für deinen Bereich', 'Sign in for your space') }) }); }); }
  // Neuer Stoff: läuft gerade Upload/Kurzskript, zeigt das die Seite schon; direkt geöffnet (Neuladen, Link) → Upload-Seite
  // Kein Upload mehr aktiv (z. B. per Zurück-Taste oder nach Abbruch hierher): nicht auf der leeren Upload-Seite landen, sondern zurück in den Tutor
  if (a === 'neu') { docbar(false); if (current.key === 'ingest' || current.key === 'topic') return; location.replace('#/app/tutor'); return; }
  // „Max“ im Skript = Tutor-Raum mit genau diesem Skript
  if (b === 'tutor' && S.list.some(d => d.id === a)) { ls.set('tutor.room.focus', [a]); ls.set('tutor.room.focusAt', Date.now()); location.replace('#/app/tutor'); return; }
  if (!S.doc || S.doc.id !== a) {
    const d = await openDoc(a);
    if (!d) { toast(L('Dieses Skript gibt es auf diesem Gerät nicht mehr.', 'These slides are no longer on this device.')); go(''); return; }
  }
  const tab = VIEWS[b] ? b : 'hub';
  docbar(!homeBeta() || tab === 'hub');   // Beta: in Karteikarten, Quiz & Co. keine verwirrende Reiterleiste
  shell.title.replaceChildren(h('span', { html: ico('file') }), h('b', {}, S.doc.name), h('span', { class: 'db-ch', html: ico('down') }));
  document.title = `${S.doc.name} · BWL Max`;
  renderTabs(a, tab);
  if (tab === 'hub' && homeBeta()) shell.tabs.classList.add('hidden');   // Übersicht hat die Werkzeuge selbst – keine doppelte Reiterleiste
  renderList();
  return show(`${a}:${tab}:${c || ''}`, async root => {
    const mod = await VIEWS[tab]();
    // Beta: oben ein deutlicher Weg zurück in die Bibliothek (statt Reiterleiste)
    const out = await mod.render(root, { doc: S.doc, arg: c ? decodeURIComponent(c) : null, go: (t, x) => go(`${S.doc.id}/${t}${x ? '/' + encodeURIComponent(x) : ''}`), ask: askTutorAbout });
    return out;
  });
}

// Aktuelle Seite verlassen. Kommt man aus dem Tutor-Raum, fliegt Max' Kopf danach nach unten rechts.
function leaveView(key) {
  let headRect = null, ap = null;
  if (current.key === 'room' && key !== 'room') {
    const fe = document.querySelector('.room .rm-face');
    if (fe && fe.style.visibility !== 'hidden') { const r = fe.getBoundingClientRect(); if (r.width) headRect = r; }
    try { if (asstMod && asstMod.isAssistantEnabled()) { ap = asstMod.mountAssistant(); if (ap && headRect) ap.holdBub(true); } } catch (e) {}
    // Seitenleiste bleibt so, wie sie im Tutor war (zu) – kein automatisches Aufklappen beim Bereichswechsel
  }
  try { current.cleanup && current.cleanup(); } catch (e) {}
  current = { key, cleanup: null };
  return () => { if (headRect && ap) requestAnimationFrame(() => requestAnimationFrame(async () => { const flew = await fly(headRect, () => ap.bubFaceRect(), { dur: 900 }); ap.holdBub(false, flew); })); };
}
async function show(key, fn) {
  if (current.key === key && !current.force) return;
  const after = leaveView(key);
  const root = shell.view;
  root.replaceChildren();
  root.scrollTop = 0;
  // Neuer Bereich: alles erscheint gleichzeitig (keine Staffelung Überschrift → Rest)
  root.classList.add('v-sync'); clearTimeout(show.vt); show.vt = setTimeout(() => root.classList.remove('v-sync'), 1600);
  after();
  try { const c = await fn(root); if (current.key === key) current.cleanup = typeof c === 'function' ? c : null; backPill(root); }
  catch (e) { console.error(e); root.replaceChildren(h('div', { class: 'empty' }, h('h2', {}, L('Da ist was schiefgelaufen.', 'Something went wrong.')), h('p', {}, String(e.message || e)), h('button', { class: 'btn', onclick: () => location.reload() }, L('Neu laden', 'Reload')))); }
}
export function forceRerender() { current.force = true; }

// ---------- Zurück – überall gleich groß und deutlich, immer dahin, wo man herkam ----------
// Bereichsseiten (Tutor, Lernen, Klausur-Tools, Bibliothek, Fächer) merken sich als Herkunft.
// Alle anderen Seiten (Werkzeuge, Skripte, Mitschrift, YouTube, Rechner, Trainer …) zeigen oben „Zurück zu …“.
const AREA_OF = hs => {
  const m = String(hs).match(/^#\/app\/([^/?]+)(?:\/([^/?]+))?/); if (!m) return null;
  const [, a, b] = m;
  if (a === 'tutor') return { l: document.documentElement.dataset.nv ? L('Heute', 'Today') : L('Tutor', 'Tutor'), c: '#1a5fc4' };
  if (a === 'ueben' && b === 'pfad') return null;
  if (a === 'ueben') return { l: L('Lernen', 'Learn'), c: '#5b3fc4', own: !!b };
  if (a === 'tools') return b === 'plan' ? { l: L('Meine Klausuren', 'My exams'), c: '#d9601c', own: true } : b === 'lexikon' || b === 'simulator' ? { l: L('Lernen', 'Learn'), c: '#5b3fc4', own: true } : { l: L('Excel-Tools', 'Excel tools'), c: '#1a8a4a', own: !!b };
  if (a === 'bibliothek') return { l: L('Bibliothek', 'Library'), c: document.documentElement.dataset.nv ? '#5b3fc4' : '#d9601c' };
  if (a === 'klausuren') return { l: L('Meine Klausuren', 'My exams'), c: '#d9601c' };
  if (a === 'faecher' || a === 'stundenplan') return { l: a === 'stundenplan' ? L('Stundenplan', 'Timetable') : document.documentElement.dataset.nv ? L('Meine Klausuren', 'My exams') : L('Fächer', 'Subjects'), c: '#d9601c' };
  return null;
};
const MADE = { karten: L('Karteikarten', 'Flashcards'), quiz: 'Quiz', zettel: L('Lernzettel', 'Study sheet'), podcasts: 'Podcast', podcast: 'Podcast', plan: L('Klausurplan', 'Exam plan'), pfad: L('Lernpfad', 'Study path'), mitschrift: L('Mitschrift', 'Notes'), video: L('Transkript', 'Transcript') };
const MADE_MS = 5 * 60e3;
let madeEl = null;
// Gerade Erstelltes: 5 Minuten oben rechts (Öffnen klappt immer), danach – solange nicht geöffnet – ein pulsierender Punkt an der Bibliothek
function justMadeChip() {
  if (!document.documentElement.dataset.nv) return;
  const j = ls.get('tutor.justMade', null), hs = location.hash.split('?')[0];
  const base = j && (j.base || j.href);
  const here = j && base && (hs === base || hs === j.href || hs.startsWith(base + '/'));
  // Erst wenn man einmal woanders war und wieder hinkommt, gilt es als angesehen (beim Erstellen ist man ja noch dort)
  if (j && !here && !j.left && !j.seen) { j.left = true; ls.set('tutor.justMade', j); }
  if (j && here && j.left && !j.seen) { j.seen = true; ls.set('tutor.justMade', j); }
  const age = j ? Date.now() - (j.at || 0) : 1e12;
  const on = j && !j.seen && !j.hidden && age < MADE_MS && j.href && !here;
  document.documentElement.classList.toggle('bm-newlib', !!(j && !j.seen && age < 3 * 864e5 && (age >= MADE_MS || j.hidden)));
  if (!on) { if (madeEl) { madeEl.remove(); madeEl = null; } return; }
  const go = e => {
    e.preventDefault();
    const x = ls.get('tutor.justMade', null); if (x) { x.seen = true; ls.set('tutor.justMade', x); }
    if (location.hash === j.href) forceRerender(), dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = j.href;
    if (madeEl) { madeEl.remove(); madeEl = null; }
    document.documentElement.classList.remove('bm-newlib');
  };
  const el = h('div', { class: 'made-chip', role: 'status' },
    h('a', { class: 'made-go', href: j.href, onclick: go }, h('span', { class: 'made-ok', html: ico('check') }), h('span', { class: 'made-t' }, h('small', {}, L('Gerade erstellt', 'Just created')), h('b', {}, (MADE[j.kind] || L('Dein Material', 'Your material')) + (j.name ? ' · ' + j.name : ''))), h('span', { class: 'made-open' }, L('Öffnen', 'Open'), h('span', { html: ico('right') }))),
    h('button', { class: 'made-hide', type: 'button', onclick: () => { const x = ls.get('tutor.justMade', null); if (x) { x.hidden = true; ls.set('tutor.justMade', x); } justMadeChip(); } }, L('Ausblenden', 'Hide')));
  if (madeEl) madeEl.replaceWith(el); else document.body.appendChild(el);
  madeEl = el;
}
addEventListener('hashchange', () => setTimeout(justMadeChip, 60));
addEventListener('bm:justmade', () => setTimeout(justMadeChip, 60));
setInterval(justMadeChip, 15e3);
setTimeout(justMadeChip, 800);
// Name einer Seite für „zurück zu …“ (Bereich, Werkzeug + Skript, oder Seitentitel)
const TABNAME = { hub: L('Übersicht', 'Overview'), plan: L('Klausurplan', 'Exam plan'), tutor: 'Max', pfad: L('Lernpfad', 'Study path'), quiz: 'Quiz', karten: L('Karteikarten', 'Flashcards'), podcast: 'Podcast', zettel: L('Lernzettel', 'Study sheet') };
function pageName(hs) {
  const ar = AREA_OF(hs); if (ar && !ar.own) return { l: ar.l, c: ar.c };
  const m = hs.match(/^#\/app\/([^/?]+)(?:\/([^/?]+))?/);
  if (m && S.list && S.list.some(d => d.id === m[1])) { const d = S.list.find(x => x.id === m[1]); return { l: (TABNAME[m[2]] || L('Skript', 'Slides')) + ' · ' + (d.name || ''), c: ar ? ar.c : '#5b3fc4' }; }
  return { l: (shell.title && shell.title.textContent) || L('vorherige Seite', 'previous page'), c: ar ? ar.c : '#5b3fc4' };
}
function backPill(root) {
  if (!document.documentElement.dataset.nv || !root || !root.isConnected) return;
  const hs = location.hash.split('?')[0], ar = AREA_OF(hs);
  // Verlauf: woher kam man gerade (beliebige Seite) – für den zweiten, leisen Zurück-Weg
  let hist = []; try { hist = JSON.parse(sessionStorage.getItem('tutor.navHist') || '[]'); } catch (e) {}
  const lastH = hist.length ? hist[hist.length - 1] : null;
  const prev = lastH && lastH.h !== hs ? lastH : (hist.length > 1 && lastH.h === hs ? hist[hist.length - 2] : null);
  if (!lastH || lastH.h !== hs) { const nm = pageName(hs); hist.push({ h: hs, l: nm.l, c: nm.c }); try { sessionStorage.setItem('tutor.navHist', JSON.stringify(hist.slice(-8))); } catch (e) {} }
  let from = null; try { from = JSON.parse(sessionStorage.getItem('tutor.navFrom') || 'null'); } catch (e) {}
  if (ar) { if (!ar.own) try { sessionStorage.setItem('tutor.navFrom', JSON.stringify({ h: hs, l: ar.l, c: ar.c })); } catch (e) {} return; }
  if (/^#\/app\/(neu)?$/.test(hs)) return;
  if (root.querySelector('.kt-back')) return;   // Seite hat schon ihren großen Zurück-Knopf
  const inDoc = !!(S.doc && hs.includes(S.doc.id));
  // Seiten mit festem Zuhause: immer zurück in ihren Bereich (der Umweg steht darunter)
  let fixed = false;
  { const a0 = hs.split('/')[2];
    const LERN = { h: '#/app/ueben', l: L('Lernen', 'Learn'), c: '#5b3fc4' }, KT = { h: '#/app/tools', l: L('Excel-Tools', 'Excel tools'), c: '#1a8a4a' };
    const P = { mitschrift: LERN, video: LERN, trainer: LERN, rechner: KT, excel: KT }[a0];
    if (P) { from = P; fixed = true; } }
  if (!from || from.h === hs) from = inDoc ? { h: '#/app/bibliothek', l: L('Bibliothek', 'Library'), c: '#d9601c' } : { h: '#/app/tutor', l: document.documentElement.dataset.nv ? L('Heute', 'Today') : L('Tutor', 'Tutor'), c: '#1a5fc4' };
  root.querySelectorAll(':scope > .ub-libback, :scope .view-back').forEach(e => e.remove());
  // genau EIN Zurück-Block: alte Knöpfe und alte Wächter weg, bevor ein neuer kommt
  if (pillObs) { pillObs.disconnect(); pillObs = null; }
  document.querySelectorAll('.bk-pill, .bk-wrap').forEach(e => e.remove());
  const pill = h('a', { class: 'bk-pill', href: from.h, style: { '--bk': from.c } }, h('span', { html: ico('left') }), L('Zurück zu ', 'Back to ') + from.l, inDoc ? h('small', {}, S.doc.name) : null);
  // Kam man über einen Umweg (andere Seite als der Bereich)? Dann leise darunter: zurück genau dorthin
  const sec = x => String(x).split('?')[0].split('/')[2];
  const via = !fixed && prev && !(!inDoc && sec(prev.h) === sec(hs)) && prev.h !== from.h && prev.h !== hs && !prev.h.startsWith(hs + '/') && !(prev.h.split('/').slice(0, 4).join('/') === hs.split('/').slice(0, 4).join('/') && inDoc) ? prev : null;
  const blk = h('div', { class: 'bk-wrap' }, pill, via ? h('a', { class: 'bk-via', href: via.h, style: { '--bk': via.c } }, h('span', { html: ico('left') }), L('oder zurück zu ', 'or back to '), h('b', {}, via.l)) : null);
  const keep = () => { if (location.hash.split('?')[0] !== hs) { if (pillObs) { pillObs.disconnect(); pillObs = null; } return; } if (root.isConnected && !blk.isConnected && !root.querySelector('.bk-wrap')) root.prepend(blk); };
  keep(); pillObs = new MutationObserver(keep); pillObs.observe(root, { childList: true });
}
let pillObs = null;

// Aus Quiz/Trainer heraus: Frage an den Tutor schicken
export async function askTutorAbout(text, { confirm = true } = {}) {
  const short0 = text.split('\n')[0].replace(/^(Ich habe diese .*?falsch (beantwortet|gelöst)) \(.*?\): /, '$1: ').replace(/^(I got this .*? wrong) \(.*?\): /, '$1: ');
  const short = short0.length > 160 ? short0.slice(0, 157) + '…' : short0;
  if (confirm) {
    const ok = await modal({ title: L('Soll Max dir das erklären?', 'Want Max to explain this?'), text: short, actions: [{ label: L('Nein', 'No'), value: false }, { label: L('Ja, erklär’s mir · 1 Einheit', 'Yes, explain it · 1 credit'), value: true, primary: true }] });
    if (!ok) return;
  }
  // Erklärung kommt beim schwebenden Max unten rechts – man bleibt auf der Seite (Quiz, Lektion, Trainer …).
  // In den Tutor-Raum geht's nur über „Im Tutor weitermachen“ in Max' Antwort.
  if (await viaMax(a => a.ask(text, short !== text ? { show: short } : {}))) return;
  if (!S.doc && !S.list.length) { ls.set('tutor.pendingAsk', text); location.hash = '#/app/tutor'; return; }   // Max ausgeblendet und kein Skript: Tutor-Raum ohne Skript
  if (!S.doc) { const id = S.list[0]?.id; if (!id) { toast(L('Lade zuerst ein Skript hoch.', 'Upload your slides first.')); return; } openDoc(id); }
  ls.set('tutor.pendingAsk', text);
  forceRerender();
  go(`${S.doc ? S.doc.id : S.list[0].id}/tutor`);
}

function emptyState(root) {
  const f = h('div', { class: 'face' });
  const lab = h('label', { class: 'btn primary lg', for: 'fileApp' }, h('span', { html: ico('upload') }), L('Stoff hochladen', 'Upload material'));
  root.appendChild(h('div', { class: 'view-in' }, h('div', { class: 'empty' }, f,
    h('h2', {}, L('Was lernen wir heute?', 'What are we learning today?')),
    h('p', {}, L('Zieh deinen Unistoff hier rein – Skript, Übungsblatt, Altklausur oder Vorlesungsvideo, als PDF, PowerPoint, Word, Video oder Audio. Videos schreib ich dir ab.', 'Drop your course material here – slides, problem sets, past exams or lecture videos, as PDF, PowerPoint, Word, video or audio. I transcribe videos for you.')),
    h('div', { style: { display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' } }, lab,
      h('button', { class: 'btn lg', onclick: () => startSample() }, L('Beispiel ansehen', 'See an example')),
      h('a', { class: 'btn lg ghost', href: '#/app/trainer' }, 'Trainer')),
    topicForm({ cls: 'askbar inapp' }),
    MMA.voiceOn() ? h('button', { class: 'talklink', type: 'button', onclick: () => talkToMax() }, h('span', { html: ico('mic') }), L('oder quatsch einfach mit mir', 'or just chat with me')) : null)));
  face(f);
  dropAnywhere(root);
}

function dropAnywhere(el) {
  el.addEventListener('dragover', e => { e.preventDefault(); });
  el.addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer?.files; if (f && f.length) startUpload([...f]); });
}

// ---------- Upload: alles läuft über die Einordnung (intake.js) ----------
// Ben 12.12.2026: ohne Konto ist alles gesperrt, was KI braucht (eigene Skripte, Themen, Fragen an Max) – Spiele, Trainer, fertige Inhalte bleiben frei.
// Nach der Anmeldung geht es genau mit dem weiter, was man wollte.
let kiWartet = null;
export function kiSperre(weiter) {
  if (getAccount() || !document.documentElement.dataset.nv) return false;
  kiWartet = weiter || null;
  try { window.BM && window.BM.track('KI-Sperre Gast', location.hash); } catch (e) {}
  openAuth({ registerTitle: L('Kostenlos anmelden – dann legt Max los', 'Sign up free – then Max gets going'), sub: L('Alles, was Max für dich baut oder beantwortet, braucht ein kostenloses Konto. Spiele, Trainer und Probeklausuren gehen ohne.', 'Everything Max builds or answers needs a free account. Games, trainers and practice exams work without.') });
  return true;
}
onAccount(a => { if (a && kiWartet) { const f = kiWartet; kiWartet = null; setTimeout(f, 400); } });
export async function startUpload(files) {
  files = files instanceof File ? [files] : [...(files || [])];
  if (!files.length) return;
  if (kiSperre(() => startUpload(files))) return;
  // Ohne Konto: erst hochladen und bauen lassen – die Anmeldung kommt, wenn etwas fertig ist (ui.js gastSperre / lockedPreview).
  // Was ohne Konto gebaut wurde, liegt lokal und wandert beim Anmelden ins Konto (werke.js).
  if (!getAccount()) { try { window.BM && window.BM.track('Upload ohne Konto', String(files.length)); } catch (x) {} }
  if (location.hash !== '#/app/neu') location.hash = '#/app/neu';
  if (!shell) { buildShell(); await refreshList(); }
  shell.tabs.replaceChildren(); docbar(false);
  const after = leaveView('ingest'); after();
  const target = ls.get('tutor.target', null); ls.set('tutor.target', null);
  try {
    const { intake } = await import('./intake.js');
    await intake(files, { view: shell.view, setTitle: t => { shell.title.textContent = t; }, target });
  } catch (e) {
    console.error(e);
    const f = h('div', { class: 'face' });
    shell.view.replaceChildren(h('div', { class: 'view-in' }, h('div', { class: 'ingest' }, f, h('h2', { style: { margin: 0 } }, L('Da hakt was.', 'Something’s off.')), h('div', { class: 'sub' }, e.message || L('Die Datei konnte nicht gelesen werden.', 'The file couldn’t be read.')),
      h('div', { style: { marginTop: '18px', display: 'flex', gap: '8px', justifyContent: 'center' } }, h('label', { class: 'btn primary', for: 'fileApp', onclick: () => { if (target) ls.set('tutor.target', target); } }, L('Andere Datei', 'Different file')), h('button', { class: 'btn', onclick: () => startSample() }, L('Beispiel nehmen', 'Use the example'))))));
    face(f).set('sad');
  }
}

export async function startSample() {
  try { window.BM && window.BM.track('Beispiel geöffnet'); } catch (e) {}
  if (!shell) { buildShell(); await refreshList(); }
  const ex = S.list.find(d => d.sample);
  if (ex) { const t = ls.get('tutor.target', null); location.hash = t ? afterCreate(ex) : `#/app/${ex.id}/hub`; return; }
  const d = await createDoc({ name: SAMPLE.name, pages: SAMPLE.pages, chars: SAMPLE.pages.join('').length, sample: true });
  forceRerender();
  location.hash = afterCreate(d);
}

// ---------- Einstellungen ----------
async function settings() {
  const imp = h('input', { type: 'file', accept: '.bwlmax,.json', class: 'sr' });
  const body = h('div', { style: { display: 'grid', gap: '10px' } },
    h('button', { class: 'btn', onclick: async () => { const b = await exportAll(); const a = h('a', { href: URL.createObjectURL(b), download: `${L('BWL-Max-Sicherung', 'BWL-Max-Backup')}-${new Date().toISOString().slice(0, 10)}.bwlmax` }); document.body.appendChild(a); a.click(); a.remove(); toast(L('Sicherung gespeichert – liegt in deinen Downloads.', 'Backup saved – it’s in your downloads.')); } }, h('span', { html: ico('download') }), L('Lernstand als Datei sichern', 'Back up your progress as a file')),
    h('label', { class: 'btn' }, imp, h('span', { html: ico('upload') }), L('Gesicherten Lernstand wiederherstellen', 'Restore a backup')),
    h('button', { class: 'btn', onclick: async () => {
      const ok = await modal({ title: L('Wirklich alles löschen?', 'Really delete everything?'), text: L('Alle Skripte, Quizzes, Karten und Chats werden von diesem Gerät gelöscht. Das lässt sich nicht rückgängig machen.', 'All slides, quizzes, flashcards and chats will be deleted from this device. This can’t be undone.'), actions: [{ label: L('Abbrechen', 'Cancel'), value: false }, { label: L('Alles löschen', 'Delete everything'), value: true, primary: true }] });
      if (ok) { await wipe(); location.hash = '#/'; location.reload(); }
    } }, h('span', { html: ico('trash') }), L('Alles auf diesem Gerät löschen', 'Delete everything on this device')));
  imp.addEventListener('change', async () => {
    try { const n = await importAll(imp.files[0]); await refreshList(); toast(L(`${n} Skript(e) wiederhergestellt.`, `${n} set(s) of slides restored.`)); } catch (e) { toast(L('Das ist keine gültige BWL-Max-Sicherung.', 'That’s not a valid BWL Max backup.')); }
  });
  await modal({ title: L('Daten & Sicherung', 'Data & backup'), text: L('Bist du angemeldet, liegt alles – hochgeladene Skripte und was du erstellst – automatisch in deinem Konto und ist auf jedem Gerät da. Mit „Sichern“ bekommst du zusätzlich eine .bwlmax-Datei mit allem in deine Downloads.', 'When you’re signed in, everything – uploaded slides and what you create – is saved to your account automatically and is on every device. “Back up” also puts a .bwlmax file with everything in your downloads.'), body, actions: [{ label: L('Fertig', 'Done'), value: true, primary: true }] });
}

// ---------- Thema ohne Skript: Max schreibt ein Kurzskript ----------
const TOPIC_EXAMPLES = L(['Kapitalwertmethode', 'Latente Steuern', 'Preiselastizität', 'Break-even-Analyse', 'Abschreibungen nach HGB', 'Cournot-Oligopol', 'Leverage-Effekt', 'IFRS 16 Leasing', 'Deckungsbeitrag', 'Opportunitätskosten'], ['Net present value', 'Deferred taxes', 'Price elasticity', 'Break-even analysis', 'Depreciation', 'Cournot oligopoly', 'Leverage effect', 'IFRS 16 leases', 'Contribution margin', 'Opportunity cost']);
export function topicForm({ cls = 'askbar', target = null } = {}) {
  const inp = h('input', { class: 'tin', maxlength: 160, 'aria-label': L('Was soll ich dir erklären?', 'What should I explain?'), placeholder: L('Sag mir, was ich dir erklären soll …', 'Tell me what to explain …'), enterkeyhint: 'go' });
  const fEl = h('span', { class: 'af' });
  const BTN = L({ plan: 'Plan bauen', quiz: 'Quiz bauen', karten: 'Karten machen', podcast: 'Folge aufnehmen', zettel: 'Lernzettel schreiben', pfad: 'Lernpfad bauen' }, { plan: 'Build plan', quiz: 'Build quiz', karten: 'Make flashcards', podcast: 'Record episode', zettel: 'Write study sheet', pfad: 'Build study path' });
  const btn = h('button', { class: 'btn primary', type: 'submit' }, BTN[target] || L('Erklär’s mir', 'Explain it'));
  const form = h('form', { class: cls }, fEl, inp, btn);
  face(fEl, {});
  const hint = h('div', { class: 'askhint', role: 'alert' });
  form.addEventListener('submit', e => {
    e.preventDefault(); const t = inp.value.trim();
    if (t.length < 2) {
      form.classList.remove('bad'); void form.offsetWidth; form.classList.add('bad');
      hint.textContent = L('Schreib erst ein Thema rein – z. B. „Kapitalwert“. Ohne Thema kann ich nichts erklären.', 'Type a topic first – e.g. “Net present value”. Without a topic there’s nothing to explain.');
      if (!hint.isConnected) form.insertAdjacentElement('afterend', hint);
      inp.focus(); return;
    }
    hint.remove(); form.classList.remove('bad');
    form.dispatchEvent(new CustomEvent('topicok'));
    if (!target) { inp.value = ''; inp.blur(); inp.dispatchEvent(new Event('input')); viaMax(a => a.ask(t)).then(ok => { if (!ok) { ls.set('tutor.target', null); startTopic(t); } }); return; }
    ls.set('tutor.target', target); startTopic(t);
  });
  inp.addEventListener('input', () => { if (inp.value.trim().length >= 2) { hint.remove(); form.classList.remove('bad'); } });
  // Beispiele im Platzhalter durchtippen
  let k = Math.floor(Math.random() * TOPIC_EXAMPLES.length), stop = false;
  inp.addEventListener('focus', () => { stop = true; inp.placeholder = L('z. B. ', 'e.g. ') + TOPIC_EXAMPLES[k % TOPIC_EXAMPLES.length]; });
  (async () => {
    await new Promise(r => setTimeout(r, 2600));
    while (form.isConnected && !stop) {
      const pre = L('Erklär mir … ', 'Explain … '), t = pre + TOPIC_EXAMPLES[k++ % TOPIC_EXAMPLES.length];
      for (let i = pre.length; i <= t.length && !stop; i++) { inp.placeholder = t.slice(0, i); await new Promise(r => setTimeout(r, 45)); }
      await new Promise(r => setTimeout(r, 2200));
      if (!stop) inp.placeholder = L('Sag mir, was ich dir erklären soll …', 'Tell me what to explain …');
      await new Promise(r => setTimeout(r, 2600));
    }
  })();
  return form;
}

export async function topicPrompt() {
  const form = topicForm({ cls: 'askbar inmodal' });
  const p = modal({ title: L('Was soll ich dir erklären?', 'What should I explain?'), text: L('Kein Skript nötig: Ich schreib dir ein Kurzskript zum Thema – mit Beispiel, Formeln und typischen Klausurfehlern. Danach gehen Quiz, Karten, Lernpfad und Podcast wie gewohnt. 2 Einheiten.', 'No slides needed: I’ll write you a short script on the topic – with an example, formulas and typical exam mistakes. After that, quiz, flashcards, study path and podcast work as usual. 2 credits.'), body: form, actions: [] });
  form.addEventListener('topicok', () => document.querySelector('.modal-bg')?.remove());
  setTimeout(() => form.querySelector('input')?.focus(), 80);
  return p;
}

export async function startTopic(topic) {
  if (kiSperre(() => startTopic(topic))) return;
  if (!shell) { buildShell(); await refreshList(); }
  if (location.hash !== '#/app/neu') location.hash = '#/app/neu';
  shell.title.textContent = L('Ich schreibe …', 'Writing …');
  shell.tabs.replaceChildren(); docbar(false);
  const after = leaveView('topic'); after();
  const f = h('div', { class: 'face' }), sub = h('div', { class: 'sub' }), bar = h('i');
  shell.view.replaceChildren(h('div', { class: 'view-in' }, h('div', { class: 'ingest' }, f,
    h('h2', { style: { margin: 0, letterSpacing: '-.03em' } }, L(`Ich schreib dir ein Kurzskript zu „${topic}“`, `I’m writing you a short script on “${topic}”`)),
    h('div', { class: 'bar' }, bar), sub)));
  const fc = face(f); fc.set('think');
  const tb = thought(f, 'topic', [L('Ich schreibe das Kurzskript …', 'Writing the short script …'), L('Beispiel wird durchgerechnet …', 'Working through the example …'), L('Ich prüfe die Zahlen …', 'Checking the numbers …')]);
  const t0 = Date.now();
  const iv = setInterval(() => {
    if (!sub.isConnected) { tb.stop(); return clearInterval(iv); }
    const s = (Date.now() - t0) / 1000;
    bar.style.width = Math.min(92, 100 * (1 - Math.exp(-s / 22))) + '%';
    sub.textContent = s > 4 ? `${Math.round(s)} s` : '';
  }, 250);
  try {
    const r = await ask('topic', { opts: { topic, spice: getSpice() } });
    const pages = (r.data?.pages || []).map(String).filter(x => x.trim().length > 20);
    if (pages.length < 2) throw Object.assign(new Error(L('Ich hab mich verhaspelt. Versuch es nochmal.', 'I got tongue-tied. Try again.')), { code: 'format' });
    clearInterval(iv); tb.stop(); bar.style.width = '100%'; fc.set('happy');
    const name = String(r.data.title || topic).slice(0, 80);
    const d = await createDoc({ name, pages, chars: pages.join('').length, generated: true, topic });
    const tgt = ls.get('tutor.target', null); ls.set('tutor.target', null);
    // Einordnen wie beim Upload: Fach, Ziel, Datum, womit starten – alles optional
    const { placeTopic, route } = await import('./intake.js');
    const ans = await placeTopic(d, r.data, tgt).catch(() => null);
    forceRerender();
    if (!ans || ans.start === 'tutor') { ls.set('tutor.pendingAsk', L(`Erklär mir „${topic}“ von Grund auf – mit Beispiel an der Tafel.`, `Explain “${topic}” to me from scratch – with an example on the whiteboard.`)); location.hash = `#/app/${d.id}/tutor`; }
    else location.hash = route(d, ans);
  } catch (e) {
    clearInterval(iv); tb.stop(); tb.el.remove(); fc.set('sad');
    if (e.code === 'limit') { await apiError(e); go(''); return; }
    sub.textContent = e.message || L('Das hat nicht geklappt.', 'That didn’t work.');
    // Thema unklar: Max fragt nach – mit seinem besten Vorschlag
    if (e.code === 'unklar') {
      fc.set('think');
      sub.after(h('div', { style: { marginTop: '18px', display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' } },
        e.suggest ? h('button', { class: 'btn primary', onclick: () => startTopic(e.suggest) }, L(`Ja, „${e.suggest}“`, `Yes, “${e.suggest}”`)) : null,
        h('button', { class: e.suggest ? 'btn' : 'btn primary', onclick: () => topicPrompt() }, L('Anders formulieren', 'Rephrase'))));
      return;
    }
    sub.after(h('div', { style: { marginTop: '18px', display: 'flex', gap: '8px', justifyContent: 'center' } },
      h('button', { class: 'btn primary', onclick: () => startTopic(topic) }, L('Nochmal versuchen', 'Try again')), h('button', { class: 'btn', onclick: () => topicPrompt() }, L('Anderes Thema', 'Different topic'))));
  }
}

// Am Handy genau einmal (pro Browser) ein kleiner Tipp oben links: am Laptop/iPad ist die Tafel neben dem Chat
function mobileTip() {
  if (!isPhone() || ls.get('tutor.mobileTip2', 0) || window.BM_LP || adsLanding()) return;   // Lern-/Anzeigenseiten: kein Tipp über der Tafel
  const t0 = Date.now();
  const tryShow = () => {
    if (ls.get('tutor.mobileTip2', 0) || !isPhone()) return;
    if (document.hidden || overlayBusy()) { if (Date.now() - t0 < 60000) setTimeout(tryShow, 1500); return; }
    ls.set('tutor.mobileTip2', 1);
    const f = h('span', { class: 'mt2f' });
    let gone = false;
    const close = () => { if (gone) return; gone = true; document.documentElement.classList.remove('m-tip'); tip.classList.add('out'); setTimeout(() => tip.remove(), 300); };
    const tip = h('div', { class: 'mtip2', role: 'status' }, f,
      h('p', {}, h('b', {}, L('Tipp: ', 'Tip: ')), L('Am Laptop oder iPad ist BWL Max noch stärker – große Tafel direkt neben dem Chat.', 'On a laptop or iPad BWL Max is even better – a big whiteboard right next to the chat.')),
      h('button', { class: 'mt2x', type: 'button', 'aria-label': L('Schließen', 'Close'), html: ico('x'), onclick: close }));
    document.body.appendChild(tip);
    document.documentElement.classList.add('m-tip');
    face(f, { follow: false });
    setTimeout(close, 6000);
    // Cookie-Banner oder Dialog kommt dazu → Tipp geht sofort, nie zwei Overlays auf einmal
    const iv = setInterval(() => { if (gone) return clearInterval(iv); if (document.documentElement.classList.contains('bmc-open') || document.querySelector('.modal-bg')) { close(); clearInterval(iv); } }, 300);
  };
  setTimeout(tryShow, 3000);
}

// Handy: „Klick mich“ höchstens einmal kurz, Max-Knopf weicht beim Runterscrollen und Tippen aus,
// obere Leiste mit Verlauf am Rand, Seitenleiste über allem, Dialoge schließen beim Zurück
function phoneShell(topnav, app) {
  const root = document.documentElement;
  // „Klick mich – …“: einmal pro Browser, ~4 s, weg beim ersten Scrollen/Tippen
  let pillT = 0;
  const pillOff = () => { clearTimeout(pillT); root.classList.remove('m-pill'); };
  const watchPill = asst => {
    const check = () => {
      if (!isPhone() || root.classList.contains('m-pill') || ls.get('tutor.m.pill', 0)) return;
      if (!asst.classList.contains('tip-on') || overlayBusy()) return;
      ls.set('tutor.m.pill', 1); root.classList.add('m-pill');
      pillT = setTimeout(pillOff, 4000);
    };
    new MutationObserver(check).observe(asst, { attributes: true, attributeFilter: ['class'] });
    check();
  };
  const findAsst = (n = 0) => { const a = document.querySelector('.asst'); if (a) watchPill(a); else if (n < 60) setTimeout(() => findAsst(n + 1), 500); };
  findAsst();
  document.addEventListener('pointerdown', e => { if (!root.classList.contains('m-pill')) return; if (e.target.closest && e.target.closest('.asst-bub')) setTimeout(pillOff, 500); else pillOff(); }, true);
  // Max-Knopf: beim Runterscrollen weg, beim Hochscrollen wieder da; weg, solange ein Eingabefeld aktiv ist
  document.addEventListener('scroll', e => {
    const el = e.target === document ? document.scrollingElement : e.target;
    if (!el || el.nodeType !== 1 || el.closest?.('.asst, .side, .topnav, .tabs')) return;
    if (root.classList.contains('m-pill')) pillOff();
    // (früher: Klasse m-bubhide auf <html> je Scrollrichtung – ohne CSS dazu, erzwang aber jedes Mal ein Neuberechnen der ganzen Seite)
  }, { capture: true, passive: true });
  const field = el => el && el.matches && el.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]), textarea, select, [contenteditable="true"]') && !el.closest('.asst');
  document.addEventListener('focusin', e => { if (field(e.target)) root.classList.add('m-bubfocus'); });
  document.addEventListener('focusout', () => setTimeout(() => { if (!field(document.activeElement)) root.classList.remove('m-bubfocus'); }, 60));
  // Obere Leiste: Verlauf rechts/links, solange es dort weitergeht
  const edge = () => { const max = topnav.scrollWidth - topnav.clientWidth; topnav.classList.toggle('m-fl', topnav.scrollLeft > 4); topnav.classList.toggle('m-fr', max > 4 && topnav.scrollLeft < max - 4); };
  topnav.addEventListener('scroll', edge, { passive: true }); addEventListener('resize', edge); setTimeout(edge, 300);
  shell.navEdge = edge;
  // Seitenleiste offen → Eingabeleiste von Max weg (sonst liegt sie über Sprache, Konto und Rechtlichem)
  new MutationObserver(() => root.classList.toggle('m-side', app.classList.contains('sideopen'))).observe(app, { attributes: true, attributeFilter: ['class'] });
  // Dialoge merken sich die Adresse, unter der sie aufgingen; ändert sie sich (Zurück am Handy), gehen sie zu
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1 && n.classList.contains('modal-bg') && !n.dataset.hash) n.dataset.hash = location.hash; }))).observe(document.body, { childList: true });
  addEventListener('hashchange', () => {
    document.querySelectorAll('body > .modal-bg').forEach(bg => {
      if (!bg.dataset.hash || bg.dataset.hash === location.hash) return;
      const x = bg.querySelector('.modal > .mx, .modal > .lx, .modal .mx, .modal .lx, [aria-label="Schließen"], [aria-label="Close"]');
      if (x) x.click();
      setTimeout(() => { if (bg.isConnected && !bg.classList.contains('out')) bg.remove(); }, 400);
    });
  });
}
function navIntoView() {
  const t = shell?.topnav, on = t && t.querySelector('.tn.on');
  if (!on || !on.offsetWidth || t.scrollWidth <= t.clientWidth + 2) { shell?.navEdge?.(); return; }
  const l = on.getBoundingClientRect().left - t.getBoundingClientRect().left + t.scrollLeft;
  const want = Math.max(0, l - (t.clientWidth - on.offsetWidth) / 2);
  if (Math.abs(want - t.scrollLeft) > 4) t.scrollTo({ left: want, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  setTimeout(() => shell?.navEdge?.(), 400);
}

// Nach Upload/Thema: direkt zur gewählten Funktion (vom „Ausprobieren“ auf der Startseite)
const AUTO_TABS = { quiz: 'quiz', karten: 'karten', podcast: 'podcast', zettel: 'zettel', pfad: 'pfad', plan: 'plan' };
function afterCreate(d) {
  const t = ls.get('tutor.target', null); ls.set('tutor.target', null);
  if (t === 'tutor') { ls.set('tutor.pendingAsk', L('Erklär mir das wichtigste Thema aus dem Skript an der Tafel – mit Beispiel.', 'Explain the most important topic from the slides on the whiteboard – with an example.')); return `#/app/${d.id}/tutor`; }
  if (t === 'plan') return `#/app/${d.id}/plan`;
  if (AUTO_TABS[t]) return `#/app/${d.id}/${AUTO_TABS[t]}/auto`;
  return `#/app/${d.id}/hub/neu`;
}

// „Ausprobieren“: Skript hochladen oder Thema nennen, danach direkt in die Funktion
export const TRY = L({
  tutor: ['Erklärt an der Tafel', 'Lade dein Skript oder Vorlesungsvideo hoch oder nenn mir ein Thema – ich erklär’s dir direkt an der Tafel.'],
  plan: ['Klausurplan', 'Lade dein Skript oder Vorlesungsvideo hoch oder nenn mir ein Thema – ich bau dir einen Plan bis zur Klausur, Tag für Tag.'],
  quiz: ['Quiz in 6 Formaten', 'Lade dein Skript oder Vorlesungsvideo hoch oder nenn mir ein Thema – ich bau dir sofort ein Quiz daraus.'],
  karten: ['Karteikarten', 'Lade dein Skript oder Vorlesungsvideo hoch oder nenn mir ein Thema – ich mach dir direkt 16 Karteikarten.'],
  pfad: ['Lernpfad', 'Lade dein Skript oder Vorlesungsvideo hoch oder nenn mir ein Thema – ich teil’s dir in Kapitel mit Lektionen auf.'],
  podcast: ['Podcast', 'Lade dein Skript oder Vorlesungsvideo hoch oder nenn mir ein Thema – Lena und ich nehmen direkt eine Folge auf.'],
  zettel: ['Lernzettel & Mindmap', 'Lade dein Skript oder Vorlesungsvideo hoch oder nenn mir ein Thema – ich schreib dir Lernzettel und Mindmap.'],
}, {
  tutor: ['Explained on the whiteboard', 'Upload your slides or lecture video, or give me a topic – I’ll explain it to you right on the whiteboard.'],
  plan: ['Exam plan', 'Upload your slides or lecture video, or give me a topic – I’ll build you a day-by-day plan up to your exam.'],
  quiz: ['Quizzes in 6 formats', 'Upload your slides or lecture video, or give me a topic – I’ll build you a quiz from it straight away.'],
  karten: ['Flashcards', 'Upload your slides or lecture video, or give me a topic – I’ll make you 16 flashcards right away.'],
  pfad: ['Study path', 'Upload your slides or lecture video, or give me a topic – I’ll split it into chapters with lessons.'],
  podcast: ['Podcast', 'Upload your slides or lecture video, or give me a topic – Lena and I will record an episode right away.'],
  zettel: ['Study sheet & mind map', 'Upload your slides or lecture video, or give me a topic – I’ll write you a study sheet and a mind map.'],
});
export async function tryFeature(key) {
  if (key === 'voice') return talkToMax();
  if (key === 'trainer') { location.hash = '#/app/trainer'; return; }
  if (key === 'mitschrift') { location.hash = '#/app/mitschrift'; return; }
  if (key === 'challenge') { location.hash = '#/app/challenge'; return; }
  if (key === 'video') { location.hash = '#/app/video'; return; }
  const [title, text] = TRY[key] || TRY.tutor;
  // Ohne Konto: einmal etwas bauen lassen geht – danach erst kostenlos anmelden (das Erste liegt dann schon im Konto)
  if (!getAccount() && ls.get('bm.gastGebaut', 0)) {
    try { window.BM && window.BM.track('Anmeldepflicht', 'zweites Werkzeug'); } catch (x) {}
    const ok = await openAuth({ registerTitle: L('Dein erstes Ergebnis wartet schon', 'Your first result is waiting'), registerSub: L('Kostenlos anmelden – dann ist es frei und du baust so viel du willst. Alles bleibt in deinem Konto.', 'Sign up for free – it unlocks and you can build as much as you like. Everything stays in your account.'), why: 'Gast-Limit' });
    if (!ok && !getAccount()) return;
  }
  // Einstellungen gleich hier zeigen und merken – nach Upload oder Thema baut Max direkt damit (kein zweites Fenster)
  const DEF = { karten: { count: 16, art: 'mix' }, quiz: { count: 8, diff: 'mittel', types: ['mc', 'tf', 'match', 'order', 'cloze', 'num'] }, zettel: { len: 'kurz', art: 'mix' }, podcast: { len: 'kurz', lang: 'de', tone: 2, voice: ls.get('tutor.podVoice', 'max') } }[key];
  const st = DEF ? Object.assign({}, DEF, ls.get('tutor.pers.' + key, null) || {}, { focus: -1 }) : null;
  const merk = () => { if (!st) return; const k = Object.assign({}, st); delete k.focus; ls.set('tutor.pers.' + key, k); if (key === 'podcast') ls.set('tutor.podVoice', st.voice); import('./create.js').then(m => m.setCreate(key, '*', Object.assign({}, st))).catch(() => {}); };
  merk();
  const seg = (lab, k, opts) => { const w = h('div', { class: 'tf-seg' }); const paint = () => w.querySelectorAll('button').forEach(b => b.classList.toggle('on', String(st[k]) === b.dataset.v));
    opts.forEach(([v, t]) => w.append(h('button', { type: 'button', 'data-v': String(v), onclick: () => { st[k] = v; paint(); merk(); } }, t))); paint();
    return h('div', { class: 'tf-row' }, h('span', { class: 'tf-rl' }, lab), w); };
  const SET = {
    karten: () => [seg(L('Anzahl', 'Number'), 'count', [[10, '10'], [16, '16'], [24, '24']]), seg(L('Schwerpunkt', 'Focus'), 'art', [['mix', L('Gemischt', 'Mixed')], ['begriffe', L('Begriffe', 'Terms')], ['formeln', L('Formeln', 'Formulas')], ['klausur', L('Klausurfragen', 'Exam questions')]])],
    quiz: () => [seg(L('Fragen', 'Questions'), 'count', [[5, '5'], [8, '8'], [12, '12']]), seg(L('Niveau', 'Level'), 'diff', [['leicht', L('Leicht', 'Easy')], ['mittel', L('Mittel', 'Medium')], ['schwer', L('Schwer', 'Hard')], ['klausur', L('Klausur', 'Exam')]])],
    zettel: () => [seg(L('Länge', 'Length'), 'len', [['kurz', L('1 Seite', '1 page')], ['lang', L('Ausführlich', 'Detailed')]]), seg(L('Fokus', 'Focus'), 'art', [['mix', L('Ausgewogen', 'Balanced')], ['begriffe', L('Begriffe', 'Terms')], ['formeln', L('Rechenwege', 'Workings')], ['klausur', L('Klausur', 'Exam')]])],
    podcast: () => [seg(L('Länge', 'Length'), 'len', [['kurz', '~5 Min.'], ['lang', '~10 Min.']]), seg(L('Ton', 'Tone'), 'tone', [[1, L('Sachlich', 'Factual')], [2, L('Locker', 'Relaxed')], [3, L('Max dreht auf', 'Max goes wild')]]), seg(L('Stimme', 'Voice'), 'voice', [['max', L('Beim Aperol', 'Over Aperol')], ['feiern', L('Nach dem Feiern', 'After the party')]])],
  };
  const WAS = L({ tutor: ['Erklärung Schritt für Schritt an der Tafel', 'Rechenbeispiele mit Lösungsweg', 'Nachfragen jederzeit – wie Nachhilfe'], plan: ['Jeden Tag genau, was dran ist', 'Fortschritt und Ziel-Check bis zur Klausur', 'Lektionen, Quiz und Karten im richtigen Takt'], pfad: ['Kapitel aus deinem Stoff', 'Kurze Lektionen an der Tafel', 'Kontrollfragen und Klausuraufgabe je Kapitel'] },
    { tutor: ['Step-by-step explanation on the whiteboard', 'Worked examples', 'Ask anything – like tutoring'], plan: ['Exactly what to do each day', 'Progress and goal check to the exam', 'Lessons, quizzes and cards at the right pace'], pfad: ['Chapters from your material', 'Short whiteboard lessons', 'Check questions and an exam task per chapter'] })[key];
  const FARBE = { tutor: ['#5aa2f7', '#1a5fc4', 'board'], karten: ['#3fc1c9', '#0e7f8e', 'cards'], quiz: ['#9b7cf0', '#5b3fc4', 'quiz'], zettel: ['#f7c948', '#d18e06', 'brain'], podcast: ['#f47ba0', '#c8336f', 'headphones'], pfad: ['#7a8cf7', '#3f4fd6', 'path'], plan: ['#f5a35c', '#d9692a', 'calendar'] }[key] || ['#5aa2f7', '#1a5fc4', 'spark'];
  const BEISPIEL = L(['Deckungsbeitrag', 'Bilanz', 'Kapitalwert', 'Break-even-Point', 'SWOT-Analyse', 'Abschreibung'], ['Contribution margin', 'Balance sheet', 'Net present value', 'Break-even point', 'SWOT analysis', 'Depreciation']);
  const fin = h('input', { type: 'file', class: 'sr', accept: ACCEPT, multiple: true });
  const close = () => document.querySelector('.modal-bg.trybg')?.remove();
  fin.addEventListener('change', () => { if (fin.files.length) { merk(); ls.set('tutor.target', key); close(); startUpload([...fin.files]); } });
  const form = topicForm({ cls: 'askbar inmodal', target: key });
  form.addEventListener('topicok', () => { merk(); close(); });
  const probe = t => { const i = form.querySelector('.tin'); if (!i) return; i.value = t; form.requestSubmit(); };
  const body = h('div', { class: 'trybody tf', style: { '--a1': FARBE[0], '--a2': FARBE[1] } },
    h('div', { class: 'tf-kopf', style: { '--i': '0' } }, h('span', { class: 'tf-ic', html: ico(FARBE[2]) }), h('div', {}, h('h3', {}, title), h('p', {}, (t => t.charAt(0).toUpperCase() + t.slice(1))(text.replace(/direkt 16 Karteikarten/, 'direkt Karteikarten').replace(/^Lade dein Skript oder Vorlesungsvideo hoch oder nenn mir ein Thema – /, '').replace(/^Upload your slides or lecture video, or give me a topic – /, ''))))),
    h('div', { class: 'tf-sec', style: { '--i': '1' } }, h('span', { class: 'tf-h' }, L('1 · Dein Stoff', '1 · Your material')),
      h('label', { class: 'tf-up' }, fin, h('span', { class: 'tf-upi', html: ico('upload') }), h('span', { class: 'tf-upt' }, h('b', {}, L('Skript oder Video hochladen', 'Upload slides or video')), h('small', {}, L('PDF, Folien, Foto, Word oder Video – hier reinziehen oder klicken', 'PDF, slides, photo, Word or video – drop here or click')))),
      h('div', { class: 'or' }, h('span', {}, L('oder Thema nennen', 'or name a topic'))), form,
      h('div', { class: 'tf-ex' }, h('small', {}, L('Oder direkt ausprobieren:', 'Or try it right away:')), BEISPIEL.map((t, i) => h('button', { type: 'button', class: 'tf-chip', style: { '--j': String(i) }, onclick: () => probe(t) }, t)))),
    SET[key] ? h('div', { class: 'tf-sec', style: { '--i': '2' } }, h('span', { class: 'tf-h' }, L('2 · So baut Max es dir', '2 · How Max builds it')), ...SET[key]()) : null,
    WAS ? h('div', { class: 'tf-sec', style: { '--i': '2' } }, h('span', { class: 'tf-h' }, L('Das bekommst du', 'What you get')), h('ul', { class: 'tf-was' }, WAS.map(w => h('li', {}, h('span', { html: ico('check') }), w)))) : null,
    !getAccount() ? h('small', { class: 'tf-gast', style: { '--i': '3' } }, L('Kostenlos ausprobieren · ein Konto brauchst du erst, wenn’s fertig ist', 'Try it free · you only need an account once it’s ready')) : null);
  // Datei direkt ins Fenster ziehen
  const up = body.querySelector('.tf-up');
  up.addEventListener('dragover', e => { e.preventDefault(); up.classList.add('drag'); });
  up.addEventListener('dragleave', () => up.classList.remove('drag'));
  up.addEventListener('drop', e => { e.preventDefault(); up.classList.remove('drag'); const fs = [...(e.dataTransfer.files || [])]; if (fs.length) { merk(); ls.set('tutor.target', key); close(); startUpload(fs); } });
  const p = modal({ body, actions: [], cls: 'tf-modal' });
  document.querySelector('.modal-bg:last-of-type')?.classList.add('trybg');
  return p;
}

// „Max antwortet auf …“ – Sprache der Inhalte
export function outLangSwitch() {
  const cur = getOutLang();
  const btns = [['de', 'Deutsch'], ['en', 'English']].map(([k, l]) => {
    const b = h('button', { type: 'button', class: k === cur ? 'on' : '' }, l);
    b.addEventListener('click', () => { setOutLang(k); btns.forEach(x => x.classList.toggle('on', x === b)); toast(k === 'en' ? 'I’ll answer in English now.' : 'Ich antworte jetzt auf Deutsch.'); });
    return b;
  });
  return h('div', { class: 'olang', title: L('Sprache meiner Antworten, Quiz, Karten und Podcast', 'Language of my answers, quizzes, flashcards and podcast') }, h('span', {}, L('Ich antworte auf', 'I answer in')), h('div', { class: 'seg' }, btns));
}

// Sprache der Oberfläche: DE | EN
// Neues Design: Suchen, Max einstellen, Hell/Dunkel und Sprache sitzen in der Seitenleiste statt oben rechts
// Anmeldefenster passend zum Bereich – auf Anzeigen-/Lernseiten mit dem Thema, nach dem gesucht wurde
function authFor(a, b) {
  let T = null; try { T = landingTopic(); } catch (e) {}
  if (!T && window.BM_LP) T = { name: window.BM_LP.title ? String(window.BM_LP.title).split(/[:|–]/)[0].trim() : '' };
  const th = T && T.name && T.name !== 'BWL' ? T.name : '';
  const z = th ? L(` zu ${th}`, ` on ${th}`) : '';
  const M = {
    bibliothek: [L('Deine Bibliothek – kostenlos', 'Your library – free'), L(`Alles, was Max dir${z} erstellt, landet sauber sortiert hier. Mit Google in zwei Klicks.`, `Everything Max creates for you${z} lands here, neatly sorted. Two clicks with Google.`)],
    faecher: [L('Deine Fächer – kostenlos', 'Your subjects – free'), L('Klausurtermine, Prüfungsreife, Notenziel – alles im Blick. Mit Google in zwei Klicks.', 'Exam dates, readiness, target grade – all in view. Two clicks with Google.')],
    ueben: [th ? L(`${th} üben, bis es sitzt – kostenlos`, `Practise ${th} until it sticks – free`) : L('Lernen, bis es sitzt – kostenlos', 'Learn until it sticks – free'), L('Trainer, Quiz, Klausur-Simulator und BWL-Duell. Mit Google in zwei Klicks.', 'Trainer, quiz, exam simulator and duel. Two clicks with Google.')],
    tools: [L('Deine Excel-Tools – kostenlos', 'Your Excel tools – free'), L(`60 geprüfte Excel-Vorlagen und der Excel-Trainer${z}. Mit Google in zwei Klicks.`, `60 checked Excel templates and the Excel trainer${z}. Two clicks with Google.`)],
    excel: [L('Dein Excel-Helfer – kostenlos', 'Your Excel helper – free'), L('60 geprüfte Vorlagen mit echten Formeln. Mit Google in zwei Klicks.', '60 checked templates with real formulas. Two clicks with Google.')],
    rechner: [L('Deine BWL-Rechner – kostenlos', 'Your calculators – free'), L('Exakt gerechnet, mit Rechenweg zum Abschreiben. Mit Google in zwei Klicks.', 'Exact results with the full working. Two clicks with Google.')],
    mitschrift: [L('Deine Mitschrift – kostenlos', 'Your notes – free'), L('Tippen oder Foto – Max macht daraus eine saubere Mitschrift. Mit Google in zwei Klicks.', 'Type or snap – Max turns it into clean notes. Two clicks with Google.')],
    video: [L('YouTube-Video → Lernstoff – kostenlos', 'YouTube video → study material – free'), L(`Link rein, Lernzettel raus${z}. Mit Google in zwei Klicks.`, `Paste a link, get a study sheet${z}. Two clicks with Google.`)]
  };
  const m = M[a] || [th ? L(`Weiter mit ${th} – kostenlos`, `Continue with ${th} – free`) : L('Kostenloses Konto – dann geht’s weiter', 'Free account – then you’re in'), L('Mit Google in zwei Klicks. Alles, was du schon gemacht hast, bleibt erhalten.', 'Two clicks with Google. Everything you did stays.')];
  return { t: m[0], s: m[1] };
}
// Auf Google-Anzeigen- und Lernseiten führt „Tutor“ weg von der Themen-Tafel in den richtigen Tutorbereich; Gäste melden sich dort an
function tutorFromAd(e) {
  // Von einer Lernseite gekommen: „Tutor“ führt genau dorthin zurück, wo man gelandet ist
  try { const lb = JSON.parse(sessionStorage.getItem('tutor.lpBack') || 'null'); if (lb && /^\/lernen\/[a-z0-9-]+$/.test(lb.href) && !e.metaKey && !e.ctrlKey) { e.preventDefault(); location.href = lb.href; return; } } catch (x) {}
  if (!(adsLanding() || window.BM_LP) || e.metaKey || e.ctrlKey) return;
  e.preventDefault();
  try { sessionStorage.removeItem('tutor.topicHead'); } catch (x) {}
  const base = /(^|\.)bwlmax\.de$/.test(location.hostname) ? '/' : '/tutor/index.html';
  try { const T = landingTopic(); if (T && T.name) sessionStorage.setItem('tutor.lastTopic', T.name); } catch (x) {}
  location.href = base + '?utm_source=anzeige&utm_medium=tutor-knopf#/app/tutor';
}
function sideExtras(tool) {
  const H = document.documentElement;
  const dark = () => H.dataset.theme ? H.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  const thLabel = h('span', { class: 'nm' });
  const thIco = h('span');
  const sync = () => { thLabel.textContent = dark() ? L('Heller Modus', 'Light mode') : L('Dunkler Modus', 'Dark mode'); thIco.innerHTML = ico(dark() ? 'sun' : 'moon'); };
  sync();
  const theme = h('button', { class: 'doc-item', type: 'button', onclick: () => { const next = dark() ? 'light' : 'dark'; H.classList.add('theme-fade'); H.dataset.theme = next; try { sessionStorage.setItem('tutor.theme', next); } catch (e) {} setTimeout(() => H.classList.remove('theme-fade'), 900); sync(); } }, thIco, thLabel);
  // Zahlen (nur Admin, z. B. Ben)
  const zahlen = tool('a', { href: '#/app/zahlen', 'data-nav': 'zahlen' }, 'chart', L('Zahlen', 'Numbers'));
  zahlen.hidden = true;
  onAccount(a => import('./views/zahlen.js').then(m => { zahlen.hidden = !m.isAdmin(a); }).catch(() => {}));
  const lang = h('div', { class: 'side-lang' }, h('span', { html: ico('chat') }), h('span', { class: 'nm' }, L('Sprache', 'Language')), langSwitch());
  // Test (nur Bens Konto): oben die zwei großen Einträge Bibliothek und Transkript, darunter Suchen; Hell/Dunkel und Sprache unten
  if (H.dataset.nv) {
    const hero = (href, nav, icon, title, sub) => { const a = tool('a', { href, 'data-nav': nav }, icon, title); a.classList.add('side-hero'); a.append(h('small', { class: 'side-hero-s' }, sub)); return a; };
    // Aufgeräumt: nur noch kleine Icon-Knöpfe – Suchen, Zahlen, Hell/Dunkel, Feedback, Sprache. Mitschrift & YouTube wohnen jetzt in „Lernen“
    const ib = (icon, label, attrs) => h(attrs.href ? 'a' : 'button', Object.assign({ class: 'side-ib', title: label, 'aria-label': label }, attrs.href ? {} : { type: 'button' }, attrs), h('span', { html: ico(icon) }));
    const zIb = ib('chart', L('Zahlen', 'Numbers'), { href: '#/app/zahlen', 'data-nav': 'zahlen' }); zIb.hidden = true;
    onAccount(a => import('./views/zahlen.js').then(m => { zIb.hidden = !m.isAdmin(a); }).catch(() => {}));
    const thIb = ib(dark() ? 'sun' : 'moon', dark() ? L('Heller Modus', 'Light mode') : L('Dunkler Modus', 'Dark mode'), { onclick: () => { theme.click(); thIb.querySelector('span').innerHTML = ico(dark() ? 'sun' : 'moon'); thIb.title = dark() ? L('Heller Modus', 'Light mode') : L('Dunkler Modus', 'Dark mode'); } });
    sideExtras.bottom = [h('div', { class: 'side-ibs' },
      ib('search', L('Suchen', 'Search'), { onclick: () => import('./palette.js').then(m => m.openPalette()) }), zIb, thIb,
      ib('chat', L('Feedback geben', 'Give feedback'), { onclick: () => openFeedback() }),
      h('span', { class: 'side-ibl' }, langSwitch()))];
    document.documentElement.classList.add('side-slim');
    // Der freie Platz arbeitet mit: nächste Klausur, nächster Kurs heute, zuletzt geöffnete Skripte – ein Klick und du bist wieder drin
    const box = h('div', { class: 'side-now' });
    const draw = async () => {
      let M = null; try { M = await import('./me.js'); } catch (e) {}
      const parts = [];
      if (M) {
        const me = M.getMe(), today = M.dayKey();
        const ex = (me.faecher || []).flatMap(f => M.termineOf(f).filter(t => t.datum >= today).map(t => ({ f, t }))).sort((x, y) => x.t.datum.localeCompare(y.t.datum))[0];
        if (ex) {
          const days = Math.round((new Date(ex.t.datum + 'T12:00') - new Date(today + 'T12:00')) / 864e5);
          parts.push(h('a', { class: 'sn-ex', href: '#/app/faecher' }, h('b', { class: 'sn-n' }, String(days)), h('span', {}, h('small', {}, days === 1 ? L('Tag bis', 'day until') : L('Tage bis', 'days until')), h('b', {}, M.artName(ex.t.art) + ' ' + ex.f.name))));
        }
        const now = Date.now(), next = M.sessionsOn(new Date()).find(x => x.e > now);
        if (next) parts.push(h('a', { class: 'sn-row sn-c-plan' + (next.s <= now ? ' sn-live' : ''), href: '#/app/stundenplan' }, h('span', { class: 'sn-i', html: ico('calendar') }), h('span', {}, h('small', {}, next.s <= now ? L('Läuft gerade', 'On now') : L('Heute ', 'Today ') + new Date(next.s).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' })), h('b', {}, next.t))));
      }
      const recent = S.list.filter(d => !d.sample).sort((a2, b2) => (b2.used || 0) - (a2.used || 0)).slice(0, 4);
      if (recent.length) parts.push(h('div', { class: 'sn-h' }, L('Weitermachen', 'Continue')), ...recent.map(d => h('a', { class: 'sn-row ' + (d.combo ? 'sn-c-kombi' : d.kind === 'video' ? 'sn-c-video' : 'sn-c-doc'), href: `#/app/${d.id}/hub` }, h('span', { class: 'sn-i', html: ico(d.combo ? 'spark' : d.kind === 'video' ? 'captions' : 'file') }), h('span', {}, h('b', {}, d.name), h('small', {}, d.used ? ago(d.used) : '')))));
      if (!parts.length) parts.push(h('a', { class: 'sn-empty', href: '#/app/faecher' }, h('span', { class: 'sn-i', html: ico('plus') }), h('span', {}, h('b', {}, L('Leg dein erstes Fach an', 'Add your first subject')), h('small', {}, L('Dann zählt Max bis zur Klausur runter', 'Max then counts down to the exam')))));
      box.replaceChildren(...parts);
    };
    draw(); onChange(() => draw()); import('./me.js').then(M => M.onMe(() => draw())).catch(() => {});
    setInterval(() => { if (!document.hidden) draw(); }, 5 * 60e3);
    return [box];
  }
  return [
    zahlen,
    tool('button', { onclick: () => import('./palette.js').then(m => m.openPalette()) }, 'search', L('Suchen', 'Search')),
    tool('button', { onclick: () => import('./maxcfg.js').then(m => m.openMaxCfg()) }, 'tune', L('Max einstellen', 'Configure Max')),
    theme,
    lang,
  ];
}
export function langSwitch() {
  return h('div', { class: 'langsw', role: 'group', 'aria-label': L('Sprache', 'Language') },
    [['de', 'DE'], ['en', 'EN']].map(([k, l]) => h('button', { type: 'button', class: k === lang ? 'on' : '', 'data-setlang': k, 'aria-pressed': k === lang ? 'true' : 'false', onclick: () => {
      if (k === lang) return;
      // ?lang=… in der Adresse würde die Wahl nach dem Neuladen überschreiben
      try { const u = new URL(location.href); if (u.searchParams.has('lang')) { u.searchParams.delete('lang'); history.replaceState(history.state, '', u.pathname + u.search + u.hash); } } catch (e) {}
      setLang(k);
    } }, l)));
}

// Rechtliches: auf bwlmax.de kurze Pfade, sonst /tutor/legal/
function legalHref(name) { return /(^|\.)bwlmax\.de$/.test(location.hostname) ? '/' + name : '/tutor/legal/' + name + '.html'; }

// Handy: sichtbare Navigation unten statt verstecktem Menü (NN/g: 89 % statt 44 % Nutzung)
function bottomBar(getApp) {
  const item = (key, ic, label, act) => h(typeof act === 'string' ? 'a' : 'button', Object.assign({ class: 'bb-i', 'data-bb': key }, typeof act === 'string' ? { href: act } : { type: 'button', onclick: act }), h('span', { class: 'bb-ic', html: ico(ic) }), h('span', { class: 'bb-t' }, label));
  const bar = h('nav', { class: 'bbar', 'aria-label': L('Hauptnavigation', 'Main navigation') },
    (() => { const nv = !!document.documentElement.dataset.nv; const f = nv ? h('span', { class: 'bb-ic bb-kal', html: `<svg class="ico" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 9.6h17M8 3v4M16 3v4"/><text x="12" y="18.2" text-anchor="middle" font-size="7.6" font-weight="800" font-family="system-ui,sans-serif" fill="currentColor" stroke="none">${new Date().getDate()}</text></svg>` }) : h('span', { class: 'bb-ic bb-face' }); const el = h('a', { class: 'bb-i bb-tutor', 'data-bb': 'tutor', href: '#/app/tutor' }, f, h('span', { class: 'bb-t' }, nv ? L('Heute', 'Today') : 'Tutor')); if (!nv) face(f, { follow: false }); return el; })(),
    item('bibliothek', 'library', L('Bibliothek', 'Library'), '#/app/bibliothek'),
    Object.assign(item('side', 'sidebar', 'Tools', () => getApp().classList.toggle('sideopen')), { className: 'bb-i bb-side' }),
    item('search', 'search', L('Suche', 'Search'), () => import('./palette.js').then(m => m.openPalette())),
    item('ich', 'lock', L('Ich', 'Me'), () => getAccount() ? openAccount() : openAuth()));
  const mark = () => { const h0 = location.hash; bar.querySelectorAll('.bb-i').forEach(x => x.classList.toggle('on', (x.dataset.bb === 'tutor' && h0.startsWith('#/app/tutor')) || (x.dataset.bb === 'bibliothek' && (h0.startsWith('#/app/bibliothek') || !!(S.doc && h0.includes(S.doc.id)))))); };
  addEventListener('hashchange', mark); mark();
  // Handy: keine Leiste unten (mehr Platz) – alles steckt oben; Tablet behält sie
  const mq = matchMedia('(max-width: 600px), (pointer: coarse) and (max-height: 500px)');
  const apply = () => { document.documentElement.classList.toggle('has-bbar', !mq.matches); document.documentElement.classList.toggle('m-nobb', mq.matches); };
  apply(); try { mq.addEventListener('change', apply); } catch (e) { mq.addListener && mq.addListener(apply); }
  return bar;
}

// ---------- Kleines Menü unten links: Einstellungen & Rechtliches ----------
function sideMenuBtn() {
  return h('button', { class: 'iconbtn side-gear', type: 'button', 'aria-label': L('Einstellungen', 'Settings'), title: L('Einstellungen', 'Settings'), html: ico('tune'), onclick: e => openSideMenu(e.currentTarget) });
}
function openSideMenu(anchor, focus = '') {
  document.querySelector('.sidemenu')?.remove();
  const it = (label, fn, ic) => h('button', { type: 'button', class: 'sm-it', onclick: () => { close(); fn(); } }, ic ? h('span', { html: ico(ic) }) : null, label);
  const ln = (label, name) => h('a', { class: 'sm-it sm-l', href: legalHref(name), target: name === 'kuendigen' || name === 'widerrufen' ? null : '_blank', rel: 'noopener' }, label);
  const asst = h('button', { type: 'button', class: 'sm-it' }, h('span', { html: ico('chat') }), L('Max ausblenden', 'Hide Max'));
  import('./assistant.js').then(m => { asst.lastChild.textContent = m.isAssistantEnabled() ? L('Max ausblenden', 'Hide Max') : L('Max einblenden', 'Show Max'); });
  asst.addEventListener('click', () => { close(); import('./assistant.js').then(m => m.setAssistantEnabled(!m.isAssistantEnabled())); });
  const menu = h('div', { class: 'sidemenu', role: 'menu' },
    h('div', { class: 'sm-g' },
      it(L('Feedback geben', 'Give feedback'), openFeedback, 'star'),
      it(L('Daten & Sicherung', 'Data & backup'), settings, 'download'),
      canSwitch() && it(document.documentElement.dataset.nv ? L('Altes Design (Testphase)', 'Old design (test phase)') : L('Neues Design testen', 'Try the new design'), () => import('./skin.js').then(m => m.switchDesign()), 'spark'),
      asst),
    h('div', { class: 'sm-sep' }),
    h('div', { class: 'sm-g sm-legal' + (focus === 'recht' ? ' focus' : '') },
      h('div', { class: 'sm-h' }, L('Rechtliches', 'Legal')),
      ln(L('Impressum', 'Legal notice'), 'impressum'), ln(L('Datenschutz', 'Privacy'), 'datenschutz'), ln(L('AGB', 'Terms'), 'agb'), ln(L('Widerrufsbelehrung', 'Right of withdrawal'), 'widerruf'),
      ln(L('Vertrag widerrufen', 'Withdraw from contract'), 'widerrufen'), ln(L('Verträge kündigen', 'Cancel contracts'), 'kuendigen'),
      h('a', { class: 'sm-it sm-l', href: lang === 'en' ? '/ueber/calculation-algorithm' : '/ueber/rechen-algorithmus', target: '_blank', rel: 'noopener' }, L('Rechen-Algorithmus & Haftung', 'Calculation algorithm & liability'))));
  document.body.appendChild(menu);
  const r = anchor.getBoundingClientRect(), mh = menu.offsetHeight, mw = menu.offsetWidth;
  menu.style.left = Math.max(8, Math.min(innerWidth - mw - 8, r.right - mw)) + 'px';
  menu.style.top = Math.max(8, r.top - mh - 8) + 'px';
  const close = () => { menu.classList.add('out'); setTimeout(() => menu.remove(), 160); document.removeEventListener('pointerdown', outside, true); document.removeEventListener('keydown', esc); };
  const outside = e => { if (!menu.contains(e.target) && e.target !== anchor && !anchor.contains(e.target)) close(); };
  const esc = e => { if (e.key === 'Escape') close(); };
  setTimeout(() => { document.addEventListener('pointerdown', outside, true); document.addEventListener('keydown', esc); }, 0);
  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => close()));
}

// „Lernen“ oben: zurück dahin, wo man in Lernen zuletzt war (z. B. die gerade gebauten Karteikarten) – nicht jedes Mal von vorn
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[data-tn="lernen"]'); if (!a || e.metaKey || e.ctrlKey) return;
  const last = lernLast(), cur = location.hash.replace(/\/auto$/, '');
  if (!last || cur === last || cur.startsWith('#/app/lernen')) return;
  e.preventDefault();
  try { sessionStorage.setItem('tutor.backTo', 'lernen'); } catch (x) {}
  location.hash = last;
}, true);

// Bereiche vorwärmen: Lernen, Bibliothek, Fächer, Klausur-Tools samt ihren nachgeladenen Teilen im Leerlauf laden –
// dann erscheint beim Wechsel alles sofort und gleichzeitig (statt erst Überschrift, dann Inhalt nach 0,5–1 s)
{
  const warm = () => Promise.all([
    import('./views/ueben.js'), import('./trainer.js'), import('./xl/lessons.js'), import('./views/excel.js'), import('./views/tools.js'),
    import('./views/bibliothek.js'), import('./views/me.js'), import('./state.js'),
  ]).catch(() => {});
  const go = () => (window.requestIdleCallback ? requestIdleCallback(warm, { timeout: 2500 }) : setTimeout(warm, 1200));
  if (document.readyState === 'complete') setTimeout(go, 800); else addEventListener('load', () => setTimeout(go, 800), { once: true });
}

// Flüssiges Scrollen: während gescrollt wird, laufen Zier-Animationen nicht weiter und Hover-Effekte ruhen (Klasse is-scr)
{ let t = 0; const H = document.documentElement; addEventListener('scroll', () => { if (!H.classList.contains('is-scr')) H.classList.add('is-scr'); clearTimeout(t); t = setTimeout(() => H.classList.remove('is-scr'), 180); }, { passive: true, capture: true }); }

// Weihnachts- und Kleiderbügel-Knopf neben Max nur beim Darüberfahren (Laptop, Ben 12.12.) – Klasse fab-zeig
if (matchMedia('(hover: hover)').matches) {
  // Zone = alle Knöpfe + Max zusammen (+ Rand), per Mausposition statt mouseover: Max' Gesicht baut beim Blinzeln Teile neu, dann ging die Klasse sonst weg (Ben 12.12.: beim Darüberfahren müssen beide Knöpfe konstant da sein)
  const H = document.documentElement; let t = 0, raf = 0, mx = -1, my = -1;
  const drin = () => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, n = 0; document.querySelectorAll('.asst-bub, .asst-bf, .xm-fab, .wd-fab, .xm-panel').forEach(el => { const r = el.getBoundingClientRect(); if (!r.width || !r.height) return; n++; x0 = Math.min(x0, r.left); y0 = Math.min(y0, r.top); x1 = Math.max(x1, r.right); y1 = Math.max(y1, r.bottom); }); return n && mx >= x0 - 28 && mx <= x1 + 28 && my >= y0 - 28 && my <= y1 + 28; };
  const pruef = () => { raf = 0; if (drin()) { clearTimeout(t); t = 0; H.classList.add('fab-zeig'); } else if (H.classList.contains('fab-zeig') && !t) t = setTimeout(() => { t = 0; if (!drin()) H.classList.remove('fab-zeig'); }, 700); };
  document.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; if (!raf) raf = requestAnimationFrame(pruef); }, { passive: true });
  H.addEventListener('mouseleave', () => { mx = my = -1; pruef(); });
}
