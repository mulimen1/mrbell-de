// Schwebender Max – ohne Chatbox. Kopf unten rechts → Antippen: schwebende Leiste, Max hört sofort zu.
// Antworten kommen als Stimme + mitlaufender Untertitel, Erklärungen als Tafel direkt über der Seite,
// Befehle (Quiz bauen, Tab öffnen …) führt er selbst aus. Tippen geht mit einem Klick oder einfach lostippen.
import { wantsLibrary, libraryMaterial } from './library-search.js';
import { starBtn as favStar, textKey as favKey, plain as plainT } from './me.js';
import { h, ico, ls, sleep, toast, learningNow } from './util.js';
import { face } from './face.js';
import { ask, onQuota, currentQuota, getAccount, getSession } from './api.js';
import { S, save, createDoc } from './state.js';
import { forChat } from './retrieve.js';
import { apiError, typeOut as typeIt, typePlaceholder, syncOut, aiTag, siegel, adsLanding } from './ui.js';
import { liveWave } from './wave.js';
import { startLive } from './livestt.js';
import * as MM from './maxmode.js';
// Sprechen mit Max (Spracheingabe und gesprochene Antworten) gibt es nur noch im Max-Modus des Gründer-Kontos – für alle anderen: tippen
const VOICE = () => MM.voiceOn();
import { sanitize, richText } from './sanitize.js';
import { getSpice, thinkLines } from './max.js';
import { VOICES, getVoice, voiceChip } from './voice.js';
import { L, EN, setOutLang, getOutLang } from './i18n.js';
import { speakMath, polishBoard, tableHints } from './math.js';
import { THEMEN } from './themen.js';
import { applyThemeButtons } from './theme.js';
import { getMic, releaseMic as freeMic } from './mic.js';
import { prompt as maxPrompt, mode as maxMode } from './maxcfg.js';
import { knowledge } from './know.js';
import { keepBoards } from './lib.js';
import { tour, tourActive, pauseTour, stopTour, boardSteps, pageMap, byMxId, spotText } from './cursor.js';
import { hasInstant, instantReply, examReply } from './boards.js';
import * as Creator from './creator.js';   // TikTok-Sketche (nur Gründer-Konto, serverseitig freigeschaltet)
import * as Mem from './memory.js';
import * as Entry from './entry.js';
import { homeBeta } from './beta.js';
import { thoughtFor } from './thoughts.js';
import { QUIPS as QUIPSf, VERDICT as VERDICTf } from './quips.js';   // Max’ Sprüche (Rich-Kid, nie gemein)   // Themen-Einstieg: Mini-Check, Live-Quiz, Live-Übung   // Sofort-Tafeln für Themen-Einstiege

const KEY = 'tutor.assistant', CHAT = 'tutor.assistant.chat';
const M = 12;                       // Mindestabstand zum Rand
const BUB = () => document.querySelector('.asst-bub')?.offsetWidth || 96;   // Größe des Kopfs
const MOB = matchMedia('(max-width: 600px)');
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
const TAB = { hub: L('Übersicht', 'Overview'), plan: L('Klausurplan', 'Exam plan'), tutor: L('Max-Chat & Tafel', 'Max chat & whiteboard'), pfad: L('Lernpfad', 'Study path'), quiz: 'Quiz', karten: L('Karteikarten', 'Flashcards'), podcast: 'Podcast', zettel: L('Lernzettel', 'Study sheet') };
const ACTS = {
  quiz: [L('Quiz dazu', 'Quiz on this'), d => d && `#/app/${d.id}/quiz`],
  karten: [L('Karteikarten', 'Flashcards'), d => d && `#/app/${d.id}/karten`],
};
// Steuerbefehle, die Max ans Ende seiner Antwort schreiben darf (opts.assistant)
const TRAINERS = { buchung: L('Buchungssatz-Trainer', 'Booking entry trainer'), tkonten: L('T-Konten-Trainer', 'T-account trainer'), breakeven: L('Break-even-Trainer', 'Break-even trainer'), kapitalwert: L('Kapitalwert-Trainer', 'NPV trainer'), markt: L('Angebot & Nachfrage', 'Supply & demand'), bilanz: L('Bilanz-Trainer', 'Balance sheet trainer') };
const MAKE = { quiz: ['quiz', L('Quiz wird erstellt', 'Building the quiz')], exam: ['quiz', L('Probeklausur wird erstellt', 'Building the mock exam')], karten: ['karten', L('Karteikarten werden erstellt', 'Making flashcards')], podcast: ['podcast', L('Podcast wird aufgenommen', 'Recording the podcast')], zettel: ['zettel', L('Lernzettel wird geschrieben', 'Writing the study sheet')], pfad: ['pfad', L('Lernpfad wird gebaut', 'Building the study path')] };
// Bereiche außerhalb des Tutors, in die Max direkt führt ([[seite:video]], [[seite:video:LINK]] …)
const SEITEN = { video: ['#/app/video', L('Transkript geöffnet', 'Transcripts opened')], mitschrift: ['#/app/mitschrift', L('Mitschrift geöffnet', 'Notes opened')], excel: ['#/app/excel', L('Excel-Helfer geöffnet', 'Excel helper opened')], lernen: ['#/app/lernen', L('Lernen geöffnet', 'Learn opened')], faecher: ['#/app/faecher', L('Fächer & Noten geöffnet', 'Subjects opened')], bibliothek: ['#/app/bibliothek', L('Bibliothek geöffnet', 'Library opened')], rechner: ['#/app/rechner', L('Rechner geöffnet', 'Calculators opened')], trainer: ['#/app/trainer', L('BWL-Trainer geöffnet', 'Trainer opened')], stundenplan: ['#/app/stundenplan', L('Stundenplan geöffnet', 'Timetable opened')] };
const CMD = /\[\[(go|make|topic|trainer|upload|voice|lang|theme|wahl|excel|seite)(?::([^\]\n]{1,1500}))?\]\]/g;
function cmdOf(k, v) {
  v = (v || '').trim();
  if (k === 'go') return TAB[v] ? { k, v, label: L('Geöffnet: ', 'Opened: ') + TAB[v], doc: true } : null;
  if (k === 'make') return MAKE[v] ? { k, v, label: MAKE[v][1], doc: true } : null;
  if (k === 'excel') { const [a, ...r] = v.split(':'); const rest = r.join(':').trim(); if (a === 'generator') return { k, v: 'trainer', label: L('Excel-Trainer geöffnet', 'Excel trainer opened') }; if (a === 'trainer') return { k, v: 'trainer', label: L('Excel-Trainer geöffnet', 'Excel trainer opened') }; return /^[a-z0-9]{3,30}$/.test(a) ? { k, v: a, label: L('Excel-Vorlage geöffnet', 'Excel template opened') } : null; }
  if (k === 'seite') { const [a, ...r] = v.split(':'); const pg = SEITEN[a.trim()]; return pg ? { k, v: a.trim(), url: r.join(':').trim(), label: pg[1] } : null; }
  if (k === 'wahl') { const o = v.split('|').map(x => x.trim()).filter(Boolean).slice(0, 4).map(x => x.slice(0, 80)); return o.length >= 2 ? { k, opts: o, label: '' } : null; }
  if (k === 'topic') return v.length > 1 ? { k, v, label: L(`An der Tafel: „${v}“`, `On the board: “${v}”`) } : null;
  if (k === 'trainer') return TRAINERS[v] ? { k, v, label: TRAINERS[v] } : null;
  if (k === 'upload') return { k, label: L('Stoff hochladen', 'Upload material') };
  if (k === 'voice') return { k, label: L('Sprachmodus', 'Voice mode') };
  if (k === 'lang') return v === 'de' || v === 'en' ? { k, v, label: v === 'en' ? L('Antworten auf Englisch', 'Answers in English') : L('Antworten auf Deutsch', 'Answers in German') } : null;
  if (k === 'theme') return v === 'dark' || v === 'light' ? { k, v, label: v === 'dark' ? L('Dunkles Design', 'Dark mode') : L('Helles Design', 'Light mode') } : null;
  return null;
}
const SVG = {
  min: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg>',
  more: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="18" cy="12" r="1.3" fill="currentColor"/></svg>',
  spkOn: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
  spkOff: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l4 6M21 9l-4 6"/></svg>',
  stop: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" stroke="none"/></svg>',
};

// ---------- Zustand (persistiert) ----------
const cfg = Object.assign({ on: true, spk: true, bub: null }, ls.get(KEY, {}) || {});
// Einmalig (12/2026): Max war bei manchen versehentlich ausgeblendet (kleines X am Kopf) – er ist wieder da, das X gibt es nicht mehr
try { if (!ls.get('tutor.asst.reon1', 0)) { ls.set('tutor.asst.reon1', 1); if (cfg.on === false) { cfg.on = true; ls.set(KEY, cfg); } } } catch (e) {}
if (cfg.v !== 3) { cfg.v = 3; cfg.spk = true; try { localStorage.setItem('tutor.voice', JSON.stringify('max')); } catch (e) {} ls.set(KEY, cfg); }
const saveCfg = () => ls.set(KEY, cfg);
export const isAssistantEnabled = () => cfg.on !== false;
let api = null;                    // gesetzt, sobald gemountet
// Tutor-Raum: Max wohnt dann mitten auf der Seite (Eingabe, Gespräch, Tafel in den Plätzen des Raums)
let STAGE = null;
export function setAssistantEnabled(on) {
  cfg.on = !!on; saveCfg();
  if (api) api.applyEnabled(true);
  dispatchEvent(new CustomEvent('asst:change', { detail: cfg.on }));
}

// ---------- Hilfen ----------
function parse(raw) {
  const boards = [];
  let text = String(raw || '').replace(/```tafel[ \t]*([^\n]*)\n([\s\S]*?)(```|$)/g, (_, t, html) => { boards.push({ title: t.trim() || L('Tafel', 'Whiteboard'), html: html.trim() }); return '\n'; });
  // Seitenführung: ```zeigen [{"id":"m3","say":"…"}] – Max zeigt mit dem Cursor auf echte Stellen der Seite
  let tourSteps = null;
  text = text.replace(/```zeigen[ \t]*\n?([\s\S]*?)(```|$)/g, (_, j) => { try { const a = JSON.parse(String(j).trim()); if (Array.isArray(a)) tourSteps = a.filter(x => x && x.id && x.say).slice(0, 10).map(x => ({ id: String(x.id), say: String(x.say).slice(0, 260) })); } catch (e) {} return '\n'; });
  const acts = [], cmds = [];
  for (let i = 0; i < 4 && /(\[\[wahl:[^\]\n]*)\]\]\s*\[\[wahl:/.test(text); i++) text = text.replace(/(\[\[wahl:[^\]\n]*)\]\]\s*\[\[wahl:/g, '$1|');   // [[wahl:A]] [[wahl:B]] → eine Auswahl
  text = text.replace(CMD, (_, k, v) => { const c = cmdOf(k, v); if (c) cmds.push(c); return ''; });
  // Kein Skript, aber „mach mir einen Podcast zu X“: erst Kurzskript, danach direkt genau dieses Werkzeug
  const tp = cmds.find(c => c.k === 'topic'), mk = cmds.find(c => c.k === 'make');
  if (tp && mk) { tp.target = mk.v === 'exam' ? 'quiz' : MAKE[mk.v][0]; cmds.splice(cmds.indexOf(mk), 1); }
  const gt = !mk && cmds.find(c => c.k === 'go' && c.v !== 'tutor' && c.v !== 'hub');   // „Kurzskript, dann Klausurplan/Lernpfad“: Thema anlegen und direkt dorthin
  if (tp && gt) { tp.target = gt.v; cmds.splice(cmds.indexOf(gt), 1); }
  text = text.replace(/\[\[([a-z:]+)\]\]/g, (_, a) => { if (ACTS[a]) acts.push(a); return ''; });
  text = text.replace(/```[\s\S]*?```/g, '').replace(/\n{3,}/g, '\n\n').trim();
  return { text, boards, acts, cmds, tour: tourSteps };
}
// Im Verlauf bleibt der Inhalt der Tafel als kurzer Text erhalten (Zahlen, Ergebnisse) – sonst weiß Max bei „rechne das nochmal mit 10 %“ nicht mehr, was er gerechnet hat
const boardText = html => String(html || '').replace(/<(script|style|svg)[\s\S]*?<\/\1>/gi, ' ').replace(/<br\s*\/?>|<\/(p|div|li|h\d|tr)>/gi, ' · ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s*·\s*(·\s*)+/g, ' · ').replace(/\s+/g, ' ').trim();
const forHistory = raw => String(raw).replace(/```tafel[ \t]*([^\n]*)\n([\s\S]*?)```/g, (_, t, html) => L(`[An der Tafel – „${t.trim() || 'Tafel'}“: ${boardText(html).slice(0, 900)}]`, `[On the whiteboard – “${t.trim() || 'Whiteboard'}”: ${boardText(html).slice(0, 900)}]`)).replace(/```zeigen[\s\S]*?```/g, L('[Auf der Seite mit dem Cursor gezeigt]', '[Shown on the page with the cursor]')).slice(0, 2600);
const b64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = rej; r.readAsDataURL(blob); });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const TOURQ = /^\s*(führ|fuehr) mich (durch|rum|herum)|^\s*walk me through/i;
const PAGES = { faecher: L('Fächer & Noten', 'Subjects & grades'), skripte: L('Bibliothek', 'Library'), bibliothek: L('Bibliothek', 'Library'), gemerkt: L('Gemerkt', 'Saved'), fortschritt: L('Fortschritt', 'Progress'), stundenplan: L('Stundenplan', 'Timetable'), rechner: L('Rechner', 'Calculators'), challenge: L('Wochen-Challenge', 'Weekly challenge'), lernen: L('Lernen', 'Learn'), me: L('Mein Bereich', 'My space') };
function route() {
  const p = location.hash.replace(/^#\/?/, '').split('/');
  if (p[0] !== 'app') return { tab: null };
  if (p[1] === 'trainer') return { trainer: p[2] || '', tab: 'trainer' };
  if (!p[1] || p[1] === 'neu') return { tab: p[1] ? 'neu' : 'start' };
  if (p[1] === 'tutor') return { tab: 'room' };
  if (PAGES[p[1]]) return { tab: 'page', page: p[1], arg: p[2] || '' };
  return { docId: p[1], tab: TAB[p[2]] ? p[2] : 'hub', arg: p[3] ? decodeURIComponent(p[3]) : '' };
}
const curDoc = () => { if (STAGE) return STAGE.doc ? STAGE.doc() : null; const r = route(); return r.docId && S.doc && S.doc.id === r.docId ? S.doc : null; };
function placeLabel() {
  const r = route(), d = curDoc();
  if (r.tab === 'trainer') return L('BWL-Trainer', 'Business trainer') + (r.trainer ? ' · ' + r.trainer : '');
  if (r.tab === 'start') return L('Start', 'Start');
  if (r.tab === 'neu') return L('Neues Skript', 'New slides');
  if (r.tab === 'room') return L('Tutor-Raum', 'Tutor room');
  if (r.tab === 'page') { const sub = r.arg ? (document.querySelector('#view h1, #view h2')?.innerText || '').trim() : ''; return PAGES[r.page] + (sub && sub !== PAGES[r.page] ? ' · ' + sub.slice(0, 50) : ''); }
  return (TAB[r.tab] || '') + (d ? ' · ' + d.name : '');
}
// Was gerade im Hauptbereich zu sehen ist (nur sichtbare Textknoten, gekürzt)
function visibleText(max = 1200) {
  const view = document.getElementById('view');
  if (!view) return '';
  const vr = view.getBoundingClientRect();
  const top = Math.max(0, vr.top), bot = Math.min(innerHeight, vr.bottom);
  const out = []; let len = 0, last = null;
  const tw = document.createTreeWalker(view, NodeFilter.SHOW_TEXT, { acceptNode: n => n.nodeValue.trim() ? 1 : 3 });
  const seen = new Map();
  for (let n = tw.nextNode(); n && len < max; n = tw.nextNode()) {
    const el = n.parentElement;
    if (!el || el.closest('script,style,.sr,[aria-hidden="true"],textarea,select,.face')) continue;
    let ok = seen.get(el);
    if (ok === undefined) {
      const r = el.getBoundingClientRect();
      ok = r.width > 0 && r.height > 0 && r.bottom > top && r.top < bot && r.right > 0 && r.left < innerWidth;
      if (ok) { const cs = getComputedStyle(el); ok = cs.visibility !== 'hidden' && +cs.opacity !== 0; }
      seen.set(el, ok);
    }
    if (!ok) continue;
    const t = n.nodeValue.replace(/\s+/g, ' ').trim();
    if (t === last) continue;
    last = t; out.push(t); len += t.length + 1;
  }
  // Eingaben (z. B. eigene Antwort im Quiz)
  let s = out.join(' ').replace(/\s+([.,:;!?])/g, '$1');
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
}
function pageContext() {
  if (STAGE) return STAGE.context ? STAGE.context() : '';
  const r = route(), d = curDoc();
  if (!r.tab) return document.getElementById('landing')?.classList.contains('hidden') ? '' : L('[Seite: Startseite von BWL Max – noch kein Skript offen]', '[Page: BWL Max home page – no slides open yet]');
  const parts = [L('Seite: ', 'Page: ') + (r.tab === 'page' ? placeLabel() : (TAB[r.tab] || (r.tab === 'trainer' ? L('BWL-Trainer', 'Business trainer') + (r.trainer ? ' ' + r.trainer : '') : r.tab)))];
  if (d) parts.push(L('Skript „', 'Slides “') + d.name + L('“', '”'));
  const vis = visibleText();
  if (vis) parts.push(L('sichtbar: ', 'visible: ') + vis);
  return '[' + parts.join(' · ') + ']';
}

const KB = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="2.5"/><path d="M7 10h.01M11 10h.01M15 10h.01M7 14h10"/></svg>';
const CHECK = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const SIDE = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 6l6 6-6 6"/><path d="M4 12h15"/></svg>';

// ---------- Aufbau ----------
export function mountAssistant() {
  if (api) return api;
  const host = document.getElementById('app');
  if (!host) return null;

  // Antworten aus der Zeit, als Fragen abgeschnitten wurden („nur Seitenkontext angekommen“), fliegen raus – sonst wiederholt Max das Muster
  const BROKEN = /(nur|wieder nur)( der| als)? Seitenkontext|Seitenkontext angekommen|keine (neue )?Frage (von dir )?(steckt|ist|kam)|(hast du mich|du hast mich) (dazu |da )?nichts gefragt|ungefragt (gezeigt|eingesetzt)|nur der Kontext angekommen/i;
  let hist = (ls.get(CHAT, []) || []).filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && !(m.role === 'assistant' && BROKEN.test(m.content))).slice(-40);
  let open = false, typing = false, state = 'idle', ctrl = null, gen = 0, viaVoice = false;
  let rec = null, stream = null, chunks = [], actx = null, raf = 0, lsess = null;
  let boards = [], bIdx = 0, boardOpen = false, boardMin = false, capTimer = 0;
  const audio = new Audio(); audio.preload = 'auto';

  // ----- Kopf -----
  const bubFace = h('span', { class: 'asst-bf' });
  const bub = h('button', { class: 'asst-bub', type: 'button', 'aria-label': L('Mit Max reden', 'Talk to Max'), title: L('Frag Max', 'Ask Max') },
    bubFace, h('i', { class: 'asst-dot' }), h('span', { class: 'asst-tip' }, h('span', {}, L('Klick mich – ich helf dir', 'Tap me – I’ll help you')), h('span', { class: 'tip-x', role: 'button', tabindex: 0, 'aria-label': L('Hinweis schließen', 'Dismiss hint'), html: ico('x') })),
    h('span', { class: 'asst-x', title: L('Max ausblenden', 'Hide Max'), html: ico('x') }),
    h('span', { class: 'asst-bs', title: L('Stopp', 'Stop'), html: SVG.stop }));

  // ----- Leiste („Insel“) -----
  const fEl = h('span', { class: 'ai-f' });
  const dotsBtn = h('button', { class: 'ai-dots', type: 'button', 'aria-label': L('Einstellungen', 'Settings'), title: L('Stimme, laut/stumm, neues Gespräch', 'Voice, mute, new conversation'), html: SVG.more });
  const moreBtn = h('button', { class: 'ai-fw', type: 'button', 'aria-label': L('Einstellungen: Stimme, neues Gespräch', 'Settings: voice, new conversation'), title: L('Stimme & Einstellungen', 'Voice & settings'), 'aria-haspopup': 'menu' }, fEl);
  const wave = liveWave(24);
  const stTx = h('span', { class: 'ai-st' });
  const inp = h('textarea', { class: 'ai-in', rows: 1, enterkeyhint: 'send', autocomplete: 'off', maxlength: 4000, spellcheck: 'true', 'aria-label': L('Nachricht an Max', 'Message to Max') });
  // Wie im Chat gewohnt: Enter schickt ab, Shift + Enter macht eine neue Zeile, das Feld wächst mit (bis 6 Zeilen)
  const grow = () => { inp.style.height = ''; const base = inp.clientHeight; const multi = !!inp.value && inp.scrollHeight > base + 2; if (multi) inp.style.height = Math.min(inp.scrollHeight + 2, 170) + 'px'; inp.style.overflowY = inp.scrollHeight > 170 ? 'auto' : 'hidden'; try { root.classList.toggle('multi', multi); root.style.setProperty('--isl-x', (multi ? Math.max(0, inp.offsetHeight - base) : 0) + 'px'); placeTog(); } catch (e) {} };   // Verlauf und Antworten rutschen mit nach oben – nichts liegt über dem Textfeld   // mehrzeilig: Eingabeleiste wächst mit, nichts liegt mehr drüber
  // Handy/Touch: kurzer Platzhalter, der ganz reinpasst (kein „Dokument reinziehen“)
  if (matchMedia('(pointer: coarse), (max-width: 600px)').matches) typePlaceholder(inp, L('Frag Max was …', 'Ask Max anything …'), []);
  else typePlaceholder(inp, L('Frag mich was …', 'Ask me anything …'),
    L(['Erklär mir den Kapitalwert', 'Dokument reinziehen oder mit ⌘V einfügen', 'Bau mir ein Quiz', 'Was ist der Break-even?', 'Mach mir Karteikarten', 'Was soll ich heute lernen?', 'Erklär mir latente Steuern'], ['Explain net present value', 'Drag in a document or paste with ⌘V', 'Build me a quiz', 'What is break-even?', 'Make me flashcards', 'What should I study today?', 'Explain deferred taxes']), L('z. B. ', 'e.g. '));
  const mid = h('div', { class: 'ai-mid' }, stTx, wave.el, inp);
  const B = (cls, label, html) => h('button', { class: 'ai-b ' + cls, type: 'button', 'aria-label': label, title: label, html });
  const micBtn = h('button', { class: 'ai-talk', type: 'button', 'aria-label': L('Sprich mit Max', 'Talk to Max') }, h('span', { html: ico('mic') }), h('span', { class: 'lbl' }, L('Sprich mit Max', 'Talk to Max')));
  const sendBtn = B('ai-send primary', L('Senden', 'Send'), ico('send'));
  const doneBtn = B('ai-done primary', L('Fertig', 'Done'), CHECK);
  const stopBtn = B('ai-stop primary', L('Stopp', 'Stop'), SVG.stop);
  const muteBtn = B('ai-mute', '', SVG.spkOn);
  const closeBtn = B('ai-close', L('Einklappen', 'Collapse'), ico('x'));
  // Chatgröße einstellbar (nur Desktop): Normal → Groß → Vollbild, wird gemerkt
  const SZ = ['n', 'l', 'f'], SZL = { n: L('Normal', 'Normal'), l: L('Groß', 'Large'), f: L('Vollbild', 'Full screen') };
  let sz = ls.get('tutor.asst.size', 'n'); if (!SZ.includes(sz)) sz = 'n';
  const SZ_UP = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>';
  const SZ_DOWN = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10h-6V4M4 14h6v6M14 10l7-7M10 14l-7 7"/></svg>';
  const sizeBtn = B('ai-size', '', SZ_UP);
  const fsBg = h('div', { class: 'ai-fsbg', 'aria-hidden': 'true' });
  function drawSize() {
    root.classList.toggle('sz-l', sz === 'l'); root.classList.toggle('sz-f', sz === 'f');
    const nx = SZ[(SZ.indexOf(sz) + 1) % SZ.length], t = L('Chatgröße: ', 'Chat size: ') + SZL[sz] + ' · ' + L('Klick für ', 'Click for ') + SZL[nx];
    sizeBtn.title = t; sizeBtn.setAttribute('aria-label', t); sizeBtn.innerHTML = sz === 'f' ? SZ_DOWN : SZ_UP;
  }
  function setSize(v) { sz = v; ls.set('tutor.asst.size', sz); drawSize(); }
  sizeBtn.addEventListener('click', () => setSize(SZ[(SZ.indexOf(sz) + 1) % SZ.length]));
  addEventListener('keydown', e => { if (e.key === 'Escape' && sz === 'f' && root?.classList.contains('open')) setSize('n'); });
  // Dokumente rein: Knopf, Reinziehen oder ⌘V ins Eingabefeld
  const attIn = h('input', { type: 'file', multiple: true, hidden: true, accept: '.pdf,.ppt,.pptx,.doc,.docx,.txt,.md,.rtf,.odt,.odp,image/*', onchange: e => { const fs = [...(e.target.files || [])]; e.target.value = ''; addFiles(fs); } });
  const attBtn = h('button', { class: 'ai-att', type: 'button', 'aria-label': L('Dokument hinzufügen', 'Add a document'), title: L('Dokument hinzufügen – oder einfach reinziehen bzw. mit ⌘V einfügen', 'Add a document – or just drag it in or paste with ⌘V'), 'aria-haspopup': 'dialog', onclick: e => { e.stopPropagation(); toggleDrop(); } },
    h('span', { html: ico('plus') }), h('span', { class: 'lbl' }, L('Dokument', 'Document')));
  // Max einstellen: kleines schwarzes Zahnrad direkt am Eingabefeld
  const cfgBtn = h('button', { class: 'ai-cfg', type: 'button', 'aria-label': L('Max einstellen', 'Configure Max'), title: L('Max einstellen – Ton, Methode, Gedächtnis', 'Configure Max – tone, method, memory'), html: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1.03 1.56V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.56 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.56-1.03H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.56-1.11 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34H9a1.7 1.7 0 0 0 1-1.56V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.56 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87V9a1.7 1.7 0 0 0 1.56 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.56 1z"/></svg>', onclick: () => import('./maxcfg.js').then(m => m.openMaxCfg()) });
  const tourBtn = h('button', { class: 'ai-tourb', type: 'button', title: L('Max zeigt dir mit seinem Cursor, was auf dieser Seite wichtig ist', 'Max shows you with his cursor what matters on this page'), onclick: () => pageTour() },
    h('span', { html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3.5 18.5 11 12.4 12.4 9.6 18.6z"/></svg>' }), h('span', { class: 'lbl' }, L('Führ mich durch', 'Walk me through')));
  const isl = h('div', { class: 'ai-isl', role: 'group', 'aria-label': L('Max', 'Max') },
    moreBtn, dotsBtn, attBtn, cfgBtn, mid, muteBtn, micBtn, tourBtn, sendBtn, doneBtn, stopBtn, sizeBtn, closeBtn, attIn);
  const vDesc = h('div', { class: 'ai-vdesc' });
  const voiceChips = VOICES.map(([k, l, d]) => voiceChip(k, l, d, () => { ls.set('tutor.voice', k); drawMenu(); }));
  const menu = h('div', { class: 'ai-menu', role: 'menu', hidden: true },
    h('button', { class: 'ai-mx', type: 'button', 'aria-label': L('Schließen', 'Close'), html: ico('x'), onclick: () => closeMenu() }),
    h('div', { class: 'eyebrow ai-me' }, L('Stimme', 'Voice')), h('div', { class: 'asst-vch' }, voiceChips), vDesc,
    h('button', { class: 'asst-mi ai-mi-mute', type: 'button', role: 'menuitem', onclick: () => { closeMenu(); muteBtn.click(); } }),
    h('button', { class: 'asst-mi', type: 'button', role: 'menuitem', onclick: () => { closeMenu(); newTalk(); } }, h('span', { html: ico('refresh') }), L('Neues Gespräch', 'New conversation')),
    h('button', { class: 'asst-mi ai-mi-quip', type: 'button', role: 'menuitem', onclick: () => { closeMenu(); toggleQuips(); } }),
    h('button', { class: 'asst-mi', type: 'button', role: 'menuitem', onclick: () => { closeMenu(); setAssistantEnabled(false); } }, h('span', { html: ico('x') }), L('Max ausblenden', 'Hide Max')));

  // ----- Untertitel-Karte (schwebt über der Leiste, wegwischbar) -----
  // Gespräch als einzelne Blasen, die über der Seite schweben (kein Kasten)
  let capQ = null, capA = null, capX = null, curEx = null;
  const feedList = h('div', { class: 'ai-fl' });
  const feedTog = h('button', { class: 'ai-ft', type: 'button' });
  const srLive = h('div', { class: 'sr', 'aria-live': 'polite' });
  // Handy: Verlauf/Antwortkarte standardmäßig zu – nur ein schlanker Knopf direkt über der Eingabe.
  // Auf geht sie von selbst nur, wenn du selbst gefragt hast (getippt, gesprochen, Knopf); beim Themen-Einstieg bleibt sie zu.
  const mHist = h('button', { class: 'm-hist', type: 'button', hidden: true, onclick: () => { fold(false); setFeedOpen(!feedOpen, { user: true }); } });
  function fold(v) { root.classList.toggle('m-fold', !!v); drawHist(); }
  function drawHist() {
    const f = root.classList.contains('m-fold') || !feedOpen, n = feedList.querySelectorAll(MOB.matches ? '.ai-bub:not(.auto):not(.auto-a)' : '.ai-bub:not(.auto)').length;
    mHist.hidden = !MOB.matches || !n;
    mHist.replaceChildren(h('span', { html: ico(f ? 'up' : 'down') }), f ? L('Verlauf', 'History') : L('Verlauf zu', 'Hide history'));
    placeHist();
  }
  function placeHist() {
    if (mHist.hidden && !(MOB.matches && boardMin)) return;
    const put = () => { const tops = [isl, STAGE?.slots?.composer].filter(e => e && e.isConnected).map(e => e.getBoundingClientRect()).filter(r => r.height).map(r => r.top);
      // Max' letzte Antwort steht über dem Chatfeld: Knopf darüber, nicht mitten in die Antwort
      const folded = root.classList.contains('m-fold') || !feedOpen;   // Verlauf offen: Knopf fest über dem Chatfeld, sonst wandert er mitten in den Text
      if (MOB.matches && folded && tops.length) feedList.querySelectorAll('.ai-bub').forEach(b => { if (!b.offsetParent || getComputedStyle(b).display === 'none') return; const r = b.getBoundingClientRect(); if (r.height > 10 && r.top > innerHeight * 0.3 && r.top < Math.min(...tops)) tops.push(r.top); });
      if (tops.length) { const bt = Math.max(8, Math.round(innerHeight - Math.min(...tops) + 8)) + 'px'; mHist.style.bottom = bt; root.style.setProperty('--m-hb', bt); } };
    requestAnimationFrame(put); setTimeout(put, 450);
  }
  addEventListener('resize', placeHist);
  try { new ResizeObserver(() => placeHist()).observe(isl); } catch (e) {}
  const cap = h('div', { class: 'ai-feed' }, feedList, srLive);
  // Mitlaufen nur, solange du unten bist – scrollst du hoch zum Nachlesen, springt nichts mehr; ein „↓“-Knopf holt dich zurück
  let stick = true, progScroll = 0;
  const jumpB = h('button', { class: 'ai-jump', type: 'button', hidden: true, 'aria-label': L('Zum Ende', 'Jump to latest'), html: '<svg class="ico" viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg>', onclick: () => { stick = true; jumpB.hidden = true; cap.scrollTo({ top: cap.scrollHeight, behavior: 'smooth' }); } });
  cap.appendChild(jumpB);
  cap.addEventListener('scroll', () => { if (Date.now() - progScroll < 120) return; const near = cap.scrollHeight - cap.scrollTop - cap.clientHeight < 80; stick = near; jumpB.hidden = near || cap.scrollHeight <= cap.clientHeight + 10; }, { passive: true });
  const seenBefore = !!ls.get('tutor.asst.seen');   // wer Max schon kennt, bekommt keine Begrüßung mehr
  let feedOpen = MOB.matches;   // Handy: Verlauf ist offen und geht nur zu, wenn man selbst auf „Verlauf schließen“ tippt

  const bd = h('div', { class: 'ai-bd', 'aria-hidden': 'true' });
  const bSay = h('div', { class: 'ai-bsay', 'aria-hidden': 'true' });
  // ----- Tafel direkt über der Seite -----
  const bTitle = h('b', {});
  const bCount = h('span', { class: 'cnt' });
  const bPrev = h('button', { class: 'iconbtn', type: 'button', 'aria-label': L('Vorherige Tafel', 'Previous board'), html: ico('left'), onclick: () => goBoard(-1) });
  const bNext = h('button', { class: 'iconbtn', type: 'button', 'aria-label': L('Nächste Tafel', 'Next board'), html: ico('right'), onclick: () => goBoard(1) });
  const bTour = h('button', { class: 'iconbtn ai-btour', type: 'button', hidden: true, 'aria-label': L('Max zeigt’s dir', 'Max shows you'), 'data-tip': L('Max zeigt’s dir', 'Max shows you'), html: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3.5 18.5 11 12.4 12.4 9.6 18.6z"/></svg><span class="ai-btl">' + L('Max zeigt’s dir', 'Max shows you') + '</span>', onclick: () => { const st = boardSteps(bArea.querySelector('.tafel')); if (st.length) { st.forEach(x => prefetchSpeech(x.say)); startTour(st, cfg.spk ? 'klick' : false); } } });
  const bMin = h('button', { class: 'iconbtn ai-bmin', type: 'button', 'aria-label': L('Tafel minimieren', 'Minimise board'), title: L('Minimieren – liegt dann griffbereit am Rand', 'Minimise – stays at the edge'), html: SVG.min, onclick: () => { park = true; minBoard(true); } });
  const bAsk = h('div', { class: 'ai-bask', hidden: true, role: 'alertdialog', 'aria-label': L('Tafel löschen?', 'Delete board?') },
    h('b', {}, L('Tafel löschen?', 'Delete this board?')),
    h('p', {}, L('Sie verschwindet dann auch aus deiner Bibliothek. Nur zumachen? Tipp auf ×.', 'It will also disappear from your library. Just want to close it? Tap ×.')),
    h('div', { class: 'ai-bask-r' },
      h('button', { class: 'btn sm ai-del', type: 'button', onclick: () => { askBoard(false); deleteBoard(); } }, L('Löschen', 'Delete')),
      h('button', { class: 'btn sm ai-delall', type: 'button', onclick: () => { askBoard(false); deleteAllBoards(); } }, h('span', { html: ico('trash') }), h('span', { class: 'ai-dan' })),
      h('button', { class: 'btn sm', type: 'button', onclick: () => { askBoard(false); park = true; minBoard(true); } }, h('span', { html: SVG.min }), L('Zur Seite legen', 'Put aside')),
      h('button', { class: 'btn sm ghost', type: 'button', onclick: () => askBoard(false) }, L('Abbrechen', 'Cancel'))));
  // × schließt nur – jede Tafel liegt ohnehin in der Bibliothek. Löschen gibt’s separat (Papierkorb).
  const bClose = h('button', { class: 'iconbtn ai-bclose', type: 'button', 'aria-label': L('Tafel schließen', 'Close board'), title: L('Schließen – bleibt in deiner Bibliothek', 'Close – it stays in your library'), html: ico('x'), onclick: () => { askBoard(false); stopTour(); if (!MOB.matches && boards.length) { minBoard(true); return; } closeBoard(); } });
  const bDl = h('button', { class: 'iconbtn ai-bdl', type: 'button', 'aria-label': L('Tafel herunterladen', 'Download board'), title: L('Herunterladen (PDF)', 'Download (PDF)'), html: ico('download'), onclick: () => import('./export.js').then(E => {
    const b = boards[bIdx]; if (!b) return;
    E.pick(boards.length > 1 ? [{ label: L('Diese Tafel', 'This board'), sub: 'PDF', ic: 'board', fn: () => E.boardsPdf([b]) }, { label: L(`Alle ${boards.length} Tafeln`, `All ${boards.length} boards`), sub: 'PDF', ic: 'board', fn: () => E.boardsPdf(boards, (curDoc() || S.doc)?.name) }] : [{ label: 'PDF', ic: 'file', fn: () => E.boardsPdf([b]) }]);
  }) });
  const bDel = h('button', { class: 'iconbtn ai-bdel', type: 'button', 'aria-label': L('Tafel löschen', 'Delete board'), title: L('Löschen', 'Delete'), html: ico('trash'), onclick: () => askBoard(bAsk.hidden) });
  // Handy: Zeiger, Herunterladen und Löschen wandern in ein „…“-Menü, damit der Titel Platz hat
  const bMenu = h('div', { class: 'm-bmenu', role: 'menu', hidden: true });
  const bMore = h('button', { class: 'iconbtn m-bmore', type: 'button', 'aria-label': L('Mehr', 'More'), title: L('Mehr', 'More'), 'aria-haspopup': 'menu', 'aria-expanded': 'false', html: SVG.more, onclick: e => { e.stopPropagation(); bMenuOpen(bMenu.hidden); } });
  function bMenuOpen(v) {
    bMenu.hidden = !v; bMore.setAttribute('aria-expanded', v ? 'true' : 'false');
    if (!v) return;
    const it = (ic, label, btn) => h('button', { class: 'm-bmi', type: 'button', role: 'menuitem', onclick: () => { bMenuOpen(false); btn.click(); } }, h('span', { html: ic }), label);
    bMenu.replaceChildren(...[
      bTour.hidden ? null : it('<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3.5 18.5 11 12.4 12.4 9.6 18.6z"/></svg>', L('Mit dem Cursor erklären', 'Explain with the cursor'), bTour),
      it(ico('download'), L('Herunterladen (PDF)', 'Download (PDF)'), bDl),
      it(ico('trash'), L('Tafel löschen', 'Delete board'), bDel)].filter(Boolean));
  }
  document.addEventListener('click', e => { if (!bMenu.hidden && !e.target.closest('.m-bmenu, .m-bmore')) bMenuOpen(false); });
  function drawBMore() { bMenuOpen(false); }
  // Vollbild: Tafel über den ganzen Bildschirm (Fullscreen-API, sonst – z. B. iPhone – per CSS)
  const FS_IN = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>';
  const FS_OUT = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>';
  const bFs = h('button', { class: 'iconbtn m-bfs', type: 'button', 'aria-label': L('Vollbild', 'Fullscreen'), title: L('Vollbild', 'Fullscreen'), html: FS_IN, onclick: () => setFs(!board.classList.contains('m-fs')) });
  function setFs(v) {
    v = !!v; const was = board.classList.contains('m-fs');
    if (v === was) return;
    // Beim Rausgehen genau dorthin zurück, wo man vorher war (Seite, Tafel, Chat)
    const scrollers = () => [...new Set([document.scrollingElement, bArea, ...[...document.querySelectorAll('body *')].filter(e => e.scrollTop > 0 || e.scrollLeft > 0)])].filter(Boolean);
    if (v) fsPos = scrollers().map(e => [e, e.scrollTop, e.scrollLeft]);
    board.classList.toggle('m-fs', v); root.classList.toggle('m-fsr', v); document.documentElement.classList.toggle('m-fsdoc', v);
    bFs.innerHTML = v ? FS_OUT : FS_IN;
    const lb = v ? L('Vollbild beenden', 'Exit fullscreen') : L('Vollbild', 'Fullscreen'); bFs.setAttribute('aria-label', lb); bFs.title = lb;
    try {
      if (v && board.requestFullscreen && !document.fullscreenElement) board.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
      else if (!v && document.fullscreenElement === board) document.exitFullscreen().catch(() => {});
    } catch (e) {}
    // Formeln und Tabellen an die neue Breite anpassen
    const refit = () => { try { window.dispatchEvent(new Event('resize')); } catch (e) {} const t = bArea.querySelector('.tafel'); if (t) tableHints(t); };
    requestAnimationFrame(refit); setTimeout(refit, 350);
    if (!v && fsPos) { const pos = fsPos; fsPos = null; const back = () => pos.forEach(([e, t, l]) => { e.scrollTop = t; e.scrollLeft = l; }); requestAnimationFrame(back); [120, 400, 800].forEach(ms => setTimeout(back, ms)); }
  }
  let fsPos = null;
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && board.classList.contains('m-fs')) setFs(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && board.classList.contains('m-fs') && !document.fullscreenElement) setFs(false); });
  // Laptop: derselbe Knopf unten links auf der Tafel (nur Einstiegs-Tafeln)
  const dCards = h('button', { class: 'm-pb m-pcards m-dcards', type: 'button', onclick: () => pCards.click() },
    h('span', { class: 'm-pbi', html: ico('cards') }),
    h('span', { class: 'm-pbt' }, h('b', { class: 'm-pbl' }, L('Karteikarten erstellen', 'Make flashcards')), h('small', {}, L('Die BWL-Basics müssen sitzen.', 'Lock in the basics.'))));
  const bArea = h('div', { class: 'ai-ba dots' });
  const bGrab = h('div', { class: 'ai-grab', 'aria-hidden': 'true' }, h('i'));
  const board = h('section', { class: 'ai-board', role: 'region', 'aria-label': L('Max’ Tafel', 'Max’s board') },
    bGrab, h('div', { class: 'ai-bh' }, h('span', { html: ico('board') }), bTitle, bPrev, bCount, bNext, bTour, bDl, bDel, bFs, bMore, bMin, bClose), bMenu, bAsk, bArea, bSay);
  const bTab = h('button', { class: 'ai-btab', type: 'button', 'aria-label': L('Tafel aufklappen', 'Open board') }, h('span', { html: ico('board') }), h('span', { class: 'm-btl' }, L('Tafel öffnen', 'Open board')), h('span', { class: 'm-btm' }, L('Zurück zur Tafel', 'Back to the board')),
    h('span', { class: 'ai-btx', role: 'button', tabindex: '0', 'aria-label': L('Schließen – bleibt in deiner Bibliothek', 'Close – stays in your library'), title: L('Schließen – bleibt in deiner Bibliothek', 'Close – stays in your library'), html: ico('x'), onclick: e => { e.stopPropagation(); closeBoard(); toast(L('Tafel liegt in deiner Bibliothek.', 'The board is in your library.'), 2400); } }));
  let park = false;   // nur wer selbst auf „–“ tippt, parkt die Tafel am Rand – sonst wird sie geschlossen (liegt in der Bibliothek)
  // ---------- Handy: die Tafel ist die Seite ----------
  // Rechts unten Max (öffnet den Chat), daneben drei grüne Knöpfe: Quiz, Beispiel, passender Trainer
  const pFace = h('span', { class: 'm-pmf' });
  const pMax = h('button', { class: 'm-pmax', type: 'button', 'aria-label': L('Mit Max chatten', 'Chat with Max'), title: L('Frag Max', 'Ask Max'), onclick: () => pChat(!root.classList.contains('m-pchat')) }, pFace, h('span', { class: 'm-pmx', html: ico('x') }));
  // Ein Knopf neben Max: Karteikarten zum Thema – werden sofort erstellt, die erste ist gleich zu sehen
  let pCardsBusy = false;
  const pCards = h('button', { class: 'm-pb m-pcards', type: 'button', onclick: async () => { const c = entryCtx(); if (!c || pCardsBusy) return; if (!await guestOk(L('Karteikarten freischalten', 'Unlock flashcards'), 'Karteikarten')) return; pCardsBusy = true; pCards.classList.add('busy'); try { await cardsFromBoard(c.b, c.topic); } finally { pCardsBusy = false; pCards.classList.remove('busy'); } } },
    h('span', { class: 'm-pbi', html: ico('cards') }),
    h('span', { class: 'm-pbt' }, h('b', { class: 'm-pbl' }, L('Karteikarten erstellen', 'Make flashcards')), h('small', {}, L('Die BWL-Basics müssen sitzen.', 'Lock in the basics.'))),
    h('span', { class: 'm-pbs' }, L('Karteikarten', 'Flashcards')));
  const pBtns = h('div', { class: 'm-pbtns' }, pCards);
  // Gedankenblase neben dem kleinen Max (Kommentare beim Scrollen, Gedanken beim Bauen)
  const pBub = h('div', { class: 'm-pbub', role: 'status', 'aria-live': 'polite', hidden: true });
  const pDim = h('div', { class: 'm-pdim', 'aria-hidden': 'true', onclick: () => pChat(false) });
  let pBubT = 0, pThinkT = 0;
  function pSay(text, ms = 4000) {
    if (!pageOn || !text || adsLanding()) return;
    clearTimeout(pBubT); pBub.textContent = text; pBub.hidden = false;
    pBub.classList.remove('in'); void pBub.offsetWidth; pBub.classList.add('in');
    if (ms) pBubT = setTimeout(() => { if (!pThinkT) pBub.hidden = true; }, ms);
  }
  function pThink(lines) {
    clearInterval(pThinkT); pThinkT = 0;
    if (!lines) { pBub.hidden = true; return; }
    let k = 0; pSay(lines[k++], 0);
    pThinkT = setInterval(() => pSay(lines[k++ % lines.length], 0), 2800);
  }
  const pBusy = () => root.classList.contains('m-pchat') || !!pThinkT || [...document.querySelectorAll('.bmc:not(.out), .mtip2:not(.out)')].some(e => e.getClientRects().length);
  // Kurzer Themenname (für „Bilanz üben“) und Wortstamm (für „Dein Bilanz-Quiz“)
  const NAME = { bilanz: ['Bilanz', 'Bilanz'], buchungssatz: ['Buchungssätze', 'Buchungssatz'], kapitalwert: ['Kapitalwert', 'Kapitalwert'], deckungsbeitrag: ['Deckungsbeitrag', 'Deckungsbeitrags'], 'break-even': ['Break-even', 'Break-even'], guv: ['GuV', 'GuV'], swot: ['SWOT', 'SWOT'], abschreibung: ['Abschreibung', 'Abschreibungs'], 'marketing-mix': ['Marketing-Mix', 'Marketing-Mix'], zuschlagskalkulation: ['Zuschlagskalkulation', 'Kalkulations'], bwl: ['BWL', 'BWL'] };
  function topicOf(b, tr) {
    if (b.slug && NAME[b.slug]) return NAME[b.slug];
    if (b.slug && THEMEN[b.slug]) { const n = THEMEN[b.slug][0]; return [n, /\s/.test(n) ? '' : n]; }
    if (tr) { const n = tr[1].replace(/\s+üben$/, '').replace(/^Practi[cs]e\s+/, ''); return [n, /\s/.test(n) ? '' : n.replace(/sätze$/, 'satz')]; }
    const n = String(b.title || '').split(/\s[–—-]\s|:/)[0].trim().slice(0, 32); return [n, ''];
  }
  const SITZT = { bilanz: 'Die Bilanz muss sitzen.', buchungssatz: 'Buchungssätze müssen sitzen.', kapitalwert: 'Der Kapitalwert muss sitzen.', deckungsbeitrag: 'Der Deckungsbeitrag muss sitzen.', 'break-even': 'Der Break-even muss sitzen.', guv: 'Die GuV muss sitzen.', swot: 'Die SWOT-Analyse muss sitzen.', abschreibung: 'Abschreibungen müssen sitzen.', 'marketing-mix': 'Der Marketing-Mix muss sitzen.', zuschlagskalkulation: 'Die Zuschlagskalkulation muss sitzen.', bwl: 'Die BWL-Basics müssen sitzen.', kostenrechnung: 'Die Kostenrechnung muss sitzen.', zinsfuss: 'Der interne Zinsfuß muss sitzen.', amortisation: 'Die Amortisation muss sitzen.', 'optimale-bestellmenge': 'Die Andler-Formel muss sitzen.', 'abc-analyse': 'Die ABC-Analyse muss sitzen.', porter: 'Die Five Forces müssen sitzen.', 'bcg-matrix': 'Die BCG-Matrix muss sitzen.', preiselastizitaet: 'Die Preiselastizität muss sitzen.', rechtsformen: 'Die Rechtsformen müssen sitzen.', rentabilitaet: 'Die Rentabilität muss sitzen.', 'aktiva-passiva': 'Aktiva und Passiva müssen sitzen.', eroeffnungsbilanz: 'Die Bilanz muss sitzen.', bilanzanalyse: 'Die Bilanzanalyse muss sitzen.', 'swot-beispiel': 'Die SWOT-Analyse muss sitzen.', 'swot-matrix': 'Die SWOT-Matrix muss sitzen.', 'swot-vorlage': 'Die SWOT-Analyse muss sitzen.', opportunitaetskosten: 'Opportunitätskosten müssen sitzen.', 'balanced-scorecard': 'Die Balanced Scorecard muss sitzen.', produktlebenszyklus: 'Der Produktlebenszyklus muss sitzen.', 'ansoff-matrix': 'Die Ansoff-Matrix muss sitzen.', fuehrungsstile: 'Die Führungsstile müssen sitzen.' };
  const sitzt = c => EN ? `Lock in ${c.topic}.` : SITZT[c.slug] || (c.topic ? `${c.topic} – das muss sitzen.` : 'Die BWL-Basics müssen sitzen.');
  const entryNotes = [];
  function entryCtx() {
    const b = boards[bIdx], t = bArea.querySelector('.tafel'); if (!b || !t || building) return null;
    const tr = trainerFor(b.title + ' ' + (b.slug || '') + ' ' + buildTitle), [topic, stem] = topicOf(b, tr);
    return { t, b, slug: b.slug || '', topic, stem, trainer: tr ? tr[0] : '', scroller: bArea, say: pSay, think: pThink, note: n => { entryNotes.push(n); if (entryNotes.length > 6) entryNotes.shift(); }, busy: pBusy, back: () => backTo(b), speak: t => sayStep(t), practice: f => askPractice(f), exam: f => askExam(f), ask: q => { setOpen(true); submit(q, {}); } };
  }
  function drawPage(b) {
    const c = b ? entryCtx() : null;
    // Unterzeile passend zum Thema der Anzeige: „Die Bilanz muss sitzen.“
    const sub = c ? sitzt(c) : L('Die BWL-Basics müssen sitzen.', 'Lock in the basics.');
    [pCards, dCards].forEach(x => { const e = x.querySelector('small'); if (e) e.textContent = sub; });
    pBtns.classList.remove('m-small');
  }
  // Kleiner Max-Chat über der Seite – man bleibt auf der Seite
  function pChat(v) {
    v = !!v && pageOn;
    root.classList.toggle('m-pchat', v);
    if (v) { pThink(null); fold(false); if (feedOpen) setFeedOpen(false, { instant: true }); capScroll(); setTimeout(() => { try { inp.focus({ preventScroll: true }); } catch (e) {} }, 60); }
    else { try { inp.blur(); } catch (e) {} }
  }
  // Chat öffnen (Tafel bleibt griffbereit: „Zurück zur Tafel“)
  function toChat(quietly) { if (boardOpen && !boardMin) minBoard(true, true); fold(false); if (!quietly) setFeedOpen(true); }
  function bootDone() { document.documentElement.classList.remove('m-eboot'); }
  let pageOn = false;
  function syncPage() {
    const v = MOB.matches && boardOpen && !boardMin;
    if (v) { const tb = document.querySelector('.topbar'); const r = tb && tb.getClientRects().length ? tb.getBoundingClientRect() : null; root.style.setProperty('--m-top', Math.max(0, Math.round(r ? r.bottom : 0)) + 'px'); }
    root.classList.toggle('m-page', v); document.documentElement.classList.toggle('m-boardpage', v);
    if (!v) { root.classList.remove('m-pchat'); pThink(null); }
    if (v !== pageOn) { pageOn = v; setTimeout(syncRet, 0); const t = bArea.querySelector('.tafel'); requestAnimationFrame(() => { try { window.dispatchEvent(new Event('resize')); } catch (e) {} if (t) tableHints(t); }); }
  }
  // ---------- Zurück zur Themenseite (Handy) ----------
  // Wer die Seite verlässt (Tutor, Lernen, Fächer …), sieht oben rechts „Zurück zu Bilanz ✕“ – ein Tipp und man ist genau dort, wo man war.
  const mRet = h('button', { class: 'm-ret', type: 'button', hidden: true, onclick: () => backToPage() }, h('span', { class: 'm-retl' }), h('span', { class: 'm-retx', html: ico('x') }));
  document.body.appendChild(mRet);
  let retIdx = -1;
  function retLabel() { const b = boards[retIdx]; if (!b) return ''; const tr = trainerFor(b.title + ' ' + (b.slug || '')); return topicOf(b, tr)[0] || L('Tafel', 'board'); }
  function syncRet() {
    if (pageOn) retIdx = bIdx;
    const show = MOB.matches && !pageOn && !/^#\/app\/tutor/.test(location.hash) && retIdx >= 0 && !!boards[retIdx] && !document.documentElement.classList.contains('m-rlock') && !root.classList.contains('m-pchat');
    mRet.hidden = !show;
    if (show) { mRet.querySelector('.m-retl').textContent = L('Zurück zu ', 'Back to ') + retLabel(); const tb = document.querySelector('.topbar'); const r = tb && tb.getClientRects().length ? tb.getBoundingClientRect() : null; mRet.style.top = Math.max(8, Math.round((r ? r.bottom : 0) + 8)) + 'px'; }
  }
  // Zurück zu genau dieser Tafel (Knopf oben rechts nach Quiz/Übung im Hintergrund) – ohne sie neu zu zeichnen, wenn sie noch dran ist
  function backTo(b) {
    const go = () => { const i = boards.indexOf(b); if (i >= 0 && i !== bIdx) { bIdx = i; try { drawBoard(false); } catch (e) {} } openBoard(); try { syncPage(); syncRet(); } catch (e) {} };
    if (!/^#\/app\/tutor/.test(location.hash)) { location.hash = '#/app/tutor'; setTimeout(go, 260); } else go();
  }
  function backToPage() {
    if (retIdx < 0 || !boards[retIdx]) return false;
    const open1 = () => { if (bIdx !== retIdx) { bIdx = retIdx; try { drawBoard(false); } catch (e) {} } openBoard(); syncPage(); syncRet(); };
    if (!/^#\/app\/tutor/.test(location.hash)) { location.hash = '#/app/tutor'; setTimeout(open1, 260); } else open1();
    return true;
  }
  addEventListener('bm:back-to-page', e => { if (MOB.matches && backToPage()) e.preventDefault(); });
  addEventListener('hashchange', () => setTimeout(syncRet, 30));
  // „Tutor“ oben links auf der Themenseite: Seite zur Seite legen, Tutor-Raum zeigen (für Gäste mit Anmeldung) – X bringt zurück
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('[data-tn="tutor"]'); if (!a || !MOB.matches || !pageOn) return;
    e.preventDefault(); retIdx = bIdx; minBoard(true, true); syncPage(); syncRet();
    import('./roomlock.js').then(m => m.lockRoom()).catch(() => {});
  }, true);

  // Beim Runterscrollen werden die Knöpfe klein, beim Hochscrollen und am Ende wieder groß
  let pLast = 0;
  bArea.addEventListener('scroll', () => {
    if (!pageOn) return;
    const y = bArea.scrollTop, end = bArea.scrollHeight - bArea.clientHeight - y < 80;
    if (end || y < 60) pBtns.classList.remove('m-small');
    else if (y > pLast + 6) pBtns.classList.add('m-small');
    else if (y < pLast - 6) pBtns.classList.remove('m-small');
    pLast = y;
  }, { passive: true });

  const chip = h('button', { class: 'asst-back', type: 'button' }, h('span', { class: 'asst-cf' }), L('Max zurückholen', 'Bring Max back'));
  const quip = h('div', { class: 'asst-quip', role: 'status', hidden: true });
  const ctxm = h('div', { class: 'asst-ctx', role: 'menu', hidden: true });
  const root = h('div', { class: 'asst' + (ls.get('tutor.asst.seen') ? ' seen' : '') + '', 'data-state': 'idle' }, fsBg, bd, board, bTab, cap, feedTog, mHist, isl, menu, quip, ctxm, bub, pDim, pBtns, pBub, pMax);
  drawSize();
  // Laptop: Karteikarten-Knopf oben in der Leiste über der Tafel (neben Einstellungen) – nur bei offener Einstiegs-Tafel
  const syncDCards = () => {
    const on = !MOB.matches && root.classList.contains('m-entryb') && !root.classList.contains('m-bld') && root.classList.contains('has-board') && !root.classList.contains('board-min');
    document.documentElement.classList.toggle('bm-entryb', on);
    if (!on) return;
    const bar = document.querySelector('.room .rm-bar');
    if (bar && dCards.parentNode !== bar) bar.insertBefore(dCards, bar.querySelector('.rm-old') || bar.querySelector('.rm-gear'));
  };
  new MutationObserver(syncDCards).observe(root, { attributes: true, attributeFilter: ['class'] });
  addEventListener('hashchange', () => setTimeout(syncDCards, 80));
  document.body.appendChild(root);
  const bf = face(bubFace, { sleepy: true }), fc = face(fEl, { follow: false }); face(pFace, { sleepy: true });
  MOB.addEventListener?.('change', () => syncPage());
  addEventListener('resize', () => { if (pageOn) { const tb = document.querySelector('.topbar'); if (tb) root.style.setProperty('--m-top', Math.round(tb.getBoundingClientRect().bottom) + 'px'); } });

  // ---------- Sichtbarkeit ----------
  function applyEnabled(announce) {
    const on = isAssistantEnabled() || !!STAGE;
    root.classList.toggle('off', !on);
    if (!on) { stopAll(true); setOpen(false); closeBoard(); }
    if (announce && !on) {
      document.querySelector('.asst-back')?.remove();
      document.body.appendChild(chip);
      face(chip.querySelector('.asst-cf'), { follow: false });
      clearTimeout(chip._t); chip._t = setTimeout(() => { chip.classList.add('out'); setTimeout(() => chip.remove(), 300); }, 8000);
    } else if (on) chip.remove();
  }
  chip.addEventListener('click', () => { chip.remove(); setAssistantEnabled(true); toast(L('Bin wieder da.', 'I’m back.')); });

  const coverCheck = () => {
    const covered = !!document.querySelector('body > .voice, body > .modal-bg, .mindmap.mm-full');
    const r = route();
    const side = document.querySelector('#app .app.sideopen');
    const land = !r.tab && !document.getElementById('landing')?.classList.contains('hidden');
    // erst messen, dann Klassen setzen (sonst muss der Browser bei jedem Bereichswechsel zweimal das Layout rechnen)
    const sb = document.querySelector('#app:not(.hidden) .side');
    const sr = sb ? sb.getBoundingClientRect() : null;
    // nur bei Änderung schreiben: coverCheck läuft bei jedem Scrollen – jedes Setzen der Klasse weckte sonst Beobachter (Dock) und ließ neu messen
    const tg = (c, v) => { if (root.classList.contains(c) !== !!v) root.classList.toggle(c, !!v); };
    tg('land', land); tg('landtop', land && scrollY < 140); tg('covered', covered); tg('nobub', !!side);
    // Insel & Untertitel mittig über dem Inhalt (ohne Seitenleiste)
    const slv = sr && sr.left >= 0 && sr.width > 0 && innerWidth > 760 ? Math.round(sr.right) + 'px' : '0px';
    if (root.style.getPropertyValue('--sl') !== slv) root.style.setProperty('--sl', slv);
  };
  let ccRaf = 0;
  const coverSoon = () => { if (!ccRaf) ccRaf = requestAnimationFrame(() => { ccRaf = 0; coverCheck(); }); };
  new MutationObserver(coverSoon).observe(document.body, { childList: true });
  new MutationObserver(coverSoon).observe(host, { attributes: true, attributeFilter: ['class'], subtree: true });
  addEventListener('scroll', coverSoon, { passive: true });
  addEventListener('hashchange', coverSoon);
  addEventListener('hashchange', () => setTimeout(placeBub, 0));

  // ---------- Kopf verschieben ----------
  const vw = () => document.documentElement.clientWidth, vh = () => innerHeight;
  function placeBub() {
    const p = cfg.bub || { r: 18, b: 18 };
    // Auf dem Handy liegt unten die Navigationsleiste – der Kopf sitzt darüber
    const bb = document.documentElement.classList.contains('has-bbar') && !document.getElementById('app')?.classList.contains('hidden') && matchMedia('(max-width: 720px)').matches ? 64 : 0;
    const r = clamp(p.r, 6, vw() - BUB() - 6), b = clamp(p.b, 6, vh() - BUB() - 6 - bb) + bb;
    bub.style.right = r + 'px'; bub.style.bottom = `calc(${b}px + env(safe-area-inset-bottom, 0px))`;
    root.style.setProperty('--qr', r + 'px'); root.style.setProperty('--qb', b + 'px');
    return { r, b };
  }
  addEventListener('resize', () => { placeBub(); coverCheck(); });
  function dragger(el, { start, move, end, threshold = 4 }) {
    el.addEventListener('pointerdown', e => {
      const t = e.target.closest('button, textarea, input, a, .ai-menu');
      if (e.button !== 0 || (t && t !== el)) return;
      if (start && start(e) === false) return;
      const sx = e.clientX, sy = e.clientY; let moved = false, lx = sx, ly = sy;
      const mv = ev => {
        lx = ev.clientX; ly = ev.clientY;
        const dx = ev.clientX - sx, dy = ev.clientY - sy;
        if (!moved && Math.hypot(dx, dy) < threshold) return;
        if (!moved) { moved = true; root.classList.add('dragging'); try { getSelection().removeAllRanges(); } catch (x) {} }
        ev.preventDefault(); move(dx, dy, ev);
      };
      const up = ev => {
        removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
        root.classList.remove('dragging');
        if (ev.type === 'pointercancel') { end && end(false, ev, 0, 0); return; }
        end && end(moved, ev, lx - sx, ly - sy);
      };
      addEventListener('pointermove', mv, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    });
  }
  let bubStart = null, justDragged = false;
  dragger(bub, {
    start: () => { bubStart = placeBub(); },
    move: (dx, dy) => {
      const r = clamp(bubStart.r - dx, 6, vw() - BUB() - 6), b = clamp(bubStart.b - dy, 6, vh() - BUB() - 6);
      bub.style.right = r + 'px'; bub.style.bottom = b + 'px'; cfg.bub = { r, b };
    },
    end: moved => { if (moved) { justDragged = true; setTimeout(() => { justDragged = false; }, 50); saveCfg(); placeBub(); } },
  });
  let closedAt = 0;
  bub.addEventListener('click', e => {
    if (justDragged || Date.now() - closedAt < 500) return;
    if (e.target.closest('.asst-x')) { e.stopPropagation(); setAssistantEnabled(false); return; }
    if (e.target.closest('.asst-bs') && state !== 'idle') { e.stopPropagation(); stopAll(); return; }
    setOpen(true);
  });

  // Blasen zur Seite wischen = ausblenden (kommen mit der nächsten Frage wieder)
  dragger(feedList, {
    threshold: 10,
    start: e => { if (feedOpen || e.target.closest('.ai-x button, .ai-x a') || !e.target.closest('.ai-bub')) return false; feedList.style.transition = 'none'; },
    move: (dx, dy) => { if (Math.abs(dy) > Math.abs(dx) / 2) return; feedList.style.transform = `translateX(${dx}px)`; feedList.style.opacity = String(1 - Math.min(.85, Math.abs(dx) / 220)); },
    end: (moved, ev, dx, dy) => {
      feedList.style.transition = ''; feedList.style.transform = ''; feedList.style.opacity = '';
      if (moved) { feedList._sw = Date.now(); }
      if (moved && !feedOpen && Math.abs(dx) > 110 && Math.abs(dx) > Math.abs(dy) * 2) dismissCap();
    },
  });
  feedTog.addEventListener('click', () => setFeedOpen(!feedOpen));
  // Tafel am Handy nach unten wegwischen = einklappen
  dragger(bGrab, {
    threshold: 4,
    start: () => { board.style.transition = 'none'; },
    move: (dx, dy) => { board.style.transform = `translateY(${Math.max(0, dy)}px)`; },
    end: (moved, ev, dx, dy) => { board.style.transition = ''; board.style.transform = ''; if (moved && dy > 80) minBoard(true); },
  });
  bTab.addEventListener('click', () => minBoard(false));

  // ---------- Öffnen / Einklappen ----------
  // Schließen: Insel, Verlauf und Tafel ziehen sich sauber in den Kopf rechts zurück (ohne Überschwingen)
  let closing = null;
  // „Klick mich“-Hinweis: kommt zügig, bleibt ein paar Sekunden, lässt sich wegklicken,
  // und kommt wieder, solange Max noch nie benutzt wurde
  let tipOff = false, tipVisSince = 0, tipNext = 0, tipHideT = 0, tipN = 0;
  const tipX = bub.querySelector('.tip-x');
  const hideTip = () => { clearTimeout(tipHideT); root.classList.remove('tip-on'); };
  tipX.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); tipOff = true; hideTip(); try { const sn = ls.get('tutor.tour.seen', {}) || {}; sn._used = 1; ls.set('tutor.tour.seen', sn); } catch (x) {} });
  tipX.addEventListener('pointerdown', e => e.stopPropagation());
  const tipTx = bub.querySelector('.asst-tip > span');
  const inApp = () => { const r = route(); return !!r.tab && r.tab !== 'room'; };
  // „Klick mich – ich führ dich durch“ nur beim ersten Besuch einer Seite (danach steht der Knopf im Chat)
  let tipKey = null;
  const tourKey = () => { const r = route(); if (r.tab === 'page') return r.page + (r.arg ? ':' + r.arg : ''); if (r.tab === 'trainer') return 'trainer:' + (r.trainer || ''); if (r.docId) return 'doc:' + r.tab; return r.tab || ''; };
  addEventListener('hashchange', () => { tipOff = false; tipKey = null; drawButtons(); setTimeout(drawButtons, 120); });
  bub.querySelector('.asst-tip').addEventListener('click', e => { if (e.target.closest('.tip-x') || !inApp()) return; e.preventDefault(); e.stopPropagation(); hideTip(); try { const sn = ls.get('tutor.tour.seen', {}) || {}; sn._used = 1; ls.set('tutor.tour.seen', sn); } catch (x) {} pageTour(); });
  addEventListener('scroll', () => { if (root.classList.contains('tip-on') && root.classList.contains('tip-tour')) { hideTip(); tipOff = true; } }, { capture: true, passive: true });   // wer scrollt, hat sich orientiert
  setInterval(() => {
    const app = inApp();
    if (tipOff || (!app && ls.get('tutor.asst.seen'))) { if (root.classList.contains('tip-on')) hideTip(); return; }
    if (document.querySelector('#view .h5')) { if (root.classList.contains('tip-on')) hideTip(); return; }   // Heute: Max redet nur oben, unten rechts keine Hinweise
    const vis = !open && !document.hidden && isAssistantEnabled() && !STAGE && !tourActive() && !['landtop', 'covered', 'nobub', 'quipping', 'dragging', 'off'].some(c => root.classList.contains(c));
    if (!vis) { tipVisSince = 0; if (root.classList.contains('tip-on')) hideTip(); return; }
    const now = Date.now();
    if (!tipVisSince) tipVisSince = now;
    // In der App: dauerhaft „Klick mich – ich führ dich durch“
    if (app && (learningNow() || MOB.matches)) { if (root.classList.contains('tip-on')) hideTip(); return; }   // mitten im Lernen und am Handy: keine Führung (nur Laptop)
    if (app) {
      const k = tourKey(), seen = ls.get('tutor.tour.seen', {}) || {};
      if (location.hash.startsWith('#/app/zahlen')) { if (root.classList.contains('tip-on')) hideTip(); return; }   // Bens Zahlen: keine Führung
      if (tipKey !== k) {
        // Nur ganz am Anfang: auf höchstens zwei Seiten insgesamt, danach nie wieder (der Knopf steht im Chat)
        if (seen[k] || Object.keys(seen).length >= 2 || seen._used) { if (root.classList.contains('tip-on')) hideTip(); return; }
        if (now - tipVisSince < 900) return;
        tipKey = k; seen[k] = 1; ls.set('tutor.tour.seen', seen);
      }
      if (!root.classList.contains('tip-tour')) root.classList.add('tip-tour');   // läuft alle 0,4 s: nur bei Änderung schreiben
      { const t = L('Klick mich – ich führ dich durch', 'Tap me – I’ll walk you through'); if (tipTx.textContent !== t) tipTx.textContent = t; }
      if (!root.classList.contains('tip-on') && now - tipVisSince >= 900) { root.classList.add('tip-on'); clearTimeout(tipHideT); tipHideT = setTimeout(() => { hideTip(); tipOff = true; }, 8000); }   // nach 8 s weg – deckt sonst Inhalt zu
      return;
    }
    if (root.classList.contains('tip-tour')) root.classList.remove('tip-tour');
    { const t = L('Klick mich – ich helf dir', 'Tap me – I’ll help you'); if (tipTx.textContent !== t) tipTx.textContent = t; }
    if (!root.classList.contains('tip-on') && now - tipVisSince >= 1500 && now >= tipNext) {
      root.classList.add('tip-on'); tipN++; tipNext = tipN >= 3 ? Infinity : now + 9000 + 45000;   // höchstens 3× pro Besuch
      clearTimeout(tipHideT); tipHideT = setTimeout(hideTip, 9000);
    }
  }, 400);
  function closeAnimated() {
    if (closing || STAGE) return;
    // Handy mit offener Tastatur: erst Tastatur weg, dann sauber einziehen (sonst springt alles mitten in der Animation)
    if (MOB.matches && document.activeElement === inp) {
      document.activeElement.blur(); closing = []; setTimeout(() => { closing = null; if (open) closeAnimated(); }, 320); return;
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setOpen(false); return; }
    // Spiegelbild vom Öffnen: Inhalte der Leiste gehen nacheinander raus, dann sinkt die Leiste weich weg,
    // Blasen und Tafel gleiten nach unten und blenden aus. Nur Transform + Deckkraft, keine Effekte umschalten.
    const ease = 'cubic-bezier(.4,0,.2,1)';
    const anims = [];
    const items = [closeBtn, micBtn, doneBtn, stopBtn, sendBtn, muteBtn, mid, dotsBtn, moreBtn].filter(e => !e.hidden && e.getClientRects().length);
    items.forEach((e, i) => anims.push(e.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(6px) scale(.96)' }], { duration: 180, delay: Math.min(i, 5) * 16, easing: ease, fill: 'forwards' })));
    const t0 = 70;   // Leiste geht fast gleichzeitig mit ihrem Inhalt – keine leere Hülle, die stehen bleibt
    anims.push(isl.animate([{ opacity: 1, transform: 'translateX(-50%)' }, { opacity: 0, transform: 'translate(-50%, 14px) scale(.94)' }], { duration: 260, delay: t0, easing: ease, fill: 'forwards' }));
    [cap, feedTog].filter(e => e.getClientRects().length).forEach(e => anims.push(e.animate([{ opacity: 1, translate: '0 0' }, { opacity: 0, translate: '0 16px' }], { duration: 280, delay: 20, easing: ease, fill: 'forwards' })));
    if (boardOpen && !boardMin && board.getClientRects().length) anims.push(board.animate([{ opacity: 1, translate: '0 0', scale: '1' }, { opacity: 0, translate: '0 18px', scale: '.97' }], { duration: 300, easing: ease, fill: 'forwards' }));
    anims.push(bd.animate([{ opacity: getComputedStyle(bd).opacity }, { opacity: 0 }], { duration: 300, easing: 'ease', fill: 'forwards' }));
    closing = anims;
    Promise.all(anims.map(a => a.finished.catch(() => {}))).then(() => {
      if (closing !== anims) return;
      closing = null; setOpen(false);
      requestAnimationFrame(() => anims.forEach(a => a.cancel()));
    });
  }
  function setOpen(v, { listen = false } = {}) {
    if (v && !isAssistantEnabled() && !STAGE) return;
    if (closing) { const a = closing; closing = null; a.forEach(x => x.cancel()); if (!v) return; }
    if (v === open) { if (v && listen && state === 'idle') startListen(); return; }
    open = !!v;
    root.classList.toggle('open', open);
    syncLock();
    closeMenu();
    if (open) {
      unread(false); try { window.BM && window.BM.track('Max geöffnet'); } catch (e) {}
      if (!STAGE) isl.animate([{ opacity: 0, transform: 'translate(-50%, 14px) scale(.92)' }, { opacity: 1, transform: 'translateX(-50%)' }], { duration: 320, easing: 'cubic-bezier(.16,1,.3,1)' });
      if (!ls.get('tutor.asst.seen')) { ls.set('tutor.asst.seen', 1); root.classList.add('seen'); }
      hideQuipNow(); ctxm.hidden = true;   // Blase sofort weg, sobald man mit Max schreiben will
      if (STAGE) ls.set('tutor.asst.greeted', 1); else greet(listen);
      if (feedList.children.length) showCap();
      capScroll();
      if (listen) startListen(); else setState(state);
      if (!MOB.matches && !listen) setTimeout(() => { if (open && state === 'idle') inp.focus({ preventScroll: true }); }, 60);
    } else {
      setTyping(false); closedAt = Date.now();
      if (feedOpen) setFeedOpen(false, { instant: true });   // nächstes Öffnen: Verlauf wieder zu
      if (state === 'listen') stopListen('stop');
      if (document.activeElement && isl.contains(document.activeElement)) document.activeElement.blur();
    }
  }
  closeBtn.addEventListener('click', () => closeAnimated());
  document.addEventListener('keydown', e => {
    if (!open || root.classList.contains('off')) return;
    if (e.key === 'Escape') {
      if (document.querySelector('body > .modal-bg, body > .voice, .mindmap.mm-full')) return;
      if (!menu.hidden) { closeMenu(); return; }
      e.preventDefault();
      if (state === 'listen') { stopListen('stop'); return; }
      if (STAGE) { if (document.activeElement === inp) inp.blur(); return; }
      closeAnimated(); return;
    }
    // Laptop: einfach lostippen
    const a = document.activeElement;
    if (!typing && state === 'idle' && e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey && (!a || a === document.body || root.contains(a)) && !document.querySelector('body > .modal-bg')) {
      if (state === 'listen') stopListen('stop');
      setTyping(true);
    }
  });

  // ---------- Tippen ----------
  function setTyping(v) {
    if (v) { listenTok++; if (state === 'listen') stopListen('stop'); inp.focus({ preventScroll: true }); }
    else inp.blur();
  }
  inp.addEventListener('focus', () => { typing = true; if (state === 'listen') stopListen('stop'); });
  inp.addEventListener('blur', () => { typing = false; });
  // Max hört zu: beim Tippen schaut er aufs Eingabefeld (wie ein echtes Gegenüber)
  let lookT = 0;
  const lookAtInput = () => { const now = Date.now(); if (now - lookT < 500) return; lookT = now; const r = inp.getBoundingClientRect(); document.querySelectorAll('.face').forEach(e => { const f = e.__face; if (!f || !e.getClientRects().length || f.state === 'talk' || f.state === 'think') return; const b = e.getBoundingClientRect(); const dx = (r.left + r.width / 2) - (b.left + b.width / 2), dy = (r.top + r.height / 2) - (b.top + b.height / 2); const d = Math.hypot(dx, dy) || 1; f.lookAt(dx / d * 40, dy / d * 24, 1600); }); };
  // Höchstens 200 Wörter pro Nachricht – längere Texte gehören als Dokument rein
  const MAXW = 200;
  const kappen = () => { const m = inp.value.match(/\S+/g); if (!m || m.length <= MAXW) return; let n = 0; const re = /\S+/g; let x, end = inp.value.length; while ((x = re.exec(inp.value))) { if (++n === MAXW) { end = x.index + x[0].length; break; } } inp.value = inp.value.slice(0, end); try { inp.setSelectionRange(end, end); } catch (e) {} toast(L('Maximal 200 Wörter pro Nachricht. Für längere Texte lade sie als Dokument hoch.', 'Max. 200 words per message. Upload longer texts as a document.'), 3600); };
  inp.addEventListener('input', () => { kappen(); drawButtons(); grow(); root.classList.toggle('has-tx', !!inp.value.trim()); if (inp.value.trim()) lookAtInput(); });
  inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); sendTyped(); } if (e.key === 'Escape') { e.preventDefault(); setTyping(false); } });
  sendBtn.addEventListener('click', () => sendTyped());
  function sendTyped() { const t = inp.value.trim(); if (!t) { inp.focus(); return; } inp.value = ''; grow(); root.classList.remove('has-tx'); viaVoice = false; setTyping(false); submit(t); }

  // ---------- Knöpfe je nach Zustand ----------
  function drawButtons() {
    const s = state;
    const show = (b, v) => { b.hidden = !v; };
    const hasTx = !!inp.value.trim();
    show(muteBtn, s === 'speak' || s === 'think');
    show(dotsBtn, s === 'idle');
    show(attBtn, s === 'idle');
    show(micBtn, s === 'idle');   // großer Knopf unter dem Textfeld: „Frag Max“ (ohne Sprache) bzw. „Sprich mit Max“ (Max-Modus)
    const vOn = VOICE();
    if (micBtn.dataset.v !== String(vOn)) { micBtn.dataset.v = String(vOn); const lb = vOn ? L('Sprich mit Max', 'Talk to Max') : L('Frag Max', 'Ask Max'); micBtn.setAttribute('aria-label', lb); micBtn.replaceChildren(h('span', { html: ico(vOn ? 'mic' : 'send') }), h('span', { class: 'lbl' }, lb)); micBtn.classList.toggle('ai-ask', !vOn); }
    show(tourBtn, s === 'idle' && !STAGE && !!route().tab && route().tab !== 'room');
    show(sendBtn, s === 'idle' && hasTx && vOn);
    micBtn.classList.toggle('ready', !vOn && hasTx); if (!vOn) micBtn.title = hasTx ? L('Frage an Max abschicken', 'Send your question to Max') : L('Erst deine Frage ins Feld tippen', 'Type your question first');   // ohne Sprache übernimmt „Frag Max“ das Senden
    show(doneBtn, s === 'listen');
    show(stopBtn, s === 'think' || s === 'speak');
    show(closeBtn, true);
    muteBtn.innerHTML = cfg.spk ? SVG.spkOn : SVG.spkOff;
    muteBtn.classList.toggle('off', !cfg.spk);
    const ml = cfg.spk ? L('Max stumm schalten', 'Mute Max') : L('Max laut schalten', 'Unmute Max');
    muteBtn.setAttribute('aria-label', ml); muteBtn.title = ml;
  }
  muteBtn.addEventListener('click', () => {
    cfg.spk = !cfg.spk; saveCfg();
    audio.muted = !cfg.spk;
    if (cfg.spk) unlockAudio();
    drawButtons();
    toast(cfg.spk ? L('Max redet wieder.', 'Max talks again.') : L('Max ist stumm – er schreibt nur noch.', 'Max is muted – text only.'));
  });
  micBtn.addEventListener('click', () => { if (!VOICE()) { if (inp.value.trim()) sendTyped(); else { try { inp.focus(); } catch (e) {} } return; } inp.blur(); typing = false; startListen(); });
  doneBtn.addEventListener('click', () => stopListen());
  stopBtn.addEventListener('click', () => stopAll());

  // ---------- Menü ----------
  function drawMenu() {
    const v = getVoice(); voiceChips.forEach(c => c.classList.toggle('on', c.dataset.v === v)); vDesc.textContent = (VOICES.find(x => x[0] === v) || [])[2] || '';
    menu.querySelector('.ai-mi-quip').replaceChildren(h('span', { html: ico('bulb') }), cfg.quips === false ? L('Sprüche & Fragen an', 'Turn jokes & questions on') : L('Sprüche & Fragen aus', 'Turn jokes & questions off'));
    menu.querySelector('.ai-mi-mute').replaceChildren(h('span', { html: cfg.spk ? SVG.spkOff : SVG.spkOn }), cfg.spk ? L('Max stumm schalten', 'Mute Max') : L('Max wieder laut', 'Unmute Max'));
  }
  function closeMenu() { menu.hidden = true; moreBtn.setAttribute('aria-expanded', 'false'); }
  dotsBtn.addEventListener('click', e => { e.stopPropagation(); moreBtn.click(); });
  moreBtn.addEventListener('click', e => { e.stopPropagation(); if (menu.hidden) { drawMenu(); menu.hidden = false; moreBtn.setAttribute('aria-expanded', 'true'); } else closeMenu(); });
  document.addEventListener('pointerdown', e => { if (!menu.hidden && !menu.contains(e.target) && !moreBtn.contains(e.target) && !dotsBtn.contains(e.target)) closeMenu(); });
  function newTalk() { try { Mem.flush(); } catch (x) {} stopAll(true); hist = []; ls.set(CHAT, []); feedList.replaceChildren(); curEx = null; markLast(); dismissCap(); closeBoard(); toast(L('Neues Gespräch.', 'New conversation.')); }

  // ---------- Zustand ----------
  function setState(s, msg) {
    state = s; root.dataset.state = s;
    if (pageOn && root.classList.contains('m-pchat')) { if (s === 'think') pThink(Entry.CHAT_THINK); else if (pThinkT) pThink(null); }
    try { STAGE?.onState?.(s); } catch (e) {}
    fc.set(s === 'think' ? 'think' : s === 'speak' ? 'talk' : 'idle');
    bf.set(s === 'think' ? 'think' : s === 'speak' ? 'talk' : 'idle');
    stTx.textContent = msg ?? ({ idle: L('Tippen oder sprechen', 'Type or talk'), listen: L('Max hört zu …', 'Max is listening …'), think: L('Max überlegt …', 'Max is thinking …'), speak: L('Max redet …', 'Max is talking …') })[s];
    if (s === 'speak') wave.talk(); else if (s !== 'listen') wave.stop();
    drawButtons();
  }
  function unread(v) { root.classList.toggle('unread', !!v); }

  // ---------- Untertitel ----------
  document.addEventListener('touchmove', e => {
    if (!(MOB.matches && open) || STAGE) return;
    const ok = e.target.closest && e.target.closest('.ai-board, .ai-menu, .asst-ctx, .modal-bg, .voice' + (feedOpen ? ', .ai-feed' : ''));
    if (!ok && e.cancelable) e.preventDefault();
  }, { passive: false });
  function syncLock() {
    placeTog();
    const lock = !STAGE && MOB.matches && open && ((feedOpen && root.classList.contains('has-cap')) || (boardOpen && !boardMin));
    root.classList.toggle('lock', lock);
    // Handy: solange Max offen ist, scrollt die Seite dahinter nie mit
    document.documentElement.classList.toggle('asst-lock', !STAGE && MOB.matches && open);
  }
  bd.addEventListener('click', () => { if (boardOpen && !boardMin) minBoard(true); else setFeedOpen(false); });
  // Was Max gerade sagt, steht am Handy unten in der Tafel mit
  new MutationObserver(() => {
    if (!boardOpen) return;
    const last = [...feedList.querySelectorAll('.ai-bub.max:not([hidden]) .ai-a')].pop();
    bSay.innerHTML = last ? last.innerHTML : '';
    bSay.scrollTop = bSay.scrollHeight;
  }).observe(feedList, { childList: true, subtree: true, characterData: true });
  function showCap() { const was = root.classList.contains('has-cap'); root.classList.add('has-cap'); if (!was) capScroll(); syncLock(); }
  function dismissCap() { root.classList.remove('has-cap'); syncLock(); }
  // Verlauf auf-/zuklappen – mit Animation: ältere Blasen gleiten gestaffelt rein/raus, die letzte wächst weich mit
  let feedAnim = 0;
  function setFeedOpen(v, { instant = false, user = false, force = false } = {}) {
    v = !!v;
    if (!v && MOB.matches && !user && !force) return;   // Handy: nie von selbst zuklappen – die letzte Nachricht bleibt auch zu immer sichtbar if (v === feedOpen && root.classList.contains('feed-open') === v) return;
    const tok = ++feedAnim;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const apply = () => { feedOpen = v; root.classList.toggle('feed-open', feedOpen); drawTog(); capScroll(); syncLock(); };
    // Während der Animation: keine CSS-Einblend-Animation obendrauf, Blasen auf eigene Ebene (flüssig statt ruckelig)
    root.classList.add('feed-anim'); clearTimeout(setFeedOpen.t); setFeedOpen.t = setTimeout(() => { if (tok === feedAnim) root.classList.remove('feed-anim'); }, 1300);
    const others = () => [...feedList.querySelectorAll('.ai-bub:not(.last)'), ...feedList.querySelectorAll('.ai-bub.me.last')];
    const lastA = feedList.querySelector('.ai-bub.max.last .ai-a');
    const grow = (h0) => { if (!lastA || reduce) return; const h1 = lastA.getBoundingClientRect().height; if (Math.abs(h1 - h0) > 2) lastA.animate([{ opacity: .35 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' }); };
    if (reduce || instant) { apply(); root.classList.remove('feed-anim'); return; }
    const h0 = lastA ? lastA.getBoundingClientRect().height : 0;
    if (v) {
      apply(); grow(h0);
 cap.scrollTop = cap.scrollHeight;
      const list = others().filter(b => b.offsetParent).reverse();   // von unten (neu) nach oben (alt)
      // nur, was man wirklich sieht – der Rest liegt oben außerhalb und braucht keine Animation
      const fr = cap.getBoundingClientRect(), vis = list.filter(b => { const r = b.getBoundingClientRect(); return r.bottom > fr.top - 40 && r.top < fr.bottom + 40; }).slice(0, 10);
      vis.forEach((b, i) => b.animate([{ opacity: 0, transform: 'translate3d(0,12px,0)' }, { opacity: 1, transform: 'translate3d(0,0,0)' }], { duration: 420, delay: i * 35, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
      feedTog.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, delay: Math.max(34, (vis.length - 1) * 35), easing: 'ease-out', fill: 'backwards' });   // zusammen mit der obersten Blase
    } else {
      const fr = cap.getBoundingClientRect();
      const list = others().filter(b => { if (!b.offsetParent) return false; const r = b.getBoundingClientRect(); return r.bottom > fr.top - 40 && r.top < fr.bottom + 40; });
      const outs = list.slice(-10).reverse().map((b, i) => b.animate([{ opacity: 1, transform: 'translate3d(0,0,0)' }, { opacity: 0, transform: 'translate3d(0,10px,0)' }], { duration: 240, delay: i * 18, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' }));
      if (outs.length) outs.push(feedTog.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-in', fill: 'forwards' }));
      const done = () => { if (tok !== feedAnim) { outs.forEach(a => a.cancel()); return; } const h = lastA ? lastA.getBoundingClientRect().height : 0; apply(); outs.forEach(a => a.cancel()); grow(h); feedTog.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 100, easing: 'ease-out', fill: 'backwards' }); };
      if (!outs.length) done(); else Promise.all(outs.map(a => a.finished.catch(() => {}))).then(done);
    }
  }
  // „Verlauf“-Knopf sitzt immer direkt über der obersten sichtbaren Blase
  function placeTog() {
    requestAnimationFrame(() => {
      const r = cap.getBoundingClientRect();
      const vis = open && root.classList.contains('has-cap') && getComputedStyle(cap).display !== 'none' && !feedTog.hidden;
      root.classList.toggle('tog-on', vis);
      if (!vis) return;
      const first = [...feedList.querySelectorAll('.ai-bub')].find(b => b.offsetParent);
      const top = feedOpen ? r.top : Math.max(r.top, first ? Math.min(r.bottom, first.getBoundingClientRect().top) : r.bottom);
      feedTog.style.top = Math.max(8, Math.round(top - 42)) + 'px';
      feedTog.style.left = Math.round(r.left + r.width / 2) + 'px';
    });
  }
  addEventListener('resize', placeTog);
  cap.addEventListener('scroll', () => { if (feedOpen) placeTog(); }, { passive: true });
  function drawTog() {
    const n = feedList.querySelectorAll('.ai-bub').length, older = n - feedList.querySelectorAll('.ai-bub.last').length;
    feedTog.hidden = older < 1 && n < 2;
    drawHist();
    feedTog.replaceChildren(h('span', { html: ico(feedOpen ? 'down' : 'up') }), feedOpen ? L('Verlauf einklappen', 'Collapse history') : L('Verlauf ansehen', 'Show history'));
    placeTog();
  }
  function markLast() {
    feedList.querySelectorAll('.ai-bub.last').forEach(b => b.classList.remove('last'));
    if (curEx) { curEx.q.classList.add('last'); curEx.a.classList.add('last'); }
    const all = [...feedList.children]; while (all.length > 40) all.shift().remove();
    drawTog();
  }
  // Anhang in der Nachricht (wie bei ChatGPT): Screenshot als Vorschaubild, Datei als Karte
  function attCard(id) {
    const d = (S.list || []).find(x => x.id === id); if (!d) return null;
    const n = (d.pages || []).length;
    const meta = d.src === 'bild' ? L('Bild', 'Image') : d.kind === 'video' || d.from === 'video' ? L('Video-Transkript', 'Video transcript') : d.src === 'scan' ? L(`Scan · ${n} ${n === 1 ? 'Seite' : 'Seiten'}`, `Scan · ${n} ${n === 1 ? 'page' : 'pages'}`) : L(`${n} ${n === 1 ? 'Seite' : 'Seiten'}`, `${n} ${n === 1 ? 'page' : 'pages'}`);
    if (d.thumb) {
      const img = h('img', { src: d.thumb, alt: d.name, loading: 'lazy' });
      return h('button', { class: 'ai-att img', type: 'button', title: d.name, onclick: e => { e.stopPropagation(); const bg = h('div', { class: 'ai-lbox', onclick: () => bg.remove() }, h('img', { src: d.thumb, alt: d.name }), h('small', {}, d.name)); document.body.appendChild(bg); } }, img);
    }
    return h('div', { class: 'ai-att file' }, h('span', { class: 'ai-att-i', html: ico('file') }), h('span', { class: 'ai-att-t' }, h('b', {}, d.name), h('small', {}, meta)));
  }
  function bubPair(qText, live) {
    const q = h('div', { class: 'ai-bub me' + (live ? ' live' : '') }, qText);
    const aTx = h('div', { class: 'ai-a' }), aX = h('div', { class: 'ai-x' });
    const a = h('div', { class: 'ai-bub max', hidden: true }, aTx, aX);
    feedList.append(q, a);
    return { q, a, aTx, aX, done: false };
  }
  function newEx(t, live) { curEx = bubPair(t, live); capQ = curEx.q; capA = curEx.aTx; capX = curEx.aX; markLast(); }
  // Begrüßung genau einmal – beim allerersten Öffnen, danach nie wieder
  function greet(voice) {
    if (ls.get('tutor.asst.greeted') || seenBefore || hist.length) { ls.set('tutor.asst.greeted', 1); return; } ls.set('tutor.asst.greeted', 1);
    const gTx = h('div', { class: 'ai-a' });
    let gText = (L(
      'Moin, ich bin Max. Ich seh, was du auf der Seite gerade machst, und führ dich durch: Frag mich alles, ich erklär’s dir an der Tafel, öffne Sachen für dich und bau dir Quiz, Karteikarten oder einen Klausurplan. Schreib einfach los – oder tipp auf **Sprich mit Max**.',
      'Hey, I’m Max. I can see what you’re doing on the page and I’ll guide you: ask me anything, I’ll explain it on the whiteboard, open things for you and build quizzes, flashcards or an exam plan. Just type – or tap **Talk to Max**.'));
    // Spracheingabe startet schon: kein „tipp auf Sprich mit Max“
    if (voice) gText = gText.replace(/ Schreib einfach los[\s\S]*$/, ' Leg los, ich hör zu.').replace(/ Just type[\s\S]*$/, ' Go ahead, I’m listening.');
    const g = h('div', { class: 'ai-bub max last greet' }, gTx);
    revealWords(gTx, gText);
    feedList.querySelectorAll('.ai-bub.last').forEach(b => b.classList.remove('last'));
    feedList.appendChild(g); showCap(); drawTog(); capScroll();
  }
  // Text steht sofort in voller Größe (kein Springen), die Wörter blenden weich nacheinander ein
  function revealWords(el, text) {
    el.replaceChildren(richText(text));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); const nodes = []; let n, i = 0;
    while ((n = tw.nextNode())) nodes.push(n);
    nodes.forEach(t => {
      const frag = document.createDocumentFragment();
      t.nodeValue.split(/(\s+)/).forEach(w => {
        if (!w) return;
        if (!w.trim()) { frag.appendChild(document.createTextNode(w)); return; }
        const sp = document.createElement('span'); sp.className = 'rw'; sp.style.setProperty('--i', i++); sp.textContent = w; frag.appendChild(sp);
      });
      t.parentNode.replaceChild(frag, t);
    });
  }
  function endEx() { if (curEx) curEx.done = true; }
  function dropEx() { if (curEx && !curEx.done) { curEx.q.remove(); curEx.a.remove(); curEx = null; capQ = capA = capX = null; markLast(); } }
  function capQuestion(t, live = false) {
    stick = true; jumpB.hidden = true;   // neue Frage: wieder mitlaufen
    showCap();
    if (!curEx || curEx.done) newEx(t, live);
    capQ.textContent = t; capQ.classList.toggle('live', live);
    capScroll();
  }
  function capScroll(force) { if (force === true) stick = true; if (!stick) { jumpB.hidden = false; return; } progScroll = Date.now(); requestAnimationFrame(() => { progScroll = Date.now();
    // Lange Antwort von oben lesbar lassen (nicht ans Ende springen, solange sie höher als der Platz ist) – mit der Frage darüber
    const la = feedList.querySelector('.ai-bub.max.last:not([hidden])');
    if (la && la.offsetHeight > cap.clientHeight - 24) { const q = la.previousElementSibling; const top = (q && q.classList.contains('me') && (feedOpen || q.offsetHeight < 90) ? q.offsetTop : la.offsetTop) - 8; cap.scrollTop = Math.max(0, top); }
    else cap.scrollTop = cap.scrollHeight;
    placeTog(); }); }
  // Nachdenken: Pünktchen plus echte Gedanken, die wechseln (im Tutor-Raum denkt Max in der Blase über dem Kopf)
  let thkT = 0;
  function capThinking() {
    if (!curEx) return;
    // Im Tutor-Raum denkt Max in seiner Gedankenblase – keine zweite, leere „…“-Blase im Verlauf
    if (STAGE && waitTx) { curEx.a.hidden = false; clearInterval(thkT); capA.replaceChildren(h('span', { class: 'ai-wait' }, waitTx)); waitTx = ''; capScroll(); return; }
    if (STAGE) { curEx.a.hidden = true; clearInterval(thkT); return; }
    curEx.a.hidden = false;
    const th = h('span', { class: 'ai-thk' });
    capA.replaceChildren(h('span', { class: 'typing' }, h('i'), h('i'), h('i')), ...(STAGE ? [] : [th])); capScroll();
    clearInterval(thkT); if (STAGE) return;
    const lines = thinkLines('voice', [L('Ich sortier das kurz …', 'Sorting this out …'), L('Gleich hab ich’s …', 'Almost there …')]); let k = 0;
    const nx = () => { if (!th.isConnected) return clearInterval(thkT); th.textContent = lines[k++ % lines.length]; th.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 }); capScroll(); };
    setTimeout(() => { if (th.isConnected) { nx(); thkT = setInterval(nx, 2600); } }, 700);
  }
  // Verlauf beim Start (zum Nachlesen)
  hist.slice(-12).forEach((m, i, arr) => {
    if (m.role === 'user') { const nx = arr[i + 1]; const pr = bubPair(m.content.replace(/^\[[^\]]*\]\n/, '')); if (m.att) { const c = attCard(m.att); if (c) { pr.q.classList.add('has-att'); pr.q.prepend(c); } } if (nx?.role === 'assistant') { const px = parse(nx.content); pr.a.hidden = false; pr.aTx.appendChild(richText(px.text || (px.boards.length ? L('Schau an die Tafel.', 'Look at the board.') : '…'))); px.boards.forEach(b => pr.aX.appendChild(boardBtn(b))); } pr.done = true; }
  });
  setFeedOpen(feedOpen);
  function capIdleLater() {}
  // Handy: Tippen auf eine Blase klappt den Verlauf auf
  feedList.addEventListener('click', e => { if (Date.now() - (feedList._sw || 0) < 400) return; if (!feedOpen && e.target.closest('.ai-bub') && !e.target.closest('button,a')) setFeedOpen(true); });

  // ---------- Tafel ----------
  // Knopf in der Nachricht: holt genau diese Tafel zurück – auch wenn sie gelöscht oder eingeklappt wurde
  function boardBtn(b) {
    const lab = h('span', { class: 'bshow-l' }), ttl = h('small', {}, b.title.length > 48 ? b.title.slice(0, 47) + '…' : b.title);
    const btn = h('button', { class: 'ai-cmd bshow', type: 'button', title: b.title, onclick: () => {
      if (isShown()) { minBoard(true); syncBtns(); return; }
      let i = boards.findIndex(x => x.title === b.title && x.html === b.html);
      if (i < 0) { boards.push(b); i = boards.length - 1; }
      bIdx = i; drawBoard(false); openBoard(); syncBtns();
    } }, h('span', { class: 'ck', html: ico('board') }), h('span', { class: 'bshow-t' }, lab, ttl));
    const isShown = () => boardOpen && !boardMin && boards[bIdx] && boards[bIdx].title === b.title && boards[bIdx].html === b.html;
    btn._sync = () => { const on = isShown(); lab.textContent = on ? L('Tafel schließen', 'Close board') : L('Tafel öffnen', 'Open board'); btn.classList.toggle('on', on); };
    btn._sync(); return btn;
  }
  function syncBtns() { document.querySelectorAll('.bshow').forEach(x => x._sync && x._sync()); }
  // Seite erscheint: Überschrift Buchstabe für Buchstabe, danach gleiten die Abschnitte nacheinander rein
  function appear(t) {
    const tt = t.querySelector('.tt'); if (!tt) return;
    let i = 0; const n = tt.textContent.replace(/\s/g, '').length, step = Math.max(10, Math.min(22, 640 / Math.max(1, n)));
    const words = tt.textContent.split(/(\s+)/).map(w => /^\s+$/.test(w) ? document.createTextNode(w)
      : h('span', { class: 'tf-w' }, ...[...w].map(c => h('span', { class: 'tf-c', style: { animationDelay: Math.round(40 + i++ * step) + 'ms' } }, c))));
    tt.setAttribute('aria-label', tt.textContent); tt.replaceChildren(...words);
    t.style.setProperty('--tf-d', Math.round(40 + i * step * .7) + 'ms');
    t.classList.add('tf-in');
  }
  // Erklärung + Klausurfragen sind EIN Thema (Umschalter auf der Tafel) – Zähler und Pfeile laufen über Themen, nicht über einzelne Tafeln
  const topOf = b => (b && b.exam && b.pair && boards.includes(b.pair)) ? b.pair : b;
  const tops = () => boards.filter(x => topOf(x) === x);
  function goBoard(d) { const T = tops(); if (!T.length) return; const n = T[clamp(T.indexOf(topOf(boards[bIdx])) + d, 0, T.length - 1)]; const i = boards.indexOf(n); if (i < 0 || i === bIdx) return; bIdx = i; drawBoard(false); }
  function drawBoard(write) {
    const b = boards[bIdx]; if (!b) return;
    bTitle.textContent = b.title;
    { const T = tops(), ti = T.indexOf(topOf(b)), many = T.length > 1 && ti >= 0;
      bCount.textContent = many ? `${ti + 1} / ${T.length}` : ''; bCount.title = many ? L(`Tafel ${ti + 1} von ${T.length} in diesem Gespräch`, `Board ${ti + 1} of ${T.length} in this chat`) : '';
      bPrev.hidden = bNext.hidden = !many; bPrev.disabled = ti <= 0; bNext.disabled = ti >= T.length - 1; }
    const t = h('div', { class: 'tafel' }, h('h2', { class: 'tt' }, b.title));
    t.appendChild(polishBoard(sanitize(b.html)));
    { const f = t.children[1], nz = x => String(x || '').toLowerCase().replace(/[^a-zäöüß0-9]+/g, ''); if (f && /^H[1-4]$/.test(f.tagName) && nz(f.textContent) === nz(b.title)) f.remove(); }   // KI wiederholt den Tafel-Titel als erste Überschrift → nur einmal zeigen
    MM.enhance(t, true); if (!write || !MM.on()) MM.revealAll(t);   // Max-Modus: Übersicht als animierte Mindmap, Äste fliegen mit der Führung rein
    t.appendChild(nextChips(b));
    // Erklärung ⇄ Klausurfragen: Umschalter oben auf der Tafel
    const mate = b.exam ? b.pair : b.pairB;
    if (mate && boards.includes(mate)) t.prepend(h('div', { class: 'm-bsw', role: 'tablist' },
      ...[[L('Erklärung', 'Explanation'), !b.exam], [L('Klausurfragen', 'Exam questions'), !!b.exam]].map(([lab, on]) =>
        h('button', { type: 'button', role: 'tab', 'aria-selected': String(on), class: on ? 'on' : '', onclick: () => { if (on) return; bIdx = boards.indexOf(mate); drawBoard(false); } }, lab))));
    ungate();
    bArea.replaceChildren(t); bArea.scrollTop = 0; bArea.dataset.b = String(bIdx); bArea.__b = b;
    if (b.exam) { if (getAccount()) Entry.markLad(b.slug, { q: 1 }); else { const ms = b.seen ? 300 : 1800; b.seen = 1; setTimeout(() => gate(b), ms); } }
    if (write) t.classList.add('ai-write');
    else if (!matchMedia('(prefers-reduced-motion: reduce)').matches) appear(t);
    stopTour(); drawTourBtn(); drawBMore(); root.classList.remove('m-bld');
    root.classList.toggle('m-entryb', !!b.entry);
    drawPage(b); setTimeout(syncDCards, 0);
    if (b.entry && !b.exam) { const c = entryCtx(); if (c) Entry.enhance(c); }
    bootDone();
    requestAnimationFrame(() => tableHints(t)); setTimeout(() => tableHints(t), 900);
    return t;
  }
  function openBoard() {
    const was = boardOpen && !boardMin;
    boardOpen = true; root.classList.add('has-board'); minBoard(false, true);
    if (MOB.matches && feedOpen) setFeedOpen(false);
    if (!was && !MOB.matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(() => {
      const fr = (open ? fEl : bubFace).getBoundingClientRect(), br = board.getBoundingClientRect();
      board.style.setProperty('--ox', (fr.left + fr.width / 2 - br.left) + 'px');
      board.style.setProperty('--oy', (fr.top + fr.height / 2 - br.top) + 'px');
      board.classList.remove('ai-reveal'); void board.offsetWidth; board.classList.add('ai-reveal');
    });
  }
  function minBoard(v, quiet) {
    if (v && !park && homeBeta() && !MOB.matches && !STAGE && boardOpen) { closeBoard(); return; }
    // Zur Seite legen: Tafel gleitet nach rechts raus, am Rand bleibt ein „Tafel“-Griff zum Zurückholen
    if (v && !quiet && !boardMin && boardOpen && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const an = board.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(70px) scale(.97)' }], { duration: 260, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
      an.finished.then(() => { minBoard(true, true); an.cancel(); bTab.animate([{ opacity: 0, transform: 'translate(20px, -50%)' }, { opacity: 1, transform: 'translate(0, -50%)' }], { duration: 380, easing: 'cubic-bezier(.16,1,.3,1)' }); }).catch(() => {});
      return;
    }
    if (v) setFs(false);
    boardMin = !!v; root.classList.toggle('board-min', boardMin); if (v) { root.classList.remove('ai-wide'); park = false; } askBoard(false); syncLock(); boardHook();
    if (!quiet && !v) board.animate([{ opacity: 0, transform: 'translateX(30px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.16,1,.3,1)' });
  }
  function askBoard(v) {
    bAsk.hidden = !v;
    if (v) { const n = boards.length, all = bAsk.querySelector('.ai-delall'); all.hidden = n < 2; all.querySelector('.ai-dan').textContent = L(`Alle ${n} löschen`, `Delete all ${n}`); bAsk.querySelector('.ai-del').focus({ preventScroll: true }); }
  }
  // Alle Tafeln auf einmal weg (auch aus den Skripten) – mit Rückgängig
  function deleteAllBoards() {
    const gone = boards.slice(), touched = [];
    for (const d of S.list.concat(S.doc ? [S.doc] : [])) {
      if (!d || !Array.isArray(d.boards) || touched.some(x => x.d === d)) continue;
      const before = d.boards.slice();
      d.boards = d.boards.filter(x => !gone.some(b => b.title === x.title && b.html === x.html));
      if (d.boards.length !== before.length) { touched.push({ d, before }); save(d); }
    }
    stopTour(); boards = []; bIdx = 0; closeBoard();
    const undo = h('button', { class: 'toast-undo', type: 'button', onclick: () => {
      boards = gone; bIdx = Math.max(0, gone.length - 1); touched.forEach(({ d, before }) => { d.boards = before; save(d); });
      drawBoard(false); openBoard(); undo.closest('.toast')?.remove();
    } }, L('Rückgängig', 'Undo'));
    toast(h('span', { class: 'toast-row' }, L(`${gone.length} Tafeln gelöscht.`, `${gone.length} boards deleted.`), undo), 6000);
  }
  // Löschen: aktuelle Tafel raus (auch aus dem Skript), sonst nächste zeigen
  function deleteBoard() {
    const b = boards[bIdx]; if (!b) return closeBoard();
    const d = curDoc() || S.doc;
    if (d && Array.isArray(d.boards)) { const i = d.boards.findIndex(x => x.title === b.title && x.html === b.html); if (i >= 0) { d.boards.splice(i, 1); save(d); } }
    boards.splice(bIdx, 1);
    if (!boards.length) { closeBoard(); toast(L('Tafel gelöscht.', 'Board deleted.')); return; }
    bIdx = clamp(bIdx, 0, boards.length - 1); drawBoard(false); toast(L('Tafel gelöscht.', 'Board deleted.'));
  }
  // Am Ende jeder fertigen Tafel: wie geht's weiter? Antippen = nächste Nachricht an Max
  const OVERVIEW = ['buchungssatz', 'bilanz', 'kapitalwert', 'break-even', 'swot', 'deckungsbeitrag', 'guv', 'kostenrechnung'];
  const overviewB = new WeakSet();
  function nextChips(b) {
    const title = String(b.title || '').trim();
    const chip = (label, fn) => h('button', { class: 'ai-cmd m-nc', type: 'button', onclick: fn }, label);
    const overview = overviewB.has(b) || (/Überblick|overview/i.test(title) && /BWL|business/i.test(title));
    const kids = overview
      ? OVERVIEW.filter(k => THEMEN[k]).map(k => { const [name, what] = THEMEN[k]; return chip(name, () => submit(L(`Erklär mir ${what} von Grund auf, an der Tafel. Bleib dafür hier im Tutor-Raum.`, `Explain ${name} to me from scratch, on the whiteboard. Stay here in the tutor room.`), { board: name, show: L(`Erklär mir „${name}“.`, `Explain “${name}”.`) })); })
      : [chip(L('Quiz mich dazu', 'Quiz me on this'), () => askQuiz(title)),
        chip(L('Rechne mir ein Beispiel', 'Work me an example'), () => askExample(title)),
        chip(L('Erklär’s einfacher', 'Explain it simpler'), () => submit(L(`Erklär mir „${title}“ nochmal einfacher – kurz, mit einem Alltagsbeispiel.`, `Explain “${title}” again more simply – short, with an everyday example.`), { show: L('Erklär’s einfacher', 'Explain it simpler') }))];
    const tr = overview ? null : trainerFor(title + ' ' + buildTitle);
    const trEl = tr ? h('a', { class: 'm-trn', href: '#/app/trainer/' + tr[0] }, h('span', { class: 'm-trl' }, tr[1]), h('span', { class: 'm-trs' }, ' · ' + L('BWL-Trainer', 'Business trainer')), h('span', { class: 'm-tra', 'aria-hidden': 'true' }, '→')) : null;
    // Themen-Einstieg (Google-Anzeige): Max bietet Karteikarten zu genau dieser Tafel an – der Weg zum kostenlosen Konto
    let offer = null;
    if (!overview && b.entry && false) {
      const nm = title.replace(/\s*[:(–-].*$/, '').trim() || title, of = h('div', { class: 'face m-ofc' });
      offer = h('div', { class: 'm-offer' }, of,
        h('div', { class: 'm-oft' }, h('b', {}, L(`${nm} sitzt? Ich mach dir Karteikarten dazu.`, `Got ${nm}? I’ll make you flashcards for it.`)),
          h('small', {}, L('Damit’s bis zur Klausur hängen bleibt – ich frag dich genau dann ab, wenn du’s fast vergessen hast.', 'So it sticks until the exam – I’ll quiz you right when you’re about to forget.'))),
        h('button', { class: 'btn primary sm', type: 'button', onclick: () => cardsFromBoard(b, nm) }, L('Karteikarten machen', 'Make flashcards')));
      try { face(of); } catch (e) {}
    }
    return h('div', { class: 'm-next' + (overview ? ' m-ov' : '') }, offer, h('p', { class: 'm-nt' }, overview ? L('Wo hakt’s? Tipp an:', 'Where are you stuck? Tap:') : L('Und jetzt?', 'What next?')), h('div', { class: 'm-nr' }, ...kids), trEl);
  }
  // Karteikarten aus der Tafel: als kleines Skript speichern und direkt im Karten-Bereich erstellen lassen
  // Ohne Konto: erst kostenlos anmelden – bei Abbruch bleibt alles, wie es war
  async function guestOk(title, why) {
    if (getAccount()) return true;
    try { window.BM && window.BM.track('Anmeldepflicht', why); } catch (x) {}
    const { openAuth } = await import('./account.js');
    const ok = await openAuth({ registerTitle: title, registerSub: L('Kostenlos, mit Google in zwei Klicks. Deine Tafel bleibt, wo sie ist.', 'Free, two clicks with Google. Your board stays right here.'), why });
    return !!(ok && getAccount());
  }
  async function cardsFromBoard(b, nm) {
    try { window.BM && window.BM.track('Karteikarten-Angebot', nm); } catch (e) {}
    let txt = '';
    // Text der Tafel (sichtbare Seite bevorzugt, sonst gespeichertes HTML) – ohne Quiz-Kästen, Knöpfe und Angebote
    try {
      const live = boards[bIdx] === b && bArea.querySelector('.tafel');
      const d = document.createElement('div');
      if (live) d.append(live.cloneNode(true)); else d.append(sanitize(b.html));
      d.querySelectorAll('.m-chk, .m-mc, .m-lad, .m-hook, .m-next, .m-offer, button, script, style, .m-sec').forEach(n => n.remove());
      d.querySelectorAll('br,p,li,h2,h3,h4,div,tr').forEach(n => n.append('\n'));
      txt = d.textContent.replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
    } catch (e) {}
    if (!txt) txt = String(b.title || nm);
    const doc = await createDoc({ name: String(b.title || nm).slice(0, 80), pages: [txt.slice(0, 12000)], chars: txt.length, generated: true, topic: nm });
    if (open) setOpen(false);
    location.hash = `#/app/${doc.id}/karten/max`;
  }
  // Praxisfall: Max rechnet das Thema an einem echten Unternehmen durch – im Sylt-Stil, fachlich exakt
  // Klausurfragen: eigene, neue Tafel mit echten Aufgaben; ohne Konto kurz sehen, dann unscharf + kostenlos freischalten
  function askExam(f) {
    const src = boards[bIdx]; if (!src) return;
    if (src.pairB && boards.includes(src.pairB)) { bIdx = boards.indexOf(src.pairB); drawBoard(false); openBoard(); return; }
    submit(L(`Klausurfragen zu „${f}“: Schreib an die Tafel 4 echte Klausuraufgaben auf Uni-BWL-Niveau – 1 Verständnisfrage, 2 Rechen- oder Buchungsaufgaben mit konkreten Zahlen, 1 Transferaufgabe –, jede mit Punktzahl. Darunter je die Musterlösung Schritt für Schritt. Im Chat nur ein kurzer Satz.`, `Exam questions on “${f}”: put 4 real university exam tasks on the board – 1 concept question, 2 calculation tasks with concrete numbers, 1 transfer task – each with points, then a step-by-step model solution for each. Only one short sentence in the chat.`),
      { show: L(`Klausurfragen: ${f}`, `Exam questions: ${f}`), board: L(`Klausurfragen: ${f}`, `Exam questions: ${f}`), exam: src, examSlug: src.slug });
  }
  var gateEl = null;
  function ungate() { board.classList.remove('m-gated'); if (gateEl) { gateEl.remove(); gateEl = null; } }
  function gate(b) {
    if (getAccount() || bArea.__b !== b || gateEl) return;
    board.classList.add('m-gated');
    gateEl = h('div', { class: 'm-gate' }, h('div', { class: 'm-gatec' },
      h('img', { src: '/tutor/img/bm-fav-192.png?v=20', alt: '' }),
      h('b', {}, L('Klausurfragen freischalten', 'Unlock exam questions')),
      h('p', {}, L('Einfach kostenlos anmelden – dauert 20 Sekunden. Deine Tafeln bleiben, wo sie sind.', 'Just sign up for free – takes 20 seconds. Your boards stay right here.')),
      h('button', { class: 'btn primary', type: 'button', onclick: async () => {
        const { openAuth } = await import('./account.js');
        await openAuth({ registerTitle: L('Klausurfragen freischalten', 'Unlock exam questions'), registerSub: L('Kostenlos. Deine Tafeln und dein Fortschritt bleiben gespeichert.', 'Free. Your boards and progress stay saved.') });
        if (getAccount()) { ungate(); Entry.markLad(b.slug, { q: 1 }); }
      } }, L('Kostenlos freischalten', 'Unlock for free')),
      h('button', { class: 'm-gateb', type: 'button', onclick: () => { if (b.pair && boards.includes(b.pair)) { bIdx = boards.indexOf(b.pair); drawBoard(false); } } }, L('Zurück zur Erklärung', 'Back to the explanation'))));
    board.append(gateEl);
    gateEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'ease-out' });
  }
  function askPractice(f) { submit(L(`Praxisfall: Zeig mir „${f}“ an der Tafel an einem echten, bekannten Unternehmen – Schritt für Schritt wie eine Klausuraufgabe, in deinem Sylt-Stil, aber fachlich exakt. Echte Zahlen nur, wenn du sie sicher kennst; sonst runde Beispielzahlen und das klar dazusagen.`, `Real case: show me “${f}” on the whiteboard with a real, well-known company – step by step like an exam task. Real figures only if you’re sure; otherwise round example numbers and say so.`), { show: L(`Praxisfall: ${f}`, `Real case: ${f}`), board: f }); }
  // „Quiz mich dazu“: Max baut 3 Fragen an die Tafel, liest jede vor, du antwortest, er erklärt – dann die nächste
  async function askQuiz(title) { if (!await guestOk(L('Quiz freischalten', 'Unlock quiz'), 'Quiz')) return; const c = entryCtx(); if (c) { unlockAudio(); Entry.liveQuiz(c, { speak: t => sayStep(t), practice: f => askPractice(f) }); return; } submit(L(`Quiz mich zu „${title}“ – eine Frage nach der anderen, warte jeweils auf meine Antwort und sag mir dann, ob’s sitzt.`, `Quiz me on “${title}” – one question at a time, wait for my answer each time and tell me if it’s right.`), { show: L('Quiz mich dazu', 'Quiz me on this') }); }
  function askExample(title) { submit(L(`Rechne mir ein neues Beispiel zu „${title}“ Schritt für Schritt an der Tafel vor – mit anderen Zahlen.`, `Work through a new example on “${title}” step by step on the whiteboard – with different numbers.`), { show: L('Rechne mir ein Beispiel', 'Work me an example'), board: title }); }
  // Passendes Trainer-Modul zum Thema der Tafel (ruhiger Link am Ende)
  const TRN = [
    [/buchungss|buchungssatz|skonto|vorsteuer|umsatzsteuer|jahresabschluss|\bguv\b|gewinn- und verlust|booking entr/i, 'buchung', L('Buchungssätze üben', 'Practise booking entries')],
    [/t-kont|tkont|t-account/i, 'tkonten', L('T-Konten üben', 'Practise T-accounts')],
    [/abschreibung|depreciation/i, 'abschreibung', L('Abschreibungen üben', 'Practise depreciation')],
    [/bilanzkennzahl|eigenkapitalquote|rentabilit|liquidit|kennzahl/i, 'kennzahlen', L('Kennzahlen üben', 'Practise ratios')],
    [/bilanz|balance sheet/i, 'bilanz', L('Bilanz üben', 'Practise the balance sheet')],
    [/break-even|break even|deckungsbeitrag|gewinnschwelle|contribution margin/i, 'breakeven', L('Break-even üben', 'Practise break-even')],
    [/kapitalwert|investition|annuit|zinsfu|amortisation|net present value|npv/i, 'kapitalwert', L('Investitionsrechnung üben', 'Practise investment appraisal')],
    [/zuschlag|kalkulation|kostenrechnung|cost accounting/i, 'kalkulation', L('Kalkulation üben', 'Practise costing')]];
  function trainerFor(t) { const m = TRN.find(([re]) => re.test(t)); return m ? [m[1], m[2]] : null; }
  // Tafel fertig (oder Fehler): einmal Bescheid geben – z. B. wartet das Cookie-Banner darauf
  let doneTok = 0;
  function boardDone() { const k = ++doneTok; setTimeout(() => { if (k === doneTok) { try { window.dispatchEvent(new Event('bm:board-done')); } catch (e) {} } }, 0); }
  function whenWritten(t) {
    if (!t) return boardDone();
    const t0 = Date.now(); let sent = false;
    const go = () => { if (sent) return; if (!t.isConnected || !t.querySelector(':scope > .ai-hide') || Date.now() - t0 > 20000) { sent = true; boardDone(); return; } setTimeout(go, 250); };
    setTimeout(go, 300);
  }
  // Platzhalter, solange Max die Tafel baut (Thema-Einstieg): man sieht sofort, dass gerade die Tafel entsteht
  let building = false, buildTitle = '', bldT = 0, ovNext = false;
  const BLD = () => [L('Ich such die besten Beispiele raus …', 'Picking the best examples …'), L('Ich rechne das einmal sauber durch …', 'Running the numbers properly …'), L('Formeln in Schönschrift – dauert kurz …', 'Writing the formulas neatly …'), L('Erst das Prinzip, dann die Zahlen …', 'Principle first, then the numbers …'), L('Gleich steht’s an der Tafel …', 'Almost on the board …'), L('Klausurfallen markier ich dir extra …', 'Marking the exam traps for you …')];
  const keepEnd = t => t.replace(/ (\S+) …$/, '\u00a0$1\u00a0…');
  function showBuilding(title) {
    building = true; buildTitle = String(title || ''); root.classList.add('m-bld'); root.classList.remove('m-entryb'); bootDone();
    bTitle.textContent = title; bCount.textContent = ''; bPrev.hidden = bNext.hidden = true;
    const lines = [88, 64, 76, 52, 70].map((w, i) => h('i', { style: `width:${w}%;animation-delay:${i * .12}s` }));
    const st = h('span', { class: 'm-bst', 'aria-live': 'polite' }, keepEnd(L('Max baut deine Tafel – live, nur für dich …', 'Max is building your board – live, just for you …')));
    bArea.replaceChildren(h('div', { class: 'tafel' }, h('h2', { class: 'tt' }, title),
      h('div', { class: 'ai-building' }, h('p', { class: 'ai-bld-t' }, h('span', { class: 'ai-bld-pen', 'aria-hidden': 'true' }, '✎'), st), h('div', { class: 'ai-bld-l' }, ...lines))));
    // Wartezeit lebendig: alle ~3 s ein neuer Satz von Max
    clearInterval(bldT); const said = BLD(); let k = 0;
    bldT = setInterval(() => {
      if (!building || !st.isConnected) return clearInterval(bldT);
      st.textContent = keepEnd(said[k++ % said.length]);
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) st.animate([{ opacity: 0, transform: 'translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.16,1,.3,1)' });
    }, 3000);
    openBoard();
  }
  function endBuilding() { bootDone(); if (!building) return; building = false; clearInterval(bldT); boardDone(); if (boards.length) drawBoard(false); else { bArea.replaceChildren(); closeBoard(); } }
  function closeBoard() { setFs(false); boardOpen = false; boardMin = false; root.classList.remove('has-board', 'board-min', 'ai-wide'); syncLock(); boardHook(); }
  function boardHook() { try { STAGE?.onBoard?.(boardOpen && !boardMin); } catch (e) {} syncPage(); placeHist(); setTimeout(placeHist, 700); try { syncBtns(); } catch (e) {} }
  // Tafel „schreibt mit“: Abschnitte erscheinen im Takt der Stimme
  function writeAlong(t, progress) {
    const kids = [...t.children].filter(k => !k.classList.contains('tt'));
    kids.forEach(k => k.classList.add('ai-hide'));
    return new Promise(res => {
      const tick = () => {
        if (!t.isConnected) return res();
        const f = progress();
        const n = Math.ceil(clamp(f * 1.15, 0, 1) * kids.length);
        kids.forEach((k, i) => { if (i < n && k.classList.contains('ai-hide')) { k.classList.remove('ai-hide'); k.classList.add('ai-shown'); } });
        if (f >= 1 || n >= kids.length) { kids.forEach(k => k.classList.remove('ai-hide')); return res(); }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  // ---------- Befehle ausführen ----------
  const sleepUntil = async (fn, ms = 5000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { const x = fn(); if (x) return x; await sleep(120); } return null; };
  // Max „teleportiert“ dich: neue Seite öffnet sich als Kreis aus seinem Gesicht (View Transitions), sonst Lichtwelle
  function warpOrigin() {
    const fr = (open ? fEl : bubFace).getBoundingClientRect();
    const x = fr.left + fr.width / 2, y = fr.top + fr.height / 2;
    document.documentElement.style.setProperty('--vx', x + 'px');
    document.documentElement.style.setProperty('--vy', y + 'px');
    return { x, y };
  }
  function waitRender(ms = 900) {
    const v = document.getElementById('view') || document.body;
    return new Promise(res => {
      let done = false; const fin = () => { if (done) return; done = true; mo.disconnect(); setTimeout(res, 60); };
      const mo = new MutationObserver(fin); mo.observe(v, { childList: true, subtree: true });
      setTimeout(fin, ms);
    });
  }
  async function nav(hash, force) {
    if (force) { try { (await import('./app.js')).forceRerender(); } catch (e) {} }
    const go = async () => {
      if (location.hash === hash) dispatchEvent(new HashChangeEvent('hashchange'));
      else location.hash = hash;
      await waitRender();
    };
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const { x, y } = warpOrigin();
    if (!reduce && document.startViewTransition) {
      document.documentElement.classList.add('ai-vt');
      try { const vt = document.startViewTransition(go); await vt.updateCallbackDone; vt.finished.finally(() => document.documentElement.classList.remove('ai-vt')); }
      catch (e) { document.documentElement.classList.remove('ai-vt'); }
      return;
    }
    if (!reduce) {
      const w = h('div', { class: 'ai-warp', style: { '--wx': x + 'px', '--wy': y + 'px' } });
      document.body.appendChild(w); setTimeout(() => w.remove(), 1100);
    }
    await go();
  }
  function cmdChip(c) {
    // Rückfrage mit Auswahl: antippen = sofort Tafel dazu, kein weiterer Klick
    if (c.k === 'wahl') { const box = h('div', { class: 'ai-wahl' }); c.opts.forEach(o => box.appendChild(h('button', { class: 'ai-cmd tap', type: 'button', onclick: () => { if (/^(ich (schick|schreib|tipp|geb|sag)\w* dir (meine|die|mal)? ?(komplette |ganze )?(lösung|antwort|ergebnis)|hier (ist|sind|kommt|kommen) meine (komplette |ganze )?(lösung|antwort|ergebnis)|^meine (lösung|antwort|ergebnisse?) (prüfen|checken|schicken|abgeben))/i.test(o)) { inp.dataset.phLock = L('Deine Lösung …', 'Your answer …'); inp.placeholder = inp.dataset.phLock; try { inp.focus(); } catch (e) {} return; }   // „Ich schick dir meine Lösung“: nicht als Nachricht senden, sondern direkt ins Eingabefeld
 box.querySelectorAll('button').forEach(x => { x.disabled = true; x.classList.toggle('on', x.textContent === o); }); submit(o); } }, o))); return box; }
    // Themen-Einstieg aus der Anzeige: Max bleibt im Raum – Werkzeuge nur als Angebot zum Antippen
    let stay = 0; try { stay = +sessionStorage.getItem('tutor.stay') || 0; } catch (e) {}
    const lastQ = ([...hist].reverse().find(m => m.role === 'user') || {}).content || '';
    const hold = (stay && Date.now() - stay < 6e5 && ['go', 'trainer', 'make'].includes(c.k)) || (c.k === 'trainer' && !/trainer|üben|ueben|trainier|aufgabe|rechner|interaktiv/i.test(lastQ));
    if (c.k === 'upload' || c.k === 'voice' || hold) {
      if (hold) { const b = h('button', { class: 'ai-cmd tap', type: 'button', onclick: () => { try { sessionStorage.removeItem('tutor.stay'); } catch (e) {} b.classList.remove('tap'); b.classList.add('run'); runCmd(c, b); } }, h('span', { class: 'ck', html: ico('right') }), c.label); return b; }
      const b = h('button', { class: 'ai-cmd tap', type: 'button', onclick: () => runCmd(c, b) }, h('span', { class: 'ck', html: ico(c.k === 'upload' ? 'upload' : 'mic') }), c.label);
      return b;
    }
    const el = h('span', { class: 'ai-cmd run' }, h('span', { class: 'ck', html: CHECK }), c.label);
    setTimeout(() => runCmd(c, el), 0);
    return el;
  }
  async function runCmd(c, chipEl) {
    const fail = msg => { chipEl.classList.remove('run'); chipEl.classList.add('no'); chipEl.replaceChildren(h('span', { class: 'ck', html: ico('x') }), msg); };
    const ok = () => { chipEl.classList.remove('run'); chipEl.classList.add('ok'); if (['go', 'make', 'trainer', 'topic', 'seite', 'excel'].includes(c.k) && feedOpen) setFeedOpen(false, { force: true }); };   // Seite frei machen
    // Kein Skript offen, aber Max meint ein vorhandenes („deine Karten zur Bilanz“): passendes Skript aus der Bibliothek nehmen
    const findDoc = () => {
      const lastQ = ([...hist].reverse().find(m => m.role === 'user') || {}).content || '';
      const ans = (chipEl.closest('.ai-bub, .ai-a') || {}).textContent || '';
      const norm = s => String(s).toLowerCase().replace(/[^a-zäöüß0-9 ]/g, ' ');
      const qn = norm(lastQ), an = norm(ans);
      let best = null, sc = 0;
      for (const x of (S.list || [])) {
        const w = norm(x.name).split(/\s+/).filter(t => t.length > 3);
        if (!w.length) continue;
        const s = w.filter(t => qn.includes(t)).length * 2 + w.filter(t => an.includes(t)).length;
        const r = s / w.length + (Math.max(x.used || 0, x.created || 0) / 1e15);
        if (s && r > sc) { sc = r; best = x; }
      }
      return best;
    };
    const d = curDoc() || S.doc || (c.doc ? findDoc() : null);
    if (c.doc && !d) {
      // Werkzeug ohne Skript: Stoff hochladen oder Thema nennen – danach entsteht direkt das Werkzeug
      if (c.k === 'make') { const m = await import('./app.js'); m.tryFeature(c.v === 'exam' ? 'quiz' : MAKE[c.v][0]); ok(); return; }
      return fail(L('Dafür brauch ich ein Skript – lad eins hoch.', 'I need slides for that – upload some.'));
    }
    try {
      if (c.k === 'go') await nav(`#/app/${d.id}/${c.v}`);
      else if (c.k === 'make') {
        if (c.v === 'exam') {
          await nav(`#/app/${d.id}/quiz`, true);
          const btn = await sleepUntil(() => [...document.querySelectorAll('#view .tile h3')].find(x => /Probeklausur|Mock exam/.test(x.textContent))?.closest('button'));
          if (!btn) return fail(L('Probeklausur nicht gefunden.', 'Mock exam not found.'));
          btn.click();
        } else { try { const cr = await import('./create.js'); cr.setCreate(MAKE[c.v][0], d.id, cr.quickOpts(MAKE[c.v][0])); } catch (e) {} await nav(`#/app/${d.id}/${MAKE[c.v][0]}/auto`, true); }
      }
      else if (c.k === 'topic') {   // „Lass uns X lernen“: kein Umweg über Skript + Einordnen – Max erklärt es sofort an der Tafel
        if (c.target === 'plan') {   // Klausurdatum aus der Nachricht („am 20.11.“) gleich in den Plan übernehmen
          const lq = ([...hist].reverse().find(m => m.role === 'user') || {}).content || '';
          const dm = lq.match(/\b(\d{1,2})\.\s?(\d{1,2})\.(\s?(20\d\d|\d\d))?/);
          if (dm) { const now = new Date(); let y = dm[4] ? +(dm[4].length === 2 ? '20' + dm[4] : dm[4]) : now.getFullYear(); const mk = (yy) => `${yy}-${String(+dm[2]).padStart(2, '0')}-${String(+dm[1]).padStart(2, '0')}`; let iso = mk(y); if (!dm[4] && new Date(iso) < now) iso = mk(y + 1); if (+dm[2] >= 1 && +dm[2] <= 12 && +dm[1] >= 1 && +dm[1] <= 31) ls.set('tutor.goal', Object.assign({}, ls.get('tutor.goal', null) || {}, { examDate: iso })); }
        }
        if (c.target) { ls.set('tutor.target', c.target); try { const cr = await import('./create.js'); cr.setCreate(c.target, '*', cr.quickOpts(c.target)); } catch (e) {} if (!STAGE && open) closeAnimated(); const m = await import('./app.js'); m.startTopic(c.v); }   // Werkzeug (Quiz, Podcast …) braucht ein Skript
        else { const q = L(`Erklär mir „${c.v}“ von Grund auf – mit Beispiel an der Tafel.`, `Explain “${c.v}” to me from scratch – with an example on the whiteboard.`);
        // Auch außerhalb des Tutor-Raums: Max erklärt gleich hier unten rechts, ohne die Seite zu wechseln
        const lq0 = (([...hist].reverse().find(m => m.role === 'user') || {}).content || '').replace(/^\[[^\]]*\]\n/, '').trim(); if (lq0 !== q) setTimeout(() => submit(q), 300); }
      }
      else if (c.k === 'excel') {   // Max führt direkt in den Excel-Helfer: Vorlage, Generator (mit der Aufgabe, läuft sofort los) oder Trainer
        if (c.v === 'generator') { await nav('#/app/excel'); }
        else if (c.v === 'trainer') await nav('#/app/excel/trainer');
        else { const m = await import('./xl/templates.js'); if (!m.byId(c.v)) return fail(L('Diese Vorlage gibt’s nicht – schau in die Übersicht.', 'No such template.')); chipEl.lastChild.textContent = L('Vorlage geöffnet: ', 'Template opened: ') + m.byId(c.v).title; await nav('#/app/excel/' + c.v); }
      }
      else if (c.k === 'seite') { if (c.v === 'video' && /^https?:\/\//.test(c.url || '')) { try { sessionStorage.setItem('tutor.vid.url', c.url); } catch (e) {} } await nav(SEITEN[c.v][0]); }
      else if (c.k === 'trainer') await nav('#/app/trainer/' + c.v);
      else if (c.k === 'upload') { const f = document.getElementById('fileApp'); if (!f) { await nav('#/app'); } const f2 = await sleepUntil(() => document.getElementById('fileApp'), 2000); if (!f2) return fail(L('Upload gerade nicht möglich.', 'Upload not available right now.')); f2.click(); }
      else if (c.k === 'voice') {
        stopAll(true);
        const { openVoice } = await import('./voice.js');
        openVoice({ doc: curDoc(), onClose: async () => { try { (await import('./app.js')).forceRerender(); } catch (e) {} dispatchEvent(new HashChangeEvent('hashchange')); } });
      }
      else if (c.k === 'lang') setOutLang(c.v);
      else if (c.k === 'theme') { document.documentElement.dataset.theme = c.v; try { sessionStorage.setItem('tutor.theme', c.v); } catch (e) {} applyThemeButtons(); }
      ok();
    } catch (e) { console.warn(e); fail(L('Das hat nicht geklappt.', 'That didn’t work.')); }
  }

  // ---------- Fragen & Antworten ----------
  let pendingMap = null;
  const LAZY_MAP = {};
  let waitTx = '';
  async function submit(text, o = {}) {
    text = String(text || '').trim();
    const shown = String(o.show || text);
    if (!text || state === 'think') return;
    if (inp.dataset.phLock === L('Deine Lösung …', 'Your answer …')) delete inp.dataset.phLock;
    // Creator Mode: feste Sketch-Szene statt KI (nur wenn der Server die Sketche für dieses Konto geliefert hat)
    if (o.sketchKey) { const sk = Creator.keyNext(); if (sk) playSketch(text, sk); return; }
    // Creator Mode (nur Gründer-Konten): Startsatz oder /sketch → feste Szene; danach ist jeder Satz der nächste Schritt
    { await Creator.load(); const sk = Creator.handle(text); if (sk) { playSketch(text, sk); return; } }
    // Show-Modus zum Filmen (nur Gründer-Konto): „/show“ dunkel, „/show hell“ weiß
    if (MM.isCmd(text) && MM.allowed()) { inp.value = ''; MM.cmd(text); return; }   // Max-Modus an/aus (nur Gründer)
    if (/^\/show\b/i.test(text)) { const z = await import('./views/zahlen.js'); if (z.isAdmin(getAccount())) { const m = await import('./show.js'); inp.value = ''; m.startShow(text.slice(5)); return; } }
    if (!pendingMap && TOURQ.test(text) && route().tab) { pageTour(); return; }
    vTour = false;
    if (tourActive()) pauseTour();   // Frage mitten in der Führung: Max hält an, antwortet, dann geht's per ▶ weiter
    if (state === 'speak') { try { audio.pause(); } catch (e) {} }
    unlockAudio();
    if (MOB.matches) fold(!!o.entry);
    waitTx = o.wait || ''; capQuestion(shown); capQ.classList.remove('live'); capThinking();
    // Themen-Einstieg (Anzeige/Link): die automatische Frage hat niemand getippt – nicht als Nachricht zeigen; am Handy auch die Antwort nicht im Verlauf (sie steht ja als Seite da)
    if (o.entry && curEx) { curEx.q.classList.add('auto'); curEx.a.classList.add('auto-a'); drawHist(); }
    ovNext = o.slug === 'bwl' || /Überblick|overview/i.test(String(o.board || ''));   // BWL-Überblick: Themen-Knöpfe am Ende
    const inst = !!(o.entry && hasInstant(o.slug));   // Sofort-Tafel (boards.js): kein Platzhalter, die Tafel ist gleich da
    // Ben 12.12.2026: ohne Konto ist alles mit KI gesperrt – fertige Tafeln (Sofort-Tafel, Probeklausur) bleiben frei
    if (!getAccount() && document.documentElement.dataset.nv && !inst && !o.examSlug) { try { const A = await import('./app.js'); if (A.kiSperre(() => submit(text, o))) return; } catch (e) {} }
    if (o.board && !inst && !o.examSlug) showBuilding(String(o.board));
    const pasted = attachTx; if (pasted) { capQ.prepend(h('span', { class: 'ai-refq' }, L('Eingefügter Text · ', 'Pasted text · ') + pasted.length.toLocaleString('de-DE') + L(' Zeichen', ' chars'))); clearAttach(); }
    if (askRef) capQ.prepend(h('span', { class: 'ai-refq' }, L(`Zu ${askRef.i}/${askRef.n} · `, `Re ${askRef.i}/${askRef.n} · `) + (askRef.spot.length > 60 ? askRef.spot.slice(0, 59) + '…' : askRef.spot)));
    const ex = curEx;
    if (ex) { ex.entry = !!o.entry; ex.slug = o.slug || ''; ex.exam = o.exam || null; ex.fs = !!o.fs; }
    const ctxLine = pageContext() + (entryNotes.length ? '\n' + entryNotes.splice(0).join('\n') : '');
    if (o.att && capQ) { const c = attCard(o.att); if (c) { capQ.classList.add('has-att'); capQ.prepend(c); } }
    hist.push(Object.assign({ role: 'user', content: text }, o.att ? { att: o.att } : {}));
    try { STAGE?.onAsk?.(shown); } catch (e) {}
    if (pendingMap === LAZY_MAP) { await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); const m = pageMap(); pendingMap = m.count ? m.text : null; }
    setState('think');
    const my = ++gen, spoken = !!cfg.spk && viaVoice;   // Gesprochen nur, wenn man selbst spricht – getippt wird getippt beantwortet (auch im Max-Modus)
    ctrl = new AbortController();
    try {
      // Ohne Konto: genau eine Antwort (Themen-Tafel oder erste Frage) – jede weitere Frage erst nach kostenlosem Konto, danach geht sie automatisch raus
      if (!getAccount() && !o.entry && hist.some(m => m.role === 'assistant')) { try { window.BM && window.BM.track('Anmeldepflicht', 'Frage'); } catch (x) {}
        import('./account.js').then(m => m.openAuth({ title: L('Mit BWL Max kostenlos chatten', 'Chat with BWL Max for free'), registerTitle: L('Mit BWL Max kostenlos chatten', 'Chat with BWL Max for free'), sub: L('Kostenloses Konto – mit Google in zwei Klicks. Deine Frage schick ich danach sofort ab.', 'Free account – two clicks with Google. I’ll send your question right after.'), why: 'Frage', strong: true })).then(ok => { if (ok && getAccount()) submit(text, o); }).catch(() => {});
        throw Object.assign(new Error('need_account'), { code: 'need_account', gate: true }); }
      const messages = hist.slice(-13).map(m => ({ role: m.role, content: m.role === 'assistant' ? forHistory(m.content) : m.content }));
      while (messages.length > 1 && messages[0].role !== 'user') messages.shift();   // Verlauf beginnt immer mit einer Nutzer-Nachricht (sonst setzt der Server ein „Hallo“ davor)
      const TAFEL = L('[Tafel: Gib jedem Block an der Tafel (h3, p, ul, div.calc, div.step, div.result, table, svg) ein Attribut data-say mit genau einem kurzen Satz (höchstens 18 Wörter), warum dieser Schritt so ist – Max zeigt ihn dann mit seinem Cursor.]',
        '[Board: give every block on the board (h3, p, ul, div.calc, div.step, div.result, table, svg) a data-say attribute with exactly one short sentence (max 18 words) on why this step is the way it is – Max then points to it with his cursor.]');
      const here = STAGE ? L('Tutor-Raum', 'Tutor room') : placeLabel(), before = ls.get('tutor.asst.lastPage');
      ls.set('tutor.asst.lastPage', here);
      const WECHSEL = before && here && before !== here ? L(`[Seitenwechsel: Der Nutzer ist jetzt auf „${here}“ (vorher „${before}“). Was davor im Verlauf steht, bezog sich auf die alte Seite – das war kein Fehler, also nichts korrigieren oder entschuldigen.]`, `[Page change: the user is now on “${here}” (before: “${before}”). Earlier messages referred to the old page – that was not a mistake, so don't correct or apologise.]`) : '';
      const REF = askRef ? L(`[Bezug: Die Frage gehört zu Schritt ${askRef.i}/${askRef.n} deiner Cursor-Erklärung. Stelle: „${askRef.spot}“. Deine Erklärung dort: „${askRef.say}“. Antworte genau darauf.]`, `[Reference: the question is about step ${askRef.i}/${askRef.n} of your cursor walkthrough. Spot: “${askRef.spot}”. Your explanation there: “${askRef.say}”. Answer exactly that.]`) : '';
      if (askRef && ex) ex.ref = true;
      clearRef();
      const SEITE = pendingMap ? L(`[Seitenführung für die Seite „${here}“: Beziehe dich nur auf diese Seite und diese Elementliste. Antworte mit 1–2 kurzen Sätzen Einleitung und danach genau einem Block \`\`\`zeigen mit einer JSON-Liste von 4–7 Schritten, z. B. [{"id":"m3","say":"…"}]. Nutze nur Kennungen aus dieser Liste, in sinnvoller Reihenfolge. say = 1–2 kurze Sätze: was das ist und warum es wichtig ist – konkret, mit den Zahlen auf der Seite.\nElemente der Seite:\n${pendingMap}]`,
        `[Page tour for the page “${here}”: only refer to this page and this element list. Answer with a 1–2 sentence intro, then exactly one \`\`\`zeigen block with a JSON list of 4–7 steps, e.g. [{"id":"m3","say":"…"}]. Only use ids from this list, in a sensible order. say = 1–2 short sentences: what it is and why it matters – concrete, with the numbers on the page.\nPage elements:\n${pendingMap}]`) : '';
      pendingMap = null;
      let KNOW = ''; try { KNOW = knowledge(); } catch (e) {}
      const KURZ = spoken ? L('[Gesprochenes Gespräch: Antworte wie im echten Gespräch – höchstens 2–3 kurze Sätze, direkt auf den Punkt. Ausführliches gehört an die Tafel.]', '[Spoken conversation: answer like a real conversation – 2–3 short sentences max, straight to the point. Anything detailed goes on the board.]') : '';
      const GESPROCHEN = viaVoice ? L('[Die Nachricht kommt aus der Spracherkennung: Falsch erkannte Wörter oder Fachbegriffe deutest du sinngemäß (z. B. „Vivi“ = Wiwi, „soll anhaben“ = Soll an Haben) – ohne darauf hinzuweisen.]', '[This message comes from speech recognition: interpret misrecognised words sensibly without mentioning it.]') : '';
      const JETZT = L('[Wichtig: Schreib wie in einem guten Chat – natürlich, auf den Punkt, kein Textbaustein. Eine Kontrollfrage nur, wenn du gerade etwas Neues erklärt hast, nicht nach jeder Nachricht; höchstens ein kurzer Spruch pro Antwort und nicht immer dieselben Motive. Keine unnötigen Rückfragen: Kannst du sinnvoll loslegen, leg los (mit dem Naheliegendsten, an der Tafel) und biete danach per [[wahl:…]] die nächsten Schritte an. Frag nicht nach Skript, Altklausur oder Vorwissen, außer der Nutzer will etwas zu seinem eigenen Stoff. Beantworte immer genau die aktuelle Nachricht des Nutzers (steht ganz unten). Frühere Themen nur, wenn sie sich darauf bezieht. Alte offene Punkte aus deinem Gedächtnis (z. B. eine frühere Aufgabe) erwähnst du nur, wenn sie direkt zur aktuellen Frage passen – nie als Running Gag. Werkzeuge wie Karteikarten, Quiz oder Podcast bietest du nur an, wenn sie zum aktuellen Thema passen. Behaupte nie, eine Nachricht sei nicht angekommen. Kannst du etwas nicht, sag es klar in einem Satz und biete die beste Möglichkeit in BWL Max an.]', '[Important: always answer exactly the user’s current message (at the very bottom). Never claim a message did not arrive. If you cannot do something, say so in one sentence and offer the best option in BWL Max.]');
      let XL = '';
      if (/ex[ck]?[ce]?l|xls|tabell|vorlage|spreadsheet|sheet|formel/i.test(text)) { try { const m = await import('./xl/templates.js'); XL = L(`[Excel in BWL Max: Es gibt den Excel-Helfer mit ${m.TEMPLATES.length} geprüften Vorlagen (echte .xlsx mit Formeln zum Herunterladen), und einen Excel-Trainer (Excel lernen mit Kürzeln). Will der Nutzer eine Excel-Datei: Passt eine Vorlage, öffne sie mit [[excel:ID]] und sag in 1–2 Sätzen, was er dort eintragen muss. Passt keine, rechne die Aufgabe an der Tafel vor und sag ehrlich, dass es dafür keine fertige Vorlage gibt. Will er Excel lernen: [[excel:trainer]]. Öffnest du eine Vorlage oder den Trainer, wechselt die Seite – dann keine Tafel dazu und nicht auf die Tafel verweisen. Vorlagen-IDs: ${m.TEMPLATES.map(t => t.id).join(', ')}]`, `[Excel in BWL Max: open a matching template with [[excel:ID]], otherwise solve it on the whiteboard, to learn Excel [[excel:trainer]]. Templates: ${m.TEMPLATES.map(t => t.id + ': ' + t.title).join('; ')}]`); } catch (e) {} }
      const PFLICHT = SEITE ? '' : L('[Tafel-Regel (immer): Will der Nutzer etwas erklärt bekommen, eine Übersicht, eine Zusammenfassung, Hilfe bei einer Aufgabe oder ein Thema lernen, antwortest du SOFORT mit einer Tafel (```tafel Titel … ```) – nicht erst fragen, ob du es an die Tafel schreiben sollst, und kein Kurzskript anlegen ([[topic:…]] nur zusammen mit Karteikarten, Quiz oder Podcast). Ist wirklich unklar, was gemeint ist, frag EINMAL ganz kurz zurück und hänge die Auswahl an: [[wahl:Option A|Option B|Option C]] (2–4 kurze Optionen, die jeweils als vollständiger Wunsch funktionieren, z. B. „Erklär mir die Vollkostenrechnung“). Auch kurze Wissensfragen („Was ist X?“, „Unterschied zwischen X und Y?“, „und Z?“ als Folgefrage) bekommen eine kompakte Tafel – im Chat dann nur 1–2 Sätze. Keine Tafel nur bei Karteikarten, Podcast, Lernpfad, Quiz, Smalltalk oder einer reinen Ja/Nein-Frage.]', '[Board rule (always): if the user wants an explanation, overview, summary, help with a task or to learn a topic, answer IMMEDIATELY with a board (```tafel Title … ```) – do not ask whether to use the board and do not create a short script ([[topic:…]] only together with flashcards, quiz or podcast). If it is genuinely unclear, ask ONE short question and append the choices: [[wahl:Option A|Option B|Option C]] (2–4 short options, each a complete request). No board only for flashcards, podcast, study path, quiz, small talk or a plain yes/no question.]');
      // Max unten rechts (nicht im Tutor-Raum): erst eine kurze Chat-Antwort wie in einem guten Chat – eine Tafel nur,
      // wenn der Nutzer sie will („Tafel erstellen“, „Erkläre mir mehr“, „… an der Tafel“) oder die Seite sie braucht (Themen-Einstieg)
      const CHATMODE = !STAGE && !SEITE && !o.tafel && !o.fs && !o.entry && !o.board && !o.exam && !o.examSlug && !/\btafel\b|whiteboard/i.test(text);
      if (ex) ex.chat = CHATMODE;
      const CHATR = L('[Chat-Regel (Max unten rechts, gilt für diese Antwort): Antworte direkt im Chat – kurz, klar und fachlich sauber wie ein sehr guter Chat (meist 2–6 Sätze, bei Rechnungen die Schritte knapp untereinander, Formeln wie gewohnt gesetzt). KEINE Tafel (kein ```tafel-Block), auch nicht bei Erklär- oder Wissensfragen. Der Nutzer kann darunter selbst „Tafel erstellen“ oder „Erkläre mir mehr“ wählen – darauf nicht hinweisen.]', '[Chat rule (Max bottom right, for this reply): answer right in the chat – short, clear and correct like a very good chat (usually 2–6 sentences, calculations as brief steps, formulas typeset as usual). NO board (no ```tafel block), even for explanation questions. The user can pick “Create board” or “Explain more” below – don’t mention it.]');
      // Der Server kürzt jede Nachricht auf 6000 Zeichen (von hinten) – damit die eigentliche Frage nie abgeschnitten wird,
      // werden Seitenkontext und Wissen gekürzt, nicht die Regeln und nie die Frage.
      // Der Server kürzt JEDE Nachricht auf rund 4.000 Zeichen. Darum: Regeln als eigene Nachricht(en) vor der Frage
      // (je ≤ 3.400 Zeichen, mit kurzer Bestätigung dazwischen), die aktuelle Nachricht selbst trägt nur Frage + Kontext.
      // Ältere Nachrichten (außerhalb der 13, die der Server mitnimmt) als kurze Übersicht – so weiß Max auch, worum es vor 20 Nachrichten ging
      const older = hist.slice(0, Math.max(0, hist.length - 13)); let FRUEHER = '';
      if (older.length) { const parts = []; older.forEach(m => { if (m.role === 'user') parts.push(L('Nutzer: ', 'User: ') + m.content.replace(/\s+/g, ' ').slice(0, 110)); else { const t = (m.content.match(/```tafel[ \t]*([^\n]*)/) || [])[1]; parts.push(L('Max: ', 'Max: ') + (t ? L('Tafel „', 'board “') + t.trim().slice(0, 60) + L('“', '”') : m.content.replace(/```[\s\S]*?```/g, '').replace(/\s+/g, ' ').slice(0, 80))); } }); let sum = parts.join(' · '); if (sum.length > 1500) sum = '…' + sum.slice(-1500); FRUEHER = L('[Früher in diesem Gespräch (ältere Nachrichten, zur Orientierung): ', '[Earlier in this conversation: ') + sum + ']'; }
      const FEAT = L('[Was BWL Max alles kann (nutze es aktiv, sag nie, etwas davon ginge nicht): Erklären an der Tafel; Mitschrift im Füller-Look aus Tipp-Notizen oder Foto ([[seite:mitschrift]]); YouTube-Video → Transkript mit Zeitstempeln, daraus Lernzettel, Mitschrift, Karteikarten, Quiz oder Podcast ([[seite:video]], hat der Nutzer schon einen Link: [[seite:video:LINK]] – dann läuft es sofort los); Excel-Helfer mit 60 Vorlagen und Excel-Trainer; Karteikarten, Quiz, Podcast, Lernpfad, Lernzettel und Klausurplan aus Skript oder Thema; BWL-Trainer mit endlosen Aufgaben ([[seite:trainer]]); Rechner mit Rechenweg ([[seite:rechner]]); Fächer & Noten mit Notenziel ([[seite:faecher]]); Stundenplan ([[seite:stundenplan]]); Bibliothek mit allem Erstellten ([[seite:bibliothek]]). Fragt jemand, was du kannst, nenn kurz: Tafel, Mitschrift, YouTube-Video → Lernzettel, Excel-Helfer und Karteikarten/Quiz/Podcast. Bekommst du einen YouTube-Link, sag nicht, du könntest ihn nicht ansehen – sag, dass du das Video jetzt abschreibst, und setz [[seite:video:LINK]].]', '[What BWL Max can do: board explanations, notes ([[seite:mitschrift]]), YouTube video → transcript → study sheet, flashcards, quiz, podcast ([[seite:video:LINK]]), Excel helper, flashcards/quiz/podcast/study path/exam plan, trainer ([[seite:trainer]]), calculators ([[seite:rechner]]), subjects & grades ([[seite:faecher]]), library ([[seite:bibliothek]]).]');
      const VD = (curDoc() || {}).video ? L('[Der verbundene Stoff ist das Transkript eines Videos. Sprich vom Video, nie von Seiten, Folien oder einem Skript; nenne Stellen mit Zeitstempel (z. B. „bei 1:20“) statt (S. x).]', '[The linked material is a video transcript. Talk about the video, never pages or slides; cite timestamps (e.g. “at 1:20”) instead of (p. x).]') : '';
      const RULES = [FRUEHER, JETZT, FEAT, VD, GESPROCHEN, KURZ, maxPrompt(), MM.on() ? MM.prompt() : '', XL, CHATMODE ? CHATR : PFLICHT, CHATMODE ? '' : TAFEL].filter(Boolean);
      const packs = []; let cur = '';
      for (const r of RULES) { const r2 = r.length > 3300 ? r.slice(0, 3300) + '…]' : r; if (cur && (cur + '\n' + r2).length > 3400) { packs.push(cur); cur = r2; } else cur = cur ? cur + '\n' + r2 : r2; }
      if (cur) packs.push(cur);
      const LIM = 3600; let room = LIM - text.length - Math.min(text.length, 1202) - [WECHSEL, REF].join('\n').length - 160;
      const fit = x => { x = String(x || ''); if (room <= 0 || !x) return ''; const y = x.length > room ? x.slice(0, Math.max(0, room - 1)) + '…' : x; room -= y.length + 1; return y; };
      const SEITE2 = fit(SEITE), ctx2 = fit(ctxLine), KNOW2 = fit(KNOW);
      // Erklär-/Wissensfrage: Tafel-Pflicht direkt an der Frage (Regeln weiter oben gehen sonst unter)
      const ASKB = !SEITE && !/karteikart|podcast|lernpfad|quiz|abfrag|excel|vorlage/i.test(text) && /^(was (ist|sind|bedeutet|heißt|macht|versteht)|wie (funktioniert|rechne|berechne|geht|bilde|buche|ermittle)|warum|wieso|weshalb|erklär|erkläre|unterschied|und (was|wie)|kannst du (mir )?(das |die |den )?.{0,40}erklär)|\b(unterschied zwischen|was ist der unterschied|erklär mir|vs\.?)\b|^und [^?]{2,40}\?$/i.test(text.trim());
      const TAFNOW = CHATMODE ? CHATR : o.tafel ? L('[Der Nutzer will das jetzt an der Tafel: Antworte mit einer Tafel (```tafel Titel … ```), Schritt für Schritt mit Beispiel, und im Chat nur 1–2 Sätzen.]', '[The user wants this on the board now: answer with a board (```tafel Title … ```), step by step with an example, and only 1–2 sentences in chat.]') : ASKB ? L('[Das ist eine Erklär-/Wissensfrage: Antworte mit einer kompakten Tafel (```tafel Titel … ```) und im Chat nur 1–2 Sätzen.]', '[This is an explanation question: answer with a compact board (```tafel Title … ```) and only 1–2 sentences in chat.]') : '';
      const pre = [ctx2, KNOW2, WECHSEL, REF, SEITE2, TAFNOW].filter(Boolean).join('\n');
      const q1 = text.length > 1200 ? text.slice(0, 1200) + ' …' : text;
      messages[messages.length - 1].content = L('[Aktuelle Nachricht des Nutzers – darauf antwortest du:]', '[Current user message – answer this:]') + '\n' + q1 + (pre ? '\n\n' + pre : '') + '\n' + L('[Nachricht des Nutzers (dieselbe wie oben):]', '[User message (same as above):]') + '\n' + text;
      if (packs.length) {
        // Server nimmt höchstens 14 Nachrichten – Regeln sollen keinen Verlauf verdrängen: erst an frühere (kurze) Nutzer-Nachrichten
        // anhängen, nur wenn das nicht reicht, als eigenes Nachrichtenpaar.
        const head = L('[Regeln für deine Antworten in diesem Gespräch – befolgen, nicht beantworten:]\n', '[Rules for your replies in this conversation – follow, do not answer:]\n'), tail = L('\n\n[Frühere Nachricht des Nutzers:]\n', '\n\n[Earlier user message:]\n');
        const left = [];
        const slots = messages.slice(0, -1).map((m, k) => k).filter(k => messages[k].role === 'user').reverse();
        for (const p of packs) { const k = slots.find(k => messages[k].content.length + p.length + head.length + tail.length <= 3800 && !messages[k]._r); if (k == null) { left.push(p); continue; } messages[k] = { role: 'user', content: head + p + tail + messages[k].content, _r: 1 }; }
        if (left.length) {
          const ack = L('Verstanden – ich halte mich daran.', 'Understood.');
          messages.splice(messages.length - 1, 0, ...left.flatMap(p => [{ role: 'user', content: head + p }, { role: 'assistant', content: ack }]));
          while (messages.length > 14) messages.shift();
          while (messages.length && messages[0].role !== 'user') messages.shift();
        }
        messages.forEach(m => { delete m._r; });
      }
      const payload = { messages, opts: Object.assign({ mode: maxMode(), spice: getSpice(), voice: spoken, assistant: true, mem: Mem.memOn() }, o.entry ? { entry: true } : {}) };
      const d = curDoc();
      const mat = STAGE && STAGE.material ? STAGE.material(text) : null;
      if (mat) Object.assign(payload, mat);
      else if (d) Object.assign(payload, { material: forChat(d, text + ' ' + visibleText(400)), docName: d.name });
      else if (!STAGE && wantsLibrary(text)) { const lm = libraryMaterial(text); if (lm) Object.assign(payload, lm); }   // auf Wunsch: alles Eigene durchsuchen
      if (pasted) { payload.material = (payload.material ? payload.material + '\n\n' : '') + L('### Vom Nutzer eingefügter Text\n', '### Text pasted by the user\n') + pasted; payload.docName = payload.docName ? payload.docName + L(' + eingefügter Text', ' + pasted text') : L('Eingefügter Text', 'Pasted text'); }
      // >>> Sofort-Tafel (boards.js): Themen-Einstieg mit gespeicherter Tafel → kein KI-Aufruf, sonst live
      let r = inst ? await instantReply(o) : o.examSlug ? await examReply(o.examSlug) : null;
      // Antwort-Bibliothek: typische Fragen mit geprüfter, gespeicherter Antwort – ohne KI-Aufruf (nur ohne Skript/Material/Einstieg, nur Deutsch)
      if (!r && !inst && !o.examSlug && !o.entry && !d && !mat && !pasted && !payload.material && L('de', 'en') === 'de') { try { const { bibAntwort } = await import('./antwortbib.js'); r = await bibAntwort(text, { verlauf: hist.filter(m => m.role === 'user').length - 1, chat: CHATMODE }); } catch (e) { r = null; } }
      if (!r) { if ((inst || o.examSlug) && o.board) showBuilding(String(o.board)); r = await ask('chat', payload, { signal: ctrl.signal }); }
      // <<< Sofort-Tafel
      if (my !== gen) return;
      const raw = String(r.text || '').slice(0, 12000);
      hist.push({ role: 'assistant', content: raw });
      try { Mem.remember('user', text); Mem.remember('assistant', raw); } catch (x) {}
      hist = hist.slice(-40); ls.set(CHAT, hist);
      ex.model = r.model || ''; ex.tools = r.tools || []; ex.rp = r.rechenpruefung || null; ex.src = d ? (d.video ? 'video' : d.generated ? 'max' : 'doc') : '';
      await answer(raw, my, spoken, ex);
      try { STAGE?.onAnswer?.(parse(raw)); } catch (e) {}
    } catch (e) {
      if (hist[hist.length - 1]?.role === 'user' && hist[hist.length - 1].content === text) hist.pop();
      // Konto nötig beim Einstieg oder in den ersten 90 Sekunden: kein Fenster, das alles blockiert – Max sagt es ruhig im Chat
      const acc = e?.code === 'need_account' && (o.entry || e.gate || performance.now() < 90000);
      const other = !acc && o.entry && e?.name !== 'AbortError' && !['cap', 'limit', 'need_account'].includes(e?.code);
      if ((acc || other) && ex && my === gen) {
        endBuilding(); setState('idle'); fc.pulse(acc ? 'happy' : 'sad', 900);
        ex.a.hidden = false; ex.done = true;
        ex.aTx.replaceChildren(h('span', {}, acc ? L('Für die nächste Erklärung brauchst du ein kostenloses Konto – dauert 30 Sekunden, und alles, was du hier schon gemacht hast, bleibt erhalten.', 'For the next explanation you need a free account – takes 30 seconds, and everything you’ve done here stays.')
          : L('Da hat gerade die Verbindung gehakt. Tipp kurz auf „Nochmal“, dann bau ich dir die Tafel.', 'The connection just hiccuped. Tap “Try again” and I’ll build your board.')));
        ex.aX.replaceChildren(acc
          ? h('button', { class: 'ai-cmd', type: 'button', onclick: async () => { const { openLogin } = await import('./account.js'); if (await openLogin({ mode: 'register' })) submit(text, o); } }, L('Kostenloses Konto erstellen', 'Create free account'))
          : h('button', { class: 'ai-cmd', type: 'button', onclick: () => { ex.aX.replaceChildren(); submit(text, o); } }, L('Nochmal', 'Try again')));
        capScroll();
        return;
      }
      if (ex) { ex.aTx.replaceChildren(); ex.a.hidden = true; ex.done = true; }
      endBuilding();
      if (my !== gen) return;
      setState('idle', e?.name === 'AbortError' ? L('Gestoppt.', 'Stopped.') : undefined);
      if (e?.name !== 'AbortError') { fc.pulse('sad', 1400); apiError(e, () => submit(text, o)); }
    } finally { if (my === gen) ctrl = null; }
  }

  async function answer(raw, my, spoken, ex) {
    if (ex && ex.a) ex.a.hidden = false;
    const p = parse(raw);
    let txt = p.text || (p.boards.length ? L('Schau an die Tafel.', 'Look at the board.') : p.cmds.length ? L('Mach ich.', 'On it.') : '…');
    // Themen-Einstieg (z. B. aus Google Ads): erklärt wird nur rechts an der Tafel – links steht nur ein kurzer Satz plus Kontrollfrage, damit man antwortet
    const calm = !!(ex && ex.entry && !ex.exam && p.boards.length);
    if (calm && Entry.hasMiniCheck(ex.slug)) txt = L('Alles Wichtige steht rechts an der Tafel. Nach dem ersten Abschnitt wartet ein Mini-Check – 3 Fragen, 30 Sekunden. Mal sehen, ob’s sitzt.', 'Everything’s on the board on the right. After the first section there’s a mini check – 3 questions, 30 seconds.');
    else if (calm) { const kq = (txt.match(/Kontrollfrage:\s*([\s\S]+)$/i) || [])[1]; txt = kq ? L(`Alles Wichtige steht rechts an der Tafel. Wenn du durch bist: ${kq.trim()}`, `Everything’s on the board on the right. When you’re done: ${kq.trim()}`) : L('Alles Wichtige steht rechts an der Tafel. Wenn was hakt, frag mich einfach hier.', 'Everything’s on the board on the right. If something’s unclear, just ask me here.'); }
    const aEl = ex.aTx;
    // Tafel(n) auf die Seite – und ins Skript, damit sie auch im Tafel-Tab liegen
    let t = null;
    const wasBuilding = building;
    if (p.boards.length) { building = false; clearInterval(bldT); } else endBuilding();
    if (p.boards.length) {
      if (ovNext || (wasBuilding && /Überblick|overview/i.test(buildTitle))) p.boards.forEach(b => overviewB.add(b));
      ovNext = false;
      if (ex && ex.entry) p.boards.forEach(b => { b.entry = true; b.slug = ex.slug; });
      if (ex && ex.exam) p.boards.forEach(b => { b.exam = true; b.entry = true; b.pair = ex.exam; b.slug = ex.exam.slug; if (!ex.exam.pairB || !boards.includes(ex.exam.pairB)) ex.exam.pairB = b; });
      root.classList.remove('m-pchat');
      // Jede Tafel landet automatisch in der Bibliothek – mit Überschrift und Beschreibung
      const lastQ = [...hist].reverse().find(m => m.role === 'user')?.content || '';
      const asPage = MOB.matches && !!(ex && ex.entry);   // Themenseite am Handy: steht sofort da, ohne Einblenden und ohne Hinweis
      if (!ex.sketch) keepBoards(p.boards, { doc: curDoc(), question: lastQ, answer: p.text, quiet: asPage });
      { const same = (x, y) => x.title === y.title && x.html === y.html; boards = boards.filter(x => !p.boards.some(y => same(x, y))).concat(p.boards).slice(-12); bIdx = boards.length - p.boards.length; }
      t = drawBoard(!asPage); openBoard(); whenWritten(t);
      root.classList.toggle('ai-wide', !!(ex && ex.fs && !MOB.matches));   // aus der Übersicht: Erklärung groß, wie eine eigene Seite
    }
    else if (MOB.matches && boardOpen && !boardMin && !ex.ref && !tourActive() && !root.classList.contains('m-pchat')) minBoard(true, true);   // nur am Handy: am Laptop steht der Chat ja daneben, die Tafel bleibt offen   // neue Antwort ohne Tafel: alte Tafel zur Seite – außer die Frage galt genau dieser Tafel
    // Befehle sofort ausführen, als kleine Häkchen unter der Antwort
    const acts = p.acts.map(a => ({ a, href: ACTS[a][1](curDoc() || S.doc) })).filter(x => x.href);
    const extras = [...p.cmds.map(c => cmdChip(c)), ...acts.map(({ a, href }) => h('a', { class: 'ai-cmd link', href }, ACTS[a][0]))];
    p.boards.forEach(b => extras.push(boardBtn(b)));
    if (!STAGE && route().tab && route().tab !== 'room' && (p.boards.length || (p.text || '').length > 280)) extras.push(h('a', { class: 'ai-cmd link ai-room', href: '#/app/tutor', onclick: () => ls.set('tutor.room.continue', 1) }, h('span', { class: 'ck', html: ico('right') }), L('Im Tutor weitermachen', 'Continue in the tutor')));
    if (ex.model !== undefined) extras.push(aiTag(ex.tools, raw, ex.src, ex.rp));
    if (ex.model !== undefined && ex.a && !calm) { const sg = siegel(ex.rp, raw, ex.src); if (sg) { ex.a.querySelector(':scope > .vt-siegel')?.remove(); ex.a.insertBefore(sg, ex.a.firstChild); } }
    // Wie bei ChatGPT: unter jeder Antwort Kopieren, Nochmal, Einfacher, Kürzer, Beispiel – ein Klick statt neu tippen
    if (!ex.sketch && !calm && ex.model !== undefined && p.text) {
      const qb = (icon, label, fn) => h('button', { class: 'ai-act', type: 'button', title: label, 'aria-label': label, onclick: fn }, h('span', { html: icon }), h('span', { class: 'ai-actl' }, label));
      const CP = '<svg class="ico" viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>';
      const RG = '<svg class="ico" viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-2.3 5.6"/><path d="M20 4v7h-7"/></svg>';
      const plainAns = txt.replace(/[*_#`]/g, '');
      // Chat-Antwort ohne Tafel: zuerst die zwei Wege zur Tafel
      if (ex.a) ex.a.classList.toggle('chat', !!(ex.chat && !p.boards.length));   // Chat-Antwort ohne Tafel: steht komplett da, nicht auf 3 Zeilen gekürzt
      if (ex.chat && !p.boards.length) extras.push(h('div', { class: 'ai-tafgo' },
        h('button', { class: 'ai-tg primary', type: 'button', onclick: () => submit(L('Erstelle mir dazu eine Tafel – kompakt, Schritt für Schritt, mit Beispiel.', 'Make me a board on this – compact, step by step, with an example.'), { tafel: true, show: L('Tafel erstellen', 'Create board') }) }, h('span', { html: ico('board') }), L('Tafel erstellen', 'Create board')),
        h('button', { class: 'ai-tg', type: 'button', onclick: () => submit(L('Erkläre mir das ausführlicher an der Tafel – Schritt für Schritt, mit Beispiel und den typischen Klausurfehlern.', 'Explain this in more detail on the board – step by step, with an example and the typical exam mistakes.'), { tafel: true, show: L('Erkläre mir mehr', 'Explain more') }) }, h('span', { html: ico('bulb') }), L('Erkläre mir mehr', 'Explain more'))));
      extras.push(h('div', { class: 'ai-acts' },
        qb(CP, L('Kopieren', 'Copy'), e => { try { navigator.clipboard.writeText(plainAns); const b = e.currentTarget; b.classList.add('ok'); b.querySelector('.ai-actl').textContent = L('Kopiert', 'Copied'); setTimeout(() => { b.classList.remove('ok'); b.querySelector('.ai-actl').textContent = L('Kopieren', 'Copy'); }, 1600); } catch (x) {} }),
        qb(RG, L('Nochmal anders', 'Try differently'), () => submit(L('Erklär das bitte nochmal anders – anderer Ansatz, anderes Beispiel.', 'Explain that again differently – another approach, another example.'))),
        qb(ico('bulb'), L('Einfacher', 'Simpler'), () => submit(L('Erklär das nochmal einfacher, wie für jemanden ohne Vorwissen.', 'Explain that more simply, as if I had no background.'))),
        qb(ico('note'), L('Kürzer', 'Shorter'), () => submit(L('Fass das kürzer zusammen – nur das Wichtigste für die Klausur.', 'Summarise that shorter – only what matters for the exam.'))),
        qb(ico('calc'), L('Beispiel', 'Example'), () => submit(L('Gib mir dazu ein konkretes Rechenbeispiel aus der Praxis.', 'Give me a concrete worked example from practice.')))));
    }
    ex.aX.replaceChildren(...(ex.sketch ? [] : calm ? (ex.model !== undefined ? extras.slice(-1) : []) : extras));
    srLive.textContent = txt.replace(/[*_#`]/g, '').slice(0, 600);
    if (!open) unread(true);
    const willSpeak = spoken && cfg.spk && !!p.text;
    // Gesprochene Antwort mit Tafel (Laptop): danach spricht Max die Tafel-Schritte selbst, der Cursor zeigt nur mit –
    // weiter zuhören erst, wenn er damit fertig ist
    vTour = false;   // Tafel-Führung startet nur noch per Klick auf den Cursor-Button (sonst zu viel auf einmal)
    if (vTour && autoVoice()) boardSteps(t).forEach(st => prefetchSpeech(st.say));
    if (willSpeak) {
      await speak(ex.voice || p.text, my, txt, t, ex);   // Sketch: eigene Aussprache-Fassung möglich (z. B. „Proff“ statt „Prof.“)
    } else {
      setState('idle'); fc.pulse('happy', 900);
      const pr = typeIt(aEl, txt, { scroll: capScroll });
      if (t) { const t0 = performance.now(), dur = ex && ex.entry ? 2200 : Math.max(1200, txt.split(/\s+/).length * 30); writeAlong(t, () => (performance.now() - t0) / dur); }   // Themen-Einstieg: kurz einblenden (~2 s), keine Führung
      ex.done = true;
      await pr;
      if (my === gen) afterAnswer(p);
    }
    if (my === gen) runTours(p, t, vTour, !!(ex && ex.entry)); else vTour = false;
  }
  // ---------- Max-Cursor: Tafel Block für Block erklären, oder echte Stellen der Seite zeigen ----------
  function curStart() { const rf = STAGE ? [...document.querySelectorAll('.room .rm-fs')].find(e => e.getBoundingClientRect().width > 0) : null; const r = (rf || (open ? fEl : bubFace)).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * .4 }; }
  // Max spricht einen Cursor-Schritt (gleiche Stimme, gleicher Zwischenspeicher wie die Antwort)
  // Nie ungefragt vorlesen: Max spricht nur, wenn man selbst per Stimme mit ihm redet (oder im Creator Mode)
  const autoVoice = () => viaVoice || Creator.active();
  async function sayStep(text) {
    if (!autoVoice()) return;
    const my = gen;
    for (const c of speechChunks(speakMath(text, getOutLang() === 'en').slice(0, 600))) {
      let url; try { url = await (TTSC.get(c) || ttsUrl(c)); } catch (e) { return; }
      if (my !== gen || !cfg.spk) { free(url); return; }
      audio.src = url; audio.volume = clamp(+ls.get('tutor.vol', 1), 0, 1); setState('speak');
      await new Promise(r => { audio.onended = r; audio.onpause = r; audio.onerror = r; audio.play().catch(r); });
      free(url);
      if (my !== gen) return;
    }
    if (my === gen) setState('idle');
  }
  function startTour(steps, spoken) {
    hideQuip();
    const dockAt = () => (STAGE || open ? isl : bub).getBoundingClientRect();
    return tour(steps, Object.assign({ startAt: curStart(), dockAt, onStep: s => MM.reveal(s.el), onAsk: ref => { if (!open) setOpen(true); setRef(ref); setTyping(true); } },
      spoken ? Object.assign({ onEnd: () => { MM.revealAll(); vTour = false; try { audio.pause(); } catch (e) {} setState('idle'); if (spoken !== 'klick') afterAnswer(); } }, autoVoice() ? { voice: sayStep } : {}) : {}));
  }
  // „Frage“ in der Cursor-Blase: Max weiß, welche Stelle gemeint ist
  let askRef = null;
  const refTx = h('span', { class: 'ai-ref-t' });
  const refChip = h('div', { class: 'ai-ref', hidden: true }, h('span', { class: 'ai-ref-i', html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3.5 18.5 11 12.4 12.4 9.6 18.6z"/></svg>' }), refTx,
    h('button', { class: 'ai-ref-x', type: 'button', 'aria-label': L('Bezug entfernen', 'Remove reference'), html: ico('x'), onclick: e => { e.stopPropagation(); clearRef(); inp.focus({ preventScroll: true }); } }));
  // eingefügter langer Text hängt als Kontext an der nächsten Frage
  let attachTx = '';
  const attTx = h('span', { class: 'ai-ref-t' });
  const attChip = h('div', { class: 'ai-ref att', hidden: true }, h('span', { class: 'ai-ref-i', html: ico('file') }), attTx,
    h('button', { class: 'ai-ref-x', type: 'button', 'aria-label': L('Text entfernen', 'Remove text'), html: ico('x'), onclick: e => { e.stopPropagation(); clearAttach(); inp.focus({ preventScroll: true }); } }));
  function setAttach(t) {
    attachTx = String(t).slice(0, 60000);
    attTx.replaceChildren(h('b', {}, L('Eingefügter Text', 'Pasted text')), ' · ' + attachTx.length.toLocaleString('de-DE') + L(' Zeichen', ' chars'));
    attChip.hidden = false; root.classList.add('has-att');
    inp.dataset.phLock = L('Was soll ich damit machen?', 'What should I do with it?'); inp.placeholder = inp.dataset.phLock;
  }
  function clearAttach() { attachTx = ''; attChip.hidden = true; root.classList.remove('has-att'); if (!askRef) delete inp.dataset.phLock; }
  function addFiles(fs) {
    fs = (fs || []).filter(f => f && f.size);
    if (!fs.length) return;
    ls.set('tutor.attach.room', 1);   // nach dem Einlesen zurück in den Tutor-Raum, mit genau diesem Skript
    import('./app.js').then(m => m.startUpload(fs));
  }
  inp.addEventListener('paste', e => {
    const fs = [...(e.clipboardData?.files || [])];
    if (fs.length) { e.preventDefault(); addFiles(fs); return; }
    const tx = e.clipboardData?.getData('text/plain') || '';
    if (tx.length > 600) { e.preventDefault(); setAttach(tx); }
  });
  // Reinziehen auf Max (außerhalb des Raums – dort fängt der Raum es selbst)
  const hasFiles = e => [...(e.dataTransfer?.types || [])].includes('Files');
  document.addEventListener('dragover', e => { if (STAGE || !open || !hasFiles(e)) return; const on = !!e.target.closest?.('.asst'); root.classList.toggle('dropping', on); if (on) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
  document.addEventListener('dragleave', e => { if (!e.relatedTarget) root.classList.remove('dropping'); });
  document.addEventListener('drop', e => { root.classList.remove('dropping'); if (STAGE || !open || !hasFiles(e) || !e.target.closest?.('.asst')) return; e.preventDefault(); addFiles([...(e.dataTransfer.files || [])]); });
  // Kontingent: nur wenn’s knapp wird, ein leiser Hinweis – nie ein Zähler „x / 40“
  const lowChip = h('button', { class: 'ai-low', type: 'button', hidden: true, onclick: () => (getAccount() ? import('./ic.js').then(m => m.innerCircle({ reason: lowChip.textContent })) : import('./account.js').then(m => m.openLogin({ title: L('Mehr mit kostenlosem Konto', 'More with a free account') }))) });
  const paintLow = () => {
    const q = currentQuota(); const acc = getAccount();
    const left = q && q.limit ? Math.max(0, (q.limit - (q.used || 0))) : null;
    const show = left != null && left <= 8 && !(acc && acc.pro && left > 0);
    lowChip.hidden = !show;
    if (show) lowChip.textContent = left === 0 ? L('Für heute aufgebraucht', 'Used up for today') : left === 1 ? L('Noch 1 Antwort heute', '1 answer left today') : L(`Noch ${left} Antworten heute`, `${left} answers left today`);
    lowChip.classList.toggle('zero', left === 0);
    lowChip.disabled = !!(acc && acc.pro);
  };
  onQuota(paintLow);
  isl.appendChild(h('div', { class: 'ai-chips' }, refChip, attChip, lowChip));
  // „+ Dokument“: Feld zum Reinziehen – oder Datei auswählen, oder ⌘V
  const MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  const dropZone = h('div', { class: 'ai-dz' },
    h('span', { class: 'ai-dzi', html: ico('upload') }),
    h('b', {}, L('Dokument hierher ziehen', 'Drag your document here')),
    h('small', {}, L('PDF, PowerPoint, Word, Foto oder Video', 'PDF, PowerPoint, Word, photo or video')),
    h('button', { class: 'btn sm primary', type: 'button', onclick: e => { e.stopPropagation(); attIn.click(); } }, L('Datei auswählen', 'Choose a file')),
    h('small', { class: 'ai-dzk' }, L(`oder kopieren und mit ${MAC ? '⌘' : 'Strg'} + V ins Eingabefeld einfügen`, `or copy it and paste into the input with ${MAC ? '⌘' : 'Ctrl'} + V`)));
  const dropPop = h('div', { class: 'ai-drop', hidden: true, role: 'dialog', 'aria-label': L('Dokument hinzufügen', 'Add a document') },
    h('button', { class: 'ai-dropx', type: 'button', 'aria-label': L('Schließen', 'Close'), html: ico('x'), onclick: e => { e.stopPropagation(); toggleDrop(false); } }), dropZone);
  isl.appendChild(dropPop);
  function toggleDrop(v) {
    const on = v === undefined ? dropPop.hidden : !!v;
    dropPop.hidden = !on; attBtn.classList.toggle('on', on); attBtn.setAttribute('aria-expanded', on ? 'true' : 'false');
  }
  ['dragenter', 'dragover'].forEach(ev => dropPop.addEventListener(ev, e => { if (!hasFiles(e)) return; e.preventDefault(); e.stopPropagation(); e.dataTransfer.dropEffect = 'copy'; dropZone.classList.add('over'); }));
  dropPop.addEventListener('dragleave', e => { if (!dropPop.contains(e.relatedTarget)) dropZone.classList.remove('over'); });
  dropPop.addEventListener('drop', e => { e.preventDefault(); e.stopPropagation(); dropZone.classList.remove('over'); const fs = [...(e.dataTransfer.files || [])]; if (fs.length) { toggleDrop(false); addFiles(fs); } });
  document.addEventListener('pointerdown', e => { if (!dropPop.hidden && !dropPop.contains(e.target) && !attBtn.contains(e.target)) toggleDrop(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !dropPop.hidden) toggleDrop(false); });
  attIn.addEventListener('change', () => toggleDrop(false));
  function setRef(r) {
    const spot = spotText(r.el, 64) || r.say.slice(0, 64);
    askRef = { i: r.i, n: r.n, say: r.say, spot: spotText(r.el, 160) || r.say };
    refTx.replaceChildren(h('b', {}, L(`Frage zu ${r.i}/${r.n}`, `About ${r.i}/${r.n}`)), ' · ' + spot);
    refChip.hidden = false; root.classList.add('has-ref');
    inp.dataset.phLock = L('Deine Frage zu dieser Stelle …', 'Your question about this spot …'); inp.placeholder = inp.dataset.phLock;
  }
  function clearRef() { askRef = null; refChip.hidden = true; root.classList.remove('has-ref'); if (!attachTx) delete inp.dataset.phLock; }
  addEventListener('hashchange', () => { if (askRef) clearRef(); });
  async function runTours(p, t, spoken, noAuto = false) {
    if (p.tour && p.tour.length && !noAuto) {   // Themen-Einstieg: keine automatische Cursor-Führung – nur per Knopf
      const steps = p.tour.map(x => ({ el: byMxId(x.id), say: x.say })).filter(x => x.el);
      if (!steps.length) return;
      if (!STAGE && open) closeAnimated();   // Seite frei machen – Max zeigt direkt auf ihr
      setTimeout(() => startTour(steps), STAGE ? 200 : 520);
      return;
    }
    if (!t || !t.isConnected) return;
    // warten, bis die Tafel fertig geschrieben ist
    for (let k = 0; k < 40 && t.isConnected && t.querySelector('.ai-hide'); k++) await sleep(120);
    const steps = boardSteps(t);
    drawTourBtn();
    if (MM.on()) { if (steps.length && autoVoice()) { startTour(steps, true); return; } MM.revealAll(t); }   // Max-Modus: gesprochen führt Max sofort durch die Tafel, getippt steht die Übersicht direkt da
    if (spoken) { vTour = false; afterAnswer(); }
  }
  function drawTourBtn() { const st = boardSteps(bArea.querySelector('.tafel')); bTour.hidden = st.length < 2; }
  // „Klick mich – ich führ dich durch“: Max liest die Seite und zeigt dir mit dem Cursor, worauf es ankommt
  function pageTour() {
    stopTour();
    // Im Tutor-Raum wechselt die Ansicht beim Fragen ins Gespräch – die Seitenkarte entsteht erst danach
    if (STAGE) { pendingMap = LAZY_MAP; submit(L('Führ mich durch den Tutor-Raum – zeig mir mit deinem Cursor, was hier wichtig ist und wie ich es nutze.', 'Walk me through the tutor room – show me with your cursor what matters here and how to use it.')); return; }
    const m = pageMap();
    setOpen(true);
    if (!m.count) { submit(L('Wobei kann ich dir auf dieser Seite helfen?', 'How can I help you on this page?')); return; }
    pendingMap = m.text;
    const pl = placeLabel();
    submit(L(`Führ mich durch die Seite „${pl}“ – zeig mir mit deinem Cursor, was hier wichtig ist und wie ich es nutze.`, `Walk me through the page “${pl}” – show me with your cursor what matters here and how to use it.`));
  }
  function favChip(it) { return favStar(() => it, { label: true, cls: 'ai-cmd ai-fav' }); }
  // Getippte Antwort nachträglich anhören
  function listenBtn(text, txt, ex) {
    const b = h('button', { class: 'ai-cmd ai-hear', type: 'button', html: SVG.spkOn + '<span>' + L('Anhören', 'Listen') + '</span>' });
    b.onclick = async () => {
      if (state === 'think') return;
      if (state === 'speak') { stopAll(true); return; }
      unlockAudio();
      const my = ++gen; ctrl = new AbortController(); b.classList.add('on');
      try { await speak(text, my, txt, null, ex); } finally { b.classList.remove('on'); if (my === gen) ctrl = null; ex.aTx.replaceChildren(richText(txt)); }
    };
    return b;
  }
  let vTour = false;
  function afterAnswer() {
    if (vTour) return;   // Max erklärt gleich noch die Tafel – erst danach wieder zuhören
    // Sprachgespräch: Max hört danach direkt weiter zu
    if (viaVoice && open && state === 'idle' && !typing && !document.hidden) setTimeout(() => { if (viaVoice && open && state === 'idle' && !typing && !document.hidden) startListen({ followup: true }); }, 450);
  }

  // ---------- Vorlesen (Text + Tafel laufen mit der Stimme) ----------
  function unlockAudio() { if (state === 'speak') return; try { audio.src = SILENT; audio.play().catch(() => {}); } catch (e) {} }
  // Vorlesen in Stücken: der erste Satz geht sofort los, der Rest wird geholt, während Max schon spricht
  function speechChunks(text) {
    const sents = String(text).replace(/\s+/g, ' ').trim().match(/(?:[^.!?…:;]|[.:](?=\d))+[.!?…:;]+["“”»«)]*\s*|(?:[^.!?…:;]|[.:](?=\d))+$/g) || [text];
    const out = []; let cur = '';
    for (const s0 of sents) {
      const s1 = s0.trim(); if (!s1) continue;
      const lim = out.length === 0 ? 170 : 2500;   // höchstens zwei Stücke: jedes Vorlesen kostet eine Einheit
      if (cur && (cur.length + s1.length + 1 > lim || (out.length === 0 && cur.length >= 60))) { out.push(cur); cur = s1; }
      else cur = cur ? cur + ' ' + s1 : s1;
    }
    if (cur) out.push(cur);
    return out.length ? out : [text];
  }
  // Sketch-Sätze vorab laden und behalten: jeder Take klingt exakt gleich und startet ohne Wartezeit
  const TTSC = new Map(), KEEP = new Set();
  const free = u => { if (!KEEP.has(u)) URL.revokeObjectURL(u); };
  // Stimme hat für heute Pause (Kosten-Bremse): einmal Bescheid sagen, Text läuft normal weiter
  const dayKey = () => new Date().toISOString().slice(0, 10);
  const voiceOff = () => ls.get('tutor.voiceOff', '') === dayKey();
  const ttsUrl = (s, signal) => (voiceOff() ? Promise.reject(Object.assign(new Error('voice_off'), { code: 'voice_off' })) : ask('tts', { text: s, opts: { voice: getVoice() } }, { signal })).catch(e => {
    if (e && e.code === 'voice_off' && !voiceOff()) { ls.set('tutor.voiceOff', dayKey()); toast(e.message || L('Für heute macht meine Stimme Pause – schreiben geht ganz normal weiter.', 'My voice is taking a break for today – chatting works as usual.'), 6000); }
    throw e;
  }).then(r => {
    const bin = atob(r.audio || ''); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return URL.createObjectURL(new Blob([u8], { type: r.mime || 'audio/mpeg' }));
  });
  function prefetchSpeech(text) {
    speechChunks(speakMath(text, getOutLang() === 'en').slice(0, 2500)).forEach(s => {
      if (TTSC.has(s)) return;
      const p = ttsUrl(s); TTSC.set(s, p);
      p.then(u => KEEP.add(u)).catch(() => TTSC.delete(s));
    });
  }
  // Creator Mode, Sketch Designwechsel: Farbe auf Gelb / zurück auf Grün → Max sagt seinen Satz (Stimme + Sprechanimation)
  let dressQ = Promise.resolve();   // Sätze laufen nacheinander, nie doppelt, nie übereinander
  addEventListener('bm:dressline', e => {
    const ln = Creator.designLine(e.detail.from, e.detail.to); if (!ln) return;
    let played = false;
    e.detail.line = { say: ln.say, play: () => { if (played) return dressQ; played = true; return (dressQ = dressQ.then(() => sayStep(ln.voice || ln.say)).catch(() => {})); } };
  });
  if (getSession()) Creator.load().then(okC => { if (!okC) return; ['gelb', 'gruen'].forEach(k => { const l = Creator.designLine(k === 'gruen' ? 'gelb' : 'std', k); if (l) prefetchSpeech(l.voice || l.say); }); }).catch(() => {});
  // Creator Mode: Weiter per Taste (→ oder Bild runter, auch Presenter-Fernbedienung) – Max muss nichts hören, kein Mikro nötig
  document.addEventListener('keydown', e => {
    if (!Creator.canKey() || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (!['ArrowRight', 'PageDown'].includes(e.key)) return;
    const el = document.activeElement; if (el && /^(INPUT|TEXTAREA)$/.test(el.tagName) && el.value) return;
    e.preventDefault(); e.stopPropagation();
    if (state === 'think') return;
    submit('weiter', { sketchKey: true });
  }, true);
  // Creator Mode: feste Szene abspielen – gleicher Weg wie eine echte Antwort (Stimme, Tafel, Mimik), aber ohne KI
  async function playSketch(text, r) {
    (r.prefetch || []).forEach(s => s && s.say && !s.silent && prefetchSpeech(s.voice || s.say));
    if (r.prep) sketchDoc(r.prep).catch(() => {});   // Video-Skript schon beim Scharfschalten anlegen – dann startet der Plan direkt nach Max' Satz
    if (!r.step) { if (curEx && !curEx.done) dropEx(); setState('idle', r.msg); if (r.miss) afterAnswer(); return; }   // nicht erkannt: Frage verwerfen, Max hört direkt wieder zu
    const s = r.step;
    if (s.quiz) [...(s.quiz.questions || []).flatMap(x => [x.q, x.say]), s.quiz.outroSay].filter(Boolean).forEach(prefetchSpeech);   // Quiz-Sätze sofort vorladen
    if (state === 'speak') { try { audio.pause(); } catch (e) {} }
    vTour = false; if (tourActive()) stopTour();
    unlockAudio(); if (!s.silent) prefetchSpeech(s.voice || s.say);
    if (MOB.matches) fold(false);
    const q = s.hint || text;   // im Bild steht der Skript-Satz, nie die (evtl. falsche) Transkription
    capQuestion(q); capQ.classList.remove('live'); capThinking();
    const ex = curEx; if (!ex) return; ex.sketch = true; ex.voice = s.voice || '';
    try { STAGE?.onAsk?.(q); } catch (e) {}
    const my = ++gen; ctrl = new AbortController();
    const raw = s.say + (s.board ? `\n\n\`\`\`tafel ${s.board.title}\n${s.board.html}\n\`\`\`` : '');
    try {
      await answer(raw, my, !s.silent, ex);   // silent: nur Text (z. B. für Screenshots)
      try { STAGE?.onAnswer?.(parse(raw)); } catch (e) {}
      if (my === gen && s.face) { fc.pulse(s.face, 2400); bf.pulse(s.face, 2400); }
    } finally { if (my === gen) ctrl = null; }
    if (s.plan && my === gen) sketchPlan(s.plan);
    if (s.quiz && my === gen) {   // Quiz im normalen Tafel-Design: Max baut es, liest vor, du antwortest, Max erklärt
      let c = null; for (let k = 0; k < 40 && !(c = entryCtx()); k++) await new Promise(r => setTimeout(r, 150));
      if (c && my === gen) await Entry.fixedQuiz(c, s.quiz, { speak: t => sayStep(t) });
    }   // direkt nach dem gesprochenen Satz: echter Klausurplan mit Erstell-Animation
  }
  // eigenes Video-Skript (nie ein echtes Skript von dir – dessen Lernpfad und Plan bleiben unangetastet); einmalig echtes Kurzskript
  let sketchDocP = null;
  function sketchDoc(o) {
    const have = (S.list || []).find(x => x.creatorSketch === o.topic);
    if (have) return Promise.resolve(have);
    if (!sketchDocP) sketchDocP = (async () => {
      const r = await ask('topic', { opts: { topic: o.topic, spice: getSpice() } });
      const pages = (r.data?.pages || []).map(String).filter(x => x.trim().length > 20);
      if (pages.length < 2) throw new Error('Kurzskript leer');
      const cur = S.doc;
      const d = await createDoc({ name: o.topic, pages, chars: pages.join('').length, generated: true, topic: o.topic, extra: { creatorSketch: o.topic } });
      if (cur && cur.id !== d.id) S.doc = cur;   // im Tutor bleibt dein aktuelles Skript ausgewählt
      return d;
    })().finally(() => { sketchDocP = null; });
    return sketchDocP;
  }
  // Creator Mode: vorhandene Klausurplan-Funktion für ein Skript zum Thema starten (Klausur in n Tagen)
  async function sketchPlan(o) {
    try {
      const d = await sketchDoc(o);
      const ex = new Date(); ex.setDate(ex.getDate() + (o.inDays || 1));
      sessionStorage.setItem('tutor.planSketch', JSON.stringify({ exam: ex.toLocaleDateString('sv-SE'), at: Date.now() }));
      location.hash = `#/app/${d.id}/plan/sketch`;
    } catch (e) { setState('idle', L('Lernplan konnte nicht starten – nochmal versuchen.', 'Couldn’t start the plan – try again.')); }
  }
  async function speak(text, my, txt, t, ex) {
    text = speakMath(text, getOutLang() === 'en');
    const aEl = ex.aTx;
    let shown = false;
    // Ohne Ton: ganzen Text in SEINE Blase (nie in eine neuere)
    const showNow = (instant) => { if (shown) return; shown = true; ex.done = true; if (instant) aEl.replaceChildren(richText(txt)); else typeIt(aEl, txt, { scroll: capScroll }); if (t) writeAlong(t, () => 1); capScroll(); };
    capThinking();
    if (ex.sketch) { ex.a.hidden = false; showNow(true); }   // Sketch: Max' Satz steht sofort sichtbar in seiner Blase, die Stimme läuft dazu
    const chunks = speechChunks(text.slice(0, 2500)), total = chunks.reduce((a, c) => a + c.length, 0) || 1;
    const fetchTTS = s => TTSC.get(s) || ttsUrl(s, ctrl?.signal);
    const urls = [];
    let doneChars = 0, ci = 0, stopped = false;
    const prog = () => { const d = audio.duration, f = isFinite(d) && d > 0 ? Math.min(1, audio.currentTime / d) : 0; return Math.min(1, (doneChars + f * (chunks[ci]?.length || 0)) / total); };
    // Text läuft mit der Stimme mit – über alle Stücke hinweg
    const parts = String(txt || '').split(/(\s+)/), tlen = String(txt || '').length;
    let syncing = false, shownLen = -1;
    const syncLoop = () => {
      if (!syncing || !aEl.isConnected) return;
      const target = Math.ceil(Math.min(1, prog() * 1.03) * tlen);
      let acc = 0, out = '';
      for (const p of parts) { if (acc >= target && p.trim()) break; out += p; acc += p.length; }
      if (out.length !== shownLen) { shownLen = out.length; aEl.replaceChildren(richText(out || '…')); capScroll(); }
      requestAnimationFrame(syncLoop);
    };
    try {
      let next = fetchTTS(chunks[0]);
      for (ci = 0; ci < chunks.length; ci++) {
        const url = await next; urls.push(url);
        if (my !== gen) { stopped = true; break; }
        if (!cfg.spk) { showNow(); setState('idle'); afterAnswer(); urls.forEach(u => free(u)); return; }
        if (ci + 1 < chunks.length) { next = fetchTTS(chunks[ci + 1]); next.catch(() => {}); }
        audio.src = url;
        audio.volume = clamp(+ls.get('tutor.vol', 1), 0, 1); audio.muted = !cfg.spk;
        if (ci === 0) setState('speak');
        let ok = true;
        const finished = new Promise(res => { audio.onended = () => res('end'); audio.onpause = () => { if (!audio.ended) res('pause'); }; audio.onerror = () => res('err'); });
        await audio.play().catch(() => { ok = false; });
        if (my !== gen) { stopped = true; break; }
        if (!ok) { syncing = false; urls.forEach(u => free(u)); showNow(); setState('idle', L('Ton war blockiert – die Antwort steht oben.', 'Sound was blocked – the answer is above.')); return; }
        if (ci === 0) {
          shown = true; ex.done = true; aEl.classList.add('typing-on');
          syncing = true; requestAnimationFrame(syncLoop);
          if (t) writeAlong(t, () => (stopped ? 1 : prog()));
        }
        const how = await finished;
        doneChars += chunks[ci].length;
        if (how !== 'end' || my !== gen) { stopped = true; break; }
      }
      syncing = false; aEl.classList.remove('typing-on'); aEl.replaceChildren(richText(txt)); capScroll();
      urls.forEach(u => free(u));
      if (!stopped && my === gen && state === 'speak') { setState('idle'); fc.pulse('happy', 900); afterAnswer(); }
      else if (!shown) showNow(true);
    } catch (e) {
      syncing = false; aEl.classList.remove('typing-on');
      urls.forEach(u => free(u));
      if (shown) { aEl.replaceChildren(richText(txt)); capScroll(); } else showNow(my !== gen);
      if (my !== gen) return;
      setState('idle', e?.name === 'AbortError' ? L('Gestoppt.', 'Stopped.') : (e?.code === 'voice_busy' || e?.code === 'cap') ? e.message : L('Vorlesen hat nicht geklappt.', 'Reading aloud didn’t work.'));
    }
  }

  // ---------- Zuhören (mit Live-Mitschrift) ----------
  let listenTok = 0, anSrc = null, capTimer2 = 0, held = false;
  async function startListen({ followup = false } = {}) {
    if (!VOICE()) { setState('idle'); try { inp.focus({ preventScroll: true }); } catch (e) {} return; }   // Sprechen nur noch im Max-Modus (Gründer-Konto)
    if (!getAccount()) {   // Gespräch per Stimme nur mit kostenlosem Konto
      try { window.BM && window.BM.track('Anmeldepflicht', 'Sprechen'); } catch (x) {}
      import('./account.js').then(m => m.openAuth({ title: L('Gespräch mit Max freischalten', 'Unlock talking to Max'), registerTitle: L('Gespräch mit Max freischalten', 'Unlock talking to Max'), sub: L('Kostenloses Konto – mit Google in zwei Klicks. Danach redest du einfach los.', 'Free account – two clicks with Google. Then just start talking.'), why: 'Sprechen', strong: true })).then(ok => { if (ok && getAccount()) startListen({ followup }); }).catch(() => {});
      return;
    }
    if (!open || typing) return;
    if (!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder)) { setTyping(true); setState('idle', L('Hier kann ich nicht zuhören – tipp einfach.', 'I can’t listen here – just type.')); return; }
    if (state === 'speak' || state === 'think') stopAll(true);
    if (state === 'listen' || rec) return;
    const tok = ++listenTok;
    unlockAudio();
    // Audio-Kontext noch im Klick anwerfen (iPhone)
    try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume?.(); } catch (e) {}
    viaVoice = true;
    setState('listen', L('Mikro startet …', 'Starting mic …'));
    let s;
    try { s = await getMic(); }
    catch (e) { if (tok !== listenTok) return; viaVoice = false; setState('idle', L('Mikro nicht erlaubt – tipp einfach.', 'Mic not allowed – just type.')); setTyping(true); fc.pulse('sad'); return; }
    // inzwischen gestoppt, eingeklappt oder ins Tippen gewechselt? → Mikro sofort wieder aus
    if (tok !== listenTok || !open || typing || rec) { freeMic(); if (tok === listenTok && state === 'listen') setState('idle'); return; }
    stream = s; held = true;
    const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'].find(m => MediaRecorder.isTypeSupported?.(m)) || '';
    const r = rec = new MediaRecorder(s, mime ? { mimeType: mime, audioBitsPerSecond: 32000 } : undefined);
    chunks = [];
    r.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    r.onstop = () => { if (stream === s) releaseMic(); onRecorded(r, r.mimeType || mime || 'audio/webm'); };
    r.start(250);
    setState('listen');
    let running = false;
    try { await actx.resume(); running = actx.state === 'running'; } catch (x) {}
    if (rec !== r) return;
    wave.mic(actx, s);
    lsess = startLive(actx, s, { onText: t => { if (t && state === 'listen' && rec === r && !Creator.active()) capQuestion(t, true); } });
    clearTimeout(capTimer2); capTimer2 = setTimeout(() => { if (rec === r) stopListen(); }, 45000);
    if (!running) return;   // ohne laufendes Audio keine Stille-Erkennung – „Fertig“ drücken oder 45-s-Grenze
    try {
      const an = actx.createAnalyser(); an.fftSize = 1024;
      anSrc = actx.createMediaStreamSource(s); anSrc.connect(an);
      const buf = new Float32Array(an.fftSize);
      const t0 = performance.now(); let floor = .008, spoke = false, lastLoud = t0;
      const quiet = followup ? 6000 : 9000;
      const tick = () => {
        if (state !== 'listen' || rec !== r) return;
        an.getFloatTimeDomainData(buf);
        let q = 0; for (const v of buf) q += v * v; const rms = Math.sqrt(q / buf.length);
        const t = performance.now();
        if (t - t0 < 350) floor = Math.max(floor, rms * .9);
        if (rms > Math.max(.018, floor * 2.6)) { spoke = true; lastLoud = t; }
        if (spoke && t - lastLoud > 1600) return stopListen();   // 1,6 s Pause = fertig (vorher 1 s – hat beim Nachdenken mitten im Satz abgeschnitten)
        if (!spoke && t - t0 > quiet) return stopListen(true);
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    } catch (e) {}
  }
  function releaseMic() {
    if (held) { held = false; freeMic(); }   // Mikro bleibt kurz erlaubt (stumm) – keine neue Nachfrage bei der nächsten Frage
    try { anSrc && anSrc.disconnect(); } catch (e) {}
    anSrc = null; stream = null; wave.stop();
  }
  function stopListen(cancel = false) {
    cancelAnimationFrame(raf); clearTimeout(capTimer2);
    if (!rec || rec.state === 'inactive') { if (state === 'listen' && !rec) { listenTok++; setState('idle'); } return; }
    rec._cancel = cancel; rec.stop();
  }
  // Tab im Hintergrund: Aufnahme beenden
  document.addEventListener('visibilitychange', () => { if (document.hidden && rec) stopListen('stop'); });
  async function onRecorded(r, mime) {
    if (r !== rec) return;
    rec = null;
    const lv = lsess; lsess = null;
    if (r._cancel) {
      lv && lv.cancel();
      viaVoice = false;
      if (curEx && !curEx.done) { if (curEx.q.textContent) { curEx.q.classList.remove('live'); } dropEx(); }
      if (state === 'listen') setState('idle', r._cancel === 'stop' ? undefined : L('Ich hab nichts gehört – tipp aufs Mikro.', 'I didn’t hear anything – tap the mic.'));
      return;
    }
    const blob = new Blob(chunks, { type: mime });
    setState('think', L('Max hört genau hin …', 'Max is listening closely …'));
    const my0 = ++gen;
    if (lv) {
      const lt = await lv.finish();
      if (my0 !== gen) return;
      if (lt && lt.length > 1) { state = 'idle'; await submit(lt); return; }
    }
    if (blob.size < 1500) { dropEx(); setState('idle', L('Das war zu kurz.', 'That was too short.')); return; }
    ctrl = new AbortController();
    try {
      const res = await ask('stt', { audio: await b64(blob), mime }, { signal: ctrl.signal });
      if (my0 !== gen) return;
      ctrl = null;
      const t = String(res.text || '').trim();
      if (!t) { dropEx(); setState('idle', L('Ich hab nichts verstanden.', 'I didn’t catch that.')); return; }
      state = 'idle'; await submit(t);
    } catch (e) {
      if (my0 !== gen) return;
      ctrl = null; dropEx();
      setState('idle', e?.name === 'AbortError' ? L('Gestoppt.', 'Stopped.') : undefined);
      if (e?.name !== 'AbortError') apiError(e);
    }
  }

  // ---------- Stopp ----------
  function stopAll(quiet) {
    listenTok++;
    if (state === 'idle' && !ctrl && !rec) return;
    gen++;
    viaVoice = false;
    if (rec) stopListen('stop');
    if (ctrl) { try { ctrl.abort(); } catch (e) {} ctrl = null; }
    try { audio.pause(); } catch (e) {}
    try { if (tourActive()) stopTour(); MM.revealAll(); } catch (e) {}
    setState('idle', quiet ? undefined : L('Gestoppt.', 'Stopped.'));
  }

  // Wenn eine Tafel offen ist und man woanders hin navigiert: Tafel einklappen statt im Weg zu sein
  addEventListener('hashchange', () => {
    const ingest = location.hash === '#/app/neu';   // Upload-Einordnung braucht die ganze Fläche – Tafel und Einstiegs-Chat weg, auch am Laptop
    if (boardOpen && !boardMin && (MOB.matches || ingest)) minBoard(true, true);
    if (ingest) { try { setFeedOpen(false); } catch (e) {} root.classList.remove('m-entryb'); syncDCards(); }
  });

  const QUIPS = QUIPSf(), VERDICT = VERDICTf();
  // Drüberfahren: Max freut sich und hüpft (wie der große Max auf Heute)
  { let t = 0; bub.addEventListener('pointerenter', () => { if (Date.now() - t < 900 || bf.state !== 'idle') return; t = Date.now(); bf.pulse('happy', 1300); }); }
  const wdTease = () => { try { if (localStorage.getItem('tutor.look')) return false; const t = JSON.parse(localStorage.getItem('tutor.wd.tease') || '{"n":0,"t":0}'); if (t.n >= 4 || Date.now() - t.t < 4 * 864e5) return false; localStorage.setItem('tutor.wd.tease', JSON.stringify({ n: t.n + 1, t: Date.now() })); return true; } catch (e) { return false; } };
  const pick = a => a[Math.floor(Math.random() * a.length)];
  let quipT = 0, quipHide = 0, qi = Math.floor(Math.random() * QUIPS.length);
  let quipOff = 0;
  function hideQuipNow() { clearTimeout(quipHide); clearTimeout(quipOff); quip.hidden = true; quip.classList.remove('out'); root.classList.remove('quipping'); }
  function hideQuip() { clearTimeout(quipHide); if (quip.hidden) return; quip.classList.add('out'); clearTimeout(quipOff); quipOff = setTimeout(() => { quip.hidden = true; quip.classList.remove('out'); root.classList.remove('quipping'); }, 900); }
  function showQuip() {
    if (cfg.quips !== false && root.classList.contains('landtop')) { clearTimeout(quipT); quipT = setTimeout(showQuip, 3000); return; }
    if (document.documentElement.classList.contains('xm-on') || cfg.quips === false || (learningNow() && !document.querySelector('.h5, .hb')) || open || tourActive() || !isAssistantEnabled() || document.hidden || root.classList.contains('covered') || root.classList.contains('nobub') || document.querySelector('body > .modal-bg, body > .voice')) return planQuip();
    if (document.querySelector('#view .h5')) return planQuip();   // Ben 12.12.: auf „Heute“ keine Sprüche – weder oben noch unten rechts
    // Auf „Heute“ spricht Max oben in seiner großen Sprechblase – unten rechts bleibt es ruhig
    const top = (() => { const t = document.querySelector('#view .h5 .h5-sp'); return t && t.getClientRects().length ? t : null; })();
    const putTop = (kids, mood = 'smug') => { top.classList.add('h5-quip'); top.replaceChildren(...kids); try { top.animate([{ opacity: 0, transform: 'translateY(6px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.34,1.56,.64,1)' }); } catch (e) {} try { document.querySelector('#view .h5-maxf')?.__face?.pulse(mood, 1400); } catch (e) {} };
    // Kleiderschrank-Teaser: als dritter Spruch, höchstens alle 4 Tage, insgesamt 4×, nicht wer schon ein Outfit trägt
    if (quipN === 2 && wdTease()) {
      const go = e => { e.stopPropagation(); hideQuipNow(); import('./wardrobe.js').then(m => m.openWardrobe('spruch')); };
      quip.replaceChildren(h('p', {}, L('Psst. Ich hab neue Klamotten. Krone, Goldkette, pinke Haare. Willst du mich umziehen?', 'Psst. I got new clothes. Crown, gold chain, pink hair. Want to dress me up?')),
        h('div', { class: 'q-r' }, h('button', { class: 'chip', type: 'button', onclick: go }, L('Zeig her', 'Show me')), h('button', { class: 'chip', type: 'button', onclick: e => { e.stopPropagation(); hideQuip(); } }, L('Später', 'Later'))),
        h('button', { class: 'q-x', type: 'button', 'aria-label': L('Schließen', 'Close'), html: ico('x'), onclick: e => { e.stopPropagation(); hideQuip(); } }));
      if (top) { putTop([h('span', {}, L('Psst. Ich hab neue Klamotten. Krone, Goldkette, pinke Haare. Willst du mich umziehen?', 'Psst. I got new clothes. Crown, gold chain, pink hair. Want to dress me up?')), h('span', { class: 'q-r' }, h('button', { class: 'chip', type: 'button', onclick: go }, L('Zeig her', 'Show me')))]); quipN++; return planQuip(); }
      quip.hidden = false; quipN++; root.classList.add('quipping'); bf.pulse('smug', 1400);
      clearTimeout(quipHide); quipHide = setTimeout(hideQuip, 12000);
      return planQuip();
    }
    // Abwechselnd: Spaßfrage zum Antippen – oder einfach ein Spruch (Rich-Kid, provokant, nie gemein)
    if (quipN % 2 === 1) {
      if (top) { putTop([h('span', {}, thoughtFor())]); quipN++; return planQuip(); }
      quip.replaceChildren(h('p', { class: 'q-sp' }, thoughtFor()), h('button', { class: 'q-x', type: 'button', 'aria-label': L('Schließen', 'Close'), html: ico('x'), onclick: e => { e.stopPropagation(); quipZu++; hideQuip(); } }));
      quip.hidden = false; quipN++; root.classList.add('quipping'); bf.pulse('smug', 1400);
      clearTimeout(quipHide); quipHide = setTimeout(hideQuip, 7500);
      return planQuip();
    }
    const [q, opts, ans, pct] = QUIPS[qi++ % QUIPS.length];
    const reply = i => {
      quipZu = 0;
      try { window.BM && window.BM.track('Spaßfrage beantwortet', opts[i]); } catch (e) {}
      const t = ans[i], v = pct?.[i] ? Math.max(3, Math.min(97, pct[i] + Math.round(Math.random() * 4 - 2))) : 0;
      const kids = [h('p', { class: 'q-a' }, t)];
      if (v) {
        const tier = v >= 60 ? 'npc' : v <= 30 ? 'rare' : 'mid';
        kids.push(h('div', { class: 'q-st' },
          h('div', { class: 'q-bar' }, h('i', { style: `--w:${v}%` })),
          h('small', {}, L(`${v} % haben das auch gewählt.`, `${v} % picked that too.`) + ' ' + pick(VERDICT[tier]))));
      }
      quip.replaceChildren(...kids); bf.pulse('happy', 1200); clearTimeout(quipHide); quipHide = setTimeout(hideQuip, pct ? 6500 : 4500); };
    if (top) {
      const replyTop = i => { quipZu = 0; try { window.BM && window.BM.track('Spaßfrage beantwortet', opts[i]); } catch (e) {}
        const v = pct?.[i] ? Math.max(3, Math.min(97, pct[i] + Math.round(Math.random() * 4 - 2))) : 0, tier = v >= 60 ? 'npc' : v <= 30 ? 'rare' : 'mid';
        putTop([h('span', {}, ans[i]), v ? h('small', { class: 'q-tsub' }, L(`${v} % haben das auch gewählt.`, `${v} % picked that too.`) + ' ' + pick(VERDICT[tier])) : null].filter(Boolean), 'happy'); };
      putTop([h('span', {}, q), h('span', { class: 'q-r' }, opts.map((o, i) => h('button', { class: 'chip', type: 'button', onclick: e => { e.stopPropagation(); replyTop(i); } }, o)))]);
      quipN++; return planQuip();
    }
    quip.replaceChildren(h('p', {}, q), h('div', { class: 'q-r' }, opts.map((o, i) => h('button', { class: 'chip', type: 'button', onclick: e => { e.stopPropagation(); reply(i); } }, o))),
      h('button', { class: 'q-x', type: 'button', 'aria-label': L('Schließen', 'Close'), html: ico('x'), onclick: e => { e.stopPropagation(); quipZu++; hideQuip(); } }));
    quip.hidden = false; quipN++; root.classList.add('quipping'); bf.pulse('smug', 1400);
    clearTimeout(quipHide); quipHide = setTimeout(hideQuip, root.classList.contains('land') ? 11000 : 14000);
    planQuip();
  }
  // Startseite und App: alle 30 s abwechselnd eine Spaßfrage oder ein Spruch – nie mitten im Tun (Lernen, offenes Fenster, Chat).
  let quipN = 0, quipZu = 0; const quipStart = performance.now();   // quipZu: so oft hintereinander weggeklickt – ab 3× meldet er sich seltener   // erste Minute nach dem Öffnen: keine Frage
  function planQuip(first) {
    clearTimeout(quipT); if (cfg.quips === false) return;
    const land = !route().tab && !document.getElementById('landing')?.classList.contains('hidden');
    const takt = quipZu >= 3 ? 120000 : 17000 + Math.random() * 6000;   // im Schnitt alle 20 s, leicht unregelmäßig (wirkt lebendiger); wer 3× wegklickt, hat 2 Min. Ruhe
    const ms = land && first ? Math.max(8000, 30000 - (performance.now() - quipStart)) : takt;   // alle 30 s – Frage oder Spruch (nie mitten im Lernen: showQuip prüft das)
    quipT = setTimeout(() => { if (land && quipN >= 14) return; showQuip(); }, ms);
  }
  addEventListener('hashchange', () => planQuip(true));
  function toggleQuips() { cfg.quips = cfg.quips === false; saveCfg(); if (cfg.quips === false) { hideQuip(); clearTimeout(quipT); toast(L('Keine Sprüche mehr. Langweilig, aber okay.', 'No more jokes. Boring, but fine.')); } else { planQuip(true); toast(L('Sprüche sind wieder an.', 'Jokes are back on.')); } }
  planQuip(true);


  // Rechtsklick bzw. lange drücken auf den Kopf: kleines Menü (Sprüche aus, ausblenden)
  function openCtx(x, y) {
    ctxm.replaceChildren(
      h('button', { class: 'asst-mi', type: 'button', onclick: () => { ctxm.hidden = true; setOpen(true); } }, h('span', { html: ico('chat') }), L('Max öffnen', 'Open Max')),
      h('button', { class: 'asst-mi', type: 'button', onclick: () => { ctxm.hidden = true; import('./wardrobe.js').then(m => m.openWardrobe('kontextmenü')); } }, h('span', { html: ico('hanger') }), L('Max umziehen', 'Dress up Max')),
      (() => { let on = true; try { on = localStorage.getItem('tutor.xmas.off') !== '1'; } catch (e) {} const d = new Date(), xm = d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6); return xm ? h('button', { class: 'asst-mi', type: 'button', onclick: () => { ctxm.hidden = true; import('./xmas.js').then(m => m.setXmas(!on)); } }, h('span', { html: ico('star') }), on ? L('Weihnachts-Max ausblenden', 'Hide Christmas Max') : L('Weihnachts-Max einblenden', 'Show Christmas Max')) : null; })(),
      h('button', { class: 'asst-mi', type: 'button', onclick: () => { ctxm.hidden = true; toggleQuips(); } }, h('span', { html: ico('bulb') }), cfg.quips === false ? L('Sprüche & Fragen an', 'Jokes & questions on') : L('Sprüche & Fragen aus', 'Jokes & questions off')),
      h('button', { class: 'asst-mi', type: 'button', onclick: () => { ctxm.hidden = true; setAssistantEnabled(false); } }, h('span', { html: ico('x') }), L('Max ausblenden', 'Hide Max')),
      h('small', {}, L('Zurückholen: unten in der Seitenleiste „Max einblenden“.', 'Bring back: “Show Max” at the bottom of the sidebar.')));
    ctxm.hidden = false;
    const r = ctxm.getBoundingClientRect();
    ctxm.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, x - r.width)) + 'px';
    ctxm.style.top = Math.max(8, Math.min(innerHeight - r.height - 8, y - r.height - 8)) + 'px';
  }
  bub.addEventListener('contextmenu', e => { e.preventDefault(); openCtx(e.clientX, e.clientY); });
  let lpT = 0;
  bub.addEventListener('touchstart', e => { const t = e.touches[0]; lpT = setTimeout(() => { justDragged = true; setTimeout(() => { justDragged = false; }, 400); openCtx(t.clientX, t.clientY); }, 550); }, { passive: true });
  ['touchend', 'touchmove', 'touchcancel'].forEach(ev => bub.addEventListener(ev, () => clearTimeout(lpT), { passive: true }));
  document.addEventListener('pointerdown', e => { if (!ctxm.hidden && !ctxm.contains(e.target)) ctxm.hidden = true; });
  quip.addEventListener('click', e => { if (!e.target.closest('button')) { hideQuip(); setOpen(true); } });

  // Handy-Tastatur: Leiste bleibt über der Tastatur
  const vv = window.visualViewport;
  if (vv) { const kb = () => root.style.setProperty('--kb', Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)) + 'px'); vv.addEventListener('resize', kb); vv.addEventListener('scroll', kb); }


  // ---------- Tutor-Raum: Max zieht auf die Seite ----------
  // Eingabe, Gespräch und Tafel liegen dann genau über den Plätzen, die der Raum dafür freihält.
  let stageRO = null, islRO = null, stageTick = 0, keepBoard = false;
  function placeStage() {
    if (!STAGE || !STAGE.slots) return;
    // Erst alles messen, dann schreiben – und nur, was sich geändert hat (sonst Layout in jedem Bild → Ruckeln)
    const rs = [['sc', STAGE.slots.composer], ['sf', STAGE.slots.chat], ['sb', STAGE.slots.board]].map(([k, el]) => el && el.isConnected ? [k, el.getBoundingClientRect()] : null).filter(Boolean);
    const pv = placeStage.pv || (placeStage.pv = {});
    for (const [k, r] of rs) for (const [s2, v] of [['l', r.left], ['t', r.top], ['w', r.width], ['h', r.height], ['b', innerHeight - r.bottom]]) { const n = `--${k}${s2}`, val = v + 'px'; if (pv[n] !== val) { pv[n] = val; root.style.setProperty(n, val); } }
  }
  function burst(ms = 700) { cancelAnimationFrame(stageTick); const t0 = performance.now(); const f = () => { placeStage(); if (STAGE && performance.now() - t0 < ms) stageTick = requestAnimationFrame(f); }; f(); }
  addEventListener('resize', () => { if (STAGE) burst(300); });
  function stage(o) {
    STAGE = o;
    root.classList.add('stage'); root.classList.remove('off', 'lock', 'tip-on');
    hideQuip(); closeMenu(); ctxm.hidden = true; chip.remove();
    if (!open) setOpen(true); else syncLock();
    applyEnabled(false);
    stageRO?.disconnect(); islRO?.disconnect();
    stageRO = new ResizeObserver(() => placeStage());
    [o.slots.composer, o.slots.chat, o.slots.board, document.getElementById('view')].forEach(el => el && stageRO.observe(el));
    islRO = new ResizeObserver(() => { try { STAGE?.onIsl?.(isl.getBoundingClientRect().height); } catch (e) {} });
    islRO.observe(isl);
    burst(900); drawButtons();
  }
  function unstage() {
    if (!STAGE) return;
    STAGE = null; stageRO?.disconnect(); islRO?.disconnect(); cancelAnimationFrame(stageTick);
    root.classList.remove('stage', 'stage-talk', 'stage-hold', 'show-old');
    keepBoard = boardOpen && !boardMin;
    if (boardOpen) closeBoard();
    if (feedOpen) setFeedOpen(false, { instant: true, force: true });
    if (open) { closing = null; setOpen(false); }
    applyEnabled(false); syncLock(); drawButtons();
  }
  function stageTalk(v) {
    root.classList.toggle('stage-talk', !!v);
    if (!v && boardOpen) closeBoard();
    setFeedOpen(!!v, { instant: true });
    if (v && feedList.children.length) { showCap(); capScroll(); }
    burst(700);
  }
  // Kleine Nachricht von Max ins Gespräch (ohne KI, z. B. „Pause vorbei“)
  function note(text) {
    const aTx = h('div', { class: 'ai-a' });
    const b = h('div', { class: 'ai-bub max note' }, aTx);
    revealWords(aTx, text);
    feedList.querySelectorAll('.ai-bub.last').forEach(x => x.classList.remove('last'));
    b.classList.add('last'); curEx = null;
    feedList.appendChild(b); showCap(); drawTog(); capScroll();
  }
  function holdBub(v, pop) {
    root.classList.toggle('bub-hold', !!v);
    // Kreis blendet weich ein, das Gesicht liegt schon genau da, wo der fliegende Kopf gelandet ist
    if (!v && pop && !matchMedia('(prefers-reduced-motion: reduce)').matches) bub.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: 'ease-out' });
  }
  function bubFaceRect() {
    if (open && !STAGE) return fEl.getBoundingClientRect();
    placeBub();
    return bubFace.getBoundingClientRect();
  }

  setState('idle');
  placeBub(); coverCheck();
  applyEnabled(false);
  api = {
    applyEnabled, open: () => setOpen(true), close: () => setOpen(false),
    // Von außen: Text direkt an Max geben (z. B. „Erklär's mir“-Feld) bzw. Sprechen starten
    ask: (t, o) => { setOpen(true); if (MOB.matches && feedOpen) setFeedOpen(false); submit(t, o || {}); },
    talk: () => { if (!open) setOpen(true, { listen: true }); else startListen(); },
    stage, unstage, talk2: stageTalk, note, holdBub, bubFaceRect, relayout: burst,
    hold: v => root.classList.toggle('stage-hold', !!v),
    markOld: () => feedList.querySelectorAll('.ai-bub:not(.last)').forEach(b => b.classList.add('old')),
    prefill: t => { if (state !== 'idle') return; inp.value = t; inp.focus({ preventScroll: true }); try { inp.setSelectionRange(t.length, t.length); } catch (e) {} drawButtons(); },
    hasOld: () => !!feedList.querySelector('.ai-bub.old'),
    showOld: v => { root.classList.toggle('show-old', !!v); capScroll(); },
    hasHistory: () => hist.length > 0,
    // „Weiter: …“ – nie eine Seitenführung (die gehört zu einer anderen Seite und lässt sich nicht „fortsetzen“)
    lastQuestion: () => { const m = [...hist].reverse().find(x => x.role === 'user' && !TOURQ.test(x.content.replace(/^\[[^\]]*\]\n/, ''))); return m ? m.content.replace(/^\[[^\]]*\]\n/, '') : ''; },
    state: () => state, stopAll: () => stopAll(),
    focusInput: () => { if (state === 'idle') inp.focus({ preventScroll: true }); },
    newTalk: () => newTalk(),
    boardShown: () => boardOpen && !boardMin,
    hasKeptBoard: () => !!(keepBoard && boards.length),   // beim Verlassen war eine Tafel offen
    // Von außen (Bibliothek): eine gespeicherte Tafel groß zeigen
    showBoard: b => { if (!b || !b.html) return; let i = boards.findIndex(x => x.title === b.title && x.html === b.html); if (i < 0) { boards.push({ title: b.title, html: b.html }); i = boards.length - 1; } bIdx = i; drawBoard(false); openBoard(); },
    // Zurück im Tutor: dieselbe Tafel nicht neu zeichnen – sonst wäre ein inzwischen gebautes Quiz/eine Übung darauf weg
    restoreBoard: () => { if (keepBoard && boards.length && !boardOpen) { keepBoard = false; if (!(bArea.querySelector('.tafel') && bArea.dataset.b === String(bIdx) && bArea.__b === boards[bIdx])) drawBoard(false); openBoard(); } },
  };
  return api;
}
