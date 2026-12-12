// Test (nur Bens Konto): Transkript steckt in der Mitschrift – oben ein Umschalter „Live mitschreiben | Aus Video“
import { h, ico } from './util.js';
import { L } from './i18n.js';
export const mergedNotes = () => !!document.documentElement.dataset.nv;
export function msSwitch(active) {
  if (!mergedNotes()) return null;
  const it = (key, href, icon, label, extra) => h('a', { class: 'ms-sw-i' + (key === active ? ' on' : ''), href, 'aria-current': key === active ? 'page' : 'false' }, h('span', { html: ico(icon) }), h('span', {}, label), extra || null);
  return h('nav', { class: 'ms-sw', 'aria-label': L('Mitschrift', 'Notes') },
    it('live', '#/app/mitschrift', 'pen', L('Mitschrift erstellen', 'Create notes')),
    it('video', '#/app/video', 'captions', L('Aus YouTube-Video', 'From a YouTube video')));   // beide Knöpfe gleich aufgebaut: Symbol links, Text
}
// Bibliothek gehört zu „Lernen & Bibliothek“ – oben ein Umschalter
export function libSwitch(active) {
  if (!mergedNotes()) return null;
  const it = (key, href, icon, label) => h('a', { class: 'ms-sw-i' + (key === active ? ' on' : ''), href, 'aria-current': key === active ? 'page' : 'false' }, h('span', { html: ico(icon) }), h('span', {}, label));
  const row = h('div', { class: 'view-in ms-swrow ms-swrow-fb' }, h('nav', { class: 'ms-sw', 'data-area': 'lila', 'aria-label': L('Lernen & Bibliothek', 'Learn & library') },
    it('lernen', '#/app/ueben', 'brain', L('Lernen', 'Learn')),
    it('bibliothek', '#/app/bibliothek', 'library', L('Bibliothek', 'Library'))));
  import('./ui.js').then(m => row.appendChild(m.freeBar({ from: active }))).catch(() => {});
  return row;
}
// „Meine Klausuren“: Klausuren und die Fächer-Übersicht mit Noten
export function klSwitch(active) {
  if (!mergedNotes()) return null;
  // am Handy kurze Namen (drei Knöpfe nebeneinander)
  const it = (key, href, icon, label, kurz) => h('a', { class: 'ms-sw-i' + (key === active ? ' on' : ''), href, 'aria-current': key === active ? 'page' : 'false', 'aria-label': label }, h('span', { html: ico(icon) }), h('span', {}, h('span', { class: 'sw-lang' }, label), h('span', { class: 'sw-kurz' }, kurz || label)));
  return h('div', { class: 'view-in ms-swrow' }, h('nav', { class: 'ms-sw', 'data-area': 'orange', 'aria-label': L('Meine Klausuren', 'My exams') },
    it('klausuren', '#/app/klausuren', 'klausur', L('Meine Klausuren', 'My exams'), L('Klausuren', 'Exams')),
    it('probe', '#/app/klausuren/probe', 'exam', L('Probeklausuren', 'Practice exams'), L('Probe', 'Practice')),
    it('faecher', '#/app/faecher', 'grad', L('Fächer & Noten', 'Subjects & grades'), L('Fächer', 'Subjects')),
    it('plan', '#/app/stundenplan', 'calendar', L('Stundenplan', 'Timetable'))));
}
