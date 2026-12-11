import{k as Dt,l as Jt}from"./c-CVDESH5K.js";import{a as _t,d as Ut,j as Tt}from"./c-HRR6NWUA.js";import{f as Zt}from"./c-KHFFAJEI.js";import{a as Qt}from"./c-ABUUHFA2.js";import{b as Gt,c as r}from"./c-IC5NGAPJ.js";import{c as t,l as Y,o as j}from"./c-UXDYPEAI.js";var Et={bilanz:{n:"Prof. Bilanz",r:r("Professor f\xFCr Rechnungswesen","Accounting professor"),f:{p:"max",style:"afro",hair:"weiss",eyes:"rund",neck:"fliege",shirt:"strick"}},will:{n:"Wall-Street-Will",r:r("B\xF6rsenh\xE4ndler aus New York","Trader from New York"),f:{p:"max",style:"banker",hair:"schwarz",eyes:"sonnenbrille",neck:"krawatte",shirt:"hemd"}},carla:{n:"Controlling-Carla",r:r("Controllerin, lebt f\xFCr Kennzahlen","Controller, lives for KPIs"),f:{p:"marie",style:"mdutt",hair:"c-2b2420",eyes:"brille",neck:"perlen",top:"graphit"}},sam:{n:"Startup-Sam",r:r("Gr\xFCnder, drei Start-ups, ein Hoodie","Founder, three start-ups, one hoodie"),f:{p:"max",style:"undercut",hair:"blond",head:"cap",shirt:"hoodie"}},mia:{n:"Marketing-Mia",r:r("Marketing-Managerin","Marketing manager"),f:{p:"marie",style:"mlocken",hair:"c-f08bc4",eyes:"herz",face:"creolen"}},fiona:{n:"Finanz-Fiona",r:r("Investment-Analystin","Investment analyst"),f:{p:"marie",style:"mlang",hair:"c-e2b36a",eyes:"cateye",neck:"kette",top:"kobalt"}},stefan:{n:"Steuer-Stefan",r:r("Steuerberater","Tax advisor"),f:{p:"max",style:"seitenscheitel",hair:"dunkelblond",eyes:"brille",neck:"krawatte-streifen",shirt:"anzug"}},vince:{n:"VWL-Vince",r:r("Volkswirt mit Meinung","Economist with opinions"),f:{p:"max",style:"locken",hair:"braun",head:"muetze",eyes:"klar",shirt:"rolli"}}};var pe='<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="13" y="4" width="32" height="11" rx="5.5" fill="#ff5d7a"/><rect x="17" y="7" width="24" height="5" rx="2.5" fill="#fff" opacity=".9"/><rect x="7" y="13" width="44" height="47" rx="10" fill="#fff"/><rect x="11" y="20" width="36" height="21" rx="5" fill="#1d3aa6"/><g class="c2-r"><rect x="14" y="23" width="9" height="15" rx="2.5" fill="#fff"/><rect x="24.5" y="23" width="9" height="15" rx="2.5" fill="#fff"/><rect x="35" y="23" width="9" height="15" rx="2.5" fill="#fff"/><circle cx="18.5" cy="30.5" r="2.6" fill="#ff5d7a"/><path d="M29 27.6l1 2.1 2.3.3-1.7 1.6.4 2.3-2-1.1-2 1.1.4-2.3-1.7-1.6 2.3-.3z" fill="#2f6fe8"/><circle cx="39.5" cy="30.5" r="2.6" fill="#22c55e"/></g><rect x="14" y="46" width="30" height="7" rx="3.5" fill="#dfe8ff"/><g class="c2-lever"><path d="M51 36h5V19" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="56" cy="15" r="5" fill="#ff5d7a"/></g></svg>',V=(a=new Date)=>a.toLocaleDateString("sv-SE"),jt=a=>[...String(a)].reduce((i,s)=>i*31+s.charCodeAt(0)>>>0,7),le=a=>{let i=jt(a)||1;return()=>(i^=i<<13,i>>>=0,i^=i>>>17,i^=i<<5,i>>>=0,i/4294967296)},K=(a,i)=>{try{window.BM&&window.BM.track(a,i)}catch{}},O=()=>matchMedia("(prefers-reduced-motion: reduce)").matches,ee="bm.tdu",C=3,u=3,kt=C*u,Z=a=>Math.floor(Date.parse(a+"T12:00:00Z")/864e5),ce={1:[.06,.3,.46,.18],2:[.03,.18,.5,.29],3:[.02,.1,.46,.42]};function ne(a=V()){let i=Object.keys(Et),s=Z(a),d=i[((s*5+3)%i.length+i.length)%i.length];return Object.assign({id:d,st:[2,3,1,2,3,2,1][(s%7+7)%7]},Et[d])}var qt=a=>t("span",{class:"td-st","aria-label":r(`St\xE4rke ${a} von 3`,`Strength ${a} of 3`)},[1,2,3].map(i=>t("i",{class:i<=a?"on":""}))),Mt=a=>[r("Schlagbar","Beatable"),r("Stark","Strong"),r("Sehr stark","Very strong")][a-1];function ge(a,i){let s=[];for(let d=0;d<C;d++){let c=le(a+":"+i.id+":"+d),h=c(),l=0,n=ce[i.st];for(;l<3&&h>n[l];)h-=n[l],l++;let g=[0,1,2].map(f=>[c(),f]).sort((f,T)=>f[0]-T[0]).slice(0,l).map(f=>f[1]);for(let f=0;f<u;f++)s.push(g.includes(f))}return s}var At="bm.fdtTh",fe=a=>new Set((Y.get(At,[])||[]).filter(i=>i.d<a&&i.d>=V(new Date(Date.now()-21*864e5))).map(i=>i.t)),me=(a,i)=>{try{let s=(Y.get(At,[])||[]).filter(d=>d.d!==a);i.filter(Boolean).forEach(d=>s.push({t:d,d:a})),Y.set(At,s.slice(-80))}catch{}},wt=(a,i,s,d=0)=>{if(!a.length)return null;let c=fe(i),h=a.filter(n=>!c.has(s(n))),l=h.length?h:a;return l[(Z(i)*7+d)%l.length]};function ue(a){for(let s of(Qt().faecher||[]).filter(d=>d.klausur&&d.klausur>=a).sort((d,c)=>d.klausur<c.klausur?-1:1)){let d=Ut(s);if(!d)continue;let c=d.themen.filter(l=>l.t&&d.done.has(l.s)),h=c.length?wt(c,a,l=>l.t):d.heute.find(l=>l.t)||wt(d.themen.filter(l=>l.t),a,l=>l.t);if(h)return{t:h,f:s}}let i=Object.values(Tt()).flatMap(s=>s.themen||[]).filter(s=>s.t);return i.length?{t:wt(i,a,s=>s.t),f:null}:null}var he=async a=>{let i=s=>fetch(`/tutor/data/${s}/${encodeURIComponent(a.t)}.json?v=1`).then(d=>{if(!d.ok)throw 0;return d.json()});try{let s=await(Gt?i("mc-en").catch(()=>i("mc")):i("mc"));return(Array.isArray(s)?s:[]).filter(d=>d&&d[0]&&Array.isArray(d[1])&&d[1].length>=2)}catch{return[]}};async function xe(a){await _t();let i=ue(a);if(!i)return null;let s=Tt(),d=Object.values(s).find(n=>(n.themen||[]).some(g=>g.s===i.t.s)),c=(d&&d.themen||[]).filter(n=>n.t&&n.s!==i.t.s),h=Object.values(s).flatMap(n=>n.themen||[]).filter(n=>n.t&&n.s!==i.t.s),l=[i.t];for(let[n,g]of[[c,3],[c,11],[h,5],[h,17],[h,23]]){let f=wt(n.filter(T=>!l.some(B=>B.s===T.s)),a,T=>T.t,g);if(f&&l.push(f),l.length>=C+1)break}return{w:i,themen:l}}var be=`
.td{position:relative;display:grid;gap:14px;padding:18px;border-radius:24px;background:var(--panel);border:1px solid var(--line);color:var(--ink);box-shadow:0 18px 40px -30px rgba(20,10,60,.55);text-align:left;overflow:hidden;-webkit-user-select:none;user-select:none}
.td-h{display:flex;align-items:center;gap:8px;font:600 11.5px/1 var(--mono,ui-monospace,monospace);letter-spacing:.16em;text-transform:uppercase;color:#5b3fc4;padding-right:44px}
.td-h .ico{width:15px;height:15px}
.td-i{all:unset;text-transform:none;cursor:pointer;display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:var(--panel2,#f1eefb);color:var(--ink2);font:800 11px/1 var(--sans);letter-spacing:0}
.td-sb{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;padding:14px 12px 12px;border-radius:20px;color:#fff;background:radial-gradient(120% 120% at 50% 0%,#8b6cff 0%,#5636d6 48%,#2b1878 100%)}
.td-p{display:grid;justify-items:center;gap:6px;min-width:0}
.td-f{width:78px;aspect-ratio:1}
.td-f.fz-marie{margin-bottom:6px}
.td-p b{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:4px 11px;border-radius:999px;background:rgba(255,255,255,.16);font:800 13px/1.1 var(--sans)}
.td-p.me b{background:#fff;color:#3b22a8}
.td-dots{display:flex;gap:7px}
.td-dots span{display:flex;gap:3px}
.td-dots i{width:9px;height:9px;border-radius:50%;background:rgba(255,255,255,.22)}
.td-dots i.ok{background:#4ade80}.td-dots i.no{background:#f87171}.td-dots i.cur{box-shadow:0 0 0 2px #ffd23f}
.td-mid{display:grid;justify-items:center;gap:6px}
.td-rd{padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.16);font:750 11px/1 var(--sans);letter-spacing:.06em;text-transform:uppercase;white-space:nowrap}
.td-sc{font:900 38px/1 var(--sans);letter-spacing:-.04em;font-variant-numeric:tabular-nums;display:flex;gap:6px;align-items:center}
.td-sc i{font-style:normal;opacity:.55;font-size:.6em}
.td-st{display:inline-flex;gap:3px}
.td-st i{width:13px;height:13px;background:rgba(255,255,255,.3);-webkit-mask:var(--star) center/contain no-repeat;mask:var(--star) center/contain no-repeat}
.td-st i.on{background:#ffd23f}
.td{--star:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z'/%3E%3C/svg%3E")}
.td-b{display:grid;gap:12px}
.td-in{display:grid;gap:10px;justify-items:start}
.td-in h3{margin:0;font:850 clamp(21px,3vw,26px)/1.15 var(--sans);letter-spacing:-.02em;text-wrap:balance}
.td-in h3 em{font-style:normal;color:#5b3fc4}
.td-in p{margin:0;color:var(--ink2);line-height:1.5;font-size:14.5px}
.td-meta{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.td-chip{display:inline-flex;align-items:center;gap:6px;padding:6px 11px;border-radius:999px;background:var(--panel2,#f4f2fa);border:1px solid var(--line);font:700 12.5px/1.2 var(--sans);color:var(--ink2)}
.td-chip.str{background:#2b1878;border-color:#2b1878;color:#fff}
.td-prize{display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;padding:10px 14px;border-radius:16px;background:linear-gradient(110deg,#fff7db,#ffe9b0);border:1px solid #f5d27a;color:#5a3300;font:700 13.5px/1.35 var(--sans)}
.td-prize svg{width:40px;height:40px;flex:none}
.td-go{display:inline-flex;align-items:center;justify-content:center;gap:10px;height:54px;padding:0 26px;border:0;border-radius:999px;cursor:pointer;color:#2b1a00;background:linear-gradient(110deg,#f7c948,#f59e0b);font:850 17px/1 var(--sans);box-shadow:0 16px 28px -14px rgba(245,158,11,.9),inset 0 -3px 0 rgba(0,0,0,.1);transition:transform .15s,filter .15s;text-decoration:none}
.td-go:hover{transform:translateY(-2px);filter:brightness(1.04)}
.td-go .ico{width:18px;height:18px}
.td-go.purple{color:#fff;background:linear-gradient(110deg,#8b6cff,#5b3fc4);box-shadow:0 16px 28px -14px rgba(91,63,196,.85),inset 0 -3px 0 rgba(0,0,0,.12)}
.td-lk{display:inline-flex;align-items:center;gap:6px;color:#5b3fc4;font:750 14px/1.2 var(--sans);text-decoration:none}
.td-lk:hover{text-decoration:underline}.td-lk .ico{width:15px;height:15px}
.td-qh{display:flex;align-items:center;justify-content:space-between;gap:10px;font:750 12.5px/1.2 var(--sans);color:var(--mute)}
.td-q{margin:0;padding:16px 18px;border-radius:18px;background:linear-gradient(160deg,#f6f3ff,#ece6ff);color:#1d1442;font:750 17.5px/1.4 var(--sans)}
.td-time{position:relative;height:8px;border-radius:999px;background:var(--panel2,#eeeaf8);overflow:hidden}
.td-time b{position:absolute;inset:0;transform-origin:left;background:linear-gradient(90deg,#8b6cff,#5b3fc4);border-radius:inherit}
.td-time.hot b{background:linear-gradient(90deg,#fb923c,#dc2626)}
.td-time.aus{opacity:.35}
.td-o{display:grid;gap:9px}
.td-ob{position:relative;display:grid;grid-template-columns:auto 1fr;align-items:center;gap:12px;min-height:52px;padding:10px 14px;border:1.5px solid var(--line);border-radius:16px;background:var(--panel);color:var(--ink);font:650 15px/1.35 var(--sans);text-align:left;cursor:pointer;transition:border-color .15s,background .15s,transform .15s}
.td-ob:hover:not(:disabled){border-color:#8b6cff;transform:translateY(-1px)}
.td-ob .k{display:grid;place-items:center;width:30px;height:30px;border-radius:10px;background:var(--panel2,#f1eefb);font:800 13px/1 var(--sans);color:#5b3fc4}
.td-ob.ok{border-color:#22c55e;background:#effdf4}.td-ob.ok .k{background:#22c55e;color:#fff}
.td-ob.no{border-color:#ef4444;background:#fef2f2}.td-ob.no .k{background:#ef4444;color:#fff}
.td-ob:disabled{cursor:default}
.td-ob.dim{opacity:.55}
.td-ob.has-badge{padding-right:96px}
.td-bd{position:absolute;top:50%;display:grid;place-items:center;width:38px;height:38px;margin-top:-19px;border-radius:50%;background:#fff;border:2px solid #8b6cff;box-shadow:0 6px 14px -8px rgba(40,20,120,.6);animation:tdpop .35s cubic-bezier(.16,1,.3,1) both}
.td-bd.me{right:10px;border-color:#5b3fc4}.td-bd.op{right:10px;border-color:#f59e0b}
.td-bd > div{width:34px;height:34px}
@keyframes tdpop{from{transform:scale(.3);opacity:0}}
.td-fb{display:grid;gap:10px}
.td-vd{display:flex;flex-wrap:wrap;gap:8px}
.td-vd span{display:inline-flex;align-items:center;gap:6px;padding:6px 11px;border-radius:999px;font:750 13px/1.2 var(--sans)}
.td-vd .ok{background:#dcfce7;color:#15803d}.td-vd .no{background:#fee2e2;color:#b91c1c}
.td-why{font-size:14px;color:var(--ink2);line-height:1.5}
.td-why summary{cursor:pointer;font-weight:750;color:#5b3fc4}
.td-why p{margin:6px 0 0}
.td-rb{display:grid;justify-items:center;gap:10px;padding:16px;border-radius:18px;background:var(--panel2,#f6f4fd);text-align:center}
.td-rb small{font:700 12px/1 var(--sans);letter-spacing:.1em;text-transform:uppercase;color:var(--mute)}
.td-rb b{font:900 28px/1 var(--sans);letter-spacing:-.03em}
.td-end{display:grid;justify-items:center;gap:12px;text-align:center;padding:6px 0 4px}
.td-end h3{margin:0;font:900 clamp(28px,4.5vw,36px)/1.05 var(--sans);letter-spacing:-.03em}
.td-end.win h3{color:#16a34a}.td-end.lost h3{color:#dc2626}
.td-end p{margin:0;max-width:44ch;color:var(--ink2);line-height:1.5}
.td-ee{padding:6px 14px;border-radius:999px;background:var(--panel2,#f4f2fa);font:800 12.5px/1 var(--sans);letter-spacing:.06em;text-transform:uppercase;color:var(--mute)}
.td-end.win .td-ee{background:#dcfce7;color:#15803d}.td-end.lost .td-ee{background:#fee2e2;color:#b91c1c}
.td-ers{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;width:100%}
.td-er{position:relative;overflow:hidden;display:grid;gap:4px;justify-items:start;padding:12px 14px;border-radius:18px;color:#fff;text-align:left;background:linear-gradient(150deg,var(--c),var(--c2));animation:tdrk .5s cubic-bezier(.16,1,.3,1) calc(var(--i) * 110ms + 200ms) both}
.td-er small{font:750 11px/1 var(--sans);letter-spacing:.12em;text-transform:uppercase;opacity:.8}
.td-ert{font:700 13px/1.25 var(--sans);opacity:.95;display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}
.td-er b{font:900 30px/1 var(--sans);letter-spacing:-.03em}
.td-erd{display:grid;gap:4px}.td-erd span{display:flex;gap:4px}.td-erd i{width:10px;height:10px;border-radius:50%;background:rgba(255,255,255,.35)}.td-erd i.ok{background:#4ade80}.td-erd i.no{background:#fca5a5}
.td-er em{font-style:normal;font:800 11.5px/1 var(--sans);padding:4px 8px;border-radius:999px;background:rgba(0,0,0,.22)}
.td-er.du em{background:#ffd23f;color:#3b1600}
.td-es{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;width:100%}
.td-es > div{display:grid;gap:4px;justify-items:center;padding:12px 8px;border-radius:16px;background:var(--panel2,#f6f4fd);border:1px solid var(--line)}
.td-es b{font:900 22px/1 var(--sans);letter-spacing:-.02em;color:var(--ink)}
.td-es b.st i{background:#d6d0ea}.td-es b.st i.on{background:#f59e0b}
.td-es b.st .td-st i{width:15px;height:15px}
.td-es small{font:650 12px/1.2 var(--sans);color:var(--mute)}
.td-fb > .td-go{margin-left:auto}
@media (max-width:900px){.td-ers{grid-template-columns:1fr}.td-er{grid-template-columns:auto 1fr auto;align-items:center;gap:8px}.td-er .td-erd,.td-er em{display:none}.td-es{grid-template-columns:repeat(2,1fr)}}
.td-btns{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;width:100%}
.td-btns .td-go{flex:1 1 260px;max-width:340px;white-space:nowrap}
.td-end > .td-ers,.td-end > .td-es{justify-self:stretch}
.td-go.ghost{color:#4c2fc4;background:var(--panel);border:2px solid #c4b5fd;box-shadow:none}
.td-go.ghost:hover{background:#f5f3ff}
:root[data-theme="dark"] .td-go.ghost{color:#c4b5fd;border-color:#5b3fc4}
.td-lnks{display:flex;flex-wrap:wrap;justify-content:center;gap:10px 20px}
.td-warn{display:grid;justify-items:center;gap:10px;padding:8px 4px;text-align:center}
.td-warn .wi{display:grid;place-items:center;width:58px;height:58px;border-radius:18px;color:#fff;background:linear-gradient(135deg,#fb923c,#dc2626)}
.td-warn .wi .ico{width:28px;height:28px}
.td-warn small{font:800 12px/1 var(--sans);letter-spacing:.12em;text-transform:uppercase;color:#dc2626}
.td-warn h3{margin:0;font:850 22px/1.2 var(--sans)}
.td-warn p{margin:0;max-width:44ch;color:var(--ink2);line-height:1.5}
.td-burst{position:absolute;left:50%;top:30%;pointer-events:none}
.td-burst i{position:absolute;width:8px;height:12px;border-radius:2px;background:hsl(calc(var(--h)*60 + 40),90%,60%);animation:tdb 1.2s cubic-bezier(.16,1,.3,1) forwards;transform:translate(0,0)}
@keyframes tdb{to{transform:translate(var(--x),var(--y)) rotate(var(--r));opacity:0}}
:root[data-theme="dark"] .td-q{background:linear-gradient(160deg,#241c45,#1a1433);color:#f2eeff}
:root[data-theme="dark"] .td-ob.ok{background:#0f2a1a}:root[data-theme="dark"] .td-ob.no{background:#2a1212}
:root[data-theme="dark"] .td-prize{background:linear-gradient(110deg,#3a2c08,#4a3409);border-color:#7a5a14;color:#ffe7a8}
:root[data-theme="dark"] .td-bd{background:#1b1a22}
.h5-mod.td-mod{width:min(1180px,100%);height:min(820px,calc(100dvh - 32px));max-height:none;overflow:hidden;border-radius:30px;background:var(--panel)}
.h5-mod.td-mod > .fdt-slot{height:100%}
.td-stt{display:none}
.td-main{position:relative;display:flex;flex-direction:column;gap:12px;min-width:0;min-height:0}
.td-fb{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;position:relative}
.td-vd .rd{background:#ede9fe;color:#4c2fc4}
.td-why{position:relative}
.td-why summary{display:inline-flex;align-items:center;gap:4px;padding:6px 12px;border-radius:999px;background:var(--panel2,#f4f2fa);font:750 13px/1.2 var(--sans);list-style:none}
.td-why summary::-webkit-details-marker{display:none}
.td-why[open] p{position:absolute;left:0;bottom:calc(100% + 8px);z-index:6;width:min(520px,80vw);margin:0;padding:14px 16px;border-radius:16px;background:var(--panel);border:1px solid var(--line);box-shadow:0 20px 40px -20px rgba(20,10,60,.5);font-size:14.5px;line-height:1.5;color:var(--ink)}
.td-mod .td{height:100%;box-sizing:border-box;border:0;border-radius:0;padding:0;gap:0;box-shadow:none;grid-template-columns:minmax(300px,.38fr) 1fr;grid-template-rows:1fr;display:grid}
.td-mod .td-sb{border-radius:0;grid-template-columns:1fr;grid-template-rows:auto 1fr auto 1fr;align-content:stretch;align-items:center;justify-items:center;padding:26px 20px;gap:8px}
.td-mod .td-stt{display:flex;align-items:center;gap:8px;align-self:start;font:700 12px/1 var(--mono,ui-monospace,monospace);letter-spacing:.18em;text-transform:uppercase;color:rgba(255,255,255,.85)}
.td-mod .td-stt .ico{width:16px;height:16px}
.td-mod .td-p{gap:8px}
.td-mod .td-f,.td-mod .td.gross .td-f{width:clamp(110px,15vh,160px)}
.td-mod .td-p b{font-size:15px;padding:6px 14px}
.td-mod .td-dots i{width:11px;height:11px}
.td-mod .td-mid{gap:10px}
.td-mod .td-sc{font-size:clamp(48px,8vh,72px);text-shadow:0 8px 24px rgba(0,0,0,.25)}
.td-mod .td-rd{font-size:12.5px;padding:6px 12px}
.td-mod .td.gross .td-sc{display:none}
.td-mod .td-vs{width:64px;height:64px;font-size:22px}
.td-mod .td-main{padding:22px 30px 24px;gap:14px;overflow:hidden}
.td-mod .td-h{padding-right:44px;min-height:34px}
.td-mod .td-h .td-hl{display:none}
.td-mod .td-main > .td-b{flex:1;min-height:0;display:flex;flex-direction:column;gap:14px;overflow:auto}
.td-mod .td-main > .td-b > .td-b{flex:1;display:flex;flex-direction:column;gap:14px;min-height:0}
.td-mod .td-qh{font-size:14px}
.td-mod .td-q{font-size:clamp(19px,2.8vh,25px);line-height:1.35;padding:22px 26px;border-radius:22px;letter-spacing:-.01em}
.td-mod .td-time{height:10px}
.td-mod .td-o{gap:12px}
.td-mod .td-ob{min-height:clamp(56px,8vh,70px);font-size:clamp(15.5px,2.1vh,18px);padding:10px 18px;border-radius:18px;border-width:2px}
.td-mod .td-ob .k{width:38px;height:38px;border-radius:12px;font-size:15px}
.td-mod .td-bd{width:46px;height:46px;margin-top:-23px}.td-mod .td-bd > div{width:42px;height:42px}
.td-mod .td-bd.op.two{right:62px!important}
.td-mod .td-ob.has-badge{padding-right:116px}
.td-mod .td-fb{margin-top:auto}
.td-mod .td-fb .td-go{height:56px;padding:0 30px;font-size:17px}
.td-mod .td-in{gap:14px;align-content:center;flex:1}
.td-mod .td-in h3{font-size:clamp(26px,3.8vh,36px)}
.td-mod .td-in p{font-size:16px}
.td-mod .td-bub{justify-self:start;font-size:16px;padding:14px 18px;border-radius:18px}
.td-mod .td-bub::before{display:none}
.td-mod .td-rk{padding:16px 18px 18px;min-height:96px}
.td-mod .td-rk b{font-size:38px}
.td-mod .td-rk span{font-size:14.5px}
.td-mod .td-end{flex:1;align-content:center;gap:14px}
.td-mod .td-end h3{font-size:clamp(34px,6vh,54px)}
.td-mod .td-end p{font-size:17px}
.td-mod .td-end .td-go{width:min(420px,100%)}
.td-mod .td-warn{flex:1;align-content:center}
.td-mod .td-spl{left:30px;right:30px;top:76px;bottom:24px;min-height:0}
.td-mod .td-spl b{font-size:clamp(34px,6vh,52px)}
@media (max-width:900px){
  .h5-bg:has(.td-mod){padding:0}
  .h5-mod.td-mod{width:100%;height:100dvh;border-radius:0}
  .td-mod .td{grid-template-columns:1fr;grid-template-rows:auto 1fr}
  .td-mod .td-sb{grid-template-columns:1fr auto 1fr;grid-template-rows:auto;padding:14px 12px 12px;gap:6px}
  .td-mod .td-stt{display:none}
  .td-mod .td-f,.td-mod .td.gross .td-f{width:74px}
  .td-mod .td-sc{font-size:38px}
  .td-mod .td-vs{width:46px;height:46px;font-size:17px}
  .td-mod .td-p b{font-size:13px;padding:4px 10px;max-width:120px}
  .td-mod .td-dots i{width:7px;height:7px}
  .td-mod .td-main{padding:12px 14px 14px;gap:10px}
  .td-mod .td-q{font-size:17px;padding:14px 16px}
  .td-mod .td-ob{min-height:52px;font-size:15px;padding:8px 12px}
  .td-mod .td-ob .k{width:32px;height:32px}
  .td-mod .td-fb .td-go{width:100%;height:52px}
  .td-mod .td-spl{left:14px;right:14px;top:60px;bottom:14px}
  .td-mod .td-in h3{font-size:24px}
  .td-mod .td-rds{grid-template-columns:1fr}
  .td-mod .td-rk{min-height:0;grid-template-columns:auto auto 1fr;align-items:center;gap:10px;padding:10px 14px}
  .td-mod .td-rk b{font-size:24px}
  .td-mod .td-bub{border-radius:16px}.td-mod .td-bub::before{display:none}
}
.td-h .td-ton{margin-left:auto}
.td-ton{all:unset;cursor:pointer;display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:var(--panel2,#f1eefb);color:#5b3fc4}
.td-ton svg{width:18px;height:18px}
.h5-mod .td-h{padding-right:44px}
.td-sb{position:relative;overflow:hidden;isolation:isolate}
.td-sb::before{content:"";position:absolute;inset:-40%;z-index:-1;background:conic-gradient(from 0deg,transparent 0 20%,rgba(255,255,255,.12) 25%,transparent 30% 70%,rgba(255,255,255,.1) 75%,transparent 80%);animation:tdrot 14s linear infinite}
@keyframes tdrot{to{transform:rotate(360deg)}}
.td.gross .td-sb{padding:22px 12px 16px}
.td.gross .td-f{width:122px}
.td-f{transition:width .45s cubic-bezier(.16,1,.3,1)}
.td-vs{position:relative;display:grid;place-items:center;width:46px;height:46px;border-radius:50%;background:linear-gradient(160deg,#ffe066,#ff9a1f);color:#3b1600;font:900 17px/1 var(--sans);border:3px solid #fff}
.td-vs::after{content:"";position:absolute;inset:-14px;z-index:-1;border-radius:50%;background:radial-gradient(closest-side,rgba(255,214,90,.55),rgba(255,214,90,0));animation:tdglow 2s ease-in-out infinite}
@keyframes tdglow{0%,100%{opacity:.35;transform:scale(.85)}50%{opacity:1;transform:scale(1.1)}}
.td-blitz{position:absolute;top:50%;width:34px;height:4px;margin-top:-2px;border-radius:4px;background:linear-gradient(90deg,transparent,#ffe066);opacity:0;transform:scaleX(.18);will-change:transform,opacity}
.td-blitz.l{right:100%;transform-origin:right}.td-blitz.r{left:100%;transform-origin:left;background:linear-gradient(270deg,transparent,#ffe066)}
.td.gross .td-blitz{animation:tdblitz 2s ease-in-out infinite}
@keyframes tdblitz{0%,60%,100%{opacity:0;transform:scaleX(.18)}70%{opacity:1;transform:scaleX(1)}85%{opacity:.4}}
.td:not(.gross) .td-vs{display:none}
.td.gross .td-sc{display:none}
.td-sc span{display:inline-block}
.td-sc span.bump{animation:tdbump .5s cubic-bezier(.3,1.6,.5,1)}
@keyframes tdbump{40%{transform:scale(1.45);color:#ffe066}}
.td-bub{position:relative;justify-self:end;max-width:min(420px,92%);margin-top:-2px;padding:11px 15px;border-radius:16px 4px 16px 16px;background:#fff;border:2px solid #1a181c;color:#1a181c;font:650 14.5px/1.4 var(--sans);box-shadow:0 10px 22px -16px rgba(20,10,60,.6);min-height:20px}
.td-bub::before{content:"";position:absolute;right:28px;top:-10px;width:16px;height:16px;background:#fff;border-left:2px solid #1a181c;border-top:2px solid #1a181c;transform:rotate(45deg)}
.td-bub b{margin-right:6px;color:#5b3fc4;font-weight:850}
.td-in{justify-items:stretch}
.td-in h3{margin-top:4px}
.td-rds{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.td-rk{position:relative;overflow:hidden;display:grid;gap:2px;padding:12px 14px 14px;border-radius:18px;color:#fff;background:linear-gradient(150deg,var(--c),var(--c2));box-shadow:0 12px 22px -16px var(--c2);animation:tdrk .5s cubic-bezier(.16,1,.3,1) calc(var(--i) * 90ms + 150ms) both}
.td-rk::after{content:"";position:absolute;right:-22px;bottom:-30px;width:80px;height:80px;border-radius:50%;background:rgba(255,255,255,.12)}
.td-rk small{font:750 11px/1 var(--sans);letter-spacing:.12em;text-transform:uppercase;opacity:.8}
.td-rk b{font:900 30px/1 var(--sans)}
.td-rk span{font:700 13px/1.3 var(--sans)}
@keyframes tdrk{from{opacity:0;transform:translateY(14px) scale(.96)}}
.td-prize{display:flex;align-items:center;gap:14px}
.td-prize > span:last-child{display:grid;gap:2px}
.td-prize b{font:850 15px/1.25 var(--sans)}
.td-prize small{font:600 12.5px/1.35 var(--sans);opacity:.85}
.td-reel{display:flex;gap:4px;padding:5px;border-radius:12px;background:#1d3aa6;flex:none}
.td-reel i{display:grid;place-items:center;width:40px;height:40px;border-radius:8px;background:#fff;overflow:hidden}
.td-reel img{width:32px;height:32px;object-fit:contain}
.td-reel.roll img{animation:tdroll .4s ease-in-out}
.td-reel.roll i:nth-child(2) img{animation-delay:.06s}.td-reel.roll i:nth-child(3) img{animation-delay:.12s}
@keyframes tdroll{0%{transform:none}45%{transform:translateY(-130%);opacity:.2}55%{transform:translateY(130%);opacity:.2}100%{transform:none}}
.td-go.gross{width:100%;height:60px;font-size:18px;position:relative;overflow:hidden}
.td-go.gross::after{content:"";position:absolute;top:0;bottom:0;width:30%;left:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent);transform:translate3d(-140%,0,0) skewX(-20deg);will-change:transform;pointer-events:none;animation:tdshine 2.6s ease-in-out infinite}
@keyframes tdshine{0%,55%{transform:translate3d(-140%,0,0) skewX(-20deg)}100%{transform:translate3d(440%,0,0) skewX(-20deg)}}
.td.splash .td-b{opacity:0}
.td-spl{position:absolute;left:18px;right:18px;bottom:18px;top:auto;min-height:190px;display:grid;place-content:center;justify-items:center;gap:6px;border-radius:22px;color:#fff;background:linear-gradient(140deg,var(--c),var(--c2));box-shadow:0 20px 40px -24px var(--c2);animation:tdspl .5s cubic-bezier(.16,1,.3,1) both;z-index:5;text-align:center}
.td-spl small{font:800 12px/1 var(--sans);letter-spacing:.18em;text-transform:uppercase;opacity:.85}
.td-spl b{font:900 clamp(26px,5vw,36px)/1.1 var(--sans);letter-spacing:-.03em;padding:0 12px;animation:tdsplb .6s cubic-bezier(.3,1.5,.5,1) .1s both}
.td-spl span{padding:5px 12px;border-radius:999px;background:rgba(0,0,0,.2);font:800 14px/1 var(--sans)}
.td-spl.aus{animation:tdsplo .3s ease-in forwards}
@keyframes tdspl{from{opacity:0;transform:scale(.85) rotate(-2deg)}}
@keyframes tdsplb{from{opacity:0;transform:translateY(16px) scale(.8)}}
@keyframes tdsplo{to{opacity:0;transform:scale(1.06)}}
.td-sek{font-variant-numeric:tabular-nums;font-weight:800}
.td-sek.hot{color:#dc2626;animation:tdpuls .5s ease-in-out infinite alternate}
.td-time.hot{animation:tdpuls .5s ease-in-out infinite alternate}
@keyframes tdpuls{to{transform:scale(1.04)}}
.td-ob{animation:tdob .4s cubic-bezier(.16,1,.3,1) calc(var(--i) * 70ms) both}
@keyframes tdob{from{opacity:0;transform:translateY(10px)}}
.td-ob.no{animation:tdshake .4s}
@keyframes tdshake{20%,60%{transform:translateX(-6px)}40%,80%{transform:translateX(6px)}}
.td-ob.ok{animation:tdokp .45s cubic-bezier(.3,1.6,.5,1)}
@keyframes tdokp{40%{transform:scale(1.03)}}
.td-denkt{display:flex;align-items:center;gap:10px;justify-content:center;font:700 13px/1.2 var(--sans);color:var(--mute);opacity:0;height:0;overflow:hidden;transition:opacity .2s}
.td-denkt.an{opacity:1;height:22px}
.td-denkt span{display:flex;gap:4px}
.td-denkt i{width:7px;height:7px;border-radius:50%;background:#f59e0b;animation:tddot 1s ease-in-out infinite}
.td-denkt i:nth-child(2){animation-delay:.15s}.td-denkt i:nth-child(3){animation-delay:.3s}
@keyframes tddot{50%{transform:translateY(-5px);opacity:.5}}
.td-wn{display:flex;gap:6px}.td-wn i{width:30px;height:8px;border-radius:999px;background:var(--line)}.td-wn i.on{background:#dc2626}
.td-bd.op.two{right:52px!important}
.td.ende.sieg .td-sb{background:radial-gradient(120% 120% at 50% 0%,#4ade80 0%,#16a34a 45%,#0f5a2c 100%)}
.td.ende.nied .td-sb{background:radial-gradient(120% 120% at 50% 0%,#8b6cff 0%,#4c2fc4 48%,#1f1255 100%)}
.td-end h3{animation:tdsplb .6s cubic-bezier(.3,1.5,.5,1) both}
/* Karte oben rechts auf Heute */
.tk{position:relative;overflow:hidden;isolation:isolate;display:flex;flex-direction:column;gap:10px;padding:18px;border-radius:var(--h5-r,26px);color:#fff;cursor:pointer;background:radial-gradient(130% 90% at 50% 0%,#8b6cff 0%,#5636d6 45%,#24146a 100%);box-shadow:0 22px 44px -26px rgba(40,20,120,.8);transition:transform .18s;outline:none}
.tk:hover,.tk:focus-visible{transform:translateY(-3px)}
.tk::before{content:"";position:absolute;inset:-40%;z-index:-1;background:conic-gradient(from 0deg,transparent 0 20%,rgba(255,255,255,.1) 25%,transparent 30% 70%,rgba(255,255,255,.08) 75%,transparent 80%);animation:tdrot 16s linear infinite}
.tk::after{content:"";position:absolute;right:-90px;bottom:-110px;width:260px;height:260px;border-radius:50%;z-index:-1;background:radial-gradient(closest-side,rgba(255,214,90,.3),transparent)}
.tk-top{display:flex;align-items:center;justify-content:space-between;gap:8px}
.tk-eye{display:inline-flex;align-items:center;gap:8px;font:700 11.5px/1 var(--mono,ui-monospace,monospace);letter-spacing:.16em;text-transform:uppercase;color:rgba(255,255,255,.9)}
.tk-eye i{position:relative;width:8px;height:8px;border-radius:50%;background:#4ade80}
.tk-eye i::after{content:"";position:absolute;inset:-4px;border-radius:50%;border:2px solid #4ade80;animation:tkpuls 1.8s ease-out infinite}
@keyframes tkpuls{0%{transform:scale(.5);opacity:1}100%{transform:scale(1.7);opacity:0}}
.tk-st{display:inline-flex;padding:5px 8px;border-radius:999px;background:rgba(0,0,0,.22)}
.tk-st span{display:inline-flex;gap:2px}
.tk-st i{width:12px;height:12px;background:rgba(255,255,255,.3);-webkit-mask:var(--star) center/contain no-repeat;mask:var(--star) center/contain no-repeat}
.tk-st i.on{background:#ffd23f}
.tk{--star:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z'/%3E%3C/svg%3E")}
.tk-stage{position:relative;display:grid;place-items:center;margin:-4px 0 -6px}
.tk-f{width:150px}
.tk-bub{position:absolute;left:-4px;top:6px;max-width:58%;padding:7px 10px;border-radius:12px 12px 12px 3px;background:#fff;color:#1a181c;border:2px solid #1a181c;font:700 11.5px/1.3 var(--sans);transform:rotate(-3deg);box-shadow:0 8px 16px -10px rgba(0,0,0,.6);animation:tkbub 4s ease-in-out infinite}
@keyframes tkbub{0%,100%{transform:rotate(-3deg) translateY(0)}50%{transform:rotate(-2deg) translateY(-3px)}}
.tk-n{display:grid;gap:3px;text-align:center}
.tk-n b{font:900 22px/1.1 var(--sans);letter-spacing:-.02em}
.tk-n small{font:600 12.5px/1.3 var(--sans);color:rgba(255,255,255,.82)}
.tk-pz{display:flex;align-items:center;gap:10px;padding:6px 10px 6px 6px;border-radius:14px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.18);font:750 12.5px/1.25 var(--sans)}
.tk-pz svg{width:34px;height:34px;flex:none}
.tk-go{position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;gap:8px;height:48px;border-radius:999px;color:#2b1a00;background:linear-gradient(110deg,#f7c948,#f59e0b);font:850 16px/1 var(--sans);box-shadow:0 14px 24px -14px rgba(245,158,11,.9),inset 0 -3px 0 rgba(0,0,0,.1)}
.tk-go .ico{width:17px;height:17px}
.tk-go::after{content:"";position:absolute;top:0;bottom:0;width:30%;left:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent);transform:translate3d(-140%,0,0) skewX(-20deg);will-change:transform;pointer-events:none;animation:tdshine 3s ease-in-out infinite}
.tk-go.ghost{color:#fff;background:rgba(255,255,255,.14);box-shadow:none;border:1px solid rgba(255,255,255,.3)}
.tk-go.ghost::after{display:none}
@media (max-width:760px){.tk{display:grid;grid-template-columns:110px 1fr;grid-template-areas:"top top" "stage n" "stage pz" "go go";align-items:center;gap:8px 12px;padding:16px}.tk-top{grid-area:top}.tk-stage{grid-area:stage;margin:0}.tk-f{width:110px}.tk-n{grid-area:n;text-align:left}.tk-pz{grid-area:pz}.tk-go{grid-area:go}.tk-bub{display:none}}
@media (max-width:600px){.td.gross .td-f{width:92px}.td-rds{grid-template-columns:1fr;gap:6px}.td-rk{grid-template-columns:auto auto 1fr;align-items:center;gap:10px;padding:10px 14px}.td-rk b{font-size:22px}.td-rk span{font-size:13.5px}.td-bub{font-size:13.5px}.td-reel i{width:34px;height:34px}.td-reel img{width:28px;height:28px}}
@media (prefers-reduced-motion:reduce){.td-sb::before,.tk::before,.tk-go::after,.td-go.gross::after{animation:none}}
@media (max-width:600px){.td{padding:14px;gap:12px}.td-f{width:62px}.td-sc{font-size:30px}.td-q{font-size:16px;padding:14px}.td-ob{font-size:14.5px}.td-go{width:100%}.td-dots{gap:5px}.td-dots i{width:7px;height:7px}}
@media (prefers-reduced-motion:reduce){.td *{animation:none!important;transition:none!important}}
`,te=!1,ae=()=>{if(te)return;te=!0;let a=document.createElement("style");a.textContent=be,document.head.appendChild(a)},ke=(a,i)=>Math.max(15,Math.min(35,Math.round(10+(String(a).length+i.join("").length)/25))),dt=()=>{let a=Y.get(ee,null);return a&&a.d===V()?a:null},ve=()=>{let a=dt();return!!(a&&a.fertig)};function we(){let a=dt();return a?a.fertig?a.erg==="s"?r(`Gewonnen ${a.me} : ${a.op}`,`Won ${a.me} : ${a.op}`):a.erg==="n"?r(`Verloren ${a.me} : ${a.op}`,`Lost ${a.me} : ${a.op}`):r(`Unentschieden ${a.me} : ${a.op}`,`Draw ${a.me} : ${a.op}`):r("L\xE4uft \u2013 weiterspielen","In progress \u2013 continue"):""}function ye(){let a=Y.get("bm.fdtTage",[])||[],i=0,s=new Date;for(a.includes(V(s))||s.setDate(s.getDate()-1);a.includes(V(s));)i++,s.setDate(s.getDate()-1);return i}var vt=["krone2","kopfhoerer2","g-herz","cowboy","g-pilot","zylinder","muetze2","doktorhut2","katze","g-stern","wikinger","partyhut","n-kette","g-ski"].map(a=>"/tutor/img/wd/"+a+".webp?v=1"),G=[["#7c5cf0","#4c2fc4"],["#2f6fd6","#1d4fa8"],["#e8772e","#c2410c"]];function ze(){ae();let a=t("div",{class:"fdt-slot"});return(async()=>{let i=V(),s=ne(i),d=await xe(i);if(!d)return;let c=[];for(let e of d.themen){if(c.length>=C+1)break;let o=await he(e);o.length>=u&&c.push({t:e,fr:o.slice(0,u)})}if(c.length<C)return;let h=c[C]?c[C].fr.map(e=>({t:c[C].t,q:e})):[],l=c.slice(0,C),n=dt()||{d:i,g:s.id,a:[],e:{},w:0},g=()=>{Y.set(ee,n)},f=ge(i,s),T=await Jt(),[{crewFace:B,SPRUCH:I},y]=await Promise.all([import("./c-QCJND3XA.js"),import("./c-NCMRUBR4.js")]),X=e=>{let o=n.e[e];return o!=null&&h[o]?h[o].q:l[Math.floor(e/u)].fr[e%u]},se=(e,o)=>e[1].map((p,b)=>({o:p,k:jt(i+":"+o+":"+p+b)})).sort((p,b)=>p.k-b.k).map(p=>p.o),ie=(e,o)=>{if(f[o])return e[1][0];let p=e[1].slice(1);return p[jt(i+s.id+o)%p.length]},pt=e=>n.a[e]!=null&&n.a[e]===X(e)[1][0],lt=()=>{let e=0,o=0;for(let p=0;p<n.a.length;p++)pt(p)&&e++,f[p]&&o++;return{me:e,op:o}},Rt=t("div",{class:"td-f"}),yt=t("div",{class:"td-f td-cf"}),Ft=t("div",{class:"td-dots"}),Yt=t("div",{class:"td-dots"}),_=t("span",{},"0"),U=t("span",{},"0"),Bt=t("span",{class:"td-rd"}),oe=t("span",{class:"td-vs"},t("i",{class:"td-blitz l"}),"VS",t("i",{class:"td-blitz r"})),Wt=t("div",{class:"td-sb"},t("div",{class:"td-p me"},Rt,t("b",{},r("Du","You")),Ft),t("div",{class:"td-mid"},Bt,t("div",{class:"td-sc"},_,t("i",{},":"),U),oe,qt(s.st)),t("div",{class:"td-p op"},yt,t("b",{},s.n),Yt)),J=Dt(Rt,T,{follow:!0}),Q=B(yt,s.id,{sofort:!0}),tt={me:-1,op:-1},ct=(e=-1)=>{let o=lt();o.me!==tt.me&&(_.textContent=String(o.me),tt.me>=0&&(_.classList.remove("bump"),_.offsetWidth,_.classList.add("bump"))),o.op!==tt.op&&(U.textContent=String(o.op),tt.op>=0&&(U.classList.remove("bump"),U.offsetWidth,U.classList.add("bump"))),tt=o;let p=(v,z)=>v.replaceChildren(...[0,1,2].map(D=>t("span",{},[0,1,2].map(A=>{let R=D*u+A;return t("i",{class:R<n.a.length?z(R)?"ok":"no":R===e?"cur":""})}))));p(Ft,pt),p(Yt,v=>f[v]);let b=Math.min(C,Math.floor((n.fertig?kt-1:e>=0?e:Math.max(0,n.a.length-1))/u)+1);Bt.textContent=n.fertig?r("Endstand","Final"):n.a.length||e>=0?r(`Runde ${b}/${C}`,`Round ${b}/${C}`):r("Heute","Today")},gt=t("div",{class:"td-b"}),zt=y.tonKnopf("td-ton");Wt.prepend(t("div",{class:"td-stt"},t("span",{html:j("trophy")}),r("Tagesduell","Daily duel")));let Pt=t("div",{class:"td-main"},t("div",{class:"td-h"},t("span",{class:"td-hl",html:j("trophy")}),t("span",{class:"td-hl"},r("Tagesduell","Daily duel")),t("button",{class:"td-i",type:"button","aria-label":r("Spielregeln","Rules"),onclick:()=>import("./c-M77MMX4A.js").then(e=>e.openRules())},"i"),zt),gt),q=t("section",{class:"td"},Wt,Pt);["copy","cut","contextmenu"].forEach(e=>q.addEventListener(e,o=>{o.target.closest("details")||o.preventDefault()}));let ft=(e,o="auf")=>{gt.firstChild&&!O()&&e.animate(o==="seite"?[{opacity:0,transform:"translateX(28px)"},{opacity:1,transform:"none"}]:[{opacity:0,transform:"translateY(12px) scale(.98)"},{opacity:1,transform:"none"}],{duration:340,easing:"cubic-bezier(.16,1,.3,1)"}),gt.replaceChildren(e)},Ht=()=>{zt.dataset.laeuft="1",y.start()},It=()=>{zt.dataset.laeuft="",y.stop(),y.setSpannung(!1)},$t=t("span",{class:"td-bd me",title:r("Deine Antwort","Your answer")},t("div")),et=t("span",{class:"td-bd op",title:r(`Antwort von ${s.n}`,`${s.n}\u2019s answer`)},t("div"));Dt($t.firstChild,T,{}),B(et.firstChild,s.id,{klein:!0});function de(){q.classList.add("gross"),ct(),Q.set("smug"),J.set("idle");let e=(I[s.id]||[""])[Z(i)%(I[s.id]||[""]).length],o=t("div",{class:"td-bub"},t("b",{},s.n+":"),t("span",{})),p=t("span",{class:"td-reel","aria-hidden":"true"},...[0,1,2].map($=>t("i",{},t("img",{src:vt[(Z(i)+$*3)%vt.length],alt:"",decoding:"async"})))),b=t("button",{class:"td-go gross",type:"button",onclick:()=>{K("Tagesduell","Start "+s.id),me(i,l.map($=>$.t.t)),g(),q.classList.remove("gross"),Ht(),y.sfx("runde"),Xt()}},r("Duell annehmen","Accept the duel"),t("span",{html:j("right")}));ft(t("div",{class:"td-in"},o,t("h3",{},r("Heute: 3 Runden gegen ","Today: 3 rounds vs "),t("em",{},s.n)),t("p",{},s.r+" \xB7 "+r(`${Mt(s.st)}. Je 3 Klausurfragen mit Zeitlimit \u2013 nach jeder Antwort siehst du, was ${s.n} getippt hat.`,`${Mt(s.st)}. 3 timed exam questions per round \u2013 after each answer you see what ${s.n} picked.`)),t("div",{class:"td-rds"},l.map(($,m)=>t("div",{class:"td-rk",style:{"--c":G[m][0],"--c2":G[m][1],"--i":m}},t("small",{},r("Runde","Round")),t("b",{},String(m+1)),t("span",{},$.t.n)))),t("div",{class:"td-prize"},p,t("span",{},t("b",{},r("Sieg = 1 Dreh am Automaten","Win = 1 spin on the machine")),t("small",{},r("Je mehr du richtig hast, desto seltener das Accessoire.","The more you get right, the rarer the item.")))),b));let v=o.lastChild,z=0,D=()=>{!o.isConnected&&z||(v.textContent="\u201E"+e.slice(0,z)+(z<e.length?"":"\u201C"),z++<e.length&&setTimeout(D,O()?0:28))};setTimeout(D,450);let A=0,R=p.querySelectorAll("img"),M=setInterval(()=>{if(!p.isConnected)return clearInterval(M);document.hidden||(p.classList.remove("roll"),p.offsetWidth,p.classList.add("roll"),setTimeout(()=>{A++,R.forEach(($,m)=>{$.src=vt[(Z(i)+A+m*3)%vt.length]})},200))},1800)}let W=!1,N=0,St=!1,Lt=e=>{W&&(W=!1,clearInterval(N),n.w=(n.w||0)+1,n.pend=1,n.wg=e,g(),K("Tagesduell","Verwarnung "+n.w+" "+e))},Ot=()=>{if(St||!a.isConnected){ut();return}document.visibilityState==="hidden"?Lt("tab"):n.pend&&ht()},Kt=()=>{if(St||!a.isConnected){ut();return}W&&(Lt("fenster"),ht())},mt=e=>{if(!W)return;let o=e.key||"";(o==="PrintScreen"||e.metaKey&&e.shiftKey&&/^[345#$%]$/.test(o))&&(Lt("foto"),ht())},ut=()=>{document.removeEventListener("visibilitychange",Ot),removeEventListener("blur",Kt),removeEventListener("keydown",mt,!0),removeEventListener("keyup",mt,!0)};document.addEventListener("visibilitychange",Ot),addEventListener("blur",Kt),addEventListener("keydown",mt,!0),addEventListener("keyup",mt,!0);function ht(){clearInterval(N),W=!1,y.setSpannung(!1);let e=n.w||0,o=n.a.length;if(e>=3)return n.dq=1,n.pend=0,g(),at();y.sfx("falsch");let p=t("button",{class:"td-go purple",type:"button",onclick:()=>{let v=new Set(Object.values(n.e)),z=h.findIndex((D,A)=>!v.has(A));if(z<0)return n.a.push(null),n.pend=0,n.q0=null,g(),Nt();n.e[o]=z,n.pend=0,n.q0={i:o,t:Date.now()},g(),nt(o)}},r("Ersatzfrage starten","Start replacement question"),t("span",{html:j("right")}));J.set("sad"),Q.set("smug");let b=n.wg==="foto"?r("Du hast w\xE4hrend einer Frage ein Bildschirmfoto versucht.","You tried to take a screenshot during a question."):n.wg==="fenster"?r("Du hast w\xE4hrend einer Frage in ein anderes Fenster geklickt.","You clicked into another window during a question."):r("Du hast BWL Max w\xE4hrend einer Frage verlassen.","You left BWL Max during a question.");ft(t("div",{class:"td-warn",role:"alert"},t("span",{class:"wi",html:j("alert")}),t("small",{},r(`Verwarnung ${e} von 3`,`Warning ${e} of 3`)),t("span",{class:"td-wn"},[1,2,3].map(v=>t("i",{class:v<=e?"on":""}))),t("h3",{},r("M\xF6gliches Schummeln erkannt","Possible cheating detected")),t("p",{},b+" "+r("Die Frage wird ersetzt \u2013 du bekommst eine neue mit voller Zeit. Beim dritten Mal ist das Duell verloren.","It gets replaced \u2013 you get a new one with full time. The third time, you lose the duel.")),p))}function Vt(e,o){let p=l[e].t,b=lt();q.classList.add("splash");let v=t("div",{class:"td-spl",style:{"--c":G[e][0],"--c2":G[e][1]}},t("small",{},r(`Runde ${e+1} von ${C}`,`Round ${e+1} of ${C}`)),t("b",{},p.n),e?t("span",{},`${b.me} : ${b.op}`):t("span",{},r("Los geht\u2019s","Let\u2019s go")));Pt.append(v),y.sfx("runde"),setTimeout(()=>{v.classList.add("aus"),q.classList.remove("splash"),setTimeout(()=>v.remove(),300),o()},O()?300:1250)}function Xt(){if(n.fertig)return at();if(n.pend)return ht();if(n.a.length>=kt)return at();let e=n.a.length;e%u===0&&!n.q0?Vt(e/u,()=>nt(e)):nt(e)}function nt(e){let o=X(e),[p,,b]=o,v=se(o,e),z=o[1][0],D=ke(p,o[1]);n.q0&&n.q0.i===e||(n.q0={i:e,t:Date.now()},g()),Ht(),y.setSpannung(!1),ct(e),J.set("idle"),Q.set("idle");let A=t("b"),R=t("span",{class:"td-sek"},String(D)),M=t("div",{class:"td-time",role:"timer"},A),$=t("div",{class:"td-fb"}),m=t("div",{class:"td-denkt"},t("span",{},t("i"),t("i"),t("i")),r(`${s.n} hat schon getippt \u2026`,`${s.n} has already answered \u2026`)),S=!1,L=v.map((x,k)=>t("button",{class:"td-ob",type:"button","data-v":x,style:{"--i":k},onclick:F=>st(x,F.currentTarget)},t("span",{class:"k"},"ABCD"[k]),t("span",{},x))),P=Math.floor(e/u),rt=n.e[e]!=null&&h[n.e[e]]?h[n.e[e]].t:l[P].t;ft(t("div",{class:"td-b"},t("div",{class:"td-qh"},t("span",{},r(`Frage ${e%u+1}/${u} \xB7 ${rt.n}`,`Question ${e%u+1}/${u} \xB7 ${rt.n}`)+(n.e[e]!=null?r(" \xB7 Ersatzfrage"," \xB7 replacement"):"")),R),t("p",{class:"td-q"},p),M,t("div",{class:"td-o"},L),m,$),e%u?"seite":"auf");function st(x,k){if(S)return;S=!0,W=!1,clearInterval(N),M.classList.add("aus"),y.setSpannung(!1);let F=x===z,it=ie(o,e),Ct=f[e];if(L.forEach(w=>{w.disabled=!0,w.dataset.v===z?w.classList.add("ok"):w===k?w.classList.add("no"):w.dataset.v!==it&&w.classList.add("dim")}),k&&(k.classList.add("has-badge"),k.appendChild($t),$t.classList.remove("flog")),y.sfx(x==null?"zeit":F?"richtig":"falsch"),F&&k&&!O()){let w=k.getBoundingClientRect(),ot=q.getBoundingClientRect(),H=t("div",{class:"td-burst",style:{left:w.left-ot.left+30+"px",top:w.top-ot.top+w.height/2+"px"}});for(let E=0;E<14;E++)H.appendChild(t("i",{style:{"--x":Math.cos(E/14*6.28)*70+"px","--y":Math.sin(E/14*6.28)*50+"px","--r":E*40+"deg","--h":E%6}}));q.appendChild(H),setTimeout(()=>H.remove(),1300)}n.a.push(x??null),n.q0=null,g(),J.pulse(F?"happy":"sad",1400);try{navigator.vibrate&&navigator.vibrate(F?18:[30,40,30])}catch{}m.classList.add("an"),setTimeout(()=>{if(!gt.contains(m))return;m.remove();let w=L.find(E=>E.dataset.v===it);if(w&&(w.classList.add("has-badge"),w.appendChild(et),et.classList.toggle("two",w===k),!O())){let E=yt.getBoundingClientRect(),bt=et.getBoundingClientRect();et.animate([{transform:`translate(${E.left+E.width/2-bt.left-bt.width/2}px,${E.top+E.height/2-bt.top-bt.height/2}px) scale(2.2)`,opacity:.2},{transform:"none",opacity:1}],{duration:520,easing:"cubic-bezier(.2,.8,.2,1.15)"})}y.sfx("gegner"),Q.pulse(Ct?"happy":"sad",1400),ct();let ot=n.a.length%u===0,H=lt();$.replaceChildren(t("div",{class:"td-vd"},t("span",{class:F?"ok":"no"},x==null?r("Du: Zeit um","You: time\u2019s up"):F?r("Du: richtig","You: correct"):r("Du: falsch","You: wrong")),t("span",{class:Ct?"ok":"no"},`${s.n}: `+(Ct?r("richtig","correct"):r("falsch","wrong"))),ot?t("span",{class:"rd"},r(`Runde ${n.a.length/u} vorbei \xB7 `,`Round ${n.a.length/u} done \xB7 `)+(H.me>H.op?r("du f\xFChrst","you lead"):H.me<H.op?r(`${s.n} f\xFChrt`,`${s.n} leads`):r("Gleichstand","tied"))):null,b?t("details",{class:"td-why"},t("summary",{},r("Warum?","Why?")),t("p",{},b)):null),t("button",{class:"td-go purple",type:"button",onclick:Nt},n.a.length>=kt?r("Zum Ergebnis","See result"):ot?r(`Runde ${n.a.length/u+1} starten`,`Start round ${n.a.length/u+1}`):r("N\xE4chste Frage","Next question"),t("span",{html:j("right")}))),$.animate([{opacity:0,transform:"translateY(8px)"},{opacity:1,transform:"none"}],{duration:280,easing:"ease-out"})},O()?0:650)}let xt=()=>{if(!a.isConnected){clearInterval(N),It(),ut();return}let x=Math.max(0,D-(Date.now()-n.q0.t)/1e3);A.style.transform=`scaleX(${x/D})`,R.textContent=String(Math.ceil(x))+" s";let k=x<=5;M.classList.contains("hot")!==k&&(M.classList.toggle("hot",k),R.classList.toggle("hot",k),y.setSpannung(k)),x<=0&&st(null,null)};W=!0,xt(),S||(N=setInterval(xt,100))}function Nt(){if(n.a.length>=kt)return at();let e=n.a.length;e%u===0?Vt(e/u,()=>nt(e)):nt(e)}function at(){St=!0,W=!1,clearInterval(N),ut(),It();let e=lt(),o=e.op,p=n.dq?"n":e.me>e.op?"s":e.me<e.op?"n":"u",b=!n.fertig;if(n.fertig=1,n.me=e.me,n.op=o,n.erg=p,g(),q.classList.remove("gross"),q.classList.add("ende",p==="s"?"sieg":p==="n"?"nied":"unent"),ct(),J.set(p==="s"?"happy":p==="n"?"sad":"smug"),Q.set(p==="s"?"sad":p==="n"?"happy":"smug"),b){y.sfx(p==="s"?"sieg":"niederlage");let m=Y.get("bm.fdtTage",[])||[];m.includes(i)||(m.push(i),Y.set("bm.fdtTage",m.slice(-60))),Zt("frage",1),K("Tagesduell",p+" "+e.me+":"+o+" "+s.id),p==="s"&&Y.set("bm.tduSiege",(Y.get("bm.tduSiege",0)||0)+1)}dispatchEvent(new Event("bm:tdu"));let v=l.map((m,S)=>{let L=0,P=0,rt=[],st=[];for(let x=0;x<u;x++){let k=S*u+x;if(k>=n.a.length)continue;let F=pt(k),it=f[k];L+=F,P+=it,rt.push(F),st.push(it)}let xt=L>P?r("Runde an dich","Your round"):L<P?r(`Runde an ${s.n}`,`${s.n}\u2019s round`):r("Unentschieden","Tied");return t("div",{class:"td-er"+(L>P?" du":L<P?" er":""),style:{"--c":G[S][0],"--c2":G[S][1],"--i":S}},t("small",{},r(`Runde ${S+1}`,`Round ${S+1}`)),t("span",{class:"td-ert"},(n.e&&Object.keys(n.e).length,m.t.n)),t("b",{},`${L} : ${P}`),t("span",{class:"td-erd"},t("span",{},rt.map(x=>t("i",{class:x?"ok":"no"}))),t("span",{},st.map(x=>t("i",{class:x?"ok":"no"})))),t("em",{},xt))}),z=0,D=0;for(let m=0;m<n.a.length;m++)pt(m)?(D++,z=Math.max(z,D)):D=0;let A=Math.round(100*e.me/Math.max(1,n.a.length)),R=t("div",{class:"td-es"},t("div",{},t("b",{},A+" %"),t("small",{},r("Trefferquote","Hit rate"))),t("div",{},t("b",{},String(z)),t("small",{},r("beste Serie","best streak"))),t("div",{},t("b",{},String(ye())),t("small",{},r("Tage in Folge","day streak"))),t("div",{},t("b",{class:"st"},qt(s.st)),t("small",{},Mt(s.st)))),M=t("div",{class:"td-end "+(p==="s"?"win":p==="n"?"lost":"")},t("span",{class:"td-ee"},r(`Endstand ${e.me} : ${o} gegen ${s.n}`,`Final ${e.me} : ${o} vs ${s.n}`)),t("h3",{},n.dq?r("Disqualifiziert","Disqualified"):p==="s"?r("Gewonnen!","You won!"):p==="n"?r("Verloren","Lost"):r("Unentschieden","Draw")),t("p",{},n.dq?r("Du hast dreimal w\xE4hrend einer Frage geschummelt. Morgen wartet ein neuer Herausforderer.","You cheated three times during a question. A new challenger is waiting tomorrow."):p==="s"?r(`Du hast ${s.n} geschlagen. Dein Preis: ein Dreh am Automaten.`,`You beat ${s.n}. Your prize: a spin on the machine.`):p==="n"?r(`${s.n} war heute st\xE4rker. Morgen wartet ein neuer Herausforderer \u2013 und eine neue Chance auf den Automaten.`,`${s.n} was stronger today. A new challenger is waiting tomorrow \u2013 and a new chance to spin.`):r(`${e.me} : ${o}. Knapp \u2013 f\xFCr den Automaten brauchst du einen Sieg. Morgen nochmal.`,`${e.me} : ${o}. Close \u2013 you need a win to spin. Try again tomorrow.`)));M.append(t("div",{class:"td-ers"},v),R),p==="s"&&import("./c-M77MMX4A.js").then(m=>{if(m.earnLos(e.me>=9?5:e.me>=7?4:e.me>=5?3:2,"tag"),M.insertBefore(m.losCount()?t("button",{class:"td-go gross",type:"button",onclick:()=>{document.querySelector(".h5-bg")?.click(),m.openAutomat()}},t("span",{html:j("spark")}),r("Am Automaten drehen","Spin the machine")):t("p",{},r("Deinen Dreh von heute hast du schon genutzt.","You\u2019ve already used today\u2019s spin.")),M.querySelector(".td-btns")),b&&!O()){let S=t("div",{class:"td-burst",style:{left:"50%",top:"22%"}});for(let L=0;L<34;L++)S.appendChild(t("i",{style:{"--x":(Math.random()*2-1)*260+"px","--y":-(Math.random()*180+30)+"px","--r":Math.random()*540+"deg","--h":L%6}}));q.appendChild(S),setTimeout(()=>S.remove(),1700)}}).catch(()=>{});let $=()=>document.querySelector(".h5-bg")?.click();M.append(t("div",{class:"td-btns"},t("a",{class:"td-go purple",href:"#/app/duell",onclick:()=>{K("Tagesduell","Ende: Kommilitonen"),$()}},t("span",{html:j("people")}),r("Kommilitonen herausfordern","Challenge classmates")),t("a",{class:"td-go ghost",href:"#/app/tutor",onclick:()=>{K("Tagesduell","Ende: Heute"),$()}},t("span",{html:j("home")}),r("Zur\xFCck zu \u201EHeute\u201C","Back to \u201CToday\u201D")))),ft(M)}a.replaceChildren(q),n.fertig?at():n.a.length||n.pend||n.q0?Xt():de()})(),a}function je(){ae();let a=ne(),i=t("div",{class:"tk-f"}),s=t("div",{class:"tk",role:"button",tabindex:"0","aria-label":r(`Tagesduell gegen ${a.n}`,`Daily duel vs ${a.n}`)}),d=null,c=null,h=()=>{let g=we(),f=ve(),T=dt(),B=d?d.losCount():0,I=T&&T.erg==="s",y=T&&T.erg==="n",X=window.__crewSpruch&&window.__crewSpruch[a.id]||[];s.classList.toggle("done",f),s.replaceChildren(t("div",{class:"tk-top"},t("span",{class:"tk-eye"},t("i"),r("Tagesduell","Daily duel")),t("span",{class:"tk-st"},qt(a.st))),t("div",{class:"tk-stage"},i,X.length&&!f?t("span",{class:"tk-bub"},"\u201E"+X[Z(V())%X.length]+"\u201C"):null),t("div",{class:"tk-n"},t("b",{},a.n),t("small",{},f?g:a.r)),t("div",{class:"tk-pz",html:pe+`<span>${f?I?B?r("Dein Dreh wartet!","Your spin is ready!"):r("Gewonnen \u2013 Dreh genutzt","Won \u2013 spin used"):r("Morgen neuer Herausforderer","New challenger tomorrow"):r("Sieg = 1 Dreh am Automaten","Win = 1 spin")}</span>`}),t("span",{class:"tk-go"+(f&&!(I&&B)?" ghost":"")},f?I&&B?r("Am Automaten drehen","Spin the machine"):r("Ergebnis ansehen","View result"):g?r("Weiterspielen","Continue"):r("Duell annehmen","Accept"),t("span",{html:j("right")}))),c&&c.set(f?y?"happy":I?"sad":"smug":"smug")},l=()=>{let g=dt();if(g&&g.fertig&&g.erg==="s"&&d&&d.losCount())return d.openAutomat();K("Heute","Tagesduell-Karte"),re()};s.addEventListener("click",l),s.addEventListener("keydown",g=>{(g.key==="Enter"||g.key===" ")&&(g.preventDefault(),l())}),import("./c-QCJND3XA.js").then(g=>{window.__crewSpruch=g.SPRUCH,c=g.crewFace(i,a.id,{hoverEl:s}),h()}).catch(()=>{}),import("./c-M77MMX4A.js").then(g=>{d=g,h()}).catch(()=>{});let n=()=>{s.isConnected?h():(removeEventListener("bm:tdu",n),removeEventListener("bm:los",n))};return addEventListener("bm:tdu",n),addEventListener("bm:los",n),h(),s}function re(){let a=()=>{d.classList.remove("on"),setTimeout(()=>d.remove(),250),removeEventListener("keydown",i),import("./c-NCMRUBR4.js").then(c=>c.stop()).catch(()=>{})},i=c=>{c.key==="Escape"&&a()},s=t("div",{class:"h5-mod hs td-mod",role:"dialog","aria-modal":"true","aria-label":r("Tagesduell","Daily duel")},t("button",{class:"h5-x",type:"button","aria-label":r("Schlie\xDFen","Close"),html:j("x"),onclick:a}),ze()),d=t("div",{class:"h5-bg",onclick:c=>{c.target===d&&a()}},s);document.body.appendChild(d),addEventListener("keydown",i),requestAnimationFrame(()=>d.classList.add("on")),K("Tagesduell ge\xF6ffnet","")}var qe=re;export{Et as a,pe as b,ne as c,ve as d,we as e,ze as f,je as g,re as h,qe as i};
