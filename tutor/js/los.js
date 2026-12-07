// Tägliches Los: Wer die Tageschallenge durchspielt (alle 5 Fragen, egal ob richtig), bekommt ein Los.
// Im Automaten rattern Teile aus dem Kleiderschrank durch, werden langsamer und bleiben bei einem stehen – das gehört dann dir, für immer.
// Free: gewonnene Teile darf man ohne Ticket tragen. Ticket: alles außer den seltenen Los-Teilen, die gibt es nur hier.
// Lose gibt es nur fürs Lernen, nie für Geld.
import { h, ico, ls } from './util.js';
import { L } from './i18n.js';
import { getAccount } from './api.js';
import { wdSrc, PERSONA } from './face.js';

const OWN = 'tutor.wd.own', NEU = 'tutor.wd.new', LOS = 'tutor.los';
const dkey = (d = new Date()) => d.toLocaleDateString('sv-SE');
const tr = (e, d) => { try { window.BM && window.BM.track(e, d); } catch (x) {} };
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Seltene Teile: nur per Los (auch mit Ticket)
export const RARE = { head: ['krone', 'heiligenschein', 'wikinger'], eyes: ['stern'], neck: ['kette', 'medaille'] };
export const isRare = (slot, id) => (RARE[slot] || []).includes(id);
const FREE = { style: ['std'], hair: ['blond'], head: ['none', 'santa'], eyes: ['none'], neck: ['none'], top: ['auto'], shirt: ['none'] };

export const owned = () => ls.get(OWN, []) || [];
export const owns = (slot, id) => owned().includes(slot + ':' + id);
export const newOnes = () => ls.get(NEU, []) || [];
export const isNew = (slot, id) => newOnes().includes(slot + ':' + id);
export function canWear(slot, id, pro = !!(getAccount() && getAccount().pro)) {
  if (!id || (FREE[slot] || []).includes(id)) return true;
  if (isRare(slot, id)) return owns(slot, id);
  return pro || owns(slot, id);
}
export function seen(slot, id) { const k = slot + ':' + id, n = newOnes(); if (!n.includes(k)) return; ls.set(NEU, n.filter(x => x !== k)); paintDot(); }
export const losCount = () => (ls.get(LOS, {}) || {}).n || 0;
export const losToday = () => (ls.get(LOS, {}) || {}).last === dkey();
// Nach der Tageschallenge: ein Los pro Tag
export function earnLos() {
  const st = ls.get(LOS, {}) || {}; if (st.last === dkey()) return false;
  st.last = dkey(); st.n = (st.n || 0) + 1; ls.set(LOS, st); tr('Los bekommen'); dispatchEvent(new Event('bm:los')); return true;
}
function useLos() { const st = ls.get(LOS, {}) || {}; st.n = Math.max(0, (st.n || 0) - 1); ls.set(LOS, st); dispatchEvent(new Event('bm:los')); }
function grant(slot, id) {
  const k = slot + ':' + id, o = owned(); if (!o.includes(k)) { o.push(k); ls.set(OWN, o); }
  const n = newOnes(); if (!n.includes(k)) { n.unshift(k); ls.set(NEU, n); }
  paintDot(); sync();
}
const sync = () => import('./me.js').then(M => M.updateMe(m => { m.wdOwn = owned(); }, { quiet: true })).catch(() => {});
// Punkt am Kleiderbügel, solange etwas Neues ungesehen ist
export function paintDot() { const on = newOnes().length > 0; if (on) document.documentElement.dataset.wdnew = '1'; else delete document.documentElement.dataset.wdnew; }
paintDot();
// Gewonnene Teile vom Konto übernehmen (anderes Gerät)
import('./me.js').then(M => { const m = M.getMe && M.getMe(); const r = (m && m.wdOwn) || []; if (!r.length) return; const o = owned(); const all = [...new Set(o.concat(r))]; if (all.length !== o.length) ls.set(OWN, all); }).catch(() => {});

// Alles, was man gewinnen kann (ohne Standard). Marie: keine Frisuren/Haarfarben (sie hat ihre eigenen Haare)
async function pool() {
  const W = await import('./wardrobe.js');
  const pro = !!(getAccount() && getAccount().pro), marie = PERSONA() === 'marie';
  const all = W.losItems().filter(x => !(marie && (x.slot === 'style' || x.slot === 'hair')));
  return { all, win: all.filter(x => !canWear(x.slot, x.id, pro) && (!pro || isRare(x.slot, x.id))) };
}
const tile = (x, big) => h('span', { class: 'lo-tile' + (x.rare ? ' rare' : '') + (big ? ' big' : '') },
  x.slot === 'hair' ? h('i', { class: 'lo-sw', style: { '--c': x.c } }) : h('img', { src: x.slot === 'style' && x.id === 'std' ? '/tutor/img/max-hair.webp?v=2' : wdSrc(x.id, x.slot), alt: '', decoding: 'async' }));

// ---------- Der Automat ----------
export async function openAutomat() {
  if (document.querySelector('.lo-bg')) return;
  const { all, win } = await pool();
  tr('Automat geöffnet', String(losCount()));
  const close = () => { bg.classList.remove('on'); setTimeout(() => bg.remove(), 260); removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape' && !busy) close(); };
  let busy = false;
  const reel = h('div', { class: 'lo-reel' });
  const win1 = h('div', { class: 'lo-win' }, reel, h('i', { class: 'lo-mark l' }), h('i', { class: 'lo-mark r' }));
  const bulbs = h('div', { class: 'lo-bulbs', 'aria-hidden': 'true' }, ...Array.from({ length: 18 }, (_, i) => h('i', { style: { '--i': String(i) } })));
  const count = h('b', { class: 'lo-count' });
  const btn = h('button', { class: 'lo-go', type: 'button' });
  const note = h('p', { class: 'lo-note' });
  const result = h('div', { class: 'lo-res', hidden: true });
  const machine = h('div', { class: 'lo-mach' }, bulbs, h('div', { class: 'lo-top' }, h('span', { class: 'lo-eye' }, L('Dein Los', 'Your ticket')), count), win1, btn, note);
  const box = h('div', { class: 'lo', role: 'dialog', 'aria-modal': 'true', 'aria-label': L('Los ziehen', 'Draw your ticket') },
    h('button', { class: 'lo-x', type: 'button', 'aria-label': L('Schließen', 'Close'), html: ico('x'), onclick: () => { if (!busy) close(); } }),
    machine, result);
  const bg = h('div', { class: 'lo-bg', onclick: e => { if (e.target === bg && !busy) close(); } }, box);
  document.body.appendChild(bg); addEventListener('keydown', onKey); requestAnimationFrame(() => bg.classList.add('on'));

  const rnd = a => a[Math.random() * a.length | 0];
  const fill = (target, n) => { const xs = Array.from({ length: n }, () => rnd(all)); if (target) { xs[n - 3] = target; for (const j of [n - 4, n - 2]) while (all.length > 2 && xs[j].id === target.id) xs[j] = rnd(all); } reel.replaceChildren(...xs.map(x => tile(x))); return xs; };
  fill(null, 5);
  const TH = () => reel.firstElementChild?.offsetHeight || 112;   // Höhe einer Kachel (Handy kleiner)
  requestAnimationFrame(() => { reel.style.transform = `translateY(${-TH()}px)`; });
  const paint = () => {
    const n = losCount();
    count.textContent = n === 1 ? L('1 Los', '1 ticket') : L(`${n} Lose`, `${n} tickets`);
    btn.disabled = !n || !win.length;
    btn.replaceChildren(h('span', { html: ico('spark') }), n ? L('Los ziehen', 'Draw') : L('Kein Los offen', 'No ticket left'));
    note.textContent = !win.length ? L('Du hast schon alles gewonnen. Neue Accessoires kommen bald.', 'You’ve won everything. New items are coming soon.')
      : n ? L(`Noch ${win.length} Accessoires zu gewinnen – gewonnene Accessoires gehören dir für immer.`, `${win.length} items left to win – what you win is yours forever.`)
      : losToday() ? L('Morgen gibt’s nach dem Tagesquiz das nächste Los.', 'Next ticket tomorrow after the daily challenge.') : L('Spiel das Tagesquiz durch – dann bekommst du ein Los.', 'Finish the daily challenge to get a ticket.');
  };
  paint();

  btn.onclick = async () => {
    if (busy || !losCount() || !win.length) return;
    busy = true; box.classList.add('spin'); useLos(); paint(); btn.disabled = true; btn.replaceChildren(L('Viel Glück …', 'Good luck …')); note.textContent = '';
    // Gewinn: seltene Teile seltener
    const wts = win.map(x => x.rare ? 1 : 3), sum = wts.reduce((a, b) => a + b, 0); let r = Math.random() * sum, pick = win[0];
    for (let i = 0; i < win.length; i++) { r -= wts[i]; if (r <= 0) { pick = win[i]; break; } }
    grant(pick.slot, pick.id);
    tr('Los gezogen', pick.slot + ':' + pick.id);
    const N = 46; fill(pick, N);
    const th = TH(), end = -((N - 3) * th) + th;   // Gewinner in der Mitte des Fensters (3 Kacheln sichtbar)
    const dur = reduce() ? 300 : 4600;
    const an = reel.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${end - 26}px)`, offset: .9 }, { transform: `translateY(${end + 8}px)`, offset: .96 }, { transform: `translateY(${end}px)` }],
      { duration: dur, easing: 'cubic-bezier(.08,.62,.18,1)', fill: 'forwards' });
    // Ratter-Takt: Zeiger wippt bei jeder Kachel
    let last = 0; const marks = win1.querySelectorAll('.lo-mark');
    const tick = () => { if (an.playState !== 'running') return; const m = new DOMMatrix(getComputedStyle(reel).transform); const k = Math.floor(-m.m42 / th);
      if (k !== last) { last = k; marks.forEach(e => e.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(.55)' }, { transform: 'scaleX(1)' }], { duration: 110 })); }
      requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    await an.finished.catch(() => {});
    reel.style.transform = `translateY(${end}px)`; an.cancel();
    box.classList.remove('spin'); box.classList.add('hit');
    try { navigator.vibrate && navigator.vibrate([18, 40, 30]); } catch (e) {}
    const hitTile = reel.children[N - 3]; hitTile && hitTile.classList.add('hit');
    await new Promise(r => setTimeout(r, reduce() ? 50 : 750));
    zeigeGewinn(pick);
    busy = false;
  };

  function zeigeGewinn(x) {
    const ok = canWear(x.slot, x.id);
    result.replaceChildren(
      h('div', { class: 'lo-burst', 'aria-hidden': 'true' }, ...Array.from({ length: 26 }, (_, j) => h('i', { style: { '--a': (j * 13.85) + 'deg', '--d': (110 + (j % 4) * 34) + 'px' } }))),
      h('div', { class: 'lo-rays', 'aria-hidden': 'true' }),
      tile(x, true),
      h('span', { class: 'lo-wint' }, x.rare ? L('Selten · nur per Los', 'Rare · ticket only') : L('Gewonnen', 'You won')),
      h('b', { class: 'lo-name' }, x.name),
      h('p', { class: 'lo-sub' }, ok ? L('Gehört dir. Liegt ganz oben in deinem Kleiderschrank.', 'It’s yours. It’s right at the top of your wardrobe.') : ''),
      h('div', { class: 'lo-acts' },
        h('button', { class: 'lo-wear', type: 'button', onclick: () => { close(); import('./wardrobe.js').then(m => m.openWardrobe('los', { slot: x.slot, id: x.id })); } }, h('span', { html: ico('hanger') }), L('Jetzt anziehen', 'Put it on now')),
        losCount() ? h('button', { class: 'lo-again', type: 'button', onclick: () => { result.hidden = true; machine.hidden = false; box.classList.remove('hit'); paint(); } }, L('Nächstes Los', 'Next ticket')) : h('button', { class: 'lo-again', type: 'button', onclick: close }, L('Später', 'Later'))));
    machine.hidden = true; result.hidden = false;
  }
}
