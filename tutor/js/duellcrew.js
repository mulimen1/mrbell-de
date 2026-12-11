// BWL-Duell – offene Herausforderungen: jeden Tag drei zur Auswahl.
// Zuerst echte Spieler, die ihre Runde 1 vorgelegt und das Duell offen gestellt haben (Zeile „POOL“ auf dem Server),
// aufgefüllt mit Max' Crew – Spielfiguren aus der BWL-Max-Welt (gleiche Liste wie auf dem Server, Knoten „Anwenden“).
// Höchstens 3 Duelle gleichzeitig aus offenen Herausforderungen.
import { ls } from './util.js';
import { L } from './i18n.js';
import { call, store, remember, dkey } from './duellkern.js';

export const CREW = {
  bilanz: { n: 'Prof. Bilanz', r: L('Professor für Rechnungswesen', 'Accounting professor'), f: { p: 'max', style: 'afro', hair: 'weiss', eyes: 'rund', neck: 'fliege', shirt: 'strick' } },
  will: { n: 'Wall-Street-Will', r: L('Börsenhändler aus New York', 'Trader from New York'), f: { p: 'max', style: 'banker', hair: 'schwarz', eyes: 'sonnenbrille', neck: 'krawatte', shirt: 'hemd' } },
  carla: { n: 'Controlling-Carla', r: L('Controllerin, lebt für Kennzahlen', 'Controller, lives for KPIs'), f: { p: 'marie', style: 'mdutt', hair: 'c-2b2420', eyes: 'brille', neck: 'perlen', top: 'graphit' } },
  sam: { n: 'Startup-Sam', r: L('Gründer, drei Start-ups, ein Hoodie', 'Founder, three start-ups, one hoodie'), f: { p: 'max', style: 'undercut', hair: 'blond', head: 'cap', shirt: 'hoodie' } },
  mia: { n: 'Marketing-Mia', r: L('Marketing-Managerin', 'Marketing manager'), f: { p: 'marie', style: 'mlocken', hair: 'c-f08bc4', eyes: 'herz', face: 'creolen' } },
  fiona: { n: 'Finanz-Fiona', r: L('Investment-Analystin', 'Investment analyst'), f: { p: 'marie', style: 'mlang', hair: 'c-e2b36a', eyes: 'cateye', neck: 'kette', top: 'kobalt' } },
  stefan: { n: 'Steuer-Stefan', r: L('Steuerberater', 'Tax advisor'), f: { p: 'max', style: 'seitenscheitel', hair: 'dunkelblond', eyes: 'brille', neck: 'krawatte-streifen', shirt: 'anzug' } },
  vince: { n: 'VWL-Vince', r: L('Volkswirt mit Meinung', 'Economist with opinions'), f: { p: 'max', style: 'locken', hair: 'braun', head: 'muetze', eyes: 'klar', shirt: 'rolli' } }
};
export const MAX_PARALLEL = 3;
const TAG = 'tutor.duellOffen';

// Laufende Duelle aus offenen Herausforderungen (Freundes-Duelle zählen nicht)
export const laufendOffen = () => Object.values(store()).filter(x => x.tok && x.offen && !x.fertig && Date.now() - (x.u || 0) < 14 * 864e5).length;

const seeded = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; };
const geraet = () => { let id = ls.get('tutor.duellGeraet', ''); if (!id) { id = Math.random().toString(36).slice(2, 10); ls.set('tutor.duellGeraet', id); } return id; };

// Die drei Herausforderungen des Tages (fest für den Tag; angenommene bleiben als „angenommen“ stehen)
export async function heute({ frisch = false } = {}) {
  let t = ls.get(TAG, null);
  if (t && t.d === dkey() && !frisch) return t;
  const alt = t && t.d === dkey() ? t : null;
  const mine = store();
  let pool = [];
  try { pool = (await call('offen', { code: 'POOL' })).offen || []; } catch (e) {}
  pool = pool.filter(x => x && x.c && !mine[x.c] && x.m !== 'eigen');
  const gegenCrew = new Set(Object.values(mine).filter(x => x.crew && !x.fertig).map(x => x.crew));
  const r = seeded(dkey() + ':' + geraet());
  const crew = Object.keys(CREW).filter(id => !gegenCrew.has(id)).map(id => [r(), id]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
  const list = alt ? alt.list.filter(x => x.an) : [];
  for (const p of pool) { if (list.length >= 3) break; if (!list.some(x => x.c === p.c)) list.push({ t: 'p', c: p.c, n: p.n, f: p.f || { p: 'max' }, at: p.t }); }
  for (const id of crew) { if (list.length >= 3) break; if (!list.some(x => x.id === id)) list.push({ t: 'c', id, n: CREW[id].n, f: CREW[id].f }); }
  t = { d: dkey(), list }; ls.set(TAG, t);
  return t;
}
// Eine Herausforderung durch Crew ersetzen (echter Spieler war schneller vergeben)
function ersetzen(k) {
  const t = ls.get(TAG, null); if (!t) return;
  const da = new Set(t.list.map(x => x.id).filter(Boolean));
  const id = Object.keys(CREW).find(i => !da.has(i)); if (!id) return;
  t.list[k] = { t: 'c', id, n: CREW[id].n, f: CREW[id].f }; ls.set(TAG, t);
}
// Annehmen → { code, v } (v = Ansicht des Duells, Runde 1 ist dran)
export async function annehmen(k, name) {
  const t = ls.get(TAG, null); const x = t && t.list[k]; if (!x || x.an) throw new Error(L('Diese Herausforderung gibt es nicht mehr.', 'This challenge is gone.'));
  if (laufendOffen() >= MAX_PARALLEL) throw Object.assign(new Error(L(`Du spielst schon ${MAX_PARALLEL} Duelle gleichzeitig. Beende erst eins.`, `You’re already playing ${MAX_PARALLEL} duels. Finish one first.`)), { code: 'max' });
  let v;
  if (x.t === 'c') {
    v = await call('crew', { id: x.id, name });
    remember(v.code, { tok: v.tok, me: name, gegen: x.n, m: 'bwl', crew: x.id, offen: 1, of: x.f });
  } else {
    try { v = await call('beitreten', { code: x.c, name }); }
    catch (e) { if (e.code === 'voll' || e.code === 'weg') { ersetzen(k); throw Object.assign(new Error(L(`${x.n} hat schon einen Gegner gefunden. Wir haben dir eine neue Herausforderung hingelegt.`, `${x.n} already found an opponent. We put a new challenge here for you.`)), { code: 'ersetzt' }); } throw e; }
    remember(v.code, { tok: v.tok, me: name, gegen: x.n, m: v.m, offen: 1, of: x.f });
    call('pool_del', { code: 'POOL', c: x.c }).catch(() => {});
  }
  t.list[k] = Object.assign({}, x, { an: v.code }); ls.set(TAG, t);
  return { code: v.code, v };
}
// Eigenes Duell nach Runde 1 als offene Herausforderung zeigen (Name + Figur sichtbar)
export const poolAdd = (c, name, m) => call('pool_add', { code: 'POOL', c, name, m }).then(() => remember(c, { pool: 1 }));
export const poolDel = c => call('pool_del', { code: 'POOL', c }).then(() => remember(c, { pool: 0 })).catch(() => {});
