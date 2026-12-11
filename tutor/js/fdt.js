// Tageschallenge: jeden Tag drei echte Klausurfragen (data/mc/<thema>.json) direkt auf „Heute“.
// Mit Fahrplan aus Themen, die schon dran waren (Wiederholen festigt), sonst aus dem heutigen Paket, sonst aus allen 210 Themen.
// Ergebnis bleibt für den Tag stehen; die Serie der gelösten Tage steht im Kopf der Karte.
import { tutorFace } from './face.js';
import { h, ico, ls } from './util.js';
import { L, EN } from './i18n.js';
import * as M from './me.js';
import * as FP from './fahrplan.js';
import * as XP from './xp.js';
import * as SP from './sprueche.js';

export const SLOT_SVG = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="13" y="4" width="32" height="11" rx="5.5" fill="#ff5d7a"/><rect x="17" y="7" width="24" height="5" rx="2.5" fill="#fff" opacity=".9"/><rect x="7" y="13" width="44" height="47" rx="10" fill="#fff"/><rect x="11" y="20" width="36" height="21" rx="5" fill="#1d3aa6"/><g class="c2-r"><rect x="14" y="23" width="9" height="15" rx="2.5" fill="#fff"/><rect x="24.5" y="23" width="9" height="15" rx="2.5" fill="#fff"/><rect x="35" y="23" width="9" height="15" rx="2.5" fill="#fff"/><circle cx="18.5" cy="30.5" r="2.6" fill="#ff5d7a"/><path d="M29 27.6l1 2.1 2.3.3-1.7 1.6.4 2.3-2-1.1-2 1.1.4-2.3-1.7-1.6 2.3-.3z" fill="#2f6fe8"/><circle cx="39.5" cy="30.5" r="2.6" fill="#22c55e"/></g><rect x="14" y="46" width="30" height="7" rx="3.5" fill="#dfe8ff"/><g class="c2-lever"><path d="M51 36h5V19" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="56" cy="15" r="5" fill="#ff5d7a"/></g></svg>';
const dkey = (d = new Date()) => d.toLocaleDateString('sv-SE');
// Einmaliger Neustart des Tagesquiz (Ben, 07.12.2026): wer heute schon gespielt hat, darf nochmal – inklusive neuem Los
const RESET_ID = '2026-12-07a';
try { if (ls.get('bm.fdt.reset', '') !== RESET_ID) { const t = dkey(), st = ls.get('bm.fdt', null); if (st && st.d === t) localStorage.removeItem('bm.fdt'); const lo = ls.get('tutor.los', null); if (lo && lo.last === t) { lo.last = ''; ls.set('tutor.los', lo); } ls.set('bm.fdt.reset', RESET_ID); } } catch (e) {}
const hash = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const tr = (e, d) => { try { window.BM && window.BM.track(e, d); } catch (x) {} };
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Was schon dran war (Fragen und Themen der letzten Tage) – damit sich das Tagesquiz nicht wiederholt
const SEEN = 'bm.fdtSeen', THS = 'bm.fdtTh';
const gesehen = tag => new Set((ls.get(SEEN, []) || []).filter(x => x.d < tag).map(x => x.q));
const themenZuletzt = tag => new Set((ls.get(THS, []) || []).filter(x => x.d < tag && x.d >= dkey(new Date(Date.now() - 21 * 864e5))).map(x => x.t));
function merke(tag, fragen, themen) {
  try {
    const s1 = (ls.get(SEEN, []) || []).filter(x => !(x.d === tag && fragen.includes(x.q))); fragen.forEach(q => s1.push({ q, d: tag })); ls.set(SEEN, s1.slice(-600));
    const s2 = (ls.get(THS, []) || []).filter(x => x.d !== tag); themen.filter(Boolean).forEach(t => s2.push({ t, d: tag })); ls.set(THS, s2.slice(-60));
  } catch (e) {}
}
const tagNr = tag => Math.floor(Date.parse(tag + 'T12:00:00Z') / 864e5);
// aus einer Liste das Element für heute: zuerst alles, was in den letzten 3 Wochen nicht dran war, der Reihe nach (kein Zufall, der sich wiederholt)
const fuerHeute = (arr, tag, key, salz = 0) => { if (!arr.length) return null; const z = themenZuletzt(tag); const frei = arr.filter(x => !z.has(key(x))); const l = frei.length ? frei : arr; return l[(tagNr(tag) * 7 + salz) % l.length]; };
function waehle() {
  const tag = dkey(), seed = hash(tag);
  for (const f of (M.getMe().faecher || []).filter(x => x.klausur && x.klausur >= tag).sort((a, b) => (a.klausur < b.klausur ? -1 : 1))) {
    const P = FP.planFuer(f); if (!P) continue;
    const pool = P.themen.filter(t => t.t && P.done.has(t.s));
    const t = pool.length ? fuerHeute(pool, tag, x => x.t) : P.heute.find(x => x.t) || fuerHeute(P.themen.filter(x => x.t), tag, x => x.t);
    if (t) return { t, f };
  }
  const alle = Object.values(FP.katalog()).flatMap(b => b.themen || []);
  return alle.length ? { t: fuerHeute(alle.filter(x => x.t), tag, x => x.t), f: null } : null;
}
function serie() { const d = ls.get('bm.fdtTage', []) || []; let n = 0; const x = new Date(); if (!d.includes(dkey(x))) x.setDate(x.getDate() - 1); while (d.includes(dkey(x))) { n++; x.setDate(x.getDate() - 1); } return n; }

// Zeit pro Frage im Tagesquiz – knapp, damit niemand die Frage nebenbei in eine KI kopiert; lange Fragen (Rechnungen) bekommen mehr Zeit
const sekFuer = (q, o) => Math.max(12, Math.min(30, Math.round(8 + (String(q).length + o.join('').length) / 30)));
export function frageDesTages() {
  const slot = h('div', { class: 'fdt-slot' });
  (async () => {
    await FP.ladeThemen();
    const w = waehle(); if (!w) return;
    // 5 Fragen: bis zu 3 zum Hauptthema, der Rest aus einem zweiten Thema desselben Bereichs (oder irgendeinem)
    const lade = async t => { try { const j = await (EN ? fetch(`/tutor/data/mc-en/${encodeURIComponent(t.t)}.json?v=1`).then(r => { if (!r.ok) throw 0; return r.json(); }).catch(() => fetch(`/tutor/data/mc/${encodeURIComponent(t.t)}.json?v=1`).then(r => r.json())) : fetch(`/tutor/data/mc/${encodeURIComponent(t.t)}.json?v=1`).then(r => r.json())); return (Array.isArray(j) ? j : []).filter(q => q && q[0] && Array.isArray(q[1]) && q[1].length >= 2); } catch (e) { return []; } };
    const tag = dkey();
    const fragen = await lade(w.t); if (!fragen.length) return;
    const kat = FP.katalog(), bereich = Object.values(kat).find(b => (b.themen || []).some(x => x.s === w.t.s));
    const andere = ((bereich && bereich.themen) || Object.values(kat).flatMap(b => b.themen || [])).filter(x => x.t && x.s !== w.t.s);
    const t2 = andere.length ? fuerHeute(andere, tag, x => x.t, 3) : null;
    const fragen2 = t2 ? await lade(t2) : [];
    const alt0 = ls.get('bm.fdt', null), vers = alt0 && alt0.d === tag && alt0.t === w.t.t ? (alt0.v || 0) : 0;   // Versuch 1–3: jeder Versuch andere Fragen
    // Fragen, die du an früheren Tagen schon hattest, kommen erst wieder, wenn alle anderen dran waren
    const alt1 = gesehen(tag);
    const nimm = (arr, n, salz) => { const neu = arr.filter(q => !alt1.has(q[0])), rest = arr.filter(q => alt1.has(q[0])); const ord = l => l.map(q => [hash(tag + salz + q[0] + (vers ? 'v' + vers : '')), q]).sort((a, b) => a[0] - b[0]).map(x => x[1]); return ord(neu).concat(ord(rest)).slice(0, Math.min(n, arr.length)); };
    const a1 = nimm(fragen, fragen2.length ? 3 : 5, w.t.t), satz = a1.concat(nimm(fragen2, 5 - a1.length, t2 ? t2.t : '')).slice(0, 5);
    merke(tag, satz.map(q => q[0]), [w.t.t, t2 && satz.length > a1.length ? t2.t : null]);
    const alt = ls.get('bm.fdt', null);
    const st = alt && alt.d === tag && alt.t === w.t.t && Array.isArray(alt.a) ? alt : { d: tag, t: w.t.t, a: [], v: 0 };
    const card = h('section', { class: 'fdt' });
    ['copy', 'cut', 'contextmenu'].forEach(t => card.addEventListener(t, e => { if (!e.target.closest('details')) e.preventDefault(); }));   // Fragen nicht einfach in eine KI kopieren
    const dots = h('div', { class: 'fdt-dots' }, satz.map(() => h('i')));
    const n0 = serie();
    const kopf = h('div', { class: 'fdt-h' }, h('span', { class: 'fdt-eye' }, h('span', { class: 'fdt-bolt', html: ico('spark') }), L('Tagesquiz', 'Daily quiz'), h('button', { class: 'fdt-i', type: 'button', 'aria-label': L('Spielregeln', 'Rules'), onclick: () => import('./los.js').then(m => m.openRules()) }, 'i')), dots);
    const body = h('div', { class: 'fdt-b' });
    card.append(kopf, h('small', { class: 'fdt-th' }, L(`${satz.length} Fragen · ${w.t.n}${t2 && satz.length > 3 ? ' & ' + t2.n : ''}`, `${satz.length} questions · ${w.t.n}`) + (n0 >= 2 ? L(` · ${n0} Tage in Folge`, ` · ${n0}-day streak`) : '')), body);
    const malDots = () => dots.querySelectorAll('i').forEach((d, i) => { d.className = st.a[i] == null ? (i === st.a.length ? 'cur' : '') : st.a[i] ? 'ok' : 'no'; });
    const speichern = () => ls.set('bm.fdt', st);
    function frage(i) {
      const [text, opts, erkl] = satz[i], richtig = opts[0], SEK_FRAGE = sekFuer(text, opts);
      const reihe = opts.map((o, k) => ({ o, k: hash(tag + o + k) })).sort((a, b) => a.k - b.k).map(x => x.o);
      const liste = h('div', { class: 'fdt-opts' + (reihe.some(o => o.length > 32) ? ' lang' : '') });   // lange Antworten untereinander statt gequetscht
      const fuss = h('div', { class: 'fdt-f' });
      // Zeit pro Frage (gegen Abschreiben bei einer KI): Startzeit wird gespeichert – Neuladen bringt keine neue Zeit
      if (!(st.q0 && st.q0.i === i)) { st.q0 = { i, t: Date.now() }; speichern(); }
      const tBar = h('b'), tNum = h('span', {}, String(SEK_FRAGE));
      const zeit = h('div', { class: 'fdt-time', role: 'timer', 'aria-label': L('Zeit für diese Frage', 'Time for this question') }, h('i', {}, tBar), tNum);
      const el = h('div', { class: 'fdt-step' }, h('p', { class: 'fdt-q' }, text), zeit, liste, fuss);
      let fertig = false, tm = 0;
      const aufloesen = (ok, btn, um) => {
        if (fertig) return; fertig = true; clearInterval(tm); zeit.classList.add('aus');
        liste.querySelectorAll('button').forEach(b => { b.disabled = true; b.classList.toggle('ok', b.dataset.v === richtig); b.classList.toggle('no', b === btn && !ok); });
        st.a[i] = ok; st.q0 = null; speichern(); malDots();
        if (ok && btn && !reduce()) { const r = btn.getBoundingClientRect(), cr = card.getBoundingClientRect(); card.appendChild(h('div', { class: 'fdt-burst', style: { left: (r.left - cr.left + 28) + 'px', top: (r.top - cr.top + r.height / 2) + 'px' } }, ...Array.from({ length: 14 }, (_, j) => h('i', { style: { '--a': (j * 25.7) + 'deg', '--d': (44 + (j % 4) * 14) + 'px' } })))); }
        const letzte = i === satz.length - 1;
        fuss.replaceChildren(
          // Auflösung kommt von Max selbst: Kopf + Sprechblase
          h('div', { class: 'fdt-res fdt-max' + (ok ? ' ja' : ' nein') }, h('img', { class: 'fdt-mf', src: tutorFace().src, srcset: tutorFace().srcset, alt: '', width: 56, height: 56 }),
            h('div', { class: 'fdt-sb' }, h('b', {}, um ? L('Zeit um! Die Antwort zählt als falsch.', 'Time’s up! That counts as wrong.') : ok ? SP.richtig() : SP.falsch()), erkl ? h('details', { class: 'fdt-why' }, h('summary', {}, L('Warum?', 'Why?')), h('p', {}, erkl)) : null)),
          h('button', { class: 'fdt-next', type: 'button', onclick: () => zeige(i + 1) }, letzte ? L('Ergebnis', 'Result') : L('Nächste Frage', 'Next question'), h('span', { html: ico('right') })));
      };
      reihe.forEach((o, k) => liste.append(h('button', { class: 'fdt-o', type: 'button', 'data-v': o, style: { '--i': String(k) }, onclick: e => aufloesen(o === richtig, e.currentTarget, false) }, h('span', { class: 'fdt-k' }, 'ABCD'[k]), h('span', {}, o))));
      const tick = () => {
        if (!el.isConnected && fertig) { clearInterval(tm); return; }
        const left = Math.max(0, SEK_FRAGE - (Date.now() - st.q0.t) / 1000);
        tBar.style.transform = `scaleX(${left / SEK_FRAGE})`; tNum.textContent = String(Math.ceil(left)); zeit.classList.toggle('hot', left <= 5);
        if (left <= 0) aufloesen(false, null, true);
      };
      tick(); if (!fertig) tm = setInterval(() => { if (!slot.isConnected) { clearInterval(tm); return; } tick(); }, 100);
      return el;
    }
    function ergebnis() {
      const r = st.a.filter(Boolean).length, n = satz.length;
      const d = ls.get('bm.fdtTage', []) || []; if (!d.includes(tag)) { d.push(tag); ls.set('bm.fdtTage', d.slice(-60)); tr('Tageschallenge', `${r}/${n}`); }
      XP.gib('frage', 1);
      const se = serie();
      card.classList.add('fertig', r === n ? 'perfekt' : r ? 'gut' : 'mau');
      const el = h('div', { class: 'fdt-end' },
        h('div', { class: 'fdt-score' }, h('b', {}, `${r}/${n}`), h('small', {}, L('richtig', 'correct'))),
        h('div', { class: 'fdt-et' }, h('b', {}, SP.ergebnis(r, n)),
          h('small', {}, !r && (st.v || 0) < 2 ? L('Noch nicht vorbei – du hast weitere Versuche.', 'Not over yet – you have more tries.') : se >= 2 ? L(`${se} Tage in Folge · morgen kommt das nächste`, `${se}-day streak · next one tomorrow`) : L('Morgen kommt das nächste Tagesquiz.', 'Next quiz tomorrow.')),
          h('a', { class: 'fdt-go', href: FP.themaHref(w.t, w.f) }, L(`${w.t.n} an der Tafel`, `${w.t.n} on the board`), h('span', { html: ico('right') }))));
      // Belohnung: ein Los pro Tag, egal wie viele richtig waren
      import('./los.js').then(LO => {
        // Mindestens 1 richtig = Los. Alles falsch: bis zu 3 Versuche am Tag
        if (!r) { const left = 2 - (st.v || 0);
          el.appendChild(left > 0 ? h('button', { class: 'fdt-los fdt-retry', type: 'button', onclick: () => { ls.set('bm.fdt', { d: tag, t: w.t.t, a: [], v: (st.v || 0) + 1 }); slot.replaceWith(frageDesTages()); } }, h('span', { class: 'fdt-losi', html: ico('spark') }), h('span', {}, h('b', {}, L('Noch kein Los – versuch’s nochmal', 'No ticket yet – try again')), h('small', {}, L(`Mindestens 1 richtig = 1 Los · noch ${left} ${left === 1 ? 'Versuch' : 'Versuche'} mit neuen Fragen`, `At least 1 right = 1 ticket · ${left} ${left === 1 ? 'try' : 'tries'} left with new questions`))), h('span', { class: 'fdt-losg' }, L('Nochmal', 'Retry')))
            : h('p', { class: 'fdt-losn' }, L('Heute kein Los – morgen gibt’s neue Fragen und eine neue Chance.', 'No ticket today – new questions and a new chance tomorrow.')));
          return; }
        LO.earnLos(r); const n2 = LO.losCount();
        el.appendChild(n2 ? h('button', { class: 'fdt-los', type: 'button', onclick: () => { document.querySelector('.h5-bg')?.click(); LO.openAutomat(); } }, h('span', { class: 'fdt-losi', html: ico('spark') }), h('span', {}, h('b', {}, L('Du hast ein Los gewonnen!', 'You won a ticket!')), h('small', {}, L(`${r} von ${n} richtig – je mehr richtig, desto seltener das Accessoire`, `${r} of ${n} right – the more right, the rarer the item`))), h('span', { class: 'fdt-losg' }, L('Ziehen', 'Draw')))
          : h('p', { class: 'fdt-losn' }, L('Dein Los für heute hast du schon gezogen. Morgen gibt’s das nächste.', 'You’ve drawn today’s ticket. Next one tomorrow.'))); }).catch(() => {});
      if (r === n && !reduce()) card.appendChild(h('div', { class: 'fdt-burst gross', style: { left: '50%', top: '40%' } }, ...Array.from({ length: 22 }, (_, j) => h('i', { style: { '--a': (j * 16.4) + 'deg', '--d': (70 + (j % 5) * 22) + 'px' } }))));
      return el;
    }
    function zeige(i) {
      malDots();
      const neu = i >= satz.length ? ergebnis() : frage(i);
      if (body.firstChild && !reduce()) neu.animate([{ opacity: 0, transform: 'translateX(24px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.16,1,.3,1)' });
      body.replaceChildren(neu);
    }
    zeige(Math.min(st.a.length, satz.length));
    slot.replaceChildren(card);
  })();
  return slot;
}


// Tagesquiz als Fenster – von überall (Heute, Kleiderschrank, Gastseite), mit und ohne Konto
export const heuteGespielt = () => { try { const st = JSON.parse(localStorage.getItem('bm.fdt') || 'null'); return !!(st && st.d === dkey() && Array.isArray(st.a) && st.a.length >= 5); } catch (e) { return false; } };
export function openTagesquiz() {
  const zu = () => { bg.classList.remove('on'); setTimeout(() => bg.remove(), 250); removeEventListener('keydown', esc); };
  const esc = e => { if (e.key === 'Escape') zu(); };
  const card = h('div', { class: 'h5-mod hs', role: 'dialog', 'aria-modal': 'true' }, h('button', { class: 'h5-x', type: 'button', 'aria-label': L('Schließen', 'Close'), html: ico('x'), onclick: zu }), frageDesTages());
  const bg = h('div', { class: 'h5-bg', onclick: e => { if (e.target === bg) zu(); } }, card);
  document.body.appendChild(bg); addEventListener('keydown', esc); requestAnimationFrame(() => bg.classList.add('on'));
  tr('Tagesquiz geöffnet', '');
}
