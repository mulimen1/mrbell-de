// BWL Max: runder Kopf mit blondem Mittelscheitel und dunkelgrünem Quarter-Zip-Kragen.
// Blinzelt, schaut dem Cursor nach. Zustände: idle, think, happy, sad, talk, smug, sleep.
// Kopf, Augen, Mund und Kragen sind Vektor (in jeder Größe scharf), die Haare ein hochaufgelöstes Bild.
// Der Kragen liegt hinter dem Kopf: Der Kopf bewegt sich wie immer, die Schultern gehen leicht mit.
import { ACCENTS } from './theme.js';
const NS = 'http://www.w3.org/2000/svg';
const faces = new Set();
// Haare einmal vorladen und dekodieren, damit jeder Kopf sofort mit Frisur erscheint
const HAIR_SRC = '/tutor/img/max-hair.webp?v=2';
const HAIR_IMG = new Image(); HAIR_IMG.src = HAIR_SRC;
const COLLAR_SRC = '/tutor/img/max-collar.webp?v=5';
const COLLAR_IMG = new Image(); COLLAR_IMG.src = COLLAR_SRC;
// Weihnachten: Max trägt vom 1. Dezember bis 6. Januar eine Weihnachtsmütze (danach automatisch wieder ohne)
export const XMAS = () => { try { if (/[?&]xmas=0/.test(location.search)) return false; if (/[?&]xmas=1/.test(location.search)) return true; } catch (e) {} const d = new Date(), m = d.getMonth(); return m === 11 || (m === 0 && d.getDate() <= 6); };
const HAT_SRC = '/tutor/img/max-xmas-hat.webp?v=1';
try { if (XMAS() && !('mxhead' in document.documentElement.dataset)) document.documentElement.dataset.mxhead = localStorage.getItem('tutor.look.off') === '1' ? 'none' : 'santa'; } catch (e) {}
const HAT = [215, 75, 600, -10];
if (XMAS()) { const hi = new Image(); hi.src = HAT_SRC; }
// Max' Kleiderschrank (mit Ticket): Zubehör als Vektor, jedes Teil in seinem Platz (Kopf, Augen, Hals).
// Alle Teile liegen in jedem Kopf, sichtbar wird per CSS nur, was <html data-mx…> (bzw. bei der Vorschau der Kopf selbst) sagt.
export const ACC = {
  head: {
    santa: () => `<image href="${HAT_SRC}" x="${HAT[0]}" y="${HAT[1]}" width="${HAT[2]}" height="${HAT[2] * 514 / 800}" transform="rotate(${HAT[3]} 512 300)"/>`,
    krone: u => `<g transform="rotate(-9 512 200)"><path d="M370 268 L348 134 L432 204 L512 100 L592 204 L676 134 L654 268 Z" fill="url(#fzgold${u})" stroke="#7a4b0c" stroke-width="9" stroke-linejoin="round"/><path d="M366 244 L658 244" stroke="#7a4b0c" stroke-width="7" opacity=".55"/><circle cx="348" cy="128" r="15" fill="#ffd84d" stroke="#7a4b0c" stroke-width="6"/><circle cx="512" cy="92" r="17" fill="#ffd84d" stroke="#7a4b0c" stroke-width="6"/><circle cx="676" cy="128" r="15" fill="#ffd84d" stroke="#7a4b0c" stroke-width="6"/><circle cx="512" cy="212" r="19" fill="#e0314b" stroke="#6d0f1c" stroke-width="6"/><circle cx="428" cy="226" r="12" fill="#2f7be0" stroke="#123b73" stroke-width="5"/><circle cx="596" cy="226" r="12" fill="#2fbf71" stroke="#0f5a33" stroke-width="5"/><path d="M392 170 L404 236" stroke="#fff6c9" stroke-width="7" stroke-linecap="round" opacity=".7"/></g>`,
    kopfhoerer: () => `<path d="M246 500 C238 196 786 196 778 500" fill="none" stroke="#17171c" stroke-width="40" stroke-linecap="round"/><path d="M262 470 C262 226 762 226 762 470" fill="none" stroke="#3a3a44" stroke-width="10" stroke-linecap="round" opacity=".8"/><rect x="200" y="404" width="96" height="178" rx="44" fill="#1d1d23" stroke="#0a0a0c" stroke-width="8"/><rect x="728" y="404" width="96" height="178" rx="44" fill="#1d1d23" stroke="#0a0a0c" stroke-width="8"/><rect x="214" y="430" width="22" height="126" rx="11" fill="#f2701d"/><rect x="788" y="430" width="22" height="126" rx="11" fill="#f2701d"/>`,
    muetze: () => `<path d="M256 352 C250 128 774 128 768 352 Z" fill="#c2452d" stroke="#3a120a" stroke-width="10" stroke-linejoin="round"/><path d="M330 312 C340 220 372 172 400 156 M424 316 C428 220 446 162 462 146 M512 316 L512 136 M600 316 C596 220 578 162 562 146 M694 312 C684 220 652 172 624 156" fill="none" stroke="#8f2a17" stroke-width="7" stroke-linecap="round" opacity=".7"/><rect x="236" y="304" width="552" height="88" rx="40" fill="#e0573b" stroke="#3a120a" stroke-width="10"/><path d="M290 326 L290 370 M350 326 L350 370 M410 326 L410 370 M470 326 L470 370 M530 326 L530 370 M590 326 L590 370 M650 326 L650 370 M710 326 L710 370" stroke="#a8361f" stroke-width="7" stroke-linecap="round"/><circle cx="512" cy="132" r="44" fill="#fff4ea" stroke="#3a120a" stroke-width="9"/>`
  },
  eyes: {
    brille: () => `<g fill="rgba(255,255,255,.14)" stroke="#121212" stroke-width="15" stroke-linejoin="round"><rect x="358" y="454" width="116" height="126" rx="34"/><rect x="552" y="454" width="116" height="126" rx="34"/></g><path d="M474 506 Q513 484 552 506" fill="none" stroke="#121212" stroke-width="13" stroke-linecap="round"/><path d="M358 498 L292 480 M668 498 L734 480" stroke="#121212" stroke-width="13" stroke-linecap="round"/><path d="M380 476 L404 470" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".55"/>`,
    sonnenbrille: () => `<path d="M346 470 Q346 452 366 452 L470 452 Q488 452 486 472 Q480 544 432 568 Q392 584 366 556 Q346 532 346 470 Z" fill="#111" stroke="#050505" stroke-width="10" stroke-linejoin="round"/><path d="M680 470 Q680 452 660 452 L556 452 Q538 452 540 472 Q546 544 594 568 Q634 584 660 556 Q680 532 680 470 Z" fill="#111" stroke="#050505" stroke-width="10" stroke-linejoin="round"/><path d="M486 476 Q513 462 540 476" fill="none" stroke="#050505" stroke-width="13" stroke-linecap="round"/><path d="M346 474 L288 460 M680 474 L738 460" stroke="#050505" stroke-width="12" stroke-linecap="round"/><path d="M372 478 L420 478 M372 498 L396 498 M572 478 L620 478 M572 498 L596 498" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".5"/>`
  },
  beard: {
    bart: () => `<g class="fz-bart"><path d="M276 506 C262 640 318 806 420 868 C470 900 554 900 604 868 C706 806 762 640 748 506 C724 568 690 606 650 622 C622 676 566 700 512 700 C458 700 402 676 374 622 C334 606 300 568 276 506 Z" fill="#fbfbfb" stroke="#1a1a1a" stroke-width="10" stroke-linejoin="round"/><path d="M330 640 C350 700 380 740 420 770 M694 640 C674 700 644 740 604 770 M440 760 C460 800 490 820 512 826 C534 820 564 800 584 760 M372 720 C392 770 420 800 450 820 M652 720 C632 770 604 800 574 820" fill="none" stroke="#c9ced6" stroke-width="8" stroke-linecap="round"/><path transform="translate(0 -22)" d="M512 606 C484 576 420 576 396 614 C424 636 478 634 512 612 C546 634 600 636 628 614 C604 576 540 576 512 606 Z" fill="#fbfbfb" stroke="#1a1a1a" stroke-width="9" stroke-linejoin="round"/></g>`
  },
  neck: {
    fliege: () => `<g stroke="#2a0a12" stroke-width="9" stroke-linejoin="round"><path d="M512 768 L438 730 Q426 768 438 806 Z" fill="#c8243e"/><path d="M512 768 L586 730 Q598 768 586 806 Z" fill="#c8243e"/><rect x="494" y="748" width="36" height="40" rx="12" fill="#a01a31"/></g><path d="M450 748 L470 760 M574 748 L554 760" stroke="#ff8fa0" stroke-width="6" stroke-linecap="round" opacity=".6"/>`,
    kette: u => `<path d="M372 742 Q512 846 652 742" fill="none" stroke="url(#fzgold${u})" stroke-width="16" stroke-linecap="round" stroke-dasharray="2 20"/><path d="M372 742 Q512 846 652 742" fill="none" stroke="#7a4b0c" stroke-width="4" opacity=".5"/><circle cx="512" cy="824" r="36" fill="url(#fzgold${u})" stroke="#7a4b0c" stroke-width="7"/><text x="512" y="838" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="44" fill="#7a4b0c">€</text>`
  }
};
// Einen einzelnen Kopf anziehen (Vorschau im Kleiderschrank), ohne die anderen Köpfe zu ändern
export function dressFace(el, id) {
  el.dataset.outfit = id || 'std';
  const C = outfitColors(id || 'std');
  el.querySelectorAll('.fz-collar [data-mz]').forEach(x => { const i = +x.dataset.mz - 1; x.style.setProperty(MZ_PROP[i], C[i]); });
}
export const HAIRS = { blond: null, braun: [-6, 1.15, .56, 0], schwarz: [0, .25, .3, 0], kupfer: [-18, 1.5, .85, 0], platin: [0, .15, 1.1, .06], pink: [-75, 1.4, 1, 0], blau: [185, 1.2, .85, 0], mint: [120, .9, .95, 0] };
const ACC_SVG = u => `<defs><linearGradient id="fzgold${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe27a"/><stop offset=".55" stop-color="#f4b53a"/><stop offset="1" stop-color="#c98516"/></linearGradient></defs><g class="fz-acc">` +
  Object.entries(ACC).map(([slot, o]) => Object.entries(o).map(([id, f]) => `<g class="fz-a fz-a-${slot}-${id}">${f(u)}</g>`).join('')).join('') + '</g>';
(function accCss() {
  if (typeof document === 'undefined') return;
  let c = '.face .fz-a { display: none; }\n';
  for (const [slot, o] of Object.entries(ACC)) for (const id of Object.keys(o)) c += `html[data-mx${slot}="${id}"] .face:not(.wd-own) .fz-a-${slot}-${id}, .face.wd-own[data-mx${slot}="${id}"] .fz-a-${slot}-${id} { display: inline; }\n`;
  for (const id of ['kobalt', 'aubergine', 'graphit', 'bordeaux', 'cognac', 'oliv', 'gruen', 'petrol', 'std']) c += `html[data-nv] .face.wd-own[data-outfit="${id}"] .fz-collar image { filter: url(#fzo-${id}) !important; }\n`;
  c += 'html[data-nv] .face.wd-own[data-outfit="navy"] .fz-collar image { filter: none !important; }\n';
  for (const id of Object.keys(HAIRS)) if (HAIRS[id]) c += `html[data-mxhair="${id}"] .face:not(.wd-own):not(.fz-marie) .fz-hair, .face.wd-own[data-mxhair="${id}"] .fz-hair { filter: url(#fzh-${id}); }\n`;
  const st = document.createElement('style'); st.textContent = c; document.head.appendChild(st);
})();
let UID = 0; const UIDP = Math.random().toString(36).slice(2, 6);   // eindeutige IDs, auch wenn face.js doppelt geladen ist
// Max zieht an, was du als Farbe wählst: Pullover-Töne aus Farbton/Sättigung der Akzentfarbe, Helligkeit wie beim grünen Original.
// Farben stehen direkt an den SVG-Elementen (keine CSS-Variablen – Safari malt Verläufe sonst nicht neu).
const GREEN = ['#356e52', '#285840', '#1f4834', '#2e6349', '#214a36', '#12291e', '#122c1f', '#4d916f', '#0c1f16'];
const OUT_L = [32, 25, 20, 28.5, 21, 11.6, 12, 43, 8.4];
const MZ_PROP = ['stop-color', 'stop-color', 'stop-color', 'stop-color', 'stop-color', 'stop-color', 'fill', 'stroke', 'stroke'];
function hsl(hex) {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2;
  let hh = 0; if (d) hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [Math.round(hh * 60 + 360) % 360, d ? d / (1 - Math.abs(2 * l - 1)) * 100 : 0];
}
export function outfitColors(id) {
  if (!id || id === 'gruen') return GREEN;
  if (id === 'gelb') return OUT_L.map((l, i) => `hsl(56, ${i === 7 ? 70 : 88}%, ${Math.min(62, l + 18)}%)`);   // ekliges Gelb (Creator-Sketch)
  const a = ACCENTS.find(x => x[0] === (id === 'std' ? '' : id)); if (!a) return GREEN;
  let [hu, sa] = a[0] ? hsl(a[3]) : [220, 7];
  sa = Math.min(sa, 55);
  return OUT_L.map((l, i) => `hsl(${hu}, ${Math.round(sa * (i === 7 ? .8 : 1))}%, ${l}%)`);
}
const curOutfit = () => { const H = document.documentElement; return H.dataset.outfit || (H.dataset.accent || 'std'); };
// Umziehen: alle Max-Köpfe auf der Seite bekommen den neuen Pulli
export function setOutfit(id) {
  id = document.documentElement.dataset.mxtop || id || 'std'; document.documentElement.dataset.outfit = id;
  const C = outfitColors(id);
  document.querySelectorAll('.face:not(.wd-own) .fz-collar [data-mz]').forEach(el => { const i = +el.dataset.mz - 1; el.style.setProperty(MZ_PROP[i], C[i]); });
}
let HAIR_READY = false;
let pointer = null;
addEventListener('pointermove', e => { pointer = { x: e.clientX, y: e.clientY, t: performance.now() }; }, { passive: true });
// Eine Minute gar nichts (keine Maus, keine Taste, kein Scrollen) – dann schläft Max ein. Jede Bewegung weckt ihn.
let lastInput = Date.now(), asleep = false;
export const isAsleep = () => asleep;
const wake = () => { lastInput = Date.now(); if (!asleep) return; asleep = false; faces.forEach(f => { if (f.sleepy && f.state === 'sleep') { f.set('idle'); f.blink(true); } }); };
for (const ev of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll']) addEventListener(ev, wake, { passive: true, capture: true });
setInterval(() => {
  if (asleep || document.hidden || Date.now() - lastInput < 60e3) return;
  asleep = true; faces.forEach(f => { if (f.sleepy && f.el.isConnected && f.state === 'idle') f.set('sleep'); });
}, 2000);

export function face(el, opts = {}) {
  const f = new Face(el, opts);
  faces.add(f);
  return f;
}

class Face {
  constructor(el, { follow = true, sleepy = false, who = 'max' } = {}) {
    this.el = el; el.__face = this; this.follow = follow; this.state = 'idle'; this.sleepy = sleepy; this.who = who;
    el.classList.add('face'); if (who === 'marie') el.classList.add('fz-marie');
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '140 110 750 790');
    const u = 'm' + UIDP + (++UID);
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'width:100%;height:100%;overflow:visible;display:block';
    const marie = who === 'marie';
    svg.innerHTML = (marie ? MARIE_TOP(u) + MARIE_BACK(u) : COLLAR(u)) + `
      <g class="fz-body">
        <ellipse class="fz-head" cx="512" cy="492" rx="262" ry="257"/>
        <g class="fz-look">
          <g class="fz-brows"><path class="fz-brow l" d="M378 452 Q414 432 452 444"/><path class="fz-brow r" d="M574 444 Q612 432 648 452"/></g>
          <g class="fz-eyes">
            <rect class="fz-eye" x="388" y="474" width="55" height="89" rx="27.5"/>
            <rect class="fz-eye" x="583" y="474" width="55" height="89" rx="27.5"/>
            <path class="fz-happy" d="M388 528 Q415.5 482 443 528 M583 528 Q610.5 482 638 528"/>
            ${marie ? '<path class="fz-lash" d="M390 494 Q370 482 360 462 M396 482 Q386 464 384 446 M636 494 Q656 482 666 462 M630 482 Q640 464 642 446"/>' : ''}
          </g>
          <circle class="fz-cheek" cx="360" cy="600" r="24"/><circle class="fz-cheek" cx="666" cy="600" r="24"/>
          ${marie ? '<path class="fz-mbrow" d="M380 436 Q412 410 450 422 M576 422 Q614 410 646 436"/><path class="fz-lips m-idle" d="M466 612 Q489 600 512 610 Q535 600 558 612 Q536 648 512 648 Q488 648 466 612 Z"/><path class="fz-lipline m-idle" d="M470 614 Q512 628 554 614"/>' : '<path class="fz-mouth m-idle" d="M456 613 Q512 650 568 613"/>'}
          <path class="fz-mouth m-happy" d="M450 604 Q512 680 574 604 Z"/>
          <path class="fz-mouth m-sad" d="M466 632 Q512 606 558 632"/>
          <path class="fz-mouth m-think" d="M470 624 Q512 624 556 618"/>
          <ellipse class="fz-talk" cx="512" cy="622" rx="30" ry="18"/>
        </g>
        ${marie ? MARIE_FRONT(u) : `<image class="fz-hair" href="${HAIR_SRC}" x="162" y="131" width="709" height="399" preserveAspectRatio="none"/>`}
        ${marie ? '' : ACC_SVG(u)}
        <g class="fz-dots"><circle cx="812" cy="158" r="22"/><circle cx="858" cy="112" r="16"/><circle cx="894" cy="74" r="11"/></g>
      </g>` + (marie ? '' : '<circle class="fz-ring-t" cx="512" cy="505" r="400"/><circle class="fz-ring" cx="512" cy="505" r="400" pathLength="100"/>');
    el.replaceChildren(svg);
    this.look = svg.querySelector('.fz-look');
    this.eyes = svg.querySelector('.fz-eyes');
    this.body = svg.querySelector('.fz-body');
    this.hair = svg.querySelector('.fz-hair');
    this.collar = svg.querySelector('.fz-collar');
    // Kopf erst zeigen, wenn die Haare da sind – nie ein kahler Max
    if (!HAIR_READY && HAIR_IMG.complete && HAIR_IMG.naturalWidth) HAIR_READY = true;
    if (!HAIR_READY && !marie) {
      svg.style.opacity = '0'; const t0 = performance.now();
      let shown = false;
      const show = () => { if (shown) return; shown = true; HAIR_READY = true; if (performance.now() - t0 > 60) svg.style.transition = 'opacity .18s ease'; svg.style.opacity = ''; };
      this.hair.addEventListener('load', show, { once: true });
      setTimeout(show, 1800);
    }
    el.dataset.state = 'idle';
    this.lx = 0; this.ly = 0; this.tx = 0; this.ty = 0;
    this.idleLook = { x: 0, y: 0, until: 0 };
    this.scheduleBlink();
    // Groß oder klein? Klein (Knopf, Seitenleiste): Augenbraue immer oben. Groß: nur in Momenten (flick)
    const sz = () => { const big = (el.offsetWidth || 0) >= 64; el.classList.toggle('fz-big', big); };
    // Beim Öffnen/Bereichswechsel keine Augenbraue – erst wenn Max schon eine Weile da ist
    el.classList.add('fz-calm'); setTimeout(() => el.classList.remove('fz-calm'), 4000);
    try { new ResizeObserver(sz).observe(el); } catch (e) {}
    requestAnimationFrame(sz);
    this.scheduleFlick();
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }
  // Augenbraue kurz hochziehen (nur beim großen Max sichtbar – der kleine hat sie immer oben)
  flick(ms = 1100) {
    if (!this.el.isConnected) return;
    this.el.classList.add('fz-flick'); clearTimeout(this.flickOff);
    this.flickOff = setTimeout(() => this.el.classList.remove('fz-flick'), ms);
  }
  scheduleFlick() {
    clearTimeout(this.flickT);
    this.flickT = setTimeout(() => {
      if (!this.el.isConnected) return;   // Gesicht entfernt: aufhören
      if (this.state === 'idle' && !document.hidden) this.flick();
      this.scheduleFlick();
    }, 10000 + Math.random() * 10000);
  }
  set(state) {
    if (this.state === state) return;
    const was = this.state;
    if (state === 'idle' && (was === 'think' || was === 'talk')) setTimeout(() => this.flick(1200), 150);   // Antwort fertig
    this.state = state;
    this.el.dataset.state = state;
    if (state === 'sleep') this.zz();
    else if (was === 'sleep') { const z = this.el.querySelector(':scope > .fz-zz'); if (z) { z.classList.add('out'); setTimeout(() => z.remove(), 400); } }
    if (state === 'happy') {
      this.body.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-26px)' }, { transform: 'translateY(0)' }], { duration: 440, easing: 'cubic-bezier(.16,1,.3,1)' });
      this.collar.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-11px)' }, { transform: 'translateY(1.5px)' }, { transform: 'translateY(0)' }], { duration: 520, delay: 40, easing: 'cubic-bezier(.16,1,.3,1)' });
    }
    if (state === 'sad') {
      this.body.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-4deg)' }, { transform: 'rotate(0)' }], { duration: 800, easing: 'ease-in-out' });
      this.collar.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(6px)' }, { transform: 'translateY(0)' }], { duration: 900, easing: 'ease-in-out' });
    }
    if (state === 'smug') {
      this.hair.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-10px)' }, { transform: 'translateY(0)' }], { duration: 520, easing: 'ease-in-out' });
      this.collar.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-7px)' }, { transform: 'translateY(0)' }], { duration: 560, delay: 60, easing: 'ease-in-out' });
    }
  }
  // Schlaf-Zs, die nach oben schweben
  zz() {
    if (this.el.querySelector(':scope > .fz-zz')) return;
    if (getComputedStyle(this.el).position === 'static') this.el.style.position = 'relative';
    const z = document.createElement('div'); z.className = 'fz-zz'; z.setAttribute('aria-hidden', 'true');
    z.style.fontSize = Math.max(10, Math.round((this.el.offsetWidth || 40) * .22)) + 'px';
    z.innerHTML = '<span>z</span><span>z</span><span>Z</span>';
    this.el.appendChild(z);
  }
  pulse(state, ms = 1600) { this.set(state); clearTimeout(this._pt); this._pt = setTimeout(() => this.set('idle'), ms); }
  // Blick kurz in eine Richtung zwingen (z. B. beim Fliegen: dahin, wo er hinfliegt)
  lookAt(x, y, ms = 900) { this.forced = { x: Math.max(-46, Math.min(46, x)), y: Math.max(-26, Math.min(26, y)), until: performance.now() + ms }; }
  blink(double) {
    if (!this.eyes?.isConnected) return;
    const kf = [{ transform: 'scaleY(1)' }, { transform: 'scaleY(.08)' }, { transform: 'scaleY(1)' }];
    const a = this.eyes.animate(kf, { duration: 150, easing: 'ease-in-out' });
    if (double) a.onfinish = () => setTimeout(() => this.eyes?.isConnected && this.eyes.animate(kf, { duration: 140 }), 120);
  }
  scheduleBlink() {
    clearTimeout(this._bt);
    this._bt = setTimeout(() => {
      if (!this.el.isConnected) { faces.delete(this); return; }
      if (this.state !== 'happy' && this.state !== 'sleep') this.blink(Math.random() < .22);
      if (this.state === 'idle' && Math.random() < .12) this.pulse('smug', 1400);
      this.scheduleBlink();
    }, 2600 + Math.random() * 3600);
  }
  loop(t) {
    if (!this.el.isConnected) { faces.delete(this); clearTimeout(this._bt); return; }
    let r = null;
    if (this.state === 'sleep') { this.tx = 0; this.ty = 14; }
    else if (this.forced && t < this.forced.until) { this.tx = this.forced.x; this.ty = this.forced.y; }
    else if (this.state === 'think') { this.tx = 22; this.ty = -22; }
    else if (this.follow && pointer && t - pointer.t < 4000 && (r = (this._r && t - this._rt < 350) ? this._r : (this._rt = t, this._r = this.el.getBoundingClientRect())).width) {   // Rechteck nur alle 350 ms messen – sonst erzwingt jeder Kopf in jedem Bild ein Layout (Ruckeln beim Fliegen)   // Position nur messen, wenn Max dem Zeiger folgt (sonst erzwingt jedes Bild ein Layout)
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const dx = pointer.x - cx, dy = pointer.y - cy, d = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, d / 400);
      this.tx = dx / d * 30 * k; this.ty = dy / d * 22 * k;
    } else {
      if (t > this.idleLook.until) {
        this.idleLook = Math.random() < .55 ? { x: 0, y: 0, until: t + 2000 + Math.random() * 3000 } : { x: (Math.random() - .5) * 46, y: (Math.random() - .5) * 20, until: t + 900 + Math.random() * 1500 };
      }
      this.tx = this.idleLook.x; this.ty = this.idleLook.y;
    }
    this.lx += (this.tx - this.lx) * .12; this.ly += (this.ty - this.ly) * .12;
    const a1 = `translate(${this.lx.toFixed(1)} ${this.ly.toFixed(1)})`, a2 = `translate(${(this.lx * .25).toFixed(1)} ${(this.ly * .15).toFixed(1)})`;
    if (a1 !== this._a1) { this._a1 = a1; this.look.setAttribute('transform', a1); }   // nur schreiben, wenn sich was ändert
    if (a2 !== this._a2) { this._a2 = a2; this.hair.setAttribute('transform', a2); }
    requestAnimationFrame(this.loop);
  }
}

const css = `
.face svg .fz-head { fill: #f5f5f5; stroke: var(--fz-line, #0a0a0a); stroke-width: 15; }
/* Schatten unterm Kinn: trennt Kopf und Hemd – im dunklen Modus (Kopf ohne Rand) kräftiger */
.face svg .fzc-shade { opacity: .2; }
:root[data-theme="dark"] .face svg .fzc-shade, .icx .face svg .fzc-shade, .kg .face svg .fzc-shade, .wl .face svg .fzc-shade { opacity: .5; }
:root[data-theme="dark"] .on-inv .face svg .fzc-shade, :root .tile.dark .face svg .fzc-shade { opacity: .2; }
.face svg .fz-collar { transform-box: fill-box; transform-origin: 50% 100%; }
.face svg .fz-eye { fill: #0a0a0a; transition: opacity .2s; }
.face svg .fz-lash { fill: none; stroke: #0a0a0a; stroke-width: 11; stroke-linecap: round; transition: opacity .2s; }
.face[data-state="happy"] svg .fz-lash { opacity: 0; }
.face svg .fz-mbrow { fill: none; stroke: #3b1d0f; stroke-width: 12; stroke-linecap: round; transform-box: fill-box; transform-origin: center; transition: transform .3s cubic-bezier(.16,1,.3,1); }
.face svg .fz-lips { fill: #c75b6e; stroke: #7e2a3a; stroke-width: 6; stroke-linejoin: round; transition: opacity .2s; }
.face svg .fz-lipline { fill: none; stroke: #7e2a3a; stroke-width: 5; stroke-linecap: round; transition: opacity .2s; }
.face[data-state]:not([data-state="idle"]):not([data-state="sleep"]) svg .fz-lips, .face[data-state]:not([data-state="idle"]):not([data-state="sleep"]) svg .fz-lipline { opacity: 0; }
.fz-marie svg .m-happy { fill: #7a2232; stroke: #7e2a3a; }
.fz-marie svg .fz-talk { fill: #6e1f2c; stroke: #c75b6e; stroke-width: 7; }
.fz-marie svg .fz-cheek { fill: #e89aa6; }
.fz-marie[data-state="happy"] svg .fz-mbrow { transform: translateY(-8px); }
.fz-marie[data-state="sad"] svg .fz-mbrow { transform: translateY(6px) scaleY(-.6); }
.fz-marie[data-state="think"] svg .fz-mbrow { transform: translateY(-5px) rotate(-4deg); }
.fz-marie svg .fz-brow { display: none; }
.face svg .fz-eyes { transform-box: fill-box; transform-origin: center; }
.face svg .fz-brow { fill: none; stroke: #0a0a0a; stroke-width: 16; stroke-linecap: round; opacity: 0; transition: opacity .25s, transform .3s cubic-bezier(.16,1,.3,1); transform-box: fill-box; transform-origin: center; }
.face svg .fz-happy { fill: none; stroke: #0a0a0a; stroke-width: 22; stroke-linecap: round; opacity: 0; transition: opacity .2s; }
.face svg .fz-mouth { fill: none; stroke: #0a0a0a; stroke-width: 15; stroke-linecap: round; transition: opacity .2s; opacity: 0; }
.face svg .m-happy { fill: #0a0a0a; stroke-linejoin: round; }
.face svg .m-idle { opacity: 1; }
.face svg .fz-talk { fill: #0a0a0a; opacity: 0; transform-box: fill-box; transform-origin: center; }
.face svg .fz-cheek { fill: #0a0a0a; opacity: 0; transition: opacity .3s; }
.face svg .fz-dots circle { fill: var(--ink); opacity: 0; }
.face svg .fz-body { transform-box: fill-box; transform-origin: 50% 90%; }
.face[data-state="happy"] svg .fz-eye { opacity: 0; }
.face[data-state="happy"] svg .fz-happy { opacity: 1; }
.face[data-state="happy"] svg .fz-cheek { opacity: .2; }
.face[data-state="happy"] svg .m-idle, .face[data-state="sad"] svg .m-idle, .face[data-state="think"] svg .m-idle, .face[data-state="talk"] svg .m-idle { opacity: 0; }
.face[data-state="happy"] svg .m-happy, .face[data-state="sad"] svg .m-sad, .face[data-state="think"] svg .m-think { opacity: 1; }
.face[data-state="sad"] svg .fz-brow { opacity: 1; }
.face[data-state="sad"] svg .fz-brow.l { transform: rotate(-12deg) translateY(8px); }
.face[data-state="sad"] svg .fz-brow.r { transform: rotate(12deg) translateY(8px); }
.face[data-state="smug"] svg .fz-brow.r { opacity: 1; transform: translateY(-12px) rotate(-8deg); }
/* Max-Markenzeichen: rechte Augenbraue immer leicht hochgezogen (wie im Icon) – außer bei traurig, nachdenklich, schlafend */
.face:not(.fz-marie):not(.fz-big):is([data-state="idle"], [data-state="talk"], [data-state="happy"], :not([data-state])) svg .fz-brow.r { opacity: 1; transform: translateY(-12px) rotate(-8deg); }
/* Großer Max (ab 64 px): Augenbraue nur in Momenten – Begrüßung, Antwort fertig, Freude, ab und zu zwischendurch */
.face.fz-big:not(.fz-marie):not(.fz-calm):is(.fz-flick, [data-state="happy"]):is([data-state="idle"], [data-state="talk"], [data-state="happy"]) svg .fz-brow.r { opacity: 1; transform: translateY(-12px) rotate(-8deg); }
.face[data-state="think"] svg .fz-brow.r { opacity: 1; transform: translateY(-8px); }
/* Max arbeitet (erstellt/denkt): ruhiger, gut sichtbarer Ring, der sich um ihn dreht – nur beim großen Max */
.face svg .fz-ring, .face svg .fz-ring-t { fill: none; stroke-width: 16; opacity: 0; transition: opacity .3s ease; pointer-events: none; }
.face svg .fz-ring-t { stroke: #2f6fd6; }
.face svg .fz-ring { stroke: #2f6fd6; stroke-linecap: round; stroke-dasharray: 24 76; transform-box: fill-box; transform-origin: center; }
.face.fz-big[data-state="think"] svg .fz-ring-t { opacity: .12; }
.face.fz-big[data-state="think"] svg .fz-ring { opacity: .9; animation: fzring 1.15s linear infinite; }
@keyframes fzring { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .face.fz-big[data-state="think"] svg .fz-ring { animation-duration: 3s; } }
.face[data-state="think"] svg .fz-dots circle { animation: fzdot 1.2s infinite; }
.face[data-state="think"] svg .fz-dots circle:nth-child(2) { animation-delay: .2s; }
.face[data-state="think"] svg .fz-dots circle:nth-child(3) { animation-delay: .4s; }
.face[data-state="talk"] svg .fz-talk { opacity: 1; animation: fztalk .32s ease-in-out infinite alternate; }
/* Schlafen: Augen zu, leichtes Atmen, Zs steigen auf */
.face[data-state="sleep"] svg .fz-eyes { transform: scaleY(.1); transition: transform .5s ease; }
.face svg .fz-eyes { transition: transform .25s ease; }
.face[data-state="sleep"] svg .fz-body { animation: fzbreath 3.4s ease-in-out infinite; }
.face[data-state="sleep"] svg .fz-collar { animation: fzshoulder 3.4s ease-in-out infinite; }
.fz-zz { position: absolute; right: -26%; top: -22%; width: 44%; height: 70%; pointer-events: none; font: 700 1em/1 var(--sans, sans-serif); color: var(--ink); }
.fz-zz span { position: absolute; left: 0; bottom: 0; opacity: 0; animation: fzz 2.7s ease-in infinite; }
.fz-zz span:nth-child(2) { animation-delay: .9s; font-size: .8em; } .fz-zz span:nth-child(3) { animation-delay: 1.8s; font-size: 1.15em; }
.fz-zz.out { opacity: 0; transition: opacity .35s ease; }
@keyframes fzz { 0% { opacity: 0; transform: translate(0, 0) rotate(-8deg); } 15% { opacity: .9; } 100% { opacity: 0; transform: translate(1.6em, -2.6em) rotate(12deg); } }
@keyframes fzbreath { 50% { transform: rotate(3deg) translateY(8px); } }
@keyframes fzshoulder { 50% { transform: translateY(4px); } }
@media (prefers-reduced-motion: reduce) { .fz-zz span, .face[data-state="sleep"] svg .fz-body, .face[data-state="sleep"] svg .fz-collar { animation: none !important; } .fz-zz span:last-child { opacity: .8; } }
@keyframes fzdot { 0%, 100% { opacity: .15; } 50% { opacity: 1; } }
@keyframes fztalk { from { transform: scaleY(.35); } to { transform: scaleY(1.15); } }
`;
const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);

// Dunkelgrüne Quarter-Zip als Vektor (scharfe Kanten); das Hemd im Ausschnitt kommt 1:1 aus dem Original-Logo.
// Liegt hinter dem Kopf; Teile, die nur bei Bewegung sichtbar werden (Hals), sind mitgezeichnet.
function COLLAR(u) {
  if (document.documentElement.dataset.nv) return COLLAR_SHIRT(u);
  const C = outfitColors(curOutfit());
  return `<g class="fz-collar">
<defs>
<linearGradient id="fzu${u}" gradientUnits="userSpaceOnUse" x1="0" y1="680" x2="0" y2="840"><stop offset="0" data-mz="1" style="stop-color:${C[0]}"/><stop offset=".55" data-mz="2" style="stop-color:${C[1]}"/><stop offset="1" data-mz="3" style="stop-color:${C[2]}"/></linearGradient>
<radialGradient id="fzl${u}" gradientUnits="userSpaceOnUse" cx="512" cy="790" r="235" fx="512" fy="770"><stop offset="0" data-mz="4" style="stop-color:${C[3]}"/><stop offset=".62" data-mz="5" style="stop-color:${C[4]}"/><stop offset="1" data-mz="6" style="stop-color:${C[5]}"/></radialGradient>
<linearGradient id="fzs${u}" gradientUnits="userSpaceOnUse" x1="0" y1="720" x2="0" y2="840"><stop offset="0" stop-color="#f3f6fa"/><stop offset="1" stop-color="#d6e2ef"/></linearGradient>
<linearGradient id="fzn${u}" gradientUnits="userSpaceOnUse" x1="0" y1="740" x2="0" y2="800"><stop offset="0" stop-color="#e9ecf0"/><stop offset="1" stop-color="#fdfdfe"/></linearGradient>
<linearGradient id="fzz${u}" gradientUnits="userSpaceOnUse" x1="503" y1="0" x2="521" y2="0"><stop offset="0" stop-color="#f6f7f8"/><stop offset=".45" stop-color="#d3d6d9"/><stop offset="1" stop-color="#8d9298"/></linearGradient>
<clipPath id="fzk${u}"><path d="M362 640 L662 640 L660 700 L512 852 L364 700 Z"/></clipPath>
</defs>
<path data-mz="7" style="fill:${C[6]}" d="M346 684 C420 652 604 652 678 684 L652 702 C590 682 434 682 372 702 Z"/>
<path fill="url(#fzn${u})" d="M362 640 L662 640 L660 700 L512 852 L364 700 Z"/>
<clipPath id="fzv${u}"><path d="M362 640 L662 640 L660 700 L512 846 L364 700 Z"/></clipPath><image clip-path="url(#fzv${u})" href="${COLLAR_SRC}" x="296.5" y="609.83" width="431.8" height="289.92" preserveAspectRatio="none"/>

<path fill="url(#fzu${u})" d="M512 838 C507.8 833.5 497 820.8 487 811 C477 801.2 463.5 789.2 452 779 C440.5 768.8 428.3 759.5 418 750 C407.7 740.5 398.8 731.5 390 722 C381.2 712.5 369.2 697.8 365 693 L348 678 Q340 680 327 689 C325.7 693.7 321.5 707.5 319 717 C316.5 726.5 313.6 737.7 312 746 C310.4 754.3 309.3 760.8 309.5 767 C309.7 773.2 309.4 776.5 313 783 C316.6 789.5 322.3 797.5 331 806 C339.7 814.5 353.3 825.8 365 834 C376.7 842.2 389.2 849 401 855 C412.8 861 424.2 865.7 436 870 C447.8 874.3 459.3 878.2 472 881 C484.7 883.8 505.3 886 512 887 C518.7 886 539.3 883.8 552 881 C564.7 878.2 576.2 874.3 588 870 C599.8 865.7 611.2 861 623 855 C634.8 849 647.3 842.2 659 834 C670.7 825.8 684.3 814.5 693 806 C701.7 797.5 707.4 789.5 711 783 C714.6 776.5 714.3 773.2 714.5 767 C714.7 760.8 713.6 754.3 712 746 C710.4 737.7 707.5 726.5 705 717 C702.5 707.5 698.3 693.7 697 689 Q684 680 676 678 L659 693 C654.8 697.8 642.8 712.5 634 722 C625.2 731.5 616.3 740.5 606 750 C595.7 759.5 583.5 768.8 572 779 C560.5 789.2 547 801.2 537 811 C527 820.8 516.2 833.5 512 838 Z"/>
<path fill="url(#fzl${u})" d="M313.5 766 C313.4 765.8 323.2 764.2 333 765 C342.8 765.8 356.5 768.5 368 771 C379.5 773.5 390.5 776.2 402 780 C413.5 783.8 425.5 789 437 794 C448.5 799 461 804.7 471 810 C481 815.3 490.3 821.5 497 826 C503.7 830.5 508.7 835.2 511 837 C511.3 837 512.7 837 513 837 C515.3 835.2 520.3 830.5 527 826 C533.7 821.5 543 815.3 553 810 C563 804.7 575.5 799 587 794 C598.5 789 610.5 783.8 622 780 C633.5 776.2 644.5 773.5 656 771 C667.5 768.5 681.2 765.8 691 765 C700.8 764.2 710.6 765.8 714.5 766 C713.9 769.7 714.6 776.5 711 783 C707.4 789.5 701.7 797.5 693 806 C684.3 814.5 670.7 825.8 659 834 C647.3 842.2 634.8 849 623 855 C611.2 861 599.8 865.7 588 870 C576.2 874.3 564.7 878.2 552 881 C539.3 883.8 518.7 886 512 887 C505.3 886 484.7 883.8 472 881 C459.3 878.2 447.8 874.3 436 870 C424.2 865.7 412.8 861 401 855 C389.2 849 376.7 842.2 365 834 C353.3 825.8 339.7 814.5 331 806 C322.3 797.5 316.6 789.5 313 783 C309.4 776.5 310.1 769.7 309.5 767 Z"/>
<path fill="none" stroke="#0b111a" stroke-width="9" opacity=".32" stroke-linecap="round" transform="translate(0 5)" d="M313.5 766 C313.4 765.8 323.2 764.2 333 765 C342.8 765.8 356.5 768.5 368 771 C379.5 773.5 390.5 776.2 402 780 C413.5 783.8 425.5 789 437 794 C448.5 799 461 804.7 471 810 C481 815.3 490.3 821.5 497 826 C503.7 830.5 508.7 835.2 511 837 M710.5 766 C710.6 765.8 700.8 764.2 691 765 C681.2 765.8 667.5 768.5 656 771 C644.5 773.5 633.5 776.2 622 780 C610.5 783.8 598.5 789 587 794 C575.5 799 563 804.7 553 810 C543 815.3 533.7 821.5 527 826 C520.3 830.5 515.3 835.2 513 837"/>
<path fill="none" data-mz="8" style="stroke:${C[7]}" stroke-width="3" opacity=".55" stroke-linecap="round" d="M331 700 C323 724 316 748 314 760 M693 700 C701 724 708 748 710 760"/>
<path fill="none" data-mz="9" style="stroke:${C[8]}" stroke-width="5" stroke-linejoin="round" d="M512 838 C507.8 833.5 497 820.8 487 811 C477 801.2 463.5 789.2 452 779 C440.5 768.8 428.3 759.5 418 750 C407.7 740.5 398.8 731.5 390 722 C381.2 712.5 369.2 697.8 365 693 L348 678 Q340 680 327 689 C325.7 693.7 321.5 707.5 319 717 C316.5 726.5 313.6 737.7 312 746 C310.4 754.3 309.3 760.8 309.5 767 C309.7 773.2 309.4 776.5 313 783 C316.6 789.5 322.3 797.5 331 806 C339.7 814.5 353.3 825.8 365 834 C376.7 842.2 389.2 849 401 855 C412.8 861 424.2 865.7 436 870 C447.8 874.3 459.3 878.2 472 881 C484.7 883.8 505.3 886 512 887 C518.7 886 539.3 883.8 552 881 C564.7 878.2 576.2 874.3 588 870 C599.8 865.7 611.2 861 623 855 C634.8 849 647.3 842.2 659 834 C670.7 825.8 684.3 814.5 693 806 C701.7 797.5 707.4 789.5 711 783 C714.6 776.5 714.3 773.2 714.5 767 C714.7 760.8 713.6 754.3 712 746 C710.4 737.7 707.5 726.5 705 717 C702.5 707.5 698.3 693.7 697 689 Q684 680 676 678 L659 693 C654.8 697.8 642.8 712.5 634 722 C625.2 731.5 616.3 740.5 606 750 C595.7 759.5 583.5 768.8 572 779 C560.5 789.2 547 801.2 537 811 C527 820.8 516.2 833.5 512 838 Z"/>
<g fill="none" stroke-linecap="round"><path data-mz="9" style="stroke:${C[8]}" stroke-width="6.4" d="M313.5 766 C313.4 765.8 323.2 764.2 333 765 C342.8 765.8 356.5 768.5 368 771 C379.5 773.5 390.5 776.2 402 780 C413.5 783.8 425.5 789 437 794 C448.5 799 461 804.7 471 810 C481 815.3 490.3 821.5 497 826 C503.7 830.5 508.7 835.2 511 837 M710.5 766 C710.6 765.8 700.8 764.2 691 765 C681.2 765.8 667.5 768.5 656 771 C644.5 773.5 633.5 776.2 622 780 C610.5 783.8 598.5 789 587 794 C575.5 799 563 804.7 553 810 C543 815.3 533.7 821.5 527 826 C520.3 830.5 515.3 835.2 513 837"/><path stroke="#a2a8af" stroke-width="3.6" d="M313.5 766 C313.4 765.8 323.2 764.2 333 765 C342.8 765.8 356.5 768.5 368 771 C379.5 773.5 390.5 776.2 402 780 C413.5 783.8 425.5 789 437 794 C448.5 799 461 804.7 471 810 C481 815.3 490.3 821.5 497 826 C503.7 830.5 508.7 835.2 511 837 M710.5 766 C710.6 765.8 700.8 764.2 691 765 C681.2 765.8 667.5 768.5 656 771 C644.5 773.5 633.5 776.2 622 780 C610.5 783.8 598.5 789 587 794 C575.5 799 563 804.7 553 810 C543 815.3 533.7 821.5 527 826 C520.3 830.5 515.3 835.2 513 837"/><path stroke="#f1f3f5" stroke-width="1.2" transform="translate(0 -.8)" d="M313.5 766 C313.4 765.8 323.2 764.2 333 765 C342.8 765.8 356.5 768.5 368 771 C379.5 773.5 390.5 776.2 402 780 C413.5 783.8 425.5 789 437 794 C448.5 799 461 804.7 471 810 C481 815.3 490.3 821.5 497 826 C503.7 830.5 508.7 835.2 511 837 M710.5 766 C710.6 765.8 700.8 764.2 691 765 C681.2 765.8 667.5 768.5 656 771 C644.5 773.5 633.5 776.2 622 780 C610.5 783.8 598.5 789 587 794 C575.5 799 563 804.7 553 810 C543 815.3 533.7 821.5 527 826 C520.3 830.5 515.3 835.2 513 837"/><path stroke="#c6cbd1" stroke-width="5.6" stroke-linecap="butt" stroke-dasharray="1.7 1.9" d="M471 810 C475.3 812.7 490.3 821.5 497 826 C503.7 830.5 508.7 835.2 511 837 M553 810 C548.7 812.7 533.7 821.5 527 826 C520.3 830.5 515.3 835.2 513 837"/></g>
<g fill="url(#fzz${u})" stroke="#474c54" stroke-width="2"><path d="M498.5 828.5 C498.5 825.8 500.8 824 503.5 824 L520.5 824 C523.2 824 525.5 825.8 525.5 828.5 L523 846 C522.6 848.8 520.4 850.4 517.6 850.4 L506.4 850.4 C503.6 850.4 501.4 848.8 501 846 Z"/><rect x="500.5" y="845" width="23" height="31" rx="6"/></g>
<rect fill="#3a3e45" x="506" y="864" width="12" height="6.5" rx="2.2"/>
<path stroke="#fff" stroke-width="2" opacity=".75" stroke-linecap="round" d="M504.6 851 L504.6 859"/>
</g>`;
}


// Testdesign (nur Bens Konto, data-nv): hellblaues Hemd statt Quarter-Zip – Kragen, Knopfleiste, oberster Knopf offen
const SHIRT_OUTER_UNUSED = 'M348 678 Q340 680 327 689 C325.7 693.7 321.5 707.5 319 717 C316.5 726.5 313.6 737.7 312 746 C310.4 754.3 309.3 760.8 309.5 767 C309.7 773.2 309.4 776.5 313 783 C316.6 789.5 322.3 797.5 331 806 C339.7 814.5 353.3 825.8 365 834 C376.7 842.2 389.2 849 401 855 C412.8 861 424.2 865.7 436 870 C447.8 874.3 459.3 878.2 472 881 C484.7 883.8 505.3 886 512 887 C518.7 886 539.3 883.8 552 881 C564.7 878.2 576.2 874.3 588 870 C599.8 865.7 611.2 861 623 855 C634.8 849 647.3 842.2 659 834 C670.7 825.8 684.3 814.5 693 806 C701.7 797.5 707.4 789.5 711 783 C714.6 776.5 714.3 773.2 714.5 767 C714.7 760.8 713.6 754.3 712 746 C710.4 737.7 707.5 726.5 705 717 C702.5 707.5 698.3 693.7 697 689 Q684 680 676 678 Z';
function COLLAR_SHIRT(u) {
  // Hemd aus Bens Vorlage (ChatGPT, freigestellt); der gezeichnete Kopf liegt darüber
  return `<g class="fz-collar"><path fill="#f5f5f5" d="M372 640 L652 640 L640 700 L512 820 L384 700 Z"/><image href="/tutor/img/max-shirt.webp?v=7" x="251.4" y="622.5" width="523.7" height="257.8" preserveAspectRatio="none"/></g>`;
}
// Farbwechsel mit Show (rausfliegen, umziehen, Spruch)
import('./dress.js').catch(() => {});

// ---------- Marie: gleiche Kopfform und Art wie Max – eigene Züge (Brauen, Wimpern, Lippen), lange kastanienbraune Wellen, Camel-Blazer, goldene Creolen ----------
const HAIR_LINE = '#2a140a';
function MARIE_BACK(u) {
  return `<g class="fz-mback">
<defs><linearGradient id="mhb${u}" x1="0" y1="200" x2="0" y2="900" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#83462a"/><stop offset=".5" stop-color="#65331d"/><stop offset="1" stop-color="#3e1d10"/></linearGradient></defs>
<path fill="url(#mhb${u})" stroke="${HAIR_LINE}" stroke-width="11" stroke-linejoin="round" d="M512 188 C300 188 186 330 192 520 C196 600 178 660 186 720 C190 790 168 832 172 880 L214 856 L238 900 L270 866 L306 898 L332 862 C348 858 360 850 356 836 C336 790 328 720 334 640 L690 640 C696 720 688 790 668 836 C664 850 676 858 692 862 L718 898 L754 866 L786 900 L810 856 L852 880 C856 832 834 790 838 720 C846 660 828 600 832 520 C838 330 724 188 512 188 Z"/>
<g fill="none" stroke-linecap="round">
<path stroke="#2a1309" stroke-width="7" opacity=".55" d="M232 560 C220 630 236 690 222 760 C214 806 222 846 238 880 M270 640 C262 710 276 770 268 830 M300 700 C296 760 304 810 300 860 M792 560 C804 630 788 690 802 760 C810 806 802 846 786 880 M754 640 C762 710 748 770 756 830 M724 700 C728 760 720 810 724 860"/>
<path stroke="#a9653f" stroke-width="7" opacity=".55" d="M212 600 C204 660 216 720 206 790 M248 600 C242 660 252 720 246 780 M812 600 C820 660 808 720 818 790 M776 600 C782 660 772 720 778 780"/>
</g></g>`;
}
function MARIE_FRONT(u) {
  return `<g class="fz-hair fz-mfront">
<defs><linearGradient id="mhf${u}" x1="0" y1="200" x2="0" y2="620" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#95532f"/><stop offset=".55" stop-color="#733d22"/><stop offset="1" stop-color="#592c19"/></linearGradient></defs>
<path fill="url(#mhf${u})" stroke="${HAIR_LINE}" stroke-width="11" stroke-linejoin="round" d="M598 206 C420 196 250 262 226 470 C218 540 226 600 246 652 C254 590 270 532 300 486 C340 424 410 384 476 352 C530 326 576 298 604 262 C640 306 698 338 744 382 C770 408 786 452 792 510 C812 336 742 214 598 206 Z"/>
<g fill="none" stroke-linecap="round">
<path stroke="#2e1509" stroke-width="7" opacity=".55" d="M598 270 C540 318 450 350 380 390 C330 420 296 470 274 540 M604 266 C640 316 700 350 746 392 C770 420 784 460 790 500 M540 230 C450 246 344 296 290 376 C268 410 254 450 246 500 M660 232 C700 256 738 290 762 330"/>
<path stroke="#a96640" stroke-width="8" opacity=".6" d="M556 240 C470 250 380 290 330 344 M646 244 C690 266 726 300 748 340"/>
<path stroke="#dba077" stroke-width="4.5" opacity=".55" d="M540 256 C480 264 420 290 384 320 M654 262 C684 278 708 300 724 324"/>
</g>
<g fill="none" stroke="#d6a441" stroke-width="9"><circle cx="252" cy="636" r="22"/><circle cx="772" cy="636" r="22"/></g>
<g fill="none" stroke="#f6dc8e" stroke-width="3.5" opacity=".95"><path d="M237 624 a22 22 0 0 1 15 -10"/><path d="M757 624 a22 22 0 0 1 15 -10"/></g>
</g>`;
}
function MARIE_TOP(u) {
  return `<g class="fz-collar fz-mtop">
<defs>
<linearGradient id="mbz${u}" x1="0" y1="690" x2="0" y2="900" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#d6a96f"/><stop offset=".6" stop-color="#bb8852"/><stop offset="1" stop-color="#9b6a38"/></linearGradient>
<linearGradient id="mts${u}" x1="0" y1="740" x2="0" y2="900" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#2a2e35"/><stop offset="1" stop-color="#14171c"/></linearGradient>
</defs>
<path fill="#eef0f3" d="M440 680 L584 680 L580 790 L444 790 Z"/>
<path fill="url(#mts${u})" stroke="#0b111a" stroke-width="5" d="M372 742 C430 790 594 790 652 742 L708 900 L316 900 Z"/>
<path fill="none" stroke="#3d434d" stroke-width="3" opacity=".8" d="M404 768 C470 806 554 806 620 768"/>
<path fill="url(#mbz${u})" stroke="#3a2412" stroke-width="5" stroke-linejoin="round" d="M300 900 C298 810 318 748 368 712 L404 744 L392 790 L452 900 Z"/>
<path fill="url(#mbz${u})" stroke="#3a2412" stroke-width="5" stroke-linejoin="round" d="M724 900 C726 810 706 748 656 712 L620 744 L632 790 L572 900 Z"/>
<path fill="none" stroke="#7a5228" stroke-width="4" opacity=".7" d="M404 744 L440 830 M620 744 L584 830"/>
<path fill="none" stroke="#ecc995" stroke-width="3" opacity=".6" d="M372 724 C340 760 326 820 324 890 M652 724 C684 760 698 820 700 890"/>
<path fill="none" stroke="#d6a441" stroke-width="4" d="M446 786 Q512 840 578 786"/>
<circle cx="512" cy="826" r="8" fill="#e8bb57" stroke="#9a7426" stroke-width="2.5"/>
</g>`;
}

// Max zieht sich mit der Farbe um (neues Design): SVG-Filter für den Pullover. CSS-Filterfunktionen wie hue-rotate()
// greifen in Safari nicht auf SVG-Elementen – url(#…) auf einen SVG-Filter schon. app.css wählt per data-accent.
(function outfitFilters() {
  if (typeof document === 'undefined' || document.getElementById('fzo-defs')) return;
  const F = { kobalt: [28, .9, .92], aubergine: [58, .85, .85], graphit: [113, .85, .9], bordeaux: [150, 1.25, .72], cognac: [178, 1.1, .9], oliv: [-128, .75, .8], gruen: [-72, .8, .82], petrol: [-30, .85, .85] };
  const lin = (sl, ic = 0) => ['R', 'G', 'B'].map(c => `<feFunc${c} type="linear" slope="${sl}" intercept="${ic}"/>`).join('');
  let d = Object.entries(F).map(([k, [hr, sa, br]]) => `<filter id="fzo-${k}" color-interpolation-filters="sRGB"><feColorMatrix type="hueRotate" values="${hr}"/><feColorMatrix type="saturate" values="${sa}"/><feComponentTransfer>${lin(br)}</feComponentTransfer></filter>`).join('');
  d += Object.entries(HAIRS).filter(([, v]) => v).map(([k, [hr, sa, sl, ic]]) => `<filter id="fzh-${k}" color-interpolation-filters="sRGB"><feColorMatrix type="hueRotate" values="${hr}"/><feColorMatrix type="saturate" values="${sa}"/><feComponentTransfer>${lin(sl, ic)}</feComponentTransfer></filter>`).join('');
  d += `<filter id="fzo-std" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer>${lin(.54, -.1)}</feComponentTransfer></filter>`;
  const put = () => { if (!document.body) return setTimeout(put, 30); if (document.getElementById('fzo-defs')) return; const w = document.createElement('div'); w.innerHTML = `<svg id="fzo-defs" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true" focusable="false"><defs>${d}</defs></svg>`; document.body.appendChild(w.firstChild); };
  put();
})();
