// BWL-Schach – Figuren (eigene Zeichnungen, ein SVG-Sprite mit Verläufen) und kleine Bretter (Vorschau, Verlauf).
// Klein und ohne Schachregeln: wird auch von der Heute-Karte (duellteaser.js) geladen.
const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
const SOCKEL = '<path d="M24 84h52a4 4 0 0 1 4 4v5H20v-5a4 4 0 0 1 4-4z"/><path d="M31 75h38l4 9H27z"/>';
const BAND = y => `<path d="M35 ${y}h30a3.2 3.2 0 0 1 0 6.4H35a3.2 3.2 0 0 1 0-6.4z"/>`;
const FORM = {
  [P]: `${SOCKEL}<path d="M41 75c1-9 4-16 4-22h10c0 6 3 13 4 22z"/>${BAND(47)}<circle cx="50" cy="31" r="12.5"/><path class="ln" d="M44 27a7 7 0 0 1 5-5"/>`,
  [R]: `${SOCKEL}<path d="M36 75l3-31h22l3 31z"/><path d="M29 15h10v8h6v-8h10v8h6v-8h10v19a6 6 0 0 1-5 6l-3 4H37l-3-4a6 6 0 0 1-5-6z"/><path class="ln" d="M38 55h24M40 64h20"/>`,
  [B]: `${SOCKEL}<path d="M40 75c3-6 5-11 5-17h10c0 6 2 11 5 17z"/>${BAND(51)}<path d="M50 17c11 7 16 17 13 27-1 3-3 6-6 7H43c-3-1-5-4-6-7-3-10 2-20 13-27z"/><circle cx="50" cy="12" r="5"/><path class="ln" d="M56 25l-9 12"/>`,
  [N]: `${SOCKEL}<path d="M33 75c-1-11 3-18 11-24-5 1-10 3-15 1-5-2-6-8-3-12l13-17c1-4 3-7 6-9l3 6c13 1 23 10 26 23 2 11-1 22-5 32z"/><circle class="aug" cx="45" cy="30" r="2.8"/><circle class="aug" cx="29.5" cy="46" r="1.7"/><path class="ln" d="M59 21c6 6 9 15 9 27M53 52c3-2 5-5 6-9"/>`,
  [Q]: `${SOCKEL}<path d="M35 75l2-9h26l2 9z"/>${BAND(60)}<path d="M21 31l10 29h38l10-29-13 14-2-23-8 21-6-24-6 24-8-21-2 23z"/><circle cx="21" cy="28" r="4.6"/><circle cx="34" cy="20" r="4.6"/><circle cx="50" cy="15" r="5"/><circle cx="66" cy="20" r="4.6"/><circle cx="79" cy="28" r="4.6"/>`,
  [K]: `${SOCKEL}<path d="M35 75l2-9h26l2 9z"/>${BAND(60)}<path d="M50 28c-15 0-25 6-23 16 1 6 4 11 7 16h32c3-5 6-10 7-16 2-10-8-16-23-16z"/><path d="M46.5 4h7v6h6v7h-6v9h-7v-9h-6v-7h6z"/><path class="ln" d="M50 30v28M38 40c4 4 8 6 12 6s8-2 12-6"/>`
};
const SPRITE = `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true" id="scf-sprite"><defs>
<linearGradient id="scg-w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#f4f1e8"/><stop offset="1" stop-color="#d9d2bf"/></linearGradient>
<linearGradient id="scg-b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5b625d"/><stop offset=".5" stop-color="#2c312e"/><stop offset="1" stop-color="#121513"/></linearGradient>
${Object.entries(FORM).map(([t, d]) => `<symbol id="scf-${t}" viewBox="0 0 100 100">${d}</symbol>`).join('')}</defs></svg>`;
const CSS = `.scf{display:block;width:100%;height:100%;overflow:visible;stroke-width:3.4;stroke-linejoin:round;stroke-linecap:round}
.scf.w{fill:url(#scg-w);stroke:#1b231f;--ln:#1b231f;--aug:#1b231f;filter:drop-shadow(0 2px 1.5px rgba(10,30,20,.35))}
.scf.b{fill:url(#scg-b);stroke:#060807;--ln:rgba(255,255,255,.5);--aug:#f4f1e8;filter:drop-shadow(0 2px 1.5px rgba(0,0,0,.45))}
.scf .ln{fill:none;stroke:var(--ln);stroke-width:2.6}.scf .aug{fill:var(--aug);stroke:none}
.scm{display:grid;grid-template-columns:repeat(8,1fr);aspect-ratio:1;border-radius:10px;overflow:hidden;box-shadow:0 0 0 3px #1e2b24}
.scm i{position:relative;display:block;background:#f1f3ea}.scm i.d{background:#7da386}.scm i svg{position:absolute;inset:6%;width:88%;height:88%}
.scm i.l{box-shadow:inset 0 0 0 99px rgba(246,214,90,.5)}`;
export function figurenBereit() {
  if (document.getElementById('scf-sprite')) return;
  const d = document.createElement('div'); d.innerHTML = SPRITE; document.body.appendChild(d.firstElementChild);
  const s = document.createElement('style'); s.id = 'scf-css'; s.textContent = CSS; document.head.appendChild(s);
}
// Figur: Code wie im Kern (Typ 1–6, +8 = Schwarz)
export const figSvg = p => `<svg class="scf ${p & 8 ? 'b' : 'w'}" viewBox="0 0 100 100" aria-hidden="true"><use href="#scf-${p & 7}"/></svg>`;
// FEN → 64 Felder (a8 … h1) mit Figurencodes
const ZE = { p: P, n: N, b: B, r: R, q: Q, k: K };
export function fenFelder(fen) {
  const out = []; for (const ch of String(fen || '').split(' ')[0]) { if (ch === '/') continue; if (/\d/.test(ch)) { for (let i = 0; i < +ch; i++) out.push(0); continue; } const t = ZE[ch.toLowerCase()]; out.push(t ? (t | (ch === ch.toLowerCase() ? 8 : 0)) : 0); }
  while (out.length < 64) out.push(0); return out.slice(0, 64);
}
// Kleines Brett (HTML). schwarzUnten: aus Sicht von Schwarz; letzte: [von, nach] als Index 0–63
export function miniBrett(fen, { schwarzUnten = false, letzte = null } = {}) {
  figurenBereit();
  const f = fenFelder(fen); let h = '';
  for (let v = 0; v < 64; v++) { const i = schwarzUnten ? 63 - v : v, r = i >> 3, c = i & 7; const p = f[i]; h += `<i class="${(r + c) % 2 ? 'd' : ''}${letzte && letzte.includes(i) ? ' l' : ''}">${p ? figSvg(p) : ''}</i>`; }
  return `<div class="scm">${h}</div>`;
}
export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
