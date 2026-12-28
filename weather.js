/* Eight skies: each has its own view on the horizon, light and weather */
(()=>{const start=()=>{const $=s=>document.querySelector(s),hero=$("#home"),calm=window.CALM,K="#1a1626",TAU=Math.PI*2,rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
let sd=3;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;
/* blocky horizons, to match the block islands */
const ridge=(base,amp,c,step,cap,f=1)=>{let d=`M0 500`,caps="";const p=r()*9;for(let x=0;x<1600;x+=step){const y=base-Math.round((Math.sin(x/210*f+p)*.5+Math.sin(x/83*f+p*2)*.28+.6+r()*.12)*amp/14)*14;d+=`L${x} ${y}H${x+step}`;if(cap&&y<base-amp*.62)caps+=`<rect x="${x}" y="${y}" width="${step+.5}" height="${Math.min(60,(base-amp*.62-y)*.8+10)}" fill="${cap}"/>`}return`<path d="${d}V500z" fill="${c}"/>${caps}`};
const pines=(n,base,c,h)=>[...Array(n)].map((_,i)=>{const x=i*1600/n+r()*40,k=h*(.7+r()*.6);return`<path d="M${x} ${base}V${base-k}h8v${k}M${x-k*.2} ${base-k*.18}h${k*.4+8}l${-k*.1} ${-k*.28}h${k*.04}l${-k*.17-4} ${-k*.5}l${-k*.17-4} ${k*.5}h${k*.04}z" fill="${c}"/>`}).join("");
const city=(base,c,lit,n,H)=>{let s="";for(let i=0;i<n;i++){const w=1600/n,h=H*(.35+r()*.65),x=i*w;s+=`<rect x="${x}" y="${base-h}" width="${w+1}" height="${h+200}" fill="${c}"/>`;if(lit)for(let a=9;a<w-12;a+=17)for(let b=12;b<h;b+=20)if(r()>.5)s+=`<rect x="${x+a}" y="${base-h+b}" width="7" height="9" fill="${r()>.25?"#ffc35c":"#7cc4ff"}" ${r()>.93?'class="bl"':""}/>`}return s};
const sea=(a,b,c)=>`<rect y="330" width="1600" height="170" fill="${a}"/>${[0,1,2,3].map(i=>`<path class="wave" style="animation-duration:${5+i*1.6}s" d="M-80 ${352+i*36}${"q20 -14 40 0t40 0".repeat(23)}" fill="none" stroke="${i%2?b:c}" stroke-width="${4+i}" opacity=".7"/>`).join("")}`,boat=(x,y,s,c="#8f3b24")=>`<g class="boat" style="animation-duration:${4+s}s"><path transform="translate(${x} ${y}) scale(${s})" d="M-34 0H34L22 16H-24zM0 -4V-62L30 -8zM-4 -8V-48L-24 -8z" fill="${c}"/></g>`;
const V={
 sunny:()=>ridge(330,190,"#9cc7ea",26,"#fff")+ridge(390,90,"#79c17a",32)+pines(26,432,"#3f9a58",60)+ridge(452,40,"#56ad5c",40),
 sunset:()=>sea("#c9546a","#ffb36b","#ffd98a")+`<path d="M1010 336h170l-20 10h-130zM1040 356h110l-14 8h-82zM1060 376h70l-10 8h-50z" fill="#ffe7a0"/>`+boat(420,352,1.25)+boat(760,344,.7)+`<path d="M0 330h150v-26h60v-30h70v34h50v22H0z" fill="#8d3f63"/>`,
 rain:()=>ridge(350,150,"#5f7387",30)+ridge(410,90,"#4d6272",36)+pines(22,452,"#3a5054",70)+ridge(468,30,"#34484b",40),
 rainbow:()=>`<g fill="none" stroke-width="15" opacity=".8">${["#ff5a5a","#ff9d3c","#ffe04d","#5fd46b","#4fa8ff","#8a6be0"].map((c,i)=>`<circle cx="800" cy="470" r="${440-i*15}" stroke="${c}"/>`).join("")}</g>`+ridge(390,110,"#7cc98a",32)+ridge(440,60,"#54ad62",36)+`<g fill="#fff">${[...Array(40)].map(()=>`<rect x="${r()*1600}" y="${452+r()*44}" width="6" height="6" fill="${["#fff","#ffd23f","#ff8a6b"][r()*3|0]}"/>`).join("")}</g>`,
 storm:()=>sea("#22303f","#4b6378","#6f8aa0")+boat(540,348,1.1,"#141b24")+`<path d="M1180 336h40v-120h-8v-26h-24v26h-8zM1100 336h240v30h-240z" fill="#141b24"/><rect class="bl" x="1186" y="196" width="28" height="16" fill="#ffe98f"/>`,
 night:()=>city(420,"#1c2555",0,26,250)+city(470,"#10163a",1,20,230),
 aurora:()=>`<g class="aur" transform="translate(0 -110)">${["#57e0a8","#4fb8ff","#a77bff"].map((c,i)=>`<path style="animation-delay:${-i*2}s" d="M0 ${130+i*40}Q240 ${20+i*40} 480 ${140+i*30}T960 ${120+i*34}T1600 ${90+i*40}V${250+i*40}Q1300 ${330+i*20} 960 ${270+i*30}T480 ${290+i*26}T0 ${270+i*30}z" fill="${c}" opacity=".55"/>`).join("")}</g>`+ridge(360,200,"#5a6f9e",26,"#eef5ff")+ridge(440,80,"#dfe9f7",36)+pines(24,462,"#24405a",72)+ridge(476,24,"#fff",44),
 mist:()=>ridge(330,130,"#d9b9a0",30)+pines(30,400,"#b58a6c",90)+`<rect class="fog" x="-200" y="330" width="2000" height="60" fill="#fff3e2" opacity=".6"/>`+pines(24,452,"#8a5a3e",100)+`<rect class="fog f2" x="-200" y="410" width="2000" height="60" fill="#fff3e2" opacity=".55"/>`+ridge(474,26,"#6e4630",40)};
/* light: [sun strength, sky strength, sun colour, sky colour] */
const T=[["sunny","Sunny mountains","linear-gradient(#3596e4,#86d0f8 55%,#d8f0ff)",0,"",[3,2.1,"#fff0d2","#dff3ff"],"Sunny over the mountains. Perfect day to ship a build."],
["rain","Rainy hills","linear-gradient(#4a6178,#7f97a9 60%,#a9bac5)",1,"rain",[1.5,1.7,"#cfe0f0","#b4c6d6"],"Rain over the hills. Umbrellas not included."],
["rainbow","After the rain","linear-gradient(#4aa5e8,#a5dcf7 60%,#fff1cf)",0,"drops",[3,2.2,"#fff3d8","#e4f6ff"],"Rainbow spotted! No treasure chest yet."],
["sunset","Sunset at sea","linear-gradient(#4b3f8f,#e0607a 45%,#ffb15e 72%,#ffd98a)",1,"birds",[2.7,1.6,"#ffb27a","#ffb9a0"],"Golden sunset over the sea. Boats are heading home."],
["night","City at night","linear-gradient(#0a1038,#26327a 60%,#5c4a9c)",1,"shoot",[1.4,1.3,"#8ea2ff","#5064c0"],"Clear night above the city. Watch for shooting stars."],
["aurora","Northern lights","linear-gradient(#071a33,#123f5c 55%,#3f7d97)",1,"snow",[1.6,1.5,"#b9e4ff","#6fb7c9"],"Snow and northern lights. Bring a jacket."],
["storm","Thunderstorm","linear-gradient(#1b2433,#39485c 60%,#5d6d7e)",1,"rain storm",[1.1,1.3,"#b8c9e8","#8091a8"],"Thunderstorm at sea. Save your work!"],
["mist","Autumn morning","linear-gradient(#f2b98c,#f9dcb8 55%,#fff0dc)",0,"leaves",[2.6,2,"#ffd9ac","#ffeedd"],"Misty autumn morning. Leaves are falling."]];
const wrap=document.createElement("div");wrap.id="views";wrap.setAttribute("aria-hidden","true");wrap.innerHTML=T.map(t=>`<div class="vg" style="background:${t[2]}"></div>`).join("");hero.prepend(wrap);
const hills=document.createElement("div");hills.id="hills";hills.setAttribute("aria-hidden","true");hills.innerHTML=T.map(()=>`<div class="vh"></div>`).join("");$(".sun").after(hills);
const cv=document.createElement("canvas");cv.id="wx";cv.setAttribute("aria-hidden","true");$("#sky").after(cv);const g=cv.getContext("2d"),btn=document.createElement("button");btn.id="wxb";btn.className="btn small blue";$("#status").after(btn);
let W,H,P=[],at=-1,kind="",bolt=null,nextBolt=0,timer,vis=true;
const fit=()=>{W=cv.width=hero.clientWidth;H=cv.height=hero.clientHeight};
const fill=()=>{const n=k=>Math.min(k,W/1440*k+k*.25)|0;P=[];const add=(c,f)=>{for(let i=0;i<n(c);i++)P.push(f())};
 if(kind.includes("rain"))add(kind.includes("storm")?240:170,()=>({k:0,x:rnd(-100,W),y:rnd(H),v:rnd(13,21),l:rnd(12,26)}));if(kind==="drops")add(26,()=>({k:0,x:rnd(W),y:rnd(H),v:rnd(8,12),l:8}));
 if(kind==="snow")add(150,()=>({k:1,x:rnd(W),y:rnd(H),v:rnd(.6,2.1),r:rnd(1.5,4.5),o:rnd(9)}));if(kind==="leaves")add(46,()=>({k:2,x:rnd(W),y:rnd(H),v:rnd(.8,1.9),r:rnd(5,9),o:rnd(9),c:["#e0622b","#f2a91c","#b5432a","#d98a3c"][rnd(4)|0]}));
 if(kind==="birds")add(11,()=>({k:3,x:rnd(W),y:rnd(H*.15,H*.5),v:rnd(.7,1.5),r:rnd(6,12),o:rnd(9)}));if(kind==="shoot")add(3,()=>({k:4,x:rnd(W),y:rnd(H*.3),w:rnd(60,400),l:0}))};
const tick=ms=>{const t=ms/1000;g.clearRect(0,0,W,H);for(const p of P){
 if(p.k===0){const s=kind.includes("storm")?5:2.5;p.x+=s;p.y+=p.v;if(p.y>H-8){if(p.l>9&&Math.random()<.5){g.strokeStyle="#dff1ff";g.lineWidth=1.5;g.beginPath();g.ellipse(p.x,H-6-rnd(30),7,2.5,0,0,TAU);g.stroke()}p.y=-20;p.x=rnd(-100,W)}g.strokeStyle="#d6ecffbb";g.lineWidth=2;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x-s*p.l/p.v,p.y-p.l);g.stroke()}
 else if(p.k===1){p.y+=p.v;p.x+=Math.sin(t+p.o)*.7;if(p.y>H)p.y=-8;g.fillStyle="#fffd";g.fillRect(p.x,p.y,p.r*2,p.r*2)}
 else if(p.k===2){p.y+=p.v;p.x+=1.2+Math.sin(t*1.4+p.o)*1.6;if(p.y>H||p.x>W+20){p.y=rnd(-60,H*.6);p.x=-20}g.save();g.translate(p.x,p.y);g.rotate(Math.sin(t*2+p.o)*1.3);g.fillStyle=p.c;g.beginPath();g.ellipse(0,0,p.r,p.r*.5,0,0,TAU);g.fill();g.restore()}
 else if(p.k===3){p.x+=p.v;if(p.x>W+30)p.x=-30;const f=Math.sin(t*7+p.o)*p.r*.5;g.strokeStyle="#3a2440";g.lineWidth=3;g.beginPath();g.moveTo(p.x-p.r,p.y-f);g.quadraticCurveTo(p.x-p.r*.4,p.y-2,p.x,p.y);g.quadraticCurveTo(p.x+p.r*.4,p.y-2,p.x+p.r,p.y-f);g.stroke()}
 else{if(p.w-->0)continue;p.l+=1;const x=p.x+p.l*13,y=p.y+p.l*6,q=g.createLinearGradient(x,y,x-130,y-60);q.addColorStop(0,"#fff");q.addColorStop(1,"#fff0");g.strokeStyle=q;g.lineWidth=3;g.beginPath();g.moveTo(x,y);g.lineTo(x-130,y-60);g.stroke();if(p.l>46){p.l=0;p.w=rnd(90,420);p.x=rnd(W*.7);p.y=rnd(H*.35)}}}
 if(kind.includes("storm")){if(t>nextBolt){nextBolt=t+rnd(3.5,8);let x=rnd(W*.3,W*.95),y=40;bolt={l:16,p:[[x,y]]};while(y<H*.62)bolt.p.push([x+=rnd(-42,42),y+=rnd(22,54)]);window.skyFlash&&skyFlash();window.Sound&&Sound.now==="storm"&&Sound.p("thunder")}
  if(bolt&&bolt.l-->0){g.fillStyle=`rgba(220,235,255,${bolt.l%6>2?.22*bolt.l/16:0})`;g.fillRect(0,0,W,H);g.lineJoin="miter";for(const[c,w]of[["#8fc4ff",9],["#fff",4]]){g.strokeStyle=c;g.lineWidth=w;g.globalAlpha=bolt.l/16;g.beginPath();bolt.p.forEach(([x,y])=>g.lineTo(x,y));g.stroke()}g.globalAlpha=1}}};
const set=(i,user)=>{i=(i+T.length)%T.length;if(i===at)return;at=i;const[id,name,,dark,k,light,news]=T[i];const h=hills.children[i];if(!h.firstChild)h.innerHTML=`<svg viewBox="0 0 1600 500" preserveAspectRatio="xMidYMax slice">${V[id]()}</svg>`;
 [...wrap.children].forEach((e,q)=>e.classList.toggle("on",q===i));[...hills.children].forEach((e,q)=>e.classList.toggle("on",q===i));hero.dataset.sky=id;document.body.classList.toggle("night",!!dark);$("#hnight").setAttribute("aria-pressed",id==="night");kind=k;fill();window.setSky&&setSky(light,{rain:k.includes("rain"),wind:id==="storm"?5:id==="rain"?2.4:1,sleepy:id==="night"});
 btn.textContent=name;btn.setAttribute("aria-label","Weather: "+name+". Change the weather");document.querySelectorAll("#news .wxn").forEach(e=>e.textContent="Weather: "+news);plan();if(calm)requestAnimationFrame(tick);if(user){FX.sfx("fly");window.guideWeather&&guideWeather(id)}};
/* the weather keeps changing by itself */
const plan=()=>{clearTimeout(timer);if(!calm)timer=setTimeout(()=>{if(vis&&!document.hidden&&!document.body.classList.contains("picked"))set(at+1);else plan()},22000)};
btn.onclick=()=>set(at+1,true);fit();new ResizeObserver(()=>{fit();fill()}).observe(hero);new IntersectionObserver(e=>vis=e[e.length-1].isIntersecting).observe(hero);
let odd=0;const loop=ms=>{requestAnimationFrame(loop);if(vis&&!document.hidden&&++odd&1)tick(ms)};if(!calm)requestAnimationFrame(loop);
window.Weather={set:(id,u)=>set(T.findIndex(t=>t[0]===id),u),get id(){return T[at][0]},ids:T.map(t=>t[0])};
set(0)};
window.READY?start():addEventListener("site-ready",start,{once:true})})();
