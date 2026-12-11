// BWL-Duell-Karte für „Heute“ und Lernen: groß beworben wie das Tagesquiz – eigene Figur gegen den Gegner,
// zwei Arten (fertige BWL-Fragen / Quiz aus dem eigenen Skript, 1× pro Tag gratis), dein Stand (Siege, laufend, du bist dran)
// und ein Knopf, der direkt ins nächste Duell führt.
import { h, ico, ls } from './util.js';
import { L } from './i18n.js';
import { wdSrc } from './face.js';
import { call, store, remember, mergeFromAccount, figFace, myFigNow, eigenFrei, pro, dkey } from './duellkern.js';

const CSS = `
.dt{position:relative;overflow:hidden;contain:layout paint style;display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:26px;padding:30px 32px;border-radius:30px;color:#fff;background:radial-gradient(120% 120% at 80% 0%,#8b6cff 0%,#5636d6 42%,#24146a 100%);box-shadow:0 30px 60px -38px rgba(40,20,120,.75);isolation:isolate}
.dt::after{content:"";position:absolute;right:-120px;bottom:-160px;width:420px;height:420px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,214,90,.28),transparent);pointer-events:none;z-index:-1}
.ub-du{margin-bottom:16px}
.dt-l{display:grid;gap:14px;align-content:start;min-width:0}
.dt-eye{display:flex;align-items:center;gap:8px;font:600 11.5px/1 var(--mono,ui-monospace,monospace);letter-spacing:.16em;text-transform:uppercase;color:rgba(255,255,255,.82)}
.dt-eye .ico{width:15px;height:15px}
.dt-new{padding:4px 8px;border-radius:999px;background:#ffd23f;color:#3b1600;font:800 10.5px/1 var(--sans);letter-spacing:.06em}
.dt-h{margin:0;font:900 clamp(38px,5vw,60px)/.92 var(--sans);letter-spacing:-.055em;color:#fff}
.dt-h em{font-style:normal;background:linear-gradient(100deg,#ffe066,#ffa62b);-webkit-background-clip:text;background-clip:text;color:transparent}
.dt-p{margin:0;max-width:46ch;font:550 15.5px/1.5 var(--sans);color:rgba(255,255,255,.86)}
.dt-modes{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.dt-m{position:relative;overflow:hidden;display:grid;grid-template-columns:auto 1fr;align-items:center;gap:4px 12px;padding:14px 16px;border:0;border-radius:20px;background:#fff;color:#1d1442;text-align:left;font:inherit;cursor:pointer;box-shadow:0 16px 28px -20px rgba(10,0,40,.8);transition:transform .15s,box-shadow .15s}
.dt-m:hover{transform:translateY(-3px);box-shadow:0 22px 34px -18px rgba(10,0,40,.85)}
.dt-m::after{content:"";position:absolute;right:-36px;bottom:-46px;width:110px;height:110px;border-radius:50%;background:var(--c);opacity:.12}
.dt-m > i{grid-row:span 2;display:grid;place-items:center;width:44px;height:44px;border-radius:14px;color:#fff;background:linear-gradient(135deg,var(--c2),var(--c));box-shadow:0 10px 18px -10px var(--c)}
.dt-m > i .ico{width:22px;height:22px}
.dt-m b{font:800 16px/1.15 var(--sans);letter-spacing:-.01em}
.dt-m small{font:600 12.5px/1.3 var(--sans);color:#5b5478}
.dt-tag{grid-column:1 / -1;justify-self:start;margin-top:6px;padding:5px 10px;border-radius:999px;font:800 11.5px/1 var(--sans);background:#dcfce7;color:#15803d}
.dt-tag.used{background:#fff1e6;color:#c2410c}
.dt-tag.pro{background:#ede9fe;color:#5b3fc4}
.dt-cta{display:flex;flex-wrap:wrap;align-items:center;gap:12px 18px;margin-top:4px}
.dt-go{display:inline-flex;align-items:center;gap:12px;height:62px;padding:0 28px 0 10px;border:0;border-radius:999px;cursor:pointer;color:#2b1a00;background:linear-gradient(110deg,#f7c948,#f59e0b);font:850 18px/1 var(--sans);letter-spacing:-.01em;box-shadow:0 18px 30px -14px rgba(245,158,11,.9),inset 0 -3px 0 rgba(0,0,0,.1);transition:transform .15s,filter .15s;text-decoration:none}
.dt-go:hover{transform:translateY(-2px) scale(1.01);filter:brightness(1.04)}
.dt-go > i{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.55)}
.dt-go > i .ico{width:22px;height:22px}
.dt-go > .ico{width:20px;height:20px}
.dt-go{position:relative}
.dt-go.turn::after{content:"";position:absolute;inset:-6px;border-radius:999px;border:3px solid rgba(255,210,63,.55);animation:dtpulse 2.2s ease-in-out infinite;pointer-events:none}
@keyframes dtpulse{0%,100%{opacity:0;transform:scale(.96)}50%{opacity:1;transform:scale(1)}}
.dt-of{justify-self:start;display:inline-flex;align-items:center;gap:10px;padding:9px 14px 9px 12px;border-radius:999px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.22);color:#fff;font:750 13.5px/1.2 var(--sans);text-decoration:none;transition:background .15s}
.dt-of:hover{background:rgba(255,255,255,.2)}
.dt-of i{position:relative;flex:none;width:9px;height:9px;border-radius:50%;background:#4ade80}
.dt-of i::after{content:"";position:absolute;inset:-4px;border-radius:50%;border:2px solid #4ade80;animation:dtlive 1.8s ease-out infinite}
@keyframes dtlive{0%{transform:scale(.5);opacity:1}100%{transform:scale(1.7);opacity:0}}
.dt-of .ico{width:15px;height:15px}
.dt-all{display:inline-flex;align-items:center;gap:6px;color:#fff;font:750 14.5px/1 var(--sans);text-decoration:none;opacity:.9}
.dt-all:hover{opacity:1;text-decoration:underline}
.dt-all .ico{width:15px;height:15px}
.dt-r{display:grid;gap:14px;align-content:start;min-width:0}
.dt-ar{position:relative;display:grid;grid-template-columns:1fr auto 1fr;align-items:end;gap:6px;padding:14px 10px 8px;border-radius:24px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.16)}
.dt-st{display:grid;justify-items:center;gap:6px;min-width:0}
.dt-f{position:relative;width:clamp(96px,11vw,128px);aspect-ratio:1;}
.dt-f.fz-marie{margin-bottom:8px}
.dt-gh{display:grid;place-items:center;border-radius:50%;background:rgba(255,255,255,.1);border:3px dashed rgba(255,255,255,.45);font:900 48px/1 var(--sans);color:rgba(255,255,255,.85)}
.dt-st b{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:5px 12px;border-radius:999px;background:rgba(255,255,255,.16);font:800 13px/1.1 var(--sans)}
.dt-st.me b{background:#fff;color:#3b22a8}
.dt-vs{align-self:center;display:flex;align-items:center;justify-content:center;width:50px;height:50px;margin-bottom:26px;border-radius:50%;background:linear-gradient(160deg,#ffe066,#ff9a1f);color:#3b1600;font:900 19px/1 var(--sans);border:3px solid rgba(255,255,255,.85);box-shadow:0 10px 22px -10px rgba(255,140,0,.9)}
.dt-k{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.dt-k a,.dt-k div{display:grid;gap:4px;padding:12px;border-radius:18px;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.16);color:#fff;text-decoration:none}
.dt-k strong{font:900 26px/1 var(--sans);letter-spacing:-.04em;font-variant-numeric:tabular-nums}
.dt-k small{font:650 12px/1.2 var(--sans);color:rgba(255,255,255,.78)}
.dt-k .hot{background:#ffd23f;border-color:#ffd23f;color:#3b1600}
.dt-k .hot small{color:#5a3300}
.dt-pz{display:flex;align-items:center;gap:10px;padding:8px 14px 8px 8px;border-radius:999px;background:rgba(0,0,0,.22);font:700 13px/1.25 var(--sans)}
.dt-pz span{display:flex;gap:4px;flex:none}
.dt-pz img{width:32px;height:32px;padding:4px;box-sizing:border-box;object-fit:contain;border-radius:50%;background:radial-gradient(closest-side,rgba(255,214,90,.45),rgba(255,255,255,.1))}
@media (max-width:860px){
  .dt{grid-template-columns:1fr;padding:22px 18px;gap:14px;border-radius:26px}
  .dt-l,.dt-r{display:contents}
  .dt-eye{order:1}.dt-h{order:2;margin-top:-8px}.dt-p{order:3}.dt-ar{order:4}.dt-k{order:5}.dt-modes{order:6}.dt-cta{order:7}.dt-of{order:8;justify-self:center}
  .dt-h{font-size:42px}
  .dt-modes{grid-template-columns:1fr 1fr;gap:10px}
  .dt-m{grid-template-columns:1fr;justify-items:start;padding:14px;gap:6px}
  .dt-m > i{grid-row:auto;width:40px;height:40px}
  .dt-m small{font-size:12px}
  .dt-go{width:100%;justify-content:center;height:58px;font-size:17px}
  .dt-cta{justify-content:center}
  .dt-f{width:84px}
  .dt-vs{width:42px;height:42px;font-size:16px;margin-bottom:22px}
  .dt-k strong{font-size:22px}
  .dt-pz{display:none}
}
@media (prefers-reduced-motion:reduce){.dt-of i::after{animation:none}.dt-go.turn::after{animation:none}.dt-m,.dt-go{transition:none}}
`;
let cssOn = false;
const css = () => { if (cssOn) return; cssOn = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); };
const track = (e, d) => { try { window.BM && window.BM.track(e, d || ''); } catch (x) {} };
const starten = (art, wo) => { track('Duell-Karte', wo + ': ' + art); try { sessionStorage.setItem('tutor.duellStart', art); } catch (e) {} location.hash = '#/app/duell'; };

// Stand aller Duelle: aus dem Speicher, laufende alle 90 s beim Server nachfragen (wer ist dran, Spielstand)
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

// Offene Herausforderungen des Tages (duellcrew.js): wie viele noch zu haben sind – ohne Serveraufruf
function offenPill() {
  const t = ls.get('tutor.duellOffen', null);
  const frei = t && t.d === dkey() ? t.list.filter(x => !x.an).length : 3;
  const lauf = Object.values(store()).filter(x => x.tok && x.offen && !x.fertig && Date.now() - (x.u || 0) < 14 * 864e5).length;
  if (!frei || lauf >= 3) return null;
  return h('a', { class: 'dt-of', href: '#/app/duell', onclick: () => { track('Duell-Karte', 'offene Herausforderungen'); try { sessionStorage.setItem('tutor.duellOffenZiel', '1'); } catch (e) {} } },
    h('i'), frei === 1 ? L('1 offene Herausforderung wartet auf dich', '1 open challenge is waiting for you') : L(`${frei} offene Herausforderungen warten auf dich`, `${frei} open challenges are waiting for you`), h('span', { html: ico('right') }));
}

export function duellTeaser({ wo = 'heute' } = {}) {
  css();
  const el = h('section', { class: 'dt', 'data-wo': wo, 'aria-label': 'BWL-Duell' });
  let figMe = null;
  const paint = () => {
    const all = Object.entries(store()).filter(([, x]) => x.tok);
    const laufend = all.filter(([, x]) => !x.fertig), dran = laufend.filter(([, x]) => x.dran);
    const siege = all.filter(([, x]) => x.erg === 's').length;
    const vorne = dran[0] || laufend.find(([, x]) => x.gegen) || null;
    const gegner = vorne && vorne[1].gegen ? vorne[1] : null;
    const frei = eigenFrei(), tk = pro();
    const mode = (art, c, c2, icon, title, sub, tag) => h('button', { class: 'dt-m', type: 'button', style: { '--c': c, '--c2': c2 }, onclick: () => starten(art, wo) }, h('i', { html: ico(icon) }), h('b', {}, title), h('small', {}, sub), tag || null);
    const meF = h('div', { class: 'dt-f' }), opF = h('div', { class: 'dt-f' });
    const go = dran[0]
      ? h('a', { class: 'dt-go turn', href: '#/app/duell/' + dran[0][0], onclick: () => track('Duell-Karte', wo + ': weiterspielen') }, h('i', { html: ico('trophy') }), dran[0][1].gegen ? L(`Du bist dran gegen ${dran[0][1].gegen}`, `Your turn vs ${dran[0][1].gegen}`) : L('Du bist dran', 'Your turn'), h('span', { html: ico('right') }))
      : h('button', { class: 'dt-go', type: 'button', onclick: () => starten('bwl', wo) }, h('i', { html: ico('trophy') }), L('Duell starten', 'Start a duel'), h('span', { html: ico('right') }));
    el.replaceChildren(
      h('div', { class: 'dt-l' },
        h('span', { class: 'dt-eye' }, h('span', { html: ico('spark') }), L('1 gegen 1 · wie Quizduell', '1 vs 1 · quiz battle'), h('span', { class: 'dt-new' }, L('Neu', 'New'))),
        h('h2', { class: 'dt-h' }, 'BWL-', h('em', {}, L('Duell', 'Duel'))),
        h('p', { class: 'dt-p' }, L('Fordere deine Kommilitonen heraus – mit fertigen BWL-Quizzes oder einem Quiz aus deinem eigenen Skript. Runde für Runde, drei Fragen, jede mit Zeitlimit.', 'Challenge your classmates – with ready-made business quizzes or a quiz from your own slides. Round by round, three questions, each one timed.')),
        h('div', { class: 'dt-modes' },
          mode('bwl', '#5b3fc4', '#8b6cff', 'trophy', L('BWL-Quiz', 'Business quiz'), L('6 Runden · 8 Fächer · unbegrenzt', '6 rounds · 8 subjects · unlimited')),
          mode('eigen', '#e8772e', '#ffb37a', 'file', L('Aus deinem Skript', 'From your slides'), L('1 eigenes Quiz pro Tag', '1 own quiz per day'),
            h('span', { class: 'dt-tag' + (tk ? ' pro' : frei ? '' : ' used') }, tk ? L('Unbegrenzt mit Ticket', 'Unlimited with ticket') : frei ? L('Heute noch frei', 'Free today') : L('Heute genutzt – morgen wieder', 'Used today – again tomorrow')))),
        h('div', { class: 'dt-cta' }, go, all.length ? h('a', { class: 'dt-all', href: '#/app/duell' }, L(`Meine Duelle · ${all.length}`, `My duels · ${all.length}`), h('span', { html: ico('right') })) : null),
        offenPill()),
      h('div', { class: 'dt-r' },
        h('div', { class: 'dt-ar' },
          h('div', { class: 'dt-st me' }, meF, h('b', {}, L('Du', 'You'))),
          h('span', { class: 'dt-vs' }, 'VS'),
          h('div', { class: 'dt-st' }, gegner ? opF : h('div', { class: 'dt-f dt-gh' }, '?'), h('b', {}, gegner ? gegner.gegen : L('Dein Gegner', 'Your opponent')))),
        h('div', { class: 'dt-k' },
          h('div', {}, h('strong', {}, String(siege)), h('small', {}, siege === 1 ? L('Sieg', 'win') : L('Siege', 'wins'))),
          h('div', {}, h('strong', {}, String(laufend.length)), h('small', {}, L('laufend', 'running'))),
          h(dran.length ? 'a' : 'div', { class: dran.length ? 'hot' : '', ...(dran.length ? { href: '#/app/duell/' + dran[0][0] } : {}) }, h('strong', {}, String(dran.length)), h('small', {}, L('du bist dran', 'your turn')))),
        h('div', { class: 'dt-pz' }, h('span', {}, ...['krone', 'heiligenschein', 'wikinger'].map(id => h('img', { src: wdSrc(id, 'head'), alt: '', decoding: 'async', loading: 'lazy' }))), L('Wer gewinnt, bekommt ein legendäres Accessoire', 'The winner gets a legendary item'))));
    if (figMe) { const fc = figFace(meF, figMe, {}); fc.set(dran.length ? 'smug' : 'idle'); }
    if (gegner) figFace(opF, gegner.of || { p: 'max' }, {});
  };
  paint();
  myFigNow().then(f => { figMe = f; if (el.isConnected || !el.parentNode) paint(); });
  mergeFromAccount().then(() => auffrischen()).then(ch => { if (ch && el.isConnected) paint(); }).catch(() => {});
  return el;
}
