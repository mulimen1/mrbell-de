// Klausur-Fahrplan ohne Skript: Sobald eine Klausur eingetragen ist, plant BWL Max aus den eigenen Lernthemen (data/fahrplan.json,
// dieselben Themen wie die Lernseiten) rückwärts bis zum Termin – jeden Tag ein paar Themen, der letzte Tag bleibt für die Generalprobe.
// Erledigtes steht am Fach (f.fp.done), damit es mit dem Konto auf jedes Gerät mitwandert.
import * as M from './me.js';
import { landingTopic } from './themen.js';

let DATA = null, LOADING = null;
export function ladeThemen() {
  if (DATA) return Promise.resolve(DATA);
  if (!LOADING) LOADING = fetch('/tutor/data/fahrplan.json?v=1').then(r => r.json()).then(j => (DATA = j)).catch(() => (DATA = {}));
  return LOADING;
}
export const themenGeladen = () => !!DATA;

// Fachname → Themenbereiche (mehrere möglich, z. B. „Investition & Finanzierung“)
const BEREICHE = [
  ['kostenrechnung', /kosten|klr|kalkulation|controlling|leistungsrechnung/i],
  ['rechnungswesen', /rechnungswesen|buchf|buchhalt|bilanz|jahresabschluss|accounting|rewe|hgb|externes/i],
  ['investitionsrechnung', /investition/i],
  ['finanzierung', /finanz|corporate finance|kapital/i],
  ['marketing', /marketing|absatz|vertrieb|markt(?!wirtschaft)/i],
  ['statistik', /statistik|wahrscheinlich|ökonometrie|oekonometrie|empirisch|quantitativ/i],
  ['vwl', /vwl|volkswirt|mikro|makro|ökonomik|oekonomik|economics|wirtschaftspolitik|geld/i],
  ['management', /management|unternehmensf|organisation|personal|bwl|betriebswirt|strategie|grundlagen|führung|fuehrung|logistik|produktion/i]
];
export function bereicheFuer(name) {
  const n = String(name || '');
  const out = BEREICHE.filter(([, re]) => re.test(n)).map(([k]) => k);
  // „BWL“ allein passt auf Management, aber Kostenrechnung/Rechnungswesen haben Vorrang, wenn sie im Namen stehen
  return out.length > 1 && out.includes('management') && !/management|organisation|personal|unternehmensf|strategie/i.test(n) ? out.filter(k => k !== 'management') : out;
}

const dkey = (d = new Date()) => d.toLocaleDateString('sv-SE');
const tageBis = (iso) => { const a = new Date(dkey() + 'T00:00'), b = new Date(iso + 'T00:00'); return Math.round((b - a) / 864e5); };

// Plan für ein Fach (null, wenn es keine passenden Themen oder keinen Termin gibt)
export function planFuer(f) {
  if (!DATA || !f) return null;
  const keys = bereicheFuer(f.name);
  if (!keys.length) return null;
  const seen = new Set(), themen = [];
  for (const k of keys) for (const t of ((DATA[k] || {}).themen || [])) if (!seen.has(t.s)) { seen.add(t.s); themen.push(Object.assign({ b: k }, t)); }
  if (!themen.length) return null;
  const done = new Set(((f.fp || {}).done) || []);
  const offen = themen.filter(t => !done.has(t.s));
  const iso = f.klausur && f.klausur >= dkey() ? f.klausur : null;
  const tage = iso ? tageBis(iso) : null;
  const lernTage = tage == null ? 7 : Math.max(1, tage - 1);   // der letzte Tag bleibt für die Generalprobe
  const MAXTAG = 6;   // mehr als ~90 Minuten neue Themen am Tag schafft niemand sinnvoll
  const proTag = Math.min(MAXTAG, Math.max(1, Math.ceil(offen.length / lernTage)));
  const passt = tage == null ? offen.length : Math.min(offen.length, proTag * lernTage);
  // Das Tagespaket bleibt über den Tag stabil: Abgehakte bleiben sichtbar (durchgestrichen), statt dass sofort neue nachrutschen
  const fix = (f.fp || {}).tag, bySlug = new Map(themen.map(t => [t.s, t]));
  const heute = fix && fix.d === dkey() && Array.isArray(fix.s) ? fix.s.map(x => bySlug.get(x)).filter(Boolean) : offen.slice(0, proTag);
  const heuteOffen = heute.filter(t => !done.has(t.s));
  const tage2 = [];   // Vorschau: welche Themen an welchem Tag
  const hs = new Set(heute.map(t => t.s)), rest = offen.filter(t => !hs.has(t.s));
  tage2.push({ datum: dkey(), themen: heute });
  for (let i = 0; i * proTag < rest.length && i < (tage == null ? 60 : lernTage - 1); i++) {
    const d = new Date(); d.setDate(d.getDate() + i + 1);
    tage2.push({ datum: dkey(d), themen: rest.slice(i * proTag, (i + 1) * proTag) });
  }
  const anteil = Math.round(100 * (themen.length - offen.length) / themen.length);
  // Tempo gegenüber dem Plan vom ersten Tag (fp.s): Vorsprung / im Plan / Rückstand
  let tempo = null; const st = (f.fp || {}).s;
  if (iso && st && st.k === f.klausur && st.n > 0 && st.t > 0) {
    const k = Math.max(0, Math.round((new Date(dkey() + 'T00:00') - new Date(st.d + 'T00:00')) / 864e5));
    const ist = Math.max(0, st.n - offen.length), soll = Math.round(st.n * Math.min(k, st.t) / st.t), sollEnde = Math.round(st.n * Math.min(k + 1, st.t) / st.t);
    tempo = ist > sollEnde ? { k: 'vor', n: ist - sollEnde } : ist >= soll ? { k: 'plan', n: 0 } : { k: 'hinten', n: soll - ist };
  }
  return { themen, done, offen, heute, heuteOffen, proTag, passt, lernTage: tage == null ? null : lernTage, tage, iso, anteil, tagePlan: tage2, tempo, minuten: heuteOffen.length * 15, bereiche: keys.map(k => (DATA[k] || {}).name || k) };
}

// Thema öffnen: Sofort-Tafel zum Thema (derselbe Einstieg wie über die Lernseiten), sonst Max mit der Frage
// Mit Fach (f) läuft unten die Fahrplan-Leiste mit (fpleiste.js): „Sitzt – nächstes Thema“
export function themaHref(t, f) {
  const base = location.pathname.startsWith('/tutor') ? '/tutor/' : '/';
  const q = '?thema=' + encodeURIComponent(t.t);
  return base + (landingTopic(q) ? q : '?q=' + encodeURIComponent(t.n)) + (f ? '&fp=' + encodeURIComponent(f.id) + '&fps=' + encodeURIComponent(t.s) : '') + '&utm_source=app&utm_medium=fahrplan';
}

// Tagespaket und Startstand festhalten (ohne etwas abzuhaken) – beim Losgehen
export function fixiere(f) {
  const P = planFuer(f); if (!P) return;
  const fp = f.fp || (f.fp = { done: [] });
  let ch = false;
  if (!(fp.tag && fp.tag.d === dkey())) { fp.tag = { d: dkey(), s: P.heute.map(t => t.s) }; ch = true; }
  if (P.iso && !(fp.s && fp.s.k === f.klausur)) { fp.s = { d: dkey(), k: f.klausur, n: P.offen.length, t: P.lernTage || 1 }; ch = true; }
  if (ch) { fp.at = Date.now(); M.saveFach(f); }
}

export function markiere(f, slug, an = true) {
  const P = planFuer(f);
  const fp = f.fp || (f.fp = { done: [] });
  if (P && !(fp.tag && fp.tag.d === dkey())) fp.tag = { d: dkey(), s: P.heute.map(t => t.s) };
  if (P && P.iso && !(fp.s && fp.s.k === f.klausur)) fp.s = { d: dkey(), k: f.klausur, n: P.offen.length, t: P.lernTage || 1 };
  const s = new Set(fp.done || []);
  if (an) s.add(slug); else s.delete(slug);
  fp.done = [...s]; fp.at = Date.now();
  M.saveFach(f);
}

// Heute schon alles geschafft: das nächste Thema in das heutige Paket vorziehen
export function vorziehen(f) {
  const P = planFuer(f); if (!P) return null;
  const hs = new Set(P.heute.map(t => t.s)), next = P.offen.find(t => !hs.has(t.s));
  if (!next) return null;
  const fp = f.fp || (f.fp = { done: [] });
  fp.tag = { d: dkey(), s: [...hs, next.s] }; fp.at = Date.now(); M.saveFach(f);
  return next;
}

// Tempo als Satz (für Fach-Seite, Heute-Karte, Klausuren)
export function tempoText(P, L) {
  const t = P && P.tempo; if (!t) return null;
  if (t.k === 'vor') return { k: 'vor', t: L(`${t.n} ${t.n === 1 ? 'Thema' : 'Themen'} Vorsprung`, `${t.n} ${t.n === 1 ? 'topic' : 'topics'} ahead`) };
  if (t.k === 'plan') return { k: 'plan', t: L('Im Plan', 'On track') };
  return { k: 'hinten', t: L(`${t.n} ${t.n === 1 ? 'Thema' : 'Themen'} hinter dem Plan`, `${t.n} ${t.n === 1 ? 'topic' : 'topics'} behind`) };
}
