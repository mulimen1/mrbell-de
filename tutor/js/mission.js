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
// Tagesduell-Karte oben rechts
import { tagesKarte } from './fdt.js'; void tagesKarte;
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
  // Unter Hero + Tagesduell: BWL-Duell gegen Kommilitonen (große Karte)
  const duell = h('div', { class: 'h5-du' });
  // Ganz oben: große Tageskarte „Was steht heute an, …?“ mit Max (heuteplan.js) – einmal gebaut, Lernthema/Klausur kommen per Referenz
  const planInfo = { lernen: null, klausur: null };
  const planSlot = h('div', { class: 'h5-plan' }), calSlot = h('div', { class: 'h5-cal' });
  import('./heuteplan.js').then(m => { const nick = (() => { try { return getNick() || ''; } catch (e) { return ''; } })(); const k = m.heutePlan({ name: nick, info: planInfo }); planSlot.replaceChildren(k.hello); calSlot.replaceChildren(k); }).catch(e => console.warn(e));
  import('./duellteaser.js').then(m => duell.replaceChildren(m.schachKompakt())).catch(() => {});   // Ben 12.12.: Schach kompakt rechts unten
  const arena = h('div', { class: 'h5-arena' });
  import('./fdt.js').then(m => arena.replaceChildren(m.tagesKompakt())).catch(() => {});
  // Ben 12.12.: oben Max + Frage, darunter links der kleine Tageskalender (Klick = groß), rechts das Tagesduell, darunter Schach – alles beim Landen sichtbar
  // Ben 12.12.: unter beiden Spielen mehr Infos – kurze Regeln, Belohnungen, Kommilitonen, Bilder (nur im Bereich „Challenges“ sichtbar)
  const info = (kl, ...kids) => h('div', { class: 'h5-info ' + kl }, ...kids);
  const regel = (ic, t, s2) => h('li', {}, h('span', { html: ico(ic) }), h('span', {}, h('b', {}, t), h('small', {}, s2)));
  const lohn = (b, t) => h('span', { class: 'h5-lohn' }, h('b', {}, b), h('small', {}, t));
  const duInfo = info('i-du',
    h('div', { class: 'h5-ih' }, L('So geht’s', 'How it works')),
    h('ul', { class: 'h5-reg' },
      regel('trophy', L('Jeden Tag ein neuer Gegner', 'A new opponent every day'), L('Max’ Crew – für alle gleich, Stärke wechselt täglich', 'Max’s crew – the same for everyone, strength changes daily')),
      regel('quiz', L('3 Runden à 3 BWL-Fragen', '3 rounds of 3 questions'), L('15–35 Sekunden pro Frage, Fragen aus deinem Lernplan', '15–35 seconds per question, from your study plan')),
      regel('check', L('Mehr richtig = Sieg', 'More correct = win'), L('Fair Play: Seite verlassen gibt eine Verwarnung', 'Fair play: leaving the page gives a warning'))),
    h('div', { class: 'h5-ih' }, L('Belohnung', 'Rewards')),
    h('div', { class: 'h5-lohns' }, lohn(L('1 Dreh', '1 spin'), L('am Automaten bei Sieg', 'on the machine if you win')), lohn('+30 XP', L('fürs Spielen', 'for playing')), lohn('+50 XP', L('bei Sieg', 'if you win'))),
    h('div', { class: 'h5-ih' }, L('Die nächsten Gegner', 'Next opponents')),
    h('div', { class: 'h5-crew' }),
    h('a', { class: 'h5-kom', href: '#/app/duell/freund' }, h('span', { html: ico('people') }), h('span', {}, h('b', {}, L('Kommilitonen herausfordern', 'Challenge classmates')), h('small', {}, L('Erst selbst spielen, dann Link schicken – wer schafft mehr?', 'Play first, then send the link – who scores more?'))), h('span', { class: 'h5-komg', html: ico('right') })));
  import('./fdt.js').then(F => { const c = duInfo.querySelector('.h5-crew'); const t = new Date(); c.replaceChildren(...[1, 2, 3, 4].map(k => { const d = new Date(t); d.setDate(t.getDate() + k); const g = F.tagesGegner(d.toLocaleDateString('sv-SE'));
    return h('span', { class: 'h5-cm' }, h('img', { src: `/tutor/img/crew/${g.id}.webp`, alt: '' }), h('b', {}, g.n), h('small', {}, d.toLocaleDateString(LOCALE, { weekday: 'short' }).replace('.', '') + ' · ' + '★'.repeat(g.st))); })); }).catch(() => {});
  const schInfo = info('i-sch',
    h('div', { class: 'h5-ih' }, L('So geht’s', 'How it works')),
    h('ul', { class: 'h5-reg' },
      regel('flag', L('Echtes Schach', 'Real chess'), L('Ganz normale Regeln – nur Schlagen ist besonders', 'Normal rules – only capturing is special')),
      regel('quiz', L('Schlagen kostet eine BWL-Frage', 'Capturing costs a question'), L('Richtig = Figur fällt, falsch = Zug verfällt', 'Correct = piece falls, wrong = move is lost')),
      regel('people', L('Gegen Prof. Bilanz oder Kommilitonen', 'vs Prof. Bilanz or classmates'), L('Zug um Zug oder Blitz 3+2 / 5+3', 'Turn by turn or blitz 3+2 / 5+3'))),
    h('div', { class: 'h5-ih' }, L('Belohnung', 'Rewards')),
    h('div', { class: 'h5-lohns' }, lohn(L('1 Dreh', '1 spin'), L('am Automaten bei Sieg', 'on the machine if you win')), lohn('+30 XP', L('fürs Spielen', 'for playing')), lohn('+150 XP', L('bei Sieg', 'if you win'))),
    h('div', { class: 'h5-ih' }, L('Prof. Bilanz besiegen – Abzeichen sammeln', 'Beat Prof. Bilanz – collect badges')),
    h('div', { class: 'h5-abz' }, ...[['b', L('Assistent', 'Assistant'), 'Bronze'], ['s', L('Professor', 'Professor'), L('Silber', 'Silver')], ['g', L('Dekan', 'Dean'), 'Gold']].map(([k, t, m]) => h('span', { class: 'h5-ab ' + k }, h('i', { html: ico('trophy') }), h('b', {}, t), h('small', {}, m)))),
    h('a', { class: 'h5-kom', href: '#/app/schach/freund' }, h('span', { html: ico('people') }), h('span', {}, h('b', {}, L('Kommilitonen herausfordern', 'Challenge classmates')), h('small', {}, L('Link per WhatsApp oder AirDrop – ohne Konto spielbar', 'Link via WhatsApp or AirDrop – playable without an account'))), h('span', { class: 'h5-komg', html: ico('right') })));
  oben.replaceChildren(calSlot, h('div', { class: 'h5-rechts' }, h('div', { class: 'h5-gm gm-du' }, arena, duInfo), h('div', { class: 'h5-gm gm-sch' }, duell, schInfo)));   // rechts: oben Tagesduell, unten Schach – darunter kommt nichts mehr
  oben.addEventListener('hp:groesse', e => oben.classList.toggle('cal-gross', !!e.detail));
  try { oben.classList.toggle('cal-gross', sessionStorage.getItem('bm.hpGross') === '1'); } catch (e) {}
  // Ben 12.12.: Heute in zwei Bereiche – Umschalter mittig über der Level-Leiste (wie überall): To-dos | Challenges.
  // Level-Leiste bleibt in beiden. Neue Bereiche haben bis zum ersten Besuch einen pulsierenden Punkt.
  let ber = 'todo'; try { if (sessionStorage.getItem('bm.heuteBer') === 'ch') ber = 'ch'; } catch (e) {}
  const besucht = k => { try { return !!localStorage.getItem('bm.heuteBes.' + k); } catch (e) { return true; } };
  const swNav = h('nav', { class: 'ms-sw', 'data-area': 'blau', 'aria-label': L('Bereiche auf Heute', 'Sections on Today') });
  const malSw = () => swNav.replaceChildren(...[['todo', 'calendar', L('To-dos', 'To-dos')], ['ch', 'trophy', L('Challenges', 'Challenges')]].map(([k, ic, t]) =>
    h('a', { href: '#/app/tutor', class: 'ms-sw-i' + (ber === k ? ' on' : ''), 'aria-current': ber === k ? 'page' : 'false', onclick: e => { e.preventDefault(); setBer(k); } },
      h('span', { html: ico(ic) }), h('span', {}, t), ber !== k && !besucht(k) ? h('i', { class: 'h5-dot', 'aria-label': L('Neu', 'New') }) : null)));
  // Hinweis über der To-do-Liste: was bei den Challenges offen ist
  const chHint = h('div', { class: 'h5-chh' });
  // Ben 12.12.: Hinweis mit Bildern – Tagesgegner + BWL-Frage, Prof. Bilanz + Mini-Schachbrett
  const malHint = () => Promise.all([import('./fdt.js'), import('./schachfig.js')]).then(([F, SF]) => {
    let g = null; try { g = F.tagesGegner(); } catch (e) {}
    let st = ''; try { st = F.tagesStatus(); } catch (e) {}
    const du = !st ? L('Fordert dich heute heraus', 'Challenges you today') : /^Läuft|^In progress/.test(st) ? L('Duell läuft – weiterspielen', 'Duel in progress – continue') : st;
    let lauf = false; try { const l = JSON.parse(localStorage.getItem('bm.schach') || 'null'); lauf = !!(l && l.zuege && !l.ende); } catch (e) {}
    const offen = !st;
    // Ben 12.12.: kompakt oben rechts – Herausforderer + Prof. Bilanz, ein Satz, ein Knopf
    chHint.replaceChildren(
      h('span', { class: 'h5-chav' }, g ? h('img', { src: `/tutor/img/crew/${g.id}.webp`, alt: '' }) : null, h('img', { src: '/tutor/img/crew/bilanz.webp', alt: '' })),
      h('span', { class: 'h5-chtx' }, h('b', {}, offen ? L('Tägliche Challenge offen', 'Daily challenge open') : du), h('small', {}, lauf ? L('und deine Schachpartie läuft', 'and your chess game is on') : L('und BWL-Schach wartet auf dich', 'and business chess is waiting'))),
      h('button', { class: 'h5-chgo', type: 'button', onclick: () => { setBer('ch'); box.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, L('Los geht’s', 'Let’s go'), h('span', { html: ico('right') })));
  }).catch(() => {});
  const setBer = k => { ber = k; try { sessionStorage.setItem('bm.heuteBer', k); localStorage.setItem('bm.heuteBes.' + k, '1'); } catch (e) {} box.dataset.ber = k; malSw(); if (k === 'todo') malHint(); };
  setBer(ber);
  const inner = h('div', { class: 'h5-in' }, oben);   // Challenge-Hinweis sitzt in der Level-Karte (planSlot)   // Ben 12.12.: Level-Leiste als eigene Karte darüber (in beiden Bereichen)
  box.append(kopf, h('div', { class: 'h5-swrow ms-swrow' }, swNav, chHint), planSlot, inner);   // Ben 12.12.: „Weiter lernen“-Karte raus – das Lernthema steht in der Tageskarte (mit „Los“), die Serie dort als Chip // Fächer und Lerntools stehen nicht mehr auf Heute (Ben 12.12.: Lerntools liegen in „Lernen“)
  // Ohne Ticket: glänzender Knopf oben rechts – öffnet den Vergleich Free ↔ Ticket
  let istGast = true;
  const tkBtn = h('button', { class: 'h5-tk', type: 'button', onclick: () => { if (istGast) { try { window.BM && window.BM.track('Heute: Konto erstellen'); } catch (x) {} return import('./account.js').then(m => m.openAuth({ registerTitle: L('Kostenloses Konto erstellen', 'Create a free account'), registerSub: L('Mit Google in zwei Klicks. Level, Drehs, To-dos und Fortschritt bleiben gespeichert – auf jedem Gerät.', 'Two clicks with Google. Level, spins, to-dos and progress stay saved – on every device.'), why: 'Heute-Ecke' })); } try { window.BM && window.BM.track('Heute: Vorteile Ticket'); } catch (x) {} import('./abo.js').then(m => m.openAbo({ ticket: 'semester' })); } },
    h('span', { class: 'h5-tki', html: ico('star') }), h('span', { class: 'h5-tkt' }, h('b', {}), h('small', {})), h('span', { class: 'h5-tka', html: ico('right') }));
  // Ohne Ticket: „Semesterticket jetzt sichern“ – mit Ticket: dieselbe glänzende Karte als „Deine Ticket-Vorteile“
  onAccount(a => { const pro = !!(a && a.pro); istGast = !a; tkBtn.classList.toggle('pro', pro); tkBtn.classList.toggle('gast', istGast); tkBtn.hidden = pro; box.classList.toggle('mit-tk', !pro);   // mit Ticket nicht nochmal bewerben – oben rechts sonst zu voll
    tkBtn.querySelector('.h5-tki').innerHTML = ico(istGast ? 'user' : 'star');
    // Gäste (Ben 12.12.): kein Ticket-Angebot, sondern „Kostenloses Konto erstellen“
    tkBtn.querySelector('.h5-tkt b').textContent = istGast ? L('Kostenloses Konto erstellen', 'Create a free account') : pro ? L('Deine Ticket-Vorteile', 'Your ticket perks') : L('Semesterticket jetzt sichern', 'Get the semester ticket');
    tkBtn.querySelector('.h5-tkt small').textContent = istGast ? L('Level, Drehs & To-dos sichern', 'Keep level, spins & to-dos') : pro ? L('Semesterticket aktiv · alles freigeschaltet', 'Semester ticket active · everything unlocked') : L('Alle Vorteile · nur 39 €', 'All perks · just €39'); });
  import('./api.js').then(A => A.onCreations(c => { if (c.pro || istGast) return; const sm = tkBtn.querySelector('.h5-tkt small'); if (sm) sm.textContent = c.left ? L(`Heute ${c.left} von ${c.max} Erstellungen frei · Ticket 39 €`, `${c.left} of ${c.max} creations left today · ticket €39`) : L('Heute aufgebraucht · mit Ticket sofort weiter', 'Used up today · continue now with the ticket'); }));
  const los = () => import('./startwiz.js').then(m => m.oeffnen({ los: true }));
  const draw = () => {
    const nx = naechstes(), e = nx.erste, np = nx.mitPlan, w = weiter(nx), se = serieZahl();
    kopf.replaceChildren(tkBtn);   // Ben 12.12.: Begrüßung + Max sitzen jetzt in der großen Tageskarte (heuteplan.js)
    planInfo.lernen = w ? { t: np ? L(`Lernen: ${w.sub}`, `Study: ${w.sub}`) : w.sub, sub: np ? np.f.name + L(' · Thema aus deinem Lernplan', ' · topic from your study plan') : L('Da weitermachen, wo du aufgehört hast', 'Pick up where you left off'), go: w.go, ok: false, thema: np ? np.f.name : '' }
      : np && np.P.heute.length && !np.P.heuteOffen.length ? { t: L(`Lernplan ${np.f.name}: heute geschafft`, `Study plan ${np.f.name}: done today`), ok: true, thema: np.f.name } : null;
    planInfo.serie = se.n;
    planInfo.klausur = e && e.klausur ? { name: e.name, tage: tageBis(e.klausur), iso: e.klausur } : null;
    try { planSlot.firstChild && planSlot.firstChild.neu && planSlot.firstChild.neu(); } catch (x) {}
    // Laptop: der Ticket-Knopf sitzt direkt unter den Knöpfen oben rechts („Bereits erstellt“, „Fortschritt“) – gleich breit
    setTimeout(() => { const c = box.closest('.room')?.querySelector('.rm-corner') || document.querySelector('.rm-corner'); if (c && !matchMedia('(max-width: 760px)').matches && getComputedStyle(c).display !== 'none') { c.querySelectorAll('.h5-tk').forEach(x => { if (x !== tkBtn) x.remove(); }); c.appendChild(tkBtn); c.closest('.room') && c.closest('.room').classList.add('mit-plan'); c.classList.add('has-tk');
        // Ben 12.12.: „Bereits erstellt“ und „Fortschritt“ raus aus Heute; das Menü sitzt außen an der Level-Leiste
        c.querySelectorAll('.rm-pickers').forEach(x => { x.style.display = 'none'; });
        { const mb = c.querySelector('.cfg-btn'); let n = 0; const rein = () => { const lv = box.querySelector('.lvl'); if (!lv) { if (n++ < 40) setTimeout(rein, 150); return; } if (mb && box.isConnected) { lv._extra = mb; dispatchEvent(new Event('bm:los')); } }; if (mb) rein(); }
        let sc = box.parentElement; while (sc && sc !== document.body && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement;
        const tgt = sc && sc !== document.body ? sc : window; const pruef = () => { const v = (tgt === window ? scrollY : tgt.scrollTop) > 40; if (c.classList.contains('tk-weg') !== v) c.classList.toggle('tk-weg', v); };   // nur bei Änderung schreiben (läuft bei jedem Scroll-Ereignis)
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
        h('div', { class: 'h5-hk' }, h('span', { class: 'h5-hico', html: ico(w ? 'brain' : 'upload') }), h('div', {}, h('span', { class: 'h5-eye' }, eye), h('h2', {}, titel))),
        h('p', {}, info),
        pct != null ? h('div', { class: 'h5-bar' }, h('i', { style: { width: Math.max(4, pct) + '%' } })) : null,
        w ? h('div', { class: 'h5-kz' },
          e ? h('span', {}, h('b', {}, String(tageBis(e.klausur))), L('Tage bis zur Klausur', 'days to the exam')) : null,
          np ? h('span', {}, h('b', {}, `${np.P.heute.length - np.P.heuteOffen.length}/${np.P.heute.length}`), L('Themen heute erledigt', 'topics done today')) : null,
          pct != null ? h('span', {}, h('b', {}, pct + ' %'), L('vom Tagesziel', 'of today’s goal')) : null) : null,
        w ? null : dropFeld(),
        h('div', { class: 'h5-btns' + (w ? '' : ' h5-btns-drop') },
          w ? h('button', { class: 'h5-go', type: 'button', onclick: w.go }, h('span', { class: 'h5-gp', html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" fill="currentColor"/></svg>' }), np ? L('Weiter lernen', 'Keep studying') : L('Fortsetzen', 'Continue'))
            : null,
          h('button', { class: 'h5-alt', type: 'button', onclick: los }, w ? L('Etwas anderes', 'Something else') : L('Klausur planen', 'Plan an exam')))),
      h('a', { class: 'h5-streak', href: '#/app/fortschritt', title: L('Dein Fortschritt', 'Your progress') },
        h('span', { class: 'h5-fl' + (se.n ? '' : ' aus'), html: FLAMME }), h('b', {}, String(se.n)), h('small', {}, se.n === 1 ? L('Tag Serie', 'day streak') : L('Tage Serie', 'day streak')),
        h('span', { class: 'h5-wk' }, se.woche.map(x => h('i', { class: (x.an ? 'an' : '') + (x.heute ? ' heute' : '') })))));
    if (w && w.doc) import('./views/plan.js').then(m => { const n = m.naechsterSchritt(w.doc); if (!n || !hero.isConnected) return; const e1 = hero.querySelector('.h5-eye'), t1 = hero.querySelector('h2'), p1 = hero.querySelector('.h5-ht > p'); if (e1) e1.textContent = w.sub; if (t1) t1.textContent = n.label; const kl = (M.fachOf && M.fachOf(w.doc.id) || {}).klausur || (w.doc.plan && w.doc.plan.exam) || '', tb = kl ? tageBis(kl) : -1; if (p1) p1.textContent = n.sub + (tb >= 0 ? ' · ' + L(`Klausur in ${tb} ${tb === 1 ? 'Tag' : 'Tagen'}`, `Exam in ${tb} ${tb === 1 ? 'day' : 'days'}`) : ''); }).catch(() => {});
    // Oben rechts: das Tagesduell – Herausforderer des Tages (lebendige Figur, Spruch, Sterne, Preis)
    void hero;   // „Weiter lernen“-Karte nicht mehr auf Heute (Ben 12.12.) – Lernthema steht im Tageskalender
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
