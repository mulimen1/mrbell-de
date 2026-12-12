// Max' Crew als lebendige Figuren (Bilder von ChatGPT, Ben 11.12.2026): blinzeln, beim Darüberfahren freuen,
// und jede Figur hat ihre eigene kleine Animation, die zu ihr passt. Bilder: tutor/img/crew/<id>(-zu|-froh).webp
// (Augen zu/froh vorab erzeugt). Läuft nur, solange die Figur sichtbar ist (Akku/Scrollen schonen).
// Schnittstelle wie face(): set(stimmung), pulse(stimmung, ms) – Stimmungen: idle, happy, sad, smug, sleep.
const V = '?v=1';
const src = (id, s = '') => `/tutor/img/crew/${id}${s}.webp${V}`;
const BLINK = new Set(['bilanz', 'carla', 'sam', 'mia', 'fiona', 'stefan', 'vince']);   // Will trägt Sonnenbrille

// kleine Zeichnungen für die Spezial-Animationen
const SVG = {
  birne: '<svg viewBox="0 0 24 24"><path d="M12 2.5a6.5 6.5 0 0 0-3.8 11.8c.6.5 1 1.2 1 2V17h5.6v-.7c0-.8.4-1.5 1-2A6.5 6.5 0 0 0 12 2.5z" fill="#ffe066" stroke="#1a181c" stroke-width="1.6"/><path d="M9.5 19.2h5M10.2 21.5h3.6" stroke="#1a181c" stroke-width="1.6" stroke-linecap="round"/></svg>',
  herz: '<svg viewBox="0 0 24 24"><path d="M12 20.5s-7.5-4.6-9.2-9.2C1.6 8 3.6 4.5 7 4.5c2 0 3.4 1.1 5 3 1.6-1.9 3-3 5-3 3.4 0 5.4 3.5 4.2 6.8-1.7 4.6-9.2 9.2-9.2 9.2z" fill="#ff5d9e" stroke="#1a181c" stroke-width="1.4"/></svg>',
  note: '<svg viewBox="0 0 24 24"><path d="M9 18.5V5.5l11-2.5v13" fill="none" stroke="#1a181c" stroke-width="2" stroke-linejoin="round"/><circle cx="6.5" cy="18.5" r="3" fill="#5b8cff" stroke="#1a181c" stroke-width="1.5"/><circle cx="17.5" cy="16" r="3" fill="#5b8cff" stroke="#1a181c" stroke-width="1.5"/></svg>',
  funkel: '<svg viewBox="0 0 24 24"><path d="M12 1.5l2.3 7.2L21.5 12l-7.2 2.3L12 22.5l-2.3-8.2L2.5 12l7.2-3.3z" fill="#ffd23f" stroke="#b8860b" stroke-width=".8"/></svg>',
  dollar: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#22c55e" stroke="#1a181c" stroke-width="1.5"/><path d="M14.8 8.6c-.6-.9-1.6-1.3-2.8-1.3-1.6 0-2.8.8-2.8 2.1 0 3 5.8 1.6 5.8 4.6 0 1.3-1.2 2.2-3 2.2-1.3 0-2.4-.5-3-1.4M12 5.5v13" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/></svg>',
  euro: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#ffd23f" stroke="#1a181c" stroke-width="1.5"/><path d="M15.8 8.3a4.6 4.6 0 1 0 0 7.4M7 10.6h6M7 13.4h6" fill="none" stroke="#7a4a00" stroke-width="1.7" stroke-linecap="round"/></svg>',
  para: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5" fill="#fff" stroke="#1a181c" stroke-width="1.5"/><path d="M14.6 7.6c-.5-.9-1.4-1.4-2.6-1.4-1.6 0-2.6.9-2.6 2 0 2.8 5.4 2.1 5.4 5 0 .9-.6 1.6-1.5 1.9M9.4 16.4c.5.9 1.4 1.4 2.6 1.4 1.6 0 2.6-.9 2.6-2 0-2.8-5.4-2.1-5.4-5 0-.9.6-1.6 1.5-1.9" fill="none" stroke="#1a3aa6" stroke-width="1.6" stroke-linecap="round"/></svg>',
  balken: '<svg viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" rx="5" fill="#fff" stroke="#1a181c" stroke-width="1.5"/><rect class="b1" x="6" y="12" width="3" height="6" rx="1" fill="#5b8cff"/><rect class="b2" x="10.5" y="9" width="3" height="9" rx="1" fill="#22c55e"/><rect class="b3" x="15" y="6" width="3" height="12" rx="1" fill="#f59e0b"/></svg>',
  gedanke: '<svg viewBox="0 0 40 30"><circle cx="5" cy="27" r="2" fill="#fff" stroke="#1a181c" stroke-width="1.2"/><circle cx="10" cy="22" r="3" fill="#fff" stroke="#1a181c" stroke-width="1.2"/><rect x="12" y="1" width="27" height="19" rx="9" fill="#fff" stroke="#1a181c" stroke-width="1.4"/><path d="M17 5.5l7 10M17 15.5l12-10" stroke="#5b3fc4" stroke-width="1.6" stroke-linecap="round"/><path d="M31 8.5l3 0" stroke="#dc2626" stroke-width="1.6" stroke-linecap="round"/></svg>',
  kreide: '<svg viewBox="0 0 24 24"><circle cx="6" cy="14" r="2.2" fill="#fff"/><circle cx="11" cy="10" r="1.6" fill="#fff"/><circle cx="15" cy="15" r="2.6" fill="#fff"/><circle cx="19" cy="9" r="1.4" fill="#fff"/></svg>'
};
// Spezial-Animation je Figur: [Klasse an der Figur, Teilchen [svg, links %, oben %, Größe %, Verzögerung ms]...]
const SPEZ = {
  bilanz: ['geist', [['birne', 66, -2, 24, 0], ['kreide', 22, 78, 18, 150], ['funkel', 80, 8, 10, 350]]],
  will: ['glanz', [['dollar', 78, 18, 15, 100], ['dollar', 12, 30, 12, 420]]],
  carla: ['glanz nick', [['balken', 74, 6, 22, 0]]],
  sam: ['wipp', [['note', 76, 10, 16, 0], ['note', 12, 18, 12, 380], ['note', 82, 34, 10, 700]]],
  mia: ['wipp', [['herz', 72, 8, 16, 0], ['herz', 16, 14, 12, 300], ['herz', 60, -4, 10, 620], ['funkel', 30, 2, 9, 450]]],
  fiona: ['', [['funkel', 26, 52, 10, 0], ['funkel', 72, 52, 10, 260], ['funkel', 48, 80, 10, 520], ['euro', 78, 12, 15, 200]]],
  stefan: ['nick', [['para', 76, 10, 16, 0], ['para', 14, 22, 11, 400]]],
  vince: ['denk', [['gedanke', 62, -6, 34, 0]]]
};
// Sprüche zur Herausforderung (frech, aber nett)
export const SPRUCH = {
  bilanz: ['Soll und Haben – und du hast gleich verloren.', 'Ich habe die Bilanz erfunden. Fast.', 'Aktiva links, Sieg rechts. Bei mir.'],
  will: ['Ich kaufe deine Punkte. Billig.', 'Time is money. Deine läuft ab.', 'Bulle oder Bär? Heute: ich.'],
  carla: ['Ich habe deine Fehlerquote schon budgetiert.', 'Soll-Ist-Vergleich: du hinter mir.', 'Abweichung erkannt: du.'],
  sam: ['Disrupt mich doch.', 'Mein Pitch: ich gewinne.', 'Fail fast – du zuerst.'],
  mia: ['Ich vermarkte meinen Sieg schon mal.', 'Zielgruppe: Verlierer. Also du.', 'Brand Awareness: Mia gewinnt.'],
  fiona: ['Mein Return on Duell: 100 %.', 'Kapitalwert deiner Chancen: negativ.', 'Ich diversifiziere. Du verlierst.'],
  stefan: ['Betriebsprüfung läuft. Du fällst durch.', 'Deine Chancen schreib ich ab – linear auf null.', 'Ich find jede Lücke. Deine sind riesig.', 'Paragraf 1: Ich gewinne. Paragraf 2: siehe Paragraf 1.', 'Ich hab Finanzbeamte weinen sehen. Du bist als Nächstes dran.'],
  vince: ['Angebot und Nachfrage: ich biete Niederlagen.', 'Ceteris paribus gewinne ich.', 'Grenznutzen deines Versuchs: null.']
};

const CSS = `
.cf{position:relative;display:block;aspect-ratio:1;--hop:0}
.cf .cf-k > img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;pointer-events:none;-webkit-user-drag:none;user-select:none}
.cf .cf-zu,.cf .cf-froh{opacity:0}
.cf.zu .cf-zu{opacity:1}.cf.zu .cf-b{opacity:0}
.cf.froh .cf-froh{opacity:1}.cf.froh .cf-b,.cf.froh .cf-zu{opacity:0}
.cf-k{position:absolute;inset:0;transform-origin:50% 92%;transition:transform .35s cubic-bezier(.16,1,.3,1),filter .35s}
.cf.sad .cf-k{transform:translateY(3%) rotate(-4deg);filter:saturate(.7)}
.cf.smug .cf-k{transform:rotate(3deg)}
.cf.wipp .cf-k{animation:cfwipp 1.1s ease-in-out infinite}
.cf.nick.an .cf-k{animation:cfnick 1s ease-in-out}
.cf.denk.an .cf-k{animation:cfdenk 2.4s ease-in-out}
.cf.geist.an .cf-k{animation:cfgeist .8s ease-in-out}
.cf.happy .cf-k,.cf.hover .cf-k{animation:cfjump .7s cubic-bezier(.3,1.6,.5,1)}
@keyframes cfjump{0%{transform:none}30%{transform:translateY(-9%) scale(1.04,.98)}55%{transform:translateY(0) scale(1.03,.96)}75%{transform:translateY(-3%)}100%{transform:none}}
@keyframes cfwipp{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(2deg) translateY(-1.5%)}}
@keyframes cfnick{0%,100%{transform:none}30%{transform:rotate(0) translateY(2.5%)}60%{transform:translateY(-1%)}}
@keyframes cfdenk{0%,100%{transform:none}25%,75%{transform:rotate(-6deg)}}
@keyframes cfgeist{0%,100%{transform:none}20%{transform:rotate(-3deg)}40%{transform:rotate(3deg)}60%{transform:rotate(-2deg)}}
.cf-g{position:absolute;left:var(--gx,33%);top:var(--gy,42%);width:var(--gw,34%);height:var(--gh,18%);overflow:hidden;border-radius:30%;pointer-events:none;mix-blend-mode:screen}
.cf-g::after{content:"";position:absolute;top:-40%;bottom:-40%;width:35%;left:-60%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.95),transparent);transform:skewX(-20deg)}
.cf.an .cf-g::after{animation:cfglanz .9s ease-in-out}
@keyframes cfglanz{to{left:130%}}
.cf-p{position:absolute;pointer-events:none;opacity:0;width:var(--s);left:var(--x);top:var(--y);filter:drop-shadow(0 2px 2px rgba(0,0,0,.25))}
.cf-p svg{display:block;width:100%;height:auto}
.cf.an .cf-p{animation:cfteil 1.9s cubic-bezier(.2,.8,.3,1) var(--d) both}
@keyframes cfteil{0%{opacity:0;transform:translateY(20%) scale(.4) rotate(-10deg)}18%{opacity:1;transform:translateY(0) scale(1.1) rotate(4deg)}30%{transform:scale(1) rotate(0)}75%{opacity:1}100%{opacity:0;transform:translateY(-60%) scale(.9) rotate(8deg)}}
.cf-p .b1,.cf-p .b2,.cf-p .b3{transform-origin:50% 100%;transform-box:fill-box}
.cf.an .cf-p .b1{animation:cfbar .6s .2s both}.cf.an .cf-p .b2{animation:cfbar .6s .35s both}.cf.an .cf-p .b3{animation:cfbar .6s .5s both}
@keyframes cfbar{from{transform:scaleY(.1)}}
.cf-froh-p{position:absolute;inset:0;pointer-events:none}
.cf-froh-p i{position:absolute;left:50%;top:40%;width:9%;aspect-ratio:1;background:#ffd23f;clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%);opacity:0}
.cf.happy .cf-froh-p i,.cf.hover .cf-froh-p i{animation:cfspark .8s ease-out var(--d) both}
@keyframes cfspark{0%{opacity:0;transform:translate(-50%,-50%) scale(.3)}30%{opacity:1}100%{opacity:0;transform:translate(calc(-50% + var(--tx)),calc(-50% + var(--ty))) scale(1.1) rotate(90deg)}}
@media (prefers-reduced-motion:reduce){.cf *{animation:none!important;transition:none!important}}
`;
let cssOn = false;
const css = () => { if (cssOn) return; cssOn = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); };
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
const BRILLE = { will: [33, 43, 36, 18], carla: [33, 43, 35, 17], bilanz: [33, 42, 33, 19] };

// Nur animieren, was zu sehen ist
const sicht = new WeakMap();
let io = null;
const beobachte = (n, f) => { if (!('IntersectionObserver' in window)) { f(true); return; } if (!io) io = new IntersectionObserver(es => es.forEach(e => { const cb = sicht.get(e.target); cb && cb(e.isIntersecting); }), { rootMargin: '60px' }); sicht.set(n, f); io.observe(n); };

export function crewFace(host, id, o = {}) {
  css();
  const klein = !!o.klein;
  host.classList.add('cf'); host.dataset.crew = id; host.replaceChildren();
  const k = el('div', 'cf-k');
  const b = el('img', 'cf-b'); b.src = src(id); b.alt = ''; b.decoding = 'async'; b.draggable = false; k.append(b);
  if (BLINK.has(id)) for (const [c, s] of [['cf-zu', '-zu'], ['cf-froh', '-froh']]) { const i = el('img', c); i.src = src(id, s); i.alt = ''; i.decoding = 'async'; i.loading = klein ? 'lazy' : 'eager'; i.draggable = false; k.append(i); }
  if (BRILLE[id]) { const g = el('span', 'cf-g'); const [x, y, w, hh] = BRILLE[id]; g.style.cssText = `--gx:${x}%;--gy:${y}%;--gw:${w}%;--gh:${hh}%`; k.append(g); }
  host.append(k);
  const fr = el('span', 'cf-froh-p'); [[-38, -30], [36, -34], [-44, 8], [42, 4], [0, -46]].forEach(([tx, ty], i) => { const s = el('i'); s.style.cssText = `--tx:${tx}%;--ty:${ty}%;--d:${i * 50}ms`; fr.append(s); }); host.append(fr);
  const sp = SPEZ[id] || ['', []];
  if (!klein) sp[1].forEach(([n, x, y, s, d]) => { const p = el('span', 'cf-p', SVG[n]); p.style.cssText = `--x:${x}%;--y:${y}%;--s:${s}%;--d:${d}ms`; host.append(p); });
  if (!klein && sp[0]) sp[0].split(' ').forEach(c => c && c !== 'wipp' && host.classList.add(c));
  let mood = 'idle', sichtbar = false, tB = 0, tS = 0, tP = 0, hover = false;
  const malen = () => {
    host.classList.remove('happy', 'sad', 'smug', 'zu', 'froh');
    const augen = BLINK.has(id);   // Will hat keine Augen-Bilder (Sonnenbrille)
    if ((mood === 'happy' || hover) && augen) host.classList.add('froh'); if (mood === 'happy') host.classList.add('happy');
    if (mood === 'sad') host.classList.add('sad'); if (mood === 'smug') host.classList.add('smug');
    if (mood === 'sleep' && augen) host.classList.add('zu');
    host.classList.toggle('wipp', !klein && sp[0].includes('wipp') && sichtbar && mood !== 'sad' && mood !== 'sleep');
  };
  // Blinzeln: alle 2,5–6 s kurz die Augen zu (manchmal doppelt)
  const blinzeln = () => {
    clearTimeout(tB); if (!sichtbar || !BLINK.has(id) || reduce()) return;
    tB = setTimeout(() => {
      if (document.hidden || mood === 'happy' || mood === 'sleep' || hover) return blinzeln();
      host.classList.add('zu'); setTimeout(() => { host.classList.remove('zu'); if (Math.random() < .25) setTimeout(() => { host.classList.add('zu'); setTimeout(() => host.classList.remove('zu'), 110); }, 160); blinzeln(); }, 120);
    }, 2500 + Math.random() * 3500);
  };
  // eigene Animation alle 5–10 s
  const spezial = () => {
    clearTimeout(tS); if (klein || !sichtbar || reduce()) return;
    tS = setTimeout(() => { if (!document.hidden && mood !== 'sad' && mood !== 'sleep') { host.classList.remove('an'); void host.offsetWidth; host.classList.add('an'); setTimeout(() => host.classList.remove('an'), 2300); } spezial(); }, (o.sofort ? 1200 : 5000) + Math.random() * 5000);
    o.sofort = false;
  };
  beobachte(host, v => { sichtbar = v; malen(); if (v) { blinzeln(); spezial(); } else { clearTimeout(tB); clearTimeout(tS); } });
  if (!klein && !o.still) {
    const ziel = o.hoverEl || host;
    ziel.addEventListener('pointerenter', () => { hover = true; host.classList.add('hover'); malen(); });
    ziel.addEventListener('pointerleave', () => { hover = false; host.classList.remove('hover'); malen(); });
  }
  const api = {
    set(m) { mood = m || 'idle'; malen(); return api; },
    pulse(m, ms = 1200) { const alt = mood; api.set(m); clearTimeout(tP); tP = setTimeout(() => api.set(alt === m ? 'idle' : alt), ms); return api; },
    spezial() { host.classList.remove('an'); void host.offsetWidth; host.classList.add('an'); setTimeout(() => host.classList.remove('an'), 2300); },
    el: host
  };
  malen();
  return api;
}
