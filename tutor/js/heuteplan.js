// „Was steht heute an, Ben?“ – große Tageskarte oben auf Heute (Ben 12.12.2026, Design 2: echter Tageskalender).
// Vorbild Fantastical / Notion Calendar / Structured: Wochenleiste oben rechts, darunter ein echtes Zeitraster
// (Stundenlinien, Termine als Blöcke in echter Länge, Jetzt-Linie), Aufgaben ohne Uhrzeit oben als „Ohne Uhrzeit“ –
// per Ziehen ins Raster einplanen, Klick ins Raster = neue Aufgabe zu dieser Uhrzeit. Rechts: reinschreiben/reinziehen,
// „Max, plane meinen Tag“ (verteilt alles ohne Uhrzeit in die Lücken um die Vorlesungen, mit Pausen), Offenes auf morgen, .ics.
// Vorlesungen aus dem Stundenplan (me.js sessionsOn), Lernthema + Klausur aus mission.js (info), Tagesduell aus fdt.js.
// Max sitzt in der Karte, seine Zeile ist .h5-sp (assistant.js schreibt dort seine Sprüche hinein – unten rechts bleibt es ruhig).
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
const ACC = { blau: ['#3b82f6', '#1a5fc4'], lila: ['#8b5cf6', '#6d28d9'], gruen: ['#10b981', '#047857'], orange: ['#f97316', '#c2410c'], pink: ['#ec4899', '#be185d'] };
const CFG0 = { vl: 1, duell: 1, lern: 1, luecken: 1, von: '08:00', bis: '20:00', block: 45, pause: 10, farbe: 'blau' };
const ART = { lernen: { c: '#2563eb', i: 'brain' }, duell: { c: '#c98a06', i: 'trophy' }, vl: { c: '#64748b', i: 'school' }, aufgabe: { c: '#059669', i: 'check' }, datei: { c: '#ea580c', i: 'file' } };
const H = 52;   // Pixel pro Stunde im Raster
const FLAMME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#f59e0b" d="M12 2c1 3.2 4.6 5.4 4.6 10.1A4.6 4.6 0 0 1 12 16.8a4.6 4.6 0 0 1-4.6-4.7c0-2 1-3.5 2.2-4.6.2 1.5 1 2.6 2.1 3 0-3 .3-5.6.3-8.5z"/><path fill="#fbbf24" d="M12 22a5.5 5.5 0 0 1-5.5-5.5c0-1 .3-2 .8-2.8A5.3 5.3 0 0 0 12 18.5a5.3 5.3 0 0 0 4.7-4.8c.5.8.8 1.8.8 2.8A5.5 5.5 0 0 1 12 22z"/></svg>';
const me = () => M.getMe();
const cfg = () => Object.assign({}, CFG0, me().planCfg || {});
const plan = () => me().plan || {};
const eintraege = d => (plan()[d] || []).map(x => Object.assign({}, x));
const setze = (d, l) => M.updateMe(m => { const p = Object.assign({}, m.plan || {}); p[d] = l.map(x => { const y = Object.assign({}, x); delete y.eigen; return y; }); const alt = dk(new Date(Date.now() - 30 * 864e5)); for (const k of Object.keys(p)) if (k < alt || !(p[k] || []).length) delete p[k]; m.plan = p; }, { quiet: true });
const autoZ = d => ((me().planZ || {})[d] || {});
const setAutoZ = (d, k, z) => M.updateMe(m => { const a = Object.assign({}, m.planZ || {}); const x = Object.assign({}, a[d] || {}); if (z) x[k] = z; else delete x[k]; a[d] = x; const alt = dk(new Date(Date.now() - 7 * 864e5)); for (const q of Object.keys(a)) if (q < alt) delete a[q]; m.planZ = a; }, { quiet: true });
const setCfg = patch => M.updateMe(m => { m.planCfg = Object.assign({}, CFG0, m.planCfg || {}, patch); }, { quiet: true });
const spur = (a, b) => { try { window.BM && window.BM.track(a, b); } catch (e) {} };

const CSS = `
.hp{--a1:#3b82f6;--a2:#1a5fc4;--hl:color-mix(in srgb,var(--ink) 8%,transparent);position:relative;overflow:hidden;overflow:clip;display:grid;gap:0;border-radius:24px;background:var(--panel);border:1px solid color-mix(in srgb,var(--ink) 10%,transparent);box-shadow:0 1px 2px rgba(15,23,42,.04),0 24px 48px -28px rgba(15,23,42,.28)}
.hp-hello{display:grid;grid-template-columns:auto minmax(0,1fr);gap:16px;align-items:center;margin:14px 0 18px;padding-right:min(440px,38%)}
.hp-hello .hp-maxb{all:unset;cursor:pointer;width:108px;height:108px;display:grid;place-items:center;border-radius:50%;transition:transform .2s}
.hp-hello .hp-maxb:hover{transform:rotate(-4deg) scale(1.05)}
.hp-hello .hp-maxb .h5-maxf{width:108px;height:108px;display:block;filter:drop-shadow(0 8px 14px rgba(20,40,90,.18))}
.hp-hello .hp-h{font-size:clamp(30px,3vw,40px)}
.hp-hello{gap:20px!important}
html:root body .h5 .hp-hello .h5-sp{all:unset;display:block;margin-top:4px;max-width:64ch;font:550 14.5px/1.45 var(--sans);color:var(--ink2,var(--mute))}
html:root body .h5 .hp-hello .h5-sp::before{content:none}
html:root body .h5 .hp-hello .h5-sp .q-r{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.hp-vk{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 22px 12px;border-bottom:1px solid var(--hl)}
.hp-vk .hp-wk{justify-items:start;grid-auto-flow:column;align-items:center;gap:14px}
.hp.klein{height:100%;box-sizing:border-box}
.hp,.hp-mini{grid-template-columns:minmax(0,1fr)}.hp-mini,.hp-voll{min-width:0}
.hp-mini[hidden],.hp-voll[hidden],.hp-inbox[hidden]{display:none!important}
.hp-mini{display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:16px;padding:20px 22px 18px;height:100%;box-sizing:border-box}
.hp-ms{position:relative;height:280px;overflow-y:auto;overscroll-behavior:contain;margin:0 -22px;padding:4px 14px;display:flex;flex-direction:column;gap:2px;scrollbar-width:thin}
.hp-td{--c:#059669;position:relative;display:grid;grid-template-columns:46px 24px minmax(0,1fr) auto;gap:10px;align-items:center;padding:9px 8px;border-radius:12px;transition:background .15s}
.hp-td:hover{background:color-mix(in srgb,var(--ink) 4%,transparent)}
.hp-td + .hp-td::before{content:"";position:absolute;left:88px;right:8px;top:0;border-top:1px solid var(--hl)}
.hp-td:hover::before,.hp-td:hover + .hp-td::before{opacity:0}
.hp-tdz{font:650 12.5px/1 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--ink);font-variant-numeric:tabular-nums;text-align:right}
.hp-tdz.leer{color:color-mix(in srgb,var(--ink) 25%,transparent)}
.hp-td .hp-ok{width:22px;height:22px;border-radius:7px;justify-self:center}
.hp-tdi,.hp-tdv{display:grid;place-items:center;width:22px;height:22px;border-radius:7px;background:color-mix(in srgb,var(--c) 14%,var(--panel));color:var(--c);justify-self:center}.hp-tdi .ico,.hp-tdv .ico{width:13px;height:13px}
.hp-td .hp-et b{color:var(--ink);font-weight:650;font-size:14.5px}
.hp-td .hp-et small{color:var(--mute)}
.hp-td.ok .hp-et b{text-decoration:line-through;color:var(--mute)}
.hp-td.vl .hp-et b{font-weight:600;color:color-mix(in srgb,var(--ink) 70%,var(--mute))}.hp-td.vl{background:color-mix(in srgb,var(--ink) 2.5%,transparent)}
.hp-td.vorbei{opacity:.55}
.hp-td.jetzt{background:color-mix(in srgb,var(--c) 9%,transparent)}.hp-td.jetzt .hp-tdz{color:#ef4444}
.hp-td.laeuft{box-shadow:inset 0 0 0 1.5px var(--c)}
.hp-td .hp-ib{opacity:0}.hp-td:hover .hp-ib,.hp-td .hp-ib.an{opacity:1}
.hp-tdt{margin:10px 8px 2px;font:750 10.5px/1 var(--sans);letter-spacing:.08em;text-transform:uppercase;color:var(--mute)}
.hp-tdleer{display:grid;gap:6px;align-content:center;height:100%;padding:0 18px;text-align:center;font:550 13.5px/1.5 var(--sans);color:var(--mute)}.hp-tdleer b{font:750 16px/1.2 var(--sans);color:var(--ink)}
.hp-ms .hp-raster{cursor:copy}

.hp-madd{all:unset;cursor:pointer;flex:none;padding:6px 11px;border-radius:8px;background:var(--ink);color:var(--panel);font:700 12.5px/1 var(--sans)}.hp-madd:hover{opacity:.88}
.hp-min{padding-right:5px!important}
.hp-mini{grid-template-rows:auto minmax(0,1fr) auto!important;gap:12px!important}
.hp-mini .hp-mf{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px}
.hp-mini .hp-mp{justify-content:center;height:44px;font-size:14.5px}.hp-mini .hp-mo{height:44px;box-sizing:border-box}.hp-mini .hp-min{height:44px}
.hp-mtw{display:flex;align-items:center;padding-top:18px}.hp-mtw > .hp-mtr{flex:1;margin-top:0}
.hp-mk1{display:flex;align-items:center;gap:14px;min-width:0}
.hp-md{all:unset;cursor:pointer;display:grid;justify-items:center;width:58px;padding:6px 0 7px;border-radius:14px;background:var(--panel);border:1px solid var(--hl);box-shadow:0 1px 2px rgba(15,23,42,.06);flex:none}
.hp-md small{font:800 10.5px/1 var(--sans);text-transform:uppercase;letter-spacing:.06em;color:var(--mute)}
.hp-md small:first-child{color:#ef4444}
.hp-md b{font:800 24px/1.1 var(--sans);color:var(--ink);font-variant-numeric:tabular-nums}
.hp-mi{display:grid;gap:3px;min-width:0;flex:1}
.hp-mi b{font:750 17px/1.2 var(--sans);color:var(--ink)}
.hp-mi span{font:550 13px/1.3 var(--sans);color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hp-mkl{display:inline-flex;align-items:center;gap:7px;font:700 12.5px/1 var(--sans);color:#be123c;white-space:nowrap}
.hp-mkl i{width:8px;height:8px;border-radius:3px;background:#e11d48}
.hp-mo{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:7px;height:34px;padding:0 12px;border-radius:10px;border:1px solid var(--hl);font:650 13px/1 var(--sans);color:var(--ink);white-space:nowrap}
.hp-mo:hover{background:var(--hl)}.hp-mo .ico{width:14px;height:14px}
.hp-mn{--c:#2563eb;display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:14px;background:color-mix(in srgb,var(--c) 8%,var(--panel));border:1px solid color-mix(in srgb,var(--c) 18%,transparent)}
.hp-mn.leer{display:grid;gap:3px;background:color-mix(in srgb,var(--ink) 3%,var(--panel));border-color:var(--hl)}
.hp-mni{display:grid;place-items:center;width:38px;height:38px;border-radius:11px;background:var(--c);color:#fff;flex:none}.hp-mni .ico{width:18px;height:18px}
.hp-mnt{flex:1;min-width:0;display:grid;gap:2px}
.hp-mnl{font:800 10.5px/1 var(--sans);letter-spacing:.08em;text-transform:uppercase;color:color-mix(in srgb,var(--c,var(--mute)) 70%,var(--mute))}
.hp-mn b{font:750 15.5px/1.25 var(--sans);color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hp-mn small{font:550 12.5px/1.3 var(--sans);color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hp-mn .hp-go{height:32px;padding:0 12px;border-radius:9px;font-size:13px}
.hp-mtr{position:relative;cursor:pointer;margin-top:18px;border-radius:10px}
.hp-mt{position:absolute;top:-18px;bottom:-4px;width:0;border-left:1px solid var(--hl)}
.hp-mt.k{top:-6px;border-left-style:dashed;border-left-color:color-mix(in srgb,var(--ink) 5%,transparent)}
.hp-mt small{position:absolute;top:0;left:3px;font:600 10.5px/1 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--mute)}
.hp-mb{all:unset;cursor:pointer;position:absolute;height:34px;box-sizing:border-box;display:flex;align-items:center;gap:6px;padding:0 8px;border-radius:8px;background:color-mix(in srgb,var(--c) 12%,var(--panel));border-left:3px solid var(--c);overflow:hidden;transition:box-shadow .15s}
.hp-mb:hover{box-shadow:0 6px 14px -8px var(--c);z-index:2}
.hp-mb b{font:700 12.5px/1 var(--sans);color:color-mix(in srgb,var(--c) 55%,var(--ink));white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.hp-mb small{font:600 10.5px/1 ui-monospace,Menlo,monospace;color:color-mix(in srgb,var(--c) 40%,var(--mute));flex:none}
.hp-mb.ok{background:color-mix(in srgb,var(--ink) 4%,var(--panel));border-left-color:color-mix(in srgb,var(--ink) 20%,transparent)}.hp-mb.ok b{text-decoration:line-through;color:var(--mute)}
.hp-mb.vorbei:not(.ok){opacity:.6}
.hp-mj{position:absolute;top:-10px;bottom:-6px;width:0;border-left:2px solid #ef4444;z-index:3;pointer-events:none}
.hp-mj::before{content:"";position:absolute;top:-4px;left:-5px;width:8px;height:8px;border-radius:50%;background:#ef4444}
.hp-mleer{position:absolute;left:0;right:0;top:6px;text-align:center;font:550 13px/1.3 var(--sans);color:var(--mute)}
.hp-mf{display:flex;align-items:center;gap:10px}
.hp-mo2{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:6px;height:38px;padding:0 12px;border-radius:10px;background:color-mix(in srgb,#059669 10%,var(--panel));font:650 13px/1 var(--sans);color:#047857;white-space:nowrap}
.hp-mo2 b{display:grid;place-items:center;min-width:20px;height:20px;border-radius:6px;background:#059669;color:#fff;font:800 12px/1 var(--sans)}
.hp-min{flex:1;display:flex;align-items:center;gap:8px;height:38px;padding:0 12px;border-radius:10px;border:1px solid color-mix(in srgb,var(--ink) 13%,transparent);background:var(--panel);min-width:0;cursor:text}
.hp-min:focus-within{border-color:var(--a2);box-shadow:0 0 0 3px color-mix(in srgb,var(--a2) 15%,transparent)}
.hp-min .ico{width:15px;height:15px;color:var(--mute);flex:none}
.hp-min input{all:unset;flex:1;min-width:0;font:550 14px/1 var(--sans);color:var(--ink)}
.hp-mp{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:7px;height:38px;padding:0 14px;border-radius:10px;color:#fff;background:linear-gradient(180deg,var(--a1),var(--a2));font:700 13.5px/1 var(--sans);white-space:nowrap;box-shadow:0 8px 16px -10px var(--a2)}
.hp-mp:hover{filter:brightness(1.06)}.hp-mp .ico{width:15px;height:15px}
.hp-kopf{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:18px;align-items:center;padding:22px 26px 18px;border-bottom:1px solid var(--hl)}
.hp .hp-maxb{all:unset;cursor:pointer;position:relative;flex:none;width:76px;height:76px;border-radius:22px;background:color-mix(in srgb,var(--a1) 9%,var(--panel));display:grid;place-items:center;transition:transform .2s}
.hp .hp-maxb:hover{transform:rotate(-3deg) scale(1.04)}
.hp .hp-maxb .h5-maxf{display:block;width:68px;height:68px}
.hp .hp-maxb:focus-visible{outline:2px solid var(--a2);outline-offset:3px}
.hp-tx0{min-width:0;display:grid;gap:4px}
.hp-dat{font:700 12px/1 var(--sans);letter-spacing:.08em;text-transform:uppercase;color:var(--mute)}
.hp-dat b{color:var(--a2);font-weight:800}
.hp-h{margin:2px 0 0;font:800 clamp(24px,2.5vw,32px)/1.1 var(--sans);letter-spacing:-.03em;color:var(--ink)}
html:root body .h5 .hp .h5-sp{all:unset;display:block;margin-top:4px;max-width:70ch;font:550 14px/1.45 var(--sans);color:var(--mute)}
html:root body .h5 .hp .h5-sp::before{content:none}
html:root body .h5 .hp .h5-sp > span{display:inline}
html:root body .h5 .hp .h5-sp .q-r{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.hp-sp-neu{animation:hpsp .35s ease-out}
@keyframes hpsp{from{opacity:0;transform:translateY(4px)}}
.hp-wk{display:grid;gap:8px;justify-items:end}
.hp-wkn{display:flex;align-items:center;gap:6px}
.hp-wkn small{font:700 12px/1 var(--sans);color:var(--mute);margin-right:4px}
.hp-pf{all:unset;cursor:pointer;display:grid;place-items:center;width:28px;height:28px;border-radius:8px;color:var(--mute)}
.hp-pf:hover{background:var(--hl);color:var(--ink)}.hp-pf .ico{width:16px;height:16px}
.hp-woche{display:flex;gap:2px}
.hp-tag{all:unset;cursor:pointer;display:grid;justify-items:center;gap:3px;width:42px;padding:4px 0 5px;border-radius:12px;transition:background .15s}
.hp-tag:hover{background:var(--hl)}
.hp-tag small{font:700 10.5px/1 var(--sans);color:var(--mute);text-transform:uppercase;letter-spacing:.04em}
.hp-tag b{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;font:700 14.5px/1 var(--sans);color:var(--ink);font-variant-numeric:tabular-nums}
.hp-tag.heute b{color:var(--a2);box-shadow:inset 0 0 0 1.5px var(--a2)}
.hp-tag.on b{background:var(--a2);color:#fff;box-shadow:none}
.hp-tag.kl b{color:#e11d48}.hp-tag.kl.on b{background:#e11d48;color:#fff}
.hp-tag i{display:flex;gap:2px;height:4px}.hp-tag i span{width:4px;height:4px;border-radius:50%;background:color-mix(in srgb,var(--ink) 30%,transparent)}.hp-tag i span.a{background:var(--a1)}
.hp-meta{display:flex;flex-wrap:wrap;align-items:center;gap:6px 16px;padding:12px 26px;border-bottom:1px solid var(--hl);font:600 13px/1.2 var(--sans);color:var(--mute)}
.hp-meta > span{display:inline-flex;align-items:center;gap:7px}
.hp-meta i{width:8px;height:8px;border-radius:3px}
.hp-meta svg{width:15px;height:15px}
.hp-meta .hp-mk{color:#be123c;font-weight:700}
.hp-prog{flex:1;display:flex;align-items:center;gap:10px;min-width:180px;justify-content:flex-end}
.hp-prog > b{font:700 12.5px/1 var(--sans);color:var(--ink);white-space:nowrap}
.hp-bar{width:120px;height:6px;border-radius:6px;background:var(--hl);overflow:hidden}
.hp-bar i{display:block;height:100%;border-radius:6px;background:var(--a2);transition:width .6s cubic-bezier(.3,1,.4,1)}
.hp-gear{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border-radius:9px;font:650 12.5px/1 var(--sans);color:var(--mute)}
.hp-gear:hover,.hp-gear[aria-expanded="true"]{background:var(--hl);color:var(--ink)}.hp-gear .ico{width:15px;height:15px}
.hp-body{display:grid;grid-template-columns:minmax(0,1fr) 340px}
.hp-cal{min-width:0;padding:16px 22px 22px 14px;border-right:1px solid var(--hl)}
.hp-inbox{margin:0 0 14px 56px;padding:10px;border-radius:14px;background:color-mix(in srgb,var(--ink) 3%,var(--panel));display:grid;gap:6px}
.hp-inbox > small{font:700 11px/1 var(--sans);letter-spacing:.06em;text-transform:uppercase;color:var(--mute);padding:2px 4px 4px}
.hp-raster{position:relative;margin-left:56px;cursor:copy}
.hp-std{position:absolute;left:-56px;right:0;height:0;border-top:1px solid var(--hl);pointer-events:none}
.hp-std span{position:absolute;left:0;top:-7px;width:46px;text-align:right;font:600 11px/1 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--mute);font-variant-numeric:tabular-nums;background:var(--panel);padding-right:6px}
.hp-std.halb{border-top-style:dashed;border-top-color:color-mix(in srgb,var(--ink) 5%,transparent)}
.hp-jetzt{position:absolute;left:-8px;right:0;height:0;border-top:2px solid #ef4444;z-index:4;pointer-events:none}
.hp-jetzt::before{content:"";position:absolute;left:0;top:-5px;width:8px;height:8px;border-radius:50%;background:#ef4444}
.hp-jetzt span{position:absolute;left:-52px;top:-8px;padding:1px 4px;border-radius:4px;background:#ef4444;color:#fff;font:700 10.5px/1.3 ui-monospace,Menlo,monospace}
.hp-ghost{position:absolute;left:0;right:0;height:0;border-top:2px dashed var(--a2);z-index:5;pointer-events:none}
.hp-ghost span{position:absolute;right:6px;top:-20px;padding:2px 6px;border-radius:6px;background:var(--a2);color:#fff;font:700 11px/1.3 var(--sans)}
.hp-ev{--c:#2563eb;position:absolute;z-index:2;box-sizing:border-box;display:flex;gap:8px;align-items:flex-start;padding:6px 8px 6px 10px;border-radius:10px;background:color-mix(in srgb,var(--c) 11%,var(--panel));border-left:3px solid var(--c);overflow:hidden;cursor:default;transition:box-shadow .15s,transform .15s}
.hp-ev:hover{box-shadow:0 6px 18px -10px color-mix(in srgb,var(--c) 70%,transparent);z-index:3}
.hp-ev[draggable="true"]{cursor:grab}.hp-ev.zieh{opacity:.35}
.hp-ev.ok{background:color-mix(in srgb,var(--ink) 4%,var(--panel));border-left-color:color-mix(in srgb,var(--ink) 20%,transparent)}
.hp-ev.ok .hp-et b{text-decoration:line-through;color:var(--mute)}
.hp-ev.vorbei:not(.ok){opacity:.7}
.hp-ev.laeuft{box-shadow:0 0 0 2px var(--c),0 10px 24px -12px var(--c)}
.hp-ev.neu{animation:hpsp .4s ease-out}
.hp-et{flex:1;min-width:0;display:grid;gap:1px}
.hp-et b{font:700 13.5px/1.25 var(--sans);color:color-mix(in srgb,var(--c) 55%,var(--ink));overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hp-et small{font:550 12px/1.3 var(--sans);color:color-mix(in srgb,var(--c) 30%,var(--mute));overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hp-ev.kurz{align-items:center;padding-top:2px;padding-bottom:2px}.hp-ev.kurz .hp-et{display:flex;gap:8px;align-items:baseline}
.hp-ea{display:flex;gap:4px;align-items:center;flex:none}
.hp-ok{all:unset;cursor:pointer;display:grid;place-items:center;width:20px;height:20px;border-radius:6px;border:1.5px solid color-mix(in srgb,var(--c) 55%,transparent);color:transparent;background:var(--panel);flex:none;box-sizing:border-box;transition:all .15s}
.hp-ok:hover{border-color:var(--c);color:var(--c)}
.hp-ok.an{background:var(--c);border-color:var(--c);color:#fff}
.hp-ev.ok .hp-ok.an{background:color-mix(in srgb,var(--ink) 35%,transparent);border-color:transparent}
.hp-ok .ico{width:13px;height:13px;stroke-width:3}
.hp-ib{all:unset;cursor:pointer;display:grid;place-items:center;width:24px;height:24px;border-radius:7px;color:color-mix(in srgb,var(--c) 70%,var(--ink));opacity:0;transition:opacity .15s}
.hp-ev:hover .hp-ib,.hp-it:hover .hp-ib,.hp-ib:focus-visible,.hp-ib.an{opacity:1}
.hp-ib:hover{background:color-mix(in srgb,var(--c) 15%,transparent)}.hp-ib .ico{width:14px;height:14px}
.hp-ib.an{width:auto;padding:0 7px;gap:4px;display:inline-flex;font:700 11.5px/1 ui-monospace,Menlo,monospace;background:var(--c);color:#fff}
.hp-go{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 9px;border-radius:7px;background:var(--c);color:#fff;font:700 12px/1 var(--sans);white-space:nowrap}
.hp-go:hover{filter:brightness(1.08)}.hp-go .ico{width:12px;height:12px}
.hp-fb{position:absolute;left:0;bottom:0;height:3px;background:var(--c);transform-origin:left;transition:transform 1s linear}
.hp-lu{all:unset;position:absolute;left:8px;z-index:1;display:inline-flex;align-items:center;gap:6px;padding:4px 9px;border-radius:8px;font:650 12px/1.2 var(--sans);color:var(--mute);cursor:pointer;opacity:.75;transition:opacity .15s,background .15s}
.hp-lu:hover{opacity:1;background:color-mix(in srgb,var(--a1) 10%,transparent);color:var(--a2)}.hp-lu .ico{width:13px;height:13px}
.hp-it{--c:#059669;display:flex;align-items:center;gap:9px;padding:7px 9px;border-radius:10px;background:var(--panel);border:1px solid var(--hl);cursor:grab}
.hp-it:hover{border-color:color-mix(in srgb,var(--c) 40%,var(--hl))}
.hp-it .hp-dot{width:8px;height:8px;border-radius:3px;background:var(--c);flex:none}
.hp-it .hp-et b{color:var(--ink);font-weight:650}
.hp-it .hp-et small{color:var(--mute)}
.hp-it.ok .hp-et b{text-decoration:line-through;color:var(--mute)}
.hp-it .hp-dur{font:600 11.5px/1 var(--sans);color:var(--mute);white-space:nowrap}
.hp-side{display:grid;gap:14px;align-content:start;padding:20px 22px 22px;background:color-mix(in srgb,var(--ink) 1.5%,var(--panel))}
.hp-side h3{margin:0;font:750 15px/1.2 var(--sans);color:var(--ink)}
.hp-side h3 small{display:block;margin-top:4px;font:500 12.5px/1.45 var(--sans);color:var(--mute)}
.hp-form{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}
.hp-form input,.hp-form select,.hp-cfg input,.hp-cfg select{height:40px;padding:0 11px;border-radius:10px;border:1px solid color-mix(in srgb,var(--ink) 14%,transparent);background:var(--panel);color:var(--ink);font:550 14px/1 var(--sans);min-width:0;width:100%;box-sizing:border-box}
.hp-form input:first-child{grid-column:1/-1;height:44px;font-size:14.5px}
.hp-form input:focus,.hp-form select:focus,.hp-cfg input:focus,.hp-cfg select:focus{outline:none;border-color:var(--a2);box-shadow:0 0 0 3px color-mix(in srgb,var(--a2) 16%,transparent)}
.hp-add{all:unset;grid-column:1/-1;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:7px;height:40px;border-radius:10px;color:#fff;background:var(--ink);font:700 14px/1 var(--sans)}
.hp-add:hover{opacity:.9}.hp-add .ico{width:16px;height:16px}
:root[data-theme="dark"] .hp-add{color:#0b0b0c}
.hp-drop{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:12px;border:1px dashed color-mix(in srgb,var(--ink) 22%,transparent);cursor:pointer;transition:all .15s}
.hp-drop:hover,.hp-drop.drag{border-color:var(--a2);background:color-mix(in srgb,var(--a1) 6%,transparent)}
.hp-drop .ico{width:20px;height:20px;color:var(--a2);flex:none}
.hp-drop b{display:block;font:650 13.5px/1.25 var(--sans);color:var(--ink)}.hp-drop small{display:block;font:500 12px/1.35 var(--sans);color:var(--mute)}
.hp-plan{all:unset;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:9px;height:46px;border-radius:12px;color:#fff;background:linear-gradient(180deg,var(--a1),var(--a2));font:750 15px/1 var(--sans);box-shadow:0 1px 0 rgba(255,255,255,.25) inset,0 10px 22px -12px var(--a2);transition:transform .15s}
.hp-plan:hover{transform:translateY(-1px)}.hp-plan .ico{width:17px;height:17px}
.hp-row{display:grid;gap:2px}
.hp-lk{all:unset;cursor:pointer;display:flex;align-items:center;gap:9px;padding:8px 6px;border-radius:9px;font:600 13.5px/1.2 var(--sans);color:var(--ink)}
.hp-lk:hover{background:var(--hl)}.hp-lk .ico{width:16px;height:16px;color:var(--mute)}
.hp-lk small{margin-left:auto;font:500 12px/1 var(--sans);color:var(--mute)}
.hp-sep{height:1px;background:var(--hl);margin:2px 0}
.hp-cfg{display:grid;gap:14px;padding:18px 26px;border-bottom:1px solid var(--hl);background:color-mix(in srgb,var(--ink) 1.5%,var(--panel));animation:hpsp .3s ease-out}
.hp-cg{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px}
.hp-cfg label.f{display:grid;gap:6px;font:650 12px/1.2 var(--sans);color:var(--mute)}
.hp-sw{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 12px;border-radius:10px;background:var(--panel);border:1px solid var(--hl);cursor:pointer;font:600 13.5px/1.25 var(--sans);color:var(--ink)}
html:root .hp-sw input{appearance:none;-webkit-appearance:none;width:36px;height:20px;border-radius:999px;background:color-mix(in srgb,var(--ink) 18%,transparent);position:relative;cursor:pointer;flex:none;transition:background .2s;margin:0;border:0;padding:0;box-shadow:none}
.hp-sw input::after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.3);transition:transform .2s}
html:root .hp-sw input:checked{background:var(--a2)}.hp-sw input:checked::after{transform:translateX(16px)}
.hp-farben{display:flex;gap:10px;align-items:center}
.hp-fa{all:unset;cursor:pointer;width:24px;height:24px;border-radius:50%;background:var(--f);box-shadow:0 0 0 2px var(--panel),0 0 0 3px transparent;transition:box-shadow .15s}
.hp-fa.on{box-shadow:0 0 0 2px var(--panel),0 0 0 4px var(--f)}
.hp-konf{position:absolute;inset:0;pointer-events:none;overflow:hidden;overflow:clip;z-index:8}
.hp-konf i{position:absolute;width:8px;height:12px;border-radius:2px}
@media (max-width:1000px){.hp-body{grid-template-columns:1fr}.hp-cal{border-right:0;border-bottom:1px solid var(--hl)}}
@media (max-width:760px){.hp-ms{height:auto;max-height:420px;margin:0 -14px;padding:4px 6px}.hp-td{grid-template-columns:40px 22px minmax(0,1fr) auto;gap:8px}.hp-td + .hp-td::before{left:76px}.hp-td .hp-ib{opacity:1}.hp-hello{padding-right:0;gap:12px}.hp-hello .hp-maxb,.hp-hello .hp-maxb .h5-maxf{width:78px;height:78px}.hp-hello .hp-h{font-size:24px}.hp-mkl,.hp-mo{display:none}.hp-mf{flex-wrap:wrap}.hp-min{flex:1 1 100%;order:-1}.hp-mp{flex:1;justify-content:center}.hp-vk{flex-wrap:wrap;padding:12px 14px}.hp-vk .hp-wk{grid-auto-flow:row;width:100%}
  .hp{border-radius:20px}.hp-kopf{grid-template-columns:auto minmax(0,1fr);padding:16px 14px 14px;gap:12px}.hp .hp-maxb{width:58px;height:58px;border-radius:17px}.hp .hp-maxb .h5-maxf{width:52px;height:52px}.hp-h{font-size:23px}
  .hp-wk{grid-column:1/-1;justify-items:stretch}.hp-wkn{justify-content:space-between}.hp-woche{justify-content:space-between;width:100%}.hp-tag{width:auto;flex:1}
  .hp-meta{padding:10px 14px}.hp-prog{justify-content:flex-start;min-width:100%}.hp-cal{padding:12px 12px 16px 6px}.hp-inbox{margin-left:46px}.hp-raster{margin-left:46px}.hp-std{left:-46px}.hp-std span{width:38px}.hp-jetzt span{left:-46px}
  .hp-side{padding:16px 14px}.hp-ib{opacity:1}.hp-cfg{padding:16px 14px}}
/* --- BWL-Max-Karte (wie die Lernen-Karten): weiß, Icon-Quadrat oben links, Halbkreis unten rechts mit Pfeil --- */
.hp.klein{background:radial-gradient(132px at calc(100% - 34px) calc(100% + 6px),color-mix(in srgb,var(--a1) 22%,var(--panel)) 98.5%,transparent 100%) no-repeat,var(--panel);border:1px solid color-mix(in srgb,var(--ink) 7%,transparent);border-radius:26px;box-shadow:0 1px 2px rgba(20,30,70,.05),0 14px 30px -24px rgba(20,40,110,.35)}
.hp-hk{all:unset;cursor:pointer;position:absolute;right:26px;bottom:24px;display:grid;place-items:center;width:56px;height:56px;border-radius:50%;background:var(--a2);color:#fff;box-shadow:0 8px 16px -8px var(--a2);transition:transform .15s;z-index:2}
.hp-hk:hover{transform:translateX(2px)}.hp-hk .ico{width:23px;height:23px}
.hp-sq{display:grid;place-items:center;width:48px;height:48px;border-radius:15px;flex:none;color:#fff;background:linear-gradient(135deg,var(--a1),var(--a2));box-shadow:0 8px 18px -10px var(--a2)}
.hp-sq .ico{width:22px;height:22px;stroke-width:2.4}
.hp-mini .hp-mi b{font:800 19px/1.2 var(--sans);letter-spacing:-.02em}
.hp-mini{padding:22px 24px 20px!important}
.hp-mini .hp-mf{grid-template-columns:auto auto!important;justify-content:start;padding-right:120px}
.hp-mini .hp-mo{border:0;color:var(--a2);font-weight:700;padding:0 8px}.hp-mini .hp-mo:hover{background:transparent;text-decoration:underline}
.hp-ms{height:330px!important}
@media (min-width:1001px){.hp.klein{grid-template-rows:minmax(0,1fr)}.hp.klein .hp-ms{height:auto!important;min-height:0}.hp.klein .hp-mini{height:100%;min-height:0}}
.hp-md[hidden]{display:none!important}
.hp-afg{display:none!important}
/* To-dos als Tabelle (Ben 12.12.: „wie eine richtige Tabelle, professionell“) */
.hp-lst:not(:empty){gap:0;border:1px solid color-mix(in srgb,var(--ink) 9%,transparent);border-radius:16px;overflow:hidden;overflow:clip;background:var(--panel);box-shadow:0 1px 2px rgba(15,23,42,.04)}
.hp-lst .hp-th,.hp-lst .hp-td{grid-template-columns:64px 28px minmax(0,1fr) 76px auto;gap:14px}
.hp-lst .hp-th{display:grid;align-items:center;padding:12px 18px 11px;font-size:11.5px!important;background:color-mix(in srgb,var(--ink) 3.5%,var(--panel));border-bottom:1px solid color-mix(in srgb,var(--ink) 8%,transparent);font:750 10.5px/1 var(--sans);letter-spacing:.08em;text-transform:uppercase;color:var(--mute)}
.hp-lst .hp-th > span:first-child{text-align:right}
.hp-lst .hp-td{padding:15px 18px;border-radius:0;min-height:76px;box-sizing:border-box}
.hp-lst .hp-td + .hp-td,.hp-lst .hp-tdt + .hp-td{border-top:1px solid color-mix(in srgb,var(--ink) 7%,transparent)}
.hp-lst .hp-td::before{content:none!important}
.hp-lst .hp-td:hover{background:color-mix(in srgb,var(--a1) 5%,var(--panel))}
.hp-lst .hp-td::after{content:"";position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--c);opacity:.85}
.hp-lst .hp-td.vl::after,.hp-lst .hp-td.ok::after{opacity:.25}
.hp-lst .hp-tdt{margin:0;padding:8px 14px;background:color-mix(in srgb,var(--ink) 2.5%,var(--panel));border-top:1px solid color-mix(in srgb,var(--ink) 7%,transparent);border-bottom:1px solid color-mix(in srgb,var(--ink) 7%,transparent)}
.hp-lst .hp-tdz,.hp-lst .hp-tdzb{justify-self:end;text-align:right}
.hp-tdd{justify-self:start;padding:5px 8px;border-radius:8px;background:color-mix(in srgb,var(--ink) 5%,transparent);font:700 11.5px/1 var(--sans);color:var(--ink2,var(--ink));font-variant-numeric:tabular-nums;white-space:nowrap}
.hp-lst .hp-td.ok .hp-tdd{opacity:.5}
.hp-lst .hp-et{gap:4px}.hp-lst .hp-et b{font-size:16.5px;font-weight:700;letter-spacing:-.01em}.hp-lst .hp-et small{font-size:13px}
.hp-lst .hp-tdz,.hp-lst .hp-tdzb{font-size:14px!important}.hp-lst .hp-td .hp-ok,.hp-lst .hp-tdi,.hp-lst .hp-tdv{width:26px;height:26px;border-radius:8px}.hp-lst .hp-tdi .ico,.hp-lst .hp-tdv .ico{width:15px;height:15px}
.hp-lst .hp-tdd{font-size:12.5px;padding:6px 10px}.hp-lst .hp-tdt{padding:10px 18px;font-size:11px}
.hp-lst .hp-ea{justify-self:end}
@media (max-width:760px){.hp-lst .hp-th,.hp-lst .hp-td{grid-template-columns:46px 22px minmax(0,1fr) auto;gap:8px;padding-left:10px;padding-right:10px}.hp-lst .hp-th > span:nth-child(4),.hp-tdd{display:none}}
.hp-xp{position:fixed;z-index:9990;pointer-events:none;transform:translate(-50%,-120%);padding:5px 10px;border-radius:999px;background:linear-gradient(135deg,#3b82f6,#1d4ed8);color:#fff;font:850 12.5px/1 var(--sans);box-shadow:0 10px 20px -10px #1d4ed8;animation:hpXp 1.2s ease forwards}
@keyframes hpXp{0%{opacity:0;margin-top:6px}15%{opacity:1;margin-top:0}75%{opacity:1}100%{opacity:0;margin-top:-26px}}
.hp-tdzb{all:unset;cursor:pointer;box-sizing:border-box;justify-self:end;padding:4px 6px;border-radius:7px;font:650 12.5px/1 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--ink);transition:background .15s}
.hp-tdzb.leer{font:700 11px/1 var(--sans);color:var(--a2);opacity:0;transition:opacity .15s,background .15s}
.hp-td:hover .hp-tdzb.leer,.hp-tdzb:focus-visible{opacity:1}
.hp-tdzb:hover{background:color-mix(in srgb,var(--a1) 12%,transparent)}
.hp-tdzs{width:64px;font:650 12px/1 var(--sans);padding:3px;border-radius:7px;border:1.5px solid var(--a2);background:var(--panel);color:var(--ink)}
.hp-pw.erk{animation:hpErk .7s ease}
@keyframes hpErk{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--a1) 60%,transparent);background:color-mix(in srgb,var(--a1) 25%,var(--panel))}100%{box-shadow:0 0 0 8px transparent}}
.hp-ideen{display:grid;gap:8px;margin:4px 0 8px}.hp-ideen[hidden]{display:none}
.hp-idt{font:700 11px/1 var(--sans);letter-spacing:.06em;text-transform:uppercase;color:var(--mute);padding-left:4px}
.hp-idg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.hp-id{all:unset;cursor:pointer;box-sizing:border-box;display:flex;align-items:center;gap:10px;min-width:0;padding:9px 10px;border-radius:14px;background:var(--panel);border:1px solid color-mix(in srgb,var(--ink) 9%,transparent);transition:transform .15s,box-shadow .15s,border-color .15s}
.hp-id:hover{transform:translateY(-2px);border-color:color-mix(in srgb,var(--c2) 40%,transparent);box-shadow:0 12px 22px -16px var(--c2)}
.hp-idi{display:grid;place-items:center;width:34px;height:34px;flex:none;border-radius:11px;color:#fff;background:linear-gradient(135deg,var(--c1),var(--c2))}.hp-idi .ico{width:17px;height:17px;color:#fff}
.hp-idx{display:grid;gap:2px;min-width:0;flex:1}.hp-idx b{font:750 13px/1.2 var(--sans);color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hp-idx small{font:600 11.5px/1 var(--sans);color:var(--mute)}
.hp-idp{display:grid;place-items:center;width:24px;height:24px;flex:none;border-radius:8px;background:color-mix(in srgb,var(--ink) 6%,transparent);color:var(--ink)}.hp-idp .ico{width:13px;height:13px}
.hp-id:hover .hp-idp{background:var(--c2);color:#fff}
@media (max-width:520px){.hp-idg{grid-template-columns:1fr}}
@media (min-width:1001px){.room.mit-plan .hp.gross .hp-vk{padding-right:200px}}
.hp-lst{display:flex;flex-direction:column;gap:2px}
.hp-ms > .hp-af{flex:none;margin:8px 0 6px}
.hp-pb{display:block;width:min(240px,100%);height:5px;margin-top:5px;border-radius:5px;overflow:hidden;background:color-mix(in srgb,var(--ink) 8%,transparent)}
.hp-pb i{display:block;height:100%;min-width:5px;border-radius:5px;background:linear-gradient(90deg,var(--a1),var(--a2));transition:width .5s cubic-bezier(.3,1.2,.5,1)}
.hp-ok.pop{animation:hpPop .45s cubic-bezier(.3,1.6,.5,1)}
@keyframes hpPop{0%{transform:scale(.6)}55%{transform:scale(1.25)}100%{transform:scale(1)}}
.hp-td.pop .hp-et b{animation:hpStrich .5s ease}
@keyframes hpStrich{from{text-decoration-color:transparent;opacity:1}to{opacity:.7}}
.hp-td .hp-edit{cursor:text;border-radius:5px;transition:background .15s}
.hp-td .hp-edit:hover{background:color-mix(in srgb,var(--a1) 9%,transparent)}
.hp-ren{all:unset;box-sizing:border-box;width:100%;padding:2px 6px;border-radius:7px;background:var(--panel);border:1.5px solid var(--a2);font:650 14px/1.3 var(--sans);color:var(--ink);box-shadow:0 0 0 4px color-mix(in srgb,var(--a1) 14%,transparent)}
@media (prefers-reduced-motion:reduce){.hp-ok.pop,.hp-td.pop .hp-et b{animation:none}}
/* Eingabe sticht heraus (Ben 12.12.: „geht unter, andere Farbe“): blaue Fläche + Rand, Datei reinziehen */
.hp .hp-af{position:relative;background:linear-gradient(180deg,color-mix(in srgb,var(--a1) 10%,var(--panel)),color-mix(in srgb,var(--a1) 5%,var(--panel)));border:2px solid color-mix(in srgb,var(--a1) 42%,transparent);box-shadow:0 14px 28px -18px color-mix(in srgb,var(--a2) 70%,transparent),inset 0 1px 0 rgba(255,255,255,.7)}
.hp .hp-af:hover{border-color:color-mix(in srgb,var(--a1) 62%,transparent)}
.hp .hp-af:focus-within{border-color:var(--a2);background:var(--panel);box-shadow:0 0 0 5px color-mix(in srgb,var(--a1) 16%,transparent),0 14px 28px -18px color-mix(in srgb,var(--a2) 70%,transparent)}
.hp .hp-af input::placeholder{color:color-mix(in srgb,var(--a2) 62%,var(--mute))}
.hp .hp-af .hp-pw{background:var(--panel);box-shadow:0 1px 2px rgba(20,40,90,.08);color:var(--a2)}
.hp-afd{all:unset;cursor:pointer;display:grid;place-items:center;width:32px;height:32px;border-radius:10px;flex:none;background:var(--panel);color:var(--a2);box-shadow:0 1px 2px rgba(20,40,90,.08)}
.hp-afd:hover{background:color-mix(in srgb,var(--a1) 14%,var(--panel))}.hp-afd:focus-visible{outline:2px solid var(--a2);outline-offset:2px}.hp-afd .ico{width:16px;height:16px}
.hp .hp-af.drag{border-style:dashed;border-color:var(--a2);background:color-mix(in srgb,var(--a1) 16%,var(--panel))}
.hp .hp-af.drag > *{visibility:hidden}
.hp .hp-af.drag::after{content:attr(data-drop);position:absolute;inset:0;display:grid;place-items:center;font:750 15px/1.2 var(--sans);color:var(--a2);pointer-events:none}
@media (max-width:760px){.hp-afd{display:none}}
.hp-side,.hp-cal{min-width:0}
.hp-af{min-width:0}.hp-af input{min-width:0}
.hp-mini .hp-mk1{gap:14px}
/* große To-do-Eingabe */
.hp-af{display:flex;align-items:center;gap:10px;min-height:58px;padding:7px 8px 7px 9px;border-radius:17px;background:var(--panel);border:1.5px solid color-mix(in srgb,var(--ink) 11%,transparent);box-shadow:0 1px 2px rgba(15,23,42,.04),0 12px 26px -20px rgba(15,23,42,.4);box-sizing:border-box;cursor:text;transition:border-color .15s,box-shadow .15s}
.hp-af:focus-within{border-color:var(--a2);box-shadow:0 0 0 4px color-mix(in srgb,var(--a2) 13%,transparent),0 12px 26px -20px rgba(15,23,42,.4)}
.hp-afp{all:unset;cursor:pointer;display:grid;place-items:center;width:38px;height:38px;border-radius:12px;flex:none;color:#fff;background:linear-gradient(135deg,var(--a1),var(--a2))}
.hp-afp .ico{width:19px;height:19px;stroke-width:2.6}
.hp-af input{all:unset;flex:1;min-width:60px;font:600 16px/1.3 var(--sans);color:var(--ink)}
.hp-af input::placeholder{color:color-mix(in srgb,var(--ink) 38%,transparent)}
.hp-afo{display:flex;gap:6px;flex:none}
.hp-pw{position:relative;display:inline-flex;align-items:center;gap:5px;height:32px;padding:0 4px 0 9px;border-radius:10px;background:color-mix(in srgb,var(--ink) 5%,transparent);color:var(--mute)}
.hp-pw .ico{width:14px;height:14px}
.hp-pw.kurz{padding-left:4px}
.hp-pill{all:unset;cursor:pointer;height:32px;padding:0 6px;font:650 13px/32px var(--sans);color:var(--ink)}
.hp-afg{all:unset;cursor:pointer;flex:none;height:38px;padding:0 15px;border-radius:12px;background:var(--ink);color:var(--panel);font:750 13.5px/38px var(--sans)}
.hp-afg:hover{opacity:.88}
/* große Ansicht: To-dos links, Tagesplan rechts */
.hp-body{grid-template-columns:minmax(380px,.95fr) minmax(0,1.05fr)!important}
.hp-side{border-right:1px solid var(--hl);background:var(--panel)!important;padding:22px!important;gap:14px!important}
.hp-cal{border-right:0!important;padding:18px 22px 22px 12px!important}
.hp-sh{display:flex;align-items:center;gap:12px}.hp-sh h3{font:800 19px/1.2 var(--sans)!important;letter-spacing:-.02em}.hp-sh small{display:block;margin-top:3px;font:550 13px/1.35 var(--sans);color:var(--mute)}
.hp-vl{height:auto!important;max-height:460px;margin:0 -10px!important;padding:0 2px!important}
.hp-calh{display:flex;align-items:baseline;gap:10px;margin:0 0 14px 56px}.hp-calh b{font:800 15px/1.2 var(--sans);color:var(--ink)}.hp-calh small{font:550 12.5px/1.3 var(--sans);color:var(--mute)}
.hp-td[draggable="true"]{cursor:grab}
.hp-zu{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 16px;border-radius:12px;background:var(--ink);color:var(--panel);font:750 14px/1 var(--sans);box-shadow:0 8px 18px -12px rgba(15,23,42,.6);flex:none}
.hp-zu:hover{opacity:.9}.hp-zu .ico{width:16px;height:16px}
@media (max-width:760px){.hp-af{flex-wrap:wrap}.hp-af input{flex:1 1 calc(100% - 60px)}.hp-afo{order:3}.hp-afg{order:4;margin-left:auto}.hp-body{grid-template-columns:1fr!important}.hp-side{border-right:0;border-bottom:1px solid var(--hl)}.hp-mini .hp-mf{padding-right:56px}.hp-ms{height:auto!important}}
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

// info.lernen: { t, sub, go, ok, thema } – heutiges Lernthema (mission.js); info.klausur: { name, tage, iso }; info.serie – live gelesen
export function heutePlan({ name = '', info = {} } = {}) {
  css();
  const LN = () => info.lernen || null, KL = () => info.klausur || null;
  const heute = dk();
  let sel = heute, wo = 0, neuId = null, cfgOffen = false, gesagt = 0, ziehId = null, popId = null, klickXY = null;
  const card = h('section', { class: 'hp nomath', 'aria-label': L('Dein Tag', 'Your day') });   // nomath: Dateinamen mit _ oder {} nicht als Formel setzen
  const maxF = h('span', { class: 'h5-maxf' }); face(maxF, { follow: true });
  const pulse = (m, ms = 1300) => { try { maxF.__face.pulse(m, ms); } catch (e) {} };
  const maxBtn = h('button', { class: 'hp-maxb', type: 'button', title: L('Max, plane meinen Tag', 'Max, plan my day'), 'aria-label': L('Max, plane meinen Tag', 'Max, plan my day'), onclick: () => maxPlant() }, maxF);
  const blase = h('p', { class: 'h5-sp' });
  // Ben 12.12.: keine Sprüche-Zeile mehr unter der Überschrift – Max reagiert mit dem Gesicht, Wichtiges (Plan steht, Feierabend …) kommt als kurze Meldung
  const sag = (txt, mood = 'happy', leise = false) => { gesagt = Date.now(); pulse(mood); if (!leise) toast(txt); };
  const datum = h('span', { class: 'hp-dat' }), titel = h('h2', { class: 'hp-h' });
  const woche = h('div', { class: 'hp-woche', role: 'group', 'aria-label': L('Woche', 'Week') });
  const wkLab = h('small');
  const wk = h('div', { class: 'hp-wk' }, h('div', { class: 'hp-wkn' }, wkLab, h('button', { class: 'hp-pf', type: 'button', 'aria-label': L('Woche zurück', 'Previous week'), html: ico('left'), onclick: () => { wo--; malen(); } }), h('button', { class: 'hp-pf', type: 'button', 'aria-label': L('Heute', 'Today'), html: ico('calendar'), title: L('Heute', 'Today'), onclick: () => { wo = 0; sel = heute; malen(); } }), h('button', { class: 'hp-pf', type: 'button', 'aria-label': L('Woche vor', 'Next week'), html: ico('right'), onclick: () => { wo++; malen(); } })), woche);
  const meta = h('div', { class: 'hp-meta' });
  const gear = h('button', { class: 'hp-gear', type: 'button', 'aria-expanded': 'false', onclick: () => { cfgOffen = !cfgOffen; malen(); if (cfgOffen) spur('Heute-Plan', 'Anpassen'); } }, h('span', { html: ico('tune') }), L('Anpassen', 'Customise'));
  const inbox = h('div', { class: 'hp-inbox', hidden: true }), raster = h('div', { class: 'hp-raster' });
  const cfgEl = h('div', { hidden: true }), konf = h('div', { class: 'hp-konf', 'aria-hidden': 'true' });

  // Automatische Einträge: Vorlesungen (Stundenplan), Lernthema (Lernplan), Tagesduell
  let F = null;
  import('./fdt.js').then(m => { F = m; malen(); addEventListener('bm:tdu', () => card.isConnected && malen()); }).catch(() => {});
  const autos = d => {
    const c = cfg(), az = autoZ(d), out = [];
    if (c.vl) { try { for (const s of M.sessionsOn(new Date(d + 'T12:00'))) out.push({ id: '@vl' + s.s, k: 'vl', t: s.t, z: hm(minAus(s.s)), d: Math.max(15, Math.round((s.e - s.s) / 6e4)), sub: [hm(minAus(s.s)) + '–' + hm(minAus(s.e)), s.o].filter(Boolean).join(' · '), fest: 1, ok: false, vorbeiVl: d < heute || (d === heute && s.e < Date.now()) }); } catch (e) {} }
    const lernen = LN(); if (d === heute && c.lern && lernen && lernen.t) out.push({ id: '@lernen', k: 'lernen', t: lernen.t, sub: lernen.sub, ok: !!lernen.ok, go: lernen.go, los: L('Los', 'Go'), z: az.lernen, d: c.block });
    if (d === heute && c.duell && F) { let g = null; try { g = F.tagesGegner(); } catch (e) {} if (g) out.push({ id: '@duell', k: 'duell', t: L(`Tagesduell gegen ${g.n}`, `Daily duel vs ${g.n}`), sub: L('3 Runden · Sieg = 1 Dreh', '3 rounds · win = 1 spin'), ok: !!F.heuteGespielt(), go: () => F.openTagesquiz(), los: L('Annehmen', 'Accept'), z: az.duell, d: 15 }); }
    return out;
  };
  const alleVon = d => [...autos(d), ...eintraege(d).map(x => Object.assign(x, { eigen: 1 }, x.href ? { go: () => { location.hash = x.href; }, los: L('Los', 'Go') } : {}))];

  function hinzu(t, z, d, k = 'aufgabe', href = '') {
    t = String(t || '').trim().slice(0, 140); if (!t) return null;
    const l = eintraege(sel); const x = { id: uid(), t, k, ok: 0, d: +d || (k === 'datei' ? 60 : 30) }; if (z && minVon(z) != null) x.z = z; if (href) x.href = href;
    l.push(x); setze(sel, l); neuId = x.id; malen(); spur('Heute-Plan', 'Eintrag ' + k); return x;
  }
  const zeitSetzen = (x, z) => { if (x.eigen) { const l = eintraege(sel), y = l.find(q => q.id === x.id); if (!y) return; if (z) y.z = z; else delete y.z; setze(sel, l); } else if (x.k !== 'vl') setAutoZ(sel, x.k, z); neuId = x.id; malen(); };
  // Freie Lücken zwischen Tagesbeginn und Feierabend (Vorlesung + 15 Min. Weg)
  function luecken(d, liste) {
    const c = cfg(); let a = minVon(c.von) ?? 480; const e = minVon(c.bis) ?? 1200;
    if (d === heute) a = Math.max(a, Math.ceil((jetztMin() + 5) / 15) * 15);
    const busy = liste.filter(x => x.z && !(x.ok && x.eigen)).map(x => [minVon(x.z), minVon(x.z) + (x.d || 30) + (x.k === 'vl' ? 15 : 0)]).sort((p, q) => p[0] - q[0]);
    const frei = []; let t = a;
    for (const [s, en] of busy) { if (s > t) frei.push([t, Math.min(s, e)]); t = Math.max(t, en); if (t >= e) break; }
    if (t < e) frei.push([t, e]);
    return frei.filter(([s, en]) => en - s >= 30);
  }
  function maxPlant() {
    const c = cfg(), liste = alleVon(sel), frei = luecken(sel, liste);
    const offen = liste.filter(x => !x.ok && !x.z && x.k !== 'vl').sort((p, q) => (q.k === 'lernen') - (p.k === 'lernen'));
    if (!offen.length) { sag(liste.some(x => !x.ok && x.k !== 'vl') ? L('Alles hat schon eine Uhrzeit. Zieh einen Block, wenn du etwas schieben willst.', 'Everything already has a time. Drag a block to move it.') : L('Gib mir erst was zu tun – schreib rechts rein, was ansteht.', 'Give me something to do first – add what’s due on the right.'), 'smug'); return; }
    const l = eintraege(sel); let n = 0, rest = 0;
    for (const x of offen) {
      const dauer = x.k === 'lernen' ? c.block : (x.d || 30);
      const i = frei.findIndex(([s, e]) => e - s >= dauer); if (i < 0) { rest++; continue; }
      const s = frei[i][0], z = hm(s); frei[i][0] = s + dauer + c.pause; if (frei[i][1] - frei[i][0] < 15) frei.splice(i, 1);
      if (x.eigen) { const y = l.find(q => q.id === x.id); if (y) y.z = z; } else setAutoZ(sel, x.k, z);
      n++;
    }
    setze(sel, l); malen();
    const vl = liste.some(x => x.k === 'vl');
    sag(n ? L(`Steht: ${n} ${n === 1 ? 'Block' : 'Blöcke'}${vl ? ' um deine Vorlesungen herum' : ''}, ${c.pause} Min. Pause dazwischen.${rest ? ` ${rest} ${rest === 1 ? 'passt' : 'passen'} heute nicht mehr – schieb das auf morgen.` : ''}`, `Done: ${n} block${n === 1 ? '' : 's'}${vl ? ' around your lectures' : ''}, ${c.pause}-min breaks.${rest ? ` ${rest} won’t fit today.` : ''}`) : L('Heute ist kein Platz mehr frei. Schieb Offenes auf morgen.', 'No free time left today. Move open tasks to tomorrow.'), n ? 'happy' : 'smug');
    spur('Heute-Plan', 'Max plant');
  }
  function aufMorgen() {
    const l = eintraege(sel), offen = l.filter(x => !x.ok); if (!offen.length) { sag(L('Hier ist nichts Offenes mehr.', 'Nothing open here.'), 'smug'); return; }
    const m = tag(sel, 1), lm = eintraege(m); offen.forEach(x => { delete x.z; lm.push(x); });
    setze(m, lm); setze(sel, l.filter(x => x.ok)); malen();
    sag(L(`${offen.length} ${offen.length === 1 ? 'Aufgabe liegt' : 'Aufgaben liegen'} jetzt auf morgen. Kein Stress.`, `${offen.length} task${offen.length === 1 ? '' : 's'} moved to tomorrow.`), 'happy');
  }
  const dateien = fs => { fs = [...(fs || [])]; if (!fs.length) return; fs.forEach(f => hinzu(L(`„${String(f.name).replace(/\.[^.]+$/, '')}“ durcharbeiten`, `Work through “${String(f.name).replace(/\.[^.]+$/, '')}”`), '', 60, 'datei')); import('./app.js').then(A => A.startUpload(fs)).catch(() => {}); sag(L('Hab ich. Liegt in deiner Bibliothek und steht als Aufgabe drin – tipp auf mich, dann plan ich es ein.', 'Got it. It’s in your library and on your list – tap me to schedule it.')); };

  // Fokus-Timer je Aufgabe
  let fokus = null, fokusT = 0;
  try { fokus = JSON.parse(sessionStorage.getItem('bm.hpFokus') || 'null'); } catch (e) {}
  const fokusSpeichern = () => { try { fokus ? sessionStorage.setItem('bm.hpFokus', JSON.stringify(fokus)) : sessionStorage.removeItem('bm.hpFokus'); } catch (e) {} };
  const uhr = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); };
  const fokusStart = x => { const d = x.d || 25; fokus = { id: x.id, tag: sel, end: Date.now() + d * 6e4, dauer: d * 6e4 }; fokusSpeichern(); malen(); sag(L(`Fokus an: ${d} Minuten nur „${x.t}“. Handy weg.`, `Focus on: ${d} minutes of “${x.t}”. Phone away.`), 'happy'); spur('Heute-Plan', 'Fokus'); };
  const fokusTick = () => {
    clearTimeout(fokusT); if (!fokus || !card.isConnected) return;
    const rest = fokus.end - Date.now();
    if (rest <= 0) { const l = eintraege(fokus.tag), y = l.find(q => q.id === fokus.id); if (y) { y.ok = 1; setze(fokus.tag, l); } fokus = null; fokusSpeichern(); malen(); try { import('./quizton.js').then(T => T.sfx('sieg')); } catch (e) {} sag(L('Fokus-Block geschafft und abgehakt. 5 Minuten Pause, dann weiter.', 'Focus block done. 5-minute break.'), 'happy'); return; }
    const b = card.querySelector('.hp-ib.an span:last-child'), bar = card.querySelector('.hp-fb');
    if (b) b.textContent = uhr(rest); if (bar) bar.style.transform = `scaleX(${1 - rest / fokus.dauer})`;
    fokusT = setTimeout(fokusTick, 1000);
  };

  // Rechte Spalte
  // Große To-do-Eingabe (Ben 12.12.: „sieht zu billig aus“ → wie Things/Todoist): Plus, Text, „Wann?“ und Dauer als Pillen, Enter = rein
  const ZEITEN = [['', L('Max plant', 'Max plans')], ...Array.from({ length: 61 }, (_, k) => 7 * 60 + k * 15).map(m => [hm(m), hm(m) + L(' Uhr', '')])];
  function parseTodo(txt) {
    let t = ' ' + String(txt || '') + ' ', zz = null, dd = null;
    const mz = t.match(/\s(?:um|ab|gegen)?\s*([01]?\d|2[0-3])(?:[:.]([0-5]\d))?\s*uhr\b/i) || t.match(/\s(?:um|ab|gegen)?\s*([01]?\d|2[0-3])[:.]([0-5]\d)(?=\s)/);
    if (mz) { zz = String(mz[1]).padStart(2, '0') + ':' + (mz[2] || '00'); t = t.replace(mz[0], ' '); }
    const md = t.match(/\s(\d{1,3})\s*(?:min(?:uten|\.)?|m)(?=[\s.,!]|$)/i), mh = t.match(/\s(\d(?:[.,]\d)?)\s*(?:std\.?|stunden?|h)(?=[\s.,!]|$)/i);
    if (md) { dd = Math.max(5, Math.min(480, +md[1])); t = t.replace(md[0], ' '); } else if (mh) { dd = Math.round(parseFloat(mh[1].replace(',', '.')) * 60); t = t.replace(mh[0], ' '); }
    return { t: t.replace(/\s+/g, ' ').replace(/\s(um|ab|für|fuer)\s*$/i, '').trim(), z: zz, d: dd };
  }
  const BEISPIELE = [L('Neues To-do …', 'New to-do …'), L('z. B. Übungsblatt 3 um 14 Uhr', 'e.g. Problem set 3 at 2 pm'), L('z. B. Mail an Prof 15 min', 'e.g. Email the prof 15 min'), L('z. B. Kapitel 4 lesen 1,5 Std.', 'e.g. Read chapter 4 1.5 h')];
  function addFeld(ph) {
    const t = h('input', { type: 'text', placeholder: ph, maxlength: '140', 'aria-label': L('Neues To-do', 'New to-do') });
    const z = h('select', { class: 'hp-pill', 'aria-label': L('Uhrzeit', 'Time'), title: L('Uhrzeit – „Max plant“ heißt: Max sucht eine Lücke', 'Time – “Max plans” means Max finds a slot') }, ZEITEN.map(([v, n]) => h('option', { value: v }, n)));
    const d = h('select', { class: 'hp-pill', 'aria-label': L('Dauer', 'Duration') }, [15, 30, 45, 60, 90, 120].map(m => h('option', { value: m, selected: m === 30 }, dauerTxt(m))));
    const erk = () => { const r = parseTodo(t.value); [[z, r.z], [d, r.d]].forEach(([sel0, v]) => { if (v == null) return; const vs = String(v); if (![...sel0.options].some(o => o.value === vs)) sel0.append(h('option', { value: vs }, sel0 === z ? vs + L(' Uhr', '') : dauerTxt(+vs))); if (sel0.value !== vs) { sel0.value = vs; const pw = sel0.closest('.hp-pw'); if (pw) { pw.classList.remove('erk'); void pw.offsetWidth; pw.classList.add('erk'); } } }); return r; };
    t.addEventListener('input', erk);
    const los = () => { const r = erk(); if (r.t !== t.value.trim() && r.t) t.value = r.t; const x = hinzu(t.value, z.value, d.value); if (!x) { t.focus(); return; } t.value = ''; z.value = ''; d.value = '30'; t.focus(); if (Date.now() - gesagt > 4000) sag(x.z ? L(`Steht drin: ${x.z} Uhr „${x.t}“.`, `Added: ${x.z} “${x.t}”.`) : L('Notiert. Sammel ruhig alles – dann mach ich dir daraus den Plan.', 'Noted. Add everything – then I’ll turn it into a plan.'), 'happy', true); };
    t.addEventListener('keydown', e => { if (e.key === 'Enter') los(); });
    { let bi = 0; const dreh = setInterval(() => { if (!t.isConnected) { if (card.isConnected) return; clearInterval(dreh); return; } if (t.value || document.activeElement === t || document.hidden) return; bi = (bi + 1) % BEISPIELE.length; t.placeholder = BEISPIELE[bi]; }, 3800); }
    const anh = h('button', { class: 'hp-afd', type: 'button', 'aria-label': L('Skript oder Notizen anhängen', 'Attach slides or notes'), title: L('Skript oder Notizen anhängen – oder einfach hier reinziehen', 'Attach slides or notes – or just drop them here'), html: ico('upload'), onclick: () => datei.click() });
    const el = h('div', { class: 'hp-af', 'data-drop': L('Loslassen – Max macht daraus eine Aufgabe', 'Drop it – Max turns it into a task'), onclick: e => { if (e.target === el) t.focus(); } }, h('button', { class: 'hp-afp', type: 'button', 'aria-label': L('Hinzufügen', 'Add'), html: ico('plus'), onclick: los }), t, h('span', { class: 'hp-afo' }, anh, h('span', { class: 'hp-pw' }, h('span', { html: ico('clock') }), z), h('span', { class: 'hp-pw kurz' }, d)), h('button', { class: 'hp-afg', type: 'button', onclick: los }, L('Hinzufügen', 'Add')));
    // Dateien direkt ins Eingabefeld ziehen (Ben 12.12.: „per Drag and Drop anbieten“) – Aufgabe + Upload wie unten im großen Tagesplan
    const hatDatei = e => !ziehId && e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files');
    ['dragenter', 'dragover'].forEach(ty => el.addEventListener(ty, e => { if (!hatDatei(e)) return; e.preventDefault(); el.classList.add('drag'); }));
    el.addEventListener('dragleave', e => { if (!el.contains(e.relatedTarget)) el.classList.remove('drag'); });
    el.addEventListener('drop', e => { el.classList.remove('drag'); if (!hatDatei(e)) return; e.preventDefault(); e.stopPropagation(); dateien(e.dataTransfer.files); });
    return { el, zeit: v => { z.value = ZEITEN.some(([q]) => q === v) ? v : ''; t.focus(); } };
  }
  const sideF = addFeld(L('Neues To-do …', 'New to-do …'));
  const datei = h('input', { type: 'file', multiple: true, hidden: true, accept: '.pdf,.ppt,.pptx,.doc,.docx,.txt,.md,image/*' });
  datei.onchange = () => { dateien(datei.files); datei.value = ''; };
  const drop = h('div', { class: 'hp-drop', role: 'button', tabindex: '0', onclick: () => datei.click(), onkeydown: e => { if (e.key === 'Enter') datei.click(); } }, h('span', { html: ico('upload') }), h('span', {}, h('b', {}, L('Notizen oder Skripte reinziehen', 'Drop notes or slides')), h('small', {}, L('Landet in deiner Bibliothek und als Aufgabe im Plan', 'Goes to your library and onto your plan'))), datei);
  ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { if (ziehId) return; e.preventDefault(); drop.classList.add('drag'); }));
  drop.addEventListener('dragleave', () => drop.classList.remove('drag'));
  drop.addEventListener('drop', e => { if (ziehId) return; e.preventDefault(); e.stopPropagation(); drop.classList.remove('drag'); dateien(e.dataTransfer && e.dataTransfer.files); });
  const lk = (ic, t, fn, sub) => h('button', { class: 'hp-lk', type: 'button', onclick: fn }, h('span', { html: ico(ic) }), t, sub ? h('small', {}, sub) : null);
  const spLink = h('a', { class: 'hp-lk', href: '#/app/stundenplan' });
  const vList = h('div', { class: 'hp-ms hp-vl' }), vLst = h('div', { class: 'hp-lst' });
  vList.append(vLst, sideF.el);   // Eingabe steht UNTER der Liste (Ben 12.12.: „unter dem letzten To-do das Plus“)
  const side = h('aside', { class: 'hp-side' },
    h('div', { class: 'hp-sh' }, h('span', { class: 'hp-sq', html: ico('calendar') }), h('div', {}, h('h3', {}, L('Deine To-dos', 'Your to-dos')), h('small', {}, L('Sammle alles – Max macht daraus deinen Plan.', 'Collect everything – Max turns it into your plan.')))),
    vList,
    h('button', { class: 'hp-plan', type: 'button', onclick: maxPlant }, h('span', { html: ico('spark') }), L('Max, mach daraus meinen Plan', 'Max, turn this into my plan')),
    drop,
    h('div', { class: 'hp-row' }, lk('right', L('Offenes auf morgen schieben', 'Move open tasks to tomorrow'), aufMorgen), lk('download', L('Tag in meinen Kalender', 'Add day to my calendar'), () => icsTag(sel, alleVon(sel)), '.ics'), h('div', { class: 'hp-sep' }), spLink));

  // Max mit Frage steht ÜBER der Karte (Ben 12.12.); die Karte ist klein (ein Tag quer), Klick = groß
  const lvSlot = h('div', { class: 'hp-lvl' });   // Level, Automat, Umkleide, Max/Marie (level.js, Ben 12.12.: Variante A)
  // Ben 12.12.: die Frage „Was steht heute an?“ ist weg, Max sitzt ganz links in der Level-Leiste
  import('./level.js').then(m => { const lv = m.levelLeiste(); lv._vorne = maxBtn; lvSlot.replaceChildren(lv); dispatchEvent(new Event('bm:los')); }).catch(() => {});
  const hello = h('header', { class: 'hp-hello hp-hello-lv' }, lvSlot);   // Leiste über die ganze Breite (wie die Karten darunter)
  let gross = false; try { gross = sessionStorage.getItem('bm.hpGross') === '1'; } catch (e) {}
  const umschalten = v => { gross = v; try { sessionStorage.setItem('bm.hpGross', v ? '1' : '0'); } catch (e) {} malen(); card.dispatchEvent(new CustomEvent('hp:groesse', { bubbles: true, detail: v })); if (v) spur('Heute-Plan', 'Kalender groß'); };
  const zu = h('button', { class: 'hp-zu', type: 'button', onclick: () => umschalten(false) }, h('span', { html: ico('shrink') }), L('Verkleinern', 'Collapse'));
  const mini = h('div', { class: 'hp-mini' });
  const calEl = h('div', { class: 'hp-cal' }, h('div', { class: 'hp-calh' }, h('b', {}, L('Tagesplan', 'Day plan')), h('small', {}, L('To-dos hierher ziehen · Klick in eine Uhrzeit = neues To-do', 'Drag to-dos here · click a time = new to-do'))), raster);
  const mBox = h('div', { class: 'hp-ms' }), mLst = h('div', { class: 'hp-lst' });
  { const taste = e => { if (!card.isConnected) return removeEventListener('keydown', taste); if (e.key !== 'n' && e.key !== 'N' || e.metaKey || e.ctrlKey || e.altKey) return; const a = document.activeElement; if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable) || document.querySelector('.modal-bg,.lvp-bg,.lo-bg')) return; const inp = card.querySelector((gross ? '.hp-voll' : '.hp-mini') + ' .hp-af input'); if (inp) { e.preventDefault(); inp.focus(); inp.scrollIntoView({ block: 'nearest' }); } }; addEventListener('keydown', taste); }   // kleine Ansicht: dasselbe Raster senkrecht in einer Scrollbox (Ben 12.12.: Kalender immer Hochformat)
  const voll = h('div', { class: 'hp-voll' }, h('div', { class: 'hp-vk' }, wk, zu), meta, cfgEl, h('div', { class: 'hp-body' }, side, calEl));
  card.append(konf, mini, voll);

  function konfetti() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const farben = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899'];
    for (let i = 0; i < 40; i++) { const p = h('i', { style: { left: '60px', top: '60px', background: farben[i % 5] } }); konf.appendChild(p); const a = Math.random() * Math.PI / 1.4, v = 140 + Math.random() * 280;
      try { p.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * v}px,${Math.sin(a) * v + 120}px) rotate(${Math.random() * 720}deg)`, opacity: 0 }], { duration: 1300 + Math.random() * 600, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => p.remove(); } catch (e) { p.remove(); } }
  }
  function abhaken(x) {
    const l = eintraege(sel), y = l.find(q => q.id === x.id); if (!y) return;
    y.ok = y.ok ? 0 : 1; if (fokus && fokus.id === y.id) { fokus = null; fokusSpeichern(); }
    setze(sel, l); neuId = null; popId = y.ok ? y.id : null; malen(); popId = null;
    if (!y.ok) return;
    { const xy = klickXY; import('./level.js').then(m => { const n = m.todo(); if (n && xy) { const b = h('span', { class: 'hp-xp', style: { left: xy[0] + 'px', top: xy[1] + 'px' } }, `+${n} XP`); document.body.appendChild(b); setTimeout(() => b.remove(), 1300); } }).catch(() => {}); }
    try { import('./quizton.js').then(T => T.sfx('richtig')); } catch (e) {}
    const offen = alleVon(sel).filter(q => !q.ok && q.k !== 'vl').length;
    if (!offen) { konfetti(); sag(L(`Alles erledigt${name ? ', ' + name : ''}. Feierabend – morgen geht’s weiter.`, `All done${name ? ', ' + name : ''}. Time off.`), 'happy'); spur('Heute-Plan', 'Alles erledigt'); }
    else if (Date.now() - gesagt > 3000) sag(pick([L('Weg damit. Nächstes.', 'Gone. Next.'), L(`Stark. Noch ${offen} offen.`, `Nice. ${offen} left.`), L('Abgehakt. Fühlt sich gut an, oder?', 'Checked. Feels good, right?')]), 'happy', true);
  }

  // Aktionen eines Eintrags (Raster und „Ohne Uhrzeit“)
  const aktionen = (x, laeuft) => h('span', { class: 'hp-ea' },
    x.go && !x.ok ? h('button', { class: 'hp-go', type: 'button', onclick: e => { e.stopPropagation(); x.go(); } }, x.los || L('Los', 'Go'), h('span', { html: ico('right') })) : null,
    x.eigen && !x.ok ? h('button', { class: 'hp-ib' + (laeuft ? ' an' : ''), type: 'button', title: laeuft ? L('Fokus beenden', 'Stop focus') : L(`Fokus-Timer (${dauerTxt(x.d || 25)})`, 'Focus timer'), 'aria-label': laeuft ? L('Fokus beenden', 'Stop focus') : L('Fokus-Timer starten', 'Start focus timer'), onclick: e => { e.stopPropagation(); if (laeuft) { fokus = null; fokusSpeichern(); malen(); } else fokusStart(x); } }, h('span', { html: ico(laeuft ? 'x' : 'play') }), h('span', {}, laeuft ? uhr(fokus.end - Date.now()) : '')) : null,
    x.eigen && !x.ok ? h('button', { class: 'hp-ib', type: 'button', title: L('Auf morgen schieben', 'Move to tomorrow'), 'aria-label': L('Auf morgen schieben', 'Move to tomorrow'), html: ico('calendar'), onclick: e => { e.stopPropagation(); aufMorgenEins(x); } }) : null,
    x.eigen ? h('button', { class: 'hp-ib', type: 'button', 'aria-label': L('Löschen', 'Delete'), title: L('Löschen', 'Delete'), html: ico('x'), onclick: e => { e.stopPropagation(); setze(sel, eintraege(sel).filter(q => q.id !== x.id)); malen(); } }) : null);
  const aufMorgenEins = x => { const l = eintraege(sel), i = l.findIndex(q => q.id === x.id); if (i < 0) return; const [y] = l.splice(i, 1); delete y.z; y.ok = 0; setze(sel, l); const t2 = tag(sel, 1); setze(t2, [...eintraege(t2), y]); malen(); sag(L(`„${y.t}“ steht jetzt morgen drin.`, `“${y.t}” moved to tomorrow.`), 'smug', true); };
  // Uhrzeit direkt in der Liste ändern: Klick auf die Zeit
  const zeitWahl = (zel, x) => { const s0 = h('select', { class: 'hp-tdzs', 'aria-label': L('Uhrzeit', 'Time') }, ZEITEN.map(([v, n]) => h('option', { value: v, selected: (x.z || '') === v }, v ? v : L('ohne', 'none')))); if (x.z && !ZEITEN.some(([v]) => v === x.z)) s0.prepend(h('option', { value: x.z, selected: true }, x.z));
    let fertig = false; const ende = v => { if (fertig) return; fertig = true; if (v !== undefined && v !== (x.z || '')) zeitSetzen(x, v); else malen(); };
    s0.addEventListener('change', () => ende(s0.value)); s0.addEventListener('blur', () => ende()); s0.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') ende(); });
    ['click', 'mousedown'].forEach(t => s0.addEventListener(t, e => e.stopPropagation()));
    zel.replaceChildren(s0); s0.focus(); try { s0.showPicker && s0.showPicker(); } catch (e) {} };
  const haken = x => x.eigen ? h('button', { class: 'hp-ok' + (x.ok ? ' an' : '') + (x.id === popId ? ' pop' : ''), type: 'button', 'aria-label': x.ok ? L('Wieder öffnen', 'Reopen') : L('Erledigt', 'Done'), html: ico('check'), onclick: e => { e.stopPropagation(); klickXY = [e.clientX, e.clientY]; abhaken(x); } }) : x.ok && x.k !== 'vl' ? h('span', { class: 'hp-ok an', html: ico('check') }) : null;
  // Doppelklick auf ein eigenes To-do = umbenennen (Enter speichert, Esc bricht ab)
  const umbenennen = (b, x) => {
    const row = b.closest('.hp-td'); if (row) row.draggable = false;
    const inp = h('input', { class: 'hp-ren', type: 'text', value: x.t, maxlength: '140', 'aria-label': L('To-do umbenennen', 'Rename to-do') });
    let fertig = false;
    const ende = speichern => { if (fertig) return; fertig = true; const v = inp.value.trim().replace(/\s+/g, ' ').slice(0, 140); if (speichern && v && v !== x.t) { const l = eintraege(sel), y = l.find(q => q.id === x.id); if (y) { y.t = v; setze(sel, l); } } malen(); };
    inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') ende(true); else if (e.key === 'Escape') ende(false); });
    inp.addEventListener('blur', () => ende(true));
    ['click', 'mousedown', 'dragstart'].forEach(t => inp.addEventListener(t, e => e.stopPropagation()));
    b.replaceWith(inp); inp.focus(); inp.select();
  };
  const ziehbar = (el, x) => { if (x.k === 'vl') return; el.draggable = true; el.addEventListener('dragstart', e => { ziehId = x.id; el.classList.add('zieh'); try { e.dataTransfer.setData('text/plain', x.id); e.dataTransfer.effectAllowed = 'move'; } catch (q) {} }); el.addEventListener('dragend', () => { ziehId = null; el.classList.remove('zieh'); ghost.remove(); }); };

  // Zeitraster: Start/Ende aus Einstellungen und Terminen
  let r0 = 480, r1 = 1200;
  const yVon = m => (m - r0) / 60 * H;
  const mVon = y => Math.max(r0, Math.min(r1 - 15, Math.round((r0 + y / H * 60) / 15) * 15));
  const ghost = h('div', { class: 'hp-ghost' }, h('span'));
  raster.addEventListener('dragover', e => { if (!ziehId) return; e.preventDefault(); const r = raster.getBoundingClientRect(), m = mVon(e.clientY - r.top); ghost.style.top = yVon(m) + 'px'; ghost.firstChild.textContent = hm(m); if (!ghost.isConnected) raster.appendChild(ghost); });
  raster.addEventListener('dragleave', e => { if (!raster.contains(e.relatedTarget)) ghost.remove(); });
  raster.addEventListener('drop', e => { if (!ziehId) return; e.preventDefault(); ghost.remove(); const r = raster.getBoundingClientRect(), m = mVon(e.clientY - r.top); const x = alleVon(sel).find(q => q.id === ziehId); ziehId = null; if (x) { zeitSetzen(x, hm(m)); if (Date.now() - gesagt > 3000) sag(L(`„${x.t}“ um ${hm(m)} Uhr.`, `“${x.t}” at ${hm(m)}.`), 'happy'); } });
  inbox.addEventListener('dragover', e => { if (ziehId) e.preventDefault(); });
  inbox.addEventListener('drop', e => { if (!ziehId) return; e.preventDefault(); const x = alleVon(sel).find(q => q.id === ziehId); ziehId = null; if (x && x.z) zeitSetzen(x, ''); });
  raster.addEventListener('click', e => { if (e.target !== raster && !e.target.classList.contains('hp-std')) return; const r = raster.getBoundingClientRect(), m = mVon(e.clientY - r.top);
    sideF.zeit(hm(m)); sag(L(`Was soll um ${hm(m)} Uhr rein? Schreib’s links in deine To-dos.`, `What goes in at ${hm(m)}? Type it into your to-dos.`), 'smug', true); });

  function rasterMalen(liste, c) {
    const mitZ = liste.filter(x => x.z);
    const starts = mitZ.map(x => minVon(x.z)), ends = mitZ.map(x => minVon(x.z) + (x.d || 30));
    r0 = Math.floor(Math.min(minVon(c.von) ?? 480, ...starts) / 60) * 60; r0 = Math.max(0, Math.min(r0, 20 * 60));
    r1 = Math.ceil(Math.max(minVon(c.bis) ?? 1200, ...ends) / 60) * 60; r1 = Math.min(24 * 60, Math.max(r1, r0 + 4 * 60));
    raster.style.height = yVon(r1) + 'px';
    const kids = [];
    const jm = sel === heute ? jetztMin() : -99;
    for (let m = r0; m <= r1; m += 30) kids.push(h('div', { class: 'hp-std' + (m % 60 ? ' halb' : ''), style: { top: yVon(m) + 'px' } }, m % 60 || Math.abs(m - jm) < 14 ? null : h('span', {}, hm(m))));
    // Spuren für überlappende Termine
    const sorted = mitZ.slice().sort((a, b) => minVon(a.z) - minVon(b.z) || (b.d || 30) - (a.d || 30));   // Blöcke unter 30 Min. werden mindestens so hoch gezeichnet
    const lanes = [], pos = new Map(); let gruppe = [], gEnde = -1;
    const fertig = () => { const n = Math.max(1, ...gruppe.map(g => pos.get(g.id).lane + 1)); gruppe.forEach(g => pos.get(g.id).n = n); gruppe = []; lanes.length = 0; };
    for (const x of sorted) { const s = minVon(x.z), e = s + Math.max(30, x.d || 30); if (s >= gEnde && gruppe.length) fertig(); let ln = lanes.findIndex(end => end <= s); if (ln < 0) { ln = lanes.length; lanes.push(e); } else lanes[ln] = e; pos.set(x.id, { lane: ln, n: 1 }); gruppe.push(x); gEnde = Math.max(gEnde, e); }
    if (gruppe.length) fertig();
    for (const x of sorted) {
      const s = minVon(x.z), d = x.d || 30, a = ART[x.k] || ART.aufgabe, p = pos.get(x.id), hoch = Math.max(Math.min(26, 30 / 60 * H - 3), d / 60 * H - 3);
      const vorbei = x.k === 'vl' ? x.vorbeiVl : (sel < heute || (sel === heute && s + d < jetztMin()));
      const laeuft = !!(fokus && fokus.id === x.id && fokus.tag === sel), kurz = hoch < 44;
      const el = h('div', { class: 'hp-ev' + (x.ok ? ' ok' : '') + (vorbei ? ' vorbei' : '') + (laeuft ? ' laeuft' : '') + (kurz ? ' kurz' : '') + (x.id === neuId ? ' neu' : ''), style: { '--c': a.c, top: (yVon(s) + 1) + 'px', height: hoch + 'px', left: `calc(${p.lane} * (100% / ${p.n}) + 2px)`, width: `calc(100% / ${p.n} - 6px)` }, title: `${x.t} · ${x.z}–${hm(s + d)}` },
        haken(x),
        h('span', { class: 'hp-et' }, h('b', {}, x.t), h('small', {}, x.k === 'vl' ? x.sub : `${x.z}–${hm(s + d)}` + (x.sub && !kurz ? ' · ' + x.sub : ''))),
        aktionen(x, laeuft),
        laeuft ? h('span', { class: 'hp-fb', style: { width: '100%', transform: `scaleX(${Math.max(0, 1 - (fokus.end - Date.now()) / fokus.dauer)})` } }) : null);
      ziehbar(el, x); kids.push(el);
    }
    // freie Lücken (ab 60 Min.) als leiser Knopf
    if (c.luecken && sel >= heute) for (const [s, e] of luecken(sel, liste).filter(([s, e]) => e - s >= 60).slice(0, 4))
      kids.push(h('button', { class: 'hp-lu', type: 'button', style: { top: (yVon(s) + 6) + 'px' }, onclick: ev => { ev.stopPropagation(); const lernen = LN(); const d = Math.min(c.block, e - s); const x = hinzu(L('Lernblock', 'Study block') + (lernen && lernen.thema ? ': ' + lernen.thema : ''), hm(s), d, 'lernen'); if (x) sag(L(`Lernblock um ${hm(s)} drin – ${d} Minuten, dann Pause.`, `Study block at ${hm(s)}.`), 'happy'); } }, h('span', { html: ico('plus') }), L(`Lernblock · frei bis ${hm(e)}`, `Study block · free until ${hm(e)}`)));
    if (sel === heute) { const n = jetztMin(); if (n >= r0 && n <= r1) kids.push(h('div', { class: 'hp-jetzt', style: { top: yVon(n) + 'px' } }, h('span', {}, hm(n)))); }
    raster.replaceChildren(...kids);
  }

  function cfgMalen() {
    const c = cfg();
    const sw = (k, t) => h('label', { class: 'hp-sw' }, t, h('input', { type: 'checkbox', checked: !!c[k], onchange: e => { setCfg({ [k]: e.target.checked ? 1 : 0 }); malen(); } }));
    const zeitF = (k, t) => h('label', { class: 'f' }, t, h('input', { type: 'time', value: c[k], onchange: e => { if (e.target.value) { setCfg({ [k]: e.target.value }); malen(); } } }));
    const selF = (k, t, opts) => h('label', { class: 'f' }, t, h('select', { onchange: e => { setCfg({ [k]: +e.target.value }); malen(); } }, opts.map(([v, n]) => h('option', { value: v, selected: c[k] === v }, n))));
    cfgEl.replaceChildren(h('div', { class: 'hp-cfg' },
      h('div', { class: 'hp-cg' }, sw('vl', L('Vorlesungen aus dem Stundenplan', 'Lectures from timetable')), sw('lern', L('Lernthema des Tages', 'Topic of the day')), sw('duell', L('Tagesduell', 'Daily duel')), sw('luecken', L('Freie Lücken zeigen', 'Show free gaps'))),
      h('div', { class: 'hp-cg' }, zeitF('von', L('Tag beginnt um', 'Day starts at')), zeitF('bis', L('Feierabend um', 'Done at')),
        selF('block', L('Lernblock', 'Study block'), [[25, '25 Min. (Pomodoro)'], [45, '45 Min.'], [60, '60 Min.'], [90, '90 Min.']]), selF('pause', L('Pause dazwischen', 'Break'), [[5, '5 Min.'], [10, '10 Min.'], [15, '15 Min.'], [20, '20 Min.']]),
        h('div', { class: 'f', style: { display: 'grid', gap: '6px', font: '650 12px/1.2 var(--sans)', color: 'var(--mute)' } }, L('Akzentfarbe', 'Accent colour'), h('div', { class: 'hp-farben' }, Object.entries(ACC).map(([k, [, f2]]) => h('button', { class: 'hp-fa' + (c.farbe === k ? ' on' : ''), type: 'button', 'aria-label': k, 'aria-pressed': String(c.farbe === k), style: { '--f': f2 }, onclick: () => { setCfg({ farbe: k }); malen(); } })))))));
  }

  // Kleine Ansicht: ein Tag quer als Zeitleiste (Stunden, Blöcke, Jetzt), darunter Schnell-Eingabe
  const miniF = addFeld(L('Neues To-do …', 'New to-do …'));
  // Lerntools als Vorschläge, solange kaum eigene To-dos drinstehen (Ben 12.12.): Klick = To-do mit „Los“
  const mIdeen = h('div', { class: 'hp-ideen' });
  mBox.append(mLst, miniF.el);   // Lerntool-Ideen wieder raus (Ben 12.12.)
  const IDEEN = [
    { t: L('Karteikarten wiederholen', 'Review flashcards'), k: L('Karteikarten', 'Flashcards'), d: 20, i: 'cards', c1: '#2dd4bf', c2: '#0f766e', href: '#/app/ueben/karten' },
    { t: L('Quiz: 10 Klausurfragen', 'Quiz: 10 exam questions'), k: L('Quiz', 'Quiz'), d: 15, i: 'quiz', c1: '#fb7185', c2: '#be123c', href: '#/app/ueben/quiz' },
    { t: L('Probeklausur schreiben', 'Write a practice exam'), k: L('Probeklausur', 'Practice exam'), d: 90, i: 'exam', c1: '#f39b52', c2: '#d9601c', href: '#/app/klausuren/probe' },
    { t: L('Lernzettel bauen', 'Build a cheat sheet'), k: L('Lernzettel', 'Cheat sheet'), d: 30, i: 'note', c1: '#f7c948', c2: '#b7791f', href: '#/app/ueben/zettel' }];
  function ideenMalen(liste) {
    const eigene = liste.filter(x => x.eigen && !x.ok), schon = new Set(liste.map(x => x.t));
    const frei = IDEEN.filter(x => !schon.has(x.t));
    if (sel < heute || eigene.length >= 2 || !frei.length) { mIdeen.replaceChildren(); mIdeen.hidden = true; return; }
    mIdeen.hidden = false;
    mIdeen.replaceChildren(h('small', { class: 'hp-idt' }, L('Ideen für heute – ein Klick, steht drin', 'Ideas for today – one click to add')),
      h('div', { class: 'hp-idg' }, frei.slice(0, 4).map(x => h('button', { class: 'hp-id', type: 'button', style: { '--c1': x.c1, '--c2': x.c2 }, onclick: () => { const n = hinzu(x.t, '', x.d, 'aufgabe', x.href); if (n) sag(L(`„${x.t}“ steht drin – mit „Los“ geht’s direkt hin.`, `“${x.t}” added.`), 'happy', true); } },
        h('span', { class: 'hp-idi', html: ico(x.i) }), h('span', { class: 'hp-idx' }, h('b', {}, x.k), h('small', {}, dauerTxt(x.d))), h('span', { class: 'hp-idp', html: ico('plus') })))));
  }
  // „Als Nächstes“ in der kleinen Ansicht: nächster Termin/Block mit Uhrzeit, sonst die erste offene Aufgabe
  function naechst(liste) {
    const n = sel === heute ? jetztMin() : -1;
    const x = liste.filter(q => q.z && !q.ok && !(q.k === 'vl' && q.vorbeiVl) && minVon(q.z) + (q.d || 30) > n).sort((p, q) => minVon(p.z) - minVon(q.z))[0] || liste.find(q => !q.z && !q.ok);
    if (!x) return h('div', { class: 'hp-mn leer' }, h('span', { class: 'hp-mnl' }, L('Als Nächstes', 'Up next')), h('b', {}, L('Nichts mehr offen – genieß den Tag.', 'Nothing left – enjoy your day.')));
    const a = ART[x.k] || ART.aufgabe, st = x.z ? minVon(x.z) : null, bis = st != null ? st - n : null;
    const wann = st == null ? L('ohne Uhrzeit', 'no time set') : `${x.z}–${hm(st + (x.d || 30))}` + (sel === heute ? (bis > 0 ? L(` · in ${bis >= 60 ? dauerTxt(bis) : bis + ' Min.'}`, ` · in ${bis} min`) : L(' · läuft gerade', ' · happening now')) : '');
    return h('div', { class: 'hp-mn', style: { '--c': a.c } },
      h('span', { class: 'hp-mni', html: ico(a.i) }),
      h('span', { class: 'hp-mnt' }, h('span', { class: 'hp-mnl' }, L('Als Nächstes', 'Up next')), h('b', {}, x.t), h('small', {}, wann + (x.k === 'vl' && x.sub ? ' · ' + x.sub.split(' · ').slice(1).join(' · ') : ''))),
      x.go ? h('button', { class: 'hp-go', type: 'button', onclick: e => { e.stopPropagation(); x.go(); } }, x.los || L('Los', 'Go'), h('span', { html: ico('right') }))
        : x.eigen ? h('button', { class: 'hp-go', type: 'button', onclick: e => { e.stopPropagation(); fokusStart(x); } }, h('span', { html: ico('play') }), L('Fokus', 'Focus')) : null);
  }
  let mGescrollt = '';
  const mScroll = () => { const k = sel + (gross ? 'g' : 'k'); if (mGescrollt === k) return; mGescrollt = k; requestAnimationFrame(() => { const t = alleVon(sel).filter(x => x.z && !x.ok).map(x => minVon(x.z)).sort((a, b) => a - b)[0]; const ziel = sel === heute ? Math.max(r0, Math.min(jetztMin() - 45, t ?? 1440)) : (t ?? minVon(cfg().von) ?? 480); mBox.scrollTop = Math.max(0, yVon(ziel) - 8); }); };
  // To-do-Liste der kleinen Ansicht (Ben 12.12.: erst To-dos sammeln, daraus macht Max den Plan): geplante nach Uhrzeit, dann ohne Uhrzeit, Vorlesungen grau dazwischen
  function listeMalen(liste, box) {
    const c = cfg(), n = sel === heute ? jetztMin() : -1;
    const mitZ = liste.filter(x => x.z).sort((a, b) => minVon(a.z) - minVon(b.z)), ohne = liste.filter(x => !x.z);
    const zeile = x => { const a = ART[x.k] || ART.aufgabe, st = x.z ? minVon(x.z) : null, d = x.k === 'lernen' ? c.block : (x.d || 30), laeuft = !!(fokus && fokus.id === x.id && fokus.tag === sel);
      const jetztDran = st != null && sel === heute && st <= n && n < st + d && !x.ok;
      if (x.k === 'vl') return h('div', { class: 'hp-td vl' + (x.vorbeiVl ? ' vorbei' : ''), style: { '--c': a.c } }, h('span', { class: 'hp-tdz' }, x.z), h('span', { class: 'hp-tdv', html: ico('school') }), h('span', { class: 'hp-et' }, h('b', {}, x.t), h('small', {}, x.sub)), h('span', { class: 'hp-tdd' }, dauerTxt(d)), h('span'));
      const el = h('div', { class: 'hp-td' + (x.ok ? ' ok' : '') + (jetztDran ? ' jetzt' : '') + (laeuft ? ' laeuft' : '') + (x.id === neuId ? ' neu' : '') + (x.id === popId ? ' pop' : ''), style: { '--c': a.c } },
        x.eigen && !x.ok ? h('button', { class: 'hp-tdz hp-tdzb' + (st == null ? ' leer' : ''), type: 'button', title: L('Uhrzeit ändern', 'Change time'), onclick: e => { e.stopPropagation(); zeitWahl(e.currentTarget, x); } }, st == null ? L('+ Zeit', '+ time') : x.z) : h('span', { class: 'hp-tdz' + (st == null ? ' leer' : '') }, st == null ? '—' : x.z),
        x.eigen ? haken(x) : x.ok ? h('span', { class: 'hp-ok an', html: ico('check') }) : h('span', { class: 'hp-tdi', html: ico(a.i) }),
        h('span', { class: 'hp-et' }, x.eigen && !x.ok ? h('b', { class: 'hp-edit', title: L('Doppelklick zum Umbenennen', 'Double-click to rename'), ondblclick: e => { e.stopPropagation(); umbenennen(e.currentTarget, x); } }, x.t) : h('b', {}, x.t), h('small', {}, [st == null ? null : `${x.z}–${hm(st + d)}`, x.k === 'lernen' ? L('Lernplan', 'study plan') : x.k === 'duell' ? L('Tagesduell', 'daily duel') : x.k === 'datei' ? L('Skript', 'slides') : x.href ? L('Lerntool', 'study tool') : L('Aufgabe', 'task')].filter(Boolean).join(' · '))),
        h('span', { class: 'hp-tdd' }, dauerTxt(d)),
        aktionen(x, laeuft));
      ziehbar(el, x); return el; };
    const kopf = h('div', { class: 'hp-th', 'aria-hidden': 'true' }, h('span', {}, L('Zeit', 'Time')), h('span'), h('span', {}, L('Aufgabe', 'Task')), h('span', {}, L('Dauer', 'Length')), h('span'));
    box.replaceChildren(...(liste.length ? [kopf, ...mitZ.map(zeile), ohne.length && mitZ.length ? h('div', { class: 'hp-tdt' }, L('Noch ohne Uhrzeit', 'Not scheduled yet')) : null, ...ohne.map(zeile)].filter(Boolean)
      : [h('div', { class: 'hp-tdleer' }, h('b', {}, L('Was steht heute an?', 'What’s on today?')), L('Schreib unten alles rein, was du heute erledigen willst – Übungsblatt, Kapitel, Mail an den Prof. Max macht daraus deinen Plan mit Uhrzeiten und Pausen.', 'Add everything you want to get done today. Max turns it into a plan with times and breaks.'))]));
  }
  function miniMalen(liste, c) {
    const mitZ = liste.filter(x => x.z), starts = mitZ.map(x => minVon(x.z)), ends = mitZ.map(x => minVon(x.z) + (x.d || 30));
    const a0 = Math.max(0, Math.floor(Math.min(minVon(c.von) ?? 480, ...starts) / 60) * 60), a1 = Math.min(1440, Math.max(a0 + 360, Math.ceil(Math.max(minVon(c.bis) ?? 1200, ...ends) / 60) * 60));
    const pct = m => ((m - a0) / (a1 - a0) * 100).toFixed(3) + '%';
    const sorted = mitZ.slice().sort((p, q) => minVon(p.z) - minVon(q.z)), lanes = [], lane = new Map(), minW = (a1 - a0) * 0.085;
    for (const x of sorted) { const st = minVon(x.z), en = st + Math.max(x.d || 30, minW); let i = lanes.findIndex(e => e <= st); if (i < 0) { i = lanes.length; lanes.push(en); } else lanes[i] = en; lane.set(x.id, i); }
    const nL = Math.max(1, Math.min(3, lanes.length));
    const ticks = []; for (let m = a0; m <= a1; m += 60) ticks.push(h('span', { class: 'hp-mt' + ((m - a0) % 120 ? ' k' : ''), style: { left: pct(m) } }, (m - a0) % 120 ? null : h('small', {}, String(m / 60 | 0).padStart(2, '0'))));
    const bl = sorted.filter(x => lane.get(x.id) < 3).map(x => { const st = minVon(x.z), a = ART[x.k] || ART.aufgabe, w = Math.max(x.d || 30, minW);
      return h('button', { class: 'hp-mb' + (x.ok ? ' ok' : '') + ((x.k === 'vl' ? x.vorbeiVl : sel === heute && st + (x.d || 30) < jetztMin()) ? ' vorbei' : ''), type: 'button', style: { '--c': a.c, left: pct(st), width: `calc(${pct(st + w)} - ${pct(st)} - 3px)`, top: (lane.get(x.id) * 38) + 'px' }, title: `${x.z}–${hm(st + (x.d || 30))} · ${x.t}`, onclick: e => { e.stopPropagation(); umschalten(true); } }, w / (a1 - a0) > .16 ? h('small', {}, x.z) : null, h('b', {}, x.t)); });
    const n = jetztMin(), jetzt = sel === heute && n >= a0 && n <= a1 ? h('span', { class: 'hp-mj', style: { left: pct(n) } }) : null;
    const ohne = liste.filter(x => !x.z && !x.ok), zaehl = liste.filter(x => x.k !== 'vl'), ok = zaehl.filter(x => x.ok).length, vlN = liste.filter(x => x.k === 'vl').length;
    const frei = sel >= heute ? luecken(sel, liste).reduce((q, [a, b]) => q + b - a, 0) : 0, klausur = KL();
    const d = new Date(sel + 'T12:00');
    const offenOhne = liste.filter(x => !x.z && !x.ok && x.k !== 'vl').length;
    mini.replaceChildren(
      h('div', { class: 'hp-mk1' },
        h('span', { class: 'hp-sq', html: ico('calendar') }),
        h('button', { class: 'hp-md', hidden: true, type: 'button', onclick: () => umschalten(true), title: L('Kalender öffnen', 'Open calendar') }, h('small', {}, d.toLocaleDateString(LOCALE, { weekday: 'short' }).replace('.', '')), h('b', {}, String(d.getDate())), h('small', {}, d.toLocaleDateString(LOCALE, { month: 'short' }).replace('.', ''))),
        h('div', { class: 'hp-mi' },
          h('b', {}, sel === heute ? L('Deine To-dos heute', 'Your to-dos today') : L(`To-dos am ${d.toLocaleDateString(LOCALE, { weekday: 'long' })}`, `To-dos on ${d.toLocaleDateString(LOCALE, { weekday: 'long' })}`)),
          h('span', {}, [sel === heute ? d.toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' }) : null, vlN ? L(`${vlN} ${vlN === 1 ? 'Vorlesung' : 'Vorlesungen'}`, `${vlN} lecture${vlN === 1 ? '' : 's'}`) : null, zaehl.length ? L(`${ok}/${zaehl.length} erledigt`, `${ok}/${zaehl.length} done`) : L('noch nichts geplant', 'nothing planned'), frei >= 30 ? L(`${dauerTxt(frei)} frei`, `${dauerTxt(frei)} free`) : null].filter(Boolean).join(' · ')),
          zaehl.length ? h('span', { class: 'hp-pb', title: L(`${ok} von ${zaehl.length} erledigt`, `${ok} of ${zaehl.length} done`) }, h('i', { style: { width: Math.round(ok / zaehl.length * 100) + '%' } })) : null),
        klausur && klausur.tage != null && klausur.tage >= 0 ? h('span', { class: 'hp-mkl' }, h('i'), klausur.tage === 0 ? L(`${klausur.name} heute`, `${klausur.name} today`) : L(`${klausur.name} in ${klausur.tage} T.`, `${klausur.name} in ${klausur.tage} d`)) : null,
        null),
      mBox,
      h('div', { class: 'hp-mf' },
        h('button', { class: 'hp-mp', type: 'button', onclick: maxPlant }, h('span', { html: ico('spark') }), offenOhne ? L(`Max, mach daraus meinen Plan (${offenOhne})`, `Max, turn this into my plan (${offenOhne})`) : L('Max, plane meinen Tag', 'Max, plan my day')),
        h('button', { class: 'hp-mo', type: 'button', onclick: () => umschalten(true) }, L('Tagesplan ansehen', 'View day plan'))),
      h('button', { class: 'hp-hk', type: 'button', 'aria-label': L('Tagesplan öffnen', 'Open day plan'), title: L('Tagesplan öffnen', 'Open day plan'), html: ico('right'), onclick: () => umschalten(true) }));
  }

  function maxSatz(liste) {
    const klausur = KL();
    const offen = liste.filter(x => !x.ok && x.k !== 'vl'), n = jetztMin();
    const naechsteVl = liste.filter(x => x.k === 'vl' && !x.vorbeiVl).find(x => minVon(x.z) > n);
    if (sel !== heute) return offen.length ? L(`${offen.length} ${offen.length === 1 ? 'Sache' : 'Sachen'} für diesen Tag. Tipp auf mich, dann plan ich sie ein.`, `${offen.length} thing${offen.length === 1 ? '' : 's'} for this day. Tap me to plan.`) : L('Hier ist noch alles frei. Plan schon mal vor – dein zukünftiges Ich dankt dir.', 'Nothing here yet. Plan ahead.');
    if (!offen.length && liste.some(x => x.k !== 'vl')) return L(`Alles erledigt${name ? ', ' + name : ''}. Feierabend!`, `All done${name ? ', ' + name : ''}. Time off!`);
    if (klausur && klausur.tage != null && klausur.tage <= 14) return L(`${klausur.name}: noch ${klausur.tage} ${klausur.tage === 1 ? 'Tag' : 'Tage'}. ${offen.some(x => !x.z) ? 'Tipp auf mich, ich plan dir die Lernblöcke rein.' : 'Heute zählt jeder Block.'}`, `${klausur.name}: ${klausur.tage} days left.`);
    if (naechsteVl) return L(`Um ${naechsteVl.z} hast du ${naechsteVl.t}. ${offen.length ? 'Den Rest plan ich dir drumherum.' : 'In den Lücken ist Platz für Lernblöcke.'}`, `At ${naechsteVl.z} you have ${naechsteVl.t}.`);
    if (!offen.length) return L('Schreib rechts rein, was ansteht – oder klick direkt in eine Uhrzeit.', 'Add what’s due on the right – or click a time slot.');
    if (offen.some(x => !x.z)) return L(`${offen.length} ${offen.length === 1 ? 'Sache' : 'Sachen'} offen. Tipp auf mich, dann verteil ich alles mit Pausen auf den Tag.`, `${offen.length} open. Tap me and I’ll plan it.`);
    return L(`${offen.length} ${offen.length === 1 ? 'Sache' : 'Sachen'} offen – alles hat seine Uhrzeit. Los geht’s.`, `${offen.length} open – all scheduled.`);
  }

  function malen() {
    const c = cfg(), [a1, a2] = ACC[c.farbe] || ACC.blau, klausur = KL(); card.style.setProperty('--a1', a1); card.style.setProperty('--a2', a2);
    const d = new Date(sel + 'T12:00');
    datum.replaceChildren(...(sel === heute ? [h('b', {}, L('Heute', 'Today')), ' · '] : []), d.toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' }));
    const nm = name ? ', ' + name : document.documentElement.classList.contains('bm-guest') ? L(', Fremder', ', stranger') : '';   // Gast ohne Namen (Ben 12.12.)
    titel.textContent = sel === heute ? L(`Was steht heute an${nm}?`, `What’s on today${nm}?`) : sel === tag(heute, 1) ? L(`Was steht morgen an${nm}?`, `What’s on tomorrow${nm}?`) : L(`Was steht am ${d.toLocaleDateString(LOCALE, { weekday: 'long' })} an?`, `What’s on ${d.toLocaleDateString(LOCALE, { weekday: 'long' })}?`);
    gear.setAttribute('aria-expanded', String(cfgOffen)); cfgEl.hidden = !cfgOffen; if (cfgOffen) cfgMalen(); else cfgEl.replaceChildren();
    // Woche
    const mo = new Date(heute + 'T12:00'); mo.setDate(mo.getDate() - ((mo.getDay() + 6) % 7) + wo * 7);
    const tage = Array.from({ length: 7 }, (_, i) => { const x = new Date(mo); x.setDate(mo.getDate() + i); return dk(x); });
    wkLab.textContent = new Date(tage[3] + 'T12:00').toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' });
    const kl = klausur && klausur.iso;
    woche.replaceChildren(...tage.map(t => { const e = eintraege(t); let vl = 0; if (c.vl) { try { vl = M.sessionsOn(new Date(t + 'T12:00')).length; } catch (q) {} }
      return h('button', { class: 'hp-tag' + (t === heute ? ' heute' : '') + (t === sel ? ' on' : '') + (t === kl ? ' kl' : ''), type: 'button', 'aria-pressed': String(t === sel), title: t === kl ? L('Klausur', 'Exam') : '', onclick: () => { sel = t; neuId = null; malen(); pulse('smug'); } },
        h('small', {}, new Date(t + 'T12:00').toLocaleDateString(LOCALE, { weekday: 'short' }).replace('.', '').slice(0, 2)), h('b', {}, String(new Date(t + 'T12:00').getDate())),
        h('i', {}, ...Array.from({ length: Math.min(3, e.filter(x => !x.ok).length) }, () => h('span', { class: 'a' })), ...Array.from({ length: Math.min(2, vl) }, () => h('span')))); }));
    // To-dos ohne Uhrzeit + Raster – klein: in der Scrollbox, groß: links neben der Eingabe
    const liste = alleVon(sel);
    card.classList.toggle('gross', gross); card.classList.toggle('klein', !gross); mini.hidden = gross; voll.hidden = !gross;
    const ohne = liste.filter(x => !x.z);
    inbox.hidden = !ohne.length;
    inbox.replaceChildren(h('small', {}, L('To-dos ohne Uhrzeit · ins Raster ziehen oder „Planen“', 'To-dos without time · drag into the grid or “Plan”')), ...ohne.map(x => { const a = ART[x.k] || ART.aufgabe, laeuft = !!(fokus && fokus.id === x.id && fokus.tag === sel);
      const el = h('div', { class: 'hp-it' + (x.ok ? ' ok' : '') + (x.id === neuId ? ' neu' : ''), style: { '--c': a.c } }, x.eigen ? haken(x) : h('span', { class: 'hp-dot' }), h('span', { class: 'hp-et' }, h('b', {}, x.t), x.sub ? h('small', {}, x.sub) : null), h('span', { class: 'hp-dur' }, dauerTxt(x.k === 'lernen' ? c.block : (x.d || 30))), aktionen(x, laeuft));
      ziehbar(el, x); return el; }));
    if (!gross) { miniMalen(liste, c); listeMalen(liste, mLst); if (fokus) fokusTick(); return; }
    inbox.hidden = true; listeMalen(liste, vLst);
    rasterMalen(liste, c);
    // Kennzahlen
    const zaehl = liste.filter(x => x.k !== 'vl'), ok = zaehl.filter(x => x.ok).length, gesamt = zaehl.length, vlN = liste.filter(x => x.k === 'vl').length;
    const frei = sel >= heute ? luecken(sel, liste).reduce((s, [a, b]) => s + b - a, 0) : 0;
    meta.replaceChildren(...[
      vlN ? h('span', {}, h('i', { style: { background: ART.vl.c } }), L(`${vlN} ${vlN === 1 ? 'Vorlesung' : 'Vorlesungen'}`, `${vlN} lecture${vlN === 1 ? '' : 's'}`)) : null,
      gesamt ? h('span', {}, h('i', { style: { background: ART.aufgabe.c } }), L(`${gesamt} ${gesamt === 1 ? 'Aufgabe' : 'Aufgaben'}`, `${gesamt} task${gesamt === 1 ? '' : 's'}`)) : null,
      frei >= 30 ? h('span', {}, h('i', { style: { background: 'transparent', boxShadow: 'inset 0 0 0 1.5px var(--a2)' } }), L(`${dauerTxt(frei)} frei`, `${dauerTxt(frei)} free`)) : null,
      info.serie ? h('span', { title: L('Lernserie', 'Study streak') }, h('span', { html: FLAMME }), L(`${info.serie} ${info.serie === 1 ? 'Tag' : 'Tage'} Serie`, `${info.serie}-day streak`)) : null,
      klausur && klausur.tage != null && klausur.tage >= 0 ? h('span', { class: 'hp-mk' }, h('i', { style: { background: '#e11d48' } }), klausur.tage === 0 ? L(`${klausur.name}: heute!`, `${klausur.name}: today!`) : L(`${klausur.name} in ${klausur.tage} ${klausur.tage === 1 ? 'Tag' : 'Tagen'}`, `${klausur.name} in ${klausur.tage} day${klausur.tage === 1 ? '' : 's'}`)) : null,
      h('span', { class: 'hp-prog' }, gesamt ? h('b', {}, L(`${ok} von ${gesamt} erledigt`, `${ok} of ${gesamt} done`)) : null, gesamt ? h('span', { class: 'hp-bar' }, h('i', { style: { width: Math.round(100 * ok / gesamt) + '%', background: ok === gesamt ? '#10b981' : '' } })) : null, gear)].filter(Boolean));
    // Stundenplan-Link
    const m0 = me(), hat = (m0.kurse || []).length || (m0.ics && (m0.ics.events || []).length);
    spLink.replaceChildren(h('span', { html: ico('school') }), hat ? L('Stundenplan bearbeiten', 'Edit timetable') : L('Stundenplan verbinden', 'Connect timetable'), h('small', {}, hat ? L('verbunden', 'connected') : L('Vorlesungen automatisch', 'lectures automatically')));
    if (fokus) fokusTick();
  }
  malen();
  card.neu = malen;   // mission.js: Lernthema/Klausur/Serie haben sich geändert
  card.hello = hello;
  const offM = M.onMe(() => { if (!card.isConnected) { if (card.dataset.da) offM(); return; } card.dataset.da = '1'; malen(); });
  const iv = setInterval(() => { if (!card.isConnected) { if (card.dataset.da) clearInterval(iv); return; } card.dataset.da = '1'; if (sel === heute && !document.hidden && !card.contains(document.activeElement) && !ziehId) malen(); }, 60e3);
  return card;
}
