// Große Karte für „Heute“, Lernen und die Duell-Seite: das Tagesduell ist das Hauptding (Ben, 11.12.2026).
// Links: wer heute herausfordert (Max' Crew, Stärke in Sternen), Preis = Dreh am Automaten, Knopf ins Duell.
// Darunter kleiner: Kommilitonen herausfordern (BWL-Quiz / aus dem eigenen Skript) und laufende Duelle („Du bist dran gegen …“).
// Rechts: deine Figur gegen den Herausforderer, Serie, Siege, offene Drehs.
import { h, ico, ls } from './util.js';
import { L } from './i18n.js';
import { call, store, remember, mergeFromAccount, figFace, myFigNow, eigenFrei, pro } from './duellkern.js';
import { tagesGegner, tagesStatus, heuteGespielt, openTagesquiz, SLOT_SVG } from './fdt.js';

const CSS = `
.dt{position:relative;overflow:hidden;contain:layout paint style;display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:26px;padding:30px 32px;border-radius:30px;color:#fff;background:radial-gradient(120% 120% at 80% 0%,#8b6cff 0%,#5636d6 42%,#24146a 100%);box-shadow:0 30px 60px -38px rgba(40,20,120,.75);isolation:isolate}
.dt::after{content:"";position:absolute;right:-120px;bottom:-160px;width:420px;height:420px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,214,90,.28),transparent);pointer-events:none;z-index:-1}
.ub-du{margin-bottom:16px}
.dt-l{display:grid;gap:14px;align-content:start;min-width:0}
.dt-eye{display:flex;align-items:center;gap:8px;font:600 11.5px/1 var(--mono,ui-monospace,monospace);letter-spacing:.16em;text-transform:uppercase;color:rgba(255,255,255,.82)}
.dt-eye .ico{width:15px;height:15px}
.dt-new{padding:4px 8px;border-radius:999px;background:#ffd23f;color:#3b1600;font:800 10.5px/1 var(--sans);letter-spacing:.06em}
.dt-h{margin:0;font:900 clamp(38px,5vw,58px)/.92 var(--sans);letter-spacing:-.055em;color:#fff}
.dt-h em{font-style:normal;background:linear-gradient(100deg,#ffe066,#ffa62b);-webkit-background-clip:text;background-clip:text;color:transparent}
.dt-who{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;font:600 15px/1.35 var(--sans);color:rgba(255,255,255,.9)}
.dt-who b{font-weight:850;color:#fff}
.dt-str{display:inline-flex;align-items:center;gap:7px;padding:5px 10px;border-radius:999px;background:rgba(0,0,0,.22);font:750 12px/1 var(--sans)}
.dt-str span{display:inline-flex;gap:2px}
.dt-str i{width:12px;height:12px;background:rgba(255,255,255,.3);-webkit-mask:var(--star) center/contain no-repeat;mask:var(--star) center/contain no-repeat}
.dt-str i.on{background:#ffd23f}
.dt{--star:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z'/%3E%3C/svg%3E")}
.dt-p{margin:0;max-width:48ch;font:550 15px/1.5 var(--sans);color:rgba(255,255,255,.86)}
.dt-pz{display:flex;align-items:center;gap:12px;padding:8px 16px 8px 8px;border-radius:18px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.2);font:700 14px/1.3 var(--sans);justify-self:start}
.dt-pz svg{width:42px;height:42px;flex:none}
.dt-cta{display:flex;flex-wrap:wrap;align-items:center;gap:12px 18px;margin-top:2px}
.dt-go{position:relative;display:inline-flex;align-items:center;gap:12px;height:62px;padding:0 28px 0 10px;border:0;border-radius:999px;cursor:pointer;color:#2b1a00;background:linear-gradient(110deg,#f7c948,#f59e0b);font:850 18px/1 var(--sans);letter-spacing:-.01em;box-shadow:0 18px 30px -14px rgba(245,158,11,.9),inset 0 -3px 0 rgba(0,0,0,.1);transition:transform .15s,filter .15s;text-decoration:none}
.dt-go:hover{transform:translateY(-2px) scale(1.01);filter:brightness(1.04)}
.dt-go > i{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.55)}
.dt-go > i .ico{width:22px;height:22px}
.dt-go > .ico{width:20px;height:20px}
.dt-go.ghost{color:#fff;background:rgba(255,255,255,.14);box-shadow:none;border:1px solid rgba(255,255,255,.3)}
.dt-go.ghost > i{background:rgba(255,255,255,.18)}
.dt-go.hot::after{content:"";position:absolute;inset:-6px;border-radius:999px;border:3px solid rgba(255,210,63,.55);animation:dtpulse 2.2s ease-in-out infinite;pointer-events:none}
@keyframes dtpulse{0%,100%{opacity:0;transform:scale(.96)}50%{opacity:1;transform:scale(1)}}
.dt-stat{font:650 13.5px/1.35 var(--sans);color:rgba(255,255,255,.85)}
.dt-fr{display:grid;gap:10px;margin-top:6px;padding-top:16px;border-top:1px solid rgba(255,255,255,.16)}
.dt-frh{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 12px;font:750 13.5px/1.3 var(--sans);color:rgba(255,255,255,.88)}
.dt-frb{display:flex;flex-wrap:wrap;gap:8px}
.dt-m{display:inline-flex;align-items:center;gap:9px;padding:8px 14px 8px 8px;border:0;border-radius:14px;background:#fff;color:#1d1442;font:750 13.5px/1.2 var(--sans);text-align:left;cursor:pointer;text-decoration:none;box-shadow:0 12px 22px -16px rgba(10,0,40,.8);transition:transform .15s}
.dt-m:hover{transform:translateY(-2px)}
.dt-m > i{display:grid;place-items:center;width:30px;height:30px;flex:none;border-radius:10px;color:#fff;background:linear-gradient(135deg,var(--c2),var(--c))}
.dt-m > i .ico{width:16px;height:16px}
.dt-m small{font:650 11.5px/1 var(--sans);color:#6b6488}
.dt-m.turn{background:#ffd23f;color:#3b1600}
.dt-m.turn small{color:#6a4300}
.dt-modes{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.dt-mb{position:relative;overflow:hidden;display:grid;grid-template-columns:auto 1fr;align-items:center;gap:4px 12px;padding:14px 16px;border:0;border-radius:20px;background:#fff;color:#1d1442;text-align:left;font:inherit;cursor:pointer;box-shadow:0 16px 28px -20px rgba(10,0,40,.8);transition:transform .15s}
.dt-mb:hover{transform:translateY(-3px)}
.dt-mb > i{grid-row:span 2;display:grid;place-items:center;width:44px;height:44px;border-radius:14px;color:#fff;background:linear-gradient(135deg,var(--c2),var(--c))}
.dt-mb > i .ico{width:22px;height:22px}
.dt-mb b{font:800 16px/1.15 var(--sans)}
.dt-mb small{font:600 12.5px/1.3 var(--sans);color:#5b5478}
.dt-tag{grid-column:1 / -1;justify-self:start;margin-top:6px;padding:5px 10px;border-radius:999px;font:800 11.5px/1 var(--sans);background:#dcfce7;color:#15803d}
.dt-tag.used{background:#fff1e6;color:#c2410c}.dt-tag.pro{background:#ede9fe;color:#5b3fc4}
.dt-gh{display:grid;place-items:center;border-radius:50%;background:rgba(255,255,255,.1);border:3px dashed rgba(255,255,255,.45);font:900 48px/1 var(--sans);color:rgba(255,255,255,.85)}
.dt-all{display:inline-flex;align-items:center;gap:6px;color:#fff;font:750 13.5px/1 var(--sans);text-decoration:none;opacity:.9}
.dt-all:hover{opacity:1;text-decoration:underline}
.dt-all .ico{width:14px;height:14px}
.dt-r{display:grid;gap:14px;align-content:start;min-width:0}
.dt-ar{position:relative;display:grid;grid-template-columns:1fr auto 1fr;align-items:end;gap:6px;padding:16px 10px 10px;border-radius:24px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16)}
.dt-sti{display:grid;justify-items:center;gap:6px;min-width:0}
.dt-f{position:relative;width:clamp(100px,11.5vw,136px);aspect-ratio:1}
.dt-f.fz-marie{margin-bottom:8px}
.dt-sti b{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:5px 12px;border-radius:999px;background:rgba(255,255,255,.16);font:800 13px/1.1 var(--sans)}
.dt-sti.me b{background:#fff;color:#3b22a8}
.dt-vs{align-self:center;display:flex;align-items:center;justify-content:center;width:50px;height:50px;margin-bottom:26px;border-radius:50%;background:linear-gradient(160deg,#ffe066,#ff9a1f);color:#3b1600;font:900 19px/1 var(--sans);border:3px solid rgba(255,255,255,.85);box-shadow:0 10px 22px -10px rgba(255,140,0,.9)}
.dt-k{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.dt-k > *{display:grid;gap:4px;padding:12px;border-radius:18px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.16);color:#fff;text-decoration:none;font:inherit;text-align:left}
.dt-k strong{font:900 26px/1 var(--sans);letter-spacing:-.04em;font-variant-numeric:tabular-nums}
.dt-k small{font:650 12px/1.2 var(--sans);color:rgba(255,255,255,.78)}
.dt-k .hot{background:#ffd23f;border-color:#ffd23f;color:#3b1600;cursor:pointer}
.dt-k .hot small{color:#5a3300}
@media (max-width:860px){
  .dt{grid-template-columns:1fr;padding:22px 18px;gap:14px;border-radius:26px}
  .dt-l,.dt-r{display:contents}
  .dt-eye{order:1}.dt-h{order:2;margin-top:-8px}.dt-who{order:3}.dt-ar{order:4}.dt-p{order:5}.dt-pz{order:6}.dt-modes{order:6}.dt-cta{order:7}.dt-k{order:8}.dt-fr{order:9}
  .dt-mb{grid-template-columns:1fr;justify-items:start;padding:14px;gap:6px}.dt-mb > i{grid-row:auto;width:40px;height:40px}
  .dt-h{font-size:42px}
  .dt-go{width:100%;justify-content:center;height:58px;font-size:17px}
  .dt-cta{justify-content:center}
  .dt-f{width:88px}
  .dt-vs{width:42px;height:42px;font-size:16px;margin-bottom:22px}
  .dt-k strong{font-size:22px}
  .dt-pz{justify-self:stretch}
  .dt-frb{display:grid;grid-template-columns:1fr 1fr}
  .dt-m.turn{grid-column:1 / -1}
  .dt-m{padding-right:10px}
}
@media (prefers-reduced-motion:reduce){.dt-go.hot::after{animation:none}.dt-m,.dt-go{transition:none}}
.sck{position:relative;overflow:hidden;isolation:isolate;display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,.75fr);gap:26px;align-items:center;padding:28px 32px;border-radius:28px;background:var(--panel);color:var(--ink);border:1.5px solid rgba(47,107,79,.34);box-shadow:0 26px 50px -30px rgba(25,75,50,.6),0 3px 0 rgba(47,107,79,.07);text-decoration:none}
.sck::before{content:"";position:absolute;inset:0;z-index:-1;opacity:.6;background-image:linear-gradient(rgba(36,74,54,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(36,74,54,.05) 1px,transparent 1px);background-size:44px 44px;-webkit-mask-image:linear-gradient(100deg,transparent 30%,#000 85%);mask-image:linear-gradient(100deg,transparent 30%,#000 85%)}
.sck-e{display:inline-flex;align-items:center;gap:8px;font:700 11.5px/1 var(--mono,ui-monospace,monospace);letter-spacing:.16em;text-transform:uppercase;color:#2f6b4f}
.sck-e .ico{width:15px;height:15px}
.sck-neu{padding:4px 8px;border-radius:999px;background:#ffd23f;color:#3b1600;font:800 10.5px/1 var(--sans);letter-spacing:.06em}
.sck h2{margin:10px 0 0;font:900 clamp(30px,3.6vw,44px)/1 var(--sans);letter-spacing:-.045em;text-wrap:balance}
.sck h2 em{font-style:normal;color:#2f6b4f}
.sck p{margin:12px 0 0;max-width:52ch;font:550 15px/1.55 var(--sans);color:var(--ink2)}
.sck-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.sck-chips span{display:inline-flex;align-items:center;gap:7px;padding:7px 11px;border-radius:12px;background:#e9f2ec;color:#1d3d2c;font:750 12.5px/1.2 var(--sans)}
:root[data-theme="dark"] .sck-chips span{background:rgba(47,107,79,.25);color:var(--ink)}
.sck-chips .ico{width:15px;height:15px}
.sck-cta{display:flex;flex-wrap:wrap;align-items:center;gap:10px 12px;margin-top:18px}
.sck-go{position:relative;overflow:hidden;display:inline-flex;align-items:center;gap:9px;height:52px;padding:0 24px;border-radius:999px;color:#2b1a00;background:linear-gradient(110deg,#f7c948,#f59e0b);font:850 16px/1 var(--sans);text-decoration:none;box-shadow:0 14px 26px -14px rgba(245,158,11,.9),inset 0 -3px 0 rgba(0,0,0,.1);white-space:nowrap}
.sck-go{transition:transform .15s,box-shadow .15s,background .15s}
.sck-go:hover{transform:translateY(-2px);box-shadow:0 18px 30px -14px rgba(245,158,11,.95),inset 0 -3px 0 rgba(0,0,0,.1)}
.sck-go.gr:hover{border-color:#2f6b4f;background:#f0f7f2;box-shadow:0 12px 24px -16px rgba(47,107,79,.8)}
.sck-ln{display:inline-flex;align-items:center;gap:4px;font:800 14px/1 var(--sans);color:#2f6b4f;text-decoration:none;padding:6px 4px}
.sck-ln:hover{text-decoration:underline}.sck-ln .ico{width:15px;height:15px}
.sck{cursor:pointer}
.sck-go.gr{color:#2f6b4f;background:var(--panel);border:2px solid rgba(47,107,79,.4);box-shadow:none}
.sck-go .ico{width:17px;height:17px}
.sck-med{display:flex;align-items:center;gap:6px;margin-top:16px;font:700 12.5px/1 var(--sans);color:var(--mute)}
.sck-med svg{width:30px;height:30px}.sck-med svg.aus{opacity:.25;filter:grayscale(1)}
.sck-vis{position:relative;justify-self:center;width:min(100%,330px);transition:transform .4s cubic-bezier(.2,.9,.3,1)}
.sck:hover .sck-vis{transform:scale(1.03)}
.sck-vis .scm{box-shadow:0 0 0 6px #1e2b24,0 30px 50px -24px rgba(15,40,28,.7);border-radius:10px}
.sck-q{position:absolute;left:58%;top:30%;display:grid;place-items:center;width:17%;aspect-ratio:1;border-radius:50%;background:#ffd23f;color:#3b1600;border:3px solid #1e2b24;font:900 20px/1 var(--sans);animation:sckq 2.4s ease-in-out infinite}
@keyframes sckq{50%{transform:translateY(-6px) rotate(8deg)}}
.sck-prof{position:absolute;left:-14%;bottom:-12%;width:40%}
.sck-lauf{position:absolute;right:16px;top:16px;display:inline-flex;align-items:center;gap:7px;padding:7px 11px;border-radius:999px;background:var(--panel);border:1px solid color-mix(in srgb,var(--ink) 10%,transparent);color:var(--ink);font:700 12.5px/1 var(--sans);box-shadow:0 4px 12px -8px rgba(15,23,42,.35)}
.sck-lauf i{width:8px;height:8px;border-radius:50%;background:#22c55e;animation:sckp 1.2s ease-in-out infinite alternate}
@keyframes sckp{to{opacity:.3}}
@media (max-width:820px){.sck{grid-template-columns:1fr;padding:22px 18px;gap:18px}.sck-vis{order:-1;width:min(70%,240px)}.sck-go{width:100%;justify-content:center}.sck-lauf{position:static;justify-self:start}}
`;
let cssOn = false;
const css = () => { if (cssOn) return; cssOn = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); };
const track = (e, d) => { try { window.BM && window.BM.track(e, d || ''); } catch (x) {} };
const starten = (art, wo) => { track('Duell-Karte', wo + ': Freunde ' + art); try { sessionStorage.setItem('tutor.duellStart', art); } catch (e) {} location.hash = '#/app/duell'; };
const sterne = n => h('span', {}, [1, 2, 3].map(k => h('i', { class: k <= n ? 'on' : '' })));

// Stand der Freundes-Duelle: aus dem Speicher, laufende alle 90 s beim Server nachfragen (wer ist dran, Spielstand)
async function auffrischen() {
  let last = 0; try { last = +sessionStorage.getItem('tutor.duellCheck') || 0; } catch (e) {}
  if (Date.now() - last < 90000) return false;
  try { sessionStorage.setItem('tutor.duellCheck', String(Date.now())); } catch (e) {}
  const offen = Object.entries(store()).filter(([, x]) => x.tok && !x.fertig).sort((a, b) => (b[1].u || 0) - (a[1].u || 0)).slice(0, 4);
  await Promise.all(offen.map(([c, x]) => call('sehen', { code: c, tok: x.tok }).then(v => {
    const o = v.spieler[1 - v.ich], w = v.dran.was, my = v.stand[v.ich], his = v.stand[1 - v.ich];
    const erg = !v.fertig ? '' : v.dq != null ? (v.dq === v.ich ? 'n' : 's') : my > his ? 's' : my < his ? 'n' : 'u';
    remember(c, { dran: !v.fertig && (w === 'spielen' || w === 'waehlen') ? 1 : 0, fertig: v.fertig ? 1 : 0, erg, st: [my, his], of: (o && o.f) || null, ...(o ? { gegen: o.n } : {}) });
  }).catch(() => {})));
  return true;
}

// Auf „Heute“ steht das Tagesduell oben rechts (fdt.js tagesKarte) – hier groß: Duelle gegen Kommilitonen
function freundeKarte(el, wo, figMe) {
  const all = Object.entries(store()).filter(([, x]) => x.tok);
  const laufend = all.filter(([, x]) => !x.fertig), dran = laufend.filter(([, x]) => x.dran);
  const siege = all.filter(([, x]) => x.erg === 's').length;
  const vorne = dran[0] || laufend.find(([, x]) => x.gegen) || null;
  const gegner = vorne && vorne[1].gegen ? vorne[1] : null;
  const frei = eigenFrei(), tk = pro();
  const mode = (art, c, c2, icon, title, sub, tag) => h('button', { class: 'dt-mb', type: 'button', onclick: () => starten(art, wo) }, h('i', { style: { '--c': c, '--c2': c2 }, html: ico(icon) }), h('b', {}, title), h('small', {}, sub), tag || null);
  const meF = h('div', { class: 'dt-f' }), opF = h('div', { class: 'dt-f' });
  const go = dran[0]
    ? h('a', { class: 'dt-go hot', href: '#/app/duell/' + dran[0][0], onclick: () => track('Duell-Karte', wo + ': weiterspielen') }, h('i', { html: ico('trophy') }), dran[0][1].gegen ? L(`Du bist dran gegen ${dran[0][1].gegen}`, `Your turn vs ${dran[0][1].gegen}`) : L('Du bist dran', 'Your turn'), h('span', { html: ico('right') }))
    : h('button', { class: 'dt-go', type: 'button', onclick: () => starten('bwl', wo) }, h('i', { html: ico('trophy') }), L('Duell starten', 'Start a duel'), h('span', { html: ico('right') }));
  el.replaceChildren(
    h('div', { class: 'dt-l' },
      h('span', { class: 'dt-eye' }, h('span', { html: ico('people') }), L('1 gegen 1 · gegen Kommilitonen', '1 vs 1 · against classmates')),
      h('h2', { class: 'dt-h' }, 'BWL-', h('em', {}, L('Duell', 'Duel'))),
      h('p', { class: 'dt-p' }, L('Fordere deine Kommilitonen heraus – mit fertigen BWL-Quizzes oder einem Quiz aus deinem Skript. 3 Runden, Link per WhatsApp. Wer gewinnt, dreht am Automaten.', 'Challenge your classmates – with ready-made business quizzes or a quiz from your slides. 3 rounds, link via WhatsApp. The winner spins the machine.')),
      h('div', { class: 'dt-modes' },
        mode('bwl', '#5b3fc4', '#8b6cff', 'trophy', L('BWL-Quiz', 'Business quiz'), L('3 Runden · 8 Fächer · unbegrenzt', '3 rounds · 8 subjects · unlimited')),
        mode('eigen', '#e8772e', '#ffb37a', 'file', L('Aus deinem Skript', 'From your slides'), L('1 eigenes Quiz pro Tag', '1 own quiz per day'),
          h('span', { class: 'dt-tag' + (tk ? ' pro' : frei ? '' : ' used') }, tk ? L('Unbegrenzt mit Ticket', 'Unlimited with ticket') : frei ? L('Heute noch frei', 'Free today') : L('Heute genutzt – morgen wieder', 'Used today – again tomorrow')))),
      h('div', { class: 'dt-cta' }, go, all.length ? h('a', { class: 'dt-all', href: '#/app/duell' }, L(`Meine Duelle · ${all.length}`, `My duels · ${all.length}`), h('span', { html: ico('right') })) : null)),
    h('div', { class: 'dt-r' },
      h('div', { class: 'dt-ar' },
        h('div', { class: 'dt-sti me' }, meF, h('b', {}, L('Du', 'You'))),
        h('span', { class: 'dt-vs' }, 'VS'),
        h('div', { class: 'dt-sti' }, gegner ? opF : h('div', { class: 'dt-f dt-gh' }, '?'), h('b', {}, gegner ? gegner.gegen : L('Dein Gegner', 'Your opponent')))),
      h('div', { class: 'dt-k' },
        h('div', {}, h('strong', {}, String(siege)), h('small', {}, siege === 1 ? L('Sieg', 'win') : L('Siege', 'wins'))),
        h('div', {}, h('strong', {}, String(laufend.length)), h('small', {}, L('laufend', 'running'))),
        h(dran.length ? 'a' : 'div', { class: dran.length ? 'hot' : '', ...(dran.length ? { href: '#/app/duell/' + dran[0][0] } : {}) }, h('strong', {}, String(dran.length)), h('small', {}, L('du bist dran', 'your turn'))))));
  if (figMe) figFace(meF, figMe, {}).set(dran.length ? 'smug' : 'idle');
  if (gegner) figFace(opF, gegner.of || { p: 'max' }, {});
}

export function duellTeaser({ wo = 'heute', modus = 'tag' } = {}) {
  css();
  const el = h('section', { class: 'dt', 'data-wo': wo, 'aria-label': L('Tagesduell', 'Daily duel') });
  let figMe = null, LO = null;
  const paint = () => {
    if (modus === 'freunde') return freundeKarte(el, wo, figMe);
    const g = tagesGegner(), stat = tagesStatus(), done = heuteGespielt(), drehs = LO ? LO.losCount() : 0;
    const all = Object.entries(store()).filter(([, x]) => x.tok), dran = all.filter(([, x]) => !x.fertig && x.dran);
    const frei = eigenFrei(), tk = pro();
    const offnen = () => { track('Duell-Karte', wo + ': Tagesduell'); openTagesquiz(); };
    const go = done
      ? (drehs ? h('button', { class: 'dt-go hot', type: 'button', onclick: () => LO.openAutomat() }, h('i', { html: ico('spark') }), L('Am Automaten drehen', 'Spin the machine'), h('span', { html: ico('right') }))
        : h('button', { class: 'dt-go ghost', type: 'button', onclick: offnen }, h('i', { html: ico('trophy') }), L('Ergebnis ansehen', 'View result'), h('span', { html: ico('right') })))
      : h('button', { class: 'dt-go hot', type: 'button', onclick: offnen }, h('i', { html: ico('trophy') }), stat ? L('Weiterspielen', 'Continue') : L('Duell annehmen', 'Accept the duel'), h('span', { html: ico('right') }));
    const meF = h('div', { class: 'dt-f' }), opF = h('div', { class: 'dt-f' });
    const siege = ls.get('bm.tduSiege', 0) || 0;
    let serie = 0; { const d = ls.get('bm.fdtTage', []) || []; const x = new Date(); if (!d.includes(x.toLocaleDateString('sv-SE'))) x.setDate(x.getDate() - 1); while (d.includes(x.toLocaleDateString('sv-SE'))) { serie++; x.setDate(x.getDate() - 1); } }
    const fr = (art, c, c2, icon, title, sub) => h('button', { class: 'dt-m', type: 'button', onclick: () => starten(art, wo) }, h('i', { style: { '--c': c, '--c2': c2 }, html: ico(icon) }), h('span', {}, title, h('br'), h('small', {}, sub)));
    el.replaceChildren(
      h('div', { class: 'dt-l' },
        h('span', { class: 'dt-eye' }, h('span', { html: ico('trophy') }), L('Jeden Tag ein Herausforderer', 'A new challenger every day'), h('span', { class: 'dt-new' }, L('Neu', 'New'))),
        h('h2', { class: 'dt-h' }, L('Tages', 'Daily '), h('em', {}, L('duell', 'duel'))),
        h('div', { class: 'dt-who' }, h('span', {}, L('Heute: ', 'Today: '), h('b', {}, g.n), ' · ' + g.r), h('span', { class: 'dt-str' }, sterne(g.st), [L('Schlagbar', 'Beatable'), L('Stark', 'Strong'), L('Sehr stark', 'Very strong')][g.st - 1])),
        h('p', { class: 'dt-p' }, L('3 Runden, je 3 Klausurfragen mit Zeitlimit. Nach jeder Antwort siehst du, was dein Gegner getippt hat. In ein paar Minuten durch.', '3 rounds of 3 timed exam questions. After every answer you see what your opponent picked. Done in a few minutes.')),
        h('div', { class: 'dt-pz', html: SLOT_SVG + `<span>${L('Sieg = 1 Dreh am Automaten', 'Win = 1 spin on the machine')}</span>` }),
        h('div', { class: 'dt-cta' }, go, stat ? h('span', { class: 'dt-stat' }, done ? stat + (drehs ? '' : L(' · morgen der nächste', ' · next one tomorrow')) : stat) : null),
        wo === 'duell' ? null : h('div', { class: 'dt-fr' },
          h('div', { class: 'dt-frh' }, h('span', {}, L('Oder fordere deine Kommilitonen heraus', 'Or challenge your classmates')), all.length ? h('a', { class: 'dt-all', href: '#/app/duell' }, L(`Meine Duelle · ${all.length}`, `My duels · ${all.length}`), h('span', { html: ico('right') })) : null),
          h('div', { class: 'dt-frb' },
            dran[0] ? h('a', { class: 'dt-m turn', href: '#/app/duell/' + dran[0][0], onclick: () => track('Duell-Karte', wo + ': weiterspielen') }, h('i', { style: { '--c': '#c2410c', '--c2': '#f59e0b' }, html: ico('trophy') }), h('span', {}, dran[0][1].gegen ? L(`Du bist dran gegen ${dran[0][1].gegen}`, `Your turn vs ${dran[0][1].gegen}`) : L('Du bist dran', 'Your turn'), h('br'), h('small', {}, L('Weiterspielen', 'Continue')))) : null,
            fr('bwl', '#5b3fc4', '#8b6cff', 'trophy', L('BWL-Quiz', 'Business quiz'), L('3 Runden · 8 Fächer', '3 rounds · 8 subjects')),
            fr('eigen', '#e8772e', '#ffb37a', 'file', L('Aus deinem Skript', 'From your slides'), tk ? L('Unbegrenzt mit Ticket', 'Unlimited with ticket') : frei ? L('1× pro Tag · heute frei', '1× a day · free today') : L('Heute genutzt', 'Used today'))))),
      h('div', { class: 'dt-r' },
        h('div', { class: 'dt-ar' },
          h('div', { class: 'dt-sti me' }, meF, h('b', {}, L('Du', 'You'))),
          h('span', { class: 'dt-vs' }, 'VS'),
          h('div', { class: 'dt-sti' }, opF, h('b', {}, g.n))),
        h('div', { class: 'dt-k' },
          h('div', {}, h('strong', {}, String(serie)), h('small', {}, serie === 1 ? L('Tag in Folge', 'day streak') : L('Tage in Folge', 'day streak'))),
          h('div', {}, h('strong', {}, String(siege)), h('small', {}, siege === 1 ? L('Sieg', 'win') : L('Siege', 'wins'))),
          h(drehs ? 'button' : 'div', { class: drehs ? 'hot' : '', ...(drehs ? { type: 'button', onclick: () => LO.openAutomat() } : {}) }, h('strong', {}, String(drehs)), h('small', {}, drehs === 1 ? L('Dreh offen', 'spin ready') : L('Drehs offen', 'spins ready'))))));
    if (figMe) figFace(meF, figMe, {}).set(done ? 'smug' : 'idle');
    import('./crewfig.js').then(m => m.crewFace(opF, g.id, { hoverEl: el.querySelector('.dt-ar') }).set('smug')).catch(() => {});
  };
  paint();
  myFigNow().then(f => { figMe = f; if (el.isConnected || !el.parentNode) paint(); });
  import('./los.js').then(m => { LO = m; paint(); }).catch(() => {});
  const neu = () => { if (el.isConnected) paint(); };
  addEventListener('bm:tdu', neu); addEventListener('bm:los', neu);
  mergeFromAccount().then(() => auffrischen()).then(ch => { if (ch && el.isConnected) paint(); }).catch(() => {});
  return el;
}

// Große Karte „BWL-Schach“ (Heute, Lernen → BWL-Duell & Wettkampf, Duell-Seite): weiß, grün umrahmt, Brett als Bild
const MED = { bronze: ['#e3a66b', '#9a5a26'], silber: ['#eef1f6', '#8a95ab'], gold: ['#ffe066', '#c48a00'] };
const med = (k, an) => `<svg viewBox="0 0 64 64" class="${an ? '' : 'aus'}" aria-hidden="true"><path d="M20 4h10l6 18-8 4zM44 4H34l-6 18 8 4z" fill="#2f6b4f" stroke="#14201a" stroke-width="2"/><circle cx="32" cy="40" r="19" fill="${MED[k][0]}" stroke="#14201a" stroke-width="3"/><path d="M32 32l2.4 5 5.4.8-3.9 3.8.9 5.4L32 44.5 27.2 47l.9-5.4-3.9-3.8 5.4-.8z" fill="${MED[k][1]}"/></svg>`;
const lies = k => { for (const st of [sessionStorage, localStorage]) { try { const v = st.getItem(k); if (v != null) return JSON.parse(v); } catch (e) {} } return null; };
export function schachTeaser() {
  css();
  const a = lies('bm.schachAbz') || {}, lauf = lies('bm.schach') || {}, fr = lies('bm.schachFr') || {};
  const offen = lauf.zuege && !lauf.ende, offenF = Object.values(fr).filter(x => x && !x.ende).length;
  const vis = h('span', { class: 'sck-vis', 'aria-hidden': 'true' });
  import('./schachfig.js').then(F => { vis.innerHTML = F.schachBild(document.documentElement.lang === 'en'); return import('./crewfig.js'); }).then(m => m.crewFace(vis.querySelector('.scv-prof'), 'bilanz', { klein: true })).catch(() => {});
  // Karte selbst führt zur Schach-Übersicht; die Knöpfe gezielt: Partie fortsetzen / gegen den Prof / Kommilitonen
  const el = h('div', { class: 'sck', role: 'link', tabindex: '0', onclick: e => { if (!e.target.closest('a')) location.hash = '#/app/schach'; }, onkeydown: e => { if (e.key === 'Enter' && !e.target.closest('a')) location.hash = '#/app/schach'; } },
    offen || offenF ? h('span', { class: 'sck-lauf' }, h('i'), offen ? L('Deine Partie läuft', 'Your game is on') : L(`${offenF} Partie${offenF > 1 ? 'n' : ''} gegen Kommilitonen`, `${offenF} game${offenF > 1 ? 's' : ''} vs classmates`)) : null,
    h('span', {},
      h('span', { class: 'sck-e' }, h('span', { html: ico('trophy') }), L('BWL-Schach', 'Business chess'), h('span', { class: 'sck-neu' }, L('Neu', 'New'))),
      h('h2', {}, L('Schlagen darfst du nur, ', 'You may only capture '), h('em', {}, L('wenn du’s weißt.', 'if you know it.'))),
      h('p', {}, L('Echtes Schach mit BWL-Fragen: Wer eine Figur schlagen will, muss eine Klausurfrage richtig beantworten. Falsch – der Zug verfällt.', 'Real chess with business questions: to capture a piece, answer an exam question correctly. Wrong – the move is lost.')),
      h('span', { class: 'sck-chips' }, h('span', {}, L('Gegen Prof. Bilanz · 3 Stufen', 'vs Prof. Bilanz · 3 levels')), h('span', {}, L('Gegen Kommilitonen · ohne Konto', 'vs classmates · no account')), h('span', {}, L('Blitz 3+2 und 5+3', 'Blitz 3+2 and 5+3'))),
      h('span', { class: 'sck-cta' }, h('a', { class: 'sck-go', href: offen ? '#/app/schach/weiter' : '#/app/schach/prof' }, offen ? L('Partie fortsetzen', 'Resume game') : L('Gegen Prof. Bilanz spielen', 'Play Prof. Bilanz'), h('span', { html: ico('right') })),
        h('a', { class: 'sck-go gr', href: '#/app/schach/freund' }, L('Kommilitonen herausfordern', 'Challenge classmates')),
        h('a', { class: 'sck-ln', href: '#/app/schach' }, L('Zur Schach-Übersicht', 'Chess overview'), h('span', { html: ico('right') }))),
      h('span', { class: 'sck-med', title: L('Abzeichen: Assistent, Professor, Dekan', 'Badges: assistant, professor, dean') }, h('span', { html: med('bronze', a.assistent) + med('silber', a.professor) + med('gold', a.dekan) }), L('Bronze · Silber · Gold', 'Bronze · Silver · Gold'))),
    vis);
  return el;
}

// Kompakte Schach-Karte für Heute (Ben 12.12.2026: rechts unten halbe Höhe): BWL-Max-Kartenstil mit grünem Halbkreis,
// links Text + zwei Knöpfe, rechts das Mini-Brett mit Prof. Bilanz und BWL-Frage.
const SKK_CSS = `
.skk{position:relative;overflow:hidden;overflow:clip;display:grid;grid-template-columns:minmax(0,1fr) 160px;gap:14px;align-items:center;padding:20px 22px;border-radius:26px;cursor:pointer;box-sizing:border-box;border:1px solid color-mix(in srgb,var(--ink) 7%,transparent);box-shadow:0 1px 2px rgba(20,30,70,.05),0 14px 30px -24px rgba(20,40,110,.35);background:radial-gradient(84px at calc(100% - 28px) calc(100% + 4px),#cfe8d9 98.5%,transparent 100%) no-repeat,var(--panel);transition:transform .2s,box-shadow .2s}
:root[data-theme="dark"] .skk{background:radial-gradient(84px at calc(100% - 28px) calc(100% + 4px),rgba(47,107,79,.35) 98.5%,transparent 100%) no-repeat,var(--panel)}
.skk:hover{transform:translateY(-3px);box-shadow:0 20px 40px -24px rgba(20,60,40,.5)}
.skk-l{display:grid;gap:10px;justify-items:start;min-width:0}
.skk-top{display:flex;align-items:center;gap:12px}
.skk-sq{display:grid;place-items:center;width:46px;height:46px;border-radius:14px;flex:none;color:#fff;background:linear-gradient(135deg,#4fa37a,#2f6b4f);box-shadow:0 8px 18px -10px #2f6b4f}.skk-sq svg{width:34px;height:34px;filter:drop-shadow(0 2px 2px rgba(0,0,0,.25))}
.skk-top b{display:block;font:800 18px/1.15 var(--sans);letter-spacing:-.02em;color:var(--ink)}
.skk-top small{display:block;margin-top:3px;font:600 12.5px/1.25 var(--sans);color:var(--mute)}
.skk-h{margin:2px 0 0;font:850 19px/1.15 var(--sans);letter-spacing:-.025em;color:var(--ink)}.skk-h em{font-style:normal;color:#2f6b4f}
:root[data-theme="dark"] .skk-h em{color:#7fd0a6}
.skk-btns{display:flex;flex-wrap:wrap;gap:8px}
.skk-go{display:inline-flex;align-items:center;gap:7px;height:40px;padding:0 15px;border-radius:12px;font:750 13.5px/1 var(--sans);text-decoration:none;color:#fff;background:#2f6b4f;box-shadow:0 10px 18px -12px #2f6b4f}
.skk-go.gr{color:#2f6b4f;background:var(--panel);border:1.5px solid rgba(47,107,79,.35);box-shadow:none}
.skk-go:hover{filter:brightness(1.06)}.skk-go .ico{width:14px;height:14px}
.skk-lauf{display:inline-flex;align-items:center;gap:7px;font:650 12.5px/1 var(--sans);color:var(--ink)}.skk-lauf i{width:8px;height:8px;border-radius:50%;background:#22c55e;animation:sckp 1.2s ease-in-out infinite alternate}
.skk-vis{position:relative;align-self:center;width:148px;margin:-6px 14px 40px 0;transition:transform .4s cubic-bezier(.2,.9,.3,1)}
.skk:hover .skk-vis{transform:scale(1.03) rotate(-1deg)}
.skk-vis .scv-q{display:none!important}
.skk-vis .scv{width:148px!important;min-width:0!important;height:141px!important;aspect-ratio:auto!important}
.skk-vis{height:auto!important}
.skk-vis .scv-b,.skk-vis .scv-pf{width:80%!important;left:12%!important}
.skk-fr{position:absolute;right:-38px;top:56%;bottom:auto;z-index:3;display:grid;gap:3px;max-width:108px;padding:7px 9px;border-radius:13px;background:var(--panel);border:1.5px solid #1e2b24;box-shadow:0 10px 18px -12px rgba(15,40,28,.6);transform:rotate(2deg)}
.skk-fr span{display:inline-flex;align-items:center;gap:5px;font:800 10.5px/1 var(--sans);letter-spacing:.06em;text-transform:uppercase;color:#2f6b4f}.skk-fr span i{display:grid;place-items:center;width:16px;height:16px;border-radius:50%;background:#ffd23f;color:#3b1600;font:900 10px/1 var(--sans);font-style:normal}
.skk-fr b{font:800 11.5px/1.25 var(--sans);color:var(--ink)}
.skk-pf{position:absolute;right:15px;bottom:15px;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:#2f6b4f;color:#fff;box-shadow:0 8px 16px -8px #2f6b4f;z-index:2}.skk-pf .ico{width:17px;height:17px}
@media (max-width:520px){.skk{grid-template-columns:1fr}.skk-vis{display:none}.skk-btns{padding-right:46px}}
`;
const SPRINGER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 21h11v-1.6c0-1-.3-1.9-.9-2.7l-.9-1.3c1.9-1.5 2.9-3.6 2.7-6.1-.2-3.8-3.4-6.6-7.2-6.3l-.2-1.5-1.8 1.4L8.3 1.7l-.3 2.1C5.4 5.4 4 8 4.2 11l3.3-1.6 1.3.8-1.5 2.3c-.6.9-.4 2.1.4 2.8l.4.3-.6.8c-.6.8-.9 1.7-.9 2.7z"/></svg>';
let skkCss = false;
export function schachKompakt() {
  css(); if (!skkCss) { skkCss = true; const st = document.createElement('style'); st.textContent = SKK_CSS; document.head.appendChild(st); }
  const lauf = lies('bm.schach') || {}, fr = lies('bm.schachFr') || {};
  const offen = lauf.zuege && !lauf.ende, offenF = Object.values(fr).filter(x => x && !x.ende).length;
  const vis = h('span', { class: 'skk-vis', 'aria-hidden': 'true' });
  import('./schachfig.js').then(F => { vis.innerHTML = F.schachBild(document.documentElement.lang === 'en'); { const q = el.querySelector('.skk-sq'); if (q) q.innerHTML = F.figSvg(2); } vis.appendChild(h('span', { class: 'skk-fr' }, h('span', {}, h('i', {}, '?'), L('BWL-Frage', 'Question')), h('b', {}, L('Positiver Kapitalwert – was heißt das?', 'Positive NPV – what does it mean?')))); return import('./crewfig.js'); }).then(m => m.crewFace(vis.querySelector('.scv-prof'), 'bilanz', { klein: true })).catch(() => {});
  const el = h('section', { class: 'skk', role: 'link', tabindex: '0', onclick: e => { if (!e.target.closest('a')) location.hash = '#/app/schach'; }, onkeydown: e => { if (e.key === 'Enter' && !e.target.closest('a')) location.hash = '#/app/schach'; } },
    h('div', { class: 'skk-l' },
      h('div', { class: 'skk-top' }, h('span', { class: 'skk-sq', html: SPRINGER }), h('span', {}, h('b', {}, L('BWL-Schach', 'Business chess')), h('small', {}, L('Gegen Prof. Bilanz oder Kommilitonen', 'vs Prof. Bilanz or classmates')))),
      h('h3', { class: 'skk-h' }, L('Schlagen darfst du nur, ', 'Capture only '), h('em', {}, L('wenn du’s weißt.', 'if you know it.'))),
      offen || offenF ? h('span', { class: 'skk-lauf' }, h('i'), offen ? L('Deine Partie läuft', 'Your game is on') : L(`${offenF} Partie${offenF > 1 ? 'n' : ''} gegen Kommilitonen`, `${offenF} game${offenF > 1 ? 's' : ''} vs classmates`)) : null,
      h('div', { class: 'skk-btns' },
        h('a', { class: 'skk-go', href: offen ? '#/app/schach/weiter' : '#/app/schach/prof' }, offen ? L('Partie fortsetzen', 'Resume game') : L('Gegen den Prof', 'vs the Prof'), h('span', { html: ico('right') })),
        h('a', { class: 'skk-go gr', href: '#/app/schach/freund' }, L('Kommilitonen', 'Classmates')))),
    vis,
    h('span', { class: 'skk-pf', 'aria-hidden': 'true', html: ico('right') }));
  try { new ResizeObserver(([e]) => { const W = e.contentRect.width, H = e.contentRect.height; if (!W || !H || !el.closest('.h5-rechts')) return; const hoch = H > 240, z = Math.max(.76, Math.min(1.45, (H - 30) / 176, (W - 58 - 12 - (hoch ? 260 : 280)) / 160)); el.style.setProperty('--z', z.toFixed(3)); el.classList.toggle('hoch', hoch); }).observe(el); } catch (e) {}
  return el;
}
