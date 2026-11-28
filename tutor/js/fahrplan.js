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
  return { themen, done, offen, heute, heuteOffen, proTag, passt, lernTage: tage == null ? null : lernTage, tage, iso, anteil, tagePlan: tage2, minuten: heuteOffen.length * 15, bereiche: keys.map(k => (DATA[k] || {}).name || k) };
}

// Thema öffnen: Sofort-Tafel zum Thema (derselbe Einstieg wie über die Lernseiten), sonst Max mit der Frage
export function themaHref(t) {
  const base = location.pathname.startsWith('/tutor') ? '/tutor/' : '/';
  const q = '?thema=' + encodeURIComponent(t.t);
  return base + (landingTopic(q) ? q : '?q=' + encodeURIComponent(t.n)) + '&utm_source=app&utm_medium=fahrplan';
}

export function markiere(f, slug, an = true) {
  const P = planFuer(f);
  const fp = f.fp || (f.fp = { done: [] });
  if (P && !(fp.tag && fp.tag.d === dkey())) fp.tag = { d: dkey(), s: P.heute.map(t => t.s) };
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
