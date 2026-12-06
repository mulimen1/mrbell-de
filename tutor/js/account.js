// Konto: E-Mail + Passwort (Registrieren mit Bestätigungscode, Passwort vergessen per Code). Neues Konto = Free (mehr nur mit Semester-/Monatsticket).
// Beim Server liegen E-Mail-Adresse und Passwort-Hash. Skripte bleiben auf dem Gerät.
import { aboReady } from './abo.js';
import { h, ico, toast, ls, modal } from './util.js';
import { ask, setAccount, getAccount, onAccount, getSession } from './api.js';
import { face } from './face.js';
import { L, LOCALE } from './i18n.js';
import { getNick, setNick, nickField, greetSplash } from './nick.js';
import { mitCheck, preload as tsPreload } from './turnstile.js';
import { legalNote } from './legalnote.js';

const fmtDate = ts => new Date(ts).toLocaleDateString(LOCALE, { day: 'numeric', month: L('numeric', 'short') });
// Ende der Ticket-Zeit ohne den Puffer, den der Server bei Abos anhängt (sonst „8 Tage“ statt 7)
export const proEnd = a => (a && a.proUntil ? a.proUntil - (a.sub ? 6 * 36e5 : 0) : 0);
export const proDaysLeft = a => (a && a.pro) ? Math.max(1, Math.ceil((proEnd(a) - Date.now()) / 864e5)) : 0;

function shell() {
  const bg = h('div', { class: 'modal-bg' });
  const box = h('div', { class: 'modal login', role: 'dialog', 'aria-modal': 'true' });
  const fEl = h('div', { class: 'lface' });
  bg.appendChild(box); document.body.appendChild(bg);
  const fc = face(fEl, {});
  return { bg, box, fEl, fc };
}

// Passwort-Feld mit Auge zum Anzeigen
function pwField(auto, ph) {
  const inp = h('input', { class: 'field', type: 'password', autocomplete: auto, placeholder: ph, minlength: auto === 'new-password' ? 8 : null, required: true, 'aria-label': ph });
  const eye = h('button', { class: 'leye', type: 'button', 'aria-label': L('Passwort anzeigen', 'Show password'), html: EYE });
  eye.addEventListener('click', () => { const on = inp.type === 'password'; inp.type = on ? 'text' : 'password'; eye.classList.toggle('on', on); eye.setAttribute('aria-label', on ? L('Passwort verbergen', 'Hide password') : L('Passwort anzeigen', 'Show password')); inp.focus(); });
  return { el: h('div', { class: 'lpw' }, inp, eye), inp };
}
const EYE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/><path class="sl" d="M4 4l16 16"/></svg>';

// Spam-Hinweis: gerade landen viele Mails noch im Spam – mit Knopf direkt zum richtigen Postfach
const MAILHOST = [[/gmail\.com|googlemail\.com/, 'Gmail', 'https://mail.google.com/mail/u/0/#spam'], [/outlook\.|hotmail\.|live\.|msn\./, 'Outlook', 'https://outlook.live.com/mail/0/junkemail'],
  [/gmx\./, 'GMX', 'https://www.gmx.net/'], [/web\.de$/, 'WEB.DE', 'https://web.de/'], [/icloud\.com|me\.com|mac\.com/, 'iCloud Mail', 'https://www.icloud.com/mail'], [/yahoo\./, 'Yahoo Mail', 'https://mail.yahoo.com/'], [/aol\./, 'AOL Mail', 'https://mail.aol.com/']];
function spamBox(email) {
  const dom = String(email).split('@')[1] || '', host = MAILHOST.find(([re]) => re.test(dom));
  return h('div', { class: 'lspam', role: 'note' },
    h('span', { class: 'lsi', html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 2.5 20h19z"/><path d="M12 10v4.5"/><circle cx="12" cy="17.2" r=".7" fill="currentColor"/></svg>' }),
    h('div', {}, h('b', {}, L('Keine Mail? Schau im Spam-Ordner nach.', 'No email? Check your spam folder.')),
      h('p', {}, L('Weil BWL Max noch neu ist, landen viele Mails gerade im Spam. Markier sie dort als „Kein Spam“ – dann kommen die nächsten direkt an.', 'Because BWL Max is still new, many emails land in spam right now. Mark ours as “Not spam” – then the next ones arrive directly.')),
      host ? h('a', { class: 'btn sm', href: host[2], target: '_blank', rel: 'noopener' }, L(`${host[1]} öffnen`, `Open ${host[1]}`), h('span', { html: ico('right') })) : null));
}

// Sicherheitscheck sichtbar machen: was gerade passiert und was man tun muss (sonst wirkt „Code schicken“ wie tot)
function tsInfo(tsBox) {
  const info = h('p', { class: 'lts-info', role: 'status', 'aria-live': 'polite' });
  tsBox.addEventListener('ts', e => {
    const s = e.detail;
    info.textContent = s === 'start' ? L('Kurzer Sicherheitscheck …', 'Quick security check …')
      : s === 'frage' ? L('Tippe kurz auf das Kästchen, dann schicken wir dir den Code.', 'Tap the box, then we’ll send your code.')
      : s === 'ok' ? L('Check bestanden – dein Code wird verschickt …', 'Check passed – sending your code …') : '';
    info.classList.toggle('wichtig', s === 'frage');
  });
  return info;
}
// mode: 'login' (E-Mail + Passwort) · 'register' (Konto erstellen, Mail bestätigen) · 'reset' (Passwort vergessen)
export function openLogin({ title, mode = 'login', sub: sub0, why = '', strong = false, extra = null, mood = '', lean = false } = {}) {
  try { window.BM && window.BM.track('Anmeldefenster gesehen', why || (mode === 'register' ? 'Registrieren' : 'Anmelden')); } catch (e) {}
  return new Promise(resolve => {
    const { bg, box, fEl, fc } = shell(); if (strong) bg.classList.add('mbg-strong');
    if (mood) { bg.classList.add('mbg-' + mood); setTimeout(() => { try { fc.set(mood); } catch (e) {} }, 250); }
    const close = v => { if (bg.classList.contains('out')) return; bg.classList.add('out'); setTimeout(() => bg.remove(), 320); document.removeEventListener('keydown', onKey); resolve(v); };
    const onKey = e => { if (e.key === 'Escape') close(false); };
    document.addEventListener('keydown', onKey);
    bg.addEventListener('click', e => { if (e.target === bg) close(false); });
    const x = () => h('button', { class: 'iconbtn lclose', type: 'button', 'aria-label': L('Schließen', 'Close'), html: ico('x'), onclick: () => close(false) });
    let email = ls.get('tutor.lastEmail', '') || getAccount()?.email || '', pw = '';
    let firstTitle = title, firstSub = sub0, firstExtra = extra;
    const head = (t, sub) => { const tt = firstTitle || t, ss = firstSub || sub, ex = firstExtra; firstTitle = null; firstSub = null; firstExtra = null; return [x(), fEl, h('h3', {}, tt), ss ? h('p', {}, ss) : null, ex]; };
    const mailInp = () => h('input', { class: 'field', type: 'email', autocomplete: 'email', inputmode: 'email', placeholder: L('E-Mail-Adresse', 'Email address'), value: email, 'aria-label': L('E-Mail-Adresse', 'Email address'), required: true });
    const link = (txt, fn) => h('button', { class: 'llink', type: 'button', onclick: fn }, txt);
    const busyBtn = (btn, on, label) => { btn.disabled = on; btn.textContent = on ? L('Einen Moment …', 'One moment …') : label; };
    // Google zuerst (ein Tipp), darunter E-Mail
    const gBox = () => { const el = h('div', { class: 'lg-g g-wait', 'data-gt': L('Weiter mit Google', 'Continue with Google') }); setTimeout(() => import('./google.js').then(m => m.googleButton(el, r => { try { window.BM && window.BM.track('Anmeldung begonnen', 'Google'); } catch (x) {} return success(r, 'google'); })).catch(() => { el.hidden = true; }), 0); return h('div', { class: 'lg-gw' }, el, h('div', { class: 'lg-or' }, h('span', {}, L('oder mit E-Mail', 'or with email')))); };

    // ---------- Anmelden ----------
    const login = () => {
      const em = mailInp(), p = pwField('current-password', L('Passwort', 'Password'));
      const LBL = L('Anmelden', 'Sign in');
      const btn = h('button', { class: 'btn primary lg lbtn', type: 'submit' }, LBL);
      const err = h('div', { class: 'lerr', role: 'alert' });
      const form = h('form', { class: 'lstack' }, em, p.el, h('div', { class: 'lrow' }, link(L('Passwort vergessen?', 'Forgot password?'), () => { email = em.value.trim(); reset(); })), btn);
      form.addEventListener('submit', async e => {
        e.preventDefault(); email = em.value.trim(); if (!email || !p.inp.value) return;
        busyBtn(btn, true, LBL); err.replaceChildren(); fc.set('think');
        try {
          const r = await ask('pwlogin', { opts: { email, password: p.inp.value } });
          ls.set('tutor.lastEmail', email); setAccount(r.account, r.session); success(r);
        } catch (e2) {
          fc.pulse('sad'); busyBtn(btn, false, LBL);
          err.replaceChildren(e2.message || L('Das hat nicht geklappt.', 'That didn’t work.'));
          if (e2.code === 'no_pw') err.append(' ', link(L('Jetzt Passwort festlegen →', 'Set a password now →'), () => reset()));
          if (e2.code === 'bad_login') { p.inp.value = ''; p.inp.focus(); }
        }
      });
      box.replaceChildren(...head(L('Anmelden', 'Sign in'), L('Schön, dass du wieder da bist.', 'Good to have you back.')), gBox(), form, err,
        h('div', { class: 'lalt' }, L('Noch kein Konto? ', 'No account yet? '), link(L('Konto erstellen', 'Create account'), () => register())), legalNote(false));
      fc.set('idle'); if (!matchMedia('(pointer: coarse)').matches) setTimeout(() => (email ? p.inp : em).focus(), 60);
    };

    // ---------- Konto erstellen ----------
    const register = () => {
      const em = mailInp(), p = pwField('new-password', L('Passwort (mind. 8 Zeichen)', 'Password (min. 8 characters)'));
      const LBL = L('Konto erstellen', 'Create account');
      const btn = h('button', { class: 'btn primary lg lbtn', type: 'submit' }, LBL);
      const hint = h('div', { class: 'lhint' }, h('span', { class: 'lck', html: ico('check') }), L('Mindestens 8 Zeichen', 'At least 8 characters'));
      p.inp.addEventListener('input', () => hint.classList.toggle('ok', p.inp.value.length >= 8));
      const err = h('div', { class: 'lerr', role: 'alert' });
      const tsBox = h('div', { class: 'lts' });
      const form = h('form', { class: 'lstack' }, em, p.el, hint, tsBox, tsInfo(tsBox), btn); tsPreload();
      form.addEventListener('submit', async e => {
        e.preventDefault(); email = em.value.trim(); pw = p.inp.value;
        if (pw.length < 8) { err.textContent = L('Dein Passwort braucht mindestens 8 Zeichen.', 'Your password needs at least 8 characters.'); p.inp.focus(); return; }
        busyBtn(btn, true, LBL); err.replaceChildren(); fc.set('think');
        try { window.BM && window.BM.track('Anmeldung begonnen', 'E-Mail'); } catch (x) {}
        try { await mitCheck(tsBox, ts => ask('login', { opts: { email, password: pw, mode: 'register', ts } })); ls.set('tutor.lastEmail', email); codeStep('register'); }
        catch (e2) { fc.pulse('sad'); busyBtn(btn, false, LBL); err.replaceChildren(e2.message); if (e2.code === 'exists') err.append(' ', link(L('Zur Anmeldung →', 'Go to sign in →'), () => login())); }
      });
      box.replaceChildren(...head(L('Kostenloses Konto erstellen', 'Create your free account'), L('Kostenlos und in 30 Sekunden. Alles, was du ohne Konto gemacht hast, bleibt erhalten.', 'Free and done in 30 seconds. Everything you did without an account stays.')), gBox(), form, err,
        h('p', { class: 'm-laptop' }, L('Erstell dein Konto jetzt – am Laptop meldest du dich einfach an und lernst weiter.', 'Create your account now – on your laptop just sign in and keep learning.')),
        h('div', { class: 'lalt' }, L('Schon ein Konto? ', 'Already have an account? '), link(L('Anmelden', 'Sign in'), () => login())),
        legalNote(false));   // nur eine kleine Zeile AGB/Datenschutz (Pflicht), sonst kein Kleingedrucktes
      if (lean) box.classList.add('lean');   // Verlassen-Fenster: Google + E-Mail bleiben sichtbar, nur ohne Kleingedrucktes
      fc.set('idle');   // kein Autofokus aufs E-Mail-Feld: Google soll der erste Blick sein
    };

    // ---------- Passwort vergessen ----------
    const reset = () => {
      const em = mailInp(), p = pwField('new-password', L('Neues Passwort (mind. 8 Zeichen)', 'New password (min. 8 characters)'));
      const LBL = L('Code schicken', 'Send code');
      const btn = h('button', { class: 'btn primary lg lbtn', type: 'submit' }, LBL);
      const err = h('div', { class: 'lerr', role: 'alert' });
      const tsBox = h('div', { class: 'lts' });
      const form = h('form', { class: 'lstack' }, em, p.el, tsBox, tsInfo(tsBox), btn); tsPreload();
      form.addEventListener('submit', async e => {
        e.preventDefault(); email = em.value.trim(); pw = p.inp.value;
        if (pw.length < 8) { err.textContent = L('Dein neues Passwort braucht mindestens 8 Zeichen.', 'Your new password needs at least 8 characters.'); p.inp.focus(); return; }
        busyBtn(btn, true, LBL); err.replaceChildren(); fc.set('think');
        try { await mitCheck(tsBox, ts => ask('login', { opts: { email, password: pw, mode: 'reset', ts } })); ls.set('tutor.lastEmail', email); codeStep('reset'); }
        catch (e2) { fc.pulse('sad'); busyBtn(btn, false, LBL); err.replaceChildren(e2.message); if (e2.code === 'no_account') err.append(' ', link(L('Konto erstellen →', 'Create account →'), () => register())); }
      });
      box.replaceChildren(...head(L('Neues Passwort', 'New password'), L('Gib deine E-Mail und ein neues Passwort ein. Wir schicken dir einen Code zur Bestätigung.', 'Enter your email and a new password. We’ll send you a code to confirm.')), form, err,
        h('div', { class: 'lalt' }, link(L('← Zurück zur Anmeldung', '← Back to sign in'), () => login())));
      fc.set('idle'); if (!matchMedia('(pointer: coarse)').matches) setTimeout(() => (email ? p.inp : em).focus(), 60);
    };

    // ---------- Code aus der Mail ----------
    const codeStep = m => {
      const inp = h('input', { class: 'field code', inputmode: 'numeric', autocomplete: 'one-time-code', maxlength: 6, placeholder: '······', 'aria-label': L('Code aus der E-Mail', 'Code from the email') });
      const err = h('div', { class: 'lerr', role: 'alert' }), tsBox = h('div', { class: 'lts' });
      const again = h('button', { class: 'btn sm ghost', type: 'button', disabled: true }, L('Neuen Code schicken', 'Send a new code'));
      let busy = false;
      const go = async () => {
        const code = inp.value.replace(/\D/g, '');
        if (code.length < 6 || busy) return;
        busy = true; inp.disabled = true; fc.set('think'); err.textContent = '';
        try { const r = await ask('verify', { opts: { email, code } }); setAccount(r.account, r.session); pw = ''; success(r, m); }
        catch (e) {
          busy = false; inp.disabled = false; inp.value = ''; fc.pulse('sad'); err.textContent = e.message;
          inp.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(0)' }], { duration: 300 });
          if (e.code === 'code_expired') again.disabled = false;
          inp.focus();
        }
      };
      inp.addEventListener('input', () => { inp.value = inp.value.replace(/\D/g, '').slice(0, 6); if (inp.value.length === 6) go(); });
      again.addEventListener('click', async () => {
        again.disabled = true;
        try { await mitCheck(tsBox, ts => ask('login', { opts: { email, password: pw, mode: m, ts } })); toast(L('Neuer Code ist unterwegs.', 'A new code is on its way.')); } catch (e) { err.textContent = e.message; }
        setTimeout(() => { again.disabled = false; }, 30000);
      });
      setTimeout(() => { again.disabled = false; }, 30000);
      box.replaceChildren(x(), fEl, h('h3', {}, m === 'register' ? L('Bestätige deine E-Mail', 'Confirm your email') : L('Check dein Postfach', 'Check your inbox')),
        h('p', {}, L('Wir haben dir einen 6-stelligen Code an ', 'We sent a 6-digit code to '), h('b', {}, email), L(' geschickt.', '.')),
        spamBox(email),
        inp, err, tsBox, tsInfo(tsBox),
        h('div', { class: 'row', style: { justifyContent: 'space-between' } }, h('button', { class: 'btn sm ghost', type: 'button', onclick: () => (m === 'reset' ? reset() : register()) }, L('Andere E-Mail', 'Different email')), again));
      fc.set('idle'); setTimeout(() => inp.focus(), 60);
    };

    // ---------- Geschafft ----------
    const success = (r, m) => {
      fc.set('happy');
      const goal = null;   // kein Zwischenschritt mehr: nur kurz der Spitzname, dann sofort zurück dahin, wo man war
      const had = getNick(r.account), nf = had ? null : nickField('');
      const finish = () => {
        if (nf) { const v = nf.value(); if (!v.ok) return; if (v.nick) setNick(v.nick, r.account); }
        goal && goal.save(); close(true);
        if (!location.hash || location.hash === '#/' || location.hash === '#' || location.hash === '#/app/me') location.hash = '#/app/tutor';
        const n = getNick(r.account);
        try { sessionStorage.setItem('tutor.greetAt', String(Date.now())); } catch (e) {}
        // Neues Konto: einmal das große Willkommen (mit echter Nutzernummer) – sonst die normale Begrüßung
        // Kein Willkommens-Fenster, das den Faden reißt – kurzer Gruß, und es geht genau dort weiter, wo man war
        if (r.fresh) { ls.set('tutor.welcomed', Date.now()); setTimeout(() => toast(n ? L(`Willkommen, ${n}. Weiter geht’s.`, `Welcome, ${n}. Let’s keep going.`) : L('Konto steht. Weiter geht’s.', 'Account ready. Let’s keep going.'), 2600), 300); }
        else if (n) setTimeout(() => toast(L(`Da bist du ja wieder, ${n}.`, `There you are again, ${n}.`), 2400), 300);
      };
      // Bekannt + Spitzname vorhanden: direkt rein, ohne Zwischenschritt
      if (!r.fresh && had && m !== 'reset') { finish(); return; }
      box.replaceChildren(fEl, h('h3', {}, r.fresh ? L('Willkommen im Club.', 'Welcome to the club.') : m === 'reset' ? L('Neues Passwort gespeichert.', 'New password saved.') : L('Da bist du ja wieder.', 'There you are again.')),
        h('p', {}, r.fresh
          ? (nf ? L('Wie soll ich dich nennen? Dann geht’s sofort weiter.', 'What should I call you? Then we carry straight on.') : L('Dein Konto steht. Weiter geht’s.', 'Your account is ready. Let’s go.'))
          : m === 'reset' ? L('Ab jetzt meldest du dich damit an. Andere Geräte haben wir sicherheitshalber abgemeldet.', 'Use it to sign in from now on. For safety we signed out your other devices.')
          : r.account.pro ? L(`Dein Ticket läuft noch bis ${fmtDate(proEnd(r.account))}.`, `Your ticket runs until ${fmtDate(proEnd(r.account))}.`) : L('Du bist angemeldet.', 'You’re signed in.')),
        nf && nf.el, goal && goal.el,
        h('div', { class: 'row' }, h('button', { class: 'btn primary', type: 'button', onclick: finish }, L('Los geht’s', 'Let’s go'))));
      setTimeout(() => box.querySelector('.btn.primary')?.focus(), 60);
    };

    ({ register, reset }[mode] || login)();
  });
}
export const openRegister = (o = {}) => openLogin(Object.assign({}, o, { mode: 'register' }));
// Gast ohne Konto in diesem Browser → Registrieren (mit „Schon ein Konto? Anmelden“); wer schon mal angemeldet war → Anmelden
export const knownHere = () => !!(getAccount() || ls.get('tutor.lastEmail', ''));
export function openAuth({ title, registerTitle, sub, registerSub, ...o } = {}) {
  return knownHere() ? openLogin({ ...o, title: o.loginTitle || title, sub, mode: 'login' }) : openLogin({ ...o, title: registerTitle, sub: registerSub || sub, mode: 'register' });
}

// Neues Konto: kurze, optionale Frage nach dem Ziel (füllt später den Klausurplan vor)
const GOAL_CHIPS = L([[.95, '1,0'], [.9, '1,3'], [.85, '1,7'], [.8, '2,0'], [.75, '2,3'], [.7, '2,7'], [.65, '3,0'], [.5, 'Bestanden']], [[.9, 'Top grade'], [.75, 'Good grade'], [.5, 'Pass']]);
function goalQuestion() {
  const k = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const t = new Date(), tm = new Date(t.getTime() + 864e5), mx = new Date(t.getTime() + 365 * 864e5);
  const prev = ls.get('tutor.goal', null) || {};
  let grade = typeof prev.grade === 'number' ? prev.grade : null;
  const date = h('input', { type: 'date', class: 'field', min: k(tm), max: k(mx), value: prev.examDate && prev.examDate > k(t) ? prev.examDate : '', 'aria-label': L('Datum deiner nächsten Klausur', 'Date of your next exam') });
  const chips = h('div', { class: 'lg-chips' }, GOAL_CHIPS.map(([p, l]) => h('button', { type: 'button', class: 'chip' + (grade != null && Math.abs(grade - p) < .001 ? ' on' : ''), onclick: e => { const on = e.currentTarget.classList.contains('on'); grade = on ? null : p; chips.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', !on && c === e.currentTarget)); } }, l)));
  const el = h('div', { class: 'lgoal' },
    h('b', {}, L('Was ist dein Ziel?', 'What’s your goal?'), h('small', {}, L(' · optional', ' · optional'))),
    h('label', {}, h('span', {}, L('Nächste Klausur', 'Next exam')), date),
    h('div', {}, h('span', { class: 'lg-l' }, L('Wunschnote', 'Target grade')), chips),
    h('p', {}, L('Max baut dir daraus später einen Lernplan bis zur Klausur. Leer lassen geht auch.', 'Max later turns this into a study plan up to your exam. Leaving it empty is fine too.')));
  return { el, save() { const d = /^\d{4}-\d{2}-\d{2}$/.test(date.value) ? date.value : null; if (d || grade != null) ls.set('tutor.goal', { examDate: d, grade }); } };
}

// Link aus der Mail: #/login/<ek>/<code>
export async function verifyLink(ek, code) {
  try {
    const r = await ask('verify', { opts: { ek, code } });
    setAccount(r.account, r.session);
    const n = getNick(r.account); if (n) { try { sessionStorage.setItem('tutor.greetAt', String(Date.now())); } catch (e) {} setTimeout(() => greetSplash(n), 400); } else setTimeout(askNick, 600);
    if (!n) return true;
    toast(r.fresh ? L('Willkommen! Dein Konto ist startklar.', 'Welcome! Your account is ready.') : L('Angemeldet. Schön, dass du wieder da bist.', 'Signed in. Good to have you back.'), 4000);
    return true;
  } catch (e) {
    toast(e.message || L('Der Link hat nicht geklappt.', 'The link didn’t work.'), 4000);
    return false;
  }
}

// Spitzname nachträglich festlegen/ändern
export async function askNick() {
  const a = getAccount(); if (!a) return;
  const nf = nickField(getNick(a));
  const r = await modal({ title: L('Dein Spitzname', 'Your nickname'), text: L('Fiktiv, witzig, echt – alles geht. Nur nichts Beleidigendes oder Anzügliches.', 'Made-up, funny, real – anything goes. Just nothing offensive or dirty.'), body: nf.el,
    actions: [{ label: L('Abbrechen', 'Cancel'), value: false }, { label: L('Speichern', 'Save'), value: true, primary: true }],
    onAction: v => { if (!v) return true; const c = nf.value(); return c.ok; } });
  if (!r) return;
  const c = nf.value(); if (!c.ok) return;
  setNick(c.nick, a); onAccountRefresh();
  if (c.nick) greetSplash(c.nick);
}
// Studenten-Promocode: Einlösen im Konto (geprüft wird nur auf dem Server)
export function promoBox(a) {
  if (a && a.promoUntil) return h('div', { class: 'promo promo-on' }, h('span', { class: 'promo-ic', html: ico('check') }),
    h('p', {}, L(`Dein kostenloser Pro-Zugang endet am ${fmtDate(a.promoUntil)}. Danach kannst du BWL Max weiterhin kostenlos nutzen.`, `Your free Pro access ends on ${fmtDate(a.promoUntil)}. After that you can keep using BWL Max for free.`)));
  if (!a || a.pro) return null;
  const inp = h('input', { class: 'promo-in', type: 'text', autocomplete: 'off', autocapitalize: 'characters', spellcheck: 'false', maxlength: 24, placeholder: L('Promocode eingeben', 'Enter promo code'), 'aria-label': L('Promocode', 'Promo code') });
  const msg = h('p', { class: 'promo-msg', role: 'status' });
  const btn = h('button', { class: 'btn primary promo-btn', type: 'submit' }, L('Code einlösen', 'Redeem code'));
  const box = h('form', { class: 'promo', onsubmit: async e => {
    e.preventDefault(); const code = inp.value.trim(); if (!code) { inp.focus(); return; }
    btn.disabled = true; msg.className = 'promo-msg'; msg.textContent = '';
    try {
      const r = await ask('promo', { opts: { code } });
      if (r.account) setAccount(r.account);
      box.replaceChildren(h('span', { class: 'promo-ic', html: ico('check') }), h('div', {},
        h('b', {}, L(`Geschafft! Du hast ${r.days} Tage kostenlosen Zugang zu BWL Max Pro freigeschaltet.`, `Done! You’ve unlocked ${r.days} days of free access to BWL Max Pro.`)),
        h('p', {}, L(`Bis ${fmtDate(r.until)}. Danach nutzt du BWL Max automatisch im kostenlosen Free-Tarif weiter. Kein Abo, keine Kreditkarte, keine Verpflichtungen.`, `Until ${fmtDate(r.until)}. After that you automatically continue on the free plan. No subscription, no credit card, no commitment.`))));
      box.classList.add('promo-on');
    } catch (er) { msg.className = 'promo-msg err'; msg.textContent = er.message || L('Hat nicht geklappt.', 'That didn’t work.'); btn.disabled = false; }
  } },
    h('div', { class: 'promo-h' }, h('b', {}, L('Studenten-Promocode', 'Student promo code')),
      h('small', {}, L('Du hast einen Promocode von deiner Uni oder Fachschaft erhalten? Löse ihn hier ein und sichere dir kostenlosen Zugang zu BWL Max Pro.', 'Got a promo code from your university or student council? Redeem it here for free access to BWL Max Pro.'))),
    h('div', { class: 'promo-row' }, inp, btn), msg);
  return box;
}
function onAccountRefresh() { const a = getAccount(); if (a) setAccount(Object.assign({}, a)); }

// Schalter: hochgeladene Skripte im Konto speichern (Standard an)
function texteRow() {
  const row = h('div', { class: 'accrow' }, h('span', {}, L('Skripte im Konto', 'Slides in account')));
  import('./werke.js').then(W => {
    let on = W.texteImKonto();
    const sw = h('button', { class: 'me-switch' + (on ? ' on' : ''), type: 'button', role: 'switch', 'aria-checked': on ? 'true' : 'false', 'aria-label': L('Hochgeladene Skripte im Konto speichern', 'Save uploaded slides to your account') }, h('i'));
    sw.addEventListener('click', () => { on = !on; W.setTexteImKonto(on); sw.classList.toggle('on', on); sw.setAttribute('aria-checked', on ? 'true' : 'false'); toast(on ? L('Hochgeladene Skripte werden im Konto gespeichert.', 'Uploaded slides are saved to your account.') : L('Hochgeladene Skripte bleiben nur auf deinen Geräten. Die Kopie im Konto wird gelöscht.', 'Uploaded slides stay on your devices only. The copy in your account is deleted.')); });
    row.appendChild(h('b', {}, sw));
  }).catch(() => {});
  return row;
}
export async function openAccount() {
  const a = getAccount();
  if (!a) return openLogin();
  const body = h('div', { class: 'accbox' },
    h('div', { class: 'accrow' }, h('span', {}, L('Spitzname', 'Nickname')), h('b', {}, getNick(a) || '–', ' ', h('button', { class: 'linkbtn', type: 'button', onclick: () => { document.querySelector('.modal-bg')?.remove(); askNick(); } }, getNick(a) ? L('ändern', 'change') : L('festlegen', 'set')))),
    h('div', { class: 'accrow' }, h('span', {}, L('E-Mail', 'Email')), h('b', {}, a.email)),
    h('div', { class: 'accrow' }, h('span', {}, L('Passwort', 'Password')), h('b', {}, a.hasPw === false ? L('noch nicht festgelegt', 'not set yet') : '••••••••', ' ', h('button', { class: 'linkbtn', type: 'button', onclick: () => { document.querySelector('.modal-bg')?.remove(); openLogin({ mode: 'reset', title: a.hasPw === false ? L('Passwort festlegen', 'Set a password') : L('Passwort ändern', 'Change password') }); } }, a.hasPw === false ? L('festlegen', 'set') : L('ändern', 'change')))),
    h('div', { class: 'accrow' }, h('span', {}, L('Tarif', 'Plan')), h('b', {}, a.pro ? h('span', {}, h('span', { class: 'ic-chip' }, h('span', { class: 'ic-lt tk-art' }, a.sub ? 'Abo' : 'Ticket')), (proEnd(a) > Date.now() && proDaysLeft(a) <= 400 ? L(` noch ${proDaysLeft(a)} ${proDaysLeft(a) === 1 ? 'Tag' : 'Tage'} (bis ${fmtDate(proEnd(a))})`, ` ${proDaysLeft(a)} ${proDaysLeft(a) === 1 ? 'day' : 'days'} left (until ${fmtDate(proEnd(a))})`) : L(' aktiv', ' active')), a.sub ? null : [' ', h('button', { class: 'linkbtn', type: 'button', onclick: planSwitch }, L('verlängern', 'extend'))]) : [L('Free · 2 Erstellungen pro Tag', 'Free · 2 creations per day'), ' ', h('button', { class: 'linkbtn', type: 'button', onclick: planSwitch }, L('wechseln', 'change'))])),
    aboRow(a),
    h('div', { class: 'accrow' }, h('span', {}, L('Dabei seit', 'Member since')), h('b', {}, new Date(a.since).toLocaleDateString(LOCALE))),
    texteRow(),
    promoBox(a));
  const r = await modal({ title: L('Dein Konto', 'Your account'), text: L('Alles, was du hochlädst und erstellst – Skripte, Karten, Quiz, Podcasts, Mitschriften –, liegt in deinem Konto und ist auf jedem Gerät da, auch auf dem Handy. Nur du siehst es. Hochgeladene Skripte kannst du unten aus dem Konto nehmen.', 'Everything you upload and create – slides, flashcards, quizzes, podcasts, notes – lives in your account and is on every device, including your phone. Only you can see it. You can take uploaded slides out of your account below.'), body,
    actions: [{ label: L('Konto löschen', 'Delete account'), value: 'del' }, { label: L('Abmelden', 'Sign out'), value: 'out' }, { label: L('Fertig', 'Done'), value: null, primary: true }] });
  if (r === 'out') { try { const W = await import('./werke.js'); await W.abmeldenAufraeumen(); } catch (e) {} try { await ask('logout'); } catch (e) {} setAccount(null, null); toast(L('Abgemeldet. Max wartet.', 'Signed out. Max will wait.')); try { sessionStorage.clear(); } catch (e) {} setTimeout(() => { location.replace('/'); }, 600); }
  if (r === 'del') {
    const ok = await modal({ title: L('Konto wirklich löschen?', 'Really delete your account?'), text: L('Deine E-Mail-Adresse und alles, was in deinem Konto gesichert ist, werden bei uns gelöscht, und du wirst überall abgemeldet. Was auf diesem Gerät liegt, bleibt hier.', 'We delete your email address and everything saved in your account, and sign you out everywhere. What’s on this device stays here.'), actions: [{ label: L('Abbrechen', 'Cancel'), value: false }, { label: L('Löschen', 'Delete'), value: true, primary: true }] });
    if (ok) {
      try { await ask('deleteaccount'); try { const W = await import('./werke.js'); await W.kontoWegLokalBehalten(); } catch (e) {} setAccount(null, null); toast(L('Konto gelöscht.', 'Account deleted.')); }
      catch (e) { toast(e.message || L('Hat nicht geklappt.', 'That didn’t work.')); }
    }
  }
}

// Unauffälliger Konto-Knopf (Seitenleiste)
export function accountChip() {
  const wrap = h('div', { class: 'accwrap' });
  const chip = h('button', { class: 'accchip', type: 'button', onclick: () => openAccount() });
  const up = h('button', { class: 'acc-up', type: 'button', onclick: () => { try { window.BM && window.BM.track('Seitenleiste: Premium freischalten'); } catch (e) {} import('./abo.js').then(m => m.openAbo({ ticket: 'semester' })); } }, h('span', { html: ico('star') }), L('Premium freischalten', 'Unlock premium'));
  const guest = h('div', { class: 'accguest' },
    h('div', { class: 'accg-b' },
      h('button', { class: 'btn sm', type: 'button', onclick: () => openLogin() }, L('Anmelden', 'Sign in')),
      h('button', { class: 'btn sm primary', type: 'button', onclick: () => openLogin({ mode: 'register' }) }, L('Konto erstellen', 'Create account'))),
    h('small', {}, L('Kostenlos · dein Fortschritt bleibt gespeichert', 'Free · your progress stays saved')));
  onAccount(a => {
    if (!a) { wrap.replaceChildren(guest); return; }
    chip.classList.toggle('ic', !!a.pro);
    // Einmalig beim Eintritt: Ring und Abzeichen leuchten kurz auf
    const fresh = a.pro && !ls.get('tutor.icHello', 0);
    if (a.pro) ls.set('tutor.icHello', Date.now()); else ls.set('tutor.icHello', 0);
    chip.classList.toggle('ic-new', !!fresh);
    chip.replaceChildren(h('span', { class: 'av' }, ((getNick(a) || a.email)[0] || '?').toUpperCase()), h('span', { class: 'tx' }, h('b', {}, getNick(a) || a.email), h('small', {}, a.pro ? h('span', { class: 'ic-pill' }, h('span', { class: 'ic-lt' }, a.sub ? 'Abo' : 'Ticket')) : h('span', { class: 'plan-pill' }, 'Free'), a.pro && !a.sub && proEnd(a) > Date.now() && proDaysLeft(a) <= 400 ? L(` noch ${proDaysLeft(a)} ${proDaysLeft(a) === 1 ? 'Tag' : 'Tage'}`, ` ${proDaysLeft(a)} ${proDaysLeft(a) === 1 ? 'day' : 'days'} left`) : '')));
    wrap.replaceChildren(chip, a.pro ? null : up);
  });
  return wrap;
}

// Beim Start: Sitzung prüfen (kostet nichts)
let checked = false;
export function refreshAccount() {
  if (checked || !getSession()) return; checked = true;
  ask('ping').then(r => { if (r && r.notice) showNotice(String(r.notice)); }).catch(() => {});
}
// Kurze Nachricht vom Team (einmalig, z. B. Entschuldigung) – danach beim Server als gelesen markiert
function showNotice(text) {
  const bg = h('div', { class: 'modal-bg ntc-bg' });
  const close = () => { bg.remove(); ask('noticeok').catch(() => {}); };
  bg.append(h('div', { class: 'modal ntc', role: 'dialog', 'aria-modal': 'true' },
    h('img', { src: '/tutor/img/bm-fav-192.png?v=20', alt: '', style: 'width:64px;height:64px;border-radius:18px;display:block;margin:0 auto 12px' }),
    h('p', { style: 'margin:0 0 18px;font-size:15.5px;line-height:1.55;text-align:center;white-space:pre-line' }, text),
    h('button', { class: 'btn primary', type: 'button', style: 'width:100%;min-height:46px', onclick: close }, L('Alles klar', 'Got it'))));
  bg.addEventListener('click', e => { if (e.target === bg) close(); });
  document.body.append(bg);
}

// Abo-Zeile im Konto: Stand + direkt kündigen (der Kündigungsbutton nach § 312k BGB steht zusätzlich auf jeder Seite)
function aboRow(a) {
  if (a.pro && a.sub) {
    const tx = h('span', {}, L('aktiv · 11,99 € / Monat', 'active · €11.99 / month'));
    let trial = false, info = null;
    const btn = h('button', { class: 'linkbtn', type: 'button', onclick: async () => {
      // Erst zeigen, was wegfällt, dann ein zweites Mal bestätigen
      document.querySelector('.modal-bg')?.remove();
      const { cancelFlow } = await import('./ic.js');
      const ok = await cancelFlow({ trial, end: info ? (trial ? info.trialEnd : info.periodEnd) : proEnd(a) });
      if (!ok) return;
      try {
        const m = await import('./abo.js'); const r = await m.cancelAbo();
        toast(r.sofort ? L('Gekündigt. Es wird nichts abgebucht.', 'Cancelled. Nothing will be charged.') : L(`Gekündigt – läuft noch bis ${fmtDate(r.endet)}.`, `Cancelled – runs until ${fmtDate(r.endet)}.`), 4200);
        document.querySelector('.modal-bg')?.remove();
      } catch (e) { toast(e.message, 4200); }
    } }, L('kündigen', 'cancel'));
    import('./abo.js').then(m => m.hub('status')).then(r => {
      const x = r.abo; if (!x) return;
      info = x; trial = x.status === 'trialing';
      tx.textContent = trial ? L(`Test bis ${fmtDate(x.trialEnd)}`, `Trial until ${fmtDate(x.trialEnd)}`)
        : x.cancelAt ? L(`gekündigt · läuft bis ${fmtDate(x.cancelAt)}`, `cancelled · runs until ${fmtDate(x.cancelAt)}`)
        : L(`aktiv · 11,99 € / Monat · nächste Abbuchung ${fmtDate(x.periodEnd)}`, `active · €11.99 / month · next charge ${fmtDate(x.periodEnd)}`);
      if (x.cancelAt) btn.remove();
    }).catch(() => {});
    return h('div', { class: 'accrow' }, h('span', {}, L('Abo', 'Subscription')), h('b', {}, tx, ' ', btn));
  }
  return null;   // Free: Wechsel läuft über „Tarif · wechseln“
}
// Tarif wechseln geht immer – auch wenn das Tageslimit noch nicht erreicht ist
async function planSwitch() {
  document.querySelector('.modal-bg')?.remove();
  const m = await import('./abo.js');
  await m.loadPk(true);
  if (m.aboReady()) return m.openAbo();
  const { ticketSheet } = await import('./ic.js');
  ticketSheet({ reason: L('Mehr Max, wann du willst.', 'More Max, whenever you want.'), later: L('Schließen', 'Close') });
}
