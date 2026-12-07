// „Heute“ (Startseite mit Konto): oben Max mit Begrüßung und Spruch, daneben der große „Los geht’s“-/„Weiter geht’s“-Knopf;
// darunter die Serie-Karte (Flamme, Verlauf der letzten 7 Tage, Lernzeit/Karten/Trefferquote), dann Fahrplan, Tageschallenge und Lerntools.
import { h, ico } from './util.js';
import { onAccount } from './api.js';
import { face, XMAS } from './face.js';
// Lerntool-Karten auf Heute: kurze Erklärung, was das Werkzeug macht (wie auf der Lerntools-Seite)
const HL_INFO = () => ({
  board: L('Max erklärt jedes Thema Schritt für Schritt – mit Beispiel und Rechenweg.', 'Max explains any topic step by step – with example and workings.'),
  note: L('Alles Wichtige auf einer Seite, plus Mindmap.', 'Everything important on one page, plus a mind map.'),
  cards: L('Wiederholen mit System, bis es sitzt.', 'Systematic review until it sticks.'),
  quiz: L('Sechs Fragetypen, jede Antwort erklärt – wie in der Klausur.', 'Six question types, every answer explained – like the exam.'),
});
// Automat-Symbol für die Tageschallenge
const SLOT_SVG = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="13" y="4" width="32" height="11" rx="5.5" fill="#ff5d7a"/><rect x="17" y="7" width="24" height="5" rx="2.5" fill="#fff" opacity=".9"/><rect x="7" y="13" width="44" height="47" rx="10" fill="#fff"/><rect x="11" y="20" width="36" height="21" rx="5" fill="#1d3aa6"/><g class="c2-r"><rect x="14" y="23" width="9" height="15" rx="2.5" fill="#fff"/><rect x="24.5" y="23" width="9" height="15" rx="2.5" fill="#fff"/><rect x="35" y="23" width="9" height="15" rx="2.5" fill="#fff"/><circle cx="18.5" cy="30.5" r="2.6" fill="#ff5d7a"/><path d="M29 27.6l1 2.1 2.3.3-1.7 1.6.4 2.3-2-1.1-2 1.1.4-2.3-1.7-1.6 2.3-.3z" fill="#2f6fe8"/><circle cx="39.5" cy="30.5" r="2.6" fill="#22c55e"/></g><rect x="14" y="46" width="30" height="7" rx="3.5" fill="#dfe8ff"/><g class="c2-lever"><path d="M51 36h5V19" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="56" cy="15" r="5" fill="#ff5d7a"/></g></svg>';
// Weihnachts-Max auf Heute: neben dem großen Max oben links (unten rechts steht dort kein Max)
const xmasBtn = () => {
  if (!XMAS()) return null;
  const b = h('button', { class: 'h5-xmb', type: 'button', 'aria-label': L('Weihnachts-Max', 'Christmas Max'), title: L('Ho ho ho!', 'Ho ho ho!'), onclick: () => import('./xmas.js').then(m => m.playXmas('heute')) },
    h('img', { src: '/tutor/img/xmas-btn.webp?v=1', alt: '', width: 40, height: 40, decoding: 'async' }));
  const sync = () => { let off = false; try { off = localStorage.getItem('tutor.xmas.off') === '1'; } catch (e) {} b.hidden = off; };
  sync(); addEventListener('bm:xmas', sync);
  b.addEventListener('contextmenu', e => { e.preventDefault(); import('./xmas.js').then(m => m.setXmas(false)); });
  return b;
};
// Großes Drop-Feld auf Heute: alles reinziehen (PDF, Folien, Screenshots, Fotos, Videos, Audio, Word) oder klicken
const dropFeld = () => {
  const typen = [L('PDF', 'PDF'), L('PowerPoint', 'PowerPoint'), L('Screenshots', 'Screenshots'), L('Fotos', 'Photos'), L('Videos', 'Videos'), L('Audio', 'Audio'), L('Word', 'Word')];
  const z = h('label', { class: 'h5-drop', for: 'fileApp' },
    h('span', { class: 'h5-dropi', html: ico('upload') }),
    h('b', { class: 'h5-dropt' }, L('Alles hier reinziehen', 'Drop everything here')),
    h('small', { class: 'h5-drops' }, L('oder klicken und Dateien auswählen – auch mehrere auf einmal', 'or click to choose files – several at once is fine')),
    h('span', { class: 'h5-dropc' }, ...typen.map(t => h('i', {}, t))));
  let n = 0;
  const hat = e => [...(e.dataTransfer?.types || [])].includes('Files');
  z.addEventListener('dragenter', e => { if (!hat(e)) return; e.preventDefault(); n++; z.classList.add('over'); });
  z.addEventListener('dragover', e => { if (!hat(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; });
  z.addEventListener('dragleave', () => { if (--n <= 0) { n = 0; z.classList.remove('over'); } });
  z.addEventListener('drop', e => { e.preventDefault(); n = 0; z.classList.remove('over'); const fs = [...(e.dataTransfer?.files || [])]; if (fs.length) import('./app.js').then(m => m.startUpload(fs)); });
  return z;
};
// Großer Max oben auf Heute: lebendig (blinzelt, schaut dem Mauszeiger nach), trägt dasselbe Outfit wie überall
const heroFace = () => { const el = h('div', { class: 'h5-maxf' }); face(el, { follow: true, sleepy: true }); let t = 0; el.addEventListener('pointerenter', () => { if (Date.now() - t < 900) return; t = Date.now(); try { el.__face.pulse('happy', 1300); el.__face.blink && el.__face.blink(true); } catch (x) {} }); return el; };
import { L, LOCALE } from './i18n.js';
import * as M from './me.js';
import * as FP from './fahrplan.js';
import { getNick, nextSpruch } from './nick.js';
import { thoughtFor } from './thoughts.js';
import * as SP from './sprueche.js';
import { S, onChange } from './state.js';
import { reife } from './reife.js';
import { PAL } from './views/me.js';
import { QUIPS, VERDICT } from './quips.js';

const dkey = (d = new Date()) => d.toLocaleDateString('sv-SE');
const FLAMME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1.2 3.4 4.8 5.6 4.8 10.2A4.8 4.8 0 0 1 12 17a4.8 4.8 0 0 1-4.8-4.8c0-1.9.9-3.2 1.9-4.2.2 1.6 1 2.6 2 3 0-3.4-.6-6 .9-9Z" fill="currentColor"/><path d="M12 22a6.5 6.5 0 0 1-6.5-6.5c0-1.2.3-2.2.8-3.1A6.2 6.2 0 0 0 12 19.5a6.2 6.2 0 0 0 5.7-7.1c.5.9.8 1.9.8 3.1A6.5 6.5 0 0 1 12 22Z" fill="currentColor" opacity=".55"/></svg>';

function naechstes() {
  const t = dkey();
  const fs = (M.getMe().faecher || []).filter(f => f.klausur && f.klausur >= t).sort((a, b) => (a.klausur < b.klausur ? -1 : 1));
  const mitPlan = fs.map(f => ({ f, P: (f.docs || []).length ? null : FP.planFuer(f) })).find(x => x.P) || null;
  return { erste: fs[0] || null, mitPlan };
}
const tageBis = iso => Math.round((new Date(iso + 'T00:00') - new Date(dkey() + 'T00:00')) / 864e5);
function gruss() {
  const st = new Date().getHours(), nick = (() => { try { return getNick() || ''; } catch (e) { return ''; } })();
  const g = st < 5 ? L('Gute Nacht', 'Good night') : st < 11 ? L('Guten Morgen', 'Good morning') : st < 17 ? L('Hallo', 'Hi') : L('Guten Abend', 'Good evening');
  return g + (nick ? ', ' + nick : '') + '.';
}

const schoen = n => String(n || '').replace(/\.(pdf|pptx?|docx?|txt|key|odp)$/i, '').replace(/[{}\[\]]/g, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();
// Weitermachen: nächstes Fahrplan-Thema, sonst das zuletzt benutzte Skript – sonst „Los geht’s“ (Auswahl im Start-Fenster)
function weiter(nx) {
  const np = nx.mitPlan;
  if (np && np.P.heuteOffen.length) { const t = np.P.heuteOffen[0]; return { titel: L('Weiter geht’s', 'Keep going'), sub: t.n, go: () => { FP.fixiere(np.f); location.href = FP.themaHref(t, np.f); } }; }
  try {
    const own = (S && S.list || []).filter(d => !d.sample).sort((a, b) => (b.used || 0) - (a.used || 0));
    // Fortsetzen = genau an die Stelle, wo man war (angefangene Lektion, nächste Aufgabe aus dem Klausurplan, nächstes Kapitel) – nicht auf die Übersicht
    if (own[0] && own[0].used && Date.now() - own[0].used < 14 * 864e5) { const d = own[0]; return { titel: L('Fortsetzen', 'Continue'), sub: schoen(d.name), doc: d, go: async () => { let n = null; try { n = (await import('./views/plan.js')).naechsterSchritt(d); } catch (e) {} location.hash = n ? n.href : '#/app/' + d.id + '/hub'; } }; }
  } catch (e) {}
  return null;
}

// Konto: ruhig und klar wie bei Quizlet & Co. – oben „Weiter“ (eine Karte, ein Knopf), daneben die Tageschallenge kompakt,
// darunter deine Fächer (volle Farbe, Datei draufziehen) und die Lerntools. Keine Dauer-Animationen (flüssiges Scrollen).
export function heuteSeite() {
  const box = h('div', { class: 'h5' });
  let spruch = ''; try { spruch = thoughtFor(); } catch (e) {}   // oben die frechen Max-Sprüche
  const kopf = h('header', { class: 'h5-kopf' }), oben = h('div', { class: 'h5-oben' }), faecher = h('section', { class: 'h5-sec' });
  box.append(kopf, oben, lerntools()); // Fächer stehen nicht mehr auf Heute (dafür gibt es „Meine Klausuren“)
  // Ohne Ticket: glänzender Knopf oben rechts – öffnet den Vergleich Free ↔ Ticket
  const tkBtn = h('button', { class: 'h5-tk', type: 'button', onclick: () => { try { window.BM && window.BM.track('Heute: Vorteile Ticket'); } catch (x) {} import('./abo.js').then(m => m.openAbo({ ticket: 'semester' })); } },
    h('span', { class: 'h5-tki', html: ico('star') }), h('span', { class: 'h5-tkt' }, h('b', {}), h('small', {})), h('span', { class: 'h5-tka', html: ico('right') }));
  // Ohne Ticket: „Semesterticket jetzt sichern“ – mit Ticket: dieselbe glänzende Karte als „Deine Ticket-Vorteile“
  onAccount(a => { const pro = !!(a && a.pro); tkBtn.classList.toggle('pro', pro);
    tkBtn.querySelector('.h5-tkt b').textContent = pro ? L('Deine Ticket-Vorteile', 'Your ticket perks') : L('Semesterticket jetzt sichern', 'Get the semester ticket');
    tkBtn.querySelector('.h5-tkt small').textContent = pro ? L('Semesterticket aktiv · alles freigeschaltet', 'Semester ticket active · everything unlocked') : L('Alle Vorteile · nur 39 €', 'All perks · just €39'); });
  import('./api.js').then(A => A.onCreations(c => { if (c.pro) return; const sm = tkBtn.querySelector('.h5-tkt small'); if (sm) sm.textContent = c.left ? L(`Heute ${c.left} von ${c.max} Erstellungen frei · Ticket 39 €`, `${c.left} of ${c.max} creations left today · ticket €39`) : L('Heute aufgebraucht · mit Ticket sofort weiter', 'Used up today · continue now with the ticket'); }));
  const los = () => import('./startwiz.js').then(m => m.oeffnen({ los: true }));
  const draw = () => {
    const nx = naechstes(), e = nx.erste, np = nx.mitPlan, w = weiter(nx), se = serieZahl();
    kopf.replaceChildren(
      h('div', { class: 'h5-mw' }, h('button', { class: 'h5-max', type: 'button', 'aria-label': L('Max – neuer Spruch', 'Max – new line'), onclick: e => { try { spruch = thoughtFor(); } catch (x) {} const b = kopf.querySelector('.h5-sp'); if (b) b.textContent = spruch; try { e.currentTarget.querySelector('.face').__face.pulse('happy', 1400); } catch (x) {} } }, heroFace()),
        h('button', { class: 'h5-wd', type: 'button', 'aria-label': L('Max umziehen', 'Dress up Max'), title: L('Max umziehen', 'Dress up Max'), html: ico('hanger'), onclick: () => import('./wardrobe.js').then(m => m.openWardrobe('heute')) }), xmasBtn()),
      h('div', { class: 'h5-kt' }, h('h1', {}, gruss()), spruch ? h('p', { class: 'h5-sp' }, spruch) : null), tkBtn);
    // Laptop: der Ticket-Knopf sitzt direkt unter den Knöpfen oben rechts („Bereits erstellt“, „Fortschritt“) – gleich breit
    setTimeout(() => { const c = box.closest('.room')?.querySelector('.rm-corner') || document.querySelector('.rm-corner'); if (c && !matchMedia('(max-width: 760px)').matches && getComputedStyle(c).display !== 'none') { c.appendChild(tkBtn); c.classList.add('has-tk');
        let sc = box.parentElement; while (sc && sc !== document.body && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement;
        const tgt = sc && sc !== document.body ? sc : window; const pruef = () => c.classList.toggle('tk-weg', (tgt === window ? scrollY : tgt.scrollTop) > 40);
        tgt.addEventListener('scroll', pruef, { passive: true }); pruef(); } }, 0);
    // Hero: weitermachen – in der Farbe des Fachs
    const [c1, c2] = np ? (PAL[np.f.farbe] || PAL.blau) : e ? (PAL[e.farbe] || PAL.blau) : ['#4f8ff7', '#1a5fc4'];
    const eye = w ? (np ? np.f.name : L('Zuletzt gelernt', 'Last studied')) : L('Dein Start', 'Your start');
    const titel = w ? w.sub : L('Lad dein erstes Skript hoch', 'Upload your first slides');
    const info = np ? [L(`Thema ${np.P.heute.length - np.P.heuteOffen.length + 1} von ${np.P.heute.length} heute`, `Topic ${np.P.heute.length - np.P.heuteOffen.length + 1} of ${np.P.heute.length} today`), e ? L(`Klausur in ${tageBis(e.klausur)} ${tageBis(e.klausur) === 1 ? 'Tag' : 'Tagen'}`, `Exam in ${tageBis(e.klausur)} days`) : null].filter(Boolean).join(' · ')
      : w ? (e ? L(`${e.name} · Klausur in ${tageBis(e.klausur)} Tagen`, `${e.name} · exam in ${tageBis(e.klausur)} days`) : L('Mach da weiter, wo du aufgehört hast', 'Pick up where you left off'))
      : L('Max macht daraus Lernzettel, Karteikarten, Quiz und deinen Plan bis zur Klausur.', 'Max turns it into sheets, flashcards, quizzes and your plan to the exam.');
    const pct = np ? Math.round(100 * (np.P.heute.length - np.P.heuteOffen.length) / Math.max(1, np.P.heute.length)) : null;
    const hero = h('section', { class: 'h5-hero', style: { '--c1': c1, '--c2': c2 } },
      h('div', { class: 'h5-ht' },
        h('span', { class: 'h5-eye' }, eye),
        h('h2', {}, titel), h('p', {}, info),
        pct != null ? h('div', { class: 'h5-bar' }, h('i', { style: { width: Math.max(4, pct) + '%' } })) : null,
        w ? null : dropFeld(),
        h('div', { class: 'h5-btns' + (w ? '' : ' h5-btns-drop') },
          w ? h('button', { class: 'h5-go', type: 'button', onclick: w.go }, h('span', { class: 'h5-gp', html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" fill="currentColor"/></svg>' }), np ? L('Weiter lernen', 'Keep studying') : L('Fortsetzen', 'Continue'))
            : null,
          h('button', { class: 'h5-alt', type: 'button', onclick: los }, w ? L('Etwas anderes', 'Something else') : L('Klausur planen', 'Plan an exam')))),
      h('a', { class: 'h5-streak', href: '#/app/fortschritt', title: L('Dein Fortschritt', 'Your progress') },
        h('span', { class: 'h5-fl' + (se.n ? '' : ' aus'), html: FLAMME }), h('b', {}, String(se.n)), h('small', {}, se.n === 1 ? L('Tag Serie', 'day streak') : L('Tage Serie', 'day streak')),
        h('span', { class: 'h5-wk' }, se.woche.map(x => h('i', { class: (x.an ? 'an' : '') + (x.heute ? ' heute' : '') })))));
    if (w && w.doc) import('./views/plan.js').then(m => { const n = m.naechsterSchritt(w.doc); if (!n || !hero.isConnected) return; const e1 = hero.querySelector('.h5-eye'), t1 = hero.querySelector('h2'), p1 = hero.querySelector('.h5-ht > p'); if (e1) e1.textContent = w.sub; if (t1) t1.textContent = n.label; const kl = (M.fachOf && M.fachOf(w.doc.id) || {}).klausur || (w.doc.plan && w.doc.plan.exam) || '', tb = kl ? tageBis(kl) : -1; if (p1) p1.textContent = n.sub + (tb >= 0 ? ' · ' + L(`Klausur in ${tb} ${tb === 1 ? 'Tag' : 'Tagen'}`, `Exam in ${tb} ${tb === 1 ? 'day' : 'days'}`) : ''); }).catch(() => {});
    // Tageschallenge mit Gewinn: Automaten-Symbol, kleines Walzen-Fenster mit Teilen, die man gewinnen kann
    const reel = h('span', { class: 'c2-reel', 'aria-hidden': 'true' }, ...[0, 1, 2].map(() => h('i', {}, h('img', { alt: '', decoding: 'async' }))));
    const chall = h('button', { class: 'h5-ch h5-ch2', type: 'button', onclick: () => challengeOeffnen() },
      h('span', { class: 'c2-top' }, h('span', { class: 'c2-i', role: 'button', tabindex: '0', 'aria-label': L('Spielregeln', 'Rules'), onclick: e => { e.stopPropagation(); import('./los.js').then(m => m.openRules()); }, onkeydown: e => { if (e.key === 'Enter') { e.stopPropagation(); e.preventDefault(); import('./los.js').then(m => m.openRules()); } } }, 'i'), h('span', { class: 'c2-ico', html: SLOT_SVG }),
        h('span', { class: 'c2-tx' }, h('b', { class: 'c2-title' }, L('Tagesquiz', 'Daily quiz')), h('span', { class: 'c2-sub' }, challengeStatus() || L('5 Fragen · bis zu 1 Los', '5 questions · up to 1 ticket')))),
      h('small', {}, L('Mindestens 1 richtig = 1 Los. Je mehr richtig, desto seltener das Accessoire.', 'At least 1 right = 1 ticket. The more right, the rarer the item.')),
      reel,
      h('span', { class: 'c2-foot' }, h('span', { class: 'h5-chgo' }, challengeStatus() ? L('Ansehen', 'View') : L('Starten', 'Start'), h('span', { html: ico('right') })), h('span', { class: 'h5-chlos', hidden: true })));
    { const P = ['krone2', 'kopfhoerer2', 'g-herz', 'cowboy', 'g-pilot', 'zylinder', 'muetze2', 'doktorhut2', 'katze', 'g-stern', 'wikinger', 'partyhut', 'n-kette', 'g-ski'].map(f => '/tutor/img/wd/' + f + '.webp?v=1');
      let k = 0; const imgs = reel.querySelectorAll('img'); const set = () => imgs.forEach((im, n) => { im.src = P[(k + n) % P.length]; });
      set(); const t = setInterval(() => { if (!reel.isConnected) return clearInterval(t); if (document.hidden) return; reel.classList.remove('roll'); void reel.offsetWidth; reel.classList.add('roll'); setTimeout(() => { k = (k + 1) % P.length; set(); }, 220); }, 2200); }
    // Los-Hinweis auf der Karte: „1 Los offen – ziehen“ (öffnet den Automaten)
    import('./los.js').then(LO => { const p = chall.querySelector('.h5-chlos'); const paint = () => { const n = LO.losCount(); p.hidden = !n && !LO.losToday(); p.classList.toggle('offen', !!n);
      p.replaceChildren(h('span', { html: ico('spark') }), n ? (n === 1 ? L('1 Los offen – ziehen', '1 ticket – draw') : L(`${n} Lose offen – ziehen`, `${n} tickets – draw`)) : L('Nächstes Los morgen', 'Next ticket tomorrow'));
      p.onclick = n ? e => { e.stopPropagation(); LO.openAutomat(); } : null; };
      paint(); addEventListener('bm:los', () => chall.isConnected && paint()); }).catch(() => {});
    oben.replaceChildren(hero, chall);
    void faecher;
  };
  draw();
  if (!FP.themenGeladen()) FP.ladeThemen().then(draw);
  let sah = false; const off = M.onMe(() => { if (box.isConnected) { sah = true; draw(); } else if (sah) off(); });
  { let s2 = false; const o2 = onChange(() => { if (box.isConnected) { s2 = true; draw(); } else if (s2) o2(); }); }
  return box;
}
function serieZahl() {
  const days = M.activityDays(S.list || []), n = M.streak(days);
  const mon = new Date(); mon.setHours(0, 0, 0, 0); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
  const woche = [...Array(7)].map((_, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); const k = M.dayKey(d); return { an: !!days[k], heute: k === M.dayKey() }; });
  return { n, woche };
}
function challengeStatus() {
  try { const st = JSON.parse(localStorage.getItem('bm.fdt') || 'null'); if (st && st.d === dkey() && Array.isArray(st.a) && st.a.length >= 5) return L(`${st.a.filter(Boolean).length} von 5 richtig`, `${st.a.filter(Boolean).length} of 5 correct`); } catch (e) {}
  return '';
}
function challengeOeffnen() {
  import('./fdt.js').then(F => {
    const zu = () => { bg.classList.remove('on'); setTimeout(() => bg.remove(), 250); removeEventListener('keydown', esc); };
    const esc = e => { if (e.key === 'Escape') zu(); };
    const card = h('div', { class: 'h5-mod hs', role: 'dialog', 'aria-modal': 'true' }, h('button', { class: 'h5-x', type: 'button', 'aria-label': L('Schließen', 'Close'), html: ico('x'), onclick: zu }), F.frageDesTages());
    const bg = h('div', { class: 'h5-bg', onclick: e => { if (e.target === bg) zu(); } }, card);
    document.body.appendChild(bg); addEventListener('keydown', esc); requestAnimationFrame(() => bg.classList.add('on'));
  });
}
function zeichneFaecher5(el) {
  const fs = (M.getMe().faecher || []).slice().sort((a, b) => (a.klausur || '9') < (b.klausur || '9') ? -1 : 1);
  const byId = id => S.list.find(d => d.id === id);
  const karten = fs.slice(0, 8).map(f => {
    const [c1, c2] = PAL[f.farbe] || PAL.blau, ds = (f.docs || []).map(byId).filter(Boolean);
    const t = f.klausur && f.klausur >= dkey() ? tageBis(f.klausur) : null;
    let pct = null;
    if (ds.length) { const r = reife(ds, f.klausur ? new Date(f.klausur + 'T08:00').getTime() : 0); if (r.hasData) pct = r.score; }
    if (pct == null) { const P = FP.planFuer(f); if (P) pct = P.anteil; }
    const card = h('a', { class: 'h5-f', href: '#/app/faecher/' + f.id, style: { '--c1': c1, '--c2': c2 } },
      h('b', { class: 'h5-fn' }, f.name),
      h('div', { class: 'h5-fc' }, t == null ? h('small', {}, L('Kein Termin', 'No date')) : [h('strong', {}, String(t)), h('small', {}, t === 1 ? L('Tag', 'day') : L('Tage', 'days'))]),
      h('div', { class: 'h5-fb' }, h('i', { style: { width: (pct || 0) + '%' } })),
      h('small', { class: 'h5-fd' }, ds.length ? L(`${ds.length} ${ds.length === 1 ? 'Skript' : 'Skripte'}`, `${ds.length} files`) + (pct != null ? ` · ${pct} %` : '') : L('Skript draufziehen', 'Drop slides here')));
    import('./drop.js').then(DZ => DZ.fachAblage(card, f)).catch(() => {});
    return card;
  });
  el.replaceChildren(
    h('div', { class: 'h5-sh' }, h('h3', {}, L('Deine Fächer', 'Your subjects')), h('a', { href: '#/app/klausuren' }, L('Alle', 'All'), h('span', { html: ico('right') }))),
    h('div', { class: 'h5-fg' }, ...karten, h('button', { class: 'h5-f neu', type: 'button', onclick: () => import('./startwiz.js').then(m => m.oeffnen()) }, h('span', { html: ico('plus') }), h('b', {}, L('Fach hinzufügen', 'Add subject')))));
}

export function lerntools({ gast = false } = {}) {
  const T = [['board', 'tafel', L('Tafel', 'Board'), L('Max erklärt dein Thema', 'Max explains your topic'), '#5aa2f7', '#1a5fc4'], ['note', 'zettel', L('Lernzettel', 'Study sheet'), L('Alles auf einer Seite', 'All on one page'), '#f7c948', '#d18e06'],
    ['cards', 'karten', L('Karteikarten', 'Flashcards'), L('Bis es sitzt', 'Until it sticks'), '#3fc1c9', '#0e7f8e'], ['quiz', 'quiz', 'Quiz', L('Klausurfragen mit Erklärung', 'Exam questions explained'), '#9b7cf0', '#5b3fc4'],
    ['headphones', 'podcast', 'Podcast', L('Dein Stoff zum Anhören', 'Your material as audio'), '#f47ba0', '#c8336f'], ['path', 'lernpfad', L('Lernpfad', 'Study path'), L('Kapitel für Kapitel', 'Chapter by chapter'), '#7a8cf7', '#3f4fd6'],
    // zweite Reihe: alles, was es sonst noch gibt – nicht nur aus dem Skript
    ['pen', '#/app/mitschrift', L('Mitschrift', 'Lecture notes'), L('Tippen oder Tafel fotografieren', 'Type or snap the board'), '#5b6cf0', '#2f3fc4'], ['captions', '#/app/video', L('Video → Lernstoff', 'Video → material'), L('YouTube-Link rein, Transkript raus', 'YouTube link in, transcript out'), '#ff6b6b', '#c92a2a'],
    ['exam', 'simulator', L('Probeklausur', 'Mock exam'), L('Mit Zeit und Notenschlüssel', 'Timed, with grading'), '#f2709c', '#b8325f'], ['calendar', 'plan', L('Klausurplan', 'Exam plan'), L('Tag für Tag bis zur Klausur', 'Day by day to the exam'), '#f39b52', '#d9601c'],
    ['whistle', 'trainer', L('BWL-Trainer', 'Business trainer'), L('Rechnen und buchen, unbegrenzt', 'Calculate and book, unlimited'), '#36b9a0', '#0d7c68'], ['sheet', '#/app/excel', L('Excel-Vorlagen', 'Excel templates'), L('60 geprüfte Dateien', '60 checked files'), '#4cc38a', '#1D6F42']];
  const auf = sk => {
    // Ohne Konto: Werkzeug aus eigenem Stoff bauen lassen (Upload → bauen → dann anmelden). Bereiche (Mitschrift, Video, Excel, Trainer) zeigen ihre Vorschau mit Anmeldung.
    const GK = { tafel: 'tutor', zettel: 'zettel', karten: 'karten', quiz: 'quiz', podcast: 'podcast', lernpfad: 'pfad', plan: 'plan', simulator: 'quiz' };
    if (gast && GK[sk]) return import('./app.js').then(m => m.tryFeature(GK[sk]));
    if (sk.startsWith('#')) { location.hash = sk; return; }
    if (sk === 'trainer') { try { sessionStorage.setItem('tutor.ubTab', 'tr'); } catch (e) {} location.hash = '#/app/ueben'; return; }
    import('./views/tools.js').then(m => m.openStudio(sk));
  };
  const sec = h('section', { class: 'h5-sec hl' },
    h('div', { class: 'h5-sh' }, h('h3', {}, gast ? L('Das baut Max aus deinem Stoff', 'What Max builds from your material') : L('Lerntools', 'Study tools')), gast ? null : h('a', { href: '#/app/ueben' }, L(`Alle ${T.length} Lerntools`, `All ${T.length} study tools`), h('span', { html: ico('right') }))),
    // Nur die 4 wichtigsten als große Karten – alle anderen über „Alle“
    h('div', { class: 'hl-g hl-g4 hl-w' }, T.slice(0, 4).map(([ic, sk, t, sub, a, b], i) => h('button', { class: 'hl-t', type: 'button', 'data-lt': ic, style: { '--a1': a, '--a2': b, '--i': String(i) }, onclick: () => auf(sk) },
      h('span', { class: 'hl-i', html: ico(ic) }), h('b', {}, t), h('small', {}, HL_INFO()[ic] || sub), h('span', { class: 'hl-st', hidden: true }), h('span', { class: 'hl-go', html: ico('right') })))));
  const malStand = () => import('./stand.js').then(ST => { const st = ST.lernStand(); sec.querySelectorAll('.hl-t[data-lt]').forEach(c => { const x = st[c.dataset.lt], el = c.querySelector('.hl-st'); if (!el) return; el.hidden = !x; if (x) { el.textContent = x[0]; el.className = 'hl-st' + (x[1] ? ' ' + x[1] : ''); } }); }).catch(() => {});
  if (!gast) { malStand(); let sah = false; const off = onChange(() => { if (sec.isConnected) { sah = true; malStand(); } else if (sah) off(); }); }
  return sec;
}


// Ohne Konto schon gebaut? Dann steht es hier – sichtbar, aber gesperrt (verschwommen + Schloss). Antippen → Freischalten.
function gebaut() {
  const ds = (S.list || []).filter(d => !d.sample && !d.demo && ((d.decks || []).length || (d.quizzes || []).length));
  if (!ds.length) return null;
  const its = ds.slice(0, 4).flatMap(d => [(d.decks || []).length ? ['cards', L('Deine Karteikarten', 'Your flashcards'), d, 'karten', '#3fc1c9', '#0e7f8e'] : null, (d.quizzes || []).length ? ['quiz', L('Dein Quiz', 'Your quiz'), d, 'quiz', '#9b7cf0', '#5b3fc4'] : null].filter(Boolean)).slice(0, 4);
  return h('section', { class: 'h5-sec hg' },
    h('div', { class: 'h5-sh' }, h('h3', {}, L('Aus deinem Skript – fertig und wartet auf dich', 'From your slides – ready and waiting'))),
    h('div', { class: 'hg-g' }, its.map(([ic, t, d, tab, a1, a2], i) => h('a', { class: 'hg-t', href: `#/app/${d.id}/${tab}`, style: { '--a1': a1, '--a2': a2, '--i': String(i) } },
      h('span', { class: 'hg-blur', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
      h('span', { class: 'hg-i', html: ico(ic) }), h('b', {}, t), h('small', {}, schoen(d.name)),
      h('span', { class: 'hg-lock' }, h('span', { html: ico('lock') }), L('Kostenlos freischalten', 'Unlock for free'))))));
}

// Auf „Heute“ und der Willkommensseite steht Max immer unten rechts (Rechner/Lexikon darüber) und meldet sich im Schnitt alle 30 s
// mit einer Spaßfrage oder einem Spruch. (Dort ist der Chat-Max im Raum versteckt, darum ein eigener Auftritt im selben Look.)
function maxUntenRechts(box) {
  { const QS = QUIPS(), V = VERDICT(); let n = 0, qi = Math.floor(Math.random() * QS.length), zu = 0, weg = 0, t = 0;
    const pick = a => a[Math.floor(Math.random() * a.length)];
    const fz = h('div', { class: 'face' });
    const kopfR = h('button', { class: 'h5-qm', type: 'button', 'aria-label': 'Max', onclick: () => { const oben = document.querySelector('#view .h5 .h5-max'); if (oben) { oben.click(); return; } if (bub.hidden) { clearTimeout(t); zeig(); } else ende(true); } }, fz);
    const bub = h('div', { class: 'asst-quip h5-qb', role: 'status', hidden: true });
    let fertig = false;
    const ende = (selbst) => { clearTimeout(weg); if (fertig) return; fertig = true; bub.classList.add('out'); setTimeout(() => { bub.hidden = true; bub.classList.remove('out'); }, 300); if (selbst) zu++; };   // Max bleibt unten rechts stehen, nur die Blase geht
    const plan = () => { clearTimeout(t); t = setTimeout(zeig, zu >= 3 ? 120000 : 17000 + Math.random() * 6000); };
    const x = () => h('button', { class: 'q-x', type: 'button', 'aria-label': L('Schließen', 'Close'), html: ico('x'), onclick: e => { e.stopPropagation(); ende(true); } });
    function zeig() {
      if (!box.isConnected || !kopfR.isConnected) return;
      // Auf „Heute“ (mit Konto) spricht Max nur oben in der großen Sprechblase – unten rechts keine Kommentare
      if (document.querySelector('#view .h5')) return;
      if (document.hidden || document.querySelector('.h5-bg, .modal-bg, .m-rl') || !document.querySelector('.h5, .hs-gast')) return plan();
      fertig = false;
      if (n++ % 2 === 1) { let sp = ''; try { sp = nextSpruch(); } catch (e) {} bub.replaceChildren(h('p', { class: 'q-sp' }, sp), x()); bub.hidden = false; weg = setTimeout(() => ende(), 7500); return plan(); }
      const [q, opts, ans, pct] = QS[qi++ % QS.length];
      bub.replaceChildren(h('p', {}, q), h('div', { class: 'q-r' }, opts.map((o, i) => h('button', { class: 'chip', type: 'button', onclick: e => {
        e.stopPropagation(); zu = 0; try { window.BM && window.BM.track('Spaßfrage beantwortet', o); } catch (y) {}
        const v = pct && pct[i] ? Math.max(3, Math.min(97, pct[i] + Math.round(Math.random() * 4 - 2))) : 0;
        bub.replaceChildren(h('p', { class: 'q-a' }, ans[i]), v ? h('div', { class: 'q-st' }, h('div', { class: 'q-bar' }, h('i', { style: `--w:${v}%` })), h('small', {}, L(`${v} % haben das auch gewählt. `, `${v} % picked that too. `) + pick(V[v >= 60 ? 'npc' : v <= 30 ? 'rare' : 'mid']))) : null, x());
        clearTimeout(weg); weg = setTimeout(() => ende(), 6500);
      } }, o))), x());
      bub.hidden = false; clearTimeout(weg); weg = setTimeout(() => ende(), 14000); plan();
    }
    // Max steht auf „Heute“ immer unten rechts (Rechner/Lexikon darüber); erster Auftritt der Blase nach ~12 s, danach im Schnitt alle 30 s
    const da = () => { if (box.isConnected && !kopfR.isConnected) { document.querySelectorAll('.h5-qm, .h5-qb').forEach(e => e.remove());   // nur EIN Max (Heute kann neu gezeichnet werden)
 document.body.append(kopfR, bub); import('./face.js').then(F => { if (!fz.firstChild) F.face(fz, {}); }).catch(() => {}); } };
    const weg2 = () => { if (!box.isConnected) { kopfR.remove(); bub.remove(); clearTimeout(t); removeEventListener('hashchange', pruef); } };
    const pruef = () => setTimeout(weg2, 50);
    addEventListener('hashchange', pruef);
    setTimeout(da, 600);
    // Sicherheitsnetz: verschwindet Max unten rechts, obwohl „Heute“ noch offen ist, kommt er nach spätestens 2 s zurück
    const iv = setInterval(() => { if (!box.isConnected) { clearInterval(iv); return; } da(); }, 2000);
    t = setTimeout(zeig, 8000); }
}

// Ohne Konto: Willkommensseite im selben Look – kurz erklärt, ein großer Knopf, kein Chatfeld
export function gastSeite({ tour }) {
  const box = h('div', { class: 'hs hs-gast' });
  const konto = (why) => import('./account.js').then(m => m.openAuth({ registerTitle: L('Kostenlos starten', 'Start for free'), registerSub: L('Mit Google in zwei Klicks. Danach lädst du dein Skript hoch und Max baut dir alles für die Klausur.', 'Two clicks with Google. Then upload your slides and Max builds everything for your exam.'), why: why || 'Willkommen' }));
  // Ohne Konto erst hochladen und bauen lassen – angemeldet wird, wenn etwas fertig ist (ui.js gastSperre)
  const hoch = () => {
    // Schon einmal ohne Konto gebaut: erst anmelden (das Erste liegt dann im Konto)
    let schon = false; try { schon = !!localStorage.getItem('bm.gastGebaut'); } catch (e) {}
    if (schon) return import('./account.js').then(m => m.openAuth({ registerTitle: L('Dein erstes Ergebnis wartet schon', 'Your first result is waiting'), registerSub: L('Kostenlos anmelden – dann ist es frei und du baust so viel du willst.', 'Sign up for free – it unlocks and you can build as much as you like.'), why: 'Gast-Limit' }));
    try { window.BM && window.BM.track('Gast-Upload', 'Willkommen'); } catch (e) {}
    const f = h('input', { type: 'file', class: 'sr', multiple: true, accept: '.pdf,.pptx,.docx,.txt,.md,.png,.jpg,.jpeg,.webp,.heic,.heif,.gif,application/pdf,image/*,video/*,audio/*,.mp4,.mov,.m4v,.m4a,.mp3,.wav,.aac,.webm,.ogg,.opus,.flac' });
    f.addEventListener('change', () => { const fs = [...f.files]; f.remove(); if (fs.length) import('./app.js').then(m => m.startUpload(fs)); });
    document.body.append(f); f.click();
  };
  // Tutorial statt Überblick: Beispiel-Skript → Werkzeug → fertiges Ergebnis → dann das eigene Skript (Konto erst, wenn's fertig ist)
  const tut = h('div', { class: 'hs-tut' });
  box.append(tut);
  import('./start.js').then(T => T.mountTutorial(tut, { onUpload: () => { location.hash = '#/app/eigenes'; }, onLogin: () => import('./account.js').then(m => m.openLogin({ why: 'Gastseite' })) })).catch(e => console.warn(e));
  return box;
}
