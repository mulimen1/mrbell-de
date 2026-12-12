import{a as se,d as de,j as Wt}from"./c-N2E4OR3O.js";import{f as oe}from"./c-R73JIVCA.js";import{a as pe}from"./c-PUEZL7ED.js";import{k as ht,l as St}from"./c-ODRMJYDO.js";import{b as ie,c as e}from"./c-QO3O4AKN.js";import{c as t,l as j,o as $}from"./c-VWPF75I4.js";var Ht={bilanz:{n:"Prof. Bilanz",r:e("Professor f\xFCr Rechnungswesen","Accounting professor"),f:{p:"max",style:"afro",hair:"weiss",eyes:"rund",neck:"fliege",shirt:"strick"}},will:{n:"Wall-Street-Will",r:e("B\xF6rsenh\xE4ndler aus New York","Trader from New York"),f:{p:"max",style:"banker",hair:"schwarz",eyes:"sonnenbrille",neck:"krawatte",shirt:"hemd"}},carla:{n:"Controlling-Carla",r:e("Controllerin, lebt f\xFCr Kennzahlen","Controller, lives for KPIs"),f:{p:"marie",style:"mdutt",hair:"c-2b2420",eyes:"brille",neck:"perlen",top:"graphit"}},sam:{n:"Startup-Sam",r:e("Gr\xFCnder, drei Start-ups, ein Hoodie","Founder, three start-ups, one hoodie"),f:{p:"max",style:"undercut",hair:"blond",head:"cap",shirt:"hoodie"}},mia:{n:"Marketing-Mia",r:e("Marketing-Managerin","Marketing manager"),f:{p:"marie",style:"mlocken",hair:"c-f08bc4",eyes:"herz",face:"creolen"}},fiona:{n:"Finanz-Fiona",r:e("Investment-Analystin","Investment analyst"),f:{p:"marie",style:"mlang",hair:"c-e2b36a",eyes:"cateye",neck:"kette",top:"kobalt"}},stefan:{n:"Steuer-Stefan",r:e("Steuerhai \u2013 findet jede L\xFCcke, auch deine","Tax shark \u2013 finds every loophole, including yours"),f:{p:"max",style:"seitenscheitel",hair:"dunkelblond",eyes:"brille",neck:"krawatte-streifen",shirt:"anzug"}},vince:{n:"VWL-Vince",r:e("Volkswirt mit Meinung","Economist with opinions"),f:{p:"max",style:"locken",hair:"braun",head:"muetze",eyes:"klar",shirt:"rolli"}}};var It='<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="13" y="4" width="32" height="11" rx="5.5" fill="#ff5d7a"/><rect x="17" y="7" width="24" height="5" rx="2.5" fill="#fff" opacity=".9"/><rect x="7" y="13" width="44" height="47" rx="10" fill="#fff"/><rect x="11" y="20" width="36" height="21" rx="5" fill="#1d3aa6"/><g class="c2-r"><rect x="14" y="23" width="9" height="15" rx="2.5" fill="#fff"/><rect x="24.5" y="23" width="9" height="15" rx="2.5" fill="#fff"/><rect x="35" y="23" width="9" height="15" rx="2.5" fill="#fff"/><circle cx="18.5" cy="30.5" r="2.6" fill="#ff5d7a"/><path d="M29 27.6l1 2.1 2.3.3-1.7 1.6.4 2.3-2-1.1-2 1.1.4-2.3-1.7-1.6 2.3-.3z" fill="#2f6fe8"/><circle cx="39.5" cy="30.5" r="2.6" fill="#22c55e"/></g><rect x="14" y="46" width="30" height="7" rx="3.5" fill="#dfe8ff"/><g class="c2-lever"><path d="M51 36h5V19" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="56" cy="15" r="5" fill="#ff5d7a"/></g></svg>',U=(a=new Date)=>a.toLocaleDateString("sv-SE"),Pt=a=>[...String(a)].reduce((o,i)=>o*31+i.charCodeAt(0)>>>0,7),me=a=>{let o=Pt(a)||1;return()=>(o^=o<<13,o>>>=0,o^=o>>>17,o^=o<<5,o>>>=0,o/4294967296)},V=(a,o)=>{try{window.BM&&window.BM.track(a,o)}catch{}},Z=()=>matchMedia("(prefers-reduced-motion: reduce)").matches,xe="bm.tdu",Y=3,k=3,$t=Y*k,J=a=>Math.floor(Date.parse(a+"T12:00:00Z")/864e5),ue={1:[.06,.3,.46,.18],2:[.03,.18,.5,.29],3:[.02,.1,.46,.42]};function Et(a=U()){let o=Object.keys(Ht),i=J(a),s=o[((i*5+3)%o.length+o.length)%o.length];return Object.assign({id:s,st:[2,3,1,2,3,2,1][(i%7+7)%7]},Ht[s])}var Dt=a=>t("span",{class:"td-st","aria-label":e(`St\xE4rke ${a} von 3`,`Strength ${a} of 3`)},[1,2,3].map(o=>t("i",{class:o<=a?"on":""}))),Bt=a=>[e("Schlagbar","Beatable"),e("Stark","Strong"),e("Sehr stark","Very strong")][a-1];function be(a,o){let i=[];for(let s=0;s<Y;s++){let l=me(a+":"+o.id+":"+s),x=l(),g=0,n=ue[o.st];for(;g<3&&x>n[g];)x-=n[g],g++;let f=[0,1,2].map(h=>[l(),h]).sort((h,w)=>h[0]-w[0]).slice(0,g).map(h=>h[1]);for(let h=0;h<k;h++)i.push(f.includes(h))}return i}var Kt="bm.fdtTh",ke=a=>new Set((j.get(Kt,[])||[]).filter(o=>o.d<a&&o.d>=U(new Date(Date.now()-21*864e5))).map(o=>o.t)),ve=(a,o)=>{try{let i=(j.get(Kt,[])||[]).filter(s=>s.d!==a);o.filter(Boolean).forEach(s=>i.push({t:s,d:a})),j.set(Kt,i.slice(-80))}catch{}},Lt=(a,o,i,s=0)=>{if(!a.length)return null;let l=ke(o),x=a.filter(n=>!l.has(i(n))),g=x.length?x:a;return g[(J(o)*7+s)%g.length]};function we(a){for(let i of(pe().faecher||[]).filter(s=>s.klausur&&s.klausur>=a).sort((s,l)=>s.klausur<l.klausur?-1:1)){let s=de(i);if(!s)continue;let l=s.themen.filter(g=>g.t&&s.done.has(g.s)),x=l.length?Lt(l,a,g=>g.t):s.heute.find(g=>g.t)||Lt(s.themen.filter(g=>g.t),a,g=>g.t);if(x)return{t:x,f:i}}let o=Object.values(Wt()).flatMap(i=>i.themen||[]).filter(i=>i.t);return o.length?{t:Lt(o,a,i=>i.t),f:null}:null}var ye=async a=>{let o=i=>fetch(`/tutor/data/${i}/${encodeURIComponent(a.t)}.json?v=1`).then(s=>{if(!s.ok)throw 0;return s.json()});try{let i=await(ie?o("mc-en").catch(()=>o("mc")):o("mc"));return(Array.isArray(i)?i:[]).filter(s=>s&&s[0]&&Array.isArray(s[1])&&s[1].length>=2)}catch{return[]}};async function ze(a){await se();let o=we(a);if(!o)return null;let i=Wt(),s=Object.values(i).find(n=>(n.themen||[]).some(f=>f.s===o.t.s)),l=(s&&s.themen||[]).filter(n=>n.t&&n.s!==o.t.s),x=Object.values(i).flatMap(n=>n.themen||[]).filter(n=>n.t&&n.s!==o.t.s),g=[o.t];for(let[n,f]of[[l,3],[l,11],[x,5],[x,17],[x,23]]){let h=Lt(n.filter(w=>!g.some(T=>T.s===w.s)),a,w=>w.t,f);if(h&&g.push(h),g.length>=Y+1)break}return{w:o,themen:g}}var Se=`
.td{position:relative;display:grid;gap:14px;padding:18px;border-radius:24px;background:var(--panel);border:1px solid var(--line);color:var(--ink);box-shadow:0 18px 40px -30px rgba(20,10,60,.55);text-align:left;overflow:hidden;-webkit-user-select:none;user-select:none}
.td-h{display:flex;align-items:center;gap:8px;font:600 11.5px/1 var(--mono,ui-monospace,monospace);letter-spacing:.16em;text-transform:uppercase;color:#a86f05;padding-right:44px}
.td-h .ico{width:15px;height:15px}
.td-i{all:unset;text-transform:none;cursor:pointer;display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:var(--panel2,#f4f4f5);color:var(--ink2);font:800 11px/1 var(--sans);letter-spacing:0}
.td-sb{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px;padding:14px 12px 12px;border-radius:20px;color:#fff;background:radial-gradient(120% 120% at 50% 0%,#f2b733 0%,#c98a06 48%,#6b4300 100%)}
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
.td-in h3 em{font-style:normal;color:#a86f05}
.td-in p{margin:0;color:var(--ink2);line-height:1.5;font-size:14.5px}
.td-meta{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.td-chip{display:inline-flex;align-items:center;gap:6px;padding:6px 11px;border-radius:999px;background:var(--panel2,#f4f4f5);border:1px solid var(--line);font:700 12.5px/1.2 var(--sans);color:var(--ink2)}
.td-chip.str{background:#6b4300;border-color:#6b4300;color:#fff}
.td-prize{display:flex;align-items:center;gap:12px;width:100%;box-sizing:border-box;padding:10px 14px;border-radius:16px;background:linear-gradient(110deg,#fff7db,#ffe9b0);border:1px solid #f5d27a;color:#5a3300;font:700 13.5px/1.35 var(--sans)}
.td-prize svg{width:40px;height:40px;flex:none}
.td-go{display:inline-flex;align-items:center;justify-content:center;gap:10px;height:54px;padding:0 26px;border:0;border-radius:999px;cursor:pointer;color:#2b1a00;background:linear-gradient(110deg,#f7c948,#f59e0b);font:850 17px/1 var(--sans);box-shadow:0 16px 28px -14px rgba(245,158,11,.9),inset 0 -3px 0 rgba(0,0,0,.1);transition:transform .15s,filter .15s;text-decoration:none}
.td-go:hover{transform:translateY(-2px);filter:brightness(1.04)}
.td-go .ico{width:18px;height:18px}
.td-go.purple{color:#fff;background:linear-gradient(110deg,#f2b733,#a86f05);box-shadow:0 16px 28px -14px rgba(201,138,6,.75),inset 0 -3px 0 rgba(0,0,0,.12)}
.td-lk{display:inline-flex;align-items:center;gap:6px;color:#a86f05;font:750 14px/1.2 var(--sans);text-decoration:none}
.td-lk:hover{text-decoration:underline}.td-lk .ico{width:15px;height:15px}
.td-qh{display:flex;align-items:center;justify-content:space-between;gap:10px;font:750 12.5px/1.2 var(--sans);color:var(--mute)}
.td-q{margin:0;padding:16px 18px;border-radius:18px;background:linear-gradient(160deg,#f6f3ff,#ece6ff);color:#1d1442;font:750 17.5px/1.4 var(--sans)}
.td-time{position:relative;height:8px;border-radius:999px;background:var(--panel2,#eeeaf8);overflow:hidden}
.td-time b{position:absolute;inset:0;transform-origin:left;background:linear-gradient(90deg,#f2b733,#a86f05);border-radius:inherit}
.td-time.hot b{background:linear-gradient(90deg,#fb923c,#dc2626)}
.td-time.aus{opacity:.35}
.td-o{display:grid;gap:9px}
.td-ob{position:relative;display:grid;grid-template-columns:auto 1fr;align-items:center;gap:12px;min-height:52px;padding:10px 14px;border:1.5px solid var(--line);border-radius:16px;background:var(--panel);color:var(--ink);font:650 15px/1.35 var(--sans);text-align:left;cursor:pointer;transition:border-color .15s,background .15s,transform .15s}
.td-ob:hover:not(:disabled){border-color:#f2b733;transform:translateY(-1px)}
.td-ob .k{display:grid;place-items:center;width:30px;height:30px;border-radius:10px;background:var(--panel2,#f4f4f5);font:800 13px/1 var(--sans);color:#a86f05}
.td-ob.ok{border-color:#22c55e;background:#effdf4}.td-ob.ok .k{background:#22c55e;color:#fff}
.td-ob.no{border-color:#ef4444;background:#fef2f2}.td-ob.no .k{background:#ef4444;color:#fff}
.td-ob:disabled{cursor:default}
.td-ob.dim{opacity:.55}
.td-ob.has-badge{padding-right:96px}
.td-bd{position:absolute;top:50%;display:grid;place-items:center;width:38px;height:38px;margin-top:-19px;border-radius:50%;background:#fff;border:2px solid #f2b733;box-shadow:0 6px 14px -8px rgba(120,80,0,.5);animation:tdpop .35s cubic-bezier(.16,1,.3,1) both}
.td-bd.me{right:10px;border-color:#2563eb}.td-bd.op{right:10px;border-color:#f59e0b}
.td-bd > div{width:34px;height:34px}
@keyframes tdpop{from{transform:scale(.3);opacity:0}}
.td-fb{display:grid;gap:10px}
.td-vd{display:flex;flex-wrap:wrap;gap:8px}
.td-vd span{display:inline-flex;align-items:center;gap:6px;padding:6px 11px;border-radius:999px;font:750 13px/1.2 var(--sans)}
.td-vd .ok{background:#dcfce7;color:#15803d}.td-vd .no{background:#fee2e2;color:#b91c1c}
.td-why{font-size:14px;color:var(--ink2);line-height:1.5}
.td-why summary{cursor:pointer;font-weight:750;color:#a86f05}
.td-why p{margin:6px 0 0}
.td-rb{display:grid;justify-items:center;gap:10px;padding:16px;border-radius:18px;background:var(--panel2,#f6f6f7);text-align:center}
.td-rb small{font:700 12px/1 var(--sans);letter-spacing:.1em;text-transform:uppercase;color:var(--mute)}
.td-rb b{font:900 28px/1 var(--sans);letter-spacing:-.03em}
.td-end{display:grid;justify-items:center;gap:12px;text-align:center;padding:6px 0 4px}
.td-end h3{margin:0;font:900 clamp(28px,4.5vw,36px)/1.05 var(--sans);letter-spacing:-.03em}
.td-end.win h3{color:#16a34a}.td-end.lost h3{color:#dc2626}
.td-end p{margin:0;max-width:44ch;color:var(--ink2);line-height:1.5}
.td-ee{padding:6px 14px;border-radius:999px;background:var(--panel2,#f4f4f5);font:800 12.5px/1 var(--sans);letter-spacing:.06em;text-transform:uppercase;color:var(--mute)}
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
.td-es > div{display:grid;gap:4px;justify-items:center;padding:12px 8px;border-radius:16px;background:var(--panel2,#f6f6f7);border:1px solid var(--line)}
.td-es b{font:900 22px/1 var(--sans);letter-spacing:-.02em;color:var(--ink)}
.td-es b.st i{background:#d6d0ea}.td-es b.st i.on{background:#f59e0b}
.td-es b.st .td-st i{width:15px;height:15px}
.td-es small{font:650 12px/1.2 var(--sans);color:var(--mute)}
.td-fb > .td-go{margin-left:auto}
@media (max-width:900px){.td-ers{grid-template-columns:1fr}.td-er{grid-template-columns:auto 1fr auto;align-items:center;gap:8px}.td-er .td-erd,.td-er em{display:none}.td-es{grid-template-columns:repeat(2,1fr)}}
.td-btns{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;width:100%}
.td-btns .td-go{flex:1 1 260px;max-width:340px;white-space:nowrap}
.td-end > .td-ers,.td-end > .td-es{justify-self:stretch}
.td-go.ghost{color:#9a6704;background:var(--panel);border:2px solid #f3d27a;box-shadow:none}
.td-go.ghost:hover{background:#f5f3ff}
:root[data-theme="dark"] .td-go.ghost{color:#f3d27a;border-color:#a86f05}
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
.td-vd .rd{background:#fef3c7;color:#9a6704}
.td-why{position:relative}
.td-why summary{display:inline-flex;align-items:center;gap:4px;padding:6px 12px;border-radius:999px;background:var(--panel2,#f4f4f5);font:750 13px/1.2 var(--sans);list-style:none}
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
.td-ton{all:unset;cursor:pointer;display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:var(--panel2,#f4f4f5);color:#a86f05}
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
.td-bub b{margin-right:6px;color:#a86f05;font-weight:850}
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
.td.ende.nied .td-sb{background:radial-gradient(120% 120% at 50% 0%,#f2b733 0%,#9a6704 48%,#4a2f00 100%)}
.td-end h3{animation:tdsplb .6s cubic-bezier(.3,1.5,.5,1) both}
/* Karte oben rechts auf Heute */
.tk{position:relative;overflow:hidden;isolation:isolate;display:flex;flex-direction:column;gap:10px;padding:18px;border-radius:var(--h5-r,26px);color:#fff;cursor:pointer;background:radial-gradient(130% 90% at 50% 0%,#f2b733 0%,#c98a06 45%,#4a2f00 100%);box-shadow:0 22px 44px -26px rgba(40,20,120,.8);transition:transform .18s;outline:none}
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
.tk-f{position:relative;z-index:1;width:150px}
.tk-tro{position:absolute;left:50%;top:50%;width:210px;height:210px;transform:translate(-50%,-50%);color:#fff;opacity:.13;pointer-events:none}
.tk-tro svg{width:100%;height:100%}
.tk-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.tk-stats span{display:grid;justify-items:center;gap:2px;padding:7px 4px;border-radius:12px;background:rgba(0,0,0,.18);font:650 10.5px/1.15 var(--sans);color:rgba(255,255,255,.8);text-align:center}
.tk-stats b{font:900 17px/1 var(--sans);color:#fff}
.tk-bub{position:absolute;left:-4px;top:6px;max-width:58%;padding:7px 10px;border-radius:12px 12px 12px 3px;background:#fff;color:#1a181c;border:2px solid #1a181c;font:700 11.5px/1.3 var(--sans);transform:rotate(-3deg);box-shadow:0 8px 16px -10px rgba(0,0,0,.6);animation:tkbub 4s ease-in-out infinite}
@keyframes tkbub{0%,100%{transform:rotate(-3deg) translateY(0)}50%{transform:rotate(-2deg) translateY(-3px)}}
.tk-n{display:grid;gap:3px;text-align:center}
.tk-n b{font:900 22px/1.1 var(--sans);letter-spacing:-.02em;text-wrap:balance}
.tk-n small{font:600 12.5px/1.3 var(--sans);color:rgba(255,255,255,.82)}
.tk-pz{display:flex;align-items:center;gap:10px;padding:6px 10px 6px 6px;border-radius:14px;background:rgba(255,255,255,.12);border:1px solid rgba(255,255,255,.18);font:750 12.5px/1.25 var(--sans)}
.tk-pz svg{width:34px;height:34px;flex:none}
.tk-go{position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;gap:8px;height:48px;border-radius:999px;color:#2b1a00;background:linear-gradient(110deg,#f7c948,#f59e0b);font:850 16px/1 var(--sans);box-shadow:0 14px 24px -14px rgba(245,158,11,.9),inset 0 -3px 0 rgba(0,0,0,.1)}
.tk-go .ico{width:17px;height:17px}
.tk-go::after{content:"";position:absolute;top:0;bottom:0;width:30%;left:0;background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent);transform:translate3d(-140%,0,0) skewX(-20deg);will-change:transform;pointer-events:none;animation:tdshine 3s ease-in-out infinite}
.tk-go.ghost{color:#fff;background:rgba(255,255,255,.14);box-shadow:none;border:1px solid rgba(255,255,255,.3)}
.tk-go.ghost::after{display:none}
@media (max-width:760px){.tk{display:grid;grid-template-columns:110px 1fr;grid-template-areas:"top top" "stage n" "stage pz" "st st" "go go";align-items:center;gap:8px 12px;padding:16px}.tk-top{grid-area:top}.tk-stage{grid-area:stage;margin:0}.tk-f{width:110px}.tk-n{grid-area:n;text-align:left}.tk-pz{grid-area:pz}.tk-stats{grid-area:st}.tk-go{grid-area:go}.tk-tro{width:130px;height:130px}.tk-n b{font-size:19px}.tk-bub{display:none}}
@media (max-width:600px){.td.gross .td-f{width:92px}.td-rds{grid-template-columns:1fr;gap:6px}.td-rk{grid-template-columns:auto auto 1fr;align-items:center;gap:10px;padding:10px 14px}.td-rk b{font-size:22px}.td-rk span{font-size:13.5px}.td-bub{font-size:13.5px}.td-reel i{width:34px;height:34px}.td-reel img{width:28px;height:28px}}
@media (prefers-reduced-motion:reduce){.td-sb::before,.tk::before,.tk-go::after,.td-go.gross::after{animation:none}}
@media (max-width:600px){.td{padding:14px;gap:12px}.td-f{width:62px}.td-sc{font-size:30px}.td-q{font-size:16px;padding:14px}.td-ob{font-size:14.5px}.td-go{width:100%}.td-dots{gap:5px}.td-dots i{width:7px;height:7px}}
@media (prefers-reduced-motion:reduce){.td *{animation:none!important;transition:none!important}}
`,le=!1,qt=()=>{if(le)return;le=!0;let a=document.createElement("style");a.textContent=Se,document.head.appendChild(a)},$e=(a,o)=>Math.max(15,Math.min(35,Math.round(10+(String(a).length+o.join("").length)/25))),N=()=>{let a=j.get(xe,null);return a&&a.d===U()?a:null},Ot=()=>{let a=N();return!!(a&&a.fertig)};function Vt(){let a=N();return a?a.fertig?a.erg==="s"?e(`Gewonnen ${a.me} : ${a.op}`,`Won ${a.me} : ${a.op}`):a.erg==="n"?e(`Verloren ${a.me} : ${a.op}`,`Lost ${a.me} : ${a.op}`):e(`Unentschieden ${a.me} : ${a.op}`,`Draw ${a.me} : ${a.op}`):e("L\xE4uft \u2013 weiterspielen","In progress \u2013 continue"):""}function at(){let a=j.get("bm.fdtTage",[])||[],o=0,i=new Date;for(a.includes(U(i))||i.setDate(i.getDate()-1);a.includes(U(i));)o++,i.setDate(i.getDate()-1);return o}var Ct=["krone2","kopfhoerer2","g-herz","cowboy","g-pilot","zylinder","muetze2","doktorhut2","katze","g-stern","wikinger","partyhut","n-kette","g-ski"].map(a=>"/tutor/img/wd/"+a+".webp?v=1"),et=[["#f2b733","#9a6704"],["#2f6fd6","#1d4fa8"],["#e8772e","#c2410c"]];function Ce(){qt();let a=t("div",{class:"fdt-slot"});return(async()=>{let o=U(),i=Et(o),s=await ze(o);if(!s)return;let l=[];for(let r of s.themen){if(l.length>=Y+1)break;let p=await ye(r);p.length>=k&&l.push({t:r,fr:p.slice(0,k)})}if(l.length<Y)return;let x=l[Y]?l[Y].fr.map(r=>({t:l[Y].t,q:r})):[],g=l.slice(0,Y),n=N()||{d:o,g:i.id,a:[],e:{},w:0},f=()=>{j.set(xe,n)},h=be(o,i),w=await St(),[{crewFace:T,SPRUCH:m},d]=await Promise.all([import("./c-NYAZ2GA5.js"),import("./c-ONTI57CR.js")]),u=r=>{let p=n.e[r];return p!=null&&x[p]?x[p].q:g[Math.floor(r/k)].fr[r%k]},y=(r,p)=>r[1].map((c,z)=>({o:c,k:Pt(o+":"+p+":"+c+z)})).sort((c,z)=>c.k-z.k).map(c=>c.o),M=(r,p)=>{if(h[p])return r[1][0];let c=r[1].slice(1);return c[Pt(o+i.id+p)%c.length]},L=r=>n.a[r]!=null&&n.a[r]===u(r)[1][0],C=()=>{let r=0,p=0;for(let c=0;c<n.a.length;c++)L(c)&&r++,h[c]&&p++;return{me:r,op:p}},Q=t("div",{class:"td-f"}),Mt=t("div",{class:"td-f td-cf"}),Xt=t("div",{class:"td-dots"}),_t=t("div",{class:"td-dots"}),nt=t("span",{},"0"),rt=t("span",{},"0"),Gt=t("span",{class:"td-rd"}),fe=t("span",{class:"td-vs"},t("i",{class:"td-blitz l"}),"VS",t("i",{class:"td-blitz r"})),Ut=t("div",{class:"td-sb"},t("div",{class:"td-p me"},Q,t("b",{},e("Du","You")),Xt),t("div",{class:"td-mid"},Gt,t("div",{class:"td-sc"},nt,t("i",{},":"),rt),fe,Dt(i.st)),t("div",{class:"td-p op"},Mt,t("b",{},i.n),_t)),it=ht(Q,w,{follow:!0}),ot=T(Mt,i.id,{sofort:!0}),st={me:-1,op:-1},mt=(r=-1)=>{let p=C();p.me!==st.me&&(nt.textContent=String(p.me),st.me>=0&&(nt.classList.remove("bump"),nt.offsetWidth,nt.classList.add("bump"))),p.op!==st.op&&(rt.textContent=String(p.op),st.op>=0&&(rt.classList.remove("bump"),rt.offsetWidth,rt.classList.add("bump"))),st=p;let c=(D,q)=>D.replaceChildren(...[0,1,2].map(W=>t("span",{},[0,1,2].map(K=>{let I=W*k+K;return t("i",{class:I<n.a.length?q(I)?"ok":"no":I===r?"cur":""})}))));c(Xt,L),c(_t,D=>h[D]);let z=Math.min(Y,Math.floor((n.fertig?$t-1:r>=0?r:Math.max(0,n.a.length-1))/k)+1);Gt.textContent=n.fertig?e("Endstand","Final"):n.a.length||r>=0?e(`Runde ${z}/${Y}`,`Round ${z}/${Y}`):e("Heute","Today")},ut=t("div",{class:"td-b"}),jt=d.tonKnopf("td-ton");Ut.prepend(t("div",{class:"td-stt"},t("span",{html:$("trophy")}),e("Tagesduell","Daily duel")));let Zt=t("div",{class:"td-main"},t("div",{class:"td-h"},t("span",{class:"td-hl",html:$("trophy")}),t("span",{class:"td-hl"},e("Tagesduell","Daily duel")),t("button",{class:"td-i",type:"button","aria-label":e("Spielregeln","Rules"),onclick:()=>import("./c-CYJYLSPY.js").then(r=>r.openRules())},"i"),jt),ut),P=t("section",{class:"td"},Ut,Zt);["copy","cut","contextmenu"].forEach(r=>P.addEventListener(r,p=>{p.target.closest("details")||p.preventDefault()}));let bt=(r,p="auf")=>{ut.firstChild&&!Z()&&r.animate(p==="seite"?[{opacity:0,transform:"translateX(28px)"},{opacity:1,transform:"none"}]:[{opacity:0,transform:"translateY(12px) scale(.98)"},{opacity:1,transform:"none"}],{duration:340,easing:"cubic-bezier(.16,1,.3,1)"}),ut.replaceChildren(r)},Jt=()=>{jt.dataset.laeuft="1",d.start()},Qt=()=>{jt.dataset.laeuft="",d.stop(),d.setSpannung(!1)},At=t("span",{class:"td-bd me",title:e("Deine Antwort","Your answer")},t("div")),dt=t("span",{class:"td-bd op",title:e(`Antwort von ${i.n}`,`${i.n}\u2019s answer`)},t("div"));ht(At.firstChild,w,{}),T(dt.firstChild,i.id,{klein:!0});function he(){P.classList.add("gross"),mt(),ot.set("smug"),it.set("idle");let r=(m[i.id]||[""])[J(o)%(m[i.id]||[""]).length],p=t("div",{class:"td-bub"},t("b",{},i.n+":"),t("span",{})),c=t("span",{class:"td-reel","aria-hidden":"true"},...[0,1,2].map(A=>t("i",{},t("img",{src:Ct[(J(o)+A*3)%Ct.length],alt:"",decoding:"async"})))),z=t("button",{class:"td-go gross",type:"button",onclick:()=>{V("Tagesduell","Start "+i.id),ve(o,g.map(A=>A.t.t)),f(),P.classList.remove("gross"),Jt(),d.sfx("runde"),ne()}},e("Duell annehmen","Accept the duel"),t("span",{html:$("right")}));bt(t("div",{class:"td-in"},p,t("h3",{},e("Heute: 3 Runden gegen ","Today: 3 rounds vs "),t("em",{},i.n)),t("p",{},i.r+" \xB7 "+e(`${Bt(i.st)}. Je 3 Klausurfragen mit Zeitlimit \u2013 nach jeder Antwort siehst du, was ${i.n} getippt hat.`,`${Bt(i.st)}. 3 timed exam questions per round \u2013 after each answer you see what ${i.n} picked.`)),t("div",{class:"td-rds"},g.map((A,b)=>t("div",{class:"td-rk",style:{"--c":et[b][0],"--c2":et[b][1],"--i":b}},t("small",{},e("Runde","Round")),t("b",{},String(b+1)),t("span",{},A.t.n)))),t("div",{class:"td-prize"},c,t("span",{},t("b",{},e("Sieg = 1 Dreh am Automaten","Win = 1 spin on the machine")),t("small",{},e("Je mehr du richtig hast, desto seltener das Accessoire.","The more you get right, the rarer the item.")))),z));let D=p.lastChild,q=0,W=()=>{!p.isConnected&&q||(D.textContent="\u201E"+r.slice(0,q)+(q<r.length?"":"\u201C"),q++<r.length&&setTimeout(W,Z()?0:28))};setTimeout(W,450);let K=0,I=c.querySelectorAll("img"),B=setInterval(()=>{if(!c.isConnected)return clearInterval(B);document.hidden||(c.classList.remove("roll"),c.offsetWidth,c.classList.add("roll"),setTimeout(()=>{K++,I.forEach((A,b)=>{A.src=Ct[(J(o)+K+b*3)%Ct.length]})},200))},1800)}let X=!1,tt=0,Rt=!1,Ft=r=>{X&&(X=!1,clearInterval(tt),n.w=(n.w||0)+1,n.pend=1,n.wg=r,f(),V("Tagesduell","Verwarnung "+n.w+" "+r))},te=()=>{if(Rt||!a.isConnected){vt();return}document.visibilityState==="hidden"?Ft("tab"):n.pend&&wt()},ee=()=>{if(Rt||!a.isConnected){vt();return}X&&(Ft("fenster"),wt())},kt=r=>{if(!X)return;let p=r.key||"";(p==="PrintScreen"||r.metaKey&&r.shiftKey&&/^[345#$%]$/.test(p))&&(Ft("foto"),wt())},vt=()=>{document.removeEventListener("visibilitychange",te),removeEventListener("blur",ee),removeEventListener("keydown",kt,!0),removeEventListener("keyup",kt,!0)};document.addEventListener("visibilitychange",te),addEventListener("blur",ee),addEventListener("keydown",kt,!0),addEventListener("keyup",kt,!0);function wt(){clearInterval(tt),X=!1,d.setSpannung(!1);let r=n.w||0,p=n.a.length;if(r>=3)return n.dq=1,n.pend=0,f(),lt();d.sfx("falsch");let c=t("button",{class:"td-go purple",type:"button",onclick:()=>{let D=new Set(Object.values(n.e)),q=x.findIndex((W,K)=>!D.has(K));if(q<0)return n.a.push(null),n.pend=0,n.q0=null,f(),re();n.e[p]=q,n.pend=0,n.q0={i:p,t:Date.now()},f(),pt(p)}},e("Ersatzfrage starten","Start replacement question"),t("span",{html:$("right")}));it.set("sad"),ot.set("smug");let z=n.wg==="foto"?e("Du hast w\xE4hrend einer Frage ein Bildschirmfoto versucht.","You tried to take a screenshot during a question."):n.wg==="fenster"?e("Du hast w\xE4hrend einer Frage in ein anderes Fenster geklickt.","You clicked into another window during a question."):e("Du hast BWL Max w\xE4hrend einer Frage verlassen.","You left BWL Max during a question.");bt(t("div",{class:"td-warn",role:"alert"},t("span",{class:"wi",html:$("alert")}),t("small",{},e(`Verwarnung ${r} von 3`,`Warning ${r} of 3`)),t("span",{class:"td-wn"},[1,2,3].map(D=>t("i",{class:D<=r?"on":""}))),t("h3",{},e("M\xF6gliches Schummeln erkannt","Possible cheating detected")),t("p",{},z+" "+e("Die Frage wird ersetzt \u2013 du bekommst eine neue mit voller Zeit. Beim dritten Mal ist das Duell verloren.","It gets replaced \u2013 you get a new one with full time. The third time, you lose the duel.")),c))}function ae(r,p){let c=g[r].t,z=C();P.classList.add("splash");let D=t("div",{class:"td-spl",style:{"--c":et[r][0],"--c2":et[r][1]}},t("small",{},e(`Runde ${r+1} von ${Y}`,`Round ${r+1} of ${Y}`)),t("b",{},c.n),r?t("span",{},`${z.me} : ${z.op}`):t("span",{},e("Los geht\u2019s","Let\u2019s go")));Zt.append(D),d.sfx("runde"),setTimeout(()=>{D.classList.add("aus"),P.classList.remove("splash"),setTimeout(()=>D.remove(),300),p()},Z()?300:1250)}function ne(){if(n.fertig)return lt();if(n.pend)return wt();if(n.a.length>=$t)return lt();let r=n.a.length;r%k===0&&!n.q0?ae(r/k,()=>pt(r)):pt(r)}function pt(r){let p=u(r),[c,,z]=p,D=y(p,r),q=p[1][0],W=$e(c,p[1]);n.q0&&n.q0.i===r||(n.q0={i:r,t:Date.now()},f()),Jt(),d.setSpannung(!1),mt(r),it.set("idle"),ot.set("idle");let K=t("b"),I=t("span",{class:"td-sek"},String(W)),B=t("div",{class:"td-time",role:"timer"},K),A=t("div",{class:"td-fb"}),b=t("div",{class:"td-denkt"},t("span",{},t("i"),t("i"),t("i")),e(`${i.n} hat schon getippt \u2026`,`${i.n} has already answered \u2026`)),R=!1,F=D.map((v,S)=>t("button",{class:"td-ob",type:"button","data-v":v,style:{"--i":S},onclick:O=>gt(v,O.currentTarget)},t("span",{class:"k"},"ABCD"[S]),t("span",{},v))),_=Math.floor(r/k),ct=n.e[r]!=null&&x[n.e[r]]?x[n.e[r]].t:g[_].t;bt(t("div",{class:"td-b"},t("div",{class:"td-qh"},t("span",{},e(`Frage ${r%k+1}/${k} \xB7 ${ct.n}`,`Question ${r%k+1}/${k} \xB7 ${ct.n}`)+(n.e[r]!=null?e(" \xB7 Ersatzfrage"," \xB7 replacement"):"")),I),t("p",{class:"td-q"},c),B,t("div",{class:"td-o"},F),b,A),r%k?"seite":"auf");function gt(v,S){if(R)return;R=!0,X=!1,clearInterval(tt),B.classList.add("aus"),d.setSpannung(!1);let O=v===q,xt=M(p,r),Yt=h[r];if(F.forEach(E=>{E.disabled=!0,E.dataset.v===q?E.classList.add("ok"):E===S?E.classList.add("no"):E.dataset.v!==xt&&E.classList.add("dim")}),S&&(S.classList.add("has-badge"),S.appendChild(At),At.classList.remove("flog")),d.sfx(v==null?"zeit":O?"richtig":"falsch"),O&&S&&!Z()){let E=S.getBoundingClientRect(),ft=P.getBoundingClientRect(),G=t("div",{class:"td-burst",style:{left:E.left-ft.left+30+"px",top:E.top-ft.top+E.height/2+"px"}});for(let H=0;H<14;H++)G.appendChild(t("i",{style:{"--x":Math.cos(H/14*6.28)*70+"px","--y":Math.sin(H/14*6.28)*50+"px","--r":H*40+"deg","--h":H%6}}));P.appendChild(G),setTimeout(()=>G.remove(),1300)}n.a.push(v??null),n.q0=null,f(),it.pulse(O?"happy":"sad",1400);try{navigator.vibrate&&navigator.vibrate(O?18:[30,40,30])}catch{}b.classList.add("an"),setTimeout(()=>{if(!ut.contains(b))return;b.remove();let E=F.find(H=>H.dataset.v===xt);if(E&&(E.classList.add("has-badge"),E.appendChild(dt),dt.classList.toggle("two",E===S),!Z())){let H=Mt.getBoundingClientRect(),zt=dt.getBoundingClientRect();dt.animate([{transform:`translate(${H.left+H.width/2-zt.left-zt.width/2}px,${H.top+H.height/2-zt.top-zt.height/2}px) scale(2.2)`,opacity:.2},{transform:"none",opacity:1}],{duration:520,easing:"cubic-bezier(.2,.8,.2,1.15)"})}d.sfx("gegner"),ot.pulse(Yt?"happy":"sad",1400),mt();let ft=n.a.length%k===0,G=C();A.replaceChildren(t("div",{class:"td-vd"},t("span",{class:O?"ok":"no"},v==null?e("Du: Zeit um","You: time\u2019s up"):O?e("Du: richtig","You: correct"):e("Du: falsch","You: wrong")),t("span",{class:Yt?"ok":"no"},`${i.n}: `+(Yt?e("richtig","correct"):e("falsch","wrong"))),ft?t("span",{class:"rd"},e(`Runde ${n.a.length/k} vorbei \xB7 `,`Round ${n.a.length/k} done \xB7 `)+(G.me>G.op?e("du f\xFChrst","you lead"):G.me<G.op?e(`${i.n} f\xFChrt`,`${i.n} leads`):e("Gleichstand","tied"))):null,z?t("details",{class:"td-why"},t("summary",{},e("Warum?","Why?")),t("p",{},z)):null),t("button",{class:"td-go purple",type:"button",onclick:re},n.a.length>=$t?e("Zum Ergebnis","See result"):ft?e(`Runde ${n.a.length/k+1} starten`,`Start round ${n.a.length/k+1}`):e("N\xE4chste Frage","Next question"),t("span",{html:$("right")}))),A.animate([{opacity:0,transform:"translateY(8px)"},{opacity:1,transform:"none"}],{duration:280,easing:"ease-out"})},Z()?0:650)}let yt=()=>{if(!a.isConnected){clearInterval(tt),Qt(),vt();return}let v=Math.max(0,W-(Date.now()-n.q0.t)/1e3);K.style.transform=`scaleX(${v/W})`,I.textContent=String(Math.ceil(v))+" s";let S=v<=5;B.classList.contains("hot")!==S&&(B.classList.toggle("hot",S),I.classList.toggle("hot",S),d.setSpannung(S)),v<=0&&gt(null,null)};X=!0,yt(),R||(tt=setInterval(yt,100))}function re(){if(n.a.length>=$t)return lt();let r=n.a.length;r%k===0?ae(r/k,()=>pt(r)):pt(r)}function lt(){Rt=!0,X=!1,clearInterval(tt),vt(),Qt();let r=C(),p=r.op,c=n.dq?"n":r.me>r.op?"s":r.me<r.op?"n":"u",z=!n.fertig;if(n.fertig=1,n.me=r.me,n.op=p,n.erg=c,f(),P.classList.remove("gross"),P.classList.add("ende",c==="s"?"sieg":c==="n"?"nied":"unent"),mt(),it.set(c==="s"?"happy":c==="n"?"sad":"smug"),ot.set(c==="s"?"sad":c==="n"?"happy":"smug"),z){d.sfx(c==="s"?"sieg":"niederlage");let b=j.get("bm.fdtTage",[])||[];b.includes(o)||(b.push(o),j.set("bm.fdtTage",b.slice(-60))),oe("frage",1),V("Tagesduell",c+" "+r.me+":"+p+" "+i.id),c==="s"&&j.set("bm.tduSiege",(j.get("bm.tduSiege",0)||0)+1)}dispatchEvent(new Event("bm:tdu"));let D=g.map((b,R)=>{let F=0,_=0,ct=[],gt=[];for(let v=0;v<k;v++){let S=R*k+v;if(S>=n.a.length)continue;let O=L(S),xt=h[S];F+=O,_+=xt,ct.push(O),gt.push(xt)}let yt=F>_?e("Runde an dich","Your round"):F<_?e(`Runde an ${i.n}`,`${i.n}\u2019s round`):e("Unentschieden","Tied");return t("div",{class:"td-er"+(F>_?" du":F<_?" er":""),style:{"--c":et[R][0],"--c2":et[R][1],"--i":R}},t("small",{},e(`Runde ${R+1}`,`Round ${R+1}`)),t("span",{class:"td-ert"},(n.e&&Object.keys(n.e).length,b.t.n)),t("b",{},`${F} : ${_}`),t("span",{class:"td-erd"},t("span",{},ct.map(v=>t("i",{class:v?"ok":"no"}))),t("span",{},gt.map(v=>t("i",{class:v?"ok":"no"})))),t("em",{},yt))}),q=0,W=0;for(let b=0;b<n.a.length;b++)L(b)?(W++,q=Math.max(q,W)):W=0;let K=Math.round(100*r.me/Math.max(1,n.a.length)),I=t("div",{class:"td-es"},t("div",{},t("b",{},K+" %"),t("small",{},e("Trefferquote","Hit rate"))),t("div",{},t("b",{},String(q)),t("small",{},e("beste Serie","best streak"))),t("div",{},t("b",{},String(at())),t("small",{},e("Tage in Folge","day streak"))),t("div",{},t("b",{class:"st"},Dt(i.st)),t("small",{},Bt(i.st)))),B=t("div",{class:"td-end "+(c==="s"?"win":c==="n"?"lost":"")},t("span",{class:"td-ee"},e(`Endstand ${r.me} : ${p} gegen ${i.n}`,`Final ${r.me} : ${p} vs ${i.n}`)),t("h3",{},n.dq?e("Disqualifiziert","Disqualified"):c==="s"?e("Gewonnen!","You won!"):c==="n"?e("Verloren","Lost"):e("Unentschieden","Draw")),t("p",{},n.dq?e("Du hast dreimal w\xE4hrend einer Frage geschummelt. Morgen wartet ein neuer Herausforderer.","You cheated three times during a question. A new challenger is waiting tomorrow."):c==="s"?e(`Du hast ${i.n} geschlagen. Dein Preis: ein Dreh am Automaten.`,`You beat ${i.n}. Your prize: a spin on the machine.`):c==="n"?e(`${i.n} war heute st\xE4rker. Morgen wartet ein neuer Herausforderer \u2013 und eine neue Chance auf den Automaten.`,`${i.n} was stronger today. A new challenger is waiting tomorrow \u2013 and a new chance to spin.`):e(`${r.me} : ${p}. Knapp \u2013 f\xFCr den Automaten brauchst du einen Sieg. Morgen nochmal.`,`${r.me} : ${p}. Close \u2013 you need a win to spin. Try again tomorrow.`)));B.append(t("div",{class:"td-ers"},D),I),n.dq||import("./c-ZJWOE4IB.js").then(b=>b.spiel("tdu:"+new Date().toLocaleDateString("sv-SE"),c==="s")).catch(()=>{}),c==="s"&&import("./c-CYJYLSPY.js").then(b=>{if(b.earnLos(r.me>=9?5:r.me>=7?4:r.me>=5?3:2,"tag"),B.insertBefore(b.losCount()?t("button",{class:"td-go gross",type:"button",onclick:()=>{document.querySelector(".h5-bg")?.click(),b.openAutomat()}},t("span",{html:$("spark")}),e("Am Automaten drehen","Spin the machine")):t("p",{},e("Deinen Dreh von heute hast du schon genutzt.","You\u2019ve already used today\u2019s spin.")),B.querySelector(".td-btns")),z&&!Z()){let R=t("div",{class:"td-burst",style:{left:"50%",top:"22%"}});for(let F=0;F<34;F++)R.appendChild(t("i",{style:{"--x":(Math.random()*2-1)*260+"px","--y":-(Math.random()*180+30)+"px","--r":Math.random()*540+"deg","--h":F%6}}));P.appendChild(R),setTimeout(()=>R.remove(),1700)}}).catch(()=>{});let A=()=>document.querySelector(".h5-bg")?.click();B.append(t("div",{class:"td-btns"},t("a",{class:"td-go purple",href:"#/app/duell/freund",onclick:()=>{V("Tagesduell","Ende: Kommilitonen"),A()}},t("span",{html:$("people")}),e("Kommilitonen herausfordern","Challenge classmates")),t("a",{class:"td-go ghost",href:"#/app/tutor",onclick:()=>{V("Tagesduell","Ende: Heute"),A()}},t("span",{html:$("home")}),e("Zur\xFCck zu \u201EHeute\u201C","Back to \u201CToday\u201D")))),bt(B)}a.replaceChildren(P),n.fertig?lt():n.a.length||n.pend||n.q0?ne():he()})(),a}var Nt='<svg viewBox="0 0 64 64" aria-hidden="true"><path fill="currentColor" d="M18 6h28v6h10v6c0 9-6 16-14 17-2 5-5 8-8 9v8h9v7H21v-7h9v-8c-3-1-6-4-8-9-8-1-14-8-14-17v-6h10zm-4 12c0 5 3 9 6 10-1-3-2-7-2-10zm32 0c0 3-1 7-2 10 3-1 6-5 6-10z"/></svg>';function We(){qt();let a=Et(),o=t("div",{class:"tk-f"}),i=t("div",{class:"tk",role:"button",tabindex:"0","aria-label":e(`Tagesduell gegen ${a.n}`,`Daily duel vs ${a.n}`)}),s=null,l=null,x=()=>{let f=Vt(),h=Ot(),w=N(),T=s?s.losCount():0,m=w&&w.erg==="s",d=w&&w.erg==="n",u=window.__crewSpruch&&window.__crewSpruch[a.id]||[];i.classList.toggle("done",h),i.replaceChildren(t("div",{class:"tk-top"},t("span",{class:"tk-eye"},t("i"),e("Tagesduell","Daily duel")),t("span",{class:"tk-st"},Dt(a.st))),t("div",{class:"tk-stage"},t("span",{class:"tk-tro",html:Nt}),o,u.length&&!h?t("span",{class:"tk-bub"},"\u201E"+u[J(U())%u.length]+"\u201C"):null),t("div",{class:"tk-n"},t("b",{},h?a.n:e(`${a.n} fordert dich heraus!`,`${a.n} challenges you!`)),t("small",{},h?f:a.r+" \xB7 "+e("3 Runden \xE0 3 Klausurfragen","3 rounds of 3 exam questions"))),t("div",{class:"tk-stats"},t("span",{},t("b",{},String(at())),e("Tage in Folge","day streak")),t("span",{},t("b",{},String(j.get("bm.tduSiege",0)||0)),e("Siege","wins")),t("span",{},t("b",{},String((j.get("bm.fdtTage",[])||[]).length)),e("Duelle","duels"))),t("div",{class:"tk-pz",html:It+`<span>${h?m?T?e("Dein Dreh wartet!","Your spin is ready!"):e("Gewonnen \u2013 Dreh genutzt","Won \u2013 spin used"):e("Morgen neuer Herausforderer","New challenger tomorrow"):e("Sieg = 1 Dreh am Automaten","Win = 1 spin")}</span>`}),t("span",{class:"tk-go"+(h&&!(m&&T)?" ghost":"")},h?m&&T?e("Am Automaten drehen","Spin the machine"):e("Ergebnis ansehen","View result"):f?e("Weiterspielen","Continue"):e("Herausforderung annehmen","Accept challenge"),t("span",{html:$("right")}))),l&&l.set(h?d?"happy":m?"sad":"smug":"smug")},g=()=>{let f=N();if(f&&f.fertig&&f.erg==="s"&&s&&s.losCount())return s.openAutomat();V("Heute","Tagesduell-Karte"),Tt()};i.addEventListener("click",g),i.addEventListener("keydown",f=>{(f.key==="Enter"||f.key===" ")&&(f.preventDefault(),g())}),import("./c-NYAZ2GA5.js").then(f=>{window.__crewSpruch=f.SPRUCH,l=f.crewFace(o,a.id,{hoverEl:i}),x()}).catch(()=>{}),import("./c-CYJYLSPY.js").then(f=>{s=f,x()}).catch(()=>{});let n=()=>{i.isConnected?x():(removeEventListener("bm:tdu",n),removeEventListener("bm:los",n))};return addEventListener("bm:tdu",n),addEventListener("bm:los",n),x(),i}var Le=`
.tda{--star:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z'/%3E%3C/svg%3E");--a:#7c3aed;--b:#1a5fc4;position:relative;overflow:hidden;overflow:clip;isolation:isolate;display:grid;gap:18px;padding:24px 28px 26px;border-radius:30px;background:var(--panel);border:1.5px solid color-mix(in srgb,var(--a) 24%,var(--line));box-shadow:0 34px 70px -40px color-mix(in srgb,var(--a) 80%,transparent);cursor:pointer;transition:transform .2s,box-shadow .2s}
.tda:hover{transform:translateY(-2px);box-shadow:0 40px 80px -40px color-mix(in srgb,var(--a) 90%,transparent)}
.tda::before{content:"";position:absolute;inset:0 0 auto;height:6px;background:linear-gradient(90deg,var(--b),#f7c948 50%,var(--a))}
.tda::after{content:"";position:absolute;inset:0;z-index:-1;background:radial-gradient(60% 90% at 12% 70%,color-mix(in srgb,var(--b) 10%,transparent),transparent 70%),radial-gradient(60% 90% at 88% 60%,color-mix(in srgb,var(--a) 13%,transparent),transparent 70%)}
.tda-top{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.tda-eye{display:inline-flex;align-items:center;gap:9px;font:850 12.5px/1 var(--sans);letter-spacing:.12em;text-transform:uppercase;color:var(--a)}
.tda-eye i{width:9px;height:9px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 0 rgba(34,197,94,.6);animation:tdalive 1.8s infinite}
@keyframes tdalive{70%{box-shadow:0 0 0 9px rgba(34,197,94,0)}100%{box-shadow:0 0 0 0 rgba(34,197,94,0)}}
.tda-cd{display:inline-flex;align-items:center;gap:8px;padding:8px 13px;border-radius:12px;background:color-mix(in srgb,var(--a) 8%,var(--panel));font:700 12.5px/1 var(--sans);color:var(--mute)}
.tda-cd b{font:850 14px/1 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--ink);font-variant-numeric:tabular-nums}
.tda-cd .ico{width:15px;height:15px;color:var(--a)}
.tda-stage{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:10px}
.tda-p{display:grid;justify-items:center;gap:8px;text-align:center;min-width:0}
.tda-fig{position:relative;width:150px;height:150px;display:grid;place-items:center}
.tda-fig::before{content:"";position:absolute;inset:14px;border-radius:50%;background:radial-gradient(circle at 50% 60%,color-mix(in srgb,var(--c) 22%,var(--panel)),transparent 70%)}
.tda-me .tda-fig{--c:var(--b)}.tda-op .tda-fig{--c:var(--a);width:190px;height:190px}
.tda-fig > div{position:relative;width:100%;height:100%}
.tda-p b{font:900 19px/1.15 var(--sans);color:var(--ink);letter-spacing:-.02em}
.tda-p small{font:650 12.5px/1.3 var(--sans);color:var(--mute)}
.tda-p .td-st i{background:color-mix(in srgb,var(--mute) 30%,transparent)}.tda-p .td-st i.on{background:#f5b301}
.tda-bub{position:absolute;top:-6px;left:50%;transform:translateX(-115%) rotate(-3deg);z-index:2;min-width:160px;max-width:220px;padding:9px 13px;border-radius:14px 14px 4px 14px;background:var(--panel);border:1.5px solid color-mix(in srgb,var(--a) 30%,var(--line));font:750 13px/1.35 var(--sans);color:var(--ink);box-shadow:0 12px 22px -14px var(--a);text-align:left}
.tda-vs{position:relative;display:grid;justify-items:center;gap:8px}
.tda-vs b{position:relative;display:grid;place-items:center;width:92px;height:92px;border-radius:50%;font:900 34px/1 var(--sans);letter-spacing:-.04em;color:#fff;background:linear-gradient(140deg,var(--b),var(--a));box-shadow:0 18px 34px -14px var(--a),inset 0 2px 0 rgba(255,255,255,.35)}
.tda-vs b::after{content:"";position:absolute;inset:-10px;border-radius:50%;border:2px solid color-mix(in srgb,var(--a) 30%,transparent);animation:tdaring 2.4s ease-out infinite}
@keyframes tdaring{0%{transform:scale(.85);opacity:1}100%{transform:scale(1.35);opacity:0}}
.tda-vs small{font:800 12px/1.3 var(--sans);color:var(--mute);text-align:center;max-width:14ch}
.tda-h{margin:0;text-align:center;font:900 clamp(24px,2.6vw,34px)/1.1 var(--sans);letter-spacing:-.035em;color:var(--ink);text-wrap:balance}
.tda-h em{font-style:normal;background:linear-gradient(100deg,#f7c948,var(--a));-webkit-background-clip:text;background-clip:text;color:transparent}
.tda-foot{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:14px;align-items:center}
.tda-stats{display:flex;gap:8px}
.tda-stats span{display:grid;justify-items:center;gap:2px;min-width:66px;padding:9px 10px;border-radius:14px;background:color-mix(in srgb,var(--b) 7%,var(--panel));font:700 11px/1.2 var(--sans);color:var(--mute)}
.tda-stats b{font:900 20px/1 var(--sans);color:var(--ink)}
.tda-pz{display:flex;align-items:center;gap:10px;justify-self:center;padding:10px 16px;border-radius:16px;background:linear-gradient(100deg,#fff7e6,#ffefd6);border:1px solid #fcd9a3;font:800 14px/1.25 var(--sans);color:#7a4a00}
.tda-pz svg{width:30px;height:30px;flex:none}
:root[data-theme="dark"] .tda-pz{background:rgba(245,158,11,.12);border-color:rgba(245,158,11,.3);color:#fcd34d}
.tda-go{all:unset;cursor:pointer;position:relative;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;gap:9px;height:56px;padding:0 26px;border-radius:17px;color:#fff;background:linear-gradient(110deg,var(--b),var(--a));font:900 16.5px/1 var(--sans);box-shadow:0 18px 30px -16px var(--a);white-space:nowrap;transition:transform .15s}
.tda-go::after{content:"";position:absolute;top:0;bottom:0;left:0;width:30%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.45),transparent);transform:translate3d(-140%,0,0) skewX(-20deg);animation:tdaglanz 3.2s ease-in-out infinite}
@keyframes tdaglanz{0%,60%{transform:translate3d(-140%,0,0) skewX(-20deg)}100%{transform:translate3d(440%,0,0) skewX(-20deg)}}
.tda-go .ico{width:18px;height:18px}
.tda-go.ghost{color:var(--a);background:color-mix(in srgb,var(--a) 9%,var(--panel));box-shadow:none}.tda-go.ghost::after{display:none}
.tda-erg{justify-self:center;display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border-radius:999px;font:850 14px/1 var(--sans)}
.tda-erg.s{background:#dcfce7;color:#166534}.tda-erg.n{background:#fee2e2;color:#991b1b}
@media (max-width:860px){.tda-foot{grid-template-columns:1fr}.tda-stats{justify-content:center}.tda-go{width:100%;box-sizing:border-box}}
@media (max-width:760px){.tda{padding:20px 14px 20px;border-radius:24px}.tda-fig{width:96px;height:96px}.tda-op .tda-fig{width:120px;height:120px}.tda-vs b{width:60px;height:60px;font-size:22px}.tda-vs small{display:none}.tda-p b{font-size:15px}.tda-bub{display:none}.tda-h{font-size:24px}}
.tda.tda{border:1px solid color-mix(in srgb,var(--ink) 7%,transparent);border-radius:26px;box-shadow:0 1px 2px rgba(20,30,70,.05),0 14px 30px -24px rgba(20,40,110,.35);background:radial-gradient(86px at calc(100% - 28px) calc(100% + 4px),#fde7b0 98.5%,transparent 100%) no-repeat,var(--panel)}
:root[data-theme="dark"] .tda.tda{background:radial-gradient(86px at calc(100% - 28px) calc(100% + 4px),rgba(245,158,11,.22) 98.5%,transparent 100%) no-repeat,var(--panel)}
.tda.tda::before,.tda.tda::after{display:none}
.tda.tda:hover{transform:translateY(-3px);box-shadow:0 20px 40px -24px rgba(40,30,90,.5)}
.tda-sq{display:grid;place-items:center;width:48px;height:48px;border-radius:15px;flex:none;color:#fff;background:linear-gradient(135deg,#f7c948,#d18e06);box-shadow:0 8px 18px -10px #d18e06}
.tda-sq svg{width:24px;height:24px}
.tda-tl{display:flex;align-items:center;gap:12px;min-width:0}
.tda-tl b{display:block;font:800 19px/1.15 var(--sans);letter-spacing:-.02em;color:var(--ink)}
.tda-tl small{display:flex;align-items:center;gap:7px;margin-top:3px;font:600 12.5px/1.2 var(--sans);color:var(--mute)}
.tda-tl small i{width:7px;height:7px;border-radius:50%;background:#22c55e;animation:tdalive 1.8s infinite}
.tda.tda .tda-cd{background:color-mix(in srgb,var(--ink) 5%,transparent)}.tda.tda .tda-cd .ico{color:var(--mute)}
.tda.tda .tda-h{text-align:left;font-size:clamp(22px,2.2vw,28px)}
.tda.tda .tda-h em{background:none;color:var(--ink);-webkit-text-fill-color:currentColor}
.tda.tda .tda-fig::before{background:radial-gradient(circle at 50% 62%,color-mix(in srgb,var(--ink) 6%,var(--panel)),transparent 70%)}
.tda.tda .tda-vs b{background:var(--ink);color:var(--panel);box-shadow:0 14px 26px -14px rgba(15,23,42,.7)}
.tda.tda .tda-vs b::after{border-color:color-mix(in srgb,var(--ink) 18%,transparent)}
.tda.tda .tda-pz{justify-self:start;padding:0;background:none;border:0;color:var(--mute);font:650 13.5px/1.3 var(--sans);gap:9px}
.tda.tda .tda-pz svg{width:26px;height:26px}
.tda.tda .tda-pz span b{color:var(--ink)}
.tda.tda .tda-go{background:var(--ink);color:var(--panel);box-shadow:0 12px 24px -14px rgba(15,23,42,.7);height:50px;border-radius:15px;font-size:15.5px}
.tda.tda .tda-go::after{display:none}
.tda.tda .tda-go.ghost{background:color-mix(in srgb,var(--ink) 6%,transparent);color:var(--ink)}
.tda.tda .tda-stats span{background:color-mix(in srgb,var(--ink) 4%,transparent)}
.tda-pf{position:absolute;right:16px;bottom:16px;display:grid;place-items:center;width:42px;height:42px;border-radius:50%;background:#d18e06;color:#fff;box-shadow:0 8px 16px -8px #d18e06}
.tda-pf .ico{width:18px;height:18px}
.tda.tda .tda-foot{padding-right:58px}
.tda.tda .tda-top{flex-wrap:nowrap}
@container (max-width:640px){.tda.tda .tda-cd{font-size:0;gap:6px;padding:7px 10px}.tda.tda .tda-cd b{font-size:13.5px}.tda.tda .tda-cd .ico{width:14px;height:14px}}
@container (max-width:640px){.tda{padding:20px 20px 22px;gap:14px;align-content:space-between}.tda-h{font-size:clamp(21px,5.4cqi,27px)}.tda-fig{width:100px;height:100px}.tda-op .tda-fig{width:126px;height:126px}.tda-vs b{width:60px;height:60px;font-size:21px}.tda-vs b::after{inset:-7px}.tda-vs small{display:none}.tda-bub{display:none}.tda-p b{font-size:15.5px}.tda-p small{font-size:12px}.tda-stats{display:none}.tda-foot{grid-template-columns:1fr;gap:10px}.tda.tda .tda-pz{justify-self:start;justify-content:flex-start}.tda.tda .tda-go{width:100%;box-sizing:border-box}.tda-cd{padding:6px 10px}}
@media (prefers-reduced-motion:reduce){.tda *{animation:none!important}}
`,ce=!1;function He(){if(qt(),!ce){ce=!0;let d=document.createElement("style");d.textContent=Le,document.head.appendChild(d)}let a=Et(),o=t("div"),i=t("div"),s=t("section",{class:"tda",role:"button",tabindex:"0","aria-label":e(`Tagesduell gegen ${a.n}`,`Daily duel vs ${a.n}`)}),l=t("b"),x=null,g=null,n="";try{n=(JSON.parse(localStorage.getItem("tutor.account")||"null")||{}).nick||""}catch{}let f=()=>{let d=new Date,u=new Date(d);u.setHours(24,0,0,0);let y=Math.max(0,Math.floor((u-d)/1e3));return[y/3600|0,(y/60|0)%60,y%60].map(M=>String(M).padStart(2,"0")).join(":")},h=()=>{let d=Vt(),u=Ot(),y=N(),M=x?x.losCount():0,L=y&&y.erg==="s",C=y&&y.erg==="n",Q=window.__crewSpruch&&window.__crewSpruch[a.id]||[];l.textContent=f(),s.replaceChildren(t("div",{class:"tda-top"},t("span",{class:"tda-tl"},t("span",{class:"tda-sq",html:Nt}),t("span",{},t("b",{},e("Tagesduell","Daily duel")),t("small",{},t("i"),e("Heute \xB7 3 Runden \xE0 3 Fragen","Today \xB7 3 rounds of 3 questions")))),t("span",{class:"tda-cd"},t("span",{html:$("clock")}),e("Neuer Gegner in","New opponent in"),l)),t("h2",{class:"tda-h"},...u?[L?e("Du hast ","You beat "):C?e("Knapp verloren gegen ","You lost to "):"",t("em",{},a.n),L?e(" geschlagen!","!"):""]:[t("em",{},a.n),e(" fordert dich heraus!"," challenges you!")]),t("div",{class:"tda-stage"},t("div",{class:"tda-p tda-me"},t("div",{class:"tda-fig"},o),t("b",{},n||e("Du","You")),t("small",{},e(`Serie: ${at()} ${at()===1?"Tag":"Tage"}`,`Streak: ${at()} day${at()===1?"":"s"}`))),t("div",{class:"tda-vs"},t("b",{},"VS"),t("small",{},e("3 Runden \xB7 9 Klausurfragen","3 rounds \xB7 9 exam questions"))),t("div",{class:"tda-p tda-op"},t("div",{class:"tda-fig"},i,Q.length&&!u?t("span",{class:"tda-bub"},"\u201E"+Q[J(U())%Q.length]+"\u201C"):null),t("b",{},a.n),t("small",{},a.r),Dt(a.st))),u&&y&&y.erg?t("span",{class:"tda-erg "+(L?"s":"n")},L?e("Gewonnen","Won"):e("Verloren \u2013 morgen wartet ein neuer Gegner","Lost \u2013 new opponent tomorrow")):null,t("div",{class:"tda-foot"},t("div",{class:"tda-stats"},t("span",{},t("b",{},String(j.get("bm.tduSiege",0)||0)),e("Siege","wins")),t("span",{},t("b",{},String((j.get("bm.fdtTage",[])||[]).length)),e("Duelle","duels"))),t("div",{class:"tda-pz",html:It+`<span>${u?L?M?e("Dein Dreh wartet!","Your spin is ready!"):e("Gewonnen \u2013 Dreh genutzt","Won \u2013 spin used"):e("Morgen neuer Herausforderer","New challenger tomorrow"):e("Sieg = 1 Dreh am Automaten","Win = 1 spin")}</span>`}),t("span",{class:"tda-go"+(u&&!(L&&M)?" ghost":"")},u?L&&M?e("Am Automaten drehen","Spin the machine"):e("Ergebnis ansehen","View result"):d?e("Weiterspielen","Continue"):e("Herausforderung annehmen","Accept challenge"),t("span",{html:$("right")}))),t("span",{class:"tda-pf","aria-hidden":"true",html:$("right")})),g&&g.set&&g.set(u?C?"happy":L?"sad":"smug":"smug")},w=()=>{let d=N();if(d&&d.fertig&&d.erg==="s"&&x&&x.losCount())return x.openAutomat();V("Heute","Tagesduell-Arena"),Tt()};s.addEventListener("click",w),s.addEventListener("keydown",d=>{(d.key==="Enter"||d.key===" ")&&(d.preventDefault(),w())}),import("./c-NYAZ2GA5.js").then(d=>{window.__crewSpruch=d.SPRUCH,g=d.crewFace(i,a.id,{hoverEl:s}),h()}).catch(()=>{}),St().then(d=>{try{ht(o,d,{follow:!0})}catch{}}).catch(()=>{}),import("./c-CYJYLSPY.js").then(d=>{x=d,h()}).catch(()=>{});let T=()=>{s.isConnected?h():(removeEventListener("bm:tdu",T),removeEventListener("bm:los",T))};addEventListener("bm:tdu",T),addEventListener("bm:los",T);let m=setInterval(()=>{if(!s.isConnected){s.dataset.da&&clearInterval(m);return}s.dataset.da="1",!document.hidden&&!document.documentElement.classList.contains("is-scr")&&(l.textContent=f())},1e3);return h(),s}function De(a,o,i,s){let l=[e("Umlaufverm\xF6gen","Current assets"),e("Eigenkapital","Equity"),e("Anlageverm\xF6gen","Fixed assets")],x=()=>t("img",{src:`/tutor/img/crew/${a.id}.webp`,alt:"",loading:"lazy",decoding:"async"});return t("div",{class:"tdk-vis","aria-hidden":"true"},t("div",{class:"tdk-q"},t("div",{class:"tdk-qk"},t("span",{},e("Frage 4/9","Q 4/9")),t("i",{},t("b"))),t("b",{class:"tdk-qf"},e("Forderungen \u2013 wohin?","Receivables \u2013 where?")),...l.map((g,n)=>t("span",{class:"tdk-qa"+(n===0?" ok":n===2?" nein":"")},t("em",{},"ABC"[n]),t("span",{},g),n===0?t("span",{class:"tdk-qd du"},e("Du","You")):n===2?t("span",{class:"tdk-qd"},x()):null))),t("div",{class:"tdk-vs"},t("div",{class:"tdk-f"},o),t("span",{class:"tdk-v"},"VS"),t("div",{class:"tdk-f op"},i)),s?t("span",{class:"tdk-erg "+s},s==="s"?e("Sieg","Win"):e("Knapp","Close")):null)}var Ee=`
.tdk{position:relative;overflow:hidden;overflow:clip;display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:12px;padding:20px 22px 20px;border-radius:26px;cursor:pointer;box-sizing:border-box;border:1px solid color-mix(in srgb,var(--ink) 7%,transparent);box-shadow:0 1px 2px rgba(20,30,70,.05),0 14px 30px -24px rgba(20,40,110,.35);background:radial-gradient(84px at calc(100% - 28px) calc(100% + 4px),#fde7b0 98.5%,transparent 100%) no-repeat,var(--panel);transition:transform .2s,box-shadow .2s}
:root[data-theme="dark"] .tdk{background:radial-gradient(84px at calc(100% - 28px) calc(100% + 4px),rgba(245,158,11,.22) 98.5%,transparent 100%) no-repeat,var(--panel)}
.tdk:hover{transform:translateY(-3px);box-shadow:0 20px 40px -24px rgba(40,30,90,.5)}
.tdk-top{display:flex;align-items:center;gap:12px}
.tdk-sq{display:grid;place-items:center;width:46px;height:46px;border-radius:14px;flex:none;color:#fff;background:linear-gradient(135deg,#f7c948,#d18e06);box-shadow:0 8px 18px -10px #d18e06}.tdk-sq svg{width:23px;height:23px}
.tdk-t{flex:1;min-width:0}.tdk-t b{display:block;font:800 18px/1.15 var(--sans);letter-spacing:-.02em;color:var(--ink)}
.tdk-t small{display:flex;align-items:center;gap:7px;margin-top:3px;font:600 12.5px/1.2 var(--sans);color:var(--mute)}
.tdk-t small i{width:7px;height:7px;border-radius:50%;background:#22c55e;animation:tdalive 1.8s infinite}
.tdk-cd{display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border-radius:10px;background:color-mix(in srgb,var(--ink) 5%,transparent);font:800 13px/1 ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--ink);font-variant-numeric:tabular-nums}.tdk-cd .ico{width:14px;height:14px;color:var(--mute)}
.tdk-b{display:grid;grid-template-columns:auto minmax(0,1fr);gap:18px;align-items:center}
.tdk .tdk-b{grid-template-columns:minmax(0,1fr) 232px;gap:12px}
.tdk .tdk-tx{order:-1}
.tdk-vis{position:relative;width:232px;height:164px}
.tdk-q{position:absolute;right:2px;top:14px;width:148px;padding:10px 10px 9px;border-radius:14px;background:var(--panel);border:1px solid color-mix(in srgb,var(--ink) 10%,transparent);box-shadow:0 18px 30px -20px rgba(120,80,10,.55),0 2px 0 color-mix(in srgb,var(--ink) 5%,transparent);transform:rotate(3deg);display:grid;gap:5px;box-sizing:border-box}
.tdk-qk{display:flex;align-items:center;gap:7px;font:800 8.5px/1 var(--sans);letter-spacing:.08em;text-transform:uppercase;color:#b7791f}
.tdk-qk i{flex:1;height:4px;border-radius:4px;background:color-mix(in srgb,#f7c948 25%,transparent);overflow:hidden}.tdk-qk i b{display:block;width:62%;height:100%;border-radius:4px;background:linear-gradient(90deg,#f7c948,#d18e06)}
.tdk-qf{font:800 12px/1.2 var(--sans);color:var(--ink);letter-spacing:-.01em;margin-bottom:1px}
.tdk-qa{position:relative;display:flex;align-items:center;gap:6px;height:21px;padding:0 6px;border-radius:7px;background:color-mix(in srgb,var(--ink) 4.5%,transparent);font:650 9.5px/1 var(--sans);color:var(--ink)}
.tdk-qa em{font-style:normal;display:grid;place-items:center;width:13px;height:13px;border-radius:4px;background:var(--panel);font:800 8px/1 var(--sans);color:var(--mute);flex:none}
.tdk-qa.ok{background:#dcfce7;color:#166534}.tdk-qa.ok em{color:#16a34a}
.tdk-qa.nein{background:#fee2e2;color:#991b1b}.tdk-qa.nein em{color:#dc2626}
.tdk-qd{position:absolute;right:-7px;top:50%;display:grid;place-items:center;width:22px;height:22px;margin-top:-11px;border-radius:50%;overflow:hidden;background:var(--panel);border:2px solid #dc2626;box-shadow:0 4px 8px -4px rgba(0,0,0,.4)}
.tdk-qd img{width:120%;height:120%;object-fit:cover;object-position:50% 20%}
.tdk-qd.du{width:auto;padding:0 6px;border-radius:999px;border-color:#16a34a;background:#16a34a;color:#fff;font:800 8.5px/1 var(--sans)}
.tdk .tdk-vs{position:absolute;left:0;top:0;bottom:0;z-index:2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0}
.tdk .tdk-f,.tdk .tdk-f.op{width:80px;height:80px}.tdk .tdk-f.op{order:-1}.tdk .tdk-vs > .tdk-f:not(.op){order:1}
.tdk .tdk-v{width:28px;height:28px;margin:-10px 0;z-index:2;font-size:9.5px;box-shadow:0 0 0 3px var(--panel)}
.tdk-erg{position:absolute;right:0;bottom:0;z-index:3;padding:5px 9px;border-radius:999px;font:800 10.5px/1 var(--sans);color:#fff;background:#16a34a;transform:rotate(-6deg);box-shadow:0 6px 12px -6px rgba(0,0,0,.4)}.tdk-erg.n{background:#64748b}
.tdk-vs{display:flex;align-items:flex-end;gap:2px}
.tdk-f{position:relative;width:100px;height:100px}.tdk-f.op{width:100px;height:100px}
.tdk-f > div{width:100%;height:100%}
.tdk-v{display:grid;place-items:center;width:38px;height:38px;margin:0 -4px 20px;border-radius:50%;background:var(--ink);color:var(--panel);font:900 13px/1 var(--sans);z-index:2;box-shadow:0 0 0 4px var(--panel)}
.tdk-tx{display:grid;gap:8px;justify-items:start;min-width:0}
.tdk-h{margin:0;font:850 19px/1.15 var(--sans);letter-spacing:-.025em;color:var(--ink);text-wrap:balance}
.tdk-pz{display:flex;align-items:center;gap:10px;margin-right:52px;padding:8px 10px 8px 8px;border-radius:14px;background:color-mix(in srgb,var(--ink) 3.5%,var(--panel));border:1px solid color-mix(in srgb,var(--ink) 7%,transparent)}
.tdk-pz > svg{width:34px;height:34px;flex:none}
.tdk-pzt{display:grid;gap:1px;min-width:0}.tdk-pzt b{font:800 13px/1.2 var(--sans);color:var(--ink)}.tdk-pzt small{font:600 11.5px/1.25 var(--sans);color:var(--mute)}
.tdk-acc{display:flex;margin-left:auto;padding-left:6px}.tdk-acc i{display:grid;place-items:center;width:30px;height:30px;margin-left:-8px;border-radius:50%;background:var(--panel);border:1.5px solid color-mix(in srgb,#d18e06 35%,var(--line));box-shadow:0 4px 10px -6px rgba(0,0,0,.3)}.tdk-acc img{width:22px;height:22px;object-fit:contain}
.tdk-go{display:inline-flex;align-items:center;gap:7px;height:42px;padding:0 18px;border-radius:13px;background:var(--ink);color:var(--panel);font:750 14px/1 var(--sans);box-shadow:0 10px 20px -12px rgba(15,23,42,.7)}.tdk-go .ico{width:15px;height:15px}
.tdk-bt{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.tdk-fr{display:inline-flex;align-items:center;height:42px;padding:0 16px;border-radius:13px;box-sizing:border-box;font:750 14px/1 var(--sans);text-decoration:none;color:#9a6704;background:var(--panel);border:1.5px solid color-mix(in srgb,#d18e06 40%,transparent)}
.tdk-fr:hover{background:color-mix(in srgb,#f7c948 12%,var(--panel))}
.tdk .tdk-go{background:linear-gradient(135deg,#f2b733,#c98a06);color:#fff;text-decoration:none;white-space:nowrap;box-shadow:0 10px 20px -12px #c98a06}.tdk .tdk-go:hover{filter:brightness(1.06)}.tdk .tdk-fr{white-space:nowrap}
.tdk-go.ghost{background:color-mix(in srgb,var(--ink) 7%,transparent);color:var(--ink);box-shadow:none}
.tdk-pf{position:absolute;right:15px;bottom:15px;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:#d18e06;color:#fff;box-shadow:0 8px 16px -8px #d18e06}.tdk-pf .ico{width:17px;height:17px}
@media (max-width:520px){.tdk-b,.tdk .tdk-b{grid-template-columns:1fr;padding-right:0}.tdk .tdk-tx{order:0;padding-right:50px}.tdk-vis{justify-self:center}}
@media (prefers-reduced-motion:reduce){.tdk *{animation:none!important}}
`,ge=!1;function Be(){if(qt(),!ge){ge=!0;let m=document.createElement("style");m.textContent=Ee,document.head.appendChild(m)}let a=Et(),o=t("div"),i=t("div"),s=t("span"),l=t("section",{class:"tdk",role:"button",tabindex:"0","aria-label":e(`Tagesduell gegen ${a.n}`,`Daily duel vs ${a.n}`)}),x=null,g=null,n=()=>{let m=new Date,d=new Date(m);d.setHours(24,0,0,0);let u=Math.max(0,Math.floor((d-m)/1e3));return[u/3600|0,(u/60|0)%60,u%60].map(y=>String(y).padStart(2,"0")).join(":")},f=()=>{let m=Vt(),d=Ot(),u=N(),y=x?x.losCount():0,M=u&&u.erg==="s",L=u&&u.erg==="n";s.textContent=n(),l.replaceChildren(t("div",{class:"tdk-top"},t("span",{class:"tdk-sq",html:Nt}),t("span",{class:"tdk-t"},t("b",{},e("Tagesduell","Daily duel")),t("small",{},t("i"),e("3 Runden \xB7 Sieg = 1 Dreh","3 rounds \xB7 win = 1 spin"))),t("span",{class:"tdk-cd",title:e("Neuer Gegner in","New opponent in")},t("span",{html:$("clock")}),s)),t("div",{class:"tdk-b"},De(a,o,i,d?M?"s":L?"n":"":""),t("div",{class:"tdk-tx"},t("h3",{class:"tdk-h"},d?M?e(`${a.n} geschlagen!`,`You beat ${a.n}!`):L?e(`Knapp verloren gegen ${a.n}`,`Lost to ${a.n}`):a.n:e(`${a.n} fordert dich heraus!`,`${a.n} challenges you!`)),d&&!(M&&y)?t("div",{class:"tdk-bt"},t("a",{class:"tdk-go",href:"#/app/duell/freund",onclick:C=>{C.stopPropagation(),V("Heute","Tagesduell kompakt: Partie starten")},onkeydown:C=>C.stopPropagation()},e("Partie starten","Start a game"),t("span",{html:$("right")})),t("span",{class:"tdk-fr"},e("Ergebnis","Result"))):t("div",{class:"tdk-bt"},t("span",{class:"tdk-go"},d?e("Am Automaten drehen","Spin the machine"):m?e("Weiterspielen","Continue"):e("Duell annehmen","Accept duel"),t("span",{html:$("right")})),t("a",{class:"tdk-fr",href:"#/app/duell/freund",onclick:C=>{C.stopPropagation(),V("Heute","Tagesduell kompakt: Kommilitonen")},onkeydown:C=>C.stopPropagation()},e("Kommilitonen","Classmates"))))),t("span",{class:"tdk-pz",html:It+`<span class="tdk-pzt"><b>${d?M?y?e("Dein Dreh wartet!","Your spin is ready!"):e("Gewonnen \u2013 Dreh genutzt","Won \u2013 spin used"):e("Morgen neuer Herausforderer","New challenger tomorrow"):e("Sieg = 1 Dreh am Automaten","Win = 1 spin on the slot machine")}</b><small>${e("Gewinn Accessoires f\xFCr deinen Max","Win accessories for your Max")}</small></span><span class="tdk-acc" aria-hidden="true">${["krone","g-sonne","cap"].map(C=>`<i><img src="/tutor/img/wd/${C}.webp" alt="" loading="lazy" decoding="async"></i>`).join("")}</span>`}),t("span",{class:"tdk-pf","aria-hidden":"true",html:$("right")})),g&&g.set&&g.set(d?L?"happy":M?"sad":"smug":"smug")},h=()=>{let m=N();if(m&&m.fertig&&m.erg==="s"&&x&&x.losCount())return x.openAutomat();V("Heute","Tagesduell kompakt"),Tt()};try{new ResizeObserver(([m])=>{let d=m.contentRect.width,u=m.contentRect.height;if(!d||!u||!l.closest(".h5-rechts"))return;let y=u>240,M=Math.max(.72,Math.min(1.3,(u-66)/150,(d-50-12-(y?200:268))/232));l.style.setProperty("--z",M.toFixed(3)),l.classList.toggle("hoch",y)}).observe(l)}catch{}l.addEventListener("click",h),l.addEventListener("keydown",m=>{(m.key==="Enter"||m.key===" ")&&(m.preventDefault(),h())}),import("./c-NYAZ2GA5.js").then(m=>{g=m.crewFace(i,a.id,{hoverEl:l}),f()}).catch(()=>{}),St().then(m=>{try{ht(o,m,{follow:!0})}catch{}}).catch(()=>{}),import("./c-CYJYLSPY.js").then(m=>{x=m,f()}).catch(()=>{});let w=()=>{l.isConnected?f():(removeEventListener("bm:tdu",w),removeEventListener("bm:los",w))};addEventListener("bm:tdu",w),addEventListener("bm:los",w);let T=setInterval(()=>{if(!l.isConnected){l.dataset.da&&clearInterval(T);return}l.dataset.da="1",!document.hidden&&!document.documentElement.classList.contains("is-scr")&&(s.textContent=n())},1e3);return f(),l}function Tt(){let a=()=>{s.classList.remove("on"),setTimeout(()=>s.remove(),250),removeEventListener("keydown",o),import("./c-ONTI57CR.js").then(l=>l.stop()).catch(()=>{})},o=l=>{l.key==="Escape"&&a()},i=t("div",{class:"h5-mod hs td-mod",role:"dialog","aria-modal":"true","aria-label":e("Tagesduell","Daily duel")},t("button",{class:"h5-x",type:"button","aria-label":e("Schlie\xDFen","Close"),html:$("x"),onclick:a}),Ce()),s=t("div",{class:"h5-bg",onclick:l=>{l.target===s&&a()}},i);document.body.appendChild(s),addEventListener("keydown",o),requestAnimationFrame(()=>s.classList.add("on")),V("Tagesduell ge\xF6ffnet","")}var Pe=Tt;export{Ht as a,It as b,Et as c,Ot as d,Vt as e,Ce as f,We as g,He as h,Be as i,Tt as j,Pe as k};
