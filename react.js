/* Project reactions: only the numbers. No names, no sign-in.
   The totals live in Abacus, a free public counter; it gets a random site code and the project name, nothing about the visitor.
   Its counters can only go up, so a reaction taken back is counted in a second counter (".off") and subtracted. */
window.Reacts=(()=>{
const LOCAL=/^(localhost|127\.0\.0\.1|)$/.test(location.hostname)||new URLSearchParams(location.search).has("preview");
const API="https://abacus.jasoncameron.dev/",NS="pf-8079645db1384f48"+(LOCAL?"-test":"");/* trying things out never changes the real numbers */
const KINDS=["heart","fire","star","wow"],WORD={heart:"love",fire:"fire",star:"star",wow:"wow"};
const slug=t=>{const s=String(t).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,50);if(s)return s;let h=7;for(const c of String(t))h=(h*31+c.codePointAt(0))>>>0;return"p"+h};
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e},icon=k=>{const s=el("span","ri");s.innerHTML=ICON[k];return s};
const T=LOCAL?"Test":"",read=k=>{try{return JSON.parse(localStorage.getItem(k+T))||{}}catch(e){return{}}},store=(k,v)=>{try{localStorage.setItem(k+T,JSON.stringify(v))}catch(e){}};
const mine=read("reacted"),saved=read("reactNums"),num=saved.num||{},when=saved.when||{};/* the last known numbers show at once, then refresh */
const remember=()=>store("reactNums",{num,when});

/* the counter allows 30 calls in 10 seconds: clicks go first, then the open project, then the cards. Shared by every tab and reload. */
const line=[[],[],[],[]],LIMIT=[29,26,21,21];let timer=0;
const pump=()=>{clearTimeout(timer);const t=Date.now(),was=read("reactSent");let sent=(Array.isArray(was)?was:[]).filter(x=>t-x<10500&&x<=t);const n0=sent.length;
 for(let p=0;p<4;p++)while(line[p].length&&sent.length<LIMIT[p]){sent.push(t);line[p].shift()()}
 if(sent.length!==n0)store("reactSent",sent);if(line.some(l=>l.length))timer=setTimeout(pump,400)};
/* a number that could not be read is asked for again, up to 3 times; a click is never sent twice */
const call=(what,key,p,left=what==="get"?3:0)=>new Promise((ok,no)=>{line[p].push(async()=>{try{const r=await fetch(API+what+"/"+NS+"/"+key,{cache:"no-store",credentials:"omit",referrerPolicy:"no-referrer"});if(r.status===404&&what==="get")return ok(0);if(!r.ok)throw Error("counter "+r.status);ok(+(await r.json()).value||0)}catch(e){if(left)setTimeout(()=>call(what,key,p,left-1).then(ok,no),(4-left)*2500);else no(e)}});pump()});
const net=async(id,p)=>{const a=await call("get",id,p);return a?Math.max(0,a-await call("get",id+".off",Math.min(p,2))):0};
const fresh=(k,ms)=>Date.now()-(when[k]||0)<ms;
const kinds=async(s,p)=>{const ns=await Promise.all(KINDS.map(k=>net(s+"."+k,p)));if(busy[s])return;KINDS.forEach((k,i)=>num[s+"."+k]=ns[i]);when[s]=Date.now();remember()};

/* ---------- inside a project ---------- */
let box=null,title="";const busy={};
const draw=()=>{if(!box||!box.isConnected)return;box.querySelectorAll("[data-react]").forEach(b=>{const k=b.dataset.react,id=slug(title)+"."+k,n=num[id];b.replaceChildren(icon(k));
 if(n!==undefined)b.append(el("b","",n.toLocaleString("en")));
 b.setAttribute("aria-pressed",!!mine[id]);b.title=mine[id]?"Click again to take it back":"";b.setAttribute("aria-label",`React with ${WORD[k]}${n!==undefined?`, ${n} so far`:""}`)})};
const say=t=>{const m=box&&box.querySelector(".rmsg");if(m)m.textContent=t||""};
const mount=(root,g)=>{box=root;title=g.title;draw();detail();const s=slug(title);if(fresh(s,20000))return;kinds(s,1).then(()=>{if(title===g.title)draw();cards()}).catch(()=>{})};
const click=async k=>{const s=slug(title),id=s+"."+k,b0=box;if(busy[s])return;busy[s]=1;const was=!!mine[id],a=num[id],t=num[s+".all"],d=was?-1:1,off=was?".off":"";
 if(was)delete mine[id];else mine[id]=1;if(a!==undefined)num[id]=Math.max(0,a+d);if(t!==undefined)num[s+".all"]=Math.max(0,t+d);draw();cards();say("");
 try{await call("hit",id+off,0);store("reacted",mine);if(box===b0)say(was?"Reaction taken back.":"Thanks for the reaction! Click again to take it back.");
  const all=()=>call("hit",s+".all"+off,0);all().catch(()=>setTimeout(()=>all().catch(()=>{}),3000));remember()}
 catch(e){if(was)mine[id]=1;else delete mine[id];num[id]=a;num[s+".all"]=t;if(a===undefined)delete num[id];if(t===undefined)delete num[s+".all"];draw();cards();if(box===b0)say("That could not be saved. Please try again.")}
 finally{delete busy[s]}};
const html=()=>`<div class="reacts"><div class="react" role="group" aria-label="React to this project">${KINDS.map(k=>`<button type="button" data-react="${k}"></button>`).join("")}</div><p class="rmsg" role="status"></p></div>`;

/* ---------- on the project cards ---------- */
let list=[];
/* the more reactions, the stronger the aura: 1st Conqueror's Haki, 2nd diamond, 3rd golden, 4th to 6th silver */
const TIERS=["haki","diamond","golden","silver","silver","silver"],TAG={haki:"Conqueror",diamond:"Diamond",golden:"Golden",silver:"Silver"};
const cards=()=>{const tot=c=>num[c.s+".all"]||0,known=list.length&&list.every(c=>num[c.s+".all"]!==undefined);
 if(known)[...list].sort((a,b)=>tot(b)-tot(a)).forEach((c,i)=>c.tier=tot(c)?TIERS[i]:undefined);
 for(const c of list){const n=num[c.s+".all"],f=c.e.querySelector(".ftext"),p=c.e.querySelector(".pic");let b=c.e.querySelector(".rtotal"),w=c.e.querySelector(".rbest");
  /* always all four, a 0 too; the number waits until it is known */
  if(!b){b=el("span","rtotal");(p||f).append(b)}
  b.replaceChildren(...KINDS.map(k=>{const v=n===0?0:num[c.s+"."+k],x=el("span","rk"+(v?"":" none"));x.append(icon(k));if(v!==undefined)x.append(el("b","",v.toLocaleString("en")));return x}));
  if(!c.tier){w&&w.remove();continue}
  if(!w){w=el("span","rbest");f?f.prepend(w):p.append(w)}if(w.dataset.t!==c.tier){w.dataset.t=c.tier;w.className="rbest t-"+c.tier;w.replaceChildren(el("b","",TAG[c.tier]))}}
 if(known&&window.Aura)Aura.set(list.filter(c=>c.tier).map(c=>[c.e,c.tier]));detail()};
/* an open project wears its aura and name too, with one soft sound */
let heard="";const detail=()=>{if(!box||!box.isConnected)return;const q=box.closest("dialog"),c=list.find(c=>c.s===slug(title)),t=c&&c.tier||"",h=q.querySelector("h2");let w=q.querySelector(".qtier");
 if(!t)w&&w.remove();else{if(!w){w=el("span");h.before(w)}w.className="qtier rbest t-"+t;w.replaceChildren(el("b","",TAG[t]))}
 window.Aura&&Aura.around(q,t);const k=title+"|"+t;if(k!==heard){heard=k;window.Sound&&Sound.aura(t)}};
const unmount=()=>{box=null;heard="";window.Aura&&Aura.around(null);window.Sound&&Sound.aura("")};
const load=c=>{if(c.asked)return;c.asked=1;const a=c.s+".all";if(fresh(a,300000))return;
 net(a,3).then(async n=>{if(busy[c.s])return;const sum=KINDS.reduce((x,k)=>x+(num[c.s+"."+k]||0),0);num[a]=n;when[a]=Date.now();remember();cards();if(n&&n!==sum){await kinds(c.s,2);cards()}}).catch(()=>{c.asked=0})};
/* starts when the projects come near, the ones on screen first */
const showcase=()=>{list=[...document.querySelectorAll("#worlds [data-title]")].map(e=>({e,s:slug(e.dataset.title)}));cards();let rest=0;
 const io=new IntersectionObserver(es=>{es.forEach(x=>{if(x.isIntersecting){load(list.find(c=>c.e===x.target));io.unobserve(x.target);if(!rest)rest=setTimeout(()=>list.forEach(load),1500)}})},{rootMargin:"500px"});list.forEach(c=>io.observe(c.e))};
return{mount,unmount,click,html,showcase};
})();
