// Lern-Protokoll im Hintergrund (keine Punkte-Anzeige): welche Tagesziele erledigt sind und die Serie der Lerntage. Liegt am Konto (tutor.me → me.xp), wandert also mit auf jedes Gerät.
// Punkte gibt es nur für echtes Lernen: Tagesfrage, Thema an der Tafel, Thema abgehakt, Tagespaket geschafft, Fahrplan angelegt.
import * as M from './me.js';

const dkey = (d = new Date()) => d.toLocaleDateString('sv-SE');
export const PUNKTE = { frage: 10, frageVersuch: 3, tafel: 5, thema: 20, paket: 50, plan: 100 };

const stand = () => { const x = M.getMe().xp || {}; return { total: x.total || 0, tage: x.tage || {}, log: x.log || {} }; };
// Level: jedes Level braucht etwas mehr (100, 150, 200 … XP)
export function level(total = stand().total) {
  let lv = 1, need = 100, rest = total;
  while (rest >= need) { rest -= need; lv++; need += 50; }
  return { lv, rest, need, pct: Math.round(100 * rest / need) };
}
export function serie() {
  const t = stand().tage; let n = 0; const d = new Date();
  if (!t[dkey(d)]) d.setDate(d.getDate() - 1);   // heute noch nichts? Die Serie von gestern zählt noch (bis Mitternacht)
  while (t[dkey(d)]) { n++; d.setDate(d.getDate() - 1); }
  return { n, heute: !!t[dkey()] };
}
export const heuteXp = () => stand().tage[dkey()] || 0;
export const erledigtHeute = key => !!(stand().log[dkey()] || {})[key];

// Punkte vergeben – je Schlüssel (z. B. „frage“, „thema:abschreibung“) höchstens einmal pro Tag bzw. einmal überhaupt (einmalig: true)
export function gib(key, n, { einmalig = false, el = null } = {}) {
  const tag = dkey();
  { const x = M.getMe().xp || {}; if (einmalig ? (x.einmal || {})[key] : ((x.log || {})[tag] || {})[key]) return 0; }   // schon vergeben: gar nicht erst speichern (sonst Endlosschleife über onMe)
  let neu = false;
  M.updateMe(m => {
    const x = m.xp || (m.xp = { total: 0, tage: {}, log: {} });
    x.tage = x.tage || {}; x.log = x.log || {}; x.einmal = x.einmal || {};
    if (einmalig ? x.einmal[key] : (x.log[tag] || {})[key]) return;
    if (einmalig) x.einmal[key] = tag;
    (x.log[tag] = x.log[tag] || {})[key] = n;
    x.total = (x.total || 0) + n; x.tage[tag] = (x.tage[tag] || 0) + n; neu = true;
    // alte Tagesprotokolle aufräumen (Serie braucht nur die Summen je Tag)
    for (const k of Object.keys(x.log)) if (k < dkey(new Date(Date.now() - 14 * 864e5))) delete x.log[k];
  });
  if (!neu) return 0;
  try { dispatchEvent(new CustomEvent('bm:xp', { detail: { key, n } })); window.BM && window.BM.track('XP', key); } catch (e) {}
  return n;
}
