// „Was steht heute an, Ben?“ – große Tageskarte oben auf Heute (Ben 12.12.2026).
// Logik nach Structured (Zeitleiste mit farbigen Icons, Jetzt-Linie, Inbox), Sunsama (Tagesritual: reinkippen → planen →
// Offenes auf morgen), Motion/Super Productivity (Max verteilt Aufgaben in die freien Lücken um die Vorlesungen, mit Pausen,
// Fokus-Timer je Aufgabe, Export als .ics). Vorlesungen kommen aus dem Stundenplan (me.js sessionsOn: eigene Kurse + Uni-Kalender).
// Max sitzt in der Karte: Sprechblase .h5-sp (assistant.js schreibt dort auch seine Sprüche hinein – unten rechts bleibt es ruhig).
// Speicher: me.plan { 'JJJJ-MM-TT': [{ id, t, z?, d, ok, k }] }, me.planZ { Tag: { lernen, duell } }, me.planCfg – lokal und mit Konto im Konto.
import { h, ico, toast } from './util.js';
import { L, LOCALE } from './i18n.js';
import { face } from './face.js';
import * as M from './me.js';

const dk = (d = new Date()) => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const tag = (iso, n) => { const d = new Date(iso + 'T12:00'); d.setDate(d.getDate() + n); return dk(d); };
const uid = () => Math.random().toString(36).slice(2, 9);
const hm = min => String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(Math.round(min % 60)).padStart(2, '0');
const minVon = s => { const m = /^(\d{1,2}):(\d{2})$/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null; };
const minAus = ms => { const d = new Date(ms); return d.getHours() * 60 + d.getMinutes(); };
const jetztMin = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
const dauerTxt = m => m >= 60 ? String(Math.round(m / 6) / 10).replace('.', ',') + ' Std.' : m + ' Min.';
const pick = a => a[Math.floor(Math.random() * a.length)];
const ACC = { blau: ['#5aa2f7', '#1a5fc4'], lila: ['#a78bfa', '#6d4ae0'], gruen: ['#34c59a', '#0f8a6a'], orange: ['#ffb37a', '#e8772e'], pink: ['#f78fc4', '#d6337f'] };
const CFG0 = { vl: 1, duell: 1, lern: 1, luecken: 1, von: '08:00', bis: '20:00', block: 45, pause: 10, farbe: 'blau' };
const ART = {
  lernen: { c: ['#5aa2f7', '#1a5fc4'], i: 'brain' }, duell: { c: ['#a78bfa', '#6d4ae0'], i: 'trophy' }, vl: { c: ['#94a3b8', '#475569'], i: 'school' },
  aufgabe: { c: ['#34c59a', '#0f8a6a'], i: 'check' }, datei: { c: ['#ffb37a', '#e8772e'], i: 'file' }, klausur: { c: ['#fb7185', '#be123c'], i: 'exam' }
};
const me = () => M.getMe();
const cfg = () => Object.assign({}, CFG0, me().planCfg || {});
const plan = () => me().plan || {};
const eintraege = d => (plan()[d] || []).map(x => Object.assign({}, x));
const setze = (d, l) => M.updateMe(m => { const p = Object.assign({}, m.plan || {}); p[d] = l; const alt = dk(new Date(Date.now() - 30 * 864e5)); for (const k of Object.keys(p)) if (k < alt || !(p[k] || []).length) delete p[k]; m.plan = p; }, { quiet: true });
const autoZ = d => ((me().planZ || {})[d] || {});
const setAutoZ = (d, k, z) => M.updateMe(m => { const a = Object.assign({}, m.planZ || {}); const x = Object.assign({}, a[d] || {}); if (z) x[k] = z; else delete x[k]; a[d] = x; const alt = dk(new Date(Date.now() - 7 * 864e5)); for (const q of Object.keys(a)) if (q < alt) delete a[q]; m.planZ = a; }, { quiet: true });
const setCfg = patch => M.updateMe(m => { m.planCfg = Object.assign({}, CFG0, m.planCfg || {}, patch); }, { quiet: true });
const spur = (a, b) => { try { window.BM && window.BM.track(a, b); } catch (e) {} };

const CSS = `
.hp{--a1:#5aa2f7;--a2:#1a5fc4;position:relative;overflow:hidden;isolation:isolate;display:grid;gap:20px;padding:28px 30px 26px;border-radius:30px;background:var(--panel);border:1.5px solid color-mix(in srgb,var(--a2) 22%,var(--line));box-shadow:0 34px 70px -40px color-mix(in srgb,var(--a2) 75%,transparent),0 2px 0 color-mix(in srgb,var(--a2) 8%,transparent)}
.hp::before{content:"";position:absolute;inset:0 0 auto;height:6px;background:linear-gradient(90deg,var(--a1),var(--a2) 45%,#a78bfa 75%,#f7c948)}
.hp::after{content:"";position:absolute;right:-140px;top:-170px;width:440px;height:440px;border-radius:50%;z-index:-1;background:radial-gradient(closest-side,color-mix(in srgb,var(--a1) 22%,transparent),transparent)}
.hp-kopf{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:22px;align-items:center}
.hp-mx{position:relative;display:flex;align-items:flex-start}
.hp .hp-maxb{all:unset;cursor:pointer;position:relative;flex:none;width:112px;height:112px;border-radius:50%;background:radial-gradient(circle at 50% 62%,color-mix(in srgb,var(--a1) 24%,var(--panel)),var(--panel) 70%)}
.hp .hp-maxb .h5-maxf{display:block;width:112px;height:112px;filter:drop-shadow(0 12px 18px rgba(20,40,90,.2))}
.hp .hp-maxb:hover .h5-maxf{animation:hphop .6s cubic-bezier(.34,1.56,.64,1)}
.hp .hp-maxb:focus-visible{outline:3px solid var(--a2);outline-offset:3px}
@keyframes hphop{40%{transform:translateY(-8px) rotate(-4deg)}}
.hp-tx0{min-width:0;display:grid;gap:9px;justify-items:start}
.hp-dat{font:800 12.5px/1 var(--sans);letter-spacing:.12em;text-transform:uppercase;color:var(--a2)}
.hp-h{margin:0;font:900 clamp(30px,3.6vw,46px)/1.02 var(--sans);letter-spacing:-.045em;color:var(--ink);text-wrap:balance}
.hp-h em{font-style:normal;background:linear-gradient(100deg,var(--a1),var(--a2));-webkit-background-clip:text;background-clip:text;color:transparent}
html:root body .h5 .hp .h5-sp{margin:0;max-width:64ch;padding:11px 16px;border-radius:4px 18px 18px 18px;background:color-mix(in srgb,var(--a1) 10%,var(--panel));border:1px solid color-mix(in srgb,var(--a1) 30%,var(--line));color:var(--ink);font:650 14.5px/1.45 var(--sans);box-shadow:none}
html:root body .h5 .hp .h5-sp::before{display:none}
.hp-sp-neu{animation:hpsp .45s cubic-bezier(.34,1.56,.64,1)}
@keyframes hpsp{from{opacity:0;transform:translateY(6px) scale(.97)}}
.hp-chips{display:flex;flex-wrap:wrap;gap:8px}
.hp-chip{display:inline-flex;align-items:center;gap:7px;padding:7px 12px;border-radius:12px;font:750 13px/1.1 var(--sans);background:color-mix(in srgb,var(--a1) 12%,var(--panel));color:color-mix(in srgb,var(--a2) 80%,var(--ink))}
.hp-chip .ico{width:15px;height:15px}
.hp-chip.rot{background:color-mix(in srgb,#fb7185 14%,var(--panel));color:#9f1239}.hp-chip.gruen{background:color-mix(in srgb,#34c59a 15%,var(--panel));color:#065f46}
:root[data-theme="dark"] .hp-chip.rot{color:#fda4af}:root[data-theme="dark"] .hp-chip.gruen{color:#6ee7b7}
.hp-re{display:grid;justify-items:center;gap:12px;align-self:start}
.hp-ring{position:relative;width:100px;height:100px}
.hp-ring svg{width:100%;height:100%;transform:rotate(-90deg)}
.hp-ring circle{fill:none;stroke-width:9;stroke-linecap:round}
.hp-ring .bg{stroke:color-mix(in srgb,var(--a1) 14%,var(--panel))}.hp-ring .fg{transition:stroke-dashoffset .9s cubic-bezier(.3,1,.4,1)}
.hp-ring b{position:absolute;inset:0;display:grid;place-items:center;align-content:center;font:900 23px/1 var(--sans);color:var(--ink)}
.hp-ring b small{display:block;margin-top:4px;font:700 10.5px/1 var(--sans);color:var(--mute);text-align:center}
.hp-gear{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:6px;padding:8px 12px;border-radius:12px;font:750 12.5px/1 var(--sans);color:var(--mute);border:1px solid var(--line);background:var(--panel)}
.hp-gear:hover,.hp-gear[aria-expanded="true"]{color:var(--a2);border-color:color-mix(in srgb,var(--a2) 40%,var(--line))}.hp-gear .ico{width:15px;height:15px}
.hp-wz{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:10px;align-items:center}
.hp-pf{all:unset;cursor:pointer;display:grid;place-items:center;width:38px;height:38px;border-radius:12px;color:var(--mute);border:1px solid var(--line)}
.hp-pf:hover{color:var(--a2);border-color:var(--a2)}.hp-pf .ico{width:18px;height:18px}
.hp-woche{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:8px}
.hp-tag{all:unset;box-sizing:border-box;cursor:pointer;position:relative;display:grid;justify-items:center;gap:4px;padding:10px 4px 11px;border-radius:16px;border:1.5px solid var(--line);background:var(--panel);transition:transform .15s,border-color .15s}
.hp-tag:hover{transform:translateY(-2px);border-color:color-mix(in srgb,var(--a2) 45%,var(--line))}
.hp-tag small{font:750 11.5px/1 var(--sans);color:var(--mute);text-transform:uppercase;letter-spacing:.06em}
.hp-tag b{font:900 21px/1 var(--sans);color:var(--ink)}
.hp-tag i{display:flex;gap:3px;height:6px}.hp-tag i span{width:6px;height:6px;border-radius:50%;background:var(--a1)}.hp-tag i span.ok{background:#22c55e}.hp-tag i span.vl{background:#94a3b8}
.hp-tag.heute{border-color:var(--a2)}
.hp-tag.on{background:linear-gradient(150deg,var(--a1),var(--a2));border-color:transparent;box-shadow:0 12px 22px -12px var(--a2)}
.hp-tag.on small,.hp-tag.on b{color:#fff}.hp-tag.on i span{background:rgba(255,255,255,.9)}
.hp-tag .hp-kt{position:absolute;top:-8px;left:50%;transform:translateX(-50%);padding:3px 6px;border-radius:7px;background:#e11d48;color:#fff;font:800 9px/1 var(--sans);letter-spacing:.05em;white-space:nowrap}
.hp-body{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(300px,1fr);gap:22px;align-items:start}
.hp-zl{position:relative;display:grid;gap:8px;min-height:140px;align-content:start}
.hp-zl::before{content:"";position:absolute;left:93px;top:24px;bottom:24px;width:2px;border-radius:2px;background:linear-gradient(color-mix(in srgb,var(--a1) 30%,var(--line)),var(--line))}
.hp-it{position:relative;display:grid;grid-template-columns:58px 46px minmax(0,1fr) auto;gap:12px;align-items:center;padding:8px 10px 8px 0;border-radius:18px;transition:background .15s,opacity .2s}
.hp-it:hover{background:color-mix(in srgb,var(--a1) 6%,transparent)}
.hp-it.hp-neu{animation:hpsp .45s cubic-bezier(.34,1.56,.64,1)}
.hp-it[draggable="true"]{cursor:grab}.hp-it.zieh{opacity:.35}.hp-it.ueber{box-shadow:inset 0 3px 0 var(--a2)}
.hp-zeit{all:unset;box-sizing:border-box;justify-self:end;cursor:pointer;font:800 13.5px/1.1 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--mute);font-variant-numeric:tabular-nums;text-align:right;padding:4px 2px;border-radius:6px}
.hp-zeit small{display:block;font-size:11px;font-weight:600;opacity:.8}
.hp-zeit:hover{color:var(--a2)}.hp-zeit.fest{cursor:default}.hp-zeit.fest:hover{color:var(--mute)}
.hp-zeit input{width:84px;font:700 13px/1 var(--sans);padding:4px;border-radius:8px;border:1.5px solid var(--a2);background:var(--panel);color:var(--ink)}
.hp-ic{position:relative;z-index:1;display:grid;place-items:center;width:46px;height:46px;border-radius:50%;color:#fff;background:linear-gradient(140deg,var(--c1),var(--c2));box-shadow:0 0 0 5px var(--panel),0 10px 18px -10px var(--c2)}
.hp-ic .ico{width:21px;height:21px}
.hp-tx{min-width:0;display:grid;gap:3px}
.hp-tx b{font:800 15.5px/1.25 var(--sans);color:var(--ink);overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.hp-tx small{font:600 12.5px/1.3 var(--sans);color:var(--mute);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hp-it.ok .hp-tx b{text-decoration:line-through;color:var(--mute)}.hp-it.ok .hp-ic{filter:grayscale(.7);opacity:.6}
.hp-it.vorbei:not(.ok){opacity:.62}
.hp-it.laeuft{background:color-mix(in srgb,var(--a1) 9%,var(--panel));box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--a2) 40%,transparent)}
.hp-fb{position:absolute;left:128px;right:12px;bottom:5px;height:4px;border-radius:4px;background:color-mix(in srgb,var(--a1) 18%,transparent);overflow:hidden}
.hp-fb i{display:block;height:100%;width:100%;background:linear-gradient(90deg,var(--a1),var(--a2));transform-origin:left;transition:transform 1s linear}
.hp-ak{display:flex;align-items:center;gap:6px}
.hp-ok{all:unset;cursor:pointer;display:grid;place-items:center;width:36px;height:36px;border-radius:50%;border:2px solid color-mix(in srgb,var(--mute) 45%,transparent);color:transparent;transition:all .15s;box-sizing:border-box}
.hp-ok:hover{border-color:#22c55e;color:#22c55e}
.hp-ok.an{background:#22c55e;border-color:#22c55e;color:#fff;animation:hpok .45s cubic-bezier(.3,1.6,.5,1)}
@keyframes hpok{50%{transform:scale(1.28)}}
.hp-ok .ico{width:18px;height:18px}
.hp-fo{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:34px;height:34px;border-radius:999px;color:var(--a2);background:color-mix(in srgb,var(--a1) 14%,var(--panel));opacity:0;transition:opacity .15s;box-sizing:border-box}
.hp-it:hover .hp-fo,.hp-fo.an,.hp-fo:focus-visible{opacity:1}.hp-fo .ico{width:15px;height:15px}
.hp-fo.an{padding:0 12px;font:800 13px/1 ui-monospace,Menlo,monospace;color:#fff;background:linear-gradient(110deg,var(--a1),var(--a2))}
.hp-fo span:empty{display:none}
.hp-go{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:6px;height:38px;padding:0 15px;border-radius:999px;color:#fff;background:linear-gradient(110deg,var(--c1),var(--c2));font:800 13.5px/1 var(--sans);box-shadow:0 8px 16px -10px var(--c2);white-space:nowrap;transition:transform .15s}
.hp-go:hover{transform:translateY(-1px)}.hp-go .ico{width:14px;height:14px}
.hp-x{all:unset;cursor:pointer;display:grid;place-items:center;width:28px;height:28px;border-radius:8px;color:var(--mute);opacity:0;transition:opacity .15s}
.hp-it:hover .hp-x,.hp-x:focus-visible{opacity:1}.hp-x:hover{background:#fee2e2;color:#b91c1c}.hp-x .ico{width:15px;height:15px}
.hp-jetzt{position:relative;display:grid;grid-template-columns:58px 1fr;gap:12px;align-items:center;height:16px}
.hp-jetzt b{justify-self:end;font:850 11.5px/1 var(--sans);color:#e11d48;letter-spacing:.02em}
.hp-jetzt i{position:relative;height:2px;background:#e11d48;border-radius:2px;margin-left:23px}
.hp-jetzt i::before{content:"";position:absolute;left:-6px;top:-4px;width:10px;height:10px;border-radius:50%;background:#e11d48;box-shadow:0 0 0 4px color-mix(in srgb,#e11d48 20%,transparent)}
.hp-lu{display:grid;grid-template-columns:58px 46px minmax(0,1fr) auto;gap:12px;align-items:center;padding:2px 10px 2px 0}
.hp-lu .hp-zeit{cursor:default}.hp-lu .hp-zeit:hover{color:var(--mute)}
.hp-lu .hp-lui{justify-self:center;width:14px;height:14px;border-radius:50%;border:2px dashed color-mix(in srgb,var(--a2) 50%,var(--line));background:var(--panel);position:relative;z-index:1}
.hp-lu span.t{font:650 13.5px/1.3 var(--sans);color:var(--mute)}
.hp-lu button{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:5px;padding:7px 12px;border-radius:999px;border:1.5px dashed color-mix(in srgb,var(--a2) 55%,var(--line));color:var(--a2);font:800 12.5px/1 var(--sans);white-space:nowrap}
.hp-lu button:hover{background:color-mix(in srgb,var(--a1) 10%,var(--panel));border-style:solid}.hp-lu button .ico{width:13px;height:13px}
.hp-leer{display:grid;justify-items:center;gap:8px;padding:30px 18px;border-radius:20px;border:2px dashed color-mix(in srgb,var(--a1) 30%,var(--line));text-align:center;color:var(--mute);font:600 14px/1.5 var(--sans)}
.hp-leer b{color:var(--ink);font:850 17px/1.2 var(--sans)}
.hp-rein{display:grid;gap:12px;align-content:start;padding:20px;border-radius:24px;background:linear-gradient(165deg,color-mix(in srgb,var(--a1) 9%,var(--panel)),color-mix(in srgb,var(--a1) 4%,var(--panel)));border:1px solid color-mix(in srgb,var(--a1) 22%,var(--line))}
.hp-rein h3{margin:0;font:850 17px/1.2 var(--sans);color:var(--ink)}
.hp-rein h3 small{display:block;margin-top:5px;font:600 12.5px/1.4 var(--sans);color:var(--mute)}
.hp-form{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1.1fr);gap:8px}
.hp-form input,.hp-form select,.hp-cfg input,.hp-cfg select{height:46px;padding:0 12px;border-radius:14px;border:1.5px solid color-mix(in srgb,var(--a1) 25%,var(--line));background:var(--panel);color:var(--ink);font:600 14.5px/1 var(--sans);min-width:0;width:100%;box-sizing:border-box}
.hp-form input:first-child{grid-column:1/-1}
.hp-form input:focus,.hp-form select:focus,.hp-cfg input:focus,.hp-cfg select:focus{outline:none;border-color:var(--a2);box-shadow:0 0 0 4px color-mix(in srgb,var(--a2) 14%,transparent)}
.hp-add{all:unset;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:7px;height:46px;border-radius:14px;color:#fff;background:linear-gradient(110deg,var(--a1),var(--a2));font:800 14.5px/1 var(--sans);box-shadow:0 12px 22px -14px var(--a2)}
.hp-add:hover{filter:brightness(1.06)}.hp-add .ico{width:17px;height:17px}
.hp-drop{display:grid;justify-items:center;gap:5px;padding:18px 12px;border-radius:18px;border:2px dashed color-mix(in srgb,var(--a2) 35%,var(--line));background:var(--panel);text-align:center;cursor:pointer;transition:all .15s}
.hp-drop:hover{border-color:var(--a2)}
.hp-drop.drag{border-color:var(--a2);background:color-mix(in srgb,var(--a1) 10%,var(--panel));transform:scale(1.02)}
.hp-drop .ico{width:28px;height:28px;color:var(--a2)}
.hp-drop b{font:800 14.5px/1.25 var(--sans);color:var(--ink)}.hp-drop small{font:600 12px/1.35 var(--sans);color:var(--mute)}
.hp-plan{all:unset;cursor:pointer;position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;gap:10px;height:54px;border-radius:16px;color:#2b1a00;background:linear-gradient(110deg,#fbd360,#f59e0b);font:900 16px/1 var(--sans);box-shadow:0 16px 26px -14px rgba(245,158,11,.95),inset 0 -3px 0 rgba(0,0,0,.1);transition:transform .15s}
.hp-plan::after{content:"";position:absolute;top:0;bottom:0;left:0;width:30%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.6),transparent);transform:translate3d(-140%,0,0) skewX(-20deg);animation:hpglanz 3.4s ease-in-out infinite}
@keyframes hpglanz{0%,58%{transform:translate3d(-140%,0,0) skewX(-20deg)}100%{transform:translate3d(440%,0,0) skewX(-20deg)}}
.hp-plan:hover{transform:translateY(-1px)}.hp-plan .ico{width:19px;height:19px}
.hp-row{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 16px}
.hp-lk{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:6px;font:750 13px/1 var(--sans);color:var(--a2);padding:6px 2px}
.hp-lk:hover{text-decoration:underline}.hp-lk .ico{width:14px;height:14px}
.hp-sp2{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:16px;background:var(--panel);border:1px solid var(--line);text-decoration:none;color:inherit}
.hp-sp2:hover{border-color:var(--a2)}
.hp-sp2 .hp-ic{flex:none;width:38px;height:38px;box-shadow:none}.hp-sp2 .hp-ic .ico{width:18px;height:18px}
.hp-sp2 b{display:block;font:800 14px/1.2 var(--sans);color:var(--ink)}.hp-sp2 small{display:block;margin-top:2px;font:600 12px/1.35 var(--sans);color:var(--mute)}
.hp-cfg{display:grid;gap:16px;padding:20px;border-radius:22px;background:color-mix(in srgb,var(--a1) 6%,var(--panel));border:1px solid color-mix(in srgb,var(--a1) 22%,var(--line));animation:hpsp .35s cubic-bezier(.34,1.56,.64,1)}
.hp-cfg h3{margin:0;font:850 16px/1.2 var(--sans);color:var(--ink)}
.hp-cg{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px}
.hp-cfg label.f{display:grid;gap:6px;font:750 12.5px/1.2 var(--sans);color:var(--mute)}
.hp-sw{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 14px;border-radius:14px;background:var(--panel);border:1px solid var(--line);cursor:pointer;font:700 14px/1.25 var(--sans);color:var(--ink)}
html:root .hp-sw input{appearance:none;-webkit-appearance:none;width:42px;height:24px;border-radius:999px;background:color-mix(in srgb,var(--mute) 35%,transparent);position:relative;cursor:pointer;flex:none;transition:background .2s;margin:0;border:0;padding:0;box-shadow:none}
.hp-sw input::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:transform .2s}
html:root .hp-sw input:checked{background:var(--a2)}.hp-sw input:checked::after{transform:translateX(18px)}
.hp-farben{display:flex;gap:12px;flex-wrap:wrap;padding:4px}
.hp-fa{all:unset;cursor:pointer;width:34px;height:34px;border-radius:50%;background:linear-gradient(140deg,var(--f1),var(--f2));box-shadow:0 0 0 3px var(--panel),0 0 0 4px var(--line);transition:transform .15s}
.hp-fa:hover{transform:scale(1.1)}.hp-fa.on{box-shadow:0 0 0 3px var(--panel),0 0 0 5px var(--f2)}
.hp-konf{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:5}
.hp-konf i{position:absolute;width:9px;height:14px;border-radius:2px}
@media (max-width:980px){.hp-body{grid-template-columns:1fr}}
@media (max-width:760px){.hp{padding:18px 14px 18px;border-radius:24px;gap:16px}.hp-kopf{grid-template-columns:76px minmax(0,1fr) auto;grid-template-areas:'max dat gear' 'max h h' 'sp sp sp' 'chips chips re';gap:8px 12px}.hp-tx0,.hp-re{display:contents}.hp-mx{grid-area:max;align-self:center}.hp-dat{grid-area:dat;align-self:end;font-size:11px;letter-spacing:.08em}.hp-h{grid-area:h;align-self:start;font-size:26px}html:root body .h5 .hp .h5-sp{grid-area:sp;margin-top:6px}.hp-chips{grid-area:chips;align-self:center}.hp-ring{grid-area:re;width:58px;height:58px;align-self:center}.hp-ring b{font-size:14px}.hp-ring b small{display:none}.hp-gear{grid-area:gear;align-self:start;padding:7px;font-size:0;gap:0}.hp-gear .ico{width:17px;height:17px}
  .hp .hp-maxb,.hp .hp-maxb .h5-maxf{width:76px;height:76px}
  .hp-wz{grid-template-columns:1fr}.hp-pf{display:none}.hp-woche{gap:4px}.hp-tag{padding:9px 2px 9px;border-radius:12px}.hp-tag b{font-size:17px}.hp-tag small{font-size:10px}
  .hp-it,.hp-lu{grid-template-columns:42px 38px minmax(0,1fr) auto;gap:8px}.hp-zl::before{left:68px}.hp-ic{width:38px;height:38px}.hp-ic .ico{width:18px;height:18px}.hp-fb{left:96px}.hp-zeit{font-size:12px}.hp-zeit small{display:none}
  .hp-tx b{font-size:14.5px}.hp-ak{gap:4px}.hp-fo:not(.an){display:none}.hp-x{opacity:1;width:24px}.hp-ok{width:32px;height:32px}.hp-go{height:34px;padding:0 12px;font-size:12.5px}.hp-lu span.t{font-size:12.5px}
  .hp-form{grid-template-columns:1fr 1fr}.hp-form .hp-add{grid-column:1/-1}}
@media (prefers-reduced-motion:reduce){.hp *{animation:none!important;transition:none!important}}
`;
let cssOn = false;
const css = () => { if (cssOn) return; cssOn = true; const s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); };

// Kalender-Datei (.ics) eines Tages: alle Einträge mit Uhrzeit (nicht die Vorlesungen – die stehen schon im Uni-Kalender)
function icsTag(datum, liste) {
  const z = s => s.replace(/[-:]/g, ''), esc = s => String(s).replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
  const ev = liste.filter(x => x.z && x.k !== 'vl').map(x => { const a = minVon(x.z), b = a + (x.d || 30), t = z(datum); return ['BEGIN:VEVENT', 'UID:' + String(x.id).replace('@', '') + '-' + t + '@bwlmax.de', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''), 'DTSTART:' + t + 'T' + z(hm(a)) + '00', 'DTEND:' + t + 'T' + z(hm(b)) + '00', 'SUMMARY:' + esc(x.t), 'END:VEVENT']; });
  if (!ev.length) { toast(L('Noch nichts mit Uhrzeit – lass Max erst deinen Tag planen.', 'Nothing with a time yet – let Max plan your day first.')); return; }
  const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BWL Max//Heute//DE', 'CALSCALE:GREGORIAN', ...ev.flat(), 'END:VCALENDAR'].join('\r\n') + '\r\n';
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar;charset=utf-8' })); a.download = 'BWL Max – ' + datum + '.ics'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  spur('Heute-Plan', 'ICS');
}

// info.lernen: { t, sub, go, ok, thema } – heutiges Lernthema aus dem Lernplan (mission.js); info.klausur: { name, tage, iso } – live gelesen
export function heutePlan({ name = '', info = {} } = {}) {
  css();
  const LN = () => info.lernen || null, KL = () => info.klausur || null;
  const heute = dk();
  let sel = heute, wo = 0, zieh = null, neuId = null, cfgOffen = false, gesagt = 0;
  const card = h('section', { class: 'hp', 'aria-label': L('Dein Tag', 'Your day') });
  // Max in der Karte (Klick = er plant deinen Tag), daneben seine Sprechblase
  const maxF = h('span', { class: 'h5-maxf' }); face(maxF, { follow: true });
  const pulse = (m, ms = 1300) => { try { maxF.__face.pulse(m, ms); } catch (e) {} };
  const maxBtn = h('button', { class: 'hp-maxb', type: 'button', title: L('Max, plane meinen Tag', 'Max, plan my day'), 'aria-label': L('Max, plane meinen Tag', 'Max, plan my day'), onclick: () => maxPlant() }, maxF);
  const blase = h('p', { class: 'h5-sp' });
  const sag = (txt, mood = 'happy') => { gesagt = Date.now(); blase.classList.remove('h5-quip'); blase.replaceChildren(h('span', {}, txt)); blase.classList.remove('hp-sp-neu'); void blase.offsetWidth; blase.classList.add('hp-sp-neu'); pulse(mood); };
  const datum = h('span', { class: 'hp-dat' }), titel = h('h2', { class: 'hp-h' }), chips = h('div', { class: 'hp-chips' });
  const ring = h('div', { class: 'hp-ring', title: L('Erledigt', 'Done') });
  const gear = h('button', { class: 'hp-gear', type: 'button', 'aria-expanded': 'false', onclick: () => { cfgOffen = !cfgOffen; malen(); if (cfgOffen) spur('Heute-Plan', 'Anpassen'); } }, h('span', { html: ico('tune') }), L('Anpassen', 'Customise'));
  const woche = h('div', { class: 'hp-woche' });
  const wz = h('div', { class: 'hp-wz' }, h('button', { class: 'hp-pf', type: 'button', 'aria-label': L('Woche zurück', 'Previous week'), html: ico('left'), onclick: () => { wo--; malen(); } }), woche, h('button', { class: 'hp-pf', type: 'button', 'aria-label': L('Woche vor', 'Next week'), html: ico('right'), onclick: () => { wo++; malen(); } }));
  const zl = h('div', { class: 'hp-zl' }), cfgEl = h('div', { hidden: true });
  const konf = h('div', { class: 'hp-konf', 'aria-hidden': 'true' });

  // Automatische Einträge: Lernthema (Lernplan), Tagesduell, Vorlesungen (Stundenplan)
  let F = null;
  import('./fdt.js').then(m => { F = m; if (card.isConnected || !card.parentNode) malen(); addEventListener('bm:tdu', () => card.isConnected && malen()); }).catch(() => {});
  const autos = d => {
    const c = cfg(), az = autoZ(d), out = [];
    if (c.vl) { try { for (const s of M.sessionsOn(new Date(d + 'T12:00'))) out.push({ id: '@vl' + s.s, k: 'vl', t: s.t, z: hm(minAus(s.s)), d: Math.max(15, Math.round((s.e - s.s) / 6e4)), sub: [hm(minAus(s.s)) + '–' + hm(minAus(s.e)), s.o, s.art].filter(Boolean).join(' · '), fest: 1, col: s.col || '', ok: d < heute || (d === heute && s.e < Date.now()) }); } catch (e) {} }
    const lernen = LN(); if (d === heute && c.lern && lernen) out.push({ id: '@lernen', k: 'lernen', t: lernen.t, sub: lernen.sub, ok: !!lernen.ok, go: lernen.go, los: L('Los', 'Go'), z: az.lernen, d: c.block });
    if (d === heute && c.duell && F) { let g = null; try { g = F.tagesGegner(); } catch (e) {} if (g) out.push({ id: '@duell', k: 'duell', t: L(`Tagesduell gegen ${g.n}`, `Daily duel vs ${g.n}`), sub: L('3 Runden · Sieg = 1 Dreh am Automaten', '3 rounds · win = 1 spin'), ok: !!F.heuteGespielt(), go: () => F.openTagesquiz(), los: L('Annehmen', 'Accept'), z: az.duell, d: 10 }); }
    return out;
  };
  const alleVon = d => [...autos(d), ...eintraege(d).map(x => Object.assign(x, { eigen: 1 }))];
  const sauber = l => l.map(x => { const y = Object.assign({}, x); delete y.eigen; return y; });

  function hinzu(t, z, d, k = 'aufgabe') {
    t = String(t || '').trim().slice(0, 140); if (!t) return null;
    const l = eintraege(sel); const x = { id: uid(), t, k, ok: 0, d: +d || (k === 'datei' ? 60 : 30) }; if (z && minVon(z) != null) x.z = z;
    l.push(x); setze(sel, l); neuId = x.id; malen(); spur('Heute-Plan', 'Eintrag ' + k); return x;
  }
  const zeitSetzen = (x, z) => { if (x.eigen) { const l = eintraege(sel), y = l.find(q => q.id === x.id); if (!y) return; if (z) y.z = z; else delete y.z; setze(sel, l); } else setAutoZ(sel, x.k, z); malen(); };
  // Freie Lücken zwischen Tagesbeginn und Feierabend (ohne Vorlesungen + 15 Min. Weg, ohne Einträge mit Uhrzeit)
  function luecken(d, liste) {
    const c = cfg(); let a = minVon(c.von) ?? 480; const e = minVon(c.bis) ?? 1200;
    if (d === heute) a = Math.max(a, Math.ceil((jetztMin() + 5) / 15) * 15);
    const busy = liste.filter(x => x.z && !(x.ok && x.eigen)).map(x => [minVon(x.z), minVon(x.z) + (x.d || 30) + (x.k === 'vl' ? 15 : 0)]).sort((p, q) => p[0] - q[0]);
    const frei = []; let t = a;
    for (const [s, en] of busy) { if (s > t) frei.push([t, Math.min(s, e)]); t = Math.max(t, en); if (t >= e) break; }
    if (t < e) frei.push([t, e]);
    return frei.filter(([s, en]) => en - s >= 30);
  }
  // Max plant: offene Einträge ohne Uhrzeit in die freien Lücken, Lernthema zuerst, Blöcke mit Pausen
  function maxPlant() {
    const c = cfg(), liste = alleVon(sel), frei = luecken(sel, liste);
    const offen = liste.filter(x => !x.ok && !x.z && x.k !== 'vl').sort((p, q) => (q.k === 'lernen') - (p.k === 'lernen'));
    if (!offen.length) { sag(liste.some(x => !x.ok && x.k !== 'vl') ? L('Steht schon alles mit Uhrzeit drin. Tipp auf eine Uhrzeit, wenn du etwas schieben willst.', 'Everything already has a time. Tap a time to move something.') : L('Gib mir erst was zu tun – schreib rechts rein, was ansteht.', 'Give me something to do first – add what’s due on the right.'), 'smug'); return; }
    const l = eintraege(sel); let n = 0, rest = 0;
    for (const x of offen) {
      const dauer = x.k === 'lernen' ? c.block : (x.d || 30);
      const i = frei.findIndex(([s, e]) => e - s >= dauer); if (i < 0) { rest++; continue; }
      const s = frei[i][0], z = hm(s); frei[i][0] = s + dauer + c.pause; if (frei[i][1] - frei[i][0] < 15) frei.splice(i, 1);
      if (x.eigen) { const y = l.find(q => q.id === x.id); if (y) y.z = z; } else setAutoZ(sel, x.k, z);
      n++;
    }
    setze(sel, l); malen();
    const vl = liste.some(x => x.k === 'vl' && !x.ok);
    sag(n ? L(`Erledigt: ${n} ${n === 1 ? 'Block' : 'Blöcke'} eingeplant${vl ? ', schön um deine Vorlesungen herum' : ''}, mit ${c.pause} Min. Pause dazwischen.${rest ? ` ${rest} ${rest === 1 ? 'passt' : 'passen'} heute nicht mehr rein – schieb das auf morgen.` : ''}`, `Done: ${n} block${n === 1 ? '' : 's'} scheduled${vl ? ' around your lectures' : ''}, with ${c.pause}-min breaks.${rest ? ` ${rest} won’t fit today – move it to tomorrow.` : ''}`) : L('Heute ist kein Platz mehr frei. Schieb Offenes auf morgen – ich plan’s dir dort ein.', 'No free time left today. Move open tasks to tomorrow – I’ll plan them there.'), n ? 'happy' : 'smug');
    spur('Heute-Plan', 'Max plant');
  }
  function aufMorgen() {
    const l = eintraege(sel), offen = l.filter(x => !x.ok); if (!offen.length) return;
    const m = tag(sel, 1), lm = eintraege(m); offen.forEach(x => { delete x.z; lm.push(x); });
    setze(m, lm); setze(sel, l.filter(x => x.ok)); malen();
    sag(L(`${offen.length} ${offen.length === 1 ? 'Aufgabe liegt' : 'Aufgaben liegen'} jetzt auf morgen. Kein Stress – morgen plan ich das für dich ein.`, `${offen.length} task${offen.length === 1 ? '' : 's'} moved to tomorrow. No stress.`), 'happy');
  }
  const dateien = fs => { fs = [...(fs || [])]; if (!fs.length) return; fs.forEach(f => hinzu(L(`„${String(f.name).replace(/\.[^.]+$/, '')}“ durcharbeiten`, `Work through “${String(f.name).replace(/\.[^.]+$/, '')}”`), '', 60, 'datei')); import('./app.js').then(A => A.startUpload(fs)).catch(() => {}); sag(L('Hab ich. Liegt in deiner Bibliothek und steht als Aufgabe im Plan – tipp auf mich, dann plan ich es ein.', 'Got it. It’s in your library and on your plan – tap me and I’ll schedule it.')); };

  // Fokus-Timer je Aufgabe (wie Pomodoro, Länge = Dauer der Aufgabe)
  let fokus = null, fokusT = 0;
  try { fokus = JSON.parse(sessionStorage.getItem('bm.hpFokus') || 'null'); } catch (e) {}
  const fokusSpeichern = () => { try { fokus ? sessionStorage.setItem('bm.hpFokus', JSON.stringify(fokus)) : sessionStorage.removeItem('bm.hpFokus'); } catch (e) {} };
  const fokusStart = x => { const d = x.d || 25; fokus = { id: x.id, tag: sel, end: Date.now() + d * 6e4, dauer: d * 6e4 }; fokusSpeichern(); malen(); sag(L(`Fokus an: ${d} Minuten nur „${x.t}“. Handy weg, ich pass auf.`, `Focus on: ${d} minutes of “${x.t}” only. Phone away.`), 'happy'); spur('Heute-Plan', 'Fokus'); };
  const uhr = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
  const fokusTick = () => {
    clearTimeout(fokusT); if (!fokus || !card.isConnected) return;
    const rest = fokus.end - Date.now(), b = card.querySelector('.hp-fo.an span:last-child'), bar = card.querySelector('.hp-fb i');
    if (rest <= 0) { const l = eintraege(fokus.tag), y = l.find(q => q.id === fokus.id); if (y) { y.ok = 1; setze(fokus.tag, l); } fokus = null; fokusSpeichern(); malen(); try { import('./quizton.js').then(T => T.sfx('sieg')); } catch (e) {} sag(L('Fokus-Block geschafft! Abgehakt. 5 Minuten Pause, dann weiter.', 'Focus block done! Checked off. 5-minute break, then on.'), 'happy'); return; }
    if (b) b.textContent = uhr(rest);
    if (bar) bar.style.transform = `scaleX(${1 - rest / fokus.dauer})`;
    fokusT = setTimeout(fokusTick, 1000);
  };

  // Eingabe rechts
  const inT = h('input', { type: 'text', placeholder: L('Was musst du erledigen? z. B. Übungsblatt 3', 'What do you need to do? e.g. problem set 3'), maxlength: '140', 'aria-label': L('Neue Aufgabe', 'New task') });
  const inZ = h('input', { type: 'time', 'aria-label': L('Uhrzeit (optional)', 'Time (optional)'), title: L('Uhrzeit – leer lassen, dann plant Max', 'Time – leave empty and Max plans it') });
  const inD = h('select', { 'aria-label': L('Dauer', 'Duration') }, [15, 30, 45, 60, 90, 120].map(m => h('option', { value: m, selected: m === 30 }, dauerTxt(m))));
  const add = () => { const x = hinzu(inT.value, inZ.value, inD.value); if (!x) { inT.focus(); return; } inT.value = ''; inZ.value = ''; inT.focus(); if (Date.now() - gesagt > 4000) sag(x.z ? L(`Steht drin: ${x.z} Uhr „${x.t}“.`, `Added: ${x.z} “${x.t}”.`) : L('Notiert. Sammel ruhig alles – dann tipp auf mich und ich verteil es auf den Tag.', 'Noted. Add everything – then tap me and I’ll spread it over the day.'), 'happy'); };
  inT.addEventListener('keydown', e => { if (e.key === 'Enter') add(); });
  const datei = h('input', { type: 'file', multiple: true, hidden: true, accept: '.pdf,.ppt,.pptx,.doc,.docx,.txt,.md,image/*' });
  datei.onchange = () => { dateien(datei.files); datei.value = ''; };
  const drop = h('div', { class: 'hp-drop', role: 'button', tabindex: '0', onclick: () => datei.click(), onkeydown: e => { if (e.key === 'Enter') datei.click(); } }, h('span', { html: ico('upload') }), h('b', {}, L('Notizen, Fotos oder Skripte reinziehen', 'Drop notes, photos or slides')), h('small', {}, L('Max legt sie in deine Bibliothek und plant sie als Aufgabe ein', 'Max adds them to your library and plans them in')), datei);
  ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('drag'); }));
  drop.addEventListener('dragleave', () => drop.classList.remove('drag'));
  drop.addEventListener('drop', e => { e.preventDefault(); e.stopPropagation(); drop.classList.remove('drag'); dateien(e.dataTransfer && e.dataTransfer.files); });
  const morgenK = h('button', { class: 'hp-lk', type: 'button', onclick: aufMorgen }, h('span', { html: ico('right') }), L('Offenes auf morgen', 'Open tasks to tomorrow'));
  const icsK = h('button', { class: 'hp-lk', type: 'button', onclick: () => icsTag(sel, alleVon(sel)) }, h('span', { html: ico('download') }), L('In meinen Kalender', 'Add to my calendar'));
  const spSlot = h('div');
  const rein = h('div', { class: 'hp-rein' },
    h('h3', {}, L('Alles reinkippen – Max organisiert', 'Dump it all in – Max organises'), h('small', {}, L('Aufgaben, Abgaben, Termine. Ohne Uhrzeit verteilt Max sie in deine freien Lücken.', 'Tasks, deadlines, appointments. Without a time, Max fits them into your free gaps.'))),
    h('div', { class: 'hp-form' }, inT, inZ, inD, h('button', { class: 'hp-add', type: 'button', onclick: add }, h('span', { html: ico('plus') }), L('Rein damit', 'Add'))),
    drop, h('button', { class: 'hp-plan', type: 'button', onclick: maxPlant }, h('span', { html: ico('spark') }), L('Max, plane meinen Tag', 'Max, plan my day')),
    h('div', { class: 'hp-row' }, morgenK, icsK), spSlot);

  card.append(konf,
    h('div', { class: 'hp-kopf' }, h('div', { class: 'hp-mx' }, maxBtn), h('div', { class: 'hp-tx0' }, datum, titel, blase, chips), h('div', { class: 'hp-re' }, ring, gear)),
    cfgEl, wz, h('div', { class: 'hp-body' }, zl, rein));

  function konfetti() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const farben = ['#5aa2f7', '#a78bfa', '#34c59a', '#f7c948', '#fb7185'], r = card.getBoundingClientRect(), ox = r.width - 90, oy = 80;
    for (let i = 0; i < 46; i++) { const p = h('i', { style: { left: ox + 'px', top: oy + 'px', background: farben[i % 5] } }); konf.appendChild(p); const a = Math.random() * Math.PI * 2, v = 120 + Math.random() * 260;
      try { p.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * v}px,${Math.sin(a) * v * .6 + 260}px) rotate(${Math.random() * 720}deg)`, opacity: 0 }], { duration: 1400 + Math.random() * 600, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => p.remove(); } catch (e) { p.remove(); } }
  }
  function abhaken(x) {
    const l = eintraege(sel), y = l.find(q => q.id === x.id); if (!y) return;
    y.ok = y.ok ? 0 : 1; if (fokus && fokus.id === y.id) { fokus = null; fokusSpeichern(); }
    setze(sel, l); neuId = null; malen();
    if (!y.ok) return;
    try { import('./quizton.js').then(T => T.sfx('richtig')); } catch (e) {}
    const offen = alleVon(sel).filter(q => !q.ok && q.k !== 'vl').length;
    if (!offen) { konfetti(); sag(L(`Alles erledigt${name ? ', ' + name : ''}! Feierabend – morgen machen wir weiter.`, `All done${name ? ', ' + name : ''}! Time off – see you tomorrow.`), 'happy'); spur('Heute-Plan', 'Alles erledigt'); }
    else if (Date.now() - gesagt > 3000) sag(pick([L('Weg damit. Nächstes!', 'Gone. Next!'), L(`Stark. Noch ${offen} offen.`, `Nice. ${offen} left.`), L('Abgehakt. Fühlt sich gut an, oder?', 'Checked. Feels good, right?')]), 'happy');
  }

  function eintragEl(x) {
    const a = ART[x.k] || ART.aufgabe, vorbei = sel < heute || (sel === heute && x.z && minVon(x.z) + (x.d || 30) < jetztMin());
    const laeuft = !!(fokus && fokus.id === x.id && fokus.tag === sel);
    const zeitTxt = x.z ? (x.k === 'vl' ? [x.z] : [x.z, h('small', {}, dauerTxt(x.d || 30))]) : [x.ok ? '' : L('offen', 'open')];
    const zeit = h('button', { class: 'hp-zeit' + (x.fest ? ' fest' : ''), type: 'button', title: x.fest ? '' : L('Uhrzeit ändern', 'Change time'), tabindex: x.fest ? '-1' : '0', onclick: e => { if (x.fest) return; e.stopPropagation(); const i = h('input', { type: 'time', value: x.z || '' }); let f = false; const fertig = () => { if (f) return; f = true; zeitSetzen(x, i.value); }; i.addEventListener('change', fertig); i.addEventListener('blur', fertig); i.addEventListener('keydown', ev => { if (ev.key === 'Enter') fertig(); if (ev.key === 'Escape') { f = true; malen(); } }); zeit.replaceChildren(i); i.focus(); } }, ...zeitTxt);
    const el = h('div', { class: 'hp-it' + (x.ok ? ' ok' : '') + (x.k === 'vl' ? ' vl' : '') + (vorbei ? ' vorbei' : '') + (laeuft ? ' laeuft' : '') + (x.id === neuId ? ' hp-neu' : ''), style: { '--c1': /^#/.test(x.col || '') ? x.col : a.c[0], '--c2': a.c[1] } },
      zeit, h('span', { class: 'hp-ic', html: ico(a.i) }),
      h('span', { class: 'hp-tx' }, h('b', {}, x.t), x.sub ? h('small', {}, x.sub) : x.k === 'datei' ? h('small', {}, L('in deiner Bibliothek', 'in your library')) : null),
      h('span', { class: 'hp-ak' },
        x.go && !x.ok ? h('button', { class: 'hp-go', type: 'button', onclick: x.go }, x.los || L('Los', 'Go'), h('span', { html: ico('right') })) : null,
        x.eigen && !x.ok ? h('button', { class: 'hp-fo' + (laeuft ? ' an' : ''), type: 'button', title: laeuft ? L('Fokus beenden', 'Stop focus') : L(`Fokus-Timer starten (${dauerTxt(x.d || 25)})`, 'Start focus timer'), 'aria-label': laeuft ? L('Fokus beenden', 'Stop focus') : L('Fokus-Timer starten', 'Start focus timer'), onclick: () => { if (laeuft) { fokus = null; fokusSpeichern(); malen(); } else fokusStart(x); } }, h('span', { html: ico(laeuft ? 'x' : 'play') }), h('span', {}, laeuft ? uhr(fokus.end - Date.now()) : '')) : null,
        x.eigen ? h('button', { class: 'hp-ok' + (x.ok ? ' an' : ''), type: 'button', 'aria-label': x.ok ? L('Wieder öffnen', 'Reopen') : L('Erledigt', 'Done'), html: ico('check'), onclick: () => abhaken(x) }) : x.ok && x.k !== 'vl' ? h('span', { class: 'hp-ok an', html: ico('check') }) : null,
        x.eigen ? h('button', { class: 'hp-x', type: 'button', 'aria-label': L('Löschen', 'Delete'), html: ico('x'), onclick: () => { setze(sel, sauber(eintraege(sel).filter(q => q.id !== x.id))); malen(); } }) : null),
      laeuft ? h('span', { class: 'hp-fb' }, h('i', { style: { transform: `scaleX(${Math.max(0, 1 - (fokus.end - Date.now()) / fokus.dauer)})` } })) : null);
    if (x.eigen) {   // Reihenfolge per Ziehen: übernimmt die Uhrzeit des Ziels
      el.draggable = true;
      el.addEventListener('dragstart', e => { zieh = x.id; el.classList.add('zieh'); try { e.dataTransfer.setData('text/plain', x.id); e.dataTransfer.effectAllowed = 'move'; } catch (q) {} });
      el.addEventListener('dragend', () => { zieh = null; el.classList.remove('zieh'); });
      el.addEventListener('dragover', e => { if (!zieh || zieh === x.id) return; e.preventDefault(); el.classList.add('ueber'); });
      el.addEventListener('dragleave', () => el.classList.remove('ueber'));
      el.addEventListener('drop', e => { if (!zieh) return; e.preventDefault(); el.classList.remove('ueber'); const l = eintraege(sel); const a0 = l.findIndex(q => q.id === zieh); if (a0 < 0) return; const [m] = l.splice(a0, 1); const b0 = l.findIndex(q => q.id === x.id); if (x.z) m.z = x.z; else delete m.z; l.splice(b0, 0, m); setze(sel, l); malen(); });
    }
    return el;
  }
  const lueckeEl = ([s, e], thema) => h('div', { class: 'hp-lu' }, h('span', { class: 'hp-zeit' }, hm(s)), h('span', { class: 'hp-lui' }),
    h('span', { class: 't' }, L(`Frei bis ${hm(e)} · ${dauerTxt(e - s)}`, `Free until ${hm(e)} · ${dauerTxt(e - s)}`)),
    h('button', { type: 'button', onclick: () => { const c = cfg(), d = Math.min(c.block, e - s); const x = hinzu(L('Lernblock', 'Study block') + (thema ? ': ' + thema : ''), hm(s), d, 'lernen'); if (x) sag(L(`Lernblock um ${hm(s)} drin. ${d} Minuten, dann Pause.`, `Study block at ${hm(s)}. ${d} minutes, then a break.`), 'happy'); } }, h('span', { html: ico('plus') }), L('Lernblock', 'Study block')));

  function cfgMalen() {
    const c = cfg();
    const sw = (k, t) => h('label', { class: 'hp-sw' }, t, h('input', { type: 'checkbox', checked: !!c[k], onchange: e => { setCfg({ [k]: e.target.checked ? 1 : 0 }); malen(); } }));
    const zeitF = (k, t) => h('label', { class: 'f' }, t, h('input', { type: 'time', value: c[k], onchange: e => { if (e.target.value) { setCfg({ [k]: e.target.value }); malen(); } } }));
    const selF = (k, t, opts) => h('label', { class: 'f' }, t, h('select', { onchange: e => { setCfg({ [k]: +e.target.value }); malen(); } }, opts.map(([v, n]) => h('option', { value: v, selected: c[k] === v }, n))));
    cfgEl.replaceChildren(h('div', { class: 'hp-cfg' },
      h('h3', {}, L('Dein Tag, deine Regeln', 'Your day, your rules')),
      h('div', { class: 'hp-cg' }, sw('vl', L('Vorlesungen aus dem Stundenplan', 'Lectures from your timetable')), sw('lern', L('Lernthema des Tages', 'Topic of the day')), sw('duell', L('Tagesduell', 'Daily duel')), sw('luecken', L('Freie Lücken zeigen', 'Show free gaps'))),
      h('div', { class: 'hp-cg' }, zeitF('von', L('Mein Tag beginnt um', 'My day starts at')), zeitF('bis', L('Feierabend um', 'Done at')),
        selF('block', L('Lernblock', 'Study block'), [[25, '25 Min. (Pomodoro)'], [45, '45 Min.'], [60, '60 Min.'], [90, '90 Min.']]), selF('pause', L('Pause dazwischen', 'Break between'), [[5, '5 Min.'], [10, '10 Min.'], [15, '15 Min.'], [20, '20 Min.']])),
      h('div', { class: 'f' }, h('label', { class: 'f' }, L('Farbe der Karte', 'Card colour')), h('div', { class: 'hp-farben' }, Object.entries(ACC).map(([k, [f1, f2]]) => h('button', { class: 'hp-fa' + (c.farbe === k ? ' on' : ''), type: 'button', 'aria-label': k, 'aria-pressed': String(c.farbe === k), style: { '--f1': f1, '--f2': f2 }, onclick: () => { setCfg({ farbe: k }); malen(); } }))))));
  }

  function maxSatz(liste) {
    const klausur = KL();
    const offen = liste.filter(x => !x.ok && x.k !== 'vl'), vl = liste.filter(x => x.k === 'vl' && !x.ok), n = jetztMin();
    const naechsteVl = vl.find(x => minVon(x.z) > n);
    if (sel !== heute) return offen.length ? L(`${offen.length} ${offen.length === 1 ? 'Sache' : 'Sachen'} für diesen Tag. Tipp auf mich, dann plan ich sie ein.`, `${offen.length} thing${offen.length === 1 ? '' : 's'} for this day. Tap me to plan.`) : L('Hier ist noch alles frei. Plan schon mal vor – dein zukünftiges Ich dankt dir.', 'Nothing here yet. Plan ahead – future you says thanks.');
    if (!offen.length && liste.some(x => x.k !== 'vl')) return L(`Alles erledigt${name ? ', ' + name : ''}. Feierabend!`, `All done${name ? ', ' + name : ''}. Time off!`);
    if (klausur && klausur.tage != null && klausur.tage <= 14) return L(`${klausur.name}: noch ${klausur.tage} ${klausur.tage === 1 ? 'Tag' : 'Tage'}. ${offen.some(x => !x.z) ? 'Tipp auf mich, ich plan dir die Lernblöcke rein.' : 'Heute zählt jeder Block.'}`, `${klausur.name}: ${klausur.tage} days left. Every block counts.`);
    if (naechsteVl) return L(`Um ${naechsteVl.z} hast du ${naechsteVl.t}. ${offen.length ? 'Den Rest plan ich dir drumherum.' : 'Danach ist Zeit für einen Lernblock.'}`, `At ${naechsteVl.z} you have ${naechsteVl.t}.`);
    if (!offen.length) return L('Schreib rechts rein, was ansteht – ich bau dir daraus deinen Tag.', 'Add what’s due on the right – I’ll build your day from it.');
    if (offen.some(x => !x.z)) return L(`${offen.length} ${offen.length === 1 ? 'Sache' : 'Sachen'} offen. Tipp auf mich, dann verteil ich alles mit Pausen auf den Tag.`, `${offen.length} open. Tap me and I’ll spread it over the day.`);
    return L(`${offen.length} ${offen.length === 1 ? 'Sache' : 'Sachen'} offen – alles hat seine Uhrzeit. Los geht’s.`, `${offen.length} open – all scheduled. Let’s go.`);
  }

  function malen() {
    const c = cfg(), [a1, a2] = ACC[c.farbe] || ACC.blau, klausur = KL(), lernen = LN(); card.style.setProperty('--a1', a1); card.style.setProperty('--a2', a2);
    const d = new Date(sel + 'T12:00');
    datum.textContent = (sel === heute ? L('Heute · ', 'Today · ') : '') + d.toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' });
    const nm = name ? [', ', h('em', {}, name)] : [];
    titel.replaceChildren(...(sel === heute ? [L('Was steht heute an', 'What’s on today'), ...nm, '?'] : sel === tag(heute, 1) ? [L('Was steht morgen an', 'What’s on tomorrow'), ...nm, '?'] : [L(`Was steht am ${d.toLocaleDateString(LOCALE, { weekday: 'long' })} an?`, `What’s on ${d.toLocaleDateString(LOCALE, { weekday: 'long' })}?`)]));
    gear.setAttribute('aria-expanded', String(cfgOffen)); cfgEl.hidden = !cfgOffen; if (cfgOffen) cfgMalen(); else cfgEl.replaceChildren();
    // Woche (Mo–So), Klausurtag markiert
    const mo = new Date(heute + 'T12:00'); mo.setDate(mo.getDate() - ((mo.getDay() + 6) % 7) + wo * 7);
    const tage = Array.from({ length: 7 }, (_, i) => { const x = new Date(mo); x.setDate(mo.getDate() + i); return dk(x); });
    const kl = klausur && klausur.iso;
    woche.replaceChildren(...tage.map(t => { const e = eintraege(t); let vl = 0; if (c.vl) { try { vl = M.sessionsOn(new Date(t + 'T12:00')).length; } catch (q) {} }
      return h('button', { class: 'hp-tag' + (t === heute ? ' heute' : '') + (t === sel ? ' on' : ''), type: 'button', 'aria-pressed': String(t === sel), onclick: () => { sel = t; neuId = null; malen(); sag(maxSatz(alleVon(sel)), 'smug'); } },
        t === kl ? h('span', { class: 'hp-kt' }, L('KLAUSUR', 'EXAM')) : null,
        h('small', {}, new Date(t + 'T12:00').toLocaleDateString(LOCALE, { weekday: 'short' }).replace('.', '')), h('b', {}, String(new Date(t + 'T12:00').getDate())),
        h('i', {}, ...e.slice(0, 3).map(x => h('span', { class: x.ok ? 'ok' : '' })), ...Array.from({ length: Math.min(2, vl) }, () => h('span', { class: 'vl' })))); }));
    // Zeitleiste: mit Uhrzeit sortiert, Jetzt-Linie, freie Lücken; ohne Uhrzeit danach in eigener Reihenfolge
    const liste = alleVon(sel);
    const mitZ = liste.filter(x => x.z).sort((p, q) => minVon(p.z) - minVon(q.z)), ohne = liste.filter(x => !x.z);
    const kids = [], n = jetztMin(); let jetztDa = sel !== heute;
    const lu = c.luecken && sel >= heute ? luecken(sel, liste).filter(([s, e]) => e - s >= 60).slice(0, 3) : [];
    const items = [...mitZ.map(x => [minVon(x.z), eintragEl(x)]), ...lu.map(g => [g[0] + .5, lueckeEl(g, lernen && lernen.thema)])].sort((p, q) => p[0] - q[0]);
    for (const [m, el] of items) { if (!jetztDa && m > n) { kids.push(h('div', { class: 'hp-jetzt', 'aria-label': L('Jetzt', 'Now') }, h('b', {}, hm(n)), h('i'))); jetztDa = true; } kids.push(el); }
    if (!jetztDa && items.length) kids.push(h('div', { class: 'hp-jetzt' }, h('b', {}, hm(n)), h('i')));
    kids.push(...ohne.map(eintragEl));
    zl.replaceChildren(...(kids.length ? kids : [h('div', { class: 'hp-leer' }, h('b', {}, L('Noch nichts geplant', 'Nothing planned yet')), L('Schreib rechts rein, was ansteht, oder zieh Notizen und Skripte rein. Max baut dir daraus deinen Tag.', 'Add what’s due on the right, or drop notes and slides. Max builds your day.'))]));
    // Kopf: Fortschritt + Hinweise
    const zaehl = liste.filter(x => x.k !== 'vl'), ok = zaehl.filter(x => x.ok).length, gesamt = zaehl.length, p = gesamt ? ok / gesamt : 0;
    ring.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="bg" cx="50" cy="50" r="42"/><circle class="fg" cx="50" cy="50" r="42" stroke="${p >= 1 ? '#22c55e' : a2}" stroke-dasharray="264" stroke-dashoffset="${264 * (1 - p)}"/></svg><b>${ok}/${gesamt}<small>${L('erledigt', 'done')}</small></b>`;
    const offen = gesamt - ok, vlN = liste.filter(x => x.k === 'vl').length;
    chips.replaceChildren(...[
      h('span', { class: 'hp-chip' + (offen || !gesamt ? '' : ' gruen') }, h('span', { html: ico(offen || !gesamt ? 'clock' : 'check') }), !gesamt ? L('Noch nichts geplant', 'Nothing planned') : offen ? L(`${offen} offen`, `${offen} open`) : L('Alles erledigt', 'All done')),
      vlN ? h('span', { class: 'hp-chip' }, h('span', { html: ico('school') }), L(`${vlN} ${vlN === 1 ? 'Vorlesung' : 'Vorlesungen'}`, `${vlN} lecture${vlN === 1 ? '' : 's'}`)) : null,
      klausur && klausur.tage != null && klausur.tage >= 0 ? h('span', { class: 'hp-chip rot' }, h('span', { html: ico('exam') }), klausur.tage === 0 ? L(`${klausur.name}: Klausur heute!`, `${klausur.name}: exam today!`) : L(`${klausur.name} in ${klausur.tage} ${klausur.tage === 1 ? 'Tag' : 'Tagen'}`, `${klausur.name} in ${klausur.tage} day${klausur.tage === 1 ? '' : 's'}`)) : null].filter(Boolean));
    morgenK.hidden = !eintraege(sel).some(x => !x.ok);
    // Stundenplan verbinden / ansehen
    const m0 = me(), hat = (m0.kurse || []).length || (m0.ics && (m0.ics.events || []).length);
    spSlot.replaceChildren(h('a', { class: 'hp-sp2', href: '#/app/stundenplan' }, h('span', { class: 'hp-ic', style: { '--c1': '#94a3b8', '--c2': '#475569' }, html: ico('school') }),
      h('span', {}, h('b', {}, hat ? L('Stundenplan ist verbunden', 'Timetable connected') : L('Stundenplan verbinden', 'Connect your timetable')), h('small', {}, hat ? L('Vorlesungen stehen automatisch im Plan · bearbeiten', 'Lectures appear automatically · edit') : L('Uni-Kalender-Link, Foto oder per Hand – deine Vorlesungen erscheinen dann automatisch hier', 'Uni calendar link, photo or by hand – lectures then appear here automatically')))));
    if (Date.now() - gesagt > 15000 && !blase.classList.contains('h5-quip')) blase.replaceChildren(h('span', {}, maxSatz(liste)));
    if (fokus) fokusTick();
  }
  malen();
  card.neu = malen;   // mission.js: Lernthema/Klausur haben sich geändert
  const offM = M.onMe(() => { if (!card.isConnected) { if (card.dataset.da) offM(); return; } card.dataset.da = '1'; malen(); });
  const iv = setInterval(() => { if (!card.isConnected) { if (card.dataset.da) clearInterval(iv); return; } card.dataset.da = '1'; if (sel === heute && !document.hidden && !card.contains(document.activeElement)) malen(); }, 60e3);
  return card;
}
