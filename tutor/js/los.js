// Automat: Wer das Tagesduell gewinnt (fdt.js), bekommt einen Dreh – dazu höchstens einer pro Tag für Siege gegen Kommilitonen (duell.js).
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
// Seltenheit in BWL-Stufen. Je mehr richtig im Tagesquiz, desto besser die Chancen auf seltene Stufen.
export const TIERS = [
  { k: 'azubi', n: () => L('Azubi', 'Intern'), c: '#64748b', d: () => L('Kommt oft. Wie Praktikumsabsagen.', 'Common. Like internship rejections.') },
  { k: 'junior', n: () => L('Junior', 'Junior'), c: '#16a34a', d: () => L('Schon was. Aber noch kein Firmenwagen.', 'Decent. But no company car yet.') },
  { k: 'manager', n: () => L('Manager', 'Manager'), c: '#2563eb', d: () => L('Selten. Hat einen eigenen Parkplatz.', 'Rare. Has a reserved parking spot.') },
  { k: 'vorstand', n: () => L('Vorstand', 'Board'), c: '#7c3aed', d: () => L('Sehr selten. Bonus auch bei Verlust.', 'Very rare. Bonus even at a loss.') },
  { k: 'unicorn', n: () => L('Unicorn', 'Unicorn'), c: '#d97706', d: () => L('Legendär. 1 Mrd. Bewertung, 0 € Umsatz.', 'Legendary. $1bn valuation, zero revenue.') },
];
const TIER_OF = {
  unicorn: ['head:krone', 'head:heiligenschein'],
  vorstand: ['head:wikinger', 'eyes:stern', 'neck:kette', 'neck:medaille'],
  manager: ['head:kopfhoerer', 'head:cowboy', 'head:doktorhut', 'head:zylinder', 'eyes:sonnenbrille', 'eyes:monokel', 'style:banker', 'style:afro'],
  junior: ['head:muetze', 'head:fischerhut', 'head:partyhut', 'head:katze', 'eyes:herz', 'eyes:ski', 'neck:perlen', 'style:locken', 'style:buzz', 'style:tolle'],
};
export const tierOf = (slot, id) => { const k = slot + ':' + id; for (const [t, xs] of Object.entries(TIER_OF)) if (xs.includes(k)) return TIERS.find(x => x.k === t); return TIERS[0]; };
// Chancen je Stufe (Azubi, Junior, Manager, Vorstand, Unicorn) nach Anzahl richtiger Antworten
export const CHANCE = { 1: [70, 24, 5, 1, 0], 2: [52, 32, 12, 3, 1], 3: [36, 34, 20, 8, 2], 4: [22, 32, 28, 14, 4], 5: [10, 26, 32, 22, 10] };
const FREE = { style: ['std'], hair: ['blond'], head: ['none', 'santa'], eyes: ['none'], neck: ['none'], face: ['none'], top: ['auto'], shirt: ['none'] };

export const owned = () => ls.get(OWN, []) || [];
export const owns = (slot, id) => owned().includes(slot + ':' + id);
export const newOnes = () => ls.get(NEU, []) || [];
export const isNew = (slot, id) => newOnes().includes(slot + ':' + id);
export function canWear(slot, id, pro = !!(getAccount() && getAccount().pro)) {
  if (!id || slot === 'hair' || (FREE[slot] || []).includes(id)) return true;   // Haarfarben sind kein Accessoire: immer frei
  if (isRare(slot, id)) return owns(slot, id);
  return pro || owns(slot, id);
}
export function seen(slot, id) { const k = slot + ':' + id, n = newOnes(); if (!n.includes(k)) return; ls.set(NEU, n.filter(x => x !== k)); paintDot(); }
export const losCount = () => (ls.get(LOS, {}) || {}).n || 0;
export const losToday = () => (ls.get(LOS, {}) || {}).last === dkey();
// Ein Dreh am Automaten: pro Tag einer fürs gewonnene Tagesduell (quelle 'tag') und höchstens einer für Siege gegen Kommilitonen ('freund')
export function earnLos(score = 3, quelle = 'tag') {
  const st = ls.get(LOS, {}) || {}, k = quelle === 'freund' ? 'lastF' : quelle === 'schach' ? 'lastS' : 'last'; if (st[k] === dkey()) return false;
  st[k] = dkey(); st.n = (st.n || 0) + 1; st.q = (st.q || []).concat(Math.max(1, Math.min(5, score))); ls.set(LOS, st); tr('Los bekommen'); dispatchEvent(new Event('bm:los')); return true;
}
// Level-Aufstieg (level.js): Drehs ohne Tagesgrenze
export function giveLos(n = 1, score = 3) {
  const st = ls.get(LOS, {}) || {}; st.n = (st.n || 0) + n; st.q = (st.q || []).concat(Array.from({ length: n }, () => Math.max(1, Math.min(5, score)))); ls.set(LOS, st); tr('Los bekommen', 'Level'); dispatchEvent(new Event('bm:los'));
}
const nextScore = () => { const st = ls.get(LOS, {}) || {}; return (st.q && st.q.length) ? Math.max(...st.q) : 3; };
function useLos() { const st = ls.get(LOS, {}) || {}; st.n = Math.max(0, (st.n || 0) - 1); const q = st.q || []; if (q.length) q.splice(q.indexOf(Math.max(...q)), 1); st.q = q; ls.set(LOS, st); dispatchEvent(new Event('bm:los')); }
export function grant(slot, id) {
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

// Alles, was man gewinnen kann (ohne Standard). Frisuren passend zur Figur, Marie ohne Haarfarben
async function pool() {
  const W = await import('./wardrobe.js');
  const pro = !!(getAccount() && getAccount().pro), marie = PERSONA() === 'marie';
  // Max gewinnt nur kurze Frisuren, Marie nur ihre langen (keine Haarfarben)
  const all = W.losItems().filter(x => W.fitsPersona(x.slot, x.id, marie) && !(marie && x.slot === 'hair'));
  return { all, win: all.filter(x => !canWear(x.slot, x.id, pro) && (!pro || isRare(x.slot, x.id))) };
}
const tile = (x, big) => h('span', { class: 'lo-tile' + (x.rare ? ' rare' : '') + (big ? ' big' : ''), style: big ? { '--tc': tierOf(x.slot, x.id).c } : null },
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
  const machine = h('div', { class: 'lo-mach' }, bulbs, h('div', { class: 'lo-top' }, h('span', { class: 'lo-eye' }, L('Dein Automat', 'Your machine')), count, h('button', { class: 'lo-i', type: 'button', 'aria-label': L('Spielregeln', 'Rules'), onclick: () => openRules() }, 'i')), win1, btn, note);
  const box = h('div', { class: 'lo', role: 'dialog', 'aria-modal': 'true', 'aria-label': L('Am Automaten drehen', 'Spin the machine') },
    h('button', { class: 'lo-x', type: 'button', 'aria-label': L('Schließen', 'Close'), html: ico('x'), onclick: () => { if (!busy) close(); } }),
    machine, result);
  const bg = h('div', { class: 'lo-bg', onclick: e => { if (e.target === bg && !busy) close(); } }, box);
  document.body.appendChild(bg); addEventListener('keydown', onKey); requestAnimationFrame(() => bg.classList.add('on'));

  const rnd = a => a[Math.random() * a.length | 0];
  const fill = (target, n) => { const xs = Array.from({ length: n }, () => rnd(all)); if (target) { xs[n - 3] = target; for (const j of [n - 4, n - 2]) while (all.length > 2 && xs[j].id === target.id) xs[j] = rnd(all); } reel.replaceChildren(...xs.map(x => tile(x))); return xs; };
  fill(null, 5);
  const TH = () => reel.firstElementChild?.offsetHeight || 112;   // Höhe einer Kachel (Handy kleiner)
  requestAnimationFrame(() => { reel.style.transform = `translateY(${-TH()}px)`; });
  // Ohne Dreh (Ben 12.12.): statt grauem Knopf direkt die Wege zum nächsten Dreh
  const wege = h('div', { class: 'lo-wege' },
    h('button', { class: 'lo-weg gold', type: 'button', onclick: () => { close(); import('./fdt.js').then(m => m.openTagesquiz()); } }, h('span', { html: ico('trophy') }), h('b', {}, L('Tagesduell spielen', 'Play the daily duel')), h('small', {}, L('Sieg = 1 Dreh', 'Win = 1 spin'))),
    h('button', { class: 'lo-weg gruen', type: 'button', onclick: () => { close(); location.hash = '#/app/schach'; } }, h('span', { class: 'lo-wsp' }), h('b', {}, L('BWL-Schach', 'Business chess')), h('small', {}, L('Sieg = 1 Dreh', 'Win = 1 spin'))));
  import('./schachfig.js').then(F => { F.figurenBereit(); const sp = wege.querySelector('.lo-wsp'); if (sp) sp.innerHTML = F.figSvg(2); }).catch(() => {});   // Springer wie auf der Schach-Karte (Ben 12.12.: nicht die Fahne)
  btn.after && setTimeout(() => { if (!wege.isConnected && btn.parentNode) btn.parentNode.insertBefore(wege, btn.nextSibling); }, 0);
  const paint = () => {
    const n = losCount();
    count.textContent = n === 1 ? L('1 Dreh', '1 spin') : L(`${n} Drehs`, `${n} spins`);
    btn.disabled = !n || !win.length;
    btn.replaceChildren(h('span', { html: ico('spark') }), n ? L('Drehen', 'Spin') : L('Kein Dreh offen', 'No spin left'));
    wege.hidden = !!n || !win.length; btn.hidden = !n && !!win.length;
    note.textContent = !win.length ? L('Du hast schon alles gewonnen. Neue Accessoires kommen bald.', 'You’ve won everything. New items are coming soon.')
      : n ? L('Je mehr du im Duell richtig hattest, desto seltener das Accessoire.', 'The more you got right in the duel, the rarer the item.')
      : L('Drehs bekommst du für gewonnene Tagesduelle und Schachpartien – und bei jedem Level-Aufstieg.', 'You get spins for winning daily duels and chess games – and every time you level up.');
  };
  paint();

  btn.onclick = async () => {
    if (busy || !losCount() || !win.length) return;
    busy = true; box.classList.add('spin'); paint(); btn.disabled = true; btn.replaceChildren(L('Viel Glück …', 'Good luck …')); note.textContent = '';
    // Gewinn: seltene Teile seltener
    const score = nextScore(), ch = CHANCE[score] || CHANCE[3];
    const byTier = TIERS.map(t => win.filter(x => tierOf(x.slot, x.id).k === t.k));
    const wts = ch.map((c, i) => byTier[i].length ? c || .2 : 0), sum = wts.reduce((a, b) => a + b, 0); let r = Math.random() * sum, ti = byTier.findIndex(x => x.length);
    for (let i = 0; i < wts.length; i++) { r -= wts[i]; if (r <= 0 && wts[i]) { ti = i; break; } }
    const pool = byTier[ti], pick = pool[Math.random() * pool.length | 0];
    useLos(); grant(pick.slot, pick.id);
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
      (() => { const t = tierOf(x.slot, x.id); return h('span', { class: 'lo-tier', style: { '--tc': t.c } }, t.n(), h('small', {}, t.d())); })(),
      h('b', { class: 'lo-name' }, x.name),
      h('p', { class: 'lo-sub' }, ok ? L('Gehört dir. Liegt ganz oben in deinem Kleiderschrank.', 'It’s yours. It’s right at the top of your wardrobe.') : ''),
      h('div', { class: 'lo-acts' },
        h('button', { class: 'lo-wear', type: 'button', onclick: () => { close(); import('./wardrobe.js').then(m => m.openWardrobe('los', { slot: x.slot, id: x.id })); } }, h('span', { html: ico('hanger') }), L('Jetzt anziehen', 'Put it on now')),
        losCount() ? h('button', { class: 'lo-again', type: 'button', onclick: () => { result.hidden = true; machine.hidden = false; box.classList.remove('hit'); paint(); } }, L('Nochmal drehen', 'Spin again')) : h('button', { class: 'lo-again', type: 'button', onclick: close }, L('Später', 'Later'))));
    machine.hidden = true; result.hidden = false;
  }
}

// ---------- Willkommensgeschenk: neues Konto → einmal gratis drehen ----------
// Nur für neue Konten (höchstens 3 Tage alt), einmal pro Konto. Meldung unten in der Mitte: klar sichtbar, aber ruhig.
const WELCOME = 'tutor.los.welcome';
function welcomeCard() {
  if (document.querySelector('.lw-card')) return;
  const tiles = ['krone2', 'g-herz', 'kopfhoerer2', 'cowboy', 'g-pilot', 'muetze2', 'zylinder', 'n-kette'].map(f => '/tutor/img/wd/' + f + '.webp?v=1');
  const reel = h('span', { class: 'lw-reel', 'aria-hidden': 'true' }, h('span', { class: 'lw-strip' }, ...tiles.concat(tiles.slice(0, 3)).map(src => h('i', {}, h('img', { src, alt: '', decoding: 'async' })))));
  const close = () => { c.classList.add('out'); setTimeout(() => c.remove(), 320); };
  const c = h('div', { class: 'lw-card', role: 'status' },
    reel,
    h('span', { class: 'lw-t' }, h('small', {}, L('Willkommensgeschenk', 'Welcome gift')), h('b', {}, L('Dreh einmal – ein Accessoire für Max gehört dir.', 'Spin once – an accessory for Max is yours.'))),
    h('span', { class: 'lw-b' },
      h('button', { class: 'lw-go', type: 'button', onclick: () => { close(); tr('Willkommensdreh geöffnet'); openAutomat(); } }, L('Jetzt drehen', 'Spin now')),
      h('button', { class: 'lw-later', type: 'button', onclick: () => { close(); tr('Willkommensdreh später'); } }, L('Später', 'Later'))));
  document.body.appendChild(c);
}
export function welcomeCheck(a) {
  if (!a || !a.email) return;
  const since = +a.since || +a.created || 0;
  if (!since || Date.now() - since > 3 * 864e5) return;
  const done = ls.get(WELCOME, {}) || {}; if (done[a.email]) return;
  done[a.email] = 1; ls.set(WELCOME, done);
  const st = ls.get(LOS, {}) || {}; st.n = (st.n || 0) + 1; st.q = (st.q || []).concat(3); ls.set(LOS, st); dispatchEvent(new Event('bm:los'));
  tr('Willkommensdreh bekommen');
  const show = (k = 0) => { if (document.querySelector('body > .modal-bg, .stw, .lo-bg, .wd-bg') && k < 40) return setTimeout(() => show(k + 1), 1500); welcomeCard(); };
  setTimeout(show, 2500);
}
import('./api.js').then(A => A.onAccount(a => welcomeCheck(a))).catch(() => {});

// ---------- Spielregeln Tagesduell + Seltenheit ----------
export function openRules() {
  if (document.querySelector('.lr-bg')) return;
  const close = () => { bg.classList.remove('on'); setTimeout(() => bg.remove(), 240); removeEventListener('keydown', key); };
  const key = e => { if (e.key === 'Escape') close(); };
  const rule = (n, t) => h('li', {}, h('b', {}, String(n)), h('span', {}, t));
  const box = h('div', { class: 'lr', role: 'dialog', 'aria-modal': 'true', 'aria-label': L('Spielregeln', 'Rules') },
    h('button', { class: 'lr-x', type: 'button', 'aria-label': L('Schließen', 'Close'), html: ico('x'), onclick: close }),
    h('span', { class: 'lr-eye' }, L('Tagesduell', 'Daily duel')), h('h3', {}, L('So funktioniert’s', 'How it works')),
    h('ol', { class: 'lr-rules' },
      rule(1, L('Jeden Tag ein Herausforderer aus Max’ Crew: 3 Runden, je 3 echte Klausurfragen, jede mit Zeitlimit.', 'A challenger from Max’s crew every day: 3 rounds of 3 real exam questions, each timed.')),
      rule(2, L('Gewinnst du, drehst du am Automaten. Ein Sieg gegen Kommilitonen bringt auch einen Dreh (1× pro Tag).', 'Win and you spin the machine. Beating a classmate also earns a spin (once a day).')),
      rule(3, L('Je mehr du richtig hast, desto besser deine Chance auf seltene Accessoires. Seite verlassen während einer Frage: Verwarnung, beim dritten Mal verloren.', 'The more you get right, the better your odds for rare items. Leaving the page during a question: warning, third time you lose.')),
      rule(4, L('Gewonnenes gehört dir für immer – auch ohne Ticket. Keine Doppelten.', 'What you win is yours forever – even without a ticket. No duplicates.')),
      rule(5, L('Vorstand und Unicorn gibt’s nur am Automaten. Auch mit Ticket.', 'Board and Unicorn only come from the machine. Even with a ticket.'))),
    h('div', { class: 'lr-th' }, h('span', {}, L('Seltenheit', 'Rarity')), h('span', {}, L('knapp', 'close')), h('span', {}, L('9 von 9', '9 of 9'))),
    h('div', { class: 'lr-tiers' }, ...TIERS.map((t, i) => h('div', { class: 'lr-t', style: { '--tc': t.c } },
      h('span', { class: 'lr-tn' }, h('i'), h('span', {}, h('b', {}, t.n()), h('small', {}, t.d()))), h('span', { class: 'lr-p' }, CHANCE[1][i] + ' %'), h('span', { class: 'lr-p hi' }, CHANCE[5][i] + ' %')))),
    h('p', { class: 'lr-note' }, L('Drehs gibt es nur fürs Lernen – nie für Geld.', 'Spins only come from studying – never for money.')));
  const bg = h('div', { class: 'lr-bg', onclick: e => { if (e.target === bg) close(); } }, box);
  document.body.appendChild(bg); addEventListener('keydown', key); requestAnimationFrame(() => bg.classList.add('on'));
}
