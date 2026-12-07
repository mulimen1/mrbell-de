// Start in 20 Sekunden: Nach dem Konto drei Antippen (Fach, Termin, Zeit pro Tag) – danach steht der Klausur-Fahrplan,
// ganz ohne Upload. Fächer ohne fertige Themen bekommen einmalig eine Themenliste von Max (fahrplan.js → eigeneThemen).
import { tutorFace } from './face.js';
import { h, ico, uid, ls } from './util.js';
import { L, LOCALE } from './i18n.js';
import * as M from './me.js';
import * as FP from './fahrplan.js';
import { PAL } from './views/me.js';
import * as XP from './xp.js';

const AUTO = ['blau', 'lila', 'orange', 'petrol', 'pink', 'indigo', 'gruen', 'rot'];
const dkey = (d = new Date()) => d.toLocaleDateString('sv-SE');
const plusTage = n => { const d = new Date(); d.setDate(d.getDate() + n); return dkey(d); };
const fmt = (iso, o) => new Date(iso + 'T00:00').toLocaleDateString(LOCALE, o);
const tr = (e, d) => { try { window.BM && window.BM.track(e, d); } catch (x) {} };
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let offen = false;
// Automatisch nur einmal: eingeloggt, noch kein Fach, keine eigenen Skripte, nicht über eine Themen-/Anzeigen-Seite gekommen
export function vielleichtStarten() {
  try {
    if (offen || ls.get('bm.startWiz', 0)) return;
    if (/[?&](thema|q|fp|gclid|gbraid|wbraid)=/.test(location.search)) return;
    const me = M.getMe();
    if ((me.faecher || []).length || me.startWiz) return;
    import('./state.js').then(st => { if ((st.S.list || []).some(d => !d.sample)) return; setTimeout(() => { if (!(M.getMe().faecher || []).length && /^#\/app\/tutor/.test(location.hash)) oeffnen(); }, 900); });
  } catch (e) {}
}

export function oeffnen({ fach = '', los = false } = {}) {
  if (offen) return; offen = true;
  try { ls.set('bm.startWiz', Date.now()); M.updateMe(m => { m.startWiz = Date.now(); }, { quiet: true }); } catch (e) {}
  tr('Start-Assistent', 'auf');
  const st = { fach, iso: '', art: 'klausur', min: 30 };
  const steps = h('div', { class: 'stw-steps' });
  const dots = h('div', { class: 'stw-dots' }, [0, 1, 2, 3].map(() => h('i')));
  const back = h('button', { class: 'stw-back', type: 'button', 'aria-label': L('Zurück', 'Back'), html: ico('left'), hidden: true });
  const x = h('button', { class: 'stw-x', type: 'button', 'aria-label': L('Schließen', 'Close'), html: ico('x') });
  const card = h('div', { class: 'stw-card', role: 'dialog', 'aria-modal': 'true', 'aria-label': L('Dein Start', 'Your start') }, h('div', { class: 'stw-top' }, back, dots, x), steps);
  const bg = h('div', { class: 'stw' }, card);
  document.body.appendChild(bg);
  document.documentElement.classList.add('stw-open');
  // Dateien aufs Fenster ziehen = hochladen
  card.addEventListener('dragover', e => { if ([...(e.dataTransfer?.types || [])].includes('Files')) { e.preventDefault(); card.classList.add('dz-on'); } });
  card.addEventListener('dragleave', e => { if (!card.contains(e.relatedTarget)) card.classList.remove('dz-on'); });
  card.addEventListener('drop', e => { const fs = e.dataTransfer?.files; if (!fs || !fs.length) return; e.preventDefault(); e.stopPropagation(); card.classList.remove('dz-on'); zu(); import('./app.js').then(m => m.startUpload([...fs])); });
  requestAnimationFrame(() => bg.classList.add('on'));
  let i = -1, gespeichert = null;
  const zu = () => { bg.classList.remove('on'); document.documentElement.classList.remove('stw-open'); setTimeout(() => bg.remove(), 320); offen = false; removeEventListener('keydown', esc); };
  const esc = e => { if (e.key === 'Escape') zu(); };
  addEventListener('keydown', esc);
  x.addEventListener('click', () => { tr('Start-Assistent', 'zu-' + i); zu(); });
  bg.addEventListener('click', e => { if (e.target === bg && i < 3) zu(); });
  back.addEventListener('click', () => { if (i === 0 && los) return zeigeLos(-1); if (i > 0 && i < 3) zeige(i - 1, -1); });

  const kopf = (eye, t, sub) => h('div', { class: 'stw-h' }, h('img', { class: 'stw-max', src: tutorFace().src, srcset: tutorFace().srcset, alt: '', width: 52, height: 52 }), h('div', {}, h('span', { class: 'stw-eye' }, eye), h('h2', {}, t), sub ? h('p', {}, sub) : null));

  function schritt1() {
    const eig = h('input', { class: 'field stw-in', maxlength: 60, placeholder: L('Anderes Fach, z. B. Wirtschaftsrecht', 'Other subject, e.g. business law'), value: st.fach && !FP.FACH_CHIPS.some(c => c[0] === st.fach) ? st.fach : '', autocomplete: 'off', enterkeyhint: 'next' });
    const weiter = h('button', { class: 'stw-mini', type: 'button', disabled: !eig.value.trim() }, L('Weiter', 'Next'), h('span', { html: ico('right') }));
    eig.addEventListener('input', () => { weiter.disabled = eig.value.trim().length < 2; });
    const nimm = n => { st.fach = n; zeige(1, 1); };
    eig.addEventListener('keydown', e => { if (e.key === 'Enter' && eig.value.trim().length >= 2) nimm(eig.value.trim()); });
    weiter.addEventListener('click', () => nimm(eig.value.trim()));
    return h('div', { class: 'stw-s' },
      kopf(L('Schritt 1 von 3', 'Step 1 of 3'), L('Welche Klausur schreibst du als Nächstes?', 'Which exam is next?'), L('Ich bau dir daraus deinen Fahrplan – ohne dass du etwas hochladen musst.', 'I’ll build your plan from it – no upload needed.')),
      h('div', { class: 'stw-chips' }, FP.FACH_CHIPS.map(([n, , ic, fb], k) => h('button', { class: 'stw-chip' + (st.fach === n ? ' on' : ''), type: 'button', style: { '--i': String(k), '--t1': (PAL[fb] || PAL.blau)[0], '--t2': (PAL[fb] || PAL.blau)[1] }, onclick: () => nimm(n) }, h('span', { class: 'stw-ci', html: ico(ic) }), h('b', {}, n)))),
      h('div', { class: 'stw-row' }, eig, weiter));
  }
  function schritt2() {
    const date = h('input', { class: 'field stw-in', type: 'date', min: dkey(), value: st.iso, 'aria-label': L('Datum', 'Date') });
    const live = h('p', { class: 'stw-live' });
    const nimm = iso => { st.iso = iso; zeige(2, 1); };
    const zeigLive = () => { if (/^\d{4}-\d{2}-\d{2}$/.test(date.value) && date.value >= dkey()) { const n = Math.round((new Date(date.value + 'T00:00') - new Date(dkey() + 'T00:00')) / 864e5); live.textContent = L(`${fmt(date.value, { weekday: 'long', day: 'numeric', month: 'long' })} · noch ${n} ${n === 1 ? 'Tag' : 'Tage'}`, `${fmt(date.value, { weekday: 'long', day: 'numeric', month: 'long' })} · ${n} days left`); ok.disabled = false; } else { live.textContent = ''; ok.disabled = true; } };
    const ok = h('button', { class: 'stw-mini', type: 'button', disabled: true, onclick: () => nimm(date.value) }, L('Weiter', 'Next'), h('span', { html: ico('right') }));
    date.addEventListener('input', zeigLive); date.addEventListener('change', zeigLive);
    const seg = h('div', { class: 'stw-seg' }, [['klausur', L('Klausur', 'Exam')], ['test', L('Test', 'Test')]].map(([v, t]) => h('button', { type: 'button', class: st.art === v ? 'on' : '', onclick: e => { st.art = v; seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === e.currentTarget)); } }, t)));
    setTimeout(zeigLive, 0);
    return h('div', { class: 'stw-s' },
      kopf(L('Schritt 2 von 3', 'Step 2 of 3'), L(`Wann ist ${st.fach}?`, `When is ${st.fach}?`), L('Ich rechne rückwärts – der letzte Tag bleibt für die Generalprobe.', 'I plan backwards – the last day is for the dress rehearsal.')),
      seg,
      h('div', { class: 'stw-chips stw-c4' }, [[7, L('in 1 Woche', 'in 1 week')], [14, L('in 2 Wochen', 'in 2 weeks')], [28, L('in 4 Wochen', 'in 4 weeks')], [56, L('in 8 Wochen', 'in 8 weeks')]].map(([n, t], k) =>
        h('button', { class: 'stw-chip stw-when', type: 'button', style: { '--i': String(k) }, onclick: () => nimm(plusTage(n)) }, h('b', {}, t), h('small', {}, fmt(plusTage(n), { weekday: 'short', day: 'numeric', month: 'short' }))))),
      h('div', { class: 'stw-or' }, h('span', {}, L('oder genaues Datum', 'or exact date'))),
      h('div', { class: 'stw-row' }, date, ok), live);
  }
  function schritt3() {
    // Für jede Wahl ehrlich zeigen, ob alle Themen bis zum Termin reinpassen – und die kleinste passende empfehlen
    const keys = FP.bereicheFuer(st.fach), kat = FP.katalog();
    const n = keys.length ? new Set(keys.flatMap(k => ((kat[k] || {}).themen || []).map(t => t.s))).size : 0;
    const tage = Math.max(0, Math.round((new Date(st.iso + 'T00:00') - new Date(dkey() + 'T00:00')) / 864e5)), lern = Math.max(1, tage - 1);
    const passt = m => !n || Math.round(m / 15) * lern >= n;
    const mins = [15, 30, 60].concat(n && !passt(60) ? [90] : []);
    const emp = n ? (mins.find(passt) || mins[mins.length - 1]) : 30;
    const name = { 15: L('Locker', 'Easy'), 30: L('Solide', 'Solid'), 60: L('Vollgas', 'Full throttle'), 90: L('Endspurt', 'Final sprint') };
    return h('div', { class: 'stw-s' },
      kopf(L('Schritt 3 von 3', 'Step 3 of 3'), L('Wie viel Zeit nimmst du dir pro Tag?', 'How much time per day?'), n ? L(`${n} Themen, ${lern} Lerntage. Ich zeig dir, was reinpasst.`, `${n} topics, ${lern} study days. Here’s what fits.`) : L('Lieber jeden Tag ein bisschen als einmal alles. Du kannst das jederzeit ändern.', 'A little every day beats everything at once. You can change it any time.')),
      h('div', { class: 'stw-zeit' + (mins.length > 3 ? ' vier' : '') }, mins.map((m, k) => { const pr = Math.round(m / 15), ok = passt(m);
        return h('button', { class: 'stw-z' + (m === emp ? ' emp' : '') + (n && !ok ? ' knapp' : ''), type: 'button', style: { '--i': String(k) }, onclick: () => { st.min = m; tr('Start-Assistent', 'min-' + m); zeige(3, 1); } },
          m === emp ? h('span', { class: 'stw-emp' }, n ? L('empfohlen', 'recommended') : L('beliebt', 'popular')) : null,
          h('b', {}, m + ' Min.'), h('strong', {}, name[m]), h('small', {}, L(`${pr} ${pr === 1 ? 'Thema' : 'Themen'} am Tag`, `${pr} ${pr === 1 ? 'topic' : 'topics'} a day`)),
          n ? h('em', { class: 'stw-fit' }, ok ? L('alles passt rein', 'everything fits') : L(`${Math.min(n, pr * lern)} von ${n}`, `${Math.min(n, pr * lern)} of ${n}`)) : null); })));
  }
  // Schritt 4: Fach anlegen, Plan bauen (Fach ohne Themen: Max stellt die Liste zusammen), Ergebnis animiert zeigen
  function schritt4() {
    const box = h('div', { class: 'stw-s stw-res' });
    const lade = h('div', { class: 'stw-load' }, h('div', { class: 'stw-spin' }), h('b', {}, L('Max baut deinen Fahrplan …', 'Max is building your plan …')), h('small', {}, L(`${st.fach} · ${fmt(st.iso, { day: 'numeric', month: 'long' })}`, `${st.fach} · ${fmt(st.iso, { day: 'numeric', month: 'long' })}`)));
    box.append(lade);
    (async () => {
      const t0 = Date.now();
      await FP.ladeThemen();
      let f = gespeichert || M.findFach(st.fach);
      f = f ? JSON.parse(JSON.stringify(f)) : { id: uid(), created: Date.now(), name: st.fach, kurz: '', ects: '', docs: [], farbe: FP.fachFarbe(st.fach) || AUTO[[...st.fach].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 0) % AUTO.length] };
      M.addTerminTo(f, { art: st.art, datum: st.iso });
      f.fp = Object.assign({ done: [] }, f.fp || {}, { min: st.min });
      if (!FP.bereicheFuer(f.name).length && !(f.fp.eigene || []).length) {
        try { f.fp.eigene = await FP.eigeneThemen(f.name); } catch (e) { f.fp.eigene = []; }
      }
      M.saveFach(f); gespeichert = f;
      f = M.getMe().faecher.find(y => y.id === f.id) || f;
      const P = FP.planFuer(f);
      tr('Start-Assistent', P ? 'plan' : 'ohne-plan');
      const warte = Math.max(0, 1100 - (Date.now() - t0));   // kurz „bauen“ lassen – fühlt sich nach Arbeit an, nicht nach Formular
      setTimeout(() => { if (!bg.isConnected) return; box.replaceChildren(P ? ergebnis(f, P) : ohnePlan(f)); dotsAn(4); if (P) setTimeout(() => XP.gib('plan', XP.PUNKTE.plan, { einmalig: true, el: box.querySelector('.stw-badge') }), 500); }, reduce() ? 0 : warte);
    })();
    return box;
  }
  function ergebnis(f, P) {
    const [c1, c2] = PAL[f.farbe] || PAL.blau;
    const lernTage = P.lernTage || 1;
    const fertigAm = P.tagePlan.length ? P.tagePlan[P.tagePlan.length - 1].datum : dkey();
    const zahl = (n, lab) => h('div', { class: 'stw-n' }, h('b', { 'data-n': String(n) }, reduce() ? String(n) : '0'), h('small', {}, lab));
    const tage = P.tagePlan.slice(0, 14);
    const strip = h('div', { class: 'stw-strip' }, tage.map((d, k) => h('span', { class: 'stw-day' + (k === 0 ? ' heute' : ''), style: { '--i': String(k) }, title: d.themen.map(t => t.n).join(', ') },
      h('i', {}, String(d.themen.length)), h('small', {}, k === 0 ? L('heute', 'today') : fmt(d.datum, { weekday: 'short' }).replace('.', '')))),
      P.tagePlan.length > 14 ? h('span', { class: 'stw-day mehr' }, h('i', {}, '+' + (P.tagePlan.length - 14)), h('small', {}, L('Tage', 'days'))) : null,
      h('span', { class: 'stw-day ziel', style: { '--i': String(Math.min(14, tage.length)) } }, h('i', { html: ico('trophy') }), h('small', {}, fmt(f.klausur, { day: 'numeric', month: 'short' }))));
    const erst = P.heuteOffen[0] || P.themen[0];
    const go = h('a', { class: 'stw-go', href: FP.themaHref(erst, f), onclick: () => { FP.fixiere(f); tr('Start-Assistent', 'erstes-thema'); } }, h('span', {}, L('Erstes Thema starten', 'Start first topic'), h('small', {}, erst.n)), h('span', { class: 'stw-goi', html: ico('right') }));
    const zumPlan = h('a', { class: 'stw-link', href: '#/app/faecher/' + f.id, onclick: () => zu() }, L('Erst den ganzen Fahrplan ansehen', 'See the whole plan first'));
    const el = h('div', { class: 'stw-done', style: { '--c1': c1, '--c2': c2 } },
      h('div', { class: 'stw-badge', html: ico('check') }),
      h('span', { class: 'stw-eye' }, L('Dein Fahrplan steht', 'Your plan is ready')),
      h('h2', {}, f.name),
      h('div', { class: 'stw-nums' }, zahl(P.themen.length, L('Themen', 'topics')), zahl(P.proTag, L('pro Tag', 'per day')), zahl(lernTage, L('Lerntage', 'study days'))),
      strip,
      h('p', { class: 'stw-fin' }, P.passt < P.offen.length
        ? L(`Knapp: ${P.passt} von ${P.offen.length} Themen passen rein. Hak ab, was schon sitzt – dann rückt der Rest nach.`, `Tight: ${P.passt} of ${P.offen.length} topics fit. Tick off what you know and the rest moves up.`)
        : L(`Alle Themen durch am ${fmt(fertigAm, { weekday: 'short', day: 'numeric', month: 'short' })}, danach Generalprobe.`, `All topics done by ${fmt(fertigAm, { weekday: 'short', day: 'numeric', month: 'short' })}, then the dress rehearsal.`)),
      go, zumPlan);
    // Zahlen hochzählen
    if (!reduce()) setTimeout(() => el.querySelectorAll('[data-n]').forEach(b => { const ziel = +b.dataset.n, t0 = performance.now(), d = 700; const step = t => { const p = Math.min(1, (t - t0) / d); b.textContent = String(Math.round(ziel * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }), 260);
    return el;
  }
  function ohnePlan(f) {
    return h('div', { class: 'stw-done' },
      h('span', { class: 'stw-eye' }, L('Fast fertig', 'Almost done')),
      h('h2', {}, L(`Für ${f.name} plane ich am besten mit deinem Skript`, `For ${f.name} I plan best with your slides`)),
      h('p', { class: 'stw-fin' }, L('Der Termin ist gespeichert. Lad Folien oder eine Altklausur hoch – dann baue ich den Plan genau aus deinem Stoff.', 'The date is saved. Upload slides or a past exam – then I build the plan from your material.')),
      h('label', { class: 'stw-go', for: 'fileApp', onclick: () => setTimeout(zu, 100) }, h('span', {}, L('Skript hochladen', 'Upload slides')), h('span', { class: 'stw-goi', html: ico('upload') })),
      h('a', { class: 'stw-link', href: '#/app/faecher/' + f.id, onclick: () => zu() }, L('Später', 'Later')));
  }
  // „Los geht’s“: erst wählen, womit – Klausur planen, Skript hochladen, Thema erklären lassen, Probeklausur
  function wechsel(neu, dir) {
    // schnelles Weiterklicken: noch laufende Übergänge sofort abschließen, sonst bleibt ein alter Schritt dahinter stehen
    [...steps.children].slice(0, -1).forEach(c => c.remove());
    const alt = steps.lastElementChild;
    if (alt) alt.classList.remove('rein-r', 'rein-l');
    if (alt && !reduce()) { alt.classList.add(dir > 0 ? 'raus-l' : 'raus-r'); neu.classList.add(dir > 0 ? 'rein-r' : 'rein-l'); steps.appendChild(neu); setTimeout(() => { alt.remove(); neu.classList.remove('rein-r', 'rein-l'); }, 380); }
    else steps.replaceChildren(neu);
  }
  function zeigeLos(dir = 1) {
    i = -2; back.hidden = true; dots.style.visibility = 'hidden';
    const t = (cls, ic, titel, sub, fn, attrs = {}) => h(attrs.for ? 'label' : 'button', Object.assign({ class: 'stw-los ' + cls, type: attrs.for ? null : 'button', onclick: fn }, attrs), h('span', { class: 'stw-li', html: ico(ic) }), h('span', { class: 'stw-lt' }, h('b', {}, titel), h('small', {}, sub)), h('span', { class: 'stw-lg', html: ico('right') }));
    wechsel(h('div', { class: 'stw-s' },
      kopf(L('Los geht’s', 'Let’s go'), L('Womit legen wir los?', 'How do you want to start?'), L('Am besten mit deinem eigenen Stoff – zieh ihn einfach rein.', 'Best with your own material – just drop it in.')),
      h('div', { class: 'stw-lose' },
        t('b', 'upload', L('Lernstoff hochladen', 'Upload material'), L('Skript, Folien, Altklausur – oder einfach hier reinziehen', 'Slides, notes, past exam – or just drop it here'), () => { tr('Los geht’s', 'upload'); setTimeout(zu, 150); }, { for: 'fileApp' }),
        t('a', 'klausur', L('Für eine Klausur lernen', 'Study for an exam'), L('Fach + Termin → dein Fahrplan', 'Subject + date → your plan'), () => { tr('Los geht’s', 'klausur'); zeige(0, 1); }),
        t('d', 'exam', L('Probeklausur schreiben', 'Take a mock exam'), L('Aus deinem Stoff, mit Zeit und Punkten', 'From your material, timed'), () => { tr('Los geht’s', 'probe'); try { sessionStorage.setItem('tutor.ubTab', 'sim'); } catch (e) {} zu(); location.hash = '#/app/ueben'; }))), dir);
  }
  const dotsAn = n => dots.querySelectorAll('i').forEach((d, k) => { d.classList.toggle('on', k < n); d.classList.toggle('cur', k === n - 1); });
  function zeige(n, dir) {
    dots.style.visibility = '';
    [...steps.children].slice(0, -1).forEach(c => c.remove());   // schnelles Weiterklicken: alten Schritt nicht stehen lassen
    const alt = steps.lastElementChild; if (alt) alt.classList.remove('rein-r', 'rein-l');
    const neu = [schritt1, schritt2, schritt3, schritt4][n]();
    i = n; back.hidden = (n === 0 && !los) || n === 3; dotsAn(n + 1);
    if (alt && !reduce()) {
      alt.classList.add(dir > 0 ? 'raus-l' : 'raus-r');
      neu.classList.add(dir > 0 ? 'rein-r' : 'rein-l');
      steps.appendChild(neu);
      setTimeout(() => { alt.remove(); neu.classList.remove('rein-r', 'rein-l'); }, 380);
    } else steps.replaceChildren(neu);
    setTimeout(() => { const f = neu.querySelector('.stw-chip, .stw-z, .stw-go'); if (f && matchMedia('(hover: hover)').matches) f.focus({ preventScroll: true }); }, 400);
  }
  if (los && !fach) zeigeLos(1); else zeige(fach ? 1 : 0, 1);
}
