// „Mission“ (früher Tutor-Startseite, mit Konto): oben Level, XP und Serie, darunter die Tagesmission mit drei Aufgaben.
// Jede Aufgabe ist ein Tipp entfernt und bringt XP – sind alle drei erledigt, gibt es den Missions-Bonus.
import { h, ico } from './util.js';
import { L } from './i18n.js';
import * as M from './me.js';
import * as FP from './fahrplan.js';
import * as XP from './xp.js';
import { getNick } from './nick.js';

const dkey = (d = new Date()) => d.toLocaleDateString('sv-SE');
const FLAMME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c1.2 3.4 4.8 5.6 4.8 10.2A4.8 4.8 0 0 1 12 17a4.8 4.8 0 0 1-4.8-4.8c0-1.9.9-3.2 1.9-4.2.2 1.6 1 2.6 2 3 0-3.4-.6-6 .9-9Z" fill="currentColor"/><path d="M12 22a6.5 6.5 0 0 1-6.5-6.5c0-1.2.3-2.2.8-3.1A6.2 6.2 0 0 0 12 19.5a6.2 6.2 0 0 0 5.7-7.1c.5.9.8 1.9.8 3.1A6.5 6.5 0 0 1 12 22Z" fill="currentColor" opacity=".55"/></svg>';

function naechstesFach() {
  const t = dkey();
  return (M.getMe().faecher || []).filter(f => f.klausur && f.klausur >= t && !(f.docs || []).length).sort((a, b) => (a.klausur < b.klausur ? -1 : 1)).map(f => ({ f, P: FP.planFuer(f) })).find(x => x.P) || null;
}

export function missionKopf() {
  const box = h('div', { class: 'ms' });
  const draw = () => {
    if (!box.isConnected && box.dataset.on) return;
    const lv = XP.level(), se = XP.serie(), nx = naechstesFach();
    const quests = [
      { k: 'frage', t: L('Tagesfrage beantworten', 'Answer the daily question'), xp: XP.PUNKTE.frage, ok: XP.erledigtHeute('frage'), go: () => { const e = document.querySelector('.fdt'); if (e) { e.scrollIntoView({ behavior: 'smooth', block: 'center' }); e.classList.add('ping'); setTimeout(() => e.classList.remove('ping'), 1200); } } },
      { k: 'tafel', t: L('Ein Thema an der Tafel lernen', 'Learn one topic on the board'), xp: XP.PUNKTE.tafel, ok: XP.erledigtHeute('tafel'), go: () => { if (nx && nx.P.heuteOffen[0]) { FP.fixiere(nx.f); location.href = FP.themaHref(nx.P.heuteOffen[0], nx.f); } else { try { sessionStorage.setItem('tutor.ubTab', 'themen'); } catch (e) {} location.hash = '#/app/ueben'; } } },
      nx ? { k: 'paket', t: L(`Tagespaket ${nx.f.name}`, `Today’s set: ${nx.f.name}`), sub: `${nx.P.heute.length - nx.P.heuteOffen.length}/${nx.P.heute.length}`, xp: XP.PUNKTE.paket, ok: !nx.P.heuteOffen.length, go: () => { location.hash = '#/app/faecher/' + nx.f.id; } }
        : { k: 'plan', t: L('Klausur-Fahrplan freischalten', 'Unlock your exam plan'), xp: XP.PUNKTE.plan, ok: false, go: () => import('./startwiz.js').then(m => m.oeffnen()) }
    ];
    const fertig = quests.filter(q => q.ok).length, alle = fertig === quests.length;
    if (alle) XP.gib('mission', 25);
    const nick = (() => { try { return getNick() || ''; } catch (e) { return ''; } })();
    const zeile = alle ? L(`Mission erfüllt${nick ? ', ' + nick : ''}. Morgen geht’s weiter.`, `Mission complete${nick ? ', ' + nick : ''}. See you tomorrow.`)
      : fertig ? L(`Stark${nick ? ', ' + nick : ''}. Noch ${quests.length - fertig} bis zur Mission.`, `Nice${nick ? ', ' + nick : ''}. ${quests.length - fertig} to go.`)
      : L(`Moin${nick ? ' ' + nick : ''}! Drei kurze Aufgaben – los geht’s.`, `Hey${nick ? ' ' + nick : ''}! Three quick tasks – let’s go.`);
    box.dataset.on = '1';
    box.replaceChildren(
      h('div', { class: 'ms-hud' },
        h('div', { class: 'ms-lv', style: { '--p': String(lv.pct) }, title: L(`Level ${lv.lv}`, `Level ${lv.lv}`) }, h('span', {}, h('small', {}, 'LV'), h('b', {}, String(lv.lv)))),
        h('div', { class: 'ms-xp' }, h('div', { class: 'ms-xpt' }, h('b', {}, L(`${XP.heuteXp()} XP heute`, `${XP.heuteXp()} XP today`)), h('small', {}, L(`noch ${lv.need - lv.rest} bis Level ${lv.lv + 1}`, `${lv.need - lv.rest} to level ${lv.lv + 1}`))), h('div', { class: 'ms-bar' }, h('i', { style: { width: Math.max(3, lv.pct) + '%' } }))),
        h('div', { class: 'ms-fl' + (se.heute ? ' an' : '') + (se.n ? '' : ' null'), title: se.n ? L(`${se.n} ${se.n === 1 ? 'Tag' : 'Tage'} in Folge`, `${se.n}-day streak`) : L('Starte heute deine Serie', 'Start your streak today') }, h('span', { html: FLAMME }), h('b', {}, String(se.n)))),
      h('section', { class: 'ms-card' + (alle ? ' voll' : '') },
        h('div', { class: 'ms-ch' }, h('div', {}, h('span', { class: 'ms-eye' }, L('Tagesmission', 'Daily mission')), h('b', { class: 'ms-line' }, zeile)),
          h('div', { class: 'ms-ring', style: { '--p': String(Math.round(100 * fertig / quests.length)) } }, h('b', {}, `${fertig}/${quests.length}`))),
        h('ol', { class: 'ms-q' }, quests.map((q, i) => h('li', {}, h('button', { class: 'ms-qi' + (q.ok ? ' ok' : ''), type: 'button', style: { '--i': String(i) }, disabled: q.ok, onclick: q.go },
          h('span', { class: 'ms-qc', html: q.ok ? ico('check') : String(i + 1) }), h('span', { class: 'ms-qt' }, q.t, q.sub && !q.ok ? h('small', {}, q.sub) : null), h('span', { class: 'ms-qx' }, '+' + q.xp + ' XP'))))),
        alle ? h('div', { class: 'ms-bonus' }, L('+25 XP Missions-Bonus', '+25 XP mission bonus')) : null));
  };
  draw();
  if (!FP.themenGeladen()) FP.ladeThemen().then(draw);
  const onXp = () => { if (box.isConnected) draw(); else removeEventListener('bm:xp', onXp); };
  addEventListener('bm:xp', onXp);
  let sah = false; const off = M.onMe(() => { if (box.isConnected) { sah = true; draw(); } else if (sah) off(); });
  return box;
}

// Drei schnelle Einstiege unter der Tagesfrage
export function schnellwege() {
  const tile = (cls, ic, t, sub, attrs) => h(attrs.for ? 'label' : 'a', Object.assign({ class: 'ms-sw ' + cls }, attrs), h('span', { class: 'ms-swi', html: ico(ic) }), h('b', {}, t), h('small', {}, sub));
  return h('div', { class: 'ms-sws' },
    tile('a', 'board', L('Thema an der Tafel', 'Topic on the board'), L('210 Themen, sofort', '210 topics, instantly'), { href: '#/app/ueben', onclick: () => { try { sessionStorage.setItem('tutor.ubTab', 'themen'); } catch (e) {} } }),
    tile('b', 'exam', L('Probeklausur', 'Mock exam'), L('mit Zeit und Punkten', 'timed, with points'), { href: '#/app/ueben', onclick: () => { try { sessionStorage.setItem('tutor.ubTab', 'sim'); } catch (e) {} } }),
    tile('c', 'upload', L('Skript hochladen', 'Upload slides'), L('Max lernt mit deinem Stoff', 'Max learns your material'), { for: 'fileApp' }));
}
