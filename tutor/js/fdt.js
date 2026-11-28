// Frage des Tages: jeden Tag eine echte Klausurfrage (data/mc/<thema>.json) direkt auf der Tutor-Startseite.
// Mit Fahrplan aus einem Thema, das schon dran war (Wiederholen festigt), sonst aus dem heutigen Paket, sonst aus allen 210 Themen.
import { h, ico, ls } from './util.js';
import { L } from './i18n.js';
import * as M from './me.js';
import * as FP from './fahrplan.js';
import * as XP from './xp.js';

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
    const lohn = h('span', { class: 'fdt-xp' }, '+' + XP.PUNKTE.frage + ' XP');
    const kopf = h('div', { class: 'fdt-h' }, h('span', { class: 'fdt-eye' }, h('span', { class: 'fdt-bolt', html: ico('spark') }), L('Tagesfrage', 'Daily question')), lohn);
    const liste = h('div', { class: 'fdt-opts' });
    const fuss = h('div', { class: 'fdt-f' });
    const aufloesen = (wahl, frisch, btn) => {
      const ok = wahl === richtig;
      liste.querySelectorAll('button').forEach(b => { b.disabled = true; const v = b.dataset.v; b.classList.toggle('ok', v === richtig); b.classList.toggle('no', v === wahl && !ok); });
      card.classList.add(ok ? 'richtig' : 'falsch');
      if (frisch) {
        const d = ls.get('bm.fdtTage', []) || []; if (!d.includes(tag)) { d.push(tag); ls.set('bm.fdtTage', d.slice(-60)); }
        ls.set('bm.fdt', { d: tag, t: w.t.t, w: wahl });
        tr('Frage des Tages', ok ? 'richtig' : 'falsch');
        XP.gib('frage', ok ? XP.PUNKTE.frage : XP.PUNKTE.frageVersuch, { el: btn });
        if (ok && btn && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const r = btn.getBoundingClientRect(), cr = card.getBoundingClientRect(); card.appendChild(h('div', { class: 'fdt-burst', style: { left: (r.left - cr.left + 28) + 'px', top: (r.top - cr.top + r.height / 2) + 'px' } }, ...Array.from({ length: 16 }, (_, i) => h('i', { style: { '--a': (i * 22.5) + 'deg', '--d': (50 + (i % 4) * 16) + 'px' } })))); }
      }
      lohn.textContent = ok ? L('+10 XP geholt', '+10 XP earned') : L('+3 XP fürs Probieren', '+3 XP for trying');
      lohn.classList.add(ok ? 'ok' : 'try');
      const warum = h('details', { class: 'fdt-why' }, h('summary', {}, L('Warum?', 'Why?')), h('p', {}, erkl || ''));
      fuss.replaceChildren(
        h('div', { class: 'fdt-res' }, h('b', {}, ok ? L('Richtig!', 'Correct!') : L('Fast!', 'Almost!')), erkl ? warum : null),
        h('a', { class: 'fdt-go', href: FP.themaHref(w.t, w.f) }, L(`${w.t.n} an der Tafel`, `${w.t.n} on the board`), h('span', { html: ico('right') })));
    };
    reihe.forEach((o, k) => liste.append(h('button', { class: 'fdt-o', type: 'button', 'data-v': o, style: { '--i': String(k) }, onclick: e => aufloesen(o, true, e.currentTarget) }, h('span', { class: 'fdt-k' }, 'ABCD'[k]), h('span', {}, o))));
    card.append(kopf, h('p', { class: 'fdt-q' }, frage), h('small', { class: 'fdt-th' }, w.t.n), liste, fuss);
    if (schon) aufloesen(schon.w, false);
    slot.replaceChildren(card);
  })();
  return slot;
}
