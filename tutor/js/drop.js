// Drag & Drop überall: Dateien auf eine Fach-Karte ziehen = Lernstoff landet genau in diesem Fach;
// irgendwo sonst in der App loslassen = normaler Upload (Max ordnet ein). Grundlage für alles Lernen ist dein eigenes Material.
import { h, ls } from './util.js';
import { L } from './i18n.js';

const hatDateien = e => [...((e.dataTransfer && e.dataTransfer.types) || [])].includes('Files');
const hochladen = (files, fach) => {
  if (!files || !files.length) return;
  if (fach) try { ls.set('tutor.dropFach', { id: fach.id, at: Date.now() }); } catch (e) {}
  import('./app.js').then(m => m.startUpload([...files]));
};

// Ein Element (Fach-Karte, Fach-Seite, Klausur-Karte) als Ablage für genau ein Fach
export function fachAblage(el, fach) {
  if (!el || !fach) return el;
  let n = 0;
  el.classList.add('dz');
  el.dataset.dz = L(`In „${fach.name}“ ablegen`, `Drop into “${fach.name}”`);
  el.addEventListener('dragenter', e => { if (!hatDateien(e)) return; e.preventDefault(); n++; el.classList.add('dz-on'); });
  el.addEventListener('dragover', e => { if (!hatDateien(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; });
  el.addEventListener('dragleave', () => { if (--n <= 0) { n = 0; el.classList.remove('dz-on'); } });
  el.addEventListener('drop', e => { if (!hatDateien(e)) return; e.preventDefault(); e.stopPropagation(); n = 0; el.classList.remove('dz-on'); document.documentElement.classList.remove('dz-drag'); hochladen(e.dataTransfer.files, fach); });
  return el;
}

// Überall sonst: ganze Seite nimmt Dateien an (der Tutor-Raum und der Upload-Bildschirm haben ihre eigene Ablage)
let an = false;
export function ueberall() {
  if (an) return; an = true;
  const eigen = () => /^#\/app\/(tutor|neu)\b/.test(location.hash || '') || !/^#\/app\b/.test(location.hash || '');
  const hint = h('div', { class: 'dz-glob', 'aria-hidden': 'true' }, h('div', {}, h('b', {}, L('Loslassen – Max lernt mit deinem Material', 'Drop it – Max learns from your material')), h('small', {}, L('Auf eine Fach-Karte ziehen = direkt in dieses Fach', 'Drop on a subject card = straight into that subject'))));
  let n = 0;
  const zeig = v => { document.documentElement.classList.toggle('dz-drag', v); if (v && !hint.isConnected) document.body.appendChild(hint); };
  document.addEventListener('dragenter', e => { if (!hatDateien(e) || eigen()) return; n++; zeig(true); });
  document.addEventListener('dragleave', e => { if (eigen()) return; if (--n <= 0 || !e.relatedTarget) { n = 0; zeig(false); } });
  document.addEventListener('dragover', e => { if (!hatDateien(e) || eigen()) return; e.preventDefault(); });
  document.addEventListener('drop', e => { n = 0; zeig(false); if (!hatDateien(e) || eigen() || e.defaultPrevented) return; e.preventDefault(); hochladen(e.dataTransfer.files, null); });
}
