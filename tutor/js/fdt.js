// Frage des Tages: jeden Tag eine echte Klausurfrage (data/mc/<thema>.json) direkt auf der Tutor-Startseite.
// Mit Fahrplan aus einem Thema, das schon dran war (Wiederholen festigt), sonst aus dem heutigen Paket, sonst aus allen 210 Themen.
import { h, ico, ls } from './util.js';
import { L } from './i18n.js';
import * as M from './me.js';
import * as FP from './fahrplan.js';

const dkey = (d = new Date()) => d.toLocaleDateString('sv-SE');
const hash = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const tr = (e, d) => { try { window.BM && window.BM.track(e, d); } catch (x) {} };

function waehle() {
  const tag = dkey(), seed = hash(tag + ((M.getMe().faecher || []).length));
  const kat = FP.katalog();
  for (const f of (M.getMe().faecher || []).filter(x => x.klausur && x.klausur >= tag).sort((a, b) => (a.klausur < b.klausur ? -1 : 1))) {
    const P = FP.planFuer(f); if (!P) continue;
    const pool = P.themen.filter(t => t.t && P.done.has(t.s));
    const t = pool.length ? pool[seed % pool.length] : P.heute.find(x => x.t) || P.themen.find(x => x.t);
    if (t) return { t, f };
  }
  const alle = Object.values(kat).flatMap(b => b.themen || []);
  return alle.length ? { t: alle[seed % alle.length], f: null } : null;
}
function serie() { const d = ls.get('bm.fdtTage', []) || []; let n = 0; const x = new Date(); if (!d.includes(dkey(x))) x.setDate(x.getDate() - 1); while (d.includes(dkey(x))) { n++; x.setDate(x.getDate() - 1); } return n; }

export function frageDesTages() {
  const slot = h('div', { class: 'fdt-slot' });
  (async () => {
    await FP.ladeThemen();
    const w = waehle(); if (!w) return;
    let fragen = [];
    try { fragen = await fetch(`/tutor/data/mc/${encodeURIComponent(w.t.t)}.json?v=1`).then(r => r.json()); } catch (e) { return; }
    if (!Array.isArray(fragen) || !fragen.length) return;
    const tag = dkey(), q = fragen[hash(tag + w.t.t) % fragen.length];
    const [frage, opts, erkl] = q; if (!frage || !Array.isArray(opts) || opts.length < 2) return;
    const richtig = opts[0];
    const reihe = opts.map((o, i) => ({ o, k: hash(tag + o + i) })).sort((a, b) => a.k - b.k).map(x => x.o);   // stabil gemischt pro Tag
    const alt = ls.get('bm.fdt', null);
    const schon = alt && alt.d === tag && alt.t === w.t.t ? alt : null;
    const card = h('section', { class: 'fdt' });
    const kopf = h('div', { class: 'fdt-h' }, h('span', { class: 'fdt-eye' }, h('span', { html: ico('spark') }), L('Frage des Tages', 'Question of the day')), h('span', { class: 'fdt-th' }, w.t.n));
    const liste = h('div', { class: 'fdt-opts' });
    const fuss = h('div', { class: 'fdt-f' });
    const aufloesen = (wahl, frisch) => {
      const ok = wahl === richtig;
      liste.querySelectorAll('button').forEach(b => { b.disabled = true; const v = b.dataset.v; b.classList.toggle('ok', v === richtig); b.classList.toggle('no', v === wahl && !ok); });
      card.classList.add(ok ? 'richtig' : 'falsch');
      if (frisch) {
        const d = ls.get('bm.fdtTage', []) || []; if (!d.includes(tag)) { d.push(tag); ls.set('bm.fdtTage', d.slice(-60)); }
        ls.set('bm.fdt', { d: tag, t: w.t.t, w: wahl });
        tr('Frage des Tages', ok ? 'richtig' : 'falsch');
      }
      const n = serie();
      fuss.replaceChildren(
        h('p', { class: 'fdt-e' }, h('b', {}, ok ? L('Richtig. ', 'Correct. ') : L('Knapp daneben. ', 'Not quite. ')), erkl || ''),
        h('div', { class: 'fdt-r' },
          h('a', { class: 'fdt-go', href: FP.themaHref(w.t, w.f) }, L(`${w.t.n} an der Tafel`, `${w.t.n} on the board`), h('span', { html: ico('right') })),
          h('span', { class: 'fdt-s' }, n >= 2 ? L(`${n} Tage in Folge · morgen kommt die nächste`, `${n} days in a row · next one tomorrow`) : L('Morgen kommt die nächste.', 'Next one tomorrow.'))));
    };
    reihe.forEach((o, k) => liste.append(h('button', { class: 'fdt-o', type: 'button', 'data-v': o, style: { '--i': String(k) }, onclick: () => aufloesen(o, true) }, h('span', { class: 'fdt-k' }, 'ABCD'[k]), h('span', {}, o))));
    card.append(kopf, h('p', { class: 'fdt-q' }, frage), liste, fuss);
    if (schon) aufloesen(schon.w, false);
    slot.replaceChildren(card);
  })();
  return slot;
}
