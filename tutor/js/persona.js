// BWL Marie: ist die weibliche Persona gewählt, heißt Max in der Oberfläche überall Marie (Max-Sprüche, Chat, Kopfzeile, Fenster).
// Ersetzt nur in den Bereichen, in denen Max selbst spricht oder genannt wird – nie in Lernzetteln oder hochgeladenen Inhalten.
const SCOPE = '.asst, .h5, .hs, .topnav, .side, .modal, .modal-bg, .wd, .xm-card, .asst-quip, .mx-say, .dk, .uv-menu, .toast, .stw, .lmx, .nb, #view button, #view .vh, #view .tile, #view .qactions, #view .ld, #view .loading, .h5-mod .fdt-h, .ks-modal, .bms-mk-c, .bms-whead, .gf-head, .wd-fab, .xm-fab';
const SKIP = 'script, style, textarea, input, [contenteditable], .lvl-sw, .ai-src, .doc, .zt, .md-body, .wd-pers, .lpt, .q, .opt, .sol, .pod, .ps-line';
const on = () => document.documentElement.dataset.persona === 'marie';
const swap = t => t.replace(/BWL[ -]Max\b/g, 'BWL Marie').replace(/\bMax\b(?!\.)/g, 'Marie').replace(/\bMax’/g, 'Maries').replace(/\bMax'/g, "Marie'");
// Gemerkte Originale: beim Zurückwechseln zu Max wird alles wiederhergestellt (ohne Neuladen)
const orig = new Map(), origA = [];
function fix(root) {
  if (!on() || !root) return;
  const els = root.nodeType === 1 && root.matches?.(SCOPE) ? [root] : [];
  if (root.querySelectorAll) els.push(...root.querySelectorAll(SCOPE));
  if (!els.length && root.nodeType === 1 && !root.closest?.(SCOPE)) return;
  const base = els.length ? els : [root];
  for (const el of base) {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) { if (n.parentElement?.closest(SKIP)) continue; if (/Max/.test(n.nodeValue)) { const v = swap(n.nodeValue); if (v !== n.nodeValue) { if (!orig.has(n)) orig.set(n, n.nodeValue); n.nodeValue = v; } } }
    el.querySelectorAll?.('[aria-label*="Max"], [title*="Max"]').forEach(x => { for (const a of ['aria-label', 'title']) { const v = x.getAttribute(a); if (v && /Max/.test(v)) { origA.push([x, a, v]); x.setAttribute(a, swap(v)); } } });
  }
}
let mo = null, origT = '';
function undo() { mo && mo.disconnect(); mo = null; orig.forEach((v, n) => { if (n.isConnected) n.nodeValue = v; }); orig.clear(); origA.forEach(([x, a, v]) => x.isConnected && x.setAttribute(a, v)); origA.length = 0; if (origT) document.title = origT; }
function start() {
  if (!on()) { mo && mo.disconnect(); mo = null; return; }
  fix(document.body); if (/Max/.test(document.title)) { origT = document.title; document.title = swap(document.title); }
  if (mo) return;
  mo = new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') { const p = m.target.parentElement; if (p && p.closest(SCOPE)) fix(p); } else m.addedNodes.forEach(n => { if (n.nodeType === 1) fix(n.closest?.(SCOPE) ? n : n); else if (n.nodeType === 3 && n.parentElement?.closest(SCOPE)) fix(n.parentElement); }); } });
  mo.observe(document.body, { childList: true, subtree: true, characterData: true });
}
if (document.body) start(); else addEventListener('DOMContentLoaded', start);
addEventListener('bm:persona', e => { if (e.detail === 'marie') start(); else undo(); });
