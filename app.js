(async()=>{
const $=s=>document.querySelector(s),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const link=u=>/^https?:\/\//i.test(u||"")?u:"";
const calm=window.CALM;
const HANDY=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1);
/* 01850… becomes 8801850…, the form WhatsApp needs */
const waNum=p=>{let n=String(p||"").replace(/[^\d+]/g,"");if(n[0]==="+")n=n.slice(1);else if(n.startsWith("00"))n=n.slice(2);else if(n[0]==="0")n="880"+n.slice(1);return n.replace(/\D/g,"")};
/* a Google Drive file link becomes its download link */
const dl=u=>{const m=/^https:\/\/drive\.google\.com\/(?:file\/d\/([\w-]+)|(?:open|uc)\?(?:.*&)?id=([\w-]+))/.exec(u||"");return m?"https://drive.google.com/uc?export=download&id="+(m[1]||m[2]):link(u)};
const ENGINES=window.ENGINES=[
 {id:"unity",name:"Unity",color:"#26345c",line:"Mobile, AR and 3D games."},
 {id:"roblox",name:"Roblox",color:"#b81d1b",line:"Experiences for players to jump into together."},
 {id:"godot",name:"Godot",color:"#1d5c99",line:"This world is open for its first quest."},
 {id:"cocos",name:"Cocos",color:"#08776d",line:"This world is open for its first quest."}];
let D=window.PORTFOLIO;
if(new URLSearchParams(location.search).has("preview")){try{const d=await Store.get("kv","content");if(d){D=d;$("#draftbar").hidden=false;
  const fix=async o=>{for(const k in o){if(o[k]&&typeof o[k]=="object")await fix(o[k]);else if(typeof o[k]=="string"&&o[k].startsWith("draft:"))o[k]=await Store.url(o[k])}};await fix(D)}}catch(e){console.warn("Draft could not be loaded",e)}}
const vis=a=>(a||[]).filter(x=>!x.hidden),P=D.profile,games=vis(D.projects);

/* hero, about, contact */
$("#logo").innerHTML=Rig.svg("suit","happy").replace(/viewBox="[^"]+"/,'viewBox="50 50 122 128"').replace(/<g class="cr">.*?<\/g>/,"")+`<span>${esc(P.name.replace(/^Md\.?\s*/i,""))}</span>`;$("#logo").setAttribute("aria-label",P.name+", home");
let li=0;$("#name").setAttribute("aria-label",P.name);$("#name").innerHTML=P.name.split(" ").map(w=>`<span aria-hidden="true">${[...w].map(c=>`<i style="--i:${li++}">${esc(c)}</i>`).join("")}</span>`).join(" ");
$("#hcoins").innerHTML=ICON.coin+"<b></b>";$("#hquests").innerHTML=ICON.trophy+"<b></b>";$("#hsound").innerHTML=ICON.sound;$("#hnight").innerHTML=ICON.moon;$("#hmotion").innerHTML=`<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" stroke="#1a1626" stroke-width="2" stroke-linejoin="round">${calm?'<path d="M7 4l13 8-13 8z" fill="#57e06c"/>':'<path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="#ffd23f"/>'}</svg>`;$("#hmotion").setAttribute("aria-label",$("#hmotion").title=calm?"Turn animations on":"Turn animations off");$("#hmotion").onclick=()=>setMotion(calm);$("#status").textContent=P.status;
$("#lead").textContent=`${P.role}. Four engines, ${games.length} games. Pick a world and fly in.`;
$("#bio").textContent=P.bio;$("#photo").src=P.photo;$("#photo").alt="Portrait of "+P.name;
const now=vis(D.experience).find(x=>/present/i.test(x.dates||""));
$("#facts").innerHTML=[["Now",now&&`${now.title} at ${now.place}`],["Based in",P.location],["Works in",ENGINES.map(e=>e.name).join(", ")]].filter(x=>x[1]).map(([a,b])=>`<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join("");
$("#avail").textContent=P.status+".";$("#mail").textContent=P.email;{const m=$("#mail"),gm="https://mail.google.com/mail/?view=cm&fs=1&to="+encodeURIComponent(P.email)+"&su="+encodeURIComponent("Hello from your portfolio");
/* phones open their mail app (Gmail when it is the mail app), computers open Gmail in a new tab */
if(HANDY)m.href="mailto:"+P.email;else{m.href=gm;m.target="_blank";m.rel="noopener"}m.title="Write me an email"}
$("#social").innerHTML=[["LinkedIn",P.linkedin],["GitHub",P.github],["Instagram",P.instagram],["Facebook",P.facebook]].filter(x=>link(x[1])).map(([n,u])=>`<a class="btn blue" href="${esc(u)}" target="_blank" rel="noopener">${n}</a>`).join("")+(P.phone&&P.showPhone?`<a class="btn wa" href="https://wa.me/${waNum(P.phone)}?text=${encodeURIComponent("Hi "+P.name+", I saw your portfolio.")}" target="_blank" rel="noopener" title="Chat with me on WhatsApp"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M12 2.5a9.4 9.4 0 0 0-8 14.3L2.7 21.4l4.7-1.2A9.4 9.4 0 1 0 12 2.500z" fill="#fff" stroke="#1a1626" stroke-width="1.800" stroke-linejoin="round"/><path d="M8.300 7.200c-1.600 1.700.2 4.900 2.500 6.700 2.200 1.700 4.600 2.500 5.700.9.500-.8.300-1.300-.3-1.600l-1.500-.8c-.5-.2-.8 0-1.200.6-.3.400-.6.300-1.100 0-1-.6-1.700-1.300-2.200-2.200-.2-.4 0-.6.200-.9.400-.4.400-.7.200-1.100l-.7-1.500c-.3-.6-.9-.7-1.600-.1z" fill="#1a1626"/></svg><span>WhatsApp ${esc(P.phone)}</span></a>`:"");
$("#foot").textContent=`© ${new Date().getFullYear()} ${P.name}`;

/* worlds */
const WHO={unity:["knight","For the pixels!"],roblox:["racer","Beep beep!"],godot:["builder","Almost done. Probably."],cocos:["beach","Coconut break?"]},INK={unity:["#bfe0ff",.17],roblox:["#ffd0a0",.19],godot:["#bfe4ff",.17],cocos:["#c8fff4",.17]},CX={unity:52,roblox:46,godot:82,cocos:5};
const count=id=>games.filter(g=>g.engine===id).length,games_=n=>n?`${n} game${n>1?"s":""}`:"Coming soon";
$("#labels").innerHTML=ENGINES.map(e=>`<button data-world="${e.id}"><b>${e.name}</b><span>${games_(count(e.id))}</span></button>`).join("");
const pic=g=>g.cover?`<img src="${esc(g.cover)}" alt="" loading="lazy">`:ART(g.art);
const phone=(m,cls,set)=>m?`<div class="phone ${cls}"${set?` data-im="${set.map(x=>esc(x.src)).join("|")}"`:""}>${m.type==="video"?`<video src="${esc(m.src)}" muted loop playsinline preload="metadata"></video>`:`<img src="${esc(m.src)}" alt="" loading="lazy">`}</div>`:"";
const feature=g=>{const v=(g.media||[]).find(m=>m.type==="video"),im=(g.media||[]).filter(m=>m.type==="image");const main=v||im.shift();
 return `<article data-title="${esc(g.title)}" class="feature ${g.title.toLowerCase().replace(/\W+/g,"")}"><div class="phones">${/sudo/i.test(g.title)?[..."592738416"].map((n,i)=>`<i class="fl" style="--i:${i}">${n}</i>`).join(""):[0,1,2,3,4,5,6].map(i=>`<i class="fl ic" style="--i:${i}">${ICON[["heart","star","fire","coin"][i%4]]||""}</i>`).join("")}${phone(im[1]||im[0],"l",im[1]?im.filter((_,i)=>i%2===1):null)}${phone(im[1]?im[2]||im[0]:null,"r",im.filter((_,i)=>i%2===0&&i).concat(im[0]))}${phone(main,"m")}</div><div class="ftext"><h3>${esc(g.title)}</h3><p>${esc(g.description)}</p><button class="btn" data-quest="${games.indexOf(g)}">Open ${esc(g.title)}</button></div></article>`};
const tile=g=>`<button class="tile" data-title="${esc(g.title)}" data-quest="${games.indexOf(g)}"><span class="pic">${pic(g)}</span><span class="cap"><b>${esc(g.title)}</b><span>${esc(g.tag||"View project")}</span></span></button>`;
$("#worlds").innerHTML=ENGINES.map(e=>{const gs=games.filter(g=>g.engine===e.id),big=g=>g.featured&&(g.media||[]).length,runs=[];
 /* same order as in the admin panel: big projects stand alone, small ones next to each other share a grid */
 gs.forEach(g=>{if(big(g))runs.push(g);else{const l=runs[runs.length-1];Array.isArray(l)?l.push(g):runs.push([g])}});
 return `<section class="world ${e.id} ${gs.length?"":"empty"}" id="${e.id}" data-fx="${e.id}" data-ink="${INK[e.id][0]}" data-dim="${INK[e.id][1]}"><button class="coin" style="left:${CX[e.id]}%;--x:${CX[e.id]}%;top:${gs.length?"90px":"38%"}" aria-label="Coin"></button>${gs.length?`<button class="coin" style="left:${e.id==="unity"?94:1}%;--x:${e.id==="unity"?94:1}%;bottom:1%" aria-label="Coin"></button>`:""}<div class="whead"><div><div class="hrow"><button class="bud" data-who="${WHO[e.id][0]}" data-say="${WHO[e.id][1]}" aria-label="Mini Samirul in the ${e.name} world"></button><h2>${e.name}</h2></div><p>${gs.length?`${games_(gs.length)}.${/open for/.test(e.line)?"":" "+e.line}`:e.line}</p>${gs.length?"":`<a class="btn" href="#contact">Start one with me</a>`}</div><canvas class="isle" data-isle="${e.id}" width="900" height="720" role="img" aria-label="Floating ${e.name} island, drag to spin"></canvas></div>${runs.map(r=>Array.isArray(r)?`<div class="tiles n${r.length%3}">${r.map(tile).join("")}</div>`:feature(r)).join("")}</section>`}).join("");

Reacts.showcase();
/* fly-in, used by the 3D scene when it is running */
const go=id=>{const el=document.getElementById(id);el.scrollIntoView({behavior:"instant",block:"start"});history.replaceState(null,"","#"+id)};
$("#labels").addEventListener("click",ev=>{const b=ev.target.closest("[data-world]");if(b)choose(b.dataset.world)});
let busy=false;
/* choosing an island makes it big; Enter flies inside */
const pk=$("#pick"),choose=window.chooseWorld=id=>{if(busy)return;if(calm||!window.pickTo)return enter(id);const e=ENGINES.find(x=>x.id===id),n=count(id);window.guideHush&&guideHush();scrollTo({top:0});pickTo(id);document.body.classList.add("picked");FX.sfx("jump");pk.hidden=false;pk.style.setProperty("--c",e.color);
 pk.innerHTML=`<h2>${e.name}</h2><p>${n?games.filter(g=>g.engine===id).map(g=>esc(g.title)).join(", "):e.line}</p><div class="row"><button class="btn" data-in>Enter ${e.name}</button><button class="btn small blue" data-next>Next island</button><button class="btn small plain" data-out>Back</button></div>`;pk.querySelector("[data-in]").focus({preventScroll:true});
 pk.onclick=v=>{if(v.target.closest("[data-in]"))enter(id);if(v.target.closest("[data-next]"))choose(ENGINES[(ENGINES.indexOf(e)+1)%4].id);if(v.target.closest("[data-out]"))unchoose()}},
unchoose=window.unchoose=()=>{if(pk.hidden)return;pk.hidden=true;document.body.classList.remove("picked");window.pickTo&&pickTo(null)};
addEventListener("keydown",e=>{if(e.key==="Escape"&&!document.querySelector("dialog[open]"))unchoose()});
const enter=window.enterWorld=id=>{if(busy)return;const e=ENGINES.find(x=>x.id===id);if(calm||!window.flyTo){go(id);return}
 busy=true;flyTo(id);FX.sfx("fly");guideAct("flip","wow",1100);const w=$("#wipe");w.style.background=e.color;setTimeout(()=>w.className="in",520);setTimeout(()=>{unchoose();go(id);window.flyReset&&flyReset();w.className="out";setTimeout(()=>{w.className="";busy=false},520)},1080)};

/* journey */
const ex=vis(D.experience).slice().reverse();
$("#experience").innerHTML=ex.map((x,i)=>`<li style="--i:${i}"><button class="bud" data-who="${["grad","gamer","suit","knight"][i%4]}" data-say="${esc(x.place)}" aria-label="Mini Samirul at ${esc(x.place)}"></button><div><span>${esc(x.dates)}</span><b>${esc(x.title)}</b><p>${esc(x.place)}</p></div></li>`).join("");
$("#education").innerHTML=vis(D.education).map(x=>`<p><b>${esc(x.title)}</b>${esc(x.place)}<br>${esc(x.dates)}</p>`).join("");
$("#skills").innerHTML=vis(D.skills).map(x=>`<div class="bag"><b>${esc(x.title)}</b><div class="slots">${String(x.description||"").split(",").filter(s=>s.trim()).map(s=>`<span class="slot">${esc(s.trim())}</span>`).join("")}</div></div>`).join("");
$("#awards").innerHTML=vis(D.awards).map(x=>`<p><b>${esc(x.title)}</b>${esc(x.description)}</p>`).join("");
for(const k of["languages","interests"])$("#"+k).textContent=vis(D[k]).map(x=>x.title).join(", ");

/* project window */
const q=$("#quest");let cur=0;
const apk=g=>g.apk?{url:g.apk,file:g.title.replace(/[^\w-]+/g,"-").replace(/^-+|-+$/g,"")||"game",size:g.apkSize}:dl(g.apkUrl)?{url:dl(g.apkUrl)}:null;
/* nothing downloads until the visitor says yes */
const askApk=g=>{const a=apk(g),d=$("#ask"),mb=a.size?(a.size/1048576).toFixed(a.size<10485760?1:0)+" MB":"";let from="";if(!a.file)from=new URL(a.url).hostname.replace(/^www\./,"");
 d.innerHTML=`<h2 id="askt">Download ${esc(g.title)}?</h2><p>This is the game's APK file${mb?`, ${mb}`:""}${from?`. It opens from ${esc(from)}`:""}.</p><p>${/Android/i.test(navigator.userAgent)?"After the download, your phone may ask you to allow the install.":"APK games run on Android phones and tablets only."}</p><div class="row"><a class="btn green" data-yes href="${esc(a.url)}" ${a.file?`download="${esc(a.file)}.apk"`:'target="_blank" rel="noopener"'}>Yes, download</a><button class="btn plain" data-no>Not now</button></div>`;d.showModal();FX.sfx("pop")};
$("#ask").addEventListener("click",ev=>{const d=$("#ask");if(ev.target===d||ev.target.closest("[data-no]"))d.close();else if(ev.target.closest("[data-yes]"))setTimeout(()=>d.close(),50)});
function show(i){cur=(i+games.length)%games.length;const g=games[cur],e=ENGINES.find(x=>x.id===g.engine)||ENGINES[0],m=g.media||[];
 const ls=[["Source code",g.github],["Watch demo",g.video],...(g.links||[]).map(l=>[l.label,l.url])].filter(l=>link(l[1]));
 if(q.open)guideOut();q.innerHTML=`<div class="qbar"><span>${e.name}</span><button data-go="-1">Previous</button><button data-go="1">Next</button><button data-close>Close</button></div><div class="qhead"><div class="qpic">${pic(g)}</div><div><h2 id="qt">${esc(g.title)}</h2>${g.tag?`<b>${esc(g.tag)}</b>`:""}<p>${esc(g.description||"More about this project is on its way.")}</p>${ls.length||apk(g)?`<div class="row">${apk(g)?`<button class="btn green" data-apk>Download APK</button>`:""}${ls.map(l=>`<a class="btn" href="${esc(l[1])}" target="_blank" rel="noopener">${esc(l[0]||"Open link")}</a>`).join("")}</div>`:""}${g.cover||m.length?"":`<p class="fine">Illustrated cover. Screenshots will follow.</p>`}${Reacts.html()}</div></div>${m.length?`<div class="shots">${m.map(x=>x.type==="video"?`<video src="${esc(x.src)}" controls playsinline preload="metadata"></video>`:`<img src="${esc(x.src)}" alt="${esc(g.title)} screenshot" loading="lazy">`).join("")}</div>`:""}`;
 if(!q.open)q.showModal();Reacts.mount(q.querySelector(".reacts"),g);guideIn(q);q.scrollTop=0;FX.sfx("pop");opened(g.title)}
document.addEventListener("click",ev=>{const b=ev.target.closest("[data-quest]");if(b)show(+b.dataset.quest);if(ev.target.closest("[data-print]"))print()});
q.addEventListener("click",ev=>{const g=ev.target.closest("[data-go]");if(g)show(cur+ +g.dataset.go);if(ev.target.closest("[data-apk]"))askApk(games[cur]);if(ev.target===q||ev.target.closest("[data-close]"))q.close()});
q.addEventListener("keydown",ev=>{if(/VIDEO|INPUT/.test(ev.target.tagName))return;if(ev.key==="ArrowRight")show(cur+1);if(ev.key==="ArrowLeft")show(cur-1)});
q.addEventListener("close",()=>{Reacts.unmount();guideOut();q.innerHTML=""});
const RE={heart:["bow","happy","heart"],fire:["dance","star","star"],star:["jump","star","star"],wow:["flip","wow","bit"]};
q.addEventListener("click",ev=>{const b=ev.target.closest("[data-react]");if(!b)return;const[m,x,k]=RE[b.dataset.react],r=b.getBoundingClientRect();FX.burst(r.left+r.width/2,r.top,{k,n:22,v:11,up:6,r:10});FX.sfx("coin");guideAct(m,x,1800);Reacts.click(b.dataset.react)});
/* cards lean towards the pointer */
if(!calm)document.querySelectorAll(".tile").forEach(t=>{t.addEventListener("pointermove",e=>{if(e.pointerType!=="mouse")return;const r=t.getBoundingClientRect();t.style.setProperty("--ry",((e.clientX-r.left)/r.width-.5)*16+"deg");t.style.setProperty("--rx",(.5-(e.clientY-r.top)/r.height)*12+"deg")});t.addEventListener("pointerleave",()=>{t.style.setProperty("--rx","0deg");t.style.setProperty("--ry","0deg")})});
/* blocky ground line where one section meets the next */
const EDGE={about:"#7fd0ff",unity:"#26345c",roblox:"#b81d1b",journey:"#141b45",arcade:"#ffcf33",contact:"#12151d"};
for(const id in EDGE){const s=document.getElementById(id);let d="M0 38",x=0,k=id.length*7;while(x<1600){k=(k*73+41)%101;d+=`V${k%4*9+2}H${x+=40}`}s.insertAdjacentHTML("afterbegin",`<svg class="edge" viewBox="0 0 1600 38" preserveAspectRatio="none" aria-hidden="true"><path d="${d}V38z" fill="${EDGE[id]}"/></svg>`)}

/* night city behind the contact section */
{let s="",x=-20,k=5;while(x<1600){k=(k*73+41)%101;const w=70+k%5*18,h=90+k*2.1;s+=`<rect x="${x}" y="${330-h}" width="${w}" height="${h}" fill="${k%2?"#0c0f16":"#151a26"}"/>`;for(let a=12;a<w-14;a+=20)for(let b=14;b<h-12;b+=24)if((a*b+k)%7<3)s+=`<rect class="${(a+b+k)%9===0?"bl":""}" x="${x+a}" y="${330-h+b}" width="9" height="12" fill="${(a+k)%3?"#ffc35c":"#6fc3ff"}"/>`;x+=w+4}$("#contact .city").innerHTML=`<svg viewBox="0 0 1600 330" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${s}</svg>`}

/* only play phone videos while they are on screen */
const io=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting&&!calm?e.target.play().catch(()=>{}):e.target.pause()),{threshold:.3});
document.querySelectorAll(".phone video").forEach(v=>io.observe(v));

/* one-page resume for print or PDF */
const item=x=>`<p><b>${esc(x.title)}</b>${[x.place,x.description,x.dates].filter(Boolean).map(esc).join("<br>")}</p>`;
$("#print").innerHTML=`<header><img src="${esc(P.photo)}" alt=""><div><h1>${esc(P.name)}</h1><h2>${esc(P.role)}</h2><p>${[P.email,P.showPhone&&P.phone,P.location].filter(Boolean).map(esc).join("  |  ")}<br>${[P.linkedin,P.github].filter(Boolean).map(esc).join("<br>")}</p></div></header><p class="pbio">${esc(P.bio)}</p><div class="pg"><div><h3>Skills</h3>${vis(D.skills).map(item).join("")}<h3>Education</h3>${vis(D.education).map(item).join("")}<h3>Achievements</h3>${vis(D.awards).map(item).join("")}<h3>Languages</h3><p>${vis(D.languages).map(x=>esc(x.title)).join(", ")}</p><h3>Interests</h3><p>${vis(D.interests).map(x=>esc(x.title)).join(", ")}</p></div><div><h3>Experience</h3>${vis(D.experience).map(item).join("")}${ENGINES.filter(e=>count(e.id)).map(e=>`<h3>${e.name} projects</h3><p>${games.filter(g=>g.engine===e.id).map(g=>`<b>${esc(g.title)}</b>${esc(g.tag||"")}`).join("")}</p>`).join("")}</div></div>`;
/* news strip: real facts first, then the weather */
const feat=games.filter(g=>g.featured),head=[[P.status,"#contact"],now&&[`${P.name} is building games at ${now.place}`,"#journey"],[`${games.length} games discovered across the floating islands`,"#worlds"],...feat.map(g=>[`${g.title} spotted: ${g.tag||"a new game"}`,"#"+g.engine]),...String(P.news||"").split("\n").filter(s=>s.trim()).map(s=>[s.trim(),"#home"]),["Weather: sunny","#home","wxn"],["Sport: developer scores again, keeper asks for a patch","#arcade"],["12 gold coins still missing, public asked to help","#home"]].filter(Boolean);
$("#news .run").innerHTML=[0,1].map(k=>`<span ${k?'aria-hidden="true"':""}>${head.map(h=>`<a class="${h[2]||""}" href="${h[1]}" ${k?'tabindex="-1"':""}>${esc(h[0])}</a>`).join("")}</span>`).join("");$("#news .run").style.animationDuration=head.map(h=>h[0]).join("").length*.13+"s";
const tickT=()=>$("#news time").textContent=new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});tickT();setInterval(tickT,10000);
window.SITE={bands:String(P.bands||"").split(",").map(s=>s.trim()).filter(Boolean),name:P.name,greeting:P.greeting,count};window.READY=true;dispatchEvent(new Event("site-ready"));
if(location.hash.length>1){const t=document.getElementById(location.hash.slice(1));t&&t.scrollIntoView()}
})();
